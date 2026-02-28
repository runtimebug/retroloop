'use client';

export function ChartSkeleton({ height = 200 }: { height?: number }) {
	return (
		<div
			className="rounded-lg border animate-pulse"
			style={{
				height,
				backgroundColor: 'var(--color-surface)',
				borderColor: 'var(--color-border)',
			}}
		/>
	);
}
