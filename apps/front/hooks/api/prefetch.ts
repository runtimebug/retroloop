/**
 * SWR Cache Warming / Prefetch Utilities
 *
 * This module provides prefetch functions for warming up the SWR cache
 * before components mount. This improves perceived performance by fetching
 * data on navigation hints (hover, focus) rather than waiting for the
 * component to render.
 *
 * Usage:
 * - Call prefetch functions on Link hover events (onMouseEnter)
 * - Call prefetch functions on focus events for keyboard navigation
 * - Call prefetch functions when planning to navigate programmatically
 */

import { mutate } from 'swr';
import { apiClient } from '../../lib/api-client';

/**
 * Prefetch workspaces list
 * Warms the cache for the dashboard page
 */
export function prefetchWorkspaces() {
	const key = 'workspaces';
	return mutate(key, apiClient.getWorkspaces(), { revalidate: false });
}

/**
 * Prefetch a specific workspace
 * Warms the cache for the workspace detail page
 */
export function prefetchWorkspace(id: string) {
	const key = ['workspace', id];
	return mutate(key, apiClient.getWorkspace(id), { revalidate: false });
}

/**
 * Prefetch retrospectives for a workspace
 * Warms the cache for the workspace's retro list
 */
export function prefetchRetrospectives(workspaceId: string) {
	const key = ['retrospectives', workspaceId];
	return mutate(key, apiClient.getRetrospectives(workspaceId), { revalidate: false });
}

/**
 * Prefetch a specific retrospective
 * Warms the cache for the retro detail page
 */
export function prefetchRetrospective(id: string) {
	const key = ['retrospective', id];
	return mutate(key, apiClient.getRetrospective(id), { revalidate: false });
}

/**
 * Prefetch workspace members
 * Warms the cache for workspace member data
 */
export function prefetchWorkspaceMembers(workspaceId: string) {
	const key = [`workspace-members`, workspaceId];
	return mutate(key, apiClient.getWorkspaceMembers(workspaceId), { revalidate: false });
}

/**
 * Prefetch workspace insights
 * Warms the cache for workspace insights view
 */
export function prefetchWorkspaceInsights(
	workspaceId: string,
	params?: { startDate?: string; endDate?: string; limit?: number },
) {
	const key = ['insights', workspaceId, params?.startDate, params?.endDate, params?.limit];
	return mutate(key, apiClient.getWorkspaceInsights(workspaceId, params), { revalidate: false });
}

/**
 * Composite prefetch for workspace page
 * Prefetches all data needed for a workspace detail page
 */
export function prefetchWorkspacePage(workspaceId: string) {
	return Promise.all([prefetchWorkspace(workspaceId), prefetchRetrospectives(workspaceId)]);
}

/**
 * Composite prefetch for dashboard
 * Prefetches all data needed for the dashboard page
 */
export function prefetchDashboard() {
	return prefetchWorkspaces();
}
