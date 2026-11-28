/* ---------------------------------------------------------------------
   4. SCREENS: Tio's forge, bag, shops, pets, quests, world map, raid,
      Bian, Hall of Legends, map results. All are real panels of UI.S.
   --------------------------------------------------------------------- */
const B_ = (a, label, cls, dis) => `<button class="${cls || ''}" data-a="${a}"${dis ? ' disabled' : ''}>${label}</button>`;
const resBar = () => `<p class="res"><b class="g">${img('coin', 'ri')}${SAVE.gold}</b><b>${t('level', { n: SAVE.lvl })}</b></p>`;
const panel = (ic, title, body, foot) => `<div class="panel wide wp">${hd(ic, title, resBar())}${body}<div class="row end">${foot || ''}${B_('wback', TR('Back', 'Kembali'))}</div></div>`;
const tabs = (list, cur, act) => `<div class="row wtabs">${list.map(([k, n, bd]) => B_(act + ':' + k, esc(n) + (bd ? `<i class="wbd">${bd}</i>` : ''), 'seg ' + (k === cur ? 'on' : ''))).join('')}</div>`;
const chips = R => { let h = '<div class="chips">'; if (R.gold) h += `<span class="chip ${SAVE.gold >= R.gold ? 'ok' : 'no'}">${img('coin', 'ci')}${R.gold}</span>`; for (const id in R.mats) h += `<span class="chip ${have(id) >= R.mats[id] ? 'ok' : 'no'}">${img(ico(id), 'ci')}${have(id)}/${R.mats[id]} ${esc(nameOf(id))}</span>`; return h + '</div>'; };
const can = R => SAVE.gold >= (R.gold || 0) && Object.keys(R.mats).every(id => have(id) >= R.mats[id]);
const pay = R => { SAVE.gold -= R.gold || 0; const w = WS(); for (const id in R.mats) w.mats[id] = (w.mats[id] | 0) - R.mats[id]; };
const npc = (k, name, line) => `<div class="wnpc"><img src="${M.npcImg(k)}" alt=""><div><b>${name}</b><p>${esc(line)}</p></div></div>`;
const empty = s => `<li><div class="tx"><small>${s}</small></div></li>`;
function fullSt(id, lv) { const st = gearStats(id, lv), s = SWORDS[id]; if (GEAR[id].slot === 'sword' && s && s.crit) st.crit = s.crit; return st; }
const elemTx = id => { const g = GEAR[id], e = g && g.slot === 'sword' && SWORDS[id] && SWORDS[id].elem; return e === 'fire' ? TR(' · Fire: burns', ' · Api: membakar') : e === 'ice' ? TR(' · Ice: chills', ' · Es: membekukan') : e === 'bolt' ? TR(' · Lightning: chains', ' · Petir: berantai') : ''; };
const refreshHeroes = () => { for (const p of G.players || []) { try { bakeHero(p.ch); p.refresh(); } catch (e) {} } };
function matGrid() { let h = '<div class="wgrid">'; for (const id in MAT) { const n = have(id), m = MAT[id]; h += `<div class="wcell ${n ? '' : 'zero'}" style="--rc:${RCOL[m.q]}">${img(ico(id), 'gi')}<b>${n}</b><small>${esc(m.n)}</small><em>${m.craft ? 'Tio' : esc(TR(REG[m.r].n, REG[m.r].idn))}</em></div>`; } return h + '</div>'; }

/* transient overlay used by the forge and by egg hatching */
M.fx = function (html, ms, cb, cls) { let el = document.getElementById('wfx'); if (!el) { el = document.createElement('div'); el.id = 'wfx'; document.body.appendChild(el); }
  el.innerHTML = html; el.className = 'on ' + (cls || ''); let fin = 0; const done = () => { if (fin) return; fin = 1; el.className = ''; el.innerHTML = ''; el.onclick = null; if (cb) cb(); }; if (ms) setTimeout(done, ms); return { el, done }; };
M.forgeFx = function (id, lv, cb) { const nm = nameOf(id) + (lv ? ' +' + lv : ''), a = M.npcFrame('tio', 'heavy', 6).toDataURL(), b = M.npcFrame('tio', 'heavy', 24).toDataURL();
  M.fx(`<div class="wforge"><div class="wf-t"><img class="t0" src="${a}" alt=""><img class="t1" src="${b}" alt=""><i class="s1"></i><i class="s2"></i><i class="s3"></i></div><div class="wf-i"><img src="${IC(ico(id))}" alt=""><b>${esc(nm)}</b></div></div>`, 1500, cb);
  for (const d of [220, 620, 1020]) setTimeout(() => { try { AU.sfx('clang'); } catch (e) {} }, d); setTimeout(() => { try { AU.sfx('buy'); } catch (e) {} }, 1250); };

UI.S.wresume = function () { setTimeout(() => { if (UI.cur === 'wresume') M.resume(); }, 0); return ''; };

