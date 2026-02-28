'use client';

import { memo, type ReactNode, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils/cn';
import { Button } from './button';

import X from 'lucide-react/dist/esm/icons/x';

export interface ModalProps {
	isOpen: boolean;
	onClose: () => void;
	title?: string;
	description?: string;
	size?: 'sm' | 'md' | 'lg' | 'xl';
	footer?: ReactNode;
	children: ReactNode;
	closeOnOverlayClick?: boolean;
	showCloseButton?: boolean;
}

const sizeClasses = {
	sm: 'max-w-sm',
	md: 'max-w-md',
	lg: 'max-w-lg',
	txl: 'max-w-xl',
	xl: 'max-w-2xl',
};

export const Modal = memo(function Modal({
	isOpen,
	onClose,
	title,
	description,
	size = 'md',
	footer,
	children,
	closeOnOverlayClick = true,
	showCloseButton = true,
}: ModalProps) {
	// Lock body scroll when modal is open
	useEffect(() => {
		if (isOpen) {
			document.body.style.overflow = 'hidden';
		} else {
			document.body.style.overflow = '';
		}
		return () => {
			document.body.style.overflow = '';
		};
	}, [isOpen]);

	// Handle escape key
	useEffect(() => {
		const handleEscape = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && isOpen) {
				onClose();
			}
		};
		document.addEventListener('keydown', handleEscape);
		return () => document.removeEventListener('keydown', handleEscape);
	}, [isOpen, onClose]);

	if (typeof document === 'undefined') return null;

	return createPortal(
		<AnimatePresence>
			{isOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
					{/* Backdrop */}
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="absolute inset-0 bg-black/50 backdrop-blur-sm"
						onClick={closeOnOverlayClick ? onClose : undefined}
					/>

					{/* Modal Content */}
					<motion.div
						initial={{ opacity: 0, scale: 0.95, y: 20 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: 20 }}
						transition={{ duration: 0.2, ease: 'easeOut' }}
						className={cn(
							'relative w-full bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-[var(--shadow-xl)]',
							'max-h-[90vh] overflow-hidden flex flex-col',
							sizeClasses[size],
						)}
						onClick={(e) => e.stopPropagation()}
					>
						{/* Header */}
						{(title || showCloseButton) && (
							<div className="flex items-start justify-between gap-4 p-6 pb-0">
								<div className="flex-1 min-w-0">
									{title && (
										<h2 className="text-xl font-semibold text-[var(--color-text-primary)] heading">
											{title}
										</h2>
									)}
									{description && (
										<p className="mt-1 text-sm text-[var(--color-text-secondary)]">{description}</p>
									)}
								</div>
								{showCloseButton && (
									<Button
										variant="ghost"
										size="sm"
										onClick={onClose}
										className="flex-shrink-0 -mr-2 -mt-2"
										aria-label="Close modal"
									>
										<X className="w-5 h-5" />
									</Button>
								)}
							</div>
						)}

						{/* Body */}
						<div className="flex-1 overflow-y-auto p-6">
							{!title && !showCloseButton && children}
							{(title || showCloseButton) && children}
						</div>

						{/* Footer */}
						{footer && <div className="flex items-center justify-end gap-3 p-6 pt-0">{footer}</div>}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
});
