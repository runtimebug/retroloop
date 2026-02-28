export interface CreateCardDto {
	content: string;
	retrospectiveId: string;
	columnId: string;
	type?: string; // Optional - no longer used, cards are linked to columns via columnId
}
