import { Inject, Injectable } from '@nestjs/common';
import { eq, and, max, asc, count, sql } from 'drizzle-orm';
import type { Card } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { cards } from '../database/schema';
import type { CardEntity, NewCardEntity } from '../database/schema';

@Injectable()
export class CardsRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<Card | null> {
		const result = await this.db.select().from(cards).where(eq(cards.id, id)).limit(1);
		return result[0] ? this.mapToCard(result[0]) : null;
	}

	async findByRetrospective(retrospectiveId: string): Promise<Card[]> {
		const result = await this.db
			.select()
			.from(cards)
			.where(eq(cards.retrospectiveId, retrospectiveId));
		return result.map((entity) => this.mapToCard(entity));
	}

	async findByRetrospectivePaginated(
		retrospectiveId: string,
		offset: number,
		limit: number,
	): Promise<{ data: Card[]; total: number }> {
		const [result, totalResult] = await Promise.all([
			this.db
				.select()
				.from(cards)
				.where(eq(cards.retrospectiveId, retrospectiveId))
				.orderBy(asc(cards.createdAt))
				.limit(limit)
				.offset(offset),
			this.db
				.select({ count: count() })
				.from(cards)
				.where(eq(cards.retrospectiveId, retrospectiveId)),
		]);

		return {
			data: result.map((entity) => this.mapToCard(entity)),
			total: totalResult[0]?.count ?? 0,
		};
	}

	async countByAuthorAndRetrospective(authorId: string, retrospectiveId: string): Promise<number> {
		const result = await this.db
			.select({ count: count() })
			.from(cards)
			.where(and(eq(cards.authorId, authorId), eq(cards.retrospectiveId, retrospectiveId)));
		return result[0]?.count ?? 0;
	}

	async findByColumn(columnId: string): Promise<Card[]> {
		const result = await this.db
			.select()
			.from(cards)
			.where(eq(cards.columnId, columnId))
			.orderBy(asc(cards.order));
		return result.map((entity) => this.mapToCard(entity));
	}

	async findByGroupId(groupId: string): Promise<Card[]> {
		const result = await this.db.select().from(cards).where(eq(cards.groupId, groupId));
		return result.map((entity) => this.mapToCard(entity));
	}

	async getMaxOrderInColumn(columnId: string): Promise<number> {
		const result = await this.db
			.select({ maxOrder: max(cards.order) })
			.from(cards)
			.where(eq(cards.columnId, columnId));
		return result[0]?.maxOrder ?? -1;
	}

	async create(data: Omit<NewCardEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<Card> {
		const result = await this.db.insert(cards).values(data).returning();
		return this.mapToCard(result[0]);
	}

	async update(
		id: string,
		data: Partial<Omit<NewCardEntity, 'id' | 'createdAt'>>,
	): Promise<Card | null> {
		const result = await this.db
			.update(cards)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(cards.id, id))
			.returning();
		return result[0] ? this.mapToCard(result[0]) : null;
	}

	async updateWithVersion(
		id: string,
		data: Partial<Omit<NewCardEntity, 'id' | 'createdAt'>>,
		expectedVersion: number,
	): Promise<Card | null> {
		const result = await this.db
			.update(cards)
			.set({ ...data, version: sql`${cards.version} + 1`, updatedAt: new Date() })
			.where(and(eq(cards.id, id), eq(cards.version, expectedVersion)))
			.returning();
		return result[0] ? this.mapToCard(result[0]) : null;
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(cards).where(eq(cards.id, id)).returning();
		return result.length > 0;
	}

	private mapToCard(entity: CardEntity): Card {
		return {
			id: entity.id,
			content: entity.content,
			authorId: entity.authorId,
			retrospectiveId: entity.retrospectiveId,
			columnId: entity.columnId,
			type: entity.type,
			order: entity.order,
			groupId: entity.groupId ?? undefined,
			published: entity.published,
			version: entity.version,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
