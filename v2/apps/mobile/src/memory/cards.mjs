// BAC EXPRESS — flashcards derived ONLY from the learner's real errors and repaired points.
// Nothing is invented: every card points back to a recorded attempt, transfer or repair.
// Philosophy is excluded (written work is never graded automatically, no recto/verso truth).
import { find } from '../../../../packages/learning-engine/guided-rescue.mjs';
import { lookup } from '../../../../packages/learning-engine/chapter-lock.mjs';
import { extendedItems } from '../../../../packages/learning-engine/extended-repair.mjs';
import { MISCONCEPTIONS, generate } from '../../../../packages/math-engine/generator.mjs';
import { newCard, DAY } from './scheduler.mjs';
export const FIRST_REVIEW_DELAY = DAY;

/** Attempt phases that are unassisted measurements (practice/lesson rows are excluded). */
export const ERROR_PHASES = ['diagnostic', 'check', 'delayed'];
const UNKNOWN_REPAIR = 'Reprends la règle étape par étape.';

const subjectOf = topic => lookup(topic)?.subject || null;
const eligibleTopic = topic => typeof topic === 'string' && !!subjectOf(topic) && subjectOf(topic) !== 'philo';
const ruleOf = topic => find(topic)?.rule || lookup(topic)?.rule || null;
const titleOf = topic => find(topic)?.title || lookup(topic)?.point || topic;

/** A multiple-choice item the learner really saw (guided catalogue or physics extended bank). */
function itemFor(topic, itemId) {
  const guided = find(topic)?.items.find(i => i.id === itemId);
  if (guided) return { prompt: guided.prompt, answer: guided.choices[guided.correct], explanation: guided.explanation };
  const ext = extendedItems(topic).find(i => i.id === itemId && i.kind === 'original');
  return ext ? { prompt: ext.prompt, answer: ext.choices[ext.correct], explanation: ext.feedback } : null;
}

/** Correct answer of a generated transfer, recomputed deterministically from its seed. */
function transferAnswer(row) {
  try {
    const item = generate(row.topic, row.seed);
    return item.prompt === row.prompt ? item.choices[item.correct] : null;
  } catch { return null; }
}

function fromTransfer(row) {
  if (!row || !row.misconception || row.correct !== false || !eligibleTopic(row.topic)) return null;
  if (typeof row.operationId !== 'string' || !row.operationId || typeof row.prompt !== 'string' || !row.prompt || !Number.isFinite(row.at)) return null;
  const rule = ruleOf(row.topic);
  if (!rule) return null;
  const m = MISCONCEPTIONS[row.misconception];
  const answer = transferAnswer(row);
  const back = [
    m ? 'Erreur type : ' + m.label + '. ' + m.repair : UNKNOWN_REPAIR,
    answer ? 'Réponse attendue : ' + answer + '.' : null,
    'Règle : ' + rule,
  ].filter(Boolean).join('\n');
  return { id: 'err:transfer:' + row.operationId, topic: row.topic, kind: 'error', front: row.prompt, back,
    source: { type: 'transfer', ref: row.operationId, at: row.at } };
}

function fromAttempt(row) {
  if (!row || row.correct !== false || !ERROR_PHASES.includes(row.phase) || !eligibleTopic(row.topic)) return null;
  if (typeof row.operationId !== 'string' || !row.operationId || !Number.isFinite(row.at)) return null;
  const item = itemFor(row.topic, row.itemId);
  if (!item) return null;
  return { id: 'err:attempt:' + row.operationId, topic: row.topic, kind: 'error', front: item.prompt,
    back: 'Réponse attendue : ' + item.answer + '.\n' + item.explanation,
    source: { type: 'attempt', ref: row.operationId, at: row.at } };
}

const REPAIR_EVENTS = ['rescue.completed', 'extended.graded', 'written.self_check'];
function fromRepair(topic, repair, type, events) {
  if (!repair || typeof repair !== 'object' || !eligibleTopic(topic)) return null;
  const rule = ruleOf(topic);
  if (!rule) return null;
  const ev = events.find(e => e && e.topic === topic && REPAIR_EVENTS.includes(e.type) && Number.isFinite(e.at));
  const at = ev ? ev.at : null;
  return { id: 'rule:' + topic, topic, kind: 'rule', front: 'Énonce la règle : ' + titleOf(topic), back: rule,
    source: { type, ref: topic, at } };
}

/**
 * Card candidates derived from the state, in a stable order, without duplicates
 * (same id, or same front for the same topic). Each carries a fresh FSRS card due at `now`.
 */
export function deriveCards(state, now) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  const events = Array.isArray(state?.events) ? state.events : [];
  const raw = [
    ...(Array.isArray(state?.transfers) ? state.transfers : []).map(fromTransfer),
    ...(Array.isArray(state?.attempts) ? state.attempts : []).map(fromAttempt),
    ...Object.entries(state?.repairs && typeof state.repairs === 'object' ? state.repairs : {}).map(([t, r]) => fromRepair(t, r, 'repair', events)),
    ...Object.entries(state?.extendedRepairs && typeof state.extendedRepairs === 'object' ? state.extendedRepairs : {}).map(([t, r]) => fromRepair(t, r, 'extended_repair', events)),
  ];
  const ids = new Set(), fronts = new Set(), out = [];
  for (const c of raw) {
    if (!c) continue;
    const key = c.topic + '\u0000' + c.front;
    if (ids.has(c.id) || fronts.has(key)) continue;
    ids.add(c.id); fronts.add(key);
    // Spaced, not massed: a new card is first due the next day (review 2026-12-09, M1).
    out.push({ ...c, createdAt: now, fsrs: newCard(now + FIRST_REVIEW_DELAY), suspended: false });
  }
  return out;
}
