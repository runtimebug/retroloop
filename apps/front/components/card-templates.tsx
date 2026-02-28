'use client';

import { useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { modalVariants } from '../lib/animations';

// Direct imports to avoid barrel files (AGENTS.md 2.1)
import X from 'lucide-react/dist/esm/icons/x';
import Smile from 'lucide-react/dist/esm/icons/smile';
import AlertCircle from 'lucide-react/dist/esm/icons/alert-circle';
import Lightbulb from 'lucide-react/dist/esm/icons/lightbulb';

interface CardTemplatesProps {
	isOpen: boolean;
	onClose: () => void;
	onSelectTemplate: (content: string, type: string) => void;
}

// Template categories (AGENTS.md 5.4 - extract to constants)

const TEMPLATES = [
	{
		category: 'Went Well' as const,
		type: 'went_well' as const,

		icon: Smile,
		color: 'var(--color-success)' as const,
		templates: [
			'Great collaboration on [feature/task]',
			'Successfully delivered [milestone] on time',
			'Effective communication during [situation]',
			'Team responded well to [challenge]',
			'Positive feedback from [stakeholder]',
		],
	},
	{
		category: 'To Improve' as const,
		type: 'to_improve' as const,

		icon: AlertCircle,
		color: 'var(--color-warning)' as const,
		templates: [
			'Need better communication around [topic]',
			'Process for [task] could be streamlined',
			'Unclear requirements for [feature]',
			'Too many meetings about [subject]',
			'Technical debt in [area] is growing',
		],
	},
	{
		category: 'Action Items' as const,
		type: 'action_item' as const,

		icon: Lightbulb,
		color: 'var(--color-accent)' as const,
		templates: [
			'Schedule meeting to discuss [topic]',
			'Document the process for [task]',
			'Research solutions for [problem]',
			'Update team on [progress/decision]',
			'Create ticket for [bug/feature]',
		],
	},
];

// Memoized component for performance (AGENTS.md 5.5)
export const CardTemplates = memo(function CardTemplates({
	isOpen,
	onClose,
	onSelectTemplate,
}: CardTemplatesProps) {
	// Handle template selection (AGENTS.md 5.9 - useCallback)
	const handleSelect = useCallback(
		(template: string, type: string) => {
			onSelectTemplate(template, type);
			onClose();
			toast.success('Template applied');
		},
		[onSelectTemplate, onClose],
	);

	// Handle backdrop click
	const handleBackdropClick = useCallback(
		(e: React.MouseEvent) => {
			if (e.target === e.currentTarget) {
				onClose();
			}
		},
		[onClose],
	);

	if (!isOpen) return null;

	return (
		<AnimatePresence>
			{isOpen && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center p-4"
					style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
					onClick={handleBackdropClick}
				>
					<motion.div
						variants={modalVariants}
						initial="hidden"
						animate="visible"
						exit="exit"
						className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden"
					>
						{/* Header */}
						<div
							className="px-6 py-4 border-b flex items-center justify-between"
							style={{ borderColor: 'var(--color-border)' }}
						>
							<div>
								<h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
									Card Templates
								</h2>
								<p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
									Choose a template to quickly create a card
								</p>
							</div>
							<motion.button
								whileHover={{ scale: 1.1 }}
								whileTap={{ scale: 0.9 }}
								onClick={onClose}
								className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
								aria-label="Close templates"
							>
								<X className="w-5 h-5" style={{ color: 'var(--color-text-secondary)' }} />
							</motion.button>
						</div>

						{/* Content */}
						<div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
							<div className="space-y-6">
								{TEMPLATES.map((category) => {
									const IconComponent = category.icon;
									return (
										<div key={category.category}>
											<div className="flex items-center gap-2 mb-3">
												<div
													className="flex items-center justify-center w-6 h-6 rounded-lg"
													style={{ backgroundColor: category.color, opacity: 0.15 }}
												>
													<IconComponent
														className="w-4 h-4"
														style={{ color: category.color }}
														strokeWidth={2.5}
													/>
												</div>
												<h3
													className="font-semibold"
													style={{ color: 'var(--color-text-primary)' }}
												>
													{category.category}
												</h3>
											</div>
											<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
												{category.templates.map((template, index) => (
													<motion.button
														key={index}
														whileHover={{ scale: 1.02 }}
														whileTap={{ scale: 0.98 }}
														onClick={() => handleSelect(template, category.type)}
														className="text-left p-4 border rounded-lg hover:shadow-md transition-all"
														style={{
															borderColor: 'var(--color-border)',
															backgroundColor: 'var(--color-surface)',
														}}
													>
														<p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
															{template}
														</p>
													</motion.button>
												))}
											</div>
										</div>
									);
								})}
							</div>
						</div>

						{/* Footer */}
						<div
							className="px-6 py-4 border-t flex justify-between items-center"
							style={{
								borderColor: 'var(--color-border)',
								backgroundColor: 'var(--color-background)',
							}}
						>
							<p className="text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
								Press <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">Esc</kbd> to close
								or <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">T</kbd> to toggle
							</p>
							<motion.button
								whileHover={{ scale: 1.02 }}
								whileTap={{ scale: 0.98 }}
								onClick={onClose}
								className="px-4 py-2 bg-white border rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
								style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
							>
								Close
							</motion.button>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
});
