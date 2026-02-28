'use client';

import { memo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '../ui/button';
import { HeroCollaboration } from '../brand/illustrations';
import { apiClient } from '../../lib/api-client';

import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';
import Sparkles from 'lucide-react/dist/esm/icons/sparkles';

/**
 * HandDrawnUnderline - SVG component for emphasizing key phrases
 * A wavy, organic underline that adds personality to headings
 */
const HandDrawnUnderline = memo(function HandDrawnUnderline() {
	return (
		<svg
			className="absolute -bottom-2 left-0 w-full"
			height="12"
			viewBox="0 0 200 12"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			preserveAspectRatio="none"
		>
			<path
				d="M2 8C20 3 40 3 60 6C80 9 100 9 120 6C140 3 160 3 180 6C190 7 196 8 198 8"
				stroke="var(--color-primary)"
				strokeWidth="3"
				strokeLinecap="round"
				opacity="0.6"
				style={{
					filter: 'url(#wavy)',
				}}
			/>
			<defs>
				<filter id="wavy">
					<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" result="noise" />
					<feDisplacementMap in="SourceGraphic" in2="noise" scale="1" />
				</filter>
			</defs>
		</svg>
	);
});

/**
 * HeroIllustration - Hand-drawn style illustration
 * Depicts people collaborating around a board with sticky notes
 */
const HeroIllustration = memo(function HeroIllustration() {
	return (
		<motion.div
			initial={{ opacity: 0, y: 30 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
			className="relative w-full max-w-2xl mx-auto mt-16"
		>
			<HeroCollaboration className="w-full h-auto" />
		</motion.div>
	);
});

/**
 * SocialProof - Trust indicators below the hero
 */
const SocialProof = memo(function SocialProof() {
	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.5, delay: 0.6 }}
			className="mt-16 pt-8 border-t border-[var(--color-border)]"
		>
			<p className="text-sm text-[var(--color-text-muted)] text-center mb-6">
				Trusted by teams who care about continuous improvement
			</p>
			<div className="flex items-center justify-center gap-8 flex-wrap">
				{/* Placeholder company indicators - text-based for now */}
				{['StartupCo', 'TechFlow', 'AgileLabs', 'ProductFirst'].map((company) => (
					<div
						key={company}
						className="text-[var(--color-text-tertiary)] font-medium text-sm tracking-wide"
					>
						{company}
					</div>
				))}
			</div>
		</motion.div>
	);
});

export const Hero = memo(function Hero() {
	const [demoLoading, setDemoLoading] = useState(false);

	const handleTryDemo = async () => {
		setDemoLoading(true);
		try {
			const { id, accessToken } = await apiClient.createDemoRetro();
			sessionStorage.setItem('demo_token', accessToken);
			window.open(`/retro/${id}`, '_blank');
			sessionStorage.removeItem('demo_token');
		} finally {
			setDemoLoading(false);
		}
	};

	return (
		<section className="relative overflow-hidden bg-[var(--color-background)] pt-24 pb-16 lg:pt-32 lg:pb-24">
			<div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center max-w-4xl mx-auto">
					{/* Badge */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5 }}
						className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-sm font-medium mb-8"
					>
						<span className="relative flex h-2 w-2">
							<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-primary)] opacity-75" />
							<span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-primary)]" />
						</span>
						Now with real-time collaboration
					</motion.div>

					{/* Main Headline */}
					<motion.h1
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5, delay: 0.1 }}
						className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--color-text-primary)] tracking-tight leading-tight"
					>
						<span className="font-[var(--font-inter)]">Run better</span>{' '}
						<span className="relative inline-block">
							<span className="heading italic">retrospectives</span>
							<HandDrawnUnderline />
						</span>
					</motion.h1>

					{/* Subtitle */}
					<motion.p
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5, delay: 0.2 }}
						className="mt-6 text-xl text-[var(--color-text-secondary)] max-w-2xl mx-auto"
					>
						Collaborate with your team to improve continuously. Real-time boards, intuitive design,
						and powerful features for agile teams.
					</motion.p>

					{/* CTAs */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5, delay: 0.3 }}
						className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
					>
						<Link href="/signup">
							<Button size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
								Start for Free
							</Button>
						</Link>
						<Button
							variant="secondary"
							size="lg"
							leftIcon={<Sparkles className="w-4 h-4" />}
							onClick={() => void handleTryDemo()}
							disabled={demoLoading}
						>
							{demoLoading ? 'Creating demo...' : 'Try Demo'}
						</Button>
					</motion.div>

					{/* Fine print */}
					<motion.p
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ duration: 0.5, delay: 0.4 }}
						className="mt-6 text-sm text-[var(--color-text-muted)]"
					>
						No credit card required. Free forever for small teams.
					</motion.p>

					{/* Hero Illustration - replaces mock browser */}
					<HeroIllustration />

					{/* Social Proof */}
					<SocialProof />
				</div>
			</div>
		</section>
	);
});
