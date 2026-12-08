import assert from 'node:assert/strict';
import { newCard, rate, isDue, previewIntervals, retrievability, isValidCard, formatInterval, DAY } from './scheduler.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const t0 = Date.UTC(2026, 11, 8, 9);
const json = x => JSON.parse(JSON.stringify(x));

const c0 = newCard(t0);
ok(isValidCard(c0) && c0.due === t0 && c0.last_review === null, 'new card is plain and due now');
ok(isDue(c0, t0) && !isDue(c0, t0 - 1), 'due at creation time');
ok(retrievability(c0, t0) === null, 'no retrievability before any review');

// Determinism: same inputs, same outputs; output is serialisable as-is.
const a = rate(c0, 'good', t0), b = rate(json(c0), 'good', t0);
assert.deepEqual(a, b); n++;
assert.deepEqual(json(a), a); n++;
ok(typeof a.card.due === 'number' && a.log.rating === 'good' && typeof a.log.review === 'number', 'dates are epoch ms');

// Intervals grow with repeated 'good' (graduate out of learning first).
let c = c0, now = t0, prev = 0; const intervals = [];
for (let i = 0; i < 8; i++) { const r = rate(c, 'good', now); intervals.push(r.card.due - now); c = r.card; now = r.card.due; }
for (let i = 1; i < intervals.length; i++) { ok(intervals[i] >= intervals[i - 1], 'interval non-decreasing at step ' + i); prev = intervals[i]; }
ok(intervals.at(-1) > 30 * DAY, 'long interval after a series of good recalls: ' + (intervals.at(-1) / DAY).toFixed(1) + ' j');

// 'again' brings the card closer than 'good'; ordering of previews.
const p = previewIntervals(c, now);
ok(p.again < p.hard && p.hard <= p.good && p.good <= p.easy, 'preview ordering ' + JSON.stringify(p));
const lapse = rate(c, 'again', now);
ok(lapse.card.due - now < rate(c, 'good', now).card.due - now, "'again' schedules sooner");
ok(lapse.card.lapses === c.lapses + 1, 'lapse counted');
ok(retrievability(c, now + 10 * DAY) < retrievability(c, now), 'forgetting curve decreases');

// Guards.
assert.throws(() => rate(c0, 'perfect', t0)); n++;
assert.throws(() => rate({ ...c0, stability: NaN }, 'good', t0)); n++;
assert.throws(() => rate(a.card, 'good', t0 - 1000), /Horloge/); n++;
assert.throws(() => newCard(NaN)); n++;
ok(formatInterval(10 / 1440) === '10 min' && formatInterval(3) === '3 j' && formatInterval(60) === '2 mois', 'interval labels');
console.log(n + ' scheduler assertions passed');
