import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import type { ParticipantInfo } from '@retro/shared-types';
import type { SocketWithAuth, SocketMapping } from '../types';

@Injectable()
export class SessionHandler {
	private retroParticipants: Map<string, Set<string>> = new Map();
	private participantInfo: Map<string, ParticipantInfo> = new Map();
	private socketToUser: Map<string, SocketMapping> = new Map();

	/**
	 * Handle client disconnect
	 */
	handleDisconnect(socketId: string, server: Server): void {
		const socketData = this.socketToUser.get(socketId);
		if (socketData) {
			const { retroId, userId } = socketData;
			this.socketToUser.delete(socketId);

			// Check if user has any other sockets in this retro
			let hasOtherSockets = false;
			for (const data of this.socketToUser.values()) {
				if (data.retroId === retroId && data.userId === userId) {
					hasOtherSockets = true;
					break;
				}
			}

			// Only emit leave event and remove from participants if no other sockets
			if (!hasOtherSockets) {
				const participants = this.retroParticipants.get(retroId);
				if (participants) {
					participants.delete(userId);
					if (participants.size === 0) {
						this.retroParticipants.delete(retroId);
					}
				}
				server.to(retroId).emit('participant:left', userId);
			}
		}
	}

	/**
	 * Handle user joining a retro
	 */
	handleJoin(
		client: SocketWithAuth,
		retroId: string,
		userId: string,
		participantInfo: ParticipantInfo,
	): void {
		void client.join(retroId);

		if (!this.retroParticipants.has(retroId)) {
			this.retroParticipants.set(retroId, new Set());
		}

		// Store participant info and socket mapping
		this.retroParticipants.get(retroId)?.add(userId);
		this.participantInfo.set(userId, participantInfo);
		this.socketToUser.set(client.id, { retroId, userId });

		// Only emit participant:joined if this is the first socket for this user
		const existingSockets = Array.from(this.socketToUser.entries()).filter(
			([socketId, data]) =>
				socketId !== client.id && data.userId === userId && data.retroId === retroId,
		);
		if (existingSockets.length === 0) {
			client.to(retroId).emit('participant:joined', participantInfo);
		}
	}

	/**
	 * Handle user leaving a retro
	 */
	handleLeave(socketId: string, retroId: string, server: Server): void {
		const socketData = this.socketToUser.get(socketId);
		if (socketData && socketData.retroId === retroId) {
			const { userId } = socketData;
			this.socketToUser.delete(socketId);

			// Check if user has other sockets in this retro
			let hasOtherSockets = false;
			for (const data of this.socketToUser.values()) {
				if (data.retroId === retroId && data.userId === userId) {
					hasOtherSockets = true;
					break;
				}
			}

			if (!hasOtherSockets) {
				const participants = this.retroParticipants.get(retroId);
				if (participants) {
					participants.delete(userId);
					if (participants.size === 0) {
						this.retroParticipants.delete(retroId);
					}
				}
				server.to(retroId).emit('participant:left', userId);
			}
		}
	}

	/**
	 * Get participants for a retrospective
	 */
	getParticipantsForRetro(retroId: string): ParticipantInfo[] {
		const participantIds = Array.from(this.retroParticipants.get(retroId) || []);
		return participantIds
			.map((id) => this.participantInfo.get(id))
			.filter((p): p is ParticipantInfo => p !== undefined);
	}

	/**
	 * Check if a socket mapping exists (for testing/migration purposes)
	 */
	hasSocketMapping(socketId: string): boolean {
		return this.socketToUser.has(socketId);
	}
}
