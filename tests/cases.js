/* =====================================================================================
   DRAGON-SLAYER · Firestore rules test cases (shared by both test drivers)
   - every write and read the game makes, copied from the game code, must be ALLOWED
   - forged or out-of-turn requests must be DENIED
   Value helpers resolved by the driver:
     {__sv:'ts'}            serverTimestamp()
     {__now: +ms}           Date.now() + ms (a client number)
     {__ts: +ms, ns: n}     a Timestamp at now + ms (n = extra nanoseconds)
     '$P1' etc.             a user id from U
   ===================================================================================== */
const U = {
  OWNER: 'sYuXSJCAIcYncwW8naTcoy7Pw4g1',
  ADMIN: 'Aadmin00000000000000000001', LEG: 'Llegacy0000000000000000001', MOD: 'Mmod000000000000000000001',
  VIEW: 'Vview00000000000000000001', P1: 'Pone0000000000000000000001', P2: 'Ptwo0000000000000000000001',
  P3: 'Pthree00000000000000000001', P4: 'Pfour000000000000000000001', P5: 'Pfive000000000000000000001', BAN: 'Bban000000000000000000001', REV: 'Rrev000000000000000000001',
};
const SV = { __sv: 'ts' };
const now = (d = 0) => ({ __now: d });
const ts = (d = 0, ns = 0) => ({ __ts: d, ns });

const saveBody = name => ({ save: JSON.stringify({ lvl: 12, gold: 300, meta: { t: 1 } }), client: now(), updatedAt: SV, name, summary: { lvl: 12, gold: 300, prog: 3, ach: 4 }, v: 3 });
const row = (o = {}) => Object.assign({ name: 'Hunter', ch: 'sam', lvl: 20, boss: 5, surv: 3, pvpW: 2, pvpL: 1, pvp: 1025, play: 120, ach: 10, upd: now(), wk: 'w_2026_50', wkPts: 5000, mo: 'm_2026_12', moPts: 9000, updatedAt: SV }, o);
const zero = (o = {}) => row(Object.assign({ lvl: 0, boss: 0, surv: 0, pvpW: 0, pvpL: 0, pvp: 0, play: 0, ach: 0, wkPts: 0, mo: '', wk: '', moPts: 0 }, o));
const pres = { t: now(), name: 'Nick', lvl: 12, st: 14, scr: 'map', rv: false, fps: 59, dev: 'm' };
const pxOrder = (o = {}) => Object.assign({ uid: '$P1', name: 'Nick', sku: 'px_inferno_e', item: 'Pedang Inferno · Epic', tier: 'epic', amount: 15000, status: 'pending', mode: 'wa', createdAt: SV }, o);
const m7Order = (o = {}) => Object.assign({ uid: '$P1', name: 'Nick', kind: 'pack', sku: 'p60', amount: 5000, status: 'pending', gw: 'wa', createdAt: now() }, o);
const log = (id, by, act = 'test', target = '') => [{ set: 'admin_log/' + id, data: { by, byName: 'Staff', act, target, info: '', at: SV } }, { set: 'admin_last/' + by, data: { log: id, at: SV } }];
const bug = (o = {}) => Object.assign({ uid: '$P1', name: 'Nick', cat: 'gfx', text: 'Musuh tembus tembok di map 12', st: 14, stn: 'Forest 1-5', fps: 58, dev: 'HP 1080x2400 · Mozilla/5.0', gfx: 'medium', lvl: 12, rv: false, status: 'new', at: SV }, o);

