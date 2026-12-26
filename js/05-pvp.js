/* =====================================================================
   DRAGON SLAYER | PVP 1 VS 1
   Loaded after the main script and the story engine. Like the story engine it
   only wraps existing functions: no gameplay, save, login or server code is removed.
   - 1 VS 1 hub (title menu, game modes, multiplayer), open to every player
   - Quick Match (Firebase RTDB marker rooms/QMATCH, or {t:'quick'} on a WebSocket server)
   - Friend duel by code or link, challenge accept / decline (also from a co-op room)
   - Arena starts at once, 3-2-1 countdown, best of three, 60 s rounds decided by HP
   - Skills, projectiles and ultimates hit the other player; ultimate charges on hits
   - Per-player loadout over the network, level synced to PVP_LV, damage cap per hit
   - Forfeit on disconnect / leave, rematch votes, match history, rank tiers
   Save data gains SAVE.pvp {hist, st, best}; existing fields are untouched.
   ===================================================================== */
(function () {
'use strict';
const PVP_STAGE = 9, PVP_LV = 20, ROUND_T = 60 * 60, FF_WAIT = 25, HIT_CAP = .2, ULT_CAP = .12, PVP_INV = 18;
const QKEY = 'rooms/QMATCH';

/* ---------- strings ---------- */
const STR = {
  en: {
    'pv.btn': '1 VS 1', 'pv.title': '1 VS 1 Arena', 'pv.sub': 'Real-time duels against another player. First to win two rounds takes the match.',
    'pv.quick': 'Quick Match', 'pv.quick.d': 'Find an online opponent automatically.',
    'pv.friend': 'Duel a friend', 'pv.friend.d': 'Open a duel room and send the code.',
    'pv.join': 'Join a duel', 'pv.join.d': 'Enter the code your friend sent.',
    'pv.local': 'Hotspot duel', 'pv.local.d': 'Two phones, no internet. Connect by QR.',
    'pv.couch': 'Same keyboard', 'pv.couch.d': 'Practice on one device. Not ranked.',
    'pv.rank': 'Rank', 'pv.rating': 'Rating', 'pv.wl': 'Won / lost', 'pv.rate': 'Win rate', 'pv.streak': 'Streak', 'pv.best': 'Best streak',
    'pv.hist': 'Recent matches', 'pv.nohist': 'No duels yet. Your first match will appear here.',
    'pv.t0': 'Bronze', 'pv.t1': 'Silver', 'pv.t2': 'Gold', 'pv.t3': 'Platinum', 'pv.t4': 'Diamond', 'pv.t5': 'Dragon',
    'pv.search': 'Searching for an opponent', 'pv.searchp': 'Keep this screen open. You enter the arena as soon as someone is found.',
    'pv.cancel': 'Cancel', 'pv.found': 'Opponent found. Entering the arena\u2026',
    'pv.noserver': 'Quick Match needs the online server. Sign in with Google, or set a server address in Multiplayer.',
    'pv.qfail': 'This server does not support Quick Match yet. Use Duel a friend instead.',
    'pv.qrules': 'Firebase refused matchmaking. Allow read and write on rooms/QMATCH in the Realtime Database rules.',
    'pv.room': 'Duel room', 'pv.roomc': 'Duel room {c}', 'pv.waitopp': 'Waiting for your opponent to join',
    'pv.share': 'Send this code to your friend: {c}', 'pv.invite': 'Send invite', 'pv.copy': 'Copy code',
    'pv.challenge': 'Challenge to 1 VS 1', 'pv.chsent': 'Challenge sent. Waiting for an answer.',
    'pv.chin': '{n} challenges you to a 1 VS 1 duel', 'pv.accept': 'Accept', 'pv.decline': 'Decline',
    'pv.declined': 'Your challenge was declined', 'pv.busy': 'Your partner is busy. Try again in a moment.',
    'pv.youplay': 'You fight as', 'pv.p2': 'Your opponent gets the other hero.',
    'pv.lobby': '1 VS 1 lobby', 'pv.backroom': 'Back to room', 'pv.leave': 'Leave',
    'pv.win': 'Victory', 'pv.lose': 'Defeat', 'pv.unranked': 'Practice match. Rating unchanged.',
    'pv.rematch': 'Rematch', 'pv.rmwait': 'Waiting for your opponent to agree', 'pv.rmask': 'Your opponent wants a rematch',
    'pv.dcwin': 'Your opponent disconnected. You win by forfeit.', 'pv.ffwin': 'Your opponent left the duel. You win.',
    'pv.leftloss': 'You left the duel. It counts as a loss.',
    'pv.dcwait': 'Your opponent lost connection. You win by forfeit in {s} s unless they return.',
    'pv.round': 'Round {n}', 'pv.fight': 'FIGHT!', 'pv.timeup': 'Time up', 'pv.point': '{n} takes the round',
    'pv.nopot': 'Potions are disabled in PvP', 'pv.norestart': 'A ranked duel cannot be restarted',
    'pv.lvsync': 'Levels are synced to {n}. Weapons, armor and skills still count.',
    'pv.you': 'You', 'pv.opp': 'Opponent', 'pv.mq': 'Quick', 'pv.mf': 'Friend', 'pv.ml': 'Hotspot', 'pv.mc': 'Practice',
    'pv.inroom': 'You are in a room with {n}.', 'pv.needpeer': 'Your opponent is not connected',
    'pv.pause': 'Duel menu', 'pv.pausep': 'The duel keeps running while this menu is open.', 'pv.continue': 'Back to the fight', 'pv.forfeit': 'Forfeit and leave',
    'pv.joinbtn': 'Join duel', 'pv.code': 'Room codes have 5 characters'
  },
  id: {
    'pv.btn': '1 VS 1', 'pv.title': 'Arena 1 VS 1', 'pv.sub': 'Duel real-time melawan pemain lain. Yang lebih dulu menang dua ronde memenangkan pertandingan.',
    'pv.quick': 'Quick Match', 'pv.quick.d': 'Cari lawan online secara otomatis.',
    'pv.friend': 'Duel dengan teman', 'pv.friend.d': 'Buka ruang duel lalu kirim kodenya.',
    'pv.join': 'Gabung duel', 'pv.join.d': 'Masukkan kode dari temanmu.',
    'pv.local': 'Duel hotspot', 'pv.local.d': 'Dua ponsel tanpa internet. Sambungkan lewat QR.',
    'pv.couch': 'Satu keyboard', 'pv.couch.d': 'Latihan di satu perangkat. Tidak masuk ranking.',
    'pv.rank': 'Peringkat', 'pv.rating': 'Rating', 'pv.wl': 'Menang / kalah', 'pv.rate': 'Rasio menang', 'pv.streak': 'Beruntun', 'pv.best': 'Beruntun terbaik',
    'pv.hist': 'Pertandingan terakhir', 'pv.nohist': 'Belum ada duel. Pertandingan pertamamu akan muncul di sini.',
    'pv.t0': 'Perunggu', 'pv.t1': 'Perak', 'pv.t2': 'Emas', 'pv.t3': 'Platinum', 'pv.t4': 'Berlian', 'pv.t5': 'Naga',
    'pv.search': 'Mencari lawan', 'pv.searchp': 'Biarkan layar ini terbuka. Kamu langsung masuk arena begitu lawan ditemukan.',
    'pv.cancel': 'Batal', 'pv.found': 'Lawan ditemukan. Masuk arena\u2026',
    'pv.noserver': 'Quick Match butuh server online. Masuk dengan Google, atau isi alamat server di Multipemain.',
    'pv.qfail': 'Server ini belum mendukung Quick Match. Pakai Duel dengan teman.',
    'pv.qrules': 'Firebase menolak matchmaking. Izinkan baca dan tulis rooms/QMATCH di Rules Realtime Database.',
    'pv.room': 'Ruang duel', 'pv.roomc': 'Ruang duel {c}', 'pv.waitopp': 'Menunggu lawan bergabung',
    'pv.share': 'Kirim kode ini ke temanmu: {c}', 'pv.invite': 'Kirim undangan', 'pv.copy': 'Salin kode',
    'pv.challenge': 'Tantang 1 VS 1', 'pv.chsent': 'Tantangan terkirim. Menunggu jawaban.',
    'pv.chin': '{n} menantangmu duel 1 VS 1', 'pv.accept': 'Terima', 'pv.decline': 'Tolak',
    'pv.declined': 'Tantanganmu ditolak', 'pv.busy': 'Rekanmu sedang sibuk. Coba lagi sebentar lagi.',
    'pv.youplay': 'Kamu bertarung sebagai', 'pv.p2': 'Lawan memakai hero yang satunya.',
    'pv.lobby': 'Lobi 1 VS 1', 'pv.backroom': 'Kembali ke ruang', 'pv.leave': 'Keluar',
    'pv.win': 'Menang', 'pv.lose': 'Kalah', 'pv.unranked': 'Pertandingan latihan. Rating tidak berubah.',
    'pv.rematch': 'Tanding ulang', 'pv.rmwait': 'Menunggu lawan setuju', 'pv.rmask': 'Lawan ingin tanding ulang',
    'pv.dcwin': 'Lawan terputus. Kamu menang WO.', 'pv.ffwin': 'Lawan meninggalkan duel. Kamu menang.',
    'pv.leftloss': 'Kamu keluar dari duel. Dihitung kalah.',
    'pv.dcwait': 'Koneksi lawan terputus. Kamu menang WO dalam {s} detik kalau lawan tidak kembali.',
    'pv.round': 'Ronde {n}', 'pv.fight': 'FIGHT!', 'pv.timeup': 'Waktu habis', 'pv.point': '{n} merebut ronde',
    'pv.nopot': 'Potion tidak bisa dipakai di PvP', 'pv.norestart': 'Duel ranking tidak bisa diulang dari awal',
    'pv.lvsync': 'Level disamakan ke {n}. Senjata, armor, dan skill tetap berpengaruh.',
    'pv.you': 'Kamu', 'pv.opp': 'Lawan', 'pv.mq': 'Cepat', 'pv.mf': 'Teman', 'pv.ml': 'Hotspot', 'pv.mc': 'Latihan',
    'pv.inroom': 'Kamu sedang satu ruang dengan {n}.', 'pv.needpeer': 'Lawan belum terhubung',
    'pv.pause': 'Menu duel', 'pv.pausep': 'Duel tetap berjalan selama menu ini terbuka.', 'pv.continue': 'Kembali bertarung', 'pv.forfeit': 'Menyerah dan keluar',
    'pv.joinbtn': 'Gabung duel', 'pv.code': 'Kode ruang terdiri dari 5 karakter'
  }
};
for (const l of ['en', 'id']) for (const k in STR[l]) if (LOC[l][k] == null) LOC[l][k] = STR[l][k];
/* the old lock text is no longer shown anywhere, but keep the key meaningful */
LOC.en['duel.lock'] = 'Open to every player'; LOC.id['duel.lock'] = 'Terbuka untuk semua pemain';

/* ---------- small helpers ---------- */
const $q = s => document.querySelector(s);
const PS = () => { if (!SAVE.pvp || typeof SAVE.pvp !== 'object') SAVE.pvp = { hist: [], st: 0, best: 0 }; const p = SAVE.pvp; if (!Array.isArray(p.hist)) p.hist = []; p.st |= 0; p.best |= 0; return p; };
const rating = (w, l) => 1000 + 25 * ((w | 0) - (l | 0));
const TIERS = [[-1e9, 0, '#c08a5a'], [950, 1, '#c8d0dc'], [1050, 2, '#f2b63d'], [1150, 3, '#7ae0d0'], [1300, 4, '#8ab8ff'], [1500, 5, '#ff6a5a']];
const tierOf = R => { let r = TIERS[0]; for (const x of TIERS) if (R >= x[0]) r = x; return { n: t('pv.t' + r[1]), c: r[2], i: r[1] }; };
const otherCh = c => c === 'sam' ? 'sya' : 'sam';
const intN = (v, a, b) => clamp(Math.round(+v || 0), a, b);
const live = () => !!(G.lvl && G.lvl.i === PVP_STAGE && G.duel && G.duel.st !== 'done' && (G.state === 'play' || G.state === 'pause' || G.state === 'sync'));
const fight = () => !!(G.pvp && G.duel && G.duel.st === 'fight');
const ranked = () => NET.on;
const inPvp = () => !!(G.lvl && G.lvl.i === PVP_STAGE);

const PVP = window.PVP = {
  searching: false, want: null, done: new Set(), dcT: 0, dcIv: 0, hbIv: 0, elIv: 0, t0: 0,

  /* ----- loadout sent to the other phone (host uses it to simulate the guest's hero) ----- */
  myPf() { const s = SAVE.stats; return { lvl: SAVE.lvl | 0, eq: SAVE.eq, skills: SAVE.skills, upg: SAVE.upg, pot: SAVE.potions | 0, w: s.pvpW | 0, l: s.pvpL | 0, uid: (CLOUD.user && CLOUD.user.uid) || '' }; },
  clean(p) { p = p || {}; const eq = {}, sk = {}, up = {};
    for (const ch of ['sam', 'sya']) { const e = (p.eq && p.eq[ch]) || {}; eq[ch] = { sword: SWORDS[e.sword] ? e.sword : 'iron', armor: ARMORS[e.armor] ? e.armor : 'cloth' }; }
    for (const s of SKILLS) sk[s.id] = intN(p.skills && p.skills[s.id], 0, 3);
    for (const k in SWORDS) { const v = intN(p.upg && p.upg[k], 0, 5); if (v) up[k] = v; }
    return { lvl: intN(p.lvl, 1, 99), eq, skills: sk, upg: up, pot: intN(p.pot, 0, 99), w: intN(p.w, 0, 1e6), l: intN(p.l, 0, 1e6), uid: String(p.uid || '').slice(0, 64) }; },
  /* which loadout drives this hero right now (null = the normal single-player stats) */
  pfFor(ch) { if (!G.lvl) return null; let P = null;
    if (NET.on && NET.role === 'host' && NET.peerPf && ch === otherCh(NET.hero)) P = NET.peerPf;
    if (inPvp()) { P = Object.assign({}, P || { eq: SAVE.eq, skills: SAVE.skills, upg: SAVE.upg }); P.lvl = PVP_LV; }
    return P; },

  /* ----- names and helpers for screens ----- */
  nameOf(k) { if (!NET.on) return 'P' + (k + 1); return k === NET.me ? (NET.name || t('pv.you')) : (NET.pname || t('pv.opp')); },
  myStats() { const s = SAVE.stats, w = s.pvpW | 0, l = s.pvpL | 0, R = rating(w, l); return { w, l, R, tier: tierOf(R), rate: w + l ? Math.round(w * 100 / (w + l)) : 0 }; },
  modeKey() { if (!NET.on) return 'c'; if (NET.mode === 'local') return 'l'; return NET.pvpIntent === 'quick' ? 'q' : 'f'; },

  /* ----- one PvP hit: melee, projectile or ultimate ----- */
  hit(att, q, a, dir) {
    if (!q || q === att || !q.alive || !a) return 0;
    const s = att.s, crit = chance(s.crit);
    let d = s.atk * a.dm * s.dmgMul * (a.fin ? s.fin : 1) * (a.spc ? s.mast : 1) * .55 * (crit ? 1.6 : 1) * rnd(.94, 1.06);
    d = Math.max(1, Math.round(Math.min(d, q.s.maxHp * (a.ult0 ? ULT_CAP : HIT_CAP))));
    const kb = a.kb || [1, -2];
    const r = q.hurt(d, dir * kb[0] * .7, kb[1] * .7, att, {});
    if (r && r !== 'parry') {
      sparks(q.x, q.y - 12, crit ? 10 : 5, ARCPAL[att.arc]); if (crit) ring(q.x, q.y - 12, 'white');
      AU.sfx(crit ? 'crit' : (a.heavy || a.knock) ? 'hit2' : 'hit'); G.hitStop = Math.max(G.hitStop, crit ? 4 : 2);
      if (!a.ult0) att.ult = Math.min(100, att.ult + (1.6 + a.dm * 1.5) * s.ultGain * .8);
      att.mp = Math.min(s.maxMp, att.mp + 1.2);
      if (r === 'hit' && q.alive && q.st === 'hurt') q.inv = Math.min(q.inv, PVP_INV);
    }
    return r;
  },

  /* ----- results (host, guest and same-keyboard all end here) ----- */
  finish(w, why) {
    if (G.state === 'win' && UI.cur === 'pvpres') return;
    const D = G.duel || { s: [0, 0] }; D.st = 'done'; D.winner = w;
    G.state = 'win'; UI.wake(false);
    const r = { w, s: D.s.slice(), ch: G.players[w] ? G.players[w].ch : (w ? 'sya' : 'sam'), i: PVP_STAGE, mid: NET.on ? NET.mid : '', why: why || 'ko' };
    if (NET.on && NET.role === 'host' && NET.peer) NET.send({ t: 'ui', s: 'duel', r });
    this.result(r);
  },
  result(r, quiet) {
    const me = NET.on ? NET.me : 0, win = r.w === me, P = PS();
    const counted = !(r.mid && this.done.has(r.mid));
    if (r.mid) this.done.add(r.mid);
    r.ranked = NET.on && !!r.mid; r.me = me; r.win = win;
    if (counted) {
      if (r.ranked) {
        SAVE.stats.pvpW = (SAVE.stats.pvpW | 0) + (win ? 1 : 0); SAVE.stats.pvpL = (SAVE.stats.pvpL | 0) + (win ? 0 : 1);
        P.st = win ? Math.max(1, P.st + 1) : Math.min(-1, P.st - 1); if (P.st > P.best) P.best = P.st;
      }
      const myCh = G.players[me] ? G.players[me].ch : (NET.on ? (NET.role === 'host' ? NET.hero : otherCh(NET.hero)) : 'sam');
      P.hist.unshift({ t: Date.now(), r: win ? 'W' : 'L', a: r.s[me] | 0, b: r.s[1 - me] | 0, me: myCh, op: otherCh(myCh), n: String(NET.on ? (NET.pname || '') : 'P2').slice(0, 20), m: this.modeKey(), y: r.why, k: r.ranked ? 1 : 0 });
      P.hist.length = Math.min(P.hist.length, 20);
      saveGame(); if (r.ranked && typeof BOARD !== 'undefined' && BOARD.publish) try { BOARD.publish(); } catch (e) {}
    }
    NET.rm = [0, 0]; NET.inGame = false; this.dcStop();
    if (!quiet) UI.show('pvpres', r);
  },

  /* ----- host: start a duel with the connected partner ----- */
  go() {
    if (NET.on && NET.role !== 'host') return;
    if (NET.on && !NET.peer) { UI.toast('1 VS 1', t('pv.needpeer')); return; }
    NET.mid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    NET.rm = [0, 0]; NET.chIn = NET.chOut = false; NET.rdy = [true, true]; clearTimeout(this.autoT);
    UI.autoFull(); startLevel(PVP_STAGE);
  },
  autoGo() { clearTimeout(this.autoT); this.autoT = setTimeout(() => { if (NET.on && NET.peer && NET.role === 'host' && !NET.inGame && NET.pvpIntent === 'quick') this.go(); }, 1600); },

  /* ----- disconnect during a duel: forfeit timer ----- */
  dcStart() { if (this.dcIv) return; this.dcT = FF_WAIT;
    this.dcIv = setInterval(() => { this.dcT--; const e = $q('#pvdc'); if (e) e.textContent = t('pv.dcwait', { s: Math.max(0, this.dcT) });
      if (this.dcT <= 0) { this.dcStop(); this.claim('dc'); } }, 1000); },
  dcStop() { clearInterval(this.dcIv); this.dcIv = 0; this.dcT = 0; },
  claim(why) { if (!inPvp() || !G.duel || UI.cur === 'pvpres') return; const me = NET.on ? NET.me : 0;
    if (!NET.on || NET.role === 'host') { this.finish(me, why); return; }
    G.duel.st = 'done'; G.state = 'win'; this.result({ w: me, s: G.duel.s.slice(), ch: G.players[me] ? G.players[me].ch : 'sam', i: PVP_STAGE, mid: NET.mid, why }); },
  /* leaving an unfinished duel counts as a loss; the opponent gets the win */
  forfeit() { if (!live() || !NET.on) return; const me = NET.me; if (NET.peer) NET.send({ t: 'ff', mid: NET.mid });
    this.result({ w: 1 - me, s: G.duel.s.slice(), ch: G.players[1 - me] ? G.players[1 - me].ch : 'sam', i: PVP_STAGE, mid: NET.mid, why: 'left' }, true);
    UI.toast('1 VS 1', t('pv.leftloss')); },

  /* ----- Quick Match ----- */
  quick() {
    if (NET.on) NET.end(true);
    const url = NET.serverURL();
    if (!url) { UI.toast('1 VS 1', t('pv.noserver')); return; }
    if (url === 'firebase' && !CLOUD.user) { UI.toast('1 VS 1', t('mp.needlogin')); UI.go('account'); return; }
    this.searching = true; this.t0 = Date.now(); UI.show('pvpsearch');
    if (url === 'firebase') this.quickFB().catch(e => this.qErr(e)); else this.quickWS(url);
  },
  quickWS(url) {
    NET.begin('host', 'online'); NET.pvpIntent = 'quick'; NET.tr = new WST(NET.handlers(), url); NET.status = '';
    NET.tr.open({ t: 'quick', v: NET_PROTO });
    clearTimeout(this.qT); this.qT = setTimeout(() => { if (this.searching && !NET.code) { this.stopSearch(); NET.end(true); UI.toast('1 VS 1', t('pv.qfail')); UI.show('pvp'); } }, 9000);
  },
  async quickFB() {
    const D = await CLOUD.rtdb(); if (!this.searching) return; if (!D) { this.qErr({ message: t('mp.nodb') }); return; }
    const F = D.fn, db = D.db, uid = CLOUD.user.uid, QR = F.ref(db, QKEY); let off = 0;
    try { const s = await F.get(F.ref(db, '.info/serverTimeOffset')); off = s.val() || 0; } catch (e) {}
    const now = () => Date.now() + off; this.fb = { F, db, QR, uid, now };
    for (let n = 0; n < 3 && this.searching; n++) {
      const m = await this.readQ(); if (m === false) return;
      if (m && m.code && m.host !== uid && now() - (m.t || 0) < 25000) { if (await this.joinFB(m.code)) return; continue; }
      await this.hostFB(); return;
    }
    if (this.searching) await this.hostFB();
  },
  async readQ() { try { const s = await this.fb.F.get(this.fb.QR); return s.exists() ? s.val() : null; } catch (e) { this.qErr(e); return false; } },
  async joinFB(code) {
    const { F, QR } = this.fb; try { await F.runTransaction(QR, cur => cur && cur.code === code ? null : cur); } catch (e) {}
    if (NET.on) NET.end(true); this.quiet = true; NET.online('guest', code); NET.pvpIntent = 'quick';
    const ok = await new Promise(res => { const t0 = Date.now(), iv = setInterval(() => {
      if (!this.searching) { clearInterval(iv); res(false); return; }
      if (NET.peer) { clearInterval(iv); res(true); return; }
      if (!NET.tr || NET.tr.closed || Date.now() - t0 > 7000) { clearInterval(iv); res(false); } }, 150); });
    this.quiet = false; if (!ok && this.searching) NET.end(true); return ok;
  },
  async hostFB() {
    if (!this.searching) return; const { F, QR, uid } = this.fb;
    if (NET.on) NET.end(true); NET.online('host'); NET.pvpIntent = 'quick';
    const code = await new Promise(res => { const t0 = Date.now(), iv = setInterval(() => { if (NET.code || !NET.on || !this.searching || Date.now() - t0 > 9000) { clearInterval(iv); res(NET.code || ''); } }, 120); });
    if (!code || !this.searching) { if (this.searching) this.qErr({ message: t('mp.nodb') }); return; }
    const publish = async () => { try { await F.set(QR, { host: uid, code, v: NET_PROTO, t: F.serverTimestamp() }); try { F.onDisconnect(QR).remove(); } catch (e) {} return true; } catch (e) { this.qErr(e); return false; } };
    if (!await publish()) return;
    let miss = 0;
    const beat = async () => {
      if (!this.searching || NET.peer) { clearInterval(this.hbIv); this.hbIv = 0; return; }
      const m = await this.readQ(); if (m === false || !this.searching || NET.peer) return;
      if (m && m.code === code) { miss = 0; try { await F.set(F.ref(this.fb.db, QKEY + '/t'), F.serverTimestamp()); } catch (e) {} return; }
      if (m && m.code && m.host !== uid && this.fb.now() - (m.t || 0) < 25000) { clearInterval(this.hbIv); this.hbIv = 0; if (!await this.joinFB(m.code) && this.searching) this.hostFB(); return; }
      if (++miss >= 2) { miss = 0; await publish(); }
    };
    setTimeout(beat, 1500); clearInterval(this.hbIv); this.hbIv = setInterval(beat, 8000);
  },
  clearQ() { if (!this.fb) return; const { F, QR, uid } = this.fb; F.runTransaction(QR, cur => cur && cur.host === uid ? null : cur).catch(() => {}); try { F.onDisconnect(QR).cancel(); } catch (e) {} },
  qErr(e) { const msg = /permission/i.test(((e && e.code) || '') + ' ' + ((e && e.message) || '')) ? t('pv.qrules') : ((e && e.message) || t('pv.qfail'));
    this.stopSearch(); if (NET.on) NET.end(true); UI.toast('1 VS 1', msg); UI.show('pvp'); },
  reres() { if (UI.cur === 'pvpres' && UI.arg) UI.show('pvpres', UI.arg); },
  stopSearch() { this.searching = false; clearInterval(this.hbIv); this.hbIv = 0; clearInterval(this.elIv); this.elIv = 0; clearTimeout(this.qT); if (NET.serverURL() === 'firebase') this.clearQ(); },
  cancel() { const was = this.searching; this.stopSearch(); NET.pvpIntent = null; if (NET.on) NET.end(true); if (was) UI.show('pvp'); },

  /* ----- leave the room and return to the 1 VS 1 lobby ----- */
  toLobby() { this.stopSearch(); this.dcStop(); if (live()) this.forfeit(); SCAN.close(); if (NET.on) NET.leave(); G.coop = false; IN.coop = false;
    if (G.lvl) { G.state = 'title'; G.lvl = null; AU.music('title'); } NET.pvpIntent = null; UI.ret = ['title']; UI.show('pvp'); UI.wake(false); },
  backRoom() { if (!NET.on) { this.toLobby(); return; }
    if (NET.role !== 'host') { NET.send({ t: 'pvlob' }); return; }
    NET.inGame = false; NET.rdy = [false, false]; NET.rm = [0, 0]; NET.send({ t: 'ui', s: 'lobby' });
    G.state = 'title'; G.lvl = null; AU.music('title'); UI.wake(false); UI.ret = []; UI.show('room'); },
  rematch() {
    if (!NET.on) { startLevel(PVP_STAGE); return; }
    if (!NET.peer) { UI.toast('1 VS 1', t('pv.needpeer')); return; }
    NET.rm = NET.rm || [0, 0]; NET.rm[NET.me] = 1; NET.send({ t: 'rmv' });
    if (NET.role === 'host' && NET.rm[1 - NET.me]) this.go(); else PVP.reres();
  },

  /* ----- challenge (works from the duel room and from a co-op room) ----- */
  challenge() { if (!NET.on || !NET.peer) { UI.toast('1 VS 1', t('pv.needpeer')); return; } NET.chOut = true; NET.send({ t: 'chal', n: NET.name }); UI.toast('1 VS 1', t('pv.chsent')); UI.refreshIf('pvproom'); UI.refreshIf('room'); },
  answer(ok) { NET.chIn = false; this.chalBox(); NET.send({ t: 'chalr', ok: ok ? 1 : 0 }); if (ok && NET.role === 'host') this.go(); },
  chalBox() { let el = $q('#pvpchal'); const on = NET.on && NET.chIn && !NET.inGame;
    if (!on) { if (el) el.classList.remove('on'); return; }
    if (el && el.classList.contains('on')) return;
    if (!el) { el = document.createElement('div'); el.id = 'pvpchal'; el.setAttribute('role', 'dialog'); document.body.appendChild(el);
      el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { AU.init(); UI.act(b.dataset.a); } }); }
    const op = otherCh(NET.role === 'host' ? NET.hero : otherCh(NET.hero));
    el.innerHTML = `<div class="pvcb"><img src="${HDART[op]}" alt=""><div><h3>${esc(t('pv.chin', { n: NET.pname || t('pv.opp') }))}</h3><p class="hint">${esc(t('pv.lvsync', { n: PVP_LV }))}</p><div class="row"><button class="pri" data-a="pvacc">${t('pv.accept')}</button><button class="danger" data-a="pvdec">${t('pv.decline')}</button></div></div></div>`;
    el.classList.add('on'); AU.sfx('warn'); },

  /* ----- versus intro shown when the arena loads ----- */
  intro() {
    let el = $q('#pvpi'); if (el) el.remove(); el = document.createElement('div'); el.id = 'pvpi'; el.setAttribute('aria-hidden', 'true');
    const n0 = this.nameOf(0), n1 = this.nameOf(1);
    el.innerHTML = `<div class="h l"><img src="${HDART.sam}" alt=""><b>SAM</b><span>${esc(n0)}</span></div><div class="h r"><img src="${HDART.sya}" alt=""><b>SYA</b><span>${esc(n1)}</span></div><i class="vs">VS</i>`;
    document.body.appendChild(el); setTimeout(() => el.classList.add('out'), 1700); setTimeout(() => el.remove(), 2100);
  },

  /* ----- in-arena overlay: rounds, timer, countdown ----- */
  hud() {
    let el = this.hudEl; const on = inPvp() && G.duel && (G.state === 'play' || G.state === 'sync' || G.state === 'pause') && (UI.cur === 'hud' || UI.cur === 'pvppause' || UI.cur === 'netlost');
    if (!on) { if (el && el.style.display !== 'none') el.style.display = 'none'; TCH.classList.toggle('pvp-on', inPvp()); return; }
    if (!el) { el = this.hudEl = document.createElement('div'); el.id = 'pvphud'; el.innerHTML = '<div class="pvh"><span class="a"></span><b class="rd"></b><span class="b"></span></div><div class="cd"></div>'; document.body.appendChild(el); }
    el.style.display = ''; TCH.classList.add('pvp-on');
    const D = G.duel, pip = (n, c) => `<i class="${n >= 1 ? 'on' : ''}" style="--c:${c}"></i><i class="${n >= 2 ? 'on' : ''}" style="--c:${c}"></i>`;
    const sec = Math.max(0, Math.ceil((D.rt == null ? ROUND_T : D.rt) / 60)), key = [D.r, D.s[0], D.s[1], D.st, sec, Math.floor(D.t / 60), LANG].join('|');
    if (key === this.hk) return; this.hk = key;
    el.querySelector('.a').innerHTML = `<em>${esc(this.nameOf(0))}</em>${pip(D.s[0], HERO.sam.col)}`;
    el.querySelector('.b').innerHTML = `${pip(D.s[1], HERO.sya.col)}<em>${esc(this.nameOf(1))}</em>`;
    el.querySelector('.rd').innerHTML = `${esc(t('pv.round', { n: D.r }))}<small class="${sec <= 10 && D.st === 'fight' ? 'lo' : ''}">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</small>`;
    const cd = el.querySelector('.cd'); let txt = '', cls = '';
    if (D.st === 'count') { const n = 3 - Math.floor(D.t / 60); txt = n > 0 ? String(n) : t('pv.fight'); cls = n > 0 ? 'n' : 'f'; }
    else if (D.st === 'fight' && D.t < 50) { txt = t('pv.fight'); cls = 'f'; }
    else if (D.st === 'end') { txt = D.lw >= 0 ? t('pv.point', { n: HERO[(G.players[D.lw] && HERO[G.players[D.lw].ch]) ? G.players[D.lw].ch : (D.lw ? 'sya' : 'sam')].name }) : t('pv.timeup'); cls = 'p'; }
    if (cd.dataset.k !== txt) { cd.dataset.k = txt; cd.className = 'cd ' + cls; cd.textContent = txt; void cd.offsetWidth; if (txt) cd.classList.add('go'); }
  }
};

