import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { SystemAdminGuard } from '../guards/system-admin.guard';
import { UsersRepository } from '../../../repositories/users.repository';

describe('SystemAdminGuard', () => {
	let guard: SystemAdminGuard;
	let usersRepository: jest.Mocked<UsersRepository>;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				SystemAdminGuard,
				{
					provide: UsersRepository,
					useValue: {
						findById: jest.fn(),
					},
				},
			],
		}).compile();

		guard = module.get<SystemAdminGuard>(SystemAdminGuard);
		usersRepository = module.get(UsersRepository);
	});

	const createMockExecutionContext = (user?: { id: string; email: string }): ExecutionContext => {
		return {
			switchToHttp: () => ({
				getRequest: () => ({ user }),
			}),
			getHandler: jest.fn(),
			getClass: jest.fn(),
		} as unknown as ExecutionContext;
	};

	it('should allow access for system admin users', async () => {
		usersRepository.findById.mockResolvedValue({
			id: 'admin-1',
			email: 'admin@example.com',
			name: 'Admin',
			passwordHash: null,
			isSystemAdmin: true,
			isSuspended: false,
			isEmailVerified: true,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		const context = createMockExecutionContext({ id: 'admin-1', email: 'admin@example.com' });
		const result = await guard.canActivate(context);

		expect(result).toBe(true);
		expect(usersRepository.findById).toHaveBeenCalledWith('admin-1');
	});

	it('should deny access for non-admin users', async () => {
		usersRepository.findById.mockResolvedValue({
			id: 'user-1',
			email: 'user@example.com',
			name: 'User',
			passwordHash: null,
			isSystemAdmin: false,
			isSuspended: false,
			isEmailVerified: true,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		const context = createMockExecutionContext({ id: 'user-1', email: 'user@example.com' });

		await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
		await expect(guard.canActivate(context)).rejects.toThrow('System admin access required');
	});

	it('should deny access when no user is present', async () => {
		const context = createMockExecutionContext();

		await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
		await expect(guard.canActivate(context)).rejects.toThrow('Authentication required');
	});

	it('should deny access when user is not found in database', async () => {
		usersRepository.findById.mockResolvedValue(null);

		const context = createMockExecutionContext({ id: 'deleted-user', email: 'gone@example.com' });

		await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
		await expect(guard.canActivate(context)).rejects.toThrow('User not found');
	});

	it('should query fresh admin status from database (not rely on JWT)', async () => {
		usersRepository.findById.mockResolvedValue({
			id: 'user-1',
			email: 'user@example.com',
			name: 'User',
			passwordHash: null,
			isSystemAdmin: false,
			isSuspended: false,
			isEmailVerified: true,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		const context = createMockExecutionContext({ id: 'user-1', email: 'user@example.com' });

		// Even though the user is in the request (from JWT), the guard should check DB
		await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
		expect(usersRepository.findById).toHaveBeenCalledWith('user-1');
	});
});