const seed = {
  'roles/$ADMIN': { role: 'admin', name: 'Adm', by: '$OWNER', at: ts(-86400000) },
  'roles/$MOD': { role: 'mod', name: 'Mod', by: '$OWNER', at: ts(-86400000) },
  'roles/$VIEW': { role: 'viewer', name: 'View', by: '$OWNER', at: ts(-86400000) },
  'shop_admins/$LEG': { note: 'console' },
  'bans/$BAN': { why: 'cheat', by: '$OWNER', at: now(-86400000) },
  'reviewers/$REV': { name: 'Rev', by: '$OWNER', at: now(-86400000) },
  'saves/$P1': { save: '{}', client: now(-60000), updatedAt: ts(-60000), name: 'Nick', summary: { lvl: 12 }, v: 3 },
  'saves/$P2': { save: '{}', client: now(-60000), updatedAt: ts(-60000), name: 'Two', summary: { lvl: 9 }, v: 3 },
  'board/$P1': row({ name: 'Nick', upd: now(-600000), updatedAt: ts(-600000) }),
  'board/$P2': row({ name: 'Two', upd: now(-600000), updatedAt: ts(-600000) }),
  'board/$P4': row({ name: 'Four', upd: now(-1000), updatedAt: ts(600000) }),   // 'just written': a time ahead of the test clock keeps the case stable
  'board/$ADMIN': row({ name: 'Adm', updatedAt: ts(-600000) }),
  'usernames/taken': { uid: '$P2', name: 'Taken', at: ts(-86400000) },
  'shop_items/px_custom1': { price: 20000, cat: 'sword', base: 'inferno', tier: 'epic' },
  'shop_items/px_inferno_b': { off: true, del: true },
  'shop_orders/DS251212-AAAAAA': pxOrder({ createdAt: ts(-3600000) }),
  'shop_orders/DS251212-BBBBBB': pxOrder({ uid: '$P2', status: 'review', payRef: 'X1', createdAt: ts(-3600000) }),
  'shop_orders/DS251212-CCCCCC': pxOrder({ status: 'paid', createdAt: ts(-3600000) }),
  'shop_refs/USEDREF1': { orderId: 'DS251212-CCCCCC', by: '$OWNER', at: ts(-3600000) },
  'm7_orders/M7251212-AAAAAA': m7Order({ createdAt: now(-3600000) }),
  'm7_orders/M7251212-BBBBBB': m7Order({ status: 'paid', paidAt: now(-60000), verifiedAt: now(-60000), verifiedBy: '$OWNER', via: 'wa', ref: '' }),
  'm7_orders/M7251212-CCCCCC': m7Order({ status: 'paid', got: true, gotAt: now(-30000) }),
  'm7_orders/M7251212-DDDDDD': m7Order({ uid: '$P2', status: 'review', payRef: 'Y' }),
  'm7_wallets/$P1': { dia: 10 },
  'donations/DN251212-AAAAAA': { uid: '$P1', name: 'Nick', amount: 25000, msg: 'semangat', status: 'review', createdAt: now(-3600000) },
  'donations/DN251212-BBBBBB': { uid: '$P1', name: 'Nick', amount: 25000, msg: '', status: 'paid', createdAt: now(-3600000), verifiedBy: '$OWNER', verifiedAt: now(-60000) },
  'admin_gifts/G1': { uid: '$P1', by: '$OWNER', at: now(-60000), claimed: false, gold: 100 },
  'admin_gifts/G2': { uid: '$P1', by: '$OWNER', at: now(-60000), claimed: true, claimedAt: now(-30000), gold: 5 },
  'admin_gifts/G3': { uid: '$P2', by: '$OWNER', at: now(-60000), claimed: false, gold: 5 },
  'bug_reports/BGAAAAAAAA11': bug({ uid: '$P2', at: ts(-60000) }),
  'admin_log/L0': { by: '$OWNER', byName: 'Owner', act: 'old', target: '', info: '', at: ts(-86400000) },
  'game_config/main': { maint: { on: false } },
  'hall/legends': { list: [] },
  'presence/$P2': { t: now(-30000), name: 'Two', lvl: 9, st: -1, scr: 'title', rv: false, fps: 60, dev: 'd' },
  'egg_rolls/$P2': { n: 3, at: ts(-30000), day: 0, dn: 3, st: 14, v: 1 },     // day patched by the driver to today (WIB)
  'egg_rolls/$P3': { n: 7, at: ts(-61000), day: 0, dn: 40, st: 14, v: 1 },    // daily cap reached today
  // friends and chat
  'usernames/nick': { uid: '$P1', name: 'Nick', at: ts(-86400000) },
  'usernames/two': { uid: '$P2', name: 'Two', at: ts(-86400000) },
  'usernames/three': { uid: '$P3', name: 'Three', at: ts(-86400000) },
  'usernames/four': { uid: '$P4', name: 'Four', at: ts(-86400000) },
  'usernames/five': { uid: '$P5', name: 'Five', at: ts(-86400000) },
  'usernames/rev': { uid: '$REV', name: 'Rev', at: ts(-86400000) },
  'friends/$P1/list/$P2': { st: 'ok', name: 'Two', at: ts(-86400000) },
  'friends/$P2/list/$P1': { st: 'ok', name: 'Nick', at: ts(-86400000) },
  'friends/$P3/list/$P1': { st: 'out', name: 'Nick', at: ts(-3600000) },
  'friends/$P1/list/$P3': { st: 'in', name: 'Three', at: ts(-3600000) },
  'friends/$P4/list/$P1': { st: 'blk', name: 'Nick', at: ts(-3600000) },
  'fmeta/$P1': { t: ts(-60000), day: '$WIBDAY', n: 2 },
  'fmeta/$P2': { t: ts(600000), day: '$WIBDAY', n: 3 },                          // 'just sent' (see board/$P4)
  'fmeta/$REV': { t: ts(-60000), day: '$WIBDAY', n: 30 },
  'chats/$P1_$P2': { m: ['$P1', '$P2'], last: { by: '$P2', x: 'hai', t: ts(-60000) }, ls: { $P2: ts(600000) }, rd: { $P2: ts(-60000) } },
  'chats/$P1_$P2/msgs/m1': { by: '$P2', x: 'hai', at: ts(-60000) },
  'chat_reports/CR1': { by: '$P1', about: '$P2', cid: '$P1_$P2', mid: 'm1', x: 'hai', at: ts(-30000), status: 'new' },
  // trade
  'shop_grants/DS251212-GGGGGG': { uid: '$P1', sku: 'px_inferno_e', orderId: 'DS251212-GGGGGG', amount: 15000, by: '$OWNER', via: 'wa', at: ts(-86400000) },
  'depo/$P1': { t: ts(-60000), day: '$WIBDAY', g: 1000, d: 0 },
  'depo/$P2': { t: ts(-60000), day: '$WIBDAY', g: 200000, d: 0 },
  'items/I1': { owner: '$P1', kind: 'gold', ref: '', n: 5000, lock: 'Tready00001', at: ts(-60000), src: 'dep', g: '' },
  'items/I2': { owner: '$P1', kind: 'dia', ref: '', n: 100, lock: 'Tedit000001', at: ts(-60000), src: 'dep', g: '' },
  'items/I4': { owner: '$P1', kind: 'gold', ref: '', n: 700, lock: null, at: ts(-60000), src: 'dep', g: '' },
  'items/I5': { owner: '$P1', kind: 'gold', ref: '', n: 70, lock: 'Tcancel0001', at: ts(-60000), src: 'dep', g: '' },
  'items/I6': { owner: '$P1', kind: 'gold', ref: '', n: 70, lock: 'Tstale00001', at: ts(-60000), src: 'dep', g: '' },
  'items/J1': { owner: '$P2', kind: 'gold', ref: '', n: 3000, lock: 'Tready00001', at: ts(-60000), src: 'dep', g: '' },
  'items/J2': { owner: '$P2', kind: 'dia', ref: '', n: 50, lock: null, at: ts(-60000), src: 'dep', g: '' },
  'trades/Tready00001': { a: '$P1', b: '$P2', ia: ['I1'], ib: ['J1'], okA: true, okB: true, v: 3, st: 'open', at: ts(-120000), up: ts(-30000) },
  'trades/Tedit000001': { a: '$P1', b: '$P2', ia: ['I2'], ib: [], okA: false, okB: false, v: 1, st: 'open', at: ts(-120000), up: ts(-30000) },
  'trades/Tcancel0001': { a: '$P1', b: '$P2', ia: ['I5'], ib: [], okA: false, okB: false, v: 1, st: 'cancel', at: ts(-120000), up: ts(-30000) },
  'trades/Tstale00001': { a: '$P1', b: '$P2', ia: ['I6'], ib: [], okA: false, okB: false, v: 1, st: 'open', at: ts(-3600000), up: ts(-2400000) },
  'trades/Tdone000001': { a: '$P1', b: '$P2', ia: [], ib: [], okA: true, okB: true, v: 2, st: 'done', at: ts(-3600000), up: ts(-3000000) },
};

const C = [];
const add = (name, as, req, expect) => C.push(Object.assign({ name, as, expect }, req));

// ------------------------------------------------------------------ saves
add('player writes own cloud save (game body)', 'P1', { ops: [{ set: 'saves/$P1', data: saveBody('Nick') }] }, true);
add('player cannot write another save', 'P1', { ops: [{ set: 'saves/$P2', data: saveBody('Nick') }] }, false);
add('save with an unknown field is refused', 'P1', { ops: [{ set: 'saves/$P1', data: Object.assign(saveBody('Nick'), { admin: true }) }] }, false);
add('save time must be the server time', 'P1', { ops: [{ set: 'saves/$P1', data: Object.assign(saveBody('Nick'), { updatedAt: ts(-5000) }) }] }, false);
add('player reads own save', 'P1', { get: 'saves/$P1' }, true);
add('player cannot read another save', 'P1', { get: 'saves/$P2' }, false);
add('admin reads a save (support)', 'ADMIN', { get: 'saves/$P2' }, true);
add('legacy shop admin reads a save', 'LEG', { get: 'saves/$P2' }, true);
add('moderator cannot read saves', 'MOD', { get: 'saves/$P2' }, false);
add('admin lists saves (backup)', 'ADMIN', { list: { path: 'saves', orderBy: [['__name__', 'asc']], limit: 200 } }, true);
add('player cannot list saves', 'P1', { list: { path: 'saves', limit: 200 } }, false);
add('nobody deletes a save', 'P1', { ops: [{ delete: 'saves/$P1' }] }, false);

