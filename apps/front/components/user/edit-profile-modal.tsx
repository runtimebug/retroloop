'use client';

import { memo, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { useForm } from '../../hooks/use-form';
import { useUser } from '../../hooks/api/use-user';
import { useAuth } from '../../contexts/auth-context';
import { profileValidation } from '../../lib/validations/auth';
import { apiClient } from '../../lib/api-client';

export interface EditProfileModalProps {
	isOpen: boolean;
	onClose: () => void;
}

type Tab = 'profile' | 'password' | 'account';

interface ProfileFormData {
	name: string;
}

export const EditProfileModal = memo(function EditProfileModal({
	isOpen,
	onClose,
}: EditProfileModalProps) {
	const [activeTab, setActiveTab] = useState<Tab>('profile');
	const { user, updateUser } = useAuth();
	const { isUpdating, error, clearError } = useUser();
	const [successMessage, setSuccessMessage] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [isSendingReset, setIsSendingReset] = useState(false);
	const [isChangingPassword, setIsChangingPassword] = useState(false);
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [deletePassword, setDeletePassword] = useState('');
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);

	const handleClose = useCallback(() => {
		if (!isUpdating && !isSendingReset && !isChangingPassword && !isDeleting) {
			clearError();
			setSuccessMessage(null);
			setPasswordError(null);
			setDeleteError(null);
			setCurrentPassword('');
			setNewPassword('');
			setConfirmPassword('');
			setDeletePassword('');
			setActiveTab('profile');
			onClose();
		}
	}, [isUpdating, isSendingReset, isChangingPassword, isDeleting, clearError, onClose]);

	const handleProfileSubmit = useCallback(
		async (values: ProfileFormData) => {
			if (!user) return;
			clearError();
			setSuccessMessage(null);
			try {
				const updatedUser = await apiClient.updateUserProfile(user.id, {
					name: values.name,
				});
				updateUser(updatedUser);
				setSuccessMessage('Profile updated successfully');
				setTimeout(() => {
					handleClose();
				}, 1500);
			} catch {
				// Error is handled by apiClient
			}
		},
		[user, updateUser, clearError, handleClose],
	);

	const handleSendResetLink = useCallback(async () => {
		if (!user) return;
		clearError();
		setSuccessMessage(null);
		setIsSendingReset(true);
		try {
			const result = await apiClient.forgotPassword(user.email);
			if (result.success) {
				setSuccessMessage('Password reset link sent to your email');
			}
		} catch {
			// Error is handled by apiClient
		} finally {
			setIsSendingReset(false);
		}
	}, [user, clearError]);

	const handleChangePassword = useCallback(async () => {
		if (!user) return;
		setPasswordError(null);
		setSuccessMessage(null);

		if (newPassword.length < 8) {
			setPasswordError('New password must be at least 8 characters');
			return;
		}
		if (newPassword !== confirmPassword) {
			setPasswordError('Passwords do not match');
			return;
		}

		setIsChangingPassword(true);
		try {
			await apiClient.changePassword(user.id, currentPassword, newPassword);
			setSuccessMessage('Password changed successfully');
			setCurrentPassword('');
			setNewPassword('');
			setConfirmPassword('');
			setTimeout(() => {
				handleClose();
			}, 1500);
		} catch (err) {
			setPasswordError(err instanceof Error ? err.message : 'Failed to change password');
		} finally {
			setIsChangingPassword(false);
		}
	}, [user, currentPassword, newPassword, confirmPassword, handleClose]);

	const handleDeleteAccount = useCallback(async () => {
		if (!user) return;
		setDeleteError(null);
		setIsDeleting(true);
		try {
			await apiClient.deleteAccount(user.id, deletePassword);
			// Redirect to login after account deletion
			window.location.href = '/login';
		} catch (err) {
			setDeleteError(err instanceof Error ? err.message : 'Failed to delete account');
		} finally {
			setIsDeleting(false);
		}
	}, [user, deletePassword]);

	const profileForm = useForm<ProfileFormData>({
		initialValues: {
			name: user?.name ?? '',
		},
		validationRules: {
			name: profileValidation.name,
		},
		onSubmit: handleProfileSubmit,
		enabled: isOpen && activeTab === 'profile',
	});

	const handleTabChange = (tab: Tab) => {
		setActiveTab(tab);
		clearError();
		setSuccessMessage(null);
		setPasswordError(null);
		setDeleteError(null);
	};

	const tabs = [
		{ id: 'profile' as const, label: 'Profile' },
		{ id: 'password' as const, label: 'Password' },
		{ id: 'account' as const, label: 'Account' },
	];

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			title="Edit Profile"
			description="Update your profile information or change your password."
			size="md"
			footer={
				<div className="flex gap-3 w-full">
					<Button
						variant="secondary"
						onClick={handleClose}
						disabled={isUpdating || isSendingReset || isDeleting}
						fullWidth
					>
						Cancel
					</Button>
					{activeTab === 'profile' && (
						<Button
							onClick={() => {
								void profileForm.handleSubmit({ preventDefault: () => {} } as React.FormEvent);
							}}
							loading={isUpdating}
							disabled={!profileForm.values.name.trim()}
							fullWidth
						>
							Save Changes
						</Button>
					)}
					{activeTab === 'password' && (
						<Button
							onClick={() => {
								void handleChangePassword();
							}}
							loading={isChangingPassword}
							disabled={!currentPassword || !newPassword || !confirmPassword}
							fullWidth
						>
							Change Password
						</Button>
					)}
					{activeTab === 'account' && (
						<Button
							variant="danger"
							onClick={() => {
								void handleDeleteAccount();
							}}
							loading={isDeleting}
							disabled={!deletePassword}
							fullWidth
						>
							Delete My Account
						</Button>
					)}
				</div>
			}
		>
			<div className="space-y-6">
				{/* Tabs */}
				<div className="flex gap-1 p-1 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)]">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => handleTabChange(tab.id)}
							className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
								activeTab === tab.id
									? 'bg-[var(--color-primary)] text-white'
									: 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]'
							}`}
						>
							{tab.label}
						</button>
					))}
				</div>

				{/* Success/Error Messages */}
				{successMessage && (
					<motion.div
						initial={{ opacity: 0, y: -10 }}
						animate={{ opacity: 1, y: 0 }}
						className="p-3 rounded-lg bg-[var(--color-success-light)] border border-[var(--color-success)]/20 text-[var(--color-success)] text-sm"
					>
						{successMessage}
					</motion.div>
				)}
				{error && (
					<motion.div
						initial={{ opacity: 0, y: -10 }}
						animate={{ opacity: 1, y: 0 }}
						className="p-3 rounded-lg bg-[var(--color-danger-light)] border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm"
					>
						{error}
					</motion.div>
				)}

				{/* Profile Form */}
				{activeTab === 'profile' && (
					<motion.div
						initial={{ opacity: 0, x: -10 }}
						animate={{ opacity: 1, x: 0 }}
						className="space-y-4"
					>
						<Input
							label="Name"
							placeholder="Your name"
							value={profileForm.values.name}
							onChange={(e) => profileForm.handleChange('name', e.target.value)}
							onBlur={() => profileForm.handleBlur('name')}
							error={profileForm.touched.name ? profileForm.errors.name : undefined}
							autoFocus
							required
						/>
						<div className="space-y-1.5">
							<label className="block text-sm font-medium text-[var(--color-text-secondary)]">
								Email
							</label>
							<p className="text-sm text-[var(--color-text-primary)] bg-[var(--color-surface)] px-3 py-2.5 rounded-lg border border-[var(--color-border)]">
								{user?.email}
							</p>
							<p className="text-xs text-[var(--color-text-muted)]">Email cannot be changed</p>
						</div>
					</motion.div>
				)}

				{/* Password Change */}
				{activeTab === 'password' && (
					<motion.div
						initial={{ opacity: 0, x: 10 }}
						animate={{ opacity: 1, x: 0 }}
						className="space-y-4"
					>
						{passwordError && (
							<motion.div
								initial={{ opacity: 0, y: -10 }}
								animate={{ opacity: 1, y: 0 }}
								className="p-3 rounded-lg bg-[var(--color-danger-light)] border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm"
							>
								{passwordError}
							</motion.div>
						)}
						<Input
							label="Current Password"
							type="password"
							placeholder="Enter current password"
							value={currentPassword}
							onChange={(e) => setCurrentPassword(e.target.value)}
							required
						/>
						<Input
							label="New Password"
							type="password"
							placeholder="Enter new password (min 8 characters)"
							value={newPassword}
							onChange={(e) => setNewPassword(e.target.value)}
							required
						/>
						<Input
							label="Confirm New Password"
							type="password"
							placeholder="Confirm new password"
							value={confirmPassword}
							onChange={(e) => setConfirmPassword(e.target.value)}
							error={
								confirmPassword && newPassword !== confirmPassword
									? 'Passwords do not match'
									: undefined
							}
							required
						/>
						<div className="pt-2 border-t border-[var(--color-border)]">
							<button
								onClick={() => void handleSendResetLink()}
								disabled={isSendingReset}
								className="text-xs text-[var(--color-primary)] hover:underline disabled:opacity-50"
							>
								{isSendingReset ? 'Sending...' : 'Forgot your password? Send a reset link instead'}
							</button>
						</div>
					</motion.div>
				)}

				{/* Account Deletion */}
				{activeTab === 'account' && (
					<motion.div
						initial={{ opacity: 0, x: 10 }}
						animate={{ opacity: 1, x: 0 }}
						className="space-y-4"
					>
						<div className="p-4 rounded-lg bg-[var(--color-danger-light)] border border-[var(--color-danger)]/20">
							<h3 className="text-sm font-semibold text-[var(--color-danger)] mb-1">Danger Zone</h3>
							<p className="text-xs text-[var(--color-danger)]">
								Deleting your account is permanent. All your data including cards, votes, and
								workspace memberships will be removed and cannot be recovered.
							</p>
						</div>
						{deleteError && (
							<motion.div
								initial={{ opacity: 0, y: -10 }}
								animate={{ opacity: 1, y: 0 }}
								className="p-3 rounded-lg bg-[var(--color-danger-light)] border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm"
							>
								{deleteError}
							</motion.div>
						)}
						<Input
							label="Confirm your password"
							type="password"
							placeholder="Enter your password to confirm"
							value={deletePassword}
							onChange={(e) => setDeletePassword(e.target.value)}
							required
						/>
					</motion.div>
				)}
			</div>
		</Modal>
	);
});
