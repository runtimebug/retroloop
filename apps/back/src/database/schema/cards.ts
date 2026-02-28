import {
	pgTable,
	uuid,
	text,
	varchar,
	integer,
	boolean,
	timestamp,
	index,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { retrospectives } from './retrospectives';

export const cards = pgTable(
	'cards',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		content: text('content').notNull(),
		authorId: uuid('author_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		retrospectiveId: uuid('retrospective_id')
			.notNull()
			.references(() => retrospectives.id, { onDelete: 'cascade' }),
		columnId: varchar('column_id', { length: 100 }).notNull(),
		type: varchar('type', { length: 50 }).notNull().default(''),
		order: integer('order').notNull().default(0),
		groupId: uuid('group_id'),
		published: boolean('published').notNull().default(false),
		version: integer('version').notNull().default(1),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('cards_retrospective_id_idx').on(table.retrospectiveId),
		index('cards_author_id_idx').on(table.authorId),
		index('cards_column_id_idx').on(table.columnId),
	],
);

export type CardEntity = typeof cards.$inferSelect;
export type NewCardEntity = typeof cards.$inferInsert;
