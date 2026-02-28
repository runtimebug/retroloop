import { IsOptional, IsString, IsIn } from 'class-validator';

export class GrowthQueryDto {
	@IsOptional()
	@IsIn(['7d', '30d', '90d', '6m', '1y', 'all'])
	period?: string = '30d';

	@IsOptional()
	@IsIn(['day', 'week', 'month'])
	granularity?: string = 'day';

	@IsOptional()
	@IsString()
	startDate?: string;

	@IsOptional()
	@IsString()
	endDate?: string;
}
