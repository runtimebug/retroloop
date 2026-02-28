import { Injectable, NotFoundException, ForbiddenException, Inject } from '@nestjs/common';
import type { Retrospective, CreateRetrospectiveDto, Card, BoardColumn } from '@retro/shared-types';
import { RetrospectivesRepository } from '../../repositories/retrospectives.repository';
import { BoardsService } from '../boards/boards.service';
import { CardsService } from '../cards/cards.service';
import { VotesRepository } from '../../repositories/votes.repository';
import type { PaginatedResult } from '../../common/dto/pagination.dto';
import { createPaginatedResult } from '../../common/dto/pagination.dto';
import { EventTrackingService } from '../event-tracking';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import { retrospectives, boards } from '../../database/schema';
import type { RetrospectiveEntity } from '../../database/schema';

@Injectable()
export class RetrospectivesService {
	constructor(
		private retrospectivesRepository: RetrospectivesRepository,
		private boardsService: BoardsService,
		private cardsService: CardsService,
		private votesRepository: VotesRepository,
		private eventTrackingService: EventTrackingService,
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
	) {}

	async findById(id: string): Promise<Retrospective | null> {
		return this.retrospectivesRepository.findById(id);
	}

	async findByWorkspace(workspaceId: string): Promise<Retrospective[]> {
		return this.retrospectivesRepository.findByWorkspace(workspaceId);
	}

	/**
	 * Lightweight query that returns only retrospective IDs for a workspace.
	 * Used for WebSocket broadcasting to avoid loading full retrospective objects.
	 */
	async findIdsByWorkspace(workspaceId: string): Promise<string[]> {
		return this.retrospectivesRepository.findIdsByWorkspace(workspaceId);
	}

	async findByWorkspacePaginated(
		workspaceId: string,
		page: number,
		limit: number,
	): Promise<PaginatedResult<Retrospective>> {
		const offset = (page - 1) * limit;
		const { data, total } = await this.retrospectivesRepository.findByWorkspacePaginated(
			workspaceId,
			offset,
			limit,
		);
		return createPaginatedResult(data, total, page, limit);
	}

	async create(dto: CreateRetrospectiveDto, facilitatorId: string): Promise<Retrospective> {
		const retro = await this.db.transaction(async (tx) => {
			const [retroRow] = await tx
				.insert(retrospectives)
				.values({
					title: dto.title,
					description: dto.description,
					workspaceId: dto.workspaceId,
					facilitatorId,
					maxCardsPerUser: dto.maxCardsPerUser ?? 0,
					maxVotesPerUser: dto.maxVotesPerUser ?? 5,
					maxVotesPerCard: dto.maxVotesPerCard ?? 1,
					timerDuration: dto.timerDuration ?? 300,
					timerEndAt: undefined,
					isBlindVoting: dto.isBlindVoting ?? false,
					isCompleted: false,
				})
				.returning();

			const columns = this.buildBoardColumns(retroRow.id, dto.templateId);

			await tx.insert(boards).values({
				retrospectiveId: retroRow.id,
				columns,
			});

			return this.mapToRetrospective(retroRow);
		});

		void this.eventTrackingService.trackEvent(facilitatorId, 'retro.create', {
			retroId: retro.id,
			workspaceId: dto.workspaceId,
		});

		return retro;
	}

