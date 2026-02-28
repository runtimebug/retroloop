import { createHash } from 'crypto';

/**
 * Hashes a token using SHA-256 for secure storage in the database.
 * This prevents stored tokens from being directly usable if the database is compromised.
 *
 * @param token - The plaintext token to hash
 * @returns The SHA-256 hash of the token in hexadecimal format
 */
export function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}
