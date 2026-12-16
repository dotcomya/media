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
  check(`${name} : ligne « dort… » dans la liste`, (await page.locator('.log-sleep').first().innerText()).includes('dort'));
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
  check(`${name} : réveil reculé de 5 min → « 45 min → HH:MM »`, /45 min → \d\d:\d\d/.test(row), row);
  // Corriger dans la fiche : endormie 15 min plus tôt.
  await page.locator('.log-sleep').first().click();
  await page.getByRole('dialog').getByRole('button', { name: '−15 min' }).first().click();
  check(`${name} : la fiche montre la nouvelle durée`, (await page.getByRole('dialog').innerText()).includes('Durée : 1 h.'));
  await btn(page, 'Enregistrer').click();
  const sleep = (await items(page)).find((i) => i.kind === 'sleep');
  check(`${name} : dodo corrigé (1 h)`, sleep && Math.round((sleep.endAt - sleep.at) / MIN) === 60);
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
    await page.waitForTimeout(300);
    check(`${kind} : pas de raccourci iPhone ni de guide`, (await links(page)).length === 0 && (await page.getByRole('dialog').count()) === 0);
    await page.locator('.head-alarm').click();
    const info = page.getByRole('dialog', { name: /Prochain repas à/ });
    const infoText = await info.innerText();
    check(`${kind} : ⏰ explique le minuteur Android`, /Ok Google, minuteur de 2 heures 30/.test(infoText) && /Horloge/.test(infoText), infoText.split('\n')[0]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `e2e/shots/${kind}-reveil.png` });
    await btn(page, 'OK').click();
    // Installation en un appui (Chrome a proposé l'installation).
    await offerInstall(page);
    await btn(page, 'Réglages').click();
    check(`${kind} : pas de réglage « Raccourcis » sur Android`, (await page.getByRole('button', { name: 'Revoir le guide du raccourci' }).count()) === 0);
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
