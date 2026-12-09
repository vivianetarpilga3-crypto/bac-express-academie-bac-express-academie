import assert from 'node:assert/strict';
import { syncCards, proofQuiet, dueCards, reviewCard, suspendCard, nextReminderAt, dueCountAt, memoryStats, validateMemory, updateMemorySettings, MAX_REVIEW_HISTORY } from './memory.mjs';
import { learner, ctxFor, T0, DAY } from './fixture.test-helper.mjs';
import { initial } from '../../../../packages/learning-engine/guided-rescue.mjs';
// Cards are first due one day after creation (spacing): the scenarios below are written
// at review time, so they sync the cards as created one day earlier.
const syncAt = (st, t) => syncCards(st, t - DAY);
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const json = x => JSON.parse(JSON.stringify(x));
// Scenarios below run after the delayed proofs (repairs consolidated): no quiet window.
const calm = st => ({ ...st, repairs: Object.fromEntries(Object.entries(st.repairs || {}).map(([k, r]) => [k, { ...r, state: 'consolidated' }])) });
const raw = calm(learner());
const evidence = s => json({ attempts: s.attempts, repairs: s.repairs, transfers: s.transfers, events: s.events });
const proof = evidence(raw);

// Legacy state without memory works everywhere.
ok(dueCards(raw, T0).length === 0 && memoryStats(raw, T0).total === 0 && nextReminderAt(raw, T0) === null, 'state without memory');
const legacy = syncAt({ ...initial(), lockedContext: ctxFor('power') }, T0);
ok(legacy.memory && Object.keys(legacy.memory.cards).length === 0, 'empty legacy state gets an empty memory');

// Sync is idempotent.
let s = syncAt(raw, T0);
ok(Object.keys(s.memory.cards).length === 6, '6 cards');
ok(syncAt(s, T0 + DAY) === s, 'second sync is a no-op (same object)');
assert.deepEqual(syncAt(json(s), T0 + DAY), json(s)); n++;

// Zero mixing: tangent (another chapter) is never offered by default.
const due = dueCards(s, T0);
ok(due.length === 4 && due.every(c => c.topic === 'power'), 'only the confirmed stop point');
const tangentId = Object.keys(s.memory.cards).find(id => s.memory.cards[id].topic === 'tangent');
assert.throws(() => reviewCard(s, { cardId: tangentId, rating: 'good', operationId: 'x', now: T0 }), /point d’arrêt/); n++;
ok(memoryStats(s, T0).due === 4 && memoryStats(s, T0).byTopic.tangent.total === 2, 'stats: scoped due, full inventory');
ok(dueCards({ ...s, lockedContext: undefined }, T0).length === 0, 'no confirmed context → nothing');
{ // Progression must agree with AutoPilot: the daily limit caps what is shown as "à revoir".
  const lim = updateMemorySettings(s, { dailyLimit: 1 });
  const one = reviewCard(lim, { cardId: due[0].id, rating: 'good', operationId: 'lim', now: T0 });
  const st = memoryStats(one, T0 + 1000);
  ok(st.due === 0 && st.due === dueCards(one, T0 + 1000).length && st.backlog === 3, 'stats.due respects the daily limit; backlog stays visible');
}
const all = updateMemorySettings(s, { includeOtherChapters: true });
ok(dueCards(all, T0).length === 6, 'explicit opt-in includes other chapters');
assert.throws(() => updateMemorySettings(s, { foo: 1 })); n++;
assert.throws(() => updateMemorySettings(s, { dailyLimit: -3 })); n++;
ok(dueCards(s, T0, { limit: 2 }).length === 2, 'limit');

