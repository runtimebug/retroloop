import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { UsersService } from '../../users/users.service';
import { UsersRepository, UserWithPassword } from '../../../repositories/users.repository';
import { EmailService } from '../../email/email.service';
import { SessionService } from '../session.service';
import type { User, CreateUserDto, LoginDto } from '@retro/shared-types';
import type { GoogleProfile } from '../strategies/google.strategy';
import { EventTrackingService } from '../../event-tracking';

// Mock bcrypt module
const mockBcryptCompare = jest.fn();
const mockBcryptHash = jest.fn();

jest.mock('bcrypt', () => ({
	compare: (...args: unknown[]) => mockBcryptCompare(...args),
	hash: (...args: unknown[]) => mockBcryptHash(...args),
}));

describe('AuthService', () => {
	let service: AuthService;
	let usersService: jest.Mocked<UsersService>;
	let usersRepository: jest.Mocked<UsersRepository>;
	let jwtService: jest.Mocked<JwtService>;
	let emailService: jest.Mocked<EmailService>;
	let sessionService: jest.Mocked<SessionService>;

	const mockUser: User = {
		id: 'user-1',
		email: 'test@example.com',
		name: 'Test User',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockUserWithPassword: UserWithPassword = {
		...mockUser,
		passwordHash: 'hashed-password',
	};

	beforeEach(async () => {
		// Reset mocks before each test
		mockBcryptCompare.mockReset();
		mockBcryptHash.mockReset();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				AuthService,
				{
					provide: UsersService,
					useValue: {
						findByEmailWithPassword: jest.fn(),
						findById: jest.fn(),
						findByGoogleId: jest.fn(),
						create: jest.fn(),
						createFromGoogle: jest.fn(),
						createAnonymous: jest.fn(),
						toPublicUser: jest.fn(),
					},
				},
				{
					provide: UsersRepository,
					useValue: {
						setResetToken: jest.fn(),
						findByResetToken: jest.fn(),
						update: jest.fn(),
						clearResetToken: jest.fn(),
						setVerificationToken: jest.fn(),
						findByVerificationToken: jest.fn(),
						markEmailVerified: jest.fn(),
						findById: jest.fn(),
					},
				},
				{
					provide: JwtService,
					useValue: {
						sign: jest.fn().mockReturnValue('mock-jwt-token'),
					},
				},
				{
					provide: EmailService,
					useValue: {
						sendPasswordResetEmail: jest.fn().mockResolvedValue({ sent: true }),
						sendVerificationEmail: jest.fn().mockResolvedValue({ sent: true }),
						getEmailStatus: jest.fn().mockReturnValue({ configured: false, healthy: null, error: null, lastCheckedAt: null }),
					},
				},
				{
					provide: EventTrackingService,
					useValue: {
						trackEvent: jest.fn().mockResolvedValue(undefined),
					},
				},
				{
					provide: SessionService,
					useValue: {
						endUserSessions: jest.fn().mockResolvedValue(undefined),
					},
				},
			],
		}).compile();

		service = module.get<AuthService>(AuthService);
		usersService = module.get(UsersService);
		usersRepository = module.get(UsersRepository);
		jwtService = module.get(JwtService);
		emailService = module.get(EmailService);
		sessionService = module.get(SessionService);
	});

	describe('validateUser', () => {
		it('should return user when credentials are valid', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(mockUserWithPassword);
			mockBcryptCompare.mockResolvedValue(true);
			usersService.toPublicUser.mockReturnValue(mockUser);

			const result = await service.validateUser('test@example.com', 'password');

			expect(result).toEqual(mockUser);
			expect(usersService.findByEmailWithPassword).toHaveBeenCalledWith('test@example.com');
		});

		it('should return null when user not found', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(null);

			const result = await service.validateUser('test@example.com', 'password');

			expect(result).toBeNull();
		});

		it('should return null when password is invalid', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(mockUserWithPassword);
			mockBcryptCompare.mockResolvedValue(false);

			const result = await service.validateUser('test@example.com', 'wrong-password');

			expect(result).toBeNull();
		});

		it('should return null when user has no password (Google-only account)', async () => {
			const googleOnlyUser = { ...mockUserWithPassword, passwordHash: null };
			usersService.findByEmailWithPassword.mockResolvedValue(googleOnlyUser);

			const result = await service.validateUser('test@example.com', 'password');

			expect(result).toBeNull();
			expect(mockBcryptCompare).not.toHaveBeenCalled();
		});
	});

	describe('login', () => {
		const loginDto: LoginDto = {
			email: 'test@example.com',
			password: 'password',
		};

		it('should return auth response when credentials are valid', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(mockUserWithPassword);
			mockBcryptCompare.mockResolvedValue(true);
			usersService.toPublicUser.mockReturnValue(mockUser);

			const result = await service.login(loginDto);

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: mockUser,
			});
			expect(jwtService.sign).toHaveBeenCalledWith({
				sub: mockUser.id,
				email: mockUser.email,
			});
		});

		it('should throw UnauthorizedException when credentials are invalid', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(null);

			await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
		});
	});

	describe('register', () => {
		const createUserDto: CreateUserDto = {
			email: 'new@example.com',
			name: 'New User',
			password: 'password123',
		};

		it('should create user and return auth response', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(null);
			usersService.create.mockResolvedValue(mockUser);

			const result = await service.register(createUserDto);

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: mockUser,
			});
			expect(usersService.create).toHaveBeenCalledWith(createUserDto);
		});

		it('should throw ConflictException when email already exists', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(mockUserWithPassword);

			await expect(service.register(createUserDto)).rejects.toThrow(ConflictException);
		});
	});

	describe('getProfile', () => {
		it('should return user profile', async () => {
			usersService.findById.mockResolvedValue(mockUser);

			const result = await service.getProfile('user-1');

			expect(result).toEqual(mockUser);
			expect(usersService.findById).toHaveBeenCalledWith('user-1');
		});

		it('should return null when user not found', async () => {
			usersService.findById.mockResolvedValue(null);

			const result = await service.getProfile('user-1');

			expect(result).toBeNull();
		});
	});

	describe('createAnonymousUser', () => {
		it('should create anonymous user and return auth response', async () => {
			const anonymousUser = { ...mockUser, email: 'anon@anonymous.retro' };
			usersService.createAnonymous.mockResolvedValue(anonymousUser);

			const result = await service.createAnonymousUser('Anonymous User');

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: anonymousUser,
			});
			expect(usersService.createAnonymous).toHaveBeenCalledWith('Anonymous User');
		});
	});

	describe('validateGoogleUser', () => {
		const googleProfile: GoogleProfile = {
			googleId: 'google-123',
			email: 'test@example.com',
			name: 'Test User',
			avatarUrl: 'https://lh3.googleusercontent.com/photo.jpg',
		};

		it('should return auth response for existing user with matching googleId', async () => {
			const userWithGoogle = { ...mockUserWithPassword, googleId: 'google-123' };
			usersService.findByGoogleId.mockResolvedValue(userWithGoogle);
			usersService.toPublicUser.mockReturnValue(mockUser);

			const result = await service.validateGoogleUser(googleProfile);

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: mockUser,
			});
			expect(usersService.findByGoogleId).toHaveBeenCalledWith('google-123');
			expect(usersService.findByEmailWithPassword).not.toHaveBeenCalled();
		});

		it('should link Google account when user with same email exists', async () => {
			usersService.findByGoogleId.mockResolvedValue(null);
			usersService.findByEmailWithPassword.mockResolvedValue(mockUserWithPassword);
			usersRepository.update.mockResolvedValue(mockUserWithPassword);
			usersService.toPublicUser.mockReturnValue(mockUser);

			const result = await service.validateGoogleUser(googleProfile);

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: mockUser,
			});
			expect(usersRepository.update).toHaveBeenCalledWith(mockUser.id, {
				googleId: 'google-123',
				avatarUrl: 'https://lh3.googleusercontent.com/photo.jpg',
				lastLoginAt: expect.any(Date),
			});
		});

		it('should create new user when no matching user exists', async () => {
			usersService.findByGoogleId.mockResolvedValue(null);
			usersService.findByEmailWithPassword.mockResolvedValue(null);
			usersService.createFromGoogle.mockResolvedValue(mockUser);

			const result = await service.validateGoogleUser(googleProfile);

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: mockUser,
			});
			expect(usersService.createFromGoogle).toHaveBeenCalledWith(googleProfile);
		});
	});

	describe('requestPasswordReset', () => {
		it('should send password reset email for existing user', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(mockUserWithPassword);
			usersRepository.setResetToken.mockResolvedValue(undefined);
			emailService.sendPasswordResetEmail.mockResolvedValue({ sent: true });

			const result = await service.requestPasswordReset('test@example.com');

			expect(result.success).toBe(true);
			expect(usersRepository.setResetToken).toHaveBeenCalled();
			expect(emailService.sendPasswordResetEmail).toHaveBeenCalledWith(
				mockUserWithPassword.email,
				expect.any(String),
			);
		});

		it('should return success for non-existent user (prevent enumeration)', async () => {
			usersService.findByEmailWithPassword.mockResolvedValue(null);

			const result = await service.requestPasswordReset('nonexistent@example.com');

			expect(result.success).toBe(true);
			expect(usersRepository.setResetToken).not.toHaveBeenCalled();
			expect(emailService.sendPasswordResetEmail).not.toHaveBeenCalled();
		});

		it('should return success for anonymous user (prevent enumeration)', async () => {
			const anonymousUser = { ...mockUserWithPassword, isAnonymous: true };
			usersService.findByEmailWithPassword.mockResolvedValue(anonymousUser);

			const result = await service.requestPasswordReset('anon@anonymous.retro');

			expect(result.success).toBe(true);
			expect(usersRepository.setResetToken).not.toHaveBeenCalled();
		});
	});

	describe('resetPassword', () => {
		it('should reset password with valid token', async () => {
			usersRepository.findByResetToken.mockResolvedValue(mockUserWithPassword);
			usersRepository.update.mockResolvedValue(mockUserWithPassword);
			usersRepository.clearResetToken.mockResolvedValue(undefined);
			usersService.toPublicUser.mockReturnValue(mockUser);
			mockBcryptHash.mockResolvedValue('new-hashed-password');

			const result = await service.resetPassword('valid-token', 'newPassword123');

			expect(result).toEqual({
				accessToken: 'mock-jwt-token',
				user: mockUser,
			});
			expect(usersRepository.update).toHaveBeenCalledWith(mockUser.id, {
				passwordHash: 'new-hashed-password',
			});
			expect(usersRepository.clearResetToken).toHaveBeenCalledWith(mockUser.id);
			expect(sessionService.endUserSessions).toHaveBeenCalledWith(mockUser.id);
		});

		it('should throw UnauthorizedException for invalid token', async () => {
			usersRepository.findByResetToken.mockResolvedValue(null);

			await expect(service.resetPassword('invalid-token', 'newPassword123')).rejects.toThrow(
				UnauthorizedException,
			);
		});
	});
});
