// Deterministic transformers: verified catalogue content -> study resources.
// Every transformer goes through `guard` (Course Lock): the source must be a confirmed
// catalogue source inside scopedTopics(context); multi-topic resources only ever use the
// locked scope of the single confirmed chapter, in course order, never past the stop point.
import { lookup } from '../learning-engine/chapter-lock.mjs';
import { find } from '../learning-engine/guided-rescue.mjs';
import { generate, GENERATABLE, MISCONCEPTIONS } from '../math-engine/generator.mjs';
import { auditItem } from '../math-engine/audit.mjs';
import { hashOf } from './hash.mjs';
import { assertInScope, catalogHash, generatorId, resourceId, validateResource, validateSource, RESOURCE_TYPES } from './model.mjs';
import { unavailableMedia, unavailableResource } from './providers.mjs';

const DAY = 86400000;
const VERSION = '1.0.0';
export const MAX_PLAN_DAYS = 180;
const fail = m => { throw new Error(m); };

// ---------- catalogue helpers ----------
const entry = topic => lookup(topic) || fail('Notion absente du catalogue : ' + topic);
// The guided items (find(topic).items) are the pool the delayed proof of mastery draws from:
// Studio must NEVER expose them, otherwise a memorised answer would count as autonomous proof.
export const proofPool = topic => (find(topic)?.items ?? []).map(i => i.prompt);

function audited(q, excluded) {
  const a = auditItem(q);
  if (a.recognised && !a.ok) { excluded.push(q.id); return null; }
  return { ...q, audit: { recognised: a.recognised, ok: a.recognised ? a.ok : null, kind: a.recognised ? a.kind : null } };
}

/** Multiple-choice questions verified in the repository for one topic (reference exercise first). */
export function catalogQuestions(topic, excluded = []) {
  const t = entry(topic), out = [];
  if (t.exercise.kind === 'original') out.push({ id: topic + '-ref', topic, prompt: t.exercise.prompt, choices: [...t.exercise.choices], correct: t.exercise.correct, explanation: t.exercise.feedback, origin: 'catalog' });
  return out.map(q => audited(q, excluded)).filter(Boolean);
}

/** Transfer variants from math-engine, independently re-audited; [] when no verified generator. */
export function generatedQuestions(topic, seed, count, exclude) {
  if (!GENERATABLE.includes(topic)) return [];
  const out = [], seen = [...exclude];
  for (let i = 0; i < count; i++) {
    const g = generate(topic, (seed + i * 104729) >>> 0, { exclude: seen });
    const q = { id: g.id, topic, prompt: g.prompt, choices: g.choices, correct: g.correct, explanation: g.explanation, origin: 'generated' };
    const a = auditItem(q);
    if (!a.recognised || !a.ok) fail('Variante refusée par l’auditeur : ' + g.id);
    out.push({ ...q, audit: { recognised: true, ok: true, kind: a.kind } });
    seen.push(g.prompt);
  }
  return out;
}

/** Misconceptions documented for a topic, read from the verified generator's distractors. */
export function misconceptionsFor(topic) {
  if (!GENERATABLE.includes(topic)) return [];
  const ids = [...new Set(Object.values(generate(topic, 1).misconceptions))];
  return ids.map(id => ({ id, ...MISCONCEPTIONS[id] }));
}

function example(topic) {
  const t = entry(topic);
  const g = GENERATABLE.includes(topic) ? generatedQuestions(topic, 7, 1, proofPool(topic))[0] : null;
  if (g) return { prompt: g.prompt, answer: g.choices[g.correct], explanation: g.explanation };
  if (t.exercise.kind === 'original') return { prompt: t.exercise.prompt, answer: t.exercise.choices[t.exercise.correct], explanation: t.exercise.feedback };
  return null;
}

// ---------- per-type builders: (topic, scope, opts) -> {content, reviewNotes} | {unavailable} ----------
function lessonContent(topic) {
  const t = entry(topic), ex = example(topic), mistakes = misconceptionsFor(topic);
  const sections = [
    { kind: 'essential', title: 'L’essentiel', body: t.summary, items: [] },
    { kind: 'rule', title: 'La règle', body: t.rule, items: [] },
    { kind: 'method', title: 'La méthode', body: t.method, items: [] },
  ];
  if (ex) sections.push({ kind: 'example', title: 'Exemple corrigé', body: ex.prompt, items: ['Réponse : ' + ex.answer, ex.explanation] });
  else if (t.exercise.kind === 'open') sections.push({ kind: 'example', title: 'Sujet d’entraînement', body: t.exercise.prompt, items: [...t.exercise.checklist] });
  sections.push(mistakes.length
    ? { kind: 'mistakes', title: 'Erreurs fréquentes', body: 'Les pièges repérés pour cette notion :', items: mistakes.map(m => m.label + ' — ' + m.repair) }
    : { kind: 'mistakes', title: 'Erreurs fréquentes', body: 'Aucune erreur fréquente n’est encore répertoriée dans le dépôt pour cette notion.', items: [] });
  return { title: t.chapterTitle + ' — ' + t.point, point: t.point, sections };
}

