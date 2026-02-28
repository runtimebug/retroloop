import { Module, forwardRef } from '@nestjs/common';
import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { RetrospectivesModule } from '../retrospectives/retrospectives.module';

@Module({
	imports: [WorkspacesModule, forwardRef(() => RetrospectivesModule)],
	controllers: [CardsController],
	providers: [CardsService],
	exports: [CardsService],
})
export class CardsModule {}
