/* =====================================================================
   DRAGON SLAYER | X2: MASSIVE GRINDING & OVERHAUL UPDATE
   Loaded after every other module. Like the updates before it, it wraps
   existing functions and adds data; no save field, stage, login, shop or
   database path is removed or renamed.
   - long level curve without a cap, stat growth that is felt every level
   - 150 world maps (the old 50 + 99 new maps in 9 regions + the Domain)
   - Vorthak Ascended: the three-headed dragon as the final, gated boss
   - PVP VS AI with five difficulties (the AI only presses the same buttons)
   - 8 weapon categories, 7 rarities, ring slot, region sets, consumables
   - Tower of Trials, new quest lines and challenges
   - player inbox and live admin purchase notifications from Firestore
   All new progress lives under SAVE.x2 (and SAVE.w for gear/materials,
   exactly where the world update keeps them), so old saves load unchanged.
   ===================================================================== */
(function () {
'use strict';
if (typeof MWU === 'undefined' || !MWU.X || !MWU.X.REG || typeof RB === 'undefined' || typeof STAGES === 'undefined') { console.warn('[X2] required modules not found'); return; }
const X = MWU.X, TR = X.TR, REG = X.REG, MAT = X.MAT, GEAR = X.GEAR, W0 = X.W0;
const X2 = window.X2 = { v: 1, ui: {}, ai: { on: false }, run: null };
const N0 = 100, NNEW = 99, DOMAIN = 199, TOWER0 = 200, TFLOORS = 10;
const RL = [40, 55, 70, 88, 106, 126, 148, 172, 196], DOM_RL = 230, DOM_GATE = 200;
const H = hex, E = s => esc(s == null ? '' : String(s));
const reg = (k, en, id) => { LOC.en[k] = en; LOC.id[k] = id == null ? en : id; };
const fmt = n => { n = Math.round(+n || 0); try { return n.toLocaleString(LANG === 'id' ? 'id-ID' : 'en-US'); } catch (e) { return String(n); } };
const big = n => { n = +n || 0; return n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : fmt(n); };
const isNew = i => i >= N0 && i < N0 + NNEW, isDom = i => i === DOMAIN, isTower = i => i >= TOWER0 && i < TOWER0 + TFLOORS;
const isX2 = i => isNew(i) || isDom(i) || isTower(i);
const mapNo = i => i >= W0 && i < W0 + 50 ? i - W0 + 1 : isNew(i) ? i - N0 + 51 : isDom(i) ? 150 : 0;
X2.isX2 = isX2; X2.mapNo = mapNo; X2.N0 = N0; X2.DOMAIN = DOMAIN; X2.TOWER0 = TOWER0;

/* ---------------------------------------------------------------------
   SAVE: one object, normalised on every read; a backup before the first migration
   --------------------------------------------------------------------- */
function XS() { let s = SAVE.x2; if (!s || typeof s !== 'object' || Array.isArray(s)) s = SAVE.x2 = {};
  if (!s.v) { s.v = 1; s.mig = Date.now(); try { if (!localStorage.getItem(SKEY + '_prex2')) localStorage.setItem(SKEY + '_prex2', JSON.stringify(Object.assign({}, SAVE, { x2: undefined }))); } catch (e) {} try { if (typeof CLOUD !== 'undefined' && CLOUD.backup) CLOUD.backup(SAVE, 'x2'); } catch (e) {} }
  for (const k of ['ai', 'tw', 'buff', 'inv', 'seen', 'st', 'day']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
  if (!Array.isArray(s.inbox)) s.inbox = []; s.unread = s.unread | 0; return s; }
X2.S = XS;
const WS = () => X.WS();
const save = () => { try { saveGame(); } catch (e) {} };
const note = (kind, t, s, ic) => { try { UI.note(kind, { t, s, ic: ic || 'info' }); } catch (e) {} };
const dayKey = () => { const d = new Date(); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); };

/* ---------------------------------------------------------------------
   1. LEVELS AND STATS
   The curve (expNeed) is longer after level 35 and has no cap. From level
   30 every level multiplies attack and health a little more, and every 10th
   level adds a milestone bonus, so level 150 really is stronger than 140.
   Duels keep their level-synced balance: nothing here touches PvP stats.
   --------------------------------------------------------------------- */
const atkLM = L => 1 + .01 * Math.max(0, L - 30) + .02 * Math.floor(L / 10);
const hpLM = L => 1 + .012 * Math.max(0, L - 30) + .02 * Math.floor(L / 10);
const lvCrit = L => Math.min(.08, Math.max(0, L - 40) * .0004);
const lvSpd = L => Math.min(.12, Math.max(0, L - 20) * .0007);
X2.atkLM = atkLM; X2.hpLM = hpLM;
/* expected player numbers at a level with the gear of a tier: used to scale every new monster */
const Wt = t => t <= 0 ? 95 : Math.round(70 * Math.pow(1.3, t));
const Dt = t => t <= 0 ? 60 : Math.round(55 * Math.pow(1.22, t));
const HPt = t => t <= 0 ? 120 : Math.round(100 * Math.pow(1.3, t));
const expAtk = (L, t) => (12 + 1.3 * (L - 1) + 1.63 * Wt(t - 1)) * atkLM(L);
const expHp = (L, t) => (120 + 8 * (L - 1) + 2.5 * HPt(t - 1)) * hpLM(L);
const expDef = (L, t) => 1.95 * Dt(t - 1) + .3 * (L - 1) + .25 * Math.max(0, L - 30);
X2.expAtk = expAtk; X2.expHp = expHp; X2.expDef = expDef;

/* buffs from consumables (real time, so they keep running between maps) */
const BUFF = { might: { n: ['Elixir of Might', 'Eliksir Kekuatan'], d: ['+25% attack for 10 minutes', '+25% serangan selama 10 menit'], k: 'atk', v: .25, ms: 600000, col: '#ff6a3c', cost: 900, ic: 'flame' },
  iron: { n: ['Ironskin Tonic', 'Tonik Kulit Besi'], d: ['+25% defense and +15% health for 10 minutes', '+25% pertahanan dan +15% darah selama 10 menit'], k: 'def', v: .25, ms: 600000, col: '#8ab8e8', cost: 900, ic: 'shield' },
  hunt: { n: ["Hunter's Incense", 'Dupa Pemburu'], d: ['+50% EXP for 15 minutes', '+50% EXP selama 15 menit'], k: 'exp', v: .5, ms: 900000, col: '#7ae07a', cost: 1500, ic: 'star' },
  luck: { n: ['Fortune Charm', 'Jimat Keberuntungan'], d: ['+40% gold and materials for 15 minutes', '+40% gold dan material selama 15 menit'], k: 'loot', v: .4, ms: 900000, col: '#ffd060', cost: 1500, ic: 'coin' },
  gpot: { n: ['Greater Potion', 'Ramuan Agung'], d: ['Heals 70% at once (use from the pause menu)', 'Memulihkan 70% sekaligus (dari menu jeda)'], k: 'heal', v: .7, ms: 0, col: '#ff5a7a', cost: 400, ic: 'potion' } };
X2.BUFF = BUFF;
function buffOn(k) { const s = XS(), t = (+s.buff[k] || 0); return t > Date.now(); }
function buffMul() { const o = { atk: 0, def: 0, hp: 0, exp: 0, loot: 0 }; if (X.inPvpNow()) return o; for (const id in BUFF) { const B = BUFF[id]; if (B.ms && buffOn(id)) { o[B.k] += B.v; if (id === 'iron') o.hp += .15; } } return o; }
X2.buffMul = buffMul;
X2.useItem = function (id) { const s = XS(), B = BUFF[id]; if (!B || (s.inv[id] | 0) < 1) return false;
  if (B.k === 'heal') { if (G.state !== 'play' && G.state !== 'pause' || !G.players.length) return false; const p = G.players[X.localIdx()] || G.players[0]; if (!p || !p.alive || p.hp >= p.s.maxHp) return false; p.hp = Math.min(p.s.maxHp, p.hp + Math.round(p.s.maxHp * B.v)); AU.sfx('potion'); num(p.x, p.y - p.h - 4, '+' + Math.round(p.s.maxHp * B.v), '#7aff9a'); }
  else s.buff[id] = Math.max(Date.now(), (+s.buff[id] || 0)) + B.ms;
  s.inv[id]--; save(); for (const p of G.players || []) try { p.refresh(); } catch (e) {} return true; };

/* region sets: wearing several pieces of one new region's gear */
const SETB = [[2, { atk: .08 }], [4, { hp: .1, def: .06 }], [6, { boss: .12, crit: .05 }], [7, { atk: .08, hp: .08 }]];
function setCount(ch) { const w = WS(), e = SAVE.eq[ch] || {}, e2 = w.eq[ch] || {}, cnt = {}; for (const id of [e.sword, e.armor, e2.helm, e2.glove, e2.boot, e2.acc, e2.ring, e2.relic]) { const g = id && GEAR[id]; if (!g || g.set == null || !X.owned(id)) continue; cnt[g.set] = (cnt[g.set] | 0) + 1; } return cnt; }
function setBonus(ch) { const o = { atk: 0, hp: 0, def: 0, boss: 0, crit: 0, n: 0, r: -1 }, c = setCount(ch); let best = -1, bn = 0; for (const r in c) if (c[r] > bn) { bn = c[r]; best = +r; }
  if (bn >= 2) { o.n = bn; o.r = best; for (const [n, b] of SETB) if (bn >= n) for (const k in b) o[k] += b[k]; } return o; }
X2.setBonus = setBonus;

{ const cs0 = window.calcStats; window.calcStats = function (ch) { const r = cs0.apply(this, arguments);
    try { if (!r || X.inPvpNow()) return r; const P = window.PVP && PVP.pfFor ? PVP.pfFor(ch) : null, L = Math.max(1, (P ? P.lvl : SAVE.lvl) | 0);
      const am = atkLM(L), hm = hpLM(L), S = P ? { atk: 0, hp: 0, def: 0, boss: 0, crit: 0 } : setBonus(ch), B = P ? { atk: 0, def: 0, hp: 0, exp: 0, loot: 0 } : buffMul();
      r.atk = r.atk * am * (1 + S.atk + B.atk); r.maxHp = Math.round(r.maxHp * hm * (1 + S.hp + B.hp)); r.def = (r.def + Math.max(0, L - 30) * .25) * (1 + S.def + B.def);
      r.crit = Math.min(.75, r.crit + S.crit + lvCrit(L)); r.cdm = 1.8 + Math.min(.6, Math.max(0, L - 30) * .002); r.spdM = 1 + lvSpd(L);
      r.wx = r.wx || {}; if (S.boss) r.wx.boss = (r.wx.boss || 0) + S.boss; if (B.exp) r.wx.exp = (r.wx.exp || 0) + B.exp; if (B.loot) { r.wx.gold = (r.wx.gold || 0) + B.loot; r.wx.mat = (r.wx.mat || 0) + B.loot; }
      if (r.wx.cdm) r.cdm += r.wx.cdm; r.x2 = { L, am, hm, S, B }; } catch (e) { if (!X2.cerr) { X2.cerr = 1; console.error('[X2] stats', e); } }
    return r; }; }
/* movement speed grows a little with level: the hero gets its own copy of the hero table */
{ const rf0 = Player.prototype.refresh; Player.prototype.refresh = function () { rf0.apply(this, arguments); try { const m = this.s && this.s.spdM || 1, B = HERO[this.ch];
    if (m > 1.001 && !G.pvp) { if (!this.H || this.H.__m !== m || Object.getPrototypeOf(this.H) !== B) { const o = Object.create(B); o.spd = B.spd * m; o.walk = B.walk * m; o.__m = m; this.H = o; } } else if (this.H !== B) this.H = B; } catch (e) {} }; }
/* combat power: one number for "am I ready" */
function power(s) { if (!s) return 0; const cr = Math.min(.75, s.crit || 0), cd = s.cdm || 1.8; return Math.round(s.atk * (1 + cr * (cd - 1)) * (s.dmgMul || 1) * 4 + s.maxHp * .9 + s.def * 6 + (s.wx && s.wx.boss ? s.atk * s.wx.boss * 3 : 0)); }
X2.power = power;
X2.myPower = ch => { try { return power(calcStats(ch || SAVE.char || 'sam')); } catch (e) { return 0; } };
/* power the game expects at a level with the gear of a tier (the "recommended power") */
X2.recPower = (L, t) => Math.round(expAtk(L, t) * 1.12 * 4 + expHp(L, t) * .9 + expDef(L, t) * 6);

/* level up: a real notification, refreshed heroes, milestone rewards every 10 levels */
{ const ge0 = window.gainExp; window.gainExp = function (n) { const l0 = SAVE.lvl | 0; const r = ge0.apply(this, arguments);
    try { const l1 = SAVE.lvl | 0; if (l1 > l0) { X2.onLevel(l0, l1); } } catch (e) { console.error('[X2] level', e); } return r; }; }
X2.onLevel = function (l0, l1) { const s = XS(); note('legend', TR('Level up!', 'Level naik!'), TR('Level ', 'Level ') + l1 + ' · ' + TR('ATK ×', 'ATK ×') + atkLM(l1).toFixed(2) + ' · HP ×' + hpLM(l1).toFixed(2), 'star');
  for (let l = l0 + 1; l <= l1; l++) if (l % 10 === 0 && !s.st['m' + l]) { s.st['m' + l] = 1; const g = Math.round(500 + l * l * 3); SAVE.gold += g; SAVE.stats.gold += g; SAVE.potions += 2; if (l % 50 === 0) { s.inv.gpot = (s.inv.gpot | 0) + 3; s.inv.might = (s.inv.might | 0) + 1; }
    note('item', TR('Milestone: level ', 'Pencapaian: level ') + l, '+' + fmt(g) + ' gold, +2 ' + TR('potions', 'ramuan') + (l % 50 === 0 ? ', ' + TR('3 Greater Potions, 1 Elixir', '3 Ramuan Agung, 1 Eliksir') : ''), 'trophy'); }
  if (l1 >= 50) try { unlockAch('x2_l50'); } catch (e) {} if (l1 >= 100) try { unlockAch('x2_l100'); } catch (e) {} if (l1 >= 200) try { unlockAch('x2_l200'); } catch (e) {}
  for (const p of G.players || []) try { p.refresh(); } catch (e) {} };
for (const [id, n, d, dn, dd, ic] of [['x2_l50', 'Seasoned Slayer', 'Reach level 50.', 'Pembantai Berpengalaman', 'Capai level 50.', 'star'], ['x2_l100', 'Centurion', 'Reach level 100.', 'Centurion', 'Capai level 100.', 'crown'], ['x2_l200', 'Beyond the Limit', 'Reach level 200.', 'Melampaui Batas', 'Capai level 200.', 'crown'],
  ['x2_vka', 'Calamity Ended', 'Defeat Vorthak, the Ascended Calamity.', 'Bencana Berakhir', 'Kalahkan Vorthak, Bencana yang Bangkit.', 'dragon'], ['x2_aiimp', 'Machine Breaker', 'Beat the IMPOSSIBLE AI in PVP VS AI.', 'Penghancur Mesin', 'Kalahkan AI IMPOSSIBLE di PVP VS AI.', 'twin'],
  ['x2_map150', 'Cartographer of Ruin', 'Clear all 150 maps.', 'Kartografer Kehancuran', 'Selesaikan semua 150 map.', 'flag_en'], ['x2_tower', 'Top of the Tower', 'Clear floor X of the Tower of Trials.', 'Puncak Menara', 'Selesaikan lantai X Menara Ujian.', 'trophy']]) {
  if (!ACH.some(a => a[0] === id)) ACH.push([id, n, d]); try { ACHIC[id] = ic; } catch (e) {} reg('ac.' + id, n, dn); reg('ac.' + id + '.d', d, dd); }

/* ---------------------------------------------------------------------
   2. RARITY: seven tiers. Common (q0), Uncommon (q0 + uc), Rare, Epic,
   Legendary, Mythic, Ancient. Internal tiers stay 0..5, so every recipe,
   upgrade and aura rule of the older modules keeps working.
   --------------------------------------------------------------------- */
const RAR7 = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Ancient'], RAR7ID = ['Biasa', 'Tak Biasa', 'Langka', 'Epik', 'Legendaris', 'Mitis', 'Kuno'];
const RCOL7 = ['#c8c8d0', '#7ae07a', '#5cb8ff', '#c58cff', '#ffb040', '#ff5a8a', '#ff4a2a'];
const r7 = g => g ? (g.q === 0 ? (g.uc ? 1 : 0) : g.q + 1) : 0;
X2.rar = id => { const g = GEAR[id]; const k = r7(g); return { k, n: LANG === 'id' ? RAR7ID[k] : RAR7[k], c: RCOL7[k] }; };
X2.RAR7 = RAR7; X2.RCOL7 = RCOL7; window.X2R7 = r7;

/* ---------------------------------------------------------------------
   3. WEAPON CATEGORIES: eight fighting styles, each with its own shape on
   the rig, swing timing and reach, and a skill on the special button.
   Great sword, dual blades and spear reuse the saga movesets; axe, staff,
   katana and fist weapons are new.
   --------------------------------------------------------------------- */
const CAT = {
  sword: { n: ['Sword', 'Pedang'], noun: ['Blade', 'Pedang'], m: 1, d: ['Balanced swings. Skill: the hero\'s own.', 'Ayunan seimbang. Skill: milik sang pahlawan.'] },
  great: { n: ['Great Sword', 'Pedang Besar'], noun: ['Greatsword', 'Pedang Besar'], m: 1.25, wk: 'great', d: ['Slow, wide, unstoppable. Skill: Abyss Cleave.', 'Lambat, lebar, tak tertahan. Skill: Belahan Jurang.'] },
  dual: { n: ['Dual Blade', 'Pedang Ganda'], noun: ['Twinblades', 'Bilah Kembar'], m: .85, wk: 'twin', d: ['Two hits per swing. Skill: Shadow Dance.', 'Dua tebasan per ayunan. Skill: Tarian Bayangan.'] },
  spear: { n: ['Spear', 'Tombak'], noun: ['Lance', 'Tombak'], m: .95, wk: 'spear', d: ['Longest reach. Skill: Celestial Pierce.', 'Jangkauan terpanjang. Skill: Tombak Surgawi.'] },
  axe: { n: ['Axe', 'Kapak'], noun: ['Cleaver', 'Kapak'], m: 1.15, wk: 'axe', d: ['Heavy blows that break armor. Skill: Whirlwind.', 'Pukulan berat pemecah zirah. Skill: Pusaran Angin.'] },
  staff: { n: ['Magic Staff', 'Tongkat Sihir'], noun: ['Staff', 'Tongkat'], m: .9, wk: 'staff', d: ['Every swing casts a bolt. Skill: Arcane Meteor.', 'Setiap ayunan melepas sihir. Skill: Meteor Arkana.'] },
  katana: { n: ['Katana', 'Katana'], noun: ['Katana', 'Katana'], m: .95, wk: 'katana', d: ['Fast and precise, crits cut deeper. Skill: Iaido Flash.', 'Cepat dan presisi, kritikal lebih dalam. Skill: Kilat Iaido.'] },
  fist: { n: ['Fist Weapon', 'Senjata Tinju'], noun: ['Knuckles', 'Buku Jari'], m: .8, wk: 'fist', d: ['Blinding combos, fills the ultimate. Skill: Hundred Fists.', 'Kombo kilat, mengisi ultimate. Skill: Seratus Tinju.'] } };
const CATK = Object.keys(CAT); X2.CAT = CAT;
const X2W = X2.W = {};               /* weapon id -> {cat, el, blade, edge, glow} */
const WK = RB.WK || (RB.WK = {});
const ELEM = { fire: { elem: 'fire', arc: 'fire', fx: 'fire' }, ice: { elem: 'ice', arc: 'ice', fx: 'ice' }, bolt: { elem: 'bolt', arc: 'gold', fx: 'bolt' }, shadow: { elem: 'leech', arc: 'shadow', fx: 'shadow' }, bane: { elem: 'bane', arc: 'shadow', fx: 'shadow' }, light: { arc: 'gold', holy: 1 }, poison: { arc: 'dark', psn: 1 }, none: {} };
function addWeapon(id, n, nid, r, q, cat, atk, x) { x = x || {}; const C = CAT[cat], el = ELEM[x.el || 'none'] || {}, st = { atk: Math.round(atk * C.m) };
  if (cat === 'sword') st.crit = .04; if (cat === 'great') st.boss = .08; if (cat === 'dual') { st.crit = .08; st.ls = .02; } if (cat === 'spear') st.chain = .15; if (cat === 'axe') st.burst = .25;
  if (cat === 'staff') { st.mp = 30 + 10 * Math.max(0, r - 9); st.mpk = 3 + Math.max(0, r - 9); } if (cat === 'katana') st.crit = .12; if (cat === 'fist') { st.crit = .06; st.ult = .15; }
  if (el.holy) st.holy = .02 + .002 * Math.max(0, r - 9); if (el.psn) st.psn = .35; if (x.st) Object.assign(st, x.st);
  const sw = { n, atk: st.atk, leg: q >= 3 ? 1 : 0, w: 1, blade: x.blade || '#d2dcea', edge: x.edge || '#ffffff', d: '' }; if (el.elem) sw.elem = el.elem; if (el.arc) sw.arc = el.arc; if (st.crit) sw.crit = st.crit; if (!sw.leg) sw.cost = 0;
  SWORDS[id] = sw; const s2 = Object.assign({}, st); delete s2.crit; X.G_('sword', id, n, r, q, s2, Object.assign({ nid, x2: 1, cat }, x.g || {}));
  if (x.uc) GEAR[id].uc = 1; if (x.set != null) GEAR[id].set = x.set; if (x.rc) GEAR[id].rc = x.rc; if (x.bian) GEAR[id].bian = 1;
  X2W[id] = { cat, el: x.el || 'none', blade: sw.blade, edge: sw.edge, gem: x.gem || sw.edge }; if (C.wk) WK[id] = C.wk;
  const rr = r7(GEAR[id]); reg('sw.' + id, n, nid || n); reg('sw.' + id + '.d', RAR7[rr] + ' · ' + C.n[0] + '. ' + C.d[0], RAR7ID[rr] + ' · ' + C.n[1] + '. ' + C.d[1]); return GEAR[id]; }
X2.addWeapon = addWeapon;

/* early weapons, so every style can be tried from the first region (Tio forges them) */
[['x2_great0', 'Iron Greatsword', 'Pedang Besar Besi', 0, 0, 'great', 7, '#b8c0cc'], ['x2_dual0', 'Twin Daggers', 'Belati Kembar', 0, 0, 'dual', 7, '#d8dce6'], ['x2_spear0', 'Ash Spear', 'Tombak Abu', 0, 0, 'spear', 7, '#c8ccd6'],
 ['x2_axe0', "Woodcutter's Axe", 'Kapak Penebang', 0, 0, 'axe', 7, '#a8a8b0'], ['x2_staff0', 'Apprentice Staff', 'Tongkat Murid', 0, 0, 'staff', 7, '#7ac8ff', 'ice'], ['x2_kat0', 'Ronin Katana', 'Katana Ronin', 0, 0, 'katana', 7, '#e8eef8'], ['x2_fist0', 'Leather Knuckles', 'Buku Jari Kulit', 0, 0, 'fist', 7, '#8a6a4a'],
 ['x2_great1', 'Ruin Breaker', 'Pemecah Reruntuhan', 1, 0, 'great', 15, '#7af0e0', 'none', 1], ['x2_dual1', 'Viper Fangs', 'Taring Ular', 1, 0, 'dual', 15, '#8ae04a', 'poison', 1], ['x2_spear1', 'Sentinel Pike', 'Tombak Penjaga', 1, 0, 'spear', 15, '#c8b8ff', 'bolt', 1],
 ['x2_axe1', 'Bonecleaver', 'Kapak Tulang', 2, 0, 'axe', 22, '#e0dcc8', 'shadow', 1], ['x2_staff1', 'Emberwood Staff', 'Tongkat Kayu Bara', 2, 0, 'staff', 22, '#ff8a30', 'fire', 1], ['x2_kat1', 'Moonlit Katana', 'Katana Cahaya Bulan', 2, 0, 'katana', 22, '#c8e0ff', 'light', 1], ['x2_fist1', 'Iron Fists', 'Tinju Besi', 2, 0, 'fist', 22, '#9aa6b8', 'none', 1]
].forEach(([id, n, nid, r, q, cat, atk, blade, el, uc]) => addWeapon(id, n, nid, r, q, cat, atk, { blade, el, uc }));


/* ---------- weapon shape on the rig: every category draws differently ---------- */
function wpnRig(id, R) { const W = X2W[id]; if (!W) return; const bl = H(W.blade), ed = H(W.edge), gm = H(W.gem || W.edge), q = GEAR[id] ? GEAR[id].q : 0;
  const gold = H(q >= 4 ? '#ff8ac8' : q >= 3 ? '#ffd060' : '#c8a060'), grip = H('#2a1a20'), w1 = R.w1 || {};
  switch (W.cat) {
    case 'sword': R.w1 = Object.assign({}, w1, { kind: 'sword', len: 15 + Math.min(3, q), wide: 2, blade: bl, edge: ed, fuller: mul(bl, .7), guard: gold, gem: gm, pommel: gold, grip, gw: 3, gl: 3 }); break;
    case 'great': R.w1 = Object.assign({}, w1, { kind: 'great', len: 20 + Math.min(2, q >> 1), wide: 3, blade: bl, edge: ed, rune: gm, guard: gold, gem: gm, gw: 4, gl: 4, grip, pommel: gold, fuller: mul(bl, .45) }); if (R.w2 && R.id === 'sya') R.w2 = null; break;
    case 'dual': { const tw = { kind: 'fang', len: 12, wide: 1, blade: bl, edge: ed, tooth: gm, guard: gold, gem: gm, gw: 2, gl: 2, grip }; R.w1 = tw; R.w2 = Object.assign({}, tw, { len: 11 }); } break;
    case 'spear': R.w1 = { kind: 'cspear', len: 20, back: 9, blade: bl, edge: ed, grip: gold, wing: gm }; if (R.w2 && R.id === 'sya') R.w2 = null; break;
    case 'axe': R.w1 = { kind: 'axe', len: 14, wide: 5, blade: bl, edge: ed, grip: H('#5a3a22') }; if (R.w2 && R.id === 'sya') R.w2 = { kind: 'axe', len: 11, wide: 4, blade: bl, edge: ed, grip: H('#5a3a22') }; break;
    case 'staff': R.w1 = { kind: 'staff', len: 18, orb: 2 + (q >= 3 ? 1 : 0), blade: gm, edge: H('#ffffff'), grip: H('#6a4a2a') }; if (R.w2 && R.id === 'sya') R.w2 = null; break;
    case 'katana': R.w1 = Object.assign({}, w1, { kind: 'sword', len: 18, wide: 1, blade: bl, edge: ed, guard: gold, gem: gold, gw: 1, gl: 4, grip: H('#1a1224'), pommel: gold, fuller: null }); if (R.w2 && R.id === 'sya') R.w2 = Object.assign({}, R.w1, { len: 10 }); break;
    case 'fist': R.w1 = { kind: 'claw', len: 4, blade: bl }; R.w2 = { kind: 'claw', len: 3, blade: bl }; break; } }
{ const d0 = MWU.dress; MWU.dress = function (ch, R, e) { R = d0.call(this, ch, R, e); try { if (e && X2W[e.sword] && ch !== 'geral') wpnRig(e.sword, R); } catch (er) { console.error('[X2] dress', er); } return R; }; }

/* ---------- icons: a shape per category ---------- */
function catIcon(p, id) { const W = X2W[id], b = mat(W.blade), e = H(W.edge), g = H('#f2c14e'), gr = H('#5a3a22');
  switch (W.cat) {
    case 'great': p.line(3, 13, 12, 4, b, 3); p.line(4, 12, 13, 3, e, 1); p.line(2, 10, 6, 14, g, 1); p.line(1, 15, 3, 13, gr, 2); break;
    case 'dual': icoSword(p, W.blade, W.edge, '#f2c14e'); mirrorInto(p, q => icoSword(q, W.blade, W.edge, '#f2c14e')); break;
    case 'spear': p.line(2, 14, 12, 4, gr, 1); p.poly([[11, 2], [15, 1], [14, 5], [12, 6]], b); p.set(14, 2, e); p.line(10, 3, 13, 6, g, 1); break;
    case 'axe': p.line(3, 14, 11, 3, gr, 2); p.poly([[8, 2], [14, 1], [15, 7], [11, 8]], b); p.line(14, 1, 15, 7, e, 1); break;
    case 'staff': p.line(3, 15, 11, 5, gr, 2); p.disc(12, 4, 3, b); p.set(11, 3, H('#ffffff')); p.set(9, 4, g); p.set(13, 7, g); break;
    case 'katana': for (let i = 0; i < 12; i++) p.set(3 + i, 13 - i - (i > 7 ? 1 : 0), i > 10 ? e : b); for (let i = 0; i < 11; i++) p.set(4 + i, 13 - i, e); p.disc(4, 12, 1, g); p.line(1, 15, 3, 13, H('#1a1224'), 2); break;
    case 'fist': p.rect(4, 6, 8, 6, gr); for (let k = 0; k < 4; k++) { p.rect(4 + k * 2, 4, 2, 3, b); p.set(4 + k * 2, 3, e); } p.rect(5, 12, 6, 2, gr); break;
    default: icoSword(p, W.blade, W.edge, '#f2c14e', GEAR[id] && GEAR[id].q >= 3 ? '#9a6ae8' : null); }
  if (p.shade) p.shade(); }
{ const s0 = IDEF.sword; IDEF.sword = (p, id) => { if (id && X2W[id]) { try { return catIcon(p, id); } catch (e) {} } return s0(p, id); }; }

/* ---------- swing timing and reach of the four new styles ---------- */
const MODX = {};
const catOf = p => { const id = p && p.s && p.s.swId; return id && X2W[id] ? X2W[id].cat : ''; };
X2.catOf = catOf;
function modX(a, cat, k, ch) { const key = ch + '|' + cat + '|' + k; if (MODX[key]) return MODX[key]; const o = Object.assign({}, a);
  const sc = f => { const S = n => Math.max(1, Math.round(n * f)); if (o.dur) o.dur = S(o.dur); if (o.act) o.act = o.act.map(S); if (o.nx) o.nx = S(o.nx); if (o.re) o.re = o.re.map(S); if (o.arcs) o.arcs = o.arcs.map(S); if (o.hopT) o.hopT = S(o.hopT); };
  if (o.box) o.box = o.box.slice(); if (o.kb) o.kb = o.kb.slice();
  if (cat === 'axe') { sc(1.1); o.dm *= 1.22; if (o.box) { o.box[2] += 6; o.box[1] -= 4; o.box[3] += 4; } if (o.kb) o.kb[0] *= 1.3; if (k === 'heavy' || k === 'l5') { o.armor = 1; o.quake = 1; } o.snd = 'sw_heavy'; o.x2axe = 1; }
  else if (cat === 'staff') { o.dm *= .78; o.x2bolt = 1; if (!o.arcs) o.snd = 'chime'; }
  else if (cat === 'katana') { sc(.88); if (o.box) o.box[2] += 4; if (o.fin) o.x2kc = 1; if (!o.arcs) o.snd = 'sw_sya'; }
  else if (cat === 'fist') { sc(.7); o.dm *= .62; if (o.box) { o.box[2] = Math.max(16, o.box[2] - 6); } if (o.lg) o.lg *= .7; o.x2fist = 1; o.snd = 'gp_jab'; }
  o.rbW = cat; return MODX[key] = o; }
{ const st0 = Player.prototype.start; Player.prototype.start = function (k) { st0.call(this, k); try { const c = catOf(this); if ((c === 'axe' || c === 'staff' || c === 'katana' || c === 'fist') && this.ca && !this.ca.plunge && this.ch !== 'geral') this.ca = modX(this.ca, c, k, this.ch); } catch (e) {} }; }

/* staff bolts: one per swing, at the first active frame */
const A_ST = { dm: .7, kb: [1, -1], hs: 2, sh: 1, x2s: 1 }, A_MT = { dm: 2.6, kb: [2, -4], knock: 1, hs: 6, sh: 5, spc: 1 }, A_WW = { dm: 1.1, kb: [1.5, -2], hs: 3, sh: 2, spc: 1 }, A_IA = { dm: 3, kb: [2, -2], knock: 1, hs: 8, sh: 4, spc: 1 }, A_HF = { dm: .55, kb: [.4, -.6], hs: 1, sh: 1, spc: 1 };
const SETOF = { fire: 'fire', ice: 'ice', bolt: 'gold', shadow: 'dark', bane: 'dark', light: 'gold', poison: 'dark', none: 'ice' };
function staffTick(p) { if (p.st !== 'atk' || !p.ca || !p.ca.x2bolt || p.t !== p.ca.act[0]) return; const W = X2W[p.s.swId] || {}, set = SETOF[W.el] || 'ice';
  G.shots.push({ kind: 'wave', set, x: p.x + p.face * 12, y: p.y - 15, vx: p.face * 5.2, vy: 0, dmg: 0, from: 'p', src: p, life: 34, r: 8, pierce: 0, hs: new Set(), a: A_ST, t: 0, ghost: 1 }); AU.sfx('chime'); }
/* skills of the new styles (special button, outside duels) */
function hitArea(p, A, x0, x1, y0, y1) { for (const e of G.enemies) { if (e.st === 'dead' || e.gone) continue; const b = e.box(); if (b[0] + b[2] < x0 || b[0] > x1 || b[1] + b[3] < y0 || b[1] > y1) continue; if (p.hs.has(e)) continue; p.hs.add(e); p.dealHit(e, A, { b, m: 1 }, [clamp(p.x, b[0], b[0] + b[2]), b[1] + b[3] / 2], e.x > p.x ? 1 : -1); } }
const SKX = {
  axe(p, t) { p.vx *= .7; p.inv = Math.max(p.inv, 2);
    if (t >= 6 && t <= 42 && (t - 6) % 9 === 0) { p.hs.clear(); hitArea(p, A_WW, p.x - 44, p.x + 44, p.y - 42, p.y + 2); fxAdd({ k: 'arc', set: 'fire', n: 'big', x: p.x, y: p.y - 14, face: ((t - 6) / 9) & 1 ? 1 : -1 }); AU.sfx('sw_heavy'); G.shake = Math.max(G.shake, 2);
      for (const e of G.enemies) { if (e.st === 'dead' || e.gone || e.c.boss || e.c.dragon || e.c.vk || Math.abs(e.x - p.x) > 80 || Math.abs(e.y - p.y) > 40) continue; e.vx = (p.x - e.x) * .06; } }
    if (t >= 50) p.st = 'free'; },
  staff(p, t) { p.vx *= .6; if (t < 16) { if (t % 2 === 0) pt(p.x + p.face * rnd(20, 70), p.y - rnd(40, 80), 0, 1.5, 12, PC.fire, 1, 0, 1); return; }
    if (t === 16 || t === 24 || t === 32) { const k = (t - 16) / 8, x = p.x + p.face * (34 + k * 26), gy = groundBelow(x, p.y - 30) || p.y; p.hs.clear(); hitArea(p, A_MT, x - 26, x + 26, gy - 60, gy + 2);
      fxAdd({ k: 'pillar', x, y: gy, col: '#ffb040', h: 70 }); ring(x, gy - 8, 'fire'); sparks(x, gy - 8, 10, 'fire', 2.6); AU.sfx('boom'); G.shake = Math.max(G.shake, 4); }
    if (t >= 44) p.st = 'free'; },
  katana(p, t) { if (t === 0) { p.x2ix = p.x; p.inv = Math.max(p.inv, 26); AU.sfx('sw_sya'); }
    if (t < 10) { p.vx = p.face * 7.5; if (SAVE.set.q > 0) fxAdd({ k: 'ghost', S: p.S, an: p.an, at: p.at, x: p.x, y: p.y, face: p.face, col: '#c8e0ff' }); return; }
    if (t === 10) { p.vx = 0; }
    if (t === 22) { p.hs.clear(); const a = Math.min(p.x2ix, p.x) - 10, b = Math.max(p.x2ix, p.x) + 10; hitArea(p, A_IA, a, b, p.y - 34, p.y + 2); fxAdd({ k: 'arc', set: 'ice', n: 'big', x: (a + b) / 2, y: p.y - 14, face: p.face }); ring(p.x, p.y - 12, 'white'); AU.sfx('crit'); G.hitStop = Math.max(G.hitStop, 6); }
    if (t >= 36) p.st = 'free'; },
  fist(p, t) { p.vx *= .5; if (t >= 4 && t <= 40 && t % 4 === 0) { p.hs.clear(); hitArea(p, A_HF, p.face > 0 ? p.x : p.x - 34, p.face > 0 ? p.x + 34 : p.x, p.y - 30, p.y); if (t % 8 === 0) fxAdd({ k: 'arc', set: 'gold', n: 'sm', x: p.x + p.face * 12, y: p.y - 15 + rnd(-6, 6), face: p.face }); AU.sfx('gp_jab'); }
    if (t === 42) { p.hs.clear(); hitArea(p, A_IA, p.face > 0 ? p.x : p.x - 40, p.face > 0 ? p.x + 40 : p.x, p.y - 34, p.y); ring(p.x + p.face * 18, p.y - 14, 'big'); AU.sfx('hit2'); G.shake = Math.max(G.shake, 3); }
    if (t >= 50) p.st = 'free'; } };
{ const sp0 = Player.prototype.special; Player.prototype.special = function () { const c = catOf(this); if (SKX[c] && !G.pvp && this.ch !== 'geral') { try { SKX[c](this, this.t); } catch (e) { this.st = 'free'; console.error('[X2] skill', e); } return; } return sp0.call(this); }; }
/* on-hit effects of the new styles: axe breaks armor, katana finishers always crit, fists charge the ultimate */
{ const ch0 = RB.combatHit; RB.combatHit = function (pl, e, a, x, y, dealt, crit, bigE) { if (ch0) ch0.apply(this, arguments);
    try { if (a.x2axe) { e.x2brk = 180; if (crit) { fxAdd({ k: 'arc', set: 'fire', n: 'v', x, y, face: pl.face }); label(TR('SUNDER', 'REMUK'), x, y - 16, '#ffb04a'); } }
      if (a.x2fist) pl.ult = Math.min(100, pl.ult + .9);
      if (a.x2kc && !crit && e.st !== 'dead' && !a.chain) { e.hit({ dmg: Math.max(1, Math.round(dealt * .6)), kx: 0, ky: 0, src: pl, chain: 1 }); label('ISSEN', x, y - 14, '#c8e0ff'); }
      if (crit && !a.chain && (a.x2s || catOf(pl) === 'staff')) ring(x, y, 'ice'); } catch (er) {} }; }
/* armor break: hits on a sundered enemy deal 15% more */
{ const dh0 = Player.prototype.dealHit; Player.prototype.dealHit = function (e, a, B, p, dir) { if (e && e.x2brk > 0 && !(G.pvp)) { const c0 = G.cheat; G.cheat = (c0 || 1) * 1.15; try { return dh0.apply(this, arguments); } finally { G.cheat = c0; } } return dh0.apply(this, arguments); }; }


/* ---------------------------------------------------------------------
   4. NINE NEW REGIONS (maps 51-149) AND THE DOMAIN (map 150)
   Each region: its own tileset style, palette, weather, decoration, hazard,
   music, five named monster kinds with their own traits, champions, a mini
   boss, guardians, a sub boss on map 6 and the region boss on map 11.
   Stage indexes 100-198 are the new maps, 199 the Domain, 200-209 the Tower.
   --------------------------------------------------------------------- */
Object.assign(DPAL, {
  frost: { B: ['#3a6ab8', '#8ad0ff', '#1a2a5a'], B2: '#2a4a8a', BL: ['#e0f4ff', '#ffffff', '#8ab8e0'], HN: ['#e8f4ff', '#ffffff', '#8aa8c8'], G: '#bff0ff', DK: '#0a1430', EYE: '#e0faff', EYE2: '#4ac8ff', M1: '#0a1a3a', M2: '#8ae8ff', GL: '#b0f0ff' },
  magma: { B: ['#2a1410', '#5a2418', '#100604'], B2: '#1e0c08', BL: ['#ff7a20', '#ffd060', '#c8320a'], HN: ['#3a2a24', '#6a4a3a', '#120a08'], G: '#ffb040', DK: '#080202', EYE: '#fff060', EYE2: '#ff6a10', M1: '#2a0602', M2: '#ff8a20', GL: '#ff7a20' },
  crimson: { B: ['#6a0a14', '#b8222a', '#30040a'], B2: '#480810', BL: ['#1a1014', '#3a2a30', '#080406'], HN: ['#f0e0c8', '#ffffff', '#a89070'], G: '#ffd060', DK: '#1a0206', EYE: '#ffe060', EYE2: '#ff3a1a', M1: '#2a0208', M2: '#ff4a2a', GL: '#ff3a3a' },
  sun: { B: ['#e0a030', '#ffe08a', '#9a5a10'], B2: '#b87818', BL: ['#ffffff', '#ffffff', '#e8d8b0'], HN: ['#fff6d8', '#ffffff', '#c8a860'], G: '#ffffff', DK: '#3a2006', EYE: '#7af0ff', EYE2: '#2a9ae0', M1: '#5a2a08', M2: '#fff0a0', GL: '#ffe89a' },
  night: { B: ['#14102a', '#3a2a6a', '#06040e'], B2: '#0e0a1c', BL: ['#6a2a8a', '#c060ff', '#2a0a3a'], HN: ['#0a0812', '#2a2440', '#040208'], G: '#e0a0ff', DK: '#020106', EYE: '#ff2a6a', EYE2: '#ffb0d0', M1: '#08020e', M2: '#c060ff', GL: '#a050ff' } });
/* recolor of the shared monster art per new region (hue, strength, saturation, light) */
X.RHUE.push([150, .55, .75, .7], [285, .6, .9, .78], [205, .85, .9, 1.05], [14, .8, 1.25, .85], [0, .7, 1.2, .82], [190, .7, 1, .9], [345, .85, 1.3, .7], [48, .7, 1.1, 1.2], [270, .9, 1.1, .6], [300, .9, 1.2, .62]);

const NR = [
 { k: 'wild', n: 'Dark Wilderness', idn: 'Belantara Gelap', art: 0, music: 'forest', gap: 'water', mech: '', x2mech: 'fog', el: 'poison', pre: ['Gloomfang', 'Gloomfang'], col: '#3a5a2a', blade: '#8ae04a', css: 'brightness(.65) saturate(.8) hue-rotate(40deg)',
   pool: [['goblin', 'Gloom Raider', 'Perampok Kelam', 'fast'], ['spider', 'Venomweb Lurker', 'Pengintai Jaring Racun', 'venom'], ['bat', 'Nightwing', 'Sayap Malam', 'fly'], ['orc', 'Wildhide Brute', 'Raksasa Kulit Liar', 'stun'], ['archer', 'Thornbow Hunter', 'Pemburu Busur Duri', 'ranged']],
   mini: ['orcchief', 'Wildhide Alpha', 'Alfa Kulit Liar'], guard: ['shadowmaster', 'Gloom Stalker', 'Pemburu Kelam'], sub: ['arachne', 'Mother of Thorns', 'Induk Duri'], boss: ['grukk', 'Vargath, the Feral King', 'Vargath, Raja Buas'],
   mats: [['Gloomwood Bark', 'feather', '#5a8a3a'], ['Feral Fang', 'fang', '#c8e0a0'], ['Feral Crown', 'crest', '#7ae04a']],
   maps: ['Blackroot Edge', 'Howling Thicket', 'Mire of Eyes', 'Gallows Grove', 'Witchlight Hollow', 'Thornmother Den', 'Ravenmoor', 'Rotting Causeway', 'Wolfmoon Ridge', 'Elderbark Gate', 'Feral Throne'],
   theme: { key: 'x2wild', style: 'dirt', fill: ['#2a2a1e', '#1e1e16', '#3a3a28'], cap: ['#2e5a2a', '#4a8a3a', '#183a18'], capH: 4, plat: ['#4a3a2a', '#6a5640', '#2a2018'], liquid: ['#1a3a2a', '#5a9a6a', '#0a1a12'], dark: .5, amb: '#060e08', weather: 'leaf', deco: ['bush', 'grass', 'bone', 'stone', 'glowshroom'] }, bg: { m: [.62, .8, .58], sat: .6 } },
 { k: 'curse', n: 'Cursed Kingdom', idn: 'Kerajaan Terkutuk', art: 1, music: 'castle', gap: 'spike', mech: 'curse', el: 'shadow', pre: ['Hexbound', 'Hexbound'], col: '#5a3a7a', blade: '#b080ff', css: 'hue-rotate(60deg) saturate(.7) brightness(.8)',
   pool: [['skeleton', 'Hollow Legionary', 'Legiuner Hampa', 'block'], ['knight', 'Cursed Paladin', 'Paladin Terkutuk', 'leech'], ['assassin', 'Plague Cutthroat', 'Penggorok Wabah', 'venom'], ['demon', 'Hex Caster', 'Perapal Kutukan', 'ranged'], ['bat', 'Crypt Wing', 'Sayap Makam', 'fly']],
   mini: ['guardcaptain', 'Revenant Captain', 'Kapten Hantu'], guard: ['shadowmaster', 'Plague Bishop', 'Uskup Wabah'], sub: ['arachne', 'Widow of the Crypt', 'Janda Makam'], boss: ['malgrim', 'Morvane, the Hollow Crown', 'Morvane, Mahkota Hampa'],
   mats: [['Grave Ash', 'dust', '#a898c8'], ['Hex Sigil', 'crest', '#b080ff'], ['Hollow Crown Shard', 'crest', '#ffd040']],
   maps: ['Ashen Gatehouse', 'Bell of Plague', 'Ossuary Market', 'Silent Cathedral', 'Gallery of Saints', 'Widow Crypt', 'Bloodlit Barracks', 'Chapel of Chains', 'Hexed Ramparts', 'Mourning Bridge', 'Throne of Morvane'],
   theme: { key: 'x2curse', style: 'brick', fill: ['#2e2638', '#221c2a', '#3e344c'], cap: ['#4a3a5a', '#76608a', '#1e1628'], capH: 3, plat: ['#3a2e3e', '#5a4a60', '#1e1820'], liquid: ['#4a0a3a', '#c040a0', '#200418'], dark: .6, amb: '#0a0410', weather: 'drip', deco: ['bone', 'rubble', 'skullD', 'stone'] }, bg: { m: [.85, .7, 1.05], sat: .45 } },
 { k: 'fabyss', n: 'Frozen Abyss', idn: 'Jurang Beku', art: 3, music: 'frozen', gap: 'water', mech: 'blizzard', el: 'ice', pre: ['Rimeheart', 'Rimeheart'], col: '#3a6aa8', blade: '#a8ecff', css: 'hue-rotate(10deg) saturate(1.2) brightness(.75)',
   pool: [['icemon', 'Abyssal Golem', 'Golem Jurang', 'regen'], ['archer', 'Frostbite Sniper', 'Penembak Radang Beku', 'frost'], ['bat', 'Shiver Wraith', 'Hantu Gigil', 'fly'], ['knight', 'Rime Sentinel', 'Penjaga Embun Beku', 'block'], ['slime', 'Glacial Ooze', 'Lendir Gletser', 'regen']],
   mini: ['icewarden', 'Avalanche Warden', 'Penjaga Longsoran'], guard: ['orcchief', 'Frost Titan', 'Titan Beku'], sub: ['aurelia', 'Rimewing Drake', 'Naga Sayap Embun', 'frost'], boss: ['glacius', 'Nivara, Abyss Empress', 'Nivara, Maharani Jurang'],
   mats: [['Abyss Ice', 'gem', '#a8e8ff'], ['Rimeheart Core', 'orb', '#6ab8ff'], ['Empress Tear', 'heart', '#e8ffff']],
   maps: ['Whiteout Descent', 'Glass Lake', 'Cavern of Breath', 'Frozen Choir', 'Shardfall Drop', 'Rimewing Eyrie', 'Silent Glacier', 'Crevasse Road', 'Sleeping Leviathan', 'Prism Vault', 'Throne of Nivara'],
   theme: { key: 'x2fabyss', style: 'ice', fill: ['#2a4a7a', '#1e3a64', '#3a5a90'], cap: ['#c8e8ff', '#ffffff', '#8ab8e0'], capH: 5, plat: ['#6a8ab8', '#a8c8f0', '#3a5a88'], liquid: ['#1a3a7a', '#8ac8ff', '#0a1a4a'], dark: .42, amb: '#040a1e', weather: 'snow', deco: ['crystal', 'stone', 'crystal'] }, bg: { m: [.7, .85, 1.25], sat: .7 } },
 { k: 'vland', n: 'Volcanic Land', idn: 'Tanah Vulkanik', art: 2, music: 'village', gap: 'lava', mech: 'meteor', el: 'fire', pre: ['Magmaforged', 'Magmaforged'], col: '#8a2a10', blade: '#ff8a30', css: 'saturate(1.5) hue-rotate(-15deg) brightness(.8)',
   pool: [['demon', 'Cinder Fiend', 'Iblis Bara', 'ranged'], ['orc', 'Obsidian Ogre', 'Ogre Obsidian', 'stun'], ['slime', 'Magma Slime', 'Lendir Magma', 'regen'], ['knight', 'Forge Knight', 'Ksatria Tempa', 'block'], ['bat', 'Ember Bat', 'Kelelawar Bara', 'fly']],
   mini: ['guardcaptain', 'Magma Warden', 'Penjaga Magma'], guard: ['orcchief', 'Lava Brute', 'Raksasa Lava'], sub: ['dravok', 'Cinder Wyrm', 'Naga Abu', 'magma'], boss: ['ignis', 'Pyrraxus, Molten Colossus', 'Pyrraxus, Kolosus Cair'],
   mats: [['Molten Slag', 'dust', '#ff7a30'], ['Pyre Crystal', 'gem', '#ff3a1a'], ['Colossus Heart', 'heart', '#ffb040']],
   maps: ['Smoldering Pass', 'River of Cinders', 'Basalt Steps', 'Forge of Giants', 'Sulfur Fields', 'Wyrm Caldera', 'Burning Aqueduct', 'Glassfire Dunes', 'Obsidian Spire', 'Heart of the Mountain', 'Pyrraxus Crater'],
   theme: { key: 'x2vland', style: 'basalt', fill: ['#2e1a16', '#200e0c', '#442622'], cap: ['#6a2a18', '#a84a24', '#3a1208'], capH: 3, plat: ['#3e2620', '#6a3e30', '#1e0e0a'], liquid: ['#ff6a10', '#fff0a0', '#b81a08'], dark: .35, amb: '#1e0604', weather: 'ember', deco: ['magma', 'rubble', 'bone', 'magma'] }, bg: { m: [1.3, .78, .55], sat: 1.2 } },
 { k: 'dterr', n: 'Dragon Territory', idn: 'Wilayah Naga', art: 5, music: 'lair', gap: 'lava', mech: 'rockfall', el: 'bane', pre: ['Wyrmscale', 'Wyrmscale'], col: '#a8222a', blade: '#ff5a4a', css: 'saturate(1.3) hue-rotate(-20deg)',
   pool: [['guard', 'Dragon Legionnaire', 'Legiuner Naga', 'block'], ['demon', 'Wyrm Priest', 'Pendeta Naga', 'ranged'], ['assassin', 'Scaleblade', 'Bilah Sisik', 'fast'], ['knight', 'Drakeborn Knight', 'Ksatria Keturunan Naga', 'stun'], ['bat', 'Wyvern Hatchling', 'Anak Wyvern', 'fly']],
   mini: ['guardcaptain', 'Dragon Legatus', 'Legatus Naga'], guard: ['icewarden', 'Scale Colossus', 'Kolosus Sisik'], sub: ['aurelia', 'Skyrender Wyvern', 'Wyvern Perobek Langit', 'storm'], boss: ['dravok', 'Kaarthos, the Crimson Tyrant', 'Kaarthos, Tiran Merah', 'crimson'],
   mats: [['Wyrm Scale', 'scale', '#d8463a'], ['Tyrant Horn', 'horn', '#e8dcc0'], ['Crimson Dragon Soul', 'flame', '#ff3a1a']],
   maps: ['Bonefield of Kings', 'Scaled Watchtowers', 'Nesting Cliffs', 'Legion Camp', 'Hatchery Caves', 'Skyrender Peak', 'Temple of Wings', 'Tyrant Road', 'Burning Aerie', 'Crimson Gate', 'Kaarthos Roost'],
   theme: { key: 'x2dterr', style: 'rock', fill: ['#3a2424', '#2a1818', '#4c3030'], cap: ['#8a3a2a', '#c86a4a', '#4a1a12'], capH: 3, plat: ['#5a3a30', '#8a5a48', '#2a1814'], liquid: ['#ff4a1a', '#ffd08a', '#a81a08'], dark: .25, amb: '#1a0806', weather: 'ember', deco: ['bone', 'rubble', 'stone', 'bone'] }, bg: { m: [1.2, .8, .75], sat: 1 } },
 { k: 'tide', n: 'Abyssal Tide', idn: 'Pasang Jurang', art: 1, music: 'cave', gap: 'water', mech: 'float', el: 'bolt', pre: ['Tideborn', 'Tideborn'], col: '#1a6a8a', blade: '#7ae8ff', css: 'hue-rotate(160deg) saturate(1.1) brightness(.8)',
   pool: [['spider', 'Abyss Crab', 'Kepiting Jurang', 'block'], ['slime', 'Brine Jelly', 'Ubur-ubur Asin', 'stun'], ['demon', 'Siren Witch', 'Penyihir Siren', 'ranged'], ['assassin', 'Deep Stalker', 'Pemburu Laut Dalam', 'leech'], ['bat', 'Gulper Ray', 'Pari Penelan', 'fly']],
   mini: ['elderbat', 'Deep Ray', 'Pari Dalam'], guard: ['orcchief', 'Coral Behemoth', 'Behemoth Karang'], sub: ['glacius', 'Tide Sovereign', 'Penguasa Pasang'], boss: ['arachne', 'Thalassa, Leviathan Queen', 'Thalassa, Ratu Leviathan'],
   mats: [['Abyss Pearl', 'orb', '#a8f0ff'], ['Storm Coral', 'gem', '#3ac8e8'], ['Leviathan Eye', 'orb', '#7affd0']],
   maps: ['Sunken Pier', 'Kelp Cathedral', 'Drowned Market', 'Pressure Trench', 'Bioluminous Reef', 'Sovereign Lagoon', 'Wreck of the Argent', 'Siren Grotto', 'Black Current', 'Abyssal Shelf', 'Leviathan Cradle'],
   theme: { key: 'x2tide', style: 'rock', fill: ['#1a3a4a', '#122a38', '#264c5e'], cap: ['#2a8a8a', '#5ac8c0', '#145050'], capH: 3, plat: ['#2a5a6a', '#4a8a9a', '#143a44'], liquid: ['#0a3a6a', '#5ac8ff', '#04203e'], dark: .55, amb: '#02101e', weather: 'drip', deco: ['crystal', 'glowshroom', 'stone', 'bone'] }, bg: { m: [.55, .9, 1.15], sat: .8 } },
 { k: 'demon', n: 'Demon Dimension', idn: 'Dimensi Iblis', art: 2, music: 'castle', gap: 'lava', mech: 'curse', el: 'fire', pre: ['Hellbrand', 'Hellbrand'], col: '#6a0a1a', blade: '#ff3a4a', css: 'hue-rotate(-30deg) saturate(1.6) brightness(.7)',
   pool: [['demon', 'Hellspawn Imp', 'Imp Neraka', 'ranged'], ['orc', 'Doom Brute', 'Raksasa Malapetaka', 'stun'], ['assassin', 'Soul Reaver', 'Perampas Jiwa', 'leech'], ['knight', 'Infernal Knight', 'Ksatria Neraka', 'block'], ['spider', 'Hellweaver', 'Penenun Neraka', 'venom']],
   mini: ['shadowmaster', 'Imp Overlord', 'Raja Imp'], guard: ['guardcaptain', 'Doom Knight', 'Ksatria Malapetaka'], sub: ['ignis', 'Hellfire Avatar', 'Avatar Api Neraka'], boss: ['malgrim', 'Belzorath, Demon Lord', 'Belzorath, Raja Iblis'],
   mats: [['Brimstone', 'dust', '#ff5a3a'], ['Demon Sigil', 'crest', '#ff2a4a'], ['Lord\'s Black Heart', 'heart', '#3a0a14']],
   maps: ['Gate of Screams', 'Bleeding Steppe', 'Chain Forest', 'Pit of Souls', 'Brimstone Keep', 'Avatar Pyre', 'Hall of Torment', 'Inverted Cathedral', 'Bridge of Teeth', 'Lord\'s Antechamber', 'Belzorath Sanctum'],
   theme: { key: 'x2demon', style: 'basalt', fill: ['#2a0a10', '#1e060a', '#3e1018'], cap: ['#6a1018', '#b0283a', '#3a0408'], capH: 3, plat: ['#3e1a1e', '#6a2a30', '#200a0c'], liquid: ['#c80a1a', '#ff8a6a', '#5a0408'], dark: .5, amb: '#180204', weather: 'ember', deco: ['skullD', 'bone', 'magma', 'rubble'] }, bg: { m: [1.25, .55, .6], sat: 1.3 } },
 { k: 'sanct', n: 'Celestial Dragon Sanctum', idn: 'Suaka Naga Langit', art: 3, music: 'lair', gap: 'void', mech: 'sandstorm', el: 'light', pre: ['Sunscale', 'Sunscale'], col: '#c8a040', blade: '#fff0a0', css: 'hue-rotate(-35deg) saturate(1.3) brightness(1.1)',
   pool: [['guard', 'Sanctum Templar', 'Templar Suaka', 'block'], ['archer', 'Sunray Archer', 'Pemanah Sinar Surya', 'ranged'], ['bat', 'Gilded Griffin', 'Griffin Emas', 'fly'], ['icemon', 'Seraph Construct', 'Konstruk Serafim', 'regen'], ['assassin', 'Dawn Blade', 'Bilah Fajar', 'fast']],
   mini: ['elderbat', 'Thunder Roc', 'Roc Guntur'], guard: ['guardcaptain', 'Sanctum Exarch', 'Eksark Suaka'], sub: ['glacius', 'Seraph Colossus', 'Kolosus Serafim'], boss: ['aurelia', 'Solaris, the Dawn Sovereign', 'Solaris, Penguasa Fajar', 'sun'],
   mats: [['Sunstone Dust', 'dust', '#ffe080'], ['Seraph Feather', 'feather', '#fff8e0'], ['Dawn Dragon Scale', 'scale', '#ffd060']],
   maps: ['Golden Stair', 'Cloud Monastery', 'Hall of Hymns', 'Gale Terrace', 'Prism Garden', 'Seraph Bastion', 'Starwell', 'Aurora Bridge', 'Choir of Wings', 'Gate of Dawn', 'Solaris Apex'],
   theme: { key: 'x2sanct', style: 'brick', fill: ['#c8b890', '#a89870', '#e8d8b0'], cap: ['#ffd060', '#fff0a0', '#c8922a'], capH: 4, plat: ['#e8c860', '#fff0a0', '#a87a20'], liquid: ['#8ac8ff', '#ffffff', '#5a9ae0'], dark: 0, amb: '#ffffff', weather: 'dust', deco: ['crystal', 'flower', 'stone'] }, bg: { m: [1.15, 1.05, .8], sat: .8, add: [20, 14, 0] } },
 { k: 'night', n: 'Nightmare Dimension', idn: 'Dimensi Mimpi Buruk', art: 4, music: 'abyss', gap: 'void', mech: '', x2mech: 'rift', el: 'bane', pre: ['Nightmare', 'Mimpi Buruk'], col: '#2a1a4a', blade: '#c060ff', css: 'hue-rotate(80deg) saturate(1.6) brightness(.6)',
   pool: [['assassin', 'Dream Eater', 'Pemakan Mimpi', 'leech'], ['knight', 'Faceless Knight', 'Ksatria Tanpa Wajah', 'stun'], ['demon', 'Nightmare Seer', 'Peramal Mimpi Buruk', 'ranged'], ['spider', 'Mind Spider', 'Laba-laba Pikiran', 'venom'], ['bat', 'Terror Wing', 'Sayap Teror', 'fly']],
   mini: ['shadowmaster', 'Nightmare Weaver', 'Penenun Mimpi Buruk'], guard: ['elderbat', 'Void Matriarch', 'Induk Kehampaan'], sub: ['malgrim', 'The Dreaming King', 'Raja yang Bermimpi'], boss: ['dravok', 'Nyxareth, the Nightmare Wyrm', 'Nyxareth, Naga Mimpi Buruk', 'night'],
   mats: [['Dream Residue', 'dust', '#c080ff'], ['Nightmare Eye', 'orb', '#ff2a6a'], ['Nyxareth Fang', 'fang', '#e0d0ff']],
   maps: ['Threshold of Sleep', 'Hall of Mirrors', 'Endless Staircase', 'Upside Garden', 'Clockless Town', 'Dreaming Court', 'Sea of Whispers', 'Labyrinth of Faces', 'Last Lullaby', 'Edge of Waking', 'Nyxareth Rift'],
   theme: { key: 'x2night', style: 'rock', fill: ['#1a1230', '#120a22', '#2a1c48'], cap: ['#5a2aa8', '#9a5ae8', '#2a1060'], capH: 3, plat: ['#2a1c4a', '#4a3478', '#140c28'], liquid: ['#6a0aa8', '#e0a0ff', '#300450'], dark: .7, amb: '#06020e', weather: 'drip', deco: ['crystal', 'glowshroom', 'skullD', 'crystal'] }, bg: { m: [.75, .45, 1.2], sat: 1.1 } } ];
X2.NR = NR;
const DOMR = { k: 'domain', n: 'Three-Headed Dragon Domain', idn: 'Domain Naga Berkepala Tiga', art: 5, music: 'abyss', gap: 'lava', mech: '', el: 'bane', pre: ['Trinity', 'Trinitas'], col: '#3a0a2a',
  pool: [], mats: [['Trinity Scale', 'scale', '#ff4a6a'], ['Tri-Element Core', 'orb', '#c060ff'], ['Vorthak Heart', 'heart', '#ff2a2a']], maps: ['Vorthak\'s Domain'],
  theme: { key: 'x2dom', style: 'basalt', fill: ['#1e1228', '#140a1c', '#2c1a3a'], cap: ['#5a1a3a', '#9a2a5a', '#2a0a1a'], capH: 3, plat: ['#3a2448', '#5c3a70', '#1e1028'], liquid: ['#6a0a2a', '#ff4a6a', '#300414'], dark: .5, amb: '#0a020a', weather: 'ember', deco: ['crystal', 'bone', 'skullD', 'magma'] }, bg: { m: [.95, .45, .8], sat: .8 } };

/* scaling targets per region tier t (1..9): see expAtk / expHp / expDef */
const tierOf = r => r - 9, rlOf = r => r === 19 ? DOM_RL : RL[r - 10];
const HPN = r => Math.round(6 * expAtk(rlOf(r), tierOf(r))), HPB = r => Math.round(260 * expAtk(rlOf(r), tierOf(r)));
const DMN = r => Math.round(.14 * expHp(rlOf(r), tierOf(r))), DMB = r => Math.round(.2 * expHp(rlOf(r), tierOf(r)));
const XPN = r => Math.max(20, Math.round(expNeed(rlOf(r)) / 400)), GDN = r => Math.round(1.5 * rlOf(r));
X2.rlOf = rlOf; X2.tierOf = tierOf; X2.HPN = HPN; X2.HPB = HPB;
const TRAIT = { fast: { spdM: 1.35, cdm: .75 }, venom: { x2a: 'venom' }, fly: {}, stun: { x2a: 'stun', armor: 1 }, ranged: {}, block: { block: .45 }, leech: { x2a: 'leech' }, regen: { x2a: 'regen' }, frost: { x2a: 'frost' } };
const CHAMP = [['Venomous', 'Berbisa', { x2a: 'venom' }, '#8ae04a'], ['Stunning', 'Pelumpuh', { x2a: 'stun', armor: 1 }, '#ffe27a'], ['Regenerating', 'Beregenerasi', { x2a: 'regen', hpM: 1.3 }, '#7af0a0'], ['Frenzied', 'Mengamuk', { x2a: 'frenzy', spdM: 1.25, cdm: .7 }, '#ff6a4a'], ['Vampiric', 'Vampir', { x2a: 'leech' }, '#ff4a7a'], ['Ironhide', 'Kulit Besi', { armor: 1, block: .4, hpM: 1.5 }, '#c8d0e0']];
X2.CHAMP = CHAMP;
function mkFoe(key, base, n, nid, r, role, x) { const b = ENEMY[base]; if (!b) return null; const e = Object.assign({}, b, { n, wr: r, wb: base, x2: 1 }, x || {}); delete e.hpM;
  const rhp = Math.pow((b.hp || 45) / 45, .55), rdm = Math.pow((b.dmg || 11) / 11, .5), rxp = Math.pow((b.exp || 15) / 15, .5), rgd = Math.pow((b.gold || 6) / 6, .5), hm = (x && x.hpM) || 1;
  const R = { normal: [HPN(r) * rhp, DMN(r) * rdm, XPN(r) * rxp, GDN(r) * rgd], champ: [HPN(r) * rhp * 2.4, DMN(r) * rdm * 1.2, XPN(r) * rxp * 3, GDN(r) * rgd * 3],
    mini: [HPB(r) * .3, DMB(r), XPN(r) * 20, GDN(r) * 25], guard: [HPB(r) * .45, DMB(r) * 1.05, XPN(r) * 30, GDN(r) * 35], sub: [HPB(r) * .75, DMB(r), XPN(r) * 45, GDN(r) * 50], boss: [HPB(r), DMB(r) * 1.05, XPN(r) * 70, GDN(r) * 80] }[role];
  e.hp = Math.round(R[0] * hm); e.dmg = Math.round(R[1]); e.exp = Math.round(R[2]); e.gold = Math.round(R[3]);
  if (e.art && String(e.art).indexOf('@') < 0) e.art = e.art + '@' + Math.min(r, 19);
  if (x && x.spdM && b.spd) e.spd = +(b.spd * x.spdM).toFixed(2); delete e.spdM;
  if ((role === 'boss' || role === 'sub' || role === 'guard' || role === 'mini') && !b.dragon) { e.mini = role === 'mini' || role === 'guard' ? 1 : e.mini; }
  if (e.boss && !e.dragon && MOVES[base]) MOVES[key] = MOVES[base];
  ENEMY[key] = e; reg('en.' + key, n, nid || n); return e; }
const rgx = (r, k) => 'w' + r + '_' + k;
/* regions 10..18 + the Domain (19) join the world update's tables */
NR.concat([DOMR]).forEach((R0, j) => { const r = 10 + j, t = tierOf(r), RLr = rlOf(r);
  const R = { k: R0.k, n: R0.n, idn: R0.idn, art: R0.art, music: R0.music, lv: r === 19 ? DOM_GATE : Math.max(34, RLr - 6), gap: R0.gap, mech: R0.mech, tint: '', css: R0.css || '', x2: 1, x2mech: R0.x2mech || '', rl: RLr,
    pool: R0.pool.map(p => p[0]), nm: R0.pool.map(p => p[1]), nmi: R0.pool.map(p => p[2]), mini: R0.mini, guard: R0.guard, sub: R0.sub, boss: R0.boss || ['vorthak_asc', 'Vorthak'], mats: R0.mats, maps: R0.maps, theme: R0.theme, bg: R0.bg, el: R0.el, pre: R0.pre, col: R0.col, blade: R0.blade };
  REG[r] = R; X.HS[r] = HPN(r) / 45; X.DS[r] = DMN(r) / 13;
  R0.mats.forEach((m, k) => { MAT['m' + r + 'abc'[k]] = { n: m[0], sh: m[1], col: m[2], r, q: k === 0 ? 1 : k === 1 ? 2 : 4, x2: 1 }; });
  if (r === 19) return;
  R0.pool.forEach(([b, n, nid, tr], k) => { const T = TRAIT[tr] || {}; mkFoe(rgx(r, b), b, n, nid, r, 'normal', Object.assign({}, T));
    const C = CHAMP[(r + k) % CHAMP.length]; const f = Object.assign({ champ: 1, elite: C[3] }, C[2]); const B0 = ENEMY[b];
    if (B0.atk && B0.range && B0.atk[0].box) f.atk = B0.atk.concat([Object.assign({}, B0.atk[0], { lunge: (B0.atk[0].lunge || 1) + 3, rng: [30, 95], cd: 100, knock: 1 })]);
    mkFoe(rgx(r, b) + '_c', b, C[0] + ' ' + n, nid + ' ' + C[1], r, 'champ', f); });
  mkFoe(rgx(r, 'mini'), R0.mini[0], R0.mini[1], R0.mini[2], r, 'mini', { elite: '#ffb040' });
  mkFoe(rgx(r, 'guard'), R0.guard[0], R0.guard[1], R0.guard[2], r, 'guard', { elite: '#ff8a50' });
  const sb = R0.sub, sdr = !!ENEMY[sb[0]].dragon; mkFoe(rgx(r, 'sub'), sb[0], sb[1], sb[2], r, 'sub', Object.assign({ elite: undefined, dn: sb[1].split(',')[0].toUpperCase() }, sdr ? { pal: sb[3] || 'gold', gm: .8, rain: 1, phases: 3 } : {}));
  const bb = R0.boss, bdr = !!ENEMY[bb[0]].dragon; mkFoe(rgx(r, 'boss'), bb[0], bb[1], bb[2], r, 'boss', Object.assign({ wfinal: 1, elite: undefined, dn: bb[1].split(',')[0].toUpperCase() }, bdr ? { pal: bb[3] || 'red', gm: .62, rain: 1, phases: 4 } : {}));
  /* every region boss that is not a dragon gets a rage phase (see the boss tick) */
  ENEMY[rgx(r, 'boss')].x2rage = 1; ENEMY[rgx(r, 'sub')].x2rage = 1; });
REG.forEach((R, r) => { if (r >= 10 && r < 19) reg('x2.reg' + r, R.n, R.idn); });

/* ---------- map generator for the new regions: longer maps, more pieces, the region's own hazards ---------- */
function genMap2(b, r, m) { const R = REG[r], rng = b.rng, ri = (a, c) => a + Math.floor(rng() * (c - a + 1)), pk = a => a[Math.floor(rng() * a.length)], E = k => rgx(r, k);
  const fly = k => ENEMY[E(k)] && (ENEMY[E(k)].fly || ENEMY[E(k)].hover), gapK = R.gap === 'spike' ? 'spike' : 'water', dens = 1 + (m > 3 ? 1 : 0) + (m > 7 ? 1 : 0);
  const foe = (dx, dy) => { const k = pk(R.pool); b.e(E(k), dx, (dy || 0) + (fly(k) ? ri(3, 5) : 0)); }, foes = (n, a, c, dy) => { for (let i = 0; i < n; i++) foe(ri(a, c), dy); };
  const champ = dx => { const k = R.pool[(m + r + Math.floor(rng() * 3)) % R.pool.length]; b.e(E(k) + '_c', dx, fly(k) ? 4 : 0); };
  const lootG = () => ({ gold: Math.round((40 + ri(0, 40)) * (1 + (r - 9) * 1.2)) });
  const trapK = r === 13 || r === 16 ? 'jet' : r === 11 ? 'arrow' : r === 12 ? 'drop' : pk(['jet', 'drop', 'arrow']);
  const S = {
    plain() { b.flat(ri(12, 16)); foes(dens, 4, 11); if (rng() < .5) b.pot(ri(1, 3)); },
    steps() { const up = rng() < .5; for (let i = 0; i < 3; i++) { if (up && b.g > 10) b.up(1); else if (!up && b.g < 15) b.down(1); b.flat(ri(5, 7)); if (rng() < .85) foe(ri(2, 4)); } },
    gap() { b.flat(ri(8, 10)); foes(dens, 3, 7); b.gap(ri(3, 4), gapK); b.flat(ri(8, 11)); foes(1, 3, 7); },
    hop() { b.flat(6); const n = ri(2, 3); for (let i = 0; i < n; i++) { b.gap(5, gapK).plat(1, 1, 3); b.flat(ri(3, 5)); if (rng() < .55) foe(1); } b.flat(6); foes(dens, 1, 4); },
    plats() { b.flat(ri(14, 16)); b.plat(3, 3, 4); foes(dens, 3, 12); if (rng() < .7) b.chest('wood', 5, lootG(), 3); else b.crate(5, 3); if (rng() < .5) b.plat(9, 5, 3); },
    ladder() { b.flat(16); b.ladder(11, 5).plat(12, 5, 4); b.chest(rng() < .4 ? 'gold' : 'wood', 14, Object.assign(lootG(), rng() < .5 ? { potion: 1 } : {}), 5); foes(dens, 2, 9); },
    spikes() { b.flat(ri(12, 14)); b.spikes(ri(3, 5), 2); if (rng() < .6) b.spikes(9, 2); foes(dens, 6, 8); },
    trap() { b.flat(ri(14, 16)); if (trapK === 'arrow') { b.trap('arrow', 13, 1, { dir: -1 }); if (rng() < .6) b.trap('arrow', 1, 2, { dir: 1 }); } else if (trapK === 'drop') { b.trap('drop', ri(3, 5), 6); b.trap('drop', ri(8, 11), 6); } else { b.trap('jet', ri(3, 5)); b.trap('jet', ri(8, 11)); } foes(dens, 5, 9); },
    fight() { b.flat(18); champ(11); foes(dens, 5, 15); b.pot(2); },
    gauntlet() { b.flat(22); champ(7); champ(15); foes(dens, 3, 19); b.pot(1); },
    ambush() { b.flat(16); for (let i = 0; i < 2 + dens; i++) { const k = R.pool.find(q => fly(q)) || pk(R.pool); b.e(E(k), ri(3, 13), fly(k) ? ri(3, 6) : 0); } },
    sniper() { b.flat(18); b.plat(4, 3, 4).plat(12, 4, 4); const k = R.pool.find(q => ENEMY[E(q)] && ENEMY[E(q)].ai === 'ranged') || pk(R.pool); b.e(E(k), 5, 3); b.e(E(k), 13, 4); foes(1, 8, 10); },
    tower() { b.flat(5); let u = 0; for (let i = 0; i < 3; i++) { if (b.g > 10) { b.up(2); u++; } b.flat(ri(4, 6)); if (rng() < .75) foe(ri(1, 3)); } for (; u > 0; u--) { b.down(2); b.flat(ri(4, 5)); if (rng() < .5) foe(2); } },
    bridge() { b.flat(5); for (let i = 0; i < 3; i++) { b.gap(3, gapK); b.flat(ri(2, 3)); } b.flat(6); foes(dens, 1, 4); },
    hidden() { b.flat(14); X.hiddenRoom(b, 7); foe(3); if (dens > 1) foe(12); } };
  const bag = ['plain', 'steps', 'gap', 'plats', 'ladder', 'spikes', 'trap', 'fight', 'hop', 'bridge', 'tower', 'sniper', 'ambush'].concat(m > 2 ? ['gauntlet'] : [], m > 6 ? ['gauntlet', 'fight'] : []);
  const run = (n, lim) => { let last = ''; for (let i = 0; i < n && b.x < lim; i++) { let k; do k = pk(bag); while (k === last); last = k; S[k](); } };
  const n = 5 + (m >> 1), hidA = rng() < .5, end = m === 10 ? 'boss' : m === 5 ? 'sub' : 'guard', bigE = ENEMY[E(end)].dragon;
  b.flat(12).sign(4); run(n, 140); if (hidA) S.hidden();
  b.flat(6).cp(3); b.arena(28, 'mini', E('mini')); b.flat(8); b.pot(3); b.pot(5);
  run(n, 310); if (!hidA) S.hidden(); S.fight();
  b.flat(6).cp(3); b.arena(bigE ? 42 : end === 'guard' ? 30 : 36, 'boss', E(end)); b.flat(8); }
X2.genMap2 = genMap2;

/* ---------- the 99 maps ---------- */
for (let k = 0; k < NNEW; k++) { const r = 10 + Math.floor(k / 11), m = k % 11, i = N0 + k, R = REG[r], end = m === 10 ? 'boss' : m === 5 ? 'sub' : 'guard', bk = rgx(r, end), Eb = ENEMY[bk];
  const rl = Math.round(R.rl + m * ((r < 18 ? RL[r - 9] : DOM_RL - 10) - R.rl) / 11);
  STAGES[i] = { name: R.maps[m], mode: 'world', w: 1, x2: 1, r, m, rl, tier: 18 + (r - 9) * 3 + (m >> 2), art: R.art, music: R.music, mini: rgx(r, 'mini'), boss: bk, wS: 1 + .05 * m, wD: 1 + .03 * m, theme: R.theme, bgTint: R.bg,
    pool: (R.mech === 'curse' ? ['w7_shade'] : []), wl: String(mapNo(i)), line: R.n };
  if (Eb.pal) STAGES[i].dpal = Eb.pal;
  SCRIPT[i] = b => genMap2(b, r, m); reg('st.' + i, R.maps[m]);
  reg('st.' + i + '.l', R.n + ' · Map ' + mapNo(i) + ' · ' + TR('Recommended Lv ', 'Rekomendasi Lv ') + rl + '.', R.idn + ' · Map ' + mapNo(i) + ' · Rekomendasi Lv ' + rl + '.'); }
/* bridge: the first new map follows the last map of the old world */
X2.bridge = function () { try { const w = WS(); if (w.map && w.map[W0 + 49] && w.map[W0 + 49].c) X.mapSt(N0 - 1).c = 1; } catch (e) {} };


/* ---------------------------------------------------------------------
   5. PROGRESSION: unlocks, recommended level and power, map rewards
   --------------------------------------------------------------------- */
const mg = i => X.mapGet(i) || {};
function x2lock(i) { const st = STAGES[i]; if (!st) return ''; if (window.RB && RB.admAll && RB.admAll()) return ''; if (window.DS29_OPEN !== false) return ''; if (!isX2(i) || isTower(i)) return '';
  const prev = i === N0 ? W0 + 49 : i - 1; if (!mg(prev).c) return i === N0 ? TR('Clear map 50 (the old world\'s last map) first', 'Selesaikan map 50 (map terakhir dunia lama) dulu') : st.m === 0 && st.r > 10 ? TR('Defeat the boss of ' + REG[st.r - 1].n, 'Kalahkan boss ' + REG[st.r - 1].idn) : TR('Clear the previous map first', 'Selesaikan map sebelumnya dulu');
  const R = REG[st.r]; if ((SAVE.lvl | 0) < R.lv) return TR('Reach level ' + R.lv, 'Capai level ' + R.lv);
  if (isDom(i)) { const n = ancientCount(); if (n < 3) return TR('Wear at least 3 Mythic or Ancient pieces (' + n + '/3)', 'Pakai minimal 3 perlengkapan Mitis atau Kuno (' + n + '/3)'); }
  return ''; }
function ancientCount(ch) { ch = ch || SAVE.char || 'sam'; const w = WS(), e = SAVE.eq[ch] || {}, e2 = w.eq[ch] || {}; let n = 0; for (const id of [e.sword, e.armor, e2.helm, e2.glove, e2.boot, e2.acc, e2.ring, e2.relic]) { const g = id && GEAR[id]; if (g && g.q >= 4 && X.owned(id)) n++; } return n; }
X2.lock = x2lock; X2.ancientCount = ancientCount;
/* the recommendation shown before every map and boss */
X2.recOf = function (i) { const st = STAGES[i]; if (!st) return null; let L, t;
  if (st.x2 && st.r >= 10) { L = st.rl || REG[st.r].rl; t = tierOf(st.r); } else if (isTower(i)) { L = st.rl; t = st.t; } else if (st.w) { L = REG[st.r].lv + (st.m | 0); t = 0; } else return null;
  return { lv: L, pow: X2.recPower(L, Math.max(0, t)), gear: t >= 9 ? TR('Mythic or Ancient gear, +7 or more', 'Perlengkapan Mitis atau Kuno, +7 ke atas') : t >= 6 ? TR('Legendary or better, +5 or more', 'Legendaris ke atas, +5 ke atas') : t >= 3 ? TR('Epic or better gear of the previous region', 'Perlengkapan Epik ke atas dari wilayah sebelumnya') : t >= 1 ? TR('Rare or better gear, upgraded', 'Perlengkapan Langka ke atas, sudah di-upgrade') : TR('Any gear', 'Perlengkapan apa saja') }; };
{ const st0 = UIX.stage; UIX.stage = function (x) { const i = +x; X2.bridge(); if (isX2(i)) { const lk = isTower(i) ? X2.towerLock(i) : x2lock(i); if (lk) { this.toast(TR('Locked', 'Terkunci'), lk); return; }
      const rc = X2.recOf(i), pw = X2.myPower(); if (rc && !X2.ui.warned && ((SAVE.lvl | 0) < rc.lv - 5 || pw < rc.pow * .7)) { X2.ui.warned = i; X2.ui.pend = i; this.go('x2warn'); return; } }
    X2.ui.warned = 0; return st0.call(this, x); }; }

/* first-clear and repeat rewards of the new maps (the world update's onClear handles the old 50) */
{ const oc0 = MWU.onClear; MWU.onClear = function (i, guest) { const st = STAGES[i]; if (!st || !st.x2 || isTower(i)) return oc0.apply(this, arguments);
    const r = st.r, m = st.m | 0, S = X.mapSt(i), first = !S.c, rw = { mats: {} }, rl = st.rl || REG[r].rl, bossMap = m === 10 || isDom(i); S.c = 1; X.ev('map'); X.ev('x2map');
    if (G.chests && G.chests.length && G.chests.every(c => c.open)) S.x = 1;
    if (first) { rw.gold = Math.round(120 * rl * (1 + m * .1)); rw.exp = Math.round(expNeed(SAVE.lvl | 0) * (bossMap ? .22 : .06)); rw.mats['m' + r + 'a'] = 4; rw.mats['m' + r + 'b'] = 2; if (bossMap) { rw.mats['m' + r + 'c'] = 2; rw.egg = 'royal'; } if (m === 5) rw.mats['m' + r + 'c'] = 1; }
    else { rw.gold = Math.round(30 * rl); rw.exp = Math.round(expNeed(SAVE.lvl | 0) * .015); rw.mats['m' + r + 'a'] = 2; if (Math.random() < .35) rw.mats['m' + r + 'b'] = 1; }
    X.reward(rw); if (bossMap && !isDom(i)) X.ev('x2boss' + r);
    M2last(i, first, rw, S);
    if (first && m === 10 && r < 18) note('legend', TR('New region unlocked', 'Wilayah baru terbuka'), TR(REG[r + 1].n, REG[r + 1].idn) + ' · Lv ' + REG[r + 1].lv + '+', 'flag_' + LANG);
    if (first && r === 18 && m === 10) note('boss', TR('The Domain has opened', 'Domain telah terbuka'), TR('Map 150: Three-Headed Dragon Domain', 'Map 150: Domain Naga Berkepala Tiga'), 'dragon');
    if (first) X2.gearDrop(r, bossMap ? 1 : m === 5 ? .45 : .12, bossMap);
    try { if (countMaps() >= 150) unlockAch('x2_map150'); } catch (e) {} save(); }; }
function M2last(i, first, rw, S) { MWU.last = { i, first, rw, mats: Object.assign({}, G.stats && G.stats.wm), hidden: !!S.h, full: !!S.x, total: G.chests ? G.chests.length : 0, open: G.chests ? G.chests.filter(c => c.open).length : 0 }; }
function countMaps() { let n = 0; for (let i = W0; i < W0 + 50; i++) if (mg(i).c) n++; for (let i = N0; i < N0 + NNEW; i++) if (mg(i).c) n++; if (mg(DOMAIN).c) n++; return n; }
X2.countMaps = countMaps;
/* a piece of the region's set can drop from bosses (rarer from guardians) */
X2.gearDrop = function (r, p, boss) { if (Math.random() > p) return; const L = Object.values(GEAR).filter(g => g.set === r && !X.owned(g.id) && (boss || g.q <= 3)); if (!L.length) return; const g = L[Math.floor(Math.random() * L.length)];
  if (X.grant(g.id)) { const R7 = X2.rar(g.id); note('legend', TR('Rare drop!', 'Drop langka!'), X.nameOf(g.id) + ' · ' + R7.n, X.ico(g.id)); X.ev('x2drop'); } };

/* ---------- stage start: defense constant, scaling, story off on the new stages ---------- */
{ const sl0 = window.startLevel; window.startLevel = async function (i) { i = +i; const st = STAGES[i] || {};
    if (X2.ai.on && i !== 9) { X2.ai.on = false; G.coop = false; IN.coop = false; }
    X2.run = { i, t0: Date.now(), deaths: 0, pd: 0, parry0: SAVE.stats.parry | 0, boss: 0 };
    const r = await sl0.apply(this, arguments);
    try { if (G.lvl && G.lvl.i === i) X2.onStart(i, st); } catch (e) { console.error('[X2] start', e); } return r; }; }
X2.onStart = function (i, st) { G.defK = 30; G.x2mech = '';
  if (st.x2 && st.w && st.r >= 10 && st.r < 19) { G.defK = Math.round(expDef(st.rl || REG[st.r].rl, tierOf(st.r))); G.x2mech = REG[st.r].x2mech || ''; const rc = X2.recOf(i);
    setTimeout(() => { if (G.lvl && G.lvl.i === i && G.state === 'play') note('info', TR(REG[st.r].n, REG[st.r].idn) + ' · Map ' + mapNo(i), TR('Recommended: Lv ', 'Rekomendasi: Lv ') + rc.lv + ' · ' + TR('Power ', 'Kekuatan ') + big(rc.pow) + (G.x2mech ? ' · ' + TR(MECH2[G.x2mech][0], MECH2[G.x2mech][1]) : ''), 'flag_' + LANG); }, 1800); }
  if (isTower(i)) { G.defK = Math.round(expDef(st.rl, st.t)); }
  if (isDom(i)) { G.defK = Math.round(expDef(DOM_RL, 10)); } };
const MECH2 = { fog: ['Deep fog swallows the light', 'Kabut pekat menelan cahaya'], rift: ['Nightmare rifts open under your feet', 'Celah mimpi buruk terbuka di bawah kakimu'] };
/* the world update's scaling line is replaced by the stage's own numbers when it has them */
/* (see the patch in the world update: st.wS / st.wD) */
/* story scenes do not run on the new stages */
{ const ss0 = RB.specialStep; RB.specialStep = function (L, st) { if (L && isX2(L.i)) { X2.bossStep(L, st); return true; } return ss0 ? ss0.apply(this, arguments) : false; }; }

/* ---------- custom hazards of two regions ---------- */
function mechTick2(L) { const k = G.x2mech; if (!k || G.winT) return; const t = G.time;
  if (k === 'fog') { const c = t % 900; G.x2fog = c > 600 ? Math.min(1, (c - 600) / 60) * (c > 840 ? (900 - c) / 60 : 1) : 0; if (c === 601) { const p = X.me(); if (p) label(TR('THE FOG RISES', 'KABUT NAIK'), p.x, p.y - 50, '#9ad89a', 2); AU.sfx('warn'); } }
  else if (k === 'rift') { if (t > 240 && t % 260 === 0 && X.simHere()) for (const p of G.players) { if (!p.alive) continue; const x = p.x + rnd(-30, 30), gy = groundBelow(x, p.y - 30); if (gy != null) zone(x, gy, 30, 46, Math.round(DMN(18) * .8 * (G.wD || 1)), 'dark', 50, 26); } } }
X2.fogDraw = function (c) { const f = G.x2fog || 0; if (f <= 0) return; const p = X.me(); if (!p) return; const sx = p.x - G.cam.x, sy = p.y - 16 - G.cam.y;
  const g = c.createRadialGradient(sx, sy, 26, sx, sy, 120); g.addColorStop(0, 'rgba(6,12,8,0)'); g.addColorStop(1, 'rgba(6,12,8,' + (.86 * f).toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, G.VW, G.VH); };
{ const sd0 = RB.screenDraw; RB.screenDraw = function (c, L) { if (sd0) sd0.apply(this, arguments); try { X2.fogDraw(c); if (X2.screenFx) X2.screenFx(c, L); } catch (e) {} }; }


/* ---------------------------------------------------------------------
   6. MAP 150: THE THREE-HEADED DRAGON DOMAIN
   Vorthak returns as the Ascended Calamity: the same three heads (red fire,
   blue frost that slows, black darkness that drains mana and seals skills),
   three hearts, head breaking, and a fourth phase: ASCENDED FURY, with the
   Devour ultimate, a faster rhythm and a changed, larger form. Gated by
   level 200 and three Mythic/Ancient pieces; recommended level 230.
   --------------------------------------------------------------------- */
const VKA_HP = Math.round(1100 * expAtk(DOM_RL, 10) * .8), VKA_DM = Math.round(.18 * expHp(DOM_RL, 10));
ENEMY.vorthak_asc = Object.assign({}, ENEMY.vorthak, { n: 'Vorthak, the Ascended Calamity', hp: VKA_HP, dmg: VKA_DM, exp: Math.round(expNeed(DOM_RL) * .8), gold: 250000, asc: 1, wr: 19, x2: 1, dn: 'VORTHAK' });
reg('en.vorthak_asc', 'Vorthak, the Ascended Calamity', 'Vorthak, Bencana yang Bangkit');
reg('en.vorthak_asc.d', 'Red head: fire that burns through armor. Blue head: frost that slows. Black head: darkness that drains mana and seals skills. Learn the telegraphs.', 'Kepala Merah: api yang menembus zirah. Kepala Biru: es yang memperlambat. Kepala Hitam: kegelapan yang menguras mana dan menyegel skill. Pelajari tanda serangannya.');
mkFoe('x2_vkguard', 'knight', 'Domain Warden', 'Penjaga Domain', 18, 'champ', { elite: '#ff4a6a', block: .5, x2a: 'stun' });
mkFoe('x2_vkwing', 'bat', 'Calamity Wing', 'Sayap Bencana', 18, 'champ', { elite: '#c060ff', x2a: 'leech' });
mkFoe('x2_vkseer', 'demon', 'Calamity Seer', 'Peramal Bencana', 18, 'champ', { elite: '#6ad0ff', x2a: 'frost' });
STAGES[DOMAIN] = { name: "Vorthak's Domain", mode: 'world', w: 1, x2: 1, r: 19, m: 0, rl: DOM_RL, tier: 50, art: 5, music: 'abyss', boss: 'vorthak_asc', theme: DOMR.theme, bgTint: DOMR.bg, wS: 1, wD: 1, pool: ['x2_vkguard', 'x2_vkwing', 'x2_vkseer'], wl: '150', line: DOMR.n };
SCRIPT[DOMAIN] = b => b.flat(12).sign(3).torch(6).flat(10).e('x2_vkguard', 6).e('x2_vkseer', 10, 3).up(1).flat(12).e('x2_vkwing', 5, 4).e('x2_vkguard', 9).gap(4, 'water').flat(12).plat(3, 3, 4).e('x2_vkseer', 6, 3).e('x2_vkwing', 10, 5).down(1)
  .flat(8).cp(3).flat(6).pot(2).pot(4).arena(58, 'boss', 'vorthak_asc').plat(10, 3, 5).plat(26, 4, 6).plat(43, 3, 5).flat(6);
reg('st.' + DOMAIN, "Vorthak's Domain", 'Domain Vorthak'); reg('st.' + DOMAIN + '.l', 'Map 150 · The throne beneath every throne. Three heads wait, and they have learned.', 'Map 150 · Takhta di bawah segala takhta. Tiga kepala menunggu, dan mereka telah belajar.');
/* exclusive rewards (Ancient) */
addWeapon('x2_trinity', 'Trinity Fang', 'Taring Trinitas', 19, 5, 'great', Math.round(Wt(10) * 1.1), { blade: '#ff4a6a', edge: '#e0f4ff', gem: '#c060ff', el: 'bane', st: { boss: .25, burn: .3, slow: .3 }, g: { bian: 1 } });
X.G_('helm', 'x2_vkcrown', 'Crown of Three Heads', 19, 5, { def: Math.round(Dt(10) * .4), hp: Math.round(HPt(10) * .6), boss: .1 }, { bian: 1, x2: 1 });
X.G_('acc', 'x2_vkheart', 'Heart of the Calamity', 19, 5, { hp: Math.round(HPt(10) * .8), atk: Math.round(Wt(10) * .15), boss: .2, ult: .3 }, { bian: 1, x2: 1 });
X.HELMV.x2_vkcrown = ['horned', '#3a0a2a', '#ff4a6a'];
RB.vkAsc = 1;
/* the art: the same baked Vorthak, prepared during the loading screen of map 150 */
{ const bl0 = RB.beforeLevel; RB.beforeLevel = async function (i) { if (bl0) await bl0.apply(this, arguments); if (+i === DOMAIN && !RB.VKR && RB.vkBake) { G.state = 'load'; UI.show('load', i); UI.loadProg(.02); await RB.vkBake(v => { try { UI.loadProg(v * .3); } catch (e) {} }); } }; }
/* the black head's darkness: bolts that hit drain mana and seal the special skill for 2 seconds */
RB.curse = function (p) { if (!p || !p.alive) return; p.mp = Math.max(0, p.mp - 20); p.cool.spc = Math.max(p.cool.spc | 0, 120); if (p === X.me()) G.x2dark = 90; label(TR('SEALED', 'TERSEGEL'), p.x, p.y - 40, '#c060ff'); };
X2.screenFx = function (c) { if (G.x2dark > 0) { G.x2dark--; const a = Math.min(.55, G.x2dark / 90 * .55); c.fillStyle = 'rgba(10,0,16,' + a.toFixed(3) + ')'; c.fillRect(0, 0, G.VW, G.VH); }
  const b = G.boss; if (b && b.x2rage && b.st !== 'dead' && (SAVE.set.q | 0) > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(120,10,20,' + (.08 + .05 * Math.sin(G.time * .15)).toFixed(3) + ')'; c.fillRect(0, 0, G.VW, G.VH); c.globalCompositeOperation = 'source-over'; } };
/* the larger, raging form */
if (RB.Vorthak) { const dr0 = RB.Vorthak.prototype.draw; RB.Vorthak.prototype.draw = function (c) { if (!this.x2rage) return dr0.call(this, c);
    const s = 1.12, g = SPR.glow && SPR.glow.red; if (g && (SAVE.set.q | 0) > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 + .15 * Math.sin(G.time * .2); c.drawImage(g.l, Math.round(this.x - g.l.ax), Math.round(this.y - 10 - g.l.ay)); c.restore(); }
    c.save(); c.translate(this.x, this.gy); c.scale(s, s); c.translate(-this.x, -this.gy); try { dr0.call(this, c); } finally { c.restore(); } }; }
/* per-frame control of the Domain and every new boss */
X2.bossStep = function (L, st) { const b = G.boss; if (!b || b.gone) return; const s = b._x2 || (b._x2 = {});
  if (b.c && b.c.vk && b.c.asc) {
    if (!s.pre) { s.pre = 1; AU.music('vk1'); note('boss', TR('Vorthak, the Ascended Calamity', 'Vorthak, Bencana yang Bangkit'), TR('Red: fire · Blue: frost · Black: darkness. Break the heads!', 'Merah: api · Biru: es · Hitam: kegelapan. Patahkan kepalanya!'), 'dragon'); }
    if (b.st === 'trans' && b.t <= 2 && s.tl !== b.life) { s.tl = b.life; AU.music('vk' + b.life); }
    if (b.life === 3 && !b.x2rage && b.st !== 'dead' && b.st !== 'trans' && b.hp < b.maxHp * .12) { b.x2rage = 1; G.flash = 30; G.shake = 14; G.hitStop = 20; AU.sfx('roar'); ring(b.x, b.y - 20, 'big');
      label(TR('ASCENDED FURY', 'AMUKAN KEBANGKITAN'), (b.x0 + b.x1) / 2, b.gy - 150, '#ff3a4a', 2); note('boss', TR('Final phase', 'Fase terakhir'), TR('Vorthak changes form. Find the light when it devours!', 'Vorthak berubah wujud. Cari cahaya saat ia menelan!'), 'dragon');
      for (let i = 0; i < 3; i++) if (b['k' + i]) { b['k' + i] = 0; b['b' + i] = .5; b['aw' + i] = 1; } b.mv = { n: 'devour', t: 0 }; b.dmg = Math.round(b.dmg * 1.15); }
    if (b.x2rage && b.st !== 'dead') { if (!b.mv && b.gap > 14) b.gap = 14; if (b.st === 'idle' && G.time % 4 === 0 && (SAVE.set.q | 0) > 0) pt(b.x + rnd(-50, 50), b.y + rnd(-26, 10), 0, -1, 20, PC.fire, 2, -.01, 1); }
    if (b.st === 'dead' && b.t >= 330 && !s.end) { s.end = 1; G.slowmo = false; b.gone = true; try { RB.fxOff(); } catch (e) {} X2.vkaDone(b); } return; }
  if (b.c && b.c.x2rage && b.st !== 'dead' && b.st !== 'intro') {
    if (!s.rage && b.hp < b.maxHp * .35) { s.rage = 1; b.dmg = Math.round(b.dmg * 1.2); G.flash = 16; AU.sfx('roar'); label(TR('ENRAGED!', 'MENGAMUK!'), b.x, b.y - (b.h || 40) - 20, '#ff4a4a', 2); ring(b.x, b.y - 20, 'big'); }
    if (s.rage) { if (!b.mv && b.gap > 22) b.gap = Math.round(b.gap * .6); if (G.time % 240 === 0 && X.simHere()) { const el = REG[b.c.wr] && REG[b.c.wr].el, kind = el === 'ice' ? 'ice' : el === 'shadow' || el === 'bane' ? 'dark' : el === 'poison' ? 'venom' : 'pillar';
        for (const p of G.players) if (p.alive) { const gy = groundBelow(p.x, p.y - 30); if (gy != null) zone(p.x, gy, 34, 60, Math.round(b.dmg * .55), kind, 46, 24); } label(TR('AREA STRIKE', 'SERANGAN AREA'), b.x, b.y - (b.h || 40) - 10, '#ffb04a'); } }
    if ((SAVE.set.q | 0) > 0 && s.rage && G.time % 5 === 0) pt(b.x + rnd(-10, 10), b.y - rnd(0, b.h || 30), 0, -.8, 16, PC.red, 1, -.01, 1); } };
X2.vkaDone = function (b) { const s = XS(), first = !s.st.vka; s.st.vka = (s.st.vka | 0) + 1; X.ev('x2vka');
  if (!X2.run || !X2.run.deaths) X.ev('x2vkand');
  if (first) { for (const id of ['x2_trinity', 'x2_vkcrown', 'x2_vkheart']) X.grant(id); note('legend', TR('Ancient treasures', 'Harta Kuno'), TR('Trinity Fang, Crown of Three Heads, Heart of the Calamity', 'Taring Trinitas, Mahkota Tiga Kepala, Jantung Bencana'), 'dragon'); try { unlockAch('x2_vka'); } catch (e) {} }
  else { const L = ['x2_trinity', 'x2_vkcrown', 'x2_vkheart']; X.give('m19c', 1); note('item', TR('Vorthak Heart', 'Jantung Vorthak'), '1×', 'dragon'); }
  X.give('m19a', 6); X.give('m19b', 3); save(); };
/* region boss rage hook runs on the world maps too: specialStep covers the new maps, this covers the bar label */
reg('x2.rage', 'ENRAGED', 'MENGAMUK');

/* ---------------------------------------------------------------------
   7. TOWER OF TRIALS: ten floors, each with three challenges
   ★ clear within the time limit  ★ no knock-out  ★ 3 perfect dodges or parries
   --------------------------------------------------------------------- */
const TW = []; for (let f = 1; f <= TFLOORS; f++) { const r = Math.min(18, 9 + f), rl = f < 10 ? RL[f - 1] + 12 : 215; TW.push({ f, r, rl, t: Math.min(9, f), lim: 240 + f * 20, i: TOWER0 + f - 1 }); }
X2.TW = TW;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
TW.forEach(T => { const R = REG[T.r], E = k => rgx(T.r, k), P = R.pool;
  STAGES[T.i] = { name: TR('Tower of Trials ', 'Menara Ujian ') + ROMAN[T.f - 1], mode: 'x2tower', x2: 1, r: T.r, m: 0, rl: T.rl, t: T.t, tier: 20 + T.f * 4, art: 4, music: 'castle', boss: T.f === 10 ? E('boss') : E('sub'), theme: Object.assign({}, R.theme, { dark: Math.max(.45, R.theme.dark) }), bgTint: { m: [.8, .7, 1], sat: .5 }, wS: T.f === 10 ? 1.5 : 1.2, wD: T.f === 10 ? 1.25 : 1.1, pool: R.mech === 'curse' ? ['w7_shade'] : [], wl: 'T' + T.f, line: '' };
  SCRIPT[T.i] = b => { b.flat(10).sign(3).torch(6).flat(14).e(E(P[0]), 5).e(E(P[1]), 9).e(E(P[2]) + '_c', 12).up(1).flat(12).e(E(P[3]), 4).e(E(P[4]), 8, ENEMY[E(P[4])].fly ? 4 : 0).gap(3, 'spike').flat(10).plat(3, 3, 4).e(E(P[0]) + '_c', 6).pot(9)
    .flat(6).cp(3).arena(30, 'mini', E('mini')).flat(10).e(E(P[1]) + '_c', 4).e(E(P[3]) + '_c', 8).down(1).flat(10).pot(3).flat(6).cp(3).arena(30, 'mini', E('guard')).flat(8).pot(2).pot(4).flat(6).cp(3)
    .arena(T.f === 10 ? 42 : 36, 'boss', T.f === 10 ? E('boss') : E('sub')).flat(8); };
  reg('st.' + T.i, 'Tower of Trials ' + ROMAN[T.f - 1], 'Menara Ujian ' + ROMAN[T.f - 1]); reg('st.' + T.i + '.l', 'Floor ' + T.f + ' · ' + R.n, 'Lantai ' + T.f + ' · ' + R.idn); });
X2.towerLock = function (i) { const T = TW[i - TOWER0]; if (!T) return ''; if (window.DS29_OPEN !== false) return ''; const tw = XS().tw; if (T.f > 1 && !(tw['c' + (T.f - 1)])) return TR('Clear floor ' + ROMAN[T.f - 2] + ' first', 'Selesaikan lantai ' + ROMAN[T.f - 2] + ' dulu'); if ((SAVE.lvl | 0) < T.rl - 12) return TR('Reach level ' + (T.rl - 12), 'Capai level ' + (T.rl - 12)); return ''; };
X2.towerDone = function (i) { const T = TW[i - TOWER0], tw = XS().tw, R = X2.run || {}, sec = Math.round((Date.now() - (R.t0 || Date.now())) / 1000), first = !tw['c' + T.f];
  const pd = (R.pd | 0) + Math.max(0, (SAVE.stats.parry | 0) - (R.parry0 | 0)), stars = [sec <= T.lim, !(R.deaths | 0), pd >= 3], old = tw['s' + T.f] || [0, 0, 0], got = [];
  tw['c' + T.f] = (tw['c' + T.f] | 0) + 1; tw['b' + T.f] = Math.min(tw['b' + T.f] || 1e9, sec); X.ev('x2tower'); if (stars[0]) X.ev('x2speed'); if (stars[1]) X.ev('x2nodeath');
  const rw = { gold: Math.round((first ? 200 : 60) * T.rl), exp: Math.round(expNeed(SAVE.lvl | 0) * (first ? .3 : .06)), mats: { ['m' + T.r + 'b']: first ? 3 : 1 } }; if (first) rw.mats['m' + T.r + 'c'] = 1;
  const inv = XS().inv, items = ['gpot', 'might', 'hunt'];
  stars.forEach((ok, k) => { if (ok && !old[k]) { old[k] = 1; inv[items[k]] = (inv[items[k]] | 0) + 1; got.push(TR(BUFF[items[k]].n[0], BUFF[items[k]].n[1])); } }); tw['s' + T.f] = old;
  if (first && old.every(Boolean)) rw.egg = 'royal';
  X.reward(rw); if (first) X2.gearDrop(T.r, 1, true); if (T.f === 10 && first) { X.grant('x2_towerfist'); try { unlockAch('x2_tower'); } catch (e) {} }
  note('legend', TR('Tower floor ' + ROMAN[T.f - 1] + ' cleared', 'Lantai ' + ROMAN[T.f - 1] + ' selesai'), stars.map(s => s ? '★' : '☆').join('') + ' · ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' · ' + X.rewardText(rw) + (got.length ? ' · ' + got.join(', ') : ''), 'trophy');
  note('item', TR('Dungeon complete', 'Dungeon selesai'), TR('Tower of Trials ', 'Menara Ujian ') + ROMAN[T.f - 1], 'chest'); save(); };
addWeapon('x2_towerfist', 'Fists of the Endless Tower', 'Tinju Menara Abadi', 18, 5, 'fist', Math.round(Wt(9) * 1.15), { blade: '#ffe27a', edge: '#ffffff', el: 'light', st: { ult: .3, crit: .1 }, g: { bian: 1 } });
/* the end of any level: tower results, challenge counters */
{ const fl0 = window.finishLevel; window.finishLevel = function () { const L = G.lvl; try { if (L) { const R = X2.run || {}, sec = Math.round((Date.now() - (R.t0 || Date.now())) / 1000);
      if (isTower(L.i)) X2.towerDone(L.i); else { if (STAGES[L.i] && STAGES[L.i].w && sec < 180) X.ev('x2speed'); if (!(R.deaths | 0)) X.ev('x2clean'); } } } catch (e) { console.error('[X2] finish', e); } return fl0.apply(this, arguments); }; }
/* knock-outs, perfect dodges and parries are counted for the challenges */
{ const di0 = Player.prototype.die; Player.prototype.die = function () { if (X2.run && !G.pvp) { X2.run.deaths = (X2.run.deaths | 0) + 1; } return di0.apply(this, arguments); }; }
{ const hu0 = Player.prototype.hurt; Player.prototype.hurt = function (dmg, kx, ky, src, o) { const pd0 = this.pdT, dodge = this.st === 'dodge', r = hu0.apply(this, arguments);
    try { if (!G.pvp) { if (dodge && !pd0 && this.pdT) { if (X2.run) X2.run.pd = (X2.run.pd | 0) + 1; X.ev('x2pd'); } if (r === 'parry') X.ev('x2parry');
        if (r && r !== 'parry' && r !== 'block' && src) X2.onEnemyHit(this, src, r); } } catch (e) {} return r; }; }


/* ---------------------------------------------------------------------
   8. MONSTER TRAITS: venom, stun, frost, leech, regeneration, frenzy
   --------------------------------------------------------------------- */
X2.onEnemyHit = function (p, src, r) { const e = src && src.c ? src : src && src.src && src.src.c ? src.src : null; if (!e || !e.c.x2a || !p.alive) return; const k = e.c.x2a;
  if (k === 'venom') { p.x2psn = 240; p.x2psnD = Math.max(1, Math.round(p.s.maxHp * .012)); label(TR('POISONED', 'TERACUNI'), p.x, p.y - 40, '#8ae04a'); }
  else if (k === 'stun' && Math.random() < .35 && p.st === 'hurt') { p.t = -32; label(TR('STUNNED', 'PINGSAN'), p.x, p.y - 40, '#ffe27a'); AU.sfx('stomp'); }
  else if (k === 'frost') { p.slowT = Math.max(p.slowT | 0, 150); sparks(p.x, p.y - 12, 6, 'ice', 1.4); }
  else if (k === 'leech') { const h = Math.round(e.maxHp * .03); e.hp = Math.min(e.maxHp, e.hp + h); num(e.x, e.y - (e.h || 16), '+' + h, '#7aff9a'); } };
function traitTick() { const t = G.time;
  for (const p of G.players) { if (!(p.x2psn > 0)) continue; p.x2psn--; if (!p.alive) { p.x2psn = 0; continue; } if (p.x2psn % 40 === 0 && !G.winT) { const d = Math.min(p.x2psnD | 0, Math.max(0, p.hp - 1)); if (d > 0) { p.hp -= d; num(p.x, p.y - p.h, d, '#8ae04a'); } } if (t % 6 === 0 && (SAVE.set.q | 0) > 0) pt(p.x + rnd(-4, 4), p.y - rnd(4, 18), 0, -.5, 14, PC.green, 1, 0, 1); }
  for (const e of G.enemies) { if (e.st === 'dead' || e.gone) continue; if (e.x2brk > 0) e.x2brk--; const k = e.c.x2a; if (!k) continue;
    if (k === 'regen' && t % 60 === 0 && e.hp < e.maxHp && (e.x2hit | 0) + 120 < t) { const h = Math.round(e.maxHp * .02); e.hp = Math.min(e.maxHp, e.hp + h); if ((SAVE.set.q | 0) > 0) num(e.x, e.y - (e.h || 16), '+' + h, '#7aff9a'); }
    else if (k === 'frenzy' && !e.x2fz && e.hp < e.maxHp * .4) { e.x2fz = 1; e.dmg = Math.round(e.dmg * 1.25); if (e.c.spd) e.spdX = 1.3; label(TR('FRENZY', 'MENGAMUK'), e.x, e.y - (e.h || 16) - 8, '#ff6a4a'); } } }
{ const eh0 = Enemy.prototype.hit; Enemy.prototype.hit = function (o) { this.x2hit = G.time; return eh0.apply(this, arguments); }; }
/* elite marks: a small crest above every champion of the new regions, coloured by its trait */
X2.eliteDraw = function (c) { if ((SAVE.set.q | 0) < 1) return; c.save(); c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  for (const e of G.enemies) { if (e.st === 'dead' || e.gone || !e.c.x2 || !(e.c.champ || e.c.mini) || e.x < G.cam.x - 40 || e.x > G.cam.x + G.VW + 40) continue; const y = Math.round(e.y - (e.h || 16) - 7 + Math.sin(G.time * .1 + e.x) * 1), x = Math.round(e.x), col = e.c.elite || '#ffe27a';
    c.fillStyle = '#1a1224'; c.fillRect(x - 3, y - 1, 7, 5); c.fillStyle = col; c.fillRect(x - 2, y, 5, 3); c.fillRect(x - 1, y - 2, 3, 1); c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1); }
  c.restore(); };

/* ---------------------------------------------------------------------
   9. PVP VS AI
   The AI drives player 2 through the same pad a second human would use:
   it presses atk / heavy / jump / dodge / spc / ult and moves the stick.
   It sees the opponent only through a delayed copy of what is on screen
   (position, animation, attack wind-up), never the opponent's inputs, and
   it fights with the same level-synced duel stats and damage caps.
   Difficulty comes from reaction time, decisions, spacing and execution.
   --------------------------------------------------------------------- */
const AIL = [
  { k: 'easy', n: ['EASY', 'EASY'], d: ['Slow and easy to read.', 'Lambat dan mudah dibaca.'], col: '#7ae07a', react: 34, agg: .3, combo: 1, dodge: .05, block: .06, counter: 0, whiff: .05, spc: .02, air: 0, space: .1, idle: .35, ult: .2 },
  { k: 'normal', n: ['NORMAL', 'NORMAL'], d: ['Starts using simple combos.', 'Mulai memakai kombo sederhana.'], col: '#5cb8ff', react: 22, agg: .45, combo: 3, dodge: .2, block: .15, counter: .12, whiff: .2, spc: .05, air: .05, space: .3, idle: .18, ult: .5 },
  { k: 'hard', n: ['HARD', 'HARD'], d: ['Counters and dodges.', 'Bisa counter dan menghindar.'], col: '#ffb040', react: 14, agg: .55, combo: 4, dodge: .45, block: .35, counter: .45, whiff: .5, spc: .09, air: .2, space: .55, idle: .07, ult: .8 },
  { k: 'nightmare', n: ['NIGHTMARE', 'NIGHTMARE'], d: ['Fast reflexes, complex combos, punishes mistakes.', 'Refleks cepat, kombo kompleks, menghukum kesalahan.'], col: '#ff5a8a', react: 9, agg: .65, combo: 5, dodge: .68, block: .5, counter: .72, whiff: .8, spc: .14, air: .45, space: .78, idle: .02, ult: 1 },
  { k: 'impossible', n: ['IMPOSSIBLE', 'IMPOSSIBLE'], d: ['Reads your habits, keeps perfect spacing, punishes everything.', 'Membaca kebiasaanmu, menjaga jarak sempurna, menghukum setiap celah.'], col: '#ff3a2a', react: 6, agg: .72, combo: 5, dodge: .84, block: .62, counter: .9, whiff: .95, spc: .18, air: .55, space: .95, idle: 0, ult: 1, read: 1 } ];
X2.AIL = AIL;
const AIRW = [{ g: 400, x: .03, egg: 'basic' }, { g: 1200, x: .06, egg: 'rare' }, { g: 3500, x: .1, mats: { ing2: 2 }, title: 'x2duel' }, { g: 9000, x: .15, mats: { ing3: 2 }, egg: 'royal' }, { g: 25000, x: .25, mats: { ing3: 4 }, item: 'x2_kagehime', title: 'x2machine' }];
X2.AIRW = AIRW;
addWeapon('x2_kagehime', 'Kagehime, the Shadow Princess', 'Kagehime, Putri Bayangan', 17, 5, 'katana', Math.round(Wt(8) * 1.1), { blade: '#1a1224', edge: '#ff3a6a', gem: '#ff3a6a', el: 'shadow', st: { crit: .18, ls: .04 }, g: { bian: 1 } });
X.TITLES.x2duel = ['Duelist', 'Duelis']; X.TITLES.x2machine = ['Machine Breaker', 'Penghancur Mesin'];
const otherCh = c => c === 'sya' ? 'sam' : 'sya';
X2.aiStart = function (d) { d = Math.max(0, Math.min(4, d | 0)); if (NET.on) { UI.toast('PVP VS AI', TR('Leave the online room first.', 'Keluar dari room online dulu.')); return; }
  const me = window.DS4 && DS4.curCh ? DS4.curCh() : (SAVE.char || 'sam');
  X2.ai = { on: true, d, me, opp: otherCh(me === 'geral' ? 'sam' : me), mem: [], hab: { atk: 0, jump: 0, dodge: 0, block: 0, near: 0, n: 0 }, st: {}, at: 0 };
  G.coop = true; IN.coop = false; UI.autoFull && UI.autoFull(); startLevel(9).then(() => { X2.ai.on = true; }); };
{ const ro0 = window.DS4 && DS4.roster; if (ro0) DS4.roster = function () { if (X2.ai.on && !NET.on) return [X2.ai.me || 'sam', X2.ai.opp || 'sya']; return ro0.apply(this, arguments); }; }
if (window.PVP) { const nm0 = PVP.nameOf; PVP.nameOf = function (k) { if (X2.ai.on && !NET.on) return k === 0 ? TR('YOU', 'KAMU') : 'AI · ' + AIL[X2.ai.d].n[0]; return nm0.apply(this, arguments); };
  const rs0 = PVP.result; PVP.result = function (r, quiet) { if (X2.ai.on && !NET.on && r) { r.ai = X2.ai.d; try { X2.aiResult(r); } catch (e) { console.error('[X2] ai result', e); } } return rs0.apply(this, arguments); }; }
X2.aiResult = function (r) { const s = XS(), d = X2.ai.d, win = r.w === 0, A = s.ai, k = 'd' + d, day = dayKey();
  A[k] = A[k] || { w: 0, l: 0, best: 0 }; if (win) A[k].w++; else A[k].l++; X.ev(win ? 'x2aiw' : 'x2ail'); if (win) X.ev('x2aiw' + d);
  if (!win) { r.x2 = TR('No reward. Study its pattern and try again.', 'Tidak ada hadiah. Pelajari polanya dan coba lagi.'); return; }
  if (A.day !== day) { A.day = day; A.dw = {}; } A.dw = A.dw || {}; const n = A.dw[k] = (A.dw[k] | 0) + 1, full = n <= 5, R = AIRW[d], rw = { gold: Math.round(R.g * (full ? 1 : .2)), exp: Math.round(expNeed(SAVE.lvl | 0) * R.x * (full ? 1 : .2)), mats: full && R.mats ? Object.assign({}, R.mats) : {} };
  if (!A[k].first) { A[k].first = Date.now(); if (R.egg) rw.egg = R.egg; if (R.item) rw.item = R.item; if (R.title) rw.title = R.title; if (d === 4) try { unlockAch('x2_aiimp'); } catch (e) {} }
  X.reward(rw); r.x2 = (full ? '' : TR('Daily full rewards used (5). ', 'Hadiah penuh harian habis (5). ')) + X.rewardText(rw);
  note('legend', TR('Victory vs AI ', 'Menang vs AI ') + AIL[d].n[0], X.rewardText(rw), 'twin'); save(); };
{ const pr0 = UI.S.pvpres; UI.S.pvpres = function (r) { let h = pr0.apply(this, arguments); if (r && r.ai != null && X2.ai.on) { const L = AIL[r.ai];
    h = h.replace(/<h2>[\s\S]*?<\/h2>/, `<h2>${E(r.w === 0 ? TR('YOU WIN', 'KAMU MENANG') : TR('THE AI WINS', 'AI MENANG'))}</h2>`); h = h.replace('</h2>', `</h2><p class="x2aib" style="--c:${L.col}">PVP VS AI · <b>${E(L.n[0])}</b></p>${r.x2 ? `<p class="rw">${E(r.x2)}</p>` : ''}`).replace(/data-a="pvlobby"[^>]*>[^<]*</, `data-a="x2aiback">${E(TR('Choose difficulty', 'Pilih tingkat'))}<`); } return h; }; }
UIX.x2aiback = function () { X2.ai.on = false; G.coop = false; IN.coop = false; G.lvl = null; G.state = 'title'; this.ret = ['title']; this.show('x2ai'); };
UIX.x2aigo = function (d) { X2.aiStart(+d); };
{ const lb0 = UIX.pvlobby; if (lb0) UIX.pvlobby = function () { if (X2.ai.on) { X2.ai.on = false; G.coop = false; IN.coop = false; } return lb0.apply(this, arguments); }; }
{ const rm0 = UIX.pvrm; if (rm0) UIX.pvrm = function () { if (X2.ai.on && !NET.on) { const d = X2.ai.d; X2.aiStart(d); return; } return rm0.apply(this, arguments); }; }

/* ---------- the AI itself ---------- */
function snap(p) { const a = p.ca; return { x: p.x, y: p.y, vx: p.vx, vy: p.vy, st: p.st, t: p.t, face: p.face, g: p.onGround, alive: p.alive, act: a && a.act ? a.act.slice() : null, dur: a ? a.dur | 0 : 0, reach: a && a.box ? a.box[0] + a.box[2] : 30, hp: p.hp, ult: p.ult, inv: p.inv }; }
function press(b) { IN.press(1, b); const A = X2.ai; if (X2.dbg) X2.dbg[b] = (X2.dbg[b] | 0) + 1; A.rel = A.rel || {}; A.rel[b] = 3; }
function aiTick() { const A = X2.ai; if (!A.on || NET.on || !G.lvl || G.lvl.i !== 9 || G.state !== 'play') return; const me = G.players[1], op = G.players[0], pad = IN.pads[1], L = AIL[A.d];
  if (!me || !op) return; if (me.pad !== pad) me.pad = pad;
  for (const b in A.rel || {}) { if (--A.rel[b] <= 0) { IN.release(1, b); delete A.rel[b]; } }
  A.mem.push(snap(op)); if (A.mem.length > 60) A.mem.shift();
  const D = G.duel; if (!D || D.st !== 'fight' || !me.alive) { pad.mx = 0; pad.my = 0; return; }
  const o = A.mem[Math.max(0, A.mem.length - 1 - L.react)]; if (!o || !o.alive) { pad.mx = 0; pad.my = 0; return; }
  const dx = o.x - me.x, ad = Math.abs(dx), dir = Math.sign(dx) || 1, myReach = (ATK[me.ch] && ATK[me.ch].l1 && ATK[me.ch].l1.box) ? ATK[me.ch].l1.box[0] + ATK[me.ch].l1.box[2] : 30;
  const busy = me.st === 'atk' || me.st === 'spc' || me.st === 'ult' || me.st === 'dodge' || me.st === 'hurt' || me.st === 'knock' || me.st === 'down' || me.st === 'getup';
  /* habits of the player (IMPOSSIBLE): how often they swing when close, jump in, or dodge */
  if (A.d >= 2 && G.time % 10 === 0) { const H2 = A.hab; H2.n++; if (o.st === 'atk' && ad < 60) H2.atk++; if (!o.g && ad < 90) H2.jump++; if (o.st === 'dodge') H2.dodge++; if (o.st === 'block') H2.block++; }
  if (A.cool > 0) A.cool--;
  /* counter out of a blocked hit */
  if (me.st === 'block' && me.an === 'blockHit' && me.at > 2 && A.cnt !== me.at && Math.random() < L.counter) { A.cnt = me.at; A.hold = 0; pad.my = 0; pad.mx = dir; press(A.d >= 3 && Math.random() < .4 ? 'heavy' : 'atk'); A.chain = L.combo; return; }
  if (A.hold > 0) { A.hold--; if (me.st === 'block' && !(ad < (o.reach || 30) + 16)) A.hold = 0; return; }
  pad.my = 0;
  /* 1. defence: the opponent's swing is winding up and will reach */
  const wind = o.st === 'atk' && o.act && o.t < o.act[0] && ad < o.reach + 14, active = o.st === 'atk' && o.act && o.t >= o.act[0] && o.t <= o.act[1] && ad < o.reach + 10;
  const proj = G.shots.some(s => s.from === 'p' && s.src === op && Math.abs(s.x - me.x) < 70 && Math.sign(s.vx) === Math.sign(me.x - s.x) && Math.abs(s.y - (me.y - 12)) < 26);
  const dk = o.st === 'atk' ? 'a' + Math.round(G.time - o.t) : proj ? 'p' + Math.floor(G.time / 24) : 'u' + Math.floor(G.time / 40);
  if (!busy && (wind || active || proj || op.st === 'ult') && A.dk !== dk) { A.dk = dk;
    const roll = Math.random();
    if (roll < L.dodge && me.cool.dodge <= 0) { pad.mx = proj ? dir : -dir; press('dodge'); A.cool = 6; if (L.counter > Math.random()) A.pun = 10; return; }
    if (roll < L.dodge + L.block && me.onGround && !proj) { pad.mx = 0; pad.my = 1; A.hold = Math.max(4, 12 - (A.d * 2)); if (L.counter > Math.random()) A.pun = 16; return; }
    if (roll < L.dodge + L.block + .1 && me.onGround) { press('jump'); pad.mx = -dir; return; } }
  /* 1b. pressure read (HARD and up): a player who swings a lot up close gets a raised guard instead of free hits */
  const masher = A.hab.n > 12 && A.hab.atk / A.hab.n > .3;
  if (!busy && me.onGround && ad < (o.reach || 30) + 8 && (o.st === 'atk' || (L.read || A.d >= 3) && masher && o.st === 'free') && A.gk !== dk && Math.random() < L.block * (masher ? 1.2 : .8)) { A.gk = dk; pad.mx = 0; pad.my = 1; A.hold = 10 + A.d * 3; return; }
  /* 2. punish: the opponent whiffed or is recovering */
  const recov = (o.st === 'atk' && o.act && o.t > o.act[1] && o.dur - o.t > 6) || o.st === 'getup' || (o.st === 'dodge' && o.t > 10);
  if (A.pun > 0) A.pun--;
  if (!busy && (recov && Math.random() < L.whiff || A.pun > 0) && ad < myReach + 34) { pad.mx = dir; if (me.face !== dir) return; press(Math.random() < .3 + A.d * .08 ? 'heavy' : 'atk'); A.chain = L.combo; A.pun = 0; return; }
  /* 3. ultimate when it will land */
  if (!busy && me.ult >= 100 && Math.random() < L.ult * .1 && ad < 90 && (o.st === 'down' || o.st === 'getup' || o.st === 'hurt' || A.d >= 3 && o.st === 'atk' && o.t > (o.act ? o.act[1] : 0))) { press('ult'); return; }
  /* 4. continue a combo */
  if (me.st === 'atk' && A.chain > 0 && me.ca && me.t >= (me.ca.act ? me.ca.act[1] : 4) && ad < myReach + 12) { if (Math.random() < .85 + A.d * .03) { if (A.chain === 1 && A.d >= 2 && Math.random() < .5) press('heavy'); else press('atk'); } A.chain--; return; }
  if (busy) { pad.mx = 0; return; }
  /* 5. anti-air */
  if (!o.g && ad < 46 && o.vy > -1 && Math.random() < L.air + .1 && me.onGround) { pad.my = -1; pad.mx = dir; press('atk'); A.chain = L.air > .3 ? 3 : 1; return; }
  /* 6. idle mistakes (EASY, NORMAL) */
  if (Math.random() < L.idle * .08) { A.hold = 20 + Math.floor(Math.random() * 30); pad.mx = 0; return; }
  /* 7. special from range */
  if (me.mp >= 25 && me.cool.spc <= 0 && Math.random() < L.spc * .2 && ad > 50 && ad < 150) { pad.mx = dir; press('spc'); return; }
  /* 8. footsies: keep the range that suits the level, then attack */
  let want = myReach - 4; const opR = o.reach || 30;
  if (L.space > .5) { const safe = opR + 8; want = A.hab.n > 20 && A.hab.atk / A.hab.n > .4 ? safe + 6 : (Math.random() < L.agg ? myReach - 6 : safe); }
  const gap = ad - want;
  if (gap > 6) { pad.mx = dir * (gap > 40 ? 1 : .55); if (A.d >= 3 && gap > 60 && me.cool.dodge <= 0 && Math.random() < .03) { press('dodge'); } if (A.d >= 2 && Math.random() < .006) press('jump'); }
  else if (gap < -10 && L.space > .3) { pad.mx = -dir * .6; }
  else { pad.mx = 0; if (me.face !== dir) pad.mx = dir * .2;
    if (ad < myReach + 4 && A.cool <= 0 && Math.random() < L.agg * .25 + .04) { press(Math.random() < .15 ? 'heavy' : 'atk'); A.chain = Math.max(0, L.combo - 1); A.cool = Math.max(6, 30 - A.d * 6); }
    else if (L.air > .3 && ad < 50 && Math.random() < .02) { pad.my = -1; press('atk'); A.chain = 3; } } }
X2.aiTick = aiTick;


/* ---------------------------------------------------------------------
   10. REGION SETS: for each new region 8 weapons (one per category) and
   7 pieces (armor, helmet, gloves, boots, ring, amulet, relic). Stats grow
   by tier; Tio forges them from the region's materials and new ingots.
   --------------------------------------------------------------------- */
X.SLOTS.splice(X.SLOTS.indexOf('relic'), 0, 'ring');
X.SLOTN.ring = ['Ring', 'Cincin']; X.SLOTN.acc = ['Amulet', 'Jimat'];
X.SHP.ring = ['........', '..bbbb..', '.b....c.', 'a......c', 'a......c', '.a....c.', '..aaaa..', '........'];
Object.assign(MAT, { ing4: { n: 'Abyssal Ingot', sh: 'ingot', col: '#6a8ad8', r: 12, q: 4, craft: { m12a: 3, m13a: 3, ing3: 1 }, x2: 1 }, ing5: { n: 'Starforged Ingot', sh: 'ingot', col: '#ffe080', r: 15, q: 5, craft: { m15b: 2, m16a: 3, ing4: 1 }, x2: 1 } });
const qOfT = t => t <= 2 ? 2 : t <= 4 ? 3 : t <= 7 ? 4 : 5;
const ingOf = t => t <= 3 ? 'ing3' : t <= 6 ? 'ing4' : 'ing5';
const PCN = { armor: ['Plate', 'Zirah'], helm: ['Helm', 'Helm'], glove: ['Gauntlets', 'Sarung Tangan'], boot: ['Greaves', 'Sepatu'], ring: ['Ring', 'Cincin'], acc: ['Amulet', 'Jimat'], relic: ['Relic', 'Relik'] };
const HELMS = ['horned', 'visor', 'crown', 'helm', 'hood', 'mask', 'halo', 'helm', 'horned'];
NR.forEach((R0, j) => { const r = 10 + j, t = j + 1, q = qOfT(t), R = REG[r], pre = R0.pre, el = R0.el, ing = ingOf(t), col = R0.col, blade = R0.blade;
  const rc = (slot, extra) => { const M = {}; M['m' + r + 'a'] = 5 + t + (slot === 'armor' ? 4 : 0); M['m' + r + 'b'] = 2 + (t >> 1) + (slot === 'sword' ? 2 : 0); if (q >= 4 || slot === 'acc' || slot === 'relic') M['m' + r + 'c'] = q >= 5 ? 2 : 1; M[ing] = 1 + (q >> 2) + (extra || 0); if (r > 10) M['m' + (r - 1) + 'a'] = 3; return { mats: M, gold: Math.round(150 * R.rl * (1 + q * .25)) }; };
  CATK.forEach((cat, k) => { const C = CAT[cat], id = 'x2_' + R0.k + '_' + cat;
    addWeapon(id, pre[0] + ' ' + C.noun[0], C.noun[1] + ' ' + pre[1], r, q, cat, Wt(t), { blade: k % 2 ? blade : css(mixc(H(blade), H('#ffffff'), .35)), edge: '#ffffff', gem: blade, el: k === 0 || k === 4 ? el : ['fire', 'ice', 'bolt', 'shadow', 'light', 'poison', 'bane'][(r + k) % 7], set: r, rc: rc('sword', cat === 'great' || cat === 'axe' ? 1 : 0) }); });
  const D = Dt(t), HPv = HPt(t), W = Wt(t), G0 = (slot, st) => { const id = 'x2_' + R0.k + '_' + slot; X.G_(slot, id, pre[0] + ' ' + PCN[slot][0], r, q, st, { set: r, x2: 1, rc: rc(slot), nid: PCN[slot][1] + ' ' + pre[1] }); return id; };
  const aid = 'x2_' + R0.k + '_armor'; ARMORS[aid] = { n: pre[0] + ' ' + PCN.armor[0], def: D, leg: 1, w: 1, col, col2: blade, d: '' }; G0('armor', { def: D, hp: HPv }); reg('ar.' + aid, pre[0] + ' Plate', 'Zirah ' + pre[1]); reg('ar.' + aid + '.d', RAR7[q + 1], RAR7ID[q + 1]);
  const hid = G0('helm', { def: Math.round(D * .35), hp: Math.round(HPv * .5) }); X.HELMV[hid] = [HELMS[j], col, blade, '#ffffff'];
  const gid = G0('glove', { atk: Math.round(W * .18), crit: .02 }); X.GLVC[gid] = col;
  const bid = G0('boot', { def: Math.round(D * .25), hp: Math.round(HPv * .4) }); X.BOTC[bid] = col;
  G0('ring', { atk: Math.round(W * .1), crit: +(.04 + t * .004).toFixed(3) });
  G0('acc', { hp: Math.round(HPv * .6), boss: +(.05 + t * .01).toFixed(2) });
  const rst = { ult: +(.15 + t * .02).toFixed(2), ls: .02 }; if (el === 'fire') rst.burn = .4; else if (el === 'ice') rst.slow = .4; else if (el === 'poison') rst.psn = .5; else if (el === 'bolt') rst.chain = .25; else if (el === 'light') rst.holy = .03; else rst.boss = .1; G0('relic', rst); });
/* names in Indonesian for the bag and forge */
for (const id in GEAR) { const g = GEAR[id]; if (g.x2 && g.nid && g.slot !== 'sword' && g.slot !== 'armor') g.idn = g.nid; }
{ const nm0 = X.nameOf; MWU.X.nameOf2 = id => { const g = GEAR[id]; return g && g.x2 && g.nid && LANG === 'id' ? g.nid : nm0(id); }; }

/* ---------- consumables in the shop ---------- */
{ const sh0 = UI.S.wshop; if (sh0) UI.S.wshop = function () { let h = sh0.apply(this, arguments); const s = XS();
    let add = `<h3 class="x2h">${E(TR('Elixirs and buffs', 'Eliksir dan buff'))}</h3><ul class="items wl">`;
    for (const id in BUFF) { const B = BUFF[id], left = Math.max(0, (+s.buff[id] || 0) - Date.now()); add += `<li class="wr" style="--rc:${B.col}">${tile(B.ic)}<div class="tx"><b style="color:${B.col}">${E(TR(B.n[0], B.n[1]))}</b><small>${E(TR(B.d[0], B.d[1]))} · ${TR('Owned', 'Dimiliki')}: ${s.inv[id] | 0}${left ? ' · ' + TR('active ', 'aktif ') + Math.ceil(left / 60000) + 'm' : ''}</small></div><div class="acts"><button class="pri" data-a="x2buy:${id}" ${SAVE.gold < B.cost ? 'disabled' : ''}>${img('coin', 'ci')}${fmt(B.cost)}</button>${B.ms ? `<button data-a="x2use:${id}" ${(s.inv[id] | 0) < 1 ? 'disabled' : ''}>${TR('Use', 'Pakai')}</button>` : ''}</div></li>`; }
    add += '</ul>'; const k = h.lastIndexOf('<div class="row end">'); return k < 0 ? h + add : h.slice(0, k) + add + h.slice(k); }; }
UIX.x2buy = function (id) { const B = BUFF[id]; if (!B || SAVE.gold < B.cost) return; SAVE.gold -= B.cost; const s = XS(); s.inv[id] = (s.inv[id] | 0) + 1; AU.sfx('buy'); save(); this.rerender(); };
UIX.x2use = function (id) { if (X2.useItem(id)) { AU.sfx('levelup'); note('item', TR(BUFF[id].n[0], BUFF[id].n[1]), TR('Active', 'Aktif'), BUFF[id].ic); } else AU.sfx('err'); this.rerender(); };


/* ---------------------------------------------------------------------
   11. QUESTS AND CHALLENGES
   Main (the road to the Domain), side, hunting, challenge and legendary
   lines join the world update's quest board; new daily and weekly tasks
   join the rotation. Every counter is a plain number in SAVE.w.cnt.
   --------------------------------------------------------------------- */
X.QCAT.splice(0, 0, ['main', 'Main', 'Utama']); X.QCAT.push(['side', 'Side', 'Sampingan'], ['hunt', 'Hunting', 'Perburuan'], ['challenge', 'Challenge', 'Tantangan'], ['legend', 'Legendary', 'Legendaris']);
const Q = X.QUEST;
/* main line: one step per region boss, then the Domain */
NR.forEach((R0, j) => { const r = 10 + j; Q.push({ id: 'x2m' + r, cat: 'main', ev: 'x2boss' + r, n: 1, tx: [`Chapter ${j + 1}: defeat ${REG[r].boss[1]} (map ${mapNo(N0 + j * 11 + 10)})`, `Bab ${j + 1}: kalahkan ${REG[r].boss[2] || REG[r].boss[1]} (map ${mapNo(N0 + j * 11 + 10)})`], rw: { gold: 20000 * (j + 1), mats: { ['m' + r + 'c']: 2, [ingOf(j + 1)]: 2 }, egg: 'royal' } }); });
Q.push({ id: 'x2mdom', cat: 'main', ev: 'x2vka', n: 1, tx: ['Finale: defeat Vorthak, the Ascended Calamity (map 150)', 'Akhir: kalahkan Vorthak, Bencana yang Bangkit (map 150)'], rw: { gold: 500000, mats: { m19c: 2, ing5: 5 }, title: 'x2calamity' } });
X.TITLES.x2calamity = ['Calamity Slayer', 'Pembantai Bencana']; X.TITLES.x2hunter = ['Monster Hunter', 'Pemburu Monster']; X.TITLES.x2tower = ['Tower Conqueror', 'Penakluk Menara']; X.TITLES.x2legend = ['Living Legend', 'Legenda Hidup'];
/* hunting: monsters of each new region */
NR.forEach((R0, j) => { const r = 10 + j; for (const [n, m] of [[150, 1], [600, 3]]) Q.push({ id: 'x2h' + r + '_' + n, cat: 'hunt', ev: 'x2k' + r, n, tx: [`Hunt ${n} monsters in ${REG[r].n}`, `Buru ${n} monster di ${REG[r].idn}`], rw: { gold: 2000 * (j + 1) * m, mats: { ['m' + r + 'a']: 6 * m, ['m' + r + 'b']: 2 * m } } }); });
[[25, { gold: 15000, mats: { ing3: 3 } }], [100, { gold: 60000, mats: { ing4: 3 } }], [300, { gold: 200000, mats: { ing5: 3 }, title: 'x2hunter' }]].forEach(([n, rw]) => Q.push({ id: 'x2he' + n, cat: 'hunt', ev: 'x2elite', n, tx: [`Defeat ${n} elite champions of the new regions`, `Kalahkan ${n} champion elit wilayah baru`], rw }));
/* side */
[[3, { gold: 8000, mats: { ing3: 2 } }], [15, { gold: 40000, mats: { ing4: 3 } }], [40, { gold: 150000, mats: { ing5: 3 } }]].forEach(([n, rw]) => Q.push({ id: 'x2drop' + n, cat: 'side', ev: 'x2drop', n, tx: [`Find ${n} set pieces as boss drops`, `Temukan ${n} bagian set dari drop boss`], rw }));
[[10, { gold: 10000 }], [50, { gold: 50000, mats: { ing4: 2 } }]].forEach(([n, rw]) => Q.push({ id: 'x2map' + n, cat: 'side', ev: 'x2map', n, tx: [`Clear ${n} maps of the new regions`, `Selesaikan ${n} map wilayah baru`], rw }));
[[1, { gold: 3000 }], [5, { gold: 20000, egg: 'rare' }], [25, { gold: 90000, egg: 'royal' }]].forEach(([n, rw]) => Q.push({ id: 'x2aiw' + n, cat: 'side', ev: 'x2aiw', n, tx: [`Win ${n} duel${n > 1 ? 's' : ''} in PVP VS AI`, `Menangkan ${n} duel di PVP VS AI`], rw }));
/* challenges: mechanics, not grinding */
[['x2pd', 25, ['Perform 25 perfect dodges', 'Lakukan 25 perfect dodge'], { gold: 6000, mats: { ing3: 1 } }], ['x2pd', 150, ['Perform 150 perfect dodges', 'Lakukan 150 perfect dodge'], { gold: 40000, mats: { ing4: 2 } }],
 ['x2parry', 25, ['Parry 25 attacks', 'Tangkis sempurna 25 serangan'], { gold: 6000, mats: { ing3: 1 } }], ['x2parry', 150, ['Parry 150 attacks', 'Tangkis sempurna 150 serangan'], { gold: 40000, mats: { ing4: 2 } }],
 ['x2clean', 20, ['Clear 20 maps without a knock-out', 'Selesaikan 20 map tanpa tumbang'], { gold: 20000, egg: 'rare' }], ['x2speed', 15, ['Clear 15 maps in under 3 minutes', 'Selesaikan 15 map di bawah 3 menit'], { gold: 20000, mats: { ing4: 1 } }],
 ['x2tower', 5, ['Clear 5 Tower of Trials floors', 'Selesaikan 5 lantai Menara Ujian'], { gold: 30000, egg: 'royal' }], ['x2nodeath', 10, ['Clear 10 tower floors without a knock-out', 'Selesaikan 10 lantai menara tanpa tumbang'], { gold: 80000, mats: { ing5: 2 }, title: 'x2tower' }],
 ['x2aiw2', 1, ['Beat the HARD AI', 'Kalahkan AI HARD'], { gold: 12000, mats: { ing3: 2 } }], ['x2aiw3', 1, ['Beat the NIGHTMARE AI', 'Kalahkan AI NIGHTMARE'], { gold: 40000, mats: { ing4: 2 } }]
].forEach(([ev, n, tx, rw], k) => Q.push({ id: 'x2c' + k, cat: 'challenge', ev, n, tx, rw }));
/* legendary */
Q.push({ id: 'x2L1', cat: 'legend', ev: 'x2vkand', n: 1, tx: ['Defeat Vorthak Ascended without a knock-out', 'Kalahkan Vorthak Bangkit tanpa tumbang'], rw: { gold: 1000000, mats: { m19c: 3 }, title: 'x2legend' } });
Q.push({ id: 'x2L2', cat: 'legend', ev: 'x2aiw4', n: 1, tx: ['Beat the IMPOSSIBLE AI', 'Kalahkan AI IMPOSSIBLE'], rw: { gold: 200000, mats: { ing5: 4 } } });
Q.push({ id: 'x2L3', cat: 'legend', ev: 'x2lvl', n: 200, tx: ['Reach level 200', 'Capai level 200'], rw: { gold: 500000, egg: 'royal', mats: { ing5: 5 } } });
Q.push({ id: 'x2L4', cat: 'legend', ev: 'x2maps', n: 150, tx: ['Clear all 150 maps', 'Selesaikan semua 150 map'], rw: { gold: 750000, mats: { m19c: 2 } } });
/* hidden */
Q.push({ id: 'x2hid1', cat: 'hidden', ev: 'x2aiw4', n: 3, tx: ['Beat the IMPOSSIBLE AI three times', 'Kalahkan AI IMPOSSIBLE tiga kali'], rw: { gold: 300000, title: 'x2machine' } });
Q.push({ id: 'x2hid2', cat: 'hidden', ev: 'x2pd', n: 500, tx: ['500 perfect dodges', '500 perfect dodge'], rw: { gold: 120000, mats: { ing5: 2 } } });
/* daily and weekly additions */
X.DAILY.push(['x2pd', 5, ['Perform {n} perfect dodges', 'Lakukan {n} perfect dodge'], { gold: 800, mats: { ing2: 1 } }], ['x2aiw', 1, ['Win {n} duel vs the AI', 'Menangkan {n} duel melawan AI'], { gold: 900 }], ['x2elite', 5, ['Defeat {n} elite champions', 'Kalahkan {n} champion elit'], { gold: 1200, mats: { ing3: 1 } }], ['x2tower', 1, ['Clear {n} tower floor', 'Selesaikan {n} lantai menara'], { gold: 1500 }]);
X.WEEKLY.push(['x2tower', 5, ['Clear {n} tower floors', 'Selesaikan {n} lantai menara'], { gold: 12000, egg: 'royal' }], ['x2elite', 40, ['Defeat {n} elite champions', 'Kalahkan {n} champion elit'], { gold: 10000, mats: { ing4: 1 } }], ['x2aiw', 7, ['Win {n} duels vs the AI', 'Menangkan {n} duel melawan AI'], { gold: 9000, egg: 'rare' }]);
/* kill counters of the new regions */
{ const ed0 = Enemy.prototype.die; Enemy.prototype.die = function () { const was = this.st === 'dead'; const r = ed0.apply(this, arguments); try { if (!was && this.c && this.c.x2 && this.c.wr >= 10 && !G.pvp) { X.ev('x2k' + this.c.wr); if (this.c.champ) X.ev('x2elite'); } } catch (e) {} return r; }; }
/* the computed counters (level, maps) are kept up to date */
X2.syncCnt = function () { try { const w = WS(); w.cnt.x2lvl = SAVE.lvl | 0; w.cnt.x2maps = countMaps(); } catch (e) {} };
/* "quest complete" note when something becomes claimable */
X2.qWatch = function () { try { let n = 0; for (const c of X.QCAT) n += X.claimable(c[0]); const s = XS(); if (n > (s.st.qc | 0)) note('item', TR('Quest complete', 'Quest selesai'), TR(n + ' reward(s) ready on the quest board', n + ' hadiah siap di papan misi'), 'scroll'); s.st.qc = n; } catch (e) {} };

/* ---------------------------------------------------------------------
   12. NOTIFICATIONS: an inbox for the player, live purchase alerts for admins
   --------------------------------------------------------------------- */
{ const n0 = UI.note; UI.note = function (k, o) { try { const s = XS(); if (o && (o.t || o.s) && k !== 'lowhp') { s.inbox.unshift({ k, t: String(o.t || '').slice(0, 80), s: String(o.s || '').slice(0, 160), ic: o.ic || 'info', at: Date.now() }); if (s.inbox.length > 40) s.inbox.length = 40; s.unread = Math.min(99, (s.unread | 0) + 1); X2.badge(); } } catch (e) {} return n0.apply(this, arguments); }; }
X2.badge = function () { try { const b = document.querySelector('.x2bell i'); const n = XS().unread | 0; if (b) { b.textContent = n > 9 ? '9+' : String(n); b.style.display = n ? '' : 'none'; } } catch (e) {} };
/* purchases: the toast comes from the server's grant, not from a button on this device */
X2.adm = { un: null, seen: {}, first: true, log: [] };
const ORDK = { pending: ['New purchase order', 'Pesanan pembelian baru'], review: ['Payment claimed, needs verification', 'Pembayaran diklaim, perlu verifikasi'], paid: ['Transaction successful', 'Transaksi berhasil'], failed: ['Transaction failed', 'Transaksi gagal'], cancelled: ['Order cancelled', 'Pesanan dibatalkan'], expired: ['Order expired', 'Pesanan kedaluwarsa'] };
X2.admWatch = function () { const SH = RB.SHOP; if (!SH || !SH.admin || !CLOUD.user || !CLOUD.m || !CLOUD.db || !CLOUD.m.onSnapshot) { if (X2.adm.un && !(SH && SH.admin)) { try { X2.adm.un(); } catch (e) {} X2.adm.un = null; } return; } if (X2.adm.un) return;
  const m = CLOUD.m; try { const q = m.query(m.collection(CLOUD.db, 'shop_orders'), m.orderBy('createdAt', 'desc'), m.limit(25));
    X2.adm.first = true; X2.adm.un = m.onSnapshot(q, snap => { const first = X2.adm.first; X2.adm.first = false;
      snap.docChanges().forEach(ch => { const o = Object.assign({ id: ch.doc.id }, ch.doc.data()), key = o.id + ':' + o.status; if (X2.adm.seen[key]) return; X2.adm.seen[key] = 1; if (first || ch.type === 'removed') return;
        const K = ORDK[o.status] || ORDK.pending, prem = o.tier === 'epic' || (+o.amount || 0) >= 50000, amt = (+o.paidAmount || +o.amount || 0);
        const line = (o.name || 'Player') + ' · ' + (o.item || o.sku || '') + ' · Rp' + fmt(amt) + ' · ' + o.id;
        X2.adm.log.unshift({ t: Date.now(), st: o.status, line }); if (X2.adm.log.length > 30) X2.adm.log.length = 30;
        note(o.status === 'paid' ? 'legend' : o.status === 'failed' || o.status === 'expired' || o.status === 'cancelled' ? 'info' : 'boss', 'ADMIN · ' + TR(K[0], K[1]) + (prem ? TR(' · PREMIUM', ' · PREMIUM') : ''), line, 'gem');
        try { AU.sfx(o.status === 'paid' ? 'buy' : 'warn'); } catch (e) {} }); }, err => { console.warn('[X2] admin watch', err && err.code); X2.adm.un = null; }); } catch (e) { console.warn('[X2] admin watch', e); } };


/* ---------------------------------------------------------------------
   13. SCREENS
   --------------------------------------------------------------------- */
const B_ = X.B_, panel = X.panel;
const pctS = v => Math.round((v || 0) * 1000) / 10 + '%';
const curCh = () => (window.DS4 && DS4.curCh) ? DS4.curCh() : (SAVE.char || 'sam');
const rarSpan = id => { const R = X2.rar(id); return `<i class="x2r" style="--c:${R.c}">${E(R.n)}</i>`; };
const ago = ts => { const s = Math.max(0, (Date.now() - ts) / 1000 | 0); if (s < 60) return s + 's'; if (s < 3600) return (s / 60 | 0) + 'm'; if (s < 86400) return (s / 3600 | 0) + TR('h', 'j'); return (s / 86400 | 0) + TR('d', 'h'); };
const nm2 = id => (MWU.X.nameOf2 || X.nameOf)(id);
/* ---------- character status ---------- */
UI.S.x2stat = function () { const ch = curCh(); let s = null; try { s = calcStats(ch); } catch (e) {} if (!s) return panel('crown', 'Status', '<p class="hint">-</p>');
  const L = SAVE.lvl | 0, need = expNeed(L), xpP = Math.max(0, Math.min(1, SAVE.exp / need)), pw = power(s), wx = s.wx || {}, st = XS(), S = setBonus(ch), nx = (Math.floor(L / 10) + 1) * 10;
  const row = (k, v, sub) => `<div class="x2s"><small>${E(k)}</small><b>${v}</b>${sub ? `<em>${E(sub)}</em>` : ''}</div>`;
  let h = `<div class="x2top"><img src="${(typeof HDART !== 'undefined' && HDART[ch === 'geral' ? 'sam' : ch]) || ''}" alt=""><div><b class="x2lv">Lv ${L}</b><span class="x2name">${E(ch.toUpperCase())}</span>
    <div class="x2xp"><i style="width:${Math.round(xpP * 100)}%"></i></div><small>EXP ${big(SAVE.exp)} / ${big(need)} · ${TR('next milestone: Lv ', 'pencapaian berikut: Lv ')}${nx}</small>
    <div class="x2pow">${TR('POWER', 'KEKUATAN')} <b>${big(pw)}</b></div></div></div>`;
  h += `<div class="x2grid">${row(TR('Attack', 'Serangan'), fmt(s.atk), '×' + atkLM(L).toFixed(2) + ' ' + TR('level', 'level'))}${row(TR('Defense', 'Pertahanan'), fmt(s.def))}${row(TR('Health', 'Darah'), fmt(s.maxHp), '×' + hpLM(L).toFixed(2))}${row(TR('Mana', 'Mana'), fmt(s.maxMp))}
    ${row(TR('Critical', 'Kritikal'), pctS(s.crit))}${row(TR('Crit damage', 'Damage kritikal'), '×' + (s.cdm || 1.8).toFixed(2))}${row(TR('Speed', 'Kecepatan'), '+' + pctS((s.spdM || 1) - 1))}${row(TR('Lifesteal', 'Serap darah'), pctS(wx.ls))}
    ${row(TR('Boss damage', 'Damage boss'), '+' + pctS(wx.boss))}${row(TR('EXP bonus', 'Bonus EXP'), '+' + pctS(wx.exp))}${row(TR('Gold bonus', 'Bonus gold'), '+' + pctS(wx.gold))}${row(TR('Material bonus', 'Bonus material'), '+' + pctS(wx.mat))}</div>`;
  h += `<h3 class="x2h">${TR('Equipment', 'Perlengkapan')}</h3><ul class="items wl">`; const e = SAVE.eq[ch] || {}, e2 = WS().eq[ch] || {};
  for (const slot of X.SLOTS) { if (slot === 'pet') continue; const id = slot === 'sword' ? e.sword : slot === 'armor' ? e.armor : e2[slot]; const g = id && GEAR[id];
    const icn = !id ? 'lock' : g ? X.ico(id) : slot === 'sword' ? 'sword:' + id : slot === 'armor' ? 'armor:' + id : 'info', nmx = !id ? '—' : g ? nm2(id) : slot === 'sword' && SWORDS[id] ? NM.sword(id) : slot === 'armor' && ARMORS[id] ? NM.armor(id) : id;
    h += `<li class="wr" style="--rc:${g ? X2.rar(id).c : '#3a2e58'}">${tile(icn)}<div class="tx"><b>${E(TR(...X.SLOTN[slot]))}: ${E(nmx)} ${g ? rarSpan(id) : ''}${id && WS().up[id] ? ' +' + WS().up[id] : ''}</b><small>${g ? E(X.statText(X.fullSt(id, WS().up[id] | 0))) : (id && slot === 'sword' && SWORDS[id] ? 'ATK ' + SWORDS[id].atk : id && slot === 'armor' && ARMORS[id] ? 'DEF ' + ARMORS[id].def : TR('Empty', 'Kosong'))}${id && X2W[id] ? ' · ' + E(TR(...CAT[X2W[id].cat].n)) : ''}</small></div></li>`; }
  h += '</ul>'; h += `<p class="hint">${S.n >= 2 ? TR('Set bonus', 'Bonus set') + ' (' + E(TR(REG[S.r].n, REG[S.r].idn)) + ' ' + S.n + '/8): ' + SETB.filter(x => S.n >= x[0]).map(x => x[0] + ': ' + Object.keys(x[1]).map(k => k.toUpperCase() + ' +' + Math.round(x[1][k] * 100) + '%').join(' ')).join(' · ') : TR('Wear 2, 4, 6 or 7 pieces of one new region for set bonuses.', 'Pakai 2, 4, 6, atau 7 bagian dari satu wilayah baru untuk bonus set.')}</p>`;
  h += `<h3 class="x2h">${TR('Items and buffs', 'Item dan buff')}</h3><ul class="items wl">`;
  for (const id in BUFF) { const B = BUFF[id], left = Math.max(0, (+st.buff[id] || 0) - Date.now()); h += `<li class="wr" style="--rc:${B.col}">${tile(B.ic)}<div class="tx"><b style="color:${B.col}">${E(TR(...B.n))} ×${st.inv[id] | 0}</b><small>${E(TR(...B.d))}${left ? ' · ' + TR('active ', 'aktif ') + Math.ceil(left / 60000) + 'm' : ''}</small></div><div class="acts">${B_('x2use:' + id, TR('Use', 'Pakai'), 'pri', (st.inv[id] | 0) < 1 || (!B.ms && G.state !== 'pause'))}</div></li>`; }
  h += '</ul>'; const nxt = nextMap(); if (nxt) { const rc = X2.recOf(nxt); h += `<p class="hint">${TR('Next map', 'Map berikutnya')}: <b>${mapNo(nxt)}. ${E(STAGES[nxt].name)}</b> · ${TR('Recommended', 'Rekomendasi')} Lv ${rc.lv} · ${TR('Power', 'Kekuatan')} ${big(rc.pow)} ${pw >= rc.pow ? '✓' : '✗'}</p>`; }
  return panel('crown', TR('Character Status', 'Status Karakter'), h); };
function nextMap() { for (let i = W0; i < W0 + 50; i++) if (!mg(i).c) return i; for (let i = N0; i < N0 + NNEW; i++) if (!mg(i).c) return i; return mg(DOMAIN).c ? 0 : DOMAIN; }
X2.nextMap = nextMap;
/* ---------- PVP VS AI ---------- */
UI.S.x2ai = function () { const A = XS().ai, day = dayKey(), dw = A.day === day ? (A.dw || {}) : {}; let h = `<p class="hint">${TR('The AI uses the same controls and the same duel stats as you (level-synced to 20, damage caps on). No damage cheats, no reading your buttons: only reaction time, timing and decisions change.', 'AI memakai kontrol dan statistik duel yang sama denganmu (disamakan ke level 20, batas damage aktif). Tanpa cheat damage, tanpa membaca tombolmu: yang berbeda hanya waktu reaksi, timing, dan keputusan.')}</p><ol class="modes x2ail">`;
  AIL.forEach((L, d) => { const R = AIRW[d], rec = A['d' + d] || { w: 0, l: 0 }, left = Math.max(0, 5 - (dw['d' + d] | 0));
    h += `<li class="mc" style="--c:${L.col}"><div class="mtx"><b style="color:${L.col}">${d + 1}. ${E(L.n[0])}</b><p>${E(TR(...L.d))}</p><small>${TR('Win', 'Menang')}: ${fmt(R.g)} gold · ${Math.round(R.x * 100)}% EXP${R.mats ? ' · ' + E(X.rewardText({ mats: R.mats })) : ''} · ${TR('full rewards left today', 'hadiah penuh tersisa hari ini')}: ${left}/5</small>
      <small class="rw">${rec.first ? '✓ ' + TR('First win claimed', 'Kemenangan pertama diklaim') : TR('First win: ', 'Menang pertama: ') + E([R.egg ? TR(...X.EGG[R.egg].n) : '', R.item ? nm2(R.item) : '', R.title ? TR(...X.TITLES[R.title]) : ''].filter(Boolean).join(', ') || '—')} · W ${rec.w | 0} / L ${rec.l | 0}</small></div>${B_('x2aigo:' + d, TR('Fight', 'Lawan'), 'pri')}</li>`; });
  return panel('twin', 'PVP VS AI', h + '</ol>'); };
/* ---------- tower ---------- */
UI.S.x2tower = function () { const tw = XS().tw; let h = `<p class="hint">${TR('Ten floors. Each floor has three stars: clear in time, no knock-out, 3 perfect dodges or parries. Every new star gives an item; three stars on a first clear give a Royal Egg.', 'Sepuluh lantai. Tiap lantai punya tiga bintang: selesai tepat waktu, tanpa tumbang, 3 perfect dodge atau tangkisan. Setiap bintang baru memberi item; tiga bintang pada clear pertama memberi Telur Kerajaan.')}</p><ul class="items wl">`;
  for (const T of TW) { const lk = X2.towerLock(T.i), s = tw['s' + T.f] || [0, 0, 0], c = tw['c' + T.f] | 0, b = tw['b' + T.f], rc = X2.recOf(T.i);
    h += `<li class="wr ${c ? 'on' : ''}" style="--rc:${c ? '#ffd060' : '#3a2e58'}"><span class="ic wn">${ROMAN[T.f - 1]}</span><div class="tx"><b>${E(TR('Floor ', 'Lantai ') + ROMAN[T.f - 1])} · ${E(TR(REG[T.r].n, REG[T.r].idn))} <span class="x2st">${s.map(v => v ? '★' : '☆').join('')}</span></b><small>${TR('Recommended', 'Rekomendasi')} Lv ${rc.lv} · ${TR('Power', 'Kekuatan')} ${big(rc.pow)} · ${TR('Time limit', 'Batas waktu')} ${Math.floor(T.lim / 60)}:${String(T.lim % 60).padStart(2, '0')}${b ? ' · ' + TR('best ', 'terbaik ') + Math.floor(b / 60) + ':' + String(b % 60).padStart(2, '0') : ''}</small><small class="${lk ? 'req' : 'rw'}">${lk ? E(lk) : (c ? TR('Cleared ', 'Selesai ') + c + '×' : TR('First clear: set piece, ', 'Clear pertama: bagian set, ') + fmt(200 * T.rl) + ' gold') + (T.f === 10 ? ' · ' + E(nm2('x2_towerfist')) : '')}</small></div><div class="acts">${B_('stage:' + T.i, lk ? t('locked') : TR('Enter', 'Masuk'), lk ? '' : 'pri', !!lk)}</div></li>`; }
  return panel('trophy', TR('Tower of Trials', 'Menara Ujian'), h + '</ul>'); };
/* ---------- inbox ---------- */
UI.S.x2inbox = function () { const s = XS(); s.unread = 0; setTimeout(X2.badge, 0); let h = '';
  if (RB.SHOP && RB.SHOP.admin) { h += `<h3 class="x2h">${TR('Admin: live purchases', 'Admin: pembelian langsung')}</h3><p class="hint">${X2.adm.un ? TR('Listening to the order database. Alerts come from the server records of each order.', 'Memantau database pesanan. Peringatan berasal dari catatan server tiap pesanan.') : TR('Not connected yet (sign in with an admin account).', 'Belum terhubung (login dengan akun admin).')}</p><ul class="items wl">`;
    h += X2.adm.log.length ? X2.adm.log.map(l => `<li class="wr" style="--rc:${l.st === 'paid' ? '#7ae07a' : l.st === 'review' || l.st === 'pending' ? '#ffb040' : '#ff5a5a'}">${tile('gem')}<div class="tx"><b>${E(l.st.toUpperCase())}</b><small>${E(l.line)} · ${ago(l.t)}</small></div></li>`).join('') : `<li><div class="tx"><small>${TR('No new order events in this session.', 'Belum ada peristiwa pesanan di sesi ini.')}</small></div></li>`;
    h += `</ul><div class="row">${B_('pxadmin', TR('Transaction history (dashboard)', 'Riwayat transaksi (dasbor)'), 'pri')}</div>`; }
  h += `<h3 class="x2h">${TR('Notifications', 'Notifikasi')}</h3><ul class="items wl">`;
  h += s.inbox.length ? s.inbox.map(n => `<li class="wr">${tile(n.ic || 'info')}<div class="tx"><b>${E(n.t)}</b><small>${E(n.s)} · ${ago(n.at)}</small></div></li>`).join('') : `<li><div class="tx"><small>${TR('Nothing yet.', 'Belum ada.')}</small></div></li>`;
  return panel('scroll', TR('Inbox', 'Kotak Masuk'), h + '</ul>', s.inbox.length ? B_('x2clr', TR('Clear', 'Hapus')) : ''); };
UIX.x2clr = function () { XS().inbox = []; save(); this.rerender(); };
/* ---------- the under-prepared warning ---------- */
UI.S.x2warn = function () { const i = X2.ui.pend, rc = X2.recOf(i), pw = X2.myPower(), st = STAGES[i] || {};
  return `<div class="panel narrow x2w"><h2>${TR('Are you ready?', 'Sudah siap?')}</h2><p><b>${mapNo(i) ? 'Map ' + mapNo(i) + ' · ' : ''}${E(st.name || '')}</b></p>
    <dl><dt>${TR('Recommended level', 'Level rekomendasi')}</dt><dd class="${(SAVE.lvl | 0) >= rc.lv ? 'ok' : 'no'}">${rc.lv} (${TR('you', 'kamu')}: ${SAVE.lvl | 0})</dd><dt>${TR('Recommended power', 'Kekuatan rekomendasi')}</dt><dd class="${pw >= rc.pow ? 'ok' : 'no'}">${big(rc.pow)} (${TR('you', 'kamu')}: ${big(pw)})</dd><dt>${TR('Gear', 'Perlengkapan')}</dt><dd>${E(rc.gear)}</dd></dl>
    <p class="hint">${TR('Monsters here are built for that level and gear. Grind earlier maps, forge and upgrade with Tio, or try anyway.', 'Monster di sini dibuat untuk level dan perlengkapan itu. Grinding di map sebelumnya, tempa dan upgrade bersama Tio, atau coba saja.')}</p>
    <nav class="menu">${B_('stage:' + i, TR('Fight anyway', 'Tetap lawan'), 'pri')}${B_('back', TR('Back', 'Kembali'))}</nav></div>`; };
/* ---------- world map: 150 maps ---------- */
{ const ww0 = UI.S.wworld; UI.S.wworld = function () { X2.bridge(); const card = (r, i0, lock, prog, lv, name, mats, act) => `<li class="mc ${lock ? 'lk' : ''}"><div class="mimg"><img src="${sceneURL(i0)}" alt="" style="filter:${REG[r].css || 'none'}">${lock ? img('lock', 'lki') : ''}<span class="mdf">Lv ${lv}+</span></div><div class="mtx"><b>${E(name)}</b><small class="${lock ? 'req' : ''}">${lock ? E(lock) : prog}</small><small class="rw">${E(mats)}</small></div>${B_(act, lock ? t('locked') : TR('Open', 'Buka'), lock ? '' : 'pri', !!lock)}</li>`;
    let h = `<p class="hint">${TR('Act I · maps 1-50', 'Babak I · map 1-50')}</p><ol class="modes wreg">`;
    for (let r = 0; r < 10; r++) { const R = REG[r], i0 = W0 + r * 5; h += card(r, i0, X.lockReason(i0), X.qval('reg' + r) + ' / 5 map', R.lv, (r + 1) + '. ' + TR(R.n, R.idn), R.mats.map(m => m[0]).join(', '), 'wreg:' + r); }
    h += `</ol><p class="hint">${TR('Act II · maps 51-150 · the Deep World', 'Babak II · map 51-150 · Dunia Dalam')}</p><ol class="modes wreg">`;
    for (let r = 10; r < 19; r++) { const R = REG[r], i0 = N0 + (r - 10) * 11; let n = 0; for (let m = 0; m < 11; m++) if (mg(i0 + m).c) n++; h += card(r, i0, x2lock(i0), n + ' / 11 map · ' + TR('rec. Lv ', 'rek. Lv ') + R.rl, R.lv, (r + 1) + '. ' + TR(R.n, R.idn), R.mats.map(m => m[0]).join(', '), 'wreg:' + r); }
    h += card(19, DOMAIN, x2lock(DOMAIN), (mg(DOMAIN).c ? '✓ ' : '') + TR('Map 150 · Final boss · rec. Lv ', 'Map 150 · Boss akhir · rek. Lv ') + DOM_RL, DOM_GATE, '20. ' + TR(DOMR.n, DOMR.idn), DOMR.mats.map(m => m[0]).join(', '), 'wreg:19');
    h += `</ol><div class="row">${B_('wopen:x2tower', img('trophy', 'bi') + TR('Tower of Trials', 'Menara Ujian'))}${B_('wopen:x2ai', img('twin', 'bi') + 'PVP VS AI')}${B_('wopen:x2stat', img('crown', 'bi') + TR('Status', 'Status'))}</div>`;
    return panel('flag_' + LANG, TR('World Map: 150 maps', 'Peta Dunia: 150 map') + ' (' + countMaps() + '/150)', h); }; }
{ const wr0 = UI.S.wregion; UI.S.wregion = function () { const r = MWU.ui.reg | 0; if (r < 10) return wr0.apply(this, arguments); const R = REG[r];
    if (r === 19) { const i = DOMAIN, lk = x2lock(i), rc = X2.recOf(i), S = mg(i), pw = X2.myPower();
      const h = `<p class="hint">${E(LOC[LANG]['en.vorthak_asc.d'] || '')}</p><ul class="items wl"><li class="wr ${S.c ? 'on' : ''}" style="--rc:#ff4a6a"><span class="ic wn">150</span><div class="tx"><b>${E(STAGES[i].name)} · BOSS: ${E(NM.enemy('vorthak_asc'))}</b>
        <small>${TR('Requires', 'Syarat')}: Lv ${DOM_GATE}, ${TR('3 Mythic/Ancient pieces worn', 'memakai 3 perlengkapan Mitis/Kuno')} (${ancientCount()}/3) · ${TR('Recommended', 'Rekomendasi')} Lv ${rc.lv} · ${TR('Power', 'Kekuatan')} ${big(rc.pow)} (${TR('you', 'kamu')} ${big(pw)})</small>
        <small class="${lk ? 'req' : 'rw'}">${lk ? E(lk) : TR('Three heads, three hearts, a fourth phase. First victory: Trinity Fang, Crown of Three Heads, Heart of the Calamity (Ancient).', 'Tiga kepala, tiga jantung, fase keempat. Kemenangan pertama: Taring Trinitas, Mahkota Tiga Kepala, Jantung Bencana (Kuno).')}</small></div><div class="acts">${B_('stage:' + i, lk ? t('locked') : TR('Enter', 'Masuk'), lk ? '' : 'pri', !!lk)}</div></li></ul>`;
      return panel('dragon', '20. ' + TR(DOMR.n, DOMR.idn), h); }
    const mech = R.mech ? TR(...X.MECH[R.mech]) : R.x2mech ? TR(...MECH2[R.x2mech]) : ''; let h = `<p class="hint">${mech ? TR('Hazard: ', 'Bahaya: ') + E(mech) + '. ' : ''}${TR('Monsters: ', 'Monster: ')}${E((LANG === 'id' ? R.nmi : R.nm).join(', '))}.</p><ul class="items wl">`;
    for (let m = 0; m < 11; m++) { const i = N0 + (r - 10) * 11 + m, st = STAGES[i], S = mg(i), lock = x2lock(i), rc = X2.recOf(i), kind = m === 10 ? 'BOSS' : m === 5 ? 'SUB BOSS' : TR('Guardian', 'Penjaga');
      h += `<li class="wr ${S.c ? 'on' : ''}" style="--rc:${S.c ? '#7ae07a' : m === 10 ? '#ff5a4a' : '#3a2e58'}"><span class="ic wn">${mapNo(i)}</span><div class="tx"><b>${E(st.name)} ${SAVE.best[i] ? `<i class="gr g${SAVE.best[i]}">${SAVE.best[i]}</i>` : ''}</b><small>${kind}: ${E(NM.enemy(st.boss))} · ${TR('Rec.', 'Rek.')} Lv ${rc.lv} · ${TR('Power', 'Kekuatan')} ${big(rc.pow)}</small><small class="${lock ? 'req' : 'rw'}">${lock ? E(lock) : S.c ? '✓ ' + TR('Cleared', 'Selesai') + (S.h ? ' · ✦' : '') : TR('First clear: ', 'Hadiah pertama: ') + fmt(Math.round(120 * st.rl * (1 + m * .1))) + ' gold' + (m === 10 ? ', ' + TR('Royal Egg, set piece', 'Telur Kerajaan, bagian set') : '')}</small></div><div class="acts">${B_('stage:' + i, lock ? t('locked') : TR('Play', 'Main'), lock ? '' : 'pri', !!lock)}</div></li>`; }
    return panel('flag_' + LANG, (r + 1) + '. ' + TR(R.n, R.idn), h + '</ul>'); }; }
/* the boss raid lists the new bosses too */
{ const rd0 = UI.S.wraid; UI.S.wraid = function () { let h = rd0.apply(this, arguments); let add = ''; for (let r = 10; r < 19; r++) for (const m of [5, 10]) { const i = N0 + (r - 10) * 11 + m; if (!mg(i).c) continue; const k = STAGES[i].boss;
      add += `<li class="wr" style="--rc:${m === 10 ? '#ff5a4a' : '#ffb040'}">${tile(ENEMY[k].dragon ? 'dragon' : 'bossskull')}<div class="tx"><b>${E(NM.enemy(k))}</b><small>${E(TR(REG[r].n, REG[r].idn))} · Map ${mapNo(i)} · HP ${big(ENEMY[k].hp)}</small></div><div class="acts">${B_('stage:' + i, TR('Fight', 'Lawan'), 'pri')}</div></li>`; }
    if (!add) return h; const k = h.indexOf('</ul>'); return k < 0 ? h : h.slice(0, k) + add + h.slice(k); }; }
/* ---------- menu entries ---------- */
{ const t0 = UI.S.title; UI.S.title = function () { let h = t0.apply(this, arguments); try {
      const n = XS().unread | 0, bell = `<button class="dsQb x2bell" data-a="go:x2inbox">${img('scroll')}<em>${E(TR('Inbox', 'Pesan'))}</em><i style="${n ? '' : 'display:none'}">${n > 9 ? '9+' : n}</i></button>`;
      h = h.replace('<nav class="dsQ">', '<nav class="dsQ">' + bell);
      h = h.replace('<nav class="dsDock">', `<nav class="dsDock"><button class="dsD" data-a="go:x2stat"><span class="di">${img('crown', 'pi')}</span><em>${E(TR('Status', 'Status'))}</em></button>`);
      const ai = `<button class="dsM x2aim" data-a="go:x2ai"><span class="mi">${img('twin', 'pi')}</span><span class="mt"><b>PVP VS AI</b><small>${E(TR('Easy to Impossible', 'Easy sampai Impossible'))}</small></span><i class="ch" aria-hidden="true"></i></button>`;
      const k = h.indexOf('</nav>', h.indexOf('<nav class="dsModes"')); if (h.indexOf('<nav class="dsModes"') >= 0 && k > 0) h = h.slice(0, k) + ai + h.slice(k);
      h = h.replace(/World maps (\d+)\/50/g, () => 'World maps ' + countMaps() + '/150').replace(/Peta dunia (\d+)\/50/g, () => 'Peta dunia ' + countMaps() + '/150');
    } catch (e) {} return h; }; }
{ const m0 = UI.S.dsmore; if (m0) UI.S.dsmore = function () { let h = m0.apply(this, arguments); const it = (a, k, n, d) => `<button class="dsMore" data-a="${a}"><span class="ic">${img(k, 'pi')}</span><span class="tx"><b>${E(n)}</b><small>${E(d)}</small></span></button>`;
    const add = it('go:x2stat', 'crown', TR('Character Status', 'Status Karakter'), TR('Stats, power, buffs', 'Statistik, kekuatan, buff')) + it('go:x2ai', 'twin', 'PVP VS AI', TR('Five difficulties', 'Lima tingkat kesulitan')) + it('go:x2tower', 'trophy', TR('Tower of Trials', 'Menara Ujian'), TR('Ten floors, three stars each', 'Sepuluh lantai, tiga bintang')) + it('go:x2inbox', 'scroll', TR('Inbox', 'Kotak Masuk'), TR('Every notification', 'Semua notifikasi'));
    h = h.replace('<div class="dsMoreG">', '<div class="dsMoreG">' + add).replace('50 maps in 10 regions', '150 maps in 20 regions').replace('50 map di 10 wilayah', '150 map di 20 wilayah'); return h; }; }
{ const map0 = UI.S.map; UI.S.map = function () { let h = map0.apply(this, arguments); h = h.replace('50 maps across 10 regions, each with its own monsters and boss.', '150 maps across 20 regions, each with its own monsters and boss.').replace('50 map di 10 wilayah, tiap wilayah punya monster dan boss sendiri.', '150 map di 20 wilayah, tiap wilayah punya monster dan boss sendiri.').replace(/>(\d+) \/ 50 map</, () => '>' + countMaps() + ' / 150 map<');
    const extra = `<div class="row">${B_('go:x2ai', img('twin', 'bi') + 'PVP VS AI')}${B_('go:x2tower', img('trophy', 'bi') + TR('Tower of Trials', 'Menara Ujian'))}${B_('go:x2stat', img('crown', 'bi') + 'Status')}</div>`; const k = h.lastIndexOf('</div>'); return k < 0 ? h + extra : h.slice(0, k) + extra + h.slice(k); }; }
{ const p0 = UI.S.pause; UI.S.pause = function (a) { const h = p0.apply(this, arguments); if (NET.on && NET.role === 'guest') return h; const k = h.lastIndexOf('</nav>'); return k < 0 ? h : h.slice(0, k) + B_('go:x2stat', TR('Status and items', 'Status dan item')) + h.slice(k); }; }
/* the result screen of map 50 leads into the new world */
{ const w0 = UI.S.win; UI.S.win = function (r) { let h = w0.apply(this, arguments); try { if (r && r.i === W0 + 49 && !x2lock(N0)) h = h.replace('<nav class="menu">', `<nav class="menu">${B_('stage:' + N0, TR('Enter the Deep World (map 51)', 'Masuk Dunia Dalam (map 51)'), 'pri')}`); } catch (e) {} return h; }; }


/* ---------------------------------------------------------------------
   15. CHARACTER DESIGN OVERHAUL
   Every character in this game is drawn by code on the puppet rig and
   baked into sprite sheets at load time, so the overhaul is done where the
   pixels are made: richer heads, layered armor, belts, pouches, quivers,
   capes, crests, talismans and chains on the rigs themselves. Animations,
   hitboxes, IDs, stats and ownership are untouched; every frame of every
   existing animation is re-baked with the new design.
   New classes for the Deep World: Mage, Masked Shaman, Ninja, Samurai,
   Ranger, each with its own silhouette, face, outfit and weapon.
   --------------------------------------------------------------------- */
const M3 = (b, h, s) => mat(b, h, s);
const at3 = (nx, ny, ts, tc) => (k, j) => [nx - ts * k + tc * j, ny + tc * k + ts * j];
const dot = (L, q, c) => L.set(Math.round(q[0]), Math.round(q[1]), c);
const seg = (L, a, b, c, t) => L.line(a[0], a[1], b[0], b[1], c, t || 1);
const chainFx = (f0, f1) => function () { if (f0) f0.apply(this, arguments); f1.apply(this, arguments); };

/* ---------- heroes: gear detail on the rig (identity, palettes and animations kept) ---------- */
const GOLD = H('#e0b23c'), GOLDL = H('#ffe08a'), STEEL = H('#9aa6ba'), STEELL = H('#e6eef8'), LEATH = M3('#5a3a22', '#7e5434', '#3a2414'), RED = H('#c8302c');
function heroDetail(ch, R, sw, ar) { if (!R || R.x2d) return R; R.x2d = 1;
  if (ch === 'sam') {
    /* reference sheet: black long coat with gold trim, red sash, gold-capped boots, a long red scarf that streams behind */
    if (!R.cape) R.cape = { len: 12, col: M3('#1c1828', '#2c2638', '#100c18') };
    const redS = M3('#d8342e', '#ff6a50', '#8a1c22'), redS2 = M3('#b02428', '#d8403a', '#701418');
    if (R.scarf && R.head) R.scarf = Object.assign({}, R.scarf, { onHead: 1, n: 8, sl: 3, cols: [redS, redS2], dx: R.head.ax - 4, dy: R.head.ay + 2, th: [4, 4, 3, 3, 2, 2, 1, 1] });
    R.m = Object.assign({}, R.m, { belt: M3('#b02428', '#d8403a', '#701418') });
    R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc);
      seg(L, at(3, 3), at(9, 3), GOLD, 1); dot(L, at(5, 3), GOLDL); dot(L, at(7, 1), GOLDL); dot(L, at(7, 0), GOLD);        /* gold trim down the coat front, buckle on the sash */
      dot(L, at(4, 1), H('#100c18')); dot(L, at(5, 1), H('#100c18')); dot(L, at(3, -1), H('#3a3448')); });   /* coat folds */
    const mFront = R.m;
    R.armFx = chainFx(R.armFx, (L, A, M) => { L.set(A[4] + (A[2] - A[4]) * .45, A[5] + (A[3] - A[5]) * .45, GOLD); L.set(A[4] + (A[2] - A[4]) * .2, A[5] + (A[3] - A[5]) * .2, GOLDL);
      if (M === mFront) { const x = Math.round(A[0]), y = Math.round(A[1]); for (let dy = -4; dy <= -1; dy++) for (let dx = -3; dx <= 3; dx++) if (!(dy === -4 && (dx < -2 || dx > 2))) L.set(x + dx, y + dy, dy === -4 ? H('#ff6a50') : (dx + dy) & 1 ? H('#b02428') : H('#d8342e')); L.set(x + 4, y - 2, GOLDL); L.set(x + 4, y - 1, GOLD); } });
    R.legFx = (L, x0, hy, kx, ky, fx, fy) => { L.set(kx + 1, ky, GOLD); L.set(fx + 1, fy - 1, GOLD); L.set(fx + 2, fy - 1, GOLDL); };   /* gold knee and boot caps */
    R.legT = 3; R.torsoW = 7; R.legGap = 2; }
  else if (ch === 'sya') {
    /* reference sheet: ivory and gold armor, white cloth panels, black thigh boots with gold cuffs, red-and-gold bracers, knee-long lavender hair, a big red bow */
    const hA = M3('#c8c0e6', '#ece8fa', '#8a80b4'), hB = M3('#a89ed0', '#c8c0e6', '#7068a0'), ivory = M3('#ece6f2', '#ffffff', '#b4aac6'), ivoryB = M3('#c0b6d0', '#ece6f2', '#8a80a0');
    const blk = M3('#221c2c', '#3a3248', '#120e18'), blkB = M3('#18141f', '#221c2c', '#0c0a12'), brace = M3('#8a2a2e', '#b8444a', '#561418'), braceB = M3('#641e22', '#8a2a2e', '#3e0e12');
    R.m = Object.assign({}, R.m, { fore: ivory, shin: blk, thigh: ivory, pauld: brace }); R.back = Object.assign({}, R.back, { fore: ivoryB, shin: blkB, thigh: ivoryB, pauld: braceB });
    if (!(ar && ar.col2)) { R.m.torso = ivory; R.back.torso = ivoryB; }
    if (R.scarf && R.scarf.cols) R.scarf = Object.assign({}, R.scarf, { n: 10, sl: 2.8, cols: [hA, hB, hA, hB, hA, hB, hA, hB, hA, hB], dx: 2, dy: 4, th: [3, 4, 4, 4, 3, 3, 3, 2, 2, 1] });
    R.wing = chainFx(R.wing, (L, sx, sy, P) => { const o = Math.sin(((P && P.sc) || 0) * .05) * 1.5; L.line(sx - 3, sy + 7, sx - 6 + o, sy + 15, ivoryB, 2); L.set(sx - 6 + o, sy + 16, GOLD); });   /* back cloth panel */
    R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc, P) => { const at = at3(nx, ny, ts, tc), o = Math.sin(((P && P.sc) || 0) * .05);
      dot(L, at(4, 0), GOLDL);                                                                                           /* gold filigree */
      seg(L, at(8, 2), [at(12, 3)[0] + o, at(12, 3)[1]], ivory, 2); dot(L, [at(12, 3)[0] + o, at(12, 3)[1] + 1], GOLD); });   /* front cloth panel */
    const mFrontS = R.m;
    R.armFx = (L, A, M) => { L.set(A[2], A[3], GOLD);
      if (M === mFrontS) { const x = Math.round(A[0]) + 1, y = Math.round(A[1]) - 3; for (let dx = -2; dx <= 2; dx++) L.set(x + dx, y - 1, dx === 0 ? GOLD : H('#7a1c22')); L.set(x, y - 2, GOLD); L.set(x - 1, y, GOLD); L.set(x + 1, y, GOLD); L.set(x, y + 1, GOLD); L.set(x, y, H('#e8283a')); L.set(x - 1, y - 1, GOLDL); } };   /* red collar, gold brooch with the red gem */
    R.legFx = (L, x0, hy, kx, ky, fx, fy) => { L.set(kx, ky, GOLD); L.set(kx + 1, ky, GOLDL); };   /* gold cuff where the white cloth meets the black boot */
    R.legT = 3; R.shinT = 3; R.torsoW = 6; R.footL = 4; }
  else if (ch === 'geral') {
    R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); dot(L, at(1, -1), STEEL); dot(L, at(1, 1), STEEL); dot(L, at(2, 0), STEELL); dot(L, at(7, 2), H('#ffb860')); });
    R.legFx = chainFx(R.legFx, (L, x0, hy, kx, ky) => { L.set(kx, ky, H('#eee2c6')); L.set(kx + 1, ky, H('#bba98a')); }); }
  return R; }
