/* =====================================================================
   VEYRA | The Crimson Executioner  (part 1: look, animation, art)
   Fourth playable hero, Mythical. Built on the same puppet rig as SAM,
   SYA and Geral, so every frame is baked once into a sheet and costs
   nothing per frame after.
   Look (from the owner's key art): long messy black hair with a violet
   sheen, glowing red eyes, scars across the face and chest, a muscular
   frame, a torn black coat with dark-red lining open over the chest,
   an iron chain slung across the body with a silver dragon-skull clasp,
   a bandaged sword arm, black belts and a red sash.
   ===================================================================== */
(function () {
'use strict';
const H = hex, W = window;
const VY = W.VY = W.VY || {};
VY.v = 1;

/* ---------- palette ---------- */
const SKIN = mat('#e2b39c', '#f4cfbb', '#b27f6c'), SKINB = mat('#c6977f', '#e2b39c', '#946553');
const COAT = mat('#1d1922', '#352b3e', '#0d0a11'), COATB = mat('#141118', '#1d1922', '#08060b');
const LINE = mat('#8e1424', '#c92a3c', '#4c0912');
const PANT = mat('#18151d', '#2a2431', '#0b090f'), PANTB = mat('#100e14', '#18151d', '#060509');
const BOOT = mat('#1f1a21', '#332a35', '#0d0a0f'), BOOTB = mat('#151117', '#1f1a21', '#08060a');
const WRAP = mat('#d8d0ca', '#f4eee9', '#a39a94'), WRAPB = mat('#b8afa8', '#d8d0ca', '#857c76');
const GLOVE = mat('#221c24', '#3a3040', '#100c12'), GLOVEB = mat('#18141a', '#221c24', '#0a080c');
const SASH = mat('#a3182b', '#df3446', '#5e0b18');
const sole = H('#0c0a0e'), seamC = H('#1a0e14');
const STEEL = H('#a3a3b0'), STEELL = H('#e2e2ea'), STEELD = H('#55555f'), BLOOD = H('#a3101f'), BLOODL = H('#ff3a4c'), EYE = H('#ff2a3a');
const HAIR = mat('#1b1624', '#3b3156', '#0b0910'), HAIR2 = mat('#241d33', '#4d4170', '#120e1a');
VY.PAL = { col: '#c8283c', col2: '#ff5a6a', skin: SKIN, coat: COAT, line: LINE, hair: HAIR };

function veyraRig(sw, ar) {
  /* armour colours only touch the coat lining, so the silhouette stays black and red whatever is worn */
  const lin = ar && ar.col ? mat(ar.col) : LINE;
  const blade = H(sw && sw.blade || '#3a3440'), edge = H(sw && sw.edge || '#ff4a5a'), full = H(sw && sw.fuller || '#8a1020');
  return { id: 'veyra', thigh: 6, shin: 5, foot: 1, footL: 4, torso: 10, torsoW: 8, uarm: 5, farm: 6, armT: 3, farmT: 3, legT: 3, shinT: 3, legGap: 1, pauldron: 4, handT: 3, shDrop: 2, hipW: 7, seam: seamC,
    m: { sleeve: SKIN, fore: WRAP, hand: SKIN, pauld: null, thigh: PANT, shin: BOOT, boot: sole, torso: COAT, belt: H('#141016'), tail: COATB },
    back: { sleeve: COATB, fore: COATB, hand: GLOVEB, pauld: COATB, thigh: PANTB, shin: BOOTB, boot: sole, torso: COATB },
    /* coat tail: the torn black skirt of the coat, flaring behind */
    tail: { n: 4, sl: 3, th: [6, 5, 4, 2] },
    cape: { len: 15, col: mul(COAT, .8) },
    torsoFx: (L, hx, hy, nx, ny, ts, tc, P) => { const at = (k, j) => [nx - ts * k + tc * j, ny + tc * k + ts * j], set = (k, j, c) => { const q = at(k, j); L.set(q[0], q[1], c); };
      /* open coat: bare chest down the front, red lining on the lapels */
      for (let k = 0; k <= 8; k++) for (let j = 1; j <= 4; j++) if (!(j === 4 && k > 2) && !(k > 6 && j === 1)) set(k, j, SKIN);
      for (let k = 1; k <= 8; k++) set(k, 0, lin); for (let k = 0; k <= 2; k++) set(k, 4, lin);
      set(3, 2, SKINB); set(3, 3, SKINB); set(5, 2, SKINB); set(6, 3, SKINB); set(7, 2, SKINB);   /* pecs and abs */
      set(2, 3, BLOOD); set(3, 4, BLOODL); set(4, 2, BLOODL); set(5, 3, BLOOD); set(6, 2, BLOOD);   /* scars */
      /* the chain, shoulder to hip, with the silver dragon-skull clasp */
      { const a = at(0, -3), b = at(9, 4), n = 11; for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; L.set(x, y, i % 2 ? STEEL : STEELL); } }
      set(1, -2, STEELL); set(1, -1, STEEL); set(2, -2, STEEL); set(2, -1, EYE);
      /* belts and the red sash */
      for (let j = -4; j <= 4; j++) set(9, j, j === 2 ? STEELL : H('#141016'));
      set(8, -3, SASH); set(10, -3, SASH); set(10, 3, SASH); set(10, -1, SASH);
      { const [s, c] = ang((P.sc || -40) * .5 - 15); L.line(hx - 2, hy + 1, hx - 2 + s * 5, hy + 1 + c * 5, SASH, 1); } },
    /* the sword arm is bandaged from wrist to elbow, blood seeping through */
    armFx: (L, A, M) => { if (M.fore !== WRAP) return; const p = u => [A[2] + (A[4] - A[2]) * u, A[3] + (A[5] - A[3]) * u];
      { const q = p(.35); L.set(q[0], q[1], BLOOD); } { const q = p(.7); L.set(q[0], q[1], H('#7a5c58')); }
      L.set(A[0] + (A[2] - A[0]) * .5, A[1] + (A[3] - A[1]) * .5, BLOOD); },
    legFx: (L, x0, hy, kx, ky, fx, fy) => { L.set(kx, ky, H('#2c2632')); L.set(kx + (fx - kx) * .35, ky + (fy - ky) * .35, STEELD); },
    /* long messy hair flowing behind */
    scarf: { n: 7, sl: 2.6, cols: [HAIR, HAIR2, HAIR, HAIR2, HAIR, HAIR2, HAIR], onHead: 1, dx: 1, dy: 3, th: [5, 4, 4, 3, 3, 2, 1] },
    head: { ax: 7, ay: 12,
      bmp: ['..d.hH..Hh.h..',
            '.dhhHhhHLhHhh.',
            'dhHLHhHHLHHhHh',
            'dhHHLHHhHHLhhh',
            'hHhHHhHHhHHHhd',
            'dhhHhhhHHhhHhh',
            'dhhhhshhHhrhh.',
            'dhhhhssshbbsh.',
            '.dhhhSsssesh..',
            '.dhhwSssSEsr..',
            '.dh.dhSsssms..',
            '..d..dhSSs....'],
      pal: { h: H('#1b1624'), H: H('#3b3156'), L: H('#6a5a9a'), d: H('#0a080e'), s: H('#ecc2ad'), S: H('#c48f7b'), e: EYE, E: H('#8e0a16'), r: H('#b0182a'), b: H('#120e16'), m: H('#8a4a4a'), w: H('#d8d8e4') },
      /* 1 blink, 2 fury (brows down, mouth open), 3 pain */
      faces: { 1: [[9, 8, 's'], [9, 9, 'S']], 2: [[10, 10, 'E'], [9, 7, 'b'], [10, 7, 'b'], [11, 7, 'b']], 3: [[9, 8, 'b'], [9, 9, 's'], [10, 10, 'E']] } },
    w1: { kind: 'sword', len: 18, wide: 3, blade, edge, fuller: full, guard: H('#5a5a66'), gem: EYE, pommel: STEEL, grip: H('#1a1218'), gw: 4, gl: 3 },
    base: { t: 10, a1: [70, 6], a2: [-26, 40], l1: [24, 16], l2: [-18, 12], w: 26, sc: -40, cu: 10, hy: 0 } };
}
VY.rig = veyraRig;

/* ---------- animation. Same pose keys as SAM: t lean, a1/a2 arms, l1/l2 legs, w blade angle, sc/cu hair, f face ---------- */
const S = SAM_ANIMS, sn = Math.sin, cs = Math.cos, mx0 = v => Math.max(0, v);
/* a low, predatory stance: shoulders forward, blade hanging point-down beside the leg */
const LOW = { t: 10, a1: [70, 6], w: 26, a2: [-26, 40], l1: [28, 22], l2: [-20, 14], sc: -38, cu: 12 };
const g = o => Object.assign({}, LOW, o);
const ANIMS = Object.assign({}, S, {
  idle: { loop: 1, k: [[g({}), 9], [g({ t: 13, y: 1, a1: [72, 6], w: 28, a2: [-22, 44], l1: [30, 26], l2: [-21, 17], sc: -46, cu: 16, hy: -1 }), 9], [g({ t: 12, sc: -40, cu: 10 }), 7], [g({ t: 13, y: 1, l1: [30, 26], l2: [-21, 17], sc: -44, cu: 14, f: 1 }), 2], [g({ t: 13, y: 1, l1: [30, 26], l2: [-21, 17], sc: -42, cu: 13 }), 6]] },
  /* after a while he rolls his neck and rests the blade on his shoulder */
  breath: { loop: 1, k: [[g({ t: 6, a1: [150, 100], w: 250, a2: [-30, 30] }), 10], [g({ t: 8, y: 1, a1: [152, 98], w: 252, a2: [-32, 32], l1: [30, 26], l2: [-21, 17], sc: -30, cu: 16, hx: 1 }), 8], [g({ t: 6, a1: [150, 100], w: 250, a2: [-30, 30], f: 1 }), 2], [g({ t: 7, a1: [151, 99], w: 251, a2: [-31, 31], hx: -1, sc: -48 }), 8]] },
  walk: { loop: 1, n: 16, d: 2 / 3, fn: u => { const p = u * TAU; return { t: 13, y: .7 * Math.abs(sn(p)), l1: [26 * sn(p), 6 + 30 * mx0(cs(p))], l2: [26 * sn(p + Math.PI), 6 + 30 * mx0(cs(p + Math.PI))], a1: [66 + 5 * sn(p + Math.PI), 8], w: 24 + 4 * sn(p), a2: [-20 + 18 * sn(p), 40], sc: -46 + 6 * sn(2 * p), cu: 12 }; } },
  run: { loop: 1, n: 12, d: 2 / 3, fn: u => { const p = u * TAU; return { t: 24, y: 1.8 * Math.abs(sn(p)), l1: [46 * sn(p), 10 + 66 * mx0(cs(p))], l2: [46 * sn(p + Math.PI), 10 + 66 * mx0(cs(p + Math.PI))], a1: [-40 + 8 * sn(p + Math.PI), 30], w: -100 + 6 * sn(p), a2: [40 * sn(p), 64], sc: -96 + 8 * sn(2 * p), cu: 4 + 4 * sn(2 * p + 1) }; } },
  /* Crimson Rupture (48 ticks): blade raised in both hands, driven into the ground at tick 16 */
  heavy: { k: [[g({ t: 6, y: 1, a1: [60, 60], w: 160, a2: [50, 70], bf: 1, l1: [40, 50], l2: [-10, 40] }), 2], [{ t: -18, y: 2, a1: [176, 6], a2: [168, 14], bf: 1, w: 200, l1: [22, 30], l2: [-24, 30], f: 2, sc: 0, cu: 16 }, 2, 'h'], [{ t: -20, y: 2, a1: [178, 4], a2: [170, 12], bf: 1, w: 202, l1: [24, 32], l2: [-26, 32], f: 2, sc: 10, cu: 18 }, 1, 'h'],
    [{ t: 38, y: 3, x: 5, a1: [40, 0], a2: [34, 8], bf: 1, w: 10, l1: [62, 90], l2: [-46, 10], f: 2, sc: -120, cu: 2 }, 1, 'h'], [{ t: 44, y: 4, x: 6, a1: [24, 0], a2: [20, 6], bf: 1, w: 2, l1: [66, 100], l2: [-48, 12], f: 2, sc: -126 }, 6, 'h'], [g({ t: 26, y: 2, x: 4, a1: [30, 20], w: 40, l1: [48, 64], l2: [-34, 16] }), 3], [g({}), 1, 'h']] },
  /* Blood Chain (36 ticks): the chain leaves the free hand at tick 7 */
  special: { k: [[g({ t: -6, x: -2, a2: [-120, 40], bf: 0, a1: [10, 60], w: 160, sc: -10 }), 2, 'h'], [{ t: 22, x: 3, a1: [-30, 50], w: 120, a2: [96, 0], bf: 1, l1: [50, 56], l2: [-44, 6], sc: -90, f: 2 }, 1, 'h'], [{ t: 26, x: 4, a1: [-34, 50], w: 116, a2: [92, 4], bf: 1, l1: [54, 60], l2: [-46, 6], sc: -96, f: 2 }, 5, 'h'], [{ t: 10, x: 1, a1: [-20, 60], w: 130, a2: [60, 50], bf: 1, l1: [36, 40], l2: [-30, 10] }, 3], [g({}), 1, 'h']] },
  /* Abyssal Reaper (66 ticks): six cuts six ticks apart, then the blade comes down at tick 46 */
  reaper: { k: [[g({ t: -8, x: -1, a1: [160, 30], w: 230, l1: [30, 30], l2: [-24, 14] }), 1, 'h'],
    [{ t: 26, x: 4, a1: [60, 4], w: 52, a2: [-50, 40], l1: [50, 56], l2: [-44, 6], sc: -90, f: 2 }, 2, 'h'], [{ t: 10, x: 4, a1: [-40, 30], w: -30, a2: [40, 40], l1: [44, 50], l2: [-40, 8], sc: -70, f: 2 }, 2, 'h'],
    [{ t: 30, x: 5, a1: [120, 10], w: 150, a2: [-60, 30], l1: [52, 58], l2: [-46, 6], sc: -96, f: 2 }, 2, 'h'], [{ t: 14, x: 5, a1: [20, 10], w: 20, a2: [-40, 40], l1: [46, 50], l2: [-42, 8], sc: -80, f: 2 }, 2, 'h'],
    [{ t: 30, x: 6, a1: [96, 0], w: 96, a2: [-70, 20], l1: [56, 60], l2: [-50, 4], sc: -100, f: 2 }, 2, 'h'], [{ t: -10, x: 5, a1: [176, 10], w: 205, a2: [-50, 30], l1: [44, 46], l2: [-40, 10], sc: -60, f: 2 }, 2, 'h'],
    [{ t: -16, x: 3, y: 2, a1: [178, 4], a2: [170, 10], bf: 1, w: 200, l1: [30, 40], l2: [-26, 30], sc: 0, cu: 18, f: 2 }, 2, 'h'],
    [{ t: 42, x: 7, y: 4, a1: [30, 0], a2: [26, 6], bf: 1, w: 8, l1: [66, 100], l2: [-48, 12], sc: -126, f: 2 }, 4, 'h'], [g({ t: 22, x: 4, y: 2, a1: [30, 30], w: 60 }), 2], [g({}), 1, 'h']] },
  /* Kingdom of Blood (93 ticks): crouch, the roar and the chains tearing loose at tick 18, the slam at tick 64 */
  ult: { air: 1, k: [[g({ t: 20, y: 2, a1: [20, 60], w: 150, a2: [10, 60], l1: [44, 60], l2: [-20, 40], sc: -60, cu: 16 }), 2], [g({ t: 24, y: 3, a1: [10, 80], w: 150, a2: [0, 80], bf: 1, l1: [46, 64], l2: [-22, 42], sc: -70, cu: 18, f: 1 }), 2, 'h'],
    [{ t: -24, y: -2, a1: [128, 10], w: 150, a2: [-128, 10], l1: [26, 20], l2: [-26, 20], sc: 20, cu: 26, f: 2, hy: 1 }, 4, 'h'], [{ t: -28, y: -3, a1: [132, 6], w: 154, a2: [-132, 6], l1: [28, 22], l2: [-28, 22], sc: 30, cu: 30, f: 2, hy: 1 }, 10, 'h'],
    [{ t: -18, y: -6, a1: [176, 6], a2: [168, 12], bf: 1, w: 200, l1: [40, 70], l2: [-10, 50], sc: -10, cu: 16, f: 2 }, 3, 'h'], [{ t: 44, y: 4, x: 6, a1: [24, 0], a2: [20, 6], bf: 1, w: 2, l1: [66, 100], l2: [-48, 12], f: 2, sc: -126 }, 6, 'h'],
    [g({ t: 24, y: 2, x: 3, a1: [30, 30], w: 60 }), 3], [g({ y: 0 }), 1, 'h']] },
  /* worn out after the Kingdom ends: hunched over the planted blade */
  tired: { loop: 1, k: [[{ t: 30, y: 3, a1: [40, 10], w: 2, a2: [30, 30], bf: 1, l1: [40, 60], l2: [-20, 40], sc: -20, cu: 6, f: 3 }, 10], [{ t: 34, y: 4, a1: [42, 10], w: 4, a2: [32, 30], bf: 1, l1: [44, 66], l2: [-22, 44], sc: -16, cu: 8, f: 3, hy: -1 }, 10]] },
  /* blade over the shoulder, hair in the wind */
  victory: { loop: 1, k: [[g({ t: 2, a1: [160, 110], w: 262, a2: [-20, 30], l1: [16, 8], l2: [-16, 8], sc: -40, cu: 14 }), 8, 'h'], [g({ t: 3, y: 1, a1: [161, 108], w: 263, a2: [-22, 32], l1: [17, 10], l2: [-17, 10], sc: -56, cu: 6 }), 6, 'h'], [g({ t: 2, a1: [160, 110], w: 262, a2: [-20, 30], l1: [16, 8], l2: [-16, 8], sc: -44, cu: -4, f: 1 }), 2, 'h'], [g({ t: 2, a1: [160, 110], w: 262, a2: [-20, 30], l1: [16, 8], l2: [-16, 8], sc: -36, cu: 10 }), 6, 'h']] }
});
ANIMS.chain = ANIMS.special;
VY.ANIMS = ANIMS;

HERO.veyra = { name: 'VEYRA', rig: veyraRig, anims: ANIMS, hp: 108, mp: 72, atk: 12.6, spd: 2.0, walk: .9, jump: 5.6, crit: .12, w: 10, h: 25,
  combo: ['l1', 'l2', 'l3', 'l4', 'l5'], air: ['a1', 'a2'], col: '#c8283c', col2: '#ff5a6a', special: 'Blood Chain', ult: 'Kingdom of Blood',
  tag: 'The Crimson Executioner. Burst, lifesteal and crowd control. Very hard to master.', stats: [10, 3, 6, 8], vy: 1 };

/* ---------- effect sprites, HUD face, portraits ---------- */
const BP = [H('#ffe6e6'), H('#ff3a52'), H('#a00c22')];
PC.vyblood = ['#ffd6d6', '#ff4a5e', '#d0142e', '#7a0a1a'];
PC.vydark = ['#ff5a6a', '#8a0c1e', '#3a0610', '#120208'];
PC.vychain = ['#ffffff', '#d8d8e2', '#8a8a96'];
ARCPAL.veyra = 'vyblood';
VY.art = function () { if (VY.artOK) return true; if (typeof SPR === 'undefined' || !SPR.arc || !SPR.wave || !SPR.face || !SPR.face.sam || !SPR.ring) return false;
  SPR.arc.veyra = { h: arcFrames(23, 25, 165, 9, BP), h2: arcFrames(23, 150, 290, 9, BP), v: arcFrames(28, 20, 215, 10, BP), up: arcFrames(29, -10, 200, 10, BP), big: arcFrames(34, -30, 230, 12, BP), sm: arcFrames(16, 30, 160, 7, BP) };
  SPR.wave.veyra = arcFrames(18, 30, 150, 9, BP); SPR.wave.vybig = arcFrames(26, 25, 155, 12, BP);
  SPR.ring.blood = ringFrames(20, [H('#ffd6d6'), H('#ff3a52'), H('#8a0a1c')]); SPR.ring.bloodbig = ringFrames(42, [H('#ffe6e6'), H('#ff3a52'), H('#7a0818')]);
  SPR.face.veyra = pbc(14, 12, p => { const h = veyraRig().head; p.bmp(h.bmp, h.pal, 0, 0); });
  VY.artOK = 1; return true; };
{ const tryArt = () => { if (!VY.art()) setTimeout(tryArt, 80); }; tryArt(); }
/* the owner's key art, cut out (208x220 card, 96x96 face, WebP) */
VY.CARD = 'assets/veyra-card.webp?v=3f0cf348';
VY.FACE = 'assets/veyra-face.webp?v=18993277';
try { HDART.veyra = VY.CARD; } catch (e) {}

/* preview sheet for checking the look (debug): VY.preview(['idle','walk'], 6) */
VY.preview = function (names, sc) { sc = sc || 5; const R = veyraRig(SWORDS.iron, ARMORS.cloth), A = {}; for (const n of names || Object.keys(ANIMS)) if (ANIMS[n]) A[n] = ANIMS[n];
  const Sh = bakeAll(R, A, HFW, HFH, HOX, HOY), list = []; for (const n in A) { const m = Sh.meta[n]; for (let i = 0; i < m.n; i += Math.max(1, Math.floor(m.n / 6))) list.push(m.s + i); }
  const cols = Math.min(8, list.length), rows = Math.ceil(list.length / cols), cv = document.createElement('canvas'); cv.width = cols * HFW * sc; cv.height = rows * HFH * sc;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#5a6a7a'; x.fillRect(0, 0, cv.width, cv.height);
  list.forEach((f, i) => { const sx = (f % Sh.cols) * Sh.fw, sy = (f / Sh.cols | 0) * Sh.fh; x.drawImage(Sh.cv, sx, sy, Sh.fw, Sh.fh, (i % cols) * HFW * sc, (i / cols | 0) * HFH * sc, HFW * sc, HFH * sc); });
  return cv.toDataURL(); };
})();

