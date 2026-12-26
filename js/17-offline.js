/* =====================================================================
   DRAGON-SLAYER | MODE OFFLINE OTOMATIS
   - Tanpa jaringan, game tidak lagi tertahan di layar loading: pemain langsung masuk mode offline.
   - Deteksi: navigator.onLine, ditambah cek ringan ke gstatic dan firestore (dua permintaan kosong,
     hampir nol kuota). Wi-Fi yang tersambung tapi tanpa internet juga terdeteksi dalam ~3 detik.
   - Progres selalu tersimpan di HP (SAVE lokal). Akun yang pernah masuk tetap dikenali; progres offline
     dikirim ke cloud otomatis begitu online lagi, lewat jalur sinkron yang sudah ada.
   - Fitur yang memang butuh internet (main online, 1 VS 1 online, papan peringkat, akun, pembayaran)
     diberi tanda ONLINE dan menjelaskan apa yang tetap bisa dimainkan.
   - Main lewat hotspot dan berdua di satu HP tidak disentuh: keduanya jalan tanpa internet.
   Semua sistem lama hanya dibungkus; tidak ada yang diganti.
   ===================================================================== */
(function () {
'use strict';
if (typeof CLOUD === 'undefined' || typeof UI === 'undefined' || typeof LOC === 'undefined') return;
const D = document, now = () => Date.now();

const STR = {
  en: {
    'bx.offmode': 'Offline mode. Your progress is saved on this phone.',
    'bx.offhello': 'Offline mode. Welcome back, {n}. Progress syncs to your account once you are online.',
    'bx.offsrv': 'The server cannot be reached. Offline mode is on and progress is saved on this phone.',
    'bx.checking': 'Checking the connection…',
    'bx.tryon': 'TRY ONLINE',
    'bx.offhint': 'Online features (online matches, leaderboard, account sync) switch back on by themselves when the internet returns.',
    'off.chip': 'Offline mode · saved on this phone',
    'off.chipu': 'Offline · syncs when online',
    'off.t': 'Offline mode',
    'off.drop': 'Connection lost. The adventure goes on, and progress is saved on this phone.',
    'off.srv': 'The server cannot be reached. The adventure goes on, and progress is saved on this phone.',
    'on.t': 'Back online',
    'on.sync': 'Your offline progress is being sent to your account.',
    'on.guest': 'Online features are back. Register so your progress is safe on any phone.',
    'on.plain': 'Online features are back.',
    'off.need.t': 'Needs internet',
    'off.need.s': 'This feature needs an internet connection. Offline you can still play the story, the world map, PVP vs AI, two players on one phone, and hotspot play.',
    'off.tag': 'ONLINE'
  },
  id: {
    'bx.offmode': 'Mode offline. Progres tersimpan di HP ini.',
    'bx.offhello': 'Mode offline. Selamat datang lagi, {n}. Progres dikirim ke akunmu begitu online.',
    'bx.offsrv': 'Server tidak bisa dihubungi. Mode offline aktif dan progres tersimpan di HP ini.',
    'bx.checking': 'Memeriksa koneksi…',
    'bx.tryon': 'COBA ONLINE',
    'bx.offhint': 'Fitur online (main online, papan peringkat, sinkron akun) aktif lagi dengan sendirinya saat internet kembali.',
    'off.chip': 'Mode offline · tersimpan di HP',
    'off.chipu': 'Offline · sinkron saat online',
    'off.t': 'Mode offline',
    'off.drop': 'Koneksi terputus. Petualangan tetap jalan, progres disimpan di HP ini.',
    'off.srv': 'Server tidak bisa dihubungi. Petualangan tetap jalan, progres disimpan di HP ini.',
    'on.t': 'Kembali online',
    'on.sync': 'Progres selama offline sedang dikirim ke akunmu.',
    'on.guest': 'Fitur online aktif lagi. Daftar akun supaya progresmu aman di HP mana pun.',
    'on.plain': 'Fitur online aktif lagi.',
    'off.need.t': 'Butuh internet',
    'off.need.s': 'Fitur ini butuh koneksi internet. Saat offline kamu tetap bisa main cerita, peta dunia, PVP vs AI, berdua di satu HP, dan main lewat hotspot.',
    'off.tag': 'ONLINE'
  }
};
for (const l of ['en', 'id']) if (LOC[l]) for (const k in STR[l]) LOC[l][k] = STR[l][k];

/* two independent hosts: offline is declared only when both stay silent */
const PROBES = ['https://www.gstatic.com/generate_204', 'https://firestore.googleapis.com/'];
const LAN = /^wss?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|[^/:]+\.local(:|\/|$))/i;
/* always need the internet */
const ALWAYS = new Set(['go:board', 'login', 'acin', 'acreg', 'aclink', 'acpass', 'acname', 'cpush', 'cpull', 'useCloud', 'keepLocal', 'pxclaim', 'pxcheck', 'rbbugsend', 'pxadmin', 'rbadm']);
/* need the match server, unless the player set a server on the local network (hotspot) */
const SERVER = new Set(['ohost', 'go:ojoin', 'joincode', 'pvquick', 'pvfriend', 'pvjoin', 'pvjoincode']);

const OFF = window.DSOFF = {
  on: false, net: false, srv: false, why: '', since: now(), next: 0, wait: 15000, busy: null, checking: false,
  toastT: 0, toastK: '', nagged: false, errT: 0, bootT: 0,

  needs(a) { a = String(a || '');
    if (a.indexOf('pxbuy:') === 0 || ALWAYS.has(a)) return true;
    if (SERVER.has(a)) { let u = ''; try { u = NET.serverURL(); } catch (e) {} return !(u && u !== 'firebase' && LAN.test(u)); }
    return false; },

  /* true when either host answers within ms; an opaque reply counts, so no CORS is needed */
  probe(ms) { if (this.busy) return this.busy;
    const one = u => new Promise(res => { let done = false; const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const fin = r => { if (done) return; done = true; clearTimeout(tm); res(r); };
      const tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) {} fin(false); }, ms);
      try { fetch(u + '?ds=' + now(), { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined }).then(() => fin(true), () => fin(false)); }
      catch (e) { fin(false); } });
    const all = new Promise(res => { let left = PROBES.length, ok = false;
      for (const u of PROBES) one(u).then(r => { if (r && !ok) { ok = true; res(true); } if (--left === 0 && !ok) res(false); }); });
    return (this.busy = all.then(r => { this.busy = null; return r; })); },

  async check(ms) {
    if (!navigator.onLine) { this.net = true; this.update(); return false; }
    const ok = await this.probe(ms || 6000);
    this.net = !ok;
    if (ok) { this.wait = 15000;
      /* the Firebase SDK failed earlier: try it again right away instead of waiting for its own back-off */
      if (CLOUD.st === 'offline' && CLOUD.configured()) { CLOUD.sdkTry = 0; clearTimeout(CLOUD.sdkT); CLOUD.st = 'off'; try { CLOUD.init(); } catch (e) {} } }
    else this.wait = Math.min(60000, Math.round(this.wait * 1.5));
    this.next = now() + this.wait; this.update(); return ok; },

  update() { const c = CLOUD;
    if (c.st === 'offline') this.srv = true; else if (c.auth) this.srv = false;
    const netOff = !navigator.onLine || this.net, off = netOff || (this.srv && c.configured() && c.webOrigin());
    const why = netOff ? 'net' : off ? 'srv' : '';
    if (off === this.on) { this.why = why; return; }
    this.on = off; this.why = why; this.since = now();
    try { D.documentElement.classList.toggle('ds-off', off); } catch (e) {}
    try { c.paint(); } catch (e) {}
    try { this.mark(); } catch (e) {}
    try { UI.refreshIf('account'); if (off) { if (this.who) this.who(); } else UI.refreshIf('title'); } catch (e) {}
    if (window.BOOTX && BOOTX.started) this.say(off);
    if (!off) this.back(); },

  say(off) { const t0 = now(), k = off ? 'off' : 'on';
    if (k === this.toastK && t0 - this.toastT < 20000) return;                  /* a flapping network does not repeat the same toast */
    if (typeof NET !== 'undefined' && NET.on) return;                           /* a match shows its own connection state */
    this.toastT = t0; this.toastK = k;
    if (off) { UI.toast(t('off.t'), t(this.why === 'srv' ? 'off.srv' : 'off.drop')); return; }
    let m = 'on.plain'; if (CLOUD.user) m = 'on.sync'; else if (CLOUD.configured() && !this.nagged) { m = 'on.guest'; this.nagged = true; }
    UI.toast(t('on.t'), t(m)); },

  /* online again: the existing sync path sends what was played offline */
  back() { const c = CLOUD;
    if (c.user && c.sync !== 'check' && c.sync !== 'syncing') { try { if (!c.ready && !c.conflict) c.reconcile(); else c.queue(1); } catch (e) {} } },

  mark() { const root = D.getElementById('ui'); if (!root) return;
    for (const b of root.querySelectorAll('[data-a]')) { const lock = this.on && this.needs(b.dataset.a), has = b.classList.contains('dsofflk');
      if (lock === has) continue;
      b.classList.toggle('dsofflk', lock);
      if (lock) { try { if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; } catch (e) {}
        const w = b.offsetWidth, h = b.offsetHeight; b.classList.toggle('dsofmid', w >= 170 && h < 56); b.classList.toggle('dsofsm', w > 0 && w < 170 && h < 56);
        if (!b.querySelector('ds-off')) { const e = D.createElement('ds-off'); e.textContent = t('off.tag'); b.appendChild(e); } b.setAttribute('aria-disabled', 'true'); }
      else { const e = b.querySelector('ds-off'); if (e) e.remove(); b.removeAttribute('aria-disabled'); } } },

  deny() { try { AU.sfx('back'); } catch (e) {} UI.toast(t('off.need.t'), t('off.need.s')); if (navigator.onLine && !this.busy) this.check(4000); },

  tick() { this.update(); if (this.on && navigator.onLine && !D.hidden && now() > this.next && !this.busy) this.check(); },

  async retryBoot() { this.checking = true; try { BOOTX.key = ''; } catch (e) {} await this.check(5000); this.checking = false; try { BOOTX.key = ''; } catch (e) {} }
};

