#!/usr/bin/env node
// Static cost and safety guard for GitHub Actions workflows (no API calls, no spend).
// Checks: every job has timeout-minutes; only GitHub-hosted ubuntu runners; schedules not
// more frequent than allowed; no deploy/publish commands; estimated monthly minutes within
// budget. usage: node guardian/cost-guard.mjs [.github/workflows] [--budget 1500]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
export const MIN_SCHEDULE_MINUTES = 30;
const FORBIDDEN = [/eas\s+(build|submit)(?![^\n]*--local)/, /render\.com\/deploy/i, /\bnetlify\s+deploy\b/, /\bvercel\b.*--prod/, /git\s+push\s+.*(main|fix\/)/];

/** Rough runs/month for a 5-field cron (minute, hour fields only; enough for budgeting). */
export function runsPerMonth(cron) {
  const [min, hour, dom, , dow] = cron.trim().split(/\s+/);
  const count = (f, span) => f === '*' ? span : f.startsWith('*/') ? Math.ceil(span / Number(f.slice(2))) : f.split(',').length;
  const perDay = count(min, 60) * count(hour, 24);
  const days = dow !== '*' ? 4.3 * dow.split(',').length : dom !== '*' ? dom.split(',').length : 30;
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
  // Per-run minutes: explicit annotation "# cost-estimate-minutes-per-run: N" (billed
  // minutes, rounded up) or, by default, the sum of job timeouts (pessimistic bound).
  const annotated = /#\s*cost-estimate-minutes-per-run:\s*(\d+)/.exec(text);
  const perRun = annotated ? Number(annotated[1]) : timeouts.reduce((a, b) => a + b, 0) || 1;
  const scheduledMinutes = schedules.reduce((s, c) => s + runsPerMonth(c) * perRun, 0);
  return { name, issues, schedules, scheduledMinutes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.github/workflows';
  const bi = process.argv.indexOf('--budget'), budget = bi > 0 ? Number(process.argv[bi + 1]) : 1500;
  const results = readdirSync(dir).filter(f => /\.ya?ml$/.test(f)).map(f => analyse(f, readFileSync(join(dir, f), 'utf8')));
  let total = 0, bad = false;
  for (const r of results) { total += r.scheduledMinutes; if (r.issues.length) bad = true; console.log(`${r.issues.length ? '✗' : '✓'} ${r.name}${r.schedules.length ? ' · ~' + Math.round(r.scheduledMinutes) + ' min/mois planifiées (borne haute)' : ''}${r.issues.length ? '\n   - ' + r.issues.join('\n   - ') : ''}`); }
  console.log(`Estimation planifiée totale : ~${Math.round(total)} min/mois (budget ${budget}).`);
  if (total > budget) { console.log('✗ budget de minutes dépassé'); bad = true; }
  process.exit(bad ? 1 : 0);
}
