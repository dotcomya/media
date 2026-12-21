// Service worker de Nous 3. Ce fichier est un modèle : au build, vite.config.ts
// y injecte la version et la liste des fichiers de l'app (marqueurs en majuscules ci-dessous).
const CACHE = 'veilleuse-e8df40e3f617';
const PRECACHE = ["./","assets/index-BVHGl7XV.js","assets/index-B1dK8ae2.css","icons/apple-touch-icon.png","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","manifest.webmanifest"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((path) => new URL(path, self.location).href)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Page : réseau d'abord, pour qu'une nouvelle version s'affiche dès l'ouverture.
// Hors ligne, ou si le réseau ne répond pas en 3 s, on sert la copie préchargée.
const NETWORK_TIMEOUT_MS = 3000;

function fromNetwork(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(reject, NETWORK_TIMEOUT_MS);
    fetch(request).then((response) => {
      clearTimeout(timer);
      response.ok ? resolve(response) : reject(response);
    }, reject);
  });
}

// Le reste (scripts, styles, icônes, aux noms versionnés) : cache d'abord.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const shell = new URL('./', self.location).href;
    event.respondWith(fromNetwork(request).catch(() => caches.match(shell).then((cached) => cached || fetch(request))));
    return;
  }
  event.respondWith(caches.match(request, { ignoreSearch: true }).then((cached) => cached || fetch(request)));
});

// Rappel envoyé par le serveur (fonction nous3-rappels) : notification, même app fermée.
self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'Nous 3', {
      body: message.body || '',
      tag: message.tag || 'nous3',
      renotify: true,
      icon: new URL('icons/icon-192.png', self.registration.scope).href,
      vibrate: [300, 150, 300, 150, 600],
      data: { url: self.registration.scope },
    }),
  );
});

// Toucher la notification ouvre l'app (ou la ramène au premier plan).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope));
      return open ? open.focus() : self.clients.openWindow(event.notification.data?.url || './');
    }),
  );
});
