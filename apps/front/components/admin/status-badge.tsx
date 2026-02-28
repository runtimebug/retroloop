'use client';

import { memo } from 'react';
import { cn } from '../../lib/utils/cn';

interface StatusBadgeProps {
	variant: 'active' | 'suspended' | 'admin' | 'verified' | 'unverified' | 'public' | 'private';
	children: React.ReactNode;
	className?: string;
}

const variants: Record<StatusBadgeProps['variant'], string> = {
	active: 'bg-green-500/10 text-green-600 border-green-500/20',
	suspended: 'bg-red-500/10 text-red-600 border-red-500/20',
	admin: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
	verified: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
	unverified: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
	public: 'bg-green-500/10 text-green-600 border-green-500/20',
	private: 'bg-gray-500/10 text-gray-600 border-gray-500/20',
};

export const StatusBadge = memo(function StatusBadge({
	variant,
	children,
	className,
}: StatusBadgeProps) {
	return (
		<span
			className={cn(
				'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border',
				variants[variant],
				className,
			)}
		>
			{children}
		</span>
	);
});
