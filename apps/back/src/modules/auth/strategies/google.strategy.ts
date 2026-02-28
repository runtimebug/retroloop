import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';

export interface GoogleProfile {
	googleId: string;
	email: string;
	name: string;
	avatarUrl?: string;
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
	constructor(configService: ConfigService) {
		super({
			clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
			clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
			callbackURL: configService.get<string>(
				'GOOGLE_CALLBACK_URL',
				'http://localhost:3001/api/auth/google/callback',
			),
			scope: ['email', 'profile'],
		});
	}

	validate(
		_accessToken: string,
		_refreshToken: string,
		profile: {
			id: string;
			emails?: Array<{ value: string; verified?: boolean }>;
			displayName?: string;
			name?: { givenName?: string; familyName?: string };
			photos?: Array<{ value: string }>;
		},
		done: VerifyCallback,
	): void {
		const email = profile.emails?.[0]?.value;
		if (!email) {
			done(new Error('No email found in Google profile'), undefined);
			return;
		}

		const name =
			profile.displayName ||
			[profile.name?.givenName, profile.name?.familyName].filter(Boolean).join(' ') ||
			email.split('@')[0];

		const googleProfile: GoogleProfile = {
			googleId: profile.id,
			email,
			name,
			avatarUrl: profile.photos?.[0]?.value,
		};

		done(null, googleProfile);
	}
}
