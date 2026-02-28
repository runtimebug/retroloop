'use client';

import { memo, useState, useCallback } from 'react';
import type { Period } from './period-selector';

export type Granularity = 'day' | 'week' | 'month';

export interface TimeRangeValue {
	period: Period;
	granularity: Granularity;
	startDate?: string;
	endDate?: string;
}

const PERIODS: { value: Period; label: string }[] = [
	{ value: '7d', label: '7d' },
	{ value: '30d', label: '30d' },
	{ value: '90d', label: '90d' },
	{ value: '6m', label: '6m' },
	{ value: '1y', label: '1y' },
	{ value: 'all', label: 'All' },
];

const GRANULARITIES: { value: Granularity; label: string }[] = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' },
	{ value: 'month', label: 'Month' },
];

export const TimeRangeSelector = memo(function TimeRangeSelector({
	value,
	onChange,
}: {
	value: TimeRangeValue;
	onChange: (v: TimeRangeValue) => void;
}) {
	const [showCustom, setShowCustom] = useState(false);

	const handlePeriodChange = useCallback(
		(period: Period) => {
			setShowCustom(false);
			onChange({ ...value, period, startDate: undefined, endDate: undefined });
		},
		[value, onChange],
	);

	const handleGranularityChange = useCallback(
		(granularity: Granularity) => {
			onChange({ ...value, granularity });
		},
		[value, onChange],
	);

	const handleCustomToggle = useCallback(() => {
		setShowCustom((prev) => !prev);
	}, []);

	const handleStartDateChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			onChange({ ...value, startDate: e.target.value || undefined });
		},
		[value, onChange],
	);

	const handleEndDateChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			onChange({ ...value, endDate: e.target.value || undefined });
		},
		[value, onChange],
	);

	return (
		<div className="flex flex-col gap-2 items-end">
			<div className="flex gap-2 items-center">
				{/* Period selector */}
				<div
					className="flex gap-0.5 p-1 rounded-lg"
					style={{ backgroundColor: 'var(--color-surface-hover)' }}
				>
					{PERIODS.map((p) => (
						<button
							key={p.value}
							onClick={() => handlePeriodChange(p.value)}
							className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors"
							style={
								value.period === p.value && !value.startDate
									? { backgroundColor: 'var(--color-primary)', color: 'white' }
									: { color: 'var(--color-text-secondary)' }
							}
						>
							{p.label}
						</button>
					))}
					<button
						onClick={handleCustomToggle}
						className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors"
						style={
							showCustom || value.startDate
								? { backgroundColor: 'var(--color-primary)', color: 'white' }
								: { color: 'var(--color-text-secondary)' }
						}
					>
						Custom
					</button>
				</div>

				{/* Granularity toggle */}
				<div
					className="flex gap-0.5 p-1 rounded-lg"
					style={{ backgroundColor: 'var(--color-surface-hover)' }}
				>
					{GRANULARITIES.map((g) => (
						<button
							key={g.value}
							onClick={() => handleGranularityChange(g.value)}
							className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors"
							style={
								value.granularity === g.value
									? { backgroundColor: 'var(--color-primary)', color: 'white' }
									: { color: 'var(--color-text-secondary)' }
							}
						>
							{g.label}
						</button>
					))}
				</div>
			</div>

			{/* Custom date range */}
			{(showCustom || value.startDate) && (
				<div className="flex gap-2 items-center">
					<input
						type="date"
						value={value.startDate ?? ''}
						onChange={handleStartDateChange}
						className="px-2 py-1 text-xs rounded-md border"
						style={{
							backgroundColor: 'var(--color-surface)',
							borderColor: 'var(--color-border)',
							color: 'var(--color-text-primary)',
						}}
					/>
					<span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
						to
					</span>
					<input
						type="date"
						value={value.endDate ?? ''}
						onChange={handleEndDateChange}
						className="px-2 py-1 text-xs rounded-md border"
						style={{
							backgroundColor: 'var(--color-surface)',
							borderColor: 'var(--color-border)',
							color: 'var(--color-text-primary)',
						}}
					/>
				</div>
			)}
		</div>
	);
});
