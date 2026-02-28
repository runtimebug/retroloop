import type { BoardColumn } from '@retro/shared-types';

const STORAGE_KEY = 'retro_custom_templates_v1';

export interface CustomTemplate {
	id: string;
	name: string;
	description: string;
	icon: string;
	columns: { name: string; color: string; description: string }[];
	createdAt: string;
}

/**
 * Load custom templates from localStorage
 */
export function loadCustomTemplates(): CustomTemplate[] {
	if (typeof window === 'undefined') {
		return [];
	}

	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored) {
			const parsed = JSON.parse(stored) as unknown;
			if (Array.isArray(parsed)) {
				return parsed as CustomTemplate[];
			}
		}
	} catch {
		// Ignore parsing errors
	}

	return [];
}

/**
 * Save custom templates to localStorage
 */
export function saveCustomTemplates(templates: CustomTemplate[]): void {
	if (typeof window === 'undefined') {
		return;
	}

	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
	} catch {
		// Ignore storage errors (e.g., quota exceeded)
	}
}

/**
 * Add a new custom template
 */
export function addCustomTemplate(
	template: Omit<CustomTemplate, 'id' | 'createdAt'>,
): CustomTemplate {
	const templates = loadCustomTemplates();

	const newTemplate: CustomTemplate = {
		...template,
		id: `custom-${Date.now()}`,
		createdAt: new Date().toISOString(),
	};

	templates.push(newTemplate);
	saveCustomTemplates(templates);

	return newTemplate;
}

/**
 * Delete a custom template by ID
 */
export function deleteCustomTemplate(templateId: string): boolean {
	const templates = loadCustomTemplates();
	const filtered = templates.filter((t) => t.id !== templateId);

	if (filtered.length !== templates.length) {
		saveCustomTemplates(filtered);
		return true;
	}

	return false;
}

/**
 * Convert BoardColumn to template column format
 */
export function boardColumnsToTemplateColumns(
	columns: BoardColumn[],
): { name: string; color: string; description: string }[] {
	return columns.map((col) => ({
		name: col.title,
		color: col.color,
		description: col.description || '',
	}));
}

/**
 * Check if localStorage is available
 */
export function isLocalStorageAvailable(): boolean {
	if (typeof window === 'undefined') {
		return false;
	}

	try {
		const testKey = '__storage_test__';
		localStorage.setItem(testKey, 'test');
		localStorage.removeItem(testKey);
		return true;
	} catch {
		return false;
	}
}
