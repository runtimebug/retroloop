import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { RetroAccessGuard } from '../retro-access.guard';
import { RetrospectivesService } from '../../../modules/retrospectives/retrospectives.service';
import { WorkspaceMembersService } from '../../../modules/workspaces/workspace-members.service';
import { WorkspacesService } from '../../../modules/workspaces/workspaces.service';

describe('RetroAccessGuard', () => {
	let guard: RetroAccessGuard;
	let retrospectivesService: jest.Mocked<RetrospectivesService>;
	let workspaceMembersService: jest.Mocked<WorkspaceMembersService>;
	let workspacesService: jest.Mocked<WorkspacesService>;

	const mockRetro = {
		id: 'retro-1',
		title: 'Sprint 1 Retro',
		workspaceId: 'workspace-1',
		facilitatorId: 'user-1',
		maxCardsPerUser: 10,
		maxVotesPerUser: 5,
		maxVotesPerCard: 1,
		timerDuration: 300,
		isPublic: false,
		allowParticipantTimers: false,
		enableReactions: false,
		isBlindVoting: false,
		enableSearchFilter: false,
		isCompleted: false,
		isDemo: false,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockWorkspace = {
		id: 'workspace-1',
		name: 'Test Workspace',
		ownerId: 'user-1',
		isPublic: false,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockUser = {
		id: 'user-1',
		email: 'test@example.com',
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				RetroAccessGuard,
				{
					provide: RetrospectivesService,
					useValue: {
						findById: jest.fn(),
					},
				},
				{
					provide: WorkspaceMembersService,
					useValue: {
						isMember: jest.fn(),
					},
				},
				{
					provide: WorkspacesService,
					useValue: {
						findById: jest.fn(),
					},
				},
			],
		}).compile();

		guard = module.get<RetroAccessGuard>(RetroAccessGuard);
		retrospectivesService = module.get(RetrospectivesService);
		workspaceMembersService = module.get(WorkspaceMembersService);
		workspacesService = module.get(WorkspacesService);
	});

	const createMockExecutionContext = (
		params: Record<string, string> = {},
		query: Record<string, string> = {},
		user?: { id: string; email: string },
	): ExecutionContext => {
		return {
			switchToHttp: () => ({
				getRequest: () => ({
					user,
					params,
					query,
				}),
			}),
			getHandler: jest.fn(),
			getClass: jest.fn(),
		} as unknown as ExecutionContext;
	};

	describe('when retroId is missing', () => {
		it('should allow access (let other guards handle it)', async () => {
			const context = createMockExecutionContext();

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
		});
	});

	describe('when retro does not exist', () => {
		it('should allow access (let controller handle not found)', async () => {
			retrospectivesService.findById.mockResolvedValue(null);
			const context = createMockExecutionContext({ retroId: 'retro-1' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});
	});

	describe('when retro is public', () => {
		it('should allow access without authentication', async () => {
			retrospectivesService.findById.mockResolvedValue({ ...mockRetro, isPublic: true });
			const context = createMockExecutionContext({ retroId: 'retro-1' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});

		it('should allow access with authentication', async () => {
			retrospectivesService.findById.mockResolvedValue({ ...mockRetro, isPublic: true });
			const context = createMockExecutionContext({ retroId: 'retro-1' }, {}, mockUser);

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});
	});

	describe('when workspace is public', () => {
		it('should allow access without authentication', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			workspacesService.findById.mockResolvedValue({ ...mockWorkspace, isPublic: true });
			const context = createMockExecutionContext({ retroId: 'retro-1' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
			expect(workspacesService.findById).toHaveBeenCalledWith('workspace-1');
		});

		it('should allow access with authentication', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			workspacesService.findById.mockResolvedValue({ ...mockWorkspace, isPublic: true });
			const context = createMockExecutionContext({ retroId: 'retro-1' }, {}, mockUser);

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
			expect(workspacesService.findById).toHaveBeenCalledWith('workspace-1');
		});
	});

	describe('when workspace is private and user is authenticated', () => {
		it('should allow access when user is a member', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			workspacesService.findById.mockResolvedValue(mockWorkspace);
			workspaceMembersService.isMember.mockResolvedValue(true);
			const context = createMockExecutionContext({ retroId: 'retro-1' }, {}, mockUser);

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
			expect(workspacesService.findById).toHaveBeenCalledWith('workspace-1');
			expect(workspaceMembersService.isMember).toHaveBeenCalledWith('user-1', 'workspace-1');
		});

		it('should deny access when user is not a member', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			workspacesService.findById.mockResolvedValue(mockWorkspace);
			workspaceMembersService.isMember.mockResolvedValue(false);
			const context = createMockExecutionContext({ retroId: 'retro-1' }, {}, mockUser);

			await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
			await expect(guard.canActivate(context)).rejects.toThrow(
				'You do not have access to this retrospective',
			);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
			expect(workspacesService.findById).toHaveBeenCalledWith('workspace-1');
			expect(workspaceMembersService.isMember).toHaveBeenCalledWith('user-1', 'workspace-1');
		});
	});

	describe('when workspace is private and user is not authenticated', () => {
		it('should deny access', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			workspacesService.findById.mockResolvedValue(mockWorkspace);
			const context = createMockExecutionContext({ retroId: 'retro-1' });

			await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
			await expect(guard.canActivate(context)).rejects.toThrow(
				'You do not have access to this retrospective',
			);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
			expect(workspacesService.findById).toHaveBeenCalledWith('workspace-1');
		});
	});

	describe('retroId parameter extraction', () => {
		it('should extract retroId from params.retroId', async () => {
			retrospectivesService.findById.mockResolvedValue({ ...mockRetro, isPublic: true });
			const context = createMockExecutionContext({ retroId: 'retro-1' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});

		it('should extract retroId from params.id', async () => {
			retrospectivesService.findById.mockResolvedValue({ ...mockRetro, isPublic: true });
			const context = createMockExecutionContext({ id: 'retro-1' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});

		it('should extract retroId from query.retroId', async () => {
			retrospectivesService.findById.mockResolvedValue({ ...mockRetro, isPublic: true });
			const context = createMockExecutionContext({}, { retroId: 'retro-1' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});

		it('should prioritize params.retroId over params.id', async () => {
			retrospectivesService.findById.mockResolvedValue({ ...mockRetro, isPublic: true });
			const context = createMockExecutionContext({ retroId: 'retro-1', id: 'retro-2' });

			const result = await guard.canActivate(context);

			expect(result).toBe(true);
			expect(retrospectivesService.findById).toHaveBeenCalledWith('retro-1');
		});
	});

	describe('workspace not found edge case', () => {
		it('should deny access when workspace is null', async () => {
			retrospectivesService.findById.mockResolvedValue(mockRetro);
			workspacesService.findById.mockResolvedValue(null);
			const context = createMockExecutionContext({ retroId: 'retro-1' }, {}, mockUser);

			await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
		});
	});
});
