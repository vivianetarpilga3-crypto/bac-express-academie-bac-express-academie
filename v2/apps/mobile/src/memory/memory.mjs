// BAC EXPRESS — memory engine: pure state transitions over `state.memory`.
//   state.memory = { cards: {[id]: card}, reviews: [row], settings: {dailyLimit, includeOtherChapters} }
// Card reviews are retrieval practice, NOT proof of mastery: this module never reads or
// writes `attempts`, `repairs`, `transfers` or `events` except to derive cards from them.
// Zero mixing: by default only the topics of the confirmed stop point are reviewed.
import { scopedTopics, lookup } from '../../../../packages/learning-engine/chapter-lock.mjs';
import { isValidCard, isDue, rate, retrievability, RATINGS, DAY } from './scheduler.mjs';
import { deriveCards } from './cards.mjs';
// Re-exported so lazy screens receive one module from App instead of importing it themselves:
// a module imported by two async chunks lands in Metro's __common chunk, loaded at first render.
export { previewIntervals, formatInterval } from './scheduler.mjs';
export { fsrsShadow } from '../fsrs-shadow.mjs';
import { QUIET_BEFORE_REVIEW } from '../../../../packages/learning-engine/transfer-policy.mjs';

/** True when a delayed proof on this topic is due or close: cards on it wait (no last-minute cramming). */
export function proofQuiet(state, topic, now) {
  const r = state?.repairs?.[topic] || state?.extendedRepairs?.[topic];
  return !!r && r.state === 'review' && Number.isFinite(r.dueAt) && now >= r.dueAt - QUIET_BEFORE_REVIEW;
}

export const MAX_REVIEW_HISTORY = 500;
export const DEFAULT_SETTINGS = Object.freeze({ dailyLimit: 50, includeOtherChapters: false, reminders: false });
/** Data minimisation: at most this many cards are kept (new ones stop being added). */
export const MAX_CARDS = 300;
export const emptyMemory = () => ({ cards: {}, reviews: [], settings: { ...DEFAULT_SETTINGS } });

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = v => typeof v === 'string' && v.length > 0;
const eligibleTopic = t => str(t) && !!lookup(t) && lookup(t).subject !== 'philo';

function validCard(id, c) {
  return isObj(c) && c.id === id && eligibleTopic(c.topic) && ['error', 'rule'].includes(c.kind) && str(c.front) && str(c.back)
    && isObj(c.source) && str(c.source.type) && str(c.source.ref) && (c.source.at === null || Number.isFinite(c.source.at))
    && Number.isFinite(c.createdAt) && isValidCard(c.fsrs) && typeof c.suspended === 'boolean';
}
const validReview = r => isObj(r) && str(r.operationId) && str(r.cardId) && str(r.topic) && RATINGS.includes(r.rating)
  && Number.isFinite(r.at) && Number.isFinite(r.due) && (r.r === null || Number.isFinite(r.r));

/**
 * Validate a persisted memory object. Missing memory → empty memory. Individual corrupt
 * cards/reviews and invalid settings are repaired (dropped / reset) and listed in `repaired`.
 * A structurally wrong object (not an object, cards not an object, reviews not an array) is
 * rejected with an explicit error: the caller decides whether to reset it.
 */
