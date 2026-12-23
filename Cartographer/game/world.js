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
  const asOf = { session: 11, label: 'Session Eleven', vault: '2026-12-21' };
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
    map: { learn: ['maps'], name: 'Official map', kind: 'gear', price: 50, made: true,
      text: 'The Shire on one side and the City on the other. "Complete and correct." Press M, or the Map button, to open it.' },
    lantern: { name: 'Lantern', kind: 'gear', price: 200, made: true,
      text: 'Light is one of the ways out of a swarm. Lighting it is your object interaction.' },
    sunglasses: { name: 'Sunglasses', kind: 'gear', price: 100, src: 'Mechanics/Items and Equipment.md#sunglasses',
      text: 'Tinted lenses. Unremarkable to anyone who is not a cave dweller.' },
    giggle: { name: 'Giggle Juice', kind: 'candy', price: 20, src: 'Mechanics/Items and Equipment.md#giggle-juice',
      text: 'A stimulant. Starts as a sugary drink. Only bites on Munchkin blood.' },
    egg: { name: 'Goose egg', kind: 'job', made: true,
      text: 'The size of a bucket. Warm, if you keep it inside your coat.' },
    squash: { name: 'Sack of squash', kind: 'job', made: true,
      text: 'The one crop the last farm grows. A goose could eat a sack of it, and would like to.' },
  };

  // What you can fight. The dice are the vault's; `tricks` are the game's.
  //
  // A trick is one idea per stat, each good for one try in a fight. The rules
  // let a player attempt anything and leave the DC to the GM; this is that,
  // written down. Effects: edge (advantage on your next attack), footing (the
  // swarm no longer hampers you), shield (advantage when it rolls at you, for
  // the rest of the fight), dazed (it loses that many turns), clicks (harm).
  const enemies = {
    // Mechanics/Stat Blocks.md, Swarm: the worked example is a swarm of
    // toadstools, with these dice and this drop at three clicks.
    toadstools: {
      name: 'A swarm of toadstools', short: 'The swarm', kind: 'swarm', fx: { start: 'puff', turn: 'puff' },
      dice: { pro: 4, con: 10, int: 6, wis: 8, cha: 20, ins: 12 },
      drop: { at: 3, dice: { pro: 4, con: 8, int: 4, wis: 6, cha: 12, ins: 10 },
        text: 'Half its bodies are gone. It drops an order.' },
      dead: 5,
      zones: ['By the bar', 'Round the hole'], zone: 1, start: 0,
      scene: { wall: 'wallface', near: 'floor', far: 'floor_broken', prop: 'bigmush', body: 'toadstools' },
      states: ['Thick on the boards', 'Thinning', 'Thinning', 'Half gone', 'A few left', 'Finished'],
      throw: { label: 'Throw a tankard' },
      lit: 'You light the lantern. The toadstools lean away from it.',
      slow: true, moves: 'The toadstools creep across the boards toward you. It takes them all their turn.',
      dazedLines: ['The toadstools sway, and do nothing.', 'The caps turn one way, then the other. Nothing comes of it.'],
      tricks: [
        { stat: 'con', dc: 6, label: 'Jump on the soft boards', gain: 'Harms it.', effect: { clicks: 2 },
          pass: 'A board goes, and a dozen of them go down with it.', fail: 'The board holds. Your knees complain.' },
        { stat: 'int', dc: 5, label: 'Find where they join up', gain: 'It stops hampering you, and you hit harder next.', effect: { footing: true, edge: true },
          pass: 'They all lean from one root. You know where to stand, and where to hit.', fail: 'They all look the same.' },
        { stat: 'wis', dc: 5, label: 'Ignore the spores', gain: 'Advantage when it rolls at you, all fight.', effect: { shield: true },
          pass: 'The floor is not breathing. Good. That helps.', fail: 'The floor is breathing.' },
        { stat: 'cha', dc: 6, label: 'Tell them last orders', gain: 'It loses two turns, and you hit harder next.', effect: { dazed: 2, edge: true },
          pass: 'You say it like a tavern keep. They hesitate.', fail: 'They have not finished their drinks.' },
        { stat: 'ins', dc: 6, label: 'Wait for them to lean', gain: 'It loses a turn, and you hit harder next.', effect: { dazed: 1, edge: true },
          pass: 'Now.', fail: 'Not then, as it turns out.' },
      ],
      src: 'Mechanics/Stat Blocks.md#swarm',
    },
    // Mechanics/Stat Blocks.md, Beast, the brute. It gives up at three clicks:
    // Session Eleven's geese are territorial, and this is not its territory.
    goose: {
      name: 'A giant goose', short: 'The goose', kind: 'beast', fx: { start: 'honk', turn: 'honk' },
      dice: { pro: 12, con: 20, int: 4, wis: 8, cha: 6, ins: 10 },
      yield: 3, dead: 5,
      zones: ['The gate', 'The yard', 'The hayrick'], zone: 2, start: 0,
      scene: { sky: '#8fd0ee', wall: 'fence', near: 'grass', far: 'grass2', prop: 'rick', sprite: 'goose' },
      states: ['Unbothered', 'Annoyed', 'Having doubts', 'Leaving'],
      throw: { label: 'Throw a turnip' },
      moves: 'The goose comes at you across the yard, faster than something that size should.',
      dazedLines: ['The goose is looking at something behind you. There is nothing behind you.', 'The goose has forgotten what it was doing.'],
      // Mechanics, Conditions: Tripping. The DC is the game's.
      trip: { stat: 'wis', dc: 4, lines: ['The goose bites the fence with great conviction.', 'The goose attacks its own shadow, and gets the worst of it.', 'The goose honks at the sky until the sky backs down.'] },
      tricks: [
        { stat: 'int', dc: 5, label: 'Lay a false trail', gain: 'It loses two turns, and you hit harder next.', effect: { dazed: 2, edge: true },
          pass: 'You scatter some squash. The goose follows it round the yard, and round again.', fail: 'The goose eats the trail and looks at you for more.' },
        { stat: 'con', dc: 6, label: 'Let it tire itself on you', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You hang on to its neck and refuse to be shaken off. It thinks less of all this.', fail: 'You are shaken off.' },
        { stat: 'wis', dc: 5, label: 'Work out what it is seeing', gain: 'Advantage when it rolls at you, all fight.', effect: { shield: true },
          pass: 'It thinks there are three of you. You stand behind the wrong one.', fail: 'You do not want to know what it is seeing.' },
        { stat: 'cha', dc: 6, label: 'Shout like a farmer', gain: 'It loses a turn, and you hit harder next.', effect: { dazed: 1, edge: true },
          pass: 'Some part of the goose remembers being small, and being shouted at.', fail: 'The goose shouts back. It is better at it.' },
        { stat: 'ins', dc: 6, label: 'Go when it blinks', gain: 'It loses a turn, and you hit harder next.', effect: { dazed: 1, edge: true },
          pass: 'It blinks one eye at a time. You go on the second.', fail: 'It does not blink.' },
      ],
      src: 'Mechanics/Stat Blocks.md#beast',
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
    // the goose job. `alt` takes over once its flag is set.
    'Q': { g: 'grass', o: 'rickgoose', solid: true, use: 'rick', alt: [{ flag: 'gooseGone', g: 'grass', o: 'rick', solid: true, use: 'rick' }] },
    'j': { g: 'grass', solid: true, use: 'rick' },
    'N': { g: 'grass', o: 'nest', solid: true, use: 'nest', alt: [
      { flag: 'gooseHome', g: 'grass', o: 'nestgoose', solid: true, use: 'nest' },
      { flag: 'eggTaken', g: 'grass', o: 'nestempty', solid: true, use: 'nest' }] },
    'n': { g: 'grass', solid: true, use: 'nest' },
    'p': { g: 'grass', o: 'feathers', solid: true, use: 'carcass' }, 'v': { g: 'grass', solid: true, use: 'carcass' },
    'l': { g: 'grass', o: 'leafheap', solid: true, use: 'heaps' }, 'I': { g: 'grass', o: 'leafflat', solid: true, use: 'heaps' },
    'i': { g: 'grass', solid: true, use: 'heaps' },
    'P': { g: 'darkturf', solid: true, use: 'darkturf' }, 'z': { g: 'grass', o: 'reeds', solid: true },
    'U': { g: 'road', solid: true, bump: 'coast' },
    // the party's camp. Out of letters, so Greek from here on.
    'λ': { g: 'grass', o: 'campfire', solid: true, use: 'campfire' }, 'ι': { g: 'grass', o: 'log', solid: true },
    'Λ': { g: 'grass', o: 'tent', solid: true, use: 'tents' }, 'δ': { g: 'grass', solid: true, use: 'tents' },
    'π': { g: 'grass', o: 'packs', solid: true, use: 'packs' }, 'σ': { g: 'grass', o: 'squirrels', solid: true, use: 'squirrels' },
    'η': { g: 'grass', o: 'horse', solid: true, use: 'horse' }, 'θ': { g: 'grass', solid: true, use: 'horse' },
    'Η': { g: 'grass', o: 'horsescar', solid: true, use: 'horsescar' }, 'Θ': { g: 'grass', solid: true, use: 'horsescar' },
    'γ': { g: 'grass', o: 'goosesleep', solid: true, use: 'goosefriend' }, 'Γ': { g: 'grass', solid: true, use: 'goosefriend' },
  };

  const maps = {};

  // The square is laid out for the game. Its bearings follow the vault and
  // the Cartographer: river to the west, the Red Line to the south-east,
  // the Hamlet road leaving north-west.
  maps.square = {
    name: 'New Squishnesta', sub: 'The town square', outdoor: true, fog: 'redline',
    place: ['city', 'board'], music: 'city', amb: 'square',
    rows: mk(36, 24, '.')
      .fill(0, 0, 3, 24, '~')
      .fill(8, 5, 21, 12, ':')
      .many(',', [[4, 5], [5, 9], [30, 4], [32, 8], [31, 12], [4, 18], [22, 18], [24, 19], [13, 22], [21, 22], [33, 2]])
      .many('T', [[4, 0], [10, 0], [11, 0], [14, 0], [18, 0], [19, 0], [24, 0], [27, 0], [28, 0], [32, 0], [34, 0], [35, 0],
        [4, 3], [3, 8], [4, 16], [3, 20], [5, 22], [31, 3], [34, 5], [30, 7], [33, 10], [35, 12], [31, 14],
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
      '6,0': { to: 'road', x: 42, y: 12, dir: 2, travel: 'Out along the Hamlet road.' },
      '7,0': { to: 'road', x: 42, y: 13, dir: 2, travel: 'Out along the Hamlet road.' },
      '15,6': { to: 'drum', x: 7, y: 8, dir: 3 },
      '25,6': { to: 'store', x: 5, y: 6, dir: 3 },
    },
    signs: {
      '13,7': 'THE BATTERED DRUM. Formerly the Broken Drum. Formerly the Mended Drum.',
      '27,7': 'GENERAL STORE. A bit of everything.',
      '5,5': { say: "HAMLET. A long day's walk, north-west. Well past the squirrel tree.", mark: ['hamlet', 'squirreltree'] },
      '4,11': { say: 'BRIDGE STREET. The Castle. The College of Mages.', mark: ['castle', 'college'] },
    },
    bumps: {
      redline: { say: 'The Red Line. The bricks are a road, not a wall, and anyone may walk it. It is not built yet.', mark: ['redline'] },
      bridge: { say: 'Bridge Street runs on to the river, and stops. Somebody dropped the bridge. Nobody has put it back.', mark: ['bridge'], src: 'Sessions/Session Six.md' },
      locked: 'Nobody answers.',
    },
  };

  maps.drum = {
    name: 'The Tavern', sub: 'Formally, the Battered Drum',
    place: ['drum'], music: 'tavern', amb: 'tavern',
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
    place: ['store'], music: 'city', amb: 'shop',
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
    place: ['squirreltree'], music: 'shire', amb: 'fields',
    rows: mk(44, 16, '.')
      .fill(33, 2, 9, 8, 'g').fill(2, 6, 10, 8, 'g').fill(18, 10, 10, 5, 'f').fill(18, 0, 9, 2, 'f')
      .fill(30, 12, 14, 2, '=').fill(30, 7, 2, 7, '=').fill(14, 7, 18, 2, '=').fill(14, 2, 2, 7, '=').fill(0, 2, 16, 2, '=')
      .many(',', [[17, 5], [26, 5], [28, 10], [13, 10], [36, 14], [40, 11], [8, 4], [3, 15], [29, 3]])
      .many('T', [[0, 0], [3, 0], [7, 0], [12, 0], [28, 0], [31, 0], [43, 0], [43, 5], [43, 9], [0, 5], [0, 9], [0, 14],
        [13, 14], [16, 15], [29, 15], [35, 15], [41, 15], [11, 5], [32, 10], [17, 3]])
      .many('t', [[13, 6], [16, 10], [28, 6], [33, 11], [38, 11], [9, 1], [5, 4]])
      .many('y', [[30, 4], [31, 3], [14, 11], [15, 12]])
      .put(22, 6, 'G').put(21, 6, '%').put(23, 6, '%')
      .put(32, 11, '$').put(13, 4, '$')
      .done(),
    warps: {
      '43,12': { to: 'square', x: 6, y: 1, dir: 0, travel: 'Back to the City.' },
      '43,13': { to: 'square', x: 7, y: 1, dir: 0, travel: 'Back to the City.' },
      '0,2': { to: 'hamlet', x: 28, y: 8, dir: 2, travel: 'The rest of a long day\'s walk.' },
      '0,3': { to: 'hamlet', x: 28, y: 9, dir: 2, travel: 'The rest of a long day\'s walk.' },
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
    place: ['hamlet'], music: 'mist', amb: 'hamlet',
    rows: mk(30, 20, '.')
      .fill(0, 0, 5, 7, 'g')
      .fill(22, 0, 2, 17, '~').fill(0, 15, 24, 2, '~')
      .fill(22, 8, 2, 2, 'b').fill(24, 8, 6, 2, '=').fill(0, 8, 22, 2, '=')
      .house(8, 2, 7, 3, '5', { door: 3, windows: [1, 5] }).put(11, 7, '=').put(12, 7, '$').put(2, 10, '$')
      .house(16, 3, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(4, 10, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(13, 10, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .many('T', [[6, 0], [7, 1], [16, 0], [20, 1], [25, 2], [27, 5], [28, 13], [25, 12], [26, 17], [2, 18], [9, 18], [16, 18],
        [21, 18], [29, 0], [0, 12], [20, 12]])
      .many('t', [[5, 7], [15, 7], [21, 7], [10, 12], [19, 14], [26, 11], [3, 11]])
      .many(',', [[17, 7], [7, 14], [11, 14], [27, 15], [24, 4], [19, 11]])
      .many('y', [[5, 3], [5, 5]]).many('F', [[5, 0], [5, 1], [5, 2], [5, 4], [5, 6]])
      .done(),
    // Session Zero has only Iter hear it, and Iter is a Drau. That any Drau would is made up.
    enter: [{ if: (S) => S.race === 'drau' && !S.flags.heardLute, then: [
      { who: '', say: 'There is lute music in the mist. It is a bad cover of itself.', src: 'Sessions/Session Zero.md' },
      { who: '', say: 'Nobody else seems to hear it.', src: 'Sessions/Session Zero.md' },
      { do: (S) => { S.flags.heardLute = true; } },
    ] }],
    warps: {
      '29,8': { to: 'road', x: 1, y: 2, dir: 1, travel: 'The long road back.' },
      '29,9': { to: 'road', x: 1, y: 3, dir: 1, travel: 'The long road back.' },
      '11,6': { to: 'barley', x: 7, y: 8, dir: 3 },
      '0,8': { to: 'lastfarm', x: 32, y: 9, dir: 2, travel: 'On, to where the farms give out.' },
      '0,9': { to: 'lastfarm', x: 32, y: 10, dir: 2, travel: 'On, to where the farms give out.' },
    },
    signs: { '12,7': 'THE TAVERN. M. Barley, keep.', '2,10': { say: 'THE LAST FARM. It is called that because it is.', mark: ['lastfarm'] } },
    bumps: { locked: 'Shut.' },
  };

  maps.barley = {
    name: 'The Hamlet Tavern', sub: 'The floor has not recovered',
    place: ['hamlet'], music: 'tavern', amb: 'brokenfloor',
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

  // Session Eleven: "a few hours past the last farm of Squishnestashire, by a
  // lake". The farm has no name in the vault, so it has none here. The way
  // there from Hamlet follows the Cartographer's guess at where the lake is.
  maps.lastfarm = {
    name: 'The Last Farm', sub: 'Where the Shire stops', outdoor: true,
    place: ['lastfarm'], music: 'edge', amb: 'farm',
    rows: mk(34, 18, '.')
      .fill(0, 9, 34, 2, '=').fill(1, 13, 13, 4, 'f').fill(18, 13, 14, 4, 'g')
      .house(21, 3, 7, 3, '5', { door: 3, doorCh: 'd', windows: [1, 5] }).put(24, 8, '=')
      .put(11, 6, 'Q').put(10, 6, 'j').put(12, 6, 'j')
      .many('F', [[6, 3], [7, 3], [8, 3], [14, 3], [15, 3], [16, 3], [6, 4], [6, 5], [6, 7], [17, 3], [17, 4], [17, 5]])
      .many('y', [[15, 5], [19, 5]]).many('B', []).put(30, 8, '$').put(3, 8, '$')
      .many('T', [[0, 0], [2, 1], [4, 0], [9, 0], [13, 0], [18, 0], [23, 1], [28, 0], [31, 1], [33, 4], [0, 5], [2, 4], [31, 6], [0, 12], [15, 12], [33, 12], [16, 17], [33, 17]])
      .many('t', [[4, 6], [19, 7], [29, 5], [15, 15], [0, 15]])
      .many(',', [[8, 7], [14, 7], [20, 11], [5, 11], [28, 12], [26, 2]])
      .done(),
    warps: {
      '33,9': { to: 'hamlet', x: 1, y: 8, dir: 1, travel: 'Back to Hamlet.' },
      '33,10': { to: 'hamlet', x: 1, y: 9, dir: 1, travel: 'Back to Hamlet.' },
      '0,9': { to: 'lake', x: 34, y: 12, dir: 2, travel: 'A few hours past the last farm.' },
      '0,10': { to: 'lake', x: 34, y: 13, dir: 2, travel: 'A few hours past the last farm.' },
    },
    signs: { '30,8': 'THE LAST FARM. No hawkers. No recruiters. No geese.', '3,8': { say: 'The lake. After that, mind yourself.', mark: ['lake'] } },
    bumps: { locked: 'Barred from the inside. Somebody has pushed a dresser against it too.' },
  };

  // Session Eleven, again: a lake, a nest, a tree line, and a clearing where
  // three geese were laid under leaves.
  maps.lake = {
    name: 'The Goose Lake', sub: 'A few hours past the last farm', outdoor: true,
    place: ['lake'], music: 'edge', amb: 'lake',
    rows: mk(36, 22, '.')
      .fill(11, 1, 17, 7, '~').fill(9, 2, 21, 5, '~').fill(13, 0, 12, 1, '~')
      .fill(0, 12, 36, 2, '=')
      .many('z', [[9, 7], [10, 7], [10, 8], [11, 8], [12, 8], [27, 8], [28, 7], [29, 7], [30, 6], [24, 8]])
      .put(18, 9, 'N').put(17, 9, 'n').put(19, 9, 'n')
      .put(26, 10, 'p').put(25, 10, 'v').put(27, 10, 'v').put(29, 16, 'p').put(28, 16, 'v').put(30, 16, 'v')
      .put(23, 16, 'P').put(24, 16, 'P')
      .put(6, 18, 'l').put(5, 18, 'i').put(7, 18, 'i').put(11, 17, 'I').put(10, 17, 'i').put(12, 17, 'i').put(12, 20, 'I').put(11, 20, 'i').put(13, 20, 'i')
      .many('T', [[1, 16], [3, 15], [5, 15], [7, 15], [12, 15], [14, 15], [16, 16], [17, 18], [16, 20], [1, 18], [2, 20], [4, 21], [7, 21], [9, 21], [15, 21], [18, 21],
        [0, 1], [2, 0], [4, 2], [1, 4], [3, 6], [5, 5], [1, 9], [4, 9], [33, 1], [35, 3], [32, 4], [34, 7], [22, 20], [27, 20], [34, 19]])
      .many('t', [[6, 8], [32, 9], [20, 18], [31, 20], [0, 20], [7, 3]])
      .many(',', [[14, 10], [22, 10], [31, 11], [20, 15], [26, 18], [8, 16], [8, 11]])
      .done(),
    warps: {
      '35,12': { to: 'lastfarm', x: 1, y: 9, dir: 1, travel: 'Back to the last farm.' },
      '35,13': { to: 'lastfarm', x: 1, y: 10, dir: 1, travel: 'Back to the last farm.' },
      '0,12': { to: 'camp', x: 28, y: 12, dir: 2, travel: 'On along the road.' },
      '0,13': { to: 'camp', x: 28, y: 13, dir: 2, travel: 'On along the road.' },
    },
  };

  // Where the last session left the party. After each session, change this,
  // the names in `stands` below, and what the camp has lying about in it.
  // `dark` means you always get there after nightfall, and `moon` is the one
  // that was up: "a new moon, dark, and the stars looked brighter for it".
  maps.camp = {
    name: 'A Camp', sub: 'On the road to the Sharp Forest', outdoor: true, dark: 'You see a fire after dark.', moon: 0,
    place: ['camp'], music: 'camp', amb: 'camp',
    rows: mk(30, 19, '.')
      .fill(2, 12, 28, 2, '=').fill(0, 12, 2, 2, 'U')
      .put(15, 8, 'λ').put(13, 7, 'ι').put(17, 9, 'ι').put(13, 9, 'ι')
      .put(10, 4, 'Λ').put(11, 4, 'δ').put(14, 3, 'Λ').put(15, 3, 'δ').put(18, 4, 'Λ').put(19, 4, 'δ')
      .put(12, 5, 'π').put(21, 5, 'π')
      .put(5, 7, 'η').put(4, 7, 'θ').put(6, 7, 'θ').put(7, 10, 'Η').put(6, 10, 'Θ').put(8, 10, 'Θ')
      .put(24, 9, 'γ').put(23, 9, 'Γ').put(25, 9, 'Γ').put(20, 9, 'σ')
      .many('T', [[0, 1], [2, 0], [4, 2], [7, 1], [10, 1], [13, 0], [17, 1], [21, 1], [24, 2], [27, 1], [29, 3], [28, 6], [1, 4], [0, 7], [2, 10], [29, 9],
        [1, 16], [4, 17], [7, 16], [10, 18], [14, 17], [18, 18], [21, 16], [25, 17], [28, 16]])
      .many('t', [[3, 5], [7, 4], [25, 5], [27, 10], [12, 16], [23, 15], [5, 15]])
      .many(',', [[9, 8], [11, 11], [19, 11], [22, 7], [16, 5], [8, 14], [17, 15]])
      .done(),
    warps: {
      '29,12': { to: 'lake', x: 1, y: 12, dir: 1, travel: 'Back to the lake.' },
      '29,13': { to: 'lake', x: 1, y: 13, dir: 1, travel: 'Back to the lake.' },
    },
    bumps: { coast: { say: 'The road goes on, to the coast and the mountains and the Sharp Forest. It is a long way, and it is not built yet.', mark: ['sharp'] } },
  };

  // --------------------------------------------------------------- places
  // What can go on the map in your pack. `at` is a name in atlas.js, which
  // has the Cartographer's position for it, or a point in metres. `go` is
  // where you turn up. A place with no `go` is not built yet.
  const places = {
    city: { sheet: 'shire', name: 'New Squishnesta', at: 'New Squishnesta', go: { map: 'square', x: 15, y: 9, dir: 0 }, src: 'Lore/New Squishnesta.md',
      text: 'The City. Every railway line there is starts here.' },
    squirreltree: { sheet: 'shire', name: 'The squirrel tree', at: 'Squirrel Tree', go: { map: 'road', x: 22, y: 8, dir: 3 }, src: 'Lore/Places/The Squirrel Tree.md',
      text: 'A landmark on the long walk to Hamlet.', way: 'Take the road out of the top of the square.' },
    hamlet: { sheet: 'shire', name: 'Hamlet', at: 'Hamlet', go: { map: 'hamlet', x: 24, y: 9, dir: 2 }, src: 'Lore/Places/Hamlet.md',
      text: 'Fewer than a hundred people, under a shiny mist.', way: 'Take the road out of the top of the square, and keep on past the squirrel tree.' },
    // "A few hours past the last farm" to the lake (Session Eleven) puts the farm close to Hamlet. The exact spot is made up.
    lastfarm: { sheet: 'shire', name: 'The last farm', at: [-17500, -18600], go: { map: 'lastfarm', x: 30, y: 9, dir: 2 }, src: 'Sessions/Session Eleven.md',
      text: 'It is called that because it is.', way: 'Go through Hamlet and out the far side.' },
    lake: { sheet: 'shire', name: 'The goose lake', at: 'Giant Geese', go: { map: 'lake', x: 32, y: 12, dir: 2 }, src: 'Sessions/Session Eleven.md',
      text: 'Giant geese nest by the water.', way: 'It is a few hours past the last farm.' },
    // Session Eleven gives "at camp", on the road past the lake. The exact spot is made up.
    camp: { sheet: 'shire', name: 'The party\'s camp', at: [-21050, -26300], go: { map: 'camp', x: 27, y: 12, dir: 2 }, src: 'Sessions/Session Eleven.md',
      text: 'A fire by the road, two horses and a goose.', way: 'Go on past the goose lake.' },
    sharp: { sheet: 'shire', name: 'To the Sharp Forest', at: 'To the Sharp Forest', src: 'Lore/Sharp Forest.md',
      text: 'By the coast, and over the mountains.', way: 'It is a long way, and it is not built yet.' },
    seaside: { sheet: 'shire', name: 'Seaside', at: 'Seaside', src: 'Sessions/Session Five.md',
      text: 'There is a beach. People save up for the ticket.', way: 'The train goes there. The station is not built yet.' },

    board: { sheet: 'city', name: 'The Questing Board', at: 'Questing Board', go: { map: 'square', x: 17, y: 12, dir: 3 }, src: 'Lore/Places/The Questing Board.md',
      text: 'The town square. Jobs are pinned here.' },
    drum: { sheet: 'city', name: 'The Tavern', at: 'The Battered Drum', go: { map: 'drum', x: 7, y: 8, dir: 3 }, src: 'Lore/Places/The Tavern.md',
      text: 'Formally, the Battered Drum. Robert\'s place.', way: 'It is on the square.' },
    store: { sheet: 'city', name: 'The General Store', at: 'General Store', go: { map: 'store', x: 5, y: 7, dir: 3 }, src: 'Lore/Places/The General Store.md',
      text: 'A bit of everything.', way: 'It is on the square.' },
    college: { sheet: 'city', name: 'The College of Mages', at: 'College of Mages', src: 'Lore/The College of Mages.md',
      text: 'Six schools, a spire each.', way: 'Over the river, if the bridge were up. It is not built yet.' },
    castle: { sheet: 'city', name: 'The Castle', at: 'Castle', src: 'Lore/Places/The Castle.md',
      text: 'The seat of culture and power.', way: 'Over the river, if the bridge were up. It is not built yet.' },
    bridge: { sheet: 'city', name: 'The broken bridge', at: 'Broken Bridge', src: 'Sessions/Session Six.md',
      text: 'There is a gap of fifteen feet in the middle of it.', way: 'It is down Bridge Street, and it is not built yet, or rebuilt.' },
    station: { sheet: 'city', name: 'The Train Station', at: 'Train Station', src: 'Lore/Questing Time! Geography.md',
      text: 'Where the lines meet.', way: 'It is at the north end of the City, and it is not built yet.' },
    redline: { sheet: 'city', name: 'The Red Line', at: [1130, 1100], src: 'Lore/Places/The Red Line.md',
      text: 'The official map has nothing here but three words.', way: 'Follow the red brick from the corner of the square. It is not built yet.' },
    depot: { sheet: 'city', name: 'The Red Line Depot', at: 'Red Line Depot', src: 'Lore/Places/The Red Line Depot.md',
      text: 'Rusted, and half disused.', way: 'It is on the far edge of the Red Line, and it is not built yet.' },
  };
  // What the official sheet has printed where the Red Line should be: "to the College's mapmakers it's just a ghetto of no interest".
  const blanks = [{ sheet: 'city', at: [1130, 1240], text: 'of no interest', src: 'Lore/Places/The Red Line.md' }];

  // --------------------------------------------------------------- subjects
  // What you can ask people about, besides the places on your map. You have to
  // hear of a thing before you can ask: a `learn` list on a line, a sign, a
  // flyer or a rumour. Each person's answers are under `about`, below.
  const topics = {
    party: { name: 'The party', kind: 'people' },
    finnegan: { name: 'Finnegan Bramblebush', kind: 'people' },
    bartholomew: { name: 'Bartholomew Groundshaker', kind: 'people' },
    bill: { name: 'Bill the Butcher', kind: 'people' },
    don: { name: 'The Don', kind: 'people' },
    armour: { name: 'The man in black armour', kind: 'people' },
    families: { name: 'The five families', kind: 'things' },
    ceding: { name: 'The third that was given up', kind: 'things' },
    candy: { name: 'Candy', kind: 'things' },
    trains: { name: 'The trains', kind: 'things' },
    maps: { name: 'The official map', kind: 'things' },
    geese: { name: 'Giant geese', kind: 'things' },
    floor: { name: 'The floor in Hamlet', kind: 'things' },
    township: { name: 'Hamlet, the township', kind: 'things' },
    mist: { name: 'The shiny mist', kind: 'things' },
    war: { name: 'The war', kind: 'things' },
    sky: { name: 'The night the sky went white', kind: 'things' },
    moon: { name: 'The Moon', kind: 'things' },
  };

  /** Somebody you can ask. `first` is said once, `again` after that. `extra` goes in the menu above "Leave". */
  const meet = (id, first, again, extra = []) => [
    (S) => { const met = S.flags['met:' + id]; S.flags['met:' + id] = true; return met ? [].concat(again) : first; },
    { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, ...extra, { label: 'Leave.', leave: true }] },
  ];

  // ------------------------------------------------------------- the party
  // They belong to their players. Three rules, and check-world.mjs holds the
  // game to the first two:
  //   1. They say only what the logs say they said: `quote(words, session)`.
  //      A line their player has written or passed goes in as
  //      `{ say: '...', approved: 'the player, the date' }`.
  //   2. Everything else is narration, with who: '', of what the log shows.
  //   3. Nothing here tells what the table kept private, and nothing you do
  //      changes them.
  const quote = (say, session, file) => ({ say, quote: session, src: file || `Sessions/${session}.md` });
  const tell = (say, more) => ({ who: '', say, ...more });
  const s11 = 'Session Eleven';

  // Where everybody is: map, x, y, and which way they face. Winkel is far down
  // the coast and nobody knows where Ember is, so neither is here yet.
  const stands = {
    pudge: ['camp', 12, 8, 1],
    patsy: ['camp', 12, 9, 1],
    iter: ['camp', 15, 6, 0],
    alistrassa: ['camp', 18, 8, 2],
    lark: ['camp', 23, 10, 3],
    bob: ['camp', 20, 6, 3],
  };

  const party = [
    { id: 'pudge', name: 'Pudge', sheet: 'Player Sheets/Pudge.md',
      look: { size: 'xl', skin: '#c99a78', hair: '#4a3428', top: '#8a5f3c', legs: '#5b4436', club: true, bandage: true },
      talk: meet('pudge', [
        tell('A half-giant sits by the fire with a bone as long as you are across his knees. There are leaves bound over a bite.'),
        quote('I promise I\'m not scary.', 'Session Six'),
      ], quote('This is the farthest I\'ve stepped from the Shire.', s11)),
      shrug: tell('Pudge thinks about it for longer than you expected, and shakes his head.'),
      about: {
        party: { steps: [quote('Bob is a strategic resource.', 'Session Seven')] },
        geese: { steps: [tell('He puts a hand over the leaves on his bite. It is not a no.')], src: 'Sessions/Session Eleven.md' },
        sharp: { steps: [quote('This is the farthest I\'ve stepped from the Shire.', s11), tell('He looks down the road, where there is more of it.')] },
        college: { steps: [tell('It is their armour he is wearing. He does not add to that.')], src: 'Player Sheets/Pudge.md' },
      } },
    { id: 'alistrassa', name: 'Alistrassa', sheet: 'Player Sheets/Alistrassa.md',
      look: { size: 'l', skin: '#f0d9c4', hair: '#e8dcb8', top: '#5a6fb0', legs: '#46568a', robe: true, ears: true, glasses: true, cut: 'long' },
      talk: meet('alistrassa', [
        tell('A six-foot high elf in College robes holds a lens up to the fire, and then a second lens behind it.'),
        quote('Alice for short.', 'Session Two'),
      ], [tell('She is looking round the fire, and not at you.'), quote('I\'m glad I have all of you.', s11)], [
        { label: 'Could you help me with something?', then: [
          quote('I will help you with this if you will help me with that.', 'Session Two'),
          tell('Neither of you has a this, or a that. It is late.'),
        ] },
      ]),
      shrug: tell('She slides a different lens across, looks at the question through it, and slides it back.'),
      about: {
        geese: { steps: [tell('There is a blunderbuss on the grass beside her. She has worked out which end is which.'), quote('I cast Gun.', s11)] },
        college: { steps: [tell('Restoration, by the robes. She looks as if she has left something on a desk there.')], src: 'Player Sheets/Alistrassa.md' },
        party: { steps: [quote('I\'m glad I have all of you.', s11)] },
        city: { steps: [tell('This is her first night outside it since she came. She keeps looking up.')], src: 'Sessions/Session Eleven.md' },
      } },
    { id: 'iter', name: 'Iter', sheet: 'Player Sheets/Iter Bravus.md',
      look: { size: 'm', skin: '#6f6a8c', hair: '#1d1a24', top: '#f2ece0', legs: '#e3dacb', robe: true, ears: true, cut: 'long', shades: true, parasol: true, mould: true },
      talk: meet('iter', [
        tell('A dark elf in a long white dress, with sunglasses on, at night. Her parasol is dripping. It has not rained.'),
        { if: (S) => S.health > 0, then: [quote('Are you okay? Are you hurt?', 'Session Six'), tell('There is room by the fire, if you want to sleep.')],
          else: [quote('Oh, darling, that\'s ridiculous. Can\'t you give us a moment of your time to explain?', 'Her sheet', 'Player Sheets/Iter Bravus.md')] },
      ], [quote('We were attacked by basically nothing this whole time.', s11), quote('After that one time in the library. And the munchkins.', s11)]),
      shrug: quote('Oh, darling, that\'s ridiculous. Can\'t you give us a moment of your time to explain?', 'Her sheet', 'Player Sheets/Iter Bravus.md'),
      about: {
        party: { steps: [quote('We were attacked by basically nothing this whole time.', s11), quote('After that one time in the library. And the munchkins.', s11)] },
        mist: { steps: [
          tell('She winces, as if somebody a long way off had played a wrong note.', { src: 'Sessions/Session Zero.md' }),
          { if: (S) => S.race === 'drau', then: [tell('You know the one.')] },
        ], src: 'Sessions/Session Zero.md' },
        geese: { steps: [tell('She looks over at the horse with the scar. It is standing up. She seems content to leave it at that.')], src: 'Sessions/Session Eleven.md' },
      } },
    { id: 'lark', name: 'Lark', sheet: 'Player Sheets/Lark Myca Roux.md',
      look: { size: 's', skin: '#5a3328', hair: '#2b1c22', top: '#4b3a5c', legs: '#3a2c48', wings: true, cut: 'leafy', tattoo: '#a06be0', rig: true, cloak: '#8c6a5a' },
      talk: meet('lark', [
        tell('A small fae with purple markings is leaning on a giant goose. The goose is asleep. She is talking to it anyway.'),
        quote('Have you ever heard of the Sharp Forest, huh, buddy?', s11),
        tell('That was to the goose.'),
      ], quote('Karma\'s bent, because karma\'s mushrooms.', 'Session Six')),
      shrug: tell('She tells the goose what you said. The goose has no view.'),
      about: {
        geese: { src: 'Sessions/Session Eleven.md', steps: [
          tell('She has promised this one a meal a day and an adventure.'),
          { if: (S) => S.flags.gooseHome, then: [tell('You tell her about the one on the hayrick, and the egg. She listens to all of it.')] },
        ] },
        sharp: { steps: [tell('She looks down the road to where the mountains must be. It is where she is from.')], src: 'Player Sheets/Lark Myca Roux.md' },
        lake: { steps: [tell('There were three more, laid down in a clearing under leaves. She had put the leaves on herself.')], src: 'Sessions/Session Eleven.md' },
      } },
    { id: 'bob', name: 'Bob', sheet: 'Player Sheets/Baeon "Bob" Oberoni.md',
      look: { size: 'l', skin: '#d8b196', hair: '#6a5a50', top: '#7a7268', legs: '#5f584f', robe: true, hunch: true, moth: true },
      talk: meet('bob', [
        tell('A very tall man in a ragged robe is standing outside the light, looking up. There is no moon tonight. A moth is going round his head.'),
        quote('What the fuck am I doing here?', 'Session Zero', 'Character Logs/Baeon Bob Oberoni.md'),
      ], tell('He is still looking up.')),
      shrug: tell('He gives it some thought. You can see it not arriving.'),
      about: {
        moon: { steps: [tell('He looks at the place where it would be, and goes on looking.')], src: 'Sessions/Session Eleven.md' },
        geese: { steps: [tell('He is cleaning a dagger on the grass. There were three geese, and then there were not.')], src: 'Sessions/Session Eleven.md' },
      } },
    // Not a player's character, but John's, and with things to be careful of. He says nothing.
    { id: 'patsy', name: 'Faun', sheet: 'Sessions/Session Eleven.md',
      look: { size: 'm', skin: '#c79a72', hair: '#6b4a30', top: '#5f7a4a', legs: '#7a5a3c', horns: true, hooves: true, cut: 'tuft' },
      talk: [
        tell('A faun is folding leaves for the big man\'s bite. He smells of evergreen and pine.', { src: 'Sessions/Session Eight.md' }),
        tell('He looks at you, and at your hands, and goes back to the leaves.'),
      ] },
  ].map((p) => ({ ...p, party: true, map: stands[p.id][0], x: stands[p.id][1], y: stands[p.id][2], dir: stands[p.id][3] }));

  // --------------------------------------------------------------- people
  // Robert tells one of these per ale, newest first. `s` is the session that
  // made it public; nothing later than asOf.session is told.
  const rumours = [
    { s: 0, src: 'Lore/New Squishnesta.md',
      text: 'Nobody knows what happened to Old Squishnesta. Some say it never existed.' },
    { s: 0, learn: ['party', 'finnegan', 'floor'], src: 'Sessions/Session Zero.md',
      text: "Four strangers took Finnegan's Hamlet job out of here. I hear the tavern floor out there has not recovered." },
    { s: 1, learn: ['war'], src: 'Sessions/Session One.md',
      text: 'Two, three years of austerity now, to pay for a war. Everyone knows there is a war on. Ask anyone who it is against.' },
    { s: 3, src: 'Sessions/Session Three.md', mark: ['depot'],
      text: 'There was a firefight at the old depot, out at the far edge of the Red Line. Nobody official has said a word.' },
    { s: 5, learn: ['sky'], src: 'Sessions/Session Five.md',
      text: 'The night of the party in the College quad, the sky went bright, and a white dome came down over the whole city. The College has not explained. The College does not explain.' },
    { s: 6, src: 'Sessions/Session Six.md', mark: ['bridge', 'college', 'castle'],
      text: 'Someone blew the road between the College and the Castle, and dropped a bridge over the Brightwater the same night. Two charges. Somebody who knew what they were doing.' },
    // Eight and Nine happened under the College and behind its doors. Nobody in a tavern knows.
    { s: 10, learn: ['moon'], src: 'Sessions/Session Ten.md',
      text: 'You saw the Moon? She rolled over to full while people stood and watched. Then she went dark but for one point, and a light came down on the College.' },
    { s: 10, src: 'Sessions/Session Ten.md',
      text: 'There was a comet the same night. It went over dimmer than it should have, people said, as if somebody had been at it.' },
    { s: 11, learn: ['geese', 'party'], src: 'Sessions/Session Eleven.md', mark: ['lastfarm', 'lake'],
      text: 'Two horses and no wagon went out past the last farm, and there was trouble with geese at the lake. I say geese. I mean the big ones.' },
  ];

  const sayRumour = (S, api) => {
    const known = rumours.filter((r) => r.s <= asOf.session).reverse();
    const r = known[S.ale % known.length];
    S.ale += 1;
    return [{ say: r.text, mark: r.mark, learn: r.learn }];
  };

  const npcs = [
    // ------------------------------------------------ the square
    { id: 'oldmunchkin', map: 'square', x: 4, y: 13, dir: 2, name: 'Old Munchkin', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#d9d9e0', top: '#7a4fa3', legs: '#3b2a4a', hat: 'cap', hatCol: '#c2452f' },
      talk: meet('oldmunchkin', [
        { say: 'That is the Brightwater. They call it the Squish now.', src: 'Lore/Places/The River Squish.md' },
        { say: 'It glistens. There is something in the water itself. Old maps and old people still say Brightwater.' },
        { say: 'And past the red brick is Munchkinland. You will hear another name for that, too.', mark: ['redline'], src: 'Lore/New Squishnesta.md' },
      ], { say: 'Still the Brightwater.' }),
      shrug: 'I only know the river, and it has two names.',
      about: {
        redline: { src: 'Lore/Places/The Red Line.md', say: ['Munchkinland. My gran called it that, and hers did.', 'Then somebody laid a road of red brick round it, and named it after the road.'], learn: ['ceding'] },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: (S) => (S.align.families >= 2 ? ['There used to be more of it. A third more. The Millbanks settled it, to keep the peace, and one day the line went down and that third was on the outside.', 'There is a street out there with their name on it. It is all they have left of it, and they gave it away.'] : ['There used to be more of it. A third more. One day the line went down and that third was on the outside.', 'It was done to keep the peace. Ask who kept what.']) },
        bridge: { src: 'Sessions/Session Six.md', say: ['I heard it go. I thought it was the College again.', 'I have fished off this bank for sixty years, and now there is a bridge in it.'] },
        maps: { made: true, say: ['Does yours say Brightwater? No? Then they have not finished it.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Free meat on feast days. He forgets what you owe him.', 'You do not. That is how it works.'], learn: ['families'] },
        families: { src: 'Player Materials/Player Primer.md#names-everyone-knows', say: ['There are five. You will not hear me say so near the Castle.'] },
        candy: { src: 'Lore/Places/The Red Line.md', say: ['It was a treat, once. You had it at a harvest.', 'Look at the pavement and tell me it is a treat.'] },
      } },
    { id: 'student', map: 'square', x: 20, y: 9, dir: 0, name: 'College student', faction: 'college',
      look: { size: 'm', skin: '#f1d2b0', hair: '#e9e2a8', top: '#3b5fa8', legs: '#3b5fa8', robe: true, ears: true },
      talk: meet('student', [
        { say: 'The trains do not cancel gravity, whatever you have heard.', learn: ['trains'], src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'A word of advice. If a mage rips you to shreds for crossing him, that is held to be your own fault.', src: 'Lore/New Squishnesta.md' },
        { say: 'I have exams. Divination is full and everywhere else has gone quiet.', mark: ['college'], src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
      ], { say: 'I am revising. This is what it looks like.', made: true }),
      shrug: 'That is not on the reading list.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The runes under the cars and the runes on the track repel each other. A gentle push of evocation moves them along.', 'People say "floating". It is falling, and being refused.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Six schools, a spire each, and one quad in the middle. Nobody browses. You write a chit, and the book comes to you.', 'If you owe it a book, that comes to you as well.'] },
        castle: { src: 'Lore/Places/The Castle.md', say: ['Next door. They have the crown and we have the stairs.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['There was a party in the quad. Then there was a great deal of light, and then there was a dome over the whole city.', 'We have been told it was a College matter. I live there and I have been told that.'] },
        moon: { src: 'Sessions/Session Ten.md', say: ['She rolled over to full while I was looking at her. That is not a thing you revise for.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: ['Our mapmakers did that. Complete and correct.', 'The bit in the corner? They say it is of no interest. I have not been either.'], mark: ['redline'] },
        bridge: { src: 'Sessions/Session Six.md', say: ['It went the same night as the road. I have to walk round by the Tanners to get to a lecture.'] },
      } },
    { id: 'farmer', map: 'square', x: 26, y: 12, dir: 2, name: 'Homesteader', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#6b4423', top: '#7c9a3d', legs: '#5a4630', hat: 'straw' },
      talk: meet('farmer', [
        { say: 'Up from the Shire with the squash. The cars load out there and float in here.', learn: ['trains'], src: 'Lore/Places/Squishnestashire.md' },
        { say: 'You want to see your cousin two villages over, you walk. We mostly want to be left alone.', mark: ['station'] },
      ], { say: 'Squash?' }),
      shrug: 'I grow squash.',
      about: {
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['The lines all run out from the City like spokes. Never village to village.', 'I asked once whether that was an accident. The man wrote my name down.'] },
        seaside: { src: 'Sessions/Session Five.md', say: ['There is a beach. My sister has a picture of it. It is mostly picture.'] },
        station: { made: true, mark: ['seaside'], say: ['North end of town. Every squash in the City has been through it.', 'There is a line to Seaside, too. I have not been.'] },
        hamlet: { src: 'Lore/Places/Hamlet.md', say: ['The only one of us they bothered to write a name on. It is not even a township now.'], learn: ['township'] },
        township: { src: 'Lore/Places/Hamlet.md', say: ['Dissolved. Not twenty years back. Nobody came to do it, there was a letter.'] },
        war: { src: 'Sessions/Session One.md', say: ['The war takes a third of the squash. I have never seen the war.', 'I have seen the forms.'] },
        geese: { made: true, say: (S) => (S.quests.goose >= 5 ? ['That was you? I heard about it from a man who heard it from the squash.'] : ['Geese are fine. You mean the lake ones? No. Those are not geese, those are weather.']), mark: ['lake'] },
        maps: { made: true, say: ['It has the railway on it, and the City. Then a lot of yellow. I am the yellow.'] },
      } },
    { id: 'dwarf', map: 'square', x: 21, y: 15, dir: 3, name: 'Depot hand', faction: 'mechanics',
      look: { size: 'd', skin: '#d9a273', hair: '#a8562a', top: '#5a6b7c', legs: '#2f3640', beard: '#a8562a', hat: 'cap', hatCol: '#39424e' },
      talk: meet('dwarf', [
        { say: 'A cargo car is an open stone basin. No roof, no doors. Freight goes in over the side and comes out the same way.', learn: ['trains'], src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'We are short an engineer. Nobody has seen Bartholomew Groundshaker since the night of the shooting.', mark: ['depot'], learn: ['bartholomew'], src: 'NPC Sheets/Bartholomew Groundshaker.md' },
      ], { say: 'Still short an engineer.' }),
      shrug: 'Is it made of stone? Then I could not tell you.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['Runes underneath, runes on the track. They cannot stand each other. That is the whole railway.', 'We build the cars. The College does the hating.'] },
        bartholomew: { src: "Player Materials/People You've Met.md#bartholomew-groundshaker", say: ['Best sigil man on the line. He would show anybody how they repel. Anybody. We told him about that.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['Far edge of the Red Line. Half of it is rust. There is a fence, ten foot, and you can hear somebody climb it from the river.', 'Phineas Smithson is foreman. He is having a bad year.'] },
        bridge: { made: true, say: ['Fifteen foot of gap, they say. I have got cars longer than that.', 'I am only saying how long they are.'] },
        station: { made: true, say: ['That one is the College\'s, and polished. Ours is the one with the holes in it.'] },
        college: { src: 'Lore/Places/The Red Line Depot.md', say: ['A contractor. They will tell you it is the other way about.'] },
      } },
    { id: 'cornerkid', map: 'square', x: 29, y: 19, dir: 2, name: 'Corner kid', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#2a1c24', top: '#ff7ab8', legs: '#2f3640', hat: 'cap', hatCol: '#ffd166' },
      talk: meet('cornerkid', [
        { say: 'This is the Red Line. The bricks are a road, not a wall. Anyone can walk it.', mark: ['redline'], learn: ['candy'], src: 'Lore/Places/The Red Line.md' },
      ], { say: 'You again.' }, [
        { label: 'What are you selling?', then: [
          { say: 'Giggle Juice. Twenty copper. Starts as a sugary drink.', src: 'Mechanics/Items and Equipment.md#giggle-juice' },
          { menu: [
            { label: 'Buy one (20 copper)', leave: true, then: [(S, api) => api.buy('giggle', 20)] },
            { label: 'No.', leave: true },
          ] },
        ] },
      ]),
      shrug: 'Who wants to know?',
      about: {
        candy: { src: 'Lore/Places/The Red Line.md', say: ['Smells, doesn\'t it. Sugar rots in the street. You stop noticing.', 'You sold any today? Then do not tell me about it.'] },
        redline: { src: 'Lore/Factions.md#the-corner-crew', say: ['This is my corner. That is somebody else\'s. It matters where the one stops.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: ['Show. Ha! There is nothing on it.', 'That is where I live. Right there, in the nothing.'] },
        families: { made: true, say: ['I have got a mum. Was there anything else?'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Bill\'s is the best. Everybody will tell you, and they are not being nice.'] },
        don: { src: 'Lore/Factions.md#the-don', say: ['Never met him. Never want to be the sort of person who has.'] },
        depot: { src: 'Sessions/Session Three.md', say: ['There was shooting. I was not there. Nobody was there. It was very loud for a place with nobody in it.'] },
      } },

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
            if (S.health === 0 && !api.night()) return [{ say: 'You look fine to me, and it is not dark. Keep your silver.' }];
            if (S.health >= 3) return [{ say: 'That wants mending, not a bed. The student by the wall does it for silver.' }];
            if (!api.pay(200)) return [{ say: 'Silver for a bed. Come back with some.' }];
            api.rest();
            return [{ who: '', say: 'A long rest. You wake mended.' }];
          }] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Any work?', then: [
            { say: 'Jobs go on the Board, in the square. Anyone can pin a flyer. Take one and the job is yours.', src: 'Player Materials/Player Primer.md#the-board' },
            { say: 'Then you come in here and say so. That is the custom.' },
          { if: (S, api) => !api.has('map'), then: [{ say: 'If it is out of town, get a map. The store across the square has them. Whatever people tell you, pencil it in.' }] },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'I pour. I do not know everything. I only hear it.',
      about: {
        drum: { src: 'Lore/Places/The Tavern.md', say: ['The Broken Drum, then the Mended Drum, now the Battered Drum.', 'If anybody asks what it is formally, they have come about the rates.'] },
        finnegan: { src: 'Lore/Places/The Tavern.md', say: ['Finnegan Bramblebush. Worked out of that table by the wall, handing jobs to whoever answered.', 'He sent four strangers to Hamlet for an envelope a while back. I have not seen him since.', 'I have seen a good many people looking for him.'], learn: ['party'] },
        party: { src: 'Sessions/Session Zero.md', say: ['They met in here. One of them sat for a day and a half first, waiting.', 'I hear about them more than I see them now. It is generally about something that needs mending.'] },
        floor: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['Matthew wrote. One line. It said "Floor." I think he is happy.'] : ['Matthew Barley\'s place. I sent him my regards and the name of a carpenter.']), mark: ['hamlet'] },
        war: { src: 'Sessions/Session One.md', say: ['Everyone knows there is a war on. Ask anyone who it is against.', 'Go on. I have tried it with a full room.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: ['It has a tavern of its own. I send nobody there and I stop nobody.'] },
        college: { made: true, say: ['They do not come in to be thanked, and they do not come in to be blamed.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['It went bright enough to read by, and then a white mist went up and came down over the whole city, like a lid.', 'We had a very good night. Nobody wanted to be the first one out of the door.'] },
      } },
    { id: 'mender', map: 'drum', x: 11, y: 7, dir: 3, name: 'Restoration student', faction: 'college',
      look: { size: 'm', skin: '#c98d62', hair: '#2a1c24', top: '#e8e2d0', legs: '#e8e2d0', robe: true },
      talk: meet('mender', [
        { say: 'Restoration, second year. I can Mend you a step for five silver. It is the first thing they teach.', mark: ['college'], src: 'Mechanics/Stat Blocks.md#wizard' },
      ], { say: 'Five silver a step. You know the way.' }, [
        { label: 'Mend me. (5 silver)', then: [(S, api) => {
          if (S.health === 0) return [{ say: 'There is nothing to mend.' }];
          if (!api.pay(500)) return [{ say: 'Five silver. I have a tab to settle.' }];
          api.heal(1);
          return [{ who: '', say: 'One Health step comes off.' }];
        }] },
      ]),
      shrug: 'That is a different school.',
      about: {
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['We do bodies. Bumps and bruises downstairs, surgery upstairs.', 'If it is your karma, we practise none of it.'] },
        sky: { made: true, say: ['We had a queue. Sunburn, mostly. At midnight.'] },
        candy: { made: true, say: ['We see it. We are not supposed to ask which street.'] },
        geese: { made: true, say: ['Is it a peck or a bite? If it is a bite, wash it and then come in. If you can still count your fingers, take your time.'] },
      } },
    { id: 'regular', map: 'drum', x: 4, y: 6, dir: 2, name: 'Regular', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#8c8c96', top: '#4f6d7a', legs: '#3b2a1e' },
      talk: meet('regular', [
        { say: 'The Don runs things the old way and expects respect. Bill the Butcher is sweet as anything. I would not cross either.', learn: ['bill', 'don', 'families'], src: 'Player Materials/Player Primer.md#names-everyone-knows' },
        { say: 'You did not hear the word family from me.' },
      ], { say: 'You did not hear it from me.' }),
      shrug: 'I just drink here.',
      about: {
        families: { src: 'Player Materials/Player Primer.md#names-everyone-knows', say: ['Five of them. Everyone knows, and nobody says it where a City official can hear.', 'Are you a City official?'] },
        don: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['White suit. Keeps a cat. If he calls you a friend, go home and think about it.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['The whole district would riot for him. He would tell them not to, and send round a pie.'] },
        war: { made: true, say: ['It is going well. It must be. It has been going for years.'] },
        party: { made: true, say: ['Four of them, that table. One is very large. I moved my stool, and nobody had asked me to.'] },
      } },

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
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Is there a back room?', then: [
            { say: 'A what? Ha! No. Everything we sell is out here, where you can see it.', src: 'Lore/Places/The General Store.md' },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'We may have one out the back! That is an expression.',
      about: {
        maps: { made: true, say: ['Our best seller! It is complete and correct. It says so on the front.', 'Whatever is missing from it is not in stock.'] },
        store: { src: 'Lore/Places/The General Store.md', say: ['A bit of everything! Everything you can see, at any rate.'] },
        candy: { made: true, say: ['We do a boiled sweet. It is a sweet. It has been boiled. That is the end of what it does.'] },
        party: { made: true, say: ['Adventurers? I love adventurers. They buy rope and never come back for the change.'] },
        college: { made: true, say: ['Lovely customers. They pay in little pieces of paper and I have learned not to put them in a drawer together.'] },
      } },

    // --------------------------------------------------- the road
    { id: 'farmhand', map: 'road', x: 29, y: 9, dir: 1, name: 'Farmhand', faction: 'homesteaders',
      look: { size: 's', skin: '#e8b48a', hair: '#6b4423', top: '#c99a2e', legs: '#5a4630', hat: 'straw' },
      talk: meet('farmhand', [
        { say: 'One crop, every field, as far as you can walk. The City likes it that way.', src: 'Lore/Places/Squishnestashire.md' },
        { say: 'Hamlet is on past the squirrel tree. You will know the tree.', mark: ['hamlet', 'squirreltree'], src: 'Lore/Places/Hamlet.md' },
      ], { say: 'Same field.', made: true }),
      shrug: 'I have been in this field all day.',
      about: {
        squirreltree: { made: true, say: ['It is a tree. It has squirrels. People come out from the City to be told that.'] },
        hamlet: { src: 'Sessions/Session Zero.md', say: ['Follow the road. When it gets shiny, you are there.'], learn: ['mist'] },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['It goes over my field and does not stop. I wave. It is squash. Squash does not wave.'] },
        party: { src: 'Sessions/Session Eleven.md', say: ['Two horses, a wizard, and somebody the size of a barn. That way, toward the last farm.'], mark: ['lastfarm'] },
      } },

    // ---------------------------------------------------- Hamlet
    { id: 'elder', map: 'hamlet', x: 16, y: 8, dir: 0, name: 'Old woman', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#d9d9e0', top: '#6d597a', legs: '#6d597a', robe: true },
      talk: meet('elder', [
        { say: 'Hamlet. Fewer than a hundred of us. We were a township until they dissolved it, not twenty years back.', learn: ['township'], src: 'Lore/Places/Hamlet.md' },
        { say: 'Nobody polices us. About three deaths in three years, and all of them natural.' },
      ], { say: 'Still fewer than a hundred.' }),
      shrug: 'That will be a City thing.',
      about: {
        township: { src: 'Lore/Places/Hamlet.md', say: ['We had a seal, and a man to look after it. They wrote and asked for the seal back.', 'I have the box it came in.'] },
        hamlet: { src: 'Lore/Places/Hamlet.md', say: ['A store, a tavern, and each other. You can see all of it from here.'] },
        mist: { src: 'Sessions/Session Zero.md', say: ['It has been shiny a while. My knees have not been any worse.'] },
        party: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['They were here one evening. The sweeping took longer. You are the first one to come back and see about it.'] : ['They were here one evening. The sweeping took longer.']) },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['There is no stop here. There was going to be. That was when we were a township.'] },
        war: { made: true, say: ['They took names, and then a letter came to say they had enough. I kept that one too.'] },
      } },
    { id: 'mistfarmer', map: 'hamlet', x: 10, y: 10, dir: 3, name: 'Munchkin farmer', faction: 'homesteaders',
      look: { size: 's', skin: '#d9a273', hair: '#4a3626', top: '#b56576', legs: '#355070', hat: 'straw' },
      talk: meet('mistfarmer', [
        { say: 'The mist? It has been shiny a while now. Nobody knows why.', learn: ['mist'], src: 'Sessions/Session Zero.md' },
      ], { say: 'Still shiny.' }),
      shrug: 'I would have to ask the squash.',
      about: {
        mist: { made: true, say: ['It does not wet the leaves. That is not how mist goes.', 'The squash like it. I do not ask the squash.'] },
        redline: { src: 'Lore/Factions.md#the-five-families', say: ['I have cousins there. We do not agree on much. They think I am a farmer, and I think they are not.'] },
        township: { made: true, say: ['I would sign something. If there was something to sign.'] },
      } },
    { id: 'child', map: 'hamlet', x: 19, y: 9, dir: 2, name: 'Child', faction: 'homesteaders',
      look: { size: 's', skin: '#f1d2b0', hair: '#c99a2e', top: '#7fe0b0', legs: '#355070' },
      talk: meet('child', [
        { say: 'There was a man in the tavern that night in black armour. It ate the light.', learn: ['armour'], src: 'Sessions/Session Zero.md' },
      ], { say: 'I am not supposed to go in the tavern.', made: true }),
      shrug: 'I do not know. Do you know?',
      about: {
        armour: { src: 'Sessions/Session Zero.md', say: ['He had one arm. The other one was gone. He listened to the Munchkin talk and he left early.', 'I looked in at the window. He looked at the window.'] },
        floor: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['You FIXED it. There was a hole and you could see all the way down.', 'It was better before.'] : ['A squirrel bit a man in the FACE.', 'And then a mushroom came up as big as a tree. It was the best night.']) },
        party: { made: true, say: ['One of them is a GIANT. I had not seen one before. I am going to be one.'] },
        geese: { made: true, say: (S) => (S.quests.goose >= 5 ? ['Did you see the teeth? Did it see YOU?'] : ['You have to be very big, or very quiet. I am practising quiet.']) },
        mist: { made: true, say: ['You can write your name in it if you are quick.'] },
      } },

    // --------------------------------------------- Barley's tavern
    { id: 'barley', map: 'barley', x: 4, y: 2, dir: 0, name: 'Matthew Barley', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#6b4423', top: '#a9743f', legs: '#3b2a1e', apron: true },
      talk: [(S, api) => {
        const q = S.quests.floor || 0;
        const chat = { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q >= 4) return [{ say: 'The floor has still not recovered. That is a carpenter\'s flyer.' }, chat];
        if (q === 3) return [
          { say: 'They are gone? All of them? I will not ask how.' },
          { say: (S2) => `${api.coin(S2.flags.fee)}, as agreed.` },
          { do: (S2) => { api.earn(S2.flags.fee); api.setQuest('floor', 4); } },
          { do: () => api.shift('homesteaders', 1, 'Word gets round the Shire.') },
          { if: (S2) => !S2.quests.goose, then: [{ say: 'If you are still looking for work, go and see what is on the Board. Not here. Here is finished.' }] },
        ];
        if (q === 2) return [
          { say: 'They are through there, round the hole. Mind the hole.' },
          { if: (S2) => S2.health !== 1 && S2.health !== 2, then: [chat] },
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
      }],
      shrug: 'I have a hole in my floor. I have not been following the news.',
      about: {
        floor: { src: 'Sessions/Session Zero.md', say: ['There was smoke. Then there was the squirrel. Then the boards went up, there, and it kept coming.', 'I had only just varnished.'] },
        finnegan: { src: 'Sessions/Session Zero.md', say: ['He bounced off my ceiling. There is a mark.', 'They took him out in a moth cage with his arms and legs hanging out of it.'], learn: ['party'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Four of them. I would know them again. I would like them to know that.'] },
        armour: { src: 'Sessions/Session Zero.md', say: ['He listened to the Munchkin brag, and he left early.', 'I have thought about it since. He is the only one in the room that night who got it right.'] },
        township: { made: true, say: ['If we were a township there would be a fund for this sort of thing.'] },
        mist: { made: true, say: ['It stops at the door. I am grateful for that. Not much stops at the door.'] },
      } },

    // ---------------------------------------------- the last farm
    { id: 'lastfarmer', map: 'lastfarm', x: 16, y: 8, dir: 2, name: 'Farmer', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#8c8c96', top: '#6b7f3a', legs: '#4a3626', hat: 'straw' },
      talk: [(S, api) => {
        const q = S.quests.goose || 0;
        const bed = { if: (S2) => S2.health === 1 || S2.health === 2, then: [{ menu: [
          { label: 'Can I sleep in the barn?', leave: true, then: [{ do: () => api.rest() }, { who: '', say: 'A long rest in the straw. You wake mended.', made: true }] },
          { label: 'I will manage.', leave: true },
        ] }] };
        const chat = { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q >= 5) return [{ say: S.flags.gooseHome ? 'Quiet, isn\'t it. I keep looking at the hay.' : 'It has not come back. I still look up a lot.' }, bed, chat];
        if (q === 4) return S.flags.gooseHome ? [
          { say: 'It just got up and went? And there was an egg?' },
          { say: 'Well. I would have been in a state too.' },
          { say: 'One gold and two silver. I put the two silver in for the egg.' },
          { do: () => { api.earn(1200); api.setQuest('goose', 5); } },
          { do: () => api.shift('homesteaders', 1, 'It gets about that you did right by a goose.') },
        ] : [
          { say: 'I saw it go over. Low, and complaining.' },
          { say: 'One gold. That is what I said, and you did it.' },
          { do: () => { api.earn(1000); api.setQuest('goose', 5); } },
        ];
        if (q === 2 || q === 3) return [
          { say: q === 3 ? 'An egg. So that is what it thinks my hay is.' : 'It is still there. I have looked. I keep looking.' },
          { if: () => !api.has('squash'), then: [{ say: 'Take a sack of squash. If it will follow anything, it will follow that.' }, { do: () => api.give('squash') }, { who: '', say: 'You shoulder the sack of squash.' }] },
          bed, chat,
        ];
        return [
          { say: q === 1 ? 'You came about the goose. You will have noticed the goose.' : 'If you have come about the goose, good. If you have not, you have now.' },
          { say: 'A party went by with two horses, making for the lake. Next thing I know there is that on my hay.', learn: ['party', 'geese'], src: 'Sessions/Session Eleven.md' },
          { say: 'I have had geese off that lake before. They come at you. This one says good morning to the fence.', made: true },
          { say: 'It thinks the rick is its egg. I went to fork some hay and it was very upset.', made: true },
          { say: 'One gold if it is gone. The lake is a few hours on, up the road. If I were you I would look there first and see what they did to it.', mark: ['lake'] },
          { do: () => api.setQuest('goose', 2) },
        ];
      }],
      shrug: 'You are asking the wrong end of the road.',
      about: {
        geese: { src: 'NPC Sheets/Untitled Goose Friend.md', say: ['They nest by the water. Eleven foot, some of them. There are teeth in the beak. I do not know who they are for.', 'You can talk to one. You would not want to talk to two.'] },
        party: { src: 'Sessions/Session Eleven.md', say: ['Two horses and no wagon. There are feathers on the road past my gate, and some of them are longer than I am.', 'They did not come back this way, so either it went well or it did not.'], mark: ['lake'] },
        lake: { src: 'Sessions/Session Eleven.md', say: ['A few hours on. Pretty. Do not get between anything and the water.'] },
        sharp: { made: true, say: ['People go out that way. I could count on this hand the ones who came back past me, and I would have a finger over.'] },
        lastfarm: { made: true, say: ['There is not one after it. I have looked.'] },
        hamlet: { made: true, say: ['Too busy.'] },
      } },
  ];

  // Getting the goose home, however it was managed.
  const gooseHome = (how) => [
    { who: '', say: how },
    { do: (S, api) => { S.flags.gooseGone = true; return api.travel('lake', 18, 11, 3, 'A few hours, with a goose behind you.'); } },
    { if: (S) => S.flags.eggTaken, then: [{ who: '', say: 'You put the egg back in the nest. The goose watches you do it, first with one eye and then with the other.' }],
      else: [{ who: '', say: 'There is a nest at the edge of the water, and one egg in it. The goose stops.' }] },
    { do: (S, api) => { S.flags.eggTaken = false; S.flags.gooseHome = true; api.take('egg'); S.quests.goose = 4; } },
    { who: '', say: 'It sits down. It shuffles. It looks at you as if you had been the one making a fuss.', made: true },
  ];

  // ------------------------------------------------------- things you use
  const uses = {
    // the party's camp
    campfire: [
      { who: '', say: 'Somebody has built this fire to last. Somebody moves over, and there is room.', fx: 'crackle', made: true },
      { menu: [
        { label: 'Sleep here.', leave: true, then: [
          { do: (S, api) => { api.rest(); return api.travel('lake', 2, 12, 1, 'You sleep warm, and wake mended. In the morning you go back up the road, with the smoke still rising behind you.'); } },
        ] },
        { label: 'Just sit a while.', leave: true, then: [{ who: '', say: 'The fire crackles. The stars are very bright.', src: 'Sessions/Session Eleven.md' }] },
      ] },
    ],
    tents: [{ who: '', say: 'A tent. It is somebody else\'s tent.', made: true }],
    packs: [
      { who: '', say: 'Rope, salt, a great deal of goose, and a parachute.', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'The parachute has been sewn by two people. One of them has gone back over the other one\'s stitches.', src: 'Sessions/Session Eleven.md' },
    ],
    squirrels: [{ who: '', say: 'Five squirrels, asleep in a heap. One of them is bald.', src: 'Player Sheets/Lark Myca Roux.md' }],
    horse: [{ who: '', say: 'A horse. It keeps one ear on the goose.', fx: 'whicker', made: true }],
    horsescar: [
      { who: '', say: 'This one has a scar the length of its belly, and the scar is writing.', fx: 'whicker', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'It is alive, and it has opinions about being ridden.', src: 'Sessions/Session Eleven.md' },
    ],
    goosefriend: [{ who: '', say: 'Twelve feet of goose, more or less, with its head under its wing. The part of the bill you can see has teeth.', fx: 'goosesnore', src: 'NPC Sheets/Untitled Goose Friend.md' }],
    rick: [(S, api) => {
      if (S.flags.gooseGone) return [{ who: '', say: 'A hayrick with a dent in the top the size of a cart. It is still warm.' }];
      const q = S.quests.goose || 0;
      const see = { who: '', say: 'A goose the height of the farmhouse door and half as much again is sitting on the hay. Its pupils are different sizes.', fx: 'honk', src: 'NPC Sheets/Untitled Goose Friend.md' };
      if (q < 2) return [see, { who: '', say: 'There is a farmer over there who would like to talk about it.' }];
      return [see, { menu: [
        { label: 'Show it the egg. (Charisma)', if: () => api.has('egg'), leave: true, then: [
          { check: { stat: 'cha', dc: 5, label: 'Show it the egg', planned: true },
            pass: gooseHome('The goose looks at the egg. It looks at the hay. It gets down, with dignity, and follows the egg.'),
            fail: [{ who: '', say: 'The goose looks at the egg, and at the hay, and stays with the bigger one.' }] },
        ] },
        { label: 'Lay a trail of squash. (Intelligence)', if: () => api.has('squash'), leave: true, then: [
          // A beast has Intelligence d4: "a lure, trap or false trail works" (Stat Blocks, Beast).
          { check: { stat: 'int', dc: 5, label: 'Lead a goose with squash', planned: true },
            pass: [{ do: () => api.take('squash') }].concat(gooseHome('One squash every ten paces, west. The goose finds the first by luck and the rest by conviction.')),
            fail: [{ who: '', say: 'You leave the first one too close. The goose eats it without getting up.' }] },
        ] },
        { label: 'Talk it down. (Charisma)', leave: true, then: [
          // "They can be talked to and tamed one at a time" (Untitled Goose Friend).
          { sum: { stat: 'cha', target: 25, enemy: 'goose', label: 'Talk to the goose',
            lines: ['You tell the goose, kindly, that this is hay.', 'The goose is listening, or it is about to bite you. The face is the same.', 'You ask it where it lives. It looks west.', 'You say the word "egg". It stands up.'] },
            win: gooseHome('You start walking, still talking. After a while there are very large feet behind you.'),
            lose: [{ do: () => api.carriedOut('lastfarm', 15, 9, 1) }, { who: 'Farmer', say: 'I got you out by the belt. It let me. I think it was sorry.' }] },
        ] },
        { label: 'Drive it off. (Prowess)', leave: true, then: [
          { battle: 'goose',
            win: [
              { do: (S2) => { S2.flags.gooseGone = true; S2.flags.gooseDriven = true; S2.quests.goose = 4; } },
              { who: '', say: 'The goose takes off, badly, through the top of a hedge. It goes away west with one wing low.' },
            ],
            lose: [{ do: () => api.carriedOut('lastfarm', 15, 9, 1) }, { who: 'Farmer', say: 'I got you out by the belt. It has gone back to the hay. It is telling the hay about it.' }] },
        ] },
        { label: 'Leave it be.', leave: true },
      ] }];
    }],
    nest: [(S, api) => {
      if (S.flags.gooseHome) return [{ who: '', say: 'The goose is on the nest. It hisses at you, but only to be correct.', fx: 'honk' }];
      if (S.flags.eggTaken) return api.has('egg') ? [
        { who: '', say: 'The nest is empty. You have the egg.' },
        { menu: [
          { label: 'Put it back.', leave: true, then: [{ do: (S2) => { S2.flags.eggTaken = false; api.take('egg'); } }, { who: '', say: 'You put the egg back and heap down round it.' }] },
          { label: 'Keep it warm a while longer.', leave: true },
        ] },
      ] : [{ who: '', say: 'A nest, empty.' }];
      return [
        { who: '', say: 'A nest of branches, wide enough to park a cart in. Giant geese nest by water.', src: 'NPC Sheets/Untitled Goose Friend.md' },
        { who: '', say: S.flags.gooseDriven ? 'One egg. There are fresh prints round it. Something came back, and did not sit down.' : 'One egg, the size of a bucket. It is not quite cold. Nobody is sitting on it.', made: true },
        { do: () => api.reach('goose', 3) },
        { menu: [
          { label: 'Take the egg, and keep it warm.', if: (S2) => !S2.flags.gooseDriven, leave: true, then: [
            { do: (S2) => { S2.flags.eggTaken = true; api.give('egg'); } },
            { who: '', say: 'You button your coat round it. You look ridiculous, and it is worth it.' },
          ] },
          { label: 'Heap down round it.', if: (S2) => !!S2.flags.gooseDriven, leave: true, then: [{ who: '', say: 'You do what you can. You are not a goose.' }] },
          { label: 'Leave it.', leave: true },
        ] },
      ];
    }],
    carcass: [
      { who: '', say: 'A dead goose, or what is left of one. It has been butchered for the meat, and tidily.', src: 'Sessions/Session Eleven.md' },
      { look: { id: 'carcass', label: 'Look over the dead', src: 'Sessions/Session Eleven.md', none: 'Feathers. A great many feathers.',
        tiers: [
          [5, 'Two of them have bread packed down their throats. Not eaten. Packed.'],
          [10, 'One has no head. There is shot in the reeds behind where it stood.'],
          [15, 'Every skull has been opened with care, and one small thing taken out of each. Somebody knew just where to cut.'],
        ] } },
    ],
    heaps: [
      { who: '', say: 'Three heaps of leaves in a clearing, each as long as a cart. Two are flat. One goes up and down.', src: 'Sessions/Session Eleven.md' },
      { look: { id: 'heaps', label: 'Look over the clearing', none: 'Leaves. You leave the one that is breathing alone.',
        tiers: [
          [5, 'Something very large lay down under each of these, or was laid. Somebody covered them up. It looks almost kind.'],
          [10, 'The air here smells sweet and wrong. Whatever slept here was gassed, and not to kill it.'],
          [15, 'Two trails lead out. One goes west beside a person\'s footprints, keeping pace with them. The other goes round in circles, and then east, toward the last farm.'],
        ] } },
      { if: (S) => !S.flags.heapsSeen, then: [{ who: '', say: 'The third one is still asleep. That is a job for another day, and possibly for someone else.' }, { do: (S) => { S.flags.heapsSeen = true; } }] },
      { who: '', say: 'On the road there are hoof prints. Two horses, going on west.', mark: ['camp'], src: 'Sessions/Session Eleven.md' },
    ],
    darkturf: [
      { who: '', say: 'A patch of dark turf the size of a table. Something was cut open here.', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'Hoofprints lead away from it. Whatever it was, somebody mended it, and it got up and walked.' },
    ],
    board: [{ open: 'board' }],
    chronicle: [
      { who: '', say: 'A fat ledger on a stand. Somebody has been writing down what four strangers got up to.', learn: ['party'] },
      { open: 'codex:sessions' },
    ],
    finnegan_table: [
      { who: '', say: 'A card on the table: RESERVED. F. BRAMBLEBUSH, CONTRACTS. It has gathered dust.', learn: ['finnegan'], src: 'Lore/Places/The Tavern.md' },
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
        { do: () => api.carriedOut('barley', 7, 7, 3) },
        { who: 'Matthew Barley', say: 'I dragged you out by the boots. Sit a while. They will keep.' },
      ];
      return [
        { who: '', say: 'The toadstools turn, very slightly, to look at you.', fx: 'puff' },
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
    { id: 'floor', quest: 'floor', mark: ['hamlet'], learn: ['floor'], title: 'FLOOR', from: 'M. Barley, the tavern, Hamlet',
      body: 'Help wanted. Something is growing in my taproom and I do not mean the big one. Fair pay. No wizards.',
      tag: 'New for the game', note: 'Grown from one line in the vault: "the tavern floor has not recovered."' },
    { id: 'goose', quest: 'goose', mark: ['lastfarm', 'hamlet'], learn: ['geese'], title: 'GOOSE', from: 'The last farm, on past Hamlet',
      body: 'There is a goose on my hay. It is not a usual goose. Fair pay to whoever takes it away. Do not wear white.',
      tag: 'New for the game', note: 'Grown from Session Eleven: three geese were laid under leaves in a clearing, and one of them went on with the party.' },
    { id: 'maps', title: 'MAPS', from: 'The General Store, on this square',
      body: 'The Shire and the City, both sides of one sheet, by the College\'s own mapmakers. Complete and correct. Fifty copper.',
      tag: 'New for the game', note: 'Canon has it that official maps do not trouble with the Red Line. The shop, the price and the boast are made up.' },
    { id: 'road', title: 'NOTICE', from: 'By order of the City',
      body: 'The road between the College and the Castle is closed until further notice. So is one bridge.',
      tag: 'From the table, Session Six', note: 'Somebody blew the road and dropped a bridge over the Brightwater.' },
    { id: 'pin', title: 'YOUR FLYER HERE', from: 'The custom',
      body: 'Anyone can pin a flyer. You do not need an introduction. Take one and the job is yours.',
      tag: 'How the game grows', note: 'New jobs arrive as flyers. This one is waiting for the next.' },
  ];

  const shops = { general: { name: 'The General Store', stock: ['map', 'lantern', 'sunglasses'], faction: 'merchants', haggle: 'lantern', haggleDC: 9 } };

  const quests = {
    floor: { name: 'The floor has not recovered', stages: [
      '',
      'Matthew Barley of Hamlet wants help with his taproom floor. Hamlet is a long day\'s walk north-west.',
      'Clear the toadstools round the hole in the Hamlet tavern. Fight them or talk them down.',
      'The toadstools are gone. Tell Matthew Barley.',
      'Done. Paid, and the Shire thinks better of you.',
    ] },
    goose: { name: 'A goose on the hay', stages: [
      '',
      'A farmer at the last farm wants a goose taken away. Take the road on past Hamlet.',
      'A giant goose thinks a hayrick is its egg. Find out what happened at the lake, or deal with it as it is.',
      'Its real egg is in a nest at the lake, going cold. Get the goose home.',
      'The hayrick is free. Tell the farmer.',
      'Done. Paid.',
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
      'The toadstool swarm, its dice, and its drop at three clicks. The goose\'s dice are the Beast block, the brute.',
      'Information tiers when you look something over: 5, 10 and 15, on Instinct or Intelligence.',
      'Giant geese: how big they are, that they nest by water, and that they can be talked to. What you find at the lake is what Session Eleven left there.',
      'Roll Till You Sum, for wearing something down.',
      'The Moon dice, rolled once a night.',
      'Every place, and every public event an NPC mentions.',
      'Where things are on the map, and how far apart, from the Cartographer. The vault fixes the bearings and the days; the metres are the Cartographer\'s.',
      'That official maps leave the Red Line out, and that there is bad lute music in the mist over Hamlet.',
    ],
    made: [
      'The floor job, its fee, and how the toadstools came up.',
      'That the toadstools can be talked down.',
      'The goose job: that one of the two geese left asleep woke up and wandered down to the last farm, the egg, the last farm and its farmer.',
      'The ideas you can try in a fight, one for each stat, with their DCs and what they do.',
      'The layout of the square, the road and Hamlet.',
      'What people answer when you ask them about something, where the line has no vault page of its own.',
      'The official map, its price, and that what people tell you goes on it a little wrong.',
      'The exact spot of the last farm.',
      'Where exactly the party\'s camp is, how it is laid out, and what the party do with their hands while you talk to them. What they say is quoted from the logs.',
      'Every tune and every sound.',
      'That any Drau hears the lute. The vault has only one who did.',
      'The walking stick, the lantern, and every price except an ale being copper.',
      'All NPC wording. The facts under it are the table\'s; the voices are drafts.',
    ],
    open: [
      'Leaving a zone in melee needs "a successful Prowess check". Against what? The slice rolls it against the enemy\'s Prowess.',
      'Major Damage is reduced mobility or disadvantage in one stat, GM\'s call. The slice always picks reduced mobility, at DC 5 to cross a zone, and DC 8 at Critical.',
      'Night Vision gives no DC for its Constitution roll, so the slice does not apply it.',
      'Is haggling a Planned Action? The slice says yes, so tokens can be spent on it.',
      'The Moon is shown but does not touch any roll yet. She is rolled once for each night in the game.',
      'Walking is 3.5 kilometres an hour, by daylight. A night under a hedge mends nothing.',
      'May you spend your own tokens on your own roll in a fight? The Mechanics page only bars spending them on someone else\'s. The Play Card reads as if nobody may. The slice says no, and they pile up.',
      'Throwing something rolls Prowess or Intelligence, whichever is better. The rules leave that choice to the GM.',
      'Tripping gives no DC. A gassed goose rolls Wisdom against 4 each turn or wastes it.',
      'Toadstools take their whole turn to cross a zone. Everything else moves and acts.',
      'A beast off its own ground gives up at three clicks.',
      'The slice stops at Incapacitated. Nobody dies.',
    ],
  };

  npcs.push(...party);

  return { asOf, vaultUrl, races, abilities, factions, items, enemies, start, legend, maps, places, blanks, topics, npcs, uses, flyers, shops, quests, rumours, notes };
})();
