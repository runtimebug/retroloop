'use client';

import { memo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils/cn';

export interface AuthCardProps {
	children: ReactNode;
	className?: string;
}

export const AuthCard = memo(function AuthCard({ children, className }: AuthCardProps) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
			className={cn(
				'w-full max-w-[440px] bg-white rounded-2xl shadow-[var(--shadow-xl)] p-8',
				className,
			)}
		>
			{children}
		</motion.div>
	);
});

export interface AuthCardHeaderProps {
	title: string;
	subtitle?: ReactNode;
	logo?: ReactNode;
}

export const AuthCardHeader = memo(function AuthCardHeader({
	title,
	subtitle,
	logo,
}: AuthCardHeaderProps) {
	return (
		<div className="text-center mb-8">
			{logo && <div className="mb-6 flex justify-center">{logo}</div>}
			<h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{title}</h1>
			{subtitle && <p className="mt-2 text-[var(--color-text-secondary)]">{subtitle}</p>}
		</div>
	);
});

export interface AuthCardFooterProps {
	children: ReactNode;
}

export const AuthCardFooter = memo(function AuthCardFooter({ children }: AuthCardFooterProps) {
	return (
		<div className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">{children}</div>
	);
});