for (const ch of ['sam', 'sya', 'geral']) { const Hh = HERO[ch]; if (!Hh || !Hh.rig || Hh.rig.x2) continue; const r0 = Hh.rig; Hh.rig = function (sw, ar) { return heroDetail(ch, r0.apply(this, arguments), sw, ar); }; Hh.rig.x2 = 1; }
try { for (const ch in HKEY) delete HKEY[ch]; } catch (e) {}

/* ---------- monster heads: more pixels of identity ---------- */
Object.assign(HEADS, {
  goblin: { ax: 5, ay: 8, bmp: ['k....gGg...', 'kg..gGGGg..', 'kggggGGgggk', '.kgggggyegg', '..kgggggggG', '..kggwgwgg.', '...kgrrgg..', '....kgg....'], pal: { g: H('#6aa84a'), G: H('#98d868'), k: H('#3c6a34'), y: H('#ffe060'), e: H('#201418'), w: H('#fff6e0'), r: H('#8a2a2a') }, faces: { 3: [[7, 3, 'k'], [8, 3, 'k']] } },
  skull: { ax: 4, ay: 8, bmp: ['..rRRr..', '.rRRRRr.', '.wWWWWw.', '.wwwwwww', '.wweEwew', '.bwwwwww', '..bwewe.', '..bwwww.'], pal: { w: H('#e8e4d0'), W: H('#ffffff'), b: H('#a8a490'), e: H('#201820'), E: H('#ff3a2a'), r: H('#6a4a3a'), R: H('#8a6a4a') }, faces: {} },
  hood: { ax: 4, ay: 8, bmp: ['...cC...', '..cCCc..', '.cCCCCc.', 'cccssss.', 'ccsseses', 'ccbssss.', '.cbsmss.', '..bsss..'], pal: { c: H('#3a4a2a'), C: H('#5a6a3a'), s: H('#e8e4d0'), b: H('#a8a490'), e: H('#ff3a2a'), m: H('#201820') }, faces: {} },
  orc: { ax: 5, ay: 8, bmp: ['...mmmm....', '..qoOOOo...', '.qoOOOOoo..', '.qooroorroo', '.qoooooyoo.', '.qqoowoowo.', '..qoooooo..', '...qqooo...'], pal: { m: H('#3a2a2a'), o: H('#7a9a5a'), O: H('#a2c27a'), q: H('#4e6a40'), r: H('#c8322b'), w: H('#fff6e0'), y: H('#ffe060') }, faces: {} },
  knight: { ax: 4, ay: 9, bmp: ['.pp......', 'pPpp.aAa.', '.pp.aAAAa', '.paAAGAAAa', '.zaaaGaaaa', '.zaazrrrra', '.zaaaaaaAa', '.zzaaaaaa.', '..zzaaa...'], pal: { a: H('#4a4e68'), A: H('#8088a8'), z: H('#2a2c40'), r: H('#ff4a4a'), p: H('#8a3aa8'), P: H('#c070e0'), G: H('#e0b23c') }, faces: {} },
  assassin: { ax: 4, ay: 7, bmp: ['..vVVv...', '.vVVVVv..', 'vvVvvvvv.', 'vvrrrrrr.', 'vvmmmcmc.', '.vvmmmmm.', '..vvv....'], pal: { v: H('#3a3058'), V: H('#5c4e88'), m: H('#1a1428'), c: H('#7af0ff'), r: H('#b82a4a') }, faces: {} },
  demon: { ax: 5, ay: 9, bmp: ['k......k..', '.k....k...', '.kk..kk...', '..xfFFf...', '.xfFFFFf..', '.xfffyfyf.', '.xfffffff.', '..xfwwwf..', '...xfff...'], pal: { f: H('#d84a1c'), F: H('#ff9a3c'), x: H('#7a1c10'), k: H('#2a1418'), y: H('#fff08a'), w: H('#fff6e0') }, faces: {} } });

