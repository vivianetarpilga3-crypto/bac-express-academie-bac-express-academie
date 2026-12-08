import assert from 'node:assert/strict';
import { checkFreeAnswer, readAnswer, specFromPrompt, isReducedPoly, isReducedNumber, diagnoseAnswer } from './free-answer.mjs';
import { generate, GENERATABLE, MISCONCEPTIONS } from './generator.mjs';
import { parsePoly } from './poly.mjs';
let n = 0;
const st = (input, expected, status, opts = {}, msg) => {
  const r = checkFreeAnswer(input, expected, opts);
  assert.equal(r.status, status, `${msg || ''} ${JSON.stringify(input)} vs ${expected}: got ${r.status} (${r.feedback})`);
  assert.equal(typeof r.feedback, 'string'); assert.ok(r.feedback.length > 0, 'feedback always present');
  n++; return r;
};
const L = { kind: 'line' }, N = { kind: 'number' };

// --- equivalent student writings (correct) ---
st('3x^2', '3x²', 'correct'); st('3x²', '3x^2', 'correct'); st('3*x^2', '3x^2', 'correct'); st('3 x²', '3x^2', 'correct');
st('3×x²', '3x^2', 'correct'); st('3·x^2', '3x^2', 'correct'); st('6x - 9', '6x-9', 'correct'); st('6x − 9', '6x-9', 'correct');
st('-9 + 6x', '6x-9', 'correct', {}, 'term order is free'); st('  6x-9  ', '6x-9', 'correct', {}, 'surrounding spaces');
st('6X - 9', '6x-9', 'correct', {}, 'capital X (auto-capitalisation)'); st('x', 'x', 'correct'); st('-x^3+2', '2-x³', 'correct');
st('y = 6x − 9', 'y=6x-9', 'correct', L); st('y=6x-9', 'y=6x−9', 'correct', L); st('Y = 6x - 9', 'y=6x-9', 'correct', L);
st('y = -9 + 6x', 'y=6x-9', 'correct', L); st('y = 4', 'y=4', 'correct', L);
st('1/2', '0.5', 'correct', N); st('0,5', '1/2', 'correct', N); st('0.5', '1/2', 'correct', N); st('-3', '-3', 'correct', N);
st('−3', '-3', 'correct', N); st('x = −3', '-3', 'correct', N, 'x = value for a zero'); st('u_5 = 12', '12', 'correct', N);
st('f(2) = 7', '7', 'correct', N); st("f'(x) = 6x", '6x', 'correct'); st('f′(x)=6x', '6x', 'correct'); st('f’(x) = 6x', '6x', 'correct');
st('(3/4)x', '3x/4', 'correct'); st('3x/4', '(3/4)x', 'correct'); st('x/2', '(1/2)x', 'correct'); st('2,5x', '5x/2', 'correct');
st('6t-1', '6t-1', 'correct', { variable: 't' }); st('0', '0', 'correct'); st('-3/4', '-0.75', 'correct', N);

// --- right but not reduced ---
st('2(x−2)', '2x−4', 'equivalent-unsimplified'); st('2(x-2)', '2x-4', 'equivalent-unsimplified');
st('3×2x', '6x', 'equivalent-unsimplified'); st('2x+3x', '5x', 'equivalent-unsimplified'); st('x^2+0x', 'x^2', 'equivalent-unsimplified');
st('1x', 'x', 'equivalent-unsimplified'); st('x^1', 'x', 'equivalent-unsimplified'); st('2x+(-3)', '2x-3', 'equivalent-unsimplified');
st('(x+1)^2', 'x^2+2x+1', 'equivalent-unsimplified'); st('3x^(2-1)', '3x', 'equivalent-unsimplified', {}, 'parenthesised exponent');
st('2/4', '1/2', 'equivalent-unsimplified', N); st('6/2', '3', 'equivalent-unsimplified', N); st('1+2', '3', 'equivalent-unsimplified', N);
st('(-3)', '-3', 'equivalent-unsimplified', N);
st('y = 9 + 6(x − 3)', 'y=6x-9', 'equivalent-unsimplified', L); const noY = st('6x − 9', 'y=6x-9', 'equivalent-unsimplified', L, '« y = » missing');
assert.match(noY.feedback, /y = /); n++;

