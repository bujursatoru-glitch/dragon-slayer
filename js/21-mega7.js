/* =====================================================================
   DRAGON-SLAYER | MEGA UPDATE 7
   Skill Tree, floating joystick, Dragon Store, Gacha, Mythic Gacha,
   Diamonds, manual WhatsApp purchases, Claim Bay 7, map repairs.
   ===================================================================== */
(function () {
'use strict';
if (typeof UI === 'undefined' || !window.MWU || !MWU.X || !window.RB || !RB.SHOP || !window.M7CAT) { console.warn('[M7] base modules missing, Mega Update not loaded'); return; }
try {
/* =====================================================================
   DRAGON-SLAYER | MEGA7: CORE
   Loaded after every other module. Like the updates before it, it wraps
   existing functions and adds data. No save field, stage, login, shop,
   Firebase path or old screen is removed or renamed.
   - SAVE.m7          skill tree ranks, equipped art, costume/effect slots,
                      what the server already gave (bag counters)
   - SAVE.set.m7*     control layout (synced with the account like all settings)
   - SAVE.m7f         diamonds, shards, tickets, owned premium items, pity
                      (free mode, 85-free.js). Real-money purchases are
                      WhatsApp orders confirmed by an admin (88-wa.js).
   ===================================================================== */
const M7 = window.M7 = { v: 7, ui: {}, W: null, wuid: '', busy: 0, srvOk: null, now0: 0, nowAt: 0 };
const CAT = window.M7CAT, X = MWU.X, TRX = X.TR;
const ID = () => (typeof LANG !== 'undefined' && LANG === 'id');
const T2 = a => (a ? (ID() ? a[1] : a[0]) : '');
const TR = (en, id) => ID() ? id : en;
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => { n = Math.round(+n || 0); try { return n.toLocaleString(ID() ? 'id-ID' : 'en-US'); } catch (e) { return String(n); } };
const rp = n => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const save = () => { try { saveGame(); } catch (e) {} };
const note = (kind, t, s, ic) => { try { UI.note(kind, { t, s, ic: ic || 'info' }); } catch (e) { try { UI.toast(t, s); } catch (e2) {} } };
const sfx = n => { try { AU.sfx(n); } catch (e) {} };
const ico = (k, c) => { try { return `<img class="${c || 'm7i'}" src="${IC(k)}" alt="">`; } catch (e) { return ''; } };
const DIA = '<i class="m7dia" aria-hidden="true"></i>';
/* asked every frame by the effects: one media query object, the answer kept for a second */
const RMQ = (() => { try { return matchMedia('(prefers-reduced-motion:reduce)'); } catch (e) { return null; } })();
let lowV = false, lowT = -1e9;
const lowGfx = () => { const n = performance.now(); if (n - lowT < 1000) return lowV; lowT = n; try { lowV = SAVE.set.q === 0 || SAVE.set.p6Tier === 'low' || !!(RMQ && RMQ.matches); } catch (e) { lowV = false; } return lowV; };
/* the adventure hero: Geral only fights in PvP, so menus and previews use SAM or SYA */
const heroCh = () => { try { return (window.DS4 && DS4.wantGeral && DS4.wantGeral()) ? 'geral' : (SAVE.char === 'sya' ? 'sya' : 'sam'); } catch (e) { return 'sam'; } };
const inPvp = () => { try { return !!G.pvp || X.inPvpNow(); } catch (e) { return false; } };
const lvl = () => Math.max(1, SAVE.lvl | 0);
M7.T2 = T2; M7.TR = TR; M7.E = E; M7.fmt = fmt; M7.rp = rp;

/* ---------- SAVE.m7: one object, normalised on every read ---------- */
function S() { let s = SAVE.m7; if (!s || typeof s !== 'object' || Array.isArray(s)) s = SAVE.m7 = {};
  for (const k of ['sk', 'got', 'seen']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
  if (!s.eq || typeof s.eq !== 'object') s.eq = {}; for (const c of ['sam', 'sya', 'geral']) if (!s.eq[c] || typeof s.eq[c] !== 'object') s.eq[c] = {};
  if (typeof s.art !== 'string') s.art = ''; s.v = 7; return s; }
M7.S = S;

/* ---------- server time (never the phone's clock for anything that matters) ---------- */
M7.now = () => M7.now0 ? M7.now0 + (performance.now() - M7.nowAt) : Date.now();
M7.setNow = ms => { if (+ms > 0) { M7.now0 = +ms; M7.nowAt = performance.now(); } };

/* ---------- the economy bridge: 85-free.js answers every call on the device and in Firestore (no Cloud Functions) ---------- */
M7.errText = function (e) { const c = String((e && e.code) || '').replace('functions/', ''), m = String((e && e.message) || '');
  const K = { 'not-enough': TR('Not enough diamonds.', 'Diamond tidak cukup.'), owned: TR('You already own this.', 'Kamu sudah memiliki item ini.'), ended: TR('This offer has ended.', 'Penawaran ini sudah berakhir.'),
    already: TR('Already claimed today. Come back after 00:00 WIB.', 'Sudah diklaim hari ini. Kembali setelah pukul 00.00 WIB.'), 'not-for-sale': TR('This item is not for sale.', 'Item ini tidak dijual.'), 'too-many': TR('Finish or cancel your open orders first.', 'Selesaikan atau batalkan dulu pesanan yang masih terbuka.'),
    'slow-down': TR('Too fast. Wait a moment.', 'Terlalu cepat. Tunggu sebentar.'), 'bad-count': '?', 'bad-banner': '?' };
  if (K[m]) return K[m];
  if (c === 'login' || c === 'unauthenticated') return TR('Sign in with Google first. Diamonds and premium items are tied to your account.', 'Login Google dulu. Diamond dan item premium terikat ke akunmu.');
  if (c === 'offline') return TR('No internet connection.', 'Tidak ada koneksi internet.');
  if (c === 'not-found') return TR('Not found.', 'Tidak ditemukan.');
  if (c === 'deadline-exceeded' || c === 'timeout' || c === 'unavailable') return TR('The server did not answer. Nothing was charged. Try again.', 'Server tidak menjawab. Tidak ada yang terpotong. Coba lagi.');
  if (c === 'permission-denied') return TR('Not allowed.', 'Tidak diizinkan.');
  return TR('Failed: ', 'Gagal: ') + (m || c || '?'); };
M7.call = async function (name, data) {
  if (M7.mock) { const d = await M7.mock(name, data || {}); if (d && d.now) M7.setNow(d.now); return d; }   /* test harness only */
  throw { code: 'not-found', message: name };                    /* replaced by 85-free.js */ };
/* a request id per user action: a double tap or a retry after a timeout never pulls or buys twice */
M7.reqId = () => { const a = new Uint8Array(10); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 10; i++) a[i] = Math.random() * 256; } return Date.now().toString(36) + Array.from(a, b => (b % 36).toString(36)).join(''); };

/* ---------- wallet (read-only mirror of m7_wallets/{uid}) ---------- */
const WKEY = 'ds_m7_wallet';
function normW(w) { w = w && typeof w === 'object' ? w : {}; const o = { dia: +w.dia | 0, shards: +w.shards | 0, tix: Object.assign({ std: 0, myth: 0 }, w.tix || {}), inv: Object.assign({}, w.inv || {}), bag: Object.assign({}, w.bag || {}), pity: Object.assign({ std: 0, myth: 0 }, w.pity || {}), daily: Object.assign({ n: 0, last: '' }, w.daily || {}), bought: Object.assign({}, w.bought || {}) }; return o; }
M7.wallet = () => M7.W || (M7.W = normW(null));
M7.owned = id => { const W = M7.W; return !!(W && W.inv && W.inv[id]); };
M7.setWallet = function (w, uid, why) { const prev = M7.W, n = normW(w); M7.W = n; M7.wuid = uid || ''; lsSet(WKEY, { uid: M7.wuid, w: n, t: Date.now() });
  if (prev && prev !== n && uid && prev._uid === uid) {
    const d = n.dia - prev.dia; if (d > 0 && !M7.busy) { note('legend', TR('Diamonds received', 'Diamond masuk'), '+' + fmt(d) + ' 💎 · ' + TR('balance ', 'saldo ') + fmt(n.dia), 'gem'); sfx('levelup'); }
    for (const id in n.inv) if (!prev.inv[id] && !M7.busy && CAT.items[id]) note('item', TR('New item', 'Item baru'), T2(CAT.items[id].n), 'chest'); }
  n._uid = uid || '';
  try { M7.syncOwned(); } catch (e) { console.warn('[M7] owned', e); }
  try { M7.applyBag(); } catch (e) { console.warn('[M7] bag', e); }
  M7.refresh(); };
M7.refresh = function () { try { if (/^m7/.test(UI.cur || '') || UI.cur === 'skills') { if (M7.ui.noRerender) return; UI.show(UI.cur, UI.arg); } } catch (e) {} paintChips(); };
function paintChips() { for (const el of document.querySelectorAll('[data-m7dia]')) el.textContent = fmt(M7.wallet().dia); }
M7.paintChips = paintChips;

/* the server keeps cumulative counters of what it gave (gold, potions, books ...); the device applies the difference once */
M7.applyBag = function () { const W = M7.W; if (!W || !W._uid || !CLOUD.user || W._uid !== CLOUD.user.uid) return; const s = S(), got = s.got[W._uid] || (s.got[W._uid] = {}); let ch = false;
  for (const k in W.bag) { const d = (W.bag[k] | 0) - (got[k] | 0); if (d <= 0) continue; got[k] = W.bag[k] | 0; ch = true;
    if (k === 'gold') { SAVE.gold += d; SAVE.stats.gold += d; }
    else if (k === 'potion') SAVE.potions += d;
    else if (k === 'mat') { const r = Math.max(0, Math.min(9, M7.region())); try { X.give('m' + r + 'a', Math.ceil(d * .7)); X.give('m' + r + 'b', Math.max(1, Math.floor(d * .3))); } catch (e) {} }
    else if (k === 'might' || k === 'hunt') { try { const xs = X2.S(); xs.inv[k] = (xs.inv[k] | 0) + d; } catch (e) {} } }
  if (ch) save(); };
M7.region = () => { try { const w = X.WS(); let best = 0; for (const k in w.map || {}) { const i = +k; if (X.isWorld(i) && w.map[k] && w.map[k].c) best = Math.max(best, Math.floor((i - X.W0) / 5)); } return best; } catch (e) { return 0; } };

/* live mirror of the wallet: one listener, only while signed in */
M7.listen = function () { if (M7.unW) { try { M7.unW(); } catch (e) {} M7.unW = null; }
  const u = CLOUD.user; if (!u || !CLOUD.db || !CLOUD.m || !CLOUD.m.onSnapshot) return; const uid = u.uid;
  try { M7.unW = CLOUD.m.onSnapshot(CLOUD.m.doc(CLOUD.db, 'm7_wallets', uid), s => { if (!CLOUD.user || CLOUD.user.uid !== uid) return; M7.setWallet(s.exists() ? s.data() : null, uid, 'live'); }, e => { console.warn('[M7] wallet', e && e.code); }); } catch (e) { console.warn('[M7] listen', e); } };
{ const c = lsGet(WKEY); if (c && c.w) { M7.W = normW(c.w); M7.W._uid = c.uid || ''; M7.wuid = c.uid || ''; } }
{ const ac0 = CLOUD.authChange; CLOUD.authChange = function (u) { const prev = this.user && this.user.uid; const r = ac0.apply(this, arguments);
    try { if ((u && u.uid) !== prev) { if (u && M7.wuid && M7.wuid !== u.uid) M7.setWallet(null, u.uid); M7.listen(); if (u) M7.call('m7Wallet', {}).then(d => { if (d && d.wallet && CLOUD.user && CLOUD.user.uid === u.uid) M7.setWallet(d.wallet, u.uid, 'fetch'); }).catch(e => { if (/not-found|internal/.test(String(e && e.code))) M7.srvOk = false; }); } } catch (e) { console.warn('[M7] auth', e); }
    return r; }; }
/* the cloud save may replace SAVE after sign-in: the premium ownership is applied again on top of it */
{ const in0 = CLOUD.install; CLOUD.install = function () { const r = in0.apply(this, arguments); try { M7.syncOwned(); } catch (e) {} return r; }; }

/* =====================================================================
   MEGA7: CONTROLS
   Floating joystick, rebuilt on top of the old one (same IN.tj state, so
   multiplayer, the AI and the keyboard keep working unchanged):
   - FIXED stick (no option): it stays where the player placed it; a touch
     on or around it drives the hero, the knob is held inside the rim
   - radial dead zone + 8 sectors with hysteresis: a run that leans a little
     down no longer turns into a block, diagonals are exact
   - pointer capture: the release is always delivered, even over an overlay,
     so the hero never keeps walking by itself
   - every control has its own size; the stick also its own opacity
   - all of it lives in SAVE.set, which the cloud save carries per account
   ===================================================================== */
const SETD = { m7jSz: 1, m7jOp: .7, m7dz: .16, m7b_atk: 1, m7b_heavy: 1, m7b_jump: 1, m7b_dodge: 1, m7b_spc: 1, m7b_ult: 1, m7b_potion: 1, m7b_art: 1, m7b_act: 1 };
function setOf(k) { const v = SAVE.set[k]; return v == null || !isFinite(+v) ? SETD[k] : +v; }
M7.setOf = setOf;
TDEF.l.art = [74, 34]; TDEF.p.art = [74, 18]; TSZ.art = 52;
const BKEYS = ['atk', 'heavy', 'jump', 'dodge', 'spc', 'ult', 'potion', 'art'];

/* the art button sits in the touch layer like the others but is driven by this module */
function addArtBtn() { if (TCH.querySelector('[data-k="art"]')) return; const b = document.createElement('button'); b.className = 'tb m7artb'; b.dataset.k = 'art'; b.tabIndex = -1; b.innerHTML = `<img alt="" src="${IC('bolt')}"><s>ART</s>`; TCH.appendChild(b); }
try { addArtBtn(); } catch (e) {}

const J = { R: 44, sec: 0, hx: 0, hy: 0, cap: null };
function rect() { return UI.tchRect(); }
function joyEl() { return document.getElementById('joy'); }
function homeXY() { const m = G.portrait ? 'p' : 'l', P = (SAVE.set.tPos && SAVE.set.tPos[m]) || {}, p = P.joy || TDEF[m].joy, r = rect(); return [p[0] / 100 * r.width, p[1] / 100 * r.height]; }
/* a fixed stick answers to a touch on it or close around it, never to a thumb resting far away */
function inZone(x, y) { const r = rect(), h = homeXY(), side = h[0] < r.width / 2 ? x < r.width * .55 : x >= r.width * .45; return side && Math.hypot(x - h[0], y - h[1]) <= Math.max(radius() * 2.6, 110); }
function radius() { const el = joyEl(); const w = el ? el.offsetWidth || 104 : 104; return Math.max(26, w * .46 / (SAVE.set.jSens || 1)); }
function knob(dx, dy) { const k = document.querySelector('#joy i'); if (k) k.style.transform = dx || dy ? `translate(${dx}px,${dy}px)` : ''; }
function place(x, y) { const el = joyEl(); if (el) { el.style.left = x + 'px'; el.style.top = y + 'px'; } }
/* thumb vector -> pad values the hero code expects (mx: walk below .6, run above; my: climb/drop/block past .5) */
function output(dx, dy) { const R = J.R, d = Math.hypot(dx, dy), dz = clampN(setOf('m7dz'), .05, .4);
  const m = d / R; if (m < dz) { J.sec = 0; return [0, 0]; } const k = clampN((m - dz) / (1 - dz), 0, 1);
  const a = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;          /* 0 = horizontal, 90 = vertical */
  const hold = J.sec, hLim = hold === 1 ? 34 : 28, vLim = hold === 3 ? 60 : 66;
  let sec = a < hLim ? 1 : a > vLim ? 3 : 2; J.sec = sec;
  const sx = Math.sign(dx), sy = Math.sign(dy), h = clampN(k * 1.35, 0, 1);
  if (sec === 1) return [sx * h, 0];
  if (sec === 3) return [0, k > .25 ? sy : 0];
  return [sx * Math.max(h * .85, .2), k > .3 ? sy * .8 : 0]; }
function release(id) { if (IN.tj.id !== id && id !== undefined) return; IN.tj.id = -1; IN.tj.mx = IN.tj.my = 0; J.sec = 0; knob(0, 0); const el = joyEl(); if (el) el.classList.remove('dn', 'm7live'); try { UI.layoutTouch(); } catch (e) {} if (J.cap != null) { try { TCH.releasePointerCapture(J.cap); } catch (e) {} J.cap = null; } }
M7.joyRelease = () => release();

addEventListener('pointerdown', e => {
  if (!TCH.classList.contains('show') || UI.edit) return;
  const t = e.target; if (!TCH.contains(t)) return;
  const btn = t.closest && t.closest('[data-k]');
  if (btn && btn.dataset.k === 'art') { e.preventDefault(); e.stopPropagation(); btn.classList.add('dn'); M7.artReq = 1; setTimeout(() => btn.classList.remove('dn'), 120); return; }
  if (btn && btn.dataset.k !== 'joy') return;                                    /* buttons: the old code presses them */
  const r = rect(), L = toLogical(e.clientX, e.clientY), x = L[0] - r.left, y = L[1] - r.top;
  /* the old code would start a floating stick on any empty spot: that path is closed for good */
  if (!inZone(x, y)) { e.preventDefault(); e.stopPropagation(); return; }
  if (IN.tj.id !== -1 && IN.tj.id !== e.pointerId) release();                    /* a stale finger never blocks a new one */
  e.preventDefault(); e.stopPropagation();
  J.R = radius(); const h = homeXY(), hx = h[0], hy = h[1];
  J.hx = hx; J.hy = hy; IN.tj.id = e.pointerId; IN.tj.x = hx; IN.tj.y = hy; place(hx, hy);
  const el = joyEl(); if (el) el.classList.add('dn', 'm7live');
  try { TCH.setPointerCapture(e.pointerId); J.cap = e.pointerId; } catch (er) {}
  const o = output(x - hx, y - hy); IN.tj.mx = o[0]; IN.tj.my = o[1]; knob(clampN(x - hx, -J.R, J.R), clampN(y - hy, -J.R, J.R));
}, { capture: true, passive: false });

addEventListener('pointermove', e => { if (e.pointerId !== IN.tj.id || UI.edit) return; e.stopPropagation();
  const r = rect(), L = toLogical(e.clientX, e.clientY), x = L[0] - r.left, y = L[1] - r.top; let dx = x - J.hx, dy = y - J.hy; const d = Math.hypot(dx, dy), R = J.R;
  const o = output(dx, dy); IN.tj.mx = o[0]; IN.tj.my = o[1]; const dd = Math.hypot(dx, dy), s = dd > R ? R / dd : 1; knob(dx * s, dy * s); }, { capture: true, passive: true });
const up = e => { if (e.pointerId !== IN.tj.id) return; e.stopPropagation(); release(e.pointerId); };
addEventListener('pointerup', up, { capture: true }); addEventListener('pointercancel', up, { capture: true });
TCH.addEventListener('lostpointercapture', e => { if (e.pointerId === IN.tj.id) release(e.pointerId); });
addEventListener('blur', () => release()); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && typeof G !== 'undefined' && G.state === 'play') M7.artReq = 1; });

/* sizes per control, opacity of the stick, size of the interact button */
{ const lt0 = UI.layoutTouch; UI.layoutTouch = function () { const r = lt0.apply(this, arguments);
    try { for (const el of TCH.querySelectorAll('[data-k]')) { const k = el.dataset.k; if (k === 'joy' && IN.tj.id !== -1) continue; const mul = k === 'joy' ? setOf('m7jSz') : setOf('m7b_' + k); if (Math.abs(mul - 1) < .001) continue; const w = parseFloat(el.style.width) || el.offsetWidth; if (!w) continue; const s = Math.round(w * mul); el.style.width = el.style.height = s + 'px'; el.style.fontSize = Math.max(7, s * .15) + 'px'; }
      const j = joyEl(); if (j) j.style.opacity = clampN(setOf('m7jOp'), .1, 1); const a = TCH.querySelector('[data-k="art"]'); if (a) a.style.display = M7.artOn && M7.artOn() ? '' : 'none';
      const w = document.getElementById('wact'); if (w) w.style.setProperty('--m7as', setOf('m7b_act')); } catch (e) { console.warn('[M7] layout', e); }
    return r; }; }
/* the joystick is shown at its home position again whenever the layer appears */
{ const tv0 = UI.touchVis; UI.touchVis = function () { const r = tv0.apply(this, arguments); try { if (!TCH.classList.contains('show') && IN.tj.id !== -1) release(); } catch (e) {} return r; }; }

/* ---------- edit mode: tap a control, then size it on its own ---------- */
const ED = { k: 'joy' };
const KN = { joy: ['Joystick', 'Analog'], atk: ['Attack', 'Serang'], heavy: ['Heavy', 'Berat'], jump: ['Jump', 'Lompat'], dodge: ['Dodge', 'Hindar'], spc: ['Skill', 'Skill'], ult: ['Ultimate', 'Ultimate'], potion: ['Potion', 'Ramuan'], art: ['Art', 'Art'], act: ['Interact', 'Interaksi'] };
M7.KN = KN;
function edPaint() { const bar = document.querySelector('#ui .editbar'); if (!bar) return; let box = bar.querySelector('.m7ed'); if (!box) { box = document.createElement('div'); box.className = 'm7ed'; bar.insertBefore(box, bar.firstChild); }
  const k = ED.k, key = k === 'joy' ? 'm7jSz' : 'm7b_' + k, v = setOf(key);
  box.innerHTML = `<b>${E(T2(KN[k] || [k, k]))}</b><button type="button" data-m7e="-">−</button><span>${Math.round(v * 100)}%</span><button type="button" data-m7e="+">+</button>${k === 'joy' ? `<button type="button" data-m7e="o">${TR('Opacity', 'Transparansi')} ${Math.round(setOf('m7jOp') * 100)}%</button>` : ''}`;
  for (const el of TCH.querySelectorAll('[data-k]')) el.classList.toggle('m7sel', el.dataset.k === k); }
addEventListener('pointerdown', e => { if (!UI.edit) return; const el = e.target.closest && e.target.closest('#touch [data-k]'); if (el) { ED.k = el.dataset.k; edPaint(); } }, true);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-m7e]'); if (!b) return; e.stopPropagation(); const k = ED.k, key = k === 'joy' ? 'm7jSz' : 'm7b_' + k, a = b.dataset.m7e;
  if (a === 'o') { let o = setOf('m7jOp') + .15; if (o > 1.001) o = .25; SAVE.set.m7jOp = Math.round(o * 100) / 100; }
  else SAVE.set[key] = Math.round(clampN(setOf(key) + (a === '+' ? .1 : -.1), .6, 1.8) * 100) / 100;
  try { UI.layoutTouch(); } catch (er) {} save(); edPaint(); }, true);
{ const a0 = UI.act; UI.act = function (a) { const r = a0.apply(this, arguments); try { if (a === 'edit') { const sh = TCH.querySelector('[data-k="art"]'); if (sh) sh.style.display = ''; edPaint(); } if (a === 'editdone') { for (const el of TCH.querySelectorAll('.m7sel')) el.classList.remove('m7sel'); UI.layoutTouch(); } if (a === 'editreset') { for (const k in SETD) if (k !== 'm7fj' && k !== 'm7dz') delete SAVE.set[k]; UI.layoutTouch(); save(); edPaint(); } } catch (e) {} return r; }; }

/* ---------- the control settings page ---------- */
UI.S.m7ctl = function () { const sl = (k, label, a, b, st) => { const v = setOf(k); return `<label class="sl m7sl"><span>${E(label)}</span><input type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-s="${k}"><b>${k === 'm7dz' ? Math.round(v * 100) + '%' : Math.round(v * 100) + '%'}</b></label>`; };
  let h = `<div class="panel wide m7p m7ctl"><div class="bar"><h2 class="h2i">${ico('gear', 'hi')}${E(TR('Control settings', 'Pengaturan kontrol'))}</h2></div>
  <div class="m7cols"><section><h3>${E(TR('Joystick', 'Analog'))}</h3>
  <p class="hint">${E(TR('Fixed joystick: it stays where you put it. Touch on or near it to move.', 'Analog tetap: diam di tempat yang kamu atur. Sentuh analog atau sekitarnya untuk bergerak.'))}</p>
  ${sl('m7jSz', TR('Joystick size', 'Ukuran analog'), .6, 1.8, .05)}${sl('m7jOp', TR('Joystick opacity', 'Transparansi analog'), .1, 1, .05)}${sl('jSens', TR('Sensitivity', 'Sensitivitas'), .6, 1.6, .05)}${sl('m7dz', TR('Dead zone', 'Zona mati'), .05, .4, .01)}
  <p class="hint">${E(TR('Position: press "Move controls", then drag the stick to where your thumb rests.', 'Posisi: tekan "Atur posisi", lalu geser analog ke tempat jempolmu biasa berada.'))}</p></section>
  <section><h3>${E(TR('Button sizes', 'Ukuran tombol'))}</h3>${['atk', 'spc', 'dodge', 'act', 'heavy', 'jump', 'ult', 'potion', 'art'].map(k => sl('m7b_' + k, T2(KN[k]), .6, 1.8, .05)).join('')}${sl('tOp', TR('Button opacity', 'Transparansi tombol'), .15, 1, .05)}</section></div>
  <div class="row end"><button data-a="m7ctlreset">${E(TR('Reset to default', 'Kembalikan default'))}</button><button class="pri" data-a="edit">${E(TR('Move controls', 'Atur posisi'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`;
  return h; };
UIX.m7set = function (k, v) { SAVE.set[k] = +v; save(); try { UI.layoutTouch(); } catch (e) {} this.show(this.cur); };
UIX.m7ctl = function () { this.go('m7ctl'); };
UIX.m7ctlreset = function () { for (const k in SETD) delete SAVE.set[k]; SAVE.set.tPos = {}; SAVE.set.jSens = 1; SAVE.set.tOp = .6; save(); try { UI.layoutTouch(); } catch (e) {} this.show('m7ctl'); UI.toast(TR('Controls', 'Kontrol'), TR('Back to the default layout.', 'Kembali ke tata letak bawaan.')); };
/* live numbers next to the sliders */
document.addEventListener('input', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.s || !t.closest('.m7sl')) return; const b = t.parentNode.querySelector('b'); if (b) b.textContent = Math.round(+t.value * 100) + '%'; });
/* a way in from the game's settings page */
{ const st0 = UI.S.settings; UI.S.settings = function () { let h = st0.apply(this, arguments); const btn = `<button class="pri m7ctlbtn" data-a="m7ctl">${E(TR('Control settings (joystick, button sizes)', 'Pengaturan kontrol (analog, ukuran tombol)'))}</button>`;
    const i = h.indexOf('data-a="edit"'); if (i > 0) { const j = h.lastIndexOf('<button', i); h = h.slice(0, j) + btn + h.slice(j); } else h = h.replace(/(<div class="row end">)(?![\s\S]*<div class="row end">)/, '$1' + btn); return h; }; }

/* =====================================================================
   MEGA7: ITEMS
   Every catalogue item is registered in the game's own tables so the bag,
   the forge, the hero rig, the pet system and the old inventory use it:
   - swords / armor / helmets / pets  -> the premium-art system (PX), so
     they get real pixel art, colours on the hero, aura and particles
   - accessories                      -> GEAR (slot acc) with drawn art
   - costumes                         -> a look for the hero, no armor slot
   - effects                          -> attack effect / aura slots
   Stats grow with the hero's level (like the premium shop items), scaled by
   rarity: Common 0.80 · Rare 0.92 · Epic 1.02 · Legendary 1.12 · Mythic 1.25+
   of the gear a player farms at that level. Duels keep their own capped
   balance (the world module already clamps stats in PvP).
   Ownership of these items never comes from the save file: it comes from
   the wallet that only the server writes.
   ===================================================================== */
const SH = RB.SHOP, PX = SH.items, DZ = SH.DZ, TIER = SH.TIER, PALS = SH.PALS;
const tintHex = (h, m) => { if (!m || !h || h[0] !== '#') return h; const n = parseInt(h.slice(1), 16), f = (v, k) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + (f(n >> 16, m[0]) << 16 | f(n >> 8 & 255, m[1]) << 8 | f(n & 255, m[2])).toString(16).padStart(6, '0'); };
function tinted(dz, pal) { const m = PALS[pal]; if (!m) return Object.assign({}, dz); const o = Object.assign({}, dz); for (const k of ['glow', 'blade', 'edge', 'dark', 'guard', 'grip', 'col', 'col2', 'trim', 'cloth', 'wing', 'sec']) if (o[k]) o[k] = tintHex(o[k], m);
  if (o.D) { o.D = Object.assign({}, o.D); for (const k of ['pa', 'trim', 'cape', 'glove', 'boot']) if (o.D[k]) o.D[k] = tintHex(o.D[k], m); if (o.D.helm) o.D.helm = o.D.helm.map((v, i) => i ? tintHex(v, m) : v); }
  if (o.hs) o.hs = o.hs.map((v, i) => i ? tintHex(v, m) : v); return o; }
const regT = (k, en, id) => { try { LOC.en[k] = en; LOC.id[k] = id == null ? en : id; } catch (e) {} };
const STATK = { atk: 1, def: 1, hp: 1, mp: 1, crit: 1, ls: 1, burn: 1, slow: 1, psn: 1, chain: 1, holy: 1, boss: 1, ult: 1, gold: 1, exp: 1, mat: 1, mpk: 1, burst: 1 };
const gearSec = sec => { const o = {}; for (const k in sec || {}) if (STATK[k]) o[k] = sec[k]; return o; };
const getter = (o, k, f) => Object.defineProperty(o, k, { get: f, enumerable: true, configurable: true });
const COSPX = {};       /* costume art records (kept out of PX so they never become armor) */
M7.COSPX = COSPX;

