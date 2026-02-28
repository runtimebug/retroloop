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
} from '@nestjs/common';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import type { Card, CreateCardDto, UpdateCardDto } from '@retro/shared-types';
import { CardsService } from './cards.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';
import { WorkspaceMembersService } from '../workspaces/workspace-members.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import type { PaginatedResult } from '../../common/dto/pagination.dto';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Cards')
@ApiCookieAuth()
@Controller('cards')
export class CardsController {
	constructor(
		private cardsService: CardsService,
		private retrospectivesService: RetrospectivesService,
		private workspaceMembersService: WorkspaceMembersService,
		private workspacesService: WorkspacesService,
	) {}

	@UseGuards(OptionalJwtAuthGuard)
	@Get()
	async findByRetro(
		@Query('retroId') retroId: string,
		@Request() req: RequestWithUser,
		@Query('page') page?: string,
		@Query('limit') limit?: string,
	): Promise<PaginatedResult<Card>> {
		// Verify access to the retrospective
		const retro = await this.retrospectivesService.findById(retroId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// Check if retro is public or workspace is public - allow access without auth
		if (!retro.isPublic) {
			const workspace = await this.workspacesService.findById(retro.workspaceId);
			if (!workspace?.isPublic) {
				// For private workspaces/retros, require authentication and membership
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

		// Always use pagination to prevent unbounded queries (memory exhaustion risk)
		const pageNum = page ? parseInt(page, 10) : 1;
		const limitNum = Math.min(limit ? parseInt(limit, 10) : 50, 100);
		return this.cardsService.findByRetrospectivePaginated(retroId, pageNum, limitNum);
	}

	@UseGuards(OptionalJwtAuthGuard)
	@Get(':id')
	async findOne(@Param('id') id: string, @Request() req: RequestWithUser): Promise<Card> {
		const card = await this.cardsService.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}

		// Verify access to the card's retrospective
		const retro = await this.retrospectivesService.findById(card.retrospectiveId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// Check if retro is public or workspace is public - allow access without auth
		if (!retro.isPublic) {
			const workspace = await this.workspacesService.findById(retro.workspaceId);
			if (!workspace?.isPublic) {
				// For private workspaces/retros, require authentication and membership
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

		return card;
	}

	@UseGuards(JwtAuthGuard)
	@Post()
	async create(@Body() dto: CreateCardDto, @Request() req: RequestWithUser): Promise<Card> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		// Verify the user has access to the retrospective before creating a card
		const retro = await this.retrospectivesService.findById(dto.retrospectiveId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// For private workspaces/retros, require workspace membership
		if (!retro.isPublic) {
			const workspace = await this.workspacesService.findById(retro.workspaceId);
			if (!workspace?.isPublic) {
				const isMember = await this.workspaceMembersService.isMember(
					req.user.id,
					retro.workspaceId,
				);
				if (!isMember) {
					throw new ForbiddenException('Not a member of this workspace');
				}
			}
		}

		return this.cardsService.create(dto, req.user.id);
	}

	@UseGuards(JwtAuthGuard)
	@Put(':id')
	async update(
		@Param('id') id: string,
		@Body() dto: UpdateCardDto,
		@Request() req: RequestWithUser,
	): Promise<Card> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		return this.cardsService.update(id, dto, req.user.id);
	}

	@UseGuards(JwtAuthGuard)
	@Put(':id/move')
	async move(
		@Param('id') id: string,
		@Body() body: { columnId: string; order: number },
		@Request() req: RequestWithUser,
	): Promise<Card> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}

		// Fetch the card to get retrospective information
		const card = await this.cardsService.findById(id);
		if (!card) {
			throw new NotFoundException('Card not found');
		}

		// Fetch the retrospective to check facilitator and workspace
		const retro = await this.retrospectivesService.findById(card.retrospectiveId);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}

		// Authorization logic:
		// 1. Facilitator and card author are always allowed
		const isFacilitator = retro.facilitatorId === req.user.id;
		const isAuthor = card.authorId === req.user.id;

		if (isFacilitator || isAuthor) {
			return this.cardsService.move(id, body.columnId, body.order);
		}

		// 2. For public retros, any authenticated user can move cards
		if (retro.isPublic) {
			return this.cardsService.move(id, body.columnId, body.order);
		}

		// 3. For public workspaces, any authenticated user can move cards
		const workspace = await this.workspacesService.findById(retro.workspaceId);
		if (workspace?.isPublic) {
			return this.cardsService.move(id, body.columnId, body.order);
		}

		// 4. For private workspaces/retros, require workspace membership
		const isMember = await this.workspaceMembersService.isMember(req.user.id, retro.workspaceId);
		if (isMember) {
			return this.cardsService.move(id, body.columnId, body.order);
		}

		throw new ForbiddenException('Not authorized to move cards in this retrospective');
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
		const success = await this.cardsService.delete(id, req.user.id);
		return { success };
	}
}
