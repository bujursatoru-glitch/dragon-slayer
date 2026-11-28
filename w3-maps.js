/* ---------------------------------------------------------------------
   3. WORLD: monsters, 50 maps, lobby, Hall of Legends, per-frame logic
   --------------------------------------------------------------------- */
const reg = (k, en, id) => { LOC.en[k] = en; LOC.id[k] = id == null ? en : id; };
Object.assign(DPAL, {
  gold: { B: ['#c8922a', '#ffd86a', '#7a5210'], B2: '#9a6a18', BL: ['#fff0c0', '#ffffff', '#c8a860'], HN: ['#5a3a1a', '#8a6a3a', '#2a1808'], G: '#ffffff', DK: '#3a2408', EYE: '#7af0ff', EYE2: '#2a9ae0', M1: '#5a2a08', M2: '#ffd060', GL: '#ffe89a' },
  storm: { B: ['#3a6ac8', '#8ac8ff', '#1a2a6a'], B2: '#2a4a98', BL: ['#ffe27a', '#ffffff', '#c8a040'], HN: ['#e8f0ff', '#ffffff', '#8a9ac0'], G: '#ffe27a', DK: '#0e1430', EYE: '#ffe040', EYE2: '#ffffff', M1: '#10204a', M2: '#8ae8ff', GL: '#b0e8ff' },
  void: { B: ['#3a1a6a', '#7a4ad0', '#1a0a38'], B2: '#2a1250', BL: ['#c8a040', '#ffe27a', '#7a5a1a'], HN: ['#e0d0ff', '#ffffff', '#8a70c0'], G: '#ffd060', DK: '#0e0420', EYE: '#ff5a2a', EYE2: '#ffd040', M1: '#1a0630', M2: '#c060ff', GL: '#d090ff' } });
window.DRGX = window.DRGX || {};

/* ---------- monsters: every region has its own named variants, champions, mini bosses and bosses ---------- */
const BHP = r => Math.round(700 * HS[r] * 1.25), BDM = r => Math.round(16 * DS[r]);
REG.forEach((R, r) => { const hs = HS[r], ds = DS[r], gs = 1 + .5 * r;
  const put = (key, base, n, o, f) => { const b = ENEMY[base], e = Object.assign({}, b, { n, wr: r, wb: base }, f || {});
    e.hp = o.hp || Math.round(b.hp * hs * (o.hpM || 1)); e.dmg = o.dmg || Math.round(b.dmg * ds * (o.dmgM || 1)); e.exp = Math.round((o.xp || b.exp * hs) * (o.xpM || 1)); e.gold = Math.round((o.gd || b.gold * gs) * (o.xpM || 1));
    if (r > 0 && e.art && e.art.indexOf('@') < 0) e.art = e.art + '@' + r; ENEMY[key] = e; reg('en.' + key, n); if (e.boss && !e.dragon && MOVES[base]) MOVES[key] = MOVES[base]; return e; };
  R.pool.forEach((b, j) => { put('w' + r + '_' + b, b, R.nm[j], {});
    const A = AFFIX[(r + j) % AFFIX.length], x = A[1], B0 = ENEMY[b], f = { champ: 1, elite: '#ffe27a' };
    if (x.spdM && B0.spd) f.spd = +(B0.spd * x.spdM).toFixed(2); if (x.cdm) f.cdm = x.cdm; if (x.armor) f.armor = 1; if (x.block) f.block = Math.max(B0.block || 0, x.block); if (x.evade) f.evade = x.evade;
    if (B0.atk && B0.range && B0.atk[0].box) f.atk = B0.atk.concat([Object.assign({}, B0.atk[0], { lunge: (B0.atk[0].lunge || 1) + 3, rng: [30, 95], cd: 100, knock: 1 })]);
    put('w' + r + '_' + b + '_c', b, A[0] + ' ' + R.nm[j], { hpM: 2.2 * (x.hpM || 1), dmgM: 1.15 * (x.dmgM || 1), xpM: 3 }, f); });
  put('w' + r + '_mini', R.mini[0], R.mini[1], { hp: Math.round(BHP(r) * .3), xp: 70 * hs, gd: 50 * gs }, { mini: 1 });
  put('w' + r + '_guard', R.guard[0], R.guard[1], { hp: Math.round(BHP(r) * .48), dmgM: 1.1, xp: 110 * hs, gd: 80 * gs }, { mini: 1, elite: '#ff8a50' });
  if (R.sub) { const dr = !!ENEMY[R.sub[0]].dragon; put('w' + r + '_sub', R.sub[0], R.sub[1], { hp: Math.round(BHP(r) * (dr ? .85 : .72)), dmg: Math.round(BDM(r) * .9), xp: 160 * hs, gd: 120 * gs }, Object.assign({ elite: undefined, dn: R.sub[1].split(',')[0].toUpperCase() }, dr ? { pal: r === 8 ? 'storm' : 'gold', gm: .85 } : {})); }
  const dr = !!ENEMY[R.boss[0]].dragon, fin = r === 9;
  put('w' + r + '_boss', R.boss[0], R.boss[1], { hp: fin ? 34000 : Math.round(BHP(r) * (dr ? 1.3 : 1)), dmg: fin ? 92 : BDM(r), xp: 260 * hs, gd: 200 * gs }, Object.assign({ wfinal: 1, elite: undefined, dn: R.boss[1].split(',')[0].toUpperCase() }, dr ? { pal: fin ? 'void' : 'silver', gm: fin ? .55 : .75, rain: 1, dmus: fin ? 1 : 0, phases: fin ? 4 : 3 } : {})); });
reg('en.w7_shade', 'Shade', 'Bayangan'); ENEMY.w7_shade = Object.assign({}, ENEMY.w7_assassin, { n: 'Shade', hp: Math.round(ENEMY.w7_assassin.hp * .5), exp: 0, gold: 0, elite: '#6040c0', shade: 1 });

