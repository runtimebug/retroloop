import { Injectable, NotFoundException } from '@nestjs/common';
import type { Board, BoardColumn, ColumnIcon } from '@retro/shared-types';
import { BoardsRepository } from '../../repositories/boards.repository';

const DEFAULT_COLUMNS: Omit<BoardColumn, 'id'>[] = [
	{ title: 'What went well', color: '#22c55e', icon: 'smile', order: 0 },
	{ title: 'What to improve', color: '#f97316', icon: 'alert-circle', order: 1 },
	{ title: 'Action Items', color: '#3b82f6', icon: 'lightbulb', order: 2 },
];

// Template column definitions matching the frontend
const TEMPLATE_COLUMNS: Record<string, Omit<BoardColumn, 'id'>[]> = {
	'mad-sad-glad': [
		{ title: 'Mad', color: '#ef4444', icon: 'alert-circle', order: 0 },
		{ title: 'Sad', color: '#3b82f6', icon: 'alert-circle', order: 1 },
		{ title: 'Glad', color: '#22c55e', icon: 'smile', order: 2 },
	],
	'4ls': [
		{ title: 'Liked', color: '#22c55e', icon: 'heart', order: 0 },
		{ title: 'Learned', color: '#3b82f6', icon: 'lightbulb', order: 1 },
		{ title: 'Lacked', color: '#f97316', icon: 'alert-circle', order: 2 },
		{ title: 'Longed for', color: '#a855f7', icon: 'star', order: 3 },
	],
	'start-stop-continue': [
		{ title: 'Start', color: '#22c55e', icon: 'zap', order: 0 },
		{ title: 'Stop', color: '#ef4444', icon: 'alert-circle', order: 1 },
		{ title: 'Continue', color: '#3b82f6', icon: 'flag', order: 2 },
	],
	sailboat: [
		{ title: 'Wind', color: '#22c55e', icon: 'wind', order: 0 },
		{ title: 'Anchor', color: '#f97316', icon: 'anchor', order: 1 },
		{ title: 'Rocks', color: '#ef4444', icon: 'alert-circle', order: 2 },
		{ title: 'Island', color: '#3b82f6', icon: 'target', order: 3 },
	],
	'wheel-of-fortune': [
		{ title: 'Delivery', color: '#3b82f6', icon: 'zap', order: 0 },
		{ title: 'Communication', color: '#22c55e', icon: 'heart', order: 1 },
		{ title: 'Tools', color: '#a855f7', icon: 'lightbulb', order: 2 },
		{ title: 'Morale', color: '#eab308', icon: 'star', order: 3 },
	],
	custom: [
		{ title: 'Column 1', color: '#3b82f6', icon: 'lightbulb', order: 0 },
		{ title: 'Column 2', color: '#22c55e', icon: 'lightbulb', order: 1 },
		{ title: 'Column 3', color: '#eab308', icon: 'lightbulb', order: 2 },
	],
};

@Injectable()
export class BoardsService {
	constructor(private boardsRepository: BoardsRepository) {}

	async findById(id: string): Promise<Board | null> {
		return this.boardsRepository.findById(id);
	}

	async findByRetrospective(retrospectiveId: string): Promise<Board | null> {
		return this.boardsRepository.findByRetrospective(retrospectiveId);
	}

	async createDefault(retrospectiveId: string, templateId?: string): Promise<Board> {
		const templateColumns = templateId && TEMPLATE_COLUMNS[templateId];
		const columnsToUse = templateColumns || DEFAULT_COLUMNS;

		const columns: BoardColumn[] = columnsToUse.map((col, index) => ({
			...col,
			id: `col-${retrospectiveId}-${index}`,
		}));

		return this.boardsRepository.create({
			retrospectiveId,
			columns,
		});
	}

	async updateColumns(id: string, columns: BoardColumn[]): Promise<Board> {
		const board = await this.boardsRepository.update(id, { columns });
		if (!board) {
			throw new NotFoundException('Board not found');
		}
		return board;
	}

	async updateColumn(
		retrospectiveId: string,
		columnId: string,
		title: string,
		description?: string,
		color?: string,
		icon?: ColumnIcon,
	): Promise<Board> {
		const board = await this.boardsRepository.findByRetrospective(retrospectiveId);
		if (!board) {
			throw new NotFoundException('Board not found');
		}

		const updatedColumns = board.columns.map((col) =>
			col.id === columnId
				? {
						...col,
						title,
						description,
						...(color !== undefined && { color }),
						...(icon !== undefined && { icon }),
					}
				: col,
		);

		const updated = await this.boardsRepository.update(board.id, { columns: updatedColumns });
		if (!updated) {
			throw new NotFoundException('Board not found');
		}
		return updated;
	}

	async deleteColumn(retrospectiveId: string, columnId: string): Promise<Board> {
		const board = await this.boardsRepository.findByRetrospective(retrospectiveId);
		if (!board) {
			throw new NotFoundException('Board not found');
		}

		const updatedColumns = board.columns
			.filter((col) => col.id !== columnId)
			.map((col, index) => ({ ...col, order: index }));

		const updated = await this.boardsRepository.update(board.id, { columns: updatedColumns });
		if (!updated) {
			throw new NotFoundException('Board not found');
		}
		return updated;
	}

	async addColumn(retrospectiveId: string, title: string): Promise<Board> {
		const board = await this.boardsRepository.findByRetrospective(retrospectiveId);
		if (!board) {
			throw new NotFoundException('Board not found');
		}

		const newColumn: BoardColumn = {
			id: `col-${retrospectiveId}-${Date.now()}`,
			title,
			color: '#3b82f6',
			icon: 'lightbulb',
			order: board.columns.length,
		};

		const updatedColumns = [...board.columns, newColumn];

		const updated = await this.boardsRepository.update(board.id, { columns: updatedColumns });
		if (!updated) {
			throw new NotFoundException('Board not found');
		}
		return updated;
	}

	async reorderColumn(retrospectiveId: string, columnId: string, newOrder: number): Promise<Board> {
		const board = await this.boardsRepository.findByRetrospective(retrospectiveId);
		if (!board) {
			throw new NotFoundException('Board not found');
		}

		const columnIndex = board.columns.findIndex((col) => col.id === columnId);
		if (columnIndex === -1) {
			throw new NotFoundException('Column not found');
		}

		// Remove column from current position and insert at new position
		const column = board.columns[columnIndex];
		const columnsWithoutMoved = board.columns.filter((col) => col.id !== columnId);

		// Clamp newOrder to valid range
		const clampedOrder = Math.max(0, Math.min(newOrder, columnsWithoutMoved.length));

		// Insert at new position
		columnsWithoutMoved.splice(clampedOrder, 0, column);

		// Update order for all columns
		const updatedColumns = columnsWithoutMoved.map((col, index) => ({
			...col,
			order: index,
		}));

		const updated = await this.boardsRepository.update(board.id, { columns: updatedColumns });
		if (!updated) {
			throw new NotFoundException('Board not found');
		}
		return updated;
	}
}
