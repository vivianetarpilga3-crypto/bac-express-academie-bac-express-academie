import assert from 'node:assert/strict';
import { checkSteps, ERROR_KINDS } from './reasoning.mjs';
import { generate } from './generator.mjs';
import { specFromPrompt } from './free-answer.mjs';
import { Poly, tangent, parsePoly, rat } from './poly.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const kinds = r => r.steps.map(s => s.status + (s.kind ? ':' + s.kind : ''));
const leaks = (r, forms) => JSON.stringify(r).match(new RegExp(forms.map(f => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')));

// --- correct derivations, 3 to 5 lines ---
let r = checkSteps({ task: 'derive', given: '3x^2+4x-5', steps: ['f(x) = 3x² + 4x − 5', "f'(x) = 3×2x^(2−1) + 4", '= 6x + 4'] });
eq(r.final, 'correct'); eq(r.firstError, null); eq(kinds(r), ['ok', 'ok', 'ok']);
r = checkSteps({ task: 'derive', given: '2x^3-x^2+7', steps: ['f(x) = 2x³ − x² + 7', 'f′(x) = 2 × 3x² − 2x + 0', '= 6x² − 2x + 0', 'donc f′(x) = 6x² − 2x'] });
eq(r.final, 'correct', 'four lines with connector word');
r = checkSteps({ task: 'derive', given: '(x+1)^2', steps: ['f(x) = (x+1)²', '= x² + 2x + 1', "f'(x) = 2x + 2 + 0", '= 2x + 2', 'f’(x) = 2(x + 1)'] });
eq(r.final, 'incomplete', 'five lines, factored last line is right but not reduced'); eq(r.firstError, null);
r = checkSteps({ task: 'derive', given: '(x+1)^2', steps: ['f(x) = (x+1)²', '= x² + 2x + 1', "f'(x) = 2x + 2 + 0", '= 2x + 2'] });
eq(r.final, 'correct');

// --- error at line 2 detected and classified ---
const cases = [
  ['2x^3-x', ['f(x) = 2x³ − x', 'f′(x) = 2 × 3x³ − 1', '= 6x³ − 1'], 'exponent'],
  ['2x^3-x', ['f(x) = 2x³ − x', 'f′(x) = 2x² − 1', '= 2x² − 1'], 'coefficient'],
  ['3x^2+4x-5', ['f(x) = 3x² + 4x − 5', 'f′(x) = 6x + 4 − 5', '= 6x − 1'], 'constant'],
  ['3x^2+4x-5', ['f(x) = 3x² + 4x − 5', 'f′(x) = 6x', '= 6x'], 'lost-term'],
  ['-3x^2+4x', ['f(x) = −3x² + 4x', 'f′(x) = 6x + 4', '= 6x + 4'], 'sign'],
];
for (const [f, steps, kind] of cases) {
  r = checkSteps({ task: 'derive', given: f, steps });
  eq(r.firstError?.index, 1, `first error at line 2 for ${f}`); eq(r.firstError.kind, kind, `kind ${kind}`);
  eq(r.final, 'incorrect'); ok(r.steps[0].status === 'ok' && r.steps[1].status === 'error');
  ok(/^Ligne 2/.test(r.steps[1].message), 'message points to the line');
  ok(!leaks(r, [Poly.str(Poly.derive(parsePoly(f)))]), 'no leak of the derivative: ' + f);
  ok(ERROR_KINDS.includes(r.firstError.kind));
}
// later lines inherit the error but are consistent
r = checkSteps({ task: 'derive', given: '3x^2+4x-5', steps: ['f′(x) = 6x + 4 − 5', '= 6x − 1'] });
ok(r.steps[1].status === 'ok' && r.steps[1].inherited, 'consistent line after an error is flagged as inherited');
// equivalence break inside a simplification
r = checkSteps({ task: 'simplify', given: '2(x-2)+3x', steps: ['2x − 4 + 3x', '= 5x + 4'] });
eq(r.firstError.index, 1); eq(r.firstError.kind, 'sign');
r = checkSteps({ task: 'simplify', given: '2(x-2)+3x', steps: ['2x − 4 + 3x', '= 5x'] });
eq(r.firstError.kind, 'lost-term');
r = checkSteps({ task: 'simplify', given: '2(x-2)+3x', steps: ['2x − 4 + 3x', '= 6x − 4'] });
eq(r.firstError.kind, 'arithmetic');
r = checkSteps({ task: 'simplify', given: 'x*x*3', steps: ['3x²', '= 3x³'] });
eq(r.firstError.kind, 'exponent');
r = checkSteps({ task: 'simplify', given: '2(x-2)+3x', steps: ['A = 2x − 4 + 3x', 'A = 5x − 4'] });
eq(r.final, 'correct');

// --- evaluate ---
r = checkSteps({ task: 'evaluate', given: { f: 'x^2+2x', a: -3 }, steps: ['f(−3) = (−3)² + 2 × (−3)', '= 9 − 6', '= 3'] });
eq(r.final, 'correct');
r = checkSteps({ task: 'evaluate', given: { f: 'x^2+2x', a: -3 }, steps: ['f(−3) = (−3)² + 2 × (−3)', '= −9 − 6', '= −15'] });
eq(r.firstError.index, 1); eq(r.firstError.kind, 'sign');
r = checkSteps({ task: 'evaluate', given: { f: 'x^2+2x', a: -3 }, steps: ['f(−3) = 9 + 6', '= 15'] });
eq(r.firstError.index, 0); eq(r.firstError.kind, 'substitution');
r = checkSteps({ task: 'evaluate', given: { f: 'x^2+2x', a: -3 }, steps: ['f(3) = 9 + 6', '= 15'] });
eq(r.firstError.kind, 'substitution', 'computed at the wrong point');
r = checkSteps({ task: 'evaluate', given: { f: 'x^2+2x', a: -3 }, steps: ['f(−3) = 9 + 6', '= 16'] });
eq(r.firstError.index, 0, 'the FIRST error is reported');
r = checkSteps({ task: 'evaluate', given: { f: 'x^2+2x', a: -3 }, steps: ['f(−3) = 3 x (−3)'] });
ok(r.steps[0].status !== 'ok', '"x" used as a times sign is not read as the variable silently');

// --- tangent ---
const tan = { task: 'tangent', given: { f: 'x^2', a: 3 } };
r = checkSteps({ ...tan, steps: ['f(3) = 3² = 9', "f'(x) = 2x", "f'(3) = 2 × 3 = 6", 'y = 9 + 6(x − 3)', 'y = 6x − 9'] });
eq(r.final, 'correct', 'five-line tangent');
r = checkSteps({ ...tan, steps: ['f(3) = 9', "f'(3) = 6", 'y = 9 + 6(x + 3)', 'y = 6x + 27'] });
eq(r.firstError.index, 2); eq(r.firstError.kind, 'sign'); ok(r.steps[3].inherited);
r = checkSteps({ ...tan, steps: ['f(3) = 9', "f'(x) = x", "f'(3) = 3"] });
eq(r.firstError.index, 1); eq(r.firstError.kind, 'coefficient');
r = checkSteps({ ...tan, steps: ['f(3) = 9', "f'(3) = 6", 'y = 6(x − 3)'] });
eq(r.firstError.kind, 'lost-term', 'f(a) forgotten');
r = checkSteps({ ...tan, steps: ['f(3) = 9', "f'(3) = 6"] });
eq(r.final, 'incomplete');
ok(!leaks(r, ['6x-9', '6x − 9', 'y=6x']), 'incomplete: the tangent is not revealed');

// --- no leak of the solution unless revealSolution ---
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const item = generate('tangent', seed * 997);
  const { context } = specFromPrompt(item.prompt);
  const T = tangent(context.f, context.a);
  const res = checkSteps({ task: 'tangent', given: { f: context.f, a: context.a }, steps: ['y = 0'] });
  const forms = [Poly.str(T), item.choices[item.correct], item.choices[item.correct].replace(/^y=/, '')];
  ok(res.final === 'incorrect' && !leaks(res, forms), 'no leak with revealSolution=false: ' + item.prompt);
  ok(!('solution' in res));
  const shown = checkSteps({ task: 'tangent', given: { f: context.f, a: context.a }, steps: ['y = 0'], revealSolution: true });
  ok(typeof shown.solution === 'string' && shown.solution.startsWith('y = '), 'solution only on request');
}

// --- unreadable lines and robustness ---
r = checkSteps({ task: 'derive', given: 'x^2', steps: ['f′(x) = x2'] });
eq(r.steps[0].status, 'unreadable'); eq(r.final, 'incomplete');
r = checkSteps({ task: 'derive', given: 'x^2', steps: ['', '   ', 'g(x) = 2x'] });
eq(r.steps.length, 1, 'blank lines ignored'); eq(r.steps[0].index, 2);
r = checkSteps({ task: 'derive', given: 'x^2', steps: ['truc = 2x'] });
eq(r.steps[0].status, 'unreadable');
r = checkSteps({ task: 'tangent', given: { f: 'x^2', a: 3 }, steps: ['6x − 9'] });
eq(r.steps[0].status, 'unreadable', 'tangent line without saying what it is');
r = checkSteps({ task: 'derive', given: 'x^2', steps: [] });
eq(r.final, 'incomplete');
r = checkSteps({ task: 'derive', given: 'x^2', steps: ['2x'], expected: '3x' });
ok(r.expectedMismatch && r.final === 'correct', 'a wrong expected value is detected, recomputation wins');
r = checkSteps({ task: 'derive', given: 'x^2', steps: ['f′(x) = ' + 'x+'.repeat(150) + 'x'] });
eq(r.steps[0].status, 'unreadable');
assert.throws(() => checkSteps({ task: 'integrate', given: 'x', steps: [] }), TypeError); n++;
r = checkSteps({ task: 'evaluate', given: { f: 'x^2', a: rat(1, 2) }, steps: ['f(1/2) = 1/4'] });
eq(r.final, 'correct');
console.log(`${n} reasoning assertions passed (first error located, classified, no solution leak)`);
