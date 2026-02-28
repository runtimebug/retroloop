'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils/cn';

import Chrome from 'lucide-react/dist/esm/icons/chrome';

import Github from 'lucide-react/dist/esm/icons/github';

export interface SocialLoginProps {
	onGoogleClick?: () => void;
	onGithubClick?: () => void;
	googleDisabled?: boolean;
	className?: string;
}

export const SocialLogin = memo(function SocialLogin({
	onGoogleClick,
	onGithubClick,
	googleDisabled,
	className,
}: SocialLoginProps) {
	return (
		<div className={cn('grid gap-3', onGithubClick ? 'grid-cols-2' : 'grid-cols-1', className)}>
			<motion.div
				whileHover={!googleDisabled ? { scale: 1.02 } : undefined}
				whileTap={!googleDisabled ? { scale: 0.98 } : undefined}
			>
				<Button
					type="button"
					variant="secondary"
					fullWidth
					leftIcon={<Chrome className="w-4 h-4" />}
					onClick={onGoogleClick}
					disabled={googleDisabled}
				>
					Google
				</Button>
			</motion.div>
			{onGithubClick && (
				<motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
					<Button
						type="button"
						variant="secondary"
						fullWidth
						leftIcon={<Github className="w-4 h-4" />}
						onClick={onGithubClick}
					>
						GitHub
					</Button>
				</motion.div>
			)}
		</div>
	);
});