// ------------------------------------------------------------------ usernames
add('claim a free username', 'P1', { ops: [{ set: 'usernames/nick_1', data: { uid: '$P1', name: 'Nick_1', at: SV } }] }, true);
add('cannot take an existing username', 'P1', { ops: [{ set: 'usernames/taken', data: { uid: '$P1', name: 'Taken', at: SV } }] }, false);
add('cannot claim a name for someone else', 'P1', { ops: [{ set: 'usernames/abc', data: { uid: '$P2', name: 'abc', at: SV } }] }, false);
add('username key must be lower case', 'P1', { ops: [{ set: 'usernames/Nick', data: { uid: '$P1', name: 'Nick', at: SV } }] }, false);
add('username cannot be digits only', 'P1', { ops: [{ set: 'usernames/12345', data: { uid: '$P1', name: '12345', at: SV } }] }, false);
add('username cannot start with _', 'P1', { ops: [{ set: 'usernames/_abc', data: { uid: '$P1', name: '_abc', at: SV } }] }, false);
add('name must match its key', 'P1', { ops: [{ set: 'usernames/abcd', data: { uid: '$P1', name: 'abcX', at: SV } }] }, false);
add('signed-out sign-up form checks a name', null, { get: 'usernames/taken' }, true);
add('admin lists usernames (backup)', 'ADMIN', { list: { path: 'usernames', limit: 5000 } }, true);
add('player cannot list usernames', 'P1', { list: { path: 'usernames', limit: 5000 } }, false);

// ------------------------------------------------------------------ presence
add('heartbeat of own presence', 'P1', { ops: [{ set: 'presence/$P1', data: pres }] }, true);
add('cannot write another presence', 'P1', { ops: [{ set: 'presence/$P2', data: pres }] }, false);
add('viewer lists who is online', 'VIEW', { list: { path: 'presence', where: [['t', '>', now(-86400000)]] } }, true);
add('player cannot list presence', 'P1', { list: { path: 'presence', where: [['t', '>', now(-86400000)]] } }, false);

// ------------------------------------------------------------------ leaderboard
add('publish own row (merge, normal growth)', 'P1', { ops: [{ set: 'board/$P1', merge: true, data: row({ name: 'Nick', lvl: 21, boss: 6, wkPts: 9000, moPts: 13000, play: 130 }) }] }, true);
add('first row of a new player', 'P3', { ops: [{ set: 'board/$P3', merge: true, data: row({ name: 'Three' }) }] }, true);
add('first row with long offline progress', 'P3', { ops: [{ set: 'board/$P3', merge: true, data: row({ name: 'Three', lvl: 640, boss: 2100, play: 5200, ach: 160, wkPts: 9000000, moPts: 41000000 }) }] }, true);
add('forged first row: top level without play time', 'P3', { ops: [{ set: 'board/$P3', merge: true, data: row({ name: 'Three', lvl: 1000, play: 1 }) }] }, false);
add('forged first row: billions of points', 'P3', { ops: [{ set: 'board/$P3', merge: true, data: row({ name: 'Three', wkPts: 1900000000 }) }] }, false);
add('forged first row: impossible play time', 'P3', { ops: [{ set: 'board/$P3', merge: true, data: row({ name: 'Three', play: 90000000, lvl: 1000 }) }] }, false);
add('level jump of 500 is refused', 'P1', { ops: [{ set: 'board/$P1', merge: true, data: row({ name: 'Nick', lvl: 520 }) }] }, false);
add('rating must follow wins and losses', 'P1', { ops: [{ set: 'board/$P1', merge: true, data: row({ name: 'Nick', pvp: 3000 }) }] }, false);
add('weekly points jump of 50 million is refused', 'P1', { ops: [{ set: 'board/$P1', merge: true, data: row({ name: 'Nick', wkPts: 50000000 }) }] }, false);
add('two writes within 3 seconds are refused', 'P4', { ops: [{ set: 'board/$P4', merge: true, data: row({ name: 'Four' }) }] }, false);
add('cannot write another row', 'P1', { ops: [{ set: 'board/$P2', merge: true, data: row({ name: 'Two' }) }] }, false);
add('blocked account cannot post', 'BAN', { ops: [{ set: 'board/$BAN', merge: true, data: row({ name: 'Ban' }) }] }, false);
add('staff row with a score is refused', 'ADMIN', { ops: [{ set: 'board/$ADMIN', merge: true, data: row({ name: 'Adm' }) }] }, false);
add('staff row without score is accepted', 'ADMIN', { ops: [{ set: 'board/$ADMIN', merge: true, data: zero({ name: 'Adm' }) }] }, true);
add('owner row without score is accepted', 'OWNER', { ops: [{ set: 'board/$OWNER', merge: true, data: zero({ name: 'SAM' }) }] }, true);
add('owner row with a score is refused', 'OWNER', { ops: [{ set: 'board/$OWNER', merge: true, data: row({ name: 'SAM' }) }] }, false);
add('unknown field on a row is refused', 'P1', { ops: [{ set: 'board/$P1', merge: true, data: Object.assign(row({ name: 'Nick' }), { vip: true }) }] }, false);
add('anyone reads the leaderboard', null, { list: { path: 'board', orderBy: [['lvl', 'desc']], limit: 30 } }, true);
add('weekly board query', null, { list: { path: 'board', where: [['wk', '==', 'w_2026_50']], orderBy: [['wkPts', 'desc']], limit: 30 } }, true);
add('moderator removes a row (logged)', 'MOD', { ops: [{ delete: 'board/$P2' }, ...log('Lmod1', '$MOD', 'board-remove')] }, true);
add('removal without a log is refused', 'MOD', { ops: [{ delete: 'board/$P2' }] }, false);
add('player cannot remove a row', 'P1', { ops: [{ delete: 'board/$P2' }] }, false);

// ------------------------------------------------------------------ premium shop orders
add('order a Premium Shop item at its price', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder() }] }, true);
add('forged price is refused', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ amount: 1000 }) }] }, false);
add('epic item cannot be ordered as basic', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ tier: 'basic', amount: 8000 }) }] }, false);
add('item switched off cannot be ordered', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ sku: 'px_inferno_b', tier: 'basic', amount: 8000 }) }] }, false);
add('admin price override is the price', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ sku: 'px_custom1', amount: 20000 }) }] }, true);
add('order created as paid is refused', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ status: 'paid' }) }] }, false);
add('order for another account is refused', 'P1', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ uid: '$P2' }) }] }, false);
add('order id must be the game format', 'P1', { ops: [{ set: 'shop_orders/hack', data: pxOrder() }] }, false);
add('blocked account cannot order', 'BAN', { ops: [{ set: 'shop_orders/DS251212-QQQQQQ', data: pxOrder({ uid: '$BAN' }) }] }, false);
add('player claims payment on own order', 'P1', { ops: [{ update: 'shop_orders/DS251212-AAAAAA', data: { status: 'review', payRef: 'TRX-123', claimedAt: SV } }] }, true);
add('player cannot mark own order paid', 'P1', { ops: [{ update: 'shop_orders/DS251212-AAAAAA', data: { status: 'paid' } }] }, false);
add('player cannot change the price', 'P1', { ops: [{ update: 'shop_orders/DS251212-AAAAAA', data: { amount: 1 } }] }, false);
add('player cancels own pending order', 'P1', { ops: [{ update: 'shop_orders/DS251212-AAAAAA', data: { status: 'cancelled' } }] }, true);
add('player cannot touch another order', 'P1', { ops: [{ update: 'shop_orders/DS251212-BBBBBB', data: { status: 'cancelled' } }] }, false);
add('player lists own orders', 'P1', { list: { path: 'shop_orders', where: [['uid', '==', '$P1']] } }, true);
add('player cannot list all orders', 'P1', { list: { path: 'shop_orders', orderBy: [['createdAt', 'desc']], limit: 300 } }, false);
add('player reads own order', 'P1', { get: 'shop_orders/DS251212-AAAAAA' }, true);
add('player cannot read another order', 'P1', { get: 'shop_orders/DS251212-BBBBBB' }, false);
add('viewer lists all orders', 'VIEW', { list: { path: 'shop_orders', orderBy: [['createdAt', 'desc']], limit: 300 } }, true);
add('admin approves: order + grant + reference + log', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: 'BCA123', verifiedBy: '$ADMIN', verifiedAt: SV, via: 'wa' } },
  { set: 'shop_grants/DS251212-BBBBBB', data: { uid: '$P2', sku: 'px_inferno_e', orderId: 'DS251212-BBBBBB', amount: 15000, by: '$ADMIN', via: 'wa', at: SV } },
  { set: 'shop_refs/BCA123', data: { orderId: 'DS251212-BBBBBB', by: '$ADMIN', at: SV } },
  ...log('Lap1', '$ADMIN', 'wa-approve', 'DS251212-BBBBBB')] }, true);