/* =====================================================================
   GAMEPLAY PATCHES
   ===================================================================== */
/* duel stage: lock both fighters in at once, countdown, 60 s rounds, best of three */
window.duelArena = function (A) {
  if (!G.coop || G.players.length < 2) return;
  if (!A.on) { A.on = true; G.lock = { x0: A.x0, x1: A.x1 }; G.arenaG = A.g; G.pvp = 1; G.duel = { r: 1, s: [0, 0], t: 0, st: 'count', rt: ROUND_T, lw: -1 }; duelReset(A); G.banner = null; AU.music('boss'); AU.sfx('warn'); return; }
  const D = G.duel; if (D.st === 'done') return; D.t++;
  if (D.st === 'count') {
    for (const p of G.players) { p.vx = 0; p.inv = 2; }
    if (D.t % 60 === 1 && D.t < 180) AU.sfx('check');
    if (D.t >= 180) { AU.sfx('roar'); D.st = 'fight'; D.t = 0; D.rt = ROUND_T; for (const p of G.players) p.inv = 0; }
    return;
  }
  if (D.st === 'fight') {
    D.rt--; const dead = G.players.findIndex(p => !p.alive); let w = -2;
    if (dead >= 0) w = G.players[1 - dead].alive ? 1 - dead : -1;
    else if (D.rt <= 0) { const a = G.players[0].hp / G.players[0].s.maxHp, b = G.players[1].hp / G.players[1].s.maxHp; w = Math.abs(a - b) < .005 ? -1 : a > b ? 0 : 1; }
    if (w === -2) return;
    D.st = 'end'; D.t = 0; D.lw = w; G.overT = 0;
    if (w >= 0) { D.s[w]++; AU.sfx('check'); }
    if (w >= 0 && D.s[w] >= 2) { D.winner = w; D.st = 'done'; setTimeout(() => { if (G.lvl && G.lvl.i === PVP_STAGE && G.state === 'play') PVP.finish(w, 'ko'); }, 1300); }
    return;
  }
  if (D.st === 'end' && D.t > 130) { D.r++; D.st = 'count'; D.t = 0; D.rt = ROUND_T; duelReset(A); G.overT = 0; }
};

