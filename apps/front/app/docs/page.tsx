'use client';

import Link from 'next/link';
import { Footer } from '../../components/marketing/footer';
import BookOpen from 'lucide-react/dist/esm/icons/book-open';
import Plus from 'lucide-react/dist/esm/icons/plus';
import Users from 'lucide-react/dist/esm/icons/users';
import Columns from 'lucide-react/dist/esm/icons/columns';
import Play from 'lucide-react/dist/esm/icons/play';
import CheckSquare from 'lucide-react/dist/esm/icons/check-square';

export default function DocsPage() {
	const sections = [
		{
			icon: <Plus className="w-6 h-6" />,
			title: 'Getting Started',
			description:
				'Create your account and set up your first retro board in minutes. No complicated setup required.',
			steps: [
				'Sign up for a free account',
				'Create a new workspace for your team',
				'Set up your first retro board',
				'Invite team members to join',
			],
		},
		{
			icon: <Columns className="w-6 h-6" />,
			title: 'Creating Boards',
			description:
				'Learn how to create and customize retrospective boards with different templates and column configurations.',
			steps: [
				'Choose a template (Went Well / To Improve / Action Items)',
				'Customize column names and colors',
				'Set board timers and privacy settings',
				'Share the board link with your team',
			],
		},
		{
			icon: <Users className="w-6 h-6" />,
			title: 'Collaboration',
			description:
				'Discover how to work together with your team in real-time during retrospectives.',
			steps: [
				'Add cards simultaneously with your team',
				'Vote on important items anonymously',
				'Group related cards together',
				'Comment and discuss cards in real-time',
			],
		},
		{
			icon: <Play className="w-6 h-6" />,
			title: 'Running a Retro',
			description: 'A step-by-step guide to facilitating effective retrospective sessions.',
			steps: [
				'Set a timer for the reflection (5-10 minutes)',
				'Team members add cards to each column',
				'Vote on the most important topics',
				'Discuss top-voted items and create action items',
			],
		},
		{
			icon: <CheckSquare className="w-6 h-6" />,
			title: 'Action Items',
			description: 'Track and manage action items that come out of your retrospectives.',
			steps: [
				'Convert discussion items to action items',
				'Assign owners and due dates',
				'Track progress in the dashboard',
				'Follow up in your next retro',
			],
		},
	];

	return (
		<div className="min-h-screen bg-[var(--color-background)]">
			<header className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
					<Link
						href="/"
						className="text-[var(--color-primary)] hover:text-[var(--color-primary)]/80 transition-colors font-medium"
					>
						← Back to Home
					</Link>
				</div>
			</header>

			<main className="py-16">
				<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-16">
						<div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] mb-6">
							<BookOpen className="w-8 h-8" />
						</div>
						<h1 className="text-4xl font-bold text-[var(--color-text-primary)] mb-4">
							Documentation
						</h1>
						<p className="text-xl text-[var(--color-text-secondary)] max-w-2xl mx-auto">
							Everything you need to know about using RetroLoop to run better retrospectives with
							your team.
						</p>
					</div>

					<div className="space-y-12">
						{sections.map((section) => (
							<div
								key={section.title}
								className="bg-[var(--color-surface)] rounded-2xl p-8 border border-[var(--color-border)]"
							>
								<div className="flex items-start gap-4 mb-6">
									<div className="flex-shrink-0 w-12 h-12 rounded-xl bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)]">
										{section.icon}
									</div>
									<div>
										<h2 className="text-2xl font-semibold text-[var(--color-text-primary)]">
											{section.title}
										</h2>
										<p className="text-[var(--color-text-secondary)] mt-1">{section.description}</p>
									</div>
								</div>

								<ol className="space-y-3 ml-16">
									{section.steps.map((step, index) => (
										<li
											key={index}
											className="flex items-start gap-3 text-[var(--color-text-secondary)]"
										>
											<span className="flex-shrink-0 w-6 h-6 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-sm font-medium flex items-center justify-center">
												{index + 1}
											</span>
											<span>{step}</span>
										</li>
									))}
								</ol>
							</div>
						))}
					</div>

					<div className="mt-16 text-center">
						<p className="text-[var(--color-text-secondary)]">
							Need more help? Contact us at{' '}
							<a
								href="mailto:support@retro.app"
								className="text-[var(--color-primary)] hover:underline"
							>
								support@retro.app
							</a>
						</p>
					</div>
				</div>
			</main>

			<Footer />
		</div>
	);
}
