import { Module, forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminSchedulerService } from './admin-scheduler.service';
import { SystemAdminGuard } from './guards/system-admin.guard';
import { GrowthModule } from '../growth/growth.module';
import { EmailModule } from '../email/email.module';
import { DemoModule } from '../demo/demo.module';

@Module({
	imports: [ScheduleModule.forRoot(), forwardRef(() => GrowthModule), EmailModule, DemoModule],
	controllers: [AdminController],
	providers: [AdminService, AdminSchedulerService, SystemAdminGuard],
	exports: [AdminService],
})
export class AdminModule {}
