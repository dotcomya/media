// Recette de bout en bout de l'application mobile (cahier des charges, § 13).
//
// Chaque scénario s'écrit « Étant donné / Quand / Alors » et tourne dans un
// Chromium mobile (390 × 844, tactile, fr-FR, Europe/Paris). Le serveur de
// développement est lancé ici ; la carte utilise le paquet de tuiles
// embarqué (.cache/mappack.js, voir « npm run tiles ») pour ne pas dépendre
// du réseau. Les scénarios sont indépendants et tournent par trois.
//
//   npm run test:e2e            tous les scénarios
//   npm run test:e2e -- 7 17    seulement les cas 7 et 17

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
// Port tiré au hasard : un serveur de test resté ouvert ne bloque pas la recette suivante.
const PORT = 5210 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/`;
const PACK = new URL('../.cache/mappack.js', import.meta.url);
const only = process.argv.slice(2);
const SCREENS = new URL('./screens/', import.meta.url).pathname;
mkdirSync(SCREENS, { recursive: true });

// ─── Serveur ────────────────────────────────────────────────────────────────

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: new URL('..', import.meta.url), stdio: 'pipe', detached: true });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('Le serveur de développement ne démarre pas')), 30_000);
  server.stdout.on('data', (d) => String(d).includes('Local') && (clearTimeout(t), resolve()));
  server.stderr.on('data', (d) => process.stderr.write(d));
});

const browser = await chromium.launch();
const pack = existsSync(PACK) ? readFileSync(PACK, 'utf8') : '';
if (!pack) console.log('⚠ paquet de carte absent : tuiles en ligne (npm run tiles pour les embarquer)');

async function newPage({ env = {}, onboarded = true, geolocation, storage = {}, viewport = { width: 390, height: 844 } } = {}) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    reducedMotion: 'reduce',
    ...(geolocation ? { geolocation, permissions: ['geolocation'] } : {}),
  });
  if (pack) await ctx.addInitScript(pack);
  await ctx.addInitScript(
    ({ env, onboarded, storage }) => {
      if (sessionStorage.getItem('yy:e2e-init')) return;
      sessionStorage.setItem('yy:e2e-init', '1');
      localStorage.clear();
      if (onboarded) localStorage.setItem('yy:onboarded', 'true');
      localStorage.setItem('yy:env', JSON.stringify({ gps: 'real', network: 'online', reducedMotion: true, textScale: 1, theme: 'system', ...env }));
      for (const [k, v] of Object.entries(storage)) localStorage.setItem(`yy:${k}`, JSON.stringify(v));
    },
    { env, onboarded, storage },
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.shot = (name) => page.screenshot({ path: `${SCREENS}e2e-${name}.png` });
  return page;
}

const errors = [];
const SIMULATED = { gps: 'simulated' };

async function open(page, hash = '') {
  await page.goto(BASE + hash);
  await page.waitForFunction(() => window.__yy && window.__yyMap?.loaded(), undefined, { timeout: 20_000 });
}

const state = (page) => page.evaluate(() => window.__yy.store.get());
const button = (page, name, exact = true) => page.getByRole('button', { name, exact });
const tab = (page, name) => page.getByRole('navigation').getByRole('button', { name });
const at = (page, day, time) => page.evaluate(([d, h]) => window.__yy.setEnv({ fixedTime: window.__yy.nextParisTime(d, h), fixedLabel: h }), [day, time]);
const search = async (page, text) => {
  await page.locator('.searchbar-main').click();
  await page.locator('.search input').fill(text);
};
const locate = async (page) => {
  await button(page, 'Me localiser').click();
  await page.waitForFunction(() => window.__yy.store.get().location.status !== 'locating' && window.__yy.store.get().location.status !== 'idle');
  await page.waitForTimeout(500);
};
const PARIS = [2.27, 48.82, 2.42, 48.94];
const inParis = (page, patch = {}) => page.evaluate(([area, p]) => window.__yy.runSearch({ area, areaLabel: 'Paris', ...p }), [PARIS, patch]);

// ─── Petit harnais Étant donné / Quand / Alors ──────────────────────────────

const scenarios = [];
const scenario = (id, title, fn) => scenarios.push({ id: String(id), title, fn });

let failures = 0;
async function run(s) {
  const log = [];
  const step = (kind) => (text) => log.push(`    ${kind} ${text}`);
  const t = { given: step('Étant donné'), when: step('Quand'), then: step('Alors'), and: step('Et') };
  const started = Date.now();
  let verdict = `✓ ${s.id}. ${s.title}`;
  try {
    await s.fn(t);
  } catch (e) {
    failures++;
    verdict = `✗ ${s.id}. ${s.title}`;
    log.push(`    → ${e.message.split('\n').slice(0, 6).join('\n      ')}`);
  }
  console.log(`${verdict} (${((Date.now() - started) / 1000).toFixed(1)} s)\n${log.join('\n')}`);
}

// ─── Scénarios ──────────────────────────────────────────────────────────────

scenario(1, 'GPS refusé : une ville suffit, sans compte', async (t) => {
  t.given('une première ouverture, la position refusée par le système');
  const page = await newPage({ onboarded: false, env: { gps: 'denied' } });
  await open(page);
  t.when('je touche « Voir autour de moi »');
  await button(page, 'Voir autour de moi').click();
  t.then('un message explique le refus sans bloquer, et propose une ville');
  await page.getByText('Position refusée').waitFor();
  assert.equal((await state(page)).location.status, 'denied');
  t.when('je choisis « Montreuil »');
  await button(page, 'Choisir').click();
  await button(page, 'Montreuil').click();
  t.then('des adresses s’affichent, sans compte ni position');
  await page.locator('.carousel .card').first().waitFor();
  const s = await state(page);
  assert.equal(s.areaLabel, 'Montreuil');
  assert.equal(s.originIsUser, false);
  assert.ok(s.response.results.length > 0);
  await page.shot('01');
});

scenario(2, 'Zéro résultat : pas de fausse épingle, des corrections chiffrées', async (t) => {
  t.given('Lyon, où la démo n’a aucune adresse');
  const page = await newPage();
  await open(page);
  await page.evaluate(() => window.__yy.runSearch({ area: [4.79, 45.72, 4.88, 45.79], areaLabel: 'Lyon', camera: { bbox: [4.79, 45.72, 4.88, 45.79], nonce: Date.now() } }));
  t.then('« Pas encore d’adresse ici » et aucune épingle');
  await page.getByText('Pas encore d’adresse ici').waitFor();
  assert.equal(await page.locator('.pin, .cluster').count(), 0);
  t.given('Paris, avec « coréen pas cher »');
  await inParis(page);
  await search(page, 'coréen pas cher');
  await page.keyboard.press('Enter');
  t.then('l’écran dit pourquoi et chiffre chaque correction');
  const fix = page.locator('.empty-actions .btn', { hasText: /\(\d+\)/ }).first();
  const label = await fix.textContent();
  const promised = Number(label.match(/\((\d+)\)/)[1]);
  t.when(`je touche « ${label} »`);
  await fix.click();
  await page.waitForTimeout(400);
  t.then('le nombre annoncé de résultats apparaît');
  assert.equal((await state(page)).response.results.length, promised);
  await page.shot('02');
});

scenario(3, 'Fermé définitivement : hors découverte, lien expliqué', async (t) => {
  t.given('« Kebab Royal Oberkampf », fermé définitivement');
  const page = await newPage();
  await open(page);
  await inParis(page);
  assert.ok(!(await state(page)).response.results.some((r) => r.restaurant.name.startsWith('Kebab Royal')));
  t.when('je cherche « kebab royal »');
  await search(page, 'kebab royal');
  t.then('il n’apparaît pas dans les adresses proposées');
  assert.equal(await page.locator('.search .line', { hasText: 'Kebab Royal' }).count(), 0);
  await page.keyboard.press('Escape');
  t.when('j’ouvre son lien partagé');
  await page.goto(BASE + '#r-kebab-royal-oberkampf');
  t.then('une page explique la fermeture et propose des adresses proches');
  await page.getByRole('heading', { name: /a fermé/ }).waitFor();
  assert.ok((await page.locator('.page-body .line').count()) >= 1);
  await page.shot('03');
});

scenario(4, 'Une chaîne, deux établissements distincts', async (t) => {
  t.given('l’enseigne Smash Club, à République et à Saint-Denis');
  const page = await newPage();
  await open(page);
  t.when('je cherche « smash » dans le Grand Paris');
  await page.evaluate(() => window.__yy.runSearch({ area: [2.25, 48.8, 2.45, 48.95] }));
  await search(page, 'smash');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  t.then('deux fiches, avec adresses et horaires propres');
  const res = (await state(page)).response.results.filter((r) => r.restaurant.brandId === 'smash-club');
  assert.equal(res.length, 2);
  assert.notEqual(res[0].restaurant.address.street, res[1].restaurant.address.street);
  assert.notDeepEqual(res[0].restaurant.hours.weekly, res[1].restaurant.hours.weekly);
});

scenario(5, 'Statut halal non documenté : jamais « certifié », jamais conseillé', async (t) => {
  t.given('« Wings Suprême », sans aucune preuve validée');
  const page = await newPage();
  await open(page, '#r-wings-supreme');
  t.then('la fiche affiche « Info halal à confirmer » et aucune certification');
  await page.locator('.proof').getByText('Info halal à confirmer').waitFor();
  assert.equal(await page.locator('.proof', { hasText: 'Certifié' }).count(), 0);
  t.and('« On mange où ? » ne la propose jamais, même en épuisant les choix');
  await button(page, 'Fermer la fiche').click();
  await page.evaluate(() => window.__yy.runSearch({ area: [2.25, 48.8, 2.45, 48.95] }));
  await tab(page, 'On mange où ?').click();
  await page.evaluate(() => window.__yy.store.set({ wish: { when: 'any' } }));
  await button(page, 'Trouve-moi 3 adresses').click();
  for (let i = 0; i < 12; i++) {
    const trio = (await state(page)).trio;
    for (const p of trio.picks) assert.notEqual(p.ranked.halal.level, 'unconfirmed', p.ranked.restaurant.name);
    const more = page.locator('.trio-foot .btn-primary');
    if (!(await more.count())) break;
    await more.click();
  }
  await page.shot('05');
});

scenario(6, 'Certification expirée : niveau adapté le jour même', async (t) => {
  t.given('« Istanbul Kitchen », certificat arrivé à échéance hier, vérification d’équipe valide');
  const page = await newPage();
  await open(page, '#r-istanbul-kitchen');
  t.then('le niveau affiché est « Vérifié par YallaYum » et l’expiration est dite');
  await page.locator('.proof-head', { hasText: 'Vérifié par YallaYum' }).waitFor();
  await page.locator('.proof').getByText(/expiré/).waitFor();
  t.and('le filtre « Certifiées » l’écarte');
  await page.keyboard.press('Escape');
  await button(page, 'Filtres').click();
  await page.getByRole('radio', { name: /Certifiées Certificat/ }).click();
  await page.locator('.sheet-foot .btn-primary').click();
  await page.waitForTimeout(300);
  const s = await state(page);
  assert.equal(s.filters.halalMin, 'certified');
  assert.ok(!s.response.results.some((r) => r.restaurant.name === 'Istanbul Kitchen'));
});

scenario(7, 'Horaires 18:00 → 02:00 : ouvert juste après minuit', async (t) => {
  t.given('« Les Braises de Belleville », ouvert le vendredi de 18:00 à 02:00');
  const page = await newPage();
  await open(page);
  await inParis(page);
  t.when('il est samedi 00:30 et je touche « Ouvert »');
  await at(page, 6, '00:30');
  await button(page, 'Ouvert').click();
  await page.waitForTimeout(400);
  t.then('elle fait partie des résultats, « ouvert jusqu’à 02:00 »');
  const { results } = (await state(page)).response;
  const hit = results.find((r) => r.restaurant.id === 'braises-belleville');
  assert.ok(hit, 'absent des résultats');
  assert.equal(hit.open.closesAt, '02:00');
  t.and('aucune adresse fermée ou aux horaires inconnus n’est présentée comme ouverte');
  for (const r of results) assert.equal(r.open.state, 'open', r.restaurant.name);
  await page.shot('07');
});

scenario(8, 'Retour de fiche : cadrage, filtres et sélection intacts', async (t) => {
  t.given('vendredi 21:30, un filtre actif et la carte déplacée');
  const page = await newPage({ env: SIMULATED });
  await open(page);
  await at(page, 5, '21:30');
  await locate(page);
  await button(page, 'Ouvert').click();
  await page.waitForTimeout(500);
  const view = () => page.evaluate(() => ({ c: window.__yyMap.getCenter(), z: window.__yyMap.getZoom(), s: window.__yy.store.get() }));
  const before = await view();
  t.when('j’ouvre la fiche depuis le carrousel puis je reviens avec le bouton du téléphone');
  await page.locator('.carousel-item[data-current] .card-open').click();
  await page.locator('.place-title h1').waitFor();
  await page.goBack();
  await page.locator('.place').waitFor({ state: 'detached' });
  const after = await view();
  t.then('même centre, même zoom, mêmes filtres, même sélection');
  assert.ok(Math.abs(before.c.lat - after.c.lat) < 1e-6 && Math.abs(before.c.lng - after.c.lng) < 1e-6, 'centre déplacé');
  assert.equal(before.z, after.z);
  assert.deepEqual(before.s.filters, after.s.filters);
  assert.equal(after.s.selectedId, before.s.selectedId);
  await page.locator('.pin-photo').waitFor();
});

scenario(9, 'Épingles, carrousel et liste : même ordre, même sélection', async (t) => {
  t.given('les résultats autour de République');
  const page = await newPage({ geolocation: { latitude: 48.8686, longitude: 2.3621 } });
  await open(page);
  await locate(page);
  const order = (await state(page)).response.results.map((r) => r.restaurant.id);
  const cards = await page.locator('.carousel-item[data-id]').evaluateAll((els) => els.map((e) => e.dataset.id));
  t.then('le carrousel suit l’ordre du classement, comme la liste');
  assert.deepEqual(cards, order.slice(0, cards.length));
  t.when('je touche une épingle');
  await page.locator('.pin').first().click();
  await page.waitForTimeout(700);
  t.then('sa carte se centre dans le carrousel et l’épingle devient une photo');
  const { selectedId } = await state(page);
  assert.equal(await page.locator('.carousel-item[data-current]').getAttribute('data-id'), selectedId);
  assert.equal(await page.locator('.pin-photo').count(), 1);
  t.when('je passe à la carte voisine');
  const next = cards[(cards.indexOf(selectedId) + 1) % cards.length];
  await page.locator(`.carousel-item[data-id="${next}"]`).evaluate((el) => el.scrollIntoView({ inline: 'center', block: 'nearest' }));
  await page.waitForFunction((id) => window.__yy.store.get().selectedId === id, next);
  t.then('la sélection et l’épingle suivent');
  const name = (await state(page)).response.results.find((r) => r.restaurant.id === next).restaurant.name;
  await page.getByRole('img', { name: `Sélection : ${name}` }).waitFor();
  await page.shot('09');
});

scenario(10, 'Réseau perdu : état utile, données signalées comme anciennes', async (t) => {
  t.given('des résultats affichés, puis le réseau coupé');
  const page = await newPage();
  await open(page);
  const before = (await state(page)).response.results.length;
  await page.evaluate(() => window.__yy.setEnv({ network: 'offline' }));
  t.then('un bandeau annonce les dernières adresses connues, à vérifier');
  await page.locator('.offline', { hasText: 'Hors ligne' }).waitFor();
  t.when('je lance une recherche');
  await search(page, 'burger');
  await page.keyboard.press('Enter');
  t.then('les résultats précédents restent affichés');
  await page.waitForTimeout(400);
  assert.equal((await state(page)).response.results.length, before);
  await page.shot('10');
});

scenario(12, 'Contribution : file de modération, aucune publication', async (t) => {
  t.given('la fiche « Teranga Express »');
  const page = await newPage();
  await open(page, '#r-teranga-express');
  const head = page.locator('.proof-head');
  const before = await head.textContent();
  t.when('je signale une information halal avec sa source');
  await button(page, 'Signaler une erreur').click();
  await page.locator('.sheet input').first().fill('Certificat affiché en vitrine');
  await button(page, 'Envoyer').click();
  t.then('le signalement est « reçu », et la fiche publiée ne change pas');
  await page.waitForFunction(() => window.__yy.store.get().contributions.length === 1);
  assert.equal(await head.textContent(), before);
  assert.equal((await state(page)).contributions[0].status, 'received');
});

scenario(15, 'Vie privée : l’historique s’efface dès qu’on le refuse', async (t) => {
  t.given('des fiches vues et des recherches gardées sur le téléphone');
  const page = await newPage({ storage: { viewed: ['seoul-fried'], recent: ['burger'] } });
  await open(page);
  await tab(page, 'Ma liste').click();
  await button(page, 'Réglages').click();
  t.when('je coupe « Garder mes recherches et fiches vues »');
  await page.getByRole('switch', { name: 'Garder mes recherches et fiches vues' }).click();
  t.then('elles disparaissent de l’app et du stockage');
  const s = await state(page);
  assert.deepEqual(s.viewed, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('yy:viewed'), localStorage.getItem('yy:recent')].map((v) => (v ? JSON.parse(v).length : 0))), [0, 0]);
});

scenario(16, 'Grande police et lecteur d’écran : rien ne déborde, tout est nommé', async (t) => {
  t.given('un texte à 200 % sur un petit écran de 360 px');
  const page = await newPage({ env: { ...SIMULATED, textScale: 2 }, viewport: { width: 360, height: 740 } });
  await open(page);
  await at(page, 6, '20:30');
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const unnamed = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('button, a, [role="button"], input')]
        .filter((b) => b.offsetParent !== null)
        .filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim() || b.closest('label') || b.getAttribute('placeholder')))
        .map((b) => b.outerHTML.slice(0, 80)),
    );
  t.then('sur chaque écran : aucun défilement horizontal, chaque bouton a un nom');
  for (const name of ['Carte', 'On mange où ?', 'Ma liste']) {
    await tab(page, name).click();
    await page.waitForTimeout(250);
    assert.ok((await overflow()) <= 0, `débordement : ${name}`);
    assert.deepEqual(await unnamed(), [], name);
  }
  t.when('je cherche mes trois adresses');
  await tab(page, 'On mange où ?').click();
  const cta = page.locator('.wish-foot .btn');
  const box = await cta.boundingBox();
  assert.ok(box.y + box.height <= 740, 'le bouton doit rester visible sans défiler');
  await cta.click();
  await page.locator('.pick-open').first().click();
  t.then('sur la fiche, « Y aller » reste visible, sans débordement');
  const go = await button(page, 'Y aller').boundingBox();
  assert.ok(go.y + go.height <= 741, 'barre d’action hors écran');
  assert.ok((await overflow()) <= 0);
  assert.deepEqual(await unnamed(), []);
  await page.shot('16');
});

scenario(17, 'Liens profonds : fiche, déménagement, introuvable', async (t) => {
  t.given('un lien vers « Seoul Fried »');
  const page = await newPage();
  await open(page, '#r-seoul-fried');
  t.then('la fiche s’ouvre directement');
  await page.getByRole('heading', { name: 'Seoul Fried' }).waitFor();
  t.given('un lien vers une adresse déménagée');
  await page.goto(`${BASE}#r-seoul-fried-ancienne-adresse`);
  t.then('le déménagement est dit, avec la nouvelle adresse');
  await page.getByRole('heading', { name: 'Seoul Fried a déménagé' }).waitFor();
  assert.equal(await page.locator('.page-body .line').count(), 1);
  t.given('un lien inconnu');
  await page.goto(`${BASE}#r-adresse-inconnue`);
  t.then('une page utile, avec un retour à la carte');
  await page.getByRole('heading', { name: 'Cette adresse n’est pas disponible' }).waitFor();
  await button(page, 'Retour à la carte').last().click();
  t.and('fermer la page ne fait pas quitter l’app');
  await page.waitForFunction(() => !document.querySelector('.place'));
  assert.ok(page.url().startsWith(BASE));
});

