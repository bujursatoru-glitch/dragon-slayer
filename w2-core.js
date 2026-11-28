/* ---------------------------------------------------------------------
   2. CORE: save data, stats, drops, effects, pets, quests, server bridge
   Everything new is stored under SAVE.w, so old saves load unchanged and
   the existing local and cloud save paths carry it without any migration.
   --------------------------------------------------------------------- */
const M = window.MWU = { picks: [], ui: {}, stations: [], near: null, pe: null, hall: null };
function WS() { let w = SAVE.w; if (!w || typeof w !== 'object') w = SAVE.w = {};
  if (!w.v) { w.v = 1; }
  for (const k of ['mats', 'gear', 'up', 'eq', 'eggs', 'map', 'q', 'dq', 'wq', 'cnt', 'bian']) if (!w[k] || typeof w[k] !== 'object') w[k] = {};
  if (!Array.isArray(w.pets)) w.pets = []; if (!Array.isArray(w.titles)) w.titles = [];
  for (const ch of ['sam', 'sya']) if (!w.eq[ch]) w.eq[ch] = {};
  w.pid = w.pid || 1; w.pet = w.pet || 0; w.title = w.title || ''; w.pg = w.pg || '';
  return w; }
const rnd01 = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } };
const have = id => WS().mats[id] | 0;
const give = (id, n) => { const w = WS(); w.mats[id] = (w.mats[id] | 0) + (n || 1); };
const owned = id => { const g = GEAR[id]; if (!g) return false; return g.slot === 'sword' ? SAVE.swords.includes(id) : g.slot === 'armor' ? SAVE.armors.includes(id) : !!WS().gear[id]; };
const grant = id => { const g = GEAR[id]; if (!g || owned(id)) return false; if (g.slot === 'sword') SAVE.swords.push(id); else if (g.slot === 'armor') SAVE.armors.push(id); else WS().gear[id] = 1; return true; };
const nameOf = id => MAT[id] ? MAT[id].n : GEAR[id] ? GEAR[id].n : EGG[id] ? TR(...EGG[id].n) : PET[id] ? PET[id].n : id;
const ico = id => MAT[id] ? 'wi:m:' + id : GEAR[id] ? (GEAR[id].slot === 'sword' ? 'sword:' + id : GEAR[id].slot === 'armor' ? 'armor:' + id : 'wi:g:' + id) : EGG[id] ? 'wi:e:' + id : PET[id] ? 'wi:p:' + id : 'info';
const pct = v => Math.round(v * 100) + '%';
const mapSt = i => { const w = WS(); return w.map[i] || (w.map[i] = {}); };
const mapGet = i => WS().map[i] || {};
const inPvpNow = () => !!(G.lvl && MODE(G.lvl.i) === 'duel');
const isWorld = i => !!(STAGES[i] && STAGES[i].w);
const localIdx = () => NET.on ? (NET.role === 'host' ? NET.hi : NET.gi) | 0 : 0;
const me = () => G.players[localIdx()] || G.players[0];
const simHere = () => !(NET.on && NET.role === 'guest');

/* ---------- equipment stats ---------- */
function gearStats(id, lv) { const g = GEAR[id], o = {}; if (!g) return o; lv = lv | 0;
  for (const k in g.st) { const v = g.st[k]; o[k] = FLAT[k] ? v + (lv ? Math.max(Math.ceil(lv / 2), Math.round(v * .07 * lv)) : 0) : +(v * (lv >= 10 ? 1.5 : lv >= 5 ? 1.25 : 1)).toFixed(3); }
  return o; }
