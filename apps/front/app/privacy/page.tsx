'use client';

import Link from 'next/link';
import { Footer } from '../../components/marketing/footer';

export default function PrivacyPage() {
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
				<div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
					<h1 className="text-4xl font-bold text-[var(--color-text-primary)] mb-8">
						Privacy Policy
					</h1>

					<div className="prose prose-slate max-w-none text-[var(--color-text-secondary)] space-y-6">
						<p className="text-lg">Last updated: February 3, 2026</p>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								1. Information We Collect
							</h2>
							<p>
								We collect information you provide directly to us when you create an account, use
								our services, or communicate with us. This may include your name, email address, and
								any content you create or upload to the platform.
							</p>
							<p>
								We also automatically collect certain information about your device and how you
								interact with our services, including IP address, browser type, and usage data.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								2. How We Use Your Information
							</h2>
							<p>We use the information we collect to:</p>
							<ul className="list-disc pl-6 space-y-2 mt-2">
								<li>Provide, maintain, and improve our services</li>
								<li>Process transactions and send related information</li>
								<li>Send technical notices, updates, and support messages</li>
								<li>Respond to your comments and questions</li>
								<li>Monitor and analyze trends, usage, and activities</li>
							</ul>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								3. Data Sharing
							</h2>
							<p>
								We do not sell or rent your personal information to third parties. We may share
								information with service providers who help us operate our business, or when
								required by law.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								4. Data Security
							</h2>
							<p>
								We implement appropriate technical and organizational measures to protect your
								personal data against unauthorized access, alteration, disclosure, or destruction.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								5. Your Rights
							</h2>
							<p>
								You have the right to access, correct, or delete your personal information. You may
								also have the right to restrict or object to certain processing of your data.
								Contact us to exercise these rights.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								6. Contact Us
							</h2>
							<p>
								If you have any questions about this Privacy Policy, please contact us at{' '}
								<a
									href="mailto:privacy@retro.app"
									className="text-[var(--color-primary)] hover:underline"
								>
									privacy@retro.app
								</a>
								.
							</p>
						</section>
					</div>
				</div>
			</main>

			<Footer />
		</div>
	);
}
