/* =====================================================================
   DRAGON-SLAYER | MEGA7 CATALOGUE (shared)
   One source of truth for the game client and the Cloud Functions:
   item ids, rarities, gacha pools and odds, diamond prices, top-up packs,
   premium bundles and the 7-day Claim Bay rewards.
   The server reads THIS file to decide every result and every price, and
   the game shows the same numbers, so what the player sees is what runs.
   Change a number here, then deploy BOTH the game and the functions.
   ===================================================================== */
(function (root, factory) {
  var C = factory();
  if (typeof module === 'object' && module.exports) module.exports = C; else root.M7CAT = C;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var RAR = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
  var RAR_ID = ['Biasa', 'Langka', 'Epik', 'Legendaris', 'Mitis'];
  var RCOL = ['#b9bcc6', '#4fb2ff', '#c47cff', '#ffb43c', '#ff4f7a'];
  /* how strong an item is next to farmed gear of the same level (1.00 = gear of your region) */
  var RMUL = [0.80, 0.92, 1.02, 1.12, 1.25];
  var CLS = {
    mythic: { n: ['Mythic', 'Mitis'], m: 1.25 },
    overpower: { n: ['Overpower', 'Overpower'], m: 1.35 },
    ancient: { n: ['Ancient Dragon', 'Naga Purba'], m: 1.28 },
    godslayer: { n: ['God Slayer', 'Pembantai Dewa'], m: 1.32 },
    eternal: { n: ['Eternal Weapon', 'Senjata Abadi'], m: 1.30 },
    premium: { n: ['Premium', 'Premium'], m: 1.16 }
  };
  /* duplicates of gear become Dragon Shards, never a lost pull */
  var SHARD = [2, 5, 15, 40, 120];

  var items = {};
  function add(id, cat, r, o) { o.id = id; o.cat = cat; o.r = r; o.src = o.src || []; items[id] = o; return o; }

  /* ---------- swords (base design + palette from the game's premium art) ---------- */
  var S = [
    ['m7_sw_c1', 0, 'inferno', 'ash', 'Ember Shortblade', 'Pedang Pendek Bara', { crit: .02 }],
    ['m7_sw_c2', 0, 'frost', 'ash', 'Frostbite Sickle', 'Sabit Gigitan Beku', { slow: .08 }],
    ['m7_sw_c3', 0, 'thunder', 'ash', 'Sparkcut Sword', 'Pedang Percik Petir', { chain: .05 }],
    ['m7_sw_r1', 1, 'inferno', 'crimson', 'Bloodmoon Blade', 'Pedang Bulan Darah', { burn: .15, crit: .03 }],
    ['m7_sw_r2', 1, 'frost', 'azure', 'Tidecaller Reaper', 'Sabit Pemanggil Pasang', { slow: .18, ls: .015 }],
    ['m7_sw_r3', 1, 'thunder', 'emerald', 'Verdant Edge', 'Bilah Hijau Rimba', { psn: .18, crit: .03 }],
    ['m7_sw_r4', 1, 'void', 'violet', 'Nightshade Cleaver', 'Golok Bayang Malam', { ls: .02, crit: .03 }],
    ['m7_sw_e1', 2, 'inferno', 'gold', 'Sunforged Fang', 'Taring Tempaan Surya', { burn: .3, crit: .05, boss: .06 }],
    ['m7_sw_e2', 2, 'frost', 'frost', 'Glacial Harvester', 'Penuai Gletser', { slow: .35, ls: .03, crit: .04 }],
    ['m7_sw_e3', 2, 'thunder', '', 'Stormbreaker', 'Pemecah Badai', { chain: .22, crit: .06 }],
    ['m7_sw_e4', 2, 'slayer', 'rose', 'Rosethorn Slayer', 'Pembantai Duri Mawar', { boss: .15, crit: .05 }],
    ['m7_sw_l1', 3, 'slayer', 'crimson', 'Crimson Dragonslayer', 'Pembantai Naga Merah', { boss: .3, crit: .08, burn: .25 }],
    ['m7_sw_l2', 3, 'void', '', 'Abyssal Ravager', 'Perusak Jurang', { ls: .05, crit: .08, boss: .12 }],
    ['m7_sw_l3', 3, 'inferno', '', 'Hellfire Executioner', 'Algojo Api Neraka', { burn: .5, crit: .1, boss: .1 }]
  ];
  S.forEach(function (a) { add(a[0], 'sword', a[1], { base: a[2], pal: a[3], n: [a[4], a[5]], sec: a[6], src: ['std'] }); });

  var A = [
    ['m7_ar_c1', 0, 'royal', 'ash', 'Ashen Mail', 'Zirah Abu', { mp: 10 }],
    ['m7_ar_c2', 0, 'shadow', 'ash', 'Dusk Leather', 'Zirah Kulit Senja', { crit: .02 }],
    ['m7_ar_c3', 0, 'dscale', 'ash', 'Scale Vest', 'Rompi Sisik', { boss: .03 }],
    ['m7_ar_r1', 1, 'royal', 'crimson', 'Bloodguard Plate', 'Pelat Penjaga Darah', { ls: .01 }],
    ['m7_ar_r2', 1, 'celest', 'azure', 'Tidewarden Mail', 'Zirah Penjaga Pasang', { mp: 20 }],
    ['m7_ar_r3', 1, 'dscale', 'emerald', 'Verdant Scale', 'Sisik Hijau Rimba', { boss: .05 }],
    ['m7_ar_r4', 1, 'shadow', 'violet', 'Nightshade Garb', 'Busana Bayang Malam', { crit: .04 }],
    ['m7_ar_e1', 2, 'royal', 'gold', 'Sunforged Cuirass', 'Zirah Dada Tempaan Surya', { holy: .02, mp: 25 }],
    ['m7_ar_e2', 2, 'celest', 'frost', 'Glacier Bastion', 'Benteng Gletser', { slow: .12, mp: 20 }],
    ['m7_ar_e3', 2, 'infernal', '', 'Magma Warplate', 'Pelat Perang Magma', { burn: .2, boss: .06 }],
    ['m7_ar_e4', 2, 'dscale', 'rose', 'Rosethorn Regalia', 'Busana Agung Duri Mawar', { crit: .05, ls: .015 }],
    ['m7_ar_l1', 3, 'dscale', 'crimson', 'Crimson Dragonscale', 'Sisik Naga Merah', { boss: .12, burn: .2 }],
    ['m7_ar_l2', 3, 'shadow', '', 'Shadow Sovereign', 'Penguasa Bayangan', { crit: .08, ls: .03 }],
    ['m7_ar_l3', 3, 'celest', '', 'Seraphic Aegis', 'Perisai Serafim', { holy: .04, mp: 40 }]
  ];
  A.forEach(function (a) { add(a[0], 'armor', a[1], { base: a[2], pal: a[3], n: [a[4], a[5]], sec: a[6], src: ['std'] }); });

  var Hm = [
    ['m7_hm_c1', 0, 'knight', 'ash', 'Ashen Helm', 'Helm Abu', {}],
    ['m7_hm_r1', 1, 'knight', 'crimson', 'Bloodguard Helm', 'Helm Penjaga Darah', { crit: .02 }],
    ['m7_hm_r2', 1, 'shadowh', 'emerald', 'Verdant Cowl', 'Tudung Hijau Rimba', { psn: .1 }],
    ['m7_hm_r3', 1, 'celesth', 'azure', 'Tide Circlet', 'Lingkar Pasang', { mp: 15 }],
    ['m7_hm_e1', 2, 'dcrown', 'gold', 'Sunforged Crown', 'Mahkota Tempaan Surya', { boss: .08, crit: .03 }],
    ['m7_hm_e2', 2, 'celesth', 'frost', 'Frost Halo', 'Lingkar Cahaya Beku', { holy: .015, mp: 25 }],
    ['m7_hm_e3', 2, 'knight', 'rose', 'Rose Visage', 'Wajah Mawar', { crit: .05 }],
    ['m7_hm_l1', 3, 'dcrown', '', 'Dragon King Crown', 'Mahkota Raja Naga', { boss: .15, crit: .05 }],
    ['m7_hm_l2', 3, 'shadowh', '', 'Shadow Lord Helm', 'Helm Raja Bayangan', { crit: .08, ls: .02 }]
  ];
  Hm.forEach(function (a) { add(a[0], 'helm', a[1], { base: a[2], pal: a[3], n: [a[4], a[5]], sec: a[6], src: ['std'] }); });

  var P = [
    ['m7_pt_r1', 1, 'bdragon', 'ash', 'Ember Whelp', 'Anak Naga Bara'],
    ['m7_pt_r2', 1, 'swolf', 'emerald', 'Moss Wolf', 'Serigala Lumut'],
    ['m7_pt_e1', 2, 'phoenix', 'azure', 'Azure Phoenix', 'Phoenix Biru'],
    ['m7_pt_e2', 2, 'fdragon', 'crimson', 'Crimson Drake', 'Naga Merah Kecil'],
    ['m7_pt_l1', 3, 'tdragon', 'violet', 'Storm Wyrm', 'Naga Badai'],
    ['m7_pt_l2', 3, 'phoenix', 'gold', 'Golden Phoenix', 'Phoenix Emas']
  ];
  P.forEach(function (a) { add(a[0], 'pet', a[1], { base: a[2], pal: a[3], n: [a[4], a[5]], sec: {}, src: ['std'] }); });

  /* accessories: drawn by the game from a gem/ring shape and a colour */
  var C = [
    ['m7_ac_c1', 0, 'ring', '#c8915a', 'Copper Charm', 'Jimat Tembaga', { crit: .02 }],
    ['m7_ac_c2', 0, 'ring', '#a9b2bf', 'Traveler Ring', 'Cincin Pengembara', { gold: .05 }],
    ['m7_ac_r1', 1, 'ring', '#ff4a5a', 'Ruby Signet', 'Cincin Rubi', { burn: .1, crit: .02 }],
    ['m7_ac_r2', 1, 'amulet', '#4aa8ff', 'Sapphire Pendant', 'Liontin Safir', { slow: .1, mp: 20 }],
    ['m7_ac_r3', 1, 'fang', '#f0e6c8', 'Wolf Tooth Necklace', 'Kalung Taring Serigala', { crit: .04 }],
    ['m7_ac_e1', 2, 'eye', '#ff9a2a', 'Dragon Eye Amulet', 'Jimat Mata Naga', { crit: .06, boss: .08 }],
    ['m7_ac_e2', 2, 'ring', '#c8102e', 'Bloodstone Ring', 'Cincin Batu Darah', { ls: .03 }],
    ['m7_ac_e3', 2, 'sigil', '#ffe04a', 'Storm Sigil', 'Segel Badai', { chain: .12, crit: .03 }],
    ['m7_ac_l1', 3, 'heart', '#ff3a5a', 'Heart of the Wyrm', 'Jantung Wyrm', { boss: .15, ls: .02 }],
    ['m7_ac_l2', 3, 'crown', '#ffd34a', 'Jewel of Ages', 'Permata Zaman', { crit: .08, exp: .1 }]
  ];
  C.forEach(function (a) { add(a[0], 'acc', a[1], { shape: a[2], col: a[3], n: [a[4], a[5]], sec: a[6], src: ['std'] }); });

  /* costumes: change how your hero looks; a small bonus while worn */
  var K = [
    ['m7_cs_r1', 1, 'royal', 'emerald', 'Wanderer Garb', 'Busana Pengembara', { hpP: .02 }],
    ['m7_cs_e1', 2, 'shadow', 'frost', 'Moonlit Duelist', 'Duelis Cahaya Bulan', { atkP: .02, crit: .02 }],
    ['m7_cs_e2', 2, 'infernal', 'gold', 'Inferno Knight', 'Ksatria Inferno', { atkP: .03 }],
    ['m7_cs_l1', 3, 'royal', '', 'Crimson Emperor', 'Kaisar Merah', { atkP: .03, hpP: .03 }]
  ];
  K.forEach(function (a) { add(a[0], 'costume', a[1], { base: a[2], pal: a[3], n: [a[4], a[5]], sec: a[6], src: ['std'] }); });

  /* effects: hit = attack effect, aura = character light */
  var F = [
    ['m7_fx_r1', 1, 'hit', 'fire', 'Ember Sparks', 'Percikan Bara', { burn: .05 }],
    ['m7_fx_e1', 2, 'hit', 'ice', 'Frost Shatter', 'Pecahan Es', { slow: .08 }],
    ['m7_fx_e2', 2, 'hit', 'gold', 'Thunder Arc', 'Busur Petir', { chain: .06 }],
    ['m7_fx_l1', 3, 'hit', 'dark', 'Void Rift', 'Celah Hampa', { ls: .02, dmgP: .03 }],
    ['m7_au_r1', 1, 'aura', 'blue', 'Wisp Aura', 'Aura Kunang', { mp: 10 }],
    ['m7_au_e1', 2, 'aura', 'ice', 'Frost Aura', 'Aura Beku', { defP: .02 }],
    ['m7_au_l1', 3, 'aura', 'fire', 'Infernal Aura', 'Aura Neraka', { atkP: .02, burn: .05 }]
  ];
  F.forEach(function (a) { add(a[0], 'effect', a[1], { sub: a[2], fx: a[3], n: [a[4], a[5]], sec: a[6], src: ['std'] }); });

  /* consumables: stack, never become shards */
  var I = [
    ['m7_it_gold1', 0, 'gold', 1500, 'Gold Pouch', 'Kantong Gold'],
    ['m7_it_pot', 0, 'potion', 3, 'Potion Bundle', 'Paket Ramuan'],
    ['m7_it_mat', 0, 'mat', 6, 'Material Crate', 'Peti Material'],
    ['m7_it_gold2', 1, 'gold', 6000, 'Gold Chest', 'Peti Gold'],
    ['m7_it_book', 1, 'book', 1, 'Skill Book', 'Buku Skill'],
    ['m7_it_might', 1, 'might', 1, 'Elixir of Might', 'Eliksir Kekuatan'],
    ['m7_it_hunt', 1, 'hunt', 1, "Hunter's Incense", 'Dupa Pemburu'],
    ['m7_it_book3', 2, 'book', 3, 'Tome of Mastery', 'Kitab Penguasaan'],
    ['m7_it_tix', 2, 'tix', 1, 'Summon Ticket', 'Tiket Gacha'],
    ['m7_it_mtix', 3, 'mtix', 1, 'Mythic Summon Ticket', 'Tiket Gacha Mitis']
  ];
  I.forEach(function (a) { add(a[0], 'item', a[1], { kind: a[2], amt: a[3], n: [a[4], a[5]], sec: {}, src: a[2] === 'tix' || a[2] === 'mtix' ? ['daily'] : ['std'] }); });

  /* ---------- MYTHIC: only from the Mythic Gacha ---------- */
  var MY = [
    ['m7_my_eternal', 'sword', 'eternal', { base: 'slayer', pal: 'gold' }, 'Eternal Dragon Sword', 'Pedang Naga Abadi', { boss: .4, crit: .12, burn: .4, ls: .04 }, 'A blade that never dulls. Every swing carries the dragon\'s first flame.', 'Bilah yang tak pernah tumpul. Setiap tebasan membawa api pertama sang naga.'],
    ['m7_my_godslayer', 'sword', 'godslayer', { base: 'void', pal: 'gold' }, 'God Slayer Blade', 'Pedang Pembantai Dewa', { boss: .55, crit: .1, chain: .2 }, 'Forged to wound what should not bleed. Bosses fall faster.', 'Ditempa untuk melukai yang tak seharusnya berdarah. Bos tumbang lebih cepat.'],
    ['m7_my_ragnarok', 'sword', 'overpower', { base: 'thunder', pal: 'crimson' }, 'Ragnarok Overblade', 'Pedang Agung Ragnarok', { crit: .14, chain: .3, boss: .25 }, 'Raw overwhelming power. In duels it is held to the same rules as every blade.', 'Kekuatan yang meluap. Di duel tetap tunduk pada aturan yang sama dengan pedang lain.'],
    ['m7_my_ancsword', 'sword', 'ancient', { base: 'frost', pal: 'gold', set: 'anc' }, 'Ancient Dragon Fang', 'Taring Naga Purba', { boss: .3, crit: .08, slow: .3 }, 'Part of the Ancient Dragon Set.', 'Bagian dari Set Naga Purba.'],
    ['m7_my_abyssal', 'armor', 'mythic', { base: 'infernal', pal: 'violet' }, 'Abyssal Emperor Armor', 'Zirah Kaisar Jurang', { ls: .04, boss: .12, crit: .05 }, 'Worn by the emperor who ruled the abyss.', 'Dikenakan kaisar yang menguasai jurang.'],
    ['m7_my_ancarmor', 'armor', 'ancient', { base: 'dscale', pal: 'gold', set: 'anc' }, 'Ancient Dragon Plate', 'Pelat Naga Purba', { boss: .15, holy: .03 }, 'Part of the Ancient Dragon Set.', 'Bagian dari Set Naga Purba.'],
    ['m7_my_voidking', 'helm', 'mythic', { base: 'shadowh', pal: 'violet' }, 'Void King Helmet', 'Helm Raja Hampa', { crit: .1, ls: .03 }, 'The crown of a king who ruled nothing and feared nothing.', 'Mahkota raja yang tak memerintah apa pun dan tak takut apa pun.'],
    ['m7_my_anchelm', 'helm', 'ancient', { base: 'dcrown', pal: 'crimson', set: 'anc' }, 'Ancient Dragon Helm', 'Helm Naga Purba', { boss: .12, crit: .05 }, 'Part of the Ancient Dragon Set.', 'Bagian dari Set Naga Purba.'],
    ['m7_my_wings', 'acc', 'ancient', { shape: 'wings', col: '#bfe6ff', wings: 1 }, 'Celestial Dragon Wings', 'Sayap Naga Surgawi', { crit: .06, boss: .15, ls: .02 }, 'Wings of light that open behind your hero.', 'Sayap cahaya yang terbentang di belakang karaktermu.'],
    ['m7_my_hatch', 'pet', 'ancient', { base: 'bdragon', pal: 'gold' }, 'Eternal Dragon Hatchling', 'Bayi Naga Abadi', {}, 'Hatched from the last egg of the eternal dragon.', 'Menetas dari telur terakhir sang naga abadi.'],
    ['m7_my_emperor', 'costume', 'mythic', { base: 'dscale', pal: 'violet' }, 'Dragon Emperor Costume', 'Kostum Kaisar Naga', { atkP: .05, hpP: .05 }, 'Ceremonial armor of the dragon emperors.', 'Zirah upacara para kaisar naga.'],
    ['m7_my_starfall', 'effect', 'mythic', { sub: 'hit', fx: 'star' }, 'Starfall Strike', 'Serangan Hujan Bintang', { crit: .05, cdm: .2 }, 'Stars rain on every critical hit.', 'Bintang berjatuhan di setiap serangan kritikal.'],
    ['m7_my_divine', 'effect', 'mythic', { sub: 'aura', fx: 'gold' }, 'Divine Radiance', 'Cahaya Ilahi', { atkP: .03, defP: .03 }, 'A halo of gold light around your hero.', 'Lingkar cahaya emas di sekitar karaktermu.']
  ];
  MY.forEach(function (a) { var o = { cls: a[2], n: [a[4], a[5]], sec: a[6], d: [a[7], a[8]], src: ['myth'] }; for (var k in a[3]) o[k] = a[3][k]; add(a[0], a[1], 4, o); });

  /* ---------- PREMIUM: diamond shop and real-money bundles (never Mythic) ---------- */
  var PR = [
    ['m7_pr_dlord', 'sword', { base: 'void', pal: 'crimson' }, 'Dragonlord Greatsword', 'Pedang Agung Raja Naga', { boss: .35, crit: .1, burn: .35 }],
    ['m7_pr_dlplate', 'armor', { base: 'infernal', pal: 'crimson' }, 'Dragonlord Plate', 'Pelat Raja Naga', { boss: .12, ls: .02 }],
    ['m7_pr_dlcrown', 'helm', { base: 'dcrown', pal: 'rose' }, 'Dragonlord Crown', 'Mahkota Raja Naga Agung', { boss: .1, crit: .06 }],
    ['m7_pr_sigil', 'acc', { shape: 'sigil', col: '#ff5a2a' }, 'Dragonlord Sigil', 'Segel Raja Naga', { boss: .12, ult: .15, crit: .04 }],
    ['m7_pr_dfire', 'effect', { sub: 'hit', fx: 'fire' }, 'Dragonfire Slash', 'Tebasan Api Naga', { burn: .12, boss: .05 }],
    ['m7_pr_daura', 'effect', { sub: 'aura', fx: 'crimson' }, 'Dragonlord Aura', 'Aura Raja Naga', { atkP: .03 }],
    ['m7_pr_sw1', 'sword', { base: 'thunder', pal: 'frost' }, 'Starforged Katana', 'Katana Tempaan Bintang', { crit: .12, chain: .18 }],
    ['m7_pr_sw2', 'sword', { base: 'frost', pal: 'violet' }, 'Phantom Twinblade', 'Pedang Kembar Hantu', { crit: .14, psn: .3 }],
    ['m7_pr_ar1', 'armor', { base: 'celest', pal: 'gold' }, 'Celestial Guardian Plate', 'Pelat Penjaga Surgawi', { holy: .04, mp: 40 }],
    ['m7_pr_hm1', 'helm', { base: 'shadowh', pal: 'ash' }, 'Phantom Mask', 'Topeng Hantu', { crit: .08 }],
    ['m7_pr_ac1', 'acc', { shape: 'eye', col: '#b46aff' }, 'Phantom Earring', 'Anting Hantu', { crit: .07, psn: .12 }],
    ['m7_pr_cs2', 'costume', { base: 'shadow', pal: 'crimson' }, 'Shadow Assassin Suit', 'Busana Assassin Bayangan', { atkP: .03, crit: .03 }],
    ['m7_pr_pet1', 'pet', { base: 'fdragon', pal: 'frost' }, 'Frost Wyvern', 'Wyvern Beku', {}],
    ['m7_pr_pet2', 'pet', { base: 'tdragon', pal: 'gold' }, 'Celestial Drake', 'Naga Surgawi', {}],
    ['m7_pr_winter', 'sword', { base: 'slayer', pal: 'frost' }, 'Winterfang Blade', 'Pedang Taring Musim Dingin', { slow: .35, crit: .1 }],
    ['m7_pr_winterar', 'armor', { base: 'royal', pal: 'frost' }, 'Frostking Mail', 'Zirah Raja Beku', { slow: .15, mp: 30 }],
    ['m7_pr_cs1', 'costume', { base: 'celest', pal: 'rose' }, 'Winter Solstice Robe', 'Jubah Titik Balik Musim Dingin', { hpP: .04, atkP: .02 }]
  ];
  PR.forEach(function (a) { var o = { cls: 'premium', n: [a[3], a[4]], sec: a[5], src: ['shop'] }; for (var k in a[2]) o[k] = a[2][k]; add(a[0], a[1], 3, o); });

  /* ---------- diamond shop ---------- */
  var LIMIT = '2027-01-10T23:59:59+07:00';
  var shop = [
    ['weapon', 'm7_pr_sw1', 880], ['weapon', 'm7_sw_l1', 1280], ['weapon', 'm7_sw_e2', 420], ['weapon', 'm7_sw_r2', 160],
    ['armor', 'm7_pr_ar1', 980], ['armor', 'm7_ar_l3', 1280], ['armor', 'm7_ar_e1', 420], ['armor', 'm7_ar_r1', 160],
    ['helmet', 'm7_pr_hm1', 520], ['helmet', 'm7_hm_l2', 880], ['helmet', 'm7_hm_e2', 320], ['helmet', 'm7_hm_r3', 120],
    ['pet', 'm7_pr_pet1', 780, LIMIT], ['pet', 'm7_pt_l2', 1180], ['pet', 'm7_pt_e2', 520], ['pet', 'm7_pt_r1', 220],
    ['costume', 'm7_cs_l1', 980], ['costume', 'm7_cs_e1', 480], ['costume', 'm7_cs_e2', 480], ['costume', 'm7_cs_r1', 180],
    ['accessory', 'm7_ac_l2', 880], ['accessory', 'm7_ac_e1', 380], ['accessory', 'm7_ac_r3', 140], ['accessory', 'm7_ac_c2', 60],
    ['effects', 'm7_fx_l1', 680], ['effects', 'm7_au_l1', 680], ['effects', 'm7_fx_e1', 320], ['effects', 'm7_au_e1', 320],
    ['limited', 'm7_pr_winter', 1080, LIMIT], ['limited', 'm7_pr_cs1', 780, LIMIT]
  ].map(function (a) { return { cat: a[0], id: a[1], dia: a[2], until: a[3] || null }; });
  /* shard exchange: what duplicates buy */
  var shards = [['m7_sw_l2', 300], ['m7_ar_l2', 300], ['m7_hm_l1', 260], ['m7_ac_l1', 260], ['m7_pt_l1', 320], ['m7_sw_e3', 90], ['m7_ar_e3', 90], ['m7_fx_e2', 80], ['m7_it_book3', 60], ['m7_it_tix', 25]]
    .map(function (a) { return { id: a[0], shard: a[1] }; });

  /* ---------- top-up packs (real money, QRIS) ---------- */
  var packs = [
    { id: 'p60', dia: 60, bonus: 0, rp: 5000 },
    { id: 'p125', dia: 120, bonus: 5, rp: 10000 },
    { id: 'p260', dia: 240, bonus: 20, rp: 20000 },
    { id: 'p680', dia: 600, bonus: 80, rp: 50000, tag: 'best' },
    { id: 'p1400', dia: 1200, bonus: 200, rp: 100000 },
    { id: 'p2900', dia: 2400, bonus: 500, rp: 200000 }
  ];
  /* ---------- premium bundles (real money, QRIS, once per account) ---------- */
  var bundles = [
    { id: 'b_dlord', rp: 50000, dia: 500, items: ['m7_pr_dlord', 'm7_pr_dlplate', 'm7_pr_dlcrown', 'm7_pr_dfire', 'm7_pr_sigil', 'm7_pr_daura'], n: ['Dragonlord Premium Bundle', 'Paket Premium Raja Naga'], tag: 'hot', until: null },
    { id: 'b_start', rp: 15000, dia: 150, items: ['m7_sw_e1', 'm7_hm_e1', 'm7_it_book3'], n: ['Hunter Starter Pack', 'Paket Pemula Pemburu'], until: null },
    { id: 'b_shadow', rp: 30000, dia: 250, items: ['m7_pr_sw2', 'm7_pr_cs2', 'm7_pr_ac1', 'm7_pr_hm1'], n: ['Shadow Assassin Bundle', 'Paket Assassin Bayangan'], until: null },
    { id: 'b_celest', rp: 75000, dia: 800, items: ['m7_pr_ar1', 'm7_pr_pet2', 'm7_hm_l1', 'm7_au_l1'], n: ['Celestial Guardian Bundle', 'Paket Penjaga Surgawi'], until: null },
    { id: 'b_winter', rp: 25000, dia: 200, items: ['m7_pr_winter', 'm7_pr_winterar', 'm7_pr_cs1', 'm7_pr_pet1'], n: ['Winter Solstice Bundle', 'Paket Titik Balik Musim Dingin'], tag: 'limited', until: LIMIT }
  ];

  /* ---------- gacha banners ---------- */
  var banners = {
    std: { n: ['Dragon Summon', 'Gacha Naga'], cost: { 1: 20, 10: 180 }, tix: 'tix',
      odds: [0.60, 0.28, 0.095, 0.025, 0], hardPity: 50, tenMin: 2,
      pool: function (it) { return it.src.indexOf('std') >= 0 && it.r <= 3; } },
    myth: { n: ['Mythic Summon', 'Gacha Mitis'], cost: { 1: 60, 10: 540 }, tix: 'mtix',
      odds: [0, 0, 0.78, 0.20, 0.02], hardPity: 70, softPity: 55, softStep: 0.05, tenMin: 3,
      pool: function (it) { return (it.r === 4 && it.src.indexOf('myth') >= 0) || (it.src.indexOf('std') >= 0 && (it.r === 2 || it.r === 3)); } }
  };
  function poolOf(b) { var B = banners[b], out = [[], [], [], [], []]; for (var id in items) { var it = items[id]; if (B.pool(it)) out[it.r].push(id); } return out; }

  /* ---------- Claim Bay 7: one claim per server day (WIB), the 8th claim starts week 2 ---------- */
  var daily = [
    { dia: 20, items: ['m7_it_gold1'] },
    { dia: 0, items: ['m7_it_pot', 'm7_it_tix'] },
    { dia: 30, items: ['m7_it_mat'] },
    { dia: 0, items: ['m7_it_book', 'm7_it_might'] },
    { dia: 50, items: ['m7_it_gold2'] },
    { dia: 0, items: ['m7_it_tix', 'm7_it_tix', 'm7_it_book3'] },
    { dia: 100, items: ['m7_it_mtix', 'm7_ac_e1'] }
  ];

  /* ---------- stats: grow with the hero's level, like the game's premium items ---------- */
  function bAtk(L) { L = Math.max(1, L | 0); return L < 40 ? 8 + 2.1 * L : 91 * Math.pow(1.01354, L - 40); }
  function bDef(L) { L = Math.max(1, L | 0); return L < 40 ? 4 + 1.6 * L : 67 * Math.pow(1.01162, L - 40); }
  function bHp(L) { L = Math.max(1, L | 0); return L < 40 ? 20 + 2.75 * L : 130 * Math.pow(1.01538, L - 40); }
  function mulOf(it) { return it.cls && CLS[it.cls] ? CLS[it.cls].m : RMUL[it.r]; }
  function baseStats(it, L) { var m = mulOf(it), o = {};
    if (it.cat === 'sword') o.atk = Math.round(bAtk(L) * m);
    else if (it.cat === 'armor') { o.def = Math.round(bDef(L) * m); o.hp = Math.round(bHp(L) * .55 * m); }
    else if (it.cat === 'helm') { o.def = Math.round(bDef(L) * .38 * m); o.hp = Math.round(bHp(L) * .25 * m); }
    else if (it.cat === 'acc') { o.atk = Math.round(bAtk(L) * .16 * m); o.hp = Math.round(bHp(L) * .18 * m); }
    return o; }
  var PETB = [0.02, 0.04, 0.07, 0.10, 0.14];
  var SETS = { anc: { n: ['Ancient Dragon Set', 'Set Naga Purba'], ids: ['m7_my_ancsword', 'm7_my_ancarmor', 'm7_my_anchelm'], b2: { atkP: .05 }, b3: { atkP: .10, hpP: .10, boss: .15 } } };

  function wibDay(ms) { return new Date(ms + 7 * 3600e3).toISOString().slice(0, 10); }

  return { v: 7, RAR: RAR, RAR_ID: RAR_ID, RCOL: RCOL, RMUL: RMUL, CLS: CLS, SHARD: SHARD, items: items, shop: shop, shards: shards, packs: packs, bundles: bundles,
    banners: banners, poolOf: poolOf, daily: daily, baseStats: baseStats, bAtk: bAtk, bDef: bDef, bHp: bHp, PETB: PETB, SETS: SETS, wibDay: wibDay, LIMIT: LIMIT };
});

