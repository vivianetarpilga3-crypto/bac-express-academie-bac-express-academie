#!/usr/bin/env node
// Guardian availability/API probe. Deterministic, dependency-free (Node ≥ 20).
// usage: node guardian/probe.mjs [targets.json] [--out report.json]
// Exit code: 0 all OK (warnings allowed), 1 at least one failure, 2 bad configuration.
import { readFile, writeFile } from 'node:fs/promises';

/** Probe one target; never throws. */
export async function probe(t, { fetchImpl = fetch, retries = 1 } = {}) {
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const started = performance.now();
    try {
      const res = await fetchImpl(t.url, { redirect: 'follow', signal: AbortSignal.timeout(t.maxMs ?? 30000), headers: { 'user-agent': 'bac-express-guardian/1.0' } });
      const body = await res.text();
      const ms = Math.round(performance.now() - started);
      const problems = [];
      if (res.status !== (t.expectStatus ?? 200)) problems.push(`HTTP ${res.status} (attendu ${t.expectStatus ?? 200})`);
      if (t.expectText && !body.includes(t.expectText)) problems.push('contenu attendu absent');
      if (t.expectJson) { try { const j = JSON.parse(body); for (const k of t.expectJson) if (!(k in j)) problems.push('clé JSON absente : ' + k); } catch { problems.push('JSON invalide'); } }
      last = { name: t.name, url: t.url, status: res.status, ms, ok: problems.length === 0, slow: ms > (t.warnMs ?? Infinity), problems, attempt };
      if (last.ok) return last;
    } catch (e) {
      last = { name: t.name, url: t.url, status: null, ms: Math.round(performance.now() - started), ok: false, slow: false, problems: [e.name === 'TimeoutError' ? `délai dépassé (${t.maxMs} ms)` : 'réseau : ' + (e.cause?.code || e.message)], attempt };
    }
  }
  return last;
}

export function validateConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.targets) || !cfg.targets.length) throw new Error('targets[] manquant');
  for (const t of cfg.targets) {
    if (!t.name || !/^https?:\/\//.test(t.url || '')) throw new Error('cible invalide : ' + JSON.stringify(t));
    if (t.method && t.method !== 'GET') throw new Error('Guardian ne fait que des GET : ' + t.name);
  }
  return cfg;
}

export function markdown(report) {
  const rows = report.results.map(r => `| ${r.ok ? (r.slow ? '🟡' : '🟢') : '🔴'} | ${r.name} | ${r.status ?? '—'} | ${r.ms} ms | ${r.problems.join('; ') || (r.slow ? 'lent' : 'OK')} |`);
  return [`### Guardian — ${report.at}`, '', '| | Cible | HTTP | Temps | Détail |', '|---|---|---|---|---|', ...rows, '', `Échecs : ${report.failures} · lents : ${report.slow}`].join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find(a => !a.startsWith('--')) || new URL('./targets.json', import.meta.url);
  const outIdx = args.indexOf('--out');
  let cfg;
  try { cfg = validateConfig(JSON.parse(await readFile(file, 'utf8'))); } catch (e) { console.error('Configuration invalide :', e.message); process.exit(2); }
  const results = await Promise.all(cfg.targets.map(t => probe(t)));
  const report = { at: new Date().toISOString(), results, failures: results.filter(r => !r.ok).length, slow: results.filter(r => r.ok && r.slow).length };
  const md = markdown(report);
  console.log(md);
  if (outIdx >= 0) await writeFile(args[outIdx + 1], JSON.stringify(report, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, md + '\n', { flag: 'a' });
  process.exit(report.failures ? 1 : 0);
}
if (import.meta.url === `file://${process.argv[1]}`) main();
