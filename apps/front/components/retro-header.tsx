'use client';

import { useState, useCallback, memo, useMemo, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { ParticipantInfo, ActionItem } from '@retro/shared-types';
import { apiClient } from '../lib/api-client';
import { prefetchWorkspacePage } from '../hooks/api/prefetch';

import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import Share2 from 'lucide-react/dist/esm/icons/share-2';
import Clock from 'lucide-react/dist/esm/icons/clock';
import Play from 'lucide-react/dist/esm/icons/play';
import Pause from 'lucide-react/dist/esm/icons/pause';
import Check from 'lucide-react/dist/esm/icons/check';
import Square from 'lucide-react/dist/esm/icons/square';
import Settings from 'lucide-react/dist/esm/icons/settings';
import X from 'lucide-react/dist/esm/icons/x';
import Copy from 'lucide-react/dist/esm/icons/copy';
import Globe from 'lucide-react/dist/esm/icons/globe';
import LogIn from 'lucide-react/dist/esm/icons/log-in';
import Users from 'lucide-react/dist/esm/icons/users';
import Download from 'lucide-react/dist/esm/icons/download';
import ListTodo from 'lucide-react/dist/esm/icons/list-todo';

interface RetroHeaderProps {
	title: string;
	workspaceId: string;
	participants: ParticipantInfo[];
	isFacilitator: boolean;
	canControlTimer?: boolean;
	onStartTimer: (duration: number) => void;
	onPauseTimer: () => void;
	onResumeTimer: () => void;
	onStopTimer: () => void;
	onSettingsClick?: () => void;
	isTimerRunning?: boolean;
	isTimerPaused?: boolean;
	timerSeconds?: number;
	timerPausedSeconds?: number;
	userName?: string;
	onLogout?: () => void;
	isPublic?: boolean;
	retroId?: string;
	isCompleted?: boolean;
	isDemo?: boolean;
	actionItems?: ActionItem[];
	onActionItemsClick?: () => void;
	actionItemsOpen?: boolean;
}

export const RetroHeader = memo(function RetroHeader({
	title,
	workspaceId,
	participants,
	isFacilitator,
	canControlTimer,
	onStartTimer,
	onPauseTimer,
	onResumeTimer,
	onStopTimer,
	onSettingsClick,
	isTimerRunning = false,
	isTimerPaused = false,
	timerSeconds = 0,
	timerPausedSeconds = 0,
	userName = '',
	onLogout,
	isPublic = false,
	retroId,
	isDemo = false,
	actionItems = [],
	onActionItemsClick,
	actionItemsOpen = false,
}: RetroHeaderProps) {
	// Timer control permission - facilitator or if participant timers are allowed
	const hasTimerControl = canControlTimer ?? isFacilitator;
	const [timerMinutes, setTimerMinutes] = useState(5);
	const [showShareModal, setShowShareModal] = useState(false);
	const [showParticipantsDropdown, setShowParticipantsDropdown] = useState(false);
	const [copied, setCopied] = useState(false);
	const [isExporting, setIsExporting] = useState(false);

	// Deduplicate participants by userId (AGENTS.md 7.11)
	const uniqueParticipants = useMemo(() => {
		const seen = new Set<string>();
		return participants.filter((p) => {
			if (seen.has(p.userId)) return false;
			seen.add(p.userId);
			return true;
		});
	}, [participants]);

	const formatTime = useCallback((seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	}, []);

	const handleStartTimer = useCallback(() => {
		if (timerMinutes >= 1 && timerMinutes <= 60) {
			onStartTimer(timerMinutes * 60);
		}
	}, [timerMinutes, onStartTimer]);

	const handlePauseTimer = useCallback(() => {
		onPauseTimer();
	}, [onPauseTimer]);

	const handleResumeTimer = useCallback(() => {
		onResumeTimer();
	}, [onResumeTimer]);

	const handleStopTimer = useCallback(() => {
		onStopTimer();
	}, [onStopTimer]);

	const copyShareLink = useCallback(() => {
		const url = window.location.href;
		void navigator.clipboard.writeText(url);
		setCopied(true);
		toast.success('Link copied to clipboard');
		setTimeout(() => setCopied(false), 2000);
	}, []);

	const handleExport = useCallback(async () => {
		if (!retroId) return;

		setIsExporting(true);
		try {
			const blob = await apiClient.exportMarkdown(retroId);
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `retro_export_${new Date().toISOString().split('T')[0]}.md`;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			window.URL.revokeObjectURL(url);
			toast.success('Markdown exported successfully');
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to export';
			toast.error(message);
		} finally {
			setIsExporting(false);
		}
	}, [retroId]);

	const isAuthenticated = !!userName;

	return (
		<>
			{/* Single Unified Header Bar - Uses CSS Variables for Harmonized Theme */}
			<header className="sticky top-0 z-50 border-b shadow-sm bg-[var(--color-header-bg)] border-[var(--color-header-border)]">
				<div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
						{/* Left: Logo, Back, Title */}
						<div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
							{/* Logo */}
							<Link
								href={isAuthenticated ? '/dashboard' : '/'}
								className="text-xl font-bold text-[var(--color-header-text)] hover:opacity-80 transition-opacity heading"
							>
								RetroLoop
							</Link>

							{/* Divider */}
							{!isDemo && <div className="w-px h-8 bg-[var(--color-border)] hidden sm:block" />}

							{/* Back Button */}
							{!isDemo && (
								<Link
									href={`/workspace/${workspaceId}`}
									className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] transition-all bg-[var(--color-surface-hover)] hover:bg-[var(--color-border)] text-[var(--color-header-text)]"
									aria-label="Back to workspace"
									onMouseEnter={() => {
										// Prefetch workspace data on hover for instant navigation
										prefetchWorkspacePage(workspaceId).catch(() => {
											// Silently fail - prefetch is a performance optimization
										});
									}}
								>
									<ArrowLeft className="w-5 h-5" />
								</Link>
							)}

							{/* Title */}
							<div className="min-w-0">
								<div className="flex items-center gap-2">
									<h1 className="text-lg font-semibold text-[var(--color-header-text)] truncate">
										{title}
									</h1>
									{isPublic && (
										<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--color-success-light)] text-[var(--color-success)] border border-[var(--color-success)]/30">
											<Globe className="w-3 h-3" />
											<span className="hidden sm:inline">Public</span>
										</span>
									)}
								</div>
								<p className="text-xs text-[var(--color-header-text-secondary)] hidden sm:block">
									Add your thoughts
								</p>
							</div>
						</div>

						{/* Center: Timer - Always Visible */}
						<div className="flex items-center">
							<AnimatePresence mode="wait">
								{isTimerRunning ? (
									<motion.div
										key="running"
										initial={{ opacity: 0, scale: 0.95 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.95 }}
										className="flex items-center gap-0.5 rounded-full pl-2 sm:pl-4 pr-0.5 sm:pr-1 py-0.5 sm:py-1"
										style={{
											background:
												timerSeconds <= 30
													? 'linear-gradient(135deg, var(--color-danger) 0%, var(--color-danger-hover) 100%)'
													: timerSeconds <= 60
														? 'linear-gradient(135deg, var(--color-warning) 0%, var(--color-warning-hover) 100%)'
														: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-hover) 100%)',
											boxShadow:
												timerSeconds <= 30
													? '0 2px 12px rgba(239, 68, 68, 0.35)'
													: timerSeconds <= 60
														? '0 2px 12px rgba(245, 158, 11, 0.25)'
														: '0 2px 12px rgba(99, 102, 241, 0.25)',
										}}
									>
										<span className="relative flex h-2 w-2 mr-1 sm:mr-2">
											<span
												className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping"
												style={{ animationDuration: timerSeconds <= 30 ? '1s' : '2s' }}
											/>
											<span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
										</span>
										<span
											className={`font-mono font-bold text-xs sm:text-sm text-white tabular-nums tracking-wide ${
												timerSeconds <= 30 ? 'animate-pulse' : ''
											}`}
										>
											{formatTime(timerSeconds)}
										</span>
										{hasTimerControl && (
											<div className="flex items-center gap-0.5 ml-1 sm:ml-2">
												<motion.button
													whileHover={{ scale: 1.1 }}
													whileTap={{ scale: 0.9 }}
													onClick={handlePauseTimer}
													className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
													title="Pause"
												>
													<Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
												</motion.button>
												<motion.button
													whileHover={{ scale: 1.1 }}
													whileTap={{ scale: 0.9 }}
													onClick={handleStopTimer}
													className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
													title="Stop"
												>
													<Square className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white fill-current" />
												</motion.button>
											</div>
										)}
									</motion.div>
								) : isTimerPaused ? (
									<motion.div
										key="paused"
										initial={{ opacity: 0, scale: 0.95 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.95 }}
										className="flex items-center gap-0.5 rounded-full pl-2 sm:pl-4 pr-0.5 sm:pr-1 py-0.5 sm:py-1 border-2 border-dashed"
										style={{
											borderColor: 'var(--color-warning)',
											background: 'var(--color-surface-hover)',
										}}
									>
										<span
											className="font-mono font-bold text-xs sm:text-sm tabular-nums tracking-wide"
											style={{ color: 'var(--color-warning)' }}
										>
											{formatTime(timerPausedSeconds)}
										</span>
										<span
											className="text-[10px] font-semibold uppercase tracking-wider ml-1 hidden sm:inline"
											style={{ color: 'var(--color-warning)' }}
										>
											paused
										</span>
										{hasTimerControl && (
											<div className="flex items-center gap-0.5 ml-1 sm:ml-2">
												<motion.button
													whileHover={{ scale: 1.1 }}
													whileTap={{ scale: 0.9 }}
													onClick={handleResumeTimer}
													className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full transition-colors text-white"
													style={{ background: 'var(--color-success)' }}
													title="Resume"
												>
													<Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
												</motion.button>
												<motion.button
													whileHover={{ scale: 1.1 }}
													whileTap={{ scale: 0.9 }}
													onClick={handleStopTimer}
													className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full transition-colors"
													style={{ color: 'var(--color-text-muted)' }}
													title="Stop"
												>
													<Square className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current" />
												</motion.button>
											</div>
										)}
									</motion.div>
								) : hasTimerControl ? (
									<motion.div
										key="idle"
										initial={{ opacity: 0, scale: 0.95 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.95 }}
										className="hidden sm:flex items-center gap-1 sm:gap-1.5 rounded-full px-1 sm:px-1.5 py-0.5 sm:py-1 bg-[var(--color-surface-hover)] border border-[var(--color-border)]"
									>
										<Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-1 sm:ml-1.5 text-[var(--color-text-muted)]" />
										<input
											type="number"
											min={1}
											max={60}
											value={timerMinutes}
											onChange={(e) => {
												const v = parseInt(e.target.value);
												if (!isNaN(v)) setTimerMinutes(Math.min(60, Math.max(1, v)));
											}}
											onKeyDown={(e) => {
												if (e.key === 'Enter') handleStartTimer();
											}}
											className="w-8 sm:w-12 text-center text-xs font-semibold bg-transparent border-none focus:outline-none text-[var(--color-header-text)]"
										/>
										<span className="text-[10px] text-[var(--color-text-muted)] -ml-1 hidden sm:inline">
											min
										</span>
										<motion.button
											whileHover={{ scale: 1.1 }}
											whileTap={{ scale: 0.9 }}
											onClick={handleStartTimer}
											className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full text-white transition-colors"
											style={{ background: 'var(--color-primary)' }}
											title="Start timer"
										>
											<Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
										</motion.button>
									</motion.div>
								) : null}
							</AnimatePresence>
						</div>

						{/* Right: User Name, Avatar, Settings, Share, Logout */}
						<div className="flex items-center gap-1.5 sm:gap-3 justify-end flex-shrink-0">
							{/* User Name */}
							{userName && (
								<span className="text-sm text-[var(--color-header-text-secondary)] hidden md:block">
									{userName}
								</span>
							)}

							{/* Avatars with Participants Dropdown */}
							<div className="relative">
								<button
									onClick={() => setShowParticipantsDropdown(!showParticipantsDropdown)}
									className="flex items-center -space-x-2 hover:opacity-80 transition-opacity"
									title="Click to view all participants"
								>
									{uniqueParticipants.slice(0, 3).map((participant, idx) => (
										<motion.div
											key={participant.userId}
											initial={{ scale: 0, opacity: 0 }}
											animate={{ scale: 1, opacity: 1 }}
											transition={{ delay: idx * 0.05 }}
											className="relative"
											style={{ zIndex: 10 - idx }}
										>
											{participant.avatarUrl ? (
												<img
													src={participant.avatarUrl}
													alt={participant.name}
													className="w-9 h-9 rounded-full border-2 object-cover border-[var(--color-header-bg)]"
													onError={(e: SyntheticEvent<HTMLImageElement>) => {
														e.currentTarget.style.display = 'none';
														const fallback = e.currentTarget.nextElementSibling as HTMLElement;
														if (fallback) fallback.style.display = 'flex';
													}}
												/>
											) : null}
											<div
												className="w-9 h-9 rounded-full border-2 flex items-center justify-center text-white text-sm font-bold border-[var(--color-header-bg)]"
												style={{
													background:
														'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
													display: participant.avatarUrl ? 'none' : 'flex',
												}}
											>
												{participant.name.charAt(0).toUpperCase()}
											</div>
											{participant.isOnline && (
												<div
													className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[var(--color-header-bg)]"
													style={{
														backgroundColor: 'var(--color-success)',
													}}
												/>
											)}
										</motion.div>
									))}
									{uniqueParticipants.length > 3 && (
										<div className="w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-semibold border-[var(--color-header-bg)] bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]">
											+{uniqueParticipants.length - 3}
										</div>
									)}
								</button>

								{/* Participants Dropdown */}
								<AnimatePresence>
									{showParticipantsDropdown && (
										<>
											{/* Backdrop */}
											<motion.div
												initial={{ opacity: 0 }}
												animate={{ opacity: 1 }}
												exit={{ opacity: 0 }}
												className="fixed inset-0 z-40"
												onClick={() => setShowParticipantsDropdown(false)}
											/>
											{/* Dropdown */}
											<motion.div
												initial={{ opacity: 0, scale: 0.95, y: -10 }}
												animate={{ opacity: 1, scale: 1, y: 0 }}
												exit={{ opacity: 0, scale: 0.95, y: -10 }}
												transition={{ duration: 0.15 }}
												className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-[var(--radius-lg)] shadow-xl z-50 py-2 bg-[var(--color-surface)] border border-[var(--color-border)]"
											>
												<div className="px-4 py-2 border-b border-[var(--color-border)]">
													<div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
														<Users className="w-4 h-4" />
														<span className="text-sm font-medium">
															Participants ({uniqueParticipants.length})
														</span>
													</div>
												</div>
												<div className="max-h-64 overflow-y-auto py-1">
													{uniqueParticipants.length === 0 ? (
														<div className="px-4 py-3 text-sm text-[var(--color-text-muted)] text-center">
															No participants yet
														</div>
													) : (
														uniqueParticipants.map((participant) => (
															<div
																key={participant.userId}
																className="px-4 py-2 flex items-center gap-3 hover:bg-[var(--color-surface-hover)] transition-colors"
															>
																{participant.avatarUrl ? (
																	<img
																		src={participant.avatarUrl}
																		alt={participant.name}
																		className="w-8 h-8 rounded-full object-cover"
																		onError={(e: SyntheticEvent<HTMLImageElement>) => {
																			e.currentTarget.style.display = 'none';
																			const fallback = e.currentTarget
																				.nextElementSibling as HTMLElement;
																			if (fallback) fallback.style.display = 'flex';
																		}}
																	/>
																) : null}
																<div
																	className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
																	style={{
																		background:
																			'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
																		display: participant.avatarUrl ? 'none' : 'flex',
																	}}
																>
																	{participant.name.charAt(0).toUpperCase()}
																</div>
																<div className="flex-1 min-w-0">
																	<div className="text-sm font-medium text-[var(--color-text-primary)] truncate">
																		{participant.name}
																	</div>
																	<div className="text-xs text-[var(--color-text-muted)] capitalize">
																		{participant.role}
																	</div>
																</div>
																{participant.isOnline && (
																	<div className="w-2 h-2 rounded-full bg-[var(--color-success)]" />
																)}
															</div>
														))
													)}
												</div>
											</motion.div>
										</>
									)}
								</AnimatePresence>
							</div>

							{/* Divider */}
							<div className="w-px h-8 bg-[var(--color-border)] hidden sm:block" />

							{/* Action Items Button */}
							{onActionItemsClick && (
								<motion.button
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									onClick={onActionItemsClick}
									className={`flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] transition-all relative ${
										actionItemsOpen
											? 'bg-[var(--color-primary)] text-white'
											: 'bg-[var(--color-surface-hover)] hover:bg-[var(--color-border)] text-[var(--color-header-text)]'
									}`}
									aria-label="Action Items"
									title="Action Items"
								>
									<ListTodo className="w-5 h-5" />
									{actionItems.length > 0 && (
										<span className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--color-danger)] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
											{actionItems.length > 9 ? '9+' : actionItems.length}
										</span>
									)}
								</motion.button>
							)}

							{/* Settings */}
							{isFacilitator && onSettingsClick && (
								<motion.button
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									onClick={onSettingsClick}
									className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] transition-all hidden sm:flex bg-[var(--color-surface-hover)] hover:bg-[var(--color-border)] text-[var(--color-header-text)]"
									aria-label="Settings"
								>
									<Settings className="w-5 h-5" />
								</motion.button>
							)}

							{/* Export */}
							{retroId && (
								<motion.button
									whileHover={{ scale: 1.02 }}
									whileTap={{ scale: 0.98 }}
									onClick={() => void handleExport()}
									disabled={isExporting}
									className="hidden sm:flex items-center justify-center sm:w-auto sm:h-auto sm:gap-2 sm:px-4 sm:py-2.5 rounded-[var(--radius-md)] text-sm font-semibold transition-all sm:bg-[var(--color-surface)] sm:hover:bg-[var(--color-surface-hover)] text-[var(--color-text-primary)] sm:border sm:border-[var(--color-border)] disabled:opacity-50 disabled:cursor-not-allowed"
									title="Export to Markdown"
									aria-label="Export to Markdown"
								>
									<Download className="w-4 h-4" />
									<span className="hidden sm:inline">
										{isExporting ? 'Exporting...' : 'Export'}
									</span>
								</motion.button>
							)}

							{/* Share */}
							<motion.button
								whileHover={{ scale: 1.02 }}
								whileTap={{ scale: 0.98 }}
								onClick={() => setShowShareModal(true)}
								className="flex items-center justify-center w-10 h-10 sm:w-auto sm:h-auto sm:gap-2 sm:px-5 sm:py-2.5 rounded-[var(--radius-md)] text-sm font-semibold text-white transition-all bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]"
								aria-label="Share"
							>
								<Share2 className="w-4 h-4" />
								<span className="hidden sm:inline">Share</span>
							</motion.button>

							{/* Logout / Login */}
							{onLogout ? (
								<motion.button
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									onClick={onLogout}
									className="text-sm font-medium text-[var(--color-header-text-secondary)] hover:text-[var(--color-header-text)] transition-colors hidden md:block"
								>
									Sign out
								</motion.button>
							) : (
								<Link
									href="/login"
									className="flex items-center justify-center w-10 h-10 sm:w-auto sm:h-auto sm:gap-2 sm:px-4 sm:py-2 rounded-[var(--radius-md)] text-sm font-semibold text-[var(--color-header-text)] transition-all hover:bg-[var(--color-surface-hover)]"
									aria-label="Sign In"
								>
									<LogIn className="w-4 h-4" />
									<span className="hidden sm:inline">Sign In</span>
								</Link>
							)}
						</div>
					</div>
				</div>

				{/* Share Modal */}
				<AnimatePresence>
					{showShareModal && (
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
							onClick={() => setShowShareModal(false)}
						>
							<motion.div
								initial={{ opacity: 0, scale: 0.95, y: 20 }}
								animate={{ opacity: 1, scale: 1, y: 0 }}
								exit={{ opacity: 0, scale: 0.95, y: 20 }}
								onClick={(e) => e.stopPropagation()}
								className="rounded-[var(--radius-lg)] p-4 sm:p-6 max-w-md w-full bg-[var(--color-surface)] border border-[var(--color-border)]"
							>
								<div className="flex justify-between items-center mb-3 sm:mb-4">
									<h3 className="text-base sm:text-lg font-semibold text-[var(--color-text-primary)]">
										Share Retrospective
									</h3>
									<button
										onClick={() => setShowShareModal(false)}
										className="p-2 rounded-lg transition-colors hover:bg-[var(--color-surface-hover)]"
									>
										<X className="w-5 h-5 text-[var(--color-text-muted)]" />
									</button>
								</div>
								<p className="text-sm mb-3 sm:mb-4 text-[var(--color-text-secondary)]">
									{isPublic
										? 'Anyone with the link can view and participate in this retrospective'
										: 'Share this link with your team to invite them to join'}
								</p>
								<div className="flex flex-col sm:flex-row gap-2">
									<input
										type="text"
										value={typeof window !== 'undefined' ? window.location.href : ''}
										readOnly
										className="flex-1 min-w-0 px-3 sm:px-4 py-3 rounded-[var(--radius-md)] text-sm font-mono truncate focus:outline-none focus:ring-2 bg-[var(--color-background)] text-[var(--color-text-primary)] border border-[var(--color-border)]"
										onClick={(e) => e.currentTarget.select()}
									/>
									<button
										onClick={copyShareLink}
										className="px-4 sm:px-5 py-3 rounded-[var(--radius-md)] text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 flex-shrink-0"
										style={{
											backgroundColor: copied ? 'var(--color-success)' : 'var(--color-primary)',
										}}
									>
										{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
										{copied ? 'Copied!' : 'Copy'}
									</button>
								</div>
								{isPublic && (
									<div className="mt-4 p-3 rounded-[var(--radius-md)] bg-[var(--color-success-light)] border border-[var(--color-success)]/20">
										<div className="flex items-center gap-2 text-[var(--color-success)] text-sm">
											<Globe className="w-4 h-4" />
											<span>This retrospective is publicly accessible</span>
										</div>
									</div>
								)}
							</motion.div>
						</motion.div>
					)}
				</AnimatePresence>
			</header>
		</>
	);
});
