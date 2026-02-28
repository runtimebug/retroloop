import {
	Injectable,
	Inject,
	NotFoundException,
	ForbiddenException,
	BadRequestException,
	ConflictException,
} from '@nestjs/common';
import { eq, and, max, sql } from 'drizzle-orm';
import type { Card, CreateCardDto, UpdateCardDto } from '@retro/shared-types';
import { CardsRepository } from '../../repositories/cards.repository';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { createPaginatedResult } from '../../common/dto/pagination.dto';
import { EventTrackingService } from '../event-tracking';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import { cards } from '../../database/schema';

@Injectable()
export class CardsService {
	constructor(
		private cardsRepository: CardsRepository,
		private eventTrackingService: EventTrackingService,
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
	) {}

	async findById(id: string): Promise<Card | null> {
		return this.cardsRepository.findById(id);
	}

	async findByRetrospective(retrospectiveId: string): Promise<Card[]> {
		return this.cardsRepository.findByRetrospective(retrospectiveId);
	}

	async findByRetrospectivePaginated(
		retrospectiveId: string,
		page: number,
		limit: number,
	): Promise<PaginatedResult<Card>> {
		const offset = (page - 1) * limit;
		const { data, total } = await this.cardsRepository.findByRetrospectivePaginated(
			retrospectiveId,
			offset,
			limit,
		);
		return createPaginatedResult(data, total, page, limit);
	}

	async countByAuthorAndRetrospective(authorId: string, retrospectiveId: string): Promise<number> {
		return this.cardsRepository.countByAuthorAndRetrospective(authorId, retrospectiveId);
	}

	async findByColumn(columnId: string): Promise<Card[]> {
		return this.cardsRepository.findByColumn(columnId);
	}

	async create(dto: CreateCardDto, authorId: string): Promise<Card> {
		const order = (await this.cardsRepository.getMaxOrderInColumn(dto.columnId)) + 1;
		const card = await this.cardsRepository.create({
			content: dto.content,
			authorId,
			retrospectiveId: dto.retrospectiveId,
			columnId: dto.columnId,
			order,
			groupId: undefined,
			published: false,
		});
		void this.eventTrackingService.trackEvent(authorId, 'card.create', {
			cardId: card.id,
			retrospectiveId: dto.retrospectiveId,
		});
		return card;
	}

	/**
	 * Atomically check card limit and create a card within a transaction.
	 * Uses SELECT ... FOR UPDATE on the retrospective row to serialize
	 * concurrent card creation and prevent TOCTOU race conditions.
	 */
	async createWithLimitCheck(
		dto: CreateCardDto,
		authorId: string,
		maxCardsPerUser: number,
	): Promise<Card> {
		const result = await this.db.transaction(async (tx) => {
			// Lock the retrospective row to serialize card creation for this retro
			await tx.execute(
				sql`SELECT id FROM retrospectives WHERE id = ${dto.retrospectiveId} FOR UPDATE`,
			);

			// Check per-user card limit
			if (maxCardsPerUser > 0) {
				const countResult = await tx
					.select({ count: sql<number>`count(*)::int` })
					.from(cards)
					.where(and(eq(cards.authorId, authorId), eq(cards.retrospectiveId, dto.retrospectiveId)));
				const userCardCount = countResult[0]?.count ?? 0;
				if (userCardCount >= maxCardsPerUser) {
					throw new BadRequestException(
						`Card limit reached (max ${maxCardsPerUser} cards per user)`,
					);
				}
			}

			// Get the next order value within the transaction
			const orderResult = await tx
				.select({ maxOrder: max(cards.order) })
				.from(cards)
				.where(eq(cards.columnId, dto.columnId));
			const order = (orderResult[0]?.maxOrder ?? -1) + 1;

			// Insert the card within the same transaction
			const inserted = await tx
				.insert(cards)
				.values({
					content: dto.content,
					authorId,
					retrospectiveId: dto.retrospectiveId,
					columnId: dto.columnId,
					order,
					groupId: undefined,
					published: false,
				})
				.returning();
			return inserted[0];
		});

		const card: Card = {
			id: result.id,
			content: result.content,
			authorId: result.authorId,
			retrospectiveId: result.retrospectiveId,
			columnId: result.columnId,
			type: result.type,
			order: result.order,
			groupId: result.groupId ?? undefined,
			published: result.published,
			version: result.version,
			createdAt: result.createdAt,
			updatedAt: result.updatedAt,
		};

		void this.eventTrackingService.trackEvent(authorId, 'card.create', {
			cardId: card.id,
			retrospectiveId: dto.retrospectiveId,
		});

		return card;
	}

	async update(id: string, dto: UpdateCardDto, userId: string, version?: number): Promise<Card> {
		const card = await this.cardsRepository.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}
		if (card.authorId !== userId) {
			throw new ForbiddenException('Only author can edit card');
		}
		if (version !== undefined) {
			const updated = await this.cardsRepository.updateWithVersion(id, dto, version);
			if (!updated) {
				throw new ConflictException(
					'Card was modified by another user. Please refresh and try again.',
				);
			}
			return updated;
		}
		const updated = await this.cardsRepository.update(id, dto);
		return updated!;
	}

	async move(id: string, columnId: string, order: number): Promise<Card> {
		const card = await this.cardsRepository.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}
		const updated = await this.cardsRepository.update(id, { columnId, order, published: true });
		return updated!;
	}

	async publish(id: string): Promise<Card> {
		const card = await this.cardsRepository.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}
		const updated = await this.cardsRepository.update(id, { published: true });
		return updated!;
	}

	async delete(id: string, userId: string): Promise<boolean> {
		const card = await this.cardsRepository.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}
		if (card.authorId !== userId) {
			throw new ForbiddenException('Only author can delete card');
		}
		return this.cardsRepository.delete(id);
	}

	async setGroupId(id: string, groupId: string | null): Promise<Card> {
		const card = await this.cardsRepository.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}
		const updated = await this.cardsRepository.update(id, { groupId });
		return updated!;
	}

	async findByGroupId(groupId: string): Promise<Card[]> {
		return this.cardsRepository.findByGroupId(groupId);
	}
}
