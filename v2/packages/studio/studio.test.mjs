import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CATALOG, scopedTopics } from '../learning-engine/chapter-lock.mjs';
import { auditItem } from '../math-engine/audit.mjs';
import { sha256, canonical } from './hash.mjs';
import { RESOURCE_TYPES, catalogHash, collectQuestions, createCatalogSource, createPhotoSource, createExcerptSource, resourceId, supportState, validateResource, validateSource } from './model.mjs';
import { runTransformer, revisionPlan, misconceptionsFor } from './transformers.mjs';
import { createRegistry, registerProvider, requestProvider, acceptProviderOutput } from './providers.mjs';
import { transform, transformAll, buildStudio, emptyStudio, addSource, saveResource, removeSource, validateStudio, resourcesOf, withStudio, MAX_SOURCES } from './studio.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const throws = (f, re) => { assert.throws(f, re); n++; };
const rejects = async (p, re) => { await assert.rejects(p, re); n++; };
const NOW = Date.UTC(2026, 11, 8, 9), UNTIL = '2027-01-15';
const ctx = topic => { const t = CATALOG.find(x => x.id === topic); return { subject: t.subject, chapter: t.chapter, topic, point: t.point, session: 2027, confirmed: true, method: 'selection' }; };

// ---------- hash ----------
for (const s of ['', 'abc', 'Équation d’une tangente — u₀ × qⁿ 🎓', 'x'.repeat(1000)]) ok(sha256(s) === createHash('sha256').update(s, 'utf8').digest('hex'), 'sha256 matches node:crypto');
ok(canonical({ b: 1, a: [2, { d: 1, c: 0 }] }) === '{"a":[2,{"c":0,"d":1}],"b":1}', 'canonical JSON sorts keys');

// ---------- provenance and stable hashes ----------
const s1 = createCatalogSource(ctx('power'), NOW), s2 = createCatalogSource(ctx('power'), NOW + 999);
ok(s1.id === s2.id && s1.provenance.hash === s2.provenance.hash && s1.provenance.hash === catalogHash('power'), 'source id/hash independent of capture time');
ok(/^src_[0-9a-f]{24}$/.test(s1.id) && s1.provenance.origin === 'catalog:power' && s1.confirmedByStudent, 'catalogue provenance');
const a = transform(s1, 'quiz', { context: ctx('power'), now: NOW, seed: 7 }), b = transform(s2, 'quiz', { context: ctx('power'), now: NOW + 5, seed: 7 });
ok(a.id === b.id && a.provenance.inputsHash === b.provenance.inputsHash && canonical(a.content) === canonical(b.content), 'same inputs -> same resource id and content');
ok(transform(s1, 'quiz', { context: ctx('power'), now: NOW, seed: 8 }).id !== a.id, 'seed is part of quiz inputs');
ok(transform(s1, 'lesson', { context: ctx('power'), now: NOW, seed: 1 }).id === transform(s1, 'lesson', { context: ctx('power'), now: NOW, seed: 9 }).id, 'seed does not affect a lesson id');
ok(a.provenance.generator === 'deterministic:quiz@1.0.0' && a.sourceId === s1.id && a.ref.topic === 'power', 'resource provenance');
throws(() => validateResource({ ...a, id: resourceId(a.sourceId, 'quiz', '0'.repeat(64)) }), /identifiant/);
throws(() => validateResource({ ...a, provenance: { ...a.provenance, generator: 'ai:unknown' } }), /générateur/);
throws(() => validateResource({ ...a, extra: 1 }), /champs/);
throws(() => validateSource({ ...s1, provenance: { ...s1.provenance, hash: 'f'.repeat(64) } }), /identifiant/);
throws(() => validateSource({ ...s1, ref: { ...s1.ref, chapter: 'suites' } }), /incohérente/);

