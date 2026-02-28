'use client';

import { memo, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import type { WorkspaceInsights } from '@retro/shared-types';
import { WordCloud } from './word-cloud';
import { SentimentTrend } from './sentiment-trend';
import { ActionItemStats } from './action-item-stats';
import { TopTopics } from './top-topics';
import { ActivityChart } from './activity-chart';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import TrendingUp from 'lucide-react/dist/esm/icons/trending-up';
import Cloud from 'lucide-react/dist/esm/icons/cloud';
import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';
import List from 'lucide-react/dist/esm/icons/list';
import Activity from 'lucide-react/dist/esm/icons/activity';
import Calendar from 'lucide-react/dist/esm/icons/calendar';
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down';

interface InsightsDashboardProps {
	insights: WorkspaceInsights;
	isLoading?: boolean;
	onRefresh?: () => void;
}

type TimeRange = 'all' | '30d' | '90d' | '6m' | '1y';

const TIME_RANGES: { value: TimeRange; label: string }[] = [
	{ value: 'all', label: 'All Time' },
	{ value: '30d', label: 'Last 30 Days' },
	{ value: '90d', label: 'Last 90 Days' },
	{ value: '6m', label: 'Last 6 Months' },
	{ value: '1y', label: 'Last Year' },
];

export const InsightsDashboard = memo(function InsightsDashboard({
	insights,
	isLoading,
	onRefresh,
}: InsightsDashboardProps) {
	const [timeRange, setTimeRange] = useState<TimeRange>('all');
	const [showRangeDropdown, setShowRangeDropdown] = useState(false);

	const { period, summary, wordCloud, sentimentTrend, actionItemStats, topTopics, activity } =
		insights;

	const selectedRangeLabel = TIME_RANGES.find((r) => r.value === timeRange)?.label ?? 'All Time';

	const formattedDateRange = useMemo(() => {
		const start = new Date(period.start);
		const end = new Date(period.end);
		return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
	}, [period]);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="flex items-center gap-3 text-[var(--color-text-muted)]">
					<div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
					<span>Loading insights...</span>
				</div>
			</div>
		);
	}

	const hasData = summary.totalRetrospectives > 0;

	return (
		<div className="space-y-6">
			{/* Header */}
			<motion.div
				initial={{ opacity: 0, y: -10 }}
				animate={{ opacity: 1, y: 0 }}
				className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
			>
				<div>
					<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
						<TrendingUp className="w-6 h-6 text-[var(--color-primary)]" />
						Trends & Insights
					</h2>
					<p className="text-sm text-[var(--color-text-muted)] mt-1">
						{formattedDateRange} · {summary.totalRetrospectives} retrospective
						{summary.totalRetrospectives !== 1 ? 's' : ''}
					</p>
				</div>

				<div className="flex items-center gap-3">
					{/* Time Range Selector */}
					<div className="relative">
						<button
							onClick={() => setShowRangeDropdown(!showRangeDropdown)}
							className="flex items-center gap-2 px-4 py-2 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/30 transition-colors"
						>
							<Calendar className="w-4 h-4" />
							{selectedRangeLabel}
							<ChevronDown className="w-4 h-4" />
						</button>

						{showRangeDropdown && (
							<motion.div
								initial={{ opacity: 0, y: -10 }}
								animate={{ opacity: 1, y: 0 }}
								className="absolute right-0 mt-2 w-48 py-1 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-lg z-10"
							>
								{TIME_RANGES.map((range) => (
									<button
										key={range.value}
										onClick={() => {
											setTimeRange(range.value);
											setShowRangeDropdown(false);
										}}
										className={`w-full px-4 py-2 text-left text-sm hover:bg-[var(--color-surface-hover)] transition-colors ${
											timeRange === range.value
												? 'text-[var(--color-primary)] font-medium'
												: 'text-[var(--color-text-primary)]'
										}`}
									>
										{range.label}
									</button>
								))}
							</motion.div>
						)}
					</div>

					{onRefresh && (
						<Button variant="secondary" onClick={onRefresh} disabled={isLoading}>
							Refresh
						</Button>
					)}
				</div>
			</motion.div>

			{/* Empty State */}
			{!hasData && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					className="text-center py-16 px-4 bg-[var(--color-surface)] rounded-[var(--radius-lg)] border border-[var(--color-border)] border-dashed"
				>
					<div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--color-surface-hover)] flex items-center justify-center">
						<TrendingUp className="w-8 h-8 text-[var(--color-text-muted)]" />
					</div>
					<h3 className="text-lg font-medium text-[var(--color-text-primary)] mb-2">
						No insights yet
					</h3>
					<p className="text-[var(--color-text-secondary)] max-w-sm mx-auto">
						Complete your first retrospective to see trends, sentiment analysis, and team insights.
					</p>
				</motion.div>
			)}

			{/* Insights Grid */}
			{hasData && (
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Summary Cards */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4"
					>
						<SummaryCard
							label="Total Retrospectives"
							value={summary.totalRetrospectives}
							icon={Activity}
							color="var(--color-primary)"
						/>
						<SummaryCard
							label="Total Cards"
							value={summary.totalCards}
							icon={List}
							color="var(--color-info)"
						/>
						<SummaryCard
							label="Total Votes"
							value={summary.totalVotes}
							icon={TrendingUp}
							color="var(--color-success)"
						/>
						<SummaryCard
							label="Participants"
							value={summary.uniqueParticipants}
							icon={CheckCircle}
							color="var(--color-warning)"
						/>
					</motion.div>

					{/* Word Cloud */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.2 }}
					>
						<Card className="h-full">
							<div className="p-5 border-b border-[var(--color-border)]">
								<h3 className="font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
									<Cloud className="w-5 h-5 text-[var(--color-primary)]" />
									Trending Topics
								</h3>
								<p className="text-sm text-[var(--color-text-muted)] mt-1">
									Most mentioned words across all retrospectives
								</p>
							</div>
							<WordCloud words={wordCloud} />
						</Card>
					</motion.div>

					{/* Sentiment Trend */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.3 }}
					>
						<Card className="h-full">
							<div className="p-5 border-b border-[var(--color-border)]">
								<h3 className="font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
									<Activity className="w-5 h-5 text-[var(--color-success)]" />
									Sentiment Trend
								</h3>
								<p className="text-sm text-[var(--color-text-muted)] mt-1">
									Team sentiment over time based on card content
								</p>
							</div>
							<SentimentTrend data={sentimentTrend} />
						</Card>
					</motion.div>

					{/* Action Item Stats */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.4 }}
					>
						<Card className="h-full">
							<div className="p-5 border-b border-[var(--color-border)]">
								<h3 className="font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
									<CheckCircle className="w-5 h-5 text-[var(--color-warning)]" />
									Action Items
								</h3>
								<p className="text-sm text-[var(--color-text-muted)] mt-1">
									Track completion rates and team accountability
								</p>
							</div>
							<div className="p-5">
								<ActionItemStats stats={actionItemStats} />
							</div>
						</Card>
					</motion.div>

					{/* Top Topics */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.5 }}
					>
						<Card className="h-full">
							<div className="p-5 border-b border-[var(--color-border)]">
								<h3 className="font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
									<List className="w-5 h-5 text-[var(--color-info)]" />
									Most Discussed Topics
								</h3>
								<p className="text-sm text-[var(--color-text-muted)] mt-1">
									Topics that appear most frequently in cards
								</p>
							</div>
							<div className="p-5">
								<TopTopics topics={topTopics} />
							</div>
						</Card>
					</motion.div>

					{/* Recent Activity */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.6 }}
						className="lg:col-span-2"
					>
						<Card>
							<div className="p-5 border-b border-[var(--color-border)]">
								<h3 className="font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
									<TrendingUp className="w-5 h-5 text-[var(--color-primary)]" />
									Recent Retrospectives
								</h3>
								<p className="text-sm text-[var(--color-text-muted)] mt-1">
									Activity from your most recent retrospectives
								</p>
							</div>
							<div className="p-5">
								<ActivityChart activity={activity} />
							</div>
						</Card>
					</motion.div>
				</div>
			)}
		</div>
	);
});

interface SummaryCardProps {
	label: string;
	value: number;
	icon: React.ComponentType<{ className?: string; color?: string }>;
	color: string;
}

function SummaryCard({ label, value, icon: Icon, color }: SummaryCardProps) {
	return (
		<motion.div
			whileHover={{ scale: 1.02 }}
			className="p-4 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)]"
		>
			<div className="flex items-center gap-3">
				<div
					className="w-10 h-10 rounded-lg flex items-center justify-center"
					style={{ backgroundColor: `${color}20` }}
				>
					<Icon className="w-5 h-5" color={color} />
				</div>
				<div>
					<div className="text-2xl font-bold text-[var(--color-text-primary)]">{value}</div>
					<div className="text-xs text-[var(--color-text-muted)]">{label}</div>
				</div>
			</div>
		</motion.div>
	);
}
