import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

interface Request {
	url: string;
	method: string;
}

interface Response {
	statusCode: number;
}

interface ErrorWithStatus {
	status?: number;
	statusCode?: number;
}

/**
 * Interceptor to track HTTP request metrics
 * Records request count and duration for all HTTP endpoints
 */
@Injectable()
export class MetricsInterceptor implements NestInterceptor {
	constructor(private readonly metricsService: MetricsService) {}

	intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
		// Skip metrics collection for the /metrics endpoint itself to avoid recursion
		const request = context.switchToHttp().getRequest<Request>();
		if (request.url === '/metrics' || request.url === '/api/metrics') {
			return next.handle();
		}

		const startTime = Date.now();
		const { method, url } = request;

		return next.handle().pipe(
			tap({
				next: () => {
					// Request completed successfully
					const response = context.switchToHttp().getResponse<Response>();
					const statusCode = response.statusCode;
					const durationSeconds = (Date.now() - startTime) / 1000;

					this.metricsService.recordHttpRequest(method, url, statusCode, durationSeconds);
				},
				error: (error: ErrorWithStatus) => {
					// Request failed with an error
					const statusCode = error?.status ?? error?.statusCode ?? 500;
					const durationSeconds = (Date.now() - startTime) / 1000;

					this.metricsService.recordHttpRequest(method, url, statusCode, durationSeconds);
				},
			}),
		);
	}
}
