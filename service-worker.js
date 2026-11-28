/* =====================================================================
   SAM & SYA: DRAGON SLAYER · service worker
   Scope: /dragon-slayer/ (the folder this file sits in).

   What it caches
     core    : the game page, manifest, offline page, icons
               (the whole game is one index.html)
     static  : Google Fonts and the Firebase SDK files from www.gstatic.com
               (versioned URLs that never change)
   What it never touches
     Firestore, Firebase Auth, Realtime Database (multiplayer), Cloud
     Functions, payments, any POST request, any other site. Those go
     straight to the network as if there were no service worker.
     Player progress lives in localStorage / IndexedDB / Firestore; the
     service worker does not read or write any of it.

   Updates: the game page is fetched from the network first, so a new
   upload reaches players at once; the cached copy is used only offline
   or when the network is very slow.
   ===================================================================== */
const VERSION = '2026-11-29a';
const PREFIX = 'dragon-slayer-';
const CORE = PREFIX + 'core-' + VERSION;
const STATIC = PREFIX + 'static-v1';
const BASE = new URL('./', self.location).pathname;            /* "/dragon-slayer/" on GitHub Pages */
const PAGE = BASE + 'index.html';
const OFFLINE = BASE + 'offline.html';
const CORE_FILES = ['', 'index.html', 'manifest.json', 'offline.html',
  'ds-icon-192.png', 'ds-icon-512.png', 'ds-icon-maskable-192.png', 'ds-icon-maskable-512.png', 'ds-apple-touch-icon.png'].map(f => BASE + f);
const STATIC_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const isFirebaseSdk = u => u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');
const NET_TIMEOUT = 7000;

self.addEventListener('install', ev => {
  ev.waitUntil((async () => {
    const c = await caches.open(CORE);
    /* one by one, so a single missing file never blocks the install */
    await Promise.all(CORE_FILES.map(u => fetch(u, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CORE && k !== STATIC) await caches.delete(k);   /* also removes the old "dragon-slayer-v3" */
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch (e) {} }
    await self.clients.claim();
  })());
});

const okToStore = r => r && r.ok && (r.type === 'basic' || r.type === 'cors') && !(r.headers.get('Cache-Control') || '').includes('no-store');

async function trim(name, max) { const c = await caches.open(name), keys = await c.keys(); for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]); }

/* the game page: network first, cached copy if offline or slow, offline page as the last resort */
async function page(ev) {
  const c = await caches.open(CORE);
  try {
    const net = (async () => { const pre = ev.preloadResponse ? await ev.preloadResponse : null; return pre || fetch(ev.request, { cache: 'no-cache' }); })();
    const timeout = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), NET_TIMEOUT));
    const r = await Promise.race([net, timeout]);
    if (okToStore(r)) { const copy = r.clone(); ev.waitUntil(c.put(PAGE, copy)); }
    return r;
  } catch (e) {
    return (await c.match(PAGE)) || (await c.match(BASE)) || (await c.match(OFFLINE)) || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

/* files of the game folder: answer from the cache at once, refresh it in the background */
async function staleWhileRevalidate(ev, name) {
  const c = await caches.open(name), hit = await c.match(ev.request);
  const fresh = fetch(ev.request).then(r => { if (okToStore(r)) c.put(ev.request, r.clone()); return r; }).catch(() => null);
  if (hit) { ev.waitUntil(fresh); return hit; }
  return (await fresh) || new Response('', { status: 504 });
}

/* versioned third-party files (Firebase SDK, font files): cache first */
async function cacheFirst(ev) {
  const c = await caches.open(STATIC), hit = await c.match(ev.request); if (hit) return hit;
  const r = await fetch(ev.request); if (okToStore(r)) { c.put(ev.request, r.clone()); ev.waitUntil(trim(STATIC, 80)); } return r;
}

self.addEventListener('fetch', ev => {
  const req = ev.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (!u.pathname.startsWith(BASE)) return;                                   /* other projects on the same domain */
    if (req.mode === 'navigate' || u.pathname === BASE || u.pathname === PAGE) { ev.respondWith(page(ev)); return; }
    if (u.pathname.endsWith('service-worker.js') || u.pathname.endsWith('/sw.js')) return;
    ev.respondWith(staleWhileRevalidate(ev, CORE)); return;
  }
  if (isFirebaseSdk(u) || u.hostname === 'fonts.gstatic.com') { ev.respondWith(cacheFirst(ev)); return; }
  if (STATIC_HOSTS.includes(u.hostname)) { ev.respondWith(staleWhileRevalidate(ev, STATIC)); return; }
  /* everything else (Firestore, Auth, multiplayer, functions, payments): not intercepted */
});

self.addEventListener('message', ev => { if (ev.data === 'skipWaiting') self.skipWaiting(); });