function statText(st) { return Object.keys(st).map(k => TR(...STN[k]) + ' ' + (FLAT[k] ? '+' + st[k] : (k === 'burst' || k === 'burn' || k === 'slow' || k === 'psn' || k === 'chain' ? pct(st[k]) : '+' + pct(st[k])))).join(' · '); }
function petPow(p) { const P = PET[p.k], w = WS(), pg = w.pg && owned(w.pg) ? gearStats(w.pg, w.up[w.pg]).pp || 0 : 0; return PPOW[P.t] * (1 + p.lv * .02) * (1 + (p.st | 0) * .15) * (1 + pg); }
const activePet = () => { const w = WS(); return w.pet ? w.pets.find(p => p.u === w.pet) || null : null; };
M.bonus = function (ch) { const w = WS(), B = { atk: 0, def: 0, hp: 0, mp: 0, crit: 0 }, e = SAVE.eq[ch] || {}, e2 = w.eq[ch] || {};
  if (inPvpNow()) return B;                                             /* duels stay on the old, level-synced balance */
  for (const slot of SLOTS) { if (slot === 'pet') continue; const id = slot === 'sword' ? e.sword : slot === 'armor' ? e.armor : e2[slot], g = GEAR[id]; if (!g || !owned(id)) continue;
    const st = gearStats(id, w.up[id]); if (slot === 'sword') st.atk -= g.st.atk; if (slot === 'armor') st.def -= g.st.def; for (const k in st) B[k] = (B[k] || 0) + st[k]; }
  const p = activePet(); if (p && PET[p.k]) { const pw = petPow(p), sk = PET[p.k].sk; B.atkP = pw; B.hpP = pw; if (sk === 'gold') B.gold = (B.gold || 0) + pw * 3; if (sk === 'exp') B.exp = (B.exp || 0) + pw * 3; if (sk === 'guard') B.defP = pw * 2; }
  return B; };
{ const cs0 = window.calcStats;
  window.calcStats = function (ch) { const r = cs0(ch);
    if (inPvpNow()) { const H = HERO[ch]; r.atk = Math.min(r.atk, H.atk + 19 * 1.3 + 26); r.def = Math.min(r.def, 12 + 19 * .3); r.wx = null; return r; }
    const B = M.bonus(ch); r.atk = (r.atk + B.atk) * (1 + (B.atkP || 0)); r.def = (r.def + B.def) * (1 + (B.defP || 0)); r.maxHp = Math.round((r.maxHp + B.hp) * (1 + (B.hpP || 0))); r.maxMp += B.mp; r.crit += B.crit; if (B.ult) r.ultGain *= 1 + B.ult; r.wx = B; return r; }; }
/* bonus gold and experience from gear and pets */
{ const ag0 = window.addGold; window.addGold = function (n) { const p = G.players && G.players[0], B = p && p.s && p.s.wx; if (B && B.gold && n > 0 && G.state === 'play') n = Math.round(n * (1 + B.gold)); return ag0(n); };
  const ge0 = window.gainExp; window.gainExp = function (n) { const p = G.players && G.players[0], B = p && p.s && p.s.wx; if (B && B.exp && n > 0) n = Math.round(n * (1 + B.exp)); return ge0(n); }; }

/* ---------- sprites and icons ---------- */
const SPRC = {};
const pal3 = (col, hi) => { const a = hex(col); return { a, b: hi ? hex(hi) : mul(a, 1.4), c: mul(a, .55), e: OUTL }; };
function matSpr(id) { if (SPRC[id]) return SPRC[id]; const m = MAT[id] || { sh: 'gem', col: '#ffffff' }, p = new PB(10, 10); p.bmp(SHP[m.sh], pal3(m.col), 1, 1); p.outline(OUTL); const c = p.toCanvas(); c.ax = 5; return SPRC[id] = c; }
function petSpr(k) { const key = 'pet_' + k; if (SPRC[key]) return SPRC[key]; const P = PET[k], out = [], big = P.t === 5, rows = big ? PSH.dragon : PSH[P.sh], A = hex(P.col);
  const pal = { a: mat(P.col), b: P.sh === 'fairy' ? mat('#ffffff') : mat(css(mul(A, 1.35))), c: mat(css(mul(A, .6))), w: mat(css(mul(A, .78))), h: hex('#fff0c0'), e: OUTL };
  for (let f = 0; f < 2; f++) { const p = new PB(rows[f][0].length + 2, rows[f].length + 2); p.bmp(rows[f], pal, 1, 1); p.shade(); p.outline(OUTL); out.push(p.toCanvas()); }
  return SPRC[key] = out; }
