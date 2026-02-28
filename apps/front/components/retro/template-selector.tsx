'use client';

import { memo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils/cn';
import { loadCustomTemplates, type CustomTemplate } from '../../lib/custom-templates';
import { apiClient, type ServerCustomTemplate } from '../../lib/api-client';

export interface RetroTemplate {
	id: string;
	name: string;
	description: string;
	icon: string;
	columns: { name: string; color: string; description: string }[];
	popular?: boolean;
}

export const RETRO_TEMPLATES: RetroTemplate[] = [
	{
		id: 'mad-sad-glad',
		name: 'Mad Sad Glad',
		description: 'Classic retrospective format focusing on emotions',
		icon: '😤',
		popular: true,
		columns: [
			{ name: 'Mad', color: 'red', description: 'What frustrated you?' },
			{ name: 'Sad', color: 'blue', description: 'What disappointed you?' },
			{ name: 'Glad', color: 'green', description: 'What made you happy?' },
		],
	},
	{
		id: '4ls',
		name: "4 L's",
		description: 'Liked, Learned, Lacked, Longed for',
		icon: '📝',
		columns: [
			{ name: 'Liked', color: 'green', description: 'What did you enjoy?' },
			{ name: 'Learned', color: 'blue', description: 'What did you learn?' },
			{ name: 'Lacked', color: 'orange', description: 'What was missing?' },
			{ name: 'Longed for', color: 'purple', description: 'What did you wish for?' },
		],
	},
	{
		id: 'start-stop-continue',
		name: 'Start Stop Continue',
		description: 'Action-oriented retrospective format',
		icon: '🎯',
		popular: true,
		columns: [
			{ name: 'Start', color: 'green', description: 'What should we start doing?' },
			{ name: 'Stop', color: 'red', description: 'What should we stop doing?' },
			{ name: 'Continue', color: 'blue', description: 'What should we continue?' },
		],
	},
	{
		id: 'sailboat',
		name: 'Sailboat',
		description: 'Visual metaphor for team journey',
		icon: '⛵',
		columns: [
			{ name: 'Wind', color: 'green', description: 'What propels us forward?' },
			{ name: 'Anchor', color: 'red', description: 'What is slowing us down?' },
			{ name: 'Rocks', color: 'orange', description: 'What risks lie ahead?' },
			{ name: 'Island', color: 'blue', description: 'What is our goal?' },
		],
	},
	{
		id: 'rose-bud-thorn',
		name: 'Rose Bud Thorn',
		description: 'Reflect on positives, potential, and pain points',
		icon: '🌹',
		columns: [
			{ name: 'Rose', color: 'green', description: "What's going well?" },
			{ name: 'Bud', color: 'yellow', description: 'What potential or emerging ideas do you see?' },
			{ name: 'Thorn', color: 'red', description: 'What are the pain points?' },
		],
	},
	{
		id: 'lean-coffee',
		name: 'Lean Coffee',
		description: 'Structured agenda-setting with democratic topic selection',
		icon: '☕',
		columns: [
			{ name: 'To Discuss', color: 'blue', description: 'Topics we want to discuss' },
			{ name: 'Discussing', color: 'orange', description: 'The topic we are currently discussing' },
			{ name: 'Discussed', color: 'green', description: 'Topics we have already covered' },
		],
	},
	{
		id: '5-whys',
		name: '5 Whys',
		description: 'Root cause analysis through iterative questioning',
		icon: '🔍',
		columns: [
			{ name: 'Problem', color: 'red', description: 'What is the problem?' },
			{ name: 'Why 1', color: 'orange', description: 'Why did this happen?' },
			{ name: 'Why 2', color: 'yellow', description: 'Why did that happen?' },
			{ name: 'Why 3', color: 'blue', description: 'Why did that happen?' },
			{ name: 'Root Cause', color: 'purple', description: 'What is the root cause?' },
			{ name: 'Action', color: 'green', description: 'What action will we take?' },
		],
	},
	{
		id: 'daki',
		name: 'DAKI',
		description: 'Drop, Add, Keep, Improve for process refinement',
		icon: '🔄',
		columns: [
			{ name: 'Drop', color: 'red', description: 'What should we stop doing entirely?' },
			{ name: 'Add', color: 'green', description: 'What new practices should we introduce?' },
			{ name: 'Keep', color: 'blue', description: 'What is working well and should continue?' },
			{ name: 'Improve', color: 'orange', description: 'What should we do better?' },
		],
	},
	{
		id: 'wheel-of-fortune',
		name: 'Wheel of Fortune',
		description: 'Comprehensive team health check',
		icon: '🎡',
		columns: [
			{ name: 'Delivery', color: 'blue', description: 'How was our delivery?' },
			{ name: 'Communication', color: 'green', description: 'How was communication?' },
			{ name: 'Tools', color: 'purple', description: 'How were our tools?' },
			{ name: 'Morale', color: 'yellow', description: 'How was team morale?' },
		],
	},
	{
		id: 'custom',
		name: 'Custom',
		description: 'Create your own columns',
		icon: '✨',
		columns: [
			{ name: 'Column 1', color: 'blue', description: 'Add your own description' },
			{ name: 'Column 2', color: 'green', description: 'Add your own description' },
			{ name: 'Column 3', color: 'yellow', description: 'Add your own description' },
		],
	},
];

const getColorClass = (color: string) => {
	const colors: Record<string, string> = {
		red: 'bg-red-100 border-red-200 text-red-700',
		blue: 'bg-blue-100 border-blue-200 text-blue-700',
		green: 'bg-green-100 border-green-200 text-green-700',
		yellow: 'bg-yellow-100 border-yellow-200 text-yellow-700',
		orange: 'bg-orange-100 border-orange-200 text-orange-700',
		purple: 'bg-purple-100 border-purple-200 text-purple-700',
	};
	return colors[color] || colors.blue;
};

export interface TemplateSelectorProps {
	selectedTemplate: string;
	onSelect: (template: RetroTemplate) => void;
	workspaceId?: string;
}

function serverTemplateToRetroTemplate(t: ServerCustomTemplate): RetroTemplate {
	return {
		id: t.id,
		name: t.name,
		description: t.description ?? '',
		icon: t.icon ?? '✨',
		columns: (t.columns as { name: string; color: string; description: string }[]).map((c) => ({
			name: c.name,
			color: c.color,
			description: c.description,
		})),
	};
}

export const TemplateSelector = memo(function TemplateSelector({
	selectedTemplate,
	onSelect,
	workspaceId,
}: TemplateSelectorProps) {
	const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>([]);
	const [serverTemplates, setServerTemplates] = useState<ServerCustomTemplate[]>([]);

	// Load server-side templates when workspaceId is available
	useEffect(() => {
		if (!workspaceId) return;

		apiClient
			.getWorkspaceTemplates(workspaceId)
			.then((templates) => {
				setServerTemplates(templates);
			})
			.catch(() => {
				// Fallback: server unavailable, rely on localStorage
				const loaded = loadCustomTemplates();
				setCustomTemplates(loaded);
			});
	}, [workspaceId]);

	// Load localStorage templates when no workspaceId provided
	useEffect(() => {
		if (workspaceId) return;
		const loaded = loadCustomTemplates();
		setCustomTemplates(loaded);
	}, [workspaceId]);

	// Merge server templates with any localStorage-only templates
	const allCustomTemplates: RetroTemplate[] = workspaceId
		? serverTemplates.map(serverTemplateToRetroTemplate)
		: customTemplates.map((t) => ({
				id: t.id,
				name: t.name,
				description: t.description,
				icon: t.icon,
				columns: t.columns,
			}));

	return (
		<div className="space-y-4">
			{/* Custom Templates Section */}
			{allCustomTemplates.length > 0 && (
				<div className="mb-6">
					<h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-3">
						Your Custom Templates
					</h3>
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						{allCustomTemplates.map((template) => (
							<motion.button
								key={template.id}
								type="button"
								whileHover={{ scale: 1.02 }}
								whileTap={{ scale: 0.98 }}
								onClick={() => onSelect(template)}
								className={cn(
									'relative p-4 rounded-xl border-2 text-left transition-all duration-200',
									selectedTemplate === template.id
										? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/20'
										: 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50',
								)}
							>
								<span className="absolute -top-2 -right-2 px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full border border-purple-200">
									Custom
								</span>
								<div className="flex items-start gap-3">
									<span className="text-3xl">{template.icon}</span>
									<div className="flex-1 min-w-0">
										<h4 className="font-semibold text-[var(--color-text-primary)]">
											{template.name}
										</h4>
										<p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
											{template.description}
										</p>
									</div>
								</div>

								{/* Columns preview - always show */}
								<div className="mt-3 pt-3 border-t border-[var(--color-border)]">
									<div className="flex gap-2 flex-wrap">
										{template.columns.map((column) => (
											<span
												key={column.name}
												className={cn(
													'px-2 py-1 rounded-md text-xs font-medium border',
													getColorClass(column.color),
												)}
											>
												{column.name}
											</span>
										))}
									</div>
								</div>
							</motion.button>
						))}
					</div>
				</div>
			)}

			{/* Built-in Templates Section */}
			<h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-3">
				Built-in Templates
			</h3>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				{RETRO_TEMPLATES.map((template) => (
					<motion.button
						key={template.id}
						type="button"
						whileHover={{ scale: 1.02 }}
						whileTap={{ scale: 0.98 }}
						onClick={() => onSelect(template)}
						className={cn(
							'relative p-4 rounded-xl border-2 text-left transition-all duration-200',
							selectedTemplate === template.id
								? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/20'
								: 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50',
						)}
					>
						{template.popular && (
							<span className="absolute -top-2 -right-2 px-2 py-0.5 bg-[var(--color-accent)] text-white text-xs font-medium rounded-full">
								Popular
							</span>
						)}
						<div className="flex items-start gap-3">
							<span className="text-3xl">{template.icon}</span>
							<div className="flex-1 min-w-0">
								<h4 className="font-semibold text-[var(--color-text-primary)]">{template.name}</h4>
								<p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
									{template.description}
								</p>
							</div>
						</div>

						{/* Columns preview - always show */}
						<motion.div
							initial={{ opacity: 1, height: 'auto' }}
							animate={{ opacity: 1, height: 'auto' }}
							exit={{ opacity: 0, height: 0 }}
							className="mt-3 pt-3 border-t border-[var(--color-border)]"
						>
							<div className="flex gap-2 flex-wrap">
								{template.columns.map((column) => (
									<span
										key={column.name}
										className={cn(
											'px-2 py-1 rounded-md text-xs font-medium border',
											getColorClass(column.color),
										)}
									>
										{column.name}
									</span>
								))}
							</div>
						</motion.div>
					</motion.button>
				))}
			</div>
		</div>
	);
});