/* ---------- map generator: region style + map profile + seeded layout, so both co-op players build the same map ---------- */
const BAGX = [['plain', 'plats'], ['trap', 'trap', 'ladder'], ['trap', 'spikes', 'steps'], ['gap', 'trap', 'hop'], ['spikes', 'fight', 'plain'], ['trap', 'gap', 'bridge'], ['tower', 'tower', 'trap'], ['fight', 'hop', 'spikes'], ['hop', 'hop', 'bridge', 'tower'], ['fight', 'trap', 'bridge', 'tower']];
const PROF = [['plain', 'plain'], ['hop', 'gap'], ['trap', 'spikes'], ['tower', 'ladder', 'fight'], ['fight', 'fight']];
function hiddenRoom(b, dx) { const x0 = b.sx + dx; for (let i = 0; i < 6; i++) for (let j = 1; j <= 3; j++) b.set(x0 + i, b.g - j, 1); for (let i = 1; i < 5; i++) for (let j = 1; j <= 2; j++) b.set(x0 + i, b.g - j, 0); b.set(x0, b.g - 1, 6); b.set(x0, b.g - 2, 6); b.o.chests.push({ kind: 'legend', x: (x0 + 3) * 16 + 8, y: b.g * 16, loot: {}, wh: 1 }); }
function genMap(b, r, m) { const R = REG[r], rng = b.rng, ri = (a, c) => a + Math.floor(rng() * (c - a + 1)), pk = a => a[Math.floor(rng() * a.length)], E = k => 'w' + r + '_' + k;
  const fly = k => ENEMY[k].fly || ENEMY[k].hover, gapK = R.gap === 'spike' ? 'spike' : 'water', dens = (m > 1 ? 1 : 0) + (r > 5 ? 1 : 0);
  const foe = (dx, dy) => { const k = pk(R.pool); b.e(E(k), dx, (dy || 0) + (fly(k) ? ri(3, 5) : 0)); }, foes = (n, a, c, dy) => { for (let i = 0; i < n; i++) foe(ri(a, c), dy); };
  const champ = dx => { const k = R.pool[(m + r) % R.pool.length]; b.e(E(k) + '_c', dx, fly(k) ? 4 : 0); }, lootG = () => ({ gold: Math.round((30 + ri(0, 30)) * (1 + r * .6)) });
  const trapK = R.mech === 'arrows' ? 'arrow' : (r === 2 || r === 3) ? 'drop' : (r === 5 || r === 9) ? 'jet' : r === 6 ? pk(['jet', 'drop']) : pk(['jet', 'drop', 'arrow']);
  const S = {
    plain() { b.flat(ri(12, 16)); foes(1 + dens, 4, 11); if (rng() < .6) b.pot(ri(1, 3)); if (rng() < .4) b.crate(ri(8, 11)); },
    steps() { const up = rng() < .5; for (let i = 0; i < 3; i++) { if (up && b.g > 10) b.up(1); else if (!up && b.g < 15) b.down(1); b.flat(ri(5, 7)); if (rng() < .8) foe(ri(2, 4)); } },
    gap() { b.flat(ri(8, 10)); foes(1 + dens, 3, 7); b.gap(ri(3, 4), gapK); b.flat(ri(8, 11)); foes(1, 3, 7); },
    hop() { b.flat(6); const n = ri(2, 3); for (let i = 0; i < n; i++) { b.gap(5, gapK).plat(1, 1, 3); b.flat(ri(3, 5)); if (rng() < .5) foe(1); } b.flat(6); foes(1 + dens, 1, 4); },
    plats() { b.flat(ri(14, 16)); b.plat(3, 3, 4); foes(1 + dens, 3, 12); if (rng() < .7) b.chest('wood', 5, lootG(), 3); else b.crate(5, 3); if (rng() < .5) b.plat(9, 5, 3); },
    ladder() { b.flat(16); b.ladder(11, 5).plat(12, 5, 4); b.chest(rng() < .35 ? 'gold' : 'wood', 14, Object.assign(lootG(), rng() < .5 ? { potion: 1 } : {}), 5); foes(1 + dens, 2, 9); },
    spikes() { b.flat(ri(12, 14)); b.spikes(ri(3, 5), 2); if (rng() < .5) b.spikes(9, 2); foes(1 + dens, 6, 8); },
    trap() { b.flat(ri(14, 16)); if (trapK === 'arrow') { b.trap('arrow', 13, 1, { dir: -1 }); if (rng() < .5) b.trap('arrow', 1, 2, { dir: 1 }); } else if (trapK === 'drop') { b.trap('drop', ri(3, 5), 6); b.trap('drop', ri(8, 11), 6); } else { b.trap('jet', ri(3, 5)); b.trap('jet', ri(8, 11)); } foes(1 + dens, 5, 9); },
    fight() { b.flat(18); champ(11); foes(1 + dens, 5, 15); b.pot(2); },
    tower() { b.flat(5); let u = 0; for (let i = 0; i < 3; i++) { if (b.g > 10) { b.up(2); u++; } b.flat(ri(4, 6)); if (rng() < .7) foe(ri(1, 3)); } for (; u > 0; u--) { b.down(2); b.flat(ri(4, 5)); if (rng() < .5) foe(2); } },
    bridge() { b.flat(5); for (let i = 0; i < 3; i++) { b.gap(3, gapK); b.flat(ri(2, 3)); } b.flat(6); foes(1 + dens, 1, 4); },
    hidden() { b.flat(14); hiddenRoom(b, 7); foe(3); if (dens > 0) foe(12); } };
  const bag = ['plain', 'plain', 'steps', 'gap', 'plats', 'ladder', 'spikes', 'trap', 'fight'].concat(BAGX[r], PROF[m]);
  const run = (n, lim) => { let last = ''; for (let i = 0; i < n && b.x < lim; i++) { let k; do k = pk(bag); while (k === last); last = k; S[k](); } };
  const n = 4 + (m >> 1) + (r > 4 ? 1 : 0), hidA = rng() < .5, end = m === 4 ? 'boss' : m === 2 && R.sub ? 'sub' : 'guard', big = ENEMY[E(end)].dragon;
  b.flat(12).sign(4); run(n, 135); if (hidA) S.hidden();
  b.flat(6).cp(3); b.arena(28, 'mini', E('mini')); b.flat(8); b.pot(3); b.pot(5);
  run(n, 300); if (!hidA) S.hidden(); S.fight();
  b.flat(6).cp(3); b.arena(big ? 40 : end === 'guard' ? 30 : 34, 'boss', E(end)); b.flat(8); }

