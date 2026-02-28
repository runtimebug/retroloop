/**
 * Illustration Components for RetroLoop
 * Hand-drawn style illustrations following the "Thoughtful Workshop" design personality
 * Style: Organic lines, warm coral/accent fills at 12-18% opacity, no gradients
 */

import { memo } from 'react';

interface IllustrationProps {
	className?: string;
}

/**
 * EmptyStateCanvas - Dashboard empty state
 * Depicts a blank canvas with a pencil, inviting creation
 */
export const EmptyStateCanvas = memo(function EmptyStateCanvas({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 160 120"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-32 h-24'}
		>
			{/* Canvas/board with slight organic wobble */}
			<rect
				x="20"
				y="20"
				width="100"
				height="75"
				rx="6"
				fill="var(--color-surface)"
				stroke="var(--color-border)"
				strokeWidth="1.5"
			/>
			{/* Single sticky note waiting for content */}
			<rect x="45" y="40" width="30" height="25" rx="3" fill="var(--card-mint-bg)" opacity="0.6" />
			{/* Pencil hovering at an angle */}
			<g transform="translate(90, 35) rotate(-30)">
				<rect x="0" y="0" width="8" height="40" rx="1" fill="var(--color-primary)" opacity="0.8" />
				<path d="M0 35 L4 45 L8 35 Z" fill="var(--color-text-tertiary)" opacity="0.5" />
			</g>
			{/* Small decorative dots */}
			<circle cx="140" cy="30" r="3" fill="var(--color-primary)" opacity="0.15" />
			<circle cx="150" cy="45" r="2" fill="var(--color-accent)" opacity="0.15" />
		</svg>
	);
});

/**
 * PlantGrowing - "Went Well" column empty state
 * A small plant growing to represent positivity and growth
 */
export const PlantGrowing = memo(function PlantGrowing({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 80 80"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-16 h-16'}
		>
			{/* Pot */}
			<path
				d="M25 55 L28 70 L52 70 L55 55 Z"
				fill="var(--color-surface)"
				stroke="var(--color-border)"
				strokeWidth="1.5"
			/>
			{/* Soil */}
			<ellipse cx="40" cy="55" rx="12" ry="3" fill="var(--color-text-muted)" opacity="0.3" />
			{/* Stem */}
			<path
				d="M40 55 Q38 45 40 35 Q42 25 40 15"
				stroke="var(--card-mint-text)"
				strokeWidth="2"
				strokeLinecap="round"
				fill="none"
			/>
			{/* Leaves */}
			<ellipse cx="35" cy="30" rx="6" ry="4" fill="var(--card-mint-bg)" opacity="0.8" />
			<ellipse cx="45" cy="25" rx="6" ry="4" fill="var(--card-mint-bg)" opacity="0.8" />
			<ellipse cx="40" cy="18" rx="5" ry="4" fill="var(--card-mint-bg)" opacity="0.8" />
		</svg>
	);
});

/**
 * MagnifyingGlass - "To Improve" column empty state
 * A magnifying glass examining something closely
 */
export const MagnifyingGlass = memo(function MagnifyingGlass({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 80 80"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-16 h-16'}
		>
			{/* Handle */}
			<rect
				x="50"
				y="50"
				width="8"
				height="25"
				rx="2"
				transform="rotate(45 54 62.5)"
				fill="var(--color-surface)"
				stroke="var(--color-border)"
				strokeWidth="1.5"
			/>
			{/* Lens rim */}
			<circle
				cx="35"
				cy="35"
				r="22"
				fill="var(--card-sunshine-bg)"
				opacity="0.4"
				stroke="var(--card-sunshine-text)"
				strokeWidth="2"
			/>
			{/* Lens glass */}
			<circle cx="35" cy="35" r="18" fill="var(--color-surface)" opacity="0.3" />
			{/* Detail being examined */}
			<circle cx="30" cy="32" r="3" fill="var(--card-sunshine-text)" opacity="0.5" />
			<circle cx="40" cy="38" r="2" fill="var(--card-sunshine-text)" opacity="0.4" />
			<path
				d="M28 42 Q35 45 42 40"
				stroke="var(--card-sunshine-text)"
				strokeWidth="1.5"
				strokeLinecap="round"
				opacity="0.5"
				fill="none"
			/>
		</svg>
	);
});

/**
 * PaperAirplane - "Action Items" column empty state
 * A paper airplane taking off
 */
export const PaperAirplane = memo(function PaperAirplane({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 80 80"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-16 h-16'}
		>
			{/* Motion trail */}
			<path
				d="M10 65 Q25 55 35 45"
				stroke="var(--color-border)"
				strokeWidth="2"
				strokeLinecap="round"
				strokeDasharray="4 3"
				opacity="0.4"
				fill="none"
			/>
			{/* Paper airplane body */}
			<path
				d="M25 55 L65 25 L45 45 L55 65 Z"
				fill="var(--card-peach-bg)"
				opacity="0.6"
				stroke="var(--card-peach-text)"
				strokeWidth="1.5"
				strokeLinejoin="round"
			/>
			{/* Fold line */}
			<path
				d="M45 45 L65 25"
				stroke="var(--card-peach-text)"
				strokeWidth="1"
				opacity="0.4"
				fill="none"
			/>
			{/* Decorative clouds */}
			<circle cx="60" cy="15" r="4" fill="var(--color-surface)" opacity="0.8" />
			<circle cx="68" cy="18" r="3" fill="var(--color-surface)" opacity="0.6" />
		</svg>
	);
});