/* ---------- Tio: forge, upgrade ---------- */
UI.S.wtio = function () { const U = M.ui, tab = U.ttab || 'forge', slot = U.tslot || 'sword', w = WS(); let h = '';
  if (U.greet) h += npc('tio', 'Tio', TR('Bring me what the monsters drop and I will hammer it into something worth carrying.', 'Bawakan aku hasil buruanmu, nanti kutempa jadi perlengkapan yang layak dibawa.'));
  h += tabs([['forge', TR('Forge', 'Tempa')], ['up', 'Upgrade'], ['bag', TR('Materials', 'Material')]], tab, 'wttab');
  if (tab === 'forge') { h += `<div class="row wseg">${SLOTS.concat('mat').map(s => B_('wtslot:' + s, TR(...SLOTN[s]), 'seg sm ' + (s === slot ? 'on' : ''))).join('')}</div><ul class="items wl">`;
    const list = slot === 'mat' ? ['ing1', 'ing2', 'ing3'] : Object.values(GEAR).filter(g => g.slot === slot && !g.bian).sort((a, b) => a.r - b.r || a.q - b.q).map(g => g.id);
    for (const id of list) { const R = recipeOf(id), isM = !!MAT[id], own = !isM && owned(id), g = GEAR[id], q = isM ? MAT[id].q : g.q;
      h += `<li class="wr${own ? ' own' : ''}" style="--rc:${RCOL[q]}">${tile(ico(id))}<div class="tx"><b style="color:${RCOL[q]}">${esc(nameOf(id))}</b><small>${isM ? TR('Needed to upgrade equipment. Owned: ', 'Dipakai untuk upgrade perlengkapan. Dimiliki: ') + have(id) : RAR[q] + ' · ' + esc(TR(REG[g.r].n, REG[g.r].idn)) + '<br>' + esc(statText(fullSt(id, 0)) + elemTx(id))}</small>${own ? '' : chips(R)}</div><div class="acts">${own ? `<span class="tag">${TR('Owned', 'Dimiliki')}</span>` : B_('wcraft:' + id, TR('Forge', 'Tempa'), 'pri', !can(R))}</div></li>`; }
    h += '</ul>'; }
  else if (tab === 'up') { const list = Object.values(GEAR).filter(g => owned(g.id)).sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || a.r - b.r); h += '<ul class="items wl">'; if (!list.length) h += empty(TR('Forge something first, then I can make it stronger.', 'Tempa sesuatu dulu, nanti bisa kuperkuat.'));
    for (const g of list) { const lv = w.up[g.id] | 0, mx = lv >= MAXUP, R = mx ? null : upgradeCost(g.id, lv);
      h += `<li class="wr" style="--rc:${RCOL[g.q]}">${tile(ico(g.id))}<div class="tx"><b style="color:${RCOL[g.q]}">${esc(g.n)}${lv ? ' +' + lv : ''}</b><small>${esc(statText(fullSt(g.id, lv)))}${mx ? '' : '<br>→ ' + esc(statText(fullSt(g.id, lv + 1)))}</small>${mx ? '' : chips(R)}</div><div class="acts">${mx ? '<span class="tag">MAX</span>' : B_('wup:' + g.id, 'Upgrade', 'pri', !can(R))}</div></li>`; } h += '</ul>'; }
  else h += matGrid();
  return panel('wi:s:ingot', TR('Tio the Master Blacksmith', 'Tio, Master Blacksmith'), h); };

