import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { UsersRepository } from '../../../repositories/users.repository';

interface JwtPayload {
	sub: string;
	email: string;
}

// Extract JWT from cookie
const extractJwtFromCookie = (req: Request): string | null => {
	if (req.cookies && req.cookies.auth_token) {
		return req.cookies.auth_token as string;
	}
	return null;
};

// Extract JWT from Authorization header (for backward compatibility)
const extractJwtFromHeader = (req: Request): string | null => {
	if (req.headers.authorization) {
		const [type, token] = req.headers.authorization.split(' ');
		if (type === 'Bearer' && token) {
			return token;
		}
	}
	return null;
};

// Combined extractor: Bearer header takes priority (used by demo sessions
// where sessionStorage + header avoids cookie domain-scoping issues),
// then falls back to httpOnly cookie for normal auth.
const extractJwt = (req: Request): string | null => {
	const headerToken = extractJwtFromHeader(req);
	if (headerToken) return headerToken;
	return extractJwtFromCookie(req);
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(
		configService: ConfigService,
		private usersRepository: UsersRepository,
	) {
		super({
			jwtFromRequest: extractJwt,
			ignoreExpiration: false,
			secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
		});
	}

	async validate(payload: JwtPayload): Promise<{ id: string; email: string }> {
		// Check if user is suspended
		const user = await this.usersRepository.findById(payload.sub);
		if (user?.isSuspended) {
			throw new UnauthorizedException('Account suspended');
		}

		return { id: payload.sub, email: payload.email };
	}
}
