'use client';

import { memo, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

import { toast } from 'sonner';
import { cn } from '../../lib/utils/cn';
import type { Retrospective, BoardColumn } from '@retro/shared-types';
import { boardColumnsToTemplateColumns, type CustomTemplate } from '../../lib/custom-templates';
import { apiClient, type ServerCustomTemplate } from '../../lib/api-client';

import Settings from 'lucide-react/dist/esm/icons/settings';

import Users from 'lucide-react/dist/esm/icons/users';

import ThumbsUp from 'lucide-react/dist/esm/icons/thumbs-up';

import Globe from 'lucide-react/dist/esm/icons/globe';
import Timer from 'lucide-react/dist/esm/icons/timer';

import Save from 'lucide-react/dist/esm/icons/save';

import LayoutGrid from 'lucide-react/dist/esm/icons/layout-grid';

import Bookmark from 'lucide-react/dist/esm/icons/bookmark';

import X from 'lucide-react/dist/esm/icons/x';

export interface RetroSettings {
	maxCardsPerUser: number;
	maxVotesPerUser: number;
	maxVotesPerCard: number;
	isPublic: boolean;
	allowParticipantTimers: boolean;
	enableReactions: boolean;
	isBlindVoting: boolean;
	enableSearchFilter: boolean;
}

export interface RetroSettingsModalProps {
	retro: Retrospective;
	boardColumns?: BoardColumn[];
	isOpen: boolean;
	onClose: () => void;
	onSave: (settings: RetroSettings) => void;
	workspaceId: string;
}

interface SettingSectionProps {
	icon: React.ReactNode;
	title: string;
	description: string;
	bgClass: string;
	children: React.ReactNode;
	delay?: number;
}

const SettingSection = memo(function SettingSection({
	icon,
	title,
	description,
	bgClass,
	children,
	delay = 0,
}: SettingSectionProps) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.3, delay }}
			className={cn('p-5 rounded-xl border-2 transition-all duration-200', bgClass)}
		>
			<div className="flex items-start gap-4">
				<div className="shrink-0 w-10 h-10 rounded-lg bg-white/60 flex items-center justify-center">
					{icon}
				</div>
				<div className="flex-1 min-w-0">
					<h3 className="font-semibold text-sm">{title}</h3>
					<p className="text-xs opacity-70 mt-0.5">{description}</p>
					<div className="mt-4">{children}</div>
				</div>
			</div>
		</motion.div>
	);
});

interface SliderControlProps {
	value: number;
	min: number;
	max: number;
	onChange: (value: number) => void;
	label: string;
	suffix?: string;
}

const SliderControl = memo(function SliderControl({
	value,
	min,
	max,
	onChange,
	label,
	suffix = '',
}: SliderControlProps) {
	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between">
				<span className="text-sm font-medium">{label}</span>
				<motion.span
					key={value}
					initial={{ scale: 1.2, opacity: 0 }}
					animate={{ scale: 1, opacity: 1 }}
					className="text-lg font-bold tabular-nums"
				>
					{value === 0 ? 'Unlimited' : `${value}${suffix}`}
				</motion.span>
			</div>
			<div className="relative">
				<input
					type="range"
					min={min}
					max={max}
					value={value}
					onChange={(e) => onChange(parseInt(e.target.value))}
					className={cn(
						'w-full h-2 rounded-lg appearance-none cursor-pointer',
						'bg-black/10',
						'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
					)}
					style={{
						background: `linear-gradient(to right, currentColor 0%, currentColor ${((value - min) / (max - min)) * 100}%, rgba(0,0,0,0.1) ${((value - min) / (max - min)) * 100}%, rgba(0,0,0,0.1) 100%)`,
					}}
				/>
				<div className="flex justify-between mt-1 text-xs opacity-50">
					<span>{min === 0 ? 'Unlimited' : min}</span>
					<span>{max}</span>
				</div>
			</div>
		</div>
	);
});

interface ToggleControlProps {
	checked: boolean;
	onChange: (checked: boolean) => void;
	label: string;
	description: string;
}

