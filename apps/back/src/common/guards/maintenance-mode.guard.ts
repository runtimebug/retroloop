import {
	Injectable,
	CanActivate,
	ExecutionContext,
	HttpException,
	HttpStatus,
} from '@nestjs/common';
import { maintenanceModeStore } from '../../modules/admin/maintenance-mode.store';

interface RequestWithUser {
	user?: { id: string; email: string };
	url?: string;
}

/**
 * Guard that blocks all non-admin API requests when maintenance mode is active.
 * Returns HTTP 503 (Service Unavailable) with the maintenance message.
 *
 * Exemptions:
 * - /api/health — health check must always respond
 * - /api/admin/* — admin endpoints stay accessible to manage maintenance
 * - /api/auth/login — let admins log in during maintenance
 */
@Injectable()
export class MaintenanceModeGuard implements CanActivate {
	canActivate(context: ExecutionContext): boolean {
		if (!maintenanceModeStore.enabled) {
			return true;
		}

		const request = context.switchToHttp().getRequest<RequestWithUser>();
		const url = request.url ?? '';

		// Always allow health checks, admin routes, and login
		if (
			url.startsWith('/api/health') ||
			url.startsWith('/api/admin') ||
			url === '/api/auth/login'
		) {
			return true;
		}

		throw new HttpException(
			{
				statusCode: HttpStatus.SERVICE_UNAVAILABLE,
				message: maintenanceModeStore.message,
				error: 'Service Unavailable',
				maintenanceMode: true,
			},
			HttpStatus.SERVICE_UNAVAILABLE,
		);
	}
}
