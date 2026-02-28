import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';
import { DatabaseModule } from '../../database/database.module';
import { EmailModule } from '../email/email.module';

@Module({
	imports: [TerminusModule, DatabaseModule, EmailModule],
	controllers: [HealthController],
})
export class HealthModule {}
