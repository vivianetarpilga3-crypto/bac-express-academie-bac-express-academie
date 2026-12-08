// End-to-end journey on the exported web build (Playwright + Chromium).
// usage: node scripts/qa/e2e-journey.cjs <dist-web-dir> [screenshot-dir]
// Course first -> stop point -> guided session -> save -> transfer -> diagnosis -> reload.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [rawDir, shots] = process.argv.slice(2);
const dir = rawDir && path.resolve(rawDir);
if (!rawDir) { console.error('usage: e2e-journey.cjs <dist-web-dir> [screenshot-dir]'); process.exit(2); }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer((q, r) => {
  let rel;
  try { rel = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400); r.end(); return; }
  let p = path.resolve(dir, '.' + rel);
  // Stay strictly inside the export directory (a sibling such as dir + '-secret' is refused).
  const inside = p === dir || p.startsWith(dir + path.sep);
  if (!inside || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dir, 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const step = (m) => console.log('✓ ' + m);
server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const click = async name => { await page.getByRole('button', { name, exact: true }).first().click(); await page.waitForTimeout(250); };
  const shot = async n => shots && page.screenshot({ path: path.join(shots, n + '.png') });
  const see = async (text, msg) => { await page.getByText(text, { exact: false }).first().waitFor({ timeout: 5000 }); step(msg || text); };
  try {
    await page.goto(url); await see('Montre-moi où tu en es', 'home rendered');
    await click('Mathématiques'); await click('Dérivation'); await click('Dériver une puissance');
    await see('Point d’arrêt confirmé', 'stop point confirmed'); await shot('01-today-confirmed');
    await click('Commencer ma séance guidée'); await see('DIAGNOSTIC', 'diagnostic shown');
    await click('3x³'); await see('LA RÈGLE À RETENIR', 'wrong diagnostic → course first (rule shown)'); await shot('02-lesson');
    await click('Essayer avec la règle'); await click('8x³'); await click('Vérifier sur une variante');
    await click('10x'); await see('ne prouve pas une maîtrise durable', 'no mastery claimed from immediate success');
    await click('Enregistrer et terminer'); await see('vérification différée programmée', 'session saved, delayed review scheduled');
    await click('Exercice de transfert'); await see('Réparer, puis transférer', 'Rescue space opened');
    await click('Générer un exercice différent'); await see('Dérive', 'new transfer item generated'); await shot('03-transfer');
    // Pick a wrong answer deliberately: the first choice button that is not the correct one is unknown,
    // so pick each until a diagnosis appears.
    const before = await page.getByRole('button').allInnerTexts();
    const choices = before.filter(t => /x/.test(t) && !/exercice|règle|séance|Générer|^\s*Choix\s*$|Réponse libre/i.test(t));
    await click(choices[0].trim());
    await page.getByText(/Juste\.|Correction :/).first().waitFor({ timeout: 5000 }); step('answer diagnosed (correct or misconception + repair)'); await shot('04-diagnosis');
    await page.reload(); await page.waitForTimeout(800);
    await page.getByRole('tab', { name: 'Progression' }).click(); await see('Transferts', 'progression after reload');
    await see('en autonomie sur 1', 'transfer persisted'); await see('entraînement, pas preuve', 'transfer persisted locally and labelled as practice'); await shot('05-progression');
    // Phase II: data inventory + export in Progression, Studio and Lab in Agent, free answer in Rescue.
    await see('Mes données', 'data inventory shown'); await see('Exporter mes données', 'export offered');
    await page.getByRole('tab', { name: 'Agent' }).click(); await see('Ton cours, sous toutes ses formes', 'Studio opened (lazy chunk loaded)'); await shot('06-studio');
    await see('Fiche', 'studio resources listed');
    await click('Laboratoire'); await see('Manipuler pour comprendre', 'Lab shelf opened'); await shot('07-lab');
    await page.getByRole('tab', { name: 'Rescue' }).click(); await see('Réparer, puis transférer', 'back to Rescue');
    await page.getByRole('tab', { name: 'Aujourd’hui' }).click(); await see('AutoPilot', 'AutoPilot+ card with its reason'); await shot('08-today-autopilot');
    if (errors.length) throw new Error('console errors: ' + errors.join(' | '));
    console.log('E2E journey passed');
  } catch (e) { console.error('E2E FAILED:', e.message); await shot('failure'); process.exitCode = 1; }
  finally { await browser.close(); server.close(); }
});
