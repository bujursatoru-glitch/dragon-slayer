/* =====================================================================
   DRAGON-SLAYER · fase2.9 · STABILITY, AI, BUFFS, EXP
   Loaded last, so every wrapper here is the outermost one.
   1. Render / tick guard: a drawing error can no longer leave the canvas with a broken transform, alpha
      or save() stack (black or invisible picture); repeated errors open a recovery card instead of a
      frozen or black screen.
   2. Level loading watchdog: a map that fails or stops loading shows Retry / Menu / Reload.
   3. Story dialog watchdog: a scene that hangs, a dialog layer that is "active" but not shown, or a game
      left in state 'cut' after a scene are repaired, and the dialog queue is freed again.
   4. Screen recovery: 2D canvas context loss (Android frees GPU memory in the background) and a lost
      WebGL context of the HD layer no longer leave a black screen.
   5. Enemy AI: IDLE -> PATROL -> DETECT -> CHASE -> ATTACK -> RETURN -> DEAD, stuck states repaired.
   6. Buffs: 5 new elixirs (critical, speed, regeneration, boss damage, resistance), accurate expiry
      (stats refresh the moment a buff ends), stacking cap, clock-rollback guard, HUD indicator.
   7. EXP: more EXP by difficulty (normal < elite < mini boss < boss < dragon), bonus for maps above
      your level, less for maps far below it (no farming), first-clear and achievement EXP paid once.
   No save field is removed; new data lives in SAVE.x29.
   ===================================================================== */
(function () {
'use strict';
if (typeof G === 'undefined' || typeof SAVE === 'undefined' || typeof UI === 'undefined') return;
const W = window, D = document;
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const now = () => performance.now();
const DS = W.DS29 = { v: '2.9', errs: [], rec: null, loadTok: 0, stats: { renderErr: 0, tickErr: 0, recovered: 0, vnFixed: 0, cutFixed: 0, ctxLost: 0, aiFixed: 0, aiReturn: 0 } };
const X29 = () => { let o = SAVE.x29; if (!o || typeof o !== 'object' || Array.isArray(o)) o = SAVE.x29 = {}; if (!o.clr || typeof o.clr !== 'object') o.clr = {}; return o; };
function logErr(where, e) { const m = where + ': ' + String(e && (e.stack || e.message) || e).slice(0, 300);
  if (!DS.errs.some(x => x.m === m)) { DS.errs.push({ m, t: Date.now() }); if (DS.errs.length > 30) DS.errs.shift(); try { console.error('[DS29] ' + m); } catch (_) {} } }
const toast = (a, b) => { try { UI.toast(a, b); } catch (e) {} };

/* ===================================================================== 1. RECOVERY CARD */
function recCard(kind, info) {
  if (DS.rec && DS.rec.kind === kind) return;
  closeRec(); DS.rec = { kind, info: info || {} };
  const T = {
    load: [TR('The map could not be loaded', 'Map gagal dimuat'), TR('Your progress is saved. Try again, or go back to the menu.', 'Progres kamu aman. Coba lagi, atau kembali ke menu.')],
    render: [TR('The screen stopped drawing', 'Tampilan berhenti tergambar'), TR('An error stopped the picture. Your progress is saved.', 'Terjadi error pada tampilan. Progres kamu sudah disimpan.')],
    ctx: [TR('The graphics were reset by the phone', 'Grafis direset oleh HP'), TR('Android freed the game\u2019s graphics memory. Reload to restore the picture; your progress is saved.', 'Android mengosongkan memori grafis game. Muat ulang untuk memulihkan tampilan; progres kamu sudah disimpan.')]
  }[kind] || [TR('Something went wrong', 'Terjadi masalah'), ''];
  const el = D.createElement('div'); el.id = 'ds29rec'; el.setAttribute('role', 'alertdialog');
  const canRetry = kind !== 'ctx' && (DS.rec.info.i != null || (G.lvl && G.lvl.i != null));
  el.innerHTML = `<div class="r29b"><h3>${T[0]}</h3><p>${T[1]}</p><div class="r29a">${canRetry ? `<button data-r="retry" class="pri">${TR('Try again', 'Coba lagi')}</button>` : ''}<button data-r="menu">${TR('Back to menu', 'Kembali ke menu')}</button><button data-r="reload">${TR('Reload game', 'Muat ulang game')}</button></div><small>${String((info && info.why) || '').replace(/[<>&]/g, '').slice(0, 120)}</small></div>`;
  el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; e.stopPropagation(); recAct(b.dataset.r); });
  D.body.appendChild(el); try { saveGame(); } catch (e) {}
}
function closeRec() { const el = D.getElementById('ds29rec'); if (el) el.remove(); DS.rec = null; }
function toMenu() { try { if (W.STORYX && STORYX.VN && STORYX.VN.active) forceCloseVN('menu'); } catch (e) {}
  try { if (W.X2 && X2.ai) X2.ai.on = false; } catch (e) {} G.coop = false; try { IN.coop = false; IN.clear(); } catch (e) {}
  G.lvl = null; G.state = 'title'; try { AU.music('title'); } catch (e) {} try { UI.wake(false); } catch (e) {} UI.ret = []; try { UI.show('title'); } catch (e) { logErr('menu', e); } try { UI.touchVis(); } catch (e) {} }
