
/* ---------- z_account_ui.js ---------- */
/* =====================================================================
   DS4 | ACCOUNT SCREENS
   Sign-in / register dialog, the two-step "username, then Google" flow,
   the Account page, the gate on the loading screen, the one-time offer
   for players from before this update, and the admin save backup.
   Everything talks to ACCT (account core) and CLOUD; no save is edited.
   ===================================================================== */
(function () {
'use strict';
if (typeof CLOUD === 'undefined' || typeof ACCT === 'undefined' || typeof UI === 'undefined') return;
const D = document, T = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GICON = '<svg class="dsac-g" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.700-1.600 2.700-3.900 2.700-6.500z"/><path fill="#34A853" d="M9 18c2.400 0 4.500-.8 6-2.200l-2.900-2.200c-.8.500-1.800.900-3.100.900-2.400 0-4.400-1.600-5.100-3.800H.9v2.300A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.900 10.700a5.400 5.400 0 0 1 0-3.400V5H.9a9 9 0 0 0 0 8z"/><path fill="#EA4335" d="M9 3.600c1.300 0 2.500.500 3.400 1.300L15 2.300A9 9 0 0 0 .9 5l3 2.300C4.600 5.100 6.600 3.600 9 3.600z"/></svg>';
const EYE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M1.500 10S4.500 4 10 4s8.500 6 8.500 6-3 6-8.500 6-8.500-6-8.500-6z"/><circle cx="10" cy="10" r="2.600" fill="currentColor"/></svg>';

/* ---------- words the older screens use for the account ---------- */
{ const S = { en: { 'bx.needacct': 'Sign in or register to start playing.', 'bx.signin': 'SIGN IN', 'bx.register': 'REGISTER', 'bx.asguest': 'CONTINUE WITHOUT ACCOUNT', 'bx.tip5': 'Your progress follows your account to any phone.',
      'bx.signing': 'Signing in…', 'acc.guest': 'Your progress is saved on this phone only. Register to keep it safe and continue on another phone.', 'acc.in': 'Sign in',
      'acc.sync': 'Progress, gold, EXP, gear, skills, achievements, settings and stats are saved to your account automatically a few seconds after they change.',
      'mp.needlogin': 'Sign in first to play online. Hotspot play works without signing in.', 'cs.signing': 'Signing in…', 'cs.fail': 'Server unavailable' },
    id: { 'bx.needacct': 'Masuk atau daftar untuk mulai bermain.', 'bx.signin': 'MASUK', 'bx.register': 'DAFTAR', 'bx.asguest': 'LANJUT TANPA AKUN', 'bx.tip5': 'Progresmu ikut akunmu ke HP mana pun.',
      'bx.signing': 'Sedang masuk…', 'acc.guest': 'Progresmu hanya tersimpan di HP ini. Daftar supaya aman dan bisa lanjut di HP lain.', 'acc.in': 'Masuk',
      'acc.sync': 'Progres, emas, EXP, perlengkapan, skill, pencapaian, pengaturan, dan statistik tersimpan otomatis ke akunmu beberapa detik setelah berubah.',
      'mp.needlogin': 'Masuk akun dulu untuk main online. Main lewat hotspot tetap bisa tanpa akun.', 'cs.signing': 'Sedang masuk…', 'cs.fail': 'Server tidak tersedia' } };
  for (const l of ['en', 'id']) for (const k in S[l]) LOC[l][k] = S[l][k];
  try { const P = LOC.id._phrase || (LOC.id._phrase = {}); P['Progress backed up to your account'] = 'Progres dicadangkan ke akunmu'; P['Saved to your account'] = 'Tersimpan di akunmu'; P['Signed out. Your progress stays on this device.'] = P['Signed out. Your progress stays on this device.'] || 'Keluar akun. Progres tetap ada di HP ini.'; } catch (e) {} }

const AC = window.ACUI = { el: null, view: '', busy: false, err: '', note: '', res: null, from: '', nameT: 0, nameSeq: 0, nameSt: '',
  bootOn() { const b = window.BOOTX; return !!(b && !b.started && D.getElementById('bootx')); },
  /* a phone that already holds progress without an account is a player from before this update */
  oldGuest() { try { return !CLOUD.fresh(SAVE) || !!SAVE.gid; } catch (e) { return false; } },
  ensure() { if (this.el) return this.el; const el = this.el = D.createElement('div'); el.id = 'dsac'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el);
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation(); this.act(b.dataset.k, b); });
    el.addEventListener('input', e => this.onInput(e.target));
    el.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); this.act('submit'); });
    for (const k of ['keydown', 'keyup', 'keypress']) el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') this.act('close'); });
    for (const k of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown']) el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('focusin', e => { const t = e.target; if (t && t.tagName === 'INPUT') setTimeout(() => { try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) {} }, 280); });
    return el; },
  open(view, o) { o = o || {}; const el = this.ensure(); this.view = view; this.err = ''; this.note = o.note || ''; this.busy = false; this.res = o.res || null; this.from = o.from || this.from || ''; this.nameSt = '';
    try { if (window.BOOTX && BOOTX.kd) removeEventListener('keydown', BOOTX.kd, true); } catch (e) {}
    try { IN.clear(); } catch (e) {}
    el.innerHTML = '';                                                         /* nothing typed in an earlier dialog carries over */
    this.render(); el.classList.add('on'); D.documentElement.classList.add('dsac-open');
    if (!UI.isTouch) { const f = el.querySelector('input'); if (f) setTimeout(() => f.focus(), 30); } },
  close() { if (!this.el) return; this.el.classList.remove('on'); D.documentElement.classList.remove('dsac-open'); this.view = ''; this.from = '';
    try { if (D.activeElement && this.el.contains(D.activeElement)) D.activeElement.blur(); } catch (e) {}
    try { if (this.bootOn() && BOOTX.kd) addEventListener('keydown', BOOTX.kd, true); } catch (e) {}
    try { BOOTX.key = ''; } catch (e) {}
    try { UI.refreshIf('account'); UI.refreshIf('title'); CLOUD.paint(); } catch (e) {} },
  val(id) { const e = this.el && this.el.querySelector('#' + id); return e ? e.value : ''; },
  /* the two stages of an account, shown as two seals: the look of this dialog */
  steps(n, done1) { const a = [T('Username and password', 'Username dan password'), T('Google, optional', 'Google, opsional')];
    return `<ol class="dsac-steps" aria-label="${T('Steps', 'Langkah')}"><li class="${n === 1 ? 'on' : ''}${done1 ? ' done' : ''}"><i>${done1 ? '✓' : 'I'}</i><span>${a[0]}</span></li><li class="${n === 2 ? 'on' : ''}"><i>II</i><span>${a[1]}</span></li></ol>`; },
  field(id, label, type, ac, extra) { return `<label class="dsac-f" for="${id}"><span>${label}</span><div class="dsac-in"><input id="${id}" name="${id}" type="${type}" autocomplete="${ac}" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="${type === 'password' ? 64 : 16}" ${extra || ''}>${type === 'password' ? `<button type="button" class="dsac-eye" data-k="eye:${id}" aria-label="${T('Show password', 'Lihat password')}">${EYE}</button>` : ''}</div></label>`; },
  head(title, sub) { return `<header class="dsac-h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="dsac-x" data-k="close" aria-label="${T('Close', 'Tutup')}">×</button></header>`; },
  status() { return `<p class="dsac-msg ${this.err ? 'bad' : this.note ? 'ok' : ''}" role="status" aria-live="polite">${E(this.err || this.note || '')}</p>`; },
  render() { const el = this.ensure(), v = this.view, b = this.busy; let h = '';
    if (v === 'login') h = `<form class="dsac-card" novalidate>${this.head(T('Sign in', 'Masuk'), T('Use the username and password of your account.', 'Pakai username dan password akunmu.'))}
      <div class="dsac-grid one">${this.field('ac_u', 'Username', 'text', 'username')}${this.field('ac_p', 'Password', 'password', 'current-password')}</div>${this.status()}
      <div class="dsac-act"><button type="submit" class="pri" data-k="submit" ${b ? 'disabled' : ''}>${b ? T('Signing in…', 'Sedang masuk…') : T('Sign in', 'Masuk')}</button><button type="button" class="dsac-link" data-k="go:register">${T('No account yet? Register', 'Belum punya akun? Daftar')}</button></div>
      <div class="dsac-alt"><button type="button" class="dsac-gbtn" data-k="google" ${b || CLOUD.signing ? 'disabled' : ''}>${GICON}<span>${T('Sign in with Google', 'Masuk dengan Google')}</span></button><small>${T('For accounts that already use Google. Your player ID and progress stay the same.', 'Untuk akun yang sudah memakai Google. ID pemain dan progresmu tetap sama.')}</small></div></form>`;
    else if (v === 'register') h = `<form class="dsac-card" novalidate>${this.head(T('Create account', 'Daftar akun'))}${this.steps(1)}
      <div class="dsac-grid">${this.field('ac_u', 'Username', 'text', 'username', 'placeholder="' + T('3 to 16 letters, numbers or _', '3 sampai 16 huruf, angka, atau _') + '"')}<p class="dsac-ns" id="ac_ns" aria-live="polite"></p>
      ${this.field('ac_p', 'Password', 'password', 'new-password')}${this.field('ac_p2', T('Repeat password', 'Ulangi password'), 'password', 'new-password')}</div>
      <div class="dsac-str"><i id="ac_str"></i><small>${T('At least 8 characters, with letters and a number.', 'Minimal 8 karakter, berisi huruf dan angka.')}</small></div>${this.status()}
      <div class="dsac-act"><button type="submit" class="pri" data-k="submit" ${b ? 'disabled' : ''}>${b ? T('Creating…', 'Membuat akun…') : T('Register', 'Daftar')}</button><button type="button" class="dsac-link" data-k="go:login">${T('Already have an account? Sign in', 'Sudah punya akun? Masuk')}</button></div>
      ${this.oldGuest() ? `<p class="dsac-keep">${T('The progress on this phone moves into your new account.', 'Progres di HP ini ikut pindah ke akun barumu.')}</p>` : ''}</form>`;
    else if (v === 'link') { const r = this.res || {}, linked = ACCT.hasGoogle();
      h = `<div class="dsac-card">${this.head(linked ? T('Google linked', 'Google terhubung') : T('Link Google', 'Hubungkan Google'))}${this.steps(2, true)}
      ${linked ? `<p class="dsac-p ok">${T('This account now opens with your username or with Google', 'Akun ini sekarang bisa dibuka dengan username atau Google')}: <b>${E(ACCT.googleEmail())}</b></p>`
        : `<p class="dsac-p">${r.made ? T('Account created. ', 'Akun berhasil dibuat. ') : ''}${T('Link a Google account so you can still get in if you forget your username or password. It stays the same account, with the same player ID.', 'Hubungkan akun Google supaya tetap bisa masuk kalau lupa username atau password. Akunnya tetap sama, ID pemain tetap sama.')}</p>
        <p class="dsac-warn">${T('Without Google, a forgotten username or password cannot be recovered and the account can be lost.', 'Tanpa Google, username atau password yang terlupa tidak bisa dipulihkan dan akun bisa hilang.')}</p>`}${this.status()}
      <div class="dsac-act">${linked ? `<button type="button" class="pri" data-k="close">${T('Done', 'Selesai')}</button>` : `<button type="button" class="dsac-gbtn pri" data-k="link" ${b ? 'disabled' : ''}>${GICON}<span>${b ? T('Waiting for Google…', 'Menunggu Google…') : T('Link Google', 'Hubungkan Google')}</span></button><button type="button" class="dsac-link" data-k="skip">${T('Skip for now', 'Lewati dulu')}</button>`}</div></div>`; }
    else if (v === 'complete') h = `<form class="dsac-card" novalidate>${this.head(T('Add a username', 'Lengkapi akunmu'), T('Your account stays exactly as it is: same player ID, same progress. This only adds a second way to sign in.', 'Akunmu tetap persis sama: ID pemain sama, progres sama. Ini hanya menambah cara masuk kedua.'))}
      <div class="dsac-grid">${this.field('ac_u', 'Username', 'text', 'username', 'placeholder="' + T('3 to 16 letters, numbers or _', '3 sampai 16 huruf, angka, atau _') + '"')}<p class="dsac-ns" id="ac_ns" aria-live="polite"></p>
      ${this.field('ac_p', 'Password', 'password', 'new-password')}${this.field('ac_p2', T('Repeat password', 'Ulangi password'), 'password', 'new-password')}</div>
      <div class="dsac-str"><i id="ac_str"></i><small>${T('At least 8 characters, with letters and a number.', 'Minimal 8 karakter, berisi huruf dan angka.')}</small></div>${this.status()}
      <div class="dsac-act"><button type="submit" class="pri" data-k="submit" ${b ? 'disabled' : ''}>${b ? T('Saving…', 'Menyimpan…') : T('Save username', 'Simpan username')}</button><button type="button" class="dsac-link" data-k="later">${T('Later', 'Nanti saja')}</button></div></form>`;
    else if (v === 'pass') { const g = ACCT.hasGoogle();
      h = `<form class="dsac-card" novalidate>${this.head(T('Change password', 'Ganti password'), E(ACCT.username()))}
      <div class="dsac-grid">${this.field('ac_o', T('Current password', 'Password sekarang'), 'password', 'current-password')}<p class="dsac-ns">${g ? `<button type="button" class="dsac-link" data-k="forgot">${T('Forgot it? Confirm with Google', 'Lupa? Konfirmasi lewat Google')}</button>` : ''}</p>
      ${this.field('ac_p', T('New password', 'Password baru'), 'password', 'new-password')}${this.field('ac_p2', T('Repeat new password', 'Ulangi password baru'), 'password', 'new-password')}</div>
      <div class="dsac-str"><i id="ac_str"></i><small>${T('At least 8 characters, with letters and a number.', 'Minimal 8 karakter, berisi huruf dan angka.')}</small></div>${this.status()}
      <div class="dsac-act"><button type="submit" class="pri" data-k="submit" ${b ? 'disabled' : ''}>${b ? T('Saving…', 'Menyimpan…') : T('Change password', 'Ganti password')}</button><button type="button" class="dsac-link" data-k="close">${T('Cancel', 'Batal')}</button></div></form>`; }
    /* keep what the player typed when the dialog redraws */
    const keep = {}; for (const i of el.querySelectorAll('input')) keep[i.id] = [i.value, i.type];
    const act = D.activeElement && el.contains(D.activeElement) ? D.activeElement.id : '';
    el.innerHTML = `<div class="dsac-bg" data-k="bg"></div>${h}`;
    for (const i of el.querySelectorAll('input')) if (keep[i.id]) { i.value = keep[i.id][0]; if (i.id !== 'ac_u') i.type = keep[i.id][1]; }
    if (act) { const a = el.querySelector('#' + act); if (a) try { a.focus({ preventScroll: true }); } catch (e) {} }
    this.paintName(); this.paintStr(); },
  fail(e) { this.busy = false; this.err = ACCT.msg(e); this.note = ''; if (this.view) this.render(); console.warn('[ACCT]', (e && e.code) || e); },
  paintStr() { const i = this.el && this.el.querySelector('#ac_str'); if (!i) return; const s = ACCT.strength(this.val('ac_p')); i.style.setProperty('--s', s); i.dataset.s = s; },
  paintName() { const p = this.el && this.el.querySelector('#ac_ns'); if (!p || (this.view !== 'register' && this.view !== 'complete')) return; const st = this.nameSt;
    p.className = 'dsac-ns ' + (st === 'ok' ? 'ok' : st === 'taken' || st === 'bad' ? 'bad' : '');
    p.textContent = st === 'ok' ? T('Available', 'Tersedia') : st === 'taken' ? T('Already taken', 'Sudah dipakai') : st === 'wait' ? T('Checking…', 'Memeriksa…') : st === 'bad' ? this.nameWhy : st === 'unk' ? T('Checked when you register', 'Dicek saat mendaftar') : ''; },
  onInput(t) { if (!t || !t.id) return; if (this.err) { this.err = ''; const m = this.el.querySelector('.dsac-msg'); if (m) { m.textContent = ''; m.className = 'dsac-msg'; } }
    if (t.id === 'ac_p') this.paintStr();
    if (t.id === 'ac_u' && (this.view === 'register' || this.view === 'complete')) { const n = ACCT.norm(t.value), why = n ? ACCT.checkName(n) : ''; clearTimeout(this.nameT); const seq = ++this.nameSeq;
      if (!n) { this.nameSt = ''; this.paintName(); return; }
      if (why) { this.nameSt = 'bad'; this.nameWhy = why; this.paintName(); return; }
      this.nameSt = 'wait'; this.paintName();
      this.nameT = setTimeout(async () => { const v = await ACCT.available(n); if (seq !== this.nameSeq) return; this.nameSt = v === true ? 'ok' : v === false ? 'taken' : 'unk'; this.paintName(); }, 420); } },
  act(k, btn) { const [a, x] = String(k).split(':');
    try { AU.init(); AU.sfx(a === 'close' || a === 'skip' || a === 'later' ? 'back' : 'ui'); } catch (e) {}
    if (a === 'bg') return;
    if (a === 'close' || a === 'skip' || a === 'later') { if (this.busy) return; if (a === 'later') try { localStorage.setItem('ds_acct_later', String(Date.now())); } catch (e) {} this.close(); return; }
    if (a === 'go') { if (this.busy) return; this.view = x; this.err = ''; this.note = ''; this.nameSt = ''; this.render(); return; }
    if (a === 'eye') { const i = this.el.querySelector('#' + x); if (i) { i.type = i.type === 'password' ? 'text' : 'password'; if (btn) btn.classList.toggle('on', i.type === 'text'); } return; }
    if (this.busy) return;
    if (a === 'google') { this.err = ''; ACCT.onNoGoogle = () => { this.err = ACCT.msg({ code: 'ds/no-google' }); if (this.view) this.render(); };
      const p = CLOUD.login(); this.render(); if (p && p.then) p.then(() => { if (this.view) this.render(); }); return; }
    if (a === 'link') { this.busy = true; this.err = ''; let p; try { p = ACCT.linkGoogle(); } catch (e) { this.fail(e); return; } this.render();
      p.then(r => { this.busy = false; this.note = ''; this.render(); UI.toast(T('Account', 'Akun'), T('Google linked to this account', 'Google terhubung ke akun ini')); }, e => { const c = (e && e.code) || ''; if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' || c === 'auth/user-cancelled') { this.busy = false; this.render(); return; } this.fail(e); }); return; }
    if (a === 'forgot') { this.busy = true; this.err = ''; let p; try { p = ACCT.reauthGoogle(); } catch (e) { this.fail(e); return; } this.render();
      p.then(() => { this.busy = false; this.viaGoogle = Date.now(); this.note = T('Confirmed with Google. Now type a new password; the current one is not needed.', 'Terkonfirmasi lewat Google. Sekarang isi password baru; password sekarang tidak perlu diisi.'); this.render(); }, e => this.fail(e)); return; }
    if (a === 'submit') return this.submit(); },
  async submit() { const v = this.view, u = this.val('ac_u'), p = this.val('ac_p'), p2 = this.val('ac_p2'); this.err = ''; this.note = '';
    try {
      if (v === 'login') { this.busy = true; this.render(); await ACCT.login(u, p); this.busy = false; const boot = this.bootOn(); this.close(); if (!boot) UI.toast(T('Account', 'Akun'), T('Signed in as ', 'Masuk sebagai ') + (ACCT.username() || CLOUD.name())); return; }
      if (v === 'register') { const e1 = ACCT.checkName(u) || ACCT.checkPass(p, u) || (p !== p2 ? T('The two passwords do not match.', 'Konfirmasi password tidak sama.') : ''); if (e1) { this.err = e1; this.render(); return; }
        this.busy = true; this.render(); const r = await ACCT.register(u, p, p2); this.busy = false;
        this.res = { made: true, claim: r.claim }; this.view = 'link'; this.render(); try { UI.refreshIf('title'); } catch (e) {} return; }
      if (v === 'complete') { const e1 = ACCT.checkName(u) || ACCT.checkPass(p, u) || (p !== p2 ? T('The two passwords do not match.', 'Konfirmasi password tidak sama.') : ''); if (e1) { this.err = e1; this.render(); return; }
        this.busy = true; this.render(); await ACCT.addPassword(u, p, p2); this.busy = false; this.close(); UI.toast(T('Account', 'Akun'), T('Username saved. Same account, same player ID.', 'Username tersimpan. Akun dan ID pemain tetap sama.')); return; }
      if (v === 'pass') { const old = this.val('ac_o'), viaG = this.viaGoogle && Date.now() - this.viaGoogle < 4 * 60000;
        if (!old && !viaG) { this.err = T('Type your current password.', 'Isi password sekarang.'); this.render(); return; }
        const e1 = ACCT.checkPass(p, ACCT.username()) || (p !== p2 ? T('The two passwords do not match.', 'Konfirmasi password tidak sama.') : ''); if (e1) { this.err = e1; this.render(); return; }
        this.busy = true; this.render(); await ACCT.setPassword(p, p2, old || undefined); this.busy = false; this.viaGoogle = 0; this.close(); UI.toast(T('Account', 'Akun'), T('Password changed', 'Password diganti')); return; }
    } catch (e) { this.fail(e); } },
};
/* sign-in finished somewhere else (Google window, another tab): the dialog has nothing left to ask */
{ const ac0 = CLOUD.authChange; CLOUD.authChange = function (u) { const r = ac0.apply(this, arguments);
    try { if (u && AC.view === 'login') { const g = ACCT.gate; if (g) g.promise.then(x => { if (x && x.ok && CLOUD.user && AC.view === 'login') AC.close(); }); else if (!AC.busy) AC.close(); }
      else if (AC.view && !AC.busy) AC.render(); } catch (e) {} try { AC.offer(); } catch (e) {} return r; }; }
ACCT.onLogout = () => { try { if (!AC.bootOn() && UI.cur !== 'hud') { UI.ret = []; UI.show('title'); AC.open('login', { from: 'logout' }); } } catch (e) {} };

/* ---------- loading screen: sign in / register instead of the old Google-or-guest pair ---------- */
function hookBoot() { const BX = window.BOOTX; if (!BX || BX.ds4) return; BX.ds4 = 1; const B = D.getElementById('bootx');
  const st0 = BX.stage; BX.stage = function () { const S = st0.apply(this, arguments);
    if (S && S.btn === 'login') return { p: S.p, st: 'bx.needacct', btn: 'auth' };
    return S; };
  const p0 = BX.paint; BX.paint = function () { p0.apply(this, arguments); if (this.started || !B) return; let S; try { S = this.stage(); } catch (e) { return; }
    const bt = B.querySelector('.bx-btns'); if (!bt) return;
    if (S.btn === 'auth') { if (bt.querySelector('[data-ac]')) return;
      const add = (k, cls, fn) => { const b = D.createElement('button'); b.type = 'button'; b.className = cls; b.dataset.ac = k; b.textContent = t(k); b.addEventListener('click', e => { e.stopPropagation(); try { AU.init(); } catch (x) {} fn(); }); bt.appendChild(b); return b; };
      add('bx.signin', 'go', () => AC.open('login', { from: 'boot' })); add('bx.register', 'go alt', () => AC.open('register', { from: 'boot' }));
      if (AC.oldGuest()) add('bx.asguest', 'ghost', () => { BX.guest = true; try { localStorage.setItem('ds_acct_later', String(Date.now())); } catch (e) {} });
      const hint = B.querySelector('.bx-hint'); if (hint && AC.oldGuest()) hint.textContent = T('Playing without an account keeps your progress on this phone only.', 'Main tanpa akun: progres hanya tersimpan di HP ini.'); }
    else if (S.btn === 'retry' && !AC.oldGuest() && !CLOUD.lastUser()) { /* a brand-new player needs the server once, to create the account */
      for (const b of bt.querySelectorAll('button')) if (b.textContent === t('bx.playoff')) b.remove(); } };
  /* the dialog must not sit under the first-tap screen */
  try { BX.key = ''; } catch (e) {} }
hookBoot(); D.addEventListener('DOMContentLoaded', hookBoot);

/* the native app wrapper hands a Google ID token to the page: same rules as the Google button */
{ const tk0 = window.dsSignInWithIdToken;
  window.dsSignInWithIdToken = async tok => { if (!CLOUD.auth) await CLOUD.init(); const U = CLOUD.m; if (!U || !U.signInWithCredential) throw new Error('auth not ready');
    if (CLOUD.user && !ACCT.hasGoogle()) return ACCT.linkGoogleToken(tok);                      /* signed in with a username: the token links Google to that account */
    const g = ACCT.gate = ACCT.defer(); try { const cred = await U.signInWithCredential(CLOUD.auth, U.GoogleAuthProvider.credential(tok)); const ok = await ACCT.afterGoogle(cred, g); if (!ok) throw ACCT.err('ds/no-google', ACCT.msg({ code: 'ds/no-google' })); return cred; }
    finally { g.resolve({ ok: true }); if (ACCT.gate === g) ACCT.gate = null; } };
  window.dsLinkGoogleWithIdToken = tok => ACCT.linkGoogleToken(tok); void tk0; }

/* ---------- one-time offer: a username for accounts made before this update ---------- */
AC.offer = function () { clearTimeout(this.offT); this.offT = setTimeout(() => { try {
    const u = CLOUD.user; if (!u || this.view || !(window.BOOTX ? BOOTX.started : true) || UI.cur !== 'title' || (typeof NET !== 'undefined' && NET.on)) return;
    if (ACCT.hasPw(u)) return; const key = 'ds_acct_offer_' + u.uid; if (localStorage.getItem(key)) return; localStorage.setItem(key, String(Date.now()));
    this.open('complete', { from: 'offer' }); } catch (e) {} }, 1600); };
{ const sh = UI.show; UI.show = function (n) { const r = sh.apply(this, arguments); if (n === 'title') try { AC.offer(); } catch (e) {} return r; }; }

/* ---------- the status chip on the title screen names what is still missing ---------- */
{ const lb0 = CLOUD.label; CLOUD.label = function () { const L = lb0.apply(this, arguments);
    try { if (L.c === 's-ok' && this.user && !ACCT.hasPw(this.user)) return { c: 's-warn', s: T('Add a username to this account', 'Lengkapi akun: buat username') };
      if (L.c === 's-ok' && this.user && !ACCT.hasGoogle(this.user)) return { c: 's-ok', s: L.s + ' · ' + T('Google not linked', 'Google belum terhubung') };
      if (L.c === 's-idle' && !this.user && this.st === 'out') return { c: 's-warn', s: T('No account: progress is on this phone only', 'Belum masuk akun: progres hanya di HP ini') }; } catch (e) {}
    return L; }; }

/* ---------- Account page ---------- */
Object.assign(UIX, {
  acin() { AC.open('login', { from: 'page' }); }, acreg() { AC.open('register', { from: 'page' }); }, aclink() { AC.open('link', { from: 'page' }); },
  acname() { AC.open('complete', { from: 'page' }); }, acpass() { AC.viaGoogle = 0; AC.open('pass', { from: 'page' }); },
  login() { if (CLOUD.user) return; AC.open('login', { from: 'page' }); },
  acid() { const u = CLOUD.user; if (!u) return; const done = () => this.toast(T('Player ID copied', 'ID pemain disalin'), u.uid); try { navigator.clipboard.writeText(u.uid).then(done, done); } catch (e) { done(); } },
  logout(x) { if (x === 'yes' || ACCT.hasGoogle() || !CLOUD.user) { CLOUD.logout(); return; } const b = UIE.querySelector('[data-a="logout"]'); if (b) b.outerHTML = `<button class="danger" data-a="logout:yes">${T('Sign out? Remember your password', 'Keluar? Pastikan ingat password')}</button>`; },
});
{ const hdr = (k, title) => { try { return hd(k, title); } catch (e) { return `<h2>${E(title)}</h2>`; } };
  UI.S.account = function () { const u = CLOUD.user, cfg = CLOUD.configured(), bk = CLOUD.backupInfo(),
      bak = bk ? `<p class="hint">${t('acc.bak', { d: new Date(bk.t).toLocaleString(LANG === 'id' ? 'id-ID' : 'en-GB') })}</p><div class="row"><button data-a="restore">${t('acc.restore')}</button></div>` : '';
    const ch = (typeof DS4 !== 'undefined' && DS4.curCh) ? DS4.curCh() : (SAVE.char || 'sam');
    let face = ''; try { face = portraitURL(ch); } catch (e) { try { face = portraitURL(SAVE.char || 'sam'); } catch (e2) {} }
    if (u) { const name = ACCT.username(u), g = ACCT.googleEmail(u), hasG = ACCT.hasGoogle(u), hasP = ACCT.hasPw(u);
      return `<div class="panel dsacp">${hdr('cloud', t('acc.title'))}
        <div class="acct"><img src="${face}" alt=""><div><b>${E(name || u.displayName || t('player'))}</b><small><button class="dsac-id" data-a="acid" title="${E(u.uid)}">${t('pid', { id: E(u.uid.slice(0, 12)) })}</button></small></div></div>
        <ul class="dsac-ways">
          <li class="${hasP ? 'ok' : 'no'}"><i aria-hidden="true"></i><div><b>${T('Username and password', 'Username dan password')}</b><small>${hasP ? E(name) : T('Not set yet', 'Belum dibuat')}</small></div>${hasP ? `<button data-a="acpass">${T('Change password', 'Ganti password')}</button>` : `<button class="pri" data-a="acname">${T('Add a username', 'Buat username')}</button>`}</li>
          <li class="${hasG ? 'ok' : 'no'}"><i aria-hidden="true"></i><div><b>Google</b><small>${hasG ? T('Linked', 'Terhubung') + (g ? ': ' + E(g) : '') : T('Not linked', 'Belum terhubung')}</small></div>${hasG ? '' : `<button class="pri" data-a="aclink">${T('Link Google', 'Hubungkan Google')}</button>`}</li>
        </ul>
        ${hasG ? '' : `<p class="dsac-warn">${T('This account is not linked to Google. If you forget the username or password it cannot be recovered.', 'Akun ini belum terhubung ke Google. Kalau lupa username atau password, akun tidak bisa dipulihkan.')}</p>`}
        ${!hasP ? `<p class="hint">${T('Adding a username keeps this account as it is: same player ID, same progress.', 'Membuat username tidak mengubah akun ini: ID pemain dan progres tetap sama.')}</p>` : ''}
        <p class="hint">${t('acc.sync')}</p>${CLOUD.stat()}${CLOUD.err && CLOUD.sync === 'err' ? `<p class="hint">${E(CLOUD.msg({ code: CLOUD.err }))}</p>` : ''}
        <div class="row">${CLOUD.conflict ? `<button class="pri" data-a="cfopen">${t('acc.cf')}</button>` : `<button data-a="cpush">${t('acc.push')}</button>`}<button data-a="cpull">${t('acc.pull')}</button><button data-a="logout">${t('acc.out')}</button></div>
        ${bak}<div class="row end"><button data-a="back">${t('back')}</button></div></div>`; }
    const busy = CLOUD.st === 'loading' || CLOUD.st === 'off' || CLOUD.signing, off = !cfg || busy || CLOUD.st === 'offline';
    return `<div class="panel dsacp">${hdr('cloud', t('acc.title'))}
      <div class="acct"><img src="${face}" alt=""><div><b>${t('guest')}</b><small>${AC.oldGuest() ? t('pid', { id: E(CLOUD.guestId()) }) : T('No account yet', 'Belum punya akun')}</small></div></div>
      <p>${t('acc.guest')}</p>${AC.oldGuest() ? `<p class="dsac-keep">${T('The progress on this phone moves into your new account when you register.', 'Saat mendaftar, progres di HP ini ikut pindah ke akun barumu.')}</p>` : ''}${CLOUD.stat()}
      <div class="row"><button class="pri" data-a="acreg" ${off ? 'disabled' : ''}>${T('Register', 'Daftar')}</button><button data-a="acin" ${off ? 'disabled' : ''}>${T('Sign in', 'Masuk')}</button></div>
      ${!cfg ? `<p class="hint">${t('acc.nocfg')}</p>` : !CLOUD.webOrigin() ? `<p class="hint">${t('e.proto')}</p>` : CLOUD.st === 'offline' ? `<p class="hint">${t('acc.gfail')}</p>` : ''}
      <h3>${t('acc.name')}</h3><div class="row"><input id="gnIn" maxlength="16" value="${E(SAVE.set.gname || '')}" placeholder="${t('player')}" autocomplete="off"><button data-a="gname">${t('save')}</button></div>
      ${bak}<div class="row end"><button data-a="back">${t('back')}</button></div></div>`; }; }

/* ---------- admin: download every cloud save as one file before (and after) an update ---------- */
UIX.dsbak = function () { const A = AC; if (A.bakBusy) return; if (!(typeof RB !== 'undefined' && RB.SHOP && RB.SHOP.admin)) { this.toast('Admin', T('Not an administrator.', 'Bukan administrator.')); return; }
  A.bakBusy = true; A.bakMsg = T('Reading saves…', 'Membaca save…'); try { this.rerender(); } catch (e) {}
  (async () => { const m = CLOUD.m, db = CLOUD.db, out = { game: 'DRAGON-SLAYER', project: (typeof FIREBASE_CONFIG !== 'undefined' && FIREBASE_CONFIG.projectId) || '', takenAt: new Date().toISOString(), by: CLOUD.user && CLOUD.user.uid, saves: {}, usernames: {}, board: {} }; let how = 'list', n = 0;
    const put = d => { const x = d.data(); out.saves[d.id] = { save: x.save || '', client: x.client || 0, name: x.name || '', summary: x.summary || null, v: x.v || 0, updatedAt: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0 }; n++; };
    try { let last = null; for (let page = 0; page < 200; page++) { const q = last ? m.query(m.collection(db, 'saves'), m.orderBy(m.documentId()), m.startAfter(last), m.limit(200)) : m.query(m.collection(db, 'saves'), m.orderBy(m.documentId()), m.limit(200)); const s = await m.getDocs(q); if (s.empty) break; s.forEach(put); last = s.docs[s.docs.length - 1]; A.bakMsg = T('Saves read: ', 'Save terbaca: ') + n; try { this.rerender(); } catch (e) {} if (s.size < 200) break; } }
    catch (e) { how = 'board'; /* the rules do not let an admin list the collection: read the accounts the leaderboard knows, one by one */
      try { const s = await m.getDocs(m.query(m.collection(db, 'board'), m.limit(2000))); const ids = []; s.forEach(d => { ids.push(d.id); out.board[d.id] = d.data(); });
        for (const id of ids) { try { const d = await m.getDoc(m.doc(db, 'saves', id)); if (d.exists()) put(d); } catch (e2) {} if (n % 20 === 0) { A.bakMsg = T('Saves read: ', 'Save terbaca: ') + n + ' / ' + ids.length; try { this.rerender(); } catch (e3) {} } } } catch (e2) { A.bakMsg = T('Could not read the saves: ', 'Save tidak bisa dibaca: ') + ((e2 && e2.code) || e2); } }
    try { const s = await m.getDocs(m.query(m.collection(db, 'usernames'), m.limit(5000))); s.forEach(d => { out.usernames[d.id] = d.data().uid || ''; }); } catch (e) {}
    out.count = n; out.how = how; A.bakBusy = false;
    if (n) { const blob = new Blob([JSON.stringify(out)], { type: 'application/json' }), a = D.createElement('a'), ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'); a.href = URL.createObjectURL(blob); a.download = 'dragon-slayer-backup-' + ts + '.json'; D.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      A.bakMsg = T('Backup downloaded: ', 'Backup terunduh: ') + n + T(' saves', ' save') + (how === 'board' ? T(' (accounts on the leaderboard)', ' (akun yang ada di papan peringkat)') : ''); }
    else if (!/read|baca/.test(A.bakMsg)) A.bakMsg = T('No save could be read.', 'Tidak ada save yang bisa dibaca.');
    try { this.rerender(); } catch (e) {} })(); };
if (UI.S.rbadm) { const a0 = UI.S.rbadm; UI.S.rbadm = function () { let h = a0.apply(this, arguments); try { if (typeof RB !== 'undefined' && RB.SHOP && RB.SHOP.admin) {
      const row = `<div class="row dsbak"><button data-a="dsbak" ${AC.bakBusy ? 'disabled' : ''}>${T('Download backup of all saves', 'Unduh backup semua save')}</button><span class="hint">${E(AC.bakMsg || T('One file with every player save. Take one before and after each update.', 'Satu file berisi save semua pemain. Ambil sebelum dan sesudah tiap update.'))}</span></div>`;
      const k = h.lastIndexOf('<div class="row end">'); if (k > 0) h = h.slice(0, k) + row + h.slice(k); } } catch (e) {} return h; }; }

console.log('[ACCT] account screens ready');
})();

/* ---------- z_geral_a_art.js ---------- */
/* =====================================================================
   DS4 | GERAL, the brawler  (part 1: look and moves)
   A third playable hero. He fights with his fists only: no sword is ever
   drawn on him. Slim build, sawo matang skin, wavy hair held by a teal
   headband whose tails trail behind him like a wave.
   Rig and keyframes use the same puppet system as SAM and SYA, so every
   frame is baked to a sprite sheet once and costs nothing per frame after.
   ===================================================================== */
(function () {
'use strict';
const H = hex;
/* palette: skin, hair, outfit */
const SK = mat('#c48558', '#dca274', '#985a34'), SKB = mat('#a86e46', '#c48558', '#7c4626');
const VEST = mat('#1f5a62', '#2f8088', '#12363c'), VESTB = mat('#173f46', '#1f5a62', '#0c2428');
const PANT = mat('#2c2a3a', '#403c52', '#1a1824'), PANTB = mat('#211f2c', '#2c2a3a', '#121018');
const WRAP = mat('#eee2c6', '#fff8e6', '#bba98a'), WRAPB = mat('#cbbd9e', '#eee2c6', '#958566');
const SHOE = mat('#3a2a22', '#56402e', '#21160f'), SASH = mat('#e08a2e', '#ffb860', '#9a5418');
const TEE = mat('#f2f2f7', '#ffffff', '#c2c2da'), TEEB = mat('#cfcfe0', '#f2f2f7', '#9a9ab6'), STRAP = mat('#26232e', '#3d3948', '#131118'), WAIST = mat('#1a1824', '#2c2a3a', '#0e0d14');
const sole = H('#1a100c'), knuckle = H('#c8302c'), seamC = H('#24181c');
window.DS4 = window.DS4 || {};
DS4.GERAL_PAL = { col: '#3fc8b4', col2: '#ffb347' };

function geralRig(sw, ar) {
  /* white T-shirt like his picture, whatever armour is worn; the armour's colour shows on the bag strap */
  const vest = TEE, vestB = TEEB, strap = ar && ar.col ? mat(ar.col) : STRAP;
  return { id: 'geral', thigh: 5, shin: 5, foot: 1, footL: 3, torso: 9, torsoW: 4, uarm: 5, farm: 5, armT: 2, farmT: 2, legT: 2, shinT: 2, legGap: 1, handT: 3, shDrop: 1, hipW: 4, seam: seamC,
    m: { sleeve: SK, fore: SK, hand: WRAP, pauld: vest, thigh: PANT, shin: PANT, boot: sole, torso: vest, belt: WAIST },
    back: { sleeve: SKB, fore: SKB, hand: WRAPB, pauld: vestB, thigh: PANTB, shin: PANTB, boot: sole, torso: vestB },
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = (k, j) => [nx - ts * k + tc * j, ny + tc * k + ts * j];
      /* crew neck, and the sling-bag strap from the shoulder down to the hip */
      { const q = at(0, 0); L.set(q[0], q[1], SK); }
      { const a = at(1, 2), b = at(8, -2); L.line(a[0], a[1], b[0], b[1], strap, 1); } },
    /* wrapped fists: a 3x3 knuckle block with a red knuckle tape line, wraps up the forearm */
    armFx: (L, A, M) => { const hx = Math.round(A[4]), hy = Math.round(A[5]), w = M.hand, wl = RAMP.get(w) ? RAMP.get(w)[0] : w;
      L.rect(hx - 1, hy - 1, 3, 3, w); L.set(hx - 1, hy - 1, wl); L.set(hx, hy - 1, wl);
      const dx = A[2] - A[4], dy = A[3] - A[5], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      L.set(hx + Math.round(ux * 2), hy + Math.round(uy * 2), w); L.set(hx + Math.round(ux * 3), hy + Math.round(uy * 3), w);
      L.set(hx + Math.round(-uy), hy + Math.round(ux), knuckle); },
    legFx: (L, x0, hy, kx, ky, fx, fy, M) => { /* shin wraps above the shoe */ L.set(fx + (kx - fx) * .3, fy + (ky - fy) * .3, M === undefined ? WRAP : WRAP); },
    head: { ax: 5, ay: 10,
      bmp: ['.H..hH.h..',
            'hHh.HHhHh.',
            'hHHhHhHHhh',
            'dhHhhhHhhh',
            'dhHhHhhHhh',
            'dhhhsshbbs',
            'hdhSsssess',
            'dhdSssseSs',
            '.h.dSsssm.',
            '..d.SSs...'],
      pal: { h: H('#241a1c'), H: H('#4d3a32'), d: H('#120c0d'), s: H('#c48558'), S: H('#985a34'), e: H('#2a1812'), b: H('#1c120e'), m: H('#7a3a2c'), w: H('#2fb8b0'), W: H('#9af0e6') },
      faces: { 1: [[7, 6, 's'], [7, 7, 'S']], 2: [[8, 8, 'e'], [7, 8, 'e'], [7, 5, 'b']], 3: [[7, 6, 's'], [6, 6, 'e'], [7, 7, 'e'], [8, 8, 'e']] } },
    w1: null, w2: null,
    base: { t: 9, a1: [42, 118], a2: [26, 132], l1: [26, 22], l2: [-18, 10], w: 0, w2: 0, sc: -60, cu: 10 } };
}
DS4.geralRig = geralRig;

/* ----- keyframes. Pose: t torso lean, a1 front arm [shoulder, elbow], a2 back arm, l1/l2 legs [hip, knee], bf = back arm in front ----- */
const sn = Math.sin, cs = Math.cos, mx0 = v => Math.max(0, v);
const GUARD = { a1: [42, 118], a2: [26, 132] };
const g = o => Object.assign({}, GUARD, o);
const JAB = g({ t: 16, x: 2, a1: [88, 2], l1: [34, 22], l2: [-26, 8], sc: -78, f: 2 });
const CROSS = { t: 24, x: 3, a1: [24, 128], a2: [86, 0], bf: 1, l1: [36, 24], l2: [-34, 4], sc: -82, f: 2 };
const S = SAM_ANIMS;
const ANIMS = {
  idle: { loop: 1, k: [[g({ y: 0 }), 4], [g({ y: 1, a1: [44, 116], a2: [28, 130], l1: [30, 30], l2: [-16, 16], sc: -56, cu: 14 }), 4], [g({ y: 0, f: 0 }), 4], [g({ y: 1, a1: [44, 116], a2: [28, 130], l1: [30, 30], l2: [-16, 16], sc: -64, cu: 8, f: 1 }), 4]] },
  breath: { loop: 1, k: [[g({ t: 6 }), 6], [g({ t: 8, y: 1, a1: [48, 112], l1: [30, 30], l2: [-16, 16], sc: -50, cu: 14 }), 6], [g({ t: 7, a1: [86, 4], sc: -60 }), 2, 'h'], [g({ t: 8, y: 1, l1: [30, 30], l2: [-16, 16], sc: -54 }), 6], [g({ t: 6, f: 1 }), 2]] },
  walk: { loop: 1, n: 12, d: 2 / 3, fn: u => { const p = u * TAU; return { t: 10, y: .6 * Math.abs(sn(p)), a1: [44 + 4 * sn(p), 116], a2: [26 - 4 * sn(p), 130], l1: [22 * sn(p), 6 + 26 * mx0(cs(p))], l2: [22 * sn(p + Math.PI), 6 + 26 * mx0(cs(p + Math.PI))], sc: -70 + 6 * sn(2 * p), cu: 10 }; } },
  run: { loop: 1, n: 12, d: 2 / 3, fn: u => { const p = u * TAU; return { t: 22, y: 1.8 * Math.abs(sn(p)), a1: [10 + 48 * sn(p + Math.PI), 96], a2: [10 + 48 * sn(p), 96], l1: [46 * sn(p), 12 + 66 * mx0(cs(p))], l2: [46 * sn(p + Math.PI), 12 + 66 * mx0(cs(p + Math.PI))], sc: -96 + 8 * sn(2 * p), cu: 4 + 4 * sn(2 * p + 1) }; } },
  jumpStart: { k: [[g({ t: 18, y: 2, l1: [58, 100], l2: [22, 78] }), 2, 'h']] },
  jump: { air: 1, loop: 1, k: [[{ t: 6, a1: [70, 100], a2: [40, 120], l1: [64, 108], l2: [-6, 40], sc: -20, cu: -4 }, 3, 'h'], [{ t: 6, a1: [72, 98], a2: [42, 118], l1: [62, 106], l2: [-8, 42], sc: -12, cu: -8 }, 3, 'h']] },
  fall: { air: 1, loop: 1, k: [[{ t: -2, a1: [100, 60], a2: [-60, 60], l1: [24, 30], l2: [-12, 44], sc: -150, cu: 8 }, 3, 'h'], [{ t: -2, a1: [104, 58], a2: [-64, 58], l1: [22, 28], l2: [-10, 46], sc: -160, cu: -6 }, 3, 'h']] },
  land: { k: [[g({ t: 20, y: 2, l1: [58, 100], l2: [24, 80], sc: -60 }), 2, 'h'], [g({ t: 14, y: 1, l1: [40, 56], l2: [4, 44] }), 1, 'h'], [g({}), 1, 'h']] },
  climb: S.climb, interact: S.interact,
  /* basic five-hit combo: jab, cross, hook, body blow, rising straight */
  atk1: { k: [[g({ t: 6, x: -1, a1: [60, 90] }), 1, 'h'], [JAB, 2, 'h'], [g({ t: 12, x: 1, a1: [70, 50] }), 1], [g({}), 1, 'h']] },
  atk2: { k: [[g({ t: 2, x: 0, a2: [-10, 140] }), 1, 'h'], [CROSS, 2, 'h'], [{ t: 16, x: 2, a1: [30, 124], a2: [60, 70], bf: 1, l1: [30, 24], l2: [-26, 8] }, 1], [g({}), 1, 'h']] },
  atk3: { k: [[g({ t: -4, x: -1, a1: [10, 120], l1: [20, 18], l2: [-22, 10] }), 1, 'h'], [g({ t: 18, x: 2, a1: [96, 52], l1: [36, 26], l2: [-28, 6], sc: -84, f: 2 }), 2, 'h'], [g({ t: 22, x: 3, a1: [112, 84], l1: [36, 26], l2: [-30, 6] }), 1, 'h'], [g({}), 1, 'h']] },
  atk4: { k: [[g({ t: 26, y: 2, x: 0, a2: [-20, 130], l1: [50, 70], l2: [-20, 40] }), 1, 'h'], [{ t: 34, y: 3, x: 3, a1: [30, 120], a2: [72, 8], bf: 1, l1: [56, 78], l2: [-36, 24], sc: -90, f: 2 }, 2, 'h'], [{ t: 28, y: 2, x: 3, a1: [34, 116], a2: [66, 40], bf: 1, l1: [50, 70], l2: [-30, 20] }, 1], [g({}), 1, 'h']] },
  atk5: { k: [[g({ t: -10, y: 3, x: -2, a2: [-40, 130], l1: [40, 70], l2: [-10, 50], sc: -30 }), 2, 'h'], [{ t: 26, y: -2, x: 5, a1: [-20, 80], a2: [104, -6], bf: 1, l1: [56, 50], l2: [-52, 4], sc: -110, cu: 2, f: 2 }, 3, 'h'], [{ t: 22, y: -1, x: 5, a1: [-10, 90], a2: [100, 0], bf: 1, l1: [50, 44], l2: [-48, 6], sc: -104 }, 2, 'h'], [g({ t: 14, x: 3 }), 2], [g({}), 1, 'h']] },
  /* Heavy Fist: coil, then everything into one straight */
  heavy: { k: [[g({ t: -14, y: 3, x: -2, a2: [-56, 136], l1: [44, 76], l2: [-12, 52], sc: -20, cu: 16 }), 2], [g({ t: -16, y: 3, x: -2, a2: [-60, 138], l1: [46, 80], l2: [-12, 54], sc: -16, cu: 18, f: 2 }), 3, 'h'],
    [{ t: 34, y: 0, x: 6, a1: [-36, 70], a2: [92, -2], bf: 1, l1: [56, 44], l2: [-56, 0], sc: -120, cu: 2, f: 2 }, 1, 'h'], [{ t: 36, y: 0, x: 7, a1: [-40, 72], a2: [90, 0], bf: 1, l1: [58, 46], l2: [-58, 0], sc: -124, f: 2 }, 4, 'h'], [g({ t: 18, x: 4, l1: [40, 40], l2: [-32, 10] }), 3], [g({}), 1, 'h']] },
  /* Uppercut: dip, then drive the fist up through the target */
  upslash: { air: 1, k: [[g({ y: -4, t: 24, a1: [6, 150], l1: [58, 96], l2: [10, 74] }), 2, 'h'], [{ y: -1, t: 6, a1: [120, 30], a2: [30, 130], l1: [30, 30], l2: [-12, 14], f: 2, sc: -40 }, 1, 'h'], [{ y: 0, t: -10, a1: [170, 6], a2: [20, 130], l1: [18, 36], l2: [-24, 20], f: 2, sc: 20 }, 4, 'h'], [{ y: 0, t: -4, a1: [150, 30], a2: [30, 120], l1: [24, 34], l2: [-10, 48] }, 3], [{ y: 0, t: -2, a1: [100, 60], a2: [-60, 60], l1: [24, 30], l2: [-12, 44], sc: -150 }, 1, 'h']] },
  runatk: { k: [[g({ t: 30, x: -1, a1: [20, 120], l1: [46, 50], l2: [-40, 20] }), 1, 'h'], [{ t: 38, x: 6, a1: [92, 0], a2: [10, 120], l1: [64, 50], l2: [-60, 0], sc: -110, cu: 2, f: 2 }, 3, 'h'], [{ t: 30, x: 5, a1: [88, 10], a2: [12, 118], l1: [56, 50], l2: [-52, 4], sc: -100 }, 2, 'h'], [g({ t: 16, x: 3 }), 3], [g({}), 1, 'h']] },
  air1: { air: 1, k: [[{ t: 0, a1: [60, 90], a2: [30, 126], l1: [60, 100], l2: [10, 60] }, 1, 'h'], [{ t: 14, a1: [90, 0], a2: [26, 130], l1: [64, 100], l2: [10, 62], sc: -80, f: 2 }, 2, 'h'], [{ t: 6, a1: [70, 60], a2: [30, 126], l1: [50, 80], l2: [0, 54] }, 2, 'h']] },
  air2: { air: 1, k: [[{ t: 4, a1: [30, 126], a2: [-10, 140], l1: [60, 100], l2: [10, 60] }, 1, 'h'], [{ t: 20, a1: [24, 128], a2: [88, 0], bf: 1, l1: [62, 96], l2: [6, 60], sc: -80, f: 2 }, 2, 'h'], [{ t: 8, a1: [30, 124], a2: [60, 70], bf: 1, l1: [50, 80], l2: [0, 54] }, 2, 'h']] },
  air3: { air: 1, k: [[{ t: -12, a1: [176, 4], a2: [170, 10], bf: 1, l1: [40, 70], l2: [-10, 40], sc: -10 }, 2, 'h'], [{ t: 30, a1: [60, -4], a2: [54, 2], bf: 1, l1: [60, 70], l2: [-30, 30], sc: -120, f: 2 }, 1, 'h'], [{ t: 34, a1: [40, 0], a2: [36, 4], bf: 1, l1: [62, 76], l2: [-30, 32], sc: -126, f: 2 }, 3, 'h'], [{ t: 8, a1: [60, 60], a2: [30, 120], l1: [40, 50], l2: [-10, 50] }, 2, 'h']] },
  airdown: { air: 1, loop: 1, k: [[{ t: 44, a1: [10, 0], a2: [16, 0], bf: 1, l1: [-20, 30], l2: [-40, 40], sc: -170, cu: 4, f: 2 }, 2, 'h'], [{ t: 44, a1: [12, 0], a2: [18, 0], bf: 1, l1: [-22, 32], l2: [-42, 42], sc: -176, cu: -4, f: 2 }, 2, 'h']] },
  airdownLand: { k: [[{ t: 40, y: 4, a1: [8, 0], a2: [14, 4], bf: 1, l1: [72, 116], l2: [-26, 64], sc: -80, f: 2 }, 4, 'h'], [g({ t: 18, y: 1, l1: [44, 56], l2: [-20, 30] }), 3], [g({}), 1, 'h']] },
  block: { k: [[g({ t: 2, a1: [60, 104], a2: [48, 116], bf: 1 }), 1, 'h'], [{ t: -2, y: 1, x: -1, a1: [64, 108], a2: [54, 114], bf: 1, l1: [30, 34], l2: [-26, 20] }, 1, 'h']] },
  blockHit: { k: [[{ t: -10, y: 1, x: -4, a1: [70, 104], a2: [58, 112], bf: 1, l1: [24, 30], l2: [-30, 18] }, 2, 'h'], [{ t: -4, y: 1, x: -2, a1: [66, 106], a2: [56, 114], bf: 1, l1: [28, 32], l2: [-28, 20] }, 1, 'h'], [{ t: -2, y: 1, x: -1, a1: [64, 108], a2: [54, 114], bf: 1, l1: [30, 34], l2: [-26, 20] }, 1, 'h']] },
  dodge: { k: [[g({ t: -24, x: -2, y: 3, l1: [50, 70], l2: [-10, 50], sc: 50, cu: 6 }), 3, 'h'], [g({ t: -8, x: -1, y: 1, l1: [34, 36], l2: [-14, 24], sc: 20 }), 2], [g({}), 1, 'h']] },
  roll: S.roll, hurt: S.hurt, knock: S.knock, down: S.down, getup: S.getup, defeat: S.defeat,
  victory: { loop: 1, k: [[{ t: -4, a1: [176, 4], a2: [20, 130], l1: [14, 6], l2: [-14, 6], f: 2, sc: -40, cu: 14 }, 6, 'h'], [{ t: -6, y: 1, a1: [168, 30], a2: [22, 128], l1: [16, 10], l2: [-16, 8], f: 2, sc: -54, cu: 6 }, 3, 'h'], [{ t: -4, a1: [176, 4], a2: [20, 130], l1: [14, 6], l2: [-14, 6], f: 0, sc: -46, cu: -4 }, 6, 'h'], [g({ t: 4, f: 2, sc: -40, cu: 10 }), 4, 'h']] },
  /* Quick Punch: one-two at full speed */
  quick: { loop: 1, k: [[{ t: 18, x: 2, a1: [90, 0], a2: [30, 126], l1: [36, 26], l2: [-28, 8], sc: -84, f: 2 }, 1, 'h'], [{ t: 20, x: 2, a1: [36, 118], a2: [88, 0], bf: 1, l1: [36, 26], l2: [-28, 8], sc: -90, f: 2 }, 1, 'h'], [{ t: 18, x: 2, a1: [94, -4], a2: [30, 126], l1: [36, 26], l2: [-28, 8], sc: -80, f: 2 }, 1, 'h'], [{ t: 20, x: 2, a1: [36, 118], a2: [84, 4], bf: 1, l1: [36, 26], l2: [-28, 8], sc: -94, f: 2 }, 1, 'h']] },
  /* Combo Breaker: hook, cross, uppercut, two-fist blast */
  breaker: { k: [[g({ t: -6, x: -1, a1: [14, 120], l1: [22, 20], l2: [-22, 10] }), 1, 'h'], [g({ t: 20, x: 3, a1: [100, 56], l1: [38, 26], l2: [-30, 6], f: 2 }), 2, 'h'], [CROSS, 2, 'h'], [g({ t: 28, y: 2, x: 3, a1: [8, 150], l1: [50, 76], l2: [-20, 44] }), 1, 'h'], [{ t: -6, y: -2, x: 4, a1: [170, 6], a2: [20, 130], l1: [20, 30], l2: [-26, 20], f: 2, sc: 10 }, 2, 'h'],
    [g({ t: -12, x: 2, a1: [-50, 120], a2: [-60, 130], l1: [30, 40], l2: [-20, 30] }), 2, 'h'], [{ t: 30, x: 7, a1: [90, 0], a2: [86, 2], bf: 1, l1: [60, 50], l2: [-58, 0], sc: -120, cu: 2, f: 2 }, 4, 'h'], [g({ t: 16, x: 4 }), 2], [g({}), 1, 'h']] },
  /* ultimate: Thousand Wave Fist. Gather, barrage, rising finisher */
  special: null,
  ult: { air: 1, k: [[{ y: -3, t: 0, a1: [30, 130], a2: [20, 136], l1: [30, 40], l2: [-20, 30], sc: -30, cu: 18 }, 4, 'h'], [{ y: -4, t: -4, a1: [150, 30], a2: [140, 40], bf: 1, l1: [24, 30], l2: [-18, 24], sc: -10, cu: 22, f: 2 }, 6, 'h'],
    [{ y: 0, t: 20, x: 2, a1: [90, 0], a2: [30, 126], l1: [40, 30], l2: [-30, 8], sc: -90, f: 2 }, 1, 'h'], [{ y: 0, t: 22, x: 2, a1: [36, 118], a2: [88, 0], bf: 1, l1: [40, 30], l2: [-30, 8], sc: -96, f: 2 }, 1, 'h'], [{ y: 0, t: 20, x: 2, a1: [96, -6], a2: [30, 126], l1: [40, 30], l2: [-30, 8], sc: -88, f: 2 }, 1, 'h'], [{ y: 0, t: 22, x: 2, a1: [36, 118], a2: [82, 6], bf: 1, l1: [40, 30], l2: [-30, 8], sc: -100, f: 2 }, 1, 'h'],
    [{ y: 0, t: 20, x: 2, a1: [90, 0], a2: [30, 126], l1: [40, 30], l2: [-30, 8], sc: -92, f: 2 }, 1, 'h'], [{ y: 0, t: 22, x: 2, a1: [36, 118], a2: [88, 0], bf: 1, l1: [40, 30], l2: [-30, 8], sc: -98, f: 2 }, 1, 'h'], [{ y: 0, t: 20, x: 2, a1: [96, -6], a2: [30, 126], l1: [40, 30], l2: [-30, 8], sc: -86, f: 2 }, 1, 'h'], [{ y: 0, t: 22, x: 2, a1: [36, 118], a2: [82, 6], bf: 1, l1: [40, 30], l2: [-30, 8], sc: -102, f: 2 }, 1, 'h'],
    [g({ y: 3, t: 28, x: 2, a1: [4, 150], l1: [56, 90], l2: [0, 60], sc: -60 }), 3, 'h'], [{ y: -6, t: -10, x: 3, a1: [174, 4], a2: [20, 130], l1: [12, 20], l2: [-30, 30], f: 2, sc: 30, cu: 20 }, 8, 'h'], [{ y: -3, t: -4, x: 2, a1: [150, 30], a2: [30, 120], l1: [20, 30], l2: [-14, 30] }, 4], [g({ y: -1 }), 1, 'h']] }
};
ANIMS.special = ANIMS.quick;
DS4.GERAL_ANIMS = ANIMS;
/* Geral's HD art: the picture the owner supplied (cut out, 208x220, lossless WebP, 11 KB) */
const GERAL_HD = 'assets/geral.webp?v=38de0846';
HERO.geral = { name: 'GERAL', rig: geralRig, anims: ANIMS, hp: 104, mp: 64, atk: 10, spd: 2.3, walk: 1.05, jump: 6.05, crit: .12, w: 9, h: 23,
  combo: ['l1', 'l2', 'l3', 'l4', 'l5'], air: ['a1', 'a2', 'a3'], col: '#3fc8b4', col2: '#ffb347', special: 'Quick Punch', ult: 'Thousand Wave Fist',
  tag: 'Bare-knuckle brawler. Fastest feet, shortest reach.', stats: [7, 4, 9, 8], hd: GERAL_HD, brawler: 1 };
})();

