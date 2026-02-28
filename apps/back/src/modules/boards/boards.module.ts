import { Module } from '@nestjs/common';
import { BoardsController } from './boards.controller';
import { BoardsService } from './boards.service';
import { RepositoriesModule } from '../../repositories';

@Module({
	imports: [RepositoriesModule],
	controllers: [BoardsController],
	providers: [BoardsService],
	exports: [BoardsService],
})
export class BoardsModule {}
