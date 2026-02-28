import useSWR from 'swr';
import type { GrowthFunnel, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthFunnel(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthFunnel, Error>(
		['growth-funnel', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthFunnel(params),
		{ revalidateOnFocus: false, dedupingInterval: 60000, refreshInterval },
	);

	return { funnel: data, isLoading, error, mutate };
}
