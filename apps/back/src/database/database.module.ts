import { Module, Global, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import * as path from 'path';
import * as schema from './schema';
import type { DrizzleDB } from './types';

export const DATABASE_CONNECTION = 'DATABASE_CONNECTION';

/**
 * Custom Drizzle logger that integrates with NestJS Logger
 * Logs queries in development mode for debugging and performance analysis
 */
class DrizzleLogger {
	private logger = new Logger('DrizzleORM');

	logQuery(query: string, params: unknown[]): void {
		// Format query for readability
		const formattedQuery = query.replace(/\s+/g, ' ').trim();

		// Log with parameters for full context
		this.logger.debug({
			msg: 'SQL Query',
			query: formattedQuery,
			params: params.length > 0 ? params : undefined,
			duration: undefined, // Drizzle doesn't provide timing by default
		});
	}
}

@Global()
@Module({
	providers: [
		{
			provide: DATABASE_CONNECTION,
			useFactory: async (configService: ConfigService): Promise<DrizzleDB> => {
				const logger = new Logger('DatabaseModule');
				const nodeEnv = configService.get<string>('NODE_ENV');
				const user = encodeURIComponent(configService.get<string>('POSTGRES_USER', 'retro'));
				const password = encodeURIComponent(
					configService.get<string>('POSTGRES_PASSWORD', 'retro'),
				);
				const host = configService.get<string>('POSTGRES_HOST', 'localhost');
				const port = configService.get<number>('POSTGRES_PORT', 5432);
				const dbName = configService.get<string>('POSTGRES_DB', 'retro');
				const connectionString = `postgresql://${user}:${password}@${host}:${port}/${dbName}`;

				// Connection pool configuration
				// - min: Minimum number of connections to maintain (keeps connections warm)
				// - max: Maximum number of concurrent connections (prevents exhaustion)
				// - idleTimeoutMillis: Time before idle connections are closed (resource cleanup)
				// - connectionTimeoutMillis: Max wait time for new connection (fail fast)
				const poolConfig = {
					connectionString,
					min: configService.get<number>('DB_POOL_MIN', 2),
					max: configService.get<number>('DB_POOL_MAX', 20),
					idleTimeoutMillis: configService.get<number>('DB_POOL_IDLE_TIMEOUT_MS', 30000),
					connectionTimeoutMillis: configService.get<number>('DB_POOL_CONNECTION_TIMEOUT_MS', 5000),
				};

				logger.log(
					`Initializing connection pool (min: ${poolConfig.min}, max: ${poolConfig.max}, ` +
						`idle: ${poolConfig.idleTimeoutMillis}ms, timeout: ${poolConfig.connectionTimeoutMillis}ms)`,
				);

				const pool = new Pool(poolConfig);

				pool.on('error', (err) => {
					logger.error('Unexpected database pool error', err);
				});

				// Test connection
				await pool.query('SELECT 1');

				// Enable query logging in development mode
				const enableQueryLogging = nodeEnv === 'development';
				const db = drizzle(pool, {
					schema,
					logger: enableQueryLogging ? new DrizzleLogger() : false,
				});

				// Run pending migrations automatically on startup
				const migrationsFolder = path.join(__dirname, '..', '..', 'drizzle');
				try {
					await migrate(db, { migrationsFolder });
					logger.log('Database migrations applied successfully');
				} catch (err) {
					logger.error('Failed to run database migrations', err);
					throw err;
				}

				logger.log(
					`Database connection established (query logging: ${enableQueryLogging ? 'enabled' : 'disabled'})`,
				);

				return db;
			},
			inject: [ConfigService],
		},
	],
	exports: [DATABASE_CONNECTION],
})
export class DatabaseModule {}
