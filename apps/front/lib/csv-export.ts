/**
 * CSV export utility for data tables.
 */

interface CsvColumn<T> {
	header: string;
	accessor: (row: T) => string | number | null | undefined;
}

function escapeCsvValue(value: string): string {
	if (value.includes(',') || value.includes('"') || value.includes('\n')) {
		return `"${value.replace(/"/g, '""')}"`;
	}
	return value;
}

export function generateCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
	const headerLine = columns.map((c) => escapeCsvValue(c.header)).join(',');
	const dataLines = rows.map((row) =>
		columns
			.map((col) => {
				const val = col.accessor(row);
				if (val == null) return '';
				return escapeCsvValue(String(val));
			})
			.join(','),
	);
	return [headerLine, ...dataLines].join('\n');
}

export function downloadCsv(csv: string, filename: string): void {
	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
	link.style.display = 'none';
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export function exportTableToCsv<T>(rows: T[], columns: CsvColumn<T>[], filename: string): void {
	const csv = generateCsv(rows, columns);
	downloadCsv(csv, filename);
}
