'use client';

import { memo } from 'react';
import type { FunnelStep } from '@retro/shared-types';

export const FunnelChart = memo(function FunnelChart({
	steps,
	height = 220,
}: {
	steps: FunnelStep[];
	height?: number;
}) {
	if (!steps.length) {
		return (
			<div
				className="flex items-center justify-center rounded-lg border"
				style={{
					height,
					backgroundColor: 'var(--color-surface)',
					borderColor: 'var(--color-border)',
				}}
			>
				<p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
					No data yet
				</p>
			</div>
		);
	}

	const maxCount = steps[0]?.count ?? 1;
	const colors = ['var(--color-primary)', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444'];

	return (
		<div className="space-y-2">
			{steps.map((step, i) => {
				const widthPct = maxCount > 0 ? (step.count / maxCount) * 100 : 0;
				const dropOff =
					i > 0 && steps[i - 1].count > 0
						? Math.round(((steps[i - 1].count - step.count) / steps[i - 1].count) * 100)
						: 0;

				return (
					<div key={step.name} className="space-y-1">
						<div className="flex items-center justify-between text-xs">
							<span style={{ color: 'var(--color-text-secondary)' }}>{step.name}</span>
							<span style={{ color: 'var(--color-text-muted)' }}>
								{step.count.toLocaleString()} ({step.rate}%)
								{i > 0 && dropOff > 0 && <span className="text-red-400 ml-1">-{dropOff}%</span>}
							</span>
						</div>
						<div
							className="h-7 rounded-md relative overflow-hidden"
							style={{ backgroundColor: 'var(--color-surface-hover)' }}
						>
							<div
								className="h-full rounded-md transition-all duration-500"
								style={{
									width: `${Math.max(widthPct, 2)}%`,
									backgroundColor: colors[i % colors.length],
									opacity: 0.8,
								}}
							/>
						</div>
					</div>
				);
			})}
		</div>
	);
});
