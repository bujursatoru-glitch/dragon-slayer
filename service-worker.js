/* =====================================================================
   DRAGON-SLAYER | service worker: the game opens without internet
   Put this file next to index.html (for example /dragon-slayer/service-worker.js).
   The game already registers it from that folder.
   - The game page is kept in the phone's cache after the first visit online.
   - Online: the page always comes from the network first (updates arrive at once),
     and the cached copy is refreshed. No signal (or more than 4 s): the cached copy opens.
   - Icons and the manifest are served from the cache and refreshed in the background.
   - Firebase SDK files (versioned URLs) are cached once, so the next start is faster.
   - Everything else that goes to Google (sign-in, Firestore, Realtime Database) is never
     touched: online play, accounts and the leaderboard work exactly as before.
   ===================================================================== */
const VERSION = 'ds-game-v2026-12-10c';
const SHELL = ['./', './index.html', './manifest.json', './ds-icon-192.png', './ds-icon-512.png', './ds-apple-touch-icon.png'];
const NET_WAIT = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('ds-game-') === 0 && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.t === 'skipWaiting') self.skipWaiting();
  /* the page asks to store itself (the "Prepare offline" button in Settings) */
  if (d.t === 'cachePage' && d.url) e.waitUntil(caches.open(VERSION).then(c => c.add(new Request(d.url, { cache: 'reload' })).then(() => c.add(new Request('./index.html', { cache: 'reload' })).catch(() => {}))).then(() => reply(e, { t: 'cached', ok: true }), () => reply(e, { t: 'cached', ok: false })));
});
function reply(e, m) { try { if (e.source) e.source.postMessage(m); } catch (x) {} }

const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, er => { clearTimeout(t); rej(er); }); });
const pageKey = url => { const u = new URL(url); u.hash = ''; u.search = ''; return u.href; };

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  /* the game page: network first, cache when offline */
  if (r.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname) && (r.headers.get('accept') || '').includes('text/html'))) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const res = await timeout(fetch(r), NET_WAIT);
        if (res && res.ok) { const cp = res.clone(); c.put(pageKey(r.url), cp).catch(() => {}); c.put(new URL('./index.html', location.href).href, res.clone()).catch(() => {}); }
        return res;
      } catch (er) {
        return (await caches.match(pageKey(r.url))) || (await caches.match(new URL('./index.html', location.href).href)) || (await caches.match(new URL('./', location.href).href)) ||
          new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#120608;color:#f3ead7;font:16px sans-serif;padding:24px"><h2>Dragon Slayer</h2><p>Belum tersimpan untuk offline. Buka game sekali saat ada internet, lalu game bisa dimainkan tanpa internet.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }
  /* Firebase SDK: versioned files, cache first */
  if (url.origin === 'https://www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0) {
    e.respondWith(caches.open(VERSION).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()).catch(() => {}); return res; }))));
    return;
  }
  /* other files of the game's own folder: cache, refreshed in the background */
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(c => c.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res && res.ok && res.type === 'basic') c.put(r, res.clone()).catch(() => {}); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
  /* anything else (sign-in, Firestore, RTDB, payments) goes straight to the network */
});