scenario(18, 'Sponsorisé : signalé, sans passe-droit, jamais parmi les trois', async (t) => {
  t.given('une adresse sponsorisée dans la zone');
  const page = await newPage();
  await open(page);
  await at(page, 6, '20:30');
  await inParis(page);
  const { results } = (await state(page)).response;
  const sponsored = results.filter((r) => r.sponsored);
  t.then('une seule insertion, étiquetée « Sponsorisé » dans la liste');
  assert.ok(sponsored.length <= 1);
  if (sponsored.length) {
    await page.locator('.home-tools .tool').first().click();
    await page.locator('.row', { hasText: sponsored[0].restaurant.name }).getByText('Sponsorisé').waitFor();
    await page.evaluate(() => window.__yy.store.set({ view: 'carousel' }));
  }
  t.and('« On mange où ? » ne la propose jamais');
  await page.evaluate(() => window.__yy.store.set({ tab: 'decide', wish: { when: 'any' } }));
  await page.locator('.wish-foot .btn').click();
  for (let i = 0; i < 15; i++) {
    for (const p of (await state(page)).trio.picks) assert.ok(!p.ranked.restaurant.sponsored, p.ranked.restaurant.name);
    const more = page.locator('.trio-foot .btn-primary');
    if (!(await more.count())) break;
    await more.click();
  }
});

