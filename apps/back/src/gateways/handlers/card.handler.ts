import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import { WsException } from '@nestjs/websockets';
import { CardsService } from '../../modules/cards/cards.service';
import { RetrospectivesService } from '../../modules/retrospectives/retrospectives.service';
import { EventTrackingService } from '../../modules/event-tracking/event-tracking.service';
import { WsAuthorizationService } from '../ws-authorization.service';

export interface CreateCardData {
	content: string;
	columnId: string;
	retroId: string;
}

export interface UpdateCardData {
	cardId: string;
	content?: string;
	retroId: string;
	version: number;
}

export interface DeleteCardData {
	cardId: string;
	retroId: string;
}

export interface MoveCardData {
	cardId: string;
	columnId: string;
	order: number;
	retroId: string;
}

export interface GroupCardsData {
	cardId: string;
	targetCardId: string;
	retroId: string;
}

export interface UngroupCardData {
	cardId: string;
	retroId: string;
}

@Injectable()
export class CardHandler {
	constructor(
		private readonly cardsService: CardsService,
		private readonly retrospectivesService: RetrospectivesService,
		private readonly wsAuthorizationService: WsAuthorizationService,
		private readonly eventTrackingService: EventTrackingService,
	) {}

	/**
	 * Handle card creation with card limit validation.
	 * Uses an atomic transaction with row-level locking to prevent
	 * TOCTOU race conditions where concurrent requests bypass limits.
	 */
	async handleCreateCard(userId: string, data: CreateCardData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		// Validate content length
		if (data.content && data.content.length > 5000) {
			throw new WsException('Card content exceeds maximum length of 5000 characters');
		}

		const retro = await this.retrospectivesService.findById(data.retroId);
		const maxCardsPerUser = retro?.maxCardsPerUser ?? 0;

		let card;
		try {
			card = await this.cardsService.createWithLimitCheck(
				{
					content: data.content,
					columnId: data.columnId,
					retrospectiveId: data.retroId,
				},
				userId,
				maxCardsPerUser,
			);
		} catch (error) {
			if (error instanceof Error) {
				throw new WsException(error.message);
			}
			throw error;
		}

		server.to(data.retroId).emit('card:created', card);
	}

	/**
	 * Handle card update with optimistic locking.
	 * Passes the client's version to detect concurrent modifications.
	 */
	async handleUpdateCard(userId: string, data: UpdateCardData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		if (data.content && data.content.length > 5000) {
			throw new WsException('Card content exceeds maximum length of 5000 characters');
		}

		let card;
		try {
			card = await this.cardsService.update(
				data.cardId,
				{ content: data.content },
				userId,
				data.version,
			);
		} catch (error) {
			if (error instanceof Error) {
				throw new WsException(error.message);
			}
			throw error;
		}

		server.to(data.retroId).emit('card:updated', card);
	}

	/**
	 * Handle card deletion
	 */
	async handleDeleteCard(userId: string, data: DeleteCardData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		await this.cardsService.delete(data.cardId, userId);

		server.to(data.retroId).emit('card:deleted', data.cardId);
	}

	/**
	 * Handle card move
	 */
	async handleMoveCard(userId: string, data: MoveCardData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const card = await this.cardsService.move(data.cardId, data.columnId, data.order);

		server.to(data.retroId).emit('card:moved', {
			cardId: card.id,
			columnId: card.columnId,
			order: card.order,
		});
	}

	/**
	 * Handle card grouping
	 */
	async handleGroupCards(userId: string, data: GroupCardsData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const groupId = data.targetCardId;

		// Set groupId on the dragged card
		await this.cardsService.setGroupId(data.cardId, groupId);

		// Also set groupId on the target card (makes it the group representative)
		const targetCard = await this.cardsService.findById(data.targetCardId);
		if (targetCard && !targetCard.groupId) {
			await this.cardsService.setGroupId(data.targetCardId, groupId);
			// Emit grouped event for the target card too
			server.to(data.retroId).emit('card:grouped', {
				cardId: data.targetCardId,
				groupId,
				userId,
			});
		}

		server.to(data.retroId).emit('card:grouped', {
			cardId: data.cardId,
			groupId,
			userId,
		});

		void this.eventTrackingService.trackEvent(userId, 'card.group', {
			retroId: data.retroId,
			cardId: data.cardId,
			targetCardId: data.targetCardId,
		});
	}

	/**
	 * Handle card ungrouping
	 */
	async handleUngroupCard(userId: string, data: UngroupCardData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		// Get the card to find its groupId before ungrouping
		const card = await this.cardsService.findById(data.cardId);
		const groupId = card?.groupId;

		await this.cardsService.setGroupId(data.cardId, null);

		server.to(data.retroId).emit('card:ungrouped', {
			cardId: data.cardId,
		});

		// If there was a group, check if only one card remains
		if (groupId) {
			const remainingCards = await this.cardsService.findByGroupId(groupId);
			if (remainingCards.length === 1) {
				// Ungroup the last remaining card
				await this.cardsService.setGroupId(remainingCards[0].id, null);
				server.to(data.retroId).emit('card:ungrouped', {
					cardId: remainingCards[0].id,
				});
			}
		}
	}
}
