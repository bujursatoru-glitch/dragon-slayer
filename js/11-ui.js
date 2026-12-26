/* =====================================================================
   DRAGON-SLAYER | UI 3.0
   A presentation layer only. It wraps the existing screens the same way the
   earlier updates do: the old screen is rendered first, then re-laid out.
   No save, account, Firebase, network or gameplay code is changed, and every
   button keeps its original data-a action.
   ===================================================================== */
(function () {
'use strict';
if (typeof UI === 'undefined' || !UI.S || typeof UIX === 'undefined') return;
const D = document, UIEL = D.getElementById('ui');
const L = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (k, c) => { try { return `<img class="${c || 'pi'}" src="${IC(k)}" alt="">`; } catch (e) { return ''; } };
const has = a => { const k = String(a).split(':'); if (k[0] === 'go') return !!UI.S[k[1]]; if (k[0] === 'wopen') return !!(UIX.wopen && UI.S[k[1]]); return !!UIX[k[0]]; };
const lowFx = () => { try { return SAVE.set.q === 0 || matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
const nice = s => { s = String(s || '').trim(); return s && s === s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.toLowerCase().replace(/(^|[\s·\-/])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Vs|Pvp|Id|Ii|Iii|Iv)\b/g, m => m.toUpperCase()) : s; };

/* the theme goes last in the cascade, after the style sheets the game adds at start-up */
try { const st = D.getElementById('ds-ui3'); if (st) D.head.appendChild(st); } catch (e) {}

const DS = window.DSUI = { v: '3.0', sel: {} };

/* ---------- shared pieces ---------- */
const SWORD = '<svg class="dsSw" viewBox="0 0 40 120" aria-hidden="true"><defs><linearGradient id="dsSwB" x1="0" x2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".5" stop-color="#cfd3da"/><stop offset=".5" stop-color="#8d939e"/><stop offset="1" stop-color="#e9edf2"/></linearGradient><linearGradient id="dsSwG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9ad"/><stop offset="1" stop-color="#a8762a"/></linearGradient></defs><path d="M20 2l5 12v58H15V14z" fill="url(#dsSwB)" stroke="#1a0508" stroke-width="1.5"/><path d="M3 70q17 7 34 0l1 8q-18 8-36 0z" fill="url(#dsSwG)" stroke="#1a0508" stroke-width="1.5"/><rect x="16.5" y="79" width="7" height="24" rx="2" fill="#5a1018" stroke="#1a0508" stroke-width="1.5"/><path d="M20 101l7 8-7 9-7-9z" fill="url(#dsSwG)" stroke="#1a0508" stroke-width="1.5"/><circle cx="20" cy="74.5" r="3" fill="#e2323c" stroke="#1a0508"/></svg>';
DS.logo = function (tag, sub) {
  return `<div class="dsLogo" role="img" aria-label="DRAGON-SLAYER, SAM &amp; SYA"><div class="dsWm" aria-hidden="true"><b>DRAGON</b>${SWORD}<b>SLAYER</b></div><div class="dsDuo" aria-hidden="true"><i></i><span>SAM &amp; SYA</span><i></i></div>${sub ? `<p class="dsSub">${sub}</p>` : ''}${tag ? `<p class="dsTag">${tag}</p>` : ''}</div>`;
};

/* ---------- hero art: the faces come from the expression sheet the story already loaded ---------- */
const heroCv = {};
function heroArt(ch) {
  if (heroCv[ch]) return heroCv[ch];
  try { const X = window.STORYX && STORYX.EXSHEET, C = X && X.ok && X.img && X.chars && X.chars[ch];
    if (C) { let i = C.cells.indexOf(ch === 'sam' ? 'serius' : 'senyum'); if (i < 0) i = 0; const c = D.createElement('canvas'); c.width = C.w; c.height = C.h;
      c.getContext('2d').drawImage(X.img, (i % X.cols) * C.w, C.y + ((i / X.cols) | 0) * C.h, C.w, C.h, 0, 0, C.w, C.h); return heroCv[ch] = c; } } catch (e) {}
  return null;
}
function placeHeroes(root) {
  let all = true;
  for (const el of root.querySelectorAll('[data-hero]')) { const c = heroArt(el.dataset.hero); if (!c) { all = false; continue; } if (el.firstChild !== c) { el.textContent = ''; el.appendChild(c); el.classList.add('hd'); } }
  return all;
}

/* ---------- main menu ---------- */
const SUBS = () => ({
  play: L('Story, world map, arena', 'Cerita, peta dunia, arena'), 'go:rbnew': L('Start again from Chapter I', 'Mulai lagi dari Bab I'),
  pvp: L('Real-time 1 vs 1 duel', 'Duel 1 lawan 1 real-time'), mp: L('Play together with a friend', 'Main bersama teman'), pxshop: L('Swords, armor, helms, pets', 'Pedang, zirah, helm, pet')
});
const MICON = { play: 'sword', rbfresh: 'flame', 'go:rbnew': 'flame', pvp: 'twin', mp: 'net', pxshop: 'gem' };

function buildTitle(html) {
  const T = D.createElement('template'); T.innerHTML = html; const R = T.content, old = R.querySelector('.title'); if (!old) return html;
  const used = new Set(), take = sel => { const el = R.querySelector(sel); if (el) used.add(el); return el; };
  const txt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  const out = D.createElement('div'); out.className = 'title dsT' + (lowFx() ? ' lowfx' : '');

  /* top bar: player card, resources, quick icons */
  const accB = R.querySelector('.rbt-prog .acc'), nm = txt(accB && accB.querySelector('span')) || (typeof CLOUD !== 'undefined' && CLOUD.user ? CLOUD.name() : t('guest'));
  let xp = 0; try { xp = Math.max(0, Math.min(1, SAVE.exp / expNeed(SAVE.lvl))); } catch (e) {}
  const ch = (SAVE.char === 'sya') ? 'sya' : 'sam', av = (typeof HDART !== 'undefined' && HDART[ch]) ? `<img src="${HDART[ch]}" alt="">` : '';
  let top = `<button class="dsP" data-a="acct" aria-label="${E(L('Account', 'Akun'))}"><span class="av">${av}</span><span class="pn"><b>${E(nm)}</b><span><em>Lv ${SAVE.lvl | 0}</em><i class="xp"><i style="width:${Math.round(xp * 100)}%"></i></i><small>EXP ${Math.round(xp * 100)}%</small></span></span></button>`;
  top += `<div class="dsCur"><span class="g" title="Gold">${ico('coin')}<b>${(SAVE.gold | 0).toLocaleString(L('en-US', 'id-ID'))}</b></span><span class="p" title="${E(L('Potions', 'Ramuan'))}">${ico('potion')}<b>${SAVE.potions | 0}</b></span><span class="s" title="${E(L('Skill points', 'Poin skill'))}">${ico('star')}<b>${SAVE.sp | 0}</b></span></div>`;
  const q = (a, k, lab) => has(a) ? `<button class="dsQb" data-a="${a}">${ico(k)}<em>${E(lab)}</em></button>` : '';
  const lang = take('.langchip');
  let quick = q('wopen:wquest', 'scroll', L('Quests', 'Misi')) + q('go:board', 'trophy', L('Ranking', 'Peringkat')) + q('go:ach', 'crown', L('Feats', 'Prestasi')) + q('go:settings', 'gear', L('Settings', 'Pengaturan'));
  if (lang) quick += `<button class="dsQb lang" data-a="${E(lang.dataset.a)}" aria-label="${E(lang.getAttribute('aria-label') || 'Language')}">${lang.querySelector('img') ? lang.querySelector('img').outerHTML : ''}<em>${E(txt(lang))}</em></button>`;
  top += `<nav class="dsQ">${quick}</nav>`;

  /* mode buttons from the old menu */
  const S = SUBS(), modes = [], dock = [], pills = [];
  const mode = (b, pri) => { const a = b.dataset.a, bb = b.querySelector('b'), sm = b.querySelector('small'), sp = b.querySelector('span');
    const title = nice(txt(bb) || txt(sp) || txt(b)), sub = txt(sm) || S[a] || '', im = MICON[a] ? ico(MICON[a]) : (b.querySelector('img') ? b.querySelector('img').outerHTML : '');
    modes.push(`<button class="dsM${pri ? ' pri' : ''}${a === 'pvp' ? ' pvp' : ''}${a === 'pxshop' ? ' px' : ''}" data-a="${E(a)}"><span class="mi">${im}</span><span class="mt"><b>${E(title)}</b>${sub ? `<small>${E(sub)}</small>` : ''}</span><i class="ch" aria-hidden="true"></i></button>`); };
  for (const b of R.querySelectorAll('.tmenu button[data-a]')) { used.add(b); const a = b.dataset.a;
    if (a === 'go:chars' || a === 'go:settings' || a === 'go:credits' || a === 'acct') continue;      /* these live in the dock, the top bar and the More screen */
    mode(b, b.classList.contains('pri')); }
  for (const b of R.querySelectorAll('.lbchip[data-a]')) { used.add(b); const a = b.dataset.a;
    if (a === 'go:board') continue; if (a === 'pxshop') { mode(b, false); continue; }
    pills.push(`<button class="dsPill${a === 'rbinstall' ? ' inst' : ''}" data-a="${E(a)}">${b.querySelector('img') ? b.querySelector('img').outerHTML : ''}<span>${E(txt(b))}</span></button>`); }
  if (accB) used.add(accB);
  /* the duel arena is one tap away too (it is the same screen Multiplayer opens) */
  if (has('pvp') && !modes.some(m => m.includes('data-a="pvp"'))) { const k = modes.findIndex(m => m.includes('data-a="mp"')), b = `<button class="dsM pvp" data-a="pvp"><span class="mi">${ico('twin')}</span><span class="mt"><b>${E(L('Arena 1 vs 1', 'Arena 1 vs 1'))}</b><small>${E(S.pvp)}</small></span><i class="ch" aria-hidden="true"></i></button>`; modes.splice(k < 0 ? modes.length : k, 0, b); }

  /* dock: places that already exist in the game, one tap away */
  const dk = (a, k, lab) => { if (has(a)) dock.push(`<button class="dsD" data-a="${a}"><span class="di">${ico(k)}</span><em>${E(lab)}</em></button>`); };
  dk('go:chars', 'crown', L('Heroes', 'Karakter')); dk('wopen:wbag', 'chest', L('Bag', 'Inventaris')); dk('wopen:wshop', 'potion', L('Shop', 'Toko'));
  dk('wopen:wegg', 'wi:e:basic', L('Eggs & Pets', 'Telur & Pet')); dk('wopen:wtio', 'swordglow', L('Forge', 'Tempa')); dk('wopen:wraid', 'bossskull', 'Boss Raid');
  dk('go:skills', 'rune', 'Skill'); dk('book', 'scroll', L('Story', 'Cerita')); dk('go:dsmore', 'key', L('More', 'Lainnya'));

  /* left column: logo, notices, progress */
  const l3 = txt(R.querySelector('.logo .l3')), anns = take('.rbanns'), prog = R.querySelector('.rbt-prog');
  let left = DS.logo(L('An endless journey to bring down the dragon', 'Petualangan tak berujung demi mengalahkan sang naga'), l3 ? E(nice(l3)) : '');
  if (pills.length) left += `<div class="dsPills">${pills.join('')}</div>`;
  if (anns) { anns.classList.add('dsNews'); left += `<section class="dsCard news"><h3>${ico('scroll')}${E(L('Notices', 'Pemberitahuan'))}</h3>${anns.outerHTML}</section>`; }
  if (prog) { used.add(prog); const rows = [...prog.querySelectorAll('.pl')].map(p => `<div class="pl">${p.innerHTML}</div>`).join(''); if (rows) left += `<section class="dsCard prog"><h3>${ico('flag_' + (typeof LANG !== 'undefined' ? LANG : 'id'))}${E(L('Your journey', 'Perjalananmu'))}</h3><div class="pls">${rows}</div></section>`; }

  /* footer */
  const by = take('.by'), dev = take('.dev'), cloud = take('#cloudchip'); const logo = take('.logo');
  const foot = `<span class="cr">${ico('crown')}<span>${E(txt(dev))}</span>${by ? `<i></i><span>${E(nice(txt(by)))}</span>` : ''}</span>${cloud ? cloud.outerHTML : ''}`;

  out.innerHTML = `<div class="dsFx" aria-hidden="true"><i class="moon"></i><i class="fog a"></i><i class="fog b"></i><span class="emb">${'<i></i>'.repeat(10)}</span></div>
<header class="dsTop">${top}</header>
<section class="dsLeft">${left}</section>
<div class="dsHero" aria-hidden="true"><span class="h sam" data-hero="sam">${typeof HDART !== 'undefined' && HDART.sam ? `<img src="${HDART.sam}" alt="">` : ''}</span><span class="h sya" data-hero="sya">${typeof HDART !== 'undefined' && HDART.sya ? `<img src="${HDART.sya}" alt="">` : ''}</span></div>
<nav class="dsModes" aria-label="${E(L('Game modes', 'Mode permainan'))}">${modes.join('')}</nav>
<nav class="dsDock">${dock.join('')}</nav>
<footer class="dsFoot">${foot}</footer>`;
  /* anything an older or future update put on the title that is not placed above keeps working: it goes with the pills */
  const rest = [...old.querySelectorAll('[data-a]')].filter(b => !used.has(b) && ![...used].some(u => u.contains(b)));
  if (rest.length) { let box = out.querySelector('.dsPills'); if (!box) { box = D.createElement('div'); box.className = 'dsPills'; out.querySelector('.dsLeft').appendChild(box); }
    for (const b of rest) { const p = D.createElement('button'); p.className = 'dsPill'; p.dataset.a = b.dataset.a; p.innerHTML = `<span>${E(txt(b))}</span>`; box.appendChild(p); } }
  return out.outerHTML;
}
{ const t0 = UI.S.title; UI.S.title = function () { const h = t0.apply(this, arguments); try { return buildTitle(h); } catch (e) { console.warn('[UI3] title layout', e); return h; } }; }

/* ---------- "More": the rest of the menu on one tidy screen ---------- */
UI.S.dsmore = function () {
  const it = (a, k, n, d) => has(a) ? `<button class="dsMore" data-a="${a}"><span class="ic">${ico(k)}</span><span class="tx"><b>${E(n)}</b><small>${E(d)}</small></span></button>` : '';
  const g = it('go:ach', 'trophy', L('Achievements', 'Pencapaian'), L('Feats you have earned', 'Prestasi yang sudah kamu raih'))
    + it('go:board', 'crown', L('Leaderboard', 'Papan Peringkat'), L('Global, weekly, monthly', 'Global, mingguan, bulanan'))
    + it('wopen:whall', 'star', 'Hall of Legends', L('Names kept at the top', 'Nama yang bertahan di puncak'))
    + it('wopen:wworld', 'flag_' + (typeof LANG !== 'undefined' ? LANG : 'id'), L('World Map', 'Peta Dunia'), L('50 maps in 10 regions', '50 map di 10 wilayah'))
    + it('wopen:wquest', 'scroll', L('Quest Board', 'Papan Misi'), L('Daily, weekly, boss', 'Harian, mingguan, boss'))
    + it('rbsaga', 'dragon', L('Second Saga', 'Babak Kedua'), L('Chapters, stakes, archive', 'Bab, pasak, arsip'))
    + it('camp', 'flame', L('Camp', 'Perkemahan'), L('People you met on the road', 'Orang yang kau temui di jalan'))
    + it('go:inv', 'sword', L('Classic forge', 'Tempa klasik'), L('Story swords and armor', 'Pedang dan zirah cerita'))
    + it('pxhist', 'gem', L('My purchases', 'Riwayat pembelian'), L('Premium shop orders', 'Pesanan toko premium'))
    + it('acct', 'cloud', L('Account', 'Akun'), L('Sign in, cloud save, name', 'Login, simpan cloud, nama'))
    + it('rbbug', 'info', L('Report a bug', 'Lapor bug'), L('Tell the developer', 'Kabari pengembang'))
    + it('go:credits', 'heart', L('Credits', 'Kredit'), L('Who made this game', 'Siapa pembuat game ini'));
  return `<div class="panel wide dsMoreP">${hd('key', L('More', 'Lainnya'))}<div class="dsMoreG">${g}</div><div class="row end"><button data-a="back">${E(L('Back', 'Kembali'))}</button></div></div>`;
};

/* ---------- after every screen is drawn ---------- */
const BACK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5L5 8l5.5 5.5" fill="none" stroke="#f6d98d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function headerBack(root) {
  const p = root.querySelector('.panel'), bar = p && p.querySelector(':scope > .bar'); if (!bar || bar.querySelector('.ds-x')) return;
  const cand = [...p.querySelectorAll('button[data-a]')].filter(b => /^(back|wback|pvback)$/.test(b.dataset.a) && !b.disabled); const b = cand[cand.length - 1]; if (!b) return;
  const x = D.createElement('button'); x.className = 'ds-x'; x.dataset.a = b.dataset.a; x.setAttribute('aria-label', L('Back', 'Kembali')); x.innerHTML = BACK; bar.insertBefore(x, bar.firstChild);
}
let heroT = 0;
function sizeCls() { try { const h = D.documentElement.classList; h.toggle('dsTiny', VP.h <= 350); h.toggle('dsNarrow', VP.w < 700); } catch (e) {} }
addEventListener('resize', () => setTimeout(sizeCls, 60)); addEventListener('orientationchange', () => setTimeout(sizeCls, 260)); D.addEventListener('fullscreenchange', () => setTimeout(sizeCls, 180));
function enhance(n) {
  D.documentElement.dataset.scr = n || ''; sizeCls();
  if (n === 'hud' || !UIEL) return;
  if (n === 'title') { clearInterval(heroT); if (!placeHeroes(UIEL)) { let k = 0; heroT = setInterval(() => { if (UI.cur !== 'title' || placeHeroes(UIEL) || ++k > 40) clearInterval(heroT); }, 250); } return; }
  headerBack(UIEL);
  for (const f of DS.after) { try { f(n, UIEL); } catch (e) { console.warn('[UI3] enhance', e); } }
}
DS.after = [];
{ const s0 = UI.show; UI.show = function () { const r = s0.apply(this, arguments); try { enhance(this.cur); } catch (e) { console.warn('[UI3]', e); } return r; }; }
DS.enhance = enhance;
try { if (UI.cur) enhance(UI.cur); if (UI.cur === 'title') UI.show('title'); } catch (e) {}
console.log('[UI3] interface layer ready');
})();
/* =====================================================================
   DRAGON-SLAYER | UI 3.0 | item grid with a detail pane, purchase confirmation
   The lists are the game's own: each row is only shown as a tile, and the
   selected row is mirrored in the detail pane with its original buttons, so
   equip, forge, upgrade and buy run the same actions as before.
   ===================================================================== */