function recAct(a) { const R = DS.rec || { info: {} }, i = R.info.i != null ? R.info.i : (G.lvl ? G.lvl.i : null); closeRec(); DS.stats.recovered++; errRun.r = errRun.t = 0;
  if (a === 'reload') { try { saveGame(); } catch (e) {} try { sessionStorage.setItem('ds29_reloaded', '1'); } catch (e) {} location.reload(); return; }
  if (a === 'retry' && i != null) { toMenu(); setTimeout(() => { try { W.startLevel(i); } catch (e) { logErr('retry', e); } }, 60); return; }
  toMenu(); }
try { if (sessionStorage.getItem('ds29_reloaded')) { sessionStorage.removeItem('ds29_reloaded'); setTimeout(() => toast(TR('Game reloaded', 'Game dimuat ulang'), TR('Your progress was kept.', 'Progres kamu tetap aman.')), 4000); } } catch (e) {}

/* ===================================================================== 2. RENDER / TICK GUARD */
const errRun = { r: 0, t: 0 };
function cleanCtx(c, deep) { if (!c) return; try { if (deep) for (let k = 0; k < 24; k++) c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (c.shadowBlur) c.shadowBlur = 0; if (c.filter && c.filter !== 'none') c.filter = 'none'; } catch (e) {} }
const getWX = () => { try { return WX; } catch (e) { return null; } };
if (typeof W.render === 'function') { const r0 = W.render;
  W.render = function () {
    cleanCtx(typeof CX !== 'undefined' ? CX : null, false);
    try { const r = r0.apply(this, arguments); errRun.r = 0; return r; }
    catch (e) { DS.stats.renderErr++; logErr('render', e); cleanCtx(CX, true); cleanCtx(getWX(), true);
      if (++errRun.r === 90) recCard('render', { why: String(e && e.message || e) }); } }; }
if (typeof W.tick === 'function') { const t0 = W.tick;
  W.tick = function () {
    try { const r = t0.apply(this, arguments); errRun.t = 0; return r; }
    catch (e) { DS.stats.tickErr++; logErr('tick', e); try { IN.tick(); } catch (_) {}
      if (++errRun.t === 150) recCard('render', { why: String(e && e.message || e) }); } }; }

/* ===================================================================== 3. LEVEL LOADING WATCHDOG */
DS.loadT = 0; DS.loadSeen = 0;
if (typeof UI.loadProg === 'function') { const lp0 = UI.loadProg; UI.loadProg = function () { DS.loadSeen = now(); return lp0.apply(this, arguments); }; }
if (typeof W.startLevel === 'function') { const sl0 = W.startLevel;
  W.startLevel = function (i) { const tok = ++DS.loadTok; DS.loadI = +i; DS.loadT = 0; DS.loadSeen = now(); closeRec(); G.x2awake = 0;
    let p; try { p = sl0.apply(this, arguments); } catch (e) { logErr('startLevel', e); recCard('load', { i: +i, why: String(e && e.message || e) }); return Promise.resolve(); }
    return Promise.resolve(p).then(r => { if (tok === DS.loadTok) { DS.loadSeen = 0; try { flushXP(); } catch (e) {} } return r; },
      e => { logErr('startLevel', e); if (tok === DS.loadTok) { DS.loadSeen = 0; recCard('load', { i: +i, why: String(e && e.message || e) }); } }); }; }

