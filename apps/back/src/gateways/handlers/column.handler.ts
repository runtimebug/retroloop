import { Injectable, Logger } from '@nestjs/common';
import type { Server } from 'socket.io';
import { WsException } from '@nestjs/websockets';
import type { ColumnIcon } from '@retro/shared-types';
import { BoardsService } from '../../modules/boards/boards.service';
import { EventTrackingService } from '../../modules/event-tracking/event-tracking.service';
import { WsAuthorizationService } from '../ws-authorization.service';

export interface UpdateColumnData {
	columnId: string;
	title: string;
	description?: string;
	color?: string;
	icon?: ColumnIcon;
	retroId: string;
}

export interface ReorderColumnData {
	columnId: string;
	newOrder: number;
	retroId: string;
}

@Injectable()
export class ColumnHandler {
	private readonly logger = new Logger(ColumnHandler.name);

	constructor(
		private readonly boardsService: BoardsService,
		private readonly wsAuthorizationService: WsAuthorizationService,
		private readonly eventTrackingService: EventTrackingService,
	) {}

	/**
	 * Handle column update
	 * Note: This method needs userId to be added to the gateway call
	 */
	async handleUpdateColumn(userId: string, data: UpdateColumnData, server: Server): Promise<void> {
		try {
			// Verify user has access to this retro
			await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

			// Verify user is the facilitator (column update is facilitator-only)
			await this.wsAuthorizationService.verifyFacilitator(userId, data.retroId);

			await this.boardsService.updateColumn(
				data.retroId,
				data.columnId,
				data.title,
				data.description,
				data.color,
				data.icon,
			);

			server.to(data.retroId).emit('column:updated', {
				columnId: data.columnId,
				title: data.title,
				description: data.description,
				color: data.color,
				icon: data.icon,
			});
		} catch (error) {
			this.logger.error('Failed to update column:', error);
			throw new WsException('Failed to update column');
		}
	}

	/**
	 * Handle column reorder
	 * Only facilitators can reorder columns (verified in gateway)
	 */
	async handleReorderColumn(
		userId: string,
		data: ReorderColumnData,
		server: Server,
	): Promise<void> {
		try {
			// Verify user has access to this retro
			await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

			// Verify user is the facilitator (column reorder is facilitator-only)
			await this.wsAuthorizationService.verifyFacilitator(userId, data.retroId);

			const updatedBoard = await this.boardsService.reorderColumn(
				data.retroId,
				data.columnId,
				data.newOrder,
			);

			// Emit the reordered columns to all clients in the retro
			const columnOrders = updatedBoard.columns.map((col) => ({
				id: col.id,
				order: col.order,
			}));

			server.to(data.retroId).emit('column:reordered', {
				columns: columnOrders,
			});

			void this.eventTrackingService.trackEvent(userId, 'column.reorder', {
				retroId: data.retroId,
				columnId: data.columnId,
				newOrder: data.newOrder,
			});
		} catch (error) {
			this.logger.error('Failed to reorder column:', error);
			throw new WsException('Failed to reorder column');
		}
	}
}
