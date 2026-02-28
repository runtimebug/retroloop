'use client';

import {
	createContext,
	useContext,
	useEffect,
	useState,
	useCallback,
	useRef,
	type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
	ClientToServerEvents,
	ServerToClientEvents,
	Retrospective,
	ParticipantInfo,
	ColumnIcon,
	ActionItemStatus,
} from '@retro/shared-types';
import { apiClient } from '../lib/api-client';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Narrowed on/off signatures that resolve correctly with generic type parameters */
type TypedSocketOn = <E extends keyof ServerToClientEvents>(
	event: E,
	handler: ServerToClientEvents[E],
) => TypedSocket;

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

interface WebSocketContextType {
	socket: TypedSocket | null;
	isConnected: boolean;
	connectionState: ConnectionState;
	reconnectAttempt: number;
	currentRetroId: string | null;
	participants: ParticipantInfo[];
	isTimerRunning: boolean;
	isTimerPaused: boolean;
	timerSeconds: number;
	timerPausedSeconds: number;
	isAuthenticated: boolean;
	joinRetro: (retroId: string) => void;
	leaveRetro: () => void;
	createCard: (content: string, columnId: string) => void;
	updateCard: (cardId: string, content: string, version: number) => void;
	deleteCard: (cardId: string) => void;
	moveCard: (cardId: string, columnId: string, order: number) => void;
	groupCards: (draggedCardId: string, targetCardId: string) => void;
	ungroupCards: (cardId: string) => void;
	updateColumn: (
		columnId: string,
		title: string,
		description?: string,
		color?: string,
		icon?: ColumnIcon,
	) => void;
	reorderColumn: (columnId: string, newOrder: number) => void;
	addVote: (cardId: string) => void;
	removeVote: (cardId: string) => void;
	addReaction: (cardId: string, emoji: string) => void;
	removeReaction: (cardId: string, emoji: string) => void;
	createActionItem: (data: {
		content: string;
		workspaceId: string;
		cardId?: string;
		assigneeId?: string;
		dueDate?: string;
	}) => void;
	updateActionItem: (data: {
		actionItemId: string;
		content?: string;
		assigneeId?: string | null;
		status?: ActionItemStatus;
		dueDate?: string | null;
	}) => void;
	deleteActionItem: (actionItemId: string) => void;
	startTimer: (duration: number) => void;
	pauseTimer: () => void;
	resumeTimer: () => void;
	stopTimer: () => void;
	on: <E extends keyof ServerToClientEvents>(
		event: E,
		handler: ServerToClientEvents[E],
	) => () => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

// Custom hook to track auth state
function useAuthState(): boolean {
	const [isAuthenticated, setIsAuthenticated] = useState(false);

	useEffect(() => {
		if (typeof window === 'undefined') return;

		// Check initial auth state by trying to fetch profile
		const checkAuth = async () => {
			try {
				await apiClient.getProfile();
				setIsAuthenticated(true);
			} catch {
				setIsAuthenticated(false);
			}
		};

		void checkAuth();

		// Listen for auth state changes
		const handleAuthChange = () => {
			void checkAuth();
		};

		window.addEventListener('auth:tokenChanged', handleAuthChange);

		return () => {
			window.removeEventListener('auth:tokenChanged', handleAuthChange);
		};
	}, []);

	return isAuthenticated;
}

export function WebSocketProvider({ children }: { children: ReactNode }) {
	const [socket, setSocket] = useState<TypedSocket | null>(null);
	const [isConnected, setIsConnected] = useState(false);
	const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
	const [reconnectAttempt, setReconnectAttempt] = useState(0);
	const [currentRetroId, setCurrentRetroId] = useState<string | null>(null);
	const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
	const [isTimerRunning, setIsTimerRunning] = useState(false);
	const [isTimerPaused, setIsTimerPaused] = useState(false);
	const [timerSeconds, setTimerSeconds] = useState(0);
	const [timerPausedSeconds, setTimerPausedSeconds] = useState(0);
	const timerEndAtRef = useRef<Date | null>(null);
	const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
	const isAuthenticated = useAuthState();
	const hasJoinedRetroRef = useRef(false);
	const socketRef = useRef<TypedSocket | null>(null);
	const currentRetroIdRef = useRef(currentRetroId);

	useEffect(() => {
		currentRetroIdRef.current = currentRetroId;
	}, [currentRetroId]);

	// Helper to clear timer interval
	const clearTimerInterval = useCallback(() => {
		if (timerIntervalRef.current) {
			clearInterval(timerIntervalRef.current);
			timerIntervalRef.current = null;
		}
	}, []);

	// Helper to start local timer countdown
	const startLocalTimer = useCallback(
		(endAt: Date) => {
			clearTimerInterval();
			timerEndAtRef.current = endAt;

			const updateRemaining = () => {
				const remaining = Math.ceil((endAt.getTime() - Date.now()) / 1000);
				if (remaining <= 0) {
					setTimerSeconds(0);
					setIsTimerRunning(false);
					clearTimerInterval();
				} else {
					setTimerSeconds(remaining);
				}
			};

			// Initial update
			updateRemaining();

			// Update every second
			timerIntervalRef.current = setInterval(updateRemaining, 1000);
		},
		[clearTimerInterval],
	);

	// Initialize socket connection
	useEffect(() => {
		if (!isAuthenticated) {
			if (socketRef.current) {
				socketRef.current.close();
				socketRef.current = null;
			}
			return;
		}

		// Don't recreate socket if already connected
		if (socketRef.current?.connected) {
			return;
		}

		const demoToken = sessionStorage.getItem('demo_token');
		const newSocket: TypedSocket = io(WS_URL, {
			withCredentials: true,
			autoConnect: true,
			reconnection: true,
			reconnectionAttempts: 20,
			reconnectionDelay: 1000,
			reconnectionDelayMax: 10000,
			...(demoToken ? { auth: { token: demoToken } } : {}),
		}) as TypedSocket;

		socketRef.current = newSocket;

		newSocket.on('connect', () => {
			setSocket(newSocket);
			setIsConnected(true);
			setConnectionState('connected');
			setReconnectAttempt(0);

			// Re-join retro if we were previously in one
			if (currentRetroIdRef.current && !hasJoinedRetroRef.current) {
				hasJoinedRetroRef.current = true;
				newSocket.emit('retro:join', currentRetroIdRef.current);
			}
		});

		newSocket.on('disconnect', () => {
			setSocket(null);
			setIsConnected(false);
			setConnectionState('disconnected');
			hasJoinedRetroRef.current = false;
		});

		newSocket.on('connect_error', () => {
			setConnectionState('disconnected');
		});

		// Handle reconnection events using the underlying socket.io client
		newSocket.io.on('reconnect_attempt', (attempt: number) => {
			setConnectionState('reconnecting');
			setReconnectAttempt(attempt);
		});

		newSocket.io.on('reconnect', () => {
			setConnectionState('connected');
			setReconnectAttempt(0);
		});

		newSocket.on(
			'retro:joined',
			(data: { retro: Retrospective; participants: ParticipantInfo[] }) => {
				setParticipants(data.participants);
				// Restore timer state if timer is running
				if (data.retro.timerEndAt) {
					const endTime = new Date(data.retro.timerEndAt).getTime();
					const remaining = Math.ceil((endTime - Date.now()) / 1000);
					if (remaining > 0) {
						setIsTimerRunning(true);
						setIsTimerPaused(false);
						setTimerPausedSeconds(0);
						startLocalTimer(new Date(data.retro.timerEndAt));
					} else {
						setIsTimerRunning(false);
						setIsTimerPaused(false);
						setTimerSeconds(0);
						setTimerPausedSeconds(0);
						clearTimerInterval();
					}
				} else if (data.retro.timerPausedRemaining && data.retro.timerPausedRemaining > 0) {
					// Timer is paused
					setIsTimerRunning(false);
					setIsTimerPaused(true);
					setTimerPausedSeconds(data.retro.timerPausedRemaining);
					setTimerSeconds(0);
					clearTimerInterval();
				} else {
					setIsTimerRunning(false);
					setIsTimerPaused(false);
					setTimerSeconds(0);
					setTimerPausedSeconds(0);
					clearTimerInterval();
				}
			},
		);

		newSocket.on('participant:joined', (participant: ParticipantInfo) => {
			setParticipants((prev) => [...prev, participant]);
		});

		newSocket.on('participant:left', (userId: string) => {
			setParticipants((prev) => prev.filter((p) => p.userId !== userId));
		});

		newSocket.on('timer:started', (data: { duration: number; endAt: Date }) => {
			setIsTimerRunning(true);
			setIsTimerPaused(false);
			setTimerPausedSeconds(0);
			startLocalTimer(new Date(data.endAt));
		});

		newSocket.on('timer:paused', (data: { remaining: number }) => {
			setIsTimerRunning(false);
			setIsTimerPaused(true);
			setTimerPausedSeconds(data.remaining);
			setTimerSeconds(0);
			clearTimerInterval();
			timerEndAtRef.current = null;
		});

		newSocket.on('timer:resumed', (data: { duration: number; endAt: Date }) => {
			setIsTimerRunning(true);
			setIsTimerPaused(false);
			setTimerPausedSeconds(0);
			startLocalTimer(new Date(data.endAt));
		});

		newSocket.on('timer:stopped', () => {
			setIsTimerRunning(false);
			setIsTimerPaused(false);
			setTimerSeconds(0);
			setTimerPausedSeconds(0);
			clearTimerInterval();
			timerEndAtRef.current = null;
		});

		newSocket.on('error', () => {
			// no-op: error handled by connection state
		});

		// NestJS WsException is delivered on the `exception` event (not `error`).
		// This event is not in ServerToClientEvents so we attach via the underlying socket.
		// Logging it ensures timer or other server rejections are visible in the console
		// rather than silently swallowed.
		(newSocket as Socket).on('exception', (error: unknown) => {
			console.error('[WebSocket] Server exception:', error);
		});

		return () => {
			newSocket.close();
			clearTimerInterval();
		};
	}, [isAuthenticated, startLocalTimer, clearTimerInterval]);

	const joinRetro = useCallback(
		(retroId: string) => {
			if (!socket) return;
			// Reset timer state when joining a new retro
			setIsTimerRunning(false);
			setIsTimerPaused(false);
			setTimerSeconds(0);
			setTimerPausedSeconds(0);
			socket.emit('retro:join', retroId);
			setCurrentRetroId(retroId);
			hasJoinedRetroRef.current = true;
		},
		[socket],
	);

	const leaveRetro = useCallback(() => {
		if (!socket || !currentRetroId) return;
		socket.emit('retro:leave', currentRetroId);
		setCurrentRetroId(null);
		setParticipants([]);
		// Reset timer state when leaving
		setIsTimerRunning(false);
		setIsTimerPaused(false);
		setTimerSeconds(0);
		setTimerPausedSeconds(0);
		clearTimerInterval();
		timerEndAtRef.current = null;
	}, [socket, currentRetroId, clearTimerInterval]);

	const createCard = useCallback(
		(content: string, columnId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('card:create', { content, columnId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const updateCard = useCallback(
		(cardId: string, content: string, version: number) => {
			if (!socket || !currentRetroId) return;
			socket.emit('card:update', { cardId, content, retroId: currentRetroId, version });
		},
		[socket, currentRetroId],
	);

	const deleteCard = useCallback(
		(cardId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('card:delete', { cardId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const moveCard = useCallback(
		(cardId: string, columnId: string, order: number) => {
			if (!socket || !currentRetroId) return;
			socket.emit('card:move', { cardId, columnId, order, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const groupCards = useCallback(
		(draggedCardId: string, targetCardId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('card:group', { cardId: draggedCardId, targetCardId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const ungroupCards = useCallback(
		(cardId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('card:ungroup', { cardId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const updateColumn = useCallback(
		(columnId: string, title: string, description?: string, color?: string, icon?: ColumnIcon) => {
			if (!socket || !currentRetroId) return;
			socket.emit('column:update', {
				columnId,
				title,
				description,
				color,
				icon,
				retroId: currentRetroId,
			});
		},
		[socket, currentRetroId],
	);

	const reorderColumn = useCallback(
		(columnId: string, newOrder: number) => {
			if (!socket || !currentRetroId) return;
			socket.emit('column:reorder', { columnId, newOrder, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const addVote = useCallback(
		(cardId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('vote:add', { cardId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const removeVote = useCallback(
		(cardId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('vote:remove', { cardId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const addReaction = useCallback(
		(cardId: string, emoji: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('reaction:add', { cardId, emoji, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const removeReaction = useCallback(
		(cardId: string, emoji: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('reaction:remove', { cardId, emoji, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const createActionItem = useCallback(
		(data: {
			content: string;
			workspaceId: string;
			cardId?: string;
			assigneeId?: string;
			dueDate?: string;
		}) => {
			if (!socket || !currentRetroId) return;
			socket.emit('action-item:create', { ...data, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const updateActionItem = useCallback(
		(data: {
			actionItemId: string;
			content?: string;
			assigneeId?: string | null;
			status?: ActionItemStatus;
			dueDate?: string | null;
		}) => {
			if (!socket || !currentRetroId) return;
			socket.emit('action-item:update', { ...data, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const deleteActionItem = useCallback(
		(actionItemId: string) => {
			if (!socket || !currentRetroId) return;
			socket.emit('action-item:delete', { actionItemId, retroId: currentRetroId });
		},
		[socket, currentRetroId],
	);

	const startTimer = useCallback(
		(duration: number) => {
			if (!socket || !currentRetroId) return;
			// Do NOT optimistically set timer state here.
			// Timer state will only update when the server confirms via `timer:started`.
			// If the server rejects (e.g. user lost facilitator role), no ghost timer appears.
			socket.emit('timer:start', { retroId: currentRetroId, duration });
		},
		[socket, currentRetroId],
	);

	const pauseTimer = useCallback(() => {
		if (!socket || !currentRetroId) return;
		socket.emit('timer:pause', { retroId: currentRetroId });
	}, [socket, currentRetroId]);

	const resumeTimer = useCallback(() => {
		if (!socket || !currentRetroId) return;
		socket.emit('timer:resume', { retroId: currentRetroId });
	}, [socket, currentRetroId]);

	const stopTimer = useCallback(() => {
		if (!socket || !currentRetroId) return;
		socket.emit('timer:stop', { retroId: currentRetroId });
	}, [socket, currentRetroId]);

	const on = useCallback(
		<E extends keyof ServerToClientEvents>(event: E, handler: ServerToClientEvents[E]) => {
			if (!socket) return () => {};

			(socket.on as TypedSocketOn)(event, handler);
			return () => {
				(socket.off as TypedSocketOn)(event, handler);
			};
		},
		[socket],
	);

	const value = {
		socket,
		isConnected,
		connectionState,
		reconnectAttempt,
		currentRetroId,
		participants,
		isTimerRunning,
		isTimerPaused,
		timerSeconds,
		timerPausedSeconds,
		isAuthenticated,
		joinRetro,
		leaveRetro,
		createCard,
		updateCard,
		deleteCard,
		moveCard,
		groupCards,
		ungroupCards,
		updateColumn,
		reorderColumn,
		addVote,
		removeVote,
		addReaction,
		removeReaction,
		createActionItem,
		updateActionItem,
		deleteActionItem,
		startTimer,
		pauseTimer,
		resumeTimer,
		stopTimer,
		on,
	};

	return <WebSocketContext.Provider value={value}>{children}</WebSocketContext.Provider>;
}

export function useWebSocket(): WebSocketContextType {
	const context = useContext(WebSocketContext);
	if (!context) {
		throw new Error('useWebSocket must be used within a WebSocketProvider');
	}
	return context;
}