export function validateMemory(raw) {
  if (raw === undefined || raw === null) return { memory: emptyMemory(), repaired: [] };
  if (!isObj(raw)) throw new Error('Mémoire invalide : objet attendu.');
  if (raw.cards !== undefined && !isObj(raw.cards)) throw new Error('Mémoire invalide : cartes illisibles.');
  if (raw.reviews !== undefined && !Array.isArray(raw.reviews)) throw new Error('Mémoire invalide : historique illisible.');
  const repaired = [], cards = {};
  if (raw.cards === undefined) repaired.push('cards');
  for (const [id, c] of Object.entries(raw.cards || {})) {
    if (validCard(id, c)) cards[id] = { id: c.id, topic: c.topic, kind: c.kind, front: c.front, back: c.back,
      source: { type: c.source.type, ref: c.source.ref, at: c.source.at }, createdAt: c.createdAt, fsrs: { ...c.fsrs }, suspended: c.suspended };
    else repaired.push('card:' + id);
  }
  if (raw.reviews === undefined) repaired.push('reviews');
  const reviews = [];
  for (const r of raw.reviews || []) {
    if (validReview(r)) reviews.push({ operationId: r.operationId, cardId: r.cardId, topic: r.topic, rating: r.rating, at: r.at, due: r.due, r: r.r });
    else repaired.push('review');
  }
  if (reviews.length > MAX_REVIEW_HISTORY) repaired.push('reviews:capped');
  const s = isObj(raw.settings) ? raw.settings : {};
  const settings = {
    dailyLimit: Number.isInteger(s.dailyLimit) && s.dailyLimit >= 1 && s.dailyLimit <= 500 ? s.dailyLimit : DEFAULT_SETTINGS.dailyLimit,
    includeOtherChapters: typeof s.includeOtherChapters === 'boolean' ? s.includeOtherChapters : DEFAULT_SETTINGS.includeOtherChapters,
    // Reminders are opt-in and remembered: only the learner's « Activer » sets this to true.
    reminders: typeof s.reminders === 'boolean' ? s.reminders : DEFAULT_SETTINGS.reminders,
  };
  if (settings.dailyLimit !== s.dailyLimit || settings.includeOtherChapters !== s.includeOtherChapters || (s.reminders !== undefined && settings.reminders !== s.reminders)) repaired.push('settings');
  return { memory: { cards, reviews: reviews.slice(-MAX_REVIEW_HISTORY), settings }, repaired };
}

const memoryOf = state => validateMemory(state?.memory).memory;
const bump = state => (Number.isFinite(state.version) ? { version: state.version + 1 } : {});

/** Topics reviewable now, or null when the learner explicitly opted into all chapters. */
export function reviewScope(state, memory = memoryOf(state)) {
  if (memory.settings.includeOtherChapters) return null;
  try { return state?.lockedContext ? scopedTopics(state.lockedContext) : []; } catch { return []; }
}
const inScope = (scope, topic) => scope === null || scope.includes(topic);
const reviewedSince = (memory, now) => memory.reviews.filter(r => r.at <= now && now - r.at < DAY);

/** Add cards for new real errors / repaired points. Idempotent; never alters existing cards. */
export function syncCards(state, now) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  const { memory, repaired } = validateMemory(state?.memory);
  let added = 0;
  for (const c of deriveCards(state, now)) if (!memory.cards[c.id] && Object.keys(memory.cards).length < MAX_CARDS) { memory.cards[c.id] = c; added++; }
  if (!added && !repaired.length && state.memory) return state;
  return { ...state, memory };
}

/** Due, non-suspended, in-scope cards (oldest due first), capped by the daily limit. */
export function dueCards(state, now, { limit } = {}) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  const memory = memoryOf(state), scope = reviewScope(state, memory);
  const left = Math.max(0, memory.settings.dailyLimit - reviewedSince(memory, now).length);
  const cap = Math.min(left, Number.isInteger(limit) && limit >= 0 ? limit : Infinity);
  return Object.values(memory.cards)
    .filter(c => !c.suspended && inScope(scope, c.topic) && isDue(c.fsrs, now) && !proofQuiet(state, c.topic, now))
    .sort((a, b) => a.fsrs.due - b.fsrs.due || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, cap);
}

/** Record one review. Throws on duplicate operationId, unknown/suspended/out-of-scope/not-due card. */
export function reviewCard(state, { cardId, rating, operationId, now } = {}) {
  if (!str(operationId) || !str(cardId) || !RATINGS.includes(rating) || !Number.isFinite(now)) throw new Error('Révision invalide');
  const memory = memoryOf(state);
  if (memory.reviews.some(r => r.operationId === operationId)) throw new Error('Révision déjà enregistrée');
  const card = memory.cards[cardId];
  if (!card) throw new Error('Carte inconnue');
  if (card.suspended) throw new Error('Carte suspendue');
  if (!inScope(reviewScope(state, memory), card.topic)) throw new Error('Carte hors de ton point d’arrêt confirmé');
  if (!isDue(card.fsrs, now)) throw new Error('Carte pas encore à revoir');
  if (proofQuiet(state, card.topic, now)) throw new Error('Ta vérification différée approche : cette carte attendra qu’elle soit faite.');
  if (reviewedSince(memory, now).length >= memory.settings.dailyLimit) throw new Error('Limite quotidienne atteinte');
  const before = retrievability(card.fsrs, now);
  const { card: fsrs } = rate(card.fsrs, rating, now);
  memory.cards[cardId] = { ...card, fsrs };
  memory.reviews = [...memory.reviews, { operationId, cardId, topic: card.topic, rating, at: now, due: fsrs.due, r: before }].slice(-MAX_REVIEW_HISTORY);
  // A rule card shows the rule: like rereading the course, it makes the next delayed check « aidée ».
  const studied = cardId.startsWith('rule:') ? { lastStudyAt: { ...state.lastStudyAt, [card.topic]: now } } : {};
  return { ...state, ...bump(state), ...studied, memory };
}