/* ===================================================================== 4. STORY DIALOG WATCHDOG */
const VNX = () => { try { return W.STORYX && STORYX.VN; } catch (e) { return null; } };
const vnRoot = () => D.getElementById('vn');
{ const V = VNX(); if (V) {
  for (const k of ['exec', 'say', 'cmd', 'tap', 'skip', 'choose']) { const f = V[k]; if (typeof f !== 'function') continue; V[k] = function () { V.lastProg = now(); return f.apply(this, arguments); }; }
  /* portraits had no width on browsers without CSS aspect-ratio */
  let ar = true; try { ar = !!(W.CSS && CSS.supports && CSS.supports('aspect-ratio', '1 / 1')); } catch (e) {}
  if (!ar && typeof V.draw === 'function') { const dr0 = V.draw; V.draw = function (k) { const r = dr0.apply(this, arguments); try { const el = vnRoot().querySelector('.vs.' + k), cv = el && el.firstChild; if (cv && cv.width && el.offsetHeight) el.style.width = Math.round(el.offsetHeight * cv.width / cv.height) + 'px'; } catch (e) {} return r; }; }
} }
function forceCloseVN(why) { const V = VNX(), root = vnRoot(); DS.stats.vnFixed++; logErr('vn', 'force close: ' + why);
  try { if (V) { V.skipping = true; V.typing = false; if (V.wantNext) try { V.wantNext(); } catch (e) {} V.active = false; V.wantNext = null; cancelAnimationFrame(V.raf); V.raf = 0; V.chain = Promise.resolve(); } } catch (e) {}
  try { if (root) { root.classList.remove('on', 'sepia', 'gamebg'); const ch = root.querySelector('.vchs'); if (ch) ch.innerHTML = ''; } } catch (e) {}
  try { const w = D.getElementById('vnwait'); if (w) w.classList.remove('on'); } catch (e) {}
  if (G.state === 'cut') G.state = G.lvl ? (V && V.prevState === 'pause' ? 'pause' : 'play') : 'title';
  try { IN.clear(); UI.touchVis(); } catch (e) {} }
DS.cutT = 0; DS.vnBad = 0;
function vnWatch() { const V = VNX(), root = vnRoot(); if (!V || D.hidden) return; const t = now();
  if (V.active) {
    const shown = root && root.classList.contains('on') && root.offsetWidth > 0 && root.offsetHeight > 0;
    if (!shown) { if (++DS.vnBad >= 4) { DS.vnBad = 0; forceCloseVN('layer not shown'); } return; } DS.vnBad = 0;
    /* a scene the player could resume with the wrong button (Resume during a cutscene) */
    if (G.lvl && V.inLevel && G.state === 'play') G.state = 'cut';
    const waiting = !!V.wantNext || (root.querySelector('.vchs') && root.querySelector('.vchs').childElementCount) || (root.querySelector('.logv.on'));
    const idle = t - (V.lastProg || t);
    if (!waiting && !V.typing && idle > 20000) { if (!V.skipping) { logErr('vn', 'stalled, skipping'); V.lastProg = t; try { V.skip(); } catch (e) {} } else forceCloseVN('stalled'); }
    /* a line waiting for a tap whose text box is hidden cannot be read: show it */
    if (V.wantNext && !V.typing) { const box = root.querySelector('.vbox'), card = root.querySelector('.vcard.on'); if (box && box.classList.contains('hide') && !card && idle > 6000) { V.lastProg = t; try { V.wantNext(); } catch (e) {} } }
    return; }
  /* the game stays in 'cut' only while a scene runs or the host waits for its partner */
  const wt = D.getElementById('vnwait');
  if (G.state === 'cut' && !(wt && wt.classList.contains('on'))) { if (!DS.cutT) DS.cutT = t; else if (t - DS.cutT > 2500) { DS.cutT = 0; DS.stats.cutFixed++; logErr('vn', 'state cut without a scene'); G.state = G.lvl ? 'play' : 'title'; try { UI.show(G.lvl ? 'hud' : 'title'); UI.touchVis(); } catch (e) {} } }
  else DS.cutT = 0; }

/* ===================================================================== 5. SCREEN RECOVERY */
function hdCanvas() { return D.getElementById('gameHD'); }
function hdWatch() { const c = hdCanvas(); if (!c || c.style.display === 'none') return; let gl = null; try { gl = c.getContext('webgl') || c.getContext('experimental-webgl'); } catch (e) {}
  if (!gl || (gl.isContextLost && gl.isContextLost())) { c.style.display = 'none'; DS.stats.ctxLost++; logErr('hdx', 'webgl context lost: falling back to the normal canvas'); } }