// ---------- Course Lock ----------
throws(() => transform(createCatalogSource(ctx('geo'), NOW), 'lesson', { context: ctx('power'), now: NOW }), /Chapitre différent/);
throws(() => transform(createCatalogSource(ctx('uniform'), NOW), 'lesson', { context: ctx('velocity'), now: NOW }), /point d’arrêt/);
throws(() => createCatalogSource(ctx('velocity'), NOW, 'uniform_accel'), /point d’arrêt/);
throws(() => transform(createCatalogSource(ctx('power'), NOW), 'lesson', { context: ctx('sum'), now: NOW }), /point d’arrêt/); // same chapter, not in scope
throws(() => transform(s1, 'lesson', { context: { ...ctx('power'), confirmed: false }, now: NOW }), /non confirmé/);
const early = createCatalogSource(ctx('velocity'), NOW, 'reference');
ok(transform(early, 'lesson', { context: ctx('velocity'), now: NOW }).status === 'ready', 'earlier point of the locked scope is allowed');
throws(() => runTransformer('podcast', { ...s1, kind: 'photo' }, { context: ctx('power'), now: NOW }), /origine|identifiant/);

// ---------- every transformer on every maths and physics topic ----------
const topics = CATALOG.filter(t => t.subject !== 'philo');
for (const t of topics) {
  const c = ctx(t.id), scope = scopedTopics(c), src = createCatalogSource(c, NOW);
  const all = transformAll(src, { context: c, now: NOW, seed: 42, until: UNTIL });
  ok(Object.keys(all).join() === RESOURCE_TYPES.join(), t.id + ': nine resources');
  for (const [type, r] of Object.entries(all)) {
    validateResource(r); n++;
    ok(r.status === 'ready' && r.sourceId === src.id && r.ref.topic === t.id, `${t.id}/${type} ready`);
    ok(canonical(JSON.parse(JSON.stringify(r))) === canonical(r), `${t.id}/${type} JSON round-trip`);
    for (const q of collectQuestions(r)) {
      const audit = auditItem(q);
      ok(!audit.recognised || audit.ok, `${t.id}/${type}: ${q.id} re-audited`);
      ok(scope.includes(q.topic) && CATALOG.find(x => x.id === q.topic).chapter === t.chapter, 'question inside the locked scope');
      if (q.origin === 'generated') ok(audit.recognised && audit.ok, 'generated variant recognised and correct');
    }
  }
  ok(all.lesson.content.sections.map(s => s.kind).join() === 'essential,rule,method,example,mistakes', t.id + ': lesson sections');
  ok(all.lesson.content.sections[1].body === t.rule, t.id + ': rule copied verbatim from the catalogue');
  ok(all.mock_exam.content.stopPoint === t.id && all.mock_exam.content.sections.every(s => scope.includes(s.topic)), t.id + ': mock exam within scope');
  ok(/Aucune note/.test(all.mock_exam.content.disclaimer), 'no grade promised');
  ok(supportState(all.podcast) === 'script_only' && all.podcast.content.media.status === 'unavailable', t.id + ': podcast script only');
  ok(supportState(all.video) === 'script_only' && all.video.content.media.requires.includes('api_key'), t.id + ': video storyboard only');
  const plan = all.revision_plan.content;
  ok(plan.stopPoint === t.id && plan.sessions.every(s => s.topics.every(x => scope.includes(x))), t.id + ': plan never beyond the stop point');
  ok(plan.sessions.every(s => s.date <= UNTIL && s.date >= '2026-12-08'), t.id + ': plan within dates');
  // course order: a topic's lesson comes before any activity on a later topic's lesson
  const firstLesson = scope.map(id => plan.sessions.findIndex(s => s.activity === 'lesson' && s.topics[0] === id));
  ok(firstLesson.every((v, i) => v >= 0 && (i === 0 || v > firstLesson[i - 1])), t.id + ': lessons in course order');
  ok(scope.every(id => plan.sessions.findIndex(s => s.topics.length === 1 && s.topics[0] === id && s.activity !== 'lesson') > plan.sessions.findIndex(s => s.activity === 'lesson' && s.topics[0] === id)), t.id + ': course before practice');
}
const pq = transform(createCatalogSource(ctx('power'), NOW), 'quiz', { context: ctx('power'), now: NOW, seed: 3 });
ok(pq.content.generatedCount === 5 && pq.content.questions.length === 6, 'maths quiz: reference exercise + 5 audited variants');
{ // review 2026-12-09 (C1): the delayed-proof pool is never exposed by Studio, in any support
  const { proofPool } = await import('./transformers.mjs');
  const { GENERATABLE } = await import('../math-engine/generator.mjs');
  let checked = 0;
  for (const t of CATALOG.filter(x => x.subject === 'maths')) {
    const pool = proofPool(t.id); if (!pool.length) continue;
    const all = JSON.stringify(transformAll(createCatalogSource(ctx(t.id), NOW), { context: ctx(t.id), now: NOW, until: '2027-01-15' }));
    for (const p of pool) { ok(!all.includes(JSON.stringify(p).slice(1, -1)), 'proof item never in Studio: ' + p); checked++; }
  }
  ok(checked >= 20, 'proof pool checked on every maths point (' + checked + ')');
}
ok(misconceptionsFor('power').length === 2 && misconceptionsFor('velocity').length === 0, 'misconceptions read from the generator');
// Philosophy: no automatic correction -> explicit unavailability, never a fake quiz
const ph = transformAll(createCatalogSource(ctx('freedom'), NOW), { context: ctx('freedom'), now: NOW, until: UNTIL });
ok(ph.quiz.status === 'unavailable' && ph.mock_exam.status === 'unavailable' && ph.quiz.content.capability === null, 'philo quiz/mock unavailable');
ok(ph.lesson.status === 'ready' && ph.exercise.content.kind === 'open' && ph.revision_plan.status === 'ready', 'philo lesson/open exercise/plan');

