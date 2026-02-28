import { Test, TestingModule } from '@nestjs/testing';
import { WsException } from '@nestjs/websockets';
import { BadRequestException } from '@nestjs/common';
import { CardHandler } from '../card.handler';
import { CardsService } from '../../../modules/cards/cards.service';
import { RetrospectivesService } from '../../../modules/retrospectives/retrospectives.service';
import { WsAuthorizationService } from '../../ws-authorization.service';
import { EventTrackingService } from '../../../modules/event-tracking/event-tracking.service';
import type { Card, Retrospective } from '@retro/shared-types';

describe('CardHandler', () => {
	let handler: CardHandler;
	let cardsService: jest.Mocked<CardsService>;
	let retrospectivesService: jest.Mocked<RetrospectivesService>;
	let wsAuthorizationService: jest.Mocked<WsAuthorizationService>;
	let eventTrackingService: jest.Mocked<EventTrackingService>;

	const mockEmit = jest.fn();
	const mockServer = {
		to: jest.fn().mockReturnValue({ emit: mockEmit }),
	} as any;

	const mockRetro: Retrospective = {
		id: 'retro-1',
		title: 'Test Retro',
		workspaceId: 'ws-1',
		facilitatorId: 'user-1',
		maxVotesPerUser: 5,
		maxVotesPerCard: 1,
		maxCardsPerUser: 10,
		timerDuration: 300,
		isPublic: false,
		allowParticipantTimers: false,
		enableReactions: false,
		enableSearchFilter: false,
		isDemo: false,
		isBlindVoting: false,
		isCompleted: false,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockCard: Card = {
		id: 'card-1',
		content: 'Test card',
		authorId: 'user-1',
		retrospectiveId: 'retro-1',
		columnId: 'col-1',
		type: '',
		order: 0,
		groupId: undefined,
		published: false,
		version: 1,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(async () => {
		mockEmit.mockClear();
		mockServer.to.mockClear();
		mockServer.to.mockReturnValue({ emit: mockEmit });

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CardHandler,
				{
					provide: CardsService,
					useValue: {
						createWithLimitCheck: jest.fn(),
						update: jest.fn(),
						delete: jest.fn(),
						move: jest.fn(),
						setGroupId: jest.fn(),
						findById: jest.fn(),
						findByGroupId: jest.fn(),
					},
				},
				{
					provide: RetrospectivesService,
					useValue: {
						findById: jest.fn(),
					},
				},
				{
					provide: WsAuthorizationService,
					useValue: {
						verifyRetroAccess: jest.fn().mockResolvedValue(undefined),
					},
				},
				{
					provide: EventTrackingService,
					useValue: {
						trackEvent: jest.fn().mockResolvedValue(undefined),
					},
				},
			],
		}).compile();

		handler = module.get<CardHandler>(CardHandler);
		cardsService = module.get(CardsService);
		retrospectivesService = module.get(RetrospectivesService);
		wsAuthorizationService = module.get(WsAuthorizationService);
		eventTrackingService = module.get(EventTrackingService);
	});

	describe('handleCreateCard', () => {
		const createData = {
			content: 'New card content',
			columnId: 'col-1',
			retroId: 'retro-1',
		};

		it('should verify retro access', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			cardsService.createWithLimitCheck.mockResolvedValue(mockCard);

			await handler.handleCreateCard('user-1', createData, mockServer);

			expect(wsAuthorizationService.verifyRetroAccess).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should throw WsException when content exceeds 5000 characters', async () => {
			const longContent = { ...createData, content: 'a'.repeat(5001) };

			await expect(handler.handleCreateCard('user-1', longContent, mockServer)).rejects.toThrow(
				WsException,
			);
		});

		it('should call createWithLimitCheck with retro maxCardsPerUser', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			cardsService.createWithLimitCheck.mockResolvedValue(mockCard);

			await handler.handleCreateCard('user-1', createData, mockServer);

			expect(cardsService.createWithLimitCheck).toHaveBeenCalledWith(
				{
					content: 'New card content',
					columnId: 'col-1',
					retrospectiveId: 'retro-1',
				},
				'user-1',
				10, // maxCardsPerUser from retro
			);
		});

		it('should emit card:created to retro room', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			cardsService.createWithLimitCheck.mockResolvedValue(mockCard);

			await handler.handleCreateCard('user-1', createData, mockServer);

			expect(mockServer.to).toHaveBeenCalledWith('retro-1');
			expect(mockEmit).toHaveBeenCalledWith('card:created', mockCard);
		});

		it('should wrap service errors in WsException', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			cardsService.createWithLimitCheck.mockRejectedValue(
				new BadRequestException('Card limit reached'),
			);

			await expect(handler.handleCreateCard('user-1', createData, mockServer)).rejects.toThrow(
				WsException,
			);
		});

		it('should use 0 for maxCardsPerUser when retro not found', async () => {
			retrospectivesService.findById.mockResolvedValue(null);
			cardsService.createWithLimitCheck.mockResolvedValue(mockCard);

			await handler.handleCreateCard('user-1', createData, mockServer);

			expect(cardsService.createWithLimitCheck).toHaveBeenCalledWith(
				expect.anything(),
				'user-1',
				0,
			);
		});
	});

	describe('handleUpdateCard', () => {
		const updateData = {
			cardId: 'card-1',
			content: 'Updated content',
			retroId: 'retro-1',
			version: 1,
		};

		it('should verify retro access', async () => {
			cardsService.update.mockResolvedValue(mockCard);

			await handler.handleUpdateCard('user-1', updateData, mockServer);

			expect(wsAuthorizationService.verifyRetroAccess).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should throw WsException when content exceeds 5000 characters', async () => {
			const longUpdate = { ...updateData, content: 'a'.repeat(5001) };

			await expect(handler.handleUpdateCard('user-1', longUpdate, mockServer)).rejects.toThrow(
				WsException,
			);
		});

		it('should call update with version for optimistic locking', async () => {
			cardsService.update.mockResolvedValue(mockCard);

			await handler.handleUpdateCard('user-1', updateData, mockServer);

			expect(cardsService.update).toHaveBeenCalledWith(
				'card-1',
				{ content: 'Updated content' },
				'user-1',
				1,
			);
		});

		it('should emit card:updated to retro room', async () => {
			cardsService.update.mockResolvedValue(mockCard);

			await handler.handleUpdateCard('user-1', updateData, mockServer);

			expect(mockServer.to).toHaveBeenCalledWith('retro-1');
			expect(mockEmit).toHaveBeenCalledWith('card:updated', mockCard);
		});

		it('should wrap service update errors in WsException', async () => {
			cardsService.update.mockRejectedValue(new Error('Card was modified by another user'));

			await expect(handler.handleUpdateCard('user-1', updateData, mockServer)).rejects.toThrow(
				WsException,
			);
		});
	});

	describe('handleDeleteCard', () => {
		const deleteData = { cardId: 'card-1', retroId: 'retro-1' };

		it('should verify retro access and delete card', async () => {
			cardsService.delete.mockResolvedValue(true);

			await handler.handleDeleteCard('user-1', deleteData, mockServer);

			expect(wsAuthorizationService.verifyRetroAccess).toHaveBeenCalledWith('user-1', 'retro-1');
			expect(cardsService.delete).toHaveBeenCalledWith('card-1', 'user-1');
		});

		it('should emit card:deleted with card id', async () => {
			cardsService.delete.mockResolvedValue(true);

			await handler.handleDeleteCard('user-1', deleteData, mockServer);

			expect(mockServer.to).toHaveBeenCalledWith('retro-1');
			expect(mockEmit).toHaveBeenCalledWith('card:deleted', 'card-1');
		});
	});

	describe('handleMoveCard', () => {
		const moveData = {
			cardId: 'card-1',
			columnId: 'col-2',
			order: 3,
			retroId: 'retro-1',
		};

		it('should verify retro access', async () => {
			const movedCard = { ...mockCard, columnId: 'col-2', order: 3 };
			cardsService.move.mockResolvedValue(movedCard);

			await handler.handleMoveCard('user-1', moveData, mockServer);

			expect(wsAuthorizationService.verifyRetroAccess).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should move card and emit card:moved', async () => {
			const movedCard = { ...mockCard, columnId: 'col-2', order: 3 };
			cardsService.move.mockResolvedValue(movedCard);

			await handler.handleMoveCard('user-1', moveData, mockServer);

			expect(cardsService.move).toHaveBeenCalledWith('card-1', 'col-2', 3);
			expect(mockEmit).toHaveBeenCalledWith('card:moved', {
				cardId: 'card-1',
				columnId: 'col-2',
				order: 3,
			});
		});
	});

	describe('handleGroupCards', () => {
		const groupData = {
			cardId: 'card-2',
			targetCardId: 'card-1',
			retroId: 'retro-1',
		};

		it('should set groupId on dragged card', async () => {
			cardsService.findById.mockResolvedValue({ ...mockCard, groupId: undefined });
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleGroupCards('user-1', groupData, mockServer);

			expect(cardsService.setGroupId).toHaveBeenCalledWith('card-2', 'card-1');
		});

		it('should set groupId on target card when it has no existing groupId', async () => {
			cardsService.findById.mockResolvedValue({ ...mockCard, groupId: undefined });
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleGroupCards('user-1', groupData, mockServer);

			// Both the dragged card and the target card get the groupId set
			expect(cardsService.setGroupId).toHaveBeenCalledWith('card-1', 'card-1');
			expect(cardsService.setGroupId).toHaveBeenCalledWith('card-2', 'card-1');
		});

		it('should not set groupId on target card when it already has one', async () => {
			cardsService.findById.mockResolvedValue({ ...mockCard, groupId: 'existing-group' });
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleGroupCards('user-1', groupData, mockServer);

			// setGroupId should only be called for the dragged card
			expect(cardsService.setGroupId).toHaveBeenCalledTimes(1);
			expect(cardsService.setGroupId).toHaveBeenCalledWith('card-2', 'card-1');
		});

		it('should emit card:grouped for target card when it has no groupId', async () => {
			cardsService.findById.mockResolvedValue({ ...mockCard, groupId: undefined });
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleGroupCards('user-1', groupData, mockServer);

			// Should emit for both target card and dragged card
			expect(mockEmit).toHaveBeenCalledWith('card:grouped', {
				cardId: 'card-1',
				groupId: 'card-1',
				userId: 'user-1',
			});
			expect(mockEmit).toHaveBeenCalledWith('card:grouped', {
				cardId: 'card-2',
				groupId: 'card-1',
				userId: 'user-1',
			});
		});

		it('should only emit card:grouped for dragged card when target already grouped', async () => {
			cardsService.findById.mockResolvedValue({ ...mockCard, groupId: 'existing-group' });
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleGroupCards('user-1', groupData, mockServer);

			// Only one card:grouped emission (for the dragged card)
			expect(mockEmit).toHaveBeenCalledTimes(1);
			expect(mockEmit).toHaveBeenCalledWith('card:grouped', {
				cardId: 'card-2',
				groupId: 'card-1',
				userId: 'user-1',
			});
		});

		it('should track grouping event', async () => {
			cardsService.findById.mockResolvedValue({ ...mockCard, groupId: undefined });
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleGroupCards('user-1', groupData, mockServer);

			expect(eventTrackingService.trackEvent).toHaveBeenCalledWith('user-1', 'card.group', {
				retroId: 'retro-1',
				cardId: 'card-2',
				targetCardId: 'card-1',
			});
		});
	});

	describe('handleUngroupCard', () => {
		const ungroupData = { cardId: 'card-2', retroId: 'retro-1' };

		it('should remove groupId from card and emit card:ungrouped', async () => {
			cardsService.findById.mockResolvedValue({
				...mockCard,
				id: 'card-2',
				groupId: 'card-1',
			});
			cardsService.setGroupId.mockResolvedValue(mockCard);
			cardsService.findByGroupId.mockResolvedValue([
				{ ...mockCard, groupId: 'card-1' },
				{ ...mockCard, id: 'card-3', groupId: 'card-1' },
			]);

			await handler.handleUngroupCard('user-1', ungroupData, mockServer);

			expect(cardsService.setGroupId).toHaveBeenCalledWith('card-2', null);
			expect(mockEmit).toHaveBeenCalledWith('card:ungrouped', { cardId: 'card-2' });
		});

		it('should auto-ungroup last card when only one remains in group', async () => {
			const lastCard = { ...mockCard, id: 'card-1', groupId: 'card-1' };
			cardsService.findById.mockResolvedValue({
				...mockCard,
				id: 'card-2',
				groupId: 'card-1',
			});
			cardsService.setGroupId.mockResolvedValue(mockCard);
			cardsService.findByGroupId.mockResolvedValue([lastCard]);

			await handler.handleUngroupCard('user-1', ungroupData, mockServer);

			// Should ungroup the last remaining card
			expect(cardsService.setGroupId).toHaveBeenCalledWith('card-1', null);
			expect(mockEmit).toHaveBeenCalledWith('card:ungrouped', { cardId: 'card-1' });
		});

		it('should not auto-ungroup when more than one card remains', async () => {
			cardsService.findById.mockResolvedValue({
				...mockCard,
				id: 'card-2',
				groupId: 'card-1',
			});
			cardsService.setGroupId.mockResolvedValue(mockCard);
			cardsService.findByGroupId.mockResolvedValue([
				{ ...mockCard, groupId: 'card-1' },
				{ ...mockCard, id: 'card-3', groupId: 'card-1' },
			]);

			await handler.handleUngroupCard('user-1', ungroupData, mockServer);

			// setGroupId should only be called once (for the ungrouped card)
			expect(cardsService.setGroupId).toHaveBeenCalledTimes(1);
		});

		it('should not check remaining cards when card had no groupId', async () => {
			cardsService.findById.mockResolvedValue({
				...mockCard,
				id: 'card-2',
				groupId: undefined,
			});
			cardsService.setGroupId.mockResolvedValue(mockCard);

			await handler.handleUngroupCard('user-1', ungroupData, mockServer);

			expect(cardsService.findByGroupId).not.toHaveBeenCalled();
		});
	});
});
