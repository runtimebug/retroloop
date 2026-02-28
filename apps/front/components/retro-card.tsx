'use client';

import { useState, useRef, useEffect, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { Card, ReactionSummary } from '@retro/shared-types';
import { cardVariants, voteConfettiVariants } from '../lib/animations';
import type { UserColor } from '../lib/user-colors';
import { getUserColor } from '../lib/user-colors';

import X from 'lucide-react/dist/esm/icons/x';
import ThumbsUp from 'lucide-react/dist/esm/icons/thumbs-up';
import Edit2 from 'lucide-react/dist/esm/icons/edit-2';
import Layers from 'lucide-react/dist/esm/icons/layers';
import Ungroup from 'lucide-react/dist/esm/icons/ungroup';
import Smile from 'lucide-react/dist/esm/icons/smile';

// Valid emoji reactions matching the backend
const VALID_EMOJIS = ['👍', '👎', '❤️', '🎉', '🤔', '👏', '🔥', '😂', '😮', '😢'];

interface ReactionItem {
	emoji: string;
	count: number;
	hasReacted: boolean;
}

interface RetroCardProps {
	card: Card;
	onUpdate: (cardId: string, content: string) => void;
	onDelete: (cardId: string) => void;
	onVote?: (cardId: string) => void;
	onGroup?: (draggedCardId: string, targetCardId: string) => void;
	onUngroup?: (cardId: string) => void;
	onExpandGroup?: (cardId: string) => void;
	onAddReaction?: (cardId: string, emoji: string) => void;
	onRemoveReaction?: (cardId: string, emoji: string) => void;
	votes?: number;
	hasVoted?: boolean;
	canVote?: boolean;
	isEditable?: boolean;
	userColor?: UserColor;
	className?: string;
	isGrouped?: boolean;
	groupSize?: number;
	showUngroup?: boolean;
	authorName?: string;
	reactions?: ReactionSummary[];
	userReactions?: string[];
	canReact?: boolean;
	/**
	 * When a column is being dragged, layout animations should be disabled
	 * to prevent cards from glitching during column reordering.
	 */
	draggingColumnId?: string | null;
}

export const RetroCard = memo(function RetroCard({
	card,
	onUpdate,
	onDelete,
	onVote,
	onGroup,
	onUngroup,
	onExpandGroup,
	onAddReaction,
	onRemoveReaction,
	votes = 0,
	hasVoted = false,
	canVote = false,
	isEditable = true,
	userColor,
	className = '',
	isGrouped = false,
	groupSize = 1,
	showUngroup = false,
	authorName,
	reactions = [],
	userReactions = [],
	canReact = false,
	draggingColumnId,
}: RetroCardProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [editedContent, setEditedContent] = useState(card.content);
	const [isDragOver, setIsDragOver] = useState(false);
	const [showReactionPicker, setShowReactionPicker] = useState(false);
	const [showAllReactions, setShowAllReactions] = useState(false);
	const [pickerPosition, setPickerPosition] = useState<{ top: number; left: number } | null>(null);
	const [allReactionsPosition, setAllReactionsPosition] = useState<{
		top: number;
		left: number;
	} | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);
	const reactionPickerRef = useRef<HTMLDivElement>(null);
	const reactionButtonRef = useRef<HTMLButtonElement>(null);
	const allReactionsButtonRef = useRef<HTMLButtonElement>(null);

	const colors = userColor || getUserColor(card.authorId);
	const authorInitial = authorName ? authorName.charAt(0).toUpperCase() : '?';

	// Random rotation for sticky note effect - memoized to persist across re-renders
	const [randomRotation] = useState(() => (Math.random() - 0.5) * 1.5);

	useEffect(() => {
		if (isEditing && textareaRef.current) {
			textareaRef.current.focus();
		}
	}, [isEditing]);

	// Close reaction picker when clicking outside
	useEffect(() => {
		if (!showReactionPicker) return;

		const handleClickOutside = (event: MouseEvent) => {
			if (reactionPickerRef.current && !reactionPickerRef.current.contains(event.target as Node)) {
				setShowReactionPicker(false);
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [showReactionPicker]);

	// Close all reactions modal when clicking outside
	useEffect(() => {
		if (!showAllReactions) return;

		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as Node;
			// Close if clicking outside both the modal and the button
			if (
				!reactionPickerRef.current?.contains(target) &&
				!allReactionsButtonRef.current?.contains(target)
			) {
				setShowAllReactions(false);
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [showAllReactions]);

	const handleSave = useCallback(() => {
		if (editedContent.trim() && editedContent !== card.content) {
			onUpdate(card.id, editedContent.trim());
			toast.success('Card updated');
		} else if (!editedContent.trim()) {
			setEditedContent(card.content);
		}
		setIsEditing(false);
	}, [editedContent, card.content, card.id, onUpdate]);

	const handleCancel = useCallback(() => {
		setEditedContent(card.content);
		setIsEditing(false);
	}, [card.content]);

	const handleStartEdit = useCallback(() => {
		if (isEditable) {
			setIsEditing(true);
		}
	}, [isEditable]);

	const handleDelete = useCallback(
		(e: React.MouseEvent) => {
			e.stopPropagation();
			onDelete(card.id);
		},
		[card.id, onDelete],
	);

	const [showConfetti, setShowConfetti] = useState(false);

	const handleVote = useCallback(
		(e: React.MouseEvent) => {
			e.stopPropagation();
			if (onVote) {
				onVote(card.id);
				// Show confetti on vote (not un-vote)
				if (!hasVoted) {
					setShowConfetti(true);
					setTimeout(() => setShowConfetti(false), 600);
				}
			}
		},
		[card.id, onVote, hasVoted],
	);

	const handleDragOver = useCallback((e: React.DragEvent) => {
		e.preventDefault();
		e.dataTransfer.dropEffect = 'move';
		setIsDragOver(true);
	}, []);

	const handleDragLeave = useCallback(() => {
		setIsDragOver(false);
	}, []);

	const handleDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			e.stopPropagation();
			setIsDragOver(false);
			const draggedCardId = e.dataTransfer.getData('cardId');
			if (draggedCardId && draggedCardId !== card.id && onGroup) {
				onGroup(draggedCardId, card.id);
			}
		},
		[card.id, onGroup],
	);

	const handleUngroup = useCallback(
		(e: React.MouseEvent) => {
			e.stopPropagation();
			if (onUngroup) {
				onUngroup(card.id);
			}
		},
		[card.id, onUngroup],
	);

	const handleDoubleClick = useCallback(
		(e: React.MouseEvent) => {
			e.stopPropagation();
			if (isEditable && !isEditing) {
				handleStartEdit();
			}
		},
		[isEditable, isEditing, handleStartEdit],
	);

	const handleAddReaction = useCallback(
		(emoji: string) => {
			if (onAddReaction) {
				onAddReaction(card.id, emoji);
				setShowReactionPicker(false);
			}
		},
		[card.id, onAddReaction],
	);

	const handleRemoveReaction = useCallback(
		(e: React.MouseEvent, emoji: string) => {
			e.stopPropagation();
			if (onRemoveReaction) {
				onRemoveReaction(card.id, emoji);
			}
		},
		[card.id, onRemoveReaction],
	);

	const clampPosition = useCallback((rect: DOMRect, pickerWidth: number, pickerHeight: number) => {
		const padding = 8;
		const left = Math.max(padding, Math.min(rect.left, window.innerWidth - pickerWidth - padding));
		const top = Math.max(padding, rect.top - pickerHeight - padding);
		return { top, left };
	}, []);

	const toggleReactionPicker = useCallback(
		(e: React.MouseEvent) => {
			e.stopPropagation();
			if (!showReactionPicker && reactionButtonRef.current) {
				const rect = reactionButtonRef.current.getBoundingClientRect();
				setPickerPosition(clampPosition(rect, 200, 50));
			}
			setShowReactionPicker((prev) => !prev);
		},
		[showReactionPicker, clampPosition],
	);

	const toggleAllReactions = useCallback(
		(e: React.MouseEvent) => {
			e.stopPropagation();
			if (!showAllReactions && allReactionsButtonRef.current) {
				const rect = allReactionsButtonRef.current.getBoundingClientRect();
				setAllReactionsPosition(clampPosition(rect, 200, Math.min(reactions.length * 40, 200)));
			}
			setShowAllReactions((prev) => !prev);
		},
		[showAllReactions, clampPosition, reactions.length],
	);

	// Build reaction items from reactions and userReactions
	const reactionItems: ReactionItem[] = reactions
		.filter((r) => r.cardId === card.id)
		.map((r) => ({
			emoji: r.emoji,
			count: r.count,
			hasReacted: userReactions.includes(r.emoji),
		}))
		.sort((a, b) => b.count - a.count); // Sort by count descending

	// Show only first reaction, hide the rest behind "+N" button
	const visibleReactions = reactionItems.slice(0, 1);
	const hiddenReactions = reactionItems.slice(1);
	const hasMoreReactions = hiddenReactions.length > 0;

	// Get available emojis (those not yet reacted by user)
	const availableEmojis = VALID_EMOJIS.filter((emoji) => !userReactions.includes(emoji));

	// Auto-save when clicking outside
	useEffect(() => {
		if (!isEditing) return;

		const handleClickOutside = (event: MouseEvent) => {
			if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
				handleSave();
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [isEditing, handleSave]);

	// Disable layout animation when a column is being dragged to prevent
	// cards from glitching during column reordering
	const isAnyColumnDragging = draggingColumnId != null;

	return (
		<motion.div
			ref={cardRef}
			layout={!isAnyColumnDragging}
			variants={cardVariants}
			initial="hidden"
			animate="visible"
			exit="exit"
			whileHover="hover"
			whileTap="tap"
			className={`group relative h-full ${className} ${isDragOver ? 'ring-2 ring-[var(--color-primary)]' : ''}`}
			style={{
				backgroundColor: colors.bg,
				borderRadius: 'var(--radius-md)',
				boxShadow: isDragOver
					? '0 0 0 3px var(--color-primary-light), var(--shadow-card-hover)'
					: 'var(--shadow-card)',
				transform: `rotate(${randomRotation}deg)`,
			}}
			onDoubleClick={handleDoubleClick}
			draggable={isEditable && !isEditing}
			onDragStart={(e: unknown) => {
				const event = e as React.DragEvent;
				event.dataTransfer.effectAllowed = 'move';
				event.dataTransfer.setData('cardId', card.id);
				event.dataTransfer.setData('isDraft', String(!card.published));
			}}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
		>
			{/* Top edge shadow for sticky note effect */}
			<div
				className="absolute inset-x-0 top-0 h-1 opacity-20 pointer-events-none rounded-t-[var(--radius-md)]"
				style={{
					background: 'linear-gradient(to bottom, rgba(0,0,0,0.3), transparent)',
				}}
			/>

			{/* Group indicator - Top Left (inside card to avoid overflow clipping) */}
			{isGrouped && (
				<button
					className="absolute top-1 left-1 w-6 h-6 rounded-full flex items-center justify-center z-20 pointer-events-auto cursor-pointer hover:scale-110 transition-transform"
					style={{
						backgroundColor: 'var(--color-primary)',
						boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
						border: '2px solid white',
					}}
					title={`Grouped card (${groupSize} cards) - Click to view`}
					onClick={(e) => {
						e.stopPropagation();
						if (onExpandGroup) {
							onExpandGroup(card.id);
						}
					}}
				>
					<Layers className="w-3.5 h-3.5 text-white" />
				</button>
			)}

			{/* Ungroup Button - Top Left (inside card to avoid overflow clipping) */}
			{showUngroup && isGrouped && (
				<button
					onClick={handleUngroup}
					className="absolute top-1 left-8 w-6 h-6 rounded-full flex items-center justify-center z-20 transition-all hover:scale-110 pointer-events-auto opacity-0 group-hover:opacity-100 touch-visible"
					style={{
						backgroundColor: 'var(--color-surface-hover)',
						boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
						border: '2px solid white',
					}}
					title="Ungroup card"
				>
					<Ungroup className="w-3.5 h-3.5 text-[var(--color-text-secondary)]" />
				</button>
			)}

			{/* Action Buttons Container - Top Right (inside card to avoid overflow clipping) */}
			{isEditable && !isEditing && (
				<div className="absolute -top-2 -right-2 flex flex-col gap-1 z-20 pointer-events-auto opacity-0 group-hover:opacity-100 touch-visible transition-opacity">
					{/* Edit Button */}
					<button
						onClick={handleStartEdit}
						className="w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110"
						style={{
							backgroundColor: 'white',
							boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
							border: `2px solid ${colors.border}`,
						}}
						title="Edit card"
					>
						<Edit2 className="w-3 h-3" style={{ color: colors.text }} />
					</button>

					{/* Delete Button */}
					<button
						onClick={handleDelete}
						className="w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110"
						style={{
							backgroundColor: 'var(--color-danger)',
							boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
							border: '2px solid white',
						}}
						title="Delete card"
						aria-label="Delete card"
					>
						<X className="w-3.5 h-3.5 text-white" />
					</button>
				</div>
			)}

			{/* Vote Button - Bottom Left (on the edge) - Only show if reactions are NOT enabled */}
			{card.published && !canReact && (canVote || votes > 0) && (
				<div className="absolute -bottom-2 -left-2 z-20">
					<button
						onClick={handleVote}
						className="relative flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold transition-transform hover:scale-105 pointer-events-auto"
						style={{
							backgroundColor: hasVoted ? colors.text : 'white',
							color: hasVoted ? colors.bg : colors.text,
							boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
							border: hasVoted ? '2px solid white' : `2px solid ${colors.border}`,
						}}
						title={hasVoted ? 'Remove vote' : 'Vote for this card'}
						onMouseEnter={(e) => e.stopPropagation()}
						aria-label={hasVoted ? 'Remove vote' : 'Vote for this card'}
					>
						<ThumbsUp className={`w-3 h-3 ${hasVoted ? 'fill-current' : ''}`} />
						{votes > 0 && <span aria-label={`${votes} votes`}>{votes}</span>}
					</button>
					{/* Vote confetti animation */}
					<AnimatePresence>
						{showConfetti && (
							<div className="absolute inset-0 pointer-events-none">
								{[0, 1, 2, 3, 4].map((i) => (
									<motion.div
										key={i}
										variants={voteConfettiVariants}
										initial="initial"
										animate="animate"
										exit="exit"
										custom={i}
										className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full"
										style={{
											backgroundColor: [
												'var(--color-primary)',
												'var(--color-accent)',
												'var(--card-mint-text)',
												'var(--card-sunshine-text)',
												'var(--card-sky-text)',
											][i],
										}}
									/>
								))}
							</div>
						)}
					</AnimatePresence>
				</div>
			)}

			{/* Author Initial - Bottom Right (on the edge) */}
			{card.published && authorName && (
				<div
					className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold z-20"
					style={{
						backgroundColor: 'white',
						color: colors.text,
						border: `2px solid ${colors.border}`,
						boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
					}}
					title={`Created by ${authorName}`}
				>
					{authorInitial}
				</div>
			)}

			{/* Card Content - Double-click only to edit */}
			<div className="p-3 pt-4 pb-5 relative z-10">
				{isEditing ? (
					<textarea
						ref={textareaRef}
						value={editedContent}
						onChange={(e) => setEditedContent(e.target.value)}
						className="w-full text-sm leading-relaxed font-medium resize-none bg-transparent break-words"
						style={{
							color: colors.text,
							fontFamily: 'inherit',
							outline: 'none',
						}}
						rows={3}
						onKeyDown={(e) => {
							if (e.key === 'Escape') {
								e.preventDefault();
								handleCancel();
							}
							if (e.key === 'Enter' && !e.shiftKey) {
								e.preventDefault();
								handleSave();
							}
						}}
					/>
				) : (
					<p
						className="text-sm leading-relaxed font-medium break-words overflow-hidden max-h-24 hover:overflow-y-auto"
						style={{ color: colors.text }}
					>
						{card.content}
					</p>
				)}
			</div>

			{/* Reactions Section - Bottom Left (on the edge like vote) */}
			{card.published && (reactionItems.length > 0 || canReact) && (
				<div className="absolute -bottom-2 -left-2 z-20 flex items-center gap-1">
					{/* Visible reactions (first 2) */}
					{visibleReactions.map((reaction) => (
						<button
							key={reaction.emoji}
							onClick={(e) =>
								reaction.hasReacted
									? handleRemoveReaction(e, reaction.emoji)
									: handleAddReaction(reaction.emoji)
							}
							className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold transition-all hover:scale-105 pointer-events-auto border-2 ${
								reaction.hasReacted
									? 'bg-[var(--color-primary)] text-white border-white'
									: 'bg-white text-[var(--color-text-primary)] border-[var(--color-border)]'
							}`}
							style={{
								boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
							}}
							title={reaction.hasReacted ? 'Click to remove reaction' : 'Click to add reaction'}
							onMouseEnter={(e) => e.stopPropagation()}
						>
							<span>{reaction.emoji}</span>
							{reaction.count > 1 && <span className="text-xs font-medium">{reaction.count}</span>}
						</button>
					))}

					{/* "+N" button to show more reactions */}
					{hasMoreReactions && (
						<button
							ref={allReactionsButtonRef}
							onClick={toggleAllReactions}
							className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold transition-all hover:scale-105 pointer-events-auto border-2 bg-white text-[var(--color-text-primary)] border-[var(--color-border)] hover:border-[var(--color-primary)]"
							style={{
								boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
							}}
							title={`${hiddenReactions.length} more reaction${hiddenReactions.length > 1 ? 's' : ''}`}
							onMouseEnter={(e) => e.stopPropagation()}
						>
							<span>+{hiddenReactions.length}</span>
						</button>
					)}

					{/* Add reaction button */}
					{canReact && availableEmojis.length > 0 && (
						<div className="relative">
							<button
								ref={reactionButtonRef}
								onClick={toggleReactionPicker}
								className="w-6 h-6 rounded-full flex items-center justify-center bg-white border-2 border-[var(--color-border)] hover:border-[var(--color-primary)] transition-all hover:scale-110 pointer-events-auto"
								style={{
									boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
								}}
								title="Add reaction"
								aria-label="Add reaction"
								onMouseEnter={(e) => e.stopPropagation()}
							>
								<Smile className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
							</button>

							{/* Reaction picker popup - rendered via portal to escape overflow containers */}
							{showReactionPicker &&
								pickerPosition &&
								createPortal(
									<AnimatePresence>
										<motion.div
											ref={reactionPickerRef}
											initial={{ opacity: 0, scale: 0.9, y: 10 }}
											animate={{ opacity: 1, scale: 1, y: 0 }}
											exit={{ opacity: 0, scale: 0.9, y: 10 }}
											transition={{ duration: 0.15 }}
											className="fixed p-2 bg-white rounded-lg shadow-lg border border-[var(--color-border)] z-[9999] flex flex-wrap gap-1 min-w-[160px] max-w-[calc(100vw-1rem)]"
											style={{
												top: pickerPosition.top,
												left: pickerPosition.left,
											}}
											onClick={(e) => e.stopPropagation()}
										>
											{availableEmojis.map((emoji) => (
												<button
													key={emoji}
													onClick={() => handleAddReaction(emoji)}
													className="w-8 h-8 flex items-center justify-center text-lg rounded hover:bg-[var(--color-surface-hover)] transition-colors"
													title={`React with ${emoji}`}
												>
													{emoji}
												</button>
											))}
										</motion.div>
									</AnimatePresence>,
									document.body,
								)}

							{/* All Reactions Modal - rendered via portal */}
							{showAllReactions &&
								allReactionsPosition &&
								createPortal(
									<AnimatePresence>
										<motion.div
											ref={reactionPickerRef}
											initial={{ opacity: 0, scale: 0.9, y: 10 }}
											animate={{ opacity: 1, scale: 1, y: 0 }}
											exit={{ opacity: 0, scale: 0.9, y: 10 }}
											transition={{ duration: 0.15 }}
											className="fixed p-3 bg-white rounded-lg shadow-lg border border-[var(--color-border)] z-[9999] min-w-[180px] max-w-[calc(100vw-1rem)]"
											style={{
												top: allReactionsPosition.top,
												left: allReactionsPosition.left,
											}}
											onClick={(e) => e.stopPropagation()}
										>
											<div className="text-xs font-medium text-[var(--color-text-muted)] mb-2">
												All Reactions
											</div>
											<div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto">
												{reactionItems.map((reaction) => (
													<button
														key={reaction.emoji}
														onClick={(e) => {
															e.stopPropagation();
															if (reaction.hasReacted) {
																handleRemoveReaction(e, reaction.emoji);
															}
														}}
														className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm transition-all hover:scale-105 ${
															reaction.hasReacted
																? 'bg-[var(--color-primary)] text-white'
																: 'bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]'
														}`}
														title={
															reaction.hasReacted
																? 'Click to remove your reaction'
																: `${reaction.count} reaction${reaction.count > 1 ? 's' : ''}`
														}
													>
														<span>{reaction.emoji}</span>
														<span className="font-medium">{reaction.count}</span>
														{reaction.hasReacted && <span className="text-xs ml-1">(you)</span>}
													</button>
												))}
											</div>
										</motion.div>
									</AnimatePresence>,
									document.body,
								)}
						</div>
					)}
				</div>
			)}
		</motion.div>
	);
});
