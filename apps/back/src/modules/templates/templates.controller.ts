import {
	Controller,
	Get,
	Post,
	Delete,
	Body,
	Param,
	UseGuards,
	Request,
	ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { TemplatesService } from './templates.service';
import { WorkspaceMembersService } from '../workspaces/workspace-members.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { CustomTemplateEntity } from '../../database/schema';
import type { TemplateColumn } from './templates.service';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Templates')
@ApiCookieAuth()
@Controller('workspaces/:workspaceId/templates')
@UseGuards(JwtAuthGuard)
export class TemplatesController {
	constructor(
		private templatesService: TemplatesService,
		private workspaceMembersService: WorkspaceMembersService,
	) {}

	@Get()
	async findAll(
		@Param('workspaceId') workspaceId: string,
		@Request() req: RequestWithUser,
	): Promise<CustomTemplateEntity[]> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}

		return this.templatesService.findByWorkspace(workspaceId);
	}

	@Post()
	async create(
		@Param('workspaceId') workspaceId: string,
		@Body()
		body: {
			name: string;
			description?: string;
			icon?: string;
			columns: TemplateColumn[];
		},
		@Request() req: RequestWithUser,
	): Promise<CustomTemplateEntity> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}

		return this.templatesService.create(workspaceId, req.user.id, {
			name: body.name,
			description: body.description,
			icon: body.icon,
			columns: body.columns,
		});
	}

	@Delete(':id')
	async delete(
		@Param('workspaceId') workspaceId: string,
		@Param('id') id: string,
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}

		const success = await this.templatesService.delete(id, req.user.id, workspaceId);
		return { success };
	}
}
