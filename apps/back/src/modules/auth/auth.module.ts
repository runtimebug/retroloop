import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { UsersModule } from '../users/users.module';
import { RetrospectivesModule } from '../retrospectives/retrospectives.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { EmailModule } from '../email/email.module';

@Module({
	imports: [
		UsersModule,
		forwardRef(() => RetrospectivesModule),
		WorkspacesModule,
		EmailModule,
		PassportModule,
		JwtModule.registerAsync({
			imports: [ConfigModule],
			useFactory: (configService: ConfigService) => ({
				secret: configService.getOrThrow<string>('JWT_SECRET'),
				signOptions: { expiresIn: '7d' },
			}),
			inject: [ConfigService],
		}),
	],
	controllers: [AuthController],
	providers: [
		AuthService,
		SessionService,
		JwtStrategy,
		LocalStrategy,
		{
			provide: GoogleStrategy,
			useFactory: (configService: ConfigService) => {
				const clientId = configService.get<string>('GOOGLE_CLIENT_ID');
				if (!clientId) {
					return null;
				}
				return new GoogleStrategy(configService);
			},
			inject: [ConfigService],
		},
	],
	exports: [AuthService, SessionService],
})
export class AuthModule {}
