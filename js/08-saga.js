/* ---------- 00-head.js ---------- */
/* =====================================================================
   DRAGON SLAYER | REBIRTH OF THE THREE-HEADED DRAGON  (Babak Kedua)
   A second saga that continues THE LAST TEAR across the 50 world maps:
   10 chapters (one per region), an opening cinematic, lore in every map,
   choices that decide which of the ten Dawn Stakes still stand, reputation,
   companions, new weapons and armor, world events, a hidden dungeon, a secret
   boss, and VORTHAK, THE ABYSSAL KING: a three-headed dragon with three lives.

   Loaded after the game, the story engine, 1 VS 1, the netcode and the world update.
   Like those modules it only wraps existing functions and adds data. No old stage,
   map, save field, login or database path is removed or renamed.
   All new progress lives under SAVE.rb (plus story flags named rb_*), so old saves
   load unchanged and the existing local and cloud save carry it without migration.
   ===================================================================== */
(function () {
'use strict';
if (typeof MWU === 'undefined' || !MWU.X || !MWU.X.REG || typeof STORYX === 'undefined' || !STORYX.VN || !window.STORY_DATA || typeof STORY === 'undefined') { console.warn('[RB] required modules not found; the saga was not loaded'); return; }
const X = MWU.X, SX = STORYX, D = window.STORY_DATA, VN = SX.VN, TR = X.TR, REG = X.REG, W0 = X.W0, LOBBY = X.LOBBY;
const ABYSS = 62, CRYPT = 63, TOMB = 64;                 /* new stage indexes (10..59 world maps, 60 lobby, 61 hall stay as they are) */
const RB = window.RB = { v: 1, ui: {}, hz: [], obj: [], evt: null };
const H = hex, now = () => performance.now();

/* ---------- save ---------- */
function RS() { let r = SAVE.rb; if (!r || typeof r !== 'object' || Array.isArray(r)) r = SAVE.rb = {};
  if (!r.v) r.v = 1;
  for (const k of ['st', 'rep', 'mon', 'ch', 'cmp', 'talk', 'j', 'ends', 'ev', 'key']) if (!r[k] || typeof r[k] !== 'object' || Array.isArray(r[k])) r[k] = {};
  r.comp = r.comp || ''; r.tier = r.tier | 0; r.end = r.end || '';
  return r; }
const SS = () => SX.S();
const flag = k => !!SS().flags[k];
const setFlag = (k, v) => { if (v) SS().flags[k] = 1; else delete SS().flags[k]; };
const cnt = (k, v) => { const w = X.WS(); if (v !== undefined) w.cnt[k] = v; return w.cnt[k] | 0; };
const chDone = r => !!RS().ch[r];
const chCount = () => { let n = 0; for (let r = 0; r < 10; r++) if (chDone(r)) n++; return n; };
const sagaOn = () => flag('rb_go') || !!SS().end;
const chOpen = r => sagaOn() && (r === 0 || chDone(r - 1));
const stakeOf = r => RS().st[r] || '';
const heldCount = () => { let n = 0; for (let r = 0; r < 10; r++) if (stakeOf(r) === 'h') n++; return n; };
const loreIds = () => Object.keys(D.lore).filter(k => k.startsWith('rb_'));
const loreCount = () => { const s = SS().lore; let n = 0; for (const k of loreIds()) if (s[k]) n++; return n; };
const note = (kind, t, s, ic) => { try { UI.note(kind, { t, s, ic: ic || 'scroll' }); } catch (e) {} };
const save = () => { try { saveGame(); } catch (e) {} };
RB.RS = RS; RB.flag = flag; RB.heldCount = heldCount; RB.chDone = chDone; RB.sagaOn = sagaOn;

/* ---------- reputation ---------- */
const REP = { guard: ['Pact Guardians', 'Penjaga Perjanjian', '#8ab0d8'], naga: ['Dragonkin', 'Kaum Naga', '#bfe8ff'], folk: ['Camp Folk', 'Rakyat Kamp', '#9ae07a'], ordo: ['The Defectors', 'Para Pembelot', '#ff7a5a'] };
const REPT = [['Distrusted', 'Dicurigai'], ['Stranger', 'Orang asing'], ['Known', 'Dikenal'], ['Trusted', 'Dipercaya'], ['Honored', 'Dihormati']];
const repVal = f => RS().rep[f] | 0;
const repTier = f => { const v = repVal(f); return v < 0 ? 0 : v < 1 ? 1 : v < 3 ? 2 : v < 6 ? 3 : 4; };
function addRep(f, n) { if (!REP[f] || !n) return; const r = RS(), t0 = repTier(f); r.rep[f] = clamp((r.rep[f] | 0) + n, -5, 10);
  note('info', TR(REP[f][0], REP[f][1]) + ' ' + (n > 0 ? '+' + n : n), TR(...REPT[repTier(f)]), 'crown'); if (repTier(f) !== t0) refreshAll(); }
function refreshAll() { try { for (const p of G.players || []) { bakeHero(p.ch); p.refresh(); } } catch (e) {} }
RB.repTier = repTier;

/* ---------- the story player: saga commands, safe skipping ----------
   @rep faction n | @stake region h|b | @give itemId | @mat id n | @gold n | @potion n
   @comp id | @compoff id | @rbch region | @rbj journalId | @rbend endingId
   Rewards are handed out the first time a scene is played only. */
const firstRun = () => !SS().seen[VN.sid];
const RBCMD = {
  rep(a) { if (firstRun()) addRep(a[0], parseInt(a[1], 10) || 0); },
  stake(a) { const r = +a[0], v = a[1] === 'h' ? 'h' : 'b', s = RS(); if (!(r >= 0 && r < 10)) return; const was = s.st[r]; s.st[r] = v; cnt('rb_held', heldCount());
    if (was !== v) note(v === 'h' ? 'legend' : 'info', TR(v === 'h' ? 'A Dawn Stake still stands' : 'A Dawn Stake has fallen', v === 'h' ? 'Pasak Fajar tetap berdiri' : 'Pasak Fajar rebah'), TR(REG[r].n, REG[r].idn) + ' · ' + heldCount() + ' / 10', 'flag_' + LANG); },
  give(a) { const id = a[0]; if (!X.GEAR[id]) return; if (X.grant(id)) { note('legend', TR('Legendary equipment', 'Perlengkapan legendaris'), X.nameOf(id), X.ico(id)); try { AU.sfx('levelup'); } catch (e) {} refreshAll(); } },
  mat(a) { if (firstRun() && X.MAT[a[0]]) { X.give(a[0], +a[1] || 1); note('item', TR('Received', 'Diterima'), (+a[1] || 1) + '× ' + X.nameOf(a[0]), X.ico(a[0])); } },
  gold(a) { if (firstRun()) { const n = +a[0] || 0; SAVE.gold += n; SAVE.stats.gold += n; note('item', TR('Received', 'Diterima'), n + ' gold', 'coin'); } },
  potion(a) { if (firstRun()) SAVE.potions += +a[0] || 1; },
  comp(a) { const id = a[0], r = RS(); if (!RB.COMP || !RB.COMP[id] || r.cmp[id]) return; r.cmp[id] = 1; if (!r.comp) r.comp = id;
    note('legend', TR('New companion', 'Pendamping baru'), TR(...RB.COMP[id].n), 'heart'); },
  compoff(a) { const id = a[0], r = RS(); if (!r.cmp[id]) return; delete r.cmp[id]; if (r.comp === id) r.comp = Object.keys(r.cmp)[0] || ''; RB.cmpE = null; },
  rbch(a) { const r = +a[0], s = RS(); if (!(r >= 0 && r < 10) || s.ch[r]) return; s.ch[r] = 1; cnt('rb_ch', chCount());
    const g = 300 * (r + 1); SAVE.gold += g; SAVE.stats.gold += g; SAVE.potions += 1; try { gainExp(150 * (r + 1)); } catch (e) {}
    note('legend', TR('Chapter complete', 'Bab selesai'), RB.CH[r].t + ' · +' + g + ' gold', 'crown'); try { AU.sfx('levelup'); } catch (e) {}
    if (r === 9) { note('boss', TR('The way down is open', 'Jalan ke bawah terbuka'), TR('Abyssal Throne', 'Takhta Jurang'), 'dragon'); try { unlockAch('rb_saga'); } catch (e) {} } },
  rbj(a) { const s = RS(); if (!RB.JOUR[a[0]] || s.j[a[0]]) return; s.j[a[0]] = 1; STORY.notes.push(RB.JOUR[a[0]].t); },
  rbend(a) { const s = RS(), id = a[0]; s.end = id; s.ends[id] = 1; cnt('rb_ends', Object.keys(s.ends).length); try { unlockAch('rb_end_' + id); if (Object.keys(s.ends).length >= 3) unlockAch('rb_allends'); } catch (e) {} }
};
RB.CMD = RBCMD;
{ const cmd0 = VN.cmd; VN.cmd = async function (c, a, quiet) { if (RBCMD[c]) { try { RBCMD[c](a, quiet); } catch (e) { console.error('[RB] cmd', c, e); } return; } return cmd0.call(this, c, a, quiet); }; }
/* skipping a scene must never lose a choice, a nested scene or a saga command */
VN.run = async function (lines) {
  for (const ln of lines) { if (!this.active) return;
    if (this.skipping) {
      if (ln && typeof ln === 'object') { if (ln.choice) { this.skipping = false; await this.exec(ln); } continue; }
      const l2 = this.cond(String(ln)); if (l2 == null) continue;
      if (l2[0] === '@') { const [c, ...a] = l2.slice(1).split(' ');
        if (c === 'scene') { if (D.scenes[a[0]]) await this.run(D.scenes[a[0]]); continue; }
        if (RBCMD[c]) { try { RBCMD[c](a, true); } catch (e) {} continue; }
        this.quiet(l2); }
      continue; }
    await this.exec(ln); } };
{ const sk0 = VN.skip; VN.skip = function () { try { if (SX.R && SX.R.chs && SX.R.chs.childElementCount) return; } catch (e) {} return sk0.call(this); }; }
/* flags the script can test with ?flag, refreshed before every scene */
RB.syncFlags = function () { const f = SS().flags, s = RS(), h = heldCount();
  const set = (k, v) => { if (v) f[k] = 1; else delete f[k]; };
  set('rb_ddead', !!f.ending_vengeance); set('rb_dfree', !!(f.ending_mercy || f.ending_together)); set('rb_dchain', !(f.ending_vengeance || f.ending_mercy || f.ending_together));
  for (const n of [3, 4, 5, 7]) set('rb_st' + n, h >= n);
  for (const k of ['kael', 'pip', 'maren']) set('rb_cmp_' + k, !!s.cmp[k]);
  set('rb_tear', X.owned('lasttear')); set('rb_post', !!s.end); };
{ const p0 = VN._play; VN._play = async function (id, opt) { try { RB.syncFlags(); } catch (e) {} return p0.call(this, id, opt); }; }

/* a bark that does not need a bark table entry */
RB.bark = function (id, line, ex) { try { if (!D.chars[id] || !line) return; SX.BARK.show(id, line, ex || 'angry'); if (NET.on && NET.role === 'host' && NET.peer) NET.send({ t: 'bark', id, line, ex }); } catch (e) {} };

/* ---------- small helpers shared by the files below ---------- */
const reg = X.reg, B_ = X.B_, panel = X.panel, tabs = X.tabs;
const ach = (id, n, d, nid, did, ic) => { ACH.push([id, n, d]); ACHIC[id] = ic || 'star'; reg('ac.' + id, n, nid); reg('ac.' + id + '.d', d, did); };
const mkSpr = (w, h, fn, noOut) => { const p = new PB(w, h); fn(p); if (!noOut) p.outline(OUTL); return p.toCanvas(); };
const players = () => G.players.filter(p => p.alive);
const nearestP = (x, y) => { let b = null, bd = 1e9; for (const p of G.players) if (p.alive) { const d = Math.abs(p.x - x) + Math.abs(p.y - (y == null ? p.y : y)) * .5; if (d < bd) { bd = d; b = p; } } return b; };
const hostSim = () => !(NET.on && NET.role === 'guest');

const css = document.createElement('style'); css.id = 'rb-css';
css.textContent = `
.rb-stk{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0 8px}
.rb-stk i{display:block;width:22px;height:30px;border:2px solid #3d2b22;background:#130a0d;position:relative;font-style:normal;font-size:8px;color:#b3a391;text-align:center;line-height:42px}
.rb-stk i.h{border-color:#f6d98d;background:linear-gradient(#fff6c0,#c8922a 70%);color:#3a2408;box-shadow:0 0 8px rgba(255,226,122,.6)}
.rb-stk i.b{border-color:#5a2a78;background:linear-gradient(#24101c,#0a0507);color:#b060ff}
.rb-stk i.b:after{content:'';position:absolute;left:3px;right:3px;top:12px;height:2px;background:#b060ff;transform:rotate(-24deg)}
.rb-rep{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin:6px 0}
.rb-rep div b{display:block;font-size:10px}.rb-rep div small{color:#b3a391}
.rb-rep .bar{height:5px;background:#130a0d;border:1px solid #3d2b22;margin-top:3px}.rb-rep .bar i{display:block;height:100%}
.rb-ch{border-left:3px solid var(--rc,#3d2b22)}
.rb-ch.lk{opacity:.55}
.rb-lore p{margin:.3em 0 0;line-height:1.5}
.rb-lore.new b:after{content:' •';color:#f6d98d}
.rb-sub{font-size:9px;color:#b3a391;letter-spacing:.08em;margin:10px 0 2px;text-transform:uppercase}
#rbfx{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;pointer-events:none;z-index:30;opacity:0;transition:opacity .8s;background:radial-gradient(ellipse at 50% 60%,rgba(60,10,90,0) 30%,rgba(10,2,24,.78) 100%)}
#rbfx.on{opacity:1}#rbfx.l3{background:radial-gradient(ellipse at 50% 60%,rgba(90,10,40,0) 24%,rgba(20,2,10,.86) 100%)}
`;
document.head.appendChild(css);
/* ---------- 10-story-data.js ---------- */
/* =====================================================================
   SAGA DATA: characters, chapters, lore, journal, per-map history.
   Pure data. The scenes themselves are in the next file.
   ===================================================================== */

/* ---------- characters (portraits are drawn by the story engine from `look`, or by a painter registered below) ---------- */
Object.assign(D.chars, {
  suara:   { name: '???', color: '#b060ff', voice: [150, 'sawtooth'], side: 'R', look: {} },
  vor:     { name: 'VOR, SANG LAPAR', color: '#ff5a2a', voice: [110, 'sawtooth'], side: 'R', look: {},
             bio: 'Kepala pertama. Api hitam tanpa asap yang membakar udara itu sendiri. Ia hanya punya satu kata, dan ia sangat setia padanya.' },
  tha:     { name: 'THA, SANG PEMBISIK', color: '#8ae04a', voice: [260, 'triangle'], side: 'R', look: {},
             bio: 'Kepala kedua. Racun, bayangan, dan janji. Ia menjahit yang mati supaya berdiri lagi, dan menyebutnya hadiah. Yang tengah selalu terdengar masuk akal.' },
  ak:      { name: 'AK, SANG PENGHITUNG', color: '#c8b0ff', voice: [190, 'square'], side: 'R', look: {},
             bio: 'Kepala ketiga. Petir gelap. Ia tidak meminta dan tidak menawar. Ia menghitung, dan ia tidak pernah bicara sebelum hitungannya selesai.' },
  ysolde:  { name: 'RATU YSOLDE', color: '#e8d8a0', voice: [520, 'sine'], side: 'L',
             look: { skin: '#f0caa6', hair: '#e8d8a0', style: 'bun', eye: '#6a8ad8', cloth: '#5a2a78', cloth2: '#d4a640', trim: '#d4a640', earring: '#ffd040' },
             bio: 'Ratu Aldermere, dua ratus tahun lalu. Ia yang meminta sejarah dipalsukan menjadi perjanjian tanah yang membosankan, supaya tidak ada yang mau memeriksanya.' },
  noctis:  { name: 'RAJA NOCTIS', color: '#d8c8f0', voice: [200, 'triangle'], side: 'R', look: {},
             bio: 'Raja pertama yang menandatangani Perjanjian Fajar, dan Juru Hapus yang pertama. Ia tidak diizinkan mati: seseorang harus tetap mengingat nama itu supaya tahu apa yang harus dipotong.' },
  vyraxis: { name: 'VYRAXIS', color: '#ffd060', voice: [130, 'sawtooth'], side: 'R', look: {},
             bio: 'Api Pertama. Naga tertua yang masih hidup, penanam pasak kesepuluh. Ia terlalu tua untuk bernyanyi; suaranya hanya bisa membakar.' },
  kaelith: { name: 'KAELITH', color: '#bfd0e8', voice: [280, 'sine'], side: 'R', look: {},
             bio: 'Wyvern perak, kakak Aurelia. Gugur enam puluh tahun lalu di Gunung Naga dengan tiga tombak Ordo di lehernya. Jurang menjahitnya untuk menjaga pasak ketujuh.' },
  zahra:   { name: 'RATU ZAHRA', color: '#ffc860', voice: [480, 'triangle'], side: 'R',
             look: { skin: '#c89060', hair: '#1a1420', style: 'long', eye: '#ffb030', cloth: '#c8a040', cloth2: '#2a6ac8', trim: '#ffd040', gem: '#ffd040', earring: '#ffd040' },
             bio: 'Ratu Gurun Selatan. Ia menggadaikan bayangannya pada pasak kelima supaya batu itu punya sesuatu untuk dipegang. Dua ratus tahun ia tidak boleh pergi dan tidak boleh selesai.' },
  aeron:   { name: 'AERON', color: '#ffe27a', voice: [170, 'triangle'], side: 'R', look: {},
             bio: 'Titan Badai, penjaga terakhir Kerajaan Langit. Hidup, bukan jahitan. Rantai dari Tungku melilit lehernya dan memerintah tombaknya.' },
  maren:   { name: 'MAREN', color: '#ff9a7a', voice: [420, 'sawtooth'], side: 'R', npc: 1,
             look: { skin: '#d8a880', hair: '#7a2a20', style: 'short', eye: '#8a6a4a', cloth: '#6a0c18', cloth2: '#3a3a48', scar: 1 },
             bio: 'Mantan kapten Barisan Ketiga Ordo Fajar Merah. Pada umur tujuh belas ia memegang obor di sisi timur Lereng Hening. Ia butuh sebelas tahun untuk berhenti.' },
  tio:     { name: 'TIO', color: '#e8a060', voice: [250, 'sawtooth'], side: 'R', npc: 1,
             look: { skin: '#d8a070', hair: '#3a2a20', style: 'short', eye: '#5a4a3a', cloth: '#8a3a2a', cloth2: '#5a4a3a', beard: 1, stubble: 1 },
             bio: 'Pandai besi di Lobby Dunia. Gurunya menempa empat rantai sigil untuk Ordo, lalu gantung diri ketika tahu untuk apa. Tio mewarisi palunya.' },
  bian:    { name: 'BIAN', color: '#ffe27a', voice: [330, 'triangle'], side: 'R', npc: 1,
             look: { skin: '#b89078', hair: '#3a1a5a', style: 'hood', eye: '#ffe27a', cloth: '#4a2a78', cloth2: '#ffd060', glow: 1 },
             bio: 'Pedagang misterius yang tidak pernah lama di satu tempat. Ada sebelas naga pada malam Perjanjian Fajar. Sepuluh menanam pasak. Yang kesebelas takut, dan pergi berdagang.' },
  pip:     { name: 'PIP', color: '#bfe8ff', voice: [900, 'sine'], side: 'R', paint: 'dragon',
             look: { scale: '#c8d8f4', eye: '#5ad0ff' },
             bio: 'Naga perak kecil yang dirawat Luna. Anak Aurelia, menetas dari telur berbungkus kain biru. Penyanyi terakhir. Ia selalu salah di bait kedua.' }
});
/* the old cast that returns gets a second line in the story book */
D.chars.luna.bio2 = 'Ia mengejar seorang kakek sampai ke Alam Bayangan dan berdiri di antara dia dan Pip dengan kedua tangan terentang.';

/* ---------- the ten chapters (one per region) ---------- */
RB.CH = [
  { t: 'Yang Tidak Mau Mati', sum: 'Empat puluh hari setelah kuil, bunga bintang mekar hitam dan Grukk terlihat lagi di Greenwood. Ia tidak hidup. Ia berjaga.', who: 'SAM, SYA, OLD RAVEN, GRUKK', myst: 'Batu yang dijaga Grukk adalah pasak. Sesuatu di bawahnya berdetak tiga kali.' },
  { t: 'Kata yang Dipotong', sum: 'Di reruntuhan Aldermere, setiap buku kehilangan satu kata yang sama. Raven ternyata murid terakhir para Juru Hapus.', who: 'SAM, SYA, OLD RAVEN, ARACHNE', myst: 'Perjanjian Fajar bukan perjanjian tanah. Itu segel, dan nyanyian naga yang menjaganya.' },
  { t: 'Raja yang Terikat', sum: 'Di bawah penjara para Penjaga Perjanjian, Malgrim berlutut terikat akar di depan pasak ketiga, dan kali ini ia menyelesaikan kalimatnya.', who: 'SAM, SYA, OLD RAVEN, MALGRIM', myst: 'SAM membunuh penyanyi terakhir. Tapi masih ada satu yang bisa bernyanyi: Pip.' },
  { t: 'Janji di Bawah Es', sum: 'Kamp pengungsi jatuh. Elena menahan gerbang. SAM membawa Luna dan Pip ke utara, ke jalan yang pernah dijaga Glacius.', who: 'SAM, SYA, LUNA, PIP, KAEL, GLACIUS', myst: 'Pasak ikut bernyanyi kalau ada yang memulai. Veyr mengundang mereka ke Gurun.' },
  { t: 'Ratu Tanpa Bayangan', sum: 'Di Gurun Selatan, sebagian Ordo melarikan diri dari apa yang disimpan Veyr di Istana Kalajengking.', who: 'SAM, SYA, KAEL, MAREN, ZAHRA, VEYR', myst: 'Veyr mendengar tiga suara sejak kecil. Yang di tengah menjanjikan orang mati kembali.' },
  { t: 'Tungku yang Hidup', sum: 'Seseorang menyalakan lagi tungku tempat rantai sigil dulu ditempa. Tio naik untuk melihat apa yang sedang dibuat.', who: 'SAM, SYA, TIO, LUNA, IGNIS', myst: 'Ordo tidak menunggu pasak retak. Mereka menempa rantai untuk mencabutnya.' },
  { t: 'Sayap Perak Kedua', sum: 'Seekor wyvern perak terbang di atas Gunung Naga. SAM menjatuhkan pedangnya sebelum sempat berpikir.', who: 'SAM, SYA, KAEL, PIP, KAELITH, OLD RAVEN', myst: 'Ada cara lain memberi minum pasak: mengikat seekor naga untuk bernyanyi selamanya. Raven membawa Pip.' },
  { t: 'Juru Hapus', sum: 'Mengejar Raven ke Takhta Lich, tempat ritus pengikatan ditulis oleh seorang raja yang tidak diizinkan mati.', who: 'SAM, SYA, LUNA, PIP, OLD RAVEN, NOCTIS', myst: 'Cara ketiga: membunuhnya. Ia terbuat dari apa yang ditakuti naga, dan tidak pernah belajar takut pada manusia.' },
  { t: 'Tangan yang Memegang Rantai', sum: 'Di Kerajaan Langit, Veyr menunggu dengan rantai di tangan dan keluarganya di sisinya.', who: 'SAM, SYA, VEYR, AERON', myst: 'Veyr memilih dua belas anak di dua belas desa untuk dijadikan pembunuh naga. Hanya satu yang berhasil.' },
  { t: 'Api Pertama', sum: 'Pasak terakhir tidak retak. Naga tertua menjaganya seperti menjaga lilin dari angin, menunggu seseorang yang memilih kapan.', who: 'SAM, SYA, LUNA, PIP, VYRAXIS, BIAN', myst: 'Pasak kesepuluh bukan kunci. Ia pegangan pintu. Di bawah, ia punya tiga jantung dan tiga nyawa.' }
];
RB.BOSSCH = { 0: 'grukk', 1: 'arachne', 2: 'malgrim', 3: 'glacius', 4: 'zahra', 5: 'ignis', 6: 'kaelith', 7: 'noctis', 8: 'aeron', 9: 'vyraxis' };

/* ---------- SAM's journal for the saga ---------- */
RB.JOUR = {
  s1:  { c: 1, t: 'Tiga ketukan', x: 'Grukk berterima kasih padaku. Aku membunuhnya dua kali dan ia berterima kasih. Di bawah Greenwood ada sesuatu yang berdetak, dan Raven tahu lebih banyak daripada yang ia katakan.' },
  s2:  { c: 2, t: 'Murid yang malas', x: 'Raven adalah Juru Hapus terakhir. Seumur hidup ia menjaga satu kata supaya tidak pernah tertulis utuh. Aku tidak marah karena ia menyembunyikannya. Aku marah karena aku mengerti kenapa.' },
  s3:  { c: 2, t: 'Suara bintang', x: 'Sebelas tahun malam cerah, ada yang bernyanyi di atas atapku. Aku tidak pernah bertanya siapa. Sekarang aku tahu, dan aku tahu untuk apa.' },
  s4:  { c: 3, t: 'Menghitung', x: 'Grukk. Arachne. Kalau polanya benar, di dasar tangga berikutnya berdiri orang yang kalimatnya kupotong dengan pedang.' },
  s5:  { c: 3, t: 'Penyanyi terakhir', x: 'Malgrim mengatakannya tanpa membenciku. Itu yang paling berat. Aku membunuh penyanyi terakhir. Yang tersisa hanya seekor anak naga yang suka menggigit kapur.' },
  s6:  { c: 4, t: 'Gerbang', x: 'Elena tidak menyukaiku dan tetap menahan gerbang itu. Ia menyimpan sekeping sisik perak bertahun-tahun tanpa tahu kenapa. Aku membawanya sekarang. Rasanya lebih berat dari pedang.' },
  s7:  { c: 4, t: 'Satu pasak bertahan', x: 'Glacius mengira Pip adalah Bintang, lalu tahu bukan, lalu tetap menepati janjinya. Sya bilang kita bisa melakukan ini. Raven menatap Pip seperti menatap kunci.' },
  s8:  { c: 5, t: 'Barisan Ketiga', x: 'Perempuan yang memegang obor di sisi timur desaku berdiri di depanku tanpa senjata. Aku ingin jawabannya mudah. Tidak ada yang mudah sejak kuil.' },
  s9:  { c: 5, t: 'Yang tidak sanggup berpamitan', x: 'Veyr menggandeng putrinya yang tidak berkedip. Ia bukan ingin menang. Ia tidak sanggup berpamitan. Aku hampir menjadi orang seperti itu.' },
  s10: { c: 6, t: 'Palu warisan', x: 'Tio ikut naik. Gurunya menempa rantai untuk naga merah dan tidak bertanya untuk apa. Semua orang di cerita ini pernah tidak bertanya.' },
  s11: { c: 6, t: 'Enam', x: 'Raven menghitung pasak yang sudah kami datangi seperti orang menunggu angka tertentu. Sya memperhatikan. Sya selalu memperhatikan.' },
  s12: { c: 7, t: 'Perak', x: 'Aku menjatuhkan pedangku. Satu detik penuh aku percaya. Sya menyuruhku memungutnya dan tidak berkata apa-apa lagi. Aku berutang padanya untuk diam itu.' },
  s13: { c: 7, t: 'Surat Raven', x: 'Ia memakai kalimat Aurelia untuk membuatku ragu. "Lebih suka kau membenciku daripada kau ikut menanggungnya." Aku tidak ragu. Tapi aku mengerti. Dan itu membuatku takut.' },
  s14: { c: 8, t: 'Pertanyaan Kael', x: 'Kalau memang tidak ada cara ketiga, apa yang kulakukan? Aku tidak tahu. Aku hanya tahu aku tidak akan menyerahkan anaknya untuk menebus ibunya.' },
  s15: { c: 8, t: 'Cara ketiga', x: 'Sepuluh naga tidak bisa membunuhnya. Tapi mereka tidak pernah belajar caranya. Aku belajar sebelas tahun. Itu satu-satunya hal yang kukuasai, dan selama ini kupakai pada yang salah.' },
  s16: { c: 9, t: 'Dua-duanya sekaligus', x: 'Luna bertanya apakah orang jahat yang sedih masih orang jahat. Sya menjawab ya, dua-duanya. Aku ingin jawaban lain. Tidak ada.' },
  s17: { c: 9, t: 'Dua belas desa', x: 'Aku tidak terpilih. Aku dibuat. Veyr membakar dua belas desa untuk menumbuhkan satu pembunuh naga, dan aku satu-satunya yang berhasil. Semua yang kupikir milikku, dendamku, pedangku, ia yang menanam.' },
  s18: { c: 10, t: 'Jalan Tulang Naga', x: 'Mereka datang ke sini untuk mati sendirian. Aurelia tidak sempat. Pip berjalan sendiri karena malu digendong di rumah nenek moyangnya.' },
  s19: { c: 10, t: 'Tangan yang tahu kapan', x: 'Vyraxis menguji tanganku, bukan hatiku. Aku menahan pukulan terakhir. Ia bilang itu jawaban yang ia tunggu dua ratus tahun. Besok aku turun, dan Sya tidak menunggu di mana-mana.' },
  s20: { c: 11, t: 'Sesudahnya', x: 'Aku menulis ini di atas. Langit masih ada. Apa pun yang kupilih di bawah sana, aku memilihnya dengan mata terbuka, dan itu lebih dari yang bisa kukatakan tentang sebelas tahun sebelumnya.' }
};

/* ---------- lore: the truths the chapters uncover ---------- */
Object.assign(D.lore, {
  rb_pact2:   { t: 'Perjanjian Fajar yang sebenarnya', x: 'Buku-buku menulis tentang lembah dan batas tanah. Yang terjadi malam itu adalah penyegelan. Sepuluh naga menanam sepuluh pasak, manusia menyediakan para Penjaga, dan para Juru Hapus memotong satu nama dari setiap catatan.' },
  rb_stake:   { t: 'Pasak Fajar', x: 'Sepuluh tonggak batu berukir aksara naga, satu di tiap wilayah. Sebuah pasak bertahan selama ia tetap tertanam dan selama masih ada naga yang bernyanyi untuknya. Pasak yang retak berdetak: tiga ketukan, jeda, tiga ketukan.' },
  rb_gema:    { t: 'Gema', x: 'Yang mati di dekat pasak dijahit berdiri lagi dengan benang hitam di tengkuk, dan dipakai sebagai penjaga yang menjauhkan orang hidup. Mereka mendengar semuanya dari dalam. Mata mereka tidak berkedip.' },
  rb_song:    { t: 'Nyanyian', x: '"Tiga kepala, satu lapar. Sepuluh pasak, satu nyanyian. Selama masih ada yang bernyanyi, pintu tetap pintu." Naga perak bernyanyi ketika malam cerah. Para petani menyebutnya suara bintang, tanpa tahu apa yang dijaganya.' },
  rb_vor:     { t: 'Suku kata pertama: VOR', x: '"...dan yang lapar bernama VOR." Kepala pertama. Apinya hitam, tidak berasap, dan membakar udara itu sendiri. Api Sigil Abu milik Ordo adalah apinya, bocor lewat retakan.' },
  rb_tha:     { t: 'Suku kata kedua: THA', x: 'Digores dengan kuku ratusan kali di bibir sebuah lubang di Lorong Makam. Kepala kedua. Ia berbisik, menawar, dan menjahit. Yang tengah selalu terdengar masuk akal.' },
  rb_ak:      { t: 'Suku kata ketiga: AK', x: 'Dua huruf, dipahat para Juru Hapus untuk murid mereka. Kepala ketiga. Ia tidak bicara padamu sampai ia selesai menghitungmu. Takutlah pada yang ketiga.' },
  rb_singer:  { t: 'Penyanyi terakhir', x: 'Aurelia mengira ia naga terakhir karena hanya itu yang ia tahu. Ia memang penyanyi terakhir. Sebelum pergi ia menitipkan sebutir telur di gua, dibungkus kain biru dan selembar bunga bintang kering.' },
  rb_elena:   { t: 'Gerbang Elena', x: 'Empat puluh pengungsi lolos lewat celah belakang karena satu orang menolak membuka palang gerbang depan. Ia menyimpan sekeping sisik perak di sakunya selama bertahun-tahun dan baru pada akhirnya tahu kenapa.' },
  rb_chain:   { t: 'Rantai pasak', x: 'Ordo tidak menunggu pasak retak sendiri. Di Tungku mereka menempa mata rantai seukuran rumah dari besi malam, tulang naga, dan api roh yang dijahit. Rantai itu tidak mengikat. Ia mencabut.' },
  rb_rite:    { t: 'Ritus pengikatan', x: 'Ditulis Raja Noctis, disembunyikan dua ratus tahun. Seekor naga ditidurkan di atas pasak; ia tidak mati dan tidak bangun, dan dalam mimpinya ia bernyanyi selamanya. Satu cukup untuk sepuluh. Seren menyebutnya cara yang paling kejam. Ia tidak menyebutnya cara yang salah.' },
  rb_betray:  { t: 'Surat Raven', x: '"Kalian akan mencari cara ketiga sampai dunia habis, karena kalian masih muda. Aku sudah membaca semua bukunya. Tidak ada. Aku lebih suka kau membenciku daripada kau ikut menanggungnya."' },
  rb_name:    { t: 'Nama adalah pintu', x: 'Tiga suku kata, diucapkan utuh oleh satu mulut. Selama masih ada yang bisa mengucapkannya, ia bisa mendengar di mana orang itu berdiri. Itu sebabnya nama itu dipotong dari setiap buku. Tapi pintu terbuka dua arah.' },
  rb_twelve:  { t: 'Dua belas desa', x: 'Veyr butuh seorang pembunuh naga yang lebih baik dari seluruh Ordo. Maka ia membakar dua belas desa dan menunjuk langit, lalu menunggu anak mana yang tumbuh cukup marah. Sebelas mati muda atau menjadi petani. Satu duduk di tepi sungai, memeluk lutut.' },
  rb_door:    { t: 'Pegangan pintu', x: 'Pasak kesepuluh dibuat Vyraxis bukan untuk menahan. Selama ia berdiri, tidak ada yang bisa turun. Kalau dicabut dengan sengaja oleh orang yang mengucapkan nama itu utuh, jalannya terbuka ke bawah, bukan ke atas. Untuk sementara.' },
  rb_eleven:  { t: 'Naga kesebelas', x: 'Di Sanctum Cair ada sepuluh tanda cakar melingkar, dan satu tanda kesebelas di luar lingkaran, dangkal, seperti dibuat makhluk yang ragu lalu pergi. Ia masih berdagang sampai sekarang.' },
  rb_abyss:   { t: 'Takhta Jurang', x: 'Di bawah pasak terakhir ada tangga yang tidak dipahat siapa pun. Tangga itu tumbuh. Di dasarnya, kegelapan membuka enam mata.' },
  rb_vorthak: { t: 'Vorthak, Raja Jurang', x: 'Ia tidak menetas dari telur. Ia terbuat dari apa yang ditakuti naga, dan karena itu sepuluh naga hanya sanggup menyegelnya. Tiga kepala, tiga jantung, tiga nyawa. Ia tidak pernah belajar takut pada manusia, sampai seorang manusia menghabiskan sebelas tahun belajar cara seekor naga mati.' },
  rb_tear:    { t: 'Air Mata Terakhir', x: 'Ketika Aurelia pergi, cahaya kecil terlepas dari tubuhnya satu per satu. Satu menyentuh dahi SAM. Satu lagi tersangkut di antara benang-benang Jurang. Yang itu bukan jahitan. Yang itu dia, sedikit, menunggu.' },
  rb_crypt:   { t: 'Katakomba Para Penghapus', x: 'Di bawah Gerbang Senja para Juru Hapus menguburkan pisau mereka, bukan tubuh mereka. Setiap pisau menyimpan satu kata yang pernah dipotongnya. Yang berjalan di antara makam itu mendengar kata yang sama dari segala arah, tidak pernah utuh.' }
});

/* ---------- boss memories ---------- */
Object.assign(D.bosses, {
  rb_grukk:   { t: 'Gema Grukk', x: 'Dijahit berdiri untuk menjaga pasak pertama. Ia mendengar semuanya dari dalam dingin itu. Kata terakhirnya untuk orang yang membunuhnya dua kali adalah terima kasih.' },
  rb_arachne: { t: 'Gema Arachne', x: 'Yang menjahitnya meninggalkan sedikit dari dirinya, supaya ia tahu apa yang ia jaga dan untuk siapa. Seorang ibu berdiri di tempat yang masih ada kemungkinannya.' },
  rb_malgrim: { t: 'Malgrim, Raja yang Terikat', x: 'Para Penjaga Perjanjian tidak menjaga perbatasan. Mereka menjaga yang di bawah. Malgrim menyelesaikan kalimatnya: "Malam itu, siapa yang bernyanyi?"' },
  rb_glacius: { t: 'Glacius, Mahkota Musim Dingin', x: 'Ia menunggu Bintang. Yang datang lebih kecil, tapi nadanya sama. Ia membekukan pasak keempat dengan tangannya sendiri, karena ia tidak tahu harus jadi apa kalau janjinya selesai.' },
  rb_zahra:   { t: 'Zahra, Ratu Tanpa Bayangan', x: 'Dua ratus tahun ia menginginkan selesai. Ketika akhirnya selesai, rasanya sepi. Pesannya: jangan berdebat dengan Veyr soal janji. Tunjukkan saja mata mereka.' },
  rb_ignis:   { t: 'Ignis, Tungku yang Hidup', x: 'Roh api Emberfall, dijahit ke dalam tungku dan diberi makan tulang. Kalau harus habis, ia ingin habis sebagai api tempa, bukan api penjara.' },
  rb_kaelith: { t: 'Kaelith, Sayap Perak Kedua', x: 'Kakak Aurelia. Ia mencium harapan pada SAM dan tidak mengejeknya. Ia hanya meminta: lakukan pada tubuh ini apa yang sudah kau latih seumur hidup. Sekali ini saja, itu perbuatan baik.' },
  rb_noctis:  { t: 'Noctis, Raja Lich', x: 'Ia menulis ritus pengikatan untuk dirinya sendiri. Pasak tidak menerima suara manusia. Maka ia mengingat, selama dua abad, supaya orang lain boleh lupa.' },
  rb_aeron:   { t: 'Aeron, Titan Badai', x: 'Penjaga terakhir Kerajaan Langit. Sebelum rantai sampai ke lehernya ia menulis: jangan ragu, aku sudah memaafkanmu.' },
  rb_vyraxis: { t: 'Vyraxis, Api Pertama', x: 'Kemampuan membunuh naga itu murah; Ordo punya ribuan. Yang langka adalah tangan yang tahu kapan. Ia menunggu jawaban itu dua ratus tahun.' },
  rb_vorthak: { t: 'Vorthak', x: 'Yang lapar bangun lebih dulu. Lalu yang berbisik. Yang menghitung bangun terakhir, dan pada akhirnya berkata: kau tidak ada dalam hitunganku.' },
  rb_echo:    { t: 'Gema Perak', x: 'Bukan dia. Tubuh perak yang dijahit dari ingatan SAM sendiri, dipakai kepala kedua untuk menawar. Tapi di dalam jahitan itu ada satu hal yang bukan benang.' }
});

/* ---------- every map has a history (shown while loading) and one document to find ---------- */
RB.MAPS = [
 [['Bunga bintang di sini mekar hitam sejak empat puluh hari lalu.', 'Catatan pemburu kamp', 'Hari ke-12. Rusa tidak mau minum dari mata air timur. Airnya jernih. Mereka berdiri di tepinya dan mendengarkan tanah.'],
  ['Goblin menguburkan yang mati di cekungan ini. Tiga kuburnya terbuka dari dalam.', 'Papan kubur goblin', 'Tulisan goblin, kasar: "Di sini Grukk. Jangan gali. Sudah dua kali dibakar, sudah cukup." Tanahnya kosong.'],
  ['Jejak di jalur ini melingkar seperti patroli. Goblin tidak berpatroli.', 'Catatan pengintai Ordo', 'Kapten bilang hutan ini sudah "dibersihkan" dua kali. Aku ikut yang kedua. Tidak ada naga waktu itu. Aku menulis ada.'],
  ['Pohon-pohon tertua Greenwood. Akarnya menghindari satu arah.', 'Ukiran di pohon tua', 'Aksara naga, ditoreh cakar: "Yang pertama kutanam di antara akar. Kayu melupakan lebih lambat daripada batu."'],
  ['Kamp Grukk. Ia berdiri di tengahnya sejak fajar dan tidak makan.', 'Serpihan pasak pertama', 'Dingin, dan berdengung pelan kalau didekatkan ke telinga. Tiga ketukan. Jeda. Tiga ketukan.']],
 [['Gerbang Aldermere, kerajaan pertama yang menandatangani Perjanjian Fajar.', 'Prasasti gerbang', '"Di sini Raja Noctis dan Ratu Ysolde membagi lembah dengan kaum naga." Kata "membagi" dipahat di atas kata lain yang dikikis.'],
  ['Galeri potret raja-raja. Semua wajah utuh. Satu bingkai kosong.', 'Bingkai kosong', 'Papan namanya masih ada: "Yang Mulia Noctis, Juru Hapus Pertama." Di belakang bingkai, tulisan kecil: "Jangan mengingat wajahku. Ingat pekerjaanku."'],
  ['Jebakan di lorong ini menghadap ke dalam, bukan ke luar.', 'Buku besar Juru Hapus', 'Daftar buku yang sudah "dibersihkan": 41.206 jilid. Di halaman akhir: "Kami lelah. Tapi satu kata yang lolos adalah satu pintu."'],
  ['Tangga ini turun lebih jauh daripada yang ditulis di denah mana pun.', 'Denah arsitek', 'Denah resmi berhenti di lantai tiga. Coretan di pinggir: "Mereka menyuruhku menggambar tangga yang tidak ada ke tempat yang tidak ada. Bayarannya dua kali lipat."'],
  ['Ruang Ratu Ysolde. Seekor induk laba-laba menjadikannya sarang, dan sesuatu menjadikan induk itu penjaga.', 'Surat Ratu Ysolde', '"Noctis, mereka akan membenci kita kalau tahu. Biar. Lebih baik dibenci karena perjanjian tanah yang membosankan daripada dicintai karena kebenaran yang membuka pintu."']],
 [['Sel-sel ini dikunci dari luar, dengan palang menghadap ke bawah.', 'Jadwal jaga Penjaga', '"Jaga malam: dua orang di tangga, selalu. Bukan untuk tahanan. Tahanan terakhir dibebaskan seratus tahun lalu. Kami tidak pernah mengubah jadwalnya."'],
  ['Kelelawar di gua ini terbang berputar menjauhi satu lubang di lantai.', 'Catatan prajurit muda', '"Sersan bilang jangan lempar batu ke lubang itu. Aku lempar. Tidak ada bunyi jatuh. Yang ada, setelah lama sekali, bunyi sesuatu menelan."'],
  ['Tidak ada alat siksa di Aula Siksa. Hanya meja, tinta, dan sumpah.', 'Lembar sumpah tanpa nama', '"Aku bersumpah menjaga yang di bawah. Aku bersumpah tidak menanyakan namanya. Aku bersumpah tidak menuliskan sumpah ini." Tanda tangannya dipotong.'],
  ['Para Penjaga menghitung anak tangga ini setiap tahun. Jumlahnya selalu bertambah.', 'Hitungan anak tangga', 'Tahun ke-1: 300. Tahun ke-100: 311. Tahun ke-199: 340. Catatan terakhir, tulisan Malgrim: "Ia tidak naik. Tangganya yang tumbuh ke arahnya."'],
  ['Di tempat takhta seharusnya berdiri ada pasak, dan di depannya seorang ksatria yang seharusnya sudah beristirahat.', 'Surat Lady Seren', '"Malgrim, kalau aku tidak pulang dari sidang, jangan balas dendam. Jaga tangganya. Orang yang membunuhku hanya tangan; yang menggerakkan tangan itu ada di bawah kakimu."']],
 [['Jalan pengungsi ke utara. Salju menutup jejak dan meredam nyanyian.', 'Daftar pengungsi', 'Empat puluh nama, tulisan Elena. Di bawahnya, tulisan orang lain: "Semua sampai. Yang menahan gerbang tidak perlu dihitung; ia tahu ke mana ia pergi."'],
  ['Di bawah es danau ini ada bayangan besar yang tidak bergerak. Ia sudah di sana sebelum danaunya.', 'Catatan nelayan es', '"Kakekku bilang itu naga yang tidur. Ayahku bilang itu batu. Aku memancing di atasnya tiga puluh tahun. Ikan tidak pernah berenang di atas kepalanya."'],
  ['Di lekuk ini, es bersenandung kalau ada yang memulai.', 'Lilin telinga Ordo', 'Sebatang lilin terbungkus kain merah. Label: "Untuk perburuan. Nyanyian naga memanggil badai. Tutup telinga sebelum mendaki." Lilinnya tidak pernah dipakai.'],
  ['Glacius membekukan dirinya di punggung bukit ini untuk menahan longsoran di atas sebuah desa.', 'Tugu desa', '"Untuk raksasa es yang berdiri di antara kami dan gunung. Kami menamai anak-anak kami Bintang, karena itu satu-satunya kata yang kami dengar ia ucapkan."'],
  ['Benteng tempat pasak keempat membeku. Penjaganya menunggu seseorang yang tidak akan datang.', 'Ukiran di es', 'Tulisan cakar yang halus, tinta biru membeku: "Glacius, kalau aku tidak kembali, jalan ini untuk anak itu. Bukan untukku."']],
 [['Barisan Ordo lewat di sini dalam keadaan lari, bukan berbaris.', 'Surat desersi', '"Kami Barisan Ketiga. Kami melihat istri Inkuisitor berjalan. Ia sudah mati enam puluh tahun. Kami pergi. Jangan cari kami; cari apa yang ia janjikan pada kalian."'],
  ['Air oasis ini jernih. Tidak ada satu hewan pun yang meminumnya pada tengah hari.', 'Pepatah di batu sumur', '"Jangan menawar dengan yang tidak berbayang. Ia sudah menjual miliknya, dan kini mencari milikmu."'],
  ['Makam korban wabah pasir. Dua nisan di ujungnya dirawat seperti taman.', 'Buku doa anak-anak', 'Milik Mira Veyr, umur enam. Di halaman terakhir, tulisan orang dewasa: "Ayah menemukan cara. Tunggu Ayah. Jangan dingin."'],
  ['Fatamorgana di ngarai ini memperlihatkan orang-orang yang kau kenal. Mereka tidak pernah berkedip.', 'Catatan kafilah', '"Kami melihat seluruh desa kami yang mati wabah berdiri di ngarai, melambai. Pemandu menutup mata unta. Ia bilang: yang hidup berkedip."'],
  ['Istana Ratu Zahra, yang menggadaikan bayangannya dua ratus tahun lalu dan belum boleh selesai.', 'Maklumat Ratu Zahra', '"Aku memberikan bayanganku pada batu itu supaya ia punya sesuatu untuk dipegang. Jangan tebus aku. Siapa pun yang menebusku sedang membeli batunya, bukan aku."']],
 [['Tiga tiang asap naik dari kawah, sejajar, terlalu rapi untuk gunung.', 'Catatan guru Tio', '"Pesanan kerajaan: empat rantai, besi malam, untuk hewan besar. Mereka membayar di muka. Mereka tidak mau bilang hewan apa. Aku tidak bertanya. Kenapa aku tidak bertanya."'],
  ['Sungai lava ini mengalir ke atas pada malam hari, ke arah kawah.', 'Laporan mandor Ordo', '"Tungku lapar. Besi biasa tidak cukup. Inkuisitor mengirim gerobak dari Jalan Tulang Naga. Para pekerja tidak mau menurunkan muatannya. Aku mengerti kenapa."'],
  ['Geiser di padang ini menyembur dalam irama: tiga, jeda, tiga.', 'Coretan anak penambang', 'Gambar arang: sebuah gunung, dan di dalamnya tiga lingkaran. Di bawahnya: "Gunung punya tiga jantung. Kata Ayah jangan bilang siapa-siapa."'],
  ['Bengkel tempat rantai untuk naga merah dulu ditempa. Landasannya masih hangat.', 'Cetakan mata rantai', 'Cetakan batu seukuran pintu. Bukan untuk leher naga. Di sisinya terukir ukuran lain: tinggi pasak, lingkar pasak, kedalaman tanam.'],
  ['Roh api yang dulu menghangatkan Emberfall kini dijahit ke dalam tungku itu sendiri.', 'Pecahan sigil', 'Sigil Abu yang patah. Dari dekat, garis-garisnya bukan tulisan manusia. Itu bekas terbakar, berbentuk tiga kepala yang saling melilit.']],
 [['Di lereng ini seekor wyvern perak gugur enam puluh tahun lalu. Pagi ini ia terbang.', 'Mata tombak Ordo', 'Tiga mata tombak berkarat, masih terikat pita perburuan. Di pita ketiga: "Kael, perburuan pertama."'],
  ['Para pemuja berkemah di sini. Mereka tidak menyembah naga yang masih hidup.', 'Khotbah pemuja', '"Yang mati akan berjalan, yang berjalan tidak akan lapar." Di pinggir, tulisan lain: "Ia tidak menjawab doaku. Ia tidak menjawab apa pun. Matanya."'],
  ['Tebing tempat naga muda dulu belajar terbang. Batunya masih menyimpan bekas cakar kecil.', 'Naskah ritus, salinan', '"...naga itu ditidurkan di atas pasak. Ia tidak mati dan tidak bangun. Dalam mimpinya ia bernyanyi. Satu cukup untuk sepuluh." Catatan pinggir, tulisan Seren: "Tidak."'],
  ['Kuil tempat naga perak menitipkan nama anak-anak mereka pada batu.', 'Batu nama', 'Dua nama dipahat berdampingan: KAELITH. AURELIA. Di bawahnya ada ruang untuk nama ketiga, sudah dihaluskan, belum diisi.'],
  ['Puncak tempat pasak ketujuh berdiri di tepi jurang, dijaga sesuatu yang berwarna perak.', 'Sisik perak kusam', 'Sisik dari sayap Kaelith. Tidak berkilau. Di baliknya ada bekas jahitan, rapi, seperti dikerjakan seseorang yang bangga pada pekerjaannya.']],
 [['Di balik gerbang ini para Juru Hapus menyimpan satu-satunya hal yang tidak boleh mereka hapus.', 'Aturan pertama Juru Hapus', '"Kami menghapus supaya orang lain boleh lupa. Karena itu kami tidak boleh. Yang menghapus harus mengingat apa yang ia hapus, sampai mati, dan mewariskannya pada satu orang saja."'],
  ['Aula ini mengulang kata terakhir setiap orang yang pernah bicara di dalamnya.', 'Bisikan yang tertinggal', 'Suara lelaki muda: "Guru, kalau naga terakhir mati, apa yang kita lakukan?" Lalu, lama kemudian, suara tua yang sama: "Aku tahu apa yang harus kulakukan."'],
  ['Labirin ini tidak punya dinding. Kau berbelok setiap kali mendengar suara yang kau kenal.', 'Peringatan untuk murid', '"Yang pertama akan memintamu. Yang kedua akan menawarimu. Yang ketiga tidak akan bicara padamu sampai ia selesai menghitungmu. Takutlah pada yang ketiga."'],
  ['Jembatan di atas jurang yang tidak dipetakan. Batu yang dijatuhkan tidak pernah terdengar sampai.', 'Tongkat patah', 'Separuh tongkat jalan dari kayu ek. Di gagangnya terukir kecil: "Untuk Kakek Raven, supaya lututnya tidak marah. Luna."'],
  ['Takhta raja yang tidak diizinkan mati, karena seseorang harus tetap mengingat nama itu.', 'Pisau Juru Hapus', 'Pisau kecil, bilahnya aus oleh dua ratus tahun memotong satu kata. Di gagangnya: "Noctis. Aku mengingat supaya kalian boleh lupa."']],
 [['Kerajaan Langit dibangun sejauh mungkin dari tanah oleh orang yang mengira ketinggian adalah keselamatan.', 'Piagam pendirian', '"Kami naik supaya yang di bawah tidak bisa mendengar kami." Tulisan lain, lebih baru: "Ia tidak perlu mendengar. Ia menghitung."'],
  ['Taman para Seraf. Kini bunganya hanya mekar pada hari wafat seseorang.', 'Catatan tukang kebun', '"Lelaki berkerudung merah datang setiap tahun, hari yang sama. Ia menanam satu bunga pasir, bicara pada tanah selama sejam, lalu pergi. Ia selalu bilang sampai nanti, tidak pernah selamat tinggal."'],
  ['Jembatan tempat seorang Inkuisitor menunggu sendirian, tanpa pengawal.', 'Daftar dua belas desa', 'Dua belas nama desa, masing-masing dengan satu nama anak. Sebelas dicoret: "mati", "petani", "mati", "biarawan". Satu dilingkari: "Lereng Hening, anak di tepi sungai."'],
  ['Benteng para penjaga langit. Baju zirah mereka masih berdiri berjajar, kosong.', 'Sumpah Aeron', '"Aku yang terakhir. Kalau rantai sampai ke leherku, tombak ini akan menaati tangan lain. Siapa pun yang membaca ini: jangan ragu. Aku sudah memaafkanmu."'],
  ['Pasak kesembilan menjulang di aula terbuka, dililit rantai dari Tungku.', 'Sisir kecil', 'Sisir gading, giginya aus. Enam puluh tahun rambut yang sama, setiap pagi. Tidak ada tulisan apa pun di atasnya. Tidak perlu.']],
 [['Naga-naga datang ke jalan ini untuk mati sendirian. Tidak satu pun tulang bertanda senjata.', 'Rusuk bertulis', 'Aksara naga di sebatang rusuk: "Aku bernyanyi untuk pasak kedua selama seratus sepuluh tahun. Aku lelah. Semoga yang sesudahku lebih sabar."'],
  ['Tempat sepuluh naga bersumpah sebelum menanam pasak mereka.', 'Sumpah sepuluh naga', 'Sepuluh tanda cakar melingkar. Di luar lingkaran, satu tanda kesebelas, lebih dangkal, seperti dibuat makhluk yang ragu lalu pergi.'],
  ['Aula ujian naga muda. Ujiannya hanya satu pertanyaan.', 'Jawaban di dinding', 'Ratusan jawaban dalam aksara naga. Yang paling tua: "Dilupakan." Yang paling baru, tinta biru: "Ia tumbuh membenciku dan tidak pernah tahu alasan yang benar."'],
  ['Dari teras ini kesepuluh pasak dulu terlihat sekaligus, seperti lilin di sepuluh bukit.', 'Catatan Vyraxis', '"Segel tidak abadi. Tidak ada nyanyian yang abadi. Maka yang kesepuluh kubuat sebagai pegangan, bukan kunci. Suatu hari seseorang harus memilih membukanya. Semoga ia tidak sendirian."'],
  ['Pasak terakhir berdiri utuh. Seekor naga yang sangat tua melingkarinya seperti menjaga lilin dari angin.', 'Cangkang telur perak', 'Serpih cangkang, dibungkus sobekan kain biru. Aksara naga di kainnya: "Namamu belum kupilih. Aku ingin kau memilihnya sendiri."']]
];
RB.mapLore = (r, m) => 'rb_m' + r + '_' + m;
RB.MAPS.forEach((R, r) => R.forEach((e, m) => { D.lore[RB.mapLore(r, m)] = { t: e[1], x: e[2], r, m }; }));
/* ---------- 11-story-scenes.js ---------- */
/* =====================================================================
   SAGA SCENES (same script format as THE LAST TEAR, see story data header)
   rb<r>_0       chapter opens (first map of region r)
   rb<r>_2       middle of the chapter (third map)
   rb<r>_4_pre   before the region boss      rb<r>_4_end   after it falls
   ===================================================================== */
const T2 = 'BABAK KEDUA · ';
Object.assign(D.scenes, {

rb_gate: [
  '@bg black', '@music mystery', '@fade in 400',
  ': Babak Kedua melanjutkan THE LAST TEAR dan membuka akhir ceritanya.',
  { choice: [
    { t: 'Mulai Babak Kedua sekarang.', do: ['@flag rb_go'] },
    { t: 'Nanti. Aku tamatkan The Last Tear dulu.', do: ['@flag rb_wait'] }
  ] }
],

/* ---------- OPENING: the night of the ten stakes ---------- */
rb_open: [
  '@fade out 10', '@hide all', '@bg temple', '@tint sepia', '@music mystery', '@amb wind', '@fx embers', '@fade in 1200',
  ': Dua ratus tahun yang lalu. Malam yang kelak disebut Perjanjian Fajar.',
  ': Buku-buku menulis bahwa malam itu manusia dan naga membagi sebuah lembah.',
  ': Buku-buku itu ditulis oleh orang-orang yang hadir, dan mereka semua berbohong dengan sengaja.',
  '@show ysolde.serious L', '@show vyraxis.normal R',
  'ysolde.serious: Sembilan sudah tertanam. Tinggal satu.',
  'vyraxis.normal: Yang kesepuluh kutanam sendiri. Kalau aku salah hitung, biar aku yang pertama tahu.',
  '@sfx stomp', '@shake 2',
  ': Dari lubang di lantai kuil, sesuatu menjawab. Bukan satu suara. Tiga.',
  '@show suara.normal R',
  'suara.angry: Lapar.',
  'suara.smile: Kalian menghitung pasak, Ratu. Manis sekali.',
  'suara.normal: Kami menghitung tahun.',
  '@show ysolde.fear L',
  'ysolde.fear: Jangan dengarkan yang tengah. Yang tengah selalu terdengar masuk akal.',
  '@show vyraxis.angry R', '@sfx roar', '@shake 3', '@flash',
  ': Pasak kesepuluh masuk ke batu. Tiga suara itu tidak menjerit. Mereka tertawa, makin jauh, seperti orang yang menutup pintu dari dalam.',
  '@show ysolde.sad L', '@show noctis.serious R',
  'noctis.serious: Siapa yang akan mengingat malam ini, Ratu?',
  'ysolde.sad: Tidak ada. Itu harganya.',
  'ysolde.serious: Namanya adalah pintu. Selama masih ada satu mulut yang bisa mengucapkannya utuh, ia bisa mendengar di mana kita berdiri.',
  'noctis.sad: Kau meminta kami menghapus diri kami sendiri dari sejarah.',
  'ysolde.sad: Aku meminta kalian menulis kebohongan yang cukup membosankan sampai tidak ada yang mau memeriksanya.',
  '@hide all', '@wait 500',
  ': Maka mereka menulis tentang lembah, ladang, dan batas tanah.',
  ': Sepuluh naga menjaga sepuluh pasak dengan nyanyian. Para ksatria menjaga naga. Para Juru Hapus memotong satu kata dari setiap buku.',
  '@show bian.normal R',
  ': Di tangga kuil, seorang pedagang berkerudung menonton sampai selesai. Tidak ada yang ingat mengundangnya.',
  'bian.normal: Dua ratus tahun. Mungkin kurang, kalau manusia tetap manusia.',
  '@hide all', '@fade out 1200', '@tint none', '@fx none', '@amb none', '@music none', '@bg black', '@fade in 10',
  '@card Dua ratus tahun kemudian, penyanyi terakhir mati di tangan seorang pemburu.',
  '@card Namanya SAM. Ia mengira ceritanya sudah selesai.',
  '@flag rb_seen_open', '@lore rb_pact2'
],

/* ---------- BAB I: Hutan Hijau ---------- */
rb0_0: [
  '?!rb_seen_open @scene rb_open',
  '@bg game', '@music none', '@amb wind', '@fx leaves', '@fade in 800',
  '@title ' + T2 + 'BAB I|Yang Tidak Mau Mati',
  ': Empat puluh hari setelah kuil. Greenwood.',
  '@show sam.serious L', '@show sya.normal R',
  'sya.normal: Kau berhenti lagi.',
  'sam.serious: Bunga bintang di makam Ibu. Tahun ini mekarnya hitam.',
  'sya.confused: Bunga bisa sakit, Sam.',
  'sam.normal: Semuanya? Dalam satu malam?',
  '@show raven.serious R',
  'raven.serious: Bukan hanya bunganya. Elena mengirim kabar dari kamp: para pemburu melihat Grukk di jalur goblin.',
  'sam.angry: Grukk mati. Aku ada di sana.',
  'raven.normal: Aku tidak bilang ia hidup. Aku bilang ia terlihat.',
  '@show sya.serious L',
  'sya.serious: Dan kau ikut sejauh ini hanya untuk menyampaikan itu, Pak Tua? Lututmu tidak suka hutan.',
  'raven.smile: Lututku tidak suka apa pun. Aku ikut karena ada yang ingin kulihat sendiri sebelum kutulis.',
  ': Ia tidak bilang apa. Old Raven tahu banyak, dan tahu kapan harus diam.',
  '@meet raven', '@music forest'
],
rb0_2: [
  '@bg game', '@music none', '@fx leaves',
  ': Di jalur goblin, jejak kaki tidak menyebar seperti gerombolan yang berburu. Mereka melingkar. Berulang-ulang.',
  '@show sya.serious L', '@show sam.serious R',
  'sya.serious: Goblin tidak berpatroli. Goblin berpesta atau lari.',
  'sam.serious: Yang ini menjaga sesuatu.',
  '@show raven.normal R',
  'raven.normal: Ada catatan di tubuh pengintai Ordo itu. Bacakan, Sam. Mataku sudah tidak ramah pada tulisan kecil.',
  ': "Hari ke-31. Warlord itu berdiri di kampnya sejak fajar dan tidak makan. Ia tidak menjawab bahasa goblin. Ia hanya bergerak kalau kami mendekati batu di tengah kamp. Kapten bilang jangan sentuh batunya. Inkuisitor yang akan menyentuhnya sendiri."',
  'sya.angry: Veyr.',
  '@show sam.angry L',
  'sam.angry: Ia masih di luar sana. Tentu saja ia masih di luar sana.',
  'raven.serious: Batu di tengah kamp. Hm.',
  '@show sya.confused L',
  'sya.confused: Kau tahu batu apa itu.',
  'raven.normal: Aku punya dugaan. Dugaan orang tua tidak layak dibagikan sebelum dilihat.',
  '@music forest'
],
rb0_4_pre: [
  '@bg game', '@music none', '@amb wind',
  '@show sam.surprised L', '@show grukk.normal R',
  ': Di tengah kamp, Grukk berdiri membelakangi sebuah batu setinggi dada, penuh ukiran aksara naga. Luka dari pedang SAM masih terbuka di dadanya. Luka itu tidak berdarah.',
  'sam.serious: Grukk.',
  ': Ia tidak menjawab. Matanya terbuka, dan tidak ada siapa-siapa di dalamnya.',
  '@show sya.fear L',
  'sya.fear: Sam... dadanya tidak naik turun.',
  '@show suara.smile R',
  'suara.smile: Jangan tersinggung. Yang ini tidak pandai bicara waktu hidup, apalagi sekarang.',
  '@show sam.angry L',
  'sam.angry: Siapa itu? Keluar!',
  'suara.normal: Keluar? Itu yang sedang kami kerjakan, pemburu. Pelan-pelan. Satu batu demi satu batu.',
  '@show grukk.angry R', '@sfx roar', '@shake 2',
  ': Tubuh Grukk mengangkat gadanya dengan gerakan orang yang lengannya ditarik benang.',
  '@lore rb_gema', '@music boss_grukk'
],
rb0_4_end: [
  '@bg game', '@music none', '@fx leaves',
  '@show sam.hurt L', '@show grukk.hurt R',
  ': Tubuh itu rebah untuk kedua kalinya. Sesuatu yang hitam dan tipis terlepas dari tengkuknya, seperti benang jahit yang putus.',
  '@expr grukk sad',
  'grukk.sad: ...Manusia sungai.',
  'sam.surprised: Kau mengenalku.',
  'grukk.sad: Grukk mati dengan benar, waktu itu. Lalu ada yang menjahit Grukk berdiri lagi. Dipakai. Seperti sarung tangan.',
  'grukk.sad: Di dalam... dingin. Tapi Grukk dengar semuanya.',
  'sam.sad: Maaf. Dua kali.',
  'grukk.smile: Kali ini... terima kasih.',
  '@dissolve R', '@wait 600',
  '@show raven.serious R',
  ': Old Raven tidak melihat mayatnya. Ia melihat batunya. Di batu itu, sebuah retakan baru merayap dari bawah ke atas.',
  '@show sya.serious L',
  'sya.serious: Pak Tua. Sekarang. Batu apa itu?',
  'raven.sad: Pasak. Dan seharusnya ia tidak bisa retak.',
  '@sfx stomp', '@shake 3',
  ': Dari bawah Greenwood, sangat dalam, terdengar tiga ketukan. Pelan. Teratur. Seperti jantung yang baru ingat cara berdetak.',
  '@stake 0 b', '@rbj s1', '@lore rb_stake', '@boss rb_grukk', '@rbch 0'
],

/* ---------- BAB II: Reruntuhan Kuno ---------- */
rb1_0: [
  '@bg game', '@music none', '@amb wind', '@fx dust',
  '@title ' + T2 + 'BAB II|Kata yang Dipotong',
  ': Reruntuhan Aldermere, kerajaan pertama. Raven yang memilih jalan ke sini. Ia tidak menjelaskan kenapa ia hafal jalannya.',
  '@show sya.normal L', '@show sam.confused R',
  'sya.normal: Perpustakaan. Atau bekasnya.',
  'sam.confused: Bukunya masih utuh. Dua ratus tahun, dan tidak ada yang menjarahnya?',
  'sya.serious: Bukan tidak dijarah. Lihat halamannya.',
  ': Di setiap halaman, di setiap buku, ada satu lubang kecil yang rapi. Satu kata, dipotong dengan pisau. Selalu kata yang sama panjangnya.',
  'sam.serious: Seseorang membaca semua buku di kerajaan ini hanya untuk membuang satu kata.',
  '@show raven.normal R',
  'raven.normal: Bukan seseorang. Sebuah profesi.',
  'sya.confused: Profesi.',
  'raven.sad: Juru Hapus. Mereka dibayar kerajaan untuk memastikan satu nama tidak pernah tertulis utuh. Guruku yang terakhir. Aku... muridnya yang malas.',
  '@show sam.angry L',
  'sam.angry: Kau tahu. Di hutan itu kau sudah tahu.',
  'raven.serious: Aku tahu ada pasak. Aku tidak tahu pasaknya bisa retak, karena itu berarti hal lain sudah terjadi lebih dulu, dan aku belum mau percaya hal itu.',
  '@show sya.serious L',
  'sya.serious: Hal apa?',
  'raven.closed: Nanti. Kalau aku salah, aku tidak ingin kalian membawa-bawa kesalahanku.',
  '@rbj s2', '@music cave'
],
rb1_2: [
  '@bg game', '@music none', '@fx dust',
  ': Di Lorong Jebakan, satu dinding luput dari pisau para Juru Hapus. Sebuah mural.',
  ': Sepuluh tonggak batu. Di atas tiap tonggak, seekor naga. Di bawah semuanya, sesuatu yang dicat hitam pekat dengan tiga pasang mata.',
  '@show sya.fear L', '@show sam.serious R',
  'sya.fear: Tiga kepala.',
  'sam.serious: Sembilan naganya dicoret. Bukan catnya yang pudar. Dicoret. Baru.',
  'sya.serious: Coretan paling baru di naga yang perak.',
  ': SAM tidak berkata apa-apa. Tangannya tahu persis sudah berapa hari sejak naga perak itu mati.',
  '@show raven.sad R',
  'raven.sad: Seseorang datang ke sini dan menghitung. Setiap naga yang gugur, satu coretan.',
  'raven.normal: Di bawah muralnya ada tulisan. Sebagian dipotong. Yang tersisa hanya awalnya.',
  ': "...dan yang lapar bernama VOR."',
  '@sfx stomp', '@shake 2',
  ': Lantai bergetar begitu SAM selesai membacanya dalam hati.',
  'raven.angry: Jangan diucapkan. Tidak keras-keras. Tidak pernah bertiga.',
  '@flag rb_vor', '@lore rb_vor', '@music cave'
],
rb1_4_pre: [
  '@bg game', '@music none',
  ': Sarang di Ruang Ratu dibangun mengelilingi pasak kedua. Arachne duduk di atasnya, diam, kaki-kakinya terlipat seperti tangan orang berdoa.',
  '@show sam.serious L', '@show arachne.normal R',
  'sam.serious: Ia juga dijahit.',
  'arachne.normal: ...Bau abu. Bau sayap perak. Kau membawa dua-duanya, pemburu.',
  '@show sya.surprised L',
  'sya.surprised: Yang ini masih bisa bicara.',
  'arachne.sad: Yang menjahitku meninggalkan sedikit dari aku. Supaya aku tahu apa yang kujaga, dan untuk siapa.',
  'arachne.angry: Di belakangku ada telur-telurku. Mereka belum mati. Ia berjanji tidak menyentuh mereka selama aku berdiri di sini.',
  '@show sam.sad L',
  'sam.sad: Ia berbohong padamu.',
  'arachne.sad: Aku tahu. Tapi seorang ibu berdiri di tempat yang masih ada kemungkinannya.',
  '@music boss_arachne'
],
rb1_4_end: [
  '@bg game', '@music none',
  '@show sam.hurt L', '@show arachne.hurt R',
  ': Benang hitam di tengkuk Arachne putus. Tubuhnya melipat pelan, menutupi telur-telurnya untuk terakhir kali.',
  'arachne.sad: Sarangnya melilit batu itu. Kalau kau bakar benangnya, batu itu ikut roboh. Kalau kau biarkan, anak-anakku menetas di reruntuhan ini dan kalian manusia akan menyebutnya wabah.',
  'arachne.smile: Tidak ada pilihan yang bersih, pemburu. Selamat datang di pekerjaanku.',
  '@dissolve R',
  '@show sya.serious L', '@show raven.serious R',
  'sya.serious: Sutra ratunya saja cukup untuk membeli separuh kamp. Dan Elena bilang jalan dagang lewat sini.',
  'raven.serious: Dan pasaknya berdiri karena sarang itu menahannya.',
  { choice: [
    { t: 'Biarkan sarangnya. Pasak ini harus tetap berdiri.', do: ['@flag rb_c1_keep', '@unflag rb_c1_burn', '@stake 1 h', '@rep naga 1', '@rep folk -1',
      '@show sam.serious L',
      'sam.serious: Kita pasang tanda bahaya di jalan. Pedagang bisa memutar.',
      'sya.normal: Elena akan mengomel.',
      'sam.normal: Elena selalu mengomel.'] },
    { t: 'Bakar sarangnya. Jalan ini harus aman bagi kamp.', do: ['@flag rb_c1_burn', '@unflag rb_c1_keep', '@stake 1 b', '@rep folk 2', '@mat m1c 2', '@gold 600',
      '@sfx fire', '@flash',
      ': Api memakan sutra dalam beberapa tarikan napas. Pasak kedua miring, lalu rebah, dan retakannya terdengar sampai ke tulang.',
      'raven.closed: ...Dua.'] }
  ] },
  ': Sya menemukan lempeng batu kecil yang dipakai Arachne sebagai alas telur. Ada satu baris ukiran yang selamat.',
  ': "Tiga kepala, satu lapar. Sepuluh pasak, satu nyanyian. Selama masih ada yang bernyanyi, pintu tetap pintu."',
  '@show sam.confused L',
  'sam.confused: Nyanyian.',
  'raven.sad: Naga perak bernyanyi ketika malam cerah. Para petani menyebutnya suara bintang.',
  ': SAM mengingat sebelas tahun malam cerah. Ia tidak pernah bertanya siapa yang bernyanyi.',
  '@rbj s3', '@lore rb_song', '@boss rb_arachne', '@rbch 1'
],

/* ---------- BAB III: Dungeon Gelap ---------- */
rb2_0: [
  '@bg game', '@music none', '@amb wind',
  '@title ' + T2 + 'BAB III|Raja yang Terikat',
  ': Di bawah reruntuhan Aldermere ada penjara, dan di bawah penjara ada sesuatu yang tidak dibangun untuk menahan manusia.',
  '@show sya.serious L', '@show sam.serious R',
  'sya.serious: Sel-selnya dikunci dari luar. Tapi palangnya menghadap ke bawah, ke arah tangga.',
  'sam.serious: Mereka tidak mengurung yang di dalam. Mereka menghalangi yang naik.',
  '@show raven.normal R',
  'raven.normal: Para Penjaga Perjanjian membangunnya. Malgrim yang terakhir memegang kuncinya.',
  '@show sam.sad L',
  'sam.sad: Malgrim.',
  'sam.normal: Aku tidak apa-apa. Aku hanya menghitung. Grukk. Arachne. Kalau polanya benar, aku tahu siapa yang berdiri di dasar tangga ini.',
  '?as_sam sam.sad: Ia mati sebelum menyelesaikan kalimatnya. "Malam itu... siapa yang..."',
  '?as_sam sya.normal: Mungkin kali ini ia selesai.',
  'raven.closed: Atau mungkin kali ini kau tidak ingin mendengarnya.',
  '@rbj s4', '@music castle'
],
rb2_2: [
  '@bg game', '@music none',
  ': Di Aula Siksa tidak ada alat siksa. Yang ada meja-meja panjang, tinta kering, dan ratusan lembar sumpah.',
  '@show sya.confused L', '@show raven.smile R',
  'sya.confused: Mereka menulis sumpah untuk tidak menulis sumpah.',
  'raven.smile: Birokrasi adalah satu-satunya sihir yang benar-benar dikuasai manusia.',
  '@show sam.serious L',
  'sam.serious: Ada satu lembar yang tidak dipotong.',
  ': "Kalau naga terakhir gugur, pasak akan haus. Pasak yang haus bisa diberi minum dengan satu cara lain, dan semoga tidak ada yang cukup putus asa untuk memakainya. S."',
  'sam.sad: Seren. Istri Malgrim.',
  'raven.closed: ...Simpan lembar itu, Sam. Jangan tunjukkan pada orang kamp.',
  ': Raven mengatakannya terlalu cepat. Sya memperhatikan. Sya selalu memperhatikan.',
  '@flag rb_seren_note', '@music castle'
],
rb2_4_pre: [
  '@bg game', '@music none', '@amb wind',
  ': Ruang takhta di dasar tangga. Pasak ketiga berdiri di tempat takhta seharusnya berada. Akar-akar hitam tumbuh dari lantai, melilit pasak itu, dan melilit seorang ksatria yang berlutut di depannya.',
  '@show sam.sad L', '@show malgrim.closed R',
  'sam.sad: Malgrim.',
  '@expr malgrim normal',
  'malgrim.normal: Pemburu dari Lereng Hening. Kau datang untuk membunuhku lagi, atau kali ini kau membawa pertanyaan?',
  'sam.serious: Pertanyaan. "Malam itu, siapa yang..." Kau tidak menyelesaikannya.',
  'malgrim.sad: Siapa yang bernyanyi. Itu saja. Aku ingin tahu apakah kau pernah mendengar siapa yang bernyanyi di atas atapmu setiap malam cerah.',
  'sam.sad: ...Aku mendengar. Aku tidak pernah bertanya.',
  'malgrim.normal: Kami para Penjaga tidak menjaga perbatasan, Nak. Kami menjaga yang di bawah. Dan yang di bawah hanya tidur selama masih ada naga yang bernyanyi untuk pasaknya.',
  'malgrim.sad: Kau membunuh penyanyi terakhir.',
  '@shake 1', '@wait 700',
  ': SAM tidak mundur. Ia sudah mundur dari kalimat itu selama empat puluh malam, dan tidak ada lagi tempat di belakangnya.',
  'sam.sad: Aku tahu.',
  '@show sya.angry L',
  'sya.angry: Ia tidak tahu waktu itu! Kalian semua menyembunyikannya darinya. Glacius, kau, Aurelia sendiri!',
  'malgrim.smile: Benar. Itu sebabnya aku tidak menyalahkannya. Aku hanya menghitung akibatnya.',
  '@show malgrim.hurt R', '@sfx roar', '@shake 2',
  'malgrim.hurt: Akarnya menarik. Ia tidak suka aku bicara. Cabut pedangmu, Nak. Aku akan melawan sekuat yang ia paksa, dan kau akan mengalahkanku, dan sesudah itu aku punya waktu sebentar untuk mengatakan hal yang penting.',
  '@show sam.serious L',
  'sam.serious: Seperti dulu.',
  'malgrim.angry: Tidak. Dulu kau membenciku. Sekarang lakukan dengan benar.',
  '@music boss_malgrim'
],
rb2_4_end: [
  '@bg game', '@music none',
  '@show sam.hurt L', '@show malgrim.hurt R',
  ': Akar-akar itu mengendur. Malgrim masih berlutut, karena hanya akar itulah yang membuatnya tegak.',
  'malgrim.sad: Dengar. Dua hal.',
  'malgrim.normal: Pertama. Masih ada satu yang bisa bernyanyi. Sebutir telur, dibungkus kain biru, dititipkan di gua. Bintang yang menitipkannya. Kalau telur itu sudah menetas, anak itu adalah hal paling berharga dan paling diburu di dunia.',
  '@show sya.surprised L',
  'sya.surprised: Pip.',
  '@show sam.fear L',
  'sam.fear: Luna.',
  'malgrim.normal: Kedua. Jangan percaya siapa pun yang berkata hanya ada satu cara memberi minum pasak. Seren menulis itu sebelum Ordo membunuhnya. Selalu ada lebih dari satu cara, dan yang paling mudah selalu yang paling kejam.',
  ': Old Raven berdiri di ambang pintu ruang takhta. Ia tidak masuk.',
  'malgrim.sad: Sekarang, pemburu. Akar ini akan menjahitku lagi sebelum fajar. Kau bisa memotongnya; aku akan tidur, dan pasak ini kehilangan penjaganya. Atau kau bisa membiarkannya, dan aku akan menahan pasak ini sedikit lebih lama, terjaga, di dalam dingin.',
  'malgrim.smile: Aku tidak akan memberitahumu mana yang kupilih. Dua puluh tahun aku memilih untuk orang lain. Hasilnya kau lihat sendiri.',
  { choice: [
    { t: 'Potong akarnya. Kau sudah berjaga cukup lama.', do: ['@flag rb_c2_free', '@unflag rb_c2_hold', '@stake 2 b', '@rep guard 1', '@sfx hit2', '@flash',
      'malgrim.smile: Seren... aku pulang. Agak terlambat. Seperti biasa.',
      ': Ia menyerahkan pedangnya dengan gagang lebih dulu, seperti ksatria menyerahkan jaga malam pada ksatria berikutnya.',
      '@give runeblade', '@dissolve R',
      ': Pasak ketiga, tanpa penjaga, retak dari puncak ke dasar.'] },
    { t: 'Bertahanlah sedikit lagi. Aku akan kembali untuk mengakhirinya dengan benar.', do: ['@flag rb_c2_hold', '@unflag rb_c2_free', '@stake 2 h', '@rep guard 2',
      'malgrim.sad: ...Kejam. Dan benar.',
      'malgrim.normal: Pedangku tetap di sini bersamaku, kalau begitu. Ambil saat kau kembali. Jangan terlalu lama, Nak. Dingin di dalam sini tidak seperti dingin di luar.',
      '@dim R 0.7',
      ': Akar-akar itu mengencang lagi. Malgrim menutup mata, dan pasak ketiga berhenti retak.'] }
  ] },
  '@show sya.serious L',
  'sya.serious: Kita pulang ke kamp. Sekarang. Kalau Malgrim tahu soal Pip, yang menjahitnya juga tahu.',
  '@show raven.closed R',
  ': Di sepanjang jalan naik, Old Raven tidak mengucapkan sepatah kata pun. Di tangannya ada lembar sumpah Seren. SAM tidak ingat pernah memberikannya.',
  '@rbj s5', '@lore rb_singer', '@boss rb_malgrim', '@rbch 2'
],

/* ---------- BAB IV: Kerajaan Beku ---------- */
rb3_0: [
  '@bg game', '@music none', '@amb fire', '@fx embers',
  '@title ' + T2 + 'BAB IV|Janji di Bawah Es',
  ': Mereka tiba di kamp pengungsi dua hari terlambat. Gerbangnya masih berdiri. Hanya gerbangnya.',
  '@show sam.fear L', '@show kael.hurt R',
  'kael.hurt: Jangan lari ke dalam. Tidak ada yang bisa kau tolong di sana.',
  'sam.fear: Luna?',
  'kael.normal: Hidup. Anak naganya juga. Kubawa keluar lewat celah belakang sebelum jubah merah menutupnya.',
  '@show sya.serious L',
  'sya.serious: Siapa yang menahan gerbang?',
  ': Kael tidak menjawab. Ia mengeluarkan sesuatu dari sakunya: sekeping sisik perak, hangus di satu sisi.',
  'kael.sad: Elena. Empat puluh orang lolos karena ia menolak membuka palang. Ia bilang padaku, "Bilang pada si pemburu, aku akhirnya tahu kenapa aku tidak pernah membuang benda ini."',
  '@show sam.sad L',
  'sam.sad: ...Ia bahkan tidak menyukaiku.',
  'kael.normal: Ia tidak perlu menyukaimu. Ia menjaga gerbang.',
  '@give silverscale',
  '@show luna.cry R',
  'luna.cry: Pip tidak mau berhenti bernyanyi. Aku sudah bilang diam, diam, nanti mereka dengar. Tapi tanahnya memanggil dia, Kak Sam. Dari bawah.',
  '@show pip.sad R',
  ': Naga perak kecil itu meringkuk di gendongan Luna, dan dari tenggorokannya keluar satu nada yang panjang, tipis, dan sangat tua.',
  '@show raven.serious R',
  'raven.serious: Mereka menemukan kamp karena nyanyian itu. Selama anak itu bernyanyi, Veyr bisa mengikutinya seperti asap.',
  '@show sya.angry L',
  'sya.angry: Lalu apa usulmu? Menyumpal mulutnya?',
  'raven.normal: Usulku: utara. Celah es meredam suara. Glacius pernah menjaga jalan itu untuk seorang anak. Biar jalan itu dipakai sekali lagi.',
  '@show kael.serious R',
  'kael.serious: Aku ikut. Aku punya utang pada seekor induk naga, dan aku sudah terlalu tua untuk membayarnya pada alamat yang benar.',
  '@comp kael', '@comp pip', '@rep folk 1', '@meet kael', '@meet luna', '@meet pip', '@rbj s6', '@lore rb_elena', '@music frozen'
],
rb3_2: [
  '@bg game', '@music none', '@fx snow',
  ': Di Lekuk Es, Pip berhenti bernyanyi untuk pertama kalinya sejak kamp.',
  '@show luna.surprised L',
  'luna.surprised: Dia dengar sesuatu.',
  ': Dari kedalaman gletser, sebuah nada menjawab. Jauh lebih rendah. Seperti gunung yang bersenandung dengan mulut tertutup.',
  '@show sya.confused L', '@show raven.normal R',
  'sya.confused: Itu bukan naga.',
  'raven.normal: Itu pasak keempat. Pasak ikut bernyanyi kalau ada yang memulai. Begitulah seharusnya cara kerjanya.',
  '@show kael.serious R',
  'kael.serious: Di Ordo, kami diajari bahwa nyanyian naga adalah mantra yang memanggil badai. Kami menutup telinga dengan lilin sebelum berburu.',
  '@show sam.sad L',
  'sam.sad: Aku tidak pernah menutup telinga. Aku hanya tidak pernah bertanya.',
  'kael.normal: Itu lebih buruk, pemburu. Aku tahu, karena aku melakukan dua-duanya.',
  '@music frozen'
],
rb3_4_pre: [
  '@bg game', '@music none', '@fx snow',
  ': Benteng Musim Dingin. Glacius berdiri di atas pasak keempat seperti patung yang dipahat di tempat. Es di tubuhnya hitam di bagian dalam.',
  '@show sam.sad L', '@show glacius.normal R',
  'glacius.normal: Celah ini tertutup.',
  'sam.sad: Kau mengatakan itu juga, dulu.',
  'glacius.normal: Celah ini tertutup. Aku menunggu Bintang.',
  '@show sya.sad L',
  'sya.sad: Ia tidak mengenalimu. Yang tersisa hanya sumpahnya.',
  '@show luna.fear L',
  'luna.fear: Kak Sam, jangan. Dia cuma menunggu seseorang.',
  '@show sam.serious L',
  'sam.serious: Aku tahu ia menunggu siapa. Dan aku tahu kenapa ia tidak akan pernah datang.',
  'glacius.angry: CELAH INI TERTUTUP.',
  '@sfx roar', '@shake 2', '@music boss_glacius'
],
rb3_4_end: [
  '@bg game', '@music none', '@fx snow',
  '@show sam.hurt L', '@show glacius.hurt R',
  ': Glacius jatuh berlutut. Benang hitam di tengkuknya masih utuh; es menahannya di tempat.',
  'glacius.hurt: Celah... ini...',
  '@show pip.normal L',
  ': Pip turun dari gendongan Luna. Tidak ada yang sempat menahannya. Ia berjalan ke kaki raksasa es itu, mendongak, dan bernyanyi.',
  '@sfx sparkle',
  '@expr glacius surprised',
  'glacius.surprised: ...Bintang?',
  'glacius.sad: Bukan. Lebih kecil. Tapi nadanya sama.',
  'glacius.smile: Kalau begitu janjiku belum selesai. Bagus. Aku tidak tahu harus jadi apa kalau janjiku selesai.',
  ': Benang hitam itu membeku, lalu pecah seperti kaca. Glacius meletakkan kedua tangannya di atas pasak, dan es merambat dari jarinya sampai menutup seluruh batu itu.',
  'glacius.normal: Pergilah. Celah ini tertutup. Kali ini, sungguh-sungguh.',
  '@dim R 0.7', '@stake 3 h', '@rep guard 1', '@rep naga 1',
  '@show sya.smile L',
  'sya.smile: Satu pasak bertahan. Kita bisa melakukan ini, Sam.',
  '@show raven.serious R',
  ': Old Raven menatap Pip sangat lama. Bukan seperti orang menatap anak kecil. Seperti orang menatap kunci.',
  'raven.normal: Ya. Jelas bisa dilakukan.',
  '@show kael.serious R',
  ': Di luar benteng, seekor elang pembawa pesan Ordo menunggu di tiang gerbang. Di kakinya, sehelai kain merah.',
  'kael.serious: Tulisan tangan Inkuisitor. "Pemburu. Aku punya sesuatu yang kau kira sudah kau kubur. Datanglah ke Gurun, dan bawa anak yang bernyanyi itu. Aku hanya ingin ia mendengar ibunya sekali lagi."',
  '@show sam.angry L',
  'sam.angry: Ibunya sudah mati.',
  'kael.normal: Itulah yang membuat surat ini menakutkan.',
  '@rbj s7', '@boss rb_glacius', '@rbch 3'
],

/* ---------- BAB V: Kerajaan Gurun ---------- */
rb4_0: [
  '@bg game', '@music none', '@amb wind', '@fx dust',
  '@title ' + T2 + 'BAB V|Ratu Tanpa Bayangan',
  ': Gurun Selatan. Di sini matahari berdiri tegak lurus, dan orang-orang kota tua percaya bahwa bayangan adalah bagian diri yang bisa digadaikan.',
  '@show sya.normal L', '@show sam.confused R',
  'sya.normal: Aku lahir di selatan gurun ini. Nenekku bilang, jangan pernah menawar dengan sesuatu yang tidak punya bayangan.',
  'sam.confused: Kenapa?',
  'sya.serious: Karena ia sudah pernah menjual miliknya, dan sekarang ia mencari milikmu.',
  '@show kael.serious R',
  'kael.serious: Jejak Ordo. Tapi berantakan. Ini bukan barisan; ini orang lari.',
  '@show maren.hurt R',
  ': Di balik bukit pasir, seorang perempuan berjubah merah robek mengangkat tangannya yang kosong. Di belakangnya, selusin prajurit Ordo tanpa senjata.',
  'maren.hurt: Jangan panah. Kami sudah tidak punya apa-apa yang pantas dipanah.',
  'maren.normal: Kapten Maren, Barisan Ketiga. Mantan. Aku butuh sebelas tahun lebih lama dari Kael untuk muntah.',
  '@show sam.angry L', '@shake 1',
  'sam.angry: Barisan Ketiga. Barisan Ketiga yang membakar Lereng Hening.',
  'maren.sad: ...Ya. Aku memegang obor di sisi timur. Aku berumur tujuh belas, dan aku berteriak "naga" paling keras karena aku paling takut.',
  'maren.serious: Aku tidak minta dimaafkan. Aku minta didengar selama satu menit, karena aku baru saja melihat apa yang Veyr simpan di Istana Kalajengking, dan sesudah itu terserah pedangmu.',
  { choice: [
    { t: 'Bicara. Satu menit.', do: ['@flag rb_c4_spare', '@unflag rb_c4_exile', '@rep ordo 2',
      'maren.normal: Ia punya orang mati di sana. Berjalan. Istrinya. Anak perempuannya. Ia menyisir rambut mereka setiap pagi dan mereka tidak berkedip.',
      'maren.fear: Ia bilang Raja di Bawah mengembalikan mereka, dan akan mengembalikan semua orang, kalau pasaknya dicabut. Separuh barisan percaya. Separuh lagi kau lihat di belakangku.',
      'sam.serious: Kalian ikut kami sampai istana. Tanpa senjata.',
      'maren.normal: Dengan senang hati. Senjata tidak banyak gunanya melawan apa yang kulihat.',
      '@comp maren', '@meet maren'] },
    { t: 'Tidak ada menit untuk Barisan Ketiga. Pergi, sebelum aku berubah pikiran.', do: ['@flag rb_c4_exile', '@unflag rb_c4_spare', '@rep ordo -2', '@rep folk 1',
      'maren.sad: Adil.',
      'maren.normal: Kalau begitu dengar ini sambil aku berjalan: jangan percaya apa pun di istana itu yang memanggilmu dengan suara orang yang kau cintai.',
      ': Mereka berjalan ke utara, tanpa air. SAM tidak menoleh. Sya menoleh, satu kali.', '@meet maren'] }
  ] },
  '@rbj s8', '@music village'
],
rb4_2: [
  '@bg game', '@music none', '@fx dust',
  ': Lorong Makam. Dindingnya penuh nama, dan di bawah tiap nama: tahun wabah.',
  '@show sya.sad L', '@show sam.serious R',
  'sya.sad: Wabah pasir, enam puluh tahun lalu. Nenekku kehilangan tiga saudara.',
  ': Di ujung lorong ada dua nisan yang dirawat dan diberi bunga kering. ILSE VEYR. MIRA VEYR, UMUR ENAM TAHUN.',
  'sam.serious: Ia punya anak.',
  '@show kael.sad R',
  'kael.sad: Kami semua tahu. Tidak ada yang berani menyebutnya. Ordo menerima anak yatim, janda, orang yang rumahnya terbakar, dan Veyr selalu tahu persis kalimat apa yang ingin mereka dengar.',
  ': Di antara dua nisan itu ada lubang di lantai, sempit, seukuran anak-anak. Dari dalamnya naik udara dingin dan tiga bisikan yang hampir seperti kata-kata.',
  '@show raven.serious R',
  'raven.serious: Di sinilah ia jatuh, waktu kecil. Dan di sinilah sesuatu menemukannya.',
  ': Di bibir lubang itu seseorang menggores satu suku kata dengan kuku, ratusan kali, saling tindih.',
  ': "THA. THA. THA. THA."',
  '@sfx stomp', '@shake 2',
  '@show sya.fear L',
  'sya.fear: Yang berbisik.',
  '@flag rb_tha', '@lore rb_tha', '@music village'
],
rb4_4_pre: [
  '@bg game', '@music none', '@amb wind',
  ': Istana Kalajengking. Di aula utama, pada tengah hari, segala sesuatu punya bayangan kecuali perempuan bermahkota yang duduk di atas pasak kelima.',
  '@show sam.serious L', '@show zahra.normal R',
  'zahra.normal: Tamu. Dua ratus tahun, dan akhirnya ada tamu yang datang dengan kaki sendiri.',
  'sam.serious: Kau bukan jahitan.',
  'zahra.smile: Tidak, sayang. Aku tidak pernah mati, jadi tidak ada yang perlu dijahit. Aku menggadaikan bayanganku pada pasak ini supaya ia punya sesuatu untuk dipegang. Sebagai gantinya, aku tidak boleh pergi dan tidak boleh selesai.',
  '@show veyr.smile R',
  ': Dari balik takhta, seorang lelaki berkerudung merah melangkah keluar, dan untuk pertama kalinya dalam sebelas tahun SAM berdiri sepuluh langkah dari orang yang membakar desanya.',
  'veyr.smile: Anak sungai. Kau tumbuh persis seperti yang kubutuhkan.',
  '@show sam.angry L', '@shake 2',
  'sam.angry: VEYR!',
  'veyr.normal: Simpan itu. Aku tidak datang untuk bertarung; aku tidak pernah pandai bertarung. Aku datang untuk berterima kasih.',
  'veyr.smile: Dua ratus tahun, dan Ordo-ku tidak sanggup menemukan yang terakhir. Terlalu sabar, terlalu pandai bersembunyi di balik wujud perempuan. Lalu kau datang, dengan dendam yang kutanam sendiri, dan kau menyelesaikannya untukku.',
  '@show sya.angry L',
  'sya.angry: Tutup mulutmu.',
  'veyr.sad: Aku tidak mengejeknya, Nona. Aku iri. Ia sempat memegang tangan orang yang ia cintai waktu orang itu pergi. Aku tidak.',
  'veyr.normal: Mana anak yang bernyanyi itu? ...Tidak kau bawa masuk. Bijak. Tidak apa. Ratu Zahra, bayanganmu kutebus. Kau bebas.',
  '@show zahra.fear R',
  'zahra.fear: Jangan. Kalau bayanganku kembali, pasaknya...',
  '@sfx bolt', '@flash', '@shake 3',
  ': Bayangan itu kembali ke kaki Zahra seperti air hitam. Dan ia bukan lagi miliknya.',
  '@show zahra.angry R',
  'zahra.angry: Lari, anak-anak. Yang berdiri ini bukan aku lagi.',
  '@meet veyr', '@music boss_arachne'
],
rb4_4_end: [
  '@bg game', '@music none',
  '@show sam.hurt L', '@show zahra.hurt R',
  ': Zahra rebah, dan bayangannya terlepas seperti selimut yang ditarik.',
  'zahra.sad: Dua ratus tahun aku menginginkan ini. Selesai. Ternyata rasanya sepi.',
  'zahra.normal: Dengar, pemburu. Lelaki itu mendengar tiga suara, tapi ia hanya percaya satu: yang di tengah. Jangan berdebat dengannya soal janji. Tunjukkan saja mata mereka.',
  '@dissolve R',
  ': Pasak kelima, kehilangan bayangan yang memegangnya, tenggelam ke dalam pasir sampai hilang.',
  '@stake 4 b',
  '@show veyr.normal R',
  ': Di balkon atas, Veyr menggandeng tangan seorang anak perempuan kecil. Anak itu tidak berkedip. Rambutnya disisir sangat rapi.',
  'veyr.smile: Sampai jumpa di tempat yang lebih tinggi, anak sungai. Mira, beri salam.',
  ': Anak itu tidak memberi salam.',
  '@hide R',
  '?rb_c4_spare maren.sad: Itu bukan Mira. Aku menggendong Mira waktu ia masih hidup. Mira tidak bisa diam lebih dari tiga detik.',
  '?rb_c4_exile sya.sad: Anak itu tidak bernapas, Sam. Ia menggandeng sesuatu yang tidak bernapas dan menyebutnya putrinya.',
  '@show sam.serious L', '@show sya.sad R',
  'sam.serious: Ia tidak jahat karena ingin menang. Ia jahat karena tidak sanggup berpamitan.',
  'sya.sad: Itu jenis yang paling sulit dihentikan.',
  'sam.sad: Aku tahu. Aku hampir menjadi jenis itu.',
  '@rbj s9', '@boss rb_zahra', '@rbch 4'
],

/* ---------- BAB VI: Wilayah Vulkanik ---------- */
rb5_0: [
  '@bg game', '@music none', '@amb fire', '@fx embers',
  '@title ' + T2 + 'BAB VI|Tungku yang Hidup',
  ': Lereng Abu. Asap naik dari kawah dalam tiga tiang yang sejajar, terlalu rapi untuk gunung.',
  '@show sya.confused L', '@show tio.serious R',
  ': Tio si pandai besi menunggu mereka di jalan, dengan palu di bahu dan wajah orang yang sudah memutuskan sesuatu.',
  'tio.serious: Aku ikut naik. Jangan tanya kenapa dulu.',
  'sya.confused: Kau tidak pernah meninggalkan tungkumu.',
  'tio.normal: Itu bukan tungkuku. Tungkuku tiruan. Yang asli ada di atas sana, dan guruku yang menyalakannya untuk Ordo, empat puluh tahun lalu.',
  '@show sam.serious L',
  'sam.serious: Rantai sigil.',
  'tio.sad: Empat rantai untuk seekor naga merah. Guruku bilang itu pesanan kerajaan. Ia gantung diri waktu tahu untuk apa. Aku mewarisi palunya dan tidak pernah naik ke sana.',
  '?rb_ddead tio.sad: Kudengar naga merah itu mati di tanganmu. Rantainya tidak. Besi sebaik itu tidak ikut mati.',
  '?rb_dfree tio.normal: Kudengar kau mematahkan rantainya dengan tangan kosong. Aku melihat bekas di telapakmu. Guruku akan menangis. Lalu ia akan bertanya bagaimana rasanya.',
  '?rb_dchain tio.normal: Kudengar di bawah kuil masih ada yang terikat dengan besi buatan guruku. Suatu hari, itu juga urusanmu.',
  'tio.serious: Ada yang menyalakan tungku itu lagi. Aku ingin lihat siapa, dan aku ingin lihat apa yang sedang ditempa.',
  '@meet tio', '@rbj s10', '@music village'
],
rb5_2: [
  '@bg game', '@music none', '@fx embers',
  ': Di Padang Geiser, tanah mengembuskan uap dalam irama. Kael yang pertama menyadari bahwa itu bukan irama acak.',
  '@show kael.serious R', '@show sya.serious L',
  'kael.serious: Tiga. Jeda. Tiga. Jeda.',
  'sya.serious: Seperti di Greenwood. Tiga ketukan.',
  '@show raven.normal R',
  'raven.normal: Tiga jantung, kalau mau tepat. Ia punya satu untuk tiap kepala.',
  '@show sam.serious L',
  'sam.serious: "Ia." Kau terus bilang "ia". Kau tahu namanya utuh, Raven.',
  'raven.closed: Aku satu-satunya orang hidup yang tahu. Itu bukan kehormatan. Itu penyakit yang diwariskan.',
  '?rb_cmp_maren maren.normal: Di Ordo kami menyebutnya Raja di Bawah. Veyr melarang kami memberi nama lain. Sekarang aku paham itu bukan kesalehan. Itu kehati-hatian.',
  '@show luna.normal L',
  'luna.normal: Pip bilang yang di bawah itu tidak marah.',
  '@show sya.confused L',
  'sya.confused: Pip... bilang?',
  '@show luna.normal L',
  'luna.normal: Pip bilang yang di bawah itu lapar, dan yang lapar tidak perlu marah. Sama seperti aku tidak marah pada roti.',
  ': Tidak ada yang tertawa.',
  '@music village'
],
rb5_4_pre: [
  '@bg game', '@music none', '@amb fire', '@fx embers',
  ': Jantung Tungku. Ignis tidak lagi berbentuk roh; ia dijahit ke dalam tungku itu sendiri, dan dadanya adalah pintu api.',
  ': Di atas landasan, Ordo meninggalkan pekerjaan yang belum selesai: mata rantai seukuran rumah, dari besi yang berwarna seperti malam.',
  '@show tio.fear L', '@show sam.serious R',
  'tio.fear: Itu bukan rantai untuk naga.',
  'sam.serious: Lalu untuk apa?',
  'tio.sad: Untuk pasak. Mereka tidak mau menunggu pasaknya retak sendiri. Mereka mau mencabutnya.',
  '@show ignis.hurt R',
  'ignis.hurt: Pemburu... kau lagi. Bagus. Dulu kau mematahkan rantaiku dan aku sempat tersenyum. Itu ingatan terakhirku yang hangat.',
  'ignis.angry: Sekarang aku tungku. Mereka memberiku makan tulang.',
  '?rb_ddead ignis.sad: Tulang merah. Besar. Aku mengenalinya. Ia dulu satu-satunya yang apinya lebih tua dariku.',
  'ignis.angry: Padamkan aku. Tapi dengar: pasak keenam berdiri di dalam dadaku. Kalau aku padam, ia dingin, tapi berdiri. Kalau aku dibiarkan menyala...',
  '@sfx roar', '@shake 2',
  'ignis.angry: ...AKU TIDAK BISA BERHENTI!',
  '@lore rb_chain', '@music boss_ignis'
],
rb5_4_end: [
  '@bg game', '@music none', '@fx embers',
  '@show sam.hurt L', '@show ignis.hurt R',
  ': Api di dada Ignis mengecil sampai seukuran lilin. Pasak keenam berpijar merah di dalamnya, utuh.',
  'ignis.sad: Sekarang. Selagi aku kecil.',
  '@show tio.serious L',
  'tio.serious: Tunggu. Sam, lihat apinya. Itu api roh yang sudah empat puluh tahun makan besi sigil dan tulang naga. Aku tidak akan pernah melihat panas seperti itu lagi seumur hidup.',
  '?rb_ddead tio.normal: Dan di landasan itu ada taring naga merah. Satu tempaan. Satu saja. Aku bisa membuatkanmu bilah yang ingat cara menggigit naga.',
  '?!rb_ddead tio.normal: Dan di landasan itu ada taring naga tua yang mereka gali dari gunung. Satu tempaan. Satu saja. Aku bisa membuatkanmu bilah yang ingat cara menggigit naga.',
  'tio.sad: Tapi kalau kupakai api itu untuk menempa, ia akan menyala lagi, sepenuhnya, sebentar. Dan pasaknya tidak akan tahan.',
  'ignis.smile: Pandai besi yang jujur. Gurumu pasti orang baik yang malang.',
  { choice: [
    { t: 'Padamkan. Pasak ini lebih penting dari pedang mana pun.', do: ['@flag rb_c5_quench', '@unflag rb_c5_forge', '@stake 5 h', '@rep guard 1', '@rep naga 1',
      '@sfx ice', '@fx none',
      'ignis.smile: Dingin. Akhirnya. Terima kasih... dua kali.',
      '@dissolve R',
      'tio.sad: ...Ya. Itu benar. Aku hanya ingin sekali saja membuat sesuatu yang tidak kusesali.',
      '@show sam.normal R',
      'sam.normal: Kau membuat separuh pedang di kamp, Tio. Tidak ada yang menyesalinya.',
      'tio.smile: Itu kalimat terpanjang yang pernah kau ucapkan padaku.'] },
    { t: 'Tempa bilahnya, Tio. Kita butuh sesuatu yang bisa membunuh yang di bawah.', do: ['@flag rb_c5_forge', '@unflag rb_c5_quench', '@stake 5 b', '@rep ordo 1',
      '@sfx clang', '@flash', '@sfx clang', '@shake 2', '@sfx clang',
      ': Tiga pukulan. Api Ignis menyala setinggi kawah, dan untuk sesaat roh itu tertawa seperti di tungku-tungku Emberfall dulu.',
      'ignis.happy: Ya! Kalau harus habis, habislah sebagai api tempa, bukan api penjara!',
      '@dissolve R',
      ': Ketika cahayanya surut, pasak keenam sudah meleleh menjadi kaca hitam. Di tangan Tio ada sebilah pedang melengkung, bergerigi, masih berasap.',
      'tio.serious: Taring Naga. Jangan pernah bilang padaku untuk apa akhirnya kau pakai.',
      '@give fangblade'] }
  ] },
  '@show sya.serious L', '@show raven.serious R',
  'raven.serious: Enam pasak sudah kita datangi. Empat lagi. Gunung Naga berikutnya.',
  'sya.serious: Kau menghitungnya seperti orang yang sedang menunggu angka tertentu, Pak Tua.',
  'raven.smile: Aku pustakawan, Nona. Kami menghitung segalanya.',
  '@rbj s11', '@boss rb_ignis', '@rbch 5'
],

/* ---------- BAB VII: Gunung Naga ---------- */
rb6_0: [
  '@bg game', '@music none', '@amb wind',
  '@title ' + T2 + 'BAB VII|Sayap Perak Kedua',
  ': Kaki Gunung Naga. Pagi cerah, tanpa awan.',
  '@show sam.surprised L',
  ': Dan di langit, di atas puncak, sesuatu berwarna perak membuka sayapnya.',
  '@sfx roar', '@shake 1',
  ': SAM menjatuhkan pedangnya. Ia tidak sadar tangannya terbuka.',
  'sam.fear: ...Aurelia?',
  '@show sya.sad R',
  'sya.sad: Sam.',
  'sam.fear: Itu perak. Kau lihat sendiri. Itu perak!',
  'sya.serious: Aku lihat. Ambil pedangmu.',
  '@show pip.fear R',
  ': Pip tidak bernyanyi menyambut sayap itu. Pip bersembunyi.',
  '@show raven.serious R',
  'raven.serious: Namanya Kaelith. Kakak Aurelia. Ia gugur enam puluh tahun lalu di lereng ini, dengan tiga tombak Ordo di lehernya. Kalau ia terbang sekarang, kau sudah tahu siapa yang menerbangkannya.',
  '@show sam.sad L',
  'sam.sad: Ia tidak pernah bilang ia punya kakak.',
  'raven.normal: Ia tidak pernah bilang banyak hal. Kalian mirip dalam hal itu.',
  '@show kael.sad R',
  'kael.sad: Tiga tombak. Yang ketiga milikku. Itu perburuan pertamaku. Kapten memberiku minum sesudahnya dan bilang aku sudah jadi laki-laki.',
  'sam.normal: ...Pedangku. Ya.',
  '@rbj s12', '@music lair'
],
rb6_2: [
  '@bg game', '@music none', '@fx embers',
  ': Di Tebing Membara, Sya berjalan paling belakang, tepat di belakang Old Raven. Bukan kebetulan.',
  '@show sya.serious L', '@show raven.normal R',
  'sya.serious: Lembar sumpah Seren. Kau masih menyimpannya.',
  'raven.normal: Arsip harus disimpan seseorang.',
  'sya.serious: "Pasak yang haus bisa diberi minum dengan satu cara lain." Cara apa, Raven?',
  'raven.closed: ...',
  'sya.angry: Aku bukan Sam. Aku tidak berhenti bertanya hanya karena jawabannya mungkin menyakitkan.',
  'raven.sad: Tidak. Kau memang bukan. Itu sebabnya aku lebih takut padamu daripada padanya.',
  'raven.normal: Pasak minum nyanyian. Nyanyian datang dari naga yang hidup. Tapi ada naskah lama tentang seekor naga yang diikat pada pasaknya: tidur, tidak mati, bernyanyi dalam tidurnya, selamanya. Satu naga cukup untuk sepuluh pasak, kalau ia tidak pernah berhenti.',
  'sya.fear: Selamanya.',
  'raven.sad: Seren menyebutnya cara yang paling kejam. Ia tidak menyebutnya cara yang salah.',
  ': Di depan, Luna tertawa karena Pip mencoba menangkap abu dengan mulutnya.',
  'sya.angry: Kalau kau menyentuh anak itu...',
  'raven.normal: Aku tidak menyentuh apa pun. Aku hanya membaca, Nona. Itu saja yang pernah kulakukan seumur hidup.',
  '@flag rb_sya_knows', '@lore rb_rite', '@music lair'
],
rb6_4_pre: [
  '@bg game', '@music none', '@amb wind',
  ': Puncak Argent. Pasak ketujuh berdiri di tepi jurang, dan di atasnya bertengger seekor wyvern perak.',
  ': Dari dekat, peraknya kusam. Jahitan hitam berjalan di sepanjang lehernya, tepat di tiga tempat.',
  '@show sam.sad L', '@show kaelith.normal R',
  'sam.sad: Kau bukan dia.',
  'kaelith.normal: ...Bukan. Tapi kau berharap. Aku bisa mencium harapan. Baunya seperti luka yang digaruk.',
  'kaelith.sad: Kau yang membunuh adikku.',
  'sam.sad: Ya.',
  'kaelith.normal: Bagus. Kau tidak menawar. Yang menjahitku berkata kau akan menawar. Ia bilang, "Tawarkan padanya adiknya kembali, dan ia akan mencabut pasak ini sendiri."',
  '@show suara.smile R',
  'suara.smile: Dan tawaran itu masih berlaku, Sam. Kau lihat sendiri aku bisa. Perak, hangat, memanggil namamu. Kau hanya perlu berhenti menghalangi.',
  '@show sam.angry L', '@shake 1',
  'sam.angry: Ia memintaku mengingatnya di langit malam. Bukan memakainya.',
  'suara.normal: Sayang sekali. Kau lebih membosankan dari si Inkuisitor.',
  '@show kaelith.angry R', '@sfx roar', '@shake 3',
  'kaelith.angry: Lawan aku, pembantai naga. Lakukan pada tubuh ini apa yang sudah kau latih seumur hidup. Sekali ini saja, itu perbuatan baik.',
  '@music lastdragon'
],
rb6_4_end: [
  '@bg game', '@music none', '@amb wind',
  '@show sam.hurt L', '@show kaelith.hurt R',
  ': Kaelith jatuh di tepi jurang. Sayapnya terlipat seperti tangan.',
  'kaelith.hurt: Jahitannya masih memegang. Sebentar lagi aku berdiri dan kita ulangi semuanya.',
  '@show pip.sad L',
  ': Pip merangkak keluar dari balik batu. Ia mendekati moncong raksasa itu, gemetar, dan menyentuhkan hidungnya.',
  'kaelith.surprised: ...Kecil sekali. Dan kau bernyanyi seperti dia.',
  'kaelith.sad: Pemburu. Anak ini bisa bernyanyi untukku. Nyanyian akan memutus jahitannya dengan lembut, dan aku akan tidur di atas pasak ini seperti seharusnya; pasaknya akan bertahan. Tapi nyanyian itu panjang, dan selama ia bernyanyi, ia tidak mendengar apa pun selain aku.',
  'kaelith.normal: Atau pedangmu. Cepat. Bersih. Pasaknya ikut jatuh bersamaku ke jurang.',
  { choice: [
    { t: 'Bernyanyilah, Pip. Aku menjagamu.', do: ['@flag rb_c6_sing', '@unflag rb_c6_blade', '@stake 6 h', '@rep naga 2',
      '@sfx sparkle', '@fx light', '@music aurelia',
      ': Nada itu naik, tipis, lalu penuh. Jahitan hitam di leher Kaelith lepas satu per satu, tanpa suara.',
      'kaelith.smile: Itu lagu pengantar tidur ibu kami. Aurelia selalu salah di bait kedua. Anak ini juga.',
      '@dim R 0.7',
      ': Wyvern perak itu memejamkan mata di atas pasak ketujuh, dan pasak itu bersenandung menjawab.'] },
    { t: 'Tutup matamu, Pip. Ini bagianku.', do: ['@flag rb_c6_blade', '@unflag rb_c6_sing', '@stake 6 b', '@rep guard 1',
      '@sfx hit2', '@flash', '@shake 3',
      'kaelith.smile: Bersih. Ia benar tentangmu. Kau memang pandai dalam hal ini.',
      '@dissolve R',
      ': Tubuh perak itu meluncur ke jurang, dan pasak ketujuh ikut terseret, berguling, hilang.'] }
  ] },
  '@music none', '@fx none', '@wait 600',
  '@show sam.normal L', '@show sya.fear R',
  'sya.fear: Sam. Di mana Luna?',
  ': SAM menoleh. Batu tempat Luna duduk kosong. Gendongan Pip tergeletak di tanah.',
  '?rb_c6_sing : Sesaat lalu Pip masih di sana, bernyanyi dengan mata terpejam. Sekarang nadanya terputus di tengah bait.',
  '@show kael.hurt R',
  'kael.hurt: Ia memukulku dari belakang. Dengan tongkatnya. Aku tidak mengira orang setua itu...',
  '@show sam.fear L',
  'sam.fear: Siapa?',
  'kael.sad: Raven. Ia membawa anak naga itu. Luna mengejarnya.',
  '@shake 2',
  '@show sya.angry R',
  'sya.angry: Aku tahu. Aku TAHU, dan aku membiarkannya berjalan di depanku!',
  ': Di tempat Old Raven tadi berdiri ada selembar kertas, ditindih batu supaya tidak terbang.',
  ': "Sam. Maafkan orang tua yang malas ini. Kalian berdua akan mencari cara ketiga sampai dunia habis, karena kalian masih muda dan masih percaya cara ketiga itu ada. Aku sudah membaca semua bukunya. Tidak ada."',
  ': "Aku membawa anak itu ke Takhta Lich, tempat ritus pengikatan dulu ditulis. Jangan menyusul. Kalau kau menghentikanku, semua orang yang pernah kau coba selamatkan akan mati supaya satu anak naga bisa bermain-main dengan abu."',
  ': "Aku lebih suka kau membenciku daripada kau ikut menanggungnya. Aku belajar itu dari seekor naga perak. R."',
  '@show sam.angry L',
  'sam.angry: Ia memakai kalimat Aurelia.',
  'sya.serious: Ia memakainya karena tahu itu satu-satunya kalimat yang bisa membuatmu ragu.',
  'sam.serious: Aku tidak ragu.',
  '@compoff pip', '@flag rb_betray', '@rbj s13', '@lore rb_betray', '@boss rb_kaelith', '@rbch 6'
],

/* ---------- BAB VIII: Alam Bayangan ---------- */
rb7_0: [
  '@bg game', '@music none', '@amb wind',
  '@title ' + T2 + 'BAB VIII|Juru Hapus',
  ': Gerbang Senja. Di balik gerbang ini para Juru Hapus menyimpan satu-satunya hal yang tidak boleh mereka hapus: cara melakukannya.',
  '@show sam.serious L', '@show sya.serious R',
  'sya.serious: Jejak tongkat. Dan jejak kaki kecil, berlari, di atasnya. Luna masih mengejar.',
  'sam.serious: Anak delapan tahun mengejar ke tempat seperti ini.',
  'sya.normal: Ia tidak takut apa pun kecuali orang dewasa yang membawa tombak. Raven hanya membawa tongkat.',
  '@show kael.serious R',
  'kael.serious: Sebelum kita masuk. Pemburu, kalau orang tua itu benar, dan memang tidak ada cara ketiga, apa yang akan kau lakukan?',
  'sam.closed: ...',
  'kael.normal: Aku bertanya karena aku pernah berdiri di depan telur dan induknya dan aku memilih yang diperintahkan. Aku ingin tahu apa yang dipilih orang yang lebih baik dariku.',
  'sam.serious: Aku bukan orang yang lebih baik darimu, Kael. Aku hanya sudah pernah membunuh orang yang salah, dan aku tidak akan menyerahkan anaknya untuk menebusnya.',
  '?rb_cmp_maren maren.normal: Kalimat bagus. Semoga masih bagus di ujung jembatan.',
  '@rbj s14', '@music castle'
],
rb7_2: [
  '@bg game', '@music none',
  ': Labirin Mimpi Buruk tidak punya dinding. Yang ada suara-suara, dan kau berbelok setiap kali salah satunya terdengar seperti orang yang kau kenal.',
  '@show sya.normal L', '@show suara.smile R',
  'suara.smile: Sya. Putri selatan. Tiga tahun kau berjalan di samping lelaki yang masih bermimpi tentang yang lain.',
  'sya.normal: Naga, bukan perempuan. Dan ya. Aku tahu.',
  'suara.normal: Kau tidak marah?',
  'sya.smile: Aku jatuh dari jurang dan ia menarikku tanpa bertanya namaku. Orang seperti itu memang membawa semua orang yang tidak sempat ia tarik. Aku tidak cemburu pada beban. Aku ikut memikulnya.',
  'suara.angry: ...',
  ': Suara kedua diam. Suara ketiga, yang belum pernah bicara langsung pada mereka, akhirnya bicara. Datar. Seperti orang membacakan daftar.',
  'suara.serious: Yang di tengah gagal. Dicatat. Aku tidak menawar. Aku menghitung. Hitunganku selesai pada pasak kesepuluh, dan tidak satu pun dari kalian ada di dalam hasilnya.',
  '@show sam.serious L',
  'sam.serious: Yang menghitung.',
  ': Di lantai labirin, di tempat suara itu paling keras, para Juru Hapus pernah memahat peringatan untuk murid-murid mereka. Hanya dua huruf.',
  ': "AK."',
  '@sfx stomp', '@shake 3',
  '@show sya.fear L',
  'sya.fear: Vor. Tha. Ak. Sam, jangan disambung.',
  '@show sam.serious L',
  'sam.serious: Aku tidak perlu menyambungnya. Ia sudah tahu kita di sini.',
  '@flag rb_ak', '@lore rb_ak', '@rel sya 1', '@music castle'
],
rb7_4_pre: [
  '@bg game', '@music none', '@amb wind',
  ': Takhta Lich. Seorang raja yang sudah lama menjadi tulang duduk di sana dengan mahkota dan pisau kecil di pangkuannya. Di kakinya, pasak kedelapan. Di depan pasak itu, Old Raven berlutut di lingkaran kapur.',
  ': Pip terbaring di tengah lingkaran, tidur. Luna berdiri di antara Raven dan Pip dengan kedua tangan terentang.',
  '@show luna.angry L', '@show raven.sad R',
  'luna.angry: TIDAK BOLEH! Kakek bilang Kakek temanku!',
  'raven.sad: Aku temanmu, Nak. Itu yang membuat ini sulit, bukan yang membuatnya salah.',
  '@show sam.angry L',
  'sam.angry: Raven. Keluar dari lingkaran itu.',
  'raven.normal: Tujuh puluh tahun aku membaca, Sam. Aku tahu berapa orang tinggal di lembah. Aku tahu berapa lama yang di bawah butuh waktu untuk memakan mereka. Aku sudah menghitungnya di atas kertas, dan kertasnya masih ada di sakuku kalau kau mau lihat.',
  'raven.sad: Satu anak naga, tidur, bermimpi, bernyanyi. Ia tidak akan kesakitan. Ia bahkan tidak akan tahu.',
  '@show sya.angry L',
  'sya.angry: Luna akan tahu.',
  'raven.closed: ...Ya. Luna akan tahu.',
  '@show noctis.normal R',
  ': Raja di atas takhta mengangkat kepalanya. Suaranya kering seperti halaman yang dibalik.',
  'noctis.normal: Murid dari muridku. Kau memulai ritus tanpa meminta izin pada orang yang menulisnya.',
  'noctis.sad: Aku tidak diizinkan mati. Seseorang harus tetap mengingat nama itu supaya tahu apa yang harus dipotong. Aku mengingatnya selama dua ratus tahun. Itu sebabnya aku menjadi seperti ini.',
  'noctis.serious: Dan itu sebabnya ia bisa memakaiku. Menjauh dari anak itu, kalian semua. Ketika aku berdiri, aku bukan rajamu.',
  '@show noctis.angry R', '@sfx roar', '@shake 3',
  '@meet noctis', '@music boss_malgrim'
],
rb7_4_end: [
  '@bg game', '@music none',
  '@show sam.hurt L', '@show noctis.hurt R',
  ': Mahkota itu jatuh ke lantai, dan Raja Noctis kembali menjadi seorang tua yang sangat lelah.',
  'noctis.sad: Aku yang menulis ritus pengikatan. Aku menulisnya untuk diriku sendiri, bukan untuk naga. Aku ingin menjadi penyanyinya. Tapi pasak tidak menerima suara manusia.',
  'noctis.smile: Jadi kutulis untuk naga, lalu kusembunyikan, lalu kuhabiskan dua abad berharap tidak ada muridku yang cukup pandai menemukannya. Sayangnya aku guru yang baik.',
  '@show luna.cry L', '@show raven.sad R',
  ': Lingkaran kapur itu terinjak-injak selama pertarungan. Old Raven duduk di tengah sisanya, tongkatnya patah, dan untuk pertama kalinya ia terlihat persis setua umurnya.',
  'luna.cry: Kakek jahat.',
  'raven.cry: Ya, Nak. Kurasa begitu.',
  '@show sam.serious L',
  'raven.sad: Aku tidak akan minta maaf, Sam. Hitunganku masih benar. Kalau kau punya cara ketiga, sekarang waktu yang baik untuk menyebutkannya.',
  'sam.serious: Membunuhnya.',
  'raven.surprised: ...Apa?',
  'sam.serious: Sepuluh naga tidak bisa. Aku tahu. Tapi sepuluh naga itu tidak pernah belajar caranya. Aku belajar sebelas tahun. Itu satu-satunya hal yang benar-benar kukuasai, dan selama ini kupakai pada yang salah.',
  '@show noctis.surprised R',
  'noctis.surprised: Pembantai naga. Ratu Ysolde pernah bilang: "Ia terbuat dari apa yang ditakuti naga. Ia tidak pernah belajar takut pada kita." Kami menertawakannya. Kami pikir ia bicara soal harapan.',
  'noctis.serious: Kalau kau turun, kau butuh namanya utuh. Nama adalah pintu, dan pintu terbuka dua arah. Muridku tahu cara mengucapkannya.',
  '@show raven.sad R',
  { choice: [
    { t: 'Raven. Berdiri. Aku butuh orang yang sudah membaca semua bukunya.', do: ['@flag rb_c7_forgive', '@unflag rb_c7_exile', '@rep guard 1', '@rel raven 1',
      'raven.surprised: Kau memintaku ikut? Setelah ini?',
      'sam.serious: Aku tidak memaafkanmu. Aku hanya tahu rasanya salah hitung tentang siapa yang harus dikorbankan.',
      'raven.cry: ...Itu lebih buruk daripada dimaafkan.',
      '@show noctis.normal R',
      'noctis.normal: Kalau begitu biar kutunjukkan satu kegunaan terakhir orang tua. Pasak ini haus. Aku tidak bisa bernyanyi. Tapi aku bisa mengingat untuknya, dan muridku bisa duduk di sini memotong namaku dari udara setiap kali ia mencoba memakaiku lagi.',
      '@show raven.sad R',
      'raven.sad: Paduka memintaku tinggal.',
      'raven.normal: ...Sam. Tiga suku kata. Kau sudah punya semuanya. Ucapkan di dasar Alam Naga Kuno, di depan pasak terakhir, dan jangan ucapkan sebelum pedangmu terhunus.',
      '@stake 7 h',
      ': Old Raven duduk di kaki takhta, mengambil pisau kecil dari pangkuan rajanya, dan mulai bekerja. Ia tidak menoleh ketika mereka pergi.'] },
    { t: 'Pergi, Raven. Kalau aku melihatmu di dekat anak itu lagi, aku tidak akan bertanya.', do: ['@flag rb_c7_exile', '@unflag rb_c7_forgive', '@rep folk 1', '@rel raven -2',
      'raven.sad: Adil.',
      'raven.normal: Kau sudah punya tiga suku katanya. Ucapkan di dasar Alam Naga Kuno, dan jangan sebelum pedangmu terhunus. Itu saja yang masih bisa kuberikan.',
      ': Old Raven memungut patahan tongkatnya dan berjalan keluar tanpa menoleh. Luna tidak melihatnya pergi. Ia sedang sibuk membangunkan Pip.',
      '@show noctis.sad R',
      'noctis.sad: Kalau begitu pasak ini tanpa pengingat. Aku tidak bisa menahannya sendirian lagi.',
      '@dissolve R', '@stake 7 b',
      ': Mahkota di lantai retak dua. Pasak kedelapan mengikutinya.'] }
  ] },
  '@show luna.smile L', '@show pip.normal R',
  ': Pip menguap, membuka mata, dan langsung mencoba menggigit sisa kapur di lantai.',
  'luna.smile: Dia tidak ingat apa-apa. Bagus. Aku yang ingat untuk dia.',
  ': Di kaki takhta, di samping pisau kecil itu, tergeletak sepasang bilah hitam yang dulu dipakai para Juru Hapus untuk memotong kata yang tidak boleh dibaca dua kali.',
  '@give shadowtwin', '@comp pip', '@rbj s15', '@lore rb_name', '@boss rb_noctis', '@rbch 7'
],

/* ---------- BAB IX: Kerajaan Langit ---------- */
rb8_0: [
  '@bg game', '@music none', '@amb wind',
  '@title ' + T2 + 'BAB IX|Tangan yang Memegang Rantai',
  ': Tangga Awan. Kerajaan Langit dibangun di atas pasak kesembilan, sejauh mungkin dari tanah.',
  '@show sam.normal L', '@show kael.serious R',
  'sam.normal: Ordo sudah di sini. Lihat panji merahnya di benteng.',
  'kael.serious: Itu bukan panji pengepungan. Itu panji upacara. Ia tidak menyerang pasak ini. Ia merayakannya.',
  '?rb_cmp_maren maren.sad: Hari ini hari wafat Mira. Setiap tahun ia naik ke tempat tertinggi yang bisa ia capai. Ia bilang supaya lebih dekat. Dulu kami pikir maksudnya dekat ke langit.',
  '@show luna.normal L', '@show sya.sad R',
  'luna.normal: Kak Sya. Kalau orang jahat itu sedih, apa dia masih orang jahat?',
  'sya.sad: Ya, Sayang. Dua-duanya sekaligus. Itu bagian yang paling tidak adil.',
  '@rbj s16', '@music frozen'
],
rb8_2: [
  '@bg game', '@music none', '@amb wind',
  ': Jembatan Guntur. Di tengahnya, sendirian, tanpa pengawal, Inkuisitor Veyr menunggu dengan punggung menghadap mereka.',
  '@show sam.angry L', '@show veyr.normal R',
  'veyr.normal: Kau membawa anak itu ke sini. Jadi pustakawan tua itu gagal. Sayang. Caranya lebih lembut dari caraku.',
  'sam.angry: Kau tahu soal Raven.',
  'veyr.smile: Aku yang memastikan lembar sumpah itu ada di meja tempat ia akan menemukannya. Ia sudah menghitung sendiri selama bertahun-tahun. Aku hanya memberinya angka terakhir.',
  '@show sya.angry L',
  'sya.angry: Kau ingin Pip diikat?',
  'veyr.normal: Aku ingin anak itu berhenti bernyanyi. Diikat, mati, bisu, aku tidak pilih-pilih. Pustakawan itu memilih cara yang membuat pasaknya kuat lagi; aku berjudi ia akan gagal di tengah jalan dan anak itu rusak. Aku kalah judi. Tidak apa.',
  '@show veyr.sad R', '@show sam.angry L',
  'veyr.sad: Kau pikir aku menikmati ini, anak sungai. Aku membakar desamu, ya. Aku butuh seorang anak yang cukup marah untuk tumbuh menjadi pembunuh naga terbaik dalam dua abad, dan kau ada di tepi sungai itu, memeluk lutut. Sempurna.',
  '@shake 2',
  'sam.angry: ...Kau memilihku.',
  'veyr.normal: Aku memilih dua belas anak di dua belas desa. Kau satu-satunya yang berhasil. Sisanya mati muda atau menjadi petani.',
  'veyr.sad: Dan sebagai gantinya, semua yang kubakar akan kembali. Ibumu. Desamu. Naga perakmu. Aku tidak mengambil apa pun darimu yang tidak akan kukembalikan dengan bunga. Itu bukan kejahatan, Sam. Itu pinjaman.',
  '@show sam.serious L',
  'sam.serious: Zahra bilang jangan berdebat denganmu soal janji.',
  'veyr.confused: Zahra?',
  'sam.serious: Ia bilang, tunjukkan saja mata mereka.',
  '@show veyr.angry R',
  'veyr.angry: ...Sampai jumpa di Takhta Badai. Bawa pedangmu. Aku akan membawa keluargaku.',
  '@flag rb_chosen', '@lore rb_twelve', '@rbj s17', '@music frozen'
],
rb8_4_pre: [
  '@bg game', '@music none', '@amb wind',
  ': Takhta Badai. Pasak kesembilan menjulang di tengah aula terbuka, dan di sekelilingnya rantai hitam buatan Tungku melilit tiga putaran. Ujung rantai itu ada di tangan Veyr.',
  ': Di sisinya berdiri seorang perempuan dan seorang anak kecil, bergandengan, menatap lurus ke depan.',
  '@show sam.serious L', '@show veyr.smile R',
  'veyr.smile: Ilse. Mira. Ini anak yang kuceritakan. Ia yang akan membawa semua orang pulang.',
  ': Mereka tidak menoleh pada namanya.',
  '@show aeron.angry R',
  ': Di atas pasak, sesosok raksasa dari awan badai dan baju zirah kuno mengangkat tombaknya. Penjaga terakhir Kerajaan Langit. Hidup, dan terikat rantai di lehernya.',
  'aeron.angry: Pemburu! Rantai ini memerintahku seperti dulu memerintah si naga merah. Aku tidak bisa menurunkan tombak. Patahkan aku, atau patahkan DIA!',
  '@show veyr.normal R',
  'veyr.normal: Titan itu akan mencabut pasaknya begitu kutarik. Kau bisa mencoba menghentikannya. Aku ingin kau mencoba. Ilse selalu bilang aku harus memberi orang kesempatan yang adil.',
  '@music boss_glacius'
],
rb8_4_end: [
  '@bg game', '@music none', '@amb wind',
  ': Aeron berlutut. Rantai di lehernya retak, dan dengan sisa tenaganya sang Titan merenggutnya sampai putus. Ujung rantai itu melecut kembali ke tangan yang memegangnya.',
  '@show sam.serious L', '@show veyr.hurt R', '@sfx hit2', '@flash',
  ': Veyr terlempar ke lantai. Kerudungnya terbuka. Di bawahnya hanya seorang lelaki tua kurus dengan mata yang tidak tidur enam puluh tahun.',
  ': SAM berjalan melewatinya. Ia berlutut di depan anak kecil itu, dan dengan sangat pelan memutar wajahnya ke arah ayahnya.',
  'sam.serious: Lihat matanya, Veyr.',
  'veyr.angry: Jangan sentuh dia!',
  'sam.sad: Lihat. Aku pernah memegang tangan seseorang waktu ia pergi. Aku tahu bedanya mata yang menutup dan mata yang dikosongkan. Kau juga tahu. Kau sudah tahu selama bertahun-tahun.',
  '@show veyr.fear R',
  ': Veyr melihat. Benar-benar melihat, mungkin untuk pertama kalinya sejak lubang di Lorong Makam.',
  'veyr.fear: Mira. Mira, kedip. Sekali saja. Kedip untuk Ayah.',
  ': Anak itu tidak berkedip.',
  '@show suara.smile R',
  'suara.smile: Oh, jangan dengarkan dia, Aldric. Ia hanya kedinginan. Cabut pasaknya dan kuhangatkan ia untukmu. Kau sudah sejauh ini.',
  '@show veyr.cry R',
  'veyr.cry: ...Kau memanggilku Aldric. Hanya Ilse yang memanggilku Aldric. Kau mengambil itu dari mulutnya.',
  '@cry',
  ': Rantai hitam itu masih melilit pasak. Ujungnya tergeletak di antara Veyr dan SAM.',
  { choice: [
    { t: 'Ulurkan tangan. "Lepaskan mereka. Biar mereka tidur."', do: ['@flag rb_c8_spare', '@unflag rb_c8_kill', '@rep ordo 2', '@rep folk -1',
      'veyr.cry: Enam puluh tahun. Aku menyisir rambutnya setiap pagi.',
      'sam.sad: Aku tahu.',
      ': Veyr mengambil ujung rantai itu. Bukan untuk menarik. Ia melilitkannya ke lengannya sendiri, tiga putaran, dan api tanpa asap yang seumur hidup ia pinjam mulai mengalir ke arah yang benar.',
      'veyr.sad: Sigil hanya bisa dipatahkan dari dalam, oleh yang mau menanggung apinya. Aku yang menulis kalimat itu. Lucu.',
      'veyr.normal: Anak sungai. Aku tidak akan minta maaf. Maafku tidak berharga. Tapi pasak ini akan berdiri selama aku masih bisa berteriak.',
      '@sfx fire', '@flash', '@stake 8 h',
      ': Ilse dan Mira rebah pelan, seperti orang yang akhirnya diizinkan duduk. Veyr berlutut di antara mereka dengan lengan terbakar, dan pasak kesembilan berpijar putih di belakangnya.',
      '@dim R 0.6'] },
    { t: 'Hunus pedang. "Ini untuk Lereng Hening."', do: ['@flag rb_c8_kill', '@unflag rb_c8_spare', '@rep folk 2', '@rep ordo -1',
      '@sfx hit2', '@flash', '@shake 3',
      ': Tidak ada perlawanan. Veyr bahkan tidak mengangkat tangan. Ia masih menatap mata putrinya ketika pedang itu masuk.',
      'veyr.sad: ...Sebelas tahun kau menunggu ini. Katakan padaku rasanya sebanding.',
      'sam.closed: Tidak.',
      'veyr.smile: Kalau begitu kita akhirnya sepakat tentang sesuatu.',
      '@dissolve R',
      ': Rantai itu, tanpa tangan yang memegangnya, mengencang sendiri. Pasak kesembilan tercabut dari lantai seperti gigi.', '@stake 8 b',
      '@show sya.sad R',
      'sya.sad: Sam.',
      'sam.sad: Aku tahu. Jangan bilang apa-apa dulu.'] }
  ] },
  '@show aeron.normal R',
  'aeron.normal: Pemburu. Tinggal satu pasak, dan yang itu tidak dijaga untuk menahan. Pergilah ke Alam Naga Kuno. Yang tertua menunggumu. Ia sudah menunggu sejak sebelum kau lahir.',
  'aeron.smile: Bawa tombakku. Ia sudah memilih tangan lain sejak rantai itu putus, dan aku tidak keberatan.',
  '@give celspear', '@boss rb_aeron', '@rbch 8'
],

/* ---------- BAB X: Alam Naga Kuno ---------- */
rb9_0: [
  '@bg game', '@music none', '@amb wind', '@fx embers',
  '@title ' + T2 + 'BAB X|Api Pertama',
  ': Jalan Tulang Naga. Rusuk-rusuk sebesar gerbang kota melengkung di atas jalan, dan tidak satu pun bertanda senjata.',
  '@show sya.normal L', '@show sam.sad R',
  'sya.normal: Mereka datang ke sini untuk mati. Sendirian. Seperti gajah.',
  'sam.sad: Aurelia tidak sempat.',
  '?rb_dfree : Sebuah bayangan merah melintas di atas mereka, berputar sekali, dan mendarat di ujung jalan dengan hati-hati, seperti hewan besar yang takut merusak sesuatu.',
  '?rb_dfree dravok.normal: Anak sungai. Kudengar kau turun ke tempat yang bahkan aku tidak berani.',
  '?rb_dfree sam.smile: Kau terbang sendiri sekarang.',
  '?rb_dfree dravok.sad: Aku masih terbangun mencari rantainya. Tapi ya. Sendiri.',
  '?rb_dfree dravok.serious: Aku tidak bisa ikut masuk. Yang di bawah itu terbuat dari hal yang kutakuti; begitu aku melihatnya, aku miliknya lagi. Tapi aku bisa menjaga jalan pulangmu. Itu janji seekor naga, dan aku baru belajar lagi cara berjanji.',
  '?rb_dfree @rep naga 2',
  '?rb_ddead : Di antara rusuk-rusuk itu ada satu tempat kosong, baru digali, seukuran naga merah. Ordo mengambil tulangnya untuk Tungku. SAM berhenti di depan lubang itu lebih lama daripada yang ia rencanakan.',
  '?rb_ddead sya.sad: Kau tidak tahu waktu itu.',
  '?rb_ddead sam.sad: Aku tahu cukup. Ia memintaku memilih, dan aku memilih yang paling kukuasai.',
  '?rb_dchain : Jauh di utara, dari arah kuil, terdengar raungan yang teredam batu. Sesuatu yang masih terantai tahu bahwa mereka ada di sini.',
  '@show luna.normal L',
  'luna.normal: Pip mau jalan sendiri. Katanya ini rumah nenek moyangnya dan dia malu kalau digendong.',
  '@rbj s18', '@music lair'
],
rb9_2: [
  '@bg game', '@music none', '@fx embers',
  ': Ujian Sisik. Di aula ini naga-naga muda dulu diuji sebelum diizinkan menjaga pasak. Ujiannya satu pertanyaan, terpahat di lantai.',
  ': "APA YANG KAU TAKUTI LEBIH DARI KEMATIAN?"',
  '@show sam.normal L', '@show sya.normal R',
  'sya.normal: Jawab.',
  'sam.confused: Itu untuk naga.',
  'sya.serious: Kau akan turun untuk membunuh sesuatu yang terbuat dari ketakutan naga. Aku ingin tahu ia terbuat dari apa kalau melihatmu.',
  'sam.sad: ...Menjadi benar tentang orang yang salah. Lagi.',
  'sya.sad: Itu sudah terjadi. Itu bukan ketakutan lagi, itu ingatan.',
  'sam.closed: ...Kau. Di tepi jurang. Dan tanganku terlambat.',
  '@wait 500',
  'sya.smile: Bagus. Sekarang aku tahu apa yang akan ia tunjukkan padamu di bawah sana, jadi dengarkan baik-baik: itu bohong. Aku tidak jatuh dua kali.',
  '?as_sya sya.shy: Dan kalau kau tanya ketakutanku, jawabannya sama, hanya terbalik. Jangan besar kepala.',
  'sam.smile: Tidak akan.',
  '@show bian.normal R',
  ': Di ujung aula, seorang pedagang berkerudung sedang menata dagangannya di atas altar seolah itu meja pasar.',
  'bian.normal: Jawaban bagus. Aku dulu menjawab "tidak ada", dan lihat aku sekarang: dua ratus tahun menjual barang bekas.',
  '@show sya.surprised L',
  'sya.surprised: Bian?!',
  'bian.smile: Ada sebelas naga malam itu, Nona. Sepuluh menanam pasak. Yang kesebelas takut dan pergi berdagang. Kalau kalian selamat, mampirlah. Aku punya cerita yang hanya kujual pada orang yang sudah membaca cukup banyak.',
  '@hide R',
  '@flag rb_bian_dragon', '@lore rb_eleven', '@meet bian', '@rel sya 1', '@music lair'
],
rb9_4_pre: [
  '@bg game', '@music none', '@amb fire', '@fx embers',
  ': Buaian Api. Pasak terakhir tidak retak. Ia berdiri utuh, bersih, dan seekor naga yang sangat tua melingkar di sekelilingnya seperti orang menjaga lilin dari angin.',
  '@show sam.serious L', '@show vyraxis.normal R',
  'vyraxis.normal: Pembantai naga. Aku sudah mencium baumu sejak pasak pertama rebah. Abu, sungai, dan perak. Mendekatlah. Aku terlalu tua untuk berteriak.',
  'sam.serious: Kau Vyraxis. Kau yang menanam pasak ini.',
  'vyraxis.normal: Yang ini tidak pernah dimaksudkan untuk menahan. Ini bukan pasak. Ini pegangan pintu.',
  '@show sya.confused L',
  'sya.confused: Pegangan pintu.',
  'vyraxis.sad: Kami tahu segel tidak abadi. Maka yang kesepuluh kubuat berbeda: selama ia berdiri, tidak ada yang bisa turun. Kalau dicabut dengan sengaja, oleh seseorang yang mengucapkan namanya utuh, jalannya terbuka ke bawah, bukan ke atas. Untuk sementara.',
  'vyraxis.serious: Dua ratus tahun aku menjaga ini supaya suatu hari ada yang memilih kapan. Aku berharap yang datang seekor naga. Yang datang malah mimpi buruk kaumku, membawa anak kaumku di sampingnya.',
  '@show pip.normal L',
  ': Pip menatap naga tua itu, lalu membungkuk, kikuk, seperti yang pasti diajarkan seseorang dari luar cangkang.',
  'vyraxis.smile: ...Cucu Bintang. Baiklah. Aku tidak bisa menguji hatimu, pemburu; hati manusia terlalu berisik. Aku hanya bisa menguji tanganmu.',
  '@show sam.serious L',
  'vyraxis.angry: Tunjukkan padaku bahwa kau bisa mengalahkan seekor naga yang tidak ingin kalah. Yang di bawah tidak akan berbaring untukmu seperti cucuku.',
  '@sfx roar', '@shake 3', '@meet vyraxis', '@music lastdragon'
],
rb9_4_end: [
  '@bg game', '@music none', '@fx embers',
  '@show sam.hurt L', '@show vyraxis.hurt R',
  ': Vyraxis menurunkan kepalanya ke lantai. Bukan rebah. Mengangguk.',
  'vyraxis.hurt: Cukup. Kau menahan pukulan terakhir. Kenapa?',
  'sam.serious: Karena aku sudah pernah tidak menahannya.',
  'vyraxis.smile: Jawaban itu yang kutunggu dua ratus tahun. Kemampuan membunuh naga itu murah; Ordo punya ribuan. Yang langka adalah tangan yang tahu kapan.',
  'vyraxis.normal: Dengar aturannya. Di bawah, ia punya tiga nyawa, karena ia punya tiga jantung. Yang lapar bangun lebih dulu. Lalu yang berbisik. Yang menghitung bangun terakhir, dan ia yang paling berbahaya, karena ia sudah menghitung caramu bertarung sejak pasak pertama.',
  'vyraxis.serious: Setiap pasak yang masih berdiri adalah satu paku di tubuhnya. Setiap pasak yang rebah adalah satu belenggu yang lepas. Kau akan merasakan bedanya.',
  '?rb_st5 vyraxis.smile: Dan kau menjaga lebih banyak dari yang kukira. Ia akan sangat marah. Bagus.',
  '?!rb_st3 vyraxis.sad: Kau tidak menyisakan banyak. Aku tidak menyalahkanmu; setiap pilihan itu punya harga. Tapi bersiaplah: ia hampir utuh.',
  '@show luna.serious L',
  'luna.serious: Aku dan Pip tunggu di sini sama Kakek Naga. Pip bilang dia akan bernyanyi dari atas supaya Kak Sam ingat jalan pulang.',
  '@show sya.serious L',
  'sya.serious: Aku tidak menunggu di mana-mana.',
  '@show sam.smile L',
  'sam.smile: Aku tidak bermaksud memintanya.',
  'vyraxis.normal: Kalau begitu, pembantai naga: hunus pedangmu, ucapkan tiga suku kata itu, dan cabut pegangannya.',
  '@stake 9 b', '@rbj s19', '@lore rb_door', '@boss rb_vyraxis', '@flag rb_abyss_open', '@rbch 9'
],

/* ---------- AKHIR: Takhta Jurang ---------- */
rb_abyss_0: [
  '@bg game', '@music none', '@amb wind', '@fx embers', '@fade in 800',
  '@title ' + T2 + 'AKHIR|Tiga Suku Kata',
  ': Di bawah pasak terakhir ada tangga yang tidak dipahat siapa pun. Tangga itu tumbuh.',
  '@show sam.serious L', '@show sya.serious R',
  'sam.serious: Vor.',
  '@sfx stomp', '@shake 1',
  'sam.serious: Tha.',
  '@sfx stomp', '@shake 2',
  'sya.serious: Bersama.',
  'sam.serious: Ak.',
  '@sfx roar', '@shake 3', '@flash',
  ': Kegelapan di depan mereka membuka enam mata.',
  '@lore rb_abyss', '@music abyss'
],
rb_vk_pre: [
  '@bg game', '@music none',
  '@show sam.serious L', '@show vor.angry R',
  'vor.angry: LAPAR.',
  '@show tha.smile R',
  'tha.smile: Maafkan saudaraku. Ia hanya punya satu kata dan ia sangat setia padanya. Selamat datang, Sam. Sya. Kalian lebih kecil dari yang kubayangkan dari suara kalian.',
  '@show ak.normal R',
  'ak.normal: Dua. Bersenjata. Kepala pertama cukup.',
  '@show tha.smile R',
  'tha.smile: Saudaraku yang paling atas bilang kalian tidak layak dibangunkan untuk. Kami berdua akan tidur lagi sebentar. Anggap saja pujian kalau nanti kami terpaksa membuka mata.',
  '@show sam.angry L',
  'sam.angry: Aku akan membuat kalian membuka mata.',
  '@show vor.angry R', '@sfx roar', '@shake 3',
  'vor.angry: LAPAR!',
  '@meet vor', '@music vk1'
],
rb_vk_2: [
  '@bg game', '@music none',
  '@show sam.hurt L', '@show tha.surprised R',
  'tha.surprised: ...Oh. Ia berdarah. Vor, kau berdarah.',
  '@show tha.angry R',
  'tha.angry: Baik. Aku bangun. Kau ingin tahu apa yang kulakukan pada orang-orang yang kujahit, Sam? Aku tidak menyakiti mereka. Aku hanya membiarkan mereka mendengar.',
  '?rb_c6_blade tha.smile: Kakak naga perakmu mendengar sampai akhir. Ia mendengar pedangmu.',
  '?rb_c8_kill tha.smile: Si Aldric juga mendengarku sampai akhir. Kau memotongnya di tengah kalimat. Tidak sopan.',
  '@show sya.angry L',
  'sya.angry: Sam, jangan dengarkan yang tengah.',
  '@show sam.serious L',
  'sam.serious: Aku tahu. Yang tengah selalu terdengar masuk akal.',
  '@sfx thunder', '@flash', '@shake 3',
  '@meet tha', '@music vk2'
],
rb_vk_3: [
  '@bg game', '@music none',
  '@show sam.hurt L', '@show ak.normal R',
  ': Kepala ketiga membuka mata. Ia tidak meraung. Ia memandang mereka seperti orang memeriksa hitungan.',
  'ak.normal: Empat ratus sebelas ayunan. Sembilan belas hindaran ke kiri, tujuh ke kanan. Kau selalu melompat sebelum pukulan berat. Aku sudah selesai menghitungmu, pembantai naga.',
  'sam.hurt: Kalau begitu hitung ini.',
  'ak.serious: Sudah. Hasilnya sama.',
  '?rb_st5 ak.angry: ...Kecuali pasak-pasak itu. Seharusnya tidak sebanyak itu yang berdiri. Seseorang mengubah angkaku.',
  '?rb_st5 sya.smile: Itu namanya memilih, kepala atas. Coba sesekali.',
  '@show ak.angry R', '@sfx roar', '@shake 3', '@flash',
  ': Lantai Takhta Jurang mulai runtuh dari tepinya.',
  '@meet ak', '@music vk3'
],
rb_vk_final: [
  '@bg game', '@music none', '@fx embers',
  '@show sam.hurt L', '@show tha.fear R',
  'tha.fear: Tunggu. Tunggu. Sam. Dengar. Aku bisa mengembalikannya. Bukan jahitan. Sungguhan. Perak, hangat, memanggil namamu...',
  '@show ak.angry R',
  'ak.angry: Diam. Hitungannya belum selesai. Kita telan semuanya. Lantai, pasak, pemburu, nama. Sekarang.',
  '@show vor.angry R',
  'vor.angry: LAPAR. LAPAR. LAPAR.',
  '@show sya.serious R',
  'sya.serious: Ia akan melakukan sesuatu yang besar.',
  'sam.serious: Maka sesudah itu ia lelah. Bertahan satu kali lagi, Sya. Lalu kita selesaikan.',
  '@sfx roar', '@shake 3', '@flash', '@music vk3'
],
rb_vk_end: [
  '@bg game', '@music none', '@amb wind', '@fx light',
  ': Tiga kepala itu rebah satu per satu. Yang lapar lebih dulu. Lalu yang berbisik. Yang menghitung paling akhir, dan matanya masih terbuka.',
  '@show sam.hurt L', '@show ak.hurt R',
  'ak.hurt: Kau... tidak ada... dalam hitunganku.',
  'sam.hurt: Aku juga tidak ada dalam hitunganku sendiri.',
  '@lore rb_vorthak', '@boss rb_vorthak', '@rbj s20',
  '@scene rb_vk_choice'
],
rb_vk_again: [
  '@bg game', '@music none', '@amb wind', '@fx light',
  ': Tiga jantung itu berdetak lagi, pelan, tidak serempak. Pilihan yang sama menunggu di tempat yang sama.',
  '@show sam.hurt L',
  '@scene rb_vk_choice'
],
rb_vk_choice: [
  ': Tiga jantung masih berdetak di dalam tubuh raksasa itu. Selama satu saja berdetak, ia akan bangun lagi. Bukan besok. Mungkin seratus tahun lagi. Tapi bangun.',
  '@show tha.sad R',
  'tha.sad: Sam. Terakhir kali. Ambil mahkotanya. Jadilah yang memegang benang. Kau bisa menjahit lebih baik dariku; kau bisa meninggalkan mata mereka. Ibumu. Elena. Aurelia. Kau hanya perlu bilang ya.',
  '@show sya.fear R',
  'sya.fear: Sam...',
  '?rb_c7_forgive : Dari atas, sangat jauh, terdengar suara pisau kecil memotong sesuatu di udara, sabar, berulang-ulang.',
  ': Dan dari lebih jauh lagi, satu nada tipis yang salah di bait kedua.',
  { choice: [
    { t: 'Tikam ketiga jantungnya. Selesaikan pekerjaan seorang pembantai naga.', do: ['@scene rb_end_slay'] },
    { t: 'Biarkan ia tidur. Panggil nyanyian itu turun dan tutup pintunya lagi.', do: ['@scene rb_end_seal'] },
    { t: '"...Ya."', do: ['@scene rb_end_crown'] }
  ] }
],
rb_end_slay: [
  '@show sam.serious L', '@hide R',
  '@sfx hit2', '@flash', '@shake 3',
  ': Jantung pertama. Yang lapar berhenti lapar.',
  '@sfx hit2', '@flash', '@shake 3',
  ': Jantung kedua. Yang berbisik kehabisan kata.',
  '@show ak.sad R',
  'ak.sad: Kalau aku berhenti menghitung... siapa yang tahu berapa lama dunia ini...',
  'sam.serious: Tidak ada. Itu intinya.',
  '@sfx hit2', '@flash', '@shake 3', '@dissolve R',
  '@music sorrow', '@fx light',
  ': Jantung ketiga. Dan di seluruh negeri, di sepuluh tempat, setiap benang hitam putus pada saat yang sama.',
  '?rb_c2_hold : Di Takhta Rantai, seorang ksatria merasakan akarnya mengendur dan menunggu satu janji lagi ditepati.',
  '?rb_c8_spare : Di Takhta Badai, seorang lelaki tua dengan lengan terbakar tertidur di antara dua orang yang akhirnya ia izinkan pergi.',
  '?rb_c7_forgive : Di Takhta Lich, sebilah pisau kecil jatuh dari tangan yang terlalu lelah, dan tidak ada lagi nama yang perlu dipotong.',
  '@show sam.sad L',
  ': Dan sesuatu yang lain ikut lepas. Kecil. Perak. Ia tidak dijahit; ia hanya tertahan, selama ini, di antara benang-benang itu, seperti cahaya yang tersangkut di jaring.',
  '@show aurelia.smile R', '@dim R 0.8',
  'aurelia.smile: Bait kedua. Ia masih salah di bait kedua.',
  'sam.cry: ...Aurelia.',
  'aurelia.smile: Jangan menangis. Kau sudah menangis cukup untuk kita berdua. Aku hanya ingin bilang: kau akhirnya membunuh naga yang benar.',
  '?rb_tear aurelia.smile: Dan kau menemukanku lebih dulu, di belakang kuil. Kau membawaku turun ke sini di sakumu. Aku melihat semuanya, Sam. Aku bangga.',
  'aurelia.sad: Jaga anak itu. Dan biarkan dia salah di bait kedua. Itu warisan keluarga.',
  '@dissolve R', '@wait 1200',
  '?rb_st4 @scene rb_end_slay_good',
  '?!rb_st4 @scene rb_end_slay_cost',
  '@flag rb_ending_slay', '@rbend slay'
],
rb_end_slay_good: [
  '@fade out 900', '@hide all', '@bg stars', '@music memory', '@fade in 900',
  '@show sam.smile L', '@show sya.smile R',
  ': Mereka naik sebelum fajar. Di atas, Pip masih bernyanyi, dan Luna tertidur duduk dengan punggung bersandar pada seekor naga yang sangat tua.',
  'sya.smile: Sepuluh pasak tidak lagi menahan apa-apa.',
  'sam.normal: Biarkan berdiri. Orang butuh sesuatu untuk ditunjuk waktu mereka bercerita.',
  'sya.shy: Cerita apa?',
  'sam.smile: Tentang seorang pemburu yang salah membunuh, lalu menghabiskan sisa hidupnya belajar membedakan.',
  'sya.happy: Itu cerita yang membosankan.',
  'sam.smile: Ratu Ysolde pasti setuju. Cerita yang membosankan tidak diperiksa orang.',
  ': Malam itu cerah. Untuk pertama kalinya dalam dua ratus tahun, nyanyian di langit tidak menjaga apa pun. Ia hanya nyanyian.',
  '@title AKHIR SEJATI|Pembantai Naga',
  '@card THE DRAGON SLAYER FINALLY SLEW THE RIGHT DRAGON.'
],
rb_end_slay_cost: [
  '@fade out 900', '@hide all', '@bg stars', '@music sorrow', '@fade in 900',
  '@show sam.hurt L', '@show sya.sad R',
  ': Terlalu banyak pasak sudah rebah. Ketika jantung ketiga berhenti, tidak ada lagi yang menahan Jurang itu dari runtuh ke dalam dirinya sendiri, dan mereka harus berlari.',
  ': Mereka keluar. Tidak semua jalan pulang ikut keluar.',
  '?rb_dfree : Seekor naga merah menahan langit-langit tangga dengan punggungnya, seperti yang dulu dilakukan seekor naga perak untuk sebuah rumah. Ia tidak pernah bilang dari mana ia belajar.',
  '?!rb_dfree : Kael menahan pintu batu terakhir dengan tombak dan bahunya. Ia tersenyum, sekali, pada Pip. Utang pada seekor induk naga akhirnya dibayar pada alamat yang benar.',
  'sya.sad: Kita menang.',
  'sam.sad: Ya.',
  'sya.sad: Kenapa rasanya seperti ini?',
  'sam.sad: Karena setiap pasak yang kubiarkan rebah, ada yang membayarnya. Aku hanya tidak tahu siapa, waktu itu.',
  ': Di atas, Pip bernyanyi. Nadanya gemetar. Tapi ia bernyanyi.',
  '@title AKHIR|Fajar yang Mahal'
],
rb_end_seal: [
  '@music aurelia', '@fx light',
  '@show sam.sad L', '@show sya.confused R',
  'sam.sad: Aku tidak akan membunuhnya. Bukan karena tidak bisa.',
  'sya.confused: Lalu kenapa?',
  'sam.serious: Karena kalau aku salah tentang tiga jantung itu, tidak akan ada yang tersisa untuk memperbaikinya. Segel bisa diulang. Kematian tidak.',
  ': Ia memanggil ke atas. Satu nama, kecil.',
  '@show pip.normal R',
  ': Pip turun sendiri, anak tangga demi anak tangga, dengan kesombongan seekor makhluk yang baru saja diberi tahu bahwa ia penting.',
  '?rb_c7_forgive : Tidak ada lingkaran kapur. Tidak ada ritus. Raven mengirim satu pesan lewat Luna: "Biarkan dia memilih bangun. Itu satu-satunya baris yang lupa kutulis."',
  ': Pip bernyanyi. Sepuluh pasak, yang berdiri maupun yang rebah, menjawab dari atas seperti lonceng dari sepuluh menara. Pintu itu menutup. Dari dalam, tiga suara tertawa makin jauh.',
  '@show sya.sad R',
  'sya.sad: Ia harus bernyanyi lagi besok.',
  'sam.sad: Dan lusa. Dan Luna harus ada di sampingnya, dan kita harus ada di samping Luna.',
  'sya.smile: Jadi kita tinggal.',
  'sam.smile: Kita tinggal. Para Penjaga Perjanjian butuh dua orang baru. Kudengar gajinya buruk.',
  ': Mereka membangun rumah di kaki pasak terakhir. Setiap malam cerah, seekor naga perak kecil bernyanyi sampai tertidur, dan dua orang berjaga bergantian supaya ia tidak pernah bernyanyi sendirian.',
  '@title AKHIR|Nyanyian yang Dijaga',
  '@flag rb_ending_seal', '@rbend seal'
],
rb_end_crown: [
  '@music mystery', '@fx embers',
  '@show sam.closed L', '@show sya.fear R',
  ': SAM menurunkan pedangnya.',
  'sya.fear: Sam. Jangan. Lihat aku. Lihat aku!',
  'sam.sad: Aku lelah berpamitan, Sya.',
  '@show tha.smile R',
  'tha.smile: Tentu saja kau lelah. Kemarilah. Ini tidak sakit.',
  '@sfx bolt', '@flash', '@shake 3',
  ': Mahkota itu bukan logam. Ia benang. Ia melilit pelipis SAM dan masuk, dan untuk sesaat ia melihat semuanya: setiap makam, setiap nama, setiap simpul yang bisa diikat lagi.',
  '@show aurelia.normal R',
  ': Yang pertama berdiri adalah seorang perempuan berambut perak. Hangat. Memanggil namanya.',
  'aurelia.normal: Sam.',
  'sam.cry: ...Kedip.',
  ': Ia tidak berkedip.',
  '@show sya.cry R',
  'sya.cry: Aku tidak jatuh dua kali. Aku bilang begitu. Tapi kau... kau yang melompat.',
  ': Sya naik sendirian. Di atas, seorang anak perempuan bertanya di mana Kak Sam, dan Sya, yang tidak pernah berhenti bertanya, untuk pertama kalinya tidak punya jawaban.',
  ': Di bawah, Raja Jurang yang baru duduk di antara orang-orang yang ia cintai. Mereka semua ada. Mereka semua diam.',
  '@give abyssblade',
  '@title AKHIR|Mahkota Jurang',
  '@card HE COULD NOT SAY GOODBYE. SO NO ONE EVER LEFT.',
  '@flag rb_ending_crown', '@rbend crown'
],

/* ---------- hidden places ---------- */
rb_crypt_0: [
  '@bg game', '@music none', '@amb wind',
  ': Di bawah Gerbang Senja, para Juru Hapus menguburkan pisau mereka, bukan tubuh mereka.',
  '@show sya.fear L', '@show sam.serious R',
  'sya.fear: Kau dengar itu? Dari segala arah. Kata yang sama, tidak pernah selesai.',
  'sam.serious: Jangan dengarkan sampai selesai.',
  '@lore rb_crypt', '@music abyss'
],
rb_crypt_end: [
  '@bg game', '@music none',
  ': Di ruang terdalam ada satu peti tanpa pisau. Di dalamnya, zirah seorang raja yang memilih mengingat supaya orang lain boleh lupa.',
  '@give kingmail'
],
rb_tomb_0: [
  '@bg game', '@music none', '@amb wind', '@fx light',
  ': Di belakang kuil tempat ia gugur ada makam yang tidak digali siapa pun. Tiga bunga bintang hitam tumbuh di atasnya, dan malam ini ketiganya terbuka.',
  '@show sya.serious L', '@show sam.sad R',
  'sya.serious: Sam. Kau tidak harus masuk.',
  'sam.sad: Kalau ada sesuatu yang memakai wajahnya di dalam sana, aku harus.',
  '@music mystery'
],
rb_tomb_pre: [
  '@bg game', '@music none', '@fx light',
  '@show sam.sad L', '@show aurelia.smile R',
  ': Ia berdiri di tengah makam. Rambut perak. Hangat. Persis.',
  'aurelia.smile: Sam. Kau sudah menjadi sangat kuat.',
  'sam.sad: Kalimat itu miliknya. Kau mengambilnya dari ingatanku.',
  '@show tha.smile R',
  'tha.smile: Tentu saja dari ingatanmu. Dari mana lagi? Tidak ada yang mengingatnya sebaik kau. Itu sebabnya ia jadi sebagus ini.',
  '@show aurelia.normal R',
  'aurelia.normal: Sam.',
  'sam.cry: ...Kedip.',
  ': Ia tidak berkedip. Sayap perak itu membuka.',
  '@sfx roar', '@shake 2', '@music lastdragon'
],
rb_tomb_end: [
  '@bg game', '@music none', '@fx light',
  ': Tubuh perak itu terurai menjadi benang, dan benang menjadi abu.',
  ': Yang tersisa di lantai makam hanya satu titik cahaya, sekecil air mata, yang tidak ikut terurai karena memang bukan jahitan.',
  '@show sam.cry L',
  ': SAM memungutnya. Ia hangat. Ia tidak memanggil nama siapa pun. Ia hanya ada.',
  '@show sya.sad R',
  'sya.sad: Itu dia?',
  'sam.sad: Sedikit. Yang tersangkut. Cukup untuk dibawa pulang.',
  '@give lasttear', '@lore rb_tear', '@boss rb_echo', '@music sorrow'
],

/* ---------- conversations (Saga menu) ---------- */
rb_t_sya1: [
  '@bg stars', '@music aurelia', '@fx light',
  '@show sam.sad L', '@show sya.normal R',
  'sya.normal: Kau menghitung lagi.',
  'sam.sad: Empat puluh tiga malam cerah sejak kuil. Tidak ada yang bernyanyi di satu pun.',
  'sya.sad: Kau tidak tahu, waktu itu.',
  'sam.sad: Semua orang terus bilang begitu. Malgrim bilang begitu. Itu tidak membuat pasaknya utuh lagi.',
  'sya.serious: Tidak. Tapi itu membedakan orang yang bersalah dari orang yang jahat. Aku berjalan tiga tahun di samping yang pertama. Aku tidak akan berjalan sehari pun di samping yang kedua.',
  'sam.normal: ...Kau selalu tahu harus bilang apa.',
  'sya.smile: Tidak. Aku hanya tidak pernah berhenti bicara sampai ada yang kena.',
  '@rel sya 1'
],
rb_t_luna1: [
  '@bg stars', '@music camp',
  '@show sam.normal L', '@show luna.sad R',
  'luna.sad: Kak Sam. Kak Elena marah tidak, waktu itu?',
  'sam.normal: Marah?',
  'luna.sad: Dia selalu marah kalau aku main dekat gerbang. Terus waktu itu dia suruh aku lari dan dia tidak marah sama sekali. Aku jadi tahu ada yang salah.',
  'sam.sad: Ia tidak marah, Luna. Ia sedang sangat sibuk menjadi berani.',
  'luna.normal: Oh. Pip, dengar? Kalau aku tidak marah-marah, berarti aku lagi berani.',
  '@show pip.smile R',
  ': Pip bersin, dan percikan perak kecil keluar dari hidungnya.',
  '@show luna.smile R',
  'luna.smile: Itu artinya dia setuju.',
  '@rep folk 1', '@rel luna 1'
],
rb_t_kael1: [
  '@bg stars', '@music mystery',
  '@show sam.normal L', '@show kael.normal R',
  'kael.normal: Kau tidak pernah tanya soal induk naga itu.',
  'sam.normal: Kau tidak pernah terlihat ingin ditanya.',
  'kael.sad: Ia tidak menyerang. Ia berdiri di atas telurnya dan membuka sayap. Bukan untuk mengancam. Untuk menutupi. Aku tahu bedanya; aku melihat ibuku melakukannya di atas adikku waktu atap kami runtuh.',
  'kael.sad: Aku tetap menombaknya. Kapten berdiri di belakangku. Itu alasanku selama dua puluh tahun.',
  'sam.sad: Telurnya?',
  'kael.normal: Kubawa lari malam itu. Kutaruh di gua, kubungkus jubah Ordoku sendiri. Merah.',
  'sam.confused: Luna menemukannya terbungkus kain biru.',
  'kael.closed: Aku tahu. Seseorang datang sesudahku, membuang jubah merah itu, dan menggantinya. Seseorang yang tidak ingin anak itu lahir dalam warna pembunuh ibunya.',
  'sam.sad: ...Aurelia.',
  'kael.sad: Ia tahu siapa yang meninggalkan telur itu. Ia tidak pernah mencariku. Aku tidak tahu itu ampunan atau hukuman.',
  '@rel kael 1', '@rep naga 1', '@flag rb_kael_egg'
],
rb_t_maren1: [
  '@bg stars', '@music mystery',
  '@show sam.serious L', '@show maren.normal R',
  'maren.normal: Kau belum menanyakan satu hal.',
  'sam.serious: Aku tidak ingin tahu rumah mana yang kau bakar.',
  'maren.sad: Bukan itu. Aku tidak ingat rumah mana. Itu jawaban jujurnya, dan itu yang paling buruk.',
  'maren.normal: Yang kuingat suaranya. Di tengah api ada sesuatu yang bernyanyi. Kapten bilang itu mantra. Aku percaya sebelas tahun. Sekarang aku tahu itu naga yang sedang menahan atap, bernyanyi supaya anak di bawahnya tidak takut.',
  'sam.sad: ...Ia bernyanyi malam itu?',
  'maren.sad: Sampai panah ketiga. Maaf. Kupikir kau berhak tahu.',
  '@rep ordo 1', '@rel maren 1'
],
rb_t_tio1: [
  '@bg stars', '@music camp',
  '@show sam.normal L', '@show tio.normal R',
  '?rb_c5_forge tio.normal: Bilahnya menggigit dengan baik?',
  '?rb_c5_forge sam.normal: Terlalu baik.',
  '?rb_c5_forge tio.sad: Ya. Guruku juga membuat sesuatu yang bekerja terlalu baik. Bedanya, aku tahu untuk apa bilahku dipakai. Pastikan aku tidak menyesalinya.',
  '?rb_c5_quench tio.normal: Aku memimpikan api itu tiap malam. Satu tempaan yang tidak kuambil.',
  '?rb_c5_quench sam.normal: Menyesal?',
  '?rb_c5_quench tio.smile: Tidak. Aneh, ya. Guruku mengambil setiap tempaan yang ditawarkan dan mati menyesal. Aku melewatkan satu dan tidur nyenyak.',
  'tio.serious: Kalau kau menemukan Serpihan Jurang di bawah sana, bawa padaku. Besi malam hanya bisa dilawan dengan apa yang membuatnya.',
  '@rel tio 1'
],
rb_t_bian: [
  '@bg temple', '@music mystery', '@fx light',
  '@show sam.serious L', '@show bian.normal R',
  'bian.normal: Kau membaca cukup banyak untuk tahu pertanyaannya. Tanyakan.',
  'sam.serious: Kenapa kau pergi malam itu?',
  'bian.sad: Karena aku melihatnya sebelum tutupnya dipasang. Sepuluh yang lain melihat musuh. Aku melihat cermin. Ia terbuat dari apa yang kami takuti, pemburu, dan yang paling kutakuti adalah diriku sendiri yang lapar.',
  'bian.normal: Jadi aku memakai wujud ini dan menjual barang-barang yang seharusnya dikubur. Pedang untuk pemburu. Jimat untuk Ordo. Dua ratus tahun aku berkata pada diriku bahwa pedagang tidak memihak.',
  'bian.closed: Lalu seekor naga perak datang ke lapakku membeli kain biru, dan tidak menawar.',
  'sam.sad: Aurelia.',
  'bian.sad: Ia tahu aku apa. Ia hanya bilang: "Kau masih bisa memilih, Kakek. Kau hanya terlambat, bukan mati." Aku memberinya kain itu gratis. Satu-satunya barang yang pernah kuberikan gratis.',
  'bian.normal: Sekarang yang kedua. Ada sesuatu yang memakai wajahnya, pemburu. Kepala tengah menyimpannya di belakang kuil, untuk hari ketika ia perlu menawarmu. Tiga bunga bintang hitam menandai pintunya: satu di tempat mekar pertama, satu di benteng musim dingin, satu di batu nama.',
  'bian.serious: Cari ruang tersembunyi di tiga tempat itu. Dan kalau kau masuk, jangan dengarkan ia memanggil namamu.',
  '@flag rb_tomb_hint', '@rel bian 1', '@rep naga 1'
],
rb_t_malgrim: [
  '@bg temple', '@music sorrow', '@fx light',
  '@show sam.serious L', '@show malgrim.closed R',
  'sam.serious: Aku kembali.',
  '@expr malgrim normal',
  'malgrim.normal: Lebih lama dari yang kau janjikan. Lebih cepat dari yang kukira.',
  '?rb_ending_slay malgrim.smile: Aku merasakannya. Akarnya kendur semua sekaligus. Kau benar-benar melakukannya, Nak.',
  '?!rb_ending_slay malgrim.sad: Akarnya masih ada. Lebih tipis. Tapi kau tidak datang untuk melaporkan itu.',
  'sam.sad: Aku datang untuk mengakhirinya dengan benar. Seperti kataku.',
  'malgrim.smile: Seren selalu bilang, orang yang menepati janji kecil akan menepati janji besar. Ambil pedangnya. Gagang lebih dulu. Begitu caranya menyerahkan jaga.',
  '@sfx hit2', '@flash', '@dissolve R',
  '@give runeblade', '@rep guard 2', '@flag rb_malgrim_rest'
],
rb_t_raven: [
  '@bg temple', '@music mystery',
  '@show luna.normal L', '@show raven.normal R',
  'luna.normal: Kakek masih jahat?',
  'raven.sad: Aku tidak tahu, Nak. Aku berhenti menghitung.',
  'luna.serious: Aku belum maafkan Kakek.',
  'raven.normal: Itu benar. Jangan terburu-buru. Maaf yang terburu-buru itu bohong.',
  'luna.normal: Tapi Pip mau kasih ini.',
  ': Pip menjatuhkan sepotong kapur yang sudah digigit ke pangkuan Old Raven, dan pergi dengan bangga.',
  'raven.cry: ...Terima kasih.',
  '@show sam.normal L',
  'sam.normal: Kau ternyata bisa bilang itu.',
  'raven.smile: Aku pustakawan. Aku hanya butuh tujuh puluh tahun untuk menemukan halamannya.',
  '@rel raven 1', '@rep folk 1'
]
});

/* conversations offered in the Saga menu: who, scene, when */
RB.TALKS = [
  { id: 'sya', sc: 'rb_t_sya1', n: 'Malam cerah', ok: () => chCount() >= 3 },
  { id: 'luna', sc: 'rb_t_luna1', n: 'Tentang Elena', ok: () => chCount() >= 4 },
  { id: 'kael', sc: 'rb_t_kael1', n: 'Jubah merah, kain biru', ok: () => chCount() >= 4 },
  { id: 'maren', sc: 'rb_t_maren1', n: 'Yang bernyanyi di tengah api', ok: () => chCount() >= 5 && flag('rb_c4_spare') },
  { id: 'tio', sc: 'rb_t_tio1', n: 'Satu tempaan', ok: () => chCount() >= 6 },
  { id: 'bian', sc: 'rb_t_bian', n: 'Naga kesebelas', secret: 1, ok: () => flag('rb_bian_dragon') && loreCount() >= 30 },
  { id: 'malgrim', sc: 'rb_t_malgrim', n: 'Menepati janji', ok: () => !!RS().end && flag('rb_c2_hold') },
  { id: 'raven', sc: 'rb_t_raven', n: 'Sepotong kapur', ok: () => !!RS().end && flag('rb_c7_forgive') }
];
/* ---------- 12-faces.js ---------- */
/* =====================================================================
   SHARP FACES for SAM, SYA and AURELIA.
   The old expression sheet had cells of about 170 x 135 pixels and was
   stretched to the height of the cutscene, which is why it looked blurred.
   The new sheet (supplied by the owner) has 384 x 512 cells: 4 columns,
   two rows per character, eight expressions each.
   The story engine still asks for its own twenty expression names; each one
   is mapped to the closest of the eight faces that exist.
   ===================================================================== */
{ const E = SX.EXSHEET;
  if (E && E.src) {
    E.cols = 4;
    E.chars = {
      sam: { set: 'MALE', w: 384, h: 512, y: 0,
        cells: ['normal', 'senyum', 'pejam', 'terkejut', 'marah', 'takut', 'tertawa', 'serius'],
        use: { normal: 'normal', calm: 'normal', smile: 'senyum', grin: 'senyum', confident: 'senyum', shy: 'senyum', love: 'senyum', happy: 'tertawa', laugh: 'tertawa', sad: 'pejam', cry: 'pejam', disappointed: 'pejam', sleepy: 'pejam', closed: 'pejam',
          angry: 'marah', hurt: 'takut', fear: 'takut', surprised: 'terkejut', confused: 'terkejut', serious: 'serius' } },
      sya: { set: 'ELF', w: 384, h: 512, y: 1024,
        cells: ['normal', 'senyum', 'kedip', 'terkejut', 'marah', 'sedih', 'tertawa', 'serius'],
        use: { normal: 'normal', calm: 'normal', confused: 'normal', sleepy: 'normal', closed: 'normal', smile: 'senyum', shy: 'senyum', grin: 'kedip', confident: 'kedip', happy: 'tertawa', laugh: 'tertawa', love: 'tertawa',
          sad: 'sedih', cry: 'sedih', hurt: 'sedih', disappointed: 'sedih', angry: 'marah', fear: 'terkejut', surprised: 'terkejut', serious: 'serius' } },
      aurelia: { set: 'DRAGON', w: 384, h: 512, y: 2048,
        cells: ['normal', 'senyum', 'damai', 'terkejut', 'marah', 'sedih', 'tertawa', 'serius'],
        use: { normal: 'normal', calm: 'normal', confused: 'normal', smile: 'senyum', grin: 'damai', happy: 'damai', shy: 'damai', love: 'damai', sleepy: 'damai', closed: 'damai', laugh: 'tertawa',
          sad: 'sedih', cry: 'sedih', hurt: 'sedih', disappointed: 'sedih', angry: 'marah', fear: 'terkejut', surprised: 'terkejut', serious: 'serius', confident: 'serius' } }
    };
    Object.assign(E.names, { kedip: 'grin', damai: 'happy', pejam: 'closed' });
    try { E.cache.clear(); SX.PCACHE.clear(); } catch (e) {}
    RB.faces = 2;
  } }
/* ---------- 20-story-hooks.js ---------- */
/* =====================================================================
   SAGA ENGINE: portraits for the new cast, scene triggers on the 50 world
   maps, one document to find in every map, boss lines, per-frame hooks.
   ===================================================================== */

/* ---------- portraits: the new monsters reuse the engine's painters, recoloured and given their own features ---------- */
function repaint(p, fn) { const d = p.d; for (let i = 0; i < d.length; i++) { const c = d[i]; if (!c) continue; const o = fn(c & 255, c >> 8 & 255, c >> 16 & 255); if (o) d[i] = (0xff000000 | o[2] << 16 | o[1] << 8 | o[0]) >>> 0; } }
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function rgb(h, s, l) { const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [Math.round(f(p, q, h + 1 / 3) * 255), Math.round(f(p, q, h) * 255), Math.round(f(p, q, h - 1 / 3) * 255)]; }
/* shift every coloured pixel towards hue `deg`; the iris colour of the base painter is replaced by `eye` */
function shade(deg, k, sm, lm, eye) { const th = deg / 360, E = eye ? [parseInt(eye.slice(1, 3), 16), parseInt(eye.slice(3, 5), 16), parseInt(eye.slice(5, 7), 16)] : null;
  return (r, g, b) => { if (E && ((r === 255 && g === 208 && b === 64) || (r === 74 && g === 200 && b === 255))) return E; if (r > 236 && g > 236 && b > 236) return null;
    const a = hsl(r, g, b); let dh = th - a[0]; if (dh > .5) dh -= 1; if (dh < -.5) dh += 1; return rgb((a[0] + dh * k + 1) % 1, Math.min(1, a[1] * sm + (a[1] < .2 ? .25 * k : 0)), Math.min(.96, a[2] * lm)); }; }
{ const M = SX.HDMON, red = M.dravok, sil = M.aureliad, C = c => hex(c);
  M.suara = (p, o, ex, b, m, sw) => { red(p, o, ex, b, m, sw); repaint(p, shade(270, 1, .7, .2, '#b060ff')); };
  M.vor = (p, o, ex, b, m, sw) => { red(p, o, ex, b, m, sw); repaint(p, shade(356, 1, 1, .46, '#ff6a20'));
    const Hn = C('#241418'), Hl = C('#5a3038'); for (const q of [[[30, 24], [32, 10], [39, 23]], [[40, 22], [45, 5], [51, 21]], [[51, 20], [58, 2], [62, 20]]]) { p.poly(q, Hn); p.line(q[0][0] + 1, q[0][1] - 1, q[1][0], q[1][1] + 1, Hl); }
    for (const q of [[20, 41], [24, 43], [29, 39], [37, 45], [44, 41], [66, 60], [72, 72], [80, 84]]) { p.set(q[0], q[1], C('#ff7a2a')); p.set(q[0] + 1, q[1], C('#ffd040')); } };
  M.tha = (p, o, ex, b, m, sw) => { red(p, o, ex, b, m, sw); repaint(p, shade(112, 1, .8, .5, '#b8ff4a'));
    const F = C('#1e4a16'), Fl = C('#4a9a2a'); for (const q of [[[70, 44], [93, 38 + sw * 2], [94, 58], [78, 60]], [[72, 60], [91, 66 + sw * 2], [84, 80], [72, 72]]]) { p.poly(q, F); p.line(q[0][0], q[0][1], q[1][0], q[1][1], Fl); p.line(q[0][0], q[0][1] + 6, q[2][0], q[2][1], Fl); }
    for (const q of [[24, 60, 5], [36, 62, 8], [48, 62, 4], [56, 63, 6]]) p.rect(q[0], q[1], 1, q[2], C('#a8ff4a')); };
  M.ak = (p, o, ex, b, m, sw) => { red(p, o, ex, b, m, sw); repaint(p, shade(262, 1, .9, .56, '#e0d0ff'));
    const Hn = C('#2e2250'), Hl = C('#e0d0ff'); p.line(62, 24, 80, 4, Hn, 3); p.line(80, 4, 92, 8, Hn, 2); p.line(78, 8, 72, 0, Hn, 2); p.set(92, 8, Hl); p.set(72, 0, Hl); p.set(80, 3, Hl);
    p.ell(34, 28, 3, 2, Hl); p.set(34, 28, C('#2a0a4a')); for (const q of [[86, 14], [68, 6], [90, 22], [60, 12], [76, 16]]) p.set(q[0], q[1] + (sw ? 1 : 0), C('#ffffff')); };
  M.vyraxis = (p, o, ex, b, m, sw) => { red(p, o, ex, b, m, sw); repaint(p, shade(282, .9, .85, .82)); for (const q of [[86, 6], [94, 2], [66, 10], [72, 8]]) p.set(q[0], q[1], C('#ffd060')); };
  M.kaelith = (p, o, ex, b, m, sw) => { sil(p, o, ex, b, m, sw); repaint(p, (r, g, bl) => { if (r === 74 && g === 200 && bl === 255) return [150, 170, 190]; const a = hsl(r, g, bl); return rgb(a[0], a[1] * .45, a[2] * .8); });
    const K = C('#1a1224'); for (const y of [64, 78, 92]) { p.line(60, y, 92, y - 4, K); for (let x = 62; x < 92; x += 5) p.line(x, y - 3, x + 1, y + 2, K); } };
  M.noctis = (p, o, ex, b, m, sw) => { M.malgrim(p, o, ex, b, m, sw); repaint(p, shade(268, .8, .6, .86)); };
  M.aeron = (p, o, ex, b, m, sw) => { M.glacius(p, o, ex, b, m, sw); repaint(p, shade(46, .85, 1, 1)); };
}

/* ---------- every world map tells its own story on the loading screen ---------- */
RB.MAPS.forEach((R, r) => R.forEach((e, m) => { const k = 'st.' + (W0 + r * 5 + m) + '.l', o = LOC.id[k] || ''; LOC.id[k] = e[0] + (o ? ' ' + o : ''); }));

/* ---------- boss lines (never stop the fight) ---------- */
const BARKS = [
  ['suara', 'Pukul yang keras. Ia tidak merasakan apa-apa.', 'Kau memukul orang yang sama, pemburu. Dua kali.', ''],
  ['arachne', 'Jangan dekati telur-telurku.', 'Ia bilang mereka aman selama aku berdiri.', 'Cepat... sebelum benangnya menarik lagi.'],
  ['malgrim', 'Kuda-kudamu masih terlalu lebar, Nak.', 'Bagus. Sekarang tanpa benci.', 'Sedikit lagi. Lalu dengarkan aku.'],
  ['glacius', 'Celah ini tertutup.', 'Bintang... akan datang.', 'Aku... menunggu...'],
  ['zahra', 'Bayanganku menggerakkan tanganku. Maaf, sayang.', 'Dua ratus tahun, dan aku lupa caranya berdarah.', 'Sedikit lagi. Aku ingin selesai.'],
  ['ignis', 'AKU TIDAK BISA BERHENTI!', 'Mereka memberiku makan tulang!', 'Kecilkan aku... sedikit lagi...'],
  ['kaelith', 'Jangan menahan diri. Ia tidak menahan diri waktu menjahitku.', 'Adikku melawanmu seperti ini?', 'Tidak. Ia tidak melawan. Aku tahu.'],
  ['noctis', 'Aku bukan rajamu sekarang.', 'Dua ratus tahun mengingat... izinkan aku lupa.', 'Potong benangnya, seperti kami memotong nama itu.'],
  ['aeron', 'Tombak ini bukan milikku lagi!', 'Rantainya! Patahkan rantainya!', 'Jangan ragu. Aku sudah memaafkanmu.'],
  ['vyraxis', 'Tunjukkan tanganmu, pembantai naga.', 'Lebih baik. Yang di bawah tidak akan memberimu jeda.', 'Sekarang. Apa yang kau lakukan dengan pukulan terakhir?']
];

/* ---------- documents: one lies in every world map, before the first arena ---------- */
const SPR_LORE = [0, 1].map(f => mkSpr(12, 12, p => { const P = H('#f0e3c2'), S = H('#c8a878'), R = H('#c8322b'); p.rect(2, 2 + f, 8, 7, P); p.rect(1, 1 + f, 10, 2, S); p.rect(1, 8 + f, 10, 2, S); p.rect(4, 4 + f, 4, 1, H('#7a5236')); p.rect(4, 6 + f, 3, 1, H('#7a5236')); p.set(9, 5 + f, R); }));
function placeLore(L, st) { const id = RB.mapLore(st.r, st.m); if (!D.lore[id] || SS().lore[id]) return; const cp = L.cps[0]; if (!cp) return;
  let x = cp.x - 72, y = groundBelow(x, cp.y - 48); for (let k = 0; k < 6 && (y == null || Math.abs(y - cp.y) > 64); k++) { x += 16; y = groundBelow(x, cp.y - 48); }
  if (y == null) { x = cp.x - 12; y = cp.y; } RB.obj.push({ k: 'lore', id, x, y, t: 0 }); }
function takeLore(o) { o.dead = 1; STORY.unlock('lore', o.id); STORY.flushNotes(); cnt('rb_lore', loreCount()); try { AU.sfx('check'); } catch (e) {}
  label(TR('DOCUMENT FOUND', 'DOKUMEN DITEMUKAN'), o.x, o.y - 26, '#ffe27a'); ring(o.x, o.y - 8, 'white'); sparks(o.x, o.y - 8, 10, 'gold', 1.6);
  const n = loreCount(); for (const k of [10, 25, 40, 60]) if (n === k) note('legend', TR('Archive', 'Arsip') + ' ' + n, TR('Lore collected', 'Lore terkumpul'), 'scroll'); if (n >= loreIds().length) try { unlockAch('rb_lore'); } catch (e) {} save(); }

/* ---------- dragons that must survive their own defeat (Kaelith, Vyraxis) ---------- */
{ const h0 = Dragon.prototype.hit; Dragon.prototype.hit = function (o) {
    if (!this._rbYield || this.st === 'dead' || this.st === 'intro' || !o) return h0.call(this, o);
    const s = this._rbs || (this._rbs = {}); if (s.yield) return 0; const floor = Math.ceil(this.maxHp * .03);
    if (this.hp - (o.dmg || 0) > floor) return h0.call(this, o);
    const d = Math.max(0, this.hp - floor), r = d > 0 ? h0.call(this, Object.assign({}, o, { dmg: d })) : 1; this.hp = Math.max(this.hp, floor);
    this.st = 'stun'; this.t = 0; this.stun = 1e7; this.mv = null; this.fly = 0; this.y = this.gy - 44; s.yield = 1; return r || 1; }; }
function calm(b) { for (const sh of G.shots) if (sh.from === 'e') sh.life = 0; G.zones.length = 0; RB.hz.length = 0; for (const p of G.players) p.inv = Math.max(p.inv, 90); if (b) b.gap = Math.max(b.gap || 0, 70); }
function yieldDone(b) { SAVE.stats.kills++; G.stats.kills++; try { gainExp(b.c.exp); } catch (e) {} dropLoot(b.x, b.gy - 10, b.c.gold); ring(b.x, b.y, 'big'); ring(b.hx, b.hy, 'white'); sparks(b.x, b.y - 10, 30, 'ice', 3); G.flash = 14; b.gone = true; G.shots = []; G.zones = []; try { AU.music(null); AU.sfx('chime'); } catch (e) {} }

/* ---------- scene triggers ---------- */
RB.playQ = function (ids) { let p = Promise.resolve(); for (const id of ids) p = p.then(() => STORY.cut(id)); return p; };
function storyStep() {
  if (VN.active || G.state !== 'play') return; const L = G.lvl; if (!L) return; const st = STAGES[L.i]; if (!st) return;
  if (RB.specialStep && RB.specialStep(L, st)) return;
  if (!st.w) return; const r = st.r, m = st.m;
  if (!L._rb) { L._rb = 1;
    if (!sagaOn()) { if (!flag('rb_wait') && !flag('rb_gate_seen')) { setFlag('rb_gate_seen', 1); STORY.cut('rb_gate').then(() => { if (flag('rb_go')) L._rb = 0; else note('info', TR('Second Saga', 'Babak Kedua'), TR('Start it any time from the Saga menu.', 'Bisa dimulai kapan saja dari menu Saga.'), 'scroll'); }); } return; }
    if (chOpen(r)) { const q = []; for (const id of ['rb' + r + '_0'].concat(m >= 2 ? ['rb' + r + '_2'] : [])) if (STORY.should(id)) q.push(id); if (q.length) { RB.playQ(q); return; } } }
  const b = G.boss; if (!b || b.gone || m !== 4 || !chOpen(r)) return; const A = L.arenas.find(a => a.e === b); if (!A || A.kind !== 'boss') return;
  const s = b._rbs || (b._rbs = {}), hp = b.hp / b.maxHp, B = BARKS[r], endId = 'rb' + r + '_4_end';
  if (!s.pre) { s.pre = 1; if (b.c.dragon && STORY.should(endId)) b._rbYield = 1; const id = 'rb' + r + '_4_pre'; if (STORY.should(id)) { STORY.cut(id); return; } }
  if (b.st === 'intro') return;
  if (b.st !== 'dead' && !s.yield) { if (!s.b1) { s.b1 = 1; RB.bark(B[0], B[1], 'angry'); } else if (!s.b2 && hp < .55) { s.b2 = 1; RB.bark(B[0], B[2], 'hurt'); } else if (!s.b3 && hp < .22) { s.b3 = 1; RB.bark(B[0], B[3], 'sad'); } }
  if (s.yield && !s.yd) { s.yd = 1; calm(b); (STORY.should(endId) ? STORY.cut(endId) : Promise.resolve()).then(() => yieldDone(b)); return; }
  if (!b.c.dragon && b.st === 'dead' && b.t >= 34 && !s.end) { s.end = 1; if (STORY.should(endId)) STORY.cut(endId); }
  if (b.c.dragon && !b._rbYield && b.st === 'dead' && b.t >= 262 && !s.end) { s.end = 1; if (STORY.should(endId)) STORY.cut(endId); }
}
RB.storyStep = storyStep;

/* ---------- per-frame hooks ---------- */
RB.tick = function () { const L = G.lvl; if (!L) return;
  for (let i = RB.obj.length - 1; i >= 0; i--) { const o = RB.obj[i]; o.t++; if (o.dead) { RB.obj.splice(i, 1); continue; }
    if (o.k === 'lore') { if (G.time % 9 === 0 && SAVE.set.q > 0) pt(o.x + rnd(-5, 5), o.y - rnd(4, 16), 0, rnd(-.5, -.2), 18, PC.gold, 1, 0, 1); for (const p of G.players) if (p.alive && Math.abs(p.x - o.x) < 14 && Math.abs(p.y - o.y) < 26) { takeLore(o); break; } }
    else if (o.upd) o.upd(o, L); }
  if (RB.worldTick) RB.worldTick(L); };
RB.draw = function (c) { const L = G.lvl; if (!L) return; c.save(); c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  for (const o of RB.obj) { if (o.dead || o.x < G.cam.x - 80 || o.x > G.cam.x + G.VW + 80) continue;
    if (o.k === 'lore') { const g = SPR.glow && SPR.glow.gold && SPR.glow.gold.s, y = o.y - 14 + Math.sin(o.t * .07) * 2; if (g) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45 + Math.sin(o.t * .1) * .15; c.drawImage(g, Math.round(o.x - g.ax), Math.round(y + 6 - g.ay)); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } c.drawImage(SPR_LORE[(o.t >> 4) & 1], Math.round(o.x - 6), Math.round(y)); }
    else if (o.draw) o.draw(c, o); }
  if (RB.worldDraw) RB.worldDraw(c, L);
  c.restore(); if (RB.screenDraw) RB.screenDraw(c, L); };
{ const s0 = window.step; window.step = function () { s0(); try { RB.tick(); storyStep(); } catch (e) { if (!RB.err) { RB.err = 1; console.error('[RB] step', e); } } }; }
{ const dw0 = window.drawWorld; window.drawWorld = function (c) { dw0(c); try { RB.draw(c); } catch (e) { if (!RB.derr) { RB.derr = 1; console.error('[RB] draw', e); } } }; }
{ const sl0 = window.startLevel; window.startLevel = async function (i) { RB.obj = []; RB.hz = []; RB.evt = null; RB.cmpE = null; if (RB.fxOff) RB.fxOff();
    try { if (RB.beforeLevel) await RB.beforeLevel(+i); } catch (e) { console.error('[RB] before level', e); }
    const r = await sl0.apply(this, arguments);
    try { const L = G.lvl, st = L && STAGES[L.i]; if (L && st && L.i === +i) { if (st.w && hostSim()) placeLore(L, st); if (RB.onLevel) RB.onLevel(L, st); } } catch (e) { console.error('[RB] level', e); } return r; }; }
/* ---------- 30-vorthak.js ---------- */
/* =====================================================================
   VORTHAK, THE ABYSSAL KING
   Three heads with their own palettes, necks and kits, three hearts (three lives
   with different mechanics), head breaking, telegraphed attacks, arena changes per
   life, a cinematic before the final devour, and stakes that change the fight.
     life 1 THE DORMANT BEAST    only VOR is awake: claws, black fire, tail, stomp
     life 2 THE AWAKENED ABYSS   THA wakes: two heads attack at once, storm, faster
     life 3 THE FINAL DEVOURER   AK wakes: lightning that counts, cages, the arena
                                 crumbles, and the Devour ultimate
   Every head state is a plain number on the entity, so the existing co-op snapshot
   carries it to the guest without changes.
   ===================================================================== */
Object.assign(DPAL, {
  abyss: { B: ['#2a1630', '#4a2a54', '#120816'], B2: '#1c0c22', BL: ['#4a2032', '#7a3a4e', '#220c16'], HN: ['#1a1420', '#40344a', '#0a080e'], G: '#b060ff', DK: '#08040c', EYE: '#ff3a2a', EYE2: '#ffb040', M1: '#1a0410', M2: '#ff3a6a', GL: '#c060ff' },
  vkVor: { B: ['#3a0c12', '#6e1a22', '#1a0408'], B2: '#24060a', BL: ['#5a1a1a', '#8a3020', '#2a0a0a'], HN: ['#140c10', '#3a2a30', '#060406'], G: '#ff6a20', DK: '#0a0204', EYE: '#ff7a20', EYE2: '#ffe060', M1: '#0a0204', M2: '#ff5a2a', GL: '#ff4a1a' },
  vkTha: { B: ['#1a3a6a', '#3a7ac8', '#0a1a3a'], B2: '#122a50', BL: ['#a8e0ff', '#e8f8ff', '#5a8ab8'], HN: ['#d8f0ff', '#ffffff', '#7aa0c8'], G: '#bff0ff', DK: '#040a18', EYE: '#e0faff', EYE2: '#4ac8ff', M1: '#06102a', M2: '#8ae8ff', GL: '#8ae8ff' },
  vkAk: { B: ['#141018', '#2e2634', '#060408'], B2: '#0c0a10', BL: ['#3a1a2a', '#6a2a40', '#1a0810'], HN: ['#1a1418', '#3a3038', '#080608'], G: '#c060ff', DK: '#020102', EYE: '#ff2a4a', EYE2: '#ffb0c0', M1: '#0a0206', M2: '#a040ff', GL: '#9040ff' }
});
const VKN = ['VOR', 'THA', 'AK'], VKC = ['#ff6a20', '#6ad0ff', '#b050ff'], VKP = ['vkVor', 'vkTha', 'vkAk'];
const BLACKF = ['#ff6a8a', '#a03aa0', '#3a1040', '#12060f'];

/* ---------- art: one body, three heads (baked once per session, in steps during the loading screen) ---------- */
function blackWings(R) { for (const k of ['wing', 'wingB']) R[k] = R[k].map(cv => { const c = mkCanvas(cv.width, cv.height), x = ctx2d(c); x.drawImage(cv, 0, 0); const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > g * 1.5 && r > b * 1.25 && r > 36) { const l = (r + g + b) / 3; d[i] = Math.round(l * .32 + 10); d[i + 1] = Math.round(l * .12 + 4); d[i + 2] = Math.round(l * .52 + 16); } }
  x.putImageData(im, 0, 0); c.ax = cv.ax; c.ay = cv.ay; return c; }); }
RB.vkBake = async function (prog) { if (RB.VKR) return RB.VKR; const sl = () => new Promise(r => setTimeout(r, 0)); const body = bakeDragonPal(DPAL.abyss); blackWings(body); if (prog) prog(.25); await sl();
  const heads = []; for (let i = 0; i < 3; i++) { heads.push(bakeDragonPal(DPAL[VKP[i]])); if (prog) prog(.25 + .25 * (i + 1)); await sl(); }
  return RB.VKR = { body, heads }; };

/* ---------- the enemy entry and the minions ---------- */
ENEMY.vorthak = { n: 'Vorthak, the Abyssal King', boss: 1, dragon: 1, vk: 1, phases: 3, hp: 54000, dmg: 86, exp: 9000, gold: 5000, w: 110, h: 56, dn: 'VORTHAK' };
reg('en.vorthak', 'Vorthak, the Abyssal King', 'Vorthak, Sang Raja Jurang');
reg('en.vorthak.d', 'Three heads, three hearts, three lives. Made of what dragons fear.', 'Tiga kepala, tiga jantung, tiga nyawa. Terbuat dari apa yang ditakuti naga.');
function foe(key, base, n, nid, r, o, f) { const b = ENEMY[base], hs = X.HS[r], ds = X.DS[r], e = Object.assign({}, b, { n, wr: r, wb: base }, f || {});
  e.hp = Math.round(b.hp * hs * (o.hpM || 1)); e.dmg = Math.round(b.dmg * ds * (o.dmgM || 1)); e.exp = Math.round(b.exp * hs * (o.xpM || 1)); e.gold = Math.round(b.gold * (1 + .5 * r) * (o.xpM || 1));
  if (e.art && o.tint != null && e.art.indexOf('@') < 0) e.art = e.art + '@' + o.tint; ENEMY[key] = e; reg('en.' + key, n, nid || n); return e; }
RB.foe = foe;
foe('rb_vgema', 'skeleton', 'Abyss Echo', 'Gema Jurang', 9, { hpM: 1.2, dmgM: 1.1, tint: 7 }, { elite: '#b060ff' });
foe('rb_vgema2', 'assassin', 'Abyss Stalker', 'Penyergap Jurang', 9, { hpM: 1.1, tint: 7 }, { rbT: 'ambush', elite: '#b060ff' });
foe('rb_vbat', 'bat', 'Abyss Wing', 'Sayap Jurang', 9, { hpM: 1.3, tint: 7 }, {});

/* ---------- the stage: a short descent, then the throne ---------- */
const ABYSS_T = { key: 'abyss', name: 'Abyssal Throne', style: 'basalt', fill: ['#1e1228', '#140a1c', '#2c1a3a'], cap: ['#4a2a62', '#7a4aa0', '#22122e'], capH: 3, plat: ['#3a2448', '#5c3a70', '#1e1028'], liquid: ['#3a0a5a', '#b060ff', '#1a0430'], dark: .5, amb: '#06020e', weather: 'ember', deco: ['crystal', 'bone', 'skullD', 'glowshroom'] };
STAGES[ABYSS] = { name: 'Takhta Jurang', mode: 'rbabyss', art: 5, music: 'abyss', boss: 'vorthak', tier: 18, theme: ABYSS_T, bgTint: { m: [.72, .5, 1.12], sat: .6 }, pool: ['rb_vgema', 'rb_vgema2', 'rb_vbat'], wl: 'ABYSS', line: '' };
SCRIPT[ABYSS] = b => b.flat(12).sign(3).torch(6).flat(10).e('rb_vgema', 5).e('rb_vgema', 9).up(1).flat(10).e('rb_vbat', 4, 4).e('rb_vgema2', 8).gap(4, 'water').flat(12).plat(3, 3, 4).e('rb_vgema', 6).e('rb_vbat', 10, 5).down(1)
  .flat(8).cp(3).flat(6).pot(2).arena(58, 'boss', 'vorthak').plat(10, 3, 5).plat(26, 4, 6).plat(43, 3, 5).flat(6);
reg('st.' + ABYSS, 'Abyssal Throne', 'Takhta Jurang');
reg('st.' + ABYSS + '.l', 'Below the last stake there is a stair nobody carved. It grows.', 'Di bawah pasak terakhir ada tangga yang tidak dipahat siapa pun. Tangga itu tumbuh.');

/* the ten stakes stand in the throne room: the ones you kept glow, the ones that fell are stumps */
SPR.rb_stkH = mkSpr(14, 50, p => { const S = H('#c8b890'), L = H('#fff0c0'), D = H('#7a6a4a'), G2 = H('#ffe27a'); p.rect(3, 4, 8, 46, S); p.rect(4, 2, 6, 3, S); p.rect(6, 0, 2, 2, S); p.rect(3, 4, 2, 46, L); p.rect(9, 4, 2, 46, D); for (let y = 8; y < 46; y += 6) { p.set(6, y, G2); p.set(7, y + 2, G2); p.set(6, y + 3, G2); } p.rect(1, 46, 12, 4, D); });
SPR.rb_stkB = mkSpr(14, 20, p => { const S = H('#4a4048'), D = H('#2a2228'), V = H('#b060ff'); p.poly([[3, 20], [3, 8], [5, 4], [7, 9], [9, 3], [11, 8], [11, 20]], S); p.rect(9, 8, 2, 12, D); p.line(5, 6, 8, 18, V); p.rect(1, 17, 12, 3, D); });

/* ---------- hazards: telegraphed first, then active; host simulates, the guest receives them in the snapshot ---------- */
const HZK = ['claw', 'sweep', 'rock', 'black', 'venom', 'bolt', 'rune', 'land', 'safe', 'void', 'wallwarn'];
function hz(k, x, w, h, tele, life, dmg, o) { const z = Object.assign({ k, x, y: G.arenaG || 0, w, h, tele: tele | 0, tele0: tele | 0, life: life | 0, t: 0, dmg }, o); if (o && o.y != null) z.y = o.y; else if (G.boss && G.boss.gy) z.y = G.boss.gy; RB.hz.push(z); return z; }
RB.hzTick = function () { const Z = RB.hz;
  for (let i = Z.length - 1; i >= 0; i--) { const z = Z[i];
    if (z.follow != null) { const q = G.players[z.follow]; if (q && q.alive && z.tele > z.tele0 * .45) z.x = q.x; }
    if (z.tele > 0) { z.tele--; if (z.tele === 0) { if (z.k === 'bolt') { AU.sfx('bolt'); G.ltn = Math.max(G.ltn | 0, 6); G.shake = Math.max(G.shake, 3); } else if (z.k === 'rock') { dust(z.x, z.y, 6); AU.sfx('stomp'); } else if (z.k === 'venom') AU.sfx('hiss'); else if (z.k === 'land' || z.k === 'claw' || z.k === 'sweep') G.shake = Math.max(G.shake, 4); } continue; }
    z.life--; z.t++;
    if (z.dmg > 0) { const b = [z.x - z.w / 2, z.y - z.h, z.w, z.h]; for (const p of G.players) if (p.alive && ovl(b, p.box())) { const rr = p.hurt(z.dmg, (p.x > z.x ? 1 : -1) * (z.knock ? 3.4 : 2), z.knock ? -3.6 : -2.5, { x: z.x }, { unblock: 1, knock: z.knock, slow: z.slow }); if (rr && rr !== 'parry' && z.k === 'bolt' && RB.curse) RB.curse(p); } }
    if (z.k === 'black' && G.time % 2 === 0 && SAVE.set.q > 0) pt(z.x + rnd(-z.w / 2, z.w / 2), z.y - rnd(0, z.h * .7), rnd(-.3, .3), rnd(-1.4, -.5), rndi(12, 22), PC.fire, chance(.4) ? 2 : 1, -.02, 1);
    else if (z.k === 'venom' && G.time % 5 === 0 && SAVE.set.q > 0) pt(z.x + rnd(-z.w / 2, z.w / 2), z.y - 2, 0, rnd(-.6, -.2), 20, PC.ice, 1, 0, 1);
    if (z.life <= 0) Z.splice(i, 1); } };
const HZC = { claw: '#ff5a4a', sweep: '#ff5a4a', rock: '#c8c0d0', black: '#ff7a30', venom: '#8ae8ff', bolt: '#c060ff', rune: '#b060ff', land: '#ff5a4a', safe: '#ffe27a', void: '#c060ff', wallwarn: '#c8b8ff' };
function hzDraw(c) { const tm = G.time;
  for (const z of RB.hz) { const x = Math.round(z.x - z.w / 2), w = z.w, col = HZC[z.k] || '#ff5a30';
    if (z.k === 'safe') { const a = .25 + .12 * Math.sin(tm * .2); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = '#ffe27a'; c.fillRect(x, z.y - 120, w, 120); c.globalAlpha = a + .3; c.fillRect(x + 4, z.y - 3, w - 8, 3); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if ((tm >> 3) & 1) { c.fillStyle = '#ffe27a'; c.fillRect(Math.round(z.x) - 3, z.y - 130, 7, 2); c.fillRect(Math.round(z.x) - 2, z.y - 128, 5, 2); c.fillRect(Math.round(z.x) - 1, z.y - 126, 3, 2); } continue; }
    if (z.tele > 0) { const k = 1 - z.tele / Math.max(1, z.tele0);
      if (z.k === 'rock') { const r = Math.round(4 + k * 8); c.globalAlpha = .45; c.fillStyle = '#000000'; c.fillRect(Math.round(z.x - r), z.y - 2, r * 2, 2); c.globalAlpha = 1; if (z.tele < 16 && SPR.rock) c.drawImage(SPR.rock, Math.round(z.x - SPR.rock.ax), Math.round(z.y - 8 - z.tele * 9 - SPR.rock.ay)); continue; }
      if (z.k === 'bolt') { if ((tm >> 1) & 1 || z.tele < 10) { c.globalAlpha = .25 + k * .4; c.fillStyle = col; c.fillRect(Math.round(z.x), z.y - z.h, 1, z.h); c.fillRect(Math.round(z.x) - 3, z.y - 2, 7, 2); c.globalAlpha = 1; } if (z.n) txt(c, String(z.n), z.x, z.y - 40 - Math.round(k * 6), '#ff8ab0', 1, 1); continue; }
      if (z.k === 'rune') { const r = 6 + k * 10; c.strokeStyle = col; c.globalAlpha = .5 + .4 * Math.sin(tm * .4); c.beginPath(); c.ellipse(z.x, z.y - 2, r, r * .35, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; continue; }
      if (z.k === 'venom' && z.tele < 14) for (let j = 0; j < 3; j++) { c.fillStyle = '#bff0ff'; c.fillRect(Math.round(z.x - 8 + j * 8), Math.round(z.y - 4 - z.tele * 6), 2, 4); }
      if ((tm >> 2) & 1 || z.tele < 8) { c.fillStyle = col; c.fillRect(x, z.y - 2, w, 2); c.globalAlpha = .18 + k * .16; c.fillRect(x, z.y - z.h, w, z.h); c.globalAlpha = 1; }
      continue; }
    const fade = z.life < 6 ? z.life / 6 : 1;
    if (z.k === 'black') { for (let i = 0; i < w; i += 3) { const hh = Math.round(z.h * .75 * fade * (.4 + .6 * Math.abs(Math.sin(i * 1.3 + tm * .35)))); c.fillStyle = '#5a1206'; c.fillRect(x + i, z.y - hh, 2, hh); c.fillStyle = i % 2 ? '#ff8a20' : '#fff0a0'; c.fillRect(x + i, z.y - hh, 2, 1); } }
    else if (z.k === 'venom') { c.fillStyle = '#1a3a5a'; c.fillRect(x, z.y - 3, w, 3); c.fillStyle = '#bff0ff'; for (let i = 0; i < w; i += 4) c.fillRect(x + i, z.y - 4 - ((i + tm >> 2) % 3), 2, 2); }
    else if (z.k === 'bolt') { const px = Math.round(z.x), top = z.y - z.h; c.fillStyle = z.t & 1 ? '#ff3a6a' : '#6a1aa8'; let yy = top, xx = px; while (yy < z.y) { const nx = px + rndi(-4, 4), ny = Math.min(z.y, yy + rndi(6, 14)), st = Math.max(Math.abs(nx - xx), ny - yy); for (let j = 0; j <= st; j++) c.fillRect(Math.round(xx + (nx - xx) * j / st), Math.round(yy + (ny - yy) * j / st), 2, 1); xx = nx; yy = ny; } c.globalAlpha = .3 * fade; c.fillRect(px - 6, z.y - 3, 13, 3); c.globalAlpha = 1; }
    else if (z.k === 'claw' || z.k === 'land' || z.k === 'sweep') { c.fillStyle = '#ffffff'; for (let j = 0; j < 3; j++) c.fillRect(x + 6 + j * Math.round((w - 12) / 3), z.y - 4 - j * 3, Math.round(w / 4), 2); }
    else if (z.k === 'void') { const r = Math.round((1 - fade) * 18 + 8); c.globalAlpha = fade * .8; c.fillStyle = '#2a0a3a'; c.fillRect(Math.round(z.x - r), z.y - z.h, r * 2, z.h); c.fillStyle = '#c060ff'; c.fillRect(Math.round(z.x - r), z.y - z.h, 1, z.h); c.fillRect(Math.round(z.x + r), z.y - z.h, 1, z.h); c.globalAlpha = 1; } } }
RB.hzDraw = hzDraw;

/* ---------- custom projectiles (drawn here; moved and collided by the game's own shot code) ---------- */
function shotDraw(c) { const tm = G.time; for (const s of G.shots) { if (!s.kind || s.kind.charCodeAt(0) !== 114 || s.kind.slice(0, 2) !== 'rb') continue; const x = Math.round(s.x), y = Math.round(s.y);
  if (s.kind === 'rbfire') { c.fillStyle = '#8a1a06'; c.fillRect(x - 4, y - 4, 8, 8); c.fillStyle = '#ff8a20'; c.fillRect(x - 3, y - 5, 6, 1); c.fillRect(x - 5, y - 2, 1, 4); c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = '#fff0a0'; c.fillRect(x - 1, y - 1, 2, 2); }
  else if (s.kind === 'rbvenom') { c.fillStyle = '#1a3a6a'; c.fillRect(x - 4, y - 4, 8, 8); c.fillStyle = '#8ae8ff'; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = '#ffffff'; c.fillRect(x - 2, y - 2, 2, 2); }
  else if (s.kind === 'rbwall') { const h = s.h || 30; for (let i = 0; i < h; i += 3) { const ww = Math.round(3 + 3 * Math.abs(Math.sin(i * .7 + tm * .5))); c.fillStyle = (i + tm) & 2 ? '#ff3a6a' : '#4a1a7a'; c.fillRect(x - ww + rndi(-1, 1), y - i - 3, ww * 2, 2); } }
  else if (s.kind === 'rbspear') { const d = s.vx < 0 ? -1 : 1; c.fillStyle = '#fff6c0'; c.fillRect(x - d * 14, y, 18, 1); c.fillStyle = '#ffe27a'; c.fillRect(x - d * 12, y - 1, 12, 1); c.fillRect(x - d * 12, y + 1, 12, 1); c.fillStyle = '#ffffff'; c.fillRect(x + d * 4, y - 1, 2, 3); c.fillRect(x + d * 6, y, 2, 1); }
  else if (s.kind === 'rbrune') { c.strokeStyle = '#8ae8ff'; c.globalAlpha = .9; c.beginPath(); c.arc(x, y, 6, tm * .3, tm * .3 + 4.6); c.stroke(); c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.fillRect(x - 1, y - 1, 2, 2); } } }
RB.shotDraw = shotDraw;
function shotTick() { for (const s of G.shots) { if (!s.kind || s.kind.slice(0, 2) !== 'rb') continue;
  if (s.home && s.from === 'e') { const p = nearestP(s.x, s.y); if (p) { const dx = p.x - s.x, dy = p.y - 12 - s.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(s.vx, s.vy) || 1.5; s.vx += (dx / d * sp - s.vx) * s.home; s.vy += (dy / d * sp - s.vy) * s.home; } }
  if (SAVE.set.q > 0 && G.time % 2 === 0) { if (s.kind === 'rbfire') pt(s.x, s.y, rnd(-.3, .3), rnd(-.6, -.1), 14, PC.fire, 1, 0, 1); else if (s.kind === 'rbvenom') pt(s.x, s.y, rnd(-.2, .2), rnd(-.2, .2), 14, PC.ice, 1, 0, 1); else if (s.kind === 'rbspear') pt(s.x - s.vx * 2, s.y, 0, 0, 10, PC.gold, 1, 0, 1); } } }
RB.shotTick = shotTick;

/* ---------- geometry and drawing ---------- */
const mouthOf = (V, i) => [V['h' + i + 'x'] + V.dir * 40, V['h' + i + 'y'] + 4];
function vkGeo(V) { const d = V.dir, base = [[V.x + d * 36, V.y - 12], [V.x + d * 28, V.y - 18], [V.x + d * 42, V.y - 16]], necks = [];
  for (let i = 0; i < 3; i++) { const n0 = base[i], Hh = [V['h' + i + 'x'] - d * 6, V['h' + i + 'y'] + 2], C = [(n0[0] + Hh[0]) / 2 - d * (6 + i * 4), Math.min(n0[1], Hh[1]) - 18 - i * 6], N = [];
    for (let k = 0; k < 12; k++) { const u = k / 11, A = (1 - u) * (1 - u), Bq = 2 * u * (1 - u), Cq = u * u; N.push([A * n0[0] + Bq * C[0] + Cq * Hh[0], A * n0[1] + Bq * C[1] + Cq * Hh[1], Math.round(8 - u * 3)]); } necks.push(N); }
  const tail = []; let tx = V.x - d * 42, ty = V.y + 2; for (let i = 0; i < 11; i++) { const a = V.tailA + i * V.tailCurl + Math.sin(G.time * .05 + i * .6) * .1; tx -= d * Math.cos(a) * 10; ty += Math.sin(a) * 10; if (ty > V.gy - 5) ty = V.gy - 5; tail.push([tx, ty]); }
  return { necks, tail }; }
function drawVK(c, V) { const K = RB.VKR; if (!K) return; const R = K.body, d = V.dir, a = V.alpha === undefined ? 1 : V.alpha; if (a <= 0) return; if (a < 1) c.globalAlpha = a;
  const g = vkGeo(V), wfi = [0, 1, 2, 3, 2, 1][Math.floor(V.wf) % 6], tuck = V.fly ? -9 : 0, W = (s, f) => f > 0 ? (s._w || (s._w = tint(s, '#ffffff'))) : s, up = V.legUp ? 8 : 0;
  if (SAVE.set.q > 0 && SPR.glow && SPR.glow.violet) { const gl = SPR.glow.violet.l; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (a < 1 ? a : 1) * (.16 + .06 * Math.sin(G.time * .05) + (V.life >= 3 ? .08 : 0)); c.drawImage(gl, Math.round(V.x - gl.ax), Math.round(V.y - 10 - gl.ay)); c.restore(); if (a < 1) c.globalAlpha = a; }
  dspr(c, R.wingB[wfi], V.x - d * 14, V.y - 20, d); dspr(c, R.legB2, V.x - d * 34, V.y + 6 + tuck, d); dspr(c, R.legF2, V.x + d * 22, V.y + 6 + tuck - up * .6, d);
  const tp = [[V.x - d * 38, V.y + 2]].concat(g.tail), T = []; for (let i = 0; i < tp.length - 1; i++) for (let k = 0; k < 3; k++) { const u = k / 3; T.push([tp[i][0] + (tp[i + 1][0] - tp[i][0]) * u, tp[i][1] + (tp[i + 1][1] - tp[i][1]) * u, Math.max(2, Math.round(9 - (i * 3 + k) * .2))]); }
  for (let i = 2; i < T.length - 4; i += 4) dspr(c, R.spike[i < 12 ? 1 : 0], T[i][0] + d * 2, T[i][1] - T[i][2] + 1, d);
  const Lt = T[T.length - 1]; dspr(c, R.tip, Lt[0], Lt[1], -d); dragonTube(c, T, V.flashB, d, 1, R);
  dspr(c, W(R.body, V.flashB), V.x, V.y, d);
  for (const i of [1, 0, 2]) { const N = g.necks[i], HR = K.heads[i], fl = V['f' + i] > 0, aw = V['aw' + i], br = V['k' + i];
    for (let k = 2; k < N.length - 1; k += 3) dspr(c, HR.spike[k < 6 ? 2 : 1], N[k][0] - d * (N[k][2] - 2), N[k][1] - N[k][2] + 2, d);
    dragonTube(c, N, fl || V.flashB > 0, d, 0, HR);
    const n5 = N[N.length - 3], hx = V['h' + i + 'x'], hy = V['h' + i + 'y'], ha = clamp(Math.atan2(hy - n5[1], d * (hx - n5[0])), -1, 1), jaw = clamp(V['j' + i] | 0, 0, 2), s = HR.head[br ? 1 : jaw];
    dspr(c, W(s, fl ? 1 : 0), hx, hy, d, ha * .6);
    const e = HR.eye, ca = Math.cos(ha * .6), sa = Math.sin(ha * .6), ex = hx + d * (e[0] * ca - e[1] * sa), ey = hy + (e[0] * sa + e[1] * ca);
    if (br) { c.save(); c.globalAlpha = (a < 1 ? a : 1) * .5; dspr(c, s._k || (s._k = tint(s, '#0a0410')), hx, hy, d, ha * .6); c.restore(); if (a < 1) c.globalAlpha = a; c.fillStyle = '#ff3a6a'; for (let k = -5; k <= 6; k++) c.fillRect(Math.round(ex + d * k), Math.round(ey - 4 + Math.abs(k % 3) * 2), 1, 1); c.fillRect(Math.round(ex + d * 2), Math.round(ey - 8), 1, 5); }
    else if (!aw) { c.fillStyle = DPAL[VKP[i]].B[2]; c.fillRect(Math.round(ex - 3), Math.round(ey - 1), 7, 3); c.fillStyle = '#000000'; c.fillRect(Math.round(ex - 3), Math.round(ey + 1), 7, 1); if (G.time % 50 < 2 && SAVE.set.q > 0) { const m = mouthOf(V, i); pt(m[0] - d * 26, m[1] - 4, d * .3, -.3, 30, PC.smoke, 2, -.01, 0); } }
    else if (SAVE.set.q > 0 && HR.glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (a < 1 ? a : 1) * (.55 + .25 * Math.sin(G.time * .2 + i)); c.drawImage(HR.glow, Math.round(ex - 7), Math.round(ey - 7)); c.restore(); if (a < 1) c.globalAlpha = a; }
    if (V['c' + i] > 0 && SAVE.set.q > 0) { const m = mouthOf(V, i), r = 3 + ((G.time >> 1) % 4); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7; c.fillStyle = VKC[i]; c.fillRect(Math.round(m[0] - r), Math.round(m[1] - r), r * 2, r * 2); c.fillStyle = '#ffffff'; c.fillRect(Math.round(m[0] - 1), Math.round(m[1] - 1), 2, 2); c.restore(); if (a < 1) c.globalAlpha = a; } }
  dspr(c, R.legB, V.x - d * 26, V.y + 8 + tuck, d); dspr(c, R.legF, V.x + d * 30, V.y + 8 + tuck - up, d); dspr(c, R.wing[wfi], V.x - d * 4, V.y - 16, d); c.globalAlpha = 1;
  if (V.tele > 0 && (G.time & 2) && SPR.bang) { const i = V.tH, bx = i >= 0 ? V['h' + i + 'x'] + d * 18 : V.x, by = i >= 0 ? V['h' + i + 'y'] - 30 : V.y - 60; c.drawImage(SPR.bang, Math.round(bx - 2), Math.round(by)); } }

/* ---------- the boss ---------- */
class Vorthak extends Enemy {
  constructor(type, x, y, o) { super(type, x, y, o); const A = G.lock || { x0: x - 600, x1: x };
    this.x0 = A.x0; this.x1 = A.x1; this.gy = y; this.dir = -1; this.homeX = A.x1 - 150; this.x = A.x1 + 200; this.y = y - 170;
    this.st = 'intro'; this.t = 0; this.mv = null; this.gap = 70; this.wf = 0; this.tailA = .2; this.tailCurl = .05; this.fly = 1; this.w = 110; this.h = 56; this.act = true;
    const held = heldCount(); this.held = held; this.maxHp = this.hp = Math.round(this.maxHp * (1.25 - .05 * held)); this.dmg = Math.round(this.dmg * (1.15 - .03 * held));
    this.life = 1; this.ph = 1; this.stagMax = this.stag = this.maxHp / 3 * .2; this.apN = 2; this.sumN = 0; this.legUp = 0; this.tele = 0; this.tH = -1; this.cr = 0; this.flashB = 0; this.brk = 0; this.noStag = 0; this.tm = 1;
    this.T = [[0, 0], [0, 0], [0, 0]]; this.RT = [.1, .1, .1];
    for (let i = 0; i < 3; i++) { this['aw' + i] = i === 0 ? 1 : 0; this['k' + i] = 0; const r = this.rest(i); this['h' + i + 'x'] = r[0]; this['h' + i + 'y'] = r[1]; this['j' + i] = 0; this['b' + i] = 1; this['f' + i] = 0; this['c' + i] = 0; }
    this.hx = this.h0x; this.hy = this.h0y; }
  box() { return [this.x - 48, this.y - 26, 96, 50]; }
  boxes() { const o = []; for (let i = 0; i < 3; i++) { const hx = this['h' + i + 'x'], hy = this['h' + i + 'y']; o.push({ b: [this.dir > 0 ? hx - 2 : hx - 44, hy - 16, 46, 28], m: this['aw' + i] && !this['k' + i] ? 1.5 : 1.15, hd: i }); } o.push({ b: this.box(), m: 1 }); return o; }
  rest(i) { const d = this.dir, t = G.time, x = this.x, y = this.y;
    if (!this['aw' + i]) return [x + d * (70 + i * 14), Math.min(this.gy - 12, y + 30 + Math.sin(t * .03 + i) * 2)];
    if (this['k' + i]) return [x + d * (64 + i * 16), y + 4 + Math.sin(t * .05 + i) * 3];
    const R = [[92, -28], [58, -86], [110, -62]][i]; return [x + d * R[0] + Math.sin(t * .04 + i * 2) * 4, y + R[1] + Math.sin(t * .06 + i) * 4]; }
  target() { let b = null, bd = 1e9; for (const p of G.players) if (p.alive) { const d = Math.abs(p.x - this.x); if (d < bd) { bd = d; b = p; } } return b; }
  update() { this.t++; this.at++; if (this.flashB > 0) this.flashB--; for (let i = 0; i < 3; i++) { if (this['f' + i] > 0) this['f' + i]--; if (this['c' + i] > 0) this['c' + i]--; } if (this.tele > 0) this.tele--; this.burn = 0; this.psn = 0; this.slow = 0;
    const p = this.target(), d = this.dir; this.tm = Math.max(.62, [1, .84, .74][this.life - 1] * (DF().cd * .5 + .5));
    for (let i = 0; i < 3; i++) { this.T[i] = this.rest(i); this.RT[i] = .1; } this.legUp = 0;
    if (this.st === 'dead') { this.death(); this.moveHeads(); return; }
    if (this.st === 'intro') this.intro();
    else if (this.st === 'trans') this.trans();
    else if (this.st === 'stun') { for (let i = 0; i < 3; i++) { this.T[i] = [this.x + d * (66 + i * 16), this.gy - 14]; this.RT[i] = .2; this['j' + i] = 1; } if (this.t > this.stun) { this.st = 'idle'; this.gap = 30; AU.sfx('broar'); for (let i = 0; i < 3; i++) this['j' + i] = 0; } }
    else if (this.mv) { const r = VKM[this.mv.n](this, this.mv.t++, p || this); if (r === true && this.mv) { this.mv = null; this.tele = 0; this.gap = Math.round([rndi(50, 80), rndi(34, 56), rndi(24, 44)][this.life - 1] * DF().cd); for (let i = 0; i < 3; i++) { this['j' + i] = 0; this['c' + i] = 0; } } }
    else { if (p) { for (let i = 0; i < 3; i++) if (this['aw' + i] && !this['k' + i]) this.T[i][1] += clamp((p.y - 30 - this.T[i][1]) * .15, -8, 10); this.behind = (p.x - this.x) * d < -50 ? (this.behind | 0) + 1 : 0; }
      if (--this.gap <= 0 && p) { this.mv = { n: this.pick(p), t: 0 }; this.hs.clear(); } }
    this.moveHeads();
    if (!this.fly && this.st !== 'intro' && !(this.mv && (this.mv.n === 'stomp' || this.mv.n === 'shift' || this.mv.n === 'devour'))) this.wf = 2.4 + Math.sin(G.time * .05) * .5;
    if (!this.fly && this.st !== 'dead') { const b = this.box(); for (const q of G.players) if (q.alive && ovl(b, q.box())) { q.x = clamp(q.x > this.x ? this.x + 56 : this.x - 56, this.x0 + 8, this.x1 - 8); q.vx = 0; } }
    if (this.life >= 2 && SAVE.set.q > 0 && G.time % 3 === 0 && this.st !== 'dead') pt(this.x + rnd(-44, 44), this.y + rnd(-20, 16), rnd(-.2, .2), rnd(-.8, -.3), 22, this.life >= 3 ? BLACKF : PC.dark, 1, -.01, this.life < 3 ? 1 : 0); }
  moveHeads() { for (let i = 0; i < 3; i++) { const T = this.T[i], r = this.RT[i]; this['h' + i + 'x'] += (T[0] - this['h' + i + 'x']) * r; this['h' + i + 'y'] += (T[1] - this['h' + i + 'y']) * r; if (this['h' + i + 'y'] > this.gy - 8) this['h' + i + 'y'] = this.gy - 8; } this.hx = this.h0x; this.hy = this.h0y; }
  intro() { const t = this.t, d = this.dir;
    if (t < 100) { this.x += (this.homeX - this.x) * .05; this.y += (this.gy - 120 - this.y) * .05; this.wf = (G.time * .2) % 6; if (t % 16 === 0) AU.sfx('flap'); }
    else if (t < 130) { this.y += (this.gy - 44 - this.y) * .25; this.wf = 3; if (t === 128) { quake(this.x, this.gy, 9); this.fly = 0; } }
    else { this.y = this.gy - 44; this.fly = 0; if (t === 136) { AU.sfx('roar'); G.shake = 10; } if (t < 200) { this.T[0] = [this.x + d * 76, this.y - 92]; this.RT[0] = .14; this.j0 = 2; if (t % 4 === 0) G.shake = Math.max(G.shake, 3); } else { this.j0 = 0; this.st = 'idle'; this.gap = 40; } } }
  trans() { const t = this.t, d = this.dir, i = this.life - 1; this.fly = 0;
    for (let k = 0; k < 3; k++) { this.T[k] = [this.x + d * (60 + k * 18), this.gy - 16]; this.RT[k] = .08; }
    if (t < 50) { this.T[i] = [this.x + d * (70 + i * 14), this.gy - 18]; if (t % 5 === 0 && SAVE.set.q > 0) sparks(this['h' + i + 'x'], this['h' + i + 'y'], 4, i === 1 ? 'ice' : 'dark', 1.4); }
    else if (t < 130) { if (t === 50) { this['aw' + i] = 1; this['b' + i] = 1; AU.sfx('roar'); G.shake = 12; G.flash = 12; label(VKN[i] + TR(' AWAKENS', ' BANGUN'), this.x, this.y - 96, VKC[i], 2); RB.vkArena(this.life); }
      this.T[i] = [this.x + d * [92, 58, 110][i], this.y - 100]; this.RT[i] = .16; this['j' + i] = 2;
      for (let k = 0; k < 3; k++) if (k !== i && this['aw' + k] && !this['k' + k]) { this.T[k] = [this.x + d * [92, 58, 110][k], this.y + [-40, -96, -70][k]]; this['j' + k] = 2; }
      if (t % 4 === 0) G.shake = Math.max(G.shake, 3); }
    else { for (let k = 0; k < 3; k++) this['j' + k] = 0; this.st = 'idle'; this.gap = 30; this.noStag = 0; } }
  toLife(n) { this.life = n; this.ph = n; this.st = 'trans'; this.t = 0; this.mv = null; this.tele = 0; this.legUp = 0; this.fly = 0; this.y = this.gy - 44; this.stag = this.stagMax; this.sumN = 0; this.noStag = 1;
    calm(this); RB.hz.length = 0; RB.dark = 0; for (const e of G.enemies) if (e !== this && e.inArena && e.st !== 'dead') { e.hp = 0; e.die({ kx: 0, ky: 0 }); }
    AU.sfx('rb_heart'); label(TR('HEART ' + (n - 1) + ' BREAKS', 'JANTUNG KE-' + (n - 1) + ' PECAH'), this.x, this.y - 70, '#ff5a6a', 2); G.hitStop = 18; G.flash = 16; ring(this.x, this.y - 10, 'big'); }
  toStun(n, msg) { this.st = 'stun'; this.t = 0; this.stun = n; this.mv = null; this.tele = 0; this.fly = 0; this.y = this.gy - 44; this.legUp = 0; this.noStag = 0; for (let i = 0; i < 3; i++) this['c' + i] = 0; if (msg) label(msg, this.x, this.y - 74, '#ffe27a', 2); AU.sfx('stomp'); G.shake = Math.max(G.shake, 8); }
  breakHead(i) { this['k' + i] = 1; this['b' + i] = 0; this.brk++; const hx = this['h' + i + 'x'], hy = this['h' + i + 'y'];
    label(VKN[i] + TR(' BROKEN!', ' PATAH!'), hx, hy - 30, VKC[i], 2); ring(hx, hy, 'big'); sparks(hx, hy, 24, i === 1 ? 'ice' : i === 2 ? 'dark' : 'fire', 3.2); AU.sfx('rb_heart'); G.hitStop = 14; G.shake = 10; dropLoot(hx, this.gy - 10, 200);
    note('legend', TR('Head broken', 'Kepala dipatahkan'), [TR('The red head\'s fire dies down', 'Api kepala merah padam'), TR('The blue head\'s frost and echoes stop', 'Es dan gema kepala biru berhenti'), TR('The black head\'s darkness lifts', 'Kegelapan kepala hitam sirna')][i], 'dragon');
    if (this.brk >= 3) { this.allBroken = 1; try { unlockAch('rb_vk_heads'); } catch (e) {} } this.toStun(170, TR('STRIKE NOW!', 'SERANG SEKARANG!')); }
  hit(o) { const B = this._rbBox; this._rbBox = null; if (this.st === 'dead' || this.st === 'intro' || this.st === 'trans' || !o) return 0;
    const hd = B && B.hd != null ? B.hd : -1; let d = o.dmg; if (this.st === 'stun') d = Math.round(d * 1.3);
    const lm = this.maxHp / 3, floor = lm * (3 - this.life); this.hp -= d;
    if (hd >= 0) { this['f' + hd] = 6; if (this['aw' + hd] && !this['k' + hd] && this.st !== 'stun') { this['b' + hd] -= d / (lm * .16); if (this['b' + hd] <= 0) this.breakHead(hd); } } else this.flashB = 6;
    const bx = hd >= 0 ? this['h' + hd + 'x'] + this.dir * 18 : clamp(o.src ? o.src.x : this.x, this.x - 44, this.x + 44), by = hd >= 0 ? this['h' + hd + 'y'] - 18 : this.y - 30;
    num(bx, by, d, o.crit ? '#ffe27a' : hd >= 0 ? '#ff9a4a' : '#ffffff', o.crit ? 2 : 1);
    if (this.hp <= floor + .5) { this.hp = Math.max(0, floor); if (this.life < 3) this.toLife(this.life + 1); else this.die2(); return d; }
    if (!this.fly && !this.noStag && this.st !== 'stun') { this.stag -= d * (hd >= 0 ? 1.5 : 1) * (o.heavy ? 1.4 : 1); if (this.stag <= 0) { this.stag = this.stagMax; this.toStun(150, TR('VORTHAK STAGGERS!', 'VORTHAK GOYAH!')); } }
    return d; }
  die2() { this.hp = 0; this.st = 'dead'; this.t = 0; this.mv = null; this.tele = 0; this.fly = 0; G.freeze = 0; AU.music(null); AU.sfx('roar'); SAVE.stats.kills++; G.stats.kills++; try { gainExp(this.c.exp); } catch (e) {}
    for (const s of G.shots) if (s.from === 'e') s.life = 0; G.zones.length = 0; RB.hz.length = 0; RB.dark = 0; for (const e of G.enemies) if (e !== this && e.inArena && e.st !== 'dead') { e.hp = 0; e.die({ kx: 0, ky: 0 }); } }
  death() { const t = this.t, d = this.dir; G.slowmo = t < 220; this.fly = 0;
    if (t < 200) { this.y += (this.gy - 44 - this.y) * .1; for (let i = 0; i < 3; i++) { this.T[i] = [this.x + d * (80 + i * 14) + Math.sin(t * .2 + i) * 24, this.y - 60 - i * 10 + Math.cos(t * .27 + i) * 24]; this.RT[i] = .2; this['j' + i] = 2; }
      if (t % 7 === 0) { const i = rndi(0, 2), q = [this['h' + i + 'x'], this['h' + i + 'y']]; ring(q[0], q[1], 'fire'); sparks(q[0], q[1], 8, i === 1 ? 'green' : i === 2 ? 'dark' : 'fire', 3); if (t % 14 === 0) AU.sfx('boom'); G.shake = Math.max(G.shake, 4); } if (t % 60 === 30) AU.sfx('broar'); }
    else { for (let i = 0; i < 3; i++) { this.T[i] = [this.x + d * (70 + i * 20), this.gy - 12]; this.RT[i] = .12; this['j' + i] = t < 260 ? 1 : 0; } if (t === 200) { AU.sfx('stomp'); G.shake = 8; } }
    if (t === 260) { AU.sfx('bigboom'); G.flash = 40; G.shake = 14; ring(this.x, this.y, 'big'); for (let i = 0; i < 40; i++) fireP(this.x + rnd(-60, 60), this.y + rnd(-30, 20), 2, 'dark', 3); dropLoot(this.x, this.gy - 10, this.c.gold); G.slowmo = false; }
    if (t > 300) this.alpha = Math.max(.35, 1 - (t - 300) / 60); }
  pick(p) { const d = this.dir, ad = Math.abs(p.x - this.x), front = (p.x - this.x) * d > 0, L = this.life, vor = !this.k0, tha = this.aw1 && !this.k1, ak = this.aw2 && !this.k2;
    if (L === 3 && ++this.apN >= 5) { this.apN = 0; return 'devour'; }
    if (!front || ad < 40) { if ((this.behind | 0) > 90 || (L >= 2 && chance(.35))) return 'shift'; return chance(.7) ? 'tail' : 'stomp'; }
    const C = ['claw', 'stomp']; if (ad < 150) C.push('claw');
    C.push(vor ? 'breath' : 'bite', vor ? 'balls' : 'bite');
    if (L >= 2) { C.push('duo', 'shift'); if (tha) C.push('venom', 'orbs'); if (tha && this.sumN < 2 && G.enemies.filter(e => e !== this && e.inArena && e.st !== 'dead').length < 2) C.push('summon'); }
    if (L >= 3) { C.push('trio'); if (ak) C.push('bolts', 'cage', 'chain', 'bolts'); }
    let n, k = 0; do n = pick(C); while ((n === this.last || n === this.last2) && ++k < 8); this.last2 = this.last; this.last = n; return n; }
  draw(c) { drawVK(c, this); }
}
RB.Vorthak = Vorthak;
function headHit(V, i, mul) { const hx = V['h' + i + 'x'], hy = V['h' + i + 'y'], b = [V.dir > 0 ? hx - 2 : hx - 44, hy - 16, 46, 28]; for (const q of G.players) if (q.alive && !V.hs.has(q) && ovl(b, q.box())) { V.hs.add(q); q.hurt(V.dmg * mul, V.dir * 4, -3.5, V, { knock: 1 }); } }

/* ---------- the moves. F() scales telegraphs: shorter in later lives, never below a readable length ---------- */
const VKM = {
  claw(V, t, p) { const d = V.dir, F = n => Math.round(n * V.tm), w = F(26);
    if (t === 0) { V.tele = w; V.tH = -1; AU.sfx('warn'); V.cx = clamp(p.x, Math.min(V.x + d * 30, V.x + d * 150), Math.max(V.x + d * 30, V.x + d * 150)); hz('claw', V.cx, 60, 30, w, 8, V.dmg * 1.1, { knock: 1 }); }
    if (t < w) { V.legUp = 1; V.T[0] = [V.x + d * 70, V.y - 70]; return; }
    if (t === w) { quake(V.cx, V.gy, 7); AU.sfx('hit2'); if (V.life >= 2) { shock(V.cx, V.gy, 1, V.dmg * .6); shock(V.cx, V.gy, -1, V.dmg * .6); } }
    return t > w + 30; },
  tail(V, t) { const d = V.dir, w = Math.round(24 * V.tm);
    if (t === 0) { V.tele = w; V.tH = -1; AU.sfx('warn'); hz('sweep', V.x - d * 108, 128, 28, w, 10, V.dmg * .95, { knock: 1 }); }
    if (t < w) { V.tailA += (-1.3 - V.tailA) * .2; V.tailCurl = -.02; return; }
    if (t === w) { AU.sfx('flap'); quake(V.x - d * 100, V.gy, 6); }
    if (t < w + 22) { V.tailA += (.55 - V.tailA) * .25; V.tailCurl = .04; } else { V.tailA += (.2 - V.tailA) * .1; V.tailCurl = .05; }
    return t > w + 44; },
  stomp(V, t) { const w = Math.round(30 * V.tm);
    if (t === 0) { V.tele = w; V.tH = -1; AU.sfx('warn'); }
    if (t < w) { V.y += (V.gy - 76 - V.y) * .12; V.wf = .5; return; }
    if (t < w + 6) { V.y += (V.gy - 44 - V.y) * .5; V.wf = 3; return; }
    if (t === w + 6) { V.y = V.gy - 44; quake(V.x, V.gy, 10); shock(V.x + V.dir * 54, V.gy, V.dir, V.dmg * .7); shock(V.x - V.dir * 54, V.gy, -V.dir, V.dmg * .7);
      const n = 2 + V.life * 2, L0 = V.x0 + 20 + V.cr * 16, R0 = V.x1 - 20 - V.cr * 16; for (let i = 0; i < n; i++) hz('rock', rnd(L0, R0), 18, 160, 40 + i * 6, 6, V.dmg * .5); }
    return t > w + 44; },
  breath(V, t, p) { const d = V.dir, w = Math.round(44 * V.tm), dur = V.life >= 2 ? 120 : 90;
    if (t === 0) { V.tele = w; V.tH = 0; AU.sfx('warn'); }
    if (t < w) { V.j0 = 1; V.c0 = 2; V.T[0] = [V.x + d * 62, V.y - 100]; V.RT[0] = .12; const m = mouthOf(V, 0); if (t % 2 === 0) { const a = rnd(TAU); pt(m[0] + Math.cos(a) * 22, m[1] + Math.sin(a) * 22, -Math.cos(a) * 1.5, -Math.sin(a) * 1.5, 12, PC.dark, 1, 0, 1); } return; }
    if (t === w) AU.sfx('breath');
    if (t < w + dur) { V.j0 = 2; const u = (t - w) / dur, far = d < 0 ? V.x0 + 14 + V.cr * 16 : V.x1 - 14 - V.cr * 16, near = V.x + d * 110, sw = V.life >= 2 ? (u < .5 ? u * 2 : 2 - u * 2) : u, bx = near + (far - near) * sw, m = mouthOf(V, 0);
      for (let i = 0; i < 3; i++) pt(m[0], m[1], (bx - m[0]) / 20 + rnd(-.4, .4), (V.gy - 6 - m[1]) / 20 + rnd(-.3, .3), 20, PC.fire, chance(.5) ? 3 : 2, 0, 1);
      if (t % 3 === 0) hz('black', bx, 30, 28, 0, 26, V.dmg * .5); if (t % 20 === 0) { G.shake = Math.max(G.shake, 2); AU.sfx('fire'); }
      V.T[0] = [V.x + d * 78, V.y - 30]; return; }
    return t > w + dur + 24; },
  balls(V, t, p) { const n = V.life >= 3 ? 5 : 3, w = Math.round(24 * V.tm), k = t - w; V.T[0] = [V.x + V.dir * 70, V.y - 66]; V.RT[0] = .15;
    if (t === 0) { V.tele = w; V.tH = 0; AU.sfx('warn'); }
    if (k >= 0 && k % 14 === 0 && k / 14 < n) { const m = mouthOf(V, 0); shoot('rbfire', m[0], m[1], p, 3.1, V.dmg * .6, { r: 6 }); AU.sfx('fire'); V.j0 = 2; } else if (k % 14 === 7) V.j0 = 1;
    return t > w + n * 14 + 16; },
  bite(V, t, p) { const d = V.dir, w = Math.round(26 * V.tm);
    if (t === 0) { V.tele = w; V.tH = 0; AU.sfx('warn'); }
    if (t < w) { V.j0 = 2; V.T[0] = [V.x + d * 50, V.y - 74]; V.RT[0] = .15; return; }
    if (t === w) { const n0 = [V.x + d * 36, V.y - 12]; let bx = p.x - d * 30, by = p.y - 12; const dd = Math.hypot(bx - n0[0], by - n0[1]); if (dd > 140) { bx = n0[0] + (bx - n0[0]) / dd * 140; by = n0[1] + (by - n0[1]) / dd * 140; } V.bt = [bx, Math.min(by, V.gy - 12)]; V.hs.clear(); AU.sfx('broar'); }
    if (t < w + 10) { V.RT[0] = .42; V.j0 = 2; headHit(V, 0, 1.1); V.T[0] = V.bt; return; }
    if (t === w + 10) { V.j0 = 0; AU.sfx('hit2'); G.shake = Math.max(G.shake, 4); }
    if (t < w + 40) { V.RT[0] = .3; V.T[0] = V.bt; return; }
    return t > w + 54; },
  venom(V, t, p) { const d = V.dir, w = Math.round(30 * V.tm);
    if (t === 0) { V.tele = w; V.tH = 1; AU.sfx('hiss'); }
    V.T[1] = [V.x + d * 50, V.y - 110]; V.RT[1] = .12; V.j1 = 2;
    if (t >= w && t < w + 60 && (t - w) % 12 === 0) { const m = mouthOf(V, 1); for (const q of players()) hz('venom', clamp(q.x + rnd(-30, 30), V.x0 + 16 + V.cr * 16, V.x1 - 16 - V.cr * 16), 34, 22, 40, 150, V.dmg * .45, { slow: 1 }); for (let i = 0; i < 6; i++) pt(m[0], m[1], rnd(-1.6, 1.6), rnd(-2.6, -1), 18, PC.ice, 2, .12, 1); AU.sfx('hiss'); }
    return t > w + 80; },
  orbs(V, t, p) { const w = Math.round(26 * V.tm); V.T[1] = [V.x + V.dir * 70, V.y - 92]; V.RT[1] = .12;
    if (t === 0) { V.tele = w; V.tH = 1; AU.sfx('warn'); }
    if (t >= w && t <= w + 24 && (t - w) % 12 === 0) { const m = mouthOf(V, 1); shoot('rbvenom', m[0], m[1], p, 1.5, V.dmg * .55, { r: 6, life: 300, home: .05 }); V.j1 = 2; AU.sfx('vanish'); }
    return t > w + 44; },
  summon(V, t) { const w = Math.round(36 * V.tm); V.T[1] = [V.x + V.dir * 54, V.y - 104]; V.j1 = 2;
    if (t === 0) { V.tele = w; V.tH = 1; AU.sfx('broar'); V.sumN++; V.sp = [clamp(V.x - V.dir * 60 + rnd(-30, 30), V.x0 + 40 + V.cr * 16, V.x1 - 40 - V.cr * 16), clamp(V.x + V.dir * 170, V.x0 + 40 + V.cr * 16, V.x1 - 40 - V.cr * 16)]; for (const x of V.sp) hz('rune', x, 26, 6, w, 1, 0); }
    if (t === w) { for (const x of V.sp) { const e = spawnEnemy(chance(.5) ? 'rb_vgema' : 'rb_vgema2', x, V.gy); e.act = true; e.inArena = true; e.alpha = 1; ring(x, V.gy - 10, 'white'); sparks(x, V.gy - 10, 12, 'dark', 2); } AU.sfx('vanish'); }
    return t > w + 20; },
  bolts(V, t) { const w = Math.round(20 * V.tm), n = 5 + (V.held < 5 ? 2 : 0), T2 = Math.round(36 * V.tm); V.T[2] = [V.x + V.dir * 100, V.y - 104]; V.RT[2] = .12; V.j2 = t > w ? 2 : 1;
    if (t === 0) { V.tele = w; V.tH = 2; AU.sfx('warn'); V.bx = []; const L0 = V.x0 + 20 + V.cr * 16, R0 = V.x1 - 20 - V.cr * 16, P = players(); for (let i = 0; i < n; i++) V.bx.push(clamp(i % 2 === 0 && P.length ? pick(P).x + rnd(-20, 20) : rnd(L0, R0), L0, R0)); }
    if (t >= w && t - w < n * 9 && (t - w) % 9 === 0) { const i = (t - w) / 9; hz('bolt', V.bx[i], 20, 220, T2, 10, V.dmg * .8, { n: i + 1 }); AU.sfx('rb_bolt2'); }
    return t > w + n * 9 + T2 + 14; },
  cage(V, t) { const w = Math.round(30 * V.tm), L0 = V.x0 + 14 + V.cr * 16, R0 = V.x1 - 14 - V.cr * 16; V.T[2] = [V.x + V.dir * 96, V.y - 110]; V.j2 = 2;
    if (t === 0) { V.tele = w; V.tH = 2; AU.sfx('warn'); hz('wallwarn', L0, 12, 40, w, 1, 0); hz('wallwarn', R0, 12, 40, w, 1, 0); }
    if (t === w || (V.life >= 3 && t === w + 70)) { for (const s of [-1, 1]) G.shots.push({ kind: 'rbwall', x: s < 0 ? L0 : R0, y: V.gy, vx: -s * 2, vy: 0, dmg: V.dmg * .8, from: 'e', life: Math.round((R0 - L0) / 4), r: 7, h: 30, g: 0, t: 0, pierce: 1, ghost: 1, knock: 1 }); AU.sfx('rb_bolt2'); }
    return t > w + (V.life >= 3 ? 150 : 90); },
  chain(V, t) { const w = Math.round(20 * V.tm), T2 = Math.round(40 * V.tm); V.T[2] = [V.x + V.dir * 104, V.y - 96]; V.j2 = 1;
    if (t === 0) { V.tele = w; V.tH = 2; AU.sfx('warn'); }
    if (t >= w && t < w + 3 * 34 && (t - w) % 34 === 0) for (const q of players()) hz('bolt', q.x, 20, 220, T2, 10, V.dmg * .75, { follow: q.i, n: 0 });
    return t > w + 3 * 34 + T2 + 10; },
  shift(V, t) { const d = V.dir, w = Math.round(24 * V.tm);
    if (t === 0) { V.fly = 1; V.noStag = 1; AU.sfx('flap'); V.tele = 20; V.tH = -1; const L0 = V.x0 + 140 + V.cr * 16, R0 = V.x1 - 140 - V.cr * 16; V.sx = d < 0 ? L0 : R0; }
    V.wf = (t * .25) % 6; if (t % 14 === 0) AU.sfx('flap');
    if (t < 40) { V.y += (V.gy - 150 - V.y) * .08; return; }
    if (t < 90) { V.x += (V.sx - V.x) * .07; V.y += (V.gy - 150 - V.y) * .08; if (t % 10 === 0 && V.life >= 2) { const m = mouthOf(V, V.aw1 && !V.k1 ? 1 : 0); G.shots.push({ kind: 'rbfire', x: m[0], y: m[1], vx: 0, vy: 3.2, dmg: V.dmg * .5, from: 'e', life: 120, r: 6, g: 0, t: 0 }); } return; }
    if (t === 90) { V.dir = -d; hz('land', V.sx, 110, 20, w, 6, V.dmg * .9, { knock: 1 }); }
    if (t < 90 + w) { V.x += (V.sx - V.x) * .2; V.y += (V.gy - 120 - V.y) * .1; return; }
    if (t < 98 + w) { V.y += (V.gy - 44 - V.y) * .5; V.wf = 3; return; }
    V.y = V.gy - 44; V.x = V.sx; V.homeX = V.sx; V.fly = 0; V.noStag = 0; quake(V.x, V.gy, 10); shock(V.x + 54, V.gy, 1, V.dmg * .6); shock(V.x - 54, V.gy, -1, V.dmg * .6); return true; },
  /* two heads at once (life 2+) and three at once (life 3) run their own moves side by side */
  duo(V, t, p) { if (t === 0) { V.dA = 0; V.dB = 0; V.duoA = !V.k0 ? 'breath' : 'bite'; V.duoB = V.aw1 && !V.k1 ? (chance(.5) ? 'venom' : 'orbs') : 'claw'; label(TR('TWO HEADS!', 'DUA KEPALA!'), V.x, V.y - 104, '#ffb04a'); }
    if (!V.dA) V.dA = VKM[V.duoA](V, t, p) === true ? 1 : 0; const o = Math.round(14 * V.tm); if (t >= o && !V.dB) V.dB = VKM[V.duoB](V, t - o, p) === true ? 1 : 0;
    return !!(V.dA && V.dB); },
  trio(V, t, p) { if (t === 0) { const L = []; if (V.aw2 && !V.k2) L.push('bolts'); L.push(!V.k0 ? 'balls' : 'bite'); if (V.aw1 && !V.k1) L.push('orbs'); if (L.length < 2) L.push('stomp'); V.tri = L; V.trD = L.map(() => 0); label(TR('THREE HEADS!', 'TIGA KEPALA!'), V.x, V.y - 110, '#ff6a8a', 2); }
    let all = true; V.tri.forEach((n, i) => { const o = Math.round(i * 16 * V.tm); if (V.trD[i]) return; if (t >= o) V.trD[i] = VKM[n](V, t - o, p) === true ? 1 : 0; if (!V.trD[i]) all = false; }); return all; },
  devour(V, t, p) { const cx = (V.x0 + V.x1) / 2;
    if (t === 0) { if (!V.dvSeen) { V.dvSeen = 1; V.devourCine = 1; } V.fly = 1; V.noStag = 1; AU.sfx('roar'); G.shake = 12; G.flash = 14; label(TR('THE FINAL DEVOURER', 'SANG PENELAN TERAKHIR'), cx, V.gy - 140, '#ff4a6a', 2); for (const q of G.players) q.inv = Math.max(q.inv, 50); RB.dark = 1;
      const n = Math.min(5, 2 + (V.held >= 5 ? 1 : 0) + (V.held >= 8 ? 1 : 0) + Math.min(1, V.brk)), L0 = V.x0 + 40 + V.cr * 16, R0 = V.x1 - 40 - V.cr * 16; V.safe = [];
      for (let i = 0; i < n; i++) { const x = L0 + (R0 - L0) * (i + .5) / n + rnd(-14, 14); V.safe.push(x); hz('safe', x, 46, 8, 200, 1, 0); } }
    V.wf = (t * .3) % 6; if (t % 12 === 0) AU.sfx('flap');
    for (let i = 0; i < 3; i++) if (!V['k' + i] && V['aw' + i]) { V['j' + i] = 2; V['c' + i] = 4; }
    if (t < 70) { V.x += (cx - V.x) * .06; V.y += (V.gy - 150 - V.y) * .06; return; }
    if (t < 200) { if (t % 40 === 0) label(TR('GET INTO THE LIGHT!', 'MASUK KE CAHAYA!'), cx, V.gy - 110, '#ffe27a', 2); if (t % 4 === 0) G.shake = Math.max(G.shake, 2);
      if (SAVE.set.q > 0 && t % 2 === 0) for (let i = 0; i < 3; i++) if (!V['k' + i]) { const m = mouthOf(V, i), a = rnd(TAU); pt(m[0] + Math.cos(a) * 30, m[1] + Math.sin(a) * 30, -Math.cos(a) * 2, -Math.sin(a) * 2, 14, i === 1 ? PC.ice : i === 2 ? PC.dark : PC.fire, 1, 0, 1); } return; }
    if (t === 200) { RB.dark = 0; AU.sfx('bigboom'); G.flash = 30; G.shake = 16; const live = 3 - V.brk;
      for (const q of players()) { if (V.safe.some(x => Math.abs(q.x - x) < 26)) { ring(q.x, q.y - 10, 'white'); continue; } q.inv = 0; q.hurt(V.dmg * (1 + .4 * live), q.x > cx ? 3 : -3, -4, { x: cx }, { unblock: 1, knock: 1 }); }
      for (let i = 0; i < 18; i++) hz('void', rnd(V.x0 + V.cr * 16, V.x1 - V.cr * 16), 30, 70, 0, 22, 0); }
    if (t < 240) { V.y += (V.gy - 110 - V.y) * .1; return; }
    if (t < 252) { V.y += (V.gy - 44 - V.y) * .5; V.wf = 3; return; }
    V.y = V.gy - 44; V.fly = 0; V.noStag = 0; V.homeX = V.x; quake(V.x, V.gy, 12); V.toStun(160, TR('STRIKE NOW!', 'SERANG SEKARANG!')); return true; }
};
RB.VKM = VKM;

/* ---------- the arena changes with each heart ---------- */
const fxEl = document.createElement('div'); fxEl.id = 'rbfx'; document.body.appendChild(fxEl);
RB.fxOn = L => { fxEl.className = 'on' + (L >= 3 ? ' l3' : ''); };
RB.fxOff = () => { fxEl.className = ''; };
RB.vkArena = function (life) { const L = G.lvl; if (!L) return; const T0 = L._t0 || (L._t0 = L.theme);
  if (life === 2) L.theme = Object.assign({}, T0, { weather: 'rain', dark: .62, amb: '#0a0420' });
  else if (life >= 3) L.theme = Object.assign({}, T0, { weather: 'ember', dark: .66, amb: '#1a0208' });
  RB.fxOn(life); };
function vkArenaRef(L) { return L.arenas.find(a => a.key === 'vorthak'); }
function crumble(L, n) { const A = vkArenaRef(L); if (!A) return; const t0 = Math.floor(A.x0 / 16), t1 = Math.floor(A.x1 / 16);
  for (const tx of [t0 + n - 1, t1 - n]) { for (let y = 0; y < L.h; y++) L.t[y * L.w + tx] = 0; L.deco = L.deco.filter(d => Math.floor(d.x / 16) !== tx);
    if (SAVE.set.q > 0) for (let i = 0; i < 10; i++) pt(tx * 16 + rnd(0, 16), A.g + rnd(-4, 6), rnd(-.6, .6), rnd(-.4, 1.4), rndi(20, 40), PC.stone, 2, .12, 0); }
  L.dirty = 1; AU.sfx('break'); G.shake = Math.max(G.shake, 5);
  const lo = (t0 + n) * 16 + 24, hi = (t1 - n) * 16 - 24; for (const p of G.players) { if (p.safe[0] < lo || p.safe[0] > hi) p.safe = [clamp(p.safe[0], lo, hi), A.g]; } }
RB.worldTick = function (L) {
  if (L.i === ABYSS) { const b = G.boss;
    if (b && b.c && b.c.vk && b.st !== 'dead') { RB.hzTick();
      if (b.life >= 2 && SAVE.set.q > 0 && Math.random() < .004) { G.ltn = 16; setTimeout(() => { try { AU.sfx('thunder'); } catch (e) {} }, 200 + Math.random() * 700); }
      if (b.life >= 3 && b.st !== 'trans' && G.time % 360 === 0 && b.cr < 7) { b.cr++; crumble(L, b.cr); label(TR('THE THRONE CRUMBLES', 'TAKHTA RUNTUH'), (b.x0 + b.x1) / 2, b.gy - 90, '#c8b8ff'); } }
    else RB.hzTick(); }
  else if (RB.hz.length) RB.hzTick();
  shotTick(); if (RB.cmpTick) RB.cmpTick(L); if (RB.evTick) RB.evTick(L); if (RB.wpnTick) RB.wpnTick(L); };
RB.worldDraw = function (c, L) { hzDraw(c); shotDraw(c); if (RB.cmpDraw) RB.cmpDraw(c, L); if (RB.extraDraw) RB.extraDraw(c, L); };
RB.screenDraw = function (c, L) {
  if (RB.dark) { c.fillStyle = 'rgba(4,0,10,.5)'; c.fillRect(0, 0, G.VW, G.VH); c.save(); c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y)); for (const z of RB.hz) if (z.k === 'safe') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 + .15 * Math.sin(G.time * .2); c.fillStyle = '#ffe27a'; c.fillRect(Math.round(z.x - z.w / 2), z.y - 120, z.w, 120); } c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (RB.evDraw) RB.evDraw(c, L); };

/* ---------- spawn, guest copy, boss bar ---------- */
{ const sp0 = window.spawnEnemy; window.spawnEnemy = function (type, x, y, o) { const c = ENEMY[type]; if (!c || !c.vk) return sp0.apply(this, arguments); const e = new Vorthak(type, x, y, o); if (G.lock) e.inArena = true; G.enemies.push(e); return e; }; }
{ const mk0 = NET.mkEnemy; NET.mkEnemy = function (type) { const c = ENEMY[type]; if (!c || !c.vk) return mk0.apply(this, arguments); const o = Object.create(Vorthak.prototype); o.c = c; o.type = type; o.S = null; o.o = {}; o.hs = new Set(); o.mv = null; o.T = [[0, 0], [0, 0], [0, 0]]; o.RT = [.1, .1, .1]; return o; }; }
function heartPx(c, x, y, on) { c.fillStyle = '#1a1224'; c.fillRect(x - 1, y - 1, 9, 8); c.fillStyle = on ? '#ff3a5a' : '#3a2a3a'; c.fillRect(x, y + 1, 7, 3); c.fillRect(x + 1, y, 2, 1); c.fillRect(x + 4, y, 2, 1); c.fillRect(x + 1, y + 4, 5, 1); c.fillRect(x + 2, y + 5, 3, 1); if (on) { c.fillStyle = '#ffb0c0'; c.fillRect(x + 1, y + 1, 1, 1); } }
function vkBar(c, b, VW, VH) { const w = Math.min(220, VW - 110), x = (VW - w) >> 1, y = UI.isTouch ? 64 : VH - 13, L = b.life || 1, lm = b.maxHp / 3, seg = clamp((b.hp - lm * (3 - L)) / lm, 0, 1);
  c.fillStyle = 'rgba(10,6,20,.66)'; c.fillRect(x - 20, y - 23, w + 34, 34); c.drawImage(ICV('dragon'), x - 19, y - 24); txt(c, NM.enemy(b.type), x + 2, y - 19, '#f0e3c2', 1, 0);
  for (let i = 0; i < 3; i++) heartPx(c, x + w - 32 + i * 11, y - 20, i < 4 - L);
  for (let i = 0; i < 3; i++) { const gx = x + 2 + i * 50, gy = y - 10, aw = b['aw' + i], br = b['k' + i]; txt(c, VKN[i], gx, gy, br ? '#5a4a5a' : aw ? VKC[i] : '#6a5a7a', 1, 0); const bx = gx + 16, bw = 26; c.fillStyle = '#1a1224'; c.fillRect(bx - 1, gy, bw + 2, 4);
    if (br) txt(c, 'X', bx + 10, gy - 1, '#ff5a6a', 1, 0); else if (!aw) txt(c, 'ZZ', bx + 7, gy - 1, '#6a5a7a', 1, 0); else { c.fillStyle = VKC[i]; c.fillRect(bx, gy + 1, Math.ceil(bw * clamp(b['b' + i], 0, 1)), 2); } }
  c.fillStyle = '#1a1224'; c.fillRect(x - 2, y - 2, w + 4, 8); c.fillStyle = '#7a3ac8'; c.fillRect(x - 1, y - 1, w + 2, 6); c.fillStyle = '#2a1030'; c.fillRect(x, y, w, 4);
  b._lag = b._lag == null || seg > b._lag ? seg : Math.max(seg, b._lag - .004); c.fillStyle = '#ffe27a'; c.fillRect(x, y, Math.ceil(w * b._lag), 4); c.fillStyle = ['#c8322b', '#3a8ad8', '#8a2ad0'][L - 1]; c.fillRect(x, y, Math.ceil(w * seg), 4); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, Math.ceil(w * seg), 1);
  if (b.stagMax) { c.fillStyle = '#1a1224'; c.fillRect(x, y + 5, w, 2); c.fillStyle = b.st === 'stun' ? '#ffffff' : '#ffe27a'; c.fillRect(x, y + 5, Math.ceil(w * clamp(b.stag / b.stagMax, 0, 1)), 1); } }
{ const bb0 = window.drawBossBar; window.drawBossBar = function (c, b, VW, VH) { if (!b || !b.c || !b.c.vk) return bb0.apply(this, arguments); try { vkBar(c, b, VW, VH); } catch (e) { bb0.apply(this, arguments); } }; }

/* the player's hit tells the boss which head it struck */
{ const dh0 = Player.prototype.dealHit; Player.prototype.dealHit = function (e, a, B, p, dir) { if (e) e._rbBox = B; this._rbCrit = false; const hp0 = e ? e.hp : 0; dh0.call(this, e, a, B, p, dir); if (e) e._rbBox = null; try { if (e && RB.afterDeal) RB.afterDeal(this, e, a, B, p, hp0 - e.hp); } catch (er) { if (!RB.aerr) { RB.aerr = 1; console.error('[RB] hit', er); } } }; }

/* ---------- loading the throne: bake the art, place the stakes ---------- */
RB.beforeAbyss = async function (i) { if (i !== ABYSS || RB.VKR) return; G.state = 'load'; UI.show('load', i); UI.loadProg(.02); await RB.vkBake(v => { try { UI.loadProg(v * .3); } catch (e) {} }); };
RB.onAbyss = function (L) { const A = vkArenaRef(L); if (!A) return; const s = RS().st;
  for (let r = 0; r < 10; r++) { const x = A.x0 + 40 + (A.x1 - A.x0 - 80) * r / 9, held = s[r] === 'h'; L.deco.push({ k: held ? 'rb_stkH' : 'rb_stkB', x: Math.round(x) - 7, y: A.g, f: 0 }); if (held) L.torches.push({ x: Math.round(x), y: A.g - 44 }); } };
RB.vkDone = function (b) { const r = RS(), first = !r.vk; r.vk = (r.vk | 0) + 1; cnt('rb_vk', r.vk);
  if (first) { RBCMD.give(['abyssmail']); X.give('rb_shard', 6); note('legend', TR('Abyss Shards', 'Serpihan Jurang'), '6×', X.ico('rb_shard')); } else { X.give('rb_shard', 3); note('item', TR('Abyss Shards', 'Serpihan Jurang'), '3×', X.ico('rb_shard')); }
  try { unlockAch('rb_vk'); if (b.held >= 7) unlockAch('rb_vk_stakes'); } catch (e) {}
  b.gone = true; RB.fxOff(); save(); };
/* ---------- 40-gear.js ---------- */
/* =====================================================================
   WEAPONS AND ARMOR
   Five weapons with their own shape on the hero rig, their own swing timing and
   reach, a weapon skill on the special button, crit and boss-hit effects.
   Five armors with plates, ornaments, matching helm, cape and rune light drawn
   on the rig; every older armor gets trim and rivets too.
   Saga weapons and armor grow with the hero's level up to a cap, so a reward
   found early never breaks the balance of a region.
   ===================================================================== */
Object.assign(X.MAT, {
  rb_shard: { n: 'Abyss Shard', sh: 'gem', col: '#b060ff', r: 9, q: 4 },
  rb_bloom: { n: 'Black Bloom Petal', sh: 'flame', col: '#6a3a8a', r: 7, q: 2 }
});
const lvSc = (k, b, cap, m) => () => Math.round(Math.min(cap, (k * (SAVE.lvl || 1) + b) * m));
const WK = {};
const WPN = [
  ['abyssblade', 'Abyssal Greatsword', 'Pedang Besar Jurang', 9, 5, { atk: 98, boss: .3, ls: .04 }, '#3a1a4a', '#c060ff', 'great', 'bane', 'shadow', 1.25, { rc: { mats: { rb_shard: 8, m9c: 2, ing3: 3 }, gold: 14000 } }],
  ['fangblade', 'Dragon Fang Blade', 'Pedang Taring Naga', 6, 4, { atk: 76, crit: .1 }, '#e8dcc0', '#ff5a2a', 'fang', 'fire', 'fire', 1.12, { rc: { mats: { m5c: 3, m6b: 4, ing3: 2 }, gold: 9000 } }],
  ['celspear', 'Celestial Spear', 'Tombak Surgawi', 8, 4, { atk: 82, chain: .2 }, '#fff6c0', '#ffe27a', 'spear', 'bolt', 'gold', 1.14, { bian: 1 }],
  ['shadowtwin', 'Shadow Dual Blades', 'Bilah Kembar Bayangan', 7, 4, { atk: 70, crit: .14, ls: .05 }, '#4a2a78', '#c58cff', 'twin', '', 'shadow', 1.0, { bian: 1 }],
  ['runeblade', 'Ancient Rune Sword', 'Pedang Rune Kuno', 2, 4, { atk: 78, holy: .03, mpk: 4 }, '#a8f0e0', '#ffffff', 'rune', '', 'ice', 1.12, { bian: 1 }],
  ['reaper', 'Shadow Reaper', 'Sabit Bayangan', 7, 4, { atk: 84, ls: .06, crit: .06 }, '#2a1a3a', '#ff5a8a', 'reaper', 'bane', 'shadow', 1.16, { rc: { mats: { rb_bloom: 5, rb_shard: 2, m7c: 2 }, gold: 11000 } }]
];
const WDESC = { great: ['Slow, wide, unstoppable swings. Skill: Abyss Cleave.', 'Ayunan lambat, lebar, tak tertahan. Skill: Belahan Jurang.'], fang: ['Every hit bleeds. Skill: Dragon Bite.', 'Setiap tebasan membuat berdarah. Skill: Gigitan Naga.'],
  spear: ['Long reach, lightning chains. Skill: Celestial Pierce.', 'Jangkauan panjang, petir berantai. Skill: Tombak Surgawi.'], twin: ['Two hits per swing, faster combos. Skill: Shadow Dance.', 'Dua tebasan per ayunan, kombo lebih cepat. Skill: Tarian Bayangan.'],
  rune: ['Finishers release a rune wave. Skill: Rune Circle.', 'Serangan pamungkas melepas gelombang rune. Skill: Lingkaran Rune.'],
  reaper: ['Huge sweeping arcs, kills restore health. Skill: Soul Harvest.', 'Sapuan besar, setiap musuh tumbang memulihkan nyawa. Skill: Panen Jiwa.'] };
for (const [id, n, nid, r, q, st, blade, edge, k, elem, arc, m, x] of WPN) {
  const f = lvSc(2.2, 8, st.atk, m), sw = { n, leg: 1, w: 1, blade, edge, d: '' }; if (elem) sw.elem = elem; if (arc) sw.arc = arc; if (st.crit) sw.crit = st.crit;
  Object.defineProperty(sw, 'atk', { get: f, enumerable: true, configurable: true }); SWORDS[id] = sw;
  const s2 = Object.assign({}, st); delete s2.crit; delete s2.atk; Object.defineProperty(s2, 'atk', { get: f, enumerable: true, configurable: true });
  X.G_('sword', id, n, r, q, s2, Object.assign({ rb: 1, nid }, x)); WK[id] = k;
  reg('sw.' + id, n, nid); reg('sw.' + id + '.d', X.RAR[q] + ' · ' + WDESC[k][0] + ' Grows with your level.', X.RAR[q] + ' · ' + WDESC[k][1] + ' Tumbuh mengikuti level.'); }
RB.WK = WK;
const ARMD = {
  dknight: { pa: '#ffd060', trim: '#ffd060', orn: 'dragon', helm: ['horned', '#a82228', '#ffd060'], cape: '#6a0c18', glove: '#a82228', boot: '#5a1010' },
  abyssmail: { pa: '#b060ff', trim: '#b060ff', orn: 'eye', helm: ['visor', '#2a1638', '#c060ff'], cape: '#1a0a24', glove: '#2a1638', boot: '#140a1c', glow: 'violet' },
  kingmail: { pa: '#c8a040', trim: '#ffe27a', orn: 'crown', helm: ['crown', '#c8a040', '#c8a040', '#ffffff'], cape: '#5a2a78', glove: '#c8a040', boot: '#8a6a3a' },
  shunter: { pa: '#3a3a4a', trim: '#8a5ad8', orn: 'strap', helm: ['hood', '#1e1e2a'], glove: '#1e1e2a', boot: '#1a1a24' },
  celmail: { pa: '#ffe27a', trim: '#ffe27a', orn: 'star', helm: ['halo', '#ffe27a', '#ffe27a', '#fff6c0'], cape: '#c8d8f8', glove: '#e8eef8', boot: '#c8d0e0', glow: 'gold' }
};
RB.ARMD = ARMD;
const ARM = [
  ['dknight', 'Dragon Knight Armor', 'Zirah Ksatria Naga', 6, 4, { def: 52, hp: 90, boss: .08 }, '#a82228', '#ffd060', 1.12, { rc: { mats: { m6c: 2, m6b: 6, ing3: 2 }, gold: 7000 } }],
  ['abyssmail', 'Abyss Guardian Armor', 'Zirah Penjaga Jurang', 9, 5, { def: 68, hp: 160, ls: .03 }, '#2a1638', '#b060ff', 1.25, { bian: 1 }],
  ['kingmail', "Ancient King's Armor", 'Zirah Raja Kuno', 7, 4, { def: 58, hp: 110, mp: 40 }, '#d8c8f0', '#c8a040', 1.15, { bian: 1 }],
  ['shunter', 'Shadow Hunter Armor', 'Zirah Pemburu Bayangan', 7, 4, { def: 48, crit: .08, hp: 70 }, '#2a2a3a', '#6a3ac8', 1.0, { bian: 1 }],
  ['celmail', 'Celestial Armor', 'Zirah Surgawi', 8, 4, { def: 60, hp: 130, holy: .02 }, '#f0f4ff', '#ffe27a', 1.15, { bian: 1 }]
];
for (const [id, n, nid, r, q, st, col, col2, m, x] of ARM) {
  const f = lvSc(1.5, 6, st.def, m), ar = { n, leg: 1, w: 1, col, col2, d: '' }; Object.defineProperty(ar, 'def', { get: f, enumerable: true, configurable: true }); ARMORS[id] = ar;
  const s2 = Object.assign({}, st); delete s2.def; Object.defineProperty(s2, 'def', { get: f, enumerable: true, configurable: true });
  X.G_('armor', id, n, r, q, s2, Object.assign({ rb: 1, nid }, x));
  reg('ar.' + id, n, nid); reg('ar.' + id + '.d', X.RAR[q] + ' · Grows with your level.', X.RAR[q] + ' · Tumbuh mengikuti level.'); }
X.G_('acc', 'silverscale', "Elena's Silver Scale", 3, 3, { def: 6, hp: 40, holy: .02 }, { bian: 1, rb: 1 });
X.G_('acc', 'lasttear', 'The Last Tear', 6, 5, { hp: 120, ult: .35, holy: .03, boss: .1 }, { bian: 1, rb: 1 });

/* ---------- weapon shapes on the rig ---------- */
{ const dw0 = window.drawWeapon; window.drawWeapon = function (L, W, hx, hy, a, glow) { const k = W && W.kind; if (k !== 'great' && k !== 'fang' && k !== 'rune' && k !== 'cspear' && k !== 'scythe') return dw0.apply(this, arguments);
  const sc = ang(a), s = sc[0], c = sc[1], px = c, py = -s, n = W.len;
  if (k === 'cspear') { dw0(L, Object.assign({}, W, { kind: 'spear' }), hx, hy, a); const bx = hx + s * n, by = hy + c * n; for (const g of [-1, 1]) { L.set(bx + px * g * 2, by + py * g * 2, W.wing); L.set(bx + px * g * 3 - s, by + py * g * 3 - c, W.wing); L.set(bx + px * g * 3 - s * 2, by + py * g * 3 - c * 2, W.edge); } L.set(hx - s * (W.back || 6), hy - c * (W.back || 6), W.edge); return; }
  if (k === 'scythe') { const bk = W.back || 7; L.line(hx - s * bk, hy - c * bk, hx + s * n, hy + c * n, W.grip, 1); L.set(hx - s * bk, hy - c * bk, W.edge); const tx = hx + s * n, ty = hy + c * n;
    for (let i = 0; i <= 11; i++) { const u = i / 11, bx = tx + px * (i * 1.15) - s * (u * u * 9), by = ty + py * (i * 1.15) - c * (u * u * 9), w2 = Math.max(1, Math.round(3 - u * 2.4)); for (let j = 0; j < w2; j++) L.set(bx - s * j, by - c * j, j === 0 ? W.edge : W.blade); }
    L.set(tx - px, ty - py, W.gem); L.set(tx, ty, W.gem); return; }
  dw0(L, Object.assign({}, W, { kind: 'sword' }), hx, hy, a);
  if (k === 'great') { for (let i = 5; i < n - 1; i += 3) L.set(hx + s * i, hy + c * i, W.rune); for (const g of [-1, 1]) L.set(hx + s * 1.5 + px * g * (W.gw + 1) - s, hy + c * 1.5 + py * g * (W.gw + 1) - c, W.guard); L.set(hx + s * (n + 1) + px, hy + c * (n + 1) + py, W.edge); L.set(hx + s * (n - 3) - px * 2, hy + c * (n - 3) - py * 2, W.blade); }
  else if (k === 'fang') { const o = W.wide > 1 ? 1.6 : 1.2; for (let i = 4; i < n; i += 2) L.set(hx + s * i + px * o, hy + c * i + py * o, W.tooth); L.set(hx + s * (n + 1) - px, hy + c * (n + 1) - py, W.edge); }
  else if (k === 'rune') { for (let i = 5; i < n - 1; i += 2) L.set(hx + s * i, hy + c * i, (i & 2) ? W.rune : W.fuller); L.set(hx - s * ((W.gl || 2) + 2), hy - c * ((W.gl || 2) + 2), W.rune); } }; }

/* ---------- dressing the rig: weapon, armor plates, ornaments, matching helm and cape ---------- */
function dressRB(ch, R, e) { const wk = WK[e.sword], S = SWORDS[e.sword], e2 = X.extras(ch) ? X.WS().eq[ch] || {} : {};
  if (wk && S) { const bl = H(S.blade), ed = H(S.edge || '#ffffff'), w1 = R.w1 || {};
    if (wk === 'great') R.w1 = Object.assign({}, w1, { kind: 'great', len: 21, wide: 3, blade: bl, edge: ed, rune: H('#c060ff'), guard: H('#5a3a78'), gem: H('#ff3a6a'), gw: 4, gl: 4, grip: H('#2a1a20'), pommel: H('#b060ff'), fuller: H('#120818') });
    else if (wk === 'fang') R.w1 = Object.assign({}, w1, { kind: 'fang', len: 17, wide: 2, blade: bl, edge: ed, tooth: H('#fff6e0'), guard: H('#7a1a18'), gem: H('#ff5a2a'), gw: 3, gl: 3, grip: H('#3a1a12'), pommel: H('#d8c8a0'), fuller: H('#c8a878') });
    else if (wk === 'spear') R.w1 = { kind: 'cspear', len: 20, back: 9, blade: bl, edge: ed, grip: H('#c8a040'), wing: H('#ffffff') };
    else if (wk === 'rune') R.w1 = Object.assign({}, w1, { kind: 'rune', len: 17, wide: 2, blade: bl, edge: ed, fuller: H('#2a8a9a'), rune: H('#8ae8ff'), guard: H('#6a7a8a'), gem: H('#8ae8ff'), gw: 3, gl: 3, grip: H('#2a2a3a'), pommel: H('#c8d8e8') });
    else if (wk === 'reaper') { R.w1 = { kind: 'scythe', len: 19, back: 8, blade: bl, edge: ed, grip: H('#3a2a4a'), gem: H('#ff3a6a') }; if (R.w2) R.w2 = null; }
    else if (wk === 'twin') { const tw = { kind: 'fang', len: 12, wide: 1, blade: bl, edge: ed, tooth: H('#c58cff'), guard: H('#2a1a3a'), gem: H('#c58cff'), gw: 2, gl: 2, grip: H('#1a1224') }; R.w1 = tw; R.w2 = Object.assign({}, tw, { len: 11 }); } }
  const A = ARMORS[e.armor]; if (!A) return; const Dd = ARMD[e.armor], trimC = H(Dd ? Dd.trim : A.col2 || '#c8a878'), lite = mul(trimC, 1.3);
  if (Dd) { const pa = mat(Dd.pa); R.m.pauld = pa; if (R.back) R.back.pauld = X.matB(pa); if (!R.pauldron) R.pauldron = 3;
    if (!e2.glove && Dd.glove) { const g = mat(Dd.glove); R.m.fore = R.m.hand = g; if (R.back) R.back.fore = R.back.hand = X.matB(g); }
    if (!e2.boot && Dd.boot) { const b = mat(Dd.boot); R.m.shin = b; if (R.back) R.back.shin = X.matB(b); }
    if (!e2.helm && Dd.helm && X.HSTY[Dd.helm[0]]) { const hh = X.helmHead(R.head, Dd.helm); if (R.scarf && hh.up) R.scarf = Object.assign({}, R.scarf, { dy: (R.scarf.dy || 0) + hh.up }); R.head = hh; }
    if (Dd.cape) R.cape = { len: 13, col: mat(Dd.cape) }; }
  const f0 = R.torsoFx, orn = Dd && Dd.orn;
  R.torsoFx = function (L, hx, hy, nx, ny, ts, tc, P) { if (f0) f0.apply(this, arguments); const at = (k, j) => [nx - ts * k + tc * j, ny + tc * k + ts * j], dot = (k, j, c2) => { const q = at(k, j); L.set(q[0], q[1], c2); };
    dot(1, -2, lite); dot(1, 2, lite); dot(9, -1, trimC); dot(9, 1, trimC); dot(5, 0, trimC);
    if (orn === 'dragon') { dot(3, -1, trimC); dot(3, 1, trimC); dot(4, 0, trimC); dot(2, 0, H('#ff5a2a')); }
    else if (orn === 'eye') { dot(4, -1, H('#c060ff')); dot(4, 0, H('#ff3a6a')); dot(4, 1, H('#c060ff')); dot(6, 0, H('#c060ff')); }
    else if (orn === 'crown') { dot(3, -1, trimC); dot(2, 0, trimC); dot(3, 1, trimC); dot(4, 0, H('#ff3a4a')); }
    else if (orn === 'strap') { const a2 = at(1, 2), b2 = at(8, -2); L.line(a2[0], a2[1], b2[0], b2[1], trimC, 1); dot(5, 0, lite); }
    else if (orn === 'star') { dot(3, 0, H('#ffffff')); dot(4, -1, trimC); dot(4, 1, trimC); dot(5, 0, trimC); dot(2, 0, trimC); } }; }
{ const d0 = MWU.dress; MWU.dress = function (ch, R, e) { R = d0.call(this, ch, R, e); try { dressRB(ch, R, e); } catch (er) { console.error('[RB] dress', er); } return R; }; }
/* the look key must change when a saga armor is put on (it changes helm and cape) */
{ const lk0 = MWU.lookKey; MWU.lookKey = function (ch) { const k = lk0 ? lk0.call(this, ch) : ''; return k + (ARMD[(SAVE.eq[ch] || {}).armor] ? '|rb' : ''); }; }

/* ---------- swing timing and reach per weapon ---------- */
const MODC = {};
const wkOf = p => (p && p.s && WK[p.s.swId]) || '';
RB.wkOf = wkOf;
function modAtk(a, wk, k, ch) { const key = ch + '|' + wk + '|' + k; if (MODC[key]) return MODC[key]; const o = Object.assign({}, a);
  const sc = f => { const S = n => Math.max(1, Math.round(n * f)); if (o.dur) o.dur = S(o.dur); if (o.act) o.act = o.act.map(S); if (o.nx) o.nx = S(o.nx); if (o.re) o.re = o.re.map(S); if (o.arcs) o.arcs = o.arcs.map(S); if (o.hopT) o.hopT = S(o.hopT); };
  if (o.box) o.box = o.box.slice(); if (o.kb) o.kb = o.kb.slice();
  if (wk === 'great') { sc(1.16); o.dm *= 1.32; if (o.box) { o.box[2] += 10; o.box[1] -= 6; o.box[3] += 6; } if (o.kb) o.kb[0] *= 1.25; if (!o.air) o.armor = 1; o.hs = (o.hs || 2) + 2; o.sh = (o.sh || 0) + 1; if (k === 'l4' || k === 'l5' || k === 'heavy') { o.snd = 'sw_heavy'; o.quake = 1; } }
  else if (wk === 'fang') { o.dm *= 1.06; }
  else if (wk === 'spear') { if (o.box) { o.box[2] += 16; o.box[1] += 2; o.box[3] = Math.max(10, o.box[3] - 4); } if (o.lg) o.lg *= 1.2; o.dm *= .97; if (!o.arcs) o.snd = 'rb_spear'; }
  else if (wk === 'twin') { sc(.82); o.dm *= .72; if (o.act && !o.arcs) { const m = Math.round((o.act[0] + o.act[1]) / 2); o.re = (o.re || []).concat([m]); o.arcs = [o.act[0], m]; } }
  else if (wk === 'rune') { o.dm *= 1.08; if (o.fin) o.rbRune = 1; }
  else if (wk === 'reaper') { sc(1.08); o.dm *= 1.15; if (o.box) { o.box[2] += 12; o.box[1] -= 8; o.box[3] += 10; o.box[0] -= 6; } if (!o.arcs) o.snd = 'rb_reap'; }
  o.rbW = wk; return MODC[key] = o; }
{ const st0 = Player.prototype.start; Player.prototype.start = function (k) { st0.call(this, k); try { const wk = wkOf(this); if (wk && this.ca && !this.ca.plunge) this.ca = modAtk(this.ca, wk, k, this.ch); } catch (e) {} }; }

/* ---------- weapon skills (special button) ---------- */
const A_GS = { dm: 3.2, kb: [4, -3], knock: 1, hs: 8, sh: 6, spc: 1, heavy: 1, rbW: 'great' }, A_GW = { dm: 1.4, kb: [2.5, -2], knock: 1, hs: 3, sh: 2, spc: 1, rbW: 'great' }, A_FB = { dm: 1.6, kb: [1.5, -1], hs: 4, sh: 2, spc: 1, rbBleed: 3, rbW: 'fang' },
  A_SP = { dm: 2.4, kb: [3, -2], knock: 1, hs: 4, sh: 3, spc: 1, rbW: 'spear' }, A_TW = { dm: .9, kb: [.6, -1.2], hs: 2, sh: 1, spc: 1, rbW: 'twin' }, A_RU = { dm: .8, kb: [0, -1], hs: 1, sh: 0, spc: 1, chain: 1, rbW: 'rune' }, A_RW = { dm: 1.2, kb: [2, -1.5], hs: 3, sh: 2, spc: 1, rbW: 'rune' }, A_RP = { dm: 1.25, kb: [.5, -2], hs: 3, sh: 2, spc: 1, rbW: 'reaper' };
function runeUpd(o) { if (o.t % 12 === 0 && o.src && o.src.alive) for (const e of G.enemies) { if (e.st === 'dead' || e.gone || Math.abs(e.x - o.x) > 50 || Math.abs((e.y - (e.h || 16) / 2) - (o.y - 12)) > 40) continue; o.src.dealHit(e, A_RU, { b: e.box(), m: 1 }, [e.x, e.y - (e.h || 16) / 2], e.x > o.x ? 1 : -1); }
  if (G.time % 3 === 0 && SAVE.set.q > 0) pt(o.x + rnd(-40, 40), o.y - 2, 0, rnd(-1, -.3), 16, PC.ice, 1, 0, 1); if (o.t > 72) o.dead = 1; }
function runeDraw(c, o) { const k = o.t < 8 ? o.t / 8 : o.t > 64 ? (72 - o.t) / 8 : 1, r = 44 * k; c.strokeStyle = '#8ae8ff'; c.globalAlpha = .75; c.beginPath(); c.ellipse(o.x, o.y - 2, r, r * .3, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(o.x, o.y - 2, r * .65, r * .2, 0, 0, TAU); c.stroke();
  c.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const a = o.t * .05 + i * TAU / 6; c.fillRect(Math.round(o.x + Math.cos(a) * r * .82), Math.round(o.y - 2 + Math.sin(a) * r * .25), 2, 2); } c.globalAlpha = 1; }
const SKL = {
  great(p, t) { p.vx *= .7; if (t < 14) { if (t % 2 === 0) pt(p.x + rnd(-14, 14), p.y - rnd(4, 30), 0, -.6, 14, PC.dark, 1, 0, 1); return; }
    if (t === 14) { AU.sfx('sw_heavy'); p.hs.clear(); p.hitTest(A_GS, [0, -46, 58, 46]); quake(p.x + p.face * 30, p.y, 6); fxAdd({ k: 'arc', set: 'dark', n: 'big', x: p.x + p.face * 10, y: p.y - 14, face: p.face });
      for (const d of [-1, 1]) G.shots.push({ kind: 'wave', set: 'dark', x: p.x + d * 20, y: p.y - 14, vx: d * 4, vy: 0, dmg: 0, from: 'p', src: p, life: 40, r: 13, pierce: 1, hs: new Set(), a: A_GW, t: 0, ghost: 1 }); }
    if (t >= 40) p.st = 'free'; },
  fang(p, t) { if (t < 8) { p.vx *= .5; return; }
    if (t < 20) { p.vx = p.face * 6.2; if (t === 10 || t === 18) { p.hs.clear(); p.hitTest(A_FB, [-4, -26, 36, 26]); fxAdd({ k: 'arc', set: 'fire', n: 'big', x: p.x + p.face * 8, y: p.y - 13, face: p.face, flip: t === 18 }); AU.sfx('rb_bite'); } if (t % 2 === 0 && SAVE.set.q > 0) fxAdd({ k: 'ghost', S: p.S, an: p.an, at: p.at, x: p.x, y: p.y, face: p.face, col: '#ff5a2a' }); return; }
    p.vx *= .8; if (t >= 36) p.st = 'free'; },
  spear(p, t) { p.vx *= .8; if (t < 10) { if (t % 2 === 0) pt(p.x + p.face * 18, p.y - 16, rnd(-.4, .4), rnd(-.4, .4), 10, PC.gold, 1, 0, 1); return; }
    if (t === 10) { G.shots.push({ kind: 'rbspear', x: p.x + p.face * 16, y: p.y - 14, vx: p.face * 6.5, vy: 0, dmg: 0, from: 'p', src: p, life: 46, r: 8, pierce: 1, hs: new Set(), a: A_SP, t: 0, ghost: 1 }); AU.sfx('rb_spear'); p.vx = -p.face * 1.4; G.shake = Math.max(G.shake, 2); }
    if (t >= 30) p.st = 'free'; },
  twin(p, t) { p.inv = Math.max(p.inv, 3);
    if (t >= 4 && t <= 40 && t % 7 === 4) { let best = null, bd = 120; for (const e of G.enemies) { if (e.st === 'dead' || e.gone || Math.abs(e.y - p.y) > 40) continue; const d = Math.abs(e.x - p.x); if (d < bd) { bd = d; best = e; } }
      if (best) { const side = p.x < best.x ? 1 : -1, L = G.lock, nx = clamp(best.x + side * 14, L ? L.x0 + 8 : 8, L ? L.x1 - 8 : G.lvl.w * 16 - 8); if (!SOLID(tileAt(Math.floor(nx / 16), Math.floor((p.y - 8) / 16))) && groundBelow(nx, p.y - 8) != null) { if (SAVE.set.q > 0) fxAdd({ k: 'ghost', S: p.S, an: p.an, at: p.at, x: p.x, y: p.y, face: p.face, col: '#c58cff' }); p.x = nx; } p.face = best.x > p.x ? 1 : -1; }
      else p.vx = p.face * 4;
      p.hs.clear(); p.hitTest(A_TW, [-6, -28, 32, 28]); fxAdd({ k: 'arc', set: 'shadow', n: 'h', x: p.x + p.face * 6, y: p.y - 13, face: p.face, flip: ((t / 7) | 0) & 1 }); AU.sfx('sw_sya'); }
    else p.vx *= .8; if (t >= 44) p.st = 'free'; },
  reaper(p, t) { p.vx *= .6; p.inv = Math.max(p.inv, 2);
    if (t >= 8 && t <= 36 && (t - 8) % 14 === 0) { p.hs.clear(); for (const f of [1, -1]) { const f0 = p.face; p.face = f; p.hitTest(A_RP, [-6, -40, 56, 44]); p.face = f0; } fxAdd({ k: 'arc', set: 'shadow', n: 'big', x: p.x, y: p.y - 14, face: p.face, flip: ((t - 8) / 14) & 1 }); fxAdd({ k: 'arc', set: 'shadow', n: 'big', x: p.x, y: p.y - 14, face: -p.face }); AU.sfx('rb_reap'); G.shake = Math.max(G.shake, 2);
      for (const e of G.enemies) { if (e.st === 'dead' || e.gone || e.c.boss || e.c.dragon || Math.abs(e.x - p.x) > 90 || Math.abs(e.y - p.y) > 44) continue; e.vx = (p.x - e.x) * .08; } }
    if (t >= 46) p.st = 'free'; },
  rune(p, t) { p.vx *= .7; if (t === 10) { RB.obj.push({ k: 'rune', x: p.x, y: p.y, t: 0, src: p, upd: runeUpd, draw: runeDraw }); p.mp = Math.min(p.s.maxMp, p.mp + 10); AU.sfx('rb_rune'); ring(p.x, p.y - 4, 'ice'); } if (t >= 30) p.st = 'free'; }
};
{ const sp0 = Player.prototype.special; Player.prototype.special = function () { const wk = wkOf(this); if (wk && SKL[wk] && !G.pvp) { try { SKL[wk](this, this.t); } catch (e) { this.st = 'free'; console.error('[RB] skill', e); } return; } return sp0.call(this); }; }
{ const oh0 = MWU.onHit; MWU.onHit = function (pl, e, d, crit, a) { if (pl) pl._rbCrit = !!crit; return oh0.apply(this, arguments); }; }

/* ---------- hit effects: crit flourishes, boss impacts, bleed, rune bursts, finishers ---------- */
function critFx(wk, x, y, f) { if (!wk) return;
  if (wk === 'great') { fxAdd({ k: 'arc', set: 'dark', n: 'big', x, y, face: f }); sparks(x, y, 12, 'dark', 2.6); }
  else if (wk === 'fang') { fxAdd({ k: 'arc', set: 'fire', n: 'v', x, y, face: f }); sparks(x, y, 10, 'red', 2.2); }
  else if (wk === 'spear') { fxAdd({ k: 'pillar', x, y: y + 18, col: '#ffe27a', h: 46 }); sparks(x, y, 10, 'gold', 2.4); }
  else if (wk === 'twin') { fxAdd({ k: 'arc', set: 'shadow', n: 'h', x, y, face: f }); fxAdd({ k: 'arc', set: 'shadow', n: 'h', x, y, face: -f, flip: 1 }); }
  else if (wk === 'rune') { ring(x, y, 'ice'); sparks(x, y, 10, 'ice', 2); }
  else if (wk === 'reaper') { fxAdd({ k: 'arc', set: 'shadow', n: 'big', x, y, face: -f }); for (let i = 0; i < 8; i++) pt(x + rnd(-8, 8), y + rnd(-8, 8), rnd(-.5, .5), rnd(-1.6, -.4), 20, BLACKF, 2, -.02, 0); }
  label('CRIT', x, y - 14, '#ffe27a'); }
function bossFx(wk, pl, e, x, y, dealt) { pl._rbBh = (pl._rbBh | 0) + 1; if (pl._rbBh % 5) return; let mul = .3, txt0 = '', fx = 'white';
  if (wk === 'great') { mul = .35; txt0 = TR('ABYSS REND', 'KOYAK JURANG'); for (let i = 0; i < 10; i++) pt(x + rnd(-10, 10), y + rnd(-10, 10), rnd(-1, 1), rnd(-2, -.5), 22, BLACKF, 2, -.02, 0); fx = 'fire'; }
  else if (wk === 'fang') { if (!(e.c.dragon || e.c.vk)) return; mul = .25; txt0 = TR('DRAGON BITE', 'GIGITAN NAGA'); fx = 'fire'; }
  else if (wk === 'spear') { txt0 = TR('SKY LANCE', 'TOMBAK LANGIT'); fxAdd({ k: 'pillar', x, y: y + 30, col: '#fff0a0', h: 80 }); }
  else if (wk === 'twin') { txt0 = TR('SHADOW ECHO', 'GEMA BAYANGAN'); if (SAVE.set.q > 0) fxAdd({ k: 'ghost', S: pl.S, an: pl.an, at: pl.at, x: pl.x + pl.face * 10, y: pl.y, face: pl.face, col: '#c58cff' }); }
  else if (wk === 'reaper') { mul = .32; txt0 = TR('SOUL REND', 'KOYAK JIWA'); pl.hp = Math.min(pl.s.maxHp, pl.hp + Math.max(1, Math.round(dealt * .08))); fx = 'fire'; }
  else if (wk === 'rune') { txt0 = TR('RUNE SHATTER', 'RUNE PECAH'); pl.mp = Math.min(pl.s.maxMp, pl.mp + 6); fx = 'ice'; }
  else return;
  ring(x, y, fx); label(txt0, x, y - 24, '#ffb04a'); try { e.hit({ dmg: Math.max(1, Math.round(dealt * mul)), kx: 0, ky: 0, src: pl, chain: 1 }); } catch (er) {} }
function runeBurst(pl, x, y) { ring(x, y, 'ice'); AU.sfx('rb_rune'); for (const e of G.enemies) { if (e.st === 'dead' || e.gone || Math.hypot(e.x - x, (e.y - (e.h || 16) / 2) - y) > 42) continue; try { e.hit({ dmg: Math.max(1, Math.round(pl.s.atk * .8)), kx: (e.x > x ? 1 : -1) * 1.5, ky: -1.5, src: pl, chain: 1 }); } catch (er) {} } pl.mp = Math.min(pl.s.maxMp, pl.mp + 4); }
function finisher(pl, e, x, y) { if (!(e.c.champ || e.c.mini || chance(.3))) return; G.hitStop = Math.max(G.hitStop, 9); label(TR('FINISH!', 'HABISI!'), x, y - 18, '#ff9a4a', 2); ring(x, y, 'big'); G.shake = Math.max(G.shake, 4); if (!G.slowmo) { G.slowmo = true; RB.smT = 16; } }
RB.afterDeal = function (pl, e, a, B, p, dealt) { if (!(dealt > 0) || !a) return; const wk = a.rbW || wkOf(pl), crit = pl._rbCrit, big = !!(e.c && (e.c.boss || e.c.dragon || e.c.vk)), x = p ? p[0] : e.x, y = p ? p[1] : e.y - (e.h || 16) / 2;
  if (crit && !a.chain) critFx(wk, x, y, pl.face);
  if (wk === 'fang' || a.rbBleed) { e.rbBl = Math.min(5, (e.rbBl | 0) + (a.rbBleed || 1)); e.rbBlT = 240; e.rbBlS = pl; if (a.rbBleed) pl.hp = Math.min(pl.s.maxHp, pl.hp + Math.max(1, Math.round(dealt * .06))); }
  if (wk === 'rune' && !a.chain) { pl._rbRn = (pl._rbRn | 0) + 1; if (pl._rbRn % 4 === 0) runeBurst(pl, x, y); }
  if (big && wk && !a.chain) bossFx(wk, pl, e, x, y, dealt);
  if (e.st === 'dead' && wk === 'reaper') { const h = Math.max(1, Math.round(pl.s.maxHp * .03)); pl.hp = Math.min(pl.s.maxHp, pl.hp + h); pl.mp = Math.min(pl.s.maxMp, pl.mp + 5); num(pl.x, pl.y - 30, '+' + h, '#ff8ab0'); for (let i = 0; i < 6; i++) pt(x, y, (pl.x - x) / 16 + rnd(-.4, .4), (pl.y - 14 - y) / 16 + rnd(-.4, .4), 16, BLACKF, 2, 0, 0); }
  if (RB.combatHit) RB.combatHit(pl, e, a, x, y, dealt, crit, big);
  if (e.st === 'dead' && !big && (a.fin || a.heavy) && !a.chain) finisher(pl, e, x, y); };
RB.wpnTick = function () {
  if (RB.smT > 0 && --RB.smT === 0) G.slowmo = false;
  for (const p of G.players) { if (!p.alive) continue;
    if (p.st === 'atk' && p.ca && p.ca.rbRune && p.t === p.ca.act[0]) { G.shots.push({ kind: 'rbrune', x: p.x + p.face * 14, y: p.y - 14, vx: p.face * 4.6, vy: 0, dmg: 0, from: 'p', src: p, life: 40, r: 10, pierce: 1, hs: new Set(), a: A_RW, t: 0, ghost: 1 }); AU.sfx('rb_rune'); }
    const Dd = ARMD[p.s.arId]; if (Dd && Dd.glow && SAVE.set.q > 0 && G.time % 7 === 0) pt(p.x + rnd(-3, 3), p.y - rnd(8, 18), 0, rnd(-.5, -.2), 18, PC[Dd.glow === 'violet' ? 'dark' : 'gold'], 1, -.005, 1);
    const wk = wkOf(p); if (wk && SAVE.set.q > 0 && p.st === 'free' && G.time % 11 === 0) { const col = wk === 'great' || wk === 'reaper' ? PC.dark : wk === 'fang' ? PC.fire : wk === 'spear' ? PC.gold : wk === 'twin' ? PC.dark : PC.ice; pt(p.x + p.face * rnd(4, 14), p.y - rnd(10, 24), 0, -.3, 14, col, 1, -.005, 1); } }
  for (const e of G.enemies) { if (!(e.rbBlT > 0) || e.st === 'dead' || e.gone) continue; e.rbBlT--; if (G.time % 6 === 0 && SAVE.set.q > 0) pt(e.x + rnd(-4, 4), e.y - rnd(2, e.h || 12), 0, .6, 12, PC.red, 1, .05, 0);
    if (e.rbBlT % 30 === 0) { const s = e.rbBlS, d = Math.max(1, Math.round((s && s.s ? s.s.atk : 10) * .07 * (e.rbBl | 0)));
      if (e.c.vk) { try { e.hit({ dmg: d, kx: 0, ky: 0, chain: 1 }); } catch (er) {} }
      else if (e.hp - d > 1 || !(e.c.boss || e.c.dragon)) { e.hp -= d; num(e.x, e.y - (e.h || 12), d, '#ff4a5a'); if (e.hp <= 0 && !e.c.dragon) { e.hp = 0; try { e.die({ kx: 0, ky: 0 }); } catch (er) {} } } }
    if (e.rbBlT <= 0) e.rbBl = 0; } };
/* ---------- 45-combat.js ---------- */
/* =====================================================================
   COMBAT FEEL
   Perfect-dodge counter, combo skills, impact lines and camera punch on strong
   hits, enemies that visibly stagger, stacked damage numbers with weight,
   an off-screen warning when a boss winds up, optional vibration on phones.
   Everything hangs on the existing combat events; no input or timing changed.
   ===================================================================== */
const OPT = k => { const s = SAVE.set; if (k === 'fps') return s.rbBat ? 30 : (s.rbFps || 60); if (k === 'fx') return s.rbBat ? 0 : (s.rbFx == null ? 1 : s.rbFx); if (k === 'hap') return s.rbHap == null ? 1 : s.rbHap; if (k === 'cam') return s.rbBat ? 0 : (s.rbCam == null ? 1 : s.rbCam); return s[k]; };
RB.OPT = OPT;
const buzz = n => { try { if (OPT('hap') && navigator.vibrate && UI.isTouch) navigator.vibrate(n); } catch (e) {} };
RB.imp = null;
/* perfect dodge opens a counter window */
{ const hu1 = Player.prototype.hurt; Player.prototype.hurt = function (d, kx, ky, src, o) { const pd0 = this.pdT, hp0 = this.hp, r = hu1.apply(this, arguments);
    try { if (this.st === 'dodge' && this.pdT && !pd0) { this.rbPD = 110; cnt('rb_pd', cnt('rb_pd') + 1); if (cnt('rb_pd') >= 20) unlockAch('rb_pdodge'); AU.sfx('rb_dodge'); if (OPT('cam') && !G.slowmo) { G.slowmo = true; RB.smT = 12; } if (SAVE.set.q > 0) for (let i = 0; i < 3; i++) fxAdd({ k: 'ghost', S: this.S, an: this.an, at: this.at, x: this.x - this.face * i * 7, y: this.y, face: this.face, col: '#9ae8ff' }); label(TR('COUNTER READY', 'SIAP MEMBALAS'), this.x, this.y - 46, '#9ae8ff'); buzz(12); }
      else if (this.hp < hp0) buzz(this.hp <= 0 ? 80 : 28); } catch (e) {} return r; }; }
/* a weapon skill thrown right after a combo finisher becomes a combo skill */
{ const sp1 = Player.prototype.special; Player.prototype.special = function () { if (this.t === 1) { this.rbCS = G.time - (this.rbFinT || -999) < 50 ? 1 : 0; if (this.rbCS) { label(TR('COMBO SKILL', 'SKILL KOMBO'), this.x, this.y - 44, '#ffb04a', 2); ring(this.x, this.y - 12, 'fire'); AU.sfx('crit'); } } return sp1.apply(this, arguments); }; }
RB.combatHit = function (pl, e, a, x, y, dealt, crit, big) {
  if (a.fin && !a.chain) pl.rbFinT = G.time;
  if (pl.rbPD > 0 && !a.chain) { pl.rbPD = 0; const d = Math.max(1, Math.round(dealt * .6)); label(TR('COUNTER!', 'BALASAN!'), x, y - 22, '#9ae8ff', 2); ring(x, y, 'white'); sparks(x, y, 12, 'blue', 2.8); G.hitStop = Math.max(G.hitStop, 6); try { e.hit({ dmg: d, kx: pl.face * 2, ky: -1.5, src: pl, chain: 1, crit: 1 }); } catch (er) {} }
  if (a.spc && pl.rbCS && !a.chain) { const d = Math.max(1, Math.round(dealt * .4)); try { e.hit({ dmg: d, kx: 0, ky: -1, src: pl, chain: 1 }); } catch (er) {} sparks(x, y, 6, 'gold', 2); }
  const strong = !!(a.heavy || a.fin || crit || a.spc) && !a.chain;
  if (strong) { if (OPT('cam')) RB.imp = { x, y, t: 0, f: pl.face, big: a.heavy || crit ? 1 : 0 }; buzz(a.heavy ? 22 : 10);
    if (!big && e.st !== 'dead' && (a.heavy || (a.fin && crit))) { e.rbStg = 16; if (SAVE.set.q > 0) for (let i = 0; i < 3; i++) pt(e.x + rnd(-6, 6), e.y - (e.h || 16) - 4, rnd(-.4, .4), -.5, 26, PC.gold, 1, .02, 1); } } };
/* staggered enemies shudder and lean back; guarding enemies show a shield */
{ const d0 = Enemy.prototype.draw; Enemy.prototype.draw = function (c) { const sg = this.rbStg | 0, gd = this.rbGd | 0; if (!sg && !gd && !this.rbStun) return d0.call(this, c);
    if (sg) { c.save(); c.translate(((sg & 1) ? 1 : -1) * Math.min(2, sg * .2), 0); d0.call(this, c); c.restore(); } else d0.call(this, c);
    if (gd > 0) { const f = this.face || this.dir || 1, x = Math.round(this.x + f * ((this.w || 14) * .5 + 3)), y = Math.round(this.y - (this.h || 16)); c.globalAlpha = .55 + .25 * Math.sin(G.time * .3); c.fillStyle = '#c8d8f8'; c.fillRect(x, y, 2, this.h || 16); c.fillStyle = '#ffffff'; c.fillRect(x, y + 2, 1, (this.h || 16) - 4); c.globalAlpha = 1; }
    if (this.rbStun > 0) { const y = Math.round(this.y - (this.h || 16) - 6); for (let i = 0; i < 3; i++) { const a2 = G.time * .15 + i * 2.1; c.fillStyle = '#ffe27a'; c.fillRect(Math.round(this.x + Math.cos(a2) * 7), y + Math.round(Math.sin(a2) * 2), 2, 2); } } }; }
/* damage numbers: no pile-ups, heavy hits read heavier */
{ const n0 = window.num; let lx = 0, ly = 0, lt = 0, st = 0; window.num = function (x, y, v, col, sc) { if (typeof v === 'number') { if (G.time - lt < 10 && Math.abs(x - lx) < 18 && Math.abs(y - ly) < 22) { st = (st + 1) % 5; y -= st * 7; x += (st & 1 ? 6 : -6); } else st = 0; lx = x; ly = y + st * 7; lt = G.time; const p = G.players && G.players[0]; if (p && p.s && v >= p.s.atk * 3.2 && (sc || 1) < 2) { sc = 2; v = v + '!'; col = col === '#ffffff' || !col ? '#ffd27a' : col; } }
    return n0(x, y, v, col, sc); }; }
RB.combatTick = function () { for (const p of G.players) if (p.rbPD > 0) { p.rbPD--; if (SAVE.set.q > 0 && G.time % 5 === 0) pt(p.x + rnd(-6, 6), p.y - rnd(4, 26), 0, -.5, 12, PC.blue || PC.ice, 1, 0, 1); }
  for (const e of G.enemies) { if (e.rbStg > 0) e.rbStg--; if (e.rbStun > 0) e.rbStun--; } if (RB.imp && ++RB.imp.t > 7) RB.imp = null; };
{ const wt0 = RB.wpnTick; RB.wpnTick = function (L) { wt0(L); RB.combatTick(); }; }
/* screen-space overlays: impact lines, boss warning at the screen edge */
RB.fxScreen = function (c) { const I = RB.imp;
  if (I) { const sx = (I.x - G.cam.x) * (G.SW / G.VW), sy = (I.y - G.cam.y) * (G.SH / G.VH), k = 1 - I.t / 8, n = I.big ? 12 : 7; c.save(); c.globalAlpha = k * .8; c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const a = i / n * TAU + I.t * .2, r0 = 16 + I.t * 7, r1 = r0 + (I.big ? 26 : 14); for (let s = r0; s < r1; s += 2) c.fillRect(Math.round(sx + Math.cos(a) * s), Math.round(sy + Math.sin(a) * s * .7), 1, 1); }
    if (I.t < 2 && I.big) { c.globalAlpha = .12; c.fillRect(0, 0, G.SW, G.SH); } c.restore(); }
  const b = G.boss; if (b && !b.gone && b.st !== 'dead' && G.state === 'play') { const z = G.SW / G.VW, sx = (b.x - G.cam.x) * z, wind = (b.tele > 0) || (b.mv && b.mv.t < 30);
    if (wind && (sx < -10 || sx > G.SW + 10)) { const left = sx < 0, x = left ? 6 : G.SW - 12, y = Math.round(G.SH * .45); if ((G.time >> 2) & 1) { c.fillStyle = '#ff4a4a'; for (let i = 0; i < 5; i++) c.fillRect(left ? x + i : x + 5 - i, y - i, 1, i * 2 + 1); c.fillRect(left ? x + 8 : x - 6, y - 5, 3, 7); c.fillRect(left ? x + 8 : x - 6, y + 4, 3, 2); } } } };
{ const ds0 = window.drawScreen; window.drawScreen = function (c) { ds0.apply(this, arguments); try { RB.fxScreen(c); } catch (e) {} }; }
/* echoes sometimes leave a black petal */
{ const k1 = MWU.onKill; MWU.onKill = function (e) { const r = k1.apply(this, arguments); try { if (e.c && e.c.gema && Math.random() < .22) { X.give('rb_bloom', 1); label('+1 ' + TR('BLACK PETAL', 'KELOPAK HITAM'), e.x, e.y - 30, '#c58cff'); } } catch (er) {} return r; }; }
/* ---------- 50-world.js ---------- */
/* =====================================================================
   WORLD SYSTEMS: music and sounds, the three new stages and their triggers,
   companions, dynamic world events, enemy behaviours, bestiary, reputation
   bonuses, side quests and achievements.
   ===================================================================== */

/* ---------- music for the saga ---------- */
Object.assign(SONGS, {
  abyss: { bpm: 66, root: 45, scale: SC.phr, prog: [0, 0, 1, 0, 3, 1, 0, 0], lead: ['0-----------1---', '----------------', '3-------2-------', '1---------------', '0-------a-------', '----2-----------', '1-------0-------', '----------------'], bass: '0.......0.......', arp: 4, dr: ['x...............', '................', '........x.......'], lw: 'triangle', lv: .1, lo: 2 },
  vk1: { bpm: 150, root: 50, scale: SC.phr, prog: [0, 0, 1, 0, 3, 3, 1, 0], lead: ['0---0-1-0---3---', '2---1---0-------', '0---0-1-0---4---', '3---2---1-------', '0-1-2---3-2-1---', '4---3---2---1---', '0---0-1-3---2---', '1-----0---------'], bass: '0.0.0.0.0.0.1.0.', arp: 1, dr: ['x..x..x.x..x..x.', '....x.......x...', 'x.x.x.x.x.x.x.x.'], lw: 'sawtooth', lv: .07 },
  vk2: { bpm: 168, root: 50, scale: SC.har, prog: [0, 5, 3, 4, 0, 5, 1, 4], lead: ['0-1-2-3-2-1-0---', '4---3---2-3-4---', '2-3-4-5-4-3-2---', '3---2---1-------', '0-2-4-2-0-2-4-5-', '6---5---4---3---', '2-3-4-3-2-1-0-1-', '2-----1-0-------'], bass: '0.0.2.0.0.0.2.3.', arp: 1, dr: ['x..x..x.x..x..x.', '....x.......x.x.', 'x.x.x.x.x.x.x.x.'], lw: 'sawtooth', lv: .075, l2: 1 },
  vk3: { bpm: 186, root: 48, scale: SC.har, prog: [0, 1, 0, 4, 0, 1, 5, 4], lead: ['0-0-1-0-3-0-1-0-', '4-3-2-3-4---5---', '0-0-1-0-4-0-3-0-', '6-5-4-3-2-------', '2-3-4-5-6-5-4-3-', '5---4---3---2---', '0-2-4-6-4-2-0-2-', '4-----3-2-1-0---'], bass: '0.0.0.0.0.2.0.3.', arp: 1, dr: ['x.xx..x.x.xx..x.', '....x.......x.x.', 'xxxxxxxxxxxxxxxx'], lw: 'sawtooth', lv: .08, l2: 1 }
});
const RBS = {
  rb_heart(T, N) { T('sine', 60, 30, .5, .5); T('sawtooth', 90, 40, .4, .3); N(.5, .5, 'lowpass', 500, 90, 1); T('square', 1200, 300, .2, .12, .05); },
  rb_bolt2(T, N) { N(.12, .4, 'highpass', 2400, 900, .8); T('square', 2200, 400, .1, .12); },
  rb_spear(T, N) { N(.1, .4, 'bandpass', 3200, 1400, 2); T('triangle', 1500, 2600, .08, .1); },
  rb_bite(T, N) { N(.12, .6, 'lowpass', 900, 200, 1); T('square', 180, 60, .14, .3); T('square', 900, 1400, .05, .1, .06); },
  rb_rune(T, N) { T('sine', 880, 1320, .25, .14); T('triangle', 1760, 1760, .3, .1, .05); },
  rb_reap(T, N) { N(.2, .5, 'bandpass', 1400, 300, 1.4); T('sawtooth', 320, 90, .2, .16); },
  rb_dodge(T, N) { T('sine', 1200, 2400, .12, .16); T('triangle', 2400, 3200, .16, .1, .04); N(.08, .2, 'highpass', 5000, 5000, .7); },
  rb_sing(T, N) { T('sine', 988, 988, .5, .1); T('sine', 1318, 1318, .5, .08, .12); T('sine', 1175, 1175, .6, .08, .3); },
  rb_wing(T, N) { N(.3, .35, 'lowpass', 300, 90, .8); }
};
{ const s0 = AU.sfx; AU.sfx = function (n, p) { const f = RBS[n]; if (!f) return s0.call(this, n, p); if (!this.ctx || this.ctx.state !== 'running') return; const now = this.ctx.currentTime; if (this.last[n] && now - this.last[n] < .035) return; this.last[n] = now;
  try { f((a, b, c, d, e, g) => this.tone(a, b, c, d, e, g), (a, b, c, d, e, g, h) => this.noise(a, b, c, d, e, g, h)); } catch (e) {} }; }

/* ---------- hidden dungeon and secret boss ---------- */
ENEMY.rb_echo = Object.assign({}, ENEMY.aurelia, { n: 'Silver Echo', hp: 30000, dmg: 74, exp: 5000, gold: 3000, phases: 4, wr: 6 });
reg('en.rb_echo', 'Silver Echo', 'Gema Perak');
foe('rb_cknight', 'knight', 'Eraser Knight', 'Ksatria Penghapus', 8, { hpM: 1.5, dmgM: 1.15, tint: 7 }, { rbT: 'guard', elite: '#b060ff' });
foe('rb_cskel', 'skeleton', 'Hollow Scribe', 'Juru Tulis Kosong', 8, { hpM: 1.2, tint: 7 }, { rbT: 'caller' });
foe('rb_cass', 'assassin', 'Knife Keeper', 'Penjaga Pisau', 8, { hpM: 1.2, tint: 7 }, { rbT: 'ambush' });
foe('rb_cmage', 'demon', 'Echo of a Word', 'Gema Sebuah Kata', 8, { hpM: 1.1, tint: 7 }, {});
foe('rb_cking', 'malgrim', 'The First Knife', 'Pisau Pertama', 8, { hpM: 1.6, dmgM: 1.2, tint: 7 }, { boss: 1 });
MOVES.rb_cking = MOVES.malgrim;
const poolOf = st => (st.w ? (REG[st.r].pool || []).map(k => 'w' + st.r + '_' + k) : (st.pool || [])).filter(k => ENEMY[k]);
const CRYPT_T = { key: 'crypt', name: 'Catacomb', style: 'brick', fill: ['#2a2438', '#1c1828', '#3a3250'], cap: ['#4a4268', '#7a70a0', '#1e1a2c'], capH: 3, plat: ['#3a3048', '#5e5070', '#201a28'], liquid: ['#3a0a5a', '#b060ff', '#1a0430'], dark: .6, amb: '#08061a', weather: 'drip', deco: ['bone', 'rubble', 'crystal', 'stone'] };
STAGES[CRYPT] = { name: 'Katakomba Para Penghapus', mode: 'rbcrypt', art: 4, music: 'abyss', boss: 'rb_cking', tier: 15, theme: CRYPT_T, bgTint: { m: [.8, .7, 1.1], sat: .7 }, pool: ['rb_cknight', 'rb_cskel', 'rb_cass', 'rb_cmage'], wl: 'CRYPT', line: '' };
SCRIPT[CRYPT] = b => b.flat(10).sign(3).torch(6).flat(12).e('rb_cskel', 4).e('rb_cknight', 9).up(1).flat(8).e('rb_cass', 5).gap(3, 'spike').flat(10).plat(2, 3, 4).e('rb_cmage', 4, 3).e('rb_cskel', 8)
  .flat(6).cp(3).arena(26, 'wave', ['rb_cknight', 'rb_cass', 'rb_cskel', 'rb_cmage']).flat(8).pot(3).down(1).flat(12).e('rb_cknight', 4).e('rb_cmage', 8, 3).gap(4, 'spike').flat(10).plat(3, 3, 5).e('rb_cass', 6).up(1)
  .flat(8).cp(3).pot(5).arena(34, 'boss', 'rb_cking').flat(6);
reg('st.' + CRYPT, "Erasers' Catacomb", 'Katakomba Para Penghapus'); reg('st.' + CRYPT + '.l', 'The Erasers buried their knives here, not their bodies.', 'Para Juru Hapus menguburkan pisau mereka di sini, bukan tubuh mereka.');
STAGES[TOMB] = { name: 'Makam Bintang', mode: 'rbtomb', art: 5, music: 'mystery', boss: 'rb_echo', tier: 16, bgTint: { m: [.8, .9, 1.25], sat: .5 }, pool: [], wl: 'TOMB', line: '' };
SCRIPT[TOMB] = b => b.flat(14).sign(4).torch(8).flat(8).cp(3).pot(5).arena(48, 'boss', 'rb_echo').flat(6);
reg('st.' + TOMB, 'Tomb of the Star', 'Makam Bintang'); reg('st.' + TOMB + '.l', 'Three black star-flowers grow on a grave nobody dug.', 'Tiga bunga bintang hitam tumbuh di atas makam yang tidak digali siapa pun.');
const TOMBMAP = [[0, 0], [3, 4], [6, 3]];
const abyssOpen = () => flag('rb_abyss_open') || chDone(9);
const cryptOpen = () => flag('rb_vor') && flag('rb_tha') && flag('rb_ak') && loreCount() >= 20;
const tombKeys = () => { const k = RS().key; return (k.f0 ? 1 : 0) + (k.f1 ? 1 : 0) + (k.f2 ? 1 : 0); };
const tombOpen = () => tombKeys() >= 3;
RB.abyssOpen = abyssOpen; RB.cryptOpen = cryptOpen; RB.tombOpen = tombOpen;
RB.enter = function (i) { i = +i; if (NET.on) { UI.toast(TR('Saga', 'Saga'), TR('This place is solo or same-device co-op for now.', 'Tempat ini untuk solo atau co-op satu perangkat dulu.')); return; }
  if ((i === ABYSS && !abyssOpen()) || (i === CRYPT && !cryptOpen()) || (i === TOMB && !tombOpen())) return; UI.autoFull && UI.autoFull(); startLevel(i); };

RB.beforeLevel = async function (i) { if (i === ABYSS) await RB.beforeAbyss(i); };
SPR.rb_bloom = mkSpr(12, 14, p => { const S = H('#2a4a2a'), P = H('#1a0a24'), V = H('#b060ff'); p.rect(5, 6, 2, 8, S); p.rect(3, 9, 2, 1, S); for (const q of [[5, 0], [2, 2], [8, 2], [3, 5], [7, 5]]) p.rect(q[0], q[1], 2, 2, P); p.rect(5, 3, 2, 2, V); });
RB.onLevel = function (L, st) {
  if (L.i === ABYSS) RB.onAbyss(L);
  if (st.w && hostSim()) { const ti = TOMBMAP.findIndex(q => q[0] === st.r && q[1] === st.m);
    if (ti >= 0 && !RS().key['f' + ti] && flag('rb_tomb_hint')) { const ch = G.chests.find(c => c.wh), cp = L.cps[L.cps.length - 1]; const x = ch ? ch.x + 20 : cp ? cp.x + 70 : 300, y = ch ? ch.y : groundBelow(x, (cp ? cp.y : 200) - 48) || (cp ? cp.y : 200);
      RB.obj.push({ k: 'bloom', x, y, t: 0, ti, upd(o) { for (const p of G.players) if (p.alive && Math.abs(p.x - o.x) < 14 && Math.abs(p.y - o.y) < 26) { o.dead = 1; RS().key['f' + o.ti] = 1; AU.sfx('chime'); ring(o.x, o.y - 8, 'white'); label(TR('BLACK STAR-FLOWER', 'BUNGA BINTANG HITAM'), o.x, o.y - 26, '#c58cff'); note('legend', TR('Black star-flower', 'Bunga bintang hitam'), tombKeys() + ' / 3', 'star'); if (tombOpen()) note('boss', TR('A grave has opened', 'Sebuah makam terbuka'), TR('Tomb of the Star (Saga menu)', 'Makam Bintang (menu Saga)'), 'dragon'); save(); break; } },
        draw(c, o) { c.drawImage(SPR.rb_bloom, Math.round(o.x - 6), Math.round(o.y - 14 + Math.sin(o.t * .06))); } }); }
    if (sagaOn()) { rollEvent(L, st); hollow(L, st); if (repTier('folk') >= 3 && SAVE.potions < 3) { SAVE.potions++; note('potion', TR('Supplies from the camp', 'Bekal dari kamp'), '+1', 'potion'); } } } };

/* ---------- triggers of the three special stages ---------- */
RB.specialStep = function (L, st) { const i = L.i; if (i !== ABYSS && i !== CRYPT && i !== TOMB) return false; const b = G.boss;
  if (!L._rb) { L._rb = 1; const id = i === ABYSS ? 'rb_abyss_0' : i === CRYPT ? 'rb_crypt_0' : 'rb_tomb_0'; if (STORY.should(id)) { STORY.cut(id); return true; } }
  if (!b || b.gone) return true; const s = b._rbs || (b._rbs = {});
  if (i === ABYSS && b.c.vk) {
    if (!s.pre) { s.pre = 1; if (STORY.should('rb_vk_pre')) { STORY.cut('rb_vk_pre'); return true; } AU.music('vk1'); }
    if (b.st === 'trans' && b.t <= 2 && s.tl !== b.life) { s.tl = b.life; const id = 'rb_vk_' + b.life; if (STORY.should(id)) STORY.cut(id); else AU.music('vk' + b.life); return true; }
    if (b.devourCine) { b.devourCine = 0; if (STORY.should('rb_vk_final')) STORY.cut('rb_vk_final'); return true; }
    if (b.st !== 'dead' && b.st !== 'intro' && b.st !== 'trans') { if (!s.q1 && b.life === 1 && b.t > 200 && b.st === 'idle') { s.q1 = 1; RB.bark('ak', 'Ia menyerang kepala. Catat.', 'normal'); } else if (!s.q2 && b.life === 2 && b.k1) { s.q2 = 1; RB.bark('tha', 'Kau memotongku di tengah kalimat!', 'angry'); } else if (!s.q3 && b.life === 3 && b.brk >= 3) { s.q3 = 1; RB.bark('ak', 'Ini tidak ada dalam hitungan.', 'fear'); } }
    if (b.st === 'dead' && b.t >= 330 && !s.end) { s.end = 1; G.slowmo = false; STORY.cut(STORY.should('rb_vk_end') ? 'rb_vk_end' : 'rb_vk_again').then(() => RB.vkDone(b)); } }
  else if (i === TOMB && b.type === 'rb_echo') {
    if (!s.pre) { s.pre = 1; if (STORY.should('rb_tomb_pre')) { STORY.cut('rb_tomb_pre'); return true; } }
    if (b.st === 'dead' && b.t >= 262 && !s.end) { s.end = 1; cnt('rb_tomb', cnt('rb_tomb') + 1); try { unlockAch('rb_tomb'); } catch (e) {} if (STORY.should('rb_tomb_end')) STORY.cut('rb_tomb_end'); else { X.give('rb_shard', 2); note('item', TR('Abyss Shards', 'Serpihan Jurang'), '2×', X.ico('rb_shard')); } } }
  else if (i === CRYPT && b.type === 'rb_cking') {
    if (b.st === 'dead' && b.t >= 34 && !s.end) { s.end = 1; cnt('rb_crypt', cnt('rb_crypt') + 1); try { unlockAch('rb_crypt'); } catch (e) {} X.give('rb_shard', 3); X.give('rb_bloom', 2); note('item', TR('Abyss Shards', 'Serpihan Jurang'), '3×', X.ico('rb_shard')); if (STORY.should('rb_crypt_end')) STORY.cut('rb_crypt_end'); } }
  return true; };

/* ---------- companions: one walks with you and helps on its own rhythm ---------- */
function cmpSpr(col, hair, cloak, extra) { return [0, 1].map(f => mkSpr(14, 22, p => { const S = H('#e0b088'); p.rect(4, 8 + f, 6, 8, H(col)); p.rect(3, 9 + f, 1, 6, H(cloak)); p.rect(10, 9 + f, 1, 6, H(cloak)); p.rect(4, 16, 2, 6 - f, H('#2a2230')); p.rect(8, 16, 2, 6 - f, H('#2a2230')); p.rect(4, 2 + f, 6, 6, S); p.rect(4, 1 + f, 6, 3, H(hair)); p.set(8, 5 + f, H('#1a1224')); if (extra) extra(p, f); })); }
const PIPS = [0, 1].map(f => mkSpr(16, 12, p => { const B = H('#c8d8f4'), L2 = H('#ffffff'), D2 = H('#8a9ac0'); p.ell(8, 8, 4, 3, B); p.rect(10, 4, 4, 4, B); p.set(13, 5, H('#5ad0ff')); p.rect(13, 7, 2, 1, L2); p.rect(3, 9, 2, 1, D2); p.set(2, 10, D2); p.poly(f ? [[6, 6], [3, 1], [9, 5]] : [[6, 7], [1, 6], [8, 8]], D2); p.rect(6, 11, 1, 1, D2); p.rect(10, 11, 1, 1, D2); }));
RB.COMP = {
  kael: { n: ['Kael', 'Kael'], d: ['Throws a harpoon every few seconds. Staggers what it hits.', 'Melempar harpun tiap beberapa detik. Membuat sasaran goyah.'], cd: 300, spr: cmpSpr('#5a4a3a', '#6a6a72', '#6a4a22', (p, f) => { p.line(11, 4 + f, 13, 18, H('#c8ccd6')); }) },
  pip: { n: ['Pip', 'Pip'], d: ['Sings: heals the party and cracks a head of the Abyssal King.', 'Bernyanyi: menyembuhkan tim dan meretakkan kepala Raja Jurang.'], cd: 540, spr: PIPS, fly: 1 },
  maren: { n: ['Maren', 'Maren'], d: ['Breaks a sigil: stuns the nearest enemy and opens its guard.', 'Mematahkan sigil: melumpuhkan musuh terdekat dan membuka pertahanannya.'], cd: 420, spr: cmpSpr('#6a0c18', '#7a2a20', '#3a3a48') }
};
RB.cmpTick = function (L) { const id = RS().comp, C = RB.COMP[id]; if (!C || !RS().cmp[id] || G.pvp || X.isHub(L.i) || !hostSim()) { RB.cmpE = null; return; }
  const p = G.players.find(q => q.alive); if (!p) return; let e = RB.cmpE; if (!e || e.id !== id) e = RB.cmpE = { id, x: p.x - 20, y: p.y, cd: 120, f: 1, act: 0 };
  const tx = p.x - p.face * 22, ty = C.fly ? p.y - 30 + Math.sin(G.time * .08) * 3 : p.y; e.x += (tx - e.x) * .08; e.y += (ty - e.y) * (C.fly ? .1 : .3); if (Math.abs(tx - e.x) > 1) e.f = tx > e.x ? 1 : -1; if (e.act > 0) e.act--;
  if (--e.cd > 0) return; let best = null, bd = 200; for (const q of G.enemies) { if (q.st === 'dead' || q.gone || !q.act) continue; const d = Math.abs(q.x - e.x) + Math.abs(q.y - e.y) * .5; if (d < bd) { bd = d; best = q; } }
  if (id === 'pip') { if (!best && p.hp >= p.s.maxHp) { e.cd = 60; return; } e.cd = C.cd; e.act = 40; AU.sfx('rb_sing'); ring(e.x, e.y, 'ice'); label(TR('SONG', 'NYANYIAN'), e.x, e.y - 14, '#bfe8ff');
    for (const q of G.players) if (q.alive) { const h = Math.round(q.s.maxHp * .05); q.hp = Math.min(q.s.maxHp, q.hp + h); num(q.x, q.y - 26, '+' + h, '#8aff9a'); }
    const b = G.boss; if (b && b.c.vk && b.st !== 'dead') { const hs = [0, 1, 2].filter(i => b['aw' + i] && !b['k' + i]); if (hs.length) { const i = pick(hs); b['b' + i] -= .18; b['f' + i] = 8; sparks(b['h' + i + 'x'], b['h' + i + 'y'], 10, 'ice', 2); if (b['b' + i] <= 0 && b.st !== 'stun' && b.st !== 'trans') b.breakHead(i); } }
    return; }
  if (!best) { e.cd = 40; return; } e.cd = C.cd; e.act = 30; e.f = best.x > e.x ? 1 : -1; const atk = p.s.atk, bx = best.x, by = best.y - (best.h || 16) / 2;
  if (id === 'kael') { AU.sfx('rb_spear'); fxAdd({ k: 'pillar', x: bx, y: best.y, col: '#c8ccd6', h: 30 }); sparks(bx, by, 8, 'white', 2); label(TR('HARPOON', 'HARPUN'), e.x, e.y - 26, '#c8ccd6'); try { best.hit({ dmg: Math.round(atk * 1.4), kx: e.f * 2, ky: -1.5, src: p, chain: 1, heavy: 1 }); } catch (er) {} }
  else { AU.sfx('parry'); ring(bx, by, 'fire'); label(TR('SIGIL BROKEN', 'SIGIL PATAH'), e.x, e.y - 26, '#ff9a7a'); best.rbGd = 0; if (!(best.c.boss || best.c.dragon)) { best.stun = Math.max(best.stun | 0, 80); best.rbStun = 80; } try { best.hit({ dmg: Math.round(atk * .9), kx: 0, ky: -1, src: p, chain: 1 }); } catch (er) {} } };
RB.cmpDraw = function (c, L) { const e = RB.cmpE; if (!e) return; const C = RB.COMP[e.id], s = C.spr[(G.time >> 3) & 1]; c.save(); c.translate(Math.round(e.x), Math.round(e.y)); if (e.f < 0) c.scale(-1, 1); c.drawImage(s, -Math.round(s.width / 2), -s.height); c.restore();
  if (e.act > 20 && SPR.excl) c.drawImage(SPR.excl, Math.round(e.x - 2), Math.round(e.y - s.height - 12)); };

/* ---------- enemy behaviours: guard, call for help, ambush, leap ---------- */
function hollow(L, st) { const T = ['guard', 'caller', 'ambush', 'leaper']; let n = 0; for (const e of G.enemies) { if (e.c.boss || e.c.dragon || e.c.mini || e.c.champ || e.inArena || e.rbT || e.c.fly || e.c.hover) continue; if (Math.random() > .16) continue; e.rbT = T[(n++ + st.r) % 4]; e.c = Object.assign({}, e.c, { elite: '#b060ff', gema: 1 }); e.maxHp = e.hp = Math.round(e.hp * 1.35); if (e.rbT === 'ambush') e.rbHid = 1; } }
{ const h0 = Enemy.prototype.hit; Enemy.prototype.hit = function (o) { if (this.rbGd > 0 && o && !o.heavy && !o.chain && !o.spc && this.st !== 'dead') { const s = o.src; if (!s || (s.x - this.x) * (this.face || this.dir || 1) > 0) { o = Object.assign({}, o, { dmg: Math.max(1, Math.round(o.dmg * .15)), kx: 0, ky: 0 }); if (G.time - (this.rbCl | 0) > 6) { this.rbCl = G.time; AU.sfx('clang'); sparks(this.x + (s ? Math.sign(s.x - this.x) * 8 : 0), this.y - (this.h || 16) * .6, 6, 'white', 2.4); label(TR('GUARD', 'TAHAN'), this.x, this.y - (this.h || 16) - 10, '#c8ccd6'); if (s && s.vx !== undefined) s.vx = -Math.sign(this.x - s.x) * 1.6; } } }
    return h0.call(this, o); }; }
function traits(L) { const tm = G.time; for (const e of G.enemies) { const k = e.rbT || e.c.rbT; if (!k || e.st === 'dead' || e.gone) continue; const p = nearestP(e.x, e.y); if (!p) continue; const d = Math.abs(p.x - e.x);
    if (k === 'guard') { if (e.rbGd > 0) { e.rbGd--; if (tm % 8 === 0 && SAVE.set.q > 0) pt(e.x + (e.face || 1) * 8, e.y - rnd(4, e.h || 16), 0, -.3, 10, PC.white || PC.ice, 1, 0, 1); } else if (e.act && d < 90 && tm % 200 === (e.nid | 0) % 200 || (e.act && d < 90 && !e.rbG0)) { e.rbG0 = 1; e.rbGd = 100; } }
    else if (k === 'caller') { if (!e.rbCall && e.hp < e.maxHp * .5 && e.act) { e.rbCall = 1; AU.sfx('broar'); label(TR('CALLS FOR HELP!', 'MEMANGGIL BANTUAN!'), e.x, e.y - (e.h || 16) - 12, '#ff9a4a'); const pool = poolOf(STAGES[L.i]).filter(k => !ENEMY[k].fly && !ENEMY[k].hover); const key = pool.length ? pool[0] : e.type; for (const s of [-1, 1]) { const x = e.x + s * 40, gy = groundBelow(x, e.y - 20); if (gy == null || !ENEMY[key]) continue; const m = spawnEnemy(key, x, gy); m.act = true; if (e.inArena) m.inArena = true; ring(x, gy - 8, 'white'); } } }
    else if (k === 'ambush') { if (e.rbHid) { e.alpha = .12; e.vx = 0; if (d < 56 && Math.abs(p.y - e.y) < 40) { e.rbHid = 0; e.alpha = 1; e.act = true; AU.sfx('vanish'); sparks(e.x, e.y - 10, 12, 'dark', 2.4); label(TR('AMBUSH!', 'SERGAPAN!'), e.x, e.y - (e.h || 16) - 12, '#c58cff'); e.vy = -3; e.vx = Math.sign(p.x - e.x) * 2.6; } } }
    else if (k === 'leaper') { if (e.act && e.ground && d > 50 && d < 150 && (tm + (e.nid | 0) * 37) % 170 === 0) { e.vy = -5.4; e.vx = Math.sign(p.x - e.x) * 3.2; e.ground = false; dust(e.x, e.y, 3); AU.sfx('jump'); } } } }

/* ---------- dynamic world events: one may happen on any world map ---------- */
const SPR_REF = cmpSpr('#7a6a4a', '#3a2a20', '#5a4a3a');
function rollEvent(L, st) { if (st.m === 4 || Math.random() > .5 || !L.cps.length) return; const cp = L.cps[Math.min(L.cps.length - 1, 1)] || L.cps[0], kind = pick(['ambush', 'rescue', 'rift']);
  let x = cp.x + 150 + Math.random() * 60, y = groundBelow(x, cp.y - 60); if (y == null) { x = cp.x + 40; y = cp.y; } if (L.arenas.some(a => x > a.x0 - 30 && x < a.x1 + 30)) return;
  RB.evt = { kind, x, y, st: 0, t: 0, foes: [], pool: poolOf(st).filter(k => !ENEMY[k].fly && !ENEMY[k].hover), r: st.r, hp: 3 }; if (!RB.evt.pool.length) RB.evt = null; }
function evSpawn(E, n, spread) { for (let i = 0; i < n; i++) { const x = E.x + (i % 2 ? 1 : -1) * (spread + i * 12), gy = groundBelow(x, E.y - 30); if (gy == null) continue; const m = spawnEnemy(pick(E.pool), x, gy); m.act = true; m.rbEv = 1; E.foes.push(m); ring(x, gy - 8, 'white'); sparks(x, gy - 8, 8, 'dark', 2); } }
function evDone(E, title) { E.st = 9; const g = 120 * (E.r + 1); SAVE.gold += g; SAVE.stats.gold += g; G.stats.gold += g; cnt('rb_ev', cnt('rb_ev') + 1); const mid = 'm' + E.r + (Math.random() < .3 ? 'b' : 'a'); if (X.MAT[mid]) X.give(mid, 2); if (E.kind === 'rift' && Math.random() < .5) X.give('rb_shard', 1);
  AU.sfx('chime'); label(TR('EVENT CLEARED', 'PERISTIWA SELESAI'), E.x, E.y - 40, '#ffe27a', 2); note('legend', title, '+' + g + ' gold', 'star'); try { if (cnt('rb_ev') >= 10) unlockAch('rb_ev'); } catch (e) {} }
RB.evTick = function (L) { traits(L); const E = RB.evt; if (!E || E.st === 9 || !hostSim()) return; E.t++; const p = nearestP(E.x, E.y); if (!p) return; const d = Math.abs(p.x - E.x), alive = () => E.foes.filter(f => f.st !== 'dead' && !f.gone).length;
  if (E.kind === 'ambush') { if (E.st === 0 && d < 30) { E.st = 1; E.t = 0; AU.sfx('warn'); label(TR('AMBUSH!', 'PENYERGAPAN!'), p.x, p.y - 50, '#ff5a4a', 2); G.shake = Math.max(G.shake, 4); } else if (E.st === 1 && E.t === 40) { evSpawn(E, 3 + (E.r > 4 ? 1 : 0), 50); E.st = 2; } else if (E.st === 2 && !alive()) evDone(E, TR('Ambush survived', 'Penyergapan digagalkan')); }
  else if (E.kind === 'rescue') { if (E.st === 0 && d < 170) { E.st = 1; evSpawn(E, 2, 26); label(TR('HELP!', 'TOLONG!'), E.x, E.y - 34, '#ffe27a'); } else if (E.st === 1) { if (E.t % 150 === 0 && d < 220) label(TR('HELP!', 'TOLONG!'), E.x, E.y - 34, '#ffe27a'); if (!alive() && d < 22) { addRep('folk', 1); SAVE.potions++; evDone(E, TR('Refugee rescued', 'Pengungsi diselamatkan')); } } }
  else if (E.kind === 'rift') { if (E.st === 0 && d < 150) { E.st = 1; E.t = 0; label(TR('ABYSS RIFT', 'RETAKAN JURANG'), E.x, E.y - 44, '#c58cff', 2); AU.sfx('vanish'); } else if (E.st === 1) { if (E.t % 240 === 60 && alive() < 3) evSpawn(E, 1, 30); if (SAVE.set.q > 0 && E.t % 3 === 0) pt(E.x + rnd(-6, 6), E.y - rnd(0, 34), rnd(-.3, .3), rnd(-.9, -.3), 22, PC.dark, 1, -.01, 1);
      for (const q of G.players) if (q.alive && q.st === 'atk' && q.ca && q.t === q.ca.act[0] && Math.abs(q.x + q.face * 16 - E.x) < 30 && Math.abs(q.y - E.y) < 40) { E.hp--; AU.sfx('hit2'); ring(E.x, E.y - 16, 'white'); sparks(E.x, E.y - 16, 10, 'dark', 2.6); num(E.x, E.y - 36, E.hp > 0 ? TR('SEAL ', 'SEGEL ') + (3 - E.hp) + '/3' : 'OK', '#c58cff'); if (E.hp <= 0) { for (const f of E.foes) if (f.st !== 'dead') { f.hp = 0; try { f.die({ kx: 0, ky: 0 }); } catch (er) {} } addRep('guard', 1); evDone(E, TR('Rift sealed', 'Retakan disegel')); } break; } } } };
RB.extraDraw = function (c, L) { const E = RB.evt; if (!E || E.st === 9) return;
  if (E.kind === 'rescue') { const s = SPR_REF[(G.time >> 4) & 1]; c.drawImage(s, Math.round(E.x - 7), Math.round(E.y - 22)); if (E.st < 2 && SPR.excl && (G.time >> 4) & 1) c.drawImage(SPR.excl, Math.round(E.x - 2), Math.round(E.y - 34)); }
  else if (E.kind === 'rift') { const h = 34 + Math.sin(G.time * .1) * 4; c.fillStyle = '#12060f'; c.fillRect(Math.round(E.x - 3), Math.round(E.y - h), 6, Math.round(h)); c.fillStyle = '#b060ff'; c.fillRect(Math.round(E.x - 4), Math.round(E.y - h), 1, Math.round(h)); c.fillRect(Math.round(E.x + 3), Math.round(E.y - h + 4), 1, Math.round(h - 4)); c.fillStyle = '#ffffff'; c.fillRect(Math.round(E.x), Math.round(E.y - h * .5 + Math.sin(G.time * .2) * 6), 1, 3); }
  else if (E.kind === 'ambush' && E.st === 0 && (G.time >> 3) & 1) { c.fillStyle = 'rgba(255,90,74,.5)'; c.fillRect(Math.round(E.x - 1), Math.round(E.y - 3), 3, 3); } };

/* ---------- bestiary ---------- */
{ const k0 = MWU.onKill; MWU.onKill = function (e) { const r = k0.apply(this, arguments); try { const m = RS().mon, id = e.type; if (id && ENEMY[id]) { const was = m[id] | 0; if (was < 999) m[id] = was + 1; if (!was) { cnt('rb_mon', Object.keys(m).length); note('info', TR('Bestiary', 'Bestiari'), NM.enemy(id), 'bossskull'); const n = Object.keys(m).length; if (n >= 40) unlockAch('rb_mon'); } } if (e.c && e.c.gema) cnt('rb_gema', cnt('rb_gema') + 1); } catch (er) {} return r; }; }

/* ---------- reputation bonuses reach the stats ---------- */
{ const cs0 = window.calcStats; window.calcStats = function (ch) { const r = cs0.apply(this, arguments); try { if (r && r.wx && !G.pvp) { r.def += Math.max(0, repTier('guard') - 1) * 2; r.wx.boss = (r.wx.boss || 0) + Math.max(0, repTier('naga') - 1) * .03; r.wx.gold = (r.wx.gold || 0) + Math.max(0, repTier('ordo') - 1) * .05; if (X.owned('silverscale') && (SAVE.eq[ch] || {}).acc === 'silverscale') r.rbScale = 1; } } catch (e) {} return r; }; }
/* Elena's scale: once per stage a killing blow leaves its wearer at 1 HP */
{ const hu0 = Player.prototype.hurt; Player.prototype.hurt = function (d, kx, ky, src, o) { const hp0 = this.hp, r = hu0.apply(this, arguments); try { if (this.hp <= 0 && hp0 > 0 && this.s && this.s.rbScale && G.lvl && !G.lvl._rbScale && !G.pvp) { G.lvl._rbScale = 1; this.hp = 1; this.alive = true; if (this.st === 'dead') this.st = 'free'; this.inv = 120; AU.sfx('chime'); ring(this.x, this.y - 12, 'white'); label(TR("ELENA'S SCALE", 'SISIK ELENA'), this.x, this.y - 40, '#bfe8ff', 2); } } catch (e) {} return r; }; }

/* ---------- side quests and achievements ---------- */
X.QCAT.push(['saga', 'Saga', 'Saga']);
const Q = (id, ev, n, en, idn, rw) => X.QUEST.push({ id: 'rb_' + id, cat: 'saga', ev, n, tx: [en, idn], rw });
Q('ch3', 'rb_ch', 3, 'Finish 3 chapters of the Second Saga', 'Tamatkan 3 bab Babak Kedua', { gold: 1500, exp: 600 });
Q('ch6', 'rb_ch', 6, 'Finish 6 chapters of the Second Saga', 'Tamatkan 6 bab Babak Kedua', { gold: 3500, exp: 1500, mats: { ing3: 2 } });
Q('ch10', 'rb_ch', 10, 'Finish all 10 chapters', 'Tamatkan 10 bab', { gold: 8000, exp: 4000, item: 'dknight' });
Q('lore15', 'rb_lore', 15, 'The Archive: find 15 documents', 'Arsip: temukan 15 dokumen', { gold: 1200, mats: { rb_bloom: 2 } });
Q('lore40', 'rb_lore', 40, 'The Archive: find 40 documents', 'Arsip: temukan 40 dokumen', { gold: 4000, item: 'shunter' });
Q('lore70', 'rb_lore', 70, 'The Archive: find 70 documents', 'Arsip: temukan 70 dokumen', { gold: 9000, mats: { rb_shard: 4 } });
Q('held4', 'rb_held', 4, 'The Keeper: keep 4 Dawn Stakes standing', 'Sang Penjaga: jaga 4 Pasak Fajar tetap berdiri', { gold: 3000, mats: { rb_shard: 2 } });
Q('ev5', 'rb_ev', 5, 'The Road Is Not Empty: clear 5 world events', 'Jalan Tidak Kosong: selesaikan 5 peristiwa dunia', { gold: 2000, exp: 800 });
Q('gema20', 'rb_gema', 20, 'Cut the Thread: free 20 Echoes', 'Putuskan Benang: bebaskan 20 Gema', { gold: 2500, mats: { rb_bloom: 3 } });
Q('mon25', 'rb_mon', 25, 'Bestiary: record 25 kinds of monsters', 'Bestiari: catat 25 jenis monster', { gold: 2500, exp: 1000 });
Q('crypt', 'rb_crypt', 1, "What the Knives Remember: clear the Erasers' Catacomb", 'Yang Diingat Pisau: tamatkan Katakomba Para Penghapus', { gold: 5000, mats: { rb_shard: 3 } });
Q('tomb', 'rb_tomb', 1, 'The Last Tear: defeat the Silver Echo', 'Air Mata Terakhir: kalahkan Gema Perak', { gold: 6000, item: 'celmail' });
Q('vk1', 'rb_vk', 1, 'Three Syllables: defeat Vorthak', 'Tiga Suku Kata: kalahkan Vorthak', { gold: 12000, exp: 6000, mats: { rb_shard: 6 } });
Q('vk3', 'rb_vk', 3, 'It Counts Again: defeat Vorthak 3 times', 'Ia Menghitung Lagi: kalahkan Vorthak 3 kali', { gold: 15000, mats: { rb_shard: 10 } });
Q('ends', 'rb_ends', 3, 'See all three endings', 'Lihat ketiga akhir cerita', { gold: 10000, mats: { rb_shard: 8 } });
ach('rb_saga', 'The Second Saga', 'Finish all 10 chapters.', 'Babak Kedua', 'Tamatkan 10 bab.', 'crown');
ach('rb_vk', 'Three Syllables', 'Defeat Vorthak, the Abyssal King.', 'Tiga Suku Kata', 'Kalahkan Vorthak, Sang Raja Jurang.', 'dragon');
ach('rb_vk_heads', 'Not In The Count', 'Break all three heads in one fight.', 'Di Luar Hitungan', 'Patahkan ketiga kepala dalam satu pertarungan.', 'bossskull');
ach('rb_vk_stakes', 'The Keeper', 'Defeat Vorthak with 7 stakes standing.', 'Sang Penjaga', 'Kalahkan Vorthak dengan 7 pasak berdiri.', 'flag_id');
ach('rb_end_slay', 'Dragon Slayer', 'Reach the ending "Pembantai Naga".', 'Pembantai Naga', 'Capai akhir "Pembantai Naga".', 'sword');
ach('rb_end_seal', 'A Guarded Song', 'Reach the ending "Nyanyian yang Dijaga".', 'Nyanyian yang Dijaga', 'Capai akhir "Nyanyian yang Dijaga".', 'heart');
ach('rb_end_crown', 'Crown of the Abyss', 'Reach the ending "Mahkota Jurang".', 'Mahkota Jurang', 'Capai akhir "Mahkota Jurang".', 'crown');
ach('rb_allends', 'Every Door', 'See all three endings.', 'Semua Pintu', 'Lihat ketiga akhir.', 'star');
ach('rb_lore', 'The Word That Was Cut', 'Collect every document of the saga.', 'Kata yang Dipotong', 'Kumpulkan semua dokumen saga.', 'scroll');
ach('rb_tomb', 'The Last Tear', 'Defeat the Silver Echo.', 'Air Mata Terakhir', 'Kalahkan Gema Perak.', 'gem');
ach('rb_crypt', 'What the Knives Remember', "Clear the Erasers' Catacomb.", 'Yang Diingat Pisau', 'Tamatkan Katakomba Para Penghapus.', 'key');
ach('rb_ev', 'The Road Is Not Empty', 'Clear 10 world events.', 'Jalan Tidak Kosong', 'Selesaikan 10 peristiwa dunia.', 'rune');
ach('rb_mon', 'Bestiary', 'Record 40 kinds of monsters.', 'Bestiari', 'Catat 40 jenis monster.', 'bossskull');
ach('rb_pdodge', 'Between Heartbeats', 'Land 20 perfect dodges.', 'Di Antara Detak', 'Lakukan 20 hindaran sempurna.', 'wing');
/* ---------- 60-ui.js ---------- */
/* =====================================================================
   SAGA MENU: chapters and the main quest, stakes and reputation, archive,
   journal, companions, conversations, bestiary, hidden places.
   Opened from the mode hub, the pause menu and the title screen.
   ===================================================================== */
const ic = k => { try { return IDEF[k] ? k : 'scroll'; } catch (e) { return 'scroll'; } };
const RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
function nextStep() { if (!sagaOn()) return null; for (let r = 0; r < 10; r++) { if (chDone(r)) continue; const s = SS().seen; let m = 0; if (s['rb' + r + '_0']) m = 2; if (s['rb' + r + '_2']) m = 4; const i = W0 + r * 5 + m; return { r, m, i, lock: X.lockReason(i) }; } return null; }
function stakesHTML() { let h = '<div class="rb-stk">'; for (let r = 0; r < 10; r++) { const v = stakeOf(r); h += `<i class="${v}" title="${esc(TR(REG[r].n, REG[r].idn))}">${r + 1}</i>`; } return h + '</div>'; }
const TABS = [['bab', 'Chapters', 'Bab'], ['dunia', 'Stakes', 'Pasak'], ['arsip', 'Archive', 'Arsip'], ['jurnal', 'Journal', 'Jurnal'], ['teman', 'Companions', 'Pendamping'], ['monster', 'Bestiary', 'Bestiari'], ['tempat', 'Places', 'Tempat']];
function tabBab() { let h = ''; const nx = nextStep();
  if (!sagaOn()) return `<p class="hint">${TR('The Second Saga continues THE LAST TEAR and reveals its ending.', 'Babak Kedua melanjutkan THE LAST TEAR dan membuka akhir ceritanya.')}</p><div class="row"><button class="pri" data-a="rbgo">${TR('Begin the Second Saga', 'Mulai Babak Kedua')}</button></div>`;
  if (nx) { const st = STAGES[nx.i]; h += `<div class="rb-main"><small>${TR('MAIN QUEST', 'MISI UTAMA')}</small><b>${TR('Chapter', 'Bab')} ${RN[nx.r]} · ${esc(RB.CH[nx.r].t)}</b><p>${nx.m === 4 ? TR('Face the keeper of the stake at', 'Hadapi penjaga pasak di') : TR('Travel to', 'Pergi ke')} <b>${esc(NM.stage(nx.i))}</b> (${nx.r + 1}-${nx.m + 1}).</p>${nx.lock ? `<p class="hint">${esc(nx.lock)}</p>` : `<button class="pri" data-a="stage:${nx.i}">${TR('Go', 'Berangkat')}</button>`}</div>`; }
  else if (abyssOpen()) h += `<div class="rb-main"><small>${TR('MAIN QUEST', 'MISI UTAMA')}</small><b>${RS().vk ? TR('The Abyssal Throne waits again', 'Takhta Jurang menunggu lagi') : TR('Descend to the Abyssal Throne', 'Turun ke Takhta Jurang')}</b><p>${TR('Three heads, three hearts. Standing stakes weaken him.', 'Tiga kepala, tiga jantung. Pasak yang berdiri melemahkannya.')}</p><button class="pri" data-a="rbenter:${ABYSS}">${TR('Descend', 'Turun')}</button></div>`;
  for (let r = 0; r < 10; r++) { const C = RB.CH[r], done = chDone(r), open = chOpen(r), col = X.RCOL ? '#b060ff' : '#b060ff';
    h += `<div class="rb-ch ${open ? '' : 'lk'}" style="--rc:${done ? '#ffe27a' : open ? '#b060ff' : '#3a2e58'}"><b>${TR('Chapter', 'Bab')} ${RN[r]} · ${open ? esc(C.t) : '???'}</b><small>${esc(TR(REG[r].n, REG[r].idn))}${done ? ' · ' + TR('complete', 'selesai') : ''}</small>${open ? `<p>${esc(C.sum)}</p><p class="who">${esc(C.who)} · Boss: ${esc(NM.enemy('w' + r + '_boss'))}</p>` : ''}${done ? `<p class="myst">${esc(C.myst)}</p>` : ''}</div>`; }
  return h; }
function tabDunia() { let h = `<div class="rb-sub">${TR('The ten Dawn Stakes', 'Sepuluh Pasak Fajar')} · ${heldCount()} / 10</div>${stakesHTML()}<p class="hint">${TR('Every stake that still stands is a nail in the Abyssal King: less health, weaker attacks, more safe ground during the Devour.', 'Setiap pasak yang masih berdiri adalah paku di tubuh Raja Jurang: nyawa lebih sedikit, serangan lebih lemah, lebih banyak tempat aman saat ia Menelan.')}</p><div class="rb-sub">${TR('Reputation', 'Reputasi')}</div><div class="rb-rep">`;
  const eff = { guard: TR('+2 defense per rank', '+2 pertahanan per tingkat'), naga: TR('+3% boss damage per rank', '+3% damage boss per tingkat'), folk: TR('Trusted: a free potion on world maps', 'Dipercaya: ramuan gratis di map dunia'), ordo: TR('+5% gold per rank', '+5% gold per tingkat') };
  for (const f in REP) { const v = repVal(f), t = repTier(f); h += `<div><b style="color:${REP[f][2]}">${TR(REP[f][0], REP[f][1])}</b><small>${TR(...REPT[t])} (${v}) · ${eff[f]}</small><div class="bar"><i style="width:${clamp((v + 5) / 15 * 100, 0, 100)}%;background:${REP[f][2]}"></i></div></div>`; }
  h += '</div>'; const e = RS().end; if (e) h += `<div class="rb-sub">${TR('Endings seen', 'Akhir yang sudah dilihat')}</div><p>${Object.keys(RS().ends).map(k => ({ slay: 'Pembantai Naga', seal: 'Nyanyian yang Dijaga', crown: 'Mahkota Jurang' })[k]).join(' · ')}</p>`; return h; }
function tabArsip() { const s = SS().lore, all = loreIds(); let h = `<p class="hint">${loreCount()} / ${all.length} · ${TR('One document lies in every world map, before the first arena.', 'Satu dokumen ada di setiap map dunia, sebelum arena pertama.')}</p><div class="rb-sub">${TR('Truths', 'Kebenaran')}</div>`;
  for (const k of all) { const l = D.lore[k]; if (l.r != null || !s[k]) continue; h += `<div class="rb-lore"><b>${esc(l.t)}</b><p>${esc(l.x)}</p></div>`; }
  for (let r = 0; r < 10; r++) { let n = 0, b = ''; for (let m = 0; m < 5; m++) { const k = RB.mapLore(r, m), l = D.lore[k]; if (s[k]) { n++; b += `<div class="rb-lore"><b>${r + 1}-${m + 1} · ${esc(l.t)}</b><p>${esc(l.x)}</p></div>`; } else b += `<div class="rb-lore lk"><b>${r + 1}-${m + 1} · ???</b></div>`; }
    h += `<div class="rb-sub">${esc(TR(REG[r].n, REG[r].idn))} · ${n} / 5</div>${b}`; } return h; }
function tabJurnal() { const j = RS().j; let h = '', n = 0; for (const k in RB.JOUR) { if (!j[k]) continue; n++; const e = RB.JOUR[k]; h += `<div class="rb-lore"><b>${e.c <= 10 ? TR('Chapter', 'Bab') + ' ' + RN[e.c - 1] : TR('After', 'Sesudahnya')} · ${esc(e.t)}</b><p>${esc(e.x)}</p></div>`; } return n ? h : `<p class="hint">${TR("SAM's journal fills as the saga goes on.", 'Jurnal SAM terisi seiring berjalannya saga.')}</p>`; }
function tabTeman() { const r = RS(); let h = `<div class="rb-sub">${TR('Companion', 'Pendamping')}</div>`, any = 0;
  for (const id in RB.COMP) { if (!r.cmp[id]) continue; any = 1; const C = RB.COMP[id]; h += `<div class="rb-row"><img class="rb-por" src="${SX.portraitURL2(id, 'normal')}" alt=""><div><b>${TR(...C.n)}</b><p>${TR(...C.d)}</p></div><button class="seg ${r.comp === id ? 'on' : ''}" data-a="rbcomp:${id}">${r.comp === id ? TR('With you', 'Ikut') : TR('Take along', 'Ajak')}</button></div>`; }
  if (!any) h += `<p class="hint">${TR('Nobody walks with you yet.', 'Belum ada yang berjalan bersamamu.')}</p>`;
  h += `<div class="rb-sub">${TR('Conversations', 'Percakapan')}</div>`; let tk = 0;
  RB.TALKS.forEach((T, i) => { let ok = false; try { ok = T.ok(); } catch (e) {} if (!ok) return; tk++; const seen = r.talk[T.sc]; h += `<div class="rb-row"><img class="rb-por" src="${SX.portraitURL2(T.id, 'normal')}" alt=""><div><b>${esc(D.chars[T.id].name)}${T.secret ? ' · ' + TR('secret', 'rahasia') : ''}</b><p>${esc(T.n)}</p></div><button class="${seen ? '' : 'pri'}" data-a="rbtalk:${i}">${seen ? TR('Again', 'Ulangi') : TR('Talk', 'Bicara')}</button></div>`; });
  if (!tk) h += `<p class="hint">${TR('People open up as the chapters pass.', 'Orang-orang mulai bicara seiring bab berlalu.')}</p>`; return h; }
function tabMonster() { const m = RS().mon, ks = Object.keys(m).filter(k => ENEMY[k]); let h = `<p class="hint">${ks.length} ${TR('kinds recorded', 'jenis tercatat')}</p><div class="rb-mon">`; ks.sort((a, b) => m[b] - m[a]); for (const k of ks) { const c = ENEMY[k], n = m[k]; h += `<div class="${n >= 30 ? 'g3' : n >= 10 ? 'g2' : 'g1'}"><b>${esc(NM.enemy(k))}</b><small>${n}×${c.boss ? ' · BOSS' : c.rbT ? ' · ' + c.rbT : ''} · HP ${c.hp}</small></div>`; } return h + '</div>'; }
function tabTempat() { const P = [[ABYSS, abyssOpen(), TR('Finish Chapter X.', 'Tamatkan Bab X.'), 'dragon', TR('Vorthak, the Abyssal King. Three lives.', 'Vorthak, Sang Raja Jurang. Tiga nyawa.') + (RS().vk ? ' · ' + RS().vk + '×' : '')],
    [CRYPT, cryptOpen(), TR('Find the three syllables and 20 documents.', 'Temukan tiga suku kata dan 20 dokumen.') + ' (' + ['rb_vor', 'rb_tha', 'rb_ak'].filter(flag).length + '/3, ' + Math.min(20, loreCount()) + '/20)', 'key', TR('Hidden dungeon. Rare rewards.', 'Dungeon rahasia. Hadiah langka.')],
    [TOMB, tombOpen(), flag('rb_tomb_hint') ? TR('Black star-flowers: ', 'Bunga bintang hitam: ') + tombKeys() + '/3' : TR('Someone who sells old things knows the way.', 'Seseorang yang menjual barang lama tahu jalannya.'), 'star', TR('Secret boss.', 'Boss rahasia.')]];
  let h = ''; for (const [i, open, req, k, d] of P) h += `<div class="rb-row"><img class="pi" src="${IC(ic(k))}" alt=""><div><b>${open ? esc(NM.stage(i)) : '???'}</b><p>${open ? d : req}</p></div>${open ? `<button class="pri" data-a="rbenter:${i}">${TR('Enter', 'Masuk')}</button>` : `<button disabled>${TR('Locked', 'Terkunci')}</button>`}</div>`; return h; }
UI.S.rbsaga = function () { const tab = this.rbTab || 'bab', f = { bab: tabBab, dunia: tabDunia, arsip: tabArsip, jurnal: tabJurnal, teman: tabTeman, monster: tabMonster, tempat: tabTempat }[tab] || tabBab; let body = ''; try { body = f(); } catch (e) { console.error('[RB] saga ui', e); body = '<p class="hint">' + esc(String(e)) + '</p>'; }
  return `<div class="panel wide rbsaga">${hd('scroll', TR('Second Saga · Rebirth of the Three-Headed Dragon', 'Babak Kedua · Kelahiran Kembali Naga Berkepala Tiga'))}<div class="row rb-tabs">${TABS.map(t => `<button class="seg ${tab === t[0] ? 'on' : ''}" data-a="rbsaga:${t[0]}">${TR(t[1], t[2])}</button>`).join('')}</div><div class="rb-body">${body}</div><div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };
Object.assign(UIX, {
  rbsaga(x) { this.rbTab = x || this.rbTab || 'bab'; if (this.cur === 'rbsaga') this.rerender(); else this.go('rbsaga'); },
  rbgo() { setFlag('rb_go', 1); setFlag('rb_wait', 0); save(); this.rerender(); },
  rbcomp(id) { const r = RS(); if (r.cmp[id]) { r.comp = r.comp === id ? '' : id; RB.cmpE = null; save(); } this.rerender(); },
  rbtalk(i) { const T = RB.TALKS[+i]; if (!T) return; VN.play(T.sc).then(() => { RS().talk[T.sc] = 1; save(); STORY.flushNotes(); this.show('rbsaga'); }); },
  rbenter(i) { RB.enter(i); }
});
/* entries: mode hub, pause menu */
{ const m0 = UI.S.map; UI.S.map = function () { const h = m0.apply(this, arguments), nx = nextStep(), sub = !sagaOn() ? TR('Continues The Last Tear', 'Lanjutan The Last Tear') : nx ? TR('Chapter', 'Bab') + ' ' + RN[nx.r] + ' · ' + RB.CH[nx.r].t : TR('Abyssal Throne', 'Takhta Jurang');
    const b = `<button class="rb-hub" data-a="rbsaga:bab">${img('dragon', 'hi')}<span><b>${TR('SECOND SAGA', 'BABAK KEDUA')}</b><small>${esc(sub)} · ${chCount()}/10 · ${TR('Stakes', 'Pasak')} ${heldCount()}/10</small></span></button>`, k = h.indexOf('</div>', h.indexOf('class="bar"')); return k > 0 ? h.slice(0, k + 6) + b + h.slice(k + 6) : b + h; }; }
{ const p0 = UI.S.pause; UI.S.pause = function () { const h = p0.apply(this, arguments); if (NET.on) return h; const b = `<button data-a="rbsaga">${TR('Saga', 'Saga')}</button>`, k = h.indexOf('<button data-a="go:settings"'); return k > 0 ? h.slice(0, k) + b + h.slice(k) : h; }; }
css.textContent += `
.rbsaga .rb-tabs{flex-wrap:wrap;gap:4px;margin-bottom:8px}.rbsaga .rb-tabs .seg{flex:1 1 auto;min-width:72px}
.rb-body{max-height:calc(62 * var(--vh,1vh));overflow-y:auto;-webkit-overflow-scrolling:touch;padding-right:4px}
.rb-main{background:linear-gradient(90deg,#24101c,#130a0d);border:2px solid #b060ff;padding:10px 12px;margin-bottom:10px}.rb-main small{color:#b060ff;letter-spacing:.14em;font-size:9px;display:block}.rb-main b{color:#f6d98d}.rb-main p{margin:.4em 0}
.rb-ch{background:#160c0f;padding:8px 10px;margin:6px 0}.rb-ch b{display:block;color:#f3ead7}.rb-ch small{color:#b3a391}.rb-ch p{margin:.35em 0 0;line-height:1.45}.rb-ch .who{color:#b3a391;font-size:.85em}.rb-ch .myst{color:#c8b0ff;font-style:italic}
.rb-lore{background:#160c0f;padding:7px 10px;margin:5px 0}.rb-lore b{color:#f6d98d}.rb-lore.lk{opacity:.4}
.rb-row{display:flex;gap:10px;align-items:center;background:#160c0f;padding:8px 10px;margin:6px 0}.rb-row>div{flex:1;min-width:0}.rb-row p{margin:.2em 0 0;color:#b3a391;line-height:1.4}.rb-row button{flex:none}
.rb-por{width:48px;height:56px;image-rendering:pixelated;background:#070405;flex:none;object-fit:cover}
.rb-mon{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:5px}.rb-mon div{background:#160c0f;padding:6px 8px;border-left:3px solid #7a5236}.rb-mon .g2{border-color:#c8ccd6}.rb-mon .g3{border-color:#f6d98d}.rb-mon small{display:block;color:#b3a391}
.rb-hub{display:flex;gap:10px;align-items:center;width:100%;text-align:left;margin:8px 0;padding:10px 12px;background:linear-gradient(90deg,#24101c,#130a0d 70%);border:2px solid #b060ff;color:#f3ead7;cursor:pointer}.rb-hub b{color:#f6d98d;letter-spacing:.1em;font-size:13px}.rb-hub small{display:block;color:#c8b0ff;font-size:11px;margin-top:2px}.rb-hub span{flex:1}
`;
/* ---------- 70-dragon-anim.js ---------- */
/* =====================================================================
   DRAGON ANIMATION RIG
   Replaces the stiff drawing of every dragon (Dravok, Aurelia and their world
   variants, the title dragon, Vorthak) with a layered procedural rig. Combat
   logic, hitboxes and timings are untouched: the rig only reads the dragon's
   state and adds secondary motion on top.
     body    breathing, landing squash, hit flinch, pitch that follows velocity
     neck    cubic curve with two spring-driven control points, so it bends
             and whips behind the head instead of moving as one stiff arch
     head    follow-through spring, looks at the nearest hunter, glances away,
             blinks, pants when hurt, shakes when roaring
     wings   far wing lags the near wing, roots ride the body, flap lifts the
             body, slow stretch while idle, droop when wounded
     tail    chain where every segment follows the one before it with its own
             stiffness; trails body movement, whips at the tip
     legs    planted feet on the ground (the body breathes above them), a
             diagonal walking gait, dangling in flight, push-off and landing
   Every part runs on its own phase and spring, so nothing moves in unison.
   ===================================================================== */
const WFS = [0, 1, 2, 3, 2, 1];
function sprg(o, k, target, stiff, damp) { const v = k + 'v'; o[v] = (o[v] || 0) * damp + (target - o[k]) * stiff; o[k] += o[v]; }
function daNew(D, rig) { const A = { lt: G.time - 1, wn: D.wf || 0, wfar: D.wf || 0, bob: 0, px: D.x, py: D.y, vx: 0, vy: 0, bp: Math.random() * 6, sq: 0, sqv: 0, fx: 0, fxv: 0, pitch: 0, pitchv: 0, gp: 0, walk: 0, fly: D.fly ? 1 : 0, tk: 0, ld: 0, wtw: 0, pfB: 0, wh: [], fid: '', fidD: 0, fidT: 90 + Math.random() * 160, sh: 0, shv: 0, ta: [], tav: [], H: [], step: [0, 0, 0, 0] };
  for (let i = 0; i < rig.tailN; i++) { A.ta.push((D.tailA || .2) + i * (D.tailCurl || .05)); A.tav.push(0); }
  rig.heads.forEach((h, i) => A.H.push({ ox: 0, oy: 0, oxv: 0, oyv: 0, phx: h.x, phy: h.y, pvx: 0, pvy: 0, c1x: NaN, c1y: 0, c2x: 0, c2y: 0, ha: 0, hav: 0, bl: 0, bt: 80 + Math.random() * 200, gl: 0, gd: 0, gt: 200 + Math.random() * 300, pf: 0, sd: Math.random() * 20 + i * 3.1 }));
  return A; }
function daAtt(F, ox, oy) { return [F.bx + F.d * (ox * F.cp - oy * F.sp), F.by + ox * F.sp + oy * F.cp]; }
function daStep(D, A, rig) { const d = D.dir, t = G.time, q = SAVE.set.q;
  let dx = D.x - A.px, dy = D.y - A.py; A.px = D.x; A.py = D.y; if (Math.abs(dx) > 50 || Math.abs(dy) > 50) { dx = 0; dy = 0; }
  A.vx += (dx - A.vx) * .35; A.vy += (dy - A.vy) * .35;
  const fly = D.fly ? 1 : 0, hpR = D.maxHp ? D.hp / D.maxHp : 1, dead = D.st === 'dead', hurt = !dead && (D.st === 'stun' || hpR < .33), idle = D.st === 'idle' && !D.mv && !fly;
  A.hurt = hurt; A.idle = idle;
  if (fly !== A.fly) { if (!fly) { A.sqv += 2.8; A.ld = 16; } else A.tk = 9; A.fly = fly; }
  if (A.ld > 0) A.ld--; if (A.tk > 0) A.tk--; if (A.wtw > 0) A.wtw--;
  A.bp += fly ? .07 : hurt ? .12 : .046;
  sprg(A, 'sq', 0, .2, .72); sprg(A, 'fx', 0, .24, .66); sprg(A, 'sh', A.fid === 'shift' ? 1.6 : 0, .08, .8);
  const fb = D.flashB | 0; if (fb > A.pfB && fb >= 5) { A.fxv -= 1.7; A.sqv += .7; A.wtw = 6; for (let i = 2; i < A.tav.length; i++) A.tav[i] += (i & 1 ? .05 : -.05); } A.pfB = fb;
  sprg(A, 'pitch', fly ? clamp(A.vy * .03, -.1, .1) - clamp(Math.abs(A.vx) * .008, 0, .05) : hurt ? .035 : 0, .12, .76);
  const walking = !fly && Math.abs(A.vx) > .3; if (walking) A.gp += Math.abs(A.vx) * .1; A.walk += ((walking ? 1 : 0) - A.walk) * .2;
  /* idle fidgets: never the same pause twice */
  if (A.fidD > 0) { if (--A.fidD <= 0) A.fid = ''; }
  else if (idle && !hurt) { if (--A.fidT <= 0) { A.fid = pick(['stretch', 'flick', 'shift', 'snort', 'flick', 'stretch']); A.fidD = A.fid === 'stretch' ? 84 : A.fid === 'shift' ? 46 : A.fid === 'snort' ? 34 : 20; A.fidT = 150 + Math.random() * 260;
      if (A.fid === 'flick') for (let i = 3; i < A.tav.length; i++) A.tav[i] -= .05 + i * .012; } }
  else if (!idle) { A.fid = ''; A.fidD = 0; }
  /* wings: the far wing repeats the near wing a few frames late */
  let wf = D.wf || 0; const logic = fly || Math.abs(wf - 2.4) > .56;
  if (!logic) { wf = hurt ? 3 : 2; if (A.fid === 'stretch') wf = [2, 1, 0, 0, 0, 1, 2, 3, 2][Math.min(8, Math.floor((84 - A.fidD) / 9.4))]; else if (A.wtw > 0) wf = 1; else if (Math.sin(A.bp) > .86) wf = hurt ? 2 : 3; }
  A.wn = wf; A.wh.push(wf); if (A.wh.length > 6) A.wh.shift(); A.wfar = A.wh[0];
  A.bob = fly ? -Math.cos((D.wf || 0) / 6 * TAU) * 1.8 : Math.sin(A.bp) * 1.1 + (hurt ? 1 : 0);
  /* tail: each segment chases its target with less stiffness than the one before */
  const mvTail = D.mv && (D.mv.n === 'tail' || D.mv.n === 'slam'), sp = Math.min(.6, Math.hypot(A.vx, A.vy) * .07), n = A.ta.length;
  for (let i = 0; i < n; i++) { const u = i / n; let tg = (D.tailA || 0) + i * (D.tailCurl || 0) + Math.sin(t * .05 - i * .58 + (A.H[0] ? A.H[0].sd : 0)) * (.05 + u * .11) * (hurt ? .4 : 1);
    tg = tg * (1 - sp * u) + clamp(-A.vy * .06, -.5, .5) * u; if (dead) tg = (D.tailA || 0) + i * .09;
    if (mvTail) { A.ta[i] += (tg - A.ta[i]) * .8; A.tav[i] = 0; } else { const k = Math.max(.06, .42 - i * .036); A.tav[i] = A.tav[i] * .84 + (tg - A.ta[i]) * k * .4; A.ta[i] += A.tav[i]; } }
  /* heads */
  let P = null; if (G.players && D.st !== undefined) { let bd = 1e9; for (const p of G.players) if (p.alive) { const dd = Math.abs(p.x - D.x); if (dd < bd) { bd = dd; P = p; } } }
  rig.heads.forEach((h, i) => { const S = A.H[i]; const hvx = h.x - S.phx, hvy = h.y - S.phy, ax = hvx - S.pvx, ay = hvy - S.pvy; S.phx = h.x; S.phy = h.y; S.pvx = hvx; S.pvy = hvy; S.sp = Math.hypot(hvx, hvy);
    S.oxv = S.oxv * .7 + (0 - S.ox) * .2 - clamp(ax, -4, 4) * .55; S.ox = clamp(S.ox + S.oxv, -6, 6); S.oyv = S.oyv * .7 + (0 - S.oy) * .2 - clamp(ay, -4, 4) * .55; S.oy = clamp(S.oy + S.oyv, -6, 6);
    const fl = h.flash | 0; if (fl > S.pf && fl >= 5) { S.oxv -= d * 2.6; S.oyv -= 1.8; S.bl = 5; } S.pf = fl;
    if (S.bl > 0) S.bl--; if (--S.bt <= 0) { S.bl = 7; S.bt = 130 + Math.random() * 240; }
    if (S.gd > 0) S.gd--; else if (--S.gt <= 0) { S.gl = (Math.random() - .5) * .8; S.gd = 46; S.gt = 240 + Math.random() * 380; }
    S.busy = !!(D.mv && ((h.jaw | 0) > 0 || S.sp > 1.4)) || D.st === 'intro' || D.st === 'trans';
    if (hurt && h.aw && !h.br && q > 0 && t % 14 === i * 4 && !fly) pt(h.x + d * 30, h.y + 6, d * .3, .2, 22, PC.smoke, 1, -.01, 0);
    S.P = h.aw && !h.br && !dead ? P : null; });
  if (A.fid === 'snort' && A.fidD === 26 && q > 0 && rig.heads[0]) { const h = rig.heads[0]; for (let k = 0; k < 5; k++) pt(h.x + d * 38, h.y + 2, d * rnd(.3, 1), rnd(-.4, .1), 26, PC.smoke, 2, -.01, 0); }
  /* footfalls */
  if (walking && q > 0) for (let j = 0; j < 4; j++) { const s = Math.sin((A.gp + (j === 0 || j === 3 ? 0 : .5)) * TAU); if (A.step[j] > 0 && s <= 0) { dust(D.x + d * rig.legs[j][0], D.gy, 2); if (j === 3) AU.sfx('step', .6); } A.step[j] = s; } }
function drawRig(c, D, rig) { const R = rig.R, d = D.dir, al = D.alpha === undefined ? 1 : D.alpha; if (al <= 0) return;
  let A = D._an; if (!A || A.ta.length !== rig.tailN || A.H.length !== rig.heads.length || G.time < A.lt || G.time - A.lt > 90) A = D._an = daNew(D, rig);
  if (G.time !== A.lt) { daStep(D, A, rig); A.lt = G.time; }
  if (al < 1) c.globalAlpha = al;
  const fly = D.fly ? 1 : 0, t = G.time, W = (s, f) => f > 0 ? (s._w || (s._w = tint(s, '#ffffff'))) : s;
  const F = { d, bx: D.x + A.fx * d + A.sh * d, by: D.y + A.sq + A.bob, cp: Math.cos(A.pitch), sp: Math.sin(A.pitch) };
  const wfi = WFS[Math.floor(A.wn) % 6], wfb = WFS[Math.floor(A.wfar) % 6], wrot = A.pitch + clamp(-A.vy * .02, -.12, .12), wlift = fly ? Math.sin((D.wf || 0) / 6 * TAU) * 1.6 : 0;
  /* legs: planted on the ground, dangling in the air */
  const leg = (j, s) => { const L = rig.legs[j], ph = (A.gp + (j === 0 || j === 3 ? 0 : .5)) * TAU;
    if (fly) { const tuck = A.tk > 0 ? 3 - (9 - A.tk) * 1.3 : -9, q2 = daAtt(F, L[0], L[1] + tuck); dspr(c, s, q2[0], q2[1] + clamp(-A.vy * .6, -3, 3), d, clamp(A.vx * d * .05, -.25, .25) + Math.sin(t * .08 + j * 1.7) * .05); return; }
    let lx = D.x + d * (L[0] + (A.ld > 0 ? (L[0] > 0 ? 1 : -1) * A.ld * .14 : 0)), ly = D.y + L[1] + A.sq * .3;
    if (A.walk > .05) { lx += d * Math.cos(ph) * 2.4 * A.walk; ly -= Math.max(0, Math.sin(ph)) * 3.2 * A.walk; }
    if (A.fid === 'shift' && j === 3) ly -= Math.sin((46 - A.fidD) / 46 * Math.PI) * 2.5;
    if (j === 3 && D.legUp) ly -= 8; else if (j === 1 && D.legUp) ly -= 5;
    dspr(c, s, lx, ly, d); };
  const wb = daAtt(F, rig.wings[0][0], rig.wings[0][1]); dspr(c, R.wingB[wfb], wb[0], wb[1] - wlift * .7, d, wrot * .8);
  leg(0, R.legB2); leg(1, R.legF2);
  /* tail */
  const tr = daAtt(F, rig.tail[0], rig.tail[1]), T = [], r0 = rig.tailR; let tx = tr[0], ty = tr[1], px = tx, py = ty; const gyy = D.gy == null ? 9999 : D.gy;
  for (let i = 0; i < A.ta.length; i++) { const a = A.ta[i]; tx -= d * Math.cos(a) * 10; ty += Math.sin(a) * 10; if (ty > gyy - 5) ty = gyy - 5; for (let k = 0; k < 3; k++) { const u = k / 3; T.push([px + (tx - px) * u, py + (ty - py) * u, Math.max(2, Math.round(r0 - (i * 3 + k) * .2))]); } px = tx; py = ty; }
  for (let i = 2; i < T.length - 4; i += 4) dspr(c, R.spike[i < 12 ? 1 : 0], T[i][0] + d * 2, T[i][1] - T[i][2] + 1, d);
  const Lt = T[T.length - 1], Lp = T[T.length - 3]; dspr(c, R.tip, Lt[0], Lt[1], -d, clamp(Math.atan2(Lt[1] - Lp[1], Math.abs(Lt[0] - Lp[0]) + .01), -.8, .8) * -1); dragonTube(c, T, D.flashB, d, 1, R);
  dspr(c, W(R.body, D.flashB), F.bx, F.by, d, A.pitch);
  /* necks and heads */
  for (const i of rig.order) { const h = rig.heads[i], S = A.H[i], HR = h.R || R, fl = (h.flash | 0) > 0;
    const n0 = daAtt(F, h.base[0], h.base[1]), roar = (h.jaw | 0) === 2 && (D.st === 'intro' || D.st === 'trans' || h.y < D.y - 70), jx = roar ? rnd(-1.4, 1.4) : 0, jy = roar ? rnd(-1, 1) : 0;
    const hx = h.x + S.ox + jx, hy = Math.min(gyy - 8, h.y + S.oy + jy + (h.aw && !h.br ? Math.sin(A.bp - .9 - i * .8) * 1.2 : Math.sin(A.bp * .5 + i) * .8) + (A.hurt && h.aw ? 2 : 0));
    const dist = Math.hypot(hx - n0[0], hy - n0[1]), k = clamp(dist / 70, .25, 1), sw1 = Math.sin(t * .031 + S.sd) * 2.4, sw2 = Math.sin(t * .047 + S.sd * 1.7) * 1.8;
    const i1x = n0[0] + d * (3 + sw1) * k, i1y = n0[1] - (24 + (h.arch || 0)) * k + sw2 * .5, i2x = hx - d * Math.cos(S.ha) * 17 * k + sw2 * .6, i2y = hy - Math.sin(S.ha) * 17 * k - 7 * k + sw1 * .4;
    if (S.c1x !== S.c1x) { S.c1x = i1x; S.c1y = i1y; S.c2x = i2x; S.c2y = i2y; S.c1xv = S.c1yv = S.c2xv = S.c2yv = 0; }
    if (A.lt === t && S.lt !== t) { S.lt = t; sprg(S, 'c1x', i1x, .16, .72); sprg(S, 'c1y', i1y, .16, .72); sprg(S, 'c2x', i2x, .32, .6); sprg(S, 'c2y', i2y, .32, .6);
      const na = clamp(Math.atan2(hy - S.c2y, d * (hx - S.c2x) + .01), -1, 1); let lk = 0; const P = S.P; if (P && d * (P.x - hx) > 8) lk = clamp(Math.atan2((P.y - 16) - hy, d * (P.x - hx)), -.75, .75);
      sprg(S, 'ha', S.busy ? na * .6 : na * .3 + lk * .55 + (S.gd > 0 ? S.gl : 0), .14, .7); }
    const N = [], nn = h.n, ra = h.r0, rb = h.r1, ex2 = hx - d * 6, ey2 = hy + 2;
    for (let s = 0; s < nn; s++) { const u = s / (nn - 1), a = (1 - u) * (1 - u) * (1 - u), b = 3 * u * (1 - u) * (1 - u), cc = 3 * u * u * (1 - u), e = u * u * u; N.push([a * n0[0] + b * S.c1x + cc * S.c2x + e * ex2, a * n0[1] + b * S.c1y + cc * S.c2y + e * ey2, Math.round(ra - u * (ra - rb))]); }
    for (let s = 2; s < nn - 1; s += 3) dspr(c, HR.spike[s < nn / 2 ? 2 : 1], N[s][0] - d * (N[s][2] - 2), N[s][1] - N[s][2] + 2, d);
    dragonTube(c, N, fl || D.flashB > 0, d, 0, HR);
    const pant = A.hurt && h.aw && !h.br && Math.sin(A.bp * 2) > .2, snarl = A.idle && S.P && Math.abs(S.P.x - hx) < 90 && (t >> 4) % 5 === 0;
    const jaw = h.br ? 1 : clamp((h.jaw | 0) || (pant || snarl ? 1 : 0), 0, 2), s2 = HR.head[jaw], rot = S.ha;
    dspr(c, W(s2, fl ? 1 : 0), hx, hy, d, rot);
    const e = HR.eye, ca = Math.cos(rot), sa = Math.sin(rot), ex = hx + d * (e[0] * ca - e[1] * sa), ey = hy + (e[0] * sa + e[1] * ca);
    if (h.br) { c.save(); c.globalAlpha = (al < 1 ? al : 1) * .5; dspr(c, s2._k || (s2._k = tint(s2, '#0a0410')), hx, hy, d, rot); c.restore(); if (al < 1) c.globalAlpha = al; c.fillStyle = '#ff3a6a'; for (let q2 = -5; q2 <= 6; q2++) c.fillRect(Math.round(ex + d * q2), Math.round(ey - 4 + Math.abs(q2 % 3) * 2), 1, 1); c.fillRect(Math.round(ex + d * 2), Math.round(ey - 8), 1, 5); }
    else if (!h.aw || S.bl > 0) { c.fillStyle = h.lid || '#1a0a10'; c.fillRect(Math.round(ex - 3), Math.round(ey - 1), 7, 3); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(Math.round(ex - 3), Math.round(ey + 1), 7, 1); if (!h.aw && t % 56 < 2 && SAVE.set.q > 0) pt(hx + d * 36, hy + 2, d * .3, -.3, 30, PC.smoke, 2, -.01, 0); }
    else if (SAVE.set.q > 0 && HR.glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (al < 1 ? al : 1) * (.55 + .25 * Math.sin(t * .2 + i * 2)); c.drawImage(HR.glow, Math.round(ex - 7), Math.round(ey - 7)); c.restore(); if (al < 1) c.globalAlpha = al; }
    if (h.ch > 0 && SAVE.set.q > 0) { const mx = hx + d * 40 * ca, my = hy + 4 + d * 0 + 40 * sa, r = 3 + ((t >> 1) % 4); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7; c.fillStyle = h.col || '#ffb040'; c.fillRect(Math.round(mx - r), Math.round(my - r), r * 2, r * 2); c.fillStyle = '#ffffff'; c.fillRect(Math.round(mx - 1), Math.round(my - 1), 2, 2); c.restore(); if (al < 1) c.globalAlpha = al; }
    h.vx = hx; h.vy = hy; }
  leg(2, R.legB); leg(3, R.legF);
  const wn = daAtt(F, rig.wings[1][0], rig.wings[1][1]); dspr(c, R.wing[wfi], wn[0], wn[1] - wlift, d, wrot); c.globalAlpha = 1; }

/* ---------- every single-headed dragon ---------- */
const RIG1 = { tailN: 10, tailR: 8, tail: [-38, 2], wings: [[-12, -18], [-2, -14]], legs: [[-32, 6], [22, 6], [-24, 8], [30, 8]], order: [0], heads: [{ base: [40, -12], n: 15, r0: 9, r1: 6, arch: 2, aw: 1 }] };
{ const dd0 = window.drawDragon; RB.drawDragon0 = dd0; window.drawDragon = function (c, D) { try { if (SAVE.set.rbAnim === 0) return dd0(c, D);
    const R = (D.c && window.DRGX && DRGX[D.c.pal]) || (D.c && D.c.pal === 'silver' ? DRGS : DRG); if (!R || !R.head) return dd0(c, D);
    const rig = D._rig || (D._rig = { R, tailN: 10, tailR: 8, tail: RIG1.tail, wings: RIG1.wings, legs: RIG1.legs, order: RIG1.order, heads: [Object.assign({}, RIG1.heads[0])] }), h = rig.heads[0]; rig.R = R;
    h.x = D.hx; h.y = D.hy; h.jaw = D.jaw | 0; h.flash = D.flashH | 0; h.lid = D.c && D.c.pal === 'silver' ? '#8a9ab0' : '#2a060e'; h.aw = 1;
    drawRig(c, D, rig); } catch (e) { if (!RB.daErr) { RB.daErr = 1; console.error('[RB] dragon rig', e); } c.globalAlpha = 1; dd0(c, D); } }; }

/* ---------- Vorthak on the same rig: three necks, three minds ---------- */
const VKBASE = [[36, -12], [28, -18], [42, -16]];
function drawVK2(c, V) { const K = RB.VKR; if (!K) return; const d = V.dir, a = V.alpha === undefined ? 1 : V.alpha; if (a <= 0) return;
  if (SAVE.set.q > 0 && SPR.glow && SPR.glow.violet) { const gl = SPR.glow.violet.l; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * (.16 + .06 * Math.sin(G.time * .05) + (V.life >= 3 ? .1 : 0)); c.drawImage(gl, Math.round(V.x - gl.ax), Math.round(V.y - 10 - gl.ay)); if (V.life >= 3 && SPR.glow.red) { const g2 = SPR.glow.red.l; c.globalAlpha = a * (.1 + .06 * Math.sin(G.time * .11)); c.drawImage(g2, Math.round(V.x - g2.ax), Math.round(V.y - g2.ay)); } c.restore(); }
  const rig = V._rig || (V._rig = { R: K.body, tailN: 11, tailR: 9, tail: [-38, 2], wings: [[-14, -20], [-4, -16]], legs: [[-34, 6], [22, 6], [-26, 8], [30, 8]], order: [1, 0, 2], heads: [0, 1, 2].map(i => ({ base: VKBASE[i], n: 13, r0: 8, r1: 5, arch: i * 5, R: K.heads[i], col: VKC[i], lid: DPAL[VKP[i]].B[2] })) });
  for (let i = 0; i < 3; i++) { const h = rig.heads[i]; h.x = V['h' + i + 'x']; h.y = V['h' + i + 'y']; h.jaw = V['j' + i] | 0; h.flash = V['f' + i] | 0; h.aw = V['aw' + i] ? 1 : 0; h.br = V['k' + i] ? 1 : 0; h.ch = V['c' + i] | 0; }
  drawRig(c, V, rig);
  if (V.tele > 0 && (G.time & 2) && SPR.bang) { const i = V.tH, h = i >= 0 ? rig.heads[i] : null, bx = h ? (h.vx || h.x) + d * 18 : V.x, by = h ? (h.vy || h.y) - 30 : V.y - 60; c.drawImage(SPR.bang, Math.round(bx - 2), Math.round(by)); } }
Vorthak.prototype.draw = function (c) { try { drawVK2(c, this); } catch (e) { if (!RB.vkErr) { RB.vkErr = 1; console.error('[RB] vorthak rig', e); } c.globalAlpha = 1; drawVK(c, this); } };

/* ---------- more ways for the three heads to attack ---------- */
VKM.pounce = function (V, t, p) { const d = V.dir, w = Math.round(30 * V.tm);
  if (t === 0) { V.tele = w; V.tH = -1; AU.sfx('broar'); const L0 = V.x0 + 130 + V.cr * 16, R0 = V.x1 - 130 - V.cr * 16; V.pxT = clamp(p.x - d * 76, L0, R0); V.px0 = V.x; hz('land', V.pxT + d * 60, 120, 26, w + 26, 8, V.dmg * 1.05, { knock: 1 }); V.noStag = 1; }
  if (t < w) { V.y += (V.gy - 38 - V.y) * .3; V.legUp = 1; for (let i = 0; i < 3; i++) if (V['aw' + i] && !V['k' + i]) { V.T[i] = [V.x + d * 60, V.y - 20 - i * 12]; V.RT[i] = .2; V['j' + i] = 1; } return; }
  const k = (t - w) / 26;
  if (k < 1) { if (t === w) { V.fly = 1; AU.sfx('rb_wing'); } V.x = V.px0 + (V.pxT - V.px0) * k; V.y = V.gy - 44 - Math.sin(k * Math.PI) * 66; V.wf = k < .5 ? 0 : 3; for (let i = 0; i < 3; i++) if (V['aw' + i] && !V['k' + i]) { V.T[i] = [V.x + d * (96 + i * 6), V.y - 6 + i * 14]; V.RT[i] = .3; V['j' + i] = 2; } return; }
  if (t === w + 26) { V.x = V.pxT; V.homeX = V.x; V.y = V.gy - 44; V.fly = 0; V.noStag = 0; quake(V.x + d * 50, V.gy, 10); AU.sfx('hit2'); shock(V.x + d * 60, V.gy, d, V.dmg * .6); for (let i = 0; i < 3; i++) V['j' + i] = 0; }
  return t > w + 60; };
{ const b0 = VKM.bite; VKM.bite = function (V, t, p) { if (t === 0) { let bi = 0, bd = 1e9; for (let i = 0; i < 3; i++) if (V['aw' + i] && !V['k' + i]) { const dd = Math.hypot(V['h' + i + 'x'] - p.x, V['h' + i + 'y'] - p.y); if (dd < bd) { bd = dd; bi = i; } } V.bh = bd < 1e9 ? bi : -1; }
    const i = V.bh | 0; if (i < 0) return true; if (i === 0) return b0(V, t, p);
    const d = V.dir, w = Math.round(26 * V.tm), J = 'j' + i;
    if (t === 0) { V.tele = w; V.tH = i; AU.sfx('warn'); }
    if (t < w) { V[J] = 2; V.T[i] = [V.x + d * 50, V.y - 84]; V.RT[i] = .15; return; }
    if (t === w) { const n0 = [V.x + d * VKBASE[i][0], V.y + VKBASE[i][1]]; let bx = p.x - d * 30, by = p.y - 12; const dd = Math.hypot(bx - n0[0], by - n0[1]); if (dd > 150) { bx = n0[0] + (bx - n0[0]) / dd * 150; by = n0[1] + (by - n0[1]) / dd * 150; } V.bt = [bx, Math.min(by, V.gy - 12)]; V.hs.clear(); AU.sfx('broar'); }
    if (t < w + 10) { V.RT[i] = .42; V[J] = 2; headHit(V, i, 1.05); V.T[i] = V.bt; return; }
    if (t === w + 10) { V[J] = 0; AU.sfx('hit2'); G.shake = Math.max(G.shake, 4); if (i === 1) hz('venom', V.bt[0], 30, 20, 10, 110, V.dmg * .4, { slow: 1 }); else hz('bolt', V.bt[0], 20, 200, 24, 10, V.dmg * .6, { n: 0 }); }
    if (t < w + 40) { V.RT[i] = .3; V.T[i] = V.bt; return; }
    return t > w + 54; }; }
{ const pk0 = Vorthak.prototype.pick; Vorthak.prototype.pick = function (p) { const ad = Math.abs(p.x - this.x), front = (p.x - this.x) * this.dir > 0; if (this.life >= 2 && front && ad > 210 && this.last !== 'pounce' && chance(.4)) { this.last2 = this.last; this.last = 'pounce'; return 'pounce'; } if (front && ad > 60 && ad < 170 && this.last !== 'bite' && chance(.22)) { this.last2 = this.last; this.last = 'bite'; return 'bite'; } return pk0.call(this, p); }; }
/* the last heart: a visible rage, and every new life starts with all awake heads whole */
{ const tr0 = Vorthak.prototype.trans; Vorthak.prototype.trans = function () { const t = this.t; if (t === 50) { this.brk = 0; } if (t === 50) for (let k = 0; k < 3; k++) { this['k' + k] = 0; if (this['aw' + k] || k === this.life - 1) this['b' + k] = 1; }
    tr0.call(this);
    if (this.life >= 3 && t >= 50 && t < 130) { this.wf = (t * .5) % 6; this.legUp = (t >> 3) & 1; if (t % 20 === 10) { quake(this.x + this.dir * 40, this.gy, 8); AU.sfx('stomp'); } if (SAVE.set.q > 0) for (let k = 0; k < 2; k++) pt(this.x + rnd(-60, 60), this.gy - rnd(0, 90), rnd(-.5, .5), rnd(-2.4, -1), 24, BLACKF, 2, -.02, 0); this.tailA += (-.9 - this.tailA) * .2; if (t === 52) label(TR('RAGE', 'MURKA'), this.x, this.y - 120, '#ff3a4a', 2); }
    else if (this.life >= 3 && t >= 130) this.tailA += (.2 - this.tailA) * .3; }; }
{ const bh0 = Vorthak.prototype.breakHead; Vorthak.prototype.breakHead = function (i) { this.bMask = (this.bMask | 0) | (1 << i); bh0.call(this, i); if (this.bMask === 7) { this.allBroken = 1; try { unlockAch('rb_vk_heads'); } catch (e) {} } }; }
/* ---------- 80-menu.js ---------- */
/* =====================================================================
   MAIN MENU, SETTINGS, PERFORMANCE
   A dark-fantasy title screen over a living scene (heroes breathing on the
   ridge, the red dragon on its rig, a second dragon crossing the far sky,
   drifting fog and ash, three pairs of eyes under the ground), Continue /
   New Game / Settings / Credits with the player's progress, soft transitions,
   and a settings section for frame rate, effects, battery saver, dragon
   animation detail, impact camera and vibration. Nothing here resets a save.
   ===================================================================== */

/* ---------- performance options ---------- */
function applyPerf() { try { setQuality(); } catch (e) {} document.documentElement.classList.toggle('rb-bat', !!SAVE.set.rbBat); }
{ const q0 = window.setQuality; window.setQuality = function () { q0.apply(this, arguments); const fx = OPT('fx'); G.pcap = Math.round(clamp(G.pcap * [.5, 1, 1.3][fx], 40, 900)); G.pq = G.pq * [.65, 1, 1.15][fx]; }; }
/* PERF5: the cap counts game steps (60 per second) instead of milliseconds, so 30 / 45 FPS are exact on 60, 90, 120 and 144 Hz screens
   (the millisecond test drew 45 FPS as 30 on a 60 Hz phone and 30 FPS as 24 on a 144 Hz phone) */
{ const t0 = window.tick; window.tick = function () { RB.steps = (RB.steps | 0) + 1; return t0.apply(this, arguments); }; }
{ const r0 = window.render; let lastK = -1; window.render = function () { const cap = OPT('fps'); if (cap < 60) { const k = Math.floor((RB.steps | 0) * cap / 60); if (k === lastK && !G.redraw) return; lastK = k; } else lastK = -1; return r0.apply(this, arguments); }; }
RB.applyPerf = applyPerf;

/* ---------- the scene behind every menu ---------- */
const TS = { ash: [], t: 0 };
function titleExtra(c) { if (!TS.perf) { TS.perf = 1; applyPerf(); } const VW = G.SW, VH = G.SH, t = ++TS.t, q = SAVE.set.q, gy = VH - 26, load = G.state === 'load', lite = OPT('fx') === 0, GK = VW + 'x' + VH; if (TS.gk !== GK) { TS.gk = GK; TS.gc = {}; } const GCa = TS.gc;
  /* a second dragon far away, crossing the sky */
  if (!load && !lite && DRG.head) { const D2 = TS.D2 || (TS.D2 = { dir: 1, jaw: 0, tailA: .1, tailCurl: .02, fly: 1, gy: 9999, flashB: 0, flashH: 0 }), per = 2600, u = (t % per) / per;
    if (u < .62) { D2.x = -80 + u / .62 * (VW + 220); D2.y = VH * .16 + Math.sin(t * .011) * 8 + u * 10; D2.hx = D2.x + 82; D2.hy = D2.y - 12 + Math.sin(t * .02) * 5; D2.wf = (t * .11) % 6; const sv = G.time; G.time = t + 5000; c.save(); c.globalAlpha = .34; c.translate(D2.x, D2.y); c.scale(.42, .42); c.translate(-D2.x, -D2.y); try { drawDragon(c, D2); } catch (e) {} c.restore(); G.time = sv; c.globalAlpha = 1; } }
  /* SAM and SYA on the ridge, watching */
  if (!load && typeof HSHEET !== 'undefined' && HSHEET.sam && HSHEET.sya) { const sc = 2, bx = VW * .47;
    for (const [ch, ox, fl] of [['sya', 30, 1], ['sam', 0, 1]]) { const px = bx + ox, fy = gy + 4; c.save(); c.translate(px, fy); c.scale(sc, sc); c.translate(-px, -fy); try { drawSprite(c, HSHEET[ch], 'idle', t + (ch === 'sya' ? 9 : 0), px, fy, fl); } catch (e) {} c.restore(); }
    const gl = GCa.gl || (GCa.gl = (() => { const g = c.createRadialGradient(bx + 16, gy - 20, 2, bx + 16, gy - 20, 60); g.addColorStop(0, 'rgba(255,150,70,.16)'); g.addColorStop(1, 'rgba(255,150,70,0)'); return g; })()); c.fillStyle = gl; c.fillRect(bx - 50, gy - 80, 132, 90); }
  /* three pairs of eyes below the ground */
  if (!load) { const E = [['#ff5a2a', .58, 9, 0], ['#a8ff4a', .66, 14, 1.7], ['#c8b8ff', .74, 8, 3.1]]; for (const [col, fx, dy, ph] of E) { const bl = (t + ph * 97) % 310 < 9, a = .35 + .3 * Math.sin(t * .03 + ph); if (bl) continue; c.globalAlpha = a; c.fillStyle = col; const x = Math.round(VW * fx + Math.sin(t * .008 + ph) * 3), y = gy + dy; c.fillRect(x, y, 2, 1); c.fillRect(x + 5, y, 2, 1); c.globalAlpha = a * .25; c.fillRect(x - 2, y - 1, 11, 3); } c.globalAlpha = 1; }
  if (q > 0 && !lite) { /* fog in three depths */
    for (let i = 0; i < 3; i++) { const y = VH * (.5 + i * .13), h = 16 + i * 8, off = (t * (.18 + i * .1)) % (VW * 2), g = GCa['f' + i] || (GCa['f' + i] = (() => { const z = c.createLinearGradient(0, y - h, 0, y + h); z.addColorStop(0, 'rgba(120,70,110,0)'); z.addColorStop(.5, `rgba(${110 + i * 24},${64 + i * 10},${100 + i * 12},${.09 + i * .035})`); z.addColorStop(1, 'rgba(120,70,110,0)'); return z; })()); c.fillStyle = g;
      for (let k = -1; k < 2; k++) { const x = k * VW * 1.1 - off * .5 + VW * .5; c.fillRect(Math.round(x + Math.sin(t * .004 + i) * 20), Math.round(y - h), Math.round(VW * .9), h * 2); } }
    /* ash and embers */
    const n = Math.min(44, Math.round(VW / 9)); while (TS.ash.length < n) TS.ash.push({ x: Math.random() * VW, y: Math.random() * VH, v: .08 + Math.random() * .28, s: Math.random() * 6, e: Math.random() < .3 });
    for (const p of TS.ash) { p.y -= p.e ? p.v * 1.6 : -p.v; p.x += Math.sin(t * .02 + p.s) * .25 - .08; if (p.y < -2) { p.y = VH + 2; p.x = Math.random() * VW; } else if (p.y > VH + 2) { p.y = -2; p.x = Math.random() * VW; } if (p.x < -2) p.x = VW + 2;
      c.globalAlpha = p.e ? .5 + .4 * Math.sin(t * .1 + p.s) : .28; c.fillStyle = p.e ? '#ff9a4a' : '#c8b8d8'; c.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); } c.globalAlpha = 1; }
  /* vignette keeps the menu readable */
  const v = GCa.v || (GCa.v = (() => { const z = c.createLinearGradient(0, 0, VW, 0); z.addColorStop(0, 'rgba(6,3,12,.78)'); z.addColorStop(.42, 'rgba(6,3,12,.18)'); z.addColorStop(1, 'rgba(6,3,12,.3)'); return z; })()); c.fillStyle = v; c.fillRect(0, 0, VW, VH);
  const v2 = GCa.v2 || (GCa.v2 = (() => { const z = c.createLinearGradient(0, VH * .7, 0, VH); z.addColorStop(0, 'rgba(6,3,12,0)'); z.addColorStop(1, 'rgba(6,3,12,.6)'); return z; })()); c.fillStyle = v2; c.fillRect(0, VH * .7, VW, VH * .3); }
{ const dt0 = window.drawTitle; window.drawTitle = function (c) { dt0.apply(this, arguments); try { titleExtra(c); } catch (e) { if (!RB.tErr) { RB.tErr = 1; console.error('[RB] title', e); } c.globalAlpha = 1; } }; }

/* ---------- title ---------- */
function progress() { const st = SAVE.stats || {}, story = Math.min(7, Math.max(0, (SAVE.prog | 0) - 1)); let maps = 0; try { for (let i = W0; i < W0 + 50; i++) if (SAVE.best[i]) maps++; try { if (window.X2 && X2.countMaps) maps = X2.countMaps(); } catch (e) {} } catch (e) {}
  return { story, maps, ch: chCount(), held: heldCount(), ach: Object.keys(SAVE.ach || {}).length, achN: ACH.length, lore: loreCount(), loreN: loreIds().length, has: (SAVE.prog | 0) > 1 || (SAVE.lvl | 0) > 1 || maps > 0 }; }
UI.S.title = function () { const nm = CLOUD.user ? esc(CLOUD.name()) : t('guest'), o = LANG === 'id' ? 'en' : 'id', P = progress(), nx = nextStep();
  const where = sagaOn() && nx ? TR('Second Saga', 'Babak Kedua') + ' · ' + TR('Chapter', 'Bab') + ' ' + RN[nx.r] : RS().end ? TR('Second Saga complete', 'Babak Kedua tamat') : P.story >= 6 ? TR('The Last Tear complete', 'The Last Tear tamat') : 'The Last Tear · ' + TR('Chapter', 'Bab') + ' ' + RN[Math.min(6, P.story)];
  const bar = (v, n, col) => `<i class="pb"><i style="width:${Math.round(clamp(v / Math.max(1, n), 0, 1) * 100)}%;background:${col}"></i></i>`;
  return `<div class="title t2 rbt"><button class="langchip" data-a="lang:${o}" aria-label="${t('lang.h')}">${img('flag_' + LANG, 'fl')}${LANG.toUpperCase()}</button><button class="lbchip" data-a="go:board">${img('trophy', 'fl')}${t('lb.btn')}</button>
    <div class="logo"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">DRAGON SLAYER</div><div class="l3">${TR('REBIRTH OF THE THREE-HEADED DRAGON', 'KELAHIRAN KEMBALI NAGA BERKEPALA TIGA')}</div></div>
    <nav class="tmenu">${P.has ? `<button class="pri big" data-a="play">${img('sword')}<span><b>${TR('CONTINUE', 'LANJUTKAN')}</b><small>Lv ${SAVE.lvl} · ${esc(where)}</small></span></button><button data-a="go:rbnew">${img('flame')}<span>${TR('NEW GAME', 'PERMAINAN BARU')}</span></button>` : `<button class="pri big" data-a="rbfresh">${img('flame')}<span><b>${TR('NEW GAME', 'PERMAINAN BARU')}</b><small>The Last Tear · ${TR('Chapter', 'Bab')} I</small></span></button><button data-a="play">${img('sword')}<span>${TR('CHOOSE A MODE', 'PILIH MODE')}</span></button>`}
    <button data-a="mp">${img('net')}<span>${t('menu.mp')}</span></button><button data-a="go:chars">${img('crown')}<span>${t('menu.chars')}</span></button><button data-a="go:settings">${img('gear')}<span>${t('menu.settings')}</span></button><button data-a="go:credits">${img('scroll')}<span>${t('menu.credits')}</span></button></nav>
    <aside class="rbt-prog"><button class="acc" data-a="acct">${img('armor', 'fl')}<span>${nm}</span></button>
      <div class="pr"><b>Lv ${SAVE.lvl}</b><span>${img('coin', 'fl')}${SAVE.gold}</span></div>
      <div class="pl"><small>The Last Tear ${P.story}/7</small>${bar(P.story, 7, '#e8455a')}</div>
      <div class="pl"><small>${TR('World maps', 'Map dunia')} ${P.maps}/150</small>${bar(P.maps, 150, '#4aa8ff')}</div>
      <div class="pl"><small>${TR('Second Saga', 'Babak Kedua')} ${P.ch}/10 · ${TR('Stakes', 'Pasak')} ${P.held}</small>${bar(P.ch, 10, '#b060ff')}</div>
      <div class="pl"><small>${TR('Archive', 'Arsip')} ${P.lore}/${P.loreN} · ${TR('Feats', 'Prestasi')} ${P.ach}/${P.achN}</small>${bar(P.lore, P.loreN, '#ffe27a')}</div></aside>
    <p class="by">${t('created')}</p><p class="dev">${t('developer')} ${DEVN}</p>${CLOUD.chip()}</div>`; };
UI.S.rbnew = function () { return `<div class="panel narrow">${hd('flame', TR('New Game', 'Permainan Baru'))}<p>${TR('A new journey starts at Chapter I of The Last Tear.', 'Perjalanan baru dimulai dari Bab I The Last Tear.')}</p><p class="hint">${TR('Your level, equipment, account and progress stay exactly as they are. Nothing is erased.', 'Level, perlengkapan, akun, dan progresmu tetap seperti semula. Tidak ada yang dihapus.')}</p>
  <nav class="menu"><button class="pri" data-a="rbfresh">${TR('Start Chapter I', 'Mulai Bab I')}</button><button data-a="go:stages">${TR('Choose a chapter', 'Pilih bab')}</button><button data-a="rbsaga:bab">${TR('Second Saga', 'Babak Kedua')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></nav></div>`; };
UIX.rbfresh = function () { this.ret = ['title']; UI.act('stage:0'); };

/* ---------- settings: a performance and feel section in front of the existing options ---------- */
UIX.rbopt = function (k, v) { if (!/^rb(Fps|Fx|Bat|Anim|Cam|Hap)$/.test(k)) return; SAVE.set[k] = +v; saveGame(); applyPerf(); this.rerender(); };
{ const se0 = UI.S.settings; UI.S.settings = function () { let h = se0.apply(this, arguments); const s = SAVE.set, seg = (k, cur, list) => list.map(([v, l]) => `<button class="seg ${cur === v ? 'on' : ''}" data-a="rbopt:${k}:${v}">${l}</button>`).join(''), on = TR('On', 'Nyala'), off = TR('Off', 'Mati'), bat = !!s.rbBat;
    const blk = `<section class="rb-set"><h3>${TR('Performance', 'Performa')}</h3>
      <div class="row"><span class="lb">${TR('Frame rate', 'Batas FPS')}</span>${seg('rbFps', bat ? 30 : (s.rbFps || 60), [[60, '60'], [45, '45'], [30, '30']])}</div>
      <div class="row"><span class="lb">${TR('Visual effects', 'Efek visual')}</span>${seg('rbFx', bat ? 0 : (s.rbFx == null ? 1 : s.rbFx), [[0, TR('Light', 'Ringan')], [1, 'Normal'], [2, TR('Full', 'Penuh')]])}</div>
      <div class="row"><span class="lb">${TR('Battery saver', 'Hemat baterai')}</span>${seg('rbBat', bat ? 1 : 0, [[0, off], [1, on]])}</div>
      <p class="hint">${bat ? TR('Battery saver holds 30 FPS, light effects and no impact camera.', 'Hemat baterai menahan 30 FPS, efek ringan, dan tanpa kamera benturan.') : TR('Lower the frame rate or the effects if your phone gets warm.', 'Turunkan FPS atau efek kalau HP terasa panas.')}</p>
      <h3>${TR('Animation and feel', 'Animasi dan rasa')}</h3>
      <div class="row"><span class="lb">${TR('Dragon animation', 'Animasi naga')}</span>${seg('rbAnim', s.rbAnim === 0 ? 0 : 1, [[1, TR('Full rig', 'Rig penuh')], [0, TR('Simple', 'Sederhana')]])}</div>
      <div class="row"><span class="lb">${TR('Impact camera', 'Kamera benturan')}</span>${seg('rbCam', bat ? 0 : (s.rbCam == null ? 1 : s.rbCam), [[1, on], [0, off]])}</div>
      <div class="row"><span class="lb">${TR('Vibration (phone)', 'Getaran (HP)')}</span>${seg('rbHap', s.rbHap == null ? 1 : s.rbHap, [[1, on], [0, off]])}</div></section>`;
    h = h.replace('class="panel"', 'class="panel rbset"'); const k = h.indexOf('<label class="sl">'); return k > 0 ? h.slice(0, k) + blk + `<h3>${TR('Sound and picture', 'Suara dan gambar')}</h3>` + h.slice(k) : h.replace('</div>', '</div>' + blk); }; }

css.textContent += `
#ui>.panel,#ui>.title,#ui>div>.panel{animation:rbIn .26s ease-out both}
@keyframes rbIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
html.rb-bat *{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){#ui>.panel,#ui>.title{animation:none}}
.title.t2.rbt{position:relative}
.rbt .logo .l3{font-size:clamp(7px,calc(1.5 * var(--vw)),11px);letter-spacing:.3em;color:#c8b0ff;margin-top:8px;text-shadow:0 0 8px rgba(176,96,255,.7)}
.rbt .tmenu button.big{padding:11px 14px;background:linear-gradient(90deg,rgba(194,24,43,.9),rgba(90,18,16,.75));border-left:3px solid #f6d98d}
.rbt .tmenu button b{display:block;letter-spacing:.14em}.rbt .tmenu button small{display:block;font-size:9px;color:#f3ead7;opacity:.85;letter-spacing:.04em;margin-top:2px;text-transform:none}
.rbt .tmenu button:hover,.rbt .tmenu button:focus-visible{transform:translateX(6px);background:rgba(90,16,26,.75);border-left-color:#b060ff}
.rbt-prog{position:absolute;right:max(calc(3 * var(--vw)),env(safe-area-inset-right,0px));bottom:calc(5 * var(--vh));width:min(250px,calc(30 * var(--vw)));background:rgba(7,4,5,.72);border:1px solid #3d2b22;border-top:2px solid #b060ff;padding:8px 10px;font-size:10px;color:#f3ead7;text-align:left;animation:rbIn .5s .2s both}
.rbt-prog .acc{display:flex;align-items:center;gap:6px;width:100%;background:none;border:0;border-bottom:1px solid #3d2b22;color:#f6d98d;padding:2px 0 6px;margin-bottom:6px;font-size:10px;text-align:left;box-shadow:none;cursor:pointer}.rbt-prog .acc span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rbt-prog .pr{display:flex;justify-content:space-between;margin-bottom:4px}.rbt-prog .pr span{display:flex;align-items:center;gap:4px;color:#f6d98d}
.rbt-prog .pl{margin-top:4px}.rbt-prog small{color:#b3a391;font-size:9px}
.rbt-prog .pb{display:block;height:4px;background:#130a0d;margin-top:2px}.rbt-prog .pb i{display:block;height:100%}
html.shortH .rbt-prog{bottom:8px;padding:6px 8px;width:min(200px,calc(26 * var(--vw)))}html.shortH .rbt .tmenu{width:min(430px,calc(60 * var(--vw)))}html.shortH .rbt .tmenu button{font-size:9px;gap:8px;padding:6px 8px}html.shortH .rbt-prog .pl:last-child{display:none}html.shortH .rbt-prog .pl{margin-top:2px}html.shortH .rbt .logo .l3{margin-top:4px}
html.shortH .rbt .tmenu button.big{padding:7px 12px}html.shortH .rbt .tmenu button small{font-size:8px}
body.port .rbt-prog{position:static;width:min(320px,calc(86 * var(--vw)));margin-top:10px}
.panel.rbset h3{border-left:3px solid #b060ff;padding-left:8px;margin-top:14px;letter-spacing:.1em}
.panel.rbset .rb-set{background:rgba(42,20,56,.35);border:1px solid #3d2b22;padding:4px 10px 8px;margin:8px 0}
.panel.rbset .row{align-items:center;gap:6px;margin:6px 0;flex-wrap:wrap}.panel.rbset .row .lb{min-width:118px}
.panel.rbset .seg{min-height:34px}.panel.rbset .seg.on{box-shadow:inset 0 0 0 2px #f6d98d}
.panel.rbset input[type=range]{accent-color:#f6d98d}
`;
try { applyPerf(); } catch (e) {}
/* ---------- 89-qris.js: removed (the shop no longer shows a payment QRIS; donations keep their own) ---------- */
/* ---------- 90-shop-items.js ---------- */
/* =====================================================================
   PREMIUM SHOP, part 1: the catalogue.
   19 original designs (5 swords, 5 armors, 4 helms, 5 pets), each sold in
   two qualities: BASIC and EPIC. Every item is registered in the game's own
   equipment tables (SWORDS / ARMORS / GEAR / PET), so the old inventory, the
   bag, upgrades, the hero rig and the pet system all use it unchanged.
   Ownership never comes from the save file: it comes from the purchase
   records (see part 2), which only the server side can write.
   ===================================================================== */
const SHOP = RB.SHOP = { own: {}, cat: {}, list: [], cfg: {}, orders: [], hist: [], ready: false };
const TIER = { b: { k: 'basic', n: 'BASIC', price: 8000, q: 1, col: '#6ab8ff' }, e: { k: 'epic', n: 'EPIC', price: 15000, q: 2, col: '#d08cff' } };
const CATS = [['sword', 'SWORDS', 'PEDANG', 'sword'], ['armor', 'ARMOR', 'ZIRAH', 'armor'], ['helm', 'HELMETS', 'HELM', 'helm'], ['pet', 'PETS', 'PET', 'dragon']];
const rupiah = n => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const hx6 = c => '#' + ((c & 255) << 16 | (c & 0xff00) | (c >> 16 & 255)).toString(16).padStart(6, '0');
const mixc = (a, b, t) => { const f = s => ((a >> s & 255) * (1 - t) + (b >> s & 255) * t) | 0; return (0xff000000 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; };

/* ---------- designs ---------- */
const DZ = {
  /* swords: wk = fighting style shared with the saga weapons ('' = the hero's own classic style) */
  inferno: { cat: 'sword', n: 'Inferno Blade', nid: 'Pedang Inferno', wk: 'fang', elem: 'fire', arc: 'fire', fx: 'fire', glow: '#ff7a2a', blade: '#ff7a2a', edge: '#ffe27a', core: '#fff6c0', dark: '#a82a12', guard: '#4a1a14', gem: '#ffd060', grip: '#3a1410',
    st: { b: { atk: 64, burn: .35, crit: .05 }, e: { atk: 88, burn: .6, crit: .1, boss: .1 } }, d: ['A wavy blade that never cools. Every cut bleeds and burns.', 'Bilah bergelombang yang tak pernah dingin. Setiap tebasan membuat berdarah dan terbakar.'] },
  frost: { cat: 'sword', n: 'Frost Reaper', nid: 'Sabit Beku', wk: 'reaper', elem: 'ice', arc: 'ice', fx: 'ice', glow: '#6ad8ff', blade: '#bfeaff', edge: '#ffffff', core: '#e8faff', dark: '#3a78c8', guard: '#2a4a88', gem: '#8ae8ff', grip: '#22325a',
    st: { b: { atk: 66, slow: .35, ls: .03 }, e: { atk: 90, slow: .6, ls: .06, crit: .06 } }, d: ['A scythe of old ice. Wide sweeps chill everything they touch.', 'Sabit dari es purba. Sapuan lebarnya membekukan apa pun yang tersentuh.'] },
  thunder: { cat: 'sword', n: 'Thunder Edge', nid: 'Mata Petir', wk: 'rune', elem: 'bolt', arc: 'gold', fx: 'gold', glow: '#ffe040', blade: '#ffd83a', edge: '#ffffff', core: '#fffbe0', dark: '#c8862a', guard: '#2a3a98', gem: '#8ad4ff', grip: '#1a2460',
    st: { b: { atk: 62, chain: .2, crit: .06 }, e: { atk: 86, chain: .35, crit: .12, mpk: 4 } }, d: ['A blade forged in the shape of a bolt. Finishers release a wave, lightning jumps between foes.', 'Bilah yang ditempa berbentuk sambaran. Serangan pamungkas melepas gelombang, petir melompat antar musuh.'] },
  void: { cat: 'sword', n: 'Void Destroyer', nid: 'Penghancur Hampa', wk: 'great', elem: 'bane', arc: 'shadow', fx: 'dark', glow: '#b060ff', blade: '#3a2060', edge: '#c060ff', core: '#ff5ab0', dark: '#180a2a', guard: '#241038', gem: '#ff3a8a', grip: '#120818',
    st: { b: { atk: 70, ls: .04 }, e: { atk: 96, ls: .07, boss: .15 } }, d: ['A broken greatsword held together by the dark. Slow, wide, unstoppable.', 'Pedang besar yang patah, disatukan oleh kegelapan. Lambat, lebar, tak tertahan.'] },
  slayer: { cat: 'sword', n: 'Dragon Slayer', nid: 'Pembantai Naga', wk: '', elem: '', arc: 'fire', fx: 'gold', glow: '#ffc040', blade: '#d8dce8', edge: '#ffffff', core: '#ffd060', dark: '#7a8298', guard: '#a82228', gem: '#ff3a2a', grip: '#5a1010',
    st: { b: { atk: 68, boss: .25, crit: .04 }, e: { atk: 94, boss: .45, crit: .1, hp: 60 } }, d: ['The blade this land is named after. Classic style, made to end dragons.', 'Pedang yang menjadi nama negeri ini. Gaya klasik, dibuat untuk mengakhiri naga.'] },
  /* armors: D = how it is worn on the hero rig */
  royal: { cat: 'armor', n: 'Royal Knight Armor', nid: 'Zirah Ksatria Kerajaan', fx: 'gold', glow: '#8ab4ff', col: '#c8d0e0', col2: '#2a4aa8', trim: '#ffd060', gem: '#ff3a4a', cloth: '#2a4aa8',
    D: { pa: '#e0e6f2', trim: '#ffd060', orn: 'crown', helm: ['helm', '#c8d0e0', '#ffd060'], cape: '#2a4aa8', glove: '#c8d0e0', boot: '#8a94a8' },
    st: { b: { def: 44, hp: 70 }, e: { def: 62, hp: 130, mp: 30 } }, d: ['Polished plate of the old royal guard.', 'Zirah pelat mengilap milik pengawal kerajaan lama.'] },
  shadow: { cat: 'armor', n: 'Shadow Armor', nid: 'Zirah Bayangan', fx: 'dark', glow: '#8a5ad8', col: '#2e2e40', col2: '#6a3ac8', trim: '#8a5ad8', gem: '#c58cff', cloth: '#16121e',
    D: { pa: '#3a3a4e', trim: '#8a5ad8', orn: 'strap', helm: ['hood', '#1e1e2a'], cape: '#14101c', glove: '#1e1e2a', boot: '#1a1a24' },
    st: { b: { def: 38, crit: .07, hp: 50 }, e: { def: 54, crit: .12, hp: 90, ls: .03 } }, d: ['Light plates that drink the light. Made for the first strike.', 'Pelat ringan yang menelan cahaya. Dibuat untuk serangan pertama.'] },
  dscale: { cat: 'armor', n: 'Dragon Scale Armor', nid: 'Zirah Sisik Naga', fx: 'fire', glow: '#ff6a30', col: '#b02a28', col2: '#ffb030', trim: '#ffb030', gem: '#ffe27a', cloth: '#5a1010', horn: '#f0e3c2',
    D: { pa: '#c83a30', trim: '#ffb030', orn: 'dragon', helm: ['horned', '#a82228', '#ffd060'], cape: '#5a1010', glove: '#a82228', boot: '#5a1010' },
    st: { b: { def: 46, hp: 60, boss: .06 }, e: { def: 64, hp: 120, boss: .12 } }, d: ['Shed scales, riveted by hand. Dragons know the smell.', 'Sisik yang gugur, dipaku dengan tangan. Naga mengenali baunya.'] },
  celest: { cat: 'armor', n: 'Celestial Armor', nid: 'Zirah Langit', fx: 'gold', glow: '#ffe27a', col: '#f0f4ff', col2: '#ffe27a', trim: '#ffe27a', gem: '#6ad8ff', cloth: '#c8d8f8',
    D: { pa: '#ffe27a', trim: '#8ad4ff', orn: 'star', helm: ['halo', '#ffe27a', '#ffe27a', '#fff6c0'], cape: '#c8d8f8', glove: '#e8eef8', boot: '#c8d0e0' },
    st: { b: { def: 42, hp: 80, holy: .02 }, e: { def: 60, hp: 140, holy: .04, mp: 40 } }, d: ['White plate with feathered shoulders. Critical hits mend the wearer.', 'Pelat putih berbahu bulu. Serangan kritikal memulihkan pemakainya.'] },
  infernal: { cat: 'armor', n: 'Infernal Armor', nid: 'Zirah Neraka', fx: 'fire', glow: '#ff5a1a', col: '#3a2224', col2: '#ff6a30', trim: '#ff8a30', gem: '#ffd060', cloth: '#5a1a14',
    D: { pa: '#ff6a30', trim: '#ff8a30', orn: 'eye', helm: ['visor', '#3a1a18', '#ff8a30'], cape: '#5a1a14', glove: '#3a1a18', boot: '#2a1210' },
    st: { b: { def: 44, hp: 60, burn: .2 }, e: { def: 62, hp: 110, burn: .4, atk: 8 } }, d: ['Black iron with a furnace inside. Your hits set enemies alight.', 'Besi hitam dengan tungku di dalamnya. Seranganmu membakar musuh.'] },
  /* helms: hs = style drawn on the hero head (styles are added to the game's helmet table below) */
  knight: { cat: 'helm', n: 'Knight Helmet', nid: 'Helm Ksatria', fx: 'gold', glow: '#8ab4ff', col: '#c8d0e0', trim: '#ffd060', gem: '#ff3a4a', sec: '#d8303a', hs: ['pxknight', '#c8d0e0', '#ffd060', '#e83a44'],
    st: { b: { def: 16, hp: 30 }, e: { def: 24, hp: 60, boss: .08 } }, d: ['A closed helm with a red plume.', 'Helm tertutup berjambul merah.'] },
  dcrown: { cat: 'helm', n: 'Dragon Crown', nid: 'Mahkota Naga', fx: 'fire', glow: '#ffb030', col: '#b02a28', trim: '#ffd060', gem: '#ff3a2a', sec: '#f0e3c2', hs: ['pxcrown', '#b02a28', '#ffd060', '#f0e3c2'],
    st: { b: { def: 12, boss: .1, crit: .03 }, e: { def: 18, boss: .2, crit: .07, hp: 40 } }, d: ['A crown of gold and horn. Bosses fall faster.', 'Mahkota emas dan tanduk. Boss tumbang lebih cepat.'] },
  shadowh: { cat: 'helm', n: 'Shadow Helmet', nid: 'Helm Bayangan', fx: 'dark', glow: '#b060ff', col: '#2e2e40', trim: '#8a5ad8', gem: '#e0a0ff', sec: '#6a3ac8', hs: ['pxshade', '#2a2a3a', '#d08cff', '#ffffff'],
    st: { b: { def: 13, crit: .06 }, e: { def: 19, crit: .1, ls: .03 } }, d: ['A pointed hood of dark steel. Only the eyes show.', 'Tudung baja gelap yang runcing. Hanya matanya yang terlihat.'] },
  celesth: { cat: 'helm', n: 'Celestial Helmet', nid: 'Helm Langit', fx: 'gold', glow: '#ffe27a', col: '#f0f4ff', trim: '#ffe27a', gem: '#6ad8ff', sec: '#ffffff', hs: ['pxwing', '#eef2ff', '#ffe27a', '#ffffff'],
    st: { b: { def: 14, mp: 25, holy: .02 }, e: { def: 21, mp: 45, holy: .03, exp: .1 } }, d: ['A winged helm under a ring of light.', 'Helm bersayap di bawah cincin cahaya.'] },
  /* pets: sk = one of the pet skills the game already has */
  bdragon: { cat: 'pet', n: 'Baby Dragon', nid: 'Bayi Naga', fx: 'fire', glow: '#ff7a2a', sh: 'drake', sk: 'fire', spr: 'baby', col: '#ff6a3a', col2: '#ffd9a0', wing: '#c8301a', horn: '#fff0c0', bonus: { b: .05, e: .12 }, d: ['Small, round, and already breathing fire.', 'Kecil, bulat, dan sudah bisa menyembur api.'] },
  swolf: { cat: 'pet', n: 'Shadow Wolf', nid: 'Serigala Bayangan', fx: 'dark', glow: '#b060ff', sh: 'quad', sk: 'bite', spr: 'wolf', col: '#3e3260', col2: '#8a7ab8', wing: '#c58cff', horn: '#e0d0ff', bonus: { b: .05, e: .12 }, d: ['Runs at your heel and bites whatever comes close.', 'Berlari di sisimu dan menggigit apa pun yang mendekat.'] },
  phoenix: { cat: 'pet', n: 'Phoenix', nid: 'Phoenix', fx: 'fire', glow: '#ffb030', sh: 'bird', sk: 'heal', spr: 'bird', col: '#ff8a20', col2: '#ffe27a', wing: '#e8401a', horn: '#ffd060', bonus: { b: .05, e: .12 }, d: ['Its warmth closes wounds while you fight.', 'Kehangatannya menutup luka selagi kamu bertarung.'] },
  fdragon: { cat: 'pet', n: 'Frost Dragon', nid: 'Naga Beku', fx: 'ice', glow: '#6ad8ff', sh: 'drake', sk: 'ice', spr: 'drake', col: '#5ab8f0', col2: '#e8faff', wing: '#3a78c8', horn: '#ffffff', bonus: { b: .06, e: .14 }, d: ['Frost breath that wounds and slows.', 'Napas es yang melukai dan memperlambat.'] },
  tdragon: { cat: 'pet', n: 'Thunder Dragon', nid: 'Naga Petir', fx: 'gold', glow: '#ffe040', sh: 'drake', sk: 'bolt', spr: 'drake', col: '#f0c030', col2: '#fff6c0', wing: '#3a4ab8', horn: '#8ad4ff', bonus: { b: .06, e: .14 }, d: ['Calls lightning that jumps between enemies.', 'Memanggil petir yang melompat antar musuh.'] }
};
const PALS = { '': null, crimson: [1.25, .55, .5], azure: [.55, .8, 1.3], emerald: [.55, 1.2, .65], gold: [1.3, 1.1, .5], violet: [1.0, .6, 1.35], frost: [.9, 1.15, 1.3], ash: [.75, .75, .8], rose: [1.3, .7, .95] };
const tintHex = (h, m) => { if (!m || !h || h[0] !== '#') return h; const n = parseInt(h.slice(1), 16), f = (v, k) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + (f(n >> 16, m[0]) << 16 | f(n >> 8 & 255, m[1]) << 8 | f(n & 255, m[2])).toString(16).padStart(6, '0'); };
function tinted(dz, pal) { const m = PALS[pal]; if (!m) return dz; const o = Object.assign({}, dz); for (const k of ['glow', 'blade', 'edge', 'dark', 'guard', 'grip', 'col', 'col2', 'trim', 'cloth', 'wing', 'sec']) if (o[k]) o[k] = tintHex(o[k], m);
  if (o.D) { o.D = Object.assign({}, o.D); for (const k of ['pa', 'trim', 'cape', 'glove', 'boot']) if (o.D[k]) o.D[k] = tintHex(o.D[k], m); if (o.D.helm) o.D.helm = o.D.helm.map((v, i) => i ? tintHex(v, m) : v); }
  if (o.hs) o.hs = o.hs.map((v, i) => i ? tintHex(v, m) : v); return o; }

/* ---------- new helmet shapes for the hero head (same format as the game's own) ---------- */
Object.assign(X.HSTY, {
  pxknight: { up: 3, visor: 1, rows: ['....WW....', '...WWWW...', '...WWW....', '..XXGXXX..', '.XYYGXXXX.', 'XXYXGXXXXX', 'ZXXGGGGGGG', 'ZZXXXXXXXX'] },
  pxknight2: { up: 4, visor: 1, rows: ['.....WW...', '...WWWWW..', '..WWWWW...', '...WWW....', '..XXGXXX..', '.XYYGXXXX.', 'XXYXGXXXXX', 'ZGGGGGGGGG', 'ZZXXXGXXXX'] },
  pxcrown: { up: 2, rows: ['W...G...GW', 'WG.GGG.GGW', '.GGGWGGGG.', '_XYXXXXXX_', '__________', '__________', '__________'] },
  pxcrown2: { up: 3, rows: ['W........W', 'WW..G...WW', '.WG.GG.GW.', '.GGGWGGGG.', '_XYXWXXXX_', '__________', '__________', '__________'] },
  pxshade: { up: 2, side: 1, visor: 1, rows: ['....XX....', '...XXXX...', '..XXXXXX..', '.XXYYXXXX.', 'XXYXXXXXXX', 'XXXXXXXXXX', 'ZXXZ______'] },
  pxshade2: { up: 3, side: 1, visor: 1, rows: ['.....X....', '....XXG...', '...XXXXG..', '..XXXXXX..', '.XXYYXXXG.', 'XXYXXXXXXX', 'XXXXXXXXXX', 'ZXXZ______'] },
  pxwing: { up: 2, rows: ['W.......W.', 'WW.XXXX.WW', 'WWXXYYXXWW', '.XXYXXXXX.', 'XXXXXXXXXX', 'ZGGGGGGWGG', '__________'] },
  pxwing2: { up: 4, rows: ['..GGGGGG..', '..........', 'W.......W.', 'WW.XXXX.WW', 'WWXXYYXXWW', 'WXXYXXXXXW', 'XXXXXXXXXX', 'ZGGGWGGWGG', '__________'] }
});

/* ---------- registration: one entry per design and quality ---------- */
const PX = SHOP.items = {};
function defItem(base, tk, o) {
  o = o || {}; const src = DZ[base]; if (!src) return null; const T = TIER[tk], ep = tk === 'e', id = o.id || 'px_' + base + '_' + tk, dz = tinted(src, o.pal || ''), nm = (o.name || dz.n), nmid = (o.name || dz.nid), full = nm + ' · ' + (ep ? 'Epic' : 'Basic'), q = T.q;
  const it = PX[id] = { id, base, tk, ep, cat: dz.cat, dz, n: nm, nid: nmid, full, price: T.price, tier: T.k, d: o.desc ? [o.desc, o.desc] : dz.d, custom: !!o.id, off: false, st: null };
  if (dz.cat === 'sword') { const st = dz.st[tk], f = lvSc(2.2, ep ? 24 : 16, st.atk, ep ? 1.25 : 1.1), sw = { n: full, leg: 1, w: 1, blade: dz.blade, edge: dz.edge, d: '' }; if (dz.elem) sw.elem = dz.elem; if (dz.arc) sw.arc = dz.arc; if (st.crit) sw.crit = st.crit;
    Object.defineProperty(sw, 'atk', { get: f, enumerable: true, configurable: true }); SWORDS[id] = sw; const s2 = Object.assign({}, st); delete s2.crit; delete s2.atk; Object.defineProperty(s2, 'atk', { get: f, enumerable: true, configurable: true });
    X.G_('sword', id, full, 9, q, s2, { rb: 1, bian: 1, px: 1 }); if (dz.wk) WK[id] = dz.wk; it.st = st; reg('sw.' + id, full, nmid + ' · ' + (ep ? 'Epic' : 'Basic')); reg('sw.' + id + '.d', dz.d[0] + ' Grows with your level.', dz.d[1] + ' Tumbuh mengikuti level.'); }
  else if (dz.cat === 'armor') { const st = dz.st[tk], f = lvSc(1.5, ep ? 16 : 10, st.def, ep ? 1.25 : 1.1), ar = { n: full, leg: 1, w: 1, col: dz.col, col2: dz.col2, d: '' }; Object.defineProperty(ar, 'def', { get: f, enumerable: true, configurable: true }); ARMORS[id] = ar;
    const s2 = Object.assign({}, st); delete s2.def; Object.defineProperty(s2, 'def', { get: f, enumerable: true, configurable: true }); X.G_('armor', id, full, 9, q, s2, { rb: 1, bian: 1, px: 1 });
    const Dd = Object.assign({}, dz.D); if (!ep) delete Dd.cape; ARMD[id] = Dd; it.st = st; reg('ar.' + id, full, nmid + ' · ' + (ep ? 'Epic' : 'Basic')); reg('ar.' + id + '.d', dz.d[0] + ' Grows with your level.', dz.d[1] + ' Tumbuh mengikuti level.'); }
  else if (dz.cat === 'helm') { const st = dz.st[tk]; X.G_('helm', id, full, 9, q, Object.assign({}, st), { rb: 1, bian: 1, px: 1 }); const hs = dz.hs.slice(); if (ep && X.HSTY[hs[0] + '2']) hs[0] += '2'; X.HELMV[id] = hs; it.st = st; }
  else if (dz.cat === 'pet') { const P = { n: full, t: ep ? 3 : 2, sh: dz.sh, col: dz.col, sk: dz.sk, px: id };
    Object.defineProperty(X.PET, id, { value: P, enumerable: false, configurable: true, writable: true });   /* hidden from egg hatching: it can only be bought */
    it.bonus = dz.bonus[tk]; it.st = { pet: 1 }; }
  return it; }
for (const b in DZ) { defItem(b, 'b'); defItem(b, 'e'); }
SHOP.DZ = DZ; SHOP.TIER = TIER; SHOP.CATS = CATS; SHOP.PALS = PALS; SHOP.defItem = defItem; SHOP.rupiah = rupiah;
SHOP.isPX = id => !!PX[id];
SHOP.statLine = function (it) { if (it.cat === 'pet') { const P = X.PET[it.id], base = [.03, .05, .08, .12, .17, .25][P.t]; return TR('Attack and health', 'Serangan dan darah') + ' +' + Math.round((base + it.bonus) * 100) + '% · ' + TR(...PSKT[P.sk]); }
  const st = Object.assign({}, it.st); return X.statText(st) + (it.cat === 'sword' || it.cat === 'armor' ? ' · ' + TR('max, grows with level', 'maksimum, tumbuh mengikuti level') : ''); };
const PSKT = { bite: ['Bites the nearest enemy', 'Menggigit musuh terdekat'], heal: ['Heals you over time', 'Memulihkan darahmu berkala'], ice: ['Frost breath: damages and chills', 'Napas es: melukai dan membekukan'], bolt: ['Lightning strike that chains', 'Sambaran petir berantai'], fire: ['Fire breath: damages and burns', 'Napas api: melukai dan membakar'] };
const STYLE = { fang: ['Bleeding blade · skill: Dragon Bite', 'Bilah pendarah · skill: Gigitan Naga'], reaper: ['Scythe · skill: Soul Harvest', 'Sabit · skill: Panen Jiwa'], rune: ['Wave blade · skill: Rune Circle', 'Bilah gelombang · skill: Lingkaran Rune'], great: ['Greatsword · skill: Abyss Cleave', 'Pedang besar · skill: Belahan Jurang'], '': ['Classic style · your hero\'s own skills', 'Gaya klasik · jurus asli karaktermu'] };
SHOP.styleLine = it => it.cat === 'sword' ? TR(...STYLE[it.dz.wk || '']) : it.cat === 'armor' ? (it.ep ? TR('Plates, ornament, cape and aura on your hero', 'Pelat, ornamen, jubah dan aura di karaktermu') : TR('Plates and ornament on your hero', 'Pelat dan ornamen di karaktermu')) : it.cat === 'helm' ? (it.ep ? TR('Ornate helm with aura', 'Helm berornamen dengan aura') : TR('Shown on your hero', 'Tampil di karaktermu')) : (it.ep ? TR('Follows you, fights, glows', 'Mengikutimu, bertarung, bercahaya') : TR('Follows you and fights', 'Mengikutimu dan bertarung'));

/* =====================================================================
   PIXEL ART. Every picture is drawn by code from the design above, so a
   palette variant made in the admin panel gets its own picture too.
   ===================================================================== */
const ACACHE = {};
const lite = (c, f) => mul(c, f);
function bolt(p, R, x0, y0, x1, y1, col, col2) { let x = x0, y = y0; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const u = i / n; x = x0 + (x1 - x0) * u + (i && i < n ? (R() - .5) * 3.4 : 0); y = y0 + (y1 - y0) * u + (i && i < n ? (R() - .5) * 1.6 : 0); p.set(x, y, i % 3 === 1 ? col2 : col); } }
function halfBmp(p, rows, C, cx, y0, shadeSide) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = C[r[i]]; if (!c) continue; p.set(cx + i, y0 + j, shadeSide && i > 1 ? lite(c, .9) : c); if (i) p.set(cx - i, y0 + j, shadeSide ? lite(c, 1.1) : c); } }); }
const GUARD = {
  inferno: ['G.......h.', 'G......hh.', 'eGgGGGGh..', 'GGkkGGk...', 'k.........'],
  thunder: ['G.........', 'GgG....g..', 'eGGgGGGg..', 'kGGkGGk...', '.kk..k....'],
  void: ['Gg........', 'eeGgG.....', 'eeGGGgG...', 'GGkkGGGG..', 'k....kGG..', '.......k..'],
  slayer: ['........h.', '.......hh.', 'G.....hhk.', 'eGgGGGhk..', 'eGGGGGk...', 'GkkkGk....'],
  frost: ['G.........', 'eGg.......', 'GGk.......'] };
function swordArt(dz, ep, key) {
  const W = 40, Hh = 72, p = new PB(W, Hh), cx = 20, R = mulberry(1234 + key.length * 77 + key.charCodeAt(3) * 13 + (ep ? 5 : 0));
  const base = H(dz.blade), C = { core: H(dz.core), dk: H(dz.dark), base, lt: mixc(base, H(dz.edge), .5), edge: H(dz.edge), G: H(dz.guard), g: lite(H(dz.guard), 1.6), k: lite(H(dz.guard), .55), e: H(dz.gem), h: lite(H(dz.guard), 1.25), w: H('#ffffff') }, fx = H(dz.glow), fx2 = mixc(fx, H('#ffffff'), .6);
  const b = key.split('_')[1], fxp = [];
  if (b === 'frost') {                                    /* a scythe: shaft, crescent, ice */
    const sx = cx + 5; for (let y = 10; y < 66; y++) { p.set(sx, y, y % 7 < 2 ? C.g : C.G); p.set(sx + 1, y, C.k); } p.rect(sx - 1, 64, 4, 2, C.G); p.set(sx, 67, C.e); p.set(sx + 1, 67, C.e); p.set(sx, 68, C.e);
    const ccx = cx - 4, ccy = 22, rx = ep ? 15 : 13, ry = ep ? 14 : 12;
    for (let i = 0; i <= 90; i++) { const t = i / 90, a = (-.14 - t * 1.06) * Math.PI, ox = ccx + Math.cos(a) * rx, oy = ccy + Math.sin(a) * ry, th = 1 + (ep ? 7 : 6) * Math.pow(1 - t, .8), ix = Math.cos(a), iy = Math.sin(a);
      for (let k = 0; k < th; k++) { const u = k / th; p.set(ox - ix * k, oy - iy * k, k === 0 ? C.edge : u < .3 ? C.lt : u < .7 ? C.base : C.dk); } }
    for (let i = 0; i < 14; i++) { const t = i / 14, a = (-.2 - t * .9) * Math.PI; p.set(ccx + Math.cos(a) * (rx - 3), ccy + Math.sin(a) * (ry - 3), C.core); }
    halfBmp(p, GUARD.frost, C, sx, 9, 0); p.set(sx, 8, C.e);
    for (let i = 0; i < (ep ? 5 : 2); i++) { const a = (-.25 - i * .2) * Math.PI, x = ccx + Math.cos(a) * (rx + 2), y = ccy + Math.sin(a) * (ry + 2); p.line(x, y, x + Math.cos(a) * (2 + i % 2 * 2), y + Math.sin(a) * (2 + i % 2 * 2), C.edge, 1); }
    for (let i = 0; i < (ep ? 16 : 6); i++) fxp.push([4 + R() * 30, 4 + R() * 44, R() < .5 ? 1 : 2]);
    p.outline(lite(C.dk, .35));
    for (const [x, y, k] of fxp) { p.set(x, y, C.w); if (k > 1) { p.set(x - 1, y, fx2); p.set(x + 1, y, fx2); p.set(x, y - 1, fx2); p.set(x, y + 1, fx2); } }
    return p.toCanvas(); }
  const y0 = ep ? 4 : 7, y1 = 44, hw0 = { inferno: 3, thunder: 2, void: 5, slayer: 4 }[b] + (ep ? 1 : 0), tipN = { inferno: 9, thunder: 7, void: 6, slayer: 11 }[b];
  for (let y = y0; y <= y1; y++) { const tt = y - y0; let w = tt < tipN ? Math.max(0, Math.round(hw0 * (tt + .5) / tipN)) : hw0, o = 0, l, r;
    if (b === 'inferno') o = Math.round(Math.sin(y * .55) * 1.3);
    if (b === 'thunder') { o = [0, 1, 2, 1, 0, -1, -2, -1][Math.floor(y / 4) % 8]; if (y > 34) w = hw0 + 1; }
    l = -w; r = w;
    if (b === 'void') { l = -hw0; r = tt < tipN + 4 ? Math.min(hw0, Math.round(-hw0 + tt * 1.15)) : hw0; if (r < l) continue; if (y % 9 === 4) r -= 1; if (y % 11 === 7) l += 1; }
    if (b === 'slayer' && y > y1 - 12 && y % 3 === 0) { l -= 1; r += 1; }
    for (let dx = l; dx <= r; dx++) { const u = (dx - l) / Math.max(1, r - l); let c = u < .12 ? C.edge : u < .38 ? C.lt : u < .72 ? C.base : C.dk; if (dx === r && r - l > 2) c = lite(C.dk, .8);
      if (b === 'void') { const crack = Math.round(Math.sin(y * .9) * 1.2 + Math.sin(y * .37) * 1.1); if (dx === crack) c = C.core; else if (Math.abs(dx - crack) === 1 && y % 3 === 0) c = fx; }
      else if (dx === Math.round((l + r) / 2) && r - l >= 3) c = b === 'slayer' ? (ep && y % 4 < 2 ? C.w : C.core) : b === 'thunder' ? C.core : (y % 2 ? C.core : C.edge);
      p.set(cx + o + dx, y, c); } }
  if (b === 'void') { for (const [x, y, s] of ep ? [[7, 3, 2], [5, 8, 1], [9, 12, 2], [-8, 1, 1], [-7, -2, 2]] : [[7, 4, 2], [8, 10, 1]]) { p.rect(cx + x, y0 + y, s, s + 1, C.base); p.set(cx + x, y0 + y, C.edge); } }
  halfBmp(p, GUARD[b], C, cx, y1 + 1 - (b === 'slayer' ? 2 : 0), 0);
  const gy = y1 + 1 + GUARD[b].length - (b === 'slayer' ? 2 : 0), gl = 11, grip = H(dz.grip);
  for (let y = gy; y < gy + gl; y++) { const band = (y - gy) % 3 === 2; p.set(cx - 1, y, band ? C.g : lite(grip, 1.5)); p.set(cx, y, band ? C.G : grip); p.set(cx + 1, y, band ? C.k : lite(grip, .7)); }
  p.rect(cx - 2, gy + gl, 5, 2, C.G); p.set(cx - 2, gy + gl, C.g); p.rect(cx - 1, gy + gl + 2, 3, 2, C.G); p.set(cx, gy + gl + 1, C.e); p.set(cx, gy + gl + 2, C.e); p.set(cx, gy + gl + 4, C.k);
  if (ep) { p.set(cx - 1, y1 + 2, C.w); p.set(cx + 4, y1 + 3, C.e); p.set(cx - 4, y1 + 3, C.e); }
  p.outline(lite(C.dk, .3));
  /* energy drawn over the outline so it reads as light, not as metal */
  const n = ep ? 3 : 1;
  if (b === 'inferno') { for (let i = 0; i < (ep ? 34 : 14); i++) { const y = y0 + R() * (y1 - y0), s = R() < .5 ? -1 : 1, x = cx + Math.round(Math.sin(y * .55) * 1.3) + s * (hw0 + 1 + R() * (ep ? 4 : 2)); p.set(x, y, R() < .5 ? fx : fx2); if (R() < .5) p.set(x, y - 1, H('#ffe27a')); if (ep && R() < .3) p.set(x + s, y - 2, H('#fff6c0')); } }
  if (b === 'thunder') { for (let i = 0; i < n * 2 + 1; i++) { const ya = y0 + 4 + R() * 26, s = i % 2 ? 1 : -1; bolt(p, R, cx + s * 2, ya, cx + s * (7 + R() * 6), ya + 5 + R() * 9, H('#8ad4ff'), C.w); } if (ep) bolt(p, R, cx - 1, y0 - 2, cx + 3, y0 + 9, C.w, H('#8ad4ff')); }
  if (b === 'void') { for (let i = 0; i < (ep ? 16 : 6); i++) { const x = cx + (R() - .5) * 30, y = y0 + R() * 42; p.set(x, y, R() < .5 ? fx : H('#ff5ab0')); if (ep && R() < .4) { p.set(x + 1, y, fx2); p.set(x, y + 1, fx2); } } }
  if (b === 'slayer') { for (let i = 0; i < (ep ? 14 : 4); i++) { const x = cx + (R() - .5) * 22, y = y0 + R() * 40; p.set(x, y, H('#ffe27a')); if (ep && R() < .5) p.set(x, y - 1, H('#ff8a30')); } if (ep) { p.set(cx, y0 - 2, C.w); p.set(cx - 1, y0 - 1, fx2); p.set(cx + 1, y0 - 1, fx2); } }
  return p.toCanvas(); }
const ARM_BASE = ['...............', '....tt.........', '...ttat........', '..ttaaat.......', 'ttaaaaaat......', 'aaaaaaaaat.....', 'aaaaaaaaaa.....', 'baaaaaaaaa.....', 'baaaaaaaaa.....', 'baaaaaaaac.....', 'baaaaaaaac.....', 'baaaaaaac......', 'baaaaaaac......', 'cccccccc.......', 'baaaaaac.......', 'baaaaaac.......', 'ccccccc........', 'baaaaac........', 'baaaaac........', 'tttttttt.......', 'gttttttt.......', 'aaaaaaaaa......', 'baaaacaaaa.....', 'baaaacaaaa.....', 'baaaac.aaac....', '.aaac...aac....', '..cc.....c.....'];
const ARM_PA = {
  royal: [2, ['........ttttt..', '.......tbaaaat.', '.......taaaaact', '.......taabaact', '.......taaaaact', '........ccccct.', '.........ttt...']],
  shadow: [1, ['............t..', '...........ta..', '.........ttaa.t', '........taaaata', '.......taaaaaac', '.......taaaaac.', '........ccaac..', '..........cc...']],
  dscale: [1, ['.............h.', '............hh.', '........aaahh..', '.......abaaah..', '.......aaabaac.', '.......abaaaac.', '.......aaabac..', '........cccc...']],
  celest: [0, ['...........w..w', '..........ww.ww', '.........wwwwww', '........twwwww.', '.......tawwww..', '.......taaaw...', '.......taaac...', '........ccc....']],
  infernal: [0, ['..........f...f', '.........ff..ff', '.........fa.ff.', '........faaaff.', '.......faaaaaf.', '.......aagaaac.', '.......aaaaac..', '........cccc...']] };
const ARM_EM = { royal: [8, ['t.t...', 'ttt...', 'gtt...']], shadow: [8, ['g.....', 'tt....', 'g.....']], dscale: [9, ['g.....', 'tt....']], celest: [7, ['w.....', 'ww....', 'gww...', 'ww....', 'w.....']], infernal: [8, ['tt....', 'gkt...', 'tt....']] };
function armorArt(dz, ep, key) { const W = 40, Hh = 40, p = new PB(W, Hh), cx = 20, y0 = 7, b = key.split('_')[1], R = mulberry(99 + key.length * 31 + (ep ? 3 : 0)), a = H(dz.col);
  const C = { a, b: lite(a, 1.3), c: lite(a, .62), t: H(dz.trim), g: H(dz.gem), k: H('#120a14'), w: H('#ffffff'), h: H(dz.horn || '#f0e3c2'), f: H(dz.glow), d: H(dz.cloth) }, fx = H(dz.glow);
  if (ep) { for (let y = 3; y < 30; y++) { const w = 12 + Math.min(4, y / 5) | 0; for (const s of [-1, 1]) for (let i = 8; i <= w; i++) p.set(cx + s * i, y0 + y, (i + y) % 5 === 0 ? lite(C.d, .7) : i === w ? lite(C.d, 1.35) : C.d); } }
  halfBmp(p, ARM_BASE, C, cx, y0, 1);
  if (b === 'dscale') for (let y = 5; y < 19; y++) for (let x = -8; x <= 8; x++) { if (!p.get(cx + x, y0 + y)) continue; const k = (x + (y % 4 < 2 ? 0 : 2) + 40) % 4; if (y % 2 === 0 && k === 0) p.set(cx + x, y0 + y, C.c); else if (y % 2 === 1 && k === 2) p.set(cx + x, y0 + y, C.b); }
  if (b === 'infernal') for (let i = 0; i < (ep ? 7 : 4); i++) { let x = cx + (R() - .5) * 14, y = y0 + 6 + R() * 6; for (let k = 0; k < 6; k++) { if (p.get(x, y)) p.set(x, y, k % 2 ? C.f : H('#ffd060')); x += R() < .5 ? -1 : 1; y += 1; } }
  if (b === 'shadow') { p.line(cx - 7, y0 + 5, cx + 5, y0 + 18, C.t, 1); p.line(cx + 7, y0 + 5, cx - 5, y0 + 18, lite(C.t, .7), 1); }
  if (b === 'royal') for (let y = 21; y < 27; y++) { p.set(cx, y0 + y, C.d); p.set(cx - 1, y0 + y, C.d); p.set(cx + 1, y0 + y, lite(C.d, .8)); }
  const pa = ARM_PA[b], em = ARM_EM[b]; halfBmp(p, pa[1], C, cx, y0 + pa[0], 1); halfBmp(p, em[1], C, cx, y0 + em[0], 0);
  if (ep) { for (let y = 5; y < 13; y++) for (const s of [-1, 1]) { const x = cx + s * 8; if (p.get(x, y0 + y) && !p.get(x + s * 2, y0 + y)) p.set(x, y0 + y, C.t); } p.set(cx, y0 + 20, C.w); p.set(cx - 1, y0 + 20, C.g); p.set(cx + 1, y0 + 20, C.g); p.set(cx, y0 + 19, C.g); }
  p.outline(lite(a, .22));
  for (let i = 0; i < (ep ? 10 : 2); i++) { const x = cx + (R() - .5) * 34, y = 3 + R() * 30; if (!p.get(x, y)) { p.set(x, y, R() < .5 ? fx : C.w); if (ep && R() < .4) p.set(x, y - 1, lite(fx, 1.3)); } }
  return p.toCanvas(); }
const HELM_BMP = {
  knight: ['d............', 'dd...........', 'ddd..........', 'ddd..........', 'tdd..........', 'taaaaa.......', 'taaaaaaa.....', 'tbaaaaaaa....', 'tbaaaaaaac...', 'tbaaaaaaac...', 'ttttttttttc..', 'tkkkkkkkaac..', 'taaaaaaaaac..', 'taakaakaaac..', 'taaaaaaaaac..', 'taakaakaac...', 'taaaaaaaac...', 'taaaaaaac....', '.taaaaac.....', '..tttcc......'],
  dcrown: ['.............', 't....t.......', 't....t...h...', 'tt..tt..hh...', 'gt..tt.hh....', 'tttttthh.....', 'tgttgtthc....', 'tttttttc.....', 'cccccccc.....', 'aaaaaaa......', 'abaabaac.....', 'aaaaaaac.....', '.cccccc......'],
  shadowh: ['a............', 'aa...........', 'aaa..........', 'baaa.........', 'baaaa........', 'baaaaaa......', 'baaaaaaa.....', 'baaaaaaac....', 'taaaaaaaac...', 'tkkkkaaaac...', 'tkwwkkaaac...', 'tkkkkkaaac...', 'takkkaaaac...', 'taaaaaaac....', 'ttaaaaac.....', '.ttaaac......', '..ttcc.......'],
  celesth: ['wwwww........', '....ww.......', '.............', 'aaaa........d', 'aaaaaa.....dd', 'baaaaaa...ddd', 'baaaaaaa.dddd', 'baaaaaaadddd.', 'ttttttttddd..', 'gtaaaaatdd...', 'tkkkkaaat....', 'tkkkkkaac....', 'takkkaaac....', 'taaaaaac.....', '.taaaac......', '..ttcc.......'] };
function helmArt(dz, ep, key) { const W = 34, Hh = 30, p = new PB(W, Hh), cx = 17, b = key.split('_')[1], rows = HELM_BMP[b], y0 = Math.max(2, (Hh - rows.length) >> 1), R = mulberry(7 + key.length * 19 + (ep ? 11 : 0)), a = H(dz.col);
  const C = { a, b: lite(a, 1.3), c: lite(a, .62), t: H(dz.trim), g: H(dz.gem), k: H('#120a14'), w: b === 'shadowh' ? H(dz.gem) : H('#ffffff'), h: H('#f0e3c2'), d: H(dz.sec) }, fx = H(dz.glow);
  halfBmp(p, rows, C, cx, y0, 1);
  if (ep) { if (b === 'knight') { for (let y = 0; y < 6; y++) { p.set(cx + 3 + (y >> 1), y0 + y, C.d); p.set(cx + 4 + (y >> 1), y0 + y + 1, lite(C.d, .75)); } p.set(cx, y0 + 12, C.g); p.set(cx, y0 + 14, C.g); }
    if (b === 'dcrown') { for (const s of [-1, 1]) { p.set(cx + s * 9, y0 + 1, C.h); p.set(cx + s * 10, y0, C.h); p.set(cx + s * 3, y0 + 6, C.g); } p.set(cx, y0, C.g); p.set(cx, y0 + 3, C.w); }
    if (b === 'shadowh') { for (const s of [-1, 1]) { p.line(cx + s * 9, y0 + 9, cx + s * 12, y0 + 4, C.t, 1); p.set(cx + s * 12, y0 + 3, C.w); } p.set(cx, y0 + 6, C.g); }
    if (b === 'celesth') { for (const s of [-1, 1]) { p.line(cx + s * 12, y0 + 3, cx + s * 14, y0 - 1, C.d, 1); p.line(cx + s * 11, y0 + 4, cx + s * 15, y0 + 2, C.d, 1); } for (let x = -6; x <= 6; x++) if (Math.abs(x) > 4) p.set(cx + x, y0 + 1, C.w); p.set(cx, y0 + 9, C.w); } }
  p.outline(lite(a, .22));
  for (let i = 0; i < (ep ? 8 : 2); i++) { const x = cx + (R() - .5) * 30, y = 1 + R() * 26; if (!p.get(x, y)) p.set(x, y, R() < .5 ? fx : H('#ffffff')); }
  return p.toCanvas(); }
const PET_BMP = {
  baby: [['..................', '............h..h..', '...dd......aaaaa..', '..dddd....aaaaaaa.', '.dddddd...awkaawk.', '.ddcddd...aaaaaaab', '...cdd..aaaaaabbb.', '......aaaaaaaa....', 'c....aaaabbbaaa...', 'cc..aaaabbbbbaa...', '.caaaaaabbbbbaa...', '..aaaaa.bbbb.aa...', '...aa........aa...', '...gg........gg...'],
    ['..................', '............h..h..', '...........aaaaa..', '..........aaaaaaa.', '..........awkaawk.', '..ddd.....aaaaaaab', '.ddddd..aaaaaabbb.', '.dddcddaaaaaaa....', 'c.ddcdaaabbbaaa...', 'cc..caaabbbbbaa...', '.caaaaaabbbbbaa...', '..aaaaa.bbbb.aa...', '...aa........aa...', '...gg........gg...']],
  wolf: [['....................', '..............a..a..', '..............aa.aa.', 'c............aaaaaa.', 'cc..........daawkaab', '.cc.ddaaaaaadaaaaabb', '..cdddaaaaaaddaaa.h.', '...ddaaaaaaaaaaa....', '...aaaabbbbbaaa.....', '...aa.aa...aa.aa....', '...aa.aa...aa.aa....', '...cc.cc...cc.cc....'],
    ['....................', '..............a..a..', '..............aa.aa.', '.c...........aaaaaa.', 'cc..........daawkaab', '.cc.ddaaaaaadaaaaabb', '..cdddaaaaaaddaaa.h.', '...ddaaaaaaaaaaa....', '...aaaabbbbbaaa.....', '..aa...aa.aa...aa...', '.aa....aa.aa....aa..', '.cc....cc.cc....cc..']],
  bird: [['...........f......', '..dd.......ff.....', '.dddd.....aaaa....', 'dddddd...aawkah...', 'ddbdddd..aaaaahh..', '.dbbddd.aaaaaa....', '..dbbdddaabbaa....', '...ddddaabbbaa....', '....f.aaabbaa.....', '...ff..aaaaa......', '..ff....a..a......', '.ff.....g..g......', 'ff................'],
    ['...........f......', '...........ff.....', '..........aaaa....', '.........aawkah...', '.........aaaaahh..', '........aaaaaa....', '..dddddaaabbaa....', '.ddbbddaabbbaa....', 'ddbbddfaaabbaa....', 'dddd.ff.aaaaa.....', '.d..ff..a..a......', '...ff...g..g......', '..ff..............']],
  drake: [['......dd..............', '.....dddd.........h.h.', '....dddddd.......haaa.', '...dddddddd.....aaaaaa', '..ddddcddddd...aawkaab', '.....ddcddd...aaaaabbb', 'c......daaaaaaaaaa.h..', 'cc....aaaaaaaaaaa.....', '.cc..aaaaabbbbbaa.....', '..ccaaaaabbbbbbaa.....', '...caaaa.bbbbb.aa.....', '....aaa........aa.....', '....aa.........aa.....', '....gg.........gg.....'],
    ['......................', '..................h.h.', '.................haaa.', '................aaaaaa', '...............aawkaab', '.....dddd.....aaaaabbb', 'c...dddddaaaaaaaaa.h..', 'cc.ddddddaaaaaaaa.....', '.ccddcdddabbbbbaa.....', '..cddcddabbbbbbaa.....', '...cdd.a.bbbbb.aa.....', '....aaa........aa.....', '....aa.........aa.....', '....gg.........gg.....']] };
function petArt(dz, ep, key) { const fr = PET_BMP[dz.spr], out = [], b = key.split('_')[1], A = H(dz.col);
  const pal = { a: mat(dz.col), b: mat(dz.col2), c: mat(hx6(mul(A, .6))), d: mat(dz.wing), h: H(dz.horn), g: H(dz.horn), w: H('#ffffff'), k: OUTL, f: mat(hx6(mixc(H(dz.wing), H('#ffe27a'), .5))) };
  for (let f = 0; f < 2; f++) { const rows = fr[f], w = rows[0].length, p = new PB(w + 6, rows.length + 6); p.bmp(rows, pal, 3, 4);
    if (b === 'fdragon') for (const [x, y] of [[9, 5], [11, 5], [13, 5], [7, 6]]) p.set(3 + x, 4 + y + (f ? 0 : 0), pal.w);
    if (b === 'tdragon') for (const [x, y] of [[8, 7], [10, 8], [12, 7], [14, 8]]) if (p.get(3 + x, 4 + y)) p.set(3 + x, 4 + y, pal.d);
    if (b === 'swolf') { p.set(3 + 17, 4 + 4, H(dz.wing)); for (const [x, y] of [[5, 5], [8, 5], [11, 5]]) if (p.get(3 + x, 4 + y) && ep) p.set(3 + x, 4 + y - 1, H(dz.wing)); }
    if (ep) { if (dz.spr === 'drake' || dz.spr === 'baby') { const hx = dz.spr === 'drake' ? 19 : 14, hy = dz.spr === 'drake' ? 0 : 0; p.set(3 + hx, 4 + hy + 1, pal.h); p.set(3 + hx - 1, 4 + hy, pal.h); for (let i = 0; i < 3; i++) p.set(3 + 8 + i * 2, 4 + (dz.spr === 'drake' ? 6 : 7) - (f ? 0 : 1) + (dz.spr === 'drake' ? 0 : 0), pal.h); }
      if (dz.spr === 'bird') { p.set(3 + 11, 3, pal.f); p.set(3 + 12, 2, H('#ffe27a')); p.set(3 + 0, 4 + 12 - f, H('#ffe27a')); }
      if (dz.spr === 'wolf') { p.set(3 + 18, 4 + 6, pal.w); p.set(3 + 0, 4 + 2, H(dz.wing)); } }
    p.shade(); p.outline(OUTL); out.push(p.toCanvas()); }
  return out; }
/* picture record: { frames:[canvas], w, h } at 1x; the page scales it up with crisp pixels */
SHOP.art = function (id) { const it = PX[id]; if (!it) return null; if (ACACHE[id]) return ACACHE[id]; let fr;
  try { fr = it.cat === 'sword' ? [swordArt(it.dz, it.ep, 'px_' + it.base)] : it.cat === 'armor' ? [armorArt(it.dz, it.ep, 'px_' + it.base)] : it.cat === 'helm' ? [helmArt(it.dz, it.ep, 'px_' + it.base)] : petArt(it.dz, it.ep, 'px_' + it.base); }
  catch (e) { console.error('[SHOP] art', id, e); const c = mkCanvas(16, 16); fr = [c]; }
  return ACACHE[id] = { frames: fr, w: fr[0].width, h: fr[0].height }; };
/* one image for the page: frames side by side, soft light behind, drawn at `sc` screen pixels per art pixel */
SHOP.artURL = function (id, sc) { sc = sc || 3; const key = id + '@' + sc, it = PX[id]; if (ACACHE[key]) return ACACHE[key]; const A = SHOP.art(id); if (!A) return '';
  const pad = 6 * sc, fw = A.w * sc + pad * 2, fh = A.h * sc + pad * 2, cv = mkCanvas(fw * A.frames.length, fh), x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  A.frames.forEach((f, i) => { const ox = i * fw + pad; x.save(); x.shadowColor = it.dz.glow; x.shadowBlur = (it.ep ? 5 : 2.5) * sc; x.globalAlpha = it.ep ? 1 : .8; x.drawImage(f, ox, pad, A.w * sc, A.h * sc); if (it.ep) { x.shadowBlur = 2 * sc; x.drawImage(f, ox, pad, A.w * sc, A.h * sc); } x.restore(); x.drawImage(f, ox, pad, A.w * sc, A.h * sc); });
  return ACACHE[key] = { url: cv.toDataURL(), w: fw, h: fh, n: A.frames.length }; };
SHOP.artHTML = function (id, sc, cls) { const a = SHOP.artURL(id, sc), it = PX[id]; if (!a) return ''; return `<span class="px-art ${it.ep ? 'ep' : 'bs'} ${cls || ''}" style="--gl:${it.dz.glow}">${it.ep ? '<i class="au"></i><i class="ry"></i>' : ''}<i class="im${a.n > 1 ? ' two' : ''}" style="width:${a.w}px;height:${a.h}px;background-image:url(${a.url})"></i>${it.ep ? '<i class="sp s1"></i><i class="sp s2"></i><i class="sp s3"></i>' : ''}</span>`; };

/* pets use their own sprites in the game and in the pet list */
function petSprites() { for (const id in PX) { const it = PX[id]; if (it.cat !== 'pet') continue; try { X.SPRC['pet_' + id] = SHOP.art(id).frames; } catch (e) {} } }
petSprites();
{ const wi0 = IDEF.wi; IDEF.wi = function (p, a) { const m = /^p:(px_.+)$/.exec(a), it = m && PX[m[1]]; if (!it) return wi0.apply(this, arguments); try { const f = SHOP.art(it.id).frames[0], x = f.getContext('2d'), w = Math.min(f.width, 16), d = x.getImageData((f.width - w) >> 1, Math.max(0, (f.height - 16) >> 1), w, Math.min(16, f.height)).data, hh = Math.min(16, f.height);
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; if (d[k + 3] > 8) p.set(i + ((16 - w) >> 1), j + ((16 - hh) >> 1), (0xff000000 | d[k + 2] << 16 | d[k + 1] << 8 | d[k]) >>> 0); } } catch (e) { wi0.call(this, p, 'x:gem'); } }; }

/* =====================================================================
   ON THE HERO: colours of the blade in the hand, aura, light and particles.
   ===================================================================== */
function dressPX(ch, R, e) { const it = PX[e.sword];
  if (it && it.cat === 'sword') { const d = it.dz, col = { blade: H(d.blade), edge: H(d.edge), gem: H(d.gem), guard: H(d.guard), pommel: H(d.gem), grip: H(d.grip), rune: H(d.glow), tooth: H(d.edge), fuller: H(d.dark), wing: H(d.edge) };
    for (const k of ['w1', 'w2']) { const w = R[k]; if (!w) continue; const o = Object.assign({}, w); for (const c in col) if (o[c] != null || c === 'blade' || c === 'edge') o[c] = col[c];
      if (!d.wk && o.kind === 'sword') { o.len = Math.max(o.len, it.ep ? 20 : 18); o.wide = Math.max(o.wide, it.ep ? 3 : 2); o.gw = 4; } else if (it.ep && o.len) o.len += 1; R[k] = o; } } }
{ const d0 = MWU.dress; MWU.dress = function (ch, R, e) { R = d0.call(this, ch, R, e); try { dressPX(ch, R, e); } catch (er) { console.error('[SHOP] dress', er); } return R; }; }
const RSET = { fire: 'fire', ice: 'ice', gold: 'white', dark: 'dark' };
const FXP = { fire: 'fire', ice: 'ice', gold: 'gold', dark: 'dark' };
function wornPX(p) { const out = []; if (!p || !p.s) return out; for (const id of [p.s.swId, p.s.arId]) if (PX[id]) out.push(PX[id]); try { if (X.extras(p.ch)) { const h = (X.WS().eq[p.ch] || {}).helm; if (PX[h] && X.owned(h)) out.push(PX[h]); } } catch (e) {} return out; }
SHOP.wornPX = wornPX;
function burst(p, it) { const pc = PC[FXP[it.dz.fx]] || PC.gold; ring(p.x, p.y - 14, RSET[it.dz.fx]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; pt(p.x + Math.cos(a) * 6, p.y - 14 + Math.sin(a) * 6, Math.cos(a) * 1.6, Math.sin(a) * 1.6 - .4, 26, pc, 2, .02, 1); } }
SHOP.flourish = function (id) { const it = PX[id]; if (!it || !it.ep || G.state !== 'play') return; const p = X.me && X.me(); if (p && p.alive) { burst(p, it); AU.sfx('levelup'); } };
{ const wt0 = RB.wpnTick; RB.wpnTick = function (L) { wt0.apply(this, arguments); if (!(SAVE.set.q > 0)) return;
    for (const p of G.players) { if (!p.alive) continue; const w = wornPX(p); if (!w.length) continue;
      if (p._pxIn !== G.lvl) { p._pxIn = G.lvl; const e = w.find(i => i.ep); if (e) burst(p, e); }
      for (const it of w) { const pc = PC[FXP[it.dz.fx]] || PC.gold, every = it.ep ? 5 : 16; if ((G.time + it.id.length * 3) % every) continue;
        if (it.cat === 'sword') pt(p.x + p.face * rnd(5, 17), p.y - rnd(8, 28), rnd(-.2, .2), rnd(-.7, -.2), 18, pc, it.ep ? 2 : 1, -.005, 1);
        else if (it.cat === 'armor') pt(p.x + rnd(-7, 7), p.y - rnd(2, 20), rnd(-.15, .15), rnd(-.6, -.2), 20, pc, 1, -.004, 1);
        else pt(p.x + rnd(-4, 4), p.y - rnd(26, 32), rnd(-.2, .2), rnd(-.5, -.1), 16, pc, 1, -.004, 1); } }
    const pe = MWU.pe, ap = X.activePet && X.activePet(), pi = ap && PX[ap.k]; if (pe && pi && G.time % (pi.ep ? 4 : 14) === 0) pt(pe.x + rnd(-6, 6), pe.y + rnd(-4, 5), rnd(-.2, .2), rnd(-.6, -.1), 16, PC[FXP[pi.dz.fx]] || PC.gold, 1, 0, 1); }; }
{ const wd0 = RB.worldDraw; RB.worldDraw = function (c, L) { wd0.apply(this, arguments); if (!(SAVE.set.q > 0)) return; try {
      const glow = (x, y, col, r, a) => { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
      for (const p of G.players) { if (!p.alive) continue; const e = wornPX(p).filter(i => i.ep); if (!e.length) continue; const k = .16 + Math.sin(G.time * .08) * .05; e.forEach((it, i) => glow(Math.round(p.x + (it.cat === 'sword' ? p.face * 9 : 0)), Math.round(p.y - (it.cat === 'helm' ? 28 : 15)), it.dz.glow, it.cat === 'armor' ? 24 : 17, k)); }
      const pe = MWU.pe, ap = X.activePet && X.activePet(), pi = ap && PX[ap.k]; if (pe && pi && pi.ep) glow(Math.round(pe.x), Math.round(pe.y), pi.dz.glow, 16, .22 + Math.sin(G.time * .1) * .06); } catch (e) {} }; }
/* EPIC blades add their element to every heavy hit and finisher */
{ const ad0 = RB.afterDeal; RB.afterDeal = function (pl, e, a, B, p, dealt) { if (ad0) ad0.apply(this, arguments); try { const it = PX[pl.s && pl.s.swId]; if (!it || !it.ep || !(dealt > 0) || !(SAVE.set.q > 0)) return; const x = p ? p[0] : e.x, y = p ? p[1] : e.y; if (a && (a.fin || a.heavy || pl._rbCrit || a.spc)) { sparks(x, y, 8, FXP[it.dz.fx] || 'gold', 2.4); ring(x, y, RSET[it.dz.fx]); } } catch (er) {} }; }
/* premium pets: their own bonus on top of the tier bonus of the pet system */
{ const cs0 = window.calcStats; window.calcStats = function (ch) { const r = cs0(ch); try { if (!X.inPvpNow()) { const ap = X.activePet(), pi = ap && PX[ap.k]; if (pi && pi.bonus) { r.atk *= 1 + pi.bonus; r.maxHp = Math.round(r.maxHp * (1 + pi.bonus)); } } } catch (e) {} return r; }; }
/* ---------- 91-shop-pay.js ---------- */
/* =====================================================================
   PREMIUM SHOP, part 2: orders, payment status, ownership.

   What decides ownership
     shop_grants/{orderId}   written only by the admin account or by the
                             payment webhook (Cloud Function). Players can
                             read their own, never write. Firestore rules
                             enforce this; the game cannot grant an item.
   What the player may write
     shop_orders/{orderId}   create: own uid, status "pending", the amount
                             must equal the catalogue price (checked by the
                             rules, not by this file).
                             update: pending -> review ("I have paid", with
                             an optional reference number) or -> cancelled.
   Payment is manual through WhatsApp admin (Mega Update, 88-wa.js): the
   order waits until an admin confirms the money arrived. The payment
   gateway and the static-QRIS payment page were removed.
   ===================================================================== */
const OKEY = 'ds_shop_own', CKEY = 'ds_shop_cat';
const fsm = () => CLOUD.m, fdb = () => CLOUD.db;
const dref = (c, id) => fsm().doc(fdb(), c, id), cref = c => fsm().collection(fdb(), c);
const online = () => !!(CLOUD.user && CLOUD.db && CLOUD.m);
const ms = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : v.seconds ? v.seconds * 1000 : +new Date(v) || 0;
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
SHOP.ms = ms; SHOP.online = online;
SHOP.uid = () => (CLOUD.user && CLOUD.user.uid) || '';
SHOP.err = e => { const c = (e && e.code) || ''; return /permission-denied/.test(c) ? TR('The server refused this. If you are the owner: publish the shop rules in Firestore first.', 'Server menolak permintaan ini. Jika kamu pemilik game: pasang dulu aturan toko di Firestore.') : /unavailable|network|offline/.test(c + (e && e.message)) ? TR('No connection. Try again.', 'Tidak ada koneksi. Coba lagi.') : /already-exists/.test(c) ? TR('Already processed.', 'Sudah pernah diproses.') : TR('Failed: ', 'Gagal: ') + (c || (e && e.message) || '?'); };

/* ---------- catalogue: built-in designs + prices / switches / variants kept in Firestore ---------- */
function applyCat(docs) { SHOP.cat = docs || {};
  for (const id in PX) { const it = PX[id]; it.price = TIER[it.tk].price; it.off = false; it.gone = false; }
  for (const id in SHOP.cat) { const d = SHOP.cat[id] || {}; let it = PX[id];
    if (!it && d.base && DZ[d.base] && /^px_x[a-z0-9]{4,10}_[be]$/.test(id)) { it = defItem(d.base, id.slice(-1), { id, name: String(d.name || '').slice(0, 28) || null, desc: String(d.desc || '').slice(0, 140) || null, pal: PALS[d.pal] ? d.pal : '' }); if (it && it.cat === 'pet') try { X.SPRC['pet_' + id] = SHOP.art(id).frames; } catch (e) {} }
    if (!it) continue; if (d.price > 0) it.price = Math.round(d.price); it.off = !!d.off; it.gone = !!d.del; }
  SHOP.list = Object.keys(PX).filter(id => !PX[id].gone); }
SHOP.loadCat = async function () { if (!CLOUD.db || !CLOUD.m) return false;
  try { const m = fsm(), s = await m.getDocs(cref('shop_items')), docs = {}; s.forEach(d => { docs[d.id] = d.data(); }); let cfg = {}; try { const c = await m.getDoc(dref('shop_config', 'main')); if (c.exists()) cfg = c.data(); } catch (e) {}
    SHOP.cfg = cfg; lsSet(CKEY, { docs, cfg, t: Date.now() }); applyCat(docs); SHOP.catErr = ''; SHOP.ready = true; return true; }
  catch (e) { SHOP.catErr = SHOP.err(e); console.warn('[SHOP] catalogue', e); return false; } };
{ const c = lsGet(CKEY); SHOP.cfg = (c && c.cfg) || {}; applyCat((c && c.docs) || {}); }
SHOP.ttl = () => Math.max(5, Math.min(120, +SHOP.cfg.ttl || 30)) * 60000;
SHOP.mode = () => 'wa';   /* the payment gateway was removed: every purchase is a manual WhatsApp order */

/* ---------- ownership -> inventory ---------- */
function shopSave() { if (!SAVE.shop || typeof SAVE.shop !== 'object') SAVE.shop = { stash: {} }; if (!SAVE.shop.stash) SAVE.shop.stash = {}; return SAVE.shop; }
function applyOwned(quiet) { const own = SHOP.own, w = X.WS(), S = shopSave(); let ch = false;
  /* the old inventory lists every sword and armor in the tables: premium ones appear there only once they are owned */
  for (const id in PX) { const it = PX[id], T = it.cat === 'sword' ? SWORDS : it.cat === 'armor' ? ARMORS : null; if (T && T[id]) Object.defineProperty(T, id, { value: T[id], enumerable: !!own[id], configurable: true, writable: true }); }
  for (const id in PX) { const it = PX[id], has = !!own[id];
    if (it.cat === 'sword' || it.cat === 'armor') { const arr = it.cat === 'sword' ? SAVE.swords : SAVE.armors, i = arr.indexOf(id);
      if (has && i < 0) { arr.push(id); ch = true; } else if (!has && i >= 0) { arr.splice(i, 1); ch = true; }
      if (!has) for (const c of ['sam', 'sya']) if (SAVE.eq[c] && SAVE.eq[c][it.cat] === id) { SAVE.eq[c][it.cat] = it.cat === 'sword' ? 'iron' : 'cloth'; ch = true; } }
    else if (it.cat === 'helm') { if (has && !w.gear[id]) { w.gear[id] = 1; ch = true; } else if (!has && w.gear[id]) { delete w.gear[id]; ch = true; }
      if (!has) for (const c of ['sam', 'sya']) if (w.eq[c] && w.eq[c].helm === id) { delete w.eq[c].helm; ch = true; } }
    else if (it.cat === 'pet') { const i = w.pets.findIndex(p => p.k === id);
      if (has && i < 0) { const p = S.stash[id] || { u: w.pid++, k: id, lv: 1, xp: 0, st: 0 }; delete S.stash[id]; w.pets.push(p); ch = true; }
      else if (!has && i >= 0) { const p = w.pets[i]; S.stash[id] = p; w.pets.splice(i, 1); if (w.pet === p.u) { w.pet = 0; MWU.pe = null; } ch = true; } } }
  /* anything with a px_ id that this build does not know stays out of the hands until its definition is back */
  for (const c of ['sam', 'sya']) { const e = SAVE.eq[c] || {}; if (/^px_/.test(e.sword || '') && !SWORDS[e.sword]) { e.sword = 'iron'; ch = true; } if (/^px_/.test(e.armor || '') && !ARMORS[e.armor]) { e.armor = 'cloth'; ch = true; } }
  for (let i = w.pets.length - 1; i >= 0; i--) if (!X.PET[w.pets[i].k]) { if (/^px_/.test(w.pets[i].k)) { S.stash[w.pets[i].k] = w.pets[i]; if (w.pet === w.pets[i].u) w.pet = 0; w.pets.splice(i, 1); ch = true; } }
  if (ch) { try { saveGame(); } catch (e) {} try { X.refreshHeroes(); } catch (e) {} for (const k of ['sam', 'sya']) { try { HKEY[k] = null; bakeHero(k); } catch (e) {} } if (G.players) for (const p of G.players) { try { p.refresh(); } catch (e) {} } }
  return ch; }
SHOP.applyOwned = applyOwned;
SHOP.reOwn = () => { if (SHOP.ownUid) setOwn(SHOP.ownUid, SHOP.rawOwn || {}, false); };
function setOwn(uid, map, announce) { SHOP.rawOwn = map; if (window.FT && FT.adjOwn) map = FT.adjOwn(map); const before = SHOP.own || {}; SHOP.own = map; SHOP.ownUid = uid; lsSet(OKEY, { uid, skus: map, t: Date.now() }); applyOwned();
  if (announce) for (const id in map) if (!before[id] && PX[id]) { const it = PX[id]; UI.note('legend', { t: TR('Purchase complete', 'Pembelian berhasil'), s: it.full + ' · ' + TR('added to your inventory', 'masuk ke inventory'), ic: it.cat === 'sword' ? 'sword:' + id : it.cat === 'armor' ? 'armor:' + id : it.cat === 'pet' ? 'wi:p:' + id : 'wi:g:' + id }); try { AU.sfx('levelup'); } catch (e) {} } }
SHOP.fetchGrants = async function (announce) { if (!online()) return false; const uid = SHOP.uid();
  try { const m = fsm(), s = await m.getDocs(m.query(cref('shop_grants'), m.where('uid', '==', uid))); if (SHOP.uid() !== uid) return false; const map = {}; s.forEach(d => { const g = d.data(); if (g && g.sku && !g.revoked) map[g.sku] = d.id; }); setOwn(uid, map, announce); SHOP.grantErr = ''; return true; }
  catch (e) { SHOP.grantErr = SHOP.err(e); console.warn('[SHOP] grants', e); return false; } };
function listenGrants() { if (SHOP.unG) { try { SHOP.unG(); } catch (e) {} SHOP.unG = null; } if (!online()) return; const uid = SHOP.uid(), m = fsm(); if (!m.onSnapshot) return; let first = true;
  try { SHOP.unG = m.onSnapshot(m.query(cref('shop_grants'), m.where('uid', '==', uid)), s => { if (SHOP.uid() !== uid) return; const map = {}; s.forEach(d => { if (d.metadata && d.metadata.hasPendingWrites) return; const g = d.data(); if (g && g.sku && !g.revoked) map[g.sku] = d.id; }); setOwn(uid, map, !first); first = false; UI.refreshIf('pxshop'); UI.refreshIf('pxitem'); }, e => { SHOP.grantErr = SHOP.err(e); }); } catch (e) { console.warn('[SHOP] listen', e); } }
/* The owner's account (the full ID the owner supplied) is an administrator without any setup in the console.
   The same ID is in firestore.rules, and the rules are what decide: this constant only shows the Admin button.
   More admins: documents in shop_admins, created in the console. */
const OWNER_UID = 'sYuXSJCAIcYncwW8naTcoy7Pw4g1';
SHOP.isOwner = uid => uid === OWNER_UID;
SHOP.onAuth = async function () { const uid = SHOP.uid(), c = lsGet(OKEY);
  if (uid) { if (!c || c.uid !== uid) { SHOP.own = {}; SHOP.ownUid = uid; applyOwned(); } SHOP.admin = SHOP.isOwner(uid); await SHOP.loadCat(); await SHOP.fetchGrants(false); listenGrants();
    if (!SHOP.admin) { try { const a = await fsm().getDoc(dref('shop_admins', uid)); SHOP.admin = SHOP.uid() === uid && a.exists(); } catch (e) { SHOP.admin = false; } }
    UI.refreshIf('pxshop'); UI.refreshIf('title'); }
  else { SHOP.admin = false; if (SHOP.unG) { try { SHOP.unG(); } catch (e) {} SHOP.unG = null; } if (!SHOP.ready) SHOP.loadCat().then(() => UI.refreshIf('pxshop')); } };
/* first paint: what this device last knew, so bought items are there before the network answers and offline */
{ const c = lsGet(OKEY); SHOP.own = (c && c.skus) || {}; SHOP.ownUid = (c && c.uid) || ''; }
{ const ac0 = CLOUD.authChange; CLOUD.authChange = function (u) { const prev = this.user && this.user.uid; const r = ac0.apply(this, arguments); try { if ((u && u.uid) !== prev || !SHOP._auth) { SHOP._auth = 1; SHOP.onAuth(); } } catch (e) { console.warn('[SHOP] auth', e); } return r; };
  /* the cloud save may replace SAVE after sign-in; ownership is applied again on top of it */
  const in0 = CLOUD.install; CLOUD.install = function () { const r = in0.apply(this, arguments); try { applyOwned(); } catch (e) {} return r; }; }
RB.shopBoot = function () { try { applyOwned(); } catch (e) { console.warn('[SHOP] boot', e); } if (CLOUD.user) SHOP.onAuth(); else if (CLOUD.db) SHOP.loadCat(); };

/* ---------- orders ---------- */
const IDC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
SHOP.newId = function () { const d = new Date(), p = n => String(n).padStart(2, '0'), a = new Uint8Array(6); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 6; i++) a[i] = Math.random() * 256; }
  let s = ''; for (let i = 0; i < 6; i++) s += IDC[a[i] % 32]; return 'DS' + p(d.getFullYear() % 100) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + s; };
SHOP.stateOf = function (o) { if (!o) return 'none'; if (o.status === 'pending' && ms(o.expiresAt) && Date.now() > ms(o.expiresAt)) return 'expired'; return o.status; };
SHOP.myOrders = async function () { if (!online()) return []; const uid = SHOP.uid(), m = fsm(), s = await m.getDocs(m.query(cref('shop_orders'), m.where('uid', '==', uid))); const out = []; s.forEach(d => out.push(Object.assign({ id: d.id }, d.data()))); out.sort((a, b) => ms(b.createdAt) - ms(a.createdAt)); SHOP.hist = out; return out; };
SHOP.openFor = sku => (SHOP.hist || []).find(o => o.sku === sku && (SHOP.stateOf(o) === 'pending' || o.status === 'review'));
SHOP.buy = async function (sku) { const it = PX[sku];
  if (!it || it.off || it.gone) throw { message: TR('This item is not on sale.', 'Item ini sedang tidak dijual.') };
  if (!online()) throw { code: 'login', message: TR('Sign in with Google first. Purchases are tied to your account.', 'Login Google dulu. Pembelian terikat ke akunmu.') };
  if (SHOP.own[sku]) throw { message: TR('You already own this.', 'Kamu sudah memiliki item ini.') };
  await SHOP.myOrders(); const open = SHOP.openFor(sku); if (open) return open;
  if (SHOP.hist.filter(o => SHOP.stateOf(o) === 'pending' || o.status === 'review').length >= 3) throw { message: TR('Finish or cancel your 3 open orders first.', 'Selesaikan atau batalkan dulu 3 pesananmu yang masih terbuka.') };
  const m = fsm(), id = SHOP.newId(), u = CLOUD.user, o = { uid: u.uid, name: (window.M7 && M7.uname ? M7.uname(u) : String(u.displayName || 'Player').slice(0, 40)), sku, item: it.nid + ' · ' + (it.ep ? 'Epic' : 'Basic'), tier: it.tier, amount: it.price, status: 'pending', mode: 'wa', createdAt: m.serverTimestamp() };
  await m.setDoc(dref('shop_orders', id), o); const loc = Object.assign({ id }, o, { createdAt: Date.now() }); SHOP.hist.unshift(loc); return loc; };
SHOP.getOrder = async function (id) { const s = await fsm().getDoc(dref('shop_orders', id)); if (!s.exists()) return null; const o = Object.assign({ id }, s.data()), i = (SHOP.hist || []).findIndex(x => x.id === id); if (i >= 0) SHOP.hist[i] = o; return o; };
SHOP.claim = async function (id, ref) { const m = fsm(); ref = String(ref || '').replace(/[^\w\-.,/ ]/g, '').trim().slice(0, 40); await m.updateDoc(dref('shop_orders', id), { status: 'review', payRef: ref, claimedAt: m.serverTimestamp() }); return SHOP.getOrder(id); };
SHOP.cancel = async function (id) { await fsm().updateDoc(dref('shop_orders', id), { status: 'cancelled' }); return SHOP.getOrder(id); };
SHOP.check = async function (id) { let o = await SHOP.getOrder(id); if (o && o.status === 'paid') await SHOP.fetchGrants(true); return o; };
SHOP.watch = function (id, cb) { SHOP.unwatch(); const m = fsm(); if (!online() || !m.onSnapshot) return; try { SHOP.unO = m.onSnapshot(dref('shop_orders', id), s => { if (!s.exists()) return; const o = Object.assign({ id }, s.data()), i = (SHOP.hist || []).findIndex(x => x.id === id); if (i >= 0) SHOP.hist[i] = o; cb(o); }, () => {}); } catch (e) {} };
SHOP.unwatch = function () { if (SHOP.unO) { try { SHOP.unO(); } catch (e) {} SHOP.unO = null; } };

/* ---------- administrator (allowed by the Firestore rules only for accounts listed in shop_admins) ---------- */
SHOP.adminOrders = async function () { const m = fsm(), s = await m.getDocs(m.query(cref('shop_orders'), m.orderBy('createdAt', 'desc'), m.limit(300))); const out = []; s.forEach(d => out.push(Object.assign({ id: d.id }, d.data()))); SHOP.orders = out; return out; };
SHOP.stats = function (L) { const S = { n: L.length, paid: 0, wait: 0, fail: 0, rev: 0, sum: 0 }; for (const o of L) { const st = SHOP.stateOf(o); if (st === 'paid') { S.paid++; S.sum += +o.paidAmount || +o.amount || 0; } else if (st === 'pending' || st === 'review') { S.wait++; if (st === 'review') S.rev++; } else S.fail++; } return S; };
/* one atomic write: the order becomes paid, the grant is created, and the merchant reference is locked so it can never pay for a second order */
SHOP.adminApprove = function (o, got, ref) { if (!(window.M7 && M7.wa)) return Promise.reject({ message: 'WhatsApp orders module missing' }); return M7.wa.approve(Object.assign({ src: 'px' }, o), ref); };
SHOP.adminReject = function (o, why) { if (!(window.M7 && M7.wa)) return Promise.reject({ message: 'WhatsApp orders module missing' }); return M7.wa.reject(Object.assign({ src: 'px' }, o), why); };
SHOP.adminItem = async function (sku, data) { const m = fsm(); await RB.AD.write([{ ref: dref('shop_items', sku), data: Object.assign({ updatedAt: m.serverTimestamp() }, data), merge: true }], 'shop-item', sku, JSON.stringify(data).slice(0, 280)); await SHOP.loadCat(); };
SHOP.adminAdd = async function (v) { if (!DZ[v.base]) throw { message: 'base?' }; const tk = v.tier === 'epic' ? 'e' : 'b', a = new Uint8Array(6); crypto.getRandomValues(a); let s = ''; for (const n of a) s += 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]; const id = 'px_x' + s + '_' + tk, name = String(v.name || '').trim().slice(0, 28);
  if (name.length < 3) throw { message: TR('Give the item a name (3+ letters).', 'Beri nama item (minimal 3 huruf).') }; const price = Math.round(+v.price); if (!(price >= 1000 && price <= 1000000)) throw { message: TR('Price must be Rp1.000 – Rp1.000.000.', 'Harga harus Rp1.000 – Rp1.000.000.') };
  await SHOP.adminItem(id, { base: v.base, pal: PALS[v.pal] ? v.pal : '', name, desc: String(v.desc || '').trim().slice(0, 140), price, tier: TIER[tk].k, off: false }); return id; };
SHOP.adminDel = async function (sku) { const it = PX[sku]; if (!it) return; const sold = (SHOP.orders || []).some(o => o.sku === sku && o.status === 'paid'); if (it.custom && !sold) { await RB.AD.write([{ ref: dref('shop_items', sku), del: true }], 'shop-del', sku, ''); delete PX[sku]; await SHOP.loadCat(); } else await SHOP.adminItem(sku, { off: true, del: true }); };
SHOP.adminCfg = async function (data) { await RB.AD.write([{ ref: dref('shop_config', 'main'), data, merge: true }], 'shop-config', 'main', JSON.stringify(data).slice(0, 280)); await SHOP.loadCat(); };
/* ---------- 92-shop-ui.js ---------- */
/* =====================================================================
   PREMIUM SHOP, part 3: screens.
   pxshop (catalogue) -> pxitem (detail) -> pxpay (WhatsApp checkout, 88-wa.js)
   pxhist (my purchases), pxadmin (administrator dashboard).
   ===================================================================== */
const SU = SHOP.ui = { cat: 'sword', sku: '', order: null, atab: 'sum', afilter: 'rev', busy: false, msg: '' };
const STN_ = { pending: ['WAITING FOR PAYMENT', 'MENUNGGU PEMBAYARAN', 'wait'], review: ['WAITING FOR ADMIN CHECK', 'MENUNGGU VERIFIKASI ADMIN', 'rev'], paid: ['PAYMENT VERIFIED', 'PEMBAYARAN BERHASIL', 'ok'], failed: ['REJECTED', 'DITOLAK', 'bad'], cancelled: ['CANCELLED', 'DIBATALKAN', 'bad'], expired: ['EXPIRED', 'KEDALUWARSA', 'bad'], none: ['-', '-', 'bad'] };
const stChip = st => { const s = STN_[st] || STN_.none; return `<span class="px-st ${s[2]}"><i></i>${TR(s[0], s[1])}</span>`; };
const when = v => { const t = ms(v); if (!t) return '-'; try { return new Date(t).toLocaleString(LANG === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
const artSc = (it, big) => it.cat === 'sword' ? (big ? 3 : 2) : it.cat === 'pet' ? (big ? 6 : 4) : (big ? 4 : 3);
const tierBadge = it => `<i class="px-tier ${it.ep ? 'ep' : 'bs'}">${it.ep ? 'EPIC' : 'BASIC'}</i>`;
const acctLine = () => CLOUD.user ? `<span class="px-acc ok">${esc(CLOUD.name())}</span>` : `<button class="px-acc" data-a="acct">${TR('Sign in to buy', 'Login untuk membeli')}</button>`;
const busy = async (f, okMsg) => { if (SU.busy) return; SU.busy = true; SU.msg = ''; try { await f(); if (okMsg) UI.toast(TR('Shop', 'Toko'), okMsg); } catch (e) { console.warn('[SHOP]', e); SU.msg = e && e.message && !e.code ? e.message : e && e.code === 'login' ? e.message : SHOP.err(e); UI.toast(TR('Shop', 'Toko'), SU.msg); } SU.busy = false; if (inShop()) { try { UI.rerender(); } catch (e) {} } };
const inShop = () => /^px/.test(UI.cur || '');
const val = id => { const e = document.getElementById(id); return e ? e.value : ''; };

UI.S.pxshop = function () { const cat = SU.cat, admin = SHOP.admin; let cards = '';
  const ids = SHOP.list.filter(id => PX[id].cat === cat && (admin || !PX[id].off)); ids.sort((a, b) => (PX[a].custom ? 1 : 0) - (PX[b].custom ? 1 : 0));
  for (const id of ids) { const it = PX[id], own = !!SHOP.own[id];
    cards += `<button class="px-card ${it.ep ? 'ep' : 'bs'} ${own ? 'own' : ''} ${it.off ? 'offs' : ''}" data-a="pxitem:${id}" style="--gl:${it.dz.glow}">${tierBadge(it)}<span class="px-box">${SHOP.artHTML(id, artSc(it, 0))}</span><b>${esc(TR(it.n, it.nid))}</b><small>${own ? TR('OWNED', 'DIMILIKI') : it.off ? TR('not on sale', 'tidak dijual') : rupiah(it.price)}</small></button>`; }
  if (!cards) cards = `<p class="hint">${TR('Nothing here yet.', 'Belum ada item.')}</p>`;
  const note = !CLOUD.configured() ? TR('Online features are not configured in this build.', 'Fitur online belum dikonfigurasi di build ini.') : !CLOUD.user ? TR('Sign in with Google to buy. Items are tied to your account and follow you to any device.', 'Login Google untuk membeli. Item terikat ke akunmu dan ikut ke perangkat mana pun.') : SHOP.catErr || SHOP.grantErr || '';
  return `<div class="panel wide pxs">${hd('gem', TR('PREMIUM SHOP', 'TOKO PREMIUM'), acctLine())}<div class="row px-tabs">${CATS.map(c => `<button class="seg ${cat === c[0] ? 'on' : ''}" data-a="pxshop:${c[0]}">${img(c[3], 'px-ti')}${TR(c[1], c[2])}</button>`).join('')}</div>
  <div class="px-legend"><span><i class="px-tier bs">BASIC</i> ${rupiah(TIER.b.price)} · ${TR('fine detail, good stats, simple effect', 'detail halus, statistik bagus, efek sederhana')}</span><span><i class="px-tier ep">EPIC</i> ${rupiah(TIER.e.price)} · ${TR('exclusive look, aura, particles, stronger', 'tampilan eksklusif, aura, partikel, lebih kuat')}</span></div>
  ${note ? `<p class="hint px-note">${esc(note)}</p>` : ''}<div class="px-grid">${cards}</div>
  <div class="row end">${CLOUD.user ? `<button data-a="pxhist">${TR('My purchases', 'Riwayat pembelian')}</button>` : ''}${admin ? `<button data-a="pxadmin">${TR('Admin', 'Admin')}</button>` : ''}<button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };

UI.S.pxitem = function () { const it = PX[SU.sku]; if (!it) return UI.S.pxshop.call(this); const own = !!SHOP.own[it.id], open = SHOP.openFor(it.id), w = X.WS(); let act = '';
  if (own) { if (it.cat === 'pet') { const p = w.pets.find(q => q.k === it.id), on = p && w.pet === p.u; act = `<button class="${on ? '' : 'pri'}" data-a="pxequip:${it.id}:pet">${on ? TR('Following you', 'Sedang ikut') : TR('Take along', 'Ajak ikut')}</button>`; }
    else for (const ch of ['sam', 'sya']) { const cur = it.cat === 'helm' ? (w.eq[ch] || {}).helm : (SAVE.eq[ch] || {})[it.cat]; act += `<button class="${cur === it.id ? '' : 'pri'}" data-a="pxequip:${it.id}:${ch}"${cur === it.id ? ' disabled' : ''}>${cur === it.id ? ch.toUpperCase() + ' ✔' : TR('Equip on ', 'Pakai di ') + ch.toUpperCase()}</button>`; } }
  else if (open) act = `<button class="pri" data-a="pxpay:${open.id}">${TR('Continue payment', 'Lanjutkan pembayaran')}</button>`;
  else if (it.off) act = `<button disabled>${TR('Not on sale', 'Tidak dijual')}</button>`;
  else act = `<button class="pri px-buy" data-a="pxbuy:${it.id}"${SU.busy ? ' disabled' : ''}>${TR('BUY NOW', 'BELI SEKARANG')} · ${rupiah(it.price)}</button>`;
  const other = PX['px_' + it.base + '_' + (it.ep ? 'b' : 'e')];
  return `<div class="panel wide pxs pxi">${hd(it.cat === 'pet' ? 'dragon' : it.cat === 'helm' ? 'helm' : it.cat, TR('PREMIUM SHOP', 'TOKO PREMIUM'), acctLine())}
  <div class="px-det ${it.ep ? 'ep' : 'bs'}" style="--gl:${it.dz.glow}"><div class="px-show">${SHOP.artHTML(it.id, artSc(it, 1), 'big')}</div>
  <div class="px-info">${tierBadge(it)}<h3>${esc(TR(it.n, it.nid))}</h3><p class="px-rar">${TR('Rarity', 'Rarity')}: <b>${it.ep ? 'EPIC' : 'BASIC'}</b> · ${TR(CATS.find(c => c[0] === it.cat)[1], CATS.find(c => c[0] === it.cat)[2])}</p><p class="px-price">${own ? TR('OWNED', 'DIMILIKI') : rupiah(it.price)}</p><div class="row px-act">${act}</div>
  <p>${esc(TR(it.d[0], it.d[1]))}</p><p class="px-stat">${esc(SHOP.statLine(it))}</p><p class="px-sty">${esc(SHOP.styleLine(it))}</p>${!own && !CLOUD.user ? `<p class="hint">${TR('Sign in with Google first. Purchases are tied to your account.', 'Login Google dulu. Pembelian terikat ke akunmu.')}</p>` : ''}${SU.msg ? `<p class="hint px-err">${esc(SU.msg)}</p>` : ''}</div></div>
  <div class="row end">${other && !other.off && !it.custom ? `<button data-a="pxitem:${other.id}">${TR('See the ', 'Lihat versi ')}${other.ep ? 'EPIC' : 'BASIC'}</button>` : ''}<button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };

UI.S.pxpay = function () { return (window.M7 && M7.wa && UI.S.waorder) ? UI.S.waorder.call(this) : UI.S.pxshop.call(this); };

UI.S.pxhist = function () { const L = SHOP.hist || []; let h = '';
  for (const o of L) { const st = SHOP.stateOf(o), it = PX[o.sku], openable = st === 'pending' || st === 'review' || st === 'expired';
    h += `<li class="px-row"><span class="px-th">${it ? SHOP.artHTML(it.id, it.cat === 'sword' ? 1 : 2, 'th') : ''}</span><div class="tx"><b>${esc(o.item || o.sku)}</b><small><code>${esc(o.id)}</code> · ${when(o.createdAt)} · ${rupiah(o.amount)}</small>${stChip(st)}</div><div class="acts">${openable ? `<button class="pri" data-a="pxpay:${o.id}">${TR('Open', 'Buka')}</button>` : ''}</div></li>`; }
  if (!L.length) h = `<li><div class="tx"><small>${SU.busy ? TR('Loading…', 'Memuat…') : TR('No purchases yet.', 'Belum ada pembelian.')}</small></div></li>`;
  return `<div class="panel wide pxs">${hd('scroll', TR('MY PURCHASES', 'RIWAYAT PEMBELIAN'), acctLine())}<p class="hint">${TR('Account ID', 'ID akun')}: <code>${esc(SHOP.uid() || '-')}</code> <button class="px-mini" data-a="pxcopy:${esc(SHOP.uid())}">${TR('copy', 'salin')}</button></p><ul class="items px-list">${h}</ul>${SU.msg ? `<p class="hint px-err">${esc(SU.msg)}</p>` : ''}<div class="row end"><button data-a="pxhistre">${TR('Refresh', 'Muat ulang')}</button><button data-a="pxshop">${TR('Shop', 'Toko')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };

/* ---------- administrator dashboard ---------- */
const ATABS = [['sum', 'Summary', 'Ringkasan'], ['ord', 'Orders', 'Pesanan'], ['cat', 'Catalogue', 'Katalog'], ['cfg', 'Settings', 'Setelan']];
function admSum() { const S = SHOP.stats(SHOP.orders || []), box = (n, l, c) => `<div class="px-kpi ${c || ''}"><b>${n}</b><small>${l}</small></div>`; const by = {}; for (const o of SHOP.orders || []) if (o.status === 'paid') by[o.sku] = (by[o.sku] || 0) + 1; const top = Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 5);
  return `<div class="px-kpis">${box(S.n, TR('Total transactions', 'Total transaksi'))}${box(S.paid, TR('Paid', 'Pembayaran berhasil'), 'ok')}${box(S.wait, TR('Pending', 'Pembayaran tertunda') + (S.rev ? ' (' + S.rev + ' ' + TR('to verify', 'perlu verifikasi') + ')' : ''), 'wait')}${box(S.fail, TR('Failed', 'Pembayaran gagal'), 'bad')}${box(rupiah(S.sum), TR('Total revenue', 'Total pendapatan'), 'gold')}</div>
  <p class="hint">${TR('Counted from the latest 300 orders. Failed = rejected, cancelled or expired.', 'Dihitung dari 300 pesanan terbaru. Gagal = ditolak, dibatalkan, atau kedaluwarsa.')}</p>${top.length ? `<div class="rb-sub">${TR('Best sellers', 'Terlaris')}</div>` + top.map(k => `<div class="px-arow"><div class="tx"><b>${esc(PX[k] ? PX[k].full : k)}</b></div><b>${by[k]}×</b></div>`).join('') : ''}
  <p class="hint">${TR('Payment', 'Pembayaran')}: <b>${TR('manual via WhatsApp admin', 'manual via WhatsApp admin')}</b></p>`; }
function admOrd() { return `<p class="hint">${TR('Orders from every shop (Premium Shop, diamonds, bundles) and donations are checked in one place.', 'Pesanan dari semua toko (Toko Premium, diamond, paket) dan donasi dicek di satu tempat.')}</p><div class="row"><button class="pri" data-a="waadmin">${TR('Open the WhatsApp orders panel', 'Buka panel pesanan WhatsApp')}</button></div>`; }
function admCat() { let h = `<p class="hint">${TR('Change a price, take an item off sale, or add a colour variant of an existing design. Players who already bought an item always keep it.', 'Ubah harga, hentikan penjualan, atau tambah varian warna dari desain yang ada. Pemain yang sudah membeli tetap memiliki itemnya.')}</p>`;
  for (const c of CATS) { h += `<div class="rb-sub">${TR(c[1], c[2])}</div>`; for (const id of Object.keys(PX).filter(k => PX[k].cat === c[0])) { const it = PX[id]; if (it.gone) continue;
      h += `<div class="px-arow ${it.off ? 'offs' : ''}"><span class="px-th">${SHOP.artHTML(id, it.cat === 'sword' ? 1 : 2, 'th')}</span><div class="tx"><b>${esc(it.full)}${it.custom ? ' · ' + TR('variant', 'varian') : ''}</b><small><code>${id}</code></small></div><div class="acts"><input class="px-pr" id="pr_${id}" inputmode="numeric" value="${it.price}" aria-label="price"><button data-a="pxaprice:${id}">${TR('Save', 'Simpan')}</button><button class="seg ${it.off ? '' : 'on'}" data-a="pxatog:${id}">${it.off ? TR('Off', 'Mati') : TR('On sale', 'Dijual')}</button><button data-a="pxadel:${id}">${TR('Remove', 'Hapus')}</button></div></div>`; } }
  const opt = (l, cur) => l.map(([v, n]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(n)}</option>`).join('');
  h += `<div class="rb-sub">${TR('Add an item', 'Tambah item')}</div><div class="px-vf"><label class="px-f">${TR('Name', 'Nama')}<input id="pxn_name" maxlength="28" autocomplete="off"></label><label class="px-f">${TR('Description', 'Deskripsi')}<input id="pxn_desc" maxlength="140" autocomplete="off"></label>
  <div class="row"><label class="px-f">${TR('Design', 'Desain dasar')}<select id="pxn_base">${opt(Object.keys(DZ).map(k => [k, DZ[k].n + ' (' + DZ[k].cat + ')']), 'inferno')}</select></label><label class="px-f">${TR('Colour', 'Warna')}<select id="pxn_pal">${opt(Object.keys(PALS).filter(Boolean).map(k => [k, k]), 'azure')}</select></label><label class="px-f">${TR('Quality', 'Kualitas')}<select id="pxn_tier">${opt([['basic', 'BASIC'], ['epic', 'EPIC']], 'basic')}</select></label><label class="px-f">${TR('Price (Rp)', 'Harga (Rp)')}<input id="pxn_price" inputmode="numeric" value="8000"></label></div>
  <div class="row"><button class="pri" data-a="pxaadd"${SU.busy ? ' disabled' : ''}>${TR('Add to shop', 'Tambahkan ke toko')}</button></div>${SU.msg ? `<p class="hint px-err">${esc(SU.msg)}</p>` : ''}</div>`; return h; }
function admCfg() { const w = (window.M7 && M7.wa && M7.wa.cfg) || {}; return `<div class="px-vf"><p class="hint">${TR('Payment', 'Pembayaran')}: <b>${TR('manual via WhatsApp', 'manual via WhatsApp')}</b> · Admin ${esc(w.admin || '-')} · ${esc(w.local || '-')}</p><p class="hint">${TR('Items are given only after an admin confirms the payment in the WhatsApp orders panel. The payment gateway was removed.', 'Item hanya diberikan setelah admin mengonfirmasi pembayaran di panel pesanan WhatsApp. Payment gateway sudah dihapus.')}</p><div class="row"><button class="pri" data-a="waadmin">${TR('Open the WhatsApp orders panel', 'Buka panel pesanan WhatsApp')}</button></div></div>`; }
UI.S.pxadmin = function () { if (!SHOP.admin) return `<div class="panel wide pxs">${hd('lock', 'Admin')}<p class="hint">${TR('This account is not an administrator.', 'Akun ini bukan administrator.')}</p><div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`;
  const tab = SU.atab, f = { sum: admSum, ord: admOrd, cat: admCat, cfg: admCfg }[tab] || admSum; let body = ''; try { body = f(); } catch (e) { console.error('[SHOP] admin', e); body = '<p class="hint">' + esc(String(e)) + '</p>'; }
  const rev = SHOP.stats(SHOP.orders || []).rev;
  return `<div class="panel wide pxs pxa">${hd('crown', TR('SHOP ADMIN', 'ADMIN TOKO'), acctLine())}<div class="row px-tabs">${ATABS.map(t => `<button class="seg ${tab === t[0] ? 'on' : ''}" data-a="pxadmin:${t[0]}">${TR(t[1], t[2])}${t[0] === 'ord' && rev ? `<i class="wbd">${rev}</i>` : ''}</button>`).join('')}</div><div class="px-abody">${SU.aload ? `<p class="hint">${TR('Loading…', 'Memuat…')}</p>` : body}</div><div class="row end"><button data-a="pxshop">${TR('Shop', 'Toko')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };

/* ---------- actions ---------- */
async function admLoad() { SU.aload = true; if (UI.cur === 'pxadmin') UI.rerender(); try { await SHOP.adminOrders(); SU.msg = ''; } catch (e) { SU.msg = SHOP.err(e); UI.toast('Admin', SU.msg); } SU.aload = false; if (UI.cur === 'pxadmin') UI.rerender(); }
Object.assign(UIX, {
  pxshop(c) { if (c) SU.cat = c; SU.msg = ''; SHOP.unwatch(); if (this.cur === 'pxshop') this.rerender(); else if (inShop()) { while (this.ret.length && /^px/.test(this.ret[this.ret.length - 1])) this.ret.pop(); this.show('pxshop'); } else this.go('pxshop'); if (!SHOP.ready && CLOUD.db) SHOP.loadCat().then(() => UI.refreshIf('pxshop')); if (CLOUD.user && !SHOP._h) { SHOP._h = 1; SHOP.myOrders().catch(() => {}); } },
  pxitem(id) { if (!PX[id]) return; SU.sku = id; SU.msg = ''; if (this.cur === 'pxitem') this.rerender(); else this.go('pxitem'); },
  pxbuy(id) { if (window.M7 && M7.wa) M7.wa.buy('px', id); },
  pxpay(id) { if (window.M7 && M7.wa) M7.wa.open('px', id); },
  pxcopy(s) { try { navigator.clipboard.writeText(s).then(() => UI.toast(TR('Shop', 'Toko'), TR('Copied', 'Disalin')), () => {}); } catch (e) {} },
  pxhist() { if (window.M7 && M7.wa) { UIX.watx.call(this, 'ord'); return; } SU.msg = ''; SHOP.unwatch(); if (this.cur === 'pxhist') this.rerender(); else this.go('pxhist'); UIX.pxhistre.call(this); },
  pxhistre() { busy(async () => { await SHOP.myOrders(); await SHOP.fetchGrants(true); }).then(() => UI.refreshIf('pxhist')); },
  pxequip(id, who) { const it = PX[id], w = X.WS(); if (!it || !SHOP.own[id]) return;
    if (it.cat === 'pet') { const p = w.pets.find(q => q.k === id); if (p) { w.pet = w.pet === p.u ? 0 : p.u; MWU.pe = null; } }
    else if (it.cat === 'helm') { w.eq[who] = w.eq[who] || {}; w.eq[who].helm = id; }
    else if (who === 'sam' || who === 'sya') SAVE.eq[who][it.cat] = id;
    saveGame(); try { X.refreshHeroes(); } catch (e) {} if (G.players) for (const p of G.players) { try { p.refresh(); } catch (e) {} } SHOP.flourish(id); AU.sfx('check'); this.rerender(); },
  pxadmin(tab) { if (tab) SU.atab = tab; SU.msg = ''; SU.asel = ''; if (this.cur === 'pxadmin') this.rerender(); else this.go('pxadmin'); if (SHOP.admin && (!SHOP._ao || tab === 'ord' || tab === 'sum')) { SHOP._ao = 1; admLoad(); } },
  pxafil(f) { SU.afilter = f; SU.asel = ''; this.rerender(); },
  pxare() { admLoad(); },
  pxasel(id) { SU.asel = id || ''; SU.msg = ''; this.rerender(); },
  pxaprice(id) { const v = Math.round(+val('pr_' + id).replace(/[^\d]/g, '')); if (!(v >= 1000 && v <= 1000000)) { UI.toast('Admin', TR('Price must be Rp1.000 – Rp1.000.000.', 'Harga harus Rp1.000 – Rp1.000.000.')); return; } busy(() => SHOP.adminItem(id, { price: v, tier: PX[id].tier }), TR('Price saved.', 'Harga disimpan.')).then(() => UI.refreshIf('pxadmin')); },
  pxatog(id) { const it = PX[id]; if (!it) return; busy(() => SHOP.adminItem(id, { off: !it.off, tier: it.tier, price: it.price })).then(() => UI.refreshIf('pxadmin')); },
  pxadel(id) { if (SU.dask !== id) { SU.dask = id; UI.toast('Admin', TR('Press Remove again to confirm.', 'Tekan Hapus sekali lagi untuk konfirmasi.')); return; } SU.dask = ''; busy(() => SHOP.adminDel(id), TR('Removed from the shop.', 'Dihapus dari toko.')).then(() => UI.refreshIf('pxadmin')); },
  pxaadd() { const v = { name: val('pxn_name'), desc: val('pxn_desc'), base: val('pxn_base'), pal: val('pxn_pal'), tier: val('pxn_tier'), price: val('pxn_price').replace(/[^\d]/g, '') }; busy(() => SHOP.adminAdd(v), TR('Item added.', 'Item ditambahkan.')).then(() => UI.refreshIf('pxadmin')); },

});


/* ---------- entries: title screen, mode hub ---------- */
{ const t0 = UI.S.title; UI.S.title = function () { const h = t0.apply(this, arguments), b = `<button class="lbchip pxchip" data-a="pxshop">${img('gem', 'fl')}${TR('Premium Shop', 'Toko Premium')}</button>`, k = h.indexOf('<button class="lbchip"'); return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h + b; }; }
{ const m1 = UI.S.map; UI.S.map = function () { const h = m1.apply(this, arguments), n = Object.keys(SHOP.own).length, b = `<button class="rb-hub px-hub" data-a="pxshop">${img('gem', 'hi')}<span><b>${TR('PREMIUM SHOP', 'TOKO PREMIUM')}</b><small>${TR('Swords · Armor · Helmets · Pets', 'Pedang · Zirah · Helm · Pet')}${n ? ' · ' + n + ' ' + TR('owned', 'dimiliki') : ''}</small></span></button>`, k = h.indexOf('<button class="rb-hub"'); return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h; }; }

css.textContent += `
html .lbchip.pxchip{top:calc(92px + env(safe-area-inset-top,0px));border-color:#d08cff;color:#f0d8ff;box-shadow:0 0 0 2px #070405,0 0 12px rgba(208,140,255,.35)}
html.shortH .lbchip.pxchip{top:calc(78px + env(safe-area-inset-top,0px))}
.px-hub{border-color:#d08cff;background:linear-gradient(90deg,#2a1230,#130a0d 70%)}
.pxs code{font-family:inherit;color:#f6d98d;letter-spacing:.04em;user-select:all;-webkit-user-select:all}
.px-acc{font-size:10px;padding:5px 9px;background:#160c0f;border:1px solid #3d2b22;color:#c8b0ff}.px-acc.ok{color:#8ae0a0}
.px-tabs{flex-wrap:wrap;gap:4px;margin-bottom:6px}.px-tabs .seg{flex:1 1 auto;min-width:80px;display:flex;align-items:center;justify-content:center;gap:5px}
.px-ti{width:16px;height:16px;image-rendering:pixelated;flex:none}
.px-legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:10px;color:#b3a391;margin:2px 0 8px}
.px-tier{font-style:normal;font-size:9px;letter-spacing:.14em;padding:2px 6px;border:1px solid;display:inline-block}.px-tier.bs{color:#8ad0ff;border-color:#3a78c8;background:#101620}.px-tier.ep{color:#f6d98d;border-color:#d08cff;background:linear-gradient(90deg,#3a0d14,#5a2a18)}
.px-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;max-height:calc(56 * var(--vh,1vh));overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 4px 2px 2px}
.px-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 6px 9px;background:linear-gradient(180deg,#1a1622,#0e0a10);border:2px solid #4a3a2c;color:#f3ead7;cursor:pointer;text-align:center;min-height:0}
.px-card.ep{background:radial-gradient(circle at 50% 38%,#140b0e,#100709 72%);background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--gl) 26%,#140b0e),#100709 72%);border-color:#8a5ad8}
.px-card.own{border-color:#4ad870}.px-card.offs,.px-arow.offs{opacity:.45}
.px-card .px-tier{position:absolute;left:5px;top:5px;z-index:2}.px-card b{font-size:11px;line-height:1.25}.px-card small{color:#f6d98d;font-size:11px}.px-card.own small{color:#4ad870}
.px-box{height:150px;display:flex;align-items:center;justify-content:center;width:100%;overflow:hidden}
.px-art{position:relative;display:inline-flex;align-items:center;justify-content:center}.px-art .im{display:block;background-repeat:no-repeat;background-position:0 0;image-rendering:pixelated;position:relative;z-index:1}
.px-art .im.two{animation:pxTwo .5s steps(1) infinite}@keyframes pxTwo{0%{background-position:0 0}50%{background-position:100% 0}}
.px-art.ep .im{animation:pxBob 2.6s ease-in-out infinite}.px-art.ep .im.two{animation:pxTwo .5s steps(1) infinite,pxBob 2.6s ease-in-out infinite}
@keyframes pxBob{0%,100%{transform:translateY(2px)}50%{transform:translateY(-3px)}}
.px-art .au{position:absolute;top:6%;right:0;bottom:6%;left:0;inset:6% 0;border-radius:50%;background:radial-gradient(closest-side,var(--gl),transparent 72%);background:radial-gradient(closest-side,color-mix(in srgb,var(--gl) 55%,transparent),transparent 72%);animation:pxAura 2.2s ease-in-out infinite}
@keyframes pxAura{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:.95;transform:scale(1.08)}}
.px-art .ry{position:absolute;left:50%;top:50%;width:150%;aspect-ratio:1;margin:-75% 0 0 -75%;background:repeating-conic-gradient(transparent 0 6deg,transparent 6deg 30deg);background:repeating-conic-gradient(color-mix(in srgb,var(--gl) 22%,transparent) 0 6deg,transparent 6deg 30deg);-webkit-mask:radial-gradient(closest-side,#000 20%,transparent 70%);mask:radial-gradient(closest-side,#000 20%,transparent 70%);animation:pxSpin 14s linear infinite;opacity:.6}
@keyframes pxSpin{to{transform:rotate(360deg)}}
.px-art .sp{position:absolute;width:3px;height:3px;background:#fff;box-shadow:0 0 6px 2px var(--gl);z-index:2;animation:pxSpark 2.4s linear infinite;opacity:0}.px-art .s1{left:18%;bottom:20%}.px-art .s2{left:74%;bottom:34%;animation-delay:.8s}.px-art .s3{left:48%;bottom:10%;animation-delay:1.6s}
@keyframes pxSpark{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-46px)}}
.px-det{display:flex;gap:14px;align-items:stretch;background:linear-gradient(180deg,#1a1622,#0e0a10);border:2px solid #4a3a2c;padding:10px}.px-det.ep{background:radial-gradient(circle at 22% 45%,#140b0e,#100709 70%);background:radial-gradient(circle at 22% 45%,color-mix(in srgb,var(--gl) 24%,#140b0e),#100709 70%);border-color:#8a5ad8}
.px-show{flex:0 0 38%;display:flex;align-items:center;justify-content:center;min-height:200px;overflow:hidden}.px-info{flex:1;min-width:0;text-align:left}.px-info h3{margin:6px 0 2px;color:#fff;font-size:16px;letter-spacing:.06em}
.px-info p{margin:.4em 0;line-height:1.45}.px-rar{color:#b3a391;font-size:11px}.px-stat{color:#8ae0a0}.px-sty{color:#c8b0ff;font-size:11px}.px-price{font-size:20px;color:#f6d98d;letter-spacing:.04em}.px-act{flex-wrap:wrap;gap:6px}.px-buy{font-size:13px;padding:10px 16px}
.px-err{color:#ff8a8a!important}.px-note{margin:0 0 6px}
.px-phead{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid #3d2b22;padding-bottom:8px;margin-bottom:8px;flex-wrap:wrap}
.px-logo{display:flex;align-items:center;gap:8px}.px-logo b{font-size:17px;letter-spacing:.14em;color:#fff;text-shadow:2px 2px 0 #7a0a14}.px-logo b i{font-style:normal;color:#ffb030}.px-logo small{display:block;color:#c8b0ff;font-size:9px;letter-spacing:.18em;margin-left:6px}
.px-st{display:inline-flex;align-items:center;gap:6px;font-size:10px;letter-spacing:.1em;padding:4px 9px;border:1px solid}.px-st i{width:7px;height:7px;border-radius:50%;background:currentColor}
.px-st.wait{color:#f3c868;border-color:#8a6a1a;background:#2a2008}.px-st.wait i,.px-st.rev i{animation:pxBlink 1s steps(2) infinite}.px-st.rev{color:#8ad0ff;border-color:#2a5a98;background:#0e1c30}.px-st.ok{color:#4ad870;border-color:#1a7a3a;background:#0c2414}.px-st.bad{color:#ff8a8a;border-color:#6e1a20;background:#2a0e0e}
@keyframes pxBlink{50%{opacity:.25}}
.px-pay{display:flex;gap:14px;align-items:flex-start;max-height:calc(64 * var(--vh,1vh));overflow-y:auto;-webkit-overflow-scrolling:touch}
.px-qr{flex:0 0 auto;text-align:center}.px-qrb{padding:0;border:3px solid #f6d98d;background:#fff;display:block;line-height:0;cursor:zoom-in}.px-qrb img{display:block;height:min(300px,calc(52 * var(--vh,1vh)));width:auto}.px-qr small{display:block;color:#b3a391;font-size:9px;margin:4px 0}.px-qr .row{justify-content:center;gap:4px}
.pxs a.btn{display:inline-block;padding:7px 10px;background:#22131a;border:2px solid #3d2b22;color:#f3ead7;text-decoration:none;font-size:10px}
.px-pinfo{flex:1;min-width:0;text-align:left}.px-amt{background:linear-gradient(90deg,#3a0d14,#1b0d12);border:2px solid #f6d98d;padding:8px 12px}.px-amt small{display:block;color:#c8b0ff;font-size:9px;letter-spacing:.16em}.px-amt b{font-size:26px;color:#f6d98d;letter-spacing:.04em}
.px-dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:8px 0;font-size:11px}.px-dl dt{color:#b3a391}.px-dl dd{margin:0;min-width:0;overflow-wrap:anywhere}.px-cd{color:#f3c868;font-size:14px}
.px-steps{margin:6px 0 6px 18px;padding:0;line-height:1.5;font-size:11px}.px-big{font-size:13px;line-height:1.5}.px-big.ok{color:#4ad870}.px-big.bad{color:#ff8a8a}
.px-f{display:block;font-size:10px;color:#b3a391;margin:6px 0;flex:1 1 120px}.px-f input,.px-f select,.px-pr{display:block;width:100%;margin-top:3px;padding:7px 8px;background:#070405;border:2px solid #3d2b22;color:#fff;font:inherit;font-size:12px;box-sizing:border-box}.px-pr{width:84px;display:inline-block;margin:0}
.px-mini{font-size:9px;padding:2px 6px}
.px-zoom{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:99990;background:rgba(6,3,4,.96);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;overflow:auto;padding:10px;gap:6px;cursor:zoom-out}.px-zoom img{width:min(96vw,640px);height:auto;background:#fff}.px-zoom b{color:#f6d98d;font-size:16px}.px-zoom small{color:#b3a391}
.px-list{max-height:calc(56 * var(--vh,1vh));overflow-y:auto}.px-row{display:flex;gap:8px;align-items:center}.px-row .tx{flex:1;min-width:0}.px-row small{display:block}.px-th{flex:0 0 52px;height:52px;display:flex;align-items:center;justify-content:center;overflow:hidden}.px-th .px-art .au,.px-th .px-art .ry,.px-th .px-art .sp{display:none}
.px-abody{max-height:calc(58 * var(--vh,1vh));overflow-y:auto;-webkit-overflow-scrolling:touch;padding-right:4px;text-align:left}
.px-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px}.px-kpi{background:#160c0f;border-left:3px solid #7a5ab8;padding:8px 10px}.px-kpi b{display:block;font-size:18px;color:#fff}.px-kpi small{color:#b3a391;font-size:10px}.px-kpi.ok{border-color:#4ad870}.px-kpi.wait{border-color:#f3c868}.px-kpi.bad{border-color:#e8455a}.px-kpi.gold{border-color:#f6d98d}.px-kpi.gold b{color:#f6d98d}
.px-arow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#160c0f;padding:7px 9px;margin:5px 0}.px-arow.sel{outline:2px solid #f6d98d}.px-arow .tx{flex:1;min-width:150px}.px-arow small{display:block;color:#b3a391;line-height:1.45;overflow-wrap:anywhere}.px-foot{flex-wrap:wrap;gap:6px}
.px-arow .acts{display:flex;flex-direction:row;gap:4px;align-items:center;flex-wrap:wrap}
.px-vf{flex:1 1 100%;background:#070405;border:1px solid #3d2b22;padding:8px 10px}.px-vf p{margin:.2em 0 .5em;line-height:1.4}.px-vf .row{flex-wrap:wrap;gap:6px}
@media (max-height:480px){.px-box{height:104px}.px-box .px-art{zoom:.68}.px-grid{max-height:calc(50 * var(--vh,1vh));grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}.px-show{min-height:0}.px-show .px-art{zoom:.6}.px-det{max-height:calc(62 * var(--vh,1vh));overflow-y:auto}.px-ti{width:16px;height:16px;image-rendering:pixelated;flex:none}
.px-legend{display:none}.px-amt b{font-size:20px}.px-logo b{font-size:14px}.px-qrb img{height:calc(40 * var(--vh,1vh))}}
@media (max-width:560px){.px-det,.px-pay{flex-direction:column;align-items:center}.px-show{flex:none}}
`;
/* ---------- 93-mining.js ---------- */
/* =====================================================================
   MINING & MINERALS  ·  CRAFTING WITH TIO  (major update)

   Rocks appear on the ground of the 50 world maps. A player mines a rock
   by hitting it with normal attacks while a pickaxe is in the tool slot:
     · six rock kinds: stone, copper, iron, gold, crystal, glowing lumen
     · each rock has its own HP and hardness; a pickaxe weaker than the
       hardness only clinks; every hit costs pickaxe durability
     · stone chips, sounds, crack stages, a flying mineral and a label
     · a mined rock comes back after its respawn time (while you stay)
   Tio gets a fourth tab, TAMBANG: pickaxes (forge, equip, repair),
   mineral equipment (sword, armor, helmet in five metals, each forged
   with a random quality) and a guide to the rocks.

   Rocks are props of the level (G.props), so they are drawn and synced
   by the existing prop code; placement is deterministic per map, so host
   and guest build the same list. Minerals are materials (SAVE.w.mats)
   and tools/quality live in SAVE.w.mine: both travel with the existing
   local and cloud save. Nothing old is removed or renamed.
   ===================================================================== */
{
const MN = RB.MINE = {};
const WSm = () => { const w = X.WS(); let m = w.mine; if (!m || typeof m !== 'object' || Array.isArray(m)) m = w.mine = {};
  if (!m.pk || typeof m.pk !== 'object') m.pk = {}; if (!m.ql || typeof m.ql !== 'object') m.ql = {}; if (typeof m.eq !== 'string') m.eq = ''; return m; };
MN.save = WSm;

/* ---------- minerals (materials) ---------- */
const ORE = [
  ['mn_stone', 'Stone', 'Batu', 'ore', '#9a9aa8', 0],
  ['mn_copper', 'Copper Ore', 'Bijih Tembaga', 'ore', '#e0864a', 0],
  ['mn_iron', 'Iron Ore', 'Bijih Besi', 'ore', '#b8c4d4', 1],
  ['mn_gold', 'Gold Ore', 'Bijih Emas', 'ore', '#ffd040', 2],
  ['mn_crystal', 'Crystal', 'Kristal', 'gem', '#7ae8ff', 3],
  ['mn_lumen', 'Lumen Shard', 'Pecahan Lumina', 'orb', '#fff6a0', 4]];
for (const [id, en, idn, sh, col, q] of ORE) { const m = { sh, col, r: 0, q, mine: 1 }; Object.defineProperty(m, 'n', { get: () => TR(en, idn), enumerable: true, configurable: true }); X.MAT[id] = m; }
const oreName = id => X.MAT[id] ? X.MAT[id].n : id;

/* ---------- rocks ---------- */
/* hard: pickaxe power needed · hp · res: respawn seconds · drop: [mineral, min, max] + extra chance */
const ROCK = {
  stone:   { n: ['Stone', 'Batu Biasa'], hard: 1, hp: 3, res: 40, base: '#8a8a98', fleck: '#c8c8d4', drop: [['mn_stone', 2, 3]], exp: 2 },
  copper:  { n: ['Copper Rock', 'Batu Tembaga'], hard: 1, hp: 4, res: 55, base: '#7a6a62', fleck: '#ff9a50', drop: [['mn_copper', 1, 3], ['mn_stone', 0, 1]], exp: 4 },
  iron:    { n: ['Iron Rock', 'Batu Besi'], hard: 2, hp: 6, res: 70, base: '#6a6a7a', fleck: '#dce4f0', drop: [['mn_iron', 1, 3], ['mn_stone', 0, 1]], exp: 7 },
  gold:    { n: ['Gold Rock', 'Batu Emas'], hard: 3, hp: 8, res: 90, base: '#6e5e48', fleck: '#ffe060', drop: [['mn_gold', 1, 2], ['mn_iron', 0, 1]], exp: 11 },
  crystal: { n: ['Crystal Rock', 'Batu Kristal'], hard: 4, hp: 10, res: 120, base: '#4a4a6a', fleck: '#8af0ff', drop: [['mn_crystal', 1, 2], ['mn_gold', 0, 1]], exp: 16, glow: '#7ae8ff' },
  lumen:   { n: ['Glowing Rare Rock', 'Batu Langka Bercahaya'], hard: 5, hp: 12, res: 180, base: '#3a3050', fleck: '#fff6a0', drop: [['mn_lumen', 1, 1], ['mn_crystal', 1, 2]], exp: 30, glow: '#fff0a0' } };
const RKORD = ['stone', 'copper', 'iron', 'gold', 'crystal', 'lumen'];
MN.ROCK = ROCK;
/* which rocks a region (0..9) can hold, as weights */
function rockWeights(r) { return { stone: 4, copper: r <= 5 ? 3 : 1, iron: r >= 1 ? 3 : 1, gold: r >= 3 ? 2 : r >= 2 ? 1 : 0, crystal: r >= 5 ? 2 : r >= 4 ? 1 : 0, lumen: r >= 6 ? .8 : r >= 2 ? .35 : 0 }; }

/* ---------- pickaxes ---------- */
const PICK = {
  pk_wood:    { n: ['Wooden Pickaxe', 'Beliung Kayu'], pow: 1, dmg: 1, dur: 80, head: '#a87a4a', q: 0, rc: { gold: 40, mats: {} } },
  pk_copper:  { n: ['Copper Pickaxe', 'Beliung Tembaga'], pow: 2, dmg: 2, dur: 140, head: '#e0864a', q: 0, rc: { gold: 180, mats: { mn_stone: 6, mn_copper: 8 } } },
  pk_iron:    { n: ['Iron Pickaxe', 'Beliung Besi'], pow: 3, dmg: 3, dur: 220, head: '#c8d0dc', q: 1, rc: { gold: 550, mats: { mn_copper: 6, mn_iron: 10 } } },
  pk_gold:    { n: ['Gold Pickaxe', 'Beliung Emas'], pow: 4, dmg: 4, dur: 320, head: '#ffd040', q: 2, rc: { gold: 1400, mats: { mn_iron: 8, mn_gold: 10 } } },
  pk_crystal: { n: ['Crystal Pickaxe', 'Beliung Kristal'], pow: 5, dmg: 6, dur: 460, head: '#7ae8ff', q: 3, rc: { gold: 3200, mats: { mn_gold: 8, mn_crystal: 10 } } },
  pk_lumen:   { n: ['Lumen Pickaxe', 'Beliung Lumina'], pow: 6, dmg: 9, dur: 700, head: '#fff2a0', q: 4, rc: { gold: 7500, mats: { mn_crystal: 10, mn_lumen: 5 } } } };
const PKORD = Object.keys(PICK);
MN.PICK = PICK;
const pickName = id => TR(...PICK[id].n);
const curPick = () => { const m = WSm(); return m.eq && PICK[m.eq] && m.pk[m.eq] != null ? m.eq : ''; };
const repairCost = id => { const P = PICK[id], cur = WSm().pk[id] | 0; return Math.ceil((P.dur - cur) * (2 + P.pow * 2)); };
const minPickFor = hard => PKORD.find(k => PICK[k].pow >= hard);

/* ---------- mineral equipment: five metals x sword / armor / helmet ---------- */
const QUAL = [['Common', 'Biasa', 1, '#c8c8d0'], ['Fine', 'Bagus', 1.1, '#7ae07a'], ['Superior', 'Unggul', 1.22, '#5cb8ff'], ['Perfect', 'Sempurna', 1.36, '#c58cff'], ['Masterwork', 'Mahakarya', 1.55, '#ffb040']];
const QW = [50, 28, 14, 6, 2];
MN.QUAL = QUAL;
const METAL = [
  { k: 'cu', n: ['Copper', 'Tembaga'], q: 0, blade: '#e8925a', edge: '#ffd8b0', col: '#c06a3a', col2: '#7a4024', helm: ['cap', '#c06a3a'], ore: 'mn_copper', add: 'mn_stone',
    sw: { atk: 8 }, ar: { def: 6, hp: 10 }, hm: { def: 3 }, gold: 120 },
  { k: 'fe', n: ['Iron', 'Besi'], q: 1, blade: '#c8d0dc', edge: '#ffffff', col: '#8a94a4', col2: '#4a5262', helm: ['helm', '#8a94a4', '#5a6272'], ore: 'mn_iron', add: 'mn_copper',
    sw: { atk: 15 }, ar: { def: 12, hp: 20 }, hm: { def: 6, hp: 10 }, gold: 380 },
  { k: 'au', n: ['Gold', 'Emas'], q: 2, blade: '#ffd84a', edge: '#fff6c0', col: '#e0b030', col2: '#8a5a14', helm: ['crown', '#e0b030', '#ffd84a', '#ffffff'], ore: 'mn_gold', add: 'mn_iron',
    sw: { atk: 24, gold: .1 }, ar: { def: 19, hp: 30, gold: .08 }, hm: { def: 9, gold: .06 }, gold: 1000 },
  { k: 'cr', n: ['Crystal', 'Kristal'], q: 3, blade: '#8af0ff', edge: '#ffffff', col: '#5ab8e0', col2: '#2a4a8a', helm: ['circlet', '#5ab8e0', '#8af0ff', '#ffffff'], ore: 'mn_crystal', add: 'mn_gold', elem: 'ice', arc: 'ice',
    sw: { atk: 38, crit: .06 }, ar: { def: 30, hp: 45 }, hm: { def: 14, crit: .03 }, gold: 2600 },
  { k: 'lu', n: ['Lumen', 'Lumina'], q: 4, blade: '#fff2a0', edge: '#ffffff', col: '#f0e090', col2: '#a87a20', helm: ['halo', '#f0e090', '#ffd060', '#ffffff'], ore: 'mn_lumen', add: 'mn_crystal', arc: 'gold',
    sw: { atk: 56, crit: .08, holy: .03 }, ar: { def: 44, hp: 80, holy: .02 }, hm: { def: 20, hp: 50 }, gold: 6000 } ];
const MG = MN.GEAR = {};
const qOf = id => { const v = WSm().ql[id]; return v == null ? 0 : Math.max(0, Math.min(4, v | 0)); };
const qMul = id => QUAL[qOf(id)][2];
const qName = id => TR(QUAL[qOf(id)][0], QUAL[qOf(id)][1]);
const isFlat = k => k === 'atk' || k === 'def' || k === 'hp' || k === 'mp';
function defMineral(Mt, slot) {
  const id = 'mg_' + slot + '_' + Mt.k, base = slot === 'sword' ? Mt.sw : slot === 'armor' ? Mt.ar : Mt.hm, kind = slot === 'sword' ? ['Sword', 'Pedang'] : slot === 'armor' ? ['Armor', 'Zirah'] : ['Helmet', 'Helm'];
  const nm = () => { const own = X.owned && X.owned(id); return TR(Mt.n[0] + ' ' + kind[0], kind[1] + ' ' + Mt.n[1]) + (own ? ' [' + qName(id) + ']' : ''); };
  const st = {}; for (const k in base) { if (slot === 'sword' && k === 'crit') continue; const v = base[k]; Object.defineProperty(st, k, { get: isFlat(k) ? () => Math.round(v * qMul(id)) : () => v, enumerable: true, configurable: true }); }
  const n2 = slot === 'sword' ? 9 : slot === 'armor' ? 14 : 7, n3 = slot === 'sword' ? 3 : slot === 'armor' ? 4 : 2;
  const rc = { gold: Math.round(Mt.gold * (slot === 'armor' ? 1.3 : slot === 'helm' ? .7 : 1)), mats: { [Mt.ore]: n2, [Mt.add]: n3 } };
  if (Mt.q >= 3) rc.mats.mn_stone = 10; if (Mt.q >= 4) rc.mats.mn_gold = 6;
  if (slot === 'sword') { const sw = { leg: 1, w: 1, blade: Mt.blade, edge: Mt.edge, d: '' }; Object.defineProperty(sw, 'n', { get: nm, enumerable: true, configurable: true }); Object.defineProperty(sw, 'atk', { get: () => Math.round(base.atk * qMul(id)), enumerable: true, configurable: true });
    if (Mt.elem) sw.elem = Mt.elem; if (Mt.arc) sw.arc = Mt.arc; if (base.crit) sw.crit = base.crit; SWORDS[id] = sw; }
  else if (slot === 'armor') { const ar = { leg: 1, w: 1, col: Mt.col, col2: Mt.col2, d: '' }; Object.defineProperty(ar, 'n', { get: nm, enumerable: true, configurable: true }); Object.defineProperty(ar, 'def', { get: () => Math.round(base.def * qMul(id)), enumerable: true, configurable: true }); ARMORS[id] = ar; }
  else X.HELMV[id] = Mt.helm.slice();
  X.G_(slot, id, '', Mt.q === 4 ? 9 : Mt.q * 2, Mt.q, st, { rb: 1, bian: 1, mine: 1, metal: Mt.k });
  Object.defineProperty(X.GEAR[id], 'n', { get: nm, enumerable: true, configurable: true });
  const pre = slot === 'sword' ? 'sw.' : slot === 'armor' ? 'ar.' : '';
  if (pre) for (const L of ['en', 'id']) { try { Object.defineProperty(LOC[L], pre + id, { get: nm, configurable: true, enumerable: true }); Object.defineProperty(LOC[L], pre + id + '.d', { get: () => TR('Forged by Tio from mined ' + Mt.n[0].toLowerCase() + '.', 'Ditempa Tio dari ' + Mt.n[1].toLowerCase() + ' hasil tambang.'), configurable: true, enumerable: true }); } catch (e) {} }
  MG[id] = { id, slot, Mt, base, rc };
  return id; }
for (const Mt of METAL) for (const s of ['sword', 'armor', 'helm']) defMineral(Mt, s);
const rerollCost = id => { const R = MG[id].rc, mats = {}; for (const k in R.mats) mats[k] = Math.max(1, Math.ceil(R.mats[k] * .4)); return { gold: Math.ceil(R.gold * .4), mats }; };
const rollQ = () => { let t = Math.random() * QW.reduce((a, b) => a + b, 0); for (let i = 0; i < QW.length; i++) { t -= QW[i]; if (t < 0) return i; } return 0; };

/* ---------- sprites: rocks (3 crack stages), pickaxe in the world, glows ---------- */
function rockSprite(k, stage) { const R = ROCK[k], B = H(R.base), Lt = mul(B, 1.35), Lt2 = mul(B, 1.6), Dk = mul(B, .62), Dk2 = mul(B, .45), F = H(R.fleck), F2 = mul(F, .7), Fw = H('#ffffff'), rng = mulberry(k.length * 97 + 13);
  return mkSpr(28, 22, p => {
    p.ell(14, 13, 12, 8.5, B); p.ell(9, 13, 6, 6, B); p.ell(19, 14, 7, 6, Dk); p.ell(12, 9, 7, 4, Lt); p.ell(10, 8, 3, 2, Lt2); p.rect(3, 18, 22, 3, Dk2); p.rect(5, 17, 18, 1, Dk);
    if (k === 'crystal' || k === 'lumen') { const S = [[6, 1, 4, 10], [12, 0, 5, 12], [18, 3, 4, 9]]; for (const [x, y, w, hh] of S) { p.poly([[x, y + hh], [x + w / 2, y], [x + w, y + hh]], F2); p.rect(x + Math.floor(w / 2) - 1, y + 2, 1, hh - 4, F); p.set(x + Math.floor(w / 2) - 1, y + 2, Fw); } if (k === 'lumen') { p.rect(13, 9, 2, 2, Fw); p.rect(17, 12, 1, 1, Fw); p.rect(8, 12, 1, 1, Fw); } }
    const n = k === 'stone' ? 5 : 9; for (let i = 0; i < n; i++) { const x = 5 + Math.floor(rng() * 17), y = 8 + Math.floor(rng() * 9); if (k === 'stone') { p.rect(x, y, 2, 1, Dk); continue; } p.rect(x, y, 2, 2, F); p.set(x, y, Fw); p.set(x + 1, y + 1, F2); }
    if (stage >= 1) { const C = Dk2; p.line(13, 6, 15, 11, C); p.line(15, 11, 12, 15, C); p.line(15, 11, 18, 13, C); if (stage >= 2) { p.line(6, 10, 10, 14, C); p.line(10, 14, 9, 17, C); p.line(20, 8, 19, 14, C); p.line(19, 14, 23, 16, C); } }
  }); }
for (const k of RKORD) for (let s = 0; s < 3; s++) SPR['rk_' + k + s] = rockSprite(k, s);
function pickSprite(id) { const P = PICK[id], Hd = H(P.head), Hl = mul(Hd, 1.3), Hk = mul(Hd, .6), W = H('#8a5a34'), Wd = H('#5a3a22');
  return mkSpr(14, 14, p => { p.line(3, 12, 9, 4, W, 2); p.line(4, 12, 9, 5, Wd); p.poly([[2, 4], [7, 1], [12, 2], [13, 5], [10, 4], [7, 4]], Hd); p.rect(6, 2, 4, 1, Hl); p.set(12, 4, Hk); p.set(2, 4, Hk); }); }
for (const id of PKORD) SPR['rk_pick_' + id] = pickSprite(id);
const GLOW = {};
function glowSpr(col) { if (GLOW[col]) return GLOW[col]; const c = mkCanvas(40, 40), x = ctx2d(c), g = x.createRadialGradient(20, 20, 1, 20, 20, 20); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 40, 40); return GLOW[col] = c; }

/* icons for menus: img('rbpk:pk_iron') and img('rbrk:iron') */
IDEF.rbpk = (p, id) => { const P = PICK[id] || PICK.pk_wood, Hd = H(P.head), Hl = mul(Hd, 1.3), Hk = mul(Hd, .6), W = H('#9a6a3e'), Wd = H('#5a3a22');
  p.line(3, 14, 11, 5, W, 2); p.line(4, 14, 11, 6, Wd); p.poly([[1, 5], [7, 1], [14, 2], [15, 6], [11, 5], [7, 5]], Hd); p.rect(6, 2, 5, 1, Hl); p.set(14, 5, Hk); p.set(1, 5, Hk); };
IDEF.rbrk = (p, k) => { const R = ROCK[k] || ROCK.stone, B = H(R.base), F = H(R.fleck); p.ell(8, 10, 7, 5, B); p.ell(6, 8, 3, 2, mul(B, 1.35)); p.rect(2, 13, 12, 2, mul(B, .62)); p.rect(5, 9, 2, 1, F); p.rect(10, 11, 2, 1, F); p.rect(8, 7, 1, 1, F);
  if (R.glow) { p.poly([[6, 9], [7, 3], [9, 9]], F); p.poly([[9, 9], [11, 5], [12, 10]], mul(F, .75)); } };

{ const wi0 = IDEF.wi; IDEF.wi = function (p, a) { const m = /^g:(mg_.+)$/.exec(a || ''), G0 = m && MG[m[1]]; if (!G0) return wi0.apply(this, arguments); X.shp16(p, X.SHP[G0.slot], G0.Mt.col, X.RCOL[G0.Mt.q]); }; }

/* ---------- sounds (Web Audio, made here: no new files) ---------- */
const snd = (k, v) => { const A = AU; if (!A.ctx || A.ctx.state !== 'running') return; const now = A.ctx.currentTime; MN.sl = MN.sl || {}; if (MN.sl[k] && now - MN.sl[k] < .04) return; MN.sl[k] = now; v = v || 1;
  try {
    if (k === 'clink') { A.noise(.07, .45 * v, 'bandpass', 3200, 1800, 3); A.tone('square', 1700, 1150, .06, .1 * v); A.tone('triangle', 2600, 2400, .09, .05 * v, .01); }
    else if (k === 'dull') { A.noise(.09, .35, 'lowpass', 900, 300, 1); A.tone('triangle', 240, 170, .09, .12); }
    else if (k === 'crumble') { A.noise(.32, .7, 'lowpass', 1400, 120, 1); A.tone('sine', 95, 40, .28, .35); A.noise(.18, .3, 'bandpass', 2400, 900, 2, .06); }
    else if (k === 'ore') { A.tone('sine', 988, 988, .1, .14); A.tone('sine', 1319, 1319, .12, .12, .07); }
    else if (k === 'rare') { A.tone('sine', 988, 988, .12, .14); A.tone('sine', 1319, 1319, .14, .13, .08); A.tone('sine', 1760, 1760, .3, .12, .16); A.tone('triangle', 2637, 2637, .35, .05, .22); }
  } catch (e) {} };
MN.snd = snd;

/* ---------- placement on the ground of each world map ---------- */
function placeRocks(L, st) {
  if (!st || !st.w || st.r == null || st.hub || L.i === X.LOBBY || L.i === X.HALL) return 0;
  const w = L.w, h = L.h, t = L.t, at = (x, y) => (x < 0 || x >= w || y < 0 || y >= h) ? 0 : t[y * w + x], rng = mulberry(L.i * 7919 + 31);
  const busy = []; for (const a of L.arenas) busy.push([a.x0 - 32, a.x1 + 32]);
  for (const o of [].concat(L.cps || [], L.chests || [], L.props || [], L.signs || [], L.traps || [])) busy.push([o.x - 40, o.x + 40]);
  const free = x => !busy.some(b => x >= b[0] && x <= b[1]);
  const cand = [];
  for (let x = 22; x < w - 24; x++) for (let y = 3; y < h - 1; y++) {
    if (at(x, y) !== 1) continue; if (at(x, y - 1) !== 0) break;
    if (at(x, y - 2) === 0 && at(x, y - 3) === 0 && at(x - 1, y) === 1 && at(x + 1, y) === 1 && at(x - 1, y - 1) === 0 && at(x + 1, y - 1) === 0 && free(x * 16 + 8)) cand.push([x, y]);
    break; }
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const tmp = cand[i]; cand[i] = cand[j]; cand[j] = tmp; }
  const want = 5 + Math.min(3, st.r >> 2), Wt = rockWeights(st.r), keys = RKORD.filter(k => Wt[k] > 0), tot = keys.reduce((a, k) => a + Wt[k], 0), got = [];
  for (const [x, y] of cand) { if (got.length >= want) break; if (got.some(g => Math.abs(g[0] - x) < 9)) continue; got.push([x, y]); }
  got.sort((a, b) => a[0] - b[0]);
  got.forEach(([x, y], n) => { let r = rng() * tot, k = keys[0]; for (const kk of keys) { r -= Wt[kk]; if (r < 0) { k = kk; break; } }
    if (n === 0 && st.r <= 1) k = 'stone'; if (n === 1 && st.r === 0) k = 'copper';
    L.props.push({ k: 'rk_' + k + '0', rk: k, x: x * 16 + 8, y: y * 16, hp: ROCK[k].hp, rt: 0 }); });
  return got.length; }
MN.place = placeRocks;
{ const ol0 = RB.onLevel; RB.onLevel = function (L, st) { if (ol0) ol0.apply(this, arguments);
    try { MN.ensure(); const n = placeRocks(L, st); MN.n = n; const m = WSm();
      if (n && !m.hint && G.state !== 'title') { m.hint = 1; setTimeout(() => note('item', TR('Mining rocks!', 'Batu tambang!'), TR('Hit a rock with attacks to mine it. Your pickaxe is in Tio\'s Mining tab.', 'Pukul batu dengan serangan untuk menambang. Beliung ada di tab Tambang milik Tio.'), 'rbpk:' + (curPick() || 'pk_wood')), 1500); }
    } catch (e) { console.error('[MINE] place', e); } }; }

/* ---------- hitting a rock ---------- */
let HIT = null, HITA = null;
{ const HT = Player.prototype.hitTest; Player.prototype.hitTest = function (a) { const prev = HIT, pa = HITA; HIT = this; HITA = a; try { return HT.apply(this, arguments); } finally { HIT = prev; HITA = pa; } }; }
{ const BP = window.breakProp; window.breakProp = function (p) { if (p && p.rk) { try { mineHit(p, HIT); } catch (e) { console.error('[MINE] hit', e); } return; } return BP.apply(this, arguments); }; }
const tipT = {};
function tip(key, s, x, y, col) { if (tipT[key] && G.time - tipT[key] < 90) return; tipT[key] = G.time; label(s, x, y, col || '#ffd27a'); }
function stoneFx(p, n, sp) { const R = ROCK[p.rk]; sparks(p.x, p.y - 7, n, 'stone', sp || 2); if (SAVE.set.q > 0) { const c = ['#ffffff', R.fleck, R.base]; for (let i = 0; i < Math.ceil(n / 2 * G.pq); i++) { const a = rnd(Math.PI, TAU), v = rnd(.6, sp || 2); pt(p.x + rnd(-4, 4), p.y - 6, Math.cos(a) * v, Math.sin(a) * v - .4, rndi(14, 26), c, chance(.4) ? 2 : 1, .14, 0); } } }
function swing(p, pid) { if (!(SAVE.set.q > 0) && RB.obj.length > 60) return; RB.obj.push({ k: 'rkpick', x: p.x, y: p.y, t: 0, pid, upd(o) { if (o.t > 12) o.dead = 1; },
  draw(c, o) { const s = SPR['rk_pick_' + o.pid]; if (!s) return; const k = Math.min(1, o.t / 6), a = -1.3 + k * 1.7; c.save(); c.translate(Math.round(o.x + 2), Math.round(o.y - 20)); c.rotate(a); c.globalAlpha = o.t > 8 ? 1 - (o.t - 8) / 5 : 1; c.drawImage(s, -3, -12); c.restore(); c.globalAlpha = 1; } }); }
function fly(p, id, n, who) { const s = X.matSpr(id); RB.obj.push({ k: 'rkore', x: p.x, y: p.y - 10, t: 0, x0: p.x, y0: p.y - 10, id, upd(o) { const q = who && who.alive ? who : X.me(); if (!q) { o.dead = 1; return; } const k = Math.min(1, o.t / 34), e = k * k * (3 - 2 * k);
      o.x = o.x0 + (q.x - o.x0) * e; o.y = o.y0 + (q.y - 18 - o.y0) * e - Math.sin(k * Math.PI) * 26; if (SAVE.set.q > 0 && o.t % 3 === 0) pt(o.x, o.y, rnd(-.2, .2), rnd(-.3, .1), 12, [X.MAT[id].col, '#ffffff'], 1, 0, 1);
      if (k >= 1) { o.dead = 1; sparks(o.x, o.y, 6, 'gold', 1.4); } },
    draw(c, o) { if (s) c.drawImage(s, Math.round(o.x - 5), Math.round(o.y - 5)); } }); }
function reward(p, who) { const R = ROCK[p.rk], got = []; let y = p.y - 22;
  for (const [id, a, b] of R.drop) { let n = rndi(a, b); const B = who && who.s && who.s.wx; if (n > 0 && B && B.mat && chance(Math.min(.5, B.mat))) n++; if (n <= 0) continue; X.give(id, n); got.push([id, n]); }
  got.forEach(([id, n], i) => { setTimeout(() => { try { if (G.state === 'play' && !p._gone) fly(p, id, n, who); } catch (e) {} }, i * 140); label('+' + n + ' ' + oreName(id), p.x, y - i * 9, RCOLq(id)); });
  try { gainExp(R.exp); } catch (e) {} try { X.ev('mine'); X.ev('mine_' + p.rk); } catch (e) {}
  snd(R.glow ? 'rare' : 'ore'); if (R.glow) { ring(p.x, p.y - 8, p.rk === 'lumen' ? 'white' : 'ice'); if (p.rk === 'lumen') note('legend', TR('Rare find!', 'Temuan langka!'), oreName('mn_lumen'), 'wi:m:mn_lumen'); }
  MN.dirty = 1; }
const RCOLq = id => { const q = X.MAT[id] ? X.MAT[id].q : 0; return X.RCOL[q] || '#ffffff'; };
function mineHit(p, who) {
  if (!who || p.dead) return;                                  /* only a hero's own swing mines (no projectiles, no traps) */
  if (who.hs) { if (who.hs.has(p)) return; who.hs.add(p); }     /* one hit per swing */
  const R = ROCK[p.rk], local = !NET.on || who === X.me();
  if (NET.on && NET.role === 'guest') { tip('net', TR('Mining: solo, same-device co-op or host', 'Menambang: solo, co-op 1 HP, atau host'), p.x, p.y - 26); return; }
  if (!local) { snd('dull'); stoneFx(p, 2, 1); return; }
  const id = curPick(), m = WSm();
  if (!id) { snd('dull'); stoneFx(p, 2, 1); tip('nopk', TR('You need a pickaxe (Tio)', 'Butuh beliung (Tio)'), p.x, p.y - 26); return; }
  if ((m.pk[id] | 0) <= 0) { snd('dull'); tip('brk', TR('Pickaxe broken: repair at Tio', 'Beliung rusak: perbaiki di Tio'), p.x, p.y - 26, '#ff8a6a'); return; }
  const P = PICK[id];
  if (P.pow < R.hard) { snd('clink', .7); sparks(p.x, p.y - 8, 4, 'spark', 1.6); const need = minPickFor(R.hard); tip('hard' + p.rk, TR('Too hard: needs ', 'Terlalu keras: butuh ') + (need ? pickName(need) : '?'), p.x, p.y - 26, '#ff8a6a'); return; }
  const a = HITA || {}, strong = !!(a.fin || a.spc || a.heavy), dmg = Math.max(1, Math.round(P.dmg * (strong ? 1.5 : 1)));
  p.hp -= dmg; m.pk[id] = Math.max(0, (m.pk[id] | 0) - 1); MN.dirty = 1; if (p.x0 == null) p.x0 = p.x; p.sh = 8;
  snd('clink'); stoneFx(p, 6, 2.2); swing(p, id); G.shake = Math.max(G.shake || 0, 1.2); G.hitStop = Math.max(G.hitStop || 0, 1);
  const left = m.pk[id];
  if (left === 0) { label(TR('PICKAXE BROKE!', 'BELIUNG RUSAK!'), who.x, who.y - 34, '#ff6a5a'); snd('dull'); }
  else if (left <= Math.ceil(P.dur * .15) && left % 5 === 0) label(pickName(id) + ' ' + left + '/' + P.dur, who.x, who.y - 34, '#ffb07a');
  if (p.hp <= 0) { p.dead = true; p.hp = 0; p.rt = G.time + R.res * 60; snd('crumble'); stoneFx(p, 14, 2.8); dust(p.x, p.y, 8); G.shake = Math.max(G.shake || 0, 2.5); reward(p, who); }
  else { const f = p.hp / R.hp; p.k = 'rk_' + p.rk + (f <= .34 ? 2 : f <= .67 ? 1 : 0); } }
MN.hit = mineHit;

/* ---------- respawn, sparkle and glow ---------- */
{ const wt0 = RB.worldTick; RB.worldTick = function (L) { if (wt0) wt0.apply(this, arguments);
    if (!G.props || !G.props.length) return; const sim = !(NET.on && NET.role === 'guest'), q = SAVE.set.q > 0, cx = G.cam.x, vw = G.VW;
    for (const p of G.props) { if (!p.rk) continue;
      if (p.sh > 0) { p.sh--; p.x = p.x0 + (p.sh ? ((p.sh & 2) ? 1 : -1) : 0); }
      if (p.dead) { if (sim && p.rt && G.time >= p.rt) { p.dead = false; p.hp = ROCK[p.rk].hp; p.k = 'rk_' + p.rk + '0'; p.rt = 0; dust(p.x, p.y, 6); if (q) sparks(p.x, p.y - 8, 5, 'stone', 1.2); } continue; }
      if (q && ROCK[p.rk].glow && p.x > cx - 20 && p.x < cx + vw + 20 && (G.time + p.x) % (p.rk === 'lumen' ? 9 : 16) === 0) pt(p.x + rnd(-8, 8), p.y - rnd(4, 14), rnd(-.15, .15), rnd(-.5, -.2), 22, [ROCK[p.rk].fleck, '#ffffff'], 1, -.004, 1); } }; }
{ const wd0 = RB.worldDraw; RB.worldDraw = function (c, L) { if (wd0) wd0.apply(this, arguments); if (!(SAVE.set.q > 0) || !G.props) return;
    const cx = G.cam.x, vw = G.VW; c.globalCompositeOperation = 'lighter';
    for (const p of G.props) { if (!p.rk || p.dead) continue; const R = ROCK[p.rk]; if (!R.glow || p.x < cx - 30 || p.x > cx + vw + 30) continue; const g = glowSpr(R.glow); c.globalAlpha = (p.rk === 'lumen' ? .55 : .35) + Math.sin((G.time + p.x) * .06) * .12; c.drawImage(g, Math.round(p.x - 20), Math.round(p.y - 28)); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }; }

/* ---------- first pickaxe: every player starts with a wooden one ---------- */
MN.ensure = function () { try { const m = WSm(); if (!m.start) { m.start = 1; if (!m.pk.pk_wood) m.pk.pk_wood = PICK.pk_wood.dur; if (!m.eq) m.eq = 'pk_wood'; } } catch (e) {} };
MN.ensure();
{ const lg0 = window.loadGame; if (lg0) window.loadGame = function () { const r = lg0.apply(this, arguments); MN.ensure(); return r; }; }

/* =====================================================================
   TIO · TAB "TAMBANG"
   ===================================================================== */
const QCOL = i => QUAL[i][3];
const stLine = id => { const g = X.GEAR[id], s = g.st, out = []; if (g.slot === 'sword') out.push('Damage ' + SWORDS[id].atk); if (s.def) out.push(TR('Defense ', 'Defense ') + s.def); if (s.hp) out.push('HP +' + s.hp);
  if (SWORDS[id] && SWORDS[id].crit) out.push(TR('Critical +', 'Kritikal +') + Math.round(SWORDS[id].crit * 100) + '%'); if (s.crit) out.push(TR('Critical +', 'Kritikal +') + Math.round(s.crit * 100) + '%'); if (s.gold) out.push('Gold +' + Math.round(s.gold * 100) + '%'); if (s.holy) out.push(TR('Light heal', 'Cahaya pulih') + ' ' + Math.round(s.holy * 100) + '%');
  if (SWORDS[id] && SWORDS[id].elem === 'ice') out.push(TR('Ice: chills', 'Es: membekukan')); return out.join(' · '); };
function minePanel() { MN.ensure(); const U = MWU.ui, sub = U.mtab || 'pick', m = WSm(); let h = '';
  if (U.greet) h += X.npc('tio', 'Tio', TR('Bring me ore from the rocks out there. Better pickaxe, harder rock, better steel.', 'Bawakan bijih dari batu-batu di luar sana. Beliung makin bagus, batu makin keras, baja makin hebat.'));
  h += X.tabs([['forge', TR('Forge', 'Tempa')], ['up', 'Upgrade'], ['bag', TR('Materials', 'Material')], ['mine', TR('Mining', 'Tambang')]], 'mine', 'wttab');
  h += `<div class="row wseg">${X.B_('rbmt:pick', TR('Pickaxes', 'Beliung'), 'seg sm ' + (sub === 'pick' ? 'on' : ''))}${X.B_('rbmt:gear', TR('Mineral gear', 'Perlengkapan mineral'), 'seg sm ' + (sub === 'gear' ? 'on' : ''))}${X.B_('rbmt:rock', TR('Rocks guide', 'Panduan batu'), 'seg sm ' + (sub === 'rock' ? 'on' : ''))}</div>`;
  if (sub === 'pick') { const cur = curPick(); h += `<p class="rbm-note">${TR('The equipped pickaxe mines every rock you hit. Each hit costs 1 durability.', 'Beliung yang dipasang dipakai setiap kali kamu memukul batu. Setiap pukulan mengurangi 1 ketahanan.')}</p><ul class="items wl">`;
    for (const id of PKORD) { const P = PICK[id], own = m.pk[id] != null, d = m.pk[id] | 0, on = cur === id, can = X.can(P.rc), rocks = RKORD.filter(k => ROCK[k].hard <= P.pow).map(k => TR(...ROCK[k].n)).join(', ');
      const bar = own ? `<span class="rbm-bar"><i style="width:${Math.round(d / P.dur * 100)}%;background:${d / P.dur > .3 ? '#8ae04a' : '#ff8a5a'}"></i></span>` : '';
      let act = ''; if (!own) act = X.B_('rbpkc:' + id, TR('Forge', 'Tempa'), 'pri', !can);
      else { act = on ? `<span class="tag">${t('equipped')}</span>` : X.B_('rbpke:' + id, t('equip'), 'pri'); if (d < P.dur) { const rc = repairCost(id); act += X.B_('rbpkr:' + id, img('coin', 'ci') + rc + ' ' + TR('Repair', 'Perbaiki'), '', SAVE.gold < rc); } }
      h += `<li class="wr${own ? ' own' : ''}${on ? ' on' : ''}" style="--rc:${X.RCOL[P.q]}">${tile('rbpk:' + id)}<div class="tx"><b style="color:${X.RCOL[P.q]}">${esc(pickName(id))}</b><small>${TR('Power', 'Kekuatan')} ${P.pow} · Damage ${P.dmg} · ${TR('Durability', 'Ketahanan')} ${own ? d + '/' : ''}${P.dur}${bar}<br>${TR('Mines: ', 'Menambang: ')}${esc(rocks)}</small>${own ? '' : X.chips(P.rc)}</div><div class="acts">${act}</div></li>`; }
    h += '</ul>'; }
  else if (sub === 'gear') { h += `<p class="rbm-note">${TR('Every forge rolls a quality: ', 'Setiap tempaan mendapat kualitas acak: ')}${QUAL.map((q, i) => `<b style="color:${q[3]}">${TR(q[0], q[1])} ×${q[2]}</b>`).join(' · ')}. ${TR('Mineral gear never wears out.', 'Perlengkapan mineral tidak aus.')}</p>`;
    for (const Mt of METAL) { h += `<h4 class="rbm-h">${esc(TR(Mt.n[0], Mt.n[1]))}</h4><ul class="items wl">`;
      for (const s of ['sword', 'armor', 'helm']) { const id = 'mg_' + s + '_' + Mt.k, G0 = MG[id], own = X.owned(id), qi = qOf(id), R = own ? rerollCost(id) : G0.rc, ic = s === 'sword' ? 'sword:' + id : s === 'armor' ? 'armor:' + id : 'wi:g:' + id;
        const act = own ? `<span class="tag" style="color:${QCOL(qi)}">${esc(qName(id))}</span>` + X.B_('rbmre:' + id, TR('Reforge quality', 'Tempa ulang kualitas'), '', !X.can(R) || qi >= 4) : X.B_('rbmc:' + id, TR('Forge', 'Tempa'), 'pri', !X.can(R));
        h += `<li class="wr${own ? ' own' : ''}" style="--rc:${own ? QCOL(qi) : X.RCOL[Mt.q]}">${tile(ic)}<div class="tx"><b style="color:${X.RCOL[Mt.q]}">${esc(X.GEAR[id].n)}</b><small>${esc(stLine(id))} · ${TR('Durability: never wears out', 'Ketahanan: tidak aus')}${own ? '' : '<br>' + TR('Base stats, quality multiplies them.', 'Statistik dasar, dikali kualitas.')}</small>${(own && qi >= 4) ? '' : X.chips(R)}</div><div class="acts">${act}</div></li>`; }
      h += '</ul>'; } }
  else { h += `<p class="rbm-note">${TR('Rocks stand on the ground of the 50 world maps. A mined rock comes back after a while.', 'Batu ada di tanah 50 map dunia. Batu yang sudah ditambang muncul lagi setelah beberapa saat.')}</p><ul class="items wl">`;
    for (const k of RKORD) { const R = ROCK[k], need = minPickFor(R.hard), regs = []; for (let r = 0; r < 10; r++) if (rockWeights(r)[k] > 0) regs.push(r + 1);
      h += `<li class="wr" style="--rc:${R.fleck}">${tile('rbrk:' + k)}<div class="tx"><b style="color:${R.fleck}">${esc(TR(...R.n))}</b><small>HP ${R.hp} · ${TR('Hardness', 'Kekerasan')} ${R.hard} (${esc(pickName(need))}) · ${TR('Respawn', 'Muncul lagi')} ${R.res}${TR('s', ' dtk')}<br>${TR('Drops: ', 'Hasil: ')}${R.drop.map(d => esc(oreName(d[0])) + ' ' + (d[1] === d[2] ? d[1] : d[1] + '-' + d[2])).join(', ')} · ${TR('Regions ', 'Wilayah ')}${regs.length === 10 ? '1-10' : regs[0] + '-' + regs[regs.length - 1]}</small></div><div class="acts"><span class="tag">×${X.have(R.drop[0][0])}</span></div></li>`; }
    h += '</ul>'; }
  return X.panel('wi:s:ingot', TR('Tio the Master Blacksmith', 'Tio, Master Blacksmith'), h); }
MN.panel = minePanel;
{ const S0 = UI.S.wtio; UI.S.wtio = function () { if (MWU.ui && MWU.ui.ttab === 'mine') { try { return minePanel(); } catch (e) { console.error('[MINE] panel', e); MWU.ui.ttab = 'forge'; } }
    let h = S0.apply(this, arguments); try { const a = h.indexOf('<div class="row wtabs">'); if (a >= 0) { const b = h.indexOf('</div>', a); if (b > a) h = h.slice(0, b) + X.B_('wttab:mine', TR('Mining', 'Tambang'), 'seg') + h.slice(b); } } catch (e) {} return h; }; }
Object.assign(UIX, {
  rbmt(k) { MWU.ui.mtab = k; MWU.ui.greet = 0; this.show('wtio'); },
  rbpkc(id) { const P = PICK[id], m = WSm(); if (!P || m.pk[id] != null || !X.can(P.rc)) return; X.pay(P.rc); m.pk[id] = P.dur; m.eq = id; X.ev('craft'); saveGame(); snd('ore');
    MWU.forgeFx ? MWU.forgeFx('mn_iron', 0, () => { UI.note('legend', { t: TR('Forged', 'Berhasil ditempa'), s: pickName(id), ic: 'rbpk:' + id }); if (UI.cur === 'wtio') UI.show('wtio'); }) : this.show('wtio'); },
  rbpke(id) { const m = WSm(); if (m.pk[id] == null) return; m.eq = id; saveGame(); AU.sfx('equip'); this.show('wtio'); },
  rbpkr(id) { const m = WSm(), P = PICK[id]; if (!P || m.pk[id] == null) return; const c = repairCost(id); if (SAVE.gold < c || c <= 0) return; SAVE.gold -= c; m.pk[id] = P.dur; saveGame(); snd('clink'); UI.note('item', { t: TR('Repaired', 'Diperbaiki'), s: pickName(id) + ' ' + P.dur + '/' + P.dur, ic: 'rbpk:' + id }); this.show('wtio'); },
  rbmc(id) { const G0 = MG[id]; if (!G0 || X.owned(id) || !X.can(G0.rc)) return; X.pay(G0.rc); const q = rollQ(); WSm().ql[id] = q; X.grant(id);
    const w = X.WS(), who = MWU.ui.who || SAVE.char; if (G0.slot === 'helm' && !w.eq[who].helm) w.eq[who].helm = id;
    X.ev('craft'); saveGame(); X.refreshHeroes();
    MWU.forgeFx(id, 0, () => { UI.note(q >= 3 ? 'legend' : 'item', { t: TR('Forged', 'Berhasil ditempa') + ' · ' + TR(QUAL[q][0], QUAL[q][1]), s: X.GEAR[id].n, ic: G0.slot === 'sword' ? 'sword:' + id : G0.slot === 'armor' ? 'armor:' + id : 'wi:g:' + id }); if (q >= 3) snd('rare'); if (UI.cur === 'wtio') UI.show('wtio'); }); },
  rbmre(id) { const G0 = MG[id]; if (!G0 || !X.owned(id)) return; const R = rerollCost(id), m = WSm(), old = qOf(id); if (old >= 4 || !X.can(R)) return; X.pay(R);
    const q = Math.max(old, rollQ()); m.ql[id] = q; saveGame(); X.refreshHeroes();
    MWU.forgeFx(id, 0, () => { UI.note(q > old ? 'legend' : 'item', { t: q > old ? TR('Quality up!', 'Kualitas naik!') : TR('Quality kept', 'Kualitas tetap'), s: X.GEAR[id].n, ic: G0.slot === 'sword' ? 'sword:' + id : G0.slot === 'armor' ? 'armor:' + id : 'wi:g:' + id }); if (UI.cur === 'wtio') UI.show('wtio'); }); } });

/* the bag shows the pickaxe line, and the mineral list names Mining as the source */
const css = document.createElement('style'); css.textContent = `
.rbm-note{margin:4px 2px 6px;font:11px/1.4 var(--body);color:#cfc2a6}
.rbm-h{margin:8px 2px 2px;font:10px var(--disp);letter-spacing:.08em;color:#f6d98d}
.rbm-bar{display:inline-block;width:46px;height:5px;margin-left:6px;vertical-align:middle;background:#130a0d;box-shadow:0 0 0 1px #3d2b22}.rbm-bar i{display:block;height:100%}
`; document.head.appendChild(css);
}
/* ---------- 93b-visual.js ---------- */
/* =====================================================================
   VISUAL TOUCHES (major update) · light, cheap, preset aware
   · impact light: every hero hit lights up the spot for a few frames
     (Medium and High), coloured by the hero's arc / element
   · living air: slow motes of light, dust or embers drift through the
     world maps in the colour of the region (High only)
   Both draw cached glow sprites (no gradients per frame), skip anything
   off screen and keep a hard cap, so Low phones pay nothing.
   ===================================================================== */
{
const VX = RB.VIS = { hits: [], motes: [] };
const GL = {};
const glow = col => { if (GL[col]) return GL[col]; const c = mkCanvas(32, 32), x = ctx2d(c), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, col); g.addColorStop(.35, col.replace(/rgb\(([^)]+)\)/, 'rgba($1,.45)')); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return GL[col] = c; };
const ARCC = { sam: 'rgb(255,190,110)', sya: 'rgb(150,210,255)', fire: 'rgb(255,140,60)', ice: 'rgb(140,230,255)', dark: 'rgb(200,140,255)', gold: 'rgb(255,226,122)', shadow: 'rgb(190,120,255)', bolt: 'rgb(255,240,120)', white: 'rgb(255,255,255)' };
const REGC = ['rgb(200,255,160)', 'rgb(200,240,200)', 'rgb(190,150,255)', 'rgb(220,245,255)', 'rgb(255,220,150)', 'rgb(255,150,80)', 'rgb(255,190,170)', 'rgb(200,140,255)', 'rgb(255,250,210)', 'rgb(255,200,110)'];
const q = () => SAVE.set.q | 0;

{ const ad0 = RB.afterDeal; RB.afterDeal = function (pl, e, a, B, p, dealt) { if (ad0) ad0.apply(this, arguments);
    try { if (q() < 1 || !(dealt > 0)) return; if (VX.hits.length >= 10) VX.hits.shift(); const x = p ? p[0] : e.x, y = p ? p[1] : e.y - (e.h || 16) / 2, arc = (pl.s && pl.s.sw && (pl.s.sw.elem || pl.s.sw.arc)) || pl.arc || pl.ch;
      VX.hits.push({ x, y, t: 0, l: pl._rbCrit || (a && (a.fin || a.spc)) ? 12 : 7, s: pl._rbCrit ? 1.6 : 1, c: ARCC[arc] || ARCC.white }); } catch (er) {} }; }

const st = () => G.lvl && STAGES[G.lvl.i];
{ const wt0 = RB.worldTick; RB.worldTick = function (L) { if (wt0) wt0.apply(this, arguments);
    for (let i = VX.hits.length - 1; i >= 0; i--) if (++VX.hits[i].t > VX.hits[i].l) VX.hits.splice(i, 1);
    const S = st(), M = VX.motes; if (q() < 2 || !S || !S.w || S.r == null || G.state !== 'play') { if (M.length) M.length = 0; return; }
    const cx = G.cam.x, cy = G.cam.y, vw = G.VW, vh = G.VH;
    while (M.length < 14) M.push({ x: cx + rnd(0, vw), y: cy + rnd(0, vh), vx: rnd(-.12, .12), vy: rnd(-.18, -.04), ph: rnd(TAU), s: chance(.25) ? 2 : 1 });
    for (const m of M) { m.x += m.vx + Math.sin((G.time + m.ph * 40) * .02) * .08; m.y += m.vy; m.ph += .01;
      if (m.x < cx - 10 || m.x > cx + vw + 10 || m.y < cy - 10 || m.y > cy + vh + 10) { m.x = cx + rnd(0, vw); m.y = cy + vh + rnd(0, 8); } } }; }

{ const wd0 = RB.worldDraw; RB.worldDraw = function (c, L) { if (wd0) wd0.apply(this, arguments);
    try { if (q() < 1) return; c.globalCompositeOperation = 'lighter';
      for (const h of VX.hits) { const k = 1 - h.t / h.l, g = glow(h.c), r = Math.round(14 * h.s * (1 + h.t / h.l * .6)); c.globalAlpha = .5 * k; c.drawImage(g, Math.round(h.x - r), Math.round(h.y - r), r * 2, r * 2); }
      const S = st(); if (VX.motes.length && S && S.r != null) { const col = REGC[S.r] || REGC[0], g = glow(col);
        for (const m of VX.motes) { const a = .35 + Math.sin(m.ph * 3) * .25; c.globalAlpha = a * .6; c.drawImage(g, Math.round(m.x - 4), Math.round(m.y - 4), 8, 8); c.globalAlpha = a; c.fillStyle = col; c.fillRect(Math.round(m.x), Math.round(m.y), m.s, m.s); } }
    } catch (e) {} c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }; }
{ const sl0 = window.startLevel; window.startLevel = async function () { VX.hits.length = 0; VX.motes.length = 0; return sl0.apply(this, arguments); }; }
}
/* ---------- 94-fixes.js ---------- */
/* =====================================================================
   STABILITY FIXES (major update)
   1. A summoned or spawned enemy whose art sheet was not baked for this
      level (Enemy.anim: S undefined) crashed the frame loop. The loader
      now bakes summon arts (build hook 8); as a safety net the missing
      sheet is baked on the spot.
   ===================================================================== */
{ const sp0 = window.spawnEnemy;
  window.spawnEnemy = function (type, x, y, o) { const c = ENEMY[type];
    if (c && !c.dragon && !c.vk && c.art && !ESHEET[c.art]) {
      try { const B = enemyArtJob(c.art); let n = 0; while (!bakeStep(B, 4096) && n++ < 4000); ESHEET[c.art] = sheetOf(B); console.warn('[FIX] baked missing enemy art', c.art); }
      catch (e) { console.warn('[FIX] could not bake art for', type, e); } }
    return sp0.apply(this, arguments); }; }

/* 2. Touch controls that sometimes stopped responding. If the browser loses a
      pointerup (an overlay, a full-screen switch or a system gesture in the
      middle of a touch), the joystick or a button stayed "held" by a finger
      that no longer exists: the joystick then refused every new touch.
      When the last finger leaves the screen nothing can still be held, so
      every stale touch state is released; and a joystick finger that has been
      silent for 1.5 s gives the stick to a new touch on the left half. */
{ let jmove = 0;
  const releaseAll = () => { try { const P = UI.ptr || {}; for (const k in P) IN.release(0, P[k]); if (IN.tj.id !== -1) { IN.tj.id = -1; IN.tj.mx = IN.tj.my = 0; } UI.touchReset && UI.touchReset(); } catch (e) {} };
  RB.touchRelease = releaseAll;
  const end = e => { if (e.touches && e.touches.length === 0) releaseAll(); };
  addEventListener('touchend', end, { capture: true, passive: true }); addEventListener('touchcancel', end, { capture: true, passive: true });
  addEventListener('pointermove', e => { if (e.pointerId === IN.tj.id) jmove = performance.now(); }, { capture: true, passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || IN.tj.id === -1 || IN.tj.id === e.pointerId) return; if (performance.now() - jmove < 1500) return;
    try { const T = document.getElementById('touch'); if (!T || !T.contains(e.target) || e.target.closest('[data-k]')) return; const r = UI.tchRect(), L = toLogical(e.clientX, e.clientY); if (L[0] - r.left < r.width * .5) { IN.tj.id = -1; IN.tj.mx = IN.tj.my = 0; } } catch (er) {} }, { capture: true, passive: true });
  addEventListener('pointerdown', e => { if (e.pointerId === IN.tj.id) jmove = performance.now(); }, { passive: true }); }

/* 3. Progress kept when the phone closes the game: when the page is hidden
      (home button, app switch, screen off) any change not yet written is
      saved at once. The cloud copy is already flushed by the game itself. */
{ const flushLocal = () => { try { if (typeof SAVE === 'undefined') return; if (JSON.stringify(SAVE) !== MEM) saveGame(); } catch (e) {} };
  RB.flushLocal = flushLocal;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushLocal(); });
  addEventListener('pagehide', flushLocal);
  setInterval(() => { if (typeof G !== 'undefined' && G.state === 'play') flushLocal(); }, 45000); }
/* ---------- 95-fullscreen.js ---------- */
/* =====================================================================
   FULL SCREEN FROM THE FIRST TOUCH
   What a browser allows: a page may enter full screen only inside a touch.
   So in a browser tab the earliest possible moment is the player's first
   tap; with no tap at all it is only possible in the installed app
   (manifest display: fullscreen), which opens full screen by itself.

   The game already had the "MULAI FULLSCREEN" gate. This part closes the gaps:
   - every tap, on every screen, puts the game back in full screen when it is
     not (before: only after the gate or a play button had been used, and it
     gave up for good after three refusals);
   - when the browser refuses (in-app browsers of chat apps often do), the
     player is told why and gets a working way out: open in Chrome, or
     install the game as an app;
   - an Install button on the title screen and in the settings.
   The player's own switch (Settings > auto full screen) is respected.
   ===================================================================== */
{ const Dc = document, El = Dc.documentElement, mq = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const fsEl = () => Dc.fullscreenElement || Dc.webkitFullscreenElement || null;
  /* the Android app (Trusted Web Activity) opens the site with an android-app:// referrer; it runs in native immersive mode */
  try { if (/^android-app:\/\//.test(document.referrer || '') || /[?&]src=twa\b/.test(location.search)) sessionStorage.setItem('ds_twa', '1'); } catch (e) {}
  const isTWA = () => { try { return sessionStorage.getItem('ds_twa') === '1'; } catch (e) { return false; } };
  const installed = () => isTWA() || mq('(display-mode: fullscreen)') || mq('(display-mode: standalone)') || navigator.standalone === true;
  RB.isTWA = isTWA; RB.installed = installed;
  const canFS = () => !!(El.requestFullscreen || El.webkitRequestFullscreen) && Dc.fullscreenEnabled !== false && Dc.webkitFullscreenEnabled !== false;
  const isTouch = () => !!UI.isTouch || mq('(pointer:coarse)');
  const autoOn = () => { try { const v = SAVE.set.autoFS; return v !== 0 && v !== false; } catch (e) { return true; } };
  const android = /Android/i.test(navigator.userAgent || ''), ios = /iP(hone|od|ad)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const FS = RB.FS = { fails: 0, hold: 0, shown: false, closed: false, prompt: null, t: 0 };
  const SENS_A = /^(login|logout|sign|google|invite|pvinvite|pvcopy|copy|pxcopy|share|link|unlink|export|import|del|rbinstall|rbfsx)/i, SENS_T = /google|login|logout|keluar akun|bagikan|share|salin|copy|undang|invite/i;
  FS.state = () => installed() ? 'app' : fsEl() ? 'on' : !isTouch() ? 'desktop' : !autoOn() ? 'off' : !canFS() || FS.shown ? 'refused' : 'wait';
  function bar() { let b = Dc.getElementById('rbfs'); if (!b) { b = Dc.createElement('div'); b.id = 'rbfs'; b.className = 'rbfs'; Dc.body.appendChild(b); } return b; }
  function hide() { FS.shown = false; const b = Dc.getElementById('rbfs'); if (b) b.classList.remove('on'); }
  function show() { if (FS.closed || installed() || fsEl()) return; FS.shown = true; const b = bar(), url = location.href.replace(/^https?:\/\//, '').replace(/#.*$/, '');
    const chrome = android && /^https?:$/.test(location.protocol) ? `<a class="btn" href="intent://${url}#Intent;scheme=https;package=com.android.chrome;end">${TR('Open in Chrome', 'Buka di Chrome')}</a>` : '';
    b.innerHTML = `<span>${ios ? TR('This browser has no full screen. Tap Share, then Add to Home Screen: the game then opens full screen by itself.', 'Browser ini tidak punya layar penuh. Ketuk Bagikan, lalu Tambahkan ke Layar Utama: game akan terbuka layar penuh sendiri.') : TR('This browser refused full screen. Open the game in Chrome, or install it: the installed game opens full screen by itself.', 'Browser ini menolak layar penuh. Buka game di Chrome, atau pasang sebagai aplikasi: game yang terpasang terbuka layar penuh sendiri.')}</span>${chrome}${ios ? '' : `<button data-a="rbinstall">${TR('Install', 'Pasang aplikasi')}</button>`}<button data-a="rbfsx" aria-label="close">×</button>`; b.classList.add('on'); }
  function tap(e) { if (e.type === 'pointerup' && e.pointerType === 'mouse') return; if (!isTouch() || !autoOn() || installed()) return; if (fsEl()) { if (FS.shown) hide(); return; }
    const tg = e.target; if (!tg || !tg.closest) return; if (tg.closest('input,textarea,select,[contenteditable="true"],#fsgate,#bootx,#rbfs,#rbfsr,#rbstart,.px-zoom,.rbcf,#dsac')) return;
    const el = tg.closest('[data-a],button,a'); if (el) { if (el.tagName === 'A' && el.getAttribute('href')) return; const a = (el.dataset && el.dataset.a) || ''; if ((a && SENS_A.test(a)) || SENS_T.test(el.textContent || '')) return; }
    if (!canFS()) { show(); return; }
    if (performance.now() < FS.hold) return;
    try { UI.autoFull(); } catch (er) {}                 /* arms the game's own keeper and asks for full screen inside this tap */
    clearTimeout(FS.t); FS.t = setTimeout(() => { if (fsEl()) { FS.fails = 0; hide(); } else if (++FS.fails >= 3) { FS.fails = 0; FS.hold = performance.now() + 20000; show(); } }, 900); }
  addEventListener('pointerup', tap, { capture: true, passive: true }); addEventListener('touchend', tap, { capture: true, passive: true }); addEventListener('click', tap, true);
  Dc.addEventListener('fullscreenchange', () => { if (fsEl()) { FS.fails = 0; hide(); } }); Dc.addEventListener('webkitfullscreenchange', () => { if (fsEl()) { FS.fails = 0; hide(); } });
  /* installing: the browser hands over a prompt when the game can be installed */
  addEventListener('beforeinstallprompt', e => { try { e.preventDefault(); } catch (er) {} FS.prompt = e; try { UI.refreshIf('title'); UI.refreshIf('settings'); } catch (er) {} });
  addEventListener('appinstalled', () => { FS.prompt = null; hide(); try { UI.toast(TR('Installed', 'Terpasang'), TR('Open the game from its icon: it starts in full screen.', 'Buka game dari ikonnya: langsung layar penuh.')); UI.refreshIf('title'); } catch (er) {} });
  UIX.rbinstall = function () { const p = FS.prompt;
    if (p && p.prompt) { try { p.prompt(); if (p.userChoice) p.userChoice.then(r => { if (r && r.outcome === 'accepted') FS.prompt = null; UI.refreshIf('title'); }, () => {}); } catch (e) {} return; }
    UI.toast(TR('Install the game', 'Pasang game'), ios ? TR('Tap Share, then Add to Home Screen.', 'Ketuk Bagikan, lalu Tambahkan ke Layar Utama.') : TR('Open the Chrome menu (⋮), then Install app or Add to Home screen.', 'Buka menu Chrome (⋮), lalu Instal aplikasi atau Tambahkan ke layar utama.')); };
  UIX.rbfsx = function () { FS.closed = true; hide(); };
  /* title screen: an Install chip on phones while the game is not installed */
  { const t1 = UI.S.title; UI.S.title = function () { const h = t1.apply(this, arguments); if (!isTouch() || installed()) return h; const b = `<button class="lbchip pxchip rbichip" data-a="rbinstall">${img('star', 'fl')}${TR('Install app', 'Pasang aplikasi')}</button>`, k = h.indexOf('<button class="lbchip'); return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h + b; }; }
  /* settings: what the screen is doing now, and the install button */
  { const s1 = UI.S.settings; UI.S.settings = function () { let h = s1.apply(this, arguments); const st = FS.state(); if (st === 'desktop') return h;
      const tx = { app: TR('Installed app: full screen from the start.', 'Aplikasi terpasang: layar penuh sejak dibuka.'), on: TR('Full screen is on.', 'Layar penuh aktif.'), off: TR('Auto full screen is switched off above.', 'Layar penuh otomatis dimatikan di atas.'), refused: TR('This browser refused full screen. Open in Chrome or install the game.', 'Browser ini menolak layar penuh. Buka di Chrome atau pasang game.'), wait: TR('Full screen starts at your next tap.', 'Layar penuh aktif pada ketukan berikutnya.') }[st];
      const row = `<div class="row rbfs-set"><span class="sum">${TR('Full screen', 'Layar penuh')}: ${tx}</span>${st === 'app' ? '' : `<button data-a="rbinstall">${TR('Install app', 'Pasang aplikasi')}</button>`}</div>`, k = h.lastIndexOf('<div class="row end">'); return k > 0 ? h.slice(0, k) + row + h.slice(k) : h + row; }; }
  css.textContent += `
#rbfs{position:fixed;left:50%;top:calc(6px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:240;display:none;align-items:center;gap:8px;max-width:min(94vw,640px);padding:7px 9px;background:rgba(20,10,13,.96);border:2px solid #f6d98d;box-shadow:0 0 0 2px #070405,0 6px 18px rgba(0,0,0,.6);color:#f3ead7;font:12px/1.35 var(--body)}
#rbfs.on{display:flex}#rbfs span{flex:1;min-width:0}#rbfs button,#rbfs a.btn{flex:none;font:9px var(--disp);padding:7px 8px;background:#e6b65c;color:#1a0d05;border:0;text-decoration:none;cursor:pointer;white-space:nowrap}#rbfs button[data-a="rbfsx"]{background:#26151a;color:#f3ead7;font-size:13px;padding:4px 8px}
html .lbchip.rbichip{top:calc(134px + env(safe-area-inset-top,0px));border-color:#8ae0a0;color:#d8ffe0;box-shadow:0 0 0 2px #070405,0 0 12px rgba(138,224,160,.3)}
html.shortH .lbchip.rbichip{top:calc(112px + env(safe-area-inset-top,0px))}
.rbfs-set{flex-wrap:wrap;gap:6px}
`; }
/* ---------- 95b-start.js ---------- */
/* =====================================================================
   START FLOW: MULAI BERMAIN -> full screen -> loading -> main menu

   1. The game opens on the start screen with one button, MULAI BERMAIN.
      (The game keeps loading behind it, so the wait afterwards is short.)
   2. The tap asks the browser for full screen inside that same tap; this
      is the only moment a browser allows it.
   3. The loading screen appears, with its progress bar and a moving
      loading emblem, already in full screen.
   4. When loading ends the main menu opens by itself: no second tap.
   Full screen counts as on only after the browser confirms it. If the
   browser refuses, a small panel offers Try again (its own tap) and
   Continue without full screen. Browsers without the Full-screen API
   (iPhone) get the page pinned to the whole window instead.
   The installed app (manifest display: fullscreen) and the Android APK
   (Trusted Web Activity, native immersive mode) skip all of this: they
   are full screen before the page even loads.
   ===================================================================== */
{ const Dc = document, El = Dc.documentElement;
  const fsEl = () => Dc.fullscreenElement || Dc.webkitFullscreenElement || null;
  const canFS = () => !!(El.requestFullscreen || El.webkitRequestFullscreen) && Dc.fullscreenEnabled !== false && Dc.webkitFullscreenEnabled !== false;
  const autoOn = () => { try { const v = SAVE.set.autoFS; return v !== 0 && v !== false; } catch (e) { return true; } };
  const ID = (() => { let l = ''; try { l = (JSON.parse(localStorage.getItem('samsya_dragon_slayer_v2') || 'null') || {}).set.lang || ''; } catch (e) {} return (l || (navigator.language || '')).toLowerCase().indexOf('id') === 0; })();
  const tx = (en, id) => ID ? id : en;
  const ST = RB.START = { shown: false, tapped: false, state: '' };
  const boot = Dc.getElementById('bootx');
  function request() { let p; try { p = El.requestFullscreen ? El.requestFullscreen({ navigationUI: 'hide' }) : (El.webkitRequestFullscreen(), null); } catch (e) { p = Promise.reject(e); }
    return new Promise(res => { let done = false; const fin = ok => { if (done) return; done = true; Dc.removeEventListener('fullscreenchange', chg); Dc.removeEventListener('webkitfullscreenchange', chg); res(ok); };
      const chg = () => { if (fsEl()) fin(true); }; Dc.addEventListener('fullscreenchange', chg); Dc.addEventListener('webkitfullscreenchange', chg);
      if (p && p.then) p.then(() => setTimeout(() => fin(!!fsEl()), 60), () => fin(false)); setTimeout(() => fin(!!fsEl()), 1500); }); }
  function after(ok) { ST.state = ok ? 'on' : 'refused'; try { if (ok) tryLock(); } catch (e) {} try { resize(); setTimeout(() => { try { resize(); } catch (e) {} }, 250); } catch (e) {}
    if (ok) { hidePanel(); return; } showPanel(); }
  function pseudo() { El.classList.add('rb-pfs'); try { window.scrollTo(0, 1); resize(); } catch (e) {} }
  /* the start screen */
  function gate() { const g = Dc.createElement('div'); g.id = 'rbstart'; g.innerHTML = `<button type="button" class="rbs-go"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3z"/></svg><b>${tx('START PLAYING', 'MULAI BERMAIN')}</b></button><small>${canFS() ? tx('The game opens in full screen', 'Game dibuka dalam layar penuh') : tx('Tap to start', 'Ketuk untuk mulai')}</small>`;
    g.querySelector('.rbs-go').addEventListener('click', go);
    const ex = Dc.createElement('div'); ex.className = 'rbs-extra'; g.appendChild(ex); extras(ex); return g; }
  /* the only way to be full screen from the very first second is an installed game (or the APK):
     offer it here with one tap, and lead players out of chat-app mini browsers */
  const UA = navigator.userAgent || '', ANDROID = /Android/i.test(UA);
  const IN_APP = /; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|Twitter|MicroMessenger|GSA\//i.test(UA);
  const chromeHref = () => 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end';
  ST.inApp = IN_APP;
  function extras(ex) { if (!ex) ex = Dc.querySelector('#rbstart .rbs-extra'); if (!ex) return; let h = '';
    if (ANDROID && IN_APP) h += `<a class="rbs-alt" href="${chromeHref()}">${tx('Open in Chrome (full screen)', 'Buka di Chrome (layar penuh)')}</a>`;
    if (RB.FS && RB.FS.prompt) h += `<button type="button" class="rbs-alt rbs-inst">${tx('Install game · always full screen', 'Pasang game · selalu layar penuh')}</button>`;
    ex.innerHTML = h; const ib = ex.querySelector('.rbs-inst');
    if (ib) ib.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); const pr = RB.FS && RB.FS.prompt; if (!pr || !pr.prompt) return;
      try { pr.prompt(); if (pr.userChoice) pr.userChoice.then(r => { if (r && r.outcome === 'accepted') { RB.FS.prompt = null; extras(); } }, () => {}); } catch (er) {} }); }
  ST.extras = () => extras();
  addEventListener('beforeinstallprompt', () => setTimeout(() => extras(), 0));
  addEventListener('appinstalled', () => setTimeout(() => extras(), 0));
  function go(e) { if (e) { e.preventDefault(); e.stopPropagation(); } if (ST.tapped) return; ST.tapped = true;
    try { AU.init && AU.init(); } catch (er) {}
    let pr = null; if (canFS() && !fsEl()) { ST.state = 'asking'; pr = request(); } else if (!fsEl()) pseudo();   /* asked inside the tap, before anything else */
    window.DS_FSGATE = { tapped: true };                                                 /* the boot screen goes on to the menu by itself when loading ends */
    const g = Dc.getElementById('rbstart'); if (g) { g.classList.add('out'); setTimeout(() => g.remove(), 380); }
    if (boot) boot.classList.remove('rb-wait');
    if (pr) pr.then(after); else if (fsEl()) after(true); else { ST.state = 'pseudo'; try { resize(); } catch (er) {} } }
  /* refused: try again (its own tap) or go on without full screen */
  function showPanel() { let p = Dc.getElementById('rbfsr'); if (!p) { p = Dc.createElement('div'); p.id = 'rbfsr'; Dc.body.appendChild(p); }
    p.innerHTML = `<span>${tx('The browser did not allow full screen.', 'Browser belum mengizinkan layar penuh.')}</span><button type="button" data-k="retry">${tx('Try again', 'Coba lagi')}</button><button type="button" data-k="skip">${tx('Continue without', 'Lanjut tanpa layar penuh')}</button>${ANDROID ? `<a class="rbs-chrome" href="${chromeHref()}">${tx('Open in Chrome', 'Buka di Chrome')}</a>` : ''}`;
    p.querySelector('[data-k="retry"]').addEventListener('click', ev => { ev.stopPropagation(); if (!canFS()) { pseudo(); hidePanel(); return; } p.classList.add('busy'); request().then(ok => { p.classList.remove('busy'); after(ok); }); });
    p.querySelector('[data-k="skip"]').addEventListener('click', ev => { ev.stopPropagation(); pseudo(); hidePanel(); ST.state = 'skipped'; try { RB.FS.hold = performance.now() + 60000; } catch (er) {} });
    p.classList.add('on'); }
  function hidePanel() { const p = Dc.getElementById('rbfsr'); if (p) p.remove(); }
  ST.retryPanel = showPanel;
  /* a smooth loading emblem inside the loading screen */
  if (boot) { const f = boot.querySelector('.bx-foot'); if (f && !f.querySelector('.rbs-spin')) { const s = Dc.createElement('div'); s.className = 'rbs-spin'; s.innerHTML = '<i></i><i></i><i></i><b></b>'; f.insertBefore(s, f.firstChild); } }
  const app = RB.installed && RB.installed();
  if (boot && !app && autoOn() && !fsEl()) {
    ST.shown = true; boot.classList.add('rb-wait'); boot.appendChild(gate());
    const old = Dc.getElementById('fsgate'); if (old) old.remove();                  /* the older phone-only gate is replaced by this one */
  }
  /* inside the APK the Android system keeps the game immersive; the page must not use the Full-screen API on top of it */
  if (RB.isTWA && RB.isTWA()) window.DS_FSGATE = { tapped: true };                  /* no start tap needed: loading goes straight on to the menu */
  if (RB.isTWA && RB.isTWA()) Dc.addEventListener('DOMContentLoaded', () => { try { UI.goFull = () => Promise.resolve(true); UI.autoFull = () => {}; } catch (e) {} });
  Dc.addEventListener('fullscreenchange', () => { if (fsEl()) hidePanel(); });
  css.textContent += `
#bootx.rb-wait .bx-foot{visibility:hidden}
#rbstart{position:absolute;left:0;right:0;bottom:max(calc(6 * var(--vh,1vh)),env(safe-area-inset-bottom,0px));z-index:5;display:flex;flex-direction:column;align-items:center;gap:10px;transition:opacity .35s,transform .35s}
#rbstart.out{opacity:0;transform:translateY(10px);pointer-events:none}
#rbstart .rbs-go{display:flex;align-items:center;gap:12px;font-family:"Press Start 2P","Courier New",monospace;font-size:clamp(11px,3.8vmin,17px);letter-spacing:.06em;color:#1a0d05;padding:0 26px;min-height:58px;background:linear-gradient(180deg,#ffe8ad,#e6b65c 60%,#b98a2e);border:3px solid #1a0d05;box-shadow:0 0 0 3px #e6b65c,0 6px 0 #5a2f08,0 0 26px rgba(230,182,92,.55);cursor:pointer;animation:rbsPulse 1.6s ease-in-out infinite;touch-action:manipulation}
#rbstart .rbs-go svg{width:18px;height:18px}
#rbstart small{font-family:"Pixelify Sans","Trebuchet MS",sans-serif;font-size:clamp(12px,3.2vmin,15px);color:#f6efe2;text-shadow:0 2px 0 #000;opacity:.85}
@keyframes rbsPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
.bx-foot .rbs-spin{position:relative;width:34px;height:34px;margin:0 auto 6px}
.rbs-spin i{position:absolute;top:0;right:0;bottom:0;left:0;inset:0;border:3px solid transparent;border-top-color:#e6b65c;border-radius:50%;animation:rbsSpin 1.1s linear infinite}
.rbs-spin i:nth-child(2){top:5px;right:5px;bottom:5px;left:5px;inset:5px;border-top-color:#c58cff;animation-duration:1.6s;animation-direction:reverse}
.rbs-spin i:nth-child(3){top:10px;right:10px;bottom:10px;left:10px;inset:10px;border-top-color:#7ad4ff;animation-duration:.9s}
.rbs-spin b{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:#f6d98d;box-shadow:0 0 8px #ffb030;animation:rbsGlow 1.2s ease-in-out infinite}
@keyframes rbsSpin{to{transform:rotate(360deg)}}@keyframes rbsGlow{50%{opacity:.35;transform:scale(.6)}}
#bootx .bx-bar i{transition:width .35s ease-out}
#rbfsr{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:275;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:min(94vw,560px);padding:8px 10px;background:rgba(20,10,13,.97);border:2px solid #f6d98d;box-shadow:0 0 0 2px #070405;color:#f3ead7;font:12px/1.35 var(--body,sans-serif)}
#rbstart .rbs-extra{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#rbstart .rbs-alt{font-family:"Press Start 2P","Courier New",monospace;font-size:clamp(8px,2.6vmin,11px);letter-spacing:.04em;padding:10px 14px;background:rgba(20,10,13,.92);color:#ffe8ad;border:2px solid #e6b65c;text-decoration:none;cursor:pointer;touch-action:manipulation}
#rbstart .rbs-inst{border-color:#8ae0a0;color:#d8ffe0}
#rbfsr a.rbs-chrome{font:9px var(--disp,monospace);padding:8px 9px;background:#8ae0a0;color:#0b1a10;text-decoration:none}
#rbfsr button{font:9px var(--disp,monospace);padding:8px 9px;background:#e6b65c;color:#1a0d05;border:0;cursor:pointer}#rbfsr button[data-k="skip"]{background:#26151a;color:#f3ead7}#rbfsr.busy{opacity:.6;pointer-events:none}
@media (prefers-reduced-motion:reduce){#rbstart .rbs-go,.rbs-spin i,.rbs-spin b{animation:none}}
`; }
/* ---------- 96-perf.js ---------- */
/* =====================================================================
   PERFORMANCE + GRAPHICS PRESETS + FULL SCREEN DETAILS

   Measured before this change (Chrome, phone size, CPU slowed 6x):
     every pixel-font label was drawn letter by letter, four times per
     letter (three shadow passes + the letter), on every frame. In the hub
     maps that was most of the frame:
       Lobby World      723 image draws per frame, 464 of them text
       Hall of Legends  423 image draws per frame, 288 of them text
   Fix at the root: a label that is drawn again is kept as one ready image
   and drawn with a single call. Same pixels, same colours.
   ===================================================================== */
{ const T0 = RB.txt0 = window.txt, CACHE = new Map(), SEEN = new Map(), MAX = 700;
  const norm = s => String(s).toUpperCase().replace(/’/g, "'");
  window.txt = function (ctx, s, x, y, col = '#fff', sc = 1, al = 0, sh = '#000') {
    if (typeof col !== 'string' || (sh && typeof sh !== 'string') || !ctx || !ctx.drawImage) return T0.apply(this, arguments);
    const S = norm(s), key = S + '\u0001' + col + '\u0001' + sc + '\u0001' + (sh || '');
    let cv = CACHE.get(key);
    if (!cv) { const n = (SEEN.get(key) | 0) + 1; if (n < 2) { SEEN.set(key, n); if (SEEN.size > 4000) SEEN.clear(); return T0.apply(this, arguments); }   /* one-off text (a damage number) is not worth an image */
      SEEN.delete(key); const w = txtW(S, sc); cv = mkCanvas(Math.max(1, w + sc + 1), 5 * sc + sc + 1); const c2 = ctx2d(cv); T0(c2, S, 0, 0, col, sc, 0, sh); cv.tw = w;
      CACHE.set(key, cv); if (CACHE.size > MAX) CACHE.delete(CACHE.keys().next().value); }
    else { CACHE.delete(key); CACHE.set(key, cv); }                                  /* keep the most recent at the end */
    const w = cv.tw; x = Math.round(al === 1 ? x - w / 2 : al === 2 ? x - w : x); y = Math.round(y); ctx.drawImage(cv, x, y); };
  RB.txtCache = { size: () => CACHE.size, clear: () => { CACHE.clear(); SEEN.clear(); } }; }

/* ---------- graphics presets: Low / Medium / High set the existing switches together ---------- */
const PRESETS = { low: { q: 0, rbFps: 30, rbFx: 0 }, medium: { q: 1, rbFps: 60, rbFx: 1 }, high: { q: 2, rbFps: 60, rbFx: 2 } };
const PNAME = { low: ['Low', 'Rendah'], medium: ['Medium', 'Sedang'], high: ['High', 'Tinggi'] };
RB.PRESETS = PRESETS;
RB.presetNow = function () { const s = SAVE.set; for (const k in PRESETS) { const P = PRESETS[k]; if ((s.q | 0) === P.q && (s.rbFps || 60) === P.rbFps && (s.rbFx == null ? 1 : s.rbFx) === P.rbFx && !s.rbBat) return k; } return ''; };
RB.applyPreset = function (k, byUser) { const P = PRESETS[k]; if (!P) return; Object.assign(SAVE.set, P); SAVE.set.rbBat = 0; if (byUser) { SAVE.set.rbPresetUser = 1; SAVE.set.rbAutoLow = 0; } try { RB.applyPerf(); } catch (e) {} try { saveGame(); } catch (e) {} };
RB.lowEnd = function () { const mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency, touch = !!UI.isTouch || (matchMedia && matchMedia('(pointer:coarse)').matches); return !!((mem && mem <= 3) || (touch && cores && cores <= 4)); };
/* PERF5: strong devices (8 GB+ and 8+ cores reported) start on High; everything that is not low-end and not strong stays on Medium */
RB.highEnd = function () { const mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency; return !RB.lowEnd() && !!(mem && mem >= 8 && cores && cores >= 8); };
/* first start on a weak phone: Low, once. A player who picked a preset or changed the old quality switch keeps it. */
try { if (SAVE.set.rbPresetUser !== 1 && SAVE.set.rbAutoGfx == null) { SAVE.set.rbAutoGfx = 1; if (RB.lowEnd()) RB.applyPreset('low'); else if (RB.highEnd()) RB.applyPreset('high'); } } catch (e) {}
UIX.rbpreset = function (k) { RB.applyPreset(k, true); this.rerender(); };
UIX.rbshowfps = function () { SAVE.set.rbShowFps = SAVE.set.rbShowFps ? 0 : 1; saveGame(); fpsEl(); this.rerender(); };

/* ---------- live FPS counter (counts frames that were really drawn) ---------- */
const FPSC = { n: 0, t: performance.now(), v: 0 };
function fpsEl() { let e = document.getElementById('rbfpsc'); if (!SAVE.set.rbShowFps) { if (e) e.remove(); return null; } if (!e) { e = document.createElement('div'); e.id = 'rbfpsc'; document.body.appendChild(e); } return e; }
{ const d0 = window.drawScreen; let drawn = 0; window.drawScreen = function () { drawn++; return d0.apply(this, arguments); }; RB.frames = () => drawn; }
setInterval(() => { const n = performance.now(), dt = n - FPSC.t; FPSC.v = Math.round(RB.frames ? (RB.frames() - (FPSC.f0 || 0)) * 1000 / dt : 0); FPSC.f0 = RB.frames ? RB.frames() : 0; FPSC.t = n; RB.fps = FPSC.v;
  const e = fpsEl(); if (e) { e.textContent = FPSC.v + ' FPS'; e.className = FPSC.v >= 50 ? 'ok' : FPSC.v >= 28 ? 'mid' : 'bad'; } }, 500);

/* ---------- settings: preset row + FPS counter switch ---------- */
{ const s0 = UI.S.settings; UI.S.settings = function () { let h = s0.apply(this, arguments); const cur = RB.presetNow();
    const row = `<div class="row rbps"><span class="lb">${TR('Graphics', 'Grafis')}</span>${Object.keys(PRESETS).map(k => `<button class="seg ${cur === k ? 'on' : ''}" data-a="rbpreset:${k}">${TR(...PNAME[k])}</button>`).join('')}${cur ? '' : `<span class="hint">${TR('custom', 'kustom')}</span>`}<button class="seg ${SAVE.set.rbShowFps ? 'on' : ''}" data-a="rbshowfps">${TR('Show FPS', 'Tampilkan FPS')}</button></div>
      <p class="hint rbps-h">${TR('Low: 30 FPS, light effects, for phones with 2–4 GB RAM. Medium: 60 FPS. High: full effects for strong phones and PCs.', 'Rendah: 30 FPS, efek ringan, untuk HP RAM 2–4 GB. Sedang: 60 FPS. Tinggi: efek penuh untuk HP kuat dan PC.')}</p>`;
    const k = h.indexOf('<div class="rb-set'); if (k > 0) return h.slice(0, k) + row + h.slice(k); const e = h.lastIndexOf('<div class="row end">'); return e > 0 ? h.slice(0, e) + row + h.slice(e) : h + row; }; }

/* =====================================================================
   FULL SCREEN
   - Loading screen button reads MULAI BERMAIN; pressing it asks for full
     screen inside that tap, on phones and now also on PCs.
   - Where the browser has no full-screen API (iPhone Safari), the page is
     pinned to the whole window with CSS instead.
   - Pause menu and Settings get Full screen / Exit full screen and
     Arrange controls.
   ===================================================================== */
{ const Dc = document, El = Dc.documentElement;
  const fsEl = () => Dc.fullscreenElement || Dc.webkitFullscreenElement || null, canFS = () => !!(El.requestFullscreen || El.webkitRequestFullscreen) && Dc.fullscreenEnabled !== false && Dc.webkitFullscreenEnabled !== false;
  const autoOn = () => { try { const v = SAVE.set.autoFS; return v !== 0 && v !== false; } catch (e) { return true; } };
  const req = () => { try { const p = El.requestFullscreen ? El.requestFullscreen({ navigationUI: 'hide' }) : El.webkitRequestFullscreen(); if (p && p.then) p.then(() => { try { tryLock(); } catch (e) {} }, () => {}); } catch (e) {} };
  const exit = () => { try { (Dc.exitFullscreen || Dc.webkitExitFullscreen).call(Dc); } catch (e) {} };
  RB.fsToggle = () => { if (fsEl()) exit(); else if (canFS()) req(); else pseudo(!El.classList.contains('rb-pfs')); };
  function pseudo(on) { El.classList.toggle('rb-pfs', !!on); try { window.scrollTo(0, 1); } catch (e) {} try { resize(); } catch (e) {} }
  if (!canFS()) pseudo(true);
  addEventListener('orientationchange', () => { if (El.classList.contains('rb-pfs')) setTimeout(() => pseudo(true), 300); });
  const relabel = () => { try { LOC.id['bx.start'] = 'MULAI BERMAIN'; LOC.en['bx.start'] = 'START PLAYING'; } catch (e) {} try { const b = Dc.querySelector('#fsgate b'); if (b) b.textContent = LANG === 'id' || /^id/i.test(navigator.language || '') ? 'MULAI BERMAIN' : 'START PLAYING'; } catch (e) {} };
  relabel();
  Dc.addEventListener('DOMContentLoaded', () => { relabel(); const B = window.BOOTX; try { if (B) B.key = null; } catch (e) {}
    if (B && typeof B.start === 'function') { const st0 = B.start; B.start = function () { if (!this.started && !UI.isTouch && autoOn() && canFS() && !fsEl()) req(); return st0.apply(this, arguments); }; } });
  UIX.rbfstog = function () { RB.fsToggle(); setTimeout(() => { try { this.rerender(); } catch (e) {} }, 400); };
  { const p0 = UI.S.pause; UI.S.pause = function () { const h = p0.apply(this, arguments), on = !!fsEl() || El.classList.contains('rb-pfs');
      const b = `<button data-a="rbfstog">${on && fsEl() ? TR('Exit full screen', 'Keluar layar penuh') : TR('Full screen', 'Layar penuh')}</button>${UI.isTouch ? `<button data-a="edit">${TR('Arrange controls', 'Atur tombol kontrol')}</button>` : ''}`;
      const H = h.replace(/<button data-a="full">[^<]*<\/button>/, b); return H !== h ? H : (h.indexOf('<button data-a="go:settings"') > 0 ? h.replace('<button data-a="go:settings"', b + '<button data-a="go:settings"') : h); }; }
  { const s1 = UI.S.settings; UI.S.settings = function () { let h = s1.apply(this, arguments); const k = h.indexOf('<div class="row rbfs-set">'); const b = `<button data-a="rbfstog">${fsEl() ? TR('Exit full screen', 'Keluar layar penuh') : TR('Full screen now', 'Layar penuh sekarang')}</button>`;
      if (k > 0) { const e = h.indexOf('</div>', k); return h.slice(0, e) + b + h.slice(e); } return h; }; }
  Dc.addEventListener('fullscreenchange', () => { if (UI.cur === 'pause' || UI.cur === 'settings') try { UI.rerender(); } catch (e) {} }); }

css.textContent += `
#rbfpsc{position:fixed;right:calc(6px + env(safe-area-inset-right,0px));top:calc(4px + env(safe-area-inset-top,0px));z-index:250;font:9px var(--disp);padding:3px 5px;background:rgba(10,8,18,.75);color:#8ae0a0;pointer-events:none;letter-spacing:.06em}
#rbfpsc.mid{color:#f3c868}#rbfpsc.bad{color:#ff6a6a}
.rbps{flex-wrap:wrap;gap:5px}.rbps-h{margin:-2px 0 6px}
html.rb-pfs,html.rb-pfs body{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;height:100dvh;overflow:hidden;overscroll-behavior:none}
`;

/* =====================================================================
   TINTED SPRITES (hit flash, Hall of Legends statues)
   drawSprite with a colour copied the frame out of the big sprite sheet
   into a small scratch canvas and filled it, on every call. On Android
   Chrome the big sheet lives on the GPU and the small canvas on the CPU,
   so every call pulled pixels back from the GPU. The Hall of Legends
   draws its nine statues that way on every frame (18 calls), which on a
   phone can fall to a few frames per second.
   Now each tinted frame is made once per sheet, frame and colour, kept,
   and drawn as a ready image. Same pixels.
   ===================================================================== */
{ const D0 = window.drawSprite, TC = new WeakMap(), MAXF = 160;
  window.drawSprite = function (ctx, S, a, t, x, y, face, flash, alpha) {
    if (!flash || !S || !S.cv || typeof flash !== 'string') return D0.apply(this, arguments);
    let M = TC.get(S); if (!M) { M = new Map(); TC.set(S, M); }
    const f = animFrame(S, a, t), key = f + '|' + flash; let cv = M.get(key);
    if (!cv) { cv = mkCanvas(S.fw, S.fh); const c2 = ctx2d(cv), sx = (f % S.cols) * S.fw, sy = (f / S.cols | 0) * S.fh;
      c2.drawImage(S.cv, sx, sy, S.fw, S.fh, 0, 0, S.fw, S.fh); c2.globalCompositeOperation = 'source-atop'; c2.fillStyle = flash; c2.fillRect(0, 0, S.fw, S.fh);
      M.set(key, cv); if (M.size > MAXF) M.delete(M.keys().next().value); }
    x = Math.round(x); y = Math.round(y); if (alpha !== undefined) ctx.globalAlpha = alpha;
    if (face < 0) { ctx.scale(-1, 1); ctx.drawImage(cv, -(x + S.ox), y - S.oy); ctx.scale(-1, 1); }
    else ctx.drawImage(cv, x - S.ox, y - S.oy);
    if (alpha !== undefined) ctx.globalAlpha = 1; }; }
/* ---------- 97-admin-config.js ---------- */
/* =====================================================================
   GAME CONTROL FROM THE ADMIN PANEL (client side)

   game_config/main   read by every player, written only by admins
                      (Firestore rules). What it can change:
                      maintenance, announcement, beta schedule,
                      gold / EXP / drop / monster HP / monster damage
                      multipliers, per-monster overrides, quests off,
                      maps off, event with a one-time reward,
                      default graphics, egg and forge prices.
   presence/{uid}     each signed-in player, once a minute: online count.
   admin_gifts        what an admin sends to one player (gold, EXP,
                      level, items, removal, reviewer reset). Applied by
                      that player's game once; the rules let the player
                      only flip "claimed" from false to true.
   reviewers/{uid}    Beta Review accounts (written only by admins).
   bans/{uid}         blocked accounts (written only by admins).
   bug_reports        filed by signed-in players, read by admins.
   ===================================================================== */
const GC = RB.GC = { cfg: {}, ready: false, rev: false, ban: null, gifts: [], un: [] };
const CKEY2 = 'ds_game_cfg';
const num = (v, d, lo, hi) => { v = +v; if (!isFinite(v)) v = d; return Math.max(lo, Math.min(hi, v)); };
const MUL = k => { const c = GC.cfg, m = (c.mul && c.mul[k] != null) ? num(c.mul[k], 1, 0, 20) : 1, e = evOn() && c.event.mul && c.event.mul[k] != null ? num(c.event.mul[k], 1, 0, 20) : 1; return m * e; };
const evOn = () => { const e = GC.cfg.event; if (!e || !e.on) return false; const n = Date.now(); return (!e.start || n >= +e.start) && (!e.end || n <= +e.end); };
RB.isAdmin = () => !!SHOP.admin;
RB.isPriv = () => !!SHOP.admin || GC.rev;                                    /* admins and reviewers pass maintenance, closed maps, beta lock */
GC.mul = MUL; GC.evOn = evOn; GC.apply = c => applyCfg(c);
try { const c = JSON.parse(localStorage.getItem(CKEY2) || 'null'); if (c && typeof c === 'object') GC.cfg = c; } catch (e) {}

function applyCfg(c) { GC.cfg = c || {}; GC.ready = true; try { localStorage.setItem(CKEY2, JSON.stringify(GC.cfg)); } catch (e) {}
  questsOff(); prices(); gfxDefault(); gate(); annNotice(); evReward(); try { UI.refreshIf('title'); } catch (e) {} }
function listenCfg() { if (GC.unC || !CLOUD.db || !CLOUD.m) return; const m = fsm();
  try { if (m.onSnapshot) GC.unC = m.onSnapshot(dref('game_config', 'main'), s => applyCfg(s.exists() ? s.data() : {}), () => {});
    else m.getDoc(dref('game_config', 'main')).then(s => applyCfg(s.exists() ? s.data() : {}), () => {}); } catch (e) {} }

/* ---------- multipliers ---------- */
{ const dl0 = window.dropLoot; window.dropLoot = function (x, y, gold, extra) { return dl0.call(this, x, y, Math.round(gold * MUL('gold')), extra); }; }
{ const ge0 = window.gainExp; window.gainExp = function (n) { return ge0.call(this, G.state === 'play' ? Math.round(n * MUL('exp')) : n); }; }
{ const cs1 = window.calcStats; window.calcStats = function (ch) { const r = cs1(ch); try { const d = MUL('drop'); if (d !== 1) { r.wx = r.wx || {}; r.wx.mat = ((r.wx.mat || 0) + 1) * d - 1; } } catch (e) {} return r; }; }
function scaleFoe(e) { if (!e || e._gc) return e; e._gc = 1; const c = GC.cfg, o = (c.mon && c.mon[e.type]) || {}, h = MUL('mhp') * num(o.hp == null ? 1 : o.hp, 1, .05, 20), d = MUL('mdmg') * num(o.dmg == null ? 1 : o.dmg, 1, 0, 20);
  if (h !== 1 && e.maxHp) { e.maxHp = Math.max(1, Math.round(e.maxHp * h)); e.hp = e.maxHp; } if (d !== 1 && e.dmg) e.dmg = Math.max(0, Math.round(e.dmg * d)); return e; }
{ const se0 = window.spawnEnemy; window.spawnEnemy = function () { const e = se0.apply(this, arguments); try { if (!(NET.on && NET.role === 'guest') && !G.pvp) scaleFoe(e); } catch (er) {} return e; }; }
GC.scaleFoe = scaleFoe;
/* level maps create their monsters without spawnEnemy, so every new monster is also caught on its first frame */
{ const st0 = window.step; window.step = function () { try { if (G.enemies && G.enemies.length && !(NET.on && NET.role === 'guest') && !G.pvp) for (const e of G.enemies) if (!e._gc && e.st !== 'dead') scaleFoe(e); } catch (er) {} return st0.apply(this, arguments); }; }

/* ---------- quests switched off: taken out of the list (and so cannot be claimed), put back when switched on ---------- */
const QOFF = [];
function questsOff() { const off = new Set((GC.cfg.quests && GC.cfg.quests.off) || []), Q = X.QUEST;
  for (let i = QOFF.length - 1; i >= 0; i--) if (!off.has(QOFF[i].q.id) && !off.has('cat:' + QOFF[i].q.cat)) { const r = QOFF.splice(i, 1)[0]; Q.splice(Math.min(r.i, Q.length), 0, r.q); }
  for (let i = Q.length - 1; i >= 0; i--) if (off.has(Q[i].id) || off.has('cat:' + Q[i].cat)) QOFF.push({ i, q: Q.splice(i, 1)[0] }); }
GC.allQuests = () => X.QUEST.concat(QOFF.map(r => r.q));

/* ---------- prices: eggs and forging (gold) ---------- */
const EGG0 = {}; for (const k in X.EGG) EGG0[k] = X.EGG[k].cost;
const RC0 = {};
function prices() { const p = GC.cfg.price || {}, eg = num(p.egg == null ? 1 : p.egg, 1, .1, 10), fg = num(p.forge == null ? 1 : p.forge, 1, .1, 10);
  for (const k in X.EGG) X.EGG[k].cost = EGG0[k] > 0 ? Math.max(1, Math.round(EGG0[k] * eg)) : 0; /* telur hadiah (biaya 0) tetap tidak dijual */
  for (const id in X.GEAR) { const g = X.GEAR[id]; if (!g || g.px || g.bian) continue;
    if (!(id in RC0)) { RC0[id] = g.rc || null; }
    if (fg === 1) { if (RC0[id]) g.rc = RC0[id]; else delete g.rc; continue; }
    let base = RC0[id]; if (!base) { const keep = g.rc; delete g.rc; try { base = X.recipeOf(id); } catch (e) { base = null; } if (keep) g.rc = keep; }
    if (base) g.rc = { gold: Math.max(0, Math.round((base.gold || 0) * fg)), mats: base.mats || {} }; } }

/* ---------- graphics default for players who never picked a preset ---------- */
function gfxDefault() { const g = GC.cfg.gfx || {}; try { if (g.def && RB.PRESETS[g.def] && SAVE.set.rbPresetUser !== 1 && !SAVE.set.rbAutoLow) { const k = RB.lowEnd() && g.def !== 'low' ? (g.def === 'high' ? 'medium' : 'low') : g.def; if (RB.presetNow() !== k) RB.applyPreset(k); }
  if (g.maxFps && (SAVE.set.rbFps || 60) > g.maxFps) { SAVE.set.rbFps = +g.maxFps; RB.applyPerf(); } } catch (e) {} }

/* ---------- closed maps ---------- */
GC.mapOff = i => { const off = (GC.cfg.maps && GC.cfg.maps.off) || []; return off.includes(i) && !RB.isPriv(); };
{ const sl1 = window.startLevel; window.startLevel = function (i) { const lock = GC.block();
    if (lock || GC.mapOff(i)) { const n = STAGES[i] && STAGES[i].name; UI.toast(TR('Not available', 'Tidak tersedia'), lock ? lock : TR(n + ' is closed by the admin for now.', n + ' sedang ditutup admin.')); try { G.state = 'title'; UI.show(STAGES[i] && STAGES[i].w ? 'map' : 'title'); } catch (e) {} return Promise.resolve(); }
    return sl1.apply(this, arguments); }; }

/* ---------- maintenance, beta-only access, ban: one blocking layer ---------- */
const fmtD = t => { try { return new Date(+t).toLocaleString(LANG === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(+t).toISOString().slice(0, 16); } };
GC.fmtD = fmtD;
GC.block = function () { const c = GC.cfg;
  if (GC.ban) return TR('This account is blocked. ', 'Akun ini diblokir. ') + (GC.ban.why || '');
  if (RB.isPriv()) return '';
  if (c.maint && c.maint.on) return (c.maint.msg || TR('The game is under maintenance.', 'Game sedang dalam perbaikan.')) + (c.maint.until ? ' ' + TR('Until ', 'Sampai ') + fmtD(c.maint.until) + '.' : '');
  const b = c.beta; if (b && b.on && b.only) { const n = Date.now(); if ((!b.start || n >= +b.start) && (!b.end || n <= +b.end)) return TR('Beta Review: only reviewer accounts can play right now.', 'Beta Review: saat ini hanya akun reviewer yang bisa bermain.') + (b.end ? ' ' + TR('Until ', 'Sampai ') + fmtD(b.end) + '.' : ''); }
  return ''; };
function gate() { const why = GC.block(); let e = document.getElementById('rbgate');
  if (!why) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'rbgate'; document.body.appendChild(e); }
  e.innerHTML = `<div class="rbg-box">${img(GC.ban ? 'lock' : 'gear', 'hi')}<h3>${GC.ban ? TR('ACCOUNT BLOCKED', 'AKUN DIBLOKIR') : TR('MAINTENANCE', 'PERBAIKAN')}</h3><p>${esc(why)}</p><small>${TR('Your progress is safe.', 'Progresmu aman.')}</small><div class="row">${CLOUD.user ? '' : `<button data-a="acct">${TR('Sign in (reviewer / admin)', 'Login (reviewer / admin)')}</button>`}<button data-a="rbgatere">${TR('Check again', 'Periksa lagi')}</button></div></div>`;
  if (G.state === 'play') { try { UI.pause(); } catch (er) {} } }
UIX.rbgatere = function () { GC.refresh().then(gate); };
setInterval(() => { try { gate(); } catch (e) {} }, 30000);

/* ---------- announcement ---------- */
function annNotice() { const a = GC.cfg.ann; if (!a || !a.on || !a.text) return; const id = String(a.id || a.text).slice(0, 60); try { const seen = localStorage.getItem('ds_ann_seen'); if (seen === id) return; localStorage.setItem('ds_ann_seen', id); } catch (e) {}
  setTimeout(() => { try { UI.note('legend', { t: TR('Announcement', 'Pengumuman'), s: String(a.text).slice(0, 220), ic: 'scroll' }); } catch (e) {} }, 1500); }
GC.annHTML = function () { const c = GC.cfg, a = c.ann, b = c.beta, out = [];
  if (a && a.on && a.text) out.push(`<div class="rbann ${a.kind === 'warn' ? 'warn' : ''}">${img('scroll', 'fl')}<span>${esc(String(a.text).slice(0, 300))}</span></div>`);
  if (b && b.on) out.push(`<div class="rbann beta">${img('flag_id', 'fl')}<span><b>BETA REVIEW</b> ${b.start ? fmtD(b.start) : ''}${b.end ? ' – ' + fmtD(b.end) : ''}${b.note ? ' · ' + esc(String(b.note).slice(0, 160)) : ''}</span></div>`);
  if (evOn()) { const e = c.event; out.push(`<div class="rbann ev">${img('star', 'fl')}<span><b>${esc(String(e.name || 'EVENT').slice(0, 40))}</b>${e.end ? ' · ' + TR('until ', 'sampai ') + fmtD(e.end) : ''}${e.desc ? ' · ' + esc(String(e.desc).slice(0, 140)) : ''}</span></div>`); }
  return out.length ? `<div class="rbanns">${out.join('')}</div>` : ''; };
{ const t2 = UI.S.title; UI.S.title = function () { const h = t2.apply(this, arguments), a = GC.annHTML(); return a ? h + a : h; }; }

/* ---------- event reward: once per event per save ---------- */
function evReward() { if (!evOn()) return; const e = GC.cfg.event, r = e.reward || {}, id = String(e.id || e.name || 'ev'); const S = RS(); S.evc = S.evc || {}; if (S.evc[id]) return; if (!(r.gold > 0 || r.potions > 0 || (r.items && r.items.length))) return;
  S.evc[id] = Date.now(); const got = giveItems({ gold: r.gold | 0, potions: r.potions | 0, items: r.items || [] }); saveGame();
  setTimeout(() => { try { UI.note('legend', { t: TR('Event reward', 'Hadiah event') + ': ' + String(e.name || '').slice(0, 30), s: got.join(', '), ic: 'chest' }); } catch (er) {} }, 2500); }

/* ---------- items: one place that knows every kind of item id ---------- */
function itemKind(id) { if (SWORDS[id]) return 'sword'; if (ARMORS[id]) return 'armor'; if (X.GEAR[id]) return 'gear'; if (X.MAT[id]) return 'mat'; if (/^egg:/.test(id) && X.EGG[id.slice(4)]) return 'egg'; return ''; }
GC.itemKind = itemKind;
GC.itemName = id => { const k = itemKind(id); try { return k === 'sword' ? SWORDS[id].n : k === 'armor' ? ARMORS[id].n : k === 'egg' ? TR(...X.EGG[id.slice(4)].n) : X.nameOf(id); } catch (e) { return id; } };
function giveItems(o) { const out = [];
  if (o.gold) { SAVE.gold = Math.max(0, (SAVE.gold | 0) + (o.gold | 0)); out.push((o.gold > 0 ? '+' : '') + o.gold + ' gold'); }
  if (o.setGold != null && o.setGold !== '') { SAVE.gold = Math.max(0, o.setGold | 0); out.push('gold = ' + SAVE.gold); }
  if (o.potions) { SAVE.potions = Math.max(0, Math.min(99, (SAVE.potions | 0) + (o.potions | 0))); out.push('+' + o.potions + ' ' + TR('potions', 'ramuan')); }
  if (o.exp > 0) { try { const st = G.state; G.state = 'menu'; gainExp(o.exp | 0); G.state = st; } catch (e) { SAVE.exp += o.exp | 0; } out.push('+' + o.exp + ' EXP'); }
  if (o.setLvl > 0) { const old = SAVE.lvl | 0, n = Math.max(1, Math.min(9999, o.setLvl | 0)); SAVE.lvl = n; SAVE.exp = 0; if (n > old) SAVE.sp = (SAVE.sp | 0) + (n - old); out.push('Lv ' + n); }
  for (const id of o.items || []) { const k = itemKind(id); if (!k || /^px_/.test(id)) continue;
    if (k === 'sword') { if (!SAVE.swords.includes(id)) SAVE.swords.push(id); } else if (k === 'armor') { if (!SAVE.armors.includes(id)) SAVE.armors.push(id); }
    else if (k === 'gear') X.grant(id); else if (k === 'mat') X.give(id, 1); else if (k === 'egg') { const w = X.WS(); w.eggs[id.slice(4)] = (w.eggs[id.slice(4)] | 0) + 1; }
    out.push(GC.itemName(id)); }
  for (const id of o.take || []) { const k = itemKind(id); if (!k || /^px_/.test(id)) continue; const w = X.WS();
    if (k === 'sword' || k === 'armor') { const arr = k === 'sword' ? SAVE.swords : SAVE.armors, i = arr.indexOf(id); if (i >= 0 && arr.length > 1) arr.splice(i, 1); for (const c of ['sam', 'sya']) if (SAVE.eq[c][k] === id) SAVE.eq[c][k] = k === 'sword' ? 'iron' : 'cloth'; }
    else if (k === 'gear') { delete w.gear[id]; for (const c of ['sam', 'sya']) for (const s in (w.eq[c] || {})) if (w.eq[c][s] === id) delete w.eq[c][s]; }
    else if (k === 'mat') w.mats[id] = 0;
    out.push('−' + GC.itemName(id)); }
  try { X.refreshHeroes(); } catch (e) {} if (G.players) for (const p of G.players) { try { p.refresh(); } catch (e) {} }
  return out; }
GC.giveItems = giveItems;

/* ---------- gifts from the admin ---------- */
function listenGifts() { if (GC.unG) { try { GC.unG(); } catch (e) {} GC.unG = null; } if (!online()) return; const m = fsm(), uid = SHOP.uid();
  const onSnap = s => { if (SHOP.uid() !== uid) return; const L = []; s.forEach(d => L.push(Object.assign({ id: d.id }, d.data()))); GC.gifts = L; for (const g of L) { if (!g.claimed) claimGift(g); else if (!DOING.has(g.id) && gpend()[g.id] && gpend()[g.id] === g.claimedAt) { DOING.add(g.id); applyGift(g); } } };
  try { const q = m.query(cref('admin_gifts'), m.where('uid', '==', uid)); if (m.onSnapshot) GC.unG = m.onSnapshot(q, onSnap, () => {}); else m.getDocs(q).then(onSnap, () => {}); } catch (e) {} }
const DOING = new Set();
/* a claim is noted in the save before the server hears of it, so a gift is not lost when the game closes in between */
const gpend = () => { const p = SAVE.gpend; return p && typeof p === 'object' && !Array.isArray(p) ? p : (SAVE.gpend = {}); };
function applyGift(g) { delete gpend()[g.id]; if (g.reset) { resetProgress(true); return; }
  const got = giveItems(g); saveGame();
  UI.note('legend', { t: TR('From the admin', 'Dari admin'), s: (g.msg ? String(g.msg).slice(0, 80) + ' · ' : '') + (got.join(', ') || TR('message', 'pesan')), ic: 'gift' in IDEF ? 'gift' : 'chest' }); }
async function claimGift(g) { if (DOING.has(g.id)) return; DOING.add(g.id); const m = fsm();
  try { if (g.reset && !GC.rev) return;                                         /* a reset only ever applies to a reviewer account */
    const at = Date.now(); gpend()[g.id] = at; saveGame();
    await m.updateDoc(dref('admin_gifts', g.id), { claimed: true, claimedAt: at });   /* the rules allow this flip once: the gift cannot be applied twice */
    applyGift(g); }
  catch (e) { console.warn('[ADMIN] gift', e); } }

/* ---------- reviewer progress reset (backup kept on this device) ---------- */
function resetProgress(fromAdmin) { try { localStorage.setItem('ds_reviewer_backup', JSON.stringify({ t: Date.now(), save: SAVE })); } catch (e) {}
  const keep = SAVE.set, meta = SAVE.meta, shop = SAVE.shop; SAVE = Object.assign(defSave(), { set: keep, meta, shop }); saveGame();
  try { CLOUD.push && CLOUD.push(true); } catch (e) {} UI.toast(TR('Progress reset', 'Progres direset'), fromAdmin ? TR('Reset by the admin. Reloading…', 'Direset oleh admin. Memuat ulang…') : TR('Reloading…', 'Memuat ulang…')); setTimeout(() => location.reload(), 1600); }
GC.resetProgress = resetProgress;

/* ---------- presence: online count and reviewer activity ---------- */
async function beat() { if (!online() || document.hidden) return; const m = fsm(), uid = SHOP.uid();
  try { await m.setDoc(dref('presence', uid), { t: Date.now(), name: String(CLOUD.user.displayName || 'Player').slice(0, 40), lvl: SAVE.lvl | 0, st: G.lvl && G.state !== 'title' ? G.lvl.i | 0 : -1, scr: String(UI.cur || '').slice(0, 20), rv: !!GC.rev, fps: RB.fps | 0, dev: UI.isTouch ? 'm' : 'd' }); } catch (e) {} }
setInterval(beat, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });

/* ---------- account checks after sign-in ---------- */
GC.refresh = async function () { if (!CLOUD.db || !CLOUD.m) return; const m = fsm(); listenCfg();
  try { const s = await m.getDoc(dref('game_config', 'main')); applyCfg(s.exists() ? s.data() : {}); } catch (e) {}
  if (online()) { const uid = SHOP.uid();
    try { const r = await m.getDoc(dref('reviewers', uid)); GC.rev = SHOP.uid() === uid && r.exists(); GC.revDoc = GC.rev ? r.data() : null; } catch (e) { GC.rev = false; }
    try { const b = await m.getDoc(dref('bans', uid)); GC.ban = SHOP.uid() === uid && b.exists() ? b.data() : null; } catch (e) { GC.ban = null; } }
  else { GC.rev = false; GC.ban = null; }
  gate(); try { UI.refreshIf('title'); UI.refreshIf('pause'); } catch (e) {} };
{ const oa = SHOP.onAuth; SHOP.onAuth = async function () { const r = await oa.apply(this, arguments); try { await GC.refresh(); listenGifts(); beat(); } catch (e) { console.warn('[ADMIN] auth', e); } return r; }; }
RB.adminBoot = function () { listenCfg(); questsOff(); prices(); };

/* ---------- bug reports (any signed-in player) ---------- */
const BUGCAT = [['crash', 'Game stops / black screen', 'Game berhenti / layar hitam'], ['lag', 'Lag / low FPS', 'Lag / FPS turun'], ['stuck', 'Character stuck / falls through', 'Karakter tersangkut / tembus tanah'], ['combat', 'Combat / enemies', 'Pertarungan / musuh'], ['quest', 'Quest / dialogue / story', 'Quest / dialog / cerita'], ['item', 'Items / inventory / shop', 'Item / inventory / toko'], ['ui', 'Screen / buttons', 'Tampilan / tombol'], ['other', 'Other', 'Lainnya']];
GC.BUGCAT = BUGCAT;
UI.S.rbbug = function () { const st = G.lvl ? (STAGES[G.lvl.i] || {}).name || '' : '';
  return `<div class="panel wide">${hd('info', TR('REPORT A BUG', 'LAPOR BUG'))}${CLOUD.user ? `<label class="px-f">${TR('What kind of problem?', 'Jenis masalah')}<select id="bg_cat">${BUGCAT.map(c => `<option value="${c[0]}">${TR(c[1], c[2])}</option>`).join('')}</select></label>
    <label class="px-f">${TR('What happened, and what were you doing?', 'Apa yang terjadi, dan apa yang sedang kamu lakukan?')}<textarea id="bg_txt" maxlength="1000" rows="4" class="rbta"></textarea></label>
    <p class="hint">${TR('Sent automatically: map', 'Terkirim otomatis: map')} ${esc(st || '-')}, FPS ${RB.fps | 0}, ${UI.isTouch ? 'HP' : 'PC'}, ${esc(String(screen.width) + '×' + screen.height)}, ${TR('graphics', 'grafis')} ${RB.presetNow() ? TR(...{ low: ['Low', 'Rendah'], medium: ['Medium', 'Sedang'], high: ['High', 'Tinggi'] }[RB.presetNow()]) : TR('custom', 'kustom')}.</p>
    <div class="row end"><button class="pri" data-a="rbbugsend">${TR('Send report', 'Kirim laporan')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></div>`
    : `<p class="hint">${TR('Sign in with Google to send a report, so we can reply and avoid spam.', 'Login Google untuk mengirim laporan, agar kami bisa menindaklanjuti dan mencegah spam.')}</p><div class="row end"><button class="pri" data-a="acct">${TR('Sign in', 'Login')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></div>`}</div>`; };
UIX.rbbug = function () { this.go('rbbug'); };
UIX.rbbugsend = async function () { const t = (document.getElementById('bg_txt') || {}).value || '', cat = (document.getElementById('bg_cat') || {}).value || 'other';
  if (t.trim().length < 8) { UI.toast(TR('Report', 'Laporan'), TR('Describe the problem in a few words first.', 'Tulis dulu masalahnya dalam beberapa kata.')); return; }
  if (GC.bugT && Date.now() - GC.bugT < 60000) { UI.toast(TR('Report', 'Laporan'), TR('Please wait a minute between reports.', 'Tunggu satu menit di antara laporan.')); return; }
  const m = fsm(), id = 'BG' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(), L = G.lvl;
  try { await m.setDoc(dref('bug_reports', id), { uid: SHOP.uid(), name: String(CLOUD.user.displayName || 'Player').slice(0, 40), cat, text: t.trim().slice(0, 1000), st: L ? L.i | 0 : -1, stn: L ? String((STAGES[L.i] || {}).name || '').slice(0, 40) : '', fps: RB.fps | 0, dev: (UI.isTouch ? 'HP ' : 'PC ') + screen.width + 'x' + screen.height + ' · ' + String(navigator.userAgent).slice(0, 140), gfx: RB.presetNow() || 'custom', lvl: SAVE.lvl | 0, rv: !!GC.rev, status: 'new', at: m.serverTimestamp() });
    GC.bugT = Date.now(); UI.toast(TR('Thank you', 'Terima kasih'), TR('Report sent: ', 'Laporan terkirim: ') + id); this.back(); }
  catch (e) { UI.toast(TR('Report', 'Laporan'), SHOP.err(e)); } };

/* ---------- reviewer mode ---------- */
UI.S.rbrev = function () { if (!RB.isPriv()) return `<div class="panel wide">${hd('lock', TR('REVIEWER MODE', 'MODE REVIEWER'))}<p class="hint">${TR('Only reviewer and admin accounts.', 'Hanya untuk akun reviewer dan admin.')}</p><div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`;
  const maps = []; for (let i = 0; i <= 64; i++) { const s = STAGES[i]; if (!s || i === 8 || i === 9) continue; maps.push(`<option value="${i}">${i >= 10 && i < 60 ? (((i - 10) / 5 | 0) + 1) + '-' + ((i - 10) % 5 + 1) + ' · ' : ''}${esc(s.name || ('#' + i))}</option>`); }
  const S = RS(), A = S.revAct || {};
  return `<div class="panel wide rbrev">${hd('star', TR('REVIEWER MODE', 'MODE REVIEWER'), `<span class="px-acc ok">${SHOP.admin ? 'ADMIN' : 'REVIEWER'}</span>`)}
  <p class="hint">${TR('Test tools. They change only this account.', 'Alat uji. Hanya mengubah akun ini.')}</p>
  <div class="rb-sub">${TR('Resources', 'Sumber daya')}</div><div class="row"><button data-a="rbrv:gold">+10.000 gold</button><button data-a="rbrv:lvl">+5 level</button><button data-a="rbrv:pot">${TR('Potions full', 'Ramuan penuh')}</button><button data-a="rbrv:gear">${TR('All equipment', 'Semua equipment')}</button><button class="seg ${G.god ? 'on' : ''}" data-a="rbrv:god">${TR('Invincible', 'Kebal')}</button></div>
  <div class="rb-sub">${TR('Teleport', 'Teleportasi')}</div><div class="row"><select id="rv_map" class="px-pr rbsel">${maps.join('')}</select><button class="pri" data-a="rbrv:tp">${TR('Go', 'Pergi')}</button></div>
  <div class="rb-sub">${TR('Report and reset', 'Laporan dan reset')}</div><div class="row"><button data-a="rbbug">${TR('Report a bug', 'Lapor bug')}</button><button data-a="rbrv:reset">${TR('Reset my progress', 'Reset progres saya')}</button>${SHOP.admin || SHOP.staff ? `<button data-a="rbadm">${TR('Admin panel', 'Panel admin')}</button>` : ''}</div>
  <p class="hint">${TR('This session', 'Sesi ini')}: ${A.tp | 0} ${TR('teleports', 'teleport')}, ${A.bug | 0} ${TR('reports', 'laporan')} · Lv ${SAVE.lvl} · ${SAVE.gold} gold</p>
  <div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };
UIX.rbrev = function () { this.go('rbrev'); };
UIX.rbrv = function (k) { if (!RB.isPriv()) return; const S = RS(), A = S.revAct = S.revAct || {};
  if (k === 'gold') giveItems({ gold: 10000 });
  else if (k === 'lvl') giveItems({ setLvl: (SAVE.lvl | 0) + 5 });
  else if (k === 'pot') SAVE.potions = 9;
  else if (k === 'gear') { const ids = Object.keys(SWORDS).concat(Object.keys(ARMORS)).filter(id => !/^px_/.test(id)); for (const id in X.GEAR) if (!X.GEAR[id].px && !SWORDS[id] && !ARMORS[id]) ids.push(id); giveItems({ items: ids }); }
  else if (k === 'god') { G.god = !G.god; }
  else if (k === 'tp') { const i = +((document.getElementById('rv_map') || {}).value); if (STAGES[i]) { A.tp = (A.tp | 0) + 1; saveGame(); try { G.state = 'title'; } catch (e) {} this.show('hud'); startLevel(i); return; } }
  else if (k === 'reset') { RB.confirm(TR('Reset ALL progress of this account? A backup is kept on this device.', 'Reset SEMUA progres akun ini? Cadangan disimpan di perangkat ini.'), () => resetProgress(false)); return; }
  saveGame(); AU.sfx('check'); this.rerender(); };
{ const bs0 = UIX.rbbugsend; UIX.rbbugsend = async function () { const n0 = GC.bugT; await bs0.apply(this, arguments); if (GC.bugT !== n0) { const S = RS(); S.revAct = S.revAct || {}; S.revAct.bug = (S.revAct.bug | 0) + 1; saveGame(); } }; }

/* ---------- confirmation dialog for dangerous actions ---------- */
RB.confirm = function (text, ok, okLabel) { const d = document.createElement('div'); d.className = 'rbcf'; d.innerHTML = `<div class="rbcf-box"><p>${esc(text)}</p><div class="row end"><button class="pri bad">${esc(okLabel || TR('Yes, continue', 'Ya, lanjutkan'))}</button><button>${TR('Cancel', 'Batal')}</button></div></div>`;
  const [y, n] = d.querySelectorAll('button'); y.addEventListener('click', e => { e.stopPropagation(); d.remove(); ok(); }); n.addEventListener('click', e => { e.stopPropagation(); d.remove(); }); document.body.appendChild(d); };

/* ---------- entries: pause menu, title chips ---------- */
{ const p1 = UI.S.pause; UI.S.pause = function () { const h = p1.apply(this, arguments); const b = `${RB.isPriv() ? `<button data-a="rbrev">${TR('Reviewer mode', 'Mode reviewer')}</button>` : ''}<button data-a="rbbug">${TR('Report a bug', 'Lapor bug')}</button>`, k = h.indexOf('<button data-a="go:settings"'); return k > 0 ? h.slice(0, k) + b + h.slice(k) : h; }; }
{ const t3 = UI.S.title; UI.S.title = function () { const h = t3.apply(this, arguments); let b = ''; if (SHOP.admin || SHOP.staff) b += `<button class="lbchip pxchip rbadmchip" data-a="rbadm">${img('crown', 'fl')}${TR('Admin panel', 'Panel admin')}</button>`; else if (GC.rev) b += `<button class="lbchip pxchip rbadmchip" data-a="rbrev">${img('star', 'fl')}${TR('Reviewer mode', 'Mode reviewer')}</button>`; if (!b) return h; const k = h.indexOf('<button class="lbchip'); return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h + b; }; }

css.textContent += `
#rbgate{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:270;display:flex;align-items:center;justify-content:center;background:rgba(6,3,4,.9);padding:16px}
.rbg-box{max-width:460px;text-align:center;background:#160c0f;border:3px solid #e6b65c;box-shadow:0 0 0 3px #070405;padding:16px 18px}.rbg-box h3{margin:6px 0;color:#f6d98d;font:14px var(--disp);letter-spacing:.1em}.rbg-box p{line-height:1.5;margin:.4em 0}.rbg-box small{color:#b3a391}.rbg-box .row{justify-content:center;gap:6px;margin-top:10px}
.rbanns{position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:30;display:flex;flex-direction:column;gap:4px;width:min(92vw,620px);pointer-events:none}
.rbann{display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(20,11,14,.93);border-left:3px solid #8ad0ff;color:#f3ead7;font-size:12px;line-height:1.35}.rbann.warn{border-color:#ff6a5a}.rbann.beta{border-color:#d08cff}.rbann.ev{border-color:#f6d98d}.rbann b{color:#f6d98d;margin-right:4px}
html.shortH .rbanns{bottom:4px;width:min(60vw,520px);left:auto;right:8px;transform:none}html.shortH .rbann{font-size:10px;padding:4px 8px}
html .lbchip.rbadmchip{top:calc(176px + env(safe-area-inset-top,0px));border-color:#f6d98d;color:#fff3c0}
html.shortH .lbchip.rbadmchip{top:calc(146px + env(safe-area-inset-top,0px))}
.rbta{display:block;width:100%;margin-top:3px;padding:7px 8px;background:#070405;border:2px solid #3d2b22;color:#fff;font:inherit;font-size:12px;box-sizing:border-box;resize:vertical;user-select:text;-webkit-user-select:text}
.rbrev .row{flex-wrap:wrap;gap:5px}.rbsel{width:auto!important;max-width:260px}
.rbcf{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:99995;background:rgba(6,3,4,.82);display:flex;align-items:center;justify-content:center;padding:16px}.rbcf-box{max-width:420px;background:#160c0f;border:3px solid #ff6a5a;padding:14px 16px}.rbcf-box p{line-height:1.5;margin:0 0 10px}.rbcf .bad{background:#c2182b!important;color:#fff!important}
`;
/* ---------- 98-admin-ui.js ---------- */
/* =====================================================================
   ADMIN PANEL (Beta Review)
   Opens only for SHOP.admin (owner account or shop_admins/{uid}); every
   write is checked again by the Firestore rules, so a modified game client
   cannot use it. Every change is written together with an admin_log entry
   in one batch.
   ===================================================================== */
const AD = RB.AD = { f: {}, tab: 'sum', sub: 'umum', q: '', sel: '', items: [], take: [], data: {}, busy: false, msg: '', bugF: 'new' };
const ATAB = [['sum', 'Statistics', 'Statistik', 'trophy'], ['ply', 'Players', 'Pemain', 'helm'], ['cfg', 'Game settings', 'Pengaturan game', 'gear'], ['bug', 'Bug reports', 'Laporan bug', 'info'], ['rev', 'Reviewers', 'Reviewer', 'star'], ['log', 'Activity log', 'Log aktivitas', 'scroll'], ['role', 'Roles', 'Peran', 'crown'], ['chat', 'Chat reports', 'Laporan chat', 'scroll'], ['shop', 'Shop', 'Toko', 'gem']];
const CSUB = [['umum', 'Maintenance · Announcement · Beta', 'Maintenance · Pengumuman · Beta'], ['game', 'Rates · Monsters · Prices · Graphics', 'Rate · Monster · Harga · Grafis'], ['event', 'Event', 'Event'], ['quest', 'Quests', 'Quest'], ['map', 'Maps', 'Map']];
const v = id => { const e = document.getElementById(id); return !e ? '' : e.type === 'checkbox' ? e.checked : e.value; };
const dtIn = t => { if (!t) return ''; const d = new Date(+t), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); };
const dtOut = s => { const t = s ? +new Date(s) : 0; return isFinite(t) ? t : 0; };
const ago = t => { t = ms(t); if (!t) return '-'; const s = (Date.now() - t) / 1000; return s < 90 ? TR('just now', 'baru saja') : s < 3600 ? Math.round(s / 60) + TR(' min ago', ' mnt lalu') : s < 86400 ? Math.round(s / 3600) + TR(' h ago', ' jam lalu') : Math.round(s / 86400) + TR(' d ago', ' hari lalu'); };
const chk = (id, on, label) => `<label class="ad-ck"><input type="checkbox" id="${id}"${on ? ' checked' : ''}> ${label}</label>`;
const inp = (id, val, label, o) => { if (AD.f[id] != null) val = AD.f[id]; return `<label class="px-f">${label}<input id="${id}" value="${esc(String(val == null ? '' : val)).replace(/"/g, '&quot;')}"${o || ''} autocomplete="off"></label>`; };
const keepForm = () => { for (const e of document.querySelectorAll('.rbadm input[id^="ag_"]')) AD.f[e.id] = e.value; };
const sel = (id, cur, opts, label) => `<label class="px-f">${label}<select id="${id}">${opts.map(o => `<option value="${o[0]}"${String(o[0]) === String(cur) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
const stName = i => { const s = STAGES[i]; if (!s) return '#' + i; return (i >= 10 && i < 60 ? (((i - 10) / 5 | 0) + 1) + '-' + ((i - 10) % 5 + 1) + ' ' : '') + (s.name || '#' + i); };

/* every admin write goes through here: the change and its log line in one batch */
async function adWrite(ops, act, target, info) { const m = fsm(), b = m.writeBatch(fdb());
  for (const o of ops) { if (o.del) b.delete(o.ref); else if (o.upd) b.update(o.ref, o.data); else b.set(o.ref, o.data, o.merge ? { merge: true } : undefined); }
  const id = 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  b.set(dref('admin_log', id), { by: SHOP.uid(), byName: String((CLOUD.user && CLOUD.user.displayName) || '').slice(0, 40), act: String(act).slice(0, 40), target: String(target || '').slice(0, 80), info: String(info || '').slice(0, 300), at: m.serverTimestamp() });
  if (RB.auditMode !== 0) b.set(dref('admin_last', SHOP.uid()), { log: id, at: m.serverTimestamp() });   /* the fase2.5 rules match this pointer with the log line above */
  await b.commit(); }
AD.write = adWrite;
async function abusy(f, ok) { if (AD.busy) return; AD.busy = true; AD.msg = ''; try { await f(); if (ok) UI.toast('Admin', ok); } catch (e) { console.warn('[ADMIN]', e); AD.msg = e && e.message && !e.code ? e.message : SHOP.err(e); UI.toast('Admin', AD.msg); } AD.busy = false; if (UI.cur === 'rbadm') UI.rerender(); }

/* ---------- data loading ---------- */
const LOAD = {
  async board() { const m = fsm(), s = await m.getDocs(m.query(cref('board'), m.orderBy('upd', 'desc'), m.limit(500))); const L = []; s.forEach(d => L.push(Object.assign({ uid: d.id }, d.data()))); AD.data.board = L; },
  async pres() { const m = fsm(), s = await m.getDocs(m.query(cref('presence'), m.where('t', '>', Date.now() - 24 * 3600e3))); const L = []; s.forEach(d => L.push(Object.assign({ uid: d.id }, d.data()))); AD.data.pres = L; },
  async bugs() { const m = fsm(), s = await m.getDocs(m.query(cref('bug_reports'), m.orderBy('at', 'desc'), m.limit(200))); const L = []; s.forEach(d => L.push(Object.assign({ id: d.id }, d.data()))); AD.data.bugs = L; },
  async log() { const m = fsm(), s = await m.getDocs(m.query(cref('admin_log'), m.orderBy('at', 'desc'), m.limit(200))); const L = []; s.forEach(d => L.push(Object.assign({ id: d.id }, d.data()))); AD.data.log = L; },
  async rev() { const m = fsm(), s = await m.getDocs(cref('reviewers')); const L = []; s.forEach(d => L.push(Object.assign({ uid: d.id }, d.data()))); AD.data.rev = L; },
  async bans() { const m = fsm(), s = await m.getDocs(cref('bans')); const L = []; s.forEach(d => L.push(Object.assign({ uid: d.id }, d.data()))); AD.data.bans = L; },
  async cfg() { const s = await fsm().getDoc(dref('game_config', 'main')); AD.data.cfg = s.exists() ? s.data() : {}; }
};
const NEED = { sum: ['board', 'pres', 'bugs', 'rev'], ply: ['board', 'pres', 'rev', 'bans'], cfg: ['cfg'], bug: ['bugs'], rev: ['rev', 'pres', 'board', 'bugs'], log: ['log'], shop: [] };
async function load(tab, force) { AD.loading = true; if (UI.cur === 'rbadm') UI.rerender(); const errs = [];
  for (const k of NEED[tab] || []) if (force || !AD.data[k]) { try { await LOAD[k](); } catch (e) { errs.push(k + ': ' + SHOP.err(e)); } }
  AD.loading = false; AD.lerr = errs.join(' · '); if (UI.cur === 'rbadm') UI.rerender(); }
const online2 = () => (AD.data.pres || []).filter(p => Date.now() - (p.t || 0) < 150000);

/* ---------- tabs ---------- */
function tSum() { const B = AD.data.board || [], P = AD.data.pres || [], on = online2(), now = Date.now(), d1 = B.filter(r => now - (r.upd || 0) < 864e5).length, d7 = B.filter(r => now - (r.upd || 0) < 7 * 864e5).length, bugs = AD.data.bugs || [], open = bugs.filter(b => b.status !== 'done').length;
  const box = (n, l, c) => `<div class="px-kpi ${c || ''}"><b>${n}</b><small>${l}</small></div>`;
  const bucket = [[1, 9], [10, 19], [20, 29], [30, 49], [50, 999]].map(([a, b]) => [a + (b > 900 ? '+' : '–' + b), B.filter(r => (r.lvl | 0) >= a && (r.lvl | 0) <= b).length]), mx = Math.max(1, ...bucket.map(x => x[1]));
  const byStage = {}; for (const p of on) { const k = p.st >= 0 ? stName(p.st) : TR('menus', 'menu'); byStage[k] = (byStage[k] || 0) + 1; }
  const fpsL = on.filter(p => p.fps > 0), fpsAvg = fpsL.length ? Math.round(fpsL.reduce((a, p) => a + p.fps, 0) / fpsL.length) : 0, lowF = fpsL.filter(p => p.fps < 28).length;
  const S = SHOP.orders && SHOP.orders.length ? SHOP.stats(SHOP.orders) : null;
  return `<div class="px-kpis">${box(on.length, TR('Online now', 'Online sekarang'), 'ok')}${box(P.length, TR('Played in 24 h', 'Bermain 24 jam'))}${box(B.length, TR('Players (leaderboard)', 'Pemain (papan peringkat)'))}${box(d1 + ' / ' + d7, TR('Active 1 d / 7 d', 'Aktif 1 hari / 7 hari'))}${box(open, TR('Open bug reports', 'Laporan bug terbuka'), open ? 'bad' : '')}${box((AD.data.rev || []).length, TR('Reviewers', 'Reviewer'))}${box(fpsAvg ? fpsAvg + ' FPS' : '-', TR('Average FPS online', 'Rata-rata FPS online') + (lowF ? ' · ' + lowF + ' < 28' : ''), lowF ? 'wait' : '')}${S ? box(rupiah(S.sum), TR('Shop revenue', 'Pendapatan toko'), 'gold') : ''}</div>
  <div class="rb-sub">${TR('Player levels', 'Level pemain')}</div>${bucket.map(([l, n]) => `<div class="ad-bar"><span>Lv ${l}</span><i style="width:${Math.round(n / mx * 100)}%"></i><b>${n}</b></div>`).join('')}
  <div class="rb-sub">${TR('Where online players are', 'Posisi pemain online')}</div>${Object.keys(byStage).length ? Object.entries(byStage).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `<div class="px-arow"><div class="tx"><b>${esc(k)}</b></div><b>${n}</b></div>`).join('') : `<p class="hint">${TR('Nobody online.', 'Tidak ada yang online.')}</p>`}
  <p class="hint">${TR('Online = active in the last 2½ minutes. Players appear here after signing in with this version.', 'Online = aktif dalam 2½ menit terakhir. Pemain muncul setelah login dengan versi ini.')}</p>`; }

function itemOpts() { const L = []; for (const id in SWORDS) if (!/^px_/.test(id)) L.push([id, '⚔ ' + SWORDS[id].n]); for (const id in ARMORS) if (!/^px_/.test(id)) L.push([id, '🛡 ' + ARMORS[id].n]);
  for (const id in X.GEAR) { const g = X.GEAR[id]; if (!g || g.px || SWORDS[id] || ARMORS[id]) continue; L.push([id, '◆ ' + GC.itemName(id)]); } for (const k in X.EGG) L.push(['egg:' + k, '🥚 ' + TR(...X.EGG[k].n)]); return L; }
function tPly() { if (AD.sel) return plyDetail(AD.sel); const q = AD.q.toLowerCase(), B = (AD.data.board || []).filter(r => !q || String(r.name || '').toLowerCase().includes(q) || r.uid.toLowerCase().startsWith(q)), on = new Set(online2().map(p => p.uid)), rv = new Set((AD.data.rev || []).map(r => r.uid)), bn = new Set((AD.data.bans || []).map(r => r.uid));
  return `<div class="row"><input id="ad_q" class="px-pr ad-q" placeholder="${TR('name or account ID', 'nama atau ID akun')}" value="${esc(AD.q)}"><button data-a="rbadq">${TR('Search', 'Cari')}</button><button data-a="rbadre">${TR('Refresh', 'Muat ulang')}</button></div>
  <p class="hint">${B.length} ${TR('players', 'pemain')} · ${TR('from the leaderboard (players who signed in and played)', 'dari papan peringkat (pemain yang login dan bermain)')}</p>
  ${B.slice(0, 150).map(r => `<button class="px-arow ad-row" data-a="rbadsel:${r.uid}"><div class="tx"><b>${on.has(r.uid) ? '<i class="ad-dot"></i>' : ''}${esc(String(r.name || '?').slice(0, 24))}${rv.has(r.uid) ? ' · <span class="ad-tag rv">REVIEWER</span>' : ''}${bn.has(r.uid) ? ' · <span class="ad-tag bn">' + TR('BLOCKED', 'DIBLOKIR') + '</span>' : ''}</b><small>Lv ${r.lvl | 0} · ${TR('bosses', 'boss')} ${r.boss | 0} · ${TR('played', 'main')} ${Math.round((r.play | 0) / 60)} ${TR('h', 'jam')} · ${ago(r.upd)} · <code>${esc(r.uid.slice(0, 12))}…</code></small></div></button>`).join('')}`; }
function plyDetail(uid) { const r = (AD.data.board || []).find(x => x.uid === uid) || { uid }, p = (AD.data.pres || []).find(x => x.uid === uid), rv = (AD.data.rev || []).find(x => x.uid === uid), bn = (AD.data.bans || []).find(x => x.uid === uid), sv = AD.data['save_' + uid], gifts = AD.data['gifts_' + uid] || [];
  const opts = itemOpts(), chips = (arr, k) => arr.map((id, i) => `<span class="ad-chip">${esc(GC.itemName(id))}<button data-a="rbadrm:${k}:${i}">×</button></span>`).join('') || `<small class="hint">${TR('none', 'tidak ada')}</small>`;
  let sum = ''; if (sv) { sum = sv.err ? `<p class="hint px-err">${esc(sv.err)}</p>` : `<p class="hint">${TR('Cloud save', 'Save cloud')}: Lv ${sv.lvl} · ${sv.gold} gold · ${sv.sw} ${TR('swords', 'pedang')} · ${sv.ar} ${TR('armors', 'zirah')} · ${sv.maps}/50 map · ${TR('updated', 'diperbarui')} ${ago(sv.t)}</p>`; }
  return `<div class="row"><button data-a="rbadsel:">← ${TR('All players', 'Semua pemain')}</button></div>
  <h3 class="ad-h">${esc(String(r.name || '?'))} ${rv ? '<span class="ad-tag rv">REVIEWER</span>' : ''} ${bn ? '<span class="ad-tag bn">' + TR('BLOCKED', 'DIBLOKIR') + '</span>' : ''}</h3>
  <p class="hint"><code>${esc(uid)}</code> <button class="px-mini" data-a="pxcopy:${esc(uid)}">${TR('copy', 'salin')}</button><br>Lv ${r.lvl | 0} · ${TR('bosses', 'boss')} ${r.boss | 0} · PvP ${r.pvpW | 0}W/${r.pvpL | 0}L · ${TR('achievements', 'pencapaian')} ${r.ach | 0} · ${TR('last seen', 'terakhir aktif')} ${ago(p ? p.t : r.upd)}${p && Date.now() - p.t < 150000 ? ' · <b class="ad-on">ONLINE</b> ' + esc(p.st >= 0 ? stName(p.st) : TR('in menus', 'di menu')) + (p.fps ? ' · ' + p.fps + ' FPS' : '') : ''}${bn && bn.why ? '<br>' + TR('Reason', 'Alasan') + ': ' + esc(bn.why) : ''}</p>
  ${sum || `<div class="row"><button data-a="rbadsave:${uid}">${TR('Read cloud save', 'Baca save cloud')}</button></div>`}
  <div class="rb-sub">${TR('Send to this player', 'Kirim ke pemain ini')}</div>
  <div class="px-vf"><div class="row">${inp('ag_gold', '', TR('Gold + / −', 'Gold + / −'), ' inputmode="numeric"')}${inp('ag_setg', '', TR('Set gold to', 'Atur gold menjadi'), ' inputmode="numeric"')}${inp('ag_exp', '', 'EXP +', ' inputmode="numeric"')}${inp('ag_lvl', '', TR('Set level', 'Atur level'), ' inputmode="numeric"')}${inp('ag_pot', '', TR('Potions +', 'Ramuan +'), ' inputmode="numeric"')}</div>
  <div class="row">${sel('ag_item', '', opts, TR('Item', 'Item'))}<button data-a="rbadadd:items">${TR('Give', 'Beri')}</button><button data-a="rbadadd:take">${TR('Take away', 'Ambil')}</button></div>
  <p class="hint">${TR('Give', 'Beri')}: ${chips(AD.items, 'items')}</p><p class="hint">${TR('Take away', 'Ambil')}: ${chips(AD.take, 'take')}</p>
  ${inp('ag_msg', '', TR('Message shown to the player (optional)', 'Pesan untuk pemain (opsional)'), ' maxlength="80"')}
  <div class="row"><button class="pri" data-a="rbadgift:${uid}"${AD.busy ? ' disabled' : ''}>${TR('Send', 'Kirim')}</button></div>
  <p class="hint">${TR('Applied by the player\'s game the next time it is online, exactly once. Premium shop items are managed in Shop.', 'Diterapkan oleh game pemain saat berikutnya online, tepat satu kali. Item toko premium dikelola di tab Toko.')}</p></div>
  <div class="rb-sub">${TR('Account', 'Akun')}</div><div class="row ad-acts"><button data-a="rbadrev:${uid}">${rv ? TR('Remove reviewer', 'Cabut reviewer') : TR('Make reviewer', 'Jadikan reviewer')}</button>${rv ? `<button data-a="rbadreset:${uid}">${TR('Reset progress', 'Reset progres')}</button>` : ''}<button data-a="rbadban:${uid}">${bn ? TR('Unblock', 'Buka blokir') : TR('Block', 'Blokir')}</button><button data-a="rbadunboard:${uid}">${TR('Remove from leaderboard', 'Hapus dari papan peringkat')}</button></div>
  ${bn ? '' : inp('ag_why', '', TR('Reason for blocking (shown to the player)', 'Alasan blokir (ditampilkan ke pemain)'), ' maxlength="120"')}
  <div class="rb-sub">${TR('Sent before', 'Riwayat kiriman')}</div>${gifts.length ? gifts.map(g => `<div class="px-arow"><div class="tx"><small>${ago(g.at)} · ${g.claimed ? TR('received', 'diterima') : TR('waiting', 'menunggu')} · ${esc(giftText(g))}</small></div></div>`).join('') : `<p class="hint">${TR('Nothing yet.', 'Belum ada.')}</p>`}`; }
const giftText = g => [g.gold ? (g.gold > 0 ? '+' : '') + g.gold + ' gold' : '', g.setGold != null ? 'gold=' + g.setGold : '', g.exp ? '+' + g.exp + ' EXP' : '', g.setLvl ? 'Lv ' + g.setLvl : '', g.potions ? '+' + g.potions + ' ' + TR('potions', 'ramuan') : '', (g.items || []).map(GC.itemName).join(', '), (g.take || []).length ? '−' + g.take.map(GC.itemName).join(', ') : '', g.reset ? 'RESET' : '', g.msg ? '"' + g.msg + '"' : ''].filter(Boolean).join(' · ');

function tCfg() { const c = AD.data.cfg || {}, s = AD.sub; let h = `<div class="row px-tabs">${CSUB.map(x => `<button class="seg ${s === x[0] ? 'on' : ''}" data-a="rbadsub:${x[0]}">${TR(x[1], x[2])}</button>`).join('')}</div><div class="px-vf">`;
  if (s === 'umum') { const M = c.maint || {}, A = c.ann || {}, B = c.beta || {};
    h += `<div class="rb-sub">Maintenance</div>${chk('cf_mon', M.on, TR('Maintenance on (players cannot play; admins and reviewers can)', 'Maintenance aktif (pemain tidak bisa bermain; admin dan reviewer tetap bisa)'))}${inp('cf_mmsg', M.msg, TR('Message', 'Pesan'), ' maxlength="200"')}${inp('cf_muntil', dtIn(M.until), TR('Until (optional)', 'Sampai (opsional)'), ' type="datetime-local"')}
    <div class="rb-sub">${TR('Announcement', 'Pengumuman')}</div>${chk('cf_aon', A.on, TR('Show on the title screen and once as a notice', 'Tampilkan di layar judul dan sekali sebagai pemberitahuan'))}${inp('cf_atxt', A.text, TR('Text', 'Teks'), ' maxlength="300"')}${sel('cf_akind', A.kind || 'info', [['info', 'Info'], ['warn', TR('Warning', 'Peringatan')]], TR('Type', 'Jenis'))}
    <div class="rb-sub">${TR('Beta Review schedule', 'Jadwal Beta Review')}</div>${chk('cf_bon', B.on, TR('Show the schedule', 'Tampilkan jadwal'))}${chk('cf_bonly', B.only, TR('During the schedule only reviewers and admins can play', 'Selama jadwal hanya reviewer dan admin yang bisa bermain'))}<div class="row">${inp('cf_bs', dtIn(B.start), TR('Start', 'Mulai'), ' type="datetime-local"')}${inp('cf_be', dtIn(B.end), TR('End', 'Selesai'), ' type="datetime-local"')}</div>${inp('cf_bnote', B.note, TR('Note', 'Catatan'), ' maxlength="160"')}`; }
  else if (s === 'game') { const U = c.mul || {}, P = c.price || {}, F = c.gfx || {}, mon = c.mon || {};
    h += `<div class="rb-sub">${TR('Rates (1 = normal)', 'Rate (1 = normal)')}</div><div class="row">${[['gold', 'Gold'], ['exp', 'EXP'], ['drop', TR('Item drop', 'Drop item')], ['mhp', TR('Monster HP', 'HP monster')], ['mdmg', TR('Monster damage', 'Damage monster')]].map(([k, l]) => inp('cf_m_' + k, U[k] == null ? 1 : U[k], l, ' inputmode="decimal"')).join('')}</div>
    <p class="hint">${TR('Monster HP and damage together are the difficulty. They apply to monsters spawned after the change.', 'HP dan damage monster bersama-sama menjadi tingkat kesulitan. Berlaku untuk monster yang muncul setelah perubahan.')}</p>
    <div class="rb-sub">${TR('One monster', 'Monster tertentu')}</div><div class="row">${sel('cf_mt', '', Object.keys(ENEMY).sort().map(k => [k, (ENEMY[k].n || ENEMY[k].name || k) + ' (' + k + ')']), TR('Monster', 'Monster'))}${inp('cf_mth', 1, 'HP ×', ' inputmode="decimal"')}${inp('cf_mtd', 1, 'Damage ×', ' inputmode="decimal"')}<button data-a="rbadmon">${TR('Add / change', 'Tambah / ubah')}</button></div>
    ${Object.keys(mon).map(k => `<span class="ad-chip">${esc(k)} HP×${mon[k].hp} DMG×${mon[k].dmg}<button data-a="rbadmonrm:${k}">×</button></span>`).join('') || `<p class="hint">${TR('No overrides.', 'Belum ada pengaturan khusus.')}</p>`}
    <div class="rb-sub">${TR('Prices (1 = normal)', 'Harga (1 = normal)')}</div><div class="row">${inp('cf_p_egg', P.egg == null ? 1 : P.egg, TR('Pet eggs (gold)', 'Telur pet (gold)'), ' inputmode="decimal"')}${inp('cf_p_forge', P.forge == null ? 1 : P.forge, TR('Forging equipment (gold)', 'Tempa equipment (gold)'), ' inputmode="decimal"')}</div><p class="hint">${TR('Premium (rupiah) prices for swords, armor, helmets and pets: Shop tab.', 'Harga premium (rupiah) pedang, zirah, helm dan pet: tab Toko.')}</p>
    <div class="rb-sub">${TR('Graphics', 'Grafis')}</div><div class="row">${sel('cf_gdef', F.def || '', [['', TR('Leave to player', 'Biarkan pemain')], ['low', TR('Low', 'Rendah')], ['medium', TR('Medium', 'Sedang')], ['high', TR('High', 'Tinggi')]], TR('Default for players who never chose', 'Bawaan untuk pemain yang belum memilih'))}${sel('cf_gfps', F.maxFps || 0, [[0, TR('No limit', 'Tanpa batas')], [45, '45'], [30, '30']], TR('Maximum FPS for everyone', 'FPS maksimum untuk semua'))}</div>`; }
  else if (s === 'event') { const E = c.event || {}, R = E.reward || {}, EM = E.mul || {};
    h += `${chk('cf_eon', E.on, TR('Event on', 'Event aktif'))}<div class="row">${inp('cf_en', E.name, TR('Name', 'Nama'), ' maxlength="40"')}${inp('cf_es', dtIn(E.start), TR('Start', 'Mulai'), ' type="datetime-local"')}${inp('cf_ee', dtIn(E.end), TR('End', 'Selesai'), ' type="datetime-local"')}</div>${inp('cf_ed', E.desc, TR('Description', 'Deskripsi'), ' maxlength="140"')}
    <div class="rb-sub">${TR('Extra rates during the event', 'Rate tambahan selama event')}</div><div class="row">${[['gold', 'Gold'], ['exp', 'EXP'], ['drop', TR('Item drop', 'Drop item')]].map(([k, l]) => inp('cf_em_' + k, EM[k] == null ? 1 : EM[k], l + ' ×', ' inputmode="decimal"')).join('')}</div>
    <div class="rb-sub">${TR('Reward, once per player', 'Hadiah, sekali per pemain')}</div><div class="row">${inp('cf_erg', R.gold || 0, 'Gold', ' inputmode="numeric"')}${inp('cf_erp', R.potions || 0, TR('Potions', 'Ramuan'), ' inputmode="numeric"')}</div>${inp('cf_eri', (R.items || []).join(', '), TR('Item IDs, comma separated (see the item list under Players)', 'ID item, dipisah koma (lihat daftar item di tab Pemain)'), ' maxlength="300"')}`; }
  else if (s === 'quest') { const off = new Set((c.quests && c.quests.off) || []), byC = {}; for (const q of GC.allQuests()) (byC[q.cat] = byC[q.cat] || []).push(q);
    h += `<p class="hint">${TR('Ticked = switched off: hidden from the quest list and cannot be claimed. Daily and weekly quests are not affected.', 'Dicentang = dimatikan: hilang dari daftar quest dan tidak bisa diklaim. Quest harian dan mingguan tidak terpengaruh.')}</p>`;
    for (const cat in byC) h += `<div class="rb-sub">${chk('cq_cat_' + cat, off.has('cat:' + cat), TR('All of ', 'Semua ') + esc(cat))}</div><div class="ad-grid">${byC[cat].map(q => chk('cq_' + q.id, off.has(q.id), esc(TR(q.tx[0], q.tx[1])).slice(0, 60))).join('')}</div>`; }
  else if (s === 'map') { const off = new Set((c.maps && c.maps.off) || []), ids = []; for (let i = 0; i <= 64; i++) if (STAGES[i]) ids.push(i);
    h += `<p class="hint">${TR('Ticked = closed for players. Admins and reviewers can still enter. All 50 maps stay in the game.', 'Dicentang = ditutup untuk pemain. Admin dan reviewer tetap bisa masuk. Ke-50 map tetap ada di game.')}</p><div class="ad-grid">${ids.map(i => chk('cm_' + i, off.has(i), esc(stName(i)))).join('')}</div>`; }
  h += `${AD.msg ? `<p class="hint px-err">${esc(AD.msg)}</p>` : ''}<div class="row end"><button class="pri" data-a="rbadcfg"${AD.busy ? ' disabled' : ''}>${TR('Save changes', 'Simpan perubahan')}</button></div></div>`; return h; }
function readCfg(c) { const s = AD.sub, o = JSON.parse(JSON.stringify(c || {})), n = (id, d, lo, hi) => { const x = parseFloat(String(v(id)).replace(',', '.')); return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; }, ids = t => String(t || '').split(/[\s,]+/).filter(x => x && GC.itemKind(x) && !/^px_/.test(x)).slice(0, 20);
  if (s === 'umum') { o.maint = { on: !!v('cf_mon'), msg: String(v('cf_mmsg')).slice(0, 200), until: dtOut(v('cf_muntil')) };
    const old = o.ann || {}, text = String(v('cf_atxt')).slice(0, 300); o.ann = { on: !!v('cf_aon'), text, kind: v('cf_akind') === 'warn' ? 'warn' : 'info', id: text !== old.text || !old.id ? Date.now().toString(36) : old.id };
    o.beta = { on: !!v('cf_bon'), only: !!v('cf_bonly'), start: dtOut(v('cf_bs')), end: dtOut(v('cf_be')), note: String(v('cf_bnote')).slice(0, 160) }; }
  else if (s === 'game') { o.mul = {}; for (const k of ['gold', 'exp', 'drop', 'mhp', 'mdmg']) o.mul[k] = n('cf_m_' + k, 1, k === 'mdmg' ? 0 : .05, 20);
    o.price = { egg: n('cf_p_egg', 1, .1, 10), forge: n('cf_p_forge', 1, .1, 10) }; o.gfx = { def: ['low', 'medium', 'high'].includes(v('cf_gdef')) ? v('cf_gdef') : '', maxFps: [30, 45].includes(+v('cf_gfps')) ? +v('cf_gfps') : 0 }; }
  else if (s === 'event') { const old = o.event || {}; o.event = { on: !!v('cf_eon'), name: String(v('cf_en')).slice(0, 40), desc: String(v('cf_ed')).slice(0, 140), start: dtOut(v('cf_es')), end: dtOut(v('cf_ee')), mul: { gold: n('cf_em_gold', 1, .1, 10), exp: n('cf_em_exp', 1, .1, 10), drop: n('cf_em_drop', 1, .1, 10) }, reward: { gold: Math.round(n('cf_erg', 0, 0, 1e6)), potions: Math.round(n('cf_erp', 0, 0, 9)), items: ids(v('cf_eri')) } };
    o.event.id = old.id && old.name === o.event.name && old.start === o.event.start ? old.id : 'E' + Date.now().toString(36); }
  else if (s === 'quest') { const off = []; const cats = new Set(GC.allQuests().map(q => q.cat)); for (const c2 of cats) if (v('cq_cat_' + c2)) off.push('cat:' + c2); for (const q of GC.allQuests()) if (v('cq_' + q.id)) off.push(q.id); o.quests = { off }; }
  else if (s === 'map') { const off = []; for (let i = 0; i <= 64; i++) if (STAGES[i] && v('cm_' + i)) off.push(i); o.maps = { off }; }
  return o; }

function tBug() { const f = AD.bugF, L = (AD.data.bugs || []).filter(b => f === 'all' || (f === 'new' ? b.status === 'new' : f === 'doing' ? b.status === 'doing' : b.status === 'done')), cat = Object.fromEntries(GC.BUGCAT.map(c => [c[0], TR(c[1], c[2])]));
  return `<div class="row px-tabs">${[['new', TR('New', 'Baru')], ['doing', TR('In progress', 'Diproses')], ['done', TR('Done', 'Selesai')], ['all', TR('All', 'Semua')]].map(x => `<button class="seg ${f === x[0] ? 'on' : ''}" data-a="rbadbf:${x[0]}">${x[1]} (${(AD.data.bugs || []).filter(b => x[0] === 'all' || b.status === x[0]).length})</button>`).join('')}<button data-a="rbadre">${TR('Refresh', 'Muat ulang')}</button></div>
  ${L.length ? L.map(b => `<div class="px-arow"><div class="tx"><b>${esc(cat[b.cat] || b.cat)} · ${esc(b.stn || TR('menu', 'menu'))}${b.rv ? ' · <span class="ad-tag rv">REVIEWER</span>' : ''}</b><p class="ad-txt">${esc(b.text)}</p><small><code>${esc(b.id)}</code> · ${esc(b.name || '?')} · Lv ${b.lvl | 0} · ${b.fps | 0} FPS · ${esc(b.gfx || '')} · ${when(b.at)}<br>${esc(b.dev || '')}${b.note ? '<br>' + TR('Note', 'Catatan') + ': ' + esc(b.note) : ''}</small></div><div class="acts">${b.status !== 'doing' ? `<button data-a="rbadbs:${b.id}:doing">${TR('In progress', 'Diproses')}</button>` : ''}${b.status !== 'done' ? `<button class="pri" data-a="rbadbs:${b.id}:done">${TR('Done', 'Selesai')}</button>` : `<button data-a="rbadbs:${b.id}:new">${TR('Reopen', 'Buka lagi')}</button>`}</div></div>`).join('') : `<p class="hint">${TR('No reports in this list.', 'Tidak ada laporan di daftar ini.')}</p>`}`; }

function tRev() { const R = AD.data.rev || [], P = AD.data.pres || [], B = AD.data.board || [], bugs = AD.data.bugs || [];
  return `<p class="hint">${TR('Reviewers can play during maintenance and in closed maps, and get the reviewer tools (gold, equipment, teleport, own reset, bug report).', 'Reviewer bisa bermain saat maintenance dan di map yang ditutup, serta mendapat alat reviewer (gold, equipment, teleport, reset sendiri, lapor bug).')}</p>
  <div class="px-vf"><div class="row">${inp('rv_uid', '', TR('Account ID (28 characters)', 'ID akun (28 karakter)'), ' maxlength="40"')}${inp('rv_name', '', TR('Name / note', 'Nama / catatan'), ' maxlength="40"')}<button class="pri" data-a="rbadrevadd">${TR('Add reviewer', 'Tambah reviewer')}</button></div><p class="hint">${TR('The player finds the ID under Premium Shop → My purchases.', 'Pemain menemukan ID di Toko Premium → Riwayat pembelian.')}</p></div>
  ${R.length ? R.map(r => { const p = P.find(x => x.uid === r.uid), b = B.find(x => x.uid === r.uid), n = bugs.filter(x => x.uid === r.uid).length;
    return `<div class="px-arow"><div class="tx"><b>${esc(r.name || (b && b.name) || '?')}</b><small><code>${esc(r.uid)}</code><br>${TR('last active', 'terakhir aktif')} ${ago(p ? p.t : b && b.upd)}${p && Date.now() - p.t < 150000 ? ' · <b class="ad-on">ONLINE</b> ' + esc(p.st >= 0 ? stName(p.st) : 'menu') : ''} · Lv ${(b && b.lvl) | 0} · ${n} ${TR('reports', 'laporan')} · ${TR('since', 'sejak')} ${when(r.at)}</small></div><div class="acts"><button data-a="rbadsel2:${r.uid}">${TR('Open', 'Buka')}</button><button data-a="rbadrev:${r.uid}">${TR('Remove', 'Cabut')}</button></div></div>`; }).join('') : `<p class="hint">${TR('No reviewers yet.', 'Belum ada reviewer.')}</p>`}`; }

function tLog() { const L = AD.data.log || []; return `<div class="row"><button data-a="rbadre">${TR('Refresh', 'Muat ulang')}</button></div>${L.length ? L.map(l => `<div class="px-arow"><div class="tx"><b>${esc(l.act)}</b><small>${when(l.at)} · ${esc(l.byName || String(l.by || '').slice(0, 10))}${l.target ? ' · ' + esc(l.target) : ''}${l.info ? '<br>' + esc(l.info) : ''}</small></div></div>`).join('') : `<p class="hint">${TR('No entries yet.', 'Belum ada catatan.')}</p>`}<p class="hint">${TR('Entries cannot be edited or deleted, also not by admins.', 'Catatan tidak bisa diubah atau dihapus, termasuk oleh admin.')}</p>`; }

UI.S.rbadm = function () { if (!SHOP.admin && !SHOP.staff) return `<div class="panel wide">${hd('lock', 'Admin')}<p class="hint">${TR('This account is not an administrator.', 'Akun ini bukan administrator.')}</p><div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`;
  const f = { sum: tSum, ply: tPly, cfg: tCfg, bug: tBug, rev: tRev, log: tLog, role: () => (RB.roleTab ? RB.roleTab() : ''), chat: () => (RB.chatTab ? RB.chatTab() : ''), shop: () => `<p class="hint">${TR('Orders, payment checks, rupiah prices and premium items.', 'Pesanan, verifikasi pembayaran, harga rupiah dan item premium.')}</p><div class="row"><button class="pri" data-a="pxadmin:ord">${TR('Open shop admin', 'Buka admin toko')}</button></div>` }[AD.tab] || tSum;
  let body = ''; try { body = f(); } catch (e) { console.error('[ADMIN] ui', e); body = `<p class="hint px-err">${esc(String(e))}</p>`; }
  const open = (AD.data.bugs || []).filter(b => b.status === 'new').length;
  return `<div class="panel wide pxs rbadm">${hd('crown', TR('ADMIN PANEL', 'PANEL ADMIN'), `<span class="px-acc ok">${esc(CLOUD.name ? CLOUD.name() : '')}</span>`)}<div class="row px-tabs">${ATAB.filter(t => (t[0] !== 'role' || SHOP.role === 'owner') && (t[0] !== 'shop' || SHOP.admin)).map(t => `<button class="seg ${AD.tab === t[0] ? 'on' : ''}" data-a="rbadm:${t[0]}">${img(t[3], 'px-ti')}${TR(t[1], t[2])}${t[0] === 'bug' && open ? `<i class="wbd">${open}</i>` : ''}</button>`).join('')}</div>
  <div class="px-abody">${AD.loading ? `<p class="hint">${TR('Loading…', 'Memuat…')}</p>` : body}${AD.lerr ? `<p class="hint px-err">${esc(AD.lerr)}</p>` : ''}</div><div class="row end"><button data-a="rbrev">${TR('Reviewer tools', 'Alat reviewer')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`; };

/* ---------- actions ---------- */
Object.assign(UIX, {
  rbadm(tab) { if (!SHOP.admin && !SHOP.staff) { UI.toast('Admin', TR('Not an administrator.', 'Bukan administrator.')); return; } if (tab) { AD.tab = tab; AD.msg = ''; } if (this.cur === 'rbadm') this.rerender(); else this.go('rbadm'); load(AD.tab, false); },
  rbadre() { load(AD.tab, true); },
  rbadsub(s) { AD.sub = s; AD.msg = ''; this.rerender(); },
  rbadq() { AD.q = String(v('ad_q')).trim(); this.rerender(); },
  rbadsel(uid) { if (uid !== AD.sel) AD.f = {}; AD.sel = uid || ''; AD.items = []; AD.take = []; AD.msg = ''; this.rerender(); if (uid) abusy(async () => { const m = fsm(), s = await m.getDocs(m.query(cref('admin_gifts'), m.where('uid', '==', uid))); const L = []; s.forEach(d => L.push(Object.assign({ id: d.id }, d.data()))); L.sort((a, b) => ms(b.at) - ms(a.at)); AD.data['gifts_' + uid] = L; }); },
  rbadsel2(uid) { AD.tab = 'ply'; UIX.rbadsel.call(this, uid); load('ply', false); },
  rbadsave(uid) { abusy(async () => { const s = await fsm().getDoc(dref('saves', uid)); if (!s.exists()) { AD.data['save_' + uid] = { err: TR('No cloud save for this account.', 'Akun ini belum punya save cloud.') }; return; } const d = s.data(); let S = {}; try { S = JSON.parse(d.save || '{}'); } catch (e) {}
      let maps = 0; try { for (const k in (S.w && S.w.map) || {}) if (S.w.map[k] && S.w.map[k].c && +k >= 10 && +k < 60) maps++; } catch (e) {} AD.data['save_' + uid] = { lvl: S.lvl | 0, gold: S.gold | 0, sw: (S.swords || []).length, ar: (S.armors || []).length, maps, t: d.updatedAt || d.client }; }); },
  rbadadd(k) { keepForm(); const id = v('ag_item'); if (!id) return; const a = k === 'take' ? AD.take : AD.items; if (!a.includes(id) && a.length < 20) a.push(id); this.rerender(); },
  rbadrm(k, i) { keepForm(); (k === 'take' ? AD.take : AD.items).splice(+i, 1); this.rerender(); },
  rbadgift(uid) { const int = id => { const s = String(v(id)).replace(/[^\d-]/g, ''); return s === '' || s === '-' ? null : Math.max(-1e7, Math.min(1e7, parseInt(s, 10))); };
    const g = { uid, by: SHOP.uid(), at: Date.now(), claimed: false }, gold = int('ag_gold'), setG = int('ag_setg'), exp = int('ag_exp'), lvl = int('ag_lvl'), pot = int('ag_pot'), msg = String(v('ag_msg')).slice(0, 80);
    if (gold) g.gold = gold; if (setG != null) g.setGold = Math.max(0, setG); if (exp > 0) g.exp = exp; if (lvl > 0) g.setLvl = Math.min(200, lvl); if (pot) g.potions = Math.max(-99, Math.min(99, pot)); if (AD.items.length) g.items = AD.items.slice(); if (AD.take.length) g.take = AD.take.slice(); if (msg) g.msg = msg;
    if (Object.keys(g).length <= 4) { UI.toast('Admin', TR('Nothing to send.', 'Tidak ada yang dikirim.')); return; }
    const go = () => abusy(async () => { const id = 'G' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await adWrite([{ ref: dref('admin_gifts', id), data: g }], 'gift', uid, giftText(g)); AD.items = []; AD.take = []; AD.f = {}; await UIX.rbadsel.call(UI, uid); }, TR('Sent. The player receives it the next time the game is online.', 'Terkirim. Pemain menerimanya saat game berikutnya online.'));
    if (g.take || g.setGold != null || g.setLvl || g.gold < 0) RB.confirm(TR('This lowers or replaces the player\'s data: ', 'Ini mengurangi atau mengganti data pemain: ') + giftText(g) + TR('. Continue?', '. Lanjutkan?'), go); else go(); },
  rbadrev(uid) { const has = (AD.data.rev || []).some(r => r.uid === uid), name = ((AD.data.board || []).find(r => r.uid === uid) || {}).name || '';
    const go = () => abusy(async () => { await adWrite([has ? { ref: dref('reviewers', uid), del: true } : { ref: dref('reviewers', uid), data: { name: String(name).slice(0, 40), by: SHOP.uid(), at: Date.now() } }], has ? 'reviewer-remove' : 'reviewer-add', uid, name); await LOAD.rev(); }, has ? TR('Reviewer removed.', 'Reviewer dicabut.') : TR('Reviewer added.', 'Reviewer ditambahkan.'));
    if (has) RB.confirm(TR('Remove reviewer rights from this account?', 'Cabut hak reviewer dari akun ini?'), go); else go(); },
  rbadrevadd() { const uid = String(v('rv_uid')).trim(), name = String(v('rv_name')).trim(); if (!/^[A-Za-z0-9]{20,40}$/.test(uid)) { UI.toast('Admin', TR('That is not a full account ID.', 'Itu bukan ID akun lengkap.')); return; }
    abusy(async () => { await adWrite([{ ref: dref('reviewers', uid), data: { name: name.slice(0, 40), by: SHOP.uid(), at: Date.now() } }], 'reviewer-add', uid, name); await LOAD.rev(); }, TR('Reviewer added.', 'Reviewer ditambahkan.')); },
  rbadreset(uid) { RB.confirm(TR('Reset ALL progress of this reviewer account? Their game keeps a backup on their device.', 'Reset SEMUA progres akun reviewer ini? Game mereka menyimpan cadangan di perangkatnya.'), () => abusy(async () => { const id = 'G' + Date.now().toString(36) + 'R'; await adWrite([{ ref: dref('admin_gifts', id), data: { uid, by: SHOP.uid(), at: Date.now(), claimed: false, reset: true } }], 'reviewer-reset', uid, ''); await UIX.rbadsel.call(UI, uid); }, TR('Reset sent.', 'Reset terkirim.')), TR('Reset', 'Reset')); },
  rbadban(uid) { const has = (AD.data.bans || []).some(r => r.uid === uid), why = String(v('ag_why') || '').slice(0, 120);
    RB.confirm(has ? TR('Unblock this account?', 'Buka blokir akun ini?') : TR('Block this account? It cannot play, post to the leaderboard, order or report until unblocked.', 'Blokir akun ini? Akun tidak bisa bermain, masuk papan peringkat, memesan, atau melapor sampai blokir dibuka.'), () => abusy(async () => { await adWrite([has ? { ref: dref('bans', uid), del: true } : { ref: dref('bans', uid), data: { why, by: SHOP.uid(), at: Date.now() } }], has ? 'unblock' : 'block', uid, why); await LOAD.bans(); }, has ? TR('Unblocked.', 'Blokir dibuka.') : TR('Blocked.', 'Diblokir.')), has ? TR('Unblock', 'Buka blokir') : TR('Block', 'Blokir')); },
  rbadunboard(uid) { RB.confirm(TR('Remove this player from the leaderboard? It comes back when they play again unless they are blocked.', 'Hapus pemain ini dari papan peringkat? Akan muncul lagi saat mereka bermain, kecuali diblokir.'), () => abusy(async () => { await adWrite([{ ref: dref('board', uid), del: true }], 'board-remove', uid, ''); await LOAD.board(); AD.sel = ''; }, TR('Removed.', 'Dihapus.')), TR('Remove', 'Hapus')); },
  rbadmon() { const k = v('cf_mt'), h = parseFloat(String(v('cf_mth')).replace(',', '.')), d = parseFloat(String(v('cf_mtd')).replace(',', '.')); if (!ENEMY[k] || !(h > 0) || !(d >= 0)) return; const c = AD.data.cfg = AD.data.cfg || {}; c.mon = c.mon || {}; c.mon[k] = { hp: Math.min(20, h), dmg: Math.min(20, d) }; AD.dirty = 1; UI.toast('Admin', TR('Press Save changes to apply.', 'Tekan Simpan perubahan untuk menerapkan.')); this.rerender(); },
  rbadmonrm(k) { const c = AD.data.cfg || {}; if (c.mon) delete c.mon[k]; AD.dirty = 1; this.rerender(); },
  rbadcfg() { const before = AD.data.cfg || {}, after = readCfg(before), danger = (after.maint && after.maint.on && !(before.maint && before.maint.on)) || (after.beta && after.beta.only && !(before.beta && before.beta.only)) || ((after.maps && after.maps.off || []).length > (before.maps && before.maps.off || []).length);
    const go = () => abusy(async () => { await adWrite([{ ref: dref('game_config', 'main'), data: Object.assign(after, { updatedAt: Date.now(), updatedBy: SHOP.uid() }) }], 'config-' + AD.sub, 'game_config', JSON.stringify(after[{ umum: 'maint', game: 'mul', event: 'event', quest: 'quests', map: 'maps' }[AD.sub]] || {}).slice(0, 280)); AD.data.cfg = after; AD.dirty = 0; try { RB.GC.apply(after); } catch (e) {} }, TR('Saved. Players get it within seconds.', 'Disimpan. Pemain menerimanya dalam hitungan detik.'));
    if (danger) RB.confirm(TR('This blocks players (maintenance, beta-only or closed maps). Save?', 'Ini membatasi pemain (maintenance, khusus beta, atau map ditutup). Simpan?'), go, TR('Save', 'Simpan')); else go(); },
  rbadbf(f) { AD.bugF = f; this.rerender(); },
  rbadbs(id, st) { abusy(async () => { await adWrite([{ ref: dref('bug_reports', id), upd: true, data: { status: st, by: SHOP.uid(), upd: Date.now() } }], 'bug-' + st, id, ''); const b = (AD.data.bugs || []).find(x => x.id === id); if (b) b.status = st; }); }
});

css.textContent += `
.rbadm .px-tabs .seg{min-width:0;flex:1 1 auto;font-size:9px}
html.shortH .rbadm .px-tabs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;margin-bottom:4px}html.shortH .rbadm .px-tabs .seg{flex:none;padding:6px 8px}html.shortH .rbadm .px-abody{max-height:calc(50 * var(--vh,1vh))}
.ad-bar{display:grid;grid-template-columns:64px 1fr 36px;align-items:center;gap:6px;margin:3px 0;font-size:11px}.ad-bar i{display:block;height:9px;background:linear-gradient(90deg,#7a5ab8,#d08cff);min-width:2px}.ad-bar b{text-align:right}
.ad-row{width:100%;text-align:left;cursor:pointer;border:0;color:inherit;font:inherit}.ad-row:hover{outline:1px solid #3d2b22}
.ad-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#4ad870;margin-right:6px;vertical-align:middle}.ad-on{color:#4ad870}
.ad-tag{font-size:9px;letter-spacing:.08em;padding:1px 5px;border:1px solid}.ad-tag.rv{color:#d08cff;border-color:#8a5ad8}.ad-tag.bn{color:#ff8a8a;border-color:#6e1a20}
.ad-q{width:auto!important;flex:1 1 160px}.ad-h{margin:6px 0 2px;color:#fff;font-size:14px}.ad-acts{flex-wrap:wrap;gap:5px}
.ad-chip{display:inline-flex;align-items:center;gap:4px;margin:2px 4px 2px 0;padding:2px 2px 2px 7px;background:#22131a;border:1px solid #3d2b22;font-size:10px}.ad-chip button{font-size:10px;padding:0 5px}
.ad-ck{display:flex;align-items:flex-start;gap:6px;font-size:11px;margin:4px 0;line-height:1.35}.ad-ck input{margin-top:1px;flex:none;width:15px;height:15px}
.ad-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:0 10px}
.ad-txt{margin:3px 0;line-height:1.45;white-space:pre-wrap;user-select:text;-webkit-user-select:text;font-size:12px}
.rbadm .px-f input[type=datetime-local]{color-scheme:dark}
`;
/* ---------- 99-tail.js ---------- */
/* ---------- done ---------- */
try { RB.syncFlags(); cnt('rb_lore', loreCount()); cnt('rb_ch', chCount()); cnt('rb_held', heldCount()); } catch (e) {}
console.log('[RB] Rebirth of the Three-Headed Dragon loaded:', Object.keys(D.scenes).filter(k => k.startsWith('rb')).length, 'scenes,', loreIds().length, 'documents, stages', ABYSS, CRYPT, TOMB);
try { RB.adminBoot(); } catch (e) { console.warn('[ADMIN] boot', e); }
try { RB.shopBoot(); } catch (e) { console.warn('[SHOP] boot', e); }
console.log('[SHOP] Premium shop loaded:', Object.keys(RB.SHOP.items).length, 'items, manual WhatsApp orders');
})();
