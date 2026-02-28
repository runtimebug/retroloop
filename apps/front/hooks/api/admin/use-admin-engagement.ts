import useSWR from 'swr';
import type { EngagementStats } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminEngagement(params?: { startDate?: string; endDate?: string }) {
	const key = ['admin-engagement', params?.startDate ?? '', params?.endDate ?? ''];

	const { data, error, isLoading, mutate } = useSWR<EngagementStats, Error>(
		key,
		() => apiClient.getAdminEngagement(params),
		{ revalidateOnFocus: false, dedupingInterval: 60000 },
	);

	return { engagement: data, isLoading, error, mutate };
}
