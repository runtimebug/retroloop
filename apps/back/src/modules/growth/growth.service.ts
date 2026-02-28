import { Inject, Injectable, Logger } from '@nestjs/common';
import { sql, eq, and, gte, lte, asc } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';
import {
	users,
	userEvents,
	sessions,
	retrospectives,
	workspaceMembers,
	cards,
	weeklyStats,
} from '../../database/schema';
import type {
	GrowthSignups,
	GrowthActiveUsers,
	GrowthSessions,
	GrowthRetention,
	GrowthFunnel,
	GrowthFeatures,
	GrowthChurn,
	TimeSeriesPoint,
} from '@retro/shared-types';
import { GrowthCacheService } from './growth-cache.service';

@Injectable()
export class GrowthService {
	private readonly logger = new Logger(GrowthService.name);

	private static readonly CACHE_TTL_SIGNUPS = 15 * 60 * 1000;
	private static readonly CACHE_TTL_ACTIVE_USERS = 5 * 60 * 1000;
	private static readonly CACHE_TTL_SESSIONS = 15 * 60 * 1000;
	private static readonly CACHE_TTL_RETENTION = 60 * 60 * 1000;
	private static readonly CACHE_TTL_FEATURES = 15 * 60 * 1000;
	private static readonly CACHE_TTL_FUNNEL = 15 * 60 * 1000;
	private static readonly CACHE_TTL_CHURN = 60 * 60 * 1000;

	constructor(
		@Inject(DATABASE_CONNECTION) private db: DrizzleDB,
		private readonly cacheService: GrowthCacheService,
	) {}

	private getCached<T>(key: string): T | null {
		return this.cacheService.get<T>(key);
	}

	private setCache<T>(key: string, data: T, ttlMs: number): void {
		this.cacheService.set(key, data, ttlMs);
	}

	/** Resolve period string to number of days */
	private resolvePeriodDays(period?: string): number {
		switch (period) {
			case '7d':
				return 7;
			case '30d':
				return 30;
			case '90d':
				return 90;
			case '6m':
				return 180;
			case '1y':
				return 365;
			case 'all':
				return 3650;
			default:
				return 30;
		}
	}

	/** Build date range conditions for a given timestamp column */
	private buildDateRange(
		column: Parameters<typeof gte>[0],
		period?: string,
		startDate?: string,
		endDate?: string,
	) {
		const conditions = [];
		if (startDate) {
			conditions.push(gte(column, new Date(startDate)));
		} else {
			const days = this.resolvePeriodDays(period);
			conditions.push(
				gte(column, sql`NOW() - ${sql.raw(`INTERVAL '${days} days'`)}` as unknown as Date),
			);
		}
		if (endDate) {
			conditions.push(lte(column, new Date(endDate)));
		}
		return conditions;
	}

	// ===== Signup Trends =====

