// Un téléphone à la fois : dodo en un appui, réveil selon le téléphone (iPhone / Android),
// installation sur Android, lien d'invitation, et mise en page sans défilement.
// Usage : npm run build && npx vite preview --port 4173 &  puis  NODE_PATH=$(npm root -g) node e2e/app.cjs
const { chromium, report, phone, btn, tag, links, noPageScroll, items, patchItem, setSettings, seed, openTab, offerInstall } = require('./lib.cjs');

const URL = process.env.APP_URL || 'http://localhost:4173/';
const MIN = 60_000;
const { check, print } = report();

const dodoTab = (page) => page.getByRole('tab', { name: /^Dodo/ });

async function sleepFlow(page, name) {
  // Onglet Repas : les repas et les couches seulement, rien du dodo.
  check(`${name} : onglet Repas ouvert, sans zone dodo`, (await page.getByRole('tab', { name: /^Repas/ }).getAttribute('aria-selected')) === 'true' && (await page.locator('.sleep-zone').count()) === 0 && (await page.locator('.composer').isVisible()));
  await openTab(page, 'Dodo');
  const zone = page.locator('.sleep-zone');
  check(`${name} : onglet Dodo → barre de 24 h, liste vide, « Début : Maintenant » et « S’endort »`, (await page.locator('.sleep-track').isVisible()) && /Aucun dodo/.test(await page.locator('.sleep-log').innerText()) && (await zone.innerText()).includes('Maintenant') && (await btn(page, 'S’endort').isVisible()) && (await page.locator('.composer').count()) === 0);
  // Début réglé comme une tétée : −15 min.
  await zone.locator('.sleep-when').click();
  await page.getByRole('dialog', { name: 'Début du dodo' }).getByRole('button', { name: '−15 min' }).click();
  await btn(page, 'OK').click();
  check(`${name} : « Début » affiche l’heure choisie`, (await zone.locator('.sleep-when').getAttribute('class')).includes('is-set'));
  check(`${name} : page sans défilement`, await noPageScroll(page));
  await page.screenshot({ path: `e2e/shots/${name}-dodo-eveil.png` });
  await btn(page, 'S’endort').click();
  let sleep = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : chrono lancé, commencé il y a 15 min`, (await zone.getAttribute('class')).includes('is-asleep') && Math.abs(Date.now() - 15 * MIN - sleep.at) < 15_000 && /^15:0\d$/.test((await zone.locator('[role=timer]').innerText()).replace(/\D*(\d)/, '$1')), await zone.locator('[role=timer]').innerText());
  const t1 = await zone.locator('[role=timer]').innerText();
  await page.waitForTimeout(1300);
  check(`${name} : le chrono avance`, (await zone.locator('[role=timer]').innerText()) !== t1);
  check(`${name} : dodo en cours en tête de liste et dans la barre`, /→\s*maintenant\s*15 min/.test(await page.locator('.sleep-row.is-live').innerText()) && (await page.locator('.sleep-block.is-live').count()) === 1);
  // Depuis les repas, l'onglet Dodo dit que bébé dort.
  await openTab(page, 'Repas');
  check(`${name} : depuis Repas, l’onglet Dodo affiche « dort · 15 min »`, /dort · 15 min/.test(await dodoTab(page).innerText()) && (await page.locator('.sleep-row').count()) === 0, await dodoTab(page).innerText());
  await openTab(page, 'Dodo');
  // Pendant le dodo, « Depuis » corrige le début.
  await zone.locator('.sleep-when').click();
  await page.getByRole('dialog', { name: 'Début du dodo' }).getByRole('button', { name: '−15 min' }).click();
  await btn(page, 'OK').click();
  sleep = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : « Depuis » recule le début (30 min)`, Math.abs(Date.now() - 30 * MIN - sleep.at) < 15_000);
  // 50 minutes de dodo (app rouverte) : on retrouve l'onglet Dodo.
  await patchItem(page, (i) => i.kind === 'sleep', { at: Date.now() - 50 * 60_000 });
  check(`${name} : après réouverture, onglet Dodo gardé et chrono repris (50 min)`, (await dodoTab(page).getAttribute('aria-selected')) === 'true' && /50:0\d/.test(await zone.locator('[role=timer]').innerText()));
  await page.screenshot({ path: `e2e/shots/${name}-dodo-chrono.png` });
  await page.waitForTimeout(5200); // laisse partir le message précédent
  await btn(page, 'Se réveille').click();
  const toast = await page.locator('.toast').innerText();
  check(`${name} : « Se réveille » arrête le dodo`, /Réveil à .* 50 min de dodo/.test(toast), toast.replace(/\s+/g, ' '));
  check(`${name} : « réveil il y a … » sur une ligne`, /réveil il y a/.test(await zone.innerText()) && (await zone.boundingBox()).height < 68 && (await noPageScroll(page)));
  await btn(page, '5 min').click();
  const row = (await page.locator('.sleep-row').first().innerText()).replace(/\s+/g, ' ');
  check(`${name} : réveil reculé de 5 min → « HH:MM → HH:MM 45 min »`, /^\d\d:\d\d → \d\d:\d\d 45 min$/.test(row.trim()), row);
  const bilan = (await page.locator('.bilan-dodo').innerText()).replace(/\s+/g, ' ');
  check(`${name} : dodo du jour en tête de l’onglet (« 😴 45min 1 dodo »)`, /😴 ?45min 1 dodo/.test(bilan), bilan);
  await page.waitForTimeout(8500);
  check(`${name} : puis « Éveil 5 min »`, /éveil\s+5 min/i.test(await zone.innerText()), await zone.innerText());
  // Fiche : deux lignes « S'endort » / « Se réveille », chacune −5 / heure / +5.
  await page.locator('.sleep-row').first().click();
  check(`${name} : la fiche s'ouvre sur « Dodo · 45 min »`, await page.getByRole('dialog', { name: 'Dodo · 45 min' }).isVisible());
  const sheet = page.getByRole('dialog', { name: /^Dodo · / });
  for (let i = 0; i < 3; i++) await sheet.getByRole('button', { name: 'S’endort : 5 minutes plus tôt' }).click();
  await sheet.getByRole('button', { name: 'Se réveille : 5 minutes plus tôt' }).click();
  check(`${name} : −5 ×3 / −5 → « Dodo · 55 min »`, await page.getByRole('dialog', { name: 'Dodo · 55 min' }).isVisible());
  await page.waitForTimeout(300);
  await page.screenshot({ path: `e2e/shots/${name}-fiche-dodo.png` });
  await btn(page, 'Enregistrer').click();
  sleep = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : dodo enregistré (55 min)`, sleep && Math.round((sleep.endAt - sleep.at) / MIN) === 55);
  // Compléter plus tard : un dodo déjà fini, depuis « Début ».
  await zone.locator('.sleep-when').click();
  await btn(page, 'Dodo déjà fini…').click();
  const past = page.getByRole('dialog', { name: /^Dodo · / });
  check(`${name} : « Dodo déjà fini… » propose 1 h finie maintenant`, await page.getByRole('dialog', { name: 'Dodo · 1 h' }).isVisible());
  // Fini il y a 1 h 30 : environ 25 min d'éveil avant le dodo de 55 min.
  for (let i = 0; i < 18; i++) await past.getByRole('button', { name: 'S’endort : 5 minutes plus tôt' }).click();
  for (let i = 0; i < 18; i++) await past.getByRole('button', { name: 'Se réveille : 5 minutes plus tôt' }).click();
  await page.waitForTimeout(5200);
  await btn(page, 'Enregistrer').click();
  check(`${name} : dodo passé ajouté (1 h)`, /Dodo ajouté : 1 h\b/.test(await page.locator('.toast').innerText()) && (await items(page)).filter((i) => i.kind === 'sleep').length === 2, await page.locator('.toast').innerText());
  const gap = await page.locator('.wake-gap').allInnerTexts();
  check(`${name} : deux dodos, l’éveil entre les deux (« éveil 25 min »)`, (await page.locator('.sleep-row').count()) === 2 && (await page.locator('.sleep-block').count()) === 2 && gap.length === 1 && /éveil 2[45] min/.test(gap[0]), gap.join(' | '));
  check(`${name} : bilan « 1h55 · 2 dodos »`, /1h55 2 dodos/.test((await page.locator('.bilan-dodo').innerText()).replace(/\s+/g, ' ')));
  check(`${name} : page sans défilement (onglet Dodo)`, await noPageScroll(page));
  await page.screenshot({ path: `e2e/shots/${name}-onglet-dodo.png` });
  // Deux appuis coup sur coup : pas de dodo de 0 min.
  await page.waitForTimeout(5200);
  await btn(page, 'S’endort').click();
  await btn(page, 'Se réveille').click();
  check(`${name} : « Se réveille » aussitôt → dodo annulé, pas de ligne à 0 min`, (await items(page)).filter((i) => i.kind === 'sleep').length === 2 && /Dodo annulé/.test(await page.locator('.toast').innerText()));
  // Retour aux repas : la liste ne montre que les saisies.
  await openTab(page, 'Repas');
  check(`${name} : onglet Repas sans dodo, bilan sans 😴`, (await page.locator('.sleep-row, .sleep-zone, .sleep-track').count()) === 0 && !(await page.locator('.bilan').innerText()).includes('😴'));
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // --- iPhone ---------------------------------------------------------------
  {
    const { ctx, page } = await phone(browser, 'iphone', URL, errors);
    await setSettings(page, { alarmReady: true });
    await sleepFlow(page, 'iPhone');
    await page.waitForTimeout(5200);
    await tag(page, 'Tétée').click();
    await page.getByRole('button', { name: /^Valider/ }).click();
    check('iPhone : réveil automatique (raccourci lancé)', (await links(page)).length === 1, (await links(page))[0]);
    check('iPhone : page sans défilement', await noPageScroll(page));
    await page.screenshot({ path: 'e2e/shots/iphone.png' });
    await ctx.close();
  }

  // --- Android : Pixel 11 Pro, puis petit écran ---------------------------------
  for (const kind of ['pixel', 'petit-android']) {
    const { ctx, page } = await phone(browser, kind, URL, errors);
    await sleepFlow(page, kind);
    await page.waitForTimeout(5200);
    await tag(page, 'Tétée').click();
    check(`${kind} : page sans défilement (tétée cochée + dodo)`, await noPageScroll(page));
    await page.screenshot({ path: `e2e/shots/${kind}-saisie.png` });
    await page.getByRole('button', { name: /^Valider/ }).click();
    // Premier réveil : le guide d'installation de Nous 3 Réveil (pas celui de Raccourcis).
    const guide = page.getByRole('dialog', { name: 'Créer le réveil' });
    check(`${kind} : premier réveil → guide Android`, (await guide.innerText()).includes('Téléchargez Nous 3 Réveil') && (await links(page)).length === 0);
    const apk = page.getByRole('link', { name: 'Télécharger Nous 3 Réveil' });
    const apkHref = await apk.getAttribute('href');
    const served = await page.evaluate(async (href) => {
      const r = await fetch(href);
      const bytes = new Uint8Array(await r.arrayBuffer());
      return { status: r.status, zip: bytes[0] === 0x50 && bytes[1] === 0x4b, size: bytes.length };
    }, apkHref);
    check(`${kind} : l’appli se télécharge depuis le site`, apkHref === 'nous3-reveil.apk' && (await apk.getAttribute('download')) !== null && served.status === 200 && served.zip, JSON.stringify(served));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `e2e/shots/${kind}-guide-1.png` });
    await btn(page, 'Suivant').click();
    check(`${kind} : étape « Installez-la »`, (await guide.innerText()).includes('Installer quand même'));
    await btn(page, 'Suivant').click();
    const tryHref = await page.getByRole('link', { name: /Essayer/ }).getAttribute('href');
    check(
      `${kind} : « Essayer » ouvre Nous 3 Réveil pour 1 min, avec retour au guide si absente`,
      tryHref.startsWith('intent://minuteur?minutes=1#Intent;scheme=nous3;package=fr.nous3.reveil;S.browser_fallback_url=') &&
        decodeURIComponent(tryHref).includes('#reveil-android'),
      tryHref,
    );
    await page.screenshot({ path: `e2e/shots/${kind}-guide-3.png` });
    await page.getByRole('link', { name: /Terminé/ }).click();
    const first = (await links(page))[0] || '';
    check(`${kind} : « Terminé » lance le vrai minuteur (2 h 30)`, /^intent:\/\/minuteur\?minutes=1(49|50)#Intent;scheme=nous3;package=fr\.nous3\.reveil;/.test(first) && (await page.getByRole('dialog').count()) === 0, first);
    // Ensuite, chaque tétée lance le minuteur sans rien demander.
    await page.waitForTimeout(5200);
    await tag(page, 'Biberon').click();
    await page.getByRole('button', { name: /^Valider/ }).click();
    const all = await links(page);
    check(`${kind} : ensuite, chaque repas lance le minuteur directement`, all.length === 2 && all[1].startsWith('intent://minuteur?minutes=150#') && (await page.getByRole('dialog').count()) === 0, all[1]);
    check(`${kind} : ⏰ = lien direct vers le minuteur`, ((await page.locator('a.head-alarm').getAttribute('href')) || '').startsWith('intent://minuteur?minutes='));
    // Appli absente : Chrome revient sur Nous 3 (#reveil-android) → le guide repart du début.
    await page.evaluate(() => { location.hash = 'reveil-android'; });
    const reopened = page.getByRole('dialog', { name: 'Créer le réveil' });
    check(`${kind} : appli absente → guide rouvert à la 1re étape`, (await reopened.innerText()).includes('Étape 1 sur 3') && !(await page.evaluate(() => location.hash)));
    await btn(page, 'Plus tard').click();
    await page.goto(`${URL}#reveil-android`);
    await page.locator('.tabs').waitFor();
    check(`${kind} : idem si Chrome recharge la page`, (await page.getByRole('dialog', { name: 'Créer le réveil' }).innerText()).includes('Étape 1 sur 3'));
    await btn(page, 'Plus tard').click();
    check(`${kind} : ⏰ rouvre le guide tant que l’appli manque`, (await page.locator('button.head-alarm').count()) === 1);
    // Installation en un appui (Chrome a proposé l'installation).
    await offerInstall(page);
    await btn(page, 'Réglages').click();
    check(`${kind} : réglage du réveil propre à Android`, (await page.getByRole('button', { name: 'Réinstaller le réveil' }).isVisible()) && (await page.getByRole('button', { name: 'Revoir le guide du raccourci' }).count()) === 0);
    await btn(page, 'Installer Nous 3 sur ce téléphone').click();
    check(`${kind} : « Installer » ouvre l'installation de Chrome`, await page.evaluate(() => window.__installPrompted === true));
    await btn(page, 'Fermer').click();
    check(`${kind} : page sans défilement`, await noPageScroll(page));
    await ctx.close();
  }

  // --- Non-régression : guide iPhone, chrono, 7 jours avec dodo, courbe de poids ----
  {
    const { ctx, page } = await phone(browser, 'iphone', URL, errors);
    // Un dodo hier après-midi, pour la vue 7 jours (noté après coup).
    await openTab(page, 'Dodo');
    await page.locator('.sleep-zone .sleep-when').click();
    await btn(page, 'Dodo déjà fini…').click();
    await btn(page, 'Enregistrer').click();
    const yesterday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(14, 0, 0, 0); return d.getTime(); });
    await patchItem(page, (i) => i.kind === 'sleep', { at: yesterday, endAt: yesterday + 90 * 60_000 });
    check('Bandeau Dodo : point sur hier, pas sur aujourd’hui', (await page.getByRole('button', { name: /^Hier/ }).locator('.dot.is-empty').count()) === 0 && (await page.getByRole('button', { name: /^Auj/ }).locator('.dot.is-empty').count()) === 1);
    await openTab(page, 'Repas');
    await tag(page, 'Tétée').click();
    await page.getByRole('button', { name: /^Valider/ }).click();
    check('iPhone : premier réveil → guide du raccourci', await page.getByRole('dialog', { name: 'Créer le réveil' }).isVisible());
    await btn(page, 'Plus tard').click();
    await page.locator('.bilan').click();
    const week = page.getByRole('dialog', { name: '7 derniers jours' });
    const weekText = await week.innerText();
    check('7 jours : colonne et moyenne du dodo', weekText.includes('😴 h') && /1,5\s*h de dodo/.test(weekText), weekText.split('\n').slice(0, 8).join(' | '));
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'e2e/shots/iphone-7jours.png' });
    await btn(page, 'Fermer').click();
    await page.waitForTimeout(5200);
    await tag(page, 'Tétée').click();
    await btn(page, 'Chrono').click();
    check('Chrono : la tétée chronométrée démarre', await page.locator('.feed-timer').isVisible());
    await btn(page, 'Terminer').click();
    if (await page.getByRole('dialog').count()) await btn(page, 'Plus tard').click();
    check('Chrono : tétée ajoutée avec sa durée', (await items(page)).some((i) => i.durationMin === 1));
    await page.getByRole('button', { name: 'Courbe de poids' }).click();
    const birth = await page.evaluate(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
    await page.getByLabel('Date de naissance').fill(birth);
    await btn(page, 'Garçon').click();
    await btn(page, 'Ajouter un poids').click();
    await page.locator('#weight-kg').fill('4,4');
    await btn(page, 'Enregistrer').click();
    check('Courbe de poids : pesée placée sur les courbes OMS', (await page.locator('.baby-dot').count()) === 1 && (await page.locator('.who-line').count()) === 5);
    await ctx.close();
  }

  // --- Nuit à cheval sur minuit : 23:23 → 05:25 = 6 h 02, total du jour de minuit à minuit ---
  {
    const { ctx, page } = await phone(browser, 'petit-android', URL, errors);
    // La nuit d'avant-hier à hier (toujours passée, quelle que soit l'heure du test), et une sieste hier.
    const [night, nap] = await page.evaluate(() => {
      const d = (days, h, m) => { const x = new Date(); x.setDate(x.getDate() + days); x.setHours(h, m, 0, 0); return x.getTime(); };
      return [{ at: d(-2, 23, 23), endAt: d(-1, 5, 25) }, { at: d(-1, 14, 0), endAt: d(-1, 15, 30) }];
    });
    await seed(page, [{ kind: 'sleep', id: 'nuit', ...night }, { kind: 'sleep', id: 'sieste', ...nap }]);
    await openTab(page, 'Dodo');
    await page.getByRole('button', { name: /^Hier/ }).click();
    const text = (loc) => loc.innerText().then((t) => t.replace(/\s+/g, ' ').trim());
    const rows = await page.locator('.sleep-row').all();
    check('Nuit 23:23 → 05:25 : la ligne garde 6 h 02 et dit « compté ce jour : 5 h 25, après minuit »', rows.length === 2 && (await text(rows[1])) === 'la veille 23:23 → 05:25 6 h 02 compté ce jour : 5 h 25, après minuit', await text(rows[1]));
    check('Hier : total de minuit à minuit = 5 h 25 + sieste 1 h 30 = 6h55', /6h55 2 dodos/.test(await text(page.locator('.bilan-dodo'))), await text(page.locator('.bilan-dodo')));
    check('Hier : page sans défilement', await noPageScroll(page));
    await page.screenshot({ path: 'e2e/shots/nuit-minuit.png' });
    const days = page.locator('.strip-day');
    await days.nth((await days.count()) - 3).click();
    const row = await text(page.locator('.sleep-row').first());
    check('Avant-hier : la même nuit, « compté ce jour : 37 min, avant minuit »', row === '23:23 → 05:25 le lendemain 6 h 02 compté ce jour : 37 min, avant minuit', row);
    check('Avant-hier : total de minuit à minuit = 37min', /37min 1 dodo/.test(await text(page.locator('.bilan-dodo'))), await text(page.locator('.bilan-dodo')));
    await ctx.close();
  }

  // --- Petit mot du jour : il tombe du logo -------------------------------------
  {
    const { ctx, page } = await phone(browser, 'petit-android', URL, errors);
    const drop = page.locator('.drop');
    const brand = page.locator('.topbar-brand');
    // Les robots de test ne le reçoivent pas tout seul : toucher le logo en fait tomber un.
    await page.waitForTimeout(1200);
    check('Petit mot : rien ne tombe tout seul pendant les tests', (await drop.count()) === 0);
    await brand.click();
    const first = await drop.innerText();
    check('Petit mot : toucher le logo en fait tomber un', first.trim().length > 10, first);
    check('Petit mot : posé par-dessus, la page ne bouge pas', await noPageScroll(page));
    await drop.click();
    await drop.waitFor({ state: 'detached' });
    await brand.click();
    check('Petit mot : le toucher le fait partir, le suivant est différent', (await drop.innerText()) !== first);
    // Un vrai téléphone : le mot du jour tombe à l'ouverture, une seule fois.
    await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.evaluate(() => localStorage.removeItem('nous3-petit-mot'));
    await page.reload();
    await drop.waitFor({ timeout: 3000 });
    check('Petit mot : il tombe à la première ouverture du jour', (await drop.innerText()).trim().length > 10);
    await page.screenshot({ path: 'e2e/shots/petit-mot.png' });
    await page.reload();
    await page.locator('.tabs').waitFor();
    await page.waitForTimeout(1500);
    check('Petit mot : une seule fois par jour', (await drop.count()) === 0);
    await setSettings(page, { drops: false });
    await brand.click();
    await page.waitForTimeout(300);
    check('Petit mot : désactivé dans les réglages, plus rien', (await drop.count()) === 0);
    await ctx.close();
  }

  // --- Lien d'invitation ouvert sur un téléphone sans partage --------------------
  {
    const { ctx, page } = await phone(browser, 'pixel', `${URL}#rejoindre=k7qm2xrphw4d`, errors);
    const join = page.getByRole('dialog', { name: 'Carnet partagé' });
    check('Lien d’invitation : propose de rejoindre', (await join.isVisible()) && (await join.innerText()).includes('K7QM-2XRP-HW4D'));
    await btn(page, 'Plus tard').click();
    check('Lien d’invitation : « Plus tard » nettoie l’adresse', !(await page.evaluate(() => location.hash)));
    await ctx.close();
  }

  await browser.close();
  check('Aucune erreur JavaScript', errors.length === 0, errors.join(' / '));
  print();
})();
