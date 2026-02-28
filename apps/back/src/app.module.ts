import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import * as Joi from 'joi';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import * as crypto from 'node:crypto';
import { DatabaseModule } from './database';
import { RepositoriesModule } from './repositories';
import { AuthModule } from './modules/auth';
import { UsersModule } from './modules/users';
import { WorkspacesModule } from './modules/workspaces';
import { RetrospectivesModule } from './modules/retrospectives';
import { BoardsModule } from './modules/boards';
import { CardsModule } from './modules/cards';
import { VotingModule } from './modules/voting';
import { HealthModule } from './modules/health';
import { EmailModule } from './modules/email';
import { ActionItemsModule } from './modules/action-items';
import { InsightsModule } from './modules/insights';
import { EventTrackingModule } from './modules/event-tracking';
import { AuditModule } from './modules/audit';
import { AdminModule } from './modules/admin';
import { GrowthModule } from './modules/growth/growth.module';
import { GatewaysModule } from './gateways/gateways.module';
import { TemplatesModule } from './modules/templates';
import { DemoModule } from './modules/demo/demo.module';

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
				JWT_SECRET: Joi.string()
					.min(32)
					.required()
					.invalid('your-secret-key-change-in-production', 'change-me', 'secret', 'your-secret-key')
					.messages({
						'string.min': 'JWT_SECRET must be at least 32 characters long',
						'any.invalid':
							'JWT_SECRET cannot use example/default values. Please generate a secure random secret.',
					}),
				PORT: Joi.number().default(3001),
				INTERNAL_PORT: Joi.number().default(9090),
				FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),
				// Google OAuth configuration (optional - enables "Sign in with Google")
				GOOGLE_CLIENT_ID: Joi.string().optional(),
				GOOGLE_CLIENT_SECRET: Joi.string().optional(),
				GOOGLE_CALLBACK_URL: Joi.string()
					.uri()
					.optional()
					.default('http://localhost:3001/api/auth/google/callback'),
				// Email configuration — Mailgun HTTP API (optional - will log emails if not set)
				MAILGUN_API_KEY: Joi.string().allow('').optional(),
				MAILGUN_DOMAIN: Joi.string().allow('').optional(),
				MAILGUN_EU_HOST: Joi.string().valid('true', 'false').optional().default('false'),
				EMAIL_FROM: Joi.string().email().allow('').optional().default('noreply@retro.local'),
				// Sentry configuration (optional - enables error tracking)
				SENTRY_DSN: Joi.string().uri().allow('').optional(),
				SENTRY_ENABLED: Joi.string().valid('true', 'false').optional().default('false'),
				// Database connection pool configuration (optional - performance tuning)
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
		EventEmitterModule.forRoot(),
		LoggerModule.forRoot({
			pinoHttp: {
				level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
				// Generate unique correlation ID for each request
				genReqId: (req, res) => {
					const existingId = req.headers['x-correlation-id'];
					if (existingId && typeof existingId === 'string') {
						return existingId;
					}
					// Generate UUID v4 format correlation ID
					const correlationId = crypto.randomUUID();
					// Add correlation ID to response headers for client debugging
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
					context: 'HTTP',
					correlationId: req.id,
				}),
				redact: {
					paths: [
						'req.headers.authorization',
						'req.headers.cookie',
						'req.body.password',
						'req.body.currentPassword',
						'req.body.newPassword',
						'req.body.token',
						'req.body.content',
						'req.body.title',
					],
					remove: true,
				},
				autoLogging: {
					ignore: (req) => req.url === '/api/health',
				},
				serializers: {
					req: (req: {
						id: string;
						method: string;
						url: string;
						query: unknown;
						params: unknown;
						headers: Record<string, string | string[] | undefined>;
					}) => ({
						id: req.id,
						method: req.method,
						url: req.url,
						query: req.query,
						params: req.params,
						headers: {
							host: req.headers.host,
							'user-agent': req.headers['user-agent'],
							'content-type': req.headers['content-type'],
						},
					}),
					res: (res: { statusCode: number }) => ({
						statusCode: res.statusCode,
					}),
				},
			},
		}),
		ThrottlerModule.forRoot({
			throttlers: [
				{
					ttl: 60000, // 1 minute
					limit: 100, // 100 requests per minute (general limit)
				},
			],
		}),
		DatabaseModule,
		RepositoriesModule,
		EventTrackingModule,
		AuditModule,
		AuthModule,
		UsersModule,
		WorkspacesModule,
		RetrospectivesModule,
		BoardsModule,
		CardsModule,
		VotingModule,
		HealthModule,
		EmailModule,
		ActionItemsModule,
		InsightsModule,
		AdminModule,
		GrowthModule,
		TemplatesModule,
		DemoModule,
		GatewaysModule,
	],
	providers: [
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard,
		},
	],
})
export class AppModule {}
