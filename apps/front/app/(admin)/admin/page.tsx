'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import Users from 'lucide-react/dist/esm/icons/users';
import FileText from 'lucide-react/dist/esm/icons/file-text';
import Activity from 'lucide-react/dist/esm/icons/activity';
import LayoutGrid from 'lucide-react/dist/esm/icons/layout-grid';
import ThumbsUp from 'lucide-react/dist/esm/icons/thumbs-up';
import ListChecks from 'lucide-react/dist/esm/icons/list-checks';
import Wifi from 'lucide-react/dist/esm/icons/wifi';
import AlertTriangle from 'lucide-react/dist/esm/icons/alert-triangle';
import { StatCard } from '../../../components/admin/stat-card';
import { MaintenanceBanner } from '../../../components/admin/maintenance-banner';
import { useAdminOverview } from '../../../hooks/api/admin/use-admin-overview';
import { useAdminRealtime } from '../../../hooks/api/admin/use-admin-realtime';
import { useAdminGrowth } from '../../../hooks/api/admin/use-admin-growth';
import { useAdminAnomalies } from '../../../hooks/api/admin/use-admin-anomalies';
import { useAdminMaintenance } from '../../../hooks/api/admin/use-admin-maintenance';

function formatRelativeTime(dateStr: string): string {
	const diff = Date.now() - new Date(dateStr).getTime();
	const mins = Math.floor(diff / 60000);
	if (mins < 1) return 'just now';
	if (mins < 60) return `${mins}m ago`;
	const hours = Math.floor(mins / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	return `${days}d ago`;
}

const GrowthChart = memo(function GrowthChart({
	data,
	label,
	color,
}: {
	data: { date: string; count: number }[];
	label: string;
	color: string;
}) {
	if (!data || data.length === 0) {
		return (
			<div
				className="p-5 rounded-lg border"
				style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
			>
				<p
					className="text-xs font-medium uppercase tracking-wider mb-4"
					style={{ color: 'var(--color-text-muted)' }}
				>
					{label}
				</p>
				<p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
					No data yet
				</p>
			</div>
		);
	}

	const max = Math.max(...data.map((d) => d.count), 1);

	return (
		<div
			className="p-5 rounded-lg border"
			style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
		>
			<p
				className="text-xs font-medium uppercase tracking-wider mb-4"
				style={{ color: 'var(--color-text-muted)' }}
			>
				{label}
			</p>
			<div className="flex items-end gap-1 h-32">
				{data.map((d, i) => (
					<motion.div
						key={d.date}
						initial={{ height: 0 }}
						animate={{ height: `${(d.count / max) * 100}%` }}
						transition={{ delay: i * 0.02, duration: 0.3 }}
						className="flex-1 rounded-t min-h-[2px]"
						style={{ backgroundColor: color }}
						title={`${d.date}: ${d.count}`}
					/>
				))}
			</div>
			<div className="flex justify-between mt-2">
				<span className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
					{data[0]?.date?.slice(5)}
				</span>
				<span className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
					{data[data.length - 1]?.date?.slice(5)}
				</span>
			</div>
		</div>
	);
});

const severityColors: Record<string, string> = {
	high: 'bg-red-500/10 border-red-500/30 text-red-600',
	medium: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-600',
	low: 'bg-blue-500/10 border-blue-500/30 text-blue-600',
};

const AdminDashboard = memo(function AdminDashboard() {
	const { overview, isLoading: overviewLoading } = useAdminOverview();
	const { realtime } = useAdminRealtime();
	const { growth } = useAdminGrowth(30);
	const { anomalies } = useAdminAnomalies();
	const { maintenance, mutate: mutateMaintenance } = useAdminMaintenance();

	return (
		<div className="p-8">
			<div className="mb-8">
				<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
					System Overview
				</h1>
				<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
					Platform-wide metrics and activity
				</p>
			</div>

			{/* Maintenance Mode Banner */}
			<MaintenanceBanner
				enabled={maintenance.enabled}
				message={maintenance.message}
				onToggle={() => void mutateMaintenance()}
			/>

			{/* Key Metrics */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
				{overviewLoading ? (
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
							label="Total Users"
							value={overview?.totalUsers ?? 0}
							icon={<Users className="w-5 h-5" />}
							description={`${overview?.activeUsersWeek ?? 0} active this week`}
						/>
						<StatCard
							label="Active Today"
							value={overview?.activeUsersToday ?? 0}
							icon={<Activity className="w-5 h-5" />}
							description={`${overview?.activeUsersMonth ?? 0} this month`}
						/>
						<StatCard
							label="Total Retros"
							value={overview?.totalRetros ?? 0}
							icon={<LayoutGrid className="w-5 h-5" />}
							description={`${overview?.totalWorkspaces ?? 0} workspaces`}
						/>
						<StatCard
							label="Live Sessions"
							value={realtime?.activeRetroSessions ?? 0}
							icon={<Wifi className="w-5 h-5" />}
							description={`${realtime?.activeWebSocketConnections ?? 0} connections`}
						/>
					</>
				)}
			</div>

			{/* Secondary Metrics */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
				<StatCard
					label="Total Cards"
					value={overview?.totalCards ?? 0}
					icon={<FileText className="w-5 h-5" />}
				/>
				<StatCard
					label="Total Votes"
					value={overview?.totalVotes ?? 0}
					icon={<ThumbsUp className="w-5 h-5" />}
				/>
				<StatCard
					label="Action Items"
					value={overview?.totalActionItems ?? 0}
					icon={<ListChecks className="w-5 h-5" />}
				/>
			</div>

			{/* Anomaly Alerts */}
			{anomalies.length > 0 && (
				<div className="space-y-2 mb-8">
					{anomalies.map((alert, i) => (
						<motion.div
							key={`${alert.type}-${i}`}
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							className={`flex items-start gap-3 p-4 rounded-lg border ${severityColors[alert.severity] ?? severityColors.low}`}
						>
							<AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
							<div className="flex-1 min-w-0">
								<p className="text-sm font-medium">{alert.description}</p>
								<p className="text-xs opacity-75 mt-0.5">
									Threshold: {alert.threshold} | Period: {alert.period}
								</p>
							</div>
							<span className="text-xs font-medium uppercase shrink-0">{alert.severity}</span>
						</motion.div>
					))}
				</div>
			)}

			{/* Growth Charts */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
				<GrowthChart
					data={growth?.usersByDay ?? []}
					label="User Signups (30 days)"
					color="var(--color-primary)"
				/>
				<GrowthChart
					data={growth?.retrosByDay ?? []}
					label="Retro Activity (30 days)"
					color="#10b981"
				/>
			</div>

			{/* Recent Signups */}
			<div
				className="rounded-lg border p-5"
				style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
			>
				<p
					className="text-xs font-medium uppercase tracking-wider mb-4"
					style={{ color: 'var(--color-text-muted)' }}
				>
					Recent Signups
				</p>
				{!overview?.recentSignups?.length ? (
					<p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
						No signups yet
					</p>
				) : (
					<div className="space-y-3">
						{overview.recentSignups.map((user) => (
							<div key={user.id} className="flex items-center justify-between">
								<div>
									<p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
										{user.name}
									</p>
									<p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
										{user.email}
									</p>
								</div>
								<span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
									{formatRelativeTime(user.createdAt)}
								</span>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
});

export default AdminDashboard;
