'use client';

import { memo } from 'react';

export interface HeatmapCell {
	row: string;
	col: string;
	value: number;
}

export const HeatmapChart = memo(function HeatmapChart({
	cells,
	rowLabels,
	colLabels,
	height = 300,
	formatValue,
}: {
	cells: HeatmapCell[];
	rowLabels: string[];
	colLabels: string[];
	height?: number;
	formatValue?: (v: number) => string;
}) {
	if (!cells.length) {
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

	const padding = { top: 30, right: 20, bottom: 10, left: 90 };
	const width = 600;
	const chartWidth = width - padding.left - padding.right;
	const chartHeight = height - padding.top - padding.bottom;
	const cellWidth = chartWidth / colLabels.length;
	const cellHeight = Math.min(chartHeight / rowLabels.length, 30);

	const cellMap = new Map<string, number>();
	let maxVal = 0;
	for (const cell of cells) {
		const key = `${cell.row}:${cell.col}`;
		cellMap.set(key, cell.value);
		if (cell.value > maxVal) maxVal = cell.value;
	}

	const getColor = (value: number): string => {
		if (maxVal === 0) return 'var(--color-surface-hover)';
		const intensity = value / maxVal;
		if (intensity === 0) return 'var(--color-surface-hover)';
		const alpha = Math.max(0.15, intensity * 0.85);
		return `rgba(16, 185, 129, ${alpha})`;
	};

	const fmt = formatValue ?? ((v: number) => `${v}%`);

	return (
		<div className="w-full overflow-x-auto">
			<svg
				viewBox={`0 0 ${width} ${padding.top + cellHeight * rowLabels.length + padding.bottom}`}
				className="w-full"
				preserveAspectRatio="xMidYMid meet"
			>
				{/* Column headers */}
				{colLabels.map((col, ci) => (
					<text
						key={col}
						x={padding.left + ci * cellWidth + cellWidth / 2}
						y={padding.top - 10}
						textAnchor="middle"
						fill="var(--color-text-muted)"
						fontSize="10"
						fontWeight="600"
					>
						{col}
					</text>
				))}

				{/* Rows */}
				{rowLabels.map((row, ri) => (
					<g key={row}>
						{/* Row label */}
						<text
							x={padding.left - 8}
							y={padding.top + ri * cellHeight + cellHeight / 2 + 4}
							textAnchor="end"
							fill="var(--color-text-muted)"
							fontSize="9"
						>
							{row.length > 12 ? row.slice(5) : row}
						</text>

						{/* Cells */}
						{colLabels.map((col, ci) => {
							const value = cellMap.get(`${row}:${col}`) ?? 0;
							return (
								<g key={col}>
									<rect
										x={padding.left + ci * cellWidth + 1}
										y={padding.top + ri * cellHeight + 1}
										width={cellWidth - 2}
										height={cellHeight - 2}
										fill={getColor(value)}
										rx="3"
									/>
									<text
										x={padding.left + ci * cellWidth + cellWidth / 2}
										y={padding.top + ri * cellHeight + cellHeight / 2 + 3}
										textAnchor="middle"
										fill={value > maxVal * 0.5 ? 'white' : 'var(--color-text-secondary)'}
										fontSize="9"
										fontWeight="500"
									>
										{fmt(value)}
									</text>
								</g>
							);
						})}
					</g>
				))}
			</svg>
		</div>
	);
});
