import {
	Controller,
	Post,
	Body,
	Get,
	UseGuards,
	Request,
	BadRequestException,
	Res,
	Logger,
	Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import type { CreateUserDto, LoginDto, AuthResponse, User } from '@retro/shared-types';
import type { Request as ExpressRequest, Response } from 'express';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import type { GoogleProfile } from './strategies/google.strategy';
import { RetrospectivesService } from '../retrospectives/retrospectives.service';
import { WorkspacesService } from '../workspaces/workspaces.service';

interface RequestWithUser extends Request {
	user: { id: string; email: string };
}

interface AnonymousLoginDto {
	displayName: string;
	retroId: string;
}

const AUTH_COOKIE_NAME = 'auth_token';

interface RequestWithGoogleUser extends Request {
	user: GoogleProfile;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
	private readonly logger = new Logger(AuthController.name);
	private readonly frontendUrl: string;

	constructor(
		private authService: AuthService,
		private sessionService: SessionService,
		private retrospectivesService: RetrospectivesService,
		private workspacesService: WorkspacesService,
		private configService: ConfigService,
	) {
		this.frontendUrl = configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
	}

	/**
	 * Get cookie options with secure-by-default approach.
	 * Only sets secure=false in explicit development mode.
	 */
	private getCookieOptions() {
		const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
		return {
			httpOnly: true,
			secure: nodeEnv !== 'development',
			sameSite: 'strict' as const,
			maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
		};
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } }) // 5 attempts per minute
	@Post('register')
	async register(
		@Body()
		dto: CreateUserDto & {
			source?: string;
			utm_source?: string;
			utm_medium?: string;
			utm_campaign?: string;
		},
		@Query('source') querySource: string | undefined,
		@Res({ passthrough: true }) res: Response,
	): Promise<AuthResponse> {
		const signupSource: Record<string, string> = {};
		const source = dto.source ?? querySource;
		if (source) signupSource.source = source.slice(0, 100);
		if (dto.utm_source) signupSource.utm_source = dto.utm_source.slice(0, 100);
		if (dto.utm_medium) signupSource.utm_medium = dto.utm_medium.slice(0, 100);
		if (dto.utm_campaign) signupSource.utm_campaign = dto.utm_campaign.slice(0, 100);

		const result = await this.authService.register(
			dto,
			Object.keys(signupSource).length > 0 ? signupSource : undefined,
		);
		res.cookie(AUTH_COOKIE_NAME, result.accessToken, this.getCookieOptions());
		return result;
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } }) // 5 attempts per minute
	@Post('login')
	async login(
		@Body() dto: LoginDto,
		@Request() req: ExpressRequest,
		@Res({ passthrough: true }) res: Response,
	): Promise<AuthResponse> {
		const result = await this.authService.login(dto);
		res.cookie(AUTH_COOKIE_NAME, result.accessToken, this.getCookieOptions());
		const ip = (req.headers['x-forwarded-for'] as string | undefined) ?? req.ip;
		const userAgent = req.headers['user-agent'];
		void this.sessionService.createSession(result.user.id, ip, userAgent);
		return result;
	}

	@Throttle({ default: { ttl: 60000, limit: 10 } }) // 10 attempts per minute
	@Post('anonymous')
	async loginAnonymous(
		@Body() dto: AnonymousLoginDto,
		@Res({ passthrough: true }) res: Response,
	): Promise<AuthResponse> {
		const retro = await this.retrospectivesService.findById(dto.retroId);
		if (!retro) {
			throw new BadRequestException('Retrospective not found');
		}

		// Allow anonymous access if retrospective or workspace is public
		const workspace = await this.workspacesService.findById(retro.workspaceId);
		if (retro.isPublic || workspace?.isPublic) {
			const result = await this.authService.createAnonymousUser(dto.displayName);
			res.cookie(AUTH_COOKIE_NAME, result.accessToken, this.getCookieOptions());
			return result;
		}

		throw new BadRequestException('This retrospective requires authentication');
	}

	@ApiCookieAuth()
	@UseGuards(JwtAuthGuard)
	@Get('me')
	async getProfile(@Request() req: RequestWithUser): Promise<User | null> {
		return this.authService.getProfile(req.user.id);
	}

	@Throttle({ default: { ttl: 60000, limit: 3 } }) // 3 attempts per minute
	@Post('forgot-password')
	async forgotPassword(
		@Body() body: { email: string },
	): Promise<{ success: boolean; message: string }> {
		return this.authService.requestPasswordReset(body.email);
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } }) // 5 attempts per minute
	@Post('reset-password')
	async resetPassword(
		@Body() body: { token: string; password: string },
		@Res({ passthrough: true }) res: Response,
	): Promise<AuthResponse> {
		const result = await this.authService.resetPassword(body.token, body.password);
		res.cookie(AUTH_COOKIE_NAME, result.accessToken, this.getCookieOptions());
		return result;
	}

	@Throttle({ default: { ttl: 60000, limit: 5 } }) // 5 attempts per minute
	@Post('verify-email')
	async verifyEmail(
		@Body() body: { token: string },
		@Res({ passthrough: true }) res: Response,
	): Promise<AuthResponse> {
		const result = await this.authService.verifyEmail(body.token);
		res.cookie(AUTH_COOKIE_NAME, result.accessToken, this.getCookieOptions());
		return result;
	}

	@ApiCookieAuth()
	@UseGuards(JwtAuthGuard)
	@Throttle({ default: { ttl: 600000, limit: 3 } }) // 3 attempts per 10 minutes
	@Post('resend-verification')
	async resendVerification(
		@Request() req: RequestWithUser,
	): Promise<{ success: boolean; message: string }> {
		return this.authService.resendVerificationEmail(req.user.id);
	}

	@UseGuards(GoogleAuthGuard)
	@Get('google')
	googleAuth(): void {
		// Guard redirects to Google
	}

	@UseGuards(GoogleAuthGuard)
	@Get('google/callback')
	async googleAuthCallback(
		@Request() req: RequestWithGoogleUser,
		@Res() res: Response,
	): Promise<void> {
		try {
			const result = await this.authService.validateGoogleUser(req.user);
			res.cookie(AUTH_COOKIE_NAME, result.accessToken, this.getCookieOptions());
			const expressReq = req as unknown as ExpressRequest;
			const ip = (expressReq.headers['x-forwarded-for'] as string | undefined) ?? expressReq.ip;
			const userAgent = expressReq.headers['user-agent'];
			void this.sessionService.createSession(result.user.id, ip, userAgent);
			res.redirect(`${this.frontendUrl}/dashboard`);
		} catch (error) {
			this.logger.error('Google OAuth callback failed:', error);
			res.redirect(`${this.frontendUrl}/login?error=google_auth_failed`);
		}
	}

	@ApiCookieAuth()
	@UseGuards(JwtAuthGuard)
	@Post('logout')
	logout(
		@Request() req: RequestWithUser,
		@Res({ passthrough: true }) res: Response,
	): { success: boolean } {
		res.clearCookie(AUTH_COOKIE_NAME);
		void this.sessionService.endUserSessions(req.user.id);
		return { success: true };
	}
}