try { const CV0 = D.getElementById('game');
  CV0.addEventListener('contextlost', e => { DS.stats.ctxLost++; DS.lost2d = true; logErr('canvas', '2d context lost'); try { if (G.state === 'play') UI.pause(); } catch (x) {} });
  CV0.addEventListener('contextrestored', () => { DS.lost2d = false; try { saveGame(); } catch (e) {}
    /* the restored canvas is empty and every sprite sheet baked into other canvases may be empty too */
    if (G.lvl) recCard('ctx', { why: 'contextrestored' }); else {
      /* one reload repairs the pictures; a phone that loses them again within 3 minutes would reload forever, so it gets the lightest graphics and the card instead */
      let last = 0; try { last = +sessionStorage.getItem('ds29_ctxT') || 0; sessionStorage.setItem('ds29_ctxT', String(Date.now())); } catch (e) {}
      if (Date.now() - last < 180000) { try { SAVE.set.hdxSlow = 1; if (W.RB && RB.applyPreset) RB.applyPreset('low'); saveGame(); } catch (e) {} recCard('ctx', { why: 'contextrestored x2' }); return; }
      try { sessionStorage.setItem('ds29_reloaded', '1'); } catch (e) {} location.reload(); } });
} catch (e) {}
D.addEventListener('visibilitychange', () => { if (D.hidden) return; G.redraw = 1; try { IN.clear(); UI.touchReset && UI.touchReset(); } catch (e) {}
  setTimeout(() => { try { hdWatch(); } catch (e) {} try { UI.layoutTouch(); UI.touchVis(); } catch (e) {} }, 400); });
addEventListener('pageshow', e => { if (e.persisted) try { resize(); UI.touchVis(); } catch (x) {} });

