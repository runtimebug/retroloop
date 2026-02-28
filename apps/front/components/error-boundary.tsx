'use client';

import { Component, type ReactNode, type ErrorInfo } from 'react';
import { Button } from './ui/button';

interface Props {
	children: ReactNode;
	fallback?: ReactNode;
}

interface State {
	hasError: boolean;
	error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
	constructor(props: Props) {
		super(props);
		this.state = { hasError: false };
	}

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: ErrorInfo) {
		console.error('ErrorBoundary caught an error:', error, errorInfo);
	}

	handleReset = () => {
		this.setState({ hasError: false, error: undefined });
	};

	render() {
		if (this.state.hasError) {
			if (this.props.fallback) {
				return this.props.fallback;
			}

			return (
				<div className="min-h-screen flex items-center justify-center p-4">
					<div className="max-w-md w-full text-center">
						<div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-100 flex items-center justify-center">
							<svg
								className="w-10 h-10 text-red-600"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2}
									d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
								/>
							</svg>
						</div>
						<h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">
							Something went wrong
						</h1>
						<p className="text-[var(--color-text-secondary)] mb-6">
							We&apos;re sorry, but something unexpected happened. Please try again.
						</p>
						{this.state.error && (
							<div className="mb-6 p-3 rounded bg-red-50 text-left overflow-auto">
								<code className="text-xs text-red-700">{this.state.error.message}</code>
							</div>
						)}
						<div className="flex gap-3 justify-center">
							<Button onClick={this.handleReset}>Try again</Button>
							<Button variant="secondary" onClick={() => window.location.reload()}>
								Reload page
							</Button>
						</div>
					</div>
				</div>
			);
		}

		return this.props.children;
	}
}

// Specialized error boundary for retro board
export class RetroErrorBoundary extends Component<Props, State> {
	constructor(props: Props) {
		super(props);
		this.state = { hasError: false };
	}

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: ErrorInfo) {
		console.error('RetroErrorBoundary caught an error:', error, errorInfo);
	}

	handleReset = () => {
		this.setState({ hasError: false, error: undefined });
	};

	render() {
		if (this.state.hasError) {
			return (
				<div className="min-h-[400px] flex items-center justify-center p-4">
					<div className="text-center">
						<div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
							<svg
								className="w-8 h-8 text-red-600"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2}
									d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
								/>
							</svg>
						</div>
						<h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
							Retro board error
						</h2>
						<p className="text-[var(--color-text-secondary)] mb-4 max-w-sm">
							There was a problem loading the retrospective. Please try again.
						</p>
						<div className="flex gap-3 justify-center">
							<Button onClick={this.handleReset}>Try again</Button>
							<Button variant="secondary" onClick={() => window.location.reload()}>
								Reload
							</Button>
						</div>
					</div>
				</div>
			);
		}

		return this.props.children;
	}
}
