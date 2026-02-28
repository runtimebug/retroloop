import useSWR from 'swr';
import type { GrowthStats } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminGrowth(days: number = 30) {
	const { data, error, isLoading, mutate } = useSWR<GrowthStats, Error>(
		['admin-growth', days],
		() => apiClient.getAdminGrowth(days),
		{ revalidateOnFocus: false, dedupingInterval: 60000 },
	);

	return { growth: data, isLoading, error, mutate };
}
