'use client';

import { useState, useCallback, memo, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Card, ReactionSummary } from '@retro/shared-types';
import { RetroCard } from './retro-card';
import { columnVariants, listVariants } from '../lib/animations';
import type { UserColor } from '../lib/user-colors';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';
import { Modal } from './ui/modal';
import { Input } from './ui/input';
import { Button } from './ui/button';

import Smile from 'lucide-react/dist/esm/icons/smile';
import AlertCircle from 'lucide-react/dist/esm/icons/alert-circle';
import Lightbulb from 'lucide-react/dist/esm/icons/lightbulb';
import MoreHorizontal from 'lucide-react/dist/esm/icons/more-horizontal';
import Upload from 'lucide-react/dist/esm/icons/upload';
import Minus from 'lucide-react/dist/esm/icons/minus';
import RectangleHorizontal from 'lucide-react/dist/esm/icons/rectangle-horizontal';
import RectangleVertical from 'lucide-react/dist/esm/icons/rectangle-vertical';
import Pencil from 'lucide-react/dist/esm/icons/pencil';
import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import Layers from 'lucide-react/dist/esm/icons/layers';
import X from 'lucide-react/dist/esm/icons/x';
import Zap from 'lucide-react/dist/esm/icons/zap';
import Target from 'lucide-react/dist/esm/icons/target';
import Heart from 'lucide-react/dist/esm/icons/heart';
import Star from 'lucide-react/dist/esm/icons/star';
import Flag from 'lucide-react/dist/esm/icons/flag';
import Anchor from 'lucide-react/dist/esm/icons/anchor';
import Wind from 'lucide-react/dist/esm/icons/wind';
import GripVertical from 'lucide-react/dist/esm/icons/grip-vertical';
import type { ColumnIcon } from '@retro/shared-types';
import { PlantGrowing, MagnifyingGlass, PaperAirplane } from './brand/illustrations';

// Quick add card component for private section
interface PrivateQuickAddCardProps {
	columnId: string;
	onCreateCard: (content: string, columnId: string) => void;
	userColor?: UserColor;
}

function PrivateQuickAddCard({ columnId, onCreateCard, userColor }: PrivateQuickAddCardProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [content, setContent] = useState('');
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	useEffect(() => {
		if (isEditing && textareaRef.current) {
			textareaRef.current.focus();
		}
	}, [isEditing]);

	const handleSubmit = useCallback(() => {
		if (content.trim()) {
			onCreateCard(content.trim(), columnId);
			setContent('');
		}
		setIsEditing(false);
	}, [content, columnId, onCreateCard]);

	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			if (e.key === 'Enter' && !e.shiftKey) {
				e.preventDefault();
				handleSubmit();
			} else if (e.key === 'Escape') {
				setIsEditing(false);
				setContent('');
			}
		},
		[handleSubmit],
	);

	const handleBlur = useCallback(() => {
		if (content.trim()) {
			handleSubmit();
		} else {
			setIsEditing(false);
			setContent('');
		}
	}, [content, handleSubmit]);

	if (isEditing) {
		return (
			<div
				className="p-3 rounded-[var(--radius-md)] shadow-sm border"
				style={{
					backgroundColor: userColor?.bg || 'var(--card-lemon-bg)',
					borderColor: userColor?.border || 'var(--card-lemon-border)',
				}}
			>
				<textarea
					ref={textareaRef}
					value={content}
					onChange={(e) => setContent(e.target.value)}
					onKeyDown={handleKeyDown}
					onBlur={handleBlur}
					placeholder="Type here..."
					className="w-full bg-transparent resize-none text-sm min-h-[60px]"
					style={{
						color: 'var(--color-text-primary)',
						outline: 'none',
					}}
					rows={2}
				/>
			</div>
		);
	}

	return (
		<div
			className="p-3 rounded-[var(--radius-md)] border-2 border-dashed cursor-text transition-colors"
			style={{
				borderColor: 'var(--color-divider)',
				backgroundColor: 'transparent',
			}}
			onMouseEnter={(e) => {
				e.currentTarget.style.borderColor = 'var(--color-text-tertiary)';
				e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.02)';
			}}
			onMouseLeave={(e) => {
				e.currentTarget.style.borderColor = 'var(--color-divider)';
				e.currentTarget.style.backgroundColor = 'transparent';
			}}
			onClick={() => setIsEditing(true)}
		>
			<span style={{ color: 'var(--color-text-muted)' }}>Type here… Press enter to save</span>
		</div>
	);
}