/* ===================================================================== 6. ENEMY AI */
const E = typeof Enemy !== 'undefined' ? Enemy.prototype : null;
const netGuest = () => { try { return NET.on && NET.role === 'guest'; } catch (e) { return false; } };
const DFS = () => { try { return DF().spd || 1; } catch (e) { return 1; } };
const BUSY = { dead: 1, hurt: 1, air: 1, down: 1, stun: 1, atk: 1, tele: 1, block: 1, intro: 1 };
function nearest(e) { let b = null, bd = 1e9; for (const p of G.players) if (p.alive) { const d = Math.abs(p.x - e.x); if (d < bd) { bd = d; b = p; } } return b ? { p: b, dx: bd, dy: Math.abs(b.y - e.y) } : null; }
if (E) {
  const th0 = E.think, up0 = E.update;
  E.think = function (p) { const c = this.c;
    /* RETURN: walk home, then rest there (full health, asleep again) */
    if (this.ret29) { const ag = c.aggro || G.VW * .55;
      if (p && Math.abs(p.x - this.x) < ag && Math.abs(p.y - this.y) < 110) { this.ret29 = 0; }
      else { const d = this.home - this.x; this.ret29++;
        if (Math.abs(d) < 6 || this.ret29 > 600) { if (this.ret29 > 600) this.home = this.x; this.ret29 = 0; this.act = false; this.st = 'idle'; this.hp = this.maxHp; this.vx *= .4; this.combo = 0; this.flank = 0; this.pace = 0; this.ledge = 0; this.anim('idle'); return; }
        const dir = d > 0 ? 1 : -1, sp = (c.spd || 1) * DFS() * .85; this.face = dir; this.st = 'chase';
        if (this.fly) { this.vx += (dir * sp - this.vx) * .08; this.vy = ((this.hy || this.y) - this.y) * .06; this.anim('idle'); } else this.walk(dir, sp, true);
        if (this.ledge > 40) { this.home = this.x; this.ret29 = 601; } return; } }
    const r = th0.call(this, p);
    /* PATROL: idle monsters on screen take a few steps around their post */
    if (!this.act && !this.fly && !c.hover && this.onGround && (c.spd || 0) > 0 && c.ai !== 'hop' && c.ai !== 'bat' && !c.boss && !c.mini && !this.inArena && !BUSY[this.st] && (SAVE.set.q | 0) >= 0) {
      const cx = G.cam.x; if (this.x > cx - 48 && this.x < cx + G.VW + 48) {
        if (--this.pt29 <= 0 || this.pt29 !== this.pt29) { this.pd29 = this.pd29 ? 0 : (Math.random() < .5 ? -1 : 1); this.pt29 = this.pd29 ? 40 + (Math.random() * 50 | 0) : 70 + (Math.random() * 110 | 0); }
        if (this.pd29) { if (Math.abs(this.x + this.pd29 * 3 - this.home) > 40 || this.ledge > 0) { this.pd29 = -this.pd29; this.ledge = 0; }
          this.walk(this.pd29, (c.spd || 1) * DFS() * .3, true); this.face = this.pd29; this.ai29 = 'patrol'; } } }
    return r; };
  E.update = function () { const c = this.c;
    if (!c || c.boss || c.dragon) return up0.apply(this, arguments);
    /* stuck states: an attack without a move or past its end, a hurt/stun that never ends, half-invisible after a teleport */
    try { const st = this.st, t = this.t | 0;
      if (st === 'atk' && (!this.ca || t > ((this.ca && this.ca.dur) | 0) + 120)) { this.st = 'chase'; this.ca = null; this.cd = 30; DS.stats.aiFixed++; }
      else if ((st === 'hurt' || st === 'stun') && t > (this.stun | 0) + 240) { this.st = 'chase'; this.anim('idle', 1); DS.stats.aiFixed++; }
      else if (st === 'tele' && t > 90) { this.st = 'chase'; this.alpha = 1; DS.stats.aiFixed++; }
      else if (st === 'block' && t > 150) { this.st = 'chase'; DS.stats.aiFixed++; }
      else if (st === 'air' && t > 360) { this.st = 'chase'; DS.stats.aiFixed++; }
      if (this.alpha < 1 && st !== 'tele' && st !== 'dead' && !this.rbGd) this.alpha = Math.min(1, this.alpha + .1);
    } catch (e) {}
    const was = this.act, r = up0.apply(this, arguments);
    try {
      /* DETECT: a small "!" the moment a monster notices a hero */
      if (!was && this.act && this.st !== 'dead' && !this.inArena && (SAVE.set.q | 0) > 0 && !G.pvp) label('!', this.x, this.y - this.h - 8, '#ffe27a');
      /* RETURN: a monster chasing a hero who is far away for 2.5 s goes back to its post */
      if (this.act && !this.ret29 && !this.inArena && !c.mini && !G.pvp && !netGuest() && !BUSY[this.st]) { const n = nearest(this), ag = c.aggro || G.VW * .55, leash = Math.max(ag * 2.2, G.VW * 1.3);
        if (n && (n.dx > leash || n.dy > 260) && Math.abs(this.x - this.home) > 48) { if (++this.lt29 > 150) { this.lt29 = 0; this.ret29 = 1; DS.stats.aiReturn++; } } else this.lt29 = 0; }
      this.ai29 = this.st === 'dead' ? 'dead' : this.ret29 ? 'return' : this.st === 'atk' ? 'attack' : this.act ? (was ? 'chase' : 'detect') : (this.ai29 === 'patrol' && Math.abs(this.vx) > .05 ? 'patrol' : 'idle');
    } catch (e) {}
    return r; };
}
DS.aiReport = () => { const o = {}; for (const e of G.enemies || []) o[e.ai29 || e.st] = (o[e.ai29 || e.st] | 0) + 1; return o; };

