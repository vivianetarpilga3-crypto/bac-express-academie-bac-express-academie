#!/usr/bin/env node
// Static cost and safety guard for GitHub Actions workflows (no API calls, no spend).
// Checks: every job has timeout-minutes; only GitHub-hosted ubuntu runners; schedules not
// more frequent than allowed; no deploy/publish commands; estimated monthly minutes within
// budget; actions of infinity-* workflows pinned by full commit SHA.
// usage: node guardian/cost-guard.mjs [.github/workflows] [--budget 1500] [--measured runs.json]
// --measured: JSON exported from `gh run list --json workflowName,startedAt,updatedAt,conclusion`
// (or the REST list of runs); prints a realistic estimate next to the pessimistic bound.
// The budget gate always uses the pessimistic bound.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
export const MIN_SCHEDULE_MINUTES = 30;
const FORBIDDEN = [/eas\s+(build|submit)(?![^\n]*--local)/, /render\.com\/deploy/i, /\bnetlify\s+deploy\b/, /\bvercel\b.*--prod/, /git\s+push\s+.*(main|fix\/)/];

/** Rough runs/month for a 5-field cron (minute, hour fields only; enough for budgeting). */
export function runsPerMonth(cron) {
  const [min, hour, dom, , dow] = cron.trim().split(/\s+/);
  // Supports *, */n, lists, ranges a-b and stepped ranges a-b/n.
  const count = (f, span) => f.split(',').reduce((s, part) => {
    const [r, step = '1'] = part.split('/');
    const [a, b] = r === '*' ? [0, span - 1] : r.includes('-') ? r.split('-').map(Number) : [Number(r), part.includes('/') ? span - 1 : Number(r)];
    return s + Math.floor((b - a) / Number(step)) + 1;
  }, 0);
  const perDay = count(min, 60) * count(hour, 24);
  const days = dow !== '*' ? 4.3 * count(dow, 7) : dom !== '*' ? count(dom, 31) : 30;
  return perDay * days;
}
export function minScheduleGap(cron) { const n = runsPerMonth(cron); return n ? (30 * 24 * 60) / n : Infinity; }

export function analyse(name, text) {
  const issues = [], schedules = [...text.matchAll(/cron:\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  const jobs = (text.match(/runs-on:/g) || []).length;
  const timeouts = [...text.matchAll(/timeout-minutes:\s*(\d+)/g)].map(m => Number(m[1]));
  if (jobs && timeouts.length < jobs) issues.push('job sans timeout-minutes');
  for (const m of text.matchAll(/runs-on:\s*(\S+)/g)) if (!/^ubuntu-(latest|2[24]\.04)$/.test(m[1])) issues.push('runner non standard : ' + m[1]);
  for (const c of schedules) if (minScheduleGap(c) < MIN_SCHEDULE_MINUTES) issues.push(`planification trop fréquente : ${c}`);
  for (const re of FORBIDDEN) if (re.test(text)) issues.push('commande de déploiement/publication interdite : ' + re);
  if (!/permissions:/.test(text)) issues.push('permissions non restreintes');
  if (/^infinity-/.test(name)) for (const m of text.matchAll(/uses:\s*([^\s#]+)/g)) if (!/^\.\/|@[0-9a-f]{40}$/.test(m[1])) issues.push('action non épinglée par SHA : ' + m[1]);
  // Per-run minutes: explicit annotation "# cost-estimate-minutes-per-run: N" (billed
  // minutes, rounded up) or, by default, the sum of job timeouts (pessimistic bound).
  const annotated = /#\s*cost-estimate-minutes-per-run:\s*(\d+)/.exec(text);
  const perRun = annotated ? Number(annotated[1]) : timeouts.reduce((a, b) => a + b, 0) || 1;
  // Optional "# cost-estimate-extra-minutes-per-month: N" for a conditional job (e.g. a
  // daily smoke journey inside an hourly workflow).
  const extra = Number((/#\s*cost-estimate-extra-minutes-per-month:\s*(\d+)/.exec(text) || [])[1] || 0);
  const scheduledMinutes = schedules.reduce((s, c) => s + runsPerMonth(c) * perRun, 0) + (schedules.length ? extra : 0);
  const title = (/^name:\s*(.+)$/m.exec(text) || [])[1]?.trim().replace(/^['"]|['"]$/g, '');
  return { name, title, issues, schedules, scheduledMinutes, perRun, extra };
}

/** Billed minutes per run from a measured export: each run rounded up to the minute
 *  (GitHub rounds each job up; single-job workflows here). Cancelled runs are kept:
 *  they are billed too. Returns Map(workflowName -> { runs, median, p90, max }). */
export function measuredMinutes(data) {
  const runs = Array.isArray(data) ? data : data.workflow_runs || [];
  const by = new Map();
  for (const r of runs) {
    const name = r.workflowName || r.name, start = Date.parse(r.startedAt || r.run_started_at), end = Date.parse(r.updatedAt || r.updated_at);
    if (!name || !(end >= start)) continue;
    (by.get(name) || by.set(name, []).get(name)).push(Math.max(1, Math.ceil((end - start) / 60000)));
  }
  const out = new Map();
  for (const [k, v] of by) {
    v.sort((a, b) => a - b);
    const q = p => v[Math.min(v.length - 1, Math.ceil(p * v.length) - 1)];
    out.set(k, { runs: v.length, median: q(0.5), p90: q(0.9), max: v[v.length - 1] });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.github/workflows';
  const bi = process.argv.indexOf('--budget'), budget = bi > 0 ? Number(process.argv[bi + 1]) : 1500;
  const mi = process.argv.indexOf('--measured'), measured = mi > 0 ? measuredMinutes(JSON.parse(readFileSync(process.argv[mi + 1], 'utf8'))) : null;
  const results = readdirSync(dir).filter(f => /\.ya?ml$/.test(f)).map(f => analyse(f, readFileSync(join(dir, f), 'utf8')));
  let total = 0, bad = false;
  for (const r of results) { total += r.scheduledMinutes; if (r.issues.length) bad = true; console.log(`${r.issues.length ? '✗' : '✓'} ${r.name}${r.schedules.length ? ' · ~' + Math.round(r.scheduledMinutes) + ' min/mois planifiées (borne haute)' : ''}${r.issues.length ? '\n   - ' + r.issues.join('\n   - ') : ''}`); }
  console.log(`Estimation planifiée totale : ~${Math.round(total)} min/mois (budget ${budget}).`);
  if (measured) {
    let real = 0;
    for (const r of results) {
      const m = r.title && measured.get(r.title);
      if (m) console.log(`  mesuré ${r.name} : ${m.runs} exécution(s), médiane ${m.median} min, p90 ${m.p90} min, max ${m.max} min (borne ${r.perRun} min)`);
      if (r.schedules.length) real += r.schedules.reduce((s, c) => s + runsPerMonth(c), 0) * (m ? m.p90 : r.perRun) + r.extra;
    }
    console.log(`Estimation planifiée réaliste (p90 mesuré, sinon borne) : ~${Math.round(real)} min/mois.`);
  }
  if (total > budget) { console.log('✗ budget de minutes dépassé'); bad = true; }
  process.exit(bad ? 1 : 0);
}
