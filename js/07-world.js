/* =====================================================================
   DRAGON SLAYER | MASSIVE WORLD UPDATE
   50 maps in 10 regions, Lobby World, Tio the blacksmith, crafting, new equipment,
   pets and eggs, Bian the merchant, quests, Hall of Legends.
   Loaded after the game, the story engine, 1 VS 1 and the netcode. It wraps existing
   functions and adds data; no old stage, save field, login or database path is removed.
   All new progress lives under SAVE.w and travels with the existing local and cloud save.
   Server-checked parts (Dragon Egg roll, Bian, Hall of Legends) call Cloud Functions when
   they are deployed and fall back to this device when they are not.
   ===================================================================== */
(function(){'use strict';
if(typeof UI==='undefined'||typeof STAGES==='undefined'||typeof SAVE==='undefined')return;
/* ---------------------------------------------------------------------
   1. DATA TABLES: regions, maps, materials, equipment, pets, eggs
   --------------------------------------------------------------------- */
const W0 = 10, LOBBY = 60, HALL = 61;                 /* stage indexes: 10..59 are the 50 world maps */
const TR = (en, id) => LANG === 'id' ? id : en;
const RAR = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Ancient'], RCOL = ['#c8c8d0', '#5cb8ff', '#c58cff', '#ffb040', '#ff5a8a', '#ff4a2a'];
const PTIER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Dragon'], PCOL = ['#c8c8d0', '#7ae07a', '#5cb8ff', '#c58cff', '#ffb040', '#ff4a2a'];
const HS = [1, 1.5, 2.1, 2.8, 3.6, 4.6, 5.8, 7.2, 8.8, 10.5], DS = [1, 1.2, 1.45, 1.7, 2, 2.3, 2.65, 3, 3.4, 3.8];
const STORYREG = [0, 2, 5, 3, 2, 6, 9, 5, 2, 0];     /* which region's materials the old story stages drop */

const REG = [
 { k: 'forest', n: 'Green Forest', idn: 'Hutan Hijau', art: 0, music: 'forest', lv: 1, gap: 'water', mech: '', tint: '', css: '',
   pool: ['slime', 'goblin', 'bat', 'spider'], nm: ['Moss Slime', 'Forest Goblin', 'Leaf Bat', 'Thorn Spider'], mini: ['kingslime', 'Elder Slime King'], guard: ['orcchief', 'Greenwood Brute'], sub: null, boss: ['grukk', 'Grukk, Lord of the Wilds'],
   mats: [['Wolf Fang', 'fang', '#e8e0d0'], ['Goblin Ore', 'ore', '#7ac87a'], ['Warlord Crest', 'crest', '#d8463a']],
   maps: ['Whispering Glade', 'Mossy Hollow', 'Goblin Trail', 'Elderwood Heights', 'Warlord’s Camp'] },
 { k: 'ruins', n: 'Ancient Ruins', idn: 'Reruntuhan Kuno', art: 0, music: 'cave', lv: 4, gap: 'spike', mech: 'arrows', tint: '#c8d890', css: 'saturate(.55) sepia(.35)',
   pool: ['skeleton', 'archer', 'goblin', 'spider'], nm: ['Ruin Sentinel', 'Bone Archer', 'Tomb Raider', 'Relic Crawler'], mini: ['orcchief', 'Stone Colossus'], guard: ['guardcaptain', 'Ruin Warden'], sub: ['grukk', 'Grave Robber King'], boss: ['arachne', 'Arachne, Keeper of Ruins'],
   mats: [['Ancient Crystal', 'gem', '#7af0e0'], ['Rune Shard', 'ore', '#c8a0ff'], ['Queen Silk', 'feather', '#f0e8ff']],
   maps: ['Broken Colonnade', 'Sunken Gallery', 'Hall of Traps', 'Forgotten Stairway', 'Queen’s Sanctum'],
   bg: { m: [.86, .96, .8], sat: .55 }, theme: { key: 'ruins', style: 'brick', fill: ['#6a7a5c', '#56664a', '#84946e'], cap: ['#4f9a4e', '#7cc86a', '#2f6a34'], capH: 4, plat: ['#7a7a6a', '#a8a892', '#4a4a3e'], liquid: ['#2a8a7a', '#9af0e0', '#145a50'], dark: .14, amb: '#0a1810', weather: 'leaf', deco: ['rubble', 'stone', 'bone', 'fern', 'grass', 'shroom'] } },
 { k: 'dungeon', n: 'Dark Dungeon', idn: 'Dungeon Gelap', art: 1, music: 'castle', lv: 7, gap: 'spike', mech: 'dark', tint: '#b890ff', css: 'hue-rotate(20deg) brightness(.85)',
   pool: ['spider', 'bat', 'skeleton', 'knight'], nm: ['Pit Spider', 'Gloom Bat', 'Chained Dead', 'Dungeon Knight'], mini: ['elderbat', 'Blood Elder Bat'], guard: ['shadowmaster', 'Jailer of Shades'], sub: ['arachne', 'Brood Mother'], boss: ['malgrim', 'Malgrim, the Bound King'],
   mats: [['Bone Dust', 'dust', '#e0dcc8'], ['Magic Stone', 'gem', '#b06aff'], ['Cursed Crown', 'crest', '#ffd040']],
   maps: ['Rusted Cells', 'Bat Cavern', 'Torture Halls', 'Bottomless Stair', 'Throne of Chains'],
   bg: { m: [.9, .8, 1.1], sat: .8 }, theme: { key: 'dungeon', style: 'brick', fill: ['#3a3048', '#2a2238', '#4c405e'], cap: ['#5a4a6e', '#86729a', '#261e32'], capH: 3, plat: ['#4a3a34', '#74605a', '#2a201c'], liquid: ['#3a6a2a', '#a0e070', '#1e3a16'], dark: .72, amb: '#06040e', weather: 'drip', deco: ['bone', 'rubble', 'stone', 'glowshroom', 'skullD'] } },
 { k: 'frozen', n: 'Frozen Kingdom', idn: 'Kerajaan Beku', art: 3, music: 'frozen', lv: 10, gap: 'water', mech: 'blizzard', tint: '#a8f0ff', css: '',
   pool: ['icemon', 'archer', 'bat', 'skeleton'], nm: ['Frost Golem', 'Glacier Archer', 'Snow Bat', 'Frozen Soldier'], mini: ['icewarden', 'Rime Warden'], guard: ['orcchief', 'Yeti Chieftain'], sub: ['grukk', 'Frostbeard Jarl'], boss: ['glacius', 'Glacius, the Winter Crown'],
   mats: [['Frost Shard', 'fang', '#c8f0ff'], ['Frozen Heart', 'heart', '#6ab8ff'], ['Glacier Core', 'orb', '#e8ffff']],
   maps: ['Snowdrift Pass', 'Frozen Lake', 'Icicle Hollow', 'Avalanche Ridge', 'Winter Citadel'] },
 { k: 'desert', n: 'Desert Kingdom', idn: 'Kerajaan Gurun', art: 0, music: 'village', lv: 13, gap: 'spike', mech: 'sandstorm', tint: '#ffd070', css: 'sepia(.9) saturate(1.6) hue-rotate(-12deg)',
   pool: ['orc', 'goblin', 'archer', 'assassin'], nm: ['Dune Ogre', 'Sand Bandit', 'Oasis Sniper', 'Mirage Blade'], mini: ['orcchief', 'Pharaoh’s Brute'], guard: ['shadowmaster', 'Tomb Assassin'], sub: ['ignis', 'Sun Djinn'], boss: ['arachne', 'Zahra, Scorpion Queen'],
   mats: [['Sand Pearl', 'orb', '#ffe8b0'], ['Sun Stone', 'gem', '#ffb030'], ['Tyrant Stinger', 'horn', '#c86a2a']],
   maps: ['Scorched Dunes', 'Lost Oasis', 'Tomb Corridor', 'Mirage Canyon', 'Scorpion Palace'],
   bg: { m: [1.28, 1.06, .62], sat: .35, add: [14, 8, 0] }, theme: { key: 'desert', style: 'dirt', fill: ['#c8a05a', '#b08a48', '#dcb872'], cap: ['#ecd08a', '#fff0b8', '#c8a860'], capH: 4, plat: ['#a87a48', '#d0a468', '#6e4e2a'], liquid: ['#b8742a', '#e8b060', '#8a5218'], dark: 0, amb: '#ffffff', weather: 'dust', deco: ['bone', 'stone', 'rubble', 'skullD', 'stone'] } },
 { k: 'volcano', n: 'Volcanic Region', idn: 'Wilayah Vulkanik', art: 2, music: 'village', lv: 16, gap: 'lava', mech: 'meteor', tint: '#ff8a50', css: 'saturate(1.3)',
   pool: ['demon', 'orc', 'knight', 'bat'], nm: ['Magma Imp', 'Cinder Ogre', 'Obsidian Knight', 'Ash Bat'], mini: ['guardcaptain', 'Forge Captain'], guard: ['orcchief', 'Lava Behemoth'], sub: ['malgrim', 'Ashen King'], boss: ['ignis', 'Ignis, the Living Furnace'],
   mats: [['Ember Ash', 'dust', '#ff9a50'], ['Demon Core', 'orb', '#ff3a2a'], ['Inferno Heart', 'heart', '#ffb040']],
   maps: ['Ashen Slope', 'Lava River', 'Geyser Fields', 'Obsidian Forge', 'Furnace Heart'],
   theme: { key: 'volcano', style: 'basalt', fill: ['#3a2420', '#2a1a18', '#503430'], cap: ['#5a3a30', '#8a5a44', '#2a1614'], capH: 3, plat: ['#4a2e28', '#74483c', '#261612'], liquid: ['#ff7a20', '#fff0a0', '#c82a10'], dark: .3, amb: '#2a0c08', weather: 'ember', deco: ['magma', 'bone', 'rubble', 'magma'] } },
 { k: 'dmount', n: 'Dragon Mountain', idn: 'Gunung Naga', art: 5, music: 'lair', lv: 20, gap: 'lava', mech: 'rockfall', tint: '#ffb0a0', css: '',
   pool: ['guard', 'knight', 'demon', 'archer'], nm: ['Dragon Cultist', 'Scale Knight', 'Wyrm Acolyte', 'Peak Hunter'], mini: ['guardcaptain', 'Dragon Priest'], guard: ['icewarden', 'Mountain Giant'], sub: ['ignis', 'Drake Tamer'], boss: ['aurelia', 'Kaelith, the Argent Wyvern'],
   mats: [['Wyvern Bone', 'fang', '#e8dcc0'], ['Dragon Scale', 'scale', '#d8463a'], ['Argent Horn', 'horn', '#dce8ff']],
   maps: ['Wyvern Foothills', 'Cultist Camp', 'Burning Cliffs', 'Dragon Shrine', 'Argent Peak'] },
 { k: 'shadow', n: 'Shadow Realm', idn: 'Alam Bayangan', art: 4, music: 'castle', lv: 24, gap: 'void', mech: 'curse', tint: '#c070ff', css: 'hue-rotate(40deg) saturate(1.5)',
   pool: ['assassin', 'knight', 'demon', 'spider'], nm: ['Night Stalker', 'Void Knight', 'Nightmare', 'Shade Weaver'], mini: ['shadowmaster', 'Umbral Master'], guard: ['elderbat', 'Void Bat Matriarch'], sub: ['arachne', 'Weaver of Nightmares'], boss: ['malgrim', 'Noctis, the Lich King'],
   mats: [['Shadow Essence', 'flame', '#a060ff'], ['Void Silk', 'feather', '#8060e0'], ['Lich Sigil', 'crest', '#e0a0ff']],
   maps: ['Twilight Gate', 'Hall of Whispers', 'Nightmare Maze', 'Abyss Bridge', 'Lich Throne'],
   bg: { m: [.95, .62, 1.35], sat: 1 }, theme: { key: 'shadow', style: 'rock', fill: ['#2a1c44', '#1c1230', '#3c2a5c'], cap: ['#6a3ac8', '#a070f0', '#2e1860'], capH: 3, plat: ['#3a2a5a', '#5c4a84', '#1e1434'], liquid: ['#8a2ad8', '#e0a0ff', '#4a1480'], dark: .66, amb: '#08041a', weather: 'drip', deco: ['crystal', 'bone', 'glowshroom', 'skullD'] } },
 { k: 'sky', n: 'Sky Kingdom', idn: 'Kerajaan Langit', art: 3, music: 'frozen', lv: 28, gap: 'void', mech: 'float', tint: '#fff0a0', css: 'hue-rotate(-25deg) brightness(1.15)',
   pool: ['bat', 'archer', 'demon', 'guard'], nm: ['Gale Harpy', 'Cloud Ranger', 'Storm Spirit', 'Sky Templar'], mini: ['elderbat', 'Thunder Roc'], guard: ['guardcaptain', 'Seraph Captain'], sub: ['aurelia', 'Zephyr, the Sky Wyrm'], boss: ['glacius', 'Aeron, the Storm Titan'],
   mats: [['Cloud Feather', 'feather', '#ffffff'], ['Storm Gem', 'gem', '#ffe040'], ['Titan Plume', 'feather', '#ffd060']],
   maps: ['Cloud Stair', 'Floating Gardens', 'Thunder Bridge', 'Seraph Bastion', 'Storm Throne'],
   bg: { m: [1.02, 1.04, 1.12], sat: .75, add: [20, 18, 26] }, theme: { key: 'sky', style: 'ice', fill: ['#c8d8f0', '#aabfe4', '#e4eefc'], cap: ['#ffffff', '#ffffff', '#d0e0f8'], capH: 6, plat: ['#e8c860', '#fff0a0', '#b08a30'], liquid: ['#8ac8ff', '#ffffff', '#5a9ae0'], dark: 0, amb: '#ffffff', weather: 'dust', deco: ['crystal', 'flower', 'flower2', 'snowtuft'] } },
 { k: 'adragon', n: 'Ancient Dragon Realm', idn: 'Alam Naga Kuno', art: 5, music: 'lair', lv: 32, gap: 'lava', mech: 'meteor', tint: '#ffd060', css: 'hue-rotate(-40deg) saturate(1.4)',
   pool: ['guard', 'demon', 'assassin', 'knight', 'icemon'], nm: ['Dragonkin Guard', 'Flame Herald', 'Scale Assassin', 'Elder Dragoon', 'Stoneborn'], mini: ['guardcaptain', 'Dragonlord’s Hand'], guard: ['shadowmaster', 'Wyrmspeaker'], sub: ['aurelia', 'Solenne, the Dawn Dragon'], boss: ['dravok', 'Vyraxis, the First Flame'],
   mats: [['Elder Scale', 'scale', '#ffd060'], ['Dragon Soul', 'flame', '#ff5a2a'], ['Primordial Flame', 'flame', '#fff0d0']],
   maps: ['Dragonbone Road', 'Molten Sanctum', 'Trial of Scales', 'Dawn Terrace', 'Cradle of Flame'],
   bg: { m: [1.05, .72, 1.25], sat: 1.1 }, theme: { key: 'adragon', style: 'basalt', fill: ['#2a1a3a', '#1c1028', '#3c2a50'], cap: ['#c8a040', '#ffe27a', '#7a5a1a'], capH: 3, plat: ['#4a3460', '#70548e', '#261a34'], liquid: ['#ff5a20', '#ffe090', '#b81a10'], dark: .42, amb: '#12061a', weather: 'ember', deco: ['bone', 'magma', 'skullD', 'crystal'] } }
];
const MECH = { '': ['', ''], arrows: ['Arrow traps', 'Jebakan panah'], dark: ['Deep darkness', 'Kegelapan pekat'], blizzard: ['Blizzard gusts', 'Badai salju'], sandstorm: ['Sandstorm', 'Badai pasir'], meteor: ['Falling fire', 'Hujan api'], rockfall: ['Rockfall and steep climbs', 'Longsoran batu dan tanjakan'], curse: ['Shades hunt you', 'Bayangan memburu'], float: ['Low gravity', 'Gravitasi rendah'] };
const AFFIX = [['Swift', { spdM: 1.45, cdm: .6 }], ['Raging', { dmgM: 1.3, armor: 1 }], ['Elusive', { evade: .3 }], ['Ironhide', { hpM: 1.6, armor: 1, block: .35 }], ['Savage', { dmgM: 1.2, spdM: 1.25, cdm: .7 }]];

/* materials: m<region><a|b|c> = common, rare, boss; plus three crafted ingots */
const MAT = {};
REG.forEach((R, r) => R.mats.forEach((m, j) => { MAT['m' + r + 'abc'[j]] = { n: m[0], sh: m[1], col: m[2], r, q: j === 0 ? 0 : j === 1 ? 1 : 3 }; }));
Object.assign(MAT, { ing1: { n: 'Iron Ingot', sh: 'ingot', col: '#b8c0cc', r: 0, q: 0, craft: { m0a: 3, m0b: 1 } }, ing2: { n: 'Mithril Ingot', sh: 'ingot', col: '#7ad8f0', r: 3, q: 1, craft: { m3a: 3, m4a: 3, ing1: 1 } }, ing3: { n: 'Dragonsteel Ingot', sh: 'ingot', col: '#ff8a50', r: 6, q: 3, craft: { m6b: 2, m7a: 3, ing2: 1 } } });

/* equipment. st keys: atk def hp mp crit (flat) | ls burn slow psn chain holy boss ult gold exp mat mpk burst pp pxp (effects) */
const GEAR = {};
const G_ = (slot, id, n, r, q, st, x) => { GEAR[id] = Object.assign({ id, slot, n, r, q, st }, x); };
/* swords and armor also live in the game's own SWORDS / ARMORS tables so the hero sprite and the old inventory use them */
[['fang', 'Fangblade', 0, 0, { atk: 6 }, '#e8e0d0'], ['moss', 'Verdant Saber', 0, 1, { atk: 9, psn: .3 }, '#8ae04a', 0, 'sya'], ['relic', 'Relic Gladius', 1, 1, { atk: 14, crit: .04 }, '#7af0e0'],
 ['gloom', 'Gloomcleaver', 2, 2, { atk: 20, ls: .04 }, '#b06aff', 0, 'dark'], ['glacier', 'Glacier Edge', 3, 2, { atk: 26 }, '#c8f0ff', 'ice', 'ice'], ['sunfang', 'Sunfang Scimitar', 4, 2, { atk: 32, holy: .03 }, '#ffd060', 0, 'gold'],
 ['magma', 'Magma Brand', 5, 3, { atk: 40 }, '#ff6a30', 'fire', 'fire'], ['wyrm', 'Wyrmfang', 6, 3, { atk: 46, boss: .25 }, '#d8463a', 0, 'fire'], ['umbra', 'Umbral Reaver', 7, 4, { atk: 54, ls: .07, psn: .3 }, '#a060ff', 0, 'shadow'],
 ['thunder', 'Thunderclap', 8, 4, { atk: 60 }, '#ffe040', 'bolt', 'gold'], ['firstflame', 'First Flame', 9, 5, { atk: 74, boss: .4, crit: .08 }, '#fff0a0', 'fire', 'fire'],
 ['eclipse', 'Eclipse Edge', 4, 3, { atk: 36, crit: .1, ls: .05 }, '#ff9ad0', 0, 'dark', 1]
].forEach(([id, n, r, q, st, blade, elem, arc, bian]) => { const e = { n, atk: st.atk, leg: 1, w: 1, blade, edge: '#ffffff', d: '' }; if (elem) e.elem = elem; if (arc) e.arc = arc; if (st.crit) e.crit = st.crit; SWORDS[id] = e; const s2 = Object.assign({}, st); delete s2.crit; G_('sword', id, n, r, q, s2, bian ? { bian: 1 } : null); });
[['hide', 'Wolfhide Vest', 0, 0, { def: 4 }, '#9a7a5a', '#6a5a4a'], ['bark', 'Barkmail', 0, 1, { def: 7, hp: 15 }, '#5a8a3a', '#3e5a2a'], ['thorn', 'Thornmail', 1, 1, { def: 9 }, '#7a8a5a', '#4a5a3a'], ['relicp', 'Relic Plate', 1, 1, { def: 11 }, '#6ac8b8', '#3a7a70'],
 ['bonem', 'Bonemail', 2, 1, { def: 14 }, '#e0dcc8', '#8a8470'], ['warden', 'Warden Cuirass', 2, 2, { def: 17, hp: 30 }, '#7a5ab8', '#4a3a78'], ['frostp', 'Frostplate', 3, 2, { def: 21 }, '#a8e0ff', '#5a8ac8'], ['dune', 'Dune Wraps', 4, 2, { def: 23, crit: .04 }, '#e8c878', '#a87a40'],
 ['pharaoh', 'Pharaoh Regalia', 4, 3, { def: 27, mp: 20 }, '#ffd040', '#2a6ac8'], ['obsid', 'Obsidian Plate', 5, 3, { def: 32 }, '#3a2a38', '#ff6a30'], ['wyvern', 'Wyvern Mail', 6, 3, { def: 37, hp: 50 }, '#c83a30', '#e8dcc0'], ['void', 'Voidweave', 7, 4, { def: 42, ls: .03 }, '#5a2aa8', '#201038'],
 ['seraph', 'Seraph Plate', 8, 4, { def: 48, hp: 80 }, '#fff8e0', '#ffd060'], ['elder', 'Elder Dragon Mail', 9, 5, { def: 58, hp: 120 }, '#ffb030', '#a81a18'], ['ancient', 'Ancient Aegis', 4, 3, { def: 30, hp: 60 }, '#7ae0d0', '#c8a040', 1]
].forEach(([id, n, r, q, st, col, col2, bian]) => { ARMORS[id] = { n, def: st.def, leg: 1, w: 1, col, col2, d: '' }; const s2 = Object.assign({}, st); G_('armor', id, n, r, q, s2, bian ? { bian: 1 } : null); });
[['h_cap', 'Leather Cap', 0, 0, { def: 2 }], ['h_antler', 'Antler Helm', 0, 1, { def: 3, hp: 10 }], ['h_sent', 'Sentinel Helm', 1, 1, { def: 5 }], ['h_rune', 'Rune Circlet', 1, 2, { mp: 15, crit: .03 }], ['h_bone', 'Bone Mask', 2, 1, { def: 7 }],
 ['h_jail', 'Jailer Hood', 2, 2, { def: 8, ls: .02 }], ['h_frost', 'Frost Crown', 3, 2, { def: 10, hp: 25 }], ['h_sun', 'Sun Turban', 4, 2, { def: 11, mp: 20 }], ['h_magma', 'Magma Visor', 5, 3, { def: 14, burn: .2 }], ['h_drag', 'Dragoon Helm', 6, 3, { def: 17, boss: .1 }],
 ['h_shade', 'Shade Cowl', 7, 3, { def: 18, crit: .06 }], ['h_storm', 'Storm Helm', 8, 3, { def: 20, chain: .12 }], ['h_halo', 'Halo Circlet', 8, 4, { def: 21, holy: .02, mp: 30 }], ['h_elder', 'Elder Horn Helm', 9, 5, { def: 27, hp: 90, boss: .15 }], ['h_tiara', 'Mystic Tiara', 3, 3, { mp: 40, crit: .05, exp: .1 }, 1]
].forEach(([id, n, r, q, st, bian]) => G_('helm', id, n, r, q, st, bian ? { bian: 1 } : null));
[['a_fang', 'Fang Necklace', 0, 0, { atk: 2 }], ['a_clover', 'Lucky Clover', 0, 1, { gold: .15 }], ['a_rune', 'Rune Ring', 1, 1, { crit: .04 }], ['a_comp', 'Explorer Compass', 1, 2, { mat: .2 }], ['a_amulet', 'Magic Amulet', 2, 2, { mp: 25, atk: 4 }],
 ['a_frozen', 'Frozen Pendant', 3, 2, { slow: .25, def: 4 }], ['a_scarab', 'Scarab Charm', 4, 2, { gold: .3, exp: .1 }], ['a_sun', 'Sun Ring', 4, 3, { holy: .03, atk: 8 }], ['a_eye', 'Demon Eye', 5, 3, { crit: .08, burn: .2 }], ['a_scale', 'Scale Talisman', 6, 3, { boss: .15, def: 8 }],
 ['a_void', 'Void Band', 7, 4, { ls: .05, atk: 12 }], ['a_storm', 'Storm Signet', 8, 4, { chain: .2, crit: .06 }], ['a_heart', 'Dragon Heart', 9, 5, { hp: 150, atk: 18, boss: .2 }], ['a_hour', 'Mystic Hourglass', 5, 3, { ult: .3, mp: 30 }, 1], ['a_seal', 'Merchant Seal', 2, 2, { gold: .5, mat: .15 }, 1]
].forEach(([id, n, r, q, st, bian]) => G_('acc', id, n, r, q, st, bian ? { bian: 1 } : null));
[['g_leather', 'Leather Gloves', 0, 0, { atk: 1 }], ['g_climb', 'Climber Wraps', 1, 1, { atk: 3 }], ['g_bone', 'Bone Gauntlets', 2, 1, { atk: 5, def: 2 }], ['g_frost', 'Frost Grips', 3, 2, { atk: 7, slow: .15 }], ['g_magma', 'Magma Fists', 5, 3, { atk: 11, burn: .25 }],
 ['g_wyrm', 'Wyrm Claws', 6, 3, { atk: 13, crit: .05 }], ['g_shade', 'Shade Hands', 7, 4, { atk: 16, ls: .03 }], ['g_elder', 'Elder Talons', 9, 5, { atk: 22, crit: .08 }]].forEach(([id, n, r, q, st]) => G_('glove', id, n, r, q, st));
[['b_trail', 'Trail Boots', 0, 0, { def: 1, hp: 8 }], ['b_ruin', 'Ruin Striders', 1, 1, { def: 3, hp: 12 }], ['b_snow', 'Snow Treads', 3, 2, { def: 5, hp: 25 }], ['b_sand', 'Sand Runners', 4, 2, { def: 6, exp: .1 }], ['b_ember', 'Ember Greaves', 5, 3, { def: 9, hp: 40 }],
 ['b_shadow', 'Shadow Steps', 7, 4, { def: 11, crit: .05 }], ['b_cloud', 'Cloud Walkers', 8, 4, { def: 13, hp: 60 }], ['b_dragon', 'Dragon Greaves', 9, 5, { def: 18, hp: 90 }]].forEach(([id, n, r, q, st]) => G_('boot', id, n, r, q, st));
[['r_chak', 'Flame Chakram', 0, 1, { burn: .6, atk: 3 }], ['r_venom', 'Venom Dagger', 1, 1, { psn: .6, crit: .03 }], ['r_lantern', 'Soul Lantern', 2, 2, { mpk: 6, mp: 20 }], ['r_lance', 'Frost Lance', 3, 2, { slow: .6, atk: 6 }], ['r_bow', 'Sunlight Bow', 4, 2, { holy: .04, crit: .05 }],
 ['r_hammer', 'Thunder Hammer', 5, 3, { chain: .3, atk: 8 }], ['r_claw', 'Dragon Claw', 6, 3, { boss: .3, atk: 10 }], ['r_scythe', 'Shadow Scythe', 7, 4, { ls: .06, atk: 12 }], ['r_katana', 'Wind Katana', 8, 4, { ult: .35, crit: .08 }], ['r_orb', 'Dragonfire Orb', 9, 5, { burst: .8, burn: 1, boss: .2 }]
].forEach(([id, n, r, q, st]) => G_('relic', id, n, r, q, st));
[['p_collar', 'Leather Collar', 0, 0, { pp: .1 }], ['p_charm', 'Bone Charm', 2, 1, { pp: .2 }], ['p_bell', 'Sun Bell', 4, 2, { pp: .3, pxp: .2 }], ['p_saddle', 'Scale Saddle', 6, 3, { pp: .45 }], ['p_harness', 'Storm Harness', 8, 4, { pp: .6, pxp: .3 }], ['p_crest', 'Dragon Crest', 9, 5, { pp: .8 }]].forEach(([id, n, r, q, st]) => G_('pet', id, n, r, q, st));
const SLOTS = ['sword', 'armor', 'helm', 'glove', 'boot', 'acc', 'relic', 'pet'];
const SLOTN = { sword: ['Sword', 'Pedang'], armor: ['Armor', 'Armor'], helm: ['Helmet', 'Helm'], glove: ['Gloves', 'Sarung'], boot: ['Boots', 'Sepatu'], acc: ['Accessory', 'Aksesori'], relic: ['Special weapon', 'Senjata spesial'], pet: ['Pet gear', 'Alat pet'], mat: ['Upgrade materials', 'Bahan upgrade'] };
const STN = { atk: ['Attack', 'Serangan'], def: ['Defense', 'Pertahanan'], hp: ['Health', 'Darah'], mp: ['Mana', 'Mana'], crit: ['Critical', 'Kritikal'], ls: ['Lifesteal', 'Serap darah'], burn: ['Fire: burn chance', 'Api: peluang bakar'], slow: ['Ice: chill chance', 'Es: peluang beku'], psn: ['Poison chance', 'Peluang racun'], chain: ['Lightning chain', 'Petir berantai'], holy: ['Light: heal on critical', 'Cahaya: pulih saat kritikal'], boss: ['Dragon energy: boss damage', 'Energi naga: damage boss'], ult: ['Ultimate gain', 'Isi ultimate'], gold: ['Gold found', 'Gold'], exp: ['Experience', 'EXP'], mat: ['Material drops', 'Drop material'], mpk: ['Mana per kill', 'Mana per kill'], burst: ['Fire burst every 6th hit', 'Ledakan api tiap 6 pukulan'], pp: ['Pet power', 'Kekuatan pet'], pxp: ['Pet experience', 'EXP pet'] };
const FLAT = { atk: 1, def: 1, hp: 1, mp: 1, mpk: 1 };

/* recipes: every item has its own, derived from its region, rarity and slot */
function recipeOf(id) {
  const m = MAT[id]; if (m) return m.craft ? { mats: m.craft, gold: 30 * (m.r + 1) } : null;
  const g = GEAR[id]; if (!g || g.bian) return null; if (g.rc) return g.rc; const r = g.r, q = g.q, si = SLOTS.indexOf(g.slot), R = {};
  R['m' + r + 'a'] = 4 + q * 2 + (g.slot === 'armor' ? 3 : 0); if (q >= 1) R['m' + r + 'b'] = 1 + q + (g.slot === 'sword' ? 1 : 0);
  if (q >= 3 || g.slot === 'acc' || g.slot === 'relic') R['m' + r + 'c'] = q >= 4 ? 2 : 1;
  if (r > 0 && si % 2 === 0) R['m' + (r - 1) + 'a'] = 2 + si; if (g.slot === 'sword' || g.slot === 'armor') R[r < 3 ? 'ing1' : r < 6 ? 'ing2' : 'ing3'] = 1 + (q >> 1);
  if (q >= 4) R.m6b = (R.m6b || 0) + 2; if (q >= 5) R.m9b = (R.m9b || 0) + 3;
  return { mats: R, gold: 80 * (r + 1) * (q + 1) };
}
function upgradeCost(id, lv) { const g = GEAR[id], r = g.r, R = {}; R[r < 3 ? 'ing1' : r < 6 ? 'ing2' : 'ing3'] = 1 + Math.floor(lv / 3); if (lv >= 4) R['m' + r + 'b'] = 1 + ((lv - 4) >> 1); if (lv >= 8) R['m' + r + 'c'] = 1; return { mats: R, gold: 40 * (r + 1) * (lv + 1) }; }
const MAXUP = 10;

/* pets */
const PET = {
 slimy: { n: 'Slimey', t: 0, sh: 'blob', col: '#6ad86a', sk: 'gold' }, batty: { n: 'Batty', t: 0, sh: 'bat', col: '#8a6ab8', sk: 'bite' },
 fox: { n: 'Ember Fox', t: 1, sh: 'quad', col: '#ff8a3c', sk: 'bite' }, owl: { n: 'Sage Owl', t: 1, sh: 'bird', col: '#c8a070', sk: 'exp' },
 wolf: { n: 'Frost Wolf', t: 2, sh: 'quad', col: '#a8d8ff', sk: 'ice' }, fairy: { n: 'Glimmer Fairy', t: 2, sh: 'fairy', col: '#ff8ac8', sk: 'heal' },
 phoenix: { n: 'Phoenix Chick', t: 3, sh: 'bird', col: '#ffb040', sk: 'heal' }, golem: { n: 'Rune Golem', t: 3, sh: 'golem', col: '#8a8aa8', sk: 'guard' },
 kirin: { n: 'Storm Kirin', t: 4, sh: 'quad', col: '#ffe040', sk: 'bolt' }, wyrmling: { n: 'Wyrmling', t: 4, sh: 'drake', col: '#7ae0a0', sk: 'fire' },
 dred: { n: 'Ember Dragon', t: 5, sh: 'drake', col: '#ff4a2a', sk: 'fire' }, dice: { n: 'Frost Dragon', t: 5, sh: 'drake', col: '#6ac8ff', sk: 'ice' }, dvoid: { n: 'Void Dragon', t: 5, sh: 'drake', col: '#b060ff', sk: 'bolt' } };
const PPOW = [.03, .05, .08, .12, .17, .25], PMAX = 30, PSTAR = 5;
const PSK = { gold: ['Finds more gold', 'Menemukan lebih banyak gold'], bite: ['Bites the nearest enemy', 'Menggigit musuh terdekat'], exp: ['Grants bonus experience', 'Memberi bonus EXP'], ice: ['Frost breath: damages and chills', 'Napas es: melukai dan membekukan'], heal: ['Heals you over time', 'Memulihkan darahmu berkala'], guard: ['Hardens your defense', 'Memperkuat pertahanan'], bolt: ['Lightning strike that chains', 'Sambaran petir berantai'], fire: ['Fire breath: damages and burns', 'Napas api: melukai dan membakar'] };
const EGG = { basic: { n: ['Basic Egg', 'Telur Biasa'], col: '#e8e0d0', cost: 300, odds: [60, 28, 10, 2, 0, 0] }, rare: { n: ['Rare Egg', 'Telur Langka'], col: '#5cb8ff', cost: 1500, odds: [0, 45, 38, 14, 3, 0] },
  royal: { n: ['Royal Egg', 'Telur Kerajaan'], col: '#c58cff', cost: 0, odds: [0, 0, 40, 42, 18, 0] }, dragon: { n: ['Dragon Egg', 'Telur Naga'], col: '#ff4a2a', cost: 0, odds: [0, 0, 0, 0, 0, 100] } };
const DRAGON_EGG_CHANCE = .35, BIAN_CHANCE = .1, BIAN_STAY = 15 * 60000, BIAN_GAP = 5 * 60000;
const BIAN_GOODS = [['g', 'eclipse', 4200, 1], ['g', 'ancient', 3800, 1], ['g', 'h_tiara', 2600, 1], ['g', 'a_hour', 3000, 1], ['g', 'a_seal', 1800, 1], ['e', 'royal', 2400, 2], ['e', 'rare', 1100, 3], ['m', 'ing2', 260, 5], ['m', 'ing3', 700, 3], ['m', 'm6b', 420, 4], ['m', 'm9b', 900, 2], ['m', 'm5b', 320, 4]];
const TITLES = { hunter: ['Treasure Hunter', 'Pemburu Harta'], smith: ['Master Smith', 'Pandai Besi Ulung'], tamer: ['Dragon Tamer', 'Penjinak Naga'], slayer: ['Dragon Slayer', 'Pembantai Naga'], world: ['World Conqueror', 'Penakluk Dunia'],
  legend: ['Legend of Dragon-Slayer', 'Legend of Dragon-Slayer'], champion: ['Grand Champion', 'Grand Champion'], bossking: ['Ultimate Boss Slayer', 'Ultimate Boss Slayer'], pvpgm: ['PvP Grandmaster', 'PvP Grandmaster'] };

/* quests. ev = lifetime counter name, or a computed key (see W.qval) */
const QUEST = [];
REG.forEach((R, r) => { QUEST.push({ id: 'boss' + r, cat: 'boss', ev: 'boss' + r, n: 1, tx: [`Defeat ${R.boss[1]}`, `Kalahkan ${R.boss[1]}`], rw: { gold: 250 * (r + 1), exp: 120 * (r + 1), mats: { ['m' + r + 'c']: 1 } } });
  QUEST.push({ id: 'dng' + r, cat: 'dungeon', ev: 'reg' + r, n: 5, tx: [`Clear all 5 maps of ${R.n}`, `Selesaikan 5 map ${R.idn}`], rw: { gold: 400 * (r + 1), egg: r < 3 ? 'basic' : r < 7 ? 'rare' : 'royal' } }); });
[[5, { gold: 400, mats: { m1b: 3 } }], [15, { gold: 1200, egg: 'rare' }], [30, { gold: 3000, mats: { ing3: 2 } }], [50, { gold: 8000, egg: 'royal', title: 'hunter' }]].forEach(([n, rw]) => QUEST.push({ id: 'exp' + n, cat: 'explore', ev: 'hidden', n, tx: [`Find hidden treasure in ${n} maps`, `Temukan harta tersembunyi di ${n} map`], rw }));
QUEST.push({ id: 'expfull', cat: 'explore', ev: 'full', n: 10, tx: ['Open every chest in 10 maps', 'Buka semua peti di 10 map'], rw: { gold: 1500, mats: { ing2: 2 } } });
[[1, { gold: 150, mats: { m0a: 5 } }], [5, { gold: 600, mats: { ing1: 3 } }], [15, { gold: 2000, egg: 'rare' }], [30, { gold: 6000, title: 'smith', ach: 'w_smith' }]].forEach(([n, rw]) => QUEST.push({ id: 'craft' + n, cat: 'craft', ev: 'craft', n, tx: [`Forge ${n} item${n > 1 ? 's' : ''} with Tio`, `Tempa ${n} item bersama Tio`], rw }));
QUEST.push({ id: 'up5', cat: 'craft', ev: 'upmax', n: 5, tx: ['Upgrade any equipment to +5', 'Upgrade perlengkapan apa pun ke +5'], rw: { gold: 800, mats: { ing2: 2 } } }, { id: 'up10', cat: 'craft', ev: 'upmax', n: 10, tx: ['Upgrade any equipment to +10', 'Upgrade perlengkapan apa pun ke +10'], rw: { gold: 4000, mats: { ing3: 3 } } });
[[1, { gold: 1000, mats: { m6b: 3 } }], [3, { gold: 3000, egg: 'royal' }], [10, { gold: 10000, title: 'slayer', mats: { m9b: 5 } }]].forEach(([n, rw]) => QUEST.push({ id: 'drg' + n, cat: 'dragon', ev: 'dragon', n, tx: [`Slay ${n} dragon${n > 1 ? 's' : ''}`, `Bantai ${n} naga`], rw }));
QUEST.push({ id: 'drgpet', cat: 'dragon', ev: 'petdragon', n: 1, tx: ['Own a Dragon pet', 'Miliki pet Dragon'], rw: { gold: 5000, title: 'tamer', ach: 'w_tamer' } });
QUEST.push({ id: 'h_bian', cat: 'hidden', ev: 'bianmeet', n: 1, tx: ['Meet the mysterious merchant', 'Bertemu pedagang misterius'], rw: { gold: 500, mats: { m2b: 2 } } }, { id: 'h_deal', cat: 'hidden', ev: 'bianbuy', n: 1, tx: ['Buy something from Bian', 'Beli sesuatu dari Bian'], rw: { gold: 300, egg: 'basic' } },
  { id: 'h_leg', cat: 'hidden', ev: 'hatchleg', n: 1, tx: ['Hatch a Legendary pet', 'Tetaskan pet Legendary'], rw: { gold: 2500, mats: { ing3: 1 } } }, { id: 'h_rich', cat: 'hidden', ev: 'goldnow', n: 10000, tx: ['Hold 10,000 gold at once', 'Pegang 10.000 gold sekaligus'], rw: { egg: 'rare' } },
  { id: 'h_all', cat: 'hidden', ev: 'maps', n: 50, tx: ['Clear all 50 maps', 'Selesaikan semua 50 map'], rw: { gold: 20000, egg: 'royal', title: 'world', ach: 'w_world' } });
const DAILY = [['kill', 30, ['Defeat {n} monsters', 'Kalahkan {n} monster'], { gold: 200, exp: 150 }], ['map', 2, ['Clear {n} world maps', 'Selesaikan {n} map dunia'], { gold: 300, mats: { ing1: 1 } }], ['mat', 15, ['Collect {n} materials', 'Kumpulkan {n} material'], { gold: 220 }],
  ['craft', 1, ['Forge {n} item', 'Tempa {n} item'], { gold: 250, exp: 100 }], ['chest', 4, ['Open {n} chests', 'Buka {n} peti'], { gold: 200 }], ['mini', 2, ['Defeat {n} mini bosses', 'Kalahkan {n} mini boss'], { gold: 350, exp: 200 }], ['champ', 3, ['Defeat {n} champions', 'Kalahkan {n} champion'], { gold: 300, egg: 'basic' }]];
const WEEKLY = [['map', 12, ['Clear {n} world maps', 'Selesaikan {n} map dunia'], { gold: 2000, egg: 'rare' }], ['bossall', 5, ['Defeat {n} bosses', 'Kalahkan {n} boss'], { gold: 2500, mats: { ing2: 3 } }], ['craft', 5, ['Forge {n} items', 'Tempa {n} item'], { gold: 1800, mats: { ing2: 2 } }],
  ['kill', 400, ['Defeat {n} monsters', 'Kalahkan {n} monster'], { gold: 2200, exp: 1500 }], ['hidden', 5, ['Find {n} hidden treasures', 'Temukan {n} harta tersembunyi'], { gold: 2000, egg: 'rare' }]];
const QCAT = [['daily', 'Daily', 'Harian'], ['weekly', 'Weekly', 'Mingguan'], ['boss', 'Boss', 'Boss'], ['dungeon', 'Dungeon', 'Dungeon'], ['explore', 'Exploration', 'Eksplorasi'], ['craft', 'Crafting', 'Crafting'], ['dragon', 'Dragon Hunter', 'Pemburu Naga'], ['hidden', 'Hidden', 'Rahasia']];

/* pixel shapes (a base, b light, c dark, e eye) */
const SHP = {
 fang: ['....ab..', '...aab..', '..aaab..', '..aaa...', '.aaac...', '.aac....', '.ac.....', 'c.......'], ore: ['..cccc..', '.caabac.', 'caabaaac', 'caaaabac', 'cabaaaac', '.caaaac.', '..cccc..', '........'],
 gem: ['...bb...', '..baab..', '.baaaab.', 'baaaaaac', '.aaaaac.', '..aaac..', '...ac...', '........'], dust: ['........', '..b.....', '.....b..', '...aa...', '..aaba..', '.aaaaaa.', 'caaaaaac', '.cccccc.'],
 heart: ['.aa..aa.', 'abaaaaac', 'abaaaaac', 'aaaaaaac', '.aaaaac.', '..aaac..', '...ac...', '........'], orb: ['..aaaa..', '.abbaaa.', 'abbaaaac', 'abaaaaac', 'aaaaaaac', 'aaaaaacc', '.aaaacc.', '..cccc..'],
 scale: ['..aaaa..', '.abbaac.', 'abaaaaac', 'abaaaaac', 'aaaaaaac', '.aaaaac.', '..aaac..', '...cc...'], feather: ['......ab', '....aaab', '...aaba.', '..aaba..', '.aaba...', '.aba....', 'ca......', 'c.......'],
 horn: ['......bb', '.....aab', '....aaa.', '...aaac.', '..aaac..', '.aaac...', 'aaac....', 'ccc.....'], flame: ['...a....', '..aa..a.', '..aba.a.', '.aabaaa.', '.abbbaa.', 'aabbbaac', '.aabaac.', '..cccc..'],
 crest: ['cbbbbbbc', 'caaaaaac', 'cabaabac', 'caaaaaac', 'caabbaac', '.caaaac.', '..caac..', '...cc...'], ingot: ['........', '..bbbbb.', '.baaaaac', 'baaaaacc', 'aaaaaacc', 'ccccccc.', '........', '........'],
 helm: ['..aaaa..', '.abbaaa.', 'abaaaaac', 'aaaaaaac', 'aaccccac', 'aac..cac', 'aa....ac', '........'], glove: ['.a.a.a..', '.a.a.a..', '.aaaaa.a', '.abaaaaa', '.abaaaac', '.aaaaac.', '..aaac..', '..cccc..'],
 boot: ['..aaa...', '..aba...', '..aba...', '..aaa...', '..aaaa..', '.aaaaaab', 'caaaaaac', 'cccccccc'], acc: ['...bb...', '..baab..', '...aa...', '..cccc..', '.c....c.', '.c....c.', '.c....c.', '..cccc..'],
 relic: ['...a....', '..aba...', 'aaabaaaa', '.abbbac.', '..abac..', '.aacaac.', '.ac..ac.', '........'], pet: ['........', '.cc..cc.', 'c..cc..c', 'a......a', 'aa....aa', '.aabbaa.', '...bb...', '...bb...'],
 egg: ['...aa...', '..abaa..', '.abbaaa.', '.abaaaac', 'aaaaaaac', 'aaacaaac', '.aaaaac.', '..cccc..'] };
const PSH = {
 blob: [['............', '............', '....aaaa....', '..aabbaaaa..', '.aabaaaaaaa.', '.aaeaaaeaac.', 'aaaaaaaaaaac', 'aaaaaaaaaacc', '.ccccccccc..', '............'], ['............', '............', '............', '...aaaaaa...', '.aabbaaaaaa.', 'aabaaaaaaaac', 'aaaeaaaeaaac', 'aaaaaaaaaacc', '.cccccccccc.', '............']],
 bat: [['............', 'a..........a', 'aa...aa...aa', 'aaa.aaaa.aaa', 'caaaaeaeaaac', '.caaaaaaaac.', '..c.aaaa.c..', '.....cc.....', '............', '............'], ['............', '............', '.....aa.....', '....aaaa....', '.aaaaeaeaaa.', 'aaaaaaaaaaaa', 'aac.aaaa.caa', 'ac...cc...ca', '............', '............']],
 quad: [['............', '.........a.a', 'c........aaa', 'cc......aaea', '.caaaaaaaaab', '..aaaaaaaaa.', '..aabbbaaa..', '..a.a..a.a..', '..c.c..c.c..', '............'], ['............', '.........a.a', '.c.......aaa', 'cc......aaea', '.caaaaaaaaab', '..aaaaaaaaa.', '..aabbbaaa..', '.a..a..a..a.', '.c..c..c..c.', '............']],
 bird: [['............', '....aaaa....', '...aeaaea...', '...aabbaa...', 'aaaaaaaaaaaa', '.aaaabbaaaa.', '..caabbaac..', '....aaaa....', '....c..c....', '............'], ['............', '....aaaa....', '...aeaaea...', '...aabbaa...', '..aaaaaaaa..', '.aaaabbaaaa.', 'aacaabbaacaa', 'a...aaaa...a', '....c..c....', '............']],
 fairy: [['............', '.bb..aa..bb.', 'bbbb.aa.bbbb', 'bbbbaaaabbbb', '.bbbaeeabbb.', '..bbaaaabb..', '.....aa.....', '....a..a....', '............', '............'], ['............', '............', '..bb.aa.bb..', '.bbbaaaabbb.', '.bbbaeeabbb.', '..bbaaaabb..', '.....aa.....', '....a..a....', '............', '............']],
 golem: [['...aaaaaa...', '..aabbaaac..', '..aeaaeaac..', '.aaaaaaaaac.', 'aaaabbaaaaac', 'aa.aaaaaa.ac', 'aa.aaaaaa.ac', '...aa..aa...', '...cc..cc...', '............'], ['............', '...aaaaaa...', '..aabbaaac..', '..aeaaeaac..', '.aaaaaaaaac.', 'aaaabbaaaaac', 'aa.aaaaaa.ac', '...aa..aa...', '...cc..cc...', '............']],
 dragon: [['......ww............', '.....wwww.......h.h.', '....wwwwww......aaa.', '...wwwwwwww....aaeaa', '..wwwwcwwww...aaaaab', '.....wwcww...aaaa...', 'c.....waaaaaaaaa....', 'cc...aaaaaaaaaa.....', '.cc.aaaabbbbbaa.....', '..caaaabbbbbbaa.....', '...aaa.bbbbb.aa.....', '...aa........aa.....', '...cc........cc.....'],
  ['....................', '................h.h.', '................aaa.', '...............aaeaa', '..............aaaaab', '.....wwww....aaaa...', 'c...wwwwwaaaaaaa....', 'cc.wwwwwwaaaaaa.....', '.ccwwcwwwbbbbaa.....', '..cawwcwbbbbbaa.....', '...aaawwbbbb.aa.....', '...aa........aa.....', '...cc........cc.....']],
 drake: [['....bb......', '...bbbb...a.', '..bbbbb..aaa', '.bbbbb..aaea', 'c..aaaaaaaab', 'cc.aaaaaaa..', '.caabbbaa...', '..a.a..a.a..', '..c.c..c.c..', '............'], ['............', '..........a.', '.........aaa', '..bbbb..aaea', 'c.bbaaaaaaab', 'ccbbaaaaaa..', '.cabbbbaa...', '..a.a..a.a..', '..c.c..c.c..', '............']] };

/* ---------------------------------------------------------------------
   2. CORE: save data, stats, drops, effects, pets, quests, server bridge
   Everything new is stored under SAVE.w, so old saves load unchanged and
   the existing local and cloud save paths carry it without any migration.
   --------------------------------------------------------------------- */
const M = window.MWU = { picks: [], ui: {}, stations: [], near: null, pe: null, hall: null };
function WS() { let w = SAVE.w; if (!w || typeof w !== 'object') w = SAVE.w = {};
  if (!w.v) { w.v = 1; }
  for (const k of ['mats', 'gear', 'up', 'eq', 'eggs', 'map', 'q', 'dq', 'wq', 'cnt', 'bian']) if (!w[k] || typeof w[k] !== 'object') w[k] = {};
  if (!Array.isArray(w.pets)) w.pets = []; if (!Array.isArray(w.titles)) w.titles = [];
  for (const ch of ['sam', 'sya']) if (!w.eq[ch]) w.eq[ch] = {};
  w.pid = w.pid || 1; w.pet = w.pet || 0; w.title = w.title || ''; w.pg = w.pg || '';
  return w; }
const rnd01 = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } };
const have = id => WS().mats[id] | 0;
const give = (id, n) => { const w = WS(); w.mats[id] = (w.mats[id] | 0) + (n || 1); };
const owned = id => { const g = GEAR[id]; if (!g) return false; return g.slot === 'sword' ? SAVE.swords.includes(id) : g.slot === 'armor' ? SAVE.armors.includes(id) : !!WS().gear[id]; };
const grant = id => { const g = GEAR[id]; if (!g || owned(id)) return false; if (g.slot === 'sword') SAVE.swords.push(id); else if (g.slot === 'armor') SAVE.armors.push(id); else WS().gear[id] = 1; return true; };
const nameOf = id => MAT[id] ? MAT[id].n : GEAR[id] ? GEAR[id].n : EGG[id] ? TR(...EGG[id].n) : PET[id] ? PET[id].n : id;
const ico = id => MAT[id] ? 'wi:m:' + id : GEAR[id] ? (GEAR[id].slot === 'sword' ? 'sword:' + id : GEAR[id].slot === 'armor' ? 'armor:' + id : 'wi:g:' + id) : EGG[id] ? 'wi:e:' + id : PET[id] ? 'wi:p:' + id : 'info';
const pct = v => Math.round(v * 100) + '%';
const mapSt = i => { const w = WS(); return w.map[i] || (w.map[i] = {}); };
const mapGet = i => WS().map[i] || {};
const inPvpNow = () => !!(G.lvl && MODE(G.lvl.i) === 'duel');
const isWorld = i => !!(STAGES[i] && STAGES[i].w);
const localIdx = () => NET.on ? (NET.role === 'host' ? NET.hi : NET.gi) | 0 : 0;
const me = () => G.players[localIdx()] || G.players[0];
const simHere = () => !(NET.on && NET.role === 'guest');

