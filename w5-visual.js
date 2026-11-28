/* ---------------------------------------------------------------------
   5. VISUALS: equipment drawn on the hero rig, weapon elements, auras,
      region palettes for monsters, rigged NPCs.
   The heroes are skeletal pixel rigs, so everything added here is put on the rig
   itself (helmet on the head part, gloves and boots as limb materials, sword shape)
   and baked into every animation frame. Nothing is scaled or blurred.
   --------------------------------------------------------------------- */
const HSTY = {
  cap: { rows: ['..XXXXXX..', '.XYYXXXXX.', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'Z_________'] },
  helm: { up: 1, rows: ['....GG....', '..XXGGXX..', '.XYYXXXXXX', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZZXXXXGGGG'] },
  horned: { up: 2, rows: ['G........G', 'GG......GG', '.GXXXXXXG.', '.XYYXXXXXX', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZZXXXXXGGG'] },
  crown: { up: 1, rows: ['.G.G.G.G..', '.GGWGGWGG.', '__________', '__________', '__________', '__________'] },
  circlet: { rows: ['__________', '__________', '__________', '_GGGGGGGWG', '__________'] },
  halo: { up: 2, rows: ['..WWWWWW..', '..........', '__________', '__________', '__________', '_GGGGGGGWG', '__________'] },
  hood: { side: 1, rows: ['..XXXXXX..', '.XXYYXXXX.', 'XXYXXXXXXX', 'XXXXXXXXXX', 'ZXXZ______'] },
  mask: { mask: 1, rows: ['..XXXXXX..', '.XYYXXXXX.', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZXXXXXXXXX'] },
  visor: { up: 1, visor: 1, rows: ['....GG....', '..XXGGXX..', '.XYYXXXXXX', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZZXXXXXXXX'] },
  turban: { up: 1, rows: ['...XXXX...', '..XYYXXX..', '.XXXYYXXX.', 'XYYXXXXWXX', 'XXXYYXXXXX', 'Z_________'] } };
const HELMV = { h_cap: ['cap', '#8a5a3a'], h_antler: ['horned', '#7a5a3a', '#e8dcc0'], h_sent: ['helm', '#9aa6b8', '#d8463a'], h_rune: ['circlet', '#c8a040', '#c8a040', '#7af0e0'], h_bone: ['mask', '#e0dcc8'], h_jail: ['hood', '#4a4458'], h_frost: ['crown', '#a8e0ff', '#a8e0ff', '#ffffff'],
  h_sun: ['turban', '#f0e3c2', '#ffb030', '#ffb030'], h_magma: ['visor', '#3a2a38', '#ff8a30'], h_drag: ['helm', '#a82228', '#ffd060'], h_shade: ['hood', '#3a1a5a'], h_storm: ['helm', '#3a6ac8', '#ffe040'], h_halo: ['halo', '#ffd060', '#ffd060', '#fff6c0'], h_elder: ['horned', '#c8922a', '#fff0c0'], h_tiara: ['circlet', '#ffd060', '#ffd060', '#ff8ac8'] };
const GLVC = { g_leather: '#6a4a34', g_climb: '#8a8a6a', g_bone: '#e0dcc8', g_frost: '#8ac8e8', g_magma: '#c8401a', g_wyrm: '#a82228', g_shade: '#4a2a78', g_elder: '#e0a830' };
const BOTC = { b_trail: '#5a3e2c', b_ruin: '#7a7a5a', b_snow: '#c8e0f0', b_sand: '#d0a468', b_ember: '#8a2a18', b_shadow: '#3a2a5a', b_cloud: '#f0f0ff', b_dragon: '#c8922a' };
function helmHead(head, spec) { const st = HSTY[spec[0]]; if (!st) return head; const up = st.up | 0, bmp = head.bmp.map(r => r.split('')), pal = Object.assign({}, head.pal), X = hex(spec[1]);
  pal.X = X; pal.Y = mul(X, 1.35); pal.Z = mul(X, .6); pal.G = hex(spec[2] || '#ffd060'); pal.W = hex(spec[3] || '#ffffff');
  const top = []; for (let k = 0; k < up; k++) top.push(st.rows[k].split('').map(c => c === '_' ? '.' : c));
  for (let k = 0; k < 5; k++) { const o = st.rows[up + k]; for (let x = 0; x < 10; x++) if (o[x] !== '_') bmp[k][x] = o[x]; }
  if (st.side) for (let y = 5; y <= 8; y++) { bmp[y][0] = 'Z'; bmp[y][1] = 'X'; }
  if (st.mask) for (let y = 5; y <= 7; y++) for (let x = 3; x < 10; x++) { const c = bmp[y][x]; if (c === 's' || c === 'S' || c === 'b') bmp[y][x] = y === 7 ? 'Z' : 'X'; }
  if (st.visor) for (let x = 4; x < 10; x++) { const c = bmp[6][x]; if (c === 's' || c === 'S' || c === 'e') bmp[6][x] = 'G'; }
  const faces = {}; if (!st.mask && !st.visor) for (const k in head.faces || {}) faces[k] = head.faces[k].map(q => [q[0], q[1] + up, q[2]]);
  return { ax: head.ax, ay: head.ay + up, bmp: top.concat(bmp).map(r => r.join('')), pal, faces, up }; }
const matB = c => mat(css(mul(c, .74)), css(c), css(mul(c, .45)));
const FXC = { fire: ['#ff8a30', 'fire', 'fire'], ice: ['#8ae8ff', 'ice', 'ice'], bolt: ['#ffe040', 'gold', 'gold'], shadow: ['#b060ff', 'dark', 'violet'], light: ['#fff0a0', 'gold', 'white'], poison: ['#8ae04a', 'green', 'green'] };
function swordFx(id) { const s = SWORDS[id] || {}, g = GEAR[id], st = (g && g.st) || {}, e = s.elem; return e === 'fire' ? 'fire' : e === 'ice' ? 'ice' : e === 'bolt' ? 'bolt' : (e === 'leech' || e === 'bane') ? 'shadow' : st.psn && !st.ls ? 'poison' : st.holy ? 'light' : st.ls ? 'shadow' : st.boss ? 'fire' : ''; }
const extras = ch => !(NET.on && NET.hero && ch !== NET.hero);
function auraOf(ch) { let q = -1; const e = SAVE.eq[ch] || {}, e2 = WS().eq[ch] || {}; for (const id of [e.sword, e.armor, e2.helm, e2.glove, e2.boot, e2.acc, e2.relic]) { if (!id) continue; const g = GEAR[id];
    if (g) { if (owned(id)) q = Math.max(q, g.q); } else if ((SWORDS[id] && SWORDS[id].leg) || (ARMORS[id] && ARMORS[id].leg)) q = Math.max(q, 3); } return q >= 5 ? 'dragon' : q >= 4 ? 'mythic' : q >= 3 ? 'legend' : ''; }
M.lookKey = ch => { if (!extras(ch)) return ''; const e2 = WS().eq[ch] || {}; return '|' + [e2.helm, e2.glove, e2.boot, e2.acc, e2.relic].map(x => x || '').join(','); };
/* called by bakeHero with the rig the game built from sword and armor; returns the same rig wearing the rest */
M.dress = function (ch, R, e) { try { const g = GEAR[e.sword], e2 = extras(ch) ? WS().eq[ch] || {} : {};
    if (g) { const q = g.q, fx = swordFx(e.sword), big = e.sword === 'magma' || e.sword === 'firstflame' || e.sword === 'gloom' || e.sword === 'wyrm';
      for (const k of ['w1', 'w2']) { const w = R[k]; if (!w || w.kind !== 'sword') continue; R[k] = Object.assign({}, w, { len: w.len + [0, 0, 1, 2, 3, 3][q], wide: w.wide + (big && w.wide > 1 ? 1 : 0) }); if (fx) R[k].gem = hex(FXC[fx][0]); if (q >= 3) { const gc = hex(q === 3 ? '#ffd060' : q === 4 ? '#ff8ac8' : '#ff5a2a'); R[k].guard = gc; if (R[k].pommel != null) R[k].pommel = gc; } } }
    if (e2.glove && GLVC[e2.glove] && owned(e2.glove)) { const c = mat(GLVC[e2.glove]); R.m.fore = R.m.hand = c; R.back.fore = R.back.hand = matB(c); }
    if (e2.boot && BOTC[e2.boot] && owned(e2.boot)) { const c = mat(BOTC[e2.boot]); R.m.shin = c; R.back.shin = matB(c); }
    if (e2.helm && HELMV[e2.helm] && owned(e2.helm)) { const h = helmHead(R.head, HELMV[e2.helm]); if (R.scarf && h.up) R.scarf = Object.assign({}, R.scarf, { dy: (R.scarf.dy || 0) + h.up }); R.head = h; } } catch (er) { console.error('[MWU] dress', er); } return R; };

/* element glow: bake the hero a second time with the blade in a marker colour; the pixels that differ are the blade,
   in every frame of every animation. That gives a glow sheet and the sword tip position per frame. */
const FXS = {}, MKC = hex('#ff00fe');
function gearSpr(id) { const key = 'gs_' + id; if (SPRC[key]) return SPRC[key]; const g = GEAR[id], p = new PB(10, 10); p.bmp(SHP[g.slot], pal3(REG[g.r].mats[1][2], RCOL[g.q]), 1, 1); p.outline(OUTL); return SPRC[key] = p.toCanvas(); }
M.dressed = function (ch, H, e, R) { const F = FXS[ch] = { fx: '', au: '', glow: null, tips: null, acc: null, relic: null };
  try { const e2 = extras(ch) ? WS().eq[ch] || {} : {}; F.fx = swordFx(e.sword); F.au = extras(ch) ? auraOf(ch) : ''; if (e2.acc && owned(e2.acc)) F.acc = gearSpr(e2.acc); if (e2.relic && owned(e2.relic)) F.relic = gearSpr(e2.relic);
    if (!F.fx || !(SAVE.set.q > 0)) return; const S = HSHEET[ch], mk = { blade: MKC, edge: MKC, fuller: MKC }, R2 = Object.assign({}, R, { w1: Object.assign({}, R.w1, mk) }); if (R.w2) R2.w2 = Object.assign({}, R.w2, mk);
    const S2 = bakeAll(R2, H.anims, HFW, HFH, HOX, HOY), W = S.cv.width, Hh = S.cv.height, a = S.cv.getContext('2d').getImageData(0, 0, W, Hh).data, b = S2.cv.getContext('2d').getImageData(0, 0, W, Hh).data;
    const gc = mkCanvas(W, Hh), gx = gc.getContext('2d'), gd = gx.createImageData(W, Hh), o = gd.data, col = hex(FXC[F.fx][0]), cr = col & 255, cg = col >> 8 & 255, cb = col >> 16 & 255, fw = S.fw, fh = S.fh, tips = [], cx0 = S.ox, cy0 = S.oy - 26;
    const set = (i, al) => { if (o[i + 3] >= al) return; o[i] = cr; o[i + 1] = cg; o[i + 2] = cb; o[i + 3] = al; };
    const nF = Math.floor(W / fw) * Math.floor(Hh / fh); for (let f = 0; f < nF; f++) { const fx0 = (f % S.cols) * fw, fy0 = Math.floor(f / S.cols) * fh; let best = -1, tx = 0, ty = 0, n = 0, sx = 0, sy = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = ((fy0 + y) * W + fx0 + x) * 4; if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue; if (!a[i + 3]) continue;
        set(i, 235); if (x > 0) set(i - 4, 95); if (x < fw - 1) set(i + 4, 95); if (y > 0) set(i - W * 4, 95); if (y < fh - 1) set(i + W * 4, 95);
        const d = (x - cx0) * (x - cx0) + (y - cy0) * (y - cy0); if (d > best) { best = d; tx = x; ty = y; } n++; sx += x; sy += y; }
      tips.push(n ? [tx, ty, Math.round(sx / n), Math.round(sy / n)] : null); }
    gx.putImageData(gd, 0, 0); F.glow = { cv: gc, meta: S.meta, cols: S.cols, fw, fh, ox: S.ox, oy: S.oy }; F.tips = tips; } catch (er) { console.error('[MWU] weapon effect', er); } };
function fxTick(p) { const F = FXS[p.ch], q = SAVE.set.q | 0; if (!F || q < 1 || !p.alive || p.S !== HSHEET[p.ch] || inPvpNow() && q < 2) return; const t = G.time, slow = q === 1 ? 2 : 1;
  if (F.tips && F.fx) { const tp = F.tips[animFrame(p.S, p.an, p.at)]; if (tp) { const atk = p.st === 'atk' || p.st === 'spc' || p.st === 'ult', pal = PC[FXC[F.fx][1]], W = (px, py) => [p.x + p.face * (px - p.S.ox), p.y - p.S.oy + py];
      const emit = (px, py) => { const w = W(px, py), k = F.fx; if (k === 'fire') pt(w[0], w[1], rnd(-.25, .25), rnd(-1, -.35), rndi(10, 18), pal, chance(.3) ? 2 : 1, -.02, 1); else if (k === 'ice') pt(w[0], w[1], rnd(-.3, .3), rnd(-.1, .5), rndi(12, 20), pal, 1, .02, 1); else if (k === 'bolt') pt(w[0] + rnd(-3, 3), w[1] + rnd(-3, 3), rnd(-1.4, 1.4), rnd(-1.4, 1.4), rndi(4, 8), pal, 1, 0, 1); else if (k === 'shadow') pt(w[0], w[1], rnd(-.2, .2), rnd(-.6, -.15), rndi(14, 22), pal, chance(.4) ? 2 : 1, -.01, 1); else if (k === 'light') pt(w[0] + rnd(-2, 2), w[1] + rnd(-2, 2), 0, rnd(-.3, -.05), rndi(10, 16), pal, 1, 0, 1); else pt(w[0], w[1], rnd(-.15, .15), rnd(.1, .5), rndi(12, 18), pal, 1, .04, 1); };
      if (atk) { emit(tp[0], tp[1]); if (t % slow === 0) emit((tp[0] + tp[2]) >> 1, (tp[1] + tp[3]) >> 1); } else if (t % (4 * slow) === 0) emit(chance(.6) ? tp[0] : tp[2], chance(.6) ? tp[1] : tp[3]); } }
  if (F.au && t % (F.au === 'dragon' ? 4 : 9) * 1 === 0 && t % slow === 0) { if (F.au === 'dragon') { fireP(p.x + rnd(-9, 9), p.y - rnd(0, 8), 1, 'fire', .8); if (t % 12 === 0) pt(p.x + rnd(-10, 10), p.y - rnd(4, 24), 0, -.5, 20, PC.gold, 1, -.005, 1); } else pt(p.x + rnd(-10, 10), p.y - rnd(0, 10), 0, rnd(-.6, -.3), 22, F.au === 'mythic' ? PC.dark : PC.gold, 1, -.005, 1); } }
function auraBack(c, p, F) { const t = G.time, k = F.au, g = k && SPR.glow[k === 'legend' ? 'gold' : k === 'mythic' ? 'violet' : 'red'];
  if (g) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3 + Math.sin(t * .08) * .1; c.drawImage(g.m, Math.round(p.x - g.m.ax), Math.round(p.y - 15 - g.m.ay)); if (k === 'dragon') { c.globalAlpha = .16 + Math.sin(t * .05) * .06; c.drawImage(g.l, Math.round(p.x - g.l.ax), Math.round(p.y - 15 - g.l.ay)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const n = k === 'dragon' ? 10 : k === 'mythic' ? 8 : 6; for (let i = 0; i < n; i++) { const a = t * .05 + i * TAU / n, s = Math.sin(a); if (s >= 0) continue; c.fillStyle = k === 'legend' ? '#ffe27a' : k === 'mythic' ? '#ff8ae0' : i & 1 ? '#ffd060' : '#ff5a2a'; c.fillRect(Math.round(p.x + Math.cos(a) * 14), Math.round(p.y - 1 + s * 3), 1, 1); } }
  if (F.relic) { const a = t * .045; if (Math.sin(a) < 0) c.drawImage(F.relic, Math.round(p.x + Math.cos(a) * 15 - 5), Math.round(p.y - 18 + Math.sin(a) * 5 - 5)); } }
function auraFront(c, p, F) { const t = G.time, k = F.au;
  if (F.glow) { c.globalCompositeOperation = 'lighter'; drawSprite(c, F.glow, p.an, p.at, p.x, p.y, p.face, null, .5 + Math.sin(t * .2) * .22); c.globalCompositeOperation = 'source-over'; }
  if (k) { const n = k === 'dragon' ? 10 : k === 'mythic' ? 8 : 6; for (let i = 0; i < n; i++) { const a = t * .05 + i * TAU / n, s = Math.sin(a); if (s < 0) continue; c.fillStyle = k === 'legend' ? '#ffe27a' : k === 'mythic' ? '#ff8ae0' : i & 1 ? '#ffd060' : '#ff5a2a'; c.fillRect(Math.round(p.x + Math.cos(a) * 14), Math.round(p.y - 1 + s * 3), 1, 1); } }
  if (F.acc) c.drawImage(F.acc, Math.round(p.x - p.face * 12 - 5), Math.round(p.y - 37 + Math.sin(t * .07) * 2));
  if (F.relic) { const a = t * .045; if (Math.sin(a) >= 0) c.drawImage(F.relic, Math.round(p.x + Math.cos(a) * 15 - 5), Math.round(p.y - 18 + Math.sin(a) * 5 - 5)); } }
{ const pd0 = Player.prototype.draw; Player.prototype.draw = function (c) { const F = FXS[this.ch], on = F && (SAVE.set.q | 0) > 0 && this.alive && this.S === HSHEET[this.ch], blink = this.inv > 0 && this.st !== 'dodge' && this.st !== 'ult' && (G.time >> 1 & 1);
    if (on && !blink) try { auraBack(c, this, F); } catch (e) {} pd0.call(this, c); if (on && !blink) try { auraFront(c, this, F); } catch (e) {} }; }
M.fxTick = () => { for (const p of G.players) try { fxTick(p); } catch (e) {} };

/* ---------- monsters: a real palette per region instead of a colour overlay ---------- */
const RHUE = [null, [95, .45, .85, 1], [275, .5, 1, .85], [195, .7, .9, 1.15], [38, .65, 1, 1.1], [8, .7, 1.2, .9], [350, .5, 1.1, 1], [265, .8, 1, .72], [52, .55, .8, 1.25], [45, .7, 1.25, 1.05]];
function recolor(cv, R) { if (!R) return; const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height), a = d.data, th = R[0] / 360, k = R[1];
  const h2 = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < .2) continue;
    let h = 0, s = 0, l = (mx + mn) / 2; if (mx !== mn) { const dd = mx - mn; s = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn); h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h /= 6; }
    let dh = th - h; if (dh > .5) dh -= 1; if (dh < -.5) dh += 1; h = (h + dh * k + 1) % 1; s = Math.min(1, s * R[2] + (s < .25 ? .3 * k : 0)); l = Math.min(.97, l * R[3]);
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; a[i] = Math.round(h2(p, q, h + 1 / 3) * 255); a[i + 1] = Math.round(h2(p, q, h) * 255); a[i + 2] = Math.round(h2(p, q, h - 1 / 3) * 255); }
  x.putImageData(d, 0, 0); }
{ const ea0 = window.enemyArtJob; window.enemyArtJob = function (key) { const k = String(key), i = k.indexOf('@'); if (i < 0) return ea0(key); const B = ea0(k.slice(0, i)); B.wr = +k.slice(i + 1); return B; };
  const so0 = window.sheetOf; window.sheetOf = function (B) { const S = so0(B); try { if (B && B.wr) recolor(S.cv, RHUE[B.wr]); } catch (e) { console.error('[MWU] recolor', e); } return S; }; }

/* ---------- NPCs built on the hero rig: same proportions and animation quality as the playable characters ---------- */
const NPCS = {}, NPCF = {};
const TIO_HEAD = { ax: 5, ay: 10, bmp: ['..........', '..hhhhhh..', '.hhssssss.', 'hhssssssss', 'hsssssbbbs', 'hsSssssess', 'hsSSsssess', '.hBBBBBBm.', '..BBBBBBB.', '...BBBBB..'], pal: { h: hex('#3a2a20'), s: hex('#d8a070'), S: hex('#b07a4e'), e: hex('#1a1224'), b: hex('#3a2a20'), m: hex('#8a4a3a'), B: hex('#5a3a20') }, faces: {} };
function npcSheet(k) { if (NPCS[k]) return NPCS[k]; const A = HERO.sam.anims; let R, sub;
  if (k === 'tio') { R = samRig({ blade: '#8a8f9c', edge: '#c8ccd6', fuller: '#6a6f7c' }, { col: '#7a3a22' }); R.w1 = Object.assign({}, R.w1, { len: 6, wide: 3, guard: hex('#5a3a22'), gem: hex('#5a3a22'), pommel: hex('#5a3a22'), gl: 6 }); R.head = TIO_HEAD; const sk = mat('#d8a070'); R.m.fore = R.m.hand = sk; R.back.fore = R.back.hand = matB(sk); R.scarf = Object.assign({}, R.scarf, { cols: ['#5a4a3a', '#3a2a20'] }); sub = { idle: A.idle, heavy: A.heavy }; }
  else { R = samRig({ blade: '#7a5236', edge: '#9a6a3e', fuller: '#7a5236' }, { col: '#4a2a78' }); R.w1 = Object.assign({}, R.w1, { len: 15, wide: 1, guard: hex('#ffd060'), gem: hex('#ffe27a'), gw: 1 }); const h = helmHead(R.head, ['hood', '#3a1a5a']); h.pal = Object.assign({}, h.pal, { e: hex('#ffe27a'), s: hex('#b89078'), S: hex('#8a6450') }); h.faces = {}; R.head = h; R.scarf = Object.assign({}, R.scarf, { cols: ['#ffd060', '#c8922a'] }); sub = { idle: A.idle, breath: A.breath }; }
  return NPCS[k] = bakeAll(R, sub, HFW, HFH, HOX, HOY); }
function npcFrame(k, an, t) { const S = npcSheet(k), f = animFrame(S, an, t), key = k + f; if (NPCF[key]) return NPCF[key]; const c = mkCanvas(S.fw, S.fh); c.getContext('2d').drawImage(S.cv, (f % S.cols) * S.fw, Math.floor(f / S.cols) * S.fh, S.fw, S.fh, 0, 0, S.fw, S.fh); return NPCF[key] = c; }
M.npcFrame = npcFrame;
M.npcImg = k => { const key = 'pi_' + k; if (SPRC[key]) return SPRC[key]; try { const f = npcFrame(k, 'idle', 0), c = mkCanvas(104, 112), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(f, HOX - 13, HOY - 38, 26, 28, 0, 0, 104, 112); return SPRC[key] = c.toDataURL(); } catch (e) { return ''; } };
M.dbg = { FXS, petSpr, recolor };
addEventListener('gesturestart', e => e.preventDefault());
