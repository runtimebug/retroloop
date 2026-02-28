import { pgTable, uuid, text, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';
import { workspaces } from './workspaces';

export const customTemplates = pgTable(
	'custom_templates',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		workspaceId: uuid('workspace_id')
			.notNull()
			.references(() => workspaces.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		icon: text('icon'),
		columns: jsonb('columns').notNull(),
		createdBy: uuid('created_by')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('custom_templates_workspace_id_idx').on(table.workspaceId),
		index('custom_templates_created_by_idx').on(table.createdBy),
	],
);

export type CustomTemplateEntity = typeof customTemplates.$inferSelect;
export type NewCustomTemplateEntity = typeof customTemplates.$inferInsert;
