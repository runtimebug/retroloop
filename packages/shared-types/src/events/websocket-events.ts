import type { Card } from '../types/card';
import type { Retrospective } from '../types/retrospective';
import type { ActionItem } from '../types/action-item';
import type { ActionItemStatus } from '../enums';
import type { ColumnIcon } from '../types/board/board-column';

// Participant info for presence
export interface ParticipantInfo {
	userId: string;
	name: string;
	avatarUrl?: string;
	role: string;
	isOnline: boolean;
}

// Client to Server Events
export interface ClientToServerEvents {
	'retro:join': (retroId: string) => void;
	'retro:leave': (retroId: string) => void;
	'card:create': (data: { content: string; columnId: string; retroId: string }) => void;
	'card:update': (data: {
		cardId: string;
		content?: string;
		columnId?: string;
		order?: number;
		retroId: string;
		version: number;
	}) => void;
	'card:delete': (data: { cardId: string; retroId: string }) => void;
	'card:move': (data: { cardId: string; columnId: string; order: number; retroId: string }) => void;
	'card:group': (data: { cardId: string; targetCardId: string; retroId: string }) => void;
	'card:ungroup': (data: { cardId: string; retroId: string }) => void;
	'column:update': (data: {
		columnId: string;
		title: string;
		description?: string;
		color?: string;
		icon?: ColumnIcon;
		retroId: string;
	}) => void;
	'column:reorder': (data: { columnId: string; newOrder: number; retroId: string }) => void;
	'vote:add': (data: { cardId: string; retroId: string }) => void;
	'vote:remove': (data: { cardId: string; retroId: string }) => void;
	'timer:start': (data: { retroId: string; duration: number }) => void;
	'timer:pause': (data: { retroId: string }) => void;
	'timer:resume': (data: { retroId: string }) => void;
	'timer:stop': (data: { retroId: string }) => void;
	'reaction:add': (data: { cardId: string; emoji: string; retroId: string }) => void;
	'reaction:remove': (data: { cardId: string; emoji: string; retroId: string }) => void;
	'action-item:create': (data: {
		content: string;
		retroId: string;
		workspaceId: string;
		cardId?: string;
		assigneeId?: string;
		dueDate?: string;
	}) => void;
	'action-item:update': (data: {
		actionItemId: string;
		retroId: string;
		content?: string;
		assigneeId?: string | null;
		status?: ActionItemStatus;
		dueDate?: string | null;
	}) => void;
	'action-item:delete': (data: { actionItemId: string; retroId: string }) => void;
}

// Server to Client Events
export interface ServerToClientEvents {
	'retro:joined': (data: { retro: Retrospective; participants: ParticipantInfo[] }) => void;
	'retro:updated': (retro: Partial<Retrospective>) => void;
	'participant:joined': (participant: ParticipantInfo) => void;
	'participant:left': (userId: string) => void;
	'card:created': (card: Card) => void;
	'card:updated': (card: Card) => void;
	'card:deleted': (cardId: string) => void;
	'card:moved': (data: { cardId: string; columnId: string; order: number }) => void;
	'card:grouped': (data: { cardId: string; groupId: string; userId?: string }) => void;
	'card:ungrouped': (data: { cardId: string }) => void;
	'column:updated': (data: {
		columnId: string;
		title: string;
		description?: string;
		color?: string;
		icon?: ColumnIcon;
	}) => void;
	'column:reordered': (data: { columns: { id: string; order: number }[] }) => void;
	'vote:added': (data: { cardId: string; userId: string }) => void;
	'vote:removed': (data: { cardId: string; userId: string }) => void;
	'timer:started': (data: { duration: number; endAt: Date }) => void;
	'timer:paused': (data: { remaining: number }) => void;
	'timer:resumed': (data: { duration: number; endAt: Date }) => void;
	'timer:stopped': () => void;
	'reaction:added': (data: { cardId: string; emoji: string; userId: string }) => void;
	'reaction:removed': (data: { cardId: string; emoji: string; userId: string }) => void;
	'action-item:created': (actionItem: ActionItem) => void;
	'action-item:updated': (actionItem: ActionItem) => void;
	'action-item:deleted': (actionItemId: string) => void;
	'workspace:visibility_changed': (data: { workspaceId: string; isPublic: boolean }) => void;
	'retro:access_revoked': (data: { reason: string }) => void;
	error: (message: string) => void;
}