function shp16(p, rows, col, hi) { const P = pal3(col, hi); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = P[r[x]]; if (c) p.rect(x * 2, y * 2, 2, 2, c); } }); }
IDEF.wi = (p, a) => { const i = a.indexOf(':'), k = a.slice(0, i), id = a.slice(i + 1);
  if (k === 'm' && MAT[id]) shp16(p, SHP[MAT[id].sh], MAT[id].col);
  else if (k === 'g' && GEAR[id]) shp16(p, SHP[GEAR[id].slot], REG[GEAR[id].r].mats[1][2], RCOL[GEAR[id].q]);
  else if (k === 'e' && EGG[id]) shp16(p, SHP.egg, EGG[id].col);
  else if (k === 'p' && PET[id]) p.bmp(PSH[PET[id].sh][0], pal3(PET[id].col, PET[id].sh === 'fairy' ? '#ffffff' : null), 2, 3);
  else shp16(p, SHP[id] || SHP.gem, '#f2b63d'); };

/* ---------- counters and quests ---------- */
function ev(k, n) { const w = WS(); w.cnt[k] = (w.cnt[k] | 0) + (n == null ? 1 : n); }
function qval(k) { const w = WS();
  if (k.startsWith('reg')) { const r = +k.slice(3); let c = 0; for (let m = 0; m < 5; m++) if (mapGet(W0 + r * 5 + m).c) c++; return c; }
  if (k === 'maps' || k === 'full') { let c = 0; for (let i = W0; i < W0 + 50; i++) if (mapGet(i)[k === 'maps' ? 'c' : 'x']) c++; return c; }
  if (k === 'upmax') { let m = 0; for (const id in w.up) if (w.up[id] > m) m = w.up[id]; return m; }
  if (k === 'petdragon') return w.pets.some(p => PET[p.k] && PET[p.k].t === 5) ? 1 : 0;
  if (k === 'goldnow') return SAVE.gold | 0;
  return w.cnt[k] | 0; }
function period(kind) { const w = WS(), key = kind === 'd' ? DQ.key() : BOARD.keys().w, P = kind === 'd' ? w.dq : w.wq, pool = kind === 'd' ? DAILY : WEEKLY;
  if (P.k !== key) { let h = 7; for (const c of key + kind) h = (h * 31 + c.charCodeAt(0)) | 0; const r = mulberry(h), idx = pool.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    P.k = key; P.ids = idx.slice(0, 3); P.b = {}; P.c = {}; for (const i of P.ids) P.b[pool[i][0]] = w.cnt[pool[i][0]] | 0; }
  return P; }
function questList(cat) { const w = WS();
  if (cat === 'daily' || cat === 'weekly') { const kind = cat === 'daily' ? 'd' : 'w', P = period(kind), pool = kind === 'd' ? DAILY : WEEKLY;
    return P.ids.map(i => { const q = pool[i]; return { id: kind + ':' + i, cat, n: q[1], tx: q[2].map(s => s.replace('{n}', q[1])), rw: q[3], p: Math.max(0, Math.min(q[1], (w.cnt[q[0]] | 0) - (P.b[q[0]] | 0))), done: !!P.c[i] }; }); }
  return QUEST.filter(q => q.cat === cat).map(q => Object.assign({}, q, { p: Math.min(q.n, qval(q.ev)), done: !!w.q[q.id] })); }
function rewardText(rw) { const o = []; if (rw.gold) o.push(rw.gold + ' gold'); if (rw.exp) o.push(rw.exp + ' EXP'); for (const id in rw.mats || {}) o.push(rw.mats[id] + '× ' + nameOf(id)); if (rw.egg) o.push(TR(...EGG[rw.egg].n)); if (rw.item) o.push(nameOf(rw.item)); if (rw.title) o.push(TR('Title: ', 'Gelar: ') + TR(...TITLES[rw.title])); return o.join(', '); }
function reward(rw) { const w = WS(); if (rw.gold) { SAVE.gold += rw.gold; SAVE.stats.gold += rw.gold; } if (rw.exp) try { gainExp(rw.exp); } catch (e) { SAVE.exp += rw.exp; }
  for (const id in rw.mats || {}) give(id, rw.mats[id]); if (rw.egg) w.eggs[rw.egg] = (w.eggs[rw.egg] | 0) + 1; if (rw.item) grant(rw.item);
  if (rw.title && !w.titles.includes(rw.title)) { w.titles.push(rw.title); if (!w.title) w.title = rw.title; } if (rw.ach) try { unlockAch(rw.ach); } catch (e) {} }
