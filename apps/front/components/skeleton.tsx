'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';

/**
 * Loading Skeleton Components
 * Provides visual feedback during data loading
 * Following AGENTS.md best practices for performance
 */

// Base skeleton component (AGENTS.md 5.5 - memoized)
export const Skeleton = memo(function Skeleton({
	className = '',
	width,
	height,
}: {
	className?: string;
	width?: string | number;
	height?: string | number;
}) {
	return (
		<motion.div
			initial={{ opacity: 0.4 }}
			animate={{ opacity: [0.4, 0.7, 0.4] }}
			transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
			className={`rounded-lg ${className}`}
			style={{
				width: width || '100%',
				height: height || '100%',
				background:
					'linear-gradient(90deg, var(--color-divider) 25%, var(--color-border) 50%, var(--color-divider) 75%)',
				backgroundSize: '200% 100%',
			}}
		/>
	);
});

// Card skeleton for retro cards (AGENTS.md 5.5 - memoized)
export const CardSkeleton = memo(function CardSkeleton() {
	return (
		<div
			className="rounded-xl p-4 space-y-3 border-l-4"
			style={{
				backgroundColor: 'var(--color-surface)',
				borderColor: 'var(--color-border)',
				borderLeftColor: 'var(--color-border-hover)',
				boxShadow: 'var(--shadow-sm)',
			}}
		>
			<Skeleton height={16} width="80%" />
			<Skeleton height={12} width="60%" />
			<Skeleton height={12} width="90%" />
			<div className="flex justify-between items-center pt-2">
				<Skeleton height={28} width={70} className="rounded-full" />
				<Skeleton height={20} width={20} className="rounded-full" />
			</div>
		</div>
	);
});

// Column skeleton for retro columns (AGENTS.md 5.5 - memoized)
export const ColumnSkeleton = memo(function ColumnSkeleton() {
	return (
		<div
			className="rounded-2xl border overflow-hidden"
			style={{
				backgroundColor: 'var(--color-surface)',
				borderColor: 'var(--color-border)',
				boxShadow: 'var(--shadow-md)',
			}}
		>
			{/* Header */}
			<div className="p-5 border-b" style={{ borderColor: 'var(--color-divider)' }}>
				<div className="flex items-center gap-3">
					<Skeleton height={44} width={44} className="rounded-xl" />
					<div className="flex-1">
						<Skeleton height={20} width="50%" />
						<Skeleton height={14} width="30%" className="mt-2" />
					</div>
				</div>
			</div>

			{/* Cards */}
			<div className="p-4 space-y-3">
				<CardSkeleton />
				<CardSkeleton />
				<CardSkeleton />
			</div>

			{/* Add button */}
			<div className="p-4 border-t" style={{ borderColor: 'var(--color-divider)' }}>
				<Skeleton height={52} className="rounded-xl" />
			</div>
		</div>
	);
});

// Board skeleton - full retro board loading state (AGENTS.md 5.5 - memoized)
export const BoardSkeleton = memo(function BoardSkeleton() {
	return (
		<div className="min-h-screen" style={{ background: 'var(--color-background)' }}>
			{/* Header skeleton */}
			<header
				className="border-b sticky top-0 z-50 px-6 py-4"
				style={{
					backgroundColor: 'var(--color-surface)',
					borderColor: 'var(--color-border)',
				}}
			>
				<div className="flex items-center justify-between max-w-[1600px] mx-auto">
					<div className="flex items-center gap-3">
						<Skeleton height={36} width={36} className="rounded-xl" />
						<Skeleton height={24} width={180} />
					</div>
					<div className="flex items-center gap-3">
						<Skeleton height={36} width={120} className="rounded-xl" />
						<Skeleton height={36} width={36} className="rounded-xl" />
						<Skeleton height={36} width={90} className="rounded-xl" />
					</div>
				</div>
			</header>

			{/* Main content */}
			<main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					<ColumnSkeleton />
					<ColumnSkeleton />
					<ColumnSkeleton />
				</div>
			</main>
		</div>
	);
});

// List skeleton - for loading lists of items (AGENTS.md 5.5 - memoized)
export const ListSkeleton = memo(function ListSkeleton({ count = 3 }: { count?: number }) {
	return (
		<div className="space-y-3">
			{Array.from({ length: count }).map((_, i) => (
				<CardSkeleton key={i} />
			))}
		</div>
	);
});
