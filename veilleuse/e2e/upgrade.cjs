// Mise à jour : la version en ligne (OLD) est remplacée par la nouvelle (NEW) à la même adresse.
// L'app doit se mettre à jour seule et garder saisies, pesées et réglages.
// Usage : NODE_PATH=$(npm root -g) node e2e/upgrade.cjs <dossier version en ligne> <dossier dist>
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, report, PHONES } = require('./lib.cjs');

const [OLD, NEW] = process.argv.slice(2);
let root = OLD;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http
  .createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname.replace(/^\/media/, ''));
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(root, p);
    if (!fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(4180);
const { check, print } = report();

(async () => {
  const browser = await chromium.launch();
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'nous3-maj-'));
  const ctx = await chromium.launchPersistentContext(dir, { ...PHONES.iphone, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const page = ctx.pages()[0] || (await ctx.newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:4180/media/');
  await page.locator('.composer').waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Des données dans l'ancienne version : une tétée et un prénom.
  await page.locator('.composer .tag-btn', { hasText: 'Tétée' }).click();
  await page.getByRole('button', { name: /^Valider/ }).click();
  if (await page.getByRole('dialog').count()) await page.getByRole('button', { name: 'Plus tard' }).click();
  await page.waitForTimeout(500);

  root = NEW; // publication
  await page.reload();
  await page.waitForTimeout(3000); // la nouvelle version s'installe puis recharge la page
  await page.waitForLoadState('load');
  await page.locator('.composer').waitFor();
  if (!(await page.locator('.tabs').count())) {
    await page.reload();
    await page.locator('.composer').waitFor();
  }
  check('Nouvelle version affichée (onglets Repas | Dodo)', (await page.locator('.tabs [role=tab]').count()) === 2);
  check('Tétée de l’ancienne version conservée', (await page.locator('.log-body .log-row').count()) >= 1);
  check('Aucune erreur JavaScript', errors.length === 0, errors.join(' / '));
  await ctx.close();
  await browser.close();
  server.close();
  print();
})();