/* ---------- z_geral_b_play.js ---------- */
/* =====================================================================
   DS4 | GERAL (part 2: moves, skills with cooldowns, purchase, roster)
   Controls (same buttons as everyone else):
     ATK            jab, cross, hook, body blow, rising straight
     UP + ATK       Uppercut, launches          cooldown 2.5 s
     SPC            Quick Punch, rapid flurry   cooldown 3 s, 20 MP
     HEAVY          Heavy Fist                  cooldown 4 s
     HEAVY in combo Combo Breaker (after a hit lands)  cooldown 6 s
     ULT            Thousand Wave Fist          ult meter
   ===================================================================== */
(function () {
'use strict';
const DS4 = window.DS4 = window.DS4 || {};
const H = hex, TRx = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const PRICE = 5000, QP_MP = 20;
const CD = { qp: 180, hf: 240, cb: 360, up: 150 };
DS4.CD = CD; DS4.PRICE = PRICE;

/* ---------- ownership and choice. SAVE.char keeps 'sam'/'sya' so older versions never meet an unknown hero ---------- */
/* three heroes now, and one of them has no blade: the selection screen is titled after characters */
try { LOC.en['chars.title'] = 'Choose your hero'; LOC.id['chars.title'] = 'Pilih karaktermu'; } catch (e) {}
DS4.owns = () => Array.isArray(SAVE.unlocked) && SAVE.unlocked.includes('geral');
DS4.wantGeral = () => SAVE.ds4ch === 'geral' && DS4.owns();
DS4.curCh = () => DS4.wantGeral() ? 'geral' : (SAVE.char === 'sya' ? 'sya' : 'sam');
DS4.ensure = function () { try { SAVE.eq = SAVE.eq || {}; const e = SAVE.eq.geral; if (!e || typeof e !== 'object') SAVE.eq.geral = { sword: 'iron', armor: 'cloth' };
    if (!SWORDS[SAVE.eq.geral.sword]) SAVE.eq.geral.sword = 'iron'; if (!ARMORS[SAVE.eq.geral.armor]) SAVE.eq.geral.armor = 'cloth';
    SAVE.cleared = SAVE.cleared || {}; if (!SAVE.cleared.geral) SAVE.cleared.geral = {};
    if (!Array.isArray(SAVE.unlocked)) SAVE.unlocked = ['sam', 'sya'];
    if (SAVE.ds4ch && SAVE.ds4ch !== 'geral') SAVE.ds4ch = '';
    if (SAVE.char !== 'sam' && SAVE.char !== 'sya') { if (SAVE.char === 'geral') SAVE.ds4ch = 'geral'; SAVE.char = 'sam'; }
    if (window.MWU && MWU.X && MWU.X.WS) { const w = MWU.X.WS(); if (w && w.eq && !w.eq.geral) w.eq.geral = {}; } } catch (e) { console.warn('[DS4] ensure', e); } };
DS4.ensure();
{ const in0 = CLOUD.install; CLOUD.install = function () { const r = in0.apply(this, arguments); DS4.ensure(); try { HKEY.geral = null; } catch (e) {} return r; }; }
{ const sh0 = UI.show; UI.show = function () { DS4.ensure(); return sh0.apply(this, arguments); }; }

/* who plays in which slot. Slot 0 is SAM's place, slot 1 SYA's; Geral takes the place of the player who chose him (one Geral per match) */
DS4.hostRoster = function () { const r = ['sam', 'sya'], P = NET.peerPf; if (!NET.on) return r;
  if (!P || !P.ds4) { if (DS4.wantGeral() && !DS4.oldWarn) { DS4.oldWarn = 1; UI.toast('GERAL', TRx('Your partner runs an older version: Geral sits this match out.', 'Partnermu memakai versi lama: Geral tidak ikut di pertandingan ini.')); } return r; }
  if (DS4.wantGeral()) r[NET.hi] = 'geral'; else if (P.gx) r[NET.gi] = 'geral'; return r; };
DS4.roster = function () { DS4.ensure();
  if (!G.coop) return [DS4.curCh()];
  if (NET.on) { if (NET.role === 'guest') return (NET.ros || ['sam', 'sya']).slice(); if (NET.inGame && NET.lastRos) return NET.lastRos.slice(); return DS4.hostRoster(); }
  return DS4.wantGeral() ? ['geral', 'sya'] : ['sam', 'sya']; };
const cleanRos = r => { if (!Array.isArray(r) || r.length !== 2) return ['sam', 'sya']; const o = [r[0] === 'geral' ? 'geral' : 'sam', r[1] === 'geral' ? 'geral' : 'sya']; if (o[0] === 'geral' && o[1] === 'geral') o[1] = 'sya'; return o; };

/* ---------- attack table ---------- */
const A = ATK.geral = {
  l1: { a: 'atk1', dur: 14, act: [3, 6], box: [2, -28, 24, 22], dm: .7, kb: [1, 0], nx: 6, lg: 1.2, arc: 'sm', ay: -16, snd: 'gp_jab' },
  l2: { a: 'atk2', dur: 14, act: [3, 6], box: [2, -28, 26, 22], dm: .75, kb: [1.1, 0], nx: 6, lg: 1.3, arc: 'sm', ay: -16, snd: 'gp_jab' },
  l3: { a: 'atk3', dur: 14, act: [3, 7], box: [0, -30, 26, 26], dm: .85, kb: [1.4, -.4], nx: 7, lg: 1.3, arc: 'h2', ay: -16, snd: 'gp_jab' },
  l4: { a: 'atk4', dur: 14, act: [3, 7], box: [2, -22, 26, 20], dm: 1, kb: [1.8, 0], nx: 8, lg: 1.8, arc: 'h', ay: -12, snd: 'gp_jab' },
  l5: { a: 'atk5', dur: 30, act: [6, 12], box: [0, -32, 32, 30], dm: 1.65, kb: [4.6, -2.8], knock: 1, hs: 6, sh: 3, lg: 3.2, arc: 'big', ay: -16, fin: 1, snd: 'gp_heavy' },
  heavy: { a: 'heavy', dur: 42, act: [15, 20], box: [0, -30, 34, 26], dm: 2.5, kb: [4.6, -2.6], knock: 1, heavy: 1, hs: 9, sh: 5, armor: 1, lg: 3.4, arc: 'big', ay: -16, fin: 1, snd: 'gp_heavy' },
  up: { a: 'upslash', dur: 33, act: [6, 13], box: [-2, -50, 26, 48], dm: 1.3, kb: [.4, -6.6], launch: 1, hop: -4.6, hopT: 6, arc: 'up', ay: -18, air: 1, snd: 'gp_upper' },
  run: { a: 'runatk', dur: 27, act: [3, 12], box: [0, -26, 30, 22], dm: 1.3, kb: [3.2, -1.4], knock: 1, lg: 4.6, arc: 'h', ay: -14, snd: 'gp_jab' },
  a1: { a: 'air1', dur: 15, act: [3, 8], box: [0, -30, 26, 26], dm: .7, kb: [.6, -2.2], nx: 6, arc: 'sm', ay: -15, air: 1, fl: 1, snd: 'gp_jab' },
  a2: { a: 'air2', dur: 15, act: [3, 8], box: [0, -30, 26, 26], dm: .75, kb: [.6, -2.4], nx: 6, arc: 'sm', ay: -15, air: 1, fl: 1, snd: 'gp_jab' },
  a3: { a: 'air3', dur: 24, act: [6, 12], box: [-2, -30, 28, 34], dm: 1.2, kb: [1.5, 4], knock: 1, arc: 'v', ay: -14, air: 1, fl: 1, fin: 1, snd: 'gp_heavy' },
  dn: { a: 'airdown', plunge: 1, vx: 2.6, vy: 6.2, box: [-4, -24, 20, 28], dm: 1.1, kb: [1, 2], land: { a: 'airdownLand', dur: 24, box: [-24, -18, 48, 18], dm: 1.5, kb: [2.5, -3.5], knock: 1, hs: 6, sh: 5, fin: 1 } },
  qp: { a: 'quick', dur: 42, act: [4, 33], re: [8, 12, 16, 20, 24, 28, 32], box: [2, -28, 26, 24], dm: .42, kb: [.6, -.3], hs: 1, spc: 1, arcs: [4, 10, 16, 22, 28], arc: 'sm', ay: -16, lg: .8 },
  cb: { a: 'breaker', dur: 51, act: [3, 29], re: [9, 18], box: [0, -30, 28, 28], dm: .8, kb: [1, -.5], armor: 1, hs: 3, sh: 1, arcs: [3, 9, 18], arc: 'h', ay: -16, spc: 1, cb: 1 },
  spc: { dm: .42, kb: [.6, -.3], spc: 1 }, ult: { dm: .5, kb: [.4, -.6], hs: 1, ult0: 1 }
};
const QPF = { dm: 1, kb: [3, -2], hs: 4, sh: 2, spc: 1 };
const CBF = { a: 'breaker', dur: 51, act: [30, 36], box: [0, -32, 36, 30], dm: 2, kb: [5, -3], knock: 1, armor: 1, hs: 8, sh: 5, spc: 1, cb: 1, fin: 1 };
const CBW = { dm: .9, kb: [3.5, -2.5], knock: 1, hs: 3, sh: 2, spc: 1 };
const UB = { dm: .5, kb: [.4, -.6], hs: 1, ult0: 1 }, UF = { dm: 2.6, kb: [1.5, -7], launch: 1, hs: 10, sh: 8, ult0: 1 }, UW = { dm: 1.4, kb: [3, -4], knock: 1, hs: 4, sh: 3, ult0: 1 };
DS4.ATK = { QPF, CBF, CBW, UB, UF, UW };
ARCPAL.geral = 'wave';
PC.wave = ['#ffffff', '#c8fff6', '#7ae8dc', '#2fb8b0', '#1a6a74'];

/* ---------- effect sprites (teal swooshes, the wave), the HUD face and the portrait ---------- */
DS4.art = function () { if (DS4.artOK && SPR.face && SPR.face.geral) return true; if (!SPR.arc || !SPR.wave || !SPR.face || !SPR.face.sam) return false; const WP = [H('#ffffff'), H('#9af0e6'), H('#2fb8b0')];
  SPR.arc.geral = { h: arcFrames(14, 25, 165, 5, WP), h2: arcFrames(14, 150, 290, 5, WP), v: arcFrames(18, 20, 215, 6, WP), up: arcFrames(20, -10, 200, 6, WP), big: arcFrames(24, -30, 230, 8, WP), sm: arcFrames(11, 30, 160, 4, WP) };
  SPR.wave.geral = arcFrames(18, 30, 150, 9, WP);
  SPR.face = SPR.face || {}; SPR.face.geral = pbc(10, 9, p => { const h = DS4.geralRig().head; p.bmp(h.bmp, h.pal, 0, 0); });
  DS4.artOK = 1; return true; };
{ const tryArt = () => { if (!DS4.art()) setTimeout(tryArt, 60); }; tryArt(); }
DS4.portrait = function () { if (DS4._port) return DS4._port; try { const X = window.STORYX, D = X && X.D;
    if (D && !D.chars.geral) D.chars.geral = { name: 'GERAL', color: '#3fc8b4', voice: [560, 'square'], side: 'L', look: { skin: '#c48558', hair: '#2b1d17', style: 'short', eye: '#3a2418', cloth: '#1f5a62', cloth2: '#e08a2e', trim: '#2fb8b0' } };
    DS4._port = HERO.geral.hd; } catch (e) { console.warn('[DS4] portrait', e); try { DS4.art(); DS4._port = faceImg('geral'); } catch (e2) { DS4._port = ''; } }
  if (typeof HDART !== 'undefined' && DS4._port) HDART.geral = DS4._port; return DS4._port; };

/* ---------- sounds: punches need weight, not a blade's swish ---------- */
const GSFX = {
  gp_jab(p) { this.noise(.06, .42, 'lowpass', 1500 * p, 420, 1); this.tone('sine', 170 * p, 60, .08, .45); },
  gp_heavy() { this.noise(.24, .75, 'lowpass', 1000, 70, .8); this.tone('sine', 95, 28, .32, .8); this.tone('square', 190, 60, .14, .16); },
  gp_upper() { this.tone('sawtooth', 210, 760, .18, .14); this.noise(.16, .45, 'bandpass', 600, 2400, 1.2); },
  gp_charge() { this.tone('triangle', 280, 980, .42, .1); this.noise(.4, .18, 'bandpass', 500, 2600, 1.4); },
  gp_wave() { this.noise(1, .6, 'bandpass', 380, 1700, .7); this.tone('sine', 150, 55, .9, .42); [523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, .3, .08, i * .06)); }
};
const playG = (n, p) => { const A = AU; if (!A.ctx || A.ctx.state !== 'running') return; const now = A.ctx.currentTime; if (A.last[n] && now - A.last[n] < .035) return; A.last[n] = now; try { GSFX[n].call(A, p || 1); } catch (e) {} };
{ const s0 = AU.sfx; AU.sfx = function (n, p) { if (!GSFX[n]) return s0.apply(this, arguments); if (NET.emit && NET.depth === 0 && NET.evq.length < 400) NET.evq.push(['sfx', n, p]); NET.depth++; try { playG(n, p); } finally { NET.depth--; } };
  if (NET.orig && NET.orig.sfx) { const o0 = NET.orig.sfx; NET.orig.sfx = function (n, p) { if (GSFX[n]) return playG(n, p); return o0.apply(this, arguments); }; } }

/* ---------- the player ---------- */
const P = Player.prototype;
const isG = p => p && p.ch === 'geral';
const fist = (p, a) => { const b = a && a.box || [0, -28, 24, 22]; return [p.x + p.face * (b[0] + b[2] * .8), p.y + b[1] + b[3] * .45]; };
const impact = (p, a, big) => { const [x, y] = fist(p, a); sparks(x, y, big ? 12 : 6, 'wave', big ? 2.6 : 1.8); if (big || SAVE.set.q > 0) fxAdd({ k: 'ring', set: big ? 'big' : 'ice', x, y }); };
const deny = (p, k) => { AU.sfx('err'); if (G.time - (p.dnT || -99) > 30) { p.dnT = G.time; const s = Math.ceil(p.gcd[k] / 60); label(s + 's', p.x, p.y - 34, '#9af0e6'); } };
{ const u0 = P.update; P.update = function () { if (isG(this)) { const c = this.gcd || (this.gcd = { qp: 0, hf: 0, cb: 0, up: 0 }); for (const k in c) if (c[k] > 0) c[k]--; } return u0.apply(this, arguments); }; }
{ const r0 = P.refresh; P.refresh = function () { const r = r0.apply(this, arguments); if (isG(this)) { this.arc = 'geral'; if (!this.gcd) this.gcd = { qp: 0, hf: 0, cb: 0, up: 0 }; } return r; }; }
{ const d0 = P.dodge; P.dodge = function () { const r = d0.apply(this, arguments); if (isG(this)) this.cool.dodge = 26; return r; }; }
{ const st0 = P.start; P.start = function (k) { if (!isG(this)) return st0.apply(this, arguments); const c = this.gcd || (this.gcd = { qp: 0, hf: 0, cb: 0, up: 0 });
    if (k === 'up') { if (c.up > 0) k = this.st === 'atk' && this.ci < this.H.combo.length ? this.H.combo[Math.min(this.ci, this.H.combo.length - 1)] : 'l1'; else c.up = CD.up; }
    else if (k === 'heavy') { if (c.hf > 0) { deny(this, 'hf'); return; } c.hf = CD.hf; }
    else if (k === 'cb') { if (c.cb > 0) { deny(this, 'cb'); return; } c.cb = CD.cb; }
    st0.call(this, k); if (A[k] && !A[k].plunge) this.ca = A[k];                    /* no weapon-kind timing on bare fists */
    if (k === 'cb') { label(TRx('COMBO BREAKER', 'COMBO BREAKER'), this.x, this.y - 40, '#9af0e6', 1); }
    if (k === 'qp') label(TRx('QUICK PUNCH', 'QUICK PUNCH'), this.x, this.y - 40, '#9af0e6', 1); }; }
{ const ac0 = P.acts; P.acts = function (pad, mx, my) { if (!isG(this)) return ac0.apply(this, arguments); const c = this.gcd || (this.gcd = { qp: 0, hf: 0, cb: 0, up: 0 });
    if (IN.take(pad, 'ult')) { if (this.ult >= 100) { this.startUlt(); return 1; } AU.sfx('err'); }
    if (IN.take(pad, 'spc')) { if (this.mp >= QP_MP && c.qp <= 0) { this.mp -= QP_MP; c.qp = CD.qp; this.start('qp'); return 1; } if (c.qp > 0) deny(this, 'qp'); else AU.sfx('err'); }
    if (IN.take(pad, 'potion')) this.potion();
    if (IN.take(pad, 'dodge') && this.cool.dodge <= 0) { this.dodge(mx); return 1; }
    if (IN.take(pad, 'heavy')) { if (!this.onGround) { this.start('dn'); return 1; } if (c.hf <= 0) { this.start('heavy'); return 1; } deny(this, 'hf'); return 0; }
    if (IN.take(pad, 'atk') || (pad.down.atk && this.t > 3 && this.st === 'free')) {
      if (!this.onGround) { if (my > .5) { this.start('dn'); return 1; } const l = this.H.air; if (this.ai < l.length) { this.start(l[this.ai++]); return 1; } return 0; }
      if (my < -.5) { if (this.nearChest()) return 0; if (c.up <= 0) { this.start('up'); return 1; } }
      if (this.runT > 16) { this.start('run'); return 1; }
      this.ci = 0; this.start(this.H.combo[0]); return 1; }
    return 0; }; }
{ const at0 = P.attack; P.attack = function (pad, mx, my) { if (!isG(this)) return at0.apply(this, arguments); let a = this.ca; const t = this.t, c = this.gcd;
    /* Combo Breaker: HEAVY while a basic combo is connecting */
    if (pad.buf.heavy > 0 && a && a.nx && !a.air && this.onGround && this.hs.size && t >= a.act[0]) { IN.take(pad, 'heavy');
      if (c.cb <= 0) { this.start('cb'); return; } if (t > a.act[1] && c.hf <= 0) { this.start('heavy'); return; } deny(this, c.cb > 0 ? 'cb' : 'hf'); }
    if (a === A.heavy && t < 15) { if (t === 1) AU.sfx('gp_charge'); if (t % 2 === 0) { const an = rnd(TAU); pt(this.x - this.face * 4 + Math.cos(an) * 16, this.y - 14 + Math.sin(an) * 14, -Math.cos(an) * 1.6, -Math.sin(an) * 1.6, 10, PC.wave, 1, 0, 1); } }
    if (a === A.cb && t === 29) { this.ca = a = CBF; this.hs.clear(); }
    const n0 = this.hs.size; at0.call(this, pad, mx, my); const hit = this.hs.size > n0;
    if (hit) impact(this, this.ca, !!(this.ca.heavy || this.ca.knock || this.ca === CBF));
    if (this.st !== 'atk') return;
    if (a === A.heavy && t === 15) { quake(this.x + this.face * 26, this.y, 5); ring(this.x + this.face * 22, this.y - 14, 'ice'); G.shake = Math.max(G.shake, 4); }
    if (this.ca === A.qp && t === 35) { this.hs.clear(); if (this.hitTest(QPF, [2, -30, 30, 26])) impact(this, A.qp, true); fxAdd({ k: 'arc', set: 'geral', n: 'big', x: this.x + this.face * 8, y: this.y - 16, face: this.face }); AU.sfx('gp_heavy'); }
    if (this.ca === A.qp && t % 4 === 1 && t < 33 && SAVE.set.q > 0) fxAdd({ k: 'ghost', S: this.S, an: this.an, at: this.at, x: this.x + this.face * 3, y: this.y, face: this.face, col: '#7ae8dc' });
    if (this.ca === CBF && t === 31) { G.shots.push({ kind: 'wave', set: 'geral', x: this.x + this.face * 18, y: this.y - 15, vx: this.face * 4.6, vy: 0, dmg: 0, from: 'p', src: this, life: 34, r: 13, pierce: 1, hs: new Set(), a: CBW, t: 0, ghost: 1 }); AU.sfx('gp_wave'); G.shake = Math.max(G.shake, 4); ring(this.x + this.face * 16, this.y - 14, 'big'); } }; }

/* ultimate: Thousand Wave Fist */
{ const su0 = P.startUlt; P.startUlt = function () { if (isG(this)) this.H.ult = TRx('THOUSAND WAVE FIST', 'TINJU SERIBU OMBAK'); return su0.apply(this, arguments); }; }
{ const ul0 = P.ultimate; P.ultimate = function () { if (!isG(this)) return ul0.apply(this, arguments); const t = this.t; this.vx = 0; this.vy = 0; this.noG = 1; this.inv = 10;
    if (t < 30) { if (t % 2 === 0) { const an = rnd(TAU); pt(this.x + Math.cos(an) * 30, this.y - 14 + Math.sin(an) * 26, -Math.cos(an) * 2, -Math.sin(an) * 2, 14, PC.wave, 1, 0, 1); } if (t === 10) { AU.sfx('ultcharge'); ring(this.x, this.y - 14, 'ice'); } }
    if (t >= 30 && t < 54) { this.x += this.face * .35; if (t % 3 === 0) { this.hs.clear(); if (this.hitTest(UB, [0, -32, 40, 32])) { const [x, y] = fist(this, { box: [0, -32, 40, 32] }); sparks(x + rnd(-6, 6), y + rnd(-8, 8), 4, 'wave', 2); } AU.sfx('gp_jab', 1 + (t % 9) * .05); }
      if (t % 2 === 0) { fxAdd({ k: 'arc', set: 'geral', n: 'sm', x: this.x + this.face * (14 + rnd(0, 12)), y: this.y - 10 - rnd(0, 14), face: this.face, flip: (t / 2) & 1 }); if (SAVE.set.q > 0) fxAdd({ k: 'ghost', S: this.S, an: this.an, at: this.at, x: this.x + this.face * rnd(2, 8), y: this.y, face: this.face, col: '#7ae8dc' }); } }
    if (t === 63) { this.hs.clear(); this.hitTest(UF, [-6, -64, 42, 62]); AU.sfx('gp_heavy'); AU.sfx('ult'); G.shake = 10; G.flash = 6; ring(this.x + this.face * 10, this.y - 20, 'big'); quake(this.x, this.y, 6);
      for (const d of [1, -1]) G.shots.push({ kind: 'wave', set: 'geral', x: this.x + d * 16, y: this.y - 16, vx: d * 5.2, vy: 0, dmg: 0, from: 'p', src: this, life: 44, r: 16, pierce: 1, hs: new Set(), a: UW, t: 0, ghost: 1 });
      AU.sfx('gp_wave'); for (let i = 0; i < 18; i++) pt(this.x + rnd(-18, 18), this.y - rnd(0, 6), rnd(-1.2, 1.2), rnd(-4, -1.5), rndi(18, 30), PC.wave, 2, .12, 1); }
    if (t > 63 && t < 86 && t % 3 === 0) pt(this.x + this.face * rnd(0, 10), this.y - 40 - rnd(0, 20), rnd(-.5, .5), rnd(-1, .2), 16, PC.wave, 1, .05, 1);
    if (t >= 100) { this.st = 'free'; G.dim = 0; } }; }

/* the rig never holds a blade, whatever is equipped (the weapon only adds its power to the fists) */
if (window.MWU) { const dr0 = MWU.dress; MWU.dress = function (ch, R, e) { R = dr0 ? dr0.apply(this, arguments) : R; if (ch === 'geral' && R) { R.w1 = null; R.w2 = null; } return R; };
  const dd0 = MWU.dressed; MWU.dressed = function (ch, H0, e, R) { if (ch === 'geral') e = Object.assign({}, e, { sword: 'iron' }); return dd0 ? dd0.call(this, ch, H0, e, R) : undefined; }; }

/* ---------- multiplayer: loadout, roster and the Geral player's own gear ---------- */
/* PvP balance (measured with a same-device duel, button-mash pattern, 12 s): SAM 21.0, SYA 12.4, Geral 11.0 % of HP per second.
   Fists are lighter than swords, so in duels Geral's hits get +15% (about SYA's level, below SAM). His Uppercut pops the
   opponent up a little; there is still no knockdown and no juggle (PvP hit pause and invulnerability stay as they were). */
DS4.PVP_DMG = 1.15;
{ const h0 = PVP.hit; PVP.hit = function (att, q, a, dir) { if (!att || att.ch !== 'geral' || !att.s) return h0.apply(this, arguments);
    const s = att.s, m = s.dmgMul; s.dmgMul = m * DS4.PVP_DMG; let r; try { r = h0.apply(this, arguments); } finally { s.dmgMul = m; }
    if (r === 'hit' && a && a.launch && !a.ult0 && q && q.alive && q.st === 'hurt') { q.vy = Math.min(q.vy || 0, -3.4); q.onGround = false; }
    return r; }; }

if (window.PVP) {
  const cl0 = PVP.clean; PVP.clean = function (p) { const o = cl0.apply(this, arguments); p = p || {}; const e = (p.eq && p.eq.geral) || {};
    o.eq.geral = { sword: SWORDS[e.sword] ? e.sword : 'iron', armor: ARMORS[e.armor] ? e.armor : 'cloth' }; o.ds4 = p.ds4 === 1 ? 1 : 0; o.gx = p.gx === 1 ? 1 : 0; return o; };
  const mp0 = PVP.myPf; PVP.myPf = function () { DS4.ensure(); const o = mp0.apply(this, arguments); o.ds4 = 1; o.gx = DS4.wantGeral() ? 1 : 0; return o; };
  const pf0 = PVP.pfFor; PVP.pfFor = function (ch) { if (ch === 'geral' && NET.on && NET.role === 'host' && NET.peerPf && G.lvl) { const r = NET.lastRos || DS4.hostRoster();
      if (r[NET.gi] === 'geral') { const Pp = Object.assign({}, NET.peerPf); if (G.lvl.i === 9) Pp.lvl = 20; return Pp; } } return pf0.apply(this, arguments); };
  const in0 = PVP.intro; PVP.intro = function () { const r = G.coop ? DS4.roster() : ['sam', 'sya']; if (r[0] === 'sam' && r[1] === 'sya') return in0.apply(this, arguments);
    let el = document.getElementById('pvpi'); if (el) el.remove(); el = document.createElement('div'); el.id = 'pvpi'; el.setAttribute('aria-hidden', 'true'); const art = ch => ch === 'geral' ? DS4.portrait() : HDART[ch];
    el.innerHTML = `<div class="h l"><img src="${art(r[0])}" alt="" style="image-rendering:pixelated"><b>${HERO[r[0]].name}</b><span>${esc(this.nameOf(0))}</span></div><div class="h r"><img src="${art(r[1])}" alt="" style="image-rendering:pixelated"><b>${HERO[r[1]].name}</b><span>${esc(this.nameOf(1))}</span></div><i class="vs">VS</i>`;
    document.body.appendChild(el); setTimeout(() => el.classList.add('out'), 1700); setTimeout(() => el.remove(), 2100); };
}
{ const s0 = NET.send; NET.send = function (o) { if (o && o.t === 'start' && this.role === 'host') { const r = DS4.hostRoster(); this.lastRos = r; o.ros = r;
      if (r.includes('geral')) { o.eq = Object.assign({}, o.eq || {}); o.eq.geral = r[this.hi] === 'geral' ? SAVE.eq.geral : (this.peerPf && this.peerPf.eq.geral) || { sword: 'iron', armor: 'cloth' }; } }
    return s0.call(this, o); }; }
{ const gs0 = NET.guestStart; NET.guestStart = function (m) { this.ros = cleanRos(m && m.ros); try { HKEY.geral = null; } catch (e) {} return gs0.apply(this, arguments); }; }
{ const e0 = NET.end; NET.end = function () { this.lastRos = null; this.ros = null; return e0.apply(this, arguments); }; }
{ const bh0 = window.bakeHero; window.bakeHero = function (ch) {
    if (ch === 'geral' && NET.on && NET.role === 'host' && NET.peerPf && (NET.lastRos || [])[NET.gi] === 'geral') { const e = NET.peerPf.eq.geral, key = 'peer|' + e.sword + '|' + e.armor; if (HKEY.geral === key && HSHEET.geral) return;
      const R = HERO.geral.rig(SWORDS[e.sword], ARMORS[e.armor]); R.w1 = R.w2 = null; HSHEET.geral = bakeAll(R, HERO.geral.anims, HFW, HFH, HOX, HOY); HKEY.geral = key; return; }
    if (ch === 'geral') DS4.ensure(); return bh0.apply(this, arguments); }; }
{ const sl0 = window.startLevel; window.startLevel = function () { DS4.ensure(); DS4.art(); return sl0.apply(this, arguments); }; }

/* ---------- HUD: the four skill cooldowns beside Geral's bars ---------- */
{ const hd0 = window.drawHUD; const ICO = [['qp', 'Q'], ['hf', 'H'], ['cb', 'C'], ['up', 'U']];
  window.drawHUD = function (c) { if (!SPR.face.geral) DS4.art(); hd0.apply(this, arguments); try { const VW = G.SW; G.players.forEach((p, i) => { if (!isG(p) || !p.gcd) return; const r = i === 1;
      ICO.forEach(([k, l], j) => { const x = r ? VW - 24 - 104 - (j + 1) * 11 : 24 + 104 + j * 11, y = 5, cd = p.gcd[k] / CD[k], ok = cd <= 0 && (k !== 'qp' || p.mp >= QP_MP);
        c.fillStyle = '#1a1224'; c.fillRect(x - 1, y - 1, 11, 11); c.fillStyle = ok ? '#1f5a62' : '#2a2030'; c.fillRect(x, y, 9, 9);
        if (cd > 0) { c.fillStyle = 'rgba(8,6,14,.75)'; c.fillRect(x, y, 9, Math.ceil(9 * cd)); }
        txt(c, l, x + 5, y + 2, ok ? '#c8fff6' : '#6a6478', 1, 1); if (ok) { c.fillStyle = '#7ae8dc'; c.fillRect(x, y + 8, 9, 1); } }); }); } catch (e) {} }; }
/* touch buttons show the remaining cooldown as a dark sweep (written at most 10 times a second, only when it changes) */
{ const css = document.createElement('style'); css.textContent = '#touch .tb.ds4cd::after{content:"";position:absolute;top:0;right:0;bottom:0;left:0;inset:0;border-radius:50%;pointer-events:none;background:conic-gradient(rgba(4,2,8,.72) calc(var(--cd,0) * 1turn),transparent 0)}'; document.head.appendChild(css);
  const last = {}; setInterval(() => { try { const p = G.state === 'play' && G.players && G.players[NET.on ? (NET.role === 'guest' ? NET.gi : NET.hi) : 0]; const on = isG(p) && p.gcd;
      for (const [b, k] of [['spc', 'qp'], ['heavy', 'hf']]) { const v = on ? Math.round(Math.max(0, p.gcd[k] / CD[k]) * 20) / 20 : 0; if (last[b] === v) continue; last[b] = v; const el = TCH.querySelector('[data-b="' + b + '"]'); if (!el) continue; el.classList.toggle('ds4cd', v > 0); el.style.setProperty('--cd', v); } } catch (e) {} }, 100); }

/* ---------- buy and choose ---------- */
DS4.buy = function () { DS4.ensure(); if (DS4.owns()) { UI.toast('GERAL', TRx('Already yours.', 'Sudah kamu miliki.')); return; }
  if (SAVE.gold < PRICE) { AU.sfx('err'); UI.toast('GERAL', TRx('You need ' + PRICE.toLocaleString('en-US') + ' gold.', 'Butuh ' + PRICE.toLocaleString('id-ID') + ' emas. Emasmu: ' + (SAVE.gold | 0).toLocaleString('id-ID') + '.')); return; }
  SAVE.gold -= PRICE; SAVE.unlocked.push('geral'); SAVE.ds4ch = 'geral'; saveGame(); try { CLOUD.queue(1); } catch (e) {}
  AU.sfx('levelup'); try { UI.note('level', { t: TRx('GERAL joins you', 'GERAL bergabung'), s: TRx('Saved to your account. Picked as your hero.', 'Tersimpan di akunmu dan langsung dipilih.'), ic: 'crown' }); } catch (e) { UI.toast('GERAL', TRx('Joined your team', 'Bergabung dengan timmu')); }
  try { UI.rerender ? UI.rerender() : UI.show(UI.cur); } catch (e) {} };
DS4.pick = function (ch) { DS4.ensure(); if (ch === 'geral') { if (!DS4.owns()) return; SAVE.ds4ch = 'geral'; } else { SAVE.ds4ch = ''; SAVE.char = ch === 'sya' ? 'sya' : 'sam'; }
  saveGame(); if (NET.on && NET.peer) try { NET.send({ t: 'pf', p: PVP.myPf() }); } catch (e) {} };
{ const wb0 = UIX.wbuy; UIX.wbuy = function (k) { if (k === 'geral') return DS4.buy.call(this); return wb0.apply(this, arguments); }; }
UIX.sel = function (x) { DS4.pick(x); this.show('chars'); };
UIX.ds4pick = function (x) { DS4.pick(x); UI.toast(TRx('Hero', 'Karakter'), (HERO[x] || HERO.sam).name); try { UI.rerender ? UI.rerender() : UI.show(UI.cur); } catch (e) {} };

const skills = () => [[TRx('Quick Punch', 'Quick Punch'), 'SPC', TRx('rapid flurry, 3 s, 20 MP', 'pukulan cepat bertubi-tubi, 3 dtk, 20 MP')], [TRx('Heavy Fist', 'Heavy Fist'), 'HEAVY', TRx('huge damage, 4 s', 'damage besar, 4 dtk')],
  [TRx('Combo Breaker', 'Combo Breaker'), TRx('HEAVY in a combo', 'HEAVY saat kombo kena'), TRx('punch chain + shockwave, 6 s', 'rentetan pukulan + gelombang kejut, 6 dtk')], [TRx('Uppercut', 'Uppercut'), '↑ + ATK', TRx('launches the enemy, 2.5 s', 'melontarkan musuh, 2,5 dtk')],
  [TRx('Thousand Wave Fist', 'Tinju Seribu Ombak'), 'ULT', TRx('ultimate barrage and tidal wave', 'rentetan tinju dan ombak raksasa')]];
DS4.card = function () { const H0 = HERO.geral, own = DS4.owns(), on = DS4.wantGeral(), nm = ['power', 'guard', 'speed', 'crit'], si = ['sword', 'shield', 'wing', 'eye'];
  const ic = k => { try { return img(k, 'si'); } catch (e) { return ''; } };
  const btn = !own ? `<button class="pri" data-a="wbuy:geral" ${SAVE.gold < PRICE ? 'disabled' : ''}>${ic('coin')}${PRICE.toLocaleString(TRx('en-US', 'id-ID'))}</button>${SAVE.gold < PRICE ? `<small class="ds4need">${TRx('Your gold: ', 'Emasmu: ')}${(SAVE.gold | 0).toLocaleString(TRx('en-US', 'id-ID'))}</small>` : ''}`
    : `<button data-a="sel:geral" ${on ? 'disabled' : ''}>${on ? t('selected') : t('select', { n: H0.name })}</button>`;
  return `<div class="card hero ds4g ${on ? 'on' : ''} ${own ? '' : 'locked'}" style="--c:${H0.col}"><div class="pvw"><img class="art" src="${DS4.portrait()}" alt="GERAL" style="image-rendering:pixelated"><canvas data-pv="geral" width="64" height="56"></canvas></div><div class="ci"><h3>GERAL${own ? '' : ` <span class="ds4tag">${TRx('NEW', 'BARU')}</span>`}</h3><p>${TRx('Bare-knuckle brawler. Fastest feet and highest jump, shortest reach. Equipped weapons only add their power to his fists.', 'Petarung tangan kosong. Paling lincah dan lompatan paling tinggi, jangkauan paling pendek. Senjata yang dipasang hanya menambah kekuatan tinjunya.')}</p>
    <div class="stats">${H0.stats.map((v, i) => `<label>${ic(si[i])}<em>${t('stat.' + nm[i])}</em><span><i style="width:${v * 10}%"></i></span><b>${v}</b></label>`).join('')}</div>
    <ul class="ds4sk">${skills().map(s => `<li><b>${s[0]}</b><kbd>${s[1]}</kbd><small>${s[2]}</small></li>`).join('')}</ul>${btn}</div></div>`; };
{ const c0 = UI.S.chars; UI.S.chars = function () { let h = c0.apply(this, arguments); DS4.ensure(); try { if (!HSHEET.geral) { HKEY.geral = null; bakeHero('geral'); } } catch (e) {}
    if (DS4.wantGeral()) h = h.replace(/<div class="card hero on"/g, '<div class="card hero"').replace(/<button data-a="sel:(sam|sya)" disabled>[^<]*<\/button>/g, (m, ch) => `<button data-a="sel:${ch}">${t('select', { n: HERO[ch].name })}</button>`);
    const k = h.indexOf('</div><div class="row">'); return k > 0 ? h.slice(0, k) + DS4.card() + h.slice(k) : h + DS4.card(); }; }
{ const w0 = UI.S.wshop; if (w0) UI.S.wshop = function () { let h = w0.apply(this, arguments); const own = DS4.owns();
    const row = `<li class="wr ds4row"><span class="ic"><img src="${DS4.portrait()}" alt="" style="image-rendering:pixelated"></span><div class="tx"><b>GERAL</b><small>${TRx('New hero · bare-knuckle brawler. Yours for good once bought.', 'Karakter baru · petarung tinju. Setelah dibeli, tersimpan permanen di akunmu.')}</small></div><div class="acts">${own ? `<span class="tag">${TRx('Owned', 'Dimiliki')}</span><button data-a="ds4pick:geral" ${DS4.wantGeral() ? 'disabled' : ''}>${DS4.wantGeral() ? t('selected') : TRx('Use', 'Pakai')}</button>` : `<button class="pri" data-a="wbuy:geral" ${SAVE.gold < PRICE ? 'disabled' : ''}>${(() => { try { return img('coin', 'ci'); } catch (e) { return ''; } })()}${PRICE}</button>`}</div></li>`;
    const k = h.indexOf('<ul class="items wl">'); return k >= 0 ? h.slice(0, k + 21) + `<li class="ds4hd"><b>${TRx('Heroes', 'Karakter')}</b></li>` + row + `<li class="ds4hd"><b>${TRx('Items', 'Item')}</b></li>` + h.slice(k + 21) : h; }; }
/* Geral in the gear screens, once owned */
const whoBtn = (h, act, cur) => { if (!DS4.owns()) return h; return h.replace(new RegExp('(<button class="seg[^"]*" data-a="' + act + ':sya"[^>]*>SYA</button>)'), (m) => m + `<button class="seg ${cur === 'geral' ? 'on' : ''}" data-a="${act}:geral">GERAL</button>`); };
{ const i0 = UI.S.inv; UI.S.inv = function () { DS4.ensure(); return whoBtn(i0.apply(this, arguments), 'who', this.who); }; }
if (UI.S.wbag) { const b0 = UI.S.wbag; UI.S.wbag = function () { DS4.ensure(); return whoBtn(b0.apply(this, arguments), 'wwho', window.MWU && MWU.ui ? MWU.ui.who : ''); }; }
/* the co-op / duel room says who plays Geral */
for (const n of ['room', 'pvproom']) if (UI.S[n]) { const r0 = UI.S[n]; UI.S[n] = function () { let h = r0.apply(this, arguments); try { if (!NET.on || !DS4.owns()) return h; const me = DS4.wantGeral();
      const line = `<div class="row ds4room"><span class="lb">GERAL</span><button class="seg ${me ? 'on' : ''}" data-a="ds4room:1">${TRx('Play as Geral', 'Main sebagai Geral')}</button><button class="seg ${me ? '' : 'on'}" data-a="ds4room:0">${(HERO[SAVE.char] || HERO.sam).name}</button><span class="hint">${TRx('One Geral per match; if both choose him, the host plays him.', 'Satu Geral per pertandingan; kalau keduanya memilih, host yang memakai.')}</span></div>`;
      const k = h.lastIndexOf('<div class="row end">'); return k > 0 ? h.slice(0, k) + line + h.slice(k) : h + line; } catch (e) { return h; } }; }
UIX.ds4room = function (x) { DS4.pick(x === '1' ? 'geral' : SAVE.char); this.rerender ? this.rerender() : this.show(this.cur); };

const css = document.createElement('style'); css.id = 'ds4-geral-css'; css.textContent = `
.card.ds4g .art{image-rendering:pixelated;background:radial-gradient(ellipse at 50% 70%,#1f5a62 0,#0b1a1e 70%)}
.card.ds4g.locked .art{filter:saturate(.55) brightness(.8)}
.ds4tag{display:inline-block;margin-left:6px;padding:0 6px;font-size:.7em;letter-spacing:.08em;color:#06201e;background:#7ae8dc;border-radius:2px;vertical-align:2px}
.ds4sk{list-style:none;margin:6px 0;padding:0;display:grid;gap:2px}
.ds4sk li{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:6px;font-size:12.5px;line-height:1.3}.ds4sk li small{flex:1 1 150px}
.ds4sk b{color:#c8fff6;font-weight:600;white-space:nowrap}.ds4sk kbd{font:inherit;font-size:11px;color:#1a0d05;background:#e6b65c;padding:0 4px;border-radius:2px;white-space:nowrap}.ds4sk small{color:var(--dim,#b3a391)}
.ds4need{display:block;font-size:12px;color:#ff9a8a;margin-top:2px}
.ds4hd{background:none!important;border:0!important;padding:6px 2px 2px!important}.ds4hd b{font-size:12px;letter-spacing:.08em;color:var(--gold,#e6b65c)}
.ds4row .ic img{width:32px;height:32px;object-fit:cover;object-position:50% 20%}
.ds4room{align-items:center;gap:6px}
`; document.head.appendChild(css);
console.log('[DS4] Geral ready: price ' + PRICE + ' gold');

/* title art safety net: if a hero's canvas ever comes up empty (seen on a phone: SAM and SYA missing from the title), put the stored portrait back */
DS4.heroCheck = function () { try { for (const el of document.querySelectorAll('.dsHero [data-hero]')) { const c = el.querySelector('canvas'), id = el.dataset.hero; if (!c || !HDART[id]) continue;
      let seen = 0; const x = c.getContext('2d'), w = c.width, h = c.height; for (const [fx, fy] of [[.5, .3], [.5, .5], [.4, .6], [.6, .6], [.5, .8]]) if (x.getImageData((w * fx) | 0, (h * fy) | 0, 1, 1).data[3] > 8) seen++;
      if (!seen) { el.textContent = ''; const im = new Image(); im.alt = ''; im.src = HDART[id]; el.appendChild(im); el.classList.remove('hd'); console.warn('[DS4] title art for ' + id + ' was empty, portrait restored'); } } } catch (e) {} };
{ const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments); if (n === 'title') { clearTimeout(DS4._hc1); clearTimeout(DS4._hc2); DS4._hc1 = setTimeout(DS4.heroCheck, 1200); DS4._hc2 = setTimeout(DS4.heroCheck, 5200); } return r; }; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(DS4.heroCheck, 600); });
})();

