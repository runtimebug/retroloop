// ===== Growth Analytics Types (Phase 1) =====

/** Time-series data point with date and numeric value */
export interface TimeSeriesPoint {
	date: string;
	value: number;
}

/** Query parameters common to all growth endpoints */
export interface GrowthQueryParams {
	period?: '7d' | '30d' | '90d' | '6m' | '1y' | 'all';
	granularity?: 'day' | 'week' | 'month';
	startDate?: string;
	endDate?: string;
}

/** Signup trends response */
export interface GrowthSignups {
	daily: TimeSeriesPoint[];
	weekly: TimeSeriesPoint[];
	monthly: TimeSeriesPoint[];
	cumulative: TimeSeriesPoint[];
	byMethod: {
		email: number;
		google: number;
	};
	total: number;
}

/** Active users response with DAU/WAU/MAU trends */
export interface GrowthActiveUsers {
	dau: TimeSeriesPoint[];
	wau: TimeSeriesPoint[];
	mau: TimeSeriesPoint[];
	stickiness: TimeSeriesPoint[];
	current: {
		dau: number;
		wau: number;
		mau: number;
		stickiness: number;
	};
}

/** Session analytics response */
export interface GrowthSessions {
	avgDuration: number;
	medianDuration: number;
	totalSessions: number;
	activeSessions: number;
	sessionsByDay: TimeSeriesPoint[];
}

// ===== Growth Analytics Types (Phase 2) =====

/** Single cohort row in the retention matrix */
export interface RetentionCohort {
	cohortWeek: string;
	cohortSize: number;
	day1: number;
	day7: number;
	day30: number;
	day1Rate: number;
	day7Rate: number;
	day30Rate: number;
}

/** Retention analytics response */
export interface GrowthRetention {
	cohorts: RetentionCohort[];
}

/** Conversion funnel step */
export interface FunnelStep {
	name: string;
	count: number;
	rate: number;
}

/** Conversion funnel response */
export interface GrowthFunnel {
	steps: FunnelStep[];
}

/** Feature adoption entry */
export interface FeatureAdoption {
	name: string;
	adoptionRate: number;
	usageCount: number;
	totalRetros: number;
}

/** Feature adoption response */
export interface GrowthFeatures {
	features: FeatureAdoption[];
}

/** Churn analytics response */
export interface GrowthChurn {
	rate: number;
	churned: number;
	atRisk: number;
	total: number;
	byPeriod: TimeSeriesPoint[];
}
