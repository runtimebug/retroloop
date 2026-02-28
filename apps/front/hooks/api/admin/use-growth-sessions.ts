import useSWR from 'swr';
import type { GrowthSessions, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthSessions(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthSessions, Error>(
		['growth-sessions', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthSessions(params),
		{ revalidateOnFocus: false, dedupingInterval: 60000, refreshInterval },
	);

	return { sessions: data, isLoading, error, mutate };
}
