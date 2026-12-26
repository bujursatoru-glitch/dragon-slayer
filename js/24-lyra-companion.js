try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.indexOf('ds_lyra_chat_v1:')===0)localStorage.removeItem(k)}}catch(e){}
/* =====================================================================
   LYRA COMPANION | Lyra inside the gameplay
   - Built with the game's own puppet rig (drawHuman + bakeFrames), the same
     system as SAM and SYA, so she shares their pixel style: silver-lavender
     hair, blue horns, elf ears, blue eyes, dark-blue dragon wings, white and
     navy dress with gold trim, blue ribbon, crystal ornaments, dragon mark.
   - One baked sheet (baked a few frames per tick, never in one hitch), one
     drawSprite per frame, particles from the game's pooled pt().
   - Follows the local player; abilities only in normal PvE stages: off in
     PvP, Boss Raid and online multiplayer (visual only there).
   ===================================================================== */
(function () {
'use strict';
if (typeof G === 'undefined' || typeof drawHuman !== 'function' || typeof bakeFrames !== 'function') { console.warn('[LYRAC] core not found'); return; }
const D = document, W = window;
const ID = () => typeof LANG !== 'undefined' && LANG === 'id';
const tr = (en, id) => ID() ? id : en;
const txt = v => Array.isArray(v) ? tr(v[0], v[1]) : String(v == null ? '' : v);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const X = () => (W.MWU && MWU.X) || {};
const mode = () => { try { return G.lvl ? MODE(G.lvl.i) : null; } catch (e) { return null; } };
const netOn = () => { try { return !!NET.on; } catch (e) { return false; } };
const isHub = () => { const m = mode(); return m === 'lobby' || m === 'hall'; };
const me = () => { try { const x = X(); if (x.me) return x.me(); } catch (e) {} return G.players && G.players[0]; };
const sfx = k => { try { AU.sfx(k); } catch (e) {} };
const save = () => { try { if (G.state !== 'boot') saveGame(); } catch (e) {} };
const on = () => SAVE.set.lyComp !== 0;

/* =========================== rig =========================== */
function lyraRig() {
  const W_ = mat('#eef2fb', '#ffffff', '#b4bedc'), WB = mat('#c4cce4', '#eef2fb', '#8a94b6');
  const N = mat('#22306a', '#3a54ac', '#111a42'), NB = mat('#1a2452', '#22306a', '#0b1130');
  const stock = mat('#e6eaf6', '#ffffff', '#a8b0cc'), stockB = mat('#bcc4da', '#e6eaf6', '#868ea8');
  const boot = mat('#22306a', '#3a54ac', '#111a42'), bootB = mat('#1a2452', '#22306a', '#0b1130'), sole = hex('#0c1230');
  const gold = hex('#e8c25a'), ice = hex('#6fd8ff'), iceL = hex('#e0f8ff');
  const wM = hex('#2a48bc'), wM2 = hex('#1b2d84'), wL = hex('#8ab0ff'), wB = hex('#0c1240'), wV = hex('#4a6ee0');
  const hair = mat('#d8d4f2', '#f6f4ff', '#9a94c8'), hair2 = mat('#bcb6e6', '#dcd8f6', '#7e78b0'), ribbon = mat('#2f5fe0', '#6f9cff', '#1a3592');
  const R = { id: 'lyra', thigh: 4, shin: 4, foot: 1, footL: 3, torso: 7, torsoW: 5, uarm: 4, farm: 4, armT: 2, legT: 2, legGap: 1, handT: 2, shDrop: 2,
    m: { sleeve: W_, fore: M_SKIN, hand: M_SKIN, thigh: stock, shin: boot, boot: sole, torso: W_, belt: N },
    back: { sleeve: WB, fore: M_SKINB, hand: M_SKINB, thigh: stockB, shin: bootB, boot: sole, torso: WB },
    hipW: 5,
    torsoFx: (L, hx, hy, nx, ny, ts, tc) => { const at = (k, j) => [nx - ts * k + tc * j, ny + tc * k + ts * j];
      for (let k = 2; k <= 6; k++) { const q = at(k, 1); L.set(q[0], q[1], N); }                       /* navy bodice panel */
      { const a = at(1, -2), b = at(1, 2); L.line(a[0], a[1], b[0], b[1], gold, 1); }                     /* gold collar */
      { const q = at(3, 0); L.set(q[0], q[1], ice); const r = at(3, -1); L.set(r[0], r[1], iceL); }      /* crystal brooch */
      /* skirt: white, navy hem, gold line */
      const sk = [[hx - 3, hy - 2], [hx + 3, hy - 2], [hx + 5, hy + 4], [hx - 5, hy + 4]].map(p => [Math.round(p[0]), Math.round(p[1])]);
      L.poly(sk, W_); L.line(hx - 5, hy + 4, hx + 5, hy + 4, N, 1); L.line(hx - 4, hy + 2, hx + 4, hy + 2, gold, 1); L.line(hx - 2, hy - 2, hx + 2, hy - 2, N, 1); },
    armFx: (L, A) => { L.set(Math.round(A[2] + (A[4] - A[2]) * .45), Math.round(A[3] + (A[5] - A[3]) * .45), ice); },   /* dragon mark */
    scarf: { n: 5, sl: 2.4, cols: [ribbon, hair, hair2, hair, hair2], onHead: 1, dx: 1, dy: 3, th: [3, 2, 2, 2, 1] },
    /* dragon wings behind the body; pose field w2 carries the wing angle (Lyra holds no blades) */
    wing: (L, sx, sy, P) => { const a = P.w2, S = [sx - 1, sy + 1];
      const one = (da, len, cm) => { const [s1, c1] = ang(a + da), [s2, c2] = ang(a + da + 30), [s3, c3] = ang(a + da + 58);
        const T = [S[0] + s1 * len, S[1] + c1 * len], M = [S[0] + s2 * len * .78, S[1] + c2 * len * .78], B = [S[0] + s3 * len * .42, S[1] + c3 * len * .42], r = p => [Math.round(p[0]), Math.round(p[1])];
        L.poly([S, T, M, B].map(r), cm); L.line(S[0], S[1], T[0], T[1], wB, 1); L.line(S[0], S[1], M[0], M[1], wV, 1); const t = r(T); L.set(t[0], t[1], wL); const m = r(M); L.set(m[0], m[1], wL); const b = r(B); L.set(b[0], b[1], wL); };
      one(-16, 13, wM2); one(0, 17, wM); },
    head: { ax: 7, ay: 15, er: 6,
      bmp: ['.h.....h......', '..hH....hH....', '..hH....hH....', '.uU.hpPPhp....', 'uUUupPWPPcpp..', 'uUuUPPPPpPPPp.', '.uupPPppppPPpq', '.qBpppppsppppq', '.qBpppssssbbs.', 'EqBppSssswgss.', 'EqpBSSsssegSs.', 'dqpBqSSssssm..', '.qpqBqSSssS...', '.q.pq.qSs.....', '.q..pq........'],
      pal: { p: hex('#d4d0ee'), P: hex('#f2f0ff'), W: hex('#ffffff'), q: hex('#8e88c0'), B: hex('#aaa4d8'), s: hex('#fbd8c0'), S: hex('#e0aa8c'), E: hex('#f0c0a0'), d: hex('#5fd0ff'), e: hex('#3b8cff'), g: hex('#1a3fa8'), w: hex('#e6f2ff'), m: hex('#d87a82'), b: hex('#6a6290'), u: ribbon, U: hex('#6f9cff'), h: hex('#14287e'), H: hex('#4f86ff'), c: hex('#7fe0ff') },
      faces: { 1: [[9, 9, 's'], [10, 9, 's'], [9, 10, 'b'], [10, 10, 'b']],                          /* eyes closed: blink, sleepy */
        2: [[9, 9, 's'], [10, 9, 'b'], [9, 10, 'b'], [10, 10, 's'], [11, 11, 'm'], [10, 11, 'm']],    /* happy ^^ */
        3: [[9, 9, 'b'], [10, 9, 's'], [9, 10, 's'], [10, 10, 'b'], [11, 11, 'm']],                   /* sad */
        4: [[9, 8, 'w'], [10, 8, 'w'], [10, 11, 'm'], [11, 11, 'm'], [10, 12, 'm']] } },          /* surprised */
    base: { t: 6, a1: [30, 70], a2: [-40, 55], l1: [20, 14], l2: [-16, 10], w: 0, w2: -130, sc: -30, cu: 10 } };
  return R;
}
const sn = Math.sin, TAU_ = Math.PI * 2;
const ANIMS = {
  idle: { loop: 1, k: [[{ sc: -24, cu: 8, w2: -132 }, 8], [{ hy: -1, a1: [32, 68], sc: -32, cu: 12, w2: -124 }, 8], [{ sc: -26, cu: 9, w2: -130 }, 6], [{ f: 1 }, 2, 'h'], [{}, 4]] },
  walk: { loop: 1, n: 12, d: 2 / 3, fn: u => { const p = u * TAU_; return { t: 6, l1: [20 * sn(p), 6 + 22 * Math.max(0, Math.cos(p))], l2: [20 * sn(p + Math.PI), 6 + 22 * Math.max(0, Math.cos(p + Math.PI))], a1: [26 - 10 * sn(p), 60], a2: [-26 + 10 * sn(p), 50], w2: -130 + 6 * sn(2 * p), sc: -46 + 6 * sn(2 * p), cu: 9 }; } },
  run: { loop: 1, n: 10, d: 2 / 3, fn: u => { const p = u * TAU_; return { t: 24, y: 1.4 * Math.abs(sn(p)), l1: [42 * sn(p), 10 + 56 * Math.max(0, Math.cos(p))], l2: [42 * sn(p + Math.PI), 10 + 56 * Math.max(0, Math.cos(p + Math.PI))], a1: [-60 + 8 * sn(p), 30], a2: [-80 - 8 * sn(p), 30], w2: -116 + 10 * sn(2 * p), sc: -88 + 6 * sn(2 * p), cu: 4 }; } },
  hover: { air: 1, loop: 1, n: 12, d: 1, fn: u => { const p = u * TAU_; return { t: 4, y: 1.5 * sn(p), l1: [16 + 4 * sn(p), 34], l2: [-6, 44], a1: [40 + 6 * sn(p), 60], a2: [-30, 50], w2: -128 + 28 * sn(p), sc: -40 + 10 * sn(p), cu: 10 }; } },
  fly: { air: 1, loop: 1, n: 8, d: 1, fn: u => { const p = u * TAU_; return { t: 30, y: 1.2 * sn(p), l1: [-14, 24], l2: [-34, 30], a1: [-64, 20], a2: [-84, 20], w2: -118 + 36 * sn(p), sc: -86, cu: 4 }; } },
  cast: { air: 1, k: [[{ t: -4, y: 2, a1: [150, 20], a2: [140, 30], bf: 1, w2: -152, f: 2, l1: [10, 30], l2: [-10, 40] }, 4, 'h'], [{ t: -6, y: 4, a1: [160, 12], a2: [150, 22], bf: 1, w2: -100, f: 2, l1: [12, 30], l2: [-10, 40] }, 6, 'h'], [{ t: -4, y: 3, a1: [120, 40], a2: [110, 40], bf: 1, w2: -130, f: 2, l1: [12, 30], l2: [-8, 40] }, 6, 'h']] },
  cheer: { air: 1, loop: 1, k: [[{ y: 2, a1: [150, 20], a2: [140, 30], bf: 1, w2: -150, f: 2, l1: [14, 30], l2: [-8, 42] }, 5, 'h'], [{ y: 4, a1: [120, 60], a2: [110, 60], bf: 1, w2: -108, f: 2, l1: [16, 34], l2: [-6, 44] }, 5, 'h']] },
  sad: { air: 1, loop: 1, n: 8, d: 2, fn: u => { const p = u * TAU_; return { t: 10, hy: -1, y: .8 * sn(p), l1: [4, 40], l2: [-8, 46], a1: [10, 20], a2: [-10, 20], w2: -96 + 8 * sn(p), sc: -10, cu: 4, f: 3 }; } },
  doze: { air: 1, loop: 1, n: 8, d: 3, fn: u => { const p = u * TAU_; return { t: 14, hy: -1, y: 1 * sn(p), l1: [10, 40], l2: [-6, 46], a1: [60, 90], a2: [-20, 40], w2: -104 + 6 * sn(p), sc: -20, cu: 6, f: 1 }; } },
  wow: { air: 1, k: [[{ t: -10, y: 3, a1: [100, 40], a2: [90, 40], bf: 1, w2: -112, f: 4, l1: [20, 30], l2: [-4, 40] }, 18, 'h']] },
};
const FW = 56, FH = 62, OX = 26, OY = 54;
const C = W.LYRAC = { S: null, B: null, ready: false };
function bakeTick() { if (C.ready) return; try { if (!C.B) C.B = bakeFrames(lyraRig(), ANIMS, FW, FH, OX, OY); if (bakeStep(C.B, 5)) { C.S = sheetOf(C.B); C.B = null; C.ready = true; } } catch (e) { console.error('[LYRAC] bake', e); C.ready = true; C.S = null; } }
C.preview = function (scale) {   /* debug: a strip of key frames, used by the tests */
  while (!C.ready) bakeTick(); const S = C.S; if (!S) return ''; scale = scale || 4; const names = ['idle', 'walk', 'run', 'hover', 'fly', 'cast', 'cheer', 'sad', 'doze', 'wow'];
  const cv = mkCanvas(FW * names.length * scale, FH * scale), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#4a6a3a'; x.fillRect(0, 0, cv.width, cv.height);
  names.forEach((n, i) => { const m = S.meta[n]; if (!m) return; const f = m.s + Math.floor(m.n / 3); x.drawImage(S.cv, (f % S.cols) * S.fw, (f / S.cols | 0) * S.fh, S.fw, S.fh, i * FW * scale, 0, FW * scale, FH * scale); });
  return cv.toDataURL(); };

/* =========================== effect quality =========================== */
let ema = 16.7, slowT = 0, fastT = 0, slow = false, lastF = 0;
function frameSample() { const n = performance.now(), dt = n - lastF; lastF = n; if (dt > 0 && dt < 200) ema += (dt - ema) * .05;
  if (ema > 24) { slowT++; fastT = 0; if (slowT > 180) slow = true; } else if (ema < 18) { fastT++; slowT = 0; if (fastT > 300) slow = false; } }
function fxLevel() { const s = SAVE.set.lyFx; if (s === 0 || s === 1 || s === 2) return s;            /* auto */
  let lv = 2; const q = SAVE.set.q | 0; if (q === 0) lv = 0; else if (q === 1) lv = 1;
  try { const dm = navigator.deviceMemory; if (dm && dm <= 4) lv = Math.min(lv, 1); } catch (e) {} if (slow) lv = 0; return lv; }
C.fxLevel = fxLevel;

/* =========================== lines =========================== */
const LINES = {
  greet: [['Hiii, you finally came! Lyra was waiting for you, darling~ Let\'s adventure together today!', 'Haii, akhirnya kamu datang juga! Lyra sudah menunggumu, sayang~ Ayo, hari ini kita berpetualang bersama!'],
    ['Welcome back! My wings were itching to fly with you~', 'Selamat datang lagi! Sayap Lyra sudah gatal ingin terbang bersamamu~'], ['There you are! Ready to slay some monsters with Lyra?', 'Nah, itu dia! Siap membasmi monster bersama Lyra?']],
  idle: [['Darling, aren\'t you bored standing there? Come on, Lyra wants to walk!', 'Sayang, kamu tidak bosan berdiri di situ terus? Ayo, Lyra ingin jalan-jalan!'], ['Hoaam... if we stay still any longer, Lyra will fall asleep~', 'Hoaam... kalau diam terus, Lyra bisa ketiduran nih~'], ['Psst... the monsters won\'t come to us. Let\'s go!', 'Psst... monsternya tidak datang sendiri lho. Ayo jalan!']],
  defeat: [['Don\'t give up, okay. Lyra believes you can become stronger.', 'Jangan menyerah, ya. Lyra percaya kamu bisa menjadi lebih kuat.'], ['It\'s okay... we\'ll try again together. Lyra is right here.', 'Tidak apa-apa... kita coba lagi bersama. Lyra ada di sini.'], ['That boss was tough. Upgrade your gear a little, then we win!', 'Bosnya kuat ya. Perkuat perlengkapanmu sedikit, nanti kita pasti menang!']],
  levelup: [['Wahh! You\'re getting stronger! Lyra is so proud of you!', 'Wahh! Kamu semakin kuat! Lyra bangga sekali padamu!'], ['Level up! Hehe, Lyra\'s horns are glowing for you~', 'Naik level! Hehe, tanduk Lyra sampai bersinar untukmu~'], ['Stronger again! At this rate the dragon will tremble~', 'Makin kuat lagi! Kalau begini, naganya pasti gemetar~']],
  rare: [['Ehh?! That\'s super rare! Amazing, darling!', 'Ehh?! Itu langka sekali! Hebat, sayang!'], ['Whoa, it\'s sparkling! Lucky, lucky~', 'Wah, berkilau sekali! Beruntung banget~'], ['A rare find! Lyra wants to see it up close!', 'Barang langka! Lyra mau lihat dari dekat!']],
  leave: [['Wait for Lyra! Don\'t leave Lyra alone!', 'Tunggu Lyra! Jangan tinggalkan Lyra sendirian!'], ['Hey, not so fast! My wings are tired~', 'Hei, jangan cepat-cepat! Sayap Lyra capek~'], ['Wait, wait! Lyra\'s coming!', 'Tunggu, tunggu! Lyra datang!']],
  attack: [['Hyaa! Nice hit!', 'Hyaa! Kena!'], ['Keep going, you\'ve got this!', 'Terus serang, kamu pasti bisa!'], ['Hehe, that monster looks scared~', 'Hehe, monsternya ketakutan~']],
  boss: [['The boss fell! You were so cool, darling!', 'Bosnya tumbang! Kamu keren sekali, sayang!'], ['We did it! High five~!', 'Kita berhasil! Tos dulu dong~!']],
  bless: [['Dragon Blessing! Feel my power~', 'Berkah Naga! Rasakan kekuatanku~']],
  shield: [['Dragon Shield! I\'ll protect you!', 'Perisai Naga! Lyra lindungi kamu!']],
};
const lastLine = {};
function line(k) { const L = LINES[k]; if (!L) return ''; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === lastLine[k]) i = (i + 1) % L.length; lastLine[k] = i; return txt(L[i]); }
C.line = line; C.LINES = LINES;

/* =========================== talk bubble above Lyra =========================== */
const EXN = { normal: 8, smile: 6, laugh: 0, sad: 2, pout: 3, surprised: 4, sleepy: 5, shy: 1, talk: 6, happy: 9, confused: 7 };
const bub = D.createElement('div'); bub.id = 'lycTalk'; bub.innerHTML = '<div class="f"><i></i><i></i></div><p></p>';
const bf = bub.querySelectorAll('.f i'), bp = bub.querySelector('p'); let bfK = 0, bubT = 0, bubOn = false, lastTalk = -1e9;
function face(el, k, size) { const i = EXN[k] != null ? EXN[k] : 8, col = i % 5, row = i / 5 | 0, w = size * 1.75, h = w * 264 / 216;
  el.style.backgroundSize = (w * 5) + 'px ' + (h * 2) + 'px'; el.style.backgroundPosition = -(col * w + (w - size) / 2) + 'px ' + -(row * h + h * .2) + 'px'; }
function setFace(k) { const nx = bf[bfK ^ 1]; face(nx, k, 30); nx.classList.add('on'); bf[bfK].classList.remove('on'); bfK ^= 1; }   /* cross-fade */
C.talk = function (k, text, o) { o = o || {}; if (!C.visible || !text) return false; const now = performance.now(); if (!o.force && now - lastTalk < 12000) return false; lastTalk = now;
  /* the stage or boss title is on the screen: she waits until it is gone instead of talking over it */
  if (G.banner && !(o.wait > 24)) { const o2 = Object.assign({}, o, { force: true, wait: (o.wait | 0) + 1 }); setTimeout(() => { if (G.state === 'play') C.talk(k, text, o2); }, 250); return true; }
  try { const s = D.getElementById('lyra-atlas'); if (s && !bub.style.getPropertyValue('--lyimg')) bub.style.setProperty('--lyimg', 'url("' + s.textContent.trim() + '")'); } catch (e) {}
  if (!bub.isConnected) D.body.appendChild(bub); setFace(k); bp.textContent = text; bub.classList.add('on'); bubOn = true; if (!window.ResizeObserver) bubW = bubH = 0; axLast = ''; C.emote(k, o.ms || 3600);
  clearTimeout(bubT); bubT = setTimeout(() => { bub.classList.remove('on'); bubOn = false; }, o.ms || 3600); return true; };
/* the canvas box only changes on resize, rotation or fullscreen, and the bubble only when its text changes:
   measuring both on every frame forced a layout pass per frame while the bubble was up */
let cvR = null, cvRT = 0, bubW = 0, bubH = 0, axLast = '', trLast = '';
function cvRect(cv) { if (!cvR) { cvR = cv.getBoundingClientRect(); cvRT = performance.now(); if (!cvRO && window.ResizeObserver) { cvRO = new ResizeObserver(() => { cvR = null; }); cvRO.observe(cv); } } return cvR; }
let cvRO = null; if (window.visualViewport) visualViewport.addEventListener('resize', () => { cvR = null; });
/* bubble size comes from a ResizeObserver (read after the browser's own layout), never by forcing a layout mid-frame */
if (window.ResizeObserver) new ResizeObserver(() => { if (!bub.isConnected || !bubOn) return; bubW = bub.offsetWidth; bubH = bub.offsetHeight; trLast = axLast = ''; }).observe(bub);
for (const ev of ['resize', 'orientationchange']) addEventListener(ev, () => { cvR = null; });
D.addEventListener('fullscreenchange', () => { cvR = null; });
function placeTalk() { if (!bubOn) return; const cv = D.getElementById('game'); if (!cv || !C.visible) { bub.classList.remove('on'); bubOn = false; return; }
  let r = cvRect(cv); try { if (typeof VP !== 'undefined' && VP.rot) r = { left: innerHeight - r.top - r.height, top: r.left, width: r.height, height: r.width }; } catch (e) {}
  const sx = r.left + (C.x - G.cam.x) / G.VW * r.width, sy = r.top + (C.y - 40 - G.cam.y) / G.VH * r.height, bw = bubW || (window.ResizeObserver ? 220 : (bubW = bub.offsetWidth)), vw = (typeof VP !== 'undefined' && VP.w) || innerWidth;
  const x = Math.max(6, Math.min(vw - bw - 6, sx - bw / 2)); { const tr = `translate(${Math.round(x)}px,${Math.round(Math.max(40, sy - (bubH || (window.ResizeObserver ? 56 : (bubH = bub.offsetHeight)))))}px)`; if (tr !== trLast) { trLast = tr; bub.style.transform = tr; } } const ax = Math.round(Math.max(12, Math.min(bw - 12, sx - x))) + 'px'; if (ax !== axLast) { axLast = ax; bub.style.setProperty('--ax', ax); } }

/* =========================== state =========================== */
Object.assign(C, { x: 0, y: 0, face: 1, an: 'hover', at: 0, air: true, visible: false, lvl: null, emo: null, emoT: 0, castT: 0, gT: 0, aT: 0, far: 0,
  cd: { bless: 600, frost: 300, shield: 600 }, bless: 0, shieldT: 0, raidLvl: -1, greeted: false, lastHit: -1e9, lastAtkTalk: -1e9, lastLeave: -1e9, alpha: 1 });
const EMO = { laugh: 'cheer', happy: 'cheer', smile: 'cheer', sad: 'sad', sleepy: 'doze', surprised: 'wow', shy: 'cheer', pout: 'sad' };
C.emote = function (k, ms) { const a = EMO[k]; if (!a || !C.S) return; C.emo = a; C.emoT = Math.min(150, Math.round((ms || 2400) / 16.7)); C.at = 0; };
const raid = () => G.lvl && G.lvl.i === C.raidLvl;
const pvp = () => mode() === 'duel';
const combat = () => { const m = mode(); return !(m === 'lobby' || m === 'hall' || m === 'duel' || m === 'wa'); };
const abilitiesOk = () => on() && G.state === 'play' && combat() && !raid() && !netOn() && !pvp();
C.abilitiesOk = abilitiesOk;
function reset(p) { C.x = p.x - p.face * 24; C.y = p.y - 22; C.face = p.face; C.air = true; C.an = 'hover'; C.at = 0; C.emo = null; C.far = 0; if (C.bless) endBless(); C.shieldT = 0; }

/* =========================== abilities =========================== */
function nearestEnemy(x, y, R) { let best = null, bd = R; for (const q of G.enemies) { if (q.st === 'dead' || q.gone || q.st === 'intro' || (!q.act && !(q.c && q.c.boss))) continue; const d = Math.hypot(q.x - x, q.y - q.h / 2 - y); if (d < bd) { bd = d; best = q; } } return best; }
function startBless(p) { C.bless = 480; for (const q of G.players) try { q.refresh(); } catch (e) {} ring(p.x, p.y - 12, 'white'); sparks(p.x, p.y - 14, 12, 'ice', 1.8); label(tr('DRAGON BLESSING', 'BERKAH NAGA'), p.x, p.y - 40, '#9ae8ff'); sfx('chime'); C.castT = 16; if (Math.random() < .5) C.talk('smile', line('bless')); }
function endBless() { C.bless = 0; for (const q of G.players || []) try { q.refresh(); } catch (e) {} }
function frost(p, e) { const dmg = Math.max(1, Math.round(p.s.atk * .3)), bx = e.x, by = e.y - e.h / 2, n = fxLevel() ? 6 : 3;
  for (let i = 0; i <= n; i++) pt(C.x + (bx - C.x) * i / n, C.y - 14 + (by - C.y + 14) * i / n, rnd(-.3, .3), rnd(-.3, .3), 14, PC.ice, 2, 0, 1);
  try { e.hit({ dmg, kx: (bx > p.x ? 1 : -1) * .8, ky: -.6, chain: 1, src: p }); } catch (er) {} e.slow = Math.max(e.slow | 0, 120); sparks(bx, by, 8, 'ice', 1.8); sfx('ice'); C.castT = 16; label(tr('FROST CRYSTAL', 'KRISTAL ES'), bx, by - 18, '#c8f0ff'); }
function shield(p) { C.shieldT = 90; p.inv = Math.max(p.inv | 0, 90); ring(p.x, p.y - 12, 'white'); sparks(p.x, p.y - 12, 14, 'ice', 2); label(tr('DRAGON SHIELD', 'PERISAI NAGA'), p.x, p.y - 40, '#9ae8ff'); sfx('chime'); C.castT = 16; C.talk('pout', line('shield'), { force: 1 }); }
/* the blessing feeds the game's own stat calculation, like the elixirs: +8% attack, never in PvP or raids */
{ const cs0 = W.calcStats; W.calcStats = function () { const r = cs0.apply(this, arguments); try { if (r && C.bless > 0 && abilitiesOk()) r.atk *= 1.08; } catch (e) {} return r; }; }

/* =========================== update =========================== */
function update() {
  bakeTick(); const p = me(), play = G.state === 'play' && !!G.lvl;
  if (play) { if (G.time === C.lastT) return; C.lastT = G.time; }                 /* the world is paused (dialog, hit-stop): Lyra waits too */
  C.visible = !!(on() && C.ready && C.S && G.lvl && p && !pvp() && (G.state === 'play' || G.state === 'pause' || G.state === 'win' || G.state === 'over'));
  if (!C.visible) { if (C.bless) endBless(); return; }
  if (G.lvl !== C.lvl) { C.lvl = G.lvl; reset(p); if (!C.greeted && play) { C.greeted = true; setTimeout(() => C.talk('laugh', line('greet'), { force: 1, ms: 5200 }), 1400); } }
  if (!play) return;
  const L = G.lvl, side = -p.face, tx = p.x + side * 22, gy = groundBelow(tx, p.y - 6), dist = Math.hypot(p.x - C.x, p.y - C.y);
  /* left behind: fly to catch up, teleport only when really far (respawn, portals) */
  if (dist > 340) { if (performance.now() - C.lastLeave > 45000) { C.lastLeave = performance.now(); C.talk('surprised', line('leave'), { force: 1 }); } C.x = p.x - p.face * 40; C.y = p.y - 40; sparks(C.x, C.y - 14, 10, 'ice', 2); C.air = true; }
  else if (dist > 150) { C.far++; if (C.far === 20 && performance.now() - C.lastLeave > 45000) { C.lastLeave = performance.now(); C.talk('surprised', line('leave'), { force: 1 }); } } else C.far = 0;
  /* ground or air: walk beside the player on solid ground, otherwise hover on dragon wings */
  if (p.onGround) C.gT++; else C.gT = 0;
  const groundOk = gy != null && Math.abs(gy - p.y) <= 6 && C.gT > 18 && dist < 90 && !(G.lock && (tx < G.lock.x0 || tx > G.lock.x1));
  if (C.air && groundOk) C.air = false; else if (!C.air && !groundOk) C.air = true;
  const raidUp = raid() || (G.boss && G.boss.st !== 'dead') ? 12 : 0;               /* boss fights: stay higher, out of the way */
  const ty = C.air ? p.y - 24 - raidUp : gy, maxV = C.air ? (dist > 120 ? 5.2 : 3.2) : (Math.abs(p.vx) > 1.4 ? 2.6 : 1.7);
  const dx = Math.max(-maxV, Math.min(maxV, (tx - C.x) * (C.air ? .1 : .14)));
  C.x += dx; C.y += C.air ? (ty - C.y) * .12 : Math.max(-3, Math.min(3, ty - C.y));
  if (Math.abs(dx) > .2) C.face = dx > 0 ? 1 : -1; else C.face = p.x > C.x ? 1 : -1;
  C.alpha = Math.abs(C.x - p.x) < 12 && Math.abs(C.y - p.y) < 20 ? .55 : 1;           /* never hide the player */
  /* animation */
  let an; const spd = Math.abs(dx);
  if (C.castT > 0) { C.castT--; an = 'cast'; } else if (C.emoT > 0 && C.emo && spd < 1.2) { C.emoT--; an = C.emo; }                  /* emotions only while she is not chasing the player */ else if (C.air) an = spd > 1.5 ? 'fly' : 'hover'; else an = spd < .15 ? 'idle' : spd < 1.8 ? 'walk' : 'run';
  if (an !== C.an) { C.an = an; C.at = 0; } else C.at++;
  if (C.emoT > 0 && spd >= 1.2) C.emoT--; if (C.emoT <= 0) C.emo = null;
  /* crystal trail while flying */
  const fx = fxLevel(); if (fx && C.air && spd > 1 && G.time % (fx === 2 ? 4 : 9) === 0) pt(C.x - C.face * 6 + rnd(-2, 2), C.y - 16 + rnd(-3, 3), -C.face * rnd(.1, .5), rnd(-.4, .1), 18, PC.ice, fx === 2 && Math.random() < .3 ? 2 : 1, 0, 1);
  /* abilities */
  for (const k in C.cd) if (C.cd[k] > 0) C.cd[k]--;
  if (C.bless > 0 && --C.bless === 0) endBless();
  if (C.shieldT > 0) C.shieldT--;
  if (!abilitiesOk() || !p.alive || !p.s) return;
  if (C.cd.shield <= 0 && p.hp < p.s.maxHp * .3) { C.cd.shield = 3000; shield(p); return; }
  if ((G.time & 7) === 0) {
    if (C.cd.frost <= 0 && G.time - C.lastHit < 40) { const e = nearestEnemy(C.x, C.y - 14, 150); if (e) { C.cd.frost = 720; frost(p, e); return; } }
    if (C.cd.bless <= 0 && !C.bless && nearestEnemy(p.x, p.y - 12, 190)) { C.cd.bless = 2400; startBless(p); }
  }
}

/* =========================== draw =========================== */
function draw(c) {
  frameSample(); if (!C.visible || !C.S) return; c.save(); c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  const p = me(), fx = fxLevel();
  if (C.shieldT > 0 && p) { c.globalAlpha = Math.min(1, C.shieldT / 30) * (.55 + .2 * Math.sin(G.time * .3)); c.strokeStyle = '#9ae8ff'; c.lineWidth = 1; c.beginPath(); c.arc(Math.round(p.x), Math.round(p.y - p.h / 2), 15, 0, TAU_); c.stroke(); c.globalAlpha = 1; }
  if (fx === 2 && SPR.glow && SPR.glow.ice && SPR.glow.ice.s) { const g = SPR.glow.ice.s; c.globalAlpha = .22 + (C.bless ? .15 : 0); c.globalCompositeOperation = 'lighter'; c.drawImage(g, Math.round(C.x - g.ax), Math.round(C.y - 16 - g.ay)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  drawSprite(c, C.S, C.an, C.at, C.x, C.y, C.face, undefined, C.alpha < 1 ? C.alpha : undefined);
  c.restore(); placeTalk();
}

/* =========================== hooks =========================== */
{ const tk0 = W.tick; W.tick = function () { tk0.apply(this, arguments); try { update(); } catch (e) { if (!C.err) { C.err = 1; console.error('[LYRAC] update', e); } } }; }
{ const dw0 = W.drawWorld; W.drawWorld = function (c) { dw0(c); try { draw(c); } catch (e) { if (!C.derr) { C.derr = 1; console.error('[LYRAC] draw', e); } } }; }
if (W.MWU && typeof MWU.onHit === 'function') { const h0 = MWU.onHit; MWU.onHit = function (pl) { const r = h0.apply(this, arguments);
  try { if (pl === me()) { C.lastHit = G.time; if (C.visible && performance.now() - C.lastAtkTalk > 40000 && Math.random() < .25) { C.lastAtkTalk = performance.now(); C.talk('laugh', line('attack')); } } } catch (e) {} return r; }; }
/* Boss Raid: a stage started from the raid screen */
{ const a0 = UI.act; UI.act = function (a) { try { if (typeof a === 'string' && /^stage:/.test(a)) C.raidLvl = UI.cur === 'wraid' ? +a.split(':')[1] : -1; } catch (e) {} return a0.apply(this, arguments); }; }
/* rare loot: watch what the player owns and react to new Epic+ items */
let known = null, scanT = 0;
function ownedIds() { const o = new Set(); try { for (const id of SAVE.swords || []) o.add('s:' + id); for (const id of SAVE.armors || []) o.add('a:' + id); const w = X().WS ? X().WS() : null;
  if (w) { for (const id in w.gear || {}) o.add('g:' + id); for (const pp of w.pets || []) o.add('p:' + pp.u + ':' + pp.k); } const mw = W.M7 && M7.wallet ? M7.wallet() : null; if (mw) for (const id in mw.inv || {}) o.add('m:' + id); } catch (e) {} return o; }
function isRare(k) { const [t, id, pk] = k.split(':'); const x = X();
  try { if (t === 's' || t === 'a' || t === 'g') { if (x.GEAR && x.GEAR[id]) return (x.GEAR[id].r | 0) >= 2; if (t === 's' && typeof SWORDS !== 'undefined' && SWORDS[id]) return !!SWORDS[id].leg; return false; }
    if (t === 'p') return x.PET && x.PET[pk] && (x.PET[pk].t | 0) >= 3; if (t === 'm') { const it = W.M7CAT && M7CAT.items && M7CAT.items[id]; return !!it && (it.r | 0) >= 3; } } catch (e) {} return false; }
function scanLoot() { const now = ownedIds(); if (!known) { known = now; return; } let rare = false; for (const k of now) if (!known.has(k) && isRare(k)) rare = true; known = now;
  if (rare && on()) { const said = C.visible && C.talk('surprised', line('rare'), { force: 1, ms: 4200 }); if (!said && W.LYRA && LYRA.bark) LYRA.bark('surprised', line('rare')); } }
setInterval(() => { try { if (G.state !== 'boot' && G.state !== 'load') scanLoot(); } catch (e) {} }, 2500);
let lastSave = null; setInterval(() => { if (lastSave !== SAVE) { lastSave = SAVE; known = null; } }, 1000);
})();
