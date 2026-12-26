'use strict';
const test = require('node:test'), assert = require('node:assert'), L = require('./logic');
test('dragon egg is 35% and rate limited', () => { let w = 0; const N = 200000; for (let i = 0; i < N; i++) if (L.roll(L.DRAGON_EGG_CHANCE)) w++; assert.ok(Math.abs(w / N - .35) < .006, 'rate ' + w / N);
  const a = L.dragonRoll({}, 1e12, () => .1); assert.ok(a.ok && a.win && a.state.dragonEggs === 1); assert.equal(L.dragonRoll(a.state, 1e12 + 30000).ok, false); const b = L.dragonRoll(a.state, 1e12 + L.DRAGON_GAP, () => .9); assert.ok(b.ok && !b.win && b.state.rolls === 2 && b.state.dragonEggs === 1); });
test('bian appears 10% and cannot be rerolled inside 5 minutes', () => { let seen = 0, st = {}, now = 1e12; const N = 100000; for (let i = 0; i < N; i++) { now += 16 * 60000; const r = L.bianVisit(st, now); st = r.state; if (r.here) seen++; } assert.ok(Math.abs(seen / N - .1) < .005, 'rate ' + seen / N);
  let s2 = L.bianVisit({}, 5e11, () => .99).state, extra = 0; for (let i = 0; i < 1000; i++) { const r = L.bianVisit(s2, 5e11 + i * 200, () => 0); if (r.changed || r.here) extra++; s2 = r.state; } assert.equal(extra, 0);
  const v = L.bianVisit({}, 7e11, () => 0, () => 42); assert.ok(v.here && Object.keys(v.state.stock).length === 4); const again = L.bianVisit(v.state, 7e11 + 60000, () => .99); assert.ok(again.here && !again.changed && again.state.seed === 42); });
test('bian stock is limited and cannot be duplicated', () => { const v = L.bianVisit({}, 7e11, () => 0, () => 42).state, k = +Object.keys(v.stock)[0], q = v.stock[k]; let st = v, n = 0; for (let i = 0; i < q + 5; i++) { const r = L.bianBuy(st, k, 42, 7e11 + 1000); if (r.ok) { n++; st = r.state; } } assert.equal(n, q);
  assert.equal(L.bianBuy(v, k, 41, 7e11 + 1000).ok, false); assert.equal(L.bianBuy(v, k, 42, 7e11 + L.BIAN_STAY + 1).ok, false); assert.equal(L.bianBuy(v, 99, 42, 7e11 + 1).ok, false); assert.deepEqual(L.bianStock(42), L.bianStock(42)); });
test('hall of legends: 7 days in a row, reset on a miss', () => { const A = { uid: 'a', name: 'Ann', ch: 'sam' }, B = { uid: 'b', name: 'Ben', ch: 'sya' }, C = { uid: 'c', name: 'Cid' }, D = { uid: 'd', name: 'Dee' }; let st = {}, aw = [];
  const day = n => new Date(Date.UTC(2026, 10, n)).toISOString().slice(0, 10), go = (n, tops) => { const r = L.streakUpdate(st, tops, day(n)); st = r.state; aw = aw.concat(r.awards); return r; };
  for (let n = 1; n <= 6; n++) go(n, { overall: [A, B, C], pvp: [B], boss: [C, A] }); assert.equal(aw.length, 0); assert.equal(st.cats.overall.a.streak, 6);
  assert.equal(go(6, { overall: [D] }).changed, false);                                  /* same day twice changes nothing */
  go(7, { overall: [A, B, D], pvp: [B], boss: [A, C] });                                 /* C dropped out of overall on day 7 */
  assert.deepEqual(aw.map(a => a.uid + ':' + a.cat + ':' + a.tk).sort(), ['a:boss:bossking', 'a:overall:legend', 'b:overall:champion', 'b:pvp:pvpgm', 'c:boss:bossking']);
  assert.equal(aw.find(a => a.uid === 'a' && a.cat === 'overall').from, day(1)); assert.equal(st.cats.overall.d.streak, 1); assert.ok(!st.cats.overall.c);
  go(8, { overall: [A, C] }); assert.equal(st.cats.overall.c.streak, 1); assert.equal(st.cats.overall.a.streak, 8);
  go(10, { overall: [A] }); assert.equal(st.cats.overall.a.streak, 1, 'a skipped day restarts the count'); });
