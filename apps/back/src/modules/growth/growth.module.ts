import { Module, forwardRef } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { GrowthController } from './growth.controller';
import { GrowthService } from './growth.service';
import { GrowthCacheService } from './growth-cache.service';

@Module({
	imports: [forwardRef(() => AdminModule)],
	controllers: [GrowthController],
	providers: [GrowthCacheService, GrowthService],
	exports: [GrowthService],
})
export class GrowthModule {}
