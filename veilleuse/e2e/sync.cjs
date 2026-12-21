// Maman (iPhone) et papa (Pixel 11 Pro) partagent le carnet : invitation par lien, saisies,
// dodos et pesées dans les deux sens. Contre le faux serveur (e2e/mock-supabase.cjs).
// Usage : VITE_SYNC_URL=http://localhost:54321 VITE_SYNC_KEY=test-key npx vite build --outDir dist-sync-test
//         node e2e/mock-supabase.cjs &  npx vite preview --outDir dist-sync-test --port 4174 &
//         NODE_PATH=$(npm root -g) node e2e/sync.cjs
const { chromium, report, phone, btn, tag, items, openTab, offerInstall, until } = require('./lib.cjs');

const dodoTab = (page) => page.getByRole('tab', { name: /^Dodo/ });

const URL = process.env.SYNC_URL || 'http://localhost:4174/';
const { check, print } = report();

/** Ouvre Réglages, « Vérifier le partage » (synchronise et compare au serveur), referme. Renvoie le verdict. */
async function syncNow(page) {
  await btn(page, 'Réglages').click();
  await btn(page, 'Vérifier le partage').click();
  const result = page.locator('.check-result');
  await page.waitForFunction(() => !/vérification…/.test(document.querySelector('.check-result')?.textContent || ''));
  const text = await result.innerText();
  await btn(page, 'Fermer').click();
  return text;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    // Maman, sur son iPhone : une tétée, un dodo, puis elle crée le partage et invite papa.
    const mom = (await phone(browser, 'iphone', URL, errors)).page;
    await tag(mom, 'Tétée').click();
    await btn(mom, 'Gauche').click();
    await mom.getByRole('button', { name: /^Valider/ }).click();
    if (await mom.getByRole('dialog').count()) await btn(mom, 'Plus tard').click(); // guide du raccourci
    // Endormie il y a 15 min : onglet Dodo, « Début », puis « S'endort ».
    await openTab(mom, 'Dodo');
    await mom.locator('.sleep-zone .sleep-when').click();
    await mom.getByRole('button', { name: '−15 min' }).click();
    await btn(mom, 'OK').click();
    await btn(mom, 'S’endort').click();
    await btn(mom, 'Réglages').click();
    await btn(mom, /^Créer un code de partage/).click();
    const code = (await mom.locator('.family-code').innerText()).trim();
    await btn(mom, /^QR code/).click();
    check('iPhone : QR code d’invitation affiché', await mom.locator('.invite-qr path').isVisible());
    await mom.screenshot({ path: 'e2e/shots/iphone-invitation.png' });
    await btn(mom, "Inviter l'autre parent").click();
    await mom.waitForTimeout(300);
    const message = await mom.evaluate(() => navigator.clipboard.readText());
    const link = (message.match(/https?:\/\/\S+/) || [])[0];
    check('iPhone : lien d’invitation prêt à envoyer', Boolean(link) && link.includes(`#rejoindre=${code}`), link);
    await btn(mom, 'Fermer').click();

    // Papa, sur son nouveau Pixel : il touche le lien reçu.
    const dadPhone = await phone(browser, 'pixel', link, errors);
    const dad = dadPhone.page;
    await offerInstall(dad);
    const join = dad.getByRole('dialog', { name: 'Carnet partagé' });
    check('Pixel : le lien propose de rejoindre', (await join.isVisible()) && (await join.innerText()).includes(code));
    await dad.screenshot({ path: 'e2e/shots/pixel-rejoindre.png' });
    await btn(dad, 'Rejoindre').click();
    check('Pixel : « C’est fait » + installer en un appui', (await join.innerText()).includes("C'est fait") && (await btn(dad, 'Installer Nous 3 sur ce téléphone').isVisible()));
    await btn(dad, 'Voir le carnet').click();
    check('Pixel : l’adresse ne garde pas l’invitation', !(await dad.evaluate(() => location.hash)));
    check('Pixel : reçoit la tétée (sein gauche) de maman', await until(async () => (await items(dad)).some((i) => i.tags?.includes('feed') && i.sides?.[0] === 'left')));
    check('Pixel : depuis les repas, l’onglet Dodo dit « dort · 15 min »', await until(async () => /dort · 1[56] min/.test(await dodoTab(dad).innerText())), await dodoTab(dad).innerText());
    await openTab(dad, 'Dodo');
    check('Pixel : voit le dodo en cours (chrono)', await until(async () => (await dad.locator('.sleep-zone.is-asleep [role=timer]').count()) === 1));
    check('Pixel : point vert « partagé »', (await dad.locator('.head-dot:not(.is-warn)').count()) === 1);

    // Papa réveille bébé et note un pipi depuis le Pixel → maman le voit.
    await btn(dad, 'Se réveille').click();
    await openTab(dad, 'Repas');
    await tag(dad, 'Pipi').click();
    await dad.getByRole('button', { name: /^Valider/ }).click();
    await dad.waitForTimeout(1500);
    await syncNow(mom);
    check('iPhone : reçoit le réveil noté sur le Pixel', await until(async () => {
      await syncNow(mom);
      return /éveil\s+\d/i.test(await mom.locator('.sleep-zone').innerText());
    }, 15_000));
    check('iPhone : reçoit le pipi noté sur le Pixel', (await items(mom)).some((i) => i.tags?.includes('pee')));

    // Maman lance un nouveau dodo → le Pixel le reçoit.
    await mom.waitForTimeout(5200);
    await mom.locator('.sleep-zone .sleep-when').click();
    await mom.getByRole('button', { name: '−15 min' }).click();
    await btn(mom, 'OK').click();
    await btn(mom, 'S’endort').click();
    await mom.waitForTimeout(1500);
    check('Pixel : reçoit le dodo lancé sur l’iPhone', await until(async () => {
      await syncNow(dad);
      // Papa est sur les repas : l'onglet Dodo le lui dit.
      return /dort ·/.test(await dodoTab(dad).innerText());
    }, 15_000));

    // Un troisième téléphone colle le lien entier dans « J'ai reçu un code ».
    const third = (await phone(browser, 'petit-android', URL, errors)).page;
    await btn(third, 'Réglages').click();
    await btn(third, "J'ai reçu un code").click();
    await third.locator('#family-code').fill(link);
    await btn(third, 'Rejoindre').click();
    await btn(third, 'Fermer').click();
    // « Vérifier le partage » : même code et mêmes lignes sur l'iPhone et le Pixel.
    await mom.waitForTimeout(1500);
    const momCheck = await syncNow(mom);
    const dadCheck = await syncNow(dad);
    const lines = (t) => (t.match(/à jour : (\d+) lignes/) || [])[1];
    check('« Vérifier le partage » : à jour, mêmes lignes sur les deux téléphones', lines(momCheck) && lines(momCheck) === lines(dadCheck), `${momCheck} / ${dadCheck}`);
    await btn(dad, 'Réglages').click();
    check('Le même code s’affiche sur le Pixel', (await dad.locator('.family-code').innerText()).trim() === code);
    await btn(dad, 'Fermer').click();
    check('Lien collé dans « J’ai reçu un code » : rejoint aussi', await until(async () => (await items(third)).some((i) => i.tags?.includes('pee'))));
    await dad.screenshot({ path: 'e2e/shots/pixel-partage.png' });
  } catch (e) {
    check('Scénario complet', false, e.stack);
  }
  await browser.close();
  check('Aucune erreur JavaScript', errors.length === 0, errors.join(' / '));
  print();
})();
