import { Injectable } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { RetrospectivesService } from '../modules/retrospectives/retrospectives.service';
import { WorkspaceMembersService } from '../modules/workspaces/workspace-members.service';
import { WorkspacesService } from '../modules/workspaces/workspaces.service';

/**
 * Service to handle WebSocket event authorization
 * Ensures users have access to retros they're trying to interact with
 */
@Injectable()
export class WsAuthorizationService {
	constructor(
		private readonly retrospectivesService: RetrospectivesService,
		private readonly workspaceMembersService: WorkspaceMembersService,
		private readonly workspacesService: WorkspacesService,
	) {}

	/**
	 * Verify that a user has access to a specific retrospective
	 * Throws WsException if access is denied
	 *
	 * @param userId - The ID of the user attempting access
	 * @param retroId - The ID of the retrospective being accessed
	 * @throws WsException if retro not found or access denied
	 */
	async verifyRetroAccess(userId: string, retroId: string): Promise<void> {
		const retro = await this.retrospectivesService.findById(retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		// Check if workspace or retro is public - allow access
		const workspace = await this.workspacesService.findById(retro.workspaceId);
		const isPublicAccess = workspace?.isPublic || retro.isPublic;

		if (!isPublicAccess) {
			// For private workspaces, check membership
			const hasAccess = await this.workspaceMembersService.isMember(userId, retro.workspaceId);
			if (!hasAccess) {
				throw new WsException('Access denied: You do not have access to this retrospective');
			}
		}
	}

	/**
	 * Verify that a user is the facilitator of a specific retrospective
	 * Throws WsException if user is not the facilitator
	 *
	 * @param userId - The ID of the user
	 * @param retroId - The ID of the retrospective
	 * @throws WsException if not facilitator
	 */
	async verifyFacilitator(userId: string, retroId: string): Promise<void> {
		const retro = await this.retrospectivesService.findById(retroId);
		if (!retro) {
			throw new WsException('Retrospective not found');
		}

		if (retro.facilitatorId !== userId) {
			throw new WsException('Access denied: Only facilitators can perform this action');
		}
	}
}
