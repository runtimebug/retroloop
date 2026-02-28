import { Global, Module } from '@nestjs/common';
import { EventTrackingController } from './event-tracking.controller';
import { EventTrackingService } from './event-tracking.service';

@Global()
@Module({
	controllers: [EventTrackingController],
	providers: [EventTrackingService],
	exports: [EventTrackingService],
})
export class EventTrackingModule {}
