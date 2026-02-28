import type { Socket } from 'socket.io';
import type { ParticipantInfo } from '@retro/shared-types';

export interface SocketWithAuth extends Socket {
	user?: { id: string; email: string };
}

export interface SocketMapping {
	retroId: string;
	userId: string;
}

export interface ParticipantState {
	participants: Map<string, Set<string>>;
	participantInfo: Map<string, ParticipantInfo>;
	socketToUser: Map<string, SocketMapping>;
	activeTimers: Map<string, NodeJS.Timeout>;
}

export interface JoinData {
	retroId: string;
	userId: string;
	participantInfo: ParticipantInfo;
}

export interface LeaveData {
	retroId: string;
	userId: string;
	socketId: string;
}
