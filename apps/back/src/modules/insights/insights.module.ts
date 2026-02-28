import { Module } from '@nestjs/common';
import { InsightsService } from './insights.service';
import { InsightsController } from './insights.controller';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
	imports: [WorkspacesModule],
	providers: [InsightsService],
	controllers: [InsightsController],
	exports: [InsightsService],
})
export class InsightsModule {}
