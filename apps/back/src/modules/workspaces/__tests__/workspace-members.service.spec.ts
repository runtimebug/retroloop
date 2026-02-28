import { Test, TestingModule } from '@nestjs/testing';
import { WorkspaceMembersService } from '../workspace-members.service';
import { WorkspaceMembersRepository } from '../../../repositories/workspace-members.repository';
import { UserRole } from '@retro/shared-types';
import type { WorkspaceMember, WorkspaceMemberWithUser } from '@retro/shared-types';

describe('WorkspaceMembersService', () => {
	let service: WorkspaceMembersService;
	let repository: jest.Mocked<WorkspaceMembersRepository>;

	const mockMember: WorkspaceMember = {
		userId: 'user-1',
		workspaceId: 'ws-1',
		role: UserRole.PARTICIPANT,
		joinedAt: new Date('2024-01-01'),
	};

	const mockMemberWithUser: WorkspaceMemberWithUser = {
		...mockMember,
		user: {
			id: 'user-1',
			name: 'Test User',
			email: 'test@example.com',
		},
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				WorkspaceMembersService,
				{
					provide: WorkspaceMembersRepository,
					useValue: {
						findByWorkspace: jest.fn(),
						findByWorkspaceWithUsers: jest.fn(),
						findByWorkspaceWithUsersPaginated: jest.fn(),
						findByUser: jest.fn(),
						findMembership: jest.fn(),
						create: jest.fn(),
						delete: jest.fn(),
					},
				},
			],
		}).compile();

		service = module.get<WorkspaceMembersService>(WorkspaceMembersService);
		repository = module.get(WorkspaceMembersRepository);
	});

	describe('findByWorkspace', () => {
		it('should return all members for a workspace', async () => {
			repository.findByWorkspace.mockResolvedValue([mockMember]);

			const result = await service.findByWorkspace('ws-1');

			expect(result).toEqual([mockMember]);
			expect(repository.findByWorkspace).toHaveBeenCalledWith('ws-1');
		});

		it('should return empty array when no members', async () => {
			repository.findByWorkspace.mockResolvedValue([]);

			const result = await service.findByWorkspace('ws-empty');

			expect(result).toEqual([]);
		});
	});

	describe('findByWorkspaceWithUsers', () => {
		it('should return members with user data', async () => {
			repository.findByWorkspaceWithUsers.mockResolvedValue([mockMemberWithUser]);

			const result = await service.findByWorkspaceWithUsers('ws-1');

			expect(result).toEqual([mockMemberWithUser]);
			expect(repository.findByWorkspaceWithUsers).toHaveBeenCalledWith('ws-1');
		});
	});

	describe('findByWorkspaceWithUsersPaginated', () => {
		it('should calculate offset and return paginated result', async () => {
			repository.findByWorkspaceWithUsersPaginated.mockResolvedValue({
				data: [mockMemberWithUser],
				total: 1,
			});

			const result = await service.findByWorkspaceWithUsersPaginated('ws-1', 2, 10);

			// page 2 with limit 10 = offset 10
			expect(repository.findByWorkspaceWithUsersPaginated).toHaveBeenCalledWith('ws-1', 10, 10);
			expect(result.meta.page).toBe(2);
			expect(result.meta.limit).toBe(10);
			expect(result.meta.total).toBe(1);
			expect(result.data).toEqual([mockMemberWithUser]);
		});

		it('should calculate offset correctly for page 1', async () => {
			repository.findByWorkspaceWithUsersPaginated.mockResolvedValue({
				data: [],
				total: 0,
			});

			await service.findByWorkspaceWithUsersPaginated('ws-1', 1, 20);

			// page 1 with limit 20 = offset 0
			expect(repository.findByWorkspaceWithUsersPaginated).toHaveBeenCalledWith('ws-1', 0, 20);
		});

		it('should return correct pagination metadata', async () => {
			repository.findByWorkspaceWithUsersPaginated.mockResolvedValue({
				data: [mockMemberWithUser],
				total: 25,
			});

			const result = await service.findByWorkspaceWithUsersPaginated('ws-1', 1, 10);

			expect(result.meta.totalPages).toBe(3);
			expect(result.meta.hasNextPage).toBe(true);
			expect(result.meta.hasPreviousPage).toBe(false);
		});
	});

	describe('findByUser', () => {
		it('should return all memberships for a user', async () => {
			repository.findByUser.mockResolvedValue([mockMember]);

			const result = await service.findByUser('user-1');

			expect(result).toEqual([mockMember]);
			expect(repository.findByUser).toHaveBeenCalledWith('user-1');
		});
	});

	describe('findMembership', () => {
		it('should return membership when exists', async () => {
			repository.findMembership.mockResolvedValue(mockMember);

			const result = await service.findMembership('user-1', 'ws-1');

			expect(result).toEqual(mockMember);
			expect(repository.findMembership).toHaveBeenCalledWith('user-1', 'ws-1');
		});

		it('should return null when membership does not exist', async () => {
			repository.findMembership.mockResolvedValue(null);

			const result = await service.findMembership('user-1', 'ws-2');

			expect(result).toBeNull();
		});
	});

	describe('addMember', () => {
		it('should return existing membership if already a member', async () => {
			repository.findMembership.mockResolvedValue(mockMember);

			const result = await service.addMember('user-1', 'ws-1', UserRole.PARTICIPANT);

			expect(result).toEqual(mockMember);
			expect(repository.create).not.toHaveBeenCalled();
		});

		it('should create new membership if not already a member', async () => {
			repository.findMembership.mockResolvedValue(null);
			repository.create.mockResolvedValue(mockMember);

			const result = await service.addMember('user-1', 'ws-1', UserRole.PARTICIPANT);

			expect(result).toEqual(mockMember);
			expect(repository.create).toHaveBeenCalledWith(
				expect.objectContaining({
					userId: 'user-1',
					workspaceId: 'ws-1',
					role: UserRole.PARTICIPANT,
				}),
			);
		});
	});

	describe('removeMember', () => {
		it('should delete the membership', async () => {
			repository.delete.mockResolvedValue(true);

			const result = await service.removeMember('user-1', 'ws-1');

			expect(result).toBe(true);
			expect(repository.delete).toHaveBeenCalledWith('user-1', 'ws-1');
		});

		it('should return false when membership not found', async () => {
			repository.delete.mockResolvedValue(false);

			const result = await service.removeMember('user-1', 'ws-unknown');

			expect(result).toBe(false);
		});
	});

	describe('isMember', () => {
		it('should return true when membership exists', async () => {
			repository.findMembership.mockResolvedValue(mockMember);

			const result = await service.isMember('user-1', 'ws-1');

			expect(result).toBe(true);
		});

		it('should return false when membership does not exist', async () => {
			repository.findMembership.mockResolvedValue(null);

			const result = await service.isMember('user-1', 'ws-2');

			expect(result).toBe(false);
		});
	});
});
