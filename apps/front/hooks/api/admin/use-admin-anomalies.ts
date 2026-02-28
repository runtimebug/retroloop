import useSWR from 'swr';
import type { AnomalyAlert } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminAnomalies() {
	const { data, error, isLoading, mutate } = useSWR<AnomalyAlert[], Error>(
		'admin-anomalies',
		() => apiClient.getAdminAnomalies(),
		{ revalidateOnFocus: false, dedupingInterval: 60000, refreshInterval: 300000 },
	);

	return { anomalies: data ?? [], isLoading, error, mutate };
}
