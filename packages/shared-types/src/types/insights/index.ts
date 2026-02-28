export interface WordCloudItem {
	word: string;
	count: number;
}

export interface SentimentTrendPoint {
	date: string;
	retrospectiveId: string;
	retrospectiveTitle: string;
	positiveCards: number;
	negativeCards: number;
	neutralCards: number;
	sentimentScore: number;
}

export interface ActionItemStats {
	total: number;
	completed: number;
	inProgress: number;
	open: number;
	completionRate: number;
}

export interface TopTopic {
	topic: string;
	mentions: number;
	cardIds: string[];
}

export interface RetrospectiveActivity {
	retrospectiveId: string;
	title: string;
	date: string;
	cardCount: number;
	voteCount: number;
	participantCount: number;
}

export interface WorkspaceInsights {
	workspaceId: string;
	period: {
		start: string;
		end: string;
	};
	summary: {
		totalRetrospectives: number;
		totalCards: number;
		totalVotes: number;
		uniqueParticipants: number;
	};
	wordCloud: WordCloudItem[];
	sentimentTrend: SentimentTrendPoint[];
	actionItemStats: ActionItemStats;
	topTopics: TopTopic[];
	activity: RetrospectiveActivity[];
}

export interface InsightsQueryParams {
	startDate?: string;
	endDate?: string;
	limit?: number;
}
