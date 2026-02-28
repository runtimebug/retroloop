import { Inject, Injectable } from '@nestjs/common';
import { eq, count, desc, and, gt } from 'drizzle-orm';
import type { Workspace } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { workspaces, workspaceMembers } from '../database/schema';
import type { WorkspaceEntity, NewWorkspaceEntity } from '../database/schema';

@Injectable()
export class WorkspacesRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<Workspace | null> {
		const result = await this.db.select().from(workspaces).where(eq(workspaces.id, id)).limit(1);
		return result[0] ? this.mapToWorkspace(result[0]) : null;
	}

	async findByInviteToken(token: string): Promise<Workspace | null> {
		const now = new Date();
		const result = await this.db
			.select()
			.from(workspaces)
			.where(and(eq(workspaces.inviteToken, token), gt(workspaces.inviteTokenExpiresAt, now)))
			.limit(1);
		return result[0] ? this.mapToWorkspace(result[0]) : null;
	}

	async findByOwner(ownerId: string): Promise<Workspace[]> {
		const result = await this.db.select().from(workspaces).where(eq(workspaces.ownerId, ownerId));
		return result.map((entity) => this.mapToWorkspace(entity));
	}

	async findByUserPaginated(
		userId: string,
		offset: number,
		limit: number,
	): Promise<{ data: Workspace[]; total: number }> {
		const [result, totalResult] = await Promise.all([
			this.db
				.select({
					workspace: workspaces,
				})
				.from(workspaceMembers)
				.innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
				.where(eq(workspaceMembers.userId, userId))
				.orderBy(desc(workspaces.updatedAt))
				.limit(limit)
				.offset(offset),
			this.db
				.select({ count: count() })
				.from(workspaceMembers)
				.where(eq(workspaceMembers.userId, userId)),
		]);

		return {
			data: result.map((row) => this.mapToWorkspace(row.workspace)),
			total: totalResult[0]?.count ?? 0,
		};
	}

	async create(
		data: Omit<NewWorkspaceEntity, 'id' | 'createdAt' | 'updatedAt'>,
	): Promise<Workspace> {
		const result = await this.db.insert(workspaces).values(data).returning();
		return this.mapToWorkspace(result[0]);
	}

	async update(
		id: string,
		data: Partial<Omit<NewWorkspaceEntity, 'id' | 'createdAt'>>,
	): Promise<Workspace | null> {
		const result = await this.db
			.update(workspaces)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(workspaces.id, id))
			.returning();
		return result[0] ? this.mapToWorkspace(result[0]) : null;
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(workspaces).where(eq(workspaces.id, id)).returning();
		return result.length > 0;
	}

	private mapToWorkspace(entity: WorkspaceEntity): Workspace {
		return {
			id: entity.id,
			name: entity.name,
			description: entity.description ?? undefined,
			ownerId: entity.ownerId,
			isPublic: entity.isPublic ?? false,
			inviteToken: entity.inviteToken ?? undefined,
			inviteTokenExpiresAt: entity.inviteTokenExpiresAt ?? undefined,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
