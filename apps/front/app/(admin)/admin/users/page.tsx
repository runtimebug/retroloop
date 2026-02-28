'use client';

import { memo, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { AdminUser } from '@retro/shared-types';
import Search from 'lucide-react/dist/esm/icons/search';
import X from 'lucide-react/dist/esm/icons/x';
import { DataTable, type Column } from '../../../../components/admin/data-table';
import { StatusBadge } from '../../../../components/admin/status-badge';
import { ConfirmDialog } from '../../../../components/admin/confirm-dialog';
import {
	DropdownMenu,
	DropdownMenuItem,
	DropdownMenuSeparator,
} from '../../../../components/ui/dropdown-menu';
import { useAdminUsers } from '../../../../hooks/api/admin/use-admin-users';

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

const AdminUsersPage = memo(function AdminUsersPage() {
	const router = useRouter();
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const [debouncedSearch, setDebouncedSearch] = useState('');
	const [status, setStatus] = useState<'all' | 'active' | 'suspended'>('all');
	const [role, setRole] = useState<'all' | 'admin' | 'regular'>('all');
	const [sort, setSort] = useState('created_at');
	const [order, setOrder] = useState<'asc' | 'desc'>('desc');

	// Suspend/unsuspend/delete/toggle-admin dialogs
	const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
	const [unsuspendTarget, setUnsuspendTarget] = useState<AdminUser | null>(null);
	const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
	const [toggleAdminTarget, setToggleAdminTarget] = useState<AdminUser | null>(null);

	const { users, meta, isLoading, suspendUser, unsuspendUser, toggleAdmin, deleteUser } =
		useAdminUsers({
			page,
			search: debouncedSearch || undefined,
			status,
			role,
			sort: sort as 'name' | 'email' | 'created_at',
			order,
		});

	// Debounced search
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

	const columns: Column<AdminUser>[] = useMemo(
		() => [
			{
				key: 'name',
				label: 'Name',
				sortable: true,
				width: '20%',
				render: (row) => (
					<div>
						<p className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
							{row.name}
						</p>
					</div>
				),
			},
			{
				key: 'email',
				label: 'Email',
				sortable: true,
				width: '25%',
			},
			{
				key: 'status',
				label: 'Status',
				width: '10%',
				render: (row) =>
					row.isSuspended ? (
						<StatusBadge variant="suspended">Suspended</StatusBadge>
					) : (
						<StatusBadge variant="active">Active</StatusBadge>
					),
			},
			{
				key: 'admin',
				label: 'Admin',
				width: '8%',
				render: (row) =>
					row.isSystemAdmin ? (
						<StatusBadge variant="admin">Admin</StatusBadge>
					) : (
						<span style={{ color: 'var(--color-text-muted)' }}>—</span>
					),
			},
			{
				key: 'verified',
				label: 'Verified',
				width: '8%',
				render: (row) =>
					row.isEmailVerified ? (
						<StatusBadge variant="verified">Yes</StatusBadge>
					) : (
						<StatusBadge variant="unverified">No</StatusBadge>
					),
			},
			{
				key: 'workspaceCount',
				label: 'Workspaces',
				width: '8%',
			},
			{
				key: 'created_at',
				label: 'Created',
				sortable: true,
				width: '13%',
				render: (row) => (
					<span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
						{formatRelativeTime(row.createdAt)}
					</span>
				),
			},
			{
				key: 'actions',
				label: '',
				width: '8%',
				render: (row) => (
					<DropdownMenu
						trigger={
							<button
								className="p-1 rounded hover:bg-[var(--color-surface-hover)] transition-colors"
								style={{ color: 'var(--color-text-secondary)' }}
								aria-label={`Actions for ${row.name}`}
							>
								<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
									<circle cx="8" cy="3" r="1.5" />
									<circle cx="8" cy="8" r="1.5" />
									<circle cx="8" cy="13" r="1.5" />
								</svg>
							</button>
						}
					>
						<DropdownMenuItem onClick={() => router.push(`/admin/users/${row.id}`)}>
							View Details
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						{row.isSuspended ? (
							<DropdownMenuItem onClick={() => setUnsuspendTarget(row)}>Unsuspend</DropdownMenuItem>
						) : (
							<DropdownMenuItem onClick={() => setSuspendTarget(row)}>Suspend</DropdownMenuItem>
						)}
						<DropdownMenuItem onClick={() => setToggleAdminTarget(row)}>
							{row.isSystemAdmin ? 'Remove Admin' : 'Make Admin'}
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem destructive onClick={() => setDeleteTarget(row)}>
							Delete User
						</DropdownMenuItem>
					</DropdownMenu>
				),
			},
		],
		[],
	);

	return (
		<div className="p-8">
			<div className="mb-8">
				<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
					User Management
				</h1>
				<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
					View and manage all platform users
				</p>
			</div>

			{/* Filters */}
			<div className="flex flex-wrap items-center gap-3 mb-6">
				<div className="relative flex-1 min-w-[200px] max-w-sm">
					<Search
						className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
						style={{ color: 'var(--color-text-muted)' }}
					/>
					<input
						type="text"
						placeholder="Search users..."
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

				<select
					value={status}
					onChange={(e) => {
						setStatus(e.target.value as typeof status);
						setPage(1);
					}}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
				>
					<option value="all">All Status</option>
					<option value="active">Active</option>
					<option value="suspended">Suspended</option>
				</select>

				<select
					value={role}
					onChange={(e) => {
						setRole(e.target.value as typeof role);
						setPage(1);
					}}
					className="px-3 py-2 text-sm rounded-[var(--radius-md)] border outline-none"
					style={{
						backgroundColor: 'var(--color-surface)',
						borderColor: 'var(--color-border)',
						color: 'var(--color-text-primary)',
					}}
				>
					<option value="all">All Roles</option>
					<option value="admin">Admins</option>
					<option value="regular">Regular</option>
				</select>
			</div>

			<DataTable
				columns={columns}
				data={users}
				meta={meta}
				isLoading={isLoading}
				sortKey={sort}
				sortOrder={order}
				onSort={handleSort}
				onPageChange={setPage}
				rowKey={(row) => row.id}
				emptyMessage="No users found"
			/>

			{/* Suspend Dialog */}
			<ConfirmDialog
				isOpen={!!suspendTarget}
				onClose={() => setSuspendTarget(null)}
				title={`Suspend ${suspendTarget?.name ?? 'user'}?`}
				description="This will prevent the user from logging in or using the platform. You can unsuspend them later."
				confirmLabel="Suspend"
				variant="danger"
				inputLabel="Reason"
				inputPlaceholder="Why is this user being suspended?"
				inputRequired
				inputMinLength={5}
				onConfirm={async (reason) => {
					if (!suspendTarget || !reason) return;
					try {
						await suspendUser(suspendTarget.id, reason);
						toast.success(`${suspendTarget.name} has been suspended`);
					} catch {
						toast.error('Failed to suspend user');
						throw new Error('suspend failed');
					}
				}}
			/>

			{/* Unsuspend Dialog */}
			<ConfirmDialog
				isOpen={!!unsuspendTarget}
				onClose={() => setUnsuspendTarget(null)}
				title={`Unsuspend ${unsuspendTarget?.name ?? 'user'}?`}
				description="This will restore the user's access to the platform."
				confirmLabel="Unsuspend"
				variant="warning"
				onConfirm={async () => {
					if (!unsuspendTarget) return;
					try {
						await unsuspendUser(unsuspendTarget.id);
						toast.success(`${unsuspendTarget.name} has been unsuspended`);
					} catch {
						toast.error('Failed to unsuspend user');
						throw new Error('unsuspend failed');
					}
				}}
			/>

			{/* Toggle Admin Dialog */}
			<ConfirmDialog
				isOpen={!!toggleAdminTarget}
				onClose={() => setToggleAdminTarget(null)}
				title={`${toggleAdminTarget?.isSystemAdmin ? 'Remove admin from' : 'Make admin'} ${toggleAdminTarget?.name ?? 'user'}?`}
				description={
					toggleAdminTarget?.isSystemAdmin
						? 'This user will lose access to the admin dashboard.'
						: 'This user will gain full access to the admin dashboard and all management tools.'
				}
				confirmLabel={toggleAdminTarget?.isSystemAdmin ? 'Remove Admin' : 'Make Admin'}
				variant="warning"
				onConfirm={async () => {
					if (!toggleAdminTarget) return;
					try {
						await toggleAdmin(toggleAdminTarget.id);
						toast.success(
							toggleAdminTarget.isSystemAdmin
								? `${toggleAdminTarget.name} is no longer an admin`
								: `${toggleAdminTarget.name} is now an admin`,
						);
					} catch {
						toast.error('Failed to update admin status');
						throw new Error('toggle admin failed');
					}
				}}
			/>

			{/* Delete Dialog */}
			<ConfirmDialog
				isOpen={!!deleteTarget}
				onClose={() => setDeleteTarget(null)}
				title={`Delete ${deleteTarget?.name ?? 'user'}?`}
				description="This action cannot be undone. All user data including cards, votes, and workspace memberships will be permanently deleted."
				confirmLabel="Delete Permanently"
				variant="danger"
				onConfirm={async () => {
					if (!deleteTarget) return;
					try {
						await deleteUser(deleteTarget.id);
						toast.success(`${deleteTarget.name} has been deleted`);
					} catch {
						toast.error('Failed to delete user');
						throw new Error('delete failed');
					}
				}}
			/>
		</div>
	);
});

export default AdminUsersPage;
