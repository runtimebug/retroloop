import * as Sentry from '@sentry/nextjs';

const sentryDsn = process.env.SENTRY_DSN;

// Only initialize Sentry if DSN is provided
if (sentryDsn) {
	Sentry.init({
		dsn: sentryDsn,
		environment: process.env.NODE_ENV || 'development',

		// Adjust sampling rate for production
		tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

		// Filter out common non-error scenarios
		beforeSend(event, hint) {
			const error = hint.originalException;

			// Filter out expected errors
			if (error && typeof error === 'object' && 'message' in error) {
				const message = String(error.message);
				if (
					message.includes('ECONNREFUSED') ||
					message.includes('ENOTFOUND') ||
					message.includes('socket hang up')
				) {
					return null;
				}
			}

			return event;
		},

		// Only send errors in production unless explicitly enabled
		enabled: process.env.NODE_ENV === 'production' || process.env.SENTRY_ENABLED === 'true',
	});
}
