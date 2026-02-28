'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import Users from 'lucide-react/dist/esm/icons/users';
import Target from 'lucide-react/dist/esm/icons/target';
import Zap from 'lucide-react/dist/esm/icons/zap';

export const About = memo(function About() {
	const values = [
		{
			icon: <Users className="w-6 h-6" />,
			title: 'Built for Teams',
			description:
				'We believe the best ideas come from collaboration. Our platform is designed to bring teams together, fostering open communication and collective growth.',
		},
		{
			icon: <Target className="w-6 h-6" />,
			title: 'Continuous Improvement',
			description:
				"Retrospectives shouldn't be a chore. We make it easy to identify what works, what doesn't, and take action on insights that drive real change.",
		},
		{
			icon: <Zap className="w-6 h-6" />,
			title: 'Simple & Powerful',
			description:
				'No steep learning curves or complex setups. Get started in seconds with an intuitive interface that just works, so you can focus on what matters.',
		},
	];

	return (
		<section id="about" className="py-24 bg-[var(--color-surface)]">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="grid lg:grid-cols-2 gap-16 items-center">
					{/* Left side - Story */}
					<motion.div
						initial={{ opacity: 0, x: -20 }}
						whileInView={{ opacity: 1, x: 0 }}
						viewport={{ once: true }}
						transition={{ duration: 0.5 }}
					>
						<h2 className="text-3xl sm:text-4xl font-semibold text-[var(--color-text-primary)] mb-6 heading">
							Our Story
						</h2>
						<div className="space-y-4 text-[var(--color-text-secondary)]">
							<p>
								RetroLoop was born from a simple frustration: retrospectives should be insightful
								and engaging, but too often they become tedious bureaucracy. We set out to change
								that.
							</p>
							<p>
								What started as a side project to help our own team run better retrospectives has
								grown into a platform used by thousands of agile teams worldwide. From startups to
								enterprises, teams trust RetroLoop to facilitate meaningful conversations and drive
								continuous improvement.
							</p>
							<p>
								We&apos;re a small, passionate team dedicated to crafting tools that make work
								better. Every feature we build is designed with one goal in mind: helping teams
								learn, grow, and succeed together.
							</p>
						</div>
					</motion.div>

					{/* Right side - Values */}
					<div className="space-y-8">
						{values.map((value, index) => (
							<motion.div
								key={value.title}
								initial={{ opacity: 0, x: 20 }}
								whileInView={{ opacity: 1, x: 0 }}
								viewport={{ once: true }}
								transition={{ duration: 0.5, delay: index * 0.1 }}
								className="flex gap-4"
							>
								<div className="flex-shrink-0 w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)]">
									{value.icon}
								</div>
								<div>
									<h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2 heading">
										{value.title}
									</h3>
									<p className="text-[var(--color-text-secondary)] leading-relaxed">
										{value.description}
									</p>
								</div>
							</motion.div>
						))}
					</div>
				</div>
			</div>
		</section>
	);
});