scenario(19, 'On mange où ? Trois adresses, trois raisons vraies, en moins de cinq gestes', async (t) => {
  t.given('un samedi soir à République');
  const page = await newPage({ env: SIMULATED });
  await open(page);
  await at(page, 6, '20:30');
  await locate(page);
  t.when('je dis « en amoureux », puis « Trouve-moi 3 adresses »');
  await tab(page, 'On mange où ?').click();
  await page.locator('.blank').first().click();
  await page.locator('.options .chip', { hasText: 'En amoureux' }).click();
  await page.locator('.wish-foot .btn').click();
  const { trio, wish } = await state(page);
  t.then('chaque rôle est unique, chaque adresse correspond à la phrase');
  assert.ok(trio.picks.length >= 1 && trio.picks.length <= 3);
  assert.equal(new Set(trio.picks.map((p) => p.role)).size, trio.picks.length);
  assert.equal(new Set(trio.picks.map((p) => p.ranked.restaurant.id)).size, trio.picks.length);
  for (const p of trio.picks) {
    assert.ok(p.ranked.restaurant.occasions.some((o) => o.id === wish.who), `${p.ranked.restaurant.name} ne va pas à un date`);
    assert.ok(p.why.length > 0, 'une raison au moins');
    if (wish.when === 'now') assert.equal(p.ranked.open.state, 'open', p.ranked.restaurant.name);
  }
  t.when('j’ouvre la première et je touche « Y aller »');
  await page.locator('.pick-open').first().click();
  await button(page, 'Y aller').click();
  t.then('mon appli de navigation est proposée, avec l’adresse exacte');
  const { lat, lng } = trio.picks[0].ranked.restaurant.location;
  const href = await page.locator('.nav-apps a').first().getAttribute('href');
  assert.ok(href.includes(`${lat},${lng}`), href);
  await page.shot('19');
});

