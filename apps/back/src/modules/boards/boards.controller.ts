import {
	Controller,
	Get,
	Post,
	Patch,
	Delete,
	Param,
	Body,
	UseGuards,
	NotFoundException,
	ForbiddenException,
	Request,
} from '@nestjs/common';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import type { Board } from '@retro/shared-types';
import { BoardsService } from './boards.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RetrospectivesRepository } from '../../repositories/retrospectives.repository';
import { WorkspacesRepository } from '../../repositories/workspaces.repository';
import { WorkspaceMembersRepository } from '../../repositories/workspace-members.repository';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Boards')
@ApiCookieAuth()
@Controller('boards')
export class BoardsController {
	constructor(
		private boardsService: BoardsService,
		private retrospectivesRepository: RetrospectivesRepository,
		private workspacesRepository: WorkspacesRepository,
		private workspaceMembersRepository: WorkspaceMembersRepository,
	) {}

	@UseGuards(OptionalJwtAuthGuard)
	@Get(':id')
	async findOne(@Param('id') id: string, @Request() req: RequestWithUser): Promise<Board> {
		const board = await this.boardsService.findById(id);
		if (!board) {
			throw new NotFoundException('Board not found');
		}
		await this.checkReadAccess(board.retrospectiveId, req.user?.id);
		return board;
	}

	@UseGuards(OptionalJwtAuthGuard)
	@Get('retro/:retroId')
	async findByRetro(
		@Param('retroId') retroId: string,
		@Request() req: RequestWithUser,
	): Promise<Board> {
		await this.checkReadAccess(retroId, req.user?.id);
		const board = await this.boardsService.findByRetrospective(retroId);
		if (!board) {
			throw new NotFoundException('Board not found for this retrospective');
		}
		return board;
	}

	@UseGuards(JwtAuthGuard)
	@Patch('retro/:retroId/columns/:columnId')
	async updateColumn(
		@Param('retroId') retroId: string,
		@Param('columnId') columnId: string,
		@Body('title') title: string,
		@Body('description') description: string | undefined,
		@Request() req: RequestWithUser,
	): Promise<Board> {
		await this.checkModifyAccess(retroId, req.user?.id);
		return this.boardsService.updateColumn(retroId, columnId, title, description);
	}

	@UseGuards(JwtAuthGuard)
	@Delete('retro/:retroId/columns/:columnId')
	async deleteColumn(
		@Param('retroId') retroId: string,
		@Param('columnId') columnId: string,
		@Request() req: RequestWithUser,
	): Promise<Board> {
		await this.checkModifyAccess(retroId, req.user?.id);
		return this.boardsService.deleteColumn(retroId, columnId);
	}

	@UseGuards(JwtAuthGuard)
	@Post('retro/:retroId/columns')
	async addColumn(
		@Param('retroId') retroId: string,
		@Body('title') title: string,
		@Request() req: RequestWithUser,
	): Promise<Board> {
		await this.checkModifyAccess(retroId, req.user?.id);
		return this.boardsService.addColumn(retroId, title);
	}

	private async checkReadAccess(retroId: string, userId?: string): Promise<void> {
		const retro = await this.retrospectivesRepository.findById(retroId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// Public retros are readable by anyone
		if (retro.isPublic) {
			return;
		}

		const workspace = await this.workspacesRepository.findById(retro.workspaceId);
		if (workspace?.isPublic) {
			return;
		}

		// Private — require membership
		if (!userId) {
			throw new ForbiddenException('Authentication required');
		}

		const membership = await this.workspaceMembersRepository.findMembership(
			userId,
			retro.workspaceId,
		);
		if (!membership) {
			throw new ForbiddenException('Not a member of this workspace');
		}
	}

	private async checkModifyAccess(retroId: string, userId?: string): Promise<void> {
		const retro = await this.retrospectivesRepository.findById(retroId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		const workspace = await this.workspacesRepository.findById(retro.workspaceId);

		// Public workspaces/retros allow modifications from anyone with a valid session
		if (workspace?.isPublic || retro.isPublic) {
			if (!userId) {
				throw new ForbiddenException('Authentication required');
			}
			return;
		}

		// Private workspaces require membership
		if (!userId) {
			throw new ForbiddenException('Authentication required');
		}

		const membership = await this.workspaceMembersRepository.findMembership(
			userId,
			retro.workspaceId,
		);
		if (!membership) {
			throw new ForbiddenException('Not a member of this workspace');
		}
	}
}
