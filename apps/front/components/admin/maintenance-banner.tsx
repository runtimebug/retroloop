'use client';

import { memo, useState, useCallback } from 'react';
import { toast } from 'sonner';
import AlertTriangle from 'lucide-react/dist/esm/icons/alert-triangle';
import Power from 'lucide-react/dist/esm/icons/power';
import { Button } from '../ui/button';
import { apiClient } from '../../lib/api-client';

interface MaintenanceBannerProps {
	enabled: boolean;
	message: string;
	onToggle: () => void;
}

export const MaintenanceBanner = memo(function MaintenanceBanner({
	enabled,
	message,
	onToggle,
}: MaintenanceBannerProps) {
	const [loading, setLoading] = useState(false);

	const handleToggle = useCallback(() => {
		setLoading(true);
		apiClient
			.toggleMaintenanceMode(!enabled)
			.then(() => {
				toast.success(enabled ? 'Maintenance mode disabled' : 'Maintenance mode enabled');
				onToggle();
			})
			.catch(() => {
				toast.error('Failed to toggle maintenance mode');
			})
			.finally(() => {
				setLoading(false);
			});
	}, [enabled, onToggle]);

	if (!enabled) {
		return (
			<div
				className="flex items-center justify-between p-4 rounded-lg border mb-6"
				style={{
					backgroundColor: 'var(--color-surface)',
					borderColor: 'var(--color-border)',
				}}
			>
				<div className="flex items-center gap-3">
					<Power className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
					<span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
						Maintenance mode is off. The system is operating normally.
					</span>
				</div>
				<Button variant="secondary" size="sm" onClick={handleToggle} disabled={loading}>
					{loading ? 'Enabling...' : 'Enable Maintenance'}
				</Button>
			</div>
		);
	}

	return (
		<div
			className="flex items-center justify-between p-4 rounded-lg border mb-6"
			style={{
				backgroundColor: 'rgba(239, 68, 68, 0.08)',
				borderColor: 'rgba(239, 68, 68, 0.3)',
			}}
		>
			<div className="flex items-center gap-3">
				<AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
				<div>
					<p className="text-sm font-medium text-red-600">Maintenance Mode Active</p>
					<p className="text-xs text-red-500/80 mt-0.5">{message}</p>
				</div>
			</div>
			<Button variant="secondary" size="sm" onClick={handleToggle} disabled={loading}>
				{loading ? 'Disabling...' : 'Disable Maintenance'}
			</Button>
		</div>
	);
});
