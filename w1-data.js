/* ---------------------------------------------------------------------
   1. DATA TABLES: regions, maps, materials, equipment, pets, eggs
   --------------------------------------------------------------------- */
const W0 = 10, LOBBY = 60, HALL = 61;                 /* stage indexes: 10..59 are the 50 world maps */
const TR = (en, id) => LANG === 'id' ? id : en;
const RAR = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythical', 'Dragon'], RCOL = ['#c8c8d0', '#5cb8ff', '#c58cff', '#ffb040', '#ff5a8a', '#ff4a2a'];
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
  const g = GEAR[id]; if (!g || g.bian) return null; const r = g.r, q = g.q, si = SLOTS.indexOf(g.slot), R = {};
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
