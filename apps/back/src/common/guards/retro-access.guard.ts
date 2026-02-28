import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { RetrospectivesService } from '../../modules/retrospectives/retrospectives.service';
import { WorkspaceMembersService } from '../../modules/workspaces/workspace-members.service';
import { WorkspacesService } from '../../modules/workspaces/workspaces.service';

interface RequestWithUser {
	user?: { id: string; email: string };
	params: Record<string, string>;
	query: Record<string, string>;
}

@Injectable()
export class RetroAccessGuard implements CanActivate {
	constructor(
		private retrospectivesService: RetrospectivesService,
		private workspaceMembersService: WorkspaceMembersService,
		private workspacesService: WorkspacesService,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest<RequestWithUser>();
		const retroId = request.params.retroId || request.params.id || request.query.retroId;
		const userId = request.user?.id;

		if (!retroId) {
			return true; // Let other guards handle missing ID
		}

		const retro = await this.retrospectivesService.findById(retroId);

		if (!retro) {
			return true; // Let the controller handle not found
		}

		// Check if retro is public - allow access without login
		if (retro.isPublic) {
			return true;
		}

		// Check if workspace is public - allow access without login
		const workspace = await this.workspacesService.findById(retro.workspaceId);
		if (workspace?.isPublic) {
			return true;
		}

		// For private workspaces/retros, check membership if user is authenticated
		if (userId) {
			const hasAccess = await this.workspaceMembersService.isMember(userId, retro.workspaceId);
			if (hasAccess) {
				return true;
			}
		}

		// Not public and not a member - deny access
		throw new ForbiddenException('You do not have access to this retrospective');
	}
}
