import type { User } from './user';

export interface AuthResponse {
	/**
	 * JWT access token - only provided for backward compatibility.
	 * The token is now stored in an httpOnly cookie for security.
	 * @deprecated Token is now stored in httpOnly cookie
	 */
	accessToken?: string;
	user: User;
}