/* ---------- the 50 maps ---------- */
REG.forEach((R, r) => { for (let m = 0; m < 5; m++) { const i = W0 + r * 5 + m, end = m === 4 ? 'boss' : m === 2 && R.sub ? 'sub' : 'guard', bk = 'w' + r + '_' + end;
    STAGES[i] = { name: R.maps[m], mode: 'world', w: 1, r, m, tier: Math.round(r * 1.5 + m * .3), art: R.art, music: R.music, mini: 'w' + r + '_mini', boss: bk, pool: [ENEMY[bk].wb, ENEMY['w' + r + '_mini'].wb, ENEMY['w' + r + '_guard'].wb].map(k => k === 'grukk' ? 'goblin' : k === 'arachne' ? 'spider' : '').filter(Boolean).concat(r === 7 ? ['w7_shade'] : []), wl: (r + 1) + '-' + (m + 1), line: R.n };
    if (R.theme) STAGES[i].theme = R.theme; if (R.bg) STAGES[i].bgTint = R.bg; if (ENEMY[bk].pal && ENEMY[bk].pal !== 'silver' && ENEMY[bk].pal !== 'red') STAGES[i].dpal = ENEMY[bk].pal;
    SCRIPT[i] = b => genMap(b, r, m); reg('st.' + i, R.maps[m]); reg('st.' + i + '.l', R.n + ' ' + (r + 1) + '-' + (m + 1) + (R.mech ? '. ' + MECH[R.mech][0] + '.' : '.'), R.idn + ' ' + (r + 1) + '-' + (m + 1) + (R.mech ? '. ' + MECH[R.mech][1] + '.' : '.')); } });
/* one equipment piece is hidden in each map (found in its secret room) */
REG.forEach((R, r) => { const items = Object.values(GEAR).filter(g => g.r === r && !g.bian && g.slot !== 'sword' && g.slot !== 'armor').sort((a, b) => a.q - b.q); for (let m = 0; m < 5; m++) if (items[m] && items[m].q <= 3) STAGES[W0 + r * 5 + m].gift = items[m].id; });
const TOWN = { key: 'town', name: 'Lobby', style: 'brick', fill: ['#6a6a7a', '#56566a', '#80809a'], cap: ['#8a8aa0', '#b0b0c8', '#5a5a70'], capH: 3, plat: ['#9a6a3e', '#c89058', '#5e3a22'], liquid: ['#3a8ad8', '#a8e0ff', '#2458a8'], dark: 0, amb: '#ffffff', weather: 'leaf', deco: ['flower', 'flower2', 'bush', 'grass', 'grass'] };
const MARBLE = { key: 'hall', name: 'Hall of Legends', style: 'brick', fill: ['#d8d0c0', '#b8b0a0', '#f0e8d8'], cap: ['#ffd060', '#fff0a0', '#c8922a'], capH: 3, plat: ['#c8a040', '#ffe27a', '#7a5a1a'], liquid: ['#3a8ad8', '#a8e0ff', '#2458a8'], dark: 0, amb: '#ffffff', weather: 'dust', deco: ['flower', 'crystal'] };
STAGES[LOBBY] = { name: 'Lobby World', mode: 'lobby', art: 0, music: 'title', boss: 'grukk', tier: 0, theme: TOWN, wl: 'LOBBY', line: '' };
STAGES[HALL] = { name: 'Hall of Legends', mode: 'hall', art: 4, music: 'title', boss: 'grukk', tier: 0, theme: MARBLE, bgTint: { m: [1.5, 1.3, .9], sat: .5, add: [30, 24, 8] }, wl: 'HALL', line: '' };
SCRIPT[LOBBY] = b => { b.flat(48).plat(25, 3, 4); b.flat(40).plat(15, 3, 4); b.flat(40).plat(10, 3, 4); };
SCRIPT[HALL] = b => { b.flat(98); };
reg('st.' + LOBBY, 'Lobby World', 'Lobby Dunia'); reg('st.' + LOBBY + '.l', 'The heart of the world. Talk to the townsfolk, forge, trade and travel.', 'Pusat dunia. Bicara dengan penduduk, menempa, berdagang, dan berangkat.');
reg('st.' + HALL, 'Hall of Legends'); reg('st.' + HALL + '.l', 'Where the greatest slayers are remembered.', 'Tempat para pembantai naga terhebat dikenang.');
for (const [id, n, d, dn, dd, ic] of [['w_smith', 'Master Smith', 'Forge 30 items with Tio.', 'Pandai Besi Ulung', 'Tempa 30 item bersama Tio.', 'gear'], ['w_tamer', 'Dragon Tamer', 'Own a Dragon pet.', 'Penjinak Naga', 'Miliki pet Dragon.', 'dragon'], ['w_world', 'World Conqueror', 'Clear all 50 maps.', 'Penakluk Dunia', 'Selesaikan semua 50 map.', 'crown']]) { ACH.push([id, n, d]); ACHIC[id] = ic; reg('ac.' + id, n, dn); reg('ac.' + id + '.d', d, dd); }
for (const id in GEAR) { const g = GEAR[id]; if (g.slot === 'sword') { reg('sw.' + id, g.n); LOC.en['sw.' + id + '.d'] = LOC.id['sw.' + id + '.d'] = RAR[g.q]; } else if (g.slot === 'armor') { reg('ar.' + id, g.n); LOC.en['ar.' + id + '.d'] = LOC.id['ar.' + id + '.d'] = RAR[g.q]; } }

/* ---------- unlock rules ---------- */
function lockReason(i) { const st = STAGES[i]; if (!st || !st.w) return ''; const r = st.r, m = st.m, R = REG[r];
  if ((m > 0 || r > 0) && !mapGet(i - 1).c) return m > 0 ? TR('Clear the previous map first', 'Selesaikan map sebelumnya dulu') : TR('Defeat the boss of ' + REG[r - 1].n, 'Kalahkan boss ' + REG[r - 1].idn);
  if (SAVE.lvl < R.lv) return TR('Reach level ' + R.lv, 'Capai level ' + R.lv);
  if (m === 0 && r === 4 && qval('craft') < 3) return TR('Forge 3 items with Tio', 'Tempa 3 item bersama Tio');
  if (m === 0 && r === 6 && !WS().pets.length) return TR('Hatch a pet first', 'Tetaskan satu pet dulu');
  return ''; }
M.lockReason = lockReason;

