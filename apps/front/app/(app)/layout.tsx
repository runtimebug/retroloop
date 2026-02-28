'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Toaster } from 'sonner';
import { useAuth } from '../../contexts/auth-context';
import { SkipLink } from '../../components/ui/skip-link';
import { OnboardingProvider, RestartTourButton } from '../../components/onboarding';

export default function AppLayout({ children }: { children: React.ReactNode }) {
	const router = useRouter();
	const pathname = usePathname();
	const { isAuthenticated, isLoading, user, logout } = useAuth();

	// Hide top nav for retro board page (it has its own unified header with everything)
	const isRetroPage = pathname?.startsWith('/retro/');

	useEffect(() => {
		if (!isLoading && !isAuthenticated) {
			router.push('/login');
		}
	}, [isAuthenticated, isLoading, router]);

	if (isLoading) {
		return (
			<div
				className="min-h-screen flex items-center justify-center"
				style={{ background: 'var(--color-background)' }}
			>
				<div role="status" aria-live="polite" style={{ color: 'var(--color-text-secondary)' }}>
					<div className="flex items-center gap-3">
						<div
							className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"
							aria-hidden="true"
						/>
						<span>Loading...</span>
					</div>
				</div>
			</div>
		);
	}

	if (!isAuthenticated) {
		return null;
	}

	return (
		<OnboardingProvider>
			<div className="min-h-screen" style={{ background: 'var(--color-background)' }}>
				<SkipLink />

				{/* Top nav only for non-retro pages - retro pages have their own unified header */}
				{!isRetroPage && (
					<nav
						role="navigation"
						aria-label="Main navigation"
						className="border-b"
						style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
					>
						<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
							<div className="flex justify-between h-16">
								<div className="flex items-center">
									<Link
										href="/dashboard"
										className="text-xl font-bold"
										style={{ color: 'var(--color-text-primary)' }}
										aria-label="Go to dashboard"
									>
										RetroLoop
									</Link>
								</div>
								<div className="flex items-center gap-4">
									<span
										className="text-sm"
										style={{ color: 'var(--color-text-secondary)' }}
										aria-label={`Signed in as ${user?.name}`}
									>
										{user?.name}
									</span>
									<RestartTourButton />
									<button
										onClick={() => void logout()}
										className="text-sm font-medium hover:opacity-70 transition-opacity focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2 rounded px-2 py-1"
										style={{ color: 'var(--color-text-secondary)' }}
										aria-label="Sign out"
									>
										Sign out
									</button>
								</div>
							</div>
						</div>
					</nav>
				)}
				<main id="main-content" role="main" tabIndex={-1}>
					{children}
				</main>
				<Toaster
					position="top-right"
					expand={false}
					richColors
					closeButton
					duration={4000}
					toastOptions={{
						style: {
							background: 'var(--color-surface)',
							border: '1px solid var(--color-border)',
							color: 'var(--color-text-primary)',
						},
						className: 'animate-slide-up',
					}}
				/>
			</div>
		</OnboardingProvider>
	);
}