const FLAV = { sword: ['Forged in dragonfire for the hunters of the Three-Headed Dragon.', 'Ditempa dengan api naga untuk para pemburu Naga Berkepala Tiga.'], armor: ['Plates hammered from scales of fallen wyrms.', 'Pelat yang ditempa dari sisik wyrm yang tumbang.'], helm: ['Keeps a cool head when the sky burns.', 'Menjaga kepala tetap dingin saat langit terbakar.'], pet: ['A loyal companion that fights at your side.', 'Teman setia yang bertarung di sisimu.'], acc: ['A charm carried by veteran slayers.', 'Jimat yang dibawa para pembantai veteran.'], costume: ['Changes how your hero looks. Your armor stats stay.', 'Mengubah tampilan karaktermu. Statistik zirah tetap.'], effect: ['A visual effect with a small bonus.', 'Efek visual dengan bonus kecil.'] };
function regItem(id) { const it = CAT.items[id]; if (!it || it.done) return; it.done = 1;
  const name = it.n[0], nid = it.n[1], ep = it.r >= 2, tk = ep ? 'e' : 'b', q = Math.min(5, it.r + (it.r === 4 ? 0 : 0)), bs = L => CAT.baseStats(it, L || lvl());
  it.d = it.d || FLAV[it.cat] || ['', ''];
  if (it.cat === 'sword' || it.cat === 'armor' || it.cat === 'helm' || it.cat === 'pet') {
    const src = DZ[it.base]; if (!src) return; const dz = tinted(src, it.pal);
    const rec = PX[id] = { id, base: it.base, tk, ep, cat: it.cat, dz, n: name, nid, full: name, price: TIER[tk].price, tier: TIER[tk].k, d: it.d, custom: true, off: false, st: gearSec(it.sec), m7: 1 };
    if (it.cat === 'sword') { const sw = { n: name, leg: 1, w: 1, blade: dz.blade, edge: dz.edge, d: '' }; if (dz.elem) sw.elem = dz.elem; if (dz.arc) sw.arc = dz.arc; if (it.sec.crit) sw.crit = it.sec.crit; getter(sw, 'atk', () => bs().atk);
      Object.defineProperty(SWORDS, id, { value: sw, enumerable: false, configurable: true, writable: true });
      const st = gearSec(it.sec); delete st.crit; getter(st, 'atk', () => bs().atk); X.G_('sword', id, name, 9, q, st, { rb: 1, bian: 1, px: 1, m7: 1, nid }); if (dz.wk) RB.WK[id] = dz.wk;
      regT('sw.' + id, name, nid); regT('sw.' + id + '.d', it.d[0], it.d[1]); }
    else if (it.cat === 'armor') { const ar = { n: name, leg: 1, w: 1, col: dz.col, col2: dz.col2, d: '' }; getter(ar, 'def', () => bs().def);
      Object.defineProperty(ARMORS, id, { value: ar, enumerable: false, configurable: true, writable: true });
      const st = gearSec(it.sec); getter(st, 'def', () => bs().def); getter(st, 'hp', () => bs().hp); X.G_('armor', id, name, 9, q, st, { rb: 1, bian: 1, px: 1, m7: 1, nid });
      const Dd = Object.assign({}, dz.D); if (!ep) delete Dd.cape; RB.ARMD[id] = Dd; regT('ar.' + id, name, nid); regT('ar.' + id + '.d', it.d[0], it.d[1]); }
    else if (it.cat === 'helm') { const st = gearSec(it.sec); getter(st, 'def', () => bs().def); getter(st, 'hp', () => bs().hp); X.G_('helm', id, name, 9, q, st, { rb: 1, bian: 1, px: 1, m7: 1, nid });
      const hs = dz.hs.slice(); if (ep && X.HSTY[hs[0] + '2']) hs[0] += '2'; X.HELMV[id] = hs; }
    else { const P = { n: name, t: Math.min(5, it.r + 1), sh: dz.sh, col: dz.col, sk: dz.sk, px: id }; Object.defineProperty(X.PET, id, { value: P, enumerable: false, configurable: true, writable: true }); rec.bonus = CAT.PETB[it.r]; rec.st = { pet: 1 }; }
    return; }
  if (it.cat === 'costume') { const src = DZ[it.base]; if (!src) return; const dz = tinted(src, it.pal);
    COSPX[id] = { id, base: it.base, tk, ep, cat: 'armor', dz, n: name, nid, full: name, price: 0, tier: TIER[tk].k, d: it.d, custom: true, off: false, st: {}, m7: 1, cos: 1 };
    const ar = { n: name, def: 0, leg: 1, w: 1, col: dz.col, col2: dz.col2, d: '' }; Object.defineProperty(ARMORS, id, { value: ar, enumerable: false, configurable: true, writable: true });
    const Dd = Object.assign({}, dz.D); RB.ARMD[id] = Dd; return; }
  if (it.cat === 'acc') { const st = gearSec(it.sec); getter(st, 'atk', () => bs().atk); getter(st, 'hp', () => bs().hp); X.G_('acc', id, name, 9, q, st, { bian: 1, m7: 1, nid }); return; }
}
for (const id in CAT.items) { try { regItem(id); } catch (e) { console.warn('[M7] item', id, e); } }

/* ---------- gold shop: fixed-stat tiers with a level requirement (owned by the save, like crafted gear) ---------- */
const GT = [[1, 'Steel', 'Baja'], [30, 'Mithril', 'Mithril'], [60, 'Adamant', 'Adamant'], [100, 'Dragonbone', 'Tulang Naga']];
const GOLD = M7.GOLD = [];
GT.forEach(([L, en, idn], t) => { const Lr = L + 10, price = [800, 6000, 25000, 90000][t];
  const sid = 'm7g_sw' + t, aid = 'm7g_ar' + t, hid = 'm7g_hm' + t, atk = Math.round(CAT.bAtk(Lr) * .9), def = Math.round(CAT.bDef(Lr) * .9), hp = Math.round(CAT.bHp(Lr) * .5 * .9);
  SWORDS[sid] = { n: en + ' Longsword', atk, leg: 0, w: 1, blade: ['#c8d0dc', '#8ae0f0', '#9a8ae8', '#f0e0c0'][t], edge: '#ffffff', d: '' };
  X.G_('sword', sid, en + ' Longsword', Math.min(9, t * 3), Math.min(3, t), { atk }, { bian: 1, m7g: 1, lv: L, nid: 'Pedang Panjang ' + idn });
  ARMORS[aid] = { n: en + ' Plate', def, leg: 0, w: 1, col: ['#9aa4b2', '#7ac8e0', '#8a7ad8', '#e8d8b0'][t], col2: ['#5a6472', '#3a7a98', '#4a3a98', '#a8885a'][t], d: '' };
  X.G_('armor', aid, en + ' Plate', Math.min(9, t * 3), Math.min(3, t), { def, hp }, { bian: 1, m7g: 1, lv: L, nid: 'Zirah ' + idn });
  X.G_('helm', hid, en + ' Helm', Math.min(9, t * 3), Math.min(3, t), { def: Math.round(def * .38), hp: Math.round(hp * .45) }, { bian: 1, m7g: 1, lv: L, nid: 'Helm ' + idn });
  regT('sw.' + sid, en + ' Longsword', 'Pedang Panjang ' + idn); regT('ar.' + aid, en + ' Plate', 'Zirah ' + idn);
  GOLD.push({ id: sid, lv: L, gold: price }, { id: aid, lv: L, gold: Math.round(price * 1.1) }, { id: hid, lv: L, gold: Math.round(price * .6) }); });
/* the old inventory lists every sword and armor: gold tiers show there once bought */
for (const g of GOLD) { const T = SWORDS[g.id] ? SWORDS : ARMORS[g.id] ? ARMORS : null; if (T) Object.defineProperty(T, g.id, { value: T[g.id], enumerable: false, configurable: true, writable: true }); }
M7.goldOwnedFix = function () { for (const g of GOLD) { const T = SWORDS[g.id] ? SWORDS : ARMORS[g.id] ? ARMORS : null; if (T) Object.defineProperty(T, g.id, { value: T[g.id], enumerable: !!X.owned(g.id), configurable: true, writable: true }); } };
M7.goldOwnedFix();
M7.buyGold = function (id) { const g = GOLD.find(x => x.id === id), gi = MWU.X.GEAR[id]; if (!g || !gi) return;
  if (X.owned(id)) { UI.toast(TR('Shop', 'Toko'), TR('You already own this.', 'Kamu sudah memiliki item ini.')); return; }
  if (lvl() < g.lv) { sfx('err'); UI.toast(TR('Shop', 'Toko'), TR('Requires level ', 'Butuh level ') + g.lv); return; }
  if (SAVE.gold < g.gold) { sfx('err'); UI.toast(TR('Shop', 'Toko'), TR('Not enough gold.', 'Gold tidak cukup.')); return; }
  SAVE.gold -= g.gold; X.grant(id); M7.goldOwnedFix(); save(); sfx('buy'); note('item', TR('Bought', 'Dibeli'), gi.n, 'coin'); };
/* level requirement when equipping (gold tiers carry one) */
{ const we0 = UIX.wequip; if (we0) UIX.wequip = function (slot, id) { const g = id && MWU.X.GEAR[id]; if (g && g.lv && lvl() < g.lv) { sfx('err'); UI.toast(TR('Equipment', 'Perlengkapan'), TR('Requires level ', 'Butuh level ') + g.lv); return; } return we0.apply(this, arguments); }; }

/* ---------- ownership: wallet -> the game's tables ---------- */
{ let grants = SH.own || {}, merged = null;
  Object.defineProperty(SH, 'own', { configurable: true, enumerable: true,
    get() { if (merged) return merged; const o = Object.assign({}, grants), W = M7.W; if (W && W.inv) for (const id in W.inv) if (PX[id] && PX[id].m7) o[id] = 1; return merged = o; },
    set(v) { grants = v || {}; merged = null; } });
  M7.ownDirty = () => { merged = null; }; }
/* the premium shop's own catalogue never lists these: they come from diamonds, bundles and the gacha */
{ let L0 = (SH.list || []).filter(id => !(PX[id] && PX[id].m7));
  Object.defineProperty(SH, 'list', { configurable: true, enumerable: true, get() { return L0; }, set(v) { L0 = (v || []).filter(id => !(PX[id] && PX[id].m7)); } }); }
M7.syncOwned = function () { M7.ownDirty(); const W = M7.W || {}, inv = W.inv || {}, w = X.WS(); let ch = false;
  try { SH.applyOwned(); } catch (e) { console.warn('[M7] applyOwned', e); }
  for (const id in CAT.items) { const it = CAT.items[id], has = !!inv[id];
    if (it.cat === 'acc') { if (has && !w.gear[id]) { w.gear[id] = 1; ch = true; } else if (!has && w.gear[id]) { delete w.gear[id]; ch = true; for (const c of ['sam', 'sya', 'geral']) if (w.eq[c] && w.eq[c].acc === id) delete w.eq[c].acc; } }
    else if (it.cat === 'pet' && has && !X.SPRC['pet_' + id]) { try { X.SPRC['pet_' + id] = SH.art(id).frames; } catch (e) {} } }
  const s = S(); for (const c in s.eq) for (const k of ['cos', 'fx', 'aura']) { const id = s.eq[c][k]; if (id && !inv[id]) { delete s.eq[c][k]; ch = true; } }
  if (ch) { save(); try { X.refreshHeroes(); } catch (e) {} for (const k of ['sam', 'sya']) { try { HKEY[k] = null; } catch (e) {} } }
  try { for (const p of G.players || []) p.refresh(); } catch (e) {} };

/* ---------- pictures ---------- */
const BMP = {
  ring: ['....bb....', '...baab...', '....aa....', '..kkkkkk..', '.kg....gk.', 'kg......gk', 'kg......gk', '.kg....gk.', '..kggggk..', '...kkkk...'],
  amulet: ['g........g', '.g......g.', '..g....g..', '...g..g...', '....gg....', '...kaak...', '..kabbak..', '..kaaaak..', '...kcck...', '....kk....'],
  fang: ['g........g', '.g......g.', '..gggggg..', '....ww....', '...wwww...', '...wwwc...', '....wwc...', '....wc....', '.....c....', '..........'],
  eye: ['....gg....', '...gkkg...', '..gkaakg..', '.gkabbakg.', 'gka.kk.akg', 'gka.kk.akg', '.gkaaaakg.', '..gkaakg..', '...gkkg...', '....gg....'],
  sigil: ['...aaaa...', '..a.bb.a..', '.a.b..b.a.', 'a.b.ww.b.a', 'a.bwkkwb.a', 'a.bwkkwb.a', 'a.b.ww.b.a', '.a.b..b.a.', '..a.bb.a..', '...aaaa...'],
  heart: ['.kk...kk..', 'kabk.kabk.', 'kaabkaabk.', 'kaaaaaaak.', 'kaaaaaaak.', '.kaaaaak..', '..kaaak...', '...kak....', '....k.....', '..........'],
  crown: ['g...a...g.', 'gg.aaa.gg.', 'ggggbgggg.', 'gkgggggkg.', 'gggaggagg.', 'ggggggggg.', '.kkkkkkk..', '..........', '..........', '..........'],
  wings: ['a........a', 'ab......ba', 'abb....bba', '.abbwwbba.', '.aabwwbaa.', '..aabbaa..', '..a.bb.a..', '.a..ww..a.', 'a........a', '..........'],
  hit: ['....w.....', '....b.....', '.w..a..w..', '..b.a.b...', '...aaa....', 'wbaawaabw.', '...aaa....', '..b.a.b...', '.w..a..w..', '....b.....'],
  aura: ['...bbbb...', '..b....b..', '.b..aa..b.', 'b..a..a..b', 'b.a.ww.a.b', 'b.a.ww.a.b', 'b..a..a..b', '.b..aa..b.', '..b....b..', '...bbbb...'],
  gold: ['..........', '...kkkk...', '..kggggk..', '..kgbbgk..', '.kkggggkk.', 'kggkkkkggk', 'kgbggggbgk', 'kggggggggk', '.kkkkkkkk.', '..........'],
  potion: ['...kkkk...', '....kk....', '....bb....', '...kaak...', '..kabaak..', '.kaabaaak.', '.kaaaaaak.', '.kaaaaaak.', '..kcccck..', '...kkkk...'],
  mat: ['.kkkkkkkk.', 'kggggggggk', 'kgkkkkkkgk', 'kgk.ab.kgk', 'kgk.aa.kgk', 'kggggggggk', 'kgkkkkkkgk', 'kgkbaa.kgk', 'kggggggggk', '.kkkkkkkk.'],
  book: ['.kkkkkkk..', 'kaaaaaaak.', 'kabbbbbak.', 'kaaawaaak.', 'kaawwwaak.', 'kaaawaaak.', 'kaaaaaaak.', 'kwwwwwwwk.', 'kkkkkkkkk.', '..........'],
  tix: ['..........', 'kkkkkkkkkk', 'kaaaaaaaak', 'k.abbbba.k', 'ka.bwwb.ak', 'ka.bwwb.ak', 'k.abbbba.k', 'kaaaaaaaak', 'kkkkkkkkkk', '..........'],
  might: ['...kkkk...', '....kk....', '....ww....', '...kaak...', '..kabaak..', '.kaabaaak.', '.kaaaaaak.', '.kawaaaak.', '..kcccck..', '...kkkk...']
};
const FXCOL = { fire: '#ff6a2a', ice: '#6ad8ff', gold: '#ffd040', dark: '#b060ff', star: '#fff0a0', blue: '#7ab8ff', crimson: '#ff3a4a' };
const KCOL = { gold: '#ffc83a', potion: '#ff5a7a', mat: '#a0703a', book: '#4a7ae0', tix: '#4fb2ff', mtix: '#ff4f7a', might: '#ff6a3c', hunt: '#7ae07a' };
function hexMul(h, k) { const n = parseInt(h.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
const ART = {};
function ownArt(id) { if (ART[id]) return ART[id]; const it = CAT.items[id]; let rows, col;
  if (it.cat === 'acc') { rows = BMP[it.shape] || BMP.ring; col = it.col; }
  else if (it.cat === 'effect') { rows = it.sub === 'aura' ? BMP.aura : BMP.hit; col = FXCOL[it.fx] || '#ffd040'; }
  else { rows = BMP[it.kind === 'mtix' ? 'tix' : it.kind === 'hunt' ? 'might' : it.kind] || BMP.gold; col = KCOL[it.kind] || '#ffd040'; }
  const P = { a: col, b: hexMul(col, 1.5), c: hexMul(col, .55), k: '#1a0d10', g: '#e8b84a', w: '#ffffff' }, c = document.createElement('canvas'); c.width = 10; c.height = 10; const x = c.getContext('2d');
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[i]; if (k === '.' || !P[k]) continue; x.fillStyle = P[k]; x.fillRect(i, j, 1, 1); } });
  return ART[id] = c; }
const URLC = {};
/* one picture for the pages: premium items use the game's own premium art, the rest the drawn art above */
M7.artURL = function (id, sc) { sc = sc || 3; const key = id + '@' + sc; if (URLC[key]) return URLC[key]; const it = CAT.items[id]; if (!it) return null; let a = null;
  try { if (PX[id]) a = SH.artURL(id, sc); else if (COSPX[id]) { PX[id] = COSPX[id]; try { a = SH.artURL(id, sc); } finally { delete PX[id]; } } } catch (e) { a = null; }
  if (!a) { const f = ownArt(id), pad = 4 * sc, s2 = sc * 2.4, w = Math.round(10 * s2 + pad * 2), cv = document.createElement('canvas'); cv.width = cv.height = w; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    const glow = it.cat === 'effect' ? FXCOL[it.fx] : it.col || CAT.RCOL[it.r]; x.save(); x.shadowColor = glow || '#ffd040'; x.shadowBlur = (it.r >= 2 ? 4 : 2) * sc; x.drawImage(f, pad, pad, 10 * s2, 10 * s2); x.restore(); x.drawImage(f, pad, pad, 10 * s2, 10 * s2);
    a = { url: cv.toDataURL(), w, h: w, n: 1 }; }
  return URLC[key] = a; };
M7.artHTML = function (id, sc, cls) { const it = CAT.items[id] || {}, a = M7.artURL(id, sc); if (!a) return ''; const g = (PX[id] && PX[id].dz.glow) || (COSPX[id] && COSPX[id].dz.glow) || FXCOL[it.fx] || it.col || CAT.RCOL[it.r];
  return `<span class="m7art r${it.r | 0} ${cls || ''}" style="--gl:${g}">${it.r >= 3 ? '<i class="au"></i>' : ''}<i class="im${a.n > 1 ? ' two' : ''}" style="width:${a.w}px;height:${a.h}px;background-image:url(${a.url})"></i>${it.r >= 4 ? '<i class="sp s1"></i><i class="sp s2"></i><i class="sp s3"></i>' : ''}</span>`; };
/* bag icons for the drawn items */
{ const wi0 = IDEF.wi; IDEF.wi = function (p, a) { const m = /^g:(m7_.+)$/.exec(a), it = m && CAT.items[m[1]]; if (!it || PX[m[1]]) return wi0.apply(this, arguments);
    try { const f = ownArt(m[1]), d = f.getContext('2d').getImageData(0, 0, 10, 10).data; for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const k = (j * 10 + i) * 4; if (d[k + 3] > 8) p.set(i + 3, j + 3, (0xff000000 | d[k + 2] << 16 | d[k + 1] << 8 | d[k]) >>> 0); } } catch (e) { wi0.call(this, p, 'x:gem'); } }; }

/* ---------- text ---------- */
const STL = { atk: ['Attack', 'Serangan'], def: ['Defense', 'Pertahanan'], hp: ['Health', 'Darah'], mp: ['Mana', 'Mana'], crit: ['Critical', 'Kritikal'], ls: ['Lifesteal', 'Serap darah'], burn: ['Burn chance', 'Peluang bakar'], slow: ['Chill chance', 'Peluang beku'], psn: ['Poison chance', 'Peluang racun'], chain: ['Lightning chain', 'Petir berantai'], holy: ['Heal on critical', 'Pulih saat kritikal'], boss: ['Boss damage', 'Damage bos'], ult: ['Ultimate gain', 'Isi ultimate'], gold: ['Gold found', 'Gold'], exp: ['Experience', 'EXP'], atkP: ['Attack', 'Serangan'], hpP: ['Health', 'Darah'], defP: ['Defense', 'Pertahanan'], dmgP: ['All damage', 'Semua damage'], cdm: ['Crit damage', 'Damage kritikal'], spd: ['Move speed', 'Kecepatan'], mpR: ['Mana regen', 'Regen mana'], mast: ['Skill damage', 'Damage skill'], fin: ['Finisher damage', 'Damage pamungkas'], qd: ['Dodge recovery', 'Pemulihan dodge'], regen: ['Health regen /s', 'Regen darah /dtk'], berserk: ['Attack below 50% HP', 'Serangan saat HP < 50%'], mat: ['Material drops', 'Drop material'], mpk: ['Mana per kill', 'Mana per kill'] };
const FLATK = { atk: 1, def: 1, hp: 1, mp: 1, mpk: 1 };
M7.stLine = (k, v) => { const n = STL[k] ? T2(STL[k]) : k; if (FLATK[k]) return n + ' +' + fmt(v); if (k === 'cdm') return n + ' +' + Math.round(v * 100) + '%'; return n + ' +' + (Math.round(v * 1000) / 10) + '%'; };
M7.stats = function (id, L) { const it = CAT.items[id]; if (!it) return {}; const o = Object.assign({}, CAT.baseStats(it, L || lvl())); for (const k in it.sec || {}) o[k] = (o[k] || 0) + it.sec[k]; if (it.cat === 'pet') { o.atkP = CAT.PETB[it.r]; o.hpP = CAT.PETB[it.r]; } return o; };
M7.statText = function (id, L) { const o = M7.stats(id, L); return Object.keys(o).map(k => M7.stLine(k, o[k])).join(' · '); };
M7.catName = c => T2({ sword: ['Weapon', 'Senjata'], armor: ['Armor', 'Zirah'], helm: ['Helmet', 'Helm'], pet: ['Dragon Pet', 'Pet Naga'], acc: ['Accessory', 'Aksesori'], costume: ['Costume', 'Kostum'], effect: ['Effect', 'Efek'], item: ['Item', 'Item'] }[c] || [c, c]);
M7.rarName = r => ID() ? CAT.RAR_ID[r] : CAT.RAR[r];
M7.clsName = it => it.cls && CAT.CLS[it.cls] ? T2(CAT.CLS[it.cls].n) : M7.rarName(it.r);

/* =====================================================================
   MEGA7: COSTUMES, ATTACK EFFECTS, AURAS, WINGS
   - a costume changes only how the hero looks: the armor's stats stay
   - an attack effect adds its sparks to every hit you land
   - an aura is a soft light around the hero; wings open behind it
   All of it is drawn only with quality above "low" and is skipped for
   heroes off screen. Equip slots live in SAVE.m7.eq[hero].
   ===================================================================== */
const SLOTN = { cos: ['Costume', 'Kostum'], fx: ['Attack effect', 'Efek serangan'], aura: ['Aura', 'Aura'] };
M7.slotOf = it => it.cat === 'costume' ? 'cos' : it.cat === 'effect' ? (it.sub === 'aura' ? 'aura' : 'fx') : '';
M7.equipStyle = function (ch, id) { const it = CAT.items[id], sl = it && M7.slotOf(it); if (!sl) return false; if (!M7.owned(id)) { UI.toast(TR('Style', 'Gaya'), TR('You do not own this yet.', 'Kamu belum memiliki item ini.')); return false; }
  const e = S().eq[ch] || (S().eq[ch] = {}); if (e[sl] === id) delete e[sl]; else e[sl] = id; save(); if (sl === 'cos') { try { HKEY[ch] = null; bakeHero(ch); } catch (er) {} } try { for (const p of G.players || []) if (p.ch === ch) p.refresh(); } catch (er) {} sfx('check'); return true; };
const styleOf = (ch, sl) => { const id = S().eq[ch] && S().eq[ch][sl]; return id && M7.owned(id) ? id : ''; };

/* costume: the rig is dressed with the costume's look, the stats keep reading the real armor */
{ const bh0 = window.bakeHero; window.bakeHero = function (ch) { const cos = styleOf(ch, 'cos'); if (!cos || !SAVE.eq[ch] || (NET.on && NET.role === 'guest') || !ARMORS[cos]) return bh0.apply(this, arguments);
    const real = SAVE.eq[ch]; SAVE.eq[ch] = Object.assign({}, real, { armor: cos }); try { return bh0.apply(this, arguments); } finally { SAVE.eq[ch] = real; } }; }

/* attack effects on every landed hit */
const FXP = { fire: 'fire', ice: 'ice', gold: 'gold', dark: 'dark', star: 'gold', blue: 'blue', crimson: 'red' };
const RSET = { fire: 'fire', ice: 'ice', gold: 'white', dark: 'dark', star: 'white', blue: 'ice', crimson: 'fire' };
{ const ad0 = RB.afterDeal; RB.afterDeal = function (pl, e, a, B, p, dealt) { if (ad0) ad0.apply(this, arguments);
    try { if (!(dealt > 0) || !(SAVE.set.q > 0) || !pl || !pl.ch) return; const id = styleOf(pl.ch, 'fx'); if (!id) return; const it = CAT.items[id], x = p ? p[0] : e.x, y = p ? p[1] : e.y - (e.h || 16) / 2;
      const big = a && (a.fin || a.heavy || a.spc) || pl._rbCrit; sparks(x, y, big ? 9 : 4, FXP[it.fx] || 'gold', big ? 2.6 : 1.8); if (big) ring(x, y, RSET[it.fx] || 'white');
      if (it.fx === 'star' && pl._rbCrit) { for (let i = 0; i < 5; i++) pt(x + rnd(-22, 22), y - rnd(30, 60), rnd(-.3, .3), rnd(1.6, 2.6), 22, PC.gold, 2, .02, 1); } } catch (er) {} }; }

/* auras and wings: soft light behind the hero, a few motes */
const AURC = { fire: ['#ff6a2a', 'fire'], ice: ['#7ad8ff', 'ice'], gold: ['#ffe27a', 'gold'], blue: ['#7ab8ff', 'blue'], crimson: ['#ff3a4a', 'red'], dark: ['#b060ff', 'dark'] };
{ const wt0 = RB.wpnTick; RB.wpnTick = function (L) { if (wt0) wt0.apply(this, arguments); if (!(SAVE.set.q > 0) || lowGfx()) return;
    try { for (const p of G.players) { if (!p.alive || p.x < G.cam.x - 40 || p.x > G.cam.x + G.VW + 40) continue; const id = styleOf(p.ch, 'aura'); if (!id || (G.time + p.ch.length) % 6) continue; const C = AURC[CAT.items[id].fx] || AURC.gold;
        pt(p.x + rnd(-9, 9), p.y - rnd(2, 26), rnd(-.15, .15), rnd(-.7, -.25), 22, PC[C[1]] || PC.gold, 1, -.004, 1); } } catch (e) {} }; }
