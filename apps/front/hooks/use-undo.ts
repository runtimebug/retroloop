import { useReducer, useCallback, useRef, useEffect } from 'react';

/**
 * Undo/Redo System Hook
 * Tracks reversible actions with a 30-second undo window
 * Following AGENTS.md best practices for state management
 */

export interface UndoableAction {
	id: string;
	type: 'card:create' | 'card:update' | 'card:delete' | 'card:move';
	timestamp: number;
	undo: () => void | Promise<void>;
	redo: () => void | Promise<void>;
	description: string;
}

interface UndoState {
	past: UndoableAction[];
	future: UndoableAction[];
}

type UndoAction =
	| { type: 'ADD_ACTION'; action: UndoableAction }
	| { type: 'UNDO' }
	| { type: 'REDO' }
	| { type: 'CLEAR_EXPIRED' }
	| { type: 'CLEAR_ALL' };

const UNDO_WINDOW_MS = 30000; // 30 seconds
const MAX_HISTORY_SIZE = 10; // Keep last 10 actions

// Reducer for undo/redo state (AGENTS.md 5.1 - centralized state logic)
function undoReducer(state: UndoState, action: UndoAction): UndoState {
	switch (action.type) {
		case 'ADD_ACTION': {
			// Add new action, clear future (redo stack), limit history size
			const newPast = [...state.past, action.action].slice(-MAX_HISTORY_SIZE);
			return { past: newPast, future: [] };
		}

		case 'UNDO': {
			if (state.past.length === 0) return state;
			const actionToUndo = state.past[state.past.length - 1];
			const newPast = state.past.slice(0, -1);
			const newFuture = [actionToUndo, ...state.future];
			return { past: newPast, future: newFuture };
		}

		case 'REDO': {
			if (state.future.length === 0) return state;
			const actionToRedo = state.future[0];
			const newFuture = state.future.slice(1);
			const newPast = [...state.past, actionToRedo];
			return { past: newPast, future: newFuture };
		}

		case 'CLEAR_EXPIRED': {
			const now = Date.now();
			const validPast = state.past.filter((action) => now - action.timestamp < UNDO_WINDOW_MS);
			return { ...state, past: validPast };
		}

		case 'CLEAR_ALL': {
			return { past: [], future: [] };
		}

		default:
			return state;
	}
}

export function useUndo() {
	const [state, dispatch] = useReducer(undoReducer, { past: [], future: [] });
	const cleanupTimerRef = useRef<NodeJS.Timeout | null>(null);

	// Cleanup expired actions periodically (AGENTS.md 5.6 - narrow dependencies)
	useEffect(() => {
		cleanupTimerRef.current = setInterval(() => {
			dispatch({ type: 'CLEAR_EXPIRED' });
		}, 5000); // Check every 5 seconds

		return () => {
			if (cleanupTimerRef.current) {
				clearInterval(cleanupTimerRef.current);
			}
		};
	}, []);

	// Add an undoable action (AGENTS.md 5.9 - functional setState)
	const addAction = useCallback((action: UndoableAction) => {
		dispatch({ type: 'ADD_ACTION', action });
	}, []);

	// Undo the last action
	const undo = useCallback(async () => {
		const actionToUndo = state.past[state.past.length - 1];
		if (!actionToUndo) return;

		const now = Date.now();
		if (now - actionToUndo.timestamp > UNDO_WINDOW_MS) {
			// Action expired, clear and return
			dispatch({ type: 'CLEAR_EXPIRED' });
			return;
		}

		try {
			await actionToUndo.undo();
			dispatch({ type: 'UNDO' });
		} catch (err) {
			console.error('Failed to undo action:', err);
		}
	}, [state.past]);

	// Redo the last undone action
	const redo = useCallback(async () => {
		const actionToRedo = state.future[0];
		if (!actionToRedo) return;

		try {
			await actionToRedo.redo();
			dispatch({ type: 'REDO' });
		} catch (err) {
			console.error('Failed to redo action:', err);
		}
	}, [state.future]);

	// Clear all history
	const clear = useCallback(() => {
		dispatch({ type: 'CLEAR_ALL' });
	}, []);

	// Get the last action (for displaying in UI)
	const lastAction = state.past[state.past.length - 1];
	const canUndo = state.past.length > 0;
	const canRedo = state.future.length > 0;

	return {
		addAction,
		undo,
		redo,
		clear,
		canUndo,
		canRedo,
		lastAction,
		historySize: state.past.length,
	};
}
