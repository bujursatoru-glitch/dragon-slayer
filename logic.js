'use strict';
/* Pure game rules used by the Cloud Functions. No Firebase here, so they can be unit tested. */
const crypto = require('crypto');
const DRAGON_EGG_CHANCE = 0.35, DRAGON_GAP = 90 * 1000;          // 35% per dragon, at most one roll per 90 s
const BIAN_CHANCE = 0.10, BIAN_STAY = 15 * 60000, BIAN_GAP = 5 * 60000;
const STREAK_DAYS = 7;
/* must stay identical to BIAN_GOODS in the game: [type, id, price, quantity] */
const BIAN_GOODS = [['g', 'eclipse', 4200, 1], ['g', 'ancient', 3800, 1], ['g', 'h_tiara', 2600, 1], ['g', 'a_hour', 3000, 1], ['g', 'a_seal', 1800, 1], ['e', 'royal', 2400, 2], ['e', 'rare', 1100, 3], ['m', 'ing2', 260, 5], ['m', 'ing3', 700, 3], ['m', 'm6b', 420, 4], ['m', 'm9b', 900, 2], ['m', 'm5b', 320, 4]];
const TITLE = { overall1: ['legend', 'Legend of Dragon-Slayer'], overall: ['champion', 'Grand Champion'], pvp: ['pvpgm', 'PvP Grandmaster'], boss: ['bossking', 'Ultimate Boss Slayer'] };

const rand01 = () => crypto.randomInt(0, 1000000000) / 1000000000;
const roll = (p, rnd = rand01) => rnd() < p;
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function bianStock(seed) { const r = mulberry(seed || 1), idx = BIAN_GOODS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const o = {}; idx.slice(0, 4).forEach(i => { o[i] = BIAN_GOODS[i][3]; }); return o; }
/* Bian: one draw per BIAN_GAP. While he is here the same visit is returned, so re-entering the lobby cannot reroll. */
function bianVisit(prev, now, rnd = rand01, seedFn = () => crypto.randomInt(1, 2147483647)) { prev = prev || {};
  if (prev.until > now && prev.stock) return { state: prev, here: true, changed: false };
  if (prev.last && now >= prev.last && now - prev.last < BIAN_GAP) return { state: prev, here: false, changed: false };
  const here = roll(BIAN_CHANCE, rnd), state = { last: now, until: 0, seed: 0, stock: null, visits: (prev.visits | 0) + 1, seen: (prev.seen | 0) + (here ? 1 : 0) };
  if (here) { state.seed = seedFn(); state.until = now + BIAN_STAY; state.stock = bianStock(state.seed); }
  return { state, here, changed: true }; }
function bianBuy(prev, i, seed, now) { if (!prev || !(prev.until > now) || !prev.stock) return { ok: false, why: 'gone' }; if ((prev.seed | 0) !== (seed | 0)) return { ok: false, why: 'stale' };
  const k = String(i | 0); if (!BIAN_GOODS[i | 0] || !(prev.stock[k] > 0)) return { ok: false, why: 'sold-out' };
  const stock = Object.assign({}, prev.stock); stock[k]--; return { ok: true, state: Object.assign({}, prev, { stock }), item: BIAN_GOODS[i | 0], left: stock[k] }; }
function dragonRoll(prev, now, rnd = rand01) { prev = prev || {}; if (prev.lastRoll && now >= prev.lastRoll && now - prev.lastRoll < DRAGON_GAP) return { ok: false };
  const win = roll(DRAGON_EGG_CHANCE, rnd); return { ok: true, win, state: { lastRoll: now, rolls: (prev.rolls | 0) + 1, dragonEggs: (prev.dragonEggs | 0) + (win ? 1 : 0) } }; }

/* Hall of Legends. tops = { overall: [{uid,name,ch}], pvp: [...], boss: [...] } in rank order (max 3 each). day = 'YYYY-MM-DD'.
   A player's streak grows only if they were in the same category's Top 3 on the previous calendar day; otherwise it restarts at 1. */
const prevDay = d => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };
function streakUpdate(prev, tops, day) { prev = prev || {}; if (prev.day === day) return { state: prev, awards: [], changed: false };
  const cont = prev.day === prevDay(day), cats = {}, awards = [];
  for (const cat of ['overall', 'pvp', 'boss']) { cats[cat] = {}; const old = (cont && prev.cats && prev.cats[cat]) || {};
    (tops[cat] || []).slice(0, 3).forEach((e, k) => { if (!e || !e.uid) return; const o = old[e.uid], streak = o ? (o.streak | 0) + 1 : 1, since = o ? o.since : day;
      cats[cat][e.uid] = { streak, since, rank: k + 1, name: String(e.name || 'Hunter').slice(0, 24), ch: e.ch === 'sya' ? 'sya' : 'sam' };
      if (streak % STREAK_DAYS === 0) { const T = cat === 'overall' ? (k === 0 ? TITLE.overall1 : TITLE.overall) : TITLE[cat]; const from = new Date(day + 'T00:00:00Z'); from.setUTCDate(from.getUTCDate() - (STREAK_DAYS - 1));
        awards.push({ uid: e.uid, name: cats[cat][e.uid].name, ch: cats[cat][e.uid].ch, cat, rank: k + 1, tk: T[0], title: T[1], from: from.toISOString().slice(0, 10), to: day }); } }); }
  return { state: { day, cats }, awards, changed: true }; }

module.exports = { DRAGON_EGG_CHANCE, DRAGON_GAP, BIAN_CHANCE, BIAN_STAY, BIAN_GAP, STREAK_DAYS, BIAN_GOODS, rand01, roll, mulberry, bianStock, bianVisit, bianBuy, dragonRoll, streakUpdate, prevDay };
