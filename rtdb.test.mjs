/* =====================================================================================
   DRAGON-SLAYER · Realtime Database rules test on the official Firebase Emulator
   Replays the reads and writes of the game's duel/co-op rooms and quick match.
   Start it with:  npm test   (from the server folder; see README.md)
   ===================================================================================== */
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, update, remove, push, serverTimestamp } from 'firebase/database';

const RULES = fs.readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-dragon-slayer', database: { rules: RULES } });
const H = 'Hhost000000000000000000001', G = 'Gguest00000000000000000001', X = 'Xstranger000000000000001';
const as = u => u ? env.authenticatedContext(u).database() : env.unauthenticatedContext().database();
let pass = 0, fail = 0;
async function step(who, label, expect, f) {
  let ok = true, why = '';
  try { await (expect ? assertSucceeds(f(as(who))) : assertFails(f(as(who)))); } catch (e) { ok = false; why = String(e && e.message || e).slice(0, 200); }
  ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + label + (ok ? '' : '\n      ' + why));
}
const R = x => 'rooms/ABCDE' + (x ? '/' + x : '');
await env.clearDatabase();
await step(H, 'host checks a free code', true, db => get(ref(db, R())));
await step(H, 'host creates the room', true, db => set(ref(db, R()), { host: H, v: 7, t: serverTimestamp() }));
await step(X, 'someone else cannot overwrite the room', false, db => set(ref(db, R()), { host: X, v: 7, t: serverTimestamp() }));
await step(H, 'host presence p0', true, db => set(ref(db, R('p0')), true));
await step(G, 'guest reads the room', true, db => get(ref(db, R())));
await step(G, 'guest joins', true, db => set(ref(db, R('guest')), G));
await step(G, 'guest clears its inbox', true, db => remove(ref(db, R('m/1'))));
await step(G, 'guest presence p1', true, db => set(ref(db, R('p1')), true));
await step(X, 'stranger cannot take the seat while the guest is online', false, db => set(ref(db, R('guest')), X));
await step(H, 'host sends to guest', true, db => push(ref(db, R('m/1')), { d: '{"t":"s"}' }));
await step(G, 'guest sends to host', true, db => set(ref(db, R('m/0/-Nabc2')), { d: '{"t":"in"}' }));
await step(X, 'stranger cannot inject a message', false, db => push(ref(db, R('m/0')), { d: 'x' }));
await step(G, 'guest deletes read messages in bulk', true, db => update(ref(db, R('m/1')), { '-Nnone': null }));
await step(H, 'host deletes one read message', true, db => remove(ref(db, R('m/0/-Nabc2'))));
await step(H, 'a message must be text', false, db => set(ref(db, R('m/1/-Nbad')), { d: 123 }));
await step(H, 'only inbox 0 and 1', false, db => set(ref(db, R('m/2/-Nbad')), { d: 'x' }));
await step(H, 'no unknown room keys', false, db => set(ref(db, R('zz')), 1));
await step(G, 'guest cannot set host presence', false, db => set(ref(db, R('p0')), true));
await step(X, 'stranger cannot delete the room', false, db => remove(ref(db, R())));
await step(X, 'nobody can list all rooms', false, db => get(ref(db, 'rooms')));
await step(null, 'signed-out user cannot read a room', false, db => get(ref(db, R())));
await step(G, 'guest leaves (p1)', true, db => remove(ref(db, R('p1'))));
await step(G, 'guest leaves (inbox)', true, db => remove(ref(db, R('m/1'))));
await step(G, 'guest leaves (seat)', true, db => remove(ref(db, R('guest'))));
await step(H, 'host closes the room', true, db => remove(ref(db, R())));
await step(H, 'room codes use the game alphabet', false, db => set(ref(db, 'rooms/abcde'), { host: H, v: 7, t: serverTimestamp() }));
await env.withSecurityRulesDisabled(ctx => set(ref(ctx.database(), 'rooms/QWERT'), { host: 'old', v: 7, t: Date.now() - 2 * 86400000 }));
await step(X, 'a room older than a day can be cleaned', true, db => remove(ref(db, 'rooms/QWERT')));
await env.withSecurityRulesDisabled(ctx => set(ref(ctx.database(), 'rooms/ABCDE'), { host: H, v: 7, t: Date.now() - 1000 }));
await step(H, 'read the quick-match queue', true, db => get(ref(db, 'rooms/QMATCH')));
await step(H, 'host publishes its room', true, db => set(ref(db, 'rooms/QMATCH'), { host: H, code: 'ABCDE', v: 7, t: serverTimestamp() }));
await step(H, 'host heartbeat', true, db => set(ref(db, 'rooms/QMATCH/t'), serverTimestamp()));
await step(X, 'nobody else fakes the heartbeat', false, db => set(ref(db, 'rooms/QMATCH/t'), serverTimestamp()));
await step(X, 'cannot publish in another name', false, db => set(ref(db, 'rooms/QMATCH'), { host: H, code: 'ABCDE', v: 7, t: serverTimestamp() }));
await step(G, 'joining player removes the entry', true, db => remove(ref(db, 'rooms/QMATCH')));
await step(H, 'queue code must be a room code', false, db => set(ref(db, 'rooms/QMATCH'), { host: H, code: 'bad!', v: 7, t: serverTimestamp() }));
await env.cleanup();
console.log(`\n${pass}/${pass + fail} pass` + (fail ? `, ${fail} FAIL` : ''));
process.exit(fail ? 1 : 0);
