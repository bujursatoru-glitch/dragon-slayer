/* =====================================================================
   DRAGON SLAYER | NETCODE v2
   Loaded after the main script, the story engine and the 1 VS 1 module. Like those two it wraps
   existing functions; no gameplay, save, login or database path is removed or renamed.
   The transports themselves (latest-wins state, write window, bulk deletes, direct channel) live
   next to FBT / RTCT / WST in the main script. This block adds what sits on top of them:
   - connection monitor: ping, jitter, probe loss, server response time, route, quality tier
   - heartbeat with timeout and recovery on every transport
   - ordering guards: a stale snapshot or input can no longer overwrite a newer one
   - loss detection with a light resync (full snapshot) instead of a level reload
   - guest: interpolation buffer that follows the measured jitter instead of a fixed 200 ms
   - guest: movement prediction for its own hero, reconciled against the host on every snapshot
   - leaving the page or hiding the app during a duel is handled as a forfeit, not a frozen match
   Message format stays compatible with NET_PROTO 3: only optional fields and message types were added.
   ===================================================================== */
(function () {
'use strict';
const now = () => performance.now();
const PVP_STAGE = 9, FF_HIDE = 25000;
const pvLive = () => !!(NET.on && G.lvl && G.lvl.i === PVP_STAGE && G.duel && G.duel.st !== 'done' && (G.state === 'play' || G.state === 'pause' || G.state === 'sync'));

const STR = {
  en: { 'nm.ping': 'Ping', 'nm.jit': 'Jitter', 'nm.loss': 'Probe loss', 'nm.srv': 'Server response', 'nm.route': 'Route', 'nm.p2p': 'Direct (P2P)', 'nm.relay': 'Firebase relay', 'nm.ws': 'Game server', 'nm.rtc': 'Hotspot',
    'nm.q0': 'Excellent', 'nm.q1': 'Good', 'nm.q2': 'Fair', 'nm.q3': 'Poor', 'nm.q4': 'Critical', 'nm.upd': 'Updates', 'nm.buf': 'Buffer', 'nm.wait': 'measuring', 'nm.offline': 'No internet',
    'nm.pred': 'Prediction', 'nm.direct': 'Direct link', 'nm.on': 'on', 'nm.off': 'off', 'nm.next': 'Direct link applies from the next room.',
    'nm.bg': '{n} left the game screen', 'nm.back': '{n} is back', 'nm.away': 'You were away too long. The duel counts as a loss.', 'nm.partner': 'Your partner' },
  id: { 'nm.ping': 'Ping', 'nm.jit': 'Jitter', 'nm.loss': 'Probe hilang', 'nm.srv': 'Respons server', 'nm.route': 'Jalur', 'nm.p2p': 'Langsung (P2P)', 'nm.relay': 'Relay Firebase', 'nm.ws': 'Server game', 'nm.rtc': 'Hotspot',
    'nm.q0': 'Sangat baik', 'nm.q1': 'Baik', 'nm.q2': 'Cukup', 'nm.q3': 'Buruk', 'nm.q4': 'Kritis', 'nm.upd': 'Update', 'nm.buf': 'Buffer', 'nm.wait': 'mengukur', 'nm.offline': 'Tidak ada internet',
    'nm.pred': 'Prediksi', 'nm.direct': 'Jalur langsung', 'nm.on': 'aktif', 'nm.off': 'mati', 'nm.next': 'Jalur langsung berlaku mulai ruang berikutnya.',
    'nm.bg': '{n} keluar dari layar game', 'nm.back': '{n} kembali', 'nm.away': 'Kamu terlalu lama keluar. Duel dihitung kalah.', 'nm.partner': 'Rekanmu' }
};
for (const l of ['en', 'id']) for (const k in STR[l]) if (LOC[l][k] == null) LOC[l][k] = STR[l][k];

/* =====================================================================
   CONNECTION MONITOR
   Ping is a real round trip: a numbered probe travels the same route as the game state and the
   other phone answers it from its message handler (not from its frame loop). Jitter is the smoothed
   difference between consecutive round trips. Every transport here is reliable, so "loss" counts
   probes that were not answered within 3 s. Server response is the time Firebase needs to
   acknowledge a write, measured on the relay.
   ===================================================================== */
const COL = ['#7aff9a', '#b6f26a', '#ffe27a', '#ff9a4a', '#e8455a'];
const MON = NET.mon = {
  seq: 0, out: new Map(), win: [], last: 0, rtt: 0, jit: 0, loss: 0, open: false,
  reset() { this.out.clear(); this.win = []; this.last = 0; this.rtt = 0; this.jit = 0; this.loss = 0; NET.rtt = 0; },
  ping() { const t = now(), n = ++this.seq; for (const [k, v] of this.out) if (t - v > 3000) { this.out.delete(k); this.add(-1); } this.out.set(n, t); NET.send({ t: 'pi', c: t, n }); },
  pong(m) { const t = now(); let t0 = null;
    if (m.n != null) { t0 = this.out.get(m.n); this.out.delete(m.n); } else for (const [k, v] of this.out) if (v === m.c) { t0 = v; this.out.delete(k); break; }
    if (t0 == null) return; const r = t - t0; if (!(r >= 0 && r < 60000)) return;
    if (this.last) this.jit += (Math.abs(r - this.last) - this.jit) / 8; this.last = r; this.add(r); },
  add(r) { const w = this.win; w.push(r); if (w.length > 20) w.shift(); const ok = w.filter(x => x >= 0); this.loss = Math.round((w.length - ok.length) * 100 / w.length);
    if (r >= 0) { const s = ok.slice(-5).sort((a, b) => a - b); this.rtt = Math.max(1, Math.round(s[s.length >> 1])); NET.rtt = this.rtt; } UI.netChip(); },
  cat(ms) { return ms <= 80 ? 0 : ms <= 150 ? 1 : ms <= 250 ? 2 : ms <= 500 ? 3 : 4; },
  view() { const tr = NET.tr, k = tr ? tr.kind : '', p2p = !!(tr && tr.dcOK && tr.dcOK()), route = p2p ? 'p2p' : k === 'fb' ? 'relay' : k === 'ws' ? 'ws' : 'rtc', w = this.win;
    const dead = w.length >= 3 && w.slice(-3).every(x => x < 0), has = NET.peer && this.rtt > 0 && !dead, c = has ? this.cat(this.rtt) : 4;
    const col = !NET.peer ? COL[4] : has ? COL[c] : dead ? COL[4] : '#c8d0dc', tag = { p2p: 'P2P', relay: 'RELAY', ws: 'SRV', rtc: 'LAN' }[route];
    const chip = !navigator.onLine && k !== 'rtc' ? t('nm.offline') : NET.peer ? (has ? tag + ' ' + this.rtt + ' ms' : dead ? tag + ' \u2026' : tx('linked')) : (NET.link ? tx('offline') : tx('server\u2026'));
    return { route, has, dead, rtt: has ? this.rtt : 0, jit: Math.round(this.jit), loss: this.loss, srv: tr && tr.srv ? Math.round(tr.srv) : 0, cat: c, col, chip,
      hz: NET.role === 'guest' && NET.sd ? Math.round(60 / NET.sd) : NET.role === 'host' ? Math.round(60 / NET.rate) : 0, buf: NET.role === 'guest' ? Math.round(NET.delay * 16.67) : 0, pred: !!(NET.pred && NET.pred.on) }; },
  paint(v) { const el = $('#netmon'); if (!el) return; v = v || this.view(); const row = (a, b) => `<dt>${esc(a)}</dt><dd>${b}</dd>`, ms = x => x + ' ms';
    el.innerHTML = `<dl>${row(t('nm.route'), esc(t('nm.' + v.route)))}${row(t('nm.ping'), v.has ? `<span style="color:${v.col}">${ms(v.rtt)} \u00b7 ${esc(t('nm.q' + v.cat))}</span>` : esc(v.dead ? t('nm.q4') : t('nm.wait')))}${row(t('nm.jit'), v.has ? ms(v.jit) : '\u2013')}${row(t('nm.loss'), this.win.length ? v.loss + '%' : '\u2013')}${row(t('nm.srv'), v.srv ? ms(v.srv) : '\u2013')}${v.hz ? row(t('nm.upd'), v.hz + '/s' + (v.buf ? ' \u00b7 ' + ms(v.buf) : '')) : ''}</dl>
      <div class="tg"><button data-k="pred" class="${NETCFG.pred ? 'on' : ''}">${esc(t('nm.pred'))}: ${t(NETCFG.pred ? 'nm.on' : 'nm.off')}</button><button data-k="p2p" class="${NETCFG.p2p ? 'on' : ''}">${esc(t('nm.direct'))}: ${t(NETCFG.p2p ? 'nm.on' : 'nm.off')}</button></div>${this.note ? `<p>${esc(t('nm.next'))}</p>` : ''}`; },
  toggle(on) { this.open = on == null ? !this.open : on; const el = $('#netmon'); if (el) el.classList.toggle('on', this.open); if (this.open) this.paint(); else this.note = 0; }
};
UI.netChip = function () { const el = $('#netchip'); if (!el) return;
  const on = NET.on && (G.state === 'play' || G.state === 'pause' || G.state === 'sync' || this.cur === 'room' || this.cur === 'pvproom'); el.classList.toggle('on', on);
  if (!on) { if (MON.open) MON.toggle(false); return; }
  const v = MON.view(); el.innerHTML = `<i style="background:${v.col}"></i>${esc(v.chip)}`; if (MON.open) MON.paint(v); };
{ const chip = $('#netchip'), box = $('#netmon');
  if (chip) chip.addEventListener('click', e => { e.stopPropagation(); MON.toggle(); });
  if (box) box.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k; NETCFG[k] = NETCFG[k] ? 0 : 1; netcfgSave();
    if (k === 'p2p') { MON.note = 1; const tr = NET.tr; if (tr && tr.kind === 'fb') { if (!NETCFG.p2p) tr.p2pStop('off'); else { tr.p2pN = 0; tr.p2pStart(); } } }
    MON.paint(); }); }