/* ---------- bag: equipment, materials, titles ---------- */
UI.S.wbag = function () { const U = M.ui, tab = U.btab || 'eq', w = WS(), who = U.who || (U.who = SAVE.char); let h = tabs([['eq', TR('Equipment', 'Perlengkapan')], ['mat', TR('Materials', 'Material')], ['ttl', TR('Titles', 'Gelar')]], tab, 'wbtab');
  if (tab === 'eq') { const s = calcStats(who), slot = U.bslot || 'sword', cur = sl => sl === 'sword' ? SAVE.eq[who].sword : sl === 'armor' ? SAVE.eq[who].armor : sl === 'pet' ? w.pg : w.eq[who][sl], nmOf = (sl, id) => GEAR[id] ? GEAR[id].n : sl === 'sword' ? NM.sword(id) : sl === 'armor' ? NM.armor(id) : id, icOf = (sl, id) => sl === 'sword' ? 'sword:' + id : sl === 'armor' ? 'armor:' + id : ico(id);
    h += `<div class="row">${B_('wwho:sam', 'SAM', 'seg ' + (who === 'sam' ? 'on' : ''))}${B_('wwho:sya', 'SYA', 'seg ' + (who === 'sya' ? 'on' : ''))}<span class="sum">${t('sum', { hp: s.maxHp, a: Math.round(s.atk), d: Math.round(s.def), c: Math.round(s.crit * 100) })}</span></div><div class="wslots">`;
    for (const sl of SLOTS) { const id = cur(sl); h += `<button class="wslot ${sl === slot ? 'on' : ''}" data-a="wbslot:${sl}">${img(id ? icOf(sl, id) : 'wi:s:' + sl, 'si2' + (id ? '' : ' dim'))}<small>${TR(...SLOTN[sl])}</small><b>${id ? esc(nmOf(sl, id)) : '—'}</b></button>`; }
    h += '</div><ul class="items wl">'; const ids = slot === 'sword' ? SAVE.swords.slice() : slot === 'armor' ? SAVE.armors.slice() : Object.keys(w.gear).filter(id => GEAR[id] && GEAR[id].slot === slot);
    if (!ids.length) h += empty(TR('Nothing here yet. Tio can forge it.', 'Belum ada. Tio bisa menempanya.'));
    for (const id of ids) { const g = GEAR[id], on = cur(slot) === id, st = g ? statText(fullSt(id, w.up[id] | 0)) + elemTx(id) : slot === 'sword' ? t('atk', { n: SWORDS[id].atk + (SAVE.upg[id] || 0) * 2 }) : t('def', { n: ARMORS[id].def }), fixed = slot === 'sword' || slot === 'armor';
      h += `<li class="wr ${on ? 'on' : ''}" style="--rc:${g ? RCOL[g.q] : '#3a2e58'}">${tile(icOf(slot, id))}<div class="tx"><b style="color:${g ? RCOL[g.q] : '#f0e3c2'}">${esc(nmOf(slot, id))}${g && w.up[id] ? ' +' + w.up[id] : ''}</b><small>${esc(st)}</small></div><div class="acts">${on ? (fixed ? `<span class="tag">${t('equipped')}</span>` : B_('wequip:' + slot + ':', TR('Remove', 'Lepas'))) : B_('wequip:' + slot + ':' + id, t('equip'), 'pri')}</div></li>`; }
    h += '</ul>'; }
  else if (tab === 'mat') h += matGrid();
  else { h += '<ul class="items wl">'; if (!w.titles.length) h += empty(TR('No title yet. Quests and the Hall of Legends award them.', 'Belum punya gelar. Gelar didapat dari quest dan Hall of Legends.'));
    for (const k of w.titles) if (TITLES[k]) h += `<li class="wr ${w.title === k ? 'on' : ''}" style="--rc:#7af0ff"><div class="tx"><b style="color:#7af0ff">${esc(TR(...TITLES[k]))}</b></div><div class="acts">${w.title === k ? B_('wtitle:', TR('Hide', 'Sembunyikan')) : B_('wtitle:' + k, TR('Wear', 'Pakai'), 'pri')}</div></li>`; h += '</ul>'; }
  return panel('chest', TR('Bag and Equipment', 'Tas dan Perlengkapan'), h); };

/* ---------- item shop ---------- */
UI.S.wshop = function () { const rows = [['pot', 'potion', TR('Potion', 'Ramuan'), TR('Restores health in battle. Owned: ', 'Memulihkan darah saat bertarung. Dimiliki: ') + SAVE.potions, 40], ['pot5', 'potion', TR('Potion ×5', 'Ramuan ×5'), TR('Bundle price.', 'Harga paket.'), 185]];
  for (let r = 0; r < 10; r++) if (qval('reg' + r) > 0) rows.push(['m' + r + 'a', ico('m' + r + 'a'), MAT['m' + r + 'a'].n, TR('Common material from ', 'Material umum dari ') + TR(REG[r].n, REG[r].idn) + '. ' + TR('Owned: ', 'Dimiliki: ') + have('m' + r + 'a'), 30 * (r + 1)]);
  let h = `<p class="hint">${TR('Clear a map in a region and its common material is sold here.', 'Selesaikan satu map di suatu wilayah, material umumnya akan dijual di sini.')}</p><ul class="items wl">`;
  for (const [k, ic, n, d, c] of rows) h += `<li class="wr">${tile(ic)}<div class="tx"><b>${esc(n)}</b><small>${esc(d)}</small></div><div class="acts">${B_('wbuy:' + k, img('coin', 'ci') + c, 'pri', SAVE.gold < c)}</div></li>`;
  return panel('potion', TR('Item Shop', 'Toko Item'), h + '</ul>'); };

