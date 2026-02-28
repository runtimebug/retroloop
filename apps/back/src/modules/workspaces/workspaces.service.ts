import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { eq, count, desc, sql } from 'drizzle-orm';
import { hashToken } from '../auth/utils/token-hash.util';
import type { Workspace, CreateWorkspaceDto } from '@retro/shared-types';
import { UserRole } from '@retro/shared-types';
import { WorkspacesRepository } from '../../repositories/workspaces.repository';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { createPaginatedResult } from '../../common/dto/pagination.dto';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import { retrospectives, workspaces, workspaceMembers } from '../../database/schema';
import type { WorkspaceEntity } from '../../database/schema';

@Injectable()
export class WorkspacesService {
	constructor(
		private workspacesRepository: WorkspacesRepository,
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
	) {}

	async findById(id: string): Promise<Workspace | null> {
		return this.workspacesRepository.findById(id);
	}

	async findByInviteToken(token: string): Promise<Workspace | null> {
		const hashedToken = hashToken(token);
		return this.workspacesRepository.findByInviteToken(hashedToken);
	}

	async findByUser(userId: string): Promise<Array<Workspace & { retroCount: number }>> {
		// Single JOIN query: workspaceMembers → workspaces with a lateral subquery for retroCount.
		// Replaces the previous N+1 loop (2N+1 queries) with a single round-trip.
		const rows = await this.db
			.select({
				workspace: workspaces,
				retroCount: sql<number>`count(${retrospectives.id})::int`,
			})
			.from(workspaceMembers)
			.innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
			.leftJoin(retrospectives, eq(retrospectives.workspaceId, workspaces.id))
			.where(eq(workspaceMembers.userId, userId))
			.groupBy(workspaces.id)
			.orderBy(desc(workspaces.updatedAt));

		return rows.map((row) => ({
			...this.mapToWorkspace(row.workspace),
			retroCount: row.retroCount,
		}));
	}

	async getRetrospectiveCount(workspaceId: string): Promise<number> {
		const result = await this.db
			.select({ count: count() })
			.from(retrospectives)
			.where(eq(retrospectives.workspaceId, workspaceId));
		return result[0]?.count ?? 0;
	}

	async findByUserPaginated(
		userId: string,
		page: number,
		limit: number,
	): Promise<PaginatedResult<Workspace>> {
		const offset = (page - 1) * limit;
		const { data, total } = await this.workspacesRepository.findByUserPaginated(
			userId,
			offset,
			limit,
		);
		return createPaginatedResult(data, total, page, limit);
	}

	async create(dto: CreateWorkspaceDto, ownerId: string): Promise<Workspace> {
		return this.db.transaction(async (tx) => {
			const [workspaceRow] = await tx
				.insert(workspaces)
				.values({
					name: dto.name,
					description: dto.description,
					ownerId,
					isPublic: false,
				})
				.returning();

			await tx.insert(workspaceMembers).values({
				userId: ownerId,
				workspaceId: workspaceRow.id,
				role: UserRole.FACILITATOR,
				joinedAt: new Date(),
			});

			return this.mapToWorkspace(workspaceRow);
		});
	}

	async update(id: string, updates: Partial<CreateWorkspaceDto>): Promise<Workspace> {
		const workspace = await this.workspacesRepository.update(id, updates);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		return workspace;
	}

	async updateVisibility(id: string, isPublic: boolean): Promise<Workspace> {
		const workspace = await this.workspacesRepository.update(id, { isPublic });
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		return workspace;
	}

	async generateInviteToken(id: string): Promise<Workspace> {
		const token = randomBytes(32).toString('hex');
		// Token expires in 7 days
		const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
		// Hash the token before storing so a DB compromise does not expose active invite links
		const hashedToken = hashToken(token);
		const workspace = await this.workspacesRepository.update(id, {
			inviteToken: hashedToken,
			inviteTokenExpiresAt: expiresAt,
		});
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		// Return the raw token to the caller so it can be included in the invite URL;
		// subsequent DB reads will only ever see the hash.
		return { ...workspace, inviteToken: token };
	}

	async revokeInviteToken(id: string): Promise<Workspace> {
		const workspace = await this.workspacesRepository.update(id, {
			inviteToken: null,
			inviteTokenExpiresAt: null,
		});
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		return workspace;
	}

	async delete(id: string): Promise<boolean> {
		return this.workspacesRepository.delete(id);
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
