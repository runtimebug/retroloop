'use client';

import { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import useSWR from 'swr';

import type { Workspace, Retrospective } from '@retro/shared-types';
import { apiClient } from '../../../../lib/api-client';
import { useAuth } from '../../../../contexts/auth-context';
import { Button } from '../../../../components/ui/button';
import { RetroCard, CreateRetroCard } from '../../../../components/retro/retro-card';
import { ActionItemsList } from '../../../../components/workspace/action-items-list';
import { InsightsView } from '../../../../components/workspace/insights-view';
import { prefetchDashboard } from '../../../../hooks/api/prefetch';

import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import Settings from 'lucide-react/dist/esm/icons/settings';
import LayoutGrid from 'lucide-react/dist/esm/icons/layout-grid';
import ClipboardList from 'lucide-react/dist/esm/icons/clipboard-list';
import ListTodo from 'lucide-react/dist/esm/icons/list-todo';
import TrendingUp from 'lucide-react/dist/esm/icons/trending-up';
import Globe from 'lucide-react/dist/esm/icons/globe';
import LogIn from 'lucide-react/dist/esm/icons/log-in';
import Lock from 'lucide-react/dist/esm/icons/lock';

// Dynamic imports for modals to reduce initial bundle size
const CreateRetroModal = dynamic(
	() =>
		import('../../../../components/retro/create-retro-modal').then((mod) => ({
			default: mod.CreateRetroModal,
		})),
	{ ssr: false },
);

const WorkspaceSettingsModal = dynamic(
	() =>
		import('../../../../components/workspace/workspace-settings-modal').then((mod) => ({
			default: mod.WorkspaceSettingsModal,
		})),
	{ ssr: false },
);

export default function WorkspacePage() {
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
	const [actionError, setActionError] = useState('');
	const [activeView, setActiveView] = useState<'retros' | 'action-items' | 'insights'>('retros');

	const params = useParams();
	const router = useRouter();
	const workspaceId = params.id as string;
	const { isAuthenticated, user } = useAuth();

	// Use SWR for data fetching
	const workspaceKey = workspaceId ? [`workspace`, workspaceId] : null;
	const {
		data: workspace,
		error: workspaceError,
		isLoading: isWorkspaceLoading,
	} = useSWR<Workspace | null, Error>(
		workspaceKey,
		([, id]: [string, string]) => apiClient.getWorkspace(id),
		{
			revalidateOnFocus: false,
			dedupingInterval: 5000,
		},
	);

	const retrosKey = workspaceId ? [`retrospectives`, workspaceId] : null;
	const {
		data: retrospectivesData,
		error: retrosError,
		isLoading: isRetrosLoading,
		mutate: mutateRetrospectives,
	} = useSWR<
		{
			data: Retrospective[];
			meta: {
				total: number;
				page: number;
				limit: number;
				totalPages: number;
				hasNextPage: boolean;
				hasPreviousPage: boolean;
			};
		},
		Error
	>(retrosKey, ([, id]: [string, string]) => apiClient.getRetrospectives(id), {
		revalidateOnFocus: false,
		dedupingInterval: 5000,
	});
	const retrospectives = retrospectivesData?.data ?? [];

	// Fetch workspace members to check if user is a member
	const membersKey = workspaceId && isAuthenticated ? [`workspace-members`, workspaceId] : null;
	const { data: membersData } = useSWR<
		{
			data: { userId: string }[];
			meta: {
				total: number;
				page: number;
				limit: number;
				totalPages: number;
				hasNextPage: boolean;
				hasPreviousPage: boolean;
			};
		},
		Error
	>(membersKey, ([, id]: [string, string]) => apiClient.getWorkspaceMembers(id), {
		revalidateOnFocus: false,
	});
	const members = membersData?.data ?? [];

	const isLoading = isWorkspaceLoading || isRetrosLoading;

	// Check if this is a private workspace that requires auth
	const requiresAuth =
		workspaceError instanceof Error &&
		(workspaceError.message.includes('Authentication required') ||
			workspaceError.message.includes('Forbidden'));

	// Check if user is a member of the workspace (can edit settings and create retros)
	const isMember = useMemo(() => {
		if (!isAuthenticated || !user?.id) return false;
		return members.some((m) => m.userId === user.id);
	}, [isAuthenticated, user?.id, members]);

	// Check if user is the owner
	const isOwner = useMemo(() => {
		if (!isAuthenticated || !user?.id || !workspace) return false;
		return workspace.ownerId === user.id;
	}, [isAuthenticated, user?.id, workspace]);

	const handleCreateRetro = useCallback(
		async (data: {
			title: string;
			templateId: string;
			timerMinutes: number;
			maxVotesPerUser: number;
		}) => {
			setActionError('');
			try {
				// Create the retro via API
				const newRetro = await apiClient.createRetrospective({
					title: data.title,
					workspaceId,
					templateId: data.templateId,
					timerDuration: data.timerMinutes * 60,
					maxVotesPerUser: data.maxVotesPerUser,
				});

				// Update the SWR cache to include the new retro
				await mutateRetrospectives(
					(currentData) => {
						if (!currentData)
							return {
								data: [newRetro],
								meta: {
									total: 1,
									page: 1,
									limit: 20,
									totalPages: 1,
									hasNextPage: false,
									hasPreviousPage: false,
								},
							};
						return {
							...currentData,
							data: [newRetro, ...currentData.data],
							meta: { ...currentData.meta, total: currentData.meta.total + 1 },
						};
					},
					{ revalidate: false },
				);
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Failed to create retrospective';
				setActionError(message);
				throw err;
			}
		},
		[workspaceId, mutateRetrospectives],
	);

	const handleDeleteRetro = useCallback(
		async (retroId: string) => {
			setActionError('');
			try {
				await apiClient.deleteRetrospective(retroId);
				// Update the SWR cache to remove the deleted retro
				await mutateRetrospectives(
					(currentData) => {
						if (!currentData) return undefined;
						return {
							...currentData,
							data: currentData.data.filter((r) => r.id !== retroId),
							meta: { ...currentData.meta, total: Math.max(0, currentData.meta.total - 1) },
						};
					},
					{ revalidate: false },
				);
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Failed to delete retrospective';
				setActionError(message);
			}
		},
		[mutateRetrospectives],
	);

	const handleRenameRetro = useCallback(
		async (retroId: string, newTitle: string) => {
			setActionError('');
			try {
				const updated = await apiClient.updateRetrospective(retroId, { title: newTitle });
				// Update the SWR cache with the new title
				await mutateRetrospectives(
					(currentData) => {
						if (!currentData) return undefined;
						return {
							...currentData,
							data: currentData.data.map((r) => (r.id === retroId ? updated : r)),
						};
					},
					{ revalidate: false },
				);
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Failed to rename retrospective';
				setActionError(message);
			}
		},
		[mutateRetrospectives],
	);

	const handleCompleteRetro = useCallback(
		async (retroId: string) => {
			setActionError('');
			try {
				const updated = await apiClient.completeRetrospective(retroId);
				// Update the SWR cache with the completed retro
				await mutateRetrospectives(
					(currentData) => {
						if (!currentData) return undefined;
						return {
							...currentData,
							data: currentData.data.map((r) => (r.id === retroId ? updated : r)),
						};
					},
					{ revalidate: false },
				);
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Failed to complete retrospective';
				setActionError(message);
			}
		},
		[mutateRetrospectives],
	);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="flex items-center gap-3 text-[var(--color-text-muted)]">
					<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
					<span>Loading workspace...</span>
				</div>
			</div>
		);
	}

	// If workspace requires auth and user is not authenticated, show login prompt
	if (requiresAuth && !isAuthenticated) {
		return (
			<div className="min-h-screen flex items-center justify-center px-4">
				<div className="text-center max-w-md">
					<div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
						<Lock className="w-10 h-10 text-[var(--color-primary)]" />
					</div>
					<h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">
						Private Workspace
					</h1>
					<p className="text-[var(--color-text-secondary)] mb-6">
						This workspace is private. Please sign in to access it.
					</p>
					<div className="flex flex-col sm:flex-row gap-3 justify-center">
						<Link href="/login">
							<Button leftIcon={<LogIn className="w-4 h-4" />}>Sign In</Button>
						</Link>
						<Link href="/">
							<Button variant="secondary">Go Home</Button>
						</Link>
					</div>
				</div>
			</div>
		);
	}

	if (!workspace) {
		return (
			<div className="text-center py-16">
				<div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
					<LayoutGrid className="w-8 h-8 text-red-500" />
				</div>
				<h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
					Workspace not found
				</h3>
				<Link
					href={isAuthenticated ? '/dashboard' : '/'}
					onMouseEnter={() => {
						if (isAuthenticated) {
							prefetchDashboard().catch(() => {
								// Silently fail - prefetch is a performance optimization
							});
						}
					}}
				>
					<Button variant="secondary" className="mt-4">
						<ArrowLeft className="w-4 h-4 mr-2" />
						{isAuthenticated ? 'Back to Dashboard' : 'Go Home'}
					</Button>
				</Link>
			</div>
		);
	}

	const isPublicWorkspace = workspace.isPublic;
	const displayError = actionError || (retrosError?.message ?? '');

	return (
		<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
			<motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
				<Link
					href={isAuthenticated ? '/dashboard' : '/'}
					className="inline-flex items-center text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
					onMouseEnter={() => {
						if (isAuthenticated) {
							prefetchDashboard().catch(() => {
								// Silently fail - prefetch is a performance optimization
							});
						}
					}}
				>
					<ArrowLeft className="w-4 h-4 mr-1" />
					{isAuthenticated ? 'Back to workspaces' : 'Back to home'}
				</Link>
			</motion.div>

			<motion.div
				initial={{ opacity: 0, y: -10 }}
				animate={{ opacity: 1, y: 0 }}
				className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8"
			>
				<div>
					<div className="flex items-center gap-3">
						<h1 className="text-3xl font-bold text-[var(--color-text-primary)]">
							{workspace.name}
						</h1>
						{isPublicWorkspace && (
							<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
								<Globe className="w-3 h-3" />
								Public
							</span>
						)}
					</div>
					{workspace.description && (
						<p className="mt-1 text-[var(--color-text-secondary)]">{workspace.description}</p>
					)}
				</div>
				<div className="flex gap-3">
					{isMember && (
						<>
							{isOwner && (
								<Button
									variant="secondary"
									leftIcon={<Settings className="w-4 h-4" />}
									onClick={() => setIsSettingsModalOpen(true)}
								>
									Settings
								</Button>
							)}
							<Button
								onClick={() => setIsCreateModalOpen(true)}
								leftIcon={<ClipboardList className="w-4 h-4" />}
							>
								New Retrospective
							</Button>
						</>
					)}
					{!isAuthenticated && (
						<Link href="/login">
							<Button leftIcon={<LogIn className="w-4 h-4" />}>Sign In to Participate</Button>
						</Link>
					)}
				</div>
			</motion.div>

			{displayError && (
				<motion.div
					initial={{ opacity: 0, y: -10 }}
					animate={{ opacity: 1, y: 0 }}
					className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-[var(--color-danger)] text-sm"
				>
					{displayError}
				</motion.div>
			)}

			{/* View toggle tabs */}
			{isAuthenticated && (
				<div className="flex gap-1 mb-6 p-1 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] w-fit">
					<button
						onClick={() => setActiveView('retros')}
						className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							activeView === 'retros'
								? 'bg-[var(--color-primary)] text-white'
								: 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]'
						}`}
					>
						<ClipboardList className="w-4 h-4" />
						Retrospectives
					</button>
					<button
						onClick={() => setActiveView('action-items')}
						className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							activeView === 'action-items'
								? 'bg-[var(--color-primary)] text-white'
								: 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]'
						}`}
					>
						<ListTodo className="w-4 h-4" />
						Action Items
					</button>
					<button
						onClick={() => setActiveView('insights')}
						className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
							activeView === 'insights'
								? 'bg-[var(--color-primary)] text-white'
								: 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]'
						}`}
					>
						<TrendingUp className="w-4 h-4" />
						Insights
					</button>
				</div>
			)}

			{activeView === 'action-items' && isAuthenticated ? (
				<ActionItemsList workspaceId={workspaceId} canEdit={isMember} />
			) : activeView === 'insights' ? (
				<InsightsView workspaceId={workspaceId} />
			) : retrospectives.length === 0 ? (
				<motion.div
					initial={{ opacity: 0, scale: 0.95 }}
					animate={{ opacity: 1, scale: 1 }}
					className="text-center py-16 px-4 bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] border-dashed"
				>
					<div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
						<ClipboardList className="w-8 h-8 text-[var(--color-primary)]" />
					</div>
					<h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
						No retrospectives yet
					</h3>
					<p className="mt-2 text-[var(--color-text-secondary)] max-w-sm mx-auto">
						{isAuthenticated
							? 'Create your first retrospective to start collecting feedback from your team'
							: 'This workspace has no public retrospectives yet'}
					</p>
					{isMember && (
						<Button onClick={() => setIsCreateModalOpen(true)} className="mt-6">
							Start Retrospective
						</Button>
					)}
				</motion.div>
			) : (
				<div className="space-y-6">
					{isMember && (
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: 0 }}
						>
							<CreateRetroCard onClick={() => setIsCreateModalOpen(true)} />
						</motion.div>
					)}
					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
						{[...retrospectives]
							.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
							.map((retro, index) => (
								<motion.div
									key={retro.id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.3, delay: (isAuthenticated ? 1 : 0 + index) * 0.05 }}
								>
									<RetroCard
										retro={retro}
										onDelete={(id) => void handleDeleteRetro(id)}
										onRename={(id, title) => void handleRenameRetro(id, title)}
										onComplete={(id) => void handleCompleteRetro(id)}
										canDelete={isMember && retro.facilitatorId === user?.id}
										canRename={isMember && retro.facilitatorId === user?.id}
										canComplete={isMember && retro.facilitatorId === user?.id}
									/>
								</motion.div>
							))}
					</div>
				</div>
			)}

			{isMember && (
				<CreateRetroModal
					isOpen={isCreateModalOpen}
					onClose={() => setIsCreateModalOpen(false)}
					onCreate={handleCreateRetro}
					workspaceId={workspaceId}
				/>
			)}

			{isOwner && (
				<WorkspaceSettingsModal
					isOpen={isSettingsModalOpen}
					onClose={() => setIsSettingsModalOpen(false)}
					workspace={workspace}
					onDeleted={() => router.push('/dashboard')}
				/>
			)}
		</div>
	);
}
