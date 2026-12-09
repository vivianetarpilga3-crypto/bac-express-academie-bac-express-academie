// AutoPilot+ — one next best action, with the reason shown to the student.
// Builds on chapterAction (Course Lock, delayed proofs) and adds resume, memory
// reviews, transfer practice and course study, in a fixed pedagogical priority:
//   delayed proof > resume > guided repair > memory cards > transfer > study > wait.
// Pure and deterministic; external signals (due flashcards, resume point) are injected.
import { chapterAction } from './chapter-autopilot.mjs';
import { lookup, scopedTopics } from './chapter-lock.mjs';
import { transferBlocker } from './transfer-policy.mjs';
import { physicsBlocker } from './physics-blocker.mjs';

const DAY = 86400000;
export const KINDS = ['course_required', 'resume', 'proof', 'repair', 'memory', 'transfer', 'study', 'wait'];

/**
 * @param state persisted state
 * @param now ms
 * @param opts {stressZero=false, dueCards=0, resume=null}
 * @returns {{kind, topic?, reason, minutes, action?, alternatives:[{kind, reason}]}}
 */
export function nextBestAction(state, now, { stressZero = false, dueCards = 0, resume = null } = {}) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  if (!state.lockedContext) {
    return { kind: 'course_required', reason: 'Indique d’abord le dernier point que tu as étudié : tout part de ton cours.', minutes: 2, alternatives: [] };
  }
  const base = chapterAction(state, now);
  const topic = base.topic, point = lookup(topic)?.point || topic;
  const candidates = [];

  if (['review', 'extended_review'].includes(base.kind)) {
    candidates.push({ kind: 'proof', topic, minutes: 3, action: base, reason: `Ta vérification différée sur « ${point} » est prête : c’est elle qui prouve que tu as retenu, sans aide.` });
  }
  if (resume && resume.topic && scopedTopics(state.lockedContext).includes(resume.topic)) {
    candidates.push({ kind: 'resume', topic: resume.topic, minutes: 3, reason: 'Tu t’es arrêté en cours de route : on reprend exactement à la même étape.', resume });
  }
  if (['rescue', 'extended_rescue'].includes(base.kind)) {
    candidates.push({ kind: 'repair', topic, minutes: stressZero ? 5 : 10, action: base, reason: `Séance guidée sur « ${point} » : diagnostic, règle, exercice, puis une variante.` });
  }
  if (dueCards > 0) {
    const n = stressZero ? Math.min(dueCards, 5) : dueCards;
    candidates.push({ kind: 'memory', topic, minutes: Math.max(2, Math.ceil(n * 0.5)), cards: n, reason: `${n} carte${n > 1 ? 's' : ''} de mémorisation (erreurs et règles de ton point) arrive${n > 1 ? 'nt' : ''} à échéance : les revoir maintenant consolide la mémoire.` });
  }
  if (!stressZero && ((base.subject === 'maths' && transferBlocker(state, topic, now) === null) || (base.subject === 'physics' && physicsBlocker(state, topic, now) === null))) {
    candidates.push({ kind: 'transfer', topic, minutes: 5, reason: `Une variante inédite sur « ${point} » pour vérifier que la méthode tient hors de l’exemple.` });
  }
  const lastStudy = state.lastStudyAt?.[topic];
  // Reading the course within 24 h of a delayed check makes that check "aidée" (reviewAssisted):
  // never suggest it when a proof is due or arrives within a day, or the student loses the proof.
  const proofSoon = candidates.some(c => c.kind === 'proof') || (Number.isFinite(base.dueAt) && base.dueAt - now <= DAY);
  if (!proofSoon && (!Number.isFinite(lastStudy) || now - lastStudy > 3 * DAY)) {
    candidates.push({ kind: 'study', topic, minutes: 5, reason: `Relis l’essentiel de « ${point} » : cours d’abord, avant de t’entraîner.` });
  }
  if (!candidates.length) {
    const due = base.dueAt;
    candidates.push({ kind: 'wait', topic, minutes: 0, dueAt: Number.isFinite(due) ? due : null,
      reason: Number.isFinite(due) ? 'Rien d’utile à forcer aujourd’hui : la prochaine vérification arrive bientôt. Laisse travailler la mémoire.' : 'Ce point est à jour. Tu peux revoir le cours ou explorer le laboratoire.' });
  }
  const [best, ...rest] = candidates;
  // Stress Zéro: a single short mission, alternatives hidden.
  return { ...best, alternatives: stressZero ? [] : rest.slice(0, 2).map(({ kind, reason, minutes }) => ({ kind, reason, minutes })) };
}
