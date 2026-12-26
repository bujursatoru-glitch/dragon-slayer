/* =====================================================================================
   DRAGON-SLAYER · Firestore rules test on the official Firebase Emulator
   Runs every case in cases.js against firestore.rules with Google's own rules engine.
   Start it with:  npm test   (from the server folder; see README.md)
   ===================================================================================== */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, runTransaction, collection, query, where, orderBy, limit, documentId, serverTimestamp, Timestamp, setLogLevel } from 'firebase/firestore';

const require = createRequire(import.meta.url);
const { U, seed, cases } = require('./cases.js');
const RULES = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const SALT = (RULES.match(/hashing\.sha256\('([^']+)'/) || [])[1];
setLogLevel('error');

const T0 = Date.now();
const wibDay = ms => Math.floor((ms + 25200000) / 86400000);
const tsOf = (ms, us) => new Timestamp(Math.floor(ms / 1000), (ms % 1000) * 1e6 + us * 1000);
const wins = (u, n, ms, us) => /^0000(0[0-9a-f]|[1-9][0-9a-f]|a[0-7])/.test(crypto.createHash('sha256').update(SALT + u + '|' + n + '|' + ms + '|' + ((ms % 1000) * 1e6 + us * 1000)).digest('hex'));
let WIN = null; for (let ms = T0 - 20000; !WIN; ms--) for (let us = 0; us < 1000 && !WIN; us++) if (wins(U.P4, 1, ms, us)) WIN = tsOf(ms, us);
const P2ROLL = tsOf(T0 - 30000, 123);

const res = v => {
  if (typeof v === 'string') {
    if (v === '$WIBDAY') return wibDay(T0); if (v === '$ROLLWIN') return WIN; if (v === '$ROLLP2') return P2ROLL;
    return v.replace(/\$([A-Z0-9]+)/g, (m, k) => U[k] || m);
  }
  if (v && typeof v === 'object') {
    if (v.__sv) return serverTimestamp();
    if (v.__now !== undefined) return T0 + v.__now;
    if (v.__ts !== undefined) return tsOf(T0 + v.__ts, Math.round((v.ns || 0) / 1000));
    if (Array.isArray(v)) return v.map(res);
    const o = {}; for (const k in v) o[k.replace(/\$([A-Z0-9]+)/g, (m, x) => U[x] || m)] = res(v[k]); return o;
  }
  return v;
};
const rp = p => p.replace(/\$([A-Z0-9]+)/g, (m, k) => U[k] || m);

const env = await initializeTestEnvironment({ projectId: 'demo-dragon-slayer', firestore: { rules: RULES } });
async function reseed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    for (const p in seed) { const d = res(seed[p]); if (p.startsWith('egg_rolls/')) d.day = wibDay(T0); if (p === 'egg_rolls/$P2') d.at = P2ROLL; await setDoc(doc(db, rp(p)), d); }
    await setDoc(doc(db, rp('egg_rolls/$P4')), { n: 1, at: WIN, day: wibDay(T0), dn: 1, st: 14, v: 1 });
  });
}
const dbFor = who => who ? env.authenticatedContext(U[who]).firestore() : env.unauthenticatedContext().firestore();

let pass = 0, fail = 0;
for (const c of cases) {
  await reseed();
  const db = dbFor(c.as);
  let p;
  if (c.get) p = getDoc(doc(db, rp(c.get)));
  else if (c.list) {
    const L = c.list, cs = [];
    for (const [f, op, v] of L.where || []) cs.push(where(f === '__name__' ? documentId() : f, op, res(v)));
    for (const [f, dir] of L.orderBy || []) cs.push(orderBy(f === '__name__' ? documentId() : f, dir));
    if (L.limit) cs.push(limit(L.limit));
    p = getDocs(query(collection(db, rp(L.path)), ...cs));
  } else if (c.tx) {
    p = runTransaction(db, async tx => {
      for (const o of c.ops) if (o.update) await tx.get(doc(db, rp(o.update)));
      for (const o of c.ops) {
        if (o.set) tx.set(doc(db, rp(o.set)), res(o.data), o.merge ? { merge: true } : {});
        else if (o.update) tx.update(doc(db, rp(o.update)), res(o.data));
        else tx.delete(doc(db, rp(o.delete)));
      }
    });
  } else if (c.ops.length === 1) {
    const o = c.ops[0];
    p = o.set ? setDoc(doc(db, rp(o.set)), res(o.data), o.merge ? { merge: true } : {}) : o.update ? updateDoc(doc(db, rp(o.update)), res(o.data)) : deleteDoc(doc(db, rp(o.delete)));
  } else {
    const b = writeBatch(db);
    for (const o of c.ops) {
      if (o.set) b.set(doc(db, rp(o.set)), res(o.data), o.merge ? { merge: true } : {});
      else if (o.update) b.update(doc(db, rp(o.update)), res(o.data));
      else b.delete(doc(db, rp(o.delete)));
    }
    p = b.commit();
  }
  let ok = true, why = '';
  try { await (c.expect ? assertSucceeds(p) : assertFails(p)); } catch (e) { ok = false; why = String(e && e.message || e).slice(0, 300); }
  ok ? pass++ : fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + (c.expect ? '[allow] ' : '[deny]  ') + c.name + (ok ? '' : '\n      ' + why));
}
await env.cleanup();
console.log(`\n${pass}/${pass + fail} cases pass` + (fail ? `, ${fail} FAIL` : ''));
process.exit(fail ? 1 : 0);
