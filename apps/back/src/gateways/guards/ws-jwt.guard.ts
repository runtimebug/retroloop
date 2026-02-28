import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import * as cookie from 'cookie';
import { UsersRepository } from '../../repositories/users.repository';

interface SocketWithAuth extends Socket {
	user?: { id: string; email: string };
}

interface JwtPayload {
	sub: string;
	email: string;
}

const AUTH_COOKIE_NAME = 'auth_token';

@Injectable()
export class WsJwtGuard implements CanActivate {
	constructor(
		private jwtService: JwtService,
		private usersRepository: UsersRepository,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const client = context.switchToWs().getClient<SocketWithAuth>();
		const token = this.extractTokenFromSocket(client);

		if (!token) {
			throw new WsException('Unauthorized');
		}

		try {
			const payload = this.jwtService.verify<JwtPayload>(token);

			if (this.isValidPayload(payload)) {
				// Check if user is suspended
				const user = await this.usersRepository.findById(payload.sub);
				if (user?.isSuspended) {
					throw new WsException('Account suspended');
				}

				client.user = { id: payload.sub, email: payload.email };
				return true;
			}

			throw new WsException('Invalid token payload');
		} catch (error) {
			if (error instanceof WsException) {
				throw error;
			}
			throw new WsException('Invalid token');
		}
	}

	private isValidPayload(payload: unknown): payload is JwtPayload {
		return (
			typeof payload === 'object' &&
			payload !== null &&
			'sub' in payload &&
			'email' in payload &&
			typeof (payload as Record<string, unknown>).sub === 'string' &&
			typeof (payload as Record<string, unknown>).email === 'string'
		);
	}

	private extractTokenFromSocket(client: Socket): string | null {
		// 1. Try to get token from cookies (preferred method with httpOnly cookies)
		const cookieHeader = client.handshake.headers.cookie;
		if (cookieHeader) {
			const cookies = cookie.parse(cookieHeader);
			if (cookies[AUTH_COOKIE_NAME]) {
				return cookies[AUTH_COOKIE_NAME];
			}
		}

		// 2. Try to get token from handshake auth (fallback)
		const authToken = client.handshake.auth.token as string | undefined;
		if (authToken) {
			return authToken;
		}

		return null;
	}
}