/* =====================================================================
   DRAGON-SLAYER | MEGA7 ECONOMY RULES (shared, pure functions)
   Used by the Cloud Functions to change a wallet. Nothing here touches the
   network or the clock by itself: the caller passes `now` and `rng`, so the
   same code is unit-tested and can never be fed a time by the client.
   ===================================================================== */
(function (root, factory) {
  var L = factory();
  if (typeof module === 'object' && module.exports) module.exports = L; else root.M7LOGIC = L;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var int = function (v) { v = Math.floor(+v || 0); return v > 0 ? v : 0; };
  var obj = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

  /* a wallet with every field present and every number a safe non-negative integer */
  function norm(w) {
    w = obj(w); var o = {
      dia: int(w.dia), shards: int(w.shards), tix: { std: int(obj(w.tix).std), myth: int(obj(w.tix).myth) },
      inv: {}, bag: {}, pity: { std: int(obj(w.pity).std), myth: int(obj(w.pity).myth) },
      daily: { n: int(obj(w.daily).n), last: String(obj(w.daily).last || '') }, bought: {}, spent: int(w.spent), topup: int(w.topup), lastOp: int(w.lastOp)
    };
    var inv = obj(w.inv), bag = obj(w.bag), b = obj(w.bought), k;
    for (k in inv) if (inv[k]) o.inv[k] = 1;
    for (k in bag) o.bag[k] = int(bag[k]);
    for (k in b) if (b[k]) o.bought[k] = 1;
    return o;
  }

  /* one item into the wallet; gear that is already owned becomes Dragon Shards */
  function grant(w, id, CAT, out, seen) {
    var it = CAT.items[id]; if (!it) return;
    if (it.cat === 'item') {
      var a = int(it.amt) || 1;
      if (it.kind === 'tix') w.tix.std += a; else if (it.kind === 'mtix') w.tix.myth += a; else w.bag[it.kind] = (w.bag[it.kind] || 0) + a;
      out.push({ id: id, r: it.r, stack: a }); return;
    }
    if (w.inv[id] || (seen && seen[id])) { var s = CAT.SHARD[it.r] || 1; w.shards += s; out.push({ id: id, r: it.r, dup: 1, sh: s }); return; }
    w.inv[id] = 1; if (seen) seen[id] = 1; out.push({ id: id, r: it.r, isNew: 1 });
  }

  function pickRarity(B, w, key, rng) {
    if (key === 'myth') {
      var p = w.pity.myth; if (p >= B.hardPity) return 4;
      var r4 = B.odds[4]; if (B.softPity && p >= B.softPity) r4 = Math.min(1, r4 + (p - B.softPity + 1) * B.softStep);
      var u = rng(); if (u < r4) return 4;
      var u2 = (u - r4) / (1 - r4); return u2 < B.odds[3] / (B.odds[3] + B.odds[2]) ? 3 : 2;
    }
    if (w.pity.std >= B.hardPity) return 3;
    var x = rng(), acc = 0; for (var r = 0; r < B.odds.length; r++) { acc += B.odds[r]; if (x < acc && B.odds[r] > 0) return r; }
    return 0;
  }

  /* gacha: rarities first (with pity and the 10x guarantee), then items, then the wallet */
  function pull(w, key, n, useTix, rng, CAT) {
    var B = CAT.banners[key]; if (!B) return { err: 'bad-banner' };
    n = n === 10 ? 10 : n === 1 ? 1 : 0; if (!n) return { err: 'bad-count' };
    var cost = { dia: 0, tix: 0 }, tk = key === 'myth' ? 'myth' : 'std';
    if (useTix && w.tix[tk] >= n) { w.tix[tk] -= n; cost.tix = n; }
    else { var price = B.cost[n]; if (w.dia < price) return { err: 'not-enough' }; w.dia -= price; cost.dia = price; w.spent += price; }
    var pools = CAT.poolOf(key), rs = [], top = key === 'myth' ? 4 : 3;
    for (var i = 0; i < n; i++) {
      if (key === 'myth') w.pity.myth++; else w.pity.std++;
      var r = pickRarity(B, w, key, rng);
      if (r >= top) { if (key === 'myth') w.pity.myth = 0; else w.pity.std = 0; }
      rs.push(r);
    }
    if (n === 10) { var best = Math.max.apply(null, rs); if (best < B.tenMin) { for (var j = rs.length - 1; j >= 0; j--) if (rs[j] < B.tenMin) { rs[j] = B.tenMin; break; } } }
    var out = [], seen = {};
    for (var q = 0; q < rs.length; q++) { var pool = pools[rs[q]]; if (!pool.length) continue; var id = pool[Math.floor(rng() * pool.length) % pool.length]; grant(w, id, CAT, out, seen); }
    return { results: out, cost: cost };
  }

  function buy(w, sku, cur, now, CAT) {
    var it = CAT.items[sku]; if (!it) return { err: 'not-for-sale' };
    if (it.r === 4) return { err: 'not-for-sale' };                        /* Mythic is never sold */
    var out = [];
    if (cur === 'shard') {
      var e = null; for (var i = 0; i < CAT.shards.length; i++) if (CAT.shards[i].id === sku) e = CAT.shards[i];
      if (!e) return { err: 'not-for-sale' }; if (it.cat !== 'item' && w.inv[sku]) return { err: 'owned' };
      if (w.shards < e.shard) return { err: 'not-enough' }; w.shards -= e.shard; grant(w, sku, CAT, out); return { results: out, cost: { shard: e.shard } };
    }
    var s = null; for (var j = 0; j < CAT.shop.length; j++) if (CAT.shop[j].id === sku) s = CAT.shop[j];
    if (!s) return { err: 'not-for-sale' };
    if (s.until && now > Date.parse(s.until)) return { err: 'ended' };
    if (w.inv[sku]) return { err: 'owned' };
    if (w.dia < s.dia) return { err: 'not-enough' };
    w.dia -= s.dia; w.spent += s.dia; grant(w, sku, CAT, out); return { results: out, cost: { dia: s.dia } };
  }

  /* Claim Bay 7: the day comes from the server clock (WIB), never from the phone */
  function daily(w, now, CAT) {
    var today = CAT.wibDay(now); if (w.daily.last === today) return { err: 'already' };
    var idx = w.daily.n % 7, R = CAT.daily[idx], out = [];
    if (R.dia) { w.dia += R.dia; out.push({ dia: R.dia }); }
    for (var i = 0; i < R.items.length; i++) grant(w, R.items[i], CAT, out);
    w.daily.n += 1; w.daily.last = today; return { day: idx + 1, results: out };
  }

  function findSku(kind, sku, CAT) { var L = kind === 'bundle' ? CAT.bundles : CAT.packs; for (var i = 0; i < L.length; i++) if (L[i].id === sku) return L[i]; return null; }
  /* can this account start a payment for this sku right now? */
  function canOrder(w, kind, sku, now, CAT) {
    var s = findSku(kind, sku, CAT); if (!s) return { err: 'not-for-sale' };
    if (kind === 'bundle') { if (w.bought[sku]) return { err: 'owned' }; if (s.until && now > Date.parse(s.until)) return { err: 'ended' }; }
    return { sku: s };
  }
  /* a verified payment: diamonds (and bundle items) into the wallet, exactly once (the caller locks the order) */
  function pay(w, kind, sku, CAT) {
    var s = findSku(kind, sku, CAT); if (!s) return { err: 'not-for-sale' }; var out = [];
    if (kind === 'bundle') { w.dia += int(s.dia); out.push({ dia: s.dia }); for (var i = 0; i < s.items.length; i++) grant(w, s.items[i], CAT, out); w.bought[sku] = 1; }
    else { var d = int(s.dia) + int(s.bonus); w.dia += d; out.push({ dia: d }); }
    w.topup += int(s.rp); return { results: out };
  }

  /* what the player may read about their own wallet */
  function pub(w) { return { dia: w.dia, shards: w.shards, tix: w.tix, inv: w.inv, bag: w.bag, pity: w.pity, daily: w.daily, bought: w.bought }; }

  return { norm: norm, grant: grant, pull: pull, buy: buy, daily: daily, canOrder: canOrder, pay: pay, findSku: findSku, pub: pub };
});

