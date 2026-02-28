import { pgTable, uuid, text, varchar, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';
import { cards } from './cards';
import { retrospectives } from './retrospectives';
import { workspaces } from './workspaces';

export const actionItems = pgTable(
	'action_items',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		content: text('content').notNull(),
		cardId: uuid('card_id').references(() => cards.id, { onDelete: 'set null' }),
		assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
		retrospectiveId: uuid('retrospective_id')
			.notNull()
			.references(() => retrospectives.id, { onDelete: 'cascade' }),
		workspaceId: uuid('workspace_id')
			.notNull()
			.references(() => workspaces.id, { onDelete: 'cascade' }),
		status: varchar('status', { length: 20 }).notNull().default('open'),
		dueDate: timestamp('due_date', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('action_items_retrospective_id_idx').on(table.retrospectiveId),
		index('action_items_workspace_id_idx').on(table.workspaceId),
		index('action_items_assignee_id_idx').on(table.assigneeId),
		index('action_items_status_idx').on(table.status),
	],
);

export type ActionItemEntity = typeof actionItems.$inferSelect;
export type NewActionItemEntity = typeof actionItems.$inferInsert;
