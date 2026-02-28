import { pgTable, uuid, varchar, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';

export const auditLogs = pgTable(
	'audit_logs',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
		action: varchar('action', { length: 100 }).notNull(),
		targetType: varchar('target_type', { length: 50 }).notNull(),
		targetId: uuid('target_id'),
		metadata: jsonb('metadata'),
		ipAddress: varchar('ip_address', { length: 45 }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('idx_audit_logs_actor').on(table.actorId),
		index('idx_audit_logs_action').on(table.action),
		index('idx_audit_logs_created_at').on(table.createdAt),
		index('idx_audit_logs_target').on(table.targetType, table.targetId),
	],
);

export type AuditLogEntity = typeof auditLogs.$inferSelect;
export type NewAuditLogEntity = typeof auditLogs.$inferInsert;
