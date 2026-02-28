import { Injectable, NotFoundException } from '@nestjs/common';
import type { ActionItem } from '@retro/shared-types';
import { ActionItemsRepository } from '../../repositories/action-items.repository';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { createPaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class ActionItemsService {
	constructor(
		private actionItemsRepository: ActionItemsRepository,
		private retrospectivesService: RetrospectivesService,
	) {}

	async findById(id: string): Promise<ActionItem | null> {
		return this.actionItemsRepository.findById(id);
	}

	async findByRetrospective(retrospectiveId: string): Promise<ActionItem[]> {
		return this.actionItemsRepository.findByRetrospective(retrospectiveId);
	}

	async findByWorkspacePaginated(
		workspaceId: string,
		page: number,
		limit: number,
		status?: string,
	): Promise<PaginatedResult<ActionItem>> {
		const offset = (page - 1) * limit;
		const { data, total } = await this.actionItemsRepository.findByWorkspacePaginated(
			workspaceId,
			offset,
			limit,
			status,
		);
		return createPaginatedResult(data, total, page, limit);
	}

	async create(data: {
		content: string;
		retrospectiveId: string;
		workspaceId: string;
		cardId?: string;
		assigneeId?: string;
		dueDate?: Date;
	}): Promise<ActionItem> {
		const retro = await this.retrospectivesService.findById(data.retrospectiveId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		return this.actionItemsRepository.create({
			content: data.content,
			retrospectiveId: data.retrospectiveId,
			workspaceId: data.workspaceId,
			cardId: data.cardId ?? null,
			assigneeId: data.assigneeId ?? null,
			status: 'open',
			dueDate: data.dueDate ?? null,
		});
	}

	async update(
		id: string,
		data: {
			content?: string;
			assigneeId?: string | null;
			status?: string;
			dueDate?: Date | null;
		},
	): Promise<ActionItem> {
		const actionItem = await this.actionItemsRepository.findById(id);
		if (!actionItem) {
			throw new NotFoundException('Action item not found');
		}

		const updateData: Record<string, unknown> = {};
		if (data.content !== undefined) updateData.content = data.content;
		if (data.assigneeId !== undefined) updateData.assigneeId = data.assigneeId;
		if (data.status !== undefined) updateData.status = data.status;
		if (data.dueDate !== undefined) updateData.dueDate = data.dueDate;

		const updated = await this.actionItemsRepository.update(id, updateData);
		if (!updated) {
			throw new NotFoundException('Action item not found');
		}
		return updated;
	}

	async delete(id: string): Promise<boolean> {
		const actionItem = await this.actionItemsRepository.findById(id);
		if (!actionItem) {
			throw new NotFoundException('Action item not found');
		}

		return this.actionItemsRepository.delete(id);
	}
}
