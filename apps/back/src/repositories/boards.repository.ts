import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Board, BoardColumn } from '@retro/shared-types';
import { DATABASE_CONNECTION } from '../database';
import type { DrizzleDB } from '../database';
import { boards } from '../database/schema';
import type { BoardEntity, NewBoardEntity } from '../database/schema';

interface BoardColumnJson {
	id: string;
	title: string;
	color: string;
	icon: string;
	order: number;
}

@Injectable()
export class BoardsRepository {
	constructor(@Inject(DATABASE_CONNECTION) private db: DrizzleDB) {}

	async findById(id: string): Promise<Board | null> {
		const result = await this.db.select().from(boards).where(eq(boards.id, id)).limit(1);
		return result[0] ? this.mapToBoard(result[0]) : null;
	}

	async findByRetrospective(retrospectiveId: string): Promise<Board | null> {
		const result = await this.db
			.select()
			.from(boards)
			.where(eq(boards.retrospectiveId, retrospectiveId))
			.limit(1);
		return result[0] ? this.mapToBoard(result[0]) : null;
	}

	async create(data: Omit<NewBoardEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<Board> {
		const result = await this.db.insert(boards).values(data).returning();
		return this.mapToBoard(result[0]);
	}

	async update(
		id: string,
		data: Partial<Omit<NewBoardEntity, 'id' | 'createdAt'>>,
	): Promise<Board | null> {
		const result = await this.db
			.update(boards)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(boards.id, id))
			.returning();
		return result[0] ? this.mapToBoard(result[0]) : null;
	}

	async delete(id: string): Promise<boolean> {
		const result = await this.db.delete(boards).where(eq(boards.id, id)).returning();
		return result.length > 0;
	}

	private mapToBoard(entity: BoardEntity): Board {
		return {
			id: entity.id,
			retrospectiveId: entity.retrospectiveId,
			columns: (entity.columns as BoardColumnJson[]).map(
				(col): BoardColumn => ({
					id: col.id,
					title: col.title,
					color: col.color,
					icon: col.icon as BoardColumn['icon'],
					order: col.order,
				}),
			),
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt,
		};
	}
}
