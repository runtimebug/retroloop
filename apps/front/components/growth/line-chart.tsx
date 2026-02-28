'use client';

import { memo } from 'react';
import type { TimeSeriesPoint } from '@retro/shared-types';

export const LineChart = memo(function LineChart({
	datasets,
	height = 200,
}: {
	datasets: { data: TimeSeriesPoint[]; color: string; label: string }[];
	height?: number;
}) {
	const allEmpty = datasets.every((ds) => !ds.data.length);
	if (allEmpty) {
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

	const padding = { top: 20, right: 20, bottom: 30, left: 50 };
	const width = 600;
	const chartWidth = width - padding.left - padding.right;
	const chartHeight = height - padding.top - padding.bottom;

	const allValues = datasets.flatMap((ds) => ds.data.map((d) => d.value));
	const maxVal = Math.max(...allValues, 1);
	const minVal = Math.min(...allValues, 0);
	const valueRange = maxVal - minVal || 1;

	const longestDataset = datasets.reduce((a, b) => (a.data.length >= b.data.length ? a : b));
	const xLabels = longestDataset.data;

	return (
		<div className="w-full">
			<svg
				viewBox={`0 0 ${width} ${height}`}
				className="w-full"
				preserveAspectRatio="xMidYMid meet"
			>
				{[0, 0.25, 0.5, 0.75, 1].map((frac) => {
					const y = padding.top + chartHeight * (1 - frac);
					const val = Math.round(minVal + valueRange * frac);
					return (
						<g key={frac}>
							<line
								x1={padding.left}
								y1={y}
								x2={width - padding.right}
								y2={y}
								stroke="var(--color-border)"
								strokeWidth="1"
								strokeDasharray={frac > 0 && frac < 1 ? '4,4' : '0'}
							/>
							<text
								x={padding.left - 8}
								y={y + 4}
								textAnchor="end"
								fill="var(--color-text-muted)"
								fontSize="10"
							>
								{val.toLocaleString()}
							</text>
						</g>
					);
				})}

				{datasets.map((ds) => {
					if (!ds.data.length) return null;
					const points = ds.data.map((d, i) => {
						const x = padding.left + (i / Math.max(ds.data.length - 1, 1)) * chartWidth;
						const y = padding.top + chartHeight * (1 - (d.value - minVal) / valueRange);
						return `${x},${y}`;
					});
					const pathD = `M ${points.join(' L ')}`;
					const areaD = `${pathD} L ${padding.left + chartWidth},${padding.top + chartHeight} L ${padding.left},${padding.top + chartHeight} Z`;

					return (
						<g key={ds.label}>
							<path d={areaD} fill={ds.color} opacity="0.08" />
							<path
								d={pathD}
								fill="none"
								stroke={ds.color}
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</g>
					);
				})}

				{xLabels.length > 0 &&
					[0, Math.floor(xLabels.length / 2), xLabels.length - 1]
						.filter((i, idx, arr) => arr.indexOf(i) === idx)
						.map((i) => {
							const x = padding.left + (i / Math.max(xLabels.length - 1, 1)) * chartWidth;
							return (
								<text
									key={i}
									x={x}
									y={height - 5}
									textAnchor="middle"
									fill="var(--color-text-muted)"
									fontSize="10"
								>
									{xLabels[i].date.slice(5)}
								</text>
							);
						})}
			</svg>

			{datasets.length > 1 && (
				<div className="flex gap-4 mt-2 justify-center">
					{datasets.map((ds) => (
						<div key={ds.label} className="flex items-center gap-1.5">
							<div className="w-3 h-0.5 rounded-full" style={{ backgroundColor: ds.color }} />
							<span className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
								{ds.label}
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	);
});
