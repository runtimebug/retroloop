'use client';

import { memo, useState, useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { motion } from 'framer-motion';

import type { ActionItem, PaginatedResponse } from '@retro/shared-types';
import { ActionItemStatus } from '@retro/shared-types';
import { apiClient } from '../../lib/api-client';

import CheckCircle2 from 'lucide-react/dist/esm/icons/check-circle-2';
import Circle from 'lucide-react/dist/esm/icons/circle';
import Clock from 'lucide-react/dist/esm/icons/clock';
import XCircle from 'lucide-react/dist/esm/icons/x-circle';
import ListTodo from 'lucide-react/dist/esm/icons/list-todo';

interface ActionItemsListProps {
	workspaceId: string;
	canEdit: boolean;
}

type TabKey = 'all' | ActionItemStatus;

const STATUS_TABS: readonly { key: TabKey; label: string }[] = [
	{ key: 'all', label: 'All' },
	{ key: ActionItemStatus.OPEN, label: 'Open' },
	{ key: ActionItemStatus.IN_PROGRESS, label: 'In Progress' },
	{ key: ActionItemStatus.DONE, label: 'Done' },
];

const STATUS_CONFIG: Record<
	string,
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

export const ActionItemsList = memo(function ActionItemsList({
	workspaceId,
	canEdit,
}: ActionItemsListProps) {
	const [activeTab, setActiveTab] = useState<TabKey>('all');

	const swrKey = workspaceId
		? ['action-items', workspaceId, activeTab === 'all' ? '' : activeTab]
		: null;

	const { data, mutate } = useSWR<PaginatedResponse<ActionItem>, Error>(
		swrKey,
		([, wsId, status]: [string, string, string]) =>
			apiClient.getActionItems({
				workspaceId: wsId,
				status: status || undefined,
				limit: 50,
			}) as Promise<PaginatedResponse<ActionItem>>,
		{
			revalidateOnFocus: false,
			dedupingInterval: 5000,
		},
	);

	const actionItems = useMemo(() => data?.data ?? [], [data]);

	const handleStatusChange = useCallback(
		async (item: ActionItem) => {
			const currentIndex = STATUS_CYCLE.indexOf(item.status);
			const nextStatus = STATUS_CYCLE[(currentIndex + 1) % STATUS_CYCLE.length];
			try {
				await apiClient.updateActionItem(item.id, { status: nextStatus });
				await mutate();
			} catch {
				// Silently fail - user will see stale state
			}
		},
		[mutate],
	);

	return (
		<div className="space-y-4">
			{/* Status filter tabs */}
			<div className="flex gap-1 p-1 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)] w-fit">
				{STATUS_TABS.map((tab) => (
					<button
						key={tab.key}
						onClick={() => setActiveTab(tab.key)}
						className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
							activeTab === tab.key
								? 'bg-[var(--color-primary)] text-white'
								: 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]'
						}`}
					>
						{tab.label}
					</button>
				))}
			</div>

			{/* Action items list */}
			{actionItems.length === 0 ? (
				<div className="text-center py-12 px-4 bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] border-dashed">
					<div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
						<ListTodo className="w-6 h-6 text-[var(--color-primary)]" />
					</div>
					<h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
						No action items
					</h3>
					<p className="mt-1 text-sm text-[var(--color-text-secondary)]">
						Action items created during retrospectives will appear here
					</p>
				</div>
			) : (
				<div className="space-y-2">
					{actionItems.map((item, index) => {
						const statusConfig = STATUS_CONFIG[item.status] ?? STATUS_CONFIG[ActionItemStatus.OPEN];
						const StatusIcon = statusConfig.icon;

						return (
							<motion.div
								key={item.id}
								initial={{ opacity: 0, y: 8 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: index * 0.03 }}
								className={`flex items-center gap-3 px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] group ${
									item.status === ActionItemStatus.DONE ? 'opacity-60' : ''
								}`}
							>
								{/* Status toggle */}
								{canEdit ? (
									<button
										onClick={() => void handleStatusChange(item)}
										className={`shrink-0 ${statusConfig.color} hover:opacity-70 transition-opacity`}
										title={`Status: ${statusConfig.label}. Click to change.`}
									>
										<StatusIcon className="w-5 h-5" />
									</button>
								) : (
									<StatusIcon className={`w-5 h-5 shrink-0 ${statusConfig.color}`} />
								)}

								{/* Content */}
								<div className="flex-1 min-w-0">
									<p
										className={`text-sm text-[var(--color-text-primary)] ${
											item.status === ActionItemStatus.DONE ? 'line-through' : ''
										}`}
									>
										{item.content}
									</p>
								</div>

								{/* Assignee */}
								{item.assigneeName && (
									<span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)] shrink-0">
										{item.assigneeName}
									</span>
								)}

								{/* Due date */}
								{item.dueDate && (
									<span className="text-xs text-[var(--color-text-muted)] shrink-0">
										{new Date(item.dueDate).toLocaleDateString()}
									</span>
								)}

								{/* Status badge */}
								<span
									className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${statusConfig.bg} ${statusConfig.color}`}
								>
									{statusConfig.label}
								</span>
							</motion.div>
						);
					})}
				</div>
			)}
		</div>
	);
});
