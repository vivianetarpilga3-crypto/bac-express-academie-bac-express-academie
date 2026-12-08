#!/usr/bin/env node
// Offline dependency hygiene check for the mobile app (no network, no dependency).
// usage: node guardian/deps-check.mjs [app-dir=v2/apps/mobile]
// Checks: lockfile present (v2+); every package resolved from the official npm registry with
// an integrity hash; no git/http/file specifiers; a single copy of react-native (lockfile
// and, when installed, on disk); each Expo-managed dependency locked to a version accepted
// by expo/bundledNativeModules.json of the installed SDK.
// Exit code: 0 OK, 1 problem(s), 2 cannot check (missing files).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const REGISTRY = 'https://registry.npmjs.org/';

/** Minimal semver range check for the forms used by Expo: exact, ~x.y.z, ^x.y.z, >=x.y.z, *. */
export function satisfies(version, range) {
  const parse = v => { const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(v); return m && { n: [+m[1], +m[2], +m[3]], pre: m[4] }; };
  const cmp = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  range = range.trim();
  if (range === '*' || range === '') return true;
  const v = parse(version); if (!v) return false;
  const op = /^(~|\^|>=)?\s*(.+)$/.exec(range), r = parse(op[2]);
  if (!r) return null; // unsupported range form
  if (v.pre && !(r.pre && cmp(v.n, r.n) === 0)) return false; // prereleases only match their own tuple
  if (!op[1]) return cmp(v.n, r.n) === 0 && (v.pre || '') === (r.pre || '');
  if (cmp(v.n, r.n) < 0) return false;
  if (op[1] === '>=') return true;
  if (op[1] === '~') return v.n[0] === r.n[0] && v.n[1] === r.n[1];
  // caret: same left-most non-zero component
  if (r.n[0] > 0) return v.n[0] === r.n[0];
  if (r.n[1] > 0) return v.n[0] === 0 && v.n[1] === r.n[1];
  return v.n[0] === 0 && v.n[1] === 0 && v.n[2] === r.n[2];
}

/** Pure analysis of package.json + lockfile (+ optional bundledNativeModules and disk scan). */
export function checkDeps({ pkg, lock, bundled = null, nestedOnDisk = [] }) {
  const issues = [], notes = [];
  if (!lock) return { issues: ['package-lock.json absent : installation non reproductible'], notes };
  if (!(lock.lockfileVersion >= 2)) issues.push(`lockfileVersion ${lock.lockfileVersion} (< 2)`);
  const specs = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies };
  for (const [n, s] of Object.entries(specs)) if (/^(git\+|git:|github:|https?:|file:|link:)|^[^@/]+\/[^@/]+$/.test(s)) issues.push(`spécification hors registre pour ${n} : ${s}`);
  const packages = lock.packages || {};
  let count = 0;
  for (const [k, v] of Object.entries(packages)) {
    if (!k || v.link) continue;
    count++;
    if (!v.resolved) { if (!v.bundled && !v.inBundle) issues.push(`${k} : pas d'URL « resolved »`); continue; }
    if (!v.resolved.startsWith(REGISTRY)) issues.push(`${k} : registre non officiel (${v.resolved.split('/').slice(0, 3).join('/')})`);
    if (!v.integrity) issues.push(`${k} : empreinte « integrity » absente`);
  }
  const rn = Object.keys(packages).filter(k => /(^|\/)node_modules\/react-native$/.test(k));
  if (rn.length !== 1) issues.push(`react-native présent ${rn.length} fois dans le lockfile : ${rn.join(', ') || '—'}`);
  for (const p of nestedOnDisk) issues.push(`copie imbriquée de react-native sur disque : ${p}`);
  if (bundled) {
    for (const n of Object.keys(specs)) {
      if (!(n in bundled)) continue;
      const locked = packages['node_modules/' + n]?.version;
      if (!locked) { issues.push(`${n} : absent du lockfile`); continue; }
      const ok = satisfies(locked, bundled[n]);
      if (ok === false) issues.push(`${n} ${locked} incompatible avec le SDK Expo (attendu ${bundled[n]})`);
      else if (ok === null) notes.push(`${n} : plage « ${bundled[n]} » non vérifiable hors ligne`);
    }
  } else notes.push('expo/bundledNativeModules.json introuvable (npm ci non lancé) : cohérence Expo non vérifiée');
  notes.push(`${count} paquets verrouillés`);
  return { issues, notes };
}

/** Nested react-native copies on disk (e.g. node_modules/x/node_modules/react-native). */
export function findNestedReactNative(nm, depth = 0, out = []) {
  if (depth > 6 || !existsSync(nm)) return out;
  for (const e of readdirSync(nm, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === '.bin') continue;
    const dirs = e.name.startsWith('@') ? readdirSync(join(nm, e.name), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => join(nm, e.name, d.name)) : [join(nm, e.name)];
    for (const d of dirs) {
      const inner = join(d, 'node_modules');
      if (existsSync(join(inner, 'react-native', 'package.json'))) out.push(join(inner, 'react-native'));
      findNestedReactNative(inner, depth + 1, out);
    }
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = process.argv[2] || 'v2/apps/mobile';
  const read = f => existsSync(join(app, f)) ? JSON.parse(readFileSync(join(app, f), 'utf8')) : null;
  const pkg = read('package.json');
  if (!pkg) { console.error(`✗ ${app}/package.json introuvable`); process.exit(2); }
  const { issues, notes } = checkDeps({
    pkg, lock: read('package-lock.json'), bundled: read('node_modules/expo/bundledNativeModules.json'),
    nestedOnDisk: findNestedReactNative(join(app, 'node_modules')),
  });
  for (const n of notes) console.log('· ' + n);
  for (const i of issues) console.log('✗ ' + i);
  console.log(`${issues.length ? '✗' : '✓'} deps-check : ${issues.length} problème(s).`);
  process.exit(issues.length ? 1 : 0);
}
