'use client';

import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import type { RetrospectiveActivity } from '@retro/shared-types';
import FileText from 'lucide-react/dist/esm/icons/file-text';
import ThumbsUp from 'lucide-react/dist/esm/icons/thumbs-up';
import Users from 'lucide-react/dist/esm/icons/users';

interface ActivityChartProps {
	activity: RetrospectiveActivity[];
	className?: string;
	maxItems?: number;
}

export const ActivityChart = memo(function ActivityChart({
	activity,
	className = '',
	maxItems = 5,
}: ActivityChartProps) {
	const displayActivity = useMemo(() => {
		return [...activity]
			.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
			.slice(0, maxItems);
	}, [activity, maxItems]);

	if (displayActivity.length === 0) {
		return (
			<div
				className={`flex items-center justify-center min-h-[150px] text-[var(--color-text-muted)] text-sm ${className}`}
			>
				No retrospective activity yet. Start your first retrospective to see activity here!
			</div>
		);
	}

	const maxCards = Math.max(...displayActivity.map((a) => a.cardCount), 1);

	return (
		<div className={`space-y-4 ${className}`}>
			{displayActivity.map((item, index) => {
				const cardBarWidth = (item.cardCount / maxCards) * 100;
				const date = new Date(item.date);

				return (
					<motion.div
						key={item.retrospectiveId}
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: index * 0.1 }}
						className="p-4 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/30 transition-colors"
					>
						<div className="flex items-start justify-between gap-4">
							{/* Title and date */}
							<div className="flex-1 min-w-0">
								<h4 className="font-medium text-[var(--color-text-primary)] truncate">
									{item.title}
								</h4>
								<p className="text-xs text-[var(--color-text-muted)]">
									{date.toLocaleDateString(undefined, {
										month: 'long',
										day: 'numeric',
										year: 'numeric',
									})}
								</p>
							</div>

							{/* Stats */}
							<div className="flex items-center gap-4 text-sm text-[var(--color-text-muted)]">
								<div className="flex items-center gap-1" title="Cards created">
									<FileText className="w-4 h-4" />
									<span>{item.cardCount}</span>
								</div>
								<div className="flex items-center gap-1" title="Total votes">
									<ThumbsUp className="w-4 h-4" />
									<span>{item.voteCount}</span>
								</div>
								<div className="flex items-center gap-1" title="Participants">
									<Users className="w-4 h-4" />
									<span>{item.participantCount}</span>
								</div>
							</div>
						</div>

						{/* Visual bar showing card count relative to max */}
						<div className="mt-3 h-1.5 bg-[var(--color-surface-hover)] rounded-full overflow-hidden">
							<motion.div
								className="h-full bg-[var(--color-primary)] rounded-full"
								initial={{ width: 0 }}
								animate={{ width: `${cardBarWidth}%` }}
								transition={{ duration: 0.5, delay: index * 0.1 }}
							/>
						</div>
					</motion.div>
				);
			})}
		</div>
	);
});
