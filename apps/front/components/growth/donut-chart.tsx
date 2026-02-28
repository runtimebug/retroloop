'use client';

import { memo } from 'react';

export interface DonutSegment {
	value: number;
	color: string;
	label: string;
}

export const DonutChart = memo(function DonutChart({
	segments,
	size = 120,
}: {
	segments: DonutSegment[];
	size?: number;
}) {
	const total = segments.reduce((sum, s) => sum + s.value, 0);
	if (total === 0) {
		return (
			<div className="flex items-center justify-center" style={{ width: size, height: size }}>
				<p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
					No data
				</p>
			</div>
		);
	}

	const center = size / 2;
	const radius = size / 2 - 10;
	const strokeWidth = 20;
	const circumference = 2 * Math.PI * radius;

	let offset = 0;
	const arcs = segments.map((seg) => {
		const pct = seg.value / total;
		const dashArray = `${circumference * pct} ${circumference * (1 - pct)}`;
		const dashOffset = -offset * circumference;
		offset += pct;
		return { ...seg, dashArray, dashOffset, pct };
	});

	return (
		<div className="flex items-center gap-4">
			<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
				{arcs.map((arc) => (
					<circle
						key={arc.label}
						cx={center}
						cy={center}
						r={radius}
						fill="none"
						stroke={arc.color}
						strokeWidth={strokeWidth}
						strokeDasharray={arc.dashArray}
						strokeDashoffset={arc.dashOffset}
						transform={`rotate(-90 ${center} ${center})`}
						strokeLinecap="round"
					/>
				))}
				<text
					x={center}
					y={center}
					textAnchor="middle"
					dominantBaseline="central"
					fill="var(--color-text-primary)"
					fontSize="18"
					fontWeight="bold"
				>
					{total.toLocaleString()}
				</text>
			</svg>
			<div className="space-y-1.5">
				{arcs.map((arc) => (
					<div key={arc.label} className="flex items-center gap-2">
						<div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: arc.color }} />
						<span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
							{arc.label}: {arc.value.toLocaleString()} ({Math.round(arc.pct * 100)}%)
						</span>
					</div>
				))}
			</div>
		</div>
	);
});
