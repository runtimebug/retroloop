'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import type { ActionItemStats as ActionItemStatsType } from '@retro/shared-types';
import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';
import Circle from 'lucide-react/dist/esm/icons/circle';
import Clock from 'lucide-react/dist/esm/icons/clock';
import Target from 'lucide-react/dist/esm/icons/target';

interface ActionItemStatsProps {
	stats: ActionItemStatsType;
	className?: string;
}

export const ActionItemStats = memo(function ActionItemStats({
	stats,
	className = '',
}: ActionItemStatsProps) {
	const { total, completed, inProgress, open, completionRate } = stats;

	const statCards = [
		{
			label: 'Total',
			value: total,
			icon: Target,
			color: 'var(--color-primary)',
		},
		{
			label: 'Completed',
			value: completed,
			icon: CheckCircle,
			color: 'var(--color-success)',
		},
		{
			label: 'In Progress',
			value: inProgress,
			icon: Clock,
			color: 'var(--color-warning)',
		},
		{
			label: 'Open',
			value: open,
			icon: Circle,
			color: 'var(--color-info)',
		},
	];

	return (
		<div className={`space-y-6 ${className}`}>
			{/* Stat cards grid */}
			<div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
				{statCards.map((stat, index) => (
					<motion.div
						key={stat.label}
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: index * 0.1 }}
						className="p-4 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)]"
					>
						<div className="flex items-center gap-3">
							<div className="p-2 rounded-lg" style={{ backgroundColor: `${stat.color}20` }}>
								<stat.icon className="w-5 h-5" style={{ color: stat.color }} />
							</div>
							<div>
								<div className="text-2xl font-semibold text-[var(--color-text-primary)]">
									{stat.value}
								</div>
								<div className="text-xs text-[var(--color-text-muted)]">{stat.label}</div>
							</div>
						</div>
					</motion.div>
				))}
			</div>

			{/* Completion rate progress bar */}
			<div className="p-4 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)]">
				<div className="flex items-center justify-between mb-2">
					<span className="text-sm font-medium text-[var(--color-text-primary)]">
						Completion Rate
					</span>
					<span
						className="text-lg font-semibold"
						style={{
							color:
								completionRate >= 60
									? 'var(--color-success)'
									: completionRate >= 30
										? 'var(--color-warning)'
										: 'var(--color-danger)',
						}}
					>
						{completionRate}%
					</span>
				</div>
				<div className="h-3 bg-[var(--color-surface-hover)] rounded-full overflow-hidden">
					<motion.div
						className="h-full rounded-full transition-all duration-500"
						style={{
							backgroundColor:
								completionRate >= 60
									? 'var(--color-success)'
									: completionRate >= 30
										? 'var(--color-warning)'
										: 'var(--color-danger)',
						}}
						initial={{ width: 0 }}
						animate={{ width: `${completionRate}%` }}
						transition={{ duration: 0.8, ease: 'easeOut' }}
					/>
				</div>
				<p className="mt-2 text-xs text-[var(--color-text-muted)]">
					{completionRate >= 60
						? 'Great job! Your team is following through on action items.'
						: completionRate >= 30
							? 'Room for improvement. Consider reviewing open action items in your next retro.'
							: 'Action items need attention. Make them more actionable and assign clear owners.'}
				</p>
			</div>
		</div>
	);
});