/* melee: same as the original hitTest, the PvP branch now goes through PVP.hit */
Player.prototype.hitTest = function (a, bx) {
  const f = this.face, x = f > 0 ? this.x + bx[0] : this.x - bx[0] - bx[2], y = this.y + bx[1], w = bx[2], h = bx[3], R = [x, y, w, h]; let any = false;
  for (const e of G.enemies) { if (e.st === 'dead' || e.gone || this.hs.has(e)) continue; const bs = e.boxes ? e.boxes() : [{ b: e.box(), m: 1 }];
    for (const B of bs) if (ovl(R, B.b)) { this.hs.add(e); this.dealHit(e, a, B, [clamp(this.x + f * w * .6, B.b[0], B.b[0] + B.b[2]), clamp(y + h / 2, B.b[1], B.b[1] + B.b[3])]); any = true; break; } }
  if (fight()) for (const q of G.players) { if (q === this || !q.alive || this.hs.has(q) || !ovl(R, q.box())) continue; this.hs.add(q); PVP.hit(this, q, a, f); any = true; }
  for (const p of G.props) if (!p.dead && ovl(R, [p.x - 6, p.y - 12, 12, 12])) breakProp(p);
  for (const c of G.chests) if (!c.open && ovl(R, [c.x - 8, c.y - 12, 16, 12])) openChest(c, this);
  for (let ty = Math.floor(y / 16); ty <= Math.floor((y + h) / 16); ty++) for (let tx = Math.floor(x / 16); tx <= Math.floor((x + w) / 16); tx++) if (tileAt(tx, ty) === 6) breakTile(tx, ty);
  return any;
};