(function () {
'use strict';
const DS = window.DSUI; if (!DS || typeof UI === 'undefined') return;
const D = document, UIEL = D.getElementById('ui');
const L = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GRID = { inv: 1, wbag: 1, wtio: 1 };
const nameOf = li => { const b = li.querySelector('.tx b'); return b ? b.textContent.replace(/\s+/g, ' ').trim() : ''; };

function gridify(n, root) {
  if (!GRID[n]) return; const p = root.querySelector('.panel'); if (!p || p.querySelector('.dsInv')) return;
  const lists = [...p.querySelectorAll('ul.items')].filter(u => u.querySelector(':scope > li > .ic')); if (!lists.length) return;
  const cells = lists.flatMap(u => [...u.children].filter(li => li.querySelector(':scope > .ic'))); if (cells.length < 3) return;
  const host = lists[0].closest('.cols') || lists[0], wrap = D.createElement('div'), left = D.createElement('div'), det = D.createElement('aside');
  wrap.className = 'dsInv'; left.className = 'dsInvL'; det.className = 'dsDet'; det.setAttribute('aria-live', 'polite');
  host.parentNode.insertBefore(wrap, host); left.appendChild(host); wrap.appendChild(left); wrap.appendChild(det);
  for (const u of lists) u.classList.add('dsGrid');
  const pick = li => { for (const c of cells) c.classList.toggle('sel', c === li); DS.sel[n] = nameOf(li);
    const box = D.createElement('div'); box.className = 'dsDetIn' + (li.classList.contains('leg') ? ' leg' : '') + (li.classList.contains('on') ? ' on' : ''); if (li.style.cssText) box.style.cssText = li.style.cssText;
    for (const ch of li.children) box.appendChild(ch.cloneNode(true)); det.textContent = ''; det.appendChild(box); };
  for (const li of cells) { li.classList.add('dsCell'); li.tabIndex = 0; li.setAttribute('role', 'button'); li.setAttribute('aria-label', nameOf(li));
    if (li.querySelector('.tag.dim')) li.classList.add('lk'); else if (li.querySelector('.acts button:not([disabled])')) li.classList.add('can');
    li.addEventListener('click', () => pick(li)); li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(li); } }); }
  pick(cells.find(c => nameOf(c) === DS.sel[n]) || cells.find(c => c.classList.contains('on')) || cells[0]);
}
DS.after.push(gridify);

