// Bump CACHE_NAME on every deploy — this is part of the release checklist
// so active clients evict stale static caches on activate.
const CACHE_NAME = 'wallxerp-static-v1';

// '/index.html' is deliberately excluded: hosts that 308-redirect /index.html -> /
// store a redirected response in cache.addAll, which throws when replayed in respondWith.
const PRECACHE = [
  '/',
  '/manifest.json',
  '/logo.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
];

const CACHEABLE_ASSET_RE = /^\/(assets|images|images-optimized)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Bypass all API traffic (same-origin /api/v1 and cross-origin Railway /api/v1)
  if (url.pathname.startsWith('/api')) return;

  // Network-first for navigations; fall back to cached '/' shell on network error or !res.ok
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          if (res && res.ok) return res;
          return (await caches.match('/')) || res;
        } catch {
          return (await caches.match('/')) || Response.error();
        }
      })(),
    );
    return;
  }

  // Cache-first only for same-origin static bundles, images, and precached shell assets
  const isCacheableStatic =
    url.origin === self.location.origin &&
    (CACHEABLE_ASSET_RE.test(url.pathname) || PRECACHE.includes(url.pathname));

  if (!isCacheableStatic) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      const res = await fetch(request);
      if (res && res.ok && res.status !== 206 && res.type === 'basic') {
        const clone = res.clone();
        event.waitUntil(
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, clone))
            .catch(() => {}),
        );
      }
      return res;
    })(),
  );
});
