#!/usr/bin/env node
// Fails when exported bundles exceed their budget (performance regression guard).
// Reference f12b565 (2026-12-08): web 505 kB, android 2.02 MB, ios 2.01 MB.
// usage: node guardian/bundle-budget.mjs <export-root containing web/ android/ ios/>
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
// Native budget raised 2.4 → 3.2 MB in Phase II (lab, studio, physics, memory, reasoning engines;
// Metro does not split native bundles). Decision recorded in infinity/JOURNAL.md, lot 2.
export const BUDGETS = { web: 600 * 1024, android: 3.2 * 1024 * 1024, ios: 3.2 * 1024 * 1024 };
// Phase II: the web build is split (React.lazy). The entry chunk (first render) keeps the
// 600 kB budget; the sum of all web JS chunks is capped too, so splitting cannot hide growth.
export const WEB_TOTAL_BUDGET = 1150 * 1024;
export function totalJs(dir) {
  let sum = 0;
  const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else if (/\.js$/.test(f)) sum += s.size; } };
  walk(dir); return sum;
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
    const size = largestBundle(d), ok = size <= budget; fail ||= !ok;
    console.log(`${ok ? 'OK ' : 'DÉPASSÉ'} ${p}: ${(size / 1024).toFixed(0)} kB / budget ${(budget / 1024).toFixed(0)} kB`);
    if (p === 'web') { const t = totalJs(d), okT = t <= WEB_TOTAL_BUDGET; fail ||= !okT; console.log(`${okT ? 'OK ' : 'DÉPASSÉ'} web (total des morceaux JS) : ${(t / 1024).toFixed(0)} kB / budget ${(WEB_TOTAL_BUDGET / 1024).toFixed(0)} kB`); }
  }
  process.exit(fail ? 1 : 0);
}