/* ---------- egg shop and pets ---------- */
UI.S.wegg = function () { const U = M.ui, tab = U.etab || 'egg', w = WS(); let h = tabs([['egg', TR('Eggs', 'Telur')], ['pet', TR('My pets', 'Pet saya') + ' (' + w.pets.length + ')']], tab, 'wetab');
  if (tab === 'egg') { h += '<ul class="items wl">'; for (const k in EGG) { const E = EGG[k], n = w.eggs[k] | 0, odds = E.odds.map((o, i) => o ? `<i style="color:${PCOL[i]}">${PTIER[i]} ${o}%</i>` : '').filter(Boolean).join(' '), src = k === 'royal' ? TR('From Bian and quests.', 'Dari Bian dan quest.') : k === 'dragon' ? TR('35% chance after defeating a Dragon boss.', 'Peluang 35% setelah mengalahkan boss Dragon.') : '';
      h += `<li class="wr" style="--rc:${E.col}">${tile('wi:e:' + k)}<div class="tx"><b style="color:${E.col}">${TR(...E.n)} ×${n}</b><small class="odds">${odds}</small>${src ? `<small>${src}</small>` : ''}</div><div class="acts">${E.cost ? B_('wegbuy:' + k, img('coin', 'ci') + E.cost, '', SAVE.gold < E.cost) : ''}${B_('whatch:' + k, TR('Hatch', 'Tetaskan'), 'pri', n < 1)}</div></li>`; } h += '</ul>'; }
  else { const gear = Object.keys(w.gear).filter(id => GEAR[id] && GEAR[id].slot === 'pet'); if (gear.length) h += `<div class="row wseg"><span class="sum">${TR('Pet gear:', 'Alat pet:')}</span>${gear.map(id => B_('wequip:pet:' + (w.pg === id ? '' : id), esc(GEAR[id].n), 'seg sm ' + (w.pg === id ? 'on' : ''))).join('')}</div>`;
    h += '<ul class="items wl">'; if (!w.pets.length) h += empty(TR('No pets yet. Buy an egg and hatch it.', 'Belum punya pet. Beli telur lalu tetaskan.'));
    for (const p of w.pets.slice().sort((a, b) => PET[b.k].t - PET[a.k].t || b.lv - a.lv)) { const P = PET[p.k], on = p.u === w.pet, mx = (p.st | 0) >= PSTAR, R = mx ? null : starCost(p), dup = !mx && w.pets.some(q => q !== p && q.k === p.k && q.u !== w.pet);
      h += `<li class="wr ${on ? 'on' : ''}" style="--rc:${PCOL[P.t]}">${tile('wi:p:' + p.k)}<div class="tx"><b style="color:${PCOL[P.t]}">${esc(P.n)} ${'★'.repeat(p.st | 0)}${p.v ? ' ✔' : ''}</b><small>${PTIER[P.t]} · Lv ${p.lv}${p.lv < PMAX ? ' (' + Math.floor(p.xp || 0) + '/' + petNeed(p.lv) + ')' : ' MAX'} · ${TR('Attack and health', 'Serangan dan darah')} +${pct(petPow(p))}<br>${TR(...PSK[P.sk])}</small>${mx ? '' : chips(R)}</div><div class="acts">${B_('wpeteq:' + p.u, on ? TR('Rest', 'Istirahat') : TR('Follow me', 'Ikut aku'), on ? '' : 'pri')}${mx ? '' : B_('wpetup:' + p.u, '★ Upgrade', '', !can(R))}${dup ? B_('wpetmg:' + p.u, TR('Merge twin', 'Gabung kembar')) : ''}</div></li>`; } h += '</ul>'; }
  return panel('wi:e:rare', TR('Pet Egg Shop', 'Toko Telur Pet'), h); };

/* ---------- quest board ---------- */
UI.S.wquest = function () { const U = M.ui, cat = U.qcat || 'daily'; let h = tabs(QCAT.map(c => [c[0], TR(c[1], c[2]), claimable(c[0]) || '']), cat, 'wqcat') + '<ul class="items wl">';
  for (const q of questList(cat)) { const ok = q.p >= q.n, hid = cat === 'hidden' && !ok && !q.done;
    h += `<li class="wr ${q.done ? 'own' : ''}" style="--rc:${ok ? '#7ae07a' : '#3a2e58'}"><div class="tx"><b>${hid ? '???' : esc(TR(...q.tx))}</b><div class="pbar"><i style="width:${Math.round(100 * q.p / q.n)}%"></i><span>${hid ? '?' : q.p + ' / ' + q.n}</span></div><small class="rw">${TR('Reward: ', 'Hadiah: ')}${hid ? '???' : esc(rewardText(q.rw))}</small></div><div class="acts">${q.done ? '<span class="tag">✓</span>' : B_('wclaim:' + q.id, TR('Claim', 'Klaim'), 'pri', !ok)}</div></li>`; }
  return panel('scroll', TR('Quest Board', 'Papan Misi'), h + '</ul>'); };

/* ---------- world map: 10 regions, 50 maps ---------- */
UI.S.wworld = function () { let h = '<ol class="modes wreg">'; REG.forEach((R, r) => { const i0 = W0 + r * 5, lock = lockReason(i0), n = qval('reg' + r);
    h += `<li class="mc ${lock ? 'lk' : ''}"><div class="mimg"><img src="${sceneURL(i0)}" alt="" style="filter:${R.css || 'none'}">${lock ? img('lock', 'lki') : ''}<span class="mdf">Lv ${R.lv}+</span></div><div class="mtx"><b>${r + 1}. ${esc(TR(R.n, R.idn))}</b><small class="${lock ? 'req' : ''}">${lock ? esc(lock) : n + ' / 5 map'}</small><small class="rw">${esc(R.mats.map(m => m[0]).join(', '))}</small></div>${B_('wreg:' + r, lock ? t('locked') : TR('Open', 'Buka'), lock ? '' : 'pri', !!lock)}</li>`; });
  return panel('flag_' + LANG, TR('World Map: 50 maps', 'Peta Dunia: 50 map') + ' (' + qval('maps') + '/50)', h + '</ol>'); };
