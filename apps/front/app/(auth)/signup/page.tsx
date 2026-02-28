'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '../../../contexts/auth-context';
import { useForm } from '../../../hooks/use-form';
import { signupValidation, type SignupFormData } from '../../../lib/validations/auth';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { PasswordInput } from '../../../components/forms/password-input';
import { AuthCard, AuthCardHeader, AuthCardFooter } from '../../../components/auth/auth-card';
import { AuthDivider } from '../../../components/auth/auth-divider';
import { SocialLogin } from '../../../components/auth/social-login';

import User from 'lucide-react/dist/esm/icons/user';

import Mail from 'lucide-react/dist/esm/icons/mail';

import AlertCircle from 'lucide-react/dist/esm/icons/alert-circle';

const initialValues: SignupFormData = {
	name: '',
	email: '',
	password: '',
};

const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_ENABLED === 'true';

export default function SignupPage() {
	const router = useRouter();
	const { register } = useAuth();

	const {
		values,
		errors,
		touched,
		isSubmitting,
		handleChange,
		handleBlur,
		handleSubmit,
		setFieldError,
	} = useForm<SignupFormData>({
		initialValues,
		validationRules: {
			name: signupValidation.name,
			email: signupValidation.email,
			password: signupValidation.password,
		},
		onSubmit: async (formValues) => {
			try {
				await register(formValues.name, formValues.email, formValues.password);
				router.push('/dashboard');
			} catch (err) {
				const message = err instanceof Error ? err.message : 'Signup failed';
				setFieldError('email', message);
			}
		},
	});

	const handleGoogleSignup = () => {
		const googleAuthUrl = `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '')}/api/auth/google`;
		window.location.href = googleAuthUrl;
	};

	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
		>
			<AuthCard>
				<AuthCardHeader
					title="Create your account"
					subtitle={
						<>
							Already have an account?{' '}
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
					{/* General error message */}
					{errors.email && touched.email && !errors.name && !errors.password && (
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
						label="Full name"
						type="text"
						placeholder="John Doe"
						value={values.name}
						onChange={(e) => handleChange('name', e.target.value)}
						onBlur={() => handleBlur('name')}
						error={touched.name ? errors.name : undefined}
						leftIcon={<User className="w-4 h-4" />}
						autoComplete="name"
						required
					/>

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

					<PasswordInput
						label="Password"
						placeholder="Create a strong password"
						value={values.password}
						onChange={(e) => handleChange('password', e.target.value)}
						onBlur={() => handleBlur('password')}
						error={touched.password ? errors.password : undefined}
						showStrength
						autoComplete="new-password"
						required
					/>

					<Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
						Create account
					</Button>
				</form>

				<AuthDivider />

				<SocialLogin onGoogleClick={handleGoogleSignup} googleDisabled={!GOOGLE_ENABLED} />

				<AuthCardFooter>
					By signing up, you agree to our{' '}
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
