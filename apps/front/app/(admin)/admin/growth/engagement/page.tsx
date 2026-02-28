'use client';

import { memo, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import Activity from 'lucide-react/dist/esm/icons/activity';
import Target from 'lucide-react/dist/esm/icons/target';
import Clock from 'lucide-react/dist/esm/icons/clock';
import Filter from 'lucide-react/dist/esm/icons/filter';
import { StatCard } from '../../../../../components/admin/stat-card';
import {
	LineChart,
	BarChart,
	FunnelChart,
	PeriodSelector,
	ChartSkeleton,
	type Period,
} from '../../../../../components/growth';
import { useGrowthActiveUsers } from '../../../../../hooks/api/admin/use-growth-active-users';
import { useGrowthFeatures } from '../../../../../hooks/api/admin/use-growth-features';
import { useGrowthFunnel } from '../../../../../hooks/api/admin/use-growth-funnel';
import { useGrowthSessions } from '../../../../../hooks/api/admin/use-growth-sessions';
import type { GrowthQueryParams } from '@retro/shared-types';

function formatDuration(seconds: number): string {
	if (seconds < 60) return `${seconds}s`;
	const mins = Math.floor(seconds / 60);
	if (mins < 60) return `${mins}m`;
	const hrs = Math.floor(mins / 60);
	const remainMins = mins % 60;
	return `${hrs}h ${remainMins}m`;
}

const EngagementPage = memo(function EngagementPage() {
	const [period, setPeriod] = useState<Period>('30d');
	const queryParams = useMemo<GrowthQueryParams>(() => ({ period }), [period]);

	const { activeUsers, isLoading: activeUsersLoading } = useGrowthActiveUsers(queryParams);
	const { features, isLoading: featuresLoading } = useGrowthFeatures(queryParams);
	const { funnel, isLoading: funnelLoading } = useGrowthFunnel(queryParams);
	const { sessions, isLoading: sessionsLoading } = useGrowthSessions(queryParams);

	const isLoading = activeUsersLoading || featuresLoading || funnelLoading || sessionsLoading;

	const handlePeriodChange = useCallback((p: Period) => setPeriod(p), []);

	// Top feature
	const topFeature = features?.features[0];

	return (
		<div className="p-8">
			{/* Header */}
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						Engagement
					</h1>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						Feature adoption, conversion funnel, and session analytics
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
							label="Stickiness (DAU/MAU)"
							value={`${activeUsers?.current.stickiness ?? 0}%`}
							icon={<Activity className="w-5 h-5" />}
							description="Daily to monthly active ratio"
						/>
						<StatCard
							label="Top Feature"
							value={topFeature?.name ?? 'N/A'}
							icon={<Target className="w-5 h-5" />}
							description={
								topFeature
									? `${topFeature.adoptionRate}% adoption (${topFeature.usageCount} retros)`
									: undefined
							}
						/>
						<StatCard
							label="Avg Session Duration"
							value={formatDuration(sessions?.avgDuration ?? 0)}
							icon={<Clock className="w-5 h-5" />}
							description={`Median: ${formatDuration(sessions?.medianDuration ?? 0)}`}
						/>
						<StatCard
							label="Conversion Rate"
							value={`${funnel?.steps[funnel.steps.length - 1]?.rate ?? 0}%`}
							icon={<Filter className="w-5 h-5" />}
							description="Signup to first card"
						/>
					</>
				)}
			</div>

			{/* Row 1: Stickiness + Funnel */}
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
						DAU/WAU/MAU Stickiness
					</p>
					{activeUsersLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{
									data: activeUsers?.stickiness ?? [],
									color: 'var(--color-primary)',
									label: 'Stickiness %',
								},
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
						Conversion Funnel
					</p>
					{funnelLoading ? (
						<ChartSkeleton height={220} />
					) : (
						<FunnelChart steps={funnel?.steps ?? []} />
					)}
				</motion.div>
			</div>

			{/* Row 2: Feature Adoption + Session Duration */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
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
						Feature Adoption
					</p>
					{featuresLoading ? (
						<ChartSkeleton />
					) : (
						<BarChart
							items={
								features?.features.map((f) => ({
									label: f.name,
									value: f.adoptionRate,
								})) ?? []
							}
							color="var(--color-primary)"
						/>
					)}
				</motion.div>

				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.3 }}
					className="p-5 rounded-lg border"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<p
						className="text-xs font-medium uppercase tracking-wider mb-4"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Sessions Per Day
					</p>
					{sessionsLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{
									data: sessions?.sessionsByDay ?? [],
									color: '#8b5cf6',
									label: 'Sessions',
								},
							]}
						/>
					)}
				</motion.div>
			</div>

			{/* Feature Details Table */}
			{!featuresLoading && features?.features.length ? (
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.4 }}
					className="p-5 rounded-lg border"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<p
						className="text-xs font-medium uppercase tracking-wider mb-4"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Feature Usage Details
					</p>
					<div className="overflow-x-auto">
						<table className="w-full text-sm">
							<thead>
								<tr className="border-b text-left" style={{ borderColor: 'var(--color-border)' }}>
									<th className="pb-2 font-medium" style={{ color: 'var(--color-text-muted)' }}>
										Feature
									</th>
									<th
										className="pb-2 font-medium text-right"
										style={{ color: 'var(--color-text-muted)' }}
									>
										Adoption Rate
									</th>
									<th
										className="pb-2 font-medium text-right"
										style={{ color: 'var(--color-text-muted)' }}
									>
										Usage Count
									</th>
									<th
										className="pb-2 font-medium text-right"
										style={{ color: 'var(--color-text-muted)' }}
									>
										Total Retros
									</th>
								</tr>
							</thead>
							<tbody>
								{features.features.map((f) => (
									<tr
										key={f.name}
										className="border-b last:border-0"
										style={{ borderColor: 'var(--color-border)' }}
									>
										<td className="py-2.5" style={{ color: 'var(--color-text-primary)' }}>
											{f.name}
										</td>
										<td
											className="py-2.5 text-right"
											style={{ color: 'var(--color-text-secondary)' }}
										>
											<div className="flex items-center justify-end gap-2">
												<div
													className="h-1.5 rounded-full"
													style={{
														width: `${Math.max(f.adoptionRate, 2)}%`,
														maxWidth: '80px',
														backgroundColor: 'var(--color-primary)',
														opacity: 0.7,
													}}
												/>
												{f.adoptionRate}%
											</div>
										</td>
										<td
											className="py-2.5 text-right"
											style={{ color: 'var(--color-text-secondary)' }}
										>
											{f.usageCount.toLocaleString()}
										</td>
										<td className="py-2.5 text-right" style={{ color: 'var(--color-text-muted)' }}>
											{f.totalRetros.toLocaleString()}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</motion.div>
			) : null}
		</div>
	);
});

export default EngagementPage;
