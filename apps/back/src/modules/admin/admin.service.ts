import { Inject, Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { eq, sql, ilike, or, and, desc, asc, gte, lte } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';
import {
	users,
	workspaces,
	workspaceMembers,
	retrospectives,
	cards,
	votes,
	actionItems,
	auditLogs,
	userEvents,
	reactions,
	dailyStats,
} from '../../database/schema';
import { createPaginatedResult, type PaginatedResult } from '../../common/dto/pagination.dto';
import { AuditLogService } from '../audit/audit.service';
import { wsMetricsStore } from '../metrics/ws-metrics.store';
import type {
	AdminUserQueryDto,
	AdminWorkspaceQueryDto,
	AdminAuditLogQueryDto,
	AdminGrowthQueryDto,
	AdminEngagementQueryDto,
} from './dto/admin-query.dto';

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

export interface GdprDataExport {
	profile: {
		id: string;
		name: string;
		email: string;
		isEmailVerified: boolean;
		createdAt: string;
		updatedAt: string;
	};
	workspaces: { id: string; name: string; role: string; joinedAt: string }[];
	retrospectives: { id: string; title: string; workspaceName: string; createdAt: string }[];
	cards: {
		id: string;
		content: string;
		columnId: string;
		retrospectiveId: string;
		createdAt: string;
	}[];
	votes: { id: string; cardId: string; retrospectiveId: string; createdAt: string }[];
	reactions: { id: string; cardId: string; emoji: string; createdAt: string }[];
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

interface CacheEntry<T> {
	data: T;
	expiresAt: number;
}

@Injectable()
export class AdminService {
	private readonly logger = new Logger(AdminService.name);
	private readonly cache = new Map<string, CacheEntry<unknown>>();

	// Cache TTLs in milliseconds
	private static readonly CACHE_TTL_OVERVIEW = 5 * 60 * 1000; // 5 minutes
	private static readonly CACHE_TTL_GROWTH = 15 * 60 * 1000; // 15 minutes
	private static readonly CACHE_TTL_ENGAGEMENT = 15 * 60 * 1000; // 15 minutes
	private static readonly CACHE_TTL_ANOMALIES = 5 * 60 * 1000; // 5 minutes
	private static readonly CACHE_TTL_DAILY_STATS = 15 * 60 * 1000; // 15 minutes

	constructor(
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
		private auditLogService: AuditLogService,
	) {}

	private getCached<T>(key: string): T | null {
		const entry = this.cache.get(key);
		if (!entry) return null;
		if (Date.now() > entry.expiresAt) {
			this.cache.delete(key);
			return null;
		}
		return entry.data as T;
	}

	private setCache<T>(key: string, data: T, ttlMs: number): void {
		this.cache.set(key, { data, expiresAt: Date.now() + ttlMs });
	}

	/** Invalidate all cache entries (called after write operations) */
	invalidateCache(): void {
		this.cache.clear();
	}

	async getOverview(): Promise<AdminOverview> {
		const cached = this.getCached<AdminOverview>('overview');
		if (cached) return cached;

		// Run all independent count queries in parallel for better performance
		const [
			[userCount],
			[retroCount],
			[workspaceCount],
			[cardCount],
			[voteCount],
			[actionItemCount],
			[activeToday],
			[activeWeek],
			[activeMonth],
			recentSignups,
		] = await Promise.all([
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(users)
				.where(eq(users.isAnonymous, false)),
			this.db.select({ count: sql<number>`count(*)::int` }).from(retrospectives),
			this.db.select({ count: sql<number>`count(*)::int` }).from(workspaces),
			this.db.select({ count: sql<number>`count(*)::int` }).from(cards),
			this.db.select({ count: sql<number>`count(*)::int` }).from(votes),
			this.db.select({ count: sql<number>`count(*)::int` }).from(actionItems),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(gte(userEvents.createdAt, sql`NOW() - INTERVAL '1 day'`)),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(gte(userEvents.createdAt, sql`NOW() - INTERVAL '7 days'`)),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(gte(userEvents.createdAt, sql`NOW() - INTERVAL '30 days'`)),
			this.db
				.select({
					id: users.id,
					name: users.name,
					email: users.email,
					createdAt: users.createdAt,
				})
				.from(users)
				.where(eq(users.isAnonymous, false))
				.orderBy(desc(users.createdAt))
				.limit(5),
		]);

		const result: AdminOverview = {
			totalUsers: userCount.count,
			totalRetros: retroCount.count,
			totalWorkspaces: workspaceCount.count,
			activeUsersToday: activeToday.count,
			activeUsersWeek: activeWeek.count,
			activeUsersMonth: activeMonth.count,
			totalCards: cardCount.count,
			totalVotes: voteCount.count,
			totalActionItems: actionItemCount.count,
			recentSignups: recentSignups.map((u) => ({
				id: u.id,
				name: u.name,
				email: u.email,
				createdAt: u.createdAt.toISOString(),
			})),
		};

		this.setCache('overview', result, AdminService.CACHE_TTL_OVERVIEW);
		return result;
	}

	getRealtime(): AdminRealtime {
		return {
			activeWebSocketConnections: wsMetricsStore.connections,
			activeRetroSessions: wsMetricsStore.rooms,
			participantsInSessions: wsMetricsStore.participantsInSessions,
		};
	}

	async getGrowthStats(query: AdminGrowthQueryDto): Promise<GrowthStats> {
		const days = Math.min(Math.max(Math.floor(Number(query.days) || 30), 1), 365);
		const cacheKey = `growth:${days}`;
		const cached = this.getCached<GrowthStats>(cacheKey);
		if (cached) return cached;

		const usersByDay = await this.db
			.select({
				date: sql<string>`date_trunc('day', ${users.createdAt})::date::text`,
				count: sql<number>`count(*)::int`,
			})
			.from(users)
			.where(
				and(
					eq(users.isAnonymous, false),
					gte(users.createdAt, sql`NOW() - ${sql.raw(`INTERVAL '${days} days'`)}`),
				),
			)
			.groupBy(sql`date_trunc('day', ${users.createdAt})::date`)
			.orderBy(asc(sql`date_trunc('day', ${users.createdAt})::date`));

		const retrosByDay = await this.db
			.select({
				date: sql<string>`date_trunc('day', ${retrospectives.createdAt})::date::text`,
				count: sql<number>`count(*)::int`,
			})
			.from(retrospectives)
			.where(gte(retrospectives.createdAt, sql`NOW() - ${sql.raw(`INTERVAL '${days} days'`)}`))
			.groupBy(sql`date_trunc('day', ${retrospectives.createdAt})::date`)
			.orderBy(asc(sql`date_trunc('day', ${retrospectives.createdAt})::date`));

		const result: GrowthStats = { usersByDay, retrosByDay };
		this.setCache(cacheKey, result, AdminService.CACHE_TTL_GROWTH);
		return result;
	}

	async getEngagementStats(query: AdminEngagementQueryDto): Promise<EngagementStats> {
		const cacheKey = `engagement:${query.startDate ?? ''}:${query.endDate ?? ''}`;
		const cached = this.getCached<EngagementStats>(cacheKey);
		if (cached) return cached;

		const conditions = [];
		if (query.startDate) {
			conditions.push(gte(retrospectives.createdAt, new Date(query.startDate)));
		}
		if (query.endDate) {
			conditions.push(lte(retrospectives.createdAt, new Date(query.endDate)));
		}
		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [retroStats] = await this.db
			.select({
				total: sql<number>`count(*)::int`,
				completed: sql<number>`count(*) filter (where ${retrospectives.isCompleted} = true)::int`,
			})
			.from(retrospectives)
			.where(whereClause);

		const [cardAvg] = await this.db
			.select({
				avg: sql<number>`coalesce(round(count(*)::numeric / nullif(count(distinct ${cards.retrospectiveId}), 0), 1), 0)::float`,
			})
			.from(cards);

		const [voteAvg] = await this.db
			.select({
				avg: sql<number>`coalesce(round(count(*)::numeric / nullif(count(distinct ${votes.retrospectiveId}), 0), 1), 0)::float`,
			})
			.from(votes);

		// Action item stats
		const actionItemStats = await this.db
			.select({
				status: actionItems.status,
				count: sql<number>`count(*)::int`,
			})
			.from(actionItems)
			.groupBy(actionItems.status);

		const totalActionItems = actionItemStats.reduce((sum, s) => sum + s.count, 0);
		const doneActionItems = actionItemStats.find((s) => s.status === 'done')?.count ?? 0;
		const completionRate =
			totalActionItems > 0 ? Math.round((doneActionItems / totalActionItems) * 100) / 100 : 0;

		// Retros by week
		const retrosByWeek = await this.db
			.select({
				week: sql<string>`date_trunc('week', ${retrospectives.createdAt})::date::text`,
				count: sql<number>`count(*)::int`,
			})
			.from(retrospectives)
			.where(whereClause)
			.groupBy(sql`date_trunc('week', ${retrospectives.createdAt})::date`)
			.orderBy(asc(sql`date_trunc('week', ${retrospectives.createdAt})::date`));

		const result: EngagementStats = {
			totalRetros: retroStats.total,
			completedRetros: retroStats.completed,
			avgCardsPerRetro: cardAvg.avg,
			avgVotesPerRetro: voteAvg.avg,
			actionItemCompletionRate: completionRate,
			retrosByWeek,
			actionItemsByStatus: actionItemStats,
		};

		this.setCache(cacheKey, result, AdminService.CACHE_TTL_ENGAGEMENT);
		return result;
	}

	async getUsers(query: AdminUserQueryDto): Promise<PaginatedResult<AdminUser>> {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions = [];

		// Filter out anonymous users
		conditions.push(eq(users.isAnonymous, false));

		if (query.search) {
			conditions.push(
				or(ilike(users.name, `%${query.search}%`), ilike(users.email, `%${query.search}%`))!,
			);
		}

		if (query.status === 'active') {
			conditions.push(eq(users.isSuspended, false));
		} else if (query.status === 'suspended') {
			conditions.push(eq(users.isSuspended, true));
		}

		if (query.role === 'admin') {
			conditions.push(eq(users.isSystemAdmin, true));
		} else if (query.role === 'regular') {
			conditions.push(eq(users.isSystemAdmin, false));
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		// Count total
		const [totalResult] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(users)
			.where(whereClause);

		// Sort
		const sortColumn =
			query.sort === 'name' ? users.name : query.sort === 'email' ? users.email : users.createdAt;
		const orderFn = query.order === 'asc' ? asc : desc;

		// Fetch users with workspace count subquery
		const rows = await this.db
			.select({
				id: users.id,
				name: users.name,
				email: users.email,
				isSystemAdmin: users.isSystemAdmin,
				isSuspended: users.isSuspended,
				suspendedAt: users.suspendedAt,
				suspendedReason: users.suspendedReason,
				isEmailVerified: users.isEmailVerified,
				isAnonymous: users.isAnonymous,
				googleId: users.googleId,
				createdAt: users.createdAt,
				workspaceCount: sql<number>`(
					SELECT count(*)::int FROM workspace_members wm WHERE wm.user_id = ${users.id}
				)`,
			})
			.from(users)
			.where(whereClause)
			.orderBy(orderFn(sortColumn))
			.limit(limit)
			.offset(offset);

		const data: AdminUser[] = rows.map((row) => ({
			id: row.id,
			name: row.name,
			email: row.email,
			isSystemAdmin: row.isSystemAdmin,
			isSuspended: row.isSuspended,
			suspendedAt: row.suspendedAt?.toISOString() ?? null,
			suspendedReason: row.suspendedReason ?? null,
			isEmailVerified: row.isEmailVerified,
			isAnonymous: row.isAnonymous ?? false,
			hasGoogleAuth: row.googleId !== null,
			workspaceCount: row.workspaceCount,
			createdAt: row.createdAt.toISOString(),
		}));

		return createPaginatedResult(data, totalResult.count, page, limit);
	}

	async getUserDetail(id: string): Promise<AdminUserDetail> {
		const user = await this.db
			.select({
				id: users.id,
				name: users.name,
				email: users.email,
				isSystemAdmin: users.isSystemAdmin,
				isSuspended: users.isSuspended,
				suspendedAt: users.suspendedAt,
				suspendedReason: users.suspendedReason,
				isEmailVerified: users.isEmailVerified,
				isAnonymous: users.isAnonymous,
				googleId: users.googleId,
				createdAt: users.createdAt,
			})
			.from(users)
			.where(eq(users.id, id))
			.limit(1);

		if (!user[0]) {
			throw new NotFoundException('User not found');
		}

		const row = user[0];

		// Get workspace count
		const [wsCount] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(workspaceMembers)
			.where(eq(workspaceMembers.userId, id));

		// Get user workspaces
		const userWorkspaces = await this.db
			.select({
				id: workspaces.id,
				name: workspaces.name,
				role: workspaceMembers.role,
				joinedAt: workspaceMembers.joinedAt,
			})
			.from(workspaceMembers)
			.innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
			.where(eq(workspaceMembers.userId, id));

		// Get audit history for this user
		const auditHistory = await this.db
			.select({
				id: auditLogs.id,
				actorId: auditLogs.actorId,
				actorName: users.name,
				actorEmail: users.email,
				action: auditLogs.action,
				targetType: auditLogs.targetType,
				targetId: auditLogs.targetId,
				metadata: auditLogs.metadata,
				ipAddress: auditLogs.ipAddress,
				createdAt: auditLogs.createdAt,
			})
			.from(auditLogs)
			.leftJoin(users, eq(auditLogs.actorId, users.id))
			.where(and(eq(auditLogs.targetType, 'user'), eq(auditLogs.targetId, id)))
			.orderBy(desc(auditLogs.createdAt))
			.limit(50);

		return {
			id: row.id,
			name: row.name,
			email: row.email,
			isSystemAdmin: row.isSystemAdmin,
			isSuspended: row.isSuspended,
			suspendedAt: row.suspendedAt?.toISOString() ?? null,
			suspendedReason: row.suspendedReason ?? null,
			isEmailVerified: row.isEmailVerified,
			isAnonymous: row.isAnonymous ?? false,
			hasGoogleAuth: row.googleId !== null,
			workspaceCount: wsCount.count,
			createdAt: row.createdAt.toISOString(),
			workspaces: userWorkspaces.map((ws) => ({
				id: ws.id,
				name: ws.name,
				role: ws.role,
				joinedAt: ws.joinedAt.toISOString(),
			})),
			auditHistory: auditHistory.map((entry) => ({
				id: entry.id,
				actorId: entry.actorId,
				actorName: entry.actorName,
				actorEmail: entry.actorEmail,
				action: entry.action,
				targetType: entry.targetType,
				targetId: entry.targetId,
				targetLabel: null,
				metadata: (entry.metadata as Record<string, unknown>) ?? null,
				ipAddress: entry.ipAddress,
				createdAt: entry.createdAt.toISOString(),
			})),
		};
	}

	async suspendUser(
		targetId: string,
		reason: string,
		actorId: string,
		ipAddress?: string,
	): Promise<void> {
		const user = await this.db.select().from(users).where(eq(users.id, targetId)).limit(1);
		if (!user[0]) {
			throw new NotFoundException('User not found');
		}

		if (user[0].id === actorId) {
			throw new ForbiddenException('Cannot suspend yourself');
		}

		await this.db
			.update(users)
			.set({
				isSuspended: true,
				suspendedAt: new Date(),
				suspendedReason: reason,
				updatedAt: new Date(),
			})
			.where(eq(users.id, targetId));

		this.invalidateCache();

		void this.auditLogService.log({
			actorId,
			action: 'user.suspend',
			targetType: 'user',
			targetId,
			metadata: { reason },
			ipAddress,
		});
	}

	async unsuspendUser(targetId: string, actorId: string, ipAddress?: string): Promise<void> {
		const user = await this.db.select().from(users).where(eq(users.id, targetId)).limit(1);
		if (!user[0]) {
			throw new NotFoundException('User not found');
		}

		await this.db
			.update(users)
			.set({
				isSuspended: false,
				suspendedAt: null,
				suspendedReason: null,
				updatedAt: new Date(),
			})
			.where(eq(users.id, targetId));

		this.invalidateCache();

		void this.auditLogService.log({
			actorId,
			action: 'user.unsuspend',
			targetType: 'user',
			targetId,
			ipAddress,
		});
	}

	async deleteUser(targetId: string, actorId: string, ipAddress?: string): Promise<void> {
		const user = await this.db.select().from(users).where(eq(users.id, targetId)).limit(1);
		if (!user[0]) {
			throw new NotFoundException('User not found');
		}

		if (user[0].id === actorId) {
			throw new ForbiddenException('Cannot delete yourself');
		}

		// Transfer workspace ownership to next admin or delete workspace
		const ownedWorkspaces = await this.db
			.select({ id: workspaces.id })
			.from(workspaces)
			.where(eq(workspaces.ownerId, targetId));

		for (const ws of ownedWorkspaces) {
			// Find another admin member to transfer ownership
			const otherAdmin = await this.db
				.select({ userId: workspaceMembers.userId })
				.from(workspaceMembers)
				.where(
					and(
						eq(workspaceMembers.workspaceId, ws.id),
						eq(workspaceMembers.role, 'admin'),
						sql`${workspaceMembers.userId} != ${targetId}`,
					),
				)
				.limit(1);

			if (otherAdmin[0]) {
				await this.db
					.update(workspaces)
					.set({ ownerId: otherAdmin[0].userId, updatedAt: new Date() })
					.where(eq(workspaces.id, ws.id));
			}
			// If no other admin, the workspace cascades on user delete
		}

		// Log before deleting (so we have the record)
		void this.auditLogService.log({
			actorId,
			action: 'user.delete',
			targetType: 'user',
			targetId,
			metadata: { email: user[0].email, name: user[0].name },
			ipAddress,
		});

		await this.db.delete(users).where(eq(users.id, targetId));

		this.invalidateCache();
	}

	async toggleAdmin(targetId: string, actorId: string, ipAddress?: string): Promise<void> {
		const user = await this.db.select().from(users).where(eq(users.id, targetId)).limit(1);
		if (!user[0]) {
			throw new NotFoundException('User not found');
		}

		if (user[0].id === actorId) {
			throw new ForbiddenException('Cannot change your own admin status');
		}

		const newValue = !user[0].isSystemAdmin;
		await this.db
			.update(users)
			.set({ isSystemAdmin: newValue, updatedAt: new Date() })
			.where(eq(users.id, targetId));

		this.invalidateCache();

		void this.auditLogService.log({
			actorId,
			action: 'user.toggle-admin',
			targetType: 'user',
			targetId,
			metadata: { isSystemAdmin: newValue },
			ipAddress,
		});
	}

	async getWorkspaces(query: AdminWorkspaceQueryDto): Promise<PaginatedResult<AdminWorkspace>> {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions = [];

		if (query.search) {
			conditions.push(ilike(workspaces.name, `%${query.search}%`));
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [totalResult] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(workspaces)
			.where(whereClause);

		const orderFn = query.order === 'asc' ? asc : desc;
		const sortColumn = query.sort === 'name' ? workspaces.name : workspaces.createdAt;

		const rows = await this.db
			.select({
				id: workspaces.id,
				name: workspaces.name,
				description: workspaces.description,
				ownerName: users.name,
				ownerEmail: users.email,
				isPublic: workspaces.isPublic,
				createdAt: workspaces.createdAt,
				memberCount: sql<number>`(
					SELECT count(*)::int FROM workspace_members wm WHERE wm.workspace_id = ${workspaces.id}
				)`,
				retroCount: sql<number>`(
					SELECT count(*)::int FROM retrospectives r WHERE r.workspace_id = ${workspaces.id}
				)`,
				lastRetroAt: sql<string | null>`(
					SELECT max(r.created_at)::text FROM retrospectives r WHERE r.workspace_id = ${workspaces.id}
				)`,
			})
			.from(workspaces)
			.innerJoin(users, eq(workspaces.ownerId, users.id))
			.where(whereClause)
			.orderBy(orderFn(sortColumn))
			.limit(limit)
			.offset(offset);

		const data: AdminWorkspace[] = rows.map((row) => ({
			id: row.id,
			name: row.name,
			description: row.description,
			ownerName: row.ownerName,
			ownerEmail: row.ownerEmail,
			isPublic: row.isPublic,
			memberCount: row.memberCount,
			retroCount: row.retroCount,
			lastRetroAt: row.lastRetroAt,
			createdAt: row.createdAt.toISOString(),
		}));

		return createPaginatedResult(data, totalResult.count, page, limit);
	}

	async getAuditLogs(query: AdminAuditLogQueryDto): Promise<PaginatedResult<AuditLogEntry>> {
		const page = query.page ?? 1;
		const limit = query.limit ?? 50;
		const offset = (page - 1) * limit;

		const conditions = [];

		if (query.action) {
			conditions.push(eq(auditLogs.action, query.action));
		}
		if (query.actorId) {
			conditions.push(eq(auditLogs.actorId, query.actorId));
		}
		if (query.startDate) {
			conditions.push(gte(auditLogs.createdAt, new Date(query.startDate)));
		}
		if (query.endDate) {
			conditions.push(lte(auditLogs.createdAt, new Date(query.endDate)));
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [totalResult] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(auditLogs)
			.where(whereClause);

		const rows = await this.db
			.select({
				id: auditLogs.id,
				actorId: auditLogs.actorId,
				actorName: users.name,
				actorEmail: users.email,
				action: auditLogs.action,
				targetType: auditLogs.targetType,
				targetId: auditLogs.targetId,
				metadata: auditLogs.metadata,
				ipAddress: auditLogs.ipAddress,
				createdAt: auditLogs.createdAt,
			})
			.from(auditLogs)
			.leftJoin(users, eq(auditLogs.actorId, users.id))
			.where(whereClause)
			.orderBy(desc(auditLogs.createdAt))
			.limit(limit)
			.offset(offset);

		const data: AuditLogEntry[] = rows.map((entry) => ({
			id: entry.id,
			actorId: entry.actorId,
			actorName: entry.actorName,
			actorEmail: entry.actorEmail,
			action: entry.action,
			targetType: entry.targetType,
			targetId: entry.targetId,
			targetLabel: null,
			metadata: (entry.metadata as Record<string, unknown>) ?? null,
			ipAddress: entry.ipAddress,
			createdAt: entry.createdAt.toISOString(),
		}));

		return createPaginatedResult(data, totalResult.count, page, limit);
	}

	// ===== Task 3.2 — User detail with activity timeline =====

	async getUserDetailFull(id: string): Promise<AdminUserDetailFull> {
		const base = await this.getUserDetail(id);

		// Get recent activity from user_events
		const activity = await this.db
			.select({
				id: userEvents.id,
				eventType: userEvents.eventType,
				metadata: userEvents.metadata,
				createdAt: userEvents.createdAt,
			})
			.from(userEvents)
			.where(eq(userEvents.userId, id))
			.orderBy(desc(userEvents.createdAt))
			.limit(50);

		// Get retro participation (distinct retros where user authored cards)
		const retroParticipation = await this.db
			.select({
				id: retrospectives.id,
				title: retrospectives.title,
				workspaceName: workspaces.name,
				createdAt: retrospectives.createdAt,
			})
			.from(cards)
			.innerJoin(retrospectives, eq(cards.retrospectiveId, retrospectives.id))
			.innerJoin(workspaces, eq(retrospectives.workspaceId, workspaces.id))
			.where(eq(cards.authorId, id))
			.groupBy(retrospectives.id, retrospectives.title, workspaces.name, retrospectives.createdAt)
			.orderBy(desc(retrospectives.createdAt))
			.limit(50);

		return {
			...base,
			recentActivity: activity.map((a) => ({
				id: a.id,
				eventType: a.eventType,
				metadata: (a.metadata as Record<string, unknown>) ?? null,
				createdAt: a.createdAt.toISOString(),
			})),
			retroParticipation: retroParticipation.map((r) => ({
				id: r.id,
				title: r.title,
				workspaceName: r.workspaceName,
				createdAt: r.createdAt.toISOString(),
			})),
		};
	}

	// ===== Task 3.3 — Daily stats pre-aggregation =====

	async aggregateDailyStats(dateStr?: string): Promise<void> {
		const targetDate = dateStr ?? new Date(Date.now() - 86400000).toISOString().slice(0, 10);

		const dayStart = new Date(`${targetDate}T00:00:00.000Z`);
		const dayEnd = new Date(`${targetDate}T23:59:59.999Z`);

		// Run all aggregation queries in parallel for better performance
		const [
			[newUsersResult],
			[activeUsersResult],
			[retrosResult],
			[cardsResult],
			[votesResult],
			[reactionsResult],
			[actionItemsCreatedResult],
			[actionItemsCompletedResult],
			[retrosCompletedResult],
			[workspacesCreatedResult],
			[signupEmailResult],
			[signupGoogleResult],
			[returningUsersResult],
		] = await Promise.all([
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(users)
				.where(
					and(
						eq(users.isAnonymous, false),
						gte(users.createdAt, dayStart),
						lte(users.createdAt, dayEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(and(gte(userEvents.createdAt, dayStart), lte(userEvents.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(retrospectives)
				.where(and(gte(retrospectives.createdAt, dayStart), lte(retrospectives.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(cards)
				.where(and(gte(cards.createdAt, dayStart), lte(cards.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(votes)
				.where(and(gte(votes.createdAt, dayStart), lte(votes.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(reactions)
				.where(and(gte(reactions.createdAt, dayStart), lte(reactions.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(actionItems)
				.where(and(gte(actionItems.createdAt, dayStart), lte(actionItems.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(actionItems)
				.where(
					and(
						eq(actionItems.status, 'done'),
						gte(actionItems.updatedAt, dayStart),
						lte(actionItems.updatedAt, dayEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(retrospectives)
				.where(
					and(
						eq(retrospectives.isCompleted, true),
						gte(retrospectives.updatedAt, dayStart),
						lte(retrospectives.updatedAt, dayEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(workspaces)
				.where(and(gte(workspaces.createdAt, dayStart), lte(workspaces.createdAt, dayEnd))),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(users)
				.where(
					and(
						eq(users.isAnonymous, false),
						sql`${users.googleId} IS NULL`,
						gte(users.createdAt, dayStart),
						lte(users.createdAt, dayEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(users)
				.where(
					and(
						eq(users.isAnonymous, false),
						sql`${users.googleId} IS NOT NULL`,
						gte(users.createdAt, dayStart),
						lte(users.createdAt, dayEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.innerJoin(users, eq(userEvents.userId, users.id))
				.where(
					and(
						gte(userEvents.createdAt, dayStart),
						lte(userEvents.createdAt, dayEnd),
						lte(users.createdAt, dayStart),
					),
				),
		]);

		const statsValues = {
			date: targetDate,
			newUsers: newUsersResult.count,
			activeUsers: activeUsersResult.count,
			retrosCreated: retrosResult.count,
			cardsCreated: cardsResult.count,
			votesCreated: votesResult.count,
			reactionsCreated: reactionsResult.count,
			actionItemsCreated: actionItemsCreatedResult.count,
			actionItemsCompleted: actionItemsCompletedResult.count,
			retrosCompleted: retrosCompletedResult.count,
			workspacesCreated: workspacesCreatedResult.count,
			signupCountEmail: signupEmailResult.count,
			signupCountGoogle: signupGoogleResult.count,
			returningUsers: returningUsersResult.count,
		};

		// Upsert daily stats (insert or update on conflict)
		await this.db.insert(dailyStats).values(statsValues).onConflictDoUpdate({
			target: dailyStats.date,
			set: statsValues,
		});

		this.logger.log(`Daily stats aggregated for ${targetDate}`);
	}

	async getDailyStats(days: number = 30) {
		const cacheKey = `dailyStats:${days}`;
		const cached = this.getCached<unknown>(cacheKey);
		if (cached) return cached;

		const result = await this.db
			.select()
			.from(dailyStats)
			.where(
				gte(
					dailyStats.date,
					sql`(CURRENT_DATE - ${sql.raw(`INTERVAL '${days} days'`)})::date::text`,
				),
			)
			.orderBy(asc(dailyStats.date));

		this.setCache(cacheKey, result, AdminService.CACHE_TTL_DAILY_STATS);
		return result;
	}

	// ===== Task 3.4 — GDPR data export =====

	async getGdprExport(userId: string): Promise<GdprDataExport> {
		const user = await this.db
			.select({
				id: users.id,
				name: users.name,
				email: users.email,
				isEmailVerified: users.isEmailVerified,
				createdAt: users.createdAt,
				updatedAt: users.updatedAt,
			})
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user[0]) {
			throw new NotFoundException('User not found');
		}

		const row = user[0];

		const userWorkspaces = await this.db
			.select({
				id: workspaces.id,
				name: workspaces.name,
				role: workspaceMembers.role,
				joinedAt: workspaceMembers.joinedAt,
			})
			.from(workspaceMembers)
			.innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
			.where(eq(workspaceMembers.userId, userId));

		const userRetros = await this.db
			.select({
				id: retrospectives.id,
				title: retrospectives.title,
				workspaceName: workspaces.name,
				createdAt: retrospectives.createdAt,
			})
			.from(cards)
			.innerJoin(retrospectives, eq(cards.retrospectiveId, retrospectives.id))
			.innerJoin(workspaces, eq(retrospectives.workspaceId, workspaces.id))
			.where(eq(cards.authorId, userId))
			.groupBy(retrospectives.id, retrospectives.title, workspaces.name, retrospectives.createdAt);

		const userCards = await this.db
			.select({
				id: cards.id,
				content: cards.content,
				columnId: cards.columnId,
				retrospectiveId: cards.retrospectiveId,
				createdAt: cards.createdAt,
			})
			.from(cards)
			.where(eq(cards.authorId, userId));

		const userVotes = await this.db
			.select({
				id: votes.id,
				cardId: votes.cardId,
				retrospectiveId: votes.retrospectiveId,
				createdAt: votes.createdAt,
			})
			.from(votes)
			.where(eq(votes.userId, userId));

		const userReactions = await this.db
			.select({
				id: reactions.id,
				cardId: reactions.cardId,
				emoji: reactions.emoji,
				createdAt: reactions.createdAt,
			})
			.from(reactions)
			.where(eq(reactions.userId, userId));

		const userActionItems = await this.db
			.select({
				id: actionItems.id,
				content: actionItems.content,
				status: actionItems.status,
				dueDate: actionItems.dueDate,
				retrospectiveId: actionItems.retrospectiveId,
				createdAt: actionItems.createdAt,
			})
			.from(actionItems)
			.where(eq(actionItems.assigneeId, userId));

		const activityLog = await this.db
			.select({
				id: userEvents.id,
				eventType: userEvents.eventType,
				metadata: userEvents.metadata,
				createdAt: userEvents.createdAt,
			})
			.from(userEvents)
			.where(eq(userEvents.userId, userId))
			.orderBy(desc(userEvents.createdAt));

		return {
			profile: {
				id: row.id,
				name: row.name,
				email: row.email,
				isEmailVerified: row.isEmailVerified,
				createdAt: row.createdAt.toISOString(),
				updatedAt: row.updatedAt.toISOString(),
			},
			workspaces: userWorkspaces.map((ws) => ({
				id: ws.id,
				name: ws.name,
				role: ws.role,
				joinedAt: ws.joinedAt.toISOString(),
			})),
			retrospectives: userRetros.map((r) => ({
				id: r.id,
				title: r.title,
				workspaceName: r.workspaceName,
				createdAt: r.createdAt.toISOString(),
			})),
			cards: userCards.map((c) => ({
				id: c.id,
				content: c.content,
				columnId: c.columnId,
				retrospectiveId: c.retrospectiveId,
				createdAt: c.createdAt.toISOString(),
			})),
			votes: userVotes.map((v) => ({
				id: v.id,
				cardId: v.cardId,
				retrospectiveId: v.retrospectiveId,
				createdAt: v.createdAt.toISOString(),
			})),
			reactions: userReactions.map((r) => ({
				id: r.id,
				cardId: r.cardId,
				emoji: r.emoji,
				createdAt: r.createdAt.toISOString(),
			})),
			actionItems: userActionItems.map((ai) => ({
				id: ai.id,
				content: ai.content,
				status: ai.status,
				dueDate: ai.dueDate?.toISOString() ?? null,
				retrospectiveId: ai.retrospectiveId,
				createdAt: ai.createdAt.toISOString(),
			})),
			activityLog: activityLog.map((a) => ({
				id: a.id,
				eventType: a.eventType,
				metadata: (a.metadata as Record<string, unknown>) ?? null,
				createdAt: a.createdAt.toISOString(),
			})),
		};
	}

	// ===== Task 4.7 — Maintenance mode audit logging =====

	logMaintenanceToggle(
		enabled: boolean,
		actorId: string,
		ipAddress?: string,
		message?: string,
	): void {
		void this.auditLogService.log({
			actorId,
			action: enabled ? 'system.maintenance_enabled' : 'system.maintenance_disabled',
			targetType: 'system',
			metadata: { enabled, message },
			ipAddress,
		});
	}

	// ===== Task 3.5 — user_events cleanup =====

	async cleanupOldEvents(retentionDays: number = 90): Promise<number> {
		const cutoff = new Date(Date.now() - retentionDays * 86400000);

		const result = await this.db
			.delete(userEvents)
			.where(lte(userEvents.createdAt, cutoff))
			.returning({ id: userEvents.id });

		const deleted = result.length;
		this.logger.log(`Cleaned up ${deleted} user events older than ${retentionDays} days`);
		return deleted;
	}

	// ===== Task 3.6 — Anomaly detection =====

	async getAnomalies(): Promise<AnomalyAlert[]> {
		const cached = this.getCached<AnomalyAlert[]>('anomalies');
		if (cached) return cached;

		const alerts: AnomalyAlert[] = [];
		const now = new Date().toISOString();

		// 1. Failed login spikes (last 1 hour vs average)
		const [failedLoginsLastHour] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(userEvents)
			.where(
				and(
					eq(userEvents.eventType, 'login_failed'),
					gte(userEvents.createdAt, sql`NOW() - INTERVAL '1 hour'`),
				),
			);

		const [failedLoginsAvgHourly] = await this.db
			.select({
				avg: sql<number>`coalesce(
					count(*)::float / nullif(
						extract(epoch from (NOW() - min(${userEvents.createdAt}))) / 3600,
						0
					),
					0
				)::float`,
			})
			.from(userEvents)
			.where(
				and(
					eq(userEvents.eventType, 'login_failed'),
					gte(userEvents.createdAt, sql`NOW() - INTERVAL '7 days'`),
				),
			);

		const failedThreshold = Math.max(Math.ceil(failedLoginsAvgHourly.avg * 3), 10);
		if (failedLoginsLastHour.count > failedThreshold) {
			alerts.push({
				type: 'failed_login_spike',
				severity: failedLoginsLastHour.count > failedThreshold * 2 ? 'high' : 'medium',
				description: `${failedLoginsLastHour.count} failed login attempts in the last hour (avg: ${Math.round(failedLoginsAvgHourly.avg)}/hr)`,
				count: failedLoginsLastHour.count,
				threshold: failedThreshold,
				period: '1 hour',
				detectedAt: now,
			});
		}

		// 2. Rate limit clusters — high event volume from single users (last hour)
		const highActivityUsers = await this.db
			.select({
				userId: userEvents.userId,
				count: sql<number>`count(*)::int`,
			})
			.from(userEvents)
			.where(gte(userEvents.createdAt, sql`NOW() - INTERVAL '1 hour'`))
			.groupBy(userEvents.userId)
			.having(sql`count(*) > 100`)
			.limit(10);

		for (const highUser of highActivityUsers) {
			if (!highUser.userId) continue;
			alerts.push({
				type: 'rate_limit_cluster',
				severity: highUser.count > 500 ? 'high' : highUser.count > 200 ? 'medium' : 'low',
				description: `User generated ${highUser.count} events in the last hour`,
				count: highUser.count,
				threshold: 100,
				period: '1 hour',
				detectedAt: now,
				details: { userId: highUser.userId },
			});
		}

		// 3. Unusual activity — spike in total events (last hour vs 7-day avg)
		const [totalEventsLastHour] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(userEvents)
			.where(gte(userEvents.createdAt, sql`NOW() - INTERVAL '1 hour'`));

		const [avgEventsHourly] = await this.db
			.select({
				avg: sql<number>`coalesce(
					count(*)::float / nullif(
						extract(epoch from (NOW() - min(${userEvents.createdAt}))) / 3600,
						0
					),
					0
				)::float`,
			})
			.from(userEvents)
			.where(gte(userEvents.createdAt, sql`NOW() - INTERVAL '7 days'`));

		const activityThreshold = Math.max(Math.ceil(avgEventsHourly.avg * 3), 50);
		if (totalEventsLastHour.count > activityThreshold) {
			alerts.push({
				type: 'unusual_activity',
				severity: totalEventsLastHour.count > activityThreshold * 2 ? 'high' : 'medium',
				description: `${totalEventsLastHour.count} total events in the last hour (avg: ${Math.round(avgEventsHourly.avg)}/hr)`,
				count: totalEventsLastHour.count,
				threshold: activityThreshold,
				period: '1 hour',
				detectedAt: now,
			});
		}

		// === Phase 4 — Enhanced anomaly checks ===

		// 4. DAU drop > 30% from 7-day average
		const [todayDau] = await this.db
			.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
			.from(userEvents)
			.where(gte(userEvents.createdAt, sql`current_date`));

		const [avgDau7d] = await this.db
			.select({
				avg: sql<number>`coalesce(avg(daily_count), 0)::float`,
			})
			.from(
				sql`(
					SELECT count(distinct ${userEvents.userId})::int AS daily_count
					FROM ${userEvents}
					WHERE ${userEvents.createdAt} >= current_date - interval '7 days'
					AND ${userEvents.createdAt} < current_date
					GROUP BY date_trunc('day', ${userEvents.createdAt})::date
				) AS daily_dau`,
			);

		const avgDauValue = avgDau7d.avg;
		if (avgDauValue > 0 && todayDau.count < avgDauValue * 0.7) {
			alerts.push({
				type: 'dau_drop',
				severity: todayDau.count < avgDauValue * 0.5 ? 'high' : 'medium',
				description: `DAU today (${todayDau.count}) is ${Math.round((1 - todayDau.count / avgDauValue) * 100)}% below 7-day avg (${Math.round(avgDauValue)})`,
				count: todayDau.count,
				threshold: Math.round(avgDauValue * 0.7),
				period: '24 hours',
				detectedAt: now,
			});
		}

		// 5. Signup drop > 50% from 7-day average
		const [todaySignups] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(users)
			.where(and(eq(users.isAnonymous, false), gte(users.createdAt, sql`current_date`)));

		const [avgSignups7d] = await this.db
			.select({
				avg: sql<number>`coalesce(avg(daily_count), 0)::float`,
			})
			.from(
				sql`(
					SELECT count(*)::int AS daily_count
					FROM ${users}
					WHERE ${users.isAnonymous} = false
					AND ${users.createdAt} >= current_date - interval '7 days'
					AND ${users.createdAt} < current_date
					GROUP BY date_trunc('day', ${users.createdAt})::date
				) AS daily_signups`,
			);

		const avgSignupValue = avgSignups7d.avg;
		if (avgSignupValue > 0 && todaySignups.count < avgSignupValue * 0.5) {
			alerts.push({
				type: 'signup_drop',
				severity: todaySignups.count === 0 ? 'high' : 'medium',
				description: `Signups today (${todaySignups.count}) are ${Math.round((1 - todaySignups.count / avgSignupValue) * 100)}% below 7-day avg (${Math.round(avgSignupValue)})`,
				count: todaySignups.count,
				threshold: Math.round(avgSignupValue * 0.5),
				period: '24 hours',
				detectedAt: now,
			});
		}

		// 6. Zero signups for 24 hours
		const [signupsLast24h] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(users)
			.where(
				and(eq(users.isAnonymous, false), gte(users.createdAt, sql`NOW() - INTERVAL '24 hours'`)),
			);

		if (signupsLast24h.count === 0) {
			alerts.push({
				type: 'zero_signups',
				severity: 'high',
				description: 'No new signups in the last 24 hours',
				count: 0,
				threshold: 1,
				period: '24 hours',
				detectedAt: now,
			});
		}

		// 7. Feature usage anomaly — retro creation deviates > 2 StdDev from 30-day average
		const featureStats = await this.db.execute<{
			avg_daily: number;
			stddev_daily: number;
		}>(sql`
			SELECT
				coalesce(avg(daily_count), 0)::float AS avg_daily,
				coalesce(stddev_pop(daily_count), 0)::float AS stddev_daily
			FROM (
				SELECT count(*)::int AS daily_count
				FROM ${retrospectives}
				WHERE ${retrospectives.createdAt} >= current_date - interval '30 days'
				AND ${retrospectives.createdAt} < current_date
				GROUP BY date_trunc('day', ${retrospectives.createdAt})::date
			) AS daily_retros
		`);

		const featureRow = featureStats.rows[0];
		if (featureRow && featureRow.stddev_daily > 0) {
			const [todayRetros] = await this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(retrospectives)
				.where(gte(retrospectives.createdAt, sql`current_date`));

			const deviation = Math.abs(todayRetros.count - featureRow.avg_daily);
			if (deviation > 2 * featureRow.stddev_daily) {
				const direction = todayRetros.count > featureRow.avg_daily ? 'above' : 'below';
				alerts.push({
					type: 'feature_usage_anomaly',
					severity: deviation > 3 * featureRow.stddev_daily ? 'high' : 'medium',
					description: `Retro creation today (${todayRetros.count}) is ${Math.round(deviation / featureRow.stddev_daily)}σ ${direction} the 30-day avg (${Math.round(featureRow.avg_daily)})`,
					count: todayRetros.count,
					threshold: Math.round(featureRow.avg_daily + 2 * featureRow.stddev_daily),
					period: '24 hours',
					detectedAt: now,
					details: {
						feature: 'retro_creation',
						average: Math.round(featureRow.avg_daily * 100) / 100,
						stddev: Math.round(featureRow.stddev_daily * 100) / 100,
					},
				});
			}
		}

		this.setCache('anomalies', alerts, AdminService.CACHE_TTL_ANOMALIES);
		return alerts;
	}
}
