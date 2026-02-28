'use client';

import { memo, useState, useCallback, useMemo } from 'react';
import type { AdminWorkspace } from '@retro/shared-types';
import Search from 'lucide-react/dist/esm/icons/search';
import X from 'lucide-react/dist/esm/icons/x';
import { DataTable, type Column } from '../../../../components/admin/data-table';
import { StatusBadge } from '../../../../components/admin/status-badge';
import { useAdminWorkspaces } from '../../../../hooks/api/admin/use-admin-workspaces';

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

const AdminWorkspacesPage = memo(function AdminWorkspacesPage() {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const [debouncedSearch, setDebouncedSearch] = useState('');
	const [sort, setSort] = useState('created_at');
	const [order, setOrder] = useState<'asc' | 'desc'>('desc');

	const { workspaces, meta, isLoading } = useAdminWorkspaces({
		page,
		search: debouncedSearch || undefined,
		sort: sort as 'name' | 'created_at' | 'members',
		order,
	});

	const handleSearchChange = useCallback((value: string) => {
		setSearch(value);
		setPage(1);
		const timeout = setTimeout(() => setDebouncedSearch(value), 300);
		return () => clearTimeout(timeout);
	}, []);

	const handleSort = useCallback(
		(key: string) => {
			if (sort === key) {
				setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
			} else {
				setSort(key);
				setOrder('asc');
			}
			setPage(1);
		},
		[sort],
	);

	const columns: Column<AdminWorkspace>[] = useMemo(
		() => [
			{
				key: 'name',
				label: 'Name',
				sortable: true,
				width: '22%',
				render: (row) => (
					<div>
						<p className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
							{row.name}
						</p>
						{row.description && (
							<p
								className="text-xs truncate max-w-[200px]"
								style={{ color: 'var(--color-text-muted)' }}
							>
								{row.description}
							</p>
						)}
					</div>
				),
			},
			{
				key: 'owner',
				label: 'Owner',
				width: '20%',
				render: (row) => (
					<div>
						<p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
							{row.ownerName}
						</p>
						<p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
							{row.ownerEmail}
						</p>
					</div>
				),
			},
			{
				key: 'memberCount',
				label: 'Members',
				width: '10%',
			},
			{
				key: 'retroCount',
				label: 'Retros',
				width: '10%',
			},
			{
				key: 'visibility',
				label: 'Visibility',
				width: '10%',
				render: (row) =>
					row.isPublic ? (
						<StatusBadge variant="public">Public</StatusBadge>
					) : (
						<StatusBadge variant="private">Private</StatusBadge>
					),
			},
			{
				key: 'lastRetroAt',
				label: 'Last Activity',
				width: '13%',
				render: (row) => (
					<span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
						{row.lastRetroAt ? formatRelativeTime(row.lastRetroAt) : 'Never'}
					</span>
				),
			},
			{
				key: 'created_at',
				label: 'Created',
				sortable: true,
				width: '15%',
				render: (row) => (
					<span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
						{formatRelativeTime(row.createdAt)}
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
					Workspaces
				</h1>
				<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
					All workspaces across the platform
				</p>
			</div>

			{/* Search */}
			<div className="flex items-center gap-3 mb-6">
				<div className="relative flex-1 max-w-sm">
					<Search
						className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
						style={{ color: 'var(--color-text-muted)' }}
					/>
					<input
						type="text"
						placeholder="Search workspaces..."
						value={search}
						onChange={(e) => handleSearchChange(e.target.value)}
						className="w-full pl-9 pr-8 py-2 text-sm rounded-[var(--radius-md)] border outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
						style={{
							backgroundColor: 'var(--color-surface)',
							borderColor: 'var(--color-border)',
							color: 'var(--color-text-primary)',
						}}
					/>
					{search && (
						<button
							onClick={() => handleSearchChange('')}
							className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[var(--color-surface-hover)]"
							style={{ color: 'var(--color-text-muted)' }}
						>
							<X className="w-3.5 h-3.5" />
						</button>
					)}
				</div>
			</div>

			<DataTable
				columns={columns}
				data={workspaces}
				meta={meta}
				isLoading={isLoading}
				sortKey={sort}
				sortOrder={order}
				onSort={handleSort}
				onPageChange={setPage}
				rowKey={(row) => row.id}
				emptyMessage="No workspaces found"
			/>
		</div>
	);
});

export default AdminWorkspacesPage;