/* ---------- sprites for the lobby ---------- */
const mk = (w, h, fn) => { const p = new PB(w, h); fn(p); p.outline(OUTL); return p.toCanvas(); }, H_ = hex;
function chibi(p, x, y, o) { const sk = H_(o.skin || '#eec09a'); p.rect(x - 3, y - 6, 2, 6, H_(o.legs)); p.rect(x + 1, y - 6, 2, 6, H_(o.legs)); p.rect(x - 4, y - 1, 3, 1, H_('#3a2a20')); p.rect(x + 1, y - 1, 3, 1, H_('#3a2a20'));
  p.rect(x - 4, y - 14, 8, 8, H_(o.body)); if (o.apron) p.rect(x - 3, y - 12, 6, 7, H_(o.apron)); p.rect(x - 4, y - 22, 8, 8, sk); p.rect(x - 4, y - 23, 8, 3, H_(o.hair)); if (o.beard) p.rect(x - 3, y - 17, 6, 3, H_(o.beard));
  if (o.hood) { p.rect(x - 5, y - 24, 10, 5, H_(o.hood)); p.rect(x - 5, y - 20, 2, 6, H_(o.hood)); p.rect(x + 3, y - 20, 2, 6, H_(o.hood)); } p.set(x - 2, y - 19, OUTL); p.set(x + 1, y - 19, OUTL); }
const SPR_TIO = [0, 1].map(f => mk(28, 30, p => { chibi(p, 10, 29, { legs: '#4a3a2a', body: '#8a3a2a', apron: '#5a4a3a', hair: '#3a2a20', beard: '#5a3a20', skin: '#d8a070' }); const A = H_('#d8a070'), Hm = H_('#9aa0b0'), Wd = H_('#7a5236'); p.rect(5, 16, 2, 6, A);
  if (!f) { p.line(14, 16, 18, 10, A, 2); p.line(18, 10, 19, 6, Wd, 1); p.rect(17, 2, 6, 4, Hm); } else { p.line(14, 16, 19, 19, A, 2); p.line(19, 19, 22, 21, Wd, 1); p.rect(20, 20, 6, 4, Hm); } }));
const SPR_BIAN = [0, 1].map(f => mk(28, 32, p => { p.rect(15, 8 + f, 10, 16, H_('#6a4a2a')); p.rect(16, 6 + f, 8, 3, H_('#8a6a3a')); p.rect(24, 12 + f, 3, 6, H_('#c8a040')); chibi(p, 10, 31, { legs: '#2a2038', body: '#4a2a78', hood: '#3a1a5a', hair: '#3a1a5a', skin: '#e8c8a0' }); p.set(8, 12, H_('#ffe27a')); p.set(11, 12, H_('#ffe27a')); p.rect(6, 22, 8, 1, H_('#ffd060')); }));
const SPR_PORTAL = [0, 1, 2].map(f => mk(34, 42, p => { const S = H_('#6a6a7a'); p.rect(2, 8, 5, 34, S); p.rect(27, 8, 5, 34, S); p.rect(2, 3, 30, 6, S); p.rect(6, 0, 22, 4, H_('#8a8aa0')); for (let i = 0; i < 4; i++) p.ell(17, 26, 9 - i * 2.2, 14 - i * 3.4, H_(['#3a1a8a', '#6a3ac8', '#a070f0', '#e0c8ff'][(i + f) % 4])); p.rect(16, 1, 2, 1, H_('#ffe27a')); }));
const SPR_FORGE = [0, 1].map(f => mk(46, 36, p => { const S = H_('#6a6a7a'), S2 = H_('#4a4a5a'); p.rect(2, 6, 18, 30, S); p.rect(4, 2, 14, 5, S2); p.rect(8, 0, 6, 3, S2); p.rect(6, 18, 10, 12, H_('#2a1418')); p.rect(7, 22 - f, 8, 8 + f, H_('#ff8a30')); p.rect(9, 25 - f, 4, 5 + f, H_('#ffe27a'));
  p.rect(28, 24, 14, 4, H_('#9aa0b0')); p.rect(26, 23, 6, 2, H_('#9aa0b0')); p.rect(32, 28, 6, 4, H_('#6a7080')); p.rect(29, 32, 12, 4, H_('#5a6070')); }));
