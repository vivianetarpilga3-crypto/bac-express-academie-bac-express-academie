import assert from 'node:assert/strict';
import { initial } from './guided-rescue.mjs';
import { lookup, confirmContext } from './chapter-lock.mjs';
import { dataInventory, learningAnalysis, exportData, validateExport, exportFileName } from './privacy.mjs';
const t = lookup('power');
const ctx = confirmContext({ topic: t.id, subject: t.subject, chapter: t.chapter, point: t.point, session: 2027, confirmed: true, method: 'selection' });
const now = Date.UTC(2026, 11, 8, 10);
const s = { ...initial(), lockedContext: ctx, coursePreview: { uris: ['data:a', 'data:b'] },
  attempts: [{ topic: 'power', correct: true, autonomous: true, at: now - 3 }, { topic: 'power', correct: false, assisted: true, at: now - 2 }, { topic: 'power', correct: true, phase: 'delayed', at: now - 1 }],
  transfers: [{ topic: 'power', misconception: 'initial-term-dropped', at: now }] };
const inv = dataInventory(s);
assert.deepEqual(inv.categories.map(c => c.key), ['lockedContext', 'coursePreview', 'attempts', 'transfers']);
assert.equal(inv.categories.find(c => c.key === 'coursePreview').count, 2);
assert.equal(inv.firstActivityAt, now - 3); assert.equal(inv.lastActivityAt, now);
assert.ok(inv.totalBytes > 100 && /appareil/.test(inv.storedOn));
const [row] = learningAnalysis(s);
assert.equal(row.answers, 3); assert.equal(row.correct, 2); assert.equal(row.autonomousCorrect, 1); assert.equal(row.assisted, 1);
assert.equal(row.delayedCorrect, 1); assert.equal(row.transfers, 1); assert.equal(row.misconceptions['initial-term-dropped'], 1);
assert.equal(row.note, null); assert.equal(row.point, t.point);
assert.match(learningAnalysis({ attempts: [{ topic: 'power', correct: true, at: 1 }] })[0].note, /Aucune vérification/);
const doc = exportData(s, { now, includePhotos: true });
assert.ok(validateExport(JSON.parse(JSON.stringify(doc))));
assert.deepEqual(doc.data, s); assert.notEqual(doc.data, s);
const light = exportData(s, { now }); // photos are opt-in by default
assert.equal(light.data.coursePreview.omitted, true); assert.ok(!JSON.stringify(light).includes('data:a'));
assert.equal(s.coursePreview.uris.length, 2, 'state not mutated');
assert.throws(() => exportData(s, {}));
assert.throws(() => validateExport({ ...doc, format: 'x' }), /reconnu/);
assert.throws(() => validateExport({ ...doc, version: 9 }), /Version/);
assert.throws(() => validateExport({ ...doc, data: { ...doc.data, attempts: 'x' } }), /incompatibles/);
assert.equal(exportFileName(now), 'bac-express-donnees-2026-12-08.json');
assert.deepEqual(dataInventory(initial()).categories, [], 'empty containers are not listed as data');
assert.equal(dataInventory({ ...s, physicsTransfers: [{ topic: 'velocity', at: now + 9 }] }).lastActivityAt, now + 9);
assert.equal(learningAnalysis({ attempts: [null, { topic: 'power', correct: true, at: 1 }] }).length, 1, 'corrupted rows ignored');
console.log('privacy: inventory, analysis, export, validation ok');