function claim(id) { const w = WS(); let q;
  if (id[1] === ':' && (id[0] === 'd' || id[0] === 'w')) { const kind = id[0], i = +id.slice(2), P = period(kind); q = questList(kind === 'd' ? 'daily' : 'weekly').find(x => x.id === id); if (!q || q.done || q.p < q.n) return false; P.c[i] = 1; }
  else { q = QUEST.find(x => x.id === id); if (!q || w.q[id] || qval(q.ev) < q.n) return false; w.q[id] = 1; }
  reward(q.rw); saveGame(); AU.sfx('check'); UI.note('item', { t: TR('Quest reward', 'Hadiah quest'), s: rewardText(q.rw), ic: 'scroll' }); return true; }
const claimable = cat => questList(cat).filter(q => !q.done && q.p >= q.n).length;

/* ---------- server bridge (Cloud Functions). Falls back to the device when the functions are not deployed ---------- */
const SRV = { F: null, fn: null, down: 0, region: 'asia-southeast1',
  async call(name, data) { if (!CLOUD.user || !CLOUD.app || !navigator.onLine || Date.now() < this.down) return null;
    try { if (!this.fn) { this.F = await import('https://www.gstatic.com/firebasejs/' + FB_VER + '/firebase-functions.js'); this.fn = this.F.getFunctions(CLOUD.app, this.region); }
      const r = await Promise.race([this.F.httpsCallable(this.fn, name)(data || {}), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))]); return r && r.data || null; }
    catch (e) { const c = (e && e.code) || ''; if (c !== 'functions/failed-precondition' && c !== 'functions/resource-exhausted') this.down = Date.now() + 10 * 60000; console.warn('[MWU] server', name, c || e.message); return c ? { err: c } : null; } } };
M.SRV = SRV;

/* ---------- material drops ---------- */
function dropAt(x, y, id, n) { for (let i = 0; i < n; i++) M.picks.push({ id, x, y: y - 6, vx: rnd(-1.5, 1.5), vy: rnd(-3.6, -1.8), t: 0, w: 6, h: 6 }); }
function dropsFor(c, x, y) { const L = G.lvl; if (!L || MODE(L.i) === 'duel' || MODE(L.i) === 'lobby') return;
  const r = c.wr != null ? c.wr : STORYREG[L.i]; if (r == null) return; const p = G.players[0], B = (p && p.s && p.s.wx) || {}, mb = 1 + (B.mat || 0), big = c.boss || c.dragon;
  const a = 'm' + r + 'a', b = 'm' + r + 'b', cc = 'm' + r + 'c';
  if (big) { dropAt(x, y, a, 4); dropAt(x, y, b, 3); dropAt(x, y, cc, c.wfinal ? 2 : 1); }
  else if (c.mini) { dropAt(x, y, a, 3); dropAt(x, y, b, 2); if (chance(.3 * mb)) dropAt(x, y, cc, 1); }
  else if (c.champ) { dropAt(x, y, a, 2); if (chance(.45 * mb)) dropAt(x, y, b, 1); }
  else { if (chance(.32 * mb)) dropAt(x, y, a, 1); if (chance(.07 * mb)) dropAt(x, y, b, 1); } }
M.onKill = function (e) { const c = e.c; ev('kill'); if (c.champ) ev('champ'); dropsFor(c, e.x, e.y);
  const pt_ = activePet(); if (pt_ && c.exp) petExp(pt_, c.exp * .5);
  for (const p of G.players) { const B = p.s && p.s.wx; if (B && B.mpk && p.alive) p.mp = Math.min(p.s.maxMp, p.mp + B.mpk); } };
{ const die0 = Enemy.prototype.die; Enemy.prototype.die = function (o) { die0.call(this, o); try { M.onKill(this); } catch (e) { console.error('[MWU] kill', e); } }; }
function collect(k) { give(k.id, 1); ev('mat'); const s = G.stats; if (s) { s.wm = s.wm || {}; s.wm[k.id] = (s.wm[k.id] | 0) + 1; } }
function updPicksW() { const P = M.picks, L = G.lvl; for (let i = P.length - 1; i >= 0; i--) { const k = P[i]; k.t++; k.vy += .22; let near = null, nd = 1e9;
    for (const p of G.players) if (p.alive) { const d = Math.hypot(p.x - k.x, p.y - 10 - k.y); if (d < nd) { nd = d; near = p; } }
    if (near && k.t > 18 && nd < 56) { k.vx += (near.x - k.x) * .03; k.vy += (near.y - 10 - k.y) * .03; k.x += k.vx; k.y += k.vy; k.vx *= .85; k.vy *= .85; } else { k.vx *= .97; moveEnt(k); if (k.onGround) { k.vy = 0; k.vx *= .7; } }
    if (near && k.t > 10 && nd < 14) { collect(k); AU.sfx('coin'); label('+' + MAT[k.id].n.toUpperCase(), k.x, k.y - 10, MAT[k.id].col); P.splice(i, 1); }
    else if (k.t > 1500 || k.y > L.h * 16 + 40) { collect(k); P.splice(i, 1); } } }      /* loot that falls out of reach is collected, never lost */
