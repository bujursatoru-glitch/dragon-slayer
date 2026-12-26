/* =====================================================================
   DRAGON-SLAYER | service worker: the game opens without internet
   Put this file next to index.html (/dragon-slayer/service-worker.js).

   The game is index.html + js/*.js + assets/*. Every js and asset address carries a content hash
   (js/02-core.js?v=1a2b3c4d), so a cached file can never be an old version of itself and the phone's
   JavaScript cache keeps the compiled code between visits.

   - install : the page and all code are stored together. Only when every file has arrived does the new version
               take over, so the page offered offline always matches its code.
   - page    : network first (updates arrive at once). No signal, a server error or more than 4 s: the stored page.
   - js, assets : from the store, else from the network.
   - pictures of story scenes and the shop are stored quietly after the game has started ("art" message).
   - Firebase SDK files (versioned addresses) are stored once.
   - Everything else that goes to Google (sign-in, Firestore, Realtime Database) is never touched.

   BUILD, CORE and ART are written by tools/stamp.mjs. Do not edit them by hand.
   ===================================================================== */
/*STAMP*/const BUILD = 'a6a8d1d2', CORE = ['js/01-art.js?v=0e948e1f', 'js/02-core.js?v=884b40de', 'js/03-story-data.js?v=3a748235', 'js/04-story-engine.js?v=525fc775', 'js/05-pvp.js?v=2006d049', 'js/06-netcode.js?v=c73b69af', 'js/07-world.js?v=6c310ab9', 'js/08-saga.js?v=dd775132', 'js/09-boot.js?v=512aa470', 'js/10-fullscreen.js?v=8c8f6b01', 'js/11-ui.js?v=d574bd4d', 'js/12-service.js?v=2e434cf8', 'js/13-systems.js?v=e1f20e1f', 'js/14-perf5.js?v=88c3bae4', 'js/15-grinding.js?v=e8ceb637', 'js/16-perf6.js?v=1fa8b274', 'js/17-offline.js?v=3055d789', 'js/18-geral-pvp.js?v=b087fa72', 'js/19-support.js?v=ffbb0672', 'js/20-mega7-catalog.js?v=8465ddc5', 'js/21-mega7.js?v=381f691f', 'js/22-currency.js?v=2ff2a7d9', 'js/23-lyra.js?v=740c36b5', 'js/24-lyra-companion.js?v=8daab0b2', 'js/25-veyra.js?v=38ae4c7a', 'js/26-netmode.js?v=709f69bf', 'js/27-saga3.js?v=8ebf548a', 'js/28-apk.js?v=67fd5c2a', 'js/29-hdx.js?v=cc73fa90', 'js/30-staff.js?v=704e94be', 'js/31-friends.js?v=3887116e', 'js/32-trade.js?v=950d4e12', 'js/33-warmup.js?v=f0308321', 'js/34-stability.js?v=8c8a711c', 'js/35-polish.js?v=30d19789'], ART = ['assets/faces-story.webp?v=ad7db797', 'assets/geral.webp?v=38de0846', 'assets/hero-aurelia.webp?v=d2340c80', 'assets/hero-sam.webp?v=7cfb6466', 'assets/hero-sya.webp?v=49932328', 'assets/lux-vn.webp?v=947ced6b', 'assets/lyra-atlas.webp?v=21013a9f', 'assets/lyra-vn.webp?v=0ee5b387', 'assets/qris.jpg?v=f297b253', 'assets/veyra-card.webp?v=3f0cf348', 'assets/veyra-face.webp?v=18993277', 'assets/veyra-vn.webp?v=e3c71073'];/*END*/
const PAGE = 'ds-page-v1', FILES = 'ds-files-v1', SDK = 'ds-sdk-v1', KEEP = [PAGE, FILES, SDK];
const ICONS = ['./manifest.json', './ds-icon-192.png', './ds-icon-512.png', './ds-apple-touch-icon.png'];
const NET_WAIT = 4000;
const abs = u => new URL(u, self.registration ? self.registration.scope : location.href).href;
const HOME = () => abs('./index.html');