/* ---------- monster gear: each kind gets the pieces of its class ---------- */
const ENH = {
  goblin(R) { R.pauldron = 2; R.m.pauld = M3('#e8dcc0', '#ffffff', '#a8a080'); R.back.pauld = M3('#b8ac90', '#e8dcc0', '#7a7058');
    R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); for (const j of [-1, 0, 1]) dot(L, at(1, j), H('#fff6e0')); dot(L, at(1, 0), H('#c8322b')); seg(L, at(5, -2), at(6, 2), H('#3a2414'), 1); dot(L, at(6, 1), H('#c8a040')); }); },
  skeleton(R) { R.cape = { len: 7, col: M3('#7a2a2a', '#a83a3a', '#4a1414') };
    R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(1, -2), at(5, 2), M3('#7a2a2a', '#a83a3a', '#4a1414'), 1); }); },
  archer(R) { R.cape = { len: 9, col: M3('#2e4a22', '#4a6a32', '#1a2a12') };
    R.wing = chainFx(R.wing, (L, sx, sy) => { L.line(sx - 3, sy - 1, sx - 6, sy + 10, H('#6a4428'), 2); for (let k = 0; k < 3; k++) { L.set(sx - 2 + k, sy - 3, H('#e8e4d0')); L.set(sx - 2 + k, sy - 4, k === 1 ? H('#c8322b') : H('#ffffff')); } });
    R.m.torso = M3('#5a4a3a', '#7e6a52', '#3a2e24'); R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(1, 2), at(6, -2), H('#3a2414'), 1); dot(L, at(5, 0), H('#c8a040')); }); },
  orc(R) { R.armFx = chainFx(R.armFx, (L, A) => { L.set(A[0], A[1] - 3, H('#e8dcc0')); L.set(A[0] - 1, A[1] - 4, H('#ffffff')); L.set(A[0] + 2, A[1] - 3, H('#e8dcc0')); });
    R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(7, -3), at(7, 3), H('#2a1a14'), 2); dot(L, at(7, 0), H('#e8dcc0')); dot(L, at(7, 1), H('#e8dcc0')); dot(L, at(3, 1), H('#c8322b')); dot(L, at(4, 2), H('#c8322b')); }); },
  knight(R) { R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(1, -2), at(1, 2), H('#e0b23c'), 1); dot(L, at(3, 0), H('#e0b23c')); dot(L, at(4, -1), H('#e0b23c')); dot(L, at(4, 1), H('#e0b23c')); dot(L, at(5, 0), H('#c070e0')); seg(L, at(6, -2), at(6, 2), H('#2a2c40'), 1); }); },
  assassin(R) { R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); for (let j = -1; j <= 1; j++) dot(L, at(5, j), H('#c8d0e0')); seg(L, at(2, -2), at(5, 1), H('#1a1428'), 1); });
    R.armFx = chainFx(R.armFx, (L, A) => { L.set(A[2], A[3], H('#e8e4d0')); L.set(A[4] + (A[2] - A[4]) * .4, A[5] + (A[3] - A[5]) * .4, H('#e8e4d0')); }); },
  guard(R) { R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); dot(L, at(2, 0), H('#ff5a2a')); seg(L, at(3, -2), at(5, 0), H('#7a5e20'), 1); seg(L, at(5, 0), at(3, 2), H('#7a5e20'), 1); }); },
  demon(R) { R.torsoFx = chainFx(R.torsoFx, (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); dot(L, at(2, 0), H('#fff08a')); seg(L, at(3, -2), at(3, 2), H('#4a1010'), 1); }); },
  icemon(R) { R.armFx = chainFx(R.armFx, (L, A) => { L.line(A[0], A[1] - 1, A[0] - 1, A[1] - 6, H('#e0f6ff'), 1); L.line(A[0] + 2, A[1] - 1, A[0] + 3, A[1] - 4, H('#9af6ff'), 1); }); } };
