import { Test, TestingModule } from '@nestjs/testing';
import { WsException } from '@nestjs/websockets';
import { BadRequestException } from '@nestjs/common';
import { VoteHandler } from '../vote.handler';
import { VotingService } from '../../../modules/voting/voting.service';
import { RetrospectivesService } from '../../../modules/retrospectives/retrospectives.service';
import { WsAuthorizationService } from '../../ws-authorization.service';
import type { Retrospective, Vote } from '@retro/shared-types';

describe('VoteHandler', () => {
	let handler: VoteHandler;
	let votingService: jest.Mocked<VotingService>;
	let retrospectivesService: jest.Mocked<RetrospectivesService>;
	let wsAuthorizationService: jest.Mocked<WsAuthorizationService>;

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

	const mockVote: Vote = {
		id: 'vote-1',
		userId: 'user-1',
		cardId: 'card-1',
		retrospectiveId: 'retro-1',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(async () => {
		mockEmit.mockClear();
		mockServer.to.mockClear();
		mockServer.to.mockReturnValue({ emit: mockEmit });

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				VoteHandler,
				{
					provide: VotingService,
					useValue: {
						addVoteAtomic: jest.fn(),
						removeVote: jest.fn(),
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
			],
		}).compile();

		handler = module.get<VoteHandler>(VoteHandler);
		votingService = module.get(VotingService);
		retrospectivesService = module.get(RetrospectivesService);
		wsAuthorizationService = module.get(WsAuthorizationService);
	});

	describe('handleAddVote', () => {
		const addVoteData = { cardId: 'card-1', retroId: 'retro-1' };

		it('should verify retro access before adding vote', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			votingService.addVoteAtomic.mockResolvedValue(mockVote);

			await handler.handleAddVote('user-1', addVoteData, mockServer);

			expect(wsAuthorizationService.verifyRetroAccess).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should throw WsException when retrospective not found', async () => {
			retrospectivesService.findById.mockResolvedValue(null);

			await expect(handler.handleAddVote('user-1', addVoteData, mockServer)).rejects.toThrow(
				WsException,
			);
		});

		it('should call addVoteAtomic with retro vote limits', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			votingService.addVoteAtomic.mockResolvedValue(mockVote);

			await handler.handleAddVote('user-1', addVoteData, mockServer);

			expect(votingService.addVoteAtomic).toHaveBeenCalledWith(
				'card-1',
				'user-1',
				'retro-1',
				5, // maxVotesPerUser from retro
				1, // maxVotesPerCard from retro
			);
		});

		it('should emit vote:added to retro room on success', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			votingService.addVoteAtomic.mockResolvedValue(mockVote);

			await handler.handleAddVote('user-1', addVoteData, mockServer);

			expect(mockServer.to).toHaveBeenCalledWith('retro-1');
			expect(mockEmit).toHaveBeenCalledWith('vote:added', {
				cardId: 'card-1',
				userId: 'user-1',
			});
		});

		it('should wrap service errors in WsException', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			votingService.addVoteAtomic.mockRejectedValue(
				new BadRequestException('Vote limit reached (max 5 votes)'),
			);

			await expect(handler.handleAddVote('user-1', addVoteData, mockServer)).rejects.toThrow(
				WsException,
			);
		});

		it('should propagate WsException from access check', async () => {
			wsAuthorizationService.verifyRetroAccess.mockRejectedValue(new WsException('Access denied'));

			await expect(handler.handleAddVote('user-1', addVoteData, mockServer)).rejects.toThrow(
				WsException,
			);
		});
	});

	describe('handleRemoveVote', () => {
		const removeVoteData = { cardId: 'card-1', retroId: 'retro-1' };

		it('should verify retro access before removing vote', async () => {
			votingService.removeVote.mockResolvedValue(true);

			await handler.handleRemoveVote('user-1', removeVoteData, mockServer);

			expect(wsAuthorizationService.verifyRetroAccess).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should call removeVote and emit vote:removed', async () => {
			votingService.removeVote.mockResolvedValue(true);

			await handler.handleRemoveVote('user-1', removeVoteData, mockServer);

			expect(votingService.removeVote).toHaveBeenCalledWith('card-1', 'user-1');
			expect(mockServer.to).toHaveBeenCalledWith('retro-1');
			expect(mockEmit).toHaveBeenCalledWith('vote:removed', {
				cardId: 'card-1',
				userId: 'user-1',
			});
		});
	});
});
