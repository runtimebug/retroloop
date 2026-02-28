import { pgTable, uuid, varchar, text, boolean, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
	id: uuid('id').primaryKey().defaultRandom(),
	email: varchar('email', { length: 255 }).notNull().unique(),
	name: varchar('name', { length: 255 }).notNull(),
	passwordHash: text('password_hash'),
	avatarUrl: text('avatar_url'),
	isAnonymous: boolean('is_anonymous').default(false),
	googleId: text('google_id'),
	resetToken: text('reset_token'),
	resetTokenExpiresAt: timestamp('reset_token_expires_at', { withTimezone: true }),
	isEmailVerified: boolean('is_email_verified').default(false).notNull(),
	verificationToken: text('verification_token'),
	verificationTokenExpiresAt: timestamp('verification_token_expires_at', { withTimezone: true }),
	isSystemAdmin: boolean('is_system_admin').default(false).notNull(),
	isSuspended: boolean('is_suspended').default(false).notNull(),
	suspendedAt: timestamp('suspended_at', { withTimezone: true }),
	suspendedReason: text('suspended_reason'),
	lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type UserEntity = typeof users.$inferSelect;
export type NewUserEntity = typeof users.$inferInsert;
