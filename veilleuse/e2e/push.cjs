// Rappels : activer sur le Pixel et sur l'iPhone installé, essai, puis une vraie notification
// remise à l'app par Chrome (protocole DevTools). Contre le faux serveur (e2e/mock-supabase.cjs),
// sur la version de test (dist-sync-test, servie en 4174), service worker actif.
const { chromium, PHONES, report, btn } = require('./lib.cjs');

const URL = process.env.SYNC_URL || 'http://localhost:4174/';
const { check, print } = report();

/** Le navigateur ne peut pas joindre de vrai service de notification ici : abonnement simulé. */
const fakePushManager = (endpoint) => {
  window.__sub = null;
  PushManager.prototype.subscribe = async function (options) {
    window.__sub = {
      endpoint,
      options: { applicationServerKey: new Uint8Array(options.applicationServerKey).buffer },
      toJSON() {
        return { endpoint, keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };
      },
      async unsubscribe() {
        window.__sub = null;
        return true;
      },
    };
    return window.__sub;
  };
  PushManager.prototype.getSubscription = async () => window.__sub;
};

async function open(browser, kind, endpoint, installed = false) {
  const ctx = await browser.newContext({ ...PHONES[kind], isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  await ctx.grantPermissions(['notifications'], { origin: new globalThis.URL(URL).origin });
  const page = await ctx.newPage();
  await page.addInitScript(fakePushManager, endpoint);
  if (installed) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  await page.goto(URL);
  await page.locator('.composer').waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  return { ctx, page };
}

const calls = async () => (await fetch('http://localhost:54321/__rappels')).json();

(async () => {
  // Chromium complet (pas le mode « headless shell », qui refuse toute notification).
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    // iPhone dans Safari (pas installé) : on explique qu'il faut l'installer.
    {
      const { ctx, page } = await open(browser, 'iphone', 'https://web.push.apple.com/iphone');
      await btn(page, 'Réglages').click();
      await btn(page, 'Créer un code de partage').click();
      check('iPhone dans Safari : « installez d’abord l’app »', /n'arrivent qu'à l'app installée/.test(await page.locator('.sheet').innerText()));
      await ctx.close();
    }

    // Pixel : activer, essai, puis une notification remise par Chrome.
    const { ctx, page } = await open(browser, 'pixel', 'https://fcm.googleapis.com/fcm/send/pixel');
    await btn(page, 'Réglages').click();
    await btn(page, 'Créer un code de partage').click();
    const family = (await page.locator('.family-code').innerText()).trim();
    await btn(page, 'Activer les rappels sur ce téléphone').click();
    await page.getByRole('button', { name: "Envoyer une notification d'essai" }).waitFor();
    const subscribed = (await calls()).find((c) => c.action === 'abonner' && c.family === family);
    check('Pixel : abonné auprès du serveur, avec son carnet', subscribed?.subscription?.endpoint === 'https://fcm.googleapis.com/fcm/send/pixel');
    await page.screenshot({ path: 'e2e/shots/pixel-rappels.png' });
    await btn(page, "Envoyer une notification d'essai").click();
    await page.waitForTimeout(300);
    check('Pixel : essai demandé pour ce téléphone seulement', (await calls()).some((c) => c.action === 'essai' && c.endpoint === 'https://fcm.googleapis.com/fcm/send/pixel'));
    check('Pixel : « Essai envoyé »', /Essai envoyé/.test(await page.locator('.toast').innerText()));
    await btn(page, 'Fermer').click();

    // Chrome remet un message au service worker, comme le ferait le vrai service de notification.
    const cdp = await ctx.newCDPSession(page);
    const registration = new Promise((resolve) =>
      cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => registrations[0] && resolve(registrations[0])),
    );
    await cdp.send('ServiceWorker.enable');
    const { registrationId, scopeURL } = await registration;
    await cdp.send('ServiceWorker.deliverPushMessage', {
      origin: new globalThis.URL(scopeURL).origin,
      registrationId,
      data: JSON.stringify({ title: "Lou : c'est l'heure du repas", body: 'Dernier repas à 01:42.', tag: 'repas' }),
    });
    await page.waitForTimeout(800);
    const shown = await page.evaluate(async () =>
      (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => ({ title: n.title, body: n.body, tag: n.tag })),
    );
    check('Notification affichée par l’app', shown.some((n) => n.title === "Lou : c'est l'heure du repas" && n.tag === 'repas'), JSON.stringify(shown));

    // Le ⏰ d'Android annonce la notification.
    await page.locator('.composer .tag-btn', { hasText: 'Tétée' }).click();
    await page.getByRole('button', { name: /^Valider/ }).click();
    await page.locator('.head-alarm').click();
    check('Android : ⏰ annonce la notification', /une notification arrivera aussi à/.test(await page.getByRole('dialog').innerText()));
    await btn(page, 'OK').click();

    // Désactiver.
    await btn(page, 'Réglages').click();
    await btn(page, 'Désactiver les rappels ici').click();
    await page.waitForTimeout(300);
    check('Pixel : désabonné', (await calls()).some((c) => c.action === 'desabonner' && c.endpoint === 'https://fcm.googleapis.com/fcm/send/pixel'));
    await ctx.close();

    // iPhone installé sur l'écran d'accueil : même parcours.
    {
      const { ctx, page } = await open(browser, 'iphone', 'https://web.push.apple.com/iphone', true);
      await btn(page, 'Réglages').click();
      await btn(page, 'Créer un code de partage').click();
      await btn(page, 'Activer les rappels sur ce téléphone').click();
      await page.getByRole('button', { name: "Envoyer une notification d'essai" }).waitFor();
      check('iPhone installé : abonné auprès du serveur', (await calls()).some((c) => c.action === 'abonner' && c.subscription?.endpoint === 'https://web.push.apple.com/iphone'));
      await ctx.close();
    }
  } catch (e) {
    check('Scénario complet', false, e.stack);
  }
  await browser.close();
  print();
})();
