#!/usr/bin/env node
// Fails when exported bundles exceed their budget (performance regression guard).
// Reference f12b565 (2026-12-08): web 505 kB, android 2.02 MB, ios 2.01 MB.
// usage: node guardian/bundle-budget.mjs <export-root containing web/ android/ ios/>
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
// Native budget raised 2.4 → 3.2 MB in Phase II (lab, studio, physics, memory, reasoning engines;
// Metro does not split native bundles). Decision recorded in infinity/JOURNAL.md, lot 2.
export const BUDGETS = { web: 600 * 1024, android: 3.2 * 1024 * 1024, ios: 3.2 * 1024 * 1024 };
// Phase II: the web build is split (React.lazy). The entry chunk (first render) keeps the
// 600 kB budget (measured as the sum of the scripts index.html loads); the sum of all web JS chunks is capped too, so splitting cannot hide growth.
export const WEB_TOTAL_BUDGET = 1150 * 1024;
export function totalJs(dir) {
  let sum = 0;
  const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else if (/\.js$/.test(f)) sum += s.size; } };
  walk(dir); return sum;
}
// First render = every script index.html loads before the app can paint (runtime, shared
// chunk, entry). Measuring only the largest file undercounted it (QA review, Phase II).
export function firstRenderJs(dir) {
  const html = join(dir, 'index.html'); if (!existsSync(html)) return null;
  const srcs = [...readFileSync(html, 'utf8').matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  let sum = 0;
  for (const src of srcs) {
    if (/^[a-z]+:|^\/\//i.test(src)) throw new Error('Script externe dans index.html : ' + src);
    const p = join(dir, src.replace(/^\//, '').split(/[?#]/)[0]);
    if (!existsSync(p)) throw new Error('Script introuvable : ' + src);
    sum += statSync(p).size;
  }
  return sum;
}
export function largestBundle(dir) {
  let best = 0;
  const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else if (/\.(js|hbc)$/.test(f)) best = Math.max(best, s.size); } };
  walk(dir); return best;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2]; if (!root) { console.error('usage: bundle-budget.mjs <dir>'); process.exit(2); }
  let fail = false;
  for (const [p, budget] of Object.entries(BUDGETS)) {
    const d = join(root, p); if (!existsSync(d)) { console.log(`${p}: absent (ignoré)`); continue; }
    const first = p === 'web' ? firstRenderJs(d) : null;
    const size = first ?? largestBundle(d), ok = size <= budget; fail ||= !ok;
    console.log(`${ok ? 'OK ' : 'DÉPASSÉ'} ${p}${first !== null ? ' (premier rendu : scripts de index.html)' : ''}: ${(size / 1024).toFixed(0)} kB / budget ${(budget / 1024).toFixed(0)} kB`);
    if (p === 'web') { const t = totalJs(d), okT = t <= WEB_TOTAL_BUDGET; fail ||= !okT; console.log(`${okT ? 'OK ' : 'DÉPASSÉ'} web (total des morceaux JS) : ${(t / 1024).toFixed(0)} kB / budget ${(WEB_TOTAL_BUDGET / 1024).toFixed(0)} kB`); }
  }
  process.exit(fail ? 1 : 0);
}