/* projectiles (SAM's wave) hit the other player */
{ const us0 = window.updShots; window.updShots = function () { us0.apply(this, arguments); if (!fight()) return;
  for (const s of G.shots) { if (s.from !== 'p' || !s.src || s.life <= 0) continue; s.hs = s.hs || new Set();
    for (const q of G.players) { if (q === s.src || !q.alive || s.hs.has(q) || !circRect(s.x, s.y, s.r, q.box())) continue; s.hs.add(q); PVP.hit(s.src, q, s.a, Math.sign(s.vx) || 1); if (!s.pierce) s.life = 0; } } }; }

/* ultimates hit the other player with the same timing as against enemies */
{ const ul0 = Player.prototype.ultimate; Player.prototype.ultimate = function () { const t0 = this.t; ul0.apply(this, arguments); if (!fight()) return; const A = ATK[this.ch].ult;
  if (this.ch === 'sam') { if (t0 >= 42 && t0 <= 78 && (t0 - 42) % 4 === 0) { const i = (t0 - 42) / 4;
      for (const d of i ? [-1, 1] : [1]) { const px = this.x + d * i * 24, gy = groundBelow(px, this.y - 20) || this.y;
        for (const q of G.players) { if (q === this || !q.alive) continue; const b = q.box(); if (Math.abs(b[0] + b[2] / 2 - px) < 14 + b[2] / 2 && b[1] + b[3] > gy - 130) PVP.hit(this, q, A, d); } } } }
  else if (t0 >= 27 && t0 < 76 && (t0 - 27) % 8 === 0) for (const q of G.players) { if (q === this || !q.alive || Math.abs(q.x - this.x) > G.VW * .75) continue; PVP.hit(this, q, A, q.x > this.x ? 1 : -1); fireP(q.x, q.y - 6, 5, 'fire', 1.5); } }; }

