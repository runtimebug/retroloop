import useSWR from 'swr';
import type { PaginatedResponse, AuditLogEntry, AuditLogQuery } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';

export function useAdminAuditLogs(params: AuditLogQuery = {}) {
	const key = [
		'admin-audit',
		params.page ?? 1,
		params.action ?? '',
		params.actorId ?? '',
		params.startDate ?? '',
		params.endDate ?? '',
	];

	const { data, error, isLoading, mutate } = useSWR<PaginatedResponse<AuditLogEntry>, Error>(
		key,
		() => apiClient.getAdminAuditLogs(params),
		{ revalidateOnFocus: false, dedupingInterval: 5000 },
	);

	return {
		logs: data?.data ?? [],
		meta: data?.meta,
		isLoading,
		error,
		mutate,
	};
}
