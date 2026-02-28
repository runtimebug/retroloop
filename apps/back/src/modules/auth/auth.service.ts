import {
	Injectable,
	UnauthorizedException,
	ConflictException,
	BadRequestException,
	NotFoundException,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import type { User, AuthResponse, CreateUserDto, LoginDto } from '@retro/shared-types';
import { UsersService } from '../users/users.service';
import { UsersRepository } from '../../repositories/users.repository';
import { EmailService } from '../email/email.service';
import type { GoogleProfile } from './strategies/google.strategy';
import { hashToken } from './utils/token-hash.util';
import { EventTrackingService } from '../event-tracking';
import { SessionService } from './session.service';

@Injectable()
export class AuthService {
	private readonly logger = new Logger(AuthService.name);

	constructor(
		private usersService: UsersService,
		private usersRepository: UsersRepository,
		private jwtService: JwtService,
		private emailService: EmailService,
		private eventTrackingService: EventTrackingService,
		private sessionService: SessionService,
	) {}

	async validateUser(email: string, password: string): Promise<User | null> {
		const user = await this.usersService.findByEmailWithPassword(email);
		if (user && user.passwordHash && (await bcrypt.compare(password, user.passwordHash))) {
			return this.usersService.toPublicUser(user);
		}
		return null;
	}

	async login(dto: LoginDto): Promise<AuthResponse> {
		const user = await this.validateUser(dto.email, dto.password);
		if (!user) {
			// Track failed login attempt (find user by email for tracking, if exists)
			const existingUser = await this.usersService.findByEmailWithPassword(dto.email);
			if (existingUser) {
				void this.eventTrackingService.trackEvent(existingUser.id, 'login_failed');
			}
			throw new UnauthorizedException('Invalid credentials');
		}
		void this.eventTrackingService.trackEvent(user.id, 'login');
		void this.usersRepository.update(user.id, { lastLoginAt: new Date() });
		const payload = { sub: user.id, email: user.email };
		return {
			accessToken: this.jwtService.sign(payload),
			user,
		};
	}

	async register(dto: CreateUserDto, signupSource?: Record<string, string>): Promise<AuthResponse> {
		const existing = await this.usersService.findByEmailWithPassword(dto.email);
		if (existing) {
			throw new ConflictException('Email already registered');
		}

		const user = await this.usersService.create(dto);

		// When email service is not configured, auto-verify users so they aren't blocked
		const emailConfigured = this.emailService.getEmailStatus().configured;
		if (!emailConfigured) {
			this.logger.warn(`Email service not configured — auto-verifying user: ${user.email}`);
			await this.usersRepository.markEmailVerified(user.id);
			user.isEmailVerified = true;
		} else {
			// Generate and send verification token
			const verificationToken = randomBytes(32).toString('hex');
			const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

			// Hash token before storage for security (defense in depth)
			const hashedToken = hashToken(verificationToken);
			await this.usersRepository.setVerificationToken(user.id, hashedToken, expiresAt);

			try {
				const result = await this.emailService.sendVerificationEmail(user.email, verificationToken);
				if (result.sent) {
					this.logger.log(`Verification email sent to: ${user.email}`);
				} else {
					this.logger.warn(`Verification email mocked (not actually sent) for: ${user.email}`);
				}
			} catch (error) {
				this.logger.error(`Failed to send verification email to ${user.email}:`, error);
				// Don't fail registration if email fails
			}
		}

		void this.eventTrackingService.trackEvent(user.id, 'register', {
			method: 'email',
			...signupSource,
		});
		const payload = { sub: user.id, email: user.email };
		return {
			accessToken: this.jwtService.sign(payload),
			user,
		};
	}

	async getProfile(userId: string): Promise<User | null> {
		return this.usersService.findById(userId);
	}

	async createAnonymousUser(displayName: string): Promise<AuthResponse> {
		const user = await this.usersService.createAnonymous(displayName);
		const payload = { sub: user.id, email: user.email };
		return {
			// Anonymous users get a shorter-lived token (24h) to limit unchecked account accumulation
			accessToken: this.jwtService.sign(payload, { expiresIn: '24h' }),
			user,
		};
	}

	async validateGoogleUser(profile: GoogleProfile): Promise<AuthResponse> {
		// 1. Check if a user with this Google ID already exists
		const existingByGoogleId = await this.usersService.findByGoogleId(profile.googleId);
		if (existingByGoogleId) {
			const user = this.usersService.toPublicUser(existingByGoogleId);
			void this.eventTrackingService.trackEvent(user.id, 'login', { provider: 'google' });
			void this.usersRepository.update(user.id, { lastLoginAt: new Date() });
			const payload = { sub: user.id, email: user.email };
			return { accessToken: this.jwtService.sign(payload), user };
		}

		// 2. Check if a user with this email already exists (link accounts)
		const existingByEmail = await this.usersService.findByEmailWithPassword(profile.email);
		if (existingByEmail) {
			await this.usersRepository.update(existingByEmail.id, {
				googleId: profile.googleId,
				avatarUrl: existingByEmail.avatarUrl || profile.avatarUrl || undefined,
				lastLoginAt: new Date(),
			});
			// Mark email as verified when linking Google account (Google has verified it)
			await this.usersRepository.markEmailVerified(existingByEmail.id);
			const updatedUser = await this.usersRepository.findById(existingByEmail.id);
			const user = this.usersService.toPublicUser(updatedUser!);
			const payload = { sub: user.id, email: user.email };
			return { accessToken: this.jwtService.sign(payload), user };
		}

		// 3. Create a new user from Google profile
		const user = await this.usersService.createFromGoogle(profile);
		void this.eventTrackingService.trackEvent(user.id, 'register', { method: 'google' });
		const payload = { sub: user.id, email: user.email };
		return { accessToken: this.jwtService.sign(payload), user };
	}

	async requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
		const user = await this.usersService.findByEmailWithPassword(email);

		// Always return success to prevent email enumeration
		if (!user || user.isAnonymous) {
			return {
				success: true,
				message: 'If an account exists, a password reset email has been sent',
			};
		}

		// Generate secure random token
		const token = randomBytes(32).toString('hex');
		const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

		// Hash token before storage for security (defense in depth)
		const hashedToken = hashToken(token);
		await this.usersRepository.setResetToken(user.id, hashedToken, expiresAt);

		// Send password reset email
		try {
			const result = await this.emailService.sendPasswordResetEmail(user.email, token);
			if (result.sent) {
				this.logger.log(`Password reset email sent to: ${user.email}`);
			} else {
				this.logger.warn(`Password reset email mocked (not actually sent) for: ${user.email}`);
			}
		} catch (error) {
			this.logger.error(`Failed to send password reset email to ${user.email}:`, error);
			// Don't expose email sending failures to the client
			// Still return success to prevent email enumeration
		}

		return {
			success: true,
			message: 'If an account exists, a password reset email has been sent',
		};
	}

	async resetPassword(token: string, newPassword: string): Promise<AuthResponse> {
		// Hash the provided token to compare with stored hash
		const hashedToken = hashToken(token);
		const user = await this.usersRepository.findByResetToken(hashedToken);

		if (!user) {
			throw new UnauthorizedException('Invalid or expired reset token');
		}

		// Update password
		const passwordHash = await bcrypt.hash(newPassword, 10);
		await this.usersRepository.update(user.id, { passwordHash });

		// Clear the reset token
		await this.usersRepository.clearResetToken(user.id);

		// Invalidate all existing sessions so stolen JWTs cannot be reused
		await this.sessionService.endUserSessions(user.id);

		// Return auth response
		const publicUser = this.usersService.toPublicUser(user);
		const payload = { sub: publicUser.id, email: publicUser.email };
		return {
			accessToken: this.jwtService.sign(payload),
			user: publicUser,
		};
	}

	async verifyEmail(token: string): Promise<AuthResponse> {
		// Hash the provided token to compare with stored hash
		const hashedToken = hashToken(token);
		const user = await this.usersRepository.findByVerificationToken(hashedToken);

		if (!user) {
			throw new UnauthorizedException('Invalid or expired verification token');
		}

		await this.usersRepository.markEmailVerified(user.id);

		const publicUser = this.usersService.toPublicUser(user);
		const payload = { sub: publicUser.id, email: publicUser.email };
		return {
			accessToken: this.jwtService.sign(payload),
			user: { ...publicUser, isEmailVerified: true },
		};
	}

	async resendVerificationEmail(userId: string): Promise<{ success: boolean; message: string }> {
		const user = await this.usersService.findById(userId);

		if (!user) {
			throw new NotFoundException('User not found');
		}

		if (user.isEmailVerified) {
			return {
				success: true,
				message: 'Email is already verified',
			};
		}

		if (user.isAnonymous) {
			throw new BadRequestException('Cannot verify anonymous users');
		}

		const verificationToken = randomBytes(32).toString('hex');
		const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

		// Hash token before storage for security (defense in depth)
		const hashedToken = hashToken(verificationToken);
		await this.usersRepository.setVerificationToken(user.id, hashedToken, expiresAt);

		try {
			const result = await this.emailService.sendVerificationEmail(user.email, verificationToken);
			if (result.sent) {
				this.logger.log(`Verification email resent to: ${user.email}`);
			} else {
				this.logger.warn(`Verification email mocked (not actually sent) for: ${user.email}`);
			}
		} catch (error) {
			this.logger.error(`Failed to resend verification email to ${user.email}:`, error);
			throw new InternalServerErrorException('Failed to send verification email');
		}

		return {
			success: true,
			message: 'Verification email sent',
		};
	}
}
