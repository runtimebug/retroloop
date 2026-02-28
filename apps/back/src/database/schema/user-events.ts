import { pgTable, uuid, varchar, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';

export const userEvents = pgTable(
	'user_events',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
		eventType: varchar('event_type', { length: 50 }).notNull(),
		metadata: jsonb('metadata'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('idx_user_events_user_id').on(table.userId),
		index('idx_user_events_type').on(table.eventType),
		index('idx_user_events_created_at').on(table.createdAt),
		index('idx_user_events_type_created').on(table.eventType, table.createdAt),
	],
);

export type UserEventEntity = typeof userEvents.$inferSelect;
export type NewUserEventEntity = typeof userEvents.$inferInsert;
