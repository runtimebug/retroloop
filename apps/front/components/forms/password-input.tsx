'use client';

import { memo, useState, forwardRef } from 'react';
import { Input, type InputProps } from '../ui/input';

import Eye from 'lucide-react/dist/esm/icons/eye';

import EyeOff from 'lucide-react/dist/esm/icons/eye-off';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightIcon'> {
	showStrength?: boolean;
}

export const PasswordInput = memo(
	forwardRef<HTMLInputElement, PasswordInputProps>(
		({ showStrength = false, error, ...props }, ref) => {
			const [showPassword, setShowPassword] = useState(false);
			const [value, setValue] = useState('');

			const togglePassword = () => setShowPassword(!showPassword);

			const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
				setValue(e.target.value);
				props.onChange?.(e);
			};

			// Password strength calculation
			const getStrength = (password: string): { score: number; label: string; color: string } => {
				let score = 0;
				if (password.length >= 8) score++;
				if (/[A-Z]/.test(password)) score++;
				if (/[a-z]/.test(password)) score++;
				if (/[0-9]/.test(password)) score++;
				if (/[^A-Za-z0-9]/.test(password)) score++;

				const strengthMap: Record<number, { label: string; color: string }> = {
					0: { label: 'Very Weak', color: 'bg-gray-200' },
					1: { label: 'Weak', color: 'bg-red-500' },
					2: { label: 'Fair', color: 'bg-orange-500' },
					3: { label: 'Good', color: 'bg-yellow-500' },
					4: { label: 'Strong', color: 'bg-green-500' },
					5: { label: 'Very Strong', color: 'bg-emerald-500' },
				};

				return { score, ...strengthMap[score] };
			};

			const strength = getStrength(value);

			return (
				<div className="w-full">
					<Input
						ref={ref}
						type={showPassword ? 'text' : 'password'}
						error={error}
						{...props}
						onChange={handleChange}
						rightIcon={
							<button
								type="button"
								onClick={togglePassword}
								className="p-1 rounded hover:bg-[var(--color-surface-hover)] transition-colors"
								tabIndex={-1}
								aria-label={showPassword ? 'Hide password' : 'Show password'}
							>
								{showPassword ? (
									<EyeOff className="w-4 h-4 text-[var(--color-text-muted)]" />
								) : (
									<Eye className="w-4 h-4 text-[var(--color-text-muted)]" />
								)}
							</button>
						}
					/>

					{showStrength && value && !error && (
						<div className="mt-2 space-y-1">
							<div className="flex gap-1 h-1">
								{[1, 2, 3, 4, 5].map((level) => (
									<div
										key={level}
										className={`flex-1 rounded-full transition-all duration-300 ${
											level <= strength.score ? strength.color : 'bg-gray-200'
										}`}
									/>
								))}
							</div>
							<p className="text-xs text-[var(--color-text-muted)]">
								Password strength:{' '}
								<span className="font-medium text-[var(--color-text-secondary)]">
									{strength.label}
								</span>
							</p>
						</div>
					)}
				</div>
			);
		},
	),
);

PasswordInput.displayName = 'PasswordInput';
