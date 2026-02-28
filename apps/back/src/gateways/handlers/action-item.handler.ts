import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import { WsException } from '@nestjs/websockets';
import type { ActionItemStatus } from '@retro/shared-types';
import { ActionItemsService } from '../../modules/action-items/action-items.service';
import { RetrospectivesService } from '../../modules/retrospectives/retrospectives.service';
import { WsAuthorizationService } from '../ws-authorization.service';

export interface CreateActionItemData {
	content: string;
	retroId: string;
	workspaceId: string;
	cardId?: string;
	assigneeId?: string;
	dueDate?: string;
}

export interface UpdateActionItemData {
	actionItemId: string;
	retroId: string;
	content?: string;
	assigneeId?: string | null;
	status?: ActionItemStatus;
	dueDate?: string | null;
}

export interface DeleteActionItemData {
	actionItemId: string;
	retroId: string;
}

@Injectable()
export class ActionItemHandler {
	constructor(
		private readonly actionItemsService: ActionItemsService,
		private readonly retrospectivesService: RetrospectivesService,
		private readonly wsAuthorizationService: WsAuthorizationService,
	) {}

	async handleCreateActionItem(
		userId: string,
		data: CreateActionItemData,
		server: Server,
	): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		if (data.content.length > 5000) {
			throw new WsException('Action item content must be 5000 characters or less');
		}

		const actionItem = await this.actionItemsService.create({
			content: data.content,
			retrospectiveId: data.retroId,
			workspaceId: data.workspaceId,
			cardId: data.cardId,
			assigneeId: data.assigneeId,
			dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
		});

		server.to(data.retroId).emit('action-item:created', actionItem);
	}

	async handleUpdateActionItem(
		userId: string,
		data: UpdateActionItemData,
		server: Server,
	): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		const actionItem = await this.actionItemsService.update(data.actionItemId, {
			content: data.content,
			assigneeId: data.assigneeId,
			status: data.status,
			dueDate: data.dueDate === null ? null : data.dueDate ? new Date(data.dueDate) : undefined,
		});

		server.to(data.retroId).emit('action-item:updated', actionItem);
	}

	async handleDeleteActionItem(
		userId: string,
		data: DeleteActionItemData,
		server: Server,
	): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		await this.actionItemsService.delete(data.actionItemId);

		server.to(data.retroId).emit('action-item:deleted', data.actionItemId);
	}
}
