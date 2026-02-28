'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '../../../contexts/auth-context';
import { useForm } from '../../../hooks/use-form';
import { resetPasswordValidation, type ResetPasswordFormData } from '../../../lib/validations/auth';
import { Button } from '../../../components/ui/button';
import { PasswordInput } from '../../../components/forms/password-input';
import { AuthCard, AuthCardHeader, AuthCardFooter } from '../../../components/auth/auth-card';

import AlertCircle from 'lucide-react/dist/esm/icons/alert-circle';

import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';

import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';

const initialValues: ResetPasswordFormData = {
	password: '',
};

function ResetPasswordForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const token = searchParams.get('token');
	const { resetPassword } = useAuth();
	const [isSuccess, setIsSuccess] = useState(false);
	const [isInvalidToken, setIsInvalidToken] = useState(false);

	useEffect(() => {
		if (!token) {
			setIsInvalidToken(true);
		}
	}, [token]);

	const {
		values,
		errors,
		touched,
		isSubmitting,
		handleChange,
		handleBlur,
		handleSubmit,
		setFieldError,
	} = useForm<ResetPasswordFormData>({
		initialValues,
		validationRules: {
			password: resetPasswordValidation.password,
		},
		onSubmit: async (formValues) => {
			if (!token) {
				setIsInvalidToken(true);
				return;
			}
			try {
				await resetPassword(token, formValues.password);
				setIsSuccess(true);
				// Redirect to dashboard after 2 seconds
				setTimeout(() => {
					router.push('/dashboard');
				}, 2000);
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Reset failed';
				setFieldError('password', message);
			}
		},
	});

	if (isInvalidToken) {
		return (
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
			>
				<AuthCard>
					<div className="text-center py-8">
						<motion.div
							initial={{ scale: 0 }}
							animate={{ scale: 1 }}
							transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
							className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6"
						>
							<AlertCircle className="w-8 h-8 text-red-600" />
						</motion.div>
						<h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">
							Invalid or expired link
						</h2>
						<p className="text-[var(--color-text-secondary)] mb-6">
							This password reset link is invalid or has expired. Please request a new one.
						</p>
						<Link href="/forgot-password">
							<Button variant="primary" fullWidth>
								Request new link
							</Button>
						</Link>
					</div>
				</AuthCard>
			</motion.div>
		);
	}

	if (isSuccess) {
		return (
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
			>
				<AuthCard>
					<div className="text-center py-8">
						<motion.div
							initial={{ scale: 0 }}
							animate={{ scale: 1 }}
							transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
							className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
						>
							<CheckCircle className="w-8 h-8 text-green-600" />
						</motion.div>
						<h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">
							Password reset successful
						</h2>
						<p className="text-[var(--color-text-secondary)] mb-6">
							Your password has been reset successfully. Redirecting you to the dashboard...
						</p>
						<Link href="/dashboard">
							<Button variant="secondary" fullWidth>
								Go to dashboard
							</Button>
						</Link>
					</div>
				</AuthCard>
			</motion.div>
		);
	}

	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
		>
			<AuthCard>
				<AuthCardHeader
					title="Reset your password"
					subtitle={<>Create a new password for your account.</>}
				/>

				<form
					onSubmit={(e) => {
						void handleSubmit(e);
					}}
					className="space-y-5"
				>
					{/* Error message */}
					{errors.password && touched.password && (
						<motion.div
							initial={{ opacity: 0, y: -10 }}
							animate={{ opacity: 1, y: 0 }}
							className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-[var(--color-danger)] text-sm"
						>
							<AlertCircle className="w-4 h-4 flex-shrink-0" />
							<span>{errors.password}</span>
						</motion.div>
					)}

					<PasswordInput
						label="New password"
						placeholder="Create a strong password"
						value={values.password}
						onChange={(e) => handleChange('password', e.target.value)}
						onBlur={() => handleBlur('password')}
						error={touched.password ? errors.password : undefined}
						showStrength
						autoComplete="new-password"
						autoFocus
						required
					/>

					<Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
						Reset password
					</Button>
				</form>

				<AuthCardFooter>
					<Link
						href="/login"
						className="inline-flex items-center gap-2 text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
					>
						<ArrowLeft className="w-4 h-4" />
						Back to sign in
					</Link>
				</AuthCardFooter>
			</AuthCard>
		</motion.div>
	);
}

export default function ResetPasswordPage() {
	return (
		<Suspense
			fallback={
				<div className="flex items-center justify-center py-12">
					<div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
				</div>
			}
		>
			<ResetPasswordForm />
		</Suspense>
	);
}