	async updateSettings(
		id: string,
		settings: {
			title?: string;
			maxCardsPerUser?: number;
			maxVotesPerUser?: number;
			maxVotesPerCard?: number;
			isPublic?: boolean;
			allowParticipantTimers?: boolean;
			isBlindVoting?: boolean;
		},
	): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		const updated = await this.retrospectivesRepository.update(id, settings);
		return updated!;
	}

	async startTimer(id: string, userId: string, duration: number): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		// Allow facilitator or participants if allowParticipantTimers is enabled
		const canControl = retro.facilitatorId === userId || retro.allowParticipantTimers;
		if (!canControl) {
			throw new ForbiddenException('Not allowed to start timer');
		}
		const endAt = new Date(Date.now() + duration * 1000);
		const updated = await this.retrospectivesRepository.update(id, {
			timerEndAt: endAt,
			timerPausedRemaining: null,
		});
		return updated!;
	}

	async pauseTimer(id: string, userId: string): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		const canControl = retro.facilitatorId === userId || retro.allowParticipantTimers;
		if (!canControl) {
			throw new ForbiddenException('Not allowed to pause timer');
		}
		if (!retro.timerEndAt) {
			throw new ForbiddenException('Timer is not running');
		}
		const remaining = Math.max(
			0,
			Math.ceil((new Date(retro.timerEndAt).getTime() - Date.now()) / 1000),
		);
		const updated = await this.retrospectivesRepository.update(id, {
			timerEndAt: null,
			timerPausedRemaining: remaining,
		});
		return updated!;
	}

	async resumeTimer(id: string, userId: string): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		const canControl = retro.facilitatorId === userId || retro.allowParticipantTimers;
		if (!canControl) {
			throw new ForbiddenException('Not allowed to resume timer');
		}
		if (!retro.timerPausedRemaining) {
			throw new ForbiddenException('Timer is not paused');
		}
		const endAt = new Date(Date.now() + retro.timerPausedRemaining * 1000);
		const updated = await this.retrospectivesRepository.update(id, {
			timerEndAt: endAt,
			timerPausedRemaining: null,
		});
		return updated!;
	}

	async stopTimer(id: string, userId: string): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		// Allow facilitator or participants if allowParticipantTimers is enabled
		const canControl = retro.facilitatorId === userId || retro.allowParticipantTimers;
		if (!canControl) {
			throw new ForbiddenException('Not allowed to stop timer');
		}
		const updated = await this.retrospectivesRepository.update(id, {
			timerEndAt: null,
			timerPausedRemaining: null,
		});
		return updated!;
	}

	async delete(id: string): Promise<boolean> {
		return this.retrospectivesRepository.delete(id);
	}

	async updateVisibility(id: string, isPublic: boolean): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		const updated = await this.retrospectivesRepository.update(id, { isPublic });
		return updated!;
	}

	async updateVisibilityByWorkspace(workspaceId: string, isPublic: boolean): Promise<void> {
		await this.retrospectivesRepository.updateVisibilityByWorkspace(workspaceId, isPublic);
	}

	async completeRetrospective(id: string, userId: string): Promise<Retrospective> {
		const retro = await this.findById(id);
		if (!retro) {
			throw new NotFoundException('Retrospective not found');
		}
		if (retro.facilitatorId !== userId) {
			throw new ForbiddenException('Only facilitator can complete retrospective');
		}
		const updated = await this.retrospectivesRepository.update(id, {
			isCompleted: true,
		});
		return updated!;
	}

	async exportToMarkdown(retrospectiveId: string): Promise<string> {
		const [retro, board, cards, voteSummary] = await Promise.all([
			this.findById(retrospectiveId),
			this.boardsService.findByRetrospective(retrospectiveId),
			this.cardsService.findByRetrospective(retrospectiveId),
			this.votesRepository.getVoteSummary(retrospectiveId),
		]);

		if (!retro || !board) {
			throw new NotFoundException('Retrospective or board not found');
		}

		// Create vote lookup map
		const voteMap = new Map(voteSummary.map((v) => [v.cardId, v.count]));

		// Filter only published cards
		const publishedCards = cards.filter((c) => c.published);

		// Build markdown content
		const lines: string[] = [];

		// Header
		lines.push(`# ${retro.title}`);
		lines.push('');

		if (retro.description) {
			lines.push(retro.description);
			lines.push('');
		}

		// Metadata
		lines.push(`**Date:** ${new Date(retro.createdAt).toLocaleDateString()}`);
		lines.push(`**Status:** ${retro.isCompleted ? 'Completed' : 'In Progress'}`);
		lines.push('');

		// Summary
		const totalCards = publishedCards.length;
		const totalVotes = voteSummary.reduce((sum, v) => sum + v.count, 0);
		lines.push('## Summary');
		lines.push('');
		lines.push(`- **Total Cards:** ${totalCards}`);
		lines.push(`- **Total Votes:** ${totalVotes}`);
		lines.push('');

		// Cards by column
		for (const column of board.columns) {
			const columnCards = publishedCards
				.filter((c) => c.columnId === column.id)
				.sort((a, b) => (voteMap.get(b.id) ?? 0) - (voteMap.get(a.id) ?? 0));

			if (columnCards.length === 0) continue;

			lines.push(`## ${column.title}`);
			lines.push('');

			// Group cards by groupId
			const groups = new Map<string | undefined, Card[]>();
			for (const card of columnCards) {
				const groupId = card.groupId ?? undefined;
				if (!groups.has(groupId)) {
					groups.set(groupId, []);
				}
				groups.get(groupId)!.push(card);
			}

			// Render cards (ungrouped first, then groups)
			const ungrouped = groups.get(undefined) ?? [];
			const grouped = Array.from(groups.entries()).filter(([id]) => id !== undefined);

			// Render ungrouped cards
			for (const card of ungrouped) {
				const votes = voteMap.get(card.id) ?? 0;
				const safeContent = this.sanitizeMarkdownContent(card.content);
				lines.push(
					`- ${safeContent} ${votes > 0 ? `(${votes} vote${votes !== 1 ? 's' : ''})` : ''}`,
				);
			}

			// Render groups
			for (const [, groupCards] of grouped) {
				if (groupCards.length === 0) continue;

				lines.push('');
				const groupVotes = groupCards.reduce((sum, c) => sum + (voteMap.get(c.id) ?? 0), 0);
				lines.push(
					`**Group** ${groupVotes > 0 ? `(${groupVotes} vote${groupVotes !== 1 ? 's' : ''})` : ''}`,
				);

				for (const card of groupCards) {
					const votes = voteMap.get(card.id) ?? 0;
					const safeContent = this.sanitizeMarkdownContent(card.content);
					lines.push(
						`  - ${safeContent} ${votes > 0 ? `(${votes} vote${votes !== 1 ? 's' : ''})` : ''}`,
					);
				}
			}

			lines.push('');
		}

		// Footer
		lines.push('---');
		lines.push('');
		lines.push(`*Exported from RetroLoop on ${new Date().toLocaleString()}*`);

		return lines.join('\n');
	}

	/**
	 * Strip dangerous URI schemes from markdown link targets to prevent
	 * javascript:, data:, and vbscript: injection when the export is rendered
	 * by a markdown viewer.  Only the link-target portion is affected; normal
	 * https:// and relative links are left unchanged.
	 */
	private sanitizeMarkdownContent(content: string): string {
		return content.replace(/\]\(\s*(javascript|data|vbscript):/gi, '](');
	}

	private mapToRetrospective(entity: RetrospectiveEntity): Retrospective {
		return {
			id: entity.id,
			title: entity.title,
			description: entity.description ?? undefined,
			workspaceId: entity.workspaceId,
			facilitatorId: entity.facilitatorId,
			maxCardsPerUser: entity.maxCardsPerUser,
			maxVotesPerUser: entity.maxVotesPerUser,
			maxVotesPerCard: entity.maxVotesPerCard,
			timerDuration: entity.timerDuration,
			timerEndAt: entity.timerEndAt ?? undefined,
			isPublic: entity.isPublic,
			allowParticipantTimers: entity.allowParticipantTimers,
			enableReactions: entity.enableReactions,
			isBlindVoting: entity.isBlindVoting,
			enableSearchFilter: entity.enableSearchFilter,
			isCompleted: entity.isCompleted,
			isDemo: entity.isDemo,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}

	private buildBoardColumns(retrospectiveId: string, templateId?: string): BoardColumn[] {
		const DEFAULT_COLUMNS: Omit<BoardColumn, 'id'>[] = [
			{ title: 'What went well', color: '#22c55e', icon: 'smile', order: 0 },
			{ title: 'What to improve', color: '#f97316', icon: 'alert-circle', order: 1 },
			{ title: 'Action Items', color: '#3b82f6', icon: 'lightbulb', order: 2 },
		];

		const TEMPLATE_COLUMNS: Record<string, Omit<BoardColumn, 'id'>[]> = {
			'mad-sad-glad': [
				{ title: 'Mad', color: '#ef4444', icon: 'alert-circle', order: 0 },
				{ title: 'Sad', color: '#3b82f6', icon: 'alert-circle', order: 1 },
				{ title: 'Glad', color: '#22c55e', icon: 'smile', order: 2 },
			],
			'4ls': [
				{ title: 'Liked', color: '#22c55e', icon: 'heart', order: 0 },
				{ title: 'Learned', color: '#3b82f6', icon: 'lightbulb', order: 1 },
				{ title: 'Lacked', color: '#f97316', icon: 'alert-circle', order: 2 },
				{ title: 'Longed for', color: '#a855f7', icon: 'star', order: 3 },
			],
			'start-stop-continue': [
				{ title: 'Start', color: '#22c55e', icon: 'zap', order: 0 },
				{ title: 'Stop', color: '#ef4444', icon: 'alert-circle', order: 1 },
				{ title: 'Continue', color: '#3b82f6', icon: 'flag', order: 2 },
			],
			sailboat: [
				{ title: 'Wind', color: '#22c55e', icon: 'wind', order: 0 },
				{ title: 'Anchor', color: '#f97316', icon: 'anchor', order: 1 },
				{ title: 'Rocks', color: '#ef4444', icon: 'alert-circle', order: 2 },
				{ title: 'Island', color: '#3b82f6', icon: 'target', order: 3 },
			],
			'wheel-of-fortune': [
				{ title: 'Delivery', color: '#3b82f6', icon: 'zap', order: 0 },
				{ title: 'Communication', color: '#22c55e', icon: 'heart', order: 1 },
				{ title: 'Tools', color: '#a855f7', icon: 'lightbulb', order: 2 },
				{ title: 'Morale', color: '#eab308', icon: 'star', order: 3 },
			],
			custom: [
				{ title: 'Column 1', color: '#3b82f6', icon: 'lightbulb', order: 0 },
				{ title: 'Column 2', color: '#22c55e', icon: 'lightbulb', order: 1 },
				{ title: 'Column 3', color: '#eab308', icon: 'lightbulb', order: 2 },
			],
		};

		const templateColumns = templateId && TEMPLATE_COLUMNS[templateId];
		const columnsToUse = templateColumns || DEFAULT_COLUMNS;

		return columnsToUse.map((col, index) => ({
			...col,
			id: `col-${retrospectiveId}-${index}`,
		}));
	}
}
