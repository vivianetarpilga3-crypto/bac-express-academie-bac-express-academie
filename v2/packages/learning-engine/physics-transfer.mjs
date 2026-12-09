// Physics transfer exercises (free answer with units), same rules as maths transfers:
// course first (an extended repair exists on the confirmed point), stop point, quiet
// window before the delayed check, daily cap, item recomputed from its seed, and never
// counted as a proof of mastery.
import { physicsBlocker } from './physics-blocker.mjs';
import { generatePhysics, diagnosePhysics } from '../physics-engine/generator.mjs';
import { MAX_TRANSFER_HISTORY } from './transfer-policy.mjs';
const MAX_ANSWER = 80;

export { physicsBlocker };

export function nextPhysicsTransfer(state, topic, seed, now) {
  const b = physicsBlocker(state, topic, now);
  if (b) throw new Error(b);
  const exclude = (state.physicsTransfers || []).filter(t => t.topic === topic).map(t => t.prompt);
  return generatePhysics(topic, seed >>> 0, { exclude });
}

/** Exact resume: the same item, regenerated from its seed, only while practice is allowed. */
export function physicsItemFromSeed(state, topic, seed, now) {
  const b = physicsBlocker(state, topic, now);
  if (b) throw new Error(b);
  return generatePhysics(topic, seed >>> 0);
}

export function recordPhysicsTransfer(state, { topic, seed, answer, assisted = false, operationId, now }) {
  if (typeof operationId !== 'string' || !Number.isFinite(now) || typeof answer !== 'string' || answer.length > MAX_ANSWER) throw new Error('Transfert invalide');
  const b = physicsBlocker(state, topic, now);
  if (b) throw new Error(b);
  if ((state.physicsTransfers || []).some(t => t.operationId === operationId)) throw new Error('Réponse déjà enregistrée');
  // Never trust an item handed in from outside: regenerate it from its seed.
  const item = generatePhysics(topic, seed >>> 0);
  const d = diagnosePhysics(item, answer);
  const row = { operationId, topic, itemId: item.id, seed: item.seed, prompt: item.prompt, answer, correct: d.ok, assisted: !!assisted,
    misconception: d.ok ? null : d.id, at: now, evidence: 'immediate_transfer' };
  return { state: { ...state, version: state.version + 1, physicsTransfers: [...(state.physicsTransfers || []), row].slice(-MAX_TRANSFER_HISTORY) }, diagnosis: d, item };
}
