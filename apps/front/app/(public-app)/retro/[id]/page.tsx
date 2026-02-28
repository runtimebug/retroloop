'use client';

import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import type {
	Retrospective,
	Board,
	Card,
	VoteSummary,
	Vote,
	ReactionSummary,
	ActionItem,
	ColumnIcon,
} from '@retro/shared-types';
import { apiClient } from '../../../../lib/api-client';
import { useWebSocket } from '../../../../contexts/websocket-context';
import { useAuth } from '../../../../contexts/auth-context';
import { useUndo } from '../../../../hooks/use-undo';
import { useKeyboardNavigation } from '../../../../hooks/use-keyboard-navigation';
import { RetroColumn } from '../../../../components/retro-column';
import { RetroHeader } from '../../../../components/retro-header';
import {
	CardSearchFilter,
	type FilterState,
} from '../../../../components/retro/card-search-filter';
import { BoardSkeleton } from '../../../../components/skeleton';
import { getUserColor, buildUserColorMap } from '../../../../lib/user-colors';
import { Button } from '../../../../components/ui/button';
import { motion } from 'framer-motion';
import { TwoPeopleWaving } from '../../../../components/brand/illustrations';

import Plus from 'lucide-react/dist/esm/icons/plus';
import LogIn from 'lucide-react/dist/esm/icons/log-in';
import Globe from 'lucide-react/dist/esm/icons/globe';
import Lock from 'lucide-react/dist/esm/icons/lock';

// Dynamic imports for heavy components to reduce initial bundle size
const RetroSettingsModal = dynamic(
	() =>
		import('../../../../components/retro/retro-settings-modal').then((mod) => ({
			default: mod.RetroSettingsModal,
		})),
	{ ssr: false },
);

const CardTemplates = dynamic(
	() =>
		import('../../../../components/card-templates').then((mod) => ({ default: mod.CardTemplates })),
	{ ssr: false },
);

const ActionItemsSideNav = dynamic(
	() =>
		import('../../../../components/retro/action-items-side-nav').then((mod) => ({
			default: mod.ActionItemsSideNav,
		})),
	{ ssr: false },
);