/* ---------- loading screen: no network means straight into offline play ---------- */
const BX = window.BOOTX, B = D.getElementById('bootx');
if (BX && !BX.started && B) {
  const st1 = BX.stage;
  BX.stage = function () { const S = st1.apply(this, arguments);
    if (!S || G.state === 'boot') return S;
    if (!OFF.bootT) OFF.bootT = now();
    OFF.update();
    if (OFF.checking) return { p: 64, st: 'bx.checking' };
    if (!OFF.on || CLOUD.st === 'nocfg' || !CLOUD.webOrigin()) return S;
    const u = CLOUD.user ? { n: CLOUD.name() } : CLOUD.lastUser(), n = u && u.n;
    return { p: 100, st: OFF.why === 'srv' ? 'bx.offsrv' : n ? 'bx.offhello' : 'bx.offmode', arg: n ? { n } : undefined, ok: 1, btn: 'start', off: 1 }; };

  const p1 = BX.paint;
  BX.paint = function () { p1.apply(this, arguments); if (this.started) return; let S; try { S = this.stage(); } catch (e) { return; }
    const bt = B.querySelector('.bx-btns'), hint = B.querySelector('.bx-hint'); if (!bt) return;
    const add = (k, fn) => { const b = D.createElement('button'); b.type = 'button'; b.dataset.off = k; b.textContent = t(k); b.addEventListener('click', e => { e.stopPropagation(); try { AU.init(); } catch (x) {} fn(); }); bt.appendChild(b); };
    if (S.off) { if (bt.querySelector('button.go') && !bt.querySelector('[data-off]')) add('bx.tryon', () => OFF.retryBoot());
      if (hint && !hint.textContent) hint.textContent = t('bx.offhint'); return; }
    /* online, but the server is slow: after 8 s the player may start now; sign-in carries on in the background */
    if (!S.btn && OFF.bootT && now() - OFF.bootT > 8000 && /^bx\.(server|account|data)$/.test(S.st) && !bt.querySelector('[data-off]')) add('bx.playoff', () => { BX.guest = true; BX.key = ''; }); };
}

