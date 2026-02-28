import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { customTemplates } from '../database/schema';
import type { CustomTemplateEntity, NewCustomTemplateEntity } from '../database/schema';

export interface TemplateColumn {
	name: string;
	color: string;
	description: string;
}

@Injectable()
export class CustomTemplatesRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findByWorkspace(workspaceId: string): Promise<CustomTemplateEntity[]> {
		return this.db
			.select()
			.from(customTemplates)
			.where(eq(customTemplates.workspaceId, workspaceId))
			.orderBy(customTemplates.createdAt);
	}

	async findById(id: string): Promise<CustomTemplateEntity | null> {
		const result = await this.db
			.select()
			.from(customTemplates)
			.where(eq(customTemplates.id, id))
			.limit(1);
		return result[0] ?? null;
	}

	async create(
		data: Omit<NewCustomTemplateEntity, 'id' | 'createdAt' | 'updatedAt'>,
	): Promise<CustomTemplateEntity> {
		const result = await this.db.insert(customTemplates).values(data).returning();
		return result[0];
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db
			.delete(customTemplates)
			.where(eq(customTemplates.id, id))
			.returning();
		return result.length > 0;
	}
}
