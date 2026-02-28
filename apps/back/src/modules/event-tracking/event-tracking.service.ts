import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';
import { userEvents } from '../../database/schema';

@Injectable()
export class EventTrackingService {
	private readonly logger = new Logger(EventTrackingService.name);

	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async trackEvent(
		userId: string,
		eventType: string,
		metadata?: Record<string, unknown>,
	): Promise<void> {
		try {
			await this.db.insert(userEvents).values({
				userId,
				eventType,
				metadata: metadata ?? null,
			});
		} catch (error) {
			// Don't fail the main operation if event tracking fails
			this.logger.error(`Failed to track event ${eventType} for user ${userId}:`, error);
		}
	}

	/**
	 * Track an anonymous page view with no userId (nullable FK).
	 * A hashed IP is stored in metadata for deduplication without being PII-reversible.
	 */
	async trackAnonymousPageView(
		path: string,
		referrer: string | undefined,
		ip: string,
	): Promise<void> {
		try {
			const hashedIp = createHash('sha256').update(`anon:${ip}`).digest('hex').slice(0, 36);
			await this.db.insert(userEvents).values({
				userId: null,
				eventType: 'page.view',
				metadata: { path, referrer: referrer ?? null, anonymous: true, hashedIp },
			});
		} catch (error) {
			this.logger.error('Failed to track anonymous page view:', error);
		}
	}
}
