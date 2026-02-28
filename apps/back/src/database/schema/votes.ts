import { pgTable, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';
import { cards } from './cards';
import { retrospectives } from './retrospectives';

export const votes = pgTable(
	'votes',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		cardId: uuid('card_id')
			.notNull()
			.references(() => cards.id, { onDelete: 'cascade' }),
		retrospectiveId: uuid('retrospective_id')
			.notNull()
			.references(() => retrospectives.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('votes_card_id_idx').on(table.cardId),
		index('votes_retrospective_id_idx').on(table.retrospectiveId),
		index('votes_user_id_retrospective_id_idx').on(table.userId, table.retrospectiveId),
	],
);

export type VoteEntity = typeof votes.$inferSelect;
export type NewVoteEntity = typeof votes.$inferInsert;
