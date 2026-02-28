import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { eq, and, lt } from 'drizzle-orm';
import { AuthService } from '../auth/auth.service';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database';
import {
	users,
	workspaces,
	workspaceMembers,
	retrospectives,
	boards,
	cards,
	votes,
	actionItems,
} from '../../database/schema';

const DEMO_INFRA_EMAIL = 'system-demo@retro.internal';
const DEMO_WORKSPACE_NAME = '__retro_demo__';
const DEMO_CLEANUP_HOURS = 24;

@Injectable()
export class DemoService implements OnModuleInit {
	private readonly logger = new Logger(DemoService.name);
	private infraUserId: string | null = null;
	private demoWorkspaceId: string | null = null;
	private infrastructureReady = false;

	constructor(
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
		private authService: AuthService,
	) {}

	async onModuleInit() {
		try {
			await this.ensureDemoInfrastructure();
		} catch {
			this.logger.warn('Demo infrastructure setup deferred — will retry on first request');
		}
	}

	private async ensureReady() {
		if (!this.infrastructureReady) {
			await this.ensureDemoInfrastructure();
		}
	}

	private async ensureDemoInfrastructure() {
		// Find or create infrastructure user (workspace owner, not the demo facilitator)
		const [existingUser] = await this.db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.email, DEMO_INFRA_EMAIL))
			.limit(1);

		if (existingUser) {
			this.infraUserId = existingUser.id;
		} else {
			const [newUser] = await this.db
				.insert(users)
				.values({
					email: DEMO_INFRA_EMAIL,
					name: 'Demo System',
					isAnonymous: true,
				})
				.returning({ id: users.id });
			this.infraUserId = newUser.id;
			this.logger.log('Created demo infrastructure user');
		}

		// Find or create demo workspace
		const [existingWorkspace] = await this.db
			.select({ id: workspaces.id })
			.from(workspaces)
			.where(eq(workspaces.name, DEMO_WORKSPACE_NAME))
			.limit(1);

		if (existingWorkspace) {
			this.demoWorkspaceId = existingWorkspace.id;
		} else {
			const [newWorkspace] = await this.db
				.insert(workspaces)
				.values({
					name: DEMO_WORKSPACE_NAME,
					ownerId: this.infraUserId,
				})
				.returning({ id: workspaces.id });
			this.demoWorkspaceId = newWorkspace.id;

			await this.db.insert(workspaceMembers).values({
				userId: this.infraUserId,
				workspaceId: this.demoWorkspaceId,
				role: 'owner',
			});

			this.logger.log('Created demo workspace');
		}

		this.infrastructureReady = true;
	}

	async createDemoRetro(): Promise<{ id: string; accessToken: string }> {
		await this.ensureReady();

		const workspaceId = this.demoWorkspaceId!;

		// Create a fresh anonymous user as the demo facilitator
		const authResult = await this.authService.createAnonymousUser('Demo guy');
		const facilitatorId = authResult.user.id;

		const retroId = await this.db.transaction(async (tx) => {
			// 1. Create retrospective
			const [retro] = await tx
				.insert(retrospectives)
				.values({
					title: 'Sprint 24 Retrospective',
					description:
						'A look back at what worked, what needs improvement, and what we should stop doing.',
					workspaceId,
					facilitatorId,
					maxVotesPerUser: 10,
					maxVotesPerCard: 3,
					timerDuration: 300,
					isPublic: true,
					enableReactions: false,
					enableSearchFilter: false,
					isDemo: true,
				})
				.returning({ id: retrospectives.id });

			const retroId = retro.id;

			// 2. Create board with 3 columns
			const col0Id = `col-${retroId}-0`;
			const col1Id = `col-${retroId}-1`;
			const col2Id = `col-${retroId}-2`;

			await tx.insert(boards).values({
				retrospectiveId: retroId,
				columns: [
					{ id: col0Id, title: 'What went well', color: '#22c55e', icon: 'smile', order: 0 },
					{
						id: col1Id,
						title: 'What to improve',
						color: '#f97316',
						icon: 'alert-circle',
						order: 1,
					},
					{
						id: col2Id,
						title: 'What to stop',
						color: '#ef4444',
						icon: 'alert-circle',
						order: 2,
					},
				],
			});

			// 3. Create cards
			// Use a shared groupId for cards 0 and 5 (collaboration theme)
			const groupId = crypto.randomUUID();

			const cardData = [
				// "What went well" — 6 cards
				{
					content: 'Pair programming sessions helped onboard new team members quickly',
					columnId: col0Id,
					order: 0,
					groupId,
				},
				{
					content: 'CI/CD pipeline improvements reduced deploy time from 20 to 5 min',
					columnId: col0Id,
					order: 1,
					groupId: null,
				},
				{
					content: 'Daily standups stayed focused and under 15 minutes',
					columnId: col0Id,
					order: 2,
					groupId: null,
				},
				{
					content: 'Cross-team collaboration on the API redesign was excellent',
					columnId: col0Id,
					order: 3,
					groupId: null,
				},
				{
					content: 'Sprint goal achieved — all committed stories completed',
					columnId: col0Id,
					order: 4,
					groupId: null,
				},
				{
					content: 'Code review turnaround improved significantly this sprint',
					columnId: col0Id,
					order: 5,
					groupId,
				},

				// "What to improve" — 5 cards
				{
					content: 'Test coverage for the payments module is still below 60%',
					columnId: col1Id,
					order: 0,
					groupId: null,
				},
				{
					content: 'Story refinement needs better acceptance criteria upfront',
					columnId: col1Id,
					order: 1,
					groupId: null,
				},
				{
					content: 'Staging deploy was blocked for 2 days due to infra issues',
					columnId: col1Id,
					order: 2,
					groupId: null,
				},
				{
					content: 'Documentation for new API endpoints is lagging behind',
					columnId: col1Id,
					order: 3,
					groupId: null,
				},
				{
					content: 'On-call handoffs between teams need a clearer process',
					columnId: col1Id,
					order: 4,
					groupId: null,
				},

				// "What to stop" — 4 cards
				{
					content: 'Stop scheduling meetings on Wednesday afternoons — protect deep work time',
					columnId: col2Id,
					order: 0,
					groupId: null,
				},
				{
					content: 'Stop adding scope mid-sprint without removing equal effort',
					columnId: col2Id,
					order: 1,
					groupId: null,
				},
				{
					content: 'Stop skipping retrospective action item follow-ups',
					columnId: col2Id,
					order: 2,
					groupId: null,
				},
				{
					content: 'Stop deploying on Fridays without rollback plans',
					columnId: col2Id,
					order: 3,
					groupId: null,
				},
			];

			const insertedCards = await tx
				.insert(cards)
				.values(
					cardData.map((c) => ({
						content: c.content,
						authorId: facilitatorId,
						retrospectiveId: retroId,
						columnId: c.columnId,
						order: c.order,
						groupId: c.groupId,
						published: true,
					})),
				)
				.returning({ id: cards.id });

			// Map card indices to IDs for votes/reactions/action items
			const cardIds = insertedCards.map((c) => c.id);

			// 4. Create votes
			// Card index → vote count (per plan)
			const voteCounts: [number, number][] = [
				[0, 3],
				[1, 5],
				[2, 2],
				[3, 4],
				[4, 1],
				[5, 2],
				[6, 3],
				[7, 4],
				[8, 2],
				[9, 1],
				[10, 3],
				[11, 6],
				[12, 4],
				[13, 3],
				[14, 2],
			];

			const voteRows: { userId: string; cardId: string; retrospectiveId: string }[] = [];
			for (const [cardIdx, count] of voteCounts) {
				for (let i = 0; i < count; i++) {
					voteRows.push({
						userId: facilitatorId,
						cardId: cardIds[cardIdx],
						retrospectiveId: retroId,
					});
				}
			}

			if (voteRows.length > 0) {
				await tx.insert(votes).values(voteRows);
			}

			// 5. Create action items (linked to popular cards)
			const actionItemData = [
				{ content: 'Set up test coverage gates for payments module at 70%', cardIdx: 6 },
				{
					content: 'Create acceptance criteria template for story refinement sessions',
					cardIdx: 7,
				},
				{ content: 'Block Wednesday afternoons in shared calendar as focus time', cardIdx: 11 },
				{
					content: 'Add pre-deploy checklist with mandatory rollback plan for Friday releases',
					cardIdx: 14,
				},
			];

			await tx.insert(actionItems).values(
				actionItemData.map((ai) => ({
					content: ai.content,
					cardId: cardIds[ai.cardIdx],
					retrospectiveId: retroId,
					workspaceId,
					status: 'open',
				})),
			);

			return retroId;
		});

		return { id: retroId, accessToken: authResult.accessToken! };
	}

	async cleanupExpiredDemos(): Promise<number> {
		const cutoff = new Date(Date.now() - DEMO_CLEANUP_HOURS * 60 * 60 * 1000);

		const deleted = await this.db
			.delete(retrospectives)
			.where(and(eq(retrospectives.isDemo, true), lt(retrospectives.updatedAt, cutoff)))
			.returning({ id: retrospectives.id });

		if (deleted.length > 0) {
			this.logger.log(`Cleaned up ${deleted.length} expired demo retrospective(s)`);
		}

		return deleted.length;
	}
}
