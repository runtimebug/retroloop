import type { BaseEntity } from '../common';

export interface User extends BaseEntity {
	email: string;
	name: string;
	avatarUrl?: string;
	isAnonymous?: boolean;
	isEmailVerified?: boolean;
	isSystemAdmin?: boolean;
	isSuspended?: boolean;
	lastLoginAt?: Date;
}
