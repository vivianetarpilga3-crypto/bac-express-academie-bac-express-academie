import assert from 'node:assert/strict';
import { initial } from './guided-rescue.mjs';
import { selectCourse } from './course-first.mjs';
import { lookup, confirmContext } from './chapter-lock.mjs';
import { startDraft, stepDraft, completeDraft } from './rescue-draft.mjs';
import { nextBestAction, KINDS } from './autopilot-plus.mjs';
import { QUIET_BEFORE_REVIEW } from './transfer.mjs';
import { setResume, getResume, clearResume, RESUME_TTL } from './resume.mjs';
import { nextTransfer } from './transfer.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const ctxFor = id => { const t = lookup(id); return confirmContext({ topic: t.id, subject: t.subject, chapter: t.chapter, point: t.point, session: 2027, confirmed: true, method: 'selection' }); };
const now = Date.UTC(2026, 11, 8, 10);
const base = { ...initial(), lockedContext: ctxFor('power'), contextRevision: 1, course: selectCourse('power', 'selection') };

// Course first.
const none = nextBestAction(initial(), now);
ok(none.kind === 'course_required' && /cours/.test(none.reason), 'no stop point → course required');
assert.throws(() => nextBestAction(base, NaN)); n++;
// Before repair: guided repair first, then study, never transfer.
let a = nextBestAction(base, now);
ok(a.kind === 'repair' && a.reason.length > 20, 'repair first');
ok(!a.alternatives.some(x => x.kind === 'transfer'), 'no transfer before repair');
ok(KINDS.includes(a.kind), 'kind is known');
// Complete the guided rescue.
let d = startDraft(base, 'power', 'r');
for (const [phase, act] of [['diagnostic', { type: 'answer', selected: 0 }], ['lesson', { type: 'continue' }], ['practice', { type: 'answer', selected: 0 }], ['feedback', { type: 'continue' }], ['check', { type: 'answer', selected: 0 }]]) d = stepDraft(d, 'r', phase, act);
const s = completeDraft(JSON.parse(JSON.stringify(d)), 'r', now);
a = nextBestAction(s, now);
ok(a.kind === 'transfer', 'after repair: transfer practice offered');
// Memory cards come before transfer; Stress Zéro caps to 5 cards and hides alternatives.
a = nextBestAction(s, now, { dueCards: 12 });
ok(a.kind === 'memory' && a.cards === 12 && a.alternatives[0].kind === 'transfer', 'memory before transfer');
const z = nextBestAction(s, now, { dueCards: 12, stressZero: true });
ok(z.kind === 'memory' && z.cards === 5 && z.alternatives.length === 0, 'stress zero: one short mission');
ok(nextBestAction(s, now, { stressZero: true }).kind !== 'transfer', 'stress zero: no transfer');
// Quiet window before the delayed proof: no transfer.
const due = s.repairs.power.dueAt;
ok(nextBestAction(s, due - QUIET_BEFORE_REVIEW + 1).kind !== 'transfer', 'no transfer right before review');
// Reading the course right before a delayed proof would make it "aidée": never suggested then.
for (const t of [due + 1, due - 3600000, due - 20 * 3600000]) {
  const x = nextBestAction(s, t);
  ok(x.kind !== 'study' && !x.alternatives.some(y => y.kind === 'study'), 'no study suggestion when proof is due or within 24 h');
}
// Delayed proof outranks everything but resume.
a = nextBestAction(s, due + 1, { dueCards: 3 });
ok(a.kind === 'proof' && a.action.kind === 'review', 'delayed proof first when due');
// Resume first, but only inside the scope.
const item = nextTransfer(s, 'power', 3, now);
const r = setResume(s, { kind: 'transfer', topic: 'power', payload: { item }, now });
a = nextBestAction(r, now + 1000, { resume: getResume(r, now + 1000) });
ok(a.kind === 'resume', 'interrupted transfer resumed first when no proof is due');
// review 2026-12-09 (M2): the delayed proof always wins; practice is never resumed right before/at it.
ok(getResume(r, due + 1) === null && getResume(r, due - QUIET_BEFORE_REVIEW + 1) === null, 'no transfer resume when proof due or imminent');
a = nextBestAction(r, due + 1, { resume: { topic: 'power' } });
ok(a.kind === 'proof' && a.alternatives[0].kind === 'resume', 'proof first, even with a resume point');
ok(getResume({ ...r, resume: { kind: 'transfer', topic: 'power', at: now, contextRevision: 1, payload: null } }, now + 5) === null, 'corrupted resume point → null, no crash');
ok(nextBestAction(s, now, { resume: { topic: 'geo' } }).kind !== 'resume', 'out-of-scope resume ignored');
// Studied recently and nothing due → wait, with explanation.
const fresh = { ...s, lastStudyAt: { power: now }, transfers: [] };
const w = nextBestAction(fresh, due - QUIET_BEFORE_REVIEW + 1);
ok(w.kind === 'wait' && w.dueAt === due && /mémoire/.test(w.reason), 'wait explains why');

// resume.mjs
ok(getResume(r, now + RESUME_TTL + 1) === null, 'stale resume dropped');
ok(getResume({ ...r, contextRevision: 2 }, now) === null, 'other course → no resume');
ok(getResume({ ...r, lockedContext: ctxFor('geo') }, now) === null, 'out of scope → no resume');
ok(getResume(r, now - 1) === null, 'future-dated resume refused');
const forged = JSON.parse(JSON.stringify(r)); forged.resume.payload.item.correct = (item.correct + 1) % 3;
ok(getResume(forged, now) === null, 'forged item refused');
assert.throws(() => setResume(s, { kind: 'transfer', topic: 'power', payload: { item: forged.resume.payload.item }, now }), /invalide/); n++;
assert.throws(() => setResume(s, { kind: 'transfer', topic: 'geo', payload: { item }, now }), /point d’arrêt/); n++;
assert.throws(() => setResume(s, { kind: 'video', topic: 'power', now }), /inconnue/); n++;
ok(getResume(JSON.parse(JSON.stringify(r)), now + 5).payload.item.prompt === item.prompt, 'exact item survives reload');
ok(!('resume' in clearResume(r)) && clearResume(s) === s, 'clear');
console.log(`${n} autopilot+/resume assertions passed`);
