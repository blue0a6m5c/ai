import { readFileSync } from 'node:fs';

export const timelines = {
	HTL: 'notes/timeline', LTL: 'notes/local-timeline',
	STL: 'notes/hybrid-timeline', GTL: 'notes/global-timeline',
};

export const defaults = {
	timeline: 'HTL', intervalMinutes: 60, limit: 30, publicOnly: true,
	excludeBots: true, excludeReplies: true, excludeRenotes: true, excludePeople: true,
	stripLinks: true, minLength: 2, maxLength: 24, redraw: true, preferLong: true,
	learnProbability: 1, announce: true, visibility: 'public',
	blacklistFile: '', approvedFile: '', templatesFile: '',
	recallEnabled: false, recallIntervalMinutes: 120, recallProbability: 0.25,
	recallMaxPerDay: 2, recallMinAgeHours: 24, recallCooldownDays: 30,
	recallVisibility: 'public',
};
export type Settings = typeof defaults;
export type Lists = { blacklist: string[], approved: string[], learned: string[], recalled: string[] };
export function settings(input: Partial<Settings> = {}): Settings {
	const s = { ...defaults, ...input };
	for (const [key, value] of Object.entries(s)) {
		if (!Object.hasOwn(defaults, key) || typeof value !== typeof defaults[key]) throw Error('Invalid option ' + key);
	}
	for (const [n, low, high] of [
		[s.intervalMinutes,1,35000], [s.recallIntervalMinutes,1,35000], [s.limit,1,100],
		[s.minLength,1,100], [s.maxLength,s.minLength,100], [s.recallMaxPerDay,1,1440],
		[s.recallMinAgeHours,0,876000], [s.recallCooldownDays,0,36500],
	]) if (!Number.isInteger(n) || n < low || n > high) throw Error('Invalid range');
	if (!Object.hasOwn(timelines,s.timeline) ||
		![s.visibility,s.recallVisibility].every(v => ['public','home','followers'].includes(v)) ||
		![s.learnProbability,s.recallProbability].every(p => p >= 0 && p <= 1)) throw Error('Invalid option');
	return s;
}

function read(name: string) {
	if (!/^[a-zA-Z0-9_-]+\.json$/.test(name)) throw Error('Invalid filename');
	return JSON.parse(readFileSync(new URL('../../../private/' + name, import.meta.url), 'utf8'));
}
function strings(value: unknown, template = false): string[] {
	if (!Array.isArray(value) || (template && !value.length) ||
		!value.every(v => typeof v === 'string' && v.trim() && (!template || v.includes('{word}'))))
		throw Error('Invalid list');
	return value;
}
export function lists(s: Settings): Lists {
	const t = s.templatesFile ? read(s.templatesFile) : {
		learned: ['({word}..... {reading}..... 覚えました)'],
		recalled: ['{word}……以前どこかで聞いたことがあります！','今日はなんだか、{word}のことが気になります……'],
	};
	return {
		blacklist: s.blacklistFile ? strings(read(s.blacklistFile)) : [],
		approved: s.approvedFile ? strings(read(s.approvedFile)) : [],
		learned: strings(t.learned,true), recalled: strings(t.recalled,true),
	};
}