const BUILD = {
  lesson: topic => ({ content: lessonContent(topic), reviewNotes: [] }),
  sheet: topic => {
    const t = entry(topic), checks = ['Je sais énoncer la règle sans la relire.', 'Je sais appliquer la méthode sur un exemple.'];
    if (misconceptionsFor(topic).length) checks.push('Je connais les erreurs fréquentes de cette notion.');
    return { content: { title: 'Fiche — ' + t.point, point: t.point, essential: t.summary, rule: t.rule, method: t.method, checks }, reviewNotes: [] };
  },
  flashcards: topic => {
    const t = entry(topic);
    const cards = [{ id: topic + '-rule', front: 'Règle — ' + t.point, back: t.rule, origin: 'catalog' }, { id: topic + '-method', front: 'Méthode — ' + t.point, back: t.method, origin: 'catalog' }];
    if (t.exercise.kind === 'original') cards.push({ id: topic + '-ref', front: t.exercise.prompt, back: t.exercise.choices[t.exercise.correct] + ' — ' + t.exercise.feedback, origin: 'catalog' });
    else cards.push({ id: topic + '-ref', front: t.exercise.prompt, back: 'Points à vérifier : ' + t.exercise.checklist.join(' '), origin: 'catalog' });
    for (const g of generatedQuestions(topic, 11, 4, [...proofPool(topic), t.exercise.prompt].filter(Boolean))) cards.push({ id: g.id, front: g.prompt, back: g.choices[g.correct] + ' — ' + g.explanation, origin: 'generated' });
    return { content: { cards }, reviewNotes: [] };
  },
  quiz: (topic, scope, { seed }) => {
    const excluded = [], base = catalogQuestions(topic, excluded);
    if (!base.length) return { unavailable: 'Aucun item à correction automatique pour cette notion (exercice ouvert) : pas de quiz.' };
    const gen = generatedQuestions(topic, seed, 5, [...proofPool(topic), ...base.map(q => q.prompt)]);
    const notes = base.some(q => !q.audit.recognised) ? ['Certaines questions du catalogue ne sont pas recalculables par l’auditeur : contenu relu du dépôt.'] : [];
    return { content: { questions: [...base, ...gen], generatedCount: gen.length, excluded }, reviewNotes: notes };
  },
  exercise: topic => {
    const t = entry(topic), e = t.exercise;
    return { content: e.kind === 'original'
      ? { kind: 'original', topic, prompt: e.prompt, choices: [...e.choices], correct: e.correct, feedback: e.feedback, checklist: null, method: t.method, solutionAfterAttempt: true }
      : { kind: 'open', topic, prompt: e.prompt, choices: null, correct: null, feedback: null, checklist: [...e.checklist], method: t.method, solutionAfterAttempt: true }, reviewNotes: [] };
  },
  mock_exam: (topic, scope, { seed }) => {
    const sections = [];
    scope.forEach((id, k) => {
      const base = catalogQuestions(id), gen = generatedQuestions(id, (seed + k * 7919) >>> 0, 2, [...proofPool(id), ...base.map(q => q.prompt)]);
      // Reference exercise + two fresh audited variants per topic (never the proof pool).
      const questions = [...base, ...gen];
      if (questions.length) sections.push({ topic: id, point: entry(id).point, points: questions.length, questions });
    });
    if (!sections.length) return { unavailable: 'Aucun item à correction automatique dans le périmètre verrouillé : pas d’examen blanc chronométré.' };
    const n = sections.reduce((s, x) => s + x.points, 0);
    return { content: {
      chapter: entry(topic).chapterTitle, scope: [...scope], stopPoint: scope.at(-1), durationMinutes: Math.max(10, Math.ceil(n * 2.5 / 5) * 5), totalPoints: n, sections,
      disclaimer: 'Durée et barème indicatifs (1 point par question). Aucune note au bac n’est promise ni prédite.',
    }, reviewNotes: [] };
  },
  podcast: topic => {
    const l = lessonContent(topic), segs = [{ speaker: 'Narration', text: 'Dans ce script : ' + l.title + '.' }];
    for (const s of l.sections) segs.push({ speaker: 'Narration', text: s.title + '. ' + s.body + (s.items.length ? ' ' + s.items.join(' ') : '') });
    const words = segs.reduce((n, s) => n + s.text.split(/\s+/).length, 0);
    return { content: { deliverable: 'script', title: 'Script de podcast — ' + l.point, segments: segs, estimatedMinutes: Math.max(1, Math.ceil(words / 150)), media: unavailableMedia('podcast_audio') }, reviewNotes: ['Script texte seulement : aucun audio n’a été généré.'] };
  },
  video: topic => {
    const l = lessonContent(topic);
    const scenes = l.sections.map((s, i) => ({ n: i + 1, onScreen: s.title + (s.kind === 'rule' ? ' : ' + s.body : ''), narration: s.body + (s.items.length ? ' ' + s.items.join(' ') : '') }));
    return { content: { deliverable: 'storyboard', title: 'Storyboard vidéo — ' + l.point, scenes, media: unavailableMedia('video_render') }, reviewNotes: ['Storyboard texte seulement : aucune vidéo n’a été générée.'] };
  },
  revision_plan: (topic, scope, { now, until }) => revisionPlan(scope, now, until),
};