for (const k in ENH) { const f0 = HUM[k]; if (!f0) continue; HUM[k] = function () { const o = f0.apply(this, arguments); try { o.R = Object.assign({}, o.R, { m: Object.assign({}, o.R.m), back: Object.assign({}, o.R.back) }); ENH[k](o.R); } catch (e) { console.error('[X2] art', k, e); } return o; }; }

/* ---------- five new classes for the Deep World ---------- */
const robe = cols => (L, hx, hy, P) => { for (let i = 0; i < 9; i++) { const w = 2.5 + i * .35, o = Math.sin(i * .7 + (P.sc || 0) * .08) * 1.2; L.line(hx - w + o, hy + i - 1, hx + w + o, hy + i - 1, cols[i < 3 ? 0 : i < 7 ? 1 : 2], 1); if (i === 8) for (let x = -w; x <= w; x += 2) L.set(hx + x + o, hy + i, cols[2]); } };
function mageRig(c) { const hood = M3(c.hood, c.hoodL, c.hoodD), robeA = M3(c.robe, c.robeL, c.robeD), robeB = M3(c.robe2, c.robe, c.robeD), trim = H(c.trim);
  return hum({ noLegs: 1, torso: 7, torsoW: 5, uarm: 4, farm: 5, pauldron: 3,
    head: { ax: 4, ay: 8, bmp: ['...hH...', '..hHHh..', '.hHHHHh.', 'hhhssss.', 'hhseesee', 'hhssssss', '.hbssms.', '..bsss..'], pal: { h: hood, H: H(c.hoodL), s: H('#e8c0a0'), b: H('#b88a68'), e: H(c.eye), m: H('#a05a4a') }, faces: {} },
    wisp: robe([robeA, robeB, H(c.robeD)]), m: { sleeve: robeA, fore: robeB, hand: H('#e8c0a0'), pauld: M3(c.trim, '#ffffff', c.robeD), torso: robeA },
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(1, 0), at(7, 0), trim, 1); dot(L, at(3, 0), H(c.gem)); dot(L, at(3, 1), H('#ffffff')); dot(L, at(6, -2), trim); dot(L, at(6, 2), trim); },
    w1: { kind: 'staff', len: 16, orb: 2, blade: H(c.gem), edge: H('#ffffff'), grip: H('#5a3a22') }, base: { t: 6, a1: [40, 40], a2: [30, 60], y: 6, l1: [0, 0], l2: [0, 0], sc: 0 } }); }