Object.assign(SPR, {
  w_quest: mk(30, 30, p => { const Wd = H_('#7a5236'), P = H_('#f0e3c2'); p.rect(4, 12, 3, 18, Wd); p.rect(23, 12, 3, 18, Wd); p.rect(1, 2, 28, 16, H_('#9a6a3e')); p.rect(2, 3, 26, 14, H_('#b88a58')); p.rect(4, 5, 7, 8, P); p.rect(13, 4, 6, 6, P); p.rect(20, 6, 6, 9, P); p.rect(13, 11, 5, 4, H_('#ffe27a')); p.set(7, 5, H_('#d8463a')); p.set(15, 4, H_('#d8463a')); p.set(22, 6, H_('#5c9bd6')); }),
  w_shop: mk(38, 36, p => { const Wd = H_('#7a5236'); p.rect(3, 10, 2, 26, Wd); p.rect(33, 10, 2, 26, Wd); for (let i = 0; i < 9; i++) p.rect(1 + i * 4, 2, 4, 8 + (i & 1 ? 0 : 1), H_(i & 1 ? '#f0e3c2' : '#c8322b')); p.rect(1, 22, 36, 14, H_('#9a6a3e')); p.rect(1, 22, 36, 2, H_('#c89058')); for (const [x, c] of [[8, '#ff5a7a'], [16, '#5cb8ff'], [24, '#7ae07a']]) { p.rect(x, 16, 4, 6, H_(c)); p.rect(x + 1, 14, 2, 2, H_('#f0e3c2')); } }),
  w_egg: mk(36, 30, p => { p.rect(4, 22, 28, 8, H_('#b08a48')); p.rect(2, 20, 32, 3, H_('#dcb872')); for (const [x, c] of [[8, '#e8e0d0'], [15, '#5cb8ff'], [22, '#c58cff']]) { p.ell(x + 3, 15, 3, 5, H_(c)); p.set(x + 2, 12, H_('#ffffff')); } p.rect(30, 2, 2, 20, H_('#7a5236')); p.ell(26, 6, 4, 5, H_('#ffb040')); }),
  w_board: mk(28, 34, p => { p.rect(12, 16, 4, 18, H_('#7a5236')); p.rect(2, 2, 24, 16, H_('#3a2e58')); p.rect(3, 3, 22, 14, H_('#221a34')); const Gd = H_('#ffd060'); p.rect(10, 5, 8, 5, Gd); p.rect(12, 10, 4, 3, Gd); p.rect(10, 13, 8, 2, Gd); p.set(8, 6, Gd); p.set(19, 6, Gd); p.rect(6, 30, 16, 4, H_('#5a4a3a')); }),
  w_pvp: mk(38, 42, p => { const S = H_('#7a6a6a'); p.rect(2, 10, 6, 32, S); p.rect(30, 10, 6, 32, S); p.rect(0, 6, 38, 5, H_('#5a4a4a')); p.rect(3, 12, 4, 14, H_('#c8322b')); p.rect(31, 12, 4, 14, H_('#3a6ac8')); p.line(12, 0, 26, 9, H_('#e6eef8'), 1); p.line(26, 0, 12, 9, H_('#e6eef8'), 1); p.set(19, 4, H_('#ffd060')); }),
  w_raid: mk(38, 42, p => { const S = H_('#3a2a38'); p.rect(2, 8, 7, 34, S); p.rect(29, 8, 7, 34, S); p.rect(2, 2, 34, 8, S); p.rect(9, 10, 20, 32, H_('#1a0a12')); p.ell(19, 26, 8, 12, H_('#5a0c18')); p.ell(19, 28, 5, 8, H_('#c8322b')); p.rect(15, 2, 8, 6, H_('#e8dcc0')); p.set(17, 4, OUTL); p.set(20, 4, OUTL); p.rect(17, 7, 4, 2, H_('#e8dcc0')); }),
  w_hall: mk(38, 44, p => { const Gd = H_('#ffd060'); p.rect(2, 10, 6, 34, Gd); p.rect(30, 10, 6, 34, Gd); p.rect(3, 12, 1, 30, H_('#fff0c0')); p.rect(31, 12, 1, 30, H_('#fff0c0')); p.rect(0, 5, 38, 6, H_('#c8922a')); p.rect(4, 2, 30, 4, Gd); p.ell(19, 28, 9, 14, H_('#fff6d8')); p.ell(19, 28, 6, 10, H_('#ffffff')); p.poly(starPts(19, 4, 4, 2, 5), H_('#ffffff')); }),
  w_tio: SPR_TIO[0], w_bian: SPR_BIAN[0], w_portal: SPR_PORTAL[0], w_forge: SPR_FORGE[0] });
[16, 12, 8].forEach((h, k) => { SPR['w_ped' + k] = mk(20, h + 2, p => { p.rect(1, 0, 18, 3, H_('#f0e8d8')); p.rect(3, 3, 14, h - 3, H_('#d8d0c0')); p.rect(1, h - 1, 18, 3, H_('#b8b0a0')); p.rect(8, 5, 4, 2, H_('#ffd060')); }); });
M.npcImg = k => (k === 'bian' ? SPR_BIAN[0] : SPR_TIO[0]).toDataURL();

const GY = 14 * 16, TX = t => t * 16 + 8;
const LST = [['quest', 10, 'w_quest', ['QUEST BOARD', 'PAPAN MISI'], ['Read the quest board', 'Lihat papan misi']], ['shop', 21, 'w_shop', ['ITEM SHOP', 'TOKO ITEM'], ['Open the item shop', 'Buka toko item']], ['egg', 32, 'w_egg', ['PET EGG SHOP', 'TOKO TELUR PET'], ['Open the egg shop', 'Buka toko telur']],
  ['tio', 45, 'w_forge', ['TIO THE BLACKSMITH', 'TIO SI PANDAI BESI'], ['Talk to Tio', 'Bicara dengan Tio']], ['portal', 58, 'w_portal', ['WORLD PORTAL', 'PORTAL DUNIA'], ['Enter the portal', 'Masuk portal']], ['board', 70, 'w_board', ['LEADERBOARD', 'PAPAN PERINGKAT'], ['View the leaderboard', 'Lihat papan peringkat']],
  ['pvp', 81, 'w_pvp', ['PVP ARENA', 'ARENA PVP'], ['Enter the PvP arena', 'Masuk arena PvP']], ['raid', 93, 'w_raid', ['BOSS RAID', 'BOSS RAID'], ['Enter the boss raid', 'Masuk boss raid']], ['hall', 105, 'w_hall', ['HALL OF LEGENDS', 'HALL OF LEGENDS'], ['Enter the Hall of Legends', 'Masuk Hall of Legends']]];
const BIAN_T = 117, pedX = (ci, k) => TX(16 + ci * 26 + [7, 0, 14][k]);
function lobbyDeco(L) { L.deco = L.deco.filter(d => !LST.some(s => Math.abs(d.x - TX(s[1])) < 30)); for (const s of LST) { const sp = SPR[s[2]]; L.deco.push({ k: s[2], x: TX(s[1]) - (sp.width >> 1), y: GY, f: 0 }); if (s[0] === 'tio') L.deco.push({ k: 'w_tio', x: TX(s[1]) + 2 - HOX, y: GY + HFH - HOY, f: 0 }); } L.torches.push({ x: TX(5), y: GY }, { x: TX(64), y: GY }, { x: TX(123), y: GY }); }
function hallDeco(L) { L.deco = []; L.signs.push({ x: TX(6), y: GY }); for (let ci = 0; ci < 3; ci++) for (let k = 0; k < 3; k++) L.deco.push({ k: 'w_ped' + k, x: pedX(ci, k) - 10, y: GY, f: 0 }); L.deco.push({ k: 'w_portal', x: TX(92) - 17, y: GY, f: 0 }); for (const t of [12, 38, 64, 86]) L.torches.push({ x: TX(t), y: GY }); }
{ const bl0 = window.buildLevel; window.buildLevel = function (i) { const L = bl0(i); try { if (i === LOBBY) lobbyDeco(L); else if (i === HALL) hallDeco(L); } catch (e) { console.error('[MWU] deco', e); } return L; }; }

/* tinted backgrounds for the new regions */
function tintCanvas(cv, T) { try { const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height), a = d.data, m = T.m || [1, 1, 1], s = T.sat == null ? 1 : T.sat, ad = T.add || [0, 0, 0];
    for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const g = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; a[i] = (g + (a[i] - g) * s) * m[0] + ad[0]; a[i + 1] = (g + (a[i + 1] - g) * s) * m[1] + ad[1]; a[i + 2] = (g + (a[i + 2] - g) * s) * m[2] + ad[2]; }
    x.putImageData(d, 0, 0); } catch (e) {} }
