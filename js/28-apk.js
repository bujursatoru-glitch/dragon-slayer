/* ===== Versi APK: tombol layar penuh dihapus =====
   Di APK, layar penuh diatur oleh aplikasinya sendiri, jadi kontrol ini dibuang:
   - Pengaturan: "Layar penuh otomatis" (tog:autoFS), tombol "Layar penuh" (full),
     baris "Layar penuh: ... / Keluar layar penuh" (rbfstog)
   - Menu jeda: tombol "Layar penuh" (rbfstog)
   Kontrol lain tidak berubah. */
(function () { 'use strict';
  if (typeof UI === 'undefined' || !UI.S || !UI.S.settings) return;
  const SEL = '[data-a="full"], [data-a="tog:autoFS"], [data-a="rbfstog"], .rbfs-set';
  const strip = root => { root.querySelectorAll(SEL).forEach(el => { const row = el.closest('.row'); el.remove(); if (row && !row.querySelector('button, input, select, label')) row.remove(); }); };
  for (const k of ['settings', 'pause']) { const s0 = UI.S[k]; if (!s0) continue;
    UI.S[k] = function () { const h = s0.apply(this, arguments); if (typeof h !== 'string') return h;
      try { const T = document.createElement('template'); T.innerHTML = h; strip(T.content); return T.innerHTML; } catch (e) { return h; } }; }
  /* some rows are added after the screen is drawn: clean those too */
  const sh0 = UI.show;
  UI.show = function (n) { const r = sh0.apply(this, arguments); if (n === 'settings' || n === 'pause') { try { const ui = document.getElementById('ui'); if (ui) { strip(ui); setTimeout(() => strip(ui), 60); } } catch (e) {} } return r; };
})();
