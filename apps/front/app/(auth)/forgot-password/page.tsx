'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '../../../contexts/auth-context';
import { useForm } from '../../../hooks/use-form';
import {
	forgotPasswordValidation,
	type ForgotPasswordFormData,
} from '../../../lib/validations/auth';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { AuthCard, AuthCardHeader, AuthCardFooter } from '../../../components/auth/auth-card';

import Mail from 'lucide-react/dist/esm/icons/mail';

import AlertCircle from 'lucide-react/dist/esm/icons/alert-circle';

import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';

import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';

const initialValues: ForgotPasswordFormData = {
	email: '',
};

export default function ForgotPasswordPage() {
	const { forgotPassword } = useAuth();
	const [isSuccess, setIsSuccess] = useState(false);

	const {
		values,
		errors,
		touched,
		isSubmitting,
		handleChange,
		handleBlur,
		handleSubmit,
		setFieldError,
	} = useForm<ForgotPasswordFormData>({
		initialValues,
		validationRules: {
			email: forgotPasswordValidation.email,
		},
		onSubmit: async (formValues) => {
			try {
				await forgotPassword(formValues.email);
				setIsSuccess(true);
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Request failed';
				setFieldError('email', message);
			}
		},
	});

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
							Check your email
						</h2>
						<p className="text-[var(--color-text-secondary)] mb-6">
							If an account exists for{' '}
							<span className="font-medium text-[var(--color-text-primary)]">{values.email}</span>,
							we&apos;ve sent instructions to reset your password.
						</p>
						<Link href="/login">
							<Button variant="secondary" fullWidth leftIcon={<ArrowLeft className="w-4 h-4" />}>
								Back to sign in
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
					title="Forgot your password?"
					subtitle={
						<>
							Remember your password?{' '}
							<Link
								href="/login"
								className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
							>
								Sign in
							</Link>
						</>
					}
				/>

				<form
					onSubmit={(e) => {
						void handleSubmit(e);
					}}
					className="space-y-5"
				>
					{/* Error message */}
					{errors.email && touched.email && (
						<motion.div
							initial={{ opacity: 0, y: -10 }}
							animate={{ opacity: 1, y: 0 }}
							className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-[var(--color-danger)] text-sm"
						>
							<AlertCircle className="w-4 h-4 flex-shrink-0" />
							<span>{errors.email}</span>
						</motion.div>
					)}

					<p className="text-sm text-[var(--color-text-secondary)]">
						Enter your email address and we&apos;ll send you a link to reset your password.
					</p>

					<Input
						label="Email address"
						type="email"
						placeholder="you@example.com"
						value={values.email}
						onChange={(e) => handleChange('email', e.target.value)}
						onBlur={() => handleBlur('email')}
						error={touched.email ? errors.email : undefined}
						leftIcon={<Mail className="w-4 h-4" />}
						autoComplete="email"
						autoFocus
						required
					/>

					<Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
						Send reset link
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
