// Light rules for physics transfers (no generator import): course first, stop point,
// quiet window before the delayed check, daily cap.
import { scopedTopics, confirmContext } from './chapter-lock.mjs';
import { PHYSICS_TOPICS } from '../physics-engine/topics.mjs';
import { MAX_TRANSFERS_PER_DAY, QUIET_BEFORE_REVIEW } from './transfer-policy.mjs';
const DAY = 86400000;

export function physicsBlocker(state, topic, now) {
  if (!PHYSICS_TOPICS.includes(topic)) return 'Pas d’exercice de transfert vérifié pour ce point.';
  if (!state.lockedContext) return 'Confirme d’abord ton point d’arrêt.';
  const c = confirmContext(state.lockedContext);
  if (c.subject !== 'physics' || !scopedTopics(c).includes(topic)) return 'Ce point est au-delà de ton point d’arrêt.';
  const r = state.extendedRepairs?.[topic];
  if (!r) return 'Fais d’abord la séance guidée sur ce point : le transfert vient après le cours.';
  if (Number.isFinite(r.dueAt) && r.state === 'review') {
    if (now >= r.dueAt) return 'Ta vérification différée est prête : fais-la d’abord.';
    if (r.dueAt - now < QUIET_BEFORE_REVIEW) return 'Ta vérification différée approche : laisse ta mémoire travailler.';
  }
  const today = (state.physicsTransfers || []).filter(t => t.topic === topic && now - t.at < DAY).length;
  if (today >= MAX_TRANSFERS_PER_DAY) return 'Assez de transferts pour aujourd’hui sur ce point : reviens après un délai.';
  return null;
}