	async getSignups(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthSignups> {
		const cacheKey = `signups:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthSignups>(cacheKey);
		if (cached) return cached;

		const dateConditions = this.buildDateRange(
			users.createdAt,
			params.period,
			params.startDate,
			params.endDate,
		);
		const baseWhere = and(eq(users.isAnonymous, false), ...dateConditions);

		const [daily, weekly, monthly, methodBreakdown, [totalResult]] = await Promise.all([
			// Daily signups
			this.db
				.select({
					date: sql<string>`date_trunc('day', ${users.createdAt})::date::text`,
					value: sql<number>`count(*)::int`,
				})
				.from(users)
				.where(baseWhere)
				.groupBy(sql`date_trunc('day', ${users.createdAt})::date`)
				.orderBy(asc(sql`date_trunc('day', ${users.createdAt})::date`)),

			// Weekly signups
			this.db
				.select({
					date: sql<string>`date_trunc('week', ${users.createdAt})::date::text`,
					value: sql<number>`count(*)::int`,
				})
				.from(users)
				.where(baseWhere)
				.groupBy(sql`date_trunc('week', ${users.createdAt})::date`)
				.orderBy(asc(sql`date_trunc('week', ${users.createdAt})::date`)),

			// Monthly signups
			this.db
				.select({
					date: sql<string>`date_trunc('month', ${users.createdAt})::date::text`,
					value: sql<number>`count(*)::int`,
				})
				.from(users)
				.where(baseWhere)
				.groupBy(sql`date_trunc('month', ${users.createdAt})::date`)
				.orderBy(asc(sql`date_trunc('month', ${users.createdAt})::date`)),

			// Email vs Google breakdown
			this.db
				.select({
					email: sql<number>`count(*) filter (where ${users.googleId} is null)::int`,
					google: sql<number>`count(*) filter (where ${users.googleId} is not null)::int`,
				})
				.from(users)
				.where(baseWhere),

			// Total count
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(users)
				.where(baseWhere),
		]);

		// Build cumulative series from daily data
		let runningTotal = 0;
		const cumulative: TimeSeriesPoint[] = daily.map((d) => {
			runningTotal += d.value;
			return { date: d.date, value: runningTotal };
		});

		const result: GrowthSignups = {
			daily,
			weekly,
			monthly,
			cumulative,
			byMethod: {
				email: methodBreakdown[0]?.email ?? 0,
				google: methodBreakdown[0]?.google ?? 0,
			},
			total: totalResult.count,
		};

		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_SIGNUPS);
		return result;
	}

	// ===== Active Users (DAU/WAU/MAU) =====

	async getActiveUsers(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthActiveUsers> {
		const cacheKey = `activeUsers:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthActiveUsers>(cacheKey);
		if (cached) return cached;

		const days = params.startDate
			? Math.ceil((Date.now() - new Date(params.startDate).getTime()) / 86400000)
			: this.resolvePeriodDays(params.period);

		// Get DAU for each day in the range
		const dau = await this.db
			.select({
				date: sql<string>`d::date::text`,
				value: sql<number>`coalesce((
					select count(distinct ${userEvents.userId})::int
					from ${userEvents}
					where ${userEvents.createdAt} >= d
					  and ${userEvents.createdAt} < d + interval '1 day'
				), 0)`,
			})
			.from(
				sql`generate_series(
				(current_date - ${sql.raw(`interval '${Math.min(days, 365)} days'`)})::date,
				current_date,
				'1 day'::interval
			) as d`,
			)
			.orderBy(asc(sql`d`));

		// Get WAU for each day (rolling 7-day window)
		const wau = await this.db
			.select({
				date: sql<string>`d::date::text`,
				value: sql<number>`coalesce((
					select count(distinct ${userEvents.userId})::int
					from ${userEvents}
					where ${userEvents.createdAt} >= d - interval '6 days'
					  and ${userEvents.createdAt} < d + interval '1 day'
				), 0)`,
			})
			.from(
				sql`generate_series(
				(current_date - ${sql.raw(`interval '${Math.min(days, 365)} days'`)})::date,
				current_date,
				'7 days'::interval
			) as d`,
			)
			.orderBy(asc(sql`d`));

		// Get MAU for each day (rolling 30-day window)
		const mau = await this.db
			.select({
				date: sql<string>`d::date::text`,
				value: sql<number>`coalesce((
					select count(distinct ${userEvents.userId})::int
					from ${userEvents}
					where ${userEvents.createdAt} >= d - interval '29 days'
					  and ${userEvents.createdAt} < d + interval '1 day'
				), 0)`,
			})
			.from(
				sql`generate_series(
				(current_date - ${sql.raw(`interval '${Math.min(days, 365)} days'`)})::date,
				current_date,
				'30 days'::interval
			) as d`,
			)
			.orderBy(asc(sql`d`));

		// Current DAU/WAU/MAU
		const [[currentDau], [currentWau], [currentMau]] = await Promise.all([
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(gte(userEvents.createdAt, sql`current_date`)),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(gte(userEvents.createdAt, sql`current_date - interval '6 days'`)),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(gte(userEvents.createdAt, sql`current_date - interval '29 days'`)),
		]);

		const currentStickiness =
			currentMau.count > 0 ? Math.round((currentDau.count / currentMau.count) * 10000) / 100 : 0;

		// Calculate stickiness per day (DAU/MAU ratio as percentage)
		const mauMap = new Map<string, number>();
		for (const m of mau) {
			mauMap.set(m.date, m.value);
		}

		// Use weekly stickiness points for cleaner data
		const stickiness: TimeSeriesPoint[] = wau.map((w) => {
			// Find nearest MAU value
			const mauValue = mauMap.get(w.date) ?? currentMau.count;
			const ratio = mauValue > 0 ? Math.round((w.value / mauValue) * 10000) / 100 : 0;
			return { date: w.date, value: ratio };
		});

		const result: GrowthActiveUsers = {
			dau,
			wau,
			mau,
			stickiness,
			current: {
				dau: currentDau.count,
				wau: currentWau.count,
				mau: currentMau.count,
				stickiness: currentStickiness,
			},
		};

		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_ACTIVE_USERS);
		return result;
	}

	// ===== Session Analytics =====

