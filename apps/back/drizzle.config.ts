import { defineConfig } from 'drizzle-kit';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
export default defineConfig({
	schema: './src/database/schema/index.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: `postgresql://${process.env.POSTGRES_USER || 'retro'}:${process.env.POSTGRES_PASSWORD || 'retro'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5432'}/${process.env.POSTGRES_DB || 'retro'}`,
	},
	verbose: true,
	strict: true,
});
