import { Injectable } from '@nestjs/common';
import type { WorkspaceMember, WorkspaceMemberWithUser } from '@retro/shared-types';
import { UserRole } from '@retro/shared-types';
import { WorkspaceMembersRepository } from '../../repositories/workspace-members.repository';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { createPaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class WorkspaceMembersService {
	constructor(private workspaceMembersRepository: WorkspaceMembersRepository) {}

	async findByWorkspace(workspaceId: string): Promise<WorkspaceMember[]> {
		return this.workspaceMembersRepository.findByWorkspace(workspaceId);
	}

	async findByWorkspaceWithUsers(workspaceId: string): Promise<WorkspaceMemberWithUser[]> {
		return this.workspaceMembersRepository.findByWorkspaceWithUsers(workspaceId);
	}

	async findByWorkspaceWithUsersPaginated(
		workspaceId: string,
		page: number,
		limit: number,
	): Promise<PaginatedResult<WorkspaceMemberWithUser>> {
		const offset = (page - 1) * limit;
		const { data, total } = await this.workspaceMembersRepository.findByWorkspaceWithUsersPaginated(
			workspaceId,
			offset,
			limit,
		);
		return createPaginatedResult(data, total, page, limit);
	}

	async findByUser(userId: string): Promise<WorkspaceMember[]> {
		return this.workspaceMembersRepository.findByUser(userId);
	}

	async findMembership(userId: string, workspaceId: string): Promise<WorkspaceMember | null> {
		return this.workspaceMembersRepository.findMembership(userId, workspaceId);
	}

	async addMember(userId: string, workspaceId: string, role: UserRole): Promise<WorkspaceMember> {
		const existing = await this.findMembership(userId, workspaceId);
		if (existing) {
			return existing;
		}

		return this.workspaceMembersRepository.create({
			userId,
			workspaceId,
			role,
			joinedAt: new Date(),
		});
	}

	async removeMember(userId: string, workspaceId: string): Promise<boolean> {
		return this.workspaceMembersRepository.delete(userId, workspaceId);
	}

	async isMember(userId: string, workspaceId: string): Promise<boolean> {
		const membership = await this.findMembership(userId, workspaceId);
		return membership !== null;
	}
}
