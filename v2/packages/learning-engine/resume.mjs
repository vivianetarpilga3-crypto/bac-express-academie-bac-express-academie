// Exact resumption of interrupted activities beyond guided sessions (which already
// resume through rescue-draft): transfer item, delayed verification, card review.
// A resume point is refused when it is stale, outside the confirmed scope, or when the
// confirmed course changed since (contextRevision), so nothing resumes "elsewhere".
import { scopedTopics } from './chapter-lock.mjs';
import { auditItem } from '../math-engine/audit.mjs';
import { transferBlocker } from './transfer-policy.mjs';
import { physicsBlocker } from './physics-blocker.mjs';
import { PHYSICS_TOPICS } from '../physics-engine/topics.mjs';

export const RESUME_TTL = 48 * 3600000;
export const RESUME_KINDS = ['transfer', 'physics', 'review', 'memory'];
// A physics transfer is stored as its seed only: the item is regenerated deterministically.
const validSeed = x => Number.isInteger(x) && x >= 0 && x <= 0xFFFFFFFF;

export function setResume(state, { kind, topic, payload = {}, now }) {
  if (!RESUME_KINDS.includes(kind)) throw new Error('Reprise inconnue');
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  if (!state.lockedContext || !scopedTopics(state.lockedContext).includes(topic)) throw new Error('Reprise hors de ton point d’arrêt');
  if (kind === 'transfer') {
    const a = auditItem(payload.item || {});
    if (!a.recognised || !a.ok) throw new Error('Exercice de reprise invalide');
  }
  if (kind === 'physics' && (!PHYSICS_TOPICS.includes(topic) || !validSeed(payload.seed))) throw new Error('Exercice de reprise invalide');
  const point = { kind, topic, payload: JSON.parse(JSON.stringify(payload)), contextRevision: state.contextRevision || 0, at: now };
  return { ...state, resume: point };
}

/** The valid resume point, or null (stale / other course / out of scope / malformed). */
export function getResume(state, now) {
  try {
    const r = state.resume;
    if (!r || typeof r !== 'object' || !RESUME_KINDS.includes(r.kind) || !Number.isFinite(r.at)) return null;
    if (now - r.at > RESUME_TTL || now < r.at) return null;
    if ((state.contextRevision || 0) !== r.contextRevision) return null;
    if (!state.lockedContext || !scopedTopics(state.lockedContext).includes(r.topic)) return null;
    if (r.kind === 'transfer') {
      const item = r.payload?.item;
      if (!item || typeof item.prompt !== 'string') return null;
      const a = auditItem(item); if (!a.recognised || !a.ok) return null;
      // Never bring back practice that is no longer allowed (proof due, quiet window, cap).
      if (transferBlocker(state, r.topic, now) !== null) return null;
    }
    if (r.kind === 'physics') {
      if (!PHYSICS_TOPICS.includes(r.topic) || !validSeed(r.payload?.seed)) return null;
      if (physicsBlocker(state, r.topic, now) !== null) return null;
    }
    return r;
  } catch { return null; } // a corrupted resume point must never break the app
}

export function clearResume(state) {
  if (!state.resume) return state;
  const { resume, ...rest } = state;
  return rest;
}
