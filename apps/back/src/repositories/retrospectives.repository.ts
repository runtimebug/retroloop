import { Inject, Injectable } from '@nestjs/common';
import { eq, and, count } from 'drizzle-orm';
import type { Retrospective } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { retrospectives } from '../database/schema';
import type { RetrospectiveEntity, NewRetrospectiveEntity } from '../database/schema';

@Injectable()
export class RetrospectivesRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<Retrospective | null> {
		const result = await this.db
			.select()
			.from(retrospectives)
			.where(eq(retrospectives.id, id))
			.limit(1);
		return result[0] ? this.mapToRetrospective(result[0]) : null;
	}

	async findByWorkspace(workspaceId: string): Promise<Retrospective[]> {
		const result = await this.db
			.select()
			.from(retrospectives)
			.where(eq(retrospectives.workspaceId, workspaceId));
		return result.map((entity) => this.mapToRetrospective(entity));
	}

	/**
	 * Lightweight query that returns only retrospective IDs for a workspace.
	 * Used when full retrospective objects are not needed (e.g., WebSocket room broadcasting).
	 * Prevents memory spikes from loading hundreds of full retrospectives.
	 */
	async findIdsByWorkspace(workspaceId: string): Promise<string[]> {
		const result = await this.db
			.select({ id: retrospectives.id })
			.from(retrospectives)
			.where(eq(retrospectives.workspaceId, workspaceId));
		return result.map((row) => row.id);
	}

	async findByWorkspacePaginated(
		workspaceId: string,
		offset: number,
		limit: number,
	): Promise<{ data: Retrospective[]; total: number }> {
		const [result, totalResult] = await Promise.all([
			this.db
				.select()
				.from(retrospectives)
				.where(eq(retrospectives.workspaceId, workspaceId))
				.orderBy(retrospectives.createdAt)
				.limit(limit)
				.offset(offset),
			this.db
				.select({ count: count() })
				.from(retrospectives)
				.where(eq(retrospectives.workspaceId, workspaceId)),
		]);

		return {
			data: result.map((entity) => this.mapToRetrospective(entity)),
			total: totalResult[0]?.count ?? 0,
		};
	}

	async findByFacilitator(facilitatorId: string): Promise<Retrospective[]> {
		const result = await this.db
			.select()
			.from(retrospectives)
			.where(eq(retrospectives.facilitatorId, facilitatorId));
		return result.map((entity) => this.mapToRetrospective(entity));
	}

	async findActive(workspaceId: string): Promise<Retrospective[]> {
		const result = await this.db
			.select()
			.from(retrospectives)
			.where(
				and(eq(retrospectives.workspaceId, workspaceId), eq(retrospectives.isCompleted, false)),
			);
		return result.map((entity) => this.mapToRetrospective(entity));
	}

	async create(
		data: Omit<NewRetrospectiveEntity, 'id' | 'createdAt' | 'updatedAt'>,
	): Promise<Retrospective> {
		const result = await this.db.insert(retrospectives).values(data).returning();
		return this.mapToRetrospective(result[0]);
	}

	async update(
		id: string,
		data: Partial<Omit<NewRetrospectiveEntity, 'id' | 'createdAt'>>,
	): Promise<Retrospective | null> {
		const result = await this.db
			.update(retrospectives)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(retrospectives.id, id))
			.returning();
		return result[0] ? this.mapToRetrospective(result[0]) : null;
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db
			.delete(retrospectives)
			.where(eq(retrospectives.id, id))
			.returning();
		return result.length > 0;
	}

	async updateVisibilityByWorkspace(workspaceId: string, isPublic: boolean): Promise<void> {
		await this.db
			.update(retrospectives)
			.set({ isPublic, updatedAt: new Date() })
			.where(eq(retrospectives.workspaceId, workspaceId));
	}

	private mapToRetrospective(entity: RetrospectiveEntity): Retrospective {
		return {
			id: entity.id,
			title: entity.title,
			description: entity.description ?? undefined,
			workspaceId: entity.workspaceId,
			facilitatorId: entity.facilitatorId,
			maxCardsPerUser: entity.maxCardsPerUser,
			maxVotesPerUser: entity.maxVotesPerUser,
			maxVotesPerCard: entity.maxVotesPerCard,
			timerDuration: entity.timerDuration,
			timerEndAt: entity.timerEndAt ?? undefined,
			timerPausedRemaining: entity.timerPausedRemaining ?? undefined,
			isPublic: entity.isPublic,
			allowParticipantTimers: entity.allowParticipantTimers,
			enableReactions: entity.enableReactions,
			isBlindVoting: entity.isBlindVoting,
			enableSearchFilter: entity.enableSearchFilter,
			isCompleted: entity.isCompleted,
			isDemo: entity.isDemo,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