function maskedRig(c) { const robeA = M3(c.robe, c.robeL, c.robeD), band = M3(c.band, c.bandL, c.bandD);
  return hum({ noLegs: 1, torso: 8, torsoW: 6, uarm: 4, farm: 5, pauldron: 4,
    head: { ax: 5, ay: 10, bmp: ['h........h', 'hh......hh', '.hH....Hh.', '..wWWWWw..', '.wWWWWWWw.', '.wweWWeWw.', '.wwWWWWww.', '..wwKwKw..', '..bwwwwb..', '...bbbb...'], pal: { h: H(c.horn), H: H('#e8dcc0'), w: H('#d8d0c0'), W: H('#fff6e8'), e: H(c.eye), K: H('#1a1014'), b: band }, faces: {} },
    wisp: robe([band, robeA, H(c.robeD)]), m: { sleeve: robeA, fore: band, hand: H('#3a2a2a'), pauld: band, torso: robeA },
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); for (let k = 1; k <= 6; k += 2) seg(L, at(k, -3), at(k, 3), band, 1);
      for (let k = 0; k < 4; k++) dot(L, at(2 + k, -2 + (k & 1)), H('#c8c8d0')); dot(L, at(5, 1), H(c.charm)); dot(L, at(6, 1), H('#ffffff')); dot(L, at(4, 2), H(c.charm)); },
    wing: (L, sx, sy) => { L.line(sx + 2, sy - 8, sx - 6, sy + 14, H('#5a4030'), 1); for (let k = 0; k < 3; k++) L.set(sx + 3 + k, sy - 9 - k, H(c.ribbon)); L.set(sx - 2, sy + 2, H(c.ribbon)); L.set(sx - 3, sy + 3, H(c.ribbon)); },
    w1: { kind: 'staff', len: 17, orb: 2, blade: H(c.eye), edge: H('#ffffff'), grip: H('#3a2a22') }, base: { t: 8, a1: [40, 40], a2: [30, 60], y: 6, l1: [0, 0], l2: [0, 0], sc: 0 } }); }
