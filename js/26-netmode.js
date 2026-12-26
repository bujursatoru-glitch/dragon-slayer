/* =====================================================================
   DRAGON-SLAYER | MODE OFFLINE & ONLINE
   Builds on the automatic offline mode (DSOFF) that is already in the game:
   - Choice of mode on this phone: Online (automatic: online when there is internet,
     offline when there is not) or Offline (the player chooses to play without internet:
     no sign-in traffic, no cloud calls; progress is kept on the phone and synced the
     moment Online is chosen again).
   - A chip on the title screen shows the mode and switches it with one tap.
   - Settings show whether the game can open with no internet at all (service worker +
     cached page) and have a button to prepare it now.
   The choice is stored per device (localStorage), never in the cloud save, so one phone
   playing offline does not switch another phone offline.
   ===================================================================== */
(function () {
'use strict';
const W = window, D = document, OFF = W.DSOFF;
if (!OFF || typeof CLOUD === 'undefined' || typeof UI === 'undefined') { console.warn('[NETMODE] offline module not found'); return; }
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const KEY = 'ds_netmode';
const base = () => location.pathname.indexOf('/dragon-slayer/') === 0 ? '/dragon-slayer/' : location.pathname.replace(/[^/]*$/, '');
const pageURL = () => location.href.split('#')[0].split('?')[0];
const rer = n => { try { UI.refreshIf(n); } catch (e) {} };

const NM = W.DSNET = {
  ready: null, why: '', busy: false,
  forced() { try { return localStorage.getItem(KEY) === 'off'; } catch (e) { return false; } },
  online() { return !OFF.on; },
  set(off) {
    if (off === this.forced()) return;
    if (off && typeof NET !== 'undefined' && NET.on) { UI.toast(TR('Offline mode', 'Mode offline'), TR('Leave the online room first.', 'Keluar dari room online dulu.')); return; }
    try { off ? localStorage.setItem(KEY, 'off') : localStorage.removeItem(KEY); } catch (e) {}
    if (off) { OFF.net = true; OFF.toastK = 'user'; OFF.update(); UI.toast(TR('Offline mode', 'Mode offline'), TR('You play without internet. Progress is saved on this phone and syncs when you switch back to Online.', 'Kamu bermain tanpa internet. Progres disimpan di HP dan disinkronkan saat kamu kembali ke Online.')); }
    else { OFF.net = false; OFF.next = 0; UI.toast(TR('Online mode', 'Mode online'), TR('Connecting… online features switch on by themselves.', 'Menyambung… fitur online aktif dengan sendirinya.'));
      try { if (CLOUD.configured() && !CLOUD.auth && (CLOUD.st === 'off' || CLOUD.st === 'offline')) { CLOUD.sdkTry = 0; clearTimeout(CLOUD.sdkT); CLOUD.st = 'off'; CLOUD.init(); } } catch (e) {}
      OFF.check(5000); }
    rer('title'); rer('settings'); },

  /* can the game open with no internet? (service worker in charge + the page in the cache) */
  async check() {
    if (!('serviceWorker' in navigator) || !('caches' in W) || !/^https?:$/.test(location.protocol)) { this.ready = location.protocol === 'file:' ? true : false; this.why = location.protocol === 'file:' ? 'local' : 'nosupport'; return this.ready; }
    let reg = null, hit = null; try { reg = await navigator.serviceWorker.getRegistration(base()); } catch (e) {}
    try { hit = (await caches.match(pageURL())) || (await caches.match(new URL('index.html', location.origin + base()).href)) || (await caches.match(location.origin + base())); } catch (e) {}
    this.ready = !!(reg && (reg.active || reg.waiting || reg.installing) && hit); this.why = !reg ? 'nosw' : !hit ? 'nocache' : '';
    return this.ready; },
  async prepare() {
    if (this.busy) return; if (OFF.on && !navigator.onLine) { UI.toast(TR('Offline mode', 'Mode offline'), TR('Connect to the internet once to store the game on this phone.', 'Sambungkan internet sekali untuk menyimpan game di HP ini.')); return; }
    if (!('serviceWorker' in navigator) || !('caches' in W)) { UI.toast(TR('Offline mode', 'Mode offline'), TR('This browser cannot store the game. Use Chrome or install the app.', 'Browser ini tidak bisa menyimpan game. Pakai Chrome atau pasang aplikasinya.')); return; }
    this.busy = true; rer('settings');
    try {
      let reg = await navigator.serviceWorker.getRegistration(base());
      if (!reg) reg = await navigator.serviceWorker.register(base() + 'service-worker.js', { scope: base() });
      reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('service worker not ready')), 45000))]);
      /* the service worker stores the page, all code and all pictures, then answers */
      await new Promise(res => { const S = navigator.serviceWorker, t = setTimeout(done, 60000); function done() { clearTimeout(t); S.removeEventListener('message', on); res(); } function on(e) { if (e.data && e.data.t === 'cached') done(); }
        S.addEventListener('message', on); reg.active.postMessage({ t: 'cachePage', url: pageURL() }); });
      await this.check();
      UI.toast(TR('Offline mode', 'Mode offline'), this.ready ? TR('Ready: the game now opens even with no internet.', 'Siap: game sekarang bisa dibuka tanpa internet.') : TR('Saved. Reopen the game once while online to finish.', 'Tersimpan. Buka ulang game sekali saat online untuk menyelesaikan.'));
    } catch (e) { console.warn('[NETMODE] prepare', e); this.why = 'nosw'; UI.toast(TR('Offline mode', 'Mode offline'), TR('service-worker.js was not found next to index.html on the server. Upload it, then try again.', 'File service-worker.js belum ada di server (di folder yang sama dengan index.html). Upload dulu, lalu coba lagi.')); }
    this.busy = false; rer('settings'); },
  label() { if (this.forced()) return { k: 'off', t: TR('OFFLINE', 'OFFLINE'), s: TR('chosen', 'dipilih') };
    if (OFF.on) return { k: 'net', t: TR('OFFLINE', 'OFFLINE'), s: TR('no internet', 'tanpa internet') };
    return { k: 'on', t: 'ONLINE', s: TR('auto', 'otomatis') }; }
};

