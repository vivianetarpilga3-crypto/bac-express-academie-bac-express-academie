import assert from 'node:assert/strict';
import { initial } from './guided-rescue.mjs';
import { selectCourse } from './course-first.mjs';
import { lookup, confirmContext } from './chapter-lock.mjs';
import { startDraft, stepDraft, completeDraft } from './rescue-draft.mjs';
import { masteryAudit } from './learning-loop.mjs';
import { transferBlocker, nextTransfer, recordTransfer, errorProfile, MAX_TRANSFERS_PER_DAY } from './transfer.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const ctxFor = id => { const t = lookup(id); return confirmContext({ topic: t.id, subject: t.subject, chapter: t.chapter, point: t.point, session: 2027, confirmed: true, method: 'selection' }); };
const now = Date.UTC(2026, 11, 8, 10);
const base = { ...initial(), lockedContext: ctxFor('power'), contextRevision: 1, course: selectCourse('power', 'selection') };
const reload = x => JSON.parse(JSON.stringify(x));

// Course first: no transfer before the guided repair.
ok(/séance guidée/.test(transferBlocker(base, 'power', now)), 'blocked before repair');
assert.throws(() => nextTransfer(base, 'power', 1, now)); n++;
// Complete the guided rescue (real engine path).
let a = startDraft(base, 'power', 'r');
for (const [phase, act] of [['diagnostic', { type: 'answer', selected: 0 }], ['lesson', { type: 'continue' }], ['practice', { type: 'answer', selected: 0 }], ['feedback', { type: 'continue' }], ['check', { type: 'answer', selected: 0 }]]) a = stepDraft(a, 'r', phase, act);
let s = completeDraft(reload(a), 'r', now);
ok(transferBlocker(s, 'power', now) === null, 'allowed after repair on the stop point');
// Stop point / zero mixing: a topic beyond or outside the confirmed scope is refused.
ok(/point d’arrêt/.test(transferBlocker(s, 'geo', now)), 'other chapter refused');
ok(/point d’arrêt/.test(transferBlocker({ ...s, lockedContext: ctxFor('velocity') }, 'power', now)), 'non-maths context refused');
// Generate, answer wrong on purpose, diagnose.
const item = nextTransfer(s, 'power', 11, now);
const wrong = [0, 1, 2].find(i => i !== item.correct);
const before = masteryAudit({ ...s.lockedContext }, s.attempts, now);
s = recordTransfer(reload(s), { item, selected: wrong, operationId: 't1', now });
ok(s.transfers.length === 1 && s.transfers[0].correct === false && s.transfers[0].misconception, 'wrong answer diagnosed');
ok(s.transfers[0].evidence === 'immediate_transfer', 'tagged as immediate practice');
assert.throws(() => recordTransfer(s, { item, selected: wrong, operationId: 't1', now })); n++;
// Never a proof of mastery: attempts used by the mastery audit are untouched.
assert.deepEqual(masteryAudit({ ...s.lockedContext }, s.attempts, now), before); n++;
ok(s.attempts.length === 3, 'mastery evidence unchanged');
// No repetition.
const next = nextTransfer(s, 'power', 11, now);
ok(next.prompt !== item.prompt, 'a different exercise is generated');
s = recordTransfer(s, { item: next, selected: next.correct, operationId: 't2', now: now + 1 });
const profile = errorProfile(s);
ok(profile.attempts === 2 && profile.correct === 1 && profile.misconceptions[0].count === 1, 'error profile aggregated');
ok(profile.misconceptions[0].repair.length > 10, 'profile carries remediation');
// Daily cap (spacing, cost of attention).
let capped = s;
for (let i = 0; i < MAX_TRANSFERS_PER_DAY; i++) { const it = nextTransfer(capped, 'power', 100 + i, now); capped = recordTransfer(capped, { item: it, selected: it.correct, operationId: 'c' + i, now }) ; if (capped.transfers.filter(t=>t.topic==='power').length >= MAX_TRANSFERS_PER_DAY) break; }
ok(/délai/.test(transferBlocker(capped, 'power', now + 2)), 'daily cap enforced');
const consolidated = x => ({ ...x, repairs: { ...x.repairs, power: { ...x.repairs.power, state: 'consolidated' } } });
ok(transferBlocker(consolidated(capped), 'power', now + 2 * 86400000) === null, 'cap resets after a day (outside the pre-review window)');
// Persistence round trip.
ok(errorProfile(reload(s)).attempts === 2, 'survives serialisation');
console.log(`${n} transfer assertions passed`);
{ // data minimisation: history is capped
  const { MAX_TRANSFER_HISTORY } = await import('./transfer.mjs');
  let big = { ...consolidated(s), transfers: Array.from({ length: MAX_TRANSFER_HISTORY }, (_, i) => ({ ...s.transfers[0], operationId: 'old' + i, at: now - 10 * 86400000 })) };
  const it2 = nextTransfer(big, 'power', 999, now + 3 * 86400000);
  big = recordTransfer(big, { item: it2, selected: it2.correct, operationId: 'newest', now: now + 3 * 86400000 });
  assert.equal(big.transfers.length, MAX_TRANSFER_HISTORY); assert.equal(big.transfers.at(-1).operationId, 'newest');
  console.log('transfer history capped at ' + MAX_TRANSFER_HISTORY);
}
{ // review findings 2026-12-08
  const { QUIET_BEFORE_REVIEW } = await import('./transfer.mjs');
  const due = s.repairs.power.dueAt;
  assert.match(transferBlocker(s, 'power', due - QUIET_BEFORE_REVIEW + 1), /approche/);
  assert.match(transferBlocker(s, 'power', due + 1), /prête/);
  const forged = { ...nextTransfer(s, 'power', 5, now) }; forged.correct = (forged.correct + 1) % 3;
  assert.throws(() => recordTransfer(s, { item: forged, selected: forged.correct, operationId: 'forged', now }), /refusé/);
  const it3 = nextTransfer(s, 'power', 77, now);
  const s3 = recordTransfer(s, { item: it3, selected: it3.correct, assisted: true, operationId: 'aid', now });
  assert.equal(errorProfile(s3).correct, errorProfile(s).correct); assert.equal(errorProfile(s3).assisted, 1);
  console.log('quiet window before review, forged item refusal, assisted answers not counted: ok');
}
{ // free answer (Phase II): re-checked deterministically, unreadable not recorded
  const { specFromPrompt } = await import('../math-engine/free-answer.mjs');
  const it = nextTransfer(s, 'power', 4242, now);
  const spec = specFromPrompt(it.prompt);
  assert.ok(spec, 'spec recomputed from prompt: ' + it.prompt);
  const ok1 = recordTransfer(s, { item: it, freeAnswer: spec.expected, operationId: 'f1', now });
  const row = ok1.transfers.at(-1);
  assert.equal(row.correct, true); assert.equal(row.mode, 'free'); assert.equal(row.selected, null);
  const bad = recordTransfer(s, { item: it, freeAnswer: '0', operationId: 'f2', now });
  assert.equal(bad.transfers.at(-1).correct, false); assert.ok(bad.transfers.at(-1).misconception);
  assert.throws(() => recordTransfer(s, { item: it, freeAnswer: '', operationId: 'f3', now }));
  assert.ok(errorProfile(bad).misconceptions.every(m => m.label && m.repair), 'labels for every recorded error');
  console.log('free-answer transfers: recorded after deterministic re-check: ok');
}