/* potions: off in PvP; in co-op the guest drinks from its own stock instead of the host's */
{ const po0 = Player.prototype.potion; Player.prototype.potion = function () {
  if (inPvp()) { AU.sfx('err'); if (!this.pvNote) { this.pvNote = 1; UI.toast('1 VS 1', t('pv.nopot')); } return; }
  if (NET.on && NET.role === 'host' && NET.peerPf && this.i === NET.gi) {
    const P = NET.peerPf; if (P.pot <= 0 || this.hp >= this.s.maxHp) { AU.sfx('err'); return; }
    P.pot--; const h = Math.round(this.s.maxHp * .45 * (1 + (P.skills.wind | 0) * .15) * DF().heal); this.hp = Math.min(this.s.maxHp, this.hp + h);
    AU.sfx('potion'); num(this.x, this.y - this.h - 4, '+' + h, '#7aff9a'); NET.send({ t: 'pot' }); return; }
  return po0.apply(this, arguments); }; }

/* stats: each hero uses its own player's loadout online; PvP syncs the level */
{ const cs0 = window.calcStats; window.calcStats = function (ch) { const P = PVP.pfFor(ch); if (!P) return cs0(ch);
  const H = HERO[ch], e = (P.eq && P.eq[ch]) || SAVE.eq[ch], sw = SWORDS[e.sword] || SWORDS.iron, ar = ARMORS[e.armor] || ARMORS.cloth, lv = P.lvl | 0 || 1, K = id => Math.min(3, (P.skills && P.skills[id]) | 0);
  return { maxHp: Math.round(H.hp + (lv - 1) * 8 + K('vit') * 12), maxMp: H.mp + K('focus') * 15, atk: H.atk + (lv - 1) * 1.3 + sw.atk + Math.min(5, (P.upg && P.upg[e.sword]) | 0) * 2, def: ar.def + (lv - 1) * .3,
    crit: H.crit + K('crit') * .05 + (sw.crit || 0), sw, ar, swId: e.sword, arId: e.armor, dmgMul: 1 + K('edge') * .06, fin: 1 + K('fin') * .12, mast: 1 + K('mast') * .15, ultGain: 1 + K('awake') * .15, mpRegen: .035 + K('focus') * .012 }; }; }

/* host draws the guest's hero with the guest's own gear */
{ const bh0 = window.bakeHero; window.bakeHero = function (ch) {
  if (NET.on && NET.role === 'host' && NET.peerPf && ch === otherCh(NET.hero)) { const e = NET.peerPf.eq[ch], key = e.sword + '|' + e.armor; if (HKEY[ch] === key && HSHEET[ch]) return;
    const H = HERO[ch]; HSHEET[ch] = bakeAll(H.rig(SWORDS[e.sword], ARMORS[e.armor]), H.anims, HFW, HFH, HOX, HOY); HKEY[ch] = key; return; }
  return bh0.apply(this, arguments); }; }

/* versus intro whenever the duel arena loads, on both phones */
{ const sl0 = window.startLevel; window.startLevel = function (i) { if (+i === PVP_STAGE) { PVP.intro(); const D = $q('#pvpchal'); if (D) D.classList.remove('on'); NET.chIn = NET.chOut = false; } return sl0.apply(this, arguments); }; }

/* restarting a ranked duel would erase a loss */
{ const rt0 = UIX.retry; UIX.retry = function () { if (inPvp() && NET.on) { this.toast('1 VS 1', t('pv.norestart')); return; } return rt0.apply(this, arguments); }; }

