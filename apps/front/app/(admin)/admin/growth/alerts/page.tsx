'use client';

import { memo, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import AlertTriangle from 'lucide-react/dist/esm/icons/alert-triangle';
import Bell from 'lucide-react/dist/esm/icons/bell';
import ShieldAlert from 'lucide-react/dist/esm/icons/shield-alert';
import Activity from 'lucide-react/dist/esm/icons/activity';
import UserX from 'lucide-react/dist/esm/icons/user-x';
import TrendingDown from 'lucide-react/dist/esm/icons/trending-down';
import RefreshCw from 'lucide-react/dist/esm/icons/refresh-cw';
import { StatCard } from '../../../../../components/admin/stat-card';
import { ChartSkeleton } from '../../../../../components/growth';
import { useGrowthAlerts } from '../../../../../hooks/api/admin/use-growth-alerts';
import type { AnomalyAlert } from '@retro/shared-types';

const REFRESH_INTERVAL = 30_000; // 30 seconds

function severityColor(severity: AnomalyAlert['severity']): string {
	switch (severity) {
		case 'high':
			return '#ef4444';
		case 'medium':
			return '#f59e0b';
		case 'low':
			return '#3b82f6';
	}
}

function severityBg(severity: AnomalyAlert['severity']): string {
	switch (severity) {
		case 'high':
			return 'rgba(239, 68, 68, 0.1)';
		case 'medium':
			return 'rgba(245, 158, 11, 0.1)';
		case 'low':
			return 'rgba(59, 130, 246, 0.1)';
	}
}

function alertIcon(type: AnomalyAlert['type']) {
	switch (type) {
		case 'failed_login_spike':
			return <ShieldAlert className="w-5 h-5" />;
		case 'rate_limit_cluster':
			return <Activity className="w-5 h-5" />;
		case 'unusual_activity':
			return <AlertTriangle className="w-5 h-5" />;
		case 'dau_drop':
			return <TrendingDown className="w-5 h-5" />;
		case 'signup_drop':
			return <TrendingDown className="w-5 h-5" />;
		case 'zero_signups':
			return <UserX className="w-5 h-5" />;
		case 'feature_usage_anomaly':
			return <Activity className="w-5 h-5" />;
	}
}

function alertTypeLabel(type: AnomalyAlert['type']): string {
	switch (type) {
		case 'failed_login_spike':
			return 'Failed Login Spike';
		case 'rate_limit_cluster':
			return 'Rate Limit Cluster';
		case 'unusual_activity':
			return 'Unusual Activity';
		case 'dau_drop':
			return 'DAU Drop';
		case 'signup_drop':
			return 'Signup Drop';
		case 'zero_signups':
			return 'Zero Signups';
		case 'feature_usage_anomaly':
			return 'Feature Usage Anomaly';
	}
}

const AlertCard = memo(function AlertCard({
	alert,
	index,
}: {
	alert: AnomalyAlert;
	index: number;
}) {
	const color = severityColor(alert.severity);
	const bg = severityBg(alert.severity);

	return (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: index * 0.05 }}
			className="p-5 rounded-lg border"
			style={{
				backgroundColor: bg,
				borderColor: color,
				borderLeftWidth: '4px',
			}}
		>
			<div className="flex items-start gap-3">
				<div style={{ color }}>{alertIcon(alert.type)}</div>
				<div className="flex-1 min-w-0">
					<div className="flex items-center gap-2 mb-1">
						<span className="text-sm font-semibold" style={{ color }}>
							{alert.severity.toUpperCase()}
						</span>
						<span
							className="text-xs px-2 py-0.5 rounded-full"
							style={{
								backgroundColor: 'var(--color-surface)',
								color: 'var(--color-text-secondary)',
							}}
						>
							{alertTypeLabel(alert.type)}
						</span>
					</div>
					<p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
						{alert.description}
					</p>
					<div
						className="flex items-center gap-4 mt-2 text-xs"
						style={{ color: 'var(--color-text-muted)' }}
					>
						<span>Count: {alert.count}</span>
						<span>Threshold: {alert.threshold}</span>
						<span>Period: {alert.period}</span>
						<span>
							{new Date(alert.detectedAt).toLocaleTimeString([], {
								hour: '2-digit',
								minute: '2-digit',
							})}
						</span>
					</div>
					{alert.details && Object.keys(alert.details).length > 0 && (
						<div className="mt-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
							{Object.entries(alert.details).map(([key, value]) => (
								<span key={key} className="mr-3">
									{key}: {String(value)}
								</span>
							))}
						</div>
					)}
				</div>
			</div>
		</motion.div>
	);
});

