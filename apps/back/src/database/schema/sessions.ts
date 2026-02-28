import {
	pgTable,
	uuid,
	varchar,
	text,
	boolean,
	integer,
	timestamp,
	index,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const sessions = pgTable(
	'sessions',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
		endedAt: timestamp('ended_at', { withTimezone: true }),
		durationSeconds: integer('duration_seconds'),
		ipAddress: varchar('ip_address', { length: 45 }),
		userAgent: text('user_agent'),
		isActive: boolean('is_active').notNull().default(true),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('idx_sessions_user_id').on(table.userId),
		index('idx_sessions_started_at').on(table.startedAt),
		index('idx_sessions_active').on(table.isActive),
	],
);

export type SessionEntity = typeof sessions.$inferSelect;
export type NewSessionEntity = typeof sessions.$inferInsert;
