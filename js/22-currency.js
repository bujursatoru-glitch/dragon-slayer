/* =====================================================================
   DS CURRENCY | premium currency icons and balance bar
   Four currencies, all mapped to balances that already exist:
     Gold Coin       SAVE.gold              ordinary trade: shops, forge, eggs
     Dragon Crystal  M7 wallet .shards      Shard Exchange (premium items)
     Ancient Token   M7 wallet .tix.myth    Mythic Summon pulls
     Premium Gem     M7 wallet .dia         top-up, Dragon Store, gacha
   This file only READS balances. It never writes SAVE.gold or the wallet.
   ===================================================================== */
(function () {
'use strict';
if (typeof UI === 'undefined' || typeof SAVE === 'undefined') return;
const D = document, W = window;
const ID = () => typeof LANG !== 'undefined' && LANG === 'id';
const tr = (en, id) => ID() ? id : en;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const lowFx = () => { try { return (SAVE.set.q | 0) === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/* ---------- icons (SVG, drawn once, cached as data URLs) ---------- */
const SVG = {
gold: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7c9"/><stop offset=".33" stop-color="#f6c844"/><stop offset=".7" stop-color="#c3851a"/><stop offset="1" stop-color="#6e4207"/></linearGradient><linearGradient id="b" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe27c"/><stop offset=".55" stop-color="#dc9f22"/><stop offset="1" stop-color="#93600c"/></linearGradient><radialGradient id="h" cx=".3" cy=".24" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<circle cx="32" cy="32" r="30" fill="url(#a)" stroke="#3f2503" stroke-width="2"/><circle cx="32" cy="32" r="25" fill="url(#b)" stroke="#7d4d08" stroke-width="1.6"/>
<circle cx="32" cy="32" r="22" fill="none" stroke="#fff0b0" stroke-opacity=".6" stroke-width="1.1" stroke-dasharray="1.4 2.3"/>
<g fill="#8a560a" opacity=".55"><path d="M29 31c-5-7-12-8-17-4l4 1-3 4h5l-2 4c5-2 9-3 13-2z"/><path d="M35 31c5-7 12-8 17-4l-4 1 3 4h-5l2 4c-5-2-9-3-13-2z"/><path d="M32 11l3.4 6-3.4-1.6-3.4 1.6z"/><path d="M28.5 46c2 3 5 3 7 0l-1.6 5h-3.8z"/></g>
<text x="32" y="39.6" text-anchor="middle" font-family="Georgia,'Noto Serif',serif" font-weight="700" font-size="18" fill="#fff4c2" opacity=".9">DS</text><text x="32.9" y="40.5" text-anchor="middle" font-family="Georgia,'Noto Serif',serif" font-weight="700" font-size="18" fill="#5c3604">DS</text>
<ellipse cx="22" cy="17" rx="13" ry="8" fill="url(#h)" transform="rotate(-28 22 17)"/><path d="M48 12l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff"/></svg>`,
crystal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#6fd6ff" stop-opacity=".55"/><stop offset="1" stop-color="#2a6cff" stop-opacity="0"/></radialGradient><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0fdff"/><stop offset=".45" stop-color="#7fdcff"/><stop offset="1" stop-color="#2a74e0"/></linearGradient><linearGradient id="r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ee6ff"/><stop offset=".5" stop-color="#2f86ea"/><stop offset="1" stop-color="#11307e"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8eeff"/><stop offset="1" stop-color="#1d4fb0"/></linearGradient></defs>
<circle cx="32" cy="34" r="30" fill="url(#g)"/><path d="M8 42l9-22 8 15-5 13z" fill="url(#w)" stroke="#0d2a6a" stroke-width="1.4" stroke-linejoin="round"/><path d="M56 42l-9-22-8 15 5 13z" fill="url(#w)" stroke="#0d2a6a" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M32 3l-11 17 2 30 9 11z" fill="url(#l)"/><path d="M32 3l11 17-2 30-9 11z" fill="url(#r)"/><path d="M32 3l-11 17 11 5 11-5z" fill="#f4feff" opacity=".85"/><path d="M32 3l-11 17 2 30 9 11 9-11 2-30z" fill="none" stroke="#0d2a6a" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M23.5 37c3-5.5 14-5.5 17 0-3 5.5-14 5.5-17 0z" fill="#ffd24a" stroke="#7a3a00" stroke-width="1"/><path d="M32 31.6c1.4 1.8 1.4 9 0 10.8-1.4-1.8-1.4-9 0-10.8z" fill="#2a0a00"/><circle cx="29" cy="35.6" r="1" fill="#fff"/><path d="M26 22l2 22" stroke="#fff" stroke-width="1.2" opacity=".7"/><path d="M13 13l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#fff"/></svg>`,
token: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0c56a"/><stop offset=".5" stop-color="#9a6416"/><stop offset="1" stop-color="#3e2205"/></linearGradient><radialGradient id="e" cx=".45" cy=".4" r=".65"><stop offset="0" stop-color="#c8262f"/><stop offset=".6" stop-color="#6a0b10"/><stop offset="1" stop-color="#2a0305"/></radialGradient><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#b07a1e"/></linearGradient></defs>
<path d="M32 1l4 3.4 5-1.6 2.6 4.6 5.2.6.8 5.2 4.6 2.6-1.6 5L63 32l-3.4 4 1.6 5-4.6 2.6-.6 5.2-5.2.8-2.6 4.6-5-1.6L32 63l-4-3.4-5 1.6-2.6-4.6-5.2-.6-.8-5.2-4.6-2.6 1.6-5L1 32l3.4-4-1.6-5 4.6-2.6.6-5.2 5.2-.8 2.6-4.6 5 1.6z" fill="url(#a)" stroke="#2a1603" stroke-width="1.6"/>
<circle cx="32" cy="32" r="23" fill="url(#e)" stroke="#e2b04e" stroke-width="2"/><circle cx="32" cy="32" r="19.5" fill="none" stroke="#e2b04e" stroke-opacity=".55" stroke-width=".9" stroke-dasharray="1 3"/>
<g fill="none" stroke="url(#d)" stroke-width="3.2" stroke-linecap="round"><path d="M28 44c-3-5-6-9-9-17"/><path d="M32 43V20"/><path d="M36 44c3-5 6-9 9-17"/></g>
<g fill="url(#d)" stroke="#5a3207" stroke-width=".8"><path d="M14.5 25.5l5.5-3.5 2 4-4 1.6z"/><path d="M28.6 18.6l3.4-5 3.4 5-3.4 1.4z"/><path d="M49.5 25.5l-5.5-3.5-2 4 4 1.6z"/><path d="M24 48c2-6 14-6 16 0-4 3-12 3-16 0z"/></g>
<g fill="#ff4a3a"><circle cx="18.4" cy="24.8" r=".9"/><circle cx="32" cy="16.4" r=".9"/><circle cx="45.6" cy="24.8" r=".9"/></g><ellipse cx="22" cy="15" rx="11" ry="5" fill="#fff" opacity=".22" transform="rotate(-30 22 15)"/></svg>`,
gem: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9b8ff"/><stop offset=".5" stop-color="#8a45f5"/><stop offset="1" stop-color="#3d138f"/></linearGradient><linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8e4ff"/><stop offset=".5" stop-color="#4a7cff"/><stop offset="1" stop-color="#1f2c9e"/></linearGradient><radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b98cff" stop-opacity=".5"/><stop offset="1" stop-color="#6a4cff" stop-opacity="0"/></radialGradient></defs>
<circle cx="32" cy="34" r="30" fill="url(#g)"/><path d="M24 11h16l9 11-17 34-17-34z" fill="#2a0f63"/>
<path d="M24 11h16l-4 11h-8z" fill="#f1e6ff"/><path d="M15 22l9-11 4 11z" fill="url(#p)"/><path d="M49 22l-9-11-4 11z" fill="url(#b)"/>
<path d="M15 22h13l4 34z" fill="url(#p)"/><path d="M28 22h8l-4 34z" fill="#c9a8ff"/><path d="M36 22h13L32 56z" fill="url(#b)"/>
<path d="M24 11h16l9 11-17 34-17-34z" fill="none" stroke="#1b0a45" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 22h34" stroke="#1b0a45" stroke-width="1.1"/><path d="M27 14l-3 6" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
<path d="M51 6l1.3 3.2 3.2 1.3-3.2 1.3L51 15l-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#fff"/></svg>`
};
const URL_ = {}; for (const k in SVG) URL_[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG[k].replace(/\n/g, ''));
const CUR = W.DSCUR = { icon: k => URL_[k], svg: SVG };

/* every DOM coin icon in the game (shop prices, rewards, title bar) now uses the new Gold Coin */
try { if (typeof ICU !== 'undefined') ICU.coin = URL_.gold; } catch (e) {}

/* ---------- balances (read only) ---------- */
const wal = () => { try { return W.M7 && M7.wallet ? M7.wallet() : null; } catch (e) { return null; } };
const DEF = [
  { k: 'gold', cls: 'gd', n: ['Gold', 'Gold'], v: () => SAVE.gold | 0,
    d: ['Everyday money: Item Shop, Tio\'s forge, pet eggs and upgrades. Earned from monsters, chests and quests.', 'Uang harian: Toko Item, tempa Tio, telur pet, dan upgrade. Didapat dari monster, peti, dan misi.'],
    act: ['Gold Shop', 'Toko Gold'], a: 'm7shop:gold' },
  { k: 'crystal', cls: 'cy', n: ['Dragon Crystal', 'Kristal Naga'], v: () => { const w = wal(); return w ? w.shards | 0 : 0; },
    d: ['Premium trade: gacha duplicates turn into Dragon Crystals (Dragon Shards). Trade them for premium gear in the Shard Exchange.', 'Transaksi premium: duplikat gacha berubah jadi Kristal Naga (Shard Naga). Tukar dengan perlengkapan premium di Tukar Shard.'],
    act: ['Shard Exchange', 'Tukar Shard'], a: 'm7shop:shards' },
  { k: 'token', cls: 'tk', n: ['Ancient Token', 'Token Kuno'], v: () => { const w = wal(); return w && w.tix ? w.tix.myth | 0 : 0; },
    d: ['Special feature: each Ancient Token (Mythic Ticket) is one pull on the Mythic Summon of the three-headed dragon.', 'Fitur khusus: tiap Token Kuno (Tiket Mitis) = satu tarikan Gacha Mitis naga berkepala tiga.'],
    act: ['Mythic Summon', 'Gacha Mitis'], a: 'm7gacha:myth' },
  { k: 'gem', cls: 'gm', n: ['Premium Gem', 'Permata'], v: () => { const w = wal(); return w ? w.dia | 0 : 0; },
    d: ['Premium currency (Diamonds): gacha pulls, Dragon Store items and bundles. Top up is confirmed by the admin, never by the game itself.', 'Mata uang premium (Diamond): gacha, item Toko Naga, dan paket. Top up dikonfirmasi admin, bukan oleh game.'],
    act: ['Top up', 'Top up'], a: 'm7topup', plus: 1 },
];
const fmtN = n => { n = Math.max(0, n | 0); if (n >= 1e7) return (n / 1e6).toLocaleString(tr('en-US', 'id-ID'), { maximumFractionDigits: 1 }) + tr('M', ' jt'); return n.toLocaleString(tr('en-US', 'id-ID')); };
const has = a => { try { const k = String(a).split(':')[0]; return !!(typeof UIX !== 'undefined' && UIX[k]); } catch (e) { return false; } };

/* ---------- title balance bar ---------- */
let last = null, lastSave = null;
function chip(c) { const v = c.v();
  return `<button type="button" class="dsc ${c.cls}" data-dsc="${c.k}" aria-label="${esc(tr(...c.n))} ${v}"><span class="dci"><img src="${URL_[c.k]}" alt=""></span><b data-dscv="${c.k}">${fmtN(v)}</b>${c.plus && has(c.a) ? `<i class="dpl" data-dscp="${c.k}" aria-label="${esc(tr(...c.act))}">+</i>` : ''}</button>`; }
function enhance() {
  const cur = D.querySelector('#ui .dsCur'); if (!cur || cur.dataset.dsc) return paint();
  cur.dataset.dsc = '1'; cur.classList.add('dscBar'); cur.innerHTML = DEF.map(chip).join('');
  try { const sk = D.querySelector('#ui .dsD[data-a="go:skills"]'); if (sk && (SAVE.sp | 0) > 0 && !sk.querySelector('.dscB')) sk.insertAdjacentHTML('beforeend', `<i class="dscB">${SAVE.sp | 0}</i>`); } catch (e) {}
  paint();
}
function paint() {
  if (lastSave !== SAVE) { lastSave = SAVE; last = null; }               /* a cloud save was installed: no fake "+N" */
  const now = {}; for (const c of DEF) now[c.k] = c.v();
  for (const c of DEF) { const el = D.querySelector(`#ui [data-dscv="${c.k}"]`); if (!el) continue;
    const prev = last ? last[c.k] : now[c.k];
    if (last && now[c.k] > prev) gain(el.closest('.dsc'), el, prev, now[c.k]); else el.textContent = fmtN(now[c.k]); }
  if (D.querySelector('#ui [data-dscv]')) last = now;
}
CUR.paint = paint;
function gain(chipEl, numEl, a, b) {
  if (!chipEl) return; const d = b - a;
  if (lowFx()) { numEl.textContent = fmtN(b); return; }
  chipEl.classList.remove('gain'); void chipEl.offsetWidth; chipEl.classList.add('gain');
  const t0 = performance.now(), dur = 700; const stp = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); numEl.textContent = fmtN(Math.round(a + d * e)); if (k < 1) requestAnimationFrame(stp); }; requestAnimationFrame(stp);
  const f = D.createElement('span'); f.className = 'dscF'; f.textContent = '+' + fmtN(d); chipEl.appendChild(f);
  for (let i = 0; i < 5; i++) { const s = D.createElement('i'); s.className = 'dscS'; s.style.setProperty('--a', (i * 72 + 18) + 'deg'); chipEl.appendChild(s); }
  setTimeout(() => { chipEl.classList.remove('gain'); chipEl.querySelectorAll('.dscF,.dscS').forEach(x => x.remove()); }, 1100);
  ding();
}
function ding() { if (SAVE.set.coinSnd === 0) return; try { const A = AU.ctx; if (!A || A.state !== 'running') return; const v = (AU.sv == null ? .8 : AU.sv) * .16; if (v <= 0) return; const t = A.currentTime;
  for (const [f, dt] of [[1318.5, 0], [1975.5, .07]]) { const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(v, t + dt + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dt + .35); o.connect(g); g.connect(A.destination); o.start(t + dt); o.stop(t + dt + .4); } } catch (e) {} }

/* ---------- wallet popover ---------- */
let pop = null;
function openWallet(focus) {
  closeWallet(); pop = D.createElement('div'); pop.id = 'dscPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', tr('Wallet', 'Dompet'));
  const rows = DEF.map(c => `<div class="dr ${c.cls}${c.k === focus ? ' on' : ''}"><span class="dci"><img src="${URL_[c.k]}" alt=""></span><div class="dtx"><b>${esc(tr(...c.n))}<em>${fmtN(c.v())}</em></b><small>${esc(tr(...c.d))}</small></div>${has(c.a) ? `<button type="button" data-dscgo="${c.a}">${esc(tr(...c.act))}</button>` : ''}</div>`).join('');
  const extra = `<div class="dr sm"><span class="dci"><img src="${typeof IC === 'function' ? IC('potion') : ''}" alt=""></span><div class="dtx"><b>${esc(tr('Potions', 'Ramuan'))}<em>${SAVE.potions | 0}</em></b></div><span class="dci"><img src="${typeof IC === 'function' ? IC('star') : ''}" alt=""></span><div class="dtx"><b>${esc(tr('Skill points', 'Poin skill'))}<em>${SAVE.sp | 0}</em></b></div></div>`;
  pop.innerHTML = `<div class="din"><div class="hd"><b>${esc(tr('Wallet', 'Dompet'))}</b><label><input type="checkbox" data-dscsnd ${SAVE.set.coinSnd === 0 ? '' : 'checked'}> ${esc(tr('Coin sound', 'Suara koin'))}</label><button type="button" class="x" aria-label="close">&times;</button></div>${rows}${extra}<p class="dnt">${esc(tr('Balances are only shown here. Nothing on this panel changes them.', 'Saldo hanya ditampilkan di sini. Panel ini tidak mengubah saldo apa pun.'))}</p></div>`;
  D.body.appendChild(pop);
  pop.addEventListener('click', e => { const go = e.target.closest('[data-dscgo]'); if (go) { const a = go.dataset.dscgo; closeWallet(); try { UI.act(a); } catch (x) {} return; }
    if (e.target.closest('.x') || e.target === pop) closeWallet(); });
  pop.querySelector('[data-dscsnd]').addEventListener('change', e => { SAVE.set.coinSnd = e.target.checked ? 1 : 0; try { saveGame(); } catch (x) {} });
}
function closeWallet() { if (pop) { pop.remove(); pop = null; } }
CUR.open = openWallet;
D.addEventListener('click', e => {
  const p = e.target.closest('[data-dscp]'); if (p) { e.stopPropagation(); const c = DEF.find(x => x.k === p.dataset.dscp); try { AU.sfx('ui'); UI.act(c.a); } catch (x) {} return; }
  const c = e.target.closest('[data-dsc]'); if (c) { e.stopPropagation(); try { AU.sfx('ui'); } catch (x) {} openWallet(c.dataset.dsc); }
}, true);

/* ---------- hooks ---------- */
{ const sh0 = UI.show; UI.show = function (n) { const r = sh0.apply(this, arguments); try { closeWallet(); if (n === 'title') enhance(); } catch (e) { console.warn('[DSCUR]', e); } return r; }; }
function hookM7() { if (!W.M7 || !M7.refresh || M7._dsc) return; M7._dsc = 1;
  for (const k of ['refresh', 'paintChips']) { const f0 = M7[k]; if (typeof f0 !== 'function') continue; M7[k] = function () { const r = f0.apply(this, arguments); try { paint(); } catch (e) {} return r; }; } }
hookM7(); setTimeout(hookM7, 3000);
})();
