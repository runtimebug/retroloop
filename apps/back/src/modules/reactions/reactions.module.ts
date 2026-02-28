import { Module } from '@nestjs/common';
import { ReactionsService } from './reactions.service';
import { RetrospectivesModule } from '../retrospectives/retrospectives.module';

@Module({
	imports: [RetrospectivesModule],
	providers: [ReactionsService],
	exports: [ReactionsService],
})
export class ReactionsModule {}
