import { Injectable, Inject } from '@nestjs/common';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import Sentiment from 'sentiment';
import * as stopword from 'stopword';
import type {
	WorkspaceInsights,
	WordCloudItem,
	SentimentTrendPoint,
	ActionItemStats,
	TopTopic,
	RetrospectiveActivity,
} from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import { cards, retrospectives, actionItems, votes } from '../../database/schema';

// Use comprehensive stopword list from 'stopword' package
// This provides ~600 English stop words based on research (ISO 639-2 code: 'eng')
const STOP_WORDS = new Set(stopword.eng);

interface InsightsQueryParams {
	startDate?: Date;
	endDate?: Date;
}

@Injectable()
export class InsightsService {
	private sentimentAnalyzer: Sentiment;

	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {
		// Initialize sentiment analyzer with default AFINN-165 lexicon
		// This provides ~3,400 words with sentiment scores from -5 to +5
		// and includes built-in negation handling
		this.sentimentAnalyzer = new Sentiment();
	}

	async getWorkspaceInsights(
		workspaceId: string,
		params: InsightsQueryParams = {},
	): Promise<WorkspaceInsights> {
		const { startDate, endDate } = params;

		// Build date filter
		const dateFilter: ReturnType<typeof gte>[] = [];
		if (startDate) {
			dateFilter.push(gte(retrospectives.createdAt, startDate));
		}
		if (endDate) {
			dateFilter.push(lte(retrospectives.createdAt, endDate));
		}

		// Fetch retrospectives in the date range
		const retroQuery = this.db
			.select()
			.from(retrospectives)
			.where(
				dateFilter.length > 0
					? and(eq(retrospectives.workspaceId, workspaceId), ...dateFilter)
					: eq(retrospectives.workspaceId, workspaceId),
			)
			.orderBy(desc(retrospectives.createdAt));

		const retroEntities = await retroQuery;
		const retrospectiveIds = retroEntities.map((r) => r.id);

		// Fetch all cards for these retrospectives
		const cardsData =
			retrospectiveIds.length > 0
				? await this.db
						.select()
						.from(cards)
						.where(sql`${cards.retrospectiveId} IN ${retrospectiveIds}`)
				: [];

		// Fetch all votes for these retrospectives
		const votesData =
			retrospectiveIds.length > 0
				? await this.db
						.select()
						.from(votes)
						.where(sql`${votes.retrospectiveId} IN ${retrospectiveIds}`)
				: [];

		// Fetch action items for the workspace
		const actionItemsData = await this.db
			.select()
			.from(actionItems)
			.where(eq(actionItems.workspaceId, workspaceId));

		// Calculate period
		const periodStart =
			startDate ||
			(retroEntities.length > 0 ? retroEntities[retroEntities.length - 1].createdAt : new Date());
		const periodEnd = endDate || new Date();

		// Calculate summary stats
		const uniqueAuthors = new Set(cardsData.map((c) => c.authorId));

		// Generate word cloud data
		const wordCloud = this.generateWordCloud(cardsData, 50);

		// Generate sentiment trend
		const sentimentTrend = this.generateSentimentTrend(retroEntities, cardsData);

		// Calculate action item stats
		const actionItemStats = this.calculateActionItemStats(actionItemsData);

		// Generate top topics
		const topTopics = this.generateTopTopics(cardsData, 10);

		// Generate activity data
		const activity = this.generateActivityData(retroEntities, cardsData, votesData);

		return {
			workspaceId,
			period: {
				start: periodStart.toISOString(),
				end: periodEnd.toISOString(),
			},
			summary: {
				totalRetrospectives: retroEntities.length,
				totalCards: cardsData.filter((c) => c.published).length,
				totalVotes: votesData.length,
				uniqueParticipants: uniqueAuthors.size,
			},
			wordCloud,
			sentimentTrend,
			actionItemStats,
			topTopics,
			activity,
		};
	}

	private generateWordCloud(
		cardsData: (typeof cards.$inferSelect)[],
		maxWords: number,
	): WordCloudItem[] {
		const wordCounts = new Map<string, number>();

		for (const card of cardsData) {
			if (!card.published) continue;

			// Extract words from content
			const words = card.content
				.toLowerCase()
				.replace(/[^\w\s]/g, ' ')
				.split(/\s+/)
				.filter((word) => word.length > 2 && !STOP_WORDS.has(word));

			for (const word of words) {
				wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
			}
		}

		// Sort by count and take top N
		return Array.from(wordCounts.entries())
			.map(([word, count]) => ({ word, count }))
			.sort((a, b) => b.count - a.count)
			.slice(0, maxWords);
	}