add('legacy shop admin approves (same transaction)', 'LEG', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: '', verifiedBy: '$LEG', verifiedAt: SV, via: 'wa' } },
  { set: 'shop_grants/DS251212-BBBBBB', data: { uid: '$P2', sku: 'px_inferno_e', orderId: 'DS251212-BBBBBB', amount: 15000, by: '$LEG', via: 'wa', at: SV } },
  ...log('Lap2', '$LEG', 'wa-approve', 'DS251212-BBBBBB')] }, true);
add('approval without its grant is refused', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: '', verifiedBy: '$ADMIN', verifiedAt: SV, via: 'wa' } },
  ...log('Lap3', '$ADMIN', 'wa-approve')] }, false);
add('approval without a log is refused', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: '', verifiedBy: '$ADMIN', verifiedAt: SV, via: 'wa' } },
  { set: 'shop_grants/DS251212-BBBBBB', data: { uid: '$P2', sku: 'px_inferno_e', orderId: 'DS251212-BBBBBB', amount: 15000, by: '$ADMIN', via: 'wa', at: SV } }] }, false);
add('grant must match the order', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: '', verifiedBy: '$ADMIN', verifiedAt: SV, via: 'wa' } },
  { set: 'shop_grants/DS251212-BBBBBB', data: { uid: '$P1', sku: 'px_inferno_e', orderId: 'DS251212-BBBBBB', amount: 15000, by: '$ADMIN', via: 'wa', at: SV } },
  ...log('Lap4', '$ADMIN', 'wa-approve')] }, false);
add('a paid order cannot be approved again', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-CCCCCC', data: { status: 'paid', paidAmount: 15000, adminRef: 'NEW1', verifiedBy: '$ADMIN', verifiedAt: SV, via: 'wa' } },
  ...log('Lap5', '$ADMIN', 'wa-approve')] }, false);
add('a used payment reference cannot be reused', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: 'USEDREF1', verifiedBy: '$ADMIN', verifiedAt: SV, via: 'wa' } },
  { set: 'shop_grants/DS251212-BBBBBB', data: { uid: '$P2', sku: 'px_inferno_e', orderId: 'DS251212-BBBBBB', amount: 15000, by: '$ADMIN', via: 'wa', at: SV } },
  { set: 'shop_refs/USEDREF1', data: { orderId: 'DS251212-BBBBBB', by: '$ADMIN', at: SV } },
  ...log('Lap6', '$ADMIN', 'wa-approve')] }, false);
add('player cannot give himself a grant', 'P1', { ops: [{ set: 'shop_grants/DS251212-AAAAAA', data: { uid: '$P1', sku: 'px_inferno_e', orderId: 'DS251212-AAAAAA', amount: 15000, by: '$P1', via: 'wa', at: SV } }] }, false);
add('moderator cannot approve payments', 'MOD', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'paid', paidAmount: 15000, adminRef: '', verifiedBy: '$MOD', verifiedAt: SV, via: 'wa' } },
  { set: 'shop_grants/DS251212-BBBBBB', data: { uid: '$P2', sku: 'px_inferno_e', orderId: 'DS251212-BBBBBB', amount: 15000, by: '$MOD', via: 'wa', at: SV } },
  ...log('Lap7', '$MOD', 'wa-approve')] }, false);
add('admin rejects an order (logged)', 'ADMIN', { tx: true, ops: [
  { update: 'shop_orders/DS251212-BBBBBB', data: { status: 'failed', note: 'Pembayaran tidak ditemukan', verifiedBy: '$ADMIN', verifiedAt: SV } },
  ...log('Lrj1', '$ADMIN', 'wa-reject')] }, true);
add('player reads own grants', 'P1', { list: { path: 'shop_grants', where: [['uid', '==', '$P1']] } }, true);
add('admin reads a reference inside the approval', 'ADMIN', { get: 'shop_refs/NOPE' }, true);

// ------------------------------------------------------------------ diamonds (m7) orders
add('order a diamond pack at its price', 'P1', { ops: [{ set: 'm7_orders/M7251212-QQQQQQ', data: m7Order() }] }, true);
add('order a bundle at its price', 'P1', { ops: [{ set: 'm7_orders/M7251212-QQQQQQ', data: m7Order({ kind: 'bundle', sku: 'b_start', amount: 15000 }) }] }, true);
add('forged diamond price is refused', 'P1', { ops: [{ set: 'm7_orders/M7251212-QQQQQQ', data: m7Order({ sku: 'p2900', amount: 5000 }) }] }, false);
add('unknown pack is refused', 'P1', { ops: [{ set: 'm7_orders/M7251212-QQQQQQ', data: m7Order({ sku: 'p999999', amount: 5000 }) }] }, false);
add('order time far from now is refused', 'P1', { ops: [{ set: 'm7_orders/M7251212-QQQQQQ', data: m7Order({ createdAt: now(-3 * 86400000) }) }] }, false);
add('player confirms payment (review)', 'P1', { ops: [{ update: 'm7_orders/M7251212-AAAAAA', data: { status: 'review', payRef: 'TRX9', reviewAt: now() } }] }, true);
add('player cancels a pending diamond order', 'P1', { ops: [{ update: 'm7_orders/M7251212-AAAAAA', data: { status: 'cancelled', closedAt: now() } }] }, true);
add('player takes a paid order once (got)', 'P1', { tx: true, ops: [{ update: 'm7_orders/M7251212-BBBBBB', data: { got: true, gotAt: now() } }] }, true);
add('player cannot take it twice', 'P1', { ops: [{ update: 'm7_orders/M7251212-CCCCCC', data: { got: true, gotAt: now() } }] }, false);
add('player cannot take an unpaid order', 'P1', { ops: [{ update: 'm7_orders/M7251212-AAAAAA', data: { got: true, gotAt: now() } }] }, false);
add('player cannot mark a diamond order paid', 'P1', { ops: [{ update: 'm7_orders/M7251212-AAAAAA', data: { status: 'paid', paidAt: now(), verifiedAt: now(), verifiedBy: '$P1', via: 'wa', ref: '' } }] }, false);
add('admin approves a diamond order (logged)', 'ADMIN', { tx: true, ops: [
  { update: 'm7_orders/M7251212-DDDDDD', data: { status: 'paid', paidAt: now(), verifiedAt: now(), verifiedBy: '$ADMIN', via: 'wa', ref: 'DANA77' } },
  { set: 'm7_refs/DANA77', data: { orderId: 'M7251212-DDDDDD', by: '$ADMIN', at: now() } },
  ...log('Lm1', '$ADMIN', 'wa-approve')] }, true);
