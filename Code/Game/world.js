/*
 * The world pack: everything the game says and shows that is not engine.
 *
 * This is the file that changes when the vault changes. The engine never
 * names a place, a person or a rule number; it reads them from here.
 *
 * Every entry carries where it came from:
 *   src:  a path in the vault (github.com/jecalles/Questing-Time), meaning the
 *         fact is the table's.
 *   made: true, meaning it was made up for the game and is the GM's to keep,
 *         rewrite or strike.
 * NPC wording is always a draft. The facts under it are cited.
 */
window.QT_WORLD = (() => {
  const asOf = { session: 7, label: 'Session Seven', vault: '2026-11-25' };
  const vaultUrl = 'https://github.com/jecalles/Questing-Time/blob/main/';

  // ---------------------------------------------------------------- rules
  // Mechanics/Stat Blocks.md, Quick Reference. One d20 down to one d4 each.
  const races = {
    human: {
      name: 'Human', size: 'm', illuminated: false,
      dice: { pro: 10, con: 20, int: 6, wis: 4, cha: 12, ins: 8 },
      blurb: 'Typically farmers and countryfolk. Salt of the earth, hearty, no-nonsense.',
      abilities: [],
    },
    munchkin: {
      name: 'Munchkin', size: 's', illuminated: false,
      dice: { pro: 4, con: 10, int: 6, wis: 8, cha: 20, ins: 12 },
      blurb: 'Humanoid small people, and a human subspecies with a trace of Elf blood too thin to give them magic.',
      abilities: ['sweetblood'],
    },
    highelf: {
      name: 'High Elf', size: 'm', illuminated: true,
      dice: { pro: 12, con: 6, int: 8, wis: 20, cha: 4, ins: 10 },
      blurb: 'Comical parodies of themselves. Long lives, grace and airs, a stagnant and decadent culture.',
      abilities: ['ancient'],
    },
    fey: {
      name: 'Fey (Seelie)', size: 'm', illuminated: true,
      dice: { pro: 20, con: 4, int: 6, wis: 8, cha: 12, ins: 10 },
      blurb: 'Trickster spirits and faeries.',
      abilities: ['grace', 'trickster', 'ancient'],
    },
    drau: {
      name: 'Drau', size: 'm', illuminated: true,
      dice: { pro: 4, con: 6, int: 10, wis: 12, cha: 8, ins: 20 },
      blurb: 'A cave people, and opportunistic colonizers. Streetsmart and worldly next to the kin they left behind.',
      abilities: ['nightvision'],
    },
    dwarf: {
      name: 'Dwarf', size: 'd', illuminated: true,
      dice: { pro: 12, con: 20, int: 8, wis: 10, cha: 6, ins: 4 },
      blurb: "The City's industrial folk: train-depot logistics, and what fine industry happens locally.",
      abilities: [],
    },
  };

  // Mechanics/Abilities.md. `wired` says whether this slice applies it.
  const abilities = {
    sweetblood: { name: 'Sweet Blood', wired: true,
      text: "Sugar, nutmeg, and mad honey hit a Munchkin's body far harder than they hit anyone else's." },
    ancient: { name: 'Ancient Instinct', wired: true,
      text: 'Illuminated creatures sense the true alignment of anyone near them, passively and without a roll.' },
    grace: { name: "Faerie's Grace", wired: true,
      text: 'Roll Prowess or Instinct for all reactive rolls.' },
    trickster: { name: 'Trickster', wired: false,
      text: 'Roll all deception rolls as Planned Actions and with advantage.' },
    nightvision: { name: 'Night Vision', wired: false,
      text: 'Sees perfectly in the dark. In bright light, rolls Constitution before any check that depends on seeing. Sunglasses cancel the penalty.' },
  };

  // Lore/Factions.md. `kin` is the shared racial identity that lifts a
  // stranger from Misaligned to Neutral (Mechanics, Racial Identity).
  const factions = {
    homesteaders: { name: 'The Homesteaders', kin: ['human', 'munchkin'],
      text: 'The farm folk of the Shire and their kin in the City. They want to be left alone.' },
    families: { name: 'The Five Families', kin: ['munchkin'],
      text: "Five crime families running the Red Line's underground trade." },
    college: { name: 'The College of Mages', kin: [],
      text: 'Canonizes the Derived Magics. The dominant political faction of the City.' },
    merchants: { name: "The Merchants' Guild", kin: [],
      text: "Governs the City's legal trade, such as anyone does." },
    mechanics: { name: 'The Mechanics Guild', kin: ['dwarf'],
      text: "The Dwarves' guild." },
  };

  // Mechanics/Items and Equipment.md for the canon ones. Prices in copper:
  // 1 gold = 10 silver = 1,000 copper.
  const items = {
    stick: { name: 'Walking stick', kind: 'weapon', made: true,
      text: 'Short-ranged melee weapon, bludgeoning. Armed, so no disadvantage on the swing.' },
    lantern: { name: 'Lantern', kind: 'gear', price: 200, made: true,
      text: 'Light is one of the ways out of a swarm. Lighting it is your object interaction.' },
    sunglasses: { name: 'Sunglasses', kind: 'gear', price: 100, src: 'Mechanics/Items and Equipment.md#sunglasses',
      text: 'Tinted lenses. Unremarkable to anyone who is not a cave dweller.' },
    giggle: { name: 'Giggle Juice', kind: 'candy', price: 20, src: 'Mechanics/Items and Equipment.md#giggle-juice',
      text: 'A stimulant. Starts as a sugary drink. Only bites on Munchkin blood.' },
  };

  // Mechanics/Stat Blocks.md, Swarm: the worked example is a swarm of
  // toadstools, with these dice and this drop at three clicks.
  const enemies = {
    toadstools: {
      name: 'A swarm of toadstools', short: 'The swarm', kind: 'swarm',
      dice: { pro: 4, con: 10, int: 6, wis: 8, cha: 20, ins: 12 },
      drop: { at: 3, dice: { pro: 4, con: 8, int: 4, wis: 6, cha: 12, ins: 10 },
        text: 'Half its bodies are gone. It drops an order.' },
      dead: 5,
      zones: ['By the bar', 'Round the hole'], zone: 1, start: 0,
      src: 'Mechanics/Stat Blocks.md#swarm',
    },
  };

  const start = { map: 'square', x: 15, y: 9, dir: 0, copper: 350, items: { stick: 1 } };

  // ----------------------------------------------------------------- maps
  function mk(w, h, fill) {
    const g = Array.from({ length: h }, () => Array(w).fill(fill));
    const api = {
      fill(x, y, ww, hh, ch) {
        for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (g[j] && i >= 0 && i < w) g[j][i] = ch;
        return api;
      },
      put(x, y, ch) { if (g[y] && x >= 0 && x < w) g[y][x] = ch; return api; },
      many(ch, pts) { for (const [x, y] of pts) api.put(x, y, ch); return api; },
      house(x, y, ww, roofRows, roofCh, opt = {}) {
        api.fill(x, y, ww, roofRows, roofCh);
        const wy = y + roofRows;
        api.fill(x, wy, ww, 2, opt.wall || 'H');
        for (const dx of opt.windows || []) api.put(x + dx, wy + 1, opt.win || 'w');
        if (opt.door != null) api.put(x + opt.door, wy + 1, opt.doorCh || 'D');
        return api;
      },
      room(w2, h2) {
        api.fill(0, 0, w2, h2, 'V').fill(1, 1, w2 - 2, 1, 'W').fill(1, 2, w2 - 2, h2 - 3, '_');
        return api;
      },
      done() { return g.map((r) => r.join('')); },
    };
    return api;
  }

  // g: ground art, o: standing object, over: drawn above everyone.
  const legend = {
    '.': { g: 'grass' }, ',': { g: 'grass2' }, ':': { g: 'cobble' }, '=': { g: 'road' }, '#': { g: 'brick' },
    ';': { g: 'cobble2', solid: true, bump: 'redline' },
    '~': { g: 'water', solid: true }, 'b': { g: 'bridge' }, 'u': { g: 'bridge', solid: true, bump: 'bridge' },
    'T': { g: 'grass', o: 'tree', solid: true }, 't': { g: 'grass', o: 'bush', solid: true },
    'L': { g: 'cobble', o: 'lamp', solid: true },
    'X': { g: 'grass', over: 'rail', solid: true }, 'x': { g: 'road', over: 'rail' },
    'Z': { g: 'water', over: 'rail', solid: true }, 'Y': { g: 'grass', o: 'pylon', over: 'rail', solid: true },
    '1': { g: 'roof_drum', solid: true }, '2': { g: 'roof_store', solid: true }, '3': { g: 'roof_pink', solid: true },
    '4': { g: 'roof_mustard', solid: true }, '5': { g: 'roof_thatch', solid: true }, '6': { g: 'roof_faded', solid: true },
    'H': { g: 'wall', solid: true }, 'w': { g: 'wall_window', solid: true }, 'h': { g: 'wall_boarded', solid: true },
    'D': { g: 'door' }, 'd': { g: 'door', solid: true, bump: 'locked' },
    '[': { g: 'cobble', o: 'board', solid: true, use: 'board' }, ']': { g: 'cobble', solid: true, use: 'board' },
    'S': { g: 'cobble', o: 'sign', solid: true, use: 'sign' }, '$': { g: 'grass', o: 'sign', solid: true, use: 'sign' },
    'A': { g: 'cobble', o: 'stall', solid: true }, 'a': { g: 'cobble', solid: true },
    'B': { g: 'cobble', o: 'barrel', solid: true }, 'C': { g: 'cobble', o: 'crate', solid: true },
    'F': { g: 'grass', o: 'fence', solid: true },
    'f': { g: 'crops', solid: true }, 'g': { g: 'wheat', solid: true }, 'y': { g: 'grass', o: 'hay', solid: true },
    'G': { g: 'grass', o: 'squirreltree', solid: true, use: 'squirreltree' }, '%': { g: 'grass', solid: true, use: 'squirreltree' },
    ' ': { g: 'void', solid: true },
    '_': { g: 'floor' }, '-': { g: 'floor_broken' }, 'O': { g: 'hole', solid: true, use: 'swarm' },
    'W': { g: 'wallface', solid: true }, 'K': { g: 'wallshelf', solid: true }, 'V': { g: 'wallcap', solid: true },
    'c': { g: 'floor', o: 'counter', solid: true, counter: true }, 'o': { g: 'floor', o: 'table', solid: true },
    's': { g: 'floor', o: 'stool', solid: true }, 'k': { g: 'floor', o: 'barrel', solid: true },
    'q': { g: 'floor', o: 'crate', solid: true }, 'r': { g: 'rug' }, 'J': { g: 'floor', o: 'shelf', solid: true },
    'E': { g: 'floor', o: 'lectern', solid: true, use: 'chronicle' },
    'R': { g: 'floor', o: 'table', solid: true, use: 'finnegan_table' },
    'M': { g: 'floor_broken', o: 'bigmush', solid: true, use: 'swarm' }, 'm': { g: 'floor_broken', solid: true, use: 'swarm' },
    '*': { g: 'floor_broken', o: 'toadstools', solid: true, use: 'swarm', unless: 'swarmCleared' },
    'e': { g: 'mat' },
  };

  const maps = {};

  // The square is laid out for the game. Its bearings follow the vault and
  // the Cartographer: river to the west, the Red Line to the south-east,
  // the Hamlet road leaving north-west.
  maps.square = {
    name: 'New Squishnesta', sub: 'The town square', outdoor: true, fog: 'redline',
    rows: mk(36, 24, '.')
      .fill(0, 0, 3, 24, '~')
      .fill(8, 5, 21, 12, ':')
      .many(',', [[4, 5], [5, 9], [30, 4], [32, 8], [31, 12], [4, 18], [22, 18], [24, 19], [13, 22], [21, 22], [33, 2]])
      .many('T', [[4, 0], [10, 0], [11, 0], [14, 0], [18, 0], [19, 0], [24, 0], [27, 0], [28, 0], [32, 0], [34, 0], [35, 0],
        [4, 3], [3, 8], [4, 15], [3, 20], [5, 22], [31, 3], [34, 5], [30, 7], [33, 10], [35, 12], [31, 14],
        [3, 23], [9, 23], [14, 23], [22, 23], [24, 22], [23, 20]])
      .many('t', [[9, 3], [10, 4], [21, 3], [30, 10], [32, 13], [11, 17], [14, 17], [19, 17], [22, 17], [6, 16]])
      .fill(0, 1, 3, 1, 'Z').fill(3, 1, 33, 1, 'X')
      .many('Y', [[10, 1], [18, 1], [26, 1], [34, 1]])
      .fill(6, 0, 2, 13, '=').put(6, 1, 'x').put(7, 1, 'x')
      .fill(3, 12, 3, 1, '=').fill(0, 12, 3, 1, 'b').put(0, 12, 'u')
      .house(12, 2, 8, 3, '1', { door: 3, windows: [1, 5, 6] })
      .house(22, 3, 7, 2, '2', { door: 3, windows: [1, 5] })
      .put(13, 7, 'S').put(27, 7, 'S').put(5, 5, '$').put(4, 11, '$')
      .put(17, 11, '[').put(18, 11, ']')
      .many('L', [[9, 8], [27, 9], [9, 15], [27, 15]])
      .put(24, 11, 'A').put(25, 11, 'a').put(22, 14, 'A').put(23, 14, 'a').put(11, 13, 'A').put(12, 13, 'a')
      .many('B', [[20, 6], [26, 11], [13, 13]]).many('C', [[21, 6], [24, 14], [10, 13]])
      .house(8, 18, 5, 2, '3', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(15, 18, 6, 2, '4', { door: 3, doorCh: 'd', windows: [1, 5] })
      .fill(34, 15, 2, 1, '#').fill(32, 16, 4, 1, '#')
      .fill(30, 17, 4, 1, '#').fill(34, 17, 2, 1, ';')
      .fill(29, 18, 3, 1, '#').fill(32, 18, 4, 1, ';')
      .fill(28, 19, 3, 1, '#').fill(31, 19, 5, 1, ';')
      .fill(27, 20, 3, 1, '#').fill(30, 20, 6, 1, ';')
      .fill(26, 21, 3, 1, '#').fill(29, 21, 7, 1, ';')
      .fill(26, 22, 2, 2, '#').fill(28, 22, 8, 2, ';')
      .fill(31, 20, 5, 2, '6').fill(31, 22, 5, 2, 'h')
      .done(),
    warps: {
      '6,0': { to: 'road', x: 42, y: 12, dir: 2, travel: "A long day's walk, north-west." },
      '7,0': { to: 'road', x: 42, y: 13, dir: 2, travel: "A long day's walk, north-west." },
      '15,6': { to: 'drum', x: 7, y: 8, dir: 3 },
      '25,6': { to: 'store', x: 5, y: 6, dir: 3 },
    },
    signs: {
      '13,7': 'THE BATTERED DRUM. Formerly the Broken Drum. Formerly the Mended Drum.',
      '27,7': 'GENERAL STORE. A bit of everything.',
      '5,5': "HAMLET. A long day's walk, north-west. Well past the squirrel tree.",
      '4,11': 'BRIDGE STREET. The Castle. The College of Mages.',
    },
    bumps: {
      redline: 'The Red Line. The bricks are a road, not a wall, and anyone may walk it. It is not built yet.',
      bridge: 'Bridge Street runs on to the Castle and the College. Neither is built yet.',
      locked: 'Nobody answers.',
    },
  };

  maps.drum = {
    name: 'The Tavern', sub: 'Formally, the Battered Drum',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[3, 1], [4, 1], [7, 1], [8, 1]])
      .fill(2, 3, 8, 1, 'c').many('k', [[2, 2], [9, 2]])
      .put(12, 3, 'R').put(13, 3, 's')
      .many('o', [[3, 6], [11, 6]]).many('s', [[2, 6], [12, 6]])
      .fill(6, 5, 3, 2, 'r')
      .put(14, 5, 'E')
      .put(7, 9, 'e').put(8, 9, 'e')
      .done(),
    warps: { '7,9': { to: 'square', x: 15, y: 7, dir: 0 }, '8,9': { to: 'square', x: 15, y: 7, dir: 0 } },
  };

  maps.store = {
    name: 'The General Store', sub: 'A bit of everything',
    rows: mk(12, 9, ' ').room(12, 9)
      .many('K', [[2, 1], [3, 1], [8, 1], [9, 1]])
      .fill(3, 3, 5, 1, 'c')
      .many('J', [[1, 5], [1, 6], [10, 5], [10, 6], [9, 2]]).many('q', [[1, 2], [10, 3]]).put(2, 2, 'k')
      .put(5, 8, 'e').put(6, 8, 'e')
      .done(),
    warps: { '5,8': { to: 'square', x: 25, y: 7, dir: 0 }, '6,8': { to: 'square', x: 25, y: 7, dir: 0 } },
  };

  maps.road = {
    name: 'The Shire', sub: 'The Hamlet road', outdoor: true,
    rows: mk(44, 16, '.')
      .fill(33, 2, 9, 8, 'g').fill(2, 6, 10, 8, 'g').fill(18, 10, 10, 5, 'f').fill(18, 0, 9, 2, 'f')
      .fill(30, 12, 14, 2, '=').fill(30, 7, 2, 7, '=').fill(14, 7, 18, 2, '=').fill(14, 2, 2, 7, '=').fill(0, 2, 16, 2, '=')
      .many(',', [[17, 5], [26, 5], [28, 10], [13, 10], [36, 14], [40, 11], [8, 4], [3, 15], [29, 3]])
      .many('T', [[0, 0], [3, 0], [7, 0], [12, 0], [28, 0], [31, 0], [43, 0], [43, 5], [43, 9], [0, 5], [0, 9], [0, 14],
        [13, 14], [16, 15], [29, 15], [35, 15], [41, 15], [12, 5], [32, 10], [17, 3]])
      .many('t', [[13, 6], [16, 10], [28, 6], [33, 11], [38, 11], [9, 1], [5, 4]])
      .many('y', [[30, 4], [31, 3], [14, 11], [15, 12]])
      .put(22, 6, 'G').put(21, 6, '%').put(23, 6, '%')
      .put(32, 11, '$').put(13, 4, '$')
      .done(),
    warps: {
      '43,12': { to: 'square', x: 6, y: 1, dir: 0, travel: 'Back to the City.' },
      '43,13': { to: 'square', x: 7, y: 1, dir: 0, travel: 'Back to the City.' },
      '0,2': { to: 'hamlet', x: 28, y: 8, dir: 2 },
      '0,3': { to: 'hamlet', x: 28, y: 9, dir: 2 },
    },
    signs: {
      '32,11': 'HAMLET, north-west. The City, behind you.',
      '13,4': 'HAMLET. Fewer than a hundred. Mind the bridge.',
    },
  };

  // Session Zero: "a handful of buildings on the corner of a brook, a stone
  // bridge into town", under a shiny mist.
  maps.hamlet = {
    name: 'Hamlet', sub: 'The only named village in the Shire', outdoor: true, mist: true,
    rows: mk(30, 20, '.')
      .fill(0, 0, 5, 7, 'g')
      .fill(22, 0, 2, 17, '~').fill(0, 15, 24, 2, '~')
      .fill(22, 8, 2, 2, 'b').fill(24, 8, 6, 2, '=').fill(6, 8, 16, 2, '=')
      .house(8, 2, 7, 3, '5', { door: 3, windows: [1, 5] }).put(11, 7, '=').put(12, 7, '$')
      .house(16, 3, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(4, 10, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(13, 10, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .many('T', [[6, 0], [7, 1], [16, 0], [20, 1], [25, 2], [27, 5], [28, 13], [25, 12], [26, 17], [2, 18], [9, 18], [16, 18],
        [21, 18], [29, 0], [0, 9], [1, 12], [20, 12]])
      .many('t', [[5, 7], [15, 7], [21, 7], [10, 12], [19, 14], [26, 11], [3, 9]])
      .many(',', [[17, 8], [7, 14], [11, 14], [27, 15], [24, 4], [19, 11]])
      .many('y', [[5, 3], [5, 5]]).many('F', [[5, 0], [5, 1], [5, 2], [5, 4], [5, 6]])
      .done(),
    warps: {
      '29,8': { to: 'road', x: 1, y: 2, dir: 1, travel: 'The long road back.' },
      '29,9': { to: 'road', x: 1, y: 3, dir: 1, travel: 'The long road back.' },
      '11,6': { to: 'barley', x: 7, y: 8, dir: 3 },
    },
    signs: { '12,7': 'THE TAVERN. M. Barley, keep.' },
    bumps: { locked: 'Shut.' },
  };

  maps.barley = {
    name: 'The Hamlet Tavern', sub: 'The floor has not recovered',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[3, 1], [4, 1]])
      .fill(2, 3, 5, 1, 'c').put(2, 2, 'k')
      .fill(8, 3, 7, 5, '-')
      .put(11, 6, 'M').put(10, 6, 'm').put(12, 6, 'm')
      .many('O', [[9, 4], [13, 7]])
      .many('*', [[9, 6], [8, 5], [13, 5], [12, 7], [10, 7], [9, 3]])
      .put(3, 6, 'o').put(2, 6, 's').put(4, 7, 's')
      .put(7, 9, 'e').put(8, 9, 'e')
      .done(),
    warps: { '7,9': { to: 'hamlet', x: 11, y: 7, dir: 0 }, '8,9': { to: 'hamlet', x: 11, y: 7, dir: 0 } },
  };

  // --------------------------------------------------------------- people
  // Robert tells one of these per ale. `s` is the session that made it
  // public; nothing later than asOf.session is told.
  const rumours = [
    { s: 0, src: 'Lore/New Squishnesta.md',
      text: 'Nobody knows what happened to Old Squishnesta. Some say it never existed.' },
    { s: 0, src: 'Sessions/Session Zero.md',
      text: "Four strangers took Finnegan's Hamlet job out of here. I hear the tavern floor out there has not recovered." },
    { s: 1, src: 'Sessions/Session One.md',
      text: 'Two, three years of austerity now, to pay for a war. Everyone knows there is a war on. Ask anyone who it is against.' },
    { s: 3, src: 'Sessions/Session Three.md',
      text: 'There was a firefight at the old depot, out at the far edge of the Red Line. Nobody official has said a word.' },
    { s: 5, src: 'Sessions/Session Five.md',
      text: 'The night of the party in the College quad, the sky went bright, and a white dome came down over the whole city. The College has not explained. The College does not explain.' },
    { s: 6, src: 'Sessions/Session Six.md',
      text: 'Someone blew the road between the College and the Castle, and dropped a bridge over the Brightwater the same night. Two charges. Somebody who knew what they were doing.' },
  ];

  const sayRumour = (S, api) => {
    const known = rumours.filter((r) => r.s <= asOf.session);
    const r = known[S.ale % known.length];
    S.ale += 1;
    return [{ say: r.text }];
  };

  const npcs = [
    // ------------------------------------------------ the square
    { id: 'oldmunchkin', map: 'square', x: 4, y: 13, dir: 2, name: 'Old Munchkin', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#d9d9e0', top: '#7a4fa3', legs: '#3b2a4a', hat: 'cap', hatCol: '#c2452f' },
      talk: [
        { say: 'That is the Brightwater. They call it the Squish now.', src: 'Lore/Places/The River Squish.md' },
        { say: 'It glistens. There is something in the water itself. Old maps and old people still say Brightwater.' },
        { say: 'And past the red brick is Munchkinland. You will hear another name for that, too.', src: 'Lore/New Squishnesta.md' },
      ] },
    { id: 'student', map: 'square', x: 20, y: 9, dir: 0, name: 'College student', faction: 'college',
      look: { size: 'm', skin: '#f1d2b0', hair: '#e9e2a8', top: '#3b5fa8', legs: '#3b5fa8', robe: true, ears: true },
      talk: [
        { say: 'The trains do not cancel gravity, whatever you have heard.', src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'The runes under the cars and the runes on the track repel each other. A gentle push of evocation moves them along.' },
        { say: 'A word of advice. If a mage rips you to shreds for crossing him, that is held to be your own fault.', src: 'Lore/New Squishnesta.md' },
      ] },
    { id: 'farmer', map: 'square', x: 26, y: 12, dir: 2, name: 'Homesteader', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#6b4423', top: '#7c9a3d', legs: '#5a4630', hat: 'straw' },
      talk: [
        { say: 'Up from the Shire with the squash. The cars load out there and float in here.', src: 'Lore/Places/Squishnestashire.md' },
        { say: 'The lines all run out from the City like spokes. Never village to village.', src: 'Lore/Questing Time! Geography.md#trains' },
        { say: 'You want to see your cousin two villages over, you walk. We mostly want to be left alone.' },
      ] },
    { id: 'dwarf', map: 'square', x: 21, y: 15, dir: 3, name: 'Depot hand', faction: 'mechanics',
      look: { size: 'd', skin: '#d9a273', hair: '#a8562a', top: '#5a6b7c', legs: '#2f3640', beard: '#a8562a', hat: 'cap', hatCol: '#39424e' },
      talk: [
        { say: 'A cargo car is an open stone basin. No roof, no doors. Freight goes in over the side and comes out the same way.', src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'We are short an engineer. Nobody has seen Bartholomew Groundshaker since the night of the shooting.', src: 'NPC Sheets/Bartholomew Groundshaker.md' },
      ] },
    { id: 'cornerkid', map: 'square', x: 29, y: 19, dir: 2, name: 'Corner kid', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#2a1c24', top: '#ff7ab8', legs: '#2f3640', hat: 'cap', hatCol: '#ffd166' },
      talk: [
        { say: 'This is the Red Line. The bricks are a road, not a wall. Anyone can walk it.', src: 'Lore/Places/The Red Line.md' },
        { menu: [
          { label: 'What are you selling?', then: [
            { say: 'Giggle Juice. Twenty copper. Starts as a sugary drink.', src: 'Mechanics/Items and Equipment.md#giggle-juice' },
            { menu: [
              { label: 'Buy one (20 copper)', leave: true, then: [(S, api) => api.buy('giggle', 20)] },
              { label: 'No.', leave: true },
            ] },
          ] },
          { label: 'What is that smell?', then: [
            { say: 'Sugar. It rots in the street. You stop noticing.', src: 'Lore/Places/The Red Line.md' },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ] },

    // -------------------------------------------------- the Drum
    { id: 'robert', map: 'drum', x: 5, y: 2, dir: 0, name: 'Robert', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#4a3626', top: '#8a3d2e', legs: '#3b2a1e', apron: true, beard: '#4a3626' },
      talk: [
        { if: (S) => !S.flags.metRobert, then: [
          { say: 'Welcome to the Tavern. The sign says the Battered Drum. It said the Broken Drum, then the Mended Drum.', src: 'Lore/Places/The Tavern.md' },
          { say: 'We gave up on fixing it.' },
          { do: (S) => { S.flags.metRobert = true; } },
        ], else: [{ say: 'Back again.' }] },
        { menu: [
          { label: 'An ale. (5 copper)', then: [(S, api) => {
            if (!api.pay(5)) return [{ say: 'Copper for an ale. You have less than that.' }];
            const out = [];
            if (S.race === 'munchkin') out.push({ who: '', say: 'It does nothing for you. Ordinary alcohol never does. It takes mad honey to get a Munchkin drunk.', src: 'Mechanics/Items and Equipment.md#the-bees-needs' });
            return out.concat(sayRumour(S, api));
          }] },
          { label: 'A bed for the night. (2 silver)', then: [(S, api) => {
            if (S.health === 0) return [{ say: 'You look fine to me. Keep your silver.' }];
            if (S.health >= 3) return [{ say: 'That wants mending, not a bed. The student by the wall does it for silver.' }];
            if (!api.pay(200)) return [{ say: 'Silver for a bed. Come back with some.' }];
            api.rest();
            return [{ who: '', say: 'A long rest. You wake mended.' }];
          }] },
          { label: 'Is Finnegan about?', then: [
            { say: 'Finnegan Bramblebush. Worked out of that table by the wall, handing jobs to whoever answered.', src: 'Lore/Places/The Tavern.md' },
            { say: 'He sent four strangers to Hamlet for an envelope a while back. I have not seen him since.', src: 'Sessions/Session Zero.md' },
            { say: 'I have seen a good many people looking for him.', src: 'NPC Sheets/Seamus.md' },
          ] },
          { label: 'Any work?', then: [
            { say: 'Jobs go on the Board, in the square. Anyone can pin a flyer. Take one and the job is yours.', src: 'Player Materials/Player Primer.md#the-board' },
            { say: 'Then you come in here and say so. That is the custom.' },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ] },
    { id: 'mender', map: 'drum', x: 11, y: 7, dir: 3, name: 'Restoration student', faction: 'college',
      look: { size: 'm', skin: '#c98d62', hair: '#2a1c24', top: '#e8e2d0', legs: '#e8e2d0', robe: true },
      talk: [
        { say: 'Restoration, second year. I can Mend you a step for five silver. It is the first thing they teach.', src: 'Mechanics/Stat Blocks.md#wizard' },
        { menu: [
          { label: 'Mend me. (5 silver)', leave: true, then: [(S, api) => {
            if (S.health === 0) return [{ say: 'There is nothing to mend.' }];
            if (!api.pay(500)) return [{ say: 'Five silver. I have a tab to settle.' }];
            api.heal(1);
            return [{ who: '', say: 'One Health step comes off.' }];
          }] },
          { label: 'No, thank you.', leave: true },
        ] },
      ] },
    { id: 'regular', map: 'drum', x: 4, y: 6, dir: 2, name: 'Regular', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#8c8c96', top: '#4f6d7a', legs: '#3b2a1e' },
      talk: [
        { say: 'The Don runs things the old way and expects respect. Bill the Butcher is sweet as anything. I would not cross either.', src: 'Player Materials/Player Primer.md#names-everyone-knows' },
        { say: 'You did not hear the word family from me.' },
      ] },

    // -------------------------------------------------- the store
    { id: 'shopkeep', map: 'store', x: 5, y: 2, dir: 0, name: 'Shopkeep', faction: 'merchants',
      look: { size: 'm', skin: '#f1d2b0', hair: '#c2452f', top: '#2f8f83', legs: '#3b2a1e', apron: true },
      talk: [
        { if: (S) => !S.flags.metShop, then: [
          { say: 'Welcome! You look like someone at the start of something.', src: 'Lore/Places/The General Store.md' },
          { do: (S) => { S.flags.metShop = true; } },
        ], else: [{ say: 'Welcome back! Still at the start of something?' }] },
        { menu: [
          { label: 'Show me what you have.', then: [{ shop: 'general' }] },
          { label: 'Is there a back room?', then: [
            { say: 'A what? Ha! No. Everything we sell is out here, where you can see it.', src: 'Lore/Places/The General Store.md' },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ] },

    // --------------------------------------------------- the road
    { id: 'farmhand', map: 'road', x: 29, y: 9, dir: 1, name: 'Farmhand', faction: 'homesteaders',
      look: { size: 's', skin: '#e8b48a', hair: '#6b4423', top: '#c99a2e', legs: '#5a4630', hat: 'straw' },
      talk: [
        { say: 'One crop, every field, as far as you can walk. The City likes it that way.', src: 'Lore/Places/Squishnestashire.md' },
        { say: 'Hamlet is on past the squirrel tree. You will know the tree.', src: 'Lore/Places/Hamlet.md' },
      ] },

    // ---------------------------------------------------- Hamlet
    { id: 'elder', map: 'hamlet', x: 16, y: 8, dir: 0, name: 'Old woman', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#d9d9e0', top: '#6d597a', legs: '#6d597a', robe: true },
      talk: [
        { say: 'Hamlet. Fewer than a hundred of us. We were a township until they dissolved it, not twenty years back.', src: 'Lore/Places/Hamlet.md' },
        { say: 'Nobody polices us. About three deaths in three years, and all of them natural.' },
      ] },
    { id: 'mistfarmer', map: 'hamlet', x: 10, y: 10, dir: 3, name: 'Munchkin farmer', faction: 'homesteaders',
      look: { size: 's', skin: '#d9a273', hair: '#4a3626', top: '#b56576', legs: '#355070', hat: 'straw' },
      talk: [
        { say: 'The mist? It has been shiny a while now. Nobody knows why.', src: 'Sessions/Session Zero.md' },
      ] },
    { id: 'child', map: 'hamlet', x: 19, y: 9, dir: 2, name: 'Child', faction: 'homesteaders',
      look: { size: 's', skin: '#f1d2b0', hair: '#c99a2e', top: '#7fe0b0', legs: '#355070' },
      talk: [
        { say: 'There was a man in the tavern that night in black armour. It ate the light.', src: 'Sessions/Session Zero.md' },
        { say: 'He had one arm. He listened to the Munchkin talk and he left early.' },
      ] },

    // --------------------------------------------- Barley's tavern
    { id: 'barley', map: 'barley', x: 4, y: 2, dir: 0, name: 'Matthew Barley', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#6b4423', top: '#a9743f', legs: '#3b2a1e', apron: true },
      talk: [(S, api) => {
        const q = S.quests.floor || 0;
        if (q >= 4) return [{ say: 'The floor has still not recovered. That is a carpenter\'s flyer.' }];
        if (q === 3) return [
          { say: 'They are gone? All of them? I will not ask how.' },
          { say: (S2) => `${api.coin(S2.flags.fee)}, as agreed.` },
          { do: (S2) => { api.earn(S2.flags.fee); api.setQuest('floor', 4); } },
          { do: () => api.shift('homesteaders', 1, 'Word gets round the Shire.') },
          { who: '', say: 'That is the end of this slice. The Board will have more.' },
        ];
        if (q === 2) return [
          { say: 'They are through there, round the hole. Mind the hole.' },
          { if: (S2) => S2.health === 1 || S2.health === 2, then: [
            { menu: [
              { label: 'Rest on the bench first.', leave: true, then: [
                { do: () => api.rest() },
                { who: '', say: 'A long rest on a tavern bench. You wake mended. Matthew does not charge you.', made: true },
              ] },
              { label: 'Go on.', leave: true },
            ] },
          ] },
        ];
        const intro = q === 1
          ? [{ say: 'You took the flyer. Good. Look at it.' }]
          : [{ say: 'Here about the floor? Without the flyer? Customs are customs. Fine. Look at it.' }];
        return intro.concat([
          { say: 'A while back a Munchkin came in for an envelope I was holding. Four strangers with him.', src: 'Sessions/Session Zero.md' },
          { say: 'By the end of the night there was smoke, a squirrel had bitten somebody in the face, and a mushroom the size of a small tree had come up through my floor.', src: 'Sessions/Session Zero.md' },
          { say: 'The Munchkin bounced off the ceiling. They carried him out in a moth cage with his limbs hanging out. Nobody paid.', src: 'Sessions/Session Zero.md' },
          { say: 'The big one I can live with. It is the little ones. They came up after, round the hole, and there are more every morning.', made: true },
          { say: 'One gold if you clear them. Stick, lantern, kind words. I do not care how.', made: true },
          { menu: [
            { label: 'Talk the fee up.', leave: true, then: [
              { check: { stat: 'cha', dc: 8, faction: 'homesteaders', label: 'Talk the fee up', planned: true },
                pass: [{ say: 'One gold and five silver. You drive like a Munchkin.' }, { do: (S2) => { S2.flags.fee = 1500; } }],
                fail: [{ say: 'One gold. The floor ate my savings.' }, { do: (S2) => { S2.flags.fee = 1000; } }] },
            ] },
            { label: 'One gold is fair.', leave: true, then: [{ do: (S2) => { S2.flags.fee = 1000; } }] },
          ] },
          { do: () => api.setQuest('floor', 2) },
          { say: 'They are through there, round the hole. Mind the hole.' },
        ]);
      }] },
  ];

  // ------------------------------------------------------- things you use
  const uses = {
    board: [{ open: 'board' }],
    chronicle: [
      { who: '', say: 'A fat ledger on a stand. Somebody has been writing down what four strangers got up to.' },
      { open: 'codex:sessions' },
    ],
    finnegan_table: [
      { who: '', say: 'A card on the table: RESERVED. F. BRAMBLEBUSH, CONTRACTS. It has gathered dust.', src: 'Lore/Places/The Tavern.md' },
      { who: '', say: 'A flyer is pinned beside it. One sealed envelope, the tavern in Hamlet, a long day\'s walk north-west. No fee is named.', src: 'Sessions/Session Zero.md' },
      { who: '', say: 'Somebody has written TAKEN across it.' },
    ],
    squirreltree: [
      { who: '', say: 'The squirrel tree. A landmark on the long walk to Hamlet.', src: 'Lore/Places/The Squirrel Tree.md' },
      { if: (S) => !S.flags.climbed, then: [
        { menu: [
          { label: 'Climb it.', leave: true, then: [
            { check: { stat: 'pro', dc: 8, label: 'Climb the squirrel tree', planned: true },
              pass: [
                { who: '', say: 'From the top you can see Hamlet: a handful of roofs on the corner of a brook, under a shiny mist.', src: 'Sessions/Session Zero.md' },
                { do: (S) => { S.flags.climbed = true; } },
              ],
              fail: [{ who: '', say: 'You get as far as the first branch. A squirrel watches you come back down.' }] },
          ] },
          { label: 'Walk on.', leave: true },
        ] },
      ] },
    ],
    swarm: [(S, api) => {
      if (S.flags.swarmCleared) return [
        { who: '', say: 'A mushroom the size of a small tree, up through the floor. The little ones are gone.' },
      ];
      if ((S.quests.floor || 0) < 2) return [
        { who: '', say: 'A mushroom the size of a small tree, up through the floor. Round it, the boards are thick with toadstools.' },
        { who: '', say: 'They turn, very slightly, to look at you. Talk to the keep first.' },
      ];
      const won = [
        { do: (S2) => { S2.flags.swarmCleared = true; api.setQuest('floor', 3); } },
        { who: '', say: 'The boards are clear. The big one stays where it is. Tell Matthew.' },
      ];
      const lost = [
        { do: () => api.carriedOut() },
        { who: 'Matthew Barley', say: 'I dragged you out by the boots. Sit a while. They will keep.' },
      ];
      return [
        { who: '', say: 'The toadstools turn, very slightly, to look at you.' },
        { menu: [
          { label: 'Wade in. (Prowess)', leave: true, then: [{ battle: 'toadstools', win: won, lose: lost }] },
          { label: 'Talk them down. (Charisma)', leave: true, then: [
            { sum: { stat: 'cha', target: 20, enemy: 'toadstools', label: 'Talk the swarm down',
              lines: [
                'You crouch at the edge of the hole and start talking. It is not clear they have ears.',
                'A few caps tilt. You keep going.',
                'You have their attention now, which is worse.',
                'You are making promises on behalf of a tavern keep.',
              ] },
              win: [{ who: '', say: 'They listen. One by one they fold their caps and go back down the hole.', made: true }].concat(won),
              lose: lost },
          ] },
          { label: 'Not yet.', leave: true },
        ] },
      ];
    }],
  };

  // ------------------------------------------------------------ the Board
  const flyers = [
    { id: 'floor', quest: 'floor', title: 'FLOOR', from: 'M. Barley, the tavern, Hamlet',
      body: 'Help wanted. Something is growing in my taproom and I do not mean the big one. Fair pay. No wizards.',
      tag: 'New for the game', note: 'Grown from one line in the vault: "the tavern floor has not recovered."' },
    { id: 'road', title: 'NOTICE', from: 'By order of the City',
      body: 'The road between the College and the Castle is closed until further notice. So is one bridge.',
      tag: 'From the table, Session Six', note: 'Somebody blew the road and dropped a bridge over the Brightwater.' },
    { id: 'pin', title: 'YOUR FLYER HERE', from: 'The custom',
      body: 'Anyone can pin a flyer. You do not need an introduction. Take one and the job is yours.',
      tag: 'How the game grows', note: 'New jobs arrive as flyers. This one is waiting for the next.' },
  ];

  const shops = { general: { name: 'The General Store', stock: ['lantern', 'sunglasses'], faction: 'merchants', haggleDC: 9 } };

  const quests = {
    floor: { name: 'The floor has not recovered', stages: [
      '',
      'Matthew Barley of Hamlet wants help with his taproom floor. Hamlet is a long day\'s walk north-west.',
      'Clear the toadstools round the hole in the Hamlet tavern. Fight them or talk them down.',
      'The toadstools are gone. Tell Matthew Barley.',
      'Done. Paid, and the Shire thinks better of you.',
    ] },
  };

  // What the slice had to make up, and what the rules left open. Shown in
  // the game under Notes, for the GM.
  const notes = {
    canon: [
      'Race dice, abilities, the six stats and the die ladder.',
      'Exploding dice, advantage and disadvantage, Planned Actions and their auto-success.',
      'Determination Tokens: one per failed check, spent after the roll is seen, never in combat.',
      'Alignment tiers, the 20% DC shift, and shared racial identity lifting a stranger to Neutral.',
      'Combat by zones, the margin bands, the Health track, defending, engulfment.',
      'The toadstool swarm, its dice, and its drop at three clicks.',
      'Roll Till You Sum, for wearing something down.',
      'The Moon dice, rolled once a night.',
      'Every place, and every public event an NPC mentions.',
    ],
    made: [
      'The floor job, its fee, and how the toadstools came up.',
      'That the toadstools can be talked down.',
      'The layout of the square, the road and Hamlet.',
      'The walking stick, the lantern, and every price except an ale being copper.',
      'All NPC wording. The facts under it are the table\'s; the voices are drafts.',
    ],
    open: [
      'Leaving a zone in melee needs "a successful Prowess check". Against what? The slice rolls it against the enemy\'s Prowess.',
      'Major Damage is reduced mobility or disadvantage in one stat, GM\'s call. The slice always picks reduced mobility, at DC 5 to cross a zone, and DC 8 at Critical.',
      'Night Vision gives no DC for its Constitution roll, so the slice does not apply it.',
      'Is haggling a Planned Action? The slice says yes, so tokens can be spent on it.',
      'The Moon is shown but does not touch any roll yet.',
      'The slice stops at Incapacitated. Nobody dies.',
    ],
  };

  return { asOf, vaultUrl, races, abilities, factions, items, enemies, start, legend, maps, npcs, uses, flyers, shops, quests, rumours, notes };
})();
