import { pgTable, uuid, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { retrospectives } from './retrospectives';

export type ColumnIcon =
	| 'smile'
	| 'alert-circle'
	| 'lightbulb'
	| 'zap'
	| 'target'
	| 'heart'
	| 'star'
	| 'flag'
	| 'anchor'
	| 'wind';

export interface BoardColumnJson {
	id: string;
	title: string;
	description?: string;
	color: string;
	icon: ColumnIcon;
	order: number;
}

export const boards = pgTable('boards', {
	id: uuid('id').primaryKey().defaultRandom(),
	retrospectiveId: uuid('retrospective_id')
		.notNull()
		.references(() => retrospectives.id, { onDelete: 'cascade' }),
	columns: jsonb('columns').$type<BoardColumnJson[]>().notNull().default([]),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type BoardEntity = typeof boards.$inferSelect;
export type NewBoardEntity = typeof boards.$inferInsert;
