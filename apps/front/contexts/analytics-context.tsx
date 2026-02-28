'use client';

import { createContext, useContext, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from './auth-context';
import { hasConsented } from '../lib/consent';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface AnalyticsContextType {
	trackPageView: (path: string) => void;
}

const AnalyticsContext = createContext<AnalyticsContextType | null>(null);

/** Debounce delay to avoid tracking rapid route changes (ms) */
const DEBOUNCE_MS = 300;

export function AnalyticsProvider({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useAuth();
	const lastTrackedPath = useRef<string | null>(null);
	const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	const trackPageView = useCallback(
		(path: string) => {
			// Respect GDPR consent — skip tracking when the user has not accepted
			if (!hasConsented()) return;

			// Avoid duplicate tracking for the same path
			if (path === lastTrackedPath.current) return;
			lastTrackedPath.current = path;

			const body: Record<string, string> = { path };
			if (user?.id) body.userId = user.id;
			if (typeof document !== 'undefined' && document.referrer) {
				body.referrer = document.referrer;
			}

			// Fire-and-forget — use sendBeacon if available, otherwise fetch
			const payload = JSON.stringify(body);
			const url = `${API_URL}/events/pageview`;

			if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
				navigator.sendBeacon(url, new Blob([payload], { type: 'application/json' }));
			} else {
				void fetch(url, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: payload,
					credentials: 'include',
					keepalive: true,
				}).catch(() => {
					// Silently ignore tracking failures
				});
			}
		},
		[user?.id],
	);

	// Track page views on route change with debounce
	useEffect(() => {
		if (!pathname) return;

		if (debounceTimer.current) {
			clearTimeout(debounceTimer.current);
		}

		debounceTimer.current = setTimeout(() => {
			trackPageView(pathname);
		}, DEBOUNCE_MS);

		return () => {
			if (debounceTimer.current) {
				clearTimeout(debounceTimer.current);
			}
		};
	}, [pathname, trackPageView]);

	return (
		<AnalyticsContext.Provider value={{ trackPageView }}>{children}</AnalyticsContext.Provider>
	);
}

export function useAnalytics(): AnalyticsContextType {
	const context = useContext(AnalyticsContext);
	if (!context) {
		throw new Error('useAnalytics must be used within an AnalyticsProvider');
	}
	return context;
}
