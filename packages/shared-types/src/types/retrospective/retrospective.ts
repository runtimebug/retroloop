import type { BaseEntity } from '../common';

export interface Retrospective extends BaseEntity {
	title: string;
	description?: string;
	workspaceId: string;
	facilitatorId: string;
	maxCardsPerUser: number; // Maximum cards each user can create (0 = unlimited)
	maxVotesPerUser: number; // Maximum votes each user can cast (0 = unlimited)
	maxVotesPerCard: number; // Maximum votes a single card can receive from one user (typically 1)
	timerDuration: number; // in seconds
	timerEndAt?: Date;
	timerPausedRemaining?: number; // Seconds remaining when timer is paused (null = not paused)
	isPublic: boolean; // Allow public access regardless of workspace visibility
	allowParticipantTimers: boolean; // Allow non-facilitators to start/stop timers
	enableReactions: boolean; // Enable emoji reactions on cards
	isBlindVoting: boolean; // Hide vote counts when enabled
	enableSearchFilter: boolean; // Enable card search and filter functionality
	isCompleted: boolean;
	isDemo: boolean;
}