// ---------- revision plan edge cases ----------
const vc = ctx('acceleration'), vs = createCatalogSource(vc, NOW);
const tight = transform(vs, 'revision_plan', { context: vc, now: NOW, until: '2026-12-09' });
ok(tight.content.sessions.every(s => s.date <= '2026-12-09') && tight.content.note && tight.content.sessions.some(s => s.activity === 'mock_exam'), 'packed plan stays before the target date');
ok(transform(vs, 'revision_plan', { context: vc, now: NOW }).status === 'unavailable', 'missing target date -> unavailable, not invented');
throws(() => transform(vs, 'revision_plan', { context: vc, now: NOW, until: '2026-12-01' }), /passée/);
ok(transform(vs, 'revision_plan', { context: vc, now: NOW, until: '2027-02-30' }).status === 'unavailable', 'impossible calendar date refused');
throws(() => revisionPlan(['velocity'], NOW, '2028-12-01'), /limité/);

// ---------- providers: unavailable by default, no fake content ----------
const photo = createPhotoSource(ctx('power'), 'data:image/png;base64,iVBORw0KGgo=', NOW, { confirmedByStudent: true });
for (const type of RESOURCE_TYPES) {
  const r = transform(photo, type, { context: ctx('power'), now: NOW });
  ok(r.status === 'unavailable' && Object.keys(r.content).join() === 'capability,reason,requires' && r.content.requires.length >= 3, 'photo ' + type + ' unavailable with prerequisites');
}
ok(transform(photo, 'lesson', { context: ctx('power'), now: NOW }).content.capability === 'lesson_from_photo', 'lesson from photo needs a provider');
const excerpt = createExcerptSource(ctx('power'), 'Dériver une puissance : (xⁿ)′ = n xⁿ⁻¹', NOW);
throws(() => transform(excerpt, 'lesson', { context: ctx('power'), now: NOW }), /non confirmée/);
throws(() => createPhotoSource(ctx('power'), 'https://example.com/a.png', NOW), /Image locale/);
ok(!JSON.stringify(photo).includes('base64'), 'photo bytes are not stored in the source');
const reg0 = createRegistry();
const un = await requestProvider(reg0, 'podcast_audio', { source: s1, type: 'podcast', context: ctx('power'), now: NOW, inputsHash: 'a'.repeat(64) });
ok(un.status === 'unavailable' && un.content.capability === 'podcast_audio', 'empty registry -> unavailable');
throws(() => registerProvider(reg0, 'ocr', { id: 'ai:fake', produce: async () => null }), /Fournisseur/);
throws(() => registerProvider(reg0, 'teleport', { id: 'ai:openai', produce: async () => null }), /Capacité/);
// Synthetic fixture (test only) standing in for a future AI provider.
const inputsHash = 'b'.repeat(64), lesson = transform(s1, 'lesson', { context: ctx('power'), now: NOW });
const fake = (patch = {}) => ({ ...lesson, id: resourceId(s1.id, 'lesson', inputsHash), provenance: { generator: 'ai:anthropic', createdAt: NOW, inputsHash }, status: 'ready', ...patch });
const reg = registerProvider(reg0, 'lesson_from_photo', { id: 'ai:anthropic', produce: async () => JSON.stringify(fake()) });
const got = await requestProvider(reg, 'lesson_from_photo', { source: s1, type: 'lesson', context: ctx('power'), now: NOW, inputsHash });
ok(got.status === 'needs_review' && /à relire/.test(got.reviewNotes.at(-1)), 'AI output downgraded to needs_review');
throws(() => validateResource(fake()), /relecture/);
throws(() => acceptProviderOutput(fake({ provenance: { generator: 'ai:openai', createdAt: NOW, inputsHash } }), { sourceId: s1.id, type: 'lesson', inputsHash, ref: s1.ref }, 'ai:anthropic'), /Provenance/);
throws(() => acceptProviderOutput(fake({ ref: { subject: 'maths', chapter: 'derive', topic: 'sum' } }), { sourceId: s1.id, type: 'lesson', inputsHash, ref: s1.ref }, 'ai:anthropic'), /hors notion/);
const aiQuizHash = 'c'.repeat(64), badQ = { id: 'ai-1', topic: 'power', prompt: 'Dérive 5x².', choices: ['10x', '5x', '10x²'], correct: 1, explanation: 'faux', origin: 'ai', audit: { recognised: true, ok: true, kind: 'derivative' } };
const aiQuiz = { id: resourceId(s1.id, 'quiz', aiQuizHash), type: 'quiz', ref: s1.ref, sourceId: s1.id, provenance: { generator: 'ai:openai', createdAt: NOW, inputsHash: aiQuizHash }, status: 'needs_review', content: { questions: [badQ], generatedCount: 0, excluded: [] }, reviewNotes: [] };
throws(() => acceptProviderOutput(aiQuiz, { sourceId: s1.id, type: 'quiz', inputsHash: aiQuizHash, ref: s1.ref }, 'ai:openai'), /auditeur/);
ok(acceptProviderOutput({ ...aiQuiz, content: { ...aiQuiz.content, questions: [{ ...badQ, correct: 0 }] } }, { sourceId: s1.id, type: 'quiz', inputsHash: aiQuizHash, ref: s1.ref }, 'ai:openai').status === 'needs_review', 'audited AI quiz accepted as needs_review');
await rejects(requestProvider(reg, 'lesson_from_photo', { source: createCatalogSource(ctx('geo'), NOW), type: 'lesson', context: ctx('power'), now: NOW, inputsHash }), /Chapitre/);

