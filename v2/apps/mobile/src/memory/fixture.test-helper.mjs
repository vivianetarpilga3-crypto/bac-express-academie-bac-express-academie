// Test-only helper: builds a learner state through the REAL engine paths (no hand-made rows).
import { initial, begin, advance, finish, find } from '../../../../packages/learning-engine/guided-rescue.mjs';
import { lookup, confirmContext } from '../../../../packages/learning-engine/chapter-lock.mjs';
import { nextTransfer, recordTransfer } from '../../../../packages/learning-engine/transfer.mjs';
export const DAY = 86400000;
export const T0 = Date.UTC(2026, 11, 8, 9);
export const ctxFor = id => { const t = lookup(id); return confirmContext({ topic: t.id, subject: t.subject, chapter: t.chapter, point: t.point, session: 2027, confirmed: true, method: 'selection' }); };
const wrongOf = q => [0, 1, 2].find(i => i !== q.correct);
/** Guided rescue on `topic`: diagnostic and check answered as given ('wrong'|'right'). */
export function rescue(state, topic, id, { diagnostic = 'wrong', check = 'wrong' } = {}, now = T0) {
  const items = find(topic).items;
  let f = begin(topic, id);
  f = advance(f, { type: 'answer', selected: diagnostic === 'wrong' ? wrongOf(items[0]) : items[0].correct });
  f = advance(f, { type: 'continue' });
  f = advance(f, { type: 'answer', selected: wrongOf(items[1]) }); // practice error: assisted, must NOT create a card
  f = advance(f, { type: 'continue' });
  f = advance(f, { type: 'answer', selected: check === 'wrong' ? wrongOf(items[2]) : items[2].correct });
  return finish(state, f, now);
}
/** A learner on maths "power" with real errors on power and on tangent (another chapter's point). */
export function learner() {
  let s = { ...initial(), lockedContext: ctxFor('power'), contextRevision: 1 };
  s = rescue(s, 'power', 'r-power');
  s = rescue({ ...s, lockedContext: ctxFor('tangent') }, 'tangent', 'r-tangent', { diagnostic: 'wrong', check: 'right' });
  s = { ...s, lockedContext: ctxFor('power') };
  const item = nextTransfer(s, 'power', 11, T0);
  s = recordTransfer(s, { item, selected: wrongOf(item), operationId: 'tr-1', now: T0 });
  const ok = nextTransfer(s, 'power', 12, T0);
  s = recordTransfer(s, { item: ok, selected: ok.correct, operationId: 'tr-2', now: T0 + 1 });
  return s;
}
