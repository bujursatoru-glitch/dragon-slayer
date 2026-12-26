/* =====================================================================
   DRAGON-SLAYER fase2.6: friends and private chat
   - friends/{uid}/list/{other}: {st: 'out' | 'in' | 'ok' | 'blk', name, at}
   - chats/{a_b}: {m: [a, b], last: {by, x, t}, ls: {uid: t}, rd: {uid: t}}; messages in chats/{a_b}/msgs
   - firestore.rules (fase2.6) decide every write: only the two members read a chat, both must be friends
     to write, one message per second per sender, no links, at most 300 characters, names must be the
     registered usernames. This file adds a word filter and a send limit on top, shows the screens and
     raises the notifications.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof CLOUD === 'undefined' || typeof UI === 'undefined' || typeof UIX === 'undefined') return;
  const D = document, TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FR = window.FR = { list: new Map(), chats: new Map(), uid: '', un: [], open: '', msgs: [], unM: null, msgFor: '', tab: 'fr', busy: false,
    rules: -1, err: '', draft: '', addName: '', firstF: true, firstC: true, seenIn: {}, seenT: {}, sent: [], rdT: 0 };
  const m = () => CLOUD.m, me = () => (CLOUD.user && CLOUD.user.uid) || '';
  const ref = (...p) => CLOUD.m.doc(CLOUD.db, ...p);
  const cidOf = (a, b) => a < b ? a + '_' + b : b + '_' + a;
  const ms = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : (v.seconds ? v.seconds * 1000 : 0);
  const myName = () => { try { return (window.ACCT && ACCT.username && ACCT.username(CLOUD.user)) || ''; } catch (e) { return ''; } };
  const denied = e => /permission/i.test(String(e && (e.code || e.message)));
  const sfx = k => { try { AU.sfx(k); } catch (e) {} };
  const wibDay = () => Math.floor((Date.now() + 25200000) / 86400000);

  /* ---------- words: masked before sending and again when shown ---------- */
  const BAD = ['anjing', 'anjg', 'bangsat', 'bajingan', 'brengsek', 'kontol', 'memek', 'ngentot', 'entot', 'jancok', 'jancuk', 'asu', 'goblok', 'goblog', 'tolol', 'kampret',
    'keparat', 'taik', 'pepek', 'perek', 'lonte', 'pelacur', 'sundal', 'bego', 'idiot', 'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'pussy',
    'cunt', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'retard'];
  const BADRE = new RegExp('(^|[^a-z0-9])(' + BAD.join('|') + ')(?=[^a-z0-9]|$)', 'gi');
  const mask = s => String(s).replace(BADRE, (w, a, b) => a + b[0] + '*'.repeat(b.length - 1));
  const LINK = /(https?:|www\.|[a-z0-9-]+\.(com|net|org|id|io|xyz|me|gg|ly|co|app|site)([^a-z0-9]|$))/i;   /* the rules refuse the same */
  FR.mask = mask;

  /* ---------- live data ---------- */
  function stop() { for (const f of FR.un) { try { f(); } catch (e) {} } FR.un = []; closeMsgs(); FR.list.clear(); FR.chats.clear(); FR.uid = ''; FR.firstF = FR.firstC = true; FR.rules = -1; badge(); }
  function start() {
    const u = me(); if (!u || !CLOUD.db || !CLOUD.m || !m().onSnapshot) return; FR.uid = u;
    try { FR.un.push(m().onSnapshot(m().collection(CLOUD.db, 'friends', u, 'list'), s => { if (FR.uid !== u) return; FR.rules = 6; const L = new Map();
        s.forEach(d => L.set(d.id, Object.assign({ uid: d.id }, d.data())));
        for (const [id, f] of L) if (f.st === 'in' && !FR.seenIn[id]) { FR.seenIn[id] = 1; if (!FR.firstF) { UI.toast(TR('Friend request', 'Permintaan teman'), TR('From ', 'Dari ') + mask(f.name)); sfx('warn'); } }
        FR.list = L; FR.firstF = false; badge(); UI.refreshIf('ffr'); if (UI.cur === 'fchat') paintHead(); },
      e => { if (FR.uid !== u) return; FR.rules = denied(e) ? 0 : FR.rules; FR.err = (e && e.code) || ''; UI.refreshIf('ffr'); })); } catch (e) { console.warn('[FR] friends', e); }
    try { FR.un.push(m().onSnapshot(m().query(m().collection(CLOUD.db, 'chats'), m().where('m', 'array-contains', u)), s => { if (FR.uid !== u) return; const L = new Map();
        s.forEach(d => L.set(d.id, Object.assign({ id: d.id }, d.data())));
        for (const [id, c] of L) { const l = c.last || {}, t = ms(l.t); if (!l.by || l.by === u || t <= (FR.seenT[id] || 0)) continue; FR.seenT[id] = t;
          if (!FR.firstC && FR.open !== id && !muted(id)) { const o = (c.m || []).find(x => x !== u), f = FR.list.get(o); UI.toast((f && f.name) || TR('Message', 'Pesan'), mask(l.x || '')); sfx('warn'); } }
        FR.chats = L; FR.firstC = false; badge(); UI.refreshIf('ffr'); if (FR.open && L.has(FR.open) && FR.msgFor !== FR.open) openMsgs(FR.open); if (FR.open) markRead(); },
      e => { if (FR.uid !== u) return; if (denied(e)) FR.rules = 0; })); } catch (e) { console.warn('[FR] chats', e); }
  }
  { const ac0 = CLOUD.authChange; CLOUD.authChange = function (u) { const prev = this.user && this.user.uid; const r = ac0.apply(this, arguments);
      try { if ((u && u.uid) !== prev) { stop(); if (u) setTimeout(start, 600); } } catch (e) { console.warn('[FR] auth', e); } return r; }; }
  if (CLOUD.user) setTimeout(start, 900);

  /* ---------- unread and badge ---------- */
  const MKEY = () => 'ds_fmute_' + me();
  const mutes = () => { try { return JSON.parse(localStorage.getItem(MKEY()) || '{}') || {}; } catch (e) { return {}; } };
  const muted = id => !!mutes()[id];
  const unread = c => { const u = me(), l = (c && c.last) || {}; return !!l.by && l.by !== u && ms(l.t) > ms((c.rd || {})[u]); };
  FR.count = () => { let n = 0; for (const f of FR.list.values()) if (f.st === 'in') n++; for (const c of FR.chats.values()) if (unread(c) && !muted(c.id)) n++; return n; };
  function badge() { try { const n = FR.count(), el = D.querySelector('.dsQb.ffq i'); if (el) { el.textContent = n > 9 ? '9+' : String(n); el.style.display = n ? '' : 'none'; } else if (UI.cur === 'title') UI.refreshIf('title'); } catch (e) {} }

  /* ---------- friends ---------- */
  const busy = async (f, ok) => { if (FR.busy) return; FR.busy = true; FR.err = ''; UI.refreshIf('ffr');
    try { await f(); if (ok) UI.toast(TR('Friends', 'Teman'), ok); } catch (e) { FR.err = (e && e.message) || String(e); UI.toast(TR('Friends', 'Teman'), FR.err); }
    FR.busy = false; UI.refreshIf('ffr'); };
  FR.request = async function (name) {
    const u = me(), mine = myName(); name = String(name || '').trim();
    if (!u) throw { message: TR('Sign in first.', 'Login dulu.') };
    if (!mine) throw { message: TR('This account has no username yet.', 'Akun ini belum punya username.') };
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) throw { message: TR('Write the exact username (3-16 letters, numbers or _).', 'Tulis username persis (3-16 huruf, angka, atau _).') };
    const s = await m().getDoc(ref('usernames', name.toLowerCase())); if (!s.exists()) throw { message: TR('No player has that username.', 'Tidak ada pemain dengan username itu.') };
    const o = s.data().uid, oname = s.data().name || name; if (o === u) throw { message: TR('That is your own account.', 'Itu akunmu sendiri.') };
    const cur = FR.list.get(o);
    if (cur && cur.st === 'ok') throw { message: TR('You are already friends.', 'Kalian sudah berteman.') };
    if (cur && cur.st === 'out') throw { message: TR('Request already sent.', 'Permintaan sudah dikirim.') };
    if (cur && cur.st === 'in') return FR.accept(o);
    if (cur && cur.st === 'blk') throw { message: TR('Unblock this player first.', 'Buka blokir pemain ini dulu.') };
    /* my own username must be in the index (the rules check it): an account whose index entry is missing gets it now */
    const k = mine.toLowerCase(), own = await m().getDoc(ref('usernames', k));
    if (!own.exists()) { const r = await ACCT.claim(CLOUD.user, mine); if (r !== 'ok') throw { message: TR('Your username could not be confirmed. Try again later.', 'Username-mu belum bisa dipastikan. Coba lagi nanti.') }; }
    else if (own.data().uid !== u) throw { message: TR('Your username belongs to another account.', 'Username-mu tercatat milik akun lain.') };
    const fm = await m().getDoc(ref('fmeta', u)), f0 = fm.exists() ? fm.data() : null, day = wibDay();
    const n = f0 && f0.day === day ? (f0.n | 0) + 1 : 1; if (n > 30) throw { message: TR('30 requests a day at most. Try again tomorrow.', 'Maksimal 30 permintaan sehari. Coba lagi besok.') };
    const SV = m().serverTimestamp(), b = m().writeBatch(CLOUD.db);
    b.set(ref('friends', u, 'list', o), { st: 'out', name: oname, at: SV }); b.set(ref('friends', o, 'list', u), { st: 'in', name: mine, at: SV }); b.set(ref('fmeta', u), { t: SV, day, n });
    try { await b.commit(); } catch (e) { if (denied(e)) throw { message: TR('The request could not be sent to this player. Wait a few seconds and try again.', 'Permintaan tidak bisa dikirim ke pemain ini. Tunggu beberapa detik lalu coba lagi.') }; throw e; }
  };
  FR.accept = async function (o) { const u = me(), f = FR.list.get(o); if (!f || f.st !== 'in') return; const SV = m().serverTimestamp(), b = m().writeBatch(CLOUD.db);
    b.set(ref('friends', u, 'list', o), { st: 'ok', name: f.name, at: SV }); b.set(ref('friends', o, 'list', u), { st: 'ok', name: myName(), at: SV }); await b.commit(); };
  /* decline, cancel, remove: both entries go; if the other side's entry cannot be removed (their block), only mine goes */
  FR.drop = async function (o) { const u = me(), b = m().writeBatch(CLOUD.db); b.delete(ref('friends', u, 'list', o)); b.delete(ref('friends', o, 'list', u));
    try { await b.commit(); } catch (e) { if (!denied(e)) throw e; await m().deleteDoc(ref('friends', u, 'list', o)); } };
  FR.block = async function (o) { const u = me(), f = FR.list.get(o) || {}, SV = m().serverTimestamp(), b = m().writeBatch(CLOUD.db);
    b.set(ref('friends', u, 'list', o), { st: 'blk', name: String(f.name || '').slice(0, 24), at: SV }); b.delete(ref('friends', o, 'list', u));
    try { await b.commit(); } catch (e) { if (!denied(e)) throw e; await m().setDoc(ref('friends', u, 'list', o), { st: 'blk', name: String(f.name || '').slice(0, 24), at: SV }); } };
  FR.unblock = async function (o) { await m().deleteDoc(ref('friends', me(), 'list', o)); };

  /* ---------- chat ---------- */
  function closeMsgs() { if (FR.unM) { try { FR.unM(); } catch (e) {} } FR.unM = null; FR.msgs = []; FR.msgFor = ''; }
  function openMsgs(cid) { closeMsgs(); FR.msgFor = cid; const q = m().query(m().collection(CLOUD.db, 'chats', cid, 'msgs'), m().orderBy('at', 'desc'), m().limit(60));
    try { FR.unM = m().onSnapshot(q, s => { if (FR.msgFor !== cid) return; const L = []; s.forEach(d => L.push(Object.assign({ id: d.id }, d.data()))); L.reverse(); FR.msgs = L; paintMsgs(); markRead(); },
      e => { console.warn('[FR] messages', e && e.code); }); } catch (e) { console.warn('[FR] messages', e); } }
  function markRead() { const cid = FR.open, c = FR.chats.get(cid); if (!cid || !c || !unread(c) || D.hidden) return; if (Date.now() - FR.rdT < 1500) { clearTimeout(FR.rdTm); FR.rdTm = setTimeout(markRead, 1600); return; }
    FR.rdT = Date.now(); m().setDoc(ref('chats', cid), { rd: { [me()]: m().serverTimestamp() } }, { merge: true }).catch(e => console.warn('[FR] read', e && e.code)); }
  FR.send = async function (o, text) {
    const u = me(); let x = String(text || '').replace(/\s+$/, '').replace(/^\s+/, ''); if (!x) return false;
    if (x.length > 300) throw { message: TR('300 characters at most.', 'Maksimal 300 karakter.') };
    if (LINK.test(x)) throw { message: TR('Links cannot be sent in chat.', 'Tautan tidak boleh dikirim di chat.') };
    const now = Date.now(); FR.sent = FR.sent.filter(s => now - s.t < 20000);
    if (FR.sent.some(s => s.x === x && now - s.t < 15000)) throw { message: TR('You just sent that.', 'Pesan itu baru saja dikirim.') };
    if (FR.sent.length >= 6) throw { message: TR('Slow down a little.', 'Pelan-pelan dulu, ya.') };
    const last = FR.sent[FR.sent.length - 1]; if (last && now - last.t < 1100) await new Promise(r => setTimeout(r, 1100 - (now - last.t)));
    x = mask(x); const cid = cidOf(u, o), pair = [u, o].sort(), SV = m().serverTimestamp(), mid = 'M' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const b = m().writeBatch(CLOUD.db);
    b.set(ref('chats', cid), { m: pair, last: { by: u, x: x.slice(0, 80), t: SV }, ls: { [u]: SV }, rd: { [u]: SV } }, { merge: true });
    b.set(ref('chats', cid, 'msgs', mid), { by: u, x, at: SV });
    FR.sent.push({ x: String(text).trim(), t: Date.now() });
    try { await b.commit(); } catch (e) { if (denied(e)) throw { message: FR.list.get(o) && FR.list.get(o).st === 'ok' ? TR('Not sent. Wait a moment and try again.', 'Belum terkirim. Tunggu sebentar lalu coba lagi.') : TR('You can only chat with friends.', 'Chat hanya dengan teman.') }; throw e; }
    if (FR.msgFor !== cid) openMsgs(cid); return true;
  };
  FR.report = async function (mid) { const cid = FR.open, msg = FR.msgs.find(x => x.id === mid); if (!cid || !msg || msg.by === me()) return;
    const id = 'CR' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await m().setDoc(ref('chat_reports', id), { by: me(), about: msg.by, cid, mid, x: msg.x, at: m().serverTimestamp(), status: 'new' }); };

  /* ---------- screens ---------- */
  const friendsOf = st => [...FR.list.values()].filter(f => f.st === st).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const back = () => `<div class="row end"><button data-a="back">${TR('Back', 'Kembali')}</button></div>`;   /* built at render time: the language may change */
  UI.S.ffr = function () {
    const u = me(), nm = myName(), head = hd('twin', TR('FRIENDS', 'TEMAN'), nm ? `<span class="px-acc ok">${E(nm)}</span>` : '');
    if (!u) return `<div class="panel wide pxs ffr">${head}<p class="hint">${TR('Sign in to add friends and chat with them.', 'Login untuk menambah teman dan chat dengan mereka.')}</p><div class="row end"><button class="pri" data-a="acct">${TR('Sign in', 'Login')}</button><button data-a="back">${TR('Back', 'Kembali')}</button></div></div>`;
    if (!nm) return `<div class="panel wide pxs ffr">${head}<p class="hint">${TR('Friends find each other by username, and this account has none yet. Accounts made with a username and password have one.', 'Teman saling mencari lewat username, dan akun ini belum punya. Akun yang dibuat dengan username dan password sudah punya.')}</p>${back()}</div>`;
    if (FR.rules === 0) return `<div class="panel wide pxs ffr">${head}<p class="hint px-err">${TR('The server rules for friends and chat are not active yet (firestore.rules fase2.6).', 'Aturan server untuk teman dan chat belum aktif (firestore.rules fase2.6).')}</p>${back()}</div>`;
    const ok = friendsOf('ok'), inn = friendsOf('in'), out = friendsOf('out'), blk = friendsOf('blk'), u0 = me();
    const T = [['fr', TR('Friends', 'Teman'), ok.length], ['rq', TR('Requests', 'Permintaan'), inn.length], ['add', TR('Add', 'Tambah'), 0], ['blk', TR('Blocked', 'Diblokir'), 0]];
    let body = '';
    if (FR.tab === 'fr') body = ok.length ? ok.map(f => { const c = FR.chats.get(cidOf(u0, f.uid)), un = c && unread(c) ? `<i class="wbd">!</i>` : '';
        const pv = c && c.last ? `<br>${E(c.last.by === u0 ? TR('You: ', 'Kamu: ') : '')}${E(mask(c.last.x || ''))}` : '';
        return `<div class="px-arow ffrow"><div class="tx"><b>${E(f.name)}${un}</b><small>${muted(cidOf(u0, f.uid)) ? TR('muted', 'dibisukan') + ' · ' : ''}${TR('friend', 'teman')}${pv}</small></div><div class="acts"><button class="pri" data-a="ffchat:${E(f.uid)}">Chat</button><button data-a="ffrem:${E(f.uid)}">${TR('Remove', 'Hapus')}</button></div></div>`; }).join('')
      : `<p class="hint">${TR('No friends yet. Add one in the Add tab with their username.', 'Belum ada teman. Tambahkan di tab Tambah dengan username mereka.')}</p>`;
    else if (FR.tab === 'rq') body = (inn.length ? inn.map(f => `<div class="px-arow"><div class="tx"><b>${E(f.name)}</b><small>${TR('wants to be friends', 'ingin berteman')}</small></div><div class="acts"><button class="pri" data-a="ffacc:${E(f.uid)}">${TR('Accept', 'Terima')}</button><button data-a="ffrem:${E(f.uid)}">${TR('Decline', 'Tolak')}</button><button class="danger" data-a="ffblk:${E(f.uid)}">${TR('Block', 'Blokir')}</button></div></div>`).join('') : `<p class="hint">${TR('No requests.', 'Tidak ada permintaan.')}</p>`)
      + (out.length ? `<h3>${TR('Sent', 'Terkirim')}</h3>` + out.map(f => `<div class="px-arow"><div class="tx"><b>${E(f.name)}</b><small>${TR('waiting for an answer', 'menunggu jawaban')}</small></div><div class="acts"><button data-a="ffrem:${E(f.uid)}">${TR('Cancel', 'Batalkan')}</button></div></div>`).join('') : '');
    else if (FR.tab === 'add') body = `<p class="hint">${TR('Enter your friend\'s username exactly. They see the request in their Requests tab.', 'Masukkan username temanmu persis. Permintaanmu muncul di tab Permintaan miliknya.')}</p><div class="px-form"><label>${TR('Username', 'Username')}<input id="ff_name" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" value="${E(FR.addName)}"></label></div><div class="row"><button class="pri" data-a="ffadd" ${FR.busy ? 'disabled' : ''}>${TR('Send request', 'Kirim permintaan')}</button></div><p class="hint">${TR('Your username: ', 'Username-mu: ')}<b>${E(nm)}</b></p>`;
    else body = blk.length ? blk.map(f => `<div class="px-arow"><div class="tx"><b>${E(f.name || f.uid.slice(0, 8))}</b><small>${TR('blocked: cannot send you requests or messages', 'diblokir: tidak bisa mengirim permintaan atau pesan')}</small></div><div class="acts"><button data-a="ffunb:${E(f.uid)}">${TR('Unblock', 'Buka blokir')}</button></div></div>`).join('') : `<p class="hint">${TR('Nobody is blocked.', 'Tidak ada yang diblokir.')}</p>`;
    return `<div class="panel wide pxs ffr">${head}<div class="row px-tabs">${T.map(t => `<button class="seg ${FR.tab === t[0] ? 'on' : ''}" data-a="fftab:${t[0]}">${t[1]}${t[2] ? ` <i class="wbd">${t[2]}</i>` : ''}</button>`).join('')}</div>
      <div class="px-abody">${FR.rules < 0 ? `<p class="hint">${TR('Loading…', 'Memuat…')}</p>` : body}${FR.err ? `<p class="hint px-err">${E(FR.err)}</p>` : ''}</div>${back()}</div>`; };

  const hm = t => { const d = new Date(ms(t) || Date.now()); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function msgsHTML() { const u = me(); if (!FR.msgs.length) return `<p class="hint fc-empty">${TR('No messages yet. Say hello!', 'Belum ada pesan. Sapa duluan!')}</p>`;
    return FR.msgs.map(x => `<div class="fc-m ${x.by === u ? 'me' : ''}"><span>${E(mask(x.x))}</span><small>${hm(x.at)}${x.by === u ? '' : ` · <a data-a="fcrep:${E(x.id)}">${TR('report', 'laporkan')}</a>`}</small></div>`).join(''); }
  function paintMsgs() { const el = D.getElementById('fc_msgs'); if (!el) return; const near = el.scrollHeight - el.scrollTop - el.clientHeight < 60; el.innerHTML = msgsHTML(); if (near || !FR.painted) el.scrollTop = el.scrollHeight; FR.painted = true; }
  function paintHead() { const f = FR.list.get(FR.withU), el = D.getElementById('fc_state'); if (el) el.textContent = f && f.st === 'ok' ? '' : TR('You are no longer friends: messages cannot be sent.', 'Kalian tidak berteman lagi: pesan tidak bisa dikirim.'); }
  UI.S.fchat = function () { const o = FR.withU, f = FR.list.get(o) || { name: '?' }, cid = FR.open; FR.painted = false;
    const right = `<span class="fc-act"><button data-a="fcmute">${muted(cid) ? TR('Unmute', 'Bunyikan') : TR('Mute', 'Bisukan')}</button><button class="danger" data-a="ffblk:${E(o)}">${TR('Block', 'Blokir')}</button></span>`;
    setTimeout(paintMsgs, 0);
    return `<div class="panel wide pxs fchat">${hd('twin', f.name, right)}<div id="fc_msgs" class="fc-msgs">${msgsHTML()}</div><p class="hint px-err" id="fc_state"></p>
      <div class="row fc-in"><input id="fc_in" maxlength="300" autocomplete="off" placeholder="${E(TR('Message (no links)', 'Pesan (tanpa tautan)'))}" value="${E(FR.draft)}"><button class="pri" data-a="fcsend">${TR('Send', 'Kirim')}</button></div>
      <div class="row end"><button data-a="fcback">${TR('Back', 'Kembali')}</button></div></div>`; };

  /* ---------- actions ---------- */
  Object.assign(UIX, {
    ffr() { this.go('ffr'); },
    fftab(t) { FR.tab = t; FR.err = ''; this.rerender(); },
    ffadd() { const el = D.getElementById('ff_name'), n = el ? el.value : FR.addName; busy(async () => { await FR.request(n); FR.addName = ''; FR.tab = 'rq'; }, TR('Request sent.', 'Permintaan terkirim.')); },
    ffacc(o) { busy(() => FR.accept(o), TR('You are now friends.', 'Kalian sekarang berteman.')); },
    ffrem(o) { const f = FR.list.get(o) || {}, q = f.st === 'ok' ? TR('Remove this friend?', 'Hapus teman ini?') : null; const go = () => busy(() => FR.drop(o)); if (q && window.RB && RB.confirm) RB.confirm(q, go, TR('Remove', 'Hapus')); else go(); },
    ffblk(o) { const go = () => busy(async () => { await FR.block(o); if (UI.cur === 'fchat') { closeMsgs(); FR.open = ''; UI.back(); } }, TR('Blocked.', 'Diblokir.')); if (window.RB && RB.confirm) RB.confirm(TR('Block this player? They can no longer send you requests or messages.', 'Blokir pemain ini? Dia tidak bisa lagi mengirim permintaan atau pesan.'), go, TR('Block', 'Blokir')); else go(); },
    ffunb(o) { busy(() => FR.unblock(o), TR('Unblocked.', 'Blokir dibuka.')); },
    ffchat(o) { const cid = cidOf(me(), o); FR.withU = o; FR.open = cid; FR.draft = ''; if (FR.chats.has(cid)) openMsgs(cid); else closeMsgs(); this.go('fchat'); markRead(); },
    fcback() { closeMsgs(); FR.open = ''; this.back(); },
    async fcsend() { const el = D.getElementById('fc_in'), x = el ? el.value : FR.draft; if (!x.trim()) return;
      try { if (await FR.send(FR.withU, x)) { FR.draft = ''; if (el) { el.value = ''; el.focus(); } } } catch (e) { UI.toast('Chat', (e && e.message) || String(e)); } },
    fcmute() { const k = mutes(); if (k[FR.open]) delete k[FR.open]; else k[FR.open] = 1; try { localStorage.setItem(MKEY(), JSON.stringify(k)); } catch (e) {} this.rerender(); badge(); },
    fcrep(mid) { const go = () => FR.report(mid).then(() => UI.toast('Chat', TR('Reported to the moderators.', 'Dilaporkan ke moderator.'))).catch(e => UI.toast('Chat', (e && e.message) || String(e)));
      if (window.RB && RB.confirm) RB.confirm(TR('Report this message to the moderators? They see only this message.', 'Laporkan pesan ini ke moderator? Mereka hanya melihat pesan ini.'), go, TR('Report', 'Laporkan')); else go(); },
  });
  D.addEventListener('input', e => { const t = e.target; if (!t) return; if (t.id === 'fc_in') FR.draft = t.value; else if (t.id === 'ff_name') FR.addName = t.value; }, true);
  D.addEventListener('keydown', e => { const t = e.target; if (!t || e.key !== 'Enter') return; if (t.id === 'fc_in') { e.preventDefault(); UIX.fcsend.call(UI); } else if (t.id === 'ff_name') { e.preventDefault(); UIX.ffadd.call(UI); } }, true);
  D.addEventListener('visibilitychange', () => { if (!D.hidden && FR.open) markRead(); });

  /* ---------- entries: title chip with a badge, pause menu ---------- */
  /* the title's quick row (the redesigned title): Friends with a badge for every signed-in player, Admin for staff roles */
  { const t0 = UI.S.title; UI.S.title = function () { let h = t0.apply(this, arguments); try { if (!me()) return h; const n = FR.count();
      let b = `<button class="dsQb ffq" data-a="ffr">${img('twin')}<em>${E(TR('Friends', 'Teman'))}</em><i style="${n ? '' : 'display:none'}">${n > 9 ? '9+' : n}</i></button>`;
      if (window.RB && RB.SHOP && (RB.SHOP.admin || RB.SHOP.staff) && h.indexOf('data-a="rbadm"') < 0) b += `<button class="dsQb rbq" data-a="rbadm">${img('crown')}<em>Admin</em></button>`;
      if (h.indexOf('<nav class="dsQ">') >= 0) h = h.replace('<nav class="dsQ">', '<nav class="dsQ">' + b);
      else { const k = h.indexOf('<button class="lbchip'); if (k >= 0) h = h.slice(0, k) + b.replace(/dsQb/g, 'lbchip pxchip') + h.slice(k); }
    } catch (e) { console.warn('[FR] title', e); } return h; }; }
  { const p0 = UI.S.pause; UI.S.pause = function () { const h = p0.apply(this, arguments); if (!me()) return h; const k = h.indexOf('<button data-a="go:settings"');
      return k > 0 ? h.slice(0, k) + `<button data-a="ffr">${img('twin', 'bi')}${TR('Friends', 'Teman')}</button>` + h.slice(k) : h; }; }

  /* ---------- staff: chat reports tab ---------- */
  if (window.RB && RB.AD) {
    const AD = RB.AD;
    RB.chatLoad = async function () { const q = m().query(m().collection(CLOUD.db, 'chat_reports'), m().orderBy('at', 'desc'), m().limit(100)); const s = await m().getDocs(q); const L = []; s.forEach(d => L.push(Object.assign({ id: d.id }, d.data()))); AD.data.creps = L; };
    RB.chatTab = function () { const L = AD.data.creps; if (!L) return `<p class="hint">${TR('Loading…', 'Memuat…')}</p>`;
      const head = `<p class="hint">${TR('Players report single chat messages. Private chats stay private: only the reported message is copied here.', 'Pemain melaporkan satu pesan chat. Chat pribadi tetap pribadi: hanya pesan yang dilaporkan yang tersalin ke sini.')}</p>`;
      return head + (L.length ? L.map(r => `<div class="px-arow"><div class="tx"><b>${E(mask(r.x))}</b><small>${E(String(r.about).slice(0, 10))}… · ${TR('by ', 'oleh ')}${E(String(r.by).slice(0, 10))}… · ${new Date(ms(r.at)).toLocaleString()} · ${r.status === 'done' ? TR('done', 'selesai') : TR('new', 'baru')}</small></div><div class="acts">${r.status === 'done' ? '' : `<button data-a="rbadcrdone:${E(r.id)}">${TR('Done', 'Selesai')}</button><button class="danger" data-a="rbadcrban:${E(r.id)}">${TR('Block the sender', 'Blokir pengirim')}</button>`}</div></div>`).join('') : `<p class="hint">${TR('No reports.', 'Tidak ada laporan.')}</p>`); };
    const crun = async (f, ok) => { try { await f(); UI.toast('Admin', ok); } catch (e) { UI.toast('Admin', (e && e.message) || String(e)); } try { await RB.chatLoad(); } catch (e) {} UI.refreshIf('rbadm'); };
    UIX.rbadcrdone = function (id) { crun(() => AD.write([{ ref: ref('chat_reports', id), upd: true, data: { status: 'done', by2: me(), upd: Date.now() } }], 'chatrep-done', id, ''), TR('Done.', 'Selesai.')); };
    UIX.rbadcrban = function (id) { const r = (AD.data.creps || []).find(x => x.id === id); if (!r) return;
      RB.confirm(TR('Block the account that wrote this message?', 'Blokir akun yang menulis pesan ini?'), () => crun(() => AD.write([{ ref: ref('bans', r.about), data: { why: String('chat: ' + mask(r.x)).slice(0, 120), by: me(), at: Date.now() } }, { ref: ref('chat_reports', id), upd: true, data: { status: 'done', by2: me(), upd: Date.now() } }], 'block', r.about, 'chat report ' + id), TR('Blocked.', 'Diblokir.')), TR('Block', 'Blokir')); };
    const r0 = UIX.rbadm; UIX.rbadm = function (tab) { const r = r0.apply(this, arguments); if ((tab || AD.tab) === 'chat') RB.chatLoad().then(() => UI.refreshIf('rbadm')).catch(e => { AD.lerr = (e && e.message) || String(e); UI.refreshIf('rbadm'); }); return r; };
  }

  const st = D.createElement('style'); st.id = 'f26css';
  st.textContent = `.ffr .ffrow .tx small{display:block;max-width:58vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .fchat .fc-msgs{height:calc(42 * var(--vh,1vh));min-height:110px;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 4px;display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.22);border-radius:8px}
    .fchat .fc-m{max-width:78%;align-self:flex-start;background:#2a2236;border:1px solid #4a3a5e;border-radius:10px 10px 10px 2px;padding:5px 9px;color:#f3e9d2;font-size:13px;line-height:1.35;word-break:break-word}
    .fchat .fc-m.me{align-self:flex-end;background:#3a2a14;border-color:#8a6a2a;border-radius:10px 10px 2px 10px}
    .fchat .fc-m small{display:block;font-size:10px;opacity:.65;margin-top:2px}.fchat .fc-m small a{text-decoration:underline;cursor:pointer}
    .fchat .fc-in{gap:6px;flex-wrap:nowrap}.fchat .fc-in input{flex:1;min-width:0}.fchat .fc-act{display:flex;gap:6px}.fchat .fc-act button{padding:4px 8px;font-size:11px}
    .fchat #fc_state:empty{display:none}
    .dsQb.ffq{position:relative}.dsQb.ffq i{position:absolute;top:0;right:2px;min-width:15px;height:15px;border-radius:8px;background:#e8253a;color:#fff;font-style:normal;font-size:10px;line-height:15px;text-align:center;padding:0 3px}`;
  D.head.appendChild(st);
})();
