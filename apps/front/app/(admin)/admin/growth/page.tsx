'use client';

import { memo, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import Users from 'lucide-react/dist/esm/icons/users';
import Activity from 'lucide-react/dist/esm/icons/activity';
import UserPlus from 'lucide-react/dist/esm/icons/user-plus';
import Clock from 'lucide-react/dist/esm/icons/clock';
import Mail from 'lucide-react/dist/esm/icons/mail';
import Chrome from 'lucide-react/dist/esm/icons/chrome';
import RefreshCw from 'lucide-react/dist/esm/icons/refresh-cw';
import { StatCard } from '../../../../components/admin/stat-card';
import {
	LineChart,
	DonutChart,
	PeriodSelector,
	ChartSkeleton,
	type Period,
} from '../../../../components/growth';
import { useGrowthSignups } from '../../../../hooks/api/admin/use-growth-signups';
import { useGrowthActiveUsers } from '../../../../hooks/api/admin/use-growth-active-users';
import { useGrowthSessions } from '../../../../hooks/api/admin/use-growth-sessions';
import type { GrowthQueryParams } from '@retro/shared-types';

function formatDuration(seconds: number): string {
	if (seconds < 60) return `${seconds}s`;
	const mins = Math.floor(seconds / 60);
	if (mins < 60) return `${mins}m`;
	const hrs = Math.floor(mins / 60);
	const remainMins = mins % 60;
	return `${hrs}h ${remainMins}m`;
}

const AUTO_REFRESH_INTERVAL = 30000; // 30 seconds

const GrowthDashboard = memo(function GrowthDashboard() {
	const [period, setPeriod] = useState<Period>('30d');
	const [autoRefresh, setAutoRefresh] = useState(false);

	const queryParams = useMemo<GrowthQueryParams>(() => ({ period }), [period]);
	const refreshInterval = autoRefresh ? AUTO_REFRESH_INTERVAL : undefined;

	const {
		signups,
		isLoading: signupsLoading,
		mutate: mutateSignups,
	} = useGrowthSignups(queryParams, refreshInterval);
	const {
		activeUsers,
		isLoading: activeUsersLoading,
		mutate: mutateActiveUsers,
	} = useGrowthActiveUsers(queryParams, refreshInterval);
	const {
		sessions,
		isLoading: sessionsLoading,
		mutate: mutateSessions,
	} = useGrowthSessions(queryParams, refreshInterval);

	const isLoading = signupsLoading || activeUsersLoading || sessionsLoading;

	const handlePeriodChange = useCallback((p: Period) => setPeriod(p), []);

	const handleRefresh = useCallback(() => {
		void mutateSignups();
		void mutateActiveUsers();
		void mutateSessions();
	}, [mutateSignups, mutateActiveUsers, mutateSessions]);

	const handleAutoRefreshToggle = useCallback(() => {
		setAutoRefresh((prev) => !prev);
	}, []);

	return (
		<div className="p-8">
			{/* Header */}
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						Growth Analytics
					</h1>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						User acquisition, engagement, and session metrics
					</p>
				</div>
				<div className="flex items-center gap-3">
					<div className="flex items-center gap-1.5">
						<button
							onClick={handleRefresh}
							className="p-1.5 rounded-md transition-colors hover:bg-[var(--color-surface-hover)]"
							title="Refresh data"
						>
							<RefreshCw className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
						</button>
						<button
							onClick={handleAutoRefreshToggle}
							className="px-2 py-1 rounded-md text-xs font-medium transition-colors"
							style={
								autoRefresh
									? { backgroundColor: 'var(--color-primary)', color: 'white' }
									: {
											backgroundColor: 'var(--color-surface-hover)',
											color: 'var(--color-text-secondary)',
										}
							}
						>
							{autoRefresh ? 'Auto: ON' : 'Auto: OFF'}
						</button>
					</div>
					<PeriodSelector value={period} onChange={handlePeriodChange} />
				</div>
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
							description={`${signups?.byMethod.email ?? 0} email, ${signups?.byMethod.google ?? 0} Google`}
						/>
						<StatCard
							label="DAU"
							value={activeUsers?.current.dau ?? 0}
							icon={<Activity className="w-5 h-5" />}
							description={`WAU: ${activeUsers?.current.wau ?? 0} | MAU: ${activeUsers?.current.mau ?? 0}`}
						/>
						<StatCard
							label="Stickiness (DAU/MAU)"
							value={`${activeUsers?.current.stickiness ?? 0}%`}
							icon={<Users className="w-5 h-5" />}
							description="Daily to monthly active ratio"
						/>
						<StatCard
							label="Avg Session Duration"
							value={formatDuration(sessions?.avgDuration ?? 0)}
							icon={<Clock className="w-5 h-5" />}
							description={`${sessions?.totalSessions ?? 0} total sessions`}
						/>
					</>
				)}
			</div>

			{/* Charts Row 1: Signup Trend + Active Users */}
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
						Signup Trend
					</p>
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
								{ data: signups?.cumulative ?? [], color: '#10b981', label: 'Cumulative' },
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
						Active Users Trend
					</p>
					{activeUsersLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{ data: activeUsers?.dau ?? [], color: 'var(--color-primary)', label: 'DAU' },
								{ data: activeUsers?.wau ?? [], color: '#f59e0b', label: 'WAU' },
								{ data: activeUsers?.mau ?? [], color: '#10b981', label: 'MAU' },
							]}
						/>
					)}
				</motion.div>
			</div>

			{/* Charts Row 2: Signup Method Breakdown + Session Trend */}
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
						Signup Method Breakdown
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

			{/* Quick Stats Row */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
				<StatCard
					label="Email Signups"
					value={signups?.byMethod.email ?? 0}
					icon={<Mail className="w-5 h-5" />}
				/>
				<StatCard
					label="Google Signups"
					value={signups?.byMethod.google ?? 0}
					icon={<Chrome className="w-5 h-5" />}
				/>
				<StatCard
					label="Active Sessions"
					value={sessions?.activeSessions ?? 0}
					icon={<Activity className="w-5 h-5" />}
					description={`Median duration: ${formatDuration(sessions?.medianDuration ?? 0)}`}
				/>
			</div>
		</div>
	);
});

export default GrowthDashboard;
