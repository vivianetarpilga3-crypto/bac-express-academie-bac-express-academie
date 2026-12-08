// BAC EXPRESS — Physics engine: exact dimensional analysis.
// A dimension is a vector of integer exponents over the SI base units
// (m, kg, s, A, K, mol, cd). Conversion factors to SI are exact rationals
// (BigInt fractions from math-engine), so 21.6 km/h -> 6 m/s is computed as 21.6 × 5/18.
// Unknown or ambiguous units throw a UnitError: the engine never guesses.
import { rat, R } from '../math-engine/poly.mjs';

export const BASE = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];
const D = (m = 0, kg = 0, s = 0, A = 0, K = 0, mol = 0, cd = 0) => [m, kg, s, A, K, mol, cd];
export const DIMENSIONLESS = D();

export class UnitError extends Error {
  constructor(code, message) { super(message); this.name = 'UnitError'; this.code = code; }
}

// symbol -> {dim, factor (exact rational to SI), prefix: whether SI prefixes are allowed}
const SYMBOLS = {
  m: { dim: D(1), factor: rat(1), prefix: true },
  g: { dim: D(0, 1), factor: rat(1, 1000), prefix: true },
  s: { dim: D(0, 0, 1), factor: rat(1), prefix: true },
  A: { dim: D(0, 0, 0, 1), factor: rat(1), prefix: true },
  K: { dim: D(0, 0, 0, 0, 1), factor: rat(1), prefix: true },
  mol: { dim: D(0, 0, 0, 0, 0, 1), factor: rat(1), prefix: true },
  cd: { dim: D(0, 0, 0, 0, 0, 0, 1), factor: rat(1), prefix: true },
  N: { dim: D(1, 1, -2), factor: rat(1), prefix: true },
  J: { dim: D(2, 1, -2), factor: rat(1), prefix: true },
  Wh: { dim: D(2, 1, -2), factor: rat(3600), prefix: true },
  W: { dim: D(2, 1, -3), factor: rat(1), prefix: true },
  Pa: { dim: D(-1, 1, -2), factor: rat(1), prefix: true },
  bar: { dim: D(-1, 1, -2), factor: rat(100000), prefix: true },
  V: { dim: D(2, 1, -3, -1), factor: rat(1), prefix: true },
  Ω: { dim: D(2, 1, -3, -2), factor: rat(1), prefix: true },
  C: { dim: D(0, 0, 1, 1), factor: rat(1), prefix: true },
  Hz: { dim: D(0, 0, -1), factor: rat(1), prefix: true },
  L: { dim: D(3), factor: rat(1, 1000), prefix: true },
  min: { dim: D(0, 0, 1), factor: rat(60), prefix: false },
  h: { dim: D(0, 0, 1), factor: rat(3600), prefix: false },
};
// Accepted spellings of the same symbol.
const ALIASES = { l: 'L', ohm: 'Ω', Ohm: 'Ω', 'Ω': 'Ω' };
const PREFIXES = { G: 9, M: 6, k: 3, h: 2, da: 1, d: -1, c: -2, m: -3, µ: -6, μ: -6, u: -6, n: -9, p: -12 };
// Spellings that students use but that have several readings: refused with a precise message.
const REFUSED = {
  M: ['ambiguous', '« M » est ambigu (mol·L⁻¹ ou préfixe méga) : écris mol·L⁻¹.'],
  mn: ['ambiguous', '« mn » est ambigu : écris « min » pour la minute.'],
  H: ['ambiguous', '« H » est ambigu : écris « h » pour l’heure.'],
  cc: ['ambiguous', '« cc » est ambigu : écris mL ou cm³.'],
  '°C': ['non-multiplicative', 'Les degrés Celsius ne se convertissent pas par un simple facteur : utilise le kelvin (K).'],
  '°': ['ambiguous', '« ° » seul est ambigu (degré d’angle ou de température).'],
};

