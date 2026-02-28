'use client';

import { memo } from 'react';

export interface BarChartItem {
	label: string;
	value: number;
	color?: string;
}

export const BarChart = memo(function BarChart({
	items,
	height = 200,
	color = 'var(--color-primary)',
}: {
	items: BarChartItem[];
	height?: number;
	color?: string;
}) {
	if (!items.length) {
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

	const padding = { top: 20, right: 20, bottom: 40, left: 50 };
	const width = 600;
	const chartWidth = width - padding.left - padding.right;
	const chartHeight = height - padding.top - padding.bottom;
	const maxVal = Math.max(...items.map((item) => item.value), 1);
	const barWidth = Math.min(chartWidth / items.length - 4, 40);
	const gap = (chartWidth - barWidth * items.length) / (items.length + 1);

	return (
		<div className="w-full">
			<svg
				viewBox={`0 0 ${width} ${height}`}
				className="w-full"
				preserveAspectRatio="xMidYMid meet"
			>
				{[0, 0.25, 0.5, 0.75, 1].map((frac) => {
					const y = padding.top + chartHeight * (1 - frac);
					const val = Math.round(maxVal * frac);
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

				{items.map((item, i) => {
					const barHeight = (item.value / maxVal) * chartHeight;
					const x = padding.left + gap + i * (barWidth + gap);
					const y = padding.top + chartHeight - barHeight;

					return (
						<g key={item.label}>
							<rect
								x={x}
								y={y}
								width={barWidth}
								height={barHeight}
								fill={item.color ?? color}
								rx="2"
								opacity="0.85"
							/>
							<text
								x={x + barWidth / 2}
								y={height - 5}
								textAnchor="middle"
								fill="var(--color-text-muted)"
								fontSize="9"
								transform={
									items.length > 6 ? `rotate(-30, ${x + barWidth / 2}, ${height - 5})` : ''
								}
							>
								{item.label.length > 12 ? `${item.label.slice(0, 10)}..` : item.label}
							</text>
						</g>
					);
				})}
			</svg>
		</div>
	);
});