/* =====================================================================
   HEARTBEAT, RESYNC, ROUTE CHANGES
   ===================================================================== */
const busy = () => G.state === 'load' || G.state === 'sync' || G.state === 'cut' || NET.waitResume || document.hidden;
NET.tickSlow = function () { const tr = this.tr; if (!tr) return; const t = now();
  if (tr.p2pCheck) tr.p2pCheck();
  if (!this.peer && !this.hbLost) return;
  MON.ping();
  if (busy()) { this.lastRx = t; return; }
  if (this.peer && t - this.lastRx > (tr.kind === 'rtc' ? 7000 : 12000)) { if (tr.kind !== 'rtc') this.hbLost = true; this.onPeer(false, 'No signal from partner'); } };
/* light resync: the next snapshot carries every nearby enemy and the world flags in full */
NET.softSync = function () { if (this.role !== 'host' || !this.peer) return; this.es.clear(); this.worldSig = ''; this.fullNext = 1; if (this.inGame && G.lvl) this.send({ t: 'bt', b: [...this.broken] }); };
NET.askSync = function () { const t = now(); if (this.role !== 'guest' || t - (this.askT || 0) < 1500) return; this.askT = t; this.send({ t: 'req', a: 'sync' }); };
NET.onPath = function (p) { this.path = p; MON.reset(); if (this.role === 'host') { if (this.mode === 'online' && this.tr && this.tr.kind === 'fb') this.rate = p === 'p2p' ? 3 : 4; this.softSync(); } UI.netChip(); };

