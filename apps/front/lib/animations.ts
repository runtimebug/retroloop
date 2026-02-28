/**
 * Animation Utilities for Retro Board
 * Professional, subtle animations following AGENTS.md best practices
 * - 200-300ms transitions
 * - GPU-accelerated transforms
 * - Smooth easing functions
 * - Contextual micro-interactions for Design System
 */

import type { Variants, Transition } from 'framer-motion';

// Standard easing curve as const tuple for TypeScript
type BezierDefinition = [number, number, number, number];
const easeInOut: BezierDefinition = [0.4, 0.0, 0.2, 1];
const easeOut: BezierDefinition = [0.0, 0.0, 0.2, 1];
// Framer Motion Variants
export const cardVariants: Variants = {
	hidden: {
		opacity: 0,
		y: 10,
		scale: 0.95,
	},
	visible: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: {
			duration: 0.3,
			ease: easeInOut,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.9,
		transition: {
			duration: 0.2,
			ease: easeInOut,
		},
	},
	hover: {
		rotate: 0,
		boxShadow: 'var(--shadow-card-hover)',
		transition: {
			duration: 0.2,
			ease: easeInOut,
		},
	},
	tap: {
		scale: 0.98,
		transition: {
			duration: 0.15,
			ease: easeInOut,
		},
	},
	drag: {
		opacity: 0.7,
		scale: 0.95,
		cursor: 'grabbing',
		transition: {
			duration: 0.15,
		},
	},
};

// Generate random rotation for sticky notes
export const getRandomRotation = (): number => (Math.random() - 0.5) * 1.5;

// Vote confetti animation for vote button
export const voteConfettiVariants: Variants = {
	initial: { scale: 0, opacity: 1 },
	animate: (i: number) => ({
		scale: [0, 1, 0],
		opacity: [1, 1, 0],
		x: Math.cos(i * 72 * (Math.PI / 180)) * 20,
		y: Math.sin(i * 72 * (Math.PI / 180)) * 20,
		transition: { duration: 0.4, ease: 'easeOut' },
	}),
};

export const columnVariants: Variants = {
	hidden: {
		opacity: 0,
	},
	visible: {
		opacity: 1,
		transition: {
			duration: 0.3,
			staggerChildren: 0.05,
		},
	},
	dragOver: {
		backgroundColor: 'var(--color-primary-light)',
		borderColor: 'var(--color-primary)',
		transition: {
			duration: 0.2,
		},
	},
};

export const modalVariants: Variants = {
	hidden: {
		opacity: 0,
		scale: 0.95,
		y: 20,
	},
	visible: {
		opacity: 1,
		scale: 1,
		y: 0,
		transition: {
			duration: 0.2,
			ease: easeOut,
		},
	},
	exit: {
		opacity: 0,
		scale: 0.95,
		transition: {
			duration: 0.15,
		},
	},
};

// Spring configurations for bouncy animations
export const springConfigs = {
	gentle: {
		type: 'spring' as const,
		stiffness: 200,
		damping: 20,
	},
	snappy: {
		type: 'spring' as const,
		stiffness: 400,
		damping: 25,
	},
	bouncy: {
		type: 'spring' as const,
		stiffness: 500,
		damping: 20,
	},
};

// Stagger animation for lists
export const listVariants: Variants = {
	hidden: {
		opacity: 0,
	},
	visible: {
		opacity: 1,
		transition: {
			staggerChildren: 0.05,
			delayChildren: 0.1,
		},
	},
};

// Utility function for creating custom transitions
export const createTransition = (
	duration = 0.2,
	ease: BezierDefinition = easeInOut,
): Transition => ({
	duration,
	ease,
});

// Hover animations for interactive elements
export const hoverScale = {
	scale: 1.02,
	transition: createTransition(0.2),
};

export const hoverBrightness = {
	filter: 'brightness(1.05)',
	transition: createTransition(0.2),
};

// Layout transition config (prevents layout shift during animations)
export const layoutTransition = {
	layout: true,
	transition: {
		layout: {
			duration: 0.3,
			ease: easeInOut,
		},
	},
};

// Button lift animation for primary buttons
export const buttonLift = {
	whileHover: { y: -1 },
	whileTap: { y: 0, scale: 0.99 },
};

// Card lift animation for workspace cards
export const cardLift = {
	whileHover: { y: -4 },
	transition: { type: 'spring', stiffness: 400, damping: 25 },
};
