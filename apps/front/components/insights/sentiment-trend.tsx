'use client';

import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import type { SentimentTrendPoint } from '@retro/shared-types';

interface SentimentTrendProps {
	data: SentimentTrendPoint[];
	className?: string;
}

export const SentimentTrend = memo(function SentimentTrend({
	data,
	className = '',
}: SentimentTrendProps) {
	const chartData = useMemo(() => {
		if (data.length === 0) return null;

		const width = 600;
		const height = 200;
		const padding = { top: 20, right: 30, bottom: 40, left: 50 };
		const chartWidth = width - padding.left - padding.right;
		const chartHeight = height - padding.top - padding.bottom;

		// Calculate scales
		const minScore = Math.min(...data.map((d) => d.sentimentScore), -100);
		const maxScore = Math.max(...data.map((d) => d.sentimentScore), 100);
		const scoreRange = maxScore - minScore || 1;

		const xScale = (index: number) => padding.left + (index / (data.length - 1 || 1)) * chartWidth;
		const yScale = (score: number) =>
			padding.top + chartHeight - ((score - minScore) / scoreRange) * chartHeight;

		// Generate path for the trend line
		const pathD = data
			.map((point, index) => {
				const x = xScale(index);
				const y = yScale(point.sentimentScore);
				return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
			})
			.join(' ');

		// Generate area path for gradient fill
		const areaD = pathD
			? `${pathD} L ${xScale(data.length - 1)} ${padding.top + chartHeight} L ${padding.left} ${padding.top + chartHeight} Z`
			: '';

		return {
			width,
			height,
			padding,
			chartWidth,
			chartHeight,
			minScore,
			maxScore,
			xScale,
			yScale,
			pathD,
			areaD,
		};
	}, [data]);

	if (!chartData) {
		return (
			<div
				className={`flex items-center justify-center min-h-50 text-(--color-text-muted) text-sm ${className}`}
			>
				No retrospective data available yet.
			</div>
		);
	}

	const { width, height, padding, chartHeight, minScore, maxScore, xScale, yScale, pathD, areaD } =
		chartData;

	return (
		<div className={`w-full overflow-x-auto ${className}`}>
			<svg
				viewBox={`0 0 ${width} ${height}`}
				className="w-full max-w-full"
				preserveAspectRatio="xMidYMid meet"
			>
				<defs>
					<linearGradient id="sentimentGradient" x1="0%" y1="0%" x2="0%" y2="100%">
						<stop offset="0%" stopColor="var(--color-success)" stopOpacity="0.3" />
						<stop offset="50%" stopColor="var(--color-info)" stopOpacity="0.1" />
						<stop offset="100%" stopColor="var(--color-danger)" stopOpacity="0.3" />
					</linearGradient>
				</defs>

				{/* Grid lines */}
				{[-50, 0, 50].map((tick) => (
					<line
						key={tick}
						x1={padding.left}
						y1={yScale(tick)}
						x2={width - padding.right}
						y2={yScale(tick)}
						stroke="var(--color-border)"
						strokeWidth="1"
						strokeDasharray="4 4"
					/>
				))}

				{/* Area fill */}
				{areaD && <path d={areaD} fill="url(#sentimentGradient)" stroke="none" opacity="0.5" />}

				{/* Trend line */}
				{pathD && (
					<motion.path
						d={pathD}
						fill="none"
						stroke="var(--color-primary)"
						strokeWidth="2"
						initial={{ pathLength: 0 }}
						animate={{ pathLength: 1 }}
						transition={{ duration: 1, ease: 'easeOut' }}
					/>
				)}

				{/* Data points */}
				{data.map((point, index) => {
					const x = xScale(index);
					const y = yScale(point.sentimentScore);
					const color =
						point.sentimentScore > 20
							? 'var(--color-success)'
							: point.sentimentScore < -20
								? 'var(--color-danger)'
								: 'var(--color-warning)';

					return (
						<motion.circle
							key={point.retrospectiveId}
							cx={x}
							cy={y}
							r="5"
							fill={color}
							stroke="var(--color-surface)"
							strokeWidth="2"
							initial={{ scale: 0 }}
							animate={{ scale: 1 }}
							transition={{ delay: index * 0.1 }}
						>
							<title>
								{point.retrospectiveTitle} {'\n'}
								Score: {point.sentimentScore > 0 ? '+' : ''}
								{point.sentimentScore} {'\n'}
								Date: {new Date(point.date).toLocaleDateString()}
							</title>
						</motion.circle>
					);
				})}

				{/* Y-axis labels */}
				<text
					x={padding.left - 10}
					y={yScale(maxScore)}
					textAnchor="end"
					className="text-xs fill-(--color-text-muted)"
				>
					Positive
				</text>
				<text
					x={padding.left - 10}
					y={padding.top + chartHeight / 2}
					textAnchor="end"
					className="text-xs fill-(--color-text-muted)"
				>
					Neutral
				</text>
				<text
					x={padding.left - 10}
					y={yScale(minScore)}
					textAnchor="end"
					className="text-xs fill-(--color-text-muted)"
				>
					Negative
				</text>

				{/* Zero line */}
				<line
					x1={padding.left}
					y1={yScale(0)}
					x2={width - padding.right}
					y2={yScale(0)}
					stroke="var(--color-text-muted)"
					strokeWidth="1"
					opacity="0.5"
				/>

				{/* X-axis labels (show first, middle, last) */}
				{Array.from(new Set([0, Math.floor(data.length / 2), data.length - 1])).map((index) => {
					const point = data[index];
					if (!point) return null;
					return (
						<text
							key={index}
							x={xScale(index)}
							y={height - 10}
							textAnchor="middle"
							className="text-xs fill-(--color-text-muted)"
							transform={`rotate(-30, ${xScale(index)}, ${height - 10})`}
						>
							{new Date(point.date).toLocaleDateString(undefined, {
								month: 'short',
								day: 'numeric',
							})}
						</text>
					);
				})}
			</svg>
		</div>
	);
});
