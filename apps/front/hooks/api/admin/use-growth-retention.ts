import useSWR from 'swr';
import type { GrowthRetention, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthRetention(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthRetention, Error>(
		['growth-retention', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthRetention(params),
		{ revalidateOnFocus: false, dedupingInterval: 120000, refreshInterval },
	);

	return { retention: data, isLoading, error, mutate };
}
