import { Inject, Injectable, Logger } from '@nestjs/common';
import { DATABASE_CONNECTION } from '../../database';
import type { DrizzleDB } from '../../database/types';
import { auditLogs } from '../../database/schema';

export interface AuditLogParams {
	actorId: string;
	action: string;
	targetType: string;
	targetId?: string;
	metadata?: Record<string, unknown>;
	ipAddress?: string;
}

@Injectable()
export class AuditLogService {
	private readonly logger = new Logger(AuditLogService.name);

	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async log(params: AuditLogParams): Promise<void> {
		try {
			await this.db.insert(auditLogs).values({
				actorId: params.actorId,
				action: params.action,
				targetType: params.targetType,
				targetId: params.targetId ?? null,
				metadata: params.metadata ?? null,
				ipAddress: params.ipAddress ?? null,
			});
		} catch (error) {
			// Don't fail the main operation if audit logging fails
			// Fall back to structured logging so we have some record
			this.logger.error(`Failed to write audit log for action ${params.action}:`, error);
			this.logger.warn('Audit fallback', {
				...params,
				fallback: true,
			});
		}
	}
}
