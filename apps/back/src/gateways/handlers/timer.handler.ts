import { Injectable, Logger, OnModuleDestroy, Inject } from '@nestjs/common';
import type { Server } from 'socket.io';
import { WsException } from '@nestjs/websockets';
import { gt, eq, and, isNotNull } from 'drizzle-orm';
import { RetrospectivesService } from '../../modules/retrospectives/retrospectives.service';
import { EventTrackingService } from '../../modules/event-tracking/event-tracking.service';
import { WsAuthorizationService } from '../ws-authorization.service';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import { retrospectives } from '../../database/schema';

const MAX_TIMER_DURATION = 3600; // 1 hour in seconds

export interface StartTimerData {
	retroId: string;
	duration: number;
}

export interface PauseTimerData {
	retroId: string;
}

export interface ResumeTimerData {
	retroId: string;
}

export interface StopTimerData {
	retroId: string;
}

@Injectable()
export class TimerHandler implements OnModuleDestroy {
	private readonly logger = new Logger(TimerHandler.name);
	private activeTimers: Map<string, NodeJS.Timeout> = new Map();

	constructor(
		private readonly retrospectivesService: RetrospectivesService,
		private readonly wsAuthorizationService: WsAuthorizationService,
		private readonly eventTrackingService: EventTrackingService,
		@Inject(DATABASE_CONNECTION) private readonly db: DrizzleDB,
	) {}

	/**
	 * Reconstruct active timers from the database on startup.
	 * Queries retrospectives that are not completed and have a timerEndAt in the future,
	 * then schedules a setTimeout for each so timer:stopped fires at the correct time.
	 * Does not emit timer:started because rooms are empty at startup — clients receive
	 * the current timer state from timerEndAt in the retro:joined payload when they reconnect.
	 */
	async reconstructTimersFromDatabase(server: Server): Promise<void> {
		this.logger.log('Reconstructing active timers from database...');

		try {
			const now = new Date();

			const activeRetros = await this.db
				.select({
					id: retrospectives.id,
					timerEndAt: retrospectives.timerEndAt,
					facilitatorId: retrospectives.facilitatorId,
				})
				.from(retrospectives)
				.where(
					and(
						isNotNull(retrospectives.timerEndAt),
						gt(retrospectives.timerEndAt, now),
						eq(retrospectives.isCompleted, false),
					),
				);

			if (activeRetros.length === 0) {
				this.logger.log('No active timers found in database');
				return;
			}

			this.logger.log(`Found ${activeRetros.length} active timer(s) in database`);

			for (const retro of activeRetros) {
				const { id: retroId, timerEndAt, facilitatorId } = retro;

				// timerEndAt is guaranteed non-null and in the future by the WHERE clause,
				// but TypeScript doesn't know that — guard defensively.
				if (!timerEndAt) continue;

				const timeoutMs = timerEndAt.getTime() - Date.now();

				if (timeoutMs <= 0) {
					// Race condition: expired in the brief window between query and now — skip.
					this.logger.log(`Timer for retro ${retroId} expired during reconstruction, skipping`);
					continue;
				}

				this.logger.log(
					`Reconstructing timer for retro ${retroId}: ${Math.ceil(timeoutMs / 1000)}s remaining`,
				);

				const timeout = setTimeout(() => {
					this.activeTimers.delete(retroId);
					server.to(retroId).emit('timer:stopped');
					this.logger.log(`Timer expired for retro ${retroId}`);
					void this.retrospectivesService.stopTimer(retroId, facilitatorId);
				}, timeoutMs);

				this.activeTimers.set(retroId, timeout);
			}

			this.logger.log(`Timer reconstruction complete: ${activeRetros.length} timer(s) scheduled`);
		} catch (error) {
			this.logger.error('Error reconstructing timers from database:', error);
			// Don't throw — we don't want to prevent app startup if timer reconstruction fails
		}
	}

	/**
	 * Clean up timers on module destroy
	 */
	onModuleDestroy(): void {
		this.logger.log('Cleaning up active timers...');
		for (const timeout of this.activeTimers.values()) {
			clearTimeout(timeout);
		}
		this.activeTimers.clear();
	}