const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
const TO_SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
const sup = n => [...String(n)].map(c => TO_SUP[c]).join('');

function rpow(r, k) {
  let out = rat(1);
  for (let i = 0; i < Math.abs(k); i++) out = R.mul(out, r);
  return k < 0 ? R.div(rat(1), out) : out;
}

/** Resolve one symbol (possibly prefixed) such as "km", "µs", "hPa". */
function resolveSymbol(sym) {
  if (REFUSED[sym]) throw new UnitError(REFUSED[sym][0], REFUSED[sym][1]);
  const canon = s => ALIASES[s] || s;
  const readings = [];
  if (SYMBOLS[canon(sym)]) readings.push({ prefix: '', symbol: canon(sym) });
  for (const p of Object.keys(PREFIXES)) {
    if (sym.length > p.length && sym.startsWith(p)) {
      const rest = canon(sym.slice(p.length));
      if (SYMBOLS[rest]?.prefix) readings.push({ prefix: p, symbol: rest });
    }
  }
  if (readings.length > 1) throw new UnitError('ambiguous', `Unité ambiguë : « ${sym} » (${readings.map(r => r.prefix + '+' + r.symbol).join(' ou ')}).`);
  if (!readings.length) throw new UnitError('unknown', `Unité inconnue : « ${sym} ».`);
  return readings[0];
}

function parseProduct(text, sign, original) {
  if (text === '1') return [];
  if (!text) throw new UnitError('syntax', `Unité incomplète : « ${original} ».`);
  return text.split('·').map(tok => {
    const m = /^([A-Za-zµμΩΩ°]+)(?:\^?\(?([+-]?\d+)\)?)?$/.exec(tok);
    if (!m) throw new UnitError(/[A-Za-z]/.test(tok) ? 'unknown' : 'syntax', `Unité illisible : « ${tok} » dans « ${original} ».`);
    const exp = m[2] === undefined ? 1 : Number(m[2]);
    if (!exp || Math.abs(exp) > 6) throw new UnitError('syntax', `Exposant invalide dans « ${original} ».`);
    return { ...resolveSymbol(m[1]), exp: exp * sign };
  });
}

/**
 * Parse a unit written in French/Unicode school notation: "m·s⁻¹", "m/s", "m.s-1", "km/h",
 * "mol·L⁻¹", "g/mol", "kJ", "hPa", "µs"… Returns {dim, factor, exact, tokens, text}:
 * `factor` (number) and `exact` (rational) convert a value in this unit to SI.
 */
export function parseUnit(text) {
  if (text && typeof text === 'object' && Array.isArray(text.dim)) return text;
  if (typeof text !== 'string') throw new UnitError('syntax', 'Unité attendue (texte).');
  const original = text;
  if (text.length > 40) throw new UnitError('syntax', 'Unité trop longue.');
  let s = text.trim()
    .replace(/[−–]/g, '-')
    .replace(/[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => SUP[c]).join(''))
    .replace(/\s*([·.*/^×])\s*/g, '$1')
    .replace(/\^\(([+-]?\d+)\)/g, '^$1')
    .replace(/[.*×]/g, '·')
    .replace(/\s+/g, '·');
  if (!s) throw new UnitError('syntax', 'Unité absente.');
  if (REFUSED[s]) throw new UnitError(REFUSED[s][0], REFUSED[s][1]);
  const parts = s.split('/');
  if (parts.length > 2) throw new UnitError('ambiguous', `Double division ambiguë dans « ${original} » : écris par exemple m·s⁻².`);
  let [num, den] = parts;
  if (den !== undefined && /^\(.*\)$/.test(den)) den = den.slice(1, -1);
  if (/[()]/.test(num) || (den && /[()]/.test(den))) throw new UnitError('syntax', `Parenthèses non reconnues dans « ${original} ».`);
  const tokens = [...parseProduct(num, 1, original), ...(den === undefined ? [] : parseProduct(den, -1, original))];
  const dim = D();
  let exact = rat(1);
  for (const t of tokens) {
    const u = SYMBOLS[t.symbol];
    u.dim.forEach((e, i) => { dim[i] += e * t.exp; });
    const base = R.mul(u.factor, rpow(rat(10), PREFIXES[t.prefix] || 0));
    exact = R.mul(exact, rpow(base, t.exp));
  }
  return { dim, exact, factor: Number(exact.n) / Number(exact.d), tokens, text: formatTokens(tokens) };
}

