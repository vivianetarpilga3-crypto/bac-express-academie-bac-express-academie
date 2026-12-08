// BAC EXPRESS — Physics engine: free-text answers "value + unit".
// Reads French school notation ("6,0 m·s⁻¹", "21,6 km/h", "2,5×10³ J", "vₓ = 6 m/s"),
// converts to SI exactly and classifies the answer. Typical conversion slips
// (factor 3.6, 60, 3600, powers of ten) are named instead of being reported as a plain
// wrong value. Significant figures are only flagged, never penalised.
import { parseUnit, siUnit, formatNumber, UnitError } from './units.mjs';

const SUPMAP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };

/**
 * Significant figures of a written mantissa ("0,050" -> 2, "6,0" -> 2). Trailing zeros of
 * an integer ("13500") are ambiguous and not counted, so a sound answer is never flagged.
 */
export function significantFigures(mantissa) {
  const digits = mantissa.replace(/[^\d.]/g, '');
  const [int, frac] = digits.split('.');
  const all = frac === undefined ? int.replace(/^0+/, '').replace(/0+$/, '') : (int + frac).replace(/^0+/, '');
  return all.length || 1;
}

/**
 * Split an answer into number and unit. Returns
 * {value, mantissa, sig, unitText, unit|null, unitError|null} or null when no number is readable.
 */