// Private section sizes
// Small = collapsed (0 height, hidden)
// Medium = show ~2.5 cards (~180px) - overlays published cards
// Large = show ~4.5 cards (~360px) - overlays published cards
const SECTION_SIZES = {
	small: { height: 0, name: 'small' },
	medium: { height: 180, name: 'medium' },
	large: { height: 360, name: 'large' },
} as const;

type SectionSize = keyof typeof SECTION_SIZES;

interface RetroColumnProps {
	id: string;
	title: string;
	description?: string;
	color: string;
	icon: ColumnIcon;
	cards: Card[];
	draftCards: Card[];
	onCreateCard: (content: string, columnId: string) => void;
	onUpdateCard: (cardId: string, content: string) => void;
	onDeleteCard: (cardId: string) => void;
	onMoveCard?: (cardId: string, targetColumnId: string) => void;
	onGroupCards?: (draggedCardId: string, targetCardId: string) => void;
	onUngroupCard?: (cardId: string) => void;
	onPublishCard?: (cardId: string, columnId: string) => void;
	onPublishAll?: (cardIds: string[], columnId: string) => void;
	onVote?: (cardId: string) => void;
	onAddReaction?: (cardId: string, emoji: string) => void;
	onRemoveReaction?: (cardId: string, emoji: string) => void;
	onUpdateColumn?: (
		columnId: string,
		title: string,
		description?: string,
		color?: string,
		icon?: ColumnIcon,
	) => void;
	onDeleteColumn?: (columnId: string) => void;
	showDragHandle?: boolean;
	onDragHandleMouseDown?: (e: React.MouseEvent) => void;
	onDragHandleTouchStart?: (e: React.TouchEvent) => void;
	votes?: Record<string, number>;
	userVotes?: string[];
	canWrite?: boolean;
	canVote?: boolean;
	canReact?: boolean;
	shouldHideVotes?: boolean;
	isFacilitator?: boolean;
	userColor?: UserColor;
	groupsMap?: Map<string, Card[]>;
	authorNamesMap?: Map<string, string>;
	userColorMap?: Map<string, UserColor>;
	reactions?: ReactionSummary[];
	userReactions?: Record<string, string[]>;
	/**
	 * When a column is being dragged, layout animations should be disabled
	 * to prevent the "snap back" glitch during reordering.
	 */
	draggingColumnId?: string | null;
}

// Icon mapping from ColumnIcon type to Lucide components
const ICON_MAP: Record<ColumnIcon, typeof Smile> = {
	smile: Smile,
	'alert-circle': AlertCircle,
	lightbulb: Lightbulb,
	zap: Zap,
	target: Target,
	heart: Heart,
	star: Star,
	flag: Flag,
	anchor: Anchor,
	wind: Wind,
};

