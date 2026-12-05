/* =====================================================================
   DRAGON-SLAYER | service worker
   The game opens without internet:
   - index.html: network first, so a new version arrives as soon as you are online.
     With no answer within 3.5 s (no signal, or Wi-Fi without internet) the saved copy opens.
   - Firebase SDK files (gstatic): cached once, then served from the phone. The URL carries
     the version, so the copy never goes stale. With the SDK on the phone, a signed-in player
     stays signed in while offline.
   - Other files of the game (icons, manifest, locales): served from the phone, refreshed in
     the background.
   - Firebase data (Firestore, Realtime Database, sign-in) is never cached: it goes straight
     to the network, and the game's offline mode handles it when there is none.
   ===================================================================== */
const VER = 'ds-sw-v9-offline-1';
const SDK_VER = '10.12.2';
const BASE = new URL(self.registration.scope);
const PAGE = new URL('index.html', BASE).href;
const CORE = ['index.html', 'manifest.json', 'ds-icon-192.png', 'ds-icon-512.png', 'ds-apple-touch-icon.png', 'locales/en.json', 'locales/id.json'];
const SDK = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js', 'firebase-database.js', 'firebase-functions.js']
  .map(f => 'https://www.gstatic.com/firebasejs/' + SDK_VER + '/' + f);
const PAGE_WAIT = 3500;

const keep = (c, url, res) => { if (res && res.ok && res.status === 200) return c.put(url, res.clone()).catch(() => {}); };

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VER);
    /* each file on its own: a missing icon must not stop the page from being saved.
       The default HTTP cache is used, so the page the player just opened is not downloaded twice. */
    await Promise.all(CORE.map(p => { const u = new URL(p, BASE).href; return fetch(u).then(r => keep(c, u, r)).catch(() => {}); }));
    await Promise.all(SDK.map(u => fetch(u, { mode: 'cors', credentials: 'omit' }).then(r => keep(c, u, r)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    /* only this game's old caches; other sites on the same domain keep theirs */
    for (const k of await caches.keys()) if (k !== VER && /dragon|slayer|^ds[-_]/i.test(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function page(e) {
  const req = e.request, c = await caches.open(VER);
  const u = new URL(req.url), isIndex = u.pathname === BASE.pathname || u.pathname === new URL(PAGE).pathname;
  const key = isIndex ? PAGE : req.url;
  const net = fetch(req).then(res => { if (res.ok && /html/.test(res.headers.get('content-type') || '')) keep(c, key, res); return res; });
  e.waitUntil(net.catch(() => {}));                                  /* a late answer still refreshes the saved copy */
  const saved = (await c.match(key)) || (await c.match(req, { ignoreSearch: true })) || (isIndex ? null : await c.match(PAGE));
  if (!saved) return net.catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#070405;color:#f3ead7;font:16px sans-serif;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><p>Dragon Slayer needs the internet once to be saved on this phone.<br>Buka sekali saat online supaya game tersimpan di HP ini.</p>', { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  return new Promise(done => { let over = false; const end = r => { if (!over) { over = true; clearTimeout(t); done(r); } };
    const t = setTimeout(() => end(saved), PAGE_WAIT);
    net.then(r => end(r.ok ? r : saved), () => end(saved)); });
}

async function sdk(req) {
  const c = await caches.open(VER), hit = await c.match(req.url);
  if (hit) return hit;
  const res = await fetch(req); keep(c, req.url, res); return res;
}

async function file(e) {
  const req = e.request, c = await caches.open(VER), hit = await c.match(req);
  const net = fetch(req).then(res => { keep(c, req.url, res); return res; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0) { e.respondWith(sdk(req)); return; }
  if (u.origin !== self.location.origin || req.url.indexOf(BASE.href) !== 0) return;      /* connection checks, Firebase data, other sites */
  if (/service-worker\.js$/.test(u.pathname)) return;
  if (req.mode === 'navigate') { e.respondWith(page(e)); return; }
  e.respondWith(file(e));
});
