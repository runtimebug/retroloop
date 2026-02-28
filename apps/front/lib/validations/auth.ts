export interface ValidationRule<T = string> {
	required?: boolean;
	minLength?: number;
	maxLength?: number;
	pattern?: RegExp;
	validate?: (value: T) => string | undefined;
	message?: string;
}

export const loginValidation = {
	email: {
		required: true,
		pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
		message: 'Please enter a valid email address',
	},
	password: {
		required: true,
		minLength: 8,
		message: 'Password must be at least 8 characters',
	},
} satisfies Record<string, ValidationRule<unknown>>;

export const signupValidation = {
	name: {
		required: true,
		minLength: 2,
		maxLength: 50,
		message: 'Name must be between 2 and 50 characters',
	},
	email: {
		required: true,
		pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
		message: 'Please enter a valid email address',
	},
	password: {
		required: true,
		minLength: 8,
		validate: (value: unknown) => {
			const str = String(value);
			if (!/[A-Z]/.test(str)) return 'Must contain at least one uppercase letter';
			if (!/[a-z]/.test(str)) return 'Must contain at least one lowercase letter';
			if (!/[0-9]/.test(str)) return 'Must contain at least one number';
			return undefined;
		},
		message: 'Password must be at least 8 characters',
	},
} satisfies Record<string, ValidationRule<unknown>>;

export interface LoginFormData {
	email: string;
	password: string;
}

export interface SignupFormData {
	name: string;
	email: string;
	password: string;
}

export const forgotPasswordValidation = {
	email: {
		required: true,
		pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
		message: 'Please enter a valid email address',
	},
} satisfies Record<string, ValidationRule<unknown>>;

export interface ForgotPasswordFormData {
	email: string;
}

export const resetPasswordValidation = {
	password: {
		required: true,
		minLength: 8,
		validate: (value: unknown) => {
			const str = String(value);
			if (!/[A-Z]/.test(str)) return 'Must contain at least one uppercase letter';
			if (!/[a-z]/.test(str)) return 'Must contain at least one lowercase letter';
			if (!/[0-9]/.test(str)) return 'Must contain at least one number';
			return undefined;
		},
		message: 'Password must be at least 8 characters',
	},
} satisfies Record<string, ValidationRule<unknown>>;

export interface ResetPasswordFormData {
	password: string;
}

// Profile update validation
export const profileValidation = {
	name: {
		required: true,
		minLength: 2,
		maxLength: 50,
		message: 'Name must be between 2 and 50 characters',
	},
} satisfies Record<string, ValidationRule<unknown>>;

export interface ProfileFormData {
	name: string;
}
