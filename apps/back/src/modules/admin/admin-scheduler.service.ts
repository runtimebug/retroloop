import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { eq, sql } from 'drizzle-orm';
import { AdminService } from './admin.service';
import type { AnomalyAlert } from './admin.service';
import { GrowthService } from '../growth/growth.service';
import { EmailService } from '../email/email.service';
import { DemoService } from '../demo/demo.service';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';
import { users } from '../../database/schema';

@Injectable()
export class AdminSchedulerService {
	private readonly logger = new Logger(AdminSchedulerService.name);

	constructor(
		private adminService: AdminService,
		private growthService: GrowthService,
		private emailService: EmailService,
		private demoService: DemoService,
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
	) {}

	// Run daily at 1:00 AM — aggregate previous day's stats
	@Cron(CronExpression.EVERY_DAY_AT_1AM)
	async handleDailyAggregation() {
		try {
			const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
			await this.adminService.aggregateDailyStats(yesterday);
		} catch (error) {
			this.logger.error('Daily stats aggregation failed:', error);
		}
	}

	// Run weekly on Monday at 2:00 AM — aggregate previous week's stats + refresh materialized views
	@Cron('0 2 * * 1')
	async handleWeeklyAggregation() {
		try {
			await this.growthService.aggregateWeeklyStats();
		} catch (error) {
			this.logger.error('Weekly stats aggregation failed:', error);
		}

		try {
			await this.db.execute(sql`REFRESH MATERIALIZED VIEW CONCURRENTLY retention_cohorts`);
			this.logger.log('Materialized view retention_cohorts refreshed');
		} catch (error) {
			this.logger.error('Retention cohorts materialized view refresh failed:', error);
		}
	}

	// Run weekly on Sunday at 3:00 AM — clean up old events
	@Cron(CronExpression.EVERY_WEEK)
	async handleEventCleanup() {
		try {
			await this.adminService.cleanupOldEvents(90);
		} catch (error) {
			this.logger.error('Event cleanup failed:', error);
		}
	}

	// Run every hour — clean up expired demo retrospectives
	@Cron(CronExpression.EVERY_HOUR)
	async handleDemoCleanup() {
		try {
			await this.demoService.cleanupExpiredDemos();
		} catch (error) {
			this.logger.error('Demo cleanup failed:', error);
		}
	}

	// Run every 15 minutes — check for high-severity anomalies and email admins
	@Cron('*/15 * * * *')
	async handleAnomalyAlerts() {
		try {
			const anomalies = await this.adminService.getAnomalies();
			const highSeverity = anomalies.filter((a) => a.severity === 'high');

			if (highSeverity.length === 0) {
				return;
			}

			const adminEmails = await this.getAdminEmails();
			if (adminEmails.length === 0) {
				this.logger.warn('No admin emails found — skipping anomaly alert dispatch');
				return;
			}

			const html = this.buildAnomalyEmailHtml(highSeverity);
			const text = this.buildAnomalyEmailText(highSeverity);

			await Promise.all(
				adminEmails.map((email) =>
					this.emailService
						.sendEmail({
							to: email,
							subject: `[RetroLoop Alert] ${highSeverity.length} high-severity anomaly${highSeverity.length > 1 ? 'ies' : ''} detected`,
							html,
							text,
						})
						.catch((err: unknown) => {
							this.logger.error(`Failed to send anomaly alert to ${email}:`, err);
						}),
				),
			);

			this.logger.log(
				`Anomaly alert sent to ${adminEmails.length} admin(s): ${highSeverity.length} high-severity anomaly/ies`,
			);
		} catch (error) {
			this.logger.error('Anomaly alert check failed:', error);
		}
	}

	private async getAdminEmails(): Promise<string[]> {
		const admins = await this.db
			.select({ email: users.email })
			.from(users)
			.where(eq(users.isSystemAdmin, true));
		return admins.map((a) => a.email);
	}

	private buildAnomalyEmailHtml(anomalies: AnomalyAlert[]): string {
		const detectedAt = new Date().toUTCString();
		const rows = anomalies
			.map(
				(a) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-weight: bold; color: #dc2626;">${a.type.replace(/_/g, ' ').toUpperCase()}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${a.description}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${a.count} / ${a.threshold}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${a.period}</td>
      </tr>`,
			)
			.join('');

		return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RetroLoop Anomaly Alert</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 700px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { color: white; margin: 0; font-size: 22px; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
    table { width: 100%; border-collapse: collapse; background: white; border-radius: 6px; overflow: hidden; }
    th { background: #1f2937; color: white; padding: 10px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
    .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Anomaly Alert — ${anomalies.length} High-Severity Issue${anomalies.length > 1 ? 's' : ''} Detected</h1>
    </div>
    <div class="content">
      <p>The following high-severity anomalies were detected at <strong>${detectedAt}</strong>. Immediate attention may be required.</p>
      <table>
        <thead>
          <tr>
            <th>Type</th>
            <th>Description</th>
            <th>Count / Threshold</th>
            <th>Period</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
      <p style="margin-top: 20px; font-size: 13px; color: #6b7280;">This digest is sent every 15 minutes when high-severity anomalies are present. Log in to the admin dashboard for full details.</p>
    </div>
    <div class="footer">
      <p>RetroLoop — Collaborative Sprint Retrospectives</p>
      <p>This is an automated alert. Please do not reply.</p>
    </div>
  </div>
</body>
</html>`;
	}

	private buildAnomalyEmailText(anomalies: AnomalyAlert[]): string {
		const detectedAt = new Date().toUTCString();
		const lines = anomalies
			.map(
				(a) =>
					`[${a.type.toUpperCase()}]\n  ${a.description}\n  Count: ${a.count} | Threshold: ${a.threshold} | Period: ${a.period}`,
			)
			.join('\n\n');

		return `
RETROLOOP ANOMALY ALERT
===================
Detected at: ${detectedAt}
High-severity anomalies: ${anomalies.length}

${lines}

---
Log in to the admin dashboard for full details.
This digest is sent every 15 minutes when high-severity anomalies are present.

RetroLoop - Collaborative Sprint Retrospectives
This is an automated alert. Please do not reply.
`;
	}
}
