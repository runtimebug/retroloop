import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { AdminService } from '../admin.service';
import { AuditLogService } from '../../audit/audit.service';
import { DATABASE_CONNECTION } from '../../../database';

describe('AdminService', () => {
	let service: AdminService;
	let mockDb: Record<string, jest.Mock>;
	let auditLogService: jest.Mocked<AuditLogService>;

	// Helper to create chainable query mock
	const createChainMock = (result: unknown[]) => {
		const chain: Record<string, jest.Mock> = {};
		chain.select = jest.fn().mockReturnValue(chain);
		chain.from = jest.fn().mockReturnValue(chain);
		chain.where = jest.fn().mockReturnValue(chain);
		chain.innerJoin = jest.fn().mockReturnValue(chain);
		chain.leftJoin = jest.fn().mockReturnValue(chain);
		chain.groupBy = jest.fn().mockReturnValue(chain);
		chain.having = jest.fn().mockReturnValue(chain);
		chain.orderBy = jest.fn().mockReturnValue(chain);
		chain.limit = jest.fn().mockReturnValue(chain);
		chain.offset = jest.fn().mockReturnValue(chain);
		chain.returning = jest.fn().mockReturnValue(chain);
		chain.set = jest.fn().mockReturnValue(chain);
		chain.values = jest.fn().mockReturnValue(chain);
		chain.onConflictDoUpdate = jest.fn().mockReturnValue(chain);
		// Make the chain itself thenable (resolves to the result)
		chain.then = jest.fn().mockImplementation((resolve: (v: unknown[]) => void) => {
			resolve(result);
			return Promise.resolve(result);
		});
		return chain;
	};

	beforeEach(async () => {
		mockDb = {
			select: jest.fn(),
			insert: jest.fn(),
			update: jest.fn(),
			delete: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				AdminService,
				{
					provide: DATABASE_CONNECTION,
					useValue: mockDb,
				},
				{
					provide: AuditLogService,
					useValue: {
						log: jest.fn().mockResolvedValue(undefined),
					},
				},
			],
		}).compile();

		service = module.get<AdminService>(AdminService);
		auditLogService = module.get(AuditLogService);

		// Clear cache before each test
		service.invalidateCache();
	});

	const setupOverviewMock = () => {
		// getOverview runs 10 parallel queries via Promise.all
		// First 9 return count results, 10th returns recent signups
		let callIndex = 0;
		mockDb.select.mockImplementation(() => {
			callIndex++;
			if (callIndex % 10 === 0) {
				// Recent signups query (last in Promise.all)
				return createChainMock([
					{ id: '1', name: 'Test', email: 'test@test.com', createdAt: new Date() },
				]);
			}
			return createChainMock([{ count: 5 }]);
		});
	};

	describe('caching', () => {
		it('should cache getOverview results', async () => {
			setupOverviewMock();

			const result1 = await service.getOverview();
			const callCount1 = mockDb.select.mock.calls.length;

			const result2 = await service.getOverview();
			const callCount2 = mockDb.select.mock.calls.length;

			// Second call should use cache — no additional DB calls
			expect(callCount2).toBe(callCount1);
			expect(result1).toEqual(result2);
		});

		it('should invalidate cache on write operations', async () => {
			setupOverviewMock();

			await service.getOverview();
			const callCount1 = mockDb.select.mock.calls.length;

			service.invalidateCache();

			await service.getOverview();
			const callCount2 = mockDb.select.mock.calls.length;

			// After invalidation, should make new DB calls
			expect(callCount2).toBeGreaterThan(callCount1);
		});
	});

	describe('getRealtime', () => {
		it('should return WebSocket metrics', () => {
			const result = service.getRealtime();

			expect(result).toHaveProperty('activeWebSocketConnections');
			expect(result).toHaveProperty('activeRetroSessions');
			expect(result).toHaveProperty('participantsInSessions');
			expect(typeof result.activeWebSocketConnections).toBe('number');
		});
	});

	describe('suspendUser', () => {
		it('should suspend user and log audit entry', async () => {
			const mockUser = [
				{
					id: 'target-1',
					email: 'target@test.com',
					name: 'Target',
					isSystemAdmin: false,
				},
			];
			const selectChain = createChainMock(mockUser);
			mockDb.select.mockReturnValue(selectChain);

			const updateChain = createChainMock([]);
			mockDb.update.mockReturnValue(updateChain);

			await service.suspendUser('target-1', 'Violation of terms', 'admin-1', '127.0.0.1');

			expect(mockDb.update).toHaveBeenCalled();
			expect(auditLogService.log).toHaveBeenCalledWith(
				expect.objectContaining({
					actorId: 'admin-1',
					action: 'user.suspend',
					targetType: 'user',
					targetId: 'target-1',
					metadata: { reason: 'Violation of terms' },
				}),
			);
		});

		it('should throw NotFoundException for nonexistent user', async () => {
			const selectChain = createChainMock([]);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.suspendUser('nonexistent', 'test reason', 'admin-1')).rejects.toThrow(
				NotFoundException,
			);
		});

		it('should throw ForbiddenException when suspending yourself', async () => {
			const mockUser = [{ id: 'admin-1', email: 'admin@test.com' }];
			const selectChain = createChainMock(mockUser);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.suspendUser('admin-1', 'test reason', 'admin-1')).rejects.toThrow(
				ForbiddenException,
			);
		});
	});

	describe('unsuspendUser', () => {
		it('should unsuspend user and log audit entry', async () => {
			const mockUser = [{ id: 'target-1', email: 'target@test.com' }];
			const selectChain = createChainMock(mockUser);
			mockDb.select.mockReturnValue(selectChain);

			const updateChain = createChainMock([]);
			mockDb.update.mockReturnValue(updateChain);

			await service.unsuspendUser('target-1', 'admin-1', '127.0.0.1');

			expect(mockDb.update).toHaveBeenCalled();
			expect(auditLogService.log).toHaveBeenCalledWith(
				expect.objectContaining({
					action: 'user.unsuspend',
					targetId: 'target-1',
				}),
			);
		});

		it('should throw NotFoundException for nonexistent user', async () => {
			const selectChain = createChainMock([]);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.unsuspendUser('nonexistent', 'admin-1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('deleteUser', () => {
		it('should throw ForbiddenException when deleting yourself', async () => {
			const mockUser = [{ id: 'admin-1', email: 'admin@test.com' }];
			const selectChain = createChainMock(mockUser);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.deleteUser('admin-1', 'admin-1')).rejects.toThrow(ForbiddenException);
		});

		it('should throw NotFoundException for nonexistent user', async () => {
			const selectChain = createChainMock([]);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.deleteUser('nonexistent', 'admin-1')).rejects.toThrow(NotFoundException);
		});
	});

	describe('toggleAdmin', () => {
		it('should throw ForbiddenException when toggling your own admin status', async () => {
			const mockUser = [{ id: 'admin-1', isSystemAdmin: true }];
			const selectChain = createChainMock(mockUser);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.toggleAdmin('admin-1', 'admin-1')).rejects.toThrow(ForbiddenException);
		});

		it('should throw NotFoundException for nonexistent user', async () => {
			const selectChain = createChainMock([]);
			mockDb.select.mockReturnValue(selectChain);

			await expect(service.toggleAdmin('nonexistent', 'admin-1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('logMaintenanceToggle', () => {
		it('should log maintenance mode enable', async () => {
			await service.logMaintenanceToggle(true, 'admin-1', '127.0.0.1', 'Deploying update');

			expect(auditLogService.log).toHaveBeenCalledWith(
				expect.objectContaining({
					actorId: 'admin-1',
					action: 'system.maintenance_enabled',
					targetType: 'system',
					metadata: { enabled: true, message: 'Deploying update' },
				}),
			);
		});

		it('should log maintenance mode disable', async () => {
			await service.logMaintenanceToggle(false, 'admin-1', '127.0.0.1');

			expect(auditLogService.log).toHaveBeenCalledWith(
				expect.objectContaining({
					action: 'system.maintenance_disabled',
				}),
			);
		});
	});

	describe('cleanupOldEvents', () => {
		it('should delete old events and return count', async () => {
			const deleteChain = createChainMock([{ id: '1' }, { id: '2' }, { id: '3' }]);
			mockDb.delete.mockReturnValue(deleteChain);

			const deleted = await service.cleanupOldEvents(90);

			expect(deleted).toBe(3);
			expect(mockDb.delete).toHaveBeenCalled();
		});
	});
});