function ninjaRig(c) { const gi = M3(c.gi, c.giL, c.giD), giB = M3(c.giD, c.gi, '#0a0a14'), wrap = M3('#e8e0d0', '#ffffff', '#a8a090');
  return hum({ thigh: 4, shin: 5, torso: 6, torsoW: 4, legGap: 1, head: { ax: 4, ay: 8, bmp: ['..hHHh...', '.hHHHHhh.', 'hhHHhhhh.', 'hgggggg..', 'hgsseses.', '.gssssss.', '.gggggg..', '..ggg....'], pal: { h: H(c.hair), H: H(c.hairL), g: gi, s: H('#e8c0a0'), e: H('#201420') }, faces: {} },
    m: { sleeve: gi, fore: wrap, hand: H('#2a2030'), thigh: giB, shin: wrap, boot: H('#120e1e'), torso: gi, belt: M3(c.scarf, c.scarfL, c.scarfD) }, scarf: { n: 5, sl: 3, cols: [M3(c.scarf, c.scarfL, c.scarfD)], dx: -1, dy: 0 },
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(1, -1), at(5, 2), giB, 1); seg(L, at(6, -2), at(6, 2), M3(c.scarf, c.scarfL, c.scarfD), 1); dot(L, at(6, -2), H('#c8d0e0')); },
    wing: (L, sx, sy) => { L.line(sx - 5, sy + 10, sx + 6, sy - 4, H('#1a1224'), 1); L.set(sx + 6, sy - 4, H('#e0b23c')); },
    w1: { kind: 'sword', len: 11, wide: 1, blade: H('#e8f0ff'), edge: H('#ffffff'), guard: H('#e0b23c'), grip: H('#1a1224'), gw: 1, gl: 3 }, base: { t: 16, a1: [30, 70], a2: [-40, 50], l1: [28, 22], l2: [-22, 16], w: 130, sc: -40 } }); }
