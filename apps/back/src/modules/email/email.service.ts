import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Mailgun from 'mailgun.js';
import FormData from 'form-data';

export interface EmailOptions {
	to: string;
	subject: string;
	html: string;
	text?: string;
	from?: string;
}

export interface EmailResult {
	sent: boolean;
}

export interface EmailStatus {
	/** Whether Mailgun is configured (API key and domain are present). */
	configured: boolean;
	/** Whether the domain verification succeeded on init. Null when not yet checked. */
	healthy: boolean | null;
	/** Human-readable error from the last failed check, or null when healthy. */
	error: string | null;
	/** ISO timestamp of the last verification attempt, or null when not yet attempted. */
	lastCheckedAt: string | null;
}

@Injectable()
export class EmailService {
	private readonly logger = new Logger(EmailService.name);
	private mg: ReturnType<Mailgun['client']> | null = null;
	private readonly fromAddress: string;
	private readonly domain: string;

	private emailStatus: EmailStatus = {
		configured: false,
		healthy: null,
		error: null,
		lastCheckedAt: null,
	};

	constructor(private readonly configService: ConfigService) {
		this.fromAddress = this.configService.get<string>('EMAIL_FROM', 'noreply@retro.local');
		this.domain = this.configService.get<string>('MAILGUN_DOMAIN', '');
		void this.initializeClient();
	}

	getEmailStatus(): EmailStatus {
		return { ...this.emailStatus };
	}

	private async initializeClient(): Promise<void> {
		const apiKey = this.configService.get<string>('MAILGUN_API_KEY');

		if (!apiKey || !this.domain) {
			this.emailStatus = {
				configured: false,
				healthy: null,
				error: null,
				lastCheckedAt: null,
			};
			this.logger.warn(
				'Mailgun configuration incomplete. Email service will log emails instead of sending them. ' +
					'Set MAILGUN_API_KEY and MAILGUN_DOMAIN environment variables.',
			);
			return;
		}

		this.emailStatus = { ...this.emailStatus, configured: true };

		const useEuHost = this.configService.get<string>('MAILGUN_EU_HOST', 'false') === 'true';

		const mailgun = new Mailgun(FormData);
		this.mg = mailgun.client({
			username: 'api',
			key: apiKey,
			...(useEuHost ? { url: 'https://api.eu.mailgun.net' } : {}),
		});

		await this.verifyDomain();
	}

	private async verifyDomain(): Promise<void> {
		if (!this.mg) return;

		const checkedAt = new Date().toISOString();

		try {
			await this.mg.domains.get(this.domain);
			this.emailStatus = {
				configured: true,
				healthy: true,
				error: null,
				lastCheckedAt: checkedAt,
			};
			this.logger.log(`Mailgun domain '${this.domain}' verified successfully`);
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Unknown Mailgun error';
			this.emailStatus = {
				configured: true,
				healthy: false,
				error: message,
				lastCheckedAt: checkedAt,
			};
			this.logger.warn(
				`Mailgun domain verification failed — API key or domain may be invalid: ${message}`,
			);
		}
	}

	async sendEmail(options: EmailOptions): Promise<EmailResult> {
		if (!this.mg) {
			const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');

			if (nodeEnv === 'production') {
				this.logger.error(
					'Email service is not configured in production. Email cannot be sent. ' +
						'Set MAILGUN_API_KEY and MAILGUN_DOMAIN environment variables.',
				);
				throw new Error('Email service is not configured. Cannot send email in production mode.');
			}

			this.logger.warn(
				`[EMAIL MOCK] Email service not configured. Would send email to: ${options.to}`,
			);
			this.logger.warn(`[EMAIL MOCK] Subject: ${options.subject}`);
			this.logger.warn(`[EMAIL MOCK] HTML content length: ${options.html.length} characters`);
			return { sent: false };
		}

		try {
			await this.mg.messages.create(this.domain, {
				from: options.from || this.fromAddress,
				to: [options.to],
				subject: options.subject,
				html: options.html,
				text: options.text,
			});
			this.logger.log(`Email sent successfully to: ${options.to}`);
			return { sent: true };
		} catch (error) {
			this.logger.error(`Failed to send email to ${options.to}:`, error);
			throw error;
		}
	}

	async sendPasswordResetEmail(email: string, resetToken: string): Promise<EmailResult> {
		const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
		const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

		const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .header h1 { color: white; margin: 0; font-size: 24px; }
        .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .button:hover { background: #5568d3; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #6b7280; }
        .link { color: #667eea; word-break: break-all; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔒 Reset Your Password</h1>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p>We received a request to reset your password for your RetroLoop account. Click the button below to set a new password:</p>
            <p style="text-align: center;">
                <a href="${resetUrl}" class="button">Reset Password</a>
            </p>
            <p>Or copy and paste this link into your browser:</p>
            <p><a href="${resetUrl}" class="link">${resetUrl}</a></p>
            <p>This link will expire in 1 hour for security reasons.</p>
            <p>If you didn't request this password reset, you can safely ignore this email. Your password will remain unchanged.</p>
        </div>
        <div class="footer">
            <p>RetroLoop - Collaborative Sprint Retrospectives</p>
            <p>This is an automated email. Please do not reply.</p>
        </div>
    </div>
</body>
</html>
`;

		const text = `
Reset Your Password

Hello,

We received a request to reset your password for your RetroLoop account.

Click the link below to set a new password:
${resetUrl}

This link will expire in 1 hour for security reasons.

If you didn't request this password reset, you can safely ignore this email. Your password will remain unchanged.

---
RetroLoop - Collaborative Sprint Retrospectives
This is an automated email. Please do not reply.
`;

		return this.sendEmail({
			to: email,
			subject: 'Reset your RetroLoop password',
			html,
			text,
		});
	}

	async sendVerificationEmail(email: string, verificationToken: string): Promise<EmailResult> {
		const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
		const verifyUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;

		const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .header h1 { color: white; margin: 0; font-size: 24px; }
        .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .button:hover { background: #5568d3; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #6b7280; }
        .link { color: #667eea; word-break: break-all; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>✉️ Welcome to RetroLoop!</h1>
        </div>
        <div class="content">
            <p>Hello,</p>
            <p>Thank you for creating an account with RetroLoop. Please verify your email address to get started:</p>
            <p style="text-align: center;">
                <a href="${verifyUrl}" class="button">Verify Email Address</a>
            </p>
            <p>Or copy and paste this link into your browser:</p>
            <p><a href="${verifyUrl}" class="link">${verifyUrl}</a></p>
            <p>This link will expire in 24 hours.</p>
            <p>If you didn't create this account, you can safely ignore this email.</p>
        </div>
        <div class="footer">
            <p>RetroLoop - Collaborative Sprint Retrospectives</p>
            <p>This is an automated email. Please do not reply.</p>
        </div>
    </div>
</body>
</html>
`;

		const text = `
Welcome to RetroLoop!

Hello,

Thank you for creating an account with RetroLoop. Please verify your email address to get started.

Click the link below to verify your email:
${verifyUrl}

This link will expire in 24 hours.

If you didn't create this account, you can safely ignore this email.

---
RetroLoop - Collaborative Sprint Retrospectives
This is an automated email. Please do not reply.
`;

		return this.sendEmail({
			to: email,
			subject: 'Verify your RetroLoop email address',
			html,
			text,
		});
	}
}
