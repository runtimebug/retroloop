import type { ActionItemStatus } from '../../enums';

export interface UpdateActionItemDto {
	content?: string;
	assigneeId?: string | null;
	status?: ActionItemStatus;
	dueDate?: string | null;
}
