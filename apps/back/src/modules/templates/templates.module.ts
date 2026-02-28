import { Module } from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { TemplatesController } from './templates.controller';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
	imports: [WorkspacesModule],
	controllers: [TemplatesController],
	providers: [TemplatesService],
	exports: [TemplatesService],
})
export class TemplatesModule {}
