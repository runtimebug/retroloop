'use client';

import { memo, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import type { ActionItem, ParticipantInfo } from '@retro/shared-types';
import { ActionItemStatus } from '@retro/shared-types';

import ChevronUp from 'lucide-react/dist/esm/icons/chevron-up';
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down';
import Plus from 'lucide-react/dist/esm/icons/plus';
import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import CheckCircle2 from 'lucide-react/dist/esm/icons/check-circle-2';
import Circle from 'lucide-react/dist/esm/icons/circle';
import Clock from 'lucide-react/dist/esm/icons/clock';
import XCircle from 'lucide-react/dist/esm/icons/x-circle';
import ListTodo from 'lucide-react/dist/esm/icons/list-todo';

interface ActionItemsPanelProps {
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

export const ActionItemsPanel = memo(function ActionItemsPanel({
	actionItems,
	participants,
	onCreateActionItem,
	onUpdateActionItem,
	onDeleteActionItem,
	workspaceId,
	canEdit,
}: ActionItemsPanelProps) {
	const [isExpanded, setIsExpanded] = useState(true);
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

	return (
		<div className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
			{/* Header */}
			<button
				onClick={() => setIsExpanded((prev) => !prev)}
				className="w-full flex items-center justify-between px-4 py-3 hover:bg-[var(--color-surface-hover)] transition-colors"
			>
				<div className="flex items-center gap-2">
					<ListTodo className="w-4 h-4 text-[var(--color-primary)]" />
					<span className="text-sm font-semibold text-[var(--color-text-primary)]">
						Action Items
					</span>
					{actionItems.length > 0 && (
						<span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)]">
							{openCount} open
						</span>
					)}
				</div>
				{isExpanded ? (
					<ChevronDown className="w-4 h-4 text-[var(--color-text-secondary)]" />
				) : (
					<ChevronUp className="w-4 h-4 text-[var(--color-text-secondary)]" />
				)}
			</button>

			{/* Content */}
			<AnimatePresence initial={false}>
				{isExpanded && (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="overflow-hidden"
					>
						<div className="px-4 pb-4 space-y-3">
							{/* Create form */}
							{canEdit && (
								<div className="flex gap-2">
									<div className="flex-1 flex gap-2">
										<input
											type="text"
											value={newContent}
											onChange={(e) => setNewContent(e.target.value)}
											onKeyDown={handleKeyDown}
											placeholder="Add an action item..."
											className="flex-1 px-3 py-2 text-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
										/>
										<select
											value={newAssigneeId}
											onChange={(e) => setNewAssigneeId(e.target.value)}
											className="px-2 py-2 text-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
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
											className="px-2 py-2 text-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
										/>
									</div>
									<button
										onClick={handleCreate}
										disabled={!newContent.trim()}
										className="px-3 py-2 text-sm font-medium text-white bg-[var(--color-primary)] rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
									>
										<Plus className="w-4 h-4" />
										Add
									</button>
								</div>
							)}

							{/* Action items list */}
							{actionItems.length === 0 ? (
								<p className="text-sm text-[var(--color-text-muted)] text-center py-4">
									No action items yet. Create one to track follow-ups.
								</p>
							) : (
								<div className="space-y-1.5 max-h-64 overflow-y-auto">
									{actionItems.map((item) => {
										const statusConfig =
											STATUS_CONFIG[item.status] ?? STATUS_CONFIG[ActionItemStatus.OPEN];
										const StatusIcon = statusConfig.icon;

										return (
											<motion.div
												key={item.id}
												layout
												initial={{ opacity: 0, y: -4 }}
												animate={{ opacity: 1, y: 0 }}
												exit={{ opacity: 0, y: -4 }}
												className={`flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] group ${
													item.status === ActionItemStatus.DONE ? 'opacity-60' : ''
												}`}
											>
												{/* Status toggle */}
												{canEdit ? (
													<button
														onClick={() => cycleStatus(item)}
														className={`flex-shrink-0 ${statusConfig.color} hover:opacity-70 transition-opacity`}
														title={`Status: ${statusConfig.label}. Click to change.`}
													>
														<StatusIcon className="w-4 h-4" />
													</button>
												) : (
													<StatusIcon className={`w-4 h-4 flex-shrink-0 ${statusConfig.color}`} />
												)}

												{/* Content */}
												<span
													className={`flex-1 text-sm text-[var(--color-text-primary)] ${
														item.status === ActionItemStatus.DONE ? 'line-through' : ''
													}`}
												>
													{item.content}
												</span>

												{/* Assignee */}
												{item.assigneeName && (
													<span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)] flex-shrink-0">
														{item.assigneeName}
													</span>
												)}

												{/* Due date */}
												{item.dueDate && (
													<span className="text-xs text-[var(--color-text-muted)] flex-shrink-0">
														{new Date(item.dueDate).toLocaleDateString()}
													</span>
												)}

												{/* Status badge */}
												<span
													className={`text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${statusConfig.bg} ${statusConfig.color}`}
												>
													{statusConfig.label}
												</span>

												{/* Delete */}
												{canEdit && (
													<button
														onClick={() => onDeleteActionItem(item.id)}
														className="flex-shrink-0 text-[var(--color-text-muted)] hover:text-[var(--color-danger)] opacity-0 group-hover:opacity-100 transition-opacity"
														title="Delete action item"
													>
														<Trash2 className="w-3.5 h-3.5" />
													</button>
												)}
											</motion.div>
										);
									})}
								</div>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
});
