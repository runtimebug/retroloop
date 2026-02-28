'use client';

import { memo, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import type { ActionItem, ParticipantInfo } from '@retro/shared-types';
import { ActionItemStatus } from '@retro/shared-types';

import X from 'lucide-react/dist/esm/icons/x';
import Plus from 'lucide-react/dist/esm/icons/plus';
import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import CheckCircle2 from 'lucide-react/dist/esm/icons/check-circle-2';
import Circle from 'lucide-react/dist/esm/icons/circle';
import Clock from 'lucide-react/dist/esm/icons/clock';
import XCircle from 'lucide-react/dist/esm/icons/x-circle';
import ListTodo from 'lucide-react/dist/esm/icons/list-todo';

interface ActionItemsSideNavProps {
	isOpen: boolean;
	onClose: () => void;
	actionItems: ActionItem[];
	participants: ParticipantInfo[];
	onCreateActionItem: (data: {
		content: string;
		workspaceId: string;
		cardId?: string;
		assigneeId?: string;
		dueDate?: string;
	}) => void;
	onUpdateActionItem: (data: {
		actionItemId: string;
		content?: string;
		assigneeId?: string | null;
		status?: ActionItemStatus;
		dueDate?: string | null;
	}) => void;
	onDeleteActionItem: (actionItemId: string) => void;
	workspaceId: string;
	canEdit: boolean;
}

const STATUS_CONFIG: Record<
	ActionItemStatus,
	{ label: string; color: string; bg: string; icon: typeof Circle }
> = {
	[ActionItemStatus.OPEN]: {
		label: 'Open',
		color: 'text-blue-600',
		bg: 'bg-blue-100',
		icon: Circle,
	},
	[ActionItemStatus.IN_PROGRESS]: {
		label: 'In Progress',
		color: 'text-yellow-600',
		bg: 'bg-yellow-100',
		icon: Clock,
	},
	[ActionItemStatus.DONE]: {
		label: 'Done',
		color: 'text-green-600',
		bg: 'bg-green-100',
		icon: CheckCircle2,
	},
	[ActionItemStatus.CANCELLED]: {
		label: 'Cancelled',
		color: 'text-gray-500',
		bg: 'bg-gray-100',
		icon: XCircle,
	},
};

const STATUS_CYCLE: ActionItemStatus[] = [
	ActionItemStatus.OPEN,
	ActionItemStatus.IN_PROGRESS,
	ActionItemStatus.DONE,
];

// Memoized individual item to prevent re-renders during animation
const ActionItemCard = memo(function ActionItemCard({
	item,
	canEdit,
	cycleStatus,
	onDelete,
}: {
	item: ActionItem;
	canEdit: boolean;
	cycleStatus: (item: ActionItem) => void;
	onDelete: (id: string) => void;
}) {
	const statusConfig = STATUS_CONFIG[item.status] ?? STATUS_CONFIG[ActionItemStatus.OPEN];
	const StatusIcon = statusConfig.icon;

	return (
		<div
			className={`p-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] group transition-shadow hover:shadow-sm ${
				item.status === ActionItemStatus.DONE ? 'opacity-60' : ''
			}`}
		>
			<div className="flex items-start gap-3">
				{/* Status toggle */}
				{canEdit ? (
					<button
						onClick={() => cycleStatus(item)}
						className={`flex-shrink-0 mt-0.5 ${statusConfig.color} hover:opacity-70 transition-opacity`}
						title={`Status: ${statusConfig.label}. Click to change.`}
					>
						<StatusIcon className="w-5 h-5" />
					</button>
				) : (
					<StatusIcon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${statusConfig.color}`} />
				)}

				<div className="flex-1 min-w-0">
					{/* Content */}
					<p
						className={`text-sm text-[var(--color-text-primary)] leading-relaxed ${
							item.status === ActionItemStatus.DONE ? 'line-through' : ''
						}`}
					>
						{item.content}
					</p>

					{/* Meta info row */}
					<div className="flex items-center gap-2 mt-2 flex-wrap">
						{/* Status badge */}
						<span
							className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusConfig.bg} ${statusConfig.color}`}
						>
							{statusConfig.label}
						</span>

						{/* Assignee */}
						{item.assigneeName && (
							<span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]">
								{item.assigneeName}
							</span>
						)}

						{/* Due date */}
						{item.dueDate && (
							<span className="text-xs text-[var(--color-text-muted)]">
								Due {new Date(item.dueDate).toLocaleDateString()}
							</span>
						)}
					</div>
				</div>

				{/* Delete */}
				{canEdit && (
					<button
						onClick={() => onDelete(item.id)}
						className="flex-shrink-0 p-1.5 rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-light)] opacity-0 group-hover:opacity-100 transition-opacity"
						title="Delete action item"
					>
						<Trash2 className="w-4 h-4" />
					</button>
				)}
			</div>
		</div>
	);
});

export const ActionItemsSideNav = memo(function ActionItemsSideNav({
	isOpen,
	onClose,
	actionItems,
	participants,
	onCreateActionItem,
	onUpdateActionItem,
	onDeleteActionItem,
	workspaceId,
	canEdit,
}: ActionItemsSideNavProps) {
	const [newContent, setNewContent] = useState('');
	const [newAssigneeId, setNewAssigneeId] = useState('');
	const [newDueDate, setNewDueDate] = useState('');

	const openCount = useMemo(
		() =>
			actionItems.filter(
				(item) =>
					item.status !== ActionItemStatus.DONE && item.status !== ActionItemStatus.CANCELLED,
			).length,
		[actionItems],
	);

	const handleCreate = useCallback(() => {
		if (!newContent.trim()) return;
		onCreateActionItem({
			content: newContent.trim(),
			workspaceId,
			assigneeId: newAssigneeId || undefined,
			dueDate: newDueDate || undefined,
		});
		setNewContent('');
		setNewAssigneeId('');
		setNewDueDate('');
	}, [newContent, newAssigneeId, newDueDate, workspaceId, onCreateActionItem]);

	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			if (e.key === 'Enter' && !e.shiftKey) {
				e.preventDefault();
				handleCreate();
			}
		},
		[handleCreate],
	);

	const cycleStatus = useCallback(
		(item: ActionItem) => {
			const currentIndex = STATUS_CYCLE.indexOf(item.status);
			const nextIndex = (currentIndex + 1) % STATUS_CYCLE.length;
			onUpdateActionItem({
				actionItemId: item.id,
				status: STATUS_CYCLE[nextIndex],
			});
		},
		[onUpdateActionItem],
	);

	const handleDelete = useCallback(
		(id: string) => {
			onDeleteActionItem(id);
		},
		[onDeleteActionItem],
	);

	// Memoize items list to prevent re-renders
	const itemsList = useMemo(() => {
		return actionItems.map((item) => (
			<ActionItemCard
				key={item.id}
				item={item}
				canEdit={canEdit}
				cycleStatus={cycleStatus}
				onDelete={handleDelete}
			/>
		));
	}, [actionItems, canEdit, cycleStatus, handleDelete]);

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					{/* Backdrop */}
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="fixed inset-0 bg-black/40"
						style={{ zIndex: 100 }}
						onClick={onClose}
					/>

					{/* Side Nav Panel - Use plain CSS transform for smoother animation */}
					<motion.div
						initial={{ x: '100%' }}
						animate={{ x: 0 }}
						exit={{ x: '100%' }}
						transition={{
							type: 'tween',
							duration: 0.25,
							ease: 'easeInOut',
						}}
						className="fixed right-0 top-0 h-full w-full sm:w-[420px] max-w-full flex flex-col bg-[var(--color-surface)] border-l border-[var(--color-border)] shadow-2xl"
						style={{
							zIndex: 101,
							transform: 'translateZ(0)', // Force GPU layer
							backfaceVisibility: 'hidden',
						}}
					>
						{/* Header */}
						<div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex-shrink-0">
							<div className="flex items-center gap-3">
								<div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-primary-light)] flex items-center justify-center flex-shrink-0">
									<ListTodo className="w-5 h-5 text-[var(--color-primary)]" />
								</div>
								<div>
									<h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
										Action Items
									</h2>
									<p className="text-sm text-[var(--color-text-secondary)]">
										{openCount} open · {actionItems.length} total
									</p>
								</div>
							</div>
							<button
								onClick={onClose}
								className="p-2 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-hover)] transition-colors text-[var(--color-text-muted)] flex-shrink-0"
								aria-label="Close"
							>
								<X className="w-5 h-5" />
							</button>
						</div>

						{/* Content Area */}
						<div className="flex-1 overflow-y-auto p-5 min-h-0">
							{actionItems.length === 0 ? (
								<div className="flex flex-col items-center justify-center h-full text-center py-12">
									<div className="w-16 h-16 rounded-full bg-[var(--color-surface-hover)] flex items-center justify-center mb-4">
										<ListTodo className="w-8 h-8 text-[var(--color-text-muted)]" />
									</div>
									<h3 className="text-base font-medium text-[var(--color-text-primary)] mb-2">
										No action items yet
									</h3>
									<p className="text-sm text-[var(--color-text-secondary)] max-w-xs">
										Create action items to track follow-ups from this retrospective.
									</p>
								</div>
							) : (
								<div className="space-y-3">{itemsList}</div>
							)}
						</div>

						{/* Create Form - Fixed at bottom */}
						{canEdit && (
							<div className="border-t border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex-shrink-0">
								<div className="space-y-3">
									<input
										type="text"
										value={newContent}
										onChange={(e) => setNewContent(e.target.value)}
										onKeyDown={handleKeyDown}
										placeholder="Add a new action item..."
										className="w-full px-4 py-3 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
									/>
									<div className="flex gap-2">
										<select
											value={newAssigneeId}
											onChange={(e) => setNewAssigneeId(e.target.value)}
											className="flex-1 px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
										>
											<option value="">Unassigned</option>
											{participants.map((p) => (
												<option key={p.userId} value={p.userId}>
													{p.name}
												</option>
											))}
										</select>
										<input
											type="date"
											value={newDueDate}
											onChange={(e) => setNewDueDate(e.target.value)}
											className="px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
										/>
									</div>
									<button
										onClick={handleCreate}
										disabled={!newContent.trim()}
										className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[var(--color-primary)] rounded-[var(--radius-md)] hover:bg-[var(--color-primary-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
									>
										<Plus className="w-4 h-4" />
										Add Action Item
									</button>
								</div>
							</div>
						)}
					</motion.div>
				</>
			)}
		</AnimatePresence>
	);
});