function wingDraw(c, p, t) { const fl = Math.sin(t * .12) * 3, x = Math.round(p.x - p.face * 2), y = Math.round(p.y - 20); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55;
  for (const s of [-1, 1]) { const g = c.createLinearGradient(x, y, x + s * 26, y - 14); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(160,220,255,.7)'); g.addColorStop(1, 'rgba(120,160,255,0)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 12, y - 18 - fl, x + s * 28, y - 16 - fl); c.quadraticCurveTo(x + s * 20, y - 8, x + s * 24, y - 4 + fl * .3); c.quadraticCurveTo(x + s * 14, y - 2, x + s * 18, y + 6); c.quadraticCurveTo(x + s * 8, y + 2, x, y + 4); c.closePath(); c.fill(); }
  c.restore(); }
{ const wd0 = RB.worldDraw; RB.worldDraw = function (c, L) { wd0.apply(this, arguments); if (!(SAVE.set.q > 0)) return;
    try { for (const p of G.players) { if (!p.alive || p.x < G.cam.x - 40 || p.x > G.cam.x + G.VW + 40) continue; const id = styleOf(p.ch, 'aura');
        if (id) { const C = AURC[CAT.items[id].fx] || AURC.gold, r = 22, gx = Math.round(p.x), gy = Math.round(p.y - 14), g = c.createRadialGradient(gx, gy, 1, gx, gy, r); g.addColorStop(0, C[0]); g.addColorStop(1, 'rgba(0,0,0,0)');
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = .18 + Math.sin(G.time * .07) * .05; c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
        const w2 = X.WS().eq[p.ch] || {}; if (w2.acc && CAT.items[w2.acc] && CAT.items[w2.acc].wings && M7.owned(w2.acc) && !lowGfx()) wingDraw(c, p, G.time); } } catch (e) {} }; }

/* ---------- the "Style" section under the bag ---------- */
M7.styleHTML = function (ch) { const e = S().eq[ch] || {}, own = M7.wallet().inv || {}, rows = [];
  for (const sl of ['cos', 'fx', 'aura']) { const list = Object.keys(own).filter(id => CAT.items[id] && M7.slotOf(CAT.items[id]) === sl);
    rows.push(`<div class="m7sty"><b>${E(T2(SLOTN[sl]))}</b><div class="m7styl">${list.length ? list.map(id => { const it = CAT.items[id]; return `<button class="m7st r${it.r} ${e[sl] === id ? 'on' : ''}" data-a="m7style:${ch}:${id}" title="${E(T2(it.n))}">${M7.artHTML(id, 2, 'sm')}<span>${E(T2(it.n))}</span></button>`; }).join('') : `<span class="hint">${E(TR('None yet. Get them from the Shop or the Gacha.', 'Belum ada. Dapatkan dari Toko atau Gacha.'))}</span>`}</div></div>`); }
  return `<section class="m7stys"><h3>${ico('wing', 'hi3')}${E(TR('Style · costume, attack effect, aura', 'Gaya · kostum, efek serangan, aura'))}</h3>${rows.join('')}</section>`; };
UIX.m7style = function (ch, id) { if (M7.equipStyle(ch, id)) this.show(this.cur); };
{ const wb0 = UI.S.wbag; if (wb0) UI.S.wbag = function () { let h = wb0.apply(this, arguments); try { const U2 = MWU.ui || {}, ch = U2.who || SAVE.char || 'sam'; if ((U2.btab || 'eq') === 'eq') { const i = h.lastIndexOf('<div class="row end">'); if (i > 0) h = h.slice(0, i) + M7.styleHTML(ch) + h.slice(i); } } catch (e) { console.warn('[M7] bag', e); } return h; }; }

/* =====================================================================
   MEGA7: SKILL TREE DATA AND EFFECTS
   12 branches around the Dragon Heart. A node can be learned when a node
   next to it is learned (the heart counts as learned), when the hero has
   the level, and when there is a free skill point. Every branch has minor
   nodes (5 ranks), notable nodes (3 ranks), one active art and a Mythic
   capstone that needs a high level and points in its own branch.
   Skill points: 3 at level 1, +2 per level, +Skill Books from the server.
   Nothing here changes duels: in PvP every bonus below is switched off.
   ===================================================================== */
const SKB = [
  { k: 'sword', n: ['Sword Mastery', 'Penguasaan Pedang'], col: '#f2c15a', ic: 'sword',
    mi: [['Blade Training', 'Latihan Pedang', 'atkP', .01], ['Finishing Edge', 'Mata Pamungkas', 'fin', .025], ['Clean Cuts', 'Tebasan Bersih', 'dmgP', .006]],
    ma: [['Sharpened Steel', 'Baja Terasah', { atkP: .025 }], ['Combo Flow', 'Aliran Kombo', { fin: .06, dmgP: .01 }], ['Iron Wrist', 'Pergelangan Besi', { atkP: .02, crit: .01 }], ['Swordsman Pride', 'Kebanggaan Pendekar', { dmgP: .02 }], ['Riposte Art', 'Seni Balasan', { fin: .05, defP: .015 }], ['Blade Dancer', 'Penari Pedang', { atkP: .02, spd: .01 }]],
    art: 'tempest', my: ['Sword Saint', 'Santo Pedang', { atkP: .12, fin: .25 }] },
  { k: 'dragon', n: ['Dragon Power', 'Kekuatan Naga'], col: '#ff6a3a', ic: 'dragon',
    mi: [['Dragon Blood', 'Darah Naga', 'hpP', .012], ['Ember Scales', 'Sisik Bara', 'burn', .012], ['Wyrm Strength', 'Kekuatan Wyrm', 'boss', .012]],
    ma: [['Molten Heart', 'Jantung Lebur', { hpP: .03 }], ['Scorched Earth', 'Bumi Hangus', { burn: .04 }], ['Dragon Hide', 'Kulit Naga', { defP: .03, hpP: .015 }], ['Fire Within', 'Api di Dalam', { atkP: .02, burn: .02 }], ['Ancient Roar', 'Raungan Purba', { boss: .04 }], ['Scale Armor', 'Zirah Sisik', { defP: .035 }]],
    art: 'breath', my: ['Dragon Heart', 'Jantung Naga', { hpP: .15, boss: .2, burn: .1 }] },
  { k: 'berserk', n: ['Berserker', 'Berserker'], col: '#e2343c', ic: 'skull',
    mi: [['Fury', 'Amarah', 'berserk', .02], ['Bloodlust', 'Haus Darah', 'atkP', .008], ['Thick Skull', 'Tengkorak Tebal', 'hpP', .01]],
    ma: [['Rampage', 'Mengamuk', { berserk: .05 }], ['Pain Fuel', 'Bahan Bakar Rasa Sakit', { atkP: .02, ls: .004 }], ['Unstoppable', 'Tak Terhentikan', { hpP: .025 }], ['Savage Blows', 'Pukulan Buas', { dmgP: .015 }], ['War Cry', 'Pekik Perang', { ult: .05 }], ['Red Mist', 'Kabut Merah', { berserk: .04, crit: .005 }]],
    art: 'rage', my: ['Undying Rage', 'Amarah Abadi', { berserk: .15, undying: 1 }] },
  { k: 'assassin', n: ['Assassin', 'Assassin'], col: '#b06aff', ic: 'twin',
    mi: [['Precision', 'Presisi', 'crit', .004], ['Venom Edge', 'Bilah Racun', 'psn', .012], ['Shadow Step', 'Langkah Bayang', 'qd', .03]],
    ma: [['Vital Points', 'Titik Vital', { crit: .012 }], ['Toxic Blades', 'Pisau Beracun', { psn: .04 }], ['Silent Kill', 'Bunuh Senyap', { cdm: .06 }], ['Evasion', 'Mengelak', { qd: .08 }], ['Ambush', 'Penyergapan', { dmgP: .015, crit: .005 }], ['Night Hunter', 'Pemburu Malam', { crit: .01, ls: .003 }]],
    art: 'shadow', my: ['Phantom Assassin', 'Assassin Bayangan', { crit: .1, cdm: .5 }] },
  { k: 'guard', n: ['Defense Mastery', 'Penguasaan Pertahanan'], col: '#5aa8ff', ic: 'shield',
    mi: [['Toughness', 'Ketangguhan', 'defP', .015], ['Vitality', 'Vitalitas', 'hpP', .012], ['Second Wind', 'Napas Kedua', 'regen', .0006]],
    ma: [['Shield Wall', 'Dinding Perisai', { defP: .04 }], ['Iron Body', 'Tubuh Besi', { hpP: .03 }], ['Bulwark', 'Benteng', { defP: .025, hpP: .015 }], ['Recovery', 'Pemulihan', { regen: .0015 }], ['Steadfast', 'Teguh', { defP: .03 }], ['Guardian Will', 'Tekad Penjaga', { hpP: .02, regen: .001 }]],
    art: 'aegis', my: ['Immortal Bastion', 'Benteng Abadi', { defP: .25, hpP: .1 }] },
  { k: 'elem', n: ['Elemental Magic', 'Sihir Elemen'], col: '#4ae0d0', ic: 'rune',
    mi: [['Frost Lore', 'Ilmu Beku', 'slow', .012], ['Storm Lore', 'Ilmu Badai', 'chain', .008], ['Arcane Focus', 'Fokus Arkana', 'mast', .02]],
    ma: [['Glacier Mind', 'Pikiran Gletser', { slow: .04 }], ['Thunder Call', 'Panggilan Petir', { chain: .03 }], ['Spellblade', 'Pedang Sihir', { mast: .06 }], ['Mana Well', 'Sumur Mana', { mp: 15, mpR: .003 }], ['Elemental Bond', 'Ikatan Elemen', { burn: .02, slow: .02, chain: .015 }], ['Overflow', 'Luapan', { mast: .05, mpR: .002 }]],
    art: 'nova', my: ['Archmage', 'Penyihir Agung', { mast: .3, chain: .1, slow: .1, burn: .1 }] },
  { k: 'crit', n: ['Critical Damage', 'Damage Kritikal'], col: '#ffe04a', ic: 'eye',
    mi: [['Keen Eye', 'Mata Tajam', 'crit', .004], ['Brutality', 'Kebrutalan', 'cdm', .02], ['Weak Spot', 'Titik Lemah', 'dmgP', .005]],
    ma: [['Lethal Focus', 'Fokus Mematikan', { cdm: .07 }], ['Hawk Eye', 'Mata Elang', { crit: .012 }], ['Overkill', 'Berlebihan', { cdm: .05, dmgP: .01 }], ['Lucky Strike', 'Pukulan Beruntung', { crit: .01, gold: .03 }], ['Heartseeker', 'Pencari Jantung', { cdm: .06 }], ['True Aim', 'Bidikan Sejati', { crit: .015 }]],
    art: 'deadeye', my: ['Executioner', 'Algojo', { cdm: .8, crit: .05 }] },
  { k: 'speed', n: ['Speed & Agility', 'Kecepatan & Kelincahan'], col: '#7ae07a', ic: 'wing',
    mi: [['Swift Feet', 'Kaki Cepat', 'spd', .006], ['Quick Recovery', 'Pulih Cepat', 'qd', .03], ['Light Step', 'Langkah Ringan', 'atkP', .006]],
    ma: [['Sprinter', 'Pelari', { spd: .02 }], ['Acrobat', 'Akrobat', { qd: .08 }], ['Momentum', 'Momentum', { dmgP: .012, spd: .008 }], ['Wind Walker', 'Penjelajah Angin', { spd: .015, qd: .04 }], ['Flicker', 'Kedip', { qd: .06, crit: .005 }], ['Agile Mind', 'Pikiran Lincah', { mpR: .002, spd: .01 }]],
    art: 'wind', my: ['Godspeed', 'Kecepatan Dewa', { spd: .15, qd: .4 }] },
  { k: 'leech', n: ['Life Steal', 'Serap Darah'], col: '#ff4f7a', ic: 'heart',
    mi: [['Blood Drinker', 'Peminum Darah', 'ls', .002], ['Sanguine', 'Sanguin', 'hpP', .01], ['Holy Blood', 'Darah Suci', 'holy', .002]],
    ma: [['Vampiric Touch', 'Sentuhan Vampir', { ls: .006 }], ['Crimson Pact', 'Pakta Merah', { ls: .004, atkP: .01 }], ['Life Bloom', 'Mekar Kehidupan', { holy: .005, regen: .0008 }], ['Leech Field', 'Medan Hisap', { ls: .005 }], ['Blood Shield', 'Perisai Darah', { hpP: .025 }], ['Thirst', 'Dahaga', { ls: .004, crit: .006 }]],
    art: 'harvest', my: ['Vampire Lord', 'Raja Vampir', { ls: .06, holy: .03 }] },
  { k: 'ult', n: ['Ultimate Skills', 'Skill Ultimate'], col: '#f6d98d', ic: 'ult',
    mi: [['Charge Up', 'Mengisi Daya', 'ult', .02], ['Battle Focus', 'Fokus Tempur', 'mpR', .001], ['Finale', 'Final', 'fin', .02]],
    ma: [['Surge', 'Gelombang', { ult: .06 }], ['Mana Tide', 'Pasang Mana', { mpR: .003, mp: 10 }], ['Grand Finale', 'Final Agung', { fin: .06 }], ['Limitless', 'Tanpa Batas', { ult: .05, mast: .02 }], ['Spirit Link', 'Ikatan Roh', { mp: 20 }], ['Crescendo', 'Klimaks', { ult: .04, dmgP: .01 }]],
    art: 'overdrive', my: ['Limit Break', 'Lewati Batas', { ult: .4, fin: .2, mast: .2 }] },
  { k: 'slayer', n: ['Dragon Slayer Technique', 'Teknik Pembantai Naga'], col: '#ff9a3a', ic: 'swordleg',
    mi: [['Hunter Instinct', 'Naluri Pemburu', 'boss', .012], ['Trophy Hunter', 'Pemburu Trofi', 'gold', .02], ['Veteran', 'Veteran', 'exp', .01]],
    ma: [['Giant Killer', 'Pembunuh Raksasa', { boss: .04 }], ['Scale Breaker', 'Pemecah Sisik', { boss: .03, crit: .006 }], ['Bounty', 'Hadiah Buruan', { gold: .06 }], ['Lore Master', 'Ahli Lore', { exp: .03 }], ['Slayer Oath', 'Sumpah Pembantai', { boss: .035, atkP: .01 }], ['Wyrm Bane', 'Kutukan Wyrm', { boss: .05 }]],
    art: 'judgment', my: ['Slayer of Gods', 'Pembantai Dewa', { boss: .4, crit: .05 }] },
  { k: 'legend', n: ['Legendary Awakening', 'Kebangkitan Legendaris'], col: '#ff4fd8', ic: 'crown', lv0: 40,
    mi: [['Awakened Power', 'Kekuatan Bangkit', 'allP', .006], ['Awakened Body', 'Tubuh Bangkit', 'hpP', .01], ['Awakened Soul', 'Jiwa Bangkit', 'dmgP', .006]],
    ma: [['Legend Born', 'Lahirnya Legenda', { allP: .015 }], ['Mythic Will', 'Tekad Mitis', { dmgP: .015, defP: .01 }], ['Starlit Path', 'Jalan Berbintang', { crit: .01, cdm: .05 }], ['Eternal Flame', 'Api Abadi', { atkP: .02, burn: .02 }], ['Divine Guard', 'Penjaga Ilahi', { defP: .02, hpP: .02 }], ['Fated One', 'Sang Terpilih', { allP: .02 }]],
    art: 'awaken', my: ['Legendary Awakening', 'Kebangkitan Legendaris', { allP: .1, dmgP: .05 }] }
];
const ARTS = {
  tempest: { n: ['Blade Tempest', 'Badai Pedang'], d: ['Spin and cut everything around you.', 'Berputar dan menebas semua di sekitarmu.'], cd: 12, mp: 18, ic: 'sword' },
  breath: { n: ['Dragon Breath', 'Napas Naga'], d: ['A cone of dragon fire ahead. Burns.', 'Semburan api naga ke depan. Membakar.'], cd: 15, mp: 20, ic: 'flame' },
  rage: { n: ['Blood Rage', 'Amarah Darah'], d: ['Costs 10% HP. +30% damage and speed for 8 s.', 'Memakan 10% HP. +30% damage dan kecepatan selama 8 dtk.'], cd: 24, mp: 0, ic: 'skull' },
  shadow: { n: ['Shadow Dash', 'Sabetan Bayangan'], d: ['Dash forward through enemies with a sure critical.', 'Melesat menembus musuh dengan kritikal pasti.'], cd: 10, mp: 15, ic: 'twin' },
  aegis: { n: ['Aegis Wall', 'Dinding Aegis'], d: ['Take 70% less damage for 5 s.', 'Menerima 70% damage lebih sedikit selama 5 dtk.'], cd: 22, mp: 15, ic: 'shield' },
  nova: { n: ['Elemental Nova', 'Nova Elemen'], d: ['A burst that burns, chills and shocks.', 'Ledakan yang membakar, membekukan, dan menyetrum.'], cd: 14, mp: 25, ic: 'rune' },
  deadeye: { n: ['Deadeye', 'Mata Maut'], d: ['Your next 5 hits are critical (8 s).', '5 serangan berikutnya pasti kritikal (8 dtk).'], cd: 20, mp: 15, ic: 'eye' },
  wind: { n: ['Wind Rush', 'Terjangan Angin'], d: ['+40% speed and an instant dodge for 6 s.', '+40% kecepatan dan dodge instan selama 6 dtk.'], cd: 18, mp: 10, ic: 'wing' },
  harvest: { n: ['Crimson Harvest', 'Panen Merah'], d: ['Drain enemies around you; heal 30% of it.', 'Menghisap musuh di sekitarmu; pulih 30% darinya.'], cd: 16, mp: 20, ic: 'heart' },
  overdrive: { n: ['Overdrive', 'Overdrive'], d: ['Fill the ultimate gauge by 50.', 'Mengisi gauge ultimate sebesar 50.'], cd: 40, mp: 30, ic: 'ult' },
  judgment: { n: ["Slayer's Judgment", 'Penghakiman Pembantai'], d: ['A huge strike on the nearest enemy. Bosses take more.', 'Serangan besar ke musuh terdekat. Bos menerima lebih.'], cd: 18, mp: 25, ic: 'swordleg' },
  awaken: { n: ['Awakened Form', 'Wujud Bangkit'], d: ['+25% damage and defense for 10 s.', '+25% damage dan pertahanan selama 10 dtk.'], cd: 35, mp: 30, ic: 'crown' }
};
M7.SKB = SKB; M7.ARTS = ARTS;

/* ---------- the graph ---------- */
const NODES = {}, NL = [];
function node(o) { NODES[o.id] = o; NL.push(o); o.links = o.links || []; return o; }
function link(a, b) { if (!a || !b) return; if (a.links.indexOf(b.id) < 0) a.links.push(b.id); if (b.links.indexOf(a.id) < 0) b.links.push(a.id); }
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
node({ id: 'core', b: -1, k: 'core', max: 1, eff: {}, req: 1, x: 0, y: 0, r: 0, a: 0, n: ['Dragon Heart', 'Jantung Naga'] });
const SP = [150, 214, 278, 342, 410, 478, 548, 618, 690, 762, 836, 916];
SKB.forEach((B, bi) => { const ang = (bi * 30 - 90) * Math.PI / 180, lv0 = B.lv0 || 0, mc = {}, cnt = k => (mc[k] = (mc[k] | 0) + 1);
  B.ang = ang; B.ids = [];
  const mk = (id, kind, idx, r, a, extra) => { let o;
    if (kind === 'minor') { const m = B.mi[idx % B.mi.length], c = cnt(m[2]); o = { k: 'minor', max: 5, eff: { [m[2]]: m[3] }, n: [m[0] + ' ' + ROMAN[c - 1], m[1] + ' ' + ROMAN[c - 1]] }; }
    else if (kind === 'major') { const m = B.ma[idx]; o = { k: 'major', max: 3, eff: m[2], n: [m[0], m[1]] }; }
    else if (kind === 'active') { const A = ARTS[B.art]; o = { k: 'active', max: 3, eff: {}, art: B.art, n: A.n }; }
    else { o = { k: 'mythic', max: 1, eff: B.my[2], n: [B.my[0], B.my[1]], cost: 3 }; }
    Object.assign(o, { id, b: bi, r, a, x: Math.cos(a) * r, y: Math.sin(a) * r }, extra || {}); B.ids.push(id); return node(o); };
  const spine = []; const kinds = ['minor', 'minor', 'major', 'minor', 'minor', 'major', 'minor', 'minor', 'minor', 'major', 'minor', 'mythic'];
  let mi = 0, ma = 0;
  kinds.forEach((k, i) => { const n = mk(B.k + '_s' + i, k, k === 'minor' ? mi++ : ma, SP[i], ang, { req: Math.max(1, lv0 + Math.round(i * 4.2)) }); if (k === 'major') ma++; if (k === 'mythic') { n.req = lv0 ? 100 : 60; n.need = 20; } spine.push(n); if (i) link(spine[i - 1], n); });
  link(NODES.core, spine[0]);
  /* two clusters off the spine, curving away like branches of a tree */
  [[3, 1, ['minor', 'minor', 'major', 'minor', 'active']], [7, -1, ['minor', 'minor', 'major', 'minor', 'major']]].forEach(([at, side, ks], fi) => { let prev = spine[at];
    ks.forEach((k, j) => { const r = SP[at] + (j + 1) * 62, a = ang + side * (4.2 + j * 2.35) * Math.PI / 180;
      const n = mk(B.k + '_' + 'ab'[fi] + j, k, k === 'minor' ? mi++ : ma, r, a, { req: Math.max(1, lv0 + Math.round((at + j + 1) * 4.2)) }); if (k === 'major') ma++; link(prev, n); prev = n; }); });
});
/* the rings: the first and the middle node of every branch are joined to their neighbours */
for (let i = 0; i < SKB.length; i++) { const j = (i + 1) % SKB.length; link(NODES[SKB[i].k + '_s0'], NODES[SKB[j].k + '_s0']); link(NODES[SKB[i].k + '_s6'], NODES[SKB[j].k + '_s6']); }
M7.NODES = NODES; M7.NL = NL;

/* ---------- ranks, points, rules ---------- */
const rk = id => id === 'core' ? 1 : (S().sk[id] | 0);
M7.rk = rk;
const costOf = n => n.cost || 1;
M7.spTotal = () => 3 + (lvl() - 1) * 2 + (((M7.W && M7.W.bag && M7.W.bag.book) | 0)) + (S().spBonus | 0);
M7.spUsed = () => { let u = 0; const s = S().sk; for (const id in s) { const n = NODES[id]; if (n) u += (s[id] | 0) * costOf(n); } return u; };
M7.spFree = () => M7.spTotal() - M7.spUsed();
M7.branchPts = b => { let u = 0; for (const id of SKB[b].ids) u += rk(id) * costOf(NODES[id]); return u; };
M7.why = function (id) { const n = NODES[id]; if (!n || n.k === 'core') return 'core'; const r = rk(id);
  if (r >= n.max) return 'max';
  if (!n.links.some(l => rk(l) > 0)) return 'path';
  if (lvl() < n.req) return 'level';
  if (n.need && M7.branchPts(n.b) < n.need) return 'branch';
  if (M7.spFree() < costOf(n)) return 'points';
  return ''; };
M7.learn = function (id) { const n = NODES[id], w = M7.why(id); if (w) return w; S().sk[id] = rk(id) + 1; M7.skDirty(); save(); try { for (const p of G.players || []) p.refresh(); } catch (e) {} return ''; };
/* reset: every point comes back; the equipped art is kept only if still learned */
M7.resetSk = function () { const s = S(); s.sk = {}; s.art = ''; M7.skDirty(); save(); try { for (const p of G.players || []) p.refresh(); UI.layoutTouch(); } catch (e) {} };

let SKC = null; M7.skDirty = () => { SKC = null; };
/* the sum of every learned node, the costume, the attack effect, the aura and the Ancient Dragon set */
M7.bonus = function (ch) { if (!SKC) { const o = {}; for (const id in S().sk) { const n = NODES[id], r = S().sk[id] | 0; if (!n || !r) continue; for (const k in n.eff) o[k] = (o[k] || 0) + n.eff[k] * (n.k === 'mythic' ? 1 : r); } SKC = o; }
  const o = Object.assign({}, SKC), e = S().eq[ch] || {}, inv = (M7.W && M7.W.inv) || {};
  for (const sl of ['cos', 'fx', 'aura']) { const id = e[sl], it = id && inv[id] && CAT.items[id]; if (it) for (const k in it.sec) o[k] = (o[k] || 0) + it.sec[k]; }
  try { const SE = CAT.SETS.anc, w = X.WS(), worn = [SAVE.eq[ch] && SAVE.eq[ch].sword, SAVE.eq[ch] && SAVE.eq[ch].armor, w.eq[ch] && w.eq[ch].helm], c = SE.ids.filter(id => worn.indexOf(id) >= 0 && inv[id]).length;
    const sb = c >= 3 ? SE.b3 : c >= 2 ? SE.b2 : null; if (sb) for (const k in sb) o[k] = (o[k] || 0) + sb[k]; o._set = c; } catch (e) {}
  if (o.allP) { o.atkP = (o.atkP || 0) + o.allP; o.hpP = (o.hpP || 0) + o.allP; o.defP = (o.defP || 0) + o.allP; }
  return o; };

/* ---------- into the hero's numbers (outermost layer, so it sees every other bonus) ---------- */
const SAFE = { atk: 10, def: 0, maxHp: 100, maxMp: 50, crit: .05, cdm: 1.8, dmgMul: 1, fin: 1, mast: 1, ultGain: 1, mpRegen: .035 };
{ const cs0 = window.calcStats; window.calcStats = function (ch) { const r = cs0.apply(this, arguments);
    try { if (r && !inPvp()) { const b = M7.bonus(ch);
        if (b.atkP) r.atk *= 1 + b.atkP; if (b.hpP) r.maxHp = Math.round(r.maxHp * (1 + b.hpP)); if (b.defP) r.def *= 1 + b.defP; if (b.mp) r.maxMp += b.mp;
        if (b.crit) r.crit = Math.min(.85, (r.crit || 0) + b.crit); if (b.cdm) r.cdm = (r.cdm || 1.8) + b.cdm; if (b.dmgP) r.dmgMul = (r.dmgMul || 1) * (1 + b.dmgP);
        if (b.fin) r.fin = (r.fin || 1) + b.fin; if (b.mast) r.mast = (r.mast || 1) + b.mast; if (b.ult) r.ultGain = (r.ultGain || 1) * (1 + b.ult); if (b.mpR) r.mpRegen = (r.mpRegen || .035) + b.mpR;
        if (b.spd) r.spdM = (r.spdM || 1) * (1 + Math.min(.35, b.spd));
        r.wx = r.wx || {}; for (const k of ['ls', 'burn', 'slow', 'psn', 'chain', 'holy', 'boss', 'gold', 'exp']) if (b[k]) r.wx[k] = (r.wx[k] || 0) + b[k];
        r.m7 = { berserk: b.berserk || 0, qd: Math.min(.8, b.qd || 0), regen: Math.min(.01, b.regen || 0), undying: !!b.undying, set: b._set | 0 }; } }
    catch (e) { if (!M7.cerr) { M7.cerr = 1; console.error('[M7] stats', e); } }
    /* a broken number from any layer must never reach the damage code */
    try { if (r) for (const k in SAFE) if (k in r && !isFinite(r[k])) { r[k] = SAFE[k]; if (!M7.nan) { M7.nan = 1; console.warn('[M7] non-finite stat repaired:', k); } } } catch (e) {}
    return r; }; }
/* speed from the tree also reaches heroes whose table was copied before */
{ const rf0 = Player.prototype.refresh; Player.prototype.refresh = function () { rf0.apply(this, arguments); try { const m = this.s && this.s.spdM || 1, B = HERO[this.ch]; if (m > 1.001 && !inPvp() && (!this.H || this.H.__m !== m)) { const o = Object.create(B); o.spd = B.spd * m; o.walk = B.walk * m; o.__m = m; this.H = o; } } catch (e) {} }; }

/* ---------- in the fight: berserk, timed arts, dodge recovery, regeneration, undying ---------- */
const isMe = p => { try { return p === X.me(); } catch (e) { return false; } };
{ const dh0 = Player.prototype.dealHit; Player.prototype.dealHit = function (e, a) { const s = this.s, m = s && s.m7, B = this.m7b;
    if (!s || inPvp() || (!m && !B)) return dh0.apply(this, arguments);
    const d0 = s.dmgMul, c0 = s.crit; let mul = 1;
    if (m && m.berserk && this.hp < s.maxHp * .5) mul *= 1 + m.berserk;
    if (B) { if (B.rage > G.time) mul *= 1.3; if (B.awk > G.time) mul *= 1.25; if (B.dead > G.time && B.deadN > 0) { s.crit = 1; B.deadN--; } }
    s.dmgMul = (d0 || 1) * mul; try { return dh0.apply(this, arguments); } finally { s.dmgMul = d0; s.crit = c0; } }; }
{ const hu0 = Player.prototype.hurt; Player.prototype.hurt = function (dmg) { const B = this.m7b; if (B && !inPvp()) { let k = 1; if (B.aegis > G.time) k *= .3; if (B.awk > G.time) k *= .8; if (k < 1) { const a = Array.prototype.slice.call(arguments); a[0] = Math.max(1, Math.round(dmg * k)); return hu0.apply(this, a); } } return hu0.apply(this, arguments); }; }
{ const die0 = Player.prototype.die; Player.prototype.die = function (kx) { const m = this.s && this.s.m7;
    if (m && m.undying && !inPvp() && G.lvl && this._m7und !== G.lvl && !(NET.on && NET.role === 'guest')) { this._m7und = G.lvl; this.hp = Math.max(1, Math.round(this.s.maxHp * .2)); this.st = 'free'; this.inv = 150; this.t = 0;
      try { label(TR('UNDYING!', 'ABADI!'), this.x, this.y - 34, '#ff4f4f'); ring(this.x, this.y - 12, 'fire'); sparks(this.x, this.y - 12, 14, 'red', 2.4); sfx('roar'); } catch (e) {} return; }
    return die0.apply(this, arguments); }; }
{ const up0 = Player.prototype.update; Player.prototype.update = function () { up0.apply(this, arguments);
    try { if (!this.alive || inPvp()) return; const m = this.s && this.s.m7;
      if (m) { if (m.qd && this.cool && this.cool.dodge > 0) this.cool.dodge = Math.max(0, this.cool.dodge - m.qd); if (m.regen && G.time % 60 === 0 && this.hp < this.s.maxHp && this.st !== 'dead') this.hp = Math.min(this.s.maxHp, this.hp + Math.max(1, Math.round(this.s.maxHp * m.regen))); }
      const B = this.m7b; if (B && B.wind > G.time && this.cool) this.cool.dodge = 0;
      if (isMe(this)) artTick(this); } catch (e) { if (!M7.uerr) { M7.uerr = 1; console.error('[M7] update', e); } } }; }

/* ---------- active arts ---------- */
M7.artOn = () => { const id = S().art; return !!(id && NODES[id] && rk(id) > 0 && !inPvp() && !(NET.on && NET.role === 'guest')); };
M7.artCd = 0; M7.artMax = 1;
function foes(p, rad, fwd) { const out = []; for (const e of G.enemies) { if (!e || e.st === 'dead' || e.gone) continue; const dx = e.x - p.x, dy = (e.y - e.h / 2) - (p.y - 12); if (fwd && dx * p.face < -6) continue; if (Math.hypot(dx, dy * 1.3) <= rad) out.push(e); } return out; }
function strike(p, e, mul, o) { o = o || {}; const s = p.s; let crit = o.crit || chance(Math.min(.95, s.crit || 0)); let d = s.atk * mul * (s.dmgMul || 1) * rnd(.92, 1.08) * (crit ? (s.cdm || 1.8) : 1);
  if ((e.c && (e.c.boss || e.c.mini)) && s.wx && s.wx.boss) d *= 1 + s.wx.boss; if (o.boss && e.c && e.c.boss) d *= o.boss; d = Math.max(1, Math.round(d));
  let r = 0; try { r = e.hit({ dmg: d, kx: p.face * (o.kb || 2), ky: o.ky || -1.5, crit, src: p, heavy: 1, knock: o.knock ? 1 : 0 }); } catch (er) {}
  if (r && r !== -1) { try { sparks(e.x, e.y - e.h / 2, crit ? 10 : 6, o.pal || 'gold', 2.2); if (window.MWU) MWU.onHit(p, e, d, crit, { m7: 1, chain: 1 }); } catch (er) {} if (o.burn) e.burn = Math.max(e.burn | 0, 150); if (o.slow) e.slow = Math.max(e.slow | 0, 140); }
  return r && r !== -1 ? d : 0; }
const ARTF = {
  tempest(p, k) { for (const e of foes(p, 54)) strike(p, e, 2.2 * k, { kb: 3 }); ring(p.x, p.y - 12, 'white'); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; pt(p.x + Math.cos(a) * 20, p.y - 12 + Math.sin(a) * 12, Math.cos(a) * 2.2, Math.sin(a) * 1.4, 18, PC.spark, 2, 0, 1); } sfx('sw_heavy'); G.shake = Math.max(G.shake, 3); },
  breath(p, k) { for (const e of foes(p, 118, 1)) if (Math.abs((e.y - e.h / 2) - (p.y - 12)) < 46) strike(p, e, 1.9 * k, { burn: 1, pal: 'fire', kb: 2.5 }); for (let i = 0; i < 26; i++) fireP(p.x + p.face * rnd(10, 110), p.y - rnd(6, 26), 1, 'fire', 1.6); sfx('breath'); },
  rage(p, k) { p.hp = Math.max(1, p.hp - Math.round(p.s.maxHp * .1)); (p.m7b = p.m7b || {}).rage = G.time + 480 + k * 60; ring(p.x, p.y - 12, 'fire'); sparks(p.x, p.y - 14, 16, 'red', 2.6); sfx('roar'); },
  shadow(p, k) { const x0 = p.x, dist = 84; let x = p.x; for (let i = 0; i < dist; i += 4) { const nx = x + p.face * 4, tx = Math.floor((nx + p.face * p.w / 2) / 16), t1 = tileAt(tx, Math.floor((p.y - 2) / 16)), t2 = tileAt(tx, Math.floor((p.y - p.h + 2) / 16)); if (SOLID(t1) || SOLID(t2)) break; x = nx; }
    for (const e of G.enemies) { if (!e || e.st === 'dead' || e.gone) continue; if ((e.x - Math.min(x0, x)) >= -8 && (e.x - Math.max(x0, x)) <= 8 && Math.abs((e.y - e.h / 2) - (p.y - 12)) < 30) strike(p, e, 1.8 * k, { crit: 1, pal: 'dark' }); }
    for (let i = 0; i < 6; i++) fxAdd({ k: 'ghost', S: p.S, an: p.an, at: p.at, x: x0 + (x - x0) * i / 6, y: p.y, face: p.face, col: '#c58cff' }); p.x = x; p.inv = Math.max(p.inv, 20); sfx('vanish'); },
  aegis(p, k) { (p.m7b = p.m7b || {}).aegis = G.time + 300 + k * 30; ring(p.x, p.y - 14, 'white'); sparks(p.x, p.y - 14, 12, 'blue', 2); sfx('clang'); },
  nova(p, k) { for (const e of foes(p, 74)) strike(p, e, 1.7 * k, { burn: 1, slow: 1, pal: 'ice' }); ring(p.x, p.y - 12, 'ice'); ring(p.x, p.y - 12, 'fire'); sparks(p.x, p.y - 12, 20, 'blue', 3); sfx('bolt'); },
  deadeye(p, k) { const B = p.m7b = p.m7b || {}; B.dead = G.time + 480; B.deadN = 4 + k; label(TR('DEADEYE', 'MATA MAUT'), p.x, p.y - 34, '#ffe04a'); sfx('chime'); },
  wind(p, k) { const B = p.m7b = p.m7b || {}; B.wind = G.time + 360; B.windS = p.H; try { const o = Object.create(HERO[p.ch]); o.spd = (p.H.spd) * 1.4; o.walk = p.H.walk * 1.4; o.__m = -1; p.H = o; setTimeout(() => { try { p.refresh(); } catch (e) {} }, 6000); } catch (e) {} for (let i = 0; i < 12; i++) pt(p.x + rnd(-8, 8), p.y - rnd(0, 24), -p.face * rnd(.5, 2), 0, 16, PC.green, 1, 0, 1); sfx('dodge'); },
  harvest(p, k) { let got = 0; for (const e of foes(p, 64)) got += strike(p, e, 1.5 * k, { pal: 'red' }); if (got) { const h = Math.round(got * .3); p.hp = Math.min(p.s.maxHp, p.hp + h); num(p.x, p.y - p.h - 4, '+' + h, '#7aff9a'); } ring(p.x, p.y - 12, 'fire'); sparks(p.x, p.y - 12, 14, 'red', 2.2); sfx('rb_heart'); },
  overdrive(p, k) { p.ult = Math.min(100, (p.ult || 0) + 40 + k * 5); ring(p.x, p.y - 14, 'white'); sfx('ultcharge'); },
  judgment(p, k) { let best = null, bd = 170; for (const e of G.enemies) { if (!e || e.st === 'dead' || e.gone) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    if (best) { strike(p, best, 4 * k, { boss: 1.5, kb: 4, pal: 'gold', knock: 1 }); fxAdd({ k: 'bolt', x0: best.x, y0: best.y - 140, x1: best.x, y1: best.y - best.h / 2 }); G.shake = Math.max(G.shake, 5); sfx('thunder'); } else sfx('err'); },
  awaken(p, k) { (p.m7b = p.m7b || {}).awk = G.time + 600 + k * 60; ring(p.x, p.y - 14, 'white'); ring(p.x, p.y - 14, 'fire'); sparks(p.x, p.y - 14, 22, 'gold', 3); sfx('ult'); G.flash = Math.max(G.flash || 0, 4); }
};
function artTick(p) { if (M7.artCd > 0) M7.artCd--; const want = M7.artReq; M7.artReq = 0; if (!want || G.state !== 'play') return;
  const id = S().art, n = NODES[id]; if (!M7.artOn() || !n) { if (want) UI.toast('ART', TR('Equip an active art in the Skill Tree first.', 'Pasang art aktif di Skill Tree dulu.')); return; }
  if (M7.artCd > 0 || !p.alive || p.st === 'dead') { sfx('err'); return; }
  const A = ARTS[n.art]; if ((p.mp | 0) < A.mp) { sfx('err'); label(TR('NO MANA', 'MANA KURANG'), p.x, p.y - 34, '#8ad4ff'); return; }
  p.mp -= A.mp; const r = rk(id), k = 1 + .25 * (r - 1); try { ARTF[n.art](p, k); } catch (e) { console.error('[M7] art', e); }
  M7.artMax = Math.round(A.cd * 60 * (1 - .1 * (r - 1))); M7.artCd = M7.artMax; try { label(T2(A.n).toUpperCase(), p.x, p.y - 40, SKB[n.b].col); } catch (e) {} }
/* cooldown sweep on the touch button, written only when it changes */
{ let last = -1; const tick = () => { const el = TCH.querySelector('[data-k="art"]'); if (!el) return; const v = M7.artCd > 0 ? Math.round(M7.artCd / M7.artMax * 20) / 20 : 0; if (v === last) return; last = v; el.classList.toggle('ds4cd', v > 0); el.style.setProperty('--cd', v); };
  const st0 = window.step; window.step = function () { st0.apply(this, arguments); if ((G.time & 7) === 0) try { tick(); } catch (e) {} }; }

/* =====================================================================
   MEGA7: SKILL TREE SCREEN
   One canvas, drawn only when something changes (pan, zoom, a new rank,
   the short unlock animation). Nothing runs while the screen is closed.
   Touch: drag to move, pinch to zoom, tap a node. Mouse: drag, wheel.
   ===================================================================== */
const SKU = M7.ui.sk = M7.ui.sk || { z: .62, x: 0, y: 0, sel: 'core', classic: false };
const ICIMG = {};
function icImg(k) { if (ICIMG[k]) return ICIMG[k]; const im = new Image(); try { im.src = IC(k); } catch (e) {} im.onload = () => skDraw(); return ICIMG[k] = im; }
let CV = null, CTX = null, VW = 0, VH = 0, DPR = 1, raf = 0, fx = [], fxT = 0;
const PT = new Map();
function w2s(x, y) { return [(x - SKU.x) * SKU.z + VW / 2, (y - SKU.y) * SKU.z + VH / 2]; }
function s2w(x, y) { return [(x - VW / 2) / SKU.z + SKU.x, (y - VH / 2) / SKU.z + SKU.y]; }
const NR = { core: 34, minor: 10, major: 15, active: 16, mythic: 22 };
function state(n) { const r = rk(n.id); if (n.k === 'core') return 'got'; if (r > 0) return r >= n.max ? 'max' : 'got'; const w = M7.why(n.id); return w === '' ? 'can' : w === 'path' ? 'far' : 'lock'; }
function bcol(n) { return n.b >= 0 ? SKB[n.b].col : '#ffd07a'; }

function skDraw() { if (!CTX || raf) return; raf = requestAnimationFrame(paint); }
function paint() { raf = 0; if (!CTX || !CV.isConnected) { CTX = null; return; } const c = CTX, z = SKU.z; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  /* backdrop: warm dark centre, black rim */
  const ctr = w2s(0, 0), g = c.createRadialGradient(ctr[0], ctr[1], 10, ctr[0], ctr[1], Math.max(VW, VH) * 1.1); g.addColorStop(0, '#2a1710'); g.addColorStop(.45, '#140b09'); g.addColorStop(1, '#060304'); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  c.lineCap = 'round';
  /* faint guide rings and compass spokes around the heart */
  c.strokeStyle = 'rgba(160,120,80,.10)'; c.lineWidth = 1; for (const R of [SP[0], SP[6], SP[11] + 40]) { c.beginPath(); c.arc(ctr[0], ctr[1], R * z, 0, TAU); c.stroke(); }
  c.strokeStyle = 'rgba(200,150,90,.16)'; for (const R of [44, 62, 86]) { c.beginPath(); c.arc(ctr[0], ctr[1], R * z, 0, TAU); c.stroke(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + Math.PI / 24, r0 = (i % 2 ? 62 : 46) * z, r1 = (i % 2 ? 80 : 92) * z; c.beginPath(); c.moveTo(ctr[0] + Math.cos(a) * r0, ctr[1] + Math.sin(a) * r0); c.lineTo(ctr[0] + Math.cos(a) * r1, ctr[1] + Math.sin(a) * r1); c.stroke(); }
  const vis = (x, y, m) => x > -m && x < VW + m && y > -m && y < VH + m;
  /* links: arcs on the rings, straight lines elsewhere; lit when both ends are learned */
  const lit = [], path = [], dim = [];
  for (const n of NL) for (const l of n.links) { if (l < n.id) continue; const o = NODES[l], a = rk(n.id) > 0, b = rk(o.id) > 0; (a && b ? lit : a || b ? path : dim).push([n, o]); }
  const seg = (n, o) => { if (n.r && Math.abs(n.r - o.r) < 1 && n.b !== o.b) { let a0 = n.a, a1 = o.a; if (a1 - a0 > Math.PI) a0 += TAU; if (a0 - a1 > Math.PI) a1 += TAU; c.arc(ctr[0], ctr[1], n.r * z, Math.min(a0, a1), Math.max(a0, a1)); } else { const p = w2s(n.x, n.y), q = w2s(o.x, o.y); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } };
  c.strokeStyle = '#3b2a20'; c.lineWidth = Math.max(1, 1.6 * z); c.beginPath(); for (const [n, o] of dim) seg(n, o); c.stroke();
  c.strokeStyle = '#7a5434'; c.lineWidth = Math.max(1.2, 2 * z); c.beginPath(); for (const [n, o] of path) seg(n, o); c.stroke();
  const low = lowGfx();
  for (const [n, o] of lit) { const col = n.b >= 0 ? bcol(n) : bcol(o); if (!low) { c.globalAlpha = .28; c.strokeStyle = col; c.lineWidth = Math.max(4, 9 * z); c.beginPath(); seg(n, o); c.stroke(); c.globalAlpha = 1; } c.strokeStyle = col; c.lineWidth = Math.max(1.6, 3 * z); c.beginPath(); seg(n, o); c.stroke(); }
  /* nodes */
  for (const n of NL) { const p = w2s(n.x, n.y), R = NR[n.k] * z, st = state(n); if (!vis(p[0], p[1], R + 30)) continue; const col = bcol(n);
    const shape = () => { c.beginPath(); if (n.k === 'major' || n.k === 'mythic') { const r = R * 1.25; c.moveTo(p[0], p[1] - r); c.lineTo(p[0] + r, p[1]); c.lineTo(p[0], p[1] + r); c.lineTo(p[0] - r, p[1]); c.closePath(); } else if (n.k === 'active') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; c.lineTo(p[0] + Math.cos(a) * R * 1.1, p[1] + Math.sin(a) * R * 1.1); } c.closePath(); } else c.arc(p[0], p[1], R, 0, TAU); };
    if ((st === 'got' || st === 'max') && !low) { c.globalAlpha = .35; c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], R * 1.9, 0, TAU); c.fill(); c.globalAlpha = 1; }
    shape(); const gg = c.createRadialGradient(p[0] - R * .3, p[1] - R * .3, 1, p[0], p[1], R * 1.3);
    if (st === 'got' || st === 'max') { gg.addColorStop(0, '#fff6dc'); gg.addColorStop(.35, col); gg.addColorStop(1, '#2a1208'); } else if (st === 'can') { gg.addColorStop(0, '#3a2618'); gg.addColorStop(1, '#150c08'); } else { gg.addColorStop(0, '#221812'); gg.addColorStop(1, '#0c0807'); }
    c.fillStyle = gg; c.fill(); c.lineWidth = Math.max(1, (n.k === 'mythic' ? 2.6 : 1.6) * z); c.strokeStyle = st === 'got' || st === 'max' ? '#ffe9b0' : st === 'can' ? col : st === 'far' ? '#4a3626' : '#5a4434'; c.stroke();
    if (n.k === 'mythic') { c.save(); c.globalAlpha = st === 'got' ? 1 : .6; c.strokeStyle = col; c.lineWidth = Math.max(1, 1.2 * z); c.beginPath(); c.arc(p[0], p[1], R * 1.75, 0, TAU); c.stroke(); c.restore(); }
    if (n.k === 'core') { c.font = `800 ${Math.max(11, 20 * z)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = '#3a1a08'; c.strokeText(String(M7.spFree()), p[0], p[1] + 1); c.fillStyle = '#fffbe8'; c.fillText(String(M7.spFree()), p[0], p[1] + 1); }
    else if (R > 7 && n.k !== 'minor') { const im = icImg(n.k === 'mythic' ? 'crown' : n.k === 'active' ? (ARTS[n.art] && ARTS[n.art].ic) || 'bolt' : SKB[n.b].ic); if (im.complete && im.naturalWidth) { c.imageSmoothingEnabled = false; c.globalAlpha = st === 'lock' || st === 'far' ? .45 : 1; const s = R * 1.15; c.drawImage(im, p[0] - s / 2, p[1] - s / 2, s, s); c.globalAlpha = 1; } }
    if (st === 'lock' && R > 6 && n.k !== 'core') { c.fillStyle = 'rgba(0,0,0,.45)'; shape(); c.fill(); }
    const r = rk(n.id); if (r > 0 && n.max > 1 && z > .45) { c.fillStyle = '#1a0c08'; c.font = `700 ${Math.max(7, 9 * z)}px var(--f-sans,sans-serif)`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r + '/' + n.max, p[0], p[1] + R + 7 * z + 2); c.fillStyle = '#ffe9b0'; c.fillText(r + '/' + n.max, p[0], p[1] + R + 7 * z + 1); }
    if (n.id === SKU.sel) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], R * 1.6 + 3, 0, TAU); c.stroke(); } }
  /* branch names when zoomed out */
  if (z < .75) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.max(9, 12 * Math.min(1, z * 1.6))}px var(--f-display,serif)`;
    SKB.forEach((B, i) => { const p = w2s(Math.cos(B.ang) * (SP[11] + 70), Math.sin(B.ang) * (SP[11] + 70)); if (!vis(p[0], p[1], 80)) return; c.fillStyle = '#000'; c.fillText(T2(B.n), p[0] + 1, p[1] + 1); c.fillStyle = B.col; c.fillText(T2(B.n), p[0], p[1]); }); }
  /* unlock particles */
  if (fx.length) { const t = performance.now(); c.globalCompositeOperation = 'lighter';
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], u = (t - f.t0) / f.d; if (u >= 1) { fx.splice(i, 1); continue; } const p = w2s(f.x, f.y);
      if (f.ring) { c.strokeStyle = f.col; c.globalAlpha = 1 - u; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], (f.r0 + u * 60) * z, 0, TAU); c.stroke(); }
      else { c.fillStyle = f.col; c.globalAlpha = 1 - u; const d = u * f.v * z; c.beginPath(); c.arc(p[0] + Math.cos(f.a) * d, p[1] + Math.sin(f.a) * d, Math.max(1, 2.4 * z), 0, TAU); c.fill(); } }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (fx.length) skDraw(); } }