/* ---------- z_music.js ---------- */
/* =====================================================================
   DS4 | MUSIC
   New background themes: calm fantasy-adventure pieces written for the
   game (original, no licence needed). Each is rendered once by the
   browser into a short audio loop (no audio file to download, 0 KB), then
   played as a seamless loop: no per-note work while you play, so it is
   also lighter than the old note-by-note music.
     Lantern Road   title, lobby, camp            G major, 3/4, harp + pad + flute
     Green Horizon  forest, village, snow maps    D major, flute over harp
     Quiet Depths   caves, castles, lairs         A dorian, bells over a warm drone
   Boss, dragon and story music stay as they were. Settings: music volume,
   a mute switch, and a choice between the new and the classic music.
   ===================================================================== */
(function () {
'use strict';
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
/* chord = [root midi, intervals] ; melody bars = [[beat, beats, midi], ...] */
const C3 = { maj: [0, 4, 7], min: [0, 3, 7], sus: [0, 5, 7], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const THEMES = {
  lantern: { name: 'Lantern Road', bpm: 70, meter: 3, arp: [0, 1, 2, 3, 2, 1], arpStep: .5, flute: 1, bells: 0,
    chords: [[55, 'maj'], [50, 'maj', 54], [52, 'min'], [48, 'maj'], [55, 'maj', 59], [57, 'min'], [50, 'maj'], [50, 'sus'], [52, 'min'], [48, 'maj'], [55, 'maj'], [50, 'maj'], [52, 'min'], [48, 'maj'], [57, 'm7'], [50, 'maj']],
    mel: [[[0, 2, 83], [2, 1, 81]], [[0, 2, 81], [2, 1, 74]], [[0, 1.5, 79], [1.5, .5, 78], [2, 1, 76]], [[0, 3, 76]], [[0, 1, 74], [1, 1, 79], [2, 1, 83]], [[0, 2, 84], [2, 1, 83]], [[0, 3, 81]], [[1, 2, 78]],
      [[0, 2, 83], [2, 1, 79]], [[0, 2, 88], [2, 1, 86]], [[0, 1.5, 86], [1.5, 1.5, 83]], [[0, 3, 81]], [[0, 1, 79], [1, 1, 81], [2, 1, 83]], [[0, 1, 84], [1, 1, 83], [2, 1, 79]], [[0, 2, 81], [2, 1, 76]], [[0, 3, 78]]] },
  horizon: { name: 'Green Horizon', bpm: 84, meter: 4, arp: [0, 1, 2, 3, 4, 3, 2, 1], arpStep: .5, flute: 1, bells: 1, shaker: 1,
    chords: [[50, 'maj'], [45, 'maj', 49], [47, 'min'], [43, 'maj'], [50, 'maj', 54], [52, 'min'], [43, 'maj'], [45, 'maj'], [43, 'maj'], [45, 'maj'], [54, 'min'], [47, 'min'], [43, 'maj'], [50, 'maj', 54], [52, 'min'], [45, 'sus']],
    mel: [[[0, 1, 69], [1, 1, 74], [2, 1.5, 78], [3.5, .5, 76]], [[0, 2, 76], [2, 1, 73], [3, 1, 69]], [[0, 1, 71], [1, 1, 74], [2, 1, 78], [3, 1, 81]], [[0, 3, 79], [3, .5, 78], [3.5, .5, 76]],
      [[0, 1.5, 78], [1.5, .5, 81], [2, 1, 83], [3, 1, 81]], [[0, 1, 79], [1, 1, 78], [2, 2, 76]], [[0, 1, 74], [1, 1, 76], [2, 1, 79], [3, 1, 83]], [[0, 4, 81]],
      [[0, 1.5, 83], [1.5, .5, 81], [2, 2, 79]], [[0, 1, 81], [1, .5, 79], [1.5, .5, 78], [2, 2, 76]], [[0, 1, 78], [1, 1, 81], [2, 2, 85]], [[0, 3, 83]],
      [[0, 1, 86], [1, 1, 83], [2, 1, 79], [3, 1, 83]], [[0, 2, 81], [2, 1, 78], [3, 1, 74]], [[0, 1, 76], [1, 1, 79], [2, 1, 83], [3, 1, 81]], [[0, 2, 81], [2, 2, 73]]] },
  depths: { name: 'Quiet Depths', bpm: 62, meter: 4, arp: [0, 2, 1, 3], arpStep: 1, flute: 0, bells: 2, drone: 1,
    chords: [[45, 'min'], [45, 'maj', 50], [45, 'min'], [43, 'maj'], [41, 'maj7'], [43, 'maj'], [45, 'min'], [40, 'min'], [45, 'min'], [50, 'maj'], [48, 'maj'], [43, 'maj']],
    mel: [[[0, 1, 76], [1, 1, 81], [2, 2, 83]], [[1, 1, 78], [2, 2, 76]], [], [[0, 1, 79], [1, 1, 76], [2, 2, 74]], [[0, 2, 76], [2, 2, 72]], [[0, 1, 74], [1, 3, 71]], [], [[0, 2, 71], [2, 2, 67]],
      [[0, 1, 76], [1, 1, 81], [2, 2, 84]], [[0, 1, 83], [1, 1, 81], [2, 2, 78]], [[0, 2, 79], [2, 2, 76]], [[0, 4, 74]]] }
};
/* which theme replaces which old song */
const MAP = { title: 'lantern', camp: 'lantern', forest: 'horizon', village: 'horizon', frozen: 'horizon', cave: 'depths', castle: 'depths', lair: 'depths' };
const MUS = window.DS4M = { cache: new Map(), cur: '', src: null, g: null, busy: {}, ms: {} };
const useNew = () => SAVE.set.ds4Mus !== 'classic';

let IMP = null;
function impulse(ctx, sec) { const n = Math.floor(ctx.sampleRate * sec); if (!IMP || IMP.length !== n) { IMP = new Float32Array(n); let s = 7; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; IMP[i] = ((s / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 2.6); } }
  const b = ctx.createBuffer(1, n, ctx.sampleRate); b.getChannelData(0).set(IMP); return b; }
const nap = ms => new Promise(r => setTimeout(r, ms));
const inGame = () => typeof G !== 'undefined' && (G.state === 'play' || G.state === 'sync');
async function render(key) { const T = THEMES[key], sr = 22050, beat = 60 / T.bpm, bar = beat * T.meter, bars = T.chords.length, len = bars * bar, tail = 4, N = Math.round(len * sr), mix = new Float32Array(N), SEG = 2;
  /* rendered two bars at a time (few notes alive per pass: several times faster than one long pass), each with its own reverb tail, then laid end to end; a tail that runs past the end wraps onto the start, so the loop has no seam */
  /* never competes with the game: it waits while a level is loading, and during play it works in slices of a few milliseconds between frames */
  const idle = async () => { while (typeof G !== 'undefined' && (G.state === 'load' || G.state === 'boot')) await nap(250); };
  const pace = async jobs => { let t = performance.now(); for (const j of jobs) { j(); if (performance.now() - t > (inGame() ? 3 : 8)) { await nap(inGame() ? 14 : 4); await idle(); t = performance.now(); } } };
  for (let b0 = 0; b0 < bars; b0 += SEG) { await idle(); const J = [], b1 = Math.min(bars, b0 + SEG), segLen = (b1 - b0) * bar, base = b0 * bar;
    const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil((segLen + tail) * sr), sr);
    const out = oc.createGain(); out.gain.value = 1; out.connect(oc.destination);
    const verb = oc.createConvolver(); verb.buffer = impulse(oc, 2.4); const wet = oc.createGain(); wet.gain.value = .42; verb.connect(wet); wet.connect(out);
    const dry = oc.createGain(); dry.gain.value = .8; dry.connect(out); const bus = oc.createGain(); bus.connect(dry); bus.connect(verb);
    const env = (g, t, a, hold, r, v) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + a + hold); g.gain.exponentialRampToValueAtTime(.0005, t + a + hold + r); };
    const osc = (type, f, t, end, det) => { const o = oc.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(end); return o; };
    const lp = f => { const l = oc.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.Q.value = .5; return l; };
    const pad = (t, d, notes, v) => { const f = lp(820), g = oc.createGain(); env(g, t, Math.min(1.4, d * .4), d * .55, 1.6, v); f.connect(g); g.connect(bus); for (const m of notes) for (const dt of [-5, 5]) osc('triangle', mtof(m), t, t + d + 2, dt).connect(f); };
    const hF = lp(2600); hF.connect(bus);
    const harp = (t, m, v) => { const g = oc.createGain(); env(g, t, .004, .01, 1.5, v); osc('triangle', mtof(m), t, t + 1.7).connect(g); const g2 = oc.createGain(); env(g2, t, .004, .01, .8, v * .35); osc('sine', mtof(m) * 2, t, t + .9).connect(g2); g2.connect(hF); g.connect(hF); };
    const flute = (t, d, m, v) => { const g = oc.createGain(), f = lp(3200), o = osc('sine', mtof(m), t, t + d + .6), o2 = osc('triangle', mtof(m), t, t + d + .6), g2 = oc.createGain(); g2.gain.value = .25;
      const lfo = osc('sine', 4.8, t, t + d + .6), lg = oc.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(mtof(m) * .006, t + Math.min(.5, d)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      o.connect(f); o2.connect(g2); g2.connect(f); env(g, t, .09, Math.max(.05, d - .2), .35, v); f.connect(g); g.connect(bus); };
    const bell = (t, m, v) => { const g = oc.createGain(); env(g, t, .003, .01, 2.6, v); osc('sine', mtof(m), t, t + 2.8).connect(g); const g2 = oc.createGain(); env(g2, t, .003, .01, .9, v * .35); osc('sine', mtof(m) * 2.76, t, t + 1).connect(g2); g2.connect(bus); g.connect(bus); };
    const bass = (t, d, m, v) => { const g = oc.createGain(); env(g, t, .06, d * .7, .6, v); osc('sine', mtof(m), t, t + d + .8).connect(g); g.connect(bus); };
    const shB = (() => { const n = Math.floor(sr * .06), bf = oc.createBuffer(1, n, sr), d = bf.getChannelData(0); let q = 99; for (let i = 0; i < n; i++) { q = (q * 16807) % 2147483647; d[i] = ((q / 2147483647) * 2 - 1) * (1 - i / n); } return bf; })(), shF = oc.createBiquadFilter(); shF.type = 'highpass'; shF.frequency.value = 5000; shF.connect(dry);
    const shaker = (t, v) => { const sx = oc.createBufferSource(); sx.buffer = shB; const g = oc.createGain(); g.gain.value = v; sx.connect(g); g.connect(shF); sx.start(t); };
    for (let i = b0; i < b1; i++) { const t = (i - b0) * bar, [root, q, bassN] = T.chords[i], iv = C3[q], notes = iv.map(x => root + 12 + x);
      J.push(() => pad(t, bar, notes, .045), () => bass(t, bar * .9, (bassN || root) - 12 + (root - 12 < 36 ? 12 : 0), .11));
      if (T.drone) J.push(() => { const g = oc.createGain(); env(g, t, 1.2, bar - 1, 1.8, .03); osc('sine', mtof(33), t, t + bar + 2).connect(g); g.connect(bus); });
      const tones = iv.concat(iv.map(x => x + 12)).map(x => root + 12 + x).sort((a, b) => a - b);
      T.arp.forEach((k, j) => { const tt = t + j * T.arpStep * beat; if (tt >= t + bar - .01) return; J.push(() => harp(tt, tones[Math.min(tones.length - 1, k)], T.bells === 2 ? .05 : .065)); });
      for (const [bt, d, m] of (T.mel[i] || [])) { const tt = t + bt * beat; J.push(T.flute ? () => flute(tt, d * beat, m, .085) : () => bell(tt, m, .09)); }
      if (T.bells === 1 && i % 4 === 3) J.push(() => bell(t + 3.5 * beat, tones[tones.length - 1] + 12, .03));
      if (T.shaker) for (let j = 0; j < T.meter * 2; j++) J.push(() => shaker(t + j * beat / 2, j % 2 ? .02 : .035)); }
    await pace(J);
    const buf = await oc.startRendering(), d = buf.getChannelData(0), off = Math.round(base * sr);
    for (let i0 = 0; i0 < d.length; i0 += 32768) { const e = Math.min(d.length, i0 + 32768), lim = Math.min(e, N - off); let i = i0; for (; i < lim; i++) mix[off + i] += d[i]; for (; i < e; i++) mix[(off + i) % N] += d[i]; await nap(inGame() ? 12 : 0); }
    await nap(inGame() ? 60 : 30); }
  await idle(); let pk = 0; for (let i0 = 0; i0 < N; i0 += 65536) { for (let i = i0, e = Math.min(N, i0 + 65536); i < e; i++) { const v = Math.abs(mix[i]); if (v > pk) pk = v; } await nap(0); } const k = pk > 0 ? .85 / pk : 1;
  const o = AU.ctx.createBuffer(1, N, sr), od = o.getChannelData(0); for (let i0 = 0; i0 < N; i0 += 65536) { for (let i = i0, e = Math.min(N, i0 + 65536); i < e; i++) od[i] = mix[i] * k; await nap(0); }
  return o; }
/* PERF6: a rendered theme is stored on the device (IndexedDB, 16-bit, about 2 MB each). Rendering took several seconds of a phone's
   CPU per theme and ran again in every session, and again in the middle of play whenever a phone with little memory had dropped it. */
const MSTORE = { p: null,
  open() { if (this.p) return this.p; this.p = new Promise(res => { try { if (typeof indexedDB === 'undefined') return res(null); const r = indexedDB.open('ds_music', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('t'); } catch (e) {} }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } }); return this.p; },
  async get(k) { const db = await this.open(); if (!db) return null; return new Promise(res => { try { const q = db.transaction('t', 'readonly').objectStore('t').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }); },
  async put(k, v, prefix) { const db = await this.open(); if (!db) return; try { const tx = db.transaction('t', 'readwrite'), st = tx.objectStore('t'); st.put(v, k); const q = st.getAllKeys(); q.onsuccess = () => { for (const o of q.result || []) if (typeof o === 'string' && o.startsWith(prefix) && o !== k) st.delete(o); }; } catch (e) {} } };
const msig = key => { const s = JSON.stringify(THEMES[key]) + '|22050|r1'; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return key + ':' + (h >>> 0).toString(36); };
async function fromStore(key) { try { if (!AU.ctx) return null; const r = await MSTORE.get(msig(key)); if (!r || !r.pcm || !r.n || !r.sr) return null; const pcm = new Int16Array(r.pcm), n = r.n; if (pcm.length !== n) return null;
    const o = AU.ctx.createBuffer(1, n, r.sr), od = o.getChannelData(0), k = 1 / 32767; for (let i0 = 0; i0 < n; i0 += 131072) { for (let i = i0, e = Math.min(n, i0 + 131072); i < e; i++) od[i] = pcm[i] * k; if (inGame()) await nap(0); } MUS.fromDisk = (MUS.fromDisk | 0) + 1; return o; } catch (e) { return null; } }
async function toStore(key, b) { try { if (typeof indexedDB === 'undefined') return; const d = b.getChannelData(0), n = d.length, pcm = new Int16Array(n);
    for (let i0 = 0; i0 < n; i0 += 131072) { for (let i = i0, e = Math.min(n, i0 + 131072); i < e; i++) { const v = d[i] * 32767; pcm[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v; } await nap(inGame() ? 16 : 0); }
    await MSTORE.put(msig(key), { sr: b.sampleRate, n, pcm: pcm.buffer }, key + ':'); } catch (e) {} }
async function renderOrLoad(key) { const b = await fromStore(key); if (b) return b; const r = await render(key); toStore(key, r); return r; }
async function get(key) { if (MUS.cache.has(key)) { const b = MUS.cache.get(key); MUS.cache.delete(key); MUS.cache.set(key, b); return b; }
  if (MUS.busy[key]) return MUS.busy[key];
  const t0 = performance.now(); MUS.busy[key] = renderOrLoad(key).then(b => { MUS.ms[key] = Math.round(performance.now() - t0); MUS.cache.set(key, b); while (MUS.cache.size > MUS.max) { const k = MUS.cache.keys().next().value; if (k === MUS.cur) { const b2 = MUS.cache.get(k); MUS.cache.delete(k); MUS.cache.set(k, b2); continue; } MUS.cache.delete(k); } delete MUS.busy[key]; return b; }, e => { delete MUS.busy[key]; throw e; });
  return MUS.busy[key]; }
function stop(fade) { const s = MUS.src, g = MUS.g; MUS.src = null; MUS.g = null; MUS.cur = ''; if (!s) return; try { const t = AU.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + (fade || .8)); s.stop(t + (fade || .8) + .05); } catch (e) { try { s.stop(); } catch (x) {} } }
async function play(key) { if (MUS.cur === key && MUS.src) return; MUS.want = key; let b; try { b = await get(key); } catch (e) { console.warn('[MUSIC] render failed, classic music used', e); MUS.fail = 1; /* start the classic tune now, not only at the next change of music */ if (MUS.want === key && AU.song && AU.song.ds4) { AU.song = null; AU.music(AU.want); } return; }
  if (MUS.want !== key || !AU.ctx) return; stop(1.2); const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(AU.mg);
  const t = c.currentTime; g.gain.linearRampToValueAtTime(1, t + 1.6); s.start(t); MUS.src = s; MUS.g = g; MUS.cur = key; }
MUS.play = play; MUS.stop = stop; MUS.render = get; MUS.THEMES = THEMES;
function hook(m0) { return function (key) { const th = useNew() && !MUS.fail && key && MAP[key];
    if (th) { this.want = key; if (!this.ctx) return; if (this.song && this.song.key === key && this.song.ds4) return; clearInterval(this.timer); this.song = { key, ds4: 1 }; play(th); return; }
    MUS.want = ''; stop(.6); if (this.song && this.song.ds4) this.song = null; return m0.apply(this, arguments); }; }
AU.music = hook(AU.music); if (window.NET && NET.orig && NET.orig.music) NET.orig.music = hook(NET.orig.music);
/* mute: the music bus goes silent, the slider keeps its value */
{ const v0 = AU.vol; AU.vol = function () { const r = v0.apply(this, arguments); try { if (this.mg && SAVE.set.musOff) this.mg.gain.value = 0; } catch (e) {} return r; }; }
/* render the title theme as soon as sound is allowed, so it starts without a gap */
/* then, while the player is still in the menus, the themes of the maps are prepared one after another, so starting a level never has to wait for (or stutter from) music */
MUS.max = navigator.deviceMemory >= 4 ? 3 : 2;   /* each theme is about 4 MB of RAM: phones with little memory keep two */
async function warm() { if (MUS.warming) return; MUS.warming = 1; try { for (const k of ['lantern', 'horizon', 'depths'].slice(0, MUS.max)) { for (;;) { if (!useNew() || MUS.fail) return; if (typeof G !== 'undefined' && G.state === 'title') break; await nap(1500); }
      if (!MUS.cache.has(k)) await get(k); await nap(900); } } catch (e) {} finally { MUS.warming = 0; } }
{ const i0 = AU.init; AU.init = function () { const had = !!this.ctx, r = i0.apply(this, arguments); if (!had && this.ctx && useNew()) setTimeout(warm, 50); return r; }; }

UIX.ds4mute = function () { SAVE.set.musOff = SAVE.set.musOff ? 0 : 1; saveGame(); try { AU.vol(); } catch (e) {} this.rerender ? this.rerender() : this.show(this.cur); };
UIX.ds4mus = function (x) { SAVE.set.ds4Mus = x === 'classic' ? 'classic' : 'new'; saveGame(); const k = AU.want; try { AU.song = null; clearInterval(AU.timer); stop(.4); } catch (e) {} if (k) AU.music(k); this.rerender ? this.rerender() : this.show(this.cur); };
const row = () => { const off = !!SAVE.set.musOff, nw = useNew();
  return `<div class="row ds4mus"><span class="lb">${TR('Music', 'Musik')}</span><button class="seg ${off ? '' : 'on'}" data-a="ds4mute">${off ? TR('Muted: tap to unmute', 'Bisu: ketuk untuk menyalakan') : TR('On', 'Nyala')}</button><button class="seg ${nw ? 'on' : ''}" data-a="ds4mus:new">${TR('New calm music', 'Musik baru (tenang)')}</button><button class="seg ${nw ? '' : 'on'}" data-a="ds4mus:classic">${TR('Classic music', 'Musik lama')}</button></div>`; };
{ const s0 = UI.S.settings; UI.S.settings = function () { const h = s0.apply(this, arguments); const k = h.indexOf('<label class="sl"'); return k >= 0 ? h.slice(0, k) + row() + h.slice(k) : h + row(); }; }
{ const p0 = UI.S.pause; UI.S.pause = function () { const h = p0.apply(this, arguments), b = `<button data-a="ds4mute">${SAVE.set.musOff ? TR('Music: off', 'Musik: mati') : TR('Music: on', 'Musik: nyala')}</button>`; const k = h.indexOf('<button data-a="go:settings"'); return k > 0 ? h.slice(0, k) + b + h.slice(k) : h; }; }
console.log('[MUSIC] calm themes ready');
})();

