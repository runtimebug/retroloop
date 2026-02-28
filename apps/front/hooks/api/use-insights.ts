import useSWR from 'swr';
import type { WorkspaceInsights } from '@retro/shared-types';
import { apiClient } from '../../lib/api-client';

interface UseInsightsParams {
	workspaceId: string;
	startDate?: string;
	endDate?: string;
	limit?: number;
}

export function useInsights({ workspaceId, startDate, endDate, limit }: UseInsightsParams) {
	const queryKey = ['insights', workspaceId, startDate, endDate, limit];

	const { data, error, isLoading, mutate } = useSWR<WorkspaceInsights, Error>(
		workspaceId ? queryKey : null,
		() =>
			apiClient.getWorkspaceInsights(workspaceId, {
				startDate,
				endDate,
				limit,
			}),
		{
			revalidateOnFocus: false,
			dedupingInterval: 60000, // 1 minute cache
		},
	);

	return {
		insights: data,
		isLoading,
		error,
		mutate,
	};
}
