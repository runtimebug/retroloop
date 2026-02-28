'use client';

import { memo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../../../../lib/utils/cn';

const tabs = [
	{ href: '/admin/growth', label: 'Overview' },
	{ href: '/admin/growth/acquisition', label: 'Acquisition' },
	{ href: '/admin/growth/engagement', label: 'Engagement' },
	{ href: '/admin/growth/retention', label: 'Retention' },
	{ href: '/admin/growth/usage', label: 'Usage' },
	{ href: '/admin/growth/alerts', label: 'Alerts' },
];

const GrowthTabNav = memo(function GrowthTabNav() {
	const pathname = usePathname();

	return (
		<div
			className="flex gap-1 p-1 mx-8 mt-6 rounded-lg w-fit"
			style={{ backgroundColor: 'var(--color-surface-hover)' }}
		>
			{tabs.map((tab) => {
				const isActive = pathname === tab.href;
				return (
					<Link
						key={tab.href}
						href={tab.href}
						className={cn(
							'px-4 py-2 rounded-md text-sm font-medium transition-colors',
							isActive
								? 'bg-[var(--color-primary)] text-white'
								: 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
						)}
					>
						{tab.label}
					</Link>
				);
			})}
		</div>
	);
});

export default function GrowthLayout({ children }: { children: React.ReactNode }) {
	return (
		<div>
			<GrowthTabNav />
			{children}
		</div>
	);
}