/* ---------- equipment stats ---------- */
function gearStats(id, lv) { const g = GEAR[id], o = {}; if (!g) return o; lv = lv | 0;
  for (const k in g.st) { const v = g.st[k]; o[k] = FLAT[k] ? v + (lv ? Math.max(Math.ceil(lv / 2), Math.round(v * .07 * lv)) : 0) : +(v * (lv >= 10 ? 1.5 : lv >= 5 ? 1.25 : 1)).toFixed(3); }
  return o; }
function statText(st) { return Object.keys(st).map(k => TR(...STN[k]) + ' ' + (FLAT[k] ? '+' + st[k] : (k === 'burst' || k === 'burn' || k === 'slow' || k === 'psn' || k === 'chain' ? pct(st[k]) : '+' + pct(st[k])))).join(' · '); }
function petPow(p) { const P = PET[p.k], w = WS(), pg = w.pg && owned(w.pg) ? gearStats(w.pg, w.up[w.pg]).pp || 0 : 0; return PPOW[P.t] * (1 + p.lv * .02) * (1 + (p.st | 0) * .15) * (1 + pg); }
const activePet = () => { const w = WS(); return w.pet ? w.pets.find(p => p.u === w.pet) || null : null; };
M.bonus = function (ch) { const w = WS(), B = { atk: 0, def: 0, hp: 0, mp: 0, crit: 0 }, e = SAVE.eq[ch] || {}, e2 = w.eq[ch] || {};
  if (inPvpNow()) return B;                                             /* duels stay on the old, level-synced balance */
  for (const slot of SLOTS) { if (slot === 'pet') continue; const id = slot === 'sword' ? e.sword : slot === 'armor' ? e.armor : e2[slot], g = GEAR[id]; if (!g || !owned(id)) continue;
    const st = gearStats(id, w.up[id]); if (slot === 'sword') st.atk -= g.st.atk; if (slot === 'armor') st.def -= g.st.def; for (const k in st) B[k] = (B[k] || 0) + st[k]; }
  const p = activePet(); if (p && PET[p.k]) { const pw = petPow(p), sk = PET[p.k].sk; B.atkP = pw; B.hpP = pw; if (sk === 'gold') B.gold = (B.gold || 0) + pw * 3; if (sk === 'exp') B.exp = (B.exp || 0) + pw * 3; if (sk === 'guard') B.defP = pw * 2; }
  return B; };
{ const cs0 = window.calcStats;
  window.calcStats = function (ch) { const r = cs0(ch);
    if (inPvpNow()) { const H = HERO[ch]; r.atk = Math.min(r.atk, H.atk + 19 * 1.3 + 26); r.def = Math.min(r.def, 12 + 19 * .3); r.wx = null; return r; }
    const B = M.bonus(ch); r.atk = (r.atk + B.atk) * (1 + (B.atkP || 0)); r.def = (r.def + B.def) * (1 + (B.defP || 0)); r.maxHp = Math.round((r.maxHp + B.hp) * (1 + (B.hpP || 0))); r.maxMp += B.mp; r.crit += B.crit; if (B.ult) r.ultGain *= 1 + B.ult; r.wx = B; return r; }; }
