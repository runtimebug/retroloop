import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ActionItemsService } from '../action-items.service';
import { ActionItemsRepository } from '../../../repositories/action-items.repository';
import { RetrospectivesService } from '../../retrospectives/retrospectives.service';
import { ActionItem, Retrospective, ActionItemStatus } from '@retro/shared-types';

describe('ActionItemsService', () => {
	let service: ActionItemsService;
	let actionItemsRepository: jest.Mocked<ActionItemsRepository>;
	let retrospectivesService: jest.Mocked<RetrospectivesService>;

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

	const mockActionItem: ActionItem = {
		id: 'action-1',
		content: 'Fix the login bug',
		retrospectiveId: 'retro-1',
		workspaceId: 'workspace-1',
		status: ActionItemStatus.OPEN,
		assigneeId: 'user-2',
		assigneeName: 'Jane Doe',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ActionItemsService,
				{
					provide: ActionItemsRepository,
					useValue: {
						findById: jest.fn(),
						findByRetrospective: jest.fn(),
						findByWorkspacePaginated: jest.fn(),
						findByAssignee: jest.fn(),
						create: jest.fn(),
						update: jest.fn(),
						delete: jest.fn(),
					},
				},
				{
					provide: RetrospectivesService,
					useValue: {
						findById: jest.fn(),
					},
				},
			],
		}).compile();

		service = module.get<ActionItemsService>(ActionItemsService);
		actionItemsRepository = module.get(ActionItemsRepository);
		retrospectivesService = module.get(RetrospectivesService);
	});

	describe('findById', () => {
		it('should return an action item when found', async () => {
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);

			const result = await service.findById('action-1');

			expect(result).toEqual(mockActionItem);
			expect(actionItemsRepository.findById).toHaveBeenCalledWith('action-1');
		});

		it('should return null when action item not found', async () => {
			actionItemsRepository.findById.mockResolvedValue(null);

			const result = await service.findById('nonexistent');

			expect(result).toBeNull();
		});
	});

	describe('findByRetrospective', () => {
		it('should return action items for a retrospective', async () => {
			const items = [mockActionItem, { ...mockActionItem, id: 'action-2', content: 'Update docs' }];
			actionItemsRepository.findByRetrospective.mockResolvedValue(items);

			const result = await service.findByRetrospective('retro-1');

			expect(result).toEqual(items);
			expect(actionItemsRepository.findByRetrospective).toHaveBeenCalledWith('retro-1');
		});

		it('should return empty array when no action items exist', async () => {
			actionItemsRepository.findByRetrospective.mockResolvedValue([]);

			const result = await service.findByRetrospective('retro-1');

			expect(result).toEqual([]);
		});
	});

	describe('findByWorkspacePaginated', () => {
		it('should return paginated action items for a workspace', async () => {
			actionItemsRepository.findByWorkspacePaginated.mockResolvedValue({
				data: [mockActionItem],
				total: 1,
			});

			const result = await service.findByWorkspacePaginated('workspace-1', 1, 20);

			expect(result.data).toEqual([mockActionItem]);
			expect(result.meta.total).toBe(1);
			expect(result.meta.page).toBe(1);
			expect(result.meta.limit).toBe(20);
			expect(result.meta.totalPages).toBe(1);
			expect(result.meta.hasNextPage).toBe(false);
			expect(result.meta.hasPreviousPage).toBe(false);
			expect(actionItemsRepository.findByWorkspacePaginated).toHaveBeenCalledWith(
				'workspace-1',
				0,
				20,
				undefined,
			);
		});

		it('should pass status filter to repository', async () => {
			actionItemsRepository.findByWorkspacePaginated.mockResolvedValue({
				data: [mockActionItem],
				total: 1,
			});

			await service.findByWorkspacePaginated('workspace-1', 1, 20, 'open');

			expect(actionItemsRepository.findByWorkspacePaginated).toHaveBeenCalledWith(
				'workspace-1',
				0,
				20,
				'open',
			);
		});

		it('should calculate correct offset for page 2', async () => {
			actionItemsRepository.findByWorkspacePaginated.mockResolvedValue({
				data: [],
				total: 25,
			});

			const result = await service.findByWorkspacePaginated('workspace-1', 2, 20);

			expect(result.meta.page).toBe(2);
			expect(result.meta.hasNextPage).toBe(false);
			expect(result.meta.hasPreviousPage).toBe(true);
			expect(actionItemsRepository.findByWorkspacePaginated).toHaveBeenCalledWith(
				'workspace-1',
				20,
				20,
				undefined,
			);
		});
	});

	describe('create', () => {
		it('should create an action item when retrospective exists', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetrospective);
			actionItemsRepository.create.mockResolvedValue(mockActionItem);

			const result = await service.create({
				content: 'Fix the login bug',
				retrospectiveId: 'retro-1',
				workspaceId: 'workspace-1',
				assigneeId: 'user-2',
			});

			expect(result).toEqual(mockActionItem);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
			expect(actionItemsRepository.create).toHaveBeenCalledWith({
				content: 'Fix the login bug',
				retrospectiveId: 'retro-1',
				workspaceId: 'workspace-1',
				cardId: null,
				assigneeId: 'user-2',
				status: 'open',
				dueDate: null,
			});
		});

		it('should throw NotFoundException when retrospective does not exist', async () => {
			retrospectivesService.findById.mockResolvedValue(null);

			await expect(
				service.create({
					content: 'Fix the login bug',
					retrospectiveId: 'retro-nonexistent',
					workspaceId: 'workspace-1',
				}),
			).rejects.toThrow(NotFoundException);
			await expect(
				service.create({
					content: 'Fix the login bug',
					retrospectiveId: 'retro-nonexistent',
					workspaceId: 'workspace-1',
				}),
			).rejects.toThrow('Retrospective not found');
		});

		it('should create with optional cardId and dueDate', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetrospective);
			actionItemsRepository.create.mockResolvedValue(mockActionItem);

			const dueDate = new Date('2026-03-01');
			await service.create({
				content: 'Task with card and date',
				retrospectiveId: 'retro-1',
				workspaceId: 'workspace-1',
				cardId: 'card-1',
				dueDate,
			});

			expect(actionItemsRepository.create).toHaveBeenCalledWith({
				content: 'Task with card and date',
				retrospectiveId: 'retro-1',
				workspaceId: 'workspace-1',
				cardId: 'card-1',
				assigneeId: null,
				status: 'open',
				dueDate,
			});
		});
	});

	describe('update', () => {
		it('should update action item content', async () => {
			const updated = { ...mockActionItem, content: 'Updated content' };
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);
			actionItemsRepository.update.mockResolvedValue(updated);

			const result = await service.update('action-1', { content: 'Updated content' });

			expect(result).toEqual(updated);
			expect(actionItemsRepository.update).toHaveBeenCalledWith('action-1', {
				content: 'Updated content',
			});
		});

		it('should update action item status', async () => {
			const updated = { ...mockActionItem, status: ActionItemStatus.IN_PROGRESS };
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);
			actionItemsRepository.update.mockResolvedValue(updated);

			const result = await service.update('action-1', {
				status: ActionItemStatus.IN_PROGRESS,
			});

			expect(result.status).toBe(ActionItemStatus.IN_PROGRESS);
		});

		it('should update action item assignee', async () => {
			const updated = { ...mockActionItem, assigneeId: 'user-3', assigneeName: 'Bob' };
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);
			actionItemsRepository.update.mockResolvedValue(updated);

			const result = await service.update('action-1', { assigneeId: 'user-3' });

			expect(result.assigneeId).toBe('user-3');
		});

		it('should clear assignee when set to null', async () => {
			const updated = { ...mockActionItem, assigneeId: undefined, assigneeName: undefined };
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);
			actionItemsRepository.update.mockResolvedValue(updated);

			const result = await service.update('action-1', { assigneeId: null });

			expect(result.assigneeId).toBeUndefined();
		});

		it('should throw NotFoundException when action item not found', async () => {
			actionItemsRepository.findById.mockResolvedValue(null);

			await expect(service.update('nonexistent', { content: 'test' })).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.update('nonexistent', { content: 'test' })).rejects.toThrow(
				'Action item not found',
			);
		});

		it('should throw NotFoundException when update returns null', async () => {
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);
			actionItemsRepository.update.mockResolvedValue(null);

			await expect(service.update('action-1', { content: 'test' })).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('delete', () => {
		it('should delete an action item', async () => {
			actionItemsRepository.findById.mockResolvedValue(mockActionItem);
			actionItemsRepository.delete.mockResolvedValue(true);

			const result = await service.delete('action-1');

			expect(result).toBe(true);
			expect(actionItemsRepository.delete).toHaveBeenCalledWith('action-1');
		});

		it('should throw NotFoundException when action item not found', async () => {
			actionItemsRepository.findById.mockResolvedValue(null);

			await expect(service.delete('nonexistent')).rejects.toThrow(NotFoundException);
			await expect(service.delete('nonexistent')).rejects.toThrow('Action item not found');
		});
	});
});