/* the chosen offline mode looks to the rest of the game like a phone with no network */
{ const ck0 = OFF.check; OFF.check = function () { if (NM.forced()) { this.net = true; this.update(); return Promise.resolve(false); } return ck0.apply(this, arguments); }; }
{ const sy0 = OFF.say; OFF.say = function (off) { if (NM.forced() && off) return; return sy0.apply(this, arguments); }; }
{ const in0 = CLOUD.init; CLOUD.init = function () { if (NM.forced()) return Promise.resolve(); return in0.apply(this, arguments); }; }
if (NM.forced()) { OFF.net = true; try { OFF.update(); } catch (e) {} }
/* the boot screen names the chosen mode */
try { const S = LOC.en; LOC.en['bx.offuser'] = 'Offline mode (chosen in Settings). Progress is saved on this phone.'; LOC.id['bx.offuser'] = 'Mode offline (dipilih di Pengaturan). Progres disimpan di HP ini.'; } catch (e) {}
if (W.BOOTX && BOOTX.stage) { const st1 = BOOTX.stage; BOOTX.stage = function () { const S = st1.apply(this, arguments); if (S && S.off && NM.forced() && S.st === 'bx.offmode') S.st = 'bx.offuser'; return S; }; }

/* ---------- screens ---------- */
UIX.netmode = function (x) { const off = x === 'off' ? true : x === 'auto' ? false : !NM.forced(); NM.set(off); };
UIX.netprep = function () { NM.prepare(); };
{ const t1 = UI.S.title; UI.S.title = function () { const h = t1.apply(this, arguments); const L = NM.label(), ico = img(L.k === 'on' ? 'star' : 'key', 'fl');
    /* the switch always lives in the left column of the title, under "Perjalananmu", in the row of pills.
       When the app is installed that row is empty and does not exist yet, so it is created here (never as a floating chip over the menu). */
    const pill = `<button class="dsPill dsnetpill dsnet-${L.k}" data-a="netmode">${ico}<span>${L.t} · ${L.s}</span></button>`;
    try { const T = D.createElement('template'); T.innerHTML = h; let box = T.content.querySelector('.dsPills');
      if (!box) { const left = T.content.querySelector('.dsLeft'); if (left) { box = D.createElement('div'); box.className = 'dsPills'; left.appendChild(box); } }
      if (box) { box.insertAdjacentHTML('afterbegin', pill); return T.innerHTML; } } catch (e) {}
    const c = `<button class="lbchip dsnetchip dsnet-${L.k}" data-a="netmode">${ico}${L.t} · ${L.s}</button>`, j = h.indexOf('<button class="lbchip'); return j >= 0 ? h.slice(0, j) + c + h.slice(j) : h + c; }; }
{ const s1 = UI.S.settings; UI.S.settings = function () { let h = s1.apply(this, arguments); const f = NM.forced(), L = NM.label();
    const st = NM.ready === null ? TR('checking…', 'memeriksa…') : NM.ready ? TR('ready: the game opens even with no internet ✓', 'siap: game bisa dibuka tanpa internet ✓')
      : NM.why === 'nosw' ? TR('not ready: upload service-worker.js next to index.html', 'belum siap: upload service-worker.js di folder yang sama dengan index.html')
      : NM.why === 'nosupport' ? TR('this browser cannot store the game; install the app', 'browser ini tidak bisa menyimpan game; pasang aplikasinya')
      : TR('not ready yet: tap Prepare while online', 'belum siap: ketuk Siapkan saat online');
    const row = `<h3>${TR('Online & offline', 'Online & offline')}</h3><div class="row dsnet-set"><span class="lb">${TR('Play mode', 'Mode main')}</span><button class="seg ${f ? '' : 'on'}" data-a="netmode:auto">${TR('Online (auto)', 'Online (otomatis)')}</button><button class="seg ${f ? 'on' : ''}" data-a="netmode:off">Offline</button></div>
      <p class="hint">${f ? TR('Offline chosen: no internet is used. Story, maps, dungeons, Boss Raid, Tower, PvP vs AI, hotspot and two players on one phone all work; progress syncs when you choose Online again.', 'Offline dipilih: internet tidak dipakai. Cerita, peta, dungeon, Boss Raid, Tower, PvP vs AI, hotspot, dan berdua di satu HP tetap jalan; progres disinkronkan saat kamu memilih Online lagi.')
        : TR('Online (auto): online matches, leaderboard and account sync when there is internet; the game switches to offline by itself when the signal drops.', 'Online (otomatis): main online, papan peringkat, dan sinkron akun saat ada internet; game pindah ke offline sendiri saat sinyal hilang.')} ${TR('Now', 'Sekarang')}: <b>${L.t}</b></p>
      <div class="row dsnet-set"><span class="sum">${TR('Open without internet', 'Buka tanpa internet')}: ${st}</span>${NM.ready ? '' : `<button data-a="netprep" ${NM.busy ? 'disabled' : ''}>${NM.busy ? TR('Preparing…', 'Menyiapkan…') : TR('Prepare offline', 'Siapkan offline')}</button>`}</div>`;
    const k = h.lastIndexOf('<div class="row end">'); return k > 0 ? h.slice(0, k) + row + h.slice(k) : h + row; }; }
{ const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments); if (n === 'settings' && !NM.chk) { NM.chk = 1; const prev = NM.ready; NM.check().then(() => { NM.chk = 0; if (NM.ready !== prev) rer('settings'); }, () => { NM.chk = 0; }); } return r; }; }

try { const st = D.createElement('style'); st.id = 'ds-netmode-css';
  st.textContent = '.dsnetpill{white-space:nowrap}.dsnetpill.dsnet-on span{color:#9af0b0}.dsnetpill.dsnet-off span,.dsnetpill.dsnet-net span{color:#ffd27a}.dsnet-set{align-items:center;gap:6px;flex-wrap:wrap}.dsnet-set .sum{flex:1 1 220px}';
  D.head.appendChild(st); } catch (e) {}
/* quietly check once after start, so Settings can answer right away */
setTimeout(() => { NM.check().catch(() => {}); }, 6000);
console.log('[NETMODE] ready · ' + (NM.forced() ? 'offline chosen' : 'online (auto)'));
})();