/* bonus gold and experience from gear and pets */
{ const ag0 = window.addGold; window.addGold = function (n) { const p = G.players && G.players[0], B = p && p.s && p.s.wx; if (B && B.gold && n > 0 && G.state === 'play') n = Math.round(n * (1 + B.gold)); return ag0(n); };
  const ge0 = window.gainExp; window.gainExp = function (n) { const p = G.players && G.players[0], B = p && p.s && p.s.wx; if (B && B.exp && n > 0) n = Math.round(n * (1 + B.exp)); return ge0(n); }; }

/* ---------- sprites and icons ---------- */
const SPRC = {};
const pal3 = (col, hi) => { const a = hex(col); return { a, b: hi ? hex(hi) : mul(a, 1.4), c: mul(a, .55), e: OUTL }; };
function matSpr(id) { if (SPRC[id]) return SPRC[id]; const m = MAT[id] || { sh: 'gem', col: '#ffffff' }, p = new PB(10, 10); p.bmp(SHP[m.sh], pal3(m.col), 1, 1); p.outline(OUTL); const c = p.toCanvas(); c.ax = 5; return SPRC[id] = c; }
function petSpr(k) { const key = 'pet_' + k; if (SPRC[key]) return SPRC[key]; const P = PET[k], out = [], big = P.t === 5, rows = big ? PSH.dragon : PSH[P.sh], A = hex(P.col);
  const pal = { a: mat(P.col), b: P.sh === 'fairy' ? mat('#ffffff') : mat(css(mul(A, 1.35))), c: mat(css(mul(A, .6))), w: mat(css(mul(A, .78))), h: hex('#fff0c0'), e: OUTL };
  for (let f = 0; f < 2; f++) { const p = new PB(rows[f][0].length + 2, rows[f].length + 2); p.bmp(rows[f], pal, 1, 1); p.shade(); p.outline(OUTL); out.push(p.toCanvas()); }
  return SPRC[key] = out; }
function shp16(p, rows, col, hi) { const P = pal3(col, hi); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = P[r[x]]; if (c) p.rect(x * 2, y * 2, 2, 2, c); } }); }
IDEF.wi = (p, a) => { const i = a.indexOf(':'), k = a.slice(0, i), id = a.slice(i + 1);
  if (k === 'm' && MAT[id]) shp16(p, SHP[MAT[id].sh], MAT[id].col);
  else if (k === 'g' && GEAR[id]) shp16(p, SHP[GEAR[id].slot], REG[GEAR[id].r].mats[1][2], RCOL[GEAR[id].q]);
  else if (k === 'e' && EGG[id]) shp16(p, SHP.egg, EGG[id].col);
  else if (k === 'p' && PET[id]) p.bmp(PSH[PET[id].sh][0], pal3(PET[id].col, PET[id].sh === 'fairy' ? '#ffffff' : null), 2, 3);
  else shp16(p, SHP[id] || SHP.gem, '#f2b63d'); };

/* ---------- counters and quests ---------- */
function ev(k, n) { const w = WS(); w.cnt[k] = (w.cnt[k] | 0) + (n == null ? 1 : n); }
function qval(k) { const w = WS();
  if (k.startsWith('reg')) { const r = +k.slice(3); let c = 0; for (let m = 0; m < 5; m++) if (mapGet(W0 + r * 5 + m).c) c++; return c; }
  if (k === 'maps' || k === 'full') { let c = 0; for (let i = W0; i < W0 + 50; i++) if (mapGet(i)[k === 'maps' ? 'c' : 'x']) c++; return c; }
  if (k === 'upmax') { let m = 0; for (const id in w.up) if (w.up[id] > m) m = w.up[id]; return m; }
  if (k === 'petdragon') return w.pets.some(p => PET[p.k] && PET[p.k].t === 5) ? 1 : 0;
  if (k === 'goldnow') return SAVE.gold | 0;
  return w.cnt[k] | 0; }
function period(kind) { const w = WS(), key = kind === 'd' ? DQ.key() : BOARD.keys().w, P = kind === 'd' ? w.dq : w.wq, pool = kind === 'd' ? DAILY : WEEKLY;
  if (P.k !== key) { let h = 7; for (const c of key + kind) h = (h * 31 + c.charCodeAt(0)) | 0; const r = mulberry(h), idx = pool.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    P.k = key; P.ids = idx.slice(0, 3); P.b = {}; P.c = {}; for (const i of P.ids) P.b[pool[i][0]] = w.cnt[pool[i][0]] | 0; }
  return P; }
function questList(cat) { const w = WS();
  if (cat === 'daily' || cat === 'weekly') { const kind = cat === 'daily' ? 'd' : 'w', P = period(kind), pool = kind === 'd' ? DAILY : WEEKLY;
    return P.ids.map(i => { const q = pool[i]; return { id: kind + ':' + i, cat, n: q[1], tx: q[2].map(s => s.replace('{n}', q[1])), rw: q[3], p: Math.max(0, Math.min(q[1], (w.cnt[q[0]] | 0) - (P.b[q[0]] | 0))), done: !!P.c[i] }; }); }
  return QUEST.filter(q => q.cat === cat).map(q => Object.assign({}, q, { p: Math.min(q.n, qval(q.ev)), done: !!w.q[q.id] })); }
function rewardText(rw) { const o = []; if (rw.gold) o.push(rw.gold + ' gold'); if (rw.exp) o.push(rw.exp + ' EXP'); for (const id in rw.mats || {}) o.push(rw.mats[id] + '× ' + nameOf(id)); if (rw.egg) o.push(TR(...EGG[rw.egg].n)); if (rw.item) o.push(nameOf(rw.item)); if (rw.title) o.push(TR('Title: ', 'Gelar: ') + TR(...TITLES[rw.title])); return o.join(', '); }
function reward(rw) { const w = WS(); if (rw.gold) { SAVE.gold += rw.gold; SAVE.stats.gold += rw.gold; } if (rw.exp) try { gainExp(rw.exp); } catch (e) { SAVE.exp += rw.exp; }
  for (const id in rw.mats || {}) give(id, rw.mats[id]); if (rw.egg) w.eggs[rw.egg] = (w.eggs[rw.egg] | 0) + 1; if (rw.item) grant(rw.item);
  if (rw.title && !w.titles.includes(rw.title)) { w.titles.push(rw.title); if (!w.title) w.title = rw.title; } if (rw.ach) try { unlockAch(rw.ach); } catch (e) {} }
function claim(id) { const w = WS(); let q;
  if (id[1] === ':' && (id[0] === 'd' || id[0] === 'w')) { const kind = id[0], i = +id.slice(2), P = period(kind); q = questList(kind === 'd' ? 'daily' : 'weekly').find(x => x.id === id); if (!q || q.done || q.p < q.n) return false; P.c[i] = 1; }
  else { q = QUEST.find(x => x.id === id); if (!q || w.q[id] || qval(q.ev) < q.n) return false; w.q[id] = 1; }
  reward(q.rw); saveGame(); AU.sfx('check'); UI.note('item', { t: TR('Quest reward', 'Hadiah quest'), s: rewardText(q.rw), ic: 'scroll' }); return true; }
const claimable = cat => questList(cat).filter(q => !q.done && q.p >= q.n).length;

/* ---------- server bridge (Cloud Functions). Falls back to the device when the functions are not deployed ---------- */
const SRV = { F: null, fn: null, down: 0, region: 'asia-southeast1',
  async call(name, data) { if (!CLOUD.user || !CLOUD.app || !navigator.onLine || Date.now() < this.down) return null;
    try { if (!this.fn) { this.F = await import('https://www.gstatic.com/firebasejs/' + FB_VER + '/firebase-functions.js'); this.fn = this.F.getFunctions(CLOUD.app, this.region); }
      const r = await Promise.race([this.F.httpsCallable(this.fn, name)(data || {}), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))]); return r && r.data || null; }
    catch (e) { const c = (e && e.code) || ''; if (c !== 'functions/failed-precondition' && c !== 'functions/resource-exhausted') this.down = Date.now() + 10 * 60000; console.warn('[MWU] server', name, c || e.message); return c ? { err: c } : null; } } };
M.SRV = SRV;

/* ---------- material drops ---------- */
function dropAt(x, y, id, n) { for (let i = 0; i < n; i++) M.picks.push({ id, x, y: y - 6, vx: rnd(-1.5, 1.5), vy: rnd(-3.6, -1.8), t: 0, w: 6, h: 6 }); }
function dropsFor(c, x, y) { const L = G.lvl; if (!L || MODE(L.i) === 'duel' || MODE(L.i) === 'lobby') return;
  const r = c.wr != null ? c.wr : STORYREG[L.i]; if (r == null) return; const p = G.players[0], B = (p && p.s && p.s.wx) || {}, mb = 1 + (B.mat || 0), big = c.boss || c.dragon;
  const a = 'm' + r + 'a', b = 'm' + r + 'b', cc = 'm' + r + 'c';
  if (big) { dropAt(x, y, a, 4); dropAt(x, y, b, 3); dropAt(x, y, cc, c.wfinal ? 2 : 1); }
  else if (c.mini) { dropAt(x, y, a, 3); dropAt(x, y, b, 2); if (chance(.3 * mb)) dropAt(x, y, cc, 1); }
  else if (c.champ) { dropAt(x, y, a, 2); if (chance(.45 * mb)) dropAt(x, y, b, 1); }
  else { if (chance(.32 * mb)) dropAt(x, y, a, 1); if (chance(.07 * mb)) dropAt(x, y, b, 1); } }
M.onKill = function (e) { const c = e.c; ev('kill'); if (c.champ) ev('champ'); dropsFor(c, e.x, e.y);
  const pt_ = activePet(); if (pt_ && c.exp) petExp(pt_, c.exp * .5);
  for (const p of G.players) { const B = p.s && p.s.wx; if (B && B.mpk && p.alive) p.mp = Math.min(p.s.maxMp, p.mp + B.mpk); } };
{ const die0 = Enemy.prototype.die; Enemy.prototype.die = function (o) { die0.call(this, o); try { M.onKill(this); } catch (e) { console.error('[MWU] kill', e); } }; }
function collect(k) { give(k.id, 1); ev('mat'); const s = G.stats; if (s) { s.wm = s.wm || {}; s.wm[k.id] = (s.wm[k.id] | 0) + 1; } }
function updPicksW() { const P = M.picks, L = G.lvl; for (let i = P.length - 1; i >= 0; i--) { const k = P[i]; k.t++; k.vy += .22; let near = null, nd = 1e9;
    for (const p of G.players) if (p.alive) { const d = Math.hypot(p.x - k.x, p.y - 10 - k.y); if (d < nd) { nd = d; near = p; } }
    if (near && k.t > 18 && nd < 56) { k.vx += (near.x - k.x) * .03; k.vy += (near.y - 10 - k.y) * .03; k.x += k.vx; k.y += k.vy; k.vx *= .85; k.vy *= .85; } else { k.vx *= .97; moveEnt(k); if (k.onGround) { k.vy = 0; k.vx *= .7; } }
    if (near && k.t > 10 && nd < 14) { collect(k); AU.sfx('coin'); label('+' + MAT[k.id].n.toUpperCase(), k.x, k.y - 10, MAT[k.id].col); P.splice(i, 1); }
    else if (k.t > 1500 || k.y > L.h * 16 + 40) { collect(k); P.splice(i, 1); } } }      /* loot that falls out of reach is collected, never lost */
M.sweep = function () { for (const k of M.picks) collect(k); M.picks = []; };

/* ---------- weapon and gear effects on hit (called from the player's attack) ---------- */
M.onHit = function (pl, e, d, crit, a) { const P = pl.s && pl.s.wx; if (!P || !e || e.st === 'dead') return;
  if (P.ls) pl.hp = Math.min(pl.s.maxHp, pl.hp + Math.max(1, Math.round(d * P.ls)));
  if (P.holy && crit) { pl.hp = Math.min(pl.s.maxHp, pl.hp + Math.round(pl.s.maxHp * P.holy)); sparks(pl.x, pl.y - 14, 6, 'heal', 1.4); }
  if (P.burn && chance(P.burn)) e.burn = Math.max(e.burn | 0, 150);
  if (P.slow && chance(P.slow)) { e.slow = Math.max(e.slow | 0, 140); sparks(e.x, e.y - e.h / 2, 3, 'ice', 1.2); }
  if (P.psn && chance(P.psn)) { e.psn = 240; e.psd = Math.max(1, Math.round(pl.s.atk * .1)); sparks(e.x, e.y - e.h / 2, 4, 'green', 1.2); }
  if (a && a.chain) return;
  if (P.chain && chance(P.chain)) { let n = 0; for (const o of G.enemies) { if (o === e || o.st === 'dead' || o.gone || Math.hypot(o.x - e.x, o.y - e.y) > 80) continue; try { o.hit({ dmg: Math.max(1, Math.round(d * .6)), kx: 0, ky: -1, chain: 1, src: pl }); } catch (er) {} sparks(o.x, o.y - o.h / 2, 8, 'gold', 2.4); if (++n >= 2) break; } if (n) AU.sfx('bolt'); }
  if (P.burst) { pl._wb = (pl._wb | 0) + 1; if (pl._wb % 6 === 0) { ring(e.x, e.y - e.h / 2, 'fire'); AU.sfx('fire'); for (let i = 0; i < 10; i++) fireP(e.x + rnd(-20, 20), e.y - rnd(0, 20), 1, 'fire', 2);
      for (const o of G.enemies) { if (o.st === 'dead' || o.gone || Math.hypot(o.x - e.x, o.y - e.y) > 52) continue; try { o.hit({ dmg: Math.max(1, Math.round(pl.s.atk * P.burst)), kx: (o.x > e.x ? 1 : -1) * 2, ky: -2, chain: 1, src: pl }); } catch (er) {} } } } };
/* champions that can dodge */
{ const hit0 = Enemy.prototype.hit; Enemy.prototype.hit = function (o) { const c = this.c;
    if (c.evade && o && o.src && !o.heavy && !o.chain && this.st !== 'stun' && this.st !== 'dead' && this.st !== 'intro' && (this.evT | 0) < G.time && chance(c.evade)) { this.evT = G.time + 100; this.vx = (this.x >= o.src.x ? 1 : -1) * 3.4; this.vy = -2.4; this.onGround = false; num(this.x, this.y - this.h - 4, 'DODGE', '#9ae8ff'); return 0; }
    return hit0.call(this, o); }; }
function updPoison() { for (const e of G.enemies) { if (!(e.psn > 0) || e.st === 'dead' || e.gone) continue; e.psn--; if (G.time % 4 === 0) pt(e.x + rnd(-4, 4), e.y - rnd(2, e.h), 0, -.4, 14, PC.green, 1, 0, 1);
    if (e.psn % 30 === 0) { const d = e.psd | 0 || 1; if (e.hp - d > 1 || !(e.c.boss || e.c.dragon)) { e.hp -= d; num(e.x, e.y - e.h, d, '#8ae04a'); if (e.hp <= 0 && !e.c.dragon) { e.hp = 0; try { e.die({ kx: 0, ky: 0 }); } catch (er) {} } } } } }

/* ---------- pets ---------- */
const petNeed = lv => 40 + lv * 30;
function petExp(p, n) { const w = WS(), pg = w.pg && owned(w.pg) ? gearStats(w.pg, w.up[w.pg]).pxp || 0 : 0; if (p.lv >= PMAX) return; p.xp = (p.xp || 0) + n * (1 + pg);
  let up = 0; while (p.lv < PMAX && p.xp >= petNeed(p.lv)) { p.xp -= petNeed(p.lv); p.lv++; up = 1; }
  if (up) { const o = me(); if (o) { label('PET LV ' + p.lv, o.x, o.y - 46, '#7af0ff'); for (const q of G.players) q.refresh(); } AU.sfx('check'); } }
function hatch(type) { const E = EGG[type], w = WS(); if (!E || (w.eggs[type] | 0) < 1) return null; w.eggs[type]--;
  let r = rnd01() * 100, tier = 0; for (let i = 0; i < 6; i++) { if (r < E.odds[i]) { tier = i; break; } r -= E.odds[i]; }
  const pool = Object.keys(PET).filter(k => PET[k].t === tier), k = pool[Math.floor(rnd01() * pool.length)], p = { u: w.pid++, k, lv: 1, xp: 0, st: 0 }; if (type === 'dragon' && (w.vegg | 0) > 0) { w.vegg--; p.v = 1; }
  w.pets.push(p); if (!w.pet) w.pet = p.u; ev('hatch'); if (tier >= 4) ev('hatchleg'); saveGame(); return p; }
const starCost = p => { const t = PET[p.k].t, s = p.st | 0, R = {}; R['m' + Math.min(9, t * 2) + 'b'] = 2 + s * 2; if (t >= 3) R['m' + Math.min(9, t * 2 - 1) + 'c'] = 1 + (s >> 1); return { mats: R, gold: 400 * (s + 1) * (t + 1) }; };
function petTick() { const o = me(), p = activePet(); if (!o || !p || !PET[p.k]) { M.pe = null; return; } const P = PET[p.k];
  let e = M.pe; if (!e || e.u !== p.u) e = M.pe = { u: p.u, x: o.x - 14, y: o.y - 20, cd: 90, hl: 300, face: 1 };
  const tx = o.x - o.face * 16, ty = o.y - 20 + Math.sin(G.time * .09) * 2.5 - (P.sh === 'blob' || P.sh === 'quad' || P.sh === 'golem' ? -9 : 0);
  if (Math.abs(tx - e.x) > 240) { e.x = tx; e.y = ty; } e.x += (tx - e.x) * .09; e.y += (ty - e.y) * .09; e.face = o.face;
  if (!o.alive || MODE(G.lvl.i) === 'duel' || !simHere()) return; const pw = petPow(p), sk = P.sk;
  if (sk === 'heal') { if (--e.hl <= 0) { e.hl = 480; if (o.hp < o.s.maxHp) { o.hp = Math.min(o.s.maxHp, o.hp + Math.round(o.s.maxHp * (.03 + pw * .1))); sparks(o.x, o.y - 14, 8, 'heal', 1.5); } } return; }
  if (sk !== 'bite' && sk !== 'fire' && sk !== 'ice' && sk !== 'bolt') return; if (--e.cd > 0) return;
  const R = sk === 'bite' ? 74 : 120; let best = null, bd = R; for (const q of G.enemies) { if (q.st === 'dead' || q.gone || q.st === 'intro' || !q.act && !q.c.boss) continue; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; best = q; } }
  if (!best) { e.cd = 20; return; } e.cd = sk === 'bite' ? 110 : P.t === 5 ? 120 : 170;
  const dmg = Math.max(1, Math.round(o.s.atk * (sk === 'bite' ? .5 + pw * 2 : .9 + pw * 3))), pal = sk === 'fire' ? 'fire' : sk === 'ice' ? 'ice' : sk === 'bolt' ? 'gold' : 'spark', bx = best.x, by = best.y - best.h / 2;
  for (let i = 0; i <= 6; i++) pt(e.x + (bx - e.x) * i / 6, e.y + (by - e.y) * i / 6, rnd(-.3, .3), rnd(-.3, .3), 12, PC[pal], 2, 0, 1);
  try { best.hit({ dmg, kx: (bx > o.x ? 1 : -1) * 1.5, ky: -1, chain: 1, src: o }); } catch (er) {}
  if (sk === 'fire') best.burn = Math.max(best.burn | 0, 150); else if (sk === 'ice') best.slow = Math.max(best.slow | 0, 140);
  else if (sk === 'bolt') { let n = 0; for (const q of G.enemies) { if (q === best || q.st === 'dead' || q.gone || Math.hypot(q.x - bx, q.y - best.y) > 70) continue; try { q.hit({ dmg: Math.round(dmg * .5), kx: 0, ky: -1, chain: 1, src: o }); } catch (er) {} sparks(q.x, q.y - q.h / 2, 6, 'gold', 2); if (++n >= 2) break; } }
  AU.sfx(sk === 'bite' ? 'hit' : sk === 'bolt' ? 'bolt' : sk === 'ice' ? 'ice' : 'fire'); }
