// Studio data model: one pedagogical Source, many derived Resources sharing its
// reference (subject/chapter/topic) and carrying their provenance. Validation is strict
// and throws explicit errors; identifiers and hashes are deterministic.
import { confirmContext, lookup, scopedTopics } from '../learning-engine/chapter-lock.mjs';
import { find } from '../learning-engine/guided-rescue.mjs';
import { validatePreview } from '../learning-engine/rescue-draft.mjs';
import { hashOf } from './hash.mjs';

export const RESOURCE_TYPES = ['lesson', 'sheet', 'flashcards', 'quiz', 'exercise', 'mock_exam', 'podcast', 'video', 'revision_plan'];
export const SOURCE_KINDS = ['catalog', 'photo', 'excerpt'];
export const STATUSES = ['ready', 'unavailable', 'needs_review'];
// Same provider list as services/ai/coach-gateway.mjs.
export const AI_PROVIDERS = ['openai', 'anthropic', 'gemini'];
export const PREREQUISITES = ['api_key', 'budget', 'consent', 'source_confirmation'];
export const CAPABILITIES = ['ocr', 'lesson_from_photo', 'excerpt_understanding', 'podcast_audio', 'video_render'];
export const MAX_EXCERPT_CHARS = 2000;
const MAX_TEXT = 4000;

const fail = m => { throw new Error(m); };
const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const exact = (o, keys) => isObj(o) && Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o, k));
const text = (x, max = MAX_TEXT) => typeof x === 'string' && x.trim().length > 0 && x.length <= max && !/[\u0000-\u0008\u000b-\u001f]/.test(x);
const hex64 = x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
const time = x => Number.isSafeInteger(x) && x >= 0;
const strings = (a, min = 0, max = 60) => Array.isArray(a) && a.length >= min && a.length <= max && a.every(x => text(x));

export const sourceId = (kind, ref, hash) => 'src_' + hashOf({ kind, ref, hash }).slice(0, 24);
export const resourceId = (srcId, type, inputsHash) => 'res_' + hashOf({ sourceId: srcId, type, inputsHash }).slice(0, 24);
export const generatorId = (name, version) => `deterministic:${name}@${version}`;

/** Hash of the verified catalogue content for a topic (entry + guided items). */
export function catalogHash(topic) {
  const entry = lookup(topic);
  if (!entry) fail('Notion absente du catalogue : ' + topic);
  return hashOf({ entry, items: find(topic)?.items ?? [] });
}

function refFrom(context) {
  const c = confirmContext(context);
  return { subject: c.subject, chapter: c.chapter, topic: c.topic };
}

/** Catalogue source for a topic inside the confirmed scope (defaults to the stop point). */
export function createCatalogSource(context, now, topic = confirmContext(context).topic) {
  const c = confirmContext(context);
  if (!time(now)) fail('Date de capture invalide');
  if (!scopedTopics(c).includes(topic)) fail('Notion au-delà du point d’arrêt');
  const t = lookup(topic), ref = { subject: t.subject, chapter: t.chapter, topic };
  const hash = catalogHash(topic);
  return validateSource({ id: sourceId('catalog', ref, hash), kind: 'catalog', ref, provenance: { origin: 'catalog:' + topic, capturedAt: now, hash }, confirmedByStudent: true });
}

/** Photo source: only the hash of the local preview is kept (data minimisation). */
export function createPhotoSource(context, dataUris, now, { confirmedByStudent = false } = {}) {
  const ref = refFrom(context), uris = (Array.isArray(dataUris) ? dataUris : [dataUris]).map(validatePreview);
  if (uris.length < 1 || uris.length > 5) fail('Sélectionne entre 1 et 5 pages.');
  if (!time(now) || typeof confirmedByStudent !== 'boolean') fail('Source photo invalide');
  const hash = hashOf(uris);
  return validateSource({ id: sourceId('photo', ref, hash), kind: 'photo', ref, provenance: { origin: 'photo:local', capturedAt: now, hash }, confirmedByStudent });
}

/** Excerpt typed or pasted by the student: only its hash is kept. */
export function createExcerptSource(context, excerpt, now, { confirmedByStudent = false } = {}) {
  const ref = refFrom(context);
  if (!text(excerpt, MAX_EXCERPT_CHARS)) fail('Extrait vide ou limité à 2000 caractères');
  if (!time(now) || typeof confirmedByStudent !== 'boolean') fail('Source extrait invalide');
  const hash = hashOf(excerpt);
  return validateSource({ id: sourceId('excerpt', ref, hash), kind: 'excerpt', ref, provenance: { origin: 'excerpt:student', capturedAt: now, hash }, confirmedByStudent });
}

function validateRef(ref) {
  if (!exact(ref, ['subject', 'chapter', 'topic'])) fail('Référence invalide');
  const t = lookup(ref.topic);
  if (!t || t.subject !== ref.subject || t.chapter !== ref.chapter) fail('Référence incohérente avec le catalogue');
  return ref;
}

