'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import type { TopTopic } from '@retro/shared-types';
import TrendingUp from 'lucide-react/dist/esm/icons/trending-up';
import MessageSquare from 'lucide-react/dist/esm/icons/message-square';

interface TopTopicsProps {
	topics: TopTopic[];
	className?: string;
	maxTopics?: number;
}

export const TopTopics = memo(function TopTopics({
	topics,
	className = '',
	maxTopics = 10,
}: TopTopicsProps) {
	const displayTopics = topics.slice(0, maxTopics);

	if (displayTopics.length === 0) {
		return (
			<div
				className={`flex items-center justify-center min-h-[150px] text-[var(--color-text-muted)] text-sm ${className}`}
			>
				No trending topics yet. Start creating cards to see what your team cares about!
			</div>
		);
	}

	const maxMentions = displayTopics[0]?.mentions ?? 1;

	return (
		<div className={`space-y-3 ${className}`}>
			{displayTopics.map((topic, index) => {
				const percentage = (topic.mentions / maxMentions) * 100;
				const isTop3 = index < 3;

				return (
					<motion.div
						key={topic.topic}
						initial={{ opacity: 0, x: -20 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ delay: index * 0.05 }}
						className="group"
					>
						<div className="flex items-center gap-3">
							{/* Rank */}
							<div
								className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-semibold ${
									isTop3
										? 'bg-[var(--color-primary)] text-white'
										: 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
								}`}
							>
								{index + 1}
							</div>

							{/* Topic content */}
							<div className="flex-1 min-w-0">
								<div className="flex items-center justify-between mb-1">
									<span className="font-medium text-[var(--color-text-primary)] truncate">
										{topic.topic}
									</span>
									<div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
										{isTop3 && <TrendingUp className="w-3 h-3 text-[var(--color-success)]" />}
										<span className="flex items-center gap-1">
											<MessageSquare className="w-3 h-3" />
											{topic.mentions} mention
											{topic.mentions !== 1 ? 's' : ''}
										</span>
									</div>
								</div>

								{/* Progress bar */}
								<div className="h-2 bg-[var(--color-surface-hover)] rounded-full overflow-hidden">
									<motion.div
										className="h-full rounded-full transition-all duration-300 group-hover:opacity-80"
										style={{
											width: `${percentage}%`,
											backgroundColor: isTop3 ? 'var(--color-primary)' : 'var(--color-info)',
										}}
										initial={{ width: 0 }}
										animate={{ width: `${percentage}%` }}
										transition={{ duration: 0.5, delay: index * 0.05 }}
									/>
								</div>
							</div>
						</div>
					</motion.div>
				);
			})}
		</div>
	);
});