/* =====================================================================
   VEYRA (part 2: combat). Skills, passive, combos, balance, effects.
   Controls (the same buttons every hero has):
     ATK                 five-hit combo, heavy blade
     HEAVY               Crimson Rupture: ground slam, crack wave, bleed, armour break   cd 6 s, 15 MP
     SPC                 Blood Chain: pulls the target in and stuns it briefly          cd 7 s, 20 MP
     UP + ATK            Abyssal Reaper: six cuts and an exploding finisher            cd 9 s, 25 MP
     ULT                 Kingdom of Blood: 8 s of power, then 3 s of exhaustion        full gauge + 30 s lock
   Passive  Bloodborn Predator: every attack that lands adds a Blood Mark (max 5); at 5 the next hit
            bursts for +60% and heals; kills heal; lower HP = more damage (up to +30%).
   Combos   ATK chain then HEAVY = Blood Execution; SPC hit then ATK = Chain Reaper;
            SPC hit then ULT = Crimson Execution; anything inside Kingdom of Blood throws blood waves.
   Everything runs on the host (or offline) like the rest of the combat; the guest only sees the
   result through the existing snapshot/event stream plus one small array per snapshot.
   ===================================================================== */
(function () {
'use strict';
const W = window, VY = W.VY;
if (!VY || !HERO.veyra || typeof DS4 === 'undefined' || !DS4.curCh) { console.warn('[VEYRA] DS4 not found, Veyra disabled'); return; }
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const P = Player.prototype;
const isV = p => !!p && p.ch === 'veyra';
const guest = () => NET.on && NET.role === 'guest';
const duelNow = () => !!(G.lvl && MODE(G.lvl.i) === 'duel');
const big = e => !!(e && e.c && (e.c.boss || e.c.dragon || e.c.vk || e.rbT || (typeof Boss !== 'undefined' && e instanceof Boss) || (typeof Dragon !== 'undefined' && e instanceof Dragon)));
const mini = e => !!(e && e.c && (e.c.mini || e.c.champ));
const q0 = () => SAVE.set.q | 0;

/* ---------- numbers (ticks at 60/s) ---------- */
const CD = { rup: 360, chain: 420, reap: 540, ult: 1800 };
const MP = { rup: 15, chain: 20, reap: 25 };
const KDUR = 480, EXH = 180, MARKS = 5, MARK_DECAY = 300, CHAIN_WIN = 50, CHAIN_IMM = 120, BOSS_IMM = 900;
const PRICE = 15000;
/* PvP: the arena keeps its own per-hit cap (20% HP, 12% for ultimates) and hit invulnerability; these scale Veyra's hits inside it */
const PVPM = { basic: 1, rup: .8, chain: .7, reap: .42, ult: .6, wave: .5 };
VY.CD = CD; VY.MP = MP; VY.PRICE = PRICE; VY.KDUR = KDUR; VY.EXH = EXH; VY.MARKS = MARKS; VY.PVPM = PVPM;

/* ---------- ownership and choice ----------
   SAVE.unlocked gets 'veyra' when bought (like Geral). SAVE.vych = 1 means "use Veyra".
   The seven story chapters keep SAM / SYA (the cutscenes are theirs); every other mode uses Veyra when chosen:
   world maps, dungeons, Boss Raid, Boss Rush, Ash Arena, Tower, PvP (1 VS 1, vs AI, hotspot), online co-op. */
VY.owns = () => Array.isArray(SAVE.unlocked) && SAVE.unlocked.includes('veyra');
VY.picked = () => SAVE.vych === 1 && VY.owns();
VY.story = i => i != null && +i >= 0 && +i <= 6 && !MODE(+i);
VY.modeOk = i => !VY.story(i);
VY.want = () => VY.picked() && VY.modeOk(DS4._tgt);
VY.ensure = function () { try {
    SAVE.eq = SAVE.eq || {}; let e = SAVE.eq.veyra; if (!e || typeof e !== 'object') e = SAVE.eq.veyra = { sword: 'iron', armor: 'cloth' };
    if (!SWORDS[e.sword]) e.sword = 'iron'; if (!ARMORS[e.armor]) e.armor = 'cloth';
    SAVE.cleared = SAVE.cleared || {}; if (!SAVE.cleared.veyra || typeof SAVE.cleared.veyra !== 'object') SAVE.cleared.veyra = {};
    if (SAVE.vych !== 1) SAVE.vych = 0; if (SAVE.vych && !VY.owns()) SAVE.vych = 0;
    if (!SAVE.vys || typeof SAVE.vys !== 'object') SAVE.vys = { kills: 0, bursts: 0, kings: 0, execs: 0 };
    if (W.MWU && MWU.X && MWU.X.WS) { const w = MWU.X.WS(); if (w && w.eq && !w.eq.veyra) w.eq.veyra = {}; } } catch (er) { console.warn('[VEYRA] ensure', er); } };
VY.ensure();
{ const in0 = CLOUD.install; CLOUD.install = function () { const r = in0.apply(this, arguments); VY.ensure(); try { HKEY.veyra = null; } catch (e) {} return r; }; }
{ const sh0 = UI.show; UI.show = function () { VY.ensure(); return sh0.apply(this, arguments); }; }

/* who plays: the adventure hero logic of DS4 stays in charge, Veyra only takes a slot when chosen and the mode allows it */
{ const cc0 = DS4.curCh; DS4.curCh = function () { const c = cc0.apply(this, arguments); if (c === 'geral') return c; return VY.want() ? 'veyra' : c; }; }
{ const hr0 = DS4.hostRoster; DS4.hostRoster = function () { const r = hr0.apply(this, arguments); try {
      if (!NET.on || !VY.modeOk(DS4._tgt)) return r; const P2 = NET.peerPf, ok = !!(P2 && P2.vy === 1);
      if (VY.want()) { if (!ok) { if (!VY.oldWarn) { VY.oldWarn = 1; UI.toast('VEYRA', TR('Your partner runs an older version: Veyra sits this match out.', 'Partnermu memakai versi lama: Veyra tidak ikut di pertandingan ini.')); } return r; }
        if (r[NET.hi] !== 'geral') { r[NET.hi] = 'veyra'; return r; } }
      if (ok && P2.vx === 1 && r[NET.gi] !== 'geral' && r[NET.hi] !== 'veyra') r[NET.gi] = 'veyra'; } catch (e) {} return r; }; }
const cleanRos = r => { if (!Array.isArray(r) || r.length !== 2) return null; const ok = c => c === 'sam' || c === 'sya' || c === 'geral' || c === 'veyra'; if (!ok(r[0]) || !ok(r[1]) || r[0] === r[1]) return null; return [r[0], r[1]]; };
{ const ro0 = DS4.roster; DS4.roster = function () { const r = ro0.apply(this, arguments); try {
      if (!G.coop || !Array.isArray(r) || r.length < 2) return r;
      if (NET.on) { if (NET.role === 'guest') return NET.vyRos ? NET.vyRos.slice() : r; return r; }
      if (W.X2 && X2.ai && X2.ai.on) return r;
      if (VY.want() && r[0] !== 'geral' && r[1] !== 'geral') return ['veyra', r[1] === 'veyra' ? 'sya' : r[1]]; } catch (e) {} return r; }; }

/* ---------- per-player state ---------- */
const st = p => p.vyx || (p.vyx = { cd: { rup: 0, chain: 0, reap: 0, ult: 0 }, mk: 0, mkT: 0, mkKey: -1, atkN: 0, cw: 0, ct: null, k: 0, ex: 0, burst: 0, exec: null, rn: 0, wavedA: null, last: 0 });
VY.st = st;
/* what the HUD shows: own state on the host/offline, the snapshot copy on the guest */
VY.view = p => { if (p.vyx && !guest()) { const v = p.vyx, c = v.cd; return { rup: c.rup, chain: c.chain, reap: c.reap, ult: c.ult, mk: v.mk, k: v.k, ex: v.ex }; }
  const a = p.vyS; return a ? { rup: a[0], chain: a[1], reap: a[2], ult: a[3], mk: a[4], k: a[5], ex: a[6] } : { rup: 0, chain: 0, reap: 0, ult: 0, mk: 0, k: 0, ex: 0 }; };

/* ---------- attack table ---------- */
const S0 = ATK.sam;
const cp = (o, x) => Object.assign({}, o, x);
const A = ATK.veyra = {
  l1: cp(S0.l1, { dur: 20, box: [2, -26, 34, 24], dm: 1, lg: 1.5, snd: 'vy_sw' }),
  l2: cp(S0.l2, { dur: 20, box: [2, -30, 34, 28], dm: 1.05, lg: 1.5, snd: 'vy_sw' }),
  l3: cp(S0.l3, { box: [0, -38, 34, 38], dm: 1.3, snd: 'vy_sw' }),
  l4: cp(S0.l4, { box: [0, -28, 44, 26], dm: 1.4, snd: 'vy_sw' }),
  l5: cp(S0.l5, { box: [0, -40, 48, 40], dm: 2.3, snd: 'vy_heavy' }),
  up: cp(S0.up, { snd: 'vy_sw' }), run: cp(S0.run, { dm: 1.6, snd: 'vy_sw' }),
  a1: cp(S0.a1, { snd: 'vy_sw' }), a2: cp(S0.a2, { snd: 'vy_sw' }),
  dn: cp(S0.dn, { land: cp(S0.dn.land, { dm: 1.8 }) }),
  /* HEAVY always becomes Crimson Rupture (cooldown checked in start) */
  heavy: null,
  /* skills: the handler in attack() drives them tick by tick; act is the armour window (hits do not interrupt) */
  rup: { a: 'heavy', dur: 48, act: [0, 18], box: [0, -30, 40, 30], dm: 1.6, kb: [3, -4], vys: 'rup', armor: 1, heavy: 1, spc: 1 },
  chain: { a: 'special', dur: 36, act: [0, 9], box: [0, -30, 30, 30], dm: .9, kb: [0, -1], vys: 'chain', spc: 1 },
  reap: { a: 'reaper', dur: 66, act: [0, 50], box: [0, -34, 40, 34], dm: 1, kb: [1, 0], vys: 'reap', armor: 1, spc: 1 },
  spc: { dm: 1, kb: [1, -1], spc: 1 }, ult: { dm: 1, kb: [1, -2], ult0: 1 }
};
A.heavy = A.rup;
/* hit definitions used by the skills */
const RUPI = { dm: 1.6, kb: [3, -4.2], knock: 1, heavy: 1, hs: 8, sh: 5, spc: 1, vyBleed: 180, vyBrk: 240, vyK: 'rup' };
const RUPW = { dm: 1.15, kb: [1.6, -3.4], launch: 1, hs: 4, sh: 2, spc: 1, vyBleed: 180, vyBrk: 240, vyK: 'rup' };
const CH = { dm: .9, kb: [0, -1], hs: 3, sh: 2, spc: 1, chain: 0, vyChain: 1, vyK: 'chain' };
const CHK = cp(CH, { dm: 1.35, vyKing: 1 });
const RS = [0, 1, 2, 3, 4, 5].map(i => ({ dm: .55 + i * .1, kb: [.8 + i * .1, i === 5 ? -2.4 : -.4], hs: i === 5 ? 4 : 2, sh: i === 5 ? 2 : 1, spc: 1, heavy: i === 5 ? 1 : 0, vyK: 'reap', vyRS: 1 }));
const REX = { dm: 1.8, kb: [4.6, -4], knock: 1, heavy: 1, hs: 10, sh: 7, spc: 1, vyK: 'reap', vyBleed: 120 };
const UWV = { dm: 1.6, kb: [3.4, -3.6], knock: 1, hs: 6, sh: 4, ult0: 1, vyK: 'ult' };
const USL = { dm: 2.2, kb: [4, -5], launch: 1, hs: 10, sh: 9, ult0: 1, vyK: 'ult', vyBleed: 180, vyBrk: 300 };
const UEX = { dm: 3, kb: [2, -6], launch: 1, hs: 12, sh: 10, ult0: 1, vyK: 'ult', vyBleed: 240 };
const KWS = { dm: .55, kb: [1.2, -1], hs: 2, sh: 1, vyK: 'wave' }, KWB = { dm: 1.1, kb: [2.6, -2.4], knock: 1, hs: 4, sh: 3, vyK: 'wave' };
VY.HIT = { RUPI, RUPW, CH, CHK, RS, REX, UWV, USL, UEX, KWS, KWB };
ARCPAL.vybig = 'vyblood';

/* ---------- sounds: iron, weight and blood ---------- */
const VSFX = {
  vy_sw(p) { this.noise(.12, .4, 'bandpass', 900 * p, 260, 1.1); this.tone('sawtooth', 140 * p, 70, .1, .1); },
  vy_heavy() { this.noise(.26, .6, 'lowpass', 1200, 90, .8); this.tone('sine', 90, 40, .3, .55); },
  vy_charge() { this.tone('sawtooth', 70, 160, .32, .14); this.noise(.34, .22, 'bandpass', 300, 1400, 2); },
  vy_slam() { this.noise(.5, .9, 'lowpass', 900, 50, .7); this.tone('sine', 70, 28, .5, .9); this.tone('square', 140, 50, .2, .12); },
  vy_chain() { for (let i = 0; i < 4; i++) this.tone('square', 1500 + i * 230, 900, .05, .07, i * .035); this.noise(.22, .3, 'highpass', 2500, 4200, 3); },
  vy_bind() { this.tone('square', 420, 200, .12, .16); this.tone('triangle', 1600, 700, .1, .1, .04); this.noise(.12, .35, 'bandpass', 2000, 800, 4); },
  vy_reap(p) { this.noise(.08, .38, 'bandpass', 1600 * p, 500, 2); this.tone('sawtooth', 300 * p, 120, .07, .08); },
  vy_boom() { this.noise(.7, .95, 'lowpass', 700, 40, .6); this.tone('sine', 60, 22, .7, 1); this.tone('sawtooth', 110, 30, .5, .16); },
  vy_roar() { this.tone('sawtooth', 82, 55, 1.1, .3); this.tone('sawtooth', 123, 70, 1.1, .2); this.noise(1.1, .45, 'bandpass', 300, 120, 1.5); },
  vy_burst() { this.tone('triangle', 880, 220, .18, .14); this.noise(.2, .45, 'bandpass', 1200, 300, 2); this.tone('sine', 110, 60, .22, .4); },
  vy_heal() { [392, 466, 587].forEach((f, i) => this.tone('triangle', f, f, .12, .07, i * .05)); },
  vy_tired() { this.noise(.5, .2, 'lowpass', 500, 200, .6); this.tone('sine', 180, 120, .4, .08); }
};
VSFX.sw_veyra = VSFX.vy_sw; VSFX.sp_veyra = VSFX.vy_chain;
const playV = (n, p) => { const a = AU; if (!a.ctx || a.ctx.state !== 'running') return; const now = a.ctx.currentTime; if (a.last[n] && now - a.last[n] < .035) return; a.last[n] = now; try { VSFX[n].call(a, p || 1); } catch (e) {} };
{ const s0 = AU.sfx; AU.sfx = function (n, p) { if (!VSFX[n]) return s0.apply(this, arguments); if (NET.emit && NET.depth === 0 && NET.evq.length < 400) NET.evq.push(['sfx', n, p]); NET.depth++; try { playV(n, p); } finally { NET.depth--; } };
  if (NET.orig && NET.orig.sfx) { const o0 = NET.orig.sfx; NET.orig.sfx = function (n, p) { if (VSFX[n]) return playV(n, p); return o0.apply(this, arguments); }; } }

/* ---------- small helpers ---------- */
const hand = p => [p.x + p.face * 9, p.y - 15];
const gy = (x, y) => groundBelow(x, y - 20) || y;
const deny = (p, k) => { AU.sfx('err'); if (G.time - (p.vyDn || -99) > 30) { p.vyDn = G.time; const c = st(p).cd[k], s = c > 0 ? Math.ceil(c / 60) + 's' : 'MP'; label(s, p.x, p.y - 36, '#ff8a9a'); } };
const fx = o => fxAdd(o);
const lowGfx = () => q0() < 1;
VY.bootFx = function () { return VY.art(); };

/* damage multiplier from the passive and the states (outside PvP) */
function dmgMul(p, a) { const v = st(p); let m = 1;
  if (v.k > 0) m *= 1.3; else if (v.ex > 0) m *= .85;
  const hr = p.hp / Math.max(1, p.s.maxHp); m *= 1 + Math.max(0, Math.min(1, (.5 - hr) / .4)) * .3;
  return m; }
function dmgMulPvp(p) { const v = st(p); let m = 1;
  if (v.k > 0) m *= 1.15; else if (v.ex > 0) m *= .85;
  const hr = p.hp / Math.max(1, p.s.maxHp); m *= 1 + Math.max(0, Math.min(1, (.5 - hr) / .4)) * .15;
  return m; }
const pvpKind = a => a && a.vyK ? a.vyK : 'basic';

/* ---------- landing a hit: marks, burst, bleed, armour break, lifesteal, kill heal ---------- */
function landed(p, e, d, a, pvp) { const v = st(p), s = p.s;
  /* one mark per attack (a melee swing, a skill, a wave) */
  const key = a === p.ca ? v.atkN : (a && a.vyK === 'wave' ? 'w' + (G.time >> 4) : -1);
  if (v.burst) { v.burst = 0; v.mk = 0; const h = Math.max(1, Math.round(s.maxHp * (pvp ? .02 : .03))); p.hp = Math.min(s.maxHp, p.hp + h);
    num(p.x, p.y - p.h - 4, '+' + h, '#ff8a9a'); label(TR('BLOOD BURST', 'LEDAKAN DARAH'), e.x, e.y - (e.h || 20) - 14, '#ff4a5e', 1); AU.sfx('vy_burst');
    fx({ k: 'vyburst', x: e.x, y: e.y - (e.h || 20) / 2, r: 18 }); sparks(e.x, e.y - 10, 10, 'vyblood', 2.6); if (!pvp) SAVE.vys.bursts = (SAVE.vys.bursts | 0) + 1; }
  else if (key !== v.mkKey || (key === -1 && G.time - v.mkT > 15)) { v.mkKey = key; v.mk = Math.min(MARKS, v.mk + 1); v.mkT = G.time;
    if (v.mk === MARKS) { label(TR('BLOOD MARK MAX', 'TANDA DARAH PENUH'), p.x, p.y - 40, '#ff4a5e', 1); ring(p.x, p.y - 12, 'blood'); } }
  v.mkT = G.time;
  /* Kingdom of Blood: lifesteal */
  if (v.k > 0 && d > 0) { const h = Math.max(1, Math.round(d * (pvp ? .03 : .06))); if (p.hp < s.maxHp) { p.hp = Math.min(s.maxHp, p.hp + h); if (G.time % 6 === 0) num(p.x + 6, p.y - p.h - 4, '+' + h, '#ff8a9a'); } }
  if (pvp) return;
  if (a && a.vyBleed && e.st !== 'dead') { e.vyBl = Math.max(e.vyBl | 0, a.vyBleed); e.vyBd = Math.max(e.vyBd | 0, Math.max(1, Math.round(s.atk * .2 * (v.k > 0 ? 1.3 : 1)))); }
  if (a && a.vyBrk && e.st !== 'dead') { e.x2brk = Math.max(e.x2brk | 0, a.vyBrk); if (!e.vyBrkL || G.time - e.vyBrkL > 90) { e.vyBrkL = G.time; label(TR('ARMOR BREAK', 'PERTAHANAN HANCUR'), e.x, e.y - (e.h || 20) - 20, '#ffb04a'); } }
  if (e.st === 'dead' && !e.vyKH) { e.vyKH = 1; const h = Math.max(1, Math.round(s.maxHp * (big(e) || mini(e) ? .1 : .04))); p.hp = Math.min(s.maxHp, p.hp + h); num(p.x, p.y - p.h - 8, '+' + h, '#ff8a9a');
    for (let i = 0; i < 6; i++) pt(e.x + rnd(-6, 6), e.y - rnd(4, 16), (p.x - e.x) * .04, rnd(-1.2, -.2), rndi(14, 22), PC.vyblood, 1, -.02, 1); SAVE.vys.kills = (SAVE.vys.kills | 0) + 1; } }

{ const dh0 = P.dealHit; P.dealHit = function (e, a, B, pp, dir) { if (!isV(this) || !this.s) return dh0.apply(this, arguments);
    const v = st(this), s = this.s, m0 = s.dmgMul; let m = dmgMul(this, a); if (v.mk >= MARKS) { v.burst = 1; m *= 1.6; }
    s.dmgMul = m0 * m; this.vyHitA = a; try { return dh0.apply(this, arguments); } finally { s.dmgMul = m0; this.vyHitA = null; if (v.burst === 1) v.burst = 0; } }; }
/* MWU.onHit fires only when the hit really connected (not blocked) */
if (W.MWU) { const oh0 = MWU.onHit; MWU.onHit = function (pl, e, d, crit, a) { const r = oh0 ? oh0.apply(this, arguments) : undefined; try { if (isV(pl)) { const v = st(pl); if (v.burst === 1) v.burst = 2; landed(pl, e, d, a || pl.vyHitA, false); if (a && a.vyChain) bindEnemy(pl, e, a); } } catch (er) { console.error('[VEYRA] hit', er); } return r; }; }

/* PvP: scale per skill, pull and stun with counterplay */
if (W.PVP && PVP.hit) { const ph0 = PVP.hit; PVP.hit = function (att, q, a, dir) { if (!isV(att) || !att.s || !q) return ph0.apply(this, arguments);
    const v = st(att), s = att.s, m0 = s.dmgMul; let m = (PVPM[pvpKind(a)] || 1) * dmgMulPvp(att); const burst = v.mk >= MARKS; if (burst) m *= 1.35;
    const hp0 = q.hp; s.dmgMul = m0 * m; let r; try { r = ph0.apply(this, arguments); } finally { s.dmgMul = m0; }
    if (r && r !== 'parry' && r !== 'block') { if (burst) v.burst = 2; landed(att, q, Math.max(0, hp0 - q.hp), a, true);
      if (a && a.vyChain && r === 'hit') bindPlayer(att, q);
      if (a && a.vyRS && q.alive) q.inv = Math.min(q.inv, 5); }
    else if (a && a.vyChain && (r === 'block' || r === 'parry')) label(TR('CHAIN BLOCKED', 'RANTAI DITAHAN'), q.x, q.y - 34, '#c8c8d0');
    return r; }; }

/* taking a hit shakes two Blood Marks loose (counterplay: pressure Veyra to deny his burst) */
{ const hu0 = P.hurt; P.hurt = function () { const r = hu0.apply(this, arguments); if (isV(this) && (r === 'hit') && this.vyx) this.vyx.mk = Math.max(0, this.vyx.mk - 2); return r; }; }

/* ---------- Blood Chain: bind and pull ---------- */
const PULLS = [];
function bindEnemy(p, e, a) { const v = st(p); if (!e || e.st === 'dead' || e.gone) return;
  v.cw = CHAIN_WIN; v.ct = e; AU.sfx('vy_bind'); fx({ k: 'vybind', x: e.x, y: e.y - (e.h || 20) / 2, r: Math.max(8, (e.w || 12)) });
  G.shots.push({ kind: 'vychainb', x: e.x, y: e.y - (e.h || 20) * .55, vx: (p.x - e.x) / 8, vy: 0, dmg: 0, from: 'fx', life: 8, r: 2, t: 0, ghost: 1, hs: new Set() });
  if (big(e)) { if ((e.vyImm | 0) > G.time) { label(TR('RESIST', 'KEBAL'), e.x, e.y - (e.h || 30) - 10, '#c8c8d0'); return; }
    const busy = e.mv || e.st === 'atk' || e.tele > 0;
    if (busy && typeof e.stunned === 'function' && (typeof Boss !== 'undefined' && e instanceof Boss) && e.st !== 'intro' && e.st !== 'stun') { e.stunned(30); e.vyImm = G.time + BOSS_IMM; label(TR('INTERRUPT!', 'DIGAGALKAN!'), e.x, e.y - (e.h || 30) - 12, '#ff8a9a', 1); G.hitStop = Math.max(G.hitStop, 6); }
    else { e.vyImm = G.time + BOSS_IMM / 3; label(TR('RESIST', 'KEBAL'), e.x, e.y - (e.h || 30) - 10, '#c8c8d0'); }
    return; }
  if (typeof e.stunned === 'function') e.stunned(mini(e) ? 24 : (a && a.vyKing ? 60 : 45));
  PULLS.push({ p, e, t: mini(e) ? 6 : 10, pl: 0 }); }
function bindPlayer(p, q) { const v = st(p); v.cw = CHAIN_WIN; v.ct = q; AU.sfx('vy_bind'); fx({ k: 'vybind', x: q.x, y: q.y - 12, r: 9 });
  G.shots.push({ kind: 'vychainb', x: q.x, y: q.y - 14, vx: (p.x - q.x) / 8, vy: 0, dmg: 0, from: 'fx', life: 8, r: 2, t: 0, ghost: 1, hs: new Set() });
  if ((q.vyCI | 0) > G.time) { label(TR('CHAIN RESIST', 'KEBAL RANTAI'), q.x, q.y - 34, '#c8c8d0'); return; }
  q.vyCI = G.time + CHAIN_IMM; if (q.alive && q.st !== 'dead') { q.st = 'hurt'; q.t = -8; q.anim('hurt', 1); q.vx = 0; }
  PULLS.push({ p, e: q, t: 8, pl: 1 }); }
function tickPulls() { for (let i = PULLS.length - 1; i >= 0; i--) { const o = PULLS[i], e = o.e, p = o.p; o.t--;
    if (!e || e.st === 'dead' || e.gone || !p.alive || o.t < 0) { PULLS.splice(i, 1); continue; }
    const tx = p.x + p.face * 18, dx = Math.max(-9, Math.min(9, (tx - e.x) * .32)), nx = e.x + dx, yy = e.y - 6;
    if (!SOLID(tileAt(Math.floor(nx / 16), Math.floor(yy / 16)))) e.x = nx;
    if (o.pl) { e.vx = 0; } else e.vx = 0;
    if (G.time % 2 === 0) pt(e.x, e.y - 10, -dx * .2, rnd(-.6, .2), 10, PC.vychain, 1, 0, 1); } }

/* ---------- the player each tick (host / offline) ---------- */
function tickP(p) { const v = st(p), c = v.cd, s = p.s, f = v.k > 0 ? 2 : 1;
  for (const k of ['rup', 'chain', 'reap']) if (c[k] > 0) c[k] = Math.max(0, c[k] - f);
  if (c.ult > 0) c.ult--;
  if (v.cw > 0) { v.cw--; if (!v.cw) v.ct = null; }
  if (v.mk > 0 && G.time - v.mkT > MARK_DECAY) { v.mk = 0; }
  if (v.k > 0) { v.k--; p.ult = 0;
    if (!lowGfx() && G.time % (q0() > 1 ? 2 : 4) === 0) pt(p.x + rnd(-10, 10), p.y - rnd(0, 26), rnd(-.4, .4), rnd(-1.6, -.4), rndi(12, 22), chance(.3) ? PC.vydark : PC.vyblood, chance(.3) ? 2 : 1, -.02, 1);
    if (G.time % 8 === 0) fx({ k: 'vyaura', pi: p.i, x: p.x, y: p.y });
    if (G.time % 12 === 0) fx({ k: 'vyscr', a: .5 });
    if (v.k === 0) { v.ex = EXH; label(TR('EXHAUSTED', 'KELELAHAN'), p.x, p.y - 38, '#c8c8d0', 1); AU.sfx('vy_tired'); for (let i = 0; i < 8; i++) pt(p.x + rnd(-8, 8), p.y - rnd(6, 24), rnd(-.3, .3), rnd(-.8, -.2), rndi(18, 30), PC.smoke, 1, -.01); } }
  else if (v.ex > 0) { v.ex--; p.mp = Math.max(0, p.mp - s.mpRegen); if (G.time % 20 === 0) pt(p.x + p.face * 4, p.y - 22, rnd(-.2, .2), -.5, 20, PC.smoke, 1, -.01); } }
{ const u0 = P.update; P.update = function () { if (isV(this) && this.s) { try { tickP(this); } catch (e) { console.error('[VEYRA] tick', e); } } return u0.apply(this, arguments); }; }

/* movement speed: faster inside the Kingdom, slow while exhausted */
const BOOST = new Map();
const boosted = (H0, m) => { let o = BOOST.get(H0); if (!o) { o = new Map(); BOOST.set(H0, o); } let h = o.get(m); if (!h) { h = Object.create(H0); h.spd = H0.spd * m; h.walk = H0.walk * m; h.__vy = m; o.set(m, h); } return h; };
{ const f0 = P.free; P.free = function () { if (!isV(this) || !this.vyx) return f0.apply(this, arguments); const v = this.vyx, m = v.k > 0 ? 1.18 : v.ex > 0 ? .7 : 1;
    let r; if (m === 1) r = f0.apply(this, arguments); else { const H0 = this.H; this.H = boosted(H0, m); try { r = f0.apply(this, arguments); } finally { this.H = H0; } }
    if (v.ex > 0 && this.st === 'free' && this.onGround && (this.an === 'idle' || this.an === 'breath')) this.anim('tired');
    return r; }; }
/* SAM and SYA's quiet co-op moments are theirs */
if (P.bond) { const b0 = P.bond; P.bond = function () { if (G.players && G.players.some(isV)) { this.bondT = 0; return; } return b0.apply(this, arguments); }; }

/* ---------- starting moves ---------- */
const st0 = P.start;
const begin = (p, k) => { st0.call(p, k); p.ca = A[k]; st(p).atkN++; };
function tryRup(p, combo) { const v = st(p), c = v.cd; if (c.rup > 0 || p.mp < MP.rup) { deny(p, c.rup > 0 ? 'rup' : 'mp'); return false; }
  p.mp -= MP.rup; c.rup = CD.rup; begin(p, 'rup'); v.rupX = combo ? 1 : 0;
  if (combo) label(TR('BLOOD EXECUTION', 'EKSEKUSI DARAH'), p.x, p.y - 42, '#ff4a5e', 1); return true; }
function tryChain(p) { const v = st(p), c = v.cd; if (c.chain > 0 || p.mp < MP.chain) { deny(p, c.chain > 0 ? 'chain' : 'mp'); return false; }
  p.mp -= MP.chain; c.chain = CD.chain; begin(p, 'chain'); return true; }
function tryReap(p, combo) { const v = st(p), c = v.cd; if (c.reap > 0 || p.mp < MP.reap) return false;
  p.mp -= MP.reap; c.reap = CD.reap; v.reapX = combo ? v.ct : null; v.rn = 0; begin(p, 'reap');
  if (combo) label(TR('CHAIN REAPER', 'CHAIN REAPER'), p.x, p.y - 42, '#ff4a5e', 1); return true; }
function tryUlt(p) { const v = st(p), c = v.cd;
  if (p.ult < 100) { AU.sfx('err'); return false; }
  if (v.k > 0) { deny(p, 'ult'); return false; }
  if (c.ult > 0) { AU.sfx('err'); if (G.time - (p.vyDn || -99) > 30) { p.vyDn = G.time; label(TR('LOCKED ', 'TERKUNCI ') + Math.ceil(c.ult / 60) + 's', p.x, p.y - 36, '#ff8a9a'); } return false; }
  v.exec = v.cw > 0 && v.ct && v.ct.st !== 'dead' && !v.ct.gone ? v.ct : null; p.startUlt(); return true; }
VY.tryRup = tryRup; VY.tryChain = tryChain; VY.tryReap = tryReap; VY.tryUlt = tryUlt;

P.start = function (k) { if (!isV(this)) return st0.apply(this, arguments);
  if (k === 'heavy') { const prev = this.st === 'atk' && this.ca && this.ca.nx && !this.ca.air && this.hs.size > 0; tryRup(this, prev); return; }
  if (k === 'up') { if (tryReap(this, false)) return; }
  st0.call(this, k); st(this).atkN++; };

{ const ac0 = P.acts; P.acts = function (pad, mx, my) { if (!isV(this)) return ac0.apply(this, arguments); const v = st(this);
    if (IN.take(pad, 'ult')) { if (tryUlt(this)) return 1; }
    if (IN.take(pad, 'spc')) { if (tryChain(this)) return 1; }
    if (IN.take(pad, 'potion')) this.potion();
    if (IN.take(pad, 'dodge') && this.cool.dodge <= 0) { this.dodge(mx); return 1; }
    if (IN.take(pad, 'heavy')) { if (!this.onGround) { st0.call(this, 'dn'); return 1; } return tryRup(this, false) ? 1 : 0; }
    if (IN.take(pad, 'atk') || (pad.down.atk && this.t > 3 && this.st === 'free')) {
      if (v.cw > 0 && v.ct && this.onGround && tryReap(this, true)) return 1;
      if (!this.onGround) { if (my > .5) { st0.call(this, 'dn'); return 1; } const l = this.H.air; if (this.ai < l.length) { this.start(l[this.ai++]); return 1; } return 0; }
      if (my < -.5) { if (this.nearChest()) return 0; if (tryReap(this, false)) return 1; deny(this, st(this).cd.reap > 0 ? 'reap' : 'mp'); this.start('up'); return 1; }
      if (this.runT > 16) { this.start('run'); return 1; }
      this.ci = 0; this.start(this.H.combo[0]); return 1; }
    return 0; }; }

/* ---------- attacks: basic swings go through the normal code, skills through their own timeline ---------- */
const at0 = P.attack;
P.attack = function (pad, mx, my) { if (!isV(this)) return at0.apply(this, arguments); const a = this.ca, v = st(this);
  if (a && a.vys) { try { skill(this, pad, mx, my, a); } catch (e) { console.error('[VEYRA] skill', e); this.st = 'free'; } return; }
  /* Basic + Skill 1: HEAVY while the basic combo is connecting */
  if (pad.buf.heavy > 0 && a && a.nx && !a.air && this.onGround && this.hs.size && this.t >= a.act[0]) { IN.take(pad, 'heavy'); if (tryRup(this, true)) return; }
  /* Skill 2 + Skill 3 from inside a swing */
  if (v.cw > 0 && v.ct && a && a.nx && this.t > a.act[1] && pad.buf.atk > 0 && this.onGround && v.cd.reap <= 0 && this.mp >= MP.reap) { IN.take(pad, 'atk'); if (tryReap(this, true)) return; }
  const t = this.t; at0.call(this, pad, mx, my);
  /* inside the Kingdom every swing throws a blood wave */
  if (v.k > 0 && a && !a.plunge && t === a.act[0] && v.wavedA !== v.atkN) { v.wavedA = v.atkN; wave(this, a.fin || a === A.l5 ? 1 : 0); } };
function wave(p, bigW, dir) { const d = dir || p.face; G.shots.push({ kind: 'wave', set: bigW ? 'vybig' : 'veyra', x: p.x + d * 14, y: p.y - 15, vx: d * (bigW ? 5 : 5.6), vy: 0, dmg: 0, from: 'p', src: p, life: bigW ? 40 : 28, r: bigW ? 16 : 10, pierce: 1, hs: new Set(), a: bigW ? KWB : KWS, t: 0, ghost: 1 }); if (bigW) AU.sfx('vy_heavy'); }
VY.wave = wave;
VY.dbg = { fr: () => FR, vfx: () => VFX.length };

function crackAt(p, x, i, big2) { const y = gy(x, p.y); fx({ k: 'vycrack', x, y, face: p.face, n: i, b: big2 ? 1 : 0 }); if (!lowGfx()) { fireP(x, y, big2 ? 3 : 2, 'vyblood', 1.2); dust(x, y, 2); } }
function skill(p, pad, mx, my, a) { const t = p.t, v = st(p), K = v.k > 0;
  switch (a.vys) {
    case 'rup': {
      if (t < 16) { p.vx *= .6; if (t === 1) AU.sfx('vy_charge'); if (!lowGfx() && t % 2 === 0) { const an = rnd(TAU); pt(p.x + Math.cos(an) * 22, p.y - 16 + Math.sin(an) * 18, -Math.cos(an) * 1.6, -Math.sin(an) * 1.4, 10, PC.vydark, 1, 0, 1); } }
      if (t === 16) { p.vx = 0; p.hs.clear(); const R = cp(RUPI, { dm: RUPI.dm * (v.rupX ? 1.25 : 1) }); p.hitTest(R, [-4, -30, 46, 32]);
        if (K) p.hitTest(R, [-42, -30, 38, 32]);
        AU.sfx('vy_slam'); quake(p.x + p.face * 22, p.y, 5); ring(p.x + p.face * 18, p.y - 6, 'blood'); G.shake = Math.max(G.shake, v.rupX ? 7 : 5); crackAt(p, p.x + p.face * 16, 0, 1); if (K) crackAt(p, p.x - p.face * 16, 0, 1); }
      const n = v.rupX ? 4 : 3;
      if (t > 16 && (t - 16) % 4 === 0 && (t - 16) / 4 <= n) { const i = (t - 16) / 4, off = 18 + i * 22, R = cp(RUPW, { dm: RUPW.dm * (v.rupX ? 1.25 : 1) });
        p.hitTest(R, [off - 13, -26, 26, 28]); crackAt(p, p.x + p.face * off, i, i === n);
        if (K) { p.hitTest(R, [-off - 13, -26, 26, 28]); crackAt(p, p.x - p.face * off, i, i === n); }
        if (i === n && v.rupX) { const ex = p.x + p.face * off; fx({ k: 'pillar', x: ex, y: gy(ex, p.y), col: '#ff3a52', h: 64 }); ring(ex, gy(ex, p.y) - 8, 'bloodbig'); AU.sfx('vy_boom'); }
        if (K && i === 1) { wave(p, 1); wave(p, 1, -p.face); } }
      if (t > 32 && IN.take(pad, 'dodge') && p.cool.dodge <= 0) { p.dodge(mx); return; }
      if (t >= a.dur) p.st = 'free'; break; }
    case 'chain': {
      if (t < 7) p.vx *= .7;
      if (t === 7) { const h = hand(p); G.shots.push({ kind: 'vychain', x: h[0], y: h[1], vx: p.face * 7.5, vy: 0, dmg: 0, from: 'p', src: p, life: K ? 26 : 22, r: 6, pierce: K ? 1 : 0, hs: new Set(), a: K ? CHK : CH, t: 0, ghost: 0, vyO: p.i });
        AU.sfx('vy_chain'); if (K) label(TR('CHAIN OF RUIN', 'RANTAI KEHANCURAN'), p.x, p.y - 42, '#ff4a5e'); }
      p.vx *= .8; if (t > 12 && IN.take(pad, 'dodge') && p.cool.dodge <= 0) { p.dodge(mx); return; }
      if (t > 10 && v.cw > 0 && v.ct && pad.buf.atk > 0 && p.onGround) { IN.take(pad, 'atk'); if (tryReap(p, true)) return; }
      if (t > 10 && v.cw > 0 && v.ct && pad.buf.ult > 0) { IN.take(pad, 'ult'); if (tryUlt(p)) return; }
      if (t >= a.dur) p.st = 'free'; break; }
    case 'reap': {
      if (t === 0) { AU.sfx('vy_charge'); const tg = v.reapX; if (tg && tg.st !== 'dead' && !tg.gone && Math.abs(tg.x - p.x) < 200) { const nx = tg.x - p.face * 16;
          if (!SOLID(tileAt(Math.floor(nx / 16), Math.floor((p.y - 8) / 16)))) { for (let i = 0; i < 4; i++) fx({ k: 'ghost', S: p.S, an: p.an, at: p.at, x: p.x + (nx - p.x) * i / 4, y: p.y, face: p.face, col: '#ff3a52' }); p.x = nx; } } }
      const SL = [4, 10, 16, 22, 28, 34], k = SL.indexOf(t);
      if (k >= 0) { p.hs.clear(); let R = RS[k]; if (v.reapX || K) R = cp(R, { dm: R.dm * (v.reapX ? 1.2 : 1) }); const n0 = p.hs.size;
        if (p.hitTest(R, [-2, -34, 40, 34])) v.rn++;
        p.vx = p.face * 1.3; fx({ k: 'arc', set: 'veyra', n: ['h', 'h2', 'v', 'up', 'h', 'big'][k], x: p.x + p.face * 6, y: p.y - 14, face: p.face, flip: k & 1 }); AU.sfx('vy_reap', 1 + k * .08);
        if (!lowGfx()) fx({ k: 'vyslash', x: p.x + p.face * 20, y: p.y - 16, face: p.face, n: k });
        if (K) wave(p, 0); }
      else if (t < 40) p.vx *= .82; else p.vx *= .7;
      if (t === 40) { AU.sfx('vy_charge'); }
      if (t === 46) { p.hs.clear(); const R = cp(REX, { dm: REX.dm * (1 + .08 * v.rn) * (v.reapX ? 1.2 : 1) }); p.hitTest(R, [-12, -46, 66, 48]);
        AU.sfx('vy_boom'); G.shake = Math.max(G.shake, 7); G.flash = Math.max(G.flash, 3); ring(p.x + p.face * 22, p.y - 14, 'bloodbig'); quake(p.x + p.face * 24, p.y, 6);
        fx({ k: 'vyburst', x: p.x + p.face * 24, y: p.y - 14, r: 30 }); crackAt(p, p.x + p.face * 24, 1, 1);
        for (let i = 0; i < (lowGfx() ? 6 : 14); i++) pt(p.x + p.face * 24 + rnd(-10, 10), p.y - rnd(4, 28), rnd(-2.4, 2.4), rnd(-3.6, -.6), rndi(14, 26), PC.vyblood, chance(.4) ? 2 : 1, .08, 1);
        if (K) { wave(p, 1); wave(p, 1, -p.face); } }
      if (t > 52 && IN.take(pad, 'dodge') && p.cool.dodge <= 0) { p.dodge(mx); return; }
      if (t >= a.dur) p.st = 'free'; break; }
    default: p.st = 'free'; } }

/* ---------- Kingdom of Blood ---------- */
{ const su0 = P.startUlt; P.startUlt = function () { if (!isV(this)) return su0.apply(this, arguments); const v = st(this);
    su0.apply(this, arguments); G.freeze = Math.max(G.freeze, 60); v.cd.ult = CD.ult; v.ex = 0; SAVE.vys.kings = (SAVE.vys.kings | 0) + 1;
    if (v.exec) { label(TR('CRIMSON EXECUTION', 'EKSEKUSI MERAH'), this.x, this.y - 60, '#ff4a5e', 2); SAVE.vys.execs = (SAVE.vys.execs | 0) + 1; } }; }
{ const ul0 = P.ultimate; P.ultimate = function () { if (!isV(this)) return ul0.apply(this, arguments); const t = this.t, v = st(this);
    this.vx = 0; this.vy = 0; this.noG = 1; this.inv = 10;
    if (t < 12 && !lowGfx() && t % 2 === 0) for (let i = 0; i < 2; i++) { const an = rnd(TAU); pt(this.x + Math.cos(an) * 34, this.y - 14 + Math.sin(an) * 28, -Math.cos(an) * 2.2, -Math.sin(an) * 2, 14, PC.vydark, 2, 0, 1); }
    if (t === 12) { AU.sfx('vy_roar'); fx({ k: 'vyscr', a: 1 }); }
    if (t === 18) { fx({ k: 'vychains', pi: this.i, x: this.x, y: this.y - 16 }); ring(this.x, this.y - 14, 'bloodbig'); G.shake = Math.max(G.shake, 6); AU.sfx('vy_chain'); AU.sfx('vy_bind');
      const e = v.exec; if (e && e.st !== 'dead' && !e.gone) { if (e instanceof Player) { if (e.alive) { e.st = 'hurt'; e.t = -40; e.anim('hurt', 1); PULLS.push({ p: this, e, t: 12, pl: 1 }); } }
        else if (!big(e)) { if (e.stunned) e.stunned(110); PULLS.push({ p: this, e, t: 12, pl: 0 }); } else if (e.stunned && !(e.vyImm > G.time) && typeof Boss !== 'undefined' && e instanceof Boss && e.st !== 'intro') { e.stunned(50); e.vyImm = G.time + BOSS_IMM; }
        fx({ k: 'vybind', x: e.x, y: e.y - (e.h || 20) / 2, r: 14 }); } }
    if (t > 18 && t < 54) { if (t % 6 === 0) fx({ k: 'vyscr', a: 1 }); if (!lowGfx() && t % 3 === 0) pt(this.x + rnd(-18, 18), this.y - rnd(0, 6), rnd(-.6, .6), rnd(-3.4, -1.2), rndi(16, 28), PC.vyblood, 2, -.02, 1); }
    if (t === 64) { this.hs.clear(); this.hitTest(USL, [-48, -44, 96, 46]); AU.sfx('vy_boom'); AU.sfx('ult'); G.shake = 10; G.flash = 6; quake(this.x, this.y, 8);
      ring(this.x, this.y - 16, 'bloodbig'); fx({ k: 'vyburst', x: this.x, y: this.y - 16, r: 44 });
      for (const d of [1, -1]) { G.shots.push({ kind: 'wave', set: 'vybig', x: this.x + d * 18, y: this.y - 16, vx: d * 5.4, vy: 0, dmg: 0, from: 'p', src: this, life: 52, r: 18, pierce: 1, hs: new Set(), a: UWV, t: 0, ghost: 1 }); for (let i = 1; i <= 4; i++) crackAt(this, this.x + d * i * 20, i, i === 4); }
      const e = v.exec; if (e && e.st !== 'dead' && !e.gone && Math.abs(e.x - this.x) < 90) { this.hs.delete(e); const b = e.box ? e.box() : [e.x - 6, e.y - 20, 12, 20], bx = Math.round((b[0] + b[2] / 2) - this.x) * this.face;
        this.hitTest(UEX, [bx - 14, -60, 28, 62]); fx({ k: 'pillar', x: e.x, y: gy(e.x, e.y), col: '#ff3a52', h: 90 }); ring(e.x, e.y - 14, 'bloodbig'); } }
    if (t > 64 && t < 80 && t % 3 === 0 && !lowGfx()) pt(this.x + rnd(-30, 30), this.y - rnd(0, 40), 0, rnd(-1, -.2), 16, PC.vyblood, 1, .02, 1);
    if (t >= 93) { this.st = 'free'; G.dim = 0; v.k = KDUR; v.exec = null; label(TR('KINGDOM OF BLOOD', 'KERAJAAN DARAH'), this.x, this.y - 44, '#ff4a5e', 1); } }; }

/* ---------- the world each tick: bleed, pulls (host / offline only) ---------- */
{ const sp0 = W.step; W.step = function () { const hs = G.hitStop, fr = G.freeze; const r = sp0.apply(this, arguments); if (hs > 0 || G.state !== 'play') return r;
    try { if (!(fr > 0)) { tickPulls();
        for (const e of G.enemies) { if (!(e.vyBl > 0) || e.st === 'dead' || e.gone) continue; e.vyBl--;
          if (e.vyBl % 30 === 0) { const d = Math.max(1, e.vyBd | 0); e.hp -= d; num(e.x, e.y - (e.h || 20), d, '#ff4a5e'); if (e.hp <= 0) { e.hp = 0; try { e.die({ kx: 0, ky: 0 }); } catch (er) {} } }
          if (!lowGfx() && G.time % 6 === 0) pt(e.x + rnd(-4, 4), e.y - rnd(4, e.h || 16), 0, .6, 14, PC.vyblood, 1, .08); } } } catch (e) { console.error('[VEYRA] world', e); }
    return r; }; }

/* ---------- effects that need their own lifetime ---------- */
const FXL = { vycrack: 54, vyaura: 14, vyscr: 14, vybind: 22, vyburst: 18, vychains: 40, vyslash: 9 };
const VFX = VY.fx = [];
{ const uf0 = W.updFx; W.updFx = function () { const F = G.fx; for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if (f && FXL[f.k]) { F.splice(i, 1); f.t = 0; f.L = FXL[f.k]; if (VFX.length < 120) VFX.push(f); } }
    const r = uf0.apply(this, arguments); for (let i = VFX.length - 1; i >= 0; i--) { const f = VFX[i]; if (++f.t >= f.L) { VFX[i] = VFX[VFX.length - 1]; VFX.pop(); } } return r; }; }
{ const sl0 = W.startLevel; W.startLevel = function () { VFX.length = 0; PULLS.length = 0; VY.ensure(); VY.art(); return sl0.apply(this, arguments); }; }

/* ---------- drawing ---------- */
function chainLine(c, x0, y0, x1, y1, hot) { const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.round(Math.hypot(dx, dy) / 3));
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + dx * i / n), y = Math.round(y0 + dy * i / n); c.fillStyle = hot ? (i & 1 ? '#ff3a52' : '#ffd0d6') : (i & 1 ? '#5a5a66' : '#d8d8e2'); c.fillRect(x - (i & 1 ? 0 : 1), y - (i & 1 ? 1 : 0), i & 1 ? 1 : 2, i & 1 ? 2 : 1); } }
function ownerOf(s) { if (s.src && isV(s.src)) return s.src; let b = null, bd = 1e9; for (const p of G.players) if (isV(p)) { const d = Math.abs(p.x - s.x); if (d < bd) { bd = d; b = p; } } return b; }
function drawUnder(c) { const tm = G.time;
  for (const f of VFX) { const k = f.k, u = f.t / f.L;
    if (k === 'vycrack') { const a = u < .7 ? 1 : 1 - (u - .7) / .3, len = 7 + (f.b ? 5 : 0) + (f.n | 0); c.globalAlpha = a; const x = Math.round(f.x), y = Math.round(f.y);
      c.fillStyle = '#1a0408'; c.fillRect(x - len, y - 1, len * 2, 2); c.fillStyle = u < .3 ? '#ffd0d6' : '#ff3a52';
      for (let i = -len; i <= len; i++) { const yy = y - 1 - ((i * 7 + (f.n | 0) * 3) % 3 === 0 ? 1 : 0); c.fillRect(x + i, yy, 1, 1); }
      if (f.b) { c.fillStyle = '#ff3a52'; for (let i = 0; i < 4; i++) c.fillRect(x - 6 + i * 4, y - 3 - (i & 1) * 2, 1, 2 + (i & 1) * 2); }
      c.globalAlpha = 1; }
    else if (k === 'vyaura') { const p = G.players[f.pi]; if (!p || !p.alive) continue; const g = SPR.glow && SPR.glow.red; if (!g) continue; const s = g.m;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (.22 + Math.sin(tm * .25) * .06) * (1 - u); c.drawImage(s, Math.round(p.x - s.ax), Math.round(p.y - 14 - s.ay)); c.restore(); } } }