function samuraiRig(c) { const pl = M3(c.plate, c.plateL, c.plateD), cl = M3(c.cloth, c.clothL, c.clothD), lac = H(c.lace);
  return hum({ torso: 7, torsoW: 6, armT: 2, legT: 2, pauldron: 5, hipW: 6,
    head: { ax: 5, ay: 10, bmp: ['G.......G.', 'GG.....GG.', '.GG.k.GG..', '..ppPPpp..', '.pPPPPPPp.', 'ppppppppp.', 'pmmmmmmmp.', '.mmemmemm.', '.mmmmmmmm.', '..mmmmm...'], pal: { G: H(c.crest), p: pl, P: H(c.plateL), k: H('#ffffff'), m: H('#2a1a1a'), e: H(c.eye) }, faces: {} },
    m: { sleeve: cl, fore: pl, hand: H('#2a1a1a'), pauld: pl, thigh: cl, shin: pl, boot: H('#1c1414'), torso: pl, belt: M3(c.cloth, c.clothL, c.clothD) },
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); for (let k = 2; k <= 6; k += 2) seg(L, at(k, -3), at(k, 3), lac, 1); dot(L, at(1, 0), H(c.crest)); seg(L, at(7, -3), at(9, -4), pl, 1); seg(L, at(7, 3), at(9, 4), pl, 1); },
    armFx: (L, A) => { L.set(A[0], A[1] + 2, lac); L.set(A[0] + 1, A[1] + 3, lac); },
    w1: { kind: 'sword', len: 15, wide: 1, blade: H('#e0e8f4'), edge: H('#ffffff'), guard: H(c.crest), grip: H('#2a1a1a'), gw: 2, gl: 4, pommel: H(c.crest) }, base: { t: 4, a1: [40, 62], a2: [36, 50], l1: [18, 12], l2: [-14, 10], w: 150, sc: -18 } }); }
