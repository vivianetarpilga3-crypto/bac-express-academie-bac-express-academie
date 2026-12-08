#!/usr/bin/env node
// Discovers and runs every *.test.mjs suite (engine packages, services, app sources).
// Each suite is a standalone Node script; any non-zero exit fails the run.
// usage: node scripts/run-tests.mjs [filter-substring]
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const app = resolve(import.meta.dirname, '..');
const roots = ['../../packages', '../../services', 'src'].map(r => resolve(app, r));
const found = [];
const walk = d => { for (const f of readdirSync(d)) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.test.mjs')) found.push(p); } };
roots.forEach(walk);
const filter = process.argv[2];
const suites = found.sort().filter(p => !filter || p.includes(filter));
if (!suites.length) { console.error('Aucune suite trouvée'); process.exit(2); }
const failures = [];
const started = Date.now();
for (const s of suites) {
  const r = spawnSync(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', s], { cwd: app, encoding: 'utf8' });
  const name = relative(resolve(app, '../..'), s);
  const last = (r.stdout || '').trim().split('\n').filter(Boolean).pop() || '';
  if (r.status === 0) console.log(`✓ ${name} — ${last}`);
  else { failures.push(name); console.log(`✗ ${name}\n${(r.stdout || '').slice(-1500)}${(r.stderr || '').slice(-3000)}`); }
}
console.log(`\n${suites.length - failures.length}/${suites.length} suites vertes en ${((Date.now() - started) / 1000).toFixed(1)} s`);
process.exit(failures.length ? 1 : 0);
