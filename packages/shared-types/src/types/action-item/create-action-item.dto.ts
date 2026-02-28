export interface CreateActionItemDto {
	content: string;
	retrospectiveId: string;
	workspaceId: string;
	cardId?: string;
	assigneeId?: string;
	dueDate?: string;
}
