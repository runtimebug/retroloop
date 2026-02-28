'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useWebSocket, type ConnectionState } from '../contexts/websocket-context';

import Wifi from 'lucide-react/dist/esm/icons/wifi';
import WifiOff from 'lucide-react/dist/esm/icons/wifi-off';
import Loader2 from 'lucide-react/dist/esm/icons/loader-2';

export function ConnectionStatus() {
	const { connectionState, reconnectAttempt } = useWebSocket();

	if (connectionState === 'connected') {
		return null;
	}

	const config: Record<
		ConnectionState,
		{ text: string; icon: React.ReactNode; styles: React.CSSProperties }
	> = {
		connecting: {
			text: 'Connecting...',
			icon: <Loader2 className="w-4 h-4 animate-spin" />,
			styles: {
				backgroundColor: 'var(--color-warning-light)',
				color: 'var(--color-warning)',
				borderColor: 'var(--color-warning)',
			},
		},
		connected: {
			text: 'Connected',
			icon: <Wifi className="w-4 h-4" />,
			styles: {
				backgroundColor: 'var(--color-success-light)',
				color: 'var(--color-success)',
				borderColor: 'var(--color-success)',
			},
		},
		disconnected: {
			text: 'Disconnected',
			icon: <WifiOff className="w-4 h-4" />,
			styles: {
				backgroundColor: 'var(--color-danger-light)',
				color: 'var(--color-danger)',
				borderColor: 'var(--color-danger)',
			},
		},
		reconnecting: {
			text: `Reconnecting${reconnectAttempt > 0 ? ` (${reconnectAttempt})` : ''}...`,
			icon: <Loader2 className="w-4 h-4 animate-spin" />,
			styles: {
				backgroundColor: 'var(--color-warning-light)',
				color: 'var(--color-warning)',
				borderColor: 'var(--color-warning)',
			},
		},
	};

	const { text, icon, styles } = config[connectionState];

	return (
		<AnimatePresence>
			<motion.div
				initial={{ opacity: 0, y: -20 }}
				animate={{ opacity: 1, y: 0 }}
				exit={{ opacity: 0, y: -20 }}
				className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full border shadow-lg flex items-center gap-2"
				style={{
					...styles,
					borderWidth: '1px',
					borderStyle: 'solid',
				}}
				role="alert"
				aria-live="assertive"
				aria-atomic="true"
			>
				{icon}
				<span className="text-sm font-medium">{text}</span>
			</motion.div>
		</AnimatePresence>
	);
}