function formatTokens(tokens) {
  if (!tokens.length) return '1';
  return tokens.map(t => t.prefix + t.symbol + (t.exp === 1 ? '' : sup(t.exp))).join('·');
}

/** Pretty French rendering of a unit: "km/h" -> "km·h⁻¹". */
export const formatUnit = unit => parseUnit(unit).text;

const NAMED = [['N', D(1, 1, -2)], ['J', D(2, 1, -2)], ['W', D(2, 1, -3)], ['Pa', D(-1, 1, -2)], ['V', D(2, 1, -3, -1)], ['Ω', D(2, 1, -3, -2)], ['C', D(0, 0, 1, 1)]];
/** SI rendering of a dimension, using a named derived unit when one exists. */
export function siUnit(dim) {
  const named = NAMED.find(([, d]) => d.every((e, i) => e === dim[i]));
  if (named) return named[0];
  const order = [1, 0, 2, 3, 4, 5, 6]; // kg, m, s…; positive exponents first ("mol·m⁻³")
  const parts = [...order.filter(i => dim[i] > 0), ...order.filter(i => dim[i] < 0)].map(i => BASE[i] + (dim[i] === 1 ? '' : sup(dim[i])));
  return parts.length ? parts.join('·') : '1';
}

export function sameDimension(a, b) {
  const da = parseUnit(a).dim, db = parseUnit(b).dim;
  return da.every((e, i) => e === db[i]);
}

/** Convert `value` from unit `from` to unit `to` (exact ratio of the two factors). */
export function convert(value, from, to) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('Valeur numérique attendue');
  const f = parseUnit(from), t = parseUnit(to);
  if (!f.dim.every((e, i) => e === t.dim[i])) throw new UnitError('dimension', `Conversion impossible : ${f.text} et ${t.text} n’ont pas la même dimension.`);
  const ratio = R.div(f.exact, t.exact);
  return (value * Number(ratio.n)) / Number(ratio.d);
}

/**
 * French number formatting: decimal comma, "−" sign, narrow spaces between thousands
 * (from 5 integer digits), "×10ⁿ" notation for very large/small values.
 * opts.sig: significant figures; opts.decimals: fixed decimals. Default strips float noise.
 */
export function formatNumber(x, { sig, decimals } = {}) {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new TypeError('Nombre fini attendu');
  if (x === 0) return '0';
  const abs = Math.abs(x);
  if (decimals === undefined && (abs >= 1e7 || abs < 1e-3)) {
    const e = Math.floor(Math.log10(abs));
    let mant = x / 10 ** e;
    mant = Number(mant.toPrecision(sig ?? 12));
    return formatNumber(mant) + '×10' + sup(e);
  }
  let s = decimals !== undefined ? x.toFixed(decimals) : String(Number(x.toPrecision(sig ?? 12)));
  if (sig !== undefined && decimals === undefined) {
    // keep significant trailing zeros ("2,50")
    s = x.toPrecision(sig);
    if (/e/.test(s)) s = String(Number(s));
  }
  let [int, frac] = s.replace('-', '').split('.');
  if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (x < 0 ? '−' : '') + int + (frac ? ',' + frac : '');
}

/** "21.6", "km/h" -> "21,6 km·h⁻¹". */
export function formatQuantity(value, unit, opts = {}) {
  return `${formatNumber(value, opts)} ${formatUnit(unit)}`;
}