// --- traps: ambiguous, never guessed ---
for (const [input, exp] of [['x2', '2x'], ['x2', 'x^2'], ['3x2', '6x'], ['3/4x', '3x/4'], ['3/4x', '3/(4)'], ['1/2(x+1)', 'x/2+1/2'], ['2x+-3', '2x-3'], ['2x-+3', '2x-3'], ['2x--3', '2x+3'], ['3*-2', '-6'], ['(x+1)3', '3x+3'], ['x²2', '2x^2'], ['2 3', '23'], ['x 2', '2x']]) {
  const r = st(input, exp, 'ambiguous', exp.match(/x/) ? {} : N);
  assert.ok(/écris|mets/i.test(r.feedback), 'asks for a clear writing'); n++;
}
// --- unreadable ---
st('', '1', 'unreadable', N); st('   ', '1', 'unreadable', N); st('x'.repeat(500), 'x', 'unreadable'); st('1'.repeat(500), '1', 'unreadable', N);
st('sin(x)', 'x', 'unreadable'); st('3/x', '3', 'unreadable'); st('x^-1', 'x', 'unreadable'); st('(x+1', 'x+1', 'unreadable');
st('x^13', 'x', 'unreadable'); st('√2', '1', 'unreadable', N); st('a=2', '2', 'unreadable', N); st('x = 6x − 9', 'y=6x-9', 'unreadable', L);
st('y=2=3', 'y=2', 'unreadable', L); st(null, '1', 'unreadable', N); st('((((x+1)^12)^12)^12)', 'x', 'unreadable', {}, 'bounded work');
st('0, 5', '0.5', 'ambiguous', N);

// --- incorrect, with diagnosis when determinable ---
const D = f => ({ context: { task: 'derive', f } });
let r = st('6x^3', '6x^2', 'incorrect', D('2x^3')); assert.equal(r.diagnosis.id, 'exponent-kept'); n++;
r = st('2x^2', '6x^2', 'incorrect', D('2x^3')); assert.equal(r.diagnosis.id, 'coefficient-dropped'); n++;
r = st('6x+4-5', '6x+4', 'incorrect', D('3x^2+4x-5')); assert.equal(r.diagnosis.id, 'constant-kept'); n++;
r = st('6x', '6x+4', 'incorrect', D('3x^2+4x-5')); assert.equal(r.diagnosis.id, 'linear-term-lost'); n++;
r = st('-6x+4', '6x+4', 'incorrect', D('3x^2+4x-5')); assert.equal(r.diagnosis.id, 'sign-flip'); n++;
r = st('2x+4', '6x+4', 'incorrect', { context: { task: 'derive', f: '3x^2+4x' } }); assert.ok(r.possibleErrors.length <= 1); n++;
r = st('y = 6x + 27', 'y=6x-9', 'incorrect', { kind: 'line', context: { task: 'tangent', f: 'x^2', a: 3 } }); assert.equal(r.diagnosis.id, 'tangent-sign'); n++;
r = st('y = 6x + 9', 'y=6x-9', 'incorrect', { kind: 'line', context: { task: 'tangent', f: 'x^2', a: 3 } }); assert.equal(r.diagnosis.id, 'tangent-intercept'); n++;
r = st('-15', '3', 'incorrect', { kind: 'number', context: { task: 'evaluate', f: 'x^2+2x', a: -3 } }); assert.equal(r.diagnosis.id, 'negative-square'); n++;
r = st('y = x^2', 'y=6x-9', 'incorrect', L); assert.match(r.feedback, /droite/); n++;
r = st('2x', '3', 'incorrect', N); assert.match(r.feedback, /nombre/); n++;
r = st('7', '3', 'incorrect', N); assert.equal(r.diagnosis, null); assert.ok(!r.feedback.includes('3'), 'no answer leak'); n++;
st('2x+4', '2x-4', 'incorrect'); st('0.25', '1/2', 'incorrect', N);
// feedback never reveals the expected answer
for (const [i, e, o] of [['5x', '6x-1', D('3x^2-x')], ['2(x−2)', '2x+4', {}], ['y=2x', 'y=6x-9', L]]) { const q = checkFreeAnswer(i, e, o); assert.ok(!q.feedback.includes('6x') || i.includes('6x'), 'no leak'); n++; }

