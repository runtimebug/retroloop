'use client';

import { useState, useCallback, useRef, useEffect, FormEvent } from 'react';

export interface ValidationRule<T = string> {
	required?: boolean;
	minLength?: number;
	maxLength?: number;
	pattern?: RegExp;
	validate?: (value: T) => string | undefined;
	message?: string;
}

export interface UseFormOptions<T> {
	initialValues: T;
	validationRules?: Record<string, ValidationRule<unknown>>;
	onSubmit: (values: T) => Promise<void> | void;
	validate?: (values: T) => Partial<Record<keyof T, string>>;
	enabled?: boolean;
}

export interface UseFormReturn<T> {
	values: T;
	errors: Record<string, string>;
	touched: Record<string, boolean>;
	isSubmitting: boolean;
	isValid: boolean;
	handleChange: (field: keyof T, value: T[keyof T]) => void;
	handleBlur: (field: keyof T) => void;
	handleSubmit: (e: FormEvent) => Promise<void>;
	setFieldError: (field: keyof T, error: string) => void;
	reset: () => void;
}

export function useForm<T>({
	initialValues,
	validationRules = {},
	onSubmit,
	validate,
	enabled = true,
}: UseFormOptions<T>): UseFormReturn<T> {
	const [values, setValues] = useState<T>(initialValues);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [touched, setTouched] = useState<Record<string, boolean>>({});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const prevEnabledRef = useRef(enabled);

	// Reset form when enabled changes to true
	useEffect(() => {
		if (enabled && !prevEnabledRef.current) {
			setValues(initialValues);
			setErrors({});
			setTouched({});
		}
		prevEnabledRef.current = enabled;
	}, [enabled, initialValues]);

	const validateField = useCallback(
		(fieldName: keyof T, value: T[keyof T]): string | undefined => {
			const rules = validationRules[fieldName as string];
			if (!rules) return undefined;

			const stringValue = String(value);

			if (rules.required && (!value || stringValue.trim() === '')) {
				return rules.message || 'This field is required';
			}

			if (rules.minLength && stringValue.length < rules.minLength) {
				return rules.message || `Minimum ${rules.minLength} characters required`;
			}

			if (rules.maxLength && stringValue.length > rules.maxLength) {
				return rules.message || `Maximum ${rules.maxLength} characters allowed`;
			}

			if (rules.pattern && !rules.pattern.test(stringValue)) {
				return rules.message || 'Invalid format';
			}

			if (rules.validate) {
				return rules.validate(value);
			}

			return undefined;
		},
		[validationRules],
	);

	const handleChange = useCallback(
		(field: keyof T, value: T[keyof T]) => {
			setValues((prev) => ({ ...prev, [field]: value }));

			// Clear error when user starts typing
			if (errors[field as string]) {
				setErrors((prev) => {
					const newErrors = { ...prev };
					delete newErrors[field as string];
					return newErrors;
				});
			}
		},
		[errors],
	);

	const handleBlur = useCallback(
		(field: keyof T) => {
			setTouched((prev) => ({ ...prev, [field as string]: true }));
			const error = validateField(field, values[field]);
			if (error) {
				setErrors((prev) => ({ ...prev, [field as string]: error }));
			}
		},
		[validateField, values],
	);

	const validateAll = useCallback((): boolean => {
		const newErrors: Record<string, string> = {};
		let isValid = true;

		for (const field of Object.keys(validationRules)) {
			const error = validateField(field as keyof T, values[field as keyof T]);
			if (error) {
				newErrors[field] = error;
				isValid = false;
			}
		}

		// Run custom validation if provided
		if (validate) {
			const customErrors = validate(values);
			for (const [field, error] of Object.entries(customErrors)) {
				if (error) {
					newErrors[field] = error as string;
					isValid = false;
				}
			}
		}

		setErrors(newErrors);
		setTouched(Object.keys(validationRules).reduce((acc, key) => ({ ...acc, [key]: true }), {}));

		return isValid;
	}, [validateField, values, validationRules, validate]);

	const handleSubmit = useCallback(
		async (e: FormEvent) => {
			e.preventDefault();

			if (!validateAll()) {
				return;
			}

			setIsSubmitting(true);
			try {
				await onSubmit(values);
			} finally {
				setIsSubmitting(false);
			}
		},
		[validateAll, onSubmit, values],
	);

	const setFieldError = useCallback((field: keyof T, error: string) => {
		setErrors((prev) => ({ ...prev, [field as string]: error }));
	}, []);

	const reset = useCallback(() => {
		setValues(initialValues);
		setErrors({});
		setTouched({});
		setIsSubmitting(false);
	}, [initialValues]);

	const isValid = Object.keys(errors).length === 0;

	return {
		values,
		errors,
		touched,
		isSubmitting,
		isValid,
		handleChange,
		handleBlur,
		handleSubmit,
		setFieldError,
		reset,
	};
}