export function suspendCard(state, { cardId, suspended = true } = {}) {
  const memory = memoryOf(state), card = memory.cards[cardId];
  if (!card) throw new Error('Carte inconnue');
  if (typeof suspended !== 'boolean') throw new Error('Valeur invalide');
  if (card.suspended === suspended && state.memory) return state;
  memory.cards[cardId] = { ...card, suspended };
  return { ...state, ...bump(state), memory };
}

/** Explicit learner choice (e.g. include other chapters). Unknown keys are refused. */
export function updateMemorySettings(state, patch) {
  if (!isObj(patch) || Object.keys(patch).some(k => !(k in DEFAULT_SETTINGS))) throw new Error('Réglage inconnu');
  const memory = memoryOf(state);
  const { memory: checked, repaired } = validateMemory({ ...memory, settings: { ...memory.settings, ...patch } });
  if (repaired.includes('settings')) throw new Error('Réglage invalide');
  return { ...state, memory: checked };
}

/** When the next reminder makes sense (ms), or null when nothing is left to review. */
export function nextReminderAt(state, now) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  const memory = memoryOf(state), scope = reviewScope(state, memory);
  const cards = Object.values(memory.cards).filter(c => !c.suspended && inScope(scope, c.topic));
  if (!cards.length) return null;
  const earliest = Math.min(...cards.map(c => c.fsrs.due));
  const recent = reviewedSince(memory, now);
  const capFree = recent.length >= memory.settings.dailyLimit ? Math.min(...recent.map(r => r.at)) + DAY : now;
  return Math.max(earliest, capFree, now);
}

/** Number of in-scope cards due at `at` (capped by the daily limit): the reminder count. */
export function dueCountAt(state, at) {
  const memory = memoryOf(state), scope = reviewScope(state, memory);
  const n = Object.values(memory.cards).filter(c => !c.suspended && inScope(scope, c.topic) && isDue(c.fsrs, at)).length;
  return Math.min(n, memory.settings.dailyLimit);
}

export const MIN_RETENTION_SAMPLE = 5;
export function memoryStats(state, now) {
  if (!Number.isFinite(now)) throw new Error('Date invalide');
  const memory = memoryOf(state), scope = reviewScope(state, memory), cards = Object.values(memory.cards);
  const byTopic = {}, rs = [];
  let backlog = 0;
  for (const c of cards) {
    const t = byTopic[c.topic] || (byTopic[c.topic] = { total: 0, due: 0, reviewed: 0, suspended: 0 });
    t.total++;
    if (c.suspended) { t.suspended++; continue; }
    if (c.fsrs.reps > 0) t.reviewed++;
    if (isDue(c.fsrs, now)) { t.due++; if (inScope(scope, c.topic)) backlog++; }
    const r = retrievability(c.fsrs, now);
    if (r !== null) rs.push(r);
  }
  // `due` is what the student can actually review now (daily limit, quiet window before a
  // proof); `backlog` counts every due card of the scope. A retention figure from one or two
  // fresh reviews reads as "100 %": it is only shown from MIN_RETENTION_SAMPLE reviewed cards.
  const due = dueCards(state, now).length;
  return {
    total: cards.length, suspended: cards.filter(c => c.suspended).length, due, backlog,
    reviewedToday: reviewedSince(memory, now).length,
    retentionSample: rs.length,
    retentionEstimate: rs.length >= MIN_RETENTION_SAMPLE ? rs.reduce((a, b) => a + b, 0) / rs.length : null,
    scope, byTopic,
  };
}
