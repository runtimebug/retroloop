import { Injectable, CanActivate, ExecutionContext, Logger } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import type { SocketWithAuth } from '../types';

/**
 * Configuration for rate limiting different event types
 * Limits are specified per event type per client per time window
 */
interface RateLimitConfig {
	/** Maximum number of events allowed in the time window */
	maxEvents: number;
	/** Time window in milliseconds */
	windowMs: number;
	/** Number of violations before disconnecting the client */
	maxViolations: number;
}

/**
 * Default rate limit configurations by event type
 * Different event types have different risk profiles
 */
const DEFAULT_LIMITS: Record<string, RateLimitConfig> = {
	// Session events - moderate limits
	'retro:join': { maxEvents: 10, windowMs: 60000, maxViolations: 3 }, // 10 joins per minute
	'retro:leave': { maxEvents: 10, windowMs: 60000, maxViolations: 3 },

	// Card operations - stricter limits (database writes)
	'card:create': { maxEvents: 20, windowMs: 60000, maxViolations: 2 }, // 20 cards per minute
	'card:update': { maxEvents: 30, windowMs: 60000, maxViolations: 2 },
	'card:delete': { maxEvents: 20, windowMs: 60000, maxViolations: 2 },
	'card:move': { maxEvents: 50, windowMs: 60000, maxViolations: 3 }, // Allow more for drag operations
	'card:group': { maxEvents: 20, windowMs: 60000, maxViolations: 2 },
	'card:ungroup': { maxEvents: 20, windowMs: 60000, maxViolations: 2 },

	// Column operations - moderate limits
	'column:update': { maxEvents: 20, windowMs: 60000, maxViolations: 2 },
	'column:reorder': { maxEvents: 30, windowMs: 60000, maxViolations: 3 },

	// Voting - high frequency allowed (common user action)
	'vote:add': { maxEvents: 50, windowMs: 60000, maxViolations: 3 },
	'vote:remove': { maxEvents: 50, windowMs: 60000, maxViolations: 3 },

	// Reactions - high frequency allowed
	'reaction:add': { maxEvents: 60, windowMs: 60000, maxViolations: 3 },
	'reaction:remove': { maxEvents: 60, windowMs: 60000, maxViolations: 3 },

	// Timer operations - moderate limits (facilitator can delegate permission to others)
	'timer:start': { maxEvents: 15, windowMs: 60000, maxViolations: 3 },
	'timer:stop': { maxEvents: 15, windowMs: 60000, maxViolations: 3 },

	// Action items - moderate limits
	'action-item:create': { maxEvents: 20, windowMs: 60000, maxViolations: 2 },
	'action-item:update': { maxEvents: 30, windowMs: 60000, maxViolations: 2 },
	'action-item:delete': { maxEvents: 20, windowMs: 60000, maxViolations: 2 },

	// Default fallback for any unspecified events
	default: { maxEvents: 30, windowMs: 60000, maxViolations: 3 },
};

/**
 * In-memory storage for rate limit tracking
 */
interface RateLimitEntry {
	timestamps: number[];
	violations: number;
}

/**
 * WebSocket Rate Limiting Guard
 *
 * Prevents DoS attacks by limiting the number of events per client per event type.
 * Uses in-memory sliding window algorithm.
 *
 * Features:
 * - Per-event-type rate limits
 * - Sliding window algorithm
 * - Automatic client disconnection after repeated violations
 */
@Injectable()
export class WsRateLimitGuard implements CanActivate {
	private readonly logger = new Logger(WsRateLimitGuard.name);
	private readonly memoryStore = new Map<string, RateLimitEntry>();

	canActivate(context: ExecutionContext): boolean {
		const client = context.switchToWs().getClient<SocketWithAuth>();
		const eventName = context.switchToWs().getPattern();

		// Skip rate limiting if client is not identified (shouldn't happen with WsJwtGuard)
		if (!client.id) {
			this.logger.warn('Client without ID attempted to send event');
			return true;
		}

		const config = this.getRateLimitConfig(eventName);
		const now = Date.now();

		try {
			return this.checkRateLimitMemory(client, eventName, config, now);
		} catch (error) {
			if (error instanceof WsException) {
				throw error;
			}
			const errorMessage = error instanceof Error ? error.message : String(error);
			const errorStack = error instanceof Error ? error.stack : undefined;
			this.logger.error(`Rate limit check failed: ${errorMessage}`, errorStack);
			// On error, allow the request but log it
			return true;
		}
	}

	/**
	 * Get rate limit configuration for a specific event type
	 */
	private getRateLimitConfig(eventName: string): RateLimitConfig {
		return DEFAULT_LIMITS[eventName] || DEFAULT_LIMITS.default;
	}

	/**
	 * Check rate limit using in-memory storage (single instance)
	 */
	private checkRateLimitMemory(
		client: SocketWithAuth,
		eventName: string,
		config: RateLimitConfig,
		now: number,
	): boolean {
		const key = `${client.user?.id ?? client.id}:${eventName}`;
		const windowStart = now - config.windowMs;

		// Get or create entry
		let entry = this.memoryStore.get(key);
		if (!entry) {
			entry = { timestamps: [], violations: 0 };
			this.memoryStore.set(key, entry);
		}

		// Remove old timestamps outside the window
		entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

		if (entry.timestamps.length >= config.maxEvents) {
			// Rate limit exceeded
			entry.violations++;

			this.logger.warn(
				`Rate limit exceeded for client ${client.id} on event ${eventName}. ` +
					`Count: ${entry.timestamps.length}/${config.maxEvents}, Violations: ${entry.violations}/${config.maxViolations}`,
			);

			// Disconnect after too many violations
			if (entry.violations >= config.maxViolations) {
				this.logger.error(
					`Disconnecting client ${client.id} due to repeated rate limit violations on ${eventName}`,
				);
				client.disconnect(true);
				// Clean up memory
				this.memoryStore.delete(key);
				return false;
			}

			throw new WsException(
				`Rate limit exceeded for ${eventName}. Please slow down. (${entry.timestamps.length}/${config.maxEvents} events in ${config.windowMs / 1000}s)`,
			);
		}

		// Add current timestamp
		entry.timestamps.push(now);

		return true;
	}

	/**
	 * Cleanup method to remove stale entries from memory store
	 * Called periodically to prevent memory leaks
	 */
	cleanupMemoryStore(): void {
		const now = Date.now();
		const maxAge = Math.max(...Object.values(DEFAULT_LIMITS).map((c) => c.windowMs));

		for (const [key, entry] of this.memoryStore.entries()) {
			// Remove entries with no recent activity
			if (
				entry.timestamps.length === 0 ||
				entry.timestamps[entry.timestamps.length - 1] < now - maxAge
			) {
				this.memoryStore.delete(key);
			}
		}

		this.logger.debug(`Memory store cleanup complete. Entries remaining: ${this.memoryStore.size}`);
	}
}
