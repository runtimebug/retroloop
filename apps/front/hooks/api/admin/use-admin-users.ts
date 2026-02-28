import useSWR from 'swr';
import type { PaginatedResponse, AdminUser, AdminUserQuery } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminUsers(params: AdminUserQuery = {}) {
	const key = [
		'admin-users',
		params.page ?? 1,
		params.search ?? '',
		params.status ?? 'all',
		params.role ?? 'all',
		params.sort ?? 'created_at',
		params.order ?? 'desc',
	];

	const { data, error, isLoading, mutate } = useSWR<PaginatedResponse<AdminUser>, Error>(
		key,
		() => apiClient.getAdminUsers(params),
		{ revalidateOnFocus: false, dedupingInterval: 5000 },
	);

	const suspendUser = async (userId: string, reason: string) => {
		await apiClient.suspendUser(userId, reason);
		await mutate();
	};

	const unsuspendUser = async (userId: string) => {
		await apiClient.unsuspendUser(userId);
		await mutate();
	};

	const toggleAdmin = async (userId: string) => {
		await apiClient.toggleUserAdmin(userId);
		await mutate();
	};

	const deleteUser = async (userId: string) => {
		await apiClient.adminDeleteUser(userId);
		await mutate();
	};

	return {
		users: data?.data ?? [],
		meta: data?.meta,
		isLoading,
		error,
		mutate,
		suspendUser,
		unsuspendUser,
		toggleAdmin,
		deleteUser,
	};
}
