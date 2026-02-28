import { pgTable, uuid, date, integer, timestamp, index } from 'drizzle-orm/pg-core';

export const dailyStats = pgTable(
	'daily_stats',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		date: date('date').notNull().unique(),
		newUsers: integer('new_users').notNull().default(0),
		activeUsers: integer('active_users').notNull().default(0),
		retrosCreated: integer('retros_created').notNull().default(0),
		cardsCreated: integer('cards_created').notNull().default(0),
		votesCreated: integer('votes_created').notNull().default(0),
		reactionsCreated: integer('reactions_created').notNull().default(0),
		actionItemsCreated: integer('action_items_created').notNull().default(0),
		actionItemsCompleted: integer('action_items_completed').notNull().default(0),
		retrosCompleted: integer('retros_completed').notNull().default(0),
		workspacesCreated: integer('workspaces_created').notNull().default(0),
		avgSessionDurationSeconds: integer('avg_session_duration_seconds').default(0),
		signupCountEmail: integer('signup_count_email').notNull().default(0),
		signupCountGoogle: integer('signup_count_google').notNull().default(0),
		returningUsers: integer('returning_users').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [index('idx_daily_stats_date').on(table.date)],
);

export type DailyStatsEntity = typeof dailyStats.$inferSelect;
export type NewDailyStatsEntity = typeof dailyStats.$inferInsert;
