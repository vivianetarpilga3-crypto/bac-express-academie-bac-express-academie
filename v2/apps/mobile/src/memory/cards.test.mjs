import assert from 'node:assert/strict';
import { deriveCards , FIRST_REVIEW_DELAY } from './cards.mjs';
import { learner, T0, DAY } from './fixture.test-helper.mjs';
import { find } from '../../../../packages/learning-engine/guided-rescue.mjs';
import { MISCONCEPTIONS } from '../../../../packages/math-engine/generator.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const s = learner(), cards = deriveCards(s, T0 + 5);
const ids = cards.map(c => c.id);

// Exactly the real errors + one rule card per repaired point.
const wrongAttempts = s.attempts.filter(a => !a.correct && ['diagnostic', 'check', 'delayed'].includes(a.phase));
const wrongTransfers = s.transfers.filter(t => t.misconception);
ok(wrongAttempts.length === 3 && wrongTransfers.length === 1, 'fixture: 3 unassisted errors, 1 transfer error');
assert.deepEqual(ids.sort(), [
  ...wrongAttempts.map(a => 'err:attempt:' + a.operationId), 'err:transfer:tr-1', 'rule:power', 'rule:tangent'].sort()); n++;
ok(!ids.some(i => i.includes(':practice')), 'assisted practice errors never become cards');
ok(!ids.includes('err:transfer:tr-2'), 'correct transfer gives no card');

// Content comes from the source, nothing invented.
const tr = cards.find(c => c.id === 'err:transfer:tr-1'), row = s.transfers[0];
ok(tr.front === row.prompt && tr.back.includes(MISCONCEPTIONS[row.misconception].repair) && tr.back.includes(find('power').rule), 'transfer card = real prompt + remediation + rule');
ok(/Réponse attendue/.test(tr.back), 'transfer answer recomputed from seed');
const diag = cards.find(c => c.id === 'err:attempt:r-power:diagnostic'), q = find('power').items[0];
ok(diag.front === q.prompt && diag.back.includes(q.choices[q.correct]) && diag.back.includes(q.explanation), 'attempt card = prompt + answer + explanation');
const rule = cards.find(c => c.id === 'rule:power');
ok(rule.kind === 'rule' && rule.front === 'Énonce la règle : ' + find('power').title && rule.back === find('power').rule, 'rule card');
ok(cards.every(c => c.source && c.source.ref && c.createdAt === T0 + 5 && c.fsrs.due === T0 + 5 + FIRST_REVIEW_DELAY && c.suspended === false), 'shape');
ok(cards.every(c => c.kind === (c.id.startsWith('rule:') ? 'rule' : 'error')), 'kinds');

// Stable ids, no duplicates, deterministic.
assert.deepEqual(deriveCards(s, T0 + 5), deriveCards(JSON.parse(JSON.stringify(s)), T0 + 5)); n++;
ok(new Set(ids).size === ids.length, 'no duplicate id');
const doubled = { ...s, attempts: [...s.attempts, ...s.attempts], transfers: [...s.transfers, ...s.transfers] };
ok(deriveCards(doubled, T0).length === cards.length, 'replayed rows do not duplicate cards');
assert.deepEqual(deriveCards(s, T0 + 99 * DAY).map(c => c.id).sort(), ids.sort()); n++;

// No philosophy; no invented items; empty state → nothing.
const philo = { attempts: [{ operationId: 'p1', topic: 'dream_desire', itemId: 'dream_desire-ext-0', at: T0, phase: 'delayed', selected: null, correct: false }],
  extendedRepairs: { dream_desire: { state: 'review', dueAt: T0 } }, repairs: {}, transfers: [], events: [] };
ok(deriveCards(philo, T0).length === 0, 'no philosophy card');
ok(deriveCards({ attempts: [{ operationId: 'x', topic: 'power', itemId: 'invented', at: T0, phase: 'check', correct: false }] }, T0).length === 0, 'unknown item ignored');
ok(deriveCards({}, T0).length === 0 && deriveCards({ attempts: null }, T0).length === 0, 'empty / legacy state');
// Physics extended errors are real items too.
const phys = deriveCards({ attempts: [{ operationId: 'v1', topic: 'velocity', itemId: 'velocity-ext-1', at: T0, phase: 'delayed', selected: 0, correct: false }] }, T0);
ok(phys.length === 1 && /4t\+3/.test(phys[0].back), 'physics delayed error card');
assert.throws(() => deriveCards(s, NaN)); n++;
console.log(n + ' card derivation assertions passed');
