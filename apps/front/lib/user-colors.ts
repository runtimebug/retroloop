/**
 * User Color Assignment System
 * Each user gets a consistent muted pastel color for all their cards in a retrospective
 * Updated with warm, distinctive palette from Design System v2
 */

// Muted, natural card colors for users - warm workshop palette
const USER_COLORS: UserColor[] = [
	{ name: 'mint', bg: '#EEF8F2', text: '#2D6B42', border: '#C8E8D2' },
	{ name: 'sky', bg: '#EEF4FA', text: '#2D5580', border: '#C0D8EE' },
	{ name: 'sunshine', bg: '#FEF8EC', text: '#7A6530', border: '#F0DEB0' },
	{ name: 'peach', bg: '#FEF2EE', text: '#8A4A35', border: '#F0CEC2' },
	{ name: 'lavender', bg: '#F2EEFA', text: '#5A3D80', border: '#D4C4EE' },
	{ name: 'lemon', bg: '#FDFAEC', text: '#6B6030', border: '#E8E0B8' },
	{ name: 'seafoam', bg: '#EDF8F6', text: '#2D6860', border: '#C2E8E0' },
	{ name: 'rose', bg: '#FDF0F2', text: '#804050', border: '#F0C8D0' },
] as const;

export type UserColor = {
	name: string;
	bg: string;
	text: string;
	border: string;
};

// Generate a consistent color for a user based on their ID
export function getUserColor(userId: string): UserColor {
	// Simple hash function to get consistent index
	let hash = 0;
	for (let i = 0; i < userId.length; i++) {
		const char = userId.charCodeAt(i);
		hash = (hash << 5) - hash + char;
		hash = hash & hash; // Convert to 32bit integer
	}
	const index = Math.abs(hash) % USER_COLORS.length;
	return USER_COLORS[index];
}

// Build a color map for all participants
export function buildUserColorMap(userIds: string[]): Map<string, UserColor> {
	const map = new Map<string, UserColor>();
	const usedIndices = new Set<number>();

	// First pass: assign based on hash
	userIds.forEach((userId) => {
		const color = getUserColor(userId);
		const colorIndex = USER_COLORS.findIndex((c) => c.name === color.name);

		// If this color is already used, find next available
		if (usedIndices.has(colorIndex)) {
			let nextIndex = colorIndex;
			while (usedIndices.has(nextIndex)) {
				nextIndex = (nextIndex + 1) % USER_COLORS.length;
			}
			map.set(userId, USER_COLORS[nextIndex]);
			usedIndices.add(nextIndex);
		} else {
			map.set(userId, color);
			usedIndices.add(colorIndex);
		}
	});

	return map;
}
