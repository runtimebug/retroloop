import type { BaseEntity } from '../common';

export interface Card extends BaseEntity {
	content: string;
	authorId: string;
	retrospectiveId: string;
	columnId: string;
	type: string;
	order: number;
	groupId?: string; // For grouped cards
	published: boolean; // False when in draft, true when published to board
	version: number; // Optimistic locking version counter
}