function petDraw(c) { const e = M.pe, p = activePet(); if (!e || !p || !PET[p.k]) return; const P = PET[p.k], S = petSpr(p.k)[(G.time >> 3) & 1], w = S.width, h = S.height, x = Math.round(e.x), y = Math.round(e.y);
  if (P.t >= 4 && SAVE.set.q > 0 && SPR.glow && SPR.glow.gold) { const g = SPR.glow[P.sk === 'ice' ? 'ice' : 'fire'] || SPR.glow.gold; if (g && g.s) { c.globalAlpha = .45 + Math.sin(G.time * .1) * .12; c.globalCompositeOperation = 'lighter'; c.drawImage(g.s, x - g.s.ax, y - g.s.ay); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
  if (P.t === 5 && G.time % 6 === 0 && G.state === 'play') pt(e.x + rnd(-5, 5), e.y + 4, rnd(-.2, .2), rnd(-.6, -.1), 16, PC[P.sk === 'ice' ? 'ice' : P.sk === 'bolt' ? 'dark' : 'fire'], 1, 0, 1);
  c.save(); c.translate(x, y); if (e.face < 0) c.scale(-1, 1); c.drawImage(S, -(w >> 1), -(h >> 1)); c.restore(); }

/* ---------- Dragon Egg: 35% after a dragon falls. Rolled on the server when it is available ---------- */
async function dragonRoll(key) { const w = WS(); let win, src = 'loc';
  const r = await SRV.call('rollDragonEgg', { boss: String(key).slice(0, 40), map: G.lvl ? G.lvl.i : -1 });
  if (r && typeof r.win === 'boolean') { win = r.win; src = 'srv'; } else if (r && r.err === 'functions/resource-exhausted') { UI.note('info', { t: TR('Dragon Egg', 'Telur Naga'), s: TR('The server already rolled for you a moment ago.', 'Server baru saja mengundi untukmu.'), ic: 'wi:e:dragon' }); return; }
  else win = rnd01() < DRAGON_EGG_CHANCE;
  ev('droll'); if (win) { w.eggs.dragon = (w.eggs.dragon | 0) + 1; if (src === 'srv') w.vegg = (w.vegg | 0) + 1; ev('degg'); AU.sfx('levelup');
    UI.note('legend', { t: TR('DRAGON EGG!', 'TELUR NAGA!'), s: TR('The dragon left an egg behind. Hatch it at the Egg Shop.', 'Sang naga meninggalkan telur. Tetaskan di Toko Telur.'), ic: 'wi:e:dragon' }); }
  else UI.note('info', { t: TR('No egg this time', 'Belum ada telur'), s: TR('Each dragon slain has a 35% chance to leave an egg.', 'Tiap naga yang dikalahkan punya peluang 35% meninggalkan telur.'), ic: 'wi:e:dragon' });
  saveGame(); }
M.dragonRoll = dragonRoll;

/* ---------- Bian, the mysterious merchant: 10% when you enter the lobby, at most one draw per 5 minutes ---------- */
function bianStock(seed) { const r = mulberry(seed || 1), idx = BIAN_GOODS.map((_, i) => i).filter(i => !(BIAN_GOODS[i][0] === 'g' && owned(BIAN_GOODS[i][1])));
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const o = {}; idx.slice(0, 4).forEach(i => { o[i] = BIAN_GOODS[i][3]; }); return o; }
async function bianCheck() { const w = WS(), B = w.bian, now = Date.now();
  if (B.until > now && B.stock) return true; if (B.last && now - B.last < BIAN_GAP && now >= B.last) return false;
  B.last = now; let here, seed, stock = null; const r = await SRV.call('bianVisit', {});
  if (r && typeof r.here === 'boolean') { here = r.here; seed = r.seed | 0; stock = r.stock || null; B.src = 'srv'; } else { here = rnd01() < BIAN_CHANCE; seed = (rnd01() * 2147483647) | 0; B.src = 'loc'; }
  ev('bianroll'); if (here) { B.until = now + BIAN_STAY; B.seed = seed; B.stock = stock || bianStock(seed); ev('bianmeet'); } else { B.until = 0; B.stock = null; }
  saveGame(); return here; }
const bianHere = () => { const B = WS().bian; return B.until > Date.now() && !!B.stock; };
async function bianBuy(i) { const w = WS(), B = w.bian, g = BIAN_GOODS[i]; if (!bianHere() || !g || !(B.stock[i] > 0)) return 'gone'; if (SAVE.gold < g[2]) return 'gold'; if (g[0] === 'g' && owned(g[1])) return 'own';
  if (B.src === 'srv') { const r = await SRV.call('bianBuy', { i, seed: B.seed }); if (!r || r.ok !== true) return r && r.err ? 'srv' : 'srv'; }
  if (SAVE.gold < g[2] || !(B.stock[i] > 0)) return 'gold'; SAVE.gold -= g[2]; B.stock[i]--; if (g[0] === 'g') grant(g[1]); else if (g[0] === 'e') w.eggs[g[1]] = (w.eggs[g[1]] | 0) + 1; else give(g[1], 1);
  ev('bianbuy'); saveGame(); return 'ok'; }

/* ---------- Hall of Legends data: written by the server, read-only here ---------- */
async function hallLoad(force) { if (!force && M.hall && Date.now() - M.hall.t < 60000) return M.hall; const H = { t: Date.now(), legends: [], state: null, cur: { overall: [], pvp: [], boss: [] }, src: 'none' };
  if (CLOUD.db && CLOUD.m) { const m = CLOUD.m;
    try { const a = await m.getDoc(m.doc(CLOUD.db, 'hall', 'legends')); if (a.exists()) { H.legends = a.data().list || []; H.src = 'srv'; } const b = await m.getDoc(m.doc(CLOUD.db, 'hall', 'state')); if (b.exists()) { H.state = b.data(); H.src = 'srv'; } } catch (e) {}
    for (const [cat, f] of [['overall', 'lvl'], ['pvp', 'pvp'], ['boss', 'boss']]) try { const s = await m.getDocs(m.query(m.collection(CLOUD.db, 'board'), m.orderBy(f, 'desc'), m.limit(6))); H.cur[cat] = s.docs.map(d => ({ uid: d.id, name: String(d.data().name || 'Hunter').slice(0, 24), ch: d.data().ch === 'sya' ? 'sya' : 'sam', v: d.data()[f] | 0 })).filter(x => x.v > 0 && !BOARD.own(x.uid)).slice(0, 3); } catch (e) {} }
  try { const u = CLOUD.user && CLOUD.user.uid, w = WS(); if (u) for (const l of H.legends) if (l.uid === u && l.tk && TITLES[l.tk] && !w.titles.includes(l.tk)) { w.titles.push(l.tk); saveGame(); } } catch (e) {}
  M.hall = H; return H; }
const HCAT = [['overall', 'Overall', 'legend'], ['pvp', 'PvP', 'pvpgm'], ['boss', 'Boss Slayer', 'bossking']];

/* ---------------------------------------------------------------------
   3. WORLD: monsters, 50 maps, lobby, Hall of Legends, per-frame logic
   --------------------------------------------------------------------- */
const reg = (k, en, id) => { LOC.en[k] = en; LOC.id[k] = id == null ? en : id; };
Object.assign(DPAL, {
  gold: { B: ['#c8922a', '#ffd86a', '#7a5210'], B2: '#9a6a18', BL: ['#fff0c0', '#ffffff', '#c8a860'], HN: ['#5a3a1a', '#8a6a3a', '#2a1808'], G: '#ffffff', DK: '#3a2408', EYE: '#7af0ff', EYE2: '#2a9ae0', M1: '#5a2a08', M2: '#ffd060', GL: '#ffe89a' },
  storm: { B: ['#3a6ac8', '#8ac8ff', '#1a2a6a'], B2: '#2a4a98', BL: ['#ffe27a', '#ffffff', '#c8a040'], HN: ['#e8f0ff', '#ffffff', '#8a9ac0'], G: '#ffe27a', DK: '#0e1430', EYE: '#ffe040', EYE2: '#ffffff', M1: '#10204a', M2: '#8ae8ff', GL: '#b0e8ff' },
  void: { B: ['#3a1a6a', '#7a4ad0', '#1a0a38'], B2: '#2a1250', BL: ['#c8a040', '#ffe27a', '#7a5a1a'], HN: ['#e0d0ff', '#ffffff', '#8a70c0'], G: '#ffd060', DK: '#0e0420', EYE: '#ff5a2a', EYE2: '#ffd040', M1: '#1a0630', M2: '#c060ff', GL: '#d090ff' } });
window.DRGX = window.DRGX || {};

/* ---------- monsters: every region has its own named variants, champions, mini bosses and bosses ---------- */
const BHP = r => Math.round(700 * HS[r] * 1.25), BDM = r => Math.round(16 * DS[r]);
REG.forEach((R, r) => { const hs = HS[r], ds = DS[r], gs = 1 + .5 * r;
  const put = (key, base, n, o, f) => { const b = ENEMY[base], e = Object.assign({}, b, { n, wr: r, wb: base }, f || {});
    e.hp = o.hp || Math.round(b.hp * hs * (o.hpM || 1)); e.dmg = o.dmg || Math.round(b.dmg * ds * (o.dmgM || 1)); e.exp = Math.round((o.xp || b.exp * hs) * (o.xpM || 1)); e.gold = Math.round((o.gd || b.gold * gs) * (o.xpM || 1));
    if (r > 0 && e.art && e.art.indexOf('@') < 0) e.art = e.art + '@' + r; ENEMY[key] = e; reg('en.' + key, n); if (e.boss && !e.dragon && MOVES[base]) MOVES[key] = MOVES[base]; return e; };
  R.pool.forEach((b, j) => { put('w' + r + '_' + b, b, R.nm[j], {});
    const A = AFFIX[(r + j) % AFFIX.length], x = A[1], B0 = ENEMY[b], f = { champ: 1, elite: '#ffe27a' };
    if (x.spdM && B0.spd) f.spd = +(B0.spd * x.spdM).toFixed(2); if (x.cdm) f.cdm = x.cdm; if (x.armor) f.armor = 1; if (x.block) f.block = Math.max(B0.block || 0, x.block); if (x.evade) f.evade = x.evade;
    if (B0.atk && B0.range && B0.atk[0].box) f.atk = B0.atk.concat([Object.assign({}, B0.atk[0], { lunge: (B0.atk[0].lunge || 1) + 3, rng: [30, 95], cd: 100, knock: 1 })]);
    put('w' + r + '_' + b + '_c', b, A[0] + ' ' + R.nm[j], { hpM: 2.2 * (x.hpM || 1), dmgM: 1.15 * (x.dmgM || 1), xpM: 3 }, f); });
  put('w' + r + '_mini', R.mini[0], R.mini[1], { hp: Math.round(BHP(r) * .3), xp: 70 * hs, gd: 50 * gs }, { mini: 1 });
  put('w' + r + '_guard', R.guard[0], R.guard[1], { hp: Math.round(BHP(r) * .48), dmgM: 1.1, xp: 110 * hs, gd: 80 * gs }, { mini: 1, elite: '#ff8a50' });
  if (R.sub) { const dr = !!ENEMY[R.sub[0]].dragon; put('w' + r + '_sub', R.sub[0], R.sub[1], { hp: Math.round(BHP(r) * (dr ? .85 : .72)), dmg: Math.round(BDM(r) * .9), xp: 160 * hs, gd: 120 * gs }, Object.assign({ elite: undefined, dn: R.sub[1].split(',')[0].toUpperCase() }, dr ? { pal: r === 8 ? 'storm' : 'gold', gm: .85 } : {})); }
  const dr = !!ENEMY[R.boss[0]].dragon, fin = r === 9;
  put('w' + r + '_boss', R.boss[0], R.boss[1], { hp: fin ? 34000 : Math.round(BHP(r) * (dr ? 1.3 : 1)), dmg: fin ? 92 : BDM(r), xp: 260 * hs, gd: 200 * gs }, Object.assign({ wfinal: 1, elite: undefined, dn: R.boss[1].split(',')[0].toUpperCase() }, dr ? { pal: fin ? 'void' : 'silver', gm: fin ? .55 : .75, rain: 1, dmus: fin ? 1 : 0, phases: fin ? 4 : 3 } : {})); });
reg('en.w7_shade', 'Shade', 'Bayangan'); ENEMY.w7_shade = Object.assign({}, ENEMY.w7_assassin, { n: 'Shade', hp: Math.round(ENEMY.w7_assassin.hp * .5), exp: 0, gold: 0, elite: '#6040c0', shade: 1 });

/* ---------- map generator: region style + map profile + seeded layout, so both co-op players build the same map ---------- */
const BAGX = [['plain', 'plats'], ['trap', 'trap', 'ladder'], ['trap', 'spikes', 'steps'], ['gap', 'trap', 'hop'], ['spikes', 'fight', 'plain'], ['trap', 'gap', 'bridge'], ['tower', 'tower', 'trap'], ['fight', 'hop', 'spikes'], ['hop', 'hop', 'bridge', 'tower'], ['fight', 'trap', 'bridge', 'tower']];
const PROF = [['plain', 'plain'], ['hop', 'gap'], ['trap', 'spikes'], ['tower', 'ladder', 'fight'], ['fight', 'fight']];
function hiddenRoom(b, dx) { const x0 = b.sx + dx; for (let i = 0; i < 6; i++) for (let j = 1; j <= 3; j++) b.set(x0 + i, b.g - j, 1); for (let i = 1; i < 5; i++) for (let j = 1; j <= 2; j++) b.set(x0 + i, b.g - j, 0); b.set(x0, b.g - 1, 6); b.set(x0, b.g - 2, 6); b.o.chests.push({ kind: 'legend', x: (x0 + 3) * 16 + 8, y: b.g * 16, loot: {}, wh: 1 }); }
function genMap(b, r, m) { const R = REG[r], rng = b.rng, ri = (a, c) => a + Math.floor(rng() * (c - a + 1)), pk = a => a[Math.floor(rng() * a.length)], E = k => 'w' + r + '_' + k;
  const fly = k => ENEMY[k].fly || ENEMY[k].hover, gapK = R.gap === 'spike' ? 'spike' : 'water', dens = (m > 1 ? 1 : 0) + (r > 5 ? 1 : 0);
  const foe = (dx, dy) => { const k = pk(R.pool); b.e(E(k), dx, (dy || 0) + (fly(k) ? ri(3, 5) : 0)); }, foes = (n, a, c, dy) => { for (let i = 0; i < n; i++) foe(ri(a, c), dy); };
  const champ = dx => { const k = R.pool[(m + r) % R.pool.length]; b.e(E(k) + '_c', dx, fly(k) ? 4 : 0); }, lootG = () => ({ gold: Math.round((30 + ri(0, 30)) * (1 + r * .6)) });
  const trapK = R.mech === 'arrows' ? 'arrow' : (r === 2 || r === 3) ? 'drop' : (r === 5 || r === 9) ? 'jet' : r === 6 ? pk(['jet', 'drop']) : pk(['jet', 'drop', 'arrow']);
  const S = {
    plain() { b.flat(ri(12, 16)); foes(1 + dens, 4, 11); if (rng() < .6) b.pot(ri(1, 3)); if (rng() < .4) b.crate(ri(8, 11)); },
    steps() { const up = rng() < .5; for (let i = 0; i < 3; i++) { if (up && b.g > 10) b.up(1); else if (!up && b.g < 15) b.down(1); b.flat(ri(5, 7)); if (rng() < .8) foe(ri(2, 4)); } },
    gap() { b.flat(ri(8, 10)); foes(1 + dens, 3, 7); b.gap(ri(3, 4), gapK); b.flat(ri(8, 11)); foes(1, 3, 7); },
    hop() { b.flat(6); const n = ri(2, 3); for (let i = 0; i < n; i++) { b.gap(5, gapK).plat(1, 1, 3); b.flat(ri(3, 5)); if (rng() < .5) foe(1); } b.flat(6); foes(1 + dens, 1, 4); },
    plats() { b.flat(ri(14, 16)); b.plat(3, 3, 4); foes(1 + dens, 3, 12); if (rng() < .7) b.chest('wood', 5, lootG(), 3); else b.crate(5, 3); if (rng() < .5) b.plat(9, 5, 3); },
    ladder() { b.flat(16); b.ladder(11, 5).plat(12, 5, 4); b.chest(rng() < .35 ? 'gold' : 'wood', 14, Object.assign(lootG(), rng() < .5 ? { potion: 1 } : {}), 5); foes(1 + dens, 2, 9); },
    spikes() { b.flat(ri(12, 14)); b.spikes(ri(3, 5), 2); if (rng() < .5) b.spikes(9, 2); foes(1 + dens, 6, 8); },
    trap() { b.flat(ri(14, 16)); if (trapK === 'arrow') { b.trap('arrow', 13, 1, { dir: -1 }); if (rng() < .5) b.trap('arrow', 1, 2, { dir: 1 }); } else if (trapK === 'drop') { b.trap('drop', ri(3, 5), 6); b.trap('drop', ri(8, 11), 6); } else { b.trap('jet', ri(3, 5)); b.trap('jet', ri(8, 11)); } foes(1 + dens, 5, 9); },
    fight() { b.flat(18); champ(11); foes(1 + dens, 5, 15); b.pot(2); },
    tower() { b.flat(5); let u = 0; for (let i = 0; i < 3; i++) { if (b.g > 10) { b.up(2); u++; } b.flat(ri(4, 6)); if (rng() < .7) foe(ri(1, 3)); } for (; u > 0; u--) { b.down(2); b.flat(ri(4, 5)); if (rng() < .5) foe(2); } },
    bridge() { b.flat(5); for (let i = 0; i < 3; i++) { b.gap(3, gapK); b.flat(ri(2, 3)); } b.flat(6); foes(1 + dens, 1, 4); },
    hidden() { b.flat(14); hiddenRoom(b, 7); foe(3); if (dens > 0) foe(12); } };
  const bag = ['plain', 'plain', 'steps', 'gap', 'plats', 'ladder', 'spikes', 'trap', 'fight'].concat(BAGX[r], PROF[m]);
  const run = (n, lim) => { let last = ''; for (let i = 0; i < n && b.x < lim; i++) { let k; do k = pk(bag); while (k === last); last = k; S[k](); } };
  const n = 4 + (m >> 1) + (r > 4 ? 1 : 0), hidA = rng() < .5, end = m === 4 ? 'boss' : m === 2 && R.sub ? 'sub' : 'guard', big = ENEMY[E(end)].dragon;
  b.flat(12).sign(4); run(n, 135); if (hidA) S.hidden();
  b.flat(6).cp(3); b.arena(28, 'mini', E('mini')); b.flat(8); b.pot(3); b.pot(5);
  run(n, 300); if (!hidA) S.hidden(); S.fight();
  b.flat(6).cp(3); b.arena(big ? 40 : end === 'guard' ? 30 : 34, 'boss', E(end)); b.flat(8); }

/* ---------- the 50 maps ---------- */
REG.forEach((R, r) => { for (let m = 0; m < 5; m++) { const i = W0 + r * 5 + m, end = m === 4 ? 'boss' : m === 2 && R.sub ? 'sub' : 'guard', bk = 'w' + r + '_' + end;
    STAGES[i] = { name: R.maps[m], mode: 'world', w: 1, r, m, tier: Math.round(r * 1.5 + m * .3), art: R.art, music: R.music, mini: 'w' + r + '_mini', boss: bk, pool: [ENEMY[bk].wb, ENEMY['w' + r + '_mini'].wb, ENEMY['w' + r + '_guard'].wb].map(k => k === 'grukk' ? 'goblin' : k === 'arachne' ? 'spider' : '').filter(Boolean).concat(r === 7 ? ['w7_shade'] : []), wl: (r + 1) + '-' + (m + 1), line: R.n };
    if (R.theme) STAGES[i].theme = R.theme; if (R.bg) STAGES[i].bgTint = R.bg; if (ENEMY[bk].pal && ENEMY[bk].pal !== 'silver' && ENEMY[bk].pal !== 'red') STAGES[i].dpal = ENEMY[bk].pal;
    SCRIPT[i] = b => genMap(b, r, m); reg('st.' + i, R.maps[m]); reg('st.' + i + '.l', R.n + ' ' + (r + 1) + '-' + (m + 1) + (R.mech ? '. ' + MECH[R.mech][0] + '.' : '.'), R.idn + ' ' + (r + 1) + '-' + (m + 1) + (R.mech ? '. ' + MECH[R.mech][1] + '.' : '.')); } });
/* one equipment piece is hidden in each map (found in its secret room) */
REG.forEach((R, r) => { const items = Object.values(GEAR).filter(g => g.r === r && !g.bian && g.slot !== 'sword' && g.slot !== 'armor').sort((a, b) => a.q - b.q); for (let m = 0; m < 5; m++) if (items[m] && items[m].q <= 3) STAGES[W0 + r * 5 + m].gift = items[m].id; });
const TOWN = { key: 'town', name: 'Lobby', style: 'brick', fill: ['#6a6a7a', '#56566a', '#80809a'], cap: ['#8a8aa0', '#b0b0c8', '#5a5a70'], capH: 3, plat: ['#9a6a3e', '#c89058', '#5e3a22'], liquid: ['#3a8ad8', '#a8e0ff', '#2458a8'], dark: 0, amb: '#ffffff', weather: 'leaf', deco: ['flower', 'flower2', 'bush', 'grass', 'grass'] };
const MARBLE = { key: 'hall', name: 'Hall of Legends', style: 'brick', fill: ['#d8d0c0', '#b8b0a0', '#f0e8d8'], cap: ['#ffd060', '#fff0a0', '#c8922a'], capH: 3, plat: ['#c8a040', '#ffe27a', '#7a5a1a'], liquid: ['#3a8ad8', '#a8e0ff', '#2458a8'], dark: 0, amb: '#ffffff', weather: 'dust', deco: ['flower', 'crystal'] };
STAGES[LOBBY] = { name: 'Lobby World', mode: 'lobby', art: 0, music: 'title', boss: 'grukk', tier: 0, theme: TOWN, wl: 'LOBBY', line: '' };
STAGES[HALL] = { name: 'Hall of Legends', mode: 'hall', art: 4, music: 'title', boss: 'grukk', tier: 0, theme: MARBLE, bgTint: { m: [1.5, 1.3, .9], sat: .5, add: [30, 24, 8] }, wl: 'HALL', line: '' };
SCRIPT[LOBBY] = b => { b.flat(48).plat(25, 3, 4); b.flat(40).plat(15, 3, 4); b.flat(40).plat(10, 3, 4); };
SCRIPT[HALL] = b => { b.flat(98); };
reg('st.' + LOBBY, 'Lobby World', 'Lobby Dunia'); reg('st.' + LOBBY + '.l', 'The heart of the world. Talk to the townsfolk, forge, trade and travel.', 'Pusat dunia. Bicara dengan penduduk, menempa, berdagang, dan berangkat.');
reg('st.' + HALL, 'Hall of Legends'); reg('st.' + HALL + '.l', 'Where the greatest slayers are remembered.', 'Tempat para pembantai naga terhebat dikenang.');
for (const [id, n, d, dn, dd, ic] of [['w_smith', 'Master Smith', 'Forge 30 items with Tio.', 'Pandai Besi Ulung', 'Tempa 30 item bersama Tio.', 'gear'], ['w_tamer', 'Dragon Tamer', 'Own a Dragon pet.', 'Penjinak Naga', 'Miliki pet Dragon.', 'dragon'], ['w_world', 'World Conqueror', 'Clear all 50 maps.', 'Penakluk Dunia', 'Selesaikan semua 50 map.', 'crown']]) { ACH.push([id, n, d]); ACHIC[id] = ic; reg('ac.' + id, n, dn); reg('ac.' + id + '.d', d, dd); }
for (const id in GEAR) { const g = GEAR[id]; if (g.slot === 'sword') { reg('sw.' + id, g.n); LOC.en['sw.' + id + '.d'] = LOC.id['sw.' + id + '.d'] = (g.uc?(LANG==='id'?'Tak Biasa':'Uncommon'):RAR[g.q]); } else if (g.slot === 'armor') { reg('ar.' + id, g.n); LOC.en['ar.' + id + '.d'] = LOC.id['ar.' + id + '.d'] = (g.uc?(LANG==='id'?'Tak Biasa':'Uncommon'):RAR[g.q]); } }

/* ---------- unlock rules ---------- */
function lockReason(i) { const st = STAGES[i]; if (!st || !st.w) return ''; if (window.RB && RB.admAll && RB.admAll()) return ''; if (window.DS29_OPEN !== false) return ''; const r = st.r, m = st.m, R = REG[r];
  if ((m > 0 || r > 0) && !mapGet(i - 1).c) return m > 0 ? TR('Clear the previous map first', 'Selesaikan map sebelumnya dulu') : TR('Defeat the boss of ' + REG[r - 1].n, 'Kalahkan boss ' + REG[r - 1].idn);
  if (SAVE.lvl < R.lv) return TR('Reach level ' + R.lv, 'Capai level ' + R.lv);
  if (m === 0 && r === 4 && qval('craft') < 3) return TR('Forge 3 items with Tio', 'Tempa 3 item bersama Tio');
  if (m === 0 && r === 6 && !WS().pets.length) return TR('Hatch a pet first', 'Tetaskan satu pet dulu');
  return ''; }
M.lockReason = lockReason;

/* ---------- sprites for the lobby ---------- */
const mk = (w, h, fn) => { const p = new PB(w, h); fn(p); p.outline(OUTL); return p.toCanvas(); }, H_ = hex;
function chibi(p, x, y, o) { const sk = H_(o.skin || '#eec09a'); p.rect(x - 3, y - 6, 2, 6, H_(o.legs)); p.rect(x + 1, y - 6, 2, 6, H_(o.legs)); p.rect(x - 4, y - 1, 3, 1, H_('#3a2a20')); p.rect(x + 1, y - 1, 3, 1, H_('#3a2a20'));
  p.rect(x - 4, y - 14, 8, 8, H_(o.body)); if (o.apron) p.rect(x - 3, y - 12, 6, 7, H_(o.apron)); p.rect(x - 4, y - 22, 8, 8, sk); p.rect(x - 4, y - 23, 8, 3, H_(o.hair)); if (o.beard) p.rect(x - 3, y - 17, 6, 3, H_(o.beard));
  if (o.hood) { p.rect(x - 5, y - 24, 10, 5, H_(o.hood)); p.rect(x - 5, y - 20, 2, 6, H_(o.hood)); p.rect(x + 3, y - 20, 2, 6, H_(o.hood)); } p.set(x - 2, y - 19, OUTL); p.set(x + 1, y - 19, OUTL); }
const SPR_TIO = [0, 1].map(f => mk(28, 30, p => { chibi(p, 10, 29, { legs: '#4a3a2a', body: '#8a3a2a', apron: '#5a4a3a', hair: '#3a2a20', beard: '#5a3a20', skin: '#d8a070' }); const A = H_('#d8a070'), Hm = H_('#9aa0b0'), Wd = H_('#7a5236'); p.rect(5, 16, 2, 6, A);
  if (!f) { p.line(14, 16, 18, 10, A, 2); p.line(18, 10, 19, 6, Wd, 1); p.rect(17, 2, 6, 4, Hm); } else { p.line(14, 16, 19, 19, A, 2); p.line(19, 19, 22, 21, Wd, 1); p.rect(20, 20, 6, 4, Hm); } }));
const SPR_BIAN = [0, 1].map(f => mk(28, 32, p => { p.rect(15, 8 + f, 10, 16, H_('#6a4a2a')); p.rect(16, 6 + f, 8, 3, H_('#8a6a3a')); p.rect(24, 12 + f, 3, 6, H_('#c8a040')); chibi(p, 10, 31, { legs: '#2a2038', body: '#4a2a78', hood: '#3a1a5a', hair: '#3a1a5a', skin: '#e8c8a0' }); p.set(8, 12, H_('#ffe27a')); p.set(11, 12, H_('#ffe27a')); p.rect(6, 22, 8, 1, H_('#ffd060')); }));
const SPR_PORTAL = [0, 1, 2].map(f => mk(34, 42, p => { const S = H_('#6a6a7a'); p.rect(2, 8, 5, 34, S); p.rect(27, 8, 5, 34, S); p.rect(2, 3, 30, 6, S); p.rect(6, 0, 22, 4, H_('#8a8aa0')); for (let i = 0; i < 4; i++) p.ell(17, 26, 9 - i * 2.2, 14 - i * 3.4, H_(['#3a1a8a', '#6a3ac8', '#a070f0', '#e0c8ff'][(i + f) % 4])); p.rect(16, 1, 2, 1, H_('#ffe27a')); }));
const SPR_FORGE = [0, 1].map(f => mk(46, 36, p => { const S = H_('#6a6a7a'), S2 = H_('#4a4a5a'); p.rect(2, 6, 18, 30, S); p.rect(4, 2, 14, 5, S2); p.rect(8, 0, 6, 3, S2); p.rect(6, 18, 10, 12, H_('#2a1418')); p.rect(7, 22 - f, 8, 8 + f, H_('#ff8a30')); p.rect(9, 25 - f, 4, 5 + f, H_('#ffe27a'));
  p.rect(28, 24, 14, 4, H_('#9aa0b0')); p.rect(26, 23, 6, 2, H_('#9aa0b0')); p.rect(32, 28, 6, 4, H_('#6a7080')); p.rect(29, 32, 12, 4, H_('#5a6070')); }));
Object.assign(SPR, {
  w_quest: mk(30, 30, p => { const Wd = H_('#7a5236'), P = H_('#f0e3c2'); p.rect(4, 12, 3, 18, Wd); p.rect(23, 12, 3, 18, Wd); p.rect(1, 2, 28, 16, H_('#9a6a3e')); p.rect(2, 3, 26, 14, H_('#b88a58')); p.rect(4, 5, 7, 8, P); p.rect(13, 4, 6, 6, P); p.rect(20, 6, 6, 9, P); p.rect(13, 11, 5, 4, H_('#ffe27a')); p.set(7, 5, H_('#d8463a')); p.set(15, 4, H_('#d8463a')); p.set(22, 6, H_('#5c9bd6')); }),
  w_shop: mk(38, 36, p => { const Wd = H_('#7a5236'); p.rect(3, 10, 2, 26, Wd); p.rect(33, 10, 2, 26, Wd); for (let i = 0; i < 9; i++) p.rect(1 + i * 4, 2, 4, 8 + (i & 1 ? 0 : 1), H_(i & 1 ? '#f0e3c2' : '#c8322b')); p.rect(1, 22, 36, 14, H_('#9a6a3e')); p.rect(1, 22, 36, 2, H_('#c89058')); for (const [x, c] of [[8, '#ff5a7a'], [16, '#5cb8ff'], [24, '#7ae07a']]) { p.rect(x, 16, 4, 6, H_(c)); p.rect(x + 1, 14, 2, 2, H_('#f0e3c2')); } }),
  w_egg: mk(36, 30, p => { p.rect(4, 22, 28, 8, H_('#b08a48')); p.rect(2, 20, 32, 3, H_('#dcb872')); for (const [x, c] of [[8, '#e8e0d0'], [15, '#5cb8ff'], [22, '#c58cff']]) { p.ell(x + 3, 15, 3, 5, H_(c)); p.set(x + 2, 12, H_('#ffffff')); } p.rect(30, 2, 2, 20, H_('#7a5236')); p.ell(26, 6, 4, 5, H_('#ffb040')); }),
  w_board: mk(28, 34, p => { p.rect(12, 16, 4, 18, H_('#7a5236')); p.rect(2, 2, 24, 16, H_('#3a2e58')); p.rect(3, 3, 22, 14, H_('#221a34')); const Gd = H_('#ffd060'); p.rect(10, 5, 8, 5, Gd); p.rect(12, 10, 4, 3, Gd); p.rect(10, 13, 8, 2, Gd); p.set(8, 6, Gd); p.set(19, 6, Gd); p.rect(6, 30, 16, 4, H_('#5a4a3a')); }),
  w_pvp: mk(38, 42, p => { const S = H_('#7a6a6a'); p.rect(2, 10, 6, 32, S); p.rect(30, 10, 6, 32, S); p.rect(0, 6, 38, 5, H_('#5a4a4a')); p.rect(3, 12, 4, 14, H_('#c8322b')); p.rect(31, 12, 4, 14, H_('#3a6ac8')); p.line(12, 0, 26, 9, H_('#e6eef8'), 1); p.line(26, 0, 12, 9, H_('#e6eef8'), 1); p.set(19, 4, H_('#ffd060')); }),
  w_raid: mk(38, 42, p => { const S = H_('#3a2a38'); p.rect(2, 8, 7, 34, S); p.rect(29, 8, 7, 34, S); p.rect(2, 2, 34, 8, S); p.rect(9, 10, 20, 32, H_('#1a0a12')); p.ell(19, 26, 8, 12, H_('#5a0c18')); p.ell(19, 28, 5, 8, H_('#c8322b')); p.rect(15, 2, 8, 6, H_('#e8dcc0')); p.set(17, 4, OUTL); p.set(20, 4, OUTL); p.rect(17, 7, 4, 2, H_('#e8dcc0')); }),
  w_hall: mk(38, 44, p => { const Gd = H_('#ffd060'); p.rect(2, 10, 6, 34, Gd); p.rect(30, 10, 6, 34, Gd); p.rect(3, 12, 1, 30, H_('#fff0c0')); p.rect(31, 12, 1, 30, H_('#fff0c0')); p.rect(0, 5, 38, 6, H_('#c8922a')); p.rect(4, 2, 30, 4, Gd); p.ell(19, 28, 9, 14, H_('#fff6d8')); p.ell(19, 28, 6, 10, H_('#ffffff')); p.poly(starPts(19, 4, 4, 2, 5), H_('#ffffff')); }),
  w_tio: SPR_TIO[0], w_bian: SPR_BIAN[0], w_portal: SPR_PORTAL[0], w_forge: SPR_FORGE[0] });
[16, 12, 8].forEach((h, k) => { SPR['w_ped' + k] = mk(20, h + 2, p => { p.rect(1, 0, 18, 3, H_('#f0e8d8')); p.rect(3, 3, 14, h - 3, H_('#d8d0c0')); p.rect(1, h - 1, 18, 3, H_('#b8b0a0')); p.rect(8, 5, 4, 2, H_('#ffd060')); }); });
M.npcImg = k => (k === 'bian' ? SPR_BIAN[0] : SPR_TIO[0]).toDataURL();

const GY = 14 * 16, TX = t => t * 16 + 8;
const LST = [['quest', 10, 'w_quest', ['QUEST BOARD', 'PAPAN MISI'], ['Read the quest board', 'Lihat papan misi']], ['shop', 21, 'w_shop', ['ITEM SHOP', 'TOKO ITEM'], ['Open the item shop', 'Buka toko item']], ['egg', 32, 'w_egg', ['PET EGG SHOP', 'TOKO TELUR PET'], ['Open the egg shop', 'Buka toko telur']],
  ['tio', 45, 'w_forge', ['TIO THE BLACKSMITH', 'TIO SI PANDAI BESI'], ['Talk to Tio', 'Bicara dengan Tio']], ['portal', 58, 'w_portal', ['WORLD PORTAL', 'PORTAL DUNIA'], ['Enter the portal', 'Masuk portal']], ['board', 70, 'w_board', ['LEADERBOARD', 'PAPAN PERINGKAT'], ['View the leaderboard', 'Lihat papan peringkat']],
  ['pvp', 81, 'w_pvp', ['PVP ARENA', 'ARENA PVP'], ['Enter the PvP arena', 'Masuk arena PvP']], ['raid', 93, 'w_raid', ['BOSS RAID', 'BOSS RAID'], ['Enter the boss raid', 'Masuk boss raid']], ['hall', 105, 'w_hall', ['HALL OF LEGENDS', 'HALL OF LEGENDS'], ['Enter the Hall of Legends', 'Masuk Hall of Legends']]];
const BIAN_T = 117, pedX = (ci, k) => TX(16 + ci * 26 + [7, 0, 14][k]);
function lobbyDeco(L) { L.deco = L.deco.filter(d => !LST.some(s => Math.abs(d.x - TX(s[1])) < 30)); for (const s of LST) { const sp = SPR[s[2]]; L.deco.push({ k: s[2], x: TX(s[1]) - (sp.width >> 1), y: GY, f: 0 }); if (s[0] === 'tio') L.deco.push({ k: 'w_tio', x: TX(s[1]) + 2 - HOX, y: GY + HFH - HOY, f: 0 }); } L.torches.push({ x: TX(5), y: GY }, { x: TX(64), y: GY }, { x: TX(123), y: GY }); }
function hallDeco(L) { L.deco = []; L.signs.push({ x: TX(6), y: GY }); for (let ci = 0; ci < 3; ci++) for (let k = 0; k < 3; k++) L.deco.push({ k: 'w_ped' + k, x: pedX(ci, k) - 10, y: GY, f: 0 }); L.deco.push({ k: 'w_portal', x: TX(92) - 17, y: GY, f: 0 }); for (const t of [12, 38, 64, 86]) L.torches.push({ x: TX(t), y: GY }); }
{ const bl0 = window.buildLevel; window.buildLevel = function (i) { const L = bl0(i); try { if (i === LOBBY) lobbyDeco(L); else if (i === HALL) hallDeco(L); } catch (e) { console.error('[MWU] deco', e); } return L; }; }

/* tinted backgrounds for the new regions */
function tintCanvas(cv, T) { try { const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height), a = d.data, m = T.m || [1, 1, 1], s = T.sat == null ? 1 : T.sat, ad = T.add || [0, 0, 0];
    for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const g = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; a[i] = (g + (a[i] - g) * s) * m[0] + ad[0]; a[i + 1] = (g + (a[i + 1] - g) * s) * m[1] + ad[1]; a[i + 2] = (g + (a[i + 2] - g) * s) * m[2] + ad[2]; }
    x.putImageData(d, 0, 0); } catch (e) {} }
