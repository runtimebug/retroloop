import useSWR from 'swr';
import { apiClient } from '../../../lib/api-client';

interface MaintenanceStatus {
	enabled: boolean;
	message: string;
	enabledAt: string | null;
	enabledBy: string | null;
}

export function useAdminMaintenance() {
	const { data, error, isLoading, mutate } = useSWR<MaintenanceStatus, Error>(
		'admin-maintenance',
		() => apiClient.getMaintenanceStatus(),
		{ revalidateOnFocus: true, dedupingInterval: 10000 },
	);

	return {
		maintenance: data ?? { enabled: false, message: '', enabledAt: null, enabledBy: null },
		isLoading,
		error,
		mutate,
	};
}