function drawOver(c) { const tm = G.time;
  for (const s of G.shots) { if (s.kind !== 'vychain' && s.kind !== 'vychainb') continue; const p = ownerOf(s); if (!p) continue; const h = [p.x + p.face * 9, p.y - 15];
    chainLine(c, h[0], h[1], s.x, s.y, s.kind === 'vychainb'); c.fillStyle = '#ff3a52'; c.fillRect(Math.round(s.x) - 2, Math.round(s.y) - 2, 4, 4); c.fillStyle = '#ffffff'; c.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); }
  for (const f of VFX) { const k = f.k, u = f.t / f.L;
    if (k === 'vybind') { const r = f.r * (1.4 - u * .5), x = Math.round(f.x), y = Math.round(f.y); c.globalAlpha = 1 - u;
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + tm * .15; c.fillStyle = i & 1 ? '#d8d8e2' : '#ff3a52'; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .5), 2, 1); } c.globalAlpha = 1; }
    else if (k === 'vyburst') { const r = f.r * (.3 + u * .9), x = Math.round(f.x), y = Math.round(f.y); c.globalAlpha = (1 - u) * .9; c.fillStyle = u < .25 ? '#ffffff' : '#ff3a52';
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .7), 2, 2); } c.globalAlpha = 1; }
    else if (k === 'vychains') { const p = G.players[f.pi], x = p ? p.x : f.x, y = (p ? p.y : f.y + 16) - 16, len = 14 + Math.min(1, f.t / 8) * 44;
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .55 + Math.sin(tm * .1 + i) * .08; chainLine(c, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len * .8, f.t > 10); } }
    else if (k === 'vyslash') { const x = Math.round(f.x), y = Math.round(f.y), d = f.face || 1; c.globalAlpha = 1 - u; c.fillStyle = '#ffe6e6';
      for (let i = -6; i <= 6; i++) c.fillRect(x + i * d, y + Math.round(i * ((f.n & 1) ? .7 : -.7)), 1, 1); c.fillStyle = '#ff3a52'; for (let i = -5; i <= 5; i++) c.fillRect(x + i * d, y + 1 + Math.round(i * ((f.n & 1) ? .7 : -.7)), 1, 1); c.globalAlpha = 1; } } }
