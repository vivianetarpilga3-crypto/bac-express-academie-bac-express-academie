import assert from 'node:assert/strict';
import { checkQuantity, parseAnswer, significantFigures, conversionSlip, sigFiguresNote } from './quantity.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const V = { value: 6, unit: 'm·s⁻¹' };
const status = (a, e = V, o) => checkQuantity(a, e, o).status;

// ---- accepted spellings of the right answer
for (const a of ['6 m/s', '6,0 m·s⁻¹', '6.0 m.s-1', '6e0 m/s', '6E0 m/s', '6m/s', 'vₓ = 6 m/s', '+6 m/s', '6 m·s⁻¹.', '6,03 m/s', '0,6×10¹ m/s', '6 m s^-1'])
  ok(status(a) === 'correct', `correct: ${a} -> ${status(a)}`);
for (const a of ['21,6 km/h', '21,6 km·h⁻¹', '0,006 km/s', '360 m/min'])
  ok(status(a) === 'correct-other-unit' && checkQuantity(a, V).ok, `correct in another unit: ${a}`);
ok(status('2,5×10³ J', { value: 2500, unit: 'J' }) === 'correct', '2,5×10³ J');
ok(status('2,5 x 10^3 J', { value: 2500, unit: 'J' }) === 'correct', '2,5 x 10^3 J');
ok(status('2,5·10⁻³ kg', { value: 2.5, unit: 'g' }) === 'correct-other-unit', '2,5·10⁻³ kg = 2,5 g');
ok(status('12 000 m', { value: 12, unit: 'km' }) === 'correct-other-unit', 'thousands separator');
ok(status('−9,81 m·s⁻²', { value: -9.81, unit: 'm/s²' }) === 'correct', 'negative with Unicode minus');
ok(status('0 m/s', { value: 0, unit: 'm/s' }) === 'correct' && status('0,1 m/s', { value: 0, unit: 'm/s' }) === 'wrong-value', 'zero expected uses an absolute tolerance');

// ---- every status
const r1 = checkQuantity('6', V);
ok(r1.status === 'missing-unit' && !r1.ok && r1.valueWouldBeRight && /Unité absente/.test(r1.detail), 'missing-unit (value right)');
ok(checkQuantity('7', V).status === 'missing-unit' && !checkQuantity('7', V).valueWouldBeRight, 'missing-unit (value wrong)');
ok(checkQuantity('6', V, { requireUnit: false }).status === 'correct' && checkQuantity('7', V, { requireUnit: false }).status === 'wrong-value', 'requireUnit=false');
ok(checkQuantity('21,6', V, { requireUnit: false }).status === 'conversion-error', 'requireUnit=false still names the slip');
ok(status('6 m') === 'wrong-dimension' && status('6 m·s⁻²') === 'wrong-dimension' && status('6 J') === 'wrong-dimension', 'wrong-dimension');
const slips = [['21,6 m/s', 3.6, 'kmh-ms'], ['6 km/h', 1 / 3.6, 'kmh-ms'], ['360 m/s', 60, 'time-units'], ['0,1 m/s', 1 / 60, 'time-units'], ['21600 m/s', 3600, 'time-units'],
  ['6000 m/s', 1000, 'prefix'], ['0,006 m/s', 1e-3, 'prefix'], ['600 m/s', 100, 'prefix'], ['6 mm/s', 1e-3, 'prefix']];
for (const [a, k, id] of slips) {
  const r = checkQuantity(a, V);
  ok(r.status === 'conversion-error' && Math.abs(r.slip.factor - k) < 1e-12 && r.slip.id === id && /facteur/.test(r.detail), `conversion-error ${a} -> ${r.status} ${r.slip?.factor}`);
}
ok(status('5 m/s') === 'wrong-value' && status('6,2 m/s') === 'wrong-value', 'wrong-value');
ok(checkQuantity('-6 m/s', V).signError === true && /signe/.test(checkQuantity('-6 m/s', V).detail), 'sign error is named');
for (const a of ['', 'abc', 'six m/s', 'm/s 6', '6 xyz', '6 M', '6 m/s/s', null, 'x'.repeat(100)]) ok(status(a) === 'unreadable', `unreadable: ${a}`);
ok(/ambigu/.test(checkQuantity('6 mn', { value: 6, unit: 'min' }).detail), 'unit ambiguity reported as such');
ok(checkQuantity('6,1 m/s', V, { relTol: 0.05 }).status === 'correct' && checkQuantity('6,1 m/s', V).status === 'wrong-value', 'relTol option');

// ---- normalized SI
const ns = checkQuantity('21,6 km/h', V).normalizedSI;
ok(Math.abs(ns.value - 6) < 1e-12 && ns.unit === 'm·s⁻¹', 'normalizedSI in SI');
ok(checkQuantity('6', V).normalizedSI.assumed === true, 'missing unit: SI value assumes the expected unit');

// ---- significant figures: flagged, never penalised
ok(significantFigures('0.050') === 2 && significantFigures('6.0') === 2 && significantFigures('13500') === 3 && significantFigures('40.77') === 4 && significantFigures('0') === 1, 'sig figs');
const precise = checkQuantity('6,000124 m/s', V);
ok(precise.ok && precise.status === 'correct' && /7 chiffres significatifs/.test(precise.sigNote), 'too many sig figs: noted, still correct');
ok(!checkQuantity('6,0 m/s', V).sigNote && !checkQuantity('13500 m', { value: 13500, unit: 'm' }).sigNote, 'sound answers are not flagged');
ok(/moins précis/.test(sigFiguresNote(1, 3)) && sigFiguresNote(3, 3) === null && /trop précis/.test(sigFiguresNote(6, 3)), 'sig note relative to expected.sig');
ok(checkQuantity('6 m/s', { ...V, sig: 3 }).sigNote && checkQuantity('6 m/s', { ...V, sig: 3 }).ok, 'low precision vs data: noted, still correct');

// ---- parser details
const p = parseAnswer('2,5×10³ kJ');
ok(p.value === 2500 && p.unit.text === 'kJ' && p.sig === 2, 'parseAnswer mantissa/exponent/unit');
ok(parseAnswer('abc') === null && parseAnswer('6').unit === null, 'parseAnswer null / no unit');
ok(conversionSlip(0, 6) === null && conversionSlip(6, 0) === null && conversionSlip(7, 6) === null, 'no slip on zero or unrelated values');
assert.throws(() => checkQuantity('6 m/s', { value: 6, unit: 'furlong' })); n++;
console.log(`${n} quantity assertions passed`);
