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

import { MAX_TRANSFERS_PER_DAY, MAX_TRANSFER_HISTORY, QUIET_BEFORE_REVIEW, transferBlocker, errorProfile } from './transfer-policy.mjs';
export { MAX_TRANSFERS_PER_DAY, MAX_TRANSFER_HISTORY, QUIET_BEFORE_REVIEW, transferBlocker, errorProfile };
const DAY = 86400000;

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