export function validateSource(s) {
  if (!exact(s, ['id', 'kind', 'ref', 'provenance', 'confirmedByStudent'])) fail('Source : champs invalides');
  if (!SOURCE_KINDS.includes(s.kind)) fail('Source : type inconnu');
  validateRef(s.ref);
  const p = s.provenance;
  if (!exact(p, ['origin', 'capturedAt', 'hash']) || !time(p.capturedAt) || !hex64(p.hash)) fail('Source : provenance invalide');
  const origin = { catalog: 'catalog:' + s.ref.topic, photo: 'photo:local', excerpt: 'excerpt:student' }[s.kind];
  if (p.origin !== origin) fail('Source : origine incohérente');
  if (typeof s.confirmedByStudent !== 'boolean') fail('Source : confirmation invalide');
  if (s.kind === 'catalog' && s.confirmedByStudent !== true) fail('Source catalogue non confirmée');
  if (s.id !== sourceId(s.kind, s.ref, p.hash)) fail('Source : identifiant non conforme');
  return s;
}

/** Course Lock: the source must sit in the confirmed chapter, at or before the stop point. */
export function assertInScope(ref, context) {
  const c = confirmContext(context);
  if (ref.subject !== c.subject || ref.chapter !== c.chapter) fail('Chapitre différent du chapitre verrouillé : aucun mélange.');
  const scope = scopedTopics(c);
  if (!scope.includes(ref.topic)) fail('Notion au-delà du point d’arrêt');
  return { context: c, scope };
}

// ---------- content validators (shape only; semantic checks live in transformers/providers) ----------
const LESSON_KINDS = ['essential', 'rule', 'method', 'example', 'mistakes'];
export function validateQuestion(q) {
  if (!exact(q, ['id', 'topic', 'prompt', 'choices', 'correct', 'explanation', 'origin', 'audit'])) fail('Question : champs invalides');
  if (!text(q.id, 120) || !lookup(q.topic) || !text(q.prompt) || !strings(q.choices, 2, 5) || new Set(q.choices).size !== q.choices.length) fail('Question invalide');
  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.choices.length || !text(q.explanation)) fail('Question : correction invalide');
  if (!['catalog', 'generated', 'ai'].includes(q.origin)) fail('Question : origine invalide');
  const a = q.audit;
  if (!exact(a, ['recognised', 'ok', 'kind']) || typeof a.recognised !== 'boolean' || (a.recognised ? typeof a.ok !== 'boolean' || !text(a.kind, 60) : a.ok !== null || a.kind !== null)) fail('Question : audit invalide');
  if (a.recognised && !a.ok) fail('Question refusée par l’auditeur : ' + q.id);
  if (q.origin === 'generated' && !a.recognised) fail('Variante générée non auditée : ' + q.id);
  return q;
}
const media = m => exact(m, ['status', 'capability', 'reason', 'requires']) && m.status === 'unavailable' && CAPABILITIES.includes(m.capability) && text(m.reason) && Array.isArray(m.requires) && m.requires.every(r => PREREQUISITES.includes(r));
const isoDate = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

const CONTENT = {
  lesson: c => exact(c, ['title', 'point', 'sections']) && text(c.title) && text(c.point) && Array.isArray(c.sections) && c.sections.length >= 3 && c.sections.every(s => exact(s, ['kind', 'title', 'body', 'items']) && LESSON_KINDS.includes(s.kind) && text(s.title) && text(s.body) && strings(s.items)),
  sheet: c => exact(c, ['title', 'point', 'essential', 'rule', 'method', 'checks']) && [c.title, c.point, c.essential, c.rule, c.method].every(x => text(x)) && strings(c.checks, 1, 10),
  flashcards: c => exact(c, ['cards']) && Array.isArray(c.cards) && c.cards.length >= 1 && c.cards.length <= 60 && c.cards.every(k => exact(k, ['id', 'front', 'back', 'origin']) && text(k.id, 120) && text(k.front) && text(k.back) && ['catalog', 'generated', 'ai'].includes(k.origin)),
  quiz: c => exact(c, ['questions', 'generatedCount', 'excluded']) && Array.isArray(c.questions) && c.questions.length >= 1 && c.questions.length <= 40 && c.questions.every(validateQuestion) && Number.isInteger(c.generatedCount) && strings(c.excluded),
  exercise: c => exact(c, ['kind', 'topic', 'prompt', 'choices', 'correct', 'feedback', 'checklist', 'method', 'solutionAfterAttempt']) && ['original', 'open'].includes(c.kind) && text(c.prompt) && text(c.method) && c.solutionAfterAttempt === true
    && (c.kind === 'original' ? strings(c.choices, 2, 5) && Number.isInteger(c.correct) && c.correct >= 0 && c.correct < c.choices.length && text(c.feedback) && c.checklist === null
      : c.choices === null && c.correct === null && c.feedback === null && strings(c.checklist, 1, 10)),
  mock_exam: c => exact(c, ['chapter', 'scope', 'stopPoint', 'durationMinutes', 'totalPoints', 'sections', 'disclaimer']) && text(c.chapter) && strings(c.scope, 1) && c.scope.at(-1) === c.stopPoint && Number.isInteger(c.durationMinutes) && c.durationMinutes > 0 && Number.isInteger(c.totalPoints) && text(c.disclaimer)
    && Array.isArray(c.sections) && c.sections.length >= 1 && c.sections.every(s => exact(s, ['topic', 'point', 'points', 'questions']) && c.scope.includes(s.topic) && text(s.point) && Array.isArray(s.questions) && s.questions.length >= 1 && s.questions.every(q => validateQuestion(q) && q.topic === s.topic) && s.points === s.questions.length)
    && c.totalPoints === c.sections.reduce((n, s) => n + s.points, 0),
  podcast: c => exact(c, ['deliverable', 'title', 'segments', 'estimatedMinutes', 'media']) && c.deliverable === 'script' && text(c.title) && Array.isArray(c.segments) && c.segments.length >= 1 && c.segments.every(s => exact(s, ['speaker', 'text']) && text(s.speaker, 60) && text(s.text)) && Number.isInteger(c.estimatedMinutes) && c.estimatedMinutes > 0 && media(c.media),
  video: c => exact(c, ['deliverable', 'title', 'scenes', 'media']) && c.deliverable === 'storyboard' && text(c.title) && Array.isArray(c.scenes) && c.scenes.length >= 1 && c.scenes.every((s, i) => exact(s, ['n', 'onScreen', 'narration']) && s.n === i + 1 && text(s.onScreen) && text(s.narration)) && media(c.media),
  revision_plan: c => exact(c, ['from', 'until', 'scope', 'stopPoint', 'sessions', 'note']) && isoDate(c.from) && isoDate(c.until) && c.from <= c.until && strings(c.scope, 1) && c.scope.at(-1) === c.stopPoint && (c.note === null || text(c.note))
    && Array.isArray(c.sessions) && c.sessions.length >= 1 && c.sessions.every(s => exact(s, ['date', 'activity', 'topics', 'label', 'minutes']) && isoDate(s.date) && s.date >= c.from && s.date <= c.until && ['lesson', 'flashcards', 'quiz', 'exercise', 'review', 'mock_exam'].includes(s.activity) && strings(s.topics, 1) && s.topics.every(t => c.scope.includes(t)) && text(s.label) && Number.isInteger(s.minutes) && s.minutes > 0),
};