export function parseAnswer(text) {
  if (typeof text !== 'string' || text.length > 80) return null;
  let s = text.trim().replace(/[−–]/g, '-').replace(/\.$/, '').trim();
  if (s.includes('=')) s = s.slice(s.lastIndexOf('=') + 1).trim();
  const re = /^([+-]?)\s*(\d{1,3}(?:[   ]\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?|[.,]\d+)(?:\s*(?:[eE]([+-]?\d+)|[×x*·]\s*10\s*(?:\^\s*\(?\s*([+-]?\d+)\s*\)?|([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))))?(?![\d.,])\s*(.*)$/;
  const m = re.exec(s);
  if (!m) return null;
  const [, sign, rawMant, e1, e2, e3, rest] = m;
  const mantissa = rawMant.replace(/[   ]/g, '').replace(',', '.');
  const exp = Number(e1 ?? e2 ?? (e3 ? [...e3].map(c => SUPMAP[c]).join('') : 0));
  const value = Number(`${sign === '-' ? '-' : ''}${mantissa}e${exp}`);
  if (!Number.isFinite(value)) return null;
  const unitText = rest.trim();
  let unit = null, unitError = null;
  if (unitText) { try { unit = parseUnit(unitText); } catch (e) { if (e instanceof UnitError) unitError = e; else throw e; } }
  return { value, mantissa, sig: significantFigures(mantissa), unitText, unit, unitError };
}

// Ratios answer/expected (in SI) that reveal a conversion slip, with the explanation.
const SLIPS = [
  [3.6, 'facteur 3,6 : confusion entre km·h⁻¹ et m·s⁻¹ (1 m·s⁻¹ = 3,6 km·h⁻¹)', 'kmh-ms'],
  [60, 'facteur 60 : minutes et secondes (ou heures et minutes) non converties', 'time-units'],
  [3600, 'facteur 3 600 : heures et secondes non converties (1 h = 3 600 s)', 'time-units'],
  [1000, 'facteur 10³ : préfixe mal converti (k, m, L/mL, g/kg…)', 'prefix'],
  [100, 'facteur 10² : préfixe mal converti (c, h…)', 'prefix'],
  [1e6, 'facteur 10⁶ : préfixe mal converti (M, µ, km²…)', 'prefix'],
];
const close = (a, b, relTol, absTol) => Math.abs(a - b) <= Math.max(relTol * Math.abs(b), absTol);

/** Find a conversion slip: answer ≈ expected × k or expected / k. */
export function conversionSlip(answerSI, expectedSI, relTol = 0.01) {
  if (!expectedSI || !answerSI) return null;
  for (const [k, text, id] of SLIPS) {
    if (close(answerSI, expectedSI * k, relTol, 0)) return { factor: k, direction: 'trop grande', text, id };
    if (close(answerSI, expectedSI / k, relTol, 0)) return { factor: 1 / k, direction: 'trop petite', text, id };
  }
  return null;
}

/**
 * Check a free answer against expected {value, unit[, sig]}.
 * Returns {ok, status, detail, normalizedSI, sigNote?, slip?}; status is one of
 * correct | correct-other-unit | missing-unit | wrong-dimension | conversion-error | wrong-value | unreadable.
 */
export function checkQuantity(answerText, expected, { relTol = 0.01, requireUnit = true, absTol = 1e-12 } = {}) {
  const exp = parseUnit(expected.unit); // a bad expected unit is a programming error: let it throw
  const expectedSI = expected.value * exp.factor;
  const unitSI = siUnit(exp.dim);
  const a = parseAnswer(answerText);
  if (!a) return { ok: false, status: 'unreadable', detail: 'Aucun nombre lisible : écris une valeur suivie de son unité.', normalizedSI: null };
  if (a.unitError) return { ok: false, status: 'unreadable', detail: a.unitError.message, normalizedSI: null };
  const sigNote = sigFiguresNote(a.sig, expected.sig);
  const extra = sigNote ? { sigNote } : {};
  if (!a.unit) {
    const asExpected = a.value * exp.factor;
    const norm = { value: asExpected, unit: unitSI, assumed: true };
    if (requireUnit) {
      const right = close(asExpected, expectedSI, relTol, absTol);
      return { ok: false, status: 'missing-unit', detail: `Unité absente${right ? ' (la valeur serait juste en ' + exp.text + ')' : ''} : une grandeur physique s’écrit valeur + unité.`, normalizedSI: norm, valueWouldBeRight: right, ...extra };
    }
    if (close(asExpected, expectedSI, relTol, absTol)) return { ok: true, status: 'correct', detail: 'Valeur correcte.', normalizedSI: norm, ...extra };
    const slip = conversionSlip(asExpected, expectedSI, relTol);
    if (slip) return { ok: false, status: 'conversion-error', detail: `Valeur ${slip.direction} d’un ${slip.text}.`, normalizedSI: norm, slip, ...extra };
    return { ok: false, status: 'wrong-value', detail: 'Valeur incorrecte.', normalizedSI: norm, ...extra };
  }
  const answerSI = a.value * a.unit.factor;
  const norm = { value: answerSI, unit: siUnit(a.unit.dim), dim: a.unit.dim };
  if (!a.unit.dim.every((e, i) => e === exp.dim[i])) {
    return { ok: false, status: 'wrong-dimension', detail: `L’unité ${a.unit.text} ne convient pas : la grandeur attendue s’exprime en ${exp.text} (dimension ${unitSI}).`, normalizedSI: norm, ...extra };
  }
  if (close(answerSI, expectedSI, relTol, absTol)) {
    const same = a.unit.text === exp.text;
    return { ok: true, status: same ? 'correct' : 'correct-other-unit', detail: same ? 'Valeur et unité correctes.' : `Correct, exprimé en ${a.unit.text} (soit ${formatNumber(expected.value)} ${exp.text}).`, normalizedSI: norm, ...extra };
  }
  const slip = conversionSlip(answerSI, expectedSI, relTol);
  if (slip) return { ok: false, status: 'conversion-error', detail: `Valeur ${slip.direction} d’un ${slip.text}.`, normalizedSI: norm, slip, ...extra };
  const signed = close(answerSI, -expectedSI, relTol, absTol);
  return { ok: false, status: 'wrong-value', detail: signed ? 'Valeur juste au signe près : vérifie l’orientation de l’axe.' : 'Valeur incorrecte.', normalizedSI: norm, signError: signed, ...extra };
}

/** Flag (never penalise) an aberrant number of significant figures. */
export function sigFiguresNote(sig, expectedSig) {
  const max = expectedSig ? expectedSig + 2 : 4;
  if (sig > max) return `${sig} chiffres significatifs : c’est trop précis par rapport aux données (${expectedSig ? expectedSig + ' suffisent' : '2 ou 3 suffisent en général'}).`;
  if (expectedSig && sig < expectedSig - 1) return `${sig} chiffre${sig > 1 ? 's' : ''} significatif${sig > 1 ? 's' : ''} : c’est moins précis que les données (${expectedSig} attendus).`;
  return null;
}
