import { Module } from '@nestjs/common';
import { ActionItemsService } from './action-items.service';
import { ActionItemsController } from './action-items.controller';
import { RetrospectivesModule } from '../retrospectives/retrospectives.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
	imports: [RetrospectivesModule, WorkspacesModule],
	controllers: [ActionItemsController],
	providers: [ActionItemsService],
	exports: [ActionItemsService],
})
export class ActionItemsModule {}
