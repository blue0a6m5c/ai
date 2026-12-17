import type loki from 'lokijs';
import Module from '../../module.js';
import config from '../../config.js';
import { mecab } from './mecab.js';
import { lists, settings, timelines, type Settings, type Lists } from './settings.js';

type Entry = {
	keyword: string; learnedAt: number; reading?: string; sourceVisibility?: 'public' | 'home';
	person?: boolean; recalledAt?: number;
};
type Note = {
	userId: string; text?: string; visibility: string; localOnly?: boolean; cw?: string;
	user?: {isBot?: boolean}; replyId?: string; renoteId?: string;
};
const hour = 3600000;
const dateKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' });
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,
	c => String.fromCharCode(c.charCodeAt(0) - 96));

export function eligible(n: Note, self: string, s: Settings) {
	return n.userId !== self && !!n.text && n.cw == null && !n.localOnly &&
		(n.visibility === 'public' || (!s.publicOnly && n.visibility === 'home')) &&
		(!s.excludeBots || n.user?.isBot === false) && (!s.excludeReplies || !n.replyId) &&
		(!s.excludeRenotes || !n.renoteId);
}
function allowed(e: Entry, s: Settings, l: Lists) {
	const length = [...e.keyword].length;
	if (length < s.minLength || length > s.maxLength || (s.excludePeople && e.person) ||
		!/^[\p{L}\p{M}\p{N}々ー・-]+$/u.test(e.keyword)) return false;
	return !l.blacklist.some(w => [e.keyword,e.reading ?? ''].some(t => normalize(t).includes(normalize(w.trim()))));
}
function render(a: string[], e: Entry) {
	return a[Math.floor(Math.random()*a.length)].replaceAll('{word}',e.keyword).replaceAll('{reading}',e.reading || e.keyword);
}
export default class Keyword extends Module {
	public readonly name = 'keyword';
	private words!: loki.Collection<Entry>;
	private s!: Settings;
	private busy = false;

	public install() {
		if (!config.keywordEnabled) return {};
		try {
			this.s = settings(config.keyword);
			lists(this.s);
		} catch {
			this.log('Disabled: check keyword settings and private files');
			return {};
		}
		this.words = this.ai.getCollection('_keyword_learnedKeywords', { indices: ['keyword'] });
		const s = this.s;
		this.log('Enabled ' + s.timeline + ' learn=' + s.intervalMinutes + 'm recall=' + s.recallEnabled);
		setInterval(() => void this.run('learn'), s.intervalMinutes * 60000);
		// Offset recall when both periods are multiples of the same interval.
		if (s.recallEnabled) setTimeout(() => {
			setInterval(() => void this.run('recall'), s.recallIntervalMinutes * 60000);
		}, 30000);
		return {};
	}

	private async run(mode: 'learn' | 'recall') {
		if (this.busy) return;
		this.busy = true;
		try {
			const l = lists(this.s);
			if (mode === 'learn') await this.learn(l);
			else await this.recall(l);
		} catch (err) {
			this.log(mode + ' failed: ' + (err as any)?.name + ' ' + ((err as any)?.response?.statusCode ?? ''));
		} finally { this.busy = false; }
	}

	private async publish(text: string, visibility: string) {
		const note = await this.ai.post({ text, visibility });
		if (!note?.id) throw Error('No confirmation');
	}

	private async learn(l: Lists) {
		const s = this.s;
		if (Math.random() >= s.learnProbability) return;
		const tl = await this.ai.api(timelines[s.timeline as keyof typeof timelines], {limit:s.limit}) as Note[];
		const known = new Set(this.words.data.map(e => e.keyword));
		const candidates: Entry[] = [];
		for (const n of tl) {
			if (!eligible(n,this.ai.account.id,s)) continue;
			const text = s.stripLinks ? n.text!.replace(/https?:\/\/\S+|[@#＃＠]\S+/giu,' ') : n.text!;
			if (!text.trim()) continue;
			for (const t of await mecab(text,config.mecab,config.mecabDic)) {
				if (t[2] !== '固有名詞' || !t[8] || t[8] === '*') continue;
				const e: Entry = { keyword:t[0], reading:normalize(t[8]), person:t[3] === '人名',
					sourceVisibility:n.visibility as 'home'|'public', learnedAt:Date.now() };
				if (allowed(e,s,l) && !(s.redraw && known.has(e.keyword))) candidates.push(e);
			}
		}
		if (!candidates.length) return;
		if (s.preferLong) candidates.sort((a,b)=>b.keyword.length-a.keyword.length);
		const r = Math.random();
		const e = candidates[Math.floor((s.preferLong ? 1-Math.sqrt(1-r) : r)*candidates.length)];
		if (known.has(e.keyword)) return;
		if (s.announce) await this.publish(render(l.learned,e),
			e.sourceVisibility === 'home' && s.visibility === 'public' ? 'home' : s.visibility);
		this.words.insertOne(e);
		this.log('Learned one word');
	}

	private async recall(l: Lists) {
		const s = this.s;
		const now = Date.now();
		const day = dateKey.format(now);
		const data = this.getData();
		const count = data.day === day ? data.count : 0;
		if (count >= s.recallMaxPerDay || Math.random() >= s.recallProbability) return;
		const options = this.words.data.filter(e =>
			(e.sourceVisibility === 'public' || (!e.sourceVisibility && l.approved.includes(e.keyword))) &&
			now - e.learnedAt >= s.recallMinAgeHours * hour &&
			(!e.recalledAt || now - e.recalledAt >= s.recallCooldownDays * 24 * hour) && allowed(e,s,l));
		if (!options.length) return;
		const e = options[Math.floor(Math.random()*options.length)];
		await this.publish(render(l.recalled,e),s.recallVisibility);
		e.recalledAt = Date.now();
		this.words.update(e);
		this.setData({ ...data, day, count:count+1 });
		this.log('Recalled one word');
	}
}
