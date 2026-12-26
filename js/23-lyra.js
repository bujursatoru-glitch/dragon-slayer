/* =====================================================================
   LYRA | interactive tutorial guide and companion for DRAGON-SLAYER
   One DOM overlay and one sprite atlas (10 expressions, 5 x 2). No canvas
   objects, no new 3D or game entities. Wraps existing functions only:
   tick, finishLevel, IN.press, UI.show, UI.S.settings, UIX.
   Progress lives in SAVE.tut, so the existing saveGame() -> CLOUD (Firebase)
   path stores it for signed-in players; guests keep it in localStorage.
   Multiplayer: no tutorial, no pause and no barks while NET.on.
   ===================================================================== */
(function () {
'use strict';
if (typeof G === 'undefined' || typeof UI === 'undefined' || typeof SAVE === 'undefined') { console.warn('[LYRA] core not found'); return; }
const D = document, W = window;
const ID = () => typeof LANG !== 'undefined' && LANG === 'id';
const tr = (en, id) => ID() ? id : en;
const txt = v => Array.isArray(v) ? tr(v[0], v[1]) : String(v == null ? '' : v);
const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* **bold** -> <b>, everything else escaped */
const rich = s => escH(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const EX = { happy: 0, shy: 1, sad: 2, angry: 3, surprised: 4, sleepy: 5, wink: 6, confused: 7, think: 8, love: 9 };
const STN = [['Welcome', 'Sambutan'], ['Controls', 'Kontrol'], ['Combat', 'Pertarungan'], ['Inventory', 'Inventory'], ['Game features', 'Fitur Game'], ['First mission', 'Misi Pertama']];
const sfx = k => { try { AU.sfx(k); } catch (e) {} };
const save = () => { try { if (G.state !== 'boot') saveGame(); } catch (e) {} };
const lowFx = () => { try { return (SAVE.set.q | 0) === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const mode = () => { try { return G.lvl ? MODE(G.lvl.i) : null; } catch (e) { return null; } };
const inPlay = () => G.state === 'play' && !!G.lvl;
const isHub = () => { const m = mode(); return m === 'lobby' || m === 'hall'; };
const isCombat = () => { const m = mode(); return inPlay() && !(m === 'lobby' || m === 'hall' || m === 'duel' || m === 'wa'); };
const netOn = () => { try { return !!NET.on; } catch (e) { return false; } };
const hero = () => G.players && G.players[0];
const kills = () => (SAVE.stats && SAVE.stats.kills) | 0;

/* ---------- saved state (SAVE.tut) ---------- */
function freshSave(s) { try { if (typeof CLOUD !== 'undefined' && CLOUD.fresh) return CLOUD.fresh(s) && !((s.stats && s.stats.kills) | 0); } catch (e) {}
  return (s.lvl || 1) === 1 && (s.prog || 1) === 1 && !(s.gold | 0) && !(s.exp | 0) && !((s.stats && s.stats.kills) | 0); }
let lastSave = null;
function TS() {
  let t = SAVE.tut;
  if (!t || typeof t !== 'object') {
    const f = freshSave(SAVE);
    /* players who already have progress are not dragged through the tutorial; Lyra just says hello once */
    t = SAVE.tut = { v: 1, done: f ? 0 : 1, stage: f ? 1 : 7, skip: 0, legacy: f ? 0 : 1, hello: 0, at: Date.now() };
  }
  if (lastSave !== SAVE) { const swapped = lastSave !== null; lastSave = SAVE; if (swapped && LY.run && t.done) LY.abort(); }
  return t;
}
function setStage(n) { const t = TS(); t.stage = n; t.last = Date.now(); if (n >= 7) { t.done = 1; t.doneAt = Date.now(); } save(); paintCall(); }

/* ---------- DOM ---------- */
const root = D.createElement('div'); root.id = 'lyRoot';
root.innerHTML = '<div id="lyDlg" role="dialog" aria-modal="true" aria-label="Lyra"><div class="lyDim"></div><div class="lyTop"><div class="lyStage"></div><button type="button" class="lySkip" data-ly="skip"></button></div>'
  + '<div class="lyPort" aria-hidden="true"><i class="on"></i><i></i></div><div class="lyBox"><div class="lyNm">LYRA</div><div class="lyTx" aria-live="polite"></div><div class="lyBtns"></div><span class="lyNx">&#9660;</span></div></div>'
  + '<div id="lyBark" role="status"><div class="lyAv"></div><div class="lyBb"><span class="lyBt"></span><button type="button" class="lyX" aria-label="close">&times;</button></div></div>'
  + '<div id="lyObj"><div class="lyAv"></div><span></span></div><div id="lyHi"></div>'
  + '<button type="button" id="lyCall" aria-label="Lyra"><div class="lyAv"></div></button>';
const $ = s => root.querySelector(s);
const dlg = $('#lyDlg'), port = $('.lyPort'), portL = root.querySelectorAll('.lyPort i'), portI = portL[0], box = $('.lyBox'), tx = $('.lyTx'), btns = $('.lyBtns'), stageEl = $('.lyStage'), skipB = $('.lySkip');
const bark = $('#lyBark'), barkAv = bark.querySelector('.lyAv'), barkT = bark.querySelector('.lyBt'), obj = $('#lyObj'), hi = $('#lyHi'), call = $('#lyCall');
let atlasOn = false;
function atlas() { if (atlasOn) return; const s = D.getElementById('lyra-atlas'); if (!s) return; atlasOn = true; root.style.setProperty('--lyimg', 'url("' + s.textContent.trim() + '")'); }
function face(el, ex, size) { /* crop the face out of a cell for round avatars */
  const i = EX[ex] != null ? EX[ex] : 0, col = i % 5, row = i / 5 | 0, w = size * 1.75, h = w * 264 / 216;
  el.style.backgroundSize = (w * 5) + 'px ' + (h * 2) + 'px'; el.style.backgroundPosition = -(col * w + (w - size) / 2) + 'px ' + -(row * h + h * .2) + 'px'; }
/* expressions cross-fade between two layers, so a change of face is soft, never a jump */
let portK = 0;
function portrait(ex) { if (port.dataset.ex === ex) return; port.dataset.ex = ex; const i = EX[ex] != null ? EX[ex] : 0, nx = portL[portK ^ 1];
  nx.style.backgroundSize = '500% 200%'; nx.style.backgroundPosition = (i % 5) * 25 + '% ' + (i / 5 | 0) * 100 + '%';
  nx.classList.add('on'); portL[portK].classList.remove('on'); portK ^= 1; }

/* ---------- dialog (typewriter) ---------- */
const LY = W.LYRA = { run: 0, open: false, modal: false, busy: false, pressed: {}, coachOn: false };
let typing = null, lineDone = null, skipAsk = false;
function stageBar(n) {
  if (!n) { stageEl.innerHTML = ''; skipB.style.display = 'none'; return; }
  skipB.style.display = ''; skipB.textContent = tr('SKIP', 'LEWATI') + ' ▶';
  let d = ''; for (let i = 1; i <= 6; i++) d += `<i class="${i < n ? 'on' : i === n ? 'cur' : ''}"></i>`;
  stageEl.innerHTML = `<span>${escH(tr('TUTORIAL · STEP ', 'TUTORIAL · TAHAP ') + n + '/6 · ' + txt(STN[n - 1]).toUpperCase())}</span><span class="lyDots">${d}</span>`;
}
function showDlg(stage) {
  atlas(); D.body.appendChild(root); LY.open = true; LY.modal = inPlay() && !netOn();
  if (LY.modal) { try { IN.clear(); } catch (e) {} }
  dlg.classList.toggle('nofx', lowFx()); dlg.classList.remove('out'); stageBar(stage);
  if (!dlg.classList.contains('on')) { dlg.classList.add('on'); sfx('ui2'); }
  hideBark(true); paintCall();
}
function hideDlg() { if (!LY.open) return; LY.open = false; LY.modal = false; skipAsk = false; stopType(); hiTarget(null);
  if (lowFx()) { dlg.classList.remove('on'); } else { dlg.classList.add('out'); setTimeout(() => { if (!LY.open) dlg.classList.remove('on', 'out'); }, 230); }
  try { IN.clear(); if (UI.touchVis) UI.touchVis(); } catch (e) {} paintCall(); }
function stopType() { if (typing) { cancelAnimationFrame(typing.raf); typing = null; } }
function typeLine(s) {
  stopType(); const full = rich(s), plain = String(s).replace(/\*\*/g, ''); dlg.classList.remove('done');
  if (lowFx()) { tx.innerHTML = full; dlg.classList.add('done'); return; }
  const t0 = performance.now(), cps = 42; typing = { full, raf: 0 };
  const stepT = now => { if (!typing) return; const n = Math.min(plain.length, Math.floor((now - t0) / 1000 * cps) + 1);
    tx.textContent = plain.slice(0, n); if (n >= plain.length) { tx.innerHTML = full; typing = null; dlg.classList.add('done'); return; } typing.raf = requestAnimationFrame(stepT); };
  typing.raf = requestAnimationFrame(stepT);
}
function finishType() { if (!typing) return false; const f = typing.full; stopType(); tx.innerHTML = f; dlg.classList.add('done'); return true; }
/* one line: {e, t, ch:[[label,value,pri]], hi:selector} -> resolves with the choice value (or true) */
function line(L) {
  return new Promise(res => {
    portrait(L.e || 'happy'); typeLine(txt(L.t)); hiTarget(L.hi || null);
    btns.innerHTML = '';
    const chs = L.ch || [[tr('Continue', 'Lanjutkan') + ' ▶', true, 1]];
    chs.forEach(([lb, v, pri]) => { const b = D.createElement('button'); b.type = 'button'; b.className = pri ? 'pri' : ''; b.textContent = txt(lb); b.dataset.v = '1'; b.onclick = e => { e.stopPropagation(); if (finishType() && chs.length === 1) return; done(v); }; btns.appendChild(b); });
    lineDone = v => done(v);
    function done(v) { if (lineDone === null) return; lineDone = null; sfx('ui'); res(v); }
  });
}
box.addEventListener('click', e => { if (e.target.closest('button')) return; if (finishType()) return; const b = btns.querySelector('button.pri') || btns.querySelector('button'); if (b && btns.children.length === 1) b.click(); });
dlg.querySelector('.lyDim').addEventListener('click', () => { if (finishType()) return; if (btns.children.length === 1) btns.firstChild.click(); });
skipB.addEventListener('click', e => { e.stopPropagation(); if (!LY.open || skipAsk) return; askSkip(); });
addEventListener('keydown', e => {
  if (!LY.open) return;
  if (['Space', 'Enter', 'NumpadEnter', 'KeyJ', 'KeyF'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (finishType()) return; const b = btns.querySelector('button.pri') || btns.firstChild; if (b) b.click(); }
  else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (skipB.style.display !== 'none' && !skipAsk) askSkip(); else { const b = btns.lastChild; if (b && btns.children.length > 1) b.click(); } }
  else if (LY.modal) { e.stopImmediatePropagation(); }
}, true);

/* skip the whole tutorial (asks first) */
async function askSkip() {
  skipAsk = true; const keep = { html: tx.innerHTML, btn: [...btns.children], ex: port.dataset.ex, pending: lineDone }; lineDone = null; stopType();
  const v = await line({ e: 'sad', t: ['Skip the whole tutorial? You can replay it any time from Settings.', 'Yakin mau melewati tutorial? Kamu bisa mengulanginya kapan saja dari menu Pengaturan.'], ch: [[['Yes, skip', 'Ya, lewati'], 'y'], [['No, continue', 'Tidak, lanjut'], 'n', 1]] });
  skipAsk = false;
  if (v === 'y') { const t = TS(); t.skip = 1; t.skipAt = t.stage; t.done = 1; t.stage = 7; t.m = null; save(); LY.abort(); paintCall();
    setTimeout(() => barkSay('wink', ['Okay! Tap my button whenever you need me~', 'Oke! Ketuk tombolku kapan saja kalau butuh bantuan~'], 1), 400); return; }
  portrait(keep.ex || 'happy'); tx.innerHTML = keep.html; dlg.classList.add('done'); btns.innerHTML = ''; keep.btn.forEach(b => btns.appendChild(b)); lineDone = keep.pending;
}
LY.abort = function () { LY.run++; LY.busy = false; waitK = null; hideDlg(); coachOff(); };

/* ---------- highlight ring ---------- */
let hiSel = null, hiTimer = 0;
function hiTarget(sel) { hiSel = sel; clearInterval(hiTimer); if (!sel) { hi.classList.remove('on'); return; } placeHi(); hiTimer = setInterval(placeHi, 300); }
function placeHi() {
  if (!hiSel) return; let el = null; for (const s of String(hiSel).split('|')) { const c = D.querySelectorAll(s); for (const x of c) { const r = x.getBoundingClientRect(); if (r.width > 4 && r.height > 4 && getComputedStyle(x).visibility !== 'hidden') { el = x; break; } } if (el) break; }
  if (!el) { hi.classList.remove('on'); return; }
  let r = el.getBoundingClientRect(); const p = 6;
  try { if (typeof VP !== 'undefined' && VP.rot) r = { left: innerHeight - r.top - r.height, top: r.left, width: r.height, height: r.width }; } catch (e) {} /* the game rotates <body> on portrait phones */
  const round = Math.abs(r.width - r.height) < 12;
  hi.classList.toggle('sq', !round); hi.classList.toggle('nofx', lowFx());
  Object.assign(hi.style, { left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + p * 2) + 'px', height: (r.height + p * 2) + 'px' }); hi.classList.add('on');
}

/* ---------- bark / coach bubble ---------- */
let barkT0 = 0, barkTimer = 0, lastBark = -1e9, coachCb = null;
const EXMAP = { happy: 'laugh', shy: 'shy', sad: 'sad', angry: 'pout', surprised: 'surprised', sleepy: 'sleepy', wink: 'smile', confused: 'confused', think: 'normal', love: 'happy' };
function barkSay(ex, t, force, ms) {
  if (LY.open || LY.coachOn) return false;
  if (W.LYRAC && LYRAC.visible && (inPlay() || G.state === 'over' || G.state === 'win')) return LYRAC.talk(EXMAP[ex] || 'normal', txt(t).replace(/\*\*/g, ''), { force: !!force, ms });
  const now = performance.now();
  if (!force && now - lastBark < 45000) return false; lastBark = now; atlas(); D.body.appendChild(root);
  bark.classList.remove('coach'); face(barkAv, ex, 52); barkT.innerHTML = rich(txt(t)); bark.classList.add('on');
  clearTimeout(barkTimer); barkTimer = setTimeout(() => hideBark(), ms || 4200); return true;
}
function hideBark(now) { clearTimeout(barkTimer); if (!LY.coachOn || now) bark.classList.remove('on'); }
bark.querySelector('.lyX').addEventListener('click', e => { e.stopPropagation(); if (LY.coachOn && coachCb) { const c = coachCb; coachCb = null; c('skip'); } else hideBark(true); });
function coach(ex, t, sel) { atlas(); D.body.appendChild(root); LY.coachOn = true; bark.classList.add('coach'); face(barkAv, ex, 52); barkT.innerHTML = rich(txt(t)); bark.classList.toggle('on', inPlay()); hiTarget(sel); }
function coachOff() { LY.coachOn = false; coachCb = null; bark.classList.remove('on', 'coach'); hiTarget(null); }

/* ---------- objective chip (first mission) ---------- */
function paintObj() {
  const t = TS(); const show = t.stage === 6 && t.m && inPlay() && !LY.open && !netOn();
  obj.classList.toggle('on', !!show); if (!show) return;
  const k = Math.min(5, kills() - t.m.k0), c = Math.min(1, t.m.c | 0);
  const s = tr('Lyra mission: monsters ', 'Misi Lyra: monster ') + k + '/5 · ' + tr('stage ', 'stage ') + c + '/1';
  const sp = obj.querySelector('span'); if (sp.textContent !== s) sp.textContent = s;
}
face(obj.querySelector('.lyAv'), 'happy', 22);

/* ---------- call button ---------- */
function paintCall() {
  if (!root.isConnected) return; const t = SAVE.tut;
  if (G.state !== 'boot') atlas();
  const menu = !inPlay() && G.state !== 'boot' && G.state !== 'load' && G.state !== 'cut' && UI.cur !== 'load' && !LY.open && !/^(vn|storyend)$/.test(UI.cur || '');
  const game = inPlay() && !netOn() && !LY.open && !(UI.edit);
  call.className = (menu || game) ? 'on ' + (game ? 'game' : 'menu') : '';
  if (t && !t.done && (menu || game)) call.classList.add('ping');
  /* main menu: the button sits in its own slot at the left of the bottom row, next to Status, covering nothing */
  const dock = menu && UI.cur === 'title' ? D.querySelector('#ui .dsDock') : null;
  D.documentElement.classList.toggle('lyDock', !!dock);
  if (dock) { const r = lrect(dock), first = dock.querySelector('button'), fr = first ? lrect(first) : r, sz = Math.round(Math.max(40, Math.min(56, fr.h - 2)));
    call.classList.add('dock'); call.style.width = call.style.height = sz + 'px'; call.style.left = Math.round(r.x + 2) + 'px'; call.style.top = Math.round(fr.y + (fr.h - sz) / 2) + 'px'; D.documentElement.style.setProperty('--lyds', (sz + 10) + 'px'); face(call.querySelector('.lyAv'), 'happy', sz); return; }
  call.style.left = call.style.top = call.style.width = call.style.height = '';
  face(call.querySelector('.lyAv'), 'happy', game ? 32 : 40);
}
function lrect(el) { let r = el.getBoundingClientRect(); try { if (typeof VP !== 'undefined' && VP.rot) r = { left: innerHeight - r.top - r.height, top: r.left, width: r.height, height: r.width }; } catch (e) {} return { x: r.left, y: r.top, w: r.width, h: r.height }; }
call.addEventListener('click', e => { e.stopPropagation(); sfx('ui'); lyraMenu(); });

/* ---------- waits (resolved from the game loop) ---------- */
let waitK = null;
function wait(kind, opt) { return new Promise(res => { waitK = Object.assign({ kind, res, t0: G.time, x0: hero() ? hero().x : 0, mv: 0, k0: kills(), warned: 0 }, opt || {}); coachCb = v => { if (waitK && waitK.res === res) { waitK = null; res(v); } }; }); }
function tickWait() {
  const w = waitK; if (!w || !inPlay()) return; const p = hero(); let ok = false;
  if (w.kind === 'move') { const mx = Math.abs((IN.pads[0] && IN.pads[0].mx) || 0); if (mx > .3) w.mv++; ok = w.mv > 40 || (p && Math.abs(p.x - w.x0) > 72); }
  else if (w.kind === 'press') ok = (LY.pressed[w.b] | 0) > w.t0 || (w.b2 && (LY.pressed[w.b2] | 0) > w.t0);
  else if (w.kind === 'kill') { ok = kills() > w.k0;
    if (!ok && !w.warned && G.time - w.t0 > 1500) { w.warned = 1; coach('confused', ['Can\'t find one? Monsters wait further ahead. Keep walking right!', 'Belum ketemu? Monster ada di depan. Terus jalan ke kanan!'], '#joy'); } }
  if (ok) { waitK = null; coachCb = null; sfx('ui2'); w.res(true); }
}
const keyName = c => String(c || '').replace(/^Key/, '').replace(/^Arrow/, '').replace(/Left$|Right$/, '').replace('Space', 'Space');
const keysOf = b => { try { const a = keyName(IN.A[b]), c = keyName(IN.B[b]); return a === c ? a : a + ' / ' + c; } catch (e) { return ''; } };
const tbl = b => { try { return t('tb.' + b); } catch (e) { return b.toUpperCase(); } };
const btnSel = b => `#touch .tb[data-b="${b}"]`;
function ctl(b, en, id) { const touch = UI.isTouch; return touch ? [en.replace('{B}', '**' + tbl(b) + '**'), id.replace('{B}', '**' + tbl(b) + '**')] : [en.replace('{B}', '**' + keysOf(b) + '**'), id.replace('{B}', '**' + keysOf(b) + '**')]; }

/* ---------- stage scripts ---------- */
async function say(id, list, stage) {
  showDlg(stage);
  for (const L of list) { if (id !== LY.run) return null; const v = await line(L); if (id !== LY.run) return null; if (L.ch) { hiTarget(null); return v; } }
  hiTarget(null); return true;
}
async function doWait(id, kind, opt, ex, text, sel) {
  hideDlg(); coach(ex, text, sel); const v = await wait(kind, opt); coachOff(); return id === LY.run ? v : null;
}
const S = {};
S[1] = async id => {
  const r = await say(id, [
    { e: 'happy', t: ['Hello, darling! Welcome to the world of **DRAGON-SLAYER**!', 'Halo sayanggg! Selamat datang di dunia **DRAGON-SLAYER**!'] },
    { e: 'wink', t: ['I\'m Lyra! From now on I\'ll travel with you, okay?', 'Namaku Lyra! Mulai sekarang aku akan menemanimu berpetualang, ya!'] },
    { e: 'think', t: ['A three-headed dragon casts its shadow over this land. With SAM and SYA you will explore, fight and grow stronger.', 'Dunia ini sedang dibayangi naga berkepala tiga. Bersama SAM dan SYA kamu akan menjelajah, bertarung, dan jadi makin kuat.'] },
    { e: 'shy', t: ['I\'ll guide you step by step... and I promise I won\'t nag too much.', 'Aku akan membimbingmu pelan-pelan... dan janji nggak bakal bawel kok.'] },
    { e: 'happy', t: ['Let\'s begin! Tap **NEW GAME** (or **CONTINUE**) to start your first adventure.', 'Yuk mulai! Ketuk **PERMAINAN BARU** (atau **LANJUTKAN**) untuk memulai petualangan pertamamu.'], hi: '[data-a="rbfresh"]|[data-a="play"]', ch: [[['Got it!', 'Siap!'], true, 1]] },
  ], 1);
  if (r === null) return; setStage(2); hideDlg(); hiTarget('[data-a="rbfresh"]|[data-a="play"]'); setTimeout(() => { if (!LY.open && !LY.coachOn) hiTarget(null); }, 6000);
};
S[2] = async id => {
  if (await say(id, [{ e: 'think', t: ['First, let\'s learn how to move your character!', 'Pertama, ayo kita belajar cara menggerakkan karaktermu!'] }], 2) === null) return;
  const mv = UI.isTouch ? ['Drag the **JOYSTICK** at the bottom left to walk.', 'Geser **ANALOG** di kiri bawah untuk berjalan.'] : ['Walk with **A / D** or the **arrow keys**.', 'Berjalan dengan **A / D** atau **tombol panah**.'];
  if (await doWait(id, 'move', null, 'think', mv, '#joy') === null) return;
  if (await say(id, [{ e: 'happy', t: ['Nice! You\'re a natural. Now let\'s jump.', 'Nahhh! Kamu hebat! Sekarang coba melompat.'] }], 2) === null) return;
  if (await doWait(id, 'press', { b: 'jump' }, 'happy', ctl('jump', 'Press {B} to jump.', 'Tekan {B} untuk melompat.'), btnSel('jump')) === null) return;
  if (await say(id, [{ e: 'surprised', t: ['Whoa, so high! Next is the dodge roll. It makes you untouchable for a moment.', 'Wah, tinggi sekali! Berikutnya guling menghindar. Ini bikin kamu kebal sesaat.'] }], 2) === null) return;
  if (await doWait(id, 'press', { b: 'dodge' }, 'wink', ctl('dodge', 'Press {B} to dodge.', 'Tekan {B} untuk menghindar.'), btnSel('dodge')) === null) return;
  const back = UI.isTouch ? ['The **II** button at the top pauses the game. In menus, **Back** returns to the previous screen.', 'Tombol **II** di atas untuk jeda. Di menu, tombol **Kembali** membawamu ke layar sebelumnya.'] : ['**Esc** or **Enter** pauses the game. In menus, **Esc** or **Back** returns to the previous screen.', '**Esc** atau **Enter** untuk jeda. Di menu, **Esc** atau tombol **Kembali** membawamu ke layar sebelumnya.'];
  if (await say(id, [{ e: 'think', t: back, hi: '#pauseBtn' }], 2) === null) return;
  setStage(3); return S[3](id);
};
S[3] = async id => {
  if (await say(id, [{ e: 'happy', t: ['Nahhh! You\'re great! Now let\'s try fighting!', 'Nahhh! Kamu hebat! Sekarang kita coba bertarung!'] }], 3) === null) return;
  if (await doWait(id, 'press', { b: 'atk' }, 'angry', ctl('atk', 'Press {B} to attack. Tap it again for a combo!', 'Tekan {B} untuk menyerang. Tekan berulang untuk combo!'), btnSel('atk')) === null) return;
  if (await doWait(id, 'kill', null, 'angry', ['Defeat **1 monster**! Get close and keep attacking.', 'Kalahkan **1 monster**! Dekati lalu serang terus.'], null) === null) return;
  if (await say(id, [{ e: 'surprised', t: ['Got it! One monster down!', 'Kena! Satu monster tumbang!'] }, { e: 'think', t: ['Now use a **skill**. Skills cost MP (the blue bar) and hit much harder.', 'Sekarang pakai **skill**. Skill memakai MP (bar biru) dan jauh lebih kuat.'] }], 3) === null) return;
  if (await doWait(id, 'press', { b: 'spc', b2: 'heavy' }, 'think', ctl('spc', 'Press {B} to use your special skill.', 'Tekan {B} untuk memakai skill spesial.'), btnSel('spc')) === null) return;
  const r = await say(id, [
    { e: 'think', t: UI.isTouch ? ['**' + tbl('heavy') + '** is a heavy attack, **' + tbl('ult') + '** is your ultimate when MP is full, **' + tbl('potion') + '** drinks a potion. Hold **down** on the joystick to block.', '**' + tbl('heavy') + '** = serangan berat, **' + tbl('ult') + '** = jurus pamungkas saat MP penuh, **' + tbl('potion') + '** = minum ramuan. Tahan analog ke **bawah** untuk menangkis.']
      : ['**' + keysOf('heavy') + '** heavy attack, **' + keysOf('ult') + '** ultimate, **' + keysOf('potion') + '** potion. Hold **S / Down** to block.', '**' + keysOf('heavy') + '** serangan berat, **' + keysOf('ult') + '** jurus pamungkas, **' + keysOf('potion') + '** ramuan. Tahan **S / Bawah** untuk menangkis.'] },
    { e: 'wink', t: ['Secret tip: when an enemy winds up, **dodge** first, then strike back. That\'s how heroes avoid damage~', 'Tips rahasia: saat musuh bersiap menyerang, **menghindar** dulu baru balas. Begitu cara pahlawan menghindari serangan~'] },
    { e: 'happy', t: ['That\'s the basics! Finish this stage, and I\'ll show you your bag afterwards.', 'Dasarnya sudah beres! Selesaikan stage ini, nanti aku tunjukkan tas petualanganmu.'], ch: [[['Let\'s go!', 'Ayo!'], true, 1]] },
  ], 3);
  if (r === null) return; setStage(4); hideDlg();
};
S[4] = async id => {
  const invSel = '[data-a="go:inv"]';
  const r = await say(id, [
    { e: 'happy', t: ['Good work out there! Let me show you your adventure bag: the **INVENTORY**.', 'Kerja bagus! Sekarang aku kenalkan tas petualanganmu: **INVENTORY**.'], hi: invSel },
    { e: 'think', t: ['**Equipment**: equip a sword, armor, helmet, gloves, boots, accessory and relic to raise your stats.', '**Equipment**: pasang pedang, armor, helm, sarung tangan, sepatu, aksesori, dan relik untuk menaikkan status.'] },
    { e: 'surprised', t: ['Your **weapon** decides your attack power. **Armor** adds defense and health.', '**Senjata** menentukan kekuatan serangan. **Armor** menambah pertahanan dan darah.'] },
    { e: 'love', t: ['**Pets** fight beside you and give bonuses. Hatch eggs at the Pet Egg Shop!', '**Pet** ikut bertarung bersamamu dan memberi bonus. Tetaskan telurnya di Toko Telur Pet!'] },
    { e: 'wink', t: ['**Items** like potions and materials keep you alive, and Tio the blacksmith forges materials into new gear.', '**Item** seperti ramuan dan material menjaga kamu tetap hidup, dan Tio si Pandai Besi menempa material jadi perlengkapan baru.'], hi: invSel },
  ], 4);
  if (r === null) return; setStage(5); return S[5](id);
};
S[5] = async id => {
  const r = await say(id, [
    { e: 'happy', t: ['One more thing! Here are the places you\'ll love. Most of them are buildings in the **LOBBY**: walk up and press the action button.', 'Satu lagi! Ini tempat-tempat seru. Kebanyakan ada di **LOBBY**: dekati bangunannya lalu tekan tombol aksi.'] },
    { e: 'think', t: ['**Quest**: the Quest Board has daily, weekly and hidden quests with rewards.', '**Quest**: Papan Misi berisi misi harian, mingguan, dan rahasia lengkap dengan hadiah.'] },
    { e: 'surprised', t: ['**Map**: the World Portal opens 50 maps across many regions, each with its own monsters and traps.', '**Map**: Portal Dunia membuka 50 peta di berbagai wilayah, masing-masing dengan monster dan jebakan sendiri.'] },
    { e: 'think', t: ['**Dungeon**: climb the Tower of Trials floor by floor. Higher floors, tougher fights!', '**Dungeon**: naiki Menara Ujian lantai demi lantai. Makin tinggi, makin sulit!'] },
    { e: 'angry', t: ['**Boss Raid**: giant bosses! Bring your best gear, don\'t rush in recklessly!', '**Boss Raid**: boss raksasa! Bawa perlengkapan terbaik, jangan nekat ya!'] },
    { e: 'shy', t: ['**Shop**: the Item Shop and the Dragon Store sell gear, costumes and potions.', '**Shop**: Toko Item dan Toko Naga menjual perlengkapan, kostum, dan ramuan.'] },
    { e: 'wink', t: ['**Gacha**: try your luck for rare items, even Mythic ones!', '**Gacha**: coba keberuntunganmu untuk item langka, bahkan item Mitis!'] },
    { e: 'think', t: ['**Skill upgrade**: every level gives 1 skill point. Spend it in the **Skills** menu.', '**Upgrade skill**: tiap naik level kamu dapat 1 poin skill. Pakai di menu **Skill**.'], hi: '[data-a="go:skills"]' },
    { e: 'angry', t: ['**PvP**: test yourself against other players in the PvP Arena. Show them who\'s boss!', '**PvP**: uji kemampuanmu melawan pemain lain di Arena PvP. Tunjukkan siapa yang terkuat!'] },
    { e: 'happy', t: ['Last step: your **first mission** from me! Defeat **5 monsters** and clear **1 stage**. I\'ll have a gift ready~', 'Langkah terakhir: **misi pertamamu** dariku! Kalahkan **5 monster** dan selesaikan **1 stage**. Aku siapkan hadiah~'],
      ch: [[['Open inventory', 'Buka inventory'], 'inv'], [['Accept mission!', 'Terima misi!'], 'ok', 1]] },
  ], 5);
  if (r === null) return; const t = TS(); t.m = { k0: kills(), c: 0, at: Date.now() }; setStage(6); hideDlg();
  if (r === 'inv') openInv();
};
S[7] = async id => { /* first mission complete */
  const t = TS(); if (!t.rw) { t.rw = 1; try { addGold(200); } catch (e) { SAVE.gold = (SAVE.gold | 0) + 200; } SAVE.potions = (SAVE.potions | 0) + 1; save(); }
  const r = await say(id, [
    { e: 'love', t: ['Kyaa~ First mission complete! I\'m so proud of you! A little gift: **200 gold** and **1 potion**.', 'Kyaa~ Misi pertama selesai! Aku bangga sekali! Hadiah kecil dariku: **200 gold** dan **1 ramuan**.'] },
    { e: 'wink', t: ['That\'s the whole tutorial! I\'ll stay close and pop in with tips now and then. Tap my button whenever you need me.', 'Tutorial selesai! Aku tetap di dekatmu dan sesekali memberi tips. Ketuk tombolku kapan saja kalau butuh bantuan.'], hi: '#lyCall', ch: [[['Thanks, Lyra!', 'Makasih, Lyra!'], true, 1]] },
  ], 6);
  if (r === null) return; t.m = null; setStage(7); hideDlg();
};
function openInv() { try { if (UI.cur === 'pause' || UI.S.inv) { if (G.state === 'play') return; UI.go('inv'); } } catch (e) { console.warn('[LYRA] inv', e); } }

async function runStage(n) {
  if (LY.busy) return; LY.busy = true; const id = ++LY.run;
  try { await S[n](id); } catch (e) { console.error('[LYRA] stage ' + n, e); hideDlg(); coachOff(); }
  if (id === LY.run) { LY.busy = false; hideDlg(); }
}
LY.start = n => runStage(n);

/* ---------- Lyra menu (call button) ---------- */
function tipNow() {
  const p = hero(), L = [];
  if (inPlay() && p && p.s && p.hp < p.s.maxHp * .35) L.push(['sad', (SAVE.potions | 0) > 0 ? ['Your HP is low! Drink a potion now.', 'HP-mu rendah! Minum ramuan sekarang.'] : ['Your HP is low and you\'re out of potions. Back off and dodge!', 'HP-mu rendah dan ramuan habis. Mundur dan menghindar dulu!']]);
  if ((SAVE.sp | 0) > 0) L.push(['wink', ['You have **' + SAVE.sp + ' skill point(s)**. Spend them in the Skills menu!', 'Kamu punya **' + SAVE.sp + ' poin skill**. Pakai di menu Skill!']]);
  if ((SAVE.potions | 0) === 0) L.push(['confused', ['No potions left. Buy some at the Item Shop in the Lobby.', 'Ramuanmu habis. Beli di Toko Item di Lobby.']]);
  if (isHub()) L.push(['think', ['Walk up to a building here and press the action button to use it.', 'Dekati bangunan di sini lalu tekan tombol aksi untuk memakainya.']]);
  L.push(['think', pick2([['Block just before a hit lands to parry it.', 'Tangkis tepat sebelum serangan kena untuk parry.'], ['Up + Attack launches enemies into the air. Follow up with an air combo!', 'Atas + Serang melempar musuh ke udara. Lanjutkan dengan combo udara!'], ['Tio can upgrade your weapon. A sharper blade makes every fight easier.', 'Tio bisa meng-upgrade senjatamu. Pedang lebih tajam bikin pertarungan lebih mudah.'], ['Daily quests reset every day. Claim them for free gold!', 'Misi harian direset tiap hari. Klaim untuk gold gratis!'], ['Pets level up while fighting beside you.', 'Pet naik level saat ikut bertarung bersamamu.']])]);
  return L[0];
}
function pick2(a) { return a[Math.floor(Math.random() * a.length)]; }
/* small talk: Lyra's own words, picked so the same line does not come twice in a row */
const CHAT = [
  ['love', ['Hehe~ just being next to you makes Lyra happy.', 'Hehe~ di dekatmu saja Lyra sudah senang.']],
  ['wink', ['Want to know a secret? Lyra practices her roar when nobody is looking~', 'Mau tahu rahasia? Lyra latihan mengaum kalau tidak ada yang lihat~']],
  ['shy', ['D-don\'t stare at my horns like that... it\'s embarrassing.', 'J-jangan lihat tandukku begitu... Lyra malu.']],
  ['think', ['Ice dragons stay calm in battle. Breathe first, then strike.', 'Naga es selalu tenang saat bertarung. Tarik napas dulu, baru menyerang.']],
  ['happy', ['When you win, my wings feel light. Let\'s win a lot today!', 'Kalau kamu menang, sayap Lyra terasa ringan. Ayo menang banyak hari ini!']],
  ['wink', ['If you get hurt, Lyra will put up her Dragon Shield. Promise~', 'Kalau kamu terluka, Lyra pasang Perisai Naga. Janji~']],
  ['love', ['Lyra will always follow you. Wherever you go~', 'Lyra akan selalu mengikutimu. Ke mana pun kamu pergi~']],
  ['think', ['Upgrading your sword with Tio is the fastest way to get stronger.', 'Upgrade pedang di Tio itu cara tercepat jadi lebih kuat.']],
  ['sleepy', ['Hoaam... adventuring is fun, but don\'t forget to rest too, okay?', 'Hoaam... berpetualang memang seru, tapi jangan lupa istirahat juga, ya?']],
  ['angry', ['Hmph! If a monster bullies you, Lyra will freeze it solid!', 'Hmph! Kalau ada monster yang jahat padamu, Lyra bekukan dia!']],
];
let chatLast = -1;
function chatLine() { const h = new Date().getHours();
  if (chatLast === -1 && (h >= 23 || h < 5)) { chatLast = -2; return ['sleepy', ['It\'s late, darling... one more stage and then sleep, okay?', 'Sudah malam, sayang... satu stage lagi lalu tidur, ya?']]; }
  let i = Math.floor(Math.random() * CHAT.length); if (i === chatLast) i = (i + 1) % CHAT.length; chatLast = i; return CHAT[i]; }
function skillsText() { const C = W.LYRAC, ok = C && C.abilitiesOk && C.abilitiesOk(), off = SAVE.set.lyComp === 0;
  const st = off ? tr('Lyra is resting now.', 'Lyra sedang istirahat.') : ok ? tr('Ready in this stage.', 'Siap di stage ini.') : tr('They work in normal stages; not in PvP, Boss Raid or online multiplayer.', 'Aktif di stage biasa; tidak di PvP, Boss Raid, atau multipemain online.');
  return ['**Dragon Blessing**: +8% attack for 8 s (every 40 s). **Frost Crystal**: an ice shard on the enemy you are fighting, small damage and slow (every 12 s). **Dragon Shield**: 1.5 s of protection when your HP drops below 30% (every 50 s). **Azure Wings**: Lyra flies to keep up with you. ' + st,
    '**Berkah Naga**: serangan +8% selama 8 detik (tiap 40 detik). **Kristal Es**: pecahan es ke musuh yang kamu lawan, damage kecil dan memperlambat (tiap 12 detik). **Perisai Naga**: perlindungan 1,5 detik saat HP di bawah 30% (tiap 50 detik). **Sayap Azure**: Lyra terbang mengejarmu. ' + st]; }
async function lyraMenu() {
  if (LY.busy) { /* tutorial is running: bring the current hint back */ if (LY.coachOn) bark.classList.add('on'); return; }
  LY.busy = true; const id = ++LY.run, t = TS();
  try {
    const ch = [[['Chat', 'Ngobrol'], 'chat', 1], [['Give me a tip', 'Minta tips'], 'tip'], [['Your powers', 'Kemampuan Lyra'], 'skills'], [['More', 'Lainnya'], 'more'], [['Close', 'Tutup'], 'x']];
    const v = await say(id, [{ e: 'happy', t: ['Yes, darling? Need help with something?', 'Iya sayang? Butuh bantuan apa?'], ch }], 0);
    if (v === 'chat') { const [e, tt] = chatLine(); try { if (W.LYRAC) LYRAC.emote(({ love: 'happy', happy: 'laugh', wink: 'smile', shy: 'shy', sleepy: 'sleepy', angry: 'pout', think: 'normal' })[e], 3000); } catch (x) {} await say(id, [{ e, t: tt }], 0); }
    else if (v === 'tip') { const [e, tt] = tipNow(); await say(id, [{ e, t: tt }], 0); }
    else if (v === 'skills') { const comp = SAVE.set.lyComp !== 0;
      const r = await say(id, [{ e: 'wink', t: skillsText(), ch: [[comp ? ['Rest for now', 'Istirahat dulu'] : ['Come with me!', 'Ikut aku!'], 'comp'], [['OK', 'Oke'], 'x', 1]] }], 0);
      if (r === 'comp') { SAVE.set.lyComp = comp ? 0 : 1; save(); await say(id, [comp ? { e: 'sad', t: ['Okay... Lyra will rest. Call me back anytime~', 'Oke... Lyra istirahat dulu. Panggil Lyra lagi kapan saja~'] } : { e: 'love', t: ['Yay! Lyra is coming with you~', 'Asyik! Lyra ikut kamu~'] }], 0); } }
    else if (v === 'more') { const ch2 = []; if (!t.done) ch2.push([['Continue tutorial', 'Lanjutkan tutorial'], 'cont']);
      ch2.push([['Replay tutorial', 'Ulang tutorial'], 'replay'], [SAVE.set.lyra === 0 ? ['Chat with me again', 'Boleh ngobrol lagi'] : ['Fewer pop-ups', 'Jangan sering muncul'], 'mute'], [['Back', 'Kembali'], 'x', 1]);
      const v2 = await say(id, [{ e: 'think', t: ['What else can Lyra do for you?', 'Ada lagi yang bisa Lyra bantu?'], ch: ch2 }], 0);
      if (v2 === 'cont') { await say(id, [{ e: 'think', t: contHint(t) }], 0); }
      else if (v2 === 'replay') { const r = await say(id, [{ e: 'surprised', t: ['Start the tutorial again from the beginning?', 'Mulai tutorial lagi dari awal?'], ch: [[['Yes!', 'Ya!'], 'y', 1], [['Not now', 'Nanti saja'], 'n']] }], 0); if (r === 'y') { replay(); return; } }
      else if (v2 === 'mute') { SAVE.set.lyra = SAVE.set.lyra === 0 ? 1 : 0; save(); await say(id, [SAVE.set.lyra ? { e: 'love', t: ['Yay! I\'ll keep you company again~', 'Asyik! Aku temani lagi ya~'] } : { e: 'sad', t: ['Okay... I\'ll stay quiet unless something important happens.', 'Oke... aku diam dulu, kecuali ada hal penting.'] }], 0); } }
  } finally { if (id === LY.run) { LY.busy = false; hideDlg(); } }
}
function contHint(t) {
  const s = t.stage | 0;
  if (s <= 1) return ['Go back to the title screen and I\'ll start from the welcome.', 'Kembali ke layar judul, nanti aku mulai dari sambutan.'];
  if (s <= 3) return ['Start any stage with monsters and I\'ll continue the lesson there.', 'Masuk ke stage mana saja yang ada monsternya, nanti aku lanjutkan pelajarannya di sana.'];
  if (s <= 5) return ['Open the map or finish a stage and I\'ll show you the inventory and features.', 'Buka peta atau selesaikan stage, nanti aku tunjukkan inventory dan fitur game.'];
  return ['First mission: defeat 5 monsters and clear 1 stage. You can do it!', 'Misi pertama: kalahkan 5 monster dan selesaikan 1 stage. Kamu pasti bisa!'];
}
function replay() {
  LY.abort(); const old = TS(); SAVE.tut = { v: 1, done: 0, stage: 1, skip: 0, legacy: old.legacy | 0, hello: 1, rw: old.rw | 0, replays: (old.replays | 0) + 1, at: Date.now() }; save();
  try { if (G.state === 'play' || G.state === 'pause') { setStage(2); if (G.state === 'pause') UI.act('resume'); return; } if (UI.cur !== 'title') { UI.ret = []; UI.show('title'); } } catch (e) {}
  titleSeen = performance.now() - 1500; paintCall();
}
LY.replay = replay;
LY.bark = (ex, t) => barkSay(ex, t, 1);

/* ---------- director: decides when a stage may start ---------- */
let titleSeen = 0, playTicks = 0, lvlRef = null, cloudWait = 0;
const blockers = ['#dsac', '#dsAsk', '#fsgate', '#rotate', '#scan', '#vn', '#bootx', '#pvpchal', '.m7ask', '.m7open', '#supZoomOv'];
function blocked() {
  for (const s of blockers) { const el = D.querySelector(s); if (!el) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) continue; const r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2) return true; }
  try { if (UI.rotBlock && UI.rotBlock()) return true; } catch (e) {} return !!UI.edit;
}
function cloudSettled() { try { if (typeof CLOUD === 'undefined') return true; if (CLOUD.st === 'loading' || (CLOUD.user && !CLOUD.ready && !CLOUD.conflict && navigator.onLine)) { cloudWait += 600; return cloudWait > 9000; } } catch (e) {} return true; }
const MENU = { win: 1, map: 1, stages: 1, title: 1, pause: 1, inv: 0 };
function director() {
  if (G.state === 'boot' || G.state === 'load' || !UI.cur || UI.cur === 'load') return;
  const t = TS(); paintCall(); paintObj();
  if (netOn() || LY.busy || LY.open) return;
  if (t.done) {
    if (!t.hello && UI.cur === 'title' && performance.now() - titleSeen > 2500 && !blocked()) { t.hello = 1; save(); barkSay('wink', ['Hi! I\'m **Lyra**, your new guide. Tap my button (bottom left) whenever you need help~', 'Hai! Aku **Lyra**, pemandu barumu. Ketuk tombolku (kiri bawah) kapan saja kalau butuh bantuan~'], 1, 6500); }
    return;
  }
  const s = t.stage | 0;
  if (s <= 1) { if (UI.cur === 'title' && performance.now() - titleSeen > 1400 && !blocked() && cloudSettled()) { runStage(1); } return; }
  if (s === 2 || s === 3) { if (isCombat() && UI.cur === 'hud' && playTicks > 75 && !blocked()) runStage(s); return; }
  if (s === 4 || s === 5) { const menuOk = MENU[UI.cur] && !inPlay() && !blocked(); const hubOk = inPlay() && isHub() && playTicks > 75 && UI.cur === 'hud'; if (menuOk || hubOk) runStage(s); return; }
  if (s === 6 && t.m) { if (kills() - t.m.k0 >= 5 && (t.m.c | 0) >= 1 && ((MENU[UI.cur] && !inPlay()) || (inPlay() && UI.cur === 'hud')) && !blocked()) runStage(7); }
}
setInterval(() => { try { director(); } catch (e) { console.warn('[LYRA] director', e); } }, 600);

/* ---------- companion: dynamic barks ---------- */
let lastIn = 0, idleSaid = -1e9, lowSaid = -1e9, lvlSeen = 0, bossSeen = new WeakSet(), bannerSeen = null, overSaid = 0, lvlTip = null;
const chatty = () => { const t = SAVE.tut; return t && (t.done || (t.stage | 0) >= 4) && !netOn() && !LY.open && !LY.coachOn; };
function companion() {
  if (!inPlay()) return; const p = hero(); if (!p) return; const quiet = SAVE.set.lyra === 0;
  if (Math.abs((IN.pads[0] && IN.pads[0].mx) || 0) > .2) lastIn = G.time;
  const up = lvlSeen && SAVE.lvl > lvlSeen; lvlSeen = SAVE.lvl;
  if (!chatty()) return;
  /* level up */
  if (up && W.LYRAC) { barkSay('love', LYRAC.line('levelup'), 1); return; }
  if (up) { barkSay('wink', (SAVE.sp | 0) > 0 ? ['Level ' + SAVE.lvl + '! Don\'t forget your new skill point~', 'Level ' + SAVE.lvl + '! Jangan lupa pakai poin skill barumu~'] : ['Level ' + SAVE.lvl + '! You\'re getting stronger!', 'Level ' + SAVE.lvl + '! Kamu makin kuat!'], 1); return; }
  /* boss: warning on its banner, congratulations when it falls */
  const b = G.banner; if (b && b.kind === 'boss' && bannerSeen !== b) { bannerSeen = b; if (!quiet) barkSay('surprised', ['Careful! A boss! Watch its moves and dodge the big attacks.', 'Awas, boss datang! Perhatikan polanya dan hindari serangan besarnya.'], 1); return; }
  if ((G.time & 15) === 0) for (const e of G.enemies) { const c = e.c || {}; if ((c.boss || c.dragon) && e.st === 'dead' && !bossSeen.has(e)) { bossSeen.add(e); barkSay('love', W.LYRAC ? LYRAC.line('boss') : ['You beat the boss! That was amazing!', 'Boss-nya kalah! Kamu luar biasa!'], 1); return; } }
  if (quiet) return;
  /* low HP */
  if (p.alive && p.s && p.hp < p.s.maxHp * .22 && G.time - lowSaid > 5400) { lowSaid = G.time; barkSay('sad', (SAVE.potions | 0) > 0 ? ['HP is low! Drink a potion (**' + (UI.isTouch ? tbl('potion') : keysOf('potion')) + '**)!', 'HP rendah! Minum ramuan (**' + (UI.isTouch ? tbl('potion') : keysOf('potion')) + '**)!'] : ['HP is low and no potions! Dodge and back off!', 'HP rendah dan ramuan habis! Menghindar dan mundur dulu!'], 1); return; }
  /* idle */
  if (G.time - lastIn > 1500 && G.time - idleSaid > 10800 && !isHub()) { idleSaid = G.time; barkSay('sleepy', W.LYRAC ? LYRAC.line('idle') : ['Hoaam... still there? Let\'s keep going!', 'Hoaam... masih di sana? Ayo lanjut jalan!']); return; }
  /* one tip per level: danger first, then the player's situation */
  if (lvlTip !== G.lvl && playTicks > 240) { lvlTip = G.lvl; const L = G.lvl;
    if (L.traps && L.traps.length && !isHub()) { barkSay('angry', ['Danger zone! This area is full of traps. Watch your step.', 'Area berbahaya! Tempat ini penuh jebakan. Hati-hati melangkah.']); return; }
    if ((SAVE.sp | 0) > 0) { barkSay('think', ['Psst... you have unused skill points. Check the Skills menu!', 'Psst... ada poin skill yang belum dipakai. Cek menu Skill!']); return; }
    if ((SAVE.potions | 0) === 0) { barkSay('confused', ['No potions? Buy some at the Item Shop before tough fights.', 'Ramuan habis? Beli di Toko Item sebelum pertarungan berat.']); return; }
  }
}

/* ---------- hooks into the game ---------- */
{ const tk0 = W.tick; W.tick = function () {
  if (LY.modal && G.state === 'play' && !netOn()) return; /* dialog open: the world waits */
  tk0.apply(this, arguments);
  try {
    if (G.lvl !== lvlRef) { lvlRef = G.lvl; playTicks = 0; lastIn = G.time; }
    if (G.state === 'play') playTicks++;
    tickWait(); companion();
    if (LY.coachOn) { const on = inPlay(); if (bark.classList.contains('on') !== on) bark.classList.toggle('on', on); }
    if ((G.time & 31) === 0) paintObj();
  } catch (e) { console.warn('[LYRA] tick', e); }
}; }
{ const p0 = IN.press; IN.press = function (pad, b) { if (pad === 0 && typeof G !== 'undefined') { LY.pressed[b] = G.time + 1; lastIn = G.time; } return p0.apply(this, arguments); }; }
{ const f0 = W.finishLevel; if (typeof f0 === 'function') W.finishLevel = function () { try { const t = TS(); if (t.stage === 6 && t.m && mode() !== 'duel' && !netOn()) { t.m.c = (t.m.c | 0) + 1; } } catch (e) {} return f0.apply(this, arguments); }; }
{ const sh0 = UI.show; UI.show = function (n) {
  const r = sh0.apply(this, arguments);
  try { if (n === 'title') titleSeen = performance.now(); if (n !== 'hud' && LY.coachOn) bark.classList.remove('on');
    if (n === 'over' && chatty() && SAVE.set.lyra !== 0 && performance.now() - overSaid > 90000) { overSaid = performance.now(); setTimeout(() => barkSay('sad', W.LYRAC ? LYRAC.line('defeat') : pick2([['Don\'t give up! Dodge the big attacks and try again.', 'Jangan menyerah! Hindari serangan besarnya dan coba lagi.'], ['Too tough? Upgrade your weapon with Tio, then come back!', 'Terlalu sulit? Upgrade senjatamu di Tio, lalu kembali lagi!']]), 1), 600); }
    paintCall(); requestAnimationFrame(paintCall); } catch (e) {}
  return r; }; }
/* settings: tutorial replay and companion toggle */
if (typeof UIX !== 'undefined') {
  UIX.lyrareplay = function () { replay(); };
  UIX.lyratog = function () { SAVE.set.lyra = SAVE.set.lyra === 0 ? 1 : 0; save(); try { this.show('settings'); } catch (e) {} };
  UIX.lyracomp = function () { SAVE.set.lyComp = SAVE.set.lyComp === 0 ? 1 : 0; save(); try { this.show('settings'); } catch (e) {} };
  UIX.lyrafx = function (v) { SAVE.set.lyFx = v === 'auto' ? undefined : +v; if (v === 'auto') delete SAVE.set.lyFx; save(); try { this.show('settings'); } catch (e) {} };
}
{ const se0 = UI.S.settings; if (se0) UI.S.settings = function () {
  let h = se0.apply(this, arguments);
  try { const on = SAVE.set.lyra !== 0, t = SAVE.tut || {};
    const st = t.done ? (t.skip ? tr('skipped', 'dilewati') : tr('finished', 'selesai')) : tr('step ', 'tahap ') + Math.min(6, Math.max(1, t.stage | 0)) + '/6';
    const row = `<h3>Lyra</h3><div class="row lyset"><span class="lb">${escH(tr('Tutorial', 'Tutorial'))} · ${escH(st)}</span><button data-a="lyrareplay">${escH(tr('Replay tutorial', 'Ulang tutorial'))}</button></div>`
      + `<div class="row lyset"><span class="lb">${escH(tr('Companion tips', 'Tips pendamping'))}</span><button class="seg ${on ? 'on' : ''}" data-a="lyratog">${escH(on ? tr('On', 'Aktif') : tr('Off', 'Mati'))}</button></div>`
      + `<div class="row lyset"><span class="lb">${escH(tr('Lyra in battle', 'Lyra ikut bertualang'))}</span><button class="seg ${SAVE.set.lyComp !== 0 ? 'on' : ''}" data-a="lyracomp">${escH(SAVE.set.lyComp !== 0 ? tr('Following', 'Ikut') : tr('Resting', 'Istirahat'))}</button></div>`
      + `<div class="row lyset"><span class="lb">${escH(tr('Lyra effects', 'Efek Lyra'))}</span>${[['auto', tr('Auto', 'Otomatis')], ['2', tr('High', 'Tinggi')], ['1', tr('Low', 'Rendah')], ['0', tr('Off', 'Mati')]].map(([v, l]) => `<button class="seg ${(SAVE.set.lyFx == null ? 'auto' : String(SAVE.set.lyFx)) === v ? 'on' : ''}" data-a="lyrafx:${v}">${escH(l)}</button>`).join('')}</div>`;
    const re = /(<div class="row end">)(?![\s\S]*<div class="row end">)/; h = re.test(h) ? h.replace(re, row + '$1') : h + row; } catch (e) {}
  return h; }; }
addEventListener('resize', () => { if (hiSel) placeHi(); });
function mount() { if (!root.isConnected) D.body.appendChild(root); paintCall(); }
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mount); else mount();
})();
