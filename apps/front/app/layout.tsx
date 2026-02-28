import type { Metadata } from 'next';
import { Inter, Fraunces, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '../contexts/auth-context';
import { AnalyticsProvider } from '../contexts/analytics-context';
import { ErrorBoundary } from '../components/error-boundary';
import { ConsentBannerWithSentry } from '../components/consent-banner-with-sentry';

const inter = Inter({
	variable: '--font-inter',
	subsets: ['latin'],
	display: 'swap',
});

const fraunces = Fraunces({
	variable: '--font-fraunces',
	subsets: ['latin'],
	display: 'swap',
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
	display: 'swap',
});

export const metadata: Metadata = {
	title: 'RetroLoop - Collaborative Retrospectives',
	description: 'Real-time collaborative retrospective boards for agile teams',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body className={`${inter.variable} ${fraunces.variable} ${geistMono.variable} antialiased`}>
				<ErrorBoundary>
					<AuthProvider>
						<AnalyticsProvider>{children}</AnalyticsProvider>
					</AuthProvider>
				</ErrorBoundary>
				{/* Non-blocking GDPR consent banner; initialises Sentry on accept */}
				<ConsentBannerWithSentry />
			</body>
		</html>
	);
}