// Review: idempotency key, not-due refusal, suspension.
const id = due[0].id;
const s1 = reviewCard(s, { cardId: id, rating: 'good', operationId: 'op-1', now: T0 });
ok(s1.memory.reviews.length === 1 && s1.memory.cards[id].fsrs.reps === 1, 'review recorded');
assert.throws(() => reviewCard(s1, { cardId: id, rating: 'good', operationId: 'op-1', now: T0 + 1 }), /déjà/); n++;
assert.throws(() => reviewCard(s1, { cardId: id, rating: 'good', operationId: 'op-2', now: T0 + 1000 }), /pas encore/); n++;
assert.throws(() => reviewCard(s1, { cardId: 'nope', rating: 'good', operationId: 'op-3', now: T0 }), /inconnue/); n++;
assert.throws(() => reviewCard(s1, { cardId: id, rating: 'meh', operationId: 'op-4', now: T0 }), /invalide/); n++;
const sus = suspendCard(s1, { cardId: due[1].id });
assert.throws(() => reviewCard(sus, { cardId: due[1].id, rating: 'good', operationId: 'op-5', now: T0 }), /suspendue/); n++;
ok(!dueCards(sus, T0).some(c => c.id === due[1].id), 'suspended card hidden');
ok(suspendCard(sus, { cardId: due[1].id, suspended: false }).memory.cards[due[1].id].suspended === false, 'unsuspend');
ok(memoryStats(s, T0).retentionEstimate === null && memoryStats(s1, T0 + 60000).retentionEstimate === null && memoryStats(s1, T0 + 60000).retentionSample === 1, 'retention hidden until 5 reviewed cards (no "100 %" after one review)');

// Reviews never touch mastery evidence.
assert.deepEqual(evidence(s1), proof); n++;
ok(s1.version === raw.version + 1, 'state version bumped');

// JSON round trip (SQLite / localStorage) is lossless and still reviewable.
const rt = json(s1);
assert.deepEqual(rt, s1); n++;
assert.deepEqual(reviewCard(rt, { cardId: due[2].id, rating: 'hard', operationId: 'op-6', now: T0 + 5 }), reviewCard(s1, { cardId: due[2].id, rating: 'hard', operationId: 'op-6', now: T0 + 5 })); n++;

// Validation: repair or explicit rejection.
assert.throws(() => validateMemory('oops'), /objet/); n++;
assert.throws(() => validateMemory({ cards: [] }), /cartes/); n++;
assert.throws(() => validateMemory({ cards: {}, reviews: {} }), /historique/); n++;
const broken = json(s1.memory); broken.cards[id].fsrs.stability = 'x'; broken.reviews.push({ junk: true }); broken.settings.dailyLimit = 0;
const fixed = validateMemory(broken);
ok(!fixed.memory.cards[id] && fixed.memory.reviews.length === 1 && fixed.memory.settings.dailyLimit === 50 && fixed.repaired.length === 3, 'corrupt parts repaired: ' + fixed.repaired);
const resynced = syncAt({ ...s1, memory: broken }, T0 + 10);
ok(resynced.memory.cards[id] && resynced.memory.cards[id].fsrs.reps === 0, 'dropped card regenerated from its real source');
ok(Object.keys(validateMemory({ cards: { a: { id: 'a', topic: 'freedom', kind: 'rule', front: 'x', back: 'y', source: { type: 'repair', ref: 'freedom', at: null }, createdAt: 1, fsrs: s1.memory.cards[id].fsrs, suspended: false } } }).memory.cards).length === 0, 'philosophy card rejected');

// Reminders.
ok(nextReminderAt(s, T0) === T0 && dueCountAt(s, T0) === 4, 'cards due now');
let done = s; due.forEach((c, i) => { done = reviewCard(done, { cardId: c.id, rating: 'good', operationId: 'd' + i, now: T0 }); });
const at = nextReminderAt(done, T0);
ok(at > T0 && at === Math.min(...due.map(c => done.memory.cards[c.id].fsrs.due)), 'next reminder = earliest due');
ok(dueCountAt(done, at) >= 1, 'count at reminder');

// Daily cap.
const capped = updateMemorySettings(s, { dailyLimit: 2 });
let c2 = capped; dueCards(c2, T0).forEach((c, i) => { c2 = reviewCard(c2, { cardId: c.id, rating: 'again', operationId: 'c' + i, now: T0 }); });
ok(dueCards(c2, T0 + 20 * 60000).length === 0, 'daily cap reached');
assert.throws(() => reviewCard(c2, { cardId: due[3].id, rating: 'good', operationId: 'c9', now: T0 + 1 }), /Limite/); n++;
ok(nextReminderAt(c2, T0 + 1) === T0 + DAY, 'reminder after the cap window');

