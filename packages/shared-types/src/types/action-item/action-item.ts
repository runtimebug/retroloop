import type { BaseEntity } from '../common';
import type { ActionItemStatus } from '../../enums';

export interface ActionItem extends BaseEntity {
	content: string;
	cardId?: string;
	assigneeId?: string;
	retrospectiveId: string;
	workspaceId: string;
	status: ActionItemStatus;
	dueDate?: Date;
	assigneeName?: string;
}
