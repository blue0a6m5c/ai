import { readFileSync } from 'node:fs';

export function loadWords(name: 'notes' | 'itemPrefixes' | 'items', defaults: string[]): string[] {
	const file = new URL('../private/' + name + '.json', import.meta.url);
	try {
		const entries: unknown = JSON.parse(readFileSync(file, 'utf8'));
		if (!Array.isArray(entries) || !entries.length ||
			!entries.every(value => typeof value === 'string' && value.trim().length > 0)) {
			throw new Error('Invalid word list');
		}
		return entries;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
			console.warn('[private-words] private/' + name + '.json を読み込めないため標準のリストを使用します');
		}
		return defaults;
	}
}
