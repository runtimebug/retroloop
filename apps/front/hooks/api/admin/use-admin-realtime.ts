import useSWR from 'swr';
import type { AdminRealtime } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminRealtime() {
	const { data, error, isLoading } = useSWR<AdminRealtime, Error>(
		'admin-realtime',
		() => apiClient.getAdminRealtime(),
		{ revalidateOnFocus: false, dedupingInterval: 10000, refreshInterval: 10000 },
	);

	return { realtime: data, isLoading, error };
}
