export type ColumnIcon =
	| 'smile'
	| 'alert-circle'
	| 'lightbulb'
	| 'zap'
	| 'target'
	| 'heart'
	| 'star'
	| 'flag'
	| 'anchor'
	| 'wind';

export interface BoardColumn {
	id: string;
	title: string;
	description?: string;
	color: string;
	icon: ColumnIcon;
	order: number;
}
