import type { BaseEntity } from '../common';

export interface Vote extends BaseEntity {
	userId: string;
	cardId: string;
	retrospectiveId: string;
}
