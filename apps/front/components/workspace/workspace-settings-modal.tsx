'use client';

import { memo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import type { Workspace, WorkspaceMemberWithUser } from '@retro/shared-types';
import { UserRole } from '@retro/shared-types';
import { apiClient } from '../../lib/api-client';
import { cn } from '../../lib/utils/cn';

import Users from 'lucide-react/dist/esm/icons/users';
import Link from 'lucide-react/dist/esm/icons/link';
import Globe from 'lucide-react/dist/esm/icons/globe';
import Lock from 'lucide-react/dist/esm/icons/lock';
import Copy from 'lucide-react/dist/esm/icons/copy';
import Check from 'lucide-react/dist/esm/icons/check';
import X from 'lucide-react/dist/esm/icons/x';
import Plus from 'lucide-react/dist/esm/icons/plus';
import RefreshCw from 'lucide-react/dist/esm/icons/refresh-cw';
import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import AlertTriangle from 'lucide-react/dist/esm/icons/alert-triangle';

export interface WorkspaceSettingsModalProps {
	isOpen: boolean;
	onClose: () => void;
	workspace: Workspace | null;
	onDeleted?: () => void;
}

type Tab = 'members' | 'access' | 'danger';

export const WorkspaceSettingsModal = memo(function WorkspaceSettingsModal({
	isOpen,
	onClose,
	workspace,
	onDeleted,
}: WorkspaceSettingsModalProps) {
	const [activeTab, setActiveTab] = useState<Tab>('members');
	const [members, setMembers] = useState<WorkspaceMemberWithUser[]>([]);
	const [isLoadingMembers, setIsLoadingMembers] = useState(false);
	const [inviteEmail, setInviteEmail] = useState('');
	const [isInviting, setIsInviting] = useState(false);
	const [inviteError, setInviteError] = useState('');
	const [inviteSuccess, setInviteSuccess] = useState('');
	const [copiedLink, setCopiedLink] = useState(false);
	const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);
	const [isGeneratingToken, setIsGeneratingToken] = useState(false);
	const [localWorkspace, setLocalWorkspace] = useState<Workspace | null>(workspace);
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteConfirmation, setDeleteConfirmation] = useState('');

	// Update local workspace when prop changes
	useEffect(() => {
		setLocalWorkspace(workspace);
	}, [workspace]);

	// Load members when modal opens
	useEffect(() => {
		if (isOpen && workspace?.id) {
			void loadMembers();
		}
	}, [isOpen, workspace?.id]);

	const loadMembers = async () => {
		if (!workspace?.id) return;
		setIsLoadingMembers(true);
		try {
			const response = await apiClient.getWorkspaceMembers(workspace.id);
			setMembers(response.data);
		} catch {
			// silently handle member loading failure
		} finally {
			setIsLoadingMembers(false);
		}
	};

	const handleInviteByEmail = async () => {
		if (!workspace?.id || !inviteEmail.trim()) return;

		setIsInviting(true);
		setInviteError('');
		setInviteSuccess('');

		try {
			await apiClient.addWorkspaceMemberByEmail(workspace.id, inviteEmail.trim());
			setInviteSuccess(`Invitation sent to ${inviteEmail}`);
			setInviteEmail('');
			void loadMembers();
		} catch (err) {
			setInviteError(err instanceof Error ? err.message : 'Failed to invite member');
		} finally {
			setIsInviting(false);
		}
	};

	const handleToggleVisibility = async () => {
		if (!workspace?.id) return;

		setIsUpdatingVisibility(true);
		try {
			const updated = await apiClient.updateWorkspaceVisibility(
				workspace.id,
				!localWorkspace?.isPublic,
			);
			setLocalWorkspace(updated);
		} catch {
			// silently handle visibility update failure
		} finally {
			setIsUpdatingVisibility(false);
		}
	};

	const handleGenerateInviteLink = async () => {
		if (!workspace?.id) return;

		setIsGeneratingToken(true);
		try {
			const updated = await apiClient.generateWorkspaceInviteToken(workspace.id);
			setLocalWorkspace(updated);
		} catch {
			// silently handle invite link generation failure
		} finally {
			setIsGeneratingToken(false);
		}
	};

	const handleRevokeInviteLink = async () => {
		if (!workspace?.id) return;

		setIsGeneratingToken(true);
		try {
			const updated = await apiClient.revokeWorkspaceInviteToken(workspace.id);
			setLocalWorkspace(updated);
		} catch {
			// silently handle invite link revocation failure
		} finally {
			setIsGeneratingToken(false);
		}
	};

	const handleCopyInviteLink = () => {
		if (!localWorkspace?.inviteToken) return;

		const inviteUrl = `${window.location.origin}/join/workspace/${localWorkspace.inviteToken}`;
		void navigator.clipboard.writeText(inviteUrl);
		setCopiedLink(true);
		setTimeout(() => setCopiedLink(false), 2000);
	};

	const handleDeleteWorkspace = async () => {
		if (!workspace?.id || deleteConfirmation !== workspace.name) return;

		setIsDeleting(true);
		try {
			await apiClient.deleteWorkspace(workspace.id);
			onClose();
			onDeleted?.();
		} catch {
			// silently handle workspace deletion failure
		} finally {
			setIsDeleting(false);
		}
	};

	const tabs = [
		{ id: 'members' as Tab, label: 'Members', icon: Users },
		{ id: 'access' as Tab, label: 'Access', icon: localWorkspace?.isPublic ? Globe : Lock },
		{ id: 'danger' as Tab, label: 'Danger Zone', icon: AlertTriangle },
	];

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Workspace Settings"
			description={`Manage ${workspace?.name || 'workspace'} settings and members`}
			size="lg"
			footer={
				<div className="flex justify-end w-full">
					<Button variant="secondary" onClick={onClose}>
						Close
					</Button>
				</div>
			}
		>
			<div className="space-y-6">
				{/* Tabs */}
				<div className="flex border-b border-[var(--color-border)]">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => setActiveTab(tab.id)}
							className={cn(
								'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
								activeTab === tab.id
									? 'border-[var(--color-primary)] text-[var(--color-primary)]'
									: 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
							)}
						>
							<tab.icon className="w-4 h-4" />
							{tab.label}
						</button>
					))}
				</div>

				{/* Members Tab */}
				<AnimatePresence mode="wait">
					{activeTab === 'members' && (
						<motion.div
							key="members"
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -10 }}
							className="space-y-6"
						>
							{/* Invite by Email */}
							<div className="p-4 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)]">
								<h4 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">
									Invite by Email
								</h4>
								<div className="flex gap-2">
									<Input
										type="email"
										placeholder="colleague@company.com"
										value={inviteEmail}
										onChange={(e) => setInviteEmail(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === 'Enter') {
												void handleInviteByEmail();
											}
										}}
									/>
									<Button
										onClick={() => void handleInviteByEmail()}
										loading={isInviting}
										disabled={!inviteEmail.trim()}
										leftIcon={<Plus className="w-4 h-4" />}
									>
										Invite
									</Button>
								</div>
								{inviteError && (
									<p className="mt-2 text-sm text-[var(--color-danger)]">{inviteError}</p>
								)}
								{inviteSuccess && <p className="mt-2 text-sm text-green-600">{inviteSuccess}</p>}
							</div>

							{/* Members List */}
							<div>
								<h4 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">
									Team Members ({members.length})
								</h4>
								{isLoadingMembers ? (
									<div className="flex items-center justify-center py-8">
										<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin text-[var(--color-text-muted)]" />
									</div>
								) : members.length === 0 ? (
									<div className="text-center py-8 text-[var(--color-text-muted)]">
										<Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
										<p>No members yet</p>
									</div>
								) : (
									<div className="space-y-2">
										{members.map((member) => (
											<div
												key={member.userId}
												className="flex items-center justify-between p-3 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)]"
											>
												<div className="flex items-center gap-3">
													<div className="w-8 h-8 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
														<span className="text-sm font-medium text-[var(--color-primary)]">
															{member.user?.name?.charAt(0) || member.userId.charAt(0)}
														</span>
													</div>
													<div>
														<p className="text-sm font-medium text-[var(--color-text-primary)]">
															{member.user?.name || 'Unknown User'}
														</p>
														<p className="text-xs text-[var(--color-text-muted)]">{member.role}</p>
													</div>
												</div>
												{member.role === UserRole.FACILITATOR && (
													<span className="text-xs px-2 py-1 bg-[var(--color-primary-light)] text-[var(--color-primary)] rounded-full">
														Owner
													</span>
												)}
											</div>
										))}
									</div>
								)}
							</div>
						</motion.div>
					)}

					{/* Access Tab */}
					{activeTab === 'access' && (
						<motion.div
							key="access"
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -10 }}
							className="space-y-6"
						>
							{/* Public Access Toggle */}
							<div className="p-4 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)]">
								<div className="flex items-start justify-between">
									<div className="flex gap-3">
										<div className="w-10 h-10 rounded-lg bg-[var(--color-primary-light)] flex items-center justify-center">
											{localWorkspace?.isPublic ? (
												<Globe className="w-5 h-5 text-[var(--color-primary)]" />
											) : (
												<Lock className="w-5 h-5 text-[var(--color-primary)]" />
											)}
										</div>
										<div>
											<h4 className="text-sm font-medium text-[var(--color-text-primary)]">
												{localWorkspace?.isPublic ? 'Public Workspace' : 'Private Workspace'}
											</h4>
											<p className="text-sm text-[var(--color-text-muted)] mt-1">
												{localWorkspace?.isPublic
													? 'Anyone on the internet can view retrospectives in this workspace'
													: 'Only invited members can access this workspace'}
											</p>
										</div>
									</div>
									<button
										onClick={() => void handleToggleVisibility()}
										disabled={isUpdatingVisibility}
										className={cn(
											'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2',
											localWorkspace?.isPublic ? 'bg-green-500' : 'bg-gray-300',
										)}
									>
										<span
											className={cn(
												'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
												localWorkspace?.isPublic ? 'translate-x-6' : 'translate-x-1',
											)}
										/>
									</button>
								</div>
							</div>

							{/* Invite Link */}
							<div className="p-4 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)]">
								<div className="flex items-center gap-3 mb-3">
									<div className="w-10 h-10 rounded-lg bg-[var(--color-primary-light)] flex items-center justify-center">
										<Link className="w-5 h-5 text-[var(--color-primary)]" />
									</div>
									<div>
										<h4 className="text-sm font-medium text-[var(--color-text-primary)]">
											Invite Link
										</h4>
										<p className="text-sm text-[var(--color-text-muted)]">
											Share this link to invite team members
										</p>
									</div>
								</div>

								{localWorkspace?.inviteToken ? (
									<div className="space-y-3">
										<div className="flex gap-2">
											<div className="flex-1 px-3 py-2 bg-[var(--color-background)] rounded-lg border border-[var(--color-border)] text-sm text-[var(--color-text-secondary)] truncate font-mono">
												{typeof window !== 'undefined'
													? `${window.location.origin}/join/workspace/${localWorkspace.inviteToken}`
													: 'Loading...'}
											</div>
											<Button
												variant="secondary"
												onClick={handleCopyInviteLink}
												leftIcon={
													copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />
												}
											>
												{copiedLink ? 'Copied!' : 'Copy'}
											</Button>
										</div>
										<div className="flex gap-2">
											<Button
												variant="secondary"
												size="sm"
												onClick={() => void handleGenerateInviteLink()}
												loading={isGeneratingToken}
												leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
											>
												Regenerate
											</Button>
											<Button
												variant="secondary"
												size="sm"
												onClick={() => void handleRevokeInviteLink()}
												className="text-[var(--color-danger)] hover:bg-red-50"
												leftIcon={<X className="w-3.5 h-3.5" />}
											>
												Revoke
											</Button>
										</div>
									</div>
								) : (
									<Button
										onClick={() => void handleGenerateInviteLink()}
										loading={isGeneratingToken}
										leftIcon={<Link className="w-4 h-4" />}
									>
										Generate Invite Link
									</Button>
								)}
							</div>
						</motion.div>
					)}

					{/* Danger Zone Tab */}
					{activeTab === 'danger' && (
						<motion.div
							key="danger"
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -10 }}
							className="space-y-6"
						>
							<div className="p-4 bg-red-50 rounded-lg border border-red-200">
								<div className="flex items-center gap-3 mb-4">
									<div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
										<Trash2 className="w-5 h-5 text-red-600" />
									</div>
									<div>
										<h4 className="text-sm font-medium text-red-800">Delete Workspace</h4>
										<p className="text-sm text-red-600">
											This action cannot be undone. All retrospectives will be deleted.
										</p>
									</div>
								</div>

								<div className="space-y-3">
									<p className="text-sm text-red-700">
										Type <strong>{workspace?.name}</strong> to confirm deletion:
									</p>
									<Input
										value={deleteConfirmation}
										onChange={(e) => setDeleteConfirmation(e.target.value)}
										placeholder="Enter workspace name"
									/>
									<Button
										variant="secondary"
										onClick={() => void handleDeleteWorkspace()}
										loading={isDeleting}
										disabled={deleteConfirmation !== workspace?.name}
										className="w-full bg-red-600 hover:bg-red-700 text-white border-red-600"
										leftIcon={<Trash2 className="w-4 h-4" />}
									>
										Delete Workspace Permanently
									</Button>
								</div>
							</div>
						</motion.div>
					)}
				</AnimatePresence>
			</div>
		</Modal>
	);
});
