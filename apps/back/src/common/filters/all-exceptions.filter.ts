import {
	ExceptionFilter,
	Catch,
	ArgumentsHost,
	HttpException,
	HttpStatus,
	Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { randomUUID } from 'crypto';

interface ErrorResponse {
	statusCode: number;
	message: string | string[];
	error: string;
	correlationId: string;
	timestamp: string;
	path: string;
}

/**
 * Global exception filter that catches all exceptions and sanitizes error responses
 * to prevent information leakage while maintaining proper logging.
 *
 * Security features:
 * - Sanitizes error messages in production
 * - Prevents stack trace leakage
 * - Logs full error details server-side for debugging
 * - Returns consistent error response format with correlation ID for distributed tracing
 * - Supports X-Correlation-ID and X-Request-ID headers for request tracing across services
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
	private readonly logger = new Logger(AllExceptionsFilter.name);

	catch(exception: unknown, host: ArgumentsHost): void {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse<Response>();
		const request = ctx.getRequest<Request>();

		// Get or generate correlation ID for request tracing
		const correlationId =
			(request.headers['x-correlation-id'] as string) ||
			(request.headers['x-request-id'] as string) ||
			randomUUID();

		// Determine status code and error details
		let statusCode: number;
		let message: string | string[];
		let error: string;

		if (exception instanceof HttpException) {
			// Handle NestJS HTTP exceptions (BadRequestException, NotFoundException, etc.)
			statusCode = exception.getStatus();
			const exceptionResponse = exception.getResponse();

			if (typeof exceptionResponse === 'string') {
				message = exceptionResponse;
				error = exception.name;
			} else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
				const responseObj = exceptionResponse as {
					message?: string | string[];
					error?: string;
				};
				message = responseObj.message || exception.message;
				error = responseObj.error || exception.name;
			} else {
				message = exception.message;
				error = exception.name;
			}
		} else if (exception instanceof Error) {
			// Handle standard JavaScript errors
			statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
			// Sanitize error message - don't expose internal error details
			message =
				process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : exception.message;
			error = 'Internal Server Error';

			// Log the full error with stack trace for debugging
			this.logger.error(
				`[${correlationId}] Unhandled error: ${exception.message}`,
				exception.stack,
				AllExceptionsFilter.name,
			);
		} else {
			// Handle unknown exceptions
			statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
			message = 'An unexpected error occurred';
			error = 'Internal Server Error';

			// Log the unknown exception
			this.logger.error(
				`[${correlationId}] Unknown exception: ${JSON.stringify(exception)}`,
				AllExceptionsFilter.name,
			);
		}

		// Build standardized error response
		const errorResponse: ErrorResponse = {
			statusCode,
			message,
			error,
			correlationId,
			timestamp: new Date().toISOString(),
			path: request.url,
		};

		// Log the error (excluding stack trace for HTTP exceptions, as they're expected)
		if (!(exception instanceof HttpException) || statusCode >= 500) {
			this.logger.error(
				`[${correlationId}] ${request.method} ${request.url} - Status: ${statusCode} - Message: ${JSON.stringify(message)}`,
			);
		} else if (statusCode >= 400) {
			this.logger.warn(
				`[${correlationId}] ${request.method} ${request.url} - Status: ${statusCode} - Message: ${JSON.stringify(message)}`,
			);
		}

		// Send response
		response.status(statusCode).json(errorResponse);
	}
}
