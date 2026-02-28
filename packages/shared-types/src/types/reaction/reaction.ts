import type { BaseEntity } from '../common';

export interface Reaction extends BaseEntity {
	userId: string;
	cardId: string;
	retrospectiveId: string;
	emoji: string;
}

export interface ReactionSummary {
	cardId: string;
	emoji: string;
	count: number;
}

export interface UserReaction {
	cardId: string;
	emoji: string;
}
