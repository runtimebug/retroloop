'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/auth-context';
import { Button } from '../components/ui/button';
import { Hero } from '../components/marketing/hero';
import { Features } from '../components/marketing/features';
import { About } from '../components/marketing/about';
import { Footer } from '../components/marketing/footer';
import { LogoFull, LogoMark } from '../components/brand/logo';

import Menu from 'lucide-react/dist/esm/icons/menu';
import X from 'lucide-react/dist/esm/icons/x';
import LayoutDashboard from 'lucide-react/dist/esm/icons/layout-dashboard';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';

import { useState } from 'react';

function Navigation() {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const { isAuthenticated } = useAuth();

	return (
		<nav className="fixed top-0 left-0 right-0 z-50 bg-[var(--color-background)]/90 backdrop-blur-md border-b border-[var(--color-border)]">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex items-center justify-between h-16">
					{/* Logo - using LogoFull component */}
					<Link href="/" className="flex items-center">
						<LogoFull size="sm" />
					</Link>

					{/* Desktop Navigation */}
					<div className="hidden md:flex items-center gap-8">
						<Link
							href="#features"
							className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
						>
							Features
						</Link>
						<Link
							href="#about"
							className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
						>
							About
						</Link>
					</div>

					{/* Desktop CTA */}
					<div className="hidden md:flex items-center gap-4">
						{isAuthenticated ? (
							<Link href="/dashboard">
								<Button leftIcon={<LayoutDashboard className="w-4 h-4" />}>Dashboard</Button>
							</Link>
						) : (
							<>
								<Link href="/login">
									<Button variant="ghost">Sign In</Button>
								</Link>
								<Link href="/signup">
									<Button>Get Started</Button>
								</Link>
							</>
						)}
					</div>

					{/* Mobile Menu Button */}
					<button
						className="md:hidden p-2 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-hover)]"
						onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
						aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
					>
						{mobileMenuOpen ? (
							<X className="w-6 h-6 text-[var(--color-text-primary)]" />
						) : (
							<Menu className="w-6 h-6 text-[var(--color-text-primary)]" />
						)}
					</button>
				</div>

				{/* Mobile Menu */}
				{mobileMenuOpen && (
					<motion.div
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'auto' }}
						exit={{ opacity: 0, height: 0 }}
						className="md:hidden py-4 border-t border-[var(--color-border)]"
					>
						<div className="flex flex-col gap-4">
							<Link
								href="#features"
								className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors px-2 py-1"
								onClick={() => setMobileMenuOpen(false)}
							>
								Features
							</Link>
							<Link
								href="#about"
								className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors px-2 py-1"
								onClick={() => setMobileMenuOpen(false)}
							>
								About
							</Link>
							<hr className="border-[var(--color-border)]" />
							{isAuthenticated ? (
								<Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
									<Button fullWidth leftIcon={<LayoutDashboard className="w-4 h-4" />}>
										Dashboard
									</Button>
								</Link>
							) : (
								<>
									<Link href="/login" onClick={() => setMobileMenuOpen(false)}>
										<Button variant="secondary" fullWidth>
											Sign In
										</Button>
									</Link>
									<Link href="/signup" onClick={() => setMobileMenuOpen(false)}>
										<Button fullWidth>Get Started</Button>
									</Link>
								</>
							)}
						</div>
					</motion.div>
				)}
			</div>
		</nav>
	);
}

function CTASection() {
	const { isAuthenticated } = useAuth();

	return (
		<section className="py-24 lg:py-32 bg-[var(--color-background)] border-t border-[var(--color-border)]">
			<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				{/* Decorative illustration */}
				<motion.div
					initial={{ opacity: 0, scale: 0.9 }}
					whileInView={{ opacity: 1, scale: 1 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
					className="mb-8 flex justify-center"
				>
					<LogoMark size="lg" />
				</motion.div>

				<motion.h2
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5, delay: 0.1 }}
					className="text-3xl sm:text-4xl font-semibold text-[var(--color-text-primary)] mb-6 heading"
				>
					Ready to improve your team?
				</motion.h2>

				<motion.p
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5, delay: 0.2 }}
					className="text-lg text-[var(--color-text-secondary)] mb-10 max-w-2xl mx-auto"
				>
					Join thousands of teams who use RetroLoop to run better retrospectives and continuously
					improve their processes.
				</motion.p>

				<motion.div
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5, delay: 0.3 }}
					className="flex flex-col sm:flex-row gap-4 justify-center"
				>
					{isAuthenticated ? (
						<Link href="/dashboard">
							<Button
								size="lg"
								className="bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
								leftIcon={<LayoutDashboard className="w-5 h-5" />}
							>
								Go to Dashboard
							</Button>
						</Link>
					) : (
						<>
							<Link href="/signup">
								<Button
									size="lg"
									className="bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
									rightIcon={<ArrowRight className="w-5 h-5" />}
								>
									Get Started for Free
								</Button>
							</Link>
							<Link href="/login">
								<Button
									variant="outline"
									size="lg"
									className="border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]"
								>
									Sign In
								</Button>
							</Link>
						</>
					)}
				</motion.div>
			</div>
		</section>
	);
}

export default function LandingPage() {
	return (
		<div className="min-h-screen bg-[var(--color-background)]">
			<Navigation />
			<main className="pt-16">
				<Hero />
				<div id="features">
					<Features />
				</div>

				<About />

				<CTASection />
			</main>
			<Footer />
		</div>
	);
}
