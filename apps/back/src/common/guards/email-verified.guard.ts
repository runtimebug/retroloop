import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UsersService } from '../../modules/users/users.service';

interface RequestWithUser {
	user?: { id: string; email: string };
}

@Injectable()
export class EmailVerifiedGuard implements CanActivate {
	constructor(private usersService: UsersService) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest<RequestWithUser>();
		const user = request.user;

		if (!user || !user.id) {
			throw new ForbiddenException('Authentication required');
		}

		const fullUser = await this.usersService.findById(user.id);

		if (!fullUser) {
			throw new ForbiddenException('User not found');
		}

		// Anonymous users are exempt from email verification
		if (fullUser.isAnonymous) {
			return true;
		}

		if (!fullUser.isEmailVerified) {
			throw new ForbiddenException(
				'Email verification required. Please check your email and verify your account.',
			);
		}

		return true;
	}
}
