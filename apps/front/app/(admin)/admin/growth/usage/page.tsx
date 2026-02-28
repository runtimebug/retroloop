'use client';

import { memo, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import FileText from 'lucide-react/dist/esm/icons/file-text';
import CheckSquare from 'lucide-react/dist/esm/icons/check-square';
import BarChart3 from 'lucide-react/dist/esm/icons/bar-chart-3';
import Building2 from 'lucide-react/dist/esm/icons/building-2';
import Download from 'lucide-react/dist/esm/icons/download';
import { StatCard } from '../../../../../components/admin/stat-card';
import {
	LineChart,
	BarChart,
	PeriodSelector,
	ChartSkeleton,
	type Period,
} from '../../../../../components/growth';
import { useAdminEngagement } from '../../../../../hooks/api/admin/use-admin-engagement';
import { useAdminDailyStats } from '../../../../../hooks/api/admin/use-admin-daily-stats';
import { useAdminWorkspaces } from '../../../../../hooks/api/admin/use-admin-workspaces';
import { exportTableToCsv } from '../../../../../lib/csv-export';
import type { AdminWorkspace } from '@retro/shared-types';

const PERIOD_TO_DAYS: Record<string, number | undefined> = {
	'7d': 7,
	'30d': 30,
	'90d': 90,
	'6m': 180,
	'1y': 365,
	all: undefined,
};

const UsagePage = memo(function UsagePage() {
	const [period, setPeriod] = useState<Period>('30d');

	const days = PERIOD_TO_DAYS[period];
	const { engagement, isLoading: engagementLoading } = useAdminEngagement();
	const { dailyStats, isLoading: dailyStatsLoading } = useAdminDailyStats(days);
	const { workspaces, isLoading: workspacesLoading } = useAdminWorkspaces({
		sort: 'created_at',
		order: 'desc',
		limit: 10,
	});

	const isLoading = engagementLoading || dailyStatsLoading || workspacesLoading;

	const handlePeriodChange = useCallback((p: Period) => setPeriod(p), []);

	// Content creation trends from daily stats
	const contentTrends = useMemo(() => {
		if (!dailyStats?.length) return { cards: [], votes: [], reactions: [], actionItems: [] };
		return {
			cards: dailyStats.map((d) => ({ date: d.date, value: d.cardsCreated })),
			votes: dailyStats.map((d) => ({ date: d.date, value: d.votesCreated })),
			reactions: dailyStats.map((d) => ({ date: d.date, value: d.reactionsCreated ?? 0 })),
			actionItems: dailyStats.map((d) => ({
				date: d.date,
				value: d.actionItemsCreated ?? 0,
			})),
		};
	}, [dailyStats]);

	// Action item status breakdown
	const actionItemStatus = useMemo(() => {
		if (!engagement?.actionItemsByStatus?.length) return [];
		const colorMap: Record<string, string> = {
			open: '#ef4444',
			in_progress: '#f59e0b',
			done: '#10b981',
		};
		return engagement.actionItemsByStatus.map((s) => ({
			label: s.status.replace('_', ' '),
			value: s.count,
			color: colorMap[s.status] ?? 'var(--color-primary)',
		}));
	}, [engagement]);

	// Top workspaces sorted by retro count
	const topWorkspaces = useMemo(() => {
		return [...workspaces].sort((a, b) => b.retroCount - a.retroCount).slice(0, 10);
	}, [workspaces]);

	// Totals from daily stats
	const totals = useMemo(() => {
		if (!dailyStats?.length)
			return { cards: 0, votes: 0, reactions: 0, retrosCreated: 0, retrosCompleted: 0 };
		return {
			cards: dailyStats.reduce((s, d) => s + d.cardsCreated, 0),
			votes: dailyStats.reduce((s, d) => s + d.votesCreated, 0),
			reactions: dailyStats.reduce((s, d) => s + (d.reactionsCreated ?? 0), 0),
			retrosCreated: dailyStats.reduce((s, d) => s + d.retrosCreated, 0),
			retrosCompleted: dailyStats.reduce((s, d) => s + (d.retrosCompleted ?? 0), 0),
		};
	}, [dailyStats]);

	const handleExportWorkspaces = useCallback(() => {
		if (!topWorkspaces.length) return;
		exportTableToCsv<AdminWorkspace>(
			topWorkspaces,
			[
				{ header: 'Name', accessor: (r) => r.name },
				{ header: 'Owner', accessor: (r) => r.ownerName },
				{ header: 'Members', accessor: (r) => r.memberCount },
				{ header: 'Retros', accessor: (r) => r.retroCount },
				{ header: 'Last Retro', accessor: (r) => r.lastRetroAt },
				{ header: 'Created', accessor: (r) => r.createdAt },
			],
			`top-workspaces-${period}`,
		);
	}, [topWorkspaces, period]);

	const handleExportDailyStats = useCallback(() => {
		if (!dailyStats?.length) return;
		exportTableToCsv(
			dailyStats,
			[
				{ header: 'Date', accessor: (r) => r.date },
				{ header: 'Cards', accessor: (r) => r.cardsCreated },
				{ header: 'Votes', accessor: (r) => r.votesCreated },
				{ header: 'Reactions', accessor: (r) => r.reactionsCreated ?? 0 },
				{ header: 'Action Items', accessor: (r) => r.actionItemsCreated ?? 0 },
				{ header: 'Retros Created', accessor: (r) => r.retrosCreated },
				{ header: 'Retros Completed', accessor: (r) => r.retrosCompleted ?? 0 },
			],
			`daily-usage-${period}`,
		);
	}, [dailyStats, period]);

	return (
		<div className="p-8">
			{/* Header */}
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						Usage
					</h1>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						Content creation, retro activity, and workspace metrics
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
							label="Cards Created"
							value={totals.cards}
							icon={<FileText className="w-5 h-5" />}
							description={`${totals.votes} votes in period`}
						/>
						<StatCard
							label="Retros Created"
							value={totals.retrosCreated}
							icon={<BarChart3 className="w-5 h-5" />}
							description={`${totals.retrosCompleted} completed`}
						/>
						<StatCard
							label="Completion Rate"
							value={`${engagement?.totalRetros ? Math.round((engagement.completedRetros / engagement.totalRetros) * 100) : 0}%`}
							icon={<CheckSquare className="w-5 h-5" />}
							description={`${engagement?.completedRetros ?? 0} / ${engagement?.totalRetros ?? 0} retros`}
						/>
						<StatCard
							label="Active Workspaces"
							value={workspaces.length}
							icon={<Building2 className="w-5 h-5" />}
							description={`Avg ${engagement?.avgCardsPerRetro?.toFixed(1) ?? 0} cards/retro`}
						/>
					</>
				)}
			</div>

			{/* Row 1: Content Creation Trends + Retro Activity */}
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
							Content Creation Trends
						</p>
						<button
							onClick={handleExportDailyStats}
							className="p-1 rounded-md transition-colors hover:bg-[var(--color-surface-hover)]"
							title="Export CSV"
						>
							<Download className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
						</button>
					</div>
					{dailyStatsLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{ data: contentTrends.cards, color: 'var(--color-primary)', label: 'Cards' },
								{ data: contentTrends.votes, color: '#f59e0b', label: 'Votes' },
								{ data: contentTrends.reactions, color: '#8b5cf6', label: 'Reactions' },
								{
									data: contentTrends.actionItems,
									color: '#10b981',
									label: 'Action Items',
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
						Retro Activity by Week
					</p>
					{engagementLoading ? (
						<ChartSkeleton />
					) : (
						<BarChart
							items={
								engagement?.retrosByWeek.map((w) => ({
									label: w.week.slice(5),
									value: w.count,
								})) ?? []
							}
							color="var(--color-primary)"
						/>
					)}
				</motion.div>
			</div>

			{/* Row 2: Action Item Lifecycle + Daily Retro Stats */}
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
						Action Item Lifecycle
					</p>
					{engagementLoading ? <ChartSkeleton /> : <BarChart items={actionItemStatus} />}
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
						Daily Retros (Created vs Completed)
					</p>
					{dailyStatsLoading ? (
						<ChartSkeleton />
					) : (
						<LineChart
							datasets={[
								{
									data:
										dailyStats?.map((d) => ({
											date: d.date,
											value: d.retrosCreated,
										})) ?? [],
									color: 'var(--color-primary)',
									label: 'Created',
								},
								{
									data:
										dailyStats?.map((d) => ({
											date: d.date,
											value: d.retrosCompleted ?? 0,
										})) ?? [],
									color: '#10b981',
									label: 'Completed',
								},
							]}
						/>
					)}
				</motion.div>
			</div>

			{/* Top Active Workspaces Table */}
			{!workspacesLoading && topWorkspaces.length > 0 && (
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.4 }}
					className="p-5 rounded-lg border"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<div className="flex items-center justify-between mb-4">
						<p
							className="text-xs font-medium uppercase tracking-wider"
							style={{ color: 'var(--color-text-muted)' }}
						>
							Top Active Workspaces
						</p>
						<button
							onClick={handleExportWorkspaces}
							className="p-1 rounded-md transition-colors hover:bg-[var(--color-surface-hover)]"
							title="Export CSV"
						>
							<Download className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
						</button>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full text-sm">
							<thead>
								<tr className="border-b text-left" style={{ borderColor: 'var(--color-border)' }}>
									<th className="pb-2 font-medium" style={{ color: 'var(--color-text-muted)' }}>
										Workspace
									</th>
									<th className="pb-2 font-medium" style={{ color: 'var(--color-text-muted)' }}>
										Owner
									</th>
									<th
										className="pb-2 font-medium text-right"
										style={{ color: 'var(--color-text-muted)' }}
									>
										Members
									</th>
									<th
										className="pb-2 font-medium text-right"
										style={{ color: 'var(--color-text-muted)' }}
									>
										Retros
									</th>
									<th
										className="pb-2 font-medium text-right"
										style={{ color: 'var(--color-text-muted)' }}
									>
										Last Activity
									</th>
								</tr>
							</thead>
							<tbody>
								{topWorkspaces.map((ws) => (
									<tr
										key={ws.id}
										className="border-b last:border-0"
										style={{ borderColor: 'var(--color-border)' }}
									>
										<td className="py-2.5" style={{ color: 'var(--color-text-primary)' }}>
											{ws.name}
										</td>
										<td className="py-2.5" style={{ color: 'var(--color-text-secondary)' }}>
											{ws.ownerName}
										</td>
										<td
											className="py-2.5 text-right"
											style={{ color: 'var(--color-text-secondary)' }}
										>
											{ws.memberCount}
										</td>
										<td
											className="py-2.5 text-right"
											style={{ color: 'var(--color-text-secondary)' }}
										>
											{ws.retroCount}
										</td>
										<td className="py-2.5 text-right" style={{ color: 'var(--color-text-muted)' }}>
											{ws.lastRetroAt ? new Date(ws.lastRetroAt).toLocaleDateString() : 'Never'}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</motion.div>
			)}
		</div>
	);
});

export default UsagePage;
