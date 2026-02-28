'use client';

import { memo, useState } from 'react';
import Link from 'next/link';
import { Card } from '../ui/card';
import { cn } from '../../lib/utils/cn';
import { DropdownMenu, DropdownMenuItem } from '../ui/dropdown-menu';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { prefetchRetrospective } from '../../hooks/api/prefetch';
import type { Retrospective } from '@retro/shared-types';

import Calendar from 'lucide-react/dist/esm/icons/calendar';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';
import Users from 'lucide-react/dist/esm/icons/users';
import MoreVertical from 'lucide-react/dist/esm/icons/more-vertical';
import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import Globe from 'lucide-react/dist/esm/icons/globe';
import Pencil from 'lucide-react/dist/esm/icons/pencil';
import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';
import { Input } from '../ui/input';

export interface RetroCardProps {
	retro: Retrospective;
	onDelete?: (retroId: string) => void;
	onRename?: (retroId: string, newTitle: string) => void;
	onComplete?: (retroId: string) => void;
	canDelete?: boolean;
	canRename?: boolean;
	canComplete?: boolean;
}

const getStatusLabel = (isCompleted: boolean) => {
	return isCompleted ? 'Completed' : 'Active';
};

const getStatusColor = (isCompleted: boolean) => {
	return isCompleted
		? 'bg-green-100 text-green-700 border-green-200'
		: 'bg-blue-100 text-blue-700 border-blue-200';
};

const getStatusIcon = (isCompleted: boolean) => {
	return isCompleted ? '✅' : '📋';
};