const isoDay = d => new Date(d * DAY).toISOString().slice(0, 10);
function parseDay(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(ms) && isoDay(ms / DAY) === s ? ms / DAY : null;
}

/** Sessions from today to `until` (UTC days), course order, never beyond the stop point. */
export function revisionPlan(scope, now, until) {
  const today = Math.floor(now / DAY), last = parseDay(until);
  if (last === null) return { unavailable: 'Indique une date cible (AAAA-MM-JJ) pour construire le planning.' };
  if (last < today) fail('Date cible déjà passée');
  if (last - today + 1 > MAX_PLAN_DAYS) fail('Planning limité à ' + MAX_PLAN_DAYS + ' jours');
  const practice = id => (catalogQuestions(id).length ? 'quiz' : 'exercise');
  const point = id => entry(id).point;
  const base = [];
  for (const id of scope) base.push({ activity: 'lesson', topics: [id], label: 'Cours : ' + point(id), minutes: 20 }, { activity: 'flashcards', topics: [id], label: 'Cartes : ' + point(id), minutes: 10 });
  for (const id of scope) base.push({ activity: practice(id), topics: [id], label: (practice(id) === 'quiz' ? 'Quiz : ' : 'Exercice : ') + point(id), minutes: 15 });
  const mock = scope.some(id => catalogQuestions(id).length) ? { activity: 'mock_exam', topics: [...scope], label: 'Examen blanc du périmètre étudié', minutes: 30 } : null;
  const days = last - today + 1, tasks = [...base, ...(mock ? [mock] : [])], sessions = [];
  let note = null;
  if (days >= tasks.length) {
    base.forEach((s, i) => sessions.push({ ...s, date: isoDay(today + i) }));
    // Spaced review of the already-studied scope fills the remaining days, in course order.
    for (let d = base.length, k = 0; d < days - (mock ? 1 : 0); d++, k++) {
      const id = scope[k % scope.length];
      sessions.push({ activity: 'review', topics: [id], label: 'Révision espacée : ' + point(id), minutes: 15, date: isoDay(today + d) });
    }
    if (mock) sessions.push({ ...mock, date: isoDay(last) });
  } else {
    const perDay = Math.ceil(tasks.length / days);
    tasks.forEach((s, i) => sessions.push({ ...s, date: isoDay(today + Math.floor(i / perDay)) }));
    note = 'Peu de jours avant la date cible : ' + perDay + ' séances par jour au maximum.';
  }
  return { content: { from: isoDay(today), until, scope: [...scope], stopPoint: scope.at(-1), sessions: sessions.map(({ date, activity, topics, label, minutes }) => ({ date, activity, topics, label, minutes })), note }, reviewNotes: [] };
}

// ---------- entry point ----------
const USES_SEED = new Set(['quiz', 'mock_exam']);
export const TRANSFORMER_TYPES = Object.keys(BUILD);

/** Course Lock guard shared by every deterministic transformer. */
export function guard(source, context) {
  validateSource(source);
  const { context: c, scope } = assertInScope(source.ref, context);
  if (!source.confirmedByStudent) fail('Source non confirmée par l’élève');
  if (source.kind !== 'catalog') fail('Transformateur déterministe : source catalogue requise');
  if (source.provenance.hash !== catalogHash(source.ref.topic)) fail('Source périmée : le contenu du catalogue a changé');
  return { context: c, scope };
}

export function inputsHashFor(source, type, scope, { seed, until }) {
  return hashOf({ sourceId: source.id, sourceHash: source.provenance.hash, type, generator: generatorId(type, VERSION), scope, seed: USES_SEED.has(type) ? seed : null, until: type === 'revision_plan' ? until ?? null : null });
}

/** Run one deterministic transformer and return a validated Resource. */
export function runTransformer(type, source, { context, now, seed = 1, until = null } = {}) {
  if (!RESOURCE_TYPES.includes(type)) fail('Type de support inconnu : ' + type);
  if (!Number.isSafeInteger(now) || now < 0) fail('Date invalide');
  if (!Number.isSafeInteger(seed) || seed < 0) fail('Graine invalide');
  const { scope } = guard(source, context);
  const inputsHash = inputsHashFor(source, type, scope, { seed, until });
  // Single-topic resources stay on the source topic; multi-topic ones use the locked scope.
  const out = BUILD[type](source.ref.topic, scope, { seed, now, until });
  if (out.unavailable) return unavailableResource({ source, type, inputsHash, now, reason: out.unavailable });
  return validateResource({ id: resourceId(source.id, type, inputsHash), type, ref: { ...source.ref }, sourceId: source.id, provenance: { generator: generatorId(type, VERSION), createdAt: now, inputsHash }, status: 'ready', content: out.content, reviewNotes: out.reviewNotes });
}