/* adds the files that are not stored yet; strict: any failure rejects */
async function store(list, strict) {
  const c = await caches.open(FILES); let bad = 0;
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(async u => {
    if (await c.match(abs(u))) return;
    try { const r = await fetch(new Request(abs(u))); if (!r.ok) throw new Error(u + ' ' + r.status); await c.put(abs(u), r); }
    catch (e) { if (strict) throw e; bad++; }
  }));
  return bad === 0;
}
async function storePage() {
  const r = await fetch(new Request(abs('./'), { cache: 'reload' })); if (!r.ok) throw new Error('page ' + r.status);
  /* a redirected response cannot answer a navigation, so it is stored as a plain one */
  const body = await r.blob(); await (await caches.open(PAGE)).put(HOME(), new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
}

self.addEventListener('install', e => {
  e.waitUntil((async () => { await store(CORE, true); await store(ICONS, false); await storePage(); await self.skipWaiting(); })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    /* earlier versions kept the whole 5.7 MB page in their own caches: move the Firebase files over, then free the space */
    for (const k of names) { if (KEEP.includes(k) || !/^ds-(game-|page-copy)/.test(k)) continue;
      try { const o = await caches.open(k), n = await caches.open(SDK); for (const q of await o.keys()) if (q.url.startsWith('https://www.gstatic.com/firebasejs/')) { const r = await o.match(q); if (r) await n.put(q, r); } } catch (er) {}
      await caches.delete(k); }
    const c = await caches.open(FILES), ok = new Set([...CORE, ...ART, ...ICONS].map(abs));
    for (const q of await c.keys()) if (!ok.has(q.url)) await c.delete(q);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  const d = e.data || {}, say = m => { try { if (e.source) e.source.postMessage(m); } catch (x) {} };
  if (d.t === 'skipWaiting') self.skipWaiting();
  /* after the game has started: pictures that were not needed yet, so story scenes work offline too */
  if (d.t === 'art') e.waitUntil(store(ART, false).catch(() => {}));
  /* the "Prepare offline" button in Settings: everything */
  if (d.t === 'cachePage') e.waitUntil((async () => { try { await store(CORE, true); await store(ICONS, false); await storePage(); say({ t: 'cached', ok: await store(ART, false), build: BUILD }); } catch (x) { say({ t: 'cached', ok: false, build: BUILD }); } })());
});

const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, er => { clearTimeout(t); rej(er); }); });
const storedPage = async () => (await caches.open(PAGE)).match(HOME());

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (r.mode === 'navigate' && url.origin === location.origin) {
    const p = url.pathname; if (!/\/(index\.html)?$/.test(p)) return;
    e.respondWith((async () => {
      try { const res = await timeout(fetch(r), NET_WAIT); if (res.ok || res.type === 'opaqueredirect') return res; return (await storedPage()) || res; }
      catch (er) {
        return (await storedPage()) || new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#120608;color:#f3ead7;font:16px sans-serif;padding:24px"><h2>DRAGON-SLAYER</h2><p>Belum tersimpan untuk offline. Buka game sekali saat ada internet, lalu game bisa dimainkan tanpa internet.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }
  /* Firebase SDK: versioned files, store first */
  if (url.origin === 'https://www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0) {
    e.respondWith(caches.open(SDK).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()).catch(() => {}); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  /* code and pictures with a content hash */
  if (url.searchParams.has('v') && /\/(js|assets)\//.test(url.pathname)) {
    e.respondWith((async () => { const c = await caches.open(FILES), hit = await c.match(r.url); if (hit) return hit;
      try { const res = await fetch(r); if (res.ok && res.type === 'basic') c.put(r.url, res.clone()).catch(() => {}); return res; }
      catch (er) { const old = await c.match(r.url, { ignoreSearch: true }); if (old) return old; throw er; } })());
    return;
  }
  /* icons and the manifest: from the store, refreshed in the background */
  if (/\/(manifest\.json|ds-[\w-]+\.png)$/.test(url.pathname)) e.respondWith(caches.open(FILES).then(c => c.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res && res.ok && res.type === 'basic') c.put(r, res.clone()).catch(() => {}); return res; }); if (hit) { net.catch(() => {}); return hit; } return net; })));
});
