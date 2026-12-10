// PennyPeak service worker. Its only job is to show a friendly offline screen when a page
// cannot load. It never stores the app's pages, scripts, styles or API answers, so every
// update that is deployed shows up straight away. See docs/adr/041-installable-app.md.

// Bump the version only when offline.html changes; the old copy is then deleted.
const CACHE = 'pennypeak-offline-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      // Starts the page request while the worker wakes up, so pages are not slowed down.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  // Only page loads are handled. Scripts, styles, pictures and API calls are not touched at
  // all: the browser fetches them from the network exactly as it would without this worker.
  if (event.request.mode !== 'navigate') return;

  event.respondWith(
    (async () => {
      try {
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        return await fetch(event.request);
      } catch {
        const offline = await caches.match(OFFLINE_URL, { cacheName: CACHE });
        return offline ?? Response.error();
      }
    })(),
  );
});