/**
 * AuthCollaboration - Auth panel illustration
 * People collaborating around a board with sticky notes
 */
export const AuthCollaboration = memo(function AuthCollaboration({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 200 160"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-full max-w-[280px] h-auto'}
		>
			{/* Central board */}
			<rect
				x="50"
				y="20"
				width="100"
				height="70"
				rx="6"
				fill="var(--color-surface)"
				stroke="var(--color-border)"
				strokeWidth="1.5"
			/>
			{/* Sticky notes */}
			<rect x="60" y="30" width="25" height="20" rx="2" fill="var(--card-mint-bg)" opacity="0.8" />
			<rect
				x="90"
				y="35"
				width="25"
				height="20"
				rx="2"
				fill="var(--card-sunshine-bg)"
				opacity="0.8"
			/>
			<rect x="120" y="28" width="22" height="18" rx="2" fill="var(--card-sky-bg)" opacity="0.8" />
			<rect x="65" y="58" width="22" height="18" rx="2" fill="var(--card-peach-bg)" opacity="0.8" />
			<rect
				x="95"
				y="60"
				width="22"
				height="18"
				rx="2"
				fill="var(--card-lavender-bg)"
				opacity="0.8"
			/>

			{/* Person 1 - left */}
			<g transform="translate(10, 80)">
				<ellipse cx="20" cy="45" rx="15" ry="25" fill="var(--color-primary)" opacity="0.12" />
				<circle cx="20" cy="15" r="12" fill="var(--color-primary)" opacity="0.15" />
			</g>

			{/* Person 2 - right */}
			<g transform="translate(155, 85)">
				<ellipse cx="20" cy="40" rx="15" ry="22" fill="var(--color-accent)" opacity="0.12" />
				<circle cx="20" cy="12" r="12" fill="var(--color-accent)" opacity="0.15" />
			</g>

			{/* Connection lines */}
			<path
				d="M45 110 Q75 125 100 110"
				stroke="var(--color-border-hover)"
				strokeWidth="1.5"
				strokeDasharray="4 3"
				fill="none"
				opacity="0.5"
			/>
		</svg>
	);
});

/**
 * HeroCollaboration - Landing page hero illustration
 * A scene of people collaborating around a board with sticky notes floating between them
 */
export const HeroCollaboration = memo(function HeroCollaboration({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 400 280"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-full h-auto'}
		>
			{/* Background decorative elements */}
			<circle cx="50" cy="50" r="20" fill="var(--color-primary)" opacity="0.08" />
			<circle cx="350" cy="220" r="25" fill="var(--color-accent)" opacity="0.08" />

			{/* Central retro board */}
			<rect
				x="120"
				y="60"
				width="160"
				height="120"
				rx="8"
				fill="var(--color-surface)"
				stroke="var(--color-border)"
				strokeWidth="2"
			/>

			{/* Column dividers on board */}
			<line x1="173" y1="70" x2="173" y2="170" stroke="var(--color-divider)" strokeWidth="1" />
			<line x1="226" y1="70" x2="226" y2="170" stroke="var(--color-divider)" strokeWidth="1" />

			{/* Sticky notes on board */}
			<rect x="130" y="80" width="35" height="28" rx="3" fill="var(--card-mint-bg)" opacity="0.9" />
			<rect
				x="182"
				y="90"
				width="35"
				height="28"
				rx="3"
				fill="var(--card-sunshine-bg)"
				opacity="0.9"
			/>
			<rect x="235" y="85" width="35" height="28" rx="3" fill="var(--card-sky-bg)" opacity="0.9" />
			<rect
				x="135"
				y="125"
				width="32"
				height="26"
				rx="3"
				fill="var(--card-peach-bg)"
				opacity="0.9"
			/>
			<rect
				x="190"
				y="135"
				width="32"
				height="26"
				rx="3"
				fill="var(--card-lavender-bg)"
				opacity="0.9"
			/>

			{/* Floating sticky notes */}
			<rect
				x="40"
				y="100"
				width="30"
				height="24"
				rx="3"
				fill="var(--card-mint-bg)"
				opacity="0.6"
				transform="rotate(-15 55 112)"
			/>
			<rect
				x="330"
				y="90"
				width="30"
				height="24"
				rx="3"
				fill="var(--card-sky-bg)"
				opacity="0.6"
				transform="rotate(12 345 102)"
			/>
			<rect
				x="300"
				y="180"
				width="28"
				height="22"
				rx="3"
				fill="var(--card-sunshine-bg)"
				opacity="0.5"
				transform="rotate(-8 314 191)"
			/>

			{/* Person 1 - left side */}
			<g transform="translate(30, 140)">
				<ellipse cx="30" cy="60" rx="22" ry="35" fill="var(--color-primary)" opacity="0.1" />
				<circle cx="30" cy="20" r="18" fill="var(--color-primary)" opacity="0.12" />
				{/* Arm pointing */}
				<path
					d="M50 50 Q70 60 90 50"
					stroke="var(--color-primary)"
					strokeWidth="3"
					strokeLinecap="round"
					opacity="0.15"
					fill="none"
				/>
			</g>

			{/* Person 2 - right side */}
			<g transform="translate(310, 130)">
				<ellipse cx="30" cy="65" rx="22" ry="38" fill="var(--color-accent)" opacity="0.1" />
				<circle cx="30" cy="22" r="18" fill="var(--color-accent)" opacity="0.12" />
			</g>

			{/* Person 3 - top */}
			<g transform="translate(170, 10)">
				<ellipse cx="30" cy="25" rx="20" ry="22" fill="var(--card-lavender-text)" opacity="0.08" />
				<circle cx="30" cy="12" r="14" fill="var(--card-lavender-text)" opacity="0.1" />
			</g>

			{/* Connection lines between people */}
			<path
				d="M80 180 Q130 200 180 190"
				stroke="var(--color-border-hover)"
				strokeWidth="1.5"
				strokeDasharray="5 4"
				opacity="0.4"
				fill="none"
			/>
			<path
				d="M220 190 Q270 200 320 180"
				stroke="var(--color-border-hover)"
				strokeWidth="1.5"
				strokeDasharray="5 4"
				opacity="0.4"
				fill="none"
			/>

			{/* Small decorative dots */}
			<circle cx="20" cy="200" r="4" fill="var(--color-primary)" opacity="0.1" />
			<circle cx="380" cy="60" r="3" fill="var(--color-accent)" opacity="0.1" />
			<circle cx="200" cy="250" r="5" fill="var(--color-primary)" opacity="0.08" />
		</svg>
	);
});

