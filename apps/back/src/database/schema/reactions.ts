import { pgTable, uuid, varchar, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';
import { cards } from './cards';
import { retrospectives } from './retrospectives';

export const reactions = pgTable(
	'reactions',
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
		emoji: varchar('emoji', { length: 50 }).notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('reactions_card_id_idx').on(table.cardId),
		index('reactions_retrospective_id_idx').on(table.retrospectiveId),
		index('reactions_user_id_idx').on(table.userId),
	],
);

export type ReactionEntity = typeof reactions.$inferSelect;
export type NewReactionEntity = typeof reactions.$inferInsert;
