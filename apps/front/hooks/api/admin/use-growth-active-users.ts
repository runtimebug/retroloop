import useSWR from 'swr';
import type { GrowthActiveUsers, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthActiveUsers(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthActiveUsers, Error>(
		['growth-active-users', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthActiveUsers(params),
		{ revalidateOnFocus: false, dedupingInterval: 30000, refreshInterval },
	);

	return { activeUsers: data, isLoading, error, mutate };
}
