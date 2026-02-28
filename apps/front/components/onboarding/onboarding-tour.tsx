'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useOnboarding } from '../../hooks/use-onboarding';
import { TourTooltip } from './tour-tooltip';
import { Button } from '../ui/button';

import HelpCircle from 'lucide-react/dist/esm/icons/help-circle';

interface OnboardingContextType {
	isActive: boolean;
	isCompleted: boolean;
	currentStep: number;
	totalSteps: number;
	startTour: () => void;
	skipTour: () => void;
	resetTour: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | null>(null);

export function useOnboardingContext() {
	const context = useContext(OnboardingContext);
	if (!context) {
		throw new Error('useOnboardingContext must be used within an OnboardingProvider');
	}
	return context;
}

interface OnboardingProviderProps {
	children: ReactNode;
}

export function OnboardingProvider({ children }: OnboardingProviderProps) {
	const {
		isHydrated,
		isActive,
		isCompleted,
		currentStep,
		currentStepData,
		totalSteps,
		startTour,
		nextStep,
		prevStep,
		skipTour,
		resetTour,
	} = useOnboarding();

	// Don't render anything until hydrated to prevent mismatch
	if (!isHydrated) {
		return <>{children}</>;
	}

	return (
		<OnboardingContext.Provider
			value={{
				isActive,
				isCompleted,
				currentStep,
				totalSteps,
				startTour,
				skipTour,
				resetTour,
			}}
		>
			{children}
			{currentStepData && (
				<TourTooltip
					step={currentStepData}
					currentStep={currentStep}
					totalSteps={totalSteps}
					isOpen={isActive}
					onNext={nextStep}
					onPrev={prevStep}
					onSkip={skipTour}
				/>
			)}
		</OnboardingContext.Provider>
	);
}

interface RestartTourButtonProps {
	className?: string;
	variant?: 'primary' | 'secondary' | 'ghost';
	size?: 'sm' | 'md' | 'lg';
}

export function RestartTourButton({
	className,
	variant = 'ghost',
	size = 'sm',
}: RestartTourButtonProps) {
	const context = useContext(OnboardingContext);

	// Don't render until context is available (after hydration)
	if (!context) {
		return null;
	}

	const { resetTour } = context;

	return (
		<Button
			variant={variant}
			size={size}
			onClick={resetTour}
			leftIcon={<HelpCircle className="w-4 h-4" />}
			className={className}
		>
			Restart Tour
		</Button>
	);
}
