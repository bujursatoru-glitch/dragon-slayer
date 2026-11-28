'use strict';
/* DRAGON SLAYER | Cloud Functions (Firebase, 2nd gen, Node 20)
   The game calls these from the browser. Each one checks who is calling, applies the rule on the server, and writes the
   result to a document the browser can read but never write (vault/{uid}, hall/*). See firestore.rules. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');
const L = require('./logic');
admin.initializeApp(); const db = admin.firestore();
setGlobalOptions({ region: 'asia-southeast1', maxInstances: 10 });
const uidOf = req => { if (!req.auth || !req.auth.uid) throw new HttpsError('unauthenticated', 'Sign in first.'); return req.auth.uid; };
const vault = uid => db.collection('vault').doc(uid);

/* 35% Dragon Egg after a dragon boss. The server decides the roll and limits how often it can be asked. */
exports.rollDragonEgg = onCall(async req => { const uid = uidOf(req), now = Date.now(), boss = String((req.data && req.data.boss) || '').slice(0, 40), map = Number(req.data && req.data.map) | 0;
  return db.runTransaction(async tx => { const ref = vault(uid), snap = await tx.get(ref), v = snap.exists ? snap.data() : {}, r = L.dragonRoll(v.dragon, now);
    if (!r.ok) throw new HttpsError('resource-exhausted', 'One roll per dragon.');
    const log = (v.dragonLog || []).slice(-19); log.push({ t: now, boss, map, win: r.win });
    tx.set(ref, { dragon: r.state, dragonLog: log, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    return { win: r.win, eggs: r.state.dragonEggs, rolls: r.state.rolls }; }); });

/* Bian: 10% when the lobby is entered, one draw per 5 minutes, stock fixed for the visit. */
exports.bianVisit = onCall(async req => { const uid = uidOf(req), now = Date.now();
  return db.runTransaction(async tx => { const ref = vault(uid), snap = await tx.get(ref), v = snap.exists ? snap.data() : {}, r = L.bianVisit(v.bian, now);
    if (r.changed) tx.set(ref, { bian: r.state, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    return r.here ? { here: true, seed: r.state.seed, stock: r.state.stock, until: r.state.until } : { here: false }; }); });
exports.bianBuy = onCall(async req => { const uid = uidOf(req), now = Date.now(), i = Number(req.data && req.data.i) | 0, seed = Number(req.data && req.data.seed) | 0;
  return db.runTransaction(async tx => { const ref = vault(uid), snap = await tx.get(ref), v = snap.exists ? snap.data() : {}, r = L.bianBuy(v.bian, i, seed, now);
    if (!r.ok) throw new HttpsError('failed-precondition', r.why);
    const log = (v.bianLog || []).slice(-29); log.push({ t: now, item: r.item[1], price: r.item[2] });
    tx.set(ref, { bian: r.state, bianLog: log, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    return { ok: true, left: r.left }; }); });

/* Hall of Legends: once a day, record the Top 3 of each category and extend or reset every streak. */
async function hallRun(day) { const tops = {};
  for (const [cat, field] of [['overall', 'lvl'], ['pvp', 'pvp'], ['boss', 'boss']]) { const s = await db.collection('board').orderBy(field, 'desc').limit(3).get(); tops[cat] = s.docs.map(d => ({ uid: d.id, name: d.data().name, ch: d.data().ch })); }
  const sref = db.collection('hall').doc('state'), lref = db.collection('hall').doc('legends');
  return db.runTransaction(async tx => { const snap = await tx.get(sref), r = L.streakUpdate(snap.exists ? snap.data() : {}, tops, day); if (!r.changed) return { day, awards: 0, skipped: true };
    tx.set(sref, Object.assign({ updatedAt: admin.firestore.FieldValue.serverTimestamp() }, r.state));
    if (r.awards.length) { tx.set(lref, { list: admin.firestore.FieldValue.arrayUnion(...r.awards), updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      for (const a of r.awards) tx.set(vault(a.uid), { titles: admin.firestore.FieldValue.arrayUnion(a.tk) }, { merge: true }); }
    return { day, awards: r.awards.length }; }); }
exports.hallDaily = onSchedule({ schedule: '5 0 * * *', timeZone: 'Asia/Makassar' }, async () => { const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10); const r = await hallRun(day); console.log('hallDaily', JSON.stringify(r)); });
