/* =====================================================================
   DRAGON SLAYER | BOOT, ACCOUNT STATUS, FULLSCREEN, FRAME-RATE GUARD
   The loading screen (#bootx) is static markup, so it is visible while this file is still being
   parsed. Its bar follows the real start-up steps and never runs on a timer:
     10-60  sprites and world baked (the existing UI.loadProg steps)
     64     Firebase SDK downloading            70  SDK ready, stored session being read
     80     account state known                 90  player data being read from Firestore
     100    ready (or: playing on this device, when signed out or offline)
   The player always gets a button: start, sign in, retry, or play offline. Fullscreen and the
   landscape lock are requested inside the tap on the start button, as browsers require.
   Existing systems are only wrapped; none is replaced.
   ===================================================================== */
(function () {
'use strict';
const B = document.getElementById('bootx'); if (!B || typeof CLOUD === 'undefined' || typeof UI === 'undefined') { if (B) B.remove(); return; }
const q = s => B.querySelector(s), now = () => performance.now();
const tr = (k, a) => t(k, a);
const STR = {
  en: { 'bx.world': 'Loading the world\u2026', 'bx.server': 'Connecting to the server\u2026', 'bx.account': 'Checking your account\u2026', 'bx.signing': 'Waiting for Google sign-in\u2026', 'bx.loginok': 'Signed in.', 'bx.data': 'Loading player data\u2026',
    'bx.ready': 'Ready to play.', 'bx.hello': 'Ready to play. Welcome, {n}.', 'bx.readyoff': 'Ready to play. Progress is saved on this device.', 'bx.needlogin': 'Sign in with Google to keep your progress in your account.',
    'bx.fail': 'The server cannot be reached.', 'bx.offline': 'No internet connection.', 'bx.offacc': 'No internet. The account of {n} reconnects when you are online.', 'bx.datafail': 'Cloud data did not load. Progress on this device is used for now.', 'bx.slow': 'Loading is taking longer than usual.',
    'bx.start': 'START ADVENTURE', 'bx.login': 'SIGN IN WITH GOOGLE', 'bx.guest': 'PLAY WITHOUT ACCOUNT', 'bx.retry': 'TRY AGAIN', 'bx.playoff': 'PLAY OFFLINE', 'bx.reload': 'RELOAD', 'bx.chrome': 'Open in Chrome', 'bx.fs': 'FULLSCREEN',
    'bx.q.t': 'Performance', 'bx.q.s': 'Visual effects were lowered to keep the game smooth. Change it in Settings.', 'bx.q.f': 'The game now runs at a steady 30 FPS on this device. Change it in Settings.',
    'bx.tip1': 'Dodge right before a hit lands to slip through it.', 'bx.tip2': 'Hold down to block. A block at the last moment is a parry.', 'bx.tip3': 'Potions heal faster than waiting. Buy them at the forge.', 'bx.tip4': 'Double jump reaches chests hidden above the path.', 'bx.tip5': 'Your progress follows your Google account to any phone.', 'bx.tip6': 'Low on frames? Lower Effects in Settings.' },
  id: { 'bx.world': 'Memuat dunia\u2026', 'bx.server': 'Menghubungkan ke server\u2026', 'bx.account': 'Memeriksa akun\u2026', 'bx.signing': 'Menunggu login Google\u2026', 'bx.loginok': 'Login berhasil.', 'bx.data': 'Memuat data pemain\u2026',
    'bx.ready': 'Siap dimainkan.', 'bx.hello': 'Siap dimainkan. Selamat datang, {n}.', 'bx.readyoff': 'Siap dimainkan. Progres tersimpan di perangkat ini.', 'bx.needlogin': 'Masuk dengan Google agar progres tersimpan di akunmu.',
    'bx.fail': 'Server tidak dapat dihubungi.', 'bx.offline': 'Tidak ada koneksi internet.', 'bx.offacc': 'Tidak ada internet. Akun {n} tersambung lagi saat online.', 'bx.datafail': 'Data cloud belum termuat. Progres di perangkat ini dipakai dulu.', 'bx.slow': 'Pemuatan lebih lama dari biasanya.',
    'bx.start': 'MULAI PETUALANGAN', 'bx.login': 'LOGIN DENGAN GOOGLE', 'bx.guest': 'MAIN TANPA AKUN', 'bx.retry': 'COBA LAGI', 'bx.playoff': 'MAIN OFFLINE', 'bx.reload': 'MUAT ULANG', 'bx.chrome': 'Buka di Chrome', 'bx.fs': 'LAYAR PENUH',
    'bx.q.t': 'Performa', 'bx.q.s': 'Efek visual diturunkan agar permainan lancar. Bisa diubah di Pengaturan.', 'bx.q.f': 'Game kini berjalan stabil di 30 FPS pada perangkat ini. Bisa diubah di Pengaturan.',
    'bx.tip1': 'Menghindar tepat sebelum serangan kena membuatmu menembusnya.', 'bx.tip2': 'Tahan bawah untuk bertahan. Bertahan di saat terakhir menjadi parry.', 'bx.tip3': 'Ramuan memulihkan lebih cepat daripada menunggu. Beli di tempa.', 'bx.tip4': 'Lompat ganda menjangkau peti yang tersembunyi di atas jalur.', 'bx.tip5': 'Progresmu ikut akun Google ke HP mana pun.', 'bx.tip6': 'Terasa patah-patah? Turunkan Efek di Pengaturan.' }
};
for (const l of ['en', 'id']) for (const k in STR[l]) if (LOC[l][k] == null) LOC[l][k] = STR[l][k];

const BX = window.BOOTX = { t0: now(), assets: 0, shown: 0, guest: false, started: false, key: '', okUntil: 0, dataT: 0, wasUser: false, tipI: Math.floor(Math.random() * 6), tipT: 0,
  /* where start-up really is right now */
  stage() { const t = now(), c = CLOUD;
    if (G.state === 'boot') return t - this.t0 > 30000 ? { p: 10 + 50 * this.assets, st: 'bx.slow', bad: 1, btn: 'reload' } : { p: 10 + 50 * this.assets, st: 'bx.world' };
    if (c.st === 'nocfg' || !c.webOrigin()) return { p: 100, st: 'bx.readyoff', ok: 1, btn: 'start' };
    if (this.guest) return { p: 100, st: 'bx.readyoff', ok: 1, btn: 'start' };
    if (c.st === 'off' || (c.st === 'loading' && !c.auth)) return { p: 64, st: 'bx.server' };
    if (c.st === 'offline') { const lu = c.lastUser(); return { p: 64, st: lu && lu.n ? 'bx.offacc' : navigator.onLine ? 'bx.fail' : 'bx.offline', arg: lu && { n: lu.n }, bad: 1, btn: 'retry' }; }
    if (c.st === 'loading') return { p: 72, st: 'bx.account' };
    if (c.signing) return { p: 80, st: 'bx.signing' };
    if (!c.user) { this.wasUser = false; this.dataT = 0; return { p: 80, st: 'bx.needlogin', btn: 'login' }; }
    if (!this.wasUser) { this.wasUser = true; this.okUntil = t + 1100; this.dataT = t; }
    if (t < this.okUntil) return { p: 86, st: 'bx.loginok', ok: 1 };
    if (c.sync === 'err') return { p: 100, st: 'bx.datafail', bad: 1, btn: 'start', extra: 'data' };
    if (c.ready || c.conflict || c.sync === 'ok' || c.sync === 'pending') return { p: 100, st: 'bx.hello', arg: { n: c.name() }, ok: 1, btn: 'start' };
    if (t - this.dataT > 14000) return { p: 100, st: 'bx.datafail', bad: 1, btn: 'start', extra: 'data' };
    return { p: 90, st: 'bx.data' }; },
  paint() { if (this.started) return; const S = this.stage(), t = now();
    this.shown = S.p < this.shown ? S.p : Math.min(S.p, this.shown + (S.btn ? Math.max(6, (S.p - this.shown) * .5) : Math.max(1.5, (S.p - this.shown) * .25)));
    const pc = Math.round(this.shown); q('.bx-bar i').style.setProperty('--p', pc + '%'); q('.bx-bar span').textContent = pc + '%'; q('.bx-bar').setAttribute('aria-valuenow', pc);
    const done = pc >= S.p, key = S.st + '|' + (S.btn || '') + '|' + (S.extra || '') + '|' + (done ? 1 : 0) + '|' + LANG + '|' + (S.arg ? S.arg.n : '');
    if (key !== this.key) { this.key = key; const st = q('.bx-st'); st.textContent = tr(S.st, S.arg); st.className = 'bx-st' + (S.bad ? ' bad' : S.ok ? ' ok' : '');
      const bt = q('.bx-btns'), hint = q('.bx-hint'); bt.innerHTML = ''; hint.innerHTML = '';
      const add = (k, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = tr(k); b.addEventListener('click', e => { e.stopPropagation(); fn(); }); bt.appendChild(b); return b; };
      if (done && S.btn === 'start') { add('bx.start', 'go', () => this.start()); if (S.extra === 'data') add('bx.retry', '', () => { this.dataT = now(); try { CLOUD.reconcile(); } catch (e) {} }); }
      else if (S.btn === 'login') { if (CLOUD.webview()) { hint.textContent = tr('e.webview') + ' '; const a = document.createElement('a'); a.textContent = tr('bx.chrome'); a.href = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;end'; hint.appendChild(a); } else add('bx.login', 'go', () => CLOUD.login()); add('bx.guest', '', () => { this.guest = true; }); }
      else if (S.btn === 'retry') { add('bx.retry', 'go', () => { CLOUD.sdkTry = 0; CLOUD.st = 'off'; CLOUD.init(); }); add('bx.playoff', '', () => { this.guest = true; }); }
      else if (S.btn === 'reload') add('bx.reload', 'go', () => location.reload()); }
    if (t > this.tipT) { this.tipT = t + 4200; this.tipI = (this.tipI + 1) % 6; const el = q('.bx-tip'); el.style.opacity = 0; setTimeout(() => { el.textContent = tr('bx.tip' + (this.tipI + 1)); el.style.opacity = 1; }, 300); } },
  /* the one tap that is allowed to enter fullscreen and lock the orientation */
  start() { if (this.started) return; this.started = true; clearInterval(this.iv); removeEventListener('keydown', this.kd, true);
    try { if (UI.isTouch && SAVE.set.autoFS !== 0 && !standalone()) UI.goFull().then(ok => { if (!ok) tryLock(); }); else tryLock(); } catch (e) {}
    try { AU.init(); } catch (e) {} try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
    B.classList.add('out'); setTimeout(() => B.remove(), 700); try { UI.touchVis(); if (UI.cur === 'title') UI.show('title'); } catch (e) {} }
};
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } };
for (const [c, id] of [['.h1', 'sam'], ['.h2', 'sya']]) { const im = q(c); if (im && typeof HDART !== 'undefined' && HDART[id]) { im.onload = () => im.classList.add('on'); im.src = HDART[id]; } }
{ const lp0 = UI.loadProg; UI.loadProg = function (p) { if (!BX.started && G.state === 'boot' && p > BX.assets) BX.assets = Math.min(1, p); return lp0.apply(this, arguments); }; }
BX.kd = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === ' ') { const b = q('.bx-btns button'); if (b) { e.preventDefault(); b.click(); } } };
addEventListener('keydown', BX.kd, true);
BX.iv = setInterval(() => { try { BX.paint(); } catch (e) { console.error('[BOOT]', e); } }, 120); BX.paint();

