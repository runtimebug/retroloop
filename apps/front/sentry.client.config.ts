import * as Sentry from '@sentry/nextjs';
import { hasConsented } from './lib/consent';

const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

// Only initialize Sentry when a DSN is provided AND the user has given GDPR consent.
// Session replay (which records user interaction) is gated behind the same check.
if (sentryDsn && hasConsented()) {
	Sentry.init({
		dsn: sentryDsn,
		environment: process.env.NODE_ENV || 'development',

		// Adjust sampling rate for production
		tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

		// Session replay sampling rate
		replaysSessionSampleRate: 0.1,
		replaysOnErrorSampleRate: 1.0,

		// Filter out common non-error scenarios
		beforeSend(event, hint) {
			const error = hint.originalException;

			// Filter out network errors that are expected
			if (error && typeof error === 'object' && 'message' in error) {
				const message = String(error.message);
				if (
					message.includes('Failed to fetch') ||
					message.includes('NetworkError') ||
					message.includes('Load failed')
				) {
					return null;
				}
			}

			return event;
		},

		integrations: [
			Sentry.replayIntegration({
				maskAllText: true,
				blockAllMedia: true,
			}),
		],

		// Only send errors in production unless explicitly enabled
		enabled:
			process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_SENTRY_ENABLED === 'true',
	});
}

/**
 * Initialize Sentry after the user accepts consent.
 * Called by the consent banner when status changes to "accepted".
 */
export function initSentryAfterConsent(): void {
	if (!sentryDsn) return;

	Sentry.init({
		dsn: sentryDsn,
		environment: process.env.NODE_ENV || 'development',
		tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
		replaysSessionSampleRate: 0.1,
		replaysOnErrorSampleRate: 1.0,

		beforeSend(event, hint) {
			const error = hint.originalException;
			if (error && typeof error === 'object' && 'message' in error) {
				const message = String(error.message);
				if (
					message.includes('Failed to fetch') ||
					message.includes('NetworkError') ||
					message.includes('Load failed')
				) {
					return null;
				}
			}
			return event;
		},

		integrations: [
			Sentry.replayIntegration({
				maskAllText: true,
				blockAllMedia: true,
			}),
		],

		enabled:
			process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_SENTRY_ENABLED === 'true',
	});
}
