'use client';

import { memo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../../lib/utils/cn';
import LayoutDashboard from 'lucide-react/dist/esm/icons/layout-dashboard';
import Users from 'lucide-react/dist/esm/icons/users';
import Building2 from 'lucide-react/dist/esm/icons/building-2';
import BarChart3 from 'lucide-react/dist/esm/icons/bar-chart-3';
import TrendingUp from 'lucide-react/dist/esm/icons/trending-up';
import FileText from 'lucide-react/dist/esm/icons/file-text';
import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';

const navItems = [
	{ href: '/admin', label: 'Overview', icon: LayoutDashboard },
	{ href: '/admin/growth', label: 'Growth Analytics', icon: TrendingUp },
	{ href: '/admin/users', label: 'Users', icon: Users },
	{ href: '/admin/workspaces', label: 'Workspaces', icon: Building2 },
	{ href: '/admin/retrospectives', label: 'Retrospectives', icon: BarChart3 },
	{ href: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
];

export const AdminSidebar = memo(function AdminSidebar() {
	const pathname = usePathname();

	return (
		<aside
			className="fixed left-0 top-0 h-screen w-64 border-r flex flex-col z-10"
			style={{
				backgroundColor: 'var(--color-surface)',
				borderColor: 'var(--color-border)',
			}}
		>
			<div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
				<h1 className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>
					Admin Panel
				</h1>
				<p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
					System Management
				</p>
			</div>

			<nav className="flex-1 p-3 space-y-1" role="navigation" aria-label="Admin navigation">
				{navItems.map((item) => {
					const isActive =
						pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
					const Icon = item.icon;
					return (
						<Link
							key={item.href}
							href={item.href}
							className={cn(
								'flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-sm font-medium transition-colors',
								isActive
									? 'bg-[var(--color-primary)] text-white'
									: 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]',
							)}
						>
							<Icon className="w-4 h-4 shrink-0" />
							{item.label}
						</Link>
					);
				})}
			</nav>

			<div className="p-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
				<Link
					href="/dashboard"
					className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors"
				>
					<ArrowLeft className="w-4 h-4 shrink-0" />
					Back to App
				</Link>
			</div>
		</aside>
	);
});
