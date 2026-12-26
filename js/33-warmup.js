/* =====================================================================
   DRAGON-SLAYER fase2.8: performance
   Icon warm-up: the first time Inventory, Characters, the world list or the shops open, every item icon is drawn
   and encoded at once (160 icons for a full inventory: about a quarter of a second on a slow phone). While the
   player sits on the title screen, those icons are prepared in small slices during idle time instead, so the
   screens open at once. Nothing is shown or changed; a slice stops as soon as the browser needs the time back.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof UI === 'undefined' || typeof window.IC !== 'function' || typeof window.ICV !== 'function') return;
  const ric = window.requestIdleCallback ? (f, t) => requestIdleCallback(f, { timeout: t || 5000 }) : f => setTimeout(() => f({ timeRemaining: () => 8, didTimeout: false }), 400);
  const W = window.DSWARM = { keys: [], done: 0, ran: false, screens: ['inv', 'wtio', 'chars', 'pxshop'] };
  /* the icon keys a screen needs, found by building its HTML once with icon encoding switched off */
  function collect() { const ic0 = window.IC, cache = window.ICU || {}, seen = new Set();
    window.IC = function (k) { if (cache[k]) return cache[k]; if (!seen.has(k)) { seen.add(k); W.keys.push(k); } return ''; };
    try { for (const s of W.screens) { const f = UI.S[s]; if (typeof f !== 'function') continue; try { f.call(UI); } catch (e) {} } }
    finally { window.IC = ic0; } }
  function slice(dl) { const t0 = performance.now(); let n = 0;
    if (G.state !== 'title' || UI.cur !== 'title') return void setTimeout(() => ric(slice, 2000), 3000);   /* resume when back on the title screen */
    while (W.done < W.keys.length) { if (n++ > 0 && ((dl && dl.timeRemaining && dl.timeRemaining() < 2) || performance.now() - t0 > 6)) break;
      const k = W.keys[W.done++]; try { window.IC(k); } catch (e) {} }
    if (W.done < W.keys.length) setTimeout(() => ric(slice, 100), 50); }
  function start() { if (W.ran) return; if (typeof G === 'undefined' || G.state !== 'title' || UI.cur !== 'title') return void setTimeout(start, 1500);
    W.ran = true; ric(() => { if (UI.cur !== 'title') { W.ran = false; return void setTimeout(start, 3000); } const cur = UI.cur, arg = UI.arg; collect(); UI.cur = cur; UI.arg = arg; ric(slice, 150); }, 4000); }
  setTimeout(start, 3500);
})();