M.sweep = function () { for (const k of M.picks) collect(k); M.picks = []; };

/* ---------- weapon and gear effects on hit (called from the player's attack) ---------- */
M.onHit = function (pl, e, d, crit, a) { const P = pl.s && pl.s.wx; if (!P || !e || e.st === 'dead') return;
  if (P.ls) pl.hp = Math.min(pl.s.maxHp, pl.hp + Math.max(1, Math.round(d * P.ls)));
  if (P.holy && crit) { pl.hp = Math.min(pl.s.maxHp, pl.hp + Math.round(pl.s.maxHp * P.holy)); sparks(pl.x, pl.y - 14, 6, 'heal', 1.4); }
  if (P.burn && chance(P.burn)) e.burn = Math.max(e.burn | 0, 150);
  if (P.slow && chance(P.slow)) { e.slow = Math.max(e.slow | 0, 140); sparks(e.x, e.y - e.h / 2, 3, 'ice', 1.2); }
  if (P.psn && chance(P.psn)) { e.psn = 240; e.psd = Math.max(1, Math.round(pl.s.atk * .1)); sparks(e.x, e.y - e.h / 2, 4, 'green', 1.2); }
  if (a && a.chain) return;
  if (P.chain && chance(P.chain)) { let n = 0; for (const o of G.enemies) { if (o === e || o.st === 'dead' || o.gone || Math.hypot(o.x - e.x, o.y - e.y) > 80) continue; try { o.hit({ dmg: Math.max(1, Math.round(d * .6)), kx: 0, ky: -1, chain: 1, src: pl }); } catch (er) {} sparks(o.x, o.y - o.h / 2, 8, 'gold', 2.4); if (++n >= 2) break; } if (n) AU.sfx('bolt'); }
  if (P.burst) { pl._wb = (pl._wb | 0) + 1; if (pl._wb % 6 === 0) { ring(e.x, e.y - e.h / 2, 'fire'); AU.sfx('fire'); for (let i = 0; i < 10; i++) fireP(e.x + rnd(-20, 20), e.y - rnd(0, 20), 1, 'fire', 2);
      for (const o of G.enemies) { if (o.st === 'dead' || o.gone || Math.hypot(o.x - e.x, o.y - e.y) > 52) continue; try { o.hit({ dmg: Math.max(1, Math.round(pl.s.atk * P.burst)), kx: (o.x > e.x ? 1 : -1) * 2, ky: -2, chain: 1, src: pl }); } catch (er) {} } } } };
/* champions that can dodge */
{ const hit0 = Enemy.prototype.hit; Enemy.prototype.hit = function (o) { const c = this.c;
    if (c.evade && o && o.src && !o.heavy && !o.chain && this.st !== 'stun' && this.st !== 'dead' && this.st !== 'intro' && (this.evT | 0) < G.time && chance(c.evade)) { this.evT = G.time + 100; this.vx = (this.x >= o.src.x ? 1 : -1) * 3.4; this.vy = -2.4; this.onGround = false; num(this.x, this.y - this.h - 4, 'DODGE', '#9ae8ff'); return 0; }
    return hit0.call(this, o); }; }
