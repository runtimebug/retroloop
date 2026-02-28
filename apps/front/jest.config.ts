import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
	// Provide the path to your Next.js app to load next.config.js and .env files in your test environment
	dir: './',
});

// Add any custom config to be passed to Jest
const config: Config = {
	coverageProvider: 'v8',
	testEnvironment: 'jsdom',
	setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
	moduleNameMapper: {
		// Handle module aliases (if you use them in your project)
		'^@/(.*)$': '<rootDir>/$1',
		// Handle CSS imports (with CSS modules)
		'^.+\\.module\\.(css|sass|scss)$': 'identity-obj-proxy',
		// Handle CSS imports (without CSS modules)
		'^.+\\.(css|sass|scss)$': '<rootDir>/__mocks__/styleMock.js',
		// Handle image imports
		'^.+\\.(png|jpg|jpeg|gif|webp|avif|ico|bmp|svg)$/i': '<rootDir>/__mocks__/fileMock.js',
	},
	testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
	collectCoverageFrom: [
		'app/**/*.{js,jsx,ts,tsx}',
		'components/**/*.{js,jsx,ts,tsx}',
		'contexts/**/*.{js,jsx,ts,tsx}',
		'hooks/**/*.{js,jsx,ts,tsx}',
		'lib/**/*.{js,jsx,ts,tsx}',
		'!**/*.d.ts',
		'!**/node_modules/**',
		'!**/.next/**',
		'!**/coverage/**',
		'!**/jest.config.ts',
		'!**/jest.setup.ts',
	],
	testPathIgnorePatterns: ['/node_modules/', '/.next/'],
	transformIgnorePatterns: [
		'/node_modules/(?!(framer-motion|lucide-react)/)',
		'^.+\\.module\\.(css|sass|scss)$',
	],
	coverageThreshold: {
		global: {
			branches: 2,
			functions: 2,
			lines: 2,
			statements: 2,
		},
	},
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
export default createJestConfig(config);
