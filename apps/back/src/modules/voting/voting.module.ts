import { Module } from '@nestjs/common';
import { VotingController } from './voting.controller';
import { VotingService } from './voting.service';
import { RetrospectivesModule } from '../retrospectives/retrospectives.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
	imports: [RetrospectivesModule, WorkspacesModule],
	controllers: [VotingController],
	providers: [VotingService],
	exports: [VotingService],
})
export class VotingModule {}
