'use client';

import { memo, type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
	label?: string;
	error?: string;
	hint?: string;
	leftIcon?: React.ReactNode;
	rightIcon?: React.ReactNode;
}

export const Input = memo(
	forwardRef<HTMLInputElement, InputProps>(
		({ label, error, hint, leftIcon, rightIcon, className, id, ...props }, ref) => {
			const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

			return (
				<div className="w-full">
					{label && (
						<label
							htmlFor={inputId}
							className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5"
						>
							{label}
							{props.required && <span className="text-[var(--color-danger)] ml-0.5">*</span>}
						</label>
					)}
					<div className="relative">
						{leftIcon && (
							<div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]">
								{leftIcon}
							</div>
						)}
						<input
							ref={ref}
							id={inputId}
							className={cn(
								'w-full px-4 py-2.5 text-sm text-[var(--color-text-primary)] bg-[var(--color-surface)]',
								'border rounded-[var(--radius-md)] transition-all duration-200',
								'placeholder:text-[var(--color-text-muted)]',
								'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)]',
								'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[var(--color-surface-hover)]',
								error
									? 'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-red-100'
									: 'border-[var(--color-border)] hover:border-[var(--color-border-hover)]',
								leftIcon && 'pl-10',
								rightIcon && 'pr-10',
								className,
							)}
							{...props}
						/>
						{rightIcon && (
							<div className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]">
								{rightIcon}
							</div>
						)}
					</div>
					{error && (
						<p className="mt-1.5 text-sm text-[var(--color-danger)] animate-fade-in">{error}</p>
					)}
					{hint && !error && (
						<p className="mt-1.5 text-sm text-[var(--color-text-muted)]">{hint}</p>
					)}
				</div>
			);
		},
	),
);

Input.displayName = 'Input';
