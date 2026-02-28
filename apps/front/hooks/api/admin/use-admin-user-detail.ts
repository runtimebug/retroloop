import useSWR from 'swr';
import type { AdminUserDetailFull } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminUserDetail(id: string | null) {
	const { data, error, isLoading, mutate } = useSWR<AdminUserDetailFull, Error>(
		id ? ['admin-user', id] : null,
		() => apiClient.getAdminUserDetail(id!),
		{ revalidateOnFocus: false, dedupingInterval: 10000 },
	);

	return { user: data, isLoading, error, mutate };
}
