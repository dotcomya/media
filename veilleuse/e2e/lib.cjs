// Outils communs aux tests de bout en bout (Playwright + Chromium, émulation mobile).
// Usage : NODE_PATH=$(npm root -g) node e2e/app.cjs   (après npm run build et npx vite preview)
const { chromium } = require('playwright');

const PHONES = {
  iphone: {
    viewport: { width: 390, height: 844 },
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  },
  pixel: {
    viewport: { width: 412, height: 915 },
    userAgent:
      'Mozilla/5.0 (Linux; Android 16; Pixel 11 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  },
  'petit-android': {
    viewport: { width: 360, height: 740 },
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  },
};

function report() {
  const results = [];
  return {
    check: (name, ok, detail = '') => results.push(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`),
    print: () => {
      console.log(results.join('\n'));
      const failed = results.filter((r) => !r.startsWith('OK')).length;
      console.log(`\n${results.length - failed} OK, ${failed} échec(s)`);
      process.exitCode = failed ? 1 : 0;
    },
  };
}

/** Un téléphone : contexte isolé, liens shortcuts:// et intent:// interceptés (ils ouvriraient Raccourcis ou Nous 3 Réveil). */
async function phone(browser, kind, url, errors) {
  const ctx = await browser.newContext({
    ...PHONES[kind],
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    colorScheme: 'dark',
    serviceWorkers: 'block',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${kind} : ${e.message}`));
  await page.addInitScript(() => {
    window.__links = [];
    document.addEventListener(
      'click',
      (e) => {
        const a = e.target.closest && e.target.closest('a[href^="shortcuts:"], a[href^="intent:"]');
        if (a) {
          e.preventDefault();
          window.__links.push(a.href);
        }
      },
      true,
    );
  });
  await page.goto(url);
  await page.locator('.tabs').waitFor();
  return { ctx, page };
}

const btn = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const tag = (page, label) => page.locator('.composer .tag-btn', { hasText: label });
const links = (page) => page.evaluate(() => window.__links);
const noPageScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth);

/** Tout ce qui est enregistré sur le téléphone (non supprimé). */
const items = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const r = indexedDB.open('veilleuse');
        r.onsuccess = () => {
          const q = r.result.transaction('events').objectStore('events').getAll();
          q.onsuccess = () => {
            r.result.close();
            resolve(q.result.filter((i) => i.deletedAt === null));
          };
        };
      }),
  );

/** Modifie un élément enregistré, puis recharge l'app (simule le temps qui passe). */
async function patchItem(page, find, patch) {
  await page.evaluate(
    ([findSrc, patch]) =>
      new Promise((resolve) => {
        const find = eval(findSrc);
        const r = indexedDB.open('veilleuse');
        r.onsuccess = () => {
          const tx = r.result.transaction('events', 'readwrite');
          const store = tx.objectStore('events');
          store.getAll().onsuccess = (e) => {
            for (const item of e.target.result) if (find(item)) store.put({ ...item, ...patch });
          };
          tx.oncomplete = () => {
            r.result.close();
            resolve();
          };
        };
      }),
    [find.toString(), patch],
  );
  await page.reload();
  await page.locator('.tabs').waitFor();
}

async function setSettings(page, patch) {
  await page.evaluate(
    (patch) =>
      new Promise((resolve) => {
        const r = indexedDB.open('veilleuse');
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          const kv = tx.objectStore('kv');
          kv.get('settings').onsuccess = (e) => kv.put({ ...(e.target.result || {}), ...patch }, 'settings');
          tx.oncomplete = () => {
            r.result.close();
            resolve();
          };
        };
      }),
    patch,
  );
  await page.reload();
  await page.locator('.tabs').waitFor();
}

/** Chrome (Android) propose l'installation : on simule l'événement. */
const offerInstall = (page) =>
  page.evaluate(() => {
    const event = new Event('beforeinstallprompt');
    event.prompt = async () => {
      window.__installPrompted = true;
    };
    event.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(event);
  });

/** Ajoute des éléments (saisies, dodos…) directement dans la base, puis recharge l'app. */
async function seed(page, list) {
  await page.evaluate(
    (list) =>
      new Promise((resolve) => {
        const r = indexedDB.open('veilleuse');
        r.onsuccess = () => {
          const tx = r.result.transaction('events', 'readwrite');
          for (const item of list) tx.objectStore('events').put({ createdAt: item.at, updatedAt: item.at, deletedAt: null, ...item });
          tx.oncomplete = () => {
            r.result.close();
            resolve();
          };
        };
      }),
    list,
  );
  await page.reload();
  await page.locator('.tabs').waitFor();
}

/** Passe sur l'onglet Repas ou Dodo. */
const openTab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}`) }).click();

const until = async (fn, ms = 10_000) => {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
};

module.exports = { chromium, PHONES, report, phone, btn, tag, links, noPageScroll, items, patchItem, setSettings, seed, openTab, offerInstall, until };
