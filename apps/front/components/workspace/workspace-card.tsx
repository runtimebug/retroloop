'use client';

import { memo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card } from '../ui/card';
import { prefetchWorkspacePage } from '../../hooks/api/prefetch';

import LayoutGrid from 'lucide-react/dist/esm/icons/layout-grid';
import Users from 'lucide-react/dist/esm/icons/users';
import Clock from 'lucide-react/dist/esm/icons/clock';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';
import Plus from 'lucide-react/dist/esm/icons/plus';

export interface Workspace {
	id: string;
	name: string;
	description?: string;
	retroCount: number;
	memberCount: number;
	lastActivity: Date;
	color: string;
}

export interface WorkspaceCardProps {
	workspace: Workspace;
	index?: number;
	'data-tour'?: string;
}

/**
 * Card color options for visual variety
 * Maps index to a warm, distinctive color
 */
const cardColors = [
	{ bg: 'var(--card-mint-bg)', text: 'var(--card-mint-text)', border: 'var(--card-mint-border)' },
	{ bg: 'var(--card-sky-bg)', text: 'var(--card-sky-text)', border: 'var(--card-sky-border)' },
	{
		bg: 'var(--card-peach-bg)',
		text: 'var(--card-peach-text)',
		border: 'var(--card-peach-border)',
	},
	{
		bg: 'var(--card-lavender-bg)',
		text: 'var(--card-lavender-text)',
		border: 'var(--card-lavender-border)',
	},
	{
		bg: 'var(--card-sunshine-bg)',
		text: 'var(--card-sunshine-text)',
		border: 'var(--card-sunshine-border)',
	},
	{
		bg: 'var(--card-lemon-bg)',
		text: 'var(--card-lemon-text)',
		border: 'var(--card-lemon-border)',
	},
];

/**
 * MiniAvatarStack - Shows member count with visual avatars
 * Simple dot representation for now
 */
const MiniAvatarStack = memo(function MiniAvatarStack({ count }: { count: number }) {
	const displayCount = Math.min(count, 4);
	const hasMore = count > 4;

	return (
		<div className="flex items-center">
			<div className="flex -space-x-1.5">
				{Array.from({ length: displayCount }).map((_, i) => (
					<div
						key={i}
						className="w-5 h-5 rounded-full border-2 border-[var(--color-surface)]"
						style={{
							background: `var(--color-primary-${['light', 'muted', 'DEFAULT', 'hover'][i] || 'light'})`,
							backgroundColor:
								[
									'var(--color-primary-muted)',
									'var(--color-accent-muted)',
									'var(--color-success-muted)',
									'var(--color-warning-muted)',
								][i] || 'var(--color-primary-muted)',
							opacity: 0.6 + i * 0.1,
						}}
					/>
				))}
			</div>
			{hasMore && (
				<span className="ml-1.5 text-xs text-[var(--color-text-muted)]">+{count - 4}</span>
			)}
		</div>
	);
});

export const WorkspaceCard = memo(function WorkspaceCard({
	workspace,
	index = 0,
	'data-tour': dataTour,
}: WorkspaceCardProps) {
	const formatLastActivity = (date: Date) => {
		const now = new Date();
		const diff = now.getTime() - new Date(date).getTime();
		const days = Math.floor(diff / (1000 * 60 * 60 * 24));

		if (days === 0) return 'Today';
		if (days === 1) return 'Yesterday';
		if (days < 7) return `${days} days ago`;
		if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
		return `${Math.floor(days / 30)} months ago`;
	};

	// Pick a color based on index for variety
	const cardColor = cardColors[index % cardColors.length];

	return (
		<Link
			href={`/workspace/${workspace.id}`}
			data-tour={dataTour}
			onMouseEnter={() => {
				// Prefetch workspace data on hover for instant navigation
				prefetchWorkspacePage(workspace.id).catch(() => {
					// Silently fail - prefetch is a performance optimization
				});
			}}
		>
			<motion.div
				whileHover={{ y: -4 }}
				transition={{ type: 'spring', stiffness: 400, damping: 25 }}
			>
				<Card hover className="h-full relative overflow-hidden group" padding="none">
					{/* Top color accent bar - wider (6-8px) as per design system */}
					<div
						className="absolute left-0 right-0 top-0 h-2"
						style={{
							background: cardColor.bg,
							borderBottom: `1px solid ${cardColor.border}`,
						}}
					/>

					<div className="p-6 pt-8">
						<div className="flex items-start justify-between">
							<div className="flex-1 min-w-0 pr-4">
								<h3 className="font-semibold text-[var(--color-text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
									{workspace.name}
								</h3>
								{workspace.description && (
									<p className="mt-1 text-sm text-[var(--color-text-secondary)] line-clamp-2">
										{workspace.description}
									</p>
								)}
							</div>
							<motion.div
								className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
								whileHover={{ x: 4 }}
							>
								<ArrowRight className="w-5 h-5 text-[var(--color-primary)]" />
							</motion.div>
						</div>

						{/* Stats row with icons */}
						<div className="mt-4 flex items-center justify-between">
							<div className="flex items-center gap-4 text-sm text-[var(--color-text-muted)]">
								<div
									className="flex items-center gap-1.5"
									title={`${workspace.retroCount} retrospectives`}
								>
									<LayoutGrid className="w-4 h-4" />
									<span>{workspace.retroCount}</span>
								</div>
								<div
									className="flex items-center gap-1.5"
									title={`${workspace.memberCount} members`}
								>
									<Users className="w-4 h-4" />
									<span>{workspace.memberCount}</span>
								</div>
							</div>

							{/* Mini avatar stack */}
							<MiniAvatarStack count={workspace.memberCount} />
						</div>

						{/* Last activity */}
						<div className="mt-4 pt-4 border-t border-[var(--color-border)] flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
							<Clock className="w-3.5 h-3.5" />
							<span>Active {formatLastActivity(workspace.lastActivity)}</span>
						</div>
					</div>
				</Card>
			</motion.div>
		</Link>
	);
});

export interface CreateWorkspaceCardProps {
	onClick: () => void;
}

export const CreateWorkspaceCard = memo(function CreateWorkspaceCard({
	onClick,
}: CreateWorkspaceCardProps) {
	return (
		<motion.button
			whileHover={{ borderColor: 'var(--color-primary)', y: -2 }}
			transition={{ type: 'spring', stiffness: 400, damping: 25 }}
			onClick={onClick}
			className="h-full w-full min-h-[180px] border-2 border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)] flex flex-col items-center justify-center gap-3 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/30 transition-all duration-200 group"
		>
			<div className="w-12 h-12 rounded-full bg-[var(--color-surface-hover)] group-hover:bg-[var(--color-primary-light)] flex items-center justify-center transition-colors">
				<Plus className="w-6 h-6" />
			</div>
			<div className="text-center">
				<p className="font-medium">Create New Workspace</p>
				<p className="text-sm opacity-70">Start a new team space</p>
			</div>
		</motion.button>
	);
});
