'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Toaster } from 'sonner';
import { useAuth } from '../../contexts/auth-context';
import { SkipLink } from '../../components/ui/skip-link';
import { AdminSidebar } from '../../components/admin/admin-sidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
	const router = useRouter();
	const { isAuthenticated, isLoading, user } = useAuth();

	useEffect(() => {
		if (!isLoading && !isAuthenticated) {
			router.push('/login');
		} else if (!isLoading && isAuthenticated && !user?.isSystemAdmin) {
			router.push('/dashboard');
		}
	}, [isAuthenticated, isLoading, user, router]);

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

	if (!isAuthenticated || !user?.isSystemAdmin) {
		return null;
	}

	return (
		<div className="min-h-screen" style={{ background: 'var(--color-background)' }}>
			<SkipLink />
			<AdminSidebar />
			<main id="main-content" role="main" tabIndex={-1} className="ml-64">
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
	);
}
