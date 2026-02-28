import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import type { Vote, VoteSummary } from '@retro/shared-types';
import { VotingService } from './voting.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RetroAccessGuard } from '../../common/guards/retro-access.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';

interface RequestWithUser extends Request {
	user: { id: string; email: string };
}

@ApiTags('Votes')
@ApiCookieAuth()
@Controller('votes')
export class VotingController {
	constructor(private votingService: VotingService) {}

	@UseGuards(OptionalJwtAuthGuard, RetroAccessGuard)
	@Get('summary')
	async getVoteSummary(@Query('retroId') retroId: string): Promise<VoteSummary[]> {
		return this.votingService.getVoteSummary(retroId);
	}

	@UseGuards(JwtAuthGuard)
	@Get('me')
	async getUserVotes(
		@Query('retroId') retroId: string,
		@Request() req: RequestWithUser,
	): Promise<{ votes: Vote[]; remaining: number }> {
		const votes = await this.votingService.getUserVotes(req.user.id, retroId);
		const count = await this.votingService.getUserVoteCount(req.user.id, retroId);
		return { votes, remaining: 5 - count };
	}
}
