import { Module, forwardRef } from '@nestjs/common';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesService } from './workspaces.service';
import { WorkspaceMembersService } from './workspace-members.service';
import { UsersModule } from '../users/users.module';
import { RetrospectivesModule } from '../retrospectives/retrospectives.module';

@Module({
	imports: [UsersModule, forwardRef(() => RetrospectivesModule)],
	controllers: [WorkspacesController],
	providers: [WorkspacesService, WorkspaceMembersService],
	exports: [WorkspacesService, WorkspaceMembersService],
})
export class WorkspacesModule {}
