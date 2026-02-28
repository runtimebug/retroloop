import { pgTable, uuid, varchar, text, timestamp, index, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';

export const workspaces = pgTable(
	'workspaces',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		name: varchar('name', { length: 255 }).notNull(),
		description: text('description'),
		ownerId: uuid('owner_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		isPublic: boolean('is_public').notNull().default(false),
		inviteToken: varchar('invite_token', { length: 255 }),
		inviteTokenExpiresAt: timestamp('invite_token_expires_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('workspaces_owner_id_idx').on(table.ownerId),
		index('workspaces_invite_token_idx').on(table.inviteToken),
	],
);

export type WorkspaceEntity = typeof workspaces.$inferSelect;
export type NewWorkspaceEntity = typeof workspaces.$inferInsert;
