import useSWR from 'swr';
import type { AnomalyAlert } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useGrowthAlerts(refreshInterval?: number) {
	const { data, error, isLoading, mutate } = useSWR<AnomalyAlert[], Error>(
		'growth-alerts',
		() => apiClient.getGrowthAlerts(),
		{ revalidateOnFocus: false, dedupingInterval: 60000, refreshInterval },
	);

	return { alerts: data ?? [], isLoading, error, mutate };
}
