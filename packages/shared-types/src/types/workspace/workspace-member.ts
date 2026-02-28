import type { UserRole } from '../../enums';

export interface WorkspaceMember {
	userId: string;
	workspaceId: string;
	role: UserRole;
	joinedAt: Date;
}

export interface WorkspaceMemberWithUser extends WorkspaceMember {
	user: {
		id: string;
		name: string;
		email: string;
	};
}
