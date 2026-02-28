/**
 * Shared WebSocket metrics store.
 *
 * The main NestJS app (port 3001) and the internal metrics app (port 9090) run
 * as separate NestJS application instances in the same Node.js process.
 * This module-level singleton allows the gateway (main app) to write metrics
 * and the MetricsService (internal app) to read them without cross-app DI.
 */
export const wsMetricsStore = {
	/** Number of currently connected WebSocket clients */
	connections: 0,
	/** Number of active retro session rooms */
	rooms: 0,
	/** Total participants across all active rooms */
	participantsInSessions: 0,
};