let FR = 0, DRAWN = -1;
{ const pd0 = P.draw; P.draw = function (c) { if (DRAWN !== FR) { DRAWN = FR; try { drawUnder(c); } catch (e) {} }
    const r = pd0.apply(this, arguments);
    if (isV(this) && this.alive) { const V = VY.view(this);
      if (V.k > 0 && q0() > 0) { const g = SPR.glow && SPR.glow.red; if (g) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .28 + Math.sin(G.time * .3) * .08; const s = g.m; c.drawImage(s, Math.round(this.x - s.ax), Math.round(this.y - 14 - s.ay)); c.restore(); } }
      if (V.mk >= MARKS && (G.time >> 2 & 1)) { c.fillStyle = '#ff3a52'; c.fillRect(Math.round(this.x) - 1, Math.round(this.y - this.h - 6), 3, 3); }
      if (V.ex > 0 && G.time % 40 < 20) { c.fillStyle = '#9ab8e8'; c.fillRect(Math.round(this.x + this.face * 5), Math.round(this.y - this.h - 2 + (G.time % 40) / 10), 1, 2); } }
    if (this === G.players[G.players.length - 1]) { try { drawOver(c); } catch (e) {} }
    return r; }; }
/* screen overlay: the dark-red Kingdom tint, a pre-rendered vignette (no per-frame allocation) */
let VIG = null, VIGK = '';
function vignette(w, h) { const k = w + 'x' + h; if (VIG && VIGK === k) return VIG; VIG = mkCanvas(w, h); VIGK = k; const x = VIG.getContext('2d'), g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .7);
  g.addColorStop(0, 'rgba(90,0,14,0)'); g.addColorStop(.6, 'rgba(90,0,14,.35)'); g.addColorStop(1, 'rgba(30,0,6,.85)'); x.fillStyle = g; x.fillRect(0, 0, w, h); return VIG; }
{ const dw0 = W.drawWorld; W.drawWorld = function (c) { FR++; return dw0.apply(this, arguments); }; }
{ const ds0 = W.drawScreen; W.drawScreen = function (c) { const r = ds0.apply(this, arguments);
    try { let a = 0; for (const f of VFX) if (f.k === 'vyscr') a = Math.max(a, (f.a || .5) * (1 - f.t / f.L)); for (const p of G.players) if (isV(p) && VY.view(p).k > 0) a = Math.max(a, .5);
      if (a > 0) { const w = G.SW | 0, h = G.SH | 0; if (w > 0 && h > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = Math.min(.9, a); c.drawImage(vignette(w, h), 0, 0, c.canvas.width, c.canvas.height); c.restore(); } } } catch (e) {}
    return r; }; }
