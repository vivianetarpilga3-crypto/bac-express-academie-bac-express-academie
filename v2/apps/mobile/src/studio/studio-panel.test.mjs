import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RESOURCE_TYPES, buildStudio, supportState } from '../../../../packages/studio/studio.mjs';
import { STUDIO_LABELS, STATE_LABELS, PREREQUISITE_LABELS, planHorizon, provenanceLines } from './labels.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const src = readFileSync(new URL('./StudioPanel.js', import.meta.url), 'utf8');
ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src), 'no hard-coded colour in StudioPanel');
ok(!/from 'react-native'/.test(src), 'StudioPanel only uses design-system components');
ok(RESOURCE_TYPES.every(t => STUDIO_LABELS[t]), 'a label for each support');
ok(['ready', 'script_only', 'needs_review', 'unavailable'].every(s => STATE_LABELS[s]), 'a label for each state');
const now = Date.UTC(2026, 11, 8, 22);
ok(planHorizon(now, 1) === '2026-12-08' && planHorizon(now, 14) === '2026-12-21', 'plan horizon');
const ctx = { subject: 'maths', chapter: 'suites', topic: 'geo', point: 'Suite géométrique', session: 2027, confirmed: true, method: 'selection' };
const { source, resources } = buildStudio(ctx, { now, until: planHorizon(now, 14) });
for (const r of Object.values(resources)) {
  ok(STATE_LABELS[supportState(r)], r.type + ' state labelled');
  ok(provenanceLines(r, source)[0].includes(r.provenance.generator), r.type + ' provenance shown');
  if (r.status === 'unavailable') ok(r.content.requires.every(x => PREREQUISITE_LABELS[x]), 'prerequisites labelled');
}
console.log(`${n} studio panel assertions passed`);
