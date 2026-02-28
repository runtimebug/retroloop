import {
	pgTable,
	uuid,
	varchar,
	text,
	integer,
	boolean,
	timestamp,
	index,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { workspaces } from './workspaces';

export const retrospectives = pgTable(
	'retrospectives',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		title: varchar('title', { length: 255 }).notNull(),
		description: text('description'),
		workspaceId: uuid('workspace_id')
			.notNull()
			.references(() => workspaces.id, { onDelete: 'cascade' }),
		facilitatorId: uuid('facilitator_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		maxCardsPerUser: integer('max_cards_per_user').notNull().default(0),
		maxVotesPerUser: integer('max_votes_per_user').notNull().default(0),
		maxVotesPerCard: integer('max_votes_per_card').notNull().default(1),
		timerDuration: integer('timer_duration').notNull().default(0),
		timerEndAt: timestamp('timer_end_at', { withTimezone: true }),
		timerPausedRemaining: integer('timer_paused_remaining'),
		isPublic: boolean('is_public').notNull().default(false),
		allowParticipantTimers: boolean('allow_participant_timers').notNull().default(false),
		enableReactions: boolean('enable_reactions').notNull().default(true),
		isBlindVoting: boolean('is_blind_voting').notNull().default(false),
		enableSearchFilter: boolean('enable_search_filter').notNull().default(true),
		isCompleted: boolean('is_completed').notNull().default(false),
		isDemo: boolean('is_demo').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('retrospectives_workspace_id_idx').on(table.workspaceId),
		index('retrospectives_is_demo_idx').on(table.isDemo),
	],
);

export type RetrospectiveEntity = typeof retrospectives.$inferSelect;
export type NewRetrospectiveEntity = typeof retrospectives.$inferInsert;
