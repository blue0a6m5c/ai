// 日付変更のお知らせは kakurega-dev/aira の time-signal を参考に実装 (MIT)。
import Module from '../../module.js';
import config from '../../config.js';

const day = 86_400_000;
const jstOffset = 9 * 60 * 60 * 1000;

// 日本時間の暦日をホストのタイムゾーンに依存せず扱う。
export function announcement(midnight: number) {
	const date = new Date(midnight);
	const year = date.getUTCFullYear();
	const nextYear = Date.UTC(year + 1, 0, 1);
	const remaining = (nextYear - midnight) / day;
	const percent = Math.round(1000 * remaining * day / (nextYear - Date.UTC(year, 0, 1))) / 10;
	const weekday = '日月火水木金土'[date.getUTCDay()];
	return `${year}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日（${weekday}）になりました！\n今日を含めて、今年は残り${remaining}日（${percent}%）です。`;
}

export default class TimeSignal extends Module {
	public readonly name = 'time-signal';

	public install() {
		if (config.timeSignalEnabled !== false) this.schedule();
		return {};
	}

	private schedule() {
		const now = Date.now();
		setTimeout(() => this.schedule(), day - (now + jstOffset) % day);
		void this.check(now).catch(() => this.log('Failed to post date announcement'));
	}

	public async check(now: number) {
		const elapsed = (now + jstOffset) % day;
		if (elapsed >= 60_000) return;
		const midnight = now + jstOffset - elapsed;
		if (this.getData().lastPosted === midnight) return;
		await this.ai.post({ text: announcement(midnight), visibility: 'public' });
		this.setData({ lastPosted: midnight });
		this.log('Posted date announcement');
	}
}