/* ---------- HUD: skill cooldowns, Blood Marks, Kingdom / exhaustion timer ---------- */
const ICON = VY.ICON = {};
function icons() { if (ICON.ok) return; const H = hex, R = H('#ff3a52'), D = H('#8a0a1c'), S = H('#d8d8e2'), K = H('#1a1218'), L = H('#ffd6d6');
  ICON.rup = pbc(9, 9, p => { p.rect(0, 6, 9, 3, H('#3a2a2a')); p.line(4, 0, 4, 6, S, 1); p.set(4, 0, L); p.line(1, 7, 7, 7, R, 1); p.set(2, 8, R); p.set(6, 8, R); p.set(4, 6, R); });
  ICON.chain = pbc(9, 9, p => { for (let i = 0; i < 4; i++) { const x = 1 + i * 2, y = 7 - i * 2; p.rect(x, y, 2, 2, i & 1 ? S : H('#8a8a96')); } p.set(8, 0, R); p.set(7, 1, R); });
  ICON.reap = pbc(9, 9, p => { p.line(0, 8, 8, 0, S, 1); p.line(0, 0, 8, 8, R, 1); p.set(4, 4, L); });
  ICON.ult = pbc(9, 9, p => { p.rect(1, 4, 7, 4, R); p.set(1, 2, R); p.set(1, 3, R); p.set(4, 1, R); p.set(4, 2, R); p.set(4, 3, R); p.set(7, 2, R); p.set(7, 3, R); p.set(4, 5, L); p.rect(1, 8, 7, 1, D); });
  ICON.mark = pbc(5, 5, p => { p.set(2, 0, R); p.rect(1, 1, 3, 3, R); p.set(2, 4, D); p.set(1, 1, L); });
  ICON.ok = 1; }