add('admin rejects a diamond order (logged)', 'ADMIN', { tx: true, ops: [
  { update: 'm7_orders/M7251212-DDDDDD', data: { status: 'failed', note: 'tidak ada', verifiedBy: '$ADMIN', verifiedAt: now() } },
  ...log('Lm2', '$ADMIN', 'wa-reject')] }, true);
add('player lists own diamond orders', 'P1', { list: { path: 'm7_orders', where: [['uid', '==', '$P1']] } }, true);
add('player reads own old wallet', 'P1', { get: 'm7_wallets/$P1' }, true);
add('player cannot write a wallet', 'P1', { ops: [{ set: 'm7_wallets/$P1', data: { dia: 999999 } }] }, false);

// ------------------------------------------------------------------ donations
add('report a donation', 'P1', { ops: [{ set: 'donations/DN251212-QQQQQQ', data: { uid: '$P1', name: 'Nick', amount: 25000, msg: 'semangat', status: 'review', createdAt: now() } }] }, true);
add('donation below Rp1.000 is refused', 'P1', { ops: [{ set: 'donations/DN251212-QQQQQQ', data: { uid: '$P1', name: 'Nick', amount: 500, msg: '', status: 'review', createdAt: now() } }] }, false);
add('donation cannot be created as paid', 'P1', { ops: [{ set: 'donations/DN251212-QQQQQQ', data: { uid: '$P1', name: 'Nick', amount: 25000, msg: '', status: 'paid', createdAt: now() } }] }, false);
add('admin confirms a donation (logged)', 'ADMIN', { tx: true, ops: [{ update: 'donations/DN251212-AAAAAA', data: { status: 'paid', verifiedBy: '$ADMIN', verifiedAt: now() } }, ...log('Ld1', '$ADMIN', 'don-ok')] }, true);
add('a checked donation cannot be decided again', 'ADMIN', { tx: true, ops: [{ update: 'donations/DN251212-BBBBBB', data: { status: 'failed', verifiedBy: '$ADMIN', verifiedAt: now() } }, ...log('Ld2', '$ADMIN', 'don-no')] }, false);
add('player cannot confirm a donation', 'P1', { ops: [{ update: 'donations/DN251212-AAAAAA', data: { status: 'paid', verifiedBy: '$P1', verifiedAt: now() } }] }, false);

// ------------------------------------------------------------------ audit log
add('staff log line with its pointer', 'ADMIN', { ops: log('Lx1', '$ADMIN', 'note') }, true);
add('log line without its pointer is refused', 'ADMIN', { ops: [log('Lx2', '$ADMIN')[0]] }, false);
add('log line in another name is refused', 'ADMIN', { ops: [{ set: 'admin_log/Lx3', data: { by: '$OWNER', byName: 'x', act: 'a', target: '', info: '', at: SV } }, { set: 'admin_last/$ADMIN', data: { log: 'Lx3', at: SV } }] }, false);
add('log lines cannot be edited', 'OWNER', { ops: [{ update: 'admin_log/L0', data: { info: 'changed' } }] }, false);
add('log lines cannot be deleted', 'OWNER', { ops: [{ delete: 'admin_log/L0' }] }, false);
add('player cannot write the log', 'P1', { ops: log('Lx4', '$P1') }, false);
add('viewer reads the log', 'VIEW', { list: { path: 'admin_log', orderBy: [['at', 'desc']], limit: 200 } }, true);
add('player cannot read the log', 'P1', { list: { path: 'admin_log', orderBy: [['at', 'desc']], limit: 200 } }, false);

// ------------------------------------------------------------------ roles
add('owner makes a player moderator (logged, row removed)', 'OWNER', { ops: [
  { set: 'roles/$P2', data: { role: 'mod', name: 'Two', by: '$OWNER', at: SV } }, { delete: 'board/$P2' }, ...log('Lr1', '$OWNER', 'role-set', '$P2')] }, true);
add('role change without a log is refused', 'OWNER', { ops: [{ set: 'roles/$P2', data: { role: 'mod', name: 'Two', by: '$OWNER', at: SV } }] }, false);
add('admin cannot change roles', 'ADMIN', { ops: [{ set: 'roles/$P2', data: { role: 'admin', name: 'Two', by: '$ADMIN', at: SV } }, ...log('Lr2', '$ADMIN')] }, false);
add('player cannot raise his own role', 'P1', { ops: [{ set: 'roles/$P1', data: { role: 'admin', name: 'Nick', by: '$P1', at: SV } }, ...log('Lr3', '$P1')] }, false);
add('there is no owner role to hand out', 'OWNER', { ops: [{ set: 'roles/$P2', data: { role: 'owner', name: 'Two', by: '$OWNER', at: SV } }, ...log('Lr4', '$OWNER')] }, false);
add('the owner account cannot be given a role', 'OWNER', { ops: [{ set: 'roles/$OWNER', data: { role: 'viewer', name: 'me', by: '$OWNER', at: SV } }, ...log('Lr5', '$OWNER')] }, false);
add('owner removes a role (logged)', 'OWNER', { ops: [{ delete: 'roles/$MOD' }, ...log('Lr6', '$OWNER', 'role-remove')] }, true);
add('player reads own (missing) role: rules version probe', 'P1', { get: 'roles/$P1' }, true);
add('player cannot read another role', 'P1', { get: 'roles/$ADMIN' }, false);
add('viewer lists roles', 'VIEW', { list: { path: 'roles' } }, true);
add('owner adds a legacy shop admin (logged)', 'OWNER', { ops: [{ set: 'shop_admins/$P2', data: { note: 'x' } }, ...log('Lr7', '$OWNER')] }, true);
add('admin cannot add a legacy shop admin', 'ADMIN', { ops: [{ set: 'shop_admins/$P2', data: { note: 'x' } }, ...log('Lr8', '$ADMIN')] }, false);
add('legacy admin reads own shop_admins document', 'LEG', { get: 'shop_admins/$LEG' }, true);

