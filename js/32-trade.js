/* =====================================================================
   DRAGON-SLAYER fase2.7: trade between friends (server-recorded items only)
   - items/{id}: gold or diamonds moved from the save into the server (daily limits), or a Premium Shop
     purchase made tradeable. Only these can be traded: items in the save stay on the phone and are never
     trusted by the server.
   - trades/{id}: an offer between two friends, at most 3 items a side. Both confirm, then one batch moves
     every item and closes the trade; firestore.rules (fase2.7) refuse anything else.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof CLOUD === 'undefined' || typeof UI === 'undefined' || !window.FR) return;
  const D = document, TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FT = window.FT = { items: new Map(), trades: new Map(), other: new Map(), wrapped: {}, un: [], uid: '', rules: -1, cur: '', with: '', busy: false, err: '', firstT: true, seen: {} };
  const m = () => CLOUD.m, me = () => (CLOUD.user && CLOUD.user.uid) || '', ref = (...p) => CLOUD.m.doc(CLOUD.db, ...p);
  const ms = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : 0;
  const rid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const wibDay = () => Math.floor((Date.now() + 25200000) / 86400000);
  const denied = e => /permission/i.test(String(e && (e.code || e.message)));
  const LIM = { gold: 200000, dia: 1000 };
  const F7 = () => (window.M7 && M7.free && M7.free.F) ? M7.free.F() : null;
  const dia = () => { const f = F7(); return f ? (f.w.dia | 0) : 0; };
  const addDia = n => { const f = F7(); if (!f) return false; f.w.dia = Math.max(0, (f.w.dia | 0) + n); try { M7.setWallet(Object.assign({}, M7.W || {}, { dia: f.w.dia }), me(), 'local'); } catch (e) {} return true; };
  const save = () => { try { saveGame(); } catch (e) {} try { CLOUD.queue && CLOUD.queue(1); } catch (e) {} };
  const itemName = it => it.kind === 'gold' ? (it.n | 0).toLocaleString() + ' gold' : it.kind === 'dia' ? (it.n | 0) + ' ' + TR('diamonds', 'diamond')
    : ((RB.SHOP.items[it.ref] || {}).full || it.ref);

  /* ---------- premium ownership follows the server items ---------- */
  FT.adjOwn = map => { const out = Object.assign({}, map || {});
    for (const sku in out) if (FT.wrapped[out[sku]]) delete out[sku];                     /* wrapped: the server item decides */
    for (const it of FT.items.values()) if (it.kind === 'premium' && RB.SHOP.items[it.ref]) out[it.ref] = it.id;
    return out; };
  async function checkWrapped() { const raw = RB.SHOP.rawOwn || {}; let ch = false;
    for (const sku in raw) { const g = raw[sku]; if (FT.wrapped[g] !== undefined) continue;
      try { const s = await m().getDoc(ref('items', 'g_' + g)); FT.wrapped[g] = s.exists(); ch = ch || s.exists(); } catch (e) {} }
    if (ch && RB.SHOP.reOwn) RB.SHOP.reOwn(); }

  /* ---------- live data ---------- */
  function stop() { for (const f of FT.un) { try { f(); } catch (e) {} } FT.un = []; FT.items.clear(); FT.trades.clear(); FT.uid = ''; FT.rules = -1; FT.firstT = true; FT.wrapped = {}; }
  function start() { const u = me(); if (!u || !CLOUD.db || !m().onSnapshot) return; FT.uid = u;
    try { FT.un.push(m().onSnapshot(m().query(m().collection(CLOUD.db, 'items'), m().where('owner', '==', u)), s => { if (FT.uid !== u) return; FT.rules = 7; const L = new Map();
        s.forEach(d => L.set(d.id, Object.assign({ id: d.id }, d.data()))); FT.items = L; if (RB.SHOP.reOwn) RB.SHOP.reOwn(); sweep(); refresh(); },
      e => { if (FT.uid === u && denied(e)) { FT.rules = 0; refresh(); } })); } catch (e) {}
    for (const side of ['a', 'b']) try { FT.un.push(m().onSnapshot(m().query(m().collection(CLOUD.db, 'trades'), m().where(side, '==', u)), s => { if (FT.uid !== u) return;
        s.docChanges().forEach(ch => { const t = Object.assign({ id: ch.doc.id }, ch.doc.data()); if (ch.type === 'removed') FT.trades.delete(t.id); else FT.trades.set(t.id, t);
          if (side === 'b' && t.st === 'open' && !FT.seen[t.id]) { FT.seen[t.id] = 1; if (!FT.firstT) { const f = FR.list.get(t.a); UI.toast(TR('Trade offer', 'Tawaran dagang'), TR('From ', 'Dari ') + ((f && f.name) || '?')); try { AU.sfx('warn'); } catch (x) {} } } });
        if (side === 'b') FT.firstT = false; loadOther(); refresh(); }, () => {})); } catch (e) {}
    setTimeout(checkWrapped, 2500); }
  { const ac0 = CLOUD.authChange; CLOUD.authChange = function (u) { const prev = this.user && this.user.uid; const r = ac0.apply(this, arguments);
      try { if ((u && u.uid) !== prev) { stop(); if (u) setTimeout(start, 700); } } catch (e) {} return r; }; }
  if (CLOUD.user) setTimeout(start, 1000);
  { const fg = RB.SHOP.fetchGrants; RB.SHOP.fetchGrants = async function () { const r = await fg.apply(this, arguments); checkWrapped(); return r; }; }
  const refresh = () => { UI.refreshIf('ftv'); UI.refreshIf('ftr'); UI.refreshIf('ffr'); };
  /* the other side's offered items (readable while they sit in a trade with me) */
  async function loadOther() { const t = FT.trades.get(FT.cur); if (!t) return; const ids = (t.a === me() ? t.ib : t.ia) || [];
    for (const id of ids) if (!FT.other.has(id) || FT.other.get(id).lock !== t.id) try { const s = await m().getDoc(ref('items', id)); if (s.exists()) FT.other.set(id, Object.assign({ id }, s.data())); } catch (e) {}
    UI.refreshIf('ftr'); }
  /* recovery: my items locked to a trade that is closed (or gone, or idle for 30 minutes) are freed */
  let sweeping = false;
  async function sweep() { if (sweeping) return; sweeping = true;
    try { for (const it of FT.items.values()) { if (!it.lock) continue; const t = FT.trades.get(it.lock);
        const live = x => x && x.st === 'open' && ((x.a === me() ? x.ia : x.ib) || []).includes(it.id) && Date.now() - ms(x.up) < 1800000;
        if (live(t)) continue;
        /* the local copy can lag behind (the item lock arrives before the trade change): ask the server first */
        try { const s = await m().getDoc(ref('trades', it.lock)); if (s.exists() && live(s.data())) continue; } catch (e) { continue; }
        try { await m().updateDoc(ref('items', it.id), { lock: null }); } catch (e) {} } } finally { sweeping = false; } }

  /* ---------- vault actions ---------- */
  FT.deposit = async function (kind, n) { n = Math.floor(+n || 0); if (!(n > 0)) throw { message: TR('Enter an amount.', 'Masukkan jumlah.') };
    const have = kind === 'gold' ? (SAVE.gold | 0) : dia(); if (n > have) throw { message: TR('Not enough in your save.', 'Jumlah di save tidak cukup.') };
    const s = await m().getDoc(ref('depo', me())), o = s.exists() ? s.data() : null, same = o && o.day === wibDay(), g0 = same ? o.g | 0 : 0, d0 = same ? o.d | 0 : 0;
    if (kind === 'gold' ? g0 + n > LIM.gold : d0 + n > LIM.dia) throw { message: TR('Daily limit: ', 'Batas harian: ') + (kind === 'gold' ? LIM.gold.toLocaleString() + ' gold' : LIM.dia + ' diamond') + TR(' (left today: ', ' (sisa hari ini: ') + (kind === 'gold' ? LIM.gold - g0 : LIM.dia - d0) + ')' };
    if (kind === 'gold') SAVE.gold -= n; else addDia(-n); save();
    const SV = m().serverTimestamp(), b = m().writeBatch(CLOUD.db);
    b.set(ref('items', rid('D')), { owner: me(), kind, ref: '', n, lock: null, at: SV, src: 'dep', g: '' });
    b.set(ref('depo', me()), { t: SV, day: wibDay(), g: kind === 'gold' ? g0 + n : g0, d: kind === 'dia' ? d0 + n : d0 });
    try { await b.commit(); } catch (e) { if (kind === 'gold') SAVE.gold += n; else addDia(n); save(); throw denied(e) ? { message: TR('Not accepted by the server. Wait a few seconds and try again.', 'Ditolak server. Tunggu beberapa detik lalu coba lagi.') } : e; } };
  FT.withdraw = async function (id) { const it = FT.items.get(id); if (!it || it.lock || !['gold', 'dia'].includes(it.kind)) return;
    await m().deleteDoc(ref('items', id)); if (it.kind === 'gold') SAVE.gold += it.n | 0; else addDia(it.n | 0); save(); };
  FT.wrap = async function (sku) { const g = (RB.SHOP.rawOwn || {})[sku]; if (!g) throw { message: TR('Not your purchase.', 'Bukan pembelianmu.') };
    await m().setDoc(ref('items', 'g_' + g), { owner: me(), kind: 'premium', ref: sku, n: 1, lock: null, at: m().serverTimestamp(), src: 'shop', g: me() }); FT.wrapped[g] = true; };

  /* ---------- trade actions ---------- */
  const openWith = o => [...FT.trades.values()].find(t => t.st === 'open' && ((t.a === me() && t.b === o) || (t.b === me() && t.a === o)));
  FT.create = async function (o, ids) { if ((FR.list.get(o) || {}).st !== 'ok') throw { message: TR('Trade only with friends.', 'Dagang hanya dengan teman.') };
    const tid = rid('T'), SV = m().serverTimestamp(), b = m().writeBatch(CLOUD.db);
    b.set(ref('trades', tid), { a: me(), b: o, ia: ids, ib: [], okA: false, okB: false, v: 1, st: 'open', at: SV, up: SV });
    for (const id of ids) b.update(ref('items', id), { lock: tid }); await b.commit(); return tid; };
  /* change my side: a transaction, so a change by the other side in between is never overwritten */
  FT.setSide = async function (tid, ids) { const tr = ref('trades', tid);
    await m().runTransaction(CLOUD.db, async tx => { const s = await tx.get(tr); if (!s.exists()) throw { message: '?' }; const t = s.data(); if (t.st !== 'open') throw { message: TR('This trade is closed.', 'Dagangan ini sudah ditutup.') };
      const k = t.a === me() ? 'ia' : 'ib', old = t[k] || [];
      tx.update(tr, { [k]: ids, v: (t.v | 0) + 1, okA: false, okB: false, up: m().serverTimestamp() });
      for (const id of ids) if (!old.includes(id)) tx.update(ref('items', id), { lock: tid });
      for (const id of old) if (!ids.includes(id)) tx.update(ref('items', id), { lock: null }); }); };
  FT.confirm = async function (tid, v) { const tr = ref('trades', tid);
    await m().runTransaction(CLOUD.db, async tx => { const s = await tx.get(tr), t = s.data(); if (!t || t.st !== 'open') throw { message: TR('This trade is closed.', 'Dagangan ini sudah ditutup.') };
      if ((t.v | 0) !== v) throw { message: TR('The offer just changed. Check it again.', 'Tawaran baru saja berubah. Periksa lagi.') };
      tx.update(tr, { [t.a === me() ? 'okA' : 'okB']: true, up: m().serverTimestamp() }); }); };
  FT.exchange = async function (tid) { const tr = ref('trades', tid);
    await m().runTransaction(CLOUD.db, async tx => { const s = await tx.get(tr), t = s.data(); if (!t || t.st !== 'open') throw { message: TR('This trade is closed.', 'Dagangan ini sudah ditutup.') };
      if (!t.okA || !t.okB) throw { message: TR('Both of you must confirm first.', 'Kalian berdua harus konfirmasi dulu.') };
      tx.update(tr, { st: 'done', up: m().serverTimestamp() });
      for (const id of t.ia || []) tx.update(ref('items', id), { owner: t.b, lock: null });
      for (const id of t.ib || []) tx.update(ref('items', id), { owner: t.a, lock: null }); }); };
  FT.cancel = async function (tid) { await m().updateDoc(ref('trades', tid), { st: 'cancel', up: m().serverTimestamp() }); setTimeout(sweep, 600); };

  /* ---------- screens ---------- */
  const back = () => `<div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div>`;
  const busy = async (f, ok) => { if (FT.busy) return; FT.busy = true; FT.err = ''; refresh(); try { await f(); if (ok) UI.toast(TR('Trade', 'Dagang'), ok); } catch (e) { FT.err = (e && e.message) || String(e); UI.toast(TR('Trade', 'Dagang'), FT.err); } FT.busy = false; refresh(); };
  const val = id => { const el = D.getElementById(id); return el ? el.value : ''; };
  function gate(head) { if (!me()) return `${head}<p class="hint">${TR('Sign in first.', 'Login dulu.')}</p>`; if (FT.rules === 0) return `${head}<p class="hint px-err">${TR('The server rules for trading are not active yet (firestore.rules fase2.7).', 'Aturan server untuk dagang belum aktif (firestore.rules fase2.7).')}</p>`; return ''; }
  UI.S.ftv = function () { const head = hd('chest', TR('TRADE VAULT', 'GUDANG DAGANG')); const g = gate(head); if (g) return `<div class="panel wide pxs ftv">${g}${back()}</div>`;
    const L = [...FT.items.values()].sort((a, b) => ms(b.at) - ms(a.at)), raw = RB.SHOP.rawOwn || {};
    let h = `<p class="hint">${TR('Only items recorded by the server can be traded: gold and diamonds moved here from your save, and Premium Shop purchases. Daily limit: 200,000 gold and 1,000 diamonds.', 'Hanya item yang tercatat server yang bisa diperdagangkan: gold dan diamond yang dipindah dari save, serta pembelian Premium Shop. Batas harian: 200.000 gold dan 1.000 diamond.')}</p>`;
    const dep = (k, id, lab, have, ml) => `<div class="ftdep"><label for="${id}">${lab} <small>(${TR('you have', 'punya')} ${have.toLocaleString()})</small></label><input id="${id}" inputmode="numeric" maxlength="${ml}"><button class="pri" data-a="ftdep:${k}" ${FT.busy ? 'disabled' : ''}>${TR('Move', 'Pindahkan')}</button></div>`;
    h += dep('gold', 'ft_g', 'Gold', SAVE.gold | 0, 7) + dep('dia', 'ft_d', 'Diamond', dia(), 5);
    h += `<h3>${TR('In the vault', 'Di gudang')}</h3>` + (L.length ? L.map(it => `<div class="px-arow"><div class="tx"><b>${E(itemName(it))}</b><small>${it.lock ? TR('in a trade', 'sedang ditawarkan') : TR('free', 'bebas')}</small></div><div class="acts">${!it.lock && it.kind !== 'premium' ? `<button data-a="ftwd:${E(it.id)}">${TR('Back to save', 'Kembalikan ke save')}</button>` : ''}</div></div>`).join('') : `<p class="hint">${TR('Empty.', 'Kosong.')}</p>`);
    const wr = Object.keys(raw).filter(sku => !FT.wrapped[raw[sku]] && RB.SHOP.items[sku]);
    if (wr.length) h += `<h3>${TR('Premium purchases', 'Pembelian premium')}</h3>` + wr.map(sku => `<div class="px-arow"><div class="tx"><b>${E(RB.SHOP.items[sku].full)}</b><small>${TR('bound to this account', 'terikat ke akun ini')}</small></div><div class="acts"><button data-a="ftwrap:${E(sku)}">${TR('Make tradeable', 'Jadikan bisa didagangkan')}</button></div></div>`).join('');
    return `<div class="panel wide pxs ftv">${head}<div class="px-abody">${h}${FT.err ? `<p class="hint px-err">${E(FT.err)}</p>` : ''}</div>${back()}</div>`; };
  UI.S.ftr = function () { const o = FT.with, f = FR.list.get(o) || { name: '?' }, head = hd('chest', TR('TRADE WITH ', 'DAGANG DENGAN ') + f.name); const g = gate(head); if (g) return `<div class="panel wide pxs ftr">${g}${back()}</div>`;
    const t = FT.trades.get(FT.cur); const free = [...FT.items.values()].filter(it => !it.lock || (t && it.lock === t.id));
    if (!t || t.st !== 'open') { const done = t && t.st === 'done' ? `<p class="hint">${TR('Exchange complete.', 'Pertukaran selesai.')}</p>` : t && t.st === 'cancel' ? `<p class="hint">${TR('This trade was cancelled.', 'Dagangan ini dibatalkan.')}</p>` : '';
      return `<div class="panel wide pxs ftr">${head}<div class="px-abody">${done}<p class="hint">${TR('Pick up to 3 vault items to offer, then open the trade.', 'Pilih maksimal 3 item gudang untuk ditawarkan, lalu buka dagangan.')}</p>${free.length ? free.map(it => `<label class="ftpick"><input type="checkbox" value="${E(it.id)}"> ${E(itemName(it))}</label>`).join('') : `<p class="hint">${TR('Your vault is empty. Move gold or diamonds there first.', 'Gudangmu kosong. Pindahkan gold atau diamond dulu.')}</p>`}
        <div class="row"><button class="pri" data-a="ftnew" ${FT.busy ? 'disabled' : ''}>${TR('Open trade', 'Buka dagangan')}</button><button data-a="ftv">${TR('Vault', 'Gudang')}</button></div>${FT.err ? `<p class="hint px-err">${E(FT.err)}</p>` : ''}</div>${back()}</div>`; }
    const iamA = t.a === me(), mine = (iamA ? t.ia : t.ib) || [], theirs = (iamA ? t.ib : t.ia) || [], okMe = iamA ? t.okA : t.okB, okThem = iamA ? t.okB : t.okA;
    const side = (ids, src) => ids.length ? ids.map(id => `<li>${E(itemName(src.get(id) || { kind: '?', ref: id }))}</li>`).join('') : `<li class="hint">${TR('nothing', 'kosong')}</li>`;
    const pick = free.map(it => `<label class="ftpick"><input type="checkbox" value="${E(it.id)}" ${mine.includes(it.id) ? 'checked' : ''}> ${E(itemName(it))}</label>`).join('');
    return `<div class="panel wide pxs ftr">${head}<div class="px-abody"><div class="ftsides"><div><b>${TR('You give', 'Kamu beri')} ${okMe ? '✓' : ''}</b><ul>${side(mine, FT.items)}</ul></div><div><b>${E(f.name)} ${TR('gives', 'memberi')} ${okThem ? '✓' : ''}</b><ul>${side(theirs, FT.other)}</ul></div></div>
      <details><summary>${TR('Change my offer', 'Ubah tawaranku')}</summary>${pick || `<p class="hint">${TR('Vault empty.', 'Gudang kosong.')}</p>`}<div class="row"><button data-a="ftside">${TR('Save offer', 'Simpan tawaran')}</button></div></details>
      <p class="hint">${TR('Any change clears both confirmations. Nothing moves until both confirm and one of you presses Exchange.', 'Setiap perubahan menghapus kedua konfirmasi. Tidak ada yang berpindah sampai keduanya konfirmasi dan salah satu menekan Tukar.')}</p>
      <div class="row">${okMe ? '' : `<button class="pri" data-a="ftok">${TR('Confirm', 'Konfirmasi')}</button>`}${t.okA && t.okB ? `<button class="pri" data-a="ftgo">${TR('Exchange now', 'Tukar sekarang')}</button>` : ''}<button class="danger" data-a="ftcan">${TR('Cancel trade', 'Batalkan')}</button></div>${FT.err ? `<p class="hint px-err">${E(FT.err)}</p>` : ''}</div>${back()}</div>`; };
  const picked = () => [...D.querySelectorAll('.ftpick input:checked')].map(x => x.value);
  Object.assign(UIX, {
    ftv() { this.go('ftv'); },
    ftdep(k) { const n = val(k === 'gold' ? 'ft_g' : 'ft_d'); busy(() => FT.deposit(k, n), TR('Moved to the vault.', 'Dipindah ke gudang.')); },
    ftwd(id) { busy(() => FT.withdraw(id), TR('Back in your save.', 'Kembali ke save.')); },
    ftwrap(sku) { RB.confirm(TR('Make this purchase tradeable? From now on its owner is decided by the trade vault.', 'Jadikan pembelian ini bisa didagangkan? Mulai sekarang pemiliknya ditentukan gudang dagang.'), () => busy(() => FT.wrap(sku), TR('Now tradeable.', 'Sekarang bisa didagangkan.')), TR('Yes', 'Ya')); },
    fftrade(o) { FT.with = o; const t = openWith(o); FT.cur = t ? t.id : ''; FT.err = ''; loadOther(); this.go('ftr'); },
    ftnew() { const ids = picked(); if (!ids.length || ids.length > 3) { UI.toast(TR('Trade', 'Dagang'), TR('Pick 1 to 3 items.', 'Pilih 1 sampai 3 item.')); return; } busy(async () => { FT.cur = await FT.create(FT.with, ids); }, TR('Offer sent.', 'Tawaran dikirim.')); },
    ftside() { const ids = picked(); if (ids.length > 3) { UI.toast(TR('Trade', 'Dagang'), TR('3 items at most.', 'Maksimal 3 item.')); return; } busy(() => FT.setSide(FT.cur, ids)); },
    ftok() { const t = FT.trades.get(FT.cur); if (t) busy(() => FT.confirm(t.id, t.v | 0), TR('Confirmed.', 'Dikonfirmasi.')); },
    ftgo() { busy(() => FT.exchange(FT.cur), TR('Exchange complete.', 'Pertukaran selesai.')); },
    ftcan() { busy(() => FT.cancel(FT.cur), TR('Cancelled.', 'Dibatalkan.')); },
  });
  /* entries: a Trade button on each friend, the vault on the friends screen */
  { const s0 = UI.S.ffr; UI.S.ffr = function () { let h = s0.apply(this, arguments);
      h = h.replace(/<button class="pri" data-a="ffchat:([^"]+)">Chat<\/button>/g, (x, id) => x + `<button data-a="fftrade:${id}">${TR('Trade', 'Dagang')}${openWith(id) ? ' •' : ''}</button>`);
      const k = h.lastIndexOf('<div class="row end">'); if (me() && k > 0) h = h.slice(0, k) + `<div class="row"><button data-a="ftv">${img('chest', 'bi')}${TR('Trade vault', 'Gudang dagang')}</button></div>` + h.slice(k);
      return h; }; }
  const st = D.createElement('style'); st.textContent = `.ftr .ftsides{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ftr .ftsides ul{margin:4px 0;padding-left:16px}.ftpick{display:block;margin:4px 0}.ftr details{margin:6px 0}.ftdep{display:grid;grid-template-columns:minmax(120px,1fr) minmax(90px,1.2fr) auto;gap:8px;align-items:center;margin:6px 0}.ftdep input{min-width:0}`; D.head.appendChild(st);
})();
