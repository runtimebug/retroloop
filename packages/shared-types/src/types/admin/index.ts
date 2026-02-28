export interface AdminUser {
	id: string;
	name: string;
	email: string;
	isSystemAdmin: boolean;
	isSuspended: boolean;
	suspendedAt: string | null;
	suspendedReason: string | null;
	isEmailVerified: boolean;
	isAnonymous: boolean;
	hasGoogleAuth: boolean;
	workspaceCount: number;
	createdAt: string;
}

export interface AdminUserDetail extends AdminUser {
	workspaces: { id: string; name: string; role: string; joinedAt: string }[];
	auditHistory: AuditLogEntry[];
}

export interface AdminWorkspace {
	id: string;
	name: string;
	description: string | null;
	ownerName: string;
	ownerEmail: string;
	isPublic: boolean;
	memberCount: number;
	retroCount: number;
	lastRetroAt: string | null;
	createdAt: string;
}

export interface AuditLogEntry {
	id: string;
	actorId: string | null;
	actorName: string | null;
	actorEmail: string | null;
	action: string;
	targetType: string;
	targetId: string | null;
	targetLabel: string | null;
	metadata: Record<string, unknown> | null;
	ipAddress: string | null;
	createdAt: string;
}

export interface AdminOverview {
	totalUsers: number;
	totalRetros: number;
	totalWorkspaces: number;
	activeUsersToday: number;
	activeUsersWeek: number;
	activeUsersMonth: number;
	totalCards: number;
	totalVotes: number;
	totalActionItems: number;
	recentSignups: { id: string; name: string; email: string; createdAt: string }[];
}

export interface AdminRealtime {
	activeWebSocketConnections: number;
	activeRetroSessions: number;
	participantsInSessions: number;
}

export interface GrowthStats {
	usersByDay: { date: string; count: number }[];
	retrosByDay: { date: string; count: number }[];
}

export interface EngagementStats {
	totalRetros: number;
	completedRetros: number;
	avgCardsPerRetro: number;
	avgVotesPerRetro: number;
	actionItemCompletionRate: number;
	retrosByWeek: { week: string; count: number }[];
	actionItemsByStatus: { status: string; count: number }[];
}

export interface AdminUserQuery {
	page?: number;
	limit?: number;
	search?: string;
	status?: 'all' | 'active' | 'suspended';
	role?: 'all' | 'admin' | 'regular';
	sort?: 'name' | 'email' | 'created_at';
	order?: 'asc' | 'desc';
}

export interface AdminWorkspaceQuery {
	page?: number;
	limit?: number;
	search?: string;
	sort?: 'name' | 'created_at' | 'members';
	order?: 'asc' | 'desc';
}

export interface AuditLogQuery {
	page?: number;
	limit?: number;
	action?: string;
	actorId?: string;
	startDate?: string;
	endDate?: string;
}

// Task 3.2 — User activity timeline
export interface UserActivity {
	id: string;
	eventType: string;
	metadata: Record<string, unknown> | null;
	createdAt: string;
}

export interface AdminUserDetailFull extends AdminUserDetail {
	recentActivity: UserActivity[];
	retroParticipation: {
		id: string;
		title: string;
		workspaceName: string;
		createdAt: string;
	}[];
}

// Task 3.3 — Daily stats pre-aggregation
export interface DailyStatsEntry {
	date: string;
	newUsers: number;
	activeUsers: number;
	retrosCreated: number;
	cardsCreated: number;
	votesCreated: number;
	reactionsCreated: number;
	actionItemsCreated: number;
	actionItemsCompleted: number;
	retrosCompleted: number;
	workspacesCreated: number;
	avgSessionDurationSeconds: number | null;
	signupCountEmail: number;
	signupCountGoogle: number;
	returningUsers: number;
}

// Task 3.4 — GDPR data export
export interface GdprDataExport {
	profile: {
		id: string;
		name: string;
		email: string;
		isEmailVerified: boolean;
		createdAt: string;
		updatedAt: string;
	};
	workspaces: {
		id: string;
		name: string;
		role: string;
		joinedAt: string;
	}[];
	retrospectives: {
		id: string;
		title: string;
		workspaceName: string;
		createdAt: string;
	}[];
	cards: {
		id: string;
		content: string;
		columnId: string;
		retrospectiveId: string;
		createdAt: string;
	}[];
	votes: {
		id: string;
		cardId: string;
		retrospectiveId: string;
		createdAt: string;
	}[];
	reactions: {
		id: string;
		cardId: string;
		emoji: string;
		createdAt: string;
	}[];
	actionItems: {
		id: string;
		content: string;
		status: string;
		dueDate: string | null;
		retrospectiveId: string;
		createdAt: string;
	}[];
	activityLog: UserActivity[];
}

// Task 3.6 — Anomaly detection (expanded in Phase 4, Task 4.2)
export interface AnomalyAlert {
	type:
		| 'failed_login_spike'
		| 'rate_limit_cluster'
		| 'unusual_activity'
		| 'dau_drop'
		| 'signup_drop'
		| 'zero_signups'
		| 'feature_usage_anomaly';
	severity: 'low' | 'medium' | 'high';
	description: string;
	count: number;
	threshold: number;
	period: string;
	detectedAt: string;
	details?: Record<string, unknown>;
}
