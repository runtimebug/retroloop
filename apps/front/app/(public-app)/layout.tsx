'use client';

import { Toaster } from 'sonner';
import { WebSocketProvider } from '../../contexts/websocket-context';
import { SkipLink } from '../../components/ui/skip-link';
import { RetroErrorBoundary } from '../../components/error-boundary';
import { ConnectionStatus } from '../../components/connection-status';

export default function PublicAppLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="min-h-screen" style={{ background: 'var(--color-background)' }}>
			<SkipLink />
			<main id="main-content" role="main" tabIndex={-1}>
				<RetroErrorBoundary>
					<WebSocketProvider>
						<ConnectionStatus />
						{children}
					</WebSocketProvider>
				</RetroErrorBoundary>
			</main>
			<Toaster
				position="bottom-right"
				expand={false}
				richColors
				closeButton
				duration={4000}
				toastOptions={{
					style: {
						background: 'var(--color-surface)',
						border: '1px solid var(--color-border)',
						color: 'var(--color-text-primary)',
					},
				}}
			/>
		</div>
	);
}