function burst(n) { const t0 = performance.now(), col = bcol(n); fx.push({ ring: 1, x: n.x, y: n.y, r0: NR[n.k], col: '#fff3c8', t0, d: 650 }, { ring: 1, x: n.x, y: n.y, r0: NR[n.k] + 6, col, t0, d: 900 });
  const k = lowGfx() ? 8 : 22; for (let i = 0; i < k; i++) fx.push({ x: n.x, y: n.y, a: Math.random() * TAU, v: 30 + Math.random() * 60, col: i % 3 ? col : '#fff6dc', t0, d: 500 + Math.random() * 500 }); skDraw(); }

function fit() { if (!CV) return; const r = CV.getBoundingClientRect(); DPR = Math.min(lowGfx() ? 1 : 2, devicePixelRatio || 1); VW = Math.max(1, r.width); VH = Math.max(1, r.height); CV.width = Math.round(VW * DPR); CV.height = Math.round(VH * DPR); skDraw(); }
function pick(sx, sy) { let best = null, bd = 1e9; for (const n of NL) { const p = w2s(n.x, n.y), d = Math.hypot(p[0] - sx, p[1] - sy), R = Math.max(18, NR[n.k] * SKU.z * 1.4); if (d < R && d < bd) { bd = d; best = n; } } return best; }
function zoomAt(f, sx, sy) { const a = s2w(sx, sy); SKU.z = clampN(SKU.z * f, .22, 2.4); const b = s2w(sx, sy); SKU.x += a[0] - b[0]; SKU.y += a[1] - b[1]; skDraw(); }
function bind() { CV = document.getElementById('m7skc'); if (!CV) { CTX = null; return; } CTX = CV.getContext('2d'); fit();
  let pan = null, pinch = null, moved = 0, lastTap = 0;
  CV.addEventListener('pointerdown', e => { CV.setPointerCapture(e.pointerId); PT.set(e.pointerId, [e.offsetX, e.offsetY]); moved = 0;
    if (PT.size === 1) pan = { x: e.offsetX, y: e.offsetY, cx: SKU.x, cy: SKU.y };
    else if (PT.size === 2) { const [a, b] = [...PT.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: SKU.z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; pan = null; } });
  CV.addEventListener('pointermove', e => { if (!PT.has(e.pointerId)) return; PT.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pinch && PT.size >= 2) { const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch.d > 10) { const f = (pinch.z * d / pinch.d) / SKU.z; zoomAt(f, pinch.m[0], pinch.m[1]); } moved = 99; return; }
    if (pan) { const dx = e.offsetX - pan.x, dy = e.offsetY - pan.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = 1; if (moved) { SKU.x = pan.cx - dx / SKU.z; SKU.y = pan.cy - dy / SKU.z; skDraw(); } } });
  const end = e => { if (!PT.has(e.pointerId)) return; PT.delete(e.pointerId); if (PT.size < 2) pinch = null;
    if (PT.size === 0) { if (!moved && pan) { const n = pick(e.offsetX, e.offsetY), t = performance.now(); if (n) { SKU.sel = n.id; info(); sfx('ui'); skDraw(); } if (t - lastTap < 300 && !n) zoomAt(1.5, e.offsetX, e.offsetY); lastTap = t; } pan = null; }
    else { const [a] = [...PT.values()]; pan = { x: a[0], y: a[1], cx: SKU.x, cy: SKU.y }; } };
  CV.addEventListener('pointerup', end); CV.addEventListener('pointercancel', end);
  CV.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, { passive: false });
  info(); }
addEventListener('resize', () => setTimeout(() => { if (CV && CV.isConnected) fit(); }, 80));

/* ---------- the panel beside the tree ---------- */
const WHY = { max: ['Fully learned.', 'Sudah maksimal.'], path: ['Learn a connected node first.', 'Pelajari node yang tersambung dulu.'], level: ['Requires level ', 'Butuh level '], branch: ['Needs 20 points in this branch.', 'Butuh 20 poin di cabang ini.'], points: ['Not enough skill points.', 'Skill point tidak cukup.'] };
const KIND = { minor: ['Passive', 'Pasif'], major: ['Notable passive', 'Pasif utama'], active: ['Active art', 'Art aktif'], mythic: ['Mythic', 'Mitis'], core: ['Core', 'Inti'] };
function effText(eff, mul) { const out = []; for (const k in eff) { if (k === 'undying') { out.push(TR('Once per stage: survive a deadly hit with 20% HP', 'Sekali per stage: bertahan dari serangan mematikan dengan 20% HP')); continue; } if (k === 'allP') { out.push(TR('Attack, health, defense', 'Serangan, darah, pertahanan') + ' +' + (Math.round(eff[k] * mul * 1000) / 10) + '%'); continue; } out.push(M7.stLine(k, eff[k] * mul)); } return out.join(' · '); }
function info() { const el = document.getElementById('m7ski'); if (!el) return; const n = NODES[SKU.sel] || NODES.core, r = rk(n.id);
  const sp = document.querySelector('[data-m7sp]'); if (sp) sp.textContent = M7.spFree();
  if (n.k === 'core') { const rows = SKB.map((B, i) => `<li style="--c:${B.col}"><i></i><span>${E(T2(B.n))}</span><b>${M7.branchPts(i)}</b></li>`).join('');
    el.innerHTML = `<h3>${E(T2(n.n))}</h3><p class="m7k">${E(TR('Skill points', 'Skill point'))}: <b>${M7.spFree()}</b> / ${M7.spTotal()}</p><p class="hint">${E(TR('3 at level 1, +2 every level, +1 per Skill Book. Start from the heart and follow the lines.', '3 di level 1, +2 tiap level, +1 per Buku Skill. Mulai dari jantung lalu ikuti garisnya.'))}</p><ul class="m7br">${rows}</ul>
      <div class="row"><button data-m7a="reset" ${M7.spUsed() ? '' : 'disabled'}>${E(TR('Reset skills', 'Reset skill'))}</button><button data-m7a="classic">${E(TR('Classic tree', 'Pohon klasik'))}</button></div>`; return; }
  const w = M7.why(n.id), B = SKB[n.b], A = n.art && ARTS[n.art];
  const eff = n.k === 'active' ? `${E(T2(A.d))}<br><small>${E(TR('Cooldown ', 'Jeda '))}${A.cd}s · ${A.mp} MP · ${E(TR('+25% power per rank', '+25% kekuatan per rank'))}</small>` : E(effText(n.eff, n.k === 'mythic' ? 1 : 1)) + (n.max > 1 ? ` <small>${E(TR('per rank', 'per rank'))}</small>` : '');
  const tot = r > 0 && n.k !== 'active' && n.max > 1 ? `<p class="m7k">${E(TR('Now', 'Sekarang'))}: ${E(effText(n.eff, r))}</p>` : '';
  const req = `<p class="m7req ${lvl() < n.req ? 'bad' : ''}">${E(TR('Level ', 'Level '))}${n.req}${n.need ? ` · ${E(TR('20 points in ', '20 poin di '))}${E(T2(B.n))} (${M7.branchPts(n.b)})` : ''} · ${E(TR('Cost ', 'Biaya '))}${n.cost || 1} SP</p>`;
  const eq = n.k === 'active' && r > 0 ? (S().art === n.id ? `<button class="seg on" disabled>${E(TR('Equipped on ART', 'Terpasang di ART'))}</button>` : `<button data-m7a="art">${E(TR('Equip on ART button', 'Pasang di tombol ART'))}</button>`) : '';
  el.innerHTML = `<h3 style="color:${B.col}">${E(T2(n.n))}</h3><p class="m7k"><span class="m7kind ${n.k}">${E(T2(KIND[n.k]))}</span> · ${E(T2(B.n))} · ${E(TR('Rank', 'Rank'))} <b>${r}/${n.max}</b></p><p class="m7eff">${eff}</p>${tot}${req}
    <div class="row">${w ? `<button disabled>${E(w === 'level' ? T2(WHY.level) + n.req : T2(WHY[w]))}</button>` : `<button class="pri" data-m7a="learn">${E(r ? TR('Rank up', 'Naikkan rank') : TR('Learn', 'Pelajari'))}</button>`}${eq}</div>`; }

/* ---------- actions (handled here, so the canvas and the view are kept) ---------- */
M7.ask = function (title, text, ok, fn, danger) { const u = document.getElementById('ui'); if (!u) return; let m = u.querySelector('.m7ask'); if (m) m.remove(); m = document.createElement('div'); m.className = 'm7ask'; m.setAttribute('role', 'dialog');
  m.innerHTML = `<div class="m7askb"><h3>${E(title)}</h3><p>${text}</p><div class="row end"><button data-m7q="no">${E(TR('Cancel', 'Batal'))}</button><button class="${danger ? 'danger' : 'pri'}" data-m7q="ok">${E(ok)}</button></div></div>`;
  m.addEventListener('click', e => { const b = e.target.closest('[data-m7q]'); if (!b && e.target !== m) return; e.stopPropagation();
    /* read the fields first: once the dialog is removed, getElementById can no longer find them */
    const vals = {}; for (const f of m.querySelectorAll('input,select,textarea')) if (f.id) vals[f.id] = f.value;
    m.remove(); if (b && b.dataset.m7q === 'ok') fn(vals); }); u.appendChild(m); };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-m7a]'); if (!b || b.disabled || !b.closest('#ui')) return; e.stopPropagation(); const a = b.dataset.m7a; try { AU.init(); } catch (er) {}
  if (a === 'learn') { const id = SKU.sel, w = M7.learn(id); if (w) { sfx('err'); return; } burst(NODES[id]); sfx(NODES[id].k === 'mythic' ? 'broar' : NODES[id].k === 'major' || NODES[id].k === 'active' ? 'levelup' : 'check'); if (NODES[id].k === 'active' && !S().art) { S().art = id; save(); try { UI.layoutTouch(); } catch (er) {} } info(); skDraw(); }
  else if (a === 'art') { S().art = SKU.sel; save(); try { UI.layoutTouch(); } catch (er) {} sfx('check'); info(); UI.toast('ART', T2(ARTS[NODES[SKU.sel].art].n)); }
  else if (a === 'reset') M7.ask(TR('Reset the skill tree?', 'Reset skill tree?'), E(TR('Every skill point comes back and can be spent again. Your progress, items and level stay.', 'Semua skill point kembali dan bisa dipakai lagi. Progres, item, dan level tetap.')), TR('Reset', 'Reset'), () => { M7.resetSk(); SKU.sel = 'core'; fx = []; info(); skDraw(); sfx('vanish'); }, 1);
  else if (a === 'classic') { SKU.classic = true; UI.show('skills'); }
  else if (a === 'zin') zoomAt(1.3, VW / 2, VH / 2); else if (a === 'zout') zoomAt(1 / 1.3, VW / 2, VH / 2);
  else if (a === 'home') { SKU.x = 0; SKU.y = 0; SKU.z = .62; skDraw(); }
  else if (a === 'sel') { const n = NODES[SKU.sel]; if (n) { SKU.x = n.x; SKU.y = n.y; SKU.z = Math.max(SKU.z, .9); skDraw(); } }
  else if (M7.act && M7.act[a]) M7.act[a](b); }, true);

