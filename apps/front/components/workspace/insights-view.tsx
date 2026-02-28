'use client';

import dynamic from 'next/dynamic';
import { useInsights } from '../../hooks/api/use-insights';

// Dynamic import for heavy insights dashboard with chart components
const InsightsDashboard = dynamic(
	() =>
		import('../insights/insights-dashboard').then((mod) => ({ default: mod.InsightsDashboard })),
	{
		ssr: false,
		loading: () => (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="flex items-center gap-3 text-[var(--color-text-muted)]">
					<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
					<span>Loading insights...</span>
				</div>
			</div>
		),
	},
);

interface InsightsViewProps {
	workspaceId: string;
}

export function InsightsView({ workspaceId }: InsightsViewProps) {
	const { insights, isLoading, mutate } = useInsights({ workspaceId });

	if (!insights) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="flex items-center gap-3 text-[var(--color-text-muted)]">
					<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
					<span>Loading insights...</span>
				</div>
			</div>
		);
	}

	return (
		<InsightsDashboard
			insights={insights}
			isLoading={isLoading}
			onRefresh={() => {
				void mutate();
			}}
		/>
	);
}