	/**
	 * Handle timer start
	 * Facilitators can always start timers; participants can if allowParticipantTimers is enabled
	 */
	async handleTimerStart(userId: string, data: StartTimerData, server: Server): Promise<void> {
		// Validate duration
		if (data.duration > MAX_TIMER_DURATION) {
			throw new WsException(`Timer duration cannot exceed ${MAX_TIMER_DURATION} seconds (1 hour).`);
		}

		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		// Check allowParticipantTimers flag: if disabled, only facilitators can control timers
		const existing = await this.retrospectivesService.findById(data.retroId);
		if (!existing?.allowParticipantTimers) {
			await this.wsAuthorizationService.verifyFacilitator(userId, data.retroId);
		}

		const retro = await this.retrospectivesService.startTimer(data.retroId, userId, data.duration);

		if (retro.timerEndAt) {
			// Clear any existing timer
			this.clearTimer(data.retroId);

			// Emit timer:started with duration and endAt timestamp
			// Clients will compute remaining time locally
			server.to(data.retroId).emit('timer:started', {
				duration: data.duration,
				endAt: retro.timerEndAt,
			});

			// Set a timeout to emit timer:stopped when timer expires
			const timeoutMs = retro.timerEndAt.getTime() - Date.now();
			const facilitatorId = retro.facilitatorId;
			const timeout = setTimeout(
				() => {
					this.activeTimers.delete(data.retroId);
					server.to(data.retroId).emit('timer:stopped');
					void this.retrospectivesService.stopTimer(data.retroId, facilitatorId);
				},
				Math.max(0, timeoutMs),
			);

			this.activeTimers.set(data.retroId, timeout);

			void this.eventTrackingService.trackEvent(userId, 'timer.start', {
				retroId: data.retroId,
				duration: data.duration,
			});
		}
	}

	/**
	 * Handle timer pause
	 */
	async handleTimerPause(userId: string, data: PauseTimerData, server: Server): Promise<void> {
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const existing = await this.retrospectivesService.findById(data.retroId);
		if (!existing?.allowParticipantTimers) {
			await this.wsAuthorizationService.verifyFacilitator(userId, data.retroId);
		}

		const retro = await this.retrospectivesService.pauseTimer(data.retroId, userId);
		this.clearTimer(data.retroId);

		server.to(data.retroId).emit('timer:paused', {
			remaining: retro.timerPausedRemaining ?? 0,
		});

		void this.eventTrackingService.trackEvent(userId, 'timer.pause', {
			retroId: data.retroId,
		});
	}

	/**
	 * Handle timer resume
	 */
	async handleTimerResume(userId: string, data: ResumeTimerData, server: Server): Promise<void> {
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		const existing = await this.retrospectivesService.findById(data.retroId);
		if (!existing?.allowParticipantTimers) {
			await this.wsAuthorizationService.verifyFacilitator(userId, data.retroId);
		}

		const retro = await this.retrospectivesService.resumeTimer(data.retroId, userId);

		if (retro.timerEndAt) {
			const duration = Math.ceil((retro.timerEndAt.getTime() - Date.now()) / 1000);
			server.to(data.retroId).emit('timer:resumed', {
				duration,
				endAt: retro.timerEndAt,
			});

			const timeoutMs = retro.timerEndAt.getTime() - Date.now();
			const facilitatorId = retro.facilitatorId;
			const timeout = setTimeout(
				() => {
					this.activeTimers.delete(data.retroId);
					server.to(data.retroId).emit('timer:stopped');
					void this.retrospectivesService.stopTimer(data.retroId, facilitatorId);
				},
				Math.max(0, timeoutMs),
			);

			this.activeTimers.set(data.retroId, timeout);
		}

		void this.eventTrackingService.trackEvent(userId, 'timer.resume', {
			retroId: data.retroId,
		});
	}

	/**
	 * Handle timer stop
	 * Facilitators can always stop timers; participants can if allowParticipantTimers is enabled
	 */
	async handleTimerStop(userId: string, data: StopTimerData, server: Server): Promise<void> {
		// Verify user has access to this retro
		await this.wsAuthorizationService.verifyRetroAccess(userId, data.retroId);

		// Check allowParticipantTimers flag: if disabled, only facilitators can control timers
		const retro = await this.retrospectivesService.findById(data.retroId);
		if (!retro?.allowParticipantTimers) {
			await this.wsAuthorizationService.verifyFacilitator(userId, data.retroId);
		}

		await this.retrospectivesService.stopTimer(data.retroId, userId);
		this.clearTimer(data.retroId);
		server.to(data.retroId).emit('timer:stopped');
	}

	/**
	 * Clear a timer for a specific retro
	 */
	private clearTimer(retroId: string): void {
		const existing = this.activeTimers.get(retroId);
		if (existing) {
			clearTimeout(existing);
			this.activeTimers.delete(retroId);
		}
	}
}