{ const bg0 = NET.begin; NET.begin = function (role, mode) { const r = bg0.apply(this, arguments);
  this.sn = 0; this.iq = 0; this.inQ = 0; this.htk = 0; this.inTk = 0; this.lastK = -1; this.rn = 0; this.sa = 0; this.sd = 0; this.sj = 0; this.d0 = null; this.lostN = 0; this.hbLost = false; this.path = ''; this.fullNext = 0; this.peerHidden = false; MON.reset(); PRED.reset(); return r; }; }
{ const en0 = NET.end; NET.end = function (silent) { this.hbLost = false; this.path = ''; this.peerHidden = false; const r = en0.apply(this, arguments); MON.reset(); PRED.reset(); UI.netChip(); return r; }; }
{ const op0 = NET.onPeer; NET.onPeer = function (on, why) { if (on) { this.hbLost = false; this.inQ = 0; this.lastRx = now(); } else this.peerHidden = false; return op0.apply(this, arguments); }; }
{ const gs0 = NET.guestStart; NET.guestStart = function (m) { this.lastK = -1; this.rn = 0; this.sa = 0; PRED.reset(); return gs0.apply(this, arguments); }; }
{ const ht0 = NET.hostTick; NET.hostTick = function (prev) { this.htk = (this.htk | 0) + 1; return ht0.apply(this, arguments); }; }

