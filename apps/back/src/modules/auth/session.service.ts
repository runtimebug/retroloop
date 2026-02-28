import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';
import { sessions } from '../../database/schema';

@Injectable()
export class SessionService {
	private readonly logger = new Logger(SessionService.name);

	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async createSession(userId: string, ipAddress?: string, userAgent?: string): Promise<string> {
		try {
			const [session] = await this.db
				.insert(sessions)
				.values({
					userId,
					ipAddress: ipAddress ?? null,
					userAgent: userAgent ?? null,
				})
				.returning({ id: sessions.id });
			return session.id;
		} catch (error) {
			this.logger.error(`Failed to create session for user ${userId}:`, error);
			return '';
		}
	}

	async endSession(sessionId: string): Promise<void> {
		if (!sessionId) return;
		try {
			const now = new Date();
			await this.db
				.update(sessions)
				.set({
					isActive: false,
					endedAt: now,
					durationSeconds: Math.floor(
						(now.getTime() -
							(
								await this.db
									.select({ startedAt: sessions.startedAt })
									.from(sessions)
									.where(eq(sessions.id, sessionId))
									.limit(1)
							)[0]?.startedAt.getTime()) /
							1000,
					),
				})
				.where(eq(sessions.id, sessionId));
		} catch (error) {
			this.logger.error(`Failed to end session ${sessionId}:`, error);
		}
	}

	async endUserSessions(userId: string): Promise<void> {
		try {
			const now = new Date();
			await this.db
				.update(sessions)
				.set({
					isActive: false,
					endedAt: now,
					durationSeconds: sql<number>`EXTRACT(EPOCH FROM NOW() - ${sessions.startedAt})::integer`,
				})
				.where(and(eq(sessions.userId, userId), eq(sessions.isActive, true)));
		} catch (error) {
			this.logger.error(`Failed to end sessions for user ${userId}:`, error);
		}
	}
}
