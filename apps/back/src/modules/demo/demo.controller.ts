import { Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { DemoService } from './demo.service';

@Controller('retros')
export class DemoController {
	constructor(private demoService: DemoService) {}

	@Post('demo')
	@Throttle({ default: { ttl: 60000, limit: 5 } })
	async createDemo(): Promise<{ id: string; accessToken: string }> {
		return this.demoService.createDemoRetro();
	}
}