const ToggleControl = memo(function ToggleControl({
	checked,
	onChange,
	label,
	description,
}: ToggleControlProps) {
	return (
		<div className="flex items-center justify-between">
			<div>
				<p className="font-medium text-sm">{label}</p>
				<p className="text-xs opacity-70">{description}</p>
			</div>
			<button
				type="button"
				onClick={() => onChange(!checked)}
				className={cn(
					'relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
					checked ? 'bg-green-500' : 'bg-gray-300',
				)}
			>
				<motion.div
					initial={false}
					animate={{ x: checked ? 20 : 2 }}
					transition={{ type: 'spring', stiffness: 500, damping: 30 }}
					className="h-5 w-5 rounded-full bg-white shadow-md"
				/>
			</button>
		</div>
	);
});

interface SaveTemplateModalProps {
	isOpen: boolean;
	onClose: () => void;
	boardColumns: BoardColumn[];
	workspaceId: string;
}

const SaveTemplateModal = memo(function SaveTemplateModal({
	isOpen,
	onClose,
	boardColumns,
	workspaceId,
}: SaveTemplateModalProps) {
	const [name, setName] = useState('');
	const [description, setDescription] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const [savedTemplates, setSavedTemplates] = useState<CustomTemplate[]>([]);

	// Load saved templates from server when modal opens
	useEffect(() => {
		if (isOpen) {
			void apiClient
				.getWorkspaceTemplates(workspaceId)
				.then((templates) => {
					setSavedTemplates(
						templates.map((t: ServerCustomTemplate) => ({
							id: t.id,
							name: t.name,
							description: t.description || '',
							icon: t.icon || '✨',
							columns: t.columns,
							createdAt: t.createdAt,
						})),
					);
				})
				.catch(() => {
					// Silently fail - empty list is fine
				});
		}
	}, [isOpen, workspaceId]);

	const handleSave = useCallback(async () => {
		if (!name.trim() || boardColumns.length === 0) return;

		setIsSaving(true);

		try {
			await apiClient.createWorkspaceTemplate(workspaceId, {
				name: name.trim(),
				description: description.trim() || `Custom template with ${boardColumns.length} columns`,
				icon: '✨',
				columns: boardColumnsToTemplateColumns(boardColumns),
			});

			// Reset and close
			setName('');
			setDescription('');
			onClose();
		} catch {
			toast.error('Failed to save template');
		} finally {
			setIsSaving(false);
		}
	}, [name, description, boardColumns, workspaceId, onClose]);

	const handleDelete = useCallback(
		async (templateId: string) => {
			try {
				await apiClient.deleteWorkspaceTemplate(workspaceId, templateId);
				setSavedTemplates((prev) => prev.filter((t) => t.id !== templateId));
			} catch {
				toast.error('Failed to delete template');
			}
		},
		[workspaceId],
	);

	const canSave = name.trim().length >= 2 && boardColumns.length > 0;

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Save as Template"
			description="Save the current board columns as a custom template for future retrospectives."
			size="md"
			footer={
				<div className="flex gap-3 w-full">
					<Button variant="secondary" onClick={onClose} className="ml-auto">
						Cancel
					</Button>
					<Button
						onClick={() => void handleSave()}
						disabled={!canSave || isSaving}
						loading={isSaving}
						leftIcon={<Bookmark className="w-4 h-4" />}
					>
						Save Template
					</Button>
				</div>
			}
		>
			<div className="space-y-6">
				{/* Template Name */}
				<Input
					label="Template Name"
					placeholder="e.g., My Team's Retrospective"
					value={name}
					onChange={(e) => setName(e.target.value)}
					autoFocus
					required
				/>

				{/* Description */}
				<div>
					<label className="block text-sm font-medium mb-2">
						Description <span className="text-(--color-text-secondary)">(optional)</span>
					</label>
					<textarea
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						placeholder="Describe what this template is for..."
						rows={3}
						className={cn(
							'w-full px-3 py-2 rounded-lg border bg-(--color-surface)',
							'border-(--color-border)',
							'focus:outline-none focus:ring-2 focus:ring-(--color-primary)',
							'resize-none',
						)}
					/>
				</div>

				{/* Preview of columns */}
				<div>
					<label className="block text-sm font-medium mb-2">Columns to Save</label>
					<div className="flex flex-wrap gap-2 p-3 rounded-lg bg-(--color-surface-hover) border border-(--color-border)">
						{boardColumns.map((col) => (
							<span
								key={col.id}
								className={cn(
									'px-2 py-1 rounded-md text-xs font-medium border',
									col.color === 'red' && 'bg-red-100 border-red-200 text-red-700',
									col.color === 'blue' && 'bg-blue-100 border-blue-200 text-blue-700',
									col.color === 'green' && 'bg-green-100 border-green-200 text-green-700',
									col.color === 'yellow' && 'bg-yellow-100 border-yellow-200 text-yellow-700',
									col.color === 'orange' && 'bg-orange-100 border-orange-200 text-orange-700',
									col.color === 'purple' && 'bg-purple-100 border-purple-200 text-purple-700',
								)}
							>
								{col.title}
							</span>
						))}
					</div>
				</div>

				{/* Saved Templates List */}
				{savedTemplates.length > 0 && (
					<div>
						<label className="block text-sm font-medium mb-2">
							Your Saved Templates ({savedTemplates.length})
						</label>
						<div className="space-y-2 max-h-40 overflow-y-auto">
							{savedTemplates.map((template) => (
								<div
									key={template.id}
									className="flex items-center justify-between p-2 rounded-lg bg-(--color-surface) border border-(--color-border)"
								>
									<div className="flex items-center gap-2 min-w-0">
										<span className="text-lg">{template.icon}</span>
										<div className="min-w-0">
											<p className="text-sm font-medium truncate">{template.name}</p>
											<p className="text-xs text-(--color-text-secondary)">
												{template.columns.length} columns
											</p>
										</div>
									</div>
									<button
										onClick={() => void handleDelete(template.id)}
										className="p-1.5 rounded-md hover:bg-red-100 text-(--color-text-secondary) hover:text-red-600 transition-colors"
										title="Delete template"
									>
										<X className="w-4 h-4" />
									</button>
								</div>
							))}
						</div>
					</div>
				)}
			</div>
		</Modal>
	);
});