scenario(20, 'Ma liste : garder, ranger au doigt ou au clavier, retrouver', async (t) => {
  t.given('trois adresses gardées');
  const page = await newPage({ storage: { favorites: ['seoul-fried', 'istanbul-kitchen', 'smash-republique'] } });
  await open(page);
  await tab(page, 'Ma liste').click();
  const names = () => page.locator('.saved-row strong').allTextContents();
  const before = await names();
  assert.equal(before.length, 3);
  t.when('je tire la première vers le bas, au doigt');
  const grip = await page.locator('.handle').first().boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const finger = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: grip.x + 20, y: grip.y + 38 + dy }] });
  await finger('touchStart', 0);
  for (let i = 1; i <= 10; i++) {
    await finger('touchMove', i * 14);
    await page.waitForTimeout(20);
  }
  await finger('touchEnd');
  await page.waitForTimeout(400);
  t.then('elle passe en deuxième, sans appui long');
  assert.equal((await names())[1], before[0]);
  t.when('je redescends la première au clavier');
  const dragged = await names();
  await page.locator('.handle').first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  t.then('l’ordre change et survit au rechargement');
  const after = await names();
  assert.notDeepEqual(after, dragged);
  await page.reload();
  await page.locator('.nav').waitFor();
  await tab(page, 'Ma liste').click();
  assert.deepEqual(await names(), after);
  await page.shot('20');
});

