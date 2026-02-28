'use client';

import { memo, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import UserPlus from 'lucide-react/dist/esm/icons/user-plus';
import TrendingUp from 'lucide-react/dist/esm/icons/trending-up';
import Mail from 'lucide-react/dist/esm/icons/mail';
import Filter from 'lucide-react/dist/esm/icons/filter';
import Download from 'lucide-react/dist/esm/icons/download';
import { StatCard } from '../../../../../components/admin/stat-card';
import {
	LineChart,
	BarChart,
	DonutChart,
	FunnelChart,
	PeriodSelector,
	ChartSkeleton,
	type Period,
} from '../../../../../components/growth';
import { useGrowthSignups } from '../../../../../hooks/api/admin/use-growth-signups';
import { useGrowthFunnel } from '../../../../../hooks/api/admin/use-growth-funnel';
import { exportTableToCsv } from '../../../../../lib/csv-export';
import type { GrowthQueryParams } from '@retro/shared-types';

const AcquisitionPage = memo(function AcquisitionPage() {
	const [period, setPeriod] = useState<Period>('30d');
	const queryParams = useMemo<GrowthQueryParams>(() => ({ period }), [period]);

	const { signups, isLoading: signupsLoading } = useGrowthSignups(queryParams);
	const { funnel, isLoading: funnelLoading } = useGrowthFunnel(queryParams);

	const isLoading = signupsLoading || funnelLoading;

	const handlePeriodChange = useCallback((p: Period) => setPeriod(p), []);

	// Weekly signup breakdown for bar chart
	const weeklySignups = useMemo(() => {
		if (!signups?.weekly?.length) return [];
		return signups.weekly.map((w) => ({
			label: w.date.slice(5),
			value: w.value,
		}));
	}, [signups]);

	const handleExportSignups = useCallback(() => {
		if (!signups?.daily?.length) return;
		exportTableToCsv(
			signups.daily,
			[
				{ header: 'Date', accessor: (r) => r.date },
				{ header: 'Signups', accessor: (r) => r.value },
			],
			`signups-${period}`,
		);
	}, [signups, period]);

	return (
		<div className="p-8">
			{/* Header */}
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						Acquisition
					</h1>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						Signup trends, source breakdown, and conversion funnel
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
							label="Total Signups"
							value={signups?.total ?? 0}
							icon={<UserPlus className="w-5 h-5" />}
							description={`${period} period`}
						/>
						<StatCard
							label="Cumulative Users"
							value={signups?.cumulative[signups.cumulative.length - 1]?.value ?? 0}
							icon={<TrendingUp className="w-5 h-5" />}
							description="Running total"
						/>
						<StatCard
							label="Email Signups"
							value={signups?.byMethod.email ?? 0}
							icon={<Mail className="w-5 h-5" />}
							description={`${signups?.total ? Math.round((signups.byMethod.email / signups.total) * 100) : 0}% of total`}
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

			{/* Row 1: Signup Trend + Cumulative */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					className="p-5 rounded-lg border"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<div className="flex items-center justify-between mb-4">
						<p
							className="text-xs font-medium uppercase tracking-wider"
							style={{ color: 'var(--color-text-muted)' }}
						>
							Signup Trend
						</p>
						<button
							onClick={handleExportSignups}
							className="p-1 rounded-md transition-colors hover:bg-[var(--color-surface-hover)]"
							title="Export CSV"
						>
							<Download className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
						</button>
					</div>
					{signupsLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{
									data: signups?.daily ?? [],
									color: 'var(--color-primary)',
									label: 'Daily Signups',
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
						Cumulative Signups
					</p>
					{signupsLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{
									data: signups?.cumulative ?? [],
									color: '#10b981',
									label: 'Cumulative',
								},
							]}
						/>
					)}
				</motion.div>
			</div>

			{/* Row 2: Source Breakdown + Verification Rate */}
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
						Signup Source Breakdown
					</p>
					{signupsLoading ? (
						<ChartSkeleton height={140} />
					) : (
						<div className="flex items-center justify-center py-4">
							<DonutChart
								segments={[
									{
										value: signups?.byMethod.email ?? 0,
										color: 'var(--color-primary)',
										label: 'Email',
									},
									{
										value: signups?.byMethod.google ?? 0,
										color: '#f59e0b',
										label: 'Google',
									},
								]}
							/>
						</div>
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
						Weekly Signups
					</p>
					{signupsLoading ? (
						<ChartSkeleton />
					) : (
						<BarChart items={weeklySignups} color="var(--color-primary)" />
					)}
				</motion.div>
			</div>

			{/* Conversion Funnel - full width */}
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
					Conversion Funnel
				</p>
				{funnelLoading ? (
					<ChartSkeleton height={250} />
				) : (
					<FunnelChart steps={funnel?.steps ?? []} />
				)}
			</motion.div>
		</div>
	);
});

export default AcquisitionPage;
