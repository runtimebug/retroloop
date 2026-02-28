import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CustomTemplatesRepository } from '../../repositories/custom-templates.repository';
import type { CustomTemplateEntity } from '../../database/schema';

export interface TemplateColumn {
	name: string;
	color: string;
	description: string;
}

export interface CreateTemplateDto {
	name: string;
	description?: string;
	icon?: string;
	columns: TemplateColumn[];
}

@Injectable()
export class TemplatesService {
	constructor(private customTemplatesRepository: CustomTemplatesRepository) {}

	async findByWorkspace(workspaceId: string): Promise<CustomTemplateEntity[]> {
		return this.customTemplatesRepository.findByWorkspace(workspaceId);
	}

	async create(
		workspaceId: string,
		userId: string,
		dto: CreateTemplateDto,
	): Promise<CustomTemplateEntity> {
		return this.customTemplatesRepository.create({
			workspaceId,
			createdBy: userId,
			name: dto.name,
			description: dto.description ?? null,
			icon: dto.icon ?? null,
			columns: dto.columns,
		});
	}

	async delete(id: string, _userId: string, workspaceId: string): Promise<boolean> {
		const template = await this.customTemplatesRepository.findById(id);
		if (!template) {
			throw new NotFoundException('Template not found');
		}
		if (template.workspaceId !== workspaceId) {
			throw new ForbiddenException('Template does not belong to this workspace');
		}
		return this.customTemplatesRepository.delete(id);
	}
}
