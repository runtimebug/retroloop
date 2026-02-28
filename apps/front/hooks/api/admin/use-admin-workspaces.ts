import useSWR from 'swr';
import type { PaginatedResponse, AdminWorkspace, AdminWorkspaceQuery } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminWorkspaces(params: AdminWorkspaceQuery = {}) {
	const key = [
		'admin-workspaces',
		params.page ?? 1,
		params.search ?? '',
		params.sort ?? 'created_at',
		params.order ?? 'desc',
	];

	const { data, error, isLoading, mutate } = useSWR<PaginatedResponse<AdminWorkspace>, Error>(
		key,
		() => apiClient.getAdminWorkspaces(params),
		{ revalidateOnFocus: false, dedupingInterval: 15000 },
	);

	return {
		workspaces: data?.data ?? [],
		meta: data?.meta,
		isLoading,
		error,
		mutate,
	};
}
