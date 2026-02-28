import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { LoggerModule } from 'nestjs-pino';
import * as crypto from 'node:crypto';
import { DatabaseModule } from './database';
import { MetricsModule } from './modules/metrics';

/**
 * Internal Module
 * Serves internal/operational endpoints on a separate port (INTERNAL_PORT)
 * These endpoints should NOT be exposed to the public internet
 *
 * Includes:
 * - /metrics - Prometheus metrics endpoint
 */
@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: '../../.env',
			validationSchema: Joi.object({
				NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
				POSTGRES_USER: Joi.string().default('retro'),
				POSTGRES_PASSWORD: Joi.string().default('retro'),
				POSTGRES_HOST: Joi.string().default('localhost'),
				POSTGRES_PORT: Joi.number().default(5432),
				POSTGRES_DB: Joi.string().default('retro'),
				INTERNAL_PORT: Joi.number().default(9090),
				// Database connection pool configuration
				DB_POOL_MIN: Joi.number().integer().min(0).optional().default(2),
				DB_POOL_MAX: Joi.number().integer().min(1).optional().default(20),
				DB_POOL_IDLE_TIMEOUT_MS: Joi.number().integer().min(0).optional().default(30000),
				DB_POOL_CONNECTION_TIMEOUT_MS: Joi.number().integer().min(1000).optional().default(5000),
			}),
			validationOptions: {
				allowUnknown: true,
				abortEarly: false,
			},
		}),
		LoggerModule.forRoot({
			pinoHttp: {
				level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
				genReqId: (req, res) => {
					const existingId = req.headers['x-correlation-id'];
					if (existingId && typeof existingId === 'string') {
						return existingId;
					}
					const correlationId = crypto.randomUUID();
					res.setHeader('X-Correlation-ID', correlationId);
					return correlationId;
				},
				transport:
					process.env.NODE_ENV !== 'production'
						? {
								target: 'pino-pretty',
								options: {
									colorize: true,
									levelFirst: true,
									translateTime: 'UTC:yyyy-mm-dd HH:MM:ss.l',
									messageFormat: '[{req.id}] {req.method} {req.url} - {msg}',
									ignore: 'pid,hostname',
									singleLine: false,
								},
							}
						: undefined,
				customProps: (req) => ({
					context: 'INTERNAL',
					correlationId: req.id,
				}),
				autoLogging: {
					ignore: (req) => req.url === '/metrics',
				},
			},
		}),
		DatabaseModule,
		MetricsModule,
	],
})
export class InternalModule {}
