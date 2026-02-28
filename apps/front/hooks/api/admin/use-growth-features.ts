import useSWR from 'swr';
import type { GrowthFeatures, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthFeatures(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthFeatures, Error>(
		['growth-features', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthFeatures(params),
		{ revalidateOnFocus: false, dedupingInterval: 60000, refreshInterval },
	);

	return { features: data, isLoading, error, mutate };
}