	private generateSentimentTrend(
		retroEntities: (typeof retrospectives.$inferSelect)[],
		cardsData: (typeof cards.$inferSelect)[],
	): SentimentTrendPoint[] {
		// Group cards by retrospective
		const cardsByRetro = new Map<string, (typeof cards.$inferSelect)[]>();
		for (const card of cardsData) {
			if (!card.published) continue;
			const existing = cardsByRetro.get(card.retrospectiveId) ?? [];
			existing.push(card);
			cardsByRetro.set(card.retrospectiveId, existing);
		}

		// Calculate sentiment for each retrospective
		return retroEntities
			.map((retro) => {
				const retroCards = cardsByRetro.get(retro.id) ?? [];
				let positiveScore = 0;
				let negativeScore = 0;

				for (const card of retroCards) {
					const result = this.sentimentAnalyzer.analyze(card.content);
					// result.comparative is the normalized score (-5 to +5)
					// result.score is the raw sum of word scores
					if (result.comparative > 0.1) {
						positiveScore += result.comparative;
					} else if (result.comparative < -0.1) {
						negativeScore += Math.abs(result.comparative);
					}
				}

				const totalCards = retroCards.length || 1;
				const positiveCards = retroCards.filter(
					(c) => this.sentimentAnalyzer.analyze(c.content).comparative > 0.1,
				).length;
				const negativeCards = retroCards.filter(
					(c) => this.sentimentAnalyzer.analyze(c.content).comparative < -0.1,
				).length;
				const neutralCards = totalCards - positiveCards - negativeCards;

				// Calculate overall sentiment score (-100 to +100)
				const sentimentScore =
					totalCards > 0 ? Math.round(((positiveScore - negativeScore) / totalCards) * 100) : 0;

				return {
					date: retro.createdAt.toISOString(),
					retrospectiveId: retro.id,
					retrospectiveTitle: retro.title,
					positiveCards,
					negativeCards,
					neutralCards: Math.max(0, neutralCards),
					sentimentScore: Math.max(-100, Math.min(100, sentimentScore)),
				};
			})
			.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
	}

	private calculateActionItemStats(
		actionItemsData: (typeof actionItems.$inferSelect)[],
	): ActionItemStats {
		const total = actionItemsData.length;
		const completed = actionItemsData.filter(
			(a) => a.status === 'completed' || a.status === 'done',
		).length;
		const inProgress = actionItemsData.filter((a) => a.status === 'in_progress').length;
		const open = actionItemsData.filter((a) => a.status === 'open').length;

		return {
			total,
			completed,
			inProgress,
			open,
			completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
		};
	}

	private generateTopTopics(
		cardsData: (typeof cards.$inferSelect)[],
		maxTopics: number,
	): TopTopic[] {
		// Extract meaningful phrases (2-3 words) and common single words
		const topicMap = new Map<string, { mentions: number; cardIds: Set<string> }>();

		for (const card of cardsData) {
			if (!card.published) continue;

			const content = card.content.toLowerCase();
			const words = content
				.replace(/[^\w\s]/g, ' ')
				.split(/\s+/)
				.filter((word) => word.length > 3 && !STOP_WORDS.has(word));

			// Count single words
			for (const word of words) {
				const existing = topicMap.get(word) ?? { mentions: 0, cardIds: new Set() };
				existing.mentions++;
				existing.cardIds.add(card.id);
				topicMap.set(word, existing);
			}

			// Count bigrams (2-word phrases)
			for (let i = 0; i < words.length - 1; i++) {
				const phrase = `${words[i]} ${words[i + 1]}`;
				const existing = topicMap.get(phrase) ?? { mentions: 0, cardIds: new Set() };
				existing.mentions++;
				existing.cardIds.add(card.id);
				topicMap.set(phrase, existing);
			}
		}

		// Filter topics that appear at least twice and sort
		return Array.from(topicMap.entries())
			.filter(([, data]) => data.mentions >= 2)
			.map(([topic, data]) => ({
				topic,
				mentions: data.mentions,
				cardIds: Array.from(data.cardIds),
			}))
			.sort((a, b) => b.mentions - a.mentions)
			.slice(0, maxTopics);
	}

	private generateActivityData(
		retroEntities: (typeof retrospectives.$inferSelect)[],
		cardsData: (typeof cards.$inferSelect)[],
		votesData: (typeof votes.$inferSelect)[],
	): RetrospectiveActivity[] {
		// Group data by retrospective
		const cardsByRetro = new Map<string, (typeof cards.$inferSelect)[]>();
		for (const card of cardsData) {
			if (!card.published) continue;
			const existing = cardsByRetro.get(card.retrospectiveId) ?? [];
			existing.push(card);
			cardsByRetro.set(card.retrospectiveId, existing);
		}

		const votesByRetro = new Map<string, (typeof votes.$inferSelect)[]>();
		for (const vote of votesData) {
			const existing = votesByRetro.get(vote.retrospectiveId) ?? [];
			existing.push(vote);
			votesByRetro.set(vote.retrospectiveId, existing);
		}

		return retroEntities.map((retro) => {
			const retroCards = cardsByRetro.get(retro.id) ?? [];
			const retroVotes = votesByRetro.get(retro.id) ?? [];
			const uniqueParticipants = new Set(retroCards.map((c) => c.authorId));

			return {
				retrospectiveId: retro.id,
				title: retro.title,
				date: retro.createdAt.toISOString(),
				cardCount: retroCards.length,
				voteCount: retroVotes.length,
				participantCount: uniqueParticipants.size,
			};
		});
	}
}