const oldSkills = UI.S.skills;
UI.S.skills = function () { if (SKU.classic) { let h = oldSkills.apply(this, arguments); return h.replace(/<div class="row end">/, `<div class="row end"><button class="pri" data-a="m7newtree">${E(TR('Mega Skill Tree', 'Mega Skill Tree'))}</button>`); }
  const tabs = `<nav class="m7tabs"><button data-a="wopen:wbag">${E(TR('Inventory', 'Inventory'))}</button><button class="on">${E(TR('Skill Tree', 'Skill Tree'))}</button><button data-a="book">${E(TR('Journal', 'Jurnal'))}</button></nav>`;
  return `<div class="panel wide m7p m7skp"><div class="bar"><h2 class="h2i">${ico('rune', 'hi')}${E(TR('Skill Tree', 'Skill Tree'))}</h2>${tabs}<span class="m7chip sp"><b data-m7sp>${M7.spFree()}</b> SP</span></div>
  <div class="m7sk"><div class="m7skv"><canvas id="m7skc" aria-label="Skill tree"></canvas><div class="m7skt"><button data-m7a="zin" aria-label="Zoom in">+</button><button data-m7a="zout" aria-label="Zoom out">−</button><button data-m7a="home" aria-label="Center">◎</button><button data-m7a="sel" aria-label="Go to selected">⌖</button></div>
  <p class="m7skh">${E(TR('Drag to move · pinch or wheel to zoom · tap a node', 'Geser untuk pindah · cubit atau scroll untuk zoom · ketuk node'))}</p></div><aside class="m7ski" id="m7ski"></aside></div>
  <div class="row end"><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
UIX.m7newtree = function () { SKU.classic = false; this.show('skills'); };
{ const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments); try { if (n === 'skills' && !SKU.classic) requestAnimationFrame(bind); else { CTX = null; fx = []; } } catch (e) { console.warn('[M7] tree', e); } return r; }; }
M7.skRedraw = () => { info(); skDraw(); };

/* =====================================================================
   MEGA7: DRAGON STORE, GACHA, TOP UP, CLAIM BAY 7
   Every spend, pull and claim goes through M7.call (free mode: 85-free.js),
   which checks the wallet. This file only asks, shows and animates. A
   request id per action means a double tap, a slow network or a retry can
   never charge twice. Real-money purchases (diamond packs, bundles) are
   WhatsApp orders (88-wa.js): only an admin can mark one as paid.
   ===================================================================== */
const U = M7.ui.st = M7.ui.st || { cat: 'weapon', ban: 'std', sku: '', order: null, hist: null, tx: null, orders: null, msg: '', req: {}, admin: null };
const SCATS = [['weapon', 'Weapon', 'Senjata', 'sword'], ['armor', 'Armor', 'Zirah', 'armor'], ['helmet', 'Helmet', 'Helm', 'helm'], ['pet', 'Dragon Pet', 'Pet Naga', 'dragon'], ['costume', 'Costume', 'Kostum', 'wing'], ['accessory', 'Accessories', 'Aksesori', 'gem'], ['effects', 'Effects', 'Efek', 'flame'], ['bundle', 'Premium Bundle', 'Paket Premium', 'chest'], ['limited', 'Limited Edition', 'Edisi Terbatas', 'star'], ['mythic', 'Mythic Collection', 'Koleksi Mitis', 'crown'], ['shards', 'Shard Exchange', 'Tukar Shard', 'rune'], ['gold', 'Gold Shop', 'Toko Gold', 'coin']];
const online = () => !!(CLOUD.user && CLOUD.db);
const wlt = () => M7.wallet();
const left = until => { if (!until) return ''; const ms = Date.parse(until) - M7.now(); if (ms <= 0) return TR('ended', 'berakhir'); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d > 0 ? TR(d + 'd ' + h + 'h left', 'sisa ' + d + ' hr ' + h + ' j') : TR(h + 'h left', 'sisa ' + h + ' jam'); };
const head = (ic, title) => `<div class="bar"><h2 class="h2i">${ico(ic, 'hi')}${E(title)}</h2><span class="m7res"><button class="m7chip dia" data-a="m7topup" title="${E(TR('Top up', 'Top up'))}">${DIA}<b data-m7dia>${fmt(wlt().dia)}</b><i>+</i></button><span class="m7chip sh" title="${E(TR('Dragon Shards', 'Shard Naga'))}"><i class="m7shd"></i><b>${fmt(wlt().shards)}</b></span>${CLOUD.user ? '' : `<button class="m7chip in" data-a="acct">${E(TR('Sign in', 'Login'))}</button>`}</span></div>`;
const loginNote = () => !CLOUD.configured() ? `<p class="hint m7warn">${E(TR('Online features are not configured in this build.', 'Fitur online belum dikonfigurasi di build ini.'))}</p>` : !CLOUD.user ? `<p class="hint m7warn">${E(TR('Sign in with Google to use diamonds. Everything you get is tied to your account.', 'Login Google untuk memakai diamond. Semua yang kamu dapatkan terikat ke akunmu.'))}</p>` : M7.srvOk === false ? `<p class="hint m7warn">${E(TR('The game server is not active yet. Purchases, gacha and claims open once the owner deploys it.', 'Server game belum aktif. Pembelian, gacha, dan klaim terbuka setelah pemilik game men-deploy-nya.'))}</p>` : '';
const busyBtn = () => M7.busy ? 'disabled' : '';
async function run(name, data, okFn) { if (M7.busy) return null; M7.busy = 1; U.msg = ''; M7.refresh();
  try { const d = await M7.call(name, data); if (d && d.wallet && CLOUD.user) M7.setWallet(d.wallet, CLOUD.user.uid, name); if (okFn) okFn(d); return d; }
  catch (e) { console.warn('[M7]', name, e); U.msg = M7.errText(e); sfx('err'); UI.toast(TR('Store', 'Toko'), U.msg); return null; }
  finally { M7.busy = 0; M7.refresh(); } }

/* ---------- cards ---------- */
function card(id, price, act, extra) { const it = CAT.items[id]; if (!it) return ''; const own = it.cat !== 'item' && (M7.owned(id) || (MWU.X.GEAR[id] && id.indexOf('m7g_') === 0 && X.owned(id)));
  return `<button class="m7card r${it.r} ${own ? 'own' : ''}" data-a="${act || 'm7item:' + id}" style="--rc:${CAT.RCOL[it.r]}"><i class="m7rar">${E(M7.clsName(it))}</i>${M7.artHTML(id, 2)}<b>${E(T2(it.n))}</b><small>${own ? E(TR('OWNED', 'DIMILIKI')) : price}</small>${extra || ''}</button>`; }
const priceDia = n => `${DIA}${fmt(n)}`;
UI.S.m7shop = function () { const cat = U.cat; let body = '';
  if (cat === 'bundle') body = CAT.bundles.filter(b => !b.until || Date.parse(b.until) > M7.now()).map(bundleCard).join('');
  else if (cat === 'mythic') body = `<p class="hint">${E(TR('Mythic items are never sold. They come only from the Mythic Summon.', 'Item Mitis tidak pernah dijual. Hanya bisa didapat dari Gacha Mitis.'))} <button class="pri m7mini" data-a="m7gacha:myth">${E(TR('Open Mythic Summon', 'Buka Gacha Mitis'))}</button></p><div class="m7grid">${Object.keys(CAT.items).filter(id => CAT.items[id].r === 4).map(id => card(id, E(TR('Mythic Summon', 'Gacha Mitis')))).join('')}</div>`;
  else if (cat === 'shards') body = `<p class="hint">${E(TR('Duplicates from the gacha turn into Dragon Shards. Trade them here.', 'Duplikat dari gacha berubah jadi Shard Naga. Tukar di sini.'))}</p><div class="m7grid">${CAT.shards.map(s => card(s.id, `<i class="m7shd"></i>${fmt(s.shard)}`, 'm7item:' + s.id + ':shard')).join('')}</div>`;
  else if (cat === 'gold') body = `<p class="hint">${E(TR('Fixed-stat gear for gold. Each tier needs a level.', 'Perlengkapan statistik tetap untuk gold. Tiap tingkat butuh level.'))} ${ico('coin', 'm7i')} <b>${fmt(SAVE.gold)}</b></p><div class="m7grid">${M7.GOLD.map(goldCard).join('')}</div>`;
  else { const list = CAT.shop.filter(s => s.cat === cat && (!s.until || Date.parse(s.until) > M7.now())); body = `<div class="m7grid">${list.map(s => card(s.id, priceDia(s.dia), null, s.until ? `<em class="m7lim">${E(left(s.until))}</em>` : '')).join('') || `<p class="hint">${E(TR('Nothing here right now.', 'Belum ada.'))}</p>`}</div>`;
    if (cat === 'limited') body += `<h3>${E(TR('Limited bundles', 'Paket terbatas'))}</h3>` + CAT.bundles.filter(b => b.until && Date.parse(b.until) > M7.now()).map(bundleCard).join(''); }
  return `<div class="panel wide m7p m7shop">${head('chest', TR('Dragon Store', 'Toko Naga'))}<div class="m7tabs2">${SCATS.map(c => `<button class="seg ${cat === c[0] ? 'on' : ''}" data-a="m7cat:${c[0]}">${ico(c[3], 'm7ti')}${E(TR(c[1], c[2]))}</button>`).join('')}</div>${loginNote()}
  <div class="m7body">${body}</div><div class="row end"><button data-a="m7gacha:std">${E(TR('Gacha', 'Gacha'))}</button><button data-a="m7tx">${E(TR('My transactions', 'Riwayat transaksi'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
function goldCard(g) { const it = MWU.X.GEAR[g.id], own = X.owned(g.id), lock = lvl() < g.lv;
  return `<div class="m7card r${it.q} gold ${own ? 'own' : ''}"><i class="m7rar">Lv ${g.lv}+</i><span class="m7art r${it.q}">${ico(it.slot === 'sword' ? 'sword' : it.slot === 'armor' ? 'armor' : 'helm', 'm7gi')}</span><b>${E(ID() ? it.nid || it.n : it.n)}</b><small>${E(X.statText(it.st))}</small>${own ? `<small>${E(TR('OWNED', 'DIMILIKI'))}</small>` : `<button class="${lock ? '' : 'pri'} m7mini" data-a="m7gold:${g.id}" ${lock || SAVE.gold < g.gold ? 'disabled' : ''}>${ico('coin', 'm7i')}${fmt(g.gold)}</button>`}</div>`; }
function bundleCard(b) { const bought = !!(wlt().bought || {})[b.id];
  return `<div class="m7bundle ${b.tag || ''}"><div class="m7bh"><b>${E(T2(b.n))}</b>${b.tag ? `<i class="m7tag ${b.tag}">${E(b.tag === 'hot' ? TR('BEST VALUE', 'PALING UNTUNG') : b.tag === 'limited' ? TR('LIMITED', 'TERBATAS') : b.tag)}</i>` : ''}${b.until ? `<em class="m7lim">${E(left(b.until))}</em>` : ''}</div>
  <div class="m7bi">${b.items.map(id => `<span class="m7bx" title="${E(T2(CAT.items[id].n))}">${M7.artHTML(id, 2, 'sm')}<small>${E(T2(CAT.items[id].n))}</small></span>`).join('')}<span class="m7bx dia">${DIA}<b>+${fmt(b.dia)}</b><small>${E(TR('Diamonds', 'Diamond'))}</small></span></div>
  <div class="m7bf"><span class="m7price">${rp(b.rp)}</span><span class="hint">${E(TR('Once per account · pay via WhatsApp admin', 'Sekali per akun · bayar via WhatsApp admin'))}</span>${bought ? `<button disabled>${E(TR('Owned', 'Sudah dimiliki'))}</button>` : `<button class="pri" data-a="m7pay:bundle:${b.id}" ${busyBtn()}>${E(TR('Buy ', 'Beli '))}${rp(b.rp)}</button>`}</div></div>`; }
UIX.m7shop = function (c) { if (c) U.cat = c; this.go('m7shop'); };
UIX.m7cat = function (c) { U.cat = c; this.show('m7shop'); };
UIX.m7gold = function (id) { const g = M7.GOLD.find(x => x.id === id), it = MWU.X.GEAR[id]; if (!g) return; M7.ask(TR('Buy with gold?', 'Beli dengan gold?'), `${E(ID() ? it.nid || it.n : it.n)} · ${ico('coin', 'm7i')}<b>${fmt(g.gold)}</b>`, TR('Buy', 'Beli'), () => { M7.buyGold(id); M7.goldOwnedFix(); UI.show('m7shop'); }); };

/* ---------- item detail with a live preview on the hero ---------- */
UI.S.m7item = function () { const [id, cur] = String(U.sku).split('|'), it = CAT.items[id]; if (!it) return UI.S.m7shop.call(this);
  const sh = CAT.shop.find(s => s.id === id), shd = CAT.shards.find(s => s.id === id), own = it.cat !== 'item' && M7.owned(id), sl = M7.slotOf(it);
  const desc = it.d ? T2(it.d) : '', stats = M7.statText(id), prev = ['sword', 'armor', 'helm', 'costume'].indexOf(it.cat) >= 0;
  let buy = '';
  if (it.r === 4) buy = `<p class="hint">${E(TR('Only from the Mythic Summon.', 'Hanya dari Gacha Mitis.'))}</p><button class="pri" data-a="m7gacha:myth">${E(TR('Mythic Summon', 'Gacha Mitis'))}</button>`;
  else if (own) buy = `<button disabled>${E(TR('Owned', 'Dimiliki'))}</button>${sl ? `<button class="pri" data-a="m7style:${heroCh()}:${id}">${E(S().eq[heroCh()][sl] === id ? TR('Unequip', 'Lepas') : TR('Equip', 'Pakai'))}</button>` : `<button data-a="wopen:wbag">${E(TR('Open bag to equip', 'Buka tas untuk memakai'))}</button>`}`;
  else if (cur === 'shard' && shd) buy = `<button class="pri" data-a="m7buy:${id}:shard" ${busyBtn()}>${E(TR('Trade ', 'Tukar '))}<i class="m7shd"></i>${fmt(shd.shard)}</button>`;
  else if (sh) buy = (sh.until && Date.parse(sh.until) <= M7.now()) ? `<button disabled>${E(TR('Offer ended', 'Penawaran berakhir'))}</button>` : `<button class="pri" data-a="m7buy:${id}:dia" ${busyBtn()}>${E(TR('Buy ', 'Beli '))}${DIA}${fmt(sh.dia)}</button>${sh.until ? `<em class="m7lim">${E(left(sh.until))}</em>` : ''}`;
  else buy = `<p class="hint">${E(TR('From the Dragon Summon or bundles.', 'Dari Gacha Naga atau paket.'))}</p><button data-a="m7gacha:std">${E(TR('Dragon Summon', 'Gacha Naga'))}</button>`;
  return `<div class="panel wide m7p m7item">${head('gem', T2(it.n))}<div class="m7det"><div class="m7big r${it.r}" style="--rc:${CAT.RCOL[it.r]}">${M7.artHTML(id, 4, 'big')}</div>
  <div class="m7info"><p class="m7k"><i class="m7rar r${it.r}" style="--rc:${CAT.RCOL[it.r]}">${E(M7.clsName(it))}</i> ${E(M7.rarName(it.r))} · ${E(M7.catName(it.cat))}</p>
  ${stats ? `<p class="m7stats">${E(stats)}</p><p class="hint">${E(it.cat === 'item' ? '' : TR('At your level ', 'Di level kamu ') + lvl() + '. ' + (it.cat === 'costume' || it.cat === 'effect' ? TR('Bonus while worn.', 'Bonus selama dipakai.') : TR('Grows as you level up.', 'Tumbuh saat level naik.')))}</p>` : ''}
  ${it.cat === 'item' ? `<p class="m7stats">${E(itemUse(it))}</p>` : ''}${desc ? `<p>${E(desc)}</p>` : ''}${it.r >= 3 && it.cat !== 'item' ? `<p class="hint">${E(TR('Visual: glowing art, aura and particles on your hero.', 'Visual: art bercahaya, aura, dan partikel di karaktermu.'))}</p>` : ''}
  <div class="row">${buy}</div>${U.msg ? `<p class="hint m7warn">${E(U.msg)}</p>` : ''}</div>
  ${prev ? `<div class="m7pv"><canvas id="m7pvc" width="96" height="84" aria-label="preview"></canvas><small>${E(TR('Preview on ', 'Pratinjau di '))}${E(heroCh().toUpperCase())}</small></div>` : ''}</div>
  ${loginNote()}<div class="row end"><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
function itemUse(it) { const a = it.amt; return ({ gold: TR('+' + fmt(a) + ' gold', '+' + fmt(a) + ' gold'), potion: TR('+' + a + ' potions', '+' + a + ' ramuan'), mat: TR(a + ' upgrade materials of your region', a + ' bahan upgrade dari regionmu'), book: TR('+' + a + ' skill point' + (a > 1 ? 's' : '') + ', forever', '+' + a + ' skill point, permanen'), might: TR('Elixir of Might (+25% attack 10 min)', 'Eliksir Kekuatan (+25% serangan 10 mnt)'), hunt: TR("Hunter's Incense (+50% EXP 15 min)", 'Dupa Pemburu (+50% EXP 15 mnt)'), tix: TR('One Dragon Summon pull', 'Satu tarikan Gacha Naga'), mtix: TR('One Mythic Summon pull', 'Satu tarikan Gacha Mitis') })[it.kind] || ''; }
UIX.m7item = function (id, cur) { U.sku = id + '|' + (cur || ''); U.msg = ''; this.go('m7item'); };
UIX.m7buy = function (id, cur) { const it = CAT.items[id]; if (!it) return; if (!CLOUD.user) { UI.toast(TR('Store', 'Toko'), M7.errText({ code: 'login' })); return; }
  const sh = CAT.shop.find(s => s.id === id), shd = CAT.shards.find(s => s.id === id), cost = cur === 'shard' ? `<i class="m7shd"></i><b>${fmt(shd.shard)}</b> ${E(TR('shards', 'shard'))}` : `${DIA}<b>${fmt(sh.dia)}</b>`;
  const bal = cur === 'shard' ? fmt(wlt().shards) : fmt(wlt().dia), k = 'buy:' + id;
  M7.ask(TR('Confirm purchase', 'Konfirmasi pembelian'), `${E(T2(it.n))}<br>${E(TR('Price', 'Harga'))}: ${cost}<br><small>${E(TR('Your balance', 'Saldomu'))}: ${bal}. ${E(TR('No real money is charged here.', 'Tidak ada uang asli yang dipotong di sini.'))}</small>`, TR('Buy', 'Beli'), async () => {
    const req = U.req[k] || (U.req[k] = M7.reqId()); const d = await run('m7Buy', { sku: id, cur, req }, () => { delete U.req[k]; note('legend', TR('Purchase complete', 'Pembelian berhasil'), T2(it.n) + ' · ' + TR('added to your inventory', 'masuk ke inventory'), 'chest'); sfx('levelup'); }); if (d) UI.show('m7item'); }); };
/* preview: the hero baked with the item, only while this page is open */
let pvT = 0;
function preview() { cancelAnimationFrame(pvT); const cv = document.getElementById('m7pvc'); if (!cv) return; const id = String(U.sku).split('|')[0], it = CAT.items[id], ch = heroCh(); if (!it || !HERO[ch]) return;
  let sheet = null; const e0 = SAVE.eq[ch], w = X.WS(), e2 = w.eq[ch] || (w.eq[ch] = {}), h0 = e2.helm;
  try { const e = Object.assign({}, e0); if (it.cat === 'sword') e.sword = id; else if (it.cat === 'armor' || it.cat === 'costume') e.armor = id; else if (it.cat === 'helm') e2.helm = id;
    const H = HERO[ch], A = {}; for (const k of ['idle', 'atk1', 'atk2', 'run']) if (H.anims[k]) A[k] = H.anims[k];
    let R = H.rig(SWORDS[e.sword] || SWORDS.iron, ARMORS[e.armor] || ARMORS.cloth); if (MWU.dress) R = MWU.dress(ch, R, e); sheet = bakeAll(R, A, HFW, HFH, HOX, HOY); }
  catch (er) { console.warn('[M7] preview', er); } finally { if (it.cat === 'helm') { if (h0) e2.helm = h0; else delete e2.helm; } }
  if (!sheet) return; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; let f = 0; const seq = ['idle', 'atk1', 'atk2', 'run'];
  const loop = () => { if (!cv.isConnected) return; f++; x.clearRect(0, 0, cv.width, cv.height); const a = seq[Math.floor(f / 50) % seq.length], m = sheet.meta[a]; if (m) try { drawSprite(x, sheet, a, m.loop ? f * 2 : (f % 50) * 2, cv.width / 2 - 4, cv.height - 6, 1); } catch (er) {} pvT = requestAnimationFrame(loop); };
  setTimeout(() => { pvT = requestAnimationFrame(loop); }, 30); }

/* ---------- gacha ---------- */
UI.S.m7gacha = function () { const b = U.ban, B = CAT.banners[b], W = wlt(), tk = b === 'myth' ? 'myth' : 'std', tix = W.tix[tk] | 0, pity = W.pity[tk] | 0;
  const feat = b === 'myth' ? ['m7_my_eternal', 'm7_my_godslayer', 'm7_my_abyssal', 'm7_my_wings', 'm7_my_voidking'] : ['m7_sw_l1', 'm7_ar_l2', 'm7_hm_l1', 'm7_pt_l2', 'm7_ac_l2'];
  const hard = B.hardPity, top = b === 'myth' ? TR('Mythic', 'Mitis') : TR('Legendary', 'Legendaris');
  const btn = n => { const useT = tix >= n; return `<button class="pri m7pull ${n === 10 ? 'ten' : ''}" data-a="m7pull:${b}:${n}" ${busyBtn()}><b>${n === 10 ? '10×' : '1×'}</b><span>${useT ? `🎟 ${n} ${E(TR('ticket', 'tiket'))}` : `${DIA}${fmt(B.cost[n])}`}</span></button>`; };
  return `<div class="panel wide m7p m7gacha ${b}">${head('dragon', TR('Gacha', 'Gacha'))}<div class="m7tabs2"><button class="seg ${b === 'std' ? 'on' : ''}" data-a="m7gacha:std">${E(T2(CAT.banners.std.n))}</button><button class="seg myth ${b === 'myth' ? 'on' : ''}" data-a="m7gacha:myth">${E(T2(CAT.banners.myth.n))}</button></div>${loginNote()}
  <div class="m7ban"><div class="m7banart">${feat.map((id, i) => `<span class="f f${i}">${M7.artHTML(id, i === 2 ? 4 : 3, 'big')}</span>`).join('')}<i class="ray"></i></div>
  <div class="m7bant"><h3>${E(T2(B.n))}</h3><p>${E(b === 'myth' ? TR('The only place to get Mythic, Overpower, Ancient Dragon, God Slayer and Eternal Weapon items.', 'Satu-satunya tempat item Mitis, Overpower, Naga Purba, Pembantai Dewa, dan Senjata Abadi.') : TR('Weapons, armor, helmets, pets, costumes, effects and supplies. Common to Legendary.', 'Senjata, zirah, helm, pet, kostum, efek, dan perlengkapan. Biasa sampai Legendaris.'))}</p>
  <p class="m7pity">${E(top)} ${E(TR('guaranteed in', 'dijamin dalam'))} <b>${Math.max(1, hard - pity)}</b> ${E(TR('pulls', 'tarikan'))} <span class="m7bar"><i style="width:${Math.min(100, pity / hard * 100)}%"></i></span></p>
  <p class="hint">${E(b === 'myth' ? TR('Each 10× has at least one Legendary.', 'Setiap 10× berisi minimal satu Legendaris.') : TR('Each 10× has at least one Epic.', 'Setiap 10× berisi minimal satu Epik.'))} 🎟 ${tix}</p>
  <div class="row m7pulls">${btn(1)}${btn(10)}</div></div></div>
  <div class="row end"><button data-a="m7odds:${b}">${E(TR('Odds', 'Peluang'))}</button><button data-a="m7ghist">${E(TR('History', 'Riwayat'))}</button><button data-a="m7shop">${E(TR('Store', 'Toko'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
UIX.m7gacha = function (b) { if (b) U.ban = b === 'myth' ? 'myth' : 'std'; if (this.cur === 'm7gacha') this.show('m7gacha'); else this.go('m7gacha'); };
UIX.m7pull = function (b, n) { n = +n === 10 ? 10 : 1; if (!CLOUD.user) { UI.toast('Gacha', M7.errText({ code: 'login' })); return; } const B = CAT.banners[b], W = wlt(), tk = b === 'myth' ? 'myth' : 'std', useT = (W.tix[tk] | 0) >= n;
  if (!useT && W.dia < B.cost[n]) { M7.ask(TR('Not enough diamonds', 'Diamond tidak cukup'), E(TR('You need ', 'Kamu butuh ')) + DIA + '<b>' + fmt(B.cost[n]) + '</b>. ' + E(TR('Balance: ', 'Saldo: ')) + fmt(W.dia), TR('Top up', 'Top up'), () => UI.go('m7topup')); return; }
  const k = 'g:' + b + ':' + n; M7.ask(TR('Confirm summon', 'Konfirmasi gacha'), `${E(T2(B.n))} · <b>${n}×</b><br>${useT ? `🎟 ${n} ${E(TR('ticket(s)', 'tiket'))}` : `${DIA}<b>${fmt(B.cost[n])}</b> · ${E(TR('balance after', 'saldo setelahnya'))} ${fmt(W.dia - B.cost[n])}`}<br><small>${E(TR('Odds are listed under "Odds". Duplicates become Dragon Shards.', 'Peluang ada di menu "Peluang". Duplikat menjadi Shard Naga.'))}</small>`, TR('Summon', 'Tarik'), async () => {
    const req = U.req[k] || (U.req[k] = M7.reqId()); const d = await run('m7Gacha', { banner: b, n, req, tix: useT ? 1 : 0 }); if (d && d.results) { delete U.req[k]; M7.reveal(d.results, b); } }); };
/* the reveal: cards, light, sound; tap to skip */
M7.reveal = function (res, b) { const u = document.getElementById('ui'); if (!u) return; const old = u.querySelector('.m7open'); if (old) old.remove(); const top = Math.max.apply(null, res.map(r => r.r | 0)), myth = top >= 4;
  const o = document.createElement('div'); o.className = 'm7open t' + top + (lowGfx() ? ' low' : ''); o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="m7orb"><i></i><i></i><i></i></div>${myth ? `<div class="m7mflash"><b>${E(TR('MYTHIC!', 'MITIS!'))}</b></div>` : ''}<div class="m7cards n${res.length}">${res.map((r, i) => { const it = CAT.items[r.id] || { n: ['?', '?'], r: 0 }; return `<div class="m7c r${it.r}" style="--i:${i};--rc:${CAT.RCOL[it.r]}"><div class="in"><div class="bk"></div><div class="fr">${M7.artHTML(r.id, res.length > 1 ? 2 : 4)}<b>${E(T2(it.n))}</b><small>${E(M7.clsName(it))}</small>${r.dup ? `<em>+${r.sh} ${E(TR('shards', 'shard'))}</em>` : r.isNew ? `<em class="new">${E(TR('NEW', 'BARU'))}</em>` : r.stack ? `<em>×${r.stack}</em>` : ''}</div></div></div>`; }).join('')}</div>
  <div class="row end m7ob"><button class="m7skip">${E(TR('Skip', 'Lewati'))}</button><button class="pri m7done" hidden>${E(TR('OK', 'OK'))}</button></div>`;
  u.appendChild(o); const cards = [...o.querySelectorAll('.m7c')], done = o.querySelector('.m7done'), skip = o.querySelector('.m7skip'); let i = 0, tm = 0, fin = false;
  const flip = c => { if (c.classList.contains('on')) return; c.classList.add('on'); const r = +(/r(\d)/.exec(c.className) || [0, 0])[1]; sfx(r >= 4 ? 'bigboom' : r >= 3 ? 'ultcharge' : r >= 2 ? 'levelup' : 'chime'); };
  const end = () => { if (fin) return; fin = true; clearTimeout(tm); cards.forEach(flip); skip.hidden = true; done.hidden = false; o.classList.add('done'); };
  const step = () => { if (fin) return; if (i >= cards.length) { end(); return; } flip(cards[i++]); tm = setTimeout(step, res.length > 1 ? 260 : 500); };
  if (myth) sfx('broar'); tm = setTimeout(step, lowGfx() ? 150 : myth ? 1500 : 800);
  skip.addEventListener('click', e => { e.stopPropagation(); end(); }); done.addEventListener('click', e => { e.stopPropagation(); o.remove(); M7.refresh(); });
  o.addEventListener('click', e => { if (e.target.closest('button')) return; e.stopPropagation(); if (!fin) { if (i < cards.length) { clearTimeout(tm); flip(cards[i++]); tm = setTimeout(step, 200); } else end(); } }); };
UI.S.m7odds = function () { const b = U.oddsB || 'std', B = CAT.banners[b], P = CAT.poolOf(b);
  const rows = B.odds.map((p, r) => p > 0 ? `<tr><td><i class="m7rar r${r}" style="--rc:${CAT.RCOL[r]}">${E(M7.rarName(r))}</i></td><td>${(p * 100).toFixed(1)}%</td><td>${P[r].length}</td><td>${(p / P[r].length * 100).toFixed(3)}%</td></tr>` : '').join('');
  const list = [4, 3, 2, 1, 0].filter(r => B.odds[r] > 0).map(r => `<h3 style="color:${CAT.RCOL[r]}">${E(M7.rarName(r))} · ${(B.odds[r] * 100).toFixed(1)}%</h3><p class="m7olist">${P[r].map(id => `<span>${E(T2(CAT.items[id].n))} <i>${(B.odds[r] / P[r].length * 100).toFixed(3)}%</i></span>`).join('')}</p>`).join('');
  const rules = b === 'myth' ? TR(`Base Mythic chance 2%. From pull ${B.softPity} without a Mythic it rises by ${B.softStep * 100}% per pull, and pull ${B.hardPity} is always Mythic. Every 10× contains at least one Legendary. Long-run average with these rules: about 3.1% Mythic.`, `Peluang dasar Mitis 2%. Mulai tarikan ke-${B.softPity} tanpa Mitis, peluang naik ${B.softStep * 100}% per tarikan, dan tarikan ke-${B.hardPity} pasti Mitis. Setiap 10× berisi minimal satu Legendaris. Rata-rata jangka panjang dengan aturan ini: sekitar 3,1% Mitis.`)
    : TR(`Pull ${B.hardPity} without a Legendary is always Legendary. Every 10× contains at least one Epic. Long-run average with these rules: about 3.4% Legendary.`, `Tarikan ke-${B.hardPity} tanpa Legendaris pasti Legendaris. Setiap 10× berisi minimal satu Epik. Rata-rata jangka panjang dengan aturan ini: sekitar 3,4% Legendaris.`);
  return `<div class="panel wide m7p m7odds">${head('scroll', TR('Odds · ', 'Peluang · ') + T2(B.n))}<p>${E(rules)}</p><p class="hint">${E(TR('The server uses exactly these numbers (the same catalogue file). Pity counters are kept per account on the server and shown on the banner.', 'Server memakai angka yang sama persis (file katalog yang sama). Penghitung pity disimpan per akun di server dan ditampilkan di banner.'))}</p>
  <table class="m7tbl"><tr><th>${E(TR('Rarity', 'Rarity'))}</th><th>${E(TR('Chance', 'Peluang'))}</th><th>${E(TR('Items', 'Item'))}</th><th>${E(TR('Each item', 'Tiap item'))}</th></tr>${rows}</table>${list}
  <p class="hint">${E(TR('Duplicate gear becomes Dragon Shards: Common 2, Rare 5, Epic 15, Legendary 40, Mythic 120.', 'Gear duplikat menjadi Shard Naga: Biasa 2, Langka 5, Epik 15, Legendaris 40, Mitis 120.'))}</p><div class="row end"><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
UIX.m7odds = function (b) { U.oddsB = b; this.go('m7odds'); };
UI.S.m7ghist = function () { const L = U.hist; const rows = !CLOUD.user ? `<p class="hint">${E(M7.errText({ code: 'login' }))}</p>` : L == null ? `<p class="hint">${E(TR('Loading…', 'Memuat…'))}</p>` : !L.length ? `<p class="hint">${E(TR('No pulls yet.', 'Belum ada tarikan.'))}</p>`
    : `<ul class="m7hist">${L.map(g => `<li><span class="t">${E(when(g.at))} · ${E(T2((CAT.banners[g.banner] || {}).n))} ${g.n}×</span><span class="r">${(g.results || []).map(r => { const it = CAT.items[r.id]; return it ? `<i class="m7rar r${it.r}" style="--rc:${CAT.RCOL[it.r]}">${E(T2(it.n))}${r.dup ? ' ↺' : ''}</i>` : ''; }).join('')}</span><span class="c">${g.cost && g.cost.dia ? DIA + fmt(g.cost.dia) : g.cost && g.cost.tix ? '🎟' + g.cost.tix : ''}</span></li>`).join('')}</ul>`;
  return `<div class="panel wide m7p">${head('scroll', TR('Gacha history', 'Riwayat gacha'))}${rows}<div class="row end"><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
const when = v => { const t = typeof v === 'number' ? v : v && v._seconds ? v._seconds * 1000 : v && v.seconds ? v.seconds * 1000 : +new Date(v) || 0; if (!t) return '-'; try { return new Date(t).toLocaleString(ID() ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
M7.when = when;
UIX.m7ghist = async function () { U.hist = null; this.go('m7ghist'); if (!CLOUD.user) return; try { const d = await M7.call('m7Hist', { kind: 'gacha' }); U.hist = (d && d.list) || []; } catch (e) { U.hist = []; UI.toast('Gacha', M7.errText(e)); } UI.refreshIf('m7ghist'); };

/* ---------- top up ---------- */
UI.S.m7topup = function () { const packs = CAT.packs.map(p => `<button class="m7pack ${p.tag || ''}" data-a="m7pay:pack:${p.id}" ${busyBtn()}>${p.tag ? `<i class="m7tag hot">${E(TR('BEST', 'TERBAIK'))}</i>` : ''}<span class="m7gem">${DIA}</span><b>${fmt(p.dia)}${p.bonus ? `<small>+${fmt(p.bonus)} bonus</small>` : ''}</b><span class="m7price">${rp(p.rp)}</span></button>`).join('');
  return `<div class="panel wide m7p m7top">${head('gem', TR('Top Up Diamonds', 'Top Up Diamond'))}${loginNote()}<p class="hint">${E(TR('Pay by hand through WhatsApp with admin ' + (M7.wa ? M7.wa.cfg.admin : 'SAM') + '. Diamonds arrive after the admin confirms your payment. The price you see is the full price.', 'Bayar manual lewat WhatsApp dengan admin ' + (M7.wa ? M7.wa.cfg.admin : 'SAM') + '. Diamond masuk setelah admin mengonfirmasi pembayaranmu. Harga yang tampil adalah harga penuh.'))}</p>
  <div class="m7packs">${packs}</div><h3>${E(TR('Premium bundles', 'Paket premium'))}</h3>${CAT.bundles.filter(b => !b.until || Date.parse(b.until) > M7.now()).map(bundleCard).join('')}
  <div class="row end">${SH.admin ? `<button data-a="waadmin">${E(TR('Admin panel', 'Panel admin'))}</button>` : ''}<button data-a="m7tx">${E(TR('My transactions', 'Riwayat transaksi'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
UIX.m7topup = function () { if (this.cur === 'm7topup') return; this.go('m7topup'); };
/* buying with real money: a WhatsApp order (88-wa.js), never a payment here */
UIX.m7pay = function (kind, sku) { if (M7.wa) M7.wa.buy(kind === 'bundle' ? 'bundle' : 'pack', sku); };

/* ---------- transactions: see 88-wa.js (watx) ---------- */

/* ---------- Claim Bay 7 ---------- */
UI.S.m7claim = function () { const W = wlt(), n = W.daily.n | 0, today = CAT.wibDay(M7.now()), done = W.daily.last === today, cyc = done ? ((n - 1) % 7 + 7) % 7 : n % 7, can = !done && !!CLOUD.user;
  const cards = CAT.daily.map((R, i) => { const claimed = done ? i <= cyc : i < cyc, cur = !done && i === cyc, items = R.items.map(id => `<span class="m7dr">${M7.artHTML(id, 1, 'xs')}<small>${E(T2(CAT.items[id].n))}</small></span>`).join('');
    return `<div class="m7day ${claimed ? 'got' : ''} ${cur ? 'cur' : ''} ${i === 6 ? 'last' : ''}"><b>${E(TR('Day ', 'Hari '))}${i + 1}</b><div class="m7drs">${R.dia ? `<span class="m7dr dia">${DIA}<small>${R.dia}</small></span>` : ''}${items}</div><i class="m7chk">${claimed ? '✓' : cur ? '!' : ''}</i><small class="m7dst">${E(claimed ? TR('Claimed', 'Sudah diklaim') : cur ? TR('Ready', 'Siap diklaim') : TR('Not yet', 'Belum'))}</small></div>`; }).join('');
  const next = new Date(Date.parse(today + 'T00:00:00+07:00') + 864e5), hrs = Math.max(0, Math.ceil((next - M7.now()) / 36e5));
  return `<div class="panel wide m7p m7claimp">${head('chest', 'Claim Bay 7')}<p class="hint">${E(TR('One reward per day for 7 days, better every day. The day follows the server clock (WIB, 00:00), so changing the phone clock does nothing.', 'Satu hadiah per hari selama 7 hari, makin hari makin bagus. Hari mengikuti jam server (WIB, 00.00), jadi mengubah jam HP tidak berpengaruh.'))}</p>${loginNote()}
  <div class="m7days">${cards}</div><div class="row end">${can ? `<button class="pri m7claimb" data-a="m7daily" ${busyBtn()}>${E(TR('Claim Day ', 'Klaim Hari '))}${cyc + 1}</button>` : `<button disabled>${E(done ? TR('Come back in ~', 'Kembali dalam ±') + hrs + TR(' h', ' jam') : TR('Sign in to claim', 'Login untuk klaim'))}</button>`}<button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
UIX.m7claim = function () { this.go('m7claim'); if (CLOUD.user) M7.call('m7Wallet', {}).then(d => { if (d && d.wallet && CLOUD.user) M7.setWallet(d.wallet, CLOUD.user.uid, 'fetch'); }).catch(() => {}); };
UIX.m7daily = async function () { const k = 'daily:' + CAT.wibDay(M7.now()); const req = U.req[k] || (U.req[k] = M7.reqId()); const d = await run('m7Daily', { req }); if (d && d.results) { delete U.req[k]; M7.claimFx(d.day, d.results); } };
M7.claimFx = function (day, res) { const u = document.getElementById('ui'); if (!u) return; const o = document.createElement('div'); o.className = 'm7open claim' + (lowGfx() ? ' low' : '');
  o.innerHTML = `<div class="m7orb"><i></i><i></i><i></i></div><h3 class="m7ct">${E(TR('Day ', 'Hari '))}${day} ${E(TR('reward', 'hadiah'))}</h3><div class="m7cards n${res.length}">${res.map((r, i) => r.dia ? `<div class="m7c on r2" style="--i:${i}"><div class="in"><div class="fr"><span class="m7gem big">${DIA}</span><b>+${fmt(r.dia)}</b><small>${E(TR('Diamonds', 'Diamond'))}</small></div></div></div>` : (() => { const it = CAT.items[r.id]; return `<div class="m7c on r${it.r}" style="--i:${i};--rc:${CAT.RCOL[it.r]}"><div class="in"><div class="fr">${M7.artHTML(r.id, 3)}<b>${E(T2(it.n))}</b>${r.dup ? `<em>+${r.sh} shard</em>` : r.stack ? `<em>×${r.stack}</em>` : ''}</div></div></div>`; })()).join('')}</div><div class="row end m7ob"><button class="pri m7done">${E(TR('OK', 'OK'))}</button></div>`;
  u.appendChild(o); sfx('levelup'); o.querySelector('.m7done').addEventListener('click', e => { e.stopPropagation(); o.remove(); M7.refresh(); }); };

/* ---------- admin: see 88-wa.js (waadmin) ---------- */

/* ---------- way in: title menu, diamond chip ---------- */
const MENU = [['m7gacha:myth', 'dragon', 'Mythic Gacha', 'Gacha Mitis', 'Mythic, Overpower, God Slayer', 'Mitis, Overpower, Pembantai Dewa'], ['m7shop', 'chest', 'Dragon Store', 'Toko Naga', 'Weapons, costumes, bundles', 'Senjata, kostum, paket'], ['m7claim', 'star', 'Claim Bay 7', 'Claim Bay 7', '7-day login rewards', 'Hadiah login 7 hari'], ['m7topup', 'gem', 'Top Up', 'Top Up', 'Diamonds via WhatsApp admin', 'Diamond via WhatsApp admin']];
function titleMenu(root) { const px = root.querySelector('[data-a="pxshop"]'); if (px && !root.querySelector('.m7m')) { let at = px; for (const m of MENU) { const b = document.createElement('button'); b.className = 'dsM m7m'; b.dataset.a = m[0]; b.innerHTML = `<span class="mi">${ico(m[1], 'pi')}</span><span class="mt"><b>${E(TR(m[2], m[3]))}</b><small>${E(TR(m[4], m[5]))}</small></span><i class="ch" aria-hidden="true"></i>`; at.after(b); at = b; } }
  const top = root.querySelector('.dsTop'); if (top && !top.querySelector('.m7tchip')) { const c = document.createElement('button'); c.className = 'm7chip dia m7tchip'; c.dataset.a = 'm7topup'; c.innerHTML = `${DIA}<b data-m7dia>${fmt(wlt().dia)}</b><i>+</i>`; const res = top.querySelector('.dsCur'); if (res) res.appendChild(c); else top.appendChild(c); } }
{ const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments); try { const root = document.getElementById('ui'); if (n === 'title') titleMenu(root); if (n === 'm7item') setTimeout(preview, 40); } catch (e) { console.warn('[M7] menu', e); } return r; }; }
{ const ps0 = UI.S.pause; if (ps0) UI.S.pause = function () { let h = ps0.apply(this, arguments); const add = `<button data-a="m7shop">${E(TR('Dragon Store', 'Toko Naga'))}</button><button data-a="m7claim">Claim Bay 7</button>`; const i = h.indexOf('data-a="go:skills"'); if (i > 0) { const j = h.indexOf('</button>', i) + 9; h = h.slice(0, j) + add + h.slice(j); } return h; }; }

/* =====================================================================
   MEGA7: MAP REPAIRS, STUCK GUARD
   ===================================================================== */
/* The extra X close button was removed at the player's request: every page keeps its own back arrow. */

/* ---------- maps: entities placed inside walls, floating props, falls into pits ---------- */
const SOLIDT = t => t === 1 || t === 6;
M7.mapFix = { n: 0, last: [] };
function fixLevel(L) { if (!L || !L.t || !L.w) return L; const w = L.w, h = L.h, T = L.t, out = [];
  const tile = (x, y) => x < 0 || x >= w ? 1 : y < 0 ? 0 : y >= h ? 0 : T[y * w + x];
  const cols = (x, hw) => { const a = Math.floor((x - hw) / 16), b = Math.floor((x + hw - 1) / 16); const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };
  const blocked = (x, y, hw, hh) => { for (const tx of cols(x, hw)) for (let ty = Math.floor((y - hh) / 16); ty <= Math.floor((y - 1) / 16); ty++) if (SOLIDT(tile(tx, ty))) return true; return false; };
  const ground = (x, y) => { const tx = Math.floor(x / 16); for (let ty = Math.max(0, Math.floor(y / 16)); ty < h; ty++) { const t = tile(tx, ty); if (SOLIDT(t) || t === 2 || t === 7) return ty * 16; if (t === 5 || t === 4) return -1; } return null; };
  const lift = (x, y, hw, hh) => { let yy = y; for (let n = 0; n < 14 && blocked(x, yy, hw, hh); n++) yy = Math.floor((yy - 1) / 16) * 16; return blocked(x, yy, hw, hh) ? null : yy; };
  const near = (x, y, hw, hh) => { for (let d = 1; d <= 10; d++) for (const s of [1, -1]) { const nx = x + s * d * 16; if (nx < 16 || nx > w * 16 - 16) continue; let ny = lift(nx, y, hw, hh); if (ny == null) continue; const g = ground(nx, ny - 1); if (g != null && g >= 0) return [nx, g]; } return null; };
  for (const e of L.en || []) { const c = ENEMY[e.type] || {}, hw = Math.max(3, (c.w || 10) / 2), hh = Math.min(30, c.h || 16), x0 = e.x, y0 = e.y;
    if (blocked(e.x, e.y, hw, hh)) { const ny = lift(e.x, e.y, hw, hh); if (ny != null) e.y = ny; else { const p = near(e.x, e.y, hw, hh); if (p) { e.x = p[0]; e.y = p[1]; } } }
    if (!c.fly && !c.hover) { const g = ground(e.x, e.y - 1); if (g == null || g < 0) { const p = near(e.x, e.y, hw, hh); if (p) { e.x = p[0]; e.y = p[1]; } } }
    if (e.x !== x0 || e.y !== y0) out.push(['enemy', e.type, x0, y0, e.x, e.y]); }
  const snap = (arr, k) => { for (const o of arr || []) { if (!o || typeof o.x !== 'number') continue; const x0 = o.x, y0 = o.y; o.x = Math.max(12, Math.min(w * 16 - 12, o.x));
      if (blocked(o.x, o.y, 5, 10)) { const ny = lift(o.x, o.y, 5, 10); if (ny != null) o.y = ny; }
      const g = ground(o.x, o.y - 1); if (g != null && g >= 0 && g > o.y && g - o.y <= 80) o.y = g;
      if (o.x !== x0 || o.y !== y0) out.push([k, o.k || o.kind || '', x0, y0, o.x, o.y]); } };
  snap(L.chests, 'chest'); snap(L.props, 'prop'); snap(L.cps, 'cp'); snap(L.signs, 'sign'); snap(L.torches, 'torch');
  if (out.length) { M7.mapFix.n += out.length; M7.mapFix.last = out; M7.mapFix.lvl = L.i; }
  return L; }
M7.fixLevel = fixLevel;
{ const bl0 = window.buildLevel; window.buildLevel = function (i) { const L = bl0.apply(this, arguments); try { fixLevel(L); } catch (e) { console.warn('[M7] map fix', e); } return L; }; }

/* ---------- a hero can never stay inside a wall (after a respawn, a knock-back or a teleport) ---------- */
function unstick(p) { if (!G.lvl || !p || !p.alive) return false; const hw = Math.max(3, (p.w || 10) / 2), hh = Math.min(28, p.h || 20); let hit = false;
  for (let tx = Math.floor((p.x - hw + 1) / 16); tx <= Math.floor((p.x + hw - 1) / 16); tx++) for (let ty = Math.floor((p.y - hh + 2) / 16); ty <= Math.floor((p.y - 2) / 16); ty++) if (SOLIDT(tileAt(tx, ty))) hit = true;
  if (!hit) return false; let y = p.y; for (let n = 0; n < 12; n++) { y = Math.floor((y - 1) / 16) * 16; let free = true; for (let tx = Math.floor((p.x - hw + 1) / 16); tx <= Math.floor((p.x + hw - 1) / 16); tx++) for (let ty = Math.floor((y - hh + 2) / 16); ty <= Math.floor((y - 2) / 16); ty++) if (SOLIDT(tileAt(tx, ty))) free = false; if (free) { p.y = y; p.vy = 0; return true; } }
  if (p.safe) { p.x = p.safe[0]; p.y = p.safe[1]; p.vx = p.vy = 0; } return true; }
{ const pit0 = Player.prototype.pit; Player.prototype.pit = function () { const r = pit0.apply(this, arguments); try { unstick(this); } catch (e) {} return r; }; }
{ const st0 = window.step; window.step = function () { st0.apply(this, arguments); if ((G.time % 20) !== 0 || G.state !== 'play' || (NET.on && NET.role === 'guest')) return; try { for (const p of G.players) { if (p.st === 'climb' || p.noG) continue; if (unstick(p)) { p._m7st = (p._m7st | 0) + 1; if (!M7.stuckLog) { M7.stuckLog = 1; console.warn('[M7] hero pushed out of a wall'); } } } } catch (e) {} }; }

/* =====================================================================
   MEGA7: MENU PERFORMANCE
   Measured on a phone-speed CPU (6x slower than desktop): with any menu
   open, the animated scene behind it was redrawn 60 times a second and kept
   the main thread busy about 90% of the time, although the menu covers it.
   - behind a menu (settings, bag, skill tree, store, gacha, pause ...) the
     scene is drawn twice a second, so the backdrop still looks alive
   - the title scene runs at 30 fps on Medium and 20 fps on Low (High: 60)
   - gameplay, cutscenes, loading and the control editor are never touched
   ===================================================================== */
const LIVE = { title: 1, hud: 1, load: 1, edit: 1 };
let tierV = 'medium', tierT = -1e9;
const tier = () => { const n = performance.now(); if (n - tierT < 1000) return tierV; tierT = n; try { const t = window.PERF6 && PERF6.report && PERF6.report().preset; tierV = t || SAVE.set.p6Tier || 'medium'; } catch (e) { tierV = 'medium'; } return tierV; };
let pLast = 0, pW = 0, pH = 0; const GCV = document.getElementById('game');
M7.perf = { skipped: 0, drawn: 0 };
{ const r0 = window.render; window.render = function () {
    try { const st = G.state, cur = UI.edit ? 'edit' : UI.cur, cv = GCV;
      if ((st === 'title' || st === 'pause') && cv) { const now = performance.now(), resized = cv.width !== pW || cv.height !== pH, t = tier();
        const gap = !LIVE[cur] ? 500 : (st === 'title' && cur === 'title') ? (t === 'low' ? 50 : t === 'high' || t === 'ultra' ? 0 : 33) : 0;
        if (gap && !resized && !G.redraw && now - pLast < gap - 1) { M7.perf.skipped++; return; }
        pLast = now; pW = cv.width; pH = cv.height; } } catch (e) {}
    M7.perf.drawn++; return r0.apply(this, arguments); }; }
/* decorative animations of the new pages stop on Low, and while the page is hidden */
function lowClass() { try { document.documentElement.classList.toggle('m7low', lowGfx() || tier() === 'low'); } catch (e) {} }
lowClass(); { const sh0 = UI.show; UI.show = function () { const r = sh0.apply(this, arguments); lowClass(); return r; }; }
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('m7hid', document.hidden));

/* =====================================================================
   AUDIT FIXES (full system audit, December 2026)
   1. A page whose screen code throws no longer leaves the menu half-way
      (title of the new page, content of the old one, Back confused):
      the error is logged and the player is put back where they were.
   2. Daily quests and the weekly/monthly leaderboard periods used the
      phone clock: setting the clock back and forth reset the dailies
      again and again. They now follow a trusted clock: the web server's
      own time (HTTP Date of this page) or the game server's time, and it
      never runs backwards. A phone clock set ahead by mistake is pulled
      back to at most 36 h ahead as soon as the game is online.
   3. Store category tabs that do not fit show a fade at the edge and the
      chosen tab is scrolled into view.
   ===================================================================== */
/* ---------- 1. a broken page never breaks the menu ---------- */
{ const sh0 = UI.show; UI.show = function (n, a) { const pc = this.cur, pa = this.arg;
    try { return sh0.apply(this, arguments); }
    catch (e) { if (n === 'hud' || n === 'load') throw e; console.error('[AUDIT] page failed to open:', n, e);
      const back = pc && pc !== n && this.S[pc] && pc !== 'hud' ? pc : 'title';
      try { sh0.call(this, back, back === pc ? pa : undefined); } catch (e2) { console.error('[AUDIT] fallback page failed', e2); }
      try { UI.toast(TR('Page error', 'Halaman galat'), TR('That page could not open. You are back where you were.', 'Halaman itu gagal dibuka. Kamu dikembalikan ke halaman sebelumnya.')); } catch (e3) {}
      return undefined; } }; }

/* ---------- 2. trusted clock ----------
   Server time is kept as "server time at sync + time passed since then",
   and time passed is measured with performance.now(), which a change of the
   phone's date or time does not touch. The phone clock is only used when the
   game has never reached a server or the last sync is very old. */
const TCK = M7.clock = { base: null, pat: 0, src: 'device', key: 'ds_tmax' };
const tmaxGet = () => Math.max(+(lsGet(TCK.key) || 0), +((SAVE.m7 && SAVE.m7.tmax) || 0));
let tmaxSaved = 0;
function tmaxPut(t, force) { if (!force && t - tmaxSaved < 60000) return; tmaxSaved = t; lsSet(TCK.key, t); try { S().tmax = t; } catch (e) {} }
const FRESH = 12 * 3600e3;
M7.clock.srv = function () { const p = performance.now();
  if (M7.now0 && p - M7.nowAt < FRESH) { TCK.src = 'game server'; return M7.now(); }
  if (TCK.base != null && p - TCK.pat < FRESH) { TCK.src = 'web server'; return TCK.base + (p - TCK.pat); }
  TCK.src = 'device'; return null; };
M7.trustedNow = function () { const dev = Date.now(), srv = M7.clock.srv(); let max = tmaxGet(), t;
  if (srv != null) { const cap = srv + 36 * 3600e3; if (max > cap) { max = cap; tmaxPut(cap, true); } t = Math.max(srv, max); }
  else t = Math.max(dev, max);
  if (t > max) tmaxPut(t); return t; };
/* the page's own HTTP Date header: same origin, no extra service, works on GitHub Pages and Firebase Hosting */
function clockSync() { if (!navigator.onLine || !/^https?:$/.test(location.protocol)) return; const url = location.pathname + '?m7t=' + Date.now(), p0 = performance.now();
  fetch(url, { method: 'HEAD', cache: 'no-store' }).then(r => { const d = Date.parse(r.headers.get('date') || ''), p1 = performance.now(); if (!d || r.status >= 500) return;
      try { const e = performance.getEntriesByName(new URL(url, location.href).href).pop(); if (e && e.transferSize === 0 && e.decodedBodySize === 0 && e.workerStart > 0) return; } catch (e) {}
      /* the Date header has whole seconds: +500 ms is its expected middle; the request is assumed symmetric */
      TCK.base = d + 500 + (p1 - p0) / 2; TCK.pat = p1; }).catch(() => {}); }
clockSync(); setInterval(clockSync, 30 * 60000); addEventListener('online', clockSync);
document.addEventListener('visibilitychange', () => { if (!document.hidden) clockSync(); });
/* the daily quest key and the leaderboard periods: same formulas as before, on the trusted clock */
if (typeof DQ !== 'undefined' && DQ.key) DQ.key = function () { const d = new Date(M7.trustedNow()); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); };
if (typeof BOARD !== 'undefined' && BOARD.keys) BOARD.keys = function () { const d = new Date(M7.trustedNow()), y = d.getUTCFullYear(), j = new Date(Date.UTC(y, 0, 1)), wk = Math.ceil((((d - j) / 864e5) + j.getUTCDay() + 1) / 7);
  return { w: 'w_' + y + '_' + String(wk).padStart(2, '0'), m: 'm_' + y + '_' + String(d.getUTCMonth() + 1).padStart(2, '0') }; };

/* ---------- 3. store tabs ---------- */
{ const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments);
    try { const bar = document.querySelector('#ui .m7tabs2'); if (bar) { const on = bar.querySelector('.seg.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
        const edge = () => { bar.classList.toggle('m7more', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 4); bar.classList.toggle('m7less', bar.scrollLeft > 4); };
        edge(); bar.addEventListener('scroll', edge, { passive: true }); } } catch (e) {}
    return r; }; }

/* ---------- 4. PvP vs AI: the AI never started an attack ----------
   aiStart() built X2.ai without the counters cool / pun / chain / hold.
   The footsies attack checks "A.cool <= 0", and undefined <= 0 is false,
   so the AI walked up to a player who did not attack and stood there for
   the whole round. It only fought back after its first dodge. */
if (window.X2 && X2.aiStart) { const a0 = X2.aiStart; X2.aiStart = function () { const r = a0.apply(this, arguments); const A = X2.ai;
    if (A) for (const k of ['cool', 'pun', 'chain', 'hold']) if (typeof A[k] !== 'number' || A[k] !== A[k]) A[k] = 0;
    return r; }; }

/* ---------- 5. PvP vs AI daily full rewards on the trusted clock ----------
   X2 counts "5 full rewards per day" under SAVE.x2.ai.day, a key taken
   from the phone clock inside a closed module. We cannot change that key,
   so we keep our own key from the trusted clock (ai.tday) and, before the
   game reads the counter, line ai.day up with the phone's key while the
   trusted day is the same. Changing the phone date no longer resets the
   counter; a real new day still does. */
if (window.X2 && X2.S && X2.aiResult) {
  const devDay = () => { const d = new Date(); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); };
  const align = () => { try { const A = X2.S().ai, t = DQ.key(); if (A.tday === t) A.day = devDay(); else if (A.tday) A.day = ''; } catch (e) {} };
  const mark = () => { try { const A = X2.S().ai, t = DQ.key(); if (A.day === devDay() && A.tday !== t) { A.tday = t; saveGame(); } } catch (e) {} };
  const r0 = X2.aiResult; X2.aiResult = function () { align(); const r = r0.apply(this, arguments); mark(); return r; };
  const s0 = UI.S.x2ai; if (s0) UI.S.x2ai = function () { align(); return s0.apply(this, arguments); };
}

/* ---------- 6. a map only opens the next one when it was reached in order ----------
   Bug: a co-op guest got the host's map marked "cleared" (and the story
   progress of the host's stage) even when the guest had never reached that
   map, so the following map opened while earlier maps were still locked.
   The reviewer teleport did the same for admin and reviewer accounts.
   Now a clear of a map the player had not reached in order still pays its
   gold, EXP and materials (once for the first-clear reward), but it does not
   count as cleared: the next map stays locked until the earlier maps are done.
   Progress that players already have is left as it is. */
{
  const X = MWU.X, N0 = X2.N0, W0 = X.W0, mg = i => X.mapGet(i) || {};
  const chainOK = i => { const st = STAGES[i]; if (!st || !st.w) return true; if (mg(i).c) return true;
    if (X2.isX2 && X2.isX2(i)) return !!mg(i === N0 ? W0 + 49 : i - 1).c;
    return (st.r | 0) === 0 && (st.m | 0) === 0 ? true : !!mg(i - 1).c; };
  M7.chainOK = chainOK;
  const quietUnlockNotes = f => { const n0 = UI.note; UI.note = function (k, o) { try { if (o && (/^flag_/.test(String(o.ic || '')) || (o.ic === 'dragon' && /Domain/.test(String(o.t || ''))))) return; } catch (e) {} return n0.apply(this, arguments); };
    try { return f(); } finally { UI.note = n0; } };
  const oc0 = MWU.onClear;
  MWU.onClear = function (i, guest) { const st = STAGES[i]; if (!st || !st.w) return oc0.apply(this, arguments);
    const S = X.mapSt(i), args = arguments, self = this;
    if (chainOK(i)) { if (S.oo) { S.c = 1; delete S.oo; } return oc0.apply(self, args); }   /* reached in order: normal clear (first-clear reward already paid if it was cleared out of order before) */
    if (S.oo) S.c = 1;                                                                      /* out of order again: repeat reward only */
    const r = quietUnlockNotes(() => oc0.apply(self, args));
    S.c = 0; S.oo = 1;
    try { UI.note('item', { t: TR('Map not unlocked yet', 'Map belum terbuka'), s: TR('Rewards received. Clear the earlier maps to unlock the next one.', 'Hadiah masuk. Selesaikan map sebelumnya untuk membuka map berikutnya.'), ic: 'info' }); } catch (e) {}
    try { saveGame(); } catch (e) {}
    return r; };

  /* story progress: only a stage that was already open moves it forward */
  const storyStage = i => i >= 0 && i < 7 && !MODE(i);
  const fl0 = window.finishLevel; window.finishLevel = function () { const L = G.lvl, p0 = SAVE.prog | 0; const r = fl0.apply(this, arguments);
    try { if (L && storyStage(L.i) && L.i + 1 > p0 && SAVE.prog > p0) { SAVE.prog = p0; saveGame(); } } catch (e) {} return r; };
  const rw0 = NET.reward; NET.reward = function (m) { const p0 = SAVE.prog | 0, i = m && m.r ? +m.r.i : -1; const r = rw0.apply(this, arguments);
    try { if (storyStage(i) && i + 1 > p0 && SAVE.prog > p0) { SAVE.prog = p0; saveGame(); } } catch (e) {} return r; };

  /* the saga places (Abyss, Crypt, Tomb) keep their own gate on every way in */
  const SAGA = { rbabyss: 'abyssOpen', rbcrypt: 'cryptOpen', rbtomb: 'tombOpen' };
  const st0 = UIX.stage; UIX.stage = function (x) { const i = +x, md = MODE(i), fn = SAGA[md];
    if (fn && RB[fn] && !RB[fn]()) { this.toast(TR('Locked', 'Terkunci'), TR('This place is not open yet.', 'Tempat ini belum terbuka.')); return; }
    return st0.apply(this, arguments); };
}

/* =====================================================================
   FREE MODE: diamonds, gacha, Dragon Store and Claim Bay 7 without Cloud
   Functions, so the game runs on Firebase's free plan (Spark).
   - The wallet lives in the save (SAVE.m7f): on the phone and in the
     account's cloud save, like gold and level.
   - Same economy rules as before (M7LOGIC: prices, odds, pity, shards).
   - Claim Bay 7 counts days on the trusted clock (web server time).
   - Diamond packs and premium bundles are bought by hand through WhatsApp
     (88-wa.js): the order is written to Firestore (m7_orders, gw "wa"), the
     player pays the way admin SAM says, the admin confirms in the admin
     panel. The player's game then adds the diamonds once: the Firestore
     rules let the owner flip "got" from false to true a single time.
   Trade-off, stated plainly: like gold, diamonds earned in game are kept on
   the phone, so a player who edits the save could cheat them. Real money is
   never at risk: no purchase gives anything before an admin confirms it.
   The old payment paths (static QRIS page, payment gateway, Cloud Functions)
   are gone.
   ===================================================================== */
{
  const CAT = window.M7CAT, L = window.M7LOGIC;
  M7.FREE = true; M7.srvOk = true;
  const fm = () => CLOUD.m, fdb = () => CLOUD.db, oref = id => fm().doc(fdb(), 'm7_orders', id);
  const F = () => { let f = SAVE.m7f; if (!f || typeof f !== 'object' || Array.isArray(f)) f = SAVE.m7f = {};
    f.w = L.norm(f.w); if (!Array.isArray(f.g)) f.g = []; if (!Array.isArray(f.t)) f.t = [];
    if (!f.ops || typeof f.ops !== 'object') f.ops = {}; if (!f.got || typeof f.got !== 'object') f.got = {}; return f; };
  const nowT = () => { try { return M7.trustedNow ? M7.trustedNow() : Date.now(); } catch (e) { return Date.now(); } };
  const rng = () => { try { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2097152 + (a[1] >>> 11)) / 9007199254740992; } catch (e) { return Math.random(); } };
  const fail = (code, msg) => { throw { code: 'functions/' + code, message: msg || code }; };
  const uidOf = () => { if (!CLOUD.user) throw { code: 'login' }; return CLOUD.user.uid; };
  const online = () => { if (!CLOUD.db || !CLOUD.m) throw { code: 'login' }; if (!navigator.onLine) throw { code: 'offline' }; };
  const reqOk = r => typeof r === 'string' && /^[a-z0-9]{8,40}$/i.test(r);
  const ret = o => Object.assign({ wallet: L.pub(F().w), now: nowT() }, o);
  const keep = (a, n) => { if (a.length > n) a.length = n; };
  const trimOps = f => { const k = Object.keys(f.ops); if (k.length > 40) k.sort((a, b) => (f.ops[a].at || 0) - (f.ops[b].at || 0)).slice(0, k.length - 40).forEach(x => delete f.ops[x]); };
  const save = () => { try { saveGame(); } catch (e) {} };
  const off = () => !!M7.mock;                    /* test harness only */
  const show = () => { try { if (!off() && CLOUD.user) M7.setWallet(L.pub(F().w), CLOUD.user.uid, 'local'); } catch (e) {} };
  const pubO = (id, o) => ({ id, uid: o.uid, name: o.name, kind: o.kind, sku: o.sku, amount: o.amount, status: o.status, gw: o.gw || 'manual', createdAt: o.createdAt, expiresAt: o.expiresAt || 0, payRef: o.payRef || '', ref: o.ref || '', note: o.note || '', got: !!o.got, paidAt: o.paidAt || 0, verifiedBy: o.verifiedBy || '', verifiedAt: o.verifiedAt || 0 });
  const newId = () => { const d = new Date(Date.now() + 7 * 3600e3), p = n => String(n).padStart(2, '0'), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
    const r = new Uint8Array(6); try { crypto.getRandomValues(r); } catch (e) { for (let i = 0; i < 6; i++) r[i] = Math.random() * 256; }
    for (let i = 0; i < 6; i++) s += A[r[i] % A.length]; return 'M7' + p(d.getUTCFullYear() % 100) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + '-' + s; };
  const myOrders = async uid => { const m = fm(), s = await m.getDocs(m.query(m.collection(fdb(), 'm7_orders'), m.where('uid', '==', uid))); const L2 = []; s.forEach(x => L2.push(Object.assign({ id: x.id }, x.data()))); return L2.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); };

  /* a paid order becomes diamonds/items exactly once: first the flag in Firestore, then the wallet */
  const claiming = new Set();
  async function claimGot(id) { if (claiming.has(id) || !CLOUD.user) return false; claiming.add(id); const uid = CLOUD.user.uid, m = fm();
    /* paid with real money, so nothing may get lost: the claim is noted in the save before the server is told (f.pend[id] = gotAt).
       If the connection or the game dies between the server's "got" and the save, sweep() finds the same gotAt and finishes the claim. */
    try { const at = Date.now(); { const f = F(); if (f.got[id]) return false; if (!f.pend || typeof f.pend !== 'object') f.pend = {}; f.pend[id] = at; save(); }
      const o = await m.runTransaction(fdb(), async tx => { const s = await tx.get(oref(id)); if (!s.exists()) return null; const d = s.data();
          if (d.uid !== uid || d.status !== 'paid' || d.got) return null;
          if (L.pay(JSON.parse(JSON.stringify(F().w)), d.kind, d.sku, CAT).err) return null;      /* an item this (older) game does not know stays unclaimed until the game is updated */
          tx.update(oref(id), { got: true, gotAt: at }); return d; });
      if (!o || !CLOUD.user || CLOUD.user.uid !== uid) return false; return credit(id, o); }
    catch (e) { console.warn('[M7 free] claim', id, e && e.code); return false; } finally { claiming.delete(id); } }
  function credit(id, o) { const f = F(); if (f.got[id]) return false; if (f.pend) delete f.pend[id];
      const w = f.w, r = L.pay(w, o.kind, o.sku, CAT); f.w = w; f.got[id] = 1;
      f.t.unshift({ type: o.kind === 'bundle' ? 'bundle' : 'topup', sku: o.sku, dia: r.err ? 0 : r.results.reduce((a, x) => a + (x.dia || 0), 0), rp: o.amount, ref: id, at: Date.now() }); keep(f.t, 60);
      save(); show();
      try { UI.note('legend', { t: TR('Top up successful', 'Top up berhasil'), s: TR('Order ', 'Pesanan ') + id, ic: 'gem' }); AU.sfx('win'); } catch (e) {}
      return true; }
  async function sweep() { if (off() || !CLOUD.user || !CLOUD.db || !navigator.onLine) return; try { for (const o of await myOrders(CLOUD.user.uid)) { if (o.status !== 'paid') continue; if (!o.got) await claimGot(o.id); else { const f = F(); if (!claiming.has(o.id) && !f.got[o.id] && f.pend && f.pend[o.id] && f.pend[o.id] === o.gotAt) credit(o.id, o); } } } catch (e) {} }

  const API = {
    async m7Wallet() { uidOf(); setTimeout(sweep, 50); return ret({}); },
    async m7Gacha(d) { uidOf(); const banner = d.banner === 'myth' ? 'myth' : d.banner === 'std' ? 'std' : '', n = d.n === 10 ? 10 : d.n === 1 ? 1 : 0;
      if (!banner || !n || !reqOk(d.req)) fail('invalid-argument', 'bad-count'); const f = F(), k = 'g_' + d.req; if (f.ops[k]) return ret({ results: f.ops[k].results, cost: f.ops[k].cost });
      const w = f.w, now = Date.now(); if (now - (w.lastOp || 0) < 600) fail('resource-exhausted', 'slow-down');
      const r = L.pull(w, banner, n, !!d.tix, rng, CAT); if (r.err) fail('failed-precondition', r.err); w.lastOp = now; f.w = w;
      f.ops[k] = { results: r.results, cost: r.cost, at: now }; trimOps(f);
      f.g.unshift({ banner, n, results: r.results, cost: r.cost, at: now }); keep(f.g, 50);
      f.t.unshift({ type: 'gacha', banner, n, dia: -(r.cost.dia || 0), tix: r.cost.tix || 0, ref: d.req, at: now }); keep(f.t, 60);
      save(); return ret({ results: r.results, cost: r.cost }); },
    async m7Buy(d) { uidOf(); const cur = d.cur === 'shard' ? 'shard' : 'dia'; if (typeof d.sku !== 'string' || !CAT.items[d.sku] || !reqOk(d.req)) fail('invalid-argument', 'not-for-sale');
      const f = F(), k = 'b_' + d.req; if (f.ops[k]) return ret({ results: f.ops[k].results }); const w = f.w, now = Date.now();
      if (now - (w.lastOp || 0) < 600) fail('resource-exhausted', 'slow-down'); const r = L.buy(w, d.sku, cur, nowT(), CAT); if (r.err) fail('failed-precondition', r.err);
      w.lastOp = now; f.w = w; f.ops[k] = { results: r.results, at: now }; trimOps(f);
      f.t.unshift({ type: 'buy', sku: d.sku, dia: -(r.cost.dia || 0), shard: r.cost.shard || 0, ref: d.sku, at: now }); keep(f.t, 60);
      save(); return ret({ results: r.results }); },
    async m7Daily() { uidOf(); const f = F(), w = f.w, now = nowT(); const r = L.daily(w, now, CAT); if (r.err) fail('failed-precondition', r.err); f.w = w;
      f.t.unshift({ type: 'daily', day: r.day, dia: CAT.daily[r.day - 1].dia, ref: CAT.wibDay(now), at: Date.now() }); keep(f.t, 60);
      save(); return ret({ day: r.day, results: r.results }); },
    async m7Hist(d) { const uid = uidOf(), f = F(); if (d.kind === 'gacha') return ret({ list: f.g.slice(0, 50) });
      let orders = []; try { online(); orders = (await myOrders(uid)).slice(0, 40).map(o => pubO(o.id, o)); } catch (e) {} return ret({ orders, list: f.t.slice(0, 60) }); },
    async m7TopupCreate(d) { const uid = uidOf(); online(); const kind = d.kind === 'bundle' ? 'bundle' : d.kind === 'pack' ? 'pack' : ''; if (!kind || typeof d.sku !== 'string') fail('invalid-argument', 'not-for-sale');
      const now = Date.now(), c = L.canOrder(F().w, kind, d.sku, nowT(), CAT); if (c.err) fail('failed-precondition', c.err);
      /* one open order per product (a second tap opens the same one), at most 3 open orders */
      let open = 0; for (const o of await myOrders(uid)) { const live = (o.status === 'pending' && !(o.expiresAt && o.expiresAt < now)) || o.status === 'review'; if (live && o.kind === kind && o.sku === d.sku) return ret({ order: pubO(o.id, o) }); if (live) open++; }
      if (open >= 3) fail('failed-precondition', 'too-many');
      const id = newId(), o = { uid, name: M7.uname ? M7.uname() : (String(CLOUD.user.displayName || 'Player').slice(0, 40) || 'Player'), kind, sku: d.sku, amount: c.sku.rp, status: 'pending', gw: 'wa', createdAt: Math.round(nowT()) };
      await fm().setDoc(oref(id), o); return ret({ order: pubO(id, o) }); },
    async m7TopupCheck(d) { const uid = uidOf(); online(); const id = String(d.id || ''), s = await fm().getDoc(oref(id)); if (!s.exists() || s.data().uid !== uid) fail('not-found', 'order');
      const o = s.data(); if (o.status === 'paid' && !o.got && await claimGot(id)) o.got = true;
      return ret({ order: pubO(id, o) }); },
    async m7TopupCancel(d) { const uid = uidOf(); online(); const id = String(d.id || ''), s = await fm().getDoc(oref(id)); if (!s.exists() || s.data().uid !== uid) fail('not-found', 'order');
      const o = s.data(); if (o.status !== 'pending') return ret({ order: pubO(id, o) }); await fm().updateDoc(oref(id), { status: 'cancelled', closedAt: Date.now() }); o.status = 'cancelled'; return ret({ order: pubO(id, o) }); },
    async m7TopupClaim(d) { const uid = uidOf(); online(); const id = String(d.id || ''), s = await fm().getDoc(oref(id)); if (!s.exists() || s.data().uid !== uid) fail('not-found', 'order');
      const o = s.data(); if (o.status !== 'pending') return ret({ order: pubO(id, o) }); const payRef = String(d.ref || '').replace(/[\u0000-\u001f]/g, ' ').replace(/[^\w\-.,/ ]/g, '').trim().slice(0, 40);
      await fm().updateDoc(oref(id), { status: 'review', payRef, reviewAt: Date.now() }); o.status = 'review'; o.payRef = payRef; return ret({ order: pubO(id, o) }); },
  };

  /* purchases always go through the WhatsApp order flow, even under the test harness */
  const PAY = { m7TopupCreate: 1, m7TopupCheck: 1, m7TopupCancel: 1, m7TopupClaim: 1 };
  const call0 = M7.call;
  M7.call = async function (name, data) { if (M7.mock && !PAY[name]) return call0.apply(this, arguments); const h = API[name]; if (!h) fail('not-found', name);
    const d = await h(data || {}); M7.srvOk = true; return d; };
  M7.free = { API, sweep, claimGot, F };

  /* the wallet shown everywhere comes from the save; paid orders are picked up live */
  const listen0 = M7.listen;
  M7.listen = function () { if (off()) return listen0.apply(this, arguments);
    if (M7.unW) { try { M7.unW(); } catch (e) {} M7.unW = null; } const u = CLOUD.user; if (!u) return; show();
    if (!CLOUD.db || !CLOUD.m || !CLOUD.m.onSnapshot) return; const m = fm(), uid = u.uid;
    const was = {}; let first = true;
    try { M7.unW = m.onSnapshot(m.query(m.collection(fdb(), 'm7_orders'), m.where('uid', '==', uid)), s => { if (!CLOUD.user || CLOUD.user.uid !== uid) return;
        s.forEach(x => { if (x.metadata && x.metadata.hasPendingWrites) return; const o = x.data(); if (o.status === 'paid' && !o.got) claimGot(x.id);
          if (!first && was[x.id] && was[x.id] !== o.status && o.status === 'failed') { try { UI.note('info', { t: TR('Order rejected', 'Pesanan ditolak'), s: x.id + (o.note ? ' · ' + o.note : ''), ic: 'gem' }); AU.sfx('err'); } catch (e) {} }
          was[x.id] = o.status; }); first = false; }, e => console.warn('[M7 free] orders', e && e.code)); } catch (e) {} };
  /* when the cloud save replaces SAVE (sign-in, another device), show its wallet */
  if (CLOUD.install) { const in0 = CLOUD.install; CLOUD.install = function () { const r = in0.apply(this, arguments); setTimeout(show, 0); return r; }; }
  if (CLOUD.user) setTimeout(() => { if (off()) return; show(); M7.listen(); sweep(); }, 0);
}

/* =====================================================================
   PEMBAYARAN MANUAL VIA WHATSAPP ADMIN
   Every real-money purchase (Premium Shop items, diamond packs, premium
   bundles) is an order in Firestore that only an admin can mark as paid.
   1. The player taps Buy: an order is written with status "pending"
      (Menunggu pembayaran). The price comes from the catalogue, and the
      Firestore rules check it again, so a changed price is refused.
   2. The checkout page shows the product, the price, the username, the
      player ID, the steps and the green WhatsApp button. The button opens
      WhatsApp with a ready message (no password, no secret in the link).
   3. The player pays the way the admin says in the chat, then taps
      "Saya sudah bayar": status "review" (Menunggu konfirmasi admin).
   4. The admin checks the money and confirms in the admin panel. One
      transaction marks the order paid (Berhasil) and, for Premium Shop
      items, writes the grant. A paid order can never be confirmed again,
      and a payment reference number can only be used once.
   5. The player's game then adds the diamonds or items exactly once.
   Nothing is given on a button press. Donations stay on QRIS (support
   screen); a donation confirmation is checked by hand the same way.
   ===================================================================== */
{
  const CFG = { phone: '6285823094627', local: '085823094627', admin: 'SAM' };
  if (!/^62\d{8,13}$/.test(CFG.phone)) console.warn('[WA] phone number looks wrong');
  const COL = { px: 'shop_orders', m7: 'm7_orders' };
  const SH = () => RB.SHOP, PXI = () => (RB.SHOP && RB.SHOP.items) || {};
  const isAdm = () => !!(RB.SHOP && RB.SHOP.admin && CLOUD.user);
  const fm = () => CLOUD.m, fdb = () => CLOUD.db;
  const ms = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : v.seconds ? v.seconds * 1000 : v._seconds ? v._seconds * 1000 : +new Date(v) || 0;
  const nowT = () => { try { return M7.trustedNow ? M7.trustedNow() : Date.now(); } catch (e) { return Date.now(); } };
  const when = v => { const t = ms(v); if (!t) return '-'; try { return new Date(t).toLocaleString(ID() ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
  const val = id => { const e = document.getElementById(id); return e ? String(e.value || '') : ''; };
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 40);
  const rpId = n => 'Rp' + String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const idNum = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const newId = pre => { const d = new Date(nowT() + 7 * 3600e3), p = n => String(n).padStart(2, '0'), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint8Array(6);
    try { crypto.getRandomValues(r); } catch (e) { for (let i = 0; i < 6; i++) r[i] = Math.random() * 256; } let s = ''; for (let i = 0; i < 6; i++) s += A[r[i] % 32];
    return pre + p(d.getUTCFullYear() % 100) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + '-' + s; };
  const logId = () => 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* the log line of a transaction and its admin_last pointer, written together (fase2.5 rules) */
  const auditId = (tx, m, db, me) => { const id = logId(); if (RB.auditMode !== 0) tx.set(m.doc(db, 'admin_last', me), { log: id, at: m.serverTimestamp() }); return id; };
  /* the catalogue price of an order: an order whose amount differs is never approved (old orders may predate the price check in the rules) */
  const priceOf = (src, d) => { try { if (src === 'px') { const it = PXI()[d.sku]; return it ? (it.price | 0) : 0; } const C = window.M7CAT, L = d.kind === 'bundle' ? C.bundles : C.packs, s = (L || []).find(x => x.id === d.sku); return s ? (s.rp | 0) : 0; } catch (e) { return 0; } };

  /* the username of this account (the name the player signed up with), else the account name */
  const uname = u => { u = u || CLOUD.user; let n = ''; try { n = (window.ACCT && ACCT.username && ACCT.username(u)) || ''; } catch (e) {} return clean(n || (u && u.displayName) || 'Player', 40) || 'Player'; };
  M7.uname = uname;

  /* ---------- orders from both collections, in one shape ---------- */
  function norm(src, id, d) { d = d || {}; const o = { id, src, kind: src === 'px' ? 'px' : (d.kind === 'bundle' ? 'bundle' : 'pack'), sku: d.sku || '', amount: +d.amount || 0, status: d.status || 'pending',
      uid: d.uid || '', uname: d.name || '', createdAt: ms(d.createdAt), payRef: d.payRef || '', note: d.note || '', exp: ms(d.expiresAt), by: d.verifiedBy || '', at: ms(d.verifiedAt || d.paidAt),
      mode: src === 'px' ? (d.mode || 'manual') : (d.gw || 'manual'), item: d.item || '', got: src === 'px' ? true : !!d.got };
    o.ref = src === 'px' ? (d.adminRef || '') : (d.ref || ''); return o; }
  /* only orders made before this update can expire (the old QRIS window); WhatsApp orders wait for the admin */
  const stOf = o => !o ? 'pending' : (o.status === 'pending' && o.exp && nowT() > o.exp) ? 'expired' : o.status;
  const open1 = o => { const s = stOf(o); return s === 'pending' || s === 'review'; };
  const STL = { pending: ['Waiting for payment', 'Menunggu pembayaran', 'wait'], review: ['Waiting for admin confirmation', 'Menunggu konfirmasi admin', 'rev'], paid: ['Successful', 'Berhasil', 'ok'],
    failed: ['Rejected', 'Ditolak', 'bad'], cancelled: ['Cancelled', 'Dibatalkan', 'off'], expired: ['Expired', 'Kedaluwarsa', 'off'] };
  const chip = st => { const s = STL[st] || STL.pending; return `<span class="waSt ${s[2]}"><i></i>${E(TR(s[0], s[1]))}</span>`; };

  /* what is being bought: names (the WhatsApp message is always in Indonesian), art, kind */
  function prodOf(o, th) { const kind = o.kind, sku = o.sku;
    if (kind === 'px') { const it = PXI()[sku]; const nid = it ? it.nid + ' · ' + (it.ep ? 'Epic' : 'Basic') : (o.item || sku);
      return { name: it ? TR(it.full, nid) : (o.item || sku), nameId: nid, type: TR('Premium Shop item', 'Item Toko Premium'), art: it && SH().artHTML ? SH().artHTML(it.id, th ? (it.cat === 'pet' ? 2 : 1) : (it.cat === 'sword' ? 2 : it.cat === 'pet' ? 4 : 3), th ? 'th' : '') : '' }; }
    if (kind === 'bundle') { const b = CAT.bundles.find(x => x.id === sku); if (!b) return { name: sku, nameId: sku, type: TR('Premium bundle', 'Paket Premium'), art: '' };
      return { name: T2(b.n), nameId: b.n[1], type: TR('Premium bundle', 'Paket Premium'), art: M7.artHTML ? M7.artHTML(b.items[0], th ? 1 : 2, th ? 'xs' : '') : '', extra: `+${fmt(b.dia)} ${TR('diamonds', 'diamond')} · ${b.items.length} item` }; }
    const p = CAT.packs.find(x => x.id === sku), n = p ? (p.dia | 0) + (p.bonus | 0) : 0;
    return { name: `${fmt(n)} Diamond`, nameId: `${idNum(n)} Diamond`, type: TR('Diamond top up', 'Top Up Diamond'), art: `<span class="m7gem big">${DIA}</span>`, extra: p && p.bonus ? `${fmt(p.dia)} + ${fmt(p.bonus)} bonus` : '' }; }

  /* ---------- the WhatsApp message and link ---------- */
  function waText(o) { const p = prodOf(o);
    return [`Halo Admin ${CFG.admin}, saya ingin melakukan pembelian di DRAGON-SLAYER.`, '', `Username: ${clean(o.uname || uname(), 40)}`, `ID Pemain: ${clean(o.uid || (CLOUD.user && CLOUD.user.uid), 64)}`,
      `Produk: ${clean(p.nameId, 80)}`, `Harga: ${rpId(o.amount)}`, `ID Pesanan: ${clean(o.id, 40)}`, `Metode pembayaran: Manual`, '', `Mohon informasi pembayaran dan konfirmasi pesanan saya. Terima kasih.`].join('\n'); }
  const waUrl = t => 'https://wa.me/' + CFG.phone + (t ? '?text=' + encodeURIComponent(t) : '');
  const WAI = '<svg class="waI" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.2C9 3.2 3.3 8.8 3.3 15.7c0 2.3.6 4.5 1.8 6.4L3.2 28.8l6.9-1.8c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.6 12.7-12.6S23 3.2 16 3.2z" fill="#fff"/><path d="M12.1 9.6c-.3-.7-.6-.7-.9-.7h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.4s1.5 3.9 1.7 4.2c.2.3 2.9 4.6 7.1 6.2 3.5 1.4 4.2 1.1 5 1 .8-.1 2.4-1 2.8-1.9.3-.9.3-1.7.2-1.9-.1-.2-.4-.3-.8-.5l-2.8-1.4c-.4-.2-.7-.2-.9.2-.3.4-1.1 1.4-1.3 1.6-.2.3-.5.3-.9.1-.4-.2-1.8-.7-3.4-2.1-1.3-1.1-2.1-2.5-2.4-2.9-.2-.4 0-.7.2-.9l.6-.7c.2-.2.3-.4.4-.7.1-.3.1-.5 0-.7l-1.3-3.2z" fill="#1fa855"/></svg>';

  const WA = M7.wa = { cfg: CFG, o: null, mine: null, dons: null, adm: null, atab: 'cek', htab: 'ord', busy: 0, aload: 0, sent: {}, uname, prodOf, text: waText, url: waUrl, stOf, norm };

  const errMsg = e => { const c = String((e && e.code) || '');
    if (/permission-denied/.test(c)) return TR('The server refused this. Owner: publish the latest Firestore rules.', 'Server menolak permintaan ini. Pemilik game: pasang Firestore rules terbaru.');
    if (e && e.message && !c) return e.message;
    if (/unavailable|network|offline|deadline/.test(c)) return TR('No connection. Try again.', 'Tidak ada koneksi. Coba lagi.');
    return M7.errText(e); };
  const toast = (m, bad) => { try { UI.toast(TR('Purchase', 'Pembelian'), m); } catch (e) {} if (bad) sfx('err'); };
  const ready = () => { if (!CLOUD.user) { toast(TR('Sign in first. Purchases are tied to your account.', 'Login dulu. Pembelian terikat ke akunmu.'), 1); return false; }
    if (!CLOUD.db || !CLOUD.m) { toast(TR('Online features are not ready. Check the connection and try again.', 'Fitur online belum siap. Periksa koneksi lalu coba lagi.'), 1); return false; }
    if (!navigator.onLine) { toast(TR('No internet connection.', 'Tidak ada koneksi internet.'), 1); return false; } return true; };

  /* while a request runs, the buttons on screen are locked in place (no re-render, no flicker) */
  const lock = () => { try { for (const b of document.querySelectorAll('#ui .panel button, #ui .panel input')) b.disabled = true; } catch (e) {} };
  /* ---------- buying: an order, then the checkout page ---------- */
  WA.buy = async function (kind, sku) { if (WA.busy || !ready()) return; WA.busy = 1; lock();
    try { let o; if (kind === 'px') { const r = await SH().buy(sku); o = norm('px', r.id, r); }
      else { const d = await M7.call('m7TopupCreate', { kind: kind === 'bundle' ? 'bundle' : 'pack', sku }); o = norm('m7', d.order.id, d.order); }
      if (!o.uid) o.uid = CLOUD.user.uid; if (!o.uname) o.uname = uname(); WA.o = o; WA.busy = 0; page(); sfx('ui'); }
    catch (e) { console.warn('[WA] buy', e); WA.busy = 0; toast(errMsg(e), 1); try { UI.rerender(); } catch (er) {} } };
  WA.open = function (src, id) { src = src === 'px' ? 'px' : 'm7'; const c = (WA.mine || []).find(x => x.id === id && x.src === src) || (src === 'px' && (SH().hist || []).find(x => x.id === id));
    WA.o = c ? (c.src ? c : norm('px', c.id, c)) : { id, src, kind: src === 'px' ? 'px' : 'pack', sku: '', amount: 0, status: 'pending', loading: 1 }; page(); fetch1(src, id); };
  function page() { if (UI.cur === 'waorder') UI.rerender(); else UI.go('waorder'); }
  async function fetch1(src, id) { try { const s = await fm().getDoc(fm().doc(fdb(), COL[src], id)); if (s.exists() && WA.o && WA.o.id === id) { WA.o = norm(src, id, s.data()); UI.refreshIf('waorder'); } } catch (e) {} }

  /* while the checkout page is open: the order document, live */
  let wUn = null, wId = '';
  function watch(on) { const o = WA.o; if (on && o && wUn && wId === o.src + o.id) return; if (wUn) { try { wUn(); } catch (e) {} wUn = null; wId = ''; }
    if (!on || !o || !o.id || !CLOUD.db || !CLOUD.m || !CLOUD.m.onSnapshot) return; const id = o.id, src = o.src;
    try { wUn = fm().onSnapshot(fm().doc(fdb(), COL[src], id), s => { if (!s.exists() || !WA.o || WA.o.id !== id || (s.metadata && s.metadata.hasPendingWrites)) return; const was = WA.o.status, n = norm(src, id, s.data()); WA.o = n;
        if (was !== n.status || WA.o.loading) { if (n.status === 'paid') { try { if (src === 'px') SH().fetchGrants(true); else if (M7.free) M7.free.claimGot(id); } catch (e) {} }
          if (n.status === 'failed') sfx('err'); UI.refreshIf('waorder'); } }, () => {}); wId = src + id; } catch (e) {} }

  /* ---------- checkout page ---------- */
  UI.S.waorder = function () { const o = WA.o; if (!o) return UI.S.watx.call(this); const st = stOf(o), p = prodOf(o), other = !!(o.uid && CLOUD.user && CLOUD.user.uid !== o.uid), sent = WA.sent[o.id];
    const uid = o.uid || (CLOUD.user && CLOUD.user.uid) || '-', un = o.uname || uname(), link = waUrl(waText(Object.assign({}, o, { uid, uname: un })));
    const steps = [TR('Tap the green button. WhatsApp opens with your order already written.', 'Tekan tombol hijau. WhatsApp terbuka dengan pesan pesananmu yang sudah terisi.'),
      TR('Send the message. Admin ' + CFG.admin + ' replies with how to pay.', 'Kirim pesannya. Admin ' + CFG.admin + ' membalas dengan cara pembayaran.'),
      TR('Pay exactly ', 'Bayar tepat ') + rp(o.amount) + TR(', the way the admin says.', ' sesuai petunjuk admin.'),
      TR('Tap "I have paid" and wait. Your item or diamonds arrive by themselves once the admin confirms.', 'Tekan "Saya sudah bayar" lalu tunggu. Item atau diamond masuk sendiri setelah admin mengonfirmasi.')];
    const btn = `<a class="waBtn${lowGfx() || st !== 'pending' ? '' : ' pulse'}" href="${E(link)}" target="_blank" rel="noopener noreferrer" data-a="wasent:${E(o.id)}">${WAI}<span>${E(TR('CONTACT ADMIN ON WHATSAPP', 'HUBUNGI ADMIN VIA WHATSAPP'))}</span></a>
      <p class="waNum">Admin ${E(CFG.admin)} · ${E(CFG.local)} <button class="m7mini" data-a="wacopy:num">${E(TR('Copy number', 'Salin nomor'))}</button><button class="m7mini" data-a="wacopy:msg">${E(TR('Copy message', 'Salin pesan'))}</button></p>`;
    let act = '', msg = '';
    if (o.loading) msg = `<p class="hint">${E(TR('Loading…', 'Memuat…'))}</p>`;
    else if (st === 'pending') { act = btn + (sent ? `<p class="waHint">${E(TR('Message sent? After paying the way the admin says, tap "I have paid".', 'Pesan sudah terkirim? Setelah membayar sesuai petunjuk admin, tekan "Saya sudah bayar".'))}</p>` : '') +
        `<label class="waF">${E(TR('Sender name or reference no. (optional)', 'Nama pengirim atau no. referensi (opsional)'))}<input id="waRef" maxlength="40" autocomplete="off" placeholder="${E(TR('e.g. DANA a/n Budi', 'mis. DANA a/n Budi'))}"></label>
        <div class="row"><button class="pri" data-a="wapaid" ${WA.busy ? 'disabled' : ''}>${E(TR('I HAVE PAID', 'SAYA SUDAH BAYAR'))}</button><button data-a="wacancel" ${WA.busy ? 'disabled' : ''}>${E(TR('Cancel order', 'Batalkan pesanan'))}</button></div>`; }
    else if (st === 'review') { msg = `<p class="waBig">${E(TR('Thank you. The admin is checking your payment.', 'Terima kasih. Admin sedang mengecek pembayaranmu.'))}</p><p class="hint">${E(TR('You can keep playing. The item or diamonds arrive by themselves and a notice appears once the admin confirms.', 'Kamu boleh lanjut bermain. Item atau diamond masuk sendiri dan muncul pemberitahuan setelah admin mengonfirmasi.'))}${o.payRef ? ' Ref: ' + E(o.payRef) : ''}</p>`; act = btn + `<div class="row"><button data-a="wacheck">${E(TR('Check status', 'Cek status'))}</button></div>`; }
    else if (st === 'paid') { msg = `<p class="waBig ok">✓ ${E(o.src === 'px' || o.got ? TR('Payment confirmed by the admin. It is in your account.', 'Pembayaran dikonfirmasi admin. Sudah masuk ke akunmu.') : TR('Payment confirmed by the admin. Adding it to your account…', 'Pembayaran dikonfirmasi admin. Sedang ditambahkan ke akunmu…'))}</p>`;
      act = o.src === 'px' && PXI()[o.sku] ? `<div class="row"><button class="pri" data-a="pxitem:${E(o.sku)}">${E(TR('Equip it', 'Pakai sekarang'))}</button></div>` : o.kind === 'pack' ? `<div class="row"><button class="pri" data-a="m7gacha:std">${E(TR('Open Gacha', 'Buka Gacha'))}</button></div>` : ''; }
    else if (st === 'failed') { msg = `<p class="waBig bad">${E(TR('This order was rejected by the admin.', 'Pesanan ini ditolak admin.'))}${o.note ? ' ' + E(o.note) : ''}</p><p class="hint">${E(TR('Nothing was added. If you already paid, contact the admin with the order ID.', 'Tidak ada yang ditambahkan. Jika kamu sudah membayar, hubungi admin dengan ID pesanan.'))}</p>`; act = btn; }
    else { msg = `<p class="waBig">${E(TR('This order is closed.', 'Pesanan ini sudah ditutup.'))}</p>`; act = o.sku ? `<div class="row"><button class="pri" data-a="wabuy:${o.kind === 'px' ? 'px' : o.kind}:${E(o.sku)}">${E(TR('Order again', 'Pesan lagi'))}</button></div>` : ''; }
    return `<div class="panel wide m7p waP"><div class="bar"><h2 class="h2i">${ico('gem', 'hi')}${E(TR('MANUAL PURCHASE', 'PEMBELIAN MANUAL'))}</h2>${chip(st)}</div>
    <div class="waTop"><section class="waCard waProd"><span class="waArt">${p.art}</span><div class="waPi"><small class="waKind">${E(p.type)}</small><b class="waName">${E(p.name)}</b>${p.extra ? `<small class="hint">${E(p.extra)}</small>` : ''}<span class="waPrice">${rp(o.amount)}</span></div></section>
    <section class="waCard"><dl class="waDl"><dt>Username</dt><dd>${E(un)}</dd><dt>${E(TR('Player ID', 'ID Pemain'))}</dt><dd><code>${E(uid)}</code> <button class="m7mini" data-a="wacopy:uid">${E(TR('copy', 'salin'))}</button></dd>
      <dt>${E(TR('Order ID', 'ID Pesanan'))}</dt><dd><code>${E(o.id)}</code> <button class="m7mini" data-a="wacopy:oid">${E(TR('copy', 'salin'))}</button></dd><dt>${E(TR('Created', 'Dibuat'))}</dt><dd>${when(o.createdAt)}</dd><dt>${E(TR('Payment', 'Pembayaran'))}</dt><dd>${E(TR('Manual via WhatsApp admin', 'Manual via WhatsApp admin'))}</dd></dl></section></div>
    <div class="waTop"><section class="waCard waSteps"><h3>${E(TR('How to pay', 'Cara bayar'))}</h3><ol>${steps.map(s => `<li>${E(s)}</li>`).join('')}</ol><p class="waSafe">${E(TR('The admin never asks for your password or OTP code. Items are given only after the admin confirms the payment.', 'Admin tidak pernah meminta password atau kode OTP. Item hanya diberikan setelah admin mengonfirmasi pembayaran.'))}</p></section>
    <section class="waCard waAct">${msg}${act}</section></div>${!other ? '' : `<p class="hint m7warn">${E(TR('This order belongs to another account.', 'Pesanan ini milik akun lain.'))}</p>`}
    <div class="row end"><button data-a="watx">${E(TR('My transactions', 'Riwayat transaksi'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };

  UIX.wabuy = function (kind, sku) { WA.buy(kind, sku); };
  UIX.waopen = function (src, id) { WA.open(src, id); };
  UIX.wasent = function (id) { WA.sent[id] = Date.now(); setTimeout(() => UI.refreshIf('waorder'), 400); };
  UIX.wacheck = async function () { const o = WA.o; if (!o || WA.busy) return; WA.busy = 1; lock();
    try { if (o.src === 'px') { const n = await SH().check(o.id); if (n) WA.o = norm('px', n.id, n); } else { const d = await M7.call('m7TopupCheck', { id: o.id }); if (d && d.order) WA.o = norm('m7', d.order.id, d.order); }
      const s = STL[stOf(WA.o)] || STL.pending; toast(TR(s[0], s[1])); } catch (e) { toast(errMsg(e), 1); } WA.busy = 0; UI.refreshIf('waorder'); };
  UIX.wapaid = async function () { const o = WA.o; if (!o || WA.busy) return; const ref = clean(val('waRef'), 40).replace(/[^\w\-.,/ ]/g, ''); WA.busy = 1; lock();
    try { if (o.src === 'px') { const n = await SH().claim(o.id, ref); if (n) WA.o = norm('px', n.id, n); } else { const d = await M7.call('m7TopupClaim', { id: o.id, ref }); if (d && d.order) WA.o = norm('m7', d.order.id, d.order); }
      toast(TR('Waiting for admin confirmation.', 'Menunggu konfirmasi admin.')); sfx('check'); } catch (e) { toast(errMsg(e), 1); } WA.busy = 0; UI.refreshIf('waorder'); };
  UIX.wacancel = function () { const o = WA.o; if (!o) return;
    M7.ask(TR('Cancel this order?', 'Batalkan pesanan ini?'), E(TR('Do not cancel if you have already paid: contact the admin instead.', 'Jangan batalkan jika kamu sudah membayar: hubungi admin saja.')), TR('Cancel order', 'Batalkan'), async () => { WA.busy = 1;
      try { if (o.src === 'px') { const n = await SH().cancel(o.id); if (n) WA.o = norm('px', n.id, n); } else { const d = await M7.call('m7TopupCancel', { id: o.id }); if (d && d.order) WA.o = norm('m7', d.order.id, d.order); } }
      catch (e) { toast(errMsg(e), 1); } WA.busy = 0; UI.refreshIf('waorder'); }, 1); };
  function copy(t, label) { const done = () => UI.toast(TR('Copied', 'Disalin'), label || t);
    const old = () => { try { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (ok) done(); else UI.toast(label || '', t); } catch (e) { UI.toast(label || '', t); } };
    try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, old); else old(); } catch (e) { old(); } }
  UIX.wacopy = function (k, v) { const o = WA.o || {};
    if (k === 'num') copy(CFG.local, 'WhatsApp ' + CFG.local); else if (k === 'msg') copy(waText(Object.assign({}, o, { uid: o.uid || (CLOUD.user && CLOUD.user.uid), uname: o.uname || uname() })), TR('WhatsApp message', 'Pesan WhatsApp'));
    else if (k === 'uid') copy(o.uid || (CLOUD.user && CLOUD.user.uid) || '', TR('Player ID', 'ID Pemain')); else if (k === 'oid') copy(o.id || '', TR('Order ID', 'ID Pesanan')); else if (k === 'v') copy(String(v || ''), String(v || '')); };

  /* ---------- my transactions (both shops) and my donation confirmations ---------- */
  async function loadMine() { const u = CLOUD.user; if (!u || !CLOUD.db || !CLOUD.m) { WA.mine = []; WA.dons = []; UI.refreshIf('watx'); return; } const uid = u.uid, m = fm(), db = fdb();
    const r = await Promise.allSettled([SH().myOrders(), m.getDocs(m.query(m.collection(db, 'm7_orders'), m.where('uid', '==', uid))), m.getDocs(m.query(m.collection(db, 'donations'), m.where('uid', '==', uid)))]);
    if (!CLOUD.user || CLOUD.user.uid !== uid) return; const L = [], D = [];
    if (r[0].status === 'fulfilled') for (const x of r[0].value || []) L.push(norm('px', x.id, x));
    if (r[1].status === 'fulfilled') r[1].value.forEach(s => L.push(norm('m7', s.id, s.data())));
    if (r[2].status === 'fulfilled') r[2].value.forEach(s => D.push(Object.assign({ id: s.id }, s.data())));
    L.sort((a, b) => b.createdAt - a.createdAt); D.sort((a, b) => ms(b.createdAt) - ms(a.createdAt)); WA.mine = L; WA.dons = D;
    WA.mineErr = r.some(x => x.status === 'rejected') ? errMsg(r.find(x => x.status === 'rejected').reason) : ''; donThanks(D); UI.refreshIf('watx'); UI.refreshIf('wadon'); }
  WA.loadMine = loadMine;
  const ordRow = o => { const p = prodOf(o, 1), st = stOf(o); return `<li class="waRow s-${E(st)}"><span class="waTh">${p.art}</span><div class="tx"><b>${E(p.name)} · ${rp(o.amount)}</b><small>${when(o.createdAt)} · <code>${E(o.id)}</code></small>${chip(st)}${st === 'failed' && o.note ? `<small class="hint">${E(o.note)}</small>` : ''}</div><div class="acts"><button class="${open1(o) ? 'pri' : ''} m7mini" data-a="waopen:${o.src}:${E(o.id)}">${E(open1(o) ? TR('Open', 'Buka') : TR('Details', 'Detail'))}</button></div></li>`; };
  const donRow = d => `<li class="waRow"><span class="waTh">♥</span><div class="tx"><b>${E(TR('Donation', 'Donasi'))} · ${rp(d.amount)}</b><small>${when(d.createdAt)} · <code>${E(d.id)}</code>${d.msg ? ' · ' + E(d.msg) : ''}</small>${chip(d.status)}</div></li>`;
  UI.S.watx = function () { const L = WA.mine, D = WA.dons, t = WA.htab;
    const body = !CLOUD.user ? `<p class="hint">${E(TR('Sign in to see your transactions.', 'Login untuk melihat transaksimu.'))}</p>` : L == null ? `<p class="hint">${E(TR('Loading…', 'Memuat…'))}</p>`
      : t === 'don' ? (D.length ? `<ul class="waList">${D.map(donRow).join('')}</ul>` : `<p class="hint">${E(TR('No donation confirmations yet.', 'Belum ada konfirmasi donasi.'))}</p>`)
      : (L.length ? `<ul class="waList">${L.map(ordRow).join('')}</ul>` : `<p class="hint">${E(TR('No purchases yet.', 'Belum ada pembelian.'))}</p>`);
    return `<div class="panel wide m7p waP"><div class="bar"><h2 class="h2i">${ico('scroll', 'hi')}${E(TR('My transactions', 'Riwayat transaksi'))}</h2></div>
    <div class="m7tabs2"><button class="seg ${t !== 'don' ? 'on' : ''}" data-a="watx:ord">${E(TR('Purchases', 'Pembelian'))}</button><button class="seg ${t === 'don' ? 'on' : ''}" data-a="watx:don">${E(TR('Donations', 'Donasi'))}</button></div>
    <p class="hint">${E(TR('Player ID', 'ID Pemain'))}: <code>${E((CLOUD.user && CLOUD.user.uid) || '-')}</code> · ${E(TR('Status: Waiting for payment → Waiting for admin confirmation → Successful or Rejected.', 'Status: Menunggu pembayaran → Menunggu konfirmasi admin → Berhasil atau Ditolak.'))}</p>${WA.mineErr ? `<p class="hint m7warn">${E(WA.mineErr)}</p>` : ''}${body}
    <div class="row end">${isAdm() ? `<button class="pri" data-a="waadmin">${E(TR('Admin panel', 'Panel admin'))}</button>` : ''}<button data-a="watx:${t}">${E(TR('Refresh', 'Muat ulang'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
  UIX.watx = function (tab) { if (tab) WA.htab = tab === 'don' ? 'don' : 'ord'; if (this.cur === 'watx') this.rerender(); else this.go('watx'); loadMine(); };

  /* ---------- admin panel: every order from both shops, and donations ---------- */
  async function loadAdmin() { if (!isAdm() || !CLOUD.db) return; WA.aload = 1; UI.refreshIf('waadmin'); const m = fm(), db = fdb();
    const q = (c, n) => m.getDocs(m.query(m.collection(db, c), m.orderBy('createdAt', 'desc'), m.limit(n)));
    const r = await Promise.allSettled([q('shop_orders', 300), q('m7_orders', 300), q('donations', 200)]); const L = [], D = [], err = [];
    if (r[0].status === 'fulfilled') r[0].value.forEach(s => L.push(norm('px', s.id, s.data()))); else err.push('shop_orders: ' + errMsg(r[0].reason));
    if (r[1].status === 'fulfilled') r[1].value.forEach(s => L.push(norm('m7', s.id, s.data()))); else err.push('m7_orders: ' + errMsg(r[1].reason));
    if (r[2].status === 'fulfilled') r[2].value.forEach(s => D.push(Object.assign({ id: s.id }, s.data()))); else err.push('donations: ' + errMsg(r[2].reason));
    L.sort((a, b) => b.createdAt - a.createdAt); WA.adm = { L, D, err, t: Date.now() }; WA.aload = 0; UI.refreshIf('waadmin'); }
  WA.loadAdmin = loadAdmin;
  const dupOf = (o, L) => (L || []).find(x => x !== o && x.id !== o.id && x.src === o.src && x.uid === o.uid && x.sku === o.sku && x.status === 'paid' && (o.src === 'px' || o.kind === 'bundle'));
  const day = t => { const d = new Date(t + 7 * 3600e3); return d.getUTCFullYear() + '-' + d.getUTCMonth() + '-' + d.getUTCDate(); };
  UI.S.waadmin = function () { const back = `<div class="row end"><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div>`;
    if (!isAdm()) return `<div class="panel wide m7p waP"><div class="bar"><h2 class="h2i">${ico('lock', 'hi')}Admin</h2></div><p class="hint">${E(TR('This account is not an administrator.', 'Akun ini bukan administrator.'))}</p>${back}</div>`;
    const A = WA.adm, t = WA.atab, today = day(nowT());
    let body = '', k = '';
    if (!A) body = `<p class="hint">${E(TR('Loading…', 'Memuat…'))}</p>`;
    else { const L = A.L, paid = L.filter(o => o.status === 'paid'), sum = a => a.reduce((s, o) => s + o.amount, 0), cek = L.filter(open1), dcek = A.D.filter(d => d.status === 'review');
      k = `<div class="waKpis"><div class="waKpi wait"><b>${cek.length}</b><small>${E(TR('To check', 'Perlu dicek'))}</small></div><div class="waKpi ok"><b>${rp(sum(paid.filter(o => day(o.at || o.createdAt) === today)))}</b><small>${E(TR('Paid today', 'Berhasil hari ini'))}</small></div><div class="waKpi gold"><b>${rp(sum(paid))}</b><small>${E(TR('Paid (latest orders)', 'Berhasil (pesanan terbaru)'))}</small></div><div class="waKpi rev"><b>${dcek.length}</b><small>${E(TR('Donations to check', 'Donasi perlu dicek'))}</small></div></div>`;
      if (t === 'don') body = A.D.length ? `<ul class="waList">${A.D.map(d => `<li class="waRow"><span class="waTh">♥</span><div class="tx"><b>${rp(d.amount)} · ${E(d.name || '?')}</b><small>${when(d.createdAt)} · <code>${E(d.id)}</code> · ${E(TR('Player ID', 'ID Pemain'))} <code>${E(d.uid)}</code></small>${d.msg ? `<small>“${E(d.msg)}”</small>` : ''}${chip(d.status)}${d.verifiedBy ? `<small class="hint">${E(TR('checked', 'dicek'))} ${when(d.verifiedAt)}</small>` : ''}</div><div class="acts">${d.status === 'review' ? `<button class="pri m7mini" data-a="wadok:${E(d.id)}">${E(TR('Received', 'Diterima'))}</button><button class="danger m7mini" data-a="wadno:${E(d.id)}">${E(TR('Not found', 'Tidak ada'))}</button>` : ''}</div></li>`).join('')}</ul>` : `<p class="hint">${E(TR('No donation confirmations.', 'Belum ada konfirmasi donasi.'))}</p>`;
      else { const F = t === 'ok' ? L.filter(o => o.status === 'paid') : t === 'no' ? L.filter(o => !open1(o) && o.status !== 'paid') : t === 'all' ? L : cek;
        body = F.length ? `<ul class="waList">${F.map(o => { const p = prodOf(o, 1), st = stOf(o), dup = open1(o) && dupOf(o, L);
          return `<li class="waRow s-${E(st)}"><span class="waTh">${p.art}</span><div class="tx"><b>${E(p.name)} · ${rp(o.amount)}</b><small>${when(o.createdAt)} · <code>${E(o.id)}</code> · ${E(o.src === 'px' ? TR('Premium Shop', 'Toko Premium') : p.type)}</small>
          <small>Username <b>${E(o.uname || '?')}</b> · ${E(TR('Player ID', 'ID Pemain'))} <code>${E(o.uid)}</code> <button class="m7mini" data-a="wacopy:v:${E(o.uid)}">${E(TR('copy', 'salin'))}</button></small>${o.payRef ? `<small>${E(TR('Player note', 'Catatan pemain'))}: <b>${E(o.payRef)}</b></small>` : ''}
          ${chip(st)}${o.by ? `<small class="hint">${E(o.status === 'paid' ? TR('confirmed', 'dikonfirmasi') : TR('checked', 'dicek'))} ${when(o.at)}${o.ref ? ' · ref ' + E(o.ref) : ''}${o.note ? ' · ' + E(o.note) : ''}${o.src === 'm7' && o.status === 'paid' ? ' · ' + E(o.got ? TR('received by the player', 'sudah diterima pemain') : TR('waiting for the player to open the game', 'menunggu pemain membuka game')) : ''}</small>` : ''}${o.mode !== 'wa' ? `<small class="hint">${E(TR('old order (before WhatsApp)', 'pesanan lama (sebelum WhatsApp)'))}</small>` : ''}
          ${dup ? `<small class="m7warn">${E(o.src === 'px' ? TR('This player already owns this item. Reject this order and refund.', 'Pemain ini sudah memiliki item ini. Tolak pesanan ini dan kembalikan uangnya.') : TR('This player already bought this bundle. Reject this order and refund.', 'Pemain ini sudah membeli paket ini. Tolak pesanan ini dan kembalikan uangnya.'))}</small>` : ''}</div>
          <div class="acts">${open1(o) || o.status === 'failed' || o.status === 'cancelled' || st === 'expired' ? `${dup ? '' : `<button class="pri m7mini" data-a="waok:${o.src}:${E(o.id)}">${E(TR('Confirm & give', 'Konfirmasi & berikan'))}</button>`}${o.status !== 'failed' ? `<button class="danger m7mini" data-a="wano:${o.src}:${E(o.id)}">${E(TR('Reject', 'Tolak'))}</button>` : ''}` : ''}</div></li>`; }).join('')}</ul>` : `<p class="hint">${E(TR('Nothing in this list.', 'Tidak ada di daftar ini.'))}</p>`; }
      if (A.err.length) body = `<p class="hint m7warn">${E(A.err.join(' · '))}</p>` + body; }
    const tabs = [['cek', TR('To check', 'Perlu dicek')], ['ok', TR('Successful', 'Berhasil')], ['no', TR('Rejected / closed', 'Ditolak / ditutup')], ['all', TR('All', 'Semua')], ['don', TR('Donations', 'Donasi')]];
    return `<div class="panel wide m7p waP waA"><div class="bar"><h2 class="h2i">${ico('crown', 'hi')}${E(TR('ADMIN · WHATSAPP ORDERS', 'ADMIN · PESANAN WHATSAPP'))}</h2></div>${k}
    <div class="m7tabs2">${tabs.map(x => `<button class="seg ${t === x[0] ? 'on' : ''}" data-a="waafil:${x[0]}">${E(x[1])}</button>`).join('')}</div>
    <p class="hint">${E(TR('Confirm only after the exact amount is really in your account. A confirmed order cannot be confirmed again, and each reference number works once.', 'Konfirmasi hanya setelah nominal yang sama persis benar-benar masuk ke rekening/e-wallet admin. Pesanan yang sudah dikonfirmasi tidak bisa dikonfirmasi lagi, dan tiap nomor referensi hanya bisa dipakai sekali.'))}</p>
    <div class="waAbody">${WA.aload && A ? `<p class="hint">${E(TR('Refreshing…', 'Memuat ulang…'))}</p>` : ''}${body}</div>
    <div class="row end"><button data-a="waadmin:${t}:re">${E(TR('Refresh', 'Muat ulang'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
  UIX.waadmin = function (tab, re) { if (tab) WA.atab = tab; if (this.cur === 'waadmin') this.rerender(); else this.go('waadmin'); if (isAdm() && (re || !WA.adm || Date.now() - WA.adm.t > 30000)) loadAdmin(); };
  UIX.waafil = function (t) { WA.atab = t; this.rerender(); };
  const findA = (src, id) => ((WA.adm && WA.adm.L) || []).find(o => o.id === id && o.src === src);

  /* one transaction: the order becomes paid (only if it is not paid yet), the reference is locked,
     the Premium Shop grant is written, and the action is logged. The rules check the same things. */
  WA.approve = async function (o, ref) { if (!isAdm()) throw { message: TR('Not an administrator.', 'Bukan administrator.') };
    const m = fm(), db = fdb(), me = CLOUD.user.uid, src = o.src === 'px' ? 'px' : 'm7', oref = m.doc(db, COL[src], o.id);
    ref = String(ref || '').toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, 40);
    if (ref && ref.length < 4) throw { message: TR('A reference number needs at least 4 letters or digits (or leave it empty).', 'Nomor referensi minimal 4 huruf/angka (atau kosongkan).') };
    if (src === 'px' || o.kind === 'bundle') { const s = await m.getDocs(m.query(m.collection(db, COL[src]), m.where('uid', '==', o.uid))); let dup = null; s.forEach(x => { const d = x.data(); if (x.id !== o.id && d.sku === o.sku && d.status === 'paid') dup = x.id; });
      if (dup) throw { message: (src === 'px' ? TR('This player already owns this item (order ', 'Pemain ini sudah memiliki item ini (pesanan ') : TR('This player already bought this bundle (order ', 'Pemain ini sudah membeli paket ini (pesanan ')) + dup + '). ' + TR('Reject this order and refund.', 'Tolak pesanan ini dan kembalikan uangnya.') }; }
    await m.runTransaction(db, async tx => { const s = await tx.get(oref); if (!s.exists()) throw { message: TR('Order not found.', 'Pesanan tidak ditemukan.') }; const d = s.data();
      { const want = priceOf(src, d); if (want > 0 && (d.amount | 0) !== want) throw { message: TR('The order amount (', 'Nominal pesanan (') + rpId(d.amount) + TR(') is not the catalogue price (', ') tidak sama dengan harga katalog (') + rpId(want) + TR('). Reject it and ask the player to order again.', '). Tolak pesanan ini dan minta pemain memesan ulang.') }; }
      if (d.status === 'paid') throw { message: TR('This order was already confirmed. Nothing is given twice.', 'Pesanan ini sudah dikonfirmasi sebelumnya. Tidak ada yang diberikan dua kali.') };
      if (ref) { const r1 = await tx.get(m.doc(db, 'shop_refs', ref)), r2 = await tx.get(m.doc(db, 'm7_refs', ref)); if (r1.exists() || r2.exists()) throw { message: TR('This reference number was already used for order ', 'Nomor referensi ini sudah dipakai untuk pesanan ') + (((r1.exists() ? r1 : r2).data() || {}).orderId || '?') }; }
      if (src === 'px') { const g = await tx.get(m.doc(db, 'shop_grants', o.id)); if (g.exists()) throw { message: TR('The item for this order was already given.', 'Item untuk pesanan ini sudah pernah diberikan.') };
        tx.update(oref, { status: 'paid', paidAmount: d.amount, adminRef: ref, verifiedBy: me, verifiedAt: m.serverTimestamp(), via: 'wa' });
        tx.set(m.doc(db, 'shop_grants', o.id), { uid: d.uid, sku: d.sku, orderId: o.id, amount: d.amount, by: me, via: 'wa', at: m.serverTimestamp() });
        if (ref) tx.set(m.doc(db, 'shop_refs', ref), { orderId: o.id, by: me, at: m.serverTimestamp() }); }
      else { const t = Date.now(); tx.update(oref, { status: 'paid', paidAt: t, verifiedAt: t, verifiedBy: me, via: 'wa', ref }); if (ref) tx.set(m.doc(db, 'm7_refs', ref), { orderId: o.id, by: me, at: t }); }
      tx.set(m.doc(db, 'admin_log', auditId(tx, m, db, me)), { by: me, byName: clean(CLOUD.user.displayName || '', 40), act: 'wa-approve', target: o.id, info: clean(`${d.name || ''} ${d.uid} ${d.kind || 'px'} ${d.sku} ${rpId(d.amount)}${ref ? ' ref ' + ref : ''}`, 300), at: m.serverTimestamp() }); }); };
  WA.reject = async function (o, why) { if (!isAdm()) throw { message: TR('Not an administrator.', 'Bukan administrator.') }; const m = fm(), db = fdb(), me = CLOUD.user.uid, src = o.src === 'px' ? 'px' : 'm7', oref = m.doc(db, COL[src], o.id);
    why = clean(why || TR('Payment not found.', 'Pembayaran tidak ditemukan.'), 120);
    await m.runTransaction(db, async tx => { const s = await tx.get(oref); if (!s.exists()) throw { message: TR('Order not found.', 'Pesanan tidak ditemukan.') }; const d = s.data();
      if (d.status === 'paid') throw { message: TR('Already confirmed: a paid order cannot be rejected.', 'Sudah dikonfirmasi: pesanan yang berhasil tidak bisa ditolak.') };
      tx.update(oref, { status: 'failed', note: why, verifiedBy: me, verifiedAt: src === 'px' ? m.serverTimestamp() : Date.now() });
      tx.set(m.doc(db, 'admin_log', auditId(tx, m, db, me)), { by: me, byName: clean(CLOUD.user.displayName || '', 40), act: 'wa-reject', target: o.id, info: clean(`${d.name || ''} ${d.uid} ${d.sku} ${rpId(d.amount)} · ${why}`, 300), at: m.serverTimestamp() }); }); };
  let abusy = 0;
  const adminDo = async (f, ok) => { if (abusy) return; abusy = 1; try { await f(); UI.toast('Admin', ok); sfx('check'); } catch (e) { console.warn('[WA] admin', e); UI.toast('Admin', errMsg(e)); sfx('err'); } abusy = 0; await loadAdmin(); };
  UIX.waok = function (src, id) { const o = findA(src, id); if (!o) return; const p = prodOf(o);
    M7.ask(TR('Confirm payment and give?', 'Konfirmasi pembayaran dan berikan?'), `<b>${E(p.name)}</b> · ${rp(o.amount)}<br>${E(o.uname || '?')} · <code>${E(o.uid)}</code><br><small>${E(TR('Only if exactly this amount is already in your account. The player gets it right away.', 'Hanya jika nominal persis ini sudah masuk ke rekening/e-wallet admin. Pemain langsung menerimanya.'))}</small><br><input id="waAref" maxlength="40" autocomplete="off" placeholder="${E(TR('Payment reference no. (optional, single use)', 'No. referensi pembayaran (opsional, sekali pakai)'))}">`,
      TR('Yes, confirm', 'Ya, konfirmasi'), v => adminDo(() => WA.approve(o, (v && v.waAref) || ''), TR('Confirmed. The player receives it.', 'Dikonfirmasi. Pemain menerimanya.'))); };
  UIX.wano = function (src, id) { const o = findA(src, id); if (!o) return;
    M7.ask(TR('Reject this order?', 'Tolak pesanan ini?'), `<code>${E(o.id)}</code> · ${rp(o.amount)}<br><input id="waAwhy" maxlength="120" autocomplete="off" value="${E(TR('Payment not found.', 'Pembayaran tidak ditemukan.'))}">`, TR('Reject', 'Tolak'),
      v => adminDo(() => WA.reject(o, (v && v.waAwhy) || ''), TR('Order rejected.', 'Pesanan ditolak.')), 1); };

  /* ---------- donations: QRIS stays; the confirmation is checked by hand ---------- */
  WA.donDecide = async function (id, ok) { if (!isAdm()) throw { message: TR('Not an administrator.', 'Bukan administrator.') }; const m = fm(), db = fdb(), me = CLOUD.user.uid, r = m.doc(db, 'donations', id);
    await m.runTransaction(db, async tx => { const s = await tx.get(r); if (!s.exists()) throw { message: '?' }; const d = s.data(); if (d.status !== 'review') throw { message: TR('Already checked.', 'Sudah dicek.') };
      tx.update(r, { status: ok ? 'paid' : 'failed', verifiedBy: me, verifiedAt: Date.now() });
      tx.set(m.doc(db, 'admin_log', auditId(tx, m, db, me)), { by: me, byName: clean(CLOUD.user.displayName || '', 40), act: ok ? 'don-ok' : 'don-no', target: id, info: clean(`${d.name || ''} ${d.uid} ${rpId(d.amount)}`, 300), at: m.serverTimestamp() }); }); };
  UIX.wadok = function (id) { M7.ask(TR('Donation received?', 'Donasi sudah masuk?'), E(TR('Confirm only if the money is really in your account.', 'Konfirmasi hanya jika uangnya benar-benar sudah masuk.')), TR('Received', 'Diterima'), () => adminDo(() => WA.donDecide(id, true), TR('Donation confirmed.', 'Donasi dikonfirmasi.'))); };
  UIX.wadno = function (id) { M7.ask(TR('Mark as not found?', 'Tandai tidak ditemukan?'), E(TR('The player sees that the donation was not found.', 'Pemain akan melihat donasinya tidak ditemukan.')), TR('Not found', 'Tidak ada'), () => adminDo(() => WA.donDecide(id, false), 'OK'), 1); };
  const DON = { amt: 25000, sending: 0 };
  WA.donSend = async function (amount, msg) { if (!CLOUD.user || !CLOUD.db) throw { code: 'login' }; amount = Math.round(+amount || 0);
    if (!(amount >= 1000 && amount <= 10000000)) throw { message: TR('Enter between Rp1.000 and Rp10.000.000.', 'Masukkan antara Rp1.000 dan Rp10.000.000.') };
    const open = (WA.dons || []).filter(d => d.status === 'review').length; if (open >= 3) throw { message: TR('Wait until the admin checks your earlier confirmations.', 'Tunggu admin mengecek konfirmasi sebelumnya dulu.') };
    const m = fm(), id = newId('DN'), d = { uid: CLOUD.user.uid, name: uname(), amount, msg: clean(msg, 120), status: 'review', createdAt: Math.round(nowT()) };
    await m.setDoc(m.doc(fdb(), 'donations', id), d); (WA.dons = WA.dons || []).unshift(Object.assign({ id }, d)); return id; };
  /* the support screen calls these two (see the hooks in its main and thank-you views) */
  window.DSDON = {
    main: () => `<button class="donLink" data-a="wadon">${E(TR('Donation confirmation & history', 'Konfirmasi & riwayat donasi'))}</button>`,
    thanks: amt => { DON.amt = Math.round(+amt) || DON.amt; return `<button class="donGo" data-a="wadon:${Math.round(+amt) || ''}">${E(TR('Confirm my donation to the admin', 'Konfirmasi donasi ke admin'))}</button>`; } };
  UI.S.wadon = function () { const D = WA.dons; const mine = D == null ? `<p class="hint">${E(TR('Loading…', 'Memuat…'))}</p>` : D.length ? `<ul class="waList">${D.slice(0, 8).map(donRow).join('')}</ul>` : `<p class="hint">${E(TR('No confirmations yet.', 'Belum ada konfirmasi.'))}</p>`;
    const form = !CLOUD.user ? `<p class="hint m7warn">${E(TR('Sign in to send a confirmation. Donating itself works without signing in.', 'Login untuk mengirim konfirmasi. Berdonasi sendiri tetap bisa tanpa login.'))}</p><div class="row"><button data-a="acct">${E(TR('Sign in', 'Login'))}</button></div>`
      : `<div class="waDonF"><label class="waF">${E(TR('Amount you donated (Rp)', 'Nominal yang kamu donasikan (Rp)'))}<input id="donAmt" inputmode="numeric" autocomplete="off" maxlength="11" value="${E(idNum(DON.amt))}"></label><label class="waF">${E(TR('Message for the developer (optional)', 'Pesan untuk developer (opsional)'))}<input id="donMsg" maxlength="120" autocomplete="off"></label><div class="row"><button class="pri" data-a="donsend" ${DON.sending ? 'disabled' : ''}>${E(TR('SEND TO ADMIN', 'KIRIM KE ADMIN'))}</button></div></div>`;
    return `<div class="panel wide m7p waP"><div class="bar"><h2 class="h2i">${ico('heart', 'hi')}${E(TR('Donation confirmation', 'Konfirmasi donasi'))}</h2></div>
    <div class="waTop"><section class="waCard"><p>${E(TR('Donations are paid with the QRIS on the Support screen. Here you can tell the admin that you donated, so they can check it.', 'Donasi dibayar dengan QRIS di layar Dukung Developer. Di sini kamu bisa memberi tahu admin bahwa kamu sudah berdonasi, supaya admin bisa mengeceknya.'))}</p>
    <p class="hint">${E(TR('A donation counts as received only after the admin sees the money arrive. A screenshot alone is not proof. Donations give no items or gameplay advantage.', 'Donasi dianggap diterima hanya setelah admin melihat uangnya masuk. Screenshot saja bukan bukti. Donasi tidak memberi item atau keuntungan gameplay.'))}</p>${form}</section>
    <section class="waCard"><h3>${E(TR('My confirmations', 'Konfirmasi saya'))}</h3>${mine}</section></div>
    <div class="row end"><button data-a="go:support">${E(TR('QRIS donation', 'Donasi QRIS'))}</button><button data-a="back">${E(TR('Back', 'Kembali'))}</button></div></div>`; };
  UIX.wadon = function (amt) { if (+amt > 0) DON.amt = Math.round(+amt); if (this.cur === 'wadon') this.rerender(); else this.go('wadon'); if (CLOUD.user) loadMine(); else { WA.dons = []; } };
  UIX.donsend = async function () { if (DON.sending) return; const amt = +val('donAmt').replace(/\D/g, ''), msg = val('donMsg'); DON.sending = 1; lock();
    try { await WA.donSend(amt, msg); DON.amt = amt; UI.toast(TR('Thank you!', 'Terima kasih!'), TR('Sent. Status: waiting for admin confirmation.', 'Terkirim. Status: menunggu konfirmasi admin.')); sfx('check'); }
    catch (e) { UI.toast(TR('Donation', 'Donasi'), errMsg(e)); sfx('err'); } DON.sending = 0; UI.refreshIf('wadon'); };
  document.addEventListener('input', e => { const i = e.target; if (!i || i.id !== 'donAmt') return; const d = i.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8), g = d ? idNum(d) : ''; if (i.value !== g) i.value = g; }, true);
  /* thank-you once per confirmed donation (kept per device) */
  function donThanks(D) { let seen = {}; try { seen = JSON.parse(localStorage.getItem('ds_don_ty') || '{}') || {}; } catch (e) {} let ch = false;
    for (const d of D || []) if (d.status === 'paid' && !seen[d.id]) { seen[d.id] = 1; ch = true; note('legend', TR('Donation confirmed', 'Donasi dikonfirmasi'), TR('Thank you for supporting DRAGON-SLAYER!', 'Terima kasih sudah mendukung DRAGON-SLAYER!') + ' · ' + rp(d.amount), 'heart'); }
    if (ch) { try { localStorage.setItem('ds_don_ty', JSON.stringify(seen)); } catch (e) {} } }

  /* ---------- admins: a notice for each new order or "I have paid" (the Premium Shop has its own watcher) ---------- */
  let aUn = [];
  function adminWatch() { for (const f of aUn) { try { f(); } catch (e) {} } aUn = []; if (!isAdm() || !CLOUD.m || !CLOUD.m.onSnapshot || !CLOUD.db) return; const m = fm(), seen = {}, me = CLOUD.user.uid;
    const on = (col, label) => { let first = true; try { aUn.push(m.onSnapshot(m.query(m.collection(fdb(), col), m.orderBy('createdAt', 'desc'), m.limit(20)), s => { const f0 = first; first = false; if (!isAdm() || CLOUD.user.uid !== me) return;
        s.docChanges().forEach(ch => { const d = ch.doc.data(), key = col + ch.doc.id + d.status; if (seen[key]) return; seen[key] = 1; if (f0 || ch.type === 'removed' || (d.status !== 'pending' && d.status !== 'review')) return;
          const o = col === 'donations' ? null : norm('m7', ch.doc.id, d), what = o ? prodOf(o).name : TR('Donation', 'Donasi');
          note('boss', 'ADMIN · ' + (d.status === 'review' ? TR('Needs checking', 'Perlu dicek') : label), clean(`${d.name || 'Player'} · ${what} · ${rpId(d.amount)} · ${ch.doc.id}`, 120), 'gem'); sfx('warn');
          if (UI.cur === 'waadmin') loadAdmin(); }); }, () => {})); } catch (e) {} };
    on('m7_orders', TR('New order', 'Pesanan baru')); on('donations', TR('Donation confirmation', 'Konfirmasi donasi')); }
  let aT = 0; setInterval(() => { const want = isAdm() ? CLOUD.user.uid : ''; if (want !== aT) { aT = want; adminWatch(); } }, 3000);
  if (UI.S.rbadm) { const a0 = UI.S.rbadm; UI.S.rbadm = function () { let h = a0.apply(this, arguments); try { if (isAdm()) { const k = h.lastIndexOf('<div class="row end">'); if (k > 0) h = h.slice(0, k) + `<div class="row"><button class="pri" data-a="waadmin">${E(TR('WhatsApp orders & donations', 'Pesanan WhatsApp & donasi'))}</button></div>` + h.slice(k); } } catch (e) {} return h; }; }

  /* offline: these actions get the game's own "needs internet" notice, like the Premium Shop buy button */
  if (window.DSOFF && typeof DSOFF.needs === 'function') { const n0 = DSOFF.needs; DSOFF.needs = function (a) { return n0.apply(this, arguments) || /^(m7pay|wabuy|wapaid|wacheck|wacancel|waok|wano|wadok|wadno|donsend|waadmin)(:|$)/.test(String(a || '')); }; }

  /* ---------- old ways in now lead here ---------- */
  UI.S.m7paypg = function () { return UI.S.waorder.call(this); };
  UI.S.m7tx = function () { return UI.S.watx.call(this); };
  UI.S.m7admin = function () { return UI.S.waadmin.call(this); };
  UIX.m7tx = function () { UIX.watx.call(this, 'ord'); };
  UIX.m7open = function (id) { WA.open('m7', id); };
  UIX.m7admin = function () { UIX.waadmin.call(this); };
  { const pa0 = UIX.pxadmin; if (pa0) UIX.pxadmin = function (tab) { if (tab === 'ord') { UIX.waadmin.call(this, 'cek'); return; } return pa0.apply(this, arguments); }; }
  { const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments); try { watch(n === 'waorder'); } catch (e) {} return r; }; }
  /* signed in: thank-you for donations the admin confirmed while the player was away */
  { const ac0 = CLOUD.authChange; CLOUD.authChange = function (u) { const prev = this.user && this.user.uid; const r = ac0.apply(this, arguments);
      try { if (u && u.uid !== prev) setTimeout(() => { if (!CLOUD.user || !CLOUD.db || !CLOUD.m) return; fm().getDocs(fm().query(fm().collection(fdb(), 'donations'), fm().where('uid', '==', CLOUD.user.uid))).then(s => { const D = []; s.forEach(x => D.push(Object.assign({ id: x.id }, x.data()))); donThanks(D); }).catch(() => {}); }, 4000); } catch (e) {}
      if ((u && u.uid) !== prev) { for (const f of aUn) { try { f(); } catch (e) {} } aUn = []; aT = ''; WA.mine = null; WA.dons = null; WA.adm = null; if (!u) WA.o = null; } return r; }; }
}

} catch (e) { console.error('[M7] init', e); }
})();
