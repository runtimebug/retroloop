'use client';

import { memo, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import Shield from 'lucide-react/dist/esm/icons/shield';
import Download from 'lucide-react/dist/esm/icons/download';
import { StatusBadge } from '../../../../../components/admin/status-badge';
import { ConfirmDialog } from '../../../../../components/admin/confirm-dialog';
import { useAdminUserDetail } from '../../../../../hooks/api/admin/use-admin-user-detail';
import { useAdminUsers } from '../../../../../hooks/api/admin/use-admin-users';
import { apiClient } from '../../../../../lib/api-client';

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

const eventTypeLabels: Record<string, string> = {
	login: 'Logged in',
	login_failed: 'Failed login attempt',
	register: 'Registered',
	'card.create': 'Created a card',
	'vote.cast': 'Cast a vote',
	'retro.create': 'Created a retrospective',
	'retro.join': 'Joined a retrospective',
};

type Tab = 'activity' | 'workspaces' | 'retrospectives' | 'audit';

const AdminUserDetailPage = memo(function AdminUserDetailPage() {
	const params = useParams();
	const router = useRouter();
	const id = params.id as string;
	const { user, isLoading, mutate } = useAdminUserDetail(id);
	const { suspendUser, unsuspendUser, toggleAdmin, deleteUser } = useAdminUsers();

	const [activeTab, setActiveTab] = useState<Tab>('activity');
	const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
	const [unsuspendDialogOpen, setUnsuspendDialogOpen] = useState(false);
	const [toggleAdminDialogOpen, setToggleAdminDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [exporting, setExporting] = useState(false);

	const handleExport = useCallback(async () => {
		if (!id) return;
		setExporting(true);
		try {
			const data = await apiClient.getAdminUserExport(id);
			const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `user-export-${id}.json`;
			a.click();
			URL.revokeObjectURL(url);
			toast.success('User data exported');
		} catch {
			toast.error('Failed to export user data');
		} finally {
			setExporting(false);
		}
	}, [id]);

	if (isLoading) {
		return (
			<div className="p-8">
				<div className="animate-pulse space-y-4">
					<div
						className="h-8 w-48 rounded"
						style={{ backgroundColor: 'var(--color-surface-hover)' }}
					/>
					<div
						className="h-32 rounded-lg"
						style={{ backgroundColor: 'var(--color-surface-hover)' }}
					/>
					<div
						className="h-64 rounded-lg"
						style={{ backgroundColor: 'var(--color-surface-hover)' }}
					/>
				</div>
			</div>
		);
	}

	if (!user) {
		return (
			<div className="p-8">
				<p style={{ color: 'var(--color-text-muted)' }}>User not found</p>
			</div>
		);
	}

	const tabs: { key: Tab; label: string; count?: number }[] = [
		{ key: 'activity', label: 'Activity', count: user.recentActivity?.length },
		{ key: 'workspaces', label: 'Workspaces', count: user.workspaces?.length },
		{ key: 'retrospectives', label: 'Retrospectives', count: user.retroParticipation?.length },
		{ key: 'audit', label: 'Audit Trail', count: user.auditHistory?.length },
	];

	return (
		<div className="p-8">
			{/* Back Button */}
			<button
				onClick={() => router.push('/admin/users')}
				className="flex items-center gap-2 text-sm mb-6 hover:underline"
				style={{ color: 'var(--color-text-secondary)' }}
			>
				<ArrowLeft className="w-4 h-4" />
				Back to Users
			</button>

			{/* Profile Header */}
			<motion.div
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				className="rounded-lg border p-6 mb-6"
				style={{
					backgroundColor: 'var(--color-surface)',
					borderColor: 'var(--color-border)',
				}}
			>
				<div className="flex items-start justify-between flex-wrap gap-4">
					<div className="flex items-center gap-4">
						{/* Avatar circle */}
						<div
							className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white shrink-0"
							style={{ backgroundColor: 'var(--color-primary)' }}
						>
							{user.name
								.split(' ')
								.map((n) => n[0])
								.join('')
								.toUpperCase()
								.slice(0, 2)}
						</div>
						<div>
							<h1 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
								{user.name}
							</h1>
							<p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
								{user.email}
							</p>
							<div className="flex flex-wrap gap-2 mt-2">
								{user.isSystemAdmin && <StatusBadge variant="admin">Admin</StatusBadge>}
								{user.isSuspended ? (
									<StatusBadge variant="suspended">Suspended</StatusBadge>
								) : (
									<StatusBadge variant="active">Active</StatusBadge>
								)}
								{user.isEmailVerified ? (
									<StatusBadge variant="verified">Verified</StatusBadge>
								) : (
									<StatusBadge variant="unverified">Unverified</StatusBadge>
								)}
								{user.hasGoogleAuth && <StatusBadge variant="verified">Google</StatusBadge>}
							</div>
						</div>
					</div>

					<div className="flex flex-wrap gap-2">
						<button
							onClick={() => void handleExport()}
							disabled={exporting}
							className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
							style={{
								borderColor: 'var(--color-border)',
								color: 'var(--color-text-secondary)',
							}}
						>
							<Download className="w-3.5 h-3.5" />
							Export Data
						</button>
						{user.isSuspended ? (
							<button
								onClick={() => setUnsuspendDialogOpen(true)}
								className="px-3 py-2 text-xs font-medium rounded-[var(--radius-md)] bg-green-500/10 text-green-600 border border-green-500/20 hover:bg-green-500/20 transition-colors"
							>
								Unsuspend
							</button>
						) : (
							<button
								onClick={() => setSuspendDialogOpen(true)}
								className="px-3 py-2 text-xs font-medium rounded-[var(--radius-md)] bg-red-500/10 text-red-600 border border-red-500/20 hover:bg-red-500/20 transition-colors"
							>
								Suspend
							</button>
						)}
						<button
							onClick={() => setToggleAdminDialogOpen(true)}
							className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-md)] bg-purple-500/10 text-purple-600 border border-purple-500/20 hover:bg-purple-500/20 transition-colors"
						>
							<Shield className="w-3.5 h-3.5" />
							{user.isSystemAdmin ? 'Remove Admin' : 'Make Admin'}
						</button>
						<button
							onClick={() => setDeleteDialogOpen(true)}
							className="px-3 py-2 text-xs font-medium rounded-[var(--radius-md)] bg-red-500/10 text-red-600 border border-red-500/20 hover:bg-red-500/20 transition-colors"
						>
							Delete
						</button>
					</div>
				</div>

				<div
					className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-4 border-t"
					style={{ borderColor: 'var(--color-border)' }}
				>
					<div>
						<p
							className="text-[10px] uppercase tracking-wider font-medium"
							style={{ color: 'var(--color-text-muted)' }}
						>
							Joined
						</p>
						<p
							className="text-sm font-medium mt-0.5"
							style={{ color: 'var(--color-text-primary)' }}
						>
							{new Date(user.createdAt).toLocaleDateString()}
						</p>
					</div>
					<div>
						<p
							className="text-[10px] uppercase tracking-wider font-medium"
							style={{ color: 'var(--color-text-muted)' }}
						>
							Workspaces
						</p>
						<p
							className="text-sm font-medium mt-0.5"
							style={{ color: 'var(--color-text-primary)' }}
						>
							{user.workspaceCount}
						</p>
					</div>
					<div>
						<p
							className="text-[10px] uppercase tracking-wider font-medium"
							style={{ color: 'var(--color-text-muted)' }}
						>
							Retros
						</p>
						<p
							className="text-sm font-medium mt-0.5"
							style={{ color: 'var(--color-text-primary)' }}
						>
							{user.retroParticipation?.length ?? 0}
						</p>
					</div>
					{user.isSuspended && user.suspendedAt && (
						<div>
							<p
								className="text-[10px] uppercase tracking-wider font-medium"
								style={{ color: 'var(--color-text-muted)' }}
							>
								Suspended
							</p>
							<p className="text-sm font-medium mt-0.5 text-red-500">
								{formatRelativeTime(user.suspendedAt)}
							</p>
							{user.suspendedReason && (
								<p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
									{user.suspendedReason}
								</p>
							)}
						</div>
					)}
				</div>
			</motion.div>

			{/* Tabs */}
			<div className="flex gap-1 mb-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
				{tabs.map((tab) => (
					<button
						key={tab.key}
						onClick={() => setActiveTab(tab.key)}
						className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
							activeTab === tab.key
								? 'border-[var(--color-primary)] text-[var(--color-primary)]'
								: 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
						}`}
					>
						{tab.label}
						{tab.count != null && <span className="ml-1.5 text-xs opacity-60">({tab.count})</span>}
					</button>
				))}
			</div>

			{/* Tab Content */}
			<div
				className="rounded-lg border"
				style={{
					backgroundColor: 'var(--color-surface)',
					borderColor: 'var(--color-border)',
				}}
			>
				{activeTab === 'activity' && (
					<div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
						{!user.recentActivity?.length ? (
							<p className="p-6 text-sm text-center" style={{ color: 'var(--color-text-muted)' }}>
								No activity recorded
							</p>
						) : (
							user.recentActivity.map((event) => (
								<div
									key={event.id}
									className="px-5 py-3 flex items-center justify-between"
									style={{ borderColor: 'var(--color-border)' }}
								>
									<div>
										<p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
											{eventTypeLabels[event.eventType] ?? event.eventType}
										</p>
										{event.metadata && Object.keys(event.metadata).length > 0 && (
											<p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
												{Object.entries(event.metadata)
													.filter(([k]) => k !== 'userId')
													.map(([k, v]) => `${k}: ${String(v)}`)
													.join(', ')}
											</p>
										)}
									</div>
									<span
										className="text-xs shrink-0 ml-4"
										style={{ color: 'var(--color-text-muted)' }}
									>
										{formatRelativeTime(event.createdAt)}
									</span>
								</div>
							))
						)}
					</div>
				)}

				{activeTab === 'workspaces' && (
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
								<th
									className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
									style={{ color: 'var(--color-text-muted)' }}
								>
									Name
								</th>
								<th
									className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
									style={{ color: 'var(--color-text-muted)' }}
								>
									Role
								</th>
								<th
									className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
									style={{ color: 'var(--color-text-muted)' }}
								>
									Joined
								</th>
							</tr>
						</thead>
						<tbody>
							{!user.workspaces?.length ? (
								<tr>
									<td
										colSpan={3}
										className="px-5 py-8 text-center"
										style={{ color: 'var(--color-text-muted)' }}
									>
										No workspaces
									</td>
								</tr>
							) : (
								user.workspaces.map((ws) => (
									<tr
										key={ws.id}
										className="border-b last:border-b-0"
										style={{ borderColor: 'var(--color-border)' }}
									>
										<td
											className="px-5 py-3 font-medium"
											style={{ color: 'var(--color-text-primary)' }}
										>
											{ws.name}
										</td>
										<td className="px-5 py-3">
											<StatusBadge variant={ws.role === 'admin' ? 'admin' : 'active'}>
												{ws.role}
											</StatusBadge>
										</td>
										<td className="px-5 py-3" style={{ color: 'var(--color-text-secondary)' }}>
											{formatRelativeTime(ws.joinedAt)}
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>
				)}

				{activeTab === 'retrospectives' && (
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
								<th
									className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
									style={{ color: 'var(--color-text-muted)' }}
								>
									Title
								</th>
								<th
									className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
									style={{ color: 'var(--color-text-muted)' }}
								>
									Workspace
								</th>
								<th
									className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
									style={{ color: 'var(--color-text-muted)' }}
								>
									Date
								</th>
							</tr>
						</thead>
						<tbody>
							{!user.retroParticipation?.length ? (
								<tr>
									<td
										colSpan={3}
										className="px-5 py-8 text-center"
										style={{ color: 'var(--color-text-muted)' }}
									>
										No retrospective participation
									</td>
								</tr>
							) : (
								user.retroParticipation.map((retro) => (
									<tr
										key={retro.id}
										className="border-b last:border-b-0"
										style={{ borderColor: 'var(--color-border)' }}
									>
										<td
											className="px-5 py-3 font-medium"
											style={{ color: 'var(--color-text-primary)' }}
										>
											{retro.title}
										</td>
										<td className="px-5 py-3" style={{ color: 'var(--color-text-secondary)' }}>
											{retro.workspaceName}
										</td>
										<td className="px-5 py-3" style={{ color: 'var(--color-text-secondary)' }}>
											{formatRelativeTime(retro.createdAt)}
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>
				)}

				{activeTab === 'audit' && (
					<div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
						{!user.auditHistory?.length ? (
							<p className="p-6 text-sm text-center" style={{ color: 'var(--color-text-muted)' }}>
								No audit trail
							</p>
						) : (
							user.auditHistory.map((entry) => (
								<div
									key={entry.id}
									className="px-5 py-3 flex items-center justify-between"
									style={{ borderColor: 'var(--color-border)' }}
								>
									<div>
										<p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
											{entry.action.replace(/\./g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
										</p>
										<p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
											by {entry.actorName ?? 'System'}
											{entry.ipAddress ? ` from ${entry.ipAddress}` : ''}
										</p>
									</div>
									<span
										className="text-xs shrink-0 ml-4"
										style={{ color: 'var(--color-text-muted)' }}
									>
										{formatRelativeTime(entry.createdAt)}
									</span>
								</div>
							))
						)}
					</div>
				)}
			</div>

			{/* Dialogs */}
			<ConfirmDialog
				isOpen={suspendDialogOpen}
				onClose={() => setSuspendDialogOpen(false)}
				title={`Suspend ${user.name}?`}
				description="This will prevent the user from logging in or using the platform."
				confirmLabel="Suspend"
				variant="danger"
				inputLabel="Reason"
				inputPlaceholder="Why is this user being suspended?"
				inputRequired
				inputMinLength={5}
				onConfirm={async (reason) => {
					if (!reason) return;
					try {
						await suspendUser(user.id, reason);
						await mutate();
						toast.success(`${user.name} has been suspended`);
					} catch {
						toast.error('Failed to suspend user');
						throw new Error('suspend failed');
					}
				}}
			/>
			<ConfirmDialog
				isOpen={unsuspendDialogOpen}
				onClose={() => setUnsuspendDialogOpen(false)}
				title={`Unsuspend ${user.name}?`}
				description="This will restore the user's access to the platform."
				confirmLabel="Unsuspend"
				variant="warning"
				onConfirm={async () => {
					try {
						await unsuspendUser(user.id);
						await mutate();
						toast.success(`${user.name} has been unsuspended`);
					} catch {
						toast.error('Failed to unsuspend user');
						throw new Error('unsuspend failed');
					}
				}}
			/>
			<ConfirmDialog
				isOpen={toggleAdminDialogOpen}
				onClose={() => setToggleAdminDialogOpen(false)}
				title={`${user.isSystemAdmin ? 'Remove admin from' : 'Make admin'} ${user.name}?`}
				description={
					user.isSystemAdmin
						? 'This user will lose access to the admin dashboard.'
						: 'This user will gain full access to the admin dashboard.'
				}
				confirmLabel={user.isSystemAdmin ? 'Remove Admin' : 'Make Admin'}
				variant="warning"
				onConfirm={async () => {
					try {
						await toggleAdmin(user.id);
						await mutate();
						toast.success(
							user.isSystemAdmin
								? `${user.name} is no longer an admin`
								: `${user.name} is now an admin`,
						);
					} catch {
						toast.error('Failed to update admin status');
						throw new Error('toggle admin failed');
					}
				}}
			/>
			<ConfirmDialog
				isOpen={deleteDialogOpen}
				onClose={() => setDeleteDialogOpen(false)}
				title={`Delete ${user.name}?`}
				description="This action cannot be undone. All user data will be permanently deleted."
				confirmLabel="Delete Permanently"
				variant="danger"
				onConfirm={async () => {
					try {
						await deleteUser(user.id);
						toast.success(`${user.name} has been deleted`);
						router.push('/admin/users');
					} catch {
						toast.error('Failed to delete user');
						throw new Error('delete failed');
					}
				}}
			/>
		</div>
	);
});

export default AdminUserDetailPage;
