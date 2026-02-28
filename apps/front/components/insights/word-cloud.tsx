'use client';

import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import type { WordCloudItem } from '@retro/shared-types';

interface WordCloudProps {
	words: WordCloudItem[];
	maxWords?: number;
	className?: string;
}

export const WordCloud = memo(function WordCloud({
	words,
	maxWords = 30,
	className = '',
}: WordCloudProps) {
	const displayWords = useMemo(() => {
		if (words.length === 0) return [];

		const sorted = [...words].sort((a, b) => b.count - a.count).slice(0, maxWords);
		const maxCount = sorted[0]?.count ?? 1;

		return sorted.map((word) => ({
			...word,
			// Calculate font size based on relative frequency (1rem to 3rem)
			fontSize: 1 + (word.count / maxCount) * 2,
			// Random slight rotation for visual interest (-5 to 5 degrees)
			rotation: Math.random() * 10 - 5,
		}));
	}, [words, maxWords]);

	if (displayWords.length === 0) {
		return (
			<div
				className={`flex items-center justify-center min-h-[200px] text-[var(--color-text-muted)] text-sm ${className}`}
			>
				No data available yet. Create some cards to see trending topics!
			</div>
		);
	}

	// Color palette for words
	const colors = [
		'var(--color-primary)',
		'var(--color-secondary)',
		'var(--color-success)',
		'var(--color-warning)',
		'var(--color-info)',
		'var(--color-danger)',
	];

	return (
		<div
			className={`flex flex-wrap items-center justify-center gap-3 p-6 min-h-[200px] ${className}`}
			role="img"
			aria-label={`Word cloud showing ${displayWords.length} trending topics`}
		>
			{displayWords.map((word, index) => (
				<motion.span
					key={word.word}
					initial={{ opacity: 0, scale: 0.8 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ delay: index * 0.03, duration: 0.3 }}
					className="inline-block cursor-default transition-all duration-200 hover:scale-110"
					style={{
						fontSize: `${word.fontSize}rem`,
						color: colors[index % colors.length],
						transform: `rotate(${word.rotation}deg)`,
						fontWeight: word.count > (words[0]?.count ?? 0) * 0.5 ? 600 : 400,
					}}
					title={`${word.word}: mentioned ${word.count} time${word.count !== 1 ? 's' : ''}`}
				>
					{word.word}
				</motion.span>
			))}
		</div>
	);
});
