// PROJECT INFINITY — transfer policy (when practice is allowed) and error profile.
// Kept apart from transfer.mjs so the first render does not load the generator, the auditor
// and the free-answer checker (web entry budget). transfer.mjs re-exports everything here.
import { GENERATABLE_TOPICS, MISCONCEPTIONS } from '../math-engine/misconceptions.mjs';
import { scopedTopics } from './chapter-lock.mjs';

export const MAX_TRANSFERS_PER_DAY = 6;
/** Data minimisation: only the most recent rows are kept on the device. */
export const MAX_TRANSFER_HISTORY = 120;
const DAY = 86400000;
/** No practice on a point in the hours before its delayed check: retention must be measured cold. */
export const QUIET_BEFORE_REVIEW = 12 * 3600000;

/** Why a transfer is (not) available for `topic`; null when allowed. */
export function transferBlocker(state, topic, now) {
  if (!GENERATABLE_TOPICS.includes(topic)) return 'Aucun générateur vérifié pour ce point.';
  const ctx = state.lockedContext;
  if (!ctx || ctx.subject !== 'maths' || !scopedTopics(ctx).includes(topic)) return 'Ce point dépasse ton point d’arrêt confirmé.';
  const repair = state.repairs?.[topic];
  if (!repair) return 'Termine d’abord la séance guidée de ce point.';
  if (repair.state === 'review' && Number.isFinite(repair.dueAt) && now >= repair.dueAt - QUIET_BEFORE_REVIEW)
    return now >= repair.dueAt ? 'Ta vérification différée est prête : fais-la d’abord, sans entraînement juste avant.' : 'Ta vérification différée approche : pas d’entraînement sur ce point d’ici là.';
  const today = (state.transfers || []).filter(t => t.topic === topic && now - t.at < DAY).length;
  if (today >= MAX_TRANSFERS_PER_DAY) return 'Assez de transferts pour aujourd’hui : la mémoire a besoin d’un délai.';
  return null;
}

export function errorProfile(state) {
  const scope = state.lockedContext ? scopedTopics(state.lockedContext) : [];
  const rows = (state.transfers || []).filter(t => scope.includes(t.topic));
  const counts = {};
  for (const r of rows) if (r.misconception) counts[r.misconception] = (counts[r.misconception] || 0) + 1;
  return {
    attempts: rows.length,
    correct: rows.filter(r => r.correct && !r.assisted).length,
    assisted: rows.filter(r => r.assisted).length,
    misconceptions: Object.entries(counts).sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({ id, count, label: MISCONCEPTIONS[id]?.label || (id === 'unclassified' ? 'Erreur non classée' : id), repair: MISCONCEPTIONS[id]?.repair || (id === 'unclassified' ? 'Ta réponse ne correspond à aucune erreur type connue : reprends la règle étape par étape.' : '') })),
  };
}
