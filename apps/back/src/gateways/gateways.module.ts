import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RetroGateway } from './retro.gateway';
import { RetrospectivesModule } from '../modules/retrospectives/retrospectives.module';
import { CardsModule } from '../modules/cards/cards.module';
import { VotingModule } from '../modules/voting/voting.module';
import { ReactionsModule } from '../modules/reactions/reactions.module';
import { ActionItemsModule } from '../modules/action-items/action-items.module';
import { WorkspacesModule } from '../modules/workspaces/workspaces.module';
import { UsersModule } from '../modules/users/users.module';
import { BoardsModule } from '../modules/boards/boards.module';
import {
	SessionHandler,
	CardHandler,
	VoteHandler,
	ReactionHandler,
	TimerHandler,
	ColumnHandler,
	ActionItemHandler,
} from './handlers';
import { WsAuthorizationService } from './ws-authorization.service';
import { WsRateLimitGuard } from './guards/ws-rate-limit.guard';

@Module({
	imports: [
		JwtModule.registerAsync({
			useFactory: (configService: ConfigService) => ({
				secret: configService.get<string>('JWT_SECRET'),
				signOptions: { expiresIn: '7d' },
			}),
			inject: [ConfigService],
		}),
		RetrospectivesModule,
		CardsModule,
		VotingModule,
		ReactionsModule,
		ActionItemsModule,
		WorkspacesModule,
		UsersModule,
		BoardsModule,
	],
	providers: [
		// WebSocket Gateway
		RetroGateway,
		// Guards
		WsRateLimitGuard,
		// Authorization service for WebSocket events
		WsAuthorizationService,
		// Focused handlers for specific domains
		SessionHandler,
		CardHandler,
		VoteHandler,
		ReactionHandler,
		TimerHandler,
		ColumnHandler,
		ActionItemHandler,
	],
})
export class GatewaysModule {}
