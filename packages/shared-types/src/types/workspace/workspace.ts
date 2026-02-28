import type { BaseEntity } from '../common';

export interface Workspace extends BaseEntity {
	name: string;
	description?: string;
	ownerId: string;
	isPublic: boolean;
	inviteToken?: string;
	inviteTokenExpiresAt?: Date;
}