function tintDeep(o, T, depth, seen) { if (!o || depth > 4 || seen.has(o)) return; if (o instanceof HTMLCanvasElement) { seen.add(o); tintCanvas(o, T); return; } if (typeof o !== 'object' || o instanceof CanvasRenderingContext2D) return; seen.add(o); for (const k in o) tintDeep(o[k], T, depth + 1, seen); }
{ const mb0 = window.makeBG; window.makeBG = function (i) { const bg = mb0(i), st = STAGES[i]; if (st && st.bgTint) tintDeep(bg, st.bgTint, 0, new Set()); return bg; }; }

/* ---------- level start, finish, chests ---------- */
{ const sl0 = window.startLevel;
  window.startLevel = async function (i) { i = +i; const st = STAGES[i] || {}; try { M.sweep(); } catch (e) {} M.pe = null; M.near = null; M.stations = []; actBtn.classList.remove('on');
    if (st.w) { G.wS = 1 + .07 * st.m; G.wD = 1 + .035 * st.m; } else { G.wS = 1; G.wD = 1; }
    if (st.dpal && !DRGX[st.dpal]) try { DRGX[st.dpal] = bakeDragonPal(DPAL[st.dpal]); } catch (e) { console.error('[MWU] dragon art', e); }
    arguments[0] = i; const r = await sl0.apply(this, arguments);
    try { if (G.lvl && G.lvl.i === i) M.onStart(i); } catch (e) { console.error('[MWU] start', e); } return r; }; }
{ const fl0 = window.finishLevel; window.finishLevel = function () { const L = G.lvl; try { if (L) { M.sweep(); if (isWorld(L.i)) M.onClear(L.i); } } catch (e) { console.error('[MWU] clear', e); } return fl0.apply(this, arguments); }; }
M.onClear = function (i, guest) { const st = STAGES[i], r = st.r, m = st.m, S = mapSt(i), first = !S.c, rw = { mats: {} }; S.c = 1; ev('map');
  if (G.chests && G.chests.length && G.chests.every(c => c.open)) S.x = 1;
  if (first) { rw.gold = 150 * (r + 1) + 50 * m; rw.mats['m' + r + 'a'] = 3; rw.mats['m' + r + 'b'] = 1; if (m === 4) { rw.egg = r < 3 ? 'basic' : r < 7 ? 'rare' : 'royal'; rw.mats['m' + r + 'c'] = 1; } } else rw.mats['m' + r + 'a'] = 1;
  reward(rw); M.last = { i, first, rw, mats: Object.assign({}, G.stats && G.stats.wm), hidden: !!S.h, full: !!S.x, total: G.chests ? G.chests.length : 0, open: G.chests ? G.chests.filter(c => c.open).length : 0 };
  if (first && m === 4 && r < 9) UI.note('legend', { t: TR('New region unlocked', 'Wilayah baru terbuka'), s: TR(REG[r + 1].n, REG[r + 1].idn), ic: 'flag_' + LANG }); };
{ const oc0 = window.openChest; window.openChest = function (c, p) { const was = c.open; oc0(c, p); if (was || !c.open) return; try { ev('chest'); const L = G.lvl; if (!L || !isWorld(L.i)) return; const st = STAGES[L.i], r = st.r;
      if (c.wh) { const S = mapSt(L.i); dropAt(c.x, c.y, 'm' + r + 'b', 2); if (st.m === 4) dropAt(c.x, c.y, 'm' + r + 'c', 1);
        if (!S.h) { S.h = 1; ev('hidden'); if (st.gift && grant(st.gift)) UI.note('legend', { t: TR('Hidden treasure!', 'Harta tersembunyi!'), s: nameOf(st.gift), ic: ico(st.gift) }); else { dropLoot(c.x, c.y - 6, 120 * (r + 1)); UI.note('item', { t: TR('Hidden treasure!', 'Harta tersembunyi!'), s: TR('Rare materials', 'Material langka'), ic: 'chest' }); } saveGame(); } }
      else if (chance(.5)) dropAt(c.x, c.y, 'm' + r + 'a', chance(.3) ? 2 : 1); } catch (e) { console.error('[MWU] chest', e); } }; }
/* online co-op: the guest receives the materials collected and the map clear */
{ const s0 = NET.send; NET.send = function (m) { try { if (m && m.t === 'ui' && m.s === 'win' && m.rw && G.stats && G.stats.wm) m.rw.wm = G.stats.wm; } catch (e) {} return s0.apply(this, arguments); };
  const rw0 = NET.reward; NET.reward = function (m) { rw0.call(this, m); try { const i = m.r && m.r.i, wm = m.rw && m.rw.wm; for (const id in wm || {}) if (MAT[id]) give(id, Math.min(60, wm[id] | 0)); if (isWorld(i)) { M.onClear(i, 1); const b = STAGES[i].boss; if (ENEMY[b] && ENEMY[b].dragon) dragonRoll(b); } saveGame(); } catch (e) { console.error('[MWU] co-op reward', e); } }; }
function onArena(A) { const c = ENEMY[A.key] || {}, L = G.lvl, st = STAGES[L.i] || {}; if (A.kind === 'mini') ev('mini'); if (c.boss || c.dragon) ev('bossall');
  if (c.dragon) { ev('dragon'); dropsFor(c, (A.x0 + A.x1) / 2, A.g - 30); if (simHere()) dragonRoll(A.key); }
  if (st.w && A.kind === 'boss' && st.m === 4) ev('boss' + st.r); }

