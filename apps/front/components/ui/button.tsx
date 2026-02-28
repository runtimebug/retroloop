'use client';

import { memo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils/cn';

export interface ButtonProps {
	variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
	size?: 'sm' | 'md' | 'lg';
	loading?: boolean;
	leftIcon?: ReactNode;
	rightIcon?: ReactNode;
	fullWidth?: boolean;
	children: ReactNode;
	className?: string;
	disabled?: boolean;
	onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
	type?: 'button' | 'submit' | 'reset';
	form?: string;
	name?: string;
	value?: string;
	ariaLabel?: string;
}

const NOOP = () => {};

export const Button = memo(function Button({
	variant = 'primary',
	size = 'md',
	loading = false,
	leftIcon,
	rightIcon,
	fullWidth = false,
	children,
	className,
	disabled,
	onClick = NOOP,
	type = 'button',
	form,
	name,
	value,
	ariaLabel,
}: ButtonProps) {
	const baseStyles =
		'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 rounded-[var(--radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

	const variants = {
		primary:
			'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] focus-visible:ring-[var(--color-primary)] shadow-md hover:shadow-lg',
		secondary:
			'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-hover)] focus-visible:ring-[var(--color-border)]',
		ghost:
			'bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] focus-visible:ring-[var(--color-border)]',
		danger:
			'bg-[var(--color-danger)] text-white hover:bg-red-600 focus-visible:ring-red-500 shadow-md hover:shadow-lg',
		outline:
			'bg-transparent border-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] focus-visible:ring-[var(--color-primary)]',
	};

	const sizes = {
		sm: 'px-3 py-1.5 text-sm h-9',
		md: 'px-4 py-2 text-sm h-10',
		lg: 'px-6 py-3 text-base h-12',
	};

	const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
		if (!loading && !disabled) {
			onClick(e);
		}
	};

	const isDisabled = disabled || loading;

	return (
		<motion.button
			type={type}
			form={form}
			name={name}
			value={value}
			aria-label={ariaLabel}
			aria-busy={loading}
			aria-disabled={isDisabled}
			whileHover={!isDisabled ? { y: -1 } : undefined}
			whileTap={!isDisabled ? { y: 0 } : undefined}
			className={cn(baseStyles, variants[variant], sizes[size], fullWidth && 'w-full', className)}
			disabled={isDisabled}
			onClick={handleClick}
		>
			{loading && (
				<svg
					className="animate-spin h-4 w-4"
					xmlns="http://www.w3.org/2000/svg"
					fill="none"
					viewBox="0 0 24 24"
				>
					<circle
						className="opacity-25"
						cx="12"
						cy="12"
						r="10"
						stroke="currentColor"
						strokeWidth="4"
					/>
					<path
						className="opacity-75"
						fill="currentColor"
						d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
					/>
				</svg>
			)}
			{!loading && leftIcon}
			{children}
			{!loading && rightIcon}
		</motion.button>
	);
});