// Helper to convert hex color to rgba with opacity for header tint
function hexToRgba(hex: string, alpha: number): string {
	const cleanHex = hex.replace('#', '');
	const r = parseInt(cleanHex.substring(0, 2), 16);
	const g = parseInt(cleanHex.substring(2, 4), 16);
	const b = parseInt(cleanHex.substring(4, 6), 16);
	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const RetroColumn = memo(function RetroColumn({
	id,
	title,
	description = '',
	color = '#3b82f6',
	icon = 'lightbulb',
	cards,
	draftCards,
	onCreateCard,
	onUpdateCard,
	onDeleteCard,
	onMoveCard,
	onGroupCards,
	onUngroupCard,
	onPublishCard,
	onPublishAll,
	onVote,
	onAddReaction,
	onRemoveReaction,
	onUpdateColumn,
	onDeleteColumn,
	showDragHandle = false,
	onDragHandleMouseDown,
	onDragHandleTouchStart,
	votes = {},
	userVotes = [],
	canWrite = true,
	canVote = false,
	canReact = false,
	shouldHideVotes = false,
	isFacilitator = false,
	userColor,
	groupsMap = new Map(),
	authorNamesMap = new Map(),
	userColorMap = new Map(),
	reactions = [],
	userReactions = {},
	draggingColumnId,
}: RetroColumnProps) {
	const [isDragOver, setIsDragOver] = useState(false);
	const [isPrivateDragOver, setIsPrivateDragOver] = useState(false);
	const [privateSectionSize, setPrivateSectionSize] = useState<SectionSize>('medium');
	const [isEditModalOpen, setIsEditModalOpen] = useState(false);
	const [editTitle, setEditTitle] = useState(title);
	const [editDescription, setEditDescription] = useState(description);
	const [editColor, setEditColor] = useState(color);
	const [editIcon, setEditIcon] = useState<ColumnIcon>(icon);
	const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

	// Sync edit state when props change (from websocket updates)
	useEffect(() => {
		setEditTitle(title);
		setEditDescription(description);
		setEditColor(color);
		setEditIcon(icon);
	}, [title, description, color, icon]);

	const handleEditSubmit = useCallback(() => {
		const titleChanged = editTitle.trim() !== title;
		const descriptionChanged = editDescription.trim() !== description;
		const colorChanged = editColor !== color;
		const iconChanged = editIcon !== icon;
		if ((titleChanged || descriptionChanged || colorChanged || iconChanged) && onUpdateColumn) {
			onUpdateColumn(
				id,
				editTitle.trim(),
				editDescription.trim() || undefined,
				editColor,
				editIcon,
			);
		}
		setIsEditModalOpen(false);
	}, [
		editTitle,
		editDescription,
		editColor,
		editIcon,
		id,
		onUpdateColumn,
		title,
		description,
		color,
		icon,
	]);

	const handleDelete = useCallback(() => {
		if (onDeleteColumn) {
			onDeleteColumn(id);
		}
	}, [id, onDeleteColumn]);

	// Get group info for a card
	const getGroupInfo = useCallback(
		(cardId: string) => {
			for (const [groupId, groupCards] of groupsMap.entries()) {
				if (groupId === cardId || groupCards.some((c) => c.id === cardId)) {
					return {
						isGrouped: true,
						size: groupCards.length,
						groupId,
					};
				}
			}
			return { isGrouped: false, size: 1, groupId: null };
		},
		[groupsMap],
	);

	// Get cards in a specific group
	const getGroupCards = useCallback(
		(groupId: string) => {
			return groupsMap.get(groupId) || [];
		},
		[groupsMap],
	);

	// Handle expanding a group
	const handleExpandGroup = useCallback(
		(cardId: string) => {
			const groupInfo = getGroupInfo(cardId);
			if (groupInfo.groupId) {
				setExpandedGroupId(groupInfo.groupId);
			}
		},
		[getGroupInfo],
	);

	// Handle ungroup all cards in the expanded group
	const handleUngroupAll = useCallback(() => {
		if (expandedGroupId && onUngroupCard) {
			const groupCards = getGroupCards(expandedGroupId);
			groupCards.forEach((card) => {
				onUngroupCard(card.id);
			});
			setExpandedGroupId(null);
		}
	}, [expandedGroupId, getGroupCards, onUngroupCard]);

	// Generate header tint from actual color prop (with 30% opacity)
	const headerTint = useMemo(() => hexToRgba(color, 0.3), [color]);

	// Get cards that are not in any group (representative cards for groups)
	const displayCards = useMemo(() => {
		const groupedCardIds = new Set<string>();
		groupsMap.forEach((groupCards) => {
			groupCards.forEach((c) => groupedCardIds.add(c.id));
		});
		return cards.filter((c) => !groupedCardIds.has(c.id) || c.groupId === c.id);
	}, [cards, groupsMap]);
	const Icon = ICON_MAP[icon];

	// Filter votes for blind voting - facilitators can see, others see hidden counts
	const displayVotes = useMemo(() => {
		if (!shouldHideVotes || isFacilitator) {
			return votes;
		}
		// Hide vote counts - return zeros for all cards
		const hiddenVotes: Record<string, number> = {};
		cards.forEach((card) => {
			hiddenVotes[card.id] = 0;
		});
		return hiddenVotes;
	}, [votes, shouldHideVotes, isFacilitator, cards]);

	const totalVotes = useMemo(() => {
		return cards.reduce((sum, card) => sum + (displayVotes[card.id] || 0), 0);
	}, [cards, displayVotes]);

	const handleDragOver = useCallback((e: React.DragEvent, isPrivate = false) => {
		e.preventDefault();
		e.dataTransfer.dropEffect = 'move';
		if (isPrivate) {
			setIsPrivateDragOver(true);
		} else {
			setIsDragOver(true);
		}
	}, []);

	const handleDragLeave = useCallback((isPrivate = false) => {
		if (isPrivate) {
			setIsPrivateDragOver(false);
		} else {
			setIsDragOver(false);
		}
	}, []);

	const handleDrop = useCallback(
		(e: React.DragEvent, targetIsPrivate = false) => {
			e.preventDefault();
			const cardId = e.dataTransfer.getData('cardId');
			const isDraft = e.dataTransfer.getData('isDraft') === 'true';

			if (targetIsPrivate) {
				setIsPrivateDragOver(false);
				// Dropping into private section - unpublish if needed
				// This would need backend support
			} else {
				setIsDragOver(false);
				if (cardId && onMoveCard) {
					if (isDraft && onPublishCard) {
						// Publishing from private section
						onPublishCard(cardId, id);
					} else {
						onMoveCard(cardId, id);
					}
				}
			}
		},
		[id, title, onMoveCard, onPublishCard],
	);

	const handlePublishAll = useCallback(() => {
		if (draftCards.length === 0) return;

		const draftIds = draftCards.map((c) => c.id);
		if (onPublishAll) {
			onPublishAll(draftIds, id);
		}
	}, [draftCards, id, onPublishAll]);

	const setSize = useCallback((size: SectionSize) => {
		setPrivateSectionSize(size);
	}, []);

	const getEmptyState = () => {
		const lower = title.toLowerCase();
		if (
			lower.includes('well') ||
			lower.includes('glad') ||
			lower.includes('liked') ||
			lower.includes('continue')
		) {
			return {
				title: `Share your ${title}`,
				subtitle: 'What went well?',
				illustration: <PlantGrowing className="w-16 h-16 mb-4" />,
			};
		}
		if (
			lower.includes('improve') ||
			lower.includes('mad') ||
			lower.includes('sad') ||
			lower.includes('lacked') ||
			lower.includes('stop')
		) {
			return {
				title: `Share your ${title}`,
				subtitle: 'What needs attention?',
				illustration: <MagnifyingGlass className="w-16 h-16 mb-4" />,
			};
		}
		if (lower.includes('action') || lower.includes('item')) {
			return {
				title: `Share your ${title}`,
				subtitle: 'What should we commit to?',
				illustration: <PaperAirplane className="w-16 h-16 mb-4" />,
			};
		}
		if (lower.includes('learned') || lower.includes('learn')) {
			return {
				title: `Share your ${title}`,
				subtitle: 'What did you discover?',
				illustration: undefined,
			};
		}
		if (lower.includes('longed') || lower.includes('wish')) {
			return {
				title: `Share your ${title}`,
				subtitle: 'What are you hoping for?',
				illustration: undefined,
			};
		}
		if (lower.includes('start')) {
			return {
				title: `Share your ${title}`,
				subtitle: 'What should we begin doing?',
				illustration: undefined,
			};
		}
		return {
			title: `Share your ${title}`,
			subtitle: 'Add your thoughts here',
			illustration: undefined,
		};
	};

	const emptyState = getEmptyState();
	const hasDrafts = draftCards.length > 0;
	const sectionHeight = SECTION_SIZES[privateSectionSize].height;

	// Disable layout animation when any column is being dragged to prevent
	// the "snap back" glitch during column reordering (AGENTS.md 6.7)
	const isAnyColumnDragging = draggingColumnId != null;

	return (
		<motion.div
			layout={!isAnyColumnDragging}
			variants={columnVariants}
			initial="hidden"
			animate="visible"
			className={`flex flex-col rounded-[var(--radius-lg)] overflow-hidden transition-all duration-200 h-full ${
				isDragOver ? 'drag-over' : ''
			}`}
			style={{
				backgroundColor: 'var(--color-surface)',
				border: `1px solid ${isDragOver ? 'var(--color-primary)' : 'var(--color-border)'}`,
				boxShadow: isDragOver
					? '0 0 0 3px var(--color-primary-light), var(--shadow-lg)'
					: 'var(--shadow-sm)',
			}}
			role="region"
			aria-label={`${title} column`}
		>
			{/* Column Header with tinted background */}
			<div
				className="p-5 border-b flex items-center justify-between"
				style={{
					borderColor: 'var(--color-divider)',
					backgroundColor: headerTint,
				}}
			>
				<div className="flex items-center gap-3">
					<div
						className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)]"
						style={{ backgroundColor: `${color}33` }} // 20% opacity hex
					>
						<Icon className="w-5 h-5" style={{ color }} strokeWidth={2} />
					</div>
					<div>
						<h3 className="font-bold text-base" style={{ color: 'var(--color-text-primary)' }}>
							{title}
						</h3>
						{description && (
							<p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
								{description}
							</p>
						)}
						<span className="text-sm" style={{ color: 'var(--color-text-tertiary)' }}>
							{cards.length} {cards.length === 1 ? 'card' : 'cards'}
							{shouldHideVotes && !isFacilitator ? (
								<span className="ml-2" style={{ color: 'var(--color-text-muted)' }}>
									• votes hidden
								</span>
							) : (
								totalVotes > 0 && (
									<span className="ml-2" style={{ color }}>
										• {totalVotes} votes
									</span>
								)
							)}
						</span>
					</div>
				</div>
				<div className="flex items-center gap-1">
					{showDragHandle && (
						<div
							className="p-2 rounded-[var(--radius-md)] transition-colors hover:bg-[var(--color-surface-hover)] cursor-grab active:cursor-grabbing"
							style={{ color: 'var(--color-text-muted)', touchAction: 'none' }}
							title="Drag to reorder"
							onMouseDown={onDragHandleMouseDown}
							onTouchStart={onDragHandleTouchStart}
						>
							<GripVertical className="w-5 h-5" />
						</div>
					)}
					<DropdownMenu
						trigger={
							<button
								className="p-2 rounded-[var(--radius-md)] transition-colors hover:bg-[var(--color-surface-hover)]"
								style={{ color: 'var(--color-text-muted)' }}
								aria-label="Column options"
							>
								<MoreHorizontal className="w-5 h-5" />
							</button>
						}
					>
						<DropdownMenuItem onClick={() => setIsEditModalOpen(true)}>
							<Pencil className="w-4 h-4 inline mr-2" />
							Edit column
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={handleDelete} destructive>
							<Trash2 className="w-4 h-4 inline mr-2" />
							Delete column
						</DropdownMenuItem>
					</DropdownMenu>
				</div>

				{/* Edit Column Modal */}
				<Modal
					isOpen={isEditModalOpen}
					onClose={() => setIsEditModalOpen(false)}
					title="Edit Column"
					footer={
						<div className="flex gap-3 justify-end">
							<Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>
								Cancel
							</Button>
							<Button onClick={handleEditSubmit}>Save</Button>
						</div>
					}
				>
					<div className="space-y-4">
						<Input
							label="Column Title"
							value={editTitle}
							onChange={(e) => setEditTitle(e.target.value)}
							placeholder="Enter column title"
							autoFocus
						/>
						<div>
							<label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">
								Description (optional)
							</label>
							<textarea
								value={editDescription}
								onChange={(e) => setEditDescription(e.target.value)}
								placeholder="Add a description for this column..."
								className="w-full px-3 py-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
								rows={3}
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
								Column Color
							</label>
							<div className="flex gap-2 flex-wrap">
								{[
									{ color: '#22c55e', name: 'Green' },
									{ color: '#ef4444', name: 'Red' },
									{ color: '#3b82f6', name: 'Blue' },
									{ color: '#f97316', name: 'Orange' },
									{ color: '#a855f7', name: 'Purple' },
									{ color: '#eab308', name: 'Yellow' },
									{ color: '#ec4899', name: 'Pink' },
									{ color: '#14b8a6', name: 'Teal' },
								].map(({ color: c, name }) => (
									<button
										key={c}
										type="button"
										onClick={() => setEditColor(c)}
										className={`w-8 h-8 rounded-full border-2 transition-all ${
											editColor === c
												? 'border-[var(--color-primary)] scale-110'
												: 'border-transparent hover:scale-105'
										}`}
										style={{ backgroundColor: c }}
										title={name}
									/>
								))}
							</div>
						</div>
						<div>
							<label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
								Column Icon
							</label>
							<div className="flex gap-2 flex-wrap">
								{(Object.keys(ICON_MAP) as ColumnIcon[]).map((iconKey) => {
									const IconComponent = ICON_MAP[iconKey];
									return (
										<button
											key={iconKey}
											type="button"
											onClick={() => setEditIcon(iconKey)}
											className={`w-10 h-10 rounded-lg border-2 transition-all flex items-center justify-center ${
												editIcon === iconKey
													? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]'
													: 'border-[var(--color-border)] hover:border-[var(--color-text-secondary)]'
											}`}
											title={iconKey}
										>
											<IconComponent className="w-5 h-5" style={{ color: editColor }} />
										</button>
									);
								})}
							</div>
						</div>
					</div>
				</Modal>
			</div>

			{/* Main Content Area - Published Cards + Private Section */}
			<div className="flex-1 relative overflow-hidden min-h-0">
				{/* Published Cards Area - Drop zone - Takes full height, scrolls behind private section */}
				<div
					className="absolute inset-0 p-4 overflow-y-auto transition-colors"
					style={{
						backgroundColor: isDragOver ? 'var(--color-primary-light)' : 'transparent',
					}}
					onDragOver={(e) => handleDragOver(e, false)}
					onDragLeave={() => handleDragLeave(false)}
					onDrop={(e) => handleDrop(e, false)}
				>
					{cards.length === 0 ? (
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							className="flex flex-col items-center justify-start h-full text-center px-6 pt-8"
						>
							<div
								className="w-16 h-16 rounded-[var(--radius-lg)] flex items-center justify-center mb-4"
								style={{ backgroundColor: hexToRgba(color, 0.15) }}
							>
								<Icon className="w-8 h-8" style={{ color }} strokeWidth={1.5} />
							</div>
							<h4
								className="font-semibold text-base mb-1"
								style={{ color: 'var(--color-text-primary)' }}
							>
								{emptyState.title}
							</h4>
							<p className="text-sm" style={{ color: 'var(--color-text-tertiary)' }}>
								{emptyState.subtitle}
							</p>
						</motion.div>
					) : (
						<motion.div
							variants={listVariants}
							initial="hidden"
							animate="visible"
							className="grid grid-cols-3 gap-3 auto-rows-fr"
						>
							<AnimatePresence mode="popLayout">
								{displayCards.map((card) => {
									const groupInfo = getGroupInfo(card.id);
									const cardColor = userColorMap.get(card.authorId) || userColor;
									return (
										<RetroCard
											key={card.id}
											card={card}
											onUpdate={onUpdateCard}
											onDelete={onDeleteCard}
											onVote={onVote}
											onGroup={onGroupCards}
											onUngroup={onUngroupCard}
											onExpandGroup={handleExpandGroup}
											onAddReaction={onAddReaction}
											onRemoveReaction={onRemoveReaction}
											votes={votes[card.id] || 0}
											hasVoted={userVotes.includes(card.id)}
											canVote={canVote}
											isEditable={canWrite}
											userColor={cardColor}
											isGrouped={groupInfo.isGrouped}
											groupSize={groupInfo.size}
											showUngroup={true}
											authorName={authorNamesMap.get(card.authorId)}
											reactions={reactions}
											userReactions={userReactions[card.id] || []}
											canReact={canReact}
											draggingColumnId={draggingColumnId}
										/>
									);
								})}
							</AnimatePresence>
						</motion.div>
					)}
				</div>

				{/* Private Section - Per column - Positioned absolutely to overlay */}
				{canWrite && (
					<div
						className="absolute bottom-0 left-0 right-0 border-t-4 transition-all duration-300 z-30 shadow-lg"
						style={{
							borderColor: 'var(--color-accent)',
							backgroundColor: isPrivateDragOver
								? 'var(--color-accent-light)'
								: 'var(--color-surface)',
							backdropFilter: 'blur(8px)',
						}}
						onDragOver={(e) => handleDragOver(e, true)}
						onDragLeave={() => handleDragLeave(true)}
						onDrop={(e) => handleDrop(e, true)}
					>
						{/* Private Section Header */}
						<div
							className="px-4 py-2 border-b flex items-center justify-between"
							style={{ borderColor: 'var(--color-divider)' }}
						>
							<div className="flex items-center gap-3">
								<span
									className="font-semibold text-sm"
									style={{ color: 'var(--color-text-primary)' }}
								>
									Your private drafts
								</span>
								{hasDrafts && (
									<span
										className="text-xs px-2 py-0.5 rounded-full"
										style={{
											backgroundColor: 'var(--color-accent-light)',
											color: 'var(--color-accent)',
										}}
									>
										{draftCards.length}
									</span>
								)}
							</div>

							<div className="flex items-center gap-2">
								{/* Size selector - 3 icons */}
								<div
									className="flex items-center gap-1 p-1 rounded-[var(--radius-md)]"
									style={{ backgroundColor: 'var(--color-divider)' }}
								>
									<motion.button
										whileHover={{ y: -1 }}
										whileTap={{ scale: 0.95 }}
										onClick={(e) => {
											e.stopPropagation();
											setSize('small');
										}}
										className={`p-1 rounded transition-colors ${
											privateSectionSize === 'small'
												? 'shadow-sm'
												: 'hover:text-[var(--color-text-secondary)]'
										}`}
										style={{
											backgroundColor:
												privateSectionSize === 'small' ? 'var(--color-surface)' : 'transparent',
											color:
												privateSectionSize === 'small'
													? 'var(--color-text-primary)'
													: 'var(--color-text-muted)',
										}}
										title="Minimize section"
									>
										<Minus className="w-3.5 h-3.5" />
									</motion.button>
									<motion.button
										whileHover={{ y: -1 }}
										whileTap={{ scale: 0.95 }}
										onClick={(e) => {
											e.stopPropagation();
											setSize('medium');
										}}
										className={`p-1 rounded transition-colors ${
											privateSectionSize === 'medium'
												? 'shadow-sm'
												: 'hover:text-[var(--color-text-secondary)]'
										}`}
										style={{
											backgroundColor:
												privateSectionSize === 'medium' ? 'var(--color-surface)' : 'transparent',
											color:
												privateSectionSize === 'medium'
													? 'var(--color-text-primary)'
													: 'var(--color-text-muted)',
										}}
										title="Collapse section"
									>
										<RectangleHorizontal className="w-3.5 h-3.5" />
									</motion.button>
									<motion.button
										whileHover={{ y: -1 }}
										whileTap={{ scale: 0.95 }}
										onClick={(e) => {
											e.stopPropagation();
											setSize('large');
										}}
										className={`p-1 rounded transition-colors ${
											privateSectionSize === 'large'
												? 'shadow-sm'
												: 'hover:text-[var(--color-text-secondary)]'
										}`}
										style={{
											backgroundColor:
												privateSectionSize === 'large' ? 'var(--color-surface)' : 'transparent',
											color:
												privateSectionSize === 'large'
													? 'var(--color-text-primary)'
													: 'var(--color-text-muted)',
										}}
										title="Expand section"
									>
										<RectangleVertical className="w-3.5 h-3.5" />
									</motion.button>
								</div>

								{/* Publish All Button */}
								{hasDrafts && onPublishAll && (
									<motion.button
										whileHover={{ y: -1 }}
										whileTap={{ scale: 0.98 }}
										onClick={(e) => {
											e.stopPropagation();
											handlePublishAll();
										}}
										className="text-sm font-semibold px-3 py-1.5 rounded-[var(--radius-md)] transition-colors ml-2"
										style={{
											color: 'var(--color-accent)',
											backgroundColor: 'var(--color-accent-light)',
										}}
										onMouseEnter={(e) => {
											e.currentTarget.style.backgroundColor = 'var(--color-accent-muted)';
											e.currentTarget.style.color = 'white';
										}}
										onMouseLeave={(e) => {
											e.currentTarget.style.backgroundColor = 'var(--color-accent-light)';
											e.currentTarget.style.color = 'var(--color-accent)';
										}}
									>
										<Upload className="w-3.5 h-3.5 inline mr-1" />
										Publish all
									</motion.button>
								)}
							</div>
						</div>

						{/* Private Cards Area */}
						<AnimatePresence>
							{privateSectionSize !== 'small' && (
								<motion.div
									initial={{ height: 0 }}
									animate={{ height: sectionHeight }}
									exit={{ height: 0 }}
									transition={{ type: 'spring', stiffness: 400, damping: 30 }}
									className="overflow-y-auto p-3"
								>
									<div className="grid grid-cols-3 gap-2 auto-rows-fr">
										{hasDrafts &&
											draftCards.map((card) => {
												const cardColor = userColorMap.get(card.authorId) || userColor;
												return (
													<RetroCard
														key={card.id}
														card={card}
														onUpdate={onUpdateCard}
														onDelete={onDeleteCard}
														isEditable={true}
														userColor={cardColor}
														className="cursor-grab active:cursor-grabbing"
														authorName={authorNamesMap.get(card.authorId)}
														draggingColumnId={draggingColumnId}
													/>
												);
											})}
										{/* Quick Add Input Card - Always visible */}
										<PrivateQuickAddCard
											columnId={id}
											onCreateCard={onCreateCard}
											userColor={userColor}
										/>
									</div>
									{!hasDrafts && (
										<div className="flex flex-col items-center justify-start text-center pt-2">
											<p className="text-sm" style={{ color: 'var(--color-text-tertiary)' }}>
												Cards in the Private Section are... well, private 😊
											</p>
											<p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
												Only you can see them!
											</p>
										</div>
									)}
								</motion.div>
							)}
						</AnimatePresence>
					</div>
				)}
			</div>
			{/* Group Expansion Popover */}
			{expandedGroupId && (
				<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="absolute inset-0 bg-black/50"
						onClick={() => setExpandedGroupId(null)}
					/>
					<motion.div
						initial={{ opacity: 0, scale: 0.95, y: 20 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: 20 }}
						className="relative bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-xl max-w-lg w-full max-h-[80vh] overflow-hidden"
						style={{ border: '1px solid var(--color-border)' }}
					>
						<div
							className="p-4 border-b flex items-center justify-between"
							style={{ borderColor: 'var(--color-border)' }}
						>
							<div className="flex items-center gap-3">
								<div
									className="w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center"
									style={{ backgroundColor: 'var(--color-primary)' }}
								>
									<Layers className="w-5 h-5 text-white" />
								</div>
								<div>
									<h3 className="font-bold text-lg" style={{ color: 'var(--color-text-primary)' }}>
										Card Group
									</h3>
									<p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
										{getGroupCards(expandedGroupId).length} cards grouped together
									</p>
								</div>
							</div>
							<div className="flex items-center gap-2">
								<Button variant="secondary" size="sm" onClick={handleUngroupAll}>
									Ungroup All
								</Button>
								<button
									onClick={() => setExpandedGroupId(null)}
									className="p-2 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-hover)] transition-colors"
								>
									<X className="w-5 h-5" style={{ color: 'var(--color-text-muted)' }} />
								</button>
							</div>
						</div>
						<div className="p-4 overflow-y-auto max-h-[60vh] space-y-3">
							{getGroupCards(expandedGroupId).map((groupCard, index) => {
								const cardColor = userColorMap.get(groupCard.authorId) || userColor;
								return (
									<motion.div
										key={groupCard.id}
										initial={{ opacity: 0, y: 10 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: index * 0.05 }}
										className="flex items-center gap-3 p-3 rounded-[var(--radius-md)]"
										style={{ backgroundColor: cardColor?.bg || 'var(--color-surface-hover)' }}
									>
										<div className="flex-1">
											<p
												className="text-sm font-medium"
												style={{ color: cardColor?.text || 'var(--color-text-primary)' }}
											>
												{groupCard.content}
											</p>
											<p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
												by {authorNamesMap.get(groupCard.authorId) || 'Unknown'}
											</p>
										</div>
										{onUngroupCard && (
											<Button
												variant="secondary"
												size="sm"
												onClick={() => {
													onUngroupCard(groupCard.id);
												}}
											>
												Ungroup
											</Button>
										)}
									</motion.div>
								);
							})}
						</div>
					</motion.div>
				</div>
			)}
		</motion.div>
	);
});
