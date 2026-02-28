'use client';

import { memo } from 'react';

export type Period = '7d' | '30d' | '90d' | '6m' | '1y' | 'all';

const PERIODS: { value: Period; label: string }[] = [
	{ value: '7d', label: '7 days' },
	{ value: '30d', label: '30 days' },
	{ value: '90d', label: '90 days' },
	{ value: '6m', label: '6 months' },
	{ value: '1y', label: '1 year' },
	{ value: 'all', label: 'All time' },
];

export const PeriodSelector = memo(function PeriodSelector({
	value,
	onChange,
}: {
	value: Period;
	onChange: (p: Period) => void;
}) {
	return (
		<div
			className="flex gap-1 p-1 rounded-lg"
			style={{ backgroundColor: 'var(--color-surface-hover)' }}
		>
			{PERIODS.map((p) => (
				<button
					key={p.value}
					onClick={() => onChange(p.value)}
					className="px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
					style={
						value === p.value
							? { backgroundColor: 'var(--color-primary)', color: 'white' }
							: { color: 'var(--color-text-secondary)' }
					}
				>
					{p.label}
				</button>
			))}
		</div>
	);
});
