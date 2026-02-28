'use client';

import { memo, useState, useCallback } from 'react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface ConfirmDialogProps {
	isOpen: boolean;
	onClose: () => void;
	onConfirm: (value?: string) => Promise<void>;
	title: string;
	description: string;
	confirmLabel?: string;
	variant?: 'danger' | 'warning';
	inputLabel?: string;
	inputPlaceholder?: string;
	inputRequired?: boolean;
	inputMinLength?: number;
}

export const ConfirmDialog = memo(function ConfirmDialog({
	isOpen,
	onClose,
	onConfirm,
	title,
	description,
	confirmLabel = 'Confirm',
	variant = 'danger',
	inputLabel,
	inputPlaceholder,
	inputRequired = false,
	inputMinLength = 0,
}: ConfirmDialogProps) {
	const [inputValue, setInputValue] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleClose = useCallback(() => {
		if (!isSubmitting) {
			setInputValue('');
			onClose();
		}
	}, [isSubmitting, onClose]);

	const handleConfirm = useCallback(async () => {
		setIsSubmitting(true);
		try {
			await onConfirm(inputRequired ? inputValue : undefined);
			setInputValue('');
			onClose();
		} catch {
			// Error handling is done by caller
		} finally {
			setIsSubmitting(false);
		}
	}, [onConfirm, inputRequired, inputValue, onClose]);

	const isValid = !inputRequired || inputValue.trim().length >= inputMinLength;

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			title={title}
			size="sm"
			footer={
				<div className="flex gap-3 w-full">
					<Button variant="secondary" onClick={handleClose} disabled={isSubmitting} fullWidth>
						Cancel
					</Button>
					<Button
						variant={variant === 'danger' ? 'danger' : 'primary'}
						onClick={() => void handleConfirm()}
						loading={isSubmitting}
						disabled={!isValid}
						fullWidth
					>
						{confirmLabel}
					</Button>
				</div>
			}
		>
			<div className="space-y-4">
				<p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
					{description}
				</p>
				{inputLabel && (
					<Input
						label={inputLabel}
						placeholder={inputPlaceholder}
						value={inputValue}
						onChange={(e) => setInputValue(e.target.value)}
						required={inputRequired}
					/>
				)}
			</div>
		</Modal>
	);
});
