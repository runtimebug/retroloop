/**
 * GDPR consent utilities using native document.cookie.
 * The cookie `retro_consent` stores either "accepted" or "rejected".
 * Max-age is 365 days.
 */

export type ConsentStatus = 'accepted' | 'rejected';

const COOKIE_NAME = 'retro_consent';
const MAX_AGE_SECONDS = 365 * 24 * 60 * 60; // 1 year

/** Read the raw consent cookie value, or null if not set. */
export function getConsentStatus(): ConsentStatus | null {
	if (typeof document === 'undefined') return null;

	const match = document.cookie.split('; ').find((row) => row.startsWith(`${COOKIE_NAME}=`));

	if (!match) return null;

	const value = match.split('=')[1];
	if (value === 'accepted' || value === 'rejected') return value;
	return null;
}

/** Persist the consent decision in a cookie. */
export function setConsentStatus(status: ConsentStatus): void {
	if (typeof document === 'undefined') return;

	document.cookie = [
		`${COOKIE_NAME}=${status}`,
		`max-age=${MAX_AGE_SECONDS}`,
		'path=/',
		'SameSite=Lax',
	].join('; ');
}

/** Returns true only when the user has explicitly accepted analytics. */
export function hasConsented(): boolean {
	return getConsentStatus() === 'accepted';
}