export default function RetroPage() {
	const params = useParams();
	const router = useRouter();
	const retroId = params.id as string;
	const { user, logout, isAuthenticated, loginAsAnonymous } = useAuth();
	const {
		socket,
		joinRetro,
		leaveRetro,
		createCard,
		updateCard,
		deleteCard,
		moveCard,
		groupCards,
		ungroupCards,
		updateColumn: updateColumnWs,
		reorderColumn,
		addVote,
		removeVote,
		addReaction,
		removeReaction,
		createActionItem: wsCreateActionItem,
		updateActionItem: wsUpdateActionItem,
		deleteActionItem: wsDeleteActionItem,
		startTimer,
		pauseTimer,
		resumeTimer,
		stopTimer,
		participants,
		isTimerRunning,
		isTimerPaused,
		timerSeconds,
		timerPausedSeconds,
		on,
		isConnected,
	} = useWebSocket();

	const { addAction, undo, redo, canUndo, canRedo } = useUndo();

	const [retro, setRetro] = useState<Retrospective | null>(null);
	const [board, setBoard] = useState<Board | null>(null);
	const [cards, setCards] = useState<Card[]>([]);
	const [voteSummary, setVoteSummary] = useState<Record<string, number>>({});
	const [userVotes, setUserVotes] = useState<Vote[]>([]);
	const [reactionSummary, setReactionSummary] = useState<ReactionSummary[]>([]);
	const [userReactions, setUserReactions] = useState<Record<string, string[]>>({});
	const [actionItems, setActionItems] = useState<ActionItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState('');
	const [showSettings, setShowSettings] = useState(false);
	const [showTemplates, setShowTemplates] = useState(false);
	const [requiresAuth, setRequiresAuth] = useState(false);
	const [isJoiningAsAnonymous, setIsJoiningAsAnonymous] = useState(false);
	const [anonymousName, setAnonymousName] = useState('');
	const [filters, setFilters] = useState<FilterState>({
		searchQuery: '',
		selectedAuthor: null,
		selectedColumn: null,
		minVotes: null,
	});
	const [showActionItems, setShowActionItems] = useState(false);

	// Column drag-and-drop state
	const [draggedColumnId, setDraggedColumnId] = useState<string | null>(null);
	const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
	const isDraggingRef = useRef(false);
	const dragStartXRef = useRef(0);
	const draggedElementRef = useRef<HTMLDivElement | null>(null);
	const scrollContainerRef = useRef<HTMLDivElement | null>(null);
	const pendingScrollRestoreRef = useRef<number | null>(null);

	// Memoize loadVotes to prevent recreating on every render (AGENTS.md 5.5)
	const loadVotes = useCallback(async () => {
		try {
			const [summary, myVotes] = await Promise.all([
				apiClient.getVoteSummary(retroId),
				isAuthenticated ? apiClient.getMyVotes(retroId) : Promise.resolve([]),
			]);
			const votesMap: Record<string, number> = {};
			if (Array.isArray(summary)) {
				summary.forEach((v: VoteSummary) => {
					votesMap[v.cardId] = v.count;
				});
			}
			setVoteSummary(votesMap);
			setUserVotes(Array.isArray(myVotes) ? myVotes : []);
		} catch (err) {
			console.error('Failed to load votes:', err);
			setUserVotes([]);
		}
	}, [retroId, isAuthenticated]);

	// Memoize loadData to prevent recreating on every render (AGENTS.md 5.5)
	const loadData = useCallback(async () => {
		try {
			const [retroData, boardData, cardsData] = await Promise.all([
				apiClient.getRetrospective(retroId),
				apiClient.getBoard(retroId),
				apiClient.getCards(retroId),
			]);
			setRetro(retroData);
			setBoard(boardData);
			setCards(cardsData);
			setRequiresAuth(false);
			await loadVotes();
			// Load action items
			try {
				const items = await apiClient.getActionItems({ retrospectiveId: retroId });
				setActionItems(Array.isArray(items) ? items : []);
			} catch {
				// Action items are non-critical, don't fail the page
			}
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to load retrospective';
			// Check if auth is required
			if (message.includes('Authentication required') || message.includes('Forbidden')) {
				setRequiresAuth(true);
			} else {
				setError(message);
			}
		} finally {
			setIsLoading(false);
		}
	}, [retroId, loadVotes]);

	useEffect(() => {
		void loadData();
	}, [loadData]);

	// Keyboard navigation (AGENTS.md accessibility)
	const { showShortcuts, setShowShortcuts } = useKeyboardNavigation({
		onUndo: () => {
			void undo();
			toast.info('Action undone');
		},
		onRedo: () => {
			void redo();
			toast.info('Action redone');
		},
		onCreate: () => {
			toast.info('Press N in a column to add a card');
		},
		onOpenTemplates: () => {
			setShowTemplates((prev) => !prev);
		},
		canUndo,
		canRedo,
	});

	// Setup WebSocket listeners - narrow dependencies to primitives (AGENTS.md 5.6)
	useEffect(() => {
		if (!retroId || !retro || !isConnected) return;

		joinRetro(retroId);

		const unsubCardCreated = on('card:created', (card: Card) => {
			setCards((prev) => [...prev, card]);
		});

		const unsubCardUpdated = on('card:updated', (card: Card) => {
			setCards((prev) => prev.map((c) => (c.id === card.id ? card : c)));
		});

		const unsubCardDeleted = on('card:deleted', (cardId: string) => {
			setCards((prev) => prev.filter((c) => c.id !== cardId));
		});

		const unsubCardMoved = on(
			'card:moved',
			(data: { cardId: string; columnId: string; order: number }) => {
				setCards((prev) =>
					prev.map((c) =>
						c.id === data.cardId
							? { ...c, columnId: data.columnId, order: data.order, published: true }
							: c,
					),
				);
			},
		);

		const unsubCardGrouped = on(
			'card:grouped',
			(data: { cardId: string; groupId: string; userId?: string }) => {
				setCards((prev) =>
					prev.map((c) => (c.id === data.cardId ? { ...c, groupId: data.groupId } : c)),
				);
				// Silent - no toast for grouping
			},
		);

		const unsubCardUngrouped = on('card:ungrouped', (data: { cardId: string }) => {
			setCards((prev) =>
				prev.map((c) => (c.id === data.cardId ? { ...c, groupId: undefined } : c)),
			);
		});

		const unsubVoteAdded = on('vote:added', (data: { cardId: string; userId: string }) => {
			// Incremental update: bump the count for this card instead of refetching
			setVoteSummary((prev) => ({
				...prev,
				[data.cardId]: (prev[data.cardId] || 0) + 1,
			}));
			// If the vote is from the current user, add to userVotes
			if (user?.id === data.userId) {
				setUserVotes((prev) => [
					...prev,
					{
						id: `optimistic-${data.cardId}-${Date.now()}`,
						userId: data.userId,
						cardId: data.cardId,
						retrospectiveId: retroId,
						createdAt: new Date(),
						updatedAt: new Date(),
					} as Vote,
				]);
			}
		});

		const unsubVoteRemoved = on('vote:removed', (data: { cardId: string; userId: string }) => {
			// Incremental update: decrement the count for this card instead of refetching
			setVoteSummary((prev) => {
				const newCount = (prev[data.cardId] || 0) - 1;
				if (newCount <= 0) {
					const rest = { ...prev };
					delete rest[data.cardId];
					return rest;
				}
				return { ...prev, [data.cardId]: newCount };
			});
			// If the vote is from the current user, remove from userVotes
			if (user?.id === data.userId) {
				setUserVotes((prev) => {
					const idx = prev.findIndex((v) => v.cardId === data.cardId);
					if (idx === -1) return prev;
					return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
				});
			}
		});

		const unsubReactionAdded = on(
			'reaction:added',
			(data: { cardId: string; emoji: string; userId: string }) => {
				setReactionSummary((prev) => {
					const existing = prev.find((r) => r.cardId === data.cardId && r.emoji === data.emoji);
					if (existing) {
						return prev.map((r) =>
							r.cardId === data.cardId && r.emoji === data.emoji ? { ...r, count: r.count + 1 } : r,
						);
					}
					return [...prev, { cardId: data.cardId, emoji: data.emoji, count: 1 }];
				});
				// Update user reactions if it's the current user
				if (user?.id === data.userId) {
					setUserReactions((prev) => ({
						...prev,
						[data.cardId]: [...(prev[data.cardId] || []), data.emoji],
					}));
				}
			},
		);

		const unsubReactionRemoved = on(
			'reaction:removed',
			(data: { cardId: string; emoji: string; userId: string }) => {
				setReactionSummary((prev) => {
					const updated = prev
						.map((r) =>
							r.cardId === data.cardId && r.emoji === data.emoji ? { ...r, count: r.count - 1 } : r,
						)
						.filter((r) => r.count > 0);
					return updated;
				});
				// Update user reactions if it's the current user
				if (user?.id === data.userId) {
					setUserReactions((prev) => ({
						...prev,
						[data.cardId]: (prev[data.cardId] || []).filter((e) => e !== data.emoji),
					}));
				}
			},
		);

		const unsubActionItemCreated = on('action-item:created', (actionItem: ActionItem) => {
			setActionItems((prev) => [...prev, actionItem]);
		});

		const unsubActionItemUpdated = on('action-item:updated', (actionItem: ActionItem) => {
			setActionItems((prev) => prev.map((item) => (item.id === actionItem.id ? actionItem : item)));
		});

		const unsubActionItemDeleted = on('action-item:deleted', (actionItemId: string) => {
			setActionItems((prev) => prev.filter((item) => item.id !== actionItemId));
		});

		const unsubColumnUpdated = on(
			'column:updated',
			(data: {
				columnId: string;
				title: string;
				description?: string;
				color?: string;
				icon?: ColumnIcon;
			}) => {
				setBoard((prev) => {
					if (!prev) return prev;
					return {
						...prev,
						columns: prev.columns.map((col) =>
							col.id === data.columnId
								? {
										...col,
										title: data.title,
										description: data.description,
										...(data.color !== undefined && { color: data.color }),
										...(data.icon !== undefined && { icon: data.icon }),
									}
								: col,
						),
					};
				});
			},
		);

		const unsubColumnReordered = on(
			'column:reordered',
			(data: { columns: { id: string; order: number }[] }) => {
				setBoard((prev) => {
					if (!prev) return prev;
					const orderMap = new Map(data.columns.map((c) => [c.id, c.order]));
					return {
						...prev,
						columns: prev.columns
							.map((col) => ({
								...col,
								order: orderMap.get(col.id) ?? col.order,
							}))
							.sort((a, b) => a.order - b.order),
					};
				});
			},
		);

		const unsubVisibilityChanged = on(
			'workspace:visibility_changed',
			(data: { workspaceId: string; isPublic: boolean }) => {
				// If workspace became private and user is not authenticated, redirect
				if (!data.isPublic && !isAuthenticated) {
					toast.error('This workspace is now private. Please sign in to continue.');
					router.push('/login');
				}
			},
		);

		return () => {
			unsubCardCreated();
			unsubCardUpdated();
			unsubCardDeleted();
			unsubCardMoved();
			unsubCardGrouped();
			unsubCardUngrouped();
			unsubVoteAdded();
			unsubVoteRemoved();
			unsubReactionAdded();
			unsubReactionRemoved();
			unsubActionItemCreated();
			unsubActionItemUpdated();
			unsubActionItemDeleted();
			unsubColumnUpdated();
			unsubColumnReordered();
			unsubVisibilityChanged();
			leaveRetro();
		};
		// Use primitive retro?.id instead of retro object to narrow dependencies (AGENTS.md 5.6)
	}, [
		retroId,
		retro?.id,
		isConnected,
		joinRetro,
		leaveRetro,
		on,
		isAuthenticated,
		router,
		user?.id,
	]);

	// Listen for server-side exceptions and show conflict errors to the user
	useEffect(() => {
		if (!socket) return;

		const handleException = (error: unknown) => {
			const message =
				typeof error === 'object' && error !== null && 'message' in error
					? String((error as { message: unknown }).message)
					: typeof error === 'string'
						? error
						: 'An error occurred';

			if (message.includes('modified by another user')) {
				toast.error(
					'Edit conflict: this card was modified by another user. Your changes were not saved.',
				);
			}
		};

		// Cast to access the raw socket event not in ServerToClientEvents
		const rawSocket = socket as unknown as {
			on: (event: string, handler: (error: unknown) => void) => void;
			off: (event: string, handler: (error: unknown) => void) => void;
		};
		rawSocket.on('exception', handleException);
		return () => {
			rawSocket.off('exception', handleException);
		};
	}, [socket]);

	// Memoize event handlers to prevent child re-renders (AGENTS.md 5.5, 5.9)
	const handleCreateCard = useCallback(
		(content: string, columnId: string) => {
			if (!isConnected) {
				toast.error('Not connected to server. Please wait a moment and try again.');
				return;
			}
			createCard(content, columnId);
		},
		[createCard, isConnected],
	);

	const handleUpdateCard = useCallback(
		(cardId: string, content: string) => {
			const originalCard = cards.find((c) => c.id === cardId);
			if (!originalCard) return;

			const originalContent = originalCard.content;
			const originalVersion = originalCard.version;
			updateCard(cardId, content, originalVersion);

			addAction({
				id: `update-${cardId}-${Date.now()}`,
				type: 'card:update',
				timestamp: Date.now(),
				description: `Updated card content`,
				undo: () => {
					const currentCard = cards.find((c) => c.id === cardId);
					updateCard(cardId, originalContent, currentCard?.version ?? originalVersion);
					toast.success('Card update reverted');
				},
				redo: () => {
					const currentCard = cards.find((c) => c.id === cardId);
					updateCard(cardId, content, currentCard?.version ?? originalVersion);
					toast.success('Card updated');
				},
			});
		},
		[cards, updateCard, addAction],
	);

	const handleDeleteCard = useCallback(
		(cardId: string) => {
			const cardToDelete = cards.find((c) => c.id === cardId);
			if (!cardToDelete) return;

			deleteCard(cardId);

			addAction({
				id: `delete-${cardId}-${Date.now()}`,
				type: 'card:delete',
				timestamp: Date.now(),
				description: `Deleted card: "${cardToDelete.content.substring(0, 30)}..."`,
				undo: () => {
					createCard(cardToDelete.content, cardToDelete.columnId);
					toast.success('Card restored');
				},
				redo: () => {
					deleteCard(cardId);
					toast.success('Card deleted');
				},
			});

			toast.success('Card deleted', {
				description: 'Click undo to restore',
				action: {
					label: 'Undo',
					onClick: () => {
						void undo();
					},
				},
			});
		},
		[cards, deleteCard, createCard, addAction, undo],
	);

	const handleVote = useCallback(
		(cardId: string) => {
			const hasVoted = userVotes.some((v) => v.cardId === cardId);
			if (hasVoted) {
				removeVote(cardId);
			} else {
				addVote(cardId);
			}
		},
		[userVotes, removeVote, addVote],
	);

	const handleAddReaction = useCallback(
		(cardId: string, emoji: string) => {
			addReaction(cardId, emoji);
			// Note: We don't do optimistic updates here because the WebSocket event
			// will update the UI. Doing both would cause double-counting.
		},
		[addReaction],
	);

	const handleRemoveReaction = useCallback(
		(cardId: string, emoji: string) => {
			removeReaction(cardId, emoji);
			// Note: We don't do optimistic updates here because the WebSocket event
			// will update the UI. Doing both would cause double-counting.
		},
		[removeReaction],
	);

	const handleMoveCard = useCallback(
		(cardId: string, targetColumnId: string) => {
			const cardToMove = cards.find((c) => c.id === cardId);
			if (!cardToMove) return;

			const originalColumnId = cardToMove.columnId;
			const originalOrder = cardToMove.order;
			const targetColumnCards = cards.filter((c) => c.columnId === targetColumnId && c.published);
			const order = targetColumnCards.length;

			moveCard(cardId, targetColumnId, order);

			addAction({
				id: `move-${cardId}-${Date.now()}`,
				type: 'card:move',
				timestamp: Date.now(),
				description: `Moved card to different column`,
				undo: () => {
					moveCard(cardId, originalColumnId, originalOrder);
					toast.success('Card move reverted');
				},
				redo: () => {
					moveCard(cardId, targetColumnId, order);
					toast.success('Card moved');
				},
			});
		},
		[cards, moveCard, addAction],
	);

	const handleGroupCards = useCallback(
		(draggedCardId: string, targetCardId: string) => {
			groupCards(draggedCardId, targetCardId);
		},
		[groupCards],
	);

	const handleUngroupCard = useCallback(
		(cardId: string) => {
			// Find if this card is a group representative
			const card = cards.find((c) => c.id === cardId);
			if (card && card.groupId === card.id) {
				// This is the representative card - find other cards in this group
				const groupCards = cards.filter((c) => c.groupId === cardId && c.id !== cardId);
				if (groupCards.length > 0) {
					// Ungroup the last card added to the group (last in the array)
					ungroupCards(groupCards[groupCards.length - 1].id);
					return;
				}
			}
			// Otherwise, just ungroup the card itself
			ungroupCards(cardId);
		},
		[cards, ungroupCards],
	);

	const handleCreateDraft = useCallback(
		(content: string, columnId?: string) => {
			// Create a draft card - not published yet
			// The columnId is stored temporarily to know where to publish later
			createCard(content, columnId || 'draft');
		},
		[createCard],
	);

	const handleSaveSettings = useCallback(
		async (settings: {
			maxCardsPerUser: number;
			maxVotesPerUser: number;
			maxVotesPerCard: number;
			isPublic: boolean;
			allowParticipantTimers: boolean;
			enableReactions: boolean;
			isBlindVoting: boolean;
		}) => {
			try {
				const updated = await apiClient.updateRetrospective(retroId, settings);
				setRetro(updated);
				setShowSettings(false);
			} catch (err) {
				console.error('Failed to save settings:', err);
			}
		},
		[retroId],
	);

	// Column management handlers
	const handleUpdateColumn = useCallback(
		(columnId: string, title: string, description?: string, color?: string, icon?: ColumnIcon) => {
			// Use WebSocket for real-time sync
			updateColumnWs(columnId, title, description, color, icon);
			// Optimistically update local state
			setBoard((prev) => {
				if (!prev) return prev;
				return {
					...prev,
					columns: prev.columns.map((col) =>
						col.id === columnId
							? {
									...col,
									title,
									description,
									...(color !== undefined && { color }),
									...(icon !== undefined && { icon }),
								}
							: col,
					),
				};
			});
		},
		[updateColumnWs],
	);

	const handleDeleteColumn = useCallback(
		async (columnId: string) => {
			try {
				const updatedBoard = await apiClient.deleteColumn(retroId, columnId);
				setBoard(updatedBoard);
				toast.success('Column deleted');
			} catch (err) {
				console.error('Failed to delete column:', err);
				toast.error('Failed to delete column');
			}
		},
		[retroId],
	);

	const handleAddColumn = useCallback(async () => {
		try {
			const updatedBoard = await apiClient.addColumn(retroId, 'New Column');
			setBoard(updatedBoard);
			toast.success('Column added');
		} catch (err) {
			console.error('Failed to add column:', err);
			toast.error('Failed to add column');
		}
	}, [retroId]);

	const handleSelectTemplate = useCallback(
		(content: string) => {
			// Find a suitable column based on content keywords or use first column
			const targetColumn =
				board?.columns.find((col) => {
					const lowerTitle = col.title.toLowerCase();
					// Try to match based on title keywords
					if (lowerTitle.includes('well') || lowerTitle.includes('glad')) return true;
					if (lowerTitle.includes('improve') || lowerTitle.includes('problem')) return true;
					if (lowerTitle.includes('action')) return true;
					return false;
				}) || board?.columns[0];

			if (targetColumn) {
				handleCreateCard(content, targetColumn.id);
			} else {
				handleCreateDraft(content);
			}
		},
		[board?.columns, handleCreateCard, handleCreateDraft],
	);

	// Handle anonymous login
	const handleAnonymousLogin = async () => {
		if (!anonymousName.trim()) {
			toast.error('Please enter a display name');
			return;
		}
		try {
			await loginAsAnonymous(anonymousName.trim(), retroId);
			setIsJoiningAsAnonymous(false);
			toast.success(`Welcome, ${anonymousName.trim()}!`);
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to join';
			toast.error(message);
		}
	};

	// Calculate derived state during render (AGENTS.md 5.1)
	// All actions are always available - users can write, vote, and group at any time
	const canWrite = isAuthenticated;
	const canVote = isAuthenticated;
	const isFacilitator = user?.id === retro?.facilitatorId;

	// Cleanup drag styles helper
	const cleanupDrag = useCallback(() => {
		if (draggedElementRef.current) {
			draggedElementRef.current.style.transform = '';
			draggedElementRef.current.style.zIndex = '';
			draggedElementRef.current.style.pointerEvents = '';
			draggedElementRef.current.style.opacity = '';
			draggedElementRef.current.style.boxShadow = '';
			draggedElementRef.current.style.transition = '';
			draggedElementRef.current = null;
		}
		document.body.style.cursor = '';
		document.body.style.userSelect = '';
	}, []);

	// Column drag-and-drop handlers (facilitators only)
	const handleColumnDragStart = useCallback(
		(columnId: string, e: React.MouseEvent) => {
			if (!isFacilitator) return;
			e.preventDefault();
			isDraggingRef.current = true;
			setDraggedColumnId(columnId);
			dragStartXRef.current = e.clientX;

			const columnEl = (e.target as HTMLElement).closest('[data-column-id]');
			if (columnEl) {
				draggedElementRef.current = columnEl as HTMLDivElement;
				(columnEl as HTMLDivElement).style.transition = 'none';
				(columnEl as HTMLDivElement).style.zIndex = '50';
				(columnEl as HTMLDivElement).style.pointerEvents = 'none';
				(columnEl as HTMLDivElement).style.opacity = '0.85';
				(columnEl as HTMLDivElement).style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)';
			}
			document.body.style.cursor = 'grabbing';
			document.body.style.userSelect = 'none';
		},
		[isFacilitator],
	);

	const handleColumnTouchStart = useCallback(
		(columnId: string, e: React.TouchEvent) => {
			if (!isFacilitator) return;
			isDraggingRef.current = true;
			setDraggedColumnId(columnId);
			dragStartXRef.current = e.touches[0].clientX;

			const columnEl = (e.target as HTMLElement).closest('[data-column-id]');
			if (columnEl) {
				draggedElementRef.current = columnEl as HTMLDivElement;
				(columnEl as HTMLDivElement).style.transition = 'none';
				(columnEl as HTMLDivElement).style.zIndex = '50';
				(columnEl as HTMLDivElement).style.pointerEvents = 'none';
				(columnEl as HTMLDivElement).style.opacity = '0.85';
				(columnEl as HTMLDivElement).style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)';
			}
			document.body.style.userSelect = 'none';
		},
		[isFacilitator],
	);

	const handleColumnDrop = useCallback(
		(targetColumnId: string) => {
			cleanupDrag();
			setDragOverColumnId(null);
			isDraggingRef.current = false;

			if (!isFacilitator || !draggedColumnId || draggedColumnId === targetColumnId) {
				setDraggedColumnId(null);
				return;
			}

			const draggedIndex = board?.columns.findIndex((col) => col.id === draggedColumnId);
			const targetIndex = board?.columns.findIndex((col) => col.id === targetColumnId);

			if (
				draggedIndex === undefined ||
				targetIndex === undefined ||
				draggedIndex === -1 ||
				targetIndex === -1
			) {
				setDraggedColumnId(null);
				return;
			}

			// Save current scroll position before state update
			if (scrollContainerRef.current) {
				pendingScrollRestoreRef.current = scrollContainerRef.current.scrollLeft;
			}

			// Send the reorder request via WebSocket
			reorderColumn(draggedColumnId, targetIndex);

			// Optimistically update local state
			setBoard((prev) => {
				if (!prev) return prev;
				const newColumns = [...prev.columns];
				const [movedColumn] = newColumns.splice(draggedIndex, 1);
				newColumns.splice(targetIndex, 0, movedColumn);
				return {
					...prev,
					columns: newColumns.map((col, index) => ({ ...col, order: index })),
				};
			});

			setDraggedColumnId(null);
		},
		[isFacilitator, draggedColumnId, board?.columns, reorderColumn, cleanupDrag],
	);

	// Global mouse handlers for column drag
	useEffect(() => {
		if (!draggedColumnId) return undefined;

		const handleMouseMove = (e: MouseEvent) => {
			if (!isDraggingRef.current || !draggedElementRef.current) return;
			const deltaX = e.clientX - dragStartXRef.current;
			draggedElementRef.current.style.transform = `translateX(${deltaX}px)`;
		};

		const handleMouseUp = () => {
			if (draggedColumnId && dragOverColumnId && isDraggingRef.current) {
				handleColumnDrop(dragOverColumnId);
			} else if (draggedColumnId) {
				// Cancel drag if not dropped on a valid target
				cleanupDrag();
				isDraggingRef.current = false;
				setDraggedColumnId(null);
				setDragOverColumnId(null);
			}
		};

		const handleTouchMove = (e: TouchEvent) => {
			if (!isDraggingRef.current || !draggedElementRef.current) return;
			const touch = e.touches[0];
			const deltaX = touch.clientX - dragStartXRef.current;
			draggedElementRef.current.style.transform = `translateX(${deltaX}px)`;

			// Find which column the touch point is currently over
			const el = document.elementFromPoint(touch.clientX, touch.clientY);
			const columnEl = el?.closest('[data-column-id]');
			const overColumnId = columnEl?.getAttribute('data-column-id') ?? null;
			if (overColumnId && overColumnId !== draggedColumnId) {
				setDragOverColumnId(overColumnId);
			} else if (!overColumnId) {
				setDragOverColumnId(null);
			}
		};

		const handleTouchEnd = () => {
			if (draggedColumnId && dragOverColumnId && isDraggingRef.current) {
				handleColumnDrop(dragOverColumnId);
			} else if (draggedColumnId) {
				cleanupDrag();
				isDraggingRef.current = false;
				setDraggedColumnId(null);
				setDragOverColumnId(null);
			}
		};

		document.addEventListener('mousemove', handleMouseMove);
		document.addEventListener('mouseup', handleMouseUp);
		document.addEventListener('touchmove', handleTouchMove, { passive: false });
		document.addEventListener('touchend', handleTouchEnd);
		return () => {
			document.removeEventListener('mousemove', handleMouseMove);
			document.removeEventListener('mouseup', handleMouseUp);
			document.removeEventListener('touchmove', handleTouchMove);
			document.removeEventListener('touchend', handleTouchEnd);
		};
	}, [draggedColumnId, dragOverColumnId, handleColumnDrop, cleanupDrag]);

	// Restore scroll position after column reorder (runs before paint to prevent flash)
	useLayoutEffect(() => {
		if (pendingScrollRestoreRef.current !== null && scrollContainerRef.current) {
			scrollContainerRef.current.scrollLeft = pendingScrollRestoreRef.current;
			pendingScrollRestoreRef.current = null;
		}
	}, [board?.columns]);

	// Calculate if votes should be hidden (blind voting)
	const shouldHideVotes = retro?.isBlindVoting ?? false;

	// Memoize derived state to prevent recalculation (AGENTS.md 5.1)
	const draftCards = useMemo(
		() => cards.filter((c) => !c.published && c.authorId === user?.id),
		[cards, user?.id],
	);

	const publishedCards = useMemo(() => cards.filter((c) => c.published), [cards]);

	// Publish handlers - defined after publishedCards
	const handlePublishCard = useCallback(
		(cardId: string, targetColumnId: string) => {
			// Publish a draft card to a specific column
			moveCard(
				cardId,
				targetColumnId,
				publishedCards.filter((c) => c.columnId === targetColumnId).length,
			);
		},
		[moveCard, publishedCards],
	);

	const handlePublishAll = useCallback(
		(cardIds: string[], targetColumnId: string) => {
			// Publish all draft cards to the target column
			const targetColumnCards = publishedCards.filter((c) => c.columnId === targetColumnId);
			cardIds.forEach((cardId, index) => {
				moveCard(cardId, targetColumnId, targetColumnCards.length + index);
			});
		},
		[moveCard, publishedCards],
	);

	// Build user color map for consistent card colors per user
	const userColorMap = useMemo(() => {
		const userIds = [...new Set(cards.map((c) => c.authorId))];
		return buildUserColorMap(userIds);
	}, [cards]);

	// Build author names map for displaying card authors (AGENTS.md 7.2)
	const authorNamesMap = useMemo(() => {
		const map = new Map<string, string>();
		participants.forEach((participant) => {
			map.set(participant.userId, participant.name);
		});
		return map;
	}, [participants]);

	// Get current user's color
	const currentUserColor = useMemo(() => {
		if (!user?.id) return undefined;
		return userColorMap.get(user.id) || getUserColor(user.id);
	}, [user?.id, userColorMap]);

	// Memoize userVoteIds array to prevent recreation (AGENTS.md 5.4)
	const userVoteIds = useMemo(
		() => (Array.isArray(userVotes) ? userVotes.map((v) => v.cardId) : []),
		[userVotes],
	);

	// Build groups map for efficient lookup
	const groupsByColumn = useMemo(() => {
		const map = new Map<string, Map<string, Card[]>>();
		publishedCards.forEach((card) => {
			if (!map.has(card.columnId)) {
				map.set(card.columnId, new Map());
			}
			const columnGroups = map.get(card.columnId)!;
			if (card.groupId) {
				const groupCards = columnGroups.get(card.groupId) || [];
				groupCards.push(card);
				columnGroups.set(card.groupId, groupCards);
			}
		});
		return map;
	}, [publishedCards]);

	// Build index map for efficient card lookup by column (AGENTS.md 7.2)
	const cardsByColumn = useMemo(() => {
		const map = new Map<string, Card[]>();
		publishedCards.forEach((card) => {
			const columnCards = map.get(card.columnId) || [];
			columnCards.push(card);
			map.set(card.columnId, columnCards);
		});
		return map;
	}, [publishedCards]);

	// Filter cards based on search and filter criteria
	const filteredCardsByColumn = useMemo(() => {
		const map = new Map<string, Card[]>();

		cardsByColumn.forEach((columnCards, columnId) => {
			// If a specific column is selected and this isn't it, skip
			if (filters.selectedColumn && filters.selectedColumn !== columnId) {
				map.set(columnId, []);
				return;
			}

			const filtered = columnCards.filter((card) => {
				// Filter by search query (content)
				if (filters.searchQuery) {
					const query = filters.searchQuery.toLowerCase();
					if (!card.content.toLowerCase().includes(query)) {
						return false;
					}
				}

				// Filter by author
				if (filters.selectedAuthor && card.authorId !== filters.selectedAuthor) {
					return false;
				}

				// Filter by minimum votes
				if (filters.minVotes !== null) {
					const cardVotes = voteSummary[card.id] || 0;
					if (cardVotes < filters.minVotes) {
						return false;
					}
				}

				return true;
			});

			map.set(columnId, filtered);
		});

		return map;
	}, [cardsByColumn, filters, voteSummary]);

	// Calculate total and filtered card counts for the filter UI
	const { totalCardCount, filteredCardCount } = useMemo(() => {
		let total = 0;
		let filtered = 0;
		cardsByColumn.forEach((cards) => {
			total += cards.length;
		});
		filteredCardsByColumn.forEach((cards) => {
			filtered += cards.length;
		});
		return { totalCardCount: total, filteredCardCount: filtered };
	}, [cardsByColumn, filteredCardsByColumn]);

	// Build authors list for filter
	const authorsList = useMemo(() => {
		const authors = new Map<string, { id: string; name: string }>();
		participants.forEach((p) => {
			authors.set(p.userId, { id: p.userId, name: p.name });
		});
		return Array.from(authors.values());
	}, [participants]);

	// Build draft cards per column (for Private Sections)
	const draftsByColumn = useMemo(() => {
		const map = new Map<string, Card[]>();
		// Filter draft cards by their columnId for each column
		board?.columns.forEach((column) => {
			map.set(
				column.id,
				draftCards.filter((c) => c.columnId === column.id),
			);
		});
		return map;
	}, [draftCards, board?.columns]);

	if (isLoading) {
		return <BoardSkeleton />;
	}

	// If retrospective requires auth or is not public, show private page
	if (!isAuthenticated && (requiresAuth || (retro && !retro.isPublic))) {
		return (
			<div
				className="min-h-screen flex items-center justify-center px-4"
				style={{ background: 'var(--color-background)' }}
			>
				<div className="text-center max-w-md">
					<div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
						<Lock className="w-10 h-10 text-[var(--color-primary)]" />
					</div>
					<h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">
						Private Retrospective
					</h1>
					<p className="text-[var(--color-text-secondary)] mb-6">
						This retrospective is private. Sign in to participate or create an account to get
						started.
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

	// If user is viewing a public retro but not authenticated, show join options
	if (!isAuthenticated && retro && retro.isPublic && !isJoiningAsAnonymous) {
		return (
			<div
				className="min-h-screen flex items-center justify-center px-4"
				style={{ background: 'var(--color-background)' }}
			>
				<div className="text-center max-w-md">
					<div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[var(--card-mint-bg)] flex items-center justify-center">
						<Globe className="w-10 h-10 text-[var(--card-mint-text)]" />
					</div>
					<h1 className="text-3xl font-semibold text-[var(--color-text-primary)] mb-2 heading">
						Join the conversation
					</h1>
					<p className="text-[var(--color-text-secondary)] mb-2">
						You&apos;ve been invited to participate in a retrospective
					</p>
					<p className="text-lg font-medium text-[var(--color-text-primary)] mb-6">
						&ldquo;{retro.title}&rdquo;
					</p>
					<div className="flex flex-col gap-3">
						<Button
							onClick={() => setIsJoiningAsAnonymous(true)}
							leftIcon={<Globe className="w-4 h-4" />}
						>
							Join as Guest
						</Button>
						<div className="text-sm text-[var(--color-text-muted)] my-2">or</div>
						<Link href="/login" className="w-full">
							<Button variant="secondary" fullWidth leftIcon={<LogIn className="w-4 h-4" />}>
								Sign In
							</Button>
						</Link>
					</div>
				</div>
			</div>
		);
	}

	// Anonymous name entry form
	if (isJoiningAsAnonymous) {
		return (
			<div
				className="min-h-screen flex items-center justify-center px-4"
				style={{ background: 'var(--color-background)' }}
			>
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="text-center max-w-md w-full"
				>
					{/* Illustration */}
					<div className="mb-6 flex justify-center">
						<TwoPeopleWaving className="w-28 h-24" />
					</div>

					<h1 className="text-2xl font-semibold text-[var(--color-text-primary)] mb-2 heading">
						Almost there!
					</h1>
					<p className="text-[var(--color-text-secondary)] mb-6">
						Pick a display name and you&apos;re in.
					</p>
					<div className="space-y-4">
						<input
							type="text"
							placeholder="Your display name"
							value={anonymousName}
							onChange={(e) => setAnonymousName(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter') {
									void handleAnonymousLogin();
								}
							}}
							className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
							autoFocus
						/>
						<div className="flex gap-3">
							<Button
								variant="secondary"
								onClick={() => setIsJoiningAsAnonymous(false)}
								className="flex-1"
							>
								Back
							</Button>
							<Button onClick={() => void handleAnonymousLogin()} className="flex-1">
								Join
							</Button>
						</div>
					</div>
				</motion.div>
			</div>
		);
	}

	if (error || !retro || !board) {
		return (
			<div
				className="min-h-screen flex items-center justify-center"
				style={{ background: 'var(--color-background)' }}
			>
				<div className="text-center">
					<div
						className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center"
						style={{ backgroundColor: '#fee2e2' }}
					>
						<span className="text-4xl">😕</span>
					</div>
					<h3 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
						{error || 'Retrospective not found'}
					</h3>
					<Link
						href="/"
						className="inline-flex items-center gap-2 mt-4 px-6 py-3 rounded-xl font-semibold text-white transition-all"
						style={{
							backgroundColor: 'var(--color-primary)',
						}}
					>
						← Back to home
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div
			className="h-screen flex flex-col overflow-hidden"
			style={{ background: 'var(--color-background)' }}
		>
			<RetroHeader
				title={retro.title}
				workspaceId={retro.workspaceId}
				participants={participants}
				isFacilitator={isFacilitator}
				canControlTimer={isFacilitator || retro.allowParticipantTimers}
				isTimerRunning={isTimerRunning}
				isTimerPaused={isTimerPaused}
				timerSeconds={timerSeconds}
				timerPausedSeconds={timerPausedSeconds}
				onStartTimer={(duration) => startTimer(duration)}
				onPauseTimer={() => pauseTimer()}
				onResumeTimer={() => resumeTimer()}
				onStopTimer={() => stopTimer()}
				onSettingsClick={() => setShowSettings(true)}
				userName={user?.name}
				onLogout={() => void logout()}
				isPublic={retro?.isPublic}
				retroId={retro?.id}
				isCompleted={retro?.isCompleted}
				isDemo={retro?.isDemo}
				actionItems={actionItems}
				onActionItemsClick={() => setShowActionItems(true)}
				actionItemsOpen={showActionItems}
			/>

			{/* Settings Modal */}
			{retro && isAuthenticated && (
				<RetroSettingsModal
					retro={retro}
					boardColumns={board?.columns || []}
					isOpen={showSettings}
					onClose={() => setShowSettings(false)}
					onSave={(settings) => void handleSaveSettings(settings)}
					workspaceId={retro.workspaceId}
				/>
			)}

			{/* Card Templates Modal */}
			{isAuthenticated && (
				<CardTemplates
					isOpen={showTemplates}
					onClose={() => setShowTemplates(false)}
					onSelectTemplate={handleSelectTemplate}
				/>
			)}

			{/* Main content */}
			<main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4 pb-2 overflow-hidden w-full flex flex-col">
				{/* Search and Filter Bar - Only show if enabled in settings */}
				{retro?.enableSearchFilter && (
					<div className="mb-4 flex-shrink-0">
						<CardSearchFilter
							authors={authorsList}
							columns={board?.columns.map((c) => ({ id: c.id, title: c.title })) || []}
							onFilterChange={setFilters}
							totalCards={totalCardCount}
							filteredCards={filteredCardCount}
						/>
					</div>
				)}

				{/* Published Cards - Horizontal scroll on all sizes, ~1.2 columns visible on mobile */}
				<div
					ref={scrollContainerRef}
					className={`flex flex-row gap-6 flex-1 overflow-x-auto overflow-y-hidden pb-2${draggedColumnId ? '' : ' snap-x snap-mandatory'}`}
				>
					{board.columns.map((column) => (
						<div
							key={column.id}
							data-column-id={column.id}
							className={`flex-shrink-0 w-[80vw] md:w-[350px] lg:w-[400px] transition-all duration-200 ${
								!draggedColumnId ? 'snap-start' : ''
							} ${
								dragOverColumnId === column.id && draggedColumnId !== column.id
									? 'scale-[1.02]'
									: ''
							}`}
							style={
								dragOverColumnId === column.id && draggedColumnId !== column.id
									? {
											boxShadow: '0 0 0 3px var(--color-primary)',
											borderRadius: 'var(--radius-lg)',
										}
									: undefined
							}
							onMouseEnter={() => {
								if (draggedColumnId && draggedColumnId !== column.id) {
									setDragOverColumnId(column.id);
								}
							}}
							onMouseLeave={() => {
								if (draggedColumnId) {
									setDragOverColumnId(null);
								}
							}}
						>
							<RetroColumn
								id={column.id}
								title={column.title}
								description={column.description}
								color={column.color}
								icon={column.icon}
								cards={filteredCardsByColumn.get(column.id) || []}
								draftCards={draftsByColumn.get(column.id) || []}
								onCreateCard={handleCreateCard}
								onUpdateCard={handleUpdateCard}
								onDeleteCard={handleDeleteCard}
								onMoveCard={handleMoveCard}
								onGroupCards={handleGroupCards}
								onUngroupCard={handleUngroupCard}
								onPublishCard={handlePublishCard}
								onPublishAll={handlePublishAll}
								onVote={handleVote}
								onAddReaction={handleAddReaction}
								onRemoveReaction={handleRemoveReaction}
								onUpdateColumn={handleUpdateColumn}
								onDeleteColumn={(columnId) => void handleDeleteColumn(columnId)}
								showDragHandle={isFacilitator}
								onDragHandleMouseDown={(e) => handleColumnDragStart(column.id, e)}
								onDragHandleTouchStart={(e) => handleColumnTouchStart(column.id, e)}
								votes={voteSummary}
								userVotes={userVoteIds}
								canWrite={canWrite}
								canVote={canVote}
								canReact={retro?.enableReactions && isAuthenticated}
								shouldHideVotes={shouldHideVotes}
								isFacilitator={isFacilitator}
								userColor={currentUserColor}
								groupsMap={groupsByColumn.get(column.id) || new Map()}
								authorNamesMap={authorNamesMap}
								userColorMap={userColorMap}
								reactions={reactionSummary}
								userReactions={userReactions}
								draggingColumnId={draggedColumnId}
							/>
						</div>
					))}

					{/* Add Column Card */}
					{isAuthenticated && (
						<motion.div
							className="flex-shrink-0 w-[80vw] md:w-[350px] lg:w-[400px] snap-start h-full"
							initial={{ opacity: 0, scale: 0.95 }}
							animate={{ opacity: 1, scale: 1 }}
							transition={{ delay: 0.1 }}
						>
							<button
								onClick={() => void handleAddColumn()}
								className="w-full h-full rounded-2xl border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] transition-all duration-200 flex flex-col items-center justify-center gap-4 group"
							>
								<div className="w-16 h-16 rounded-full bg-[var(--color-surface)] group-hover:bg-[var(--color-primary-light)] flex items-center justify-center transition-colors">
									<Plus className="w-8 h-8 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors" />
								</div>
								<div className="text-center">
									<p className="font-semibold text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors">
										Click to create column
									</p>
									<p className="text-sm text-[var(--color-text-muted)] mt-1">
										Add a new column to your board
									</p>
								</div>
							</button>
						</motion.div>
					)}
				</div>

				{/* Action Items Side Nav */}
				<ActionItemsSideNav
					isOpen={showActionItems}
					onClose={() => setShowActionItems(false)}
					actionItems={actionItems}
					participants={participants}
					onCreateActionItem={wsCreateActionItem}
					onUpdateActionItem={wsUpdateActionItem}
					onDeleteActionItem={wsDeleteActionItem}
					workspaceId={retro.workspaceId}
					canEdit={isAuthenticated}
				/>

				{/* Footer */}
				<footer className="mt-auto pt-2 pb-1 text-center text-xs text-[var(--color-text-muted)]">
					<span>Developed with ❤️ by </span>
					<a
						href="https://runtimebug.com"
						target="_blank"
						rel="noopener noreferrer"
						className="text-[var(--color-primary)] hover:underline font-medium"
					>
						runtimebug
					</a>
				</footer>
			</main>

			{/* Keyboard shortcuts overlay */}
			{showShortcuts && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
					onClick={() => setShowShortcuts(false)}
				>
					<div
						className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl max-w-sm w-full mx-4"
						onClick={(e) => e.stopPropagation()}
					>
						<h3 className="text-lg font-semibold text-[var(--color-text)] mb-4">
							Keyboard Shortcuts
						</h3>
						<div className="space-y-2 text-sm text-[var(--color-text-secondary)]">
							{[
								['Ctrl/⌘ + Z', 'Undo last action'],
								['Ctrl/⌘ + Shift + Z', 'Redo last action'],
								['N', 'New card'],
								['T', 'Open templates'],
								['?', 'Toggle this panel'],
							].map(([key, desc]) => (
								<div key={key} className="flex justify-between gap-4">
									<kbd className="px-2 py-0.5 rounded bg-[var(--color-background)] border border-[var(--color-border)] font-mono text-xs">
										{key}
									</kbd>
									<span>{desc}</span>
								</div>
							))}
						</div>
						<p className="mt-4 text-xs text-[var(--color-text-muted)]">
							Shortcuts are disabled while typing in inputs.
						</p>
					</div>
				</div>
			)}
		</div>
	);
}