VY.icons = () => { icons(); return ICON; };
{ const hd0 = W.drawHUD; W.drawHUD = function (c) { hd0.apply(this, arguments); try { if (!G.players || !G.players.some(isV)) return; icons(); const VW = G.SW;
      G.players.forEach((p, i) => { if (!isV(p)) return; const r = i === 1, V = VY.view(p), list = [['rup', CD.rup, MP.rup], ['chain', CD.chain, MP.chain], ['reap', CD.reap, MP.reap], ['ult', CD.ult, 0]];
        /* under the gold / level line, away from the top buttons: four skills, five Blood Marks, then the Kingdom or exhaustion timer */
        const X = (x, w) => r ? VW - x - w : x, Y = 36;
        list.forEach(([k, full, mp], j) => { const x = X(4 + j * 12, 9), y = Y, cd = V[k] / full, ok = cd <= 0 && (k === 'ult' ? p.ult >= 100 && !(V.k > 0) : p.mp >= mp);
          c.fillStyle = '#1a1224'; c.fillRect(x - 1, y - 1, 11, 11); c.fillStyle = ok ? '#5a0c18' : '#2a2030'; c.fillRect(x, y, 9, 9); c.drawImage(ICON[k], x, y);
          if (cd > 0) { c.fillStyle = 'rgba(8,6,14,.72)'; c.fillRect(x, y, 9, Math.ceil(9 * Math.min(1, cd))); } if (ok) { c.fillStyle = '#ff3a52'; c.fillRect(x, y + 9, 9, 1); } });
        for (let j = 0; j < MARKS; j++) { c.globalAlpha = j < V.mk ? 1 : .3; c.drawImage(ICON.mark, X(54 + j * 6, 5), Y + 2); } c.globalAlpha = 1;
        if (V.mk >= MARKS && (G.time & 8)) txt(c, 'BURST', X(86, 0), Y + 2, '#ff5a6a', 1, r ? 2 : 0);
        if (V.k > 0 || V.ex > 0) { const w = 46, x = X(4, w), y = Y + 13, u = V.k > 0 ? V.k / KDUR : V.ex / EXH; c.fillStyle = '#1a1224'; c.fillRect(x - 1, y - 1, w + 2, 4); c.fillStyle = V.k > 0 ? '#ff3a52' : '#8a8aa0'; c.fillRect(r ? x + w - Math.ceil(w * u) : x, y, Math.ceil(w * u), 2);
          txt(c, V.k > 0 ? TR('KINGDOM', 'KERAJAAN') : TR('EXHAUSTED', 'LELAH'), r ? x - 4 : x + w + 4, y - 2, V.k > 0 ? '#ff8a9a' : '#c8c8d0', 1, r ? 2 : 0); } }); } catch (e) {} }; }