/* ---------- map mechanics ---------- */
function shove(p, dx) { const nx = p.x + dx, tx = Math.floor((nx + (dx > 0 ? p.w / 2 : -p.w / 2)) / 16); if (!SOLID(tileAt(tx, Math.floor((p.y - 2) / 16))) && !SOLID(tileAt(tx, Math.floor((p.y - p.h + 2) / 16)))) p.x = nx; }
function fireRain(n, dmg) { for (let i = 0; i < n; i++) { const al = G.players.filter(p => p.alive); if (!al.length) return; const p = al[Math.floor(Math.random() * al.length)], x = p.x + rnd(-60, 60), gy = groundBelow(x, p.y - 30); if (gy != null) zone(x, gy, 28, 28, dmg, 'fire', 55, 22); } }
function mechTick(st, L) { const mech = REG[st.r].mech, t = G.time, dm = Math.round(13 * DS[st.r] * G.wD);
  if (mech === 'blizzard' || mech === 'sandstorm') { const cyc = 560, ph = t % cyc; if (ph < 170) { const dir = mech === 'blizzard' ? -1 : (Math.floor(t / cyc) & 1 ? 1 : -1);
      if (ph === 1) { const p = me(); if (p) label(TR(mech === 'blizzard' ? 'BLIZZARD!' : 'SANDSTORM!', mech === 'blizzard' ? 'BADAI SALJU!' : 'BADAI PASIR!'), p.x, p.y - 50, '#ffe27a', 2); AU.sfx('warn'); }
      for (const p of G.players) if (p.alive && p.st !== 'ult') shove(p, dir * (p.onGround ? .42 : .85));
      for (let i = 0; i < 2; i++) pt(G.cam.x + rnd(0, G.VW), G.cam.y + rnd(0, G.VH), dir * rnd(5, 8), rnd(-.2, .4), 16, mech === 'blizzard' ? PC.ice : PC.dust, 1, 0); } }
  else if (mech === 'meteor') { if (t > 200 && t % (330 - st.m * 22) === 0 && !G.winT) fireRain(1 + (st.m > 2 ? 1 : 0), dm); }
  else if (mech === 'rockfall') { if (t > 200 && t % (250 - st.m * 15) === 0 && !G.winT) for (const p of G.players) if (p.alive) G.shots.push({ kind: 'icicle', x: p.x + rnd(-36, 36), y: G.cam.y - 8, vx: 0, vy: 1, g: .18, dmg: dm, from: 'e', life: 220, r: 4, t: 0 }); }
  else if (mech === 'float') { for (const p of G.players) if (!p.onGround && p.vy > 0 && p.st !== 'atk') p.vy *= .9; }
  else if (mech === 'curse') { if (t > 300 && t % 640 === 0 && !G.lock && !G.winT && simHere() && (M.shades | 0) < 6 && ESHEET[ENEMY.w7_shade.art]) { const p = me(); if (p && p.alive) { const x = clamp(p.x + (chance(.5) ? 90 : -90), 24, L.w * 16 - 24), gy = groundBelow(x, p.y - 40);
        if (gy != null) { const e = spawnEnemy('w7_shade', x, gy); e.act = true; M.shades = (M.shades | 0) + 1; ring(x, gy - 12, 'white'); label(TR('A SHADE RISES', 'BAYANGAN BANGKIT'), x, gy - 40, '#c58cff'); AU.sfx('warn'); } } } } }

/* ---------- lobby and hall: stations and interaction ---------- */
const actBtn = document.createElement('button'); actBtn.id = 'wact'; actBtn.type = 'button'; document.body.appendChild(actBtn);
actBtn.addEventListener('click', e => { e.stopPropagation(); try { AU.init(); } catch (er) {} M.interact(); });
addEventListener('keydown', e => { if (e.code === 'KeyT' && M.near && G.state === 'play' && !e.repeat) { e.preventDefault(); M.interact(); } });
const isHub = () => !!(G.lvl && (MODE(G.lvl.i) === 'lobby' || MODE(G.lvl.i) === 'hall'));
function addBian(L) { if (M.stations.some(s => s.k === 'bian')) return; SPR.w_bian = M.npcFrame('bian', 'idle', 0); L.deco.push({ k: 'w_bian', x: TX(BIAN_T) - HOX, y: GY + HFH - HOY, f: 0 }); M.stations.push({ k: 'bian', x: TX(BIAN_T), ly: GY - 50, label: TR('BIAN THE MERCHANT', 'BIAN SI PEDAGANG'), act: TR('Talk to Bian', 'Bicara dengan Bian') }); }
M.onStart = function (i) { const st = STAGES[i] || {}, L = G.lvl; M.shades = 0;
  if (st.mode === 'lobby') { try { SPR.w_tio = M.npcFrame('tio', 'idle', 0); } catch (e) {} M.stations = LST.map(s => ({ k: s[0], x: TX(s[1]), ly: GY - SPR[s[2]].height - 9, label: TR(...s[3]), act: TR(...s[4]) }));
    bianCheck().then(here => { if (G.lvl !== L) return; if (here) { addBian(L); UI.note('legend', { t: TR('A mysterious merchant appeared!', 'Pedagang misterius muncul!'), s: TR('Bian waits at the east end of the lobby.', 'Bian menunggu di ujung timur lobby.'), ic: 'wi:s:crest' }); AU.sfx('levelup'); } }).catch(() => {}); hallLoad().catch(() => {}); }
  else if (st.mode === 'hall') { for (const ch of ['sam', 'sya']) try { HKEY[ch] = null; bakeHero(ch); } catch (e) {}
    M.stations = [{ k: 'hinfo', x: TX(6), ly: GY - 32, label: TR('THE RECORD', 'CATATAN'), act: TR('Read the record', 'Baca catatan') }, { k: 'hexit', x: TX(92), ly: GY - 52, label: TR('BACK TO LOBBY', 'KE LOBBY'), act: TR('Return to the lobby', 'Kembali ke lobby') }]; hallLoad(1).catch(() => {}); }
  else if (st.w) { const mech = REG[st.r].mech; if (mech) setTimeout(() => { if (G.lvl === L && G.state === 'play') UI.note('info', { t: TR('Map hazard', 'Bahaya map'), s: TR(...MECH[mech]), ic: 'info' }); }, 2200); } };
function hubTick(L) { const p = me(); let best = null, bd = 26; if (p) for (const s of M.stations) { const d = Math.abs(p.x - s.x); if (d < bd) { bd = d; best = s; } }
  if (best !== M.near) { M.near = best; actBtn.textContent = best ? best.act + (UI.isTouch ? '' : '  [T]') : ''; } actBtn.classList.toggle('on', !!best && G.state === 'play');
  const t = G.time; SPR.w_portal = SPR_PORTAL[(t >> 3) % 3]; if (MODE(L.i) !== 'lobby') return;
  const tc = t % 80; SPR.w_tio = tc < 45 ? M.npcFrame('tio', 'heavy', tc) : M.npcFrame('tio', 'idle', t); SPR.w_forge = SPR_FORGE[(t >> 4) & 1]; SPR.w_bian = M.npcFrame('bian', 'idle', t);
  if (tc === 24) { const ax = TX(45) + 12; sparks(ax, GY - 13, 5, 'spark', 2); if (p && Math.abs(p.x - ax) < 150) AU.sfx('clang'); }
  if (t % 600 === 0 && M.stations.some(s => s.k === 'bian') && !bianHere()) { M.stations = M.stations.filter(s => s.k !== 'bian'); L.deco = L.deco.filter(d => d.k !== 'w_bian'); UI.toast('Bian', TR('The merchant has moved on.', 'Sang pedagang sudah pergi.')); } }