function updPoison() { for (const e of G.enemies) { if (!(e.psn > 0) || e.st === 'dead' || e.gone) continue; e.psn--; if (G.time % 4 === 0) pt(e.x + rnd(-4, 4), e.y - rnd(2, e.h), 0, -.4, 14, PC.green, 1, 0, 1);
    if (e.psn % 30 === 0) { const d = e.psd | 0 || 1; if (e.hp - d > 1 || !(e.c.boss || e.c.dragon)) { e.hp -= d; num(e.x, e.y - e.h, d, '#8ae04a'); if (e.hp <= 0 && !e.c.dragon) { e.hp = 0; try { e.die({ kx: 0, ky: 0 }); } catch (er) {} } } } } }

/* ---------- pets ---------- */
const petNeed = lv => 40 + lv * 30;
function petExp(p, n) { const w = WS(), pg = w.pg && owned(w.pg) ? gearStats(w.pg, w.up[w.pg]).pxp || 0 : 0; if (p.lv >= PMAX) return; p.xp = (p.xp || 0) + n * (1 + pg);
  let up = 0; while (p.lv < PMAX && p.xp >= petNeed(p.lv)) { p.xp -= petNeed(p.lv); p.lv++; up = 1; }
  if (up) { const o = me(); if (o) { label('PET LV ' + p.lv, o.x, o.y - 46, '#7af0ff'); for (const q of G.players) q.refresh(); } AU.sfx('check'); } }
function hatch(type) { const E = EGG[type], w = WS(); if (!E || (w.eggs[type] | 0) < 1) return null; w.eggs[type]--;
  let r = rnd01() * 100, tier = 0; for (let i = 0; i < 6; i++) { if (r < E.odds[i]) { tier = i; break; } r -= E.odds[i]; }
  const pool = Object.keys(PET).filter(k => PET[k].t === tier), k = pool[Math.floor(rnd01() * pool.length)], p = { u: w.pid++, k, lv: 1, xp: 0, st: 0 }; if (type === 'dragon' && (w.vegg | 0) > 0) { w.vegg--; p.v = 1; }
  w.pets.push(p); if (!w.pet) w.pet = p.u; ev('hatch'); if (tier >= 4) ev('hatchleg'); saveGame(); return p; }
const starCost = p => { const t = PET[p.k].t, s = p.st | 0, R = {}; R['m' + Math.min(9, t * 2) + 'b'] = 2 + s * 2; if (t >= 3) R['m' + Math.min(9, t * 2 - 1) + 'c'] = 1 + (s >> 1); return { mats: R, gold: 400 * (s + 1) * (t + 1) }; };
function petTick() { const o = me(), p = activePet(); if (!o || !p || !PET[p.k]) { M.pe = null; return; } const P = PET[p.k];
  let e = M.pe; if (!e || e.u !== p.u) e = M.pe = { u: p.u, x: o.x - 14, y: o.y - 20, cd: 90, hl: 300, face: 1 };
  const tx = o.x - o.face * 16, ty = o.y - 20 + Math.sin(G.time * .09) * 2.5 - (P.sh === 'blob' || P.sh === 'quad' || P.sh === 'golem' ? -9 : 0);
  if (Math.abs(tx - e.x) > 240) { e.x = tx; e.y = ty; } e.x += (tx - e.x) * .09; e.y += (ty - e.y) * .09; e.face = o.face;
  if (!o.alive || MODE(G.lvl.i) === 'duel' || !simHere()) return; const pw = petPow(p), sk = P.sk;
  if (sk === 'heal') { if (--e.hl <= 0) { e.hl = 480; if (o.hp < o.s.maxHp) { o.hp = Math.min(o.s.maxHp, o.hp + Math.round(o.s.maxHp * (.03 + pw * .1))); sparks(o.x, o.y - 14, 8, 'heal', 1.5); } } return; }
  if (sk !== 'bite' && sk !== 'fire' && sk !== 'ice' && sk !== 'bolt') return; if (--e.cd > 0) return;
  const R = sk === 'bite' ? 74 : 120; let best = null, bd = R; for (const q of G.enemies) { if (q.st === 'dead' || q.gone || q.st === 'intro' || !q.act && !q.c.boss) continue; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; best = q; } }
  if (!best) { e.cd = 20; return; } e.cd = sk === 'bite' ? 110 : P.t === 5 ? 120 : 170;
  const dmg = Math.max(1, Math.round(o.s.atk * (sk === 'bite' ? .5 + pw * 2 : .9 + pw * 3))), pal = sk === 'fire' ? 'fire' : sk === 'ice' ? 'ice' : sk === 'bolt' ? 'gold' : 'spark', bx = best.x, by = best.y - best.h / 2;
  for (let i = 0; i <= 6; i++) pt(e.x + (bx - e.x) * i / 6, e.y + (by - e.y) * i / 6, rnd(-.3, .3), rnd(-.3, .3), 12, PC[pal], 2, 0, 1);
  try { best.hit({ dmg, kx: (bx > o.x ? 1 : -1) * 1.5, ky: -1, chain: 1, src: o }); } catch (er) {}
  if (sk === 'fire') best.burn = Math.max(best.burn | 0, 150); else if (sk === 'ice') best.slow = Math.max(best.slow | 0, 140);
  else if (sk === 'bolt') { let n = 0; for (const q of G.enemies) { if (q === best || q.st === 'dead' || q.gone || Math.hypot(q.x - bx, q.y - best.y) > 70) continue; try { q.hit({ dmg: Math.round(dmg * .5), kx: 0, ky: -1, chain: 1, src: o }); } catch (er) {} sparks(q.x, q.y - q.h / 2, 6, 'gold', 2); if (++n >= 2) break; } }
  AU.sfx(sk === 'bite' ? 'hit' : sk === 'bolt' ? 'bolt' : sk === 'ice' ? 'ice' : 'fire'); }
