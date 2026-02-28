'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/auth-context';
import { TestimonialSpotlight } from '../../components/auth/testimonial-spotlight';
import { LogoFull } from '../../components/brand/logo';
import { AuthCollaboration } from '../../components/brand/illustrations';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
	const router = useRouter();
	const { isAuthenticated, isLoading } = useAuth();

	useEffect(() => {
		if (!isLoading && isAuthenticated) {
			router.push('/dashboard');
		}
	}, [isAuthenticated, isLoading, router]);

	if (isLoading) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-[var(--color-background)]">
				<div className="flex items-center gap-3 text-[var(--color-text-muted)]">
					<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
					<span>Loading...</span>
				</div>
			</div>
		);
	}

	if (isAuthenticated) {
		return null;
	}

	return (
		<div className="min-h-screen flex">
			{/* Left Panel - Branding with Illustration */}
			<motion.div
				initial={{ opacity: 0, x: -20 }}
				animate={{ opacity: 1, x: 0 }}
				transition={{ duration: 0.5 }}
				className="hidden lg:flex lg:w-1/2 xl:w-5/12 bg-[var(--color-background)] flex-col justify-between p-12 relative overflow-hidden"
			>
				{/* Subtle background pattern */}
				<div
					className="absolute inset-0 opacity-[0.02]"
					style={{
						backgroundImage: `radial-gradient(circle at 1px 1px, var(--color-text-primary) 1px, transparent 0)`,
						backgroundSize: '24px 24px',
					}}
				/>

				{/* Logo */}
				<div className="relative z-10">
					<motion.div
						initial={{ opacity: 0, y: -20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.2, duration: 0.4 }}
					>
						<LogoFull size="md" />
					</motion.div>
				</div>

				{/* Illustration and Value Proposition */}
				<div className="relative z-10 space-y-8">
					{/* Hand-drawn style illustration */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.25, duration: 0.5 }}
						className="flex justify-center"
					>
						<AuthCollaboration className="w-full max-w-[280px] h-auto" />
					</motion.div>

					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.3, duration: 0.4 }}
					>
						<h2 className="text-3xl font-semibold text-[var(--color-text-primary)] mb-4 heading">
							Collaborate,
							<br />
							reflect, grow
						</h2>
						<p className="text-lg text-[var(--color-text-secondary)] max-w-sm">
							Run better retrospectives with your team. Collaborate in real-time and continuously
							improve.
						</p>
					</motion.div>

					<TestimonialSpotlight />
				</div>

				{/* Bottom text */}
				<motion.p
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ delay: 0.6, duration: 0.4 }}
					className="relative z-10 text-sm text-[var(--color-text-muted)]"
				>
					© 2026 RetroLoop. All rights reserved.
				</motion.p>
			</motion.div>

			{/* Right Panel - Form */}
			<div className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12 bg-[var(--color-background)]">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
					className="w-full max-w-[440px]"
				>
					{children}
				</motion.div>
			</div>
		</div>
	);
}
