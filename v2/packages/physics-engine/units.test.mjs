import assert from 'node:assert/strict';
import { parseUnit, convert, sameDimension, formatQuantity, formatNumber, formatUnit, siUnit, UnitError } from './units.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const near = (a, b, m, tol = 1e-12) => ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${m}: ${a} ≈ ${b}`);

// ---- valid units: [text, SI dimension rendering, factor to SI]
const VALID = [
  ['m·s⁻¹', 'm·s⁻¹', 1], ['m/s', 'm·s⁻¹', 1], ['m.s-1', 'm·s⁻¹', 1], ['m s^-1', 'm·s⁻¹', 1], ['m·s^(-1)', 'm·s⁻¹', 1],
  ['km/h', 'm·s⁻¹', 1 / 3.6], ['km·h⁻¹', 'm·s⁻¹', 1 / 3.6], ['km.h-1', 'm·s⁻¹', 1 / 3.6], ['km / h', 'm·s⁻¹', 1 / 3.6],
  ['m·s⁻²', 'm·s⁻²', 1], ['m/s²', 'm·s⁻²', 1], ['m.s-2', 'm·s⁻²', 1],
  ['N', 'N', 1], ['kN', 'N', 1e3], ['J', 'J', 1], ['kJ', 'J', 1e3], ['MJ', 'J', 1e6], ['kWh', 'J', 3.6e6], ['W', 'W', 1], ['mW', 'W', 1e-3],
  ['Pa', 'Pa', 1], ['hPa', 'Pa', 100], ['kPa', 'Pa', 1e3], ['bar', 'Pa', 1e5], ['V', 'V', 1], ['mV', 'V', 1e-3], ['Ω', 'Ω', 1], ['kΩ', 'Ω', 1e3], ['ohm', 'Ω', 1],
  ['A', 'A', 1], ['mA', 'A', 1e-3], ['C', 'C', 1], ['Hz', 's⁻¹', 1], ['kHz', 's⁻¹', 1e3], ['MHz', 's⁻¹', 1e6], ['GHz', 's⁻¹', 1e9],
  ['g', 'kg', 1e-3], ['kg', 'kg', 1], ['mg', 'kg', 1e-6], ['µg', 'kg', 1e-9], ['μg', 'kg', 1e-9], ['ug', 'kg', 1e-9],
  ['L', 'm³', 1e-3], ['l', 'm³', 1e-3], ['mL', 'm³', 1e-6], ['cL', 'm³', 1e-5], ['dL', 'm³', 1e-4],
  ['mol', 'mol', 1], ['mmol', 'mol', 1e-3], ['mol/L', 'mol·m⁻³', 1e3], ['mol·L⁻¹', 'mol·m⁻³', 1e3], ['mmol/L', 'mol·m⁻³', 1],
  ['g/mol', 'kg·mol⁻¹', 1e-3], ['g·mol⁻¹', 'kg·mol⁻¹', 1e-3],
  ['s', 's', 1], ['ms', 's', 1e-3], ['µs', 's', 1e-6], ['ns', 's', 1e-9], ['ps', 's', 1e-12], ['min', 's', 60], ['h', 's', 3600],
  ['m', 'm', 1], ['cm', 'm', 1e-2], ['mm', 'm', 1e-3], ['km', 'm', 1e3], ['dm', 'm', 0.1], ['dam', 'm', 10], ['hm', 'm', 100], ['nm', 'm', 1e-9],
  ['m²', 'm²', 1], ['cm²', 'm²', 1e-4], ['cm³', 'm³', 1e-6], ['m3', 'm³', 1], ['K', 'K', 1], ['cd', 'cd', 1],
  ['J/(kg·K)', 'm²·s⁻²·K⁻¹', 1], ['kg·m²·s⁻²', 'J', 1], ['N·m', 'J', 1], ['W·h', 'J', 3600], ['1/s', 's⁻¹', 1], ['A·s', 'C', 1], ['V/A', 'Ω', 1],
];
for (const [t, si, f] of VALID) {
  const u = parseUnit(t);
  ok(siUnit(u.dim) === si, `${t}: dimension ${siUnit(u.dim)} attendue ${si}`);
  near(u.factor, f, `${t}: facteur`);
  near(Number(u.exact.n) / Number(u.exact.d), f, `${t}: facteur exact`);
}
ok(parseUnit('km/h').exact.n === 5n && parseUnit('km/h').exact.d === 18n, 'km/h = 5/18 m·s⁻¹ exactly');
ok(formatUnit('m/s') === 'm·s⁻¹' && formatUnit('m.s-2') === 'm·s⁻²' && formatUnit('km/h') === 'km·h⁻¹' && formatUnit('mol/L') === 'mol·L⁻¹', 'pretty rendering');

