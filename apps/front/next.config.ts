import { config } from 'dotenv';
import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

config({ path: '../../.env' });

const nextConfig: NextConfig = {
	output: 'standalone',
	headers() {
		// Build the list of extra origins the browser may connect to (API + WS)
		const extraConnectSrc = [process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_WS_URL]
			.filter(Boolean)
			.flatMap((url) => {
				const origin = new URL(url!).origin;
				// Allow both http(s) and ws(s) so Socket.IO upgrades work
				return [origin, origin.replace(/^http/, 'ws')];
			})
			// Deduplicate
			.filter((v, i, a) => a.indexOf(v) === i);

		return [
			{
				// Apply security headers to all routes
				source: '/:path*',
				headers: [
					{
						key: 'X-Frame-Options',
						value: 'DENY',
					},
					{
						key: 'X-Content-Type-Options',
						value: 'nosniff',
					},
					{
						key: 'Referrer-Policy',
						value: 'strict-origin-when-cross-origin',
					},
					{
						key: 'Permissions-Policy',
						value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
					},
					{
						key: 'X-DNS-Prefetch-Control',
						value: 'on',
					},
					{
						key: 'Strict-Transport-Security',
						value: 'max-age=31536000; includeSubDomains',
					},
					{
						key: 'Content-Security-Policy',
						value: [
							"default-src 'self'",
							"script-src 'self' 'unsafe-eval' 'unsafe-inline' https://accounts.google.com",
							"style-src 'self' 'unsafe-inline' https://accounts.google.com",
							"img-src 'self' data: https: blob:",
							"font-src 'self' data:",
							`connect-src 'self' ${extraConnectSrc.join(' ')} https://*.sentry.io https://accounts.google.com`.trim(),
							"frame-src 'self' https://accounts.google.com",
							"base-uri 'self'",
							"form-action 'self'",
							"frame-ancestors 'none'",
							// Only upgrade insecure requests in production
							...(process.env.NODE_ENV === 'production' ? ['upgrade-insecure-requests'] : []),
						].join('; '),
					},
				],
			},
		];
	},
};

export default withSentryConfig(nextConfig, {
	// Sentry build-time configuration options
	org: process.env.SENTRY_ORG,
	project: process.env.SENTRY_PROJECT,
	// Only upload source maps if SENTRY_AUTH_TOKEN is set (production)
	silent: !process.env.SENTRY_AUTH_TOKEN,
	widenClientFileUpload: true,
	tunnelRoute: '/monitoring',
	webpack: {
		reactComponentAnnotation: {
			enabled: true,
		},
		treeshake: {
			removeDebugLogging: true,
		},
		automaticVercelMonitors: true,
	},
});
