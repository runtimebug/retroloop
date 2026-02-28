import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
	// Override handleRequest so it returns undefined for missing/invalid tokens
	// instead of throwing an error

	handleRequest<TUser = { id: string; email: string }>(
		_err: Error | null,
		user: TUser | null,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		_info: unknown,
	): TUser | undefined {
		// Return user if authenticated, otherwise return undefined
		// Don't throw errors for missing/invalid tokens
		return user ?? undefined;
	}
}
