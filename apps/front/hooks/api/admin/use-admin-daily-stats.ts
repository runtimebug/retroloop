import useSWR from 'swr';
import type { DailyStatsEntry } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminDailyStats(days?: number) {
	const { data, error, isLoading, mutate } = useSWR<DailyStatsEntry[], Error>(
		['admin-daily-stats', days ?? 30],
		() => apiClient.getAdminDailyStats(days),
		{ revalidateOnFocus: false, dedupingInterval: 60000 },
	);

	return { dailyStats: data, isLoading, error, mutate };
}