/* ===================================================================== 7. BUFFS */
const XB = () => { try { return X2.S(); } catch (e) { return null; } };
const NEWB = {
  keen: { n: ['Elixir of Precision', 'Eliksir Ketajaman'], d: ['+10% critical chance for 10 minutes', '+10% peluang kritikal selama 10 menit'], k: 'crit', v: .10, ms: 600000, col: '#ffe27a', cost: 1100, ic: 'star' },
  swift: { n: ['Wind Draught', 'Ramuan Angin'], d: ['+12% movement speed for 10 minutes', '+12% kecepatan gerak selama 10 menit'], k: 'spd', v: .12, ms: 600000, col: '#9ae8ff', cost: 1000, ic: 'star' },
  regen: { n: ['Troll Blood Tonic', 'Tonik Darah Troll'], d: ['Restores 2% health every 3 seconds for 10 minutes', 'Memulihkan 2% darah setiap 3 detik selama 10 menit'], k: 'regen', v: .02, ms: 600000, col: '#7aff9a', cost: 1200, ic: 'potion' },
  bane: { n: ['Dragonbane Oil', 'Minyak Pembasmi Naga'], d: ['+20% damage to bosses for 10 minutes', '+20% damage ke boss selama 10 menit'], k: 'boss', v: .20, ms: 600000, col: '#ff8a5a', cost: 1400, ic: 'flame' },
  ward: { n: ['Warding Salt', 'Garam Pelindung'], d: ['-15% damage taken for 10 minutes', '-15% damage diterima selama 10 menit'], k: 'res', v: .15, ms: 600000, col: '#c8b8ff', cost: 1300, ic: 'shield' }
};
const BMAX = 3;   /* a buff can hold at most three doses of time */
let BUFF = null;
if (W.X2 && X2.BUFF) { BUFF = X2.BUFF; for (const k in NEWB) if (!BUFF[k]) BUFF[k] = NEWB[k]; }
const inPvp = () => { try { return !!G.pvp || (W.MWU && MWU.X && MWU.X.inPvpNow && MWU.X.inPvpNow()); } catch (e) { return !!G.pvp; } };
function bOn(id) { const s = XB(); return !!(s && s.buff && (+s.buff[id] || 0) > Date.now()); }
function bKind(k) { if (!BUFF || inPvp()) return 0; let v = 0; for (const id in BUFF) { const B = BUFF[id]; if (B.k === k && B.ms && bOn(id)) v += B.v; } return v; }
DS.buffKind = bKind;
if (BUFF) {
  if (typeof X2.useItem === 'function') { const u0 = X2.useItem; X2.useItem = function (id) { const B = BUFF[id], s = XB();
      if (B && B.ms && s && s.buff) { const left = Math.max(0, (+s.buff[id] || 0) - Date.now()); if (left + B.ms > B.ms * BMAX + 1000) { toast(TR(B.n[0], B.n[1]), TR('Already at the maximum duration (' + Math.round(B.ms * BMAX / 60000) + ' min).', 'Durasi sudah maksimal (' + Math.round(B.ms * BMAX / 60000) + ' menit).')); return false; } }
      return u0.apply(this, arguments); }; }
  if (typeof W.calcStats === 'function') { const cs0 = W.calcStats; W.calcStats = function () { const r = cs0.apply(this, arguments);
      try { if (r && !inPvp()) { const cr = bKind('crit'), sp = bKind('spd'), bs = bKind('boss'); if (cr) r.crit = Math.min(.8, (r.crit || 0) + cr); if (sp) r.spdM = (r.spdM || 1) * (1 + sp); if (bs) { r.wx = r.wx || {}; r.wx.boss = (r.wx.boss || 0) + bs; } } } catch (e) {}
      return r; }; }
  if (typeof Player !== 'undefined') { const h0 = Player.prototype.hurt; Player.prototype.hurt = function (dmg) { try { const rs = bKind('res'); if (rs && dmg > 0 && !G.pvp) arguments[0] = Math.max(1, Math.round(dmg * (1 - rs))); } catch (e) {} return h0.apply(this, arguments); }; }
}
/* expiry, regeneration, clock rollback */
DS.bSig = '';
function buffTick() { const s = XB(); if (!s || !s.buff || !BUFF) return; const x = X29(), t = Date.now();
  if (x.bt && t < x.bt - 120000) { const d = x.bt - t; for (const id in s.buff) if (+s.buff[id] > 0) s.buff[id] = +s.buff[id] - d; logErr('buff', 'device clock moved back ' + Math.round(d / 60000) + ' min: buff times corrected'); }
  x.bt = t;
  let sig = ''; for (const id in BUFF) if (BUFF[id].ms && bOn(id)) sig += id + ',';
  if (sig !== DS.bSig) { const ended = DS.bSig.split(',').filter(k => k && !sig.includes(k + ',')); DS.bSig = sig; for (const p of G.players || []) try { p.refresh(); } catch (e) {}
    if (ended.length && G.lvl) for (const id of ended) toast(TR(BUFF[id].n[0], BUFF[id].n[1]), TR('Effect ended', 'Efek berakhir')); }
  if (G.state === 'play' && !inPvp()) { const rg = bKind('regen'); if (rg && (G.time | 0) % 3 === 0) for (const p of G.players || []) if (p.alive && p.s && p.hp < p.s.maxHp && !(netGuest() && p !== G.players[0])) { const h = Math.max(1, Math.round(p.s.maxHp * rg)); p.hp = Math.min(p.s.maxHp, p.hp + h); try { num(p.x, p.y - p.h - 6, '+' + h, '#7aff9a'); } catch (e) {} } }
  buffHud(); }
