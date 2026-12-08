// BAC EXPRESS — production FSRS scheduler (ts-fsrs 5.4.1).
// Thin, deterministic wrapper: default FSRS-6 weights, request_retention 0.9, no fuzz.
// Cards and logs are returned as plain JSON (dates as epoch milliseconds) so that they can
// be persisted verbatim (SQLite on native, localStorage on web).
import { createEmptyCard, fsrs, generatorParameters, Rating, State } from 'ts-fsrs';

export const POLICY = 'ts-fsrs@5.4.1';
export const RATINGS = ['again', 'hard', 'good', 'easy'];
export const DAY = 86400000;
const GRADE = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy };
const STATES = [State.New, State.Learning, State.Review, State.Relearning];
const engine = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: false }));

const ms = d => (d instanceof Date ? d.getTime() : d);
const time = now => { if (!Number.isFinite(now)) throw new Error('Date invalide'); return new Date(now); };

/** Plain serialisable card (dates in ms, last_review null when never reviewed). */
function toPlain(c) {
  return {
    due: ms(c.due), stability: c.stability, difficulty: c.difficulty, elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days, reps: c.reps, lapses: c.lapses, learning_steps: c.learning_steps,
    state: c.state, last_review: c.last_review == null ? null : ms(c.last_review),
  };
}

/** True when `c` is a well-formed serialised card. */
export function isValidCard(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  for (const k of ['due', 'stability', 'difficulty', 'elapsed_days', 'scheduled_days', 'reps', 'lapses', 'learning_steps'])
    if (!Number.isFinite(c[k]) || (k !== 'due' && c[k] < 0)) return false;
  if (!STATES.includes(c.state)) return false;
  if (!(c.last_review === null || Number.isFinite(c.last_review))) return false;
  if (c.state !== State.New && c.last_review === null) return false;
  return true;
}

function toEngine(c) {
  if (!isValidCard(c)) throw new Error('Carte FSRS invalide');
  return { ...c, due: new Date(c.due), last_review: c.last_review === null ? undefined : new Date(c.last_review) };
}

/** A fresh card, due immediately. */
export function newCard(now) { return toPlain(createEmptyCard(time(now))); }

/** Apply a rating. Returns {card, log}, both plain JSON. */
export function rate(card, rating, now) {
  const grade = GRADE[rating];
  if (!grade) throw new Error('Note inconnue : ' + rating);
  const c = toEngine(card), t = time(now);
  if (card.last_review !== null && now < card.last_review) throw new Error('Horloge incohérente : révision antérieure à la précédente');
  const r = engine.next(c, t, grade);
  const out = toPlain(r.card);
  if (!isValidCard(out)) throw new Error('FSRS résultat invalide');
  const l = r.log;
  return {
    card: out,
    log: { rating, state: l.state, due: ms(l.due), stability: l.stability, difficulty: l.difficulty, elapsed_days: l.elapsed_days,
      last_elapsed_days: l.last_elapsed_days, scheduled_days: l.scheduled_days, learning_steps: l.learning_steps, review: ms(l.review) },
  };
}

export function isDue(card, now) {
  if (!isValidCard(card) || !Number.isFinite(now)) return false;
  return card.due <= now;
}

/** Interval in (possibly fractional) days until the next due date, for each rating. */
export function previewIntervals(card, now) {
  const c = toEngine(card), t = time(now), out = {};
  for (const r of RATINGS) out[r] = Math.max(0, (engine.next(c, t, GRADE[r]).card.due.getTime() - now) / DAY);
  return out;
}

/** Probability of recall at `now` (0..1); null for a card never reviewed. */
export function retrievability(card, now) {
  if (!isValidCard(card) || card.state === State.New || card.last_review === null) return null;
  const r = engine.get_retrievability(toEngine(card), time(now), false);
  return Number.isFinite(r) ? r : null;
}

/** Short French label for an interval in days ("1 min", "10 min", "3 j", "2 mois"). */
export function formatInterval(days) {
  if (!Number.isFinite(days) || days < 0) return '—';
  const min = Math.round(days * 1440);
  if (min < 60) return Math.max(1, min) + ' min';
  if (days < 1) return Math.round(days * 24) + ' h';
  if (days < 30) return Math.round(days) + ' j';
  if (days < 365) return Math.round(days / 30) + ' mois';
  return (Math.round(days / 36.5) / 10).toString().replace('.', ',') + ' an' + (days >= 730 ? 's' : '');
}
