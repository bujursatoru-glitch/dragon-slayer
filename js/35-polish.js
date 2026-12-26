/* =====================================================================
   DRAGON-SLAYER · fase3.0 · small screens
   Notices in menus come from the bottom edge, so they no longer cover page titles, Back and the menu itself.
   Styles: #ds30-css in index.html.
   ===================================================================== */
(function () {
'use strict';
if (typeof UI === 'undefined' || typeof G === 'undefined') return;
const D = document, W = window;
const box = el => { const r = el.getBoundingClientRect(); try { if (typeof VP !== 'undefined' && VP.rot) return { x: innerHeight - r.bottom, y: r.left }; } catch (e) {} return { x: r.left, y: r.top }; };
const story = () => { try { return !!(W.STORYX && STORYX.VN && STORYX.VN.active); } catch (e) { return false; } };
/* menus only: in a level the lower half belongs to the buttons, in a story scene to the dialog box */
const inMenu = () => G.state === 'title' && !!UI.cur && !/^(hud|load|vn|storyend|win|over)$/.test(UI.cur) && !story();

const T = D.getElementById('toasts');
function place() {
  const low = inMenu(); T.classList.toggle('low', low); if (!low) return;
  /* main menu: above the bottom row and left of the mode list; every other page: at the bottom, centred */
  let y = 14, x = '50%';
  if (UI.cur === 'title') { const dock = D.querySelector('#ui .dsDock'), M = D.querySelector('#ui .dsModes'); if (dock) y = Math.max(14, Math.round(VP.h - box(dock).y + 6)); if (M && dock) { const m = box(M), k = box(dock); if (m.x > VP.w / 2) x = Math.round((k.x + m.x) / 2) + 'px'; } }
  T.style.setProperty('--tlow', y + 'px'); T.style.setProperty('--tcx', x);
}
if (T && typeof UI.note === 'function') {
  const n0 = UI.note;
  UI.note = function () { try { if (!T.querySelector('.note:not(.out)')) place(); } catch (e) {} return n0.apply(this, arguments); };
  /* a notice that is still up when the page changes moves with it */
  const s0 = UI.show;
  UI.show = function () { const r = s0.apply(this, arguments); try { if (T.childElementCount) place(); } catch (e) {} return r; };
}

/* ---------- the phone's screen stays on ----------
   It was held only from the start of a level and not asked for again after switching apps during a story scene, so the screen
   dimmed and switched off in the middle of a scene. Now: on during levels and story, and in menus until 3 minutes without a touch. */
let touchT = performance.now(); const input = () => { touchT = performance.now(); if (!UI.wl) awake(); };
const need = () => !D.hidden && ((!!G.lvl && G.state !== 'title') || story() || performance.now() - touchT < 180000);
const wake0 = UI.wake; UI.wake = function (on) { return wake0.call(this, on || need()); };
function awake() { try { const n = need(); if (n !== !!UI.wl) UI.wake(n); } catch (e) {} }
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, input, { capture: true, passive: true });
D.addEventListener('visibilitychange', () => { if (!D.hidden) { touchT = performance.now(); awake(); } });
setInterval(awake, 15000);
})();