/* touch buttons: dark sweep for the remaining cooldown (only written when it changes) */
{ const last = {}; setInterval(() => { try { if (typeof TCH === 'undefined' || !TCH) return; const me = G.state === 'play' && G.players && G.players[NET.on ? (NET.role === 'guest' ? NET.gi : NET.hi) : 0], on = isV(me), V = on ? VY.view(me) : null;
      for (const [b, k, full] of [['heavy', 'rup', CD.rup], ['spc', 'chain', CD.chain], ['ult', 'ult', CD.ult]]) { const v = on ? Math.round(Math.max(0, Math.min(1, V[k] / full)) * 20) / 20 : 0; if (last[b] === v) continue; last[b] = v;
        const el = TCH.querySelector('[data-b="' + b + '"]'); if (!el) continue; el.classList.toggle('ds4cd', v > 0); el.style.setProperty('--cd', v); } } catch (e) {} }, 100); }

/* ---------- network: loadout, roster, gear and the per-snapshot state ---------- */
if (W.PVP) {
  const cl0 = PVP.clean; PVP.clean = function (p) { const o = cl0.apply(this, arguments); p = p || {}; const e = (p.eq && p.eq.veyra) || {};
    o.eq.veyra = { sword: SWORDS[e.sword] ? e.sword : 'iron', armor: ARMORS[e.armor] ? e.armor : 'cloth' }; o.vy = p.vy === 1 ? 1 : 0; o.vx = p.vx === 1 ? 1 : 0; return o; };
  const mp0 = PVP.myPf; PVP.myPf = function () { VY.ensure(); const o = mp0.apply(this, arguments); o.vy = 1; o.vx = VY.picked() ? 1 : 0; return o; };
  const pf0 = PVP.pfFor; PVP.pfFor = function (ch) { if (ch === 'veyra' && NET.on && NET.role === 'host' && NET.peerPf && G.lvl) { const r = NET.lastRos || DS4.hostRoster();
      if (r[NET.gi] === 'veyra') { const Pp = Object.assign({}, NET.peerPf); if (duelNow()) Pp.lvl = 20; return Pp; } } return pf0.apply(this, arguments); };
}
{ const s1 = NET.send; NET.send = function (o) { try {
      if (o && o.t === 'start' && this.role === 'host') { const r = DS4.hostRoster(); if (r.includes('veyra')) { o.eq = Object.assign({}, o.eq || {}); o.eq.veyra = r[this.hi] === 'veyra' ? SAVE.eq.veyra : (this.peerPf && this.peerPf.eq && this.peerPf.eq.veyra) || { sword: 'iron', armor: 'cloth' }; } }
      else if (o && o.t === 's' && G.players && G.players.some(isV)) o.vy = G.players.map(p => { if (!isV(p) || !p.vyx) return 0; const v = p.vyx, c = v.cd; return [c.rup, c.chain, c.reap, c.ult, v.mk, v.k, v.ex]; }); } catch (e) {}
    return s1.call(this, o); }; }
{ const gs0 = NET.guestStart; NET.guestStart = function (m) { this.vyRos = cleanRos(m && m.ros); try { HKEY.veyra = null; } catch (e) {} return gs0.apply(this, arguments); }; }
{ const e0 = NET.end; NET.end = function () { this.vyRos = null; return e0.apply(this, arguments); }; }
{ const ap0 = NET.apply; NET.apply = function (S) { const r = ap0.apply(this, arguments); try { if (S && Array.isArray(S.vy)) S.vy.forEach((a, i) => { const p = G.players[i]; if (p) p.vyS = Array.isArray(a) ? a : null; }); } catch (e) {} return r; }; }
{ const bh0 = W.bakeHero; W.bakeHero = function (ch) {
    if (ch === 'veyra') { VY.ensure(); VY.art();
      if (NET.on && NET.role === 'host' && NET.peerPf && (NET.lastRos || [])[NET.gi] === 'veyra') { const e = (NET.peerPf.eq && NET.peerPf.eq.veyra) || { sword: 'iron', armor: 'cloth' }, key = 'peer|' + e.sword + '|' + e.armor; if (HKEY.veyra === key && HSHEET.veyra) return;
        let R = HERO.veyra.rig(SWORDS[e.sword], ARMORS[e.armor]); try { if (W.MWU && MWU.dress) R = MWU.dress('veyra', R, e); } catch (er) {} HSHEET.veyra = bakeAll(R, HERO.veyra.anims, HFW, HFH, HOX, HOY); HKEY.veyra = key; return; } }
    return bh0.apply(this, arguments); }; }

/* ---------- leaderboard: show Veyra on your row (falls back quietly if the server rules only accept SAM/SYA) ---------- */
if (typeof BOARD !== 'undefined' && BOARD) {
  const d0 = BOARD.doc; BOARD.doc = function () { const d = d0.apply(this, arguments); if (VY.lbTry) d.ch = 'veyra'; return d; };
  const p0 = BOARD.publish; BOARD.publish = async function () { VY.lbTry = VY.picked() && !(SAVE.set && SAVE.set.vyLbOff); if (!VY.lbTry) return p0.apply(this, arguments);
    const w0 = console.warn; let denied = false; console.warn = function (m, e) { if (m === '[LB] publish' && e && /permission/i.test(String(e.code || e.message || e))) denied = true; return w0.apply(console, arguments); };
    let r; try { r = await p0.apply(this, arguments); } finally { console.warn = w0; }
    if (denied) { SAVE.set.vyLbOff = 1; VY.lbTry = false; try { saveGame(); } catch (e) {} console.warn('[VEYRA] leaderboard rules accept only SAM/SYA; your row keeps the adventure hero'); r = await p0.apply(this, arguments); }
    VY.lbTry = false; return r; };
}
console.log('[VEYRA] combat ready');
})();

/* =====================================================================
   VEYRA (part 3: screens). Character card, profile, shop, inventory,
   rooms, leaderboard portrait. Wraps the existing screens; nothing is replaced.
   ===================================================================== */
