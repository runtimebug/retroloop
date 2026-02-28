import {
	Controller,
	Get,
	Put,
	Delete,
	Body,
	Param,
	UseGuards,
	Request,
	NotFoundException,
	ForbiddenException,
	BadRequestException,
	Logger,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { User } from '@retro/shared-types';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UsersRepository } from '../../repositories/users.repository';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { EmailService } from '../email/email.service';
import { AdminService } from '../admin/admin.service';
import { hashToken } from '../auth/utils/token-hash.util';
import * as bcrypt from 'bcrypt';

interface RequestWithUser extends Request {
	user?: { id: string; email: string };
}

@ApiTags('Users')
@ApiCookieAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
	private readonly logger = new Logger(UsersController.name);

	constructor(
		private usersService: UsersService,
		private usersRepository: UsersRepository,
		private emailService: EmailService,
		private adminService: AdminService,
	) {}

	@Get(':id')
	async findOne(@Param('id') id: string, @Request() req: RequestWithUser): Promise<User> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		// Users can only look up their own profile
		if (req.user.id !== id) {
			throw new ForbiddenException('Can only access your own profile');
		}
		const user = await this.usersService.findById(id);
		if (!user) {
			throw new NotFoundException('User not found');
		}
		return user;
	}

	@Put(':id/profile')
	async updateProfile(
		@Param('id') id: string,
		@Body() body: { name?: string; email?: string },
		@Request() req: RequestWithUser,
	): Promise<User & { emailVerificationWarning?: string }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		// Users can only update their own profile
		if (req.user.id !== id) {
			throw new ForbiddenException('Can only update your own profile');
		}

		const user = await this.usersRepository.findById(id);
		if (!user) {
			throw new NotFoundException('User not found');
		}

		// Check if email is being changed and if it's already taken
		const isEmailChanging = body.email && body.email !== user.email;
		if (isEmailChanging) {
			const existing = await this.usersRepository.findByEmail(body.email!);
			if (existing) {
				throw new BadRequestException('Email already in use');
			}
		}

		const updateData: Record<string, unknown> = {};
		if (body.name) updateData.name = body.name;
		if (body.email) updateData.email = body.email;

		// If email changed, reset verification status and send new verification email
		let emailVerificationWarning: string | undefined;
		if (isEmailChanging) {
			updateData.isEmailVerified = false;

			const verificationToken = randomBytes(32).toString('hex');
			const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
			const hashedToken = hashToken(verificationToken);

			await this.usersRepository.setVerificationToken(id, hashedToken, expiresAt);

			try {
				await this.emailService.sendVerificationEmail(body.email!, verificationToken);
			} catch (error) {
				this.logger.error(`Failed to send verification email to ${body.email}:`, error);
				emailVerificationWarning = 'Verification email could not be sent. Please try again later.';
			}
		}

		const updated = await this.usersRepository.update(id, updateData);

		if (!updated) {
			throw new NotFoundException('User not found');
		}

		const publicUser = this.usersService.toPublicUser(updated);
		return emailVerificationWarning ? { ...publicUser, emailVerificationWarning } : publicUser;
	}

	@Get(':id/export')
	async exportData(@Param('id') id: string, @Request() req: RequestWithUser) {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		if (req.user.id !== id) {
			throw new ForbiddenException('Can only export your own data');
		}
		return this.adminService.getGdprExport(id);
	}

	@Put(':id/password')
	async changePassword(
		@Param('id') id: string,
		@Body() body: { currentPassword: string; newPassword: string },
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		// Users can only change their own password
		if (req.user.id !== id) {
			throw new ForbiddenException('Can only change your own password');
		}

		const user = await this.usersRepository.findById(id);
		if (!user) {
			throw new NotFoundException('User not found');
		}

		// Verify current password (Google-only accounts have no password)
		if (!user.passwordHash) {
			throw new BadRequestException(
				'This account uses Google sign-in and has no password to change',
			);
		}
		const isPasswordValid = await bcrypt.compare(body.currentPassword, user.passwordHash);
		if (!isPasswordValid) {
			throw new BadRequestException('Current password is incorrect');
		}

		// Hash new password
		const newPasswordHash = await bcrypt.hash(body.newPassword, 10);
		await this.usersRepository.update(id, { passwordHash: newPasswordHash });

		return { success: true };
	}

	@Delete(':id')
	async deleteAccount(
		@Param('id') id: string,
		@Body() body: { password: string },
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean }> {
		if (!req.user) {
			throw new ForbiddenException('Authentication required');
		}
		if (req.user.id !== id) {
			throw new ForbiddenException('Can only delete your own account');
		}

		const user = await this.usersRepository.findById(id);
		if (!user) {
			throw new NotFoundException('User not found');
		}

		// Verify password (Google-only accounts verified by OAuth)
		if (user.passwordHash) {
			if (!body.password) {
				throw new BadRequestException('Password is required to delete your account');
			}
			const isPasswordValid = await bcrypt.compare(body.password, user.passwordHash);
			if (!isPasswordValid) {
				throw new BadRequestException('Password is incorrect');
			}
		}

		// Cascading deletion handled by FK constraints
		const deleted = await this.usersRepository.delete(id);
		if (!deleted) {
			throw new NotFoundException('User not found');
		}

		this.logger.log(`User ${id} (${user.email}) deleted their account`);

		return { success: true };
	}
}
