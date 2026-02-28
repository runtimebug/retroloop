'use client';

import { useState, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '../ui/input';

import Search from 'lucide-react/dist/esm/icons/search';
import X from 'lucide-react/dist/esm/icons/x';
import Filter from 'lucide-react/dist/esm/icons/filter';
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down';
import User from 'lucide-react/dist/esm/icons/user';
import ThumbsUp from 'lucide-react/dist/esm/icons/thumbs-up';
import LayoutGrid from 'lucide-react/dist/esm/icons/layout-grid';

export interface FilterState {
	searchQuery: string;
	selectedAuthor: string | null;
	selectedColumn: string | null;
	minVotes: number | null;
}

interface Author {
	id: string;
	name: string;
}

interface Column {
	id: string;
	title: string;
}

interface CardSearchFilterProps {
	authors: Author[];
	columns: Column[];
	onFilterChange: (filters: FilterState) => void;
	totalCards: number;
	filteredCards: number;
}

const VOTE_THRESHOLD_OPTIONS = [
	{ value: null, label: 'Any votes' },
	{ value: 1, label: '1+ votes' },
	{ value: 3, label: '3+ votes' },
	{ value: 5, label: '5+ votes' },
	{ value: 10, label: '10+ votes' },
];

export const CardSearchFilter = memo(function CardSearchFilter({
	authors,
	columns,
	onFilterChange,
	totalCards,
	filteredCards,
}: CardSearchFilterProps) {
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);
	const [selectedColumn, setSelectedColumn] = useState<string | null>(null);
	const [minVotes, setMinVotes] = useState<number | null>(null);
	const [showFilters, setShowFilters] = useState(false);

	const updateFilters = useCallback(
		(newState: Partial<FilterState>) => {
			const state: FilterState = {
				searchQuery,
				selectedAuthor,
				selectedColumn,
				minVotes,
				...newState,
			};
			onFilterChange(state);
		},
		[searchQuery, selectedAuthor, selectedColumn, minVotes, onFilterChange],
	);

	const handleSearchChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const value = e.target.value;
			setSearchQuery(value);
			updateFilters({ searchQuery: value });
		},
		[updateFilters],
	);

	const handleAuthorChange = useCallback(
		(authorId: string | null) => {
			setSelectedAuthor(authorId);
			updateFilters({ selectedAuthor: authorId });
		},
		[updateFilters],
	);

	const handleColumnChange = useCallback(
		(columnId: string | null) => {
			setSelectedColumn(columnId);
			updateFilters({ selectedColumn: columnId });
		},
		[updateFilters],
	);

	const handleMinVotesChange = useCallback(
		(votes: number | null) => {
			setMinVotes(votes);
			updateFilters({ minVotes: votes });
		},
		[updateFilters],
	);

	const clearAllFilters = useCallback(() => {
		setSearchQuery('');
		setSelectedAuthor(null);
		setSelectedColumn(null);
		setMinVotes(null);
		onFilterChange({
			searchQuery: '',
			selectedAuthor: null,
			selectedColumn: null,
			minVotes: null,
		});
	}, [onFilterChange]);

	const hasActiveFilters = searchQuery || selectedAuthor || selectedColumn || minVotes !== null;

	const activeFiltersCount = [
		searchQuery,
		selectedAuthor,
		selectedColumn,
		minVotes !== null,
	].filter(Boolean).length;

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-2">
				{/* Search Input */}
				<div className="flex-1 relative">
					<Input
						placeholder="Search cards..."
						value={searchQuery}
						onChange={handleSearchChange}
						leftIcon={<Search className="w-4 h-4" />}
						rightIcon={
							searchQuery ? (
								<button
									onClick={() =>
										handleSearchChange({
											target: { value: '' },
										} as React.ChangeEvent<HTMLInputElement>)
									}
									className="hover:text-[var(--color-text-primary)] transition-colors"
								>
									<X className="w-4 h-4" />
								</button>
							) : null
						}
						className="h-9"
					/>
				</div>

				{/* Filter Toggle Button */}
				<button
					onClick={() => setShowFilters(!showFilters)}
					className={`flex items-center gap-1.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium transition-all ${
						showFilters || hasActiveFilters
							? 'bg-[var(--color-primary)] text-white'
							: 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)]'
					}`}
				>
					<Filter className="w-4 h-4" />
					<span className="hidden sm:inline">Filters</span>
					{activeFiltersCount > 0 && (
						<span className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded-full">
							{activeFiltersCount}
						</span>
					)}
					<ChevronDown
						className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`}
					/>
				</button>

				{/* Results Count */}
				{hasActiveFilters && (
					<span className="text-sm text-[var(--color-text-muted)] hidden md:block">
						{filteredCards} of {totalCards}
					</span>
				)}
			</div>

			{/* Expandable Filter Options */}
			<AnimatePresence>
				{showFilters && (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="overflow-hidden"
					>
						<div className="flex flex-wrap gap-3 pt-2 pb-1">
							{/* Column Filter */}
							<div className="relative group">
								<div className="flex items-center gap-2">
									<LayoutGrid className="w-4 h-4 text-[var(--color-text-muted)]" />
									<select
										value={selectedColumn || ''}
										onChange={(e) => handleColumnChange(e.target.value || null)}
										className="h-9 px-3 pr-8 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)] appearance-none cursor-pointer"
									>
										<option value="">All columns</option>
										{columns.map((column) => (
											<option key={column.id} value={column.id}>
												{column.title}
											</option>
										))}
									</select>
									<ChevronDown className="w-4 h-4 text-[var(--color-text-muted)] pointer-events-none absolute right-3" />
								</div>
							</div>

							{/* Author Filter */}
							{authors.length > 0 && (
								<div className="relative group">
									<div className="flex items-center gap-2">
										<User className="w-4 h-4 text-[var(--color-text-muted)]" />
										<select
											value={selectedAuthor || ''}
											onChange={(e) => handleAuthorChange(e.target.value || null)}
											className="h-9 px-3 pr-8 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)] appearance-none cursor-pointer"
										>
											<option value="">All authors</option>
											{authors.map((author) => (
												<option key={author.id} value={author.id}>
													{author.name}
												</option>
											))}
										</select>
										<ChevronDown className="w-4 h-4 text-[var(--color-text-muted)] pointer-events-none absolute right-3" />
									</div>
								</div>
							)}

							{/* Vote Threshold Filter */}
							<div className="relative group">
								<div className="flex items-center gap-2">
									<ThumbsUp className="w-4 h-4 text-[var(--color-text-muted)]" />
									<select
										value={minVotes ?? ''}
										onChange={(e) =>
											handleMinVotesChange(e.target.value ? parseInt(e.target.value, 10) : null)
										}
										className="h-9 px-3 pr-8 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)] appearance-none cursor-pointer"
									>
										{VOTE_THRESHOLD_OPTIONS.map((option) => (
											<option key={option.label} value={option.value ?? ''}>
												{option.label}
											</option>
										))}
									</select>
									<ChevronDown className="w-4 h-4 text-[var(--color-text-muted)] pointer-events-none absolute right-3" />
								</div>
							</div>

							{/* Clear All Button */}
							{hasActiveFilters && (
								<button
									onClick={clearAllFilters}
									className="h-9 px-3 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] transition-colors flex items-center gap-1.5"
								>
									<X className="w-4 h-4" />
									Clear all
								</button>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
});
