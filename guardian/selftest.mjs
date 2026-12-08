// Guardian self-test: proves the probes detect each failure mode, against a local server.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { probe, validateConfig, markdown } from './probe.mjs';
import { analyse, runsPerMonth } from './cost-guard.mjs';
import { largestBundle } from './bundle-budget.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const server = http.createServer((q, r) => {
  if (q.url === '/ok') { r.end('<div id="root"></div>'); return; }
  if (q.url === '/api') { r.setHeader('content-type', 'application/json'); r.end('{"status":"ok","version":"1"}'); return; }
  if (q.url === '/slow') { setTimeout(() => r.end('<div id="root"></div>'), 300); return; }
  if (q.url === '/hang') return; // never answers
  if (q.url === '/500') { r.statusCode = 500; r.end('boom'); return; }
  r.end('Service Suspended');
});
await new Promise(res => server.listen(0, res));
const base = 'http://127.0.0.1:' + server.address().port;
const t = (path, extra = {}) => ({ name: path, url: base + path, expectStatus: 200, expectText: '<div id="root"', warnMs: 100, maxMs: 2000, ...extra });

const good = await probe(t('/ok')); ok(good.ok && !good.slow && good.status === 200, 'healthy target');
const slow = await probe(t('/slow')); ok(slow.ok && slow.slow, 'slow target flagged, not failed');
const err = await probe(t('/500'), { retries: 0 }); ok(!err.ok && /HTTP 500/.test(err.problems[0]), 'HTTP error detected');
const susp = await probe(t('/suspended'), { retries: 0 }); ok(!susp.ok && /contenu attendu absent/.test(susp.problems[0]), 'error page served with 200 detected');
const hang = await probe(t('/hang', { maxMs: 200 }), { retries: 0 }); ok(!hang.ok && /délai dépassé/.test(hang.problems[0]), 'timeout detected');
const down = await probe({ name: 'down', url: 'http://127.0.0.1:1/', maxMs: 1000 }, { retries: 0 }); ok(!down.ok && /réseau/.test(down.problems[0]), 'connection refused detected');
const api = await probe(t('/api', { expectText: undefined, expectJson: ['status', 'version'] })); ok(api.ok, 'API contract keys checked');
const apiBad = await probe(t('/api', { expectText: undefined, expectJson: ['uptime'] }), { retries: 0 }); ok(!apiBad.ok, 'missing API key detected');
let calls = 0; const flaky = await probe(t('/x'), { retries: 1, fetchImpl: async () => { calls++; if (calls === 1) throw new Error('reset'); return new Response('<div id="root">'); } });
ok(flaky.ok && flaky.attempt === 1, 'one retry absorbs a transient failure');
assert.throws(() => validateConfig({ targets: [{ name: 'x', url: 'ftp://a' }] })); n++;
assert.throws(() => validateConfig({ targets: [{ name: 'x', url: 'https://a', method: 'POST' }] })); n++;
ok(/🔴/.test(markdown({ at: 'now', results: [err], failures: 1, slow: 0 })), 'markdown report');
server.close();

// cost guard
ok(runsPerMonth('*/30 * * * *') === 2 * 24 * 30, 'cron estimate');
ok(analyse('a.yml', "permissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    timeout-minutes: 3\n").issues.length === 0, 'compliant workflow');
const badWf = analyse('b.yml', "on:\n  schedule:\n    - cron: '*/5 * * * *'\njobs:\n  a:\n    runs-on: macos-latest\n    steps:\n      - run: eas build --platform ios\n");
ok(badWf.issues.some(i => /fréquente/.test(i)) && badWf.issues.some(i => /runner/.test(i)) && badWf.issues.some(i => /déploiement/.test(i)) && badWf.issues.some(i => /timeout/.test(i)) && badWf.issues.some(i => /permissions/.test(i)), 'cost/safety violations detected');
ok(analyse('c.yml', "permissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    timeout-minutes: 30\n    steps:\n      - run: eas build --local -p android\n").issues.length === 0, 'local EAS build allowed (no cloud spend)');

// bundle budget
const d = mkdtempSync(join(tmpdir(), 'bud-')); mkdirSync(join(d, 'web', 'js'), { recursive: true }); writeFileSync(join(d, 'web', 'js', 'a.js'), 'x'.repeat(1234)); writeFileSync(join(d, 'web', 'b.js'), 'x'.repeat(10));
ok(largestBundle(join(d, 'web')) === 1234, 'largest bundle measured');
console.log(`${n} guardian self-test assertions passed`);
