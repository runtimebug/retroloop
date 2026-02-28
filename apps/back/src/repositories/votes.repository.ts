import { Inject, Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import type { Vote, VoteSummary } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { votes } from '../database/schema';
import type { VoteEntity, NewVoteEntity } from '../database/schema';

@Injectable()
export class VotesRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findByUser(userId: string, retrospectiveId: string): Promise<Vote[]> {
		const result = await this.db
			.select()
			.from(votes)
			.where(and(eq(votes.userId, userId), eq(votes.retrospectiveId, retrospectiveId)));
		return result.map((entity) => this.mapToVote(entity));
	}

	async findUserVoteForCard(userId: string, cardId: string): Promise<Vote | null> {
		const result = await this.db
			.select()
			.from(votes)
			.where(and(eq(votes.userId, userId), eq(votes.cardId, cardId)))
			.limit(1);
		return result[0] ? this.mapToVote(result[0]) : null;
	}

	async countByUser(userId: string, retrospectiveId: string): Promise<number> {
		const result = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(votes)
			.where(and(eq(votes.userId, userId), eq(votes.retrospectiveId, retrospectiveId)));
		return result[0]?.count ?? 0;
	}

	async countByUserAndCard(userId: string, cardId: string): Promise<number> {
		const result = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(votes)
			.where(and(eq(votes.userId, userId), eq(votes.cardId, cardId)));
		return result[0]?.count ?? 0;
	}

	async getVoteSummary(retrospectiveId: string): Promise<VoteSummary[]> {
		const result = await this.db
			.select({
				cardId: votes.cardId,
				count: sql<number>`count(*)::int`,
			})
			.from(votes)
			.where(eq(votes.retrospectiveId, retrospectiveId))
			.groupBy(votes.cardId);

		return result.map((r) => ({
			cardId: r.cardId,
			count: r.count,
		}));
	}

	async create(data: Omit<NewVoteEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<Vote> {
		const result = await this.db.insert(votes).values(data).returning();
		return this.mapToVote(result[0]);
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(votes).where(eq(votes.id, id)).returning();
		return result.length > 0;
	}

	private mapToVote(entity: VoteEntity): Vote {
		return {
			id: entity.id,
			userId: entity.userId,
			cardId: entity.cardId,
			retrospectiveId: entity.retrospectiveId,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