	async getSessions(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthSessions> {
		const cacheKey = `sessions:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthSessions>(cacheKey);
		if (cached) return cached;

		const dateConditions = this.buildDateRange(
			sessions.startedAt,
			params.period,
			params.startDate,
			params.endDate,
		);

		const [stats, activeSessions, sessionsByDay] = await Promise.all([
			// Avg and median duration
			this.db
				.select({
					avgDuration: sql<number>`coalesce(avg(${sessions.durationSeconds}), 0)::int`,
					medianDuration: sql<number>`coalesce(percentile_cont(0.5) within group (order by ${sessions.durationSeconds}), 0)::int`,
					totalSessions: sql<number>`count(*)::int`,
				})
				.from(sessions)
				.where(and(...dateConditions, sql`${sessions.durationSeconds} is not null`)),

			// Active sessions count
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(sessions)
				.where(eq(sessions.isActive, true)),

			// Sessions per day
			this.db
				.select({
					date: sql<string>`date_trunc('day', ${sessions.startedAt})::date::text`,
					value: sql<number>`count(*)::int`,
				})
				.from(sessions)
				.where(and(...dateConditions))
				.groupBy(sql`date_trunc('day', ${sessions.startedAt})::date`)
				.orderBy(asc(sql`date_trunc('day', ${sessions.startedAt})::date`)),
		]);

		const result: GrowthSessions = {
			avgDuration: stats[0]?.avgDuration ?? 0,
			medianDuration: stats[0]?.medianDuration ?? 0,
			totalSessions: stats[0]?.totalSessions ?? 0,
			activeSessions: activeSessions[0]?.count ?? 0,
			sessionsByDay,
		};

		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_SESSIONS);
		return result;
	}

	// ===== Retention Cohort Analysis (Task 2.1) =====

	async getRetention(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthRetention> {
		const cacheKey = `retention:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthRetention>(cacheKey);
		if (cached) return cached;

		// Query the pre-materialized retention_cohorts view (refreshed every Monday at 2 AM)
		// instead of running the expensive O(users × events) correlated subquery inline.
		const rows = await this.db.execute<{
			cohort_week: string;
			cohort_size: number;
			retained_day_1: number;
			retained_day_7: number;
			retained_day_30: number;
		}>(sql`
			SELECT
				cohort_week::text,
				cohort_size,
				retained_day_1,
				retained_day_7,
				retained_day_30
			FROM retention_cohorts
			WHERE cohort_week >= ${params.startDate ? new Date(params.startDate) : sql`NOW() - ${sql.raw(`INTERVAL '${this.resolvePeriodDays(params.period)} days'`)}`}
			${params.endDate ? sql`AND cohort_week <= ${new Date(params.endDate)}` : sql``}
			ORDER BY cohort_week
		`);

		const cohorts = rows.rows.map((row) => ({
			cohortWeek: row.cohort_week,
			cohortSize: row.cohort_size,
			day1: row.retained_day_1,
			day7: row.retained_day_7,
			day30: row.retained_day_30,
			day1Rate:
				row.cohort_size > 0 ? Math.round((row.retained_day_1 / row.cohort_size) * 10000) / 100 : 0,
			day7Rate:
				row.cohort_size > 0 ? Math.round((row.retained_day_7 / row.cohort_size) * 10000) / 100 : 0,
			day30Rate:
				row.cohort_size > 0 ? Math.round((row.retained_day_30 / row.cohort_size) * 10000) / 100 : 0,
		}));

		const result: GrowthRetention = { cohorts };
		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_RETENTION);
		return result;
	}

	// ===== Feature Adoption (Task 2.3) =====