UI.S.wregion = function () { const r = M.ui.reg | 0, R = REG[r]; let h = `<p class="hint">${R.mech ? TR('Hazard: ', 'Bahaya: ') + TR(...MECH[R.mech]) + '. ' : ''}${TR('Monsters: ', 'Monster: ')}${esc(R.nm.join(', '))}.</p><ul class="items wl">`;
  for (let m = 0; m < 5; m++) { const i = W0 + r * 5 + m, st = STAGES[i], S = mapGet(i), lock = lockReason(i), gift = st.gift && !S.h ? nameOf(st.gift) : '';
    h += `<li class="wr ${S.c ? 'on' : ''}" style="--rc:${S.c ? '#7ae07a' : '#3a2e58'}"><span class="ic wn">${r + 1}-${m + 1}</span><div class="tx"><b>${esc(st.name)} ${SAVE.best[i] ? `<i class="gr g${SAVE.best[i]}">${SAVE.best[i]}</i>` : ''}</b><small>${m === 4 ? 'BOSS: ' : m === 2 && R.sub ? 'Sub boss: ' : TR('Guardian: ', 'Penjaga: ')}${esc(NM.enemy(st.boss))} · Level ${R.lv + m}+</small><small class="rw">${S.c ? '✓ ' + TR('Cleared', 'Selesai') : TR('First clear: ', 'Hadiah pertama: ') + (150 * (r + 1) + 50 * m) + ' gold' + (m === 4 ? ', ' + TR('egg', 'telur') : '')} · ${S.h ? '✦ ' + TR('Treasure found', 'Harta ditemukan') : TR('Hidden treasure', 'Harta tersembunyi') + (gift ? ': ' + esc(gift) : '')}${S.x ? ' · ✔ ' + TR('All chests', 'Semua peti') : ''}</small></div><div class="acts">${lock ? `<span class="tag dim">${esc(lock)}</span>` : B_('stage:' + i, TR('Enter', 'Masuk'), 'pri')}</div></li>`; }
  return panel('flag_' + LANG, (r + 1) + '. ' + TR(R.n, R.idn), h + '</ul>'); };

/* ---------- boss raid ---------- */
UI.S.wraid = function () { let h = `<p class="hint">${TR('Fight a boss you have already beaten again for its rare materials.', 'Lawan lagi boss yang sudah pernah kamu kalahkan untuk material langkanya.')}</p><ul class="items wl">`, n = 0;
  REG.forEach((R, r) => { for (const m of [2, 4]) { const i = W0 + r * 5 + m; if ((m === 2 && !R.sub) || !mapGet(i).c) continue; n++; const k = STAGES[i].boss;
      h += `<li class="wr" style="--rc:${m === 4 ? '#ff5a4a' : '#ffb040'}">${tile(ENEMY[k].dragon ? 'dragon' : 'bossskull')}<div class="tx"><b>${esc(NM.enemy(k))}</b><small>${esc(TR(R.n, R.idn))} ${r + 1}-${m + 1} · HP ${ENEMY[k].hp}${ENEMY[k].dragon ? ' · ' + TR('Dragon Egg 35%', 'Telur Naga 35%') : ''}</small></div><div class="acts">${B_('stage:' + i, TR('Fight', 'Lawan'), 'pri')}</div></li>`; } });
  if (!n) h += empty(TR('No boss defeated yet. Clear map 3 or 5 of a region first.', 'Belum ada boss yang dikalahkan. Selesaikan map 3 atau 5 di suatu wilayah dulu.'));
  return panel('bossskull', 'Boss Raid', h + `</ul><div class="row">${B_('stage:8', esc(NM.stage(8)), '', !SAVE.best[6])}</div>`); };

/* ---------- Bian ---------- */
UI.S.wbian = function () { const B = WS().bian; if (!bianHere()) return panel('wi:s:crest', 'Bian', `<p class="hint">${TR('The merchant has moved on.', 'Sang pedagang sudah pergi.')}</p>`);
  const left = Math.max(0, B.until - Date.now()); let h = npc('bian', 'Bian', TR('Rare things for those lucky enough to find me. I never stay long.', 'Barang langka untuk yang beruntung menemukanku. Aku tak pernah lama.')) + `<p class="hint">${TR('Leaves in', 'Pergi dalam')} ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')} · ${B.src === 'srv' ? TR('Appearance and stock decided by the server', 'Kemunculan dan stok ditentukan server') : TR('Appearance and stock kept on this device', 'Kemunculan dan stok tersimpan di perangkat ini')}</p><ul class="items wl">`;
  for (const k in B.stock) { const g = BIAN_GOODS[k]; if (!g) continue; const id = g[1], n = B.stock[k] | 0, own = g[0] === 'g' && owned(id), q = g[0] === 'g' ? GEAR[id].q : g[0] === 'e' ? 2 : MAT[id].q;
    h += `<li class="wr" style="--rc:${RCOL[q]}">${tile(ico(id))}<div class="tx"><b style="color:${RCOL[q]}">${esc(nameOf(id))}</b><small>${g[0] === 'g' ? esc(statText(fullSt(id, 0))) : g[0] === 'e' ? TR('Pet egg', 'Telur pet') : TR('Crafting material', 'Material crafting')} · ${TR('Stock', 'Stok')}: ${n}</small></div><div class="acts">${own ? `<span class="tag">${TR('Owned', 'Dimiliki')}</span>` : B_('wbbuy:' + k, img('coin', 'ci') + g[2], 'pri', n < 1 || SAVE.gold < g[2])}</div></li>`; }
  return panel('wi:s:crest', TR('Bian the Mysterious Merchant', 'Bian, Pedagang Misterius'), h + '</ul>'); };