/* ---------- cloud save: nothing is sent while offline; it goes out on reconnect ---------- */
{ const rc0 = CLOUD.reconcile; CLOUD.reconcile = function () { if (OFF.on && this.user) { this.setSync('pending'); return Promise.resolve(); } return rc0.apply(this, arguments); }; }
{ const pu0 = CLOUD.push; CLOUD.push = function () { if (OFF.on && this.user) { this.setSync('pending'); return Promise.resolve(false); } return pu0.apply(this, arguments); }; }
{ const f0 = CLOUD.fail; CLOUD.fail = function (e) { const c = String((e && (e.code || e.message)) || '');
    if ((OFF.on || !navigator.onLine) && /network|unavailable|offline|timeout|internet/i.test(c)) { console.warn('[OFFLINE] not shown while offline:', c); return; }
    return f0.apply(this, arguments); }; }
{ const ss0 = CLOUD.setSync; CLOUD.setSync = function (s) { const r = ss0.apply(this, arguments);
    if (s === 'err' && !OFF.on && navigator.onLine && now() - OFF.errT > 10000) { OFF.errT = now(); OFF.check(5000); }   /* Wi-Fi without internet shows up here first */
    return r; }; }
{ const lb0 = CLOUD.label; CLOUD.label = function () { if (!OFF.on || this.st === 'nocfg') return lb0.apply(this, arguments);
    return { c: 's-warn', s: t(this.user || this.lastUser() ? 'off.chipu' : 'off.chip') }; }; }