	async getFeatures(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthFeatures> {
		const cacheKey = `features:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthFeatures>(cacheKey);
		if (cached) return cached;

		const dateConditions = this.buildDateRange(
			retrospectives.createdAt,
			params.period,
			params.startDate,
			params.endDate,
		);

		const [totalRetrosResult] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(retrospectives)
			.where(and(...dateConditions));

		const totalRetros = totalRetrosResult.count;

		const featureRows = await this.db
			.select({
				blindVoting: sql<number>`count(*) filter (where ${retrospectives.isBlindVoting} = true)::int`,
				reactions: sql<number>`count(*) filter (where ${retrospectives.enableReactions} = true)::int`,
				participantTimers: sql<number>`count(*) filter (where ${retrospectives.allowParticipantTimers} = true)::int`,
				searchFilter: sql<number>`count(*) filter (where ${retrospectives.enableSearchFilter} = true)::int`,
				publicRetro: sql<number>`count(*) filter (where ${retrospectives.isPublic} = true)::int`,
			})
			.from(retrospectives)
			.where(and(...dateConditions));

		const row = featureRows[0];
		const featureMap: Record<string, number> = {
			'Blind Voting': row?.blindVoting ?? 0,
			Reactions: row?.reactions ?? 0,
			'Participant Timers': row?.participantTimers ?? 0,
			'Search & Filter': row?.searchFilter ?? 0,
			'Public Retro': row?.publicRetro ?? 0,
		};

		const features = Object.entries(featureMap)
			.map(([name, usageCount]) => ({
				name,
				usageCount,
				totalRetros,
				adoptionRate: totalRetros > 0 ? Math.round((usageCount / totalRetros) * 10000) / 100 : 0,
			}))
			.sort((a, b) => b.adoptionRate - a.adoptionRate);

		const result: GrowthFeatures = { features };
		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_FEATURES);
		return result;
	}

	// ===== Conversion Funnel (Task 2.4) =====

	async getFunnel(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthFunnel> {
		const cacheKey = `funnel:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthFunnel>(cacheKey);
		if (cached) return cached;

		const dateConditions = this.buildDateRange(
			users.createdAt,
			params.period,
			params.startDate,
			params.endDate,
		);

		// Step 1: Total signups
		const [signupResult] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(users)
			.where(and(eq(users.isAnonymous, false), ...dateConditions));

		// Step 2: Users who created or joined a workspace
		const [workspaceResult] = await this.db
			.select({
				count: sql<number>`count(distinct ${workspaceMembers.userId})::int`,
			})
			.from(workspaceMembers)
			.innerJoin(users, eq(workspaceMembers.userId, users.id))
			.where(and(eq(users.isAnonymous, false), ...dateConditions));

		// Step 3: Users who created a retro (as facilitator)
		const [retroResult] = await this.db
			.select({
				count: sql<number>`count(distinct ${retrospectives.facilitatorId})::int`,
			})
			.from(retrospectives)
			.innerJoin(users, eq(retrospectives.facilitatorId, users.id))
			.where(and(eq(users.isAnonymous, false), ...dateConditions));

		// Step 4: Users who created a card
		const [cardResult] = await this.db
			.select({
				count: sql<number>`count(distinct ${cards.authorId})::int`,
			})
			.from(cards)
			.innerJoin(users, eq(cards.authorId, users.id))
			.where(and(eq(users.isAnonymous, false), ...dateConditions));

		const total = signupResult.count;
		const steps = [
			{
				name: 'Signed Up',
				count: total,
				rate: 100,
			},
			{
				name: 'Joined Workspace',
				count: workspaceResult.count,
				rate: total > 0 ? Math.round((workspaceResult.count / total) * 10000) / 100 : 0,
			},
			{
				name: 'Created Retro',
				count: retroResult.count,
				rate: total > 0 ? Math.round((retroResult.count / total) * 10000) / 100 : 0,
			},
			{
				name: 'Created Card',
				count: cardResult.count,
				rate: total > 0 ? Math.round((cardResult.count / total) * 10000) / 100 : 0,
			},
		];

		const result: GrowthFunnel = { steps };
		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_FUNNEL);
		return result;
	}

	// ===== Churn Detection (Task 2.5) =====