/* ---------- Hall of Legends ---------- */
UI.S.whall = function () { const H = M.hall; if (!H) { hallLoad().then(() => UI.refreshIf('whall')).catch(() => {}); return panel('trophy', 'Hall of Legends', `<p class="hint">${TR('Loading…', 'Memuat…')}</p>`); }
  let h = `<p class="hint">${TR('Hold a Top 3 place for 7 days in a row and your name is carved here for good, with an exclusive title.', 'Pertahankan posisi Top 3 selama 7 hari berturut-turut, namamu diabadikan di sini dengan gelar eksklusif.')}</p><div class="cols three whc">`;
  for (const [cat, nm] of HCAT) { const cur = H.cur[cat] || [], stt = (H.state && H.state.cats && H.state.cats[cat]) || {}; h += `<section><h3>${nm}</h3><ol class="whl">`;
    for (let k = 0; k < 3; k++) { const e = cur[k]; h += `<li>${e ? `<b>${k + 1}. ${esc(e.name)}</b><small>${e.v} · ${stt[e.uid] ? TR('day ', 'hari ke-') + (stt[e.uid].streak | 0) + ' / 7' : TR('streak not recorded yet', 'streak belum tercatat')}</small>` : `<small>${k + 1}. —</small>`}</li>`; }
    h += `</ol><small class="rw">${cat === 'overall' ? 'Legend of Dragon-Slayer (1), Grand Champion (2-3)' : cat === 'pvp' ? 'PvP Grandmaster' : 'Ultimate Boss Slayer'}</small></section>`; }
  h += `</div><h3>${TR('Immortalised', 'Diabadikan')}</h3><ul class="items wl">`; if (!H.legends.length) h += empty(TR('No legend yet. The first name could be yours.', 'Belum ada legenda. Nama pertama bisa jadi milikmu.'));
  for (const l of H.legends.slice().reverse().slice(0, 30)) h += `<li class="wr on" style="--rc:#ffd060">${tile('trophy')}<div class="tx"><b style="color:#ffd060">${esc(l.name)}</b><small>${esc(l.title || '')} · ${esc((HCAT.find(c => c[0] === l.cat) || [0, l.cat])[1])} #${l.rank | 0}<br>${esc(l.from || '')} → ${esc(l.to || '')}</small></div></li>`;
  h += `</ul><p class="hint">${H.src === 'srv' ? TR('Daily ranks are recorded by the server.', 'Peringkat harian dicatat oleh server.') : TR('The server that records daily ranks is not active yet, so this shows the live Top 3 only.', 'Server pencatat peringkat harian belum aktif, jadi yang tampil baru Top 3 saat ini.')}</p>`;
  return panel('trophy', 'Hall of Legends', h, B_('whallr', TR('Refresh', 'Muat ulang'))); };

/* ---------- result screen for world maps ---------- */
{ const win0 = UI.S.win; UI.S.win = function (r) { if (!r || !isWorld(r.i) || (NET.on && NET.role === 'guest')) return win0.call(this, r);
    const L = M.last && M.last.i === r.i ? M.last : { rw: { mats: {} }, mats: {}, open: 0, total: 0 }, st = STAGES[r.i], nx = r.i + 1, m = Math.floor(r.sec / 60), s = String(r.sec % 60).padStart(2, '0'), canNext = isWorld(nx) && !lockReason(nx);
    let got = ''; for (const id in L.mats) got += `<span class="chip ok">${img(ico(id), 'ci')}${L.mats[id]} ${esc(nameOf(id))}</span>`;
    return `<div class="panel wide wp win"><h2>${TR('MAP CLEARED', 'MAP SELESAI')}</h2><p>${esc(TR(REG[st.r].n, REG[st.r].idn))} ${st.wl} · ${esc(st.name)}</p><div class="grade g${r.grade}">${r.grade}</div>
      <dl><dt>${t('win.time')}</dt><dd>${m}:${s}</dd><dt>${t('win.kills')}</dt><dd>${r.s.kills}</dd><dt>${t('win.gold')}</dt><dd>${r.s.gold} +${r.bonus}</dd><dt>${TR('Chests', 'Peti')}</dt><dd>${L.open} / ${L.total}${L.hidden ? ' ✦' : ''}</dd></dl>
      <p class="rw">${L.first ? TR('First clear reward: ', 'Hadiah pertama: ') : TR('Clear reward: ', 'Hadiah: ')}${esc(rewardText(L.rw))}</p>${got ? `<div class="chips">${got}</div>` : ''}
      <nav class="menu">${canNext ? B_('stage:' + nx, TR('Next map', 'Map berikutnya'), 'pri') : ''}${B_('wtolobby', 'Lobby', canNext ? '' : 'pri')}${B_('stage:' + r.i, TR('Play again', 'Main lagi'))}${B_('quit', NET.on ? t('stagesel') : t('worldmap'))}</nav></div>`; }; }

