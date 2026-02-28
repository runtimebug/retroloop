'use client';

import { ConsentBanner } from './consent-banner';
import type { ConsentStatus } from '../lib/consent';

/**
 * Wraps ConsentBanner and initialises Sentry client-side when the user
 * accepts cookies. Using a separate component keeps the root layout (a
 * Server Component) free of dynamic imports.
 */
export function ConsentBannerWithSentry() {
	const handleConsent = (status: ConsentStatus) => {
		if (status === 'accepted') {
			// Dynamically import to avoid pulling Sentry into the initial bundle
			// when the user has not yet consented.
			void import('../sentry.client.config').then((mod) => {
				mod.initSentryAfterConsent();
			});
		}
	};

	return <ConsentBanner onConsent={handleConsent} />;
}
