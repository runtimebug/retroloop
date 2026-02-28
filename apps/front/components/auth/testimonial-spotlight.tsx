'use client';

import { memo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import Quote from 'lucide-react/dist/esm/icons/quote';

interface Testimonial {
	quote: string;
	author: string;
	role: string;
	company: string;
}

const testimonials: Testimonial[] = [
	{
		quote:
			'Our retros went from dreaded meetings to genuinely valuable conversations. The team actually looks forward to them now.',
		author: 'Sarah Chen',
		role: 'Engineering Lead',
		company: 'Series A Startup',
	},
	{
		quote:
			"Finally a retro tool that doesn't feel like a chore. Clean, fast, and exactly what we needed.",
		author: 'Marcus Johnson',
		role: 'Scrum Master',
		company: 'Agile Team Lead',
	},
	{
		quote:
			'We tried three different retro tools before finding RetroLoop. This one actually stuck with the team.',
		author: 'Emily Rodriguez',
		role: 'Product Manager',
		company: 'Growth Stage Company',
	},
];

export const TestimonialSpotlight = memo(function TestimonialSpotlight() {
	const [currentIndex, setCurrentIndex] = useState(0);

	useEffect(() => {
		const interval = setInterval(() => {
			setCurrentIndex((prev) => (prev + 1) % testimonials.length);
		}, 6000);

		return () => clearInterval(interval);
	}, []);

	const current = testimonials[currentIndex];

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ delay: 0.4, duration: 0.4 }}
			className="relative"
		>
			<div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 relative">
				{/* Quote icon */}
				<div className="absolute -top-3 -left-2 w-8 h-8 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
					<Quote className="w-4 h-4 text-[var(--color-primary)]" />
				</div>

				{/* Testimonial content */}
				<div className="min-h-[100px]">
					<AnimatePresence mode="wait">
						<motion.div
							key={currentIndex}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -10 }}
							transition={{ duration: 0.3 }}
						>
							<blockquote className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
								"{current.quote}"
							</blockquote>
							<div className="flex items-center gap-3">
								<div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center text-white font-semibold text-sm">
									{current.author.charAt(0)}
								</div>
								<div>
									<div className="font-medium text-[var(--color-text-primary)] text-sm">
										{current.author}
									</div>
									<div className="text-xs text-[var(--color-text-muted)]">
										{current.role}, {current.company}
									</div>
								</div>
							</div>
						</motion.div>
					</AnimatePresence>
				</div>

				{/* Dots indicator */}
				<div className="flex gap-1.5 justify-center mt-4">
					{testimonials.map((_, index) => (
						<button
							key={index}
							onClick={() => setCurrentIndex(index)}
							className={`w-1.5 h-1.5 rounded-full transition-colors ${
								index === currentIndex
									? 'bg-[var(--color-primary)]'
									: 'bg-[var(--color-border-hover)]'
							}`}
							aria-label={`Go to testimonial ${index + 1}`}
						/>
					))}
				</div>
			</div>
		</motion.div>
	);
});
