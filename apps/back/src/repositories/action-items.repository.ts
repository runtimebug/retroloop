import { Inject, Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import type { ActionItem } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { actionItems, users } from '../database/schema';
import type { ActionItemEntity, NewActionItemEntity } from '../database/schema';

@Injectable()
export class ActionItemsRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<ActionItem | null> {
		const result = await this.db
			.select({
				actionItem: actionItems,
				assigneeName: users.name,
			})
			.from(actionItems)
			.leftJoin(users, eq(actionItems.assigneeId, users.id))
			.where(eq(actionItems.id, id))
			.limit(1);
		return result[0] ? this.mapToActionItem(result[0].actionItem, result[0].assigneeName) : null;
	}

	async findByRetrospective(retrospectiveId: string): Promise<ActionItem[]> {
		const result = await this.db
			.select({
				actionItem: actionItems,
				assigneeName: users.name,
			})
			.from(actionItems)
			.leftJoin(users, eq(actionItems.assigneeId, users.id))
			.where(eq(actionItems.retrospectiveId, retrospectiveId));
		return result.map((r) => this.mapToActionItem(r.actionItem, r.assigneeName));
	}

	async findByWorkspacePaginated(
		workspaceId: string,
		offset: number,
		limit: number,
		status?: string,
	): Promise<{ data: ActionItem[]; total: number }> {
		const conditions = [eq(actionItems.workspaceId, workspaceId)];
		if (status) {
			conditions.push(eq(actionItems.status, status));
		}
		const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0];

		const [data, countResult] = await Promise.all([
			this.db
				.select({
					actionItem: actionItems,
					assigneeName: users.name,
				})
				.from(actionItems)
				.leftJoin(users, eq(actionItems.assigneeId, users.id))
				.where(whereClause)
				.offset(offset)
				.limit(limit)
				.orderBy(actionItems.createdAt),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(actionItems)
				.where(whereClause),
		]);

		return {
			data: data.map((r) => this.mapToActionItem(r.actionItem, r.assigneeName)),
			total: countResult[0]?.count ?? 0,
		};
	}

	async findByAssignee(assigneeId: string, workspaceId: string): Promise<ActionItem[]> {
		const result = await this.db
			.select({
				actionItem: actionItems,
				assigneeName: users.name,
			})
			.from(actionItems)
			.leftJoin(users, eq(actionItems.assigneeId, users.id))
			.where(and(eq(actionItems.assigneeId, assigneeId), eq(actionItems.workspaceId, workspaceId)));
		return result.map((r) => this.mapToActionItem(r.actionItem, r.assigneeName));
	}

	async create(
		data: Omit<NewActionItemEntity, 'id' | 'createdAt' | 'updatedAt'>,
	): Promise<ActionItem> {
		const result = await this.db.insert(actionItems).values(data).returning();
		// Fetch with assignee name
		if (result[0].assigneeId) {
			return this.findById(result[0].id) as Promise<ActionItem>;
		}
		return this.mapToActionItem(result[0], null);
	}

	async update(
		id: string,
		data: Partial<Omit<NewActionItemEntity, 'id' | 'createdAt'>>,
	): Promise<ActionItem | null> {
		const result = await this.db
			.update(actionItems)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(actionItems.id, id))
			.returning();
		if (!result[0]) return null;
		// Fetch with assignee name
		return this.findById(result[0].id);
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(actionItems).where(eq(actionItems.id, id)).returning();
		return result.length > 0;
	}

	private mapToActionItem(entity: ActionItemEntity, assigneeName: string | null): ActionItem {
		return {
			id: entity.id,
			content: entity.content,
			cardId: entity.cardId ?? undefined,
			assigneeId: entity.assigneeId ?? undefined,
			retrospectiveId: entity.retrospectiveId,
			workspaceId: entity.workspaceId,
			status: entity.status as ActionItem['status'],
			dueDate: entity.dueDate ?? undefined,
			assigneeName: assigneeName ?? undefined,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
