import useSWR from 'swr';
import type { Workspace } from '@retro/shared-types';
import { apiClient } from '../../lib/api-client';

const WORKSPACES_KEY = 'workspaces';

// Extended workspace with retroCount from API
type WorkspaceWithCount = Workspace & { retroCount: number };

interface PaginatedWorkspaces {
	data: WorkspaceWithCount[];
	meta: {
		total: number;
		page: number;
		limit: number;
		totalPages: number;
		hasNextPage: boolean;
		hasPreviousPage: boolean;
	};
}

export function useWorkspaces() {
	const { data, error, isLoading, mutate } = useSWR<PaginatedWorkspaces, Error>(
		WORKSPACES_KEY,
		() => apiClient.getWorkspaces(),
		{
			revalidateOnFocus: false,
			dedupingInterval: 5000,
		},
	);

	const createWorkspace = async (name: string, description?: string) => {
		const newWorkspace = await apiClient.createWorkspace({ name, description });
		// Optimistically update the cache
		const workspaceWithCount = { ...newWorkspace, retroCount: 0 };
		await mutate(
			(current) =>
				current
					? {
							...current,
							data: [...current.data, workspaceWithCount],
							meta: { ...current.meta, total: current.meta.total + 1 },
						}
					: {
							data: [workspaceWithCount],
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
		return newWorkspace;
	};

	const deleteWorkspace = async (id: string) => {
		await apiClient.deleteWorkspace(id);
		// Optimistically update the cache
		await mutate(
			(current) =>
				current
					? {
							...current,
							data: current.data.filter((w) => w.id !== id),
							meta: { ...current.meta, total: Math.max(0, current.meta.total - 1) },
						}
					: undefined,
			{ revalidate: false },
		);
	};

	return {
		workspaces: data?.data ?? [],
		isLoading,
		error,
		mutate,
		createWorkspace,
		deleteWorkspace,
	};
}

export function useWorkspace(id: string | null) {
	const { data, error, isLoading, mutate } = useSWR<Workspace | null, Error>(
		id ? ['workspace', id] : null,
		() => (id ? apiClient.getWorkspace(id) : null),
		{
			revalidateOnFocus: false,
			dedupingInterval: 5000,
		},
	);

	return {
		workspace: data,
		isLoading,
		error,
		mutate,
	};
}
