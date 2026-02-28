/**
 * Shared maintenance mode state store.
 *
 * Process-level singleton (same pattern as ws-metrics.store.ts) so that
 * both the NestJS middleware and admin controller can access the same state.
 */
export const maintenanceModeStore = {
	/** Whether the system is in maintenance mode */
	enabled: false,
	/** Optional message shown to users during maintenance */
	message: 'System is under maintenance. Please try again later.',
	/** Timestamp when maintenance mode was enabled */
	enabledAt: null as string | null,
	/** ID of the admin who enabled maintenance mode */
	enabledBy: null as string | null,
};