/* outgoing: sequence numbers, the full-snapshot flag, and the physics the guest needs to predict its own hero */
{ const s0 = NET.send; NET.send = function (o) {
  if (o && o.t === 's') { o.n = this.sn = (this.sn | 0) + 1; if (this.fullNext) { o.full = 1; this.fullNext = 0; }
    const p = G.players[this.gi]; if (p) { const b = p.pad && p.pad.buf; o.pr = [r2(p.vx), r2(p.vy), p.onGround ? 1 : 0, p.jumps | 0, p.coy | 0, p.dropT | 0, p.slowT | 0, p.gt | 0, p.js | 0, p.landT | 0, (b && b.jump) | 0, this.inQ | 0, Math.min(999, (this.htk | 0) - (this.inTk | 0))]; } }
  else if (o && o.t === 'in') { o.q = this.iq = (this.iq | 0) + 1; PRED.sent(o.q); }
  return s0.call(this, o); }; }

/* incoming: snapshots, input and probes are handled here in one parse; everything else goes down the old chain */
NET.rxSnap = function (m) { if (this.role !== 'guest' || !G.lvl || m.L !== G.lvl.i) return;
  if (m.k <= this.lastK) return;                                  /* older than what is already queued: never overwrite newer state */
  this.lastK = m.k;
  if (m.n != null) { if (this.rn && !m.full && m.n - this.rn - 1 - (m.mc | 0) > 0) { this.lostN++; this.askSync(); } this.rn = m.n; }
  /* interpolation buffer: spacing of snapshots plus the jitter actually observed */
  const t = now(); if (this.sa) { const dk = m.k - this.sk, dev = Math.abs(t - this.sa - dk * 16.667);
    if (dk > 0 && dk < 90) { this.sd = this.sd ? this.sd + (dk - this.sd) * .12 : dk; this.sj += (Math.min(dev, 150) - this.sj) * .1;
      if (this.d0 == null) this.d0 = this.delay;                     /* never buffer longer than the old fixed value */
      const want = clamp(this.sd + (this.sj * 2.5 + 10) / 16.667, 3, Math.max(this.d0, 4)); this.delay += clamp(want - this.delay, -.08, .5); } }
  this.sa = t; this.sk = m.k;
  this.q.push(m); if (this.q.length > 40) { this.q.splice(0, this.q.length - 40); this.askSync(); }
  PRED.auth(m); };
{ const rx0 = NET.rx; NET.rx = function (raw) {
  if (this.hbLost) { this.hbLost = false;
    if (!this.peer && this.tr && (this.tr.kind !== 'fb' || this.tr.other)) { this.onPeer(true);
      /* only this phone lost the signal: the host never paused, so continue and ask for a full snapshot */
      if (this.role === 'guest' && this.inGame && G.lvl && this.lost && G.state === 'pause') { this.lost = false; G.state = 'play'; UI.show('hud'); IN.clear(); this.askSync(); } } }
  const c = raw.charCodeAt(6);                                    /* first letter of the type in {"t":"x */
  if (c === 115 || c === 105 || c === 112 || c === 118 || c === 114) { let m; try { m = JSON.parse(raw); } catch (e) { return; }
    switch (m.t) {
      case 's': this.lastRx = now(); this.rxSnap(m); return;
      case 'in': this.lastRx = now(); if (this.role === 'host') { if (m.q != null) { if (m.q <= this.inQ) return; this.inQ = m.q; this.inTk = this.htk | 0; } this.applyInput(m.m); } return;
      case 'pi': this.lastRx = now(); this.send({ t: 'po', c: m.c, n: m.n }); return;
      case 'po': this.lastRx = now(); MON.pong(m); return;
      case 'req': if (m.a === 'sync') { this.lastRx = now(); this.softSync(); return; } break;
      case 'vis': this.lastRx = now(); VIS.peer(!!m.h); return;
    } }
  return rx0.call(this, raw); }; }
{ const ap0 = NET.apply; NET.apply = function (S) { if (S.full) { this.et.clear(); this.eo.clear(); } return ap0.call(this, S); }; }

