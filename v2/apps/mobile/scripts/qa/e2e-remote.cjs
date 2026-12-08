// Read-only smoke journey against a deployed preview (Playwright + Chromium).
// usage: node scripts/qa/e2e-remote.cjs <https-url> [screenshot-dir]
// env: INFINITY_EXPECTED_COMMIT (optional) — the commit /version.json must report.
// Guarantees: only GET/HEAD requests leave the browser (anything else is aborted and fails
// the run), fresh browser context (no stored data), only client-side navigation, nothing
// submitted. The app keeps its data in the browser, so nothing is created server-side.
const { chromium } = require('playwright');
const path = require('path');
const [rawUrl, shots] = process.argv.slice(2);
let base;
try { base = new URL(rawUrl); } catch { console.error('usage: e2e-remote.cjs <https-url> [screenshot-dir]'); process.exit(2); }
if (base.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(base.hostname)) { console.error('HTTPS requis pour une préversion distante'); process.exit(2); }
const step = m => console.log('✓ ' + m);

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], blocked = [], origins = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await context.route('**/*', route => {
    const req = route.request();
    try { origins.add(new URL(req.url()).origin); } catch { /* data: URLs */ }
    if (!['GET', 'HEAD'].includes(req.method())) { blocked.push(`${req.method()} ${req.url()}`); return route.abort(); }
    return route.continue();
  });
  const shot = async n => shots && page.screenshot({ path: path.join(shots, 'remote-' + n + '.png') });
  const see = async (text, msg) => { await page.getByText(text, { exact: false }).first().waitFor({ timeout: 20000 }); step(msg || text); };
  try {
    const res = await page.goto(base.href, { waitUntil: 'domcontentloaded', timeout: 60000 }); // free Render instances may wake up slowly
    if (!res || res.status() !== 200) throw new Error('HTTP ' + (res && res.status()));
    step('HTTP 200 ' + base.href);
    await see('Montre-moi où tu en es', 'home rendered'); await shot('01-home');
    for (const name of ['Rescue', 'Agent', 'Progression', 'Aujourd’hui']) {
      await page.getByRole('tab', { name }).click(); await page.waitForTimeout(300); step('tab ' + name);
    }
    await shot('02-tabs');
    const manifest = await page.request.get(new URL('/manifest.webmanifest', base).href);
    if (!manifest.ok()) throw new Error('manifest.webmanifest HTTP ' + manifest.status());
    step('PWA manifest served');
    const version = await page.request.get(new URL('/version.json', base).href);
    if (version.ok()) {
      let v; try { v = await version.json(); } catch { v = null; }
      if (v && v.commit) {
        step(`served commit ${v.commit} (branch ${v.branch || '?'})`);
        const expected = process.env.INFINITY_EXPECTED_COMMIT;
        if (expected && !v.commit.startsWith(expected)) throw new Error(`commit servi ${v.commit} ≠ attendu ${expected}`);
      }
    } else console.log('· /version.json absent (HTTP ' + version.status() + ')');
    const third = [...origins].filter(o => o !== base.origin);
    if (third.length) console.log('· origines tierces contactées : ' + third.join(', '));
    if (blocked.length) throw new Error('requêtes non lecture bloquées : ' + blocked.join(' | '));
    if (errors.length) throw new Error('console errors: ' + errors.join(' | '));
    console.log('Remote smoke passed');
  } catch (e) { console.error('REMOTE SMOKE FAILED:', e.message); await shot('failure').catch(() => {}); process.exitCode = 1; }
  finally { await browser.close(); }
})();
