import useSWR from 'swr';
import type { GrowthSignups, GrowthQueryParams } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthSignups(params?: GrowthQueryParams, refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<GrowthSignups, Error>(
		['growth-signups', params?.period, params?.startDate, params?.endDate],
		() => apiClient.getGrowthSignups(params),
		{ revalidateOnFocus: false, dedupingInterval: 60000, refreshInterval },
	);

	return { signups: data, isLoading, error, mutate };
}
