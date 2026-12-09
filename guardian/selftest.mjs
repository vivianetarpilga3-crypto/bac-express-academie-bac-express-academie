// Guardian self-test: proves the probes detect each failure mode, against a local server.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { probe, validateConfig, markdown } from './probe.mjs';
import { analyse, runsPerMonth, measuredMinutes } from './cost-guard.mjs';
import { largestBundle, firstRenderJs } from './bundle-budget.mjs';
import { scanText, scanFiles, loadAllowlist, trackedFiles, RULES } from './secrets-scan.mjs';
import { checkDeps, satisfies, findNestedReactNative } from './deps-check.mjs';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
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

ok(runsPerMonth('17 0-5,7-23 * * *') + runsPerMonth('17 6 * * *') === 720, 'cron ranges counted');
ok(runsPerMonth('0 8 * * 1-5') === 4.3 * 5, 'weekday range counted');
ok(analyse('infinity-x.yml', "permissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    timeout-minutes: 3\n    steps:\n      - uses: actions/checkout@v4\n").issues.some(i => /SHA/.test(i)), 'unpinned action detected in infinity-* workflow');
ok(analyse('infinity-y.yml', "permissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    timeout-minutes: 3\n    steps:\n      - uses: actions/checkout@" + 'a'.repeat(40) + " # v4\n").issues.length === 0, 'SHA-pinned action accepted');
ok(analyse('z.yml', "on:\n  schedule:\n    - cron: '0 6 * * *'\n# cost-estimate-minutes-per-run: 1\n# cost-estimate-extra-minutes-per-month: 50\npermissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    timeout-minutes: 3\n").scheduledMinutes === 80, 'extra monthly minutes annotation');
const meas = measuredMinutes([{ workflowName: 'CI', startedAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:02:07Z' }, { workflowName: 'CI', startedAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:30Z' }, { name: 'W', run_started_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:07:10Z' }]);
ok(meas.get('CI').runs === 2 && meas.get('CI').max === 3 && meas.get('CI').median === 1 && meas.get('W').p90 === 8, 'measured minutes rounded up per run (gh and REST formats)');

// secrets scan: fake credentials generated at run time (never a real secret in the repo)
const rnd = (n, set = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => [...randomBytes(n)].map(b => set[b % set.length]).join('');
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const fakes = {
  'private-key': '-----BEGIN ' + 'RSA PRIVATE KEY-----',
  'github-token': 'gh' + 'p_' + rnd(36),
  'github-fine-grained-pat': 'github' + '_pat_' + rnd(82),
  'anthropic-key': 'sk-' + 'ant-api03-' + rnd(90),
  'openai-key': 'sk-' + 'proj-' + rnd(64),
  'render-api-key': 'rn' + 'd_' + rnd(32),
  'npm-token': 'np' + 'm_' + rnd(36),
  'aws-access-key': 'AK' + 'IA' + rnd(16, UP),
  'google-api-key': 'AI' + 'za' + rnd(35),
  'slack-token': 'xo' + 'xb-' + rnd(24),
  'stripe-live-key': 'sk' + '_live_' + rnd(24),
  'assigned-credential': 'EXPO' + '_TOKEN=' + rnd(40),
};
ok(Object.keys(fakes).length === RULES.length, 'one generated fake per secret rule');
for (const [rule, value] of Object.entries(fakes)) {
  const f = scanText(`const x = "${value}";`);
  ok(f.length >= 1 && f.some(x => x.rule === rule), 'secret detected: ' + rule);
  ok(f.every(x => !x.preview.includes(value.slice(6))), 'finding redacted: ' + rule);
}
ok(scanText('EXPO_TOKEN: ${{ secrets.EXPO_TOKEN }}\nOPENAI_API_KEY=process.env.OPENAI_API_KEY_VALUE\nRENDER_API_KEY=your-render-api-key-here').length === 0, 'placeholders and secret references ignored');
ok(scanText('const tokens = require("./tokens"); // design tokens, sk-ant is a prefix name').length === 0, 'ordinary code not flagged');
const sd = mkdtempSync(join(tmpdir(), 'sec-'));
writeFileSync(join(sd, '.env'), 'NODE_ENV=production\n'); writeFileSync(join(sd, '.env.example'), 'ANTHROPIC_API_KEY=\n');
writeFileSync(join(sd, 'app.js'), 'const k = "' + fakes['github-token'] + '";\n'); writeFileSync(join(sd, 'bin.dat'), Buffer.from([0, 1, 2, 0x67, 0x68, 0x70]));
const sf = scanFiles(sd, ['.env', '.env.example', 'app.js', 'bin.dat']);
ok(sf.some(f => f.file === '.env' && f.rule === 'env-file') && !sf.some(f => f.file === '.env.example') && sf.some(f => f.file === 'app.js' && f.line === 1), '.env committed and token in file detected, template ignored');
ok(scanFiles(sd, ['app.js'], [{ path: 'app.js', rule: 'github-token', reason: 'jeton factice de démonstration' }]).length === 0, 'justified exception honoured');
writeFileSync(join(sd, 'allow.json'), JSON.stringify({ exceptions: [{ path: 'app.js' }] }));
assert.throws(() => loadAllowlist(join(sd, 'allow.json'))); n++;
try {
  execFileSync('git', ['init', '-q'], { cwd: sd }); execFileSync('git', ['add', 'app.js', '.env'], { cwd: sd });
  const tf = trackedFiles(sd); ok(tf.includes('app.js') && tf.includes('.env') && !tf.includes('bin.dat'), 'only git-tracked files scanned');
} catch (e) { if (e.code !== 'ENOENT') throw e; console.log('(git absent : test des fichiers suivis ignoré)'); }

// dependency hygiene
ok(satisfies('16.0.10', '~16.0.10') && !satisfies('16.1.0', '~16.0.10') && satisfies('5.6.2', '~5.6.0') && satisfies('0.81.5', '0.81.5') && !satisfies('0.81.6', '0.81.5') && satisfies('1.9.0', '^1.2.0') && !satisfies('2.0.0', '^1.2.0') && !satisfies('0.3.0', '^0.2.1') && satisfies('3.0.0', '>=2.0.0') && satisfies('1.0.0', '*'), 'semver ranges used by Expo');
const R = 'https://registry.npmjs.org/';
const lockOk = { lockfileVersion: 3, packages: { '': {}, 'node_modules/expo-sqlite': { version: '16.0.10', resolved: R + 'expo-sqlite/-/x.tgz', integrity: 'sha512-a' }, 'node_modules/react-native': { version: '0.81.5', resolved: R + 'react-native/-/x.tgz', integrity: 'sha512-b' } } };
const pkgOk = { dependencies: { 'expo-sqlite': '~16.0.0', 'react-native': '0.81.5' } };
const bundled = { 'expo-sqlite': '~16.0.10', 'react-native': '0.81.5' };
ok(checkDeps({ pkg: pkgOk, lock: lockOk, bundled }).issues.length === 0, 'healthy dependency set');
ok(/absent/.test(checkDeps({ pkg: pkgOk, lock: null }).issues[0]), 'missing lockfile detected');
const clone = () => JSON.parse(JSON.stringify(lockOk));
const evil = clone(); evil.packages['node_modules/expo-sqlite'].resolved = 'https://evil.example/expo-sqlite.tgz';
ok(checkDeps({ pkg: pkgOk, lock: evil, bundled }).issues.some(i => /registre non officiel/.test(i)), 'foreign registry detected');
const noInt = clone(); delete noInt.packages['node_modules/react-native'].integrity;
ok(checkDeps({ pkg: pkgOk, lock: noInt, bundled }).issues.some(i => /integrity/.test(i)), 'missing integrity detected');
const twoRN = clone(); twoRN.packages['node_modules/expo/node_modules/react-native'] = { ...twoRN.packages['node_modules/react-native'] };
ok(checkDeps({ pkg: pkgOk, lock: twoRN, bundled }).issues.some(i => /2 fois/.test(i)), 'second react-native copy in lockfile detected');
ok(checkDeps({ pkg: pkgOk, lock: lockOk, bundled, nestedOnDisk: ['x/node_modules/react-native'] }).issues.some(i => /imbriquée/.test(i)), 'nested react-native on disk reported');
ok(checkDeps({ pkg: pkgOk, lock: lockOk, bundled: { ...bundled, 'expo-sqlite': '~17.0.0' } }).issues.some(i => /incompatible avec le SDK Expo/.test(i)), 'Expo SDK mismatch detected');
ok(checkDeps({ pkg: { dependencies: { ...pkgOk.dependencies, evil: 'git+https://example.com/x.git' } }, lock: lockOk, bundled }).issues.some(i => /hors registre/.test(i)), 'git dependency specifier detected');
const nm = mkdtempSync(join(tmpdir(), 'nm-')); mkdirSync(join(nm, 'react-native'), { recursive: true }); writeFileSync(join(nm, 'react-native', 'package.json'), '{}');
mkdirSync(join(nm, '@scope', 'pkg', 'node_modules', 'react-native'), { recursive: true }); writeFileSync(join(nm, '@scope', 'pkg', 'node_modules', 'react-native', 'package.json'), '{}');
ok(findNestedReactNative(nm).length === 1, 'nested react-native found on disk (scoped package)');

// bundle budget
const d = mkdtempSync(join(tmpdir(), 'bud-')); mkdirSync(join(d, 'web', 'js'), { recursive: true }); writeFileSync(join(d, 'web', 'js', 'a.js'), 'x'.repeat(1234)); writeFileSync(join(d, 'web', 'b.js'), 'x'.repeat(10));
ok(largestBundle(join(d, 'web')) === 1234, 'largest bundle measured');
writeFileSync(join(d, 'web', 'index.html'), '<script src="/js/a.js" defer></script><script src="/b.js?v=1" defer></script><script>inline()</script>');
ok(firstRenderJs(join(d, 'web')) === 1244, 'first render sums every script index.html loads');
writeFileSync(join(d, 'web', 'index.html'), '<script src="https://cdn.example.com/x.js"></script>');
assert.throws(() => firstRenderJs(join(d, 'web')), /externe/); n++;
writeFileSync(join(d, 'web', 'index.html'), '<script src="/missing.js"></script>');
assert.throws(() => firstRenderJs(join(d, 'web')), /introuvable/); n++;
ok(firstRenderJs(join(d, 'none')) === null, 'no index.html: falls back to largest bundle');
console.log(`${n} guardian self-test assertions passed`);
