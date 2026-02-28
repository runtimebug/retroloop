import {
	WebSocketGateway,
	WebSocketServer,
	SubscribeMessage,
	OnGatewayConnection,
	OnGatewayDisconnect,
	ConnectedSocket,
	MessageBody,
	WsException,
} from '@nestjs/websockets';
import { UseGuards, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { Server } from 'socket.io';
import type {
	ClientToServerEvents,
	ServerToClientEvents,
	ParticipantInfo,
} from '@retro/shared-types';
import { ActionItemStatus } from '@retro/shared-types';
import { WsJwtGuard } from './guards/ws-jwt.guard';
import { WsRateLimitGuard } from './guards/ws-rate-limit.guard';
import { RetrospectivesService } from '../modules/retrospectives/retrospectives.service';
import { WorkspaceMembersService } from '../modules/workspaces/workspace-members.service';
import { UsersService } from '../modules/users/users.service';
import { WorkspacesService } from '../modules/workspaces/workspaces.service';
import {
	SessionHandler,
	CardHandler,
	VoteHandler,
	ReactionHandler,
	TimerHandler,
	ColumnHandler,
	ActionItemHandler,
} from './handlers';
import type { SocketWithAuth } from './types';
import { wsMetricsStore } from '../modules/metrics/ws-metrics.store';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

// NOTE (L6): The CORS origin is read from process.env at class decoration time, before
// ConfigService/Joi validation runs. This is a Node.js/NestJS constraint: decorators are
// evaluated when the module is parsed, so ConfigService is not yet available here.
// Mitigation: the fallback default ('http://localhost:3000') ensures safe startup in dev;
// Joi validation in AppModule will throw at bootstrap if FRONTEND_URL is missing or
// malformed in production, preventing a misconfigured server from accepting connections.
// The validated value is logged in onModuleInit() via ConfigService for observability.
@WebSocketGateway({
	cors: {
		origin: process.env.FRONTEND_URL || 'http://localhost:3000',
		credentials: true,
	},
})
@UseGuards(WsJwtGuard, WsRateLimitGuard)
export class RetroGateway
	implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
	@WebSocketServer()
	server!: TypedServer;

	private readonly logger = new Logger(RetroGateway.name);
	private cleanupInterval?: NodeJS.Timeout;

	constructor(
		private readonly configService: ConfigService,
		private readonly retrospectivesService: RetrospectivesService,
		private readonly workspaceMembersService: WorkspaceMembersService,
		private readonly usersService: UsersService,
		private readonly workspacesService: WorkspacesService,
		private readonly wsRateLimitGuard: WsRateLimitGuard,
		// Focused handlers for specific domains
		private readonly sessionHandler: SessionHandler,
		private readonly cardHandler: CardHandler,
		private readonly voteHandler: VoteHandler,
		private readonly reactionHandler: ReactionHandler,
		private readonly timerHandler: TimerHandler,
		private readonly columnHandler: ColumnHandler,
		private readonly actionItemHandler: ActionItemHandler,
	) {}

	/**
	 * Initialize gateway and reconstruct active timers from database
	 */
	async onModuleInit(): Promise<void> {
		// CORS is configured in the @WebSocketGateway decorator
		const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
		this.logger.log(`WebSocket configured for origin: ${frontendUrl}`);

		// Set up periodic cleanup for in-memory rate limit store
		this.cleanupInterval = setInterval(
			() => {
				this.wsRateLimitGuard.cleanupMemoryStore();
			},
			5 * 60 * 1000, // Run cleanup every 5 minutes
		);
		this.logger.log('Rate limit memory store cleanup scheduled (every 5 minutes)');

		// Reconstruct active timers from the database.
		// This ensures timers survive server restarts and deployments.
		await this.timerHandler.reconstructTimersFromDatabase(this.server);
	}

	/**
	 * Clean up on module destroy: disconnect all clients gracefully
	 */
	onModuleDestroy(): void {
		this.logger.log('Shutting down WebSocket gateway...');

		// Clear cleanup interval if it exists
		if (this.cleanupInterval) {
			clearInterval(this.cleanupInterval);
			this.logger.log('Rate limit cleanup interval cleared');
		}

		this.server.disconnectSockets(true);
	}

	handleConnection(client: SocketWithAuth): void {
		this.logger.log(`Client connected: ${client.id}`);
		this.updateWsMetrics();
	}

	handleDisconnect(client: SocketWithAuth): void {
		this.logger.log(`Client disconnected: ${client.id}`);
		this.sessionHandler.handleDisconnect(client.id, this.server);
		this.updateWsMetrics();
	}

	/**
	 * Update the shared WebSocket metrics store with current server stats.
	 * The MetricsService reads from this store when Prometheus scrapes /metrics.
	 */
	private updateWsMetrics(): void {
		try {
			const sockets = this.server.engine?.clientsCount ?? 0;
			const rooms = this.server.sockets?.adapter?.rooms;
			let retroRooms = 0;
			let participants = 0;

			if (rooms) {
				for (const [name, members] of rooms) {
					// Retro rooms are prefixed with the retro UUID format
					// Skip socket-id rooms (each socket auto-joins a room with its own id)
					if (!this.server.sockets.sockets.has(name)) {
						retroRooms++;
						participants += members.size;
					}
				}
			}

			wsMetricsStore.connections = sockets;
			wsMetricsStore.rooms = retroRooms;
			wsMetricsStore.participantsInSessions = participants;
		} catch {
			// Don't let metrics collection errors affect the gateway
		}
	}

	// ==================== Session Management ====================

	@SubscribeMessage('retro:join')
	async handleJoinRetro(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() retroId: string,
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		// Step 1: fetch the retro first — subsequent queries depend on retro.workspaceId
		const retro = await this.retrospectivesService.findById(retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		// Step 2: fetch all remaining data in parallel — none depend on each other
		const userId = client.user.id;
		const [workspace, isMember, user, membership] = await Promise.all([
			this.workspacesService.findById(retro.workspaceId),
			this.workspaceMembersService.isMember(userId, retro.workspaceId),
			this.usersService.findById(userId),
			this.workspaceMembersService.findMembership(userId, retro.workspaceId),
		]);

		// Check if workspace or retro is public - allow access
		const isPublicAccess = workspace?.isPublic || retro.isPublic;

		if (!isPublicAccess) {
			// For private workspaces, check membership (already fetched above)
			if (!isMember) {
				throw new WsException('Access denied');
			}
		}

		const participantInfo: ParticipantInfo = {
			userId: client.user.id,
			name: user?.name || 'Unknown',
			avatarUrl: user?.avatarUrl,
			role: membership?.role || 'participant',
			isOnline: true,
		};

		this.sessionHandler.handleJoin(client, retroId, client.user.id, participantInfo);

		// Get participants list
		const participants = this.sessionHandler.getParticipantsForRetro(retroId);

		this.server.to(client.id).emit('retro:joined', {
			retro,
			participants,
		});
		this.updateWsMetrics();
	}

	@SubscribeMessage('retro:leave')
	handleLeaveRetro(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() retroId: string,
	): void {
		void client.leave(retroId);
		this.sessionHandler.handleLeave(client.id, retroId, this.server);
		this.updateWsMetrics();
	}

	// ==================== Card Operations ====================

	@SubscribeMessage('card:create')
	async handleCreateCard(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { content: string; columnId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.cardHandler.handleCreateCard(client.user.id, data, this.server);
	}

	@SubscribeMessage('card:update')
	async handleUpdateCard(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; content?: string; retroId: string; version: number },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.cardHandler.handleUpdateCard(client.user.id, data, this.server);
	}

	@SubscribeMessage('card:delete')
	async handleDeleteCard(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.cardHandler.handleDeleteCard(client.user.id, data, this.server);
	}

	@SubscribeMessage('card:move')
	async handleMoveCard(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; columnId: string; order: number; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.cardHandler.handleMoveCard(client.user.id, data, this.server);
	}

	@SubscribeMessage('card:group')
	async handleGroupCards(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; targetCardId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.cardHandler.handleGroupCards(client.user.id, data, this.server);
	}

	@SubscribeMessage('card:ungroup')
	async handleUngroupCard(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.cardHandler.handleUngroupCard(client.user.id, data, this.server);
	}

	// ==================== Column Operations ====================

	@SubscribeMessage('column:update')
	async handleUpdateColumn(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { columnId: string; title: string; description?: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.columnHandler.handleUpdateColumn(client.user.id, data, this.server);
	}

	@SubscribeMessage('column:reorder')
	async handleReorderColumn(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { columnId: string; newOrder: number; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		// Authorization is now handled in the column handler
		await this.columnHandler.handleReorderColumn(client.user.id, data, this.server);
	}

	// ==================== Voting Operations ====================

	@SubscribeMessage('vote:add')
	async handleAddVote(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.voteHandler.handleAddVote(client.user.id, data, this.server);
	}

	@SubscribeMessage('vote:remove')
	async handleRemoveVote(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.voteHandler.handleRemoveVote(client.user.id, data, this.server);
	}

	// ==================== Reaction Operations ====================

	@SubscribeMessage('reaction:add')
	async handleAddReaction(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; emoji: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.reactionHandler.handleAddReaction(client.user.id, data, this.server);
	}

	@SubscribeMessage('reaction:remove')
	async handleRemoveReaction(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { cardId: string; emoji: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.reactionHandler.handleRemoveReaction(client.user.id, data, this.server);
	}

	// ==================== Timer Management ====================

	@SubscribeMessage('timer:start')
	async handleTimerStart(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { retroId: string; duration: number },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.timerHandler.handleTimerStart(client.user.id, data, this.server);
	}

	@SubscribeMessage('timer:pause')
	async handleTimerPause(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.timerHandler.handleTimerPause(client.user.id, data, this.server);
	}

	@SubscribeMessage('timer:resume')
	async handleTimerResume(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.timerHandler.handleTimerResume(client.user.id, data, this.server);
	}

	@SubscribeMessage('timer:stop')
	async handleTimerStop(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.timerHandler.handleTimerStop(client.user.id, data, this.server);
	}

	// ==================== Action Item Operations ====================

	@SubscribeMessage('action-item:create')
	async handleCreateActionItem(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody()
		data: {
			content: string;
			retroId: string;
			workspaceId: string;
			cardId?: string;
			assigneeId?: string;
			dueDate?: string;
		},
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.actionItemHandler.handleCreateActionItem(client.user.id, data, this.server);
	}

	@SubscribeMessage('action-item:update')
	async handleUpdateActionItem(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody()
		data: {
			actionItemId: string;
			retroId: string;
			content?: string;
			assigneeId?: string | null;
			status?: ActionItemStatus;
			dueDate?: string | null;
		},
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.actionItemHandler.handleUpdateActionItem(client.user.id, data, this.server);
	}

	@SubscribeMessage('action-item:delete')
	async handleDeleteActionItem(
		@ConnectedSocket() client: SocketWithAuth,
		@MessageBody() data: { actionItemId: string; retroId: string },
	): Promise<void> {
		if (!client.user) {
			throw new WsException('User not authenticated');
		}

		await this.actionItemHandler.handleDeleteActionItem(client.user.id, data, this.server);
	}

	// ==================== Event Handlers ====================

	// Handle workspace visibility change events
	@OnEvent('workspace.visibility.changed')
	async handleWorkspaceVisibilityChanged(payload: {
		workspaceId: string;
		isPublic: boolean;
	}): Promise<void> {
		// Get only retrospective IDs (lightweight query to avoid loading full objects)
		const retroIds = await this.retrospectivesService.findIdsByWorkspace(payload.workspaceId);

		// Emit to all connected clients in these retros
		for (const retroId of retroIds) {
			this.server.to(retroId).emit('workspace:visibility_changed', {
				workspaceId: payload.workspaceId,
				isPublic: payload.isPublic,
			});
		}

		// When workspace becomes private, evict non-member users from retro rooms
		if (!payload.isPublic) {
			await this.evictNonMembersFromWorkspaceRetros(payload.workspaceId, retroIds);
		}
	}

	/**
	 * Evict users who are not workspace members from retro rooms.
	 * Retros that are individually public are exempt — those users keep access.
	 */
	private async evictNonMembersFromWorkspaceRetros(
		workspaceId: string,
		retroIds: string[],
	): Promise<void> {
		for (const retroId of retroIds) {
			const retro = await this.retrospectivesService.findById(retroId);

			// Skip retros that grant access independently of workspace visibility
			if (retro?.isPublic) {
				this.logger.log(`Skipping eviction for retro ${retroId} (isPublic=${retro.isPublic})`);
				continue;
			}

			const sockets = await this.server.in(retroId).fetchSockets();

			for (const socket of sockets) {
				const userId = (socket as unknown as SocketWithAuth).user?.id;

				if (!userId) {
					// Unauthenticated socket — evict
					socket.emit('retro:access_revoked', {
						reason: 'Workspace is now private and you are not a member.',
					});
					void socket.leave(retroId);
					this.logger.log(`Evicted unauthenticated socket ${socket.id} from retro ${retroId}`);
					continue;
				}

				const isMember = await this.workspaceMembersService.isMember(userId, workspaceId);

				if (!isMember) {
					socket.emit('retro:access_revoked', {
						reason: 'Workspace is now private and you are not a member.',
					});
					void socket.leave(retroId);
					this.logger.log(
						`Evicted user ${userId} (socket ${socket.id}) from retro ${retroId} — not a workspace member`,
					);
				}
			}
		}
	}
}
