'use client';

import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { TemplateSelector, RETRO_TEMPLATES, type RetroTemplate } from './template-selector';
import { useForm } from '../../hooks/use-form';

import Check from 'lucide-react/dist/esm/icons/check';

export interface CreateRetroModalProps {
	isOpen: boolean;
	onClose: () => void;
	onCreate: (data: {
		title: string;
		templateId: string;
		timerMinutes: number;
		maxVotesPerUser: number;
	}) => Promise<void>;
	workspaceId?: string;
}

interface FormData {
	title: string;
}

const initialValues: FormData = {
	title: '',
};

const validationRules = {
	title: {
		required: true,
		minLength: 2,
		maxLength: 100,
		message: 'Title must be between 2 and 100 characters',
	},
};

export const CreateRetroModal = memo(function CreateRetroModal({
	isOpen,
	onClose,
	onCreate,
	workspaceId,
}: CreateRetroModalProps) {
	const [selectedTemplate, setSelectedTemplate] = useState<RetroTemplate>(RETRO_TEMPLATES[0]);

	const { values, errors, touched, isSubmitting, handleChange, handleBlur, handleSubmit, reset } =
		useForm<FormData>({
			initialValues,
			validationRules,
			onSubmit: async (formValues) => {
				await onCreate({
					title: formValues.title,
					templateId: selectedTemplate.id,
					timerMinutes: 15,
					maxVotesPerUser: 5,
				});
				reset();
				setSelectedTemplate(RETRO_TEMPLATES[0]);
				onClose();
			},
		});

	const handleClose = () => {
		if (!isSubmitting) {
			reset();
			setSelectedTemplate(RETRO_TEMPLATES[0]);
			onClose();
		}
	};

	const handleTemplateSelect = (template: RetroTemplate) => {
		setSelectedTemplate(template);
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			title="Create Retrospective"
			description="Choose a template and give your retrospective a title."
			size="xl"
			footer={
				<div className="flex gap-3 w-full">
					<Button
						variant="secondary"
						onClick={() => handleClose()}
						disabled={isSubmitting}
						className="ml-auto"
					>
						Cancel
					</Button>
					<Button
						onClick={() => {
							void handleSubmit({ preventDefault: () => {} } as React.FormEvent);
						}}
						loading={isSubmitting}
						disabled={!values.title.trim() || values.title.trim().length < 2}
						rightIcon={<Check className="w-4 h-4" />}
					>
						Create Retrospective
					</Button>
				</div>
			}
		>
			<motion.div
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.2 }}
				className="space-y-6"
			>
				<Input
					label="Retrospective Title"
					placeholder="e.g., Sprint 23 Retrospective"
					value={values.title}
					onChange={(e) => handleChange('title', e.target.value)}
					onBlur={() => handleBlur('title')}
					error={touched.title ? errors.title : undefined}
					autoFocus
					required
				/>

				<div>
					<label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-3">
						Choose a Template
					</label>
					<TemplateSelector
						selectedTemplate={selectedTemplate.id}
						onSelect={handleTemplateSelect}
						workspaceId={workspaceId}
					/>
				</div>
			</motion.div>
		</Modal>
	);
});
