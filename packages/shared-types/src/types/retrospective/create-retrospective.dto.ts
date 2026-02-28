export interface CreateRetrospectiveDto {
	title: string;
	description?: string;
	workspaceId: string;
	templateId?: string;
	maxCardsPerUser?: number;
	maxVotesPerUser?: number;
	maxVotesPerCard?: number;
	timerDuration?: number;
	isBlindVoting?: boolean;
}
