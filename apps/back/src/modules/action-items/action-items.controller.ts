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
	ForbiddenException,
	BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import type { ActionItem } from '@retro/shared-types';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { ActionItemsService } from './action-items.service';
import { WorkspaceMembersService } from '../workspaces/workspace-members.service';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { EventTrackingService } from '../event-tracking';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Action Items')
@ApiCookieAuth()
@Controller('action-items')
export class ActionItemsController {
	constructor(
		private actionItemsService: ActionItemsService,
		private workspaceMembersService: WorkspaceMembersService,
		private retrospectivesService: RetrospectivesService,
		private workspacesService: WorkspacesService,
		private eventTrackingService: EventTrackingService,
	) {}

	@UseGuards(OptionalJwtAuthGuard)
	@Get()
	async find(
		@Query('retrospectiveId') retrospectiveId?: string,
		@Query('workspaceId') workspaceId?: string,
		@Query('status') status?: string,
		@Query('page') page?: string,
		@Query('limit') limit?: string,
		@Request() req?: RequestWithUser,
	): Promise<ActionItem[] | PaginatedResult<ActionItem>> {
		if (retrospectiveId) {
			// Check access for public retros
			const retro = await this.retrospectivesService.findById(retrospectiveId);
			if (retro?.isPublic) {
				return this.actionItemsService.findByRetrospective(retrospectiveId);
			}
			const workspace = retro ? await this.workspacesService.findById(retro.workspaceId) : null;
			if (workspace?.isPublic) {
				return this.actionItemsService.findByRetrospective(retrospectiveId);
			}
			// Private — require auth + membership
			if (!req?.user) {
				throw new ForbiddenException('Authentication required');
			}
			return this.actionItemsService.findByRetrospective(retrospectiveId);
		}

		if (workspaceId) {
			if (!req?.user) {
				throw new ForbiddenException('Authentication required');
			}
			const isMember = await this.workspaceMembersService.isMember(req.user.id, workspaceId);
			if (!isMember) {
				throw new ForbiddenException('Not a member of this workspace');
			}
			const pageNum = page ? parseInt(page, 10) : 1;
			const limitNum = limit ? parseInt(limit, 10) : 20;
			return this.actionItemsService.findByWorkspacePaginated(
				workspaceId,
				pageNum,
				limitNum,
				status,
			);
		}

		throw new BadRequestException('Either retrospectiveId or workspaceId is required');
	}

	@UseGuards(JwtAuthGuard)
	@Post()
	async create(
		@Body()
		body: {
			content: string;
			retrospectiveId: string;
			workspaceId: string;
			cardId?: string;
			assigneeId?: string;
			dueDate?: string;
		},
		@Request() req: RequestWithUser,
	): Promise<ActionItem> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, body.workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}

		const actionItem = await this.actionItemsService.create({
			content: body.content,
			retrospectiveId: body.retrospectiveId,
			workspaceId: body.workspaceId,
			cardId: body.cardId,
			assigneeId: body.assigneeId,
			dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
		});
		void this.eventTrackingService.trackEvent(req.user.id, 'action_item.create', {
			actionItemId: actionItem.id,
			retroId: body.retrospectiveId,
		});
		return actionItem;
	}

	@UseGuards(JwtAuthGuard)
	@Patch(':id')
	async update(
		@Param('id') id: string,
		@Body()
		body: {
			content?: string;
			assigneeId?: string | null;
			status?: string;
			dueDate?: string | null;
		},
		@Request() req: RequestWithUser,
	): Promise<ActionItem> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		// Verify workspace membership before allowing modification
		const existing = await this.actionItemsService.findById(id);
		if (!existing) {
			throw new ForbiddenException('Action item not found');
		}
		const isMember = await this.workspaceMembersService.isMember(req.user.id, existing.workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}

		const actionItem = await this.actionItemsService.update(id, {
			content: body.content,
			assigneeId: body.assigneeId,
			status: body.status,
			dueDate: body.dueDate === null ? null : body.dueDate ? new Date(body.dueDate) : undefined,
		});
		if (body.status === 'done') {
			void this.eventTrackingService.trackEvent(req.user.id, 'action_item.complete', {
				actionItemId: id,
				retroId: actionItem.retrospectiveId,
			});
		}
		return actionItem;
	}

	@UseGuards(JwtAuthGuard)
	@Delete(':id')
	async delete(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		// Verify workspace membership before allowing deletion
		const existing = await this.actionItemsService.findById(id);
		if (!existing) {
			throw new ForbiddenException('Action item not found');
		}
		const isMember = await this.workspaceMembersService.isMember(req.user.id, existing.workspaceId);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}

		const success = await this.actionItemsService.delete(id);
		return { success };
	}
}
