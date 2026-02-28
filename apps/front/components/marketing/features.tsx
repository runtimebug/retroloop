'use client';

import { memo } from 'react';
import { motion, type Variants } from 'framer-motion';

import Zap from 'lucide-react/dist/esm/icons/zap';
import Shield from 'lucide-react/dist/esm/icons/shield';
import Users from 'lucide-react/dist/esm/icons/users';
import BarChart3 from 'lucide-react/dist/esm/icons/bar-chart-3';

/**
 * Feature data - limited to 4 key features for better focus
 * Each feature has an illustration concept and detailed description
 */
const features = [
	{
		icon: Zap,
		title: 'Real-time Collaboration',
		description:
			'Work together with your team in real-time. See changes instantly as team members add and edit cards. No refresh needed—everyone stays in sync effortlessly.',
		color: 'var(--card-sunshine-bg)',
		iconColor: 'var(--card-sunshine-text)',
	},
	{
		icon: Shield,
		title: 'Private Drafts',
		description:
			"Write your thoughts privately before sharing. Perfect for gathering your ideas without pressure. When you're ready, publish with a single click.",
		color: 'var(--card-mint-bg)',
		iconColor: 'var(--card-mint-text)',
	},
	{
		icon: Users,
		title: 'Team Voting',
		description:
			'Let your team vote on the most important items. Automatically surface what matters most and focus your discussion on the topics that resonate.',
		color: 'var(--card-sky-bg)',
		iconColor: 'var(--card-sky-text)',
	},
	{
		icon: BarChart3,
		title: 'Action Tracking',
		description:
			'Track action items across retrospectives. Never lose sight of commitments made by your team. Follow up on progress and celebrate wins together.',
		color: 'var(--card-peach-bg)',
		iconColor: 'var(--card-peach-text)',
	},
];

const containerVariants: Variants = {
	hidden: { opacity: 0 },
	visible: {
		opacity: 1,
		transition: {
			staggerChildren: 0.15,
		},
	},
};

const itemVariants: Variants = {
	hidden: { opacity: 0, y: 30 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
	},
};

/**
 * FeatureCard - Individual feature display with illustration area
 */
interface FeatureCardProps {
	feature: (typeof features)[0];
	index: number;
	isReversed: boolean;
}