export const RetroCard = memo(function RetroCard({
	retro,
	onDelete,
	onRename,
	onComplete,
	canDelete = false,
	canRename = false,
	canComplete = false,
}: RetroCardProps) {
	const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
	const [showRenameModal, setShowRenameModal] = useState(false);
	const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [isCompleting, setIsCompleting] = useState(false);
	const [newTitle, setNewTitle] = useState(retro.title);

	const handleDelete = () => {
		if (!onDelete) return;
		setIsDeleting(true);
		try {
			onDelete(retro.id);
			setShowDeleteConfirm(false);
		} finally {
			setIsDeleting(false);
		}
	};

	const handleRename = () => {
		if (!onRename || !newTitle.trim()) return;
		onRename(retro.id, newTitle.trim());
		setShowRenameModal(false);
	};

	const handleComplete = () => {
		if (!onComplete) return;
		setIsCompleting(true);
		try {
			onComplete(retro.id);
			setShowCompleteConfirm(false);
		} finally {
			setIsCompleting(false);
		}
	};

	return (
		<>
			<Card hover className="h-full relative group" padding="none">
				<Link
					href={`/retro/${retro.id}`}
					className="block p-6"
					onMouseEnter={() => {
						// Prefetch retro data on hover for instant navigation
						prefetchRetrospective(retro.id).catch(() => {
							// Silently fail - prefetch is a performance optimization
						});
					}}
				>
					<div className="flex items-start justify-between gap-4">
						<div className="flex-1 min-w-0">
							<div className="flex items-center gap-2">
								<h3 className="font-semibold text-[var(--color-text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
									{retro.title}
								</h3>
								{retro.isPublic && (
									<span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
										<Globe className="w-3 h-3" />
									</span>
								)}
							</div>
							<div className="mt-2 flex items-center gap-4 text-sm text-[var(--color-text-muted)]">
								<div className="flex items-center gap-1.5">
									<Calendar className="w-4 h-4" />
									<span>
										{new Date(retro.createdAt).toLocaleDateString(undefined, {
											month: 'short',
											day: 'numeric',
											year: 'numeric',
										})}
									</span>
								</div>
								<div className="flex items-center gap-1.5">
									<Users className="w-4 h-4" />
									<span>Active</span>
								</div>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<span
								className={cn(
									'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border',
									getStatusColor(retro.isCompleted),
								)}
							>
								<span>{getStatusIcon(retro.isCompleted)}</span>
								<span>{getStatusLabel(retro.isCompleted)}</span>
							</span>
							<div className="opacity-0 group-hover:opacity-100 transition-opacity">
								<ArrowRight className="w-5 h-5 text-[var(--color-primary)]" />
							</div>
						</div>
					</div>

					{/* Mini preview of columns */}
					<div className="mt-4 flex gap-2">
						<div className="flex-1 h-1.5 rounded-full bg-[var(--card-green-bg)]" />
						<div className="flex-1 h-1.5 rounded-full bg-[var(--card-yellow-bg)]" />
						<div className="flex-1 h-1.5 rounded-full bg-[var(--card-purple-bg)]" />
					</div>
				</Link>

				{/* Actions dropdown - Always visible when actions available */}
				{(canDelete || canRename || canComplete) && (
					<div className="absolute top-4 right-4 z-10">
						<DropdownMenu
							trigger={
								<button className="p-1.5 rounded-lg bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] transition-colors shadow-sm border border-[var(--color-border)]">
									<MoreVertical className="w-4 h-4 text-[var(--color-text-muted)]" />
								</button>
							}
						>
							{canRename && onRename && (
								<DropdownMenuItem onClick={() => setShowRenameModal(true)}>
									<Pencil className="w-4 h-4 inline mr-2" />
									Rename
								</DropdownMenuItem>
							)}
							{canComplete && onComplete && !retro.isCompleted && (
								<DropdownMenuItem onClick={() => setShowCompleteConfirm(true)}>
									<CheckCircle className="w-4 h-4 inline mr-2" />
									Mark as completed
								</DropdownMenuItem>
							)}
							{canDelete && onDelete && (
								<DropdownMenuItem onClick={() => setShowDeleteConfirm(true)} destructive>
									<Trash2 className="w-4 h-4 inline mr-2" />
									Delete
								</DropdownMenuItem>
							)}
						</DropdownMenu>
					</div>
				)}
			</Card>

			{/* Delete confirmation modal */}
			<Modal
				isOpen={showDeleteConfirm}
				onClose={() => setShowDeleteConfirm(false)}
				title="Delete Retrospective"
				description="This action cannot be undone. All cards and votes will be permanently deleted."
				footer={
					<div className="flex gap-3 justify-end">
						<Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
							Cancel
						</Button>
						<Button
							onClick={() => void handleDelete()}
							loading={isDeleting}
							className="bg-red-600 hover:bg-red-700 text-white"
							leftIcon={<Trash2 className="w-4 h-4" />}
						>
							Delete
						</Button>
					</div>
				}
			>
				<p className="text-[var(--color-text-secondary)]">
					Are you sure you want to delete <strong>{retro.title}</strong>?
				</p>
			</Modal>

			{/* Rename modal */}
			<Modal
				isOpen={showRenameModal}
				onClose={() => {
					setShowRenameModal(false);
					setNewTitle(retro.title);
				}}
				title="Rename Retrospective"
				footer={
					<div className="flex gap-3 justify-end">
						<Button
							variant="secondary"
							onClick={() => {
								setShowRenameModal(false);
								setNewTitle(retro.title);
							}}
						>
							Cancel
						</Button>
						<Button onClick={handleRename} disabled={!newTitle.trim()}>
							Save
						</Button>
					</div>
				}
			>
				<Input
					label="Title"
					value={newTitle}
					onChange={(e) => setNewTitle(e.target.value)}
					placeholder="Enter retrospective title"
					autoFocus
					onKeyDown={(e) => {
						if (e.key === 'Enter' && newTitle.trim()) {
							handleRename();
						}
					}}
				/>
			</Modal>

			{/* Complete confirmation modal */}
			<Modal
				isOpen={showCompleteConfirm}
				onClose={() => setShowCompleteConfirm(false)}
				title="Mark as Completed"
				description="This will mark the retrospective as completed "
				footer={
					<div className="flex gap-3 justify-end">
						<Button variant="secondary" onClick={() => setShowCompleteConfirm(false)}>
							Cancel
						</Button>
						<Button
							onClick={() => void handleComplete()}
							loading={isCompleting}
							className="bg-green-600 hover:bg-green-700 text-white"
							leftIcon={<CheckCircle className="w-4 h-4" />}
						>
							Mark as Completed
						</Button>
					</div>
				}
			>
				<p className="text-[var(--color-text-secondary)]">
					Are you sure you want to mark <strong>{retro.title}</strong> as completed?
				</p>
			</Modal>
		</>
	);
});

export interface CreateRetroCardProps {
	onClick: () => void;
}

export const CreateRetroCard = memo(function CreateRetroCard({ onClick }: CreateRetroCardProps) {
	return (
		<button
			onClick={onClick}
			className="h-full w-full min-h-[120px] border-2 border-dashed border-[var(--color-border)] rounded-xl flex flex-col items-center justify-center gap-3 text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/30 transition-all duration-200 group"
		>
			<div className="w-12 h-12 rounded-full bg-[var(--color-surface-hover)] group-hover:bg-[var(--color-primary-light)] flex items-center justify-center transition-colors text-2xl">
				+
			</div>
			<div className="text-center">
				<p className="font-medium">Start New Retrospective</p>
				<p className="text-sm opacity-70">Choose a template and begin</p>
			</div>
		</button>
	);
});
