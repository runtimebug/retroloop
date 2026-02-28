'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils/cn';
import { Button } from '../ui/button';
import type { OnboardingStep } from '../../hooks/use-onboarding';

import X from 'lucide-react/dist/esm/icons/x';
import ChevronLeft from 'lucide-react/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react/dist/esm/icons/chevron-right';
import Sparkles from 'lucide-react/dist/esm/icons/sparkles';

export interface TourTooltipProps {
	step: OnboardingStep;
	currentStep: number;
	totalSteps: number;
	isOpen: boolean;
	onNext: () => void;
	onPrev: () => void;
	onSkip: () => void;
}

interface TooltipPosition {
	top: number;
	left: number;
	arrowPosition: 'top' | 'bottom' | 'left' | 'right';
}

const PADDING = 16;
const ARROW_SIZE = 8;

function calculatePosition(
	targetSelector: string | undefined,
	preferredPosition: 'top' | 'bottom' | 'left' | 'right' = 'bottom',
): TooltipPosition {
	// Default to center of screen if no target
	if (!targetSelector) {
		return {
			top: window.innerHeight / 2 - 100,
			left: window.innerWidth / 2 - 150,
			arrowPosition: 'top',
		};
	}

	const target = document.querySelector(targetSelector);
	if (!target) {
		return {
			top: window.innerHeight / 2 - 100,
			left: window.innerWidth / 2 - 150,
			arrowPosition: 'top',
		};
	}

	const rect = target.getBoundingClientRect();
	const tooltipWidth = 320;
	const tooltipHeight = 200;

	// Try preferred position first, then fallback
	const positions: Array<'top' | 'bottom' | 'left' | 'right'> = [
		preferredPosition,
		preferredPosition === 'top' ? 'bottom' : 'top',
		preferredPosition === 'left' ? 'right' : 'left',
	];

	for (const position of positions) {
		let top = 0;
		let left = 0;

		switch (position) {
			case 'bottom':
				top = rect.bottom + ARROW_SIZE + PADDING;
				left = rect.left + rect.width / 2 - tooltipWidth / 2;
				break;
			case 'top':
				top = rect.top - tooltipHeight - ARROW_SIZE - PADDING;
				left = rect.left + rect.width / 2 - tooltipWidth / 2;
				break;
			case 'right':
				top = rect.top + rect.height / 2 - tooltipHeight / 2;
				left = rect.right + ARROW_SIZE + PADDING;
				break;
			case 'left':
				top = rect.top + rect.height / 2 - tooltipHeight / 2;
				left = rect.left - tooltipWidth - ARROW_SIZE - PADDING;
				break;
		}

		// Check if position is within viewport
		if (
			top >= PADDING &&
			left >= PADDING &&
			left + tooltipWidth <= window.innerWidth - PADDING &&
			top + tooltipHeight <= window.innerHeight - PADDING
		) {
			return {
				top: Math.max(PADDING, top),
				left: Math.max(PADDING, Math.min(left, window.innerWidth - tooltipWidth - PADDING)),
				arrowPosition: position,
			};
		}
	}

	// Fallback to bottom if nothing fits
	return {
		top: Math.min(rect.bottom + ARROW_SIZE + PADDING, window.innerHeight - tooltipHeight - PADDING),
		left: Math.max(PADDING, rect.left + rect.width / 2 - tooltipWidth / 2),
		arrowPosition: 'top',
	};
}