const FeatureCard = memo(function FeatureCard({ feature, index, isReversed }: FeatureCardProps) {
	const IconComponent = feature.icon;

	return (
		<motion.div
			variants={itemVariants}
			className={`grid lg:grid-cols-2 gap-8 lg:gap-16 items-center ${
				isReversed ? 'lg:flex-row-reverse' : ''
			}`}
		>
			{/* Content side */}
			<div className={`${isReversed ? 'lg:order-2' : 'lg:order-1'}`}>
				<div className="flex items-center gap-3 mb-4">
					<div
						className="w-12 h-12 rounded-[var(--radius-md)] flex items-center justify-center"
						style={{ backgroundColor: feature.color, color: feature.iconColor }}
					>
						<IconComponent className="w-6 h-6" />
					</div>
					<span className="text-sm font-medium text-[var(--color-text-muted)]">0{index + 1}</span>
				</div>
				<h3 className="text-2xl sm:text-3xl font-semibold text-[var(--color-text-primary)] mb-4 heading">
					{feature.title}
				</h3>
				<p className="text-lg text-[var(--color-text-secondary)] leading-relaxed">
					{feature.description}
				</p>
			</div>

			{/* Visual/Illustration side */}
			<div className={`${isReversed ? 'lg:order-1' : 'lg:order-2'}`}>
				<div
					className="aspect-[4/3] rounded-[var(--radius-lg)] p-8 flex items-center justify-center relative overflow-hidden"
					style={{ backgroundColor: feature.color }}
				>
					{/* Abstract illustration based on feature */}
					{index === 0 && (
						// Real-time - connected dots
						<svg viewBox="0 0 200 150" className="w-full h-full max-w-[200px]">
							<circle cx="40" cy="40" r="12" fill={feature.iconColor} opacity="0.3" />
							<circle cx="100" cy="30" r="10" fill={feature.iconColor} opacity="0.5" />
							<circle cx="160" cy="50" r="14" fill={feature.iconColor} opacity="0.4" />
							<circle cx="60" cy="100" r="11" fill={feature.iconColor} opacity="0.4" />
							<circle cx="140" cy="110" r="13" fill={feature.iconColor} opacity="0.3" />
							<line
								x1="52"
								y1="45"
								x2="90"
								y2="35"
								stroke={feature.iconColor}
								strokeWidth="2"
								opacity="0.3"
							/>
							<line
								x1="110"
								y1="35"
								x2="146"
								y2="48"
								stroke={feature.iconColor}
								strokeWidth="2"
								opacity="0.3"
							/>
							<line
								x1="48"
								y1="92"
								x2="129"
								y2="103"
								stroke={feature.iconColor}
								strokeWidth="2"
								opacity="0.3"
							/>
						</svg>
					)}
					{index === 1 && (
						// Private drafts - lock/document metaphor
						<svg viewBox="0 0 200 150" className="w-full h-full max-w-[160px]">
							<rect x="50" y="30" width="100" height="90" rx="8" fill="white" opacity="0.6" />
							<rect
								x="65"
								y="50"
								width="70"
								height="4"
								rx="2"
								fill={feature.iconColor}
								opacity="0.3"
							/>
							<rect
								x="65"
								y="65"
								width="50"
								height="4"
								rx="2"
								fill={feature.iconColor}
								opacity="0.3"
							/>
							<rect
								x="65"
								y="80"
								width="60"
								height="4"
								rx="2"
								fill={feature.iconColor}
								opacity="0.3"
							/>
							<circle cx="150" cy="45" r="20" fill="white" opacity="0.8" />
							<circle cx="150" cy="45" r="6" fill={feature.iconColor} opacity="0.5" />
						</svg>
					)}
					{index === 2 && (
						// Voting - dots with numbers
						<svg viewBox="0 0 200 150" className="w-full h-full max-w-[200px]">
							<rect x="30" y="40" width="55" height="70" rx="6" fill="white" opacity="0.5" />
							<circle cx="57" cy="65" r="8" fill={feature.iconColor} opacity="0.3" />
							<text
								x="57"
								y="95"
								textAnchor="middle"
								fill={feature.iconColor}
								fontSize="14"
								opacity="0.6"
							>
								3
							</text>
							<rect x="95" y="30" width="55" height="90" rx="6" fill="white" opacity="0.7" />
							<circle cx="122" cy="60" r="10" fill={feature.iconColor} opacity="0.5" />
							<text
								x="122"
								y="95"
								textAnchor="middle"
								fill={feature.iconColor}
								fontSize="16"
								opacity="0.8"
							>
								7
							</text>
						</svg>
					)}
					{index === 3 && (
						// Action tracking - checklist
						<svg viewBox="0 0 200 150" className="w-full h-full max-w-[180px]">
							<rect x="40" y="25" width="120" height="100" rx="8" fill="white" opacity="0.5" />
							<circle cx="65" cy="50" r="10" fill={feature.iconColor} opacity="0.3" />
							<path
								d="M60 50 L63 53 L70 46"
								stroke="white"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								fill="none"
							/>
							<rect
								x="85"
								y="46"
								width="55"
								height="4"
								rx="2"
								fill={feature.iconColor}
								opacity="0.3"
							/>
							<circle cx="65" cy="75" r="10" fill={feature.iconColor} opacity="0.3" />
							<path
								d="M60 75 L63 78 L70 71"
								stroke="white"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								fill="none"
							/>
							<rect
								x="85"
								y="71"
								width="45"
								height="4"
								rx="2"
								fill={feature.iconColor}
								opacity="0.3"
							/>
							<circle cx="65" cy="100" r="10" fill="white" opacity="0.5" />
							<rect
								x="85"
								y="96"
								width="50"
								height="4"
								rx="2"
								fill={feature.iconColor}
								opacity="0.2"
							/>
						</svg>
					)}
				</div>
			</div>
		</motion.div>
	);
});

export const Features = memo(function Features() {
	return (
		<section id="features" className="py-24 lg:py-32 bg-[var(--color-surface)]">
			<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
					className="text-center max-w-3xl mx-auto mb-20"
				>
					<h2 className="text-3xl sm:text-4xl font-semibold text-[var(--color-text-primary)] mb-6 heading">
						Everything you need for better retrospectives
					</h2>
					<p className="text-lg text-[var(--color-text-secondary)]">
						Powerful features designed to help your team collaborate, reflect, and improve together.
					</p>
				</motion.div>

				{/* Features list - alternating layout */}
				<motion.div
					variants={containerVariants}
					initial="hidden"
					whileInView="visible"
					viewport={{ once: true, margin: '-100px' }}
					className="space-y-24 lg:space-y-32"
				>
					{features.map((feature, index) => (
						<FeatureCard
							key={feature.title}
							feature={feature}
							index={index}
							isReversed={index % 2 === 1}
						/>
					))}
				</motion.div>
			</div>
		</section>
	);
});
