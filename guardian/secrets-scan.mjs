#!/usr/bin/env node
// Deterministic secret scanner over git-tracked files (no network, no dependency).
// usage: node guardian/secrets-scan.mjs [repo-root] [--allowlist guardian/secrets-allowlist.json]
// Exit code: 0 clean, 1 secret(s) found, 2 bad configuration.
// Findings are always redacted: a secret value is never printed, only its kind, file, line,
// first 4 characters and length.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

// Each rule targets a well-known credential format. Patterns are written so that this file
// itself contains no literal token.
export const RULES = [
  { id: 'private-key', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/ },
  { id: 'github-token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/ },
  { id: 'github-fine-grained-pat', re: /\bgithub_pat_[A-Za-z0-9_]{60,}\b/ },
  { id: 'anthropic-key', re: /\bsk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{40,}/ },
  { id: 'openai-key', re: /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{40,}|\bsk-[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20}\b/ },
  { id: 'render-api-key', re: /\brnd_[A-Za-z0-9]{24,}\b/ },
  { id: 'npm-token', re: /\bnpm_[A-Za-z0-9]{36}\b/ },
  { id: 'aws-access-key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'slack-token', re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/ },
  { id: 'stripe-live-key', re: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/ },
  // Named credentials assigned a literal value (Expo tokens have no fixed prefix).
  { id: 'assigned-credential', re: /\b(?:EXPO_TOKEN|EAS_TOKEN|RENDER_API_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY|GH_TOKEN|GITHUB_TOKEN|NPM_TOKEN|[A-Z0-9_]*(?:SECRET|PASSWORD|PRIVATE_KEY|API_KEY|ACCESS_TOKEN))\s*[:=]\s*["']?([A-Za-z0-9_\-+/=.]{16,})/, value: 1 },
];
// Values that are references or placeholders, not secrets.
// Whole-value placeholders only (a real secret starting with « test » is still reported).
const PLACEHOLDER = /^(?:\$\{?[A-Z_]+\}?|process\.env\.[A-Z_]+|secrets\.[A-Z_]+|<[^>]+>|(?:your|example|changeme|placeholder|dummy|fake|test)[-_a-z]*|x{3,})$/i;
const ENV_FILE = /^\.env(?:\..+)?$/;
const ENV_TEMPLATE = /\.(?:example|sample|template|dist)$/;
const MAX_BYTES = 2 * 1024 * 1024;

// Never echo any character of a candidate secret (CI logs are visible): length only.
export const redact = v => `[masqué] (${v.length} caractères)`;

/** Scan one text; returns [{ rule, line, preview }]. */
export function scanText(text) {
  const out = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const r of RULES) {
      const m = r.re.exec(line);
      if (!m) continue;
      const value = r.value ? m[r.value] : m[0];
      if (r.value && PLACEHOLDER.test(value)) continue;
      out.push({ rule: r.id, line: i + 1, preview: redact(value) });
    }
  });
  return out;
}

export function loadAllowlist(file) {
  if (!file || !existsSync(file)) return [];
  const list = JSON.parse(readFileSync(file, 'utf8')).exceptions || [];
  for (const e of list) if (!e.path || !e.reason || e.reason.trim().length < 10) throw new Error('exception sans chemin ou justification : ' + JSON.stringify(e));
  return list;
}
const allowed = (allow, path, rule) => allow.some(e => e.path === path && (!e.rule || e.rule === rule));

/** Scan a list of repo-relative paths under root. */
export function scanFiles(root, paths, allow = []) {
  const findings = [];
  for (const p of paths) {
    const name = basename(p);
    if (ENV_FILE.test(name) && !ENV_TEMPLATE.test(name) && !allowed(allow, p, 'env-file')) findings.push({ file: p, rule: 'env-file', line: 0, preview: 'fichier .env versionné' });
    const abs = join(root, p);
    let st; try { st = statSync(abs); } catch { continue; } // deleted in the working tree
    if (!st.isFile() || st.size > MAX_BYTES) continue;
    const buf = readFileSync(abs);
    if (buf.subarray(0, 8000).includes(0)) continue; // binary
    for (const f of scanText(buf.toString('utf8'))) if (!allowed(allow, p, f.rule)) findings.push({ file: p, ...f });
  }
  return findings;
}

export function trackedFiles(root) {
  return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const root = args[0] && !args[0].startsWith('--') ? args[0] : execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const ai = args.indexOf('--allowlist');
  let allow;
  try { allow = loadAllowlist(ai >= 0 ? args[ai + 1] : join(root, 'guardian/secrets-allowlist.json')); } catch (e) { console.error('✗ ' + e.message); process.exit(2); }
  const files = trackedFiles(root);
  const findings = scanFiles(root, files, allow);
  for (const f of findings) console.log(`✗ ${f.file}${f.line ? ':' + f.line : ''} · ${f.rule} · ${f.preview}`);
  console.log(`${findings.length ? '✗' : '✓'} secrets-scan : ${files.length} fichiers suivis, ${findings.length} alerte(s), ${allow.length} exception(s) justifiée(s).`);
  if (findings.length) console.log('Procédure : guardian/RUNBOOK.md § « Secret détecté » (révoquer AVANT de nettoyer).');
  process.exit(findings.length ? 1 : 0);
}
