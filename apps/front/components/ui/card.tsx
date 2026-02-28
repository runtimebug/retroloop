'use client';

import { memo, type HTMLAttributes, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
	variant?: 'default' | 'outlined' | 'elevated';
	padding?: 'none' | 'sm' | 'md' | 'lg';
	hover?: boolean;
	children: ReactNode;
}

export const Card = memo(function Card({
	variant = 'default',
	padding = 'md',
	hover = false,
	children,
	className,
	...props
}: CardProps) {
	const baseStyles = 'rounded-[var(--radius-lg)] transition-all duration-200';

	const variants = {
		default: 'bg-[var(--color-surface)] shadow-[var(--shadow-card)]',
		outlined: 'bg-[var(--color-surface)] border border-[var(--color-border)]',
		elevated:
			'bg-[var(--color-surface)] shadow-[var(--shadow-lg)] border border-[var(--color-border)]',
	};

	const paddings = {
		none: '',
		sm: 'p-4',
		md: 'p-6',
		lg: 'p-8',
	};

	const hoverStyles = hover
		? 'hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-1 cursor-pointer'
		: '';

	return (
		<div
			className={cn(baseStyles, variants[variant], paddings[padding], hoverStyles, className)}
			{...props}
		>
			{children}
		</div>
	);
});

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
	title?: string;
	description?: string;
	action?: ReactNode;
}

export const CardHeader = memo(function CardHeader({
	title,
	description,
	action,
	className,
	children,
	...props
}: CardHeaderProps) {
	return (
		<div className={cn('flex items-start justify-between gap-4 mb-4', className)} {...props}>
			<div className="flex-1 min-w-0">
				{title && (
					<h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{title}</h3>
				)}
				{description && (
					<p className="mt-1 text-sm text-[var(--color-text-secondary)]">{description}</p>
				)}
				{children}
			</div>
			{action && <div className="flex-shrink-0">{action}</div>}
		</div>
	);
});

export interface CardContentProps extends HTMLAttributes<HTMLDivElement> {
	children: ReactNode;
}

export const CardContent = memo(function CardContent({
	children,
	className,
	...props
}: CardContentProps) {
	return (
		<div className={cn('', className)} {...props}>
			{children}
		</div>
	);
});

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
	children: ReactNode;
	align?: 'left' | 'center' | 'right' | 'between';
}

export const CardFooter = memo(function CardFooter({
	children,
	align = 'between',
	className,
	...props
}: CardFooterProps) {
	const alignStyles = {
		left: 'justify-start',
		center: 'justify-center',
		right: 'justify-end',
		between: 'justify-between',
	};

	return (
		<div
			className={cn(
				'flex items-center gap-3 mt-6 pt-4 border-t border-[var(--color-border)]',
				alignStyles[align],
				className,
			)}
			{...props}
		>
			{children}
		</div>
	);
});

// Animated Card for use with Framer Motion
export interface AnimatedCardProps extends CardProps {
	index?: number;
}

export const AnimatedCard = memo(function AnimatedCard({
	index = 0,
	children,
	...props
}: AnimatedCardProps) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -20 }}
			transition={{
				duration: 0.3,
				delay: index * 0.05,
				ease: [0.4, 0, 0.2, 1],
			}}
		>
			<Card {...props}>{children}</Card>
		</motion.div>
	);
});
