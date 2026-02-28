import { pgTable, uuid, varchar, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { users } from './users';
import { workspaces } from './workspaces';

export const workspaceMembers = pgTable(
	'workspace_members',
	{
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		workspaceId: uuid('workspace_id')
			.notNull()
			.references(() => workspaces.id, { onDelete: 'cascade' }),
		role: varchar('role', { length: 50 }).notNull().default('participant'),
		joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.workspaceId] })],
);

export type WorkspaceMemberEntity = typeof workspaceMembers.$inferSelect;
export type NewWorkspaceMemberEntity = typeof workspaceMembers.$inferInsert;
