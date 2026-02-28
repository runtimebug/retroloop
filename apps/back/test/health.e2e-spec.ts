import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { DATABASE_CONNECTION } from './../src/database/database.module';

describe('HealthController (e2e)', () => {
	let app: INestApplication;

	// Mock database connection
	const mockDb = {
		execute: jest.fn().mockResolvedValue([{ result: 1 }]),
	};

	beforeEach(async () => {
		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(DATABASE_CONNECTION)
			.useValue(mockDb)
			.compile();

		app = moduleFixture.createNestApplication();
		await app.init();
	});

	afterEach(async () => {
		if (app) {
			await app.close();
		}
	});

	it('/health (GET) - should return health status', () => {
		return request(app.getHttpServer())
			.get('/health')
			.expect(200)
			.expect((res) => {
				expect(res.body).toHaveProperty('status');
			});
	});
});