export const TourTooltip = memo(function TourTooltip({
	step,
	currentStep,
	totalSteps,
	isOpen,
	onNext,
	onPrev,
	onSkip,
}: TourTooltipProps) {
	const [position, setPosition] = useState<TooltipPosition>({
		top: 0,
		left: 0,
		arrowPosition: 'top',
	});
	const tooltipRef = useRef<HTMLDivElement>(null);

	// Update position when step changes or window resizes
	useEffect(() => {
		if (!isOpen) return;

		const updatePosition = () => {
			setPosition(calculatePosition(step.targetSelector, step.position));
		};

		updatePosition();

		window.addEventListener('resize', updatePosition);
		window.addEventListener('scroll', updatePosition, true);

		return () => {
			window.removeEventListener('resize', updatePosition);
			window.removeEventListener('scroll', updatePosition, true);
		};
	}, [step, isOpen]);

	const isFirstStep = currentStep === 0;
	const isLastStep = currentStep === totalSteps - 1;

	const arrowClasses = {
		top: 'bottom-full left-1/2 -translate-x-1/2 translate-y-1/2 border-b-[var(--color-surface)] border-t-transparent border-l-transparent border-r-transparent',
		bottom:
			'top-full left-1/2 -translate-x-1/2 -translate-y-1/2 border-t-[var(--color-surface)] border-b-transparent border-l-transparent border-r-transparent',
		left: 'right-full top-1/2 translate-x-1/2 -translate-y-1/2 border-r-[var(--color-surface)] border-l-transparent border-t-transparent border-b-transparent',
		right:
			'left-full top-1/2 -translate-x-1/2 -translate-y-1/2 border-l-[var(--color-surface)] border-r-transparent border-t-transparent border-b-transparent',
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					{/* Backdrop overlay */}
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 bg-black/20 z-40 pointer-events-none"
						aria-hidden="true"
					/>

					{/* Tooltip */}
					<motion.div
						ref={tooltipRef}
						initial={{ opacity: 0, scale: 0.95, y: 10 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: 10 }}
						transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
						className={cn(
							'fixed z-50 w-80 bg-[var(--color-surface)] rounded-xl shadow-2xl',
							'border border-[var(--color-border)]',
						)}
						style={{
							top: position.top,
							left: position.left,
						}}
						role="dialog"
						aria-modal="true"
						aria-labelledby="tour-title"
					>
						{/* Arrow */}
						<div
							className={cn(
								'absolute w-4 h-4 border-8 border-solid',
								arrowClasses[position.arrowPosition],
							)}
						/>

						{/* Header */}
						<div className="flex items-start justify-between p-4 pb-2">
							<div className="flex items-center gap-2">
								<div className="p-2 rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)]">
									<Sparkles className="w-4 h-4 text-white" />
								</div>
								<span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">
									Step {currentStep + 1} of {totalSteps}
								</span>
							</div>
							<button
								onClick={onSkip}
								className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] transition-colors"
								aria-label="Skip tour"
							>
								<X className="w-4 h-4" />
							</button>
						</div>

						{/* Content */}
						<div className="px-4 py-2">
							<h3
								id="tour-title"
								className="text-lg font-semibold text-[var(--color-text-primary)] mb-2 heading"
							>
								{step.title}
							</h3>
							<p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
								{step.content}
							</p>
						</div>

						{/* Footer */}
						<div className="flex items-center justify-between p-4 pt-3">
							{/* Progress dots */}
							<div className="flex items-center gap-1.5">
								{Array.from({ length: totalSteps }).map((_, index) => (
									<button
										key={index}
										onClick={() => {
											// Allow jumping to any step
											if (index < currentStep) {
												for (let i = currentStep; i > index; i--) {
													onPrev();
												}
											} else if (index > currentStep) {
												for (let i = currentStep; i < index; i++) {
													onNext();
												}
											}
										}}
										className={cn(
											'w-2 h-2 rounded-full transition-colors',
											index === currentStep
												? 'bg-[var(--color-primary)]'
												: index < currentStep
													? 'bg-[var(--color-primary)]/50'
													: 'bg-[var(--color-border)]',
										)}
										aria-label={`Go to step ${index + 1}`}
									/>
								))}
							</div>

							{/* Navigation buttons */}
							<div className="flex items-center gap-2">
								{!isFirstStep && (
									<Button
										variant="secondary"
										size="sm"
										onClick={onPrev}
										leftIcon={<ChevronLeft className="w-4 h-4" />}
									>
										Back
									</Button>
								)}
								<Button
									variant="primary"
									size="sm"
									onClick={onNext}
									rightIcon={!isLastStep ? <ChevronRight className="w-4 h-4" /> : undefined}
								>
									{isLastStep ? 'Finish' : 'Next'}
								</Button>
							</div>
						</div>
					</motion.div>
				</>
			)}
		</AnimatePresence>
	);
});
