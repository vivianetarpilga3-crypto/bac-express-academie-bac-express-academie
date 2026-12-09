import assert from 'node:assert/strict';
import { generate, diagnose, GENERATABLE, MISCONCEPTIONS } from './generator.mjs';
import { auditItem } from './audit.mjs';
import { TOPICS } from '../learning-engine/guided-rescue.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const catalogue = TOPICS.flatMap(t => t.items.map(i => i.prompt));
const positions = new Set();
for (const topic of GENERATABLE) {
  ok(TOPICS.some(t => t.id === topic), 'generator topic exists in the guided catalogue: ' + topic);
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const item = generate(topic, seed * 104729, { exclude: catalogue });
    // independent re-audit (the generator also audits internally)
    const a = auditItem(item);
    ok(a.recognised && a.ok, `audited ${item.id}`);
    ok(item.choices.length === 3 && new Set(item.choices).size === 3, 'three distinct choices');
    ok(!catalogue.includes(item.prompt), 'transfer item differs from the catalogue');
    ok(Object.keys(item.misconceptions).length === 2, 'every distractor is tagged');
    for (const [i, m] of Object.entries(item.misconceptions)) ok(MISCONCEPTIONS[m] && Number(i) !== item.correct, 'known misconception on a wrong choice');
    positions.add(item.correct); seen.add(item.prompt);
  }
  ok(seen.size >= 20, `${topic}: variety (${seen.size} distinct prompts)`);
}
ok(positions.size === 3, 'correct answer position varies');
// determinism: same seed, same item (resumable sessions)
assert.deepEqual(generate('power', 42), generate('power', 42)); n++;
// diagnosis
const it = generate('power', 7);
ok(diagnose(it, it.correct) === null, 'correct choice has no misconception');
const wrong = [0, 1, 2].find(i => i !== it.correct);
ok(typeof diagnose(it, wrong).repair === 'string', 'wrong choice returns a remediation');
assert.throws(() => diagnose(it, 5), RangeError); n++;
assert.throws(() => generate('philosophy', 1)); n++;
console.log(`${n} generator assertions passed · ${GENERATABLE.length} topics × 200 seeds audited`);

// The light catalogue used by the app's first render stays in sync with the builders.
{
  const { GENERATABLE_TOPICS, MISCONCEPTIONS: M2 } = await import('./misconceptions.mjs');
  const { GENERATABLE, MISCONCEPTIONS: M1 } = await import('./generator.mjs');
  assert.deepEqual([...GENERATABLE_TOPICS].sort(), [...GENERATABLE].sort());
  assert.equal(M1, M2);
  console.log('misconceptions catalogue in sync');
}
