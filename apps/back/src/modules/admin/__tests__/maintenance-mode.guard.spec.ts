import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { MaintenanceModeGuard } from '../../../common/guards/maintenance-mode.guard';
import { maintenanceModeStore } from '../maintenance-mode.store';

describe('MaintenanceModeGuard', () => {
	let guard: MaintenanceModeGuard;

	beforeEach(() => {
		guard = new MaintenanceModeGuard();
		// Reset maintenance mode before each test
		maintenanceModeStore.enabled = false;
		maintenanceModeStore.message = 'System is under maintenance. Please try again later.';
		maintenanceModeStore.enabledAt = null;
		maintenanceModeStore.enabledBy = null;
	});

	const createMockContext = (url: string): ExecutionContext => {
		return {
			switchToHttp: () => ({
				getRequest: () => ({ url }),
			}),
			getHandler: jest.fn(),
			getClass: jest.fn(),
		} as unknown as ExecutionContext;
	};

	it('should allow all requests when maintenance mode is disabled', () => {
		maintenanceModeStore.enabled = false;

		const context = createMockContext('/api/users');
		expect(guard.canActivate(context)).toBe(true);
	});

	it('should block non-exempt routes when maintenance mode is enabled', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/users');

		try {
			guard.canActivate(context);
			fail('Expected HttpException to be thrown');
		} catch (error) {
			expect(error).toBeInstanceOf(HttpException);
			expect((error as HttpException).getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
		}
	});

	it('should include maintenance message in the error response', () => {
		maintenanceModeStore.enabled = true;
		maintenanceModeStore.message = 'Scheduled maintenance until 5 PM';

		const context = createMockContext('/api/workspaces');

		try {
			guard.canActivate(context);
			fail('Expected HttpException to be thrown');
		} catch (error) {
			const response = (error as HttpException).getResponse() as Record<string, unknown>;
			expect(response.message).toBe('Scheduled maintenance until 5 PM');
			expect(response.maintenanceMode).toBe(true);
		}
	});

	it('should allow health check endpoints during maintenance', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/health');
		expect(guard.canActivate(context)).toBe(true);
	});

	it('should allow admin endpoints during maintenance', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/admin/stats/overview');
		expect(guard.canActivate(context)).toBe(true);
	});

	it('should allow admin maintenance status endpoint', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/admin/maintenance/status');
		expect(guard.canActivate(context)).toBe(true);
	});

	it('should allow login endpoint during maintenance', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/auth/login');
		expect(guard.canActivate(context)).toBe(true);
	});

	it('should block auth register during maintenance', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/auth/register');

		expect(() => guard.canActivate(context)).toThrow(HttpException);
	});

	it('should block WebSocket-related endpoints during maintenance', () => {
		maintenanceModeStore.enabled = true;

		const context = createMockContext('/api/retros/123/cards');

		expect(() => guard.canActivate(context)).toThrow(HttpException);
	});
});