// ------------------------------------------------------------------ reviewers, bans, config, shop catalogue, hall
add('admin adds a reviewer (logged)', 'ADMIN', { ops: [{ set: 'reviewers/$P2', data: { name: 'Two', by: '$ADMIN', at: now() } }, ...log('Lv1', '$ADMIN', 'reviewer-add')] }, true);
add('moderator cannot add reviewers', 'MOD', { ops: [{ set: 'reviewers/$P2', data: { name: 'Two', by: '$MOD', at: now() } }, ...log('Lv2', '$MOD')] }, false);
add('moderator blocks a player (logged)', 'MOD', { ops: [{ set: 'bans/$P2', data: { why: 'spam', by: '$MOD', at: now() } }, ...log('Lb1', '$MOD', 'block')] }, true);
add('moderator cannot block the owner', 'MOD', { ops: [{ set: 'bans/$OWNER', data: { why: 'x', by: '$MOD', at: now() } }, ...log('Lb2', '$MOD')] }, false);
add('moderator unblocks (logged)', 'MOD', { ops: [{ delete: 'bans/$BAN' }, ...log('Lb3', '$MOD', 'unblock')] }, true);
add('viewer cannot block', 'VIEW', { ops: [{ set: 'bans/$P2', data: { why: 'x', by: '$VIEW', at: now() } }, ...log('Lb4', '$VIEW')] }, false);
add('blocked player reads own block note', 'BAN', { get: 'bans/$BAN' }, true);
add('player cannot list blocks', 'P1', { list: { path: 'bans' } }, false);
add('admin saves game settings (logged)', 'ADMIN', { ops: [{ set: 'game_config/main', data: { maint: { on: true }, updatedAt: now(), updatedBy: '$ADMIN' } }, ...log('Lc1', '$ADMIN', 'config-umum')] }, true);
add('settings without a log are refused', 'ADMIN', { ops: [{ set: 'game_config/main', data: { maint: { on: true } } }] }, false);
add('moderator cannot change settings', 'MOD', { ops: [{ set: 'game_config/main', data: { maint: { on: true } } }, ...log('Lc2', '$MOD')] }, false);
add('everyone reads settings', null, { get: 'game_config/main' }, true);
add('admin edits a shop item (logged)', 'ADMIN', { ops: [{ set: 'shop_items/px_custom1', merge: true, data: { price: 25000, updatedAt: SV } }, ...log('Ls1', '$ADMIN', 'shop-item')] }, true);
add('admin deletes a custom item (logged)', 'ADMIN', { ops: [{ delete: 'shop_items/px_custom1' }, ...log('Ls2', '$ADMIN', 'shop-del')] }, true);
add('player cannot change the catalogue', 'P1', { ops: [{ set: 'shop_items/px_custom1', merge: true, data: { price: 1 } }] }, false);
add('everyone reads the catalogue', null, { list: { path: 'shop_items' } }, true);
add('admin records the Hall of Legends (logged)', 'ADMIN', { ops: [{ set: 'hall/legends', data: { list: [] } }, ...log('Lh1', '$ADMIN', 'hall')] }, true);
add('player cannot write the Hall', 'P1', { ops: [{ set: 'hall/legends', data: { list: [{ uid: '$P1' }] } }] }, false);
add('everyone reads the Hall', null, { get: 'hall/legends' }, true);

// ------------------------------------------------------------------ gifts
add('admin sends a gift (logged)', 'ADMIN', { ops: [{ set: 'admin_gifts/Gn1', data: { uid: '$P2', by: '$ADMIN', at: now(), claimed: false, gold: 500, msg: 'Hadiah' } }, ...log('Lg1', '$ADMIN', 'gift', '$P2')] }, true);
add('gift must start unclaimed', 'ADMIN', { ops: [{ set: 'admin_gifts/Gn2', data: { uid: '$P2', by: '$ADMIN', at: now(), claimed: true, gold: 5 } }, ...log('Lg2', '$ADMIN')] }, false);
add('progress reset only for a reviewer', 'ADMIN', { ops: [{ set: 'admin_gifts/Gn3', data: { uid: '$P2', by: '$ADMIN', at: now(), claimed: false, reset: true } }, ...log('Lg3', '$ADMIN')] }, false);
add('progress reset for a reviewer', 'ADMIN', { ops: [{ set: 'admin_gifts/Gn4', data: { uid: '$REV', by: '$ADMIN', at: now(), claimed: false, reset: true } }, ...log('Lg4', '$ADMIN')] }, true);
add('player takes own gift once', 'P1', { ops: [{ update: 'admin_gifts/G1', data: { claimed: true, claimedAt: now() } }] }, true);
add('a taken gift cannot be taken again', 'P1', { ops: [{ update: 'admin_gifts/G2', data: { claimed: true, claimedAt: now() } }] }, false);
add('player cannot take another gift', 'P1', { ops: [{ update: 'admin_gifts/G3', data: { claimed: true, claimedAt: now() } }] }, false);
add('player cannot change what a gift gives', 'P1', { ops: [{ update: 'admin_gifts/G1', data: { claimed: true, claimedAt: now(), gold: 999999 } }] }, false);
add('player lists own gifts', 'P1', { list: { path: 'admin_gifts', where: [['uid', '==', '$P1']] } }, true);
add('player cannot list all gifts', 'P1', { list: { path: 'admin_gifts' } }, false);

// ------------------------------------------------------------------ bug reports
add('player sends a bug report (game body)', 'P1', { ops: [{ set: 'bug_reports/BGMJ2K9X0AQ1Z', data: bug() }] }, true);
add('report text needs 8 characters', 'P1', { ops: [{ set: 'bug_reports/BGMJ2K9X0AQ1Y', data: bug({ text: 'bad' }) }] }, false);
add('report cannot be created as done', 'P1', { ops: [{ set: 'bug_reports/BGMJ2K9X0AQ1X', data: bug({ status: 'done' }) }] }, false);
add('blocked account cannot report', 'BAN', { ops: [{ set: 'bug_reports/BGMJ2K9X0AQ1W', data: bug({ uid: '$BAN' }) }] }, false);
add('moderator updates a report (logged)', 'MOD', { ops: [{ update: 'bug_reports/BGAAAAAAAA11', data: { status: 'doing', by: '$MOD', upd: now() } }, ...log('Lbg1', '$MOD', 'bug-doing')] }, true);
add('player cannot update reports', 'P1', { ops: [{ update: 'bug_reports/BGAAAAAAAA11', data: { status: 'done', by: '$P1', upd: now() } }] }, false);
add('viewer lists reports', 'VIEW', { list: { path: 'bug_reports', orderBy: [['at', 'desc']], limit: 200 } }, true);
add('player cannot list reports', 'P1', { list: { path: 'bug_reports', orderBy: [['at', 'desc']], limit: 200 } }, false);

// ------------------------------------------------------------------ easter egg
add('first roll of an account', 'P1', { ops: [{ set: 'egg_rolls/$P1', data: { n: 1, at: SV, day: '$WIBDAY', dn: 1, st: 14, v: 1 } }] }, true);
add('second roll within a minute is refused', 'P2', { ops: [{ set: 'egg_rolls/$P2', data: { n: 4, at: SV, day: '$WIBDAY', dn: 4, st: 14, v: 1 } }] }, false);
add('roll after the daily limit is refused', 'P3', { ops: [{ set: 'egg_rolls/$P3', data: { n: 8, at: SV, day: '$WIBDAY', dn: 41, st: 14, v: 1 } }] }, false);
add('roll count cannot skip', 'P1', { ops: [{ set: 'egg_rolls/$P1', data: { n: 5, at: SV, day: '$WIBDAY', dn: 1, st: 14, v: 1 } }] }, false);
add('a losing roll cannot claim the find', 'P2', { ops: [{ set: 'egg_finds/$P2', data: { n: 3, roll: '$ROLLP2', name: 'Two', ch: 'sya', at: SV } }] }, false);
add('a winning roll claims the find (and first witness)', 'P4', { ops: [{ set: 'egg_finds/$P4', data: { n: 1, roll: '$ROLLWIN', name: 'Four', ch: 'sam', at: SV } }, { set: 'egg_meta/first', data: { uid: '$P4', name: 'Four', at: SV } }] }, true);
add('another account cannot claim that winning roll', 'P1', { ops: [{ set: 'egg_finds/$P4', data: { n: 1, roll: '$ROLLWIN', name: 'Four', ch: 'sam', at: SV } }] }, false);