	async getChurn(params: {
		period?: string;
		startDate?: string;
		endDate?: string;
	}): Promise<GrowthChurn> {
		const cacheKey = `churn:${params.period ?? ''}:${params.startDate ?? ''}:${params.endDate ?? ''}`;
		const cached = this.getCached<GrowthChurn>(cacheKey);
		if (cached) return cached;

		// Total non-anonymous users
		const [totalResult] = await this.db
			.select({ count: sql<number>`count(*)::int` })
			.from(users)
			.where(eq(users.isAnonymous, false));

		// Churned: no events in 30+ days
		const churnedResult = await this.db.execute<{ count: number }>(sql`
			SELECT count(*)::int AS count
			FROM users u
			WHERE u.is_anonymous = false
			AND NOT EXISTS (
				SELECT 1 FROM user_events ue
				WHERE ue.user_id = u.id
				AND ue.created_at >= NOW() - INTERVAL '30 days'
			)
			AND u.created_at < NOW() - INTERVAL '30 days'
		`);

		// At risk: no events in 14-30 days
		const atRiskResult = await this.db.execute<{ count: number }>(sql`
			SELECT count(*)::int AS count
			FROM users u
			WHERE u.is_anonymous = false
			AND NOT EXISTS (
				SELECT 1 FROM user_events ue
				WHERE ue.user_id = u.id
				AND ue.created_at >= NOW() - INTERVAL '14 days'
			)
			AND EXISTS (
				SELECT 1 FROM user_events ue
				WHERE ue.user_id = u.id
				AND ue.created_at >= NOW() - INTERVAL '30 days'
			)
			AND u.created_at < NOW() - INTERVAL '14 days'
		`);

		const churned = churnedResult.rows[0]?.count ?? 0;
		const atRisk = atRiskResult.rows[0]?.count ?? 0;
		const total = totalResult.count;
		const eligibleUsers = total > 0 ? total : 1;
		const rate = Math.round((churned / eligibleUsers) * 10000) / 100;

		// Churn by week (users who became inactive each week)
		const days = this.resolvePeriodDays(params.period);
		const churnByWeek = await this.db.execute<{
			week: string;
			value: number;
		}>(sql`
			SELECT
				date_trunc('week', last_event)::date::text AS week,
				count(*)::int AS value
			FROM (
				SELECT ue.user_id, max(ue.created_at) AS last_event
				FROM user_events ue
				INNER JOIN users u ON u.id = ue.user_id
				WHERE u.is_anonymous = false
				GROUP BY ue.user_id
				HAVING max(ue.created_at) < NOW() - INTERVAL '30 days'
				AND max(ue.created_at) >= NOW() - ${sql.raw(`INTERVAL '${Math.min(days, 365)} days'`)}
			) AS churned_users
			GROUP BY date_trunc('week', last_event)::date
			ORDER BY week
		`);

		const byPeriod: TimeSeriesPoint[] = churnByWeek.rows.map((row) => ({
			date: row.week,
			value: row.value,
		}));

		const result: GrowthChurn = { rate, churned, atRisk, total, byPeriod };
		void this.setCache(cacheKey, result, GrowthService.CACHE_TTL_CHURN);
		return result;
	}

	// ===== Weekly Stats Aggregation (Task 2.9) =====

	async aggregateWeeklyStats(weekStartStr?: string): Promise<void> {
		// Default: previous week (Monday to Sunday)
		const targetWeekStart =
			weekStartStr ??
			new Date(Date.now() - 7 * 86400000 - ((new Date().getDay() + 6) % 7) * 86400000)
				.toISOString()
				.slice(0, 10);

		const weekStart = new Date(`${targetWeekStart}T00:00:00.000Z`);
		const weekEnd = new Date(weekStart.getTime() + 7 * 86400000 - 1);

		const [
			[newUsersResult],
			[activeUsersResult],
			[returningUsersResult],
			[retrosCreatedResult],
			[retrosCompletedResult],
			[cardsCreatedResult],
			[votesCreatedResult],
		] = await Promise.all([
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(users)
				.where(
					and(
						eq(users.isAnonymous, false),
						gte(users.createdAt, weekStart),
						lte(users.createdAt, weekEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.where(and(gte(userEvents.createdAt, weekStart), lte(userEvents.createdAt, weekEnd))),
			this.db
				.select({ count: sql<number>`count(distinct ${userEvents.userId})::int` })
				.from(userEvents)
				.innerJoin(users, eq(userEvents.userId, users.id))
				.where(
					and(
						gte(userEvents.createdAt, weekStart),
						lte(userEvents.createdAt, weekEnd),
						lte(users.createdAt, weekStart),
					),
				),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(retrospectives)
				.where(
					and(gte(retrospectives.createdAt, weekStart), lte(retrospectives.createdAt, weekEnd)),
				),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(retrospectives)
				.where(
					and(
						eq(retrospectives.isCompleted, true),
						gte(retrospectives.updatedAt, weekStart),
						lte(retrospectives.updatedAt, weekEnd),
					),
				),
			this.db
				.select({ count: sql<number>`count(*)::int` })
				.from(cards)
				.where(and(gte(cards.createdAt, weekStart), lte(cards.createdAt, weekEnd))),
			this.db
				.select({
					count: sql<number>`count(*)::int`,
				})
				.from(sql`votes`)
				.where(and(gte(sql`created_at`, weekStart), lte(sql`created_at`, weekEnd))),
		]);

		const statsValues = {
			weekStart: targetWeekStart,
			newUsers: newUsersResult.count,
			activeUsers: activeUsersResult.count,
			returningUsers: returningUsersResult.count,
			retrosCreated: retrosCreatedResult.count,
			retrosCompleted: retrosCompletedResult.count,
			cardsCreated: cardsCreatedResult.count,
			votesCreated: votesCreatedResult.count,
		};

		await this.db.insert(weeklyStats).values(statsValues).onConflictDoUpdate({
			target: weeklyStats.weekStart,
			set: statsValues,
		});

		this.logger.log(`Weekly stats aggregated for week starting ${targetWeekStart}`);
	}
}
