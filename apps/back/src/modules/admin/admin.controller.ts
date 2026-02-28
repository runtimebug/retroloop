import {
	Controller,
	Get,
	Post,
	Delete,
	Param,
	Query,
	Body,
	UseGuards,
	Request,
	ValidationPipe,
	ParseUUIDPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SystemAdminGuard } from './guards/system-admin.guard';
import { AdminService } from './admin.service';
import { maintenanceModeStore } from './maintenance-mode.store';
import {
	AdminUserQueryDto,
	AdminWorkspaceQueryDto,
	AdminAuditLogQueryDto,
	AdminGrowthQueryDto,
	AdminEngagementQueryDto,
	SuspendUserDto,
	MaintenanceModeDto,
} from './dto/admin-query.dto';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
	ip?: string;
}

@ApiTags('Admin')
@ApiCookieAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, SystemAdminGuard)
@Throttle({ default: { ttl: 60000, limit: 30 } }) // 30 read requests per minute for admin
export class AdminController {
	constructor(private adminService: AdminService) {}

	// ===== Stats =====

	@Get('stats/overview')
	async getOverview() {
		return this.adminService.getOverview();
	}

	@Get('stats/realtime')
	getRealtime() {
		return this.adminService.getRealtime();
	}

	@Get('stats/users/growth')
	async getGrowthStats(@Query(new ValidationPipe({ transform: true })) query: AdminGrowthQueryDto) {
		return this.adminService.getGrowthStats(query);
	}

	@Get('stats/engagement')
	async getEngagementStats(
		@Query(new ValidationPipe({ transform: true })) query: AdminEngagementQueryDto,
	) {
		return this.adminService.getEngagementStats(query);
	}

	// ===== Users =====

	@Get('users')
	async getUsers(@Query(new ValidationPipe({ transform: true })) query: AdminUserQueryDto) {
		return this.adminService.getUsers(query);
	}

	@Get('users/:id')
	async getUserDetail(@Param('id', ParseUUIDPipe) id: string) {
		return this.adminService.getUserDetailFull(id);
	}

	@Get('users/:id/export')
	async getUserExport(@Param('id', ParseUUIDPipe) id: string) {
		return this.adminService.getGdprExport(id);
	}

	@Throttle({ default: { ttl: 60000, limit: 10 } }) // 10 write operations per minute
	@Post('users/:id/suspend')
	async suspendUser(
		@Param('id', ParseUUIDPipe) id: string,
		@Body(new ValidationPipe({ transform: true })) body: SuspendUserDto,
		@Request() req: RequestWithUser,
	) {
		await this.adminService.suspendUser(id, body.reason, req.user!.id, req.ip);
		return { success: true };
	}

	@Throttle({ default: { ttl: 60000, limit: 10 } })
	@Post('users/:id/unsuspend')
	async unsuspendUser(@Param('id', ParseUUIDPipe) id: string, @Request() req: RequestWithUser) {
		await this.adminService.unsuspendUser(id, req.user!.id, req.ip);
		return { success: true };
	}

	@Throttle({ default: { ttl: 60000, limit: 10 } })
	@Post('users/:id/toggle-admin')
	async toggleAdmin(@Param('id', ParseUUIDPipe) id: string, @Request() req: RequestWithUser) {
		await this.adminService.toggleAdmin(id, req.user!.id, req.ip);
		return { success: true };
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } }) // 5 deletes per minute
	@Delete('users/:id')
	async deleteUser(@Param('id', ParseUUIDPipe) id: string, @Request() req: RequestWithUser) {
		await this.adminService.deleteUser(id, req.user!.id, req.ip);
		return { success: true };
	}

	// ===== Workspaces =====

	@Get('workspaces')
	async getWorkspaces(
		@Query(new ValidationPipe({ transform: true })) query: AdminWorkspaceQueryDto,
	) {
		return this.adminService.getWorkspaces(query);
	}

	// ===== Audit Logs =====

	@Get('audit-logs')
	async getAuditLogs(@Query(new ValidationPipe({ transform: true })) query: AdminAuditLogQueryDto) {
		return this.adminService.getAuditLogs(query);
	}

	// ===== Anomalies (Task 3.6) =====

	@Get('stats/anomalies')
	async getAnomalies() {
		return this.adminService.getAnomalies();
	}

	// ===== Daily Stats (Task 3.3) =====

	@Get('stats/daily')
	async getDailyStats(@Query('days') days?: string) {
		return this.adminService.getDailyStats(days ? parseInt(days, 10) : 30);
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } })
	@Post('stats/aggregate')
	async triggerAggregation(@Query('date') date?: string) {
		await this.adminService.aggregateDailyStats(date);
		return { success: true };
	}

	// ===== Cleanup (Task 3.5) =====

	@Throttle({ default: { ttl: 60000, limit: 5 } })
	@Post('maintenance/cleanup-events')
	async cleanupEvents(@Query('days') days?: string) {
		const deleted = await this.adminService.cleanupOldEvents(days ? parseInt(days, 10) : 90);
		return { success: true, deletedCount: deleted };
	}

	// ===== Maintenance Mode (Task 4.7) =====

	@Get('maintenance/status')
	getMaintenanceStatus() {
		return {
			enabled: maintenanceModeStore.enabled,
			message: maintenanceModeStore.message,
			enabledAt: maintenanceModeStore.enabledAt,
			enabledBy: maintenanceModeStore.enabledBy,
		};
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } })
	@Post('maintenance/toggle')
	toggleMaintenanceMode(
		@Body(new ValidationPipe({ transform: true })) body: MaintenanceModeDto,
		@Request() req: RequestWithUser,
	) {
		maintenanceModeStore.enabled = body.enabled;
		maintenanceModeStore.message =
			body.message ?? 'System is under maintenance. Please try again later.';
		maintenanceModeStore.enabledAt = body.enabled ? new Date().toISOString() : null;
		maintenanceModeStore.enabledBy = body.enabled ? (req.user?.id ?? null) : null;

		void this.adminService.logMaintenanceToggle(body.enabled, req.user!.id, req.ip, body.message);

		return {
			success: true,
			enabled: maintenanceModeStore.enabled,
			message: maintenanceModeStore.message,
		};
	}
}
