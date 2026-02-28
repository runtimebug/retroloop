import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { CardsService } from '../cards.service';
import { CardsRepository } from '../../../repositories/cards.repository';
import { EventTrackingService } from '../../event-tracking';
import { DATABASE_CONNECTION } from '../../../database';
import type { Card, CreateCardDto, UpdateCardDto, CardType } from '@retro/shared-types';

describe('CardsService', () => {
	let service: CardsService;
	let cardsRepository: jest.Mocked<CardsRepository>;

	const mockCard: Card = {
		id: 'card-1',
		content: 'Test card content',
		authorId: 'user-1',
		retrospectiveId: 'retro-1',
		columnId: 'column-1',
		type: 'positive' as CardType,
		order: 0,
		version: 1,
		published: false,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CardsService,
				{
					provide: CardsRepository,
					useValue: {
						findById: jest.fn(),
						findByRetrospective: jest.fn(),
						findByColumn: jest.fn(),
						findByGroupId: jest.fn(),
						create: jest.fn(),
						update: jest.fn(),
						delete: jest.fn(),
						getMaxOrderInColumn: jest.fn(),
					},
				},
				{
					provide: EventTrackingService,
					useValue: {
						trackEvent: jest.fn().mockResolvedValue(undefined),
					},
				},
				{
					provide: DATABASE_CONNECTION,
					useValue: {
						transaction: jest.fn(),
					},
				},
			],
		}).compile();

		service = module.get<CardsService>(CardsService);
		cardsRepository = module.get(CardsRepository);
	});

	describe('findById', () => {
		it('should return card by id', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);

			const result = await service.findById('card-1');

			expect(result).toEqual(mockCard);
			expect(cardsRepository.findById).toHaveBeenCalledWith('card-1');
		});

		it('should return null when card not found', async () => {
			cardsRepository.findById.mockResolvedValue(null);

			const result = await service.findById('non-existent');

			expect(result).toBeNull();
		});
	});

	describe('findByRetrospective', () => {
		it('should return all cards for a retrospective', async () => {
			const cards = [mockCard, { ...mockCard, id: 'card-2' }];
			cardsRepository.findByRetrospective.mockResolvedValue(cards);

			const result = await service.findByRetrospective('retro-1');

			expect(result).toEqual(cards);
			expect(cardsRepository.findByRetrospective).toHaveBeenCalledWith('retro-1');
		});
	});

	describe('findByColumn', () => {
		it('should return all cards in a column', async () => {
			const cards = [mockCard];
			cardsRepository.findByColumn.mockResolvedValue(cards);

			const result = await service.findByColumn('column-1');

			expect(result).toEqual(cards);
			expect(cardsRepository.findByColumn).toHaveBeenCalledWith('column-1');
		});
	});

	describe('create', () => {
		const createCardDto: CreateCardDto = {
			content: 'New card content',
			retrospectiveId: 'retro-1',
			columnId: 'column-1',
			type: 'positive' as CardType,
		};

		it('should create a new card with correct order', async () => {
			cardsRepository.getMaxOrderInColumn.mockResolvedValue(2);
			cardsRepository.create.mockResolvedValue(mockCard);

			const result = await service.create(createCardDto, 'user-1');

			expect(result).toEqual(mockCard);
			expect(cardsRepository.getMaxOrderInColumn).toHaveBeenCalledWith('column-1');
			expect(cardsRepository.create).toHaveBeenCalledWith({
				content: createCardDto.content,
				authorId: 'user-1',
				retrospectiveId: createCardDto.retrospectiveId,
				columnId: createCardDto.columnId,
				order: 3,
				groupId: undefined,
				published: false,
			});
		});
	});

	describe('update', () => {
		const updateCardDto: UpdateCardDto = {
			content: 'Updated content',
		};

		it('should update card when user is author', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);
			cardsRepository.update.mockResolvedValue({ ...mockCard, ...updateCardDto });

			const result = await service.update('card-1', updateCardDto, 'user-1');

			expect(result.content).toBe('Updated content');
			expect(cardsRepository.update).toHaveBeenCalledWith('card-1', updateCardDto);
		});

		it('should throw NotFoundException when card not found', async () => {
			cardsRepository.findById.mockResolvedValue(null);

			await expect(service.update('card-1', updateCardDto, 'user-1')).rejects.toThrow(
				NotFoundException,
			);
		});

		it('should throw ForbiddenException when user is not author', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);

			await expect(service.update('card-1', updateCardDto, 'different-user')).rejects.toThrow(
				ForbiddenException,
			);
		});
	});

	describe('move', () => {
		it('should move card to new column with new order', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);
			cardsRepository.update.mockResolvedValue({ ...mockCard, columnId: 'column-2', order: 1 });

			const result = await service.move('card-1', 'column-2', 1);

			expect(result.columnId).toBe('column-2');
			expect(result.order).toBe(1);
			expect(cardsRepository.update).toHaveBeenCalledWith('card-1', {
				columnId: 'column-2',
				order: 1,
				published: true,
			});
		});

		it('should throw NotFoundException when card not found', async () => {
			cardsRepository.findById.mockResolvedValue(null);

			await expect(service.move('card-1', 'column-2', 1)).rejects.toThrow(NotFoundException);
		});
	});

	describe('publish', () => {
		it('should publish a card', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);
			cardsRepository.update.mockResolvedValue({ ...mockCard, published: true });

			const result = await service.publish('card-1');

			expect(result.published).toBe(true);
			expect(cardsRepository.update).toHaveBeenCalledWith('card-1', { published: true });
		});

		it('should throw NotFoundException when card not found', async () => {
			cardsRepository.findById.mockResolvedValue(null);

			await expect(service.publish('card-1')).rejects.toThrow(NotFoundException);
		});
	});

	describe('delete', () => {
		it('should delete card when user is author', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);
			cardsRepository.delete.mockResolvedValue(true);

			const result = await service.delete('card-1', 'user-1');

			expect(result).toBe(true);
			expect(cardsRepository.delete).toHaveBeenCalledWith('card-1');
		});

		it('should throw NotFoundException when card not found', async () => {
			cardsRepository.findById.mockResolvedValue(null);

			await expect(service.delete('card-1', 'user-1')).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException when user is not author', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);

			await expect(service.delete('card-1', 'different-user')).rejects.toThrow(ForbiddenException);
		});
	});

	describe('setGroupId', () => {
		it('should set group id for a card', async () => {
			cardsRepository.findById.mockResolvedValue(mockCard);
			cardsRepository.update.mockResolvedValue({ ...mockCard, groupId: 'group-1' });

			const result = await service.setGroupId('card-1', 'group-1');

			expect(result.groupId).toBe('group-1');
			expect(cardsRepository.update).toHaveBeenCalledWith('card-1', { groupId: 'group-1' });
		});

		it('should clear group id when null is passed', async () => {
			const cardWithGroup = { ...mockCard, groupId: 'group-1' };
			cardsRepository.findById.mockResolvedValue(cardWithGroup);
			cardsRepository.update.mockResolvedValue({ ...cardWithGroup, groupId: undefined });

			const result = await service.setGroupId('card-1', null);

			expect(result.groupId).toBeUndefined();
		});

		it('should throw NotFoundException when card not found', async () => {
			cardsRepository.findById.mockResolvedValue(null);

			await expect(service.setGroupId('card-1', 'group-1')).rejects.toThrow(NotFoundException);
		});
	});

	describe('findByGroupId', () => {
		it('should return all cards in a group', async () => {
			const cards = [
				{ ...mockCard, groupId: 'group-1' },
				{ ...mockCard, id: 'card-2', groupId: 'group-1' },
			];
			cardsRepository.findByGroupId.mockResolvedValue(cards);

			const result = await service.findByGroupId('group-1');

			expect(result).toEqual(cards);
			expect(cardsRepository.findByGroupId).toHaveBeenCalledWith('group-1');
		});
	});
});
