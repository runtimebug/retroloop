'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useAuth } from '../../../contexts/auth-context';
import { useForm } from '../../../hooks/use-form';
import { loginValidation, type LoginFormData } from '../../../lib/validations/auth';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { AuthCard, AuthCardHeader, AuthCardFooter } from '../../../components/auth/auth-card';
import { AuthDivider } from '../../../components/auth/auth-divider';
import { SocialLogin } from '../../../components/auth/social-login';

import Mail from 'lucide-react/dist/esm/icons/mail';

import Lock from 'lucide-react/dist/esm/icons/lock';

import AlertCircle from 'lucide-react/dist/esm/icons/alert-circle';

const initialValues: LoginFormData = {
	email: '',
	password: '',
};

const GOOGLE_AUTH_URL = `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '')}/api/auth/google`;
const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_ENABLED === 'true';

export default function LoginPage() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { login } = useAuth();

	useEffect(() => {
		if (searchParams.get('error') === 'google_auth_failed') {
			toast.error('Google sign-in failed. Please try again.');
		}
	}, [searchParams]);

	const {
		values,
		errors,
		touched,
		isSubmitting,
		handleChange,
		handleBlur,
		handleSubmit,
		setFieldError,
	} = useForm<LoginFormData>({
		initialValues,
		validationRules: {
			email: loginValidation.email,
			password: loginValidation.password,
		},
		onSubmit: async (formValues) => {
			try {
				await login(formValues.email, formValues.password);
				router.push('/dashboard');
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Login failed';
				setFieldError('email', message);
			}
		},
	});

	const handleGoogleLogin = () => {
		window.location.href = GOOGLE_AUTH_URL;
	};

	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
		>
			<AuthCard>
				<AuthCardHeader
					title="Welcome back!"
					subtitle={
						<>
							Don&apos;t have an account?{' '}
							<Link
								href="/signup"
								className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
							>
								Sign up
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
					{/* General error message */}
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
						required
					/>

					<div className="space-y-1">
						<Input
							label="Password"
							type="password"
							placeholder="Enter your password"
							value={values.password}
							onChange={(e) => handleChange('password', e.target.value)}
							onBlur={() => handleBlur('password')}
							error={touched.password ? errors.password : undefined}
							leftIcon={<Lock className="w-4 h-4" />}
							autoComplete="current-password"
							required
						/>
						<div className="flex justify-end">
							<Link
								href="/forgot-password"
								className="text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
							>
								Forgot password?
							</Link>
						</div>
					</div>

					<Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
						Sign in
					</Button>
				</form>

				<AuthDivider />

				<SocialLogin onGoogleClick={handleGoogleLogin} googleDisabled={!GOOGLE_ENABLED} />

				<AuthCardFooter>
					By signing in, you agree to our{' '}
					<Link href="/terms" className="text-[var(--color-primary)] hover:underline">
						Terms
					</Link>{' '}
					and{' '}
					<Link href="/privacy" className="text-[var(--color-primary)] hover:underline">
						Privacy Policy
					</Link>
				</AuthCardFooter>
			</AuthCard>
		</motion.div>
	);
}
