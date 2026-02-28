import useSWR from 'swr';
import type { AdminOverview } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminOverview() {
	const { data, error, isLoading, mutate } = useSWR<AdminOverview, Error>(
		'admin-overview',
		() => apiClient.getAdminOverview(),
		{ revalidateOnFocus: false, dedupingInterval: 30000 },
	);

	return { overview: data, isLoading, error, mutate };
}
