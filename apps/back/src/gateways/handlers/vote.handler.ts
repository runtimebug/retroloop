import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import { WsException } from '@nestjs/websockets';
import { VotingService } from '../../modules/voting/voting.service';
import { RetrospectivesService } from '../../modules/retrospectives/retrospectives.service';
import { WsAuthorizationService } from '../ws-authorization.service';

export interface AddVoteData {
	cardId: string;
	retroId: string;
}

export interface RemoveVoteData {
	cardId: string;
	retroId: string;
}

@Injectable()
export class VoteHandler {
	constructor(
		private readonly votingService: VotingService,
		private readonly retrospectivesService: RetrospectivesService,
		private readonly wsAuthorizationService: WsAuthorizationService,
	) {}

	/**
	 * Handle adding a vote with limit validation.
	 * Uses an atomic transaction with row-level locking to prevent
	 * TOCTOU race conditions where concurrent requests bypass limits.
	 */
	async handleAddVote(userId: string, data: AddVoteData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		try {
			await this.votingService.addVoteAtomic(
				data.cardId,
				userId,
				data.retroId,
				retro.maxVotesPerUser,
				retro.maxVotesPerCard,
			);
		} catch (error) {
			if (error instanceof Error) {
				throw new WsException(error.message);
			}
			throw error;
		}

		server.to(data.retroId).emit('vote:added', {
			cardId: data.cardId,
			userId: userId,
		});
	}

	/**
	 * Handle removing a vote
	 */
	async handleRemoveVote(userId: string, data: RemoveVoteData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		await this.votingService.removeVote(data.cardId, userId);

		server.to(data.retroId).emit('vote:removed', {
			cardId: data.cardId,
			userId: userId,
		});
	}
}