function tintDeep(o, T, depth, seen) { if (!o || depth > 4 || seen.has(o)) return; if (o instanceof HTMLCanvasElement) { seen.add(o); tintCanvas(o, T); return; } if (typeof o !== 'object' || o instanceof CanvasRenderingContext2D) return; seen.add(o); for (const k in o) tintDeep(o[k], T, depth + 1, seen); }
{ const mb0 = window.makeBG; window.makeBG = function (i) { const bg = mb0(i), st = STAGES[i]; if (st && st.bgTint) tintDeep(bg, st.bgTint, 0, new Set()); return bg; }; }

/* ---------- level start, finish, chests ---------- */
{ const sl0 = window.startLevel;
  window.startLevel = async function (i) { i = +i; const st = STAGES[i] || {}; try { M.sweep(); } catch (e) {} M.pe = null; M.near = null; M.stations = []; actBtn.classList.remove('on');
    if (st.wS) { G.wS = st.wS; G.wD = st.wD || 1; } else if (st.w) { G.wS = 1 + .07 * st.m; G.wD = 1 + .035 * st.m; } else { G.wS = 1; G.wD = 1; }
    if (st.dpal && !DRGX[st.dpal]) try { DRGX[st.dpal] = bakeDragonPal(DPAL[st.dpal]); } catch (e) { console.error('[MWU] dragon art', e); }
    arguments[0] = i; const r = await sl0.apply(this, arguments);
    try { if (G.lvl && G.lvl.i === i) M.onStart(i); } catch (e) { console.error('[MWU] start', e); } return r; }; }
{ const fl0 = window.finishLevel; window.finishLevel = function () { const L = G.lvl; try { if (L) { M.sweep(); if (isWorld(L.i)) M.onClear(L.i); } } catch (e) { console.error('[MWU] clear', e); } return fl0.apply(this, arguments); }; }
M.onClear = function (i, guest) { const st = STAGES[i], r = st.r, m = st.m, S = mapSt(i), first = !S.c, rw = { mats: {} }; S.c = 1; ev('map');
  if (G.chests && G.chests.length && G.chests.every(c => c.open)) S.x = 1;
  if (first) { rw.gold = 150 * (r + 1) + 50 * m; rw.mats['m' + r + 'a'] = 3; rw.mats['m' + r + 'b'] = 1; if (m === 4) { rw.egg = r < 3 ? 'basic' : r < 7 ? 'rare' : 'royal'; rw.mats['m' + r + 'c'] = 1; } } else rw.mats['m' + r + 'a'] = 1;
  reward(rw); M.last = { i, first, rw, mats: Object.assign({}, G.stats && G.stats.wm), hidden: !!S.h, full: !!S.x, total: G.chests ? G.chests.length : 0, open: G.chests ? G.chests.filter(c => c.open).length : 0 };
  if (first && m === 4 && r < 9) UI.note('legend', { t: TR('New region unlocked', 'Wilayah baru terbuka'), s: TR(REG[r + 1].n, REG[r + 1].idn), ic: 'flag_' + LANG }); };
{ const oc0 = window.openChest; window.openChest = function (c, p) { const was = c.open; oc0(c, p); if (was || !c.open) return; try { ev('chest'); const L = G.lvl; if (!L || !isWorld(L.i)) return; const st = STAGES[L.i], r = st.r;
      if (c.wh) { const S = mapSt(L.i); dropAt(c.x, c.y, 'm' + r + 'b', 2); if (st.m === 4) dropAt(c.x, c.y, 'm' + r + 'c', 1);
        if (!S.h) { S.h = 1; ev('hidden'); if (st.gift && grant(st.gift)) UI.note('legend', { t: TR('Hidden treasure!', 'Harta tersembunyi!'), s: nameOf(st.gift), ic: ico(st.gift) }); else { dropLoot(c.x, c.y - 6, 120 * (r + 1)); UI.note('item', { t: TR('Hidden treasure!', 'Harta tersembunyi!'), s: TR('Rare materials', 'Material langka'), ic: 'chest' }); } saveGame(); } }
      else if (chance(.5)) dropAt(c.x, c.y, 'm' + r + 'a', chance(.3) ? 2 : 1); } catch (e) { console.error('[MWU] chest', e); } }; }
/* online co-op: the guest receives the materials collected and the map clear */
{ const s0 = NET.send; NET.send = function (m) { try { if (m && m.t === 'ui' && m.s === 'win' && m.rw && G.stats && G.stats.wm) m.rw.wm = G.stats.wm; } catch (e) {} return s0.apply(this, arguments); };
  const rw0 = NET.reward; NET.reward = function (m) { rw0.call(this, m); try { const i = m.r && m.r.i, wm = m.rw && m.rw.wm; for (const id in wm || {}) if (MAT[id]) give(id, Math.min(60, wm[id] | 0)); if (isWorld(i)) { M.onClear(i, 1); const b = STAGES[i].boss; if (ENEMY[b] && ENEMY[b].dragon) dragonRoll(b); } saveGame(); } catch (e) { console.error('[MWU] co-op reward', e); } }; }
function onArena(A) { const c = ENEMY[A.key] || {}, L = G.lvl, st = STAGES[L.i] || {}; if (A.kind === 'mini') ev('mini'); if (c.boss || c.dragon) ev('bossall');
  if (c.dragon) { ev('dragon'); dropsFor(c, (A.x0 + A.x1) / 2, A.g - 30); if (simHere()) dragonRoll(A.key); }
  if (st.w && A.kind === 'boss' && st.m === 4) ev('boss' + st.r); }

/* ---------- map mechanics ---------- */
function shove(p, dx) { const nx = p.x + dx, tx = Math.floor((nx + (dx > 0 ? p.w / 2 : -p.w / 2)) / 16); if (!SOLID(tileAt(tx, Math.floor((p.y - 2) / 16))) && !SOLID(tileAt(tx, Math.floor((p.y - p.h + 2) / 16)))) p.x = nx; }
function fireRain(n, dmg) { for (let i = 0; i < n; i++) { const al = G.players.filter(p => p.alive); if (!al.length) return; const p = al[Math.floor(Math.random() * al.length)], x = p.x + rnd(-60, 60), gy = groundBelow(x, p.y - 30); if (gy != null) zone(x, gy, 28, 28, dmg, 'fire', 55, 22); } }
function mechTick(st, L) { const mech = REG[st.r].mech, t = G.time, dm = Math.round(13 * DS[st.r] * G.wD);
  if (mech === 'blizzard' || mech === 'sandstorm') { const cyc = 560, ph = t % cyc; if (ph < 170) { const dir = mech === 'blizzard' ? -1 : (Math.floor(t / cyc) & 1 ? 1 : -1);
      if (ph === 1) { const p = me(); if (p) label(TR(mech === 'blizzard' ? 'BLIZZARD!' : 'SANDSTORM!', mech === 'blizzard' ? 'BADAI SALJU!' : 'BADAI PASIR!'), p.x, p.y - 50, '#ffe27a', 2); AU.sfx('warn'); }
      for (const p of G.players) if (p.alive && p.st !== 'ult') shove(p, dir * (p.onGround ? .42 : .85));
      for (let i = 0; i < 2; i++) pt(G.cam.x + rnd(0, G.VW), G.cam.y + rnd(0, G.VH), dir * rnd(5, 8), rnd(-.2, .4), 16, mech === 'blizzard' ? PC.ice : PC.dust, 1, 0); } }
  else if (mech === 'meteor') { if (t > 200 && t % (330 - st.m * 22) === 0 && !G.winT) fireRain(1 + (st.m > 2 ? 1 : 0), dm); }
  else if (mech === 'rockfall') { if (t > 200 && t % (250 - st.m * 15) === 0 && !G.winT) for (const p of G.players) if (p.alive) G.shots.push({ kind: 'icicle', x: p.x + rnd(-36, 36), y: G.cam.y - 8, vx: 0, vy: 1, g: .18, dmg: dm, from: 'e', life: 220, r: 4, t: 0 }); }
  else if (mech === 'float') { for (const p of G.players) if (!p.onGround && p.vy > 0 && p.st !== 'atk') p.vy *= .9; }
  else if (mech === 'curse') { if (t > 300 && t % 640 === 0 && !G.lock && !G.winT && simHere() && (M.shades | 0) < 6 && ESHEET[ENEMY.w7_shade.art]) { const p = me(); if (p && p.alive) { const x = clamp(p.x + (chance(.5) ? 90 : -90), 24, L.w * 16 - 24), gy = groundBelow(x, p.y - 40);
        if (gy != null) { const e = spawnEnemy('w7_shade', x, gy); e.act = true; M.shades = (M.shades | 0) + 1; ring(x, gy - 12, 'white'); label(TR('A SHADE RISES', 'BAYANGAN BANGKIT'), x, gy - 40, '#c58cff'); AU.sfx('warn'); } } } } }

/* ---------- lobby and hall: stations and interaction ---------- */
const actBtn = document.createElement('button'); actBtn.id = 'wact'; actBtn.type = 'button'; document.body.appendChild(actBtn);
actBtn.addEventListener('click', e => { e.stopPropagation(); try { AU.init(); } catch (er) {} M.interact(); });
addEventListener('keydown', e => { if (e.code === 'KeyT' && M.near && G.state === 'play' && !e.repeat) { e.preventDefault(); M.interact(); } });
const isHub = () => !!(G.lvl && (MODE(G.lvl.i) === 'lobby' || MODE(G.lvl.i) === 'hall'));
function addBian(L) { if (M.stations.some(s => s.k === 'bian')) return; SPR.w_bian = M.npcFrame('bian', 'idle', 0); L.deco.push({ k: 'w_bian', x: TX(BIAN_T) - HOX, y: GY + HFH - HOY, f: 0 }); M.stations.push({ k: 'bian', x: TX(BIAN_T), ly: GY - 50, label: TR('BIAN THE MERCHANT', 'BIAN SI PEDAGANG'), act: TR('Talk to Bian', 'Bicara dengan Bian') }); }
M.onStart = function (i) { const st = STAGES[i] || {}, L = G.lvl; M.shades = 0;
  if (st.mode === 'lobby') { try { SPR.w_tio = M.npcFrame('tio', 'idle', 0); } catch (e) {} M.stations = LST.map(s => ({ k: s[0], x: TX(s[1]), ly: GY - SPR[s[2]].height - 9, label: TR(...s[3]), act: TR(...s[4]) }));
    bianCheck().then(here => { if (G.lvl !== L) return; if (here) { addBian(L); UI.note('legend', { t: TR('A mysterious merchant appeared!', 'Pedagang misterius muncul!'), s: TR('Bian waits at the east end of the lobby.', 'Bian menunggu di ujung timur lobby.'), ic: 'wi:s:crest' }); AU.sfx('levelup'); } }).catch(() => {}); hallLoad().catch(() => {}); }
  else if (st.mode === 'hall') { for (const ch of ['sam', 'sya']) try { bakeHero(ch); } catch (e) {}
    M.stations = [{ k: 'hinfo', x: TX(6), ly: GY - 32, label: TR('THE RECORD', 'CATATAN'), act: TR('Read the record', 'Baca catatan') }, { k: 'hexit', x: TX(92), ly: GY - 52, label: TR('BACK TO LOBBY', 'KE LOBBY'), act: TR('Return to the lobby', 'Kembali ke lobby') }]; hallLoad(1).catch(() => {}); }
  else if (st.w) { const mech = REG[st.r].mech; if (mech) setTimeout(() => { if (G.lvl === L && G.state === 'play') UI.note('info', { t: TR('Map hazard', 'Bahaya map'), s: TR(...MECH[mech]), ic: 'info' }); }, 2200); } };
