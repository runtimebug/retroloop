import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Registry, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';
import { wsMetricsStore } from './ws-metrics.store';

@Injectable()
export class MetricsService {
	public readonly registry: Registry;

	// HTTP metrics
	private readonly httpRequestTotal: Counter;
	private readonly httpRequestDuration: Histogram;

	// Database metrics
	private readonly dbPoolSize: Gauge;
	private readonly dbPoolIdle: Gauge;
	private readonly dbPoolWaiting: Gauge;

	// WebSocket metrics
	private readonly wsConnectionsActive: Gauge;
	private readonly wsRoomsActive: Gauge;
	private readonly wsParticipantsTotal: Gauge;

	constructor(private readonly configService: ConfigService) {
		// Create a custom registry
		this.registry = new Registry();

		// Set default labels for all metrics
		this.registry.setDefaultLabels({
			app: 'retro-backend',
			environment: this.configService.get<string>('NODE_ENV', 'development'),
		});

		// Collect default metrics (CPU, memory, etc.) every 10 seconds
		collectDefaultMetrics({
			register: this.registry,
			prefix: 'retro_',
			gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5],
		});

		// HTTP Request Counter
		this.httpRequestTotal = new Counter({
			name: 'retro_http_requests_total',
			help: 'Total number of HTTP requests',
			labelNames: ['method', 'route', 'status_code'],
			registers: [this.registry],
		});

		// HTTP Request Duration Histogram
		this.httpRequestDuration = new Histogram({
			name: 'retro_http_request_duration_seconds',
			help: 'Duration of HTTP requests in seconds',
			labelNames: ['method', 'route', 'status_code'],
			buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10], // 1ms to 10s
			registers: [this.registry],
		});

		// Database Pool Metrics
		this.dbPoolSize = new Gauge({
			name: 'retro_db_pool_size',
			help: 'Current number of connections in the database pool',
			labelNames: ['state'], // 'total', 'idle', 'active'
			registers: [this.registry],
		});

		this.dbPoolIdle = new Gauge({
			name: 'retro_db_pool_idle_connections',
			help: 'Number of idle connections in the database pool',
			registers: [this.registry],
		});

		this.dbPoolWaiting = new Gauge({
			name: 'retro_db_pool_waiting_clients',
			help: 'Number of clients waiting for a connection',
			registers: [this.registry],
		});

		// WebSocket Metrics
		this.wsConnectionsActive = new Gauge({
			name: 'retro_ws_connections_active',
			help: 'Number of active WebSocket connections',
			registers: [this.registry],
		});

		this.wsRoomsActive = new Gauge({
			name: 'retro_ws_rooms_active',
			help: 'Number of active retro session rooms',
			registers: [this.registry],
		});

		this.wsParticipantsTotal = new Gauge({
			name: 'retro_ws_participants_total',
			help: 'Total participants across all active retro sessions',
			registers: [this.registry],
		});
	}

	/**
	 * Record an HTTP request
	 */
	recordHttpRequest(
		method: string,
		route: string,
		statusCode: number,
		durationSeconds: number,
	): void {
		const labels = {
			method: method.toUpperCase(),
			route: this.normalizeRoute(route),
			status_code: statusCode.toString(),
		};

		this.httpRequestTotal.inc(labels);
		this.httpRequestDuration.observe(labels, durationSeconds);
	}

	/**
	 * Update database pool metrics
	 */
	updateDatabasePoolMetrics(poolStats: { total: number; idle: number; waiting: number }): void {
		this.dbPoolSize.set({ state: 'total' }, poolStats.total);
		this.dbPoolSize.set({ state: 'idle' }, poolStats.idle);
		this.dbPoolSize.set({ state: 'active' }, poolStats.total - poolStats.idle);
		this.dbPoolIdle.set(poolStats.idle);
		this.dbPoolWaiting.set(poolStats.waiting);
	}

	/**
	 * Sync WebSocket metrics from the shared store before scraping.
	 * The store is updated by the RetroGateway in the main app.
	 */
	updateWebSocketMetrics(): void {
		this.wsConnectionsActive.set(wsMetricsStore.connections);
		this.wsRoomsActive.set(wsMetricsStore.rooms);
		this.wsParticipantsTotal.set(wsMetricsStore.participantsInSessions);
	}

	/**
	 * Get all metrics in Prometheus format
	 */
	async getMetrics(): Promise<string> {
		this.updateWebSocketMetrics();
		return this.registry.metrics();
	}

	/**
	 * Get content type for Prometheus metrics
	 */
	getContentType(): string {
		return this.registry.contentType;
	}

	/**
	 * Normalize route paths to prevent high cardinality
	 * Converts /api/users/123 -> /api/users/:id
	 */
	private normalizeRoute(route: string): string {
		if (!route || route === '/') {
			return '/';
		}

		// Remove query strings
		const pathOnly = route.split('?')[0];

		// Replace UUIDs with :id
		const uuidPattern = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
		let normalized = pathOnly.replace(uuidPattern, ':id');

		// Replace numeric IDs with :id
		normalized = normalized.replace(/\/\d+/g, '/:id');

		return normalized;
	}
}
