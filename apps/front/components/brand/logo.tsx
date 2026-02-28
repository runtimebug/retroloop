/**
 * Logo Components for RetroLoop
 * Custom logomark and wordmark components
 * Design: Two overlapping organic shapes forming a speech bubble with subtle "R" form
 */

import { memo } from 'react';
import { cn } from '../../lib/utils/cn';

interface LogoProps {
	className?: string;
	color?: 'primary' | 'white' | 'dark';
	size?: 'sm' | 'md' | 'lg';
}

// Size variants
const sizes = {
	sm: { mark: 24, full: { width: 80, height: 24 } },
	md: { mark: 32, full: { width: 100, height: 32 } },
	lg: { mark: 48, full: { width: 140, height: 48 } },
};

// Color variants
const colors = {
	primary: {
		mark: '#e8764a',
		markSecondary: '#f2b49a',
		text: 'var(--color-text-primary)',
	},
	white: {
		mark: '#ffffff',
		markSecondary: 'rgba(255, 255, 255, 0.7)',
		text: '#ffffff',
	},
	dark: {
		mark: '#302c28',
		markSecondary: '#605850',
		text: '#302c28',
	},
};

/**
 * LogoMark - Icon only (favicons, mobile nav, compact spaces)
 * Two overlapping organic shapes forming a conversation bubble
 */
export const LogoMark = memo(function LogoMark({
	className,
	color = 'primary',
	size = 'md',
}: LogoProps) {
	const c = colors[color];
	const s = sizes[size].mark;

	return (
		<svg
			width={s}
			height={s}
			viewBox="0 0 48 48"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={cn('flex-shrink-0', className)}
			aria-label="RetroLoop logo"
		>
			{/* Background organic shape */}
			<path
				d="M24 4C12.954 4 4 12.954 4 24c0 4.418 1.424 8.506 3.84 11.84L6 44l9.2-2.56C17.894 43.152 20.768 44 24 44c11.046 0 20-8.954 20-20S35.046 4 24 4z"
				fill={c.markSecondary}
				opacity="0.4"
			/>
			{/* Foreground organic shape - the "R" form */}
			<path
				d="M14 14c6.627 0 12 5.373 12 12 0 2.21-.598 4.278-1.64 6.056L28 38l-6.56-4.36A11.94 11.94 0 0126 26c0-6.627-5.373-12-12-12z"
				fill={c.mark}
			/>
			{/* Overlap creating conversation feel */}
			<circle cx="32" cy="18" r="8" fill={c.mark} opacity="0.9" />
		</svg>
	);
});

/**
 * LogoFull - Icon + "RetroLoop" wordmark
 * For navigation headers, footer, and brand displays
 */
export const LogoFull = memo(function LogoFull({
	className,
	color = 'primary',
	size = 'md',
}: LogoProps) {
	const c = colors[color];

	return (
		<div className={cn('flex items-center gap-2', className)}>
			<LogoMark color={color} size={size} />
			<span
				className="font-semibold tracking-tight"
				style={{
					fontFamily: 'var(--font-fraunces), Georgia, serif',
					fontSize: size === 'sm' ? '1.25rem' : size === 'md' ? '1.5rem' : '2rem',
					letterSpacing: '-0.02em',
					color: c.text,
				}}
			>
				RetroLoop
			</span>
		</div>
	);
});

/**
 * LogoText - Wordmark only
 * For contexts where the icon is already present or not needed
 */
export const LogoText = memo(function LogoText({
	className,
	color = 'primary',
	size = 'md',
}: LogoProps) {
	const c = colors[color];

	return (
		<span
			className={cn('font-semibold tracking-tight', className)}
			style={{
				fontFamily: 'var(--font-fraunces), Georgia, serif',
				fontSize: size === 'sm' ? '1.25rem' : size === 'md' ? '1.5rem' : '2rem',
				letterSpacing: '-0.02em',
				color: c.text,
			}}
		>
			RetroLoop
		</span>
	);
});

/**
 * LogoWithTagline - Full logo with tagline
 * For hero sections and brand moments
 */
export const LogoWithTagline = memo(function LogoWithTagline({
	className,
	color = 'primary',
}: Omit<LogoProps, 'size'>) {
	const c = colors[color];

	return (
		<div className={cn('flex flex-col items-center gap-2', className)}>
			<LogoFull color={color} size="lg" />
			<span
				className="text-sm"
				style={{
					fontFamily: 'var(--font-inter), system-ui, sans-serif',
					color: c.text,
					opacity: 0.7,
					letterSpacing: '0.02em',
				}}
			>
				Thoughtful retrospectives
			</span>
		</div>
	);
});
