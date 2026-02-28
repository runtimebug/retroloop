// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import tseslint from 'typescript-eslint';

export default defineConfig(
	{
		ignores: [
			'**/node_modules/**',
			'**/dist/**',
			'**/.next/**',
			'**/build/**',
			'**/out/**',
			'**/*.spec.ts',
			'**/*.e2e-spec.ts',
			'**/seed/**',
		],
	},
	eslint.configs.recommended,

	// TypeScript configuration with type-aware rules
	{
		files: ['**/*.ts', '**/*.tsx'],
		extends: tseslint.configs.recommendedTypeChecked,
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},

	// Prettier configuration
	eslintPluginPrettierRecommended,

	// Custom rules - must be in a separate config object with files specified
	// to ensure TypeScript plugin is available
	{
		files: ['**/*.ts', '**/*.tsx'],
		plugins: {
			'@typescript-eslint': tseslint.plugin,
		},
		rules: {
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-floating-promises': 'warn',
			'@typescript-eslint/no-unsafe-argument': 'warn',
		},
	},

	// Prettier rules (no TypeScript plugin needed)
	{
		rules: {
			'prettier/prettier': ['error', { endOfLine: 'auto' }],
		},
	},
);
