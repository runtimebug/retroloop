import { useState, useCallback } from 'react';
import type { User } from '@retro/shared-types';
import { apiClient } from '../../lib/api-client';

interface UseUserReturn {
	isUpdating: boolean;
	updateProfile: (userId: string, data: { name?: string }) => Promise<User>;
	error: string | null;
	clearError: () => void;
}

export function useUser(): UseUserReturn {
	const [isUpdating, setIsUpdating] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const clearError = useCallback(() => {
		setError(null);
	}, []);

	const updateProfile = useCallback(
		async (userId: string, data: { name?: string }): Promise<User> => {
			setIsUpdating(true);
			setError(null);
			try {
				const updatedUser = await apiClient.updateUserProfile(userId, data);
				return updatedUser;
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Failed to update profile';
				setError(message);
				throw err;
			} finally {
				setIsUpdating(false);
			}
		},
		[],
	);

	return {
		isUpdating,
		updateProfile,
		error,
		clearError,
	};
}
