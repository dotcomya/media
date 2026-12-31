// Vérifie la version « artefact » dans les conditions de l'hébergeur : cadre
// isolé (sandbox), politique de sécurité stricte, aucune requête extérieure
// hors MapLibre (cdnjs) et polices Google.
//
//   npm run build:artifact && node e2e/artifact-check.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = new URL('../dist-artifact/site/', import.meta.url);
const OUT = new URL('./screens/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:";
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/') return res.writeHead(200, { 'content-type': TYPES.html }).end(`<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style><iframe src="/a/index.html" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>`);
  const file = new URL(path.replace('/a/', ''), SITE);
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] ?? 'application/octet-stream', 'content-security-policy': CSP }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const url = `http://localhost:${server.address().port}/`;
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined;
const browser = await chromium.launch({ proxy });
let bad = 0;
await Promise.all(
  [
    ['mobile', { width: 390, height: 844 }, 'light'],
    ['nuit', { width: 390, height: 844 }, 'dark'],
    ['panneau', { width: 720, height: 900 }, 'light'],
    ['bureau', { width: 1440, height: 900 }, 'light'],
  ].map(async ([name, viewport, colorScheme]) => {
    const touch = viewport.width < 500;
    const ctx = await browser.newContext({ viewport, colorScheme, ignoreHTTPSErrors: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', isMobile: touch, hasTouch: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    page.on('requestfailed', (r) => errors.push(`échec ${r.url().slice(0, 90)} ${r.failure()?.errorText}`));
    try {
      page.setDefaultTimeout(9_000);
      await page.goto(url);
      const f = page.frameLocator('iframe');
      await f.getByRole('button', { name: 'Voir autour de moi' }).click({ timeout: 9_000 });
      await f.locator('.pin').first().waitFor({ timeout: 9_000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}artefact-${name}.png` });
      await f.locator(touch || viewport.width < 820 ? '.carousel .card-open' : '.home-panel .row-open').first().click();
      await f.locator('.place-title').waitFor();
      await page.waitForTimeout(700);
      await f.getByRole('button', { name: 'Fermer la fiche' }).click();
      await f.locator('.place').waitFor({ state: 'detached' });
      await f.getByRole('button', { name: 'On mange où ?' }).click();
      await f.locator('.wish-foot').waitFor();
      await page.waitForTimeout(500);
      assert.deepEqual(errors, []);
      console.log(`✓ ${name}`);
    } catch (e) {
      bad++;
      console.log(`✗ ${name} : ${e.message.split('\n').slice(0, 5).join(' ')} ${errors.join(' | ')}`);
    }
    await ctx.close();
  }),
);
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