M.resume = function () { if (!G.lvl) { UI.show('map'); return; } for (const p of G.players) { try { bakeHero(p.ch); p.refresh(); } catch (e) {} } G.state = 'play'; UI.show('hud'); IN.clear(); };
M.open = function (n, arg) { if (G.state !== 'play' && G.state !== 'pause') return; G.state = 'pause'; IN.clear(); UI.ret = []; actBtn.classList.remove('on'); AU.sfx('ui'); UI.show(n, arg); };
M.travel = function (i) { if (NET.on && NET.role === 'guest') { UI.toast('Multiplayer', TR('Only the host can travel.', 'Hanya host yang bisa berpindah.')); return; } UI.autoFull(); startLevel(i); };
M.interact = function () { const s = M.near; if (!s || G.state !== 'play') return;
  switch (s.k) { case 'quest': M.open('wquest'); break; case 'shop': M.open('wshop'); break; case 'egg': M.open('wegg'); break; case 'tio': M.ui.greet = 1; M.open('wtio'); break; case 'portal': M.open('wworld'); break; case 'raid': M.open('wraid'); break; case 'bian': M.open('wbian'); break; case 'hinfo': M.open('whall'); break;
    case 'board': G.state = 'pause'; UI.ret = ['wresume']; actBtn.classList.remove('on'); UI.show('board'); break;
    case 'pvp': G.state = 'pause'; UI.ret = ['wresume']; actBtn.classList.remove('on'); UI.show(UI.S.pvp ? 'pvp' : 'mp'); break;
    case 'hall': M.travel(HALL); break; case 'hexit': M.travel(LOBBY); break; } };

/* ---------- per-frame hooks ---------- */
M.tick = function () { const L = G.lvl; if (!L) return; const st = STAGES[L.i] || {};
  for (const A of L.arenas) if (A.done && !A._w) { A._w = 1; onArena(A); }
  if (M.picks.length) updPicksW(); updPoison(); petTick(); M.fxTick();
  if (st.w) mechTick(st, L); else if (st.mode === 'lobby' || st.mode === 'hall') hubTick(L);
  const b = G.boss; if (b && b.c.gm && b.st !== 'dead') { if (!b.mv && b.gap > (b._g | 0) + 2) b.gap = Math.max(8, Math.round(b.gap * b.c.gm)); b._g = b.gap; if (b.c.rain && b.st !== 'intro' && b.hp < b.maxHp * .25 && G.time % 130 === 0) fireRain(2, Math.round(b.dmg * .5)); } };
{ const ar0 = window.arenas; window.arenas = function () { ar0(); try { M.tick(); } catch (e) { if (!M.err) { M.err = 1; console.error('[MWU] tick', e); } } }; }
function hallDraw(c) { const H = M.hall; for (let ci = 0; ci < 3; ci++) { const cat = HCAT[ci]; txt(c, cat[1], pedX(ci, 0), GY - 74, '#ffe27a', 1, 1);
    for (let k = 0; k < 3; k++) { const x = pedX(ci, k), y = GY - [16, 12, 8][k] - 1, lg = H && H.legends.filter(l => l.cat === cat[0] && (l.rank | 0) === k + 1).pop(), e = lg || (H && H.cur[cat[0]][k]);
      if (!e) { txt(c, '?', x, y - 14, '#6a6a7a', 1, 1); continue; } const S = HSHEET[e.ch === 'sya' ? 'sya' : 'sam']; if (!S) continue;
      if (lg && SPR.glow && SPR.glow.gold && SPR.glow.gold.s) { const g = SPR.glow.gold.s; c.globalAlpha = .5 + Math.sin(G.time * .06 + k) * .15; c.globalCompositeOperation = 'lighter'; c.drawImage(g, x - g.ax, y - 14 - g.ay); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      drawSprite(c, S, 'idle', 0, x, y, 1); drawSprite(c, S, 'idle', 0, x, y, 1, lg ? '#ffd060' : '#a898b8', lg ? .6 : .5);
      const nm = String(e.name || '?').toUpperCase().replace(/[^A-Z0-9 .\-_!?']/g, '').slice(0, 14) || 'HUNTER'; txt(c, nm, x, y - 34 - (k === 0 ? 6 : 0), lg ? '#ffffff' : '#c8c8d0', 1, 1); if (lg) txt(c, (k + 1) + '', x, y - 42 - (k === 0 ? 6 : 0), '#ffd060', 1, 1); } } }
M.draw = function (c) { const L = G.lvl; if (!L) return; c.save(); c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  for (const k of M.picks) c.drawImage(matSpr(k.id), Math.round(k.x - 5), Math.round(k.y - 9 + Math.sin((G.time + k.x) * .15)));
  petDraw(c); const md = MODE(L.i);
  if (md === 'lobby' || md === 'hall') { if (md === 'hall') hallDraw(c); for (const s of M.stations) { const nr = s === M.near; txt(c, s.label, s.x, s.ly - (nr ? (G.time >> 4) & 1 : 0), nr ? '#ffffff' : '#ffe27a', 1, 1); }
    const w = SAVE.w, p = me(); if (w && w.title && TITLES[w.title] && p) txt(c, TR(...TITLES[w.title]), p.x, p.y - p.h - 12, '#7af0ff', 1, 1); }
  c.restore(); };
{ const dw0 = window.drawWorld; window.drawWorld = function (c) { dw0(c); try { M.draw(c); } catch (e) { if (!M.derr) { M.derr = 1; console.error('[MWU] draw', e); } } }; }
{ const tv0 = UI.touchVis; UI.touchVis = function () { tv0.apply(this, arguments); if (G.state !== 'play' || !isHub()) actBtn.classList.remove('on'); }; }
