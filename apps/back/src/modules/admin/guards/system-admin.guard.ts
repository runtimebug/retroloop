import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UsersRepository } from '../../../repositories/users.repository';

interface RequestWithUser {
	user?: { id: string; email: string };
}

@Injectable()
export class SystemAdminGuard implements CanActivate {
	constructor(private usersRepository: UsersRepository) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest<RequestWithUser>();
		const user = request.user;

		if (!user || !user.id) {
			throw new ForbiddenException('Authentication required');
		}

		// Query DB for fresh admin status (not JWT claim — avoids stale tokens)
		const fullUser = await this.usersRepository.findById(user.id);

		if (!fullUser) {
			throw new ForbiddenException('User not found');
		}

		if (!fullUser.isSystemAdmin) {
			throw new ForbiddenException('System admin access required');
		}

		return true;
	}
}
