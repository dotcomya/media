// Un téléphone à la fois : dodo en un appui, réveil selon le téléphone (iPhone / Android),
// installation sur Android, lien d'invitation, et mise en page sans défilement.
// Usage : npm run build && npx vite preview --port 4173 &  puis  NODE_PATH=$(npm root -g) node e2e/app.cjs
const { chromium, report, phone, btn, tag, links, noPageScroll, items, patchItem, setSettings, offerInstall } = require('./lib.cjs');

const URL = process.env.APP_URL || 'http://localhost:4173/';
const MIN = 60_000;
const { check, print } = report();

async function sleepFlow(page, name) {
  const bar = page.locator('.sleepbar');
  check(`${name} : barre dodo, « S’endort »`, (await bar.innerText()).includes('Éveil') && (await btn(page, 'S’endort').isVisible()));
  await btn(page, 'S’endort').click();
  check(`${name} : un appui → dodo en cours`, (await bar.getAttribute('class')).includes('is-asleep') && (await btn(page, 'Se réveille').isVisible()));
  check(`${name} : ligne « Dort… » dans la liste`, (await page.locator('.log-sleep').first().innerText()).includes('Dort'));
  const gap = await page.evaluate(() => document.querySelector('.composer').getBoundingClientRect().top - document.querySelector('.sleepbar').getBoundingClientRect().bottom);
  check(`${name} : barre dodo détachée des boutons`, gap >= 10, `${gap}px`);
  // Appui tardif : « il y a 10 min ».
  check(`${name} : « Il y a 5 · 10 · 15 · 30 min » après l’appui`, (await page.locator('.sleep-shift .chip-mini').count()) === 4);
  check(`${name} : page sans défilement avec les décalages`, await noPageScroll(page));
  await page.screenshot({ path: `e2e/shots/${name}-il-y-a.png` });
  await btn(page, '10 min').click();
  let started = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : endormissement reculé de 10 min`, Math.abs(Date.now() - started.at - 10 * MIN) < 15_000 && /Dodo · 10 min/.test(await bar.innerText()));
  await btn(page, '10 min').click();
  started = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : retoucher « 10 min » revient à l’heure de l’appui`, Date.now() - started.at < 15_000);
  // 50 minutes plus tard (app rouverte).
  await patchItem(page, (i) => i.kind === 'sleep', { at: Date.now() - 50 * 60_000 });
  check(`${name} : « Dodo · 50 min » après réouverture`, /Dodo · 50 min/.test(await page.locator('.sleepbar').innerText()), await page.locator('.sleepbar strong').innerText());
  await page.waitForTimeout(5200); // laisse partir le message précédent
  await btn(page, 'Se réveille').click();
  const toast = await page.locator('.toast').innerText();
  check(`${name} : un appui → réveil noté`, /Réveil à .* 50 min de dodo/.test(toast), toast.replace(/\s+/g, ' '));
  const barText = (await page.locator('.sleepbar').innerText()).replace(/\s+/g, ' ');
  // Le total du jour ne compte que depuis minuit (test lancé de nuit : moins de 50 min).
  check(`${name} : « Éveil » et dodo du jour`, /Éveil · 0 min/.test(barText) && /de dodo aujourd'hui/.test(barText), barText);
  // Réveillé 5 min avant l'appui.
  await btn(page, '5 min').click();
  const row = (await page.locator('.log-sleep').first().innerText()).replace(/\s+/g, ' ');
  check(`${name} : réveil reculé de 5 min → « Dodo · 45 min jusqu'à HH:MM »`, /Dodo · 45 min\s*jusqu'à \d\d:\d\d/.test(row), row);
  // Fiche : deux cartes, on corrige l'endormissement (choisi d'office), puis le réveil.
  await page.locator('.log-sleep').first().click();
  const sheet = page.getByRole('dialog', { name: 'Dodo' });
  check(`${name} : fiche compacte, « Corriger l’endormissement »`, (await sheet.locator('.sleep-edge').count()) === 2 && /Corriger l’endormissement/.test(await sheet.innerText()) && (await sheet.locator('.chip-mini').count()) === 5);
  await sheet.getByRole('button', { name: '−15 min' }).click();
  check(`${name} : durée mise à jour (1 h)`, (await sheet.locator('.sleep-edges-duration').innerText()).startsWith('1 h'));
  await sheet.getByRole('button', { name: /Se réveille/ }).click();
  check(`${name} : carte « Se réveille » choisie → « Corriger le réveil »`, /Corriger le réveil/.test(await sheet.innerText()) && (await sheet.getByRole('button', { name: /Se réveille/ }).getAttribute('aria-pressed')) === 'true');
  await sheet.getByRole('button', { name: '−5 min' }).click();
  check(`${name} : réveil corrigé (55 min)`, (await sheet.locator('.sleep-edges-duration').innerText()).startsWith('55 min'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `e2e/shots/${name}-fiche-dodo.png` });
  await btn(page, 'Enregistrer').click();
  const sleep = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : dodo enregistré (55 min)`, sleep && Math.round((sleep.endAt - sleep.at) / MIN) === 55);
  // L'heure exacte, par le sélecteur natif.
  await page.locator('.log-sleep').first().click();
  const startClock = await page.evaluate((at) => { const d = new Date(at - 10 * 60_000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }, sleep.at);
  await page.getByLabel('Heure exacte').fill(startClock);
  check(`${name} : « Heure… » règle l’heure exacte`, (await page.locator('.sleep-edge').first().innerText()).includes(startClock), startClock);
  await btn(page, 'Fermer').click();
  // Deux appuis coup sur coup : pas de dodo de 0 min.
  await page.waitForTimeout(5200);
  const before = (await items(page)).filter((i) => i.kind === 'sleep').length;
  await btn(page, 'S’endort').click();
  await btn(page, 'Se réveille').click();
  check(`${name} : « Se réveille » aussitôt → dodo annulé, pas de ligne à 0 min`, (await items(page)).filter((i) => i.kind === 'sleep').length === before && /Dodo annulé/.test(await page.locator('.toast').innerText()));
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
    await page.locator('.composer').waitFor();
    check(`${kind} : idem si Chrome recharge la page`, (await page.getByRole('dialog', { name: 'Créer le réveil' }).innerText()).includes('Étape 1 sur 3'));
    await btn(page, 'Plus tard').click();
    check(`${kind} : ⏰ rouvre le guide tant que l’appli manque`, (await page.locator('button.head-alarm').count()) === 1);
    // Installation en un appui (Chrome a proposé l'installation).
    await offerInstall(page);
    await btn(page, 'Réglages').click();
    check(`${kind} : réglage du réveil propre à Android`, (await page.getByRole('button', { name: 'Réinstaller le réveil (guide)' }).isVisible()) && (await page.getByRole('button', { name: 'Revoir le guide du raccourci' }).count()) === 0);
    await btn(page, 'Installer Nous 3 sur ce téléphone').click();
    check(`${kind} : « Installer » ouvre l'installation de Chrome`, await page.evaluate(() => window.__installPrompted === true));
    await btn(page, 'Fermer').click();
    check(`${kind} : page sans défilement`, await noPageScroll(page));
    await ctx.close();
  }

  // --- Non-régression : guide iPhone, chrono, 7 jours avec dodo, courbe de poids ----
  {
    const { ctx, page } = await phone(browser, 'iphone', URL, errors);
    // Un dodo hier après-midi, pour la vue 7 jours.
    await btn(page, 'S’endort').click();
    await btn(page, '10 min').click();
    await page.waitForTimeout(5200);
    await btn(page, 'Se réveille').click();
    const yesterday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(14, 0, 0, 0); return d.getTime(); });
    await patchItem(page, (i) => i.kind === 'sleep', { at: yesterday, endAt: yesterday + 90 * 60_000 });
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
