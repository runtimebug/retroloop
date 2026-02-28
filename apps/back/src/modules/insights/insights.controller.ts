import {
	Controller,
	Get,
	Param,
	Query,
	UseGuards,
	Request,
	NotFoundException,
	ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import type { WorkspaceInsights } from '@retro/shared-types';
import { InsightsService } from './insights.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { WorkspaceMembersService } from '../workspaces/workspace-members.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

interface InsightsQueryDto {
	startDate?: string;
	endDate?: string;
	limit?: string;
}

@ApiTags('Insights')
@ApiCookieAuth()
@Controller('workspaces')
export class InsightsController {
	constructor(
		private insightsService: InsightsService,
		private workspacesService: WorkspacesService,
		private workspaceMembersService: WorkspaceMembersService,
	) {}

	@UseGuards(JwtAuthGuard)
	@Get(':id/insights')
	async getWorkspaceInsights(
		@Param('id') id: string,
		@Query() query: InsightsQueryDto,
		@Request() req: RequestWithUser,
	): Promise<WorkspaceInsights> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}

		// Check membership for private workspaces
		if (!workspace.isPublic) {
			const isMember = await this.workspaceMembersService.isMember(req.user.id, id);
			if (!isMember) {
				throw new ForbiddenException('Not a member of this workspace');
			}
		}

		// Parse query parameters
		const params: { startDate?: Date; endDate?: Date; limit?: number } = {};

		if (query.startDate) {
			params.startDate = new Date(query.startDate);
		}
		if (query.endDate) {
			params.endDate = new Date(query.endDate);
		}
		if (query.limit) {
			params.limit = parseInt(query.limit, 10);
		}

		return this.insightsService.getWorkspaceInsights(id, params);
	}
}