/* online PvP: the pause button opens a menu, the fight keeps running */
{ const pa0 = UI.pause; UI.pause = function () { if (inPvp() && NET.on && G.state === 'play') { if (this.cur !== 'pvppause') { IN.clear(); this.show('pvppause'); } return; } return pa0.apply(this, arguments); }; }

/* =====================================================================
   NETWORK PATCHES
   ===================================================================== */
{ const send0 = NET.send; NET.send = function (o) {
  if (o && o.t === 's' && G.duel) { const D = G.duel; o.dl = [D.r, D.s[0], D.s[1], D.st, D.t, D.rt == null ? ROUND_T : D.rt, D.winner == null ? -1 : D.winner, D.lw == null ? -1 : D.lw]; }
  return send0.call(this, o); }; }
{ const ap0 = NET.apply; NET.apply = function (S) { ap0.call(this, S);
  if (S.dl) { const a = S.dl; G.pvp = 1; G.duel = { r: a[0], s: [a[1], a[2]], st: a[3], t: a[4], rt: a[5], winner: a[6] < 0 ? undefined : a[6], lw: a[7] }; } }; }

/* start / resume carry both heroes' gear, the match id and the PvP flag */
NET.hostStart = function (i) { this.inGame = true; this.broken.clear(); this.es.clear(); this.known.clear(); this.worldSig = ''; this.evq = []; this.rpc = [0, 0, 0, 0, 0, 0, 0];
  this.send({ t: 'start', lvl: i, hero: this.hero, eq: PVP.eqBoth(), lv: SAVE.lvl, mid: i === PVP_STAGE ? this.mid : '', pvp: i === PVP_STAGE ? 1 : 0 }); };
NET.resume = function () { this.waitResume = true; this.send({ t: 'start', lvl: G.lvl.i, hero: this.hero, eq: PVP.eqBoth(), lv: SAVE.lvl, resume: 1, mid: G.lvl.i === PVP_STAGE ? this.mid : '', pvp: G.lvl.i === PVP_STAGE ? 1 : 0 }); this.status = 'Partner is loading\u2026'; UI.netRefresh(); };
PVP.eqBoth = function () { const h = NET.hero, g = otherCh(h), o = {}; o[h] = SAVE.eq[h]; o[g] = NET.peerPf ? NET.peerPf.eq[g] : SAVE.eq[g]; return o; };
{ const gs0 = NET.guestStart; NET.guestStart = function (m) { if (m.pvp) { this.mid = m.mid || ''; this.rm = [0, 0]; } return gs0.apply(this, arguments); }; }

{ const gu0 = NET.guestUI; NET.guestUI = function (m) {
  if (m.s === 'duel') { G.state = 'win'; PVP.result(m.r); return; }
  if (m.s === 'lobby') NET.rm = [0, 0];
  return gu0.apply(this, arguments); }; }
{ const hr0 = NET.hostReq; NET.hostReq = function (a) { if (inPvp() && (a === 'pause' || a === 'retry')) return; return hr0.apply(this, arguments); }; }

{ const rx0 = NET.rx; NET.rx = function (raw) {
  if (raw.startsWith('{"t":"s"') || raw.startsWith('{"t":"in"')) return rx0.call(this, raw);
  let m; try { m = JSON.parse(raw); } catch (e) { return rx0.call(this, raw); }
  switch (m.t) {
    case 'pf': this.lastRx = performance.now(); this.peerPf = PVP.clean(m.p); if (this.role === 'host' && G.lvl && !this.inGame) for (const p of G.players) p.refresh();
      UI.refreshIf('pvproom'); if (this.pvpIntent === 'quick' && this.role === 'host' && this.peer && !this.inGame) PVP.autoGo(); return;
    case 'chal': if (this.inGame) { this.send({ t: 'chalr', ok: 0, busy: 1 }); return; } this.chIn = true; if (m.n) this.pname = String(m.n).slice(0, 20); PVP.chalBox(); return;
    case 'chalr': this.chOut = false; if (m.ok) { if (this.role === 'host') PVP.go(); } else UI.toast('1 VS 1', t(m.busy ? 'pv.busy' : 'pv.declined')); UI.refreshIf('pvproom'); UI.refreshIf('room'); return;
    case 'rmv': this.rm = this.rm || [0, 0]; this.rm[1 - this.me] = 1; if (this.role === 'host' && this.rm[this.me]) PVP.go(); else PVP.reres(); return;
    case 'ff': if (inPvp() && G.duel && G.state !== 'win') PVP.claim('ff'); return;
    case 'pvlob': if (this.role === 'host') PVP.backRoom(); return;
    case 'pot': if (this.role === 'guest') { SAVE.potions = Math.max(0, (SAVE.potions | 0) - 1); saveGame(); } return;
  }
  return rx0.call(this, raw); }; }

{ const op0 = NET.onPeer; NET.onPeer = function (on, why) { const was = this.peer;
  if (on && PVP.searching) { PVP.stopSearch(); }
  op0.call(this, on, why);
  if (on) { this.send({ t: 'pf', p: PVP.myPf() }); PVP.dcStop(); if (UI.cur === 'netlost' && this.inGame && G.state !== 'win') UI.show('hud');
    if (this.pvpIntent === 'quick' && this.role === 'host' && !this.inGame) PVP.autoGo(); }
  else { this.chIn = this.chOut = false; PVP.chalBox(); if (was && live()) PVP.dcStart(); PVP.reres(); } }; }
{ const or0 = NET.onRoom; NET.onRoom = function (m) { if (m && m.quick && m.t === 'joined') this.role = 'guest'; if (m && m.t === 'created' && PVP.searching) clearTimeout(PVP.qT); return or0.call(this, m); }; }
{ const en0 = NET.end; NET.end = function (silent) { this.peerPf = null; this.chIn = this.chOut = false; this.rm = [0, 0]; const r = en0.call(this, silent); PVP.chalBox(); return r; }; }
/* matchmaking tries rooms that may be full: keep those errors quiet */
{ const ha0 = NET.handlers; NET.handlers = function () { const h = ha0.call(this), e0 = h.err; h.err = m => { if (PVP.quiet) { NET.status = m; return; } e0(m); }; return h; }; }

/* =====================================================================
   UI: routing, actions, screens
   ===================================================================== */
{ const sh0 = UI.show; UI.show = function (n, a) {
  if (n === 'room' && NET.on) { if (PVP.searching && !NET.peer) n = 'pvpsearch'; else if (NET.pvpIntent) n = 'pvproom'; }
  if (n === 'duel') n = 'pvpres';
  if (n === 'netlost' && inPvp() && G.state === 'win') return;
  const r = sh0.call(this, n, a); PVP.hud(); PVP.chalBox(); return r; }; }
{ const nr0 = UI.netRefresh; UI.netRefresh = function () { nr0.call(this); if (this.cur === 'pvproom') this.show('pvproom'); }; }
{ const tk0 = window.tick; window.tick = function () { tk0.apply(this, arguments); PVP.hud(); }; }

/* co-op actions reset the PvP intent unless a 1 VS 1 action asked for them */
for (const k of ['ohost', 'joincode', 'lhost', 'ljoin', 'couch']) { const f = UIX[k]; UIX[k] = function () { const want = PVP.want; PVP.want = null; NET.pvpIntent = k === 'couch' ? null : want; const r = f.apply(this, arguments); if (NET.on && k !== 'couch') NET.pvpIntent = want; return r; }; }
{ const nl0 = UIX.netleave; UIX.netleave = function () { if (live()) PVP.forfeit(); const back = !!NET.pvpIntent || inPvp(); PVP.stopSearch(); nl0.apply(this, arguments); NET.pvpIntent = null; if (back) { UI.ret = ['title']; UI.show('pvp'); } }; }
{ const qu0 = UIX.quit; UIX.quit = function () { if (inPvp() && (live() || !NET.on)) { PVP.toLobby(); return; } return qu0.apply(this, arguments); }; }
{ const so0 = UIX.solo; UIX.solo = function () { if (inPvp()) { PVP.claim('dc'); return; } return so0.apply(this, arguments); }; }

