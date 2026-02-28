import { Injectable, BadRequestException } from '@nestjs/common';
import type { Server } from 'socket.io';
import { WsException } from '@nestjs/websockets';
import { ReactionsService } from '../../modules/reactions/reactions.service';
import { RetrospectivesService } from '../../modules/retrospectives/retrospectives.service';
import { EventTrackingService } from '../../modules/event-tracking/event-tracking.service';
import { WsAuthorizationService } from '../ws-authorization.service';

export interface AddReactionData {
	cardId: string;
	emoji: string;
	retroId: string;
}

export interface RemoveReactionData {
	cardId: string;
	emoji: string;
	retroId: string;
}

// Valid emoji reactions (subset of common emojis)
export const VALID_EMOJIS = ['👍', '👎', '❤️', '🎉', '🤔', '👏', '🔥', '😂', '😮', '😢'];

@Injectable()
export class ReactionHandler {
	constructor(
		private readonly reactionsService: ReactionsService,
		private readonly retrospectivesService: RetrospectivesService,
		private readonly wsAuthorizationService: WsAuthorizationService,
		private readonly eventTrackingService: EventTrackingService,
	) {}

	/**
	 * Handle adding a reaction to a card
	 */
	async handleAddReaction(userId: string, data: AddReactionData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		// Validate emoji
		if (!VALID_EMOJIS.includes(data.emoji)) {
			throw new WsException(`Invalid emoji. Valid emojis are: ${VALID_EMOJIS.join(', ')}`);
		}

		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		try {
			await this.reactionsService.addReaction(data.cardId, userId, data.retroId, data.emoji);
		} catch (error) {
			if (error instanceof BadRequestException) {
				throw new WsException(error.message);
			}
			throw error;
		}

		void this.eventTrackingService.trackEvent(userId, 'reaction.add', {
			retroId: data.retroId,
			cardId: data.cardId,
			emoji: data.emoji,
		});

		server.to(data.retroId).emit('reaction:added', {
			cardId: data.cardId,
			emoji: data.emoji,
			userId: userId,
		});
	}

	/**
	 * Handle removing a reaction from a card
	 */
	async handleRemoveReaction(
		userId: string,
		data: RemoveReactionData,
		server: Server,
	): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		// Validate emoji
		if (!VALID_EMOJIS.includes(data.emoji)) {
			throw new WsException(`Invalid emoji. Valid emojis are: ${VALID_EMOJIS.join(', ')}`);
		}

		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		try {
			await this.reactionsService.removeReaction(data.cardId, userId, data.emoji);
		} catch (error) {
			if (error instanceof BadRequestException) {
				throw new WsException(error.message);
			}
			throw error;
		}

		server.to(data.retroId).emit('reaction:removed', {
			cardId: data.cardId,
			emoji: data.emoji,
			userId: userId,
		});
	}
}
