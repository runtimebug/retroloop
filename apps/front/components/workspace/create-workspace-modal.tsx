'use client';

import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { useForm } from '../../hooks/use-form';
import {
	workspaceValidation,
	WORKSPACE_COLORS,
	type WorkspaceFormData,
} from '../../lib/validations/workspace';
import { cn } from '../../lib/utils/cn';

export interface CreateWorkspaceModalProps {
	isOpen: boolean;
	onClose: () => void;
	onCreate: (data: WorkspaceFormData) => Promise<void>;
}

const initialValues: WorkspaceFormData = {
	name: '',
	description: '',
	color: WORKSPACE_COLORS[0].value,
};

export const CreateWorkspaceModal = memo(function CreateWorkspaceModal({
	isOpen,
	onClose,
	onCreate,
}: CreateWorkspaceModalProps) {
	const [selectedColor, setSelectedColor] = useState<string>(WORKSPACE_COLORS[0].value);

	const { values, errors, touched, isSubmitting, handleChange, handleBlur, handleSubmit, reset } =
		useForm<WorkspaceFormData>({
			initialValues,
			validationRules: {
				name: workspaceValidation.name,
				description: workspaceValidation.description,
			},
			onSubmit: async (formValues) => {
				await onCreate({ ...formValues, color: selectedColor });
				reset();
				setSelectedColor(WORKSPACE_COLORS[0].value);
				onClose();
			},
		});

	const handleClose = () => {
		if (!isSubmitting) {
			reset();
			setSelectedColor(WORKSPACE_COLORS[0].value);
			onClose();
		}
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			title="Create Workspace"
			description="Create a new workspace for your team retrospectives."
			size="md"
			footer={
				<div className="flex gap-3 w-full">
					<Button
						variant="secondary"
						onClick={() => {
							handleClose();
						}}
						disabled={isSubmitting}
						fullWidth
					>
						Cancel
					</Button>
					<Button
						onClick={() => {
							void handleSubmit({ preventDefault: () => {} } as React.FormEvent);
						}}
						loading={isSubmitting}
						disabled={!values.name.trim()}
						fullWidth
					>
						Create Workspace
					</Button>
				</div>
			}
		>
			<form
				onSubmit={(e) => {
					void handleSubmit(e);
				}}
				className="space-y-5"
			>
				<Input
					label="Workspace Name"
					placeholder="e.g., Engineering Team"
					value={values.name}
					onChange={(e) => handleChange('name', e.target.value)}
					onBlur={() => handleBlur('name')}
					error={touched.name ? errors.name : undefined}
					autoFocus
					required
				/>

				<div>
					<label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">
						Description{' '}
						<span className="text-[var(--color-text-muted)] font-normal">(optional)</span>
					</label>
					<textarea
						rows={3}
						placeholder="What's this workspace for?"
						value={values.description}
						onChange={(e) => handleChange('description', e.target.value)}
						onBlur={() => handleBlur('description')}
						className={cn(
							'w-full px-4 py-2.5 text-sm text-[var(--color-text-primary)] bg-[var(--color-surface)]',
							'border rounded-lg transition-all duration-200 resize-none',
							'placeholder:text-[var(--color-text-muted)]',
							'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)]',
							touched.description && errors.description
								? 'border-[var(--color-danger)]'
								: 'border-[var(--color-border)]',
						)}
					/>
					{touched.description && errors.description && (
						<p className="mt-1.5 text-sm text-[var(--color-danger)]">{errors.description}</p>
					)}
				</div>

				<div>
					<label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-3">
						Color
					</label>
					<div className="flex flex-wrap gap-3">
						{WORKSPACE_COLORS.map((color) => (
							<motion.button
								key={color.value}
								type="button"
								whileHover={{ scale: 1.1 }}
								whileTap={{ scale: 0.95 }}
								onClick={() => setSelectedColor(color.value)}
								className={cn(
									'w-10 h-10 rounded-full bg-gradient-to-br transition-all duration-200',
									color.value,
									selectedColor === color.value
										? 'ring-2 ring-offset-2 ring-[var(--color-primary)] scale-110'
										: 'hover:ring-2 hover:ring-offset-2 hover:ring-[var(--color-border)]',
								)}
								title={color.name}
							/>
						))}
					</div>
				</div>
			</form>
		</Modal>
	);
});
