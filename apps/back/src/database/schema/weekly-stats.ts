import { pgTable, uuid, date, integer, timestamp, index } from 'drizzle-orm/pg-core';

export const weeklyStats = pgTable(
	'weekly_stats',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		weekStart: date('week_start').notNull().unique(),
		newUsers: integer('new_users').notNull().default(0),
		activeUsers: integer('active_users').notNull().default(0),
		returningUsers: integer('returning_users').notNull().default(0),
		retrosCreated: integer('retros_created').notNull().default(0),
		retrosCompleted: integer('retros_completed').notNull().default(0),
		cardsCreated: integer('cards_created').notNull().default(0),
		votesCreated: integer('votes_created').notNull().default(0),
		avgSessionDurationSeconds: integer('avg_session_duration_seconds').default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [index('idx_weekly_stats_week').on(table.weekStart)],
);

export type WeeklyStatsEntity = typeof weeklyStats.$inferSelect;
export type NewWeeklyStatsEntity = typeof weeklyStats.$inferInsert;
