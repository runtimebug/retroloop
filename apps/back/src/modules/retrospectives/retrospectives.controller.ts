import {
	Controller,
	Get,
	Post,
	Patch,
	Delete,
	Body,
	Param,
	Query,
	UseGuards,
	Request,
	NotFoundException,
	ForbiddenException,
	Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { Retrospective, CreateRetrospectiveDto } from '@retro/shared-types';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { RetrospectivesService } from './retrospectives.service';
import { WorkspaceMembersService } from '../workspaces/workspace-members.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { EmailVerifiedGuard } from '../../common/guards/email-verified.guard';
import { EventTrackingService } from '../event-tracking';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Retrospectives')
@ApiCookieAuth()
@Controller('retros')
export class RetrospectivesController {
	constructor(
		private retrospectivesService: RetrospectivesService,
		private workspaceMembersService: WorkspaceMembersService,
		private workspacesService: WorkspacesService,
		private eventTrackingService: EventTrackingService,
	) {}

	@UseGuards(OptionalJwtAuthGuard)
	@Get()
	async findByWorkspace(
		@Query('workspaceId') workspaceId: string,
		@Request() req: RequestWithUser,
		@Query('page') page?: string,
		@Query('limit') limit?: string,
	): Promise<PaginatedResult<Retrospective>> {
		// Check if workspace is public - allow access without auth
		const workspace = await this.workspacesService.findById(workspaceId);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}

		const pageNum = page ? parseInt(page, 10) : 1;
		const limitNum = Math.min(limit ? parseInt(limit, 10) : 20, 100);

		if (workspace.isPublic) {
			return this.retrospectivesService.findByWorkspacePaginated(workspaceId, pageNum, limitNum);
		}

		// For private workspaces, require authentication and membership
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}
		return this.retrospectivesService.findByWorkspacePaginated(workspaceId, pageNum, limitNum);
	}

	@UseGuards(OptionalJwtAuthGuard)
	@Get(':id')
	async findOne(@Param('id') id: string, @Request() req: RequestWithUser): Promise<Retrospective> {
		const retro = await this.retrospectivesService.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// Check if retro is public or workspace is public - allow access without auth
		if (retro.isPublic) {
			return retro;
		}

		const workspace = await this.workspacesService.findById(retro.workspaceId);
		if (workspace?.isPublic) {
			return retro;
		}

		// For private workspaces/retros, require authentication and membership
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, retro.workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}
		return retro;
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Post()
	async create(
		@Body() dto: CreateRetrospectiveDto,
		@Request() req: RequestWithUser,
	): Promise<Retrospective> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const isMember = await this.workspaceMembersService.isMember(req.user.id, dto.workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}
		return this.retrospectivesService.create(dto, req.user.id);
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Patch(':id')
	async updateSettings(
		@Param('id') id: string,
		@Body()
		body: {
			title?: string;
			maxCardsPerUser?: number;
			maxVotesPerUser?: number;
			maxVotesPerCard?: number;
			isPublic?: boolean;
			allowParticipantTimers?: boolean;
			isBlindVoting?: boolean;
		},
		@Request() req: RequestWithUser,
	): Promise<Retrospective> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const retro = await this.retrospectivesService.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		if (retro.facilitatorId !== req.user.id) {
			throw new ForbiddenException('Only facilitator can update settings');
		}
		return this.retrospectivesService.updateSettings(id, body);
	}

	@UseGuards(JwtAuthGuard)
	@Post(':id/timer/start')
	async startTimer(
		@Param('id') id: string,
		@Body() body: { duration?: number },
		@Request() req: RequestWithUser,
	): Promise<Retrospective> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		// Default to 5 minutes (300 seconds) if no duration provided
		const duration = body.duration ?? 300;
		return this.retrospectivesService.startTimer(id, req.user.id, duration);
	}

	@UseGuards(JwtAuthGuard)
	@Post(':id/timer/stop')
	async stopTimer(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
	): Promise<Retrospective> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		return this.retrospectivesService.stopTimer(id, req.user.id);
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Delete(':id')
	async delete(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const retro = await this.retrospectivesService.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		if (retro.facilitatorId !== req.user.id) {
			throw new ForbiddenException('Only facilitator can delete retrospective');
		}
		const success = await this.retrospectivesService.delete(id);
		return { success };
	}

	@UseGuards(JwtAuthGuard)
	@Post(':id/complete')
	async complete(@Param('id') id: string, @Request() req: RequestWithUser): Promise<Retrospective> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const retro = await this.retrospectivesService.completeRetrospective(id, req.user.id);
		void this.eventTrackingService.trackEvent(req.user.id, 'retro.complete', {
			retroId: id,
			workspaceId: retro.workspaceId,
		});
		return retro;
	}

	@UseGuards(OptionalJwtAuthGuard)
	@Get(':id/export/markdown')
	async exportMarkdown(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
		@Res() res: Response,
	): Promise<void> {
		const retro = await this.retrospectivesService.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// Check access permissions
		if (!retro.isPublic) {
			const workspace = await this.workspacesService.findById(retro.workspaceId);
			if (!workspace?.isPublic) {
				if (!req.user) {
					throw new ForbiddenException('Authentication required');
				}
				const isMember = await this.workspaceMembersService.isMember(
					req.user.id,
					retro.workspaceId,
				);
				if (!isMember) {
					throw new ForbiddenException('Not a member of this workspace');
				}
			}
		}

		const markdown = await this.retrospectivesService.exportToMarkdown(id);

		// Sanitize filename
		const sanitizedTitle = retro.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
		const filename = `retro_${sanitizedTitle}_${new Date().toISOString().split('T')[0]}.md`;

		res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
		res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
		res.send(markdown);
	}
}