// History cap (minimisation).
let big = updateMemorySettings(s, { dailyLimit: 500, includeOtherChapters: false }), now = T0, k = 0;
while (k < MAX_REVIEW_HISTORY + 40) { const d = dueCards(big, now); if (!d.length) { now += 60000; continue; } big = reviewCard(big, { cardId: d[0].id, rating: 'again', operationId: 'h' + k, now }); k++; if (k % 400 === 0) now += DAY; }
ok(big.memory.reviews.length === MAX_REVIEW_HISTORY && big.memory.reviews.at(-1).operationId === 'h' + (k - 1), 'history capped at ' + MAX_REVIEW_HISTORY);

// 30-day simulation: daily session, mostly good, a lapse every 5th review.
let sim = s, day = 0, total = 0, lapses = 0;
for (day = 0; day < 30; day++) {
  const t = T0 + day * DAY;
  sim = json(syncAt(sim, t)); // persisted between sessions
  const end = t + 12 * 3600000; let cursor = t;
  for (let guard = 0; guard < 200; guard++) {
    const d = dueCards(sim, cursor);
    if (!d.length) { const nx = nextReminderAt(sim, cursor); if (nx === null || nx > end) break; cursor = nx; continue; }
    const rating = total % 5 === 4 ? 'again' : 'good'; if (rating === 'again') lapses++;
    sim = reviewCard(sim, { cardId: d[0].id, rating, operationId: 'sim-' + total, now: cursor }); total++; cursor += 60000;
  }
  ok(dueCards(sim, end).length === 0, 'day ' + day + ' cleared');
}
const st = memoryStats(sim, T0 + 30 * DAY);
ok(st.reviewedToday === 0 || st.reviewedToday <= total, 'coherent counter');
ok(sim.memory.reviews.length === total && total > 8 && total < 200, 'reviews logged: ' + total);
const powerCards = Object.values(sim.memory.cards).filter(c => c.topic === 'power');
ok(powerCards.every(c => c.fsrs.reps >= 2 && c.fsrs.stability > 1), 'every in-scope card practised and stabilised');
ok(Object.values(sim.memory.cards).filter(c => c.topic === 'tangent').every(c => c.fsrs.reps === 0), 'other chapter never reviewed');
ok(powerCards.every(c => c.fsrs.due > T0 + 29 * DAY), 'schedule pushed forward');
ok(st.retentionSample === powerCards.length && (powerCards.length >= 5 || st.retentionEstimate === null), 'retention hidden below 5 reviewed cards');
{ // From 5 reviewed cards the FSRS estimate is shown, and stays a probability.
  let w = updateMemorySettings(sim, { includeOtherChapters: true, dailyLimit: 500 }); let c = T0 + 31 * DAY, i = 0;
  for (; i < 20; i++) { const d = dueCards(w, c).filter(x => w.memory.cards[x.id].fsrs.reps === 0); if (!d.length) break; w = reviewCard(w, { cardId: d[0].id, rating: 'good', operationId: 'w' + i, now: c }); c += 60000; }
  const sw = memoryStats(w, c + DAY);
  ok(sw.retentionSample >= 5 && sw.retentionEstimate > 0.5 && sw.retentionEstimate <= 1, 'retention estimate ' + sw.retentionEstimate?.toFixed(3) + ' on ' + sw.retentionSample + ' cards');
}
const ordered = sim.memory.reviews.map(r => r.at); ok(ordered.every((a, i) => !i || a >= ordered[i - 1]), 'chronological log');
assert.deepEqual(evidence(sim), proof); n++;
{ // review 2026-12-09 (M1): spaced first review, quiet window before the delayed proof, rule card = studied
  const live = learner(), r = live.repairs.power;
  const fresh = syncCards(live, T0);
  ok(dueCards(fresh, T0).length === 0, 'a new card is not due the same minute (no massed repetition)');
  if (r?.state === 'review' && Number.isFinite(r.dueAt)) {
    ok(proofQuiet(fresh, 'power', r.dueAt - 1), 'quiet window before the delayed proof');
    ok(dueCards(fresh, r.dueAt - 1).every(c => c.topic !== 'power'), 'no card on a point whose proof is imminent');
  }
  const ruleId = Object.keys(s.memory.cards).find(id => id.startsWith('rule:power'));
  if (ruleId) { const after = reviewCard(s, { cardId: ruleId, rating: 'good', operationId: 'rule-1', now: T0 }); ok(after.lastStudyAt?.power === T0, 'rule card review counts as studying'); }
}
console.log(n + ' memory engine assertions passed (' + total + ' simulated reviews over 30 days)');
