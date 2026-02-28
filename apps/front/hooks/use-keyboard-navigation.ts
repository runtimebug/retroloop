import { useEffect, useCallback, useState } from 'react';

/**
 * Keyboard Navigation Hook
 * Provides comprehensive keyboard shortcuts for retro board navigation
 * Following AGENTS.md accessibility best practices
 */

export interface KeyboardNavigationOptions {
	onUndo?: () => void;
	onRedo?: () => void;
	onCreate?: () => void;
	onOpenTemplates?: () => void;
	canUndo?: boolean;
	canRedo?: boolean;
}

export function useKeyboardNavigation({
	onUndo,
	onRedo,
	onCreate,
	onOpenTemplates,
	canUndo = false,
	canRedo = false,
}: KeyboardNavigationOptions) {
	const [isEnabled, setIsEnabled] = useState(true);

	// Handle keyboard shortcuts (AGENTS.md 5.9 - useCallback for event handlers)
	const handleKeyDown = useCallback(
		(e: KeyboardEvent) => {
			// Don't trigger shortcuts if user is typing in an input/textarea
			const target = e.target as HTMLElement;
			const isTyping =
				target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

			if (!isEnabled) return;

			// Undo: Cmd/Ctrl + Z
			if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey && !isTyping) {
				e.preventDefault();
				if (canUndo && onUndo) {
					onUndo();
				}
				return;
			}

			// Redo: Cmd/Ctrl + Shift + Z
			if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'z' && !isTyping) {
				e.preventDefault();
				if (canRedo && onRedo) {
					onRedo();
				}
				return;
			}

			// Create new card: N key (when not typing)
			if (e.key === 'n' && !isTyping && !e.metaKey && !e.ctrlKey) {
				e.preventDefault();
				if (onCreate) {
					onCreate();
				}
				return;
			}

			// Open templates: T key (when not typing)
			if (e.key === 't' && !isTyping && !e.metaKey && !e.ctrlKey) {
				e.preventDefault();
				if (onOpenTemplates) {
					onOpenTemplates();
				}
				return;
			}

			// Help: ? key (when not typing)
			if (e.key === '?' && !isTyping && !e.metaKey && !e.ctrlKey) {
				e.preventDefault();
				showKeyboardShortcuts();
				return;
			}
		},
		[isEnabled, canUndo, canRedo, onUndo, onRedo, onCreate, onOpenTemplates],
	);

	const [showShortcuts, setShowShortcuts] = useState(false);

	const showKeyboardShortcuts = useCallback(() => {
		setShowShortcuts((prev) => !prev);
	}, []);

	useEffect(() => {
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [handleKeyDown]);

	return {
		isEnabled,
		setIsEnabled,
		showShortcuts,
		setShowShortcuts,
		showKeyboardShortcuts,
	};
}