/* ---------- z_perf.js ---------- */
/* =====================================================================
   DS4 | PERFORMANCE
   Measured on the real game (Chrome, CPU slowed 6x like a budget phone):
   drawing, not game logic, is the cost. These changes cut the work where
   it was spent, without lowering how the game looks:
   - the tile layer is baked into 256 px chunks once per level (and again
     only when a tile breaks) instead of ~140 small draws every frame;
   - the screen is redrawn only when the game advanced: 90/120 Hz phones no
     longer draw the same picture two times;
   - a frozen scene (pause, results, story overlay) is redrawn a few times
     a second instead of 60.
   ===================================================================== */
(function () {
'use strict';
const P = window.DS4P = { on: true, crop: true, chunks: 0, built: 0 };
const CH = 16, PX = CH * 16;
const maxChunks = () => (navigator.deviceMemory && navigator.deviceMemory <= 3) || (SAVE.set.q | 0) === 0 ? 14 : 28;
function build(L, cx, cy) { const cv = mkCanvas(PX, PX), x = ctx2d(cv), T = L.t, w = L.w, isP = v => v === 2 || v === 7;
  for (let ty = cy * CH; ty < Math.min(L.h, cy * CH + CH); ty++) for (let tx = cx * CH; tx < Math.min(w, cx * CH + CH); tx++) { const t = T[ty * w + tx]; if (!t || t === 5) continue; const X = (tx - cx * CH) * 16, Y = (ty - cy * CH) * 16;
    if (t === 1) x.drawImage(L.tiles, L.mask[ty * w + tx] * 16, ((tx * 7 + ty * 3) & 1) * 16, 16, 16, X, Y, 16, 16);
    else if (isP(t)) { const l = tx > 0 && isP(T[ty * w + tx - 1]), r = tx < w - 1 && isP(T[ty * w + tx + 1]); x.drawImage(L.tiles, (l && r ? 1 : l ? 2 : r ? 0 : 3) * 16, 32, 16, 16, X, Y, 16, 16); if (t === 7) x.drawImage(L.tiles, 64, 32, 16, 16, X, Y, 16, 16); }
    else if (t === 3) x.drawImage(L.tiles, 64, 32, 16, 16, X, Y, 16, 16); else if (t === 6) x.drawImage(L.tiles, 80, 32, 16, 16, X, Y, 16, 16); else if (t === 4) x.drawImage(L.tiles, 96, 32, 16, 16, X, Y, 16, 16); }
  P.built++; return cv; }
P.tiles = function (c, L, tx0, tx1, ty0, ty1, lf) { if (!P.on || !L || !L.tiles || !L.mask) return false;
  const C = L._tc || (L._tc = { v: -1, m: new Map() }), v = L._v | 0; if (C.v !== v || C.src !== L.tiles) { C.m.clear(); C.v = v; C.src = L.tiles; }
  for (let cy = Math.floor(ty0 / CH); cy <= Math.floor(ty1 / CH); cy++) for (let cx = Math.floor(tx0 / CH); cx <= Math.floor(tx1 / CH); cx++) { const k = cy * 4096 + cx; let cv = C.m.get(k);
    if (cv) { C.m.delete(k); C.m.set(k, cv); } else { cv = build(L, cx, cy); C.m.set(k, cv); if (C.m.size > maxChunks()) C.m.delete(C.m.keys().next().value); }
    c.drawImage(cv, cx * PX, cy * PX); }
  P.chunks = C.m.size;
  /* lava / water surface keeps its animation */
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { if (L.t[ty * L.w + tx] !== 5) continue; const top = ty === 0 || L.t[(ty - 1) * L.w + tx] !== 5; c.drawImage(L.tiles, (top ? 7 + ((lf + tx) & 3) : 11) * 16, 32, 16, 16, tx * 16, ty * 16, 16, 16); }
  return true; };
const bump = L => { if (L) L._v = (L._v | 0) + 1; };
{ const cm0 = window.computeMask; window.computeMask = function (L) { bump(L); return cm0.apply(this, arguments); }; }
{ const bt0 = window.breakTile; window.breakTile = function () { const r = bt0.apply(this, arguments); bump(G.lvl); return r; }; }

/* parallax layers are mostly empty sky at the top: keep only the rows that hold something, so each frame blends far fewer pixels.
   Done a moment after the level has started, one layer at a time while the phone is idle, so it adds nothing to the loading time. */
{ const ric = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 600);
  const cropOne = l => { if (!l || l.sway || l.top || !l.cv || l.cv.height !== BGH || l.cv.width !== BGW) return;
    const d = l.cv.getContext('2d').getImageData(0, 0, BGW, BGH).data; let top = 0; scan: for (; top < BGH; top++) for (let i = top * BGW * 4 + 3, e = i + BGW * 4; i < e; i += 4) if (d[i]) break scan;
    if (top >= 12 && top < BGH) { const c = mkCanvas(BGW, BGH - top); ctx2d(c).drawImage(l.cv, 0, -top); l.cv = c; l.top = top; P.cropped = (P.cropped | 0) + top * BGW; } };
  const later = B => { let i = 0; const go = () => { try { if (!P.crop || !B.layers) return; if (G.state === 'load') return void setTimeout(() => ric(go), 600); cropOne(B.layers[i++]); if (i < B.layers.length) setTimeout(() => ric(go), 300); } catch (e) { P.crop = false; } }; setTimeout(() => ric(go), 1400); };
  const mb0 = window.makeBG; window.makeBG = function () { const B = mb0.apply(this, arguments); if (P.crop && B && B.layers) later(B); return B; }; }

/* the dragon sprite sheets are the heaviest art in the game. The red one is on the title screen and is still baked before it;
   the silver one (only needed for one boss) is baked once the title is up and the phone is idle, or at the latest when a level starts */
P.dragon = function () { try { if (!DRG.head) DRG = bakeDragonPal(DPAL.red); if (!DRGS.head) DRGS = bakeDragonPal(DPAL.silver); } catch (e) { console.error('[DS4] dragon art', e); } };
{ const s0 = window.startLevel; window.startLevel = function () { P.dragon(); return s0.apply(this, arguments); }; }
(function wait() { if (typeof G === 'undefined' || G.state !== 'title') return void setTimeout(wait, 400); const ric = window.requestIdleCallback || (f => setTimeout(f, 1)); setTimeout(() => ric(P.dragon, { timeout: 3000 }), 1500); })();

/* one picture per game step */
{ let ticks = 0, drawn = -1, frozen = 0, ld = 0; const t0 = window.tick; window.tick = function () { ticks++; return t0.apply(this, arguments); };
  const FROZEN = { pause: 1, over: 1, win: 1, cut: 1 };
  const r0 = window.render; window.render = function () { if (!P.on) return r0.apply(this, arguments);
    if (G.redraw) { drawn = ticks; return r0.apply(this, arguments); }          /* the canvas was resized: draw now, also behind a menu */
    if (ticks === drawn) return;
    /* while a level is being prepared the backdrop behind the loading card is drawn at a quarter of the rate: the time goes to loading instead */
    if (G.state === 'load') { if (++ld % 4 !== 1) { drawn = ticks; return; } } else ld = 0;
    if (G.lvl && FROZEN[G.state]) { if (++frozen % 6 !== 1) { drawn = ticks; return; } } else frozen = 0;
    drawn = ticks; return r0.apply(this, arguments); }; }
console.log('[DS4] performance layer ready');
})();

