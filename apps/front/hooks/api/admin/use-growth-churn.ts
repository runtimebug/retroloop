import useSWR from 'swr';
import type { GrowthChurn, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthChurn(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthChurn, Error>(
		['growth-churn', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthChurn(params),
		{ revalidateOnFocus: false, dedupingInterval: 120000, refreshInterval },
	);

	return { churn: data, isLoading, error, mutate };
}