/* Cloud Functions already fall back to the device; offline they answer at once instead of after a 7 s timeout */
try { const S = window.MWU && MWU.SRV; if (S && S.call) { const c0 = S.call; S.call = function () { if (OFF.on) return Promise.resolve(null); return c0.apply(this, arguments); }; } } catch (e) {}

/* ---------- online-only buttons ---------- */
{ const a0 = UI.act; UI.act = function (a) { if (OFF.on && OFF.needs(a)) { OFF.deny(); return; } return a0.apply(this, arguments); }; }
/* offline, the SDK is not there to report the signed-in player: the screens name the last account instead of "Guest" */
OFF.who = function () { if (!this.on || CLOUD.user) return; const lu = CLOUD.lastUser(), n = lu && lu.n, root = D.getElementById('ui'); if (!n || !root) return;
  if (UI.cur === 'title') { const g = t('guest'); for (const el of root.querySelectorAll('b,span,strong,em,small,div,p')) if (!el.children.length && el.textContent.trim() === g) el.textContent = n; }
  else if (UI.cur === 'account' && !root.querySelector('.dsoffacc')) { const a = root.querySelector('.panel .acct'), h = a || root.querySelector('.panel h2'); if (!h) return;
    if (a) { const b = a.querySelector('b'), sm = a.querySelector('small'); if (b) b.textContent = n; if (sm) sm.textContent = t('off.chipu'); }
    const g = t('acc.guest'); for (const el of root.querySelectorAll('.panel p')) if (el.textContent.trim() === g) el.remove();       /* "saved on this phone only, register" is not true for this player */
    const p = D.createElement('p'); p.className = 'hint dsoffacc'; p.textContent = t('bx.offacc', { n }); h.insertAdjacentElement('afterend', p); } };
{ const s0 = UI.show; UI.show = function () { const r = s0.apply(this, arguments); try { if (OFF.on) { OFF.mark(); OFF.who(); } } catch (e) {} return r; }; }
if (window.ACUI && ACUI.open) { const o0 = ACUI.open; ACUI.open = function (view) { if (OFF.on && /^(login|register|link|complete|pass)$/.test(view)) { OFF.deny(); return; } return o0.apply(this, arguments); }; }

try { const st = D.createElement('style'); st.id = 'ds-offline-css';
  st.textContent = '#ui .dsofflk{opacity:.6}#ui .dsofflk:active{transform:none}' +
    '#ui .dsofflk.dsofmid ds-off{top:50%;right:10px;transform:translateY(-50%)}#ui .dsofflk.dsofsm ds-off{top:-9px;right:-5px}' +
    '#ui .dsofflk ds-off{position:absolute;top:3px;right:3px;z-index:3;display:block;padding:3px 5px 2px;font:700 10px/1 var(--f-sans,"Trebuchet MS",sans-serif);letter-spacing:.1em;color:#1a0d05;background:#e6b65c;border:1px solid #fff1c9;border-radius:3px;pointer-events:none;text-transform:none;white-space:nowrap}';
  D.head.appendChild(st); } catch (e) {}

addEventListener('offline', () => OFF.update());
addEventListener('online', () => { OFF.next = 0; OFF.check(5000); });
D.addEventListener('visibilitychange', () => { if (!D.hidden && OFF.on) OFF.next = 0; });
setInterval(() => { try { OFF.tick(); } catch (e) {} }, 1000);
if (navigator.onLine) OFF.check(3500); else OFF.update();
console.log('[OFFLINE] ready');
})();