function petDraw(c) { const e = M.pe, p = activePet(); if (!e || !p || !PET[p.k]) return; const P = PET[p.k], S = petSpr(p.k)[(G.time >> 3) & 1], w = S.width, h = S.height, x = Math.round(e.x), y = Math.round(e.y);
  if (P.t >= 4 && SAVE.set.q > 0 && SPR.glow && SPR.glow.gold) { const g = SPR.glow[P.sk === 'ice' ? 'ice' : 'fire'] || SPR.glow.gold; if (g && g.s) { c.globalAlpha = .45 + Math.sin(G.time * .1) * .12; c.globalCompositeOperation = 'lighter'; c.drawImage(g.s, x - g.s.ax, y - g.s.ay); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
  if (P.t === 5 && G.time % 6 === 0 && G.state === 'play') pt(e.x + rnd(-5, 5), e.y + 4, rnd(-.2, .2), rnd(-.6, -.1), 16, PC[P.sk === 'ice' ? 'ice' : P.sk === 'bolt' ? 'dark' : 'fire'], 1, 0, 1);
  c.save(); c.translate(x, y); if (e.face < 0) c.scale(-1, 1); c.drawImage(S, -(w >> 1), -(h >> 1)); c.restore(); }

/* ---------- Dragon Egg: 35% after a dragon falls. Rolled on the server when it is available ---------- */
async function dragonRoll(key) { const w = WS(); let win, src = 'loc';
  const r = await SRV.call('rollDragonEgg', { boss: String(key).slice(0, 40), map: G.lvl ? G.lvl.i : -1 });
  if (r && typeof r.win === 'boolean') { win = r.win; src = 'srv'; } else if (r && r.err === 'functions/resource-exhausted') { UI.note('info', { t: TR('Dragon Egg', 'Telur Naga'), s: TR('The server already rolled for you a moment ago.', 'Server baru saja mengundi untukmu.'), ic: 'wi:e:dragon' }); return; }
  else win = rnd01() < DRAGON_EGG_CHANCE;
  ev('droll'); if (win) { w.eggs.dragon = (w.eggs.dragon | 0) + 1; if (src === 'srv') w.vegg = (w.vegg | 0) + 1; ev('degg'); AU.sfx('levelup');
    UI.note('legend', { t: TR('DRAGON EGG!', 'TELUR NAGA!'), s: TR('The dragon left an egg behind. Hatch it at the Egg Shop.', 'Sang naga meninggalkan telur. Tetaskan di Toko Telur.'), ic: 'wi:e:dragon' }); }
  else UI.note('info', { t: TR('No egg this time', 'Belum ada telur'), s: TR('Each dragon slain has a 35% chance to leave an egg.', 'Tiap naga yang dikalahkan punya peluang 35% meninggalkan telur.'), ic: 'wi:e:dragon' });
  saveGame(); }
M.dragonRoll = dragonRoll;

/* ---------- Bian, the mysterious merchant: 10% when you enter the lobby, at most one draw per 5 minutes ---------- */
function bianStock(seed) { const r = mulberry(seed || 1), idx = BIAN_GOODS.map((_, i) => i).filter(i => !(BIAN_GOODS[i][0] === 'g' && owned(BIAN_GOODS[i][1])));
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const o = {}; idx.slice(0, 4).forEach(i => { o[i] = BIAN_GOODS[i][3]; }); return o; }
async function bianCheck() { const w = WS(), B = w.bian, now = Date.now();
  if (B.until > now && B.stock) return true; if (B.last && now - B.last < BIAN_GAP && now >= B.last) return false;
  B.last = now; let here, seed, stock = null; const r = await SRV.call('bianVisit', {});
  if (r && typeof r.here === 'boolean') { here = r.here; seed = r.seed | 0; stock = r.stock || null; B.src = 'srv'; } else { here = rnd01() < BIAN_CHANCE; seed = (rnd01() * 2147483647) | 0; B.src = 'loc'; }
  ev('bianroll'); if (here) { B.until = now + BIAN_STAY; B.seed = seed; B.stock = stock || bianStock(seed); ev('bianmeet'); } else { B.until = 0; B.stock = null; }
  saveGame(); return here; }
const bianHere = () => { const B = WS().bian; return B.until > Date.now() && !!B.stock; };
async function bianBuy(i) { const w = WS(), B = w.bian, g = BIAN_GOODS[i]; if (!bianHere() || !g || !(B.stock[i] > 0)) return 'gone'; if (SAVE.gold < g[2]) return 'gold'; if (g[0] === 'g' && owned(g[1])) return 'own';
  if (B.src === 'srv') { const r = await SRV.call('bianBuy', { i, seed: B.seed }); if (!r || r.ok !== true) return r && r.err ? 'srv' : 'srv'; }
  if (SAVE.gold < g[2] || !(B.stock[i] > 0)) return 'gold'; SAVE.gold -= g[2]; B.stock[i]--; if (g[0] === 'g') grant(g[1]); else if (g[0] === 'e') w.eggs[g[1]] = (w.eggs[g[1]] | 0) + 1; else give(g[1], 1);
  ev('bianbuy'); saveGame(); return 'ok'; }

/* ---------- Hall of Legends data: written by the server, read-only here ---------- */
async function hallLoad(force) { if (!force && M.hall && Date.now() - M.hall.t < 60000) return M.hall; const H = { t: Date.now(), legends: [], state: null, cur: { overall: [], pvp: [], boss: [] }, src: 'none' };
  if (CLOUD.db && CLOUD.m) { const m = CLOUD.m;
    try { const a = await m.getDoc(m.doc(CLOUD.db, 'hall', 'legends')); if (a.exists()) { H.legends = a.data().list || []; H.src = 'srv'; } const b = await m.getDoc(m.doc(CLOUD.db, 'hall', 'state')); if (b.exists()) { H.state = b.data(); H.src = 'srv'; } } catch (e) {}
    for (const [cat, f] of [['overall', 'lvl'], ['pvp', 'pvp'], ['boss', 'boss']]) try { const s = await m.getDocs(m.query(m.collection(CLOUD.db, 'board'), m.orderBy(f, 'desc'), m.limit(3))); H.cur[cat] = s.docs.map(d => ({ uid: d.id, name: String(d.data().name || 'Hunter').slice(0, 24), ch: d.data().ch === 'sya' ? 'sya' : 'sam', v: d.data()[f] | 0 })); } catch (e) {} }
  try { const u = CLOUD.user && CLOUD.user.uid, w = WS(); if (u) for (const l of H.legends) if (l.uid === u && l.tk && TITLES[l.tk] && !w.titles.includes(l.tk)) { w.titles.push(l.tk); saveGame(); } } catch (e) {}
  M.hall = H; return H; }
const HCAT = [['overall', 'Overall', 'legend'], ['pvp', 'PvP', 'pvpgm'], ['boss', 'Boss Slayer', 'bossking']];
