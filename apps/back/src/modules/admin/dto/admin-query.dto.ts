import { IsOptional, IsString, IsIn, IsInt, IsBoolean, Min, Max, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class AdminUserQueryDto extends PaginationDto {
	@IsOptional()
	@IsString()
	search?: string;

	@IsOptional()
	@IsIn(['all', 'active', 'suspended'])
	status?: string = 'all';

	@IsOptional()
	@IsIn(['all', 'admin', 'regular'])
	role?: string = 'all';

	@IsOptional()
	@IsIn(['name', 'email', 'created_at'])
	sort?: string = 'created_at';

	@IsOptional()
	@IsIn(['asc', 'desc'])
	order?: string = 'desc';
}

export class AdminWorkspaceQueryDto extends PaginationDto {
	@IsOptional()
	@IsString()
	search?: string;

	@IsOptional()
	@IsIn(['name', 'created_at', 'members'])
	sort?: string = 'created_at';

	@IsOptional()
	@IsIn(['asc', 'desc'])
	order?: string = 'desc';
}

export class AdminAuditLogQueryDto extends PaginationDto {
	@IsOptional()
	@IsString()
	action?: string;

	@IsOptional()
	@IsString()
	actorId?: string;

	@IsOptional()
	@IsString()
	startDate?: string;

	@IsOptional()
	@IsString()
	endDate?: string;
}

export class AdminGrowthQueryDto {
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(365)
	days?: number = 30;
}

export class AdminEngagementQueryDto {
	@IsOptional()
	@IsString()
	startDate?: string;

	@IsOptional()
	@IsString()
	endDate?: string;
}

export class SuspendUserDto {
	@IsString()
	@MinLength(5)
	reason!: string;
}

export class MaintenanceModeDto {
	@IsBoolean()
	@Type(() => Boolean)
	enabled!: boolean;

	@IsOptional()
	@IsString()
	message?: string;
}