/* ---------- confirm before spending gold in a shop ---------- */
const BUY = /^(buy:|pot$|wbuy:|wegbuy:|wbbuy:)/;
let ask = null;
function closeAsk() { if (ask) { ask.remove(); ask = null; D.removeEventListener('keydown', askKey, true); } }
function askKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeAsk(); } }
function openAsk(el) {
  closeAsk(); const a = el.dataset.a, row = el.closest('li,.dsDetIn,.card'), nm = row && row.querySelector('.tx b,h3'), im = row && row.querySelector('.ic img'), ds = row && row.querySelector('.tx small');
  const price = (el.textContent.match(/[\d.,]+/g) || []).pop() || '', gold = (typeof SAVE !== 'undefined' ? (SAVE.gold | 0) : 0);
  let coin = ''; try { coin = `<img src="${IC('coin')}" alt="">`; } catch (e) {}
  ask = D.createElement('div'); ask.id = 'dsAsk'; ask.setAttribute('role', 'dialog'); ask.setAttribute('aria-modal', 'true');
  ask.innerHTML = `<div class="dsAskB"><h2>${E(L('Confirm purchase', 'Konfirmasi pembelian'))}</h2><div class="it">${im ? `<span class="ic lg">${im.outerHTML}</span>` : ''}<div><b>${E(nm ? nm.textContent.trim() : L('This item', 'Item ini'))}</b>${ds ? `<small>${E(ds.textContent.trim().slice(0, 120))}</small>` : ''}</div></div>
<dl><dt>${E(L('Price', 'Harga'))}</dt><dd>${coin}${E(price || '-')}</dd><dt>${E(L('Your gold', 'Emas kamu'))}</dt><dd>${coin}${gold.toLocaleString(L('en-US', 'id-ID'))}</dd></dl>
<div class="row end"><button type="button" class="no">${E(L('Cancel', 'Batal'))}</button><button type="button" class="pri yes">${E(L('Buy', 'Beli'))}</button></div></div>`;
  ask.addEventListener('click', e => { if (e.target === ask || e.target.closest('.no')) { closeAsk(); try { AU.sfx('back'); } catch (x) {} return; }
    if (e.target.closest('.yes')) { closeAsk(); try { AU.init(); } catch (x) {} UI.act(a); const g = UIEL.querySelector('.res .g'); if (g) { g.classList.remove('dsSpent'); void g.offsetWidth; g.classList.add('dsSpent'); } } });
  D.body.appendChild(ask); D.addEventListener('keydown', askKey, true); const y = ask.querySelector('.yes'); if (y && !UI.isTouch) y.focus(); try { AU.sfx('ui'); } catch (x) {}
}
if (UIEL) UIEL.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-a]'); if (!el || el.disabled || !BUY.test(el.dataset.a)) return; e.stopPropagation(); e.preventDefault(); openAsk(el); }, true);
DS.after.push(closeAsk); { const e0 = DS.enhance; DS.closeAsk = closeAsk; }
/* the dialog never outlives the screen it was opened on */
{ const s1 = UI.show; UI.show = function () { closeAsk(); return s1.apply(this, arguments); }; }
})();
