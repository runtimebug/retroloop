'use client';

import { memo } from 'react';
import Link from 'next/link';
import { LogoFull } from '../brand/logo';

const footerLinks = {
	product: [
		{ label: 'Features', href: '#features' },
		{ label: 'About', href: '#about' },
	],
	resources: [{ label: 'Documentation', href: '/docs' }],
	legal: [
		{ label: 'Privacy', href: '/privacy' },
		{ label: 'Terms', href: '/terms' },
	],
};

/**
 * OrganicDivider - A wavy SVG line replacing straight hr
 */
const OrganicDivider = memo(function OrganicDivider() {
	return (
		<div className="w-full overflow-hidden py-4">
			<svg
				viewBox="0 0 1200 24"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				className="w-full h-6"
				preserveAspectRatio="none"
			>
				<path
					d="M0 12C100 8 200 16 300 12C400 8 500 16 600 12C700 8 800 16 900 12C1000 8 1100 16 1200 12"
					stroke="var(--color-border)"
					strokeWidth="1.5"
					strokeLinecap="round"
					fill="none"
				/>
			</svg>
		</div>
	);
});

export const Footer = memo(function Footer() {
	return (
		<footer className="bg-[var(--color-surface)] border-t border-[var(--color-border)]">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
				<div className="grid grid-cols-2 md:grid-cols-4 gap-8">
					{/* Brand */}
					<div className="col-span-2">
						<Link href="/" className="inline-block mb-4">
							<LogoFull size="sm" />
						</Link>
						<p className="text-[var(--color-text-secondary)] text-sm max-w-xs leading-relaxed">
							Helping agile teams run better retrospectives and continuously improve since 2026.
						</p>
					</div>

					{/* Links */}
					<div>
						<h3 className="font-semibold text-[var(--color-text-primary)] mb-4 heading">Product</h3>
						<ul className="space-y-3">
							{footerLinks.product.map((link) => (
								<li key={link.label}>
									<Link
										href={link.href}
										className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
									>
										{link.label}
									</Link>
								</li>
							))}
						</ul>
					</div>

					<div>
						<h3 className="font-semibold text-[var(--color-text-primary)] mb-4 heading">
							Resources
						</h3>
						<ul className="space-y-3">
							{footerLinks.resources.map((link) => (
								<li key={link.label}>
									<Link
										href={link.href}
										className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
									>
										{link.label}
									</Link>
								</li>
							))}
						</ul>
					</div>
				</div>

				<OrganicDivider />

				<div className="flex flex-col md:flex-row justify-between items-center gap-4">
					<p className="text-sm text-[var(--color-text-muted)]">
						© 2026 RetroLoop. All rights reserved.
					</p>
					<div className="flex flex-col md:flex-row items-center gap-4">
						<p className="text-sm text-[var(--color-text-muted)]">
							Coded by{' '}
							<a
								href="https://runtimebug.com"
								target="_blank"
								rel="noopener noreferrer"
								className="text-[var(--color-primary)] hover:underline"
							>
								runtimebug
							</a>
						</p>
						<div className="hidden md:block w-px h-4 bg-[var(--color-border)]" />
						<div className="flex gap-6">
							{footerLinks.legal.map((link) => (
								<Link
									key={link.label}
									href={link.href}
									className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors"
								>
									{link.label}
								</Link>
							))}
						</div>
					</div>
				</div>
			</div>
		</footer>
	);
});
