import { Controller, Get, Header, Inject, Logger } from '@nestjs/common';
import { ApiTags, ApiExcludeController } from '@nestjs/swagger';
import { MetricsService } from './metrics.service';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';

interface PgPoolStats {
	totalCount?: number;
	idleCount?: number;
	waitingCount?: number;
}

/** Extract the underlying pg.Pool from a Drizzle instance (internal API). */
function extractPoolStats(db: DrizzleDB): PgPoolStats | null {
	const internal = db as unknown as Record<string, Record<string, unknown>>;
	const pool = internal.dialect?.client ?? internal.client ?? internal.pool;
	if (pool && typeof (pool as PgPoolStats).totalCount !== 'undefined') {
		return pool as PgPoolStats;
	}
	return null;
}

@ApiTags('Metrics')
@ApiExcludeController()
@Controller('metrics')
export class MetricsController {
	private readonly logger = new Logger(MetricsController.name);

	constructor(
		private readonly metricsService: MetricsService,
		@Inject(DATABASE_CONNECTION)
		private readonly db: DrizzleDB,
	) {}

	/**
	 * Prometheus metrics endpoint
	 * Exports all collected metrics in Prometheus format
	 *
	 * SECURITY: This endpoint is served on an internal port (INTERNAL_PORT)
	 * and should NOT be exposed to the public internet. Configure your
	 * firewall/load balancer to block external access to this port.
	 */
	@Get()
	@Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
	async getMetrics(): Promise<string> {
		this.updateDatabasePoolMetrics();
		return this.metricsService.getMetrics();
	}

	private updateDatabasePoolMetrics(): void {
		try {
			const pool = extractPoolStats(this.db);
			if (pool) {
				this.metricsService.updateDatabasePoolMetrics({
					total: pool.totalCount ?? 0,
					idle: pool.idleCount ?? 0,
					waiting: pool.waitingCount ?? 0,
				});
			}
		} catch (error) {
			this.logger.error('Failed to update database pool metrics:', error);
		}
	}
}
