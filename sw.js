// ICSC Pocket V1.6.0.4.2: cache public static assets only, never the ledger or PIN.
const CACHE = 'icsc-pocket-static-v16042-' + self.registration.scope;
const ROOT = new URL(self.registration.scope);
const OFFLINE = new URL('offline.html', ROOT).href;
const ASSETS = ['offline.html','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'].map(p => new URL(p === 'offline.html' ? p : p + '?v=16042', ROOT).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('icsc-pocket-static-') && name.endsWith('-' + self.registration.scope) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== ROOT.origin || !url.href.startsWith(ROOT.href)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req, {cache:'no-cache'}).catch(async () => (await caches.match(OFFLINE,{cacheName:CACHE})) || Response.error()));
    return;
  }
  if (ASSETS.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req)));
  }
  // Manifest, HTML, CDN dependencies, and API requests are not stored in CacheStorage.
});
