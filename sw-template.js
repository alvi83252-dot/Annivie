/* Annivie service worker. The build replaces __VERSION__ and __PRECACHE__. */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE = `annivie-shell-${VERSION}`;
const INDEX = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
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

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: try the network, fall back to the cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(INDEX, copy)).catch(() => undefined);
          return response;
        })
        .catch(() =>
          caches
            .match(INDEX, { ignoreVary: true })
            .then((cached) => cached || caches.match(request, { ignoreVary: true })),
        ),
    );
    return;
  }

  // Built assets: cache-first, then remember anything new that is fetched.
  // ignoreVary is needed because the page loads its script and stylesheet with
  // `crossorigin`, which adds an Origin header; the precached copy has none.
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (cached) =>
        cached ||
        fetch(request)
          .then((response) => {
            if (response.ok && response.type === 'basic') {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => new Response('', { status: 504, statusText: 'Offline' })),
    ),
  );
});