let hud = null;
function buffHud() { if (!BUFF) return; const on = G.state === 'play' && UI.cur === 'hud' && !inPvp();
  if (!hud) { hud = D.createElement('div'); hud.id = 'ds29buff'; hud.setAttribute('aria-label', 'buffs'); D.body.appendChild(hud); }
  if (!on) { if (hud.childElementCount) hud.innerHTML = ''; hud.className = ''; return; }
  const s = XB(), t = Date.now(); let h = '';
  for (const id in BUFF) { const B = BUFF[id]; if (!B.ms) continue; const left = (+((s && s.buff && s.buff[id]) || 0)) - t; if (left <= 0) continue;
    const m = Math.ceil(left / 60000); h += `<i style="--c:${B.col}" title="${TR(B.n[0], B.n[1])}"><b>${({ atk: 'ATK', def: 'DEF', exp: 'EXP', loot: 'LOOT', crit: 'CRT', spd: 'SPD', regen: 'REG', boss: 'BOSS', res: 'RES' })[B.k] || B.k}</b>${m}m</i>`; }
  if (hud.__h !== h) { hud.__h = h; hud.innerHTML = h; } hud.className = h ? 'on' : ''; }

/* ===================================================================== 8. EXP */
const XPK = { normal: 1.6, elite: 2.0, mini: 2.5, boss: 3.0, dragon: 3.5 };
function recLv() { try { const L = G.lvl; if (!L) return 0; const r = W.X2 && X2.recOf ? X2.recOf(L.i) : null; return r && r.lv ? r.lv | 0 : 0; } catch (e) { return 0; } }
function diffF() { const R = recLv(), L = SAVE.lvl | 0; if (!R) return 1; return Math.max(.35, Math.min(1.6, 1 + (R - L) * .03)); }
DS.xpCtx = null;
function kindOf(e) { const c = e && e.c || {}; return c.dragon ? 'dragon' : c.boss ? 'boss' : c.mini ? 'mini' : c.elite ? 'elite' : 'normal'; }
for (const Cls of [typeof Enemy !== 'undefined' ? Enemy : null, typeof Boss !== 'undefined' ? Boss : null, typeof Dragon !== 'undefined' ? Dragon : null]) {
  if (!Cls || !Object.prototype.hasOwnProperty.call(Cls.prototype, 'die')) continue; const d0 = Cls.prototype.die;
  Cls.prototype.die = function () { if (this.__x29) return d0.apply(this, arguments); this.__x29 = 1; const prev = DS.xpCtx; DS.xpCtx = kindOf(this); try { return d0.apply(this, arguments); } finally { DS.xpCtx = prev; } }; }
if (typeof W.gainExp === 'function') { const ge0 = W.gainExp;
  W.gainExp = function (n) { try { const k = DS.xpCtx; if (k && n > 0 && !G.pvp && G.state === 'play') { DS.xpCtx = null; const need = typeof expNeed === 'function' ? expNeed(SAVE.lvl) : 1e9;
        const extra = Math.round(n * (XPK[k] * diffF() - 1)), cap = Math.round(need * (k === 'normal' || k === 'elite' ? .25 : 1.2));
        n = Math.max(1, n + Math.max(-Math.round(n * .65), Math.min(cap, extra))); } } catch (e) {}
    return ge0.apply(this, [n].concat([].slice.call(arguments, 1))); }; }
/* EXP earned outside a level (achievements in a menu) is paid at the next level start */
function giveXP(n, why) { n = Math.round(n); if (!(n > 0)) return; if (G.lvl && G.state === 'play' && G.stats) { try { W.gainExp(n); } catch (e) { logErr('xp', e); } } else { const x = X29(); x.pend = Math.min(5e8, (x.pend | 0) + n); }
  try { if (why) UI.note('level', { t: TR('Bonus EXP', 'Bonus EXP'), s: why + ' +' + n.toLocaleString() + ' EXP' }); } catch (e) {} }
