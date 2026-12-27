import assert from 'node:assert/strict';
import TimeSignal from './built/modules/time-signal/index.js';
import config from './built/config.js';

const posts = [];
const doc = { data: {} };
const fake = {
	moduleData: { findOne: () => doc, update: () => {} },
	post: async note => posts.push(note),
	log: () => {},
};
async function check(iso) {
	const signal = new TimeSignal();
	signal.init(fake);
	await signal.check(Date.parse(iso));
}
await check('2026-12-30T14:59:59Z');
assert.equal(posts.length, 0);
await check('2026-12-30T15:00:00Z');
await check('2026-12-30T15:00:45Z');
await check('2026-12-31T15:01:00Z');
assert.deepEqual(posts, [{
	text: '2026年12月31日（木）になりました！\n今日を含めて、今年は残り1日（0.3%）です。',
	visibility: 'public',
}]);
await check('2027-01-01T00:00:00+09:00');
assert.match(posts.at(-1).text, /残り365日（100%）/);
await check('2028-01-01T00:00:00+09:00');
assert.match(posts.at(-1).text, /残り366日（100%）/);
await check('2028-02-29T00:00:00+09:00');
assert.match(posts.at(-1).text, /残り307日（83.9%）/);
config.timeSignalEnabled = false;
const disabled = new TimeSignal();
disabled.schedule = () => assert.fail('disabled');
disabled.install();
console.log('time-signal OK');