/* ---------- entries in the existing mode hub and pause menu (the title screen is untouched) ---------- */
{ const map0 = UI.S.map; UI.S.map = function () { const h = map0.call(this), card = (ic, im, css, nm, d, sub, a, btn) => `<li class="mc"><div class="mimg"><img src="${im}" alt="" style="filter:${css}"><span class="mdf">${TR('NEW', 'BARU')}</span></div><div class="mtx"><b>${img(ic)}${nm}</b><p>${d}</p><small>${sub}</small></div><button class="pri" data-a="${a}">${btn}</button></li>`;
    const add = card('crown', sceneURL(LOBBY), 'saturate(1.2)', 'Lobby World', TR('Walk the town: Tio the blacksmith, shops, quests, portals.', 'Jelajahi kota: Tio si pandai besi, toko, misi, portal.'), TR('Pets, crafting, Hall of Legends', 'Pet, crafting, Hall of Legends'), 'wlobby', t('mode.enter')) +
      card('flag_' + LANG, sceneURL(W0 + 25), REG[5].css, TR('World Map', 'Peta Dunia'), TR('50 maps across 10 regions, each with its own monsters and boss.', '50 map di 10 wilayah, tiap wilayah punya monster dan boss sendiri.'), qval('maps') + ' / 50 map', 'wopen:wworld', TR('Open', 'Buka'));
    const row = `<div class="row">${B_('wopen:wbag', img('chest', 'bi') + TR('Bag', 'Tas'))}${B_('wopen:wquest', img('scroll', 'bi') + TR('Quests', 'Misi') + (QCAT.reduce((a, c) => a + claimable(c[0]), 0) ? ' •' : ''))}${B_('wopen:wegg', img('wi:e:basic', 'bi') + 'Pet')}</div>`;
    return h.replace('<ol class="modes">', '<ol class="modes">' + add).replace('</ol>', '</ol>' + row); };
  const p0 = UI.S.pause; UI.S.pause = function (a) { const h = p0.call(this, a); if (NET.on && NET.role === 'guest') return h; const k = h.lastIndexOf('</nav>'); return k < 0 ? h : h.slice(0, k) + B_('wopen:wbag', TR('Bag and equipment', 'Tas dan perlengkapan')) + B_('wopen:wquest', TR('Quests', 'Misi')) + h.slice(k); }; }

