/* =====================================================================
   DS-PERF6: ANDROID 3 GB / 4 GB PERFORMANCE LAYER
   Works together with the existing performance layers (PERF5, DS4P, RB presets, X2 guards).
   - device tier (RAM, cores, a 20 ms CPU test) picks Low / Medium / High once; "Auto" in Settings
   - game loop: steady 60 Hz pacing and at most 3 catch-up steps on Low (patched in frame())
   - monsters that are idle, far off screen and asleep skip their update (patched in step())
   - sound effects: a voice limit so heavy fights do not choke a weak phone's audio thread
   - cloud save: during a level the Firestore write waits for the level to end (local save stays instant)
   - online host: sends fewer snapshots while its own phone cannot hold the frame rate
   - story faces: the 19 MB expression sheet is unloaded during play on Low (faces already cut stay)
   - parallax: the empty sky rows of swaying layers are measured once and never drawn
   ===================================================================== */
(function () {
'use strict';
if (typeof G === 'undefined' || typeof SAVE === 'undefined' || typeof RB === 'undefined') return;
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const P = window.PERF6 = { v: 2, label: 'PERF8', tier: '', bench: 0, info: null, dzN: 0, sfxDrop: 0, cloudHeld: 0, netSkip: 0, netEase: false, exFree: 0 };
const qn = () => SAVE.set.q | 0;
const ric = window.requestIdleCallback ? (f, t) => requestIdleCallback(f, { timeout: t || 3000 }) : f => setTimeout(f, 300);
/* catch-up steps per drawn frame: a phone that falls far behind slows down a little instead of freezing */
Object.defineProperty(P, 'maxSteps', { get() { return qn() <= 0 ? 3 : 4; } });

/* ---------------------------------------------------------------- 1. device tier */
/* about 20 ms of mixed math, array and object work; the best of three timed runs after a warm-up run */
function benchmark() { const a = new Float64Array(2048), o = []; let best = 0, x = 0;
  for (let r = 0; r < 4; r++) { const t0 = performance.now(); let n = 0;
    while (performance.now() - t0 < 5) { for (let i = 0; i < 2048; i++) { a[i] = Math.sin(i * .01 + x) * 1.0001 + a[(i * 7) & 2047] * .5; x += a[i] > 0 ? 1 : -1; } for (let k = 0; k < 64; k++) o.push({ k, v: x + k }); if (o.length > 4096) o.length = 0; n++; }
    const dt = performance.now() - t0; if (r) best = Math.max(best, n / dt); }
  return best; }
/* calibration (units per ms, measured against CPU-throttled Chrome): flagship phones score about 10-12, mid-range (Helio G99,
   Snapdragon 778) about 5-6, Helio G85 / Snapdragon 680 about 3-4, Helio G35 / A22 class about 1.5-2.5 */
const LOWB = 2.6, MIDB = 3.5, HIGHB = 9;
P.detect = function () { const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
  let touch = false; try { touch = !!(typeof UI !== 'undefined' && UI.isTouch) || matchMedia('(pointer:coarse)').matches; } catch (e) {}
  const b = P.bench || (P.bench = benchmark()); let t;
  if (mem && mem <= 2) t = 'low';                                     /* 3 GB phones report 2 */
  else if (mem && mem <= 4) t = b < LOWB ? 'low' : b >= HIGHB && cores >= 8 ? 'high' : 'medium';   /* 4 GB and 6 GB phones both report 4: only a fast one gets High */
  else if (mem >= 8) t = b >= HIGHB && cores >= 6 ? 'high' : 'medium';
  else t = b < LOWB ? 'low' : (b >= HIGHB && cores >= 8 && !touch ? 'high' : 'medium');   /* memory not reported (iPhone, Firefox) */
  if (t === 'medium' && touch && cores && cores <= 4 && b < MIDB) t = 'low';
  P.tier = t; P.info = { mem, cores, touch, bench: +b.toFixed(1) }; return t; };
const RANK = { low: 0, medium: 1, high: 2 }, NAME = { low: ['Low', 'Rendah'], medium: ['Medium', 'Sedang'], high: ['High', 'Tinggi'] };
const curRank = () => { const k = RB.presetNow && RB.presetNow(); return k ? RANK[k] : Math.min(2, qn()); };
/* once per device: the tier decides the preset, unless the player picked one. A phone that already had to lower its
   graphics because of a low frame rate is never raised again by this. */
function firstRun() { const s = SAVE.set; if (s.p6v === 1) { if (s.p6Tier) P.tier = s.p6Tier; return; }
  const t = P.detect(); s.p6v = 1; s.p6Tier = t;
  try { if (s.rbPresetUser !== 1 && RB.applyPreset) { if (s.rbAutoLow ? RANK[t] < curRank() : RB.presetNow() !== t) { RB.applyPreset(t); s.p6Auto = 1; } else s.p6Auto = RB.presetNow() === t ? 1 : 0; } } catch (e) {}
  try { saveGame(true); } catch (e) {}
  console.log('[PERF6] device', JSON.stringify(P.info), '->', t); }
(function wait() { if (G.state !== 'title') return void setTimeout(wait, 500); setTimeout(() => ric(firstRun, 2500), 1200); })();

/* Settings: "Auto" next to Low / Medium / High, and what was detected */
if (typeof UIX !== 'undefined' && UIX.rbpreset) { const r0 = UIX.rbpreset;
  UIX.rbpreset = function (k) { if (k === 'ultra') { RB.applyPreset('low', true); SAVE.set.p6Ultra = 1; SAVE.set.p6Auto = 0; try { RB.applyPerf(); saveGame(); } catch (e) {} return this.rerender ? this.rerender() : null; }
    SAVE.set.p6Ultra = 0; if (k === 'auto') { const t = P.detect(); SAVE.set.p6Tier = t; RB.applyPreset(t); SAVE.set.rbPresetUser = 0; SAVE.set.rbAutoLow = 0; SAVE.set.p6Auto = 1; try { saveGame(); } catch (e) {}
      try { UI.toast(TR('Graphics', 'Grafis'), TR('Auto: ', 'Otomatis: ') + TR(...NAME[t])); } catch (e) {} return this.rerender ? this.rerender() : null; }
    SAVE.set.p6Auto = 0; return r0.apply(this, arguments); }; }
if (typeof UI !== 'undefined' && UI.S && UI.S.settings) { const s0 = UI.S.settings;
  UI.S.settings = function () { let h = s0.apply(this, arguments); try { const i = h.indexOf('<div class="row rbps">'); if (i < 0) return h; const j = h.indexOf('</span>', i); if (j < 0) return h;
      const on = SAVE.set.p6Auto === 1 && SAVE.set.p6Tier && RB.presetNow() === SAVE.set.p6Tier;
      h = h.slice(0, j + 7) + `<button class="seg ${on ? 'on' : ''}" data-a="rbpreset:auto">${TR('Auto', 'Otomatis')}</button>` + h.slice(j + 7);
      const ul = SAVE.set.p6Ultra === 1; if (ul) h = h.replace('<button class="seg on" data-a="rbpreset:low">', '<button class="seg" data-a="rbpreset:low">');
      const lo = h.indexOf('data-a="rbpreset:low"'); if (lo > 0) { const b0 = h.lastIndexOf('<button', lo); h = h.slice(0, b0) + `<button class="seg ${ul ? 'on' : ''}" data-a="rbpreset:ultra">${TR('Ultra Low', 'Ultra Rendah')}</button>` + h.slice(b0); }
      const inf = P.info, tier = SAVE.set.p6Tier; if (tier) { const m = inf && inf.mem ? (inf.mem <= 2 ? '≤3 GB' : inf.mem <= 4 ? '4–6 GB' : '8 GB+') : '?', c = inf && inf.cores ? inf.cores : '?';
        const k = h.indexOf('<p class="hint rbps-h">'); const line = `<p class="hint rbps-d">${TR('This device', 'Perangkat ini')}: RAM ${m}, ${c} ${TR('cores', 'inti')} → ${TR('recommended', 'disarankan')} <b>${TR(...NAME[tier])}</b></p>`;
        if (k > 0) h = h.slice(0, k) + line + h.slice(k); }
      const k2 = h.indexOf('<p class="hint rbps-h">'); if (k2 > 0) h = h.slice(0, k2) + `<p class="hint rbps-v">${TR('Super light: Low plus fewer background layers and effects, for phones that still stutter on Low.', 'Super Ringan: Rendah ditambah lapisan latar dan efek lebih sedikit, untuk HP yang masih patah-patah di Rendah.')} · ${P.label}</p>` + h.slice(k2); } catch (e) {} return h; }; }

/* ---------------------------------------------------------------- 2. sleeping monsters */
/* An ordinary monster that has never noticed anyone, stands still on the ground, is off screen and is far from every
   hero cannot wake up this step (the wake-up range is c.aggro or 55% of the view), so its update is skipped. It
   behaves exactly as before once a hero comes near; bosses, arenas, flyers and anything hit or moving are never put to sleep. */
let Enemy0 = null; try { Enemy0 = Enemy; } catch (e) {}
P.dz = function (e) {
  if (e.act || e.inArena || e.vy || e.fly || !e.onGround || e.constructor !== Enemy0 || e === G.boss) return false;
  const st = e.st; if (st === 'dead' || st === 'hurt' || st === 'air' || st === 'down' || st === 'stun' || st === 'atk' || st === 'tele' || st === 'block' || st === 'intro') return false;
  if (e.burn > 0 || e.flash > 0 || e.tele > 0 || e.slow > 0 || e.vx > .05 || e.vx < -.05) return false;
  const c = e.c; if (!c || c.boss || c.dragon || c.mini) return false;
  const vw = G.VW, cx = G.cam.x; if (e.x > cx - 96 && e.x < cx + vw + 96) return false;
  const r = (c.aggro || vw * .55) + 140; for (const p of G.players) if (p.x - e.x < r && e.x - p.x < r) return false;
  P.dzN++; return true; };

/* ---------------------------------------------------------------- 3. sound effect voices */
/* every effect sound is one or more oscillators or noise sources. Heavy fights could start dozens at once, which
   a weak phone's audio thread cannot mix in time (crackle, and the main thread waits on it). Music is never limited. */
if (typeof AU !== 'undefined' && AU.tone && AU.noise) { const V = []; const cap = () => SAVE.set.p6Ultra ? 8 : [14, 24, 40][Math.min(2, Math.max(0, qn()))];
  const room = (A, end) => { const c = A.ctx; if (!c) return true; const now = c.currentTime; for (let i = V.length - 1; i >= 0; i--) if (V[i] <= now) { V[i] = V[V.length - 1]; V.pop(); } if (V.length >= cap()) { P.sfxDrop++; return false; } V.push(now + end); return true; };
  const t0 = AU.tone; AU.tone = function (type, f0, f1, dur, v, dl, dest) { if (dest && dest !== this.sg) return t0.apply(this, arguments); if (!room(this, (dl || 0) + (dur || .2) + .03)) return; return t0.apply(this, arguments); };
  const n0 = AU.noise; AU.noise = function (dur, v, ft, f0, f1, q, dl, dest) { if (dest && dest !== this.sg) return n0.apply(this, arguments); if (!room(this, (dl || 0) + (dur || .2) + .03)) return; return n0.apply(this, arguments); }; }

/* ---------------------------------------------------------------- 4. cloud save during a level */
/* saveGame() writes the phone's own copy at once, as before. The whole-save Firestore write it also schedules is held
   while a level is being played (at most two minutes) and sent when the level ends, the game is paused or the app goes
   to the background (that last case was already flushed by the cloud code itself). */
const inLevel = () => !!G.lvl && (G.state === 'play' || G.state === 'sync' || G.state === 'cut');
try { if (typeof CLOUD !== 'undefined' && CLOUD.queue) { const q0 = CLOUD.queue;
  CLOUD.queue = function (now) { if (!now && inLevel() && this.user) { if (!P.cloudT) P.cloudT = Date.now(); if (Date.now() - P.cloudT < 120000) { P.cloudHeld++; try { if (!this.busy && this.ready && !this.conflict && this.setSync) this.setSync('pending'); } catch (e) {} return; } }
    P.cloudT = 0; return q0.apply(this, arguments); };
  P.cloudGo = () => { if (P.cloudT && !inLevel()) { P.cloudT = 0; try { q0.call(CLOUD); } catch (e) {} } }; } } catch (e) {}

/* ---------------------------------------------------------------- 5. online host under load */
/* while the host's own phone cannot hold its frame rate, one snapshot in four is skipped (15 -> about 11 per second on the
   relay). Enemy deltas and effect events are carried into the next snapshot, so nothing is lost; the guest keeps its 200 ms buffer. */
try { if (typeof NET !== 'undefined' && NET.snap) { const s0 = NET.snap; let k = 0;
  NET.snap = function () { if (P.netEase && this.mode === 'online' && (++k & 3) === 0) { P.netSkip++; return; } return s0.apply(this, arguments); }; } } catch (e) {}

/* ---------------------------------------------------------------- 6. story faces */
/* the expression sheet is 1536 x 3072 (about 19 MB once decoded). On Low it is released while a level is played and no
   story scene is open; faces already cut out stay in a small cache, and the sheet loads again when a scene asks for it. */
function exTick() { let X = null; try { X = window.STORYX && STORYX.EXSHEET; } catch (e) {} if (!X) return;
  const q = qn(); X.cap = SAVE.set.p6Ultra ? 4 : q <= 0 ? 6 : q === 1 ? 12 : 0;
  if (X.cap) while (X.cache && X.cache.size > X.cap) X.cache.delete(X.cache.keys().next().value);
  const low = q <= 0 || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  let vn = false; try { vn = !!(STORYX.VN && STORYX.VN.active); } catch (e) {}
  if (low && X.ok && X.img && G.state === 'play' && !vn) { if (++P.exIdle >= 3) { const im = X.img; X.img = null; X.ok = false; X.rel = true; X.busy = 0; X.wait = null; try { im.onload = im.onerror = null; im.src = ''; } catch (e) {} P.exFree++; P.exIdle = 0; } }
  else P.exIdle = 0; }
P.exIdle = 0;

/* ---------------------------------------------------------------- 7. swaying parallax layers */
if (typeof window.makeBG === 'function') { const mb0 = window.makeBG;
  const measure = B => { try { for (const l of B.layers || []) { if (!l || !l.sway || !l.cv || l.top0 != null) continue; const W = l.cv.width, H = l.cv.height, d = l.cv.getContext('2d').getImageData(0, 0, W, H).data; let top = 0;
      scan: for (; top < H; top++) for (let i = top * W * 4 + 3, e = i + W * 4; i < e; i += 4) if (d[i]) break scan; l.top0 = top >= H ? 0 : top; } } catch (e) {} };
  window.makeBG = function () { const B = mb0.apply(this, arguments); if (B && B.layers && B.layers.some(l => l && l.sway)) setTimeout(() => ric(() => measure(B), 3000), 700); return B; }; }

/* ---------------------------------------------------------------- 8. once a second */
let slow = 0, fine = 0;
setInterval(() => { try {
  const cap = RB.OPT ? RB.OPT('fps') : 60, fps = RB.fps | 0;
  if (G.state === 'play' && fps > 0) { if (fps < cap * .7) { slow++; fine = 0; } else if (fps >= cap * .85) { fine++; slow = 0; } }
  const host = typeof NET !== 'undefined' && NET.on && NET.role === 'host' && NET.peer;
  if (!host) P.netEase = false; else if (slow >= 3) P.netEase = true; else if (fine >= 5) P.netEase = false;
  if (P.cloudGo) P.cloudGo();
  exTick();
  P.dzRate = P.dzN; P.dzN = 0;
} catch (e) {} }, 1000);


/* ---------------------------------------------------------------- 9. joystick and touch buttons on their own compositor layers */
/* the joystick base moves (left/top) and its knob slides (transform) on every touch move. Without their own layers both were
   repainted every frame together with the button layer above the game. */
try { const st = document.createElement('style'); st.id = 'p6css';
  st.textContent = '#joy,#joy i{will-change:transform}#touch{contain:layout style}#p6diag{position:fixed;right:calc(6px + env(safe-area-inset-right,0px));top:calc(22px + env(safe-area-inset-top,0px));z-index:250;font:8px var(--disp);padding:2px 5px;background:rgba(10,8,18,.75);color:#c8c0e0;pointer-events:none;letter-spacing:.04em}';
  document.head.appendChild(st); } catch (e) {}

/* ---------------------------------------------------------------- 10. frame-rate guard */
/* replaces the old step-down (one step per 30 s, graphics quality first). A phone that cannot hold its frame rate for three
   seconds is locked to a steady 30 FPS at once, which removes most stutter without changing how anything looks. Only if
   30 FPS still does not hold does it lower quality, then effects, then switch on Super light. Each step is saved. */
try { RB.degrade = () => ''; } catch (e) {}
const GOV = { bad: 0, t0: 0, last: 0 };
P.govStep = function () { const s = SAVE.set; let how = '';
  if (!s.rbBat && (s.rbFps || 60) > 30) { s.rbFps = 30; how = 'fps'; }
  else if ((s.q | 0) > 0) { s.q = (s.q | 0) - 1; how = 'q'; }
  else if (!s.rbBat && (s.rbFx == null ? 1 : s.rbFx) > 0) { s.rbFx = 0; how = 'fx'; }
  else if (!s.p6Ultra) { s.p6Ultra = 1; how = 'ultra'; }
  if (!how) return ''; s.rbAutoLow = 1; s.p6Auto = 0; try { RB.applyPerf(); } catch (e) {} try { saveGame(); } catch (e) {}
  const M = { fps: ['Locked to a steady 30 FPS so the game stays smooth.', 'Dikunci 30 FPS stabil supaya game tetap lancar.'], q: ['Graphics quality lowered one step.', 'Kualitas grafis diturunkan satu tingkat.'], fx: ['Extra effects switched off.', 'Efek tambahan dimatikan.'], ultra: ['Super light mode switched on.', 'Mode Super Ringan dinyalakan.'] }[how];
  try { UI.toast(TR('Smoother play', 'Biar lancar'), TR(...M)); } catch (e) {} P.govLast = how; return how; };
function govTick() { const now = performance.now();
  if (G.state !== 'play' || document.hidden) { GOV.bad = 0; GOV.t0 = 0; return; }
  if (!GOV.t0) { GOV.t0 = now; return; } if (now - GOV.t0 < 4000) return;          /* the first seconds of a level are loading noise */
  const cap = RB.OPT ? RB.OPT('fps') : 60, fps = RB.fps | 0; if (fps <= 0) return;
  if (fps < cap * .86) GOV.bad++; else GOV.bad = Math.max(0, GOV.bad - 1);
  if (GOV.bad >= 3 && now - GOV.last > 8000) { GOV.bad = 0; GOV.last = now; P.govStep(); } }

/* ---------------------------------------------------------------- 11. Super light */
/* Low, plus: only the farthest and nearest parallax layers (no middle layers, no clouds), at most 24 particles, 8 sound
   voices, 4 cached story faces, and the menu scene behind the menus at half rate. Gameplay is unchanged. */
{ const q0 = window.setQuality; window.setQuality = function () { const r = q0.apply(this, arguments); if (SAVE.set.p6Ultra) { G.pcap = Math.min(G.pcap, 24); G.pq = G.pq * .6; } return r; }; }
if (typeof window.drawBG === 'function') { const d0 = window.drawBG;
  window.drawBG = function (ctx, B) { if (!SAVE.set.p6Ultra || !B || !B.layers || B.layers.length < 3) return d0.apply(this, arguments);
    const L = B.layers, cl = B.clouds; B.layers = [L[0], L[L.length - 1]]; B.clouds = null; try { return d0.apply(this, arguments); } finally { B.layers = L; B.clouds = cl; } }; }
if (typeof window.drawTitle === 'function') { const t0 = window.drawTitle; let k = 0;
  window.drawTitle = function () { if (SAVE.set.p6Ultra && G.state !== 'load' && (++k & 1)) return; return t0.apply(this, arguments); }; }
try { setQuality(); } catch (e) {}

/* ---------------------------------------------------------------- 12. what the phone is doing (shown with "Show FPS") */
/* logic and drawing time per drawn frame. Low numbers with a low FPS mean the phone's graphics chip or the browser is the limit. */
{ const tk0 = window.tick, rd0 = window.render; let tT = 0, rT = 0;
  window.tick = function () { const s = performance.now(); try { return tk0.apply(this, arguments); } finally { tT += performance.now() - s; } };
  window.render = function () { const s = performance.now(); try { return rd0.apply(this, arguments); } finally { rT += performance.now() - s; } };
  let f0 = 0; P.diag = () => { const f = RB.frames ? RB.frames() : 0, n = Math.max(1, f - f0); f0 = f; const o = { logic: +(tT / n).toFixed(1), draw: +(rT / n).toFixed(1) }; tT = rT = 0; return o; }; }
function diagTick() { const d = P.diag(); P.last = d; let e = document.getElementById('p6diag');
  if (!SAVE.set.rbShowFps) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'p6diag'; document.body.appendChild(e); }
  const pre = SAVE.set.p6Ultra ? 'ULTRA' : (RB.presetNow && RB.presetNow() || 'custom').toUpperCase();
  e.textContent = `L ${d.logic}ms · G ${d.draw}ms · ${pre} · ${OPTf()}fps · ${P.label}`; }
const OPTf = () => RB.OPT ? RB.OPT('fps') : 60;
setInterval(() => { try { govTick(); diagTick(); } catch (e) {} }, 1000);

/* ---------------------------------------------------------------- 13. gold pickup notes */
/* every coin picked up rewrote the gold note and forced a page layout (to restart a "bump" animation that another style
   rule had already switched off). In a fight that is ten or more layouts and repaints of the note per second. While a
   level is played the coins are now added up and the note is updated at most two or three times per second, without
   the forced layout. The total shown is the same. */
if (typeof UI !== 'undefined' && UI.note) { const n0 = UI.note; let pend = 0, tm = 0;
  const dur = () => (typeof NOTEK !== 'undefined' && NOTEK.gold && NOTEK.gold.dur) || 1300;
  const flush = () => { tm = 0; const v = pend; pend = 0; if (!v) return;
    const T = document.getElementById('toasts'), ex = T && T.querySelector('.note.k-gold:not(.out)');
    if (ex) { ex._v = (ex._v || 0) + v; const b = ex.querySelector('b'), s = t('n.gold', { n: ex._v }); if (b && b.textContent !== s) b.textContent = s; clearTimeout(ex._tm); ex._tm = setTimeout(() => UI.noteOut(ex), dur()); return; }
    n0.call(UI, 'gold', { t: t('n.gold', { n: v }), v }); };
  UI.note = function (kind, o) { if (kind === 'gold' && o && typeof o.v === 'number' && (G.state === 'play' || G.state === 'sync')) { pend += o.v; if (!tm) tm = setTimeout(flush, 380); return; } if (kind === 'gold' && pend) flush(); return n0.apply(this, arguments); };
  P.goldFlush = flush; }
try { const st = document.createElement('style'); st.id = 'p8css'; st.textContent = '#toasts{contain:layout style}'; document.head.appendChild(st); } catch (e) {}

/* ---------------------------------------------------------------- 14. story scenes */
/* (a) The scene background was redrawn on every screen refresh, at 60 FPS even on Low. A landscape background pans by a
       third of a pixel per frame, so most redraws produced the same picture. On Low it is now drawn only when one of its
       layers or clouds has really moved by a pixel; the starry backgrounds twinkle at 30 FPS. The picture is the same.
   (b) "filter: sepia(0)" on the full-screen background and on the portraits changes nothing you can see, but makes the
       phone's graphics chip render them through an extra filter pass on every frame. It is removed while sepia is off.
   (c) On Low only: the soft glow and drop shadow under the portraits (two blurred copies each, redone every time a mouth
       moves) are left out. */
try { const SX = window.STORYX, VN = SX && SX.VN, R = SX && SX.R;
  if (VN && R && R.bg && typeof VN.drawBG === 'function') { const d0 = VN.drawBG; let key = '', n = 0, lk = '';
    VN.drawBG = function (tm) { const q = SAVE.set.q | 0, k = this.bgKind;
      if (q > 0 || k === 'game' || k === 'black') { key = ''; lk = k; return d0.apply(this, arguments); }
      if ((k === 'stage' || k === 'flash') && this.bgB && this.bgB.layers) { const B = this.bgB, W = R.bg.width, H = R.bg.height, cx = tm * .02, t6 = tm * .06, span = BGW + 170;
        let s = k + '|' + W + 'x' + H + '|' + (B.__p6 || (B.__p6 = ++P.bgN));
        for (const l of B.layers) s += '|' + (Math.floor(cx * l.f) % BGW) + ',' + (l.top | 0) + ',' + (l.cv ? l.cv.height : 0);
        if (B.clouds) for (const c of B.clouds) s += '|' + Math.round((((c.x - cx * c.f + t6 * c.sp) % span) + span) % span);
        lk = k; if (s === key) { P.vnSkip++; return; } key = s; return d0.apply(this, arguments); }
      key = ''; if (k === lk && (++n & 1)) { P.vnSkip++; return; } lk = k; return d0.apply(this, arguments); };
    if (typeof VN.size === 'function') { const z0 = VN.size; VN.size = function () { key = ''; lk = ''; return z0.apply(this, arguments); }; } }
  /* (d) A portrait was cleared and drawn again every time its mouth or eyes "moved", 10 times a second while someone talks.
         The large expression-sheet faces have no mouth or blink frames, so it was the same picture each time, and the
         phone had to upload a 384 x 512 image again and again. A portrait is now redrawn only when its picture changes. */
  if (VN && R && R.slot && typeof VN.draw === 'function' && typeof SX.frameOf === 'function') { const dr0 = VN.draw;
    VN.draw = function (k, force) { const sd = this.slots && this.slots[k], sl = R.slot[k], cv = sl && sl.firstChild; if (!sd || force || !cv) return dr0.apply(this, arguments);
      let f = null; try { f = SX.frameOf(sd.id, sd.ex, sd.bl, sd.mo, sd.sw); } catch (e) {}
      if (f && cv.__p8f === f && cv.__p8k === k && cv.width === f.width && cv.height === f.height) { P.vnSame++; return; }
      const r = dr0.apply(this, arguments); cv.__p8f = f; cv.__p8k = k; return r; };
    if (typeof VN.open === 'function') { const o0 = VN.open; VN.open = function () { for (const k of ['L', 'R']) { const c = R.slot[k] && R.slot[k].firstChild; if (c) c.__p8f = null; } return o0.apply(this, arguments); }; } }
} catch (e) { console.warn('[PERF8] story', e); }
P.bgN = 0; P.vnSkip = 0; P.vnSame = 0; P.hidSkip = 0;
/* (e) While a story scene shows its own background, the game canvas is completely covered, yet the menu scene (with its
       animated dragon) or the paused level kept being drawn behind it. Nothing is drawn there now until the scene shows
       the game again ("@bg game") or closes. */
{ const r0 = window.render, root = document.getElementById('vn');
  window.render = function () { try { const VN = window.STORYX && STORYX.VN; if (VN && VN.active && root && root.classList.contains('on') && !root.classList.contains('gamebg') && VN.bgKind && VN.bgKind !== 'game') { P.hidSkip++; return; } } catch (e) {} return r0.apply(this, arguments); }; }
try { const st = document.createElement('style'); st.id = 'p8vn';
  st.textContent = '#vn:not(.sepia) .vbg{filter:none}#vn:not(.sepia) .vs:not(.dim):not(.morph){filter:none}html.p6q0 #vn .vs canvas{filter:none!important}';
  document.head.appendChild(st); } catch (e) {}
{ const q0 = window.setQuality; window.setQuality = function () { const r = q0.apply(this, arguments); try { document.documentElement.classList.toggle('p6q0', (SAVE.set.q | 0) === 0); document.documentElement.classList.toggle('p6q1', (SAVE.set.q | 0) === 1); } catch (e) {} return r; }; try { setQuality(); } catch (e) {} }

P.report = () => ({ tier: P.tier || SAVE.set.p6Tier, info: P.info, preset: RB.presetNow && RB.presetNow(), q: qn(), fps: RB.fps, maxSteps: P.maxSteps, sleepingPerSec: P.dzRate, sfxDropped: P.sfxDrop, cloudHeld: P.cloudHeld, netSkipped: P.netSkip, exFreed: P.exFree, musicFromDisk: window.DS4M && DS4M.fromDisk | 0, ultra: !!SAVE.set.p6Ultra, vnSkipped: P.vnSkip, vnSamePortrait: P.vnSame, hiddenFramesSkipped: P.hidSkip, gov: P.govLast || '', perFrame: P.last });
console.log('[PERF6] ready', P.label);
})();

