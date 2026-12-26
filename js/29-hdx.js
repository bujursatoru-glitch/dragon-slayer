/* =====================================================================
   DRAGON-SLAYER · Remaster 1
   1. Grafis halus HD (HDX). Game tetap digambar di canvas 2D pada resolusi
      aslinya. Hasilnya ditampilkan lewat WebGL: penghalusan tepi EPX (hanya
      pada tepi berkontras tinggi supaya dither latar tidak berubah), lalu
      penskalaan tajam ke resolusi layar. Medium: satu langkah (2x), High ke
      atas: dua langkah (4x). Tidak ada aset yang diganti. Mati sendiri di
      kualitas Low, bila WebGL tidak tersedia, atau bila konteks grafis hilang:
      saat itu canvas lama tampil seperti biasa.
   2. Audio berhenti saat game di latar belakang dan lanjut saat kembali.
   ===================================================================== */
(function () {
'use strict';
if (typeof G === 'undefined' || typeof SAVE === 'undefined' || typeof UI === 'undefined' || typeof window.render !== 'function') return;
const CV0 = document.getElementById('game'); if (!CV0) return;
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
/* th: how strong an edge must be before it is smoothed (0..1). At .36 dithered skies, snow and stone stay as drawn while outlines are smoothed. */
const H = window.HDX = { on: false, ok: false, why: '', n: 0, n2: 0, lost: 0, th: .36 };
let cv = null, gl = null, pE = null, pO = null, tex0 = null, T1 = null, T2 = null, F1 = null, F2 = null, w0 = 0, h0 = 0, w2 = 0, h2 = 0, bw = 0, bh = 0, cssW = '', cssH = '';

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
/* EPX: each pixel becomes four. A corner takes its two neighbours' colour when they agree and the opposite ones do not,
   and only across a strong edge (th), so two near shades laid out as a dither stay exactly as drawn. */
const FE = 'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float th;' +
  'bool eq(vec3 a,vec3 b){vec3 d=abs(a-b);return max(d.r,max(d.g,d.b))<.004;}' +
  'bool far(vec3 a,vec3 b){vec3 d=abs(a-b);return max(d.r,max(d.g,d.b))>th;}' +
  'void main(){vec2 px=v*s;vec2 c=(floor(px)+.5)/s;vec2 f=fract(px);vec2 o=1./s;' +
  'vec3 P=texture2D(t,c).rgb,A=texture2D(t,c+vec2(0.,o.y)).rgb,B=texture2D(t,c+vec2(o.x,0.)).rgb,C=texture2D(t,c-vec2(o.x,0.)).rgb,D=texture2D(t,c-vec2(0.,o.y)).rgb;vec3 r=P;' +
  'if(f.y>=.5){if(f.x<.5){if(eq(C,A)&&!eq(C,D)&&!eq(A,B)&&far(A,P))r=A;}else{if(eq(A,B)&&!eq(A,C)&&!eq(B,D)&&far(B,P))r=B;}}' +
  'else{if(f.x<.5){if(eq(D,C)&&!eq(D,B)&&!eq(C,A)&&far(C,P))r=C;}else{if(eq(B,D)&&!eq(B,A)&&!eq(D,C)&&far(D,P))r=D;}}' +
  'gl_FragColor=vec4(r,1.);}';
/* sharp bilinear: whole pixels stay flat, only the seam between two pixels is blended, so no size of screen stretches them unevenly */
const FO = 'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform vec2 o;' +
  'void main(){vec2 px=v*s;vec2 k=max(floor(o/s),vec2(1.));vec2 i=floor(px);vec2 f=fract(px);vec2 rr=.5-.5/k;vec2 cd=f-.5;vec2 g=(cd-clamp(cd,-rr,rr))*k+.5;gl_FragColor=vec4(texture2D(t,(i+g)/s).rgb,1.);}';

function prog(fs) { const mk = (ty, src) => { const sh = gl.createShader(ty); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  return { p, t: gl.getUniformLocation(p, 't'), s: gl.getUniformLocation(p, 's'), th: gl.getUniformLocation(p, 'th'), o: gl.getUniformLocation(p, 'o') }; }
function mkTex(w, h, lin) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }
function mkFb(t) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer'); return f; }
function setup() {
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'gameHD'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;display:none;pointer-events:none;background:#040203';
    CV0.parentNode.insertBefore(cv, CV0.nextSibling);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); H.ok = false; H.lost++; gl = null; show(false); G.redraw = 1; lostT.push(performance.now()); if (lostT.length > 2) lostT.shift();
      /* a phone that keeps running out of graphics memory would switch the HD picture off and on again and again: after the second loss within 5 minutes it stays off */
      if (lostT.length === 2 && lostT[1] - lostT[0] < 300000) { H.why = 'context lost twice'; if (SAVE.set.hdx !== 1) { SAVE.set.hdxSlow = 1; keep(); } } });
    cv.addEventListener('webglcontextrestored', () => { if (H.why) return; try { init(); H.sync(); } catch (e) { fail(e); } }); }
  init();
}
function init() {
  const o = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'default' };
  gl = cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o); if (!gl) throw new Error('no webgl');
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || !hp.precision) throw new Error('no highp');
  pE = prog(FE); pO = prog(FO);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  tex0 = mkTex(0, 0, false); w0 = h0 = w2 = h2 = 0; T1 = T2 = F1 = F2 = null; H.ok = true; H.why = '';
}
function fail(e) { H.ok = false; H.on = false; H.why = String(e && e.message || e).slice(0, 120); show(false); try { console.warn('[HDX] off:', H.why); } catch (_) {} }
let shown = false; const lostT = [];
function show(v) { if (cv) cv.style.display = v ? 'block' : 'none'; shown = !!v; }
/* automatic: on for Medium and above, off on Low, in battery saver and with effects switched off */
function want() { const s = SAVE.set || {}; if (s.hdx === 0) return false; if (s.hdx === 1) return true; if (s.hdxSlow || s.rbBat || s.rbFx === 0) return false; return (s.q | 0) > 0; }
/* the second pass costs about four times the first, so only High and above get it */
function passes() { return ((SAVE.set && SAVE.set.q) | 0) >= 2 && !resLv() ? 2 : 1; }
/* dynamic resolution: how sharp the HD picture is, in steps. A slow GPU first gets fewer output pixels (see guard); the game itself
   keeps its own resolution, so nothing in play changes. */
