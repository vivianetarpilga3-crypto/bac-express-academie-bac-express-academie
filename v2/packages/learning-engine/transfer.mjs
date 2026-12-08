// PROJECT INFINITY — transfer exercises and error profile.
// Pure state transitions. A transfer item is a *new* problem generated after a guided
// repair, on the confirmed stop point only. It is immediate practice: it is recorded,
// diagnosed and fed into the error profile, but never counted as proof of mastery
// (proof stays the delayed, autonomous verification of the historical engine).
import { generate, diagnose, GENERATABLE, MISCONCEPTIONS } from '../math-engine/generator.mjs';
import { auditItem } from '../math-engine/audit.mjs';
import { checkFreeAnswer, specFromPrompt } from '../math-engine/free-answer.mjs';
import { scopedTopics } from './chapter-lock.mjs';
import { find } from './guided-rescue.mjs';

export const MAX_TRANSFERS_PER_DAY = 6;
/** Data minimisation: only the most recent rows are kept on the device. */
export const MAX_TRANSFER_HISTORY = 120;
const DAY = 86400000;
/** No practice on a point in the hours before its delayed check: retention must be measured cold. */
export const QUIET_BEFORE_REVIEW = 12 * 3600000;

/** Why a transfer is (not) available for `topic`; null when allowed. */
export function transferBlocker(state, topic, now) {
  if (!GENERATABLE.includes(topic)) return 'Aucun générateur vérifié pour ce point.';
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

/** Next transfer item for `topic`, never repeating a prompt already seen or in the catalogue. */
export function nextTransfer(state, topic, seed, now) {
  const blocker = transferBlocker(state, topic, now);
  if (blocker) throw new Error(blocker);
  const seen = (state.transfers || []).filter(t => t.topic === topic).map(t => t.prompt);
  const catalogue = find(topic).items.map(i => i.prompt);
  return generate(topic, seed, { exclude: [...seen, ...catalogue] });
}

/** Record an answer. Returns the new state; throws on invalid or duplicate input. */
export function recordTransfer(state, { item, selected, freeAnswer, assisted = false, operationId, now }) {
  if (!item || typeof operationId !== 'string' || !Number.isFinite(now)) throw new Error('Transfert invalide');
  const blocker = transferBlocker(state, item.topic, now);
  if (blocker) throw new Error(blocker);
  if ((state.transfers || []).some(t => t.operationId === operationId)) throw new Error('Réponse déjà enregistrée');
  // Never trust an item handed in from outside: recompute it deterministically.
  const audit = auditItem(item);
  if (!audit.recognised || !audit.ok) throw new Error('Exercice refusé : vérification mathématique impossible.');
  let m, mode = 'choice';
  if (typeof freeAnswer === 'string') {
    // Free answer: re-read and re-check deterministically; an unreadable or ambiguous
    // writing is not recorded (the student is asked to clarify, nothing is guessed).
    const spec = specFromPrompt(item.prompt);
    if (!spec) throw new Error('Réponse libre indisponible pour cet exercice.');
    const r = checkFreeAnswer(freeAnswer, spec.expected, { kind: spec.kind, context: spec.context });
    if (r.status === 'unreadable' || r.status === 'ambiguous') throw new Error(r.feedback);
    m = ['correct', 'equivalent-unsimplified'].includes(r.status) ? null : (r.diagnosis ? { id: r.diagnosis.id } : { id: 'unclassified' });
    selected = null; mode = 'free';
  } else m = diagnose(item, selected);
  const row = {
    operationId, topic: item.topic, itemId: item.id, seed: item.seed, prompt: item.prompt, selected, mode,
    ...(mode === 'free' ? { answer: freeAnswer.slice(0, 200) } : {}),
    correct: m === null, assisted: !!assisted, misconception: m ? m.id : null, at: now,
    evidence: 'immediate_transfer', // explicit: not a delayed proof
  };
  return { ...state, version: state.version + 1, transfers: [...(state.transfers || []), row].slice(-MAX_TRANSFER_HISTORY) };
}

/** Aggregated error profile for the confirmed scope (Learning Profile / Gap Radar input). */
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
