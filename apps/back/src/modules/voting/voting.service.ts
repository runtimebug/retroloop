import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import type { Vote, VoteSummary } from '@retro/shared-types';
import { VotesRepository } from '../../repositories/votes.repository';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';
import { EventTrackingService } from '../event-tracking';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import { votes } from '../../database/schema';

@Injectable()
export class VotingService {
	constructor(
		private votesRepository: VotesRepository,
		private retrospectivesService: RetrospectivesService,
		private eventTrackingService: EventTrackingService,
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
	) {}

	async addVote(cardId: string, userId: string, retrospectiveId: string): Promise<Vote> {
		const retro = await this.retrospectivesService.findById(retrospectiveId);
		if (!retro) {
			throw new BadRequestException('Retrospective not found');
		}

		if (retro.maxVotesPerUser > 0) {
			const userVoteCount = await this.votesRepository.countByUser(userId, retrospectiveId);
			if (userVoteCount >= retro.maxVotesPerUser) {
				throw new BadRequestException('No votes remaining');
			}
		}

		const maxVotesPerCard = retro.maxVotesPerCard ?? 1;
		if (maxVotesPerCard > 0) {
			const userVotes = await this.votesRepository.findByUser(userId, retrospectiveId);
			const userVotesOnCard = userVotes.filter((v) => v.cardId === cardId);
			if (userVotesOnCard.length >= maxVotesPerCard) {
				throw new BadRequestException('Already voted max times on this card');
			}
		}

		const vote = await this.votesRepository.create({
			userId,
			cardId,
			retrospectiveId,
		});
		void this.eventTrackingService.trackEvent(userId, 'vote.cast', {
			cardId,
			retrospectiveId,
		});
		return vote;
	}

	/**
	 * Atomically check vote limits and add a vote within a transaction.
	 * Uses SELECT ... FOR UPDATE on the retrospective row to serialize
	 * concurrent vote operations and prevent TOCTOU race conditions.
	 */
	async addVoteAtomic(
		cardId: string,
		userId: string,
		retrospectiveId: string,
		maxVotesPerUser: number,
		maxVotesPerCard: number,
	): Promise<Vote> {
		const result = await this.db.transaction(async (tx) => {
			// Lock the retrospective row to serialize vote operations for this retro
			await tx.execute(sql`SELECT id FROM retrospectives WHERE id = ${retrospectiveId} FOR UPDATE`);

			// Check per-retro vote limit
			if (maxVotesPerUser > 0) {
				const countResult = await tx
					.select({ count: sql<number>`count(*)::int` })
					.from(votes)
					.where(and(eq(votes.userId, userId), eq(votes.retrospectiveId, retrospectiveId)));
				const userVoteCount = countResult[0]?.count ?? 0;
				if (userVoteCount >= maxVotesPerUser) {
					throw new BadRequestException(`Vote limit reached (max ${maxVotesPerUser} votes)`);
				}
			}

			// Check per-card vote limit
			if (maxVotesPerCard > 0) {
				const countResult = await tx
					.select({ count: sql<number>`count(*)::int` })
					.from(votes)
					.where(and(eq(votes.userId, userId), eq(votes.cardId, cardId)));
				const userVotesOnCard = countResult[0]?.count ?? 0;
				if (userVotesOnCard >= maxVotesPerCard) {
					throw new BadRequestException(`Already voted ${maxVotesPerCard} time(s) on this card`);
				}
			}

			// Insert the vote within the same transaction
			const inserted = await tx
				.insert(votes)
				.values({ userId, cardId, retrospectiveId })
				.returning();
			return inserted[0];
		});

		void this.eventTrackingService.trackEvent(userId, 'vote.cast', {
			cardId,
			retrospectiveId,
		});

		return {
			id: result.id,
			userId: result.userId,
			cardId: result.cardId,
			retrospectiveId: result.retrospectiveId,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		};
	}

	async removeVote(cardId: string, userId: string): Promise<boolean> {
		const vote = await this.votesRepository.findUserVoteForCard(userId, cardId);
		if (!vote) {
			throw new BadRequestException('Vote not found');
		}
		return this.votesRepository.delete(vote.id);
	}

	async getVoteSummary(retrospectiveId: string): Promise<VoteSummary[]> {
		return this.votesRepository.getVoteSummary(retrospectiveId);
	}

	async getUserVoteCount(userId: string, retrospectiveId: string): Promise<number> {
		return this.votesRepository.countByUser(userId, retrospectiveId);
	}

	async getUserVotes(userId: string, retrospectiveId: string): Promise<Vote[]> {
		return this.votesRepository.findByUser(userId, retrospectiveId);
	}

	async countUserVotesOnCard(userId: string, cardId: string): Promise<number> {
		return this.votesRepository.countByUserAndCard(userId, cardId);
	}
}
