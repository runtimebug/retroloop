'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getConsentStatus, setConsentStatus, type ConsentStatus } from '../lib/consent';
import { cn } from '../lib/utils/cn';

export interface ConsentBannerProps {
	/** Called after the user makes a choice so the parent can react (e.g. init analytics). */
	onConsent?: (status: ConsentStatus) => void;
}

export function ConsentBanner({ onConsent }: ConsentBannerProps) {
	// null = undecided/not-yet-read; ConsentStatus = already decided
	const [pending, setPending] = useState<boolean>(false);

	// Track whether the banner should be visible
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		// Only show banner when no prior consent decision exists
		if (getConsentStatus() === null) {
			setVisible(true);
		}
	}, []);

	if (!visible) return null;

	const handleChoice = (status: ConsentStatus) => {
		setPending(true);
		setConsentStatus(status);
		setVisible(false);
		onConsent?.(status);
	};

	const buttonBase = cn(
		'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200',
		'rounded-[var(--radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
		'px-4 py-2 text-sm h-9 disabled:opacity-50 disabled:cursor-not-allowed',
	);

	return (
		<AnimatePresence>
			{visible && (
				<motion.div
					role="dialog"
					aria-modal="false"
					aria-label="Cookie consent"
					initial={{ y: 80, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					exit={{ y: 80, opacity: 0 }}
					transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
					className={cn(
						'fixed bottom-0 left-0 right-0 z-50',
						'border-t border-[var(--color-border)] bg-[var(--color-surface)]',
						'shadow-[var(--shadow-xl,0_-4px_24px_rgba(0,0,0,0.08))]',
					)}
				>
					<div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<p className="text-sm text-[var(--color-text-secondary)]">
								We use cookies for analytics and error monitoring to improve your experience. See
								our{' '}
								<a
									href="/privacy"
									className="underline text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
								>
									Privacy Policy
								</a>{' '}
								for details.
							</p>

							<div className="flex shrink-0 gap-2">
								<button
									type="button"
									disabled={pending}
									onClick={() => handleChoice('rejected')}
									className={cn(
										buttonBase,
										'bg-[var(--color-surface)] text-[var(--color-text-secondary)]',
										'border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]',
										'hover:border-[var(--color-border-hover)] focus-visible:ring-[var(--color-border)]',
									)}
								>
									Decline
								</button>

								<button
									type="button"
									disabled={pending}
									onClick={() => handleChoice('accepted')}
									className={cn(
										buttonBase,
										'bg-[var(--color-primary)] text-white',
										'hover:bg-[var(--color-primary-hover)] focus-visible:ring-[var(--color-primary)]',
										'shadow-md hover:shadow-lg',
									)}
								>
									Accept
								</button>
							</div>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