// ---------- state: cascade deletion, caps, JSON round-trip ----------
const { source, resources } = buildStudio(vc, { now: NOW, until: UNTIL });
let st = addSource(emptyStudio(), source);
for (const r of Object.values(resources)) st = saveResource(st, r);
const other = createCatalogSource(vc, NOW, 'velocity');
st = saveResource(addSource(st, other), transform(other, 'sheet', { context: vc, now: NOW }));
ok(Object.keys(st.resources).length === 10 && resourcesOf(st, source.id).length === 9, 'resources stored');
const round = JSON.parse(JSON.stringify(st));
ok(canonical(validateStudio(round)) === canonical(st), 'studio JSON round-trip');
throws(() => saveResource(emptyStudio(), resources.lesson), /absente/);
throws(() => validateStudio({ sources: {}, resources: { [resources.lesson.id]: resources.lesson } }), /orphelin/);
st = removeSource(st, source.id);
ok(!st.sources[source.id] && resourcesOf(st, source.id).length === 0 && Object.keys(st.resources).length === 1, 'cascade deletion of derived resources');
throws(() => removeSource(st, source.id), /inconnue/);
let full = emptyStudio();
const phs = Array.from({ length: MAX_SOURCES }, (_, i) => createExcerptSource(vc, 'extrait ' + i, NOW, { confirmedByStudent: true }));
for (const s of phs) full = addSource(full, s);
throws(() => addSource(full, createExcerptSource(vc, 'un de trop', NOW)), /plein/);
const app = withStudio({ schema: 3 }, s => addSource(s, source));
ok(app.schema === 3 && app.studio.sources[source.id], 'state.studio helper');
console.log(`${n} studio assertions passed · ${topics.length} topics × ${RESOURCE_TYPES.length} supports`);