/* leaving fullscreen during play: offer the way back for a few seconds instead of sending the player to the pause menu */
{ const fab = document.createElement('button'); fab.id = 'fsfab'; fab.type = 'button'; document.body.appendChild(fab); let tm = 0;
  const hide = () => { fab.classList.remove('on'); clearTimeout(tm); };
  fab.addEventListener('click', e => { e.stopPropagation(); hide(); try { UI.goFull(); } catch (er) {} });
  const chg = () => { const fs = document.fullscreenElement || document.webkitFullscreenElement; if (fs || !BX.started || !UI.isTouch || standalone()) { hide(); return; } fab.textContent = t('bx.fs'); fab.classList.add('on'); clearTimeout(tm); tm = setTimeout(hide, 12000); };
  document.addEventListener('fullscreenchange', chg); document.addEventListener('webkitfullscreenchange', chg); }

/* phones that cannot hold the frame rate: lower one step (at most once per 30 s): quality, then effects, then a steady 30 FPS */
RB.degrade = function () { const s = SAVE.set; let how = '';
  if ((s.q | 0) > 0) { s.q--; how = 'q'; }
  else if (!s.rbBat && (s.rbFx == null ? 1 : s.rbFx) > 0) { s.rbFx = 0; how = 'fx'; }
  else if (!s.rbBat && (s.rbFps || 60) > 30) { s.rbFps = 30; how = 'fps'; }
  if (!how) return '';
  s.rbAutoLow = 1; try { if (RB.applyPerf) RB.applyPerf(); else setQuality(); } catch (e) {} try { saveGame(); } catch (e) {}
  RB.degraded = (RB.degraded || []).concat(how); return how; };
{ const r0 = window.render; let last = 0, ew = 16.7, bad = 0, lowT = -1e9;
  window.render = function () { const n = now();
    if (!BX.started) { last = 0; return; }                      /* the loading screen covers the canvas: do not draw the menu scene behind it */
    if (last && G.state === 'play' && !document.hidden) { const d = Math.min(100, n - last); ew += (d - ew) * .05; bad = ew > 23 ? bad + d : Math.max(0, bad - d * 2);
      if (bad > 4000 && n - lowT > 30000) { lowT = n; bad = 0; const how = RB.degrade ? RB.degrade() : ''; if (how) UI.toast(t('bx.q.t'), t(how === 'fps' ? 'bx.q.f' : 'bx.q.s')); } } else bad = 0;
    last = n; return r0.apply(this, arguments); };
  /* first run on a low-memory phone starts with effects off; the player can raise it in Settings */
  try { SAVE.seen = SAVE.seen || {}; if (!SAVE.seen.devq) { SAVE.seen.devq = 1; if (navigator.deviceMemory && navigator.deviceMemory <= 2 && SAVE.set.q > 0) SAVE.set.q = 0; } } catch (e) {} }

/* for an Android app wrapper: Google blocks its sign-in page inside a WebView, so the app signs in natively
   and hands the Google ID token to the page. The Firebase user (and UID) is the same as with the web sign-in. */
window.dsSignInWithIdToken = async tok => { if (!CLOUD.auth) await CLOUD.init(); const U = CLOUD.m; if (!U || !U.signInWithCredential) throw new Error('auth not ready'); return U.signInWithCredential(CLOUD.auth, U.GoogleAuthProvider.credential(tok)); };
console.log('[BOOT] loading screen ready');
})();