/* =====================================================================
   GUEST: MOVEMENT PREDICTION FOR ITS OWN HERO
   The host stays authoritative. Each snapshot carries the hero's physics state and the number of the
   last input the host applied. The guest keeps its own inputs per tick, starts from that host state
   and replays every input the host has not seen yet; the result is where the hero will be once
   the host catches up, and that is what gets drawn. Small corrections are blended over a few frames.
   Only walking, running, jumping, dropping through platforms and blocking are predicted. Attacks,
   dodges, skills, damage and knockback are never predicted: while the host reports any other state
   the hero is drawn exactly as the host says.
   ===================================================================== */
const HN = 128, JI = 2;
const PRED = NET.pred = {
  tk: 0, hist: new Array(HN), qt: new Map(), A: null, s: null, on: false, ex: 0, ey: 0, ox: 0, oy: 0, pa: { an: '', at: 0 }, lx: 0, ly: 0, dirty: false, b: null,
  reset() { this.A = null; this.s = null; this.on = false; this.ex = this.ey = this.ox = this.oy = 0; this.qt.clear(); this.dirty = false; this.pa.an = ''; },
  record() { const p = IN.pads[0], n = ++this.tk, pc = NET.pc; this.hist[n % HN] = { n, mx: p.mx, my: p.my, jd: !!p.down.jump, jc: pc[JI], ac: pc[0] + pc[1] + pc[3] + pc[4] + pc[5] }; },
  sent(q) { this.qt.set(q, this.tk); if (this.qt.size > 240) this.qt.delete(this.qt.keys().next().value); },
  auth(m) { const a = m.p && m.p[NET.me]; if (!a || !m.pr) { this.A = null; return; } this.A = { x: a[0], y: a[1], face: a[2], st: a[5], pr: m.pr, fresh: 1 }; },
  /* put back what the snapshot interpolation wrote, so the old code never reads a predicted value */
  restore() { if (!this.dirty) return; this.dirty = false; const p = G.players[NET.me], b = this.b; if (p && b) { p.x = b.x; p.y = b.y; p.face = b.face; p.an = b.an; } },
  from(p, A) { const r = A.pr; return { x: A.x, y: A.y, vx: r[0], vy: r[1], onGround: !!r[2], jumps: r[3], coy: r[4], dropT: r[5], slowT: r[6], gt: r[7], js: r[8], landT: r[9], jb: r[10], face: A.face, w: p.w, h: p.h, H: p.H, blk: A.st === 'block' ? 1 : 0, halt: 0, hold: 0, hitWall: 0 }; },
  /* one tick of Player.update for the states 'free' and 'block', without any side effect */
  step(s, n) { const i = this.hist[n % HN]; let mx = 0, my = 0, jd = false;
    if (i && i.n === n) { mx = i.mx; my = i.my; jd = i.jd; const pv = this.hist[(n - 1 + HN) % HN]; if (pv && pv.n === n - 1) { if (i.jc > pv.jc) s.jb = 9; if (i.ac > pv.ac) s.hold = 22; } }
    if (s.dropT > 0) s.dropT--; if (s.landT > 0) s.landT--; if (s.js > 0) s.js--; if (s.slowT > 0) s.slowT--;
    if (s.hold > 0) { s.hold--; mx = 0; s.jb = 0; }               /* an action was pressed: the host decides what happens next */
    if (s.halt) return;
    const amx = Math.abs(mx), H = s.H;
    if (s.blk) { s.vx *= .7; if (amx > .4) s.face = mx > 0 ? 1 : -1; if (my < .5 || !s.onGround) s.blk = 0; }
    else { const run = amx > .6;
      if (amx > .15) { s.face = mx > 0 ? 1 : -1; const tv = Math.sign(mx) * (run ? H.spd : H.walk) * (s.slowT > 0 ? .55 : 1); s.vx += (tv - s.vx) * (s.onGround ? .3 : .15); } else s.vx *= s.onGround ? .7 : .95;
      if (s.onGround) { s.coy = 6; s.jumps = 0; } else if (s.coy > 0) s.coy--;
      const lt = tileAt(Math.floor(s.x / 16), Math.floor((s.y - 10) / 16));
      if (((lt === 3 || lt === 7) && my < -.5 && s.vy >= -1) || (s.onGround && s.gt === 7 && my > .6)) { s.halt = 1; s.vx = 0; s.vy = 0; return; }      /* ladder: wait for the host */
      if (s.jb > 0) { s.jb = 0;
        if (my > .5 && s.onGround && (s.gt === 2 || s.gt === 7)) { s.dropT = 12; s.y += 2; s.onGround = false; }
        else if (s.coy > 0) { s.vy = -H.jump; s.coy = 0; s.jumps = 1; s.onGround = false; s.js = 5; }
        else if (s.jumps < 2) { s.vy = -H.jump * .92; s.jumps = 2; s.js = 4; } }
      if (s.vy < -1.5 && !jd) s.vy += .35;
      if (s.onGround && my > .5 && amx < .5 && s.gt !== 7 && s.hold <= 0) s.blk = 1; }
    s.vy = Math.min(7, s.vy + GRAV); const wasG = s.onGround, pvy = s.vy; moveEnt(s); clampArena(s);
    const o = G.players[1 - NET.me]; if (G.coop && o && o.alive) s.x = clamp(s.x, o.x - COOP_SPAN, o.x + COOP_SPAN);
    if (!wasG && s.onGround && pvy > 2.4) s.landT = 9; if (s.jb > 0) s.jb--; },
  apply() { const p = G.players[NET.me], A = this.A; if (!p) return;
    const ix = p.x, iy = p.y; this.b = { x: ix, y: iy, face: p.face, an: p.an };
    let ok = !!(NETCFG.pred && A && (A.st === 'free' || A.st === 'block') && p.st !== 'dead' && !G.slowmo && !(G.winT > 0) && (!G.duel || G.duel.st === 'fight')), Ts = 0;
    if (ok) { const q = A.pr[11], t0 = this.qt.get(q); if (t0 == null) ok = false;
      else { Ts = t0 + A.pr[12] - 1; const t1 = this.qt.get(q + 1); if (t1 != null && Ts > t1 - 1) Ts = t1 - 1; if (Ts > this.tk) Ts = this.tk; if (this.tk - Ts > 40) ok = false; } }
    if (ok) { let s = this.s;
      if (A.fresh || !s) { A.fresh = 0; const o = s; s = this.s = this.from(p, A); for (let n = Ts + 1; n <= this.tk; n++) this.step(s, n); if (o && this.on) { this.ex += o.x - s.x; this.ey += o.y - s.y; } }
      else this.step(s, this.tk);
      if (!this.on) { this.on = true; this.ex = ix + this.ox - s.x; this.ey = iy + this.oy - s.y; this.ox = this.oy = 0; this.pa.an = ''; }
      if (Math.abs(this.ex) > 72 || Math.abs(this.ey) > 72) this.ex = this.ey = 0;
      this.ex *= .85; this.ey *= .85; if (Math.abs(this.ex) < .05) this.ex = 0; if (Math.abs(this.ey) < .05) this.ey = 0;
      p.x = s.x + this.ex; p.y = s.y + this.ey; p.face = s.face;
      const h = this.hist[this.tk % HN], amx = h ? Math.abs(h.mx) : 0;
      let an = s.hold > 0 || s.halt ? '' : s.blk ? (A.st === 'block' ? '' : 'block') : !s.onGround ? (s.js > 0 ? 'jumpStart' : s.vy < .6 ? 'jump' : 'fall') : amx > .15 ? (amx > .6 ? 'run' : 'walk') : s.landT > 0 ? 'land' : 'idle';
      if (an === 'idle' && (p.an === 'idle' || p.an === 'breath')) an = '';
      if (an) { const pa = this.pa; if (pa.an !== an) { pa.an = an; pa.at = 0; } else pa.at++; p.an = an; p.at = pa.at; } else this.pa.an = '';
      this.lx = p.x; this.ly = p.y; this.dirty = true; }
    else { if (this.on) { this.on = false; this.s = null; this.ox = this.lx - ix; this.oy = this.ly - iy; if (Math.abs(this.ox) > 72 || Math.abs(this.oy) > 72) this.ox = this.oy = 0; }
      if (this.ox || this.oy) { this.ox *= .88; this.oy *= .88; if (Math.abs(this.ox) < .1) this.ox = 0; if (Math.abs(this.oy) < .1) this.oy = 0; p.x = ix + this.ox; p.y = iy + this.oy; this.dirty = true; } } }
};
{ const gt0 = NET.guestTick; NET.guestTick = function () { PRED.restore(); PRED.record(); return gt0.apply(this, arguments); }; }
{ const uc0 = window.updCam; window.updCam = function () { if (NET.on && NET.role === 'guest' && G.state === 'play' && G.lvl) { try { PRED.apply(); } catch (e) { PRED.reset(); NETCFG.pred = 0; console.warn('[NET] prediction disabled', e); } } return uc0.apply(this, arguments); }; }

