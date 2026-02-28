'use client';

import { memo, useState, useRef, useEffect, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils/cn';

export interface DropdownMenuProps {
	trigger: ReactNode;
	children: ReactNode;
	align?: 'left' | 'right';
}

export const DropdownMenu = memo(function DropdownMenu({
	trigger,
	children,
	align = 'right',
}: DropdownMenuProps) {
	const [isOpen, setIsOpen] = useState(false);
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		};

		if (isOpen) {
			document.addEventListener('mousedown', handleClickOutside);
		}

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [isOpen]);

	return (
		<div ref={menuRef} className="relative">
			<div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
				{trigger}
			</div>

			<AnimatePresence>
				{isOpen && (
					<motion.div
						initial={{ opacity: 0, scale: 0.95, y: -4 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: -4 }}
						transition={{ duration: 0.1 }}
						className={cn(
							'absolute z-50 min-w-[160px] py-1',
							'bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)]',
							'border border-[var(--color-border)]',
							align === 'right' ? 'right-0' : 'left-0',
							'top-full mt-1',
						)}
					>
						{children}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
});

export interface DropdownMenuItemProps {
	children: ReactNode;
	onClick?: () => void;
	destructive?: boolean;
	disabled?: boolean;
}

export const DropdownMenuItem = memo(function DropdownMenuItem({
	children,
	onClick,
	destructive = false,
	disabled = false,
}: DropdownMenuItemProps) {
	return (
		<button
			onClick={onClick}
			disabled={disabled}
			className={cn(
				'w-full px-4 py-2 text-sm text-left transition-colors',
				'disabled:opacity-50 disabled:cursor-not-allowed',
				destructive
					? 'text-[var(--color-danger)] hover:bg-[var(--color-danger-light)]'
					: 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]',
			)}
		>
			{children}
		</button>
	);
});

export const DropdownMenuSeparator = memo(function DropdownMenuSeparator() {
	return <div className="my-1 border-t border-[var(--color-border)]" />;
});
