'use client';

import { memo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import ChevronLeft from 'lucide-react/dist/esm/icons/chevron-left';
import ChevronRight from 'lucide-react/dist/esm/icons/chevron-right';
import ArrowUpDown from 'lucide-react/dist/esm/icons/arrow-up-down';
import ArrowUp from 'lucide-react/dist/esm/icons/arrow-up';
import ArrowDown from 'lucide-react/dist/esm/icons/arrow-down';

export interface Column<T> {
	key: string;
	label: string;
	sortable?: boolean;
	width?: string;
	render?: (row: T) => ReactNode;
}

interface PaginationMeta {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
	hasNextPage: boolean;
	hasPreviousPage: boolean;
}

interface DataTableProps<T> {
	columns: Column<T>[];
	data: T[];
	meta?: PaginationMeta;
	isLoading?: boolean;
	sortKey?: string;
	sortOrder?: 'asc' | 'desc';
	onSort?: (key: string) => void;
	onPageChange?: (page: number) => void;
	emptyMessage?: string;
	rowKey: (row: T) => string;
}

function DataTableInner<T>({
	columns,
	data,
	meta,
	isLoading,
	sortKey,
	sortOrder,
	onSort,
	onPageChange,
	emptyMessage = 'No data found',
	rowKey,
}: DataTableProps<T>) {
	const renderSortIcon = (col: Column<T>) => {
		if (!col.sortable) return null;
		if (sortKey === col.key) {
			return sortOrder === 'asc' ? (
				<ArrowUp className="w-3.5 h-3.5 inline ml-1" />
			) : (
				<ArrowDown className="w-3.5 h-3.5 inline ml-1" />
			);
		}
		return <ArrowUpDown className="w-3.5 h-3.5 inline ml-1 opacity-40" />;
	};

	return (
		<div
			className="rounded-lg border overflow-hidden"
			style={{
				backgroundColor: 'var(--color-surface)',
				borderColor: 'var(--color-border)',
			}}
		>
			<div className="overflow-x-auto">
				<table className="w-full text-sm">
					<thead>
						<tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
							{columns.map((col) => (
								<th
									key={col.key}
									className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
										col.sortable
											? 'cursor-pointer select-none hover:bg-[var(--color-surface-hover)]'
											: ''
									}`}
									style={{
										color: 'var(--color-text-muted)',
										width: col.width,
									}}
									onClick={col.sortable && onSort ? () => onSort(col.key) : undefined}
								>
									{col.label}
									{renderSortIcon(col)}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{isLoading ? (
							Array.from({ length: 5 }).map((_, i) => (
								<tr
									key={`skeleton-${i}`}
									className="border-b"
									style={{ borderColor: 'var(--color-border)' }}
								>
									{columns.map((col) => (
										<td key={col.key} className="px-4 py-3">
											<div
												className="h-4 rounded animate-pulse"
												style={{ backgroundColor: 'var(--color-surface-hover)', width: '70%' }}
											/>
										</td>
									))}
								</tr>
							))
						) : data.length === 0 ? (
							<tr>
								<td
									colSpan={columns.length}
									className="px-4 py-12 text-center"
									style={{ color: 'var(--color-text-muted)' }}
								>
									{emptyMessage}
								</td>
							</tr>
						) : (
							data.map((row, i) => (
								<motion.tr
									key={rowKey(row)}
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									transition={{ delay: i * 0.02 }}
									className="border-b hover:bg-[var(--color-surface-hover)] transition-colors"
									style={{ borderColor: 'var(--color-border)' }}
								>
									{columns.map((col) => (
										<td
											key={col.key}
											className="px-4 py-3"
											style={{ color: 'var(--color-text-primary)' }}
										>
											{col.render
												? col.render(row)
												: (() => {
														const val = (row as Record<string, unknown>)[col.key];
														if (val == null) return '';
														if (
															typeof val === 'string' ||
															typeof val === 'number' ||
															typeof val === 'boolean'
														)
															return String(val);
														return JSON.stringify(val);
													})()}
										</td>
									))}
								</motion.tr>
							))
						)}
					</tbody>
				</table>
			</div>

			{meta && meta.totalPages > 1 && (
				<div
					className="flex items-center justify-between px-4 py-3 border-t"
					style={{ borderColor: 'var(--color-border)' }}
				>
					<p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
						Showing {(meta.page - 1) * meta.limit + 1}–
						{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
					</p>
					<div className="flex items-center gap-1">
						<button
							onClick={() => onPageChange?.(meta.page - 1)}
							disabled={!meta.hasPreviousPage}
							className="p-1.5 rounded-[var(--radius-md)] transition-colors disabled:opacity-30 hover:bg-[var(--color-surface-hover)]"
							style={{ color: 'var(--color-text-secondary)' }}
							aria-label="Previous page"
						>
							<ChevronLeft className="w-4 h-4" />
						</button>
						<span className="text-xs px-2" style={{ color: 'var(--color-text-secondary)' }}>
							{meta.page} / {meta.totalPages}
						</span>
						<button
							onClick={() => onPageChange?.(meta.page + 1)}
							disabled={!meta.hasNextPage}
							className="p-1.5 rounded-[var(--radius-md)] transition-colors disabled:opacity-30 hover:bg-[var(--color-surface-hover)]"
							style={{ color: 'var(--color-text-secondary)' }}
							aria-label="Next page"
						>
							<ChevronRight className="w-4 h-4" />
						</button>
					</div>
				</div>
			)}
		</div>
	);
}

export const DataTable = memo(DataTableInner) as typeof DataTableInner;
