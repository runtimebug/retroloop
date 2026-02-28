import { Controller, Get, Query, UseGuards, ValidationPipe } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SystemAdminGuard } from '../admin/guards/system-admin.guard';
import { AdminService } from '../admin/admin.service';
import { GrowthService } from './growth.service';
import { GrowthQueryDto } from './dto/growth-query.dto';

@ApiTags('Admin / Growth')
@ApiCookieAuth()
@Controller('admin/growth')
@UseGuards(JwtAuthGuard, SystemAdminGuard)
@Throttle({ default: { ttl: 60000, limit: 30 } })
export class GrowthController {
	constructor(
		private readonly growthService: GrowthService,
		private readonly adminService: AdminService,
	) {}

	@Get('signups')
	async getSignups(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getSignups({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('active-users')
	async getActiveUsers(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getActiveUsers({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('sessions')
	async getSessions(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getSessions({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('retention')
	async getRetention(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getRetention({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('features')
	async getFeatures(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getFeatures({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('funnel')
	async getFunnel(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getFunnel({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('churn')
	async getChurn(@Query(new ValidationPipe({ transform: true })) query: GrowthQueryDto) {
		return this.growthService.getChurn({
			period: query.period,
			startDate: query.startDate,
			endDate: query.endDate,
		});
	}

	@Get('alerts')
	async getAlerts() {
		return this.adminService.getAnomalies();
	}
}