/* =====================================================================
   APP HIDDEN, PAGE LEFT, DEVICE OFFLINE
   ===================================================================== */
const VIS = { at: 0, tm: 0, pt: 0,
  self() { if (!NET.on) return; const h = document.hidden; if (NET.peer) NET.send({ t: 'vis', h: h ? 1 : 0 });
    clearTimeout(this.tm);
    if (h) { this.at = Date.now(); this.tm = setTimeout(() => this.late(), FF_HIDE + 500); } else { this.late(); this.at = 0; NET.lastRx = now(); } },
  /* a duel cannot be stalled by leaving the app: after FF_HIDE the absent player forfeits */
  late() { if (!this.at || Date.now() - this.at < FF_HIDE || !pvLive() || !window.PVP) return; this.at = 0; UI.toast('1 VS 1', t('nm.away')); PVP.toLobby(); },
  peer(h) { const was = NET.peerHidden; NET.peerHidden = h; if (h === was) return; const n = NET.pname || t('nm.partner');
    UI.toast('Multiplayer', t(h ? 'nm.bg' : 'nm.back', { n })); clearTimeout(this.pt);
    if (h && pvLive() && window.PVP) this.pt = setTimeout(() => { if (NET.peerHidden && pvLive()) PVP.claim('dc'); }, FF_HIDE + 5000); }
};
document.addEventListener('visibilitychange', () => VIS.self());
addEventListener('pagehide', () => { if (!NET.on) return;
  try { if (pvLive() && window.PVP) PVP.forfeit(); } catch (e) {}
  try { NET.send({ t: 'bye' }); if (NET.tr && NET.tr.flush) NET.tr.flush(true); } catch (e) {} });
addEventListener('online', () => UI.netChip()); addEventListener('offline', () => UI.netChip());

window.DBG && Object.assign(window.DBG, { MON, PRED, NETCFG });
console.log('[NET] netcode v2 loaded');
})();

