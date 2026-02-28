import type { BaseEntity } from '../common';
import type { BoardColumn } from './board-column';

export interface Board extends BaseEntity {
	retrospectiveId: string;
	columns: BoardColumn[];
}
