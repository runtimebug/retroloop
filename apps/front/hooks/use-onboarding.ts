'use client';

import { useState, useEffect, useCallback } from 'react';

const ONBOARDING_STORAGE_KEY = 'retro:onboarding';
const ONBOARDING_VERSION = 'v1';

export interface OnboardingState {
	isCompleted: boolean;
	currentStep: number;
	version: string;
}

export interface OnboardingStep {
	id: string;
	title: string;
	content: string;
	targetSelector?: string;
	position?: 'top' | 'bottom' | 'left' | 'right';
	action?: 'click' | 'input';
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
	{
		id: 'welcome',
		title: 'Welcome to RetroLoop! 👋',
		content:
			"This is your dashboard where you can manage workspaces and retrospectives. Let's take a quick tour to get you started!",
		position: 'bottom',
	},
	{
		id: 'create-workspace',
		title: 'Create Your First Workspace',
		content:
			'Workspaces help you organize retrospectives for different teams or projects. Click here to create your first workspace.',
		targetSelector: '[data-tour="create-workspace"]',
		position: 'bottom',
	},
	{
		id: 'workspace-card',
		title: 'Your Workspaces',
		content:
			'Once created, your workspaces will appear here. Each workspace can have multiple retrospectives and team members.',
		targetSelector: '[data-tour="workspace-card"]',
		position: 'right',
	},
];

const defaultState: OnboardingState = {
	isCompleted: false,
	currentStep: 0,
	version: ONBOARDING_VERSION,
};

function getInitialState(): OnboardingState {
	if (typeof window === 'undefined') {
		return defaultState;
	}

	try {
		const stored = localStorage.getItem(ONBOARDING_STORAGE_KEY);
		if (stored) {
			const parsed = JSON.parse(stored) as OnboardingState;
			// Reset if version changed
			if (parsed.version !== ONBOARDING_VERSION) {
				return defaultState;
			}
			return parsed;
		}
	} catch {
		// Ignore localStorage errors
	}
	return defaultState;
}

export function useOnboarding() {
	const [state, setState] = useState<OnboardingState>(defaultState);
	const [isHydrated, setIsHydrated] = useState(false);

	// Hydrate from localStorage on mount
	useEffect(() => {
		setState(getInitialState());
		setIsHydrated(true);
	}, []);

	// Persist to localStorage
	useEffect(() => {
		if (!isHydrated || typeof window === 'undefined') return;

		try {
			localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(state));
		} catch {
			// Ignore localStorage errors
		}
	}, [state, isHydrated]);

	const startTour = useCallback(() => {
		setState((prev) => ({
			...prev,
			isCompleted: false,
			currentStep: 0,
		}));
	}, []);

	const nextStep = useCallback(() => {
		setState((prev) => {
			const nextStepIndex = prev.currentStep + 1;
			if (nextStepIndex >= ONBOARDING_STEPS.length) {
				return {
					...prev,
					isCompleted: true,
					currentStep: ONBOARDING_STEPS.length,
				};
			}
			return {
				...prev,
				currentStep: nextStepIndex,
			};
		});
	}, []);

	const prevStep = useCallback(() => {
		setState((prev) => ({
			...prev,
			currentStep: Math.max(0, prev.currentStep - 1),
			isCompleted: false,
		}));
	}, []);

	const skipTour = useCallback(() => {
		setState((prev) => ({
			...prev,
			isCompleted: true,
			currentStep: ONBOARDING_STEPS.length,
		}));
	}, []);

	const resetTour = useCallback(() => {
		setState(defaultState);
	}, []);

	const currentStepData = ONBOARDING_STEPS[state.currentStep] || null;
	const isActive = !state.isCompleted && state.currentStep < ONBOARDING_STEPS.length;
	const progress = Math.min(100, (state.currentStep / ONBOARDING_STEPS.length) * 100);

	return {
		isHydrated,
		isActive,
		isCompleted: state.isCompleted,
		currentStep: state.currentStep,
		currentStepData,
		totalSteps: ONBOARDING_STEPS.length,
		progress,
		startTour,
		nextStep,
		prevStep,
		skipTour,
		resetTour,
	};
}
