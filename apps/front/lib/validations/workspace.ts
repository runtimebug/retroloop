import type { ValidationRule } from './auth';

export const workspaceValidation = {
	name: {
		required: true,
		minLength: 2,
		maxLength: 50,
		message: 'Workspace name must be between 2 and 50 characters',
	},
	description: {
		maxLength: 200,
		message: 'Description must be less than 200 characters',
	},
} satisfies Record<string, ValidationRule>;

export interface WorkspaceFormData {
	name: string;
	description: string;
	color?: string;
}

export const WORKSPACE_COLORS = [
	{ name: 'Blue', value: 'from-blue-400 to-blue-600', bg: '#3b82f6' },
	{ name: 'Green', value: 'from-green-400 to-green-600', bg: '#22c55e' },
	{ name: 'Purple', value: 'from-purple-400 to-purple-600', bg: '#8b5cf6' },
	{ name: 'Orange', value: 'from-orange-400 to-orange-600', bg: '#f59e0b' },
	{ name: 'Pink', value: 'from-pink-400 to-pink-600', bg: '#ec4899' },
	{ name: 'Teal', value: 'from-teal-400 to-teal-600', bg: '#14b8a6' },
] as const;