const RES = [1, .7, .5];
function resLv() { const n = (SAVE.set && SAVE.set.hdxRes) | 0; return n > 0 ? Math.min(n, RES.length - 1) : 0; }
function filt(t, lin) { gl.bindTexture(gl.TEXTURE_2D, t); const f = lin ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); }
/* keep the HD canvas exactly over the game canvas, at the screen's own pixel size */
function fit() {
  if (CV0.style.width !== cssW || CV0.style.height !== cssH) { cssW = CV0.style.width; cssH = CV0.style.height; cv.style.width = cssW; cv.style.height = cssH; }
  const dpr = Math.min(window.devicePixelRatio || 1, 3); let nw = Math.round(parseFloat(cssW) * dpr) || CV0.width, nh = Math.round(parseFloat(cssH) * dpr) || CV0.height;
  const cap = Math.round((((SAVE.set && SAVE.set.q) | 0) >= 2 ? 2560 : 1600) * (SAVE.set.hdx === 1 ? 1 : RES[resLv()])); if (nw > cap) { nh = Math.round(nh * cap / nw); nw = cap; }
  if (nw !== bw || nh !== bh) { bw = nw; bh = nh; cv.width = bw; cv.height = bh; }
  if (CV0.width !== w0 || CV0.height !== h0) { w0 = CV0.width; h0 = CV0.height; if (T1) gl.deleteTexture(T1); if (F1) gl.deleteFramebuffer(F1); T1 = mkTex(w0 * 2, h0 * 2, false); F1 = mkFb(T1); }
  /* the 4x buffer exists only while High needs it */
  const k = passes();
  if (k === 2 && (w2 !== w0 || h2 !== h0)) { if (T2) gl.deleteTexture(T2); if (F2) gl.deleteFramebuffer(F2); T2 = mkTex(w0 * 4, h0 * 4, true); F2 = mkFb(T2); w2 = w0; h2 = h0; }
  if (k === 1 && T2) { gl.deleteTexture(T2); gl.deleteFramebuffer(F2); T2 = F2 = null; w2 = h2 = 0; }
  return k;
}
H.sync = function () {
  const w = want();
  if (w && !H.ok && !H.why && !cv) { try { setup(); } catch (e) { fail(e); } }
  H.on = w && H.ok;
  /* fill the HD canvas from the current frame before it is revealed, so it never shows a blank or old picture */
  if (H.on && !shown) { try { present(); show(true); } catch (e) { fail(e); } }
  else if (!H.on && shown) show(false);
};
function hiddenByStory() { try { const X = window.STORYX, V = X && X.VN, r = X && X.root; return !!(V && V.active && r && r.classList.contains('on') && !r.classList.contains('gamebg') && V.bgKind && V.bgKind !== 'game'); } catch (e) { return false; } }
function present() {
  const k = fit();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, CV0);
  gl.useProgram(pE.p); gl.uniform1i(pE.t, 0); gl.uniform1f(pE.th, H.th);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F1); gl.viewport(0, 0, w0 * 2, h0 * 2); gl.uniform2f(pE.s, w0, h0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  let src = T1, sw = w0 * 2, sh = h0 * 2;
  if (k === 2) { filt(T1, false); gl.bindFramebuffer(gl.FRAMEBUFFER, F2); gl.viewport(0, 0, w0 * 4, h0 * 4); gl.uniform2f(pE.s, w0 * 2, h0 * 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = T2; sw = w0 * 4; sh = h0 * 4; }
  filt(src, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, bw, bh); gl.useProgram(pO.p); gl.uniform1i(pO.t, 0); gl.uniform2f(pO.s, sw, sh); gl.uniform2f(pO.o, bw, bh); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  H.n2++;
}
/* safety net for weak GPUs: in automatic mode, when play stays slow for a few seconds with HD on, HD switches itself off on
   this device (SAVE.set.hdxSlow) and says so. The player can still force it on in Settings; changing the setting clears the flag. */
let lastT = 0, ema = 16.7, bad = 0, good = 0, upT = 0, noUp = 0;
function keep() { try { saveGame(true); } catch (e) {} }
function guard(t) {
  if (!H.on || SAVE.set.hdx === 1 || document.hidden || G.state !== 'play') { lastT = 0; return; }
  if (lastT) { const d = Math.min(100, t - lastT); ema += (d - ema) * .05; bad = ema > 22 ? bad + d : Math.max(0, bad - d * 2); good = ema < 18 ? good + d : 0; }
  lastT = t;
  if (bad > 1500 && resLv() < RES.length - 1) { bad = good = 0; ema = 16.7; if (upT && t - upT < 60000) noUp = 1; SAVE.set.hdxRes = resLv() + 1; H.resDown = (H.resDown | 0) + 1; keep(); return; }
  /* a minute and a half at full speed: one step sharper again, unless that was already tried and was too much */
  if (good > 90000 && resLv() && !noUp) { good = 0; upT = t; SAVE.set.hdxRes = resLv() - 1; keep(); return; }
  if (bad > 2500) { bad = 0; lastT = 0; ema = 16.7; SAVE.set.hdxSlow = 1; H.slowOff = (H.slowOff | 0) + 1; keep(); H.sync();
    try { UI.toast(TR('HD smooth graphics', 'Grafis halus HD'), TR('Turned off: the game was running slowly on this device. You can turn it on again in Settings.', 'Dimatikan: game berjalan lambat di perangkat ini. Bisa dinyalakan lagi di Pengaturan.')); } catch (e) {} }
}
/* present only frames the game really drew: with the 30/45 FPS cap or battery saver the copy runs at that rate too */
{ const r0 = window.render; window.render = function () { const f0 = window.DSFRAME | 0, r = r0.apply(this, arguments);
    if ((H.n++ & 63) === 0) H.sync();
    guard(performance.now());
    if (H.on && H.ok && gl && (window.DSFRAME | 0) !== f0 && !hiddenByStory()) { try { present(); } catch (e) { fail(e); } }
    return r; }; }
H.info = function () { let rd = ''; try { const d = gl && gl.getExtension('WEBGL_debug_renderer_info'); rd = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) {} return { on: H.on, ok: H.ok, why: H.why, passes: H.on ? passes() : 0, res: RES[resLv()], src: [w0, h0], out: [bw, bh], mode: SAVE.set.hdx === 0 ? 'off' : SAVE.set.hdx === 1 ? 'on' : 'auto', q: SAVE.set.q | 0, lost: H.lost, renderer: String(rd).slice(0, 80) }; };

/* Settings: one button that cycles automatic (follows the graphics quality), on, off */
try {
  const lab = () => { const m = SAVE.set.hdx; return TR('HD smooth graphics: ', 'Grafis halus HD: ') + (m === 1 ? TR('on', 'aktif') : m === 0 ? TR('off', 'mati') : TR('auto', 'otomatis')) + (H.why ? TR(' (not supported here)', ' (tidak didukung di perangkat ini)') : (m === undefined && SAVE.set.hdxSlow) ? TR(' (off: low FPS)', ' (mati: FPS rendah)') : ''); };
  const se = UI.S.settings; UI.S.settings = function () { const h = se.apply(this, arguments), key = '<h3>' + t('touch') + '</h3>', row = '<div class="row"><button class="seg ' + (H.on ? 'on' : '') + '" data-a="hdx">' + lab() + '</button></div>'; return h.includes(key) ? h.replace(key, row + key) : h; };
  UIX.hdx = function () { const m = SAVE.set.hdx; SAVE.set.hdx = m === 1 ? 0 : m === 0 ? undefined : 1; if (SAVE.set.hdx === undefined) delete SAVE.set.hdx; delete SAVE.set.hdxSlow; delete SAVE.set.hdxRes; noUp = 0; try { saveGame(); } catch (e) {} H.why = H.ok ? '' : H.why; H.sync(); this.rerender(); };
} catch (e) {}
addEventListener('resize', () => { H.n = 0; });
if (typeof window.setQuality === 'function') { const sq = window.setQuality; window.setQuality = function () { const r = sq.apply(this, arguments); try { H.sync(); } catch (e) {} return r; }; }
H.sync();

/* 2. nothing plays to an empty room: the sound engine sleeps while the game is in the background */
let auSlept = false;
document.addEventListener('visibilitychange', () => { try { const c = (typeof AU !== 'undefined') && AU.ctx; if (!c) return;
  if (document.hidden) { if (c.state === 'running') { auSlept = true; c.suspend(); } }
  else if (auSlept) { auSlept = false; c.resume(); } } catch (e) {} });
H.audioSlept = () => auSlept;
})();
