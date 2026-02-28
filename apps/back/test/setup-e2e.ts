// E2E test setup - Configure environment variables
// All secrets here are test-only defaults for local development.
// In CI, these are overridden by environment variables set in the workflow.
process.env.NODE_ENV = 'test';
process.env.POSTGRES_USER = process.env.POSTGRES_USER || 'retro';
process.env.POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD || 'retro';
process.env.POSTGRES_HOST = process.env.POSTGRES_HOST || 'localhost';
process.env.POSTGRES_PORT = process.env.POSTGRES_PORT || '5432';
process.env.POSTGRES_DB = process.env.POSTGRES_DB || 'retro_test';
process.env.JWT_SECRET =
	process.env.JWT_SECRET || 'local-test-only-jwt-secret-not-for-production!!';
process.env.PORT = process.env.PORT || '3001';
process.env.INTERNAL_PORT = process.env.INTERNAL_PORT || '9090';
process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
