import { Module, forwardRef } from '@nestjs/common';
import { RetrospectivesController } from './retrospectives.controller';
import { RetrospectivesService } from './retrospectives.service';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { BoardsModule } from '../boards/boards.module';
import { CardsModule } from '../cards/cards.module';
import { UsersModule } from '../users/users.module';

@Module({
	imports: [forwardRef(() => WorkspacesModule), BoardsModule, CardsModule, UsersModule],
	controllers: [RetrospectivesController],
	providers: [RetrospectivesService],
	exports: [RetrospectivesService],
})
export class RetrospectivesModule {}
