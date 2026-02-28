'use client';

import { memo, type ReactNode } from 'react';
import { motion } from 'framer-motion';

interface StatCardProps {
	label: string;
	value: string | number;
	icon: ReactNode;
	description?: string;
	trend?: { value: number; label: string };
	className?: string;
}

export const StatCard = memo(function StatCard({
	label,
	value,
	icon,
	description,
	trend,
	className,
}: StatCardProps) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className={`p-5 rounded-lg border ${className ?? ''}`}
			style={{
				backgroundColor: 'var(--color-surface)',
				borderColor: 'var(--color-border)',
			}}
		>
			<div className="flex items-start justify-between">
				<div className="space-y-1">
					<p
						className="text-xs font-medium uppercase tracking-wider"
						style={{ color: 'var(--color-text-muted)' }}
					>
						{label}
					</p>
					<p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						{typeof value === 'number' ? value.toLocaleString() : value}
					</p>
					{description && (
						<p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
							{description}
						</p>
					)}
					{trend && (
						<p
							className={`text-xs font-medium ${trend.value >= 0 ? 'text-green-500' : 'text-red-500'}`}
						>
							{trend.value >= 0 ? '+' : ''}
							{trend.value}% {trend.label}
						</p>
					)}
				</div>
				<div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--color-primary-light)' }}>
					<div style={{ color: 'var(--color-primary)' }}>{icon}</div>
				</div>
			</div>
		</motion.div>
	);
});