Object.assign(UIX, {
  pvp() { this.autoFull(); if (this.cur !== 'pvp') this.go('pvp'); else this.show('pvp'); },
  pvquick() { PVP.quick(); },
  pvcancel() { PVP.cancel(); },
  pvfriend() { PVP.want = null; if (NET.online('host')) { NET.pvpIntent = 'friend'; this.show('room'); } },
  pvjoin() { this.go('pvpjoin'); },
  pvjoincode() { const c = ((($q('#codeIn') || {}).value) || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { this.toast('1 VS 1', t('pv.code')); return; } PVP.want = 'friend'; $q('#codeIn').value = c; UIX.joincode.call(this); },
  pvlocal() { PVP.want = 'friend'; UIX.lhost.call(this); },
  pvljoin() { PVP.want = 'friend'; UIX.ljoin.call(this); },
  pvcouch() { G.coop = true; IN.coop = true; PVP.want = null; NET.pvpIntent = null; this.autoFull(); startLevel(PVP_STAGE); },
  pvchal() { PVP.challenge(); },
  pvacc() { PVP.answer(true); },
  pvdec() { PVP.answer(false); },
  pvgo() { PVP.go(); },
  pvrm() { PVP.rematch(); },
  pvback() { PVP.backRoom(); },
  pvlobby() { PVP.toLobby(); },
  pvhero(x) { NET.setHero(x); },
  pvcopy() { const v = NET.code; if (!v) return; (navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => this.toast('1 VS 1', v)).catch(() => this.toast('1 VS 1', v)); },
  pvinvite() { const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname + '?duel=' + NET.code : ''; this.share(`DRAGON SLAYER 1 VS 1. ${t('pv.share', { c: NET.code })}${url ? '\n' + url : ''}`, 'DRAGON SLAYER 1 VS 1'); },
  pvresume() { this.show('hud'); IN.clear(); },
  pvff() { PVP.toLobby(); }
});

const vsBanner = (L, R, mid) => `<div class="pvb"><div class="side l" style="--c:${HERO.sam.col}">${L}</div><i class="vs">${mid || 'VS'}</i><div class="side r" style="--c:${HERO.sya.col}">${R}</div></div>`;
const heroSide = (ch, name, sub) => `<img src="${HDART[ch]}" alt="${HERO[ch].name}"><div class="cap"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
const mName = { q: 'pv.mq', f: 'pv.mf', l: 'pv.ml', c: 'pv.mc' };
const ago = ts => { const s = Math.max(0, (Date.now() - ts) / 1000 | 0); if (s < 60) return s + 's'; if (s < 3600) return (s / 60 | 0) + 'm'; if (s < 86400) return (s / 3600 | 0) + 'h'; return (s / 86400 | 0) + 'd'; };

Object.assign(UI.S, {
  /* 1 VS 1 lobby */
  pvp() {
    const st = PVP.myStats(), P = PS(), me = SAVE.char === 'sya' ? 'sya' : 'sam', nm = CLOUD.name() || SAVE.set.gname || t('pv.you');
    const room = NET.on && NET.peer ? `<div class="pvin"><p>${esc(t('pv.inroom', { n: NET.pname || t('partner') }))}</p><button class="pri" data-a="pvchal" ${NET.chOut ? 'disabled' : ''}>${t('pv.challenge')}</button></div>` : '';
    const act = (a, ic, h, d, pri) => `<button class="pva ${pri ? 'pri' : ''}" data-a="${a}">${img(ic)}<span><b>${esc(h)}</b><small>${esc(d)}</small></span></button>`;
    const hist = P.hist.length ? `<ol class="pvh2">${P.hist.slice(0, 8).map(h => `<li class="${h.r === 'W' ? 'w' : 'l'}"><b>${h.r === 'W' ? t('pv.win') : t('pv.lose')}</b><span>${HERO[h.me] ? HERO[h.me].name : '?'} ${h.a}:${h.b} ${HERO[h.op] ? HERO[h.op].name : '?'}${h.n ? ' \u00b7 ' + esc(h.n) : ''}</span><small>${t(mName[h.m] || 'pv.mf')}${h.k ? '' : '*'} ${ago(h.t)}</small></li>`).join('')}</ol>` : `<p class="hint">${t('pv.nohist')}</p>`;
    return `<div class="panel wide pvp">${hd('net', t('pv.title'), `<p class="res"><b>${t('pv.rating')} ${st.R}</b></p>`)}
      ${vsBanner(heroSide(me, nm, st.tier.n), `<div class="q">?</div>${heroSide(otherCh(me), t('pv.opp'), '')}`)}
      <p class="hint">${t('pv.sub')}</p>${room}
      <div class="pvg"><div class="pvacts">
        ${act('pvquick', 'sword', t('pv.quick'), t('pv.quick.d'), 1)}
        ${act('pvfriend', 'crown', t('pv.friend'), t('pv.friend.d'))}
        ${act('pvjoin', 'net', t('pv.join'), t('pv.join.d'))}
        ${act('pvlocal', 'wing', t('pv.local'), t('pv.local.d'))}
        ${UI.isTouch ? '' : act('pvcouch', 'shield', t('pv.couch'), t('pv.couch.d'))}
        <p class="hint">${t('pv.lvsync', { n: PVP_LV })}</p></div>
      <div class="pvst"><div class="pvrank" style="--t:${st.tier.c}"><i>${img('trophy')}</i><div><small>${t('pv.rank')}</small><b>${esc(st.tier.n)}</b></div><em>${st.R}</em></div>
        <dl><dt>${t('pv.wl')}</dt><dd>${st.w} / ${st.l}</dd><dt>${t('pv.rate')}</dt><dd>${st.rate}%</dd><dt>${t('pv.streak')}</dt><dd>${P.st > 0 ? '+' + P.st : P.st}</dd><dt>${t('pv.best')}</dt><dd>${P.best}</dd></dl>
        <h3>${t('pv.hist')}</h3>${hist}</div></div>
      <div class="row end"><button data-a="go:board">${img('trophy', 'bi')}${t('lb.btn')}</button><button data-a="back">${t('back')}</button></div></div>`;
  },
  pvpsearch() {
    const me = NET.on && NET.role ? (NET.role === 'host' ? NET.hero : otherCh(NET.hero)) : (SAVE.char === 'sya' ? 'sya' : 'sam');
    clearInterval(PVP.elIv); PVP.elIv = setInterval(() => { const e = $q('#pvel'); if (!e || !PVP.searching) { clearInterval(PVP.elIv); return; } const s = (Date.now() - PVP.t0) / 1000 | 0; e.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 500);
    return `<div class="panel pvp search">${vsBanner(heroSide(me, NET.name || CLOUD.name() || t('pv.you'), PVP.myStats().tier.n), '<div class="scan"><i></i><i></i><i></i><b>?</b></div>', '<span class="ring"></span>VS')}
      <h2>${t('pv.search')} <span id="pvel">0:00</span></h2><p class="hint">${t('pv.searchp')}</p><p class="hint" id="netst"></p>
      <div class="row end"><button class="danger" data-a="pvcancel">${t('pv.cancel')}</button></div></div>`;
  },
  pvpjoin() {
    return `<div class="panel narrow">${hd('net', t('pv.join'))}<p>${t('pv.join.d')}</p><input id="codeIn" class="code" maxlength="5" value="${esc(this.joinCode || '')}" autocapitalize="characters" autocomplete="off" placeholder="ABCDE">
      <nav class="menu"><button class="pri" data-a="pvjoincode">${t('pv.joinbtn')}</button><button data-a="back">${t('back')}</button></nav><p class="hint">${t('server', { u: esc(NET.serverLabel() || t('notset')) })}</p></div>`;
  },
  pvproom() {
    const host = NET.role === 'host', h = NET.hero, g = otherCh(h), myCh = host ? h : g, opCh = otherCh(myCh), quick = NET.pvpIntent === 'quick';
    const opP = NET.peerPf, opR = opP ? rating(opP.w, opP.l) : 0;
    const left = myCh === 'sam' ? heroSide('sam', NET.name || t('pv.you'), PVP.myStats().tier.n) : (NET.peer ? heroSide('sam', NET.pname || t('pv.opp'), opP ? tierOf(opR).n : '') : '<div class="scan"><i></i><i></i><i></i><b>?</b></div>');
    const right = myCh === 'sya' ? heroSide('sya', NET.name || t('pv.you'), PVP.myStats().tier.n) : (NET.peer ? heroSide('sya', NET.pname || t('pv.opp'), opP ? tierOf(opR).n : '') : '<div class="scan"><i></i><i></i><i></i><b>?</b></div>');
    const title = NET.mode === 'local' ? t('room.local') : NET.code ? t('pv.roomc', { c: esc(NET.code) }) : t('pv.room');
    let body = '';
    if (!NET.peer) body = `<p class="hint" id="netst">${esc(tx(NET.status) || (NET.code ? t('pv.share', { c: NET.code }) : t('pv.waitopp')))}</p>${host && NET.code ? `<div class="pvcode">${esc(NET.code)}</div><div class="row"><button class="pri" data-a="pvinvite">${t('pv.invite')}</button><button data-a="pvcopy">${t('pv.copy')}</button></div>` : ''}`;
    else if (quick) body = `<p class="pvfound">${t('pv.found')}</p>`;
    else body = `${host ? `<div class="row"><span class="lb">${t('pv.youplay')}</span><button class="seg ${h === 'sam' ? 'on' : ''}" data-a="pvhero:sam">SAM</button><button class="seg ${h === 'sya' ? 'on' : ''}" data-a="pvhero:sya">SYA</button></div><p class="hint">${t('pv.p2')}</p>` : ''}
      <div class="row"><button class="pri" data-a="pvchal" ${NET.chOut ? 'disabled' : ''}>${NET.chOut ? t('pv.chsent') : t('pv.challenge')}</button></div>
      <p class="hint" id="netst">${esc(tx(NET.status) || t('pv.lvsync', { n: PVP_LV }))}</p>`;
    return `<div class="panel pvp">${hd('net', title, `<span class="tag">${NET.peer ? t('connected') + (NET.rtt ? ' \u00b7 ' + NET.rtt + ' ms' : '') : t('notconn')}</span>`)}
      ${vsBanner(left, right)}${body}<div class="row end"><button class="danger" data-a="pvlobby">${t('pv.leave')}</button></div></div>`;
  },
  pvpres(r) {
    if (!r) return this.S.pvp.call(this);
    const me = r.me == null ? (NET.on ? NET.me : 0) : r.me, win = r.w === me, st = PVP.myStats(), why = r.why === 'dc' && win ? t('pv.dcwin') : r.why === 'ff' && win ? t('pv.ffwin') : r.why === 'left' ? t('pv.leftloss') : '';
    const rm = NET.rm || [0, 0], couch = !NET.on, title = couch ? esc(t('duel.win', { n: HERO[r.ch].name })) : win ? t('pv.win') : t('pv.lose');
    const rmTxt = NET.on && NET.peer ? (rm[me] ? t('pv.rmwait') : rm[1 - me] ? t('pv.rmask') : '') : '';
    const P = PS(), sc0 = r.s[0] | 0, sc1 = r.s[1] | 0;
    return `<div class="panel narrow pvr ${couch || win ? 'win' : 'lose'}"><div class="fx" aria-hidden="true"></div><h2>${title}</h2>
      <div class="pvsc"><img src="${HDART.sam}" alt=""><b>${sc0}<i>:</i>${sc1}</b><img class="r" src="${HDART.sya}" alt=""></div>
      ${why ? `<p>${esc(why)}</p>` : ''}
      ${r.ranked ? `<p class="pvrc ${win ? 'up' : 'dn'}">${t('pv.rating')} ${win ? '+25' : '\u221225'} \u2192 <b>${st.R}</b> <span style="color:${st.tier.c}">${esc(st.tier.n)}</span></p><p class="hint">${t('pv.streak')}: ${P.st > 0 ? '+' + P.st : P.st}</p>` : `<p class="hint">${t('pv.unranked')}</p>`}
      ${rmTxt ? `<p class="hint pvrm">${esc(rmTxt)}</p>` : ''}
      <nav class="menu">${(couch || NET.peer) ? `<button class="pri" data-a="pvrm" ${NET.on && rm[me] ? 'disabled' : ''}>${t('pv.rematch')}</button>` : ''}
      ${NET.on && NET.peer && NET.pvpIntent !== 'quick' ? `<button data-a="pvback">${t('pv.backroom')}</button>` : ''}
      <button class="${couch || NET.peer ? '' : 'pri'}" data-a="pvlobby">${t('pv.lobby')}</button></nav></div>`;
  },
  pvppause() {
    return `<div class="panel narrow">${hd('gear', t('pv.pause'))}<p class="hint">${t('pv.pausep')}</p><nav class="menu"><button class="pri" data-a="pvresume">${t('pv.continue')}</button><button data-a="go:settings">${img('gear', 'bi')}${t('settings.title')}</button><button class="danger" data-a="pvff">${t('pv.forfeit')}</button></nav></div>`;
  }
});
UI.P.pvpres = function (r) { AU.music(null); if (r && (r.win || !NET.on)) AU.sfx('check'); else AU.sfx('lose'); };
UI.P.pvp = function () { AU.music('title'); };

/* netlost during a duel: forfeit countdown, no solo option */
{ const nl = UI.S.netlost; UI.S.netlost = function () { if (!inPvp()) return nl.apply(this, arguments);
  return `<div class="panel narrow"><h2>${t('nl.title')}</h2><p id="pvdc">${t('pv.dcwait', { s: Math.max(0, PVP.dcT || FF_WAIT) })}</p><p class="hint">${esc(tx(NET.status) || '')}</p>
    <nav class="menu">${NET.mode === 'local' ? (NET.role === 'host' ? `<button data-a="rehost">${t('newinvite')}</button>` : `<button data-a="ljoin">${t('scannew')}</button>`) : ''}<button class="danger" data-a="netleave">${t('leaveroom')}</button></nav></div>`; }; }

/* co-op room: challenge button */
{ const rm0 = UI.S.room; UI.S.room = function () { const h = rm0.apply(this, arguments); if (!NET.peer) return h;
  return h.replace('<div class="row end">', `<div class="row"><button data-a="pvchal" ${NET.chOut ? 'disabled' : ''}>${img('sword', 'bi')}${NET.chOut ? t('pv.chsent') : t('pv.challenge')}</button></div><div class="row end">`); }; }

/* title menu: 1 VS 1 right under Play */
{ const ti0 = UI.S.title; UI.S.title = function () { const h = ti0.apply(this, arguments);
  return h.replace('<button data-a="mp">', `<button class="pvt" data-a="pvp">${img('sword')}<span>${t('pv.btn')}</span></button><button data-a="mp">`); }; }

/* game modes: the duel card opens the 1 VS 1 lobby for everyone */
{ const mp0 = UI.S.map; UI.S.map = function () { const h = mp0.apply(this, arguments), st = PVP.myStats();
  const card = `<li class="mc pvmc"><div class="mimg"><img src="${sceneURL(PVP_STAGE)}" alt=""><span class="mdf">${esc(t('mode.pvp'))}</span></div><div class="mtx"><b>${img('net')}${t('pv.title')}</b><p>${esc(t('pv.quick.d'))}</p><small>${esc(st.tier.n)} \u00b7 ${st.R} \u00b7 ${st.w}W / ${st.l}L</small><small class="rw">${esc(t('mode.duel.r'))}</small></div><button class="pri" data-a="pvp">${t('mode.enter')}</button></li>`;
  const parts = h.split('<li class="mc'); for (let i = 1; i < parts.length; i++) if (parts[i].includes('data-a="stage:' + PVP_STAGE + '"')) { const end = parts[i].indexOf('</li>'); parts[i] = '\u0000' + parts[i].slice(end + 5); }
  return parts.join('<li class="mc').replace('<li class="mc\u0000', card); }; }

/* multiplayer screen: shortcut card */
{ const mpS = UI.S.mp; UI.S.mp = function () { const h = mpS.apply(this, arguments);
  return h.replace('<div class="mpg">', `<div class="mpg"><section class="mpc pvmp"><h3>${t('pv.title')}</h3><p>${t('pv.sub')}</p><button class="pri" data-a="pvp">${t('pv.btn')}</button></section>`); }; }

/* ?duel=CODE invite links */
{ const code = (new URLSearchParams(location.search).get('duel') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code.length === 5) { const iv = setInterval(() => { if (G.state !== 'title' || !UI.cur || UI.cur === 'load') return; clearInterval(iv); UI.joinCode = code; UI.ret = ['title', 'pvp']; UI.show('pvpjoin'); }, 300); } }

/* keep the page tidy when hidden */
document.addEventListener('visibilitychange', () => { if (!document.hidden) PVP.hud(); });
window.DBG && (window.DBG.PVP = PVP);
console.log('[PVP] 1 VS 1 module loaded');
})();

