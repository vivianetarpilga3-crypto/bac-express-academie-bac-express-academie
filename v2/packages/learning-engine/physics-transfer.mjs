// Physics transfer exercises (free answer with units), same rules as maths transfers:
// course first (an extended repair exists on the confirmed point), stop point, quiet
// window before the delayed check, daily cap, item recomputed from its seed, and never
// counted as a proof of mastery.
import { scopedTopics, confirmContext } from './chapter-lock.mjs';
import { generatePhysics, diagnosePhysics, PHYSICS_TOPICS } from '../physics-engine/generator.mjs';
import { MAX_TRANSFERS_PER_DAY, MAX_TRANSFER_HISTORY, QUIET_BEFORE_REVIEW } from './transfer.mjs';
const DAY = 86400000;
const MAX_ANSWER = 80;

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

export function nextPhysicsTransfer(state, topic, seed, now) {
  const b = physicsBlocker(state, topic, now);
  if (b) throw new Error(b);
  const exclude = (state.physicsTransfers || []).filter(t => t.topic === topic).map(t => t.prompt);
  return generatePhysics(topic, seed >>> 0, { exclude });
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
