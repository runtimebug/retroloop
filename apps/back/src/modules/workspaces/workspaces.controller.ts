import {
	Controller,
	Get,
	Post,
	Put,
	Delete,
	Body,
	Param,
	Query,
	UseGuards,
	Request,
	NotFoundException,
	ForbiddenException,
	BadRequestException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type {
	Workspace,
	CreateWorkspaceDto,
	WorkspaceMember,
	WorkspaceMemberWithUser,
} from '@retro/shared-types';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@retro/shared-types';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { WorkspacesService } from './workspaces.service';
import { WorkspaceMembersService } from './workspace-members.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { EmailVerifiedGuard } from '../../common/guards/email-verified.guard';
import { UsersService } from '../users/users.service';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';
import { EventTrackingService } from '../event-tracking';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Workspaces')
@ApiCookieAuth()
@Controller('workspaces')
export class WorkspacesController {
	constructor(
		private workspacesService: WorkspacesService,
		private workspaceMembersService: WorkspaceMembersService,
		private usersService: UsersService,
		private retrospectivesService: RetrospectivesService,
		private eventEmitter: EventEmitter2,
		private eventTrackingService: EventTrackingService,
	) {}

	@UseGuards(JwtAuthGuard)
	@Get()
	async findAll(
		@Request() req: RequestWithUser,
		@Query() paginationDto: PaginationDto,
	): Promise<PaginatedResult<Workspace & { retroCount: number }>> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const { page, limit } = paginationDto;
		const paginatedResult = await this.workspacesService.findByUserPaginated(
			req.user.id,
			page ?? 1,
			limit ?? 20,
		);

		// Fetch retrospective counts for all workspaces
		const workspacesWithCounts = await Promise.all(
			paginatedResult.data.map(async (workspace) => ({
				...workspace,
				retroCount: await this.workspacesService.getRetrospectiveCount(workspace.id),
			})),
		);

		return {
			...paginatedResult,
			data: workspacesWithCounts,
		};
	}

	@UseGuards(OptionalJwtAuthGuard)
	@Get(':id')
	async findOne(@Param('id') id: string, @Request() req: RequestWithUser): Promise<Workspace> {
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}

		// Public workspaces can be viewed by anyone
		if (workspace.isPublic) {
			return workspace;
		}

		// For private workspaces, require authentication and membership
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, id);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}
		return workspace;
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Post()
	async create(
		@Body() dto: CreateWorkspaceDto,
		@Request() req: RequestWithUser,
	): Promise<Workspace> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.create(dto, req.user.id);
		void this.eventTrackingService.trackEvent(req.user.id, 'workspace.create', {
			workspaceId: workspace.id,
		});
		return workspace;
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Put(':id')
	async update(
		@Param('id') id: string,
		@Body() dto: Partial<CreateWorkspaceDto>,
		@Request() req: RequestWithUser,
	): Promise<Workspace> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can update workspace');
		}
		return this.workspacesService.update(id, dto);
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
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can delete workspace');
		}
		const success = await this.workspacesService.delete(id);
		return { success };
	}

	@UseGuards(OptionalJwtAuthGuard)
	@Get(':id/members')
	async getMembers(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
		@Query() paginationDto: PaginationDto,
	): Promise<PaginatedResult<WorkspaceMemberWithUser>> {
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}

		const { page, limit } = paginationDto;

		// Public workspaces allow viewing members without auth
		if (workspace.isPublic) {
			return this.workspaceMembersService.findByWorkspaceWithUsersPaginated(
				id,
				page ?? 1,
				limit ?? 20,
			);
		}

		// For private workspaces, require authentication and membership
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		const isMember = await this.workspaceMembersService.isMember(req.user.id, id);
		if (!isMember) {
			throw new ForbiddenException('Not a member of this workspace');
		}
		return this.workspaceMembersService.findByWorkspaceWithUsersPaginated(
			id,
			page ?? 1,
			limit ?? 20,
		);
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Post(':id/members')
	async addMember(
		@Param('id') id: string,
		@Body() body: { userId: string; role?: UserRole },
		@Request() req: RequestWithUser,
	): Promise<WorkspaceMember> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can add members');
		}
		return this.workspaceMembersService.addMember(
			body.userId,
			id,
			body.role || UserRole.PARTICIPANT,
		);
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Delete(':id/members/:userId')
	async removeMember(
		@Param('id') id: string,
		@Param('userId') userId: string,
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		// Only owner can remove members, or members can remove themselves
		if (workspace.ownerId !== req.user.id && req.user.id !== userId) {
			throw new ForbiddenException('Only owner can remove members');
		}
		// Prevent owner from removing themselves
		if (userId === workspace.ownerId) {
			throw new ForbiddenException('Cannot remove workspace owner');
		}
		const success = await this.workspaceMembersService.removeMember(userId, id);
		return { success };
	}

	@UseGuards(JwtAuthGuard)
	@Post(':id/members/by-email')
	async addMemberByEmail(
		@Param('id') id: string,
		@Body() body: { email: string; role?: UserRole },
		@Request() req: RequestWithUser,
	): Promise<WorkspaceMemberWithUser> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can add members');
		}

		const user = await this.usersService.findByEmail(body.email);
		if (!user) {
			throw new NotFoundException('User not found with this email');
		}

		// Check if user is already a member
		const existingMembership = await this.workspaceMembersService.findMembership(user.id, id);
		if (existingMembership) {
			throw new BadRequestException('User is already a member of this workspace');
		}

		const member = await this.workspaceMembersService.addMember(
			user.id,
			id,
			body.role || UserRole.PARTICIPANT,
		);

		return {
			...member,
			user: {
				id: user.id,
				name: user.name,
				email: user.email,
			},
		};
	}

	@UseGuards(JwtAuthGuard)
	@Post(':id/visibility')
	async updateVisibility(
		@Param('id') id: string,
		@Body() body: { isPublic: boolean },
		@Request() req: RequestWithUser,
	): Promise<Workspace> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can update workspace visibility');
		}
		const updatedWorkspace = await this.workspacesService.updateVisibility(id, body.isPublic);
		// Cascade visibility to all retrospectives in the workspace
		await this.retrospectivesService.updateVisibilityByWorkspace(id, body.isPublic);
		// Emit event for WebSocket gateway to notify connected clients
		this.eventEmitter.emit('workspace.visibility.changed', {
			workspaceId: id,
			isPublic: body.isPublic,
		});
		return updatedWorkspace;
	}

	@UseGuards(JwtAuthGuard, EmailVerifiedGuard)
	@Post(':id/invite-token')
	async generateInviteToken(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
	): Promise<Workspace> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can generate invite link');
		}
		void this.eventTrackingService.trackEvent(req.user.id, 'invite.sent', {
			workspaceId: id,
		});
		return this.workspacesService.generateInviteToken(id);
	}

	@UseGuards(JwtAuthGuard)
	@Delete(':id/invite-token')
	async revokeInviteToken(
		@Param('id') id: string,
		@Request() req: RequestWithUser,
	): Promise<Workspace> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		const workspace = await this.workspacesService.findById(id);
		if (!workspace) {
			throw new NotFoundException('Workspace not found');
		}
		if (workspace.ownerId !== req.user.id) {
			throw new ForbiddenException('Only owner can revoke invite link');
		}
		return this.workspacesService.revokeInviteToken(id);
	}

	@Post('validate-invite')
	async validateInviteToken(@Body() body: { token: string }): Promise<Workspace> {
		if (!body.token) {
			throw new BadRequestException('Token is required');
		}
		const workspace = await this.workspacesService.findByInviteToken(body.token);
		if (!workspace) {
			throw new NotFoundException('Invalid invite token');
		}
		return workspace;
	}

	@UseGuards(JwtAuthGuard)
	@Post('join')
	async joinByInviteToken(
		@Body() body: { token: string },
		@Request() req: RequestWithUser,
	): Promise<WorkspaceMemberWithUser> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		if (!body.token) {
			throw new BadRequestException('Token is required');
		}
		const workspace = await this.workspacesService.findByInviteToken(body.token);
		if (!workspace) {
			throw new NotFoundException('Invalid invite token');
		}

		// Check if user is already a member
		const existingMembership = await this.workspaceMembersService.findMembership(
			req.user.id,
			workspace.id,
		);
		if (existingMembership) {
			throw new BadRequestException('You are already a member of this workspace');
		}

		const member = await this.workspaceMembersService.addMember(
			req.user.id,
			workspace.id,
			UserRole.PARTICIPANT,
		);

		void this.eventTrackingService.trackEvent(req.user.id, 'workspace.join', {
			workspaceId: workspace.id,
			method: 'invite',
		});
		void this.eventTrackingService.trackEvent(req.user.id, 'invite.accepted', {
			workspaceId: workspace.id,
		});

		return {
			...member,
			user: {
				id: req.user.id,
				name: req.user.email.split('@')[0], // Fallback name from email
				email: req.user.email,
			},
		};
	}
}
