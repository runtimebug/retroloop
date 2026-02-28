'use client';

import { memo } from 'react';

export interface AuthDividerProps {
	text?: string;
}

export const AuthDivider = memo(function AuthDivider({
	text = 'or continue with',
}: AuthDividerProps) {
	return (
		<div className="relative my-6">
			<div className="absolute inset-0 flex items-center">
				<div className="w-full border-t border-[var(--color-border)]" />
			</div>
			<div className="relative flex justify-center text-sm">
				<span className="px-4 bg-white text-[var(--color-text-muted)]">{text}</span>
			</div>
		</div>
	);
});