function hubTick(L) { const p = me(); let best = null, bd = 26; if (p) for (const s of M.stations) { const d = Math.abs(p.x - s.x); if (d < bd) { bd = d; best = s; } }
  if (best !== M.near) { M.near = best; actBtn.textContent = best ? best.act + (UI.isTouch ? '' : '  [T]') : ''; } actBtn.classList.toggle('on', !!best && G.state === 'play');
  const t = G.time; SPR.w_portal = SPR_PORTAL[(t >> 3) % 3]; if (MODE(L.i) !== 'lobby') return;
  const tc = t % 80; SPR.w_tio = tc < 45 ? M.npcFrame('tio', 'heavy', tc) : M.npcFrame('tio', 'idle', t); SPR.w_forge = SPR_FORGE[(t >> 4) & 1]; SPR.w_bian = M.npcFrame('bian', 'idle', t);
  if (tc === 24) { const ax = TX(45) + 12; sparks(ax, GY - 13, 5, 'spark', 2); if (p && Math.abs(p.x - ax) < 150) AU.sfx('clang'); }
  if (t % 600 === 0 && M.stations.some(s => s.k === 'bian') && !bianHere()) { M.stations = M.stations.filter(s => s.k !== 'bian'); L.deco = L.deco.filter(d => d.k !== 'w_bian'); UI.toast('Bian', TR('The merchant has moved on.', 'Sang pedagang sudah pergi.')); } }
M.resume = function () { if (!G.lvl) { UI.show('map'); return; } for (const p of G.players) { try { bakeHero(p.ch); p.refresh(); } catch (e) {} } G.state = 'play'; UI.show('hud'); IN.clear(); };
M.open = function (n, arg) { if (G.state !== 'play' && G.state !== 'pause') return; G.state = 'pause'; IN.clear(); UI.ret = []; actBtn.classList.remove('on'); AU.sfx('ui'); UI.show(n, arg); };
M.travel = function (i) { if (NET.on && NET.role === 'guest') { UI.toast('Multiplayer', TR('Only the host can travel.', 'Hanya host yang bisa berpindah.')); return; } UI.autoFull(); startLevel(i); };
M.interact = function () { const s = M.near; if (!s || G.state !== 'play') return;
  switch (s.k) { case 'quest': M.open('wquest'); break; case 'shop': M.open('wshop'); break; case 'egg': M.open('wegg'); break; case 'tio': M.ui.greet = 1; M.open('wtio'); break; case 'portal': M.open('wworld'); break; case 'raid': M.open('wraid'); break; case 'bian': M.open('wbian'); break; case 'hinfo': M.open('whall'); break;
    case 'board': G.state = 'pause'; UI.ret = ['wresume']; actBtn.classList.remove('on'); UI.show('board'); break;
    case 'pvp': G.state = 'pause'; UI.ret = ['wresume']; actBtn.classList.remove('on'); UI.show(UI.S.pvp ? 'pvp' : 'mp'); break;
    case 'hall': M.travel(HALL); break; case 'hexit': M.travel(LOBBY); break; } };