export const RetroSettingsModal = memo(function RetroSettingsModal({
	retro,
	boardColumns = [],
	isOpen,
	onClose,
	onSave,
	workspaceId,
}: RetroSettingsModalProps) {
	const [maxCardsPerUser, setMaxCardsPerUser] = useState(retro.maxCardsPerUser);
	const [maxVotesPerUser, setMaxVotesPerUser] = useState(retro.maxVotesPerUser);
	const [maxVotesPerCard, setMaxVotesPerCard] = useState(retro.maxVotesPerCard);
	const [isPublic, setIsPublic] = useState<boolean>(retro.isPublic);
	const [allowParticipantTimers, setAllowParticipantTimers] = useState(
		retro.allowParticipantTimers,
	);
	const [enableReactions, setEnableReactions] = useState(retro.enableReactions);
	const [isBlindVoting, setIsBlindVoting] = useState(retro.isBlindVoting);
	const [enableSearchFilter, setEnableSearchFilter] = useState(retro.enableSearchFilter);
	const [isDirty, setIsDirty] = useState(false);
	const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);

	// Reset state when modal opens with new retro data
	useEffect(() => {
		if (isOpen) {
			setMaxCardsPerUser(retro.maxCardsPerUser);
			setMaxVotesPerUser(retro.maxVotesPerUser);
			setMaxVotesPerCard(retro.maxVotesPerCard);
			setIsPublic(retro.isPublic);
			setAllowParticipantTimers(retro.allowParticipantTimers);
			setEnableReactions(retro.enableReactions);
			setIsBlindVoting(retro.isBlindVoting);
			setEnableSearchFilter(retro.enableSearchFilter);
			setIsDirty(false);
		}
	}, [isOpen, retro]);

	// Track changes
	useEffect(() => {
		const hasChanges =
			maxCardsPerUser !== retro.maxCardsPerUser ||
			maxVotesPerUser !== retro.maxVotesPerUser ||
			maxVotesPerCard !== retro.maxVotesPerCard ||
			isPublic !== retro.isPublic ||
			allowParticipantTimers !== retro.allowParticipantTimers ||
			enableReactions !== retro.enableReactions ||
			isBlindVoting !== retro.isBlindVoting ||
			enableSearchFilter !== retro.enableSearchFilter;
		setIsDirty(hasChanges);
	}, [
		maxCardsPerUser,
		maxVotesPerUser,
		maxVotesPerCard,
		isPublic,
		allowParticipantTimers,
		enableReactions,
		isBlindVoting,
		enableSearchFilter,
		retro,
	]);

	const handleSave = () => {
		onSave({
			maxCardsPerUser,
			maxVotesPerUser,
			maxVotesPerCard,
			isPublic,
			allowParticipantTimers,
			enableReactions,
			isBlindVoting,
			enableSearchFilter,
		});
	};

	const handleClose = () => {
		onClose();
	};

	return (
		<>
			<Modal
				isOpen={isOpen}
				onClose={handleClose}
				title="Retrospective Settings"
				description="Configure the rules and options for this retrospective session."
				size="xl"
				footer={
					<div className="flex gap-3 w-full">
						<Button variant="secondary" onClick={handleClose} className="ml-auto">
							Cancel
						</Button>
						<Button
							onClick={handleSave}
							disabled={!isDirty}
							leftIcon={<Save className="w-4 h-4" />}
						>
							Save Changes
						</Button>
					</div>
				}
			>
				<AnimatePresence mode="wait">
					<motion.div
						key="settings-content"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="space-y-4"
					>
						{/* Card Limits Section */}
						<SettingSection
							icon={<LayoutGrid className="w-5 h-5" />}
							title="Card Limits"
							description="Control how many cards each participant can create"
							bgClass="card-blue"
							delay={0}
						>
							<SliderControl
								label="Maximum cards per user"
								value={maxCardsPerUser}
								min={0}
								max={20}
								onChange={setMaxCardsPerUser}
							/>
						</SettingSection>

						{/* Vote Limits Section */}
						<SettingSection
							icon={<Users className="w-5 h-5" />}
							title="Vote Limits"
							description="Set how many votes each user can cast"
							bgClass="card-green"
							delay={0.1}
						>
							<SliderControl
								label="Maximum votes per user"
								value={maxVotesPerUser}
								min={0}
								max={20}
								onChange={setMaxVotesPerUser}
							/>
						</SettingSection>

						{/* Per-Card Vote Limits */}
						<SettingSection
							icon={<ThumbsUp className="w-5 h-5" />}
							title="Per-Card Votes"
							description="Limit how many votes a single card can receive from one user"
							bgClass="card-purple"
							delay={0.2}
						>
							<SliderControl
								label="Max votes per card per user"
								value={maxVotesPerCard}
								min={1}
								max={10}
								onChange={setMaxVotesPerCard}
							/>
						</SettingSection>

						{/* Public Access Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: 0.3 }}
							className="p-5 rounded-xl border-2 border-(--color-border) bg-(--color-surface)"
						>
							<div className="flex items-start gap-4">
								<div className="shrink-0 w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
									<Globe className="w-5 h-5 text-green-600" />
								</div>
								<div className="flex-1 min-w-0">
									<ToggleControl
										checked={isPublic}
										onChange={setIsPublic}
										label="Public Access"
										description="Anyone with the link can view and participate without signing in"
									/>
								</div>
							</div>
						</motion.div>

						{/* Timer Permissions Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: 0.325 }}
							className="p-5 rounded-xl border-2 border-(--color-border) bg-(--color-surface)"
						>
							<div className="flex items-start gap-4">
								<div className="shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
									<Timer className="w-5 h-5 text-blue-600" />
								</div>
								<div className="flex-1 min-w-0">
									<ToggleControl
										checked={allowParticipantTimers}
										onChange={setAllowParticipantTimers}
										label="Participant Timers"
										description="Allow all participants (not just facilitators) to start and stop timers"
									/>
								</div>
							</div>
						</motion.div>

						{/* Reactions Section - Replaces Voting */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: 0.375 }}
							className="p-5 rounded-xl border-2 border-(--color-border) bg-(--color-surface)"
						>
							<div className="flex items-start gap-4">
								<div className="shrink-0 w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
									<span className="text-xl">😊</span>
								</div>
								<div className="flex-1 min-w-0">
									<ToggleControl
										checked={enableReactions}
										onChange={setEnableReactions}
										label="Use Reactions Instead of Voting"
										description="Replace voting with emoji reactions (👍 ❤️ 🎉 etc.). When enabled, voting buttons are hidden and reactions are shown instead."
									/>
								</div>
							</div>
						</motion.div>

						{/* Blind Voting Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: 0.387 }}
							className="p-5 rounded-xl border-2 border-(--color-border) bg-(--color-surface)"
						>
							<div className="flex items-start gap-4">
								<div className="shrink-0 w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
									<span className="text-xl">🙈</span>
								</div>
								<div className="flex-1 min-w-0">
									<ToggleControl
										checked={isBlindVoting}
										onChange={setIsBlindVoting}
										label="Blind Voting"
										description="Hide vote counts to prevent bias. Facilitators can always see the actual vote counts."
									/>
								</div>
							</div>
						</motion.div>

						{/* Card Search Filter Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, delay: 0.394 }}
							className="p-5 rounded-xl border-2 border-(--color-border) bg-(--color-surface)"
						>
							<div className="flex items-start gap-4">
								<div className="shrink-0 w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
									<span className="text-xl">🔍</span>
								</div>
								<div className="flex-1 min-w-0">
									<ToggleControl
										checked={enableSearchFilter}
										onChange={setEnableSearchFilter}
										label="Card Search & Filter"
										description="Enable search and filter functionality for cards. Allows participants to search by content, filter by author, column, and vote count."
									/>
								</div>
							</div>
						</motion.div>

						{/* Save as Template Section */}
						{boardColumns.length > 0 && (
							<motion.div
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.3, delay: 0.4 }}
								className="p-5 rounded-xl border-2 border-(--color-border) bg-(--color-surface)"
							>
								<div className="flex items-start gap-4">
									<div className="shrink-0 w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
										<Bookmark className="w-5 h-5 text-purple-600" />
									</div>
									<div className="flex-1 min-w-0">
										<div className="flex items-center justify-between">
											<div>
												<p className="font-medium text-sm">Save as Template</p>
												<p className="text-xs opacity-70">
													Save current board columns ({boardColumns.length}) for reuse
												</p>
											</div>
											<Button
												variant="secondary"
												onClick={() => setShowSaveTemplateModal(true)}
												size="sm"
												leftIcon={<Bookmark className="w-4 h-4" />}
											>
												Save
											</Button>
										</div>
									</div>
								</div>
							</motion.div>
						)}

						{/* Summary Info */}
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							transition={{ duration: 0.3, delay: 0.45 }}
							className="mt-6 p-4 rounded-lg bg-(--color-surface-hover) border border-(--color-border)"
						>
							<div className="flex items-center gap-2 text-sm text-(--color-text-secondary)">
								<Settings className="w-4 h-4" />
								<span>{isDirty ? 'You have unsaved changes' : 'All settings are up to date'}</span>
							</div>
						</motion.div>
					</motion.div>
				</AnimatePresence>
			</Modal>

			<SaveTemplateModal
				isOpen={showSaveTemplateModal}
				onClose={() => setShowSaveTemplateModal(false)}
				boardColumns={boardColumns}
				workspaceId={workspaceId}
			/>
		</>
	);
});
