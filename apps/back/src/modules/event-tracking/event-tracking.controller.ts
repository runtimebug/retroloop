import { Controller, Post, Body, Request } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import type { Request as ExpressRequest } from 'express';
import { EventTrackingService } from './event-tracking.service';

interface PageViewDto {
	path: string;
	referrer?: string;
	userId?: string;
}

@ApiTags('Events')
@Controller('events')
export class EventTrackingController {
	constructor(private readonly eventTrackingService: EventTrackingService) {}

	@Throttle({ default: { ttl: 60000, limit: 60 } }) // 60 pageviews per minute
	@Post('pageview')
	trackPageView(@Body() dto: PageViewDto, @Request() req: ExpressRequest): { ok: boolean } {
		const path = dto.path?.slice(0, 500);
		if (!path) return { ok: false };

		const referrer = dto.referrer?.slice(0, 500);
		const userId = dto.userId;

		// Fire-and-forget tracking — don't block the response
		if (userId) {
			void this.eventTrackingService.trackEvent(userId, 'page.view', { path, referrer });
		} else {
			// Anonymous pageview — track with a placeholder user ID from IP hash
			const ip = (req.headers['x-forwarded-for'] as string | undefined) ?? req.ip ?? 'unknown';
			void this.eventTrackingService.trackAnonymousPageView(path, referrer, ip);
		}

		return { ok: true };
	}
}