// ------------------------------------------------------------------ friends
const req = (from, to, fromName, toName, n, extra = {}) => [{ set: `friends/$${from}/list/$${to}`, data: { st: 'out', name: toName, at: SV } }, { set: `friends/$${to}/list/$${from}`, data: { st: 'in', name: fromName, at: SV } }, { set: `fmeta/$${from}`, data: { t: SV, day: '$WIBDAY', n } }];
add('send a friend request (both entries + pacing)', 'P1', { ops: req('P1', 'P5', 'Nick', 'Five', 3) }, true);
add('request without its pacing record is refused', 'P1', { ops: req('P1', 'P5', 'Nick', 'Five', 3).slice(0, 2) }, false);
add('request 1 second after the last one is refused', 'P2', { ops: req('P2', 'P5', 'Two', 'Five', 4) }, false);
add('31st request of the day is refused', 'REV', { ops: req('REV', 'P5', 'Rev', 'Five', 31) }, false);
add('cannot pose as another username', 'P1', { ops: req('P1', 'P5', 'Two', 'Five', 3) }, false);
add('cannot request someone who blocked you', 'P1', { ops: req('P1', 'P4', 'Nick', 'Four', 3) }, false);
add('cannot write a fake incoming request alone', 'P1', { ops: [{ set: 'friends/$P5/list/$P1', data: { st: 'in', name: 'Nick', at: SV } }] }, false);
add('cannot make someone a friend without asking', 'P1', { ops: [{ set: 'friends/$P1/list/$P5', data: { st: 'ok', name: 'Five', at: SV } }, { set: 'friends/$P5/list/$P1', data: { st: 'ok', name: 'Nick', at: SV } }] }, false);
add('accept a friend request', 'P1', { ops: [{ set: 'friends/$P1/list/$P3', data: { st: 'ok', name: 'Three', at: SV } }, { set: 'friends/$P3/list/$P1', data: { st: 'ok', name: 'Nick', at: SV } }] }, true);
add('the asking side cannot accept for the other', 'P3', { ops: [{ set: 'friends/$P3/list/$P1', data: { st: 'ok', name: 'Nick', at: SV } }, { set: 'friends/$P1/list/$P3', data: { st: 'ok', name: 'Three', at: SV } }] }, false);
add('decline a request (both entries removed)', 'P1', { ops: [{ delete: 'friends/$P1/list/$P3' }, { delete: 'friends/$P3/list/$P1' }] }, true);
add('remove a friend', 'P1', { ops: [{ delete: 'friends/$P1/list/$P2' }, { delete: 'friends/$P2/list/$P1' }] }, true);
add('block a friend', 'P1', { ops: [{ set: 'friends/$P1/list/$P2', data: { st: 'blk', name: 'Two', at: SV } }, { delete: 'friends/$P2/list/$P1' }] }, true);
add('cannot remove a block made by the other account', 'P1', { ops: [{ delete: 'friends/$P4/list/$P1' }] }, false);
add('read own friend list', 'P1', { list: { path: 'friends/$P1/list' } }, true);
add('cannot read another friend list', 'P1', { list: { path: 'friends/$P2/list' } }, false);

// ------------------------------------------------------------------ private chat
const send = (who, x, extra = {}) => [{ set: 'chats/$P1_$P2', merge: true, data: { m: ['$P1', '$P2'], last: { by: '$' + who, x: String(x).slice(0, 80), t: SV }, ls: { ['$' + who]: SV }, rd: { ['$' + who]: SV } } }, { set: 'chats/$P1_$P2/msgs/' + who + 'x1', data: Object.assign({ by: '$' + who, x, at: SV }, extra) }];
add('send a message (chat and message in one batch)', 'P1', { ops: send('P1', 'halo, main bareng nanti?') }, true);
add('message without the chat update is refused', 'P1', { ops: [send('P1', 'halo')[1]] }, false);
add('second message within a second is refused', 'P2', { ops: send('P2', 'lagi') }, false);
add('links are refused', 'P1', { ops: send('P1', 'cek www.hadiah-gratis.com sekarang') }, false);
add('a message over 300 characters is refused', 'P1', { ops: send('P1', 'a'.repeat(301)) }, false);
add('cannot send in another name', 'P1', { ops: [send('P1', 'halo')[0], { set: 'chats/$P1_$P2/msgs/fake1', data: { by: '$P2', x: 'halo', at: SV } }] }, false);
add('no chat with someone who is not a friend', 'P1', { ops: [{ set: 'chats/$P5_$P1', merge: true, data: { m: ['$P5', '$P1'], last: { by: '$P1', x: 'hai', t: SV }, ls: { $P1: SV }, rd: { $P1: SV } } }, { set: 'chats/$P5_$P1/msgs/a1', data: { by: '$P1', x: 'hai', at: SV } }] }, false);
add('member reads the chat', 'P2', { get: 'chats/$P1_$P2' }, true);
add('member reads the messages', 'P2', { list: { path: 'chats/$P1_$P2/msgs', orderBy: [['at', 'desc']], limit: 60 } }, true);
add('outsider cannot read the chat', 'P3', { get: 'chats/$P1_$P2' }, false);
add('outsider cannot read the messages', 'P3', { list: { path: 'chats/$P1_$P2/msgs', orderBy: [['at', 'desc']], limit: 60 } }, false);
add('staff cannot read private chats', 'ADMIN', { list: { path: 'chats/$P1_$P2/msgs', limit: 60 } }, false);
add('my chats by membership', 'P1', { list: { path: 'chats', where: [['m', 'array-contains', '$P1']] } }, true);
add('cannot list every chat', 'P1', { list: { path: 'chats' } }, false);
add('mark a chat as read', 'P1', { ops: [{ set: 'chats/$P1_$P2', merge: true, data: { rd: { $P1: SV } } }] }, true);
add('cannot mark it read for the other member', 'P1', { ops: [{ set: 'chats/$P1_$P2', merge: true, data: { rd: { $P2: SV } } }] }, false);
add('messages cannot be edited', 'P2', { ops: [{ update: 'chats/$P1_$P2/msgs/m1', data: { x: 'diubah' } }] }, false);
add('messages cannot be deleted', 'P2', { ops: [{ delete: 'chats/$P1_$P2/msgs/m1' }] }, false);
add('report a real message', 'P1', { ops: [{ set: 'chat_reports/CRn1', data: { by: '$P1', about: '$P2', cid: '$P1_$P2', mid: 'm1', x: 'hai', at: SV, status: 'new' } }] }, true);
add('a report must quote the message exactly', 'P1', { ops: [{ set: 'chat_reports/CRn2', data: { by: '$P1', about: '$P2', cid: '$P1_$P2', mid: 'm1', x: 'kata kasar', at: SV, status: 'new' } }] }, false);
add('an outsider cannot report the chat', 'P3', { ops: [{ set: 'chat_reports/CRn3', data: { by: '$P3', about: '$P2', cid: '$P1_$P2', mid: 'm1', x: 'hai', at: SV, status: 'new' } }] }, false);
add('moderator closes a report (logged)', 'MOD', { ops: [{ update: 'chat_reports/CR1', data: { status: 'done', by2: '$MOD', upd: now() } }, ...log('Lcr1', '$MOD', 'chatrep-done')] }, true);
add('viewer reads chat reports', 'VIEW', { list: { path: 'chat_reports' } }, true);
add('player cannot read chat reports', 'P1', { list: { path: 'chat_reports' } }, false);

