/* =====================================================================
   DRAGON-SLAYER | SUPPORT DEVELOPER
   A quiet place for players who want to support the game: a voluntary QRIS donation,
   the official WhatsApp channel, and a word from the developer.

   CONFIGURATION (DS_SUPPORT below)
   - qris:  the official QRIS image. A data URI is embedded; a file name next to index.html also
            works (for example 'qris-dragon-slayer.jpg'). Empty or unreadable shows a placeholder
            with these instructions instead of a code.
   - crop:  where the white QRIS card sits inside that image, in pixels, so the code can be shown
            large. Set to null to show the whole image.

   HONESTY RULES BUILT IN
   - The QRIS is static: the game never edits it and cannot see payments. The amount buttons only
     tell the player what to type in their own payment app.
   - Nothing says a donation succeeded. After "I have donated" the thank-you is worded as
     conditional on the payment app.
   - Nothing is stored unless the player chooses to send a confirmation (Mega Update, 88-wa.js):
     amount, name and message go to Firestore for the admin to check by hand. A donation never
     gives items.
   ===================================================================== */
(function () {
'use strict';
if (typeof UI === 'undefined' || !UI.S || typeof UIX === 'undefined') return;
const D = document;
const CFG = window.DS_SUPPORT = {
  qris: 'assets/qris.jpg?v=f297b253',
  crop: { x: 54, y: 148, w: 532, h: 618, W: 640, H: 907 },
  merchant: 'Game', nmid: 'ID1026650229440',
  channel: 'https://whatsapp.com/channel/0029VbEWyrYIt5s0NnX2rz2a',
  channelName: 'DRAGON-SLAYER OFFICIAL CHANNEL',
  developer: 'Muhamad Syamsuri al aziz',
  amounts: [5000, 10000, 15000, 25000, 50000], min: 1000, max: 10000000
};
const CHANNEL_OK = /^https:\/\/whatsapp\.com\/channel\/[A-Za-z0-9]{10,40}$/;

const L2 = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const rp = n => 'Rp' + (n | 0).toLocaleString('id-ID');
const digits = s => String(s || '').replace(/\D/g, '').replace(/^0+/, '').slice(0, 9);
const grp = s => s ? (+s).toLocaleString('id-ID') : '';
const ST = { view: 'main', amt: 25000, free: false, freeVal: '' };
const ICON = k => { try { return img(k, 'pi'); } catch (e) { return ''; } };
const low = () => { try { if ((SAVE.set.q | 0) === 0) return true; if (window.PERF6 && PERF6.report && PERF6.report().preset === 'low') return true; return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
let pipURL = null;
const pip = () => { if (pipURL !== null) return pipURL; pipURL = ''; try { const c = STORYX.frameOf('pip', 'happy', 0, 0, 0) || STORYX.frameOf('pip', 'normal', 0, 0, 0); pipURL = c.toDataURL(); } catch (e) {} return pipURL; };
const BACK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5L5 8l5.5 5.5" fill="none" stroke="#f6d98d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WA = '<svg class="supWaI" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.2C9 3.2 3.3 8.8 3.3 15.7c0 2.3.6 4.5 1.8 6.4L3.2 28.8l6.9-1.8c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.6 12.7-12.6S23 3.2 16 3.2z" fill="#25d366"/><path d="M12.1 9.6c-.3-.7-.6-.7-.9-.7h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.4s1.5 3.9 1.7 4.2c.2.3 2.9 4.6 7.1 6.2 3.5 1.4 4.2 1.1 5 1 .8-.1 2.4-1 2.8-1.9.3-.9.3-1.7.2-1.9-.1-.2-.4-.3-.8-.5l-2.8-1.4c-.4-.2-.7-.2-.9.2-.3.4-1.1 1.4-1.3 1.6-.2.3-.5.3-.9.1-.4-.2-1.8-.7-3.4-2.1-1.3-1.1-2.1-2.5-2.4-2.9-.2-.4 0-.7.2-.9l.6-.7c.2-.2.3-.4.4-.7.1-.3.1-.5 0-.7l-1.3-3.2z" fill="#fff"/></svg>';
const HEART = '<svg class="supHeart" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.2S1.5 10.3 1.5 5.6C1.5 3.6 3 2 5 2c1.3 0 2.4.7 3 1.8C8.6 2.7 9.7 2 11 2c2 0 3.5 1.6 3.5 3.6 0 4.7-6.5 8.6-6.5 8.6z" fill="#e8455a" stroke="#ffb3bd" stroke-width=".8"/></svg>';

/* the QRIS card, cropped by CSS from the untouched image, or the placeholder */
const PH = () => `<span class="supPh"><b>${L2('QRIS not set yet', 'QRIS belum dipasang')}</b><small>${L2('Developer: put the official QRIS image in DS_SUPPORT.qris inside index.html (a data URI, or a file name such as qris.jpg next to index.html).', 'Developer: isi DS_SUPPORT.qris di index.html dengan gambar QRIS resmi (data URI, atau nama file seperti qris.jpg di samping index.html).')}</small></span>`;
const qr = cls => { if (!CFG.qris || CFG.qris.indexOf('__QRIS') === 0) return `<span class="supQrBox ${cls} noqr">${PH()}</span>`;
  const c = CFG.crop, st = c ? `width:${(c.W / c.w * 100).toFixed(3)}%;left:${(-c.x / c.w * 100).toFixed(3)}%;top:${(-c.y / c.h * 100).toFixed(3)}%` : '';
  return `<span class="supQrBox ${cls}${c ? ' crop' : ''}"${c ? ` style="aspect-ratio:${c.w}/${c.h}"` : ''}><img src="${CFG.qris}" alt="QRIS DRAGON-SLAYER" style="${st}" draggable="false" onerror="this.parentNode.classList.add('noqr')">${PH()}</span>`; };

const bar = title => { let h = ''; try { h = hd('heart', title); } catch (e) { h = `<div class="bar"><h2>${title}</h2></div>`; }
  return h.replace('<div class="bar">', `<div class="bar"><button class="ds-x" data-a="supback" aria-label="${L2('Back', 'Kembali')}">${BACK}</button>`); };
const embers = () => low() ? '' : `<span class="supFx" aria-hidden="true">${'<i></i>'.repeat(9)}</span>`;
const pipBox = cls => { const u = pip(); return `<span class="supPip ${cls || ''}" aria-hidden="true">${u ? `<img src="${u}" alt="">` : HEART}</span>`; };

function main() {
  const chips = CFG.amounts.map(a => `<button class="supChip${!ST.free && ST.amt === a ? ' on' : ''}" data-a="supamt:${a}">${rp(a)}</button>`).join('')
    + `<button class="supChip free${ST.free ? ' on' : ''}" data-a="supamt:free">${L2('Custom', 'Nominal bebas')}</button>`;
  const free = ST.free ? `<label class="supFree"><span>Rp</span><input id="supFreeIn" type="text" inputmode="numeric" autocomplete="off" maxlength="11" placeholder="${L2('e.g. 20.000', 'contoh 20.000')}" value="${grp(ST.freeVal)}" aria-label="${L2('Custom amount in rupiah', 'Nominal bebas dalam rupiah')}"></label>` : '';
  return `${bar(L2('Support Developer', 'Dukung Developer'))}${embers()}
<div class="supG">
  <section class="supCard supDon">
    <h3>${HEART}${L2('QRIS Donation', 'Donasi QRIS')}<span class="supTag">${L2('Voluntary', 'Sukarela')}</span></h3>
    <div class="supDonB">
      <button class="supQr" data-a="supdo" aria-label="${L2('Open the QRIS', 'Buka QRIS')}">${qr('thumb')}</button>
      <div class="supAmt">
        <p class="supLbl">${L2('Choose an amount', 'Pilih nominal')}</p>
        <div class="supChips">${chips}</div>${free}
        <button class="pri supGo" data-a="supdo">${HEART}<span>${L2('DONATE NOW', 'DONASI SEKARANG')}</span></button>
      </div>
    </div>
    <p class="supNote">${L2('Donations are entirely voluntary. Every feature stays playable without donating, and a donation gives no in-game items.', 'Donasi sepenuhnya sukarela. Semua fitur tetap bisa dimainkan tanpa donasi, dan donasi tidak memberi item di dalam game.')}</p>${window.DSDON ? DSDON.main() : ''}
    <p class="supTy">Thank You for Supporting DRAGON-SLAYER</p>
  </section>
  <div class="supCol">
    <section class="supCard supCh">
      <div class="supChH">${WA}<div><b>${CFG.channelName}</b><small>${L2('WhatsApp channel', 'Saluran WhatsApp')}</small></div></div>
      <p>${L2('Development progress, update news, new features, maintenance notices, sneak peeks, and the latest word from the developer.', 'Perkembangan game, info update, fitur baru, pengumuman maintenance, sneak peek, dan kabar terbaru dari developer.')}</p>
      <button class="supWaBtn" data-a="supwa">${WA}<span>${L2('JOIN THE OFFICIAL CHANNEL', 'GABUNG SALURAN RESMI')}</span></button>
    </section>
    <section class="supCard supDev">${pipBox()}
      <div class="supDevT"><b>DRAGON-SLAYER</b><small>Developer: ${CFG.developer}</small>
      <p>${L2('DRAGON-SLAYER is still in development. Every bit of support from players means a great deal and helps this game keep growing.', 'DRAGON-SLAYER masih dalam tahap pengembangan. Setiap dukungan dari pemain sangat berarti untuk membantu perkembangan game ini.')}</p></div>
    </section>
  </div>
</div>`;
}

function pay() {
  const ok = !!CFG.qris && CFG.qris.indexOf('__QRIS') !== 0;
  return `${bar(L2('QRIS Donation', 'Donasi QRIS'))}
<div class="supPay">
  <figure class="supBig"><button class="supQr big" data-a="supzoom" aria-label="${L2('Show the code full screen', 'Tampilkan kode layar penuh')}">${qr('big')}</button>
    <figcaption>${L2('Merchant in your app', 'Merchant di aplikasimu')}: <b>${CFG.merchant}</b> · NMID ${CFG.nmid}<br><small>${L2('Tap the code to enlarge it', 'Ketuk kode untuk memperbesar')}</small></figcaption></figure>
  <div class="supSteps">
    <div class="supSum"><span><small>${L2('Your donation', 'Donasimu')}</small><b>${rp(ST.amt)}</b></span><button data-a="supcopy">${L2('Copy amount', 'Salin nominal')}</button></div>
    <ol>
      <li>${L2('Open GoPay, a mobile banking app, or any e-wallet that accepts QRIS.', 'Buka GoPay, m-banking, atau e-wallet apa pun yang menerima QRIS.')}</li>
      <li>${L2('Scan this code from another phone, or save the image and choose it from your gallery.', 'Scan kode ini dari HP lain, atau simpan gambarnya lalu pilih dari galeri.')}</li>
      <li>${L2('Type the amount above yourself: this QRIS does not fill it in.', 'Ketik sendiri nominal di atas: QRIS ini tidak mengisinya otomatis.')}</li>
      <li>${L2('Check that the merchant reads "' + CFG.merchant + '", then confirm in your app.', 'Pastikan nama merchant tertulis "' + CFG.merchant + '", lalu konfirmasi di aplikasimu.')}</li>
    </ol>
    <div class="row"><button data-a="supsave"${ok ? '' : ' disabled'}>${L2('Save QRIS image', 'Simpan gambar QRIS')}</button><button class="pri" data-a="supdone">${L2('I have donated', 'Saya sudah berdonasi')}</button></div>
  </div>
</div>`;
}

function thanks() {
  return `${bar(L2('Thank You', 'Terima Kasih'))}${embers()}
<div class="supThx">${pipBox('big')}
  <div class="supThxT">
    <h3>${L2('Thank you for your kindness', 'Terima kasih atas kebaikanmu')}</h3>
    <p class="supTy">Thank You for Supporting DRAGON-SLAYER</p>
    <p>${L2('The game cannot check payments by itself. If the transaction went through in your payment app, your donation goes straight to the developer. If it did not, you can try again any time; there is no rush.', 'Game tidak bisa memeriksa pembayaran secara otomatis. Jika transaksi sudah berhasil di aplikasi pembayaranmu, donasimu langsung sampai ke developer. Jika belum, kamu bisa mencobanya lagi kapan saja, tidak perlu terburu-buru.')}</p>
    <div class="row"><button class="supWaBtn" data-a="supwa">${WA}<span>${L2('JOIN THE OFFICIAL CHANNEL', 'GABUNG SALURAN RESMI')}</span></button>${window.DSDON ? DSDON.thanks(ST.amt) : ''}<button class="pri" data-a="supback">${L2('Done', 'Selesai')}</button></div>
  </div>
</div>`;
}

UI.S.support = function () {
  const body = ST.view === 'pay' ? pay() : ST.view === 'thanks' ? thanks() : main();
  return `<div class="panel wide dsSup v-${ST.view}${low() ? ' lowfx' : ''}">${body}</div>`;
};

/* ---------- actions ---------- */
const rer = () => { try { if (UI.cur === 'support') UI.show('support'); } catch (e) {} };
const focusFree = () => setTimeout(() => { const i = D.getElementById('supFreeIn'); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }, 30);
UIX.supamt = function (x) { if (x === 'free') { ST.free = true; rer(); focusFree(); return; } const v = +x; if (CFG.amounts.indexOf(v) >= 0) { ST.amt = v; ST.free = false; } rer(); };
UIX.supdo = function () {
  if (ST.free) { const v = +digits(ST.freeVal);
    if (!v || v < CFG.min || v > CFG.max) { try { AU.sfx('err'); } catch (e) {} UI.toast(L2('Custom amount', 'Nominal bebas'), L2('Enter between ' + rp(CFG.min) + ' and ' + rp(CFG.max) + '.', 'Masukkan antara ' + rp(CFG.min) + ' dan ' + rp(CFG.max) + '.')); focusFree(); return; }
    ST.amt = v; }
  ST.view = 'pay'; rer(); };
const unzoom = () => { const z = D.getElementById('supZoomOv'); if (z) { z.remove(); return true; } return false; };
UIX.supzoom = function () { if (unzoom()) return; const z = D.createElement('div'); z.id = 'supZoomOv'; z.className = 'supZoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'QRIS');
  z.innerHTML = qr('full') + `<small>${L2('Tap anywhere to close', 'Ketuk di mana saja untuk menutup')}</small>`; z.addEventListener('click', e => { e.stopPropagation(); unzoom(); }); D.body.appendChild(z); };
UIX.supdone = function () { unzoom(); ST.view = 'thanks'; rer(); };
UIX.supback = function () { if (unzoom()) return; if (ST.view !== 'main') { ST.view = 'main'; rer(); return; } UI.back(); };
UIX.supcopy = function () { const v = String(ST.amt), done = () => UI.toast(L2('Copied', 'Disalin'), L2('Amount ' + rp(ST.amt) + ' is ready to paste.', 'Nominal ' + rp(ST.amt) + ' siap ditempel.'));
  const old = () => { try { const t = D.createElement('textarea'); t.value = v; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; D.body.appendChild(t); t.select(); const ok = D.execCommand('copy'); t.remove(); if (ok) done(); else UI.toast(L2('Amount', 'Nominal'), rp(ST.amt)); } catch (e) { UI.toast(L2('Amount', 'Nominal'), rp(ST.amt)); } };
  try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(done, old); else old(); } catch (e) { old(); } };
UIX.supsave = function () { if (!CFG.qris || CFG.qris.indexOf('__QRIS') === 0) return;
  try { const a = D.createElement('a'); a.href = CFG.qris; a.download = 'QRIS-DRAGON-SLAYER.jpg'; a.rel = 'noopener'; D.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  UI.toast(L2('QRIS image', 'Gambar QRIS'), L2('Saved to your downloads. If nothing appeared, take a screenshot of the code instead.', 'Disimpan ke unduhan. Kalau tidak muncul, ambil screenshot kodenya saja.')); };
UIX.supwa = function () { const u = CFG.channel;
  if (!CHANNEL_OK.test(u)) { console.warn('[SUPPORT] channel link rejected'); return; }               /* only the official channel address ever opens */
  if (window.DSOFF && DSOFF.on) { UI.toast(L2('Needs internet', 'Butuh internet'), L2('Connect to the internet to open the official channel.', 'Sambungkan internet untuk membuka saluran resmi.')); return; }
  let w = null; try { w = window.open(u, '_blank', 'noopener,noreferrer'); } catch (e) {}
  if (!w) { try { const a = D.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; D.body.appendChild(a); a.click(); a.remove(); } catch (e) {} } };
UIX.supopen = function () { UI.go('support'); };

/* custom amount: digits only, grouped as the player types; Enter donates */
D.addEventListener('input', e => { const i = e.target; if (!i || i.id !== 'supFreeIn') return; ST.freeVal = digits(i.value); const g = grp(ST.freeVal); if (i.value !== g) { i.value = g; try { i.setSelectionRange(g.length, g.length); } catch (er) {} } }, true);
D.addEventListener('keydown', e => { if (e.key === 'Escape' && unzoom()) { e.stopPropagation(); e.preventDefault(); return; } const i = e.target; if (!i || i.id !== 'supFreeIn') return; e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); UIX.supdo.call(UI); } }, true);

/* opening the screen always starts from its first view */
{ const sh0 = UI.show; UI.show = function (n) { if (n !== 'support' || UI.cur !== 'support') unzoom(); if (n === 'support' && UI.cur !== 'support') ST.view = 'main'; return sh0.apply(this, arguments); }; }

/* ---------- entries: title top bar (heart), the More screen ---------- */
const seen = () => { try { return localStorage.getItem('ds_sup_seen') === '1'; } catch (e) { return true; } };
{ const t0 = UI.S.title; UI.S.title = function () { let h = t0.apply(this, arguments); try {
    const b = `<button class="dsQb dsSupQ${seen() ? '' : ' new'}" data-a="go:support" aria-label="${L2('Support Developer', 'Dukung Developer')}">${ICON('heart')}<em>${L2('Support', 'Dukung')}</em></button>`;
    if (h.indexOf('data-a="go:support"') < 0) { const k = h.indexOf('<button class="dsQb" data-a="go:settings"'); if (k >= 0) h = h.slice(0, k) + b + h.slice(k); else { const n = h.indexOf('<nav class="dsQ">'); if (n >= 0) h = h.slice(0, n + 17) + b + h.slice(n + 17); } }
  } catch (e) {} return h; }; }
if (UI.S.dsmore) { const m0 = UI.S.dsmore; UI.S.dsmore = function () { let h = m0.apply(this, arguments); try { if (h.indexOf('data-a="go:support"') >= 0) return h;
    const m = h.match(/<span class="ic">(<img class="([^"]+)")/), cls = m ? m[2] : 'pi'; let ic = ''; try { ic = img('heart', cls); } catch (e) {}
    const it = `<button class="dsMore" data-a="go:support"><span class="ic">${ic}</span><span class="tx"><b>${L2('Support Developer', 'Dukung Developer')}</b><small>${L2('QRIS donation, official channel', 'Donasi QRIS, saluran resmi')}</small></span></button>`;
    const k = h.indexOf('<button class="dsMore" data-a="go:credits"'); h = k >= 0 ? h.slice(0, k) + it + h.slice(k) : h.replace('</div><div class="row end">', it + '</div><div class="row end">'); } catch (e) {} return h; }; }
{ const s1 = UI.show; UI.show = function (n) { if (n === 'support') { try { localStorage.setItem('ds_sup_seen', '1'); } catch (e) {} } return s1.apply(this, arguments); }; }

/* ---------- look: dark fantasy, red accents, light motion (transform and opacity only) ---------- */
try { const st = D.createElement('style'); st.id = 'ds-support-css'; st.textContent = `
.dsQb.dsSupQ{position:relative}
.dsQb.dsSupQ img{filter:drop-shadow(0 0 4px rgba(232,69,90,.75));animation:supBeat 2.8s ease-in-out infinite}
.dsQb.dsSupQ.new::after{content:"";position:absolute;top:2px;right:8px;width:8px;height:8px;border-radius:50%;background:#e8455a;box-shadow:0 0 0 2px #1a0a0e}
.lowfx .dsQb.dsSupQ img,.ds-lowmotion .dsQb.dsSupQ img{animation:none}
@keyframes supBeat{0%,70%,100%{transform:scale(1)}78%{transform:scale(1.16)}86%{transform:scale(.98)}92%{transform:scale(1.08)}}
.dsSup{position:relative;display:flex;flex-direction:column;gap:8px;overflow-x:hidden;background:radial-gradient(110% 80% at 50% -12%,rgba(150,22,32,.34),rgba(0,0,0,0) 62%),var(--panel,#120a0d)}
.dsSup>.bar{position:relative;z-index:2}
.dsSup .supFx{position:absolute;top:0;right:0;bottom:0;left:0;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.dsSup .supFx i{position:absolute;bottom:-8px;width:3px;height:3px;border-radius:50%;background:#ff8a4a;box-shadow:0 0 6px 1px rgba(255,110,60,.8);opacity:0;animation:supEmb 7s linear infinite;will-change:transform,opacity}
.dsSup .supFx i:nth-child(1){left:6%;animation-delay:0s}.dsSup .supFx i:nth-child(2){left:17%;animation-delay:2.1s;animation-duration:8s}.dsSup .supFx i:nth-child(3){left:29%;animation-delay:4.3s}.dsSup .supFx i:nth-child(4){left:41%;animation-delay:1.2s;animation-duration:9s}.dsSup .supFx i:nth-child(5){left:55%;animation-delay:3.4s}.dsSup .supFx i:nth-child(6){left:66%;animation-delay:5.6s;animation-duration:8.5s}.dsSup .supFx i:nth-child(7){left:77%;animation-delay:.6s}.dsSup .supFx i:nth-child(8){left:88%;animation-delay:2.8s;animation-duration:7.5s}.dsSup .supFx i:nth-child(9){left:95%;animation-delay:4.9s}
@keyframes supEmb{0%{transform:translate3d(0,0,0);opacity:0}12%{opacity:.85}100%{transform:translate3d(14px,-340px,0);opacity:0}}
.dsSup .supG{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:10px}
.dsSup .supCol{display:flex;flex-direction:column;gap:10px;min-width:0}
.dsSup .supCard{position:relative;padding:9px 12px;border:1px solid rgba(232,69,90,.26);border-radius:8px;background:linear-gradient(180deg,rgba(44,12,16,.94),rgba(18,8,11,.94));box-shadow:inset 0 1px 0 rgba(255,220,180,.06),0 6px 16px rgba(0,0,0,.35)}
.dsSup .supCard::before{content:"";position:absolute;left:12px;right:12px;top:0;height:2px;background:linear-gradient(90deg,transparent,#e8455a,transparent);opacity:.8}
.dsSup h3{display:flex;align-items:center;gap:7px;margin:0 0 8px;font-family:var(--f-disp,serif);font-size:15px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#f3d9a0}
.dsSup .supHeart{width:15px;height:15px;flex:0 0 auto}
.dsSup .supTag{margin-left:auto;padding:2px 8px;font:700 10px/1.5 var(--f-sans,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#ffd6db;border:1px solid rgba(232,69,90,.6);border-radius:20px;background:rgba(232,69,90,.14)}
.dsSup .supDonB{display:flex;gap:12px;align-items:flex-start}
.dsSup .supQr{flex:0 0 auto;padding:4px;border:0;border-radius:8px;background:#fff;box-shadow:0 0 0 2px rgba(232,69,90,.55),0 8px 20px rgba(0,0,0,.5);cursor:zoom-in;transition:transform .18s ease}
.dsSup .supQr:active{transform:scale(.97)}
.dsSup .supQr.big{display:block;padding:6px}
.supQrBox{position:relative;display:block;overflow:hidden;border-radius:5px;background:#fff}
.supQrBox.crop img{position:absolute;max-width:none;height:auto;display:block;user-select:none;-webkit-user-drag:none}
.supQrBox:not(.crop) img{display:block;width:100%;height:auto}
.supQrBox.thumb{width:104px}
.supQrBox.big{height:min(50vh,236px);width:auto}
.supQrBox.full{height:min(86vh,560px);width:auto}
.supQrBox .supPh{display:none}
.supQrBox.noqr{display:flex;align-items:center;justify-content:center;aspect-ratio:532/618;min-width:104px;background:repeating-linear-gradient(45deg,#1c0f13 0 8px,#24131a 8px 16px);border:1px dashed rgba(232,69,90,.6)}
.supQrBox.noqr img{display:none}
.supQrBox.noqr .supPh{display:flex;flex-direction:column;gap:4px;padding:8px;text-align:center}
.supPh b{font:700 11px/1.2 var(--f-sans,sans-serif);color:#ffd6db;letter-spacing:.06em;text-transform:uppercase}
.supPh small{font-size:10px;line-height:1.3;color:#c8b8aa}
.dsSup .supAmt{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.dsSup .supLbl{margin:0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#bfa58a}
.dsSup .supChips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.dsSup .supChip{min-height:31px;padding:4px 6px;font:700 13px/1.1 var(--f-sans,sans-serif);color:#f3ead7;background:rgba(255,255,255,.04);border:1px solid rgba(243,217,160,.18);border-radius:6px;transition:background .15s,border-color .15s,transform .15s}
.dsSup .supChip.free{font-size:12px}
.dsSup .supChip.on{color:#fff;background:linear-gradient(180deg,#b8262f,#7a1018);border-color:#ff7a86;box-shadow:0 0 0 1px rgba(255,122,134,.35),0 0 12px rgba(232,69,90,.35)}
.dsSup .supChip:active{transform:scale(.96)}
.dsSup .supFree{display:flex;align-items:center;gap:6px;padding:0 10px;height:36px;border:1px solid #ff7a86;border-radius:6px;background:rgba(0,0,0,.35)}
.dsSup .supFree span{font-weight:700;color:#f3d9a0}
.dsSup .supFree input{flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:#fff;font:700 16px var(--f-sans,sans-serif);letter-spacing:.04em}
.dsSup .supGo{display:flex;align-items:center;justify-content:center;gap:8px;min-height:38px;font-family:var(--f-disp,serif);font-weight:800;letter-spacing:.1em;background:linear-gradient(180deg,#d63440,#8a1420);border-color:#ff8a94;color:#fff;box-shadow:0 0 0 1px rgba(255,138,148,.3),0 6px 18px rgba(200,30,45,.35)}
.dsSup .supGo .supHeart{width:16px;height:16px}
.dsSup .supNote{margin:8px 0 0;font-size:11.5px;line-height:1.4;color:#b8a898}
.dsSup .supChH{display:flex;align-items:center;gap:9px;margin-bottom:5px;min-width:0}.dsSup .supChH>div{min-width:0}
.dsSup .supWaI{width:26px;height:26px;flex:0 0 auto;filter:drop-shadow(0 2px 6px rgba(37,211,102,.35))}
.dsSup .supChH b{display:block;font-family:var(--f-disp,serif);font-size:12.5px;line-height:1.18;letter-spacing:.03em;color:#f3ead7}
.dsSup .supChH small{font-size:10.5px;color:#7ad9a0;letter-spacing:.06em}
.dsSup .supCh p,.dsSup .supDevT p{margin:0 0 8px;font-size:12px;line-height:1.38;color:#cdbfae}.dsSup .supDevT p{margin:0}
.dsSup .supWaBtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:34px;font-weight:800;letter-spacing:.08em;color:#fff;background:linear-gradient(180deg,#1f9f55,#127a3e);border:1px solid #5ae08e;box-shadow:0 4px 14px rgba(18,122,62,.35)}
.dsSup .supWaBtn .supWaI{width:20px;height:20px;filter:none}
.dsSup .supDev{display:flex;gap:12px;align-items:flex-start}
.dsSup .supPip{position:relative;flex:0 0 auto;width:72px;height:84px;display:flex;align-items:flex-end;justify-content:center;border-radius:8px;background:radial-gradient(70% 60% at 50% 70%,rgba(120,190,255,.25),transparent 70%)}
.dsSup .supPip img{width:72px;height:84px;image-rendering:pixelated;animation:supBob 2.6s ease-in-out infinite;will-change:transform}
.dsSup .supPip .supHeart{width:40px;height:40px;margin-bottom:20px}
.dsSup .supPip.big{width:120px;height:140px}.dsSup .supPip.big img{width:120px;height:140px}
@keyframes supBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.dsSup .supDevT b{display:block;font-family:var(--f-disp,serif);font-size:15px;font-weight:800;letter-spacing:.08em;color:#e6b65c}
.dsSup .supDevT small{display:block;margin:1px 0 4px;font-size:11.5px;color:#f3d9a0}
.dsSup .supDon{display:flex;flex-direction:column}.dsSup .supDon .supTy{margin:auto 0 0;padding-top:8px;text-align:center;font-size:12px;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-top:1px solid rgba(232,69,90,.18)}
.dsSup .supTy{margin:0 auto 0 0;font-family:var(--f-disp,serif);font-size:14px;font-weight:700;letter-spacing:.08em;background:linear-gradient(90deg,#e6b65c,#fff1c9 45%,#e8455a 55%,#e6b65c);-webkit-background-clip:text;background-clip:text;color:transparent}
.dsSup .supPay{position:relative;z-index:1;display:flex;gap:14px;align-items:flex-start}
.dsSup .supBig{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;flex:0 0 auto}
.dsSup .supBig figcaption{font-size:11.5px;line-height:1.35;text-align:center;color:#c8b8aa}
.dsSup .supBig figcaption b{color:#f3d9a0}
.dsSup .supBig figcaption small{color:#8f7f72}
.dsSup .supSteps{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.dsSup .supSum{display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid rgba(232,69,90,.4);border-radius:8px;background:linear-gradient(180deg,rgba(80,16,22,.6),rgba(30,10,14,.6))}
.dsSup .supSum span{flex:1}
.dsSup .supSum small{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#bfa58a}
.dsSup .supSum b{font-family:var(--f-sans,sans-serif);font-size:24px;font-weight:800;letter-spacing:.02em;color:#fff}
.dsSup ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:5px;font-size:12.5px;line-height:1.38;color:#d8c9b6}
.dsSup ol li::marker{color:#e8455a;font-weight:700}
.dsSup .supSteps .row{gap:8px;flex-wrap:wrap}
.supZoom{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(4,2,3,.94);cursor:zoom-out;animation:supIn .18s ease-out}
.supZoom .supQrBox{box-shadow:0 0 0 6px #fff,0 0 40px rgba(255,255,255,.12)}
.supZoom small{color:#c8b8aa;font-size:12px}
@keyframes supIn{from{opacity:0}to{opacity:1}}
.dsSup .supThx{position:relative;z-index:1;display:flex;gap:18px;align-items:center;padding:6px 8px}
.dsSup .supThxT h3{font-size:19px;margin-bottom:4px}
.dsSup .supThxT .supTy{display:inline-block;margin:0 0 8px;font-size:15px}
.dsSup .supThxT p{font-size:13px;line-height:1.45;color:#d8c9b6;margin:0 0 10px}
.dsSup .supThxT .row{gap:8px;flex-wrap:wrap}
.dsSup .supThxT .supWaBtn{width:auto;padding:0 14px}
.dsSup.lowfx *{animation:none!important;transition:none!important}
.dsSup.lowfx .supTy{background:none;color:#e6b65c}
.dsNarrow .dsSup .supG{grid-template-columns:1fr}
.dsTiny .dsSup .supQrBox.thumb{width:88px}.dsTiny .dsSup .supNote{display:none}.dsTiny .dsSup .supQrBox.big{height:min(52vh,200px)}
@media (max-width:700px){.dsSup .supDon .supTy{white-space:normal;line-height:1.3}}
@media (max-height:400px){
.dsSup{gap:6px}.dsSup>.bar{margin-bottom:2px}.dsSup .supG,.dsSup .supCol{gap:7px}.dsSup .supCard{padding:7px 10px}
.dsSup h3{margin-bottom:6px;font-size:14px}.dsSup .supAmt{gap:5px}.dsSup .supChips{gap:5px}.dsSup .supChip{min-height:28px;font-size:12px}.dsSup .supGo{min-height:33px}
.dsSup .supNote{margin-top:6px;font-size:11px;line-height:1.32}.dsSup .supChH{margin-bottom:3px}.dsSup .supChH b{font-size:11.5px}
.dsSup .supCh p,.dsSup .supDevT p{font-size:11.5px;line-height:1.3;margin-bottom:6px}.dsSup .supDevT p{margin:0}.dsSup .supWaBtn{min-height:30px}
.dsSup .supPip,.dsSup .supPip img{width:48px;height:56px}.dsSup .supDevT b{font-size:13.5px}.dsSup .supDevT small{font-size:11px;margin:0 0 3px}
.supQrBox.big{height:min(46vh,172px)}.dsSup ol{gap:3px;font-size:11.5px;line-height:1.3}.dsSup .supSum{padding:6px 10px}.dsSup .supSum b{font-size:20px}.dsSup .supSteps{gap:6px}
.dsSup .supThxT h3{font-size:16px}.dsSup .supThxT p{font-size:12px;margin-bottom:8px}.dsSup .supPip.big,.dsSup .supPip.big img{width:96px;height:112px}}
@media (prefers-reduced-motion: reduce){.dsSup *,.dsQb.dsSupQ img{animation:none!important}}
`; D.head.appendChild(st); } catch (e) {}
console.log('[SUPPORT] ready');
})();