function rangerRig(c) { const lt = M3(c.leather, c.leatherL, c.leatherD), cl = M3(c.cloak, c.cloakL, c.cloakD);
  return hum({ torsoW: 4, armT: 2, legT: 2, footL: 3, head: { ax: 4, ay: 9, bmp: ['......F.', '..cCCcF.', '.cCCCCc.', 'ccccccccc', '.hhsssss.', '.hsseses.', '.hssssss.', '..hsmss..', '...sss...'], pal: { c: cl, C: H(c.cloakL), F: H(c.feather), h: H(c.hair), s: H('#e0b088'), e: H('#201420'), m: H('#8a4a3a') }, faces: {} },
    cape: { len: 10, col: cl }, m: { sleeve: lt, fore: lt, hand: H('#4a3020'), thigh: M3('#4a4038', '#6a5e52', '#2a241e'), shin: lt, boot: H('#2a1c14'), torso: lt, belt: M3('#3a2414') },
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = at3(nx, ny, ts, tc); seg(L, at(1, 2), at(6, -2), H('#3a2414'), 1); dot(L, at(3, 0), H('#c8a040')); dot(L, at(6, 2), H('#7a5a3a')); },
    wing: (L, sx, sy) => { L.line(sx - 3, sy - 1, sx - 6, sy + 11, H('#6a4428'), 2); for (let k = 0; k < 4; k++) { L.set(sx - 3 + k, sy - 3, H('#e8e4d0')); L.set(sx - 3 + k, sy - 4, H(c.feather)); } },
    w1: { kind: 'bow', len: 13, blade: H(c.bow), edge: H('#e8e4d0') }, base: { t: 2, a1: [70, 20], a2: [10, 30], l1: [14, 8], l2: [-12, 8], w: 90 } }); }
/* region palettes for the new classes (no hue shift: they are designed per region) */
const RP = {
  10: { mage: null, masked: null, ninja: null, samurai: null, ranger: { leather: '#5a4a30', leatherL: '#7e6a46', leatherD: '#3a2e1c', cloak: '#2a3a1e', cloakL: '#3e5a2a', cloakD: '#16200e', feather: '#8ae04a', hair: '#3a2a1a', bow: '#5a3a22' } },
  11: { masked: { robe: '#2a1e3a', robeL: '#40305a', robeD: '#140e20', band: '#3a6a6a', bandL: '#5a9a9a', bandD: '#1e3a3a', horn: '#6a5a4a', eye: '#c060ff', charm: '#ffd060', ribbon: '#c8302c' }, ninja: { gi: '#2a2238', giL: '#40345a', giD: '#140e20', hair: '#1a1424', hairL: '#3a2e48', scarf: '#6a2a8a', scarfL: '#9a4ac0', scarfD: '#3a1048' }, samurai: { plate: '#3a3448', plateL: '#5e5476', plateD: '#1e1a28', cloth: '#5a1a3a', clothL: '#8a2a5a', clothD: '#2e0a1e', lace: '#c060ff', crest: '#c8a040', eye: '#ff4a8a' } },
  12: { ranger: { leather: '#3a4a5a', leatherL: '#5a6e82', leatherD: '#1e2834', cloak: '#c8d8e8', cloakL: '#ffffff', cloakD: '#7a90a8', feather: '#6ad0ff', hair: '#e8f0ff', bow: '#8ab8e0' } },
  13: { samurai: { plate: '#5a2a18', plateL: '#8a4426', plateD: '#2e140a', cloth: '#2a1a16', clothL: '#40281e', clothD: '#140a08', lace: '#ff8a30', crest: '#ffb040', eye: '#ffd060' } },
  14: { mage: { hood: '#6a1a1a', hoodL: '#9a2a2a', hoodD: '#3a0a0a', robe: '#8a2222', robeL: '#b83a2a', robeD: '#3a0a0a', robe2: '#5a1414', trim: '#e0b23c', gem: '#ff6a2a', eye: '#ffd060' }, ninja: { gi: '#5a1a14', giL: '#8a2a1e', giD: '#2e0a08', hair: '#1a1010', hairL: '#3a2020', scarf: '#e0b23c', scarfL: '#ffe08a', scarfD: '#8a6a1a' }, samurai: { plate: '#a82228', plateL: '#d8463a', plateD: '#5a0a10', cloth: '#1e1a2a', clothL: '#2e2a3c', clothD: '#100c18', lace: '#e0b23c', crest: '#ffd060', eye: '#ffd060' } },
  15: { mage: { hood: '#1a4a6a', hoodL: '#2a7a9a', hoodD: '#0a2438', robe: '#1e5a7a', robeL: '#3a8aaa', robeD: '#0a2a3e', robe2: '#144a64', trim: '#7affd0', gem: '#5ac8ff', eye: '#7affd0' }, ninja: { gi: '#143a4a', giL: '#2a5a6e', giD: '#081e28', hair: '#0e2a34', hairL: '#2a4a58', scarf: '#2ac8c0', scarfL: '#7affe8', scarfD: '#0e6a64' } },
  16: { ninja: { gi: '#2a0a10', giL: '#4a141e', giD: '#140408', hair: '#100608', hairL: '#2a1014', scarf: '#ff2a3a', scarfL: '#ff7a7a', scarfD: '#8a0a14' }, samurai: { plate: '#2a0a10', plateL: '#4c1420', plateD: '#120406', cloth: '#6a0a1a', clothL: '#a8182a', clothD: '#30040a', lace: '#ff5a2a', crest: '#ff3a2a', eye: '#ff3a2a' } },
  17: { ninja: { gi: '#e8dcc0', giL: '#ffffff', giD: '#a8987a', hair: '#e0b23c', hairL: '#ffe08a', scarf: '#ff8a30', scarfL: '#ffc070', scarfD: '#a84a10' }, ranger: { leather: '#c8a060', leatherL: '#f0cc88', leatherD: '#7a5a28', cloak: '#f0e8d0', cloakL: '#ffffff', cloakD: '#a89870', feather: '#ffd060', hair: '#ffe08a', bow: '#e0b23c' } },
  18: { masked: { robe: '#1a1028', robeL: '#2e1c48', robeD: '#0a0612', band: '#2a8a8a', bandL: '#5ac8c0', bandD: '#124a4a', horn: '#4a3a5a', eye: '#ff2a6a', charm: '#c060ff', ribbon: '#ff2a6a' }, ninja: { gi: '#1a1230', giL: '#2e2250', giD: '#0a0618', hair: '#e0d0ff', hairL: '#ffffff', scarf: '#c060ff', scarfL: '#e0a0ff', scarfD: '#5a2a8a' }, samurai: { plate: '#1a1230', plateL: '#34285a', plateD: '#0a0618', cloth: '#3a1a5a', clothL: '#5a2a8a', clothD: '#1a0a2a', lace: '#ff2a6a', crest: '#c060ff', eye: '#ff2a6a' } },
  19: { mage: { hood: '#1a0a2a', hoodL: '#3a1a5a', hoodD: '#0a0414', robe: '#2a0a3a', robeL: '#4a1a5a', robeD: '#10041a', robe2: '#1a0628', trim: '#6ad0ff', gem: '#6ad0ff', eye: '#6ad0ff' }, samurai: { plate: '#2a0a14', plateL: '#4c1426', plateD: '#120408', cloth: '#14101c', clothL: '#2a2034', clothD: '#08060c', lace: '#ff4a6a', crest: '#ff4a6a', eye: '#ff4a6a' } } };
const CLS = { mage: [mageRig, 'demon'], masked: [maskedRig, 'demon'], ninja: [ninjaRig, 'assassin'], samurai: [samuraiRig, 'knight'], ranger: [rangerRig, 'archer'] };
for (const r in RP) for (const cls in RP[r]) { const P = RP[r][cls]; if (!P) continue; const [rig, animOf] = CLS[cls], key = 'x2' + cls + r;
  HUM[key] = () => { const A = HUM[animOf]().A; return { R: rig(P), A }; }; }
/* which monsters of the new regions wear the new designs */
const USE = { 'w11_demon': 'masked', 'w18_demon': 'masked', 'w14_demon': 'mage', 'w15_demon': 'mage', 'x2_vkseer': 'mage', 'w11_assassin': 'ninja', 'w14_assassin': 'ninja', 'w15_assassin': 'ninja', 'w16_assassin': 'ninja', 'w17_assassin': 'ninja', 'w18_assassin': 'ninja',
  'w11_knight': 'samurai', 'w13_knight': 'samurai', 'w14_knight': 'samurai', 'w16_knight': 'samurai', 'w18_knight': 'samurai', 'x2_vkguard': 'samurai', 'w10_archer': 'ranger', 'w12_archer': 'ranger', 'w17_archer': 'ranger' };
for (const k in USE) { const r = k.startsWith('x2_vk') ? 19 : +k.slice(1, 3), key = 'x2' + USE[k] + r; if (!HUM[key]) continue; for (const id of [k, k + '_c']) if (ENEMY[id]) ENEMY[id].art = key; }
X2.CLS = Object.keys(CLS); X2.artKeys = Object.keys(HUM).filter(k => k.startsWith('x2'));

/* ---------- bosses: presence. A dark aura and a ground shadow under every boss, a larger silhouette for region bosses ---------- */
{ const dr0 = Enemy.prototype.draw; Enemy.prototype.draw = function (c) { const f = this.c, big = f.boss && !f.dragon && !f.vk && this.st !== 'dead';
    if (big && (SAVE.set.q | 0) > 0) { const g = SPR.glow && (SPR.glow.red || SPR.glow.violet); c.save(); c.globalAlpha = .45; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(Math.round(this.x), Math.round(this.y), (this.w || 20) * .9, 3, 0, 0, TAU); c.fill();
      if (g && g.l) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .18 + .06 * Math.sin(G.time * .07); c.drawImage(g.l, Math.round(this.x - g.l.ax), Math.round(this.y - (this.h || 30) * .55 - g.l.ay)); } c.restore(); }
    if (big && f.wfinal && f.x2) { const s = 1.14; c.save(); c.translate(this.x, this.y); c.scale(s, s); c.translate(-this.x, -this.y); try { return dr0.call(this, c); } finally { c.restore(); } }
    return dr0.call(this, c); }; }


/* ---------- hero effects: signature aura and energy on skills and ultimates, sparks on every swing ----------
   Drawn with the particles and glow sprites the game already has; counts follow the graphics preset. */
const HFX = { sam: { pal: 'red', glow: 'red', ring: 'fire' }, sya: { pal: 'dark', glow: 'violet', ring: 'dark' }, geral: { pal: 'blue', glow: 'violet', ring: 'ice' } };
function heroFxTick(p) { const q = SAVE.set.q | 0, F = HFX[p.ch]; if (q < 1 || !F || !p.alive) return; const t = G.time, pal = PC[F.pal];
  if (p.st === 'ult') { if (t % (q > 1 ? 1 : 2) === 0) pt(p.x + rnd(-16, 16), p.y - rnd(0, 8), rnd(-.3, .3), rnd(-2.6, -1), rndi(14, 24), pal, chance(.4) ? 2 : 1, -.02, 1); if (p.t % 14 === 1) ring(p.x, p.y - 12, F.ring); }
  else if (p.st === 'spc') { if (t % 2 === 0) pt(p.x + rnd(-10, 10), p.y - rnd(2, 24), rnd(-.4, .4), rnd(-1.2, -.3), rndi(10, 18), pal, 1, -.01, 1); }
  else if (p.st === 'atk' && p.ca && p.ca.act && p.t === p.ca.act[0] && !p.ca.plunge) { const n = p.ca.fin || p.ca.heavy ? 5 : 2; for (let i = 0; i < n; i++) pt(p.x + p.face * rnd(10, 26), p.y - rnd(8, 22), p.face * rnd(.6, 2.2), rnd(-1.2, .4), rndi(8, 14), pal, 1, .04, 1); }
  else if (q > 1 && p.st === 'free' && p.ult >= 100 && t % 9 === 0) pt(p.x + rnd(-8, 8), p.y - rnd(0, 20), 0, rnd(-.7, -.3), 18, pal, 1, -.005, 1); }
{ const pd0 = Player.prototype.draw; Player.prototype.draw = function (c) { const F = HFX[this.ch];
    if (F && (SAVE.set.q | 0) > 0 && this.alive && (this.st === 'ult' || this.st === 'spc' || (this.ult >= 100 && (SAVE.set.q | 0) > 1))) { const g = SPR.glow && SPR.glow[F.glow]; if (g && g.m) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (this.st === 'ult' ? .55 : this.st === 'spc' ? .4 : .18) + Math.sin(G.time * .2) * .08; const s = this.st === 'ult' && g.l ? g.l : g.m; c.drawImage(s, Math.round(this.x - s.ax), Math.round(this.y - 14 - s.ay)); c.restore(); } }
    return pd0.call(this, c); }; }
X2.heroFxTick = heroFxTick;


/* ---------------------------------------------------------------------
   14. PERFORMANCE GUARDS (3 GB / 4 GB phones)
   - only a limited number of monsters may be awake at once (by preset);
     the rest wait idle until a slot frees, so big maps never flood the CPU
   - everything new is built on demand: 150 maps are 150 small data entries,
     the art of a map is baked only when that map loads (and dropped after)
   - a phone that cannot hold 28 FPS on Medium/High is offered Low once
   --------------------------------------------------------------------- */
const capAwake = () => { const q = SAVE.set.q | 0; return q <= 0 ? 7 : q === 1 ? 10 : 14; };
{ const up0 = Enemy.prototype.update; const nearHero = e => { const r = (e.c.aggro || G.VW * .55) + 64; for (const p of G.players) if (p.alive && Math.abs(p.x - e.x) < r && Math.abs(p.y - e.y) < 150) return true; return false; };
  Enemy.prototype.update = function () { if (!this.act && !this.c.boss && !this.c.dragon && !this.inArena && G.x2awake >= capAwake() && !nearHero(this)) { this.anim('idle'); this.vx *= .8; return; } return up0.apply(this, arguments); }; }
X2.perf = { low: 0, t: 0, asked: 0 };
function perfTick() { let n = 0; const x0 = G.cam.x - G.VW, x1 = G.cam.x + G.VW * 2; for (const e of G.enemies) if (e.act && e.st !== 'dead' && !e.gone && e.x > x0 && e.x < x1) n++; G.x2awake = n;
  if (G.time % 60 === 0 && G.state === 'play' && typeof RB.fps === 'number' && RB.fps > 0) { const P = X2.perf; if (RB.fps < 28 && (SAVE.set.q | 0) > 0) P.low++; else P.low = Math.max(0, P.low - 1);
    if (P.low >= 12 && !P.asked && !SAVE.set.x2perfAsk) { P.asked = 1; SAVE.set.x2perfAsk = 1; save(); note('info', TR('Low frame rate', 'Frame rate rendah'), TR('Switch to the Low graphics preset in Settings for a smoother game.', 'Pindah ke preset grafis Rendah di Pengaturan agar lebih lancar.'), 'gear'); } } }

/* ---------- per-frame hooks: one wrapper each, errors reported once ---------- */
{ const s0 = window.step; window.step = function () { try { if (X2.ai.on) aiTick(); } catch (e) { if (!X2.aerr) { X2.aerr = 1; console.error('[X2] ai', e); } }
    s0.apply(this, arguments);
    try { if (G.lvl && G.state === 'play') { try { perfTick(); } catch (e) { G.x2awake = 0; } traitTick(); mechTick2(G.lvl); for (const p of G.players) { staffTick(p); heroFxTick(p); } if (G.time % 300 === 0) { X2.syncCnt(); X2.qWatch(); } } } catch (e) { if (!X2.serr) { X2.serr = 1; console.error('[X2] step', e); } } }; }
{ const dw0 = window.drawWorld; window.drawWorld = function (c) { dw0.apply(this, arguments); try { X2.eliteDraw(c); } catch (e) {} }; }
/* boss bars of the new bosses show RAGE once they enrage */
{ const bb0 = window.drawBossBar; window.drawBossBar = function (c, b, VW, VH) { bb0.apply(this, arguments); try { if (b && b._x2 && b._x2.rage && !(b.c && b.c.vk)) { const y = UI.isTouch ? 52 : VH - 30; txt(c, TR('ENRAGED', 'MENGAMUK'), VW / 2, y, (G.time >> 3) & 1 ? '#ff4a4a' : '#ffb04a', 1, 1); } } catch (e) {} }; }

/* ---------- styles: same frames and palette as the rest of the UI ---------- */
const CSS = `.x2top{display:flex;gap:14px;align-items:center;margin:4px 0 10px}.x2top img{width:74px;height:74px;object-fit:cover;object-position:top;border:2px solid #c8922a;border-radius:10px;background:#1a0e14}
.x2top>div{flex:1;min-width:0}.x2lv{font-size:1.4em;color:#ffe27a;margin-right:8px}.x2name{color:#c8b8a8;letter-spacing:.12em;font-size:.8em}
.x2xp{height:8px;background:#1a1224;border:1px solid #6b4d26;border-radius:5px;overflow:hidden;margin:6px 0 3px}.x2xp i{display:block;height:100%;background:linear-gradient(90deg,#c8322b,#ffb040)}
.x2pow{margin-top:5px;color:#c8b8a8;font-size:.8em;letter-spacing:.08em}.x2pow b{color:#ff8a4a;font-size:1.3em;margin-left:6px}
.x2grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:6px 0 10px}.x2s{background:rgba(20,10,16,.7);border:1px solid #4a3020;border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;min-width:0}
.x2s small{color:#a89888;font-size:.7em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.x2s b{color:#f6e2b8;font-size:1em}.x2s em{color:#ffb040;font-size:.68em;font-style:normal}
.x2h{margin:10px 0 4px;color:#ffd060;font-size:.85em;letter-spacing:.1em;text-transform:uppercase}
.x2r{font-style:normal;color:var(--c);border:1px solid var(--c);border-radius:4px;padding:0 4px;font-size:.7em;margin-left:4px;white-space:nowrap}
.x2st{color:#ffd060;letter-spacing:2px;margin-left:6px}.x2ail .mc{border-left:3px solid var(--c)}
.x2aib{color:var(--c);letter-spacing:.12em;font-size:.8em;margin:2px 0 6px}.x2aib b{color:var(--c)}
.dsM.x2aim .mi img{filter:drop-shadow(0 0 4px #ff3a2a)}
.x2bell{position:relative}.x2bell i{position:absolute;top:0;right:2px;min-width:15px;height:15px;border-radius:8px;background:#e8253a;color:#fff;font-style:normal;font-size:10px;line-height:15px;text-align:center;padding:0 3px}
.x2w dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:8px 0}.x2w dt{color:#a89888}.x2w dd{margin:0;color:#f6e2b8}.x2w dd.ok{color:#7ae07a}.x2w dd.no{color:#ff6a5a}
@media (max-width:640px){.x2grid{grid-template-columns:repeat(3,minmax(0,1fr))}}`;
{ const st = document.createElement('style'); st.id = 'ds-x2-css'; st.textContent = CSS; document.head.appendChild(st); }

/* ---------- start ---------- */
try { XS(); X2.bridge(); X2.syncCnt(); } catch (e) { console.error('[X2] init', e); }
setInterval(() => { try { X2.admWatch(); } catch (e) {} }, 8000);
X2.ready = true;
console.log('[X2] Grinding & Overhaul loaded:', NNEW + 51, 'maps,', Object.keys(GEAR).filter(k => GEAR[k].x2).length, 'new items,', AIL.length, 'AI levels,', TW.length, 'tower floors');
})();