const AlertsPage = memo(function AlertsPage() {
	const [autoRefresh, setAutoRefresh] = useState(true);
	const { alerts, isLoading, mutate } = useGrowthAlerts(autoRefresh ? REFRESH_INTERVAL : undefined);

	const handleRefresh = useCallback(() => {
		void mutate();
	}, [mutate]);

	const toggleAutoRefresh = useCallback(() => {
		setAutoRefresh((v) => !v);
	}, []);

	const highAlerts = alerts.filter((a) => a.severity === 'high');
	const mediumAlerts = alerts.filter((a) => a.severity === 'medium');
	const lowAlerts = alerts.filter((a) => a.severity === 'low');

	return (
		<div className="p-8">
			{/* Header */}
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
						Alerts
					</h1>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						Real-time anomaly detection and growth alerts
					</p>
				</div>
				<div className="flex items-center gap-3">
					<button
						onClick={toggleAutoRefresh}
						className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
						style={{
							backgroundColor: autoRefresh ? 'var(--color-primary)' : 'var(--color-surface-hover)',
							color: autoRefresh ? 'white' : 'var(--color-text-secondary)',
						}}
					>
						<RefreshCw
							className={`w-3 h-3 ${autoRefresh ? 'animate-spin' : ''}`}
							style={autoRefresh ? { animationDuration: '3s' } : undefined}
						/>
						{autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
					</button>
					<button
						onClick={handleRefresh}
						className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
						style={{
							backgroundColor: 'var(--color-surface-hover)',
							color: 'var(--color-text-secondary)',
						}}
					>
						<RefreshCw className="w-3 h-3" />
						Refresh
					</button>
				</div>
			</div>

			{/* KPI Cards */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
				{isLoading ? (
					Array.from({ length: 4 }).map((_, i) => (
						<div
							key={i}
							className="p-5 rounded-lg border animate-pulse h-28"
							style={{
								backgroundColor: 'var(--color-surface)',
								borderColor: 'var(--color-border)',
							}}
						/>
					))
				) : (
					<>
						<StatCard
							label="Total Alerts"
							value={alerts.length}
							icon={<Bell className="w-5 h-5" />}
							description="Active anomalies detected"
						/>
						<StatCard
							label="High Severity"
							value={highAlerts.length}
							icon={<AlertTriangle className="w-5 h-5" />}
							description="Requires immediate attention"
						/>
						<StatCard
							label="Medium Severity"
							value={mediumAlerts.length}
							icon={<ShieldAlert className="w-5 h-5" />}
							description="Should be investigated"
						/>
						<StatCard
							label="Low Severity"
							value={lowAlerts.length}
							icon={<Activity className="w-5 h-5" />}
							description="Informational"
						/>
					</>
				)}
			</div>

			{/* Alerts List */}
			{isLoading ? (
				<ChartSkeleton height={200} />
			) : alerts.length === 0 ? (
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					className="p-8 rounded-lg border text-center"
					style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
				>
					<Bell className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--color-text-muted)' }} />
					<p className="text-lg font-medium" style={{ color: 'var(--color-text-primary)' }}>
						All clear
					</p>
					<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
						No anomalies detected. The system is operating normally.
					</p>
				</motion.div>
			) : (
				<div className="space-y-3">
					{/* High severity first */}
					{highAlerts.length > 0 && (
						<div className="space-y-3">
							<p
								className="text-xs font-medium uppercase tracking-wider"
								style={{ color: '#ef4444' }}
							>
								High Severity ({highAlerts.length})
							</p>
							{highAlerts.map((alert, i) => (
								<AlertCard key={`high-${i}`} alert={alert} index={i} />
							))}
						</div>
					)}
					{mediumAlerts.length > 0 && (
						<div className="space-y-3 mt-6">
							<p
								className="text-xs font-medium uppercase tracking-wider"
								style={{ color: '#f59e0b' }}
							>
								Medium Severity ({mediumAlerts.length})
							</p>
							{mediumAlerts.map((alert, i) => (
								<AlertCard key={`medium-${i}`} alert={alert} index={i} />
							))}
						</div>
					)}
					{lowAlerts.length > 0 && (
						<div className="space-y-3 mt-6">
							<p
								className="text-xs font-medium uppercase tracking-wider"
								style={{ color: '#3b82f6' }}
							>
								Low Severity ({lowAlerts.length})
							</p>
							{lowAlerts.map((alert, i) => (
								<AlertCard key={`low-${i}`} alert={alert} index={i} />
							))}
						</div>
					)}
				</div>
			)}
		</div>
	);
});

export default AlertsPage;
