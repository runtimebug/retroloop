import { Inject, Injectable } from '@nestjs/common';
import { eq, and, count } from 'drizzle-orm';
import type { WorkspaceMember, WorkspaceMemberWithUser, UserRole } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { workspaceMembers, users } from '../database/schema';
import type { WorkspaceMemberEntity, NewWorkspaceMemberEntity } from '../database/schema';

@Injectable()
export class WorkspaceMembersRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findByWorkspace(workspaceId: string): Promise<WorkspaceMember[]> {
		const result = await this.db
			.select()
			.from(workspaceMembers)
			.where(eq(workspaceMembers.workspaceId, workspaceId));
		return result.map((entity) => this.mapToWorkspaceMember(entity));
	}

	async findByWorkspaceWithUsers(workspaceId: string): Promise<WorkspaceMemberWithUser[]> {
		const result = await this.db
			.select({
				member: workspaceMembers,
				user: {
					id: users.id,
					name: users.name,
					email: users.email,
				},
			})
			.from(workspaceMembers)
			.innerJoin(users, eq(workspaceMembers.userId, users.id))
			.where(eq(workspaceMembers.workspaceId, workspaceId));

		return result.map((row) => ({
			...this.mapToWorkspaceMember(row.member),
			user: row.user,
		}));
	}

	async findByWorkspaceWithUsersPaginated(
		workspaceId: string,
		offset: number,
		limit: number,
	): Promise<{ data: WorkspaceMemberWithUser[]; total: number }> {
		const [result, totalResult] = await Promise.all([
			this.db
				.select({
					member: workspaceMembers,
					user: {
						id: users.id,
						name: users.name,
						email: users.email,
					},
				})
				.from(workspaceMembers)
				.innerJoin(users, eq(workspaceMembers.userId, users.id))
				.where(eq(workspaceMembers.workspaceId, workspaceId))
				.orderBy(workspaceMembers.joinedAt)
				.limit(limit)
				.offset(offset),
			this.db
				.select({ count: count() })
				.from(workspaceMembers)
				.where(eq(workspaceMembers.workspaceId, workspaceId)),
		]);

		return {
			data: result.map((row) => ({
				...this.mapToWorkspaceMember(row.member),
				user: row.user,
			})),
			total: totalResult[0]?.count ?? 0,
		};
	}

	async findByUser(userId: string): Promise<WorkspaceMember[]> {
		const result = await this.db
			.select()
			.from(workspaceMembers)
			.where(eq(workspaceMembers.userId, userId));
		return result.map((entity) => this.mapToWorkspaceMember(entity));
	}

	async findMembership(userId: string, workspaceId: string): Promise<WorkspaceMember | null> {
		const result = await this.db
			.select()
			.from(workspaceMembers)
			.where(
				and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId)),
			)
			.limit(1);
		return result[0] ? this.mapToWorkspaceMember(result[0]) : null;
	}

	async create(data: NewWorkspaceMemberEntity): Promise<WorkspaceMember> {
		const result = await this.db.insert(workspaceMembers).values(data).returning();
		return this.mapToWorkspaceMember(result[0]);
	}

	async delete(userId: string, workspaceId: string): Promise<boolean> {
		const result = await this.db
			.delete(workspaceMembers)
			.where(
				and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId)),
			)
			.returning();
		return result.length > 0;
	}

	private mapToWorkspaceMember(entity: WorkspaceMemberEntity): WorkspaceMember {
		return {
			userId: entity.userId,
			workspaceId: entity.workspaceId,
			role: entity.role as UserRole,
			joinedAt: entity.joinedAt,
		};
	}
}
