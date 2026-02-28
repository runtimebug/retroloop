'use client';

import { memo, useState, useCallback, useMemo } from 'react';
import type { AuditLogEntry } from '@retro/shared-types';
import { DataTable, type Column } from '../../../../components/admin/data-table';
import { useAdminAuditLogs } from '../../../../hooks/api/admin/use-admin-audit-logs';

const ACTION_LABELS: Record<string, string> = {
	'user.suspend': 'Suspended user',
	'user.unsuspend': 'Unsuspended user',
	'user.delete': 'Deleted user',
	'user.toggle-admin': 'Toggled admin',
	'workspace.delete': 'Deleted workspace',
	'retrospective.delete': 'Deleted retrospective',
};

const ACTION_TYPES = [
	{ value: '', label: 'All Actions' },
	{ value: 'user.suspend', label: 'User Suspend' },
	{ value: 'user.unsuspend', label: 'User Unsuspend' },
	{ value: 'user.delete', label: 'User Delete' },
	{ value: 'user.toggle-admin', label: 'Toggle Admin' },
];

function formatTime(dateStr: string): string {
	const date = new Date(dateStr);
	const diff = Date.now() - date.getTime();
	const mins = Math.floor(diff / 60000);
	if (mins < 1) return 'just now';
	if (mins < 60) return `${mins}m ago`;
	const hours = Math.floor(mins / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days < 7) return `${days}d ago`;
	return date.toLocaleDateString();
}

const AdminAuditLogsPage = memo(function AdminAuditLogsPage() {
	const [page, setPage] = useState(1);
	const [action, setAction] = useState('');
	const [startDate, setStartDate] = useState('');
	const [endDate, setEndDate] = useState('');

	const { logs, meta, isLoading } = useAdminAuditLogs({
		page,
		limit: 50,
		action: action || undefined,
		startDate: startDate || undefined,
		endDate: endDate || undefined,
	});

	const handleActionChange = useCallback((value: string) => {
		setAction(value);
		setPage(1);
	}, []);

	const columns: Column<AuditLogEntry>[] = useMemo(
		() => [
			{
				key: 'createdAt',
				label: 'Time',
				width: '15%',
				render: (row) => (
					<span
						className="text-xs"
						title={new Date(row.createdAt).toLocaleString()}
						style={{ color: 'var(--color-text-secondary)' }}
					>
						{formatTime(row.createdAt)}
					</span>
				),
			},
			{
				key: 'actor',
				label: 'Actor',
				width: '18%',
				render: (row) => (
					<div>
						<p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
							{row.actorName ?? 'System'}
						</p>
						{row.actorEmail && (
							<p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
								{row.actorEmail}
							</p>
						)}
					</div>
				),
			},
			{
				key: 'action',
				label: 'Action',
				width: '17%',
				render: (row) => (
					<span
						className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full border"
						style={{
							backgroundColor: 'var(--color-surface-hover)',
							borderColor: 'var(--color-border)',
							color: 'var(--color-text-primary)',
						}}
					>
						{ACTION_LABELS[row.action] ?? row.action}
					</span>
				),
			},
			{
				key: 'target',
				label: 'Target',
				width: '20%',
				render: (row) => (
					<div>
						<p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
							{row.targetLabel ?? row.targetId?.slice(0, 8) ?? '—'}
						</p>
						<p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
							{row.targetType}
						</p>
					</div>
				),
			},
			{
				key: 'details',
				label: 'Details',
				width: '20%',
				render: (row) => {
					if (!row.metadata || Object.keys(row.metadata).length === 0) return '—';
					return (
						<span
							className="text-xs font-mono truncate block max-w-[200px]"
							title={JSON.stringify(row.metadata, null, 2)}
							style={{ color: 'var(--color-text-muted)' }}
						>
							{JSON.stringify(row.metadata)}
						</span>
					);
				},
			},
			{
				key: 'ipAddress',
				label: 'IP',
				width: '10%',
				render: (row) => (
					<span className="text-xs font-mono" style={{ color: 'var(--color-text-muted)' }}>
						{row.ipAddress ?? '—'}
					</span>
				),
			},
		],
		[],
	);

	return (
		<div className="p-8">
			<div className="mb-8">
				<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
					Audit Logs
				</h1>
				<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
					Track admin actions and system events
				</p>
			</div>

			{/* Filters */}
			<div className="flex flex-wrap items-center gap-3 mb-6">
				<select
					value={action}
					onChange={(e) => handleActionChange(e.target.value)}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
				>
					{ACTION_TYPES.map((a) => (
						<option key={a.value} value={a.value}>
							{a.label}
						</option>
					))}
				</select>

				<input
					type="date"
					value={startDate}
					onChange={(e) => {
						setStartDate(e.target.value);
						setPage(1);
					}}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
					aria-label="Start date"
				/>

				<input
					type="date"
					value={endDate}
					onChange={(e) => {
						setEndDate(e.target.value);
						setPage(1);
					}}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
					aria-label="End date"
				/>

				{(action || startDate || endDate) && (
					<button
						onClick={() => {
							setAction('');
							setStartDate('');
							setEndDate('');
							setPage(1);
						}}
						className="px-3 py-2 text-sm rounded-[var(--radius-md)] hover:bg-[var(--color-surface-hover)] transition-colors"
						style={{ color: 'var(--color-text-secondary)' }}
					>
						Clear filters
					</button>
				)}
			</div>

			<DataTable
				columns={columns}
				data={logs}
				meta={meta}
				isLoading={isLoading}
				onPageChange={setPage}
				rowKey={(row) => row.id}
				emptyMessage="No audit logs found"
			/>
		</div>
	);
});

export default AdminAuditLogsPage;
