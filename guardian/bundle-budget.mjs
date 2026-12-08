#!/usr/bin/env node
// Fails when exported bundles exceed their budget (performance regression guard).
// Reference f12b565 (2026-12-08): web 505 kB, android 2.02 MB, ios 2.01 MB.
// usage: node guardian/bundle-budget.mjs <export-root containing web/ android/ ios/>
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
export const BUDGETS = { web: 600 * 1024, android: 2.4 * 1024 * 1024, ios: 2.4 * 1024 * 1024 };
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
  }
  process.exit(fail ? 1 : 0);
}
