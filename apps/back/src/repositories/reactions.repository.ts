import { Inject, Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import type { Reaction, ReactionSummary } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { reactions } from '../database/schema';
import type { ReactionEntity, NewReactionEntity } from '../database/schema';

@Injectable()
export class ReactionsRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<Reaction | null> {
		const result = await this.db.select().from(reactions).where(eq(reactions.id, id)).limit(1);
		return result[0] ? this.mapToReaction(result[0]) : null;
	}

	async findByUser(userId: string, retrospectiveId: string): Promise<Reaction[]> {
		const result = await this.db
			.select()
			.from(reactions)
			.where(and(eq(reactions.userId, userId), eq(reactions.retrospectiveId, retrospectiveId)));
		return result.map((entity) => this.mapToReaction(entity));
	}

	async findUserReactionForCard(
		userId: string,
		cardId: string,
		emoji: string,
	): Promise<Reaction | null> {
		const result = await this.db
			.select()
			.from(reactions)
			.where(
				and(eq(reactions.userId, userId), eq(reactions.cardId, cardId), eq(reactions.emoji, emoji)),
			)
			.limit(1);
		return result[0] ? this.mapToReaction(result[0]) : null;
	}

	async getReactionSummary(retrospectiveId: string): Promise<ReactionSummary[]> {
		const result = await this.db
			.select({
				cardId: reactions.cardId,
				emoji: reactions.emoji,
				count: sql<number>`count(*)::int`,
			})
			.from(reactions)
			.where(eq(reactions.retrospectiveId, retrospectiveId))
			.groupBy(reactions.cardId, reactions.emoji);

		return result.map((r) => ({
			cardId: r.cardId,
			emoji: r.emoji,
			count: r.count,
		}));
	}

	async hasUserReacted(userId: string, cardId: string, emoji: string): Promise<boolean> {
		const result = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(reactions)
			.where(
				and(eq(reactions.userId, userId), eq(reactions.cardId, cardId), eq(reactions.emoji, emoji)),
			);
		return (result[0]?.count ?? 0) > 0;
	}

	async create(data: Omit<NewReactionEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<Reaction> {
		const result = await this.db.insert(reactions).values(data).returning();
		return this.mapToReaction(result[0]);
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(reactions).where(eq(reactions.id, id)).returning();
		return result.length > 0;
	}

	private mapToReaction(entity: ReactionEntity): Reaction {
		return {
			id: entity.id,
			userId: entity.userId,
			cardId: entity.cardId,
			retrospectiveId: entity.retrospectiveId,
			emoji: entity.emoji,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
