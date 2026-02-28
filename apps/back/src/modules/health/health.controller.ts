import { Controller, Get, Inject } from '@nestjs/common';
import {
	HealthCheck,
	HealthCheckService,
	HealthIndicator,
	HealthIndicatorResult,
} from '@nestjs/terminus';
import { ApiTags } from '@nestjs/swagger';
import { DATABASE_CONNECTION } from '../../database/database.module';
import type { DrizzleDB } from '../../database/types';
import { EmailService } from '../email/email.service';
import { sql } from 'drizzle-orm';

@ApiTags('Health')
@Controller('health')
export class HealthController extends HealthIndicator {
	constructor(
		private health: HealthCheckService,
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
		private emailService: EmailService,
	) {
		super();
	}

	@Get()
	@HealthCheck()
	async check() {
		return this.health.check([() => this.checkDatabase(), () => this.checkEmail()]);
	}

	private async checkDatabase(): Promise<HealthIndicatorResult> {
		try {
			// Execute a simple query to verify database connectivity
			await this.db.execute(sql`SELECT 1`);
			return this.getStatus('database', true);
		} catch (error) {
			return this.getStatus('database', false, {
				message: error instanceof Error ? error.message : 'Unknown error',
			});
		}
	}

	/**
	 * Reports email service (Mailgun) connectivity status.
	 *
	 * - Not configured  → healthy (optional feature, no warning)
	 * - Configured + OK → healthy
	 * - Configured + broken → unhealthy (surfaces in health endpoint)
	 */
	private checkEmail(): HealthIndicatorResult {
		const status = this.emailService.getEmailStatus();

		if (!status.configured) {
			return this.getStatus('email', true, { configured: false });
		}

		const details: Record<string, unknown> = {
			configured: true,
			lastCheckedAt: status.lastCheckedAt,
		};

		if (!status.healthy) {
			details['error'] = status.error;
		}

		return this.getStatus('email', status.healthy === true, details);
	}
}