(function () {
'use strict';
const W = window, VY = W.VY;
if (!VY || !VY.owns || typeof UI === 'undefined') return;
const TR = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;
const E = s => esc(s == null ? '' : String(s));
const fmt = n => { try { return (n | 0).toLocaleString(TR('en-US', 'id-ID')); } catch (e) { return String(n | 0); } };
const rer = () => { try { UI.rerender ? UI.rerender() : UI.show(UI.cur); } catch (e) {} };
const ic = k => { try { return img(k, 'si'); } catch (e) { return ''; } };
const PRICE = VY.PRICE;

/* skill icons as images for the screens (pixel art, scaled with CSS) */
const IURL = {};
const iconURL = k => { if (IURL[k]) return IURL[k]; try { const I = VY.icons(), c = I[k]; if (!c) return ''; const o = mkCanvas(c.width * 4, c.height * 4), x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, o.width, o.height); return IURL[k] = o.toDataURL(); } catch (e) { return ''; } };
const sIco = k => `<img class="vysi" src="${iconURL(k)}" alt="">`;

const SK = () => [
  ['rup', TR('Crimson Rupture', 'Crimson Rupture'), 'HEAVY', TR('6 s · 15 MP', '6 dtk · 15 MP'), TR('Slams the ground: a crack of red-black energy runs forward. Area damage, armour break (+15% damage taken) and bleed.', 'Menghantam tanah: retakan energi merah kehitaman menjalar ke depan. Damage area, menghancurkan pertahanan (+15% damage diterima) dan efek bleed.')],
  ['chain', TR('Blood Chain', 'Blood Chain'), 'SKILL', TR('7 s · 20 MP', '7 dtk · 20 MP'), TR('Hurls the chain: pulls the target to Veyra and stuns it briefly. Interrupts a boss mid-attack (bosses resist: once per 15 s, no pull).', 'Melempar rantai: menarik target ke Veyra dan memberi stun singkat. Mengganggu serangan boss (boss tetap tahan: sekali tiap 15 dtk, tidak tertarik).')],
  ['reap', TR('Abyssal Reaper', 'Abyssal Reaper'), '↑ + ATK', TR('9 s · 25 MP', '9 dtk · 25 MP'), TR('Six lightning cuts, each harder than the last, then an exploding finisher that grows with every cut that landed.', 'Enam tebasan kilat yang makin keras, lalu serangan penutup yang meledak; makin banyak tebasan yang kena, makin besar ledakannya.')],
  ['ult', TR('Kingdom of Blood', 'Kingdom of Blood'), 'ULT', TR('full gauge · lock 30 s', 'gauge penuh · kunci 30 dtk'), TR('Cinematic release: the screen turns dark red, the chains tear loose and a blood shockwave hits both sides. For 8 s: +30% damage, faster movement and cooldowns, lifesteal, every attack throws a blood wave. Then 3 s of exhaustion.', 'Pelepasan sinematik: layar merah gelap, rantai terlepas, gelombang darah menghantam kedua sisi. Selama 8 dtk: damage +30%, gerak dan cooldown lebih cepat, lifesteal, setiap serangan melempar gelombang darah. Setelah itu kelelahan 3 dtk.')]];
const PAS = () => [TR('Bloodborn Predator', 'Bloodborn Predator'), TR('Every attack that lands adds a Blood Mark (max 5). At 5 the next hit bursts for +60% and heals 3% HP. Kills heal 4% (bosses and minibosses 10%). The lower his HP, the harder he hits (up to +30%). Getting hit knocks 2 marks loose.', 'Setiap serangan yang kena memberi 1 Blood Mark (maks 5). Di 5 tanda, serangan berikutnya meledak +60% dan memulihkan 3% HP. Mengalahkan musuh memulihkan 4% HP (boss dan miniboss 10%). Makin rendah HP, makin besar damage (maks +30%). Terkena serangan menghapus 2 tanda.')];
const COMBO = () => [
  [TR('Blood Execution', 'Eksekusi Darah'), 'ATK → HEAVY', TR('basic combo, then Crimson Rupture while it connects: +25% damage, a longer crack and a blood pillar', 'kombo biasa, lalu Crimson Rupture saat serangan kena: damage +25%, retakan lebih panjang, pilar darah')],
  [TR('Chain Reaper', 'Chain Reaper'), 'SKILL → ATK', TR('after the chain hits: Veyra dashes along it into Abyssal Reaper (+20%)', 'setelah rantai kena: Veyra melesat lewat rantai ke Abyssal Reaper (+20%)')],
  [TR('Crimson Execution', 'Eksekusi Merah'), 'SKILL → ULT', TR('after the chain hits: the target is held through the ultimate and takes an execution strike', 'setelah rantai kena: target ditahan selama ultimate dan menerima tebasan eksekusi')],
  [TR('Kingdom combos', 'Kombo Kerajaan'), 'ULT → …', TR('inside Kingdom of Blood: swings throw waves, Rupture cracks both ways, the chain pierces, Reaper bursts on both sides', 'di dalam Kerajaan Darah: tebasan melempar gelombang, Rupture retak ke dua arah, rantai menembus, Reaper meledak ke dua sisi')]];

/* ---------- buy and choose ---------- */
VY.buy = function () { VY.ensure(); if (VY.owns()) { UI.toast('VEYRA', TR('Already yours.', 'Sudah kamu miliki.')); return; }
  if ((SAVE.gold | 0) < PRICE) { try { AU.sfx('err'); } catch (e) {} UI.toast('VEYRA', TR('You need ' + fmt(PRICE) + ' gold.', 'Butuh ' + fmt(PRICE) + ' emas. Emasmu: ' + fmt(SAVE.gold) + '.')); return; }
  SAVE.gold -= PRICE; SAVE.unlocked.push('veyra'); SAVE.vych = 1; SAVE.ds4ch = ''; saveGame(); try { CLOUD.queue(1); } catch (e) {}
  try { AU.sfx('levelup'); } catch (e) {}
  try { UI.note('level', { t: TR('VEYRA joins you', 'VEYRA bergabung'), s: TR('Mythical hero. Saved to your account and picked for every mode except the story chapters.', 'Hero Mythical. Tersimpan di akunmu dan langsung dipakai di semua mode kecuali bab cerita.'), ic: 'crown' }); } catch (e) { UI.toast('VEYRA', TR('Joined your team', 'Bergabung dengan timmu')); }
  try { if (W.LYRA && LYRA.bark) setTimeout(() => LYRA.bark('surprised', TR('Veyra... that power is terrifying. Remember: after the Kingdom of Blood he is exhausted for a moment!', 'Veyra... kekuatannya menakutkan. Ingat, setelah Kerajaan Darah dia kelelahan sebentar!')), 1600); } catch (e) {}
  rer(); };
VY.pick = function (on) { VY.ensure(); if (on && !VY.owns()) return; SAVE.vych = on ? 1 : 0; if (on) SAVE.ds4ch = '';
  saveGame(); try { if (NET.on && NET.peer && W.PVP) NET.send({ t: 'pf', p: PVP.myPf() }); } catch (e) {} try { HKEY.veyra = null; } catch (e) {} };
UIX.vybuy = function () { VY.buy(); };
UIX.vypick = function (x) { VY.pick(x === '1'); try { AU.sfx('ui'); } catch (e) {}
  UI.toast('VEYRA', x === '1' ? TR('Veyra fights in every mode except the story chapters.', 'Veyra dipakai di semua mode kecuali bab cerita.') : TR('Back to ' + (HERO[SAVE.char] || HERO.sam).name + '.', 'Kembali memakai ' + (HERO[SAVE.char] || HERO.sam).name + '.')); rer(); };
UIX.vyroom = function (x) { VY.pick(x === '1'); rer(); };
UIX.vyprof = function () { this.go('vyprof'); };
/* picking SAM or SYA on the hero screen turns Veyra off; picking Veyra there is the switch above */
{ const s0 = UIX.sel; UIX.sel = function (x) { if (x === 'veyra') { VY.pick(true); this.show('chars'); return; } if (SAVE.vych) VY.pick(false); return s0.apply(this, arguments); }; }
{ const w0 = UIX.wbuy; if (w0) UIX.wbuy = function (k) { if (k === 'veyra') return VY.buy(); return w0.apply(this, arguments); }; }
{ const p0 = UIX.ds4pick; if (p0) UIX.ds4pick = function (x) { if (x === 'veyra') { VY.pick(true); rer(); return; } return p0.apply(this, arguments); }; }

const useBtn = () => VY.picked()
  ? `<button class="on vybtn" data-a="vypick:0">${TR('In use ✓ · tap to remove', 'Dipakai ✓ · ketuk untuk lepas')}</button>`
  : `<button class="vybtn" data-a="vypick:1">${TR('Use Veyra', 'Pakai Veyra')}</button>`;
const buyBtn = () => `<button class="pri" data-a="vybuy" ${(SAVE.gold | 0) < PRICE ? 'disabled' : ''}>${ic('coin')}${fmt(PRICE)}</button>${(SAVE.gold | 0) < PRICE ? `<small class="ds4need">${TR('Your gold: ', 'Emasmu: ')}${fmt(SAVE.gold)}</small>` : ''}`;
VY.card = function () { const H0 = HERO.veyra, own = VY.owns(), on = VY.picked(), nm = ['power', 'guard', 'speed', 'crit'], si = ['sword', 'shield', 'wing', 'eye'];
  return `<div class="card hero vyc ${on ? 'on' : ''} ${own ? '' : 'locked'}" style="--c:${H0.col}"><div class="pvw"><img class="art" src="${VY.CARD}" alt="VEYRA"><canvas data-pv="veyra" width="64" height="56"></canvas></div><div class="ci">
    <h3>VEYRA <span class="ds4tag vytag">MYTHICAL</span>${own ? '' : ` <span class="ds4tag">${TR('NEW', 'BARU')}</span>`}</h3>
    <p class="vyttl">The Crimson Executioner · ${TR('Berserker / Executioner', 'Berserker / Executioner')}</p>
    <p>${TR('Burst damage, lifesteal and crowd control. Very hard to master. Fights in every mode except the story chapters (those stay with SAM and SYA).', 'Burst damage, lifesteal, dan crowd control. Sangat sulit dikuasai. Bertarung di semua mode kecuali bab cerita (bab cerita tetap SAM dan SYA).')}</p>
    <div class="stats">${H0.stats.map((v, i) => `<label>${ic(si[i])}<em>${t('stat.' + nm[i])}</em><span><i style="width:${v * 10}%"></i></span><b>${v}</b></label>`).join('')}</div>
    <ul class="ds4sk vysk">${SK().map(s => `<li>${sIco(s[0])}<b>${E(s[1])}</b><kbd>${E(s[2])}</kbd><small>${E(s[3])}</small></li>`).join('')}<li>${sIco('mark')}<b>${E(PAS()[0])}</b><kbd>${TR('PASSIVE', 'PASIF')}</kbd></li></ul>
    <div class="row vyrow"><button data-a="vyprof">${TR('Profile & skills', 'Profil & skill')}</button>${own ? useBtn() : buyBtn()}</div></div></div>`; };

{ const c0 = UI.S.chars; UI.S.chars = function () { let h = c0.apply(this, arguments); VY.ensure(); try { if (!HSHEET.veyra) { HKEY.veyra = null; bakeHero('veyra'); } } catch (e) {}
    const k = h.indexOf('</div><div class="row">'); return k > 0 ? h.slice(0, k) + VY.card() + h.slice(k) : h + VY.card(); }; }

/* ---------- profile ---------- */
UI.S.vyprof = function () { VY.ensure(); const own = VY.owns(), s = SAVE.vys || {}, H0 = HERO.veyra; let st = null; try { st = calcStats('veyra'); } catch (e) {}
  const row = (k, v) => `<div class="vyst"><small>${E(k)}</small><b>${v}</b></div>`;
  let h = `<div class="panel wide vyprof">${hd('crown', 'VEYRA')}<div class="vyhead"><img class="vyart" src="${VY.CARD}" alt="VEYRA"><div>
    <h3>VEYRA <span class="ds4tag vytag">MYTHICAL</span></h3><p class="vyttl">The Crimson Executioner</p>
    <p class="vymeta"><b>${TR('Role', 'Role')}</b> Berserker / Executioner<br><b>${TR('Speciality', 'Spesialisasi')}</b> Burst Damage, Lifesteal, Crowd Control<br><b>${TR('Difficulty', 'Kesulitan')}</b> ${TR('Very hard to master', 'Sangat sulit dikuasai')} ★★★★★</p>
    <p class="vylore">${TR('The Dragon King who opened the Black Gate two hundred years ago and burned the Northern Village. A chain of light sealed him inside, and its darkened links still wrap his body: they are not his. In the arena he fights the way he did then, with blood, chains and no mercy. His story: Act Three, The Promise at the Black Gate.', 'Raja Naga yang membuka Gerbang Hitam dua ratus tahun lalu dan membakar Desa Utara. Rantai Cahaya menyegelnya di dalam, dan mata rantai yang kini menghitam masih melilit tubuhnya: rantai itu bukan miliknya. Di arena ia bertarung seperti dulu, dengan darah, rantai, dan tanpa ampun. Kisahnya: Babak Ketiga, Janji di Gerbang Hitam.')}</p>
    <div class="row">${own ? useBtn() : buyBtn()}</div></div></div>`;
  if (st) h += `<div class="vystats">${row('HP', fmt(st.maxHp))}${row('MP', fmt(st.maxMp))}${row(TR('Attack', 'Serangan'), fmt(st.atk))}${row(TR('Critical', 'Kritikal'), Math.round(st.crit * 100) + '%')}${row(TR('Speed', 'Kecepatan'), H0.spd.toFixed(1))}${row(TR('Defense', 'Pertahanan'), fmt(st.def))}</div>`;
  h += `<h3 class="vyh">${TR('Skills', 'Skill')}</h3><ul class="vylist">${SK().map(s => `<li>${sIco(s[0])}<div><b>${E(s[1])}</b> <kbd>${E(s[2])}</kbd> <em>${E(s[3])}</em><p>${E(s[4])}</p></div></li>`).join('')}
    <li>${sIco('mark')}<div><b>${E(PAS()[0])}</b> <kbd>${TR('PASSIVE', 'PASIF')}</kbd><p>${E(PAS()[1])}</p></div></li></ul>`;
  h += `<h3 class="vyh">${TR('Combos', 'Kombo')}</h3><ul class="vylist vycombo">${COMBO().map(c => `<li><div><b>${E(c[0])}</b> <kbd>${E(c[1])}</kbd><p>${E(c[2])}</p></div></li>`).join('')}</ul>`;
  h += `<h3 class="vyh">${TR('Balance', 'Keseimbangan')}</h3><p class="hint vybal">${TR('Every skill has a cooldown and MP cost. The ultimate locks for 30 s after use and leaves Veyra exhausted (slower, weaker, no MP regeneration). Bosses resist pulls and stuns: the chain only interrupts a boss mid-attack, once every 15 s. In PvP his hits are scaled down, the chain can be dodged or blocked, a chained player cannot be chained again for 2 s, and the arena keeps its damage cap per hit.', 'Setiap skill punya cooldown dan biaya MP. Ultimate terkunci 30 dtk setelah dipakai dan membuat Veyra kelelahan (lebih lambat, lebih lemah, MP tidak pulih). Boss tahan tarikan dan stun: rantai hanya menggagalkan serangan boss, sekali tiap 15 dtk. Di PvP damage-nya diturunkan, rantai bisa dihindari atau ditahan, pemain yang terkena rantai kebal rantai 2 dtk, dan arena tetap memakai batas damage per serangan.')}</p>`;
  if (own) h += `<h3 class="vyh">${TR('Record', 'Catatan')}</h3><div class="vystats">${row(TR('Enemies defeated', 'Musuh dikalahkan'), fmt(s.kills))}${row('Blood Burst', fmt(s.bursts))}${row('Kingdom of Blood', fmt(s.kings))}${row(TR('Crimson Executions', 'Eksekusi Merah'), fmt(s.execs))}</div>`;
  return h + `<div class="row end"><button data-a="back">${t('back')}</button></div></div>`; };

/* ---------- shop: a row under the heroes ---------- */
if (UI.S.wshop) { const w0 = UI.S.wshop; UI.S.wshop = function () { let h = w0.apply(this, arguments); const own = VY.owns();
    const row = `<li class="wr vyrowshop"><span class="ic"><img src="${VY.FACE}" alt=""></span><div class="tx"><b>VEYRA <span class="ds4tag vytag">MYTHICAL</span></b><small>${TR('The Crimson Executioner. Every mode except the story chapters. Yours for good once bought.', 'The Crimson Executioner. Semua mode kecuali bab cerita. Setelah dibeli, tersimpan permanen di akunmu.')}</small></div><div class="acts">${own ? `<span class="tag">${TR('Owned', 'Dimiliki')}</span>${VY.picked() ? `<button data-a="vypick:0">${TR('In use ✓', 'Dipakai ✓')}</button>` : `<button data-a="vypick:1">${TR('Use', 'Pakai')}</button>`}` : `<button class="pri" data-a="vybuy" ${(SAVE.gold | 0) < PRICE ? 'disabled' : ''}>${ic('coin')}${fmt(PRICE)}</button>`}</div></li>`;
    const g = h.indexOf('ds4row'); if (g >= 0) { const e = h.indexOf('</li>', g); if (e > 0) return h.slice(0, e + 5) + row + h.slice(e + 5); }
    const k = h.indexOf('<ul class="items wl">'); return k >= 0 ? h.slice(0, k + 21) + row + h.slice(k + 21) : h; }; }

/* ---------- equipment screens: Veyra gets his own loadout once owned ---------- */
const whoBtn = (h, act, cur) => { if (!VY.owns()) return h; const b = `<button class="seg ${cur === 'veyra' ? 'on' : ''}" data-a="${act}:veyra">VEYRA</button>`;
  const re = new RegExp('(<button class="seg[^"]*" data-a="' + act + ':(?:geral|sya)"[^>]*>(?:GERAL|SYA)</button>)(?![\\s\\S]*data-a="' + act + ':(?:geral|sya)")'); return re.test(h) ? h.replace(re, m => m + b) : h; };
if (UI.S.inv) { const i0 = UI.S.inv; UI.S.inv = function () { VY.ensure(); return whoBtn(i0.apply(this, arguments), 'who', this.who); }; }
if (UI.S.wbag) { const b0 = UI.S.wbag; UI.S.wbag = function () { VY.ensure(); return whoBtn(b0.apply(this, arguments), 'wwho', W.MWU && MWU.ui ? MWU.ui.who : ''); }; }

/* ---------- co-op and duel rooms: play as Veyra (one per match, the host wins a tie) ---------- */
for (const n of ['room', 'pvproom']) if (UI.S[n]) { const r0 = UI.S[n]; UI.S[n] = function () { let h = String(r0.apply(this, arguments)); try { if (!NET.on || !VY.owns()) return h; const me = VY.picked();
      const line = `<div class="row vyroom"><span class="lb">VEYRA</span><button class="seg ${me ? 'on' : ''}" data-a="vyroom:1">${TR('Play as Veyra', 'Main sebagai Veyra')}</button><button class="seg ${me ? '' : 'on'}" data-a="vyroom:0">${(HERO[SAVE.char] || HERO.sam).name}</button><span class="hint">${TR('One Veyra per match; if both choose him, the host plays him. Story chapters always use SAM and SYA.', 'Satu Veyra per pertandingan; kalau keduanya memilih, host yang memakai. Bab cerita selalu memakai SAM dan SYA.')}</span></div>`;
      const k = h.lastIndexOf('<div class="row end">'); return k > 0 ? h.slice(0, k) + line + h.slice(k) : h + line; } catch (e) { return h; } }; }

/* ---------- leaderboard: Veyra's face on rows that fight as him ---------- */
if (UI.S.board) { const b0 = UI.S.board; UI.S.board = function () { let h = String(b0.apply(this, arguments)); try { const R = BOARD && BOARD.rows; if (!R || !R.some(r => r && r.ch === 'veyra')) return h;
      let i = 0; h = h.replace(/(<img class="sb-port" src=")([^"]*)(")/g, (m, a, s, b) => { const r = R[i++]; return r && r.ch === 'veyra' ? a + VY.FACE + b : m; }); } catch (e) {} return h; }; }

console.log('[VEYRA] screens ready · price ' + PRICE + ' gold');
})();
