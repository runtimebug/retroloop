import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { VotingService } from '../voting.service';
import { VotesRepository } from '../../../repositories/votes.repository';
import { RetrospectivesService } from '../../retrospectives/retrospectives.service';
import { EventTrackingService } from '../../event-tracking';
import { DATABASE_CONNECTION } from '../../../database';
import type { Vote, VoteSummary, Retrospective } from '@retro/shared-types';

describe('VotingService', () => {
	let service: VotingService;
	let votesRepository: jest.Mocked<VotesRepository>;
	let retrospectivesService: jest.Mocked<RetrospectivesService>;
	let eventTrackingService: jest.Mocked<EventTrackingService>;
	let mockDb: { transaction: jest.Mock };

	const mockRetrospective: Retrospective = {
		id: 'retro-1',
		title: 'Test Retro',
		workspaceId: 'workspace-1',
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
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				VotingService,
				{
					provide: VotesRepository,
					useValue: {
						create: jest.fn(),
						delete: jest.fn(),
						findByUser: jest.fn(),
						findUserVoteForCard: jest.fn(),
						countByUser: jest.fn(),
						getVoteSummary: jest.fn(),
					},
				},
				{
					provide: RetrospectivesService,
					useValue: {
						findById: jest.fn(),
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

		service = module.get<VotingService>(VotingService);
		votesRepository = module.get(VotesRepository);
		retrospectivesService = module.get(RetrospectivesService);
		eventTrackingService = module.get(EventTrackingService);
		mockDb = module.get(DATABASE_CONNECTION);
	});

	describe('addVote', () => {
		it('should add a vote when user has votes remaining', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetrospective);
			votesRepository.countByUser.mockResolvedValue(2);
			votesRepository.findByUser.mockResolvedValue([]);
			votesRepository.create.mockResolvedValue(mockVote);

			const result = await service.addVote('card-1', 'user-1', 'retro-1');

			expect(result).toEqual(mockVote);
			expect(votesRepository.create).toHaveBeenCalledWith({
				userId: 'user-1',
				cardId: 'card-1',
				retrospectiveId: 'retro-1',
			});
		});

		it('should throw BadRequestException when retrospective not found', async () => {
			retrospectivesService.findById.mockResolvedValue(null);

			await expect(service.addVote('card-1', 'user-1', 'retro-1')).rejects.toThrow(
				BadRequestException,
			);
		});

		it('should throw BadRequestException when user has no votes remaining', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetrospective);
			votesRepository.countByUser.mockResolvedValue(5); // maxVotesPerUser reached

			await expect(service.addVote('card-1', 'user-1', 'retro-1')).rejects.toThrow(
				BadRequestException,
			);
			await expect(service.addVote('card-1', 'user-1', 'retro-1')).rejects.toThrow(
				'No votes remaining',
			);
		});

		it('should throw BadRequestException when max votes per card exceeded', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetrospective);
			votesRepository.countByUser.mockResolvedValue(1);
			votesRepository.findByUser.mockResolvedValue([mockVote]); // Already voted on card-1

			await expect(service.addVote('card-1', 'user-1', 'retro-1')).rejects.toThrow(
				BadRequestException,
			);
			await expect(service.addVote('card-1', 'user-1', 'retro-1')).rejects.toThrow(
				'Already voted max times on this card',
			);
		});

		it('should allow voting when maxVotesPerUser is 0 (unlimited)', async () => {
			const unlimitedRetro = { ...mockRetrospective, maxVotesPerUser: 0 };
			retrospectivesService.findById.mockResolvedValue(unlimitedRetro);
			votesRepository.findByUser.mockResolvedValue([]);
			votesRepository.create.mockResolvedValue(mockVote);

			const result = await service.addVote('card-1', 'user-1', 'retro-1');

			expect(result).toEqual(mockVote);
			expect(votesRepository.countByUser).not.toHaveBeenCalled();
		});

		it('should allow voting when maxVotesPerCard is 0 (unlimited)', async () => {
			const unlimitedCardRetro = { ...mockRetrospective, maxVotesPerCard: 0 };
			retrospectivesService.findById.mockResolvedValue(unlimitedCardRetro);
			votesRepository.countByUser.mockResolvedValue(2);
			votesRepository.create.mockResolvedValue(mockVote);

			const result = await service.addVote('card-1', 'user-1', 'retro-1');

			expect(result).toEqual(mockVote);
			expect(votesRepository.findByUser).not.toHaveBeenCalled();
		});
	});

	describe('removeVote', () => {
		it('should remove a vote when it exists', async () => {
			votesRepository.findUserVoteForCard.mockResolvedValue(mockVote);
			votesRepository.delete.mockResolvedValue(true);

			const result = await service.removeVote('card-1', 'user-1');

			expect(result).toBe(true);
			expect(votesRepository.findUserVoteForCard).toHaveBeenCalledWith('user-1', 'card-1');
			expect(votesRepository.delete).toHaveBeenCalledWith('vote-1');
		});

		it('should throw BadRequestException when vote not found', async () => {
			votesRepository.findUserVoteForCard.mockResolvedValue(null);

			await expect(service.removeVote('card-1', 'user-1')).rejects.toThrow(BadRequestException);
			await expect(service.removeVote('card-1', 'user-1')).rejects.toThrow('Vote not found');
		});
	});

	describe('getVoteSummary', () => {
		it('should return vote summary for a retrospective', async () => {
			const summary: VoteSummary[] = [
				{ cardId: 'card-1', count: 5 },
				{ cardId: 'card-2', count: 3 },
			];
			votesRepository.getVoteSummary.mockResolvedValue(summary);

			const result = await service.getVoteSummary('retro-1');

			expect(result).toEqual(summary);
			expect(votesRepository.getVoteSummary).toHaveBeenCalledWith('retro-1');
		});
	});

	describe('getUserVoteCount', () => {
		it('should return vote count for a user in a retrospective', async () => {
			votesRepository.countByUser.mockResolvedValue(3);

			const result = await service.getUserVoteCount('user-1', 'retro-1');

			expect(result).toBe(3);
			expect(votesRepository.countByUser).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should return 0 when user has no votes', async () => {
			votesRepository.countByUser.mockResolvedValue(0);

			const result = await service.getUserVoteCount('user-1', 'retro-1');

			expect(result).toBe(0);
		});
	});

	describe('getUserVotes', () => {
		it('should return all votes for a user in a retrospective', async () => {
			const userVotes = [mockVote, { ...mockVote, id: 'vote-2', cardId: 'card-2' }];
			votesRepository.findByUser.mockResolvedValue(userVotes);

			const result = await service.getUserVotes('user-1', 'retro-1');

			expect(result).toEqual(userVotes);
			expect(votesRepository.findByUser).toHaveBeenCalledWith('user-1', 'retro-1');
		});

		it('should return empty array when user has no votes', async () => {
			votesRepository.findByUser.mockResolvedValue([]);

			const result = await service.getUserVotes('user-1', 'retro-1');

			expect(result).toEqual([]);
		});
	});

	describe('addVoteAtomic', () => {
		const mockVoteRow = {
			id: 'vote-1',
			userId: 'user-1',
			cardId: 'card-1',
			retrospectiveId: 'retro-1',
			createdAt: new Date(),
			updatedAt: new Date(),
		};

		function createMockTx(perRetroCount = 0, perCardCount = 0) {
			let selectCallCount = 0;
			return {
				execute: jest.fn().mockResolvedValue(undefined),
				select: jest.fn().mockImplementation(() => {
					selectCallCount++;
					const currentCount = selectCallCount === 1 ? perRetroCount : perCardCount;
					return {
						from: jest.fn().mockReturnValue({
							where: jest.fn().mockResolvedValue([{ count: currentCount }]),
						}),
					};
				}),
				insert: jest.fn().mockReturnValue({
					values: jest.fn().mockReturnValue({
						returning: jest.fn().mockResolvedValue([mockVoteRow]),
					}),
				}),
			};
		}

		it('should add vote within a transaction when limits not reached', async () => {
			const mockTx = createMockTx(0, 0);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			const result = await service.addVoteAtomic('card-1', 'user-1', 'retro-1', 5, 1);

			expect(result).toMatchObject({
				id: 'vote-1',
				userId: 'user-1',
				cardId: 'card-1',
				retrospectiveId: 'retro-1',
			});
			expect(mockTx.insert).toHaveBeenCalled();
		});

		it('should throw BadRequestException when per-retro vote limit reached', async () => {
			const mockTx = createMockTx(5, 0);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			await expect(service.addVoteAtomic('card-1', 'user-1', 'retro-1', 5, 1)).rejects.toThrow(
				'Vote limit reached (max 5 votes)',
			);
		});

		it('should throw BadRequestException when per-card vote limit reached', async () => {
			const mockTx = createMockTx(0, 1);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			await expect(service.addVoteAtomic('card-1', 'user-1', 'retro-1', 5, 1)).rejects.toThrow(
				'Already voted 1 time(s) on this card',
			);
		});

		it('should skip per-retro check when maxVotesPerUser is 0 (unlimited)', async () => {
			const mockTx = createMockTx(0, 0);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			await service.addVoteAtomic('card-1', 'user-1', 'retro-1', 0, 1);

			// select called only once (for per-card check), not twice
			expect(mockTx.select).toHaveBeenCalledTimes(1);
		});

		it('should skip per-card check when maxVotesPerCard is 0 (unlimited)', async () => {
			const mockTx = createMockTx(2, 0);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			await service.addVoteAtomic('card-1', 'user-1', 'retro-1', 5, 0);

			// select called only once (for per-retro check), not twice
			expect(mockTx.select).toHaveBeenCalledTimes(1);
		});

		it('should acquire row lock via SELECT FOR UPDATE', async () => {
			const mockTx = createMockTx(0, 0);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			await service.addVoteAtomic('card-1', 'user-1', 'retro-1', 5, 1);

			expect(mockTx.execute).toHaveBeenCalled();
		});

		it('should call eventTrackingService.trackEvent after success', async () => {
			const mockTx = createMockTx(0, 0);
			mockDb.transaction.mockImplementation(async (fn) => fn(mockTx));

			await service.addVoteAtomic('card-1', 'user-1', 'retro-1', 5, 1);

			expect(eventTrackingService.trackEvent).toHaveBeenCalledWith('user-1', 'vote.cast', {
				cardId: 'card-1',
				retrospectiveId: 'retro-1',
			});
		});
	});
});
