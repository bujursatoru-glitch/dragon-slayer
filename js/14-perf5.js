/* =====================================================================
   PERF5 — stability fixes on top of the DS4 performance layer
   - the menu / title scene moves at the same speed at 30, 45 or 60 FPS
     (it used to advance one step per drawn picture, so the 30 FPS
     preset and battery saver played it at half speed);
   - leaderboard pages that were read less than a minute ago are shown
     again from memory instead of being read from Firestore every time
     the player switches tabs (a new score clears it).
   ===================================================================== */
(function () {
'use strict';
if (typeof RB === 'undefined') return;
/* menu scene: advance by the game steps that really passed */
{ const d0 = window.drawTitle; let ls = -1;
  if (typeof d0 === 'function') window.drawTitle = function () { const s = RB.steps | 0;
    try { if (ls >= 0 && typeof TT !== 'undefined') { const d = s - ls; if (d > 1) TT.t += Math.min(d, 6) - 1; } } catch (e) {}
    ls = s; return d0.apply(this, arguments); }; }
/* leaderboard: one minute memory per tab */
try { if (typeof BOARD !== 'undefined' && BOARD && typeof BOARD.fetch === 'function') {
  const f0 = BOARD.fetch, C = new Map(), TTL = 60000;
  const key = () => { const k = BOARD.keys ? BOARD.keys() : {}; return BOARD.per + '|' + (BOARD.per === 'w' ? k.w : BOARD.per === 'm' ? k.m : BOARD.cat) + '|' + BOARD.cat; };
  BOARD.fetch = async function () { const k = key(), c = C.get(k);
    if (c && Date.now() - c.t < TTL) { await null; if (key() !== k) return; this.rows = c.rows; this.err = null; try { UI.refreshIf('board'); } catch (e) {} return; }
    const r = await f0.apply(this, arguments); if (!this.err && this.rows && this.rows.length) C.set(k, { t: Date.now(), rows: this.rows }); return r; };
  if (typeof BOARD.publish === 'function') { const p0 = BOARD.publish; BOARD.publish = async function () { const r = await p0.apply(this, arguments); C.clear(); return r; }; }
  RB.boardCache = { size: () => C.size, clear: () => C.clear() };
} } catch (e) { console.warn('[PERF5] board', e); }
console.log('[PERF5] ready');
})();
