import { Inject, Injectable } from '@nestjs/common';
import { eq, and, gt } from 'drizzle-orm';
import type { User } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { users } from '../database/schema';
import type { UserEntity, NewUserEntity } from '../database/schema';

export interface UserWithPassword extends User {
	passwordHash: string | null;
	googleId?: string;
}

@Injectable()
export class UsersRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<UserWithPassword | null> {
		const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
		return result[0] ? this.mapToUserWithPassword(result[0]) : null;
	}

	async findByEmail(email: string): Promise<UserWithPassword | null> {
		const result = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
		return result[0] ? this.mapToUserWithPassword(result[0]) : null;
	}

	async create(
		data: Omit<NewUserEntity, 'id' | 'createdAt' | 'updatedAt'>,
	): Promise<UserWithPassword> {
		const result = await this.db.insert(users).values(data).returning();
		return this.mapToUserWithPassword(result[0]);
	}

	async update(
		id: string,
		data: Partial<Omit<NewUserEntity, 'id' | 'createdAt'>>,
	): Promise<UserWithPassword | null> {
		const result = await this.db
			.update(users)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(users.id, id))
			.returning();
		return result[0] ? this.mapToUserWithPassword(result[0]) : null;
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(users).where(eq(users.id, id)).returning();
		return result.length > 0;
	}

	toPublicUser(user: UserWithPassword): User {
		const { passwordHash, googleId, ...publicUser } = user;
		void passwordHash;
		void googleId;
		return publicUser;
	}

	async findByGoogleId(googleId: string): Promise<UserWithPassword | null> {
		const result = await this.db.select().from(users).where(eq(users.googleId, googleId)).limit(1);
		return result[0] ? this.mapToUserWithPassword(result[0]) : null;
	}

	async findByResetToken(token: string): Promise<UserWithPassword | null> {
		const result = await this.db
			.select()
			.from(users)
			.where(and(eq(users.resetToken, token), gt(users.resetTokenExpiresAt, new Date())))
			.limit(1);
		return result[0] ? this.mapToUserWithPassword(result[0]) : null;
	}

	async setResetToken(userId: string, token: string, expiresAt: Date): Promise<void> {
		await this.db
			.update(users)
			.set({ resetToken: token, resetTokenExpiresAt: expiresAt, updatedAt: new Date() })
			.where(eq(users.id, userId));
	}

	async clearResetToken(userId: string): Promise<void> {
		await this.db
			.update(users)
			.set({ resetToken: null, resetTokenExpiresAt: null, updatedAt: new Date() })
			.where(eq(users.id, userId));
	}

	async findByVerificationToken(token: string): Promise<UserWithPassword | null> {
		const result = await this.db
			.select()
			.from(users)
			.where(
				and(eq(users.verificationToken, token), gt(users.verificationTokenExpiresAt, new Date())),
			)
			.limit(1);
		return result[0] ? this.mapToUserWithPassword(result[0]) : null;
	}

	async setVerificationToken(userId: string, token: string, expiresAt: Date): Promise<void> {
		await this.db
			.update(users)
			.set({
				verificationToken: token,
				verificationTokenExpiresAt: expiresAt,
				updatedAt: new Date(),
			})
			.where(eq(users.id, userId));
	}

	async markEmailVerified(userId: string): Promise<void> {
		await this.db
			.update(users)
			.set({
				isEmailVerified: true,
				verificationToken: null,
				verificationTokenExpiresAt: null,
				updatedAt: new Date(),
			})
			.where(eq(users.id, userId));
	}

	private mapToUserWithPassword(entity: UserEntity): UserWithPassword {
		return {
			id: entity.id,
			email: entity.email,
			name: entity.name,
			passwordHash: entity.passwordHash,
			avatarUrl: entity.avatarUrl ?? undefined,
			isAnonymous: entity.isAnonymous ?? undefined,
			isEmailVerified: entity.isEmailVerified ?? undefined,
			isSystemAdmin: entity.isSystemAdmin ?? undefined,
			isSuspended: entity.isSuspended ?? undefined,
			googleId: entity.googleId ?? undefined,
			lastLoginAt: entity.lastLoginAt ?? undefined,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
