/* =====================================================================
   DRAGON-SLAYER | GERAL KHUSUS PVP
   Geral adalah karakter sampingan: ia hanya turun di pertandingan PvP (arena duel: 1 VS 1 online,
   room teman, hotspot, berdua di satu HP, dan PVP vs AI). Cerita, peta dunia, co-op, dan mode lain
   selalu memakai SAM atau SYA.
   - SAVE.char  = pahlawan petualangan (sam / sya), tidak pernah terhapus saat Geral dipilih.
   - SAVE.ds4ch = 'geral' berarti "pakai Geral di PvP".
   - DS4.wantGeral() kini hanya benar ketika level yang sedang dimulai/dimainkan adalah arena duel.
   Tidak ada data save yang diubah; pemain yang sudah membeli Geral tetap memilikinya.
   ===================================================================== */
(function () {
'use strict';
if (typeof DS4 === 'undefined' || !DS4.owns) return;
const L2 = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const PVP_I = (typeof PVP_STAGE !== 'undefined') ? PVP_STAGE : 9;

DS4._tgt = null;                                            /* the level being started or played */
DS4.geralPick = () => SAVE.ds4ch === 'geral' && DS4.owns(); /* chosen for PvP */
DS4.pvpNow = function () { try { const i = DS4._tgt; return i != null && MODE(i) === 'duel'; } catch (e) { return false; } };
DS4.wantGeral = () => DS4.geralPick() && DS4.pvpNow();
DS4.pvpCh = () => DS4.geralPick() ? 'geral' : (SAVE.char === 'sya' ? 'sya' : 'sam');
/* DS4.curCh and DS4.roster read DS4.wantGeral() at call time, so outside a duel they give SAM or SYA */

{ const sl0 = window.startLevel; window.startLevel = function (i) { DS4._tgt = +i; return sl0.apply(this, arguments); }; }
{ const sh0 = UI.show; UI.show = function (n) { if (n === 'title') DS4._tgt = null; return sh0.apply(this, arguments); }; }
if (window.X2 && X2.aiStart) { const a0 = X2.aiStart; X2.aiStart = function () { DS4._tgt = PVP_I; return a0.apply(this, arguments); }; }

/* online and hotspot: the host gives Geral to whoever picked him, only in the duel arena */
DS4.hostRoster = function () { const r = ['sam', 'sya'], P = NET.peerPf; if (!NET.on || !DS4.pvpNow()) return r;
  if (!P || !P.ds4) { if (DS4.geralPick() && !DS4.oldWarn) { DS4.oldWarn = 1; UI.toast('GERAL', L2('Your partner runs an older version: Geral sits this match out.', 'Partnermu memakai versi lama: Geral tidak ikut di pertandingan ini.')); } return r; }
  if (DS4.geralPick()) r[NET.hi] = 'geral'; else if (P.gx) r[NET.gi] = 'geral'; return r; };
if (window.PVP && PVP.myPf) { const mp0 = PVP.myPf; PVP.myPf = function () { const o = mp0.apply(this, arguments); o.gx = DS4.geralPick() ? 1 : 0; return o; }; }

/* choosing: SAM/SYA is the adventure hero; Geral is a separate switch for PvP */
DS4.pick = function (ch) { DS4.ensure();
  if (ch === 'geral') { if (!DS4.owns()) return; SAVE.ds4ch = 'geral'; }
  else if (ch === 'nogeral') SAVE.ds4ch = '';
  else SAVE.char = ch === 'sya' ? 'sya' : 'sam';
  saveGame(); if (NET.on && NET.peer) try { NET.send({ t: 'pf', p: PVP.myPf() }); } catch (e) {} };
const rer = () => { try { UI.rerender ? UI.rerender() : UI.show(UI.cur); } catch (e) {} };
UIX.ds4pvp = function (x) { DS4.pick(x === '1' ? 'geral' : 'nogeral'); try { AU.sfx('ui'); } catch (e) {}
  UI.toast('GERAL', x === '1' ? L2('Geral will fight in your PvP matches.', 'Geral dipakai di pertandingan PvP.') : L2('Back to ' + (HERO[SAVE.char] || HERO.sam).name + ' in PvP.', 'PvP kembali memakai ' + (HERO[SAVE.char] || HERO.sam).name + '.')); rer(); };
UIX.ds4pick = function (x) { if (x === 'geral') return UIX.ds4pvp.call(this, '1'); DS4.pick(x); rer(); };
UIX.ds4room = function (x) { DS4.pick(x === '1' ? 'geral' : 'nogeral'); rer(); };

DS4.buy = function () { DS4.ensure(); const PRICE = DS4.PRICE;
  if (DS4.owns()) { UI.toast('GERAL', L2('Already yours.', 'Sudah kamu miliki.')); return; }
  if (SAVE.gold < PRICE) { try { AU.sfx('err'); } catch (e) {} UI.toast('GERAL', L2('You need ' + PRICE.toLocaleString('en-US') + ' gold.', 'Butuh ' + PRICE.toLocaleString('id-ID') + ' emas. Emasmu: ' + (SAVE.gold | 0).toLocaleString('id-ID') + '.')); return; }
  SAVE.gold -= PRICE; SAVE.unlocked.push('geral'); SAVE.ds4ch = 'geral'; saveGame(); try { CLOUD.queue(1); } catch (e) {}
  try { AU.sfx('levelup'); } catch (e) {}
  try { UI.note('level', { t: L2('GERAL joins you', 'GERAL bergabung'), s: L2('Saved to your account. He fights in PvP; the story stays with SAM and SYA.', 'Tersimpan di akunmu. Ia bertarung di PvP; cerita tetap bersama SAM dan SYA.'), ic: 'crown' }); } catch (e) { UI.toast('GERAL', L2('PvP hero unlocked', 'Karakter PvP terbuka')); }
  rer(); };

/* character screen: SAM/SYA keep their highlight; Geral's card says PvP only and has its own switch */
const TAG = () => `<span class="ds4tag ds4pvptag">${L2('PVP ONLY', 'KHUSUS PVP')}</span>`;
const LINE = () => `<p class="ds4pvpline">${L2('Side character: he only fights in PvP (1 VS 1, PVP vs AI, hotspot, two players on one phone). The story and every other mode use SAM or SYA.', 'Karakter sampingan: hanya bisa dipakai di PvP (1 VS 1, PVP vs AI, hotspot, berdua di satu HP). Cerita dan mode lain memakai SAM atau SYA.')}</p>`;
const SWITCH = () => DS4.geralPick()
  ? `<button class="on ds4pvpbtn" data-a="ds4pvp:0">${L2('In PvP ✓ · tap to remove', 'Dipakai di PvP ✓ · ketuk untuk lepas')}</button>`
  : `<button class="ds4pvpbtn" data-a="ds4pvp:1">${L2('Use in PvP', 'Pakai di PvP')}</button>`;
{ const c0 = DS4.card; DS4.card = function () { let h = c0.apply(this, arguments);
    h = h.replace(/(<h3>GERAL)/, '$1 ' + TAG()).replace(/(<div class="stats">)/, LINE() + '$1');
    if (DS4.owns()) h = h.replace(/<button data-a="sel:geral"[^>]*>[^<]*<\/button>/, SWITCH());
    return h; }; }
/* shop row */
if (UI.S.wshop) { const w0 = UI.S.wshop; UI.S.wshop = function () { let h = w0.apply(this, arguments);
    h = h.replace(/(<li class="wr ds4row">[\s\S]*?<small>)([^<]*)(<\/small>)/, (m, a, b, c) => a + b + ' ' + L2('PvP only.', 'Khusus PvP.') + c);
    return h.replace(/<button data-a="ds4pick:geral"[^>]*>[^<]*<\/button>/, DS4.geralPick()
      ? `<button data-a="ds4pvp:0">${L2('In PvP ✓', 'Dipakai di PvP ✓')}</button>` : `<button data-a="ds4pvp:1">${L2('Use in PvP', 'Pakai di PvP')}</button>`); }; }
/* rooms: co-op never offers Geral; the duel room offers him for the match */
const ROW = /<div class="row ds4room">[\s\S]*?<\/span><\/div>/;
if (UI.S.room) { const r0 = UI.S.room; UI.S.room = function () { return String(r0.apply(this, arguments)).replace(ROW, ''); }; }
if (UI.S.pvproom) { const p0 = UI.S.pvproom; UI.S.pvproom = function () { const h = String(p0.apply(this, arguments)); if (!ROW.test(h)) return h; const me = DS4.geralPick();
    return h.replace(ROW, `<div class="row ds4room"><span class="lb">GERAL</span><button class="seg ${me ? 'on' : ''}" data-a="ds4room:1">${L2('Play as Geral', 'Main sebagai Geral')}</button><button class="seg ${me ? '' : 'on'}" data-a="ds4room:0">${(HERO[SAVE.char] || HERO.sam).name}</button><span class="hint">${L2('One Geral per match; if both choose him, the host plays him.', 'Satu Geral per pertandingan; kalau keduanya memilih, host yang memakai.')}</span></div>`); }; }

try { const st = document.createElement('style'); st.id = 'ds-geral-pvp-css';
  st.textContent = '.ds4pvptag{background:#e6b65c!important;color:#1a0d05!important}.ds4pvpline{margin:6px 0 8px;font-size:.86em;line-height:1.35;color:#e6c98a}.ds4pvpbtn.on{border-color:#3fc8b4;color:#c8fff6}';
  document.head.appendChild(st); } catch (e) {}

/* players who used Geral in the story before this update hear it once, on the first menu after loading */
{ const iv = setInterval(() => { try { if (!(window.BOOTX && BOOTX.started && G.state === 'title')) return; clearInterval(iv);
      if (DS4.geralPick() && !(SAVE.set && SAVE.set.gpvpNote)) { SAVE.set.gpvpNote = 1; saveGame();
        setTimeout(() => UI.toast('GERAL', L2('Geral is now a PvP-only hero. The story continues with ' + (HERO[SAVE.char] || HERO.sam).name + '.', 'Geral sekarang khusus PvP. Cerita dilanjutkan bersama ' + (HERO[SAVE.char] || HERO.sam).name + '.')), 900); } } catch (e) { clearInterval(iv); } }, 1000); }
console.log('[GERAL] PvP only');
})();