/* ---------- per-frame hooks ---------- */
M.tick = function () { const L = G.lvl; if (!L) return; const st = STAGES[L.i] || {};
  for (const A of L.arenas) if (A.done && !A._w) { A._w = 1; onArena(A); }
  if (M.picks.length) updPicksW(); updPoison(); petTick(); M.fxTick();
  if (st.w) mechTick(st, L); else if (st.mode === 'lobby' || st.mode === 'hall') hubTick(L);
  const b = G.boss; if (b && b.c.gm && b.st !== 'dead') { if (!b.mv && b.gap > (b._g | 0) + 2) b.gap = Math.max(8, Math.round(b.gap * b.c.gm)); b._g = b.gap; if (b.c.rain && b.st !== 'intro' && b.hp < b.maxHp * .25 && G.time % 130 === 0) fireRain(2, Math.round(b.dmg * .5)); } };
{ const ar0 = window.arenas; window.arenas = function () { ar0(); try { M.tick(); } catch (e) { if (!M.err) { M.err = 1; console.error('[MWU] tick', e); } } }; }
function hallDraw(c) { const H = M.hall; for (let ci = 0; ci < 3; ci++) { const cat = HCAT[ci]; txt(c, cat[1], pedX(ci, 0), GY - 74, '#ffe27a', 1, 1);
    for (let k = 0; k < 3; k++) { const x = pedX(ci, k), y = GY - [16, 12, 8][k] - 1, lg = H && H.legends.filter(l => l.cat === cat[0] && (l.rank | 0) === k + 1).pop(), e = lg || (H && H.cur[cat[0]][k]);
      if (!e) { txt(c, '?', x, y - 14, '#6a6a7a', 1, 1); continue; } const S = HSHEET[e.ch === 'sya' ? 'sya' : 'sam']; if (!S) continue;
      if (lg && SPR.glow && SPR.glow.gold && SPR.glow.gold.s) { const g = SPR.glow.gold.s; c.globalAlpha = .5 + Math.sin(G.time * .06 + k) * .15; c.globalCompositeOperation = 'lighter'; c.drawImage(g, x - g.ax, y - 14 - g.ay); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      drawSprite(c, S, 'idle', 0, x, y, 1); drawSprite(c, S, 'idle', 0, x, y, 1, lg ? '#ffd060' : '#a898b8', lg ? .6 : .5);
      const nm = String(e.name || '?').toUpperCase().replace(/[^A-Z0-9 .\-_!?']/g, '').slice(0, 14) || 'HUNTER'; txt(c, nm, x, y - 34 - (k === 0 ? 6 : 0), lg ? '#ffffff' : '#c8c8d0', 1, 1); if (lg) txt(c, (k + 1) + '', x, y - 42 - (k === 0 ? 6 : 0), '#ffd060', 1, 1); } } }
M.draw = function (c) { const L = G.lvl; if (!L) return; c.save(); c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  for (const k of M.picks) c.drawImage(matSpr(k.id), Math.round(k.x - 5), Math.round(k.y - 9 + Math.sin((G.time + k.x) * .15)));
  petDraw(c); const md = MODE(L.i);
  if (md === 'lobby' || md === 'hall') { if (md === 'hall') hallDraw(c); for (const s of M.stations) { const nr = s === M.near; txt(c, s.label, s.x, s.ly - (nr ? (G.time >> 4) & 1 : 0), nr ? '#ffffff' : '#ffe27a', 1, 1); }
    const w = SAVE.w, p = me(); if (w && w.title && TITLES[w.title] && p) txt(c, TR(...TITLES[w.title]), p.x, p.y - p.h - 12, '#7af0ff', 1, 1); }
  c.restore(); };
{ const dw0 = window.drawWorld; window.drawWorld = function (c) { dw0(c); try { M.draw(c); } catch (e) { if (!M.derr) { M.derr = 1; console.error('[MWU] draw', e); } } }; }
{ const tv0 = UI.touchVis; UI.touchVis = function () { tv0.apply(this, arguments); if (G.state !== 'play' || !isHub()) actBtn.classList.remove('on'); }; }

/* ---------------------------------------------------------------------
   5. VISUALS: equipment drawn on the hero rig, weapon elements, auras,
      region palettes for monsters, rigged NPCs.
   The heroes are skeletal pixel rigs, so everything added here is put on the rig
   itself (helmet on the head part, gloves and boots as limb materials, sword shape)
   and baked into every animation frame. Nothing is scaled or blurred.
   --------------------------------------------------------------------- */
const HSTY = {
  cap: { rows: ['..XXXXXX..', '.XYYXXXXX.', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'Z_________'] },
  helm: { up: 1, rows: ['....GG....', '..XXGGXX..', '.XYYXXXXXX', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZZXXXXGGGG'] },
  horned: { up: 2, rows: ['G........G', 'GG......GG', '.GXXXXXXG.', '.XYYXXXXXX', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZZXXXXXGGG'] },
  crown: { up: 1, rows: ['.G.G.G.G..', '.GGWGGWGG.', '__________', '__________', '__________', '__________'] },
  circlet: { rows: ['__________', '__________', '__________', '_GGGGGGGWG', '__________'] },
  halo: { up: 2, rows: ['..WWWWWW..', '..........', '__________', '__________', '__________', '_GGGGGGGWG', '__________'] },
  hood: { side: 1, rows: ['..XXXXXX..', '.XXYYXXXX.', 'XXYXXXXXXX', 'XXXXXXXXXX', 'ZXXZ______'] },
  mask: { mask: 1, rows: ['..XXXXXX..', '.XYYXXXXX.', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZXXXXXXXXX'] },
  visor: { up: 1, visor: 1, rows: ['....GG....', '..XXGGXX..', '.XYYXXXXXX', 'XXYXXXXXXX', 'ZXXXXXXXXX', 'ZZXXXXXXXX'] },
  turban: { up: 1, rows: ['...XXXX...', '..XYYXXX..', '.XXXYYXXX.', 'XYYXXXXWXX', 'XXXYYXXXXX', 'Z_________'] } };
const HELMV = { h_cap: ['cap', '#8a5a3a'], h_antler: ['horned', '#7a5a3a', '#e8dcc0'], h_sent: ['helm', '#9aa6b8', '#d8463a'], h_rune: ['circlet', '#c8a040', '#c8a040', '#7af0e0'], h_bone: ['mask', '#e0dcc8'], h_jail: ['hood', '#4a4458'], h_frost: ['crown', '#a8e0ff', '#a8e0ff', '#ffffff'],
  h_sun: ['turban', '#f0e3c2', '#ffb030', '#ffb030'], h_magma: ['visor', '#3a2a38', '#ff8a30'], h_drag: ['helm', '#a82228', '#ffd060'], h_shade: ['hood', '#3a1a5a'], h_storm: ['helm', '#3a6ac8', '#ffe040'], h_halo: ['halo', '#ffd060', '#ffd060', '#fff6c0'], h_elder: ['horned', '#c8922a', '#fff0c0'], h_tiara: ['circlet', '#ffd060', '#ffd060', '#ff8ac8'] };
const GLVC = { g_leather: '#6a4a34', g_climb: '#8a8a6a', g_bone: '#e0dcc8', g_frost: '#8ac8e8', g_magma: '#c8401a', g_wyrm: '#a82228', g_shade: '#4a2a78', g_elder: '#e0a830' };
const BOTC = { b_trail: '#5a3e2c', b_ruin: '#7a7a5a', b_snow: '#c8e0f0', b_sand: '#d0a468', b_ember: '#8a2a18', b_shadow: '#3a2a5a', b_cloud: '#f0f0ff', b_dragon: '#c8922a' };
function helmHead(head, spec) { const st = HSTY[spec[0]]; if (!st) return head; const up = st.up | 0, bmp = head.bmp.map(r => r.split('')), pal = Object.assign({}, head.pal), X = hex(spec[1]);
  pal.X = X; pal.Y = mul(X, 1.35); pal.Z = mul(X, .6); pal.G = hex(spec[2] || '#ffd060'); pal.W = hex(spec[3] || '#ffffff');
  const HW = bmp[0].length, HH = bmp.length, sx = x => HW === 10 ? x : Math.min(9, Math.round(x * 9 / (HW - 1))), dy = head.er != null ? head.er - 6 : HH - 10;
  const top = []; for (let k = 0; k < up; k++) { const row = []; for (let x = 0; x < HW; x++) { const c = st.rows[k][sx(x)]; row.push(c === '_' ? '.' : c); } top.push(row); }
  for (let k = 0; k < 5; k++) { const o = st.rows[up + k]; for (let x = 0; x < HW; x++) { const c = o[sx(x)]; if (c !== '_') bmp[k][x] = c; } }
  if (st.side) for (let y = 5 + dy; y <= 8 + dy; y++) { bmp[y][0] = 'Z'; bmp[y][1] = 'X'; }
  if (st.mask) for (let y = 5 + dy; y <= 7 + dy; y++) for (let x = 3; x < HW; x++) { const c = bmp[y][x]; if (c === 's' || c === 'S' || c === 'b' || c === 'w' || c === 'E') bmp[y][x] = y === 7 + dy ? 'Z' : 'X'; }
  if (st.visor) for (let x = 4; x < HW; x++) { const c = bmp[6 + dy][x]; if (c === 's' || c === 'S' || c === 'e' || c === 'w' || c === 'E' || c === 'g') bmp[6 + dy][x] = 'G'; }
  const faces = {}; if (!st.mask && !st.visor) for (const k in head.faces || {}) faces[k] = head.faces[k].map(q => [q[0], q[1] + up, q[2]]);
  return { ax: head.ax, ay: head.ay + up, bmp: top.concat(bmp).map(r => r.join('')), pal, faces, up }; }
const matB = c => mat(css(mul(c, .74)), css(c), css(mul(c, .45)));
const FXC = { fire: ['#ff8a30', 'fire', 'fire'], ice: ['#8ae8ff', 'ice', 'ice'], bolt: ['#ffe040', 'gold', 'gold'], shadow: ['#b060ff', 'dark', 'violet'], light: ['#fff0a0', 'gold', 'white'], poison: ['#8ae04a', 'green', 'green'] };
function swordFx(id) { const s = SWORDS[id] || {}, g = GEAR[id], st = (g && g.st) || {}, e = s.elem; return e === 'fire' ? 'fire' : e === 'ice' ? 'ice' : e === 'bolt' ? 'bolt' : (e === 'leech' || e === 'bane') ? 'shadow' : st.psn && !st.ls ? 'poison' : st.holy ? 'light' : st.ls ? 'shadow' : st.boss ? 'fire' : ''; }
const extras = ch => !(NET.on && NET.hero && ch !== NET.hero);
function auraOf(ch) { let q = -1; const e = SAVE.eq[ch] || {}, e2 = WS().eq[ch] || {}; for (const id of [e.sword, e.armor, e2.helm, e2.glove, e2.boot, e2.acc, e2.relic]) { if (!id) continue; const g = GEAR[id];
    if (g) { if (owned(id)) q = Math.max(q, g.q); } else if ((SWORDS[id] && SWORDS[id].leg) || (ARMORS[id] && ARMORS[id].leg)) q = Math.max(q, 3); } return q >= 5 ? 'dragon' : q >= 4 ? 'mythic' : q >= 3 ? 'legend' : ''; }
M.lookKey = ch => { if (!extras(ch)) return ''; const e2 = WS().eq[ch] || {}; return '|' + [e2.helm, e2.glove, e2.boot, e2.acc, e2.relic].map(x => x || '').join(','); };
/* called by bakeHero with the rig the game built from sword and armor; returns the same rig wearing the rest */
M.dress = function (ch, R, e) { try { const g = GEAR[e.sword], e2 = extras(ch) ? WS().eq[ch] || {} : {};
    if (g) { const q = g.q, fx = swordFx(e.sword), big = e.sword === 'magma' || e.sword === 'firstflame' || e.sword === 'gloom' || e.sword === 'wyrm';
      for (const k of ['w1', 'w2']) { const w = R[k]; if (!w || w.kind !== 'sword') continue; R[k] = Object.assign({}, w, { len: w.len + [0, 0, 1, 2, 3, 3][q], wide: w.wide + (big && w.wide > 1 ? 1 : 0) }); if (fx) R[k].gem = hex(FXC[fx][0]); if (q >= 3) { const gc = hex(q === 3 ? '#ffd060' : q === 4 ? '#ff8ac8' : '#ff5a2a'); R[k].guard = gc; if (R[k].pommel != null) R[k].pommel = gc; } } }
    if (e2.glove && GLVC[e2.glove] && owned(e2.glove)) { const c = mat(GLVC[e2.glove]); R.m.fore = R.m.hand = c; R.back.fore = R.back.hand = matB(c); }
    if (e2.boot && BOTC[e2.boot] && owned(e2.boot)) { const c = mat(BOTC[e2.boot]); R.m.shin = c; R.back.shin = matB(c); }
    if (e2.helm && HELMV[e2.helm] && owned(e2.helm)) { const h = helmHead(R.head, HELMV[e2.helm]); if (R.scarf && h.up) R.scarf = Object.assign({}, R.scarf, { dy: (R.scarf.dy || 0) + h.up }); R.head = h; } } catch (er) { console.error('[MWU] dress', er); } return R; };

/* element glow: bake the hero a second time with the blade in a marker colour; the pixels that differ are the blade,
   in every frame of every animation. That gives a glow sheet and the sword tip position per frame. */
const FXS = {}, MKC = hex('#ff00fe');
function gearSpr(id) { const key = 'gs_' + id; if (SPRC[key]) return SPRC[key]; const g = GEAR[id], p = new PB(10, 10); p.bmp(SHP[g.slot], pal3(REG[g.r].mats[1][2], (g.uc?'#7ae07a':RCOL[g.q])), 1, 1); p.outline(OUTL); return SPRC[key] = p.toCanvas(); }
M.dressed = function (ch, H, e, R) { const F = FXS[ch] = { fx: '', au: '', glow: null, tips: null, acc: null, relic: null };
  try { const e2 = extras(ch) ? WS().eq[ch] || {} : {}; F.fx = swordFx(e.sword); F.au = extras(ch) ? auraOf(ch) : ''; if (e2.acc && owned(e2.acc)) F.acc = gearSpr(e2.acc); if (e2.relic && owned(e2.relic)) F.relic = gearSpr(e2.relic);
    if (!F.fx || !(SAVE.set.q > 0)) return; const S = HSHEET[ch], mk = { blade: MKC, edge: MKC, fuller: MKC }, R2 = Object.assign({}, R, { w1: Object.assign({}, R.w1, mk) }); if (R.w2) R2.w2 = Object.assign({}, R.w2, mk);
    const S2 = bakeAll(R2, H.anims, HFW, HFH, HOX, HOY), W = S.cv.width, Hh = S.cv.height, a = S.cv.getContext('2d').getImageData(0, 0, W, Hh).data, b = S2.cv.getContext('2d').getImageData(0, 0, W, Hh).data;
    const gc = mkCanvas(W, Hh), gx = gc.getContext('2d'), gd = gx.createImageData(W, Hh), o = gd.data, col = hex(FXC[F.fx][0]), cr = col & 255, cg = col >> 8 & 255, cb = col >> 16 & 255, fw = S.fw, fh = S.fh, tips = [], cx0 = S.ox, cy0 = S.oy - 26;
    const set = (i, al) => { if (o[i + 3] >= al) return; o[i] = cr; o[i + 1] = cg; o[i + 2] = cb; o[i + 3] = al; };
    const nF = Math.floor(W / fw) * Math.floor(Hh / fh); for (let f = 0; f < nF; f++) { const fx0 = (f % S.cols) * fw, fy0 = Math.floor(f / S.cols) * fh; let best = -1, tx = 0, ty = 0, n = 0, sx = 0, sy = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = ((fy0 + y) * W + fx0 + x) * 4; if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue; if (!a[i + 3]) continue;
        set(i, 235); if (x > 0) set(i - 4, 95); if (x < fw - 1) set(i + 4, 95); if (y > 0) set(i - W * 4, 95); if (y < fh - 1) set(i + W * 4, 95);
        const d = (x - cx0) * (x - cx0) + (y - cy0) * (y - cy0); if (d > best) { best = d; tx = x; ty = y; } n++; sx += x; sy += y; }
      tips.push(n ? [tx, ty, Math.round(sx / n), Math.round(sy / n)] : null); }
    gx.putImageData(gd, 0, 0); F.glow = { cv: gc, meta: S.meta, cols: S.cols, fw, fh, ox: S.ox, oy: S.oy }; F.tips = tips; } catch (er) { console.error('[MWU] weapon effect', er); } };
function fxTick(p) { const F = FXS[p.ch], q = SAVE.set.q | 0; if (!F || q < 1 || !p.alive || p.S !== HSHEET[p.ch] || inPvpNow() && q < 2) return; const t = G.time, slow = q === 1 ? 2 : 1;
  if (F.tips && F.fx) { const tp = F.tips[animFrame(p.S, p.an, p.at)]; if (tp) { const atk = p.st === 'atk' || p.st === 'spc' || p.st === 'ult', pal = PC[FXC[F.fx][1]], W = (px, py) => [p.x + p.face * (px - p.S.ox), p.y - p.S.oy + py];
      const emit = (px, py) => { const w = W(px, py), k = F.fx; if (k === 'fire') pt(w[0], w[1], rnd(-.25, .25), rnd(-1, -.35), rndi(10, 18), pal, chance(.3) ? 2 : 1, -.02, 1); else if (k === 'ice') pt(w[0], w[1], rnd(-.3, .3), rnd(-.1, .5), rndi(12, 20), pal, 1, .02, 1); else if (k === 'bolt') pt(w[0] + rnd(-3, 3), w[1] + rnd(-3, 3), rnd(-1.4, 1.4), rnd(-1.4, 1.4), rndi(4, 8), pal, 1, 0, 1); else if (k === 'shadow') pt(w[0], w[1], rnd(-.2, .2), rnd(-.6, -.15), rndi(14, 22), pal, chance(.4) ? 2 : 1, -.01, 1); else if (k === 'light') pt(w[0] + rnd(-2, 2), w[1] + rnd(-2, 2), 0, rnd(-.3, -.05), rndi(10, 16), pal, 1, 0, 1); else pt(w[0], w[1], rnd(-.15, .15), rnd(.1, .5), rndi(12, 18), pal, 1, .04, 1); };
      if (atk) { emit(tp[0], tp[1]); if (t % slow === 0) emit((tp[0] + tp[2]) >> 1, (tp[1] + tp[3]) >> 1); } else if (t % (4 * slow) === 0) emit(chance(.6) ? tp[0] : tp[2], chance(.6) ? tp[1] : tp[3]); } }
  if (F.au && t % (F.au === 'dragon' ? 4 : 9) * 1 === 0 && t % slow === 0) { if (F.au === 'dragon') { fireP(p.x + rnd(-9, 9), p.y - rnd(0, 8), 1, 'fire', .8); if (t % 12 === 0) pt(p.x + rnd(-10, 10), p.y - rnd(4, 24), 0, -.5, 20, PC.gold, 1, -.005, 1); } else pt(p.x + rnd(-10, 10), p.y - rnd(0, 10), 0, rnd(-.6, -.3), 22, F.au === 'mythic' ? PC.dark : PC.gold, 1, -.005, 1); } }
function auraBack(c, p, F) { const t = G.time, k = F.au, g = k && SPR.glow[k === 'legend' ? 'gold' : k === 'mythic' ? 'violet' : 'red'];
  if (g) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3 + Math.sin(t * .08) * .1; c.drawImage(g.m, Math.round(p.x - g.m.ax), Math.round(p.y - 15 - g.m.ay)); if (k === 'dragon') { c.globalAlpha = .16 + Math.sin(t * .05) * .06; c.drawImage(g.l, Math.round(p.x - g.l.ax), Math.round(p.y - 15 - g.l.ay)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const n = k === 'dragon' ? 10 : k === 'mythic' ? 8 : 6; for (let i = 0; i < n; i++) { const a = t * .05 + i * TAU / n, s = Math.sin(a); if (s >= 0) continue; c.fillStyle = k === 'legend' ? '#ffe27a' : k === 'mythic' ? '#ff8ae0' : i & 1 ? '#ffd060' : '#ff5a2a'; c.fillRect(Math.round(p.x + Math.cos(a) * 14), Math.round(p.y - 1 + s * 3), 1, 1); } }
  if (F.relic) { const a = t * .045; if (Math.sin(a) < 0) c.drawImage(F.relic, Math.round(p.x + Math.cos(a) * 15 - 5), Math.round(p.y - 18 + Math.sin(a) * 5 - 5)); } }
function auraFront(c, p, F) { const t = G.time, k = F.au;
  if (F.glow) { c.globalCompositeOperation = 'lighter'; drawSprite(c, F.glow, p.an, p.at, p.x, p.y, p.face, null, .5 + Math.sin(t * .2) * .22); c.globalCompositeOperation = 'source-over'; }
  if (k) { const n = k === 'dragon' ? 10 : k === 'mythic' ? 8 : 6; for (let i = 0; i < n; i++) { const a = t * .05 + i * TAU / n, s = Math.sin(a); if (s < 0) continue; c.fillStyle = k === 'legend' ? '#ffe27a' : k === 'mythic' ? '#ff8ae0' : i & 1 ? '#ffd060' : '#ff5a2a'; c.fillRect(Math.round(p.x + Math.cos(a) * 14), Math.round(p.y - 1 + s * 3), 1, 1); } }
  if (F.acc) c.drawImage(F.acc, Math.round(p.x - p.face * 12 - 5), Math.round(p.y - 37 + Math.sin(t * .07) * 2));
  if (F.relic) { const a = t * .045; if (Math.sin(a) >= 0) c.drawImage(F.relic, Math.round(p.x + Math.cos(a) * 15 - 5), Math.round(p.y - 18 + Math.sin(a) * 5 - 5)); } }
{ const pd0 = Player.prototype.draw; Player.prototype.draw = function (c) { const F = FXS[this.ch], on = F && (SAVE.set.q | 0) > 0 && this.alive && this.S === HSHEET[this.ch], blink = this.inv > 0 && this.st !== 'dodge' && this.st !== 'ult' && (G.time >> 1 & 1);
    if (on && !blink) try { auraBack(c, this, F); } catch (e) {} pd0.call(this, c); if (on && !blink) try { auraFront(c, this, F); } catch (e) {} }; }
M.fxTick = () => { for (const p of G.players) try { fxTick(p); } catch (e) {} };

/* ---------- monsters: a real palette per region instead of a colour overlay ---------- */
const RHUE = [null, [95, .45, .85, 1], [275, .5, 1, .85], [195, .7, .9, 1.15], [38, .65, 1, 1.1], [8, .7, 1.2, .9], [350, .5, 1.1, 1], [265, .8, 1, .72], [52, .55, .8, 1.25], [45, .7, 1.25, 1.05]];
function recolor(cv, R) { if (!R) return; const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height), a = d.data, th = R[0] / 360, k = R[1];
  const h2 = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < .2) continue;
    let h = 0, s = 0, l = (mx + mn) / 2; if (mx !== mn) { const dd = mx - mn; s = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn); h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h /= 6; }
    let dh = th - h; if (dh > .5) dh -= 1; if (dh < -.5) dh += 1; h = (h + dh * k + 1) % 1; s = Math.min(1, s * R[2] + (s < .25 ? .3 * k : 0)); l = Math.min(.97, l * R[3]);
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; a[i] = Math.round(h2(p, q, h + 1 / 3) * 255); a[i + 1] = Math.round(h2(p, q, h) * 255); a[i + 2] = Math.round(h2(p, q, h - 1 / 3) * 255); }
  x.putImageData(d, 0, 0); }
{ const ea0 = window.enemyArtJob; window.enemyArtJob = function (key) { const k = String(key), i = k.indexOf('@'); if (i < 0) return ea0(key); const B = ea0(k.slice(0, i)); B.wr = +k.slice(i + 1); return B; };
  const so0 = window.sheetOf; window.sheetOf = function (B) { const S = so0(B); try { if (B && B.wr) recolor(S.cv, RHUE[B.wr]); } catch (e) { console.error('[MWU] recolor', e); } return S; }; }

/* ---------- NPCs built on the hero rig: same proportions and animation quality as the playable characters ---------- */
const NPCS = {}, NPCF = {};
const TIO_HEAD = { ax: 5, ay: 10, bmp: ['..........', '..hhhhhh..', '.hhssssss.', 'hhssssssss', 'hsssssbbbs', 'hsSssssess', 'hsSSsssess', '.hBBBBBBm.', '..BBBBBBB.', '...BBBBB..'], pal: { h: hex('#3a2a20'), s: hex('#d8a070'), S: hex('#b07a4e'), e: hex('#1a1224'), b: hex('#3a2a20'), m: hex('#8a4a3a'), B: hex('#5a3a20') }, faces: {} };
function npcSheet(k) { if (NPCS[k]) return NPCS[k]; const A = HERO.sam.anims; let R, sub;
  if (k === 'tio') { R = samRig({ blade: '#8a8f9c', edge: '#c8ccd6', fuller: '#6a6f7c' }, { col: '#7a3a22' }); R.w1 = Object.assign({}, R.w1, { len: 6, wide: 3, guard: hex('#5a3a22'), gem: hex('#5a3a22'), pommel: hex('#5a3a22'), gl: 6 }); R.head = TIO_HEAD; const sk = mat('#d8a070'); R.m.fore = R.m.hand = sk; R.back.fore = R.back.hand = matB(sk); R.scarf = Object.assign({}, R.scarf, { cols: ['#5a4a3a', '#3a2a20'] }); sub = { idle: A.idle, heavy: A.heavy }; }
  else { R = samRig({ blade: '#7a5236', edge: '#9a6a3e', fuller: '#7a5236' }, { col: '#4a2a78' }); R.w1 = Object.assign({}, R.w1, { len: 15, wide: 1, guard: hex('#ffd060'), gem: hex('#ffe27a'), gw: 1 }); const h = helmHead(R.head, ['hood', '#3a1a5a']); h.pal = Object.assign({}, h.pal, { e: hex('#ffe27a'), s: hex('#b89078'), S: hex('#8a6450') }); h.faces = {}; R.head = h; R.scarf = Object.assign({}, R.scarf, { cols: ['#ffd060', '#c8922a'] }); sub = { idle: A.idle, breath: A.breath }; }
  return NPCS[k] = bakeAll(R, sub, HFW, HFH, HOX, HOY); }
function npcFrame(k, an, t) { const S = npcSheet(k), f = animFrame(S, an, t), key = k + f; if (NPCF[key]) return NPCF[key]; const c = mkCanvas(S.fw, S.fh); c.getContext('2d').drawImage(S.cv, (f % S.cols) * S.fw, Math.floor(f / S.cols) * S.fh, S.fw, S.fh, 0, 0, S.fw, S.fh); return NPCF[key] = c; }
M.npcFrame = npcFrame;
M.npcImg = k => { const key = 'pi_' + k; if (SPRC[key]) return SPRC[key]; try { const f = npcFrame(k, 'idle', 0), c = mkCanvas(104, 112), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(f, HOX - 13, HOY - 38, 26, 28, 0, 0, 104, 112); return SPRC[key] = c.toDataURL(); } catch (e) { return ''; } };
M.dbg = { FXS, petSpr, recolor };
addEventListener('gesturestart', e => e.preventDefault());

/* ---------------------------------------------------------------------
   4. SCREENS: Tio's forge, bag, shops, pets, quests, world map, raid,
      Bian, Hall of Legends, map results. All are real panels of UI.S.
   --------------------------------------------------------------------- */
const B_ = (a, label, cls, dis) => `<button class="${cls || ''}" data-a="${a}"${dis ? ' disabled' : ''}>${label}</button>`;
const resBar = () => `<p class="res"><b class="g">${img('coin', 'ri')}${SAVE.gold}</b><b>${t('level', { n: SAVE.lvl })}</b></p>`;
const panel = (ic, title, body, foot) => `<div class="panel wide wp">${hd(ic, title, resBar())}${body}<div class="row end">${foot || ''}${B_('wback', TR('Back', 'Kembali'))}</div></div>`;
const tabs = (list, cur, act) => `<div class="row wtabs">${list.map(([k, n, bd]) => B_(act + ':' + k, esc(n) + (bd ? `<i class="wbd">${bd}</i>` : ''), 'seg ' + (k === cur ? 'on' : ''))).join('')}</div>`;
const chips = R => { let h = '<div class="chips">'; if (R.gold) h += `<span class="chip ${SAVE.gold >= R.gold ? 'ok' : 'no'}">${img('coin', 'ci')}${R.gold}</span>`; for (const id in R.mats) h += `<span class="chip ${have(id) >= R.mats[id] ? 'ok' : 'no'}">${img(ico(id), 'ci')}${have(id)}/${R.mats[id]} ${esc(nameOf(id))}</span>`; return h + '</div>'; };
const can = R => SAVE.gold >= (R.gold || 0) && Object.keys(R.mats).every(id => have(id) >= R.mats[id]);
const pay = R => { SAVE.gold -= R.gold || 0; const w = WS(); for (const id in R.mats) w.mats[id] = (w.mats[id] | 0) - R.mats[id]; };
const npc = (k, name, line) => `<div class="wnpc"><img src="${M.npcImg(k)}" alt=""><div><b>${name}</b><p>${esc(line)}</p></div></div>`;
const empty = s => `<li><div class="tx"><small>${s}</small></div></li>`;
function fullSt(id, lv) { const st = gearStats(id, lv), s = SWORDS[id]; if (GEAR[id].slot === 'sword' && s && s.crit) st.crit = s.crit; return st; }
const elemTx = id => { const g = GEAR[id], e = g && g.slot === 'sword' && SWORDS[id] && SWORDS[id].elem; return e === 'fire' ? TR(' · Fire: burns', ' · Api: membakar') : e === 'ice' ? TR(' · Ice: chills', ' · Es: membekukan') : e === 'bolt' ? TR(' · Lightning: chains', ' · Petir: berantai') : ''; };
const refreshHeroes = () => { for (const p of G.players || []) { try { bakeHero(p.ch); p.refresh(); } catch (e) {} } };
function matGrid() { let h = '<div class="wgrid">'; for (const id in MAT) { const n = have(id), m = MAT[id]; h += `<div class="wcell ${n ? '' : 'zero'}" style="--rc:${RCOL[m.q]}">${img(ico(id), 'gi')}<b>${n}</b><small>${esc(m.n)}</small><em>${m.craft ? 'Tio' : m.mine ? TR('Mining', 'Tambang') : esc(TR(REG[m.r].n, REG[m.r].idn))}</em></div>`; } return h + '</div>'; }

/* transient overlay used by the forge and by egg hatching */
M.fx = function (html, ms, cb, cls) { let el = document.getElementById('wfx'); if (!el) { el = document.createElement('div'); el.id = 'wfx'; document.body.appendChild(el); }
  el.innerHTML = html; el.className = 'on ' + (cls || ''); let fin = 0; const done = () => { if (fin) return; fin = 1; el.className = ''; el.innerHTML = ''; el.onclick = null; if (cb) cb(); }; if (ms) setTimeout(done, ms); return { el, done }; };
M.forgeFx = function (id, lv, cb) { const nm = nameOf(id) + (lv ? ' +' + lv : ''), a = M.npcFrame('tio', 'heavy', 6).toDataURL(), b = M.npcFrame('tio', 'heavy', 24).toDataURL();
  M.fx(`<div class="wforge"><div class="wf-t"><img class="t0" src="${a}" alt=""><img class="t1" src="${b}" alt=""><i class="s1"></i><i class="s2"></i><i class="s3"></i></div><div class="wf-i"><img src="${IC(ico(id))}" alt=""><b>${esc(nm)}</b></div></div>`, 1500, cb);
  for (const d of [220, 620, 1020]) setTimeout(() => { try { AU.sfx('clang'); } catch (e) {} }, d); setTimeout(() => { try { AU.sfx('buy'); } catch (e) {} }, 1250); };

UI.S.wresume = function () { setTimeout(() => { if (UI.cur === 'wresume') M.resume(); }, 0); return ''; };

/* ---------- Tio: forge, upgrade ---------- */
UI.S.wtio = function () { const U = M.ui, tab = U.ttab || 'forge', slot = U.tslot || 'sword', w = WS(); let h = '';
  if (U.greet) h += npc('tio', 'Tio', TR('Bring me what the monsters drop and I will hammer it into something worth carrying.', 'Bawakan aku hasil buruanmu, nanti kutempa jadi perlengkapan yang layak dibawa.'));
  h += tabs([['forge', TR('Forge', 'Tempa')], ['up', 'Upgrade'], ['bag', TR('Materials', 'Material')]], tab, 'wttab');
  if (tab === 'forge') { h += `<div class="row wseg">${SLOTS.concat('mat').map(s => B_('wtslot:' + s, TR(...SLOTN[s]), 'seg sm ' + (s === slot ? 'on' : ''))).join('')}</div><ul class="items wl">`;
    const list = slot === 'mat' ? ['ing1', 'ing2', 'ing3'] : Object.values(GEAR).filter(g => g.slot === slot && !g.bian).sort((a, b) => a.r - b.r || a.q - b.q).map(g => g.id);
    for (const id of list) { const R = recipeOf(id), isM = !!MAT[id], own = !isM && owned(id), g = GEAR[id], q = isM ? MAT[id].q : g.q;
      h += `<li class="wr${own ? ' own' : ''}" style="--rc:${RCOL[q]}">${tile(ico(id))}<div class="tx"><b style="color:${RCOL[q]}">${esc(nameOf(id))}</b><small>${isM ? TR('Needed to upgrade equipment. Owned: ', 'Dipakai untuk upgrade perlengkapan. Dimiliki: ') + have(id) : RAR[q] + ' · ' + esc(TR(REG[g.r].n, REG[g.r].idn)) + '<br>' + esc(statText(fullSt(id, 0)) + elemTx(id))}</small>${own ? '' : chips(R)}</div><div class="acts">${own ? `<span class="tag">${TR('Owned', 'Dimiliki')}</span>` : B_('wcraft:' + id, TR('Forge', 'Tempa'), 'pri', !can(R))}</div></li>`; }
    h += '</ul>'; }
  else if (tab === 'up') { const list = Object.values(GEAR).filter(g => owned(g.id)).sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || a.r - b.r); h += '<ul class="items wl">'; if (!list.length) h += empty(TR('Forge something first, then I can make it stronger.', 'Tempa sesuatu dulu, nanti bisa kuperkuat.'));
    for (const g of list) { const lv = w.up[g.id] | 0, mx = lv >= MAXUP, R = mx ? null : upgradeCost(g.id, lv);
      h += `<li class="wr" style="--rc:${(g.uc?'#7ae07a':RCOL[g.q])}">${tile(ico(g.id))}<div class="tx"><b style="color:${(g.uc?'#7ae07a':RCOL[g.q])}">${esc(g.n)}${lv ? ' +' + lv : ''}</b><small>${esc(statText(fullSt(g.id, lv)))}${mx ? '' : '<br>→ ' + esc(statText(fullSt(g.id, lv + 1)))}</small>${mx ? '' : chips(R)}</div><div class="acts">${mx ? '<span class="tag">MAX</span>' : B_('wup:' + g.id, 'Upgrade', 'pri', !can(R))}</div></li>`; } h += '</ul>'; }
  else h += matGrid();
  return panel('wi:s:ingot', TR('Tio the Master Blacksmith', 'Tio, Master Blacksmith'), h); };

/* ---------- bag: equipment, materials, titles ---------- */
UI.S.wbag = function () { const U = M.ui, tab = U.btab || 'eq', w = WS(), who = U.who || (U.who = SAVE.char); let h = tabs([['eq', TR('Equipment', 'Perlengkapan')], ['mat', TR('Materials', 'Material')], ['ttl', TR('Titles', 'Gelar')]], tab, 'wbtab');
  if (tab === 'eq') { const s = calcStats(who), slot = U.bslot || 'sword', cur = sl => sl === 'sword' ? SAVE.eq[who].sword : sl === 'armor' ? SAVE.eq[who].armor : sl === 'pet' ? w.pg : w.eq[who][sl], nmOf = (sl, id) => GEAR[id] ? GEAR[id].n : sl === 'sword' ? NM.sword(id) : sl === 'armor' ? NM.armor(id) : id, icOf = (sl, id) => sl === 'sword' ? 'sword:' + id : sl === 'armor' ? 'armor:' + id : ico(id);
    h += `<div class="row">${B_('wwho:sam', 'SAM', 'seg ' + (who === 'sam' ? 'on' : ''))}${B_('wwho:sya', 'SYA', 'seg ' + (who === 'sya' ? 'on' : ''))}<span class="sum">${t('sum', { hp: s.maxHp, a: Math.round(s.atk), d: Math.round(s.def), c: Math.round(s.crit * 100) })}</span></div><div class="wslots">`;
    for (const sl of SLOTS) { const id = cur(sl); h += `<button class="wslot ${sl === slot ? 'on' : ''}" data-a="wbslot:${sl}">${img(id ? icOf(sl, id) : 'wi:s:' + sl, 'si2' + (id ? '' : ' dim'))}<small>${TR(...SLOTN[sl])}</small><b>${id ? esc(nmOf(sl, id)) : '—'}</b></button>`; }
    h += '</div><ul class="items wl">'; const ids = slot === 'sword' ? SAVE.swords.slice() : slot === 'armor' ? SAVE.armors.slice() : Object.keys(w.gear).filter(id => GEAR[id] && GEAR[id].slot === slot);
    if (!ids.length) h += empty(TR('Nothing here yet. Tio can forge it.', 'Belum ada. Tio bisa menempanya.'));
    for (const id of ids) { const g = GEAR[id], on = cur(slot) === id, st = g ? statText(fullSt(id, w.up[id] | 0)) + elemTx(id) : slot === 'sword' ? t('atk', { n: SWORDS[id].atk + (SAVE.upg[id] || 0) * 2 }) : t('def', { n: ARMORS[id].def }), fixed = slot === 'sword' || slot === 'armor';
      h += `<li class="wr ${on ? 'on' : ''}" style="--rc:${g ? (g.uc?'#7ae07a':RCOL[g.q]) : '#3a2e58'}">${tile(icOf(slot, id))}<div class="tx"><b style="color:${g ? (g.uc?'#7ae07a':RCOL[g.q]) : '#f0e3c2'}">${esc(nmOf(slot, id))}${g && w.up[id] ? ' +' + w.up[id] : ''}</b><small>${esc(st)}</small></div><div class="acts">${on ? (fixed ? `<span class="tag">${t('equipped')}</span>` : B_('wequip:' + slot + ':', TR('Remove', 'Lepas'))) : B_('wequip:' + slot + ':' + id, t('equip'), 'pri')}</div></li>`; }
    h += '</ul>'; }
  else if (tab === 'mat') h += matGrid();
  else { h += '<ul class="items wl">'; if (!w.titles.length) h += empty(TR('No title yet. Quests and the Hall of Legends award them.', 'Belum punya gelar. Gelar didapat dari quest dan Hall of Legends.'));
    for (const k of w.titles) if (TITLES[k]) h += `<li class="wr ${w.title === k ? 'on' : ''}" style="--rc:#7af0ff"><div class="tx"><b style="color:#7af0ff">${esc(TR(...TITLES[k]))}</b></div><div class="acts">${w.title === k ? B_('wtitle:', TR('Hide', 'Sembunyikan')) : B_('wtitle:' + k, TR('Wear', 'Pakai'), 'pri')}</div></li>`; h += '</ul>'; }
  return panel('chest', TR('Bag and Equipment', 'Tas dan Perlengkapan'), h); };

/* ---------- item shop ---------- */
UI.S.wshop = function () { const rows = [['pot', 'potion', TR('Potion', 'Ramuan'), TR('Restores health in battle. Owned: ', 'Memulihkan darah saat bertarung. Dimiliki: ') + SAVE.potions, 40], ['pot5', 'potion', TR('Potion ×5', 'Ramuan ×5'), TR('Bundle price.', 'Harga paket.'), 185]];
  for (let r = 0; r < 10; r++) if (qval('reg' + r) > 0) rows.push(['m' + r + 'a', ico('m' + r + 'a'), MAT['m' + r + 'a'].n, TR('Common material from ', 'Material umum dari ') + TR(REG[r].n, REG[r].idn) + '. ' + TR('Owned: ', 'Dimiliki: ') + have('m' + r + 'a'), 30 * (r + 1)]);
  let h = `<p class="hint">${TR('Clear a map in a region and its common material is sold here.', 'Selesaikan satu map di suatu wilayah, material umumnya akan dijual di sini.')}</p><ul class="items wl">`;
  for (const [k, ic, n, d, c] of rows) h += `<li class="wr">${tile(ic)}<div class="tx"><b>${esc(n)}</b><small>${esc(d)}</small></div><div class="acts">${B_('wbuy:' + k, img('coin', 'ci') + c, 'pri', SAVE.gold < c)}</div></li>`;
  return panel('potion', TR('Item Shop', 'Toko Item'), h + '</ul>'); };

/* ---------- egg shop and pets ---------- */
UI.S.wegg = function () { const U = M.ui, tab = U.etab || 'egg', w = WS(); let h = tabs([['egg', TR('Eggs', 'Telur')], ['pet', TR('My pets', 'Pet saya') + ' (' + w.pets.length + ')']], tab, 'wetab');
  if (tab === 'egg') { h += '<ul class="items wl">'; for (const k in EGG) { const E = EGG[k], n = w.eggs[k] | 0, odds = E.odds.map((o, i) => o ? `<i style="color:${PCOL[i]}">${PTIER[i]} ${o}%</i>` : '').filter(Boolean).join(' '), src = k === 'royal' ? TR('From Bian and quests.', 'Dari Bian dan quest.') : k === 'dragon' ? TR('35% chance after defeating a Dragon boss.', 'Peluang 35% setelah mengalahkan boss Dragon.') : '';
      h += `<li class="wr" style="--rc:${E.col}">${tile('wi:e:' + k)}<div class="tx"><b style="color:${E.col}">${TR(...E.n)} ×${n}</b><small class="odds">${odds}</small>${src ? `<small>${src}</small>` : ''}</div><div class="acts">${E.cost ? B_('wegbuy:' + k, img('coin', 'ci') + E.cost, '', SAVE.gold < E.cost) : ''}${B_('whatch:' + k, TR('Hatch', 'Tetaskan'), 'pri', n < 1)}</div></li>`; } h += '</ul>'; }
  else { const gear = Object.keys(w.gear).filter(id => GEAR[id] && GEAR[id].slot === 'pet'); if (gear.length) h += `<div class="row wseg"><span class="sum">${TR('Pet gear:', 'Alat pet:')}</span>${gear.map(id => B_('wequip:pet:' + (w.pg === id ? '' : id), esc(GEAR[id].n), 'seg sm ' + (w.pg === id ? 'on' : ''))).join('')}</div>`;
    h += '<ul class="items wl">'; if (!w.pets.length) h += empty(TR('No pets yet. Buy an egg and hatch it.', 'Belum punya pet. Beli telur lalu tetaskan.'));
    for (const p of w.pets.slice().sort((a, b) => PET[b.k].t - PET[a.k].t || b.lv - a.lv)) { const P = PET[p.k], on = p.u === w.pet, mx = (p.st | 0) >= PSTAR, R = mx ? null : starCost(p), dup = !mx && w.pets.some(q => q !== p && q.k === p.k && q.u !== w.pet);
      h += `<li class="wr ${on ? 'on' : ''}" style="--rc:${PCOL[P.t]}">${tile('wi:p:' + p.k)}<div class="tx"><b style="color:${PCOL[P.t]}">${esc(P.n)} ${'★'.repeat(p.st | 0)}${p.v ? ' ✔' : ''}</b><small>${PTIER[P.t]} · Lv ${p.lv}${p.lv < PMAX ? ' (' + Math.floor(p.xp || 0) + '/' + petNeed(p.lv) + ')' : ' MAX'} · ${TR('Attack and health', 'Serangan dan darah')} +${pct(petPow(p))}<br>${TR(...PSK[P.sk])}</small>${mx ? '' : chips(R)}</div><div class="acts">${B_('wpeteq:' + p.u, on ? TR('Rest', 'Istirahat') : TR('Follow me', 'Ikut aku'), on ? '' : 'pri')}${mx ? '' : B_('wpetup:' + p.u, '★ Upgrade', '', !can(R))}${dup ? B_('wpetmg:' + p.u, TR('Merge twin', 'Gabung kembar')) : ''}</div></li>`; } h += '</ul>'; }
  return panel('wi:e:rare', TR('Pet Egg Shop', 'Toko Telur Pet'), h); };

/* ---------- quest board ---------- */
UI.S.wquest = function () { const U = M.ui, cat = U.qcat || 'daily'; let h = tabs(QCAT.map(c => [c[0], TR(c[1], c[2]), claimable(c[0]) || '']), cat, 'wqcat') + '<ul class="items wl">';
  for (const q of questList(cat)) { const ok = q.p >= q.n, hid = cat === 'hidden' && !ok && !q.done;
    h += `<li class="wr ${q.done ? 'own' : ''}" style="--rc:${ok ? '#7ae07a' : '#3a2e58'}"><div class="tx"><b>${hid ? '???' : esc(TR(...q.tx))}</b><div class="pbar"><i style="width:${Math.round(100 * q.p / q.n)}%"></i><span>${hid ? '?' : q.p + ' / ' + q.n}</span></div><small class="rw">${TR('Reward: ', 'Hadiah: ')}${hid ? '???' : esc(rewardText(q.rw))}</small></div><div class="acts">${q.done ? '<span class="tag">✓</span>' : B_('wclaim:' + q.id, TR('Claim', 'Klaim'), 'pri', !ok)}</div></li>`; }
  return panel('scroll', TR('Quest Board', 'Papan Misi'), h + '</ul>'); };

/* ---------- world map: 10 regions, 50 maps ---------- */
UI.S.wworld = function () { let h = '<ol class="modes wreg">'; REG.forEach((R, r) => { const i0 = W0 + r * 5, lock = lockReason(i0), n = qval('reg' + r);
    h += `<li class="mc ${lock ? 'lk' : ''}"><div class="mimg"><img src="${sceneURL(i0)}" alt="" style="filter:${R.css || 'none'}">${lock ? img('lock', 'lki') : ''}<span class="mdf">Lv ${R.lv}+</span></div><div class="mtx"><b>${r + 1}. ${esc(TR(R.n, R.idn))}</b><small class="${lock ? 'req' : ''}">${lock ? esc(lock) : n + ' / 5 map'}</small><small class="rw">${esc(R.mats.map(m => m[0]).join(', '))}</small></div>${B_('wreg:' + r, lock ? t('locked') : TR('Open', 'Buka'), lock ? '' : 'pri', !!lock)}</li>`; });
  return panel('flag_' + LANG, TR('World Map: 50 maps', 'Peta Dunia: 50 map') + ' (' + qval('maps') + '/50)', h + '</ol>'); };
UI.S.wregion = function () { const r = M.ui.reg | 0, R = REG[r]; let h = `<p class="hint">${R.mech ? TR('Hazard: ', 'Bahaya: ') + TR(...MECH[R.mech]) + '. ' : ''}${TR('Monsters: ', 'Monster: ')}${esc(R.nm.join(', '))}.</p><ul class="items wl">`;
  for (let m = 0; m < 5; m++) { const i = W0 + r * 5 + m, st = STAGES[i], S = mapGet(i), lock = lockReason(i), gift = st.gift && !S.h ? nameOf(st.gift) : '';
    h += `<li class="wr ${S.c ? 'on' : ''}" style="--rc:${S.c ? '#7ae07a' : '#3a2e58'}"><span class="ic wn">${r + 1}-${m + 1}</span><div class="tx"><b>${esc(st.name)} ${SAVE.best[i] ? `<i class="gr g${SAVE.best[i]}">${SAVE.best[i]}</i>` : ''}</b><small>${m === 4 ? 'BOSS: ' : m === 2 && R.sub ? 'Sub boss: ' : TR('Guardian: ', 'Penjaga: ')}${esc(NM.enemy(st.boss))} · Level ${R.lv + m}+</small><small class="rw">${S.c ? '✓ ' + TR('Cleared', 'Selesai') : TR('First clear: ', 'Hadiah pertama: ') + (150 * (r + 1) + 50 * m) + ' gold' + (m === 4 ? ', ' + TR('egg', 'telur') : '')} · ${S.h ? '✦ ' + TR('Treasure found', 'Harta ditemukan') : TR('Hidden treasure', 'Harta tersembunyi') + (gift ? ': ' + esc(gift) : '')}${S.x ? ' · ✔ ' + TR('All chests', 'Semua peti') : ''}</small></div><div class="acts">${lock ? `<span class="tag dim">${esc(lock)}</span>` : B_('stage:' + i, TR('Enter', 'Masuk'), 'pri')}</div></li>`; }
  return panel('flag_' + LANG, (r + 1) + '. ' + TR(R.n, R.idn), h + '</ul>'); };

/* ---------- boss raid ---------- */
UI.S.wraid = function () { let h = `<p class="hint">${TR('Fight a boss you have already beaten again for its rare materials.', 'Lawan lagi boss yang sudah pernah kamu kalahkan untuk material langkanya.')}</p><ul class="items wl">`, n = 0;
  REG.forEach((R, r) => { for (const m of [2, 4]) { const i = W0 + r * 5 + m; if ((m === 2 && !R.sub) || !mapGet(i).c) continue; n++; const k = STAGES[i].boss;
      h += `<li class="wr" style="--rc:${m === 4 ? '#ff5a4a' : '#ffb040'}">${tile(ENEMY[k].dragon ? 'dragon' : 'bossskull')}<div class="tx"><b>${esc(NM.enemy(k))}</b><small>${esc(TR(R.n, R.idn))} ${r + 1}-${m + 1} · HP ${ENEMY[k].hp}${ENEMY[k].dragon ? ' · ' + TR('Dragon Egg 35%', 'Telur Naga 35%') : ''}</small></div><div class="acts">${B_('stage:' + i, TR('Fight', 'Lawan'), 'pri')}</div></li>`; } });
  if (!n) h += empty(TR('No boss defeated yet. Clear map 3 or 5 of a region first.', 'Belum ada boss yang dikalahkan. Selesaikan map 3 atau 5 di suatu wilayah dulu.'));
  return panel('bossskull', 'Boss Raid', h + `</ul><div class="row">${B_('stage:8', esc(NM.stage(8)), '', !SAVE.best[6])}</div>`); };

/* ---------- Bian ---------- */
UI.S.wbian = function () { const B = WS().bian; if (!bianHere()) return panel('wi:s:crest', 'Bian', `<p class="hint">${TR('The merchant has moved on.', 'Sang pedagang sudah pergi.')}</p>`);
  const left = Math.max(0, B.until - Date.now()); let h = npc('bian', 'Bian', TR('Rare things for those lucky enough to find me. I never stay long.', 'Barang langka untuk yang beruntung menemukanku. Aku tak pernah lama.')) + `<p class="hint">${TR('Leaves in', 'Pergi dalam')} ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')} · ${B.src === 'srv' ? TR('Appearance and stock decided by the server', 'Kemunculan dan stok ditentukan server') : TR('Appearance and stock kept on this device', 'Kemunculan dan stok tersimpan di perangkat ini')}</p><ul class="items wl">`;
  for (const k in B.stock) { const g = BIAN_GOODS[k]; if (!g) continue; const id = g[1], n = B.stock[k] | 0, own = g[0] === 'g' && owned(id), q = g[0] === 'g' ? GEAR[id].q : g[0] === 'e' ? 2 : MAT[id].q;
    h += `<li class="wr" style="--rc:${RCOL[q]}">${tile(ico(id))}<div class="tx"><b style="color:${RCOL[q]}">${esc(nameOf(id))}</b><small>${g[0] === 'g' ? esc(statText(fullSt(id, 0))) : g[0] === 'e' ? TR('Pet egg', 'Telur pet') : TR('Crafting material', 'Material crafting')} · ${TR('Stock', 'Stok')}: ${n}</small></div><div class="acts">${own ? `<span class="tag">${TR('Owned', 'Dimiliki')}</span>` : B_('wbbuy:' + k, img('coin', 'ci') + g[2], 'pri', n < 1 || SAVE.gold < g[2])}</div></li>`; }
  return panel('wi:s:crest', TR('Bian the Mysterious Merchant', 'Bian, Pedagang Misterius'), h + '</ul>'); };

/* ---------- Hall of Legends ---------- */
UI.S.whall = function () { const H = M.hall; if (!H) { hallLoad().then(() => UI.refreshIf('whall')).catch(() => {}); return panel('trophy', 'Hall of Legends', `<p class="hint">${TR('Loading…', 'Memuat…')}</p>`); }
  let h = `<p class="hint">${TR('Hold a Top 3 place for 7 days in a row and your name is carved here for good, with an exclusive title.', 'Pertahankan posisi Top 3 selama 7 hari berturut-turut, namamu diabadikan di sini dengan gelar eksklusif.')}</p><div class="cols three whc">`;
  for (const [cat, nm] of HCAT) { const cur = H.cur[cat] || [], stt = (H.state && H.state.cats && H.state.cats[cat]) || {}; h += `<section><h3>${nm}</h3><ol class="whl">`;
    for (let k = 0; k < 3; k++) { const e = cur[k]; h += `<li>${e ? `<b>${k + 1}. ${esc(e.name)}</b><small>${e.v} · ${stt[e.uid] ? TR('day ', 'hari ke-') + (stt[e.uid].streak | 0) + ' / 7' : TR('streak not recorded yet', 'streak belum tercatat')}</small>` : `<small>${k + 1}. —</small>`}</li>`; }
    h += `</ol><small class="rw">${cat === 'overall' ? 'Legend of Dragon-Slayer (1), Grand Champion (2-3)' : cat === 'pvp' ? 'PvP Grandmaster' : 'Ultimate Boss Slayer'}</small></section>`; }
  h += `</div><h3>${TR('Immortalised', 'Diabadikan')}</h3><ul class="items wl">`; if (!H.legends.length) h += empty(TR('No legend yet. The first name could be yours.', 'Belum ada legenda. Nama pertama bisa jadi milikmu.'));
  for (const l of H.legends.slice().reverse().slice(0, 30)) h += `<li class="wr on" style="--rc:#ffd060">${tile('trophy')}<div class="tx"><b style="color:#ffd060">${esc(l.name)}</b><small>${esc(l.title || '')} · ${esc((HCAT.find(c => c[0] === l.cat) || [0, l.cat])[1])} #${l.rank | 0}<br>${esc(l.from || '')} → ${esc(l.to || '')}</small></div></li>`;
  h += `</ul><p class="hint">${H.src === 'srv' ? TR('Daily ranks are recorded by the server.', 'Peringkat harian dicatat oleh server.') : TR('The server that records daily ranks is not active yet, so this shows the live Top 3 only.', 'Server pencatat peringkat harian belum aktif, jadi yang tampil baru Top 3 saat ini.')}</p>`;
  return panel('trophy', 'Hall of Legends', h, B_('whallr', TR('Refresh', 'Muat ulang'))); };

/* ---------- result screen for world maps ---------- */
{ const win0 = UI.S.win; UI.S.win = function (r) { if (!r || !isWorld(r.i) || (NET.on && NET.role === 'guest')) return win0.call(this, r);
    const L = M.last && M.last.i === r.i ? M.last : { rw: { mats: {} }, mats: {}, open: 0, total: 0 }, st = STAGES[r.i], nx = r.i + 1, m = Math.floor(r.sec / 60), s = String(r.sec % 60).padStart(2, '0'), canNext = isWorld(nx) && !lockReason(nx);
    let got = ''; for (const id in L.mats) got += `<span class="chip ok">${img(ico(id), 'ci')}${L.mats[id]} ${esc(nameOf(id))}</span>`;
    return `<div class="panel wide wp win"><h2>${TR('MAP CLEARED', 'MAP SELESAI')}</h2><p>${esc(TR(REG[st.r].n, REG[st.r].idn))} ${st.wl} · ${esc(st.name)}</p><div class="grade g${r.grade}">${r.grade}</div>
      <dl><dt>${t('win.time')}</dt><dd>${m}:${s}</dd><dt>${t('win.kills')}</dt><dd>${r.s.kills}</dd><dt>${t('win.gold')}</dt><dd>${r.s.gold} +${r.bonus}</dd><dt>${TR('Chests', 'Peti')}</dt><dd>${L.open} / ${L.total}${L.hidden ? ' ✦' : ''}</dd></dl>
      <p class="rw">${L.first ? TR('First clear reward: ', 'Hadiah pertama: ') : TR('Clear reward: ', 'Hadiah: ')}${esc(rewardText(L.rw))}</p>${got ? `<div class="chips">${got}</div>` : ''}
      <nav class="menu">${canNext ? B_('stage:' + nx, TR('Next map', 'Map berikutnya'), 'pri') : ''}${B_('wtolobby', 'Lobby', canNext ? '' : 'pri')}${B_('stage:' + r.i, TR('Play again', 'Main lagi'))}${B_('quit', NET.on ? t('stagesel') : t('worldmap'))}</nav></div>`; }; }

/* ---------- entries in the existing mode hub and pause menu (the title screen is untouched) ---------- */
{ const map0 = UI.S.map; UI.S.map = function () { const h = map0.call(this), card = (ic, im, css, nm, d, sub, a, btn) => `<li class="mc"><div class="mimg"><img src="${im}" alt="" style="filter:${css}"><span class="mdf">${TR('NEW', 'BARU')}</span></div><div class="mtx"><b>${img(ic)}${nm}</b><p>${d}</p><small>${sub}</small></div><button class="pri" data-a="${a}">${btn}</button></li>`;
    const add = card('crown', sceneURL(LOBBY), 'saturate(1.2)', 'Lobby World', TR('Walk the town: Tio the blacksmith, shops, quests, portals.', 'Jelajahi kota: Tio si pandai besi, toko, misi, portal.'), TR('Pets, crafting, Hall of Legends', 'Pet, crafting, Hall of Legends'), 'wlobby', t('mode.enter')) +
      card('flag_' + LANG, sceneURL(W0 + 25), REG[5].css, TR('World Map', 'Peta Dunia'), TR('50 maps across 10 regions, each with its own monsters and boss.', '50 map di 10 wilayah, tiap wilayah punya monster dan boss sendiri.'), qval('maps') + ' / 50 map', 'wopen:wworld', TR('Open', 'Buka'));
    const row = `<div class="row">${B_('wopen:wbag', img('chest', 'bi') + TR('Bag', 'Tas'))}${B_('wopen:wquest', img('scroll', 'bi') + TR('Quests', 'Misi') + (QCAT.reduce((a, c) => a + claimable(c[0]), 0) ? ' •' : ''))}${B_('wopen:wegg', img('wi:e:basic', 'bi') + 'Pet')}</div>`;
    return h.replace('<ol class="modes">', '<ol class="modes">' + add).replace('</ol>', '</ol>' + row); };
  const p0 = UI.S.pause; UI.S.pause = function (a) { const h = p0.call(this, a); if (NET.on && NET.role === 'guest') return h; const k = h.lastIndexOf('</nav>'); return k < 0 ? h : h.slice(0, k) + B_('wopen:wbag', TR('Bag and equipment', 'Tas dan perlengkapan')) + B_('wopen:wquest', TR('Quests', 'Misi')) + h.slice(k); }; }

/* ---------- actions ---------- */
Object.assign(UIX, {
  wback() { M.ui.greet = 0; if (this.ret.length) this.show(this.ret.pop()); else if (G.lvl && G.state === 'pause') M.resume(); else this.show(G.lvl ? 'pause' : 'map'); },
  wopen(n) { M.ui.greet = 0; if (UI.S[n]) this.go(n); }, wlobby() { M.travel(LOBBY); }, wtolobby() { M.travel(LOBBY); },
  wttab(k) { M.ui.ttab = k; M.ui.greet = 0; this.show('wtio'); }, wtslot(s) { M.ui.tslot = s; this.show('wtio'); }, wbtab(k) { M.ui.btab = k; this.show('wbag'); }, wbslot(s) { M.ui.bslot = s; this.show('wbag'); }, wwho(c) { M.ui.who = c; this.show('wbag'); },
  wetab(k) { M.ui.etab = k; this.show('wegg'); }, wqcat(k) { M.ui.qcat = k; this.show('wquest'); }, wreg(r) { M.ui.reg = +r; this.go('wregion'); }, whallr() { M.hall = null; this.show('whall'); },
  wcraft(id) { const R = recipeOf(id), isM = !!MAT[id]; if (!R || !can(R) || (!isM && owned(id))) return; pay(R); if (isM) give(id, 1); else { grant(id); const g = GEAR[id], w = WS(), who = M.ui.who || SAVE.char; if (g.slot === 'pet') { if (!w.pg) w.pg = id; } else if (g.slot !== 'sword' && g.slot !== 'armor' && !w.eq[who][g.slot]) w.eq[who][g.slot] = id; }
    ev('craft'); saveGame(); refreshHeroes(); M.forgeFx(id, 0, () => { UI.note(isM ? 'item' : 'legend', { t: TR('Forged', 'Berhasil ditempa'), s: nameOf(id), ic: ico(id) }); if (UI.cur === 'wtio') UI.show('wtio'); }); },
  wup(id) { const w = WS(), lv = w.up[id] | 0; if (!owned(id) || lv >= MAXUP) return; const R = upgradeCost(id, lv); if (!can(R)) return; pay(R); w.up[id] = lv + 1; ev('upg'); saveGame(); refreshHeroes(); M.forgeFx(id, lv + 1, () => { if (UI.cur === 'wtio') UI.show('wtio'); }); },
  wequip(slot, id) { const w = WS(), who = M.ui.who || SAVE.char; if (id && !(slot === 'sword' ? SAVE.swords.includes(id) : slot === 'armor' ? SAVE.armors.includes(id) : w.gear[id])) return;
    if (slot === 'sword' || slot === 'armor') { if (id) SAVE.eq[who][slot] = id; } else if (slot === 'pet') w.pg = id || ''; else if (id) w.eq[who][slot] = id; else delete w.eq[who][slot];
    saveGame(); refreshHeroes(); this.show(this.cur === 'wegg' ? 'wegg' : 'wbag'); },
  wtitle(k) { WS().title = k || ''; saveGame(); this.show('wbag'); },
  wbuy(k) { const c = k === 'pot' ? 40 : k === 'pot5' ? 185 : MAT[k] ? 30 * (MAT[k].r + 1) : 0; if (!c || SAVE.gold < c) return; SAVE.gold -= c; if (k === 'pot') SAVE.potions++; else if (k === 'pot5') SAVE.potions += 5; else give(k, 1); AU.sfx('buy'); saveGame(); this.show('wshop'); },
  wegbuy(k) { const E = EGG[k], w = WS(); if (!E || !E.cost || SAVE.gold < E.cost) return; SAVE.gold -= E.cost; w.eggs[k] = (w.eggs[k] | 0) + 1; AU.sfx('buy'); saveGame(); this.show('wegg'); },
  whatch(k) { const p = hatch(k); if (!p) return; const P = PET[p.k], dr = P.t === 5, col = PCOL[P.t]; refreshHeroes(); AU.sfx('warn');
    const f = M.fx(`<div class="whatch" style="--rc:${col}"><img class="egg" src="${IC('wi:e:' + k)}" alt=""><div class="rev"><i class="burst"></i><img src="${IC('wi:p:' + p.k)}" alt=""><b>${esc(P.n)}</b><small>${PTIER[P.t]}</small><em>${TR('Tap to continue', 'Ketuk untuk lanjut')}</em></div></div>`, 0, () => { M.ui.etab = 'pet'; if (UI.cur === 'wegg') UI.show('wegg'); }, dr ? 'dragon' : '');
    const T = dr ? 2400 : 1500; setTimeout(() => { try { AU.sfx(dr ? 'roar' : P.t >= 3 ? 'levelup' : 'check'); } catch (e) {} f.el.classList.add('open'); f.el.onclick = f.done; }, T); },
  wpeteq(u) { const w = WS(); u = +u; w.pet = w.pet === u ? 0 : u; M.pe = null; saveGame(); refreshHeroes(); this.show('wegg'); },
  wpetup(u) { const w = WS(), p = w.pets.find(q => q.u === +u); if (!p || (p.st | 0) >= PSTAR) return; const R = starCost(p); if (!can(R)) return; pay(R); p.st = (p.st | 0) + 1; AU.sfx('levelup'); saveGame(); refreshHeroes(); this.show('wegg'); },
  wpetmg(u) { const w = WS(), p = w.pets.find(q => q.u === +u); if (!p || (p.st | 0) >= PSTAR) return; const tw = w.pets.filter(q => q !== p && q.k === p.k && q.u !== w.pet).sort((a, b) => a.lv - b.lv)[0]; if (!tw) return; w.pets.splice(w.pets.indexOf(tw), 1); p.st = (p.st | 0) + 1; AU.sfx('levelup'); saveGame(); refreshHeroes(); this.show('wegg'); },
  wclaim(a, b) { claim(b == null ? a : a + ':' + b); this.show('wquest'); },
  wbbuy(k) { bianBuy(+k).then(r => { if (r === 'ok') { AU.sfx('buy'); UI.note('legend', { t: 'Bian', s: nameOf(BIAN_GOODS[+k][1]), ic: ico(BIAN_GOODS[+k][1]) }); refreshHeroes(); } else UI.toast('Bian', r === 'gold' ? TR('Not enough gold.', 'Gold tidak cukup.') : r === 'srv' ? TR('The server refused this purchase.', 'Server menolak pembelian ini.') : TR('That item is gone.', 'Barang itu sudah habis.')); if (UI.cur === 'wbian') UI.show('wbian'); }); }
});
{ const st0 = UIX.stage; UIX.stage = function (x) { const i = +x; if (isWorld(i)) { const lk = lockReason(i); if (lk) { this.toast(TR('Locked', 'Terkunci'), lk); return; } } return st0.call(this, x); }; }
/* REBIRTH hook: internals exported for the saga module (read-only use, nothing is replaced) */
M.X={};for(const q of [['W0',()=>W0],['LOBBY',()=>LOBBY],['HALL',()=>HALL],['TR',()=>TR],['RAR',()=>RAR],['RCOL',()=>RCOL],['REG',()=>REG],['MECH',()=>MECH],['AFFIX',()=>AFFIX],['MAT',()=>MAT],['GEAR',()=>GEAR],['G_',()=>G_],['SLOTS',()=>SLOTS],['SLOTN',()=>SLOTN],['STN',()=>STN],['FLAT',()=>FLAT],['recipeOf',()=>recipeOf],['upgradeCost',()=>upgradeCost],['PET',()=>PET],['EGG',()=>EGG],['TITLES',()=>TITLES],['QUEST',()=>QUEST],['DAILY',()=>DAILY],['WEEKLY',()=>WEEKLY],['QCAT',()=>QCAT],['SHP',()=>SHP],['WS',()=>WS],['rnd01',()=>rnd01],['have',()=>have],['give',()=>give],['owned',()=>owned],['grant',()=>grant],['nameOf',()=>nameOf],['ico',()=>ico],['pct',()=>pct],['mapSt',()=>mapSt],['mapGet',()=>mapGet],['inPvpNow',()=>inPvpNow],['isWorld',()=>isWorld],['localIdx',()=>localIdx],['me',()=>me],['simHere',()=>simHere],['gearStats',()=>gearStats],['statText',()=>statText],['activePet',()=>activePet],['SPRC',()=>SPRC],['pal3',()=>pal3],['matSpr',()=>matSpr],['shp16',()=>shp16],['ev',()=>ev],['qval',()=>qval],['questList',()=>questList],['rewardText',()=>rewardText],['reward',()=>reward],['claim',()=>claim],['claimable',()=>claimable],['SRV',()=>SRV],['dropAt',()=>dropAt],['dropsFor',()=>dropsFor],['BHP',()=>BHP],['BDM',()=>BDM],['HS',()=>HS],['DS',()=>DS],['reg',()=>reg],['genMap',()=>genMap],['TOWN',()=>TOWN],['lockReason',()=>lockReason],['mk',()=>mk],['chibi',()=>chibi],['GY',()=>GY],['TX',()=>TX],['LST',()=>LST],['shove',()=>shove],['fireRain',()=>fireRain],['actBtn',()=>actBtn],['isHub',()=>isHub],['HSTY',()=>HSTY],['HELMV',()=>HELMV],['GLVC',()=>GLVC],['BOTC',()=>BOTC],['helmHead',()=>helmHead],['matB',()=>matB],['FXC',()=>FXC],['swordFx',()=>swordFx],['extras',()=>extras],['auraOf',()=>auraOf],['FXS',()=>FXS],['gearSpr',()=>gearSpr],['RHUE',()=>RHUE],['recolor',()=>recolor],['NPCS',()=>NPCS],['NPCF',()=>NPCF],['npcSheet',()=>npcSheet],['npcFrame',()=>npcFrame],['B_',()=>B_],['resBar',()=>resBar],['panel',()=>panel],['tabs',()=>tabs],['chips',()=>chips],['can',()=>can],['pay',()=>pay],['npc',()=>npc],['empty',()=>empty],['fullSt',()=>fullSt],['elemTx',()=>elemTx],['refreshHeroes',()=>refreshHeroes],['matGrid',()=>matGrid],['tintCanvas',()=>tintCanvas],['hiddenRoom',()=>hiddenRoom],['petPow',()=>petPow],['MAXUP',()=>MAXUP]]){try{M.X[q[0]]=q[1]()}catch(e){}};
console.log('[MWU] Massive World Update loaded:', Object.keys(GEAR).length, 'equipment,', Object.keys(MAT).length, 'materials,', Object.keys(PET).length, 'pets, 50 maps');

})();
