import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';
import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { AppModule } from './app.module';
import { InternalModule } from './internal.module';
import { AllExceptionsFilter } from './common/filters';
import { MaintenanceModeGuard } from './common/guards/maintenance-mode.guard';

async function bootstrap() {
	// Initialize Sentry before creating the app
	// SENTRY_DSN is optional - only initialize if provided
	const sentryDsn = process.env.SENTRY_DSN;
	if (sentryDsn) {
		Sentry.init({
			dsn: sentryDsn,
			environment: process.env.NODE_ENV || 'development',
			tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
			profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
			integrations: [nodeProfilingIntegration()],
			// Don't send errors in development unless explicitly enabled
			enabled: process.env.NODE_ENV === 'production' || process.env.SENTRY_ENABLED === 'true',
		});
	}

	const app = await NestFactory.create(AppModule, { bufferLogs: true });
	app.useLogger(app.get(Logger));

	// Get ConfigService for validated environment variables
	const configService = app.get(ConfigService);
	const frontendUrl = configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
	const port = configService.get<number>('PORT', 3001);

	// Security headers
	app.use(helmet());

	// Parse cookies for JWT extraction
	app.use(cookieParser());

	app.enableCors({
		origin: frontendUrl,
		credentials: true,
	});

	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		}),
	);

	// Global exception filter for sanitized error responses
	app.useGlobalFilters(new AllExceptionsFilter());

	// Maintenance mode guard — returns 503 when system is under maintenance
	app.useGlobalGuards(new MaintenanceModeGuard());

	app.setGlobalPrefix('api');

	// OpenAPI / Swagger documentation
	const swaggerConfig = new DocumentBuilder()
		.setTitle('RetroLoop API')
		.setDescription('REST API for the RetroLoop collaborative sprint retrospective tool')
		.setVersion('1.0')
		.addCookieAuth('access_token')
		.build();
	const document = SwaggerModule.createDocument(app, swaggerConfig);
	SwaggerModule.setup('api/docs', app, document);

	// Enable graceful shutdown hooks for proper cleanup of WebSocket connections and timers
	app.enableShutdownHooks();

	await app.listen(port);
	const logger = app.get(Logger);
	logger.log(`Application is running on: http://localhost:${port}/api`);
	logger.log(`Swagger docs available at: http://localhost:${port}/api/docs`);

	// Bootstrap internal server for observability endpoints
	await bootstrapInternal();
}

async function bootstrapInternal() {
	const internalApp = await NestFactory.create(InternalModule, { bufferLogs: true });
	internalApp.useLogger(internalApp.get(Logger));

	// Get ConfigService for validated environment variables
	const configService = internalApp.get(ConfigService);
	const internalPort = configService.get<number>('INTERNAL_PORT', 9090);

	// No global prefix for internal endpoints - keep them at root level
	// This allows /metrics instead of /api/metrics on the internal port

	// Enable graceful shutdown
	internalApp.enableShutdownHooks();

	await internalApp.listen(internalPort);
	const logger = internalApp.get(Logger);
	logger.log(`Internal server (metrics) running on: http://localhost:${internalPort}`);
}

void bootstrap();
