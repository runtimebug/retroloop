'use client';

import { memo } from 'react';

export const SkipLink = memo(function SkipLink() {
	return (
		<a
			href="#main-content"
			className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 
			           focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--color-primary)] 
			           focus:text-white focus:rounded-lg focus:font-medium
			           focus:shadow-lg focus:outline-none focus:ring-2 
			           focus:ring-offset-2 focus:ring-[var(--color-primary)]"
		>
			Skip to main content
		</a>
	);
});
