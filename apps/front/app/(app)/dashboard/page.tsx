'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import type { Workspace as ApiWorkspace } from '@retro/shared-types';
import { useWorkspaces } from '../../../hooks/api/use-workspaces';
import { useAuth } from '../../../contexts/auth-context';
import { Button } from '../../../components/ui/button';
import {
	WorkspaceCard,
	CreateWorkspaceCard,
	type Workspace,
} from '../../../components/workspace/workspace-card';
import type { WorkspaceFormData } from '../../../lib/validations/workspace';
import { EmptyStateCanvas } from '../../../components/brand/illustrations';

import Plus from 'lucide-react/dist/esm/icons/plus';
import User from 'lucide-react/dist/esm/icons/user';

// Dynamic imports for modals to reduce initial bundle size
const CreateWorkspaceModal = dynamic(
	() =>
		import('../../../components/workspace/create-workspace-modal').then((mod) => ({
			default: mod.CreateWorkspaceModal,
		})),
	{ ssr: false },
);

const EditProfileModal = dynamic(
	() =>
		import('../../../components/user/edit-profile-modal').then((mod) => ({
			default: mod.EditProfileModal,
		})),
	{ ssr: false },
);

/**
 * Get greeting based on time of day
 */
const getGreeting = (): string => {
	const hour = new Date().getHours();
	if (hour < 12) return 'Good morning';
	if (hour < 17) return 'Good afternoon';
	return 'Good evening';
};

// Extended workspace type with retroCount from API
type WorkspaceWithCount = ApiWorkspace & { retroCount: number };

// Helper to map API workspace to UI workspace
const mapWorkspace = (apiWorkspace: WorkspaceWithCount): Workspace => ({
	id: apiWorkspace.id,
	name: apiWorkspace.name,
	description: apiWorkspace.description || undefined,
	retroCount: apiWorkspace.retroCount ?? 0,
	memberCount: 1,
	lastActivity: new Date(apiWorkspace.createdAt),
	color: 'from-blue-400 to-blue-600',
});

export default function DashboardPage() {
	const {
		workspaces: apiWorkspaces,
		isLoading,
		error: swrError,
		createWorkspace,
	} = useWorkspaces();
	const { user } = useAuth();
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
	const [createError, setCreateError] = useState('');

	const workspaces = apiWorkspaces.map(mapWorkspace);
	const error = swrError?.message || createError;

	// Memoize greeting to prevent hydration mismatch
	const greeting = useMemo(() => getGreeting(), []);
	const userName = user?.name?.split(' ')[0] || 'there';

	const handleCreateWorkspace = async (formData: WorkspaceFormData) => {
		setCreateError('');
		try {
			await createWorkspace(formData.name, formData.description);
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to create workspace';
			setCreateError(message);
			throw err; // Re-throw to let modal handle error state
		}
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="flex items-center gap-3 text-[var(--color-text-muted)]">
					<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
					<span>Loading workspaces...</span>
				</div>
			</div>
		);
	}

	return (
		<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
			{/* Header with personalized greeting */}
			<motion.div
				initial={{ opacity: 0, y: -10 }}
				animate={{ opacity: 1, y: 0 }}
				className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8"
			>
				<div>
					<h1 className="text-3xl font-semibold text-[var(--color-text-primary)] heading">
						{greeting}, {userName}
					</h1>
					<p className="mt-1 text-[var(--color-text-secondary)]">
						{workspaces.length === 0
							? "Let's get you started with your first workspace"
							: `You have ${workspaces.length} workspace${workspaces.length === 1 ? '' : 's'}`}
					</p>
				</div>
				<div className="flex gap-3">
					<Button
						variant="secondary"
						onClick={() => setIsEditProfileModalOpen(true)}
						leftIcon={<User className="w-5 h-5" />}
					>
						Edit Profile
					</Button>
					<Button
						onClick={() => setIsCreateModalOpen(true)}
						leftIcon={<Plus className="w-5 h-5" />}
						data-tour="create-workspace"
					>
						Create Workspace
					</Button>
				</div>
			</motion.div>

			{/* Error Message */}
			{error && (
				<motion.div
					initial={{ opacity: 0, y: -10 }}
					animate={{ opacity: 1, y: 0 }}
					className="mb-6 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger-light)] border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm"
				>
					{error}
				</motion.div>
			)}

			{/* Workspaces Grid */}
			{workspaces.length === 0 ? (
				<motion.div
					initial={{ opacity: 0, scale: 0.95 }}
					animate={{ opacity: 1, scale: 1 }}
					className="text-center py-16 px-4 bg-[var(--color-surface)] rounded-[var(--radius-lg)] border border-[var(--color-border)] border-dashed"
				>
					<div className="mb-6">
						<EmptyStateCanvas className="w-32 h-24 mx-auto" />
					</div>
					<h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2 heading">
						Ready to reflect?
					</h3>
					<p className="mt-2 text-[var(--color-text-secondary)] max-w-sm mx-auto">
						Create your first workspace and invite your team to start running better retrospectives.
					</p>
					<Button onClick={() => setIsCreateModalOpen(true)} className="mt-6">
						<Plus className="w-5 h-5 mr-2" />
						Create Workspace
					</Button>
				</motion.div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{workspaces.map((workspace, index) => (
						<motion.div
							key={workspace.id}
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: index * 0.05 }}
						>
							<WorkspaceCard
								workspace={workspace}
								index={index}
								data-tour={index === 0 ? 'workspace-card' : undefined}
							/>
						</motion.div>
					))}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.3, delay: workspaces.length * 0.05 }}
					>
						<CreateWorkspaceCard onClick={() => setIsCreateModalOpen(true)} />
					</motion.div>
				</div>
			)}

			{/* Create Workspace Modal */}
			<CreateWorkspaceModal
				isOpen={isCreateModalOpen}
				onClose={() => setIsCreateModalOpen(false)}
				onCreate={handleCreateWorkspace}
			/>

			{/* Edit Profile Modal */}
			<EditProfileModal
				isOpen={isEditProfileModalOpen}
				onClose={() => setIsEditProfileModalOpen(false)}
			/>
		</div>
	);
}
