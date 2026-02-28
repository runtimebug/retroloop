'use client';

import Link from 'next/link';
import { Footer } from '../../components/marketing/footer';

export default function TermsPage() {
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
						Terms of Service
					</h1>

					<div className="prose prose-slate max-w-none text-[var(--color-text-secondary)] space-y-6">
						<p className="text-lg">Last updated: February 3, 2026</p>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								1. Acceptance of Terms
							</h2>
							<p>
								By accessing or using RetroLoop, you agree to be bound by these Terms of Service. If
								you do not agree to all the terms and conditions, you may not access the service.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								2. Description of Service
							</h2>
							<p>
								RetroLoop provides an online platform for agile teams to conduct retrospectives,
								collaborate, and track action items. We reserve the right to modify, suspend, or
								discontinue the service at any time.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								3. User Accounts
							</h2>
							<p>
								You are responsible for safeguarding your account and password. You agree to notify
								us immediately of any unauthorized use of your account. We are not liable for any
								loss or damage arising from your failure to comply with this security obligation.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								4. Acceptable Use
							</h2>
							<p>You agree not to use the service to:</p>
							<ul className="list-disc pl-6 space-y-2 mt-2">
								<li>Upload or transmit viruses, malware, or other harmful code</li>
								<li>Interfere with or disrupt the integrity of the service</li>
								<li>Collect or harvest user data without consent</li>
								<li>Engage in any illegal or fraudulent activities</li>
							</ul>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								5. Content Ownership
							</h2>
							<p>
								You retain ownership of any content you create or upload to the service. By
								uploading content, you grant us a license to use, store, and display that content
								solely for the purpose of providing the service to you.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								6. Limitation of Liability
							</h2>
							<p>
								To the maximum extent permitted by law, RetroLoop and its affiliates shall not be
								liable for any indirect, incidental, special, consequential, or punitive damages
								arising out of or relating to your use of the service.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								7. Changes to Terms
							</h2>
							<p>
								We may modify these terms at any time. We will notify you of significant changes by
								posting a notice on our website. Your continued use of the service after changes
								constitutes acceptance of the new terms.
							</p>
						</section>

						<section>
							<h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mt-8 mb-4">
								8. Contact Information
							</h2>
							<p>
								For any questions about these Terms, please contact us at{' '}
								<a
									href="mailto:legal@retro.app"
									className="text-[var(--color-primary)] hover:underline"
								>
									legal@retro.app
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