function flushXP() { const x = X29(); if (!(x.pend > 0)) return; const n = x.pend; x.pend = 0; setTimeout(() => { if (G.lvl && G.state === 'play') { try { W.gainExp(n); } catch (e) {} } else X29().pend = (X29().pend | 0) + n; }, 1500); }
const NOXP = { duel: 1, lobby: 1, pvp: 1 };
if (typeof W.finishLevel === 'function') { const fl0 = W.finishLevel;
  W.finishLevel = function () { const L = G.lvl;
    try { if (L && !L.__x29 && !G.pvp && G.state === 'play' && !NOXP[(STAGES[L.i] || {}).mode] && !(W.X2 && X2.ai && X2.ai.on) && !netGuest()) { L.__x29 = 1;
        const x = X29(), key = 's' + L.i, first = !x.clr[key], need = expNeed(Math.max(1, recLv() || (SAVE.lvl | 0)));
        const amt = Math.round(need * (first ? .25 : .05) * diffF()); x.clr[key] = (x.clr[key] | 0) + 1;
        if (amt > 0) { W.gainExp(amt); try { UI.note('level', { t: first ? TR('First clear', 'Pertama kali selesai') : TR('Map cleared', 'Map selesai'), s: '+' + amt.toLocaleString() + ' EXP' }); } catch (e) {} } } } catch (e) { logErr('clearXP', e); }
    return fl0.apply(this, arguments); }; }
if (typeof W.unlockAch === 'function') { const ua0 = W.unlockAch;
  W.unlockAch = function (id) { const had = !!(SAVE.ach && SAVE.ach[id]); const r = ua0.apply(this, arguments);
    try { if (!had && SAVE.ach && SAVE.ach[id] && typeof expNeed === 'function') { const x = X29(); x.ach = x.ach || {}; if (!x.ach[id]) { x.ach[id] = 1; giveXP(expNeed(SAVE.lvl) * .08, TR('Achievement', 'Prestasi')); } } } catch (e) {}
    return r; }; }

/* ===================================================================== 9. UNDER-LEVEL WARNING ON OPEN MAPS */
if (typeof UIX !== 'undefined' && typeof UIX.stage === 'function') { const sg0 = UIX.stage; UIX.stage = function (x) { try { const i = +x, st = STAGES[i];
      if (st && st.w && !st.x2 && W.X2 && X2.recOf) { const rc = X2.recOf(i); if (rc && (SAVE.lvl | 0) < rc.lv - 5) toast(TR('Dangerous map', 'Map berbahaya'), TR('Recommended level ' + rc.lv + '. Monsters here hit much harder than you are used to.', 'Level rekomendasi ' + rc.lv + '. Monster di sini jauh lebih kuat dari levelmu.')); } } catch (e) {}
    return sg0.apply(this, arguments); }; }

/* ===================================================================== 9b. SMALL UI HELPERS */
/* a text field never stays under the on-screen keyboard */
D.addEventListener('focusin', e => { const t = e.target; if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; setTimeout(() => { try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { try { t.scrollIntoView(); } catch (_) {} } }, 350); });
/* the main menu list shows a soft fade at the bottom while more entries are below */
function modesHint(n) { if (!n || !n.classList) return; const more = n.scrollHeight - n.clientHeight - n.scrollTop > 4; n.classList.toggle('m29more', more); }
D.addEventListener('scroll', e => { const n = e.target; if (n && n.classList && n.classList.contains('dsModes')) modesHint(n); }, true);
{ const sh0 = UI.show; UI.show = function () { const r = sh0.apply(this, arguments); try { setTimeout(() => D.querySelectorAll('#ui .dsModes').forEach(modesHint), 60); } catch (e) {} return r; }; }
addEventListener('resize', () => setTimeout(() => D.querySelectorAll('#ui .dsModes').forEach(modesHint), 200));

/* ===================================================================== 10. TIMERS */
setInterval(() => { try { vnWatch(); } catch (e) { logErr('vnWatch', e); }
  try { if (DS.loadSeen && G.state === 'load' && !D.hidden && now() - DS.loadSeen > 30000) { DS.loadSeen = 0; recCard('load', { i: DS.loadI, why: 'timeout' }); } else if (G.state !== 'load' && DS.rec && DS.rec.kind === 'load' && G.lvl && G.state === 'play') closeRec(); } catch (e) {}
  try { buffTick(); } catch (e) { logErr('buff', e); } }, 1000);
setInterval(() => { try { hdWatch(); } catch (e) {} }, 3000);
DS.report = () => ({ v: DS.v, stats: DS.stats, errors: DS.errs.slice(-10), ai: DS.aiReport(), buffs: DS.bSig, state: G.state, ui: UI.cur, vn: !!(VNX() && VNX().active) });
console.log('[DS29] stability layer ready');
})();