scenario(21, 'La carte bouge : rien ne se relance sans « Chercher ici »', async (t) => {
  t.given('des résultats autour de moi');
  const page = await newPage({ env: SIMULATED });
  await open(page);
  await locate(page);
  const before = await state(page);
  t.when('je fais glisser la carte');
  await page.mouse.move(200, 330);
  await page.mouse.down();
  await page.mouse.move(60, 260, { steps: 8 });
  await page.mouse.up();
  t.then('les adresses ne bougent pas, un bouton propose de chercher ici');
  await button(page, 'Chercher ici').waitFor();
  assert.deepEqual((await state(page)).area, before.area);
  await button(page, 'Chercher ici').click();
  t.and('après un geste, la zone cherchée est la zone visible');
  await page.waitForTimeout(400);
  assert.notDeepEqual((await state(page)).area, before.area);
});

scenario(22, 'En pleine nuit : l’app ne se contredit pas', async (t) => {
  t.given('un jeudi à 4 h, tout est fermé autour de République');
  const page = await newPage({ env: SIMULATED });
  await open(page);
  await at(page, 4, '04:10');
  await locate(page);
  await tab(page, 'On mange où ?').click();
  t.then('zéro adresse ouverte, et une sortie chiffrée');
  const way = page.locator('.wayout .btn').first();
  const promised = Number((await way.textContent()).match(/\((\d+)\)/)[1]);
  assert.ok(promised >= 3);
  t.when('je touche la sortie, puis « Trouve-moi 3 adresses »');
  await way.click();
  await page.locator('.wish-foot .btn-accent').click();
  t.then('trois adresses, avec leur heure d’ouverture et aucune « ouverte »');
  const { trio } = await state(page);
  assert.equal(trio.picks.length, 3);
  for (const p of trio.picks) assert.notEqual(p.ranked.open.state, 'open');
  await page.locator('.pick', { hasText: /Ouvre/ }).first().waitFor();
  t.when('je demande plutôt « ce soir »');
  await button(page, 'Revenir à la phrase').click();
  await page.evaluate(() => window.__yy.store.set({ wish: { when: 'tonight', radius: 2000 } }));
  await page.locator('.wish-foot .btn-accent').click();
  t.then('elles sont annoncées ouvertes ce soir');
  await page.getByText('Ouvert ce soir à 20 h').first().waitFor();
  await page.shot('22');
});

// ─── Exécution, trois scénarios à la fois ───────────────────────────────────

const queue = scenarios.filter((s) => !only.length || only.includes(s.id));
const total = queue.length;
await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await run(queue.shift()); }));
if (errors.length) {
  failures++;
  console.log(`✗ erreurs JavaScript : ${[...new Set(errors)].join(' | ')}`);
}
console.log(failures ? `\n${failures} échec(s) sur ${total}` : `\n${total} scénarios verts`);
await browser.close();
process.kill(-server.pid);
process.exit(failures ? 1 : 0);