// --- preview reader and helpers ---
const p = readAnswer('3x² − 4x', {}); assert.equal(p.status, 'readable'); assert.equal(p.display, '3x² − 4x'); n++;
assert.equal(readAnswer('y=2(x-1)', { kind: 'line' }).display, 'y = 2(x − 1)'); n++;
assert.equal(readAnswer('0,5', { kind: 'number' }).display, '0,5'); n++;
assert.equal(readAnswer('x2').status, 'ambiguous'); n++;
assert.equal(checkFreeAnswer('2(x−2)', '2x-4').normalized, '2x-4'); n++;
assert.ok(isReducedPoly('3x^2-4x+1') && !isReducedPoly('3x^2+2x^2') && !isReducedPoly('2(x+1)') && !isReducedPoly('0x+1')); n++;
assert.ok(isReducedNumber('-3/4') && !isReducedNumber('2/4') && !isReducedNumber('3/1') && isReducedNumber('0.5')); n++;
assert.throws(() => readAnswer('x', { kind: 'matrix' }), TypeError); n++;
assert.deepEqual(diagnoseAnswer(null, parsePoly('x'), parsePoly('2x')), { diagnosis: null, possibleErrors: [] }); n++;
const cases = n;

// --- property: generated items answered in free text ---
let items = 0, determinable = 0, ambiguousDiag = 0;
const plain = s => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => '^' + '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/−/g, '-');
for (const topic of GENERATABLE) {
  for (let seed = 1; seed <= 30; seed++) {
    const item = generate(topic, seed * 7477 + 13);
    const spec = specFromPrompt(item.prompt);
    assert.ok(spec, 'prompt recognised: ' + item.prompt);
    const opts = { kind: spec.kind, context: spec.context };
    // the recomputed expectation matches the generator's key (never trusted blindly)
    for (const typed of [item.choices[item.correct], plain(item.choices[item.correct])]) {
      const good = checkFreeAnswer(typed, spec.expected, opts);
      assert.equal(good.status, 'correct', `${item.id} correct answer typed « ${typed} »: ${good.status} ${good.feedback}`);
    }
    for (const [i, tag] of Object.entries(item.misconceptions)) {
      const bad = checkFreeAnswer(item.choices[i], spec.expected, opts);
      assert.equal(bad.status, 'incorrect', `${item.id} distractor ${item.choices[i]}`);
      assert.ok(MISCONCEPTIONS[tag]);
      if (bad.possibleErrors.length === 1) { assert.equal(bad.diagnosis.id, tag, `${item.id}: ${item.choices[i]} diagnosed ${bad.diagnosis.id}, tagged ${tag}`); determinable++; }
      else { assert.ok(bad.possibleErrors.includes(tag), `${item.id}: tag ${tag} among ${bad.possibleErrors}`); ambiguousDiag++; }
    }
    items++;
  }
}
assert.ok(items >= 200); assert.ok(determinable / (determinable + ambiguousDiag) > 0.9, 'most distractors diagnosed');
console.log(`${cases} free-answer cases passed · ${items} generated items: answer correct, ${determinable} distractors diagnosed exactly, ${ambiguousDiag} with several possible errors (not guessed)`);