/* ---------- actions ---------- */
Object.assign(UIX, {
  wback() { M.ui.greet = 0; if (this.ret.length) this.show(this.ret.pop()); else if (G.lvl && G.state === 'pause') M.resume(); else this.show(G.lvl ? 'pause' : 'map'); },
  wopen(n) { M.ui.greet = 0; if (UI.S[n]) this.go(n); }, wlobby() { M.travel(LOBBY); }, wtolobby() { M.travel(LOBBY); },
  wttab(k) { M.ui.ttab = k; M.ui.greet = 0; this.show('wtio'); }, wtslot(s) { M.ui.tslot = s; this.show('wtio'); }, wbtab(k) { M.ui.btab = k; this.show('wbag'); }, wbslot(s) { M.ui.bslot = s; this.show('wbag'); }, wwho(c) { M.ui.who = c; this.show('wbag'); },
  wetab(k) { M.ui.etab = k; this.show('wegg'); }, wqcat(k) { M.ui.qcat = k; this.show('wquest'); }, wreg(r) { M.ui.reg = +r; this.go('wregion'); }, whallr() { M.hall = null; this.show('whall'); },
  wcraft(id) { const R = recipeOf(id), isM = !!MAT[id]; if (!R || !can(R) || (!isM && owned(id))) return; pay(R); if (isM) give(id, 1); else { grant(id); const g = GEAR[id], w = WS(), who = M.ui.who || SAVE.char; if (g.slot === 'pet') { if (!w.pg) w.pg = id; } else if (g.slot !== 'sword' && g.slot !== 'armor' && !w.eq[who][g.slot]) w.eq[who][g.slot] = id; }
    ev('craft'); saveGame(); refreshHeroes(); M.forgeFx(id, 0, () => { UI.note(isM ? 'item' : 'legend', { t: TR('Forged', 'Berhasil ditempa'), s: nameOf(id), ic: ico(id) }); if (UI.cur === 'wtio') UI.show('wtio'); }); },
  wup(id) { const w = WS(), lv = w.up[id] | 0; if (!owned(id) || lv >= MAXUP) return; const R = upgradeCost(id, lv); if (!can(R)) return; pay(R); w.up[id] = lv + 1; ev('upg'); saveGame(); refreshHeroes(); M.forgeFx(id, lv + 1, () => { if (UI.cur === 'wtio') UI.show('wtio'); }); },
  wequip(slot, id) { const w = WS(), who = M.ui.who || SAVE.char; if (id && !(slot === 'sword' ? SAVE.swords.includes(id) : slot === 'armor' ? SAVE.armors.includes(id) : w.gear[id])) return;
    if (slot === 'sword' || slot === 'armor') { if (id) SAVE.eq[who][slot] = id; } else if (slot === 'pet') w.pg = id || ''; else if (id) w.eq[who][slot] = id; else delete w.eq[who][slot];
    saveGame(); refreshHeroes(); this.show(this.cur === 'wegg' ? 'wegg' : 'wbag'); },
  wtitle(k) { WS().title = k || ''; saveGame(); this.show('wbag'); },
  wbuy(k) { const c = k === 'pot' ? 40 : k === 'pot5' ? 185 : MAT[k] ? 30 * (MAT[k].r + 1) : 0; if (!c || SAVE.gold < c) return; SAVE.gold -= c; if (k === 'pot') SAVE.potions++; else if (k === 'pot5') SAVE.potions += 5; else give(k, 1); AU.sfx('buy'); saveGame(); this.show('wshop'); },
  wegbuy(k) { const E = EGG[k], w = WS(); if (!E || !E.cost || SAVE.gold < E.cost) return; SAVE.gold -= E.cost; w.eggs[k] = (w.eggs[k] | 0) + 1; AU.sfx('buy'); saveGame(); this.show('wegg'); },
  whatch(k) { const p = hatch(k); if (!p) return; const P = PET[p.k], dr = P.t === 5, col = PCOL[P.t]; refreshHeroes(); AU.sfx('warn');
    const f = M.fx(`<div class="whatch" style="--rc:${col}"><img class="egg" src="${IC('wi:e:' + k)}" alt=""><div class="rev"><i class="burst"></i><img src="${IC('wi:p:' + p.k)}" alt=""><b>${esc(P.n)}</b><small>${PTIER[P.t]}</small><em>${TR('Tap to continue', 'Ketuk untuk lanjut')}</em></div></div>`, 0, () => { M.ui.etab = 'pet'; if (UI.cur === 'wegg') UI.show('wegg'); }, dr ? 'dragon' : '');
    const T = dr ? 2400 : 1500; setTimeout(() => { try { AU.sfx(dr ? 'roar' : P.t >= 3 ? 'levelup' : 'check'); } catch (e) {} f.el.classList.add('open'); f.el.onclick = f.done; }, T); },
  wpeteq(u) { const w = WS(); u = +u; w.pet = w.pet === u ? 0 : u; M.pe = null; saveGame(); refreshHeroes(); this.show('wegg'); },
  wpetup(u) { const w = WS(), p = w.pets.find(q => q.u === +u); if (!p || (p.st | 0) >= PSTAR) return; const R = starCost(p); if (!can(R)) return; pay(R); p.st = (p.st | 0) + 1; AU.sfx('levelup'); saveGame(); refreshHeroes(); this.show('wegg'); },
  wpetmg(u) { const w = WS(), p = w.pets.find(q => q.u === +u); if (!p || (p.st | 0) >= PSTAR) return; const tw = w.pets.filter(q => q !== p && q.k === p.k && q.u !== w.pet).sort((a, b) => a.lv - b.lv)[0]; if (!tw) return; w.pets.splice(w.pets.indexOf(tw), 1); p.st = (p.st | 0) + 1; AU.sfx('levelup'); saveGame(); refreshHeroes(); this.show('wegg'); },
  wclaim(a, b) { claim(b == null ? a : a + ':' + b); this.show('wquest'); },
  wbbuy(k) { bianBuy(+k).then(r => { if (r === 'ok') { AU.sfx('buy'); UI.note('legend', { t: 'Bian', s: nameOf(BIAN_GOODS[+k][1]), ic: ico(BIAN_GOODS[+k][1]) }); refreshHeroes(); } else UI.toast('Bian', r === 'gold' ? TR('Not enough gold.', 'Gold tidak cukup.') : r === 'srv' ? TR('The server refused this purchase.', 'Server menolak pembelian ini.') : TR('That item is gone.', 'Barang itu sudah habis.')); if (UI.cur === 'wbian') UI.show('wbian'); }); }
});
{ const st0 = UIX.stage; UIX.stage = function (x) { const i = +x; if (isWorld(i)) { const lk = lockReason(i); if (lk) { this.toast(TR('Locked', 'Terkunci'), lk); return; } } return st0.call(this, x); }; }
console.log('[MWU] Massive World Update loaded:', Object.keys(GEAR).length, 'equipment,', Object.keys(MAT).length, 'materials,', Object.keys(PET).length, 'pets, 50 maps');
