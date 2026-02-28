'use client';

import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import BarChart3 from 'lucide-react/dist/esm/icons/bar-chart-3';
import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';
import FileText from 'lucide-react/dist/esm/icons/file-text';
import ThumbsUp from 'lucide-react/dist/esm/icons/thumbs-up';
import ListChecks from 'lucide-react/dist/esm/icons/list-checks';
import { StatCard } from '../../../../components/admin/stat-card';
import { useAdminEngagement } from '../../../../hooks/api/admin/use-admin-engagement';

const statusColors: Record<string, string> = {
	open: '#3b82f6',
	in_progress: '#f59e0b',
	done: '#10b981',
	cancelled: '#6b7280',
};

const statusLabels: Record<string, string> = {
	open: 'Open',
	in_progress: 'In Progress',
	done: 'Done',
	cancelled: 'Cancelled',
};

const AdminRetrospectivesPage = memo(function AdminRetrospectivesPage() {
	const [startDate, setStartDate] = useState('');
	const [endDate, setEndDate] = useState('');

	const params = {
		...(startDate ? { startDate } : {}),
		...(endDate ? { endDate } : {}),
	};
	const { engagement, isLoading } = useAdminEngagement(
		Object.keys(params).length > 0 ? params : undefined,
	);

	const completionPct =
		engagement && engagement.totalRetros > 0
			? Math.round((engagement.completedRetros / engagement.totalRetros) * 100)
			: 0;

	const maxWeekly = Math.max(...(engagement?.retrosByWeek?.map((w) => w.count) ?? [1]), 1);

	const totalActionItems =
		engagement?.actionItemsByStatus?.reduce((sum, s) => sum + s.count, 0) ?? 0;

	return (
		<div className="p-8">
			<div className="mb-8">
				<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
					Retrospective Analytics
				</h1>
				<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
					Engagement trends, completion rates, and action item tracking
				</p>
			</div>

			{/* Date range filters */}
			<div className="flex flex-wrap items-center gap-3 mb-6">
				<label className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
					From
				</label>
				<input
					type="date"
					value={startDate}
					onChange={(e) => setStartDate(e.target.value)}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
				/>
				<label className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
					To
				</label>
				<input
					type="date"
					value={endDate}
					onChange={(e) => setEndDate(e.target.value)}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
				/>
				{(startDate || endDate) && (
					<button
						onClick={() => {
							setStartDate('');
							setEndDate('');
						}}
						className="px-3 py-2 text-xs rounded-[var(--radius-md)] hover:bg-[var(--color-surface-hover)] transition-colors"
						style={{ color: 'var(--color-text-secondary)' }}
					>
						Clear
					</button>
				)}
			</div>

			{/* Stat Cards */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
				{isLoading ? (
					Array.from({ length: 5 }).map((_, i) => (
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
							label="Total Retros"
							value={engagement?.totalRetros ?? 0}
							icon={<BarChart3 className="w-5 h-5" />}
						/>
						<StatCard
							label="Completed"
							value={`${completionPct}%`}
							icon={<CheckCircle className="w-5 h-5" />}
							description={`${engagement?.completedRetros ?? 0} of ${engagement?.totalRetros ?? 0}`}
						/>
						<StatCard
							label="Avg Cards/Retro"
							value={engagement?.avgCardsPerRetro?.toFixed(1) ?? '0'}
							icon={<FileText className="w-5 h-5" />}
						/>
						<StatCard
							label="Avg Votes/Retro"
							value={engagement?.avgVotesPerRetro?.toFixed(1) ?? '0'}
							icon={<ThumbsUp className="w-5 h-5" />}
						/>
						<StatCard
							label="Action Completion"
							value={`${Math.round((engagement?.actionItemCompletionRate ?? 0) * 100)}%`}
							icon={<ListChecks className="w-5 h-5" />}
							description={`${totalActionItems} total items`}
						/>
					</>
				)}
			</div>

			{/* Charts Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
				{/* Weekly Retro Creation */}
				<div
					className="p-5 rounded-lg border"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
					}}
				>
					<p
						className="text-xs font-medium uppercase tracking-wider mb-4"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Retros Per Week
					</p>
					{!engagement?.retrosByWeek?.length ? (
						<p className="text-sm py-8 text-center" style={{ color: 'var(--color-text-muted)' }}>
							No data yet
						</p>
					) : (
						<div className="flex items-end gap-1 h-40">
							{engagement.retrosByWeek.map((w, i) => (
								<div key={w.week} className="flex-1 flex flex-col items-center gap-1">
									<span
										className="text-[10px] font-medium"
										style={{ color: 'var(--color-text-muted)' }}
									>
										{w.count}
									</span>
									<motion.div
										initial={{ height: 0 }}
										animate={{ height: `${(w.count / maxWeekly) * 100}%` }}
										transition={{ delay: i * 0.03, duration: 0.3 }}
										className="w-full rounded-t min-h-[2px]"
										style={{ backgroundColor: 'var(--color-primary)' }}
										title={`Week of ${w.week}: ${w.count} retros`}
									/>
									{i === 0 || i === engagement.retrosByWeek.length - 1 ? (
										<span className="text-[9px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
											{w.week.slice(5)}
										</span>
									) : (
										<span className="text-[9px] mt-1 invisible">.</span>
									)}
								</div>
							))}
						</div>
					)}
				</div>

				{/* Action Item Status Breakdown */}
				<div
					className="p-5 rounded-lg border"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
					}}
				>
					<p
						className="text-xs font-medium uppercase tracking-wider mb-4"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Action Items by Status
					</p>
					{!engagement?.actionItemsByStatus?.length ? (
						<p className="text-sm py-8 text-center" style={{ color: 'var(--color-text-muted)' }}>
							No data yet
						</p>
					) : (
						<div className="space-y-3">
							{/* Stacked bar */}
							{totalActionItems > 0 && (
								<div className="flex h-8 rounded-md overflow-hidden">
									{engagement.actionItemsByStatus.map((s) => (
										<motion.div
											key={s.status}
											initial={{ width: 0 }}
											animate={{ width: `${(s.count / totalActionItems) * 100}%` }}
											transition={{ duration: 0.5 }}
											style={{
												backgroundColor: statusColors[s.status] ?? '#6b7280',
											}}
											title={`${statusLabels[s.status] ?? s.status}: ${s.count}`}
										/>
									))}
								</div>
							)}

							{/* Legend */}
							<div className="grid grid-cols-2 gap-2 mt-4">
								{engagement.actionItemsByStatus.map((s) => (
									<div key={s.status} className="flex items-center gap-2">
										<div
											className="w-3 h-3 rounded-sm shrink-0"
											style={{
												backgroundColor: statusColors[s.status] ?? '#6b7280',
											}}
										/>
										<span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
											{statusLabels[s.status] ?? s.status}
										</span>
										<span
											className="text-xs font-semibold ml-auto"
											style={{ color: 'var(--color-text-primary)' }}
										>
											{s.count}
										</span>
									</div>
								))}
							</div>
						</div>
					)}
				</div>
			</div>

			{/* Engagement Summary Table */}
			<div
				className="rounded-lg border overflow-hidden"
				style={{
					backgroundColor: 'var(--color-surface)',
					borderColor: 'var(--color-border)',
				}}
			>
				<div className="px-5 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
					<p
						className="text-xs font-medium uppercase tracking-wider"
						style={{ color: 'var(--color-text-muted)' }}
					>
						Engagement Summary
					</p>
				</div>
				<table className="w-full text-sm">
					<tbody>
						{[
							{ label: 'Total Retrospectives', value: engagement?.totalRetros ?? 0 },
							{ label: 'Completed Retrospectives', value: engagement?.completedRetros ?? 0 },
							{
								label: 'Completion Rate',
								value: `${completionPct}%`,
							},
							{
								label: 'Average Cards per Retro',
								value: engagement?.avgCardsPerRetro?.toFixed(1) ?? '0',
							},
							{
								label: 'Average Votes per Retro',
								value: engagement?.avgVotesPerRetro?.toFixed(1) ?? '0',
							},
							{
								label: 'Action Item Completion Rate',
								value: `${Math.round((engagement?.actionItemCompletionRate ?? 0) * 100)}%`,
							},
							{ label: 'Total Action Items', value: totalActionItems },
						].map((row) => (
							<tr
								key={row.label}
								className="border-b last:border-b-0"
								style={{ borderColor: 'var(--color-border)' }}
							>
								<td className="px-5 py-3" style={{ color: 'var(--color-text-secondary)' }}>
									{row.label}
								</td>
								<td
									className="px-5 py-3 text-right font-semibold"
									style={{ color: 'var(--color-text-primary)' }}
								>
									{row.value}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
});

export default AdminRetrospectivesPage;
