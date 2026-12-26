/* =====================================================================
   DRAGON-SLAYER fase2.5: staff roles, audit trail, rules check, admin access
   - Roles live in Firestore roles/{uid} and are decided by firestore.rules (fase2.5):
     owner (fixed account), admin, mod, viewer. This file only reads them to show the
     right screens; the rules refuse anything a role may not do.
   - RB.RULES: 5 once the fase2.5 rules answer (roles/{uid} readable), 0 with older rules.
   - Every admin write carries admin_last/{uid} next to its admin_log line (see adWrite).
   ===================================================================== */
(function () {
  'use strict';
  if (typeof RB === 'undefined' || !RB.SHOP || !RB.AD) { console.warn('[F25] admin modules missing'); return; }
  const SHOP = RB.SHOP, AD = RB.AD, D = document;
  const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fm = () => CLOUD.m, ref = (c, id) => CLOUD.m.doc(CLOUD.db, c, id);
  const ROLE_N = { owner: ['Owner', 'Pemilik'], admin: ['Admin', 'Admin'], mod: ['Moderator', 'Moderator'], viewer: ['Viewer', 'Pemantau'] };
  RB.roleName = r => ROLE_N[r] ? TR(ROLE_N[r][0], ROLE_N[r][1]) : '';
  RB.RULES = RB.RULES || 0;
  SHOP.role = SHOP.role || ''; SHOP.staff = !!SHOP.staff;

  /* ---------- role of the signed-in account ---------- */
  async function loadRole() {
    const uid = SHOP.uid && SHOP.uid(); if (!uid || !CLOUD.db || !CLOUD.m) { SHOP.role = ''; SHOP.staff = false; return; }
    let role = '';
    try { const s = await fm().getDoc(ref('roles', uid)); if (SHOP.uid() !== uid) return; RB.RULES = 5; RB.auditMode = 1; if (s.exists()) role = String((s.data() || {}).role || ''); }
    catch (e) { if (SHOP.uid() !== uid) return; RB.RULES = /permission/i.test(String(e && (e.code || e.message))) ? 0 : RB.RULES; }
    if (!['admin', 'mod', 'viewer'].includes(role)) role = '';
    if (SHOP.isOwner(uid)) role = 'owner'; else if (SHOP.admin && !role) role = 'admin';   /* older shop_admins entry */
    if (role === 'admin') SHOP.admin = true;
    SHOP.role = role; SHOP.staff = !!role;
    try { UI.refreshIf('title'); UI.refreshIf('pause'); UI.refreshIf('rbadm'); UI.refreshIf('rbrev'); } catch (e) {}
    if (SHOP.staff) try { BOARD.publish(); } catch (e) {}                                  /* staff rows are cleared on the board */
  }
  RB.loadRole = loadRole;
  { const oa = SHOP.onAuth; SHOP.onAuth = async function () { const r = await oa.apply(this, arguments); try { if (SHOP.uid()) await loadRole(); else { SHOP.role = ''; SHOP.staff = false; } } catch (e) { console.warn('[F25] role', e); } return r; }; }
  if (CLOUD.user) setTimeout(() => loadRole().catch(() => {}), 1500);

  /* ---------- leaderboard: one write per 4 s (the rules refuse two rows within 3 s); a burst ends in one trailing write ---------- */
  if (typeof BOARD !== 'undefined' && BOARD.publish) { const p0 = BOARD.publish; let last = 0, tm = 0;
    BOARD.publish = function () { const wait = last + 4000 - Date.now();
      if (wait > 0) { clearTimeout(tm); tm = setTimeout(() => { tm = 0; BOARD.publish(); }, wait + 50); return Promise.resolve(); }
      last = Date.now(); return p0.apply(this, arguments); }; }

  /* ---------- what each role may do (the rules check the same) ---------- */
  const RANK = { viewer: 1, mod: 2, admin: 3, owner: 4 };
  const NEEDS = a => /^role|^legacy/.test(a) ? 'owner' : /^(block|unblock|board-remove|bug-|chatrep-)/.test(a) ? 'mod' : 'admin';
  RB.can = a => (RANK[SHOP.role] || 0) >= RANK[NEEDS(String(a || ''))];
  /* Audit pointer (admin_last) on or off: the fase2.5 rules require it, older rules refuse the unknown collection.
     A staff write refused for permissions is tried once more the other way; batches and transactions are atomic,
     so the refused attempt changed nothing. The mode that worked is remembered on this device. */
  RB.auditMode = (() => { try { return localStorage.getItem('ds_audit_mode') === '0' ? 0 : 1; } catch (e) { return 1; } })();
  const denied = e => /permission/i.test(String(e && (e.code || e.message)));
  const twoWay = fn => async function () {
    try { return await fn.apply(this, arguments); }
    catch (e) { if (!denied(e)) throw e; RB.auditMode = RB.auditMode ? 0 : 1;
      try { const r = await fn.apply(this, arguments); try { localStorage.setItem('ds_audit_mode', String(RB.auditMode)); } catch (x) {} return r; }
      catch (e2) { RB.auditMode = RB.auditMode ? 0 : 1; throw e2; } } };
  { const w0 = twoWay(AD.write); AD.write = async function (ops, act, target, info) {
      if (!RB.can(act)) throw { message: TR('Your role (', 'Peranmu (') + (RB.roleName(SHOP.role) || '—') + TR(') may not do this.', ') tidak boleh melakukan ini.') };
      return w0.apply(this, arguments); }; }
  if (window.M7 && M7.wa) for (const k of ['approve', 'reject', 'donDecide']) if (typeof M7.wa[k] === 'function') M7.wa[k] = twoWay(M7.wa[k]);

  /* ---------- admin access to every map (admins only, never on the leaderboard) ---------- */
  RB.admAll = () => !!(SHOP.admin && (!SAVE.set || SAVE.set.admAll !== 0));
  UIX.rbadall = function () { if (!SHOP.admin) return; SAVE.set.admAll = RB.admAll() ? 0 : 1; try { saveGame(); } catch (e) {} this.rerender(); };

  /* ---------- roles tab (owner) ---------- */
  RB.roleLoad = async function () { const m = fm(); const out = [], leg = [];
    const s = await m.getDocs(m.collection(CLOUD.db, 'roles')); s.forEach(d => out.push(Object.assign({ uid: d.id }, d.data())));
    try { const a = await m.getDocs(m.collection(CLOUD.db, 'shop_admins')); a.forEach(d => leg.push({ uid: d.id })); } catch (e) {}
    out.sort((a, b) => (RANK[b.role] || 0) - (RANK[a.role] || 0) || String(a.name).localeCompare(String(b.name)));
    AD.data.roles = out; AD.data.legacy = leg; };
  const when = v => { const ms = !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : 0; return ms ? new Date(ms).toLocaleDateString() : ''; };
  RB.roleTab = function () {
    if (SHOP.role !== 'owner') return `<p class="hint">${TR('Only the owner can change roles.', 'Hanya pemilik yang bisa mengubah peran.')}</p>`;
    if (RB.RULES < 5) return `<p class="hint px-err">${TR('The fase2.5 server rules are not active yet, so roles cannot be saved. Deploy firestore.rules first (see README).', 'Aturan server fase2.5 belum aktif, jadi peran belum bisa disimpan. Pasang firestore.rules dulu (lihat README).')}</p>`;
    const L = AD.data.roles, leg = AD.data.legacy || [];
    let h = `<p class="hint">${TR('Admin: everything except roles. Moderator: blocks, bug reports, leaderboard removals. Viewer: reads the dashboards only. Staff never appear on the leaderboard. Every change is logged.', 'Admin: semua kecuali peran. Moderator: blokir, laporan bug, hapus baris papan peringkat. Pemantau: hanya membaca dasbor. Staf tidak pernah tampil di papan peringkat. Semua perubahan dicatat.')}</p>
      <div class="px-form"><label>${TR('Account ID', 'ID akun')}<input id="rl_uid" maxlength="40" autocomplete="off"></label><label>${TR('Name', 'Nama')}<input id="rl_name" maxlength="40"></label>
      <label>${TR('Role', 'Peran')}<select id="rl_role"><option value="mod">${RB.roleName('mod')}</option><option value="viewer">${RB.roleName('viewer')}</option><option value="admin">${RB.roleName('admin')}</option></select></label></div>
      <div class="row"><button class="pri" data-a="rbadroleset">${TR('Save role', 'Simpan peran')}</button><button data-a="rbadre">${TR('Refresh', 'Muat ulang')}</button></div>`;
    if (!L) return h + `<p class="hint">${TR('Loading…', 'Memuat…')}</p>`;
    h += L.length ? L.map(r => `<div class="px-arow"><div class="tx"><b>${E(r.name || '—')}</b><small>${E(RB.roleName(r.role) || r.role)} · ${E(String(r.uid).slice(0, 12))}… · ${E(when(r.at))}</small></div><div class="acts"><button class="danger" data-a="rbadroledel:${E(r.uid)}">${TR('Remove', 'Cabut')}</button></div></div>`).join('')
      : `<p class="hint">${TR('No staff roles yet. The owner account needs none.', 'Belum ada peran staf. Akun pemilik tidak memerlukannya.')}</p>`;
    if (leg.length) h += `<h3>${TR('Older admin list (made in the console)', 'Daftar admin lama (dibuat di console)')}</h3>` + leg.map(r => `<div class="px-arow"><div class="tx"><b>${E(String(r.uid).slice(0, 14))}…</b><small>${TR('counts as admin', 'dianggap admin')}</small></div><div class="acts"><button data-a="rbadlegdel:${E(r.uid)}">${TR('Remove from old list', 'Hapus dari daftar lama')}</button></div></div>`).join('');
    return h; };
  const val = id => { const el = D.getElementById(id); return el ? String(el.value || '').trim() : ''; };
  const run = async (f, ok) => { if (AD.busy) return; AD.busy = true; try { await f(); if (ok) UI.toast('Admin', ok); } catch (e) { UI.toast('Admin', (e && e.message) || SHOP.err(e)); } AD.busy = false; try { await RB.roleLoad(); } catch (e) {} UI.refreshIf('rbadm'); };
  UIX.rbadroleset = function () { const uid = val('rl_uid'), name = val('rl_name').slice(0, 40), role = val('rl_role');
    if (!/^[A-Za-z0-9]{20,40}$/.test(uid)) { UI.toast('Admin', TR('That is not a full account ID.', 'Itu bukan ID akun lengkap.')); return; }
    if (SHOP.isOwner(uid)) { UI.toast('Admin', TR('The owner account needs no role.', 'Akun pemilik tidak perlu peran.')); return; }
    if (!['admin', 'mod', 'viewer'].includes(role)) return;
    RB.confirm(TR('Give this account the role ', 'Beri akun ini peran ') + RB.roleName(role) + '? ' + TR('Its leaderboard row is removed.', 'Barisnya di papan peringkat dihapus.'), () => run(async () => {
      await AD.write([{ ref: ref('roles', uid), data: { role, name, by: SHOP.uid(), at: fm().serverTimestamp() } }, { ref: ref('board', uid), del: true }], 'role-set', uid, role + ' ' + name); }, TR('Role saved.', 'Peran disimpan.')), TR('Save', 'Simpan')); };
  UIX.rbadroledel = function (uid) { RB.confirm(TR('Remove this staff role?', 'Cabut peran staf ini?'), () => run(async () => { await AD.write([{ ref: ref('roles', uid), del: true }], 'role-remove', uid, ''); }, TR('Role removed.', 'Peran dicabut.')), TR('Remove', 'Cabut')); };
  UIX.rbadlegdel = function (uid) { RB.confirm(TR('Remove this account from the older admin list?', 'Hapus akun ini dari daftar admin lama?'), () => run(async () => { await AD.write([{ ref: ref('shop_admins', uid), del: true }], 'legacy-remove', uid, ''); }, TR('Removed.', 'Dihapus.')), TR('Remove', 'Hapus')); };

  /* staff summary line on the admin panel: role, rules state, map access */
  { const a0 = UI.S.rbadm; UI.S.rbadm = function () { let h = a0.apply(this, arguments); try { if (SHOP.staff) {
      const v = window.FT && FT.rules === 7 ? '2.7' : window.FR && FR.rules === 6 ? '2.6' : '2.5';
      const rules = RB.RULES >= 5 ? TR('server rules fase' + v + ' active', 'aturan server fase' + v + ' aktif') : TR('server rules: older version (deploy firestore.rules)', 'aturan server: versi lama (pasang firestore.rules)');
      const acc = SHOP.admin ? `<button data-a="rbadall">${TR('All maps (admin ∞): ', 'Semua map (admin ∞): ')}${RB.admAll() ? TR('ON', 'AKTIF') : TR('OFF', 'MATI')}</button>` : '';
      const line = `<div class="row f25"><span class="px-acc ${SHOP.role === 'viewer' ? '' : 'ok'}">${E(RB.roleName(SHOP.role))}</span><span class="hint">${E(rules)}${SHOP.role === 'viewer' ? ' · ' + TR('read only', 'hanya baca') : ''}</span>${acc}</div>`;
      const k = h.indexOf('<div class="px-abody">'); if (k > 0) h = h.slice(0, k) + line + h.slice(k); } } catch (e) {} return h; }; }
  { const r0 = UIX.rbadm; UIX.rbadm = function (tab) { const r = r0.apply(this, arguments); if ((tab || AD.tab) === 'role' && SHOP.role === 'owner') RB.roleLoad().then(() => UI.refreshIf('rbadm')).catch(e => { AD.lerr = (e && e.message) || String(e); UI.refreshIf('rbadm'); }); return r; }; }

  const st = D.createElement('style'); st.id = 'f25css';
  st.textContent = `.rbadm .row.f25{align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0}.rbadm .row.f25 .hint{margin:0}`;
  D.head.appendChild(st);
})();