// ---- refusals: explicit exception, never a guess
const REFUSED = [['xyz', 'unknown'], ['Km', 'unknown'], ['Nm', 'unknown'], ['kmh', 'unknown'], ['sec', 'unknown'], ['Kg', 'unknown'], ['mph', 'unknown'], ['hz', 'unknown'],
  ['M', 'ambiguous'], ['mn', 'ambiguous'], ['H', 'ambiguous'], ['cc', 'ambiguous'], ['m/s/s', 'ambiguous'], ['°', 'ambiguous'], ['°C', 'non-multiplicative'],
  ['', 'syntax'], ['   ', 'syntax'], ['m··s', 'syntax'], ['m^0', 'syntax'], ['m^9', 'syntax'], ['(m', 'syntax'], ['/s', 'syntax'], ['mmin', 'unknown'], ['kh', 'unknown'], ['m'.repeat(41), 'syntax']];
for (const [t, code] of REFUSED) {
  assert.throws(() => parseUnit(t), e => e instanceof UnitError && e.code === code && /[a-zé]/.test(e.message), `refus attendu (${code}) : ${JSON.stringify(t)}`); n++;
}
assert.throws(() => parseUnit(42), UnitError); n++;

// ---- conversions, round trips
near(convert(21.6, 'km/h', 'm/s'), 6, 'km/h -> m/s'); near(convert(6, 'm·s⁻¹', 'km·h⁻¹'), 21.6, 'm/s -> km/h');
ok(convert(18, 'km/h', 'm/s') === 5, '18 km/h = 5 m/s exactly');
near(convert(1, 'h', 'min'), 60, 'h -> min'); near(convert(2.5, 'kJ', 'J'), 2500, 'kJ -> J'); near(convert(1013, 'hPa', 'Pa'), 101300, 'hPa -> Pa');
near(convert(250, 'mL', 'L'), 0.25, 'mL -> L'); near(convert(0.1, 'mol/L', 'mmol/L'), 100, 'mol/L -> mmol/L'); near(convert(1, 'kWh', 'kJ'), 3600, 'kWh -> kJ');
near(convert(5, 'cm²', 'm²'), 5e-4, 'cm² -> m²'); near(convert(12, 'g/mol', 'kg/mol'), 0.012, 'g/mol -> kg/mol');
const pairs = [['km/h', 'm/s'], ['min', 'h'], ['mg', 'kg'], ['µs', 'ms'], ['hPa', 'bar'], ['mL', 'cm³'], ['kWh', 'MJ'], ['mol·L⁻¹', 'mmol/mL'], ['g/mol', 'kg·mol⁻¹'], ['GHz', 'kHz']];
for (const [a, b] of pairs) for (const v of [1, 3.7, -42.25, 1e-5, 6.02e5]) near(convert(convert(v, a, b), b, a), v, `aller-retour ${a} ↔ ${b} (${v})`, 1e-13);
assert.throws(() => convert(1, 'm', 's'), e => e.code === 'dimension'); n++;
assert.throws(() => convert(NaN, 'm', 'km'), TypeError); n++;
ok(sameDimension('km/h', 'm·s⁻¹') && sameDimension('J', 'N·m') && sameDimension('Hz', '1/s') && !sameDimension('m/s', 'm/s²') && !sameDimension('kg', 'g/mol'), 'sameDimension');

// ---- French formatting
ok(formatNumber(21.6) === '21,6' && formatNumber(-5) === '−5' && formatNumber(3.6 * 6) === '21,6', 'decimal comma, minus sign, float noise removed');
ok(formatNumber(12000) === '12 000' && formatNumber(2160) === '2160', 'thousands grouping from 5 digits');
ok(formatNumber(2.5, { sig: 3 }) === '2,50' && formatNumber(40.77471967, { decimals: 2 }) === '40,77', 'sig / decimals');
ok(formatNumber(6.02e23, { sig: 3 }) === '6,02×10²³' && formatNumber(1.6e-19, { sig: 2 }) === '1,6×10⁻¹⁹', 'scientific notation');
ok(formatQuantity(6, 'm/s') === '6 m·s⁻¹' && formatQuantity(-9.81, 'm.s-2') === '−9,81 m·s⁻²', 'formatQuantity');
assert.throws(() => formatNumber(Infinity), TypeError); n++;
console.log(`${n} unit assertions passed · ${VALID.length} units parsed · ${REFUSED.length} refusals`);
