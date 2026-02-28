import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../users.service';
import { UsersRepository, UserWithPassword } from '../../../repositories/users.repository';

jest.mock('bcrypt', () => ({
	hash: jest.fn().mockResolvedValue('$hashed'),
}));

describe('UsersService', () => {
	let service: UsersService;
	let usersRepository: jest.Mocked<UsersRepository>;

	const mockUserWithPassword: UserWithPassword = {
		id: 'user-1',
		email: 'test@example.com',
		name: 'Test User',
		passwordHash: '$hashed',
		avatarUrl: 'https://example.com/avatar.png',
		isAnonymous: false,
		isEmailVerified: true,
		isSystemAdmin: false,
		isSuspended: false,
		createdAt: new Date('2024-01-01'),
		updatedAt: new Date('2024-01-01'),
	};

	const mockPublicUser = {
		id: 'user-1',
		email: 'test@example.com',
		name: 'Test User',
		avatarUrl: 'https://example.com/avatar.png',
		isAnonymous: false,
		isEmailVerified: true,
		isSystemAdmin: false,
		isSuspended: false,
		createdAt: new Date('2024-01-01'),
		updatedAt: new Date('2024-01-01'),
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				UsersService,
				{
					provide: UsersRepository,
					useValue: {
						findById: jest.fn(),
						findByEmail: jest.fn(),
						create: jest.fn(),
						findByGoogleId: jest.fn(),
						toPublicUser: jest.fn(),
					},
				},
			],
		}).compile();

		service = module.get<UsersService>(UsersService);
		usersRepository = module.get(UsersRepository);
		usersRepository.toPublicUser.mockImplementation((user) => {
			const { passwordHash, googleId, ...publicUser } = user;
			void passwordHash;
			void googleId;
			return publicUser;
		});
	});

	describe('findById', () => {
		it('should return public user when found', async () => {
			usersRepository.findById.mockResolvedValue(mockUserWithPassword);

			const result = await service.findById('user-1');

			expect(result).toEqual(mockPublicUser);
			expect(usersRepository.findById).toHaveBeenCalledWith('user-1');
		});

		it('should return null when user not found', async () => {
			usersRepository.findById.mockResolvedValue(null);

			const result = await service.findById('nonexistent');

			expect(result).toBeNull();
		});
	});

	describe('findByEmailWithPassword', () => {
		it('should return user with password hash', async () => {
			usersRepository.findByEmail.mockResolvedValue(mockUserWithPassword);

			const result = await service.findByEmailWithPassword('test@example.com');

			expect(result).toEqual(mockUserWithPassword);
			expect(result?.passwordHash).toBe('$hashed');
		});

		it('should return null when not found', async () => {
			usersRepository.findByEmail.mockResolvedValue(null);

			const result = await service.findByEmailWithPassword('nonexistent@example.com');

			expect(result).toBeNull();
		});
	});

	describe('findByEmail', () => {
		it('should return public user when found', async () => {
			usersRepository.findByEmail.mockResolvedValue(mockUserWithPassword);

			const result = await service.findByEmail('test@example.com');

			expect(result).toEqual(mockPublicUser);
		});

		it('should return null when not found', async () => {
			usersRepository.findByEmail.mockResolvedValue(null);

			const result = await service.findByEmail('nonexistent@example.com');

			expect(result).toBeNull();
		});
	});

	describe('create', () => {
		it('should hash password and create user', async () => {
			usersRepository.create.mockResolvedValue(mockUserWithPassword);
			const bcrypt = require('bcrypt');

			const result = await service.create({
				email: 'new@example.com',
				name: 'New User',
				password: 'password123',
			});

			expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
			expect(usersRepository.create).toHaveBeenCalledWith({
				email: 'new@example.com',
				name: 'New User',
				passwordHash: '$hashed',
				avatarUrl: undefined,
			});
			expect(result).toEqual(mockPublicUser);
		});
	});

	describe('findByGoogleId', () => {
		it('should return user with password when found', async () => {
			usersRepository.findByGoogleId.mockResolvedValue(mockUserWithPassword);

			const result = await service.findByGoogleId('google-123');

			expect(result).toEqual(mockUserWithPassword);
			expect(usersRepository.findByGoogleId).toHaveBeenCalledWith('google-123');
		});

		it('should return null when not found', async () => {
			usersRepository.findByGoogleId.mockResolvedValue(null);

			const result = await service.findByGoogleId('nonexistent');

			expect(result).toBeNull();
		});
	});

	describe('createFromGoogle', () => {
		it('should create user with null passwordHash and verified email', async () => {
			const googleUser: UserWithPassword = {
				...mockUserWithPassword,
				passwordHash: null,
				googleId: 'google-123',
				isEmailVerified: true,
			};
			usersRepository.create.mockResolvedValue(googleUser);

			const result = await service.createFromGoogle({
				googleId: 'google-123',
				email: 'google@example.com',
				name: 'Google User',
				avatarUrl: 'https://google.com/avatar.png',
			});

			expect(usersRepository.create).toHaveBeenCalledWith({
				email: 'google@example.com',
				name: 'Google User',
				passwordHash: null,
				avatarUrl: 'https://google.com/avatar.png',
				googleId: 'google-123',
				isEmailVerified: true,
			});
			expect(result).toBeDefined();
			expect(result.id).toBeDefined();
		});
	});

	describe('createAnonymous', () => {
		it('should create anonymous user with generated email pattern', async () => {
			const anonUser: UserWithPassword = {
				...mockUserWithPassword,
				email: 'anon_123_abc@anonymous.retro',
				isAnonymous: true,
				passwordHash: '',
			};
			usersRepository.create.mockResolvedValue(anonUser);

			const result = await service.createAnonymous('Anonymous Hippo');

			expect(usersRepository.create).toHaveBeenCalledWith(
				expect.objectContaining({
					name: 'Anonymous Hippo',
					passwordHash: '',
					avatarUrl: undefined,
					isAnonymous: true,
				}),
			);
			// Verify the email matches anonymous pattern
			const createCall = usersRepository.create.mock.calls[0][0];
			expect(createCall.email).toMatch(/^anon_\d+_[a-z0-9]+@anonymous\.retro$/);
			expect(result).toBeDefined();
		});
	});

	describe('toPublicUser', () => {
		it('should strip passwordHash and googleId from user', () => {
			const result = service.toPublicUser(mockUserWithPassword);

			expect(result).not.toHaveProperty('passwordHash');
			expect(result).not.toHaveProperty('googleId');
			expect(result.id).toBe('user-1');
			expect(result.email).toBe('test@example.com');
		});
	});
});