// ------------------------------------------------------------------ trade
const dep = (who, id, kind, n, g, d) => [{ set: 'items/' + id, data: { owner: '$' + who, kind, ref: '', n, lock: null, at: SV, src: 'dep', g: '' } }, { set: 'depo/$' + who, data: { t: SV, day: '$WIBDAY', g, d } }];
add('move gold from the save into the server', 'P1', { ops: dep('P1', 'Dgold000001', 'gold', 5000, 6000, 0) }, true);
add('move diamonds into the server', 'P1', { ops: dep('P1', 'Ddia0000001', 'dia', 40, 1000, 40) }, true);
add('daily gold limit (200 000) holds', 'P2', { ops: dep('P2', 'Dgold000002', 'gold', 1, 200001, 0) }, false);
add('first deposit ever of an account', 'P3', { ops: dep('P3', 'Dgold000031', 'gold', 500, 500, 0) }, true);
add('first deposit must match its record', 'P3', { ops: dep('P3', 'Dgold000032', 'gold', 500, 5000, 0) }, false);
add('deposit must match the daily record', 'P1', { ops: dep('P1', 'Dgold000003', 'gold', 5000, 1100, 0) }, false);
add('deposit without its daily record is refused', 'P1', { ops: [dep('P1', 'Dgold000004', 'gold', 5, 1005, 0)[0]] }, false);
add('cannot deposit into another account', 'P1', { ops: [{ set: 'items/Dgold000005', data: { owner: '$P2', kind: 'gold', ref: '', n: 5, lock: null, at: SV, src: 'dep', g: '' } }, dep('P1', 'x', 'gold', 5, 1005, 0)[1]] }, false);
add('make a Premium Shop item tradeable', 'P1', { ops: [{ set: 'items/g_DS251212-GGGGGG', data: { owner: '$P1', kind: 'premium', ref: 'px_inferno_e', n: 1, lock: null, at: SV, src: 'shop', g: '$P1' } }] }, true);
add('cannot wrap another player\'s purchase', 'P2', { ops: [{ set: 'items/g_DS251212-GGGGGG', data: { owner: '$P2', kind: 'premium', ref: 'px_inferno_e', n: 1, lock: null, at: SV, src: 'shop', g: '$P2' } }] }, false);
add('wrapped item must be the purchased item', 'P1', { ops: [{ set: 'items/g_DS251212-GGGGGG', data: { owner: '$P1', kind: 'premium', ref: 'px_void_e', n: 1, lock: null, at: SV, src: 'shop', g: '$P1' } }] }, false);
add('take free gold back into the save', 'P1', { ops: [{ delete: 'items/I4' }] }, true);
add('gold locked in a trade cannot be taken back', 'P1', { ops: [{ delete: 'items/I1' }] }, false);
add('open a trade with a friend (item locked)', 'P1', { ops: [{ set: 'trades/Tnew0000001', data: { a: '$P1', b: '$P2', ia: ['I4'], ib: [], okA: false, okB: false, v: 1, st: 'open', at: SV, up: SV } }, { update: 'items/I4', data: { lock: 'Tnew0000001' } }] }, true);
add('no trade with someone who is not a friend', 'P1', { ops: [{ set: 'trades/Tnew0000002', data: { a: '$P1', b: '$P5', ia: ['I4'], ib: [], okA: false, okB: false, v: 1, st: 'open', at: SV, up: SV } }] }, false);
add('cannot lock an item that is not offered', 'P1', { ops: [{ update: 'items/I4', data: { lock: 'Tedit000001' } }] }, false);
add('cannot lock another player\'s item', 'P1', { ops: [{ update: 'items/J2', data: { lock: 'Tedit000001' } }] }, false);
add('the friend adds an item (confirmations reset)', 'P2', { ops: [{ update: 'trades/Tedit000001', data: { ib: ['J2'], v: 2, okA: false, okB: false, up: SV } }, { update: 'items/J2', data: { lock: 'Tedit000001' } }] }, true);
add('changing the offer must reset both confirmations', 'P2', { ops: [{ update: 'trades/Tready00001', data: { ib: [], v: 4, up: SV } }] }, false);
add('confirm my side', 'P1', { ops: [{ update: 'trades/Tedit000001', data: { okA: true, up: SV } }] }, true);
add('cannot confirm for the other side', 'P1', { ops: [{ update: 'trades/Tedit000001', data: { okB: true, up: SV } }] }, false);
add('exchange: every item moves and the trade closes in one batch', 'P2', { ops: [{ update: 'trades/Tready00001', data: { st: 'done', up: SV } }, { update: 'items/I1', data: { owner: '$P2', lock: null } }, { update: 'items/J1', data: { owner: '$P1', lock: null } }] }, true);
add('exchange with an item left behind is refused', 'P2', { ops: [{ update: 'trades/Tready00001', data: { st: 'done', up: SV } }, { update: 'items/I1', data: { owner: '$P2', lock: null } }] }, false);
add('item cannot go to a third account', 'P2', { ops: [{ update: 'trades/Tready00001', data: { st: 'done', up: SV } }, { update: 'items/I1', data: { owner: '$P3', lock: null } }, { update: 'items/J1', data: { owner: '$P1', lock: null } }] }, false);
add('no exchange before both confirm', 'P1', { ops: [{ update: 'trades/Tedit000001', data: { st: 'done', up: SV } }, { update: 'items/I2', data: { owner: '$P2', lock: null } }] }, false);
add('an outsider cannot run the exchange', 'P3', { ops: [{ update: 'trades/Tready00001', data: { st: 'done', up: SV } }, { update: 'items/I1', data: { owner: '$P2', lock: null } }, { update: 'items/J1', data: { owner: '$P1', lock: null } }] }, false);
add('a closed trade cannot run again', 'P1', { ops: [{ update: 'trades/Tdone000001', data: { st: 'done', up: SV } }] }, false);
add('cancel a trade', 'P2', { ops: [{ update: 'trades/Tedit000001', data: { st: 'cancel', up: SV } }] }, true);
add('item of a cancelled trade is unlocked', 'P1', { ops: [{ update: 'items/I5', data: { lock: null } }] }, true);
add('item of an open trade stays locked', 'P1', { ops: [{ update: 'items/I2', data: { lock: null } }] }, false);
add('item of a trade idle for 30 minutes can be unlocked', 'P1', { ops: [{ update: 'items/I6', data: { lock: null } }] }, true);
add('an item cannot be given away outside a trade', 'P1', { ops: [{ update: 'items/I4', data: { owner: '$P2' } }] }, false);
add('the trade partner sees an offered item', 'P2', { get: 'items/I1' }, true);
add('an outsider cannot see it', 'P3', { get: 'items/I1' }, false);
add('list my server items', 'P1', { list: { path: 'items', where: [['owner', '==', '$P1']] } }, true);
add('cannot list everyone\'s items', 'P1', { list: { path: 'items' } }, false);
add('trade partner reads the trade', 'P2', { get: 'trades/Tready00001' }, true);
add('an outsider cannot read a trade', 'P3', { get: 'trades/Tready00001' }, false);
add('my incoming trades', 'P2', { list: { path: 'trades', where: [['b', '==', '$P2']] } }, true);

// ------------------------------------------------------------------ anything else
add('unknown collections are closed (write)', 'P1', { ops: [{ set: 'junk/x', data: { a: 1 } }] }, false);
add('unknown collections are closed (read)', 'P1', { get: 'junk/x' }, false);

module.exports = { U, seed, cases: C };
