'use client';

import { memo, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import UserCheck from 'lucide-react/dist/esm/icons/user-check';
import UserX from 'lucide-react/dist/esm/icons/user-x';
import AlertTriangle from 'lucide-react/dist/esm/icons/alert-triangle';
import Users from 'lucide-react/dist/esm/icons/users';
import { StatCard } from '../../../../../components/admin/stat-card';
import {
	LineChart,
	BarChart,
	HeatmapChart,
	PeriodSelector,
	ChartSkeleton,
	type Period,
	type HeatmapCell,
} from '../../../../../components/growth';
import { useGrowthRetention } from '../../../../../hooks/api/admin/use-growth-retention';
import { useGrowthChurn } from '../../../../../hooks/api/admin/use-growth-churn';
import type { GrowthQueryParams } from '@retro/shared-types';

const RetentionPage = memo(function RetentionPage() {
	const [period, setPeriod] = useState<Period>('90d');
	const queryParams = useMemo<GrowthQueryParams>(() => ({ period }), [period]);

	const { retention, isLoading: retentionLoading } = useGrowthRetention(queryParams);
	const { churn, isLoading: churnLoading } = useGrowthChurn(queryParams);

	const isLoading = retentionLoading || churnLoading;

	const handlePeriodChange = useCallback((p: Period) => setPeriod(p), []);

	// Build retention curve data from cohorts
	const retentionCurves = useMemo(() => {
		if (!retention?.cohorts.length) return { day1: [], day7: [], day30: [] };
		return {
			day1: retention.cohorts.map((c) => ({ date: c.cohortWeek, value: c.day1Rate })),
			day7: retention.cohorts.map((c) => ({ date: c.cohortWeek, value: c.day7Rate })),
			day30: retention.cohorts.map((c) => ({ date: c.cohortWeek, value: c.day30Rate })),
		};
	}, [retention]);

	// Build heatmap data
	const heatmapData = useMemo(() => {
		if (!retention?.cohorts.length) return { cells: [] as HeatmapCell[], rows: [] as string[] };
		const rows = retention.cohorts.map((c) => c.cohortWeek);
		const cells: HeatmapCell[] = [];
		for (const cohort of retention.cohorts) {
			cells.push({ row: cohort.cohortWeek, col: 'Day 1', value: cohort.day1Rate });
			cells.push({ row: cohort.cohortWeek, col: 'Day 7', value: cohort.day7Rate });
			cells.push({ row: cohort.cohortWeek, col: 'Day 30', value: cohort.day30Rate });
		}
		return { cells, rows };
	}, [retention]);

	// Latest cohort retention
	const latestCohort = retention?.cohorts[retention.cohorts.length - 1];

	return (
		<div className="p-8">
			{/* Header */}
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						Retention & Churn
					</h1>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						Cohort retention analysis and churn metrics
					</p>
				</div>
				<PeriodSelector value={period} onChange={handlePeriodChange} />
			</div>

			{/* KPI Cards */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
				{isLoading ? (
					Array.from({ length: 4 }).map((_, i) => (
						<div
							key={i}
							className="p-5 rounded-lg border animate-pulse h-28"
							style={{
								backgroundColor: 'var(--color-surface)',
								borderColor: 'var(--color-border)',
							}}
						/>
					))
				) : (
					<>
						<StatCard
							label="Day 1 Retention"
							value={`${latestCohort?.day1Rate ?? 0}%`}
							icon={<UserCheck className="w-5 h-5" />}
							description="Latest cohort"
						/>
						<StatCard
							label="Day 7 Retention"
							value={`${latestCohort?.day7Rate ?? 0}%`}
							icon={<Users className="w-5 h-5" />}
							description="Latest cohort"
						/>
						<StatCard
							label="Churn Rate"
							value={`${churn?.rate ?? 0}%`}
							icon={<UserX className="w-5 h-5" />}
							description={`${churn?.churned ?? 0} churned users`}
						/>
						<StatCard
							label="At Risk"
							value={churn?.atRisk ?? 0}
							icon={<AlertTriangle className="w-5 h-5" />}
							description="14-30 days inactive"
						/>
					</>
				)}
			</div>

			{/* Retention Curves */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					className="p-5 rounded-lg border"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<p
						className="text-xs font-medium uppercase tracking-wider mb-4"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Retention Curves
					</p>
					{retentionLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{ data: retentionCurves.day1, color: 'var(--color-primary)', label: 'Day 1' },
								{ data: retentionCurves.day7, color: '#f59e0b', label: 'Day 7' },
								{ data: retentionCurves.day30, color: '#10b981', label: 'Day 30' },
							]}
						/>
					)}
				</motion.div>

				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.1 }}
					className="p-5 rounded-lg border"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<p
						className="text-xs font-medium uppercase tracking-wider mb-4"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Churn by Week
					</p>
					{churnLoading ? (
						<ChartSkeleton />
					) : (
						<BarChart
							items={
								churn?.byPeriod.map((p) => ({
									label: p.date.slice(5),
									value: p.value,
								})) ?? []
							}
							color="#ef4444"
						/>
					)}
				</motion.div>
			</div>

			{/* Cohort Heatmap */}
			<motion.div
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.2 }}
				className="p-5 rounded-lg border"
				style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
			>
				<p
					className="text-xs font-medium uppercase tracking-wider mb-4"
					style={{ color: 'var(--color-text-muted)' }}
				>
					Cohort Retention Heatmap
				</p>
				{retentionLoading ? (
					<ChartSkeleton height={300} />
				) : (
					<HeatmapChart
						cells={heatmapData.cells}
						rowLabels={heatmapData.rows}
						colLabels={['Day 1', 'Day 7', 'Day 30']}
						height={Math.max(200, heatmapData.rows.length * 32 + 50)}
					/>
				)}
			</motion.div>
		</div>
	);
});

export default RetentionPage;