export function validateResource(r) {
  if (!exact(r, ['id', 'type', 'ref', 'sourceId', 'provenance', 'status', 'content', 'reviewNotes'])) fail('Support : champs invalides');
  if (!RESOURCE_TYPES.includes(r.type)) fail('Support : type inconnu');
  validateRef(r.ref);
  if (typeof r.sourceId !== 'string' || !/^src_[0-9a-f]{24}$/.test(r.sourceId)) fail('Support : source invalide');
  const p = r.provenance;
  if (!exact(p, ['generator', 'createdAt', 'inputsHash']) || !time(p.createdAt) || !hex64(p.inputsHash)) fail('Support : provenance invalide');
  const det = /^deterministic:[a-z_]+@\d+\.\d+\.\d+$/.test(p.generator), ai = /^ai:([a-z]+)$/.exec(p.generator);
  if (!det && !(ai && AI_PROVIDERS.includes(ai[1]))) fail('Support : générateur inconnu');
  if (!STATUSES.includes(r.status)) fail('Support : statut inconnu');
  if (ai && r.status === 'ready') fail('Support IA : relecture obligatoire avant d’être « prêt »');
  if (!strings(r.reviewNotes, 0, 20)) fail('Support : notes de relecture invalides');
  if (r.status === 'unavailable') {
    const c = r.content;
    if (!exact(c, ['capability', 'reason', 'requires']) || !(c.capability === null || CAPABILITIES.includes(c.capability)) || !text(c.reason) || !Array.isArray(c.requires) || !c.requires.every(x => PREREQUISITES.includes(x))) fail('Support indisponible : raison et prérequis obligatoires');
  } else if (!CONTENT[r.type](r.content)) fail('Support : contenu non conforme pour ' + r.type);
  for (const q of collectQuestions(r)) if (q.topic !== r.ref.topic && r.type !== 'mock_exam') fail('Support : question hors notion');
  // Zero mixing: a multi-topic resource stays inside the reference chapter.
  if (r.status !== 'unavailable' && Array.isArray(r.content.scope) && (!r.content.scope.includes(r.ref.topic) || r.content.scope.some(t => lookup(t).chapter !== r.ref.chapter || lookup(t).subject !== r.ref.subject))) fail('Support : périmètre mélangeant plusieurs chapitres');
  if (r.id !== resourceId(r.sourceId, r.type, p.inputsHash)) fail('Support : identifiant non conforme');
  return r;
}

export function collectQuestions(r) {
  if (r.status === 'unavailable') return [];
  if (r.type === 'quiz') return r.content.questions;
  if (r.type === 'mock_exam') return r.content.sections.flatMap(s => s.questions);
  return [];
}

/** Display state used by the UI: Prêt / Script seulement / À relire / Indisponible. */
export function supportState(r) {
  if (r.status === 'unavailable') return 'unavailable';
  if (r.status === 'needs_review') return 'needs_review';
  return r.type === 'podcast' || r.type === 'video' ? 'script_only' : 'ready';
}
