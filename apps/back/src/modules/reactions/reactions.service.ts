import { Injectable, BadRequestException } from '@nestjs/common';
import type { Reaction, ReactionSummary } from '@retro/shared-types';
import { ReactionsRepository } from '../../repositories/reactions.repository';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';

@Injectable()
export class ReactionsService {
	constructor(
		private reactionsRepository: ReactionsRepository,
		private retrospectivesService: RetrospectivesService,
	) {}

	async addReaction(
		cardId: string,
		userId: string,
		retrospectiveId: string,
		emoji: string,
	): Promise<Reaction> {
		const retro = await this.retrospectivesService.findById(retrospectiveId);
		if (!retro) {
			throw new BadRequestException('Retrospective not found');
		}

		// Check if user already reacted with this emoji on this card
		const hasReacted = await this.reactionsRepository.hasUserReacted(userId, cardId, emoji);
		if (hasReacted) {
			throw new BadRequestException('Already reacted with this emoji on this card');
		}

		return this.reactionsRepository.create({
			userId,
			cardId,
			retrospectiveId,
			emoji,
		});
	}

	async removeReaction(cardId: string, userId: string, emoji: string): Promise<boolean> {
		const reaction = await this.reactionsRepository.findUserReactionForCard(userId, cardId, emoji);
		if (!reaction) {
			throw new BadRequestException('Reaction not found');
		}
		return this.reactionsRepository.delete(reaction.id);
	}

	async getReactionSummary(retrospectiveId: string): Promise<ReactionSummary[]> {
		return this.reactionsRepository.getReactionSummary(retrospectiveId);
	}

	async getUserReactions(userId: string, retrospectiveId: string): Promise<Reaction[]> {
		return this.reactionsRepository.findByUser(userId, retrospectiveId);
	}

	async hasUserReacted(userId: string, cardId: string, emoji: string): Promise<boolean> {
		return this.reactionsRepository.hasUserReacted(userId, cardId, emoji);
	}
}