/**
 * TwoPeopleWaving - Anonymous join flow illustration
 * Two people high-fiving or waving to welcome new participants
 */
export const TwoPeopleWaving = memo(function TwoPeopleWaving({ className }: IllustrationProps) {
	return (
		<svg
			viewBox="0 0 120 100"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-24 h-20'}
		>
			{/* Person 1 - left */}
			<g transform="translate(10, 20)">
				<ellipse cx="20" cy="45" rx="18" ry="28" fill="var(--color-primary)" opacity="0.1" />
				<circle cx="20" cy="15" r="14" fill="var(--color-primary)" opacity="0.12" />
				{/* Waving arm */}
				<path
					d="M35 30 Q50 10 45 0"
					stroke="var(--color-primary)"
					strokeWidth="3"
					strokeLinecap="round"
					opacity="0.15"
					fill="none"
				/>
			</g>

			{/* Person 2 - right */}
			<g transform="translate(70, 25)">
				<ellipse cx="20" cy="40" rx="18" ry="26" fill="var(--color-accent)" opacity="0.1" />
				<circle cx="20" cy="12" r="14" fill="var(--color-accent)" opacity="0.12" />
				{/* Waving arm */}
				<path
					d="M5 28 Q-10 8 -5 -2"
					stroke="var(--color-accent)"
					strokeWidth="3"
					strokeLinecap="round"
					opacity="0.15"
					fill="none"
				/>
			</g>

			{/* Connection spark */}
			<circle cx="60" cy="30" r="3" fill="var(--color-primary)" opacity="0.3" />
			<path
				d="M50 25 L55 30 L50 35"
				stroke="var(--color-primary)"
				strokeWidth="1.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				opacity="0.2"
				fill="none"
			/>
			<path
				d="M70 25 L65 30 L70 35"
				stroke="var(--color-accent)"
				strokeWidth="1.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				opacity="0.2"
				fill="none"
			/>
		</svg>
	);
});

/**
 * HandDrawnUnderline - A reusable underline component for emphasizing text
 * SVG path that looks hand-drawn to underline key phrases
 */
export const HandDrawnUnderline = memo(function HandDrawnUnderline({
	className,
	color = 'var(--color-primary)',
}: IllustrationProps & { color?: string }) {
	return (
		<svg
			viewBox="0 0 200 12"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-full h-3'}
			preserveAspectRatio="none"
		>
			<path
				d="M2 8 Q50 2 100 6 T198 4"
				stroke={color}
				strokeWidth="3"
				strokeLinecap="round"
				opacity="0.6"
				fill="none"
			/>
		</svg>
	);
});

/**
 * OrganicDivider - A gentle wavy SVG line for section dividers
 * Replaces straight <hr> elements between landing page sections
 */
export const OrganicDivider = memo(function OrganicDivider({
	className,
	color = 'var(--color-border)',
}: IllustrationProps & { color?: string }) {
	return (
		<svg
			viewBox="0 0 1200 20"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className || 'w-full h-5'}
			preserveAspectRatio="none"
		>
			<path
				d="M0 10 Q300 0 600 10 T1200 10"
				stroke={color}
				strokeWidth="1"
				opacity="0.5"
				fill="none"
			/>
		</svg>
	);
});
