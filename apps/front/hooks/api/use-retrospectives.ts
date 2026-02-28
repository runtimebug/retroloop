import useSWR from 'swr';
import type { Retrospective } from '@retro/shared-types';
import { apiClient } from '../../lib/api-client';

interface PaginatedRetrospectives {
	data: Retrospective[];
	meta: {
		total: number;
		page: number;
		limit: number;
		totalPages: number;
		hasNextPage: boolean;
		hasPreviousPage: boolean;
	};
}

export function useRetrospectives(workspaceId: string | null) {
	const { data, error, isLoading, mutate } = useSWR<PaginatedRetrospectives, Error>(
		workspaceId ? ['retrospectives', workspaceId] : null,
		() =>
			workspaceId
				? apiClient.getRetrospectives(workspaceId)
				: {
						data: [],
						meta: {
							total: 0,
							page: 1,
							limit: 20,
							totalPages: 0,
							hasNextPage: false,
							hasPreviousPage: false,
						},
					},
		{
			revalidateOnFocus: false,
			dedupingInterval: 5000,
		},
	);

	const createRetrospective = async (workspaceId: string, title: string, templateId: string) => {
		const newRetro = await apiClient.createRetrospective({
			workspaceId,
			title,
			templateId,
		});
		await mutate(
			(current) =>
				current
					? {
							...current,
							data: [...current.data, newRetro],
							meta: { ...current.meta, total: current.meta.total + 1 },
						}
					: {
							data: [newRetro],
							meta: {
								total: 1,
								page: 1,
								limit: 20,
								totalPages: 1,
								hasNextPage: false,
								hasPreviousPage: false,
							},
						},
			{
				revalidate: false,
			},
		);
		return newRetro;
	};

	const deleteRetrospective = async (id: string) => {
		await apiClient.deleteRetrospective(id);
		await mutate(
			(current) =>
				current
					? {
							...current,
							data: current.data.filter((r) => r.id !== id),
							meta: { ...current.meta, total: Math.max(0, current.meta.total - 1) },
						}
					: undefined,
			{ revalidate: false },
		);
	};

	return {
		retrospectives: data?.data ?? [],
		isLoading,
		error,
		mutate,
		createRetrospective,
		deleteRetrospective,
	};
}

export function useRetrospective(id: string | null) {
	const { data, error, isLoading, mutate } = useSWR<Retrospective | null, Error>(
		id ? ['retrospective', id] : null,
		() => (id ? apiClient.getRetrospective(id) : null),
		{
			revalidateOnFocus: false,
			dedupingInterval: 5000,
		},
	);

	return {
		retrospective: data,
		isLoading,
		error,
		mutate,
	};
}
