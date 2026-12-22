// ICSC Pocket V1.6.8.11 — public static assets only; no ledger or PIN caching.
const CACHE = 'icsc-pocket-static-v16811-' + self.registration.scope;
const ROOT = new URL(self.registration.scope);
const OFFLINE = new URL('offline.html', ROOT).href;
const ASSETS = ['offline.html','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'].map(p => new URL(p === 'offline.html' ? p : p + '?v=16042', ROOT).href);
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    // Do not block activation just because one optional icon cannot be fetched.
    const c=await caches.open(CACHE);
    await Promise.allSettled(ASSETS.map(async url=>{
      const r=await fetch(url,{cache:'reload'});
      if(r.ok)await c.put(url,r);
    }));
    await self.skipWaiting();
  })());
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
    event.respondWith((async()=>{
      // Preserve HTTP status responses (e.g. deployment 404/500); do not label them offline.
      try{return await fetch(req,{cache:'no-store'});}
      catch(first){
        // Retry once with an explicit request for the same URL, not a cached ledger.
        try{return await fetch(req.url,{cache:'reload',credentials:'same-origin',redirect:'follow'});}
        catch(second){
          const page=await caches.match(OFFLINE,{cacheName:CACHE});
          return page||new Response('Aplikasi belum dapat dijangkau. Coba buka kembali setelah koneksi ke server pulih.',{status:503,headers:{'Content-Type':'text/plain;charset=UTF-8','Cache-Control':'no-store'}});
        }
      }
    })());
    return;
  }
  if (ASSETS.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req)));
  }
  // HTML app, manifest, API and external dependencies are never cached here.
});
