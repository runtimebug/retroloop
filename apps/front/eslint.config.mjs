// @ts-check
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import rootConfig from '../../eslint.config.mjs';

export default [
	// Extend root config first
	...rootConfig,

	// Then add Next.js specific configs
	...nextVitals,
	...nextTs,

	// Add Next.js specific ignores
	{
		ignores: ['.next/**', 'out/**', 'build/**', 'next-env.d.ts'],
	},
];
