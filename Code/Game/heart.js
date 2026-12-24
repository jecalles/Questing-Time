/*
 * The Heart: everything the game says and shows below Osric's rope. It adds
 * itself to the world pack, so it has to be loaded straight after world.js.
 *
 * This is where Bob and Iter came from, and where the campaign before this one
 * was set. It isn't in the vault, so there's a third kind of source here:
 *   heart: 'chapter 7'   the chapter of The Drowning Heart that says so.
 *   heart: 'the table'   it's in the recordings, and not in the book.
 *   made: true           made up for the game, as everywhere else.
 *
 * It is a few weeks after the last page. Medulla, Pamplemouse and Ynneth belong
 * to their players. They say only what the book says they said, marked
 * `drowned: true`, and tools/check-heart.mjs can look every one of those up.
 */
window.QT_HEART = (() => {
  const W = window.QT_WORLD, { meet, same, asks } = W.kit;

  // ---------------------------------------------------------------- tiles
  // A cell here is a ground with something on it, both by name. Each pair that is used gets a letter of its own in the legend.
  const ROCKS = ['heartrock', 'heartface', 'mooncap', 'moonwall', 'coralrock', 'coralface', 'stepface', 'abyss', 'brine'];
  const day = (S) => Math.floor(S.clock / 24), done = (S, id) => S.quests[id] === W.quests[id].stages.length - 1;
  const big = { solid: true, big: true };   // part of something too large to be in the way by accident
  const things = {
    big, part: { solid: true },
    // the ones you can walk on or under
    foot: { o: 'footmarks', flat: true }, shards: { o: 'shardlitter', flat: true }, crabs: { o: 'crabglow', flat: true }, ropewalk: { o: 'ropewalk', flat: true, solid: false }, mat: { o: 'schoolmat', flat: true },
    names: { o: 'namesfloor', flat: true, alt: [{ when: (S) => S.quests.gripnames >= 3, o: 'namesgold', flat: true }] }, lights: { o: 'farlights', flat: true, solid: true },
    aqueduct: { o: 'aqueduct' }, aqueductend: { o: 'aqueductend' }, gatehouse: { o: 'gatehouse' }, drumdoor: { o: 'brokendrum' }, templedoor: { o: 'templefront' }, 
    // what goes on a wall
    moonwindow: { o: 'moonwindow', solid: true }, 
    // the ones with something to say
    sign: { o: 'heartsign', solid: true, use: 'sign' }, milestone: { o: 'milestone', solid: true, use: 'sign' }, survey: { o: 'surveytable', solid: true, use: 'h_survey' }, cairn: { o: 'cairn', solid: true, use: 'h_cairn' },
    footlook: { o: 'footmarks', solid: false, flat: true },
    heap: { o: 'drownedheap', solid: true, use: 'h_heap' }, sorted: { o: 'sortedheap', solid: true, use: 'h_sorted' }, fountain: { o: 'wetfountain', solid: true, use: 'h_fountain' }, drumsign: { o: 'drumsign', solid: true, use: 'h_drumsign' },
    bell: { o: 'hangbell', solid: true, use: 'h_bell', alt: [{ when: (S) => S.quests.lastorders >= 2, o: 'hangbellgone', solid: true, use: 'h_bell' }] }, wave: { o: 'swell', solid: true, use: 'h_wave', alt: [{ flag: 'waveEnd', solid: false }] },
    casks: { o: 'caskrow', solid: true, use: 'h_casks' }, brandy: { o: 'brandycrate', solid: true, use: 'h_brandy' },
    stakegap: { o: 'stakegap' }, easel: { o: 'easelsky', solid: true, use: 'h_easel' }, stove: { o: 'stovepot', solid: true, use: 'h_stove' }, butt: { o: 'waterbutt', solid: true, use: 'h_butt' }, poster: { o: 'heartsign', solid: true, use: 'h_poster' },
    spoons: { o: 'spoonstall', solid: true, use: 'h_spoons' }, spoonsuse: { solid: true, use: 'h_spoons' }, sack: { o: 'mailsack', solid: true, use: 'h_sack' }, shrine: { o: 'dustshrine', solid: true, use: 'h_shrine' }, rubble: { o: 'towerfall', solid: true, big: true, use: 'h_tower' }, rubbleuse: { solid: true, big: true, use: 'h_tower' },
    moths: { o: 'mothtent', solid: true, big: true, use: 'h_moths', alt: [{ when: (S) => S.quests.moths >= 3 && S.flags.mothEnd !== 'robert', o: 'tentempty', solid: true, big: true, use: 'h_moths' }] }, mothsuse: { solid: true, big: true, use: 'h_moths' }, sermon: { o: 'sermonwall', solid: true, big: true },
    globe: { o: 'moonglobe', solid: true, use: 'h_globe' }, basin: { o: 'wetfountain', solid: true, use: 'h_basin' }, desk: { o: 'templedesk', solid: true, use: 'h_desk' }, altar: { o: 'moonaltar', solid: true, big: true, use: 'h_altar' }, seventh: { o: 'sevenbare', solid: true, big: true, use: 'h_seventh', alt: [{ when: (S) => S.quests.sixstones >= 3, o: 'sevenlit', solid: true, big: true, use: 'h_seventh' }] }, seventhuse: { solid: true, big: true, use: 'h_seventh' },
    ward: { o: 'wardfield', solid: true, big: true, use: 'h_ward', alt: [{ when: (S) => S.quests.sixstones >= 2, solid: false }] }, ash: { o: 'footmarks', flat: true }, pillar: { o: 'moonpillar', solid: true }, stump: { o: 'moonstump', solid: true }, cracked: { o: 'moonpillar', solid: true, use: 'h_pillar' },
    emporium: { o: 'emporium', solid: true, big: true, use: 'h_emporium' }, emporiumuse: { solid: true, big: true, use: 'h_emporium' }, needle: { o: 'needlesign', solid: true, use: 'h_guild' }, block: { o: 'butcherblock', solid: true, use: 'h_block' }, goat: { o: 'baldgoat', solid: true, use: 'h_goat' }, screws: { o: 'screwbox', solid: true, use: 'h_screws' },
    bar: { o: 'plankbar', solid: true, big: true, use: 'h_bar', alt: [{ when: (S) => S.quests.hollowbar >= 3, o: 'goodbar', solid: true, big: true, use: 'h_bar' }] }, baruse: { solid: true, big: true, use: 'h_bar' }, oldbar: { o: 'burntshell', solid: true, big: true, use: 'h_oldbar' },
    knot: { o: 'ropeknot', solid: true, use: 'h_knot' }, cart: { o: 'deadcart', solid: true, big: true, use: 'h_cart' }, cartuse: { solid: true, big: true, use: 'h_cart' },
    outsign: { o: 'outpostsign', solid: true, use: 'h_outsign' }, engine: { o: 'generator', solid: true, big: true, use: 'h_engine', alt: [{ when: (S) => S.flags.engineEnd && S.flags.engineEnd !== 'left', o: 'generatoroff', solid: true, big: true, use: 'h_engine' }] }, engineuse: { solid: true, big: true, use: 'h_engine' }, smelter: { o: 'smelter', solid: true, big: true, use: 'h_smelter' }, crucible: { o: 'crucible', solid: true, use: 'h_crucible' }, drill: { o: 'drillrig', solid: true, big: true }, barrels: { o: 'spirebarrels', solid: true, big: true, use: 'h_barrels' }, warehouse: { o: 'warehouse', solid: true, big: true, use: 'h_warehouse' }, warehouseuse: { solid: true, big: true, use: 'h_warehouse' }, crepes: { o: 'crepeshut', solid: true, big: true, use: 'h_crepes', alt: [{ when: (S) => S.quests.engine >= 3, o: 'crepestall', solid: true, big: true, use: 'h_crepes' }] }, crepesuse: { solid: true, big: true, use: 'h_crepes' }, fence: { o: 'redfence', solid: true, big: true },
    urns: { o: 'urnsbroken', solid: true, use: 'h_urns', alt: [{ when: (S) => S.quests.gripnames >= 3, o: 'urnrow', solid: true, use: 'h_urns' }] }, pot: { o: 'tippedpot', solid: true, use: 'h_pot' }, singer: { o: 'crystalsing', solid: true, use: 'h_singer' }, station: { o: 'gripsign', solid: true, big: true, use: 'sign' }, still: { o: 'stillbench', solid: true, use: 'h_still' }, smoke: { o: 'purplesmoke' }, heapgrip: { o: 'griptower', solid: true, big: true, use: 'h_griptower' }, heapgripuse: { solid: true, big: true, use: 'h_griptower' },
    ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => ['tuned' + i, { o: 'tuned' + i, solid: true, use: 'h_tuned' + i }])), ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => ['stone' + i, { o: 'runeunlit', solid: true, use: 'h_stone' + i, alt: [{ when: (S) => S.flags['stone:' + i], o: 'runelit', solid: true, use: 'h_stone' + i }] }])),
    chest: { o: 'rubychest', solid: true, use: 'h_chest' }, throne: { o: 'coralthrone', solid: true, big: true, use: 'h_throne' }, throneuse: { solid: true, big: true, use: 'h_throne' }, bleachers: { o: 'bleachers', solid: true, big: true, use: 'h_bleachers' }, bleachersuse: { solid: true, big: true, use: 'h_bleachers' },
    coraldoor: { o: 'coraldoor', solid: true, use: 'h_coraldoor', alt: [{ flag: 'libraryOpen', o: 'coralopen' }] }, lotus: { o: 'lotus', solid: true, use: 'h_lotus' }, shelf: { o: 'coralshelf', solid: true, use: 'h_shelf' }, readdesk: { o: 'readingdesk', solid: true, use: 'h_readdesk' }, drying: { o: 'dryingbooks', solid: true, use: 'h_drying' }, ledge: { o: 'ferrypost', solid: true, use: 'h_ledge' },
  };
  // Everything else only stands there.
  for (const k of ['tealtorch', 'moonlamp', 'reedlamp', 'shellamp', 'bedrollheart', 'brokendrum', 'burntshell', 'stakes', 'tentteal', 'tentred', 'tentgrey', 'moonhouse', 'moonhouse2', 'stallbare', 'hollowshack', 'deadlamp', 'rustshack', 'orepile', 'crystalheap', 'crystaltall', 'griptent', 'coraltree', 'coraltree2', 'seafan', 'kelp', 'sagebench', 'candles', 'campfire', 'barrel', 'crate', 'templefront']) things[k] = { o: k, solid: true, ...(/^(brokendrum|burntshell|stakes|tent|moonhouse|hollowshack|rustshack|griptent|templefront)/.test(k) ? { big: true } : {}) };

  let next = 0xe000; const letters = new Map();
  function letter(g, t) {
    const key = `${g}|${t || ''}`;
    if (!letters.has(key)) {
      const T = t ? things[t] : {}; if (!T) throw new Error(`nothing is called ${t}`);
      const ch = String.fromCharCode(next++), rock = ROCKS.includes(g); letters.set(key, ch);
      W.legend[ch] = { g, ...(rock && T.solid === undefined && !T.o ? { solid: true } : {}), ...T, ...(T.alt ? { alt: T.alt.map((a) => ({ g, ...a })) } : {}) };
    }
    return letters.get(key);
  }
  /** Draws a map in names. `put` and `many` stand things on the ground that is there; `big` stands one in the middle of the room that it takes up. */
  function plot(w, h, ground) {
    const cells = Array.from({ length: h }, () => Array.from({ length: w }, () => ({ g: ground, t: '' }))), at = (x, y) => (cells[y] || [])[x];
    const api = {
      fill(x, y, ww, hh, g) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (at(i, j)) Object.assign(at(i, j), { g, t: '' }); return api; },
      /** A cave rather than a room: a rectangle with its corners worn off, and an edge that wanders. */
      cave(x, y, ww, hh, g) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) { const a = Math.min(i - x, x + ww - 1 - i), b = Math.min(j - y, y + hh - 1 - j), n = ((i * 7 + j * 13 + (i ^ j)) % 5) - 2; if (at(i, j) && (a > 1 || b > 1) && !(a === 0 && n > 0) && !(b === 0 && n < 0)) Object.assign(at(i, j), { g, t: '' }); } return api; },
      put(x, y, t) { if (at(x, y)) at(x, y).t = t; return api; },
      many(t, pts) { for (const [x, y] of pts) api.put(x, y, t); return api; },
      big(x, y, t, side = 1, up = 1, use = 'big') { for (let j = y - up; j <= y; j++) for (let i = x - side; i <= x + side; i++) api.put(i, j, j === y ? use : 'big'); return api.put(x, y, t); },
      faces(rock, face) { for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) if (at(x, y).g === rock && ![rock, face, 'abyss', 'void'].includes(at(x, y + 1).g)) at(x, y).g = face; return api; },
      done() { return cells.map((r) => r.map((c) => letter(c.g, c.t)).join('')); },
    };
    return api;
  }
  const row = (cells, to) => Object.fromEntries(cells.map(([x, y]) => [`${x},${y}`, to]));

  // ----------------------------------------------------------------- maps
  const maps = W.maps;
  maps.tunnels.enter = maps.tunnels.enter || [];
  maps.waydown = {
    name: 'The long way down', sub: 'A ledge, about halfway', place: ['waydown'], roam: true, music: null, amb: 'waydown', air: 'way', echo: 0.35, weather: false,
    rows: plot(30, 20, 'heartrock').cave(3, 5, 23, 7, 'heartfloor').fill(14, 0, 2, 6, 'heartfloor').fill(0, 8, 5, 2, 'heartfloor').fill(3, 12, 24, 6, 'abyss')
      .many('lights', [[8, 14], [19, 15], [13, 16]]).many('foot', [[3, 9], [6, 9], [9, 8], [11, 7], [13, 5], [14, 3], [14, 1]])
      .put(20, 7, 'survey').put(23, 9, 'bedrollheart').put(7, 6, 'cairn').put(17, 6, 'milestone').many('tealtorch', [[5, 6], [12, 6], [24, 7]]).many('reedlamp', [[18, 10]])
      .faces('heartrock', 'heartface').done(),
    warps: { ...row([[14, 0], [15, 0]], { to: 'tunnels', x: 45, y: 11, dir: 3, travel: 'You climb for most of a day. It gets colder, and then it gets ordinary.' }), ...row([[0, 8], [0, 9]], { to: 'divesse', x: 37, y: 13, dir: 2, travel: 'The path goes down the inside of a cliff. You keep one hand on the wall, and the wall is warm.' }) },
    signs: { '17,6': { say: 'It\'s a milestone. It says "SPIRE 26 UP. THE HEART, A LONG WAY DOWN." Somebody has scratched out the number and written "IT DEPENDS."', learn: ['heart'] } },
  };
  maps.divesse = {
    name: 'Divesse', sub: 'It was a haven, until it drowned', place: ['divesse'], roam: true, music: null, amb: 'divesse', air: 'ember', echo: 0.2, weather: false,
    rows: plot(40, 28, 'heartrock').cave(2, 5, 36, 18, 'heartfloor').fill(34, 13, 6, 2, 'heartfloor').fill(18, 20, 2, 8, 'heartfloor').fill(12, 11, 16, 8, 'viaduct').fill(18, 18, 2, 6, 'viaduct')
      .cave(25, 18, 6, 4, 'puddle').cave(4, 17, 6, 4, 'puddle').cave(29, 6, 5, 3, 'puddle')
      .many('aqueduct', [[6, 9], [9, 9], [12, 9], [15, 9]]).put(18, 9, 'aqueductend').many('big', [[5, 9], [8, 9], [11, 9], [14, 9], [17, 9]])
      .big(9, 15, 'drumdoor', 2, 2).put(13, 15, 'drumsign').big(30, 13, 'burntshell', 1, 2).big(32, 21, 'burntshell', 1, 2).big(24, 8, 'burntshell', 1, 1)
      .put(20, 14, 'fountain').put(24, 14, 'sorted').put(26, 14, 'sorted').many('heap', [[15, 20], [5, 13], [34, 10]]).many('tealtorch', [[14, 12], [25, 12], [16, 18], [22, 18], [35, 16]]).many('campfire', [[23, 17]])
      .faces('heartrock', 'heartface').done(),
    warps: { '9,15': { to: 'drumcellar', x: 8, y: 9, dir: 3 }, ...row([[39, 13], [39, 14]], { to: 'waydown', x: 2, y: 8, dir: 1, travel: 'You climb back up the cliff path. It was shorter on the way down.' }), ...row([[18, 27], [19, 27]], { to: 'blacksands', x: 9, y: 25, dir: 3, travel: 'You go down the drain that the flood went down. It takes hours, and it smells of the sea.' }) },
    signs: {},
  };
  maps.drumcellar = {
    name: 'The Broken Drum', sub: 'The cellar. There isn\'t an upstairs', place: ['divesse'], music: null, amb: 'drumcellar', air: 'brine', echo: 0.3, weather: false,
    rows: plot(18, 12, 'heartrock').fill(2, 3, 14, 7, 'heartfloor').fill(8, 9, 2, 3, 'heartfloor').cave(5, 4, 8, 4, 'puddle')
      .put(9, 5, 'wave').put(13, 4, 'bell').put(3, 4, 'casks').put(3, 7, 'brandy').put(14, 8, 'barrel').put(6, 9, 'reedlamp').put(11, 9, 'crate').faces('heartrock', 'heartface').done(),
    warps: row([[8, 11], [9, 11]], { to: 'divesse', x: 9, y: 16, dir: 0 }), signs: {},
  };
  maps.blacksands = {
    name: 'The black sands', sub: 'Outside the gate, where everybody ended up', place: ['blacksands'], roam: true, music: 'moonbeneath', amb: 'sands', air: 'moon', echo: 0.12, weather: false,
    rows: plot(42, 28, 'heartrock').cave(2, 7, 38, 19, 'blacksand').fill(3, 7, 36, 3, 'blacksand').fill(0, 15, 5, 3, 'blacksand').fill(8, 22, 3, 6, 'blacksand').fill(4, 0, 35, 6, 'mooncap').fill(19, 0, 3, 8, 'moonpave').fill(33, 0, 2, 8, 'mud').fill(19, 8, 3, 5, 'moonpave')
      .faces('mooncap', 'moonwall').faces('heartrock', 'heartface')
      .many('stakes', [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 35, 36, 37, 38].map((x) => [x, 6])).put(20, 6, 'gatehouse').many('big', [[18, 6], [22, 6]]).put(33, 6, 'stakegap')
      .many('aqueduct', [[5, 13], [8, 13]]).many('big', [[4, 13], [7, 13]])
      .big(12, 11, 'tentgrey', 1, 1).big(7, 20, 'tentteal', 1, 1).big(14, 21, 'tentred', 1, 1).big(27, 21, 'tentteal', 1, 1).big(35, 18, 'tentgrey', 1, 1).big(32, 23, 'tentred', 1, 1)
      .put(17, 17, 'campfire').put(24, 17, 'stove').put(20, 21, 'butt').put(16, 9, 'poster').put(31, 12, 'easel').many('mat', [[30, 15], [33, 15]]).many('moonlamp', [[18, 11], [22, 11], [36, 12], [12, 16], [28, 17]]).many('crate', [[25, 18], [15, 16]]).put(22, 8, 'sign')
      .done(),
    warps: { ...row([[19, 0], [20, 0], [21, 0]], { to: 'moonstreet', x: 18, y: 31, dir: 3 }), ...row([[33, 0], [34, 0]], { to: 'brownhollow', x: 9, y: 23, dir: 3 }), ...row([[8, 27], [9, 27], [10, 27]], { to: 'divesse', x: 18, y: 25, dir: 3, travel: 'You climb up the drain to Divesse. There are handholds. Somebody was in a hurry when they made them.' }), ...row([[0, 15], [0, 16], [0, 17]], { to: 'pulseline', x: 41, y: 7, dir: 2, travel: 'You walk into the old railway tunnel. The moonlight stops at the door.' }) },
    signs: { '22,8': { say: 'It says "THE TEMPLE OF THE MOON BENEATH. ALL WELCOME." The word ALL is new, and there\'s a board nailed over what it used to say.', mark: ['moonbeneath'], made: true } },
  };
  maps.moonstreet = {
    name: 'Moon Street', sub: 'The Temple of the Moon Beneath', place: ['moonbeneath'], roam: true, music: 'moonbeneath', amb: 'moontown', air: 'moon', echo: 0.12, weather: false,
    rows: plot(38, 34, 'mooncap').fill(8, 9, 23, 22, 'moonpave').fill(16, 28, 6, 6, 'moonpave').fill(30, 21, 8, 3, 'moonpave').fill(34, 21, 4, 3, 'mud').fill(9, 4, 19, 5, 'blacksand')
      .faces('mooncap', 'moonwall')
      .big(18, 9, 'templedoor', 3, 4).big(27, 11, 'rubble', 2, 2, 'rubbleuse').put(12, 11, 'shrine')
      .big(10, 17, 'moonhouse', 1, 2).big(10, 25, 'moonhouse2', 1, 2).big(28, 29, 'moonhouse', 1, 1).big(27, 18, 'moths', 1, 1, 'mothsuse')
      .big(26, 23, 'sermon', 1, 0).put(14, 22, 'spoons').many('spoonsuse', [[13, 22], [15, 22]]).put(23, 28, 'sack').put(13, 28, 'stallbare').many('part', [[12, 28], [14, 28]])
      .many('moonlamp', [[15, 13], [21, 13], [15, 18], [21, 18], [15, 25], [21, 25]]).many('sagebench', [[13, 19]])
      .done(),
    warps: { '18,9': { to: 'moontemple', x: 18, y: 23, dir: 3 }, ...row([[16, 33], [17, 33], [18, 33], [19, 33], [20, 33], [21, 33]], { to: 'blacksands', x: 20, y: 2, dir: 0 }), ...row([[37, 21], [37, 22], [37, 23]], { to: 'brownhollow', x: 2, y: 12, dir: 1 }) },
    signs: {},
  };
  maps.moontemple = {
    name: 'The Temple of the Moon Beneath', sub: 'Inside. Mind the glass', place: ['moonbeneath'], music: 'moonbeneath', amb: 'moontemple', air: 'temple', echo: 0.4, weather: false,
    rows: plot(34, 26, 'mooncap').fill(9, 3, 18, 20, 'moonfloor').fill(17, 22, 3, 4, 'moonfloor').fill(2, 14, 6, 6, 'shallows').fill(7, 16, 3, 2, 'moonfloor').fill(28, 14, 4, 6, 'moonfloor').fill(26, 16, 3, 2, 'moonfloor')
      .faces('mooncap', 'moonwall').many('moonwindow', [[11, 2], [14, 2], [22, 2], [25, 2]])
      .put(4, 15, 'basin').put(29, 15, 'desk').put(31, 18, 'candles')
      .many('ward', Array.from({ length: 18 }, (_, i) => [9 + i, 9])).big(18, 5, 'seventh', 1, 1, 'seventhuse').put(12, 6, 'altar').many('big', [[11, 6], [13, 6]])
      .put(10, 12, 'stone1').put(10, 15, 'stone2').put(10, 20, 'stone3').put(25, 12, 'stone4').put(25, 15, 'stone5').put(25, 20, 'stone6')
      .many('pillar', [[14, 12], [22, 12]]).many('stump', [[14, 16]]).put(22, 16, 'cracked').many('ash', [[21, 18], [20, 21]]).put(13, 20, 'globe').many('candles', [[16, 12], [20, 12]])
      .done(),
    warps: row([[17, 25], [18, 25], [19, 25]], { to: 'moonstreet', x: 18, y: 11, dir: 0 }), signs: {},
  };
  maps.brownhollow = {
    name: 'Brown Hollow', sub: 'You can see why', place: ['brownhollow'], roam: true, music: 'hollow', amb: 'hollow', air: 'mud', echo: 0.08, weather: false,
    rows: plot(38, 28, 'heartrock').cave(2, 5, 34, 19, 'mud').fill(0, 11, 5, 3, 'mud').fill(8, 21, 2, 7, 'mud').fill(2, 12, 33, 1, 'duckboard').fill(9, 13, 1, 11, 'duckboard').fill(23, 13, 1, 6, 'duckboard')
      .faces('heartrock', 'heartface')
      .big(28, 10, 'emporium', 2, 3, 'emporiumuse').big(9, 9, 'hollowshack', 1, 2).big(17, 9, 'hollowshack', 1, 2).big(14, 19, 'hollowshack', 1, 2).big(33, 19, 'hollowshack', 1, 1).put(12, 10, 'needle').put(5, 9, 'block')
      .big(27, 16, 'oldbar', 1, 1).big(24, 21, 'bar', 1, 0, 'baruse').many('barrel', [[27, 21], [28, 20]]).many('goat', [[18, 15], [20, 17], [6, 19], [31, 14]]).put(5, 15, 'screws').many('reedlamp', [[6, 11], [14, 11], [21, 11], [22, 19], [11, 20]]).put(19, 21, 'sagebench')
      .done(),
    warps: { ...row([[0, 11], [0, 12], [0, 13]], { to: 'moonstreet', x: 35, y: 22, dir: 2 }), ...row([[8, 27], [9, 27]], { to: 'blacksands', x: 33, y: 2, dir: 0 }) }, signs: {},
  };
  maps.pulseline = {
    name: 'The Pulse Line', sub: 'No service', place: ['pulse'], roam: true, music: null, amb: 'pulse', air: 'dark', echo: 0.4, weather: false,
    rows: plot(44, 18, 'abyss').fill(0, 0, 44, 4, 'heartrock').fill(0, 5, 44, 5, 'viaduct').fill(0, 7, 44, 1, 'pulserail').fill(0, 4, 44, 1, 'heartrock').fill(19, 5, 6, 5, 'abyss').fill(0, 10, 2, 8, 'heartrock').fill(42, 10, 2, 8, 'heartrock')
      .faces('heartrock', 'heartface').fill(19, 4, 6, 1, 'heartface').many('ropewalk', [[19, 8], [20, 8], [21, 8], [22, 8], [23, 8], [24, 8]]).put(18, 6, 'knot').put(25, 6, 'knot').many('deadlamp', [[6, 5], [13, 5], [31, 5], [38, 5]]).put(10, 6, 'cart').many('cartuse', [[9, 6], [11, 6]]).many('lights', [[8, 14], [29, 15], [22, 16]]).put(35, 5, 'sign')
      .done(),
    warps: { ...row([[43, 5], [43, 6], [43, 7], [43, 8], [43, 9]], { to: 'blacksands', x: 2, y: 16, dir: 1, travel: 'You walk until there\'s moonlight at the end of the tunnel, and then until there\'s sand.' }), ...row([[0, 5], [0, 6], [0, 7], [0, 8], [0, 9]], { to: 'outpost', x: 23, y: 29, dir: 3, travel: 'You follow the rails. The dark goes green, a little at a time.' }) },
    signs: { '35,5': { say: 'It\'s a railway timetable. Every train on it is marked "DELAYED." It\'s sixty years old.', learn: ['pulsetrain'], made: true } },
  };
  maps.outpost = {
    name: 'Grip Mining Outpost', sub: 'A factory, until lately', place: ['outpost'], roam: true, music: null, amb: 'outpost', air: 'soot', echo: 0.14, weather: false,
    rows: plot(46, 33, 'heartrock').cave(2, 5, 42, 24, 'soot').fill(3, 7, 40, 21, 'soot').fill(3, 0, 5, 8, 'soot').fill(22, 26, 3, 7, 'soot').fill(3, 26, 4, 5, 'soot').fill(5, 0, 1, 30, 'pulserail')
      .faces('heartrock', 'heartface')
      .many('fence', [...[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38].map((x) => [x, 27])])
      .big(10, 14, 'smelter', 1, 2).big(10, 21, 'smelter', 1, 2).big(16, 9, 'drill', 1, 1).big(21, 8, 'drill', 1, 1).big(23, 16, 'warehouse', 2, 2, 'warehouseuse').big(16, 23, 'engine', 2, 1, 'engineuse')
      .put(32, 14, 'crucible').put(36, 17, 'crucible').big(32, 9, 'rustshack', 1, 1).big(38, 10, 'rustshack', 1, 1).put(27, 9, 'barrels').put(41, 14, 'barrels').big(33, 23, 'crepes', 1, 1, 'crepesuse').many('orepile', [[13, 17], [28, 19], [39, 20]]).put(21, 25, 'outsign').many('deadlamp', [[20, 20], [27, 24]]).put(7, 9, 'sign')
      .done(),
    warps: { ...row([[22, 32], [23, 32], [24, 32]], { to: 'pulseline', x: 2, y: 7, dir: 1, travel: 'You walk back along the line. The green goes out behind you.' }), ...row([[3, 0], [4, 0], [5, 0], [6, 0], [7, 0]], { to: 'grip', x: 37, y: 15, dir: 2, travel: 'You follow the rails up a long tunnel. After a while the dust on the floor starts to glitter.' }) },
    signs: { '7,9': { say: 'It\'s an arrow, pointing north. It says "TO GRIP STATION," and under that, "MIND THE CEILING."', mark: ['grip'], heart: 'the table' } },
  };
  maps.grip = {
    name: 'Grip Station', sub: 'All change', place: ['grip'], roam: true, music: 'gripair', amb: 'grip', air: 'grip', echo: 0.4, weather: false,
    rows: plot(42, 28, 'heartrock').fill(3, 5, 36, 14, 'gripfloor').fill(0, 13, 4, 3, 'gripfloor').fill(38, 14, 4, 3, 'gripfloor').fill(3, 19, 36, 1, 'gripfloor').fill(3, 20, 36, 1, 'pulserail').fill(3, 21, 36, 5, 'abyss')
      .faces('heartrock', 'heartface')
      .big(20, 10, 'heapgrip', 2, 2, 'heapgripuse').big(15, 18, 'station', 1, 0).many('names', [[7, 8], [8, 8], [9, 8], [7, 9], [8, 9], [9, 9], [7, 10], [8, 10], [9, 10]]).put(8, 7, 'urns').many('part', [[7, 7], [9, 7]]).put(12, 9, 'sagebench')
      .put(29, 9, 'pot').put(31, 9, 'sagebench').big(35, 10, 'griptent', 1, 1).put(36, 13, 'still').put(33, 8, 'smoke').put(32, 18, 'singer')
      .many('crystaltall', [[4, 6], [25, 7], [38, 7], [11, 18], [27, 18]]).many('crystalheap', [[14, 7], [27, 13], [5, 18], [22, 18]]).many('shards', [[12, 13], [17, 14], [21, 16], [26, 10], [30, 15], [8, 16], [35, 17], [19, 13]]).many('lights', [[10, 24], [30, 23]])
      .put(19, 16, 'tuned0').put(21, 15, 'tuned1').put(23, 16, 'tuned2').put(25, 15, 'tuned3').put(27, 16, 'tuned4')
      .done(),
    warps: { ...row([[41, 14], [41, 15], [41, 16]], { to: 'outpost', x: 5, y: 2, dir: 0, travel: 'You follow the rails back down. Your boots glitter for an hour.' }), ...row([[0, 13], [0, 14], [0, 15]], { to: 'coralstair', x: 7, y: 3, dir: 0, travel: 'There\'s a stair, and it goes down. You count for the first hour, and then you stop.' }) },
    signs: { '15,18': { say: 'It says "GRIP." Under that, in smaller letters, it says "Passengers are invited to look up."', heart: 'the table' } },
  };
  maps.coralstair = {
    name: 'The stair to Stepwell', sub: 'Three hours, one way', place: ['stepwell'], music: null, amb: 'stair', air: 'stair', echo: 0.5, weather: false,
    rows: plot(18, 34, 'coralrock').fill(6, 0, 4, 10, 'stepstone').cave(3, 8, 11, 7, 'stepstone').fill(9, 13, 4, 8, 'stepstone').cave(4, 18, 11, 8, 'stepstone').fill(6, 24, 4, 10, 'stepstone').cave(4, 21, 5, 4, 'puddle')
      .many('crabs', [[7, 6], [8, 11], [6, 12], [11, 16], [10, 19], [12, 21], [8, 28]]).many('coraltree', [[4, 10], [13, 22]]).many('coraltree2', [[12, 10], [5, 19]]).many('seafan', [[10, 9], [12, 24]]).put(12, 12, 'chest').many('kelp', [[6, 26], [4, 13]]).many('shellamp', [[6, 4], [12, 14]])
      .faces('coralrock', 'coralface').done(),
    warps: { ...row([[6, 0], [7, 0], [8, 0], [9, 0]], { to: 'grip', x: 2, y: 14, dir: 1, travel: 'You climb for three hours. There\'s a landing where everybody has sat down. You can tell by the stone.' }), ...row([[6, 33], [7, 33], [8, 33], [9, 33]], { to: 'stepwell', x: 3, y: 15, dir: 1 }) }, signs: {},
  };
  maps.stepwell = {
    name: 'Stepwell', sub: 'The court of the Drowned Queen', place: ['stepwell'], roam: true, music: 'stepwell', amb: 'stepwell', air: 'brine', echo: 0.45, weather: false,
    rows: plot(42, 32, 'coralrock').fill(3, 5, 36, 23, 'stepstone').fill(0, 14, 4, 4, 'stepstone').fill(4, 9, 11, 1, 'stepface').fill(27, 9, 11, 1, 'stepface').fill(8, 22, 26, 1, 'stepstone').fill(4, 24, 13, 1, 'stepface').fill(25, 24, 13, 1, 'stepface')
      .fill(11, 13, 20, 8, 'brine').fill(17, 11, 8, 4, 'shallows').fill(3, 26, 36, 2, 'shallows')
      .faces('coralrock', 'coralface')
      .big(21, 8, 'throne', 1, 2, 'throneuse').big(8, 7, 'bleachers', 1, 1, 'bleachersuse').big(33, 12, 'bleachers', 1, 1, 'bleachersuse').put(33, 4, 'coraldoor').put(6, 20, 'ledge')
      .many('kelp', [[13, 11], [29, 11], [5, 26], [36, 26], [20, 26]]).many('coraltree', [[37, 22], [4, 11]]).many('coraltree2', [[16, 6], [36, 6]]).many('seafan', [[26, 6], [9, 12], [33, 21]]).many('shellamp', [[17, 8], [25, 8], [31, 6], [35, 8], [9, 20], [32, 19]]).many('crabs', [[12, 22], [28, 22], [7, 17]])
      .done(),
    warps: { ...row([[0, 14], [0, 15], [0, 16], [0, 17]], { to: 'coralstair', x: 7, y: 30, dir: 3 }), '33,4': { to: 'corallibrary', x: 13, y: 14, dir: 3 } }, signs: {},
  };
  maps.corallibrary = {
    name: 'The coral library', sub: 'Please drip quietly', place: ['stepwell'], music: 'stepwell', amb: 'corallibrary', air: 'books', echo: 0.2, weather: false,
    rows: plot(28, 18, 'coralrock').fill(3, 4, 22, 12, 'coralfloor').fill(12, 15, 4, 3, 'coralfloor').faces('coralrock', 'coralface')
      .many('shelf', [[4, 4], [6, 4], [8, 4], [10, 4], [17, 4], [19, 4], [21, 4], [23, 4], [5, 10], [7, 10], [20, 10], [22, 10]]).many('part', [[5, 4], [7, 4], [9, 4], [18, 4], [20, 4], [22, 4]]).put(13, 8, 'lotus').put(9, 7, 'readdesk').put(18, 7, 'readdesk').put(20, 13, 'drying').many('part', [[19, 13], [21, 13]]).put(6, 13, 'basin').many('shellamp', [[11, 5], [16, 5], [4, 14], [23, 14]])
      .done(),
    warps: row([[12, 17], [13, 17], [14, 17], [15, 17]], { to: 'stepwell', x: 33, y: 6, dir: 0 }), signs: {},
  };

  // --------------------------------------------------------------- places
  // This sheet is seen from the side, because what matters down there is how far down it is. East is right, and deep is down.
  // The distances are made up, except that the stair to Stepwell takes three hours, and it does.
  const MOUTH = [262, -572], under = (x, deep) => [Math.round(MOUTH[0] + x * 1000), Math.round(MOUTH[1] + deep * 1000)];
  Object.assign(W.places, {
    waydown: { sheet: 'heart', name: 'The long way down', at: under(0, 26), wide: 5200, go: { map: 'waydown', x: 14, y: 9, dir: 0 }, made: true,
      text: 'A ledge, halfway to the Heart. Two people came up this way, and one was leading the other.', way: 'Go into the UKaves, and past the College\'s dig. In the upper tunnels, keep going east and then down.' },
    divesse: { sheet: 'heart', name: 'Divesse', at: under(-14, 38), wide: 5600, go: { map: 'divesse', x: 19, y: 16, dir: 0 }, heart: 'chapter 1',
      text: 'It was a haven of thirty families, under a great aqueduct. The sea came up through it in one night. It\'s drained since.', way: 'Go down through the UKaves, and take the cliff path from the ledge halfway.' },
    blacksands: { sheet: 'heart', name: 'The black sands', at: under(-1, 46.3), wide: 5200, go: { map: 'blacksands', x: 20, y: 14, dir: 3 }, heart: 'chapter 3',
      text: 'It\'s a plain of black sand, outside the gate of the Moon Beneath. The people who got out of Divesse are camping here.', way: 'Go down the big drain at the bottom of Divesse. It comes out on the sand.' },
    moonbeneath: { sheet: 'heart', name: 'The Moon Beneath', at: under(3.6, 44.6), wide: 5000, go: { map: 'moonstreet', x: 18, y: 15, dir: 3 }, heart: 'chapter 3',
      text: 'It\'s a market street, a flight of steps, and a temple with one pillar left. There\'s a moon, and it\'s underground. Nobody\'s sure how.', way: 'Go in at the gate from the black sands, and walk up the street.' },
    brownhollow: { sheet: 'heart', name: 'Brown Hollow', at: under(6.6, 46.3), wide: 2400, go: { map: 'brownhollow', x: 12, y: 13, dir: 0 }, heart: 'chapter 3',
      text: 'It\'s the bad end of town, and it\'s mostly mud. The best bar in the Heart was here, until it burned down.', way: 'Go east from Moon Street, and downhill. You\'ll smell it.' },
    pulse: { sheet: 'heart', name: 'The Pulse Line', at: under(-4, 50), wide: 3600, go: { map: 'pulseline', x: 34, y: 6, dir: 2 }, heart: 'chapter 6',
      text: 'It\'s a railway that was meant to join up the whole Heart. It did, and that was the trouble. There aren\'t any trains.', way: 'Take the tunnel out of the west side of the black sands.' },
    outpost: { sheet: 'heart', name: 'Grip Mining Outpost', at: under(-9, 55), wide: 3600, go: { map: 'outpost', x: 23, y: 25, dir: 3 }, heart: 'chapter 7',
      text: 'It was a village, and then it was a weapons factory. Now it\'s one guard and an engine.', way: 'Follow the Pulse Line west, over the gap.' },
    grip: { sheet: 'heart', name: 'Grip Station', at: under(-14, 60), wide: 3800, go: { map: 'grip', x: 30, y: 16, dir: 2 }, heart: 'chapter 8',
      text: 'It\'s a station under a roof of purple crystals, and the roof fell in. Three of the people who lived there are still about.', way: 'Go out of the north end of the outpost, and follow the rails.' },
    stepwell: { sheet: 'heart', name: 'Stepwell', at: under(-15, 69), wide: 5600, go: { map: 'stepwell', x: 5, y: 15, dir: 1 }, heart: 'chapter 10',
      text: 'It\'s a drowned well, with steps all the way round it, and the Drowned Queen is at the bottom. She doesn\'t get many visitors twice.', way: 'Take the stair from the far end of Grip Station. It\'s three hours down.' },
  });

  // The third sheet, one letter for each dot, as atlas.js has it. The colours are from Ash's printed map.
  (() => {
    const A = window.QT_ATLAS; if (!A) return;
    const m = 150, w = 240, h = 384, x0 = MOUTH[0] - 24000, y0 = MOUTH[1] + 18400;
    const ink = { p: '#0f0712', i: '#2c0e1c', a: '#22091a', b: '#350d1e', c: '#4d1424', d: '#6b1d2c', e: '#8f2c32', f: '#b84634', g: '#e06a38', h: '#ffa04e', j: '#8a2a34', k: '#ff7a3a', l: '#140b20', m: '#2b3462', n: '#f4f8ff', o: '#93a4d0', q: '#07030b', r: '#54e0d0', s: '#955ad8', t: '#e4ccff', u: '#1b5f78', v: '#6ad0c8', w: '#94dc48', x: '#a49cb4', y: '#443f62', z: '#ead8ac' };
    const rnd = (x, y) => { let k = Math.imul(x + 911, 374761393) ^ Math.imul(y + 577, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 8 & 1023) / 1023; };
    const g = Array.from({ length: h }, () => Array(w).fill('p')), put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < h && x >= 0 && x < w) g[y][x] = c; }, box = (x, y, ww, hh, c) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) put(x + i, y + j, c); };
    const spot = (id) => { const [x, y] = W.places[id].at; return [Math.round((x - x0) / m), Math.round((y - y0) / m)]; }, bands = 'aabbccddeeffggh';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const deep = y / h, wob = Math.sin(x * 0.05 + y * 0.02) * 0.02 + (rnd(x >> 2, y >> 2) - 0.5) * 0.035, off = Math.abs(x - 62) / w; let c = bands[Math.max(0, Math.min(14, Math.floor((deep + wob - off * 0.24) * 14.6)))];
      const R = 26, r = Math.floor(y / 21), j = y % 21, i = (x + (r & 1) * 13) % R; if (j < 7 ? Math.abs(j - Math.abs(i - 13) * 7 / 13) < 0.7 : i === 0) c = deep > 0.62 ? 'k' : deep > 0.3 ? 'j' : 'i'; // the cells it's all made of
      put(x, y, c);
    }
    /** A cavern: room in the rock, with a bright edge, and a floor to stand things on. */
    const cavern = (cx, floor, rx, ry, air, soil) => { for (let y = floor - ry; y <= floor + 5; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) { const e = rnd(x >> 1, y >> 1) * 0.12, k = ((x - cx) / rx) ** 2 + ((y - floor) / ry) ** 2 + e; if (y <= floor ? k < 1 : Math.abs(x - cx) < rx * 0.94) put(x, y, y > floor ? (y < floor + 3 ? soil : 'q') : k > 0.9 ? 'g' : k > 0.8 ? 'q' : air); } };
    const tower = (x, floor, ww, hh, lit = 'r', c = 'q') => { box(x, floor - hh, ww, hh, c); if (hh % 2) { for (let i = 0; i <= ww >> 1; i++) box(x + i, floor - hh - i, ww - i * 2, 1, c); put(x + (ww >> 1), floor - hh - (ww >> 1) - 1, c); } else for (let i = 0; i < ww; i += 2) put(x + i, floor - hh - 1, c); for (let y = floor - hh + 2; y < floor - 2; y += 4) for (let i = 1; i < ww - 1; i += 3) if (rnd(x + i, y) > 0.35) box(x + i, y, 1, 2, lit); };
    const path = (pts, c, dash) => { for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [d, e] = pts[k], n = Math.max(Math.abs(d - a), Math.abs(e - b)); for (let i = 0; i <= n; i++) if (!dash || i % 6 < 4) { const x = a + ((d - a) * i) / n, y = b + ((e - b) * i) / n; box(Math.round(x), Math.round(y), 2, 2, c); } } };
    const [wx, wy] = spot('waydown'), [dx, dy] = spot('divesse'), [bx, by] = [Math.round((under(2, 46)[0] - x0) / m), Math.round((under(2, 46)[1] - y0) / m)], [px, py] = spot('pulse'), [ox, oy] = spot('outpost'), [gx, gy] = spot('grip'), [sx, sy] = spot('stepwell');
    path([[wx, 0], [wx - 3, 20], [wx + 2, 36], [wx, wy]], 'q'); path([[wx - 8, wy], [dx + 60, dy - 38], [dx + 38, dy - 4]], 'q'); path([[dx, dy + 4], [dx + 14, dy + 28], [bx - 34, by - 12], [bx - 24, by]], 'q'); path([[bx - 26, by], [px, py], [ox + 24, oy], [ox - 8, oy], [gx + 26, gy]], 'q');
    cavern(wx, wy + 3, 18, 13, 'l', 'c'); box(wx - 4, wy, 1, 3, 'x'); put(wx - 4, wy - 1, 'r'); put(wx + 5, wy + 1, 'h'); box(wx + 4, wy + 2, 3, 1, 'h');
    cavern(dx, dy + 4, 40, 34, 'l', 'c'); for (let i = 0; i < 9; i++) tower(dx - 32 + i * 7 + Math.floor(rnd(i, 1) * 3), dy + 5, 4 + Math.floor(rnd(i, 2) * 4), 7 + Math.floor(rnd(i, 3) * 13), i % 3 ? 'r' : 'h'); for (let i = 0; i < 6; i++) { const x = dx - 34 + i * 9; box(x, dy - 14, 9, 2, 'x'); for (let j = 0; j < 9; j++) { const a = Math.abs(j - 4); if (a > 3) box(x + j, dy - 12, 1, 17, 'y'); else box(x + j, dy - 12, 1, 1 + (a > 2 ? 2 : a > 1 ? 1 : 0), 'y'); } } for (let i = 0; i < 26; i++) put(dx - 20 + i * 2, dy + 5, i % 3 ? 'u' : 'v');
    cavern(bx + 6, by + 4, 38, 42, 'm', 'y'); for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const k = x * x + y * y; if (k < 74) put(bx + 6 + x, by - 23 + y, (x * 5 + y * 3 + 90) % 13 < 2 ? 'o' : 'n'); else if (k < 104 && (x + y) & 1) put(bx + 6 + x, by - 23 + y, 'o'); }
    for (let i = 0; i < 26; i++) if (i % 5 !== 2) box(bx - 6 + i, by, 1, 5, i % 2 ? 'x' : 'q'); { const t = bx + 10; for (let k = 0; k < 4; k++) box(t - 9 + k, by + 1 - k, 19 - k * 2, 1, 'o'); box(t - 6, by - 11, 13, 9, 'o'); for (let i = 0; i < 6; i++) box(t - 6 + i, by - 12 - i, 13 - i * 2, 1, 'n'); box(t - 2, by - 8, 5, 6, 'q'); } for (let i = 0; i < 4; i++) tower(bx + 22 + i * 5, by + 5, 4, 5 + (i * 3) % 5, 'h'); for (const x of [-26, -20, -14]) for (let i = 0; i < 4; i++) box(bx + x - i, by + 1 + i, 1 + i * 2, 1, i % 2 ? 'x' : 'z');
    cavern(px, py + 4, 20, 14, 'l', 'b'); for (let x = -19; x < 19; x++) if (x < -3 || x > 4) { box(px + x, py, 1, 2, 'x'); if ((x + 40) % 8 < 2) box(px + x, py + 2, 1, 6, 'y'); } box(px - 3, py, 8, 1, 'z');
    cavern(ox, oy + 4, 30, 24, 'l', 'c'); for (const [x, ww, hh] of [[-24, 6, 13], [-15, 5, 10], [-7, 13, 9], [9, 5, 15], [17, 6, 8]]) { box(ox + x, oy + 5 - hh, ww, hh, 'q'); box(ox + x + 1, oy + 2, 2, 2, 'w'); } for (let i = 0; i < 40; i++) { const k = rnd(i, 40); put(ox - 22 + Math.sin(i * 0.5) * 3 + k * 4, oy - 9 - i * 0.32, 'w'); put(ox + 11 + Math.sin(i * 0.4) * 3 + k * 3, oy - 11 - i * 0.24, 'w'); }
    cavern(gx, gy + 4, 32, 32, 'l', 'c'); for (let i = 0; i < 15; i++) { const x = gx - 27 + i * 4, l = 5 + Math.floor(rnd(i, 60) * 10), top = gy + 4 - Math.floor(32 * Math.sqrt(Math.max(0, 0.84 - ((x - gx) / 32) ** 2))); for (let j = 0; j < l; j++) box(x - (l - j) / 5, top + j, Math.max(1, Math.round((l - j) / 2.5)), 1, j % 4 === 1 ? 't' : 's'); } for (let i = 0; i < 22; i++) { const x = gx - 20 + i * 2; box(x, gy + 4 - Math.floor(rnd(i, 70) * 4 + (Math.abs(i - 11) < 4 ? 6 : 0)), 2, 5, i % 4 === 1 ? 's' : 'q'); } 
    for (let y = gy + 6; y < sy - 26; y++) { const a = Math.sin(y * 0.55) * 5; box(gx - 3 + a, y, 3, 1, 'x'); put(gx - 9, y, 'q'); put(gx + 6, y, 'q'); } 
    cavern(sx, sy + 4, 38, 36, 'l', 'u'); for (let k = 0; k < 7; k++) { box(sx - 36 + k * 3, sy - 14 + k * 3, 3, 20 - k * 3, k % 2 ? 'x' : 'o'); box(sx + 33 - k * 3, sy - 14 + k * 3, 3, 20 - k * 3, k % 2 ? 'x' : 'o'); } for (let y = 0; y < 7; y++) for (let x = -16; x < 17; x++) put(sx + x, sy + 1 + y, (x + y * 3 + 60) % 9 < 2 ? 'v' : 'u'); for (const x of [-9, -5, 6, 10]) box(sx + x, sy - 8 - (x & 3), 1, 9 + (x & 3), 'f'); box(sx - 3, sy - 6, 7, 7, 's'); for (const x of [-3, 0, 3]) box(sx + x, sy - 9, 1, 3, 'h'); box(sx - 1, sy - 4, 3, 3, 'r');
    for (let i = 0; i < 1500; i++) { const a = i * 2.4, q = Math.sqrt(i) * 1.5, x = 62 + Math.cos(a) * q * 1.6, y = h + 6 + Math.sin(a) * q * 0.62; if (rnd(i, 5) > 0.3) put(x, y, q < 16 ? 'n' : q < 30 ? 'h' : 'g'); } // and under all of it, whatever that is
    const pack = (r) => { let s = ''; for (let i = 0; i < r.length;) { let n = 1; while (r[i + n] === r[i]) n++; s += r[i] + (n > 1 ? n.toString(36).toUpperCase() : ''); i += n; } return s; };
    A.heart = { x: x0, y: y0, m, w, h, rows: g.map(pack), ink, hidden: Object.keys(ink).filter((c) => c !== 'p').join('') };
  })();

  // ------------------------------------------------------- things to ask about
  Object.assign(W.topics, {
    heart: { name: 'The Heart', kind: 'things' }, flood: { name: 'The flood', kind: 'things' }, drownedqueen: { name: 'The Drowned Queen', kind: 'people' }, sixth: { name: 'The six virtues', kind: 'things' },
    delvers: { name: 'The five who came through', kind: 'people' }, roberts: { name: 'Everybody called Robert', kind: 'people' }, pulsetrain: { name: 'The trains that never came', kind: 'things' }, ptolemy: { name: 'Ptolemy Bay', kind: 'people' }, moonbelow: { name: 'The moon in the roof', kind: 'things' }, vent: { name: 'Vent, who kept moths', kind: 'people' },
  });

  // --------------------------------------------------------------- things
  const LETTERS = {
    tents: ['"You left your good boots."', 'robtent'], moths: ['"Do you still cry at insects?"', 'robmoth'], cask: ['"You owe me for a barrel."', 'robcask'], post: ['"You said the weekend."', 'robpost'], choir: ['"To all four of you."', 'choir1'], drum: ['"They\'ve got my name over your door."', 'robert'],
  }, posted = (S) => Object.keys(LETTERS).filter((k) => S.flags['post:' + k]).length;
  const SKY = { up: { sky: 'more of it', roof: 'another floor, and somebody walking about', nothing: 'nothing, and nobody\'s worried about it' }, rain: { cloud: 'a cloud that\'s had enough', wash: 'how the fields get a drink', excuse: 'a reason to stay in bed' }, night: { behind: 'it goes behind a hill', others: 'it\'s somebody else\'s turn', rest: 'it has a lie-down, the same as you' }, bird: { sing: 'it shouts at the morning until the morning comes', fall: 'it falls, and then it changes its mind', goose: 'you should never look one in the eye' } };
  const lessonText = (S) => {
    const [up, rain, night, bird] = ['up', 'rain', 'night', 'bird'].map((k) => SKY[k][S.flags['sky:' + k]] || Object.values(SKY[k])[0]);
    return `It's called THE SKY, FOR PEOPLE WHO HAVEN'T GOT ONE. It says that above the ceiling there's ${up}. It says that rain is ${rain}. At night, the sun's all right: ${night}. About birds, it says this: ${bird}.`;
  };
  Object.assign(W.items, {
    drumbell: { name: 'The bell from the Broken Drum', kind: 'job', made: true, text: 'It\'s brass, and it\'s about as big as your head. LAST ORDERS is stamped round the rim. When you carry it, it rings very quietly, like somebody clearing their throat.' },
    postsack: { name: 'A sack of letters for Robert', kind: 'job', made: true, text: (S) => { const left = Object.keys(LETTERS).filter((k) => !S.flags['post:' + k]); return left.length ? `Every one of them says "ROBERT" on the front, and nothing else. There ${left.length === 1 ? 'is one' : `are ${left.length}`} left. ${left.length === 1 ? 'It starts' : 'They start'}: ${left.map((k) => LETTERS[k][0]).join(' ')}` : 'It\'s empty. There\'s some sand in the bottom.'; } },
    namelist: { name: 'A list of names', kind: 'job', made: true, text: (S) => `They're the people whose urns broke at Grip Station. You've copied down ${8 * ['floor', 'rota', 'ledger'].filter((k) => S.flags['names:' + k]).length} names so far, out of twenty-four.` },
    skynotes: { name: 'Notes on the sky', kind: 'job', made: true, text: (S) => `It's your lesson, in chalk, on the back of a WANTED poster. ${lessonText(S)}` },
    skybook: { name: 'A new school book', kind: 'job', made: true, text: (S) => `Brother Colophon has bound it in green, with a real bookmark. It's still damp. ${lessonText(S)}` },
    lentbooks: { name: 'Three library books', kind: 'job', made: true, text: 'They\'re from Sister Arielle\'s desk. All three are stamped "PROPERTY OF THE CORAL LIBRARY, STEPWELL. PLEASE RETURN BEFORE THE NEXT FLOOD."' },
    bestbrandy: { name: 'The Best Brandy', kind: 'job', heart: 'chapter 4', text: 'That\'s its name. It says so on the label, in quotation marks. There are three bottles.' },
    oldlute: { name: 'A lute with a dent in it', kind: 'job', made: true, text: 'It came through the flood. It has a label on it: "LUTE. ONE CAREFUL OWNER. ONE CARELESS SEA."' },
    signprimer: { name: 'A reading book', kind: 'job', made: true, text: 'Sorrow-Gathers-Stormlike made it out of old sacking. The first page says "A IS FOR AQUEDUCT." The last page says "WELL DONE."' },
    mothjar: { name: 'A moth that goes back', kind: 'keep', heart: 'chapter 3', text: 'It flies from one side of the jar to the other. Then it\'s back where it started, and it does it again. It doesn\'t seem to mind. It makes a very good night light.' },
    queenspearl: { name: 'A pearl with a knot round it', kind: 'keep', made: true, text: 'The Drowned Queen gave you this. The knot\'s a very good one. She says that she doesn\'t know how she did it, because she never learned to tie knots.' },
    bigspoon: { name: 'A very large spoon', kind: 'keep', heart: 'the table', price: 40, text: 'It\'s wood, and as long as your arm. The man who sold it to you says that it saved somebody\'s life in the flood. He didn\'t say how.' },
    crabshell: { name: 'A blue shell that glows', kind: 'keep', made: true, text: 'It\'s from the stair down to Stepwell. It\'s brighter when you\'re worried, which is helpful.' },
    songshard: { name: 'A crystal that knows one tune', kind: 'keep', made: true, text: 'It\'s from Grip Station. If you hold it to your ear, there\'s music in it, a long way off. It\'s the tune that you mended.' },
  });

  // --------------------------------------------------------------- fights
  // Nobody has to have either of them. The sea can be talked to, and the crab only wants its box.
  W.enemies.lastwave = {
    name: 'The last of the flood', short: 'The wave', kind: 'beast', fx: { start: 'swell', turn: 'swell' }, dice: { pro: 10, con: 20, int: 4, wis: 6, cha: 8, ins: 12 },
    yield: 3, dead: 5, zones: ['The stairs', 'The cellar', 'Behind the bar'], zone: 2, start: 0,
    scene: { wall: 'heart', sky: 'brine', near: 'heartfloor', far: 'shallows', prop: 'caskrow', sprite: 'lastwave' },
    states: ['High tide', 'Going down', 'A big puddle', 'Going out'], throw: { label: 'Throw a tankard' },
    moves: 'The wave comes over the bar at you. It brings the bar.',
    dazedLines: ['The wave has found a stool, and is floating it. It\'s quite pleased with that.', 'The wave goes out. Then it remembers you, and comes back in.'],
    trip: { stat: 'wis', dc: 4, lines: ['The wave breaks on the wrong wall.', 'The wave crashes into its own reflection.', 'The wave tries to drown a barrel. The barrel floats.'] },
    tricks: [
      { stat: 'int', dc: 5, label: 'Kick the plug out of the drain', gain: 'Harms it.', effect: { clicks: 1 }, pass: 'There\'s a glug. A good part of the wave leaves by the drain, looking surprised.', fail: 'You kick something under the water. It was a step.' },
      { stat: 'con', dc: 6, label: 'Stand still and let it break', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true }, pass: 'It breaks on you, and you\'re still there. That hardly ever happens to it.', fail: 'It breaks on you. You\'re over there now.' },
      { stat: 'wis', dc: 5, label: 'Count between the waves', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true }, pass: 'Every seventh one\'s big. You start to count, and now you know when to duck.', fail: 'You count six. That was the seventh.' },
      { stat: 'cha', dc: 6, lie: true, label: 'Tell it that the tide\'s turned', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true }, pass: 'You look at your wrist, as if there were a watch on it. The wave starts to go out, and then it stops to think.', fail: 'You tell it that the tide\'s turned. It says "Hush." To be fair, it always says that.' },
      { stat: 'ins', dc: 6, label: 'Jump just before it lands', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true }, pass: 'You jump, and it goes underneath you, and hits the wall.', fail: 'You jump. The ceiling\'s lower than you thought.' },
    ], src: 'Mechanics/Stat Blocks.md#beast',
  };
  W.enemies.bigcrab = {
    name: 'A crab that kept growing', short: 'The crab', kind: 'beast', fx: { start: 'crabclack', turn: 'crabclack' }, dice: { pro: 12, con: 12, int: 4, wis: 8, cha: 6, ins: 10 },
    yield: 3, dead: 5, zones: ['The step above', 'The landing', 'The chest'], zone: 2, start: 0,
    scene: { wall: 'heart', sky: 'coral', near: 'stepstone', far: 'coralfloor', prop: 'coraltree', sprite: 'bigcrab', dress: 'coraltree' },
    states: ['Very blue', 'Less blue', 'Thinking of leaving', 'Leaving sideways'], throw: { label: 'Throw a bit of coral' },
    moves: 'The crab comes at you across the landing. It has to go past you and come back, because it only does sideways.',
    dazedLines: ['The crab is waving at its own reflection.', 'The crab clacks both claws at a candle that isn\'t there.'],
    trip: { stat: 'wis', dc: 4, lines: ['The crab runs the wrong sideways.', 'The crab pinches its other claw.', 'The crab gets stuck behind some coral that it could walk over.'] },
    tricks: [
      { stat: 'int', dc: 5, label: 'Get it to pinch the banister', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true }, pass: 'It pinches the banister, and it won\'t let go. That\'s a matter of principle.', fail: 'It pinches the banister in half.' },
      { stat: 'pro', dc: 6, label: 'Turn it to face the wall', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true }, pass: 'You turn it a quarter round. Now all it can do is go up and down.', fail: 'You try to turn it. It turns you.' },
      { stat: 'wis', dc: 5, label: 'Watch its eyes', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true }, pass: 'They\'re on stalks. They point where it\'s going, every time.', fail: 'You watch its left eye. It was the right one.' },
      { stat: 'cha', dc: 5, label: 'Put your hands up and clack', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true }, pass: 'You clack at it. It clacks back. You seem to have said something very rude, and it needs a moment.', fail: 'You clack. The crab looks sorry for you.' },
    ], src: 'Mechanics/Stat Blocks.md#beast',
  };

  // ----------------------------------------------------------------- jobs
  Object.assign(W.quests, {
    lastorders: { name: 'Last orders', stages: ['',
      'Robert, at the Battered Drum, wants the bell from the first tavern that had the name. That was the Broken Drum, in Divesse, in the Heart. Go into the UKaves and past the College\'s dig, and keep going down. The bell\'s in the cellar.',
      'You\'ve got the bell from the Broken Drum. Take it to Robert, behind the bar of the Battered Drum, in the City.',
      'Done. The bell from the Broken Drum hangs over the bar of the Battered Drum, and it still works.'] },
    roberts: { name: 'Care of Robert', stages: ['',
      'There\'s a sack of letters in Moon Street, and every one is addressed to Robert. There are a great many Roberts. Read the first line of each letter in your Bag, work out who it\'s for, and give it to him. One of them isn\'t for anybody down here.',
      'Every Robert has had his letter. Go and tell the postwoman, by her sack in Moon Street.',
      'Done. Six letters have gone to the right Robert. One of them was four Roberts.'] },
    gripnames: { name: 'The names at Grip', stages: ['',
      'The burial urns at Grip Station broke, and nobody can say whose ashes are whose. Sage Moist-aline wants all twenty-four names. Some are scratched in the floor by the urns, some are on the canteen\'s washing-up rota, and the last are in a ledger on Sister Arielle\'s desk, in the Temple of the Moon Beneath.',
      'You\'ve got all twenty-four of the names. Take them to the two sages, by the urns at Grip Station.',
      'Done. The names at Grip Station are in gold, and nobody has to guess.'] },
    gripsong: { name: 'A station that sang', stages: ['',
      'The crystals in the roof of Grip Station used to sing, and now they\'re in pieces. One big piece by the platform remembers the tune. Listen to it, and then strike the five coloured crystals in the same order.',
      'The crystals at Grip Station are singing again. Go and tell Frumious, by his purple tent.',
      'Done. Grip Station sings. There still aren\'t any trains, but it\'s a much nicer place to not catch one.'] },
    outsign: { name: 'What the sign says', stages: ['',
      'A guard is still guarding the empty factory at Grip Mining Outpost. He can\'t read the sign behind him. It says that the factory\'s closed, and that he can go home. You could read it to him, or you could ask the schoolteacher, on the black sands, for something that would teach him to read it himself.',
      'Sorrow-Gathers-Stormlike has made a reading book for the guard at Grip Mining Outpost. Take it to him.',
      'Done. The guard knows what the sign says.'] },
    engine: { name: 'The lights are on', stages: ['',
      'Odile wants to go home and make crêpes, but home\'s Grip Mining Outpost, and the factory\'s engine is still running. Nobody knows how to turn it off. Have a look at it. There may be some instructions near the smelters.',
      'You\'ve dealt with the engine at Grip Mining Outpost. Go and tell Odile, by the stove on the black sands.',
      'Done. Odile\'s stall is open again, at Grip Mining Outpost.'] },
    skylesson: { name: 'A sky, and what goes in it', stages: ['',
      'Sorrow-Gathers-Stormlike teaches children who\'ve never seen the sky, and all her books are at the bottom of the sea. You\'ve seen it. Answer four of the children\'s questions, on the black sands.',
      'You\'ve got notes for a whole lesson about the sky. The monks in the coral library at Stepwell can make them into a book. The door\'s at the top of the steps on the east side, and the monks only open it for people who\'ve brought something to read.',
      'You\'ve got a new school book. Take it to Sorrow-Gathers-Stormlike, on the black sands.',
      'Done. The school on the black sands has a book, and it\'s all your fault.'] },
    hollowbar: { name: 'The best bar in the Heart', stages: ['',
      'Sergeant Borealis has a plank, two barrels, and no roof. Before he can open, he needs brandy and music. The brandy\'s in the cellar of the Broken Drum, in Divesse. Mrs Fetch, in the market square in Divesse, sorts out what the flood left behind, and she may have a lute.',
      'You\'ve got the brandy and the lute. Take them to Sergeant Borealis, at his plank in Brown Hollow.',
      'Done. The best bar in the Heart is open. It still hasn\'t got a roof, but it doesn\'t often rain indoors.'] },
    moths: { name: 'Vent\'s moths', stages: ['',
      'Vent kept moths, and he\'s dead, and nobody\'s told the moths. Before anything\'s decided, find out what he would have wanted. Ask Devlin, in Moon Street, who knew him. Then ask Frumious, at Grip Station, who knows about moths.',
      'You know what Devlin thinks, and what Frumious thinks. Go back to the tent in Moon Street, and decide what happens to the moths.',
      'Done. Vent\'s moths are where they ought to be, as far as anybody can tell with moths.'] },
    feeling: { name: 'What it feels like', stages: ['',
      'The Drowned Queen wants to know what it feels like to be alive. She\'s asked for three opinions, and yours. Ask some people who are good at it: Captain Whyspers, Odile or Sorrow-Gathers-Stormlike, on the black sands; or the barmaid or Sergeant Borealis, in Brown Hollow.',
      'You\'ve asked three people what it feels like to be alive. Go down to Stepwell, and tell the Drowned Queen.',
      'Done. The Drowned Queen knows what it feels like to be alive. She says that it\'s a great deal of trouble, and she\'d like to go on with it.'] },
    sixstones: { name: 'Six stones', stages: ['',
      'The rune stones in the Temple of the Moon Beneath are holding up a wall of light, and they\'ll only let somebody through who has all six virtues: grace, community, vigilance, sagacity, endurance and fury. You get them by doing things for people. Whenever you\'ve finished a job down here, put your hand on a stone, and see if it agrees.',
      'All six of the stones have let go, and the wall of light is down. There\'s an empty alcove at the far end of the temple. Go and look at it.',
      'Done. The seventh alcove isn\'t empty any more.'] },
  });
  const nowhere = (list, or) => { const l = list.filter(Boolean); return l.length ? l : or; };
  Object.assign(W.leads, {
    lastorders: ['', 'divesse', 'drum', ''], gripsong: same('grip', 2), outsign: ['', (S) => ['outpost', 'blacksands'], 'outpost', ''], engine: ['', 'outpost', 'blacksands', ''], skylesson: ['', 'blacksands', 'stepwell', 'blacksands', ''], hollowbar: ['', 'divesse', 'brownhollow', ''],
    roberts: ['', (S) => nowhere([!S.flags['post:tents'] && 'blacksands', !S.flags['post:moths'] && 'moonbeneath', !S.flags['post:cask'] && 'brownhollow', !S.flags['post:post'] && 'outpost', !S.flags['post:choir'] && 'stepwell', !S.flags['post:drum'] && 'drum'], 'moonbeneath'), 'moonbeneath', ''],
    gripnames: ['', (S) => nowhere([!(S.flags['names:floor'] && S.flags['names:rota']) && 'grip', !S.flags['names:ledger'] && 'moonbeneath'], 'grip'), 'grip', ''],
    moths: ['', (S) => nowhere([!S.flags['vent:devlin'] && 'moonbeneath', !S.flags['vent:frumious'] && 'grip'], 'moonbeneath'), 'moonbeneath', ''],
    feeling: ['', (S) => ['blacksands', 'brownhollow'], 'stepwell', ''], sixstones: same('moonbeneath', 2),
  });
  // One of them is on the board upstairs, because that's how anybody would hear about it.
  W.flyers.unshift({ id: 'lastorders', quest: 'lastorders', when: (S) => S.flags.bridged, mark: ['caves', 'waydown', 'divesse'], learn: ['heart', 'flood'], title: 'WANTED: A BELL', from: 'Robert, behind the bar, the Battered Drum',
    body: 'This tavern\'s had three names, and I didn\'t choose the first one. The real Broken Drum was in a place called Divesse, down past the bottom of the UKaves. It drowned. Its bell for last orders was the best I ever heard of, and I\'d like it over my bar. I can\'t go. I\'ve got the pumps to see to. Take a light, and a friend if you\'ve got one.',
    tag: 'New for the game', note: 'The Broken Drum in Divesse is from chapter 1 of The Drowning Heart, the campaign before this one. It\'s canon that this tavern used to have the same name (Lore/Places/The Tavern.md). That the two are connected, and that there\'s a bell, are made up.' });
  W.rumours.splice(3, 0, { s: 0, made: true, mark: ['caves', 'waydown'], learn: ['heart'], text: 'There\'s a whole country under the UKaves. It\'s called the Heart. My cousin went to look at it. He says it\'s all red, and they\'ve got their own moon.' });

  // --------------------------------------------------------------- people
  const n0 = (say, more) => ({ who: '', say, ...more }), book = (say, chapter) => ({ say, drowned: true, heart: chapter });
  /** Give somebody one of the letters for Robert. If it's the wrong one, `no` says so, and you keep it. */
  const post = (key, right, no) => ({ label: 'I\'ve got a letter for you, Robert.', if: (S) => S.quests.roberts === 1 && !S.flags['post:' + key], leave: true, then: [n0('You hold out the letters. Which one is it?'), (S) => [{ menu: [
    ...Object.keys(LETTERS).filter((k) => !S.flags['post:' + k]).map((k) => ({ label: `The one that starts: ${LETTERS[k][0]}`, leave: true, then: k === key ? [...right, { do: (S2, api) => { S2.flags['post:' + key] = true; if (posted(S2) === 6) { api.take('postsack'); api.setQuest('roberts', 2); } } }] : no })),
    { label: 'I\'ll have to think about it.', leave: true }] }]] });
  /** Somebody's answer for the Queen. */
  const alive = (id, ...lines) => ({ label: 'What does it feel like to be alive?', if: (S) => S.quests.feeling === 1 && !S.flags['alive:' + id], then: [...lines, { do: (S, api) => { S.flags['alive:' + id] = true; if (Object.keys(S.flags).filter((k) => k.startsWith('alive:')).length === 3) api.setQuest('feeling', 2); } }] });
  // They wouldn't walk off: there's a bar to stand behind, or a pool to have your feet in, or a wall that needs talking to.
  const STILL = /^(pamplemouse|ynneth|queen|choir\d|beggar\d|borealis|tully|tullyschool|butcher|midge|squib|robmoth|ladle|philip|colophon|rat1|fetch|odile|odilehome|frumious|sorrow)$/;
  const add = (n) => W.npcs.push(STILL.test(n.id) ? { still: true, ...n } : n);

  add({ id: 'gwenda', map: 'waydown', x: 21, y: 8, dir: 2, name: 'Gwenda Plumb', faction: 'college',
    look: { size: 'm', skin: '#c98d62', hair: '#8a4a2e', top: '#c08a34', legs: '#4a3a4a', hat: 'wide', hatCol: '#7a5a3a', scarf: '#4fb4a8' },
    talk: [
      { if: (S) => !S.flags['met:gwenda'], then: [
        { say: 'Oh! Somebody from upstairs! I\'m Gwenda Plumb. I\'m measuring how deep the Heart is. Would you mind not standing on the string?', made: true, learn: ['heart'] },
        { say: 'My brother Osric runs the dig up there. He says that nobody\'s ever been further than his rope. He\'s said it to me twice.' },
        { say: 'You can\'t go any further without a map. You can have my spare one. It\'s blank. The Heart moves about, so you\'re better off drawing it as you go.', mark: ['divesse', 'blacksands'] },
        { do: (S, api) => { S.flags['met:gwenda'] = true; if (!api.has('map')) api.give('map'); } },
        n0('You unfold it. It\'s black paper, and she\'s given you a red pencil. It\'s with your map now. When you open your map, there\'s a button that says "Unfold the Heart."'),
      ], else: [{ say: 'It\'s forty metres deeper than it was yesterday. I\'ve told it that I\'m not cross.' }] },
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'Is it far?', then: [{ say: 'Divesse is about six hours, down the cliff path. The black sands are another six. After that it depends on whether the Heart likes you.', made: true }, { say: 'If you turn round, it\'s most of a day back up to Osric. It isn\'t any quicker because you\'re fed up.' }] },
        { label: 'Can I rest here?', then: [(S, api) => { api.rest(); return [n0('You lie down on her bedroll. A long way below you, there are small turquoise lights. She reads you numbers until you fall asleep, and in the morning you feel better.')]; }] },
        { label: 'Leave.', leave: true }] }],
    shrug: 'I couldn\'t say. I only do depth.',
    about: {
      heart: { heart: 'chapter 1', say: ['It\'s a place where the world\'s worn through. The further in you go, the less it makes up its mind.', 'People go down there because they want something. The Heart gives it to them, and that\'s generally the problem.'], learn: ['drownedqueen'] },
      waydown: { made: true, say: ['Two people came up this way, a couple of months ago. She had him by the hand. He was grey all over, and he left pale footprints.', 'He didn\'t say anything. She said, "Mind the string." So I liked her.'] },
      caves: { made: true, say: ['How\'s Osric? No, don\'t tell me. He\'s labelling a rock.'] },
      flood: { heart: 'chapter 1', say: ['I heard it. It was like somebody running a bath in the next house, except that the next house was a town.'], mark: ['divesse'] },
      divesse: { heart: 'chapter 1', say: ['It was built to carry water down to the City Beneath. I suppose you could say that in the end it did.'] },
    } });

  add({ id: 'fetch', map: 'divesse', x: 25, y: 15, dir: 0, name: 'Mrs Fetch',
    look: { size: 's', skin: '#e0b08c', hair: '#b8b0b8', top: '#8a3d4e', legs: '#4a3038', cut: 'bun', apron: true, specs: true, dress: true },
    talk: meet('fetch', [
      { say: 'If it\'s yours, tell me what it looks like. If it isn\'t yours, put it down. I\'m Mrs Fetch. I\'m sorting out what the water left.', made: true, learn: ['flood'] },
      { say: 'Everybody ran, and they were quite right. But someone\'s going to come back for their good teapot, and it\'ll be here, with a label on.' },
    ], { say: 'I\'ve had eleven left boots today. Either the right ones float, or something\'s been collecting them.' }, [
      { label: 'Have you got a lute?', if: (S) => S.quests.hollowbar === 1 && !S.flags['bar:lute'], then: [
        { say: 'I\'ve got one lute. It came down the aqueduct, playing. Who\'s it for?', made: true }, n0('You tell her about Philip, and the bar, and what happened to his last one.'),
        { say: 'Somebody smashed a boy\'s lute, and everybody CHEERED? Take it. Tell him to hold it like something he means to keep.', mood: 'cross' },
        { do: (S, api) => { S.flags['bar:lute'] = true; api.give('oldlute'); if (S.flags['bar:brandy']) api.setQuest('hollowbar', 2); } } ] },
      asks({ say: 'Did you lose anything in the flood? You don\'t have to be from here. You can lose things anywhere.' },
        ['I lost a hat, once.', { say: 'What colour? No, it doesn\'t matter. I\'ll write "HAT." Then if one turns up, it\'s got somebody.' }], ['Nothing that you could put on a table.', { say: 'No. Well. I can write a label for it, if you like. It helps some people.' }], ['Is that my teapot?', { say: 'It is NOT. But it was a good try, and you may hold it.', mood: 'pleased' }]),
    ]),
    shrug: 'I haven\'t got one of those. I\'ve got nine umbrellas, and nobody down here\'s ever seen rain that didn\'t mean it.',
    about: {
      divesse: { heart: 'chapter 1', say: ['There were thirty families. It was a festival, and there were lanterns up. Then the fountain came on, and it hadn\'t worked in a hundred years.', 'We clapped. That\'s what I think about. We all clapped.'] },
      flood: { heart: 'chapter 1', say: ['It was seawater. We\'re nowhere near a sea.', 'They say that a queen sent it. I\'d like to show her this table.'], learn: ['drownedqueen'] },
      delvers: { heart: 'chapter 1', say: ['Those five were hired to look after us. I won\'t say that they did, and I won\'t say that they didn\'t. They got the schoolteacher out.'] },
      vent: { heart: 'chapter 1', say: ['Vent had the moth stall. He went past me in the water, holding the cages over his head. He didn\'t have a hand free to swim with.'], mark: ['moonbeneath'] },
      drum: { made: true, say: ['There\'s another one? With a floor? Well, I hope that they keep it dry.'] },
      blacksands: { heart: 'chapter 2', say: ['The drain at the bottom of the town comes out there. We went down it all at once, with the furniture. It\'s better if you walk.'] },
    } });

  add({ id: 'whyspers', map: 'blacksands', x: 17, y: 8, dir: 0, name: 'Whyspers-the-Worm',
    look: { size: 't', skin: '#8a7a98', hair: '#d8d0dc', top: '#8a2438', legs: '#2c2430', ears: true, cut: 'short', deep: { kettle: '#6a6478' } },
    talk: meet('whyspers', [
      { say: 'The gate\'s open. Go in. I\'m Whyspers-the-Worm, and I\'m captain of the Hounds. I used to say "Halt" here. It\'s been very hard on my voice.', heart: 'chapter 13', mark: ['moonbeneath', 'brownhollow'] },
      { say: 'We kept people out of there for a month, and then the sea came and didn\'t ask. So now everybody\'s welcome. It\'s much less work.', made: true },
    ], { say: 'You\'re still alive. Good. I don\'t have to fill anything in.' }, [
      { label: 'You look tired.', then: [{ say: 'I slept on the ninth. It was lovely. I\'ve got it written down.', made: true }, { say: 'There are eleven Hounds left, and four hundred people in tents. Yesterday two of them had a fight about whose puddle it was.' }] },
      alive('whyspers', { say: 'It feels like being the last one awake in the house. You\'re tired, and your feet hurt, and you can hear everybody else breathing.', made: true }, { say: 'So you go round and check the door again. I wouldn\'t swap it.' }),
    ]),
    shrug: 'That\'s not a gate, so I don\'t know about it.',
    about: {
      delvers: { heart: 'chapter 13', say: ['I had their faces on a poster. There was arson, and murder, and vandalism. The next time I saw them, they looked like something you\'d scrape off a boat, and they saved the town.', 'I\'ve taken the posters down. Well. I\'ve turned them over. It\'s good paper.'], learn: ['roberts'] },
      moonbeneath: { heart: 'chapter 3', say: ['That\'s the temple, at the top of the street. The tower\'s in the street as well. Mind how you go.'] },
      flood: { heart: 'chapter 13', say: ['It came from her, down in Stepwell. It stopped because somebody shot her in the heart, and it surprised her. It surprised everybody.'], learn: ['drownedqueen'] },
      drownedqueen: { heart: 'the epilogue', say: ['She said that she\'d be back. People who say that are generally back.', 'I\'ve got a bucket ready. I know that it isn\'t enough. It makes me feel better.'], mark: ['stepwell'] },
      ptolemy: { heart: 'chapter 7', say: ['Bay sells rifles to both sides, and then he sells them bandages. His man Bechard came here with four thugs, to collect a debt. We found one of his rings.'], mark: ['outpost'] },
      pulse: { heart: 'chapter 6', say: ['Take the tunnel, on the west side of the sand. The viaduct\'s got a gap in it. There\'s a rope across it, and it\'s the best-tied rope I\'ve ever seen.'] },
    } });

  add({ id: 'sorrow', map: 'blacksands', x: 32, y: 13, dir: 0, name: 'Sorrow-Gathers-Stormlike',
    look: { size: 't', skin: '#e8d4c8', hair: '#c8c0cc', top: '#5a4a80', legs: '#3a2c50', robe: true, ears: true, cut: 'long', scarf: '#8ab4e8' },
    talk: [(S, api) => {
      const q = S.quests.skylesson || 0, met = S.flags['met:sorrow']; S.flags['met:sorrow'] = true;
      const asking = ['up', 'rain', 'night', 'bird'].filter((k) => !S.flags['sky:' + k]);
      const child = { up: ['Midge', 'What\'s above the ceiling?', [['More of it. It goes up for ever.', 'sky'], ['Another floor. You can hear somebody walking about.', 'roof'], ['Nothing. It\'s all right, though.', 'nothing']]], rain: ['Squib', 'What\'s RAIN? Is it when the queen\'s cross?', [['It\'s when a cloud has had enough.', 'cloud'], ['It\'s how the fields get a drink.', 'wash'], ['It\'s a reason to stay in bed.', 'excuse']]], night: ['Midge', 'Where does the sun go at night? Does it drown?', [['No. It goes behind a hill.', 'behind'], ['No. It\'s somebody else\'s turn to have it.', 'others'], ['No. It has a lie-down, the same as you.', 'rest']]], bird: ['Squib', 'What does a BIRD do?', [['It shouts at the morning, until the morning comes.', 'sing'], ['It falls, and then it changes its mind.', 'fall'], ['If it\'s a goose, don\'t look it in the eye.', 'goose']]] };
      const teach = asking.flatMap((k, i) => [{ who: child[k][0], say: child[k][1], voice: 's', made: true }, { menu: child[k][2].map(([label, v]) => ({ label, leave: true, then: [{ do: (S2) => { S2.flags['sky:' + k] = v; } }, i % 2 ? n0('Sorrow-Gathers-Stormlike writes it down on the back of a WANTED poster.') : n0('Both of the children look up. There\'s only the roof there, and the moon. They look for quite a long time.')] })) }]);
      return [
        ...(!met ? [{ say: 'Please come in, and mind the mat. That\'s the classroom. I\'m Sorrow-Gathers-Stormlike. My mother was a poet, and she had a bad day.', heart: 'chapter 1' }, { say: 'I teach the children from Divesse. They\'re very quick. They\'ve got nothing to be quick WITH, because all my books are under the sea.', made: true, learn: ['flood'] }]
          : q >= 4 ? [{ say: 'Midge has read your book nine times. She\'s asked for a sky for her birthday.' }] : [{ say: 'Sit anywhere. If it\'s wet, that\'s the front row.' }]),
        { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
          { label: 'I\'ve seen the sky. Could I help?', if: (S2) => !S2.quests.skylesson, then: [{ say: 'You\'ve SEEN it? I\'ve only seen pictures, and I drew them.', made: true }, { say: 'Would you take a lesson? They\'ve got four questions. They\'ve had them since Tuesday.', mood: 'pleased' }, { do: (S2, a) => a.setQuest('skylesson', 1) }] },
          { label: 'I\'ll take the lesson now.', if: (S2) => S2.quests.skylesson === 1, leave: true, then: [n0('You sit down in front of the easel. Two children look at you as if you might be edible.'), ...teach,
            { say: 'That\'s a whole lesson. I\'ve written down every word. If it was a book, I could teach it again next year, to people who haven\'t been born.', made: true, mark: ['stepwell'] }, { say: 'There are monks who bind books, in the coral library, under Stepwell. They\'re rats. I say that so you won\'t be surprised. They\'re very well spoken.' }, { do: (S2, a) => { a.give('skynotes'); a.setQuest('skylesson', 2); } }] },
          { label: 'Here\'s your new book.', if: (S2) => S2.quests.skylesson === 3, leave: true, then: [n0('She opens it, and smells it, and shuts it again. She has to take her glasses off, and she isn\'t wearing any.', { made: true }), { say: 'It\'s got a BOOKMARK.', mood: 'pleased' }, { who: 'Squib', say: 'Read the one about the bird!', voice: 's' }, n0('She reads the one about the bird. Then she reads it again, because Midge was late.'), { do: (S2, a) => { a.take('skybook'); a.setQuest('skylesson', 4); a.token('Somewhere there are two children who know what a bird does.'); a.earn(120); } }] },
          { label: 'Could you teach somebody to read?', if: (S2) => S2.quests.outsign === 1, leave: true, then: [n0('You tell her about the guard, and the sign.'), { say: 'He\'s been standing in front of the first thing that he\'d want to read? Oh, the poor man.', made: true }, { say: 'Give him this. It\'s got pictures. Tell him that he can move his lips, because everybody does, and that he isn\'t late. Nobody\'s late.' }, { do: (S2, a) => { a.give('signprimer'); a.setQuest('outsign', 2); } }] },
          alive('sorrow', { say: 'It feels like standing at the front with the chalk, and somebody asks you something that you don\'t know. Your heart goes.', made: true }, { say: 'And then you say, "Shall we find out?" That\'s all of it, I think. That\'s the whole of it.' }),
          { label: 'Leave.', leave: true }] }];
    }],
    shrug: 'I don\'t know. Isn\'t that nice? I\'ll put it on the list.',
    about: {
      flood: { heart: 'chapter 1', say: ['They pulled me on to a raft. The children asked them to. I was shouting about my books, and I\'m told that I was quite specific about which ones.'], learn: ['delvers'] },
      delvers: { heart: 'chapter 1', say: ['They saved my life. Then they had an argument about something else, and never mentioned it again. I thought that was very good manners.'] },
      divesse: { heart: 'chapter 1', say: ['The school was under the third arch. We had a stove, and a globe. It was a globe of Divesse, so it was mostly arches.'] },
      moonbelow: { made: true, say: ['I tell them that it\'s the real one, and the one upstairs is a copy. I\'ve no idea if that\'s true. But they stand up straighter.'] },
      drownedqueen: { made: true, say: ['She\'s younger than she looks. That\'s what I think. Nobody throws a thing across a room like that when they\'re grown up.'] },
      stepwell: { heart: 'chapter 11', say: ['The library is behind a door made of coral. They let you in if you\'ve brought them something to read. It\'s a very good rule.'] },
    } });
  for (const [id, x, name, skin, hair, top] of [['midge', 30, 'Midge', '#d8a888', '#5a3040', '#4fb4a8'], ['squib', 33, 'Squib', '#b98a78', '#d88a3a', '#c23c48']]) add({ id, map: 'blacksands', x, y: 14 + (id === 'squib' ? 1 : 0), dir: 3, name, look: { size: 's', skin, hair, top, legs: '#3a3048', cut: id === 'midge' ? 'bun' : 'tuft' },
    talk: id === 'midge' ? [(S) => (S.quests.skylesson >= 4 ? [{ say: 'I know what rain is. Ask me what rain is. I know.', made: true, mood: 'pleased' }] : S.flags.midgeAsked ? [{ say: 'Is it true that there isn\'t a lid?', made: true }] : [{ do: () => { S.flags.midgeAsked = true; } }, { say: 'Miss says that you come from the top. Is it true that there isn\'t a lid?', made: true }, n0('You think about that all the way to the other side of the mat.')])]
      : [(S) => (S.quests.skylesson >= 4 ? [{ say: 'When I\'m big I\'m going to be a BIRD.', made: true }] : [{ say: 'I can hold my breath for a HUNDRED. I had to.', made: true }])] });

  add({ id: 'odile', map: 'blacksands', x: 23, y: 18, dir: 3, name: 'Odile', when: (S) => !(S.quests.engine >= 3),
    look: { size: 'd', skin: '#c08a68', hair: '#3a2430', top: '#e8c050', legs: '#5a3a3a', apron: true, cut: 'bun', dress: true },
    talk: meet('odile', [
      { say: 'It\'s soup. I\'m sorry. I\'m Odile. I made crêpes, before all this, and I was famous for it as far as the second lamp.', made: true, mark: ['outpost'] },
      { say: 'Home was the mining village, down the Pulse Line. Then a man called Bay put a factory on it. The factory\'s gone now, but the engine\'s still going, and it won\'t let anybody sleep.', heart: 'the table', learn: ['ptolemy'] },
    ], (S) => ({ say: S.quests.engine === 1 ? 'Is it off? I can\'t hear it from here. But I can\'t hear it NOT being on, either.' : 'It\'s soup again. If you find an onion, say nothing, and walk towards me.' }), [
      { label: 'I could turn the engine off for you.', if: (S) => !S.quests.engine, then: [{ say: 'Would you? It\'s on the left as you go in. It\'s got three levers. The last man who tried it pulled the red one first.', made: true, mark: ['outpost', 'pulse'] }, { say: 'He\'s all right. He\'s just very startled, and it\'s been two weeks.' }, { do: (S, api) => api.setQuest('engine', 1) }] },
      { label: 'I\'ve dealt with the engine.', if: (S) => S.quests.engine === 2, leave: true, then: [(S) => [
        ...(S.flags.engineEnd === 'right' ? [{ say: 'You turned it off, and it said "thank you"? The ENGINE did? Well. I suppose that it wanted to go home as well.', made: true, mood: 'pleased' }] : S.flags.engineEnd === 'wrong' ? [{ say: 'So THAT was the bang. The soup jumped. I said to Whyspers, "That\'s either very good or very bad," and he said, "I\'ll get the bucket."', made: true }] : [{ say: 'You left it on? ... For the light. No, wait. You\'re right. I never once had light to cook by. I\'ll sleep with a scarf on.', made: true, mood: 'pleased' }]),
        { say: 'I\'m going home. I\'m going to need eggs. Don\'t ask me where I get eggs. Come and see me, and the first one\'s free.' }, n0('She hands her ladle to the nearest Hound, and walks off towards the tunnel with her sleeves already rolled up.'),
        { do: (S2, api) => { api.setQuest('engine', 3); api.earn(150); } }]] },
      alive('odile', { say: 'It feels like butter, just before it burns. You\'ve got to be looking right at it. If you look away to see if you\'re happy, it\'s gone brown.', made: true }),
      { label: 'Could I have some soup?', then: [(S, api) => { if (!S.flags.soup) { S.flags.soup = true; api.heal(1); return [n0('It\'s hot, and it\'s grey, and there\'s a carrot in it. It\'s only one carrot. She\'s given it to you.'), { say: 'Don\'t tell the others.' }]; } return [n0('It\'s hot, and it\'s grey. There isn\'t a carrot this time.')]; }] },
    ]),
    shrug: 'I don\'t know, dear. Is it something that you can fry?',
    about: {
      outpost: { heart: 'the table', say: ['It was a mining village. We had one street, and a band. People came down from Grip on a Sunday, for the crêpes.', 'Then there was a fence, and it had writing on it that made your teeth hurt.'] },
      ptolemy: { heart: 'chapter 7', say: ['He sells guns. I never met him. He sent a man made of brass, who stamped on people.', 'He put CHILDREN on those trolleys. If he comes back, I\'ve got a very heavy pan.'] },
      drownedqueen: { made: true, say: ['I\'d cook for her. I would. You can\'t drown a town on a full stomach.'] },
      grip: { heart: 'chapter 8', say: ['They had a ceiling that sang. You could hear it from my stall, when the wind was right. There wasn\'t any wind. You know what I mean.'] },
    } });
  add({ id: 'odilehome', map: 'outpost', x: 33, y: 24, dir: 0, name: 'Odile', when: (S) => S.quests.engine >= 3, look: { size: 'd', skin: '#c08a68', hair: '#3a2430', top: '#e8c050', legs: '#5a3a3a', apron: true, cut: 'bun', dress: true },
    talk: [(S) => [S.flags.engineEnd === 'left' ? { say: 'Look at that LIGHT. I can see what I\'m doing. I\'ve been making them wrong for thirty years!', made: true, mood: 'pleased' } : { say: 'Listen to that. That\'s nothing at all, that is. That\'s the best noise we\'ve ever had.', made: true, mood: 'pleased' }, { menu: [
      { label: 'I\'ll have my free one.', if: (S2) => !S2.flags.crepe, then: [n0('It\'s thin, and it\'s gold, and it\'s got sugar on it, and something that you hope is a lemon. You sit down on an old rail, and you don\'t think about anything until it\'s finished.'), { do: (S2, api) => { S2.flags.crepe = true; api.heal(2); api.token('That was a very, very good crêpe.'); } }] },
      { label: 'A crêpe, please. (12 copper)', if: (S2) => S2.flags.crepe, then: [(S2, api) => (api.pay(12) ? [n0('It\'s as good as the first one. That shouldn\'t be possible, and she knows it.')] : [{ say: 'It\'s twelve copper. If you haven\'t got it, you can sit there and smell.' }])] },
      { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]],
    shrug: 'I don\'t know, dear. Hold this whisk.',
    about: { outpost: { made: true, say: ['Four families have come home so far. One of them\'s brought back the tuba. I didn\'t ask them to.'] }, grip: { made: true, say: ['They\'ve started coming down on Sundays again. There are only three of them. They bring a stool.'] } } });

  // The four who were called Bob. Pamplemouse called them to a new name, and it was Robert.
  const rob = (id, map, x, y, dir, look, first, again, extra, about) => add({ id, map, x, y, dir, name: 'Robert', look, talk: meet(id, [].concat(first), again, extra), shrug: 'I don\'t know. I used to know everything. It was all moon.', about: { roberts: about, moonbelow: { made: true, say: ['It\'s a rock. It\'s a very good rock. I say good evening to it, and I don\'t need it to answer.'] } } });
  rob('robtent', 'blacksands', 11, 13, 0, { size: 'l', skin: '#d8a888', hair: '#6a4a30', top: '#4a6a8a', legs: '#4a3a30', beard: '#6a4a30' }, [{ say: 'Is this a pole, or is it a peg? I\'m Robert. I put up tents. They come down again, but I think that\'s the sand.', made: true, learn: ['roberts'] }],
    { say: 'It stayed up for a whole HOUR yesterday.' }, [post('tents', [{ say: 'My good boots! It\'s from my mum! She says ... she says that I never could put up a tent.', mood: 'pleased', made: true }, n0('He reads it twice, and then he goes and stands in the tent for a minute. The tent falls down on him. He doesn\'t come out straight away.')], [{ say: 'No, I don\'t think that\'s me. My mum\'d start with my feet.', made: true }])],
    { heart: 'the epilogue', say: ['There were thirteen of us once, and we were all called Bob. We followed a man, because he had a lovely voice.', 'Then a blind man with no trousers told us to stop. He called us Robert, and he said not to follow him, either. So we didn\'t. I\'ve been putting up tents.'], learn: ['delvers'] });
  rob('robmoth', 'moonstreet', 25, 19, 0, { size: 'm', skin: '#c89878', hair: '#2c2028', top: '#8a6a9a', legs: '#3a3048', cut: 'swept', deep: { mothy: true } }, [{ say: 'Shh. They\'ve just settled. I\'m Robert. I\'m only standing here, really. Somebody ought to.', made: true, learn: ['roberts', 'vent'] }, { say: 'They were Vent\'s. He died in the winter, before the flood. I\'ve been giving them jam.', heart: 'chapter 5' }],
    (S) => ({ say: S.quests.moths >= 3 ? (S.flags.mothEnd === 'free' ? 'They come back at night, you know. Not all of them. They sit on the tent, and they look in.' : S.flags.mothEnd === 'robert' ? 'I\'ve given them all names. It was quick. I called them all Robert.' : 'He writes to me, about the moths. It\'s all in purple.') : 'That one\'s bitten me. I expect that it was my fault.' }), [
      { label: 'What\'s going to happen to them?', if: (S) => !S.quests.moths, then: [{ say: 'I don\'t know. I can\'t just let them go, and I can\'t just keep them. They weren\'t MINE.', made: true }, { say: 'Devlin knew him. He\'s over by the lamp, and he\'s generally awake by the evening. And there\'s a man at Grip Station who knows about moths. Would you ask them? I\'m not good at asking.', mark: ['grip'] }, { do: (S, api) => api.setQuest('moths', 1) }] },
      post('moths', [n0('He doesn\'t say anything. He\'s crying, and there\'s a moth on his sleeve, and he\'s holding very still so as not to upset it.', { made: true }), { say: 'It\'s from my sister. She wants to know if I still cry at insects.' }], [{ say: 'That isn\'t me. I\'d know. I\'d be crying.', made: true }])],
    { heart: 'the epilogue', say: ['There are eight of us who are called Robert. Four of us have still got skin.', 'The other four sing. They\'re nice. You just have to not look at them all at once.'], mark: ['stepwell'] });
  rob('robcask', 'brownhollow', 27, 22, 2, { size: 'd', skin: '#b88a70', hair: '#a03a28', top: '#6a4a3c', legs: '#3a2a2a', beard: '#a03a28', apron: true }, [{ say: 'Barrels! You can trust a barrel. It never once told ME that the moon was a metaphor. I\'m Robert.', made: true, learn: ['roberts', 'moonbelow'] }],
    { say: 'I\'ve got two barrels, and I love them both the same.' }, [post('cask', [{ say: 'I DO owe him for a barrel! He\'s found me! He\'s only gone and found me!', mood: 'pleased', made: true }, { say: 'Eleven years, I\'ve owed for that. I thought nobody knew that I was alive.' }], [{ say: 'No. Whoever wrote that\'s being NICE. Nobody who knows me would start off nice.', made: true }])],
    { made: true, say: ['I liked being a Bob. You didn\'t have to think. And then I had a think, and I didn\'t like it.', 'Robert\'s a better name for a cooper. There\'s more of it.'] });
  rob('robpost', 'outpost', 29, 26, 1, { size: 's', skin: '#e0b898', hair: '#e0b050', top: '#5a8a6a', legs: '#3a4a3a', cap: true, hat: 'cap', hatCol: '#5a8a6a', scarf: '#c23c48' }, [{ say: 'I\'m going home. I\'m only having a sit down first. I\'m Robert. I\'ve been going home since the flood.', made: true, learn: ['roberts'] }],
    { say: 'I\'ll go in a minute.' }, [post('post', [{ say: 'She says I said that I\'d be home by the weekend. ... I DID say that. She says that I never said WHICH.', made: true }, { say: 'She\'s left a light on. It says so. She\'s left it on this whole time.' }, n0('He stands up. Then he sits down again, but it\'s only to do up his boots.')], [{ say: 'I wish it was. But I don\'t think I know them.', made: true }])],
    { made: true, say: ['I was the youngest Bob. I carried a stone up to the gate, and shouted, and they let everybody in. That was the best day I ever had, and I\'d got it all wrong.', 'If I go home, I\'ll have to tell it. I\'m working out how it goes.'] });

  add({ id: 'devlin', map: 'moonstreet', x: 22, y: 14, dir: 0, name: 'Devlin', look: { size: 'm', skin: '#d09078', hair: '#9a8a90', top: '#7a3040', legs: '#3a2c38', beard: '#9a8a90' },
    talk: meet('devlin', [
      { say: 'Careful! That lamp\'s asleep. ... No. It\'s me. I\'m Devlin. I was in charge of Divesse, and I lost it.', heart: 'chapter 1', learn: ['delvers'] },
      { say: 'I put it down for one minute.' },
    ], { say: 'I\'ve had one drink today. It\'s been a long one.' }, [
      { label: 'What would Vent have wanted, for his moths?', if: (S) => S.quests.moths === 1 && !S.flags['vent:devlin'], then: [{ say: 'Vent? He\'d say, "Shut the tent, you\'re letting them out!" Twenty years, I knew him, and I never heard him say anything else.', made: true }, { say: 'But he never sold the good ones. People asked. He\'d say that it was poorly, or that it bit. He just didn\'t like to be in there on his own.' }, { do: (S, api) => { S.flags['vent:devlin'] = true; if (S.flags['vent:frumious']) api.setQuest('moths', 2); } }] },
      { label: 'Do you need any help?', then: [{ say: 'Sorrow\'s asked me to come and do a lesson, on boats. I said that I\'d think about it.', made: true }, { say: 'I carried her out, you know. On my back, the whole way across the sand. I keep forgetting that I did that one.', heart: 'chapter 3' }] },
    ]),
    shrug: 'I was there, and I\'ve no idea.',
    about: {
      divesse: { heart: 'chapter 1', say: ['Thirty families. I can still say all the names. I do it instead of sleeping.'] }, vent: { heart: 'chapter 5', say: ['He wasn\'t a nice man. He\'d have sold you a moth with a wing stuck on. But he held those cages over his head for a mile.'] },
      delvers: { heart: 'chapter 1', say: ['I hired them. I\'d like that to be remembered, some days. Other days I say it was somebody else.', 'One of them wore a Hound\'s badge that wasn\'t hers. At the end, the old Hounds came up out of the ground and stood next to her. So I suppose it was.'] },
      flood: { heart: 'chapter 1', say: ['I warned people about strangers in cloaks. I warned them three times. I was holding on to a wall each time, so it may not have come across.'] }, blacksands: { made: true, say: ['Most of Divesse is out there. I go and stand near them. I don\'t go up to the fire yet.'] },
    } });

  add({ id: 'ladle', map: 'moonstreet', x: 14, y: 23, dir: 0, name: 'Spoon seller', look: { size: 'm', skin: '#a87858', hair: '#2c2028', top: '#4a8a80', legs: '#3a3040', apron: true, beard: '#2c2028', hat: 'cap', hatCol: '#e8dcc0' },
    talk: meet('ladle', [{ say: 'Spoons! Large spoons! You\'ll say, "When would I ever need one that big?" And then it\'ll be THEN, and you won\'t have one!', heart: 'the table' }], { say: 'You came back! They always come back, after the first soup.' }, [
      { label: 'I\'ll have a very large spoon. (40 copper)', if: (S, api) => !api.has('bigspoon'), then: [(S, api) => api.buy('bigspoon', 40), (S, api) => (api.has('bigspoon') ? [{ say: 'You won\'t regret it. If you do, it\'s also a very good paddle.', made: true }] : [])] },
      { label: 'Who buys these?', then: [{ say: 'I sold one to a Hound, before the trouble. She scooped a toad\'s eye out with it. She came all the way back to tell me. That\'s what it\'s all for.', heart: 'chapter 2' }] },
    ]),
    shrug: 'I don\'t know, but I bet you could stir it.',
    about: { moonbeneath: { heart: 'chapter 3', say: ['It\'s a good pitch. You\'ve got the temple up there, and the gate down there, and everybody\'s hungry in between.', 'A tower fell on the stall next door. He\'s all right. He was at the back, looking for change.'] }, brownhollow: { made: true, say: ['They don\'t buy spoons in the Hollow. They\'ve got the one between them, and they\'re proud of it.'] } } });

  add({ id: 'franking', map: 'moonstreet', x: 22, y: 27, dir: 0, name: 'Postwoman', look: { size: 'm', skin: '#e0b090', hair: '#c05a30', top: '#3a5a9a', legs: '#2c3450', hat: 'cap', hatCol: '#3a5a9a', cut: 'long' },
    talk: [(S) => { const q = S.quests.roberts || 0, met = S.flags['met:franking']; S.flags['met:franking'] = true; return [
      ...(q >= 3 ? [{ say: 'I had a letter for a Margaret today. There\'s only one Margaret. I nearly wept.', made: true }] : q === 1 ? [{ say: `How are you getting on? You\'ve got ${6 - posted(S)} to go. The first line\'s generally a clue.`, made: true }]
        : met ? [{ say: 'I walk forty miles a week, and all of it\'s down.' }] : [{ say: 'Post! It\'s late. It\'s all late. There used to be a train for this, and now there\'s my legs.', made: true, learn: ['pulsetrain'] }]),
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'What\'s in the sack?', if: (S2) => !S2.quests.roberts, then: [{ say: 'Letters for ROBERT. That\'s all it says. "Robert, the Heart." I shouted it in the street, and four people came, and none of them could read the others\' faces.', made: true, learn: ['roberts'] }, { say: 'I read the first lines, and nothing else. I\'ve got standards. Would you take them round? You look like somebody who meets people.' }, { do: (S2, api) => { api.give('postsack'); api.setQuest('roberts', 1); } }] },
        { label: 'That\'s all of the letters.', if: (S2) => S2.quests.roberts === 2, leave: true, then: [{ say: 'All SIX? Even the wet one?', mood: 'pleased', made: true }, n0('She takes out a small brass stamp, and she stamps the back of your hand. It says DELIVERED.'), { say: 'That\'s the best thing I\'ve got. It means that somebody was at home.' }, { do: (S2, api) => { api.setQuest('roberts', 3); api.earn(220); api.token('Six letters got to where they were going.'); } }] },
        { label: 'Leave.', leave: true }] }]; }],
    shrug: 'It\'s not addressed to me, so I haven\'t read it.',
    about: { pulsetrain: { heart: 'chapter 4', say: ['They built a railway through the whole of the Heart. It was going to take ten minutes to get from anywhere to anywhere.', 'It went through some things that you shouldn\'t go through. The man in charge was called Aramos. He\'s dead. That\'s what it says on his post.'], mark: ['pulse'] }, stepwell: { made: true, say: ['I deliver there on a Thursday. They drip on the receipt.'] }, grip: { heart: 'chapter 8', say: ['There were a lot more names on that round, once. I still walk past all the doors.'] }, brownhollow: { made: true, say: ['Three beggars live by the duckboards. If you give them a coin, they give you a screw. I\'ve got nine now. I\'m building up to something.'] } } });

  // ------------------------------------------ the ones who were here before
  // Medulla, Pamplemouse and Ynneth. What they say is in the book, word for word. What they look like is a guess, where the book doesn't say.
  add({ id: 'medulla', map: 'moontemple', x: 19, y: 13, dir: 0, name: 'Medulla', drowned: true, look: { size: 'm', skin: '#e4c4b4', hair: '#3a1c28', top: '#8a1c34', legs: '#3a1420', robe: true, cut: 'long', deep: { antlers: true } },
    talk: [(S) => { const met = S.flags['met:medulla'], q = S.quests.sixstones || 0; S.flags['met:medulla'] = true; return [
      ...(met ? [n0('Medulla is on a ladder, with a bucket. She waves a brush at you, and red ribbons float round her elbow, like something underwater.', { made: true })] : [
        n0('A woman is sweeping up stained glass. Two great antlers of white coral grow up from her shoulders, and she\'s hung a tea towel on one of them. Somebody\'s told you about her. This is Medulla.', { heart: 'chapter 13', learn: ['delvers', 'sixth'] }), book('I\'ll take over this temple.', 'the epilogue'), n0('It doesn\'t sound like boasting. It sounds like somebody who\'s looked at the roof, and knows how much it\'s going to cost.', { made: true })]),
      { menu: [
        { label: 'Is it safe in here?', then: [book('Don\'t worry', 'the epilogue'), n0('A piece of the ceiling comes down behind her. She moves the bucket a little to the left.', { made: true })] },
        { label: 'What happened to the woman who ran the temple?', then: [n0('Medulla looks at the place by the altar where the floor\'s cleaner than the rest. Sister Arielle finished the ritual with a piece of window in her. She was going to tell Medulla something, about where Medulla came from, and then she didn\'t.', { heart: 'the epilogue' }), n0('She sweeps for a while. You sweep as well. It seems like the thing to do.', { made: true })] },
        { label: 'Did it work? All of it?', then: [book('Yeah', 'the epilogue'), n0('She looks at the one pillar that\'s still up, and at the floor beside it. There was a heap of ash there, and it isn\'t there now.', { heart: 'the epilogue' }), book('It worked.', 'the epilogue')] },
        ...(q >= 3 ? [{ label: 'The seventh one\'s lit.', then: [n0('She\'s already seen it. She\'s got her hand over her mouth, and the light\'s all over the antlers, and for a moment she looks about eight.', { made: true }), book('Cool', 'chapter 13')] }] : []),
        { label: 'Leave.', leave: true }] }]; }] });
  add({ id: 'pamplemouse', map: 'moonstreet', x: 26, y: 24, dir: 3, name: 'Pamplemouse', drowned: true, look: { size: 'xl', skin: '#e8d4cc', hair: '#d8ccc8', top: '#5a6a8a', legs: '#5a6a8a', robe: true, cut: 'bald', beard: '#d8ccc8', deep: { blind: true } },
    talk: [(S) => { const met = S.flags['met:pamplemouse']; S.flags['met:pamplemouse'] = true; return [
      ...(met ? [n0('Pamplemouse is still talking to the wall. He\'s got a new blanket.', { made: true })] : [n0('An enormous, pale man is preaching to a wall. His skin\'s covered in small scars, like stars. He\'s got a blanket on, because somebody was kind. This is Pamplemouse. He can only see things when they\'re wet, and it\'s a dry wall.', { heart: 'the epilogue', learn: ['delvers'] })]),
      book('You must live your own lives,', 'the epilogue'), book('Discover for yourselves the truest nature of things...', 'the epilogue'),
      { menu: [
        { label: 'There\'s nobody there.', then: [n0('He turns, and he faces entirely the wrong way, and he nods to somebody who isn\'t you.', { heart: 'the epilogue' }), book('Did it work?', 'the epilogue')] },
        { label: 'Tell me about the moon.', then: [book('She is an unfeeling, uncaring force of rock and gravity. And that is her power.', 'the epilogue'), n0('He says it as if it\'s the most comforting thing that anybody\'s ever told him.', { made: true })] },
        { label: 'Splash some water on yourself.', then: [n0('You find a puddle, and you flick some of it on your face. His whole head comes up. For a moment he can see you, every bit of you, and he smiles as if you\'re a very good view.', { made: true })] },
        { label: 'Listen for a while.', then: [book('We cannot be held in the orbit of man. We must move forward on our own orbits, drawn by the forces of nature.', 'the epilogue'), n0('You came to hear a man talk to a wall. By the end, you feel sorry for anybody who isn\'t the wall.', { made: true })] },
        { label: 'Leave.', leave: true }] }]; }] });
  add({ id: 'ynneth', map: 'coralstair', x: 7, y: 21, dir: 1, name: 'Ynneth', drowned: true, look: { size: 'm', skin: '#b8a0b4', hair: '#4a5a8a', top: '#3a4a6a', legs: '#2c2c40', ears: true, cut: 'long', scarf: '#2c8a70' },
    talk: [(S) => { const met = S.flags['met:ynneth']; S.flags['met:ynneth'] = true; return [
      ...(met ? [n0('Ynneth moves up a bit, so that you can sit down. She moves something else up as well, and you can\'t see it.', { made: true })] : [n0('A woman is sitting on the stairs, with her feet in a rock pool. She has a mark burned into her palm. She\'s holding a lead made of glowing kelp, and there\'s nothing on the end of it. This is Ynneth.', { heart: 'the epilogue', learn: ['delvers', 'drownedqueen'] }), n0('The lead goes tight, as if something\'s sat up to look at you.', { made: true })]),
      { menu: [
        { label: 'Say hello to whatever\'s on the lead.', then: [n0('You hold out your hand, low down, as you would to a dog. Something cold and made of coral puts itself into it, very politely.', { made: true }), book('Hey, Tevin.', 'chapter 13'), n0('She isn\'t talking to you. But she\'s pleased with you.', { made: true })] },
        { label: 'Are you waiting for somebody?', then: [n0('She looks down the stairs, to where the Drowned Queen is. She rubs the mark on her palm. It\'s an old scar now, more than anything. It itches just the same.', { heart: 'the epilogue' }), book('Damn,', 'chapter 11')] },
        { label: 'Sit with them for a bit.', then: [n0('Nobody says anything. Small blue crabs go by. After a while, a weight that isn\'t there settles down across your feet.', { made: true }), (S2, api) => { if (S2.flags.tevinsat) return []; S2.flags.tevinsat = true; api.token('You sat on some stairs with somebody.'); return []; }] },
        { label: 'Leave.', leave: true }] }]; }] });

  add({ id: 'acolyte', map: 'moontemple', x: 15, y: 21, dir: 0, name: 'Acolyte', look: { size: 'm', skin: '#d8b8a8', hair: '#4a3a4a', top: '#c8d0e8', legs: '#8a94b8', robe: true, deep: { tallhat: '#3a4a8a' } },
    talk: meet('acolyte', [
      { say: 'What needeth thou? If it\'th a bleththing, we\'re out of bleththingth. If it\'th a bucket, there\'th a queue.', heart: 'chapter 3', learn: ['sixth'] },
      { say: 'Only one of the pillarth ith left. We\'re calling it "the pillar."', made: true },
    ], (S) => ({ say: S.quests.sixstones >= 3 ? 'Thtanding next to it, I don\'t feel tho tall. It\'th very rethtful.' : 'I\'m thtill wearing the hat. People like to know where I am.' }), [
      { label: 'What\'s that wall of light?', if: (S) => !S.quests.sixstones, then: [
        { say: 'That\'th the ward. Thickth rune thtoneth hold it up. It kept the Queen out, and then nobody could turn it off. The altar\'th in there, and tho are my good thandalth.', heart: 'chapter 13' },
        { say: 'A thtone will only let go for thomebody who hath itth virtue. There are thickth: grathe, community, vigilanthe, thagathity, enduranthe and fury. We\'ve all had a go. The betht that anybody managed wath one and a half.', heart: 'the table' },
        n0('Six virtues: grace, community, vigilance, sagacity, endurance and fury. It seems that you get them by doing things for people. There\'s a lot to do down here.'),
        { do: (S, api) => api.setQuest('sixstones', 1) } ] },
      { label: 'What\'s a sagacity?', if: (S) => S.quests.sixstones === 1, then: [{ say: 'It\'th being withe, and knowing when to thtop talking. I haven\'t got it.', made: true }] },
      asks({ say: 'What do you bring for the Goddeth? The latht perthon brought bandageth.', heart: 'chapter 3' }, ['Nothing. I\'m sorry.', { say: 'That\'th all right. Thye hath got a great deal of nothing. Thye\'ll put it with the otherth.', made: true }], ['A song.', { say: 'You may thing it quietly. The rethd of the roof ith lithtening.', made: true }], ['Myself, I suppose.', { say: 'A GREATER offering! Oh, thye likethd thothe. Go and hold the other end of that ladder.', mood: 'pleased', made: true }]),
    ]),
    shrug: 'That\'th a mythtery. We\'ve got a book of them, but it\'th behind the ward.',
    about: {
      sixth: { heart: 'the table', say: ['Grathe, community, vigilanthe, thagathity, enduranthe, and fury. Fury ith the one that people athk about.', 'There uthed to be a theventh. It got left out of the book. Thomebody found it, and he thaid that it wath TRANTHITION. He wath a pillar of the temple, by the end.'] },
      moonbeneath: { heart: 'chapter 13', say: ['The Queen thqueethed it. The tower went into the thtreet, and the windowth went everywhere elthe. But it\'th thtill a temple. It\'th jutht got more moon in it.'] },
      moonbelow: { made: true, say: ['Thye wath covered up on the night of the flood, and then the cloudth parted, and thye wath full. Thye hathn\'t gone down thinthe. I think that thye\'th keeping an eye on uth.'] },
      delvers: { heart: 'chapter 13', say: ['One of them died holding up that pillar. He wath the vaineth man I ever met. I put a flower there on Tuethdayth.'] },
    } });

  // ----------------------------------------------------------- Brown Hollow
  add({ id: 'borealis', map: 'brownhollow', x: 23, y: 20, dir: 0, name: 'Sergeant Borealis', look: { size: 'xl', skin: '#b08858', hair: '#4a3028', top: '#5a3a30', legs: '#3a2828', cut: 'bald', deep: { gnoll: true } },
    talk: [(S) => { const q = S.quests.hollowbar || 0, met = S.flags['met:borealis']; S.flags['met:borealis'] = true; return [
      ...(q >= 3 ? [{ say: 'Full house. There isn\'t a house. What are you having?', made: true }] : met ? [{ say: 'What the hell are you doing in my office? ... It\'s that puddle. That\'s the office.', heart: 'chapter 4' }]
        : [{ say: 'What the hell are you doing in my office?', heart: 'chapter 4' }, n0('There isn\'t an office. There\'s a plank on two barrels, in the mud, with a very large gnoll behind it. He\'s got a pile of paperwork, and there\'s a stone on top to stop it blowing away.', { heart: 'the table' }), { say: 'Sergeant Borealis. This was the best bar in the Heart. Some people came in for a quiet drink, and now it\'s a view.' }]),
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'When do you open?', if: (S2) => !S2.quests.hollowbar, then: [{ say: 'When I\'ve got brandy, and I\'ve got music. I had the best brandy there was. It\'s called The Best Brandy. There were three bottles in the cellar of the Broken Drum, in Divesse.', made: true, mark: ['divesse'] }, { say: 'And that boy over there had a lute, until a man in a suit of armour hit my bar with it. Everybody bought him a drink. I\'ve thought about it since. It wasn\'t our best night.', heart: 'chapter 4' }, { say: 'Get me both, and I\'ll open. Dear God, get out of my office.' }, { do: (S2, api) => { api.setQuest('hollowbar', 1); if (S2.flags['bar:brandy'] && S2.flags['bar:lute']) api.setQuest('hollowbar', 2); } }] },
        { label: 'Here\'s the brandy, and here\'s a lute.', if: (S2) => S2.quests.hollowbar === 2, leave: true, then: [
          n0('He looks at the bottles. He looks at the lute. He picks up the whole pile of paperwork, and he puts it in a barrel, and he puts the lid on.', { made: true }), { say: 'Tell people. We\'re open.' }, { do: (S2, api) => { api.take('bestbrandy'); api.take('oldlute'); api.untilDark(); } },
          n0('By the time the lamps are lit, half the town\'s standing in the mud. Philip holds the lute as if it were an egg. He plays the wrong note, and then a different wrong note. After that, he plays a tune.', { fx: 'badlute', made: true }), n0('Nobody cheers. They stop talking, which is better.'), { say: 'You. You got us here. What are we drinking to?' },
          { menu: [['People who aren\'t here.', 'absent', 'It goes very quiet. Somebody says a name, and then somebody else does. It takes a while to get round everybody, and nobody hurries it.'], ['The roof.', 'roof', 'Everybody looks up. There isn\'t one. "THE ROOF!" they all shout, and a goat falls over.'], ['Philip.', 'philip', 'Philip goes red, and then he goes white. Four hundred people say his name. He plays it again, and this time there\'s only one wrong note, and everybody waits for it.']].map(([label, v, say]) => ({ label, leave: true, then: [{ do: (S2) => { S2.flags.toast = v; } }, n0(say, { made: true })] })) },
          { do: (S2, api) => { api.setQuest('hollowbar', 3); api.earn(200); } } ] },
        { label: 'A small brandy. (15 copper)', if: (S2) => S2.quests.hollowbar >= 3, then: [(S2, api) => (api.pay(15) ? [n0(S2.race === 'munchkin' ? 'It does nothing at all for you. It tastes of plums and varnish. You still feel that you\'ve been somewhere.' : 'It tastes of plums and varnish. For a moment, you can remember every nice kitchen that you\'ve ever been in.')] : [{ say: 'Fifteen. It\'s The BEST Brandy. It isn\'t The Cheap Brandy.' }])] },
        alive('borealis', { say: 'What sort of a question\'s that? It\'s paperwork. You fill it in, and there\'s more, and nobody ever comes and says that you\'re finished.', made: true }, { say: 'And then some idiot sits down across the desk from you, and says something funny. And you wouldn\'t have been there, if it wasn\'t for the paperwork.' }),
        { label: 'Leave.', leave: true }] }]; }],
    shrug: 'Is that a question about drinks? Then no.',
    about: {
      delvers: { heart: 'chapter 4', say: ['I gave them a key, and I told them to get out of my office. Then there was a fight, and then there was a fire, and then I didn\'t have an office.', 'I\'m not angry. I\'ve got a list, and they\'re on it, and I\'m not angry.'] }, ptolemy: { heart: 'chapter 4', say: ['I look after things for him, and he doesn\'t blow up my bar. It was a good arrangement. I\'m thinking of ending it.'] },
      brownhollow: { heart: 'chapter 4', say: ['It\'s mud. If you stand still, it\'s your mud. That\'s the whole of the law down here.'] }, divesse: { made: true, say: ['The landlord of the Broken Drum was the only man I ever let win at cards. I heard that he got out. I heard that he went UP.'] },
      vent: { heart: 'chapter 5', say: ['He owed me for a window. He paid me in moths.'] },
    } });
  add({ id: 'philip', map: 'brownhollow', x: 20, y: 22, dir: 0, name: 'Philip', look: { size: 'm', skin: '#e8c0a8', hair: '#c88a4a', top: '#4a8a6a', legs: '#6a4a3a', cut: 'swept', scarf: '#e8c050' },
    talk: [(S) => (S.quests.hollowbar >= 3 ? [{ say: 'Somebody HUMMED it. In the street. I followed them for a mile. I didn\'t say anything. I just wanted to be near it.', mood: 'pleased', made: true }] : S.flags['met:philip'] ? [{ say: 'Da, da, dum. ... Da, da, dee? No. Dum.', made: true }]
      : [{ do: () => { S.flags['met:philip'] = true; } }, { say: 'I\'m Philip. I\'m a bard. I haven\'t got a lute at the moment, so I\'m just sort of standing near where the music would be.', heart: 'the table' }, { say: 'A knight broke it. Everybody clapped. It\'s the only time that I\'ve ever been clapped.', heart: 'chapter 4' }]), { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'What were you playing, when he broke it?', then: [{ say: 'It was a love song. It\'s called "Mud."', made: true }] }, { label: 'Leave.', leave: true }] }],
    shrug: 'I don\'t know. It might rhyme with something, though.', about: { brownhollow: { made: true, say: ['I was born here. I\'ve tried to rhyme it with something. There\'s only "wallow."'] }, delvers: { heart: 'chapter 4', say: ['I saw him the other day, the knight. He hasn\'t got the armour now. He was talking to a wall. I was going to say something. I gave him my blanket instead.'] } } });
  add({ id: 'barmaid', map: 'brownhollow', x: 26, y: 23, dir: 0, name: 'Barmaid', look: { size: 'm', skin: '#d8a080', hair: '#7a2c30', top: '#e0d4c0', legs: '#5a3040', apron: true, cut: 'long', dress: true },
    talk: meet('barmaid', [{ say: 'Mind the bar, it wobbles. There are two of us. My sister\'s gone to find a third tankard.', heart: 'the table' }], { say: 'I wash these with a clean rag now. It\'s a fresh start.' }, [
      alive('barmaid', { say: 'You know when you\'ve carried six drinks across a full room, and nobody\'s bumped you, and you put them down, and you\'ve not spilled a drop?', made: true }, { say: 'And nobody saw. But YOU saw. It feels like that, on a good day. The rest of the time it feels like the drinks.' }),
      { label: 'Did you see the fire?', then: [{ say: 'I said I\'d buy them all a round if they smashed that boy\'s lute. I was being funny. Then it all went a bit further than that.', heart: 'chapter 4' }, { say: 'So I\'ve said sorry to Philip. He said that it was the best review he\'d ever had.', made: true }] },
    ]), shrug: 'I just carry it. I don\'t know what\'s in it.', about: { brownhollow: { made: true, say: ['You get used to the smell. I don\'t know when it happens. One day you go somewhere nice, and it smells of nothing, and you think, "What\'s wrong with this place?"'] }, moonbeneath: { made: true, say: ['The woman with the antlers comes down for a drink on a Friday. She has to come in sideways.'] } } });
  add({ id: 'butcher', map: 'brownhollow', x: 6, y: 9, dir: 0, name: 'Butcher', look: { size: 'l', skin: '#c08a78', hair: '#2c2028', top: '#d8c8c0', legs: '#4a3038', apron: true, cut: 'bald', moustache: '#2c2028' },
    talk: [n0('He doesn\'t say anything. He never has. He looks at you, and at the block, and back at you, as if he\'s wondering what you\'d weigh.', { heart: 'the table' }), n0('Then he cuts the end off a sausage, and holds it out on the point of the knife. It\'s delicious. He nods, once. You feel that you\'ve been introduced.', { made: true })] });
  const begging = [n0('Three people are sitting in a row, in the same blanket. They hold out one hand each. None of them say anything.', { heart: 'chapter 3' }), { menu: [
      { label: 'Give them a coin. (1 copper)', then: [(S, api) => { if (!api.pay(1)) return [n0('You haven\'t got one. The middle one gives YOU a coin.')]; const n = S.flags.screws = (S.flags.screws || 0) + 1; return [n0(n === 1 ? 'The one on the left takes it. The one on the right gives you a screw. It\'s a good screw.' : n < 5 ? `The one on the right gives you another screw. That\'s ${['', 'one', 'two', 'three', 'four'][n]}.` : n === 5 ? 'The one on the right gives you a fifth screw. Then all three of them lean forward, and point at your left boot. The heel\'s loose. You need five screws to mend it.' : 'They shake their heads, and give you the coin back. You\'re finished.', { heart: 'chapter 3' }), ...(n === 5 ? [(S2, a) => { a.token('Somebody noticed your boot.'); return []; }] : n > 5 ? [(S2, a) => { a.earn(1); return []; }] : [])]; }] },
      { label: 'Leave.', leave: true }] }];
  [14, 15, 16].forEach((y, i) => add({ id: 'beggar' + (i + 1), map: 'brownhollow', x: 4, y, dir: 1, name: 'Three beggars', look: { size: 'dms'[i], skin: ['#a88a88', '#c0948a', '#8a6a70'][i], hair: '#6a5a60', top: '#5a4a4a', legs: '#3a3034', robe: true, deep: { hood: '#5a4a4a' } }, talk: begging }));

  // -------------------------------------------------------- the line, west
  const guardLook = { size: 'l', skin: '#d0a088', hair: '#4a3a38', top: '#5a5a48', legs: '#3a3a30', deep: { kettle: '#8a8a70' } };
  add({ id: 'tully', map: 'outpost', x: 22, y: 25, dir: 0, name: 'Guard', look: guardLook, when: (S) => !(S.quests.outsign >= 3),
    talk: [(S) => { const q = S.quests.outsign || 0, met = S.flags['met:tully']; S.flags['met:tully'] = true; return [
      ...(met ? [{ say: S.flags.signLie ? 'It says that I\'m doing very well. You told me. I\'ve been standing up straighter.' : 'Halt! Oh, it\'s you. State your business. You don\'t have to, but I like it when people do.', made: true }] : [{ say: 'Halt! State your business! I\'m guarding the factory. It\'s been very quiet. I think it\'s because I\'m so good at it.', made: true }, n0('There\'s nobody in the factory. There\'s nobody anywhere. There\'s a large sign behind him.'), { say: 'They put that sign up on the last day. It\'ll be the rules, I expect. I can\'t read, but I\'ve been keeping it clean.', heart: 'chapter 7' }]),
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'Have you read the sign?', if: (S2) => !S2.quests.outsign, then: [{ say: 'I can\'t read. A Hound came through once, and she said she hoped I\'d get to learn, one day. She didn\'t even want anything. I had to tell her to bugger off, because I was going to cry.', heart: 'chapter 7' }, n0('You look at the sign. It says: "THIS FACTORY IS CLOSED. EVERYBODY CAN GO HOME."', { made: true }), { do: (S2, api) => api.setQuest('outsign', 1) }] },
        { label: 'The sign says that the factory\'s closed. You can go home.', if: (S2) => S2.quests.outsign === 1, leave: true, then: [n0('He turns round, and he looks at it. He looks at it for a long time, from left to right, as if he might catch it at it.', { made: true }), { say: 'Since when?' }, n0('You tell him. He counts on his fingers, and he runs out of them.'), { say: 'I did all those nights. ... Well. Nobody stole it, did they? Nobody stole ANY of it.', mood: 'pleased' }, { say: 'I\'m going to find that schoolteacher. I want to read the next one myself.' }, { do: (S2, api) => { S2.flags.signEnd = 'told'; api.setQuest('outsign', 3); api.earn(80); } }] },
        { label: 'The sign says that you\'re doing very well.', if: (S2) => S2.quests.outsign === 1 && !S2.flags.signLie, then: [{ say: 'Does it? DOES it? All of that?', mood: 'pleased', made: true }, n0('He\'s so happy that you can\'t take it back. You\'re going to have to do something about this.'), { do: (S2) => { S2.flags.signLie = true; } }] },
        { label: 'Here. It\'s a reading book.', if: (S2) => S2.quests.outsign === 2, leave: true, then: [n0('He opens it. He puts his finger under the first word, and his lips move. You sit down on a rail. It takes most of the evening.', { made: true }), { say: 'A. A is for ... aqueduct. That\'s an aqueduct! I know that one! I\'ve SEEN one!', mood: 'pleased' }, { do: (S2, api) => { api.take('signprimer'); api.untilDark(); } },
          n0('When he gets to the end, he stands up, and he turns round, and he reads the sign out loud. He does it one word at a time. "THIS. FACTORY. IS. CLOSED."'), { say: 'It says that I can go home. ... It says it to EVERYBODY. I\'m going to go and read it to everybody.' }, n0('Before he goes, he gives the sign one last wipe.'), { do: (S2, api) => { S2.flags.signEnd = 'read'; api.setQuest('outsign', 3); api.token('Somebody read their first sign.'); api.earn(80); } }] },
        { label: 'Leave.', leave: true }] }]; }],
    shrug: 'I\'m not allowed to say. I don\'t know why not. It might be on the sign.',
    about: { outpost: { heart: 'chapter 7', say: ['We made rifles, and I guarded the gate. Then there was an explosion, and then there was another one, and then it was the end of my shift, and nobody came.'] }, ptolemy: { heart: 'chapter 7', say: ['That\'s Mr Bay. He\'s the owner. I\'ve never met him, but I\'ve saluted his flag two thousand times, so I feel as if we\'re close.'] }, grip: { made: true, say: ['It\'s an hour up the tunnel. They\'re clever up there. One of them came down for a cup of sugar, and he explained sugar to me.'] } } });
  add({ id: 'tullyschool', map: 'blacksands', x: 34, y: 14, dir: 2, name: 'Guard', look: guardLook, when: (S) => S.quests.outsign >= 3, talk: [(S) => [{ say: S.flags.signEnd === 'read' ? 'I\'m on the second book. There\'s a duck in it. I don\'t want to say what happens.' : 'I\'m on "B." It\'s for "bridge." I\'d have said "biscuit," but nobody asked me.', made: true, mood: 'pleased' }, n0('He\'s sitting on a mat that was made for somebody a quarter of his size, and he\'s holding the pencil very carefully.')]] });

  // ----------------------------------------------------------- Grip Station
  add({ id: 'soggy', map: 'grip', x: 11, y: 11, dir: 1, name: 'Sage Soggy-bottom', look: { size: 'm', skin: '#d8b0a0', hair: '#c8c0c0', top: '#5a4a8a', legs: '#3a3058', robe: true, beard: '#c8c0c0', hat: 'pointed', hatCol: '#5a4a8a' },
    talk: meet('soggy', [{ say: 'Get lost! Unless you\'ve got something to sell. Then you can sell it, and get lost.', heart: 'chapter 8' }, { say: 'I\'m Sage Soggy-bottom. It\'s an old family name. There was a pond.', made: true }], (S) => ({ say: S.quests.gripsong >= 2 ? 'It\'s singing. I haven\'t told anybody to get lost since Tuesday.' : 'Get lost. ... No, stay. It\'s got a bit quiet.' }), [
      { label: 'Why\'s everything so quiet?', then: [{ say: 'There were thirty of us. There was a flood, and then a fire, and then the roof. There are three of us left, and one\'s mostly smoke.', heart: 'chapter 9' }] }]),
    shrug: 'I don\'t know, and I\'ve got a rifle.',
    about: { grip: { heart: 'chapter 8', say: ['We were the Vermissian Sages. We studied the railway, so that it wouldn\'t eat anybody else. Then it ate us.', 'The station was meant to be beautiful. The people who built it wanted the passengers to look up.'], learn: ['pulsetrain'] }, pulsetrain: { heart: 'chapter 4', say: ['Eight lines, and they all went where they shouldn\'t. We\'ve still got the timetable. It\'s our best work of fiction.'] },
      delvers: { heart: 'chapter 9', say: ['They blew up the station. Then one of them ran back in, with his face all blood, and dragged three of us out. I was one of the three. I don\'t know what you do with that.'] }, stepwell: { heart: 'chapter 9', say: ['Three hours, down the stair. Don\'t eat the crabs. They pop.'] } } });
  add({ id: 'moist', map: 'grip', x: 10, y: 12, dir: 3, name: 'Sage Moist-aline', look: { size: 't', skin: '#b88a78', hair: '#e0d8dc', top: '#7a5a9a', legs: '#4a3a68', robe: true, cut: 'bun', specs: true },
    talk: [(S) => { const q = S.quests.gripnames || 0, met = S.flags['met:moist']; S.flags['met:moist'] = true; return [
      ...(q >= 3 ? [{ say: 'I say good morning to them. All twenty-four. It takes a while, and that\'s the nice part.', made: true }] : met ? [{ say: 'I keep thinking that if I stand here for long enough, I\'ll know which one\'s which.', made: true }]
        : [{ say: 'Would you walk round, please? It\'s only ash and pots, but it\'s our ash. I\'m Sage Moist-aline.', heart: 'chapter 8' }, { say: 'These were our friends. The urns broke when the roof came down, and they\'ve all got mixed up. Somebody tried to put it right, with his hands. He was very sorry about it. That\'s when they REALLY got mixed up.', heart: 'the table' }]),
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'Can I help?', if: (S2) => !S2.quests.gripnames, then: [{ say: 'I can\'t tell you who\'s who. But I\'d like to say who they WERE. There were twenty-four. Eight names are scratched in the floor, here, and you can still read them if you kneel down.', made: true }, { say: 'Eight more did the washing-up. There\'s a rota, by the big pot. And Sister Arielle kept a ledger, in the temple. She wrote to all the families.', mark: ['moonbeneath'] }, { do: (S2, api) => { api.give('namelist'); api.setQuest('gripnames', 1); } }] },
        { label: 'I\'ve got all twenty-four names.', if: (S2) => S2.quests.gripnames === 2, leave: true, then: [n0('She reads the list out. Sage Soggy-bottom takes his hat off. It takes a long time, because she stops after every one.', { made: true }), { say: 'There\'s one more, though. There\'s Magos Grisholm. He was in charge of us. He let the water in, on purpose, for a bit of research.', heart: 'chapter 8' }, { who: 'Sage Soggy-bottom', say: 'He\'s not going on it.' }, { say: 'He died here as well. I don\'t know. You decide. You\'re the only one of us who never had to have dinner with him.' },
          { menu: [['Put his name with the others.', 'with', [{ say: 'Yes. All right. In the same size as everybody else.' }, { who: 'Sage Soggy-bottom', say: 'In the same size, then. No bigger.' }]], ['Leave him off.', 'off', [{ say: 'Yes. All right. They\'ve had enough of him.' }, n0('Later on, you see her write something very small on a bit of paper, and put it in her own pocket.')]], ['Put him on, and say what he did.', 'said', [{ say: '"Magos Grisholm. He opened the door." ... Yes. That\'s true, and it\'s short.' }, { who: 'Sage Soggy-bottom', say: 'That\'s the first thing about him that I\'ve ever agreed with.' }]]].map(([label, v, then]) => ({ label, leave: true, then: [{ do: (S2) => { S2.flags.grisholm = v; } }, ...then] })) },
          n0('You spend the rest of the day on your knees, with a small brush and a pot of gold paint. When it\'s done, you can\'t see where the ash is mixed up. You can only see the names.', { made: true }), { do: (S2, api) => { api.take('namelist'); api.untilDark(); api.setQuest('gripnames', 3); api.earn(200); api.token('Twenty-four people have got their names back.'); } }] },
        { label: 'Leave.', leave: true }] }]; }],
    shrug: 'I don\'t know. I used to know somebody who\'d have known.',
    about: { grip: { heart: 'chapter 8', say: ['The roof used to sing, all day, very quietly. You stopped hearing it after a week. I\'d give anything to stop hearing it again.'] }, delvers: { heart: 'chapter 9', say: ['Pamplemouse was one of us. He thought that the flood was his fault, and he carried that for six months, in full armour. It wasn\'t his fault.', 'I wrote and told him. I\'m not sure that he can read it, unless somebody\'s spilled something on it.'], mark: ['moonbeneath'] }, heart: { made: true, say: ['I came down here to find out what it is. I\'ve been here for thirty years, and I\'ve written one sentence. It\'s "Don\'t."'] } } });
  add({ id: 'frumious', map: 'grip', x: 34, y: 13, dir: 0, name: 'Frumious', look: { size: 'm', skin: '#d8a8b0', hair: '#e8e0f0', top: '#8450c4', legs: '#4a2a78', robe: true, hat: 'pointed', hatCol: '#c23c48', askew: true, beard: '#e8e0f0' },
    talk: [(S) => { const q = S.quests.gripsong || 0, met = S.flags['met:frumious']; S.flags['met:frumious'] = true; return [
      ...(q >= 3 ? [{ say: 'Shh, shh. This is my favourite bit. It goes up. ... There! It went UP!', made: true, mood: 'pleased' }] : met ? [{ say: 'Hello again! Or is this the first one? I\'ve been doing them in the wrong order.', made: true }]
        : [{ say: 'Come in, come in, don\'t breathe! I\'m Frumious. I\'m an alchemist. I was asleep for the explosion. I\'m told that it was very loud.', heart: 'chapter 8' }, n0('He\'s got a floppy red hat on, and he\'s surrounded by purple smoke. When he waves it away, there\'s more of him behind it.', { heart: 'the table' })]),
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'What are all these coloured crystals?', if: (S2) => !S2.quests.gripsong, then: [{ say: 'They\'re the roof! I\'ve stood up five of the best bits. Hit one, and it plays a note. The whole ceiling used to do it, all together, and it played a TUNE.', made: true }, { say: 'If somebody plays the tune to them, I think that they\'ll remember it. I can\'t do it. I get as far as the second note, and then I see an eel.', heart: 'chapter 8' }, { say: 'There\'s a big piece by the platform that still knows it. Listen to that one first.' }, { do: (S2, api) => api.setQuest('gripsong', 1) }] },
        { label: 'It\'s singing.', if: (S2) => S2.quests.gripsong === 2, leave: true, then: [n0('He\'s lying on his back with his hat over his face. The hat\'s wet.', { made: true }), { say: 'When should it sing? You can choose. I only have to turn the big one round. It could sing all the time, or only on the hour, or only when somebody\'s come to visit.' },
          { menu: [['All the time.', 'always', 'Then we\'ll all stop noticing it by Thursday. Lovely!'], ['On the hour.', 'hour', 'Then we\'ll know what time it is! We haven\'t known that since the autumn!'], ['When somebody comes to visit.', 'visit', 'Then people had better come and visit, hadn\'t they? ... You\'ll tell them? That it sings?']].map(([label, v, say]) => ({ label, leave: true, then: [{ do: (S2) => { S2.flags.gripSings = v; } }, { say, made: true, mood: 'pleased' }] })) },
          { do: (S2, api) => { api.give('songshard'); api.setQuest('gripsong', 3); api.earn(180); } }, n0('He gives you a splinter of the big crystal. If you hold it to your ear, it\'s humming.')] },
        { label: 'Do you know about moths?', if: (S2) => S2.quests.moths === 1 && !S2.flags['vent:frumious'], then: [{ say: 'Vent\'s moths? I bought one from him! It goes across the cage, and then it\'s back where it started. I watched it for nine days. I think I was the moth, for some of it.', heart: 'chapter 3' }, { say: 'They don\'t know that they\'re in a cage, you know. They think that it\'s just a small night. I\'d love to have them here. I\'d write it all down. Or you could show them a bigger night.', made: true }, { do: (S2, api) => { S2.flags['vent:frumious'] = true; if (S2.flags['vent:devlin']) api.setQuest('moths', 2); } }] },
        { label: 'Leave.', leave: true }] }]; }],
    shrug: 'Ooh. I had a dream about that, and it had too many legs.',
    about: { grip: { made: true, say: ['It\'s much airier, without the roof! I mean, with the roof down here.'] }, delvers: { heart: 'chapter 8', say: ['They came to my laboratory, and they all had a very bad dream. It was my smoke. I did say, "Don\'t breathe."'] }, vent: { made: true, say: ['We wrote to each other for years. It was all about moths. I found out that he was dead from the moths. They went off their jam.'] }, drownedqueen: { heart: 'chapter 8', say: ['I see her sometimes, in the smoke. She looks bored. I wave.'] } } });

  // --------------------------------------------------------------- Stepwell
  const bones = (skin) => ({ size: 'm', skin, hair: skin, top: '#4a6a7a', legs: '#c4b398', cut: 'bald', deep: { skull: true, coral: true } });
  const choirTalk = [(S) => [...(S.flags['met:choir'] ? [{ say: 'Robert. Robert, Robert, Robert. ROBERT!', heart: 'the epilogue', fx: 'clack' }] : [{ do: () => { S.flags['met:choir'] = true; } }, n0('Four skeletons are standing in a row, with coral growing out of them. They\'re singing a sea shanty. It\'s got a very good tune, and there\'s only one word in it.', { heart: 'the epilogue', learn: ['roberts'] }), { say: 'Robert?', heart: 'the epilogue', fx: 'clack' }]), { menu: [
    { label: 'Robert.', then: [{ say: 'Robert!', heart: 'the epilogue', mood: 'pleased', fx: 'clack' }, n0('You seem to have said the right thing. They all shake your hand. One of them has to go and get his back.', { made: true })] },
    { label: 'We\'ve got a letter for all four of you.', if: (S2) => S2.quests.roberts === 1 && !S2.flags['post:choir'], leave: true, then: [n0('Which one is it?'), (S2) => [{ menu: [...Object.keys(LETTERS).filter((k) => !S2.flags['post:' + k]).map((k) => ({ label: `The one that starts: ${LETTERS[k][0]}`, leave: true, then: k === 'choir' ? [n0('They hold a corner each. It\'s from somebody in Brown Hollow, who heard them singing through a drain. It says, "I don\'t know what you are, but would you do it again on Friday?"', { made: true }), n0('The tallest one folds it up very small, and puts it where his heart would be. It falls out. He puts it back.'), { do: (S3, api) => { S3.flags['post:choir'] = true; if (posted(S3) === 6) { api.take('postsack'); api.setQuest('roberts', 2); } } }] : [n0('They look at it, and pass it along, and pass it back. The last one shakes his head, very carefully, with both hands.', { made: true })] })), { label: 'I\'ll have to think about it.', leave: true }] }]] },
    { label: 'Join in.', then: [n0('You don\'t know the words. Then you realise that you do. You sing it all the way through, with the clapping, and at the end somebody rattles.', { fx: 'shanty', made: true })] },
    { label: 'Leave.', leave: true }] }]];
  [[8, 14, '#f0e4cc'], [10, 14, '#e8dcd0'], [8, 16, '#ece4d8'], [10, 16, '#f4ecd8']].forEach(([x, y, c], i) => add({ id: 'choir' + (i + 1), map: 'stepwell', x: x - 1, y: y - (i < 2 ? 1 : -1), dir: i < 2 ? 0 : 3, name: 'Robert', look: { ...bones(c), top: ['#4a6a7a', '#7a4a5a', '#5a7a5a', '#7a6a4a'][i], size: ['t', 'm', 's', 'm'][i] }, talk: choirTalk }));

  const HERS = { truth: ['It\'s sore, and it doesn\'t stop, and you\'d miss it.', 'That\'s a dreadful answer. It\'s got no jewels in it at all. ... Say it again.'], lunch: ['It\'s mostly waiting for things. And then there\'s lunch.', 'LUNCH? I\'ve been doing this for a month, and nobody\'s told me about LUNCH?'], ends: ['It ends. That\'s why people are nice to each other.', 'Oh. So that\'s why they kept holding hands, while I was ... Oh.'] };
  add({ id: 'queen', map: 'stepwell', x: 21, y: 11, dir: 0, name: 'The Drowned Queen', prop: 'queenpool', look: { size: 'm', skin: '#d4e4e0', hair: '#2c4494', top: '#6a38a0', legs: '#4a2470', robe: true, ears: true, cut: 'long', deep: { crown: true } },
    talk: [(S) => { const q = S.quests.feeling || 0, met = S.flags['met:queen']; S.flags['met:queen'] = true; return [
      ...(q >= 3 ? [{ say: 'You\'re back. I had a FEELING that you\'d be back. I get them all the time now. That one was in the knee.', made: true, mood: 'pleased' }] : met ? [{ say: 'Did somebody send you? I didn\'t send for anybody. I\'d remember. I\'ve only got the four subjects, and they\'re all called Robert.', made: true }]
        : [n0('She\'s sitting in front of the throne, and not on it, up to her waist in the water. Her hair moves as if it\'s in a different room. There\'s a bandage on her chest, and she\'s done it up herself.', { made: true, learn: ['drownedqueen'] }), { say: 'You may kneel. Or don\'t. The last people didn\'t, and it was VERY interesting, and then it was awful.', made: true }, { say: 'I\'m the Drowned Queen. I\'m not receiving today. I\'m poorly.', heart: 'the epilogue' }]),
      { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
        { label: 'You drowned a town.', if: (S2) => !S2.flags.queenTold, then: [{ say: 'Three. I drowned THREE. I was going to have them all down here with me, and nobody would ever have to leave.', heart: 'chapter 9' }, n0('You tell her about Mrs Fetch\'s table, and the eleven left boots. You tell her about the clapping. She doesn\'t interrupt.', { made: true }), { say: 'I don\'t know what to do with that. It\'s gone in, and it won\'t come out. Is that what you all HAVE? All the TIME?' }, { do: (S2) => { S2.flags.queenTold = true; } }] },
        { label: 'What\'s the matter?', if: (S2) => !S2.quests.feeling, then: [{ say: 'I only wanted to know what it feels like to be alive.', heart: 'the epilogue' }, { say: 'So I got a body, and it was going very well, and then somebody SHOT it. Now it hurts, and it\'s hungry, and this morning it cried at a crab.', made: true }, n0('While she talks, her hands are doing something with a bit of kelp. They\'re tying knots. She looks down at them as if they belong to somebody else.'), { say: 'They DO that. ... You\'ve got one of these. A body. How do you stand it? What does it feel like, when you\'re doing it right? Go and ask some people. I\'ll have three opinions, and yours.' }, { do: (S2, api) => api.setQuest('feeling', 1), }, { say: 'And don\'t ask anybody grand. I\'ve met them.', mark: ['blacksands', 'brownhollow'] }] },
        { label: 'I\'ve asked three people what it feels like.', if: (S2) => S2.quests.feeling === 2, leave: true, then: [(S2) => { const got = { whyspers: 'being the last one awake in the house', odile: 'butter, just before it burns', borealis: 'paperwork, and somebody funny on the other side of the desk', sorrow: 'being asked something that you don\'t know', barmaid: 'carrying six drinks across a full room' }, L = Object.keys(got).filter((k) => S2.flags['alive:' + k]).map((k) => got[k]); return [n0(`You tell her. It feels like ${L.slice(0, -1).join('. It feels like ')}. And it feels like ${L[L.length - 1]}.`, { made: true })]; },
          { say: 'But those are all so SMALL.' }, n0('She thinks about it. The water goes up a little, and down a little.'), { say: 'I flooded three towns, looking for that. And it was in a KITCHEN. All right. Now yours.' },
          { menu: Object.entries(HERS).map(([v, [label, say]]) => ({ label, leave: true, then: [{ do: (S3) => { S3.flags.aliveMine = v; } }, { say, made: true }] })) },
          n0('Her hands have stopped. There\'s a finished knot in them, with a pearl in the middle. It\'s small, and complicated, and perfect.'), { say: 'I don\'t know how I did that. I never learned. ... I think that SHE liked you. You\'d better have it.', heart: 'chapter 11' }, { say: 'I\'m going to keep this body, I think. It\'s a great deal of trouble. I\'d like to see what it does.' }, { do: (S2, api) => { api.give('queenspearl'); api.setQuest('feeling', 3); api.token('You told a queen the truth, and she listened.'); } }] },
        { label: 'Are you going to flood anywhere else?', then: [{ say: 'I said that I\'d be back, and that we\'d be enemies. I say a lot of things. You try being fifty feet long, and having a bad day.', heart: 'the epilogue' }, { say: 'I haven\'t decided. I\'m ... resting. Ask me again when I\'ve had some soup. What IS soup?', made: true }] },
        { label: 'Leave.', leave: true }] }]; }],
    shrug: 'I don\'t know, and I\'m a QUEEN, so it can\'t be important.',
    about: {
      drownedqueen: { heart: 'chapter 10', say: ['That\'s me. I\'m what\'s at the bottom. I was here before there was a bottom.', 'I\'m also about a month old. It depends how you count.'] }, stepwell: { heart: 'chapter 10', say: ['It\'s my court. We had a wedding here. There was wrestling. You can still see the seats.'] },
      delvers: { heart: 'chapter 12', say: ['I married one of them. She said "I do." People say that it was the best wedding of the year. It was the only one, and I was cross at the end of it.', 'She had a button that would have ended me. She didn\'t press it. I think about that more than I think about the sea.'] },
      roberts: { made: true, say: ['They used to be my vassals. Then a man with no trousers shouted at a wall, and now they\'ve got a HOBBY.'] }, flood: { heart: 'chapter 9', say: ['A man called Aramos said that he\'d help me with it. He wanted something dug up. They always want something dug up.'] }, moonbelow: { made: true, say: ['She pulls at me. She always has. She doesn\'t even look.'] },
    } });
  const ratTalk = (first, second) => [(S, api) => (S.flags.libraryOpen ? [{ say: first, made: true }] : [{ say: 'Good evening. This is the coral library. Have you brought anything to read?', heart: 'chapter 11' },
    { menu: [{ label: 'I\'ve brought some notes for a school book.', if: (S2) => S2.quests.skylesson === 2, leave: true, then: [{ say: 'Is it by you? Is it TRUE? No, no, don\'t tell us. Brother Colophon does the binding. Go in!', mood: 'pleased', made: true }, { do: (S2) => { S2.flags.libraryOpen = true; }, }, n0('The rat takes a very large key from round his neck. The door opens, and some of the sea comes out.', { fx: 'creak' })] },
      { label: 'I\'ve brought back three library books.', if: (S2, a) => a.has('lentbooks'), leave: true, then: [{ say: 'They\'ve come BACK? Books don\'t come back! Brother! BROTHER! There\'s one that\'s come BACK!', mood: 'pleased', made: true }, { do: (S2) => { S2.flags.libraryOpen = true; } }, n0('The rat takes a very large key from round his neck. The door opens, and some of the sea comes out.', { fx: 'creak' })] },
      { label: 'No. I just want to look.', then: [{ say: second, made: true }] }, { label: 'Leave.', leave: true }] }])];
  add({ id: 'rat1', map: 'stepwell', x: 32, y: 6, dir: 0, name: 'Rat monk', look: { size: 's', skin: '#8a7a80', hair: '#8a7a80', top: '#7a3a4a', legs: '#5a2a3a', robe: true, deep: { rat: '#8a7a80' } }, talk: ratTalk('Do go in. Wipe your feet. If they\'re wet, wipe the floor.', 'Everybody just wants to look. That\'s how a library gets empty. Bring us something with words in, and you can look at all of it.') });
  add({ id: 'colophon', map: 'corallibrary', x: 13, y: 10, dir: 0, name: 'Brother Colophon', look: { size: 's', skin: '#b0a4a0', hair: '#b0a4a0', top: '#2a6a6a', legs: '#1c4a4c', robe: true, specs: true, deep: { rat: '#b0a4a0' } },
    talk: meet('colophon', [{ say: 'Welcome. I\'m Brother Colophon. Everything in here has been under the sea at least once. We find that it helps you to tell what\'s important.', made: true }], { say: 'We\'re on the letter "D" now, with the drying. It\'s been a damp letter.' }, [
      { label: 'Could you make this into a book?', if: (S) => S.quests.skylesson === 2, then: [{ say: 'It\'s about the SKY? We haven\'t got one about the sky! We\'ve got nine hundred about the sea, and all of them end the same way.', mood: 'pleased', made: true }, n0('He reads it standing up, with one paw on his whiskers. When he gets to the part about birds, he sits down.'), { say: 'Give me until the morning.' }, { do: (S, api) => { api.overnight(); api.take('skynotes'); api.give('skybook'); api.setQuest('skylesson', 3); } }, n0('You sleep in the bay marked "POETRY," because it\'s the driest. In the morning there\'s a green book next to your head.')] },
      { label: 'Here are Sister Arielle\'s books.', if: (S, api) => api.has('lentbooks'), then: [{ say: 'Three of them. She borrowed them when she was nineteen. ... She was only twenty-six, you know. The moon does that to them.', heart: 'chapter 13' }, { say: 'There\'s a fine. It\'s eleven silver. I\'m going to put it down as "Paid," and I\'d be obliged if you didn\'t mention it to the others.', made: true }, { do: (S, api) => { api.take('lentbooks'); S.flags.lentBack = true; api.earn(100); } }, n0('Then he gives you a silver. He says that it\'s the reward for bringing them back, and that nobody\'s ever claimed it before.')] },
    ]),
    shrug: 'That one\'s still wet. Ask me again in the spring.',
    about: { stepwell: { heart: 'chapter 11', say: ['We were here before the Queen. She lets us stay, because she likes to be read to. She won\'t admit it. She says that she\'s inspecting us.'] }, sixth: { heart: 'chapter 6', say: ['There was a seventh virtue. It was called Transition. The page was torn out, three hundred years ago, and somebody had written "NOT YET" on the stub.'] }, heart: { made: true, say: ['Every book says something different about it. I\'ve started to think that they\'re all right. It\'s a very obliging place.'] }, drownedqueen: { made: true, say: ['She came in last week, and she asked for something with a happy ending. We hadn\'t got one. She said, "Then WRITE one." So Brother Vellum\'s having a go.'] } } });

  // ------------------------------------------------- things you can look at
  const U = W.uses, look = (id, ...lines) => { U[id] = lines.map((l) => (typeof l === 'string' ? n0(l, { made: true }) : l)); };
  U.deepdown = [n0('The tunnel stops, and there\'s a hole with a rope down it. This is as far as the College has been. The air that comes up is warm, and it smells of pennies.', { made: true }), n0('This is the way that Bob and Iter came up, out of the Heart.', { made: true, learn: ['heart'] }), { menu: [
    { label: 'Go down. (About a day)', leave: true, then: [(S, api) => api.travel('waydown', 14, 2, 0, 'You go down the rope, and then down some stairs, and then down something that isn\'t stairs. The walls are red. After a while you notice that they\'re warm. It takes most of a day.').then(() => [])] },
    { label: 'Not yet.', leave: true }] }];
  look('h_survey', 'There are eleven notebooks, and a very long piece of string. The last page says: "THE HEART. DEPTH: 40 M MORE THAN YESTERDAY. WIDTH: DON\'T KNOW. MOOD: BETTER."');
  look('h_cairn', 'It\'s a heap of stones. Everybody who\'s gone down has put one on, and everybody who\'s come up has taken one off. There are a lot of stones.');
  // Divesse
  look('h_heap', 'It\'s a chair, and a door, and a birdcage, and half of a boat, and somebody\'s good coat. The sea put them all here together, and it wasn\'t gentle about it.');
  look('h_sorted', 'Everything has a label. "TEAPOT, BLUE." "TEAPOT, BROWN." "TOOTH, NOT HUMAN." "LETTERS, WET. I HAVEN\'T READ THEM. HE LOVES HER."');
  look('h_fountain', n0('It was dry for a hundred years. Then one night, in the middle of a festival, it came on. It\'s still running, very quietly, as if it\'s sorry.', { heart: 'chapter 1' }));
  U.h_drumsign = [n0('The sign says THE BROKEN DRUM. The drum on it has a hole in it. It had the hole before the flood.', { heart: 'chapter 1' }), (S) => (S.flags['met:robert'] || S.flags.metRobert ? [n0('You\'ve seen that name before, on the Tavern in the City. Robert said that they gave up on fixing it.', { made: true })] : [])];
  U.h_bell = [(S, api) => {
    if (S.quests.lastorders >= 2) return [n0('There\'s an empty hook. The hook looks relieved.', { made: true })];
    if (!S.flags.waveEnd) return [n0('There\'s a big brass bell, over there on a beam. There\'s also a wave in the way. It\'s indoors, and it\'s looking at you.', { made: true })];
    return [n0('It\'s the bell for last orders. It\'s brass, and it\'s as big as your head. It rang on the night of the flood, and nobody went home.', { made: true }), { menu: [{ label: 'Take the bell down.', leave: true, then: [n0('You lift it off the hook. It goes "dong," very softly, all through you.', { fx: 'heartbell', made: true }), { do: () => { if (!S.quests.lastorders) api.setQuest('lastorders', 1); api.give('drumbell'); api.setQuest('lastorders', 2); } }] }, { label: 'Leave it there.', leave: true }] }];
  }];
  U.h_wave = [(S, api) => {
    if (S.flags.waveEnd) return [];
    const over = (how, ...say) => [{ do: () => { S.flags.waveEnd = how; } }, ...say];
    return [n0(S.flags.waveMet ? 'The wave\'s still here. It goes up, and it goes down. It hasn\'t got anywhere else to be.' : 'Everywhere else, the sea went out again. This bit of it didn\'t. It\'s a wave, and it\'s as high as the ceiling, and it\'s living in a cellar.', { fx: 'swell', made: true }), { do: () => { S.flags.waveMet = true; } }, { menu: [
      { label: 'Tell it which way the sea is. (Charm)', leave: true, then: [{ check: { stat: 'cha', dc: 5, label: 'Tell the wave which way the sea is', planned: true }, pass: over('told', n0('"It\'s down," you say. "It\'s down, and it\'s a long way, and the others are all there." The wave stops. You can hear it thinking. It sounds like a shell.', { made: true }), n0('Then it goes past you, and down the drain, a bit at a time, like somebody who\'s left a party and can\'t find their coat. The last of it pats your boot.')), fail: [n0('You point. It turns out that you\'re pointing at a cupboard. The wave looks in the cupboard, and comes back out, and now it\'s cross with both of you.', { made: true })] }] },
      { label: 'Look for the drain. (Intellect)', leave: true, then: [{ check: { stat: 'int', dc: 5, label: 'Find the cellar drain', planned: true }, pass: over('drained', n0('Every cellar has a drain, because every cellar has a landlord. It\'s under the third barrel. There\'s half a curtain stuffed in it. You pull.', { made: true }), n0('The wave says "Hush," and then it says "Hush?" and then it goes round and round, and it\'s gone. There\'s a fish on the floor. It looks as surprised as you are.')), fail: [n0('You feel about under the water. You find a boot, a fork, and somebody else\'s hand. No, it\'s a glove. You don\'t find the drain.', { made: true })] }] },
      { label: 'Fight the sea. (A fight)', leave: true, then: [{ battle: 'lastwave', win: over('fought', n0('It falls over. There isn\'t another word for it. It\'s all just water now, and it goes off down the drain with its head down.', { made: true })), lose: [{ do: () => api.carriedOut('divesse', 9, 16, 0) }, n0('You\'re on the pavement, outside the front door. You\'ve been washed up the stairs. There\'s a prawn in your ear.', { made: true })] }] },
      { label: 'Go back up, quietly.', leave: true }] }];
  }];
  look('h_casks', 'They\'re barrels of beer. They float. All through the flood, they were the only things in the building that behaved the way they were meant to.');
  U.h_brandy = [(S, api) => (S.flags['bar:brandy'] ? [n0('The crate\'s empty. It still smells like a very good idea.', { made: true })] : [n0('It\'s a crate, with three bottles in it. The label says "The Best Brandy." That\'s its name.', { heart: 'chapter 4' }), { menu: [{ label: 'Take the three bottles.', leave: true, then: [{ do: () => { S.flags['bar:brandy'] = true; api.give('bestbrandy'); if (S.quests.hollowbar === 1 && S.flags['bar:lute']) api.setQuest('hollowbar', 2); } }, ...(S.quests.hollowbar ? [] : [n0('There\'s a note tied to one of them. It says "PUT BY FOR SERGEANT BOREALIS, BROWN HOLLOW. HE OWES ME FOR THE LAST LOT."', { made: true, mark: ['brownhollow'] })])] }, { label: 'Leave them.', leave: true }] }])];
  // The black sands
  U.h_easel = [(S) => [n0(S.quests.skylesson >= 4 ? 'Somebody has drawn a bird. It\'s got four legs, and it\'s frowning. Underneath, in careful letters, it says "IT CHANGED ITS MIND."' : 'It\'s a drawing of the sky. It\'s mostly blue, with a lid on it. Beside the lid there\'s a question mark.', { made: true })]];
  look('h_stove', 'It\'s a very big pot of very thin soup. Somebody has written on the side, in chalk: "IT\'S STILL SOUP."');
  look('h_butt', 'It\'s a barrel of drinking water. Whoever filled it has tasted it first, and put a tick.');
  look('h_poster', n0('It\'s a WANTED poster, and it\'s facing the wall. If you turn it over, there are five faces on it. They\'re wanted for arson, murder and vandalism. Under that, somebody\'s written "AND THANK YOU."', { heart: 'chapter 13', learn: ['delvers'] }));
  // The town of the Moon Beneath
  look('h_spoons', n0('There are small spoons, and large spoons, and one spoon that you could row home in.', { heart: 'the table' }));
  U.h_sack = [(S) => [n0(S.quests.roberts >= 3 ? 'The sack\'s got ordinary letters in it now. They\'re for all sorts of people. It looks very happy.' : S.quests.roberts ? 'It\'s got a dent in it where the letters for Robert were.' : 'It\'s a sack of letters. The one on the top says "ROBERT." So does the next one. So does the next one.', { made: true })]];
  look('h_shrine', n0('Somebody\'s left a bowl of moon dust here, and a candle, and a very small hat. You don\'t know who the hat\'s for.', { made: true, learn: ['moonbelow'] }));
  look('h_tower', n0('This was the top of the temple\'s tower. Now it\'s the middle of the street. There\'s a window in it that\'s still in one piece, and a cat\'s moved in.', { heart: 'chapter 13' }));
  U.h_moths = [(S, api) => {
    if (S.quests.moths >= 3) return [n0(S.flags.mothEnd === 'robert' ? 'The tent\'s been patched, and there\'s a new sign. It says "MOTHS. NOT FOR SALE. COME IN AND SIT DOWN."' : S.flags.mothEnd === 'free' ? 'The cages are open, and the tent\'s empty. It doesn\'t look sad. It looks like a house on a sunny day, when everybody\'s out.' : 'The tent\'s empty. There\'s a purple label on the pole: "GONE TO GRIP. THE JAM IS PAID FOR."', { made: true })];
    if (S.quests.moths !== 2) return [n0('It\'s a tent full of cages, and the cages are full of moths. Some of them glow. One of them flies across its cage, and then it\'s back where it started, and it flies across again.', { heart: 'chapter 3', learn: ['vent'] })];
    const kept = (end, ...say) => [{ do: () => { S.flags.mothEnd = end; } }, ...say, n0('There\'s one left over. It\'s the one that goes back. Every time you open the lid, it leaves, and then it hasn\'t. Robert puts it in a jar for you.', { heart: 'chapter 3' }), { do: () => { api.give('mothjar'); api.setQuest('moths', 3); api.token('Somebody\'s moths are all right.'); api.earn(120); } }];
    return [n0('The moths have gone quiet. Robert\'s standing by the pole, and he\'s holding his own hands.', { made: true }), { who: 'Robert', say: 'Did you find out? What he\'d have wanted?', made: true }, n0('Devlin says that Vent would have shut the tent, and stayed in it with them. Frumious says that you could show them a bigger night.'), { menu: [
      { label: 'Let them go. (Wait for the evening)', leave: true, then: kept('free', { do: () => api.untilDark() }, n0('You wait until the lamps are lit. Then you open every cage, and you hold back the door of the tent, and nothing happens at all.', { made: true }), n0('Then one of them goes. Then all of them do. They go up past the roofs, and past the broken tower, hundreds of them, all lit up. They\'re going to the moon. In this place, they can get there.', { fx: 'moths' }), { who: 'Robert', say: 'Oh. Oh, he\'d have been FURIOUS. ... He\'d have loved it.', made: true }) },
      { label: 'Robert should keep them.', leave: true, then: kept('robert', { who: 'Robert', say: 'Me? But I don\'t know anything about them. I only know what they like, and when they sleep, and that the big one\'s frightened of spoons.', made: true }, n0('He hears himself say it. He sits down on Vent\'s old stool. A moth lands on his head, and then so do eleven more.', { fx: 'moths' })) },
      { label: 'Send them to Frumious.', leave: true, then: kept('frumious', n0('You help Robert to wrap the cages in blankets. The postwoman takes them, one on each arm, and she says that if anybody asks, they\'re letters.', { made: true, fx: 'moths' }), { who: 'Robert', say: 'He\'ll write it all down, won\'t he? Vent never wrote anything down. Now somebody\'ll know.', made: true }) },
      { label: 'I need to think about it.', leave: true }] }];
  }];
  look('h_globe', n0('It\'s a globe of the moon, as tall as you are. If you put your hand flat on it, it turns by itself, very slowly, until the crack\'s facing the wall.', { made: true, learn: ['moonbelow'] }));
  U.h_basin = [(S, api) => { if (S.health > 0) { api.heal(3); return [n0('The water\'s cold, and it glows a little. You wash your face in it. Whatever was hurting stops, and looks embarrassed.', { made: true })]; } return [n0('It\'s a basin of clear water, and there\'s light in it. You don\'t need any mending. It\'s nice to know that it\'s here.', { made: true })]; }];
  const listed = (S, api, key, ...say) => (S.quests.gripnames === 1 && !S.flags['names:' + key] ? [...say, { do: () => { S.flags['names:' + key] = true; if (['floor', 'rota', 'ledger'].every((k) => S.flags['names:' + k])) api.setQuest('gripnames', 2); } }, n0('You copy the eight names on to your list.', { fx: 'pencil' })] : null);
  U.h_desk = [(S, api) => [n0('This was Sister Arielle\'s desk. The pen\'s still in the ink. There\'s a ledger, with a letter half written on top of it, and it begins "I\'m so sorry to tell you."', { made: true }),
    ...(listed(S, api, 'ledger', n0('In the ledger, there\'s a page for Grip Station. She\'s written down eight names, and next to each one, what they were like. "Sage Dribble. Hummed. Very kind to the kettle."', { made: true })) || []),
    ...(!S.flags.lentTaken ? [n0('There are three books under the desk, and they\'re from a library. They\'re a long way overdue.'), { menu: [{ label: 'Take the books back for her.', leave: true, then: [{ do: () => { S.flags.lentTaken = true; api.give('lentbooks'); } }, n0('The stamp says that they belong to the coral library, at Stepwell.', { made: true, mark: ['stepwell'] })] }, { label: 'Leave them.', leave: true }] }] : [])]];
  look('h_altar', n0('Three spears of crystal stood in a ring here, on the night of the flood, and a machine with a button on it. Now there\'s a bowl of water, and a vase of paper flowers, and a pair of sandals.', { heart: 'chapter 13' }));
  U.h_ward = [(S) => (S.quests.sixstones >= 2 ? [] : [n0('It\'s a wall of light, from one side of the temple to the other. When you put your hand on it, it isn\'t hot, and it isn\'t cold. It\'s just sure that you\'re not coming in.', { heart: 'chapter 13' }), ...(S.quests.sixstones ? [] : [n0('There are six stones in the walls, with runes on. The light\'s coming from them.', { made: true, learn: ['sixth'] })])])];
  look('h_pillar', n0('It\'s the only pillar that\'s still up. It\'s got a crater in it, as if somebody hit it with a god. Somebody stood here with their back to it, and held on, and the arch never came down.', { heart: 'the epilogue' }), 'There\'s a paper flower in the crack. On the floor there\'s a clean patch, the shape of a heap that isn\'t there now. Two sets of footprints go away from it. One of them\'s very pale. They\'re close together, as if somebody was being led.');
  const VIRTUES = [null,
    ['Grace', (S) => done(S, 'moths') || done(S, 'feeling'), 'somebody who was gentle with a thing that couldn\'t pay them for it'],
    ['Community', (S) => done(S, 'hollowbar') || done(S, 'roberts'), 'somebody who got people into the same room, or the same envelope'],
    ['Vigilance', (S) => done(S, 'outsign') || done(S, 'engine'), 'somebody who saw to a thing that everybody else had stopped noticing'],
    ['Sagacity', (S) => done(S, 'skylesson') || done(S, 'gripsong'), 'somebody who listened to a thing properly, or taught it'],
    ['Endurance', (S) => done(S, 'gripnames') || done(S, 'roberts'), 'somebody who kept going, one name after another, until there weren\'t any left'],
    ['Fury', (S) => done(S, 'lastorders') || done(S, 'engine'), 'somebody who told the sea to get out, or who made a terrible noise stop']];
  for (let i = 1; i <= 6; i++) U['h_stone' + i] = [(S, api) => {
    const [name, ok, who] = VIRTUES[i], key = 'stone:' + i;
    if (S.flags[key]) return [n0(`It\'s the stone for ${name.toLowerCase()}. It\'s shining, and it\'s warm. It let go of the wall of light when you touched it.`, { made: true })];
    if (!S.quests.sixstones) return [n0(`It\'s a stone with a rune on it, and it\'s holding up the wall of light. Underneath, it says ${name.toUpperCase()}.`, { made: true, learn: ['sixth'] })];
    if (!ok(S)) return [n0(`You put your hand on the stone for ${name.toLowerCase()}. It thinks about you. It\'s waiting for ${who}.`, { made: true })];
    S.flags[key] = true; const n = Object.keys(S.flags).filter((k) => k.startsWith('stone:')).length;
    return [n0(`You put your hand on the stone for ${name.toLowerCase()}. It thinks about you, for quite a long time. Then it goes warm, and lights up, and lets go.`, { fx: 'shimmer', made: true }),
      ...(n < 6 ? [n0(`That\'s ${['', 'one', 'two', 'three', 'four', 'five'][n]} out of six.`)] : [{ do: () => { api.setQuest('sixstones', 2); } }, n0('That\'s all six. Behind you, the wall of light goes out, with a noise like a cat jumping off a bed.'), { who: 'Acolyte', say: 'My thandalth!', mood: 'pleased', made: true }])];
  }];
  U.h_seventh = [(S, api) => {
    if (S.quests.sixstones >= 3) return [n0({ left: 'The seventh stone\'s shining. The thing that you left is still in the alcove. Somebody else has put something next to it.', empty: 'The seventh stone\'s shining. There\'s nothing in the alcove. There\'s a great deal of nothing in it, and it glows.', lamp: 'The seventh stone\'s shining, and your light\'s still burning in front of it. It hasn\'t gone down at all.' }[S.flags.seventh], { made: true })];
    if (S.quests.sixstones !== 2) return [n0('There\'s a seventh alcove, at the far end. It\'s behind the wall of light, and there\'s nothing in it.', { made: true })];
    const lit = (how, ...say) => [{ do: () => { S.flags.seventh = how; } }, ...say, n0('The stone lights up. It isn\'t one colour. It\'s in the middle of being another one. You think, "Oh. Transition." You don\'t know how you knew that.', { fx: 'shimmer', heart: 'the table' }), n0('There\'s a mark on the step in front of it, where a big man knelt down once. It\'s about the right size to stand in. So you stand in it for a minute.', { made: true }), { do: () => { api.setQuest('sixstones', 3); api.earn(300); api.token('There are seven virtues now. Somebody ought to tell the book.'); } }];
    return [n0('The seventh alcove hasn\'t got a name on it. There\'s a stone, and it\'s dark, and there\'s a shelf in front of it. People have rubbed the shelf smooth.', { made: true }), n0('Six of them wanted to know what you\'d done. This one doesn\'t. It seems to be asking what you\'re going to turn into.'), { menu: [
      { label: 'Leave something that you don\'t need any more.', leave: true, then: lit('left', n0('You look through your pockets. It\'s right at the bottom, and it\'s very small, and you\'ve carried it for years. You put it on the shelf. You don\'t tell anybody what it was.', { made: true })) },
      { label: 'Light a light, and leave it here.', leave: true, then: lit('lamp', n0('You light a stub of candle, and stand it on the shelf. It isn\'t much. It\'s for whoever comes in next, and doesn\'t know what they are yet.', { made: true })) },
      { label: 'Leave it empty.', leave: true, then: lit('empty', n0('You don\'t put anything there. It isn\'t finished, and neither are you, and you let it be.', { made: true })) },
      { label: 'Not yet.', leave: true }] }];
  }];
  // Brown Hollow
  look('h_emporium', n0('It\'s a shop, and its name is painted on the front, and the name is EVERYTHING. The window\'s got a boot in it, and a bat, and a card that says "BACK SOON." The card\'s got moss on it.', { made: true }));
  look('h_guild', n0('The sign\'s a needle and thread. It says "STITCHES. PEOPLE AND TROUSERS. PLEASE SAY WHICH."', { made: true }));
  look('h_block', n0('It\'s a butcher\'s block. The butcher\'s looking at you looking at it.', { heart: 'the table' }));
  look('h_goat', n0('It\'s a goat, and it\'s completely bald. It looks at you as if it\'s heard all of them already.', { made: true, fx: 'bleat' }));
  look('h_screws', n0('It\'s a box of screws. They\'re all different, and they\'ve all been polished.', { heart: 'chapter 3' }));
  U.h_bar = [(S) => [n0(S.quests.hollowbar >= 3 ? 'It\'s still a plank. But somebody\'s sanded it, and there\'s a lamp at each end, and there are eleven wet rings on it already.' : 'It\'s a plank, on two barrels. It\'s the longest plank that he could find. You can tell that he misses having corners.', { made: true })]];
  look('h_oldbar', n0('This was Borealis\'s old bar. The door\'s still standing, and it\'s locked. There isn\'t a wall on either side of it.', { heart: 'chapter 4' }));
  // The Pulse Line, and the outpost
  look('h_knot', n0('Somebody\'s tied a rope across the gap. You pull at the knot, and then you hang off it. It doesn\'t even creak. There\'s a bit of fancy work on the end that doesn\'t do anything. Whoever tied it just liked tying knots.', { heart: 'chapter 6' }));
  look('h_cart', n0('It\'s a maintenance trolley. There\'s a sticker on it: "HOW AM I DRIVING? TELL SOMEBODY AT GRIP." It\'s been parked for sixty years.', { made: true, mark: ['grip'] }));
  look('h_outsign', n0('It says: "THIS FACTORY IS CLOSED. EVERYBODY CAN GO HOME. BY ORDER." Somebody\'s been polishing it.', { made: true }));
  look('h_smelter', n0('It\'s a smelter, and it\'s cold. There\'s a plate on the side: "TO STOP THE ENGINE: GREEN, THEN GOLD, THEN RED. NEVER, EVER RED FIRST." Someone\'s underlined EVER with a chisel.', { made: true }));
  look('h_crucible', 'There\'s a lump of something in the bottom. It was going to be a rifle. It\'s shaped like a duck now, and it\'s much better company.');
  look('h_barrels', n0('They\'re barrels of something green, from up in Spire. The labels say DO NOT BREATHE, DO NOT SPILL and DO NOT DRINK. Somebody\'s crossed out the last one, and then somebody else has put it back.', { heart: 'chapter 7' }));
  look('h_warehouse', n0('The door says "BAY AND COMPANY." It\'s empty. In the dust, there\'s a child\'s drawing of a train.', { heart: 'chapter 7', learn: ['ptolemy'] }));
  U.h_crepes = [(S) => [n0(S.quests.engine >= 3 ? 'It smells of butter. A sign on the front says "CRÊPES," and under it a smaller sign says "YES, REALLY."' : 'It\'s a hut, with its shutter down. You can still read the menu. "CRÊPES. SUGAR. LEMON, IF THERE\'S LEMON." There\'s soot on everything.', { heart: 'the table' })]];
  U.h_engine = [(S, api) => {
    if (S.flags.engineEnd && S.flags.engineEnd !== 'left') return [n0(S.flags.engineEnd === 'right' ? 'It\'s off. It\'s ticking, now and then, as it cools down. It sounds like something that\'s dreaming.' : 'It\'s off. It\'s also in two pieces. The other piece is in the roof.', { made: true })];
    if (S.flags.engineEnd) return [n0('It\'s still going. It makes a noise like a cow in a bucket, and every lamp in the village is lit.', { made: true, fx: 'engine' })];
    if (S.quests.engine !== 1) return [n0('It\'s an engine as big as a house, and it\'s running, and it isn\'t making anything. It\'s got three levers. You can feel it in your teeth.', { made: true, fx: 'engine' })];
    const end = (how, ...say) => { S.flags.engPull = ''; return [{ do: () => { S.flags.engineEnd = how; api.setQuest('engine', 2); } }, ...say]; };
    // Green, gold, red: kept as the letters e, o, r, since two of them start with a g.
    const at = S.flags.engPull || '', lever = (c, k) => ({ label: `Pull the ${c} lever.`, if: () => !at.includes(k), leave: true, then: [() => {
      const now = at + k;
      if (now[0] === 'r') return end('wrong', n0('You pull the red one. There\'s a small, polite "ping."', { made: true }), n0('Then there\'s a very large bang. When you can see again, you\'re sitting in an ore cart, and your eyebrows are warm. It\'s wonderfully quiet. It may be you, or it may be the engine.', { fx: 'boom' }));
      if (now === 'eor') return end('right', n0('You pull the red one. The engine slows down, and it slows down, and then it stops. You hadn\'t noticed how loud it was. You can hear your own coat.', { made: true, fx: 'clunk' }), n0('A slot opens in the front, and a little card comes out. It says "THANK YOU." You think that it\'s been waiting to print that for a very long time.'));
      if (now === 'oe' || now === 'er' || now === 'or') { S.flags.engPull = ''; return [n0('The engine coughs. All the levers go back up by themselves, and it carries on. That wasn\'t the right order. There may be some instructions near the smelters.', { made: true, fx: 'clunk' }), ...U.h_engine]; }
      S.flags.engPull = now; return [n0(k === 'e' ? 'You pull the green one. The noise goes down, from a roar to a grumble.' : 'You pull the gold one. The grumble turns into a hum. The lamps go dim, and then they come back.', { made: true, fx: 'clunk' }), ...U.h_engine];
    }] });
    return [n0(at ? 'The engine\'s waiting for the next lever.' : 'It\'s as big as a house. It has three levers: a red one, a gold one and a green one. The wire from the back goes to every lamp in the village.', { made: true, fx: 'engine' }), { menu: [lever('red', 'r'), lever('gold', 'o'), lever('green', 'e'),
      { label: 'Leave it running, for the light.', if: () => !at, leave: true, then: [(S2) => end('left', n0('You look at it for a while. It\'s an awful noise. But it isn\'t doing any harm now. It\'s only making light, and there\'s nowhere else in the whole of the Heart that\'s got that.', { made: true }), n0('You find some old blankets, and you wrap them round the loudest part. Now it sounds like a cow in a bucket, a little further off.'))] },
      { label: 'Leave it for now.', leave: true }] }];
  }];
  // Grip Station
  U.h_urns = [(S, api) => (S.quests.gripnames >= 3 ? [n0(`There are twenty-four names on the floor, in gold. ${{ with: 'The twenty-fifth is Magos Grisholm, and it\'s the same size as the others.', said: 'The twenty-fifth says "Magos Grisholm. He opened the door."', off: 'There\'s a gap at the end, about as long as another name. Nobody\'s said anything about it.' }[S.flags.grisholm]}`, { made: true })]
    : [n0('They\'re funeral urns, and they\'re in pieces. Somebody\'s tried to sort the ashes into heaps, with their fingers. You can see the marks.', { heart: 'the table' }), ...(listed(S, api, 'floor', n0('If you kneel down, there are names scratched in the floor, one in front of each place where an urn stood. You can read eight of them.', { made: true })) || [])])];
  U.h_pot = [(S, api) => [n0('It\'s the biggest cooking pot that you\'ve ever seen, and it\'s on its side. This was the canteen.', { heart: 'chapter 8' }), ...(listed(S, api, 'rota', n0('The washing-up rota\'s still pinned to the wall. There are eight names on it. Next to one of them, somebody\'s written "AGAIN??" and somebody\'s written "SORRY."', { made: true })) || [n0('There\'s a washing-up rota on the wall. It was somebody called Sage Limpet\'s turn.', { made: true })])]];
  const HUES = ['red', 'orange', 'green', 'blue', 'purple'], TUNE = [0, 2, 3, 4, 2];
  U.h_singer = [(S, api) => [{ do: () => api.notes(TUNE.map((i) => 'gripnote' + i)) }, n0(S.quests.gripsong >= 2 ? 'The big crystal sings, and all the others sing it back.' : 'It\'s a piece of the roof, and it\'s as tall as a door. When you get close to it, it sings. It\'s a tune with five notes. As it sings, it changes colour.', { made: true }), n0(`It goes ${TUNE.slice(0, -1).map((i) => HUES[i]).join(', ')}, and then ${HUES[TUNE[4]]} again.`)]];
  HUES.forEach((hue, i) => { U['h_tuned' + i] = [(S, api) => {
    api.notes(['gripnote' + i]);
    if (S.quests.gripsong !== 1) return [n0(`You flick the ${hue} crystal with your fingernail. It sings one note, and takes a long time to finish.`, { made: true })];
    const at = S.flags.gripAt || 0;
    if (i !== TUNE[at]) { S.flags.gripAt = i === TUNE[0] ? 1 : 0; return [n0(at ? `You strike the ${hue} crystal. It isn\'t the next note. All of the crystals go quiet, as if somebody\'s said something at dinner. ${i === TUNE[0] ? 'But it could be the first note again.' : 'You\'ll have to start again.'}` : `You strike the ${hue} crystal. It\'s a lovely note, but the tune doesn\'t start with it.`, { made: true })]; }
    S.flags.gripAt = at + 1;
    if (at + 1 < TUNE.length) return [n0(`You strike the ${hue} crystal. ${['That\'s the first note. Something overhead hums.', 'That\'s two. The bits of crystal on the floor have started to tremble.', 'That\'s three. Somebody by the urns has stopped talking.', 'That\'s four. You find that you\'re holding your breath.'][at]}`, { made: true })];
    return [{ do: () => { S.flags.gripAt = 0; api.notes(TUNE.concat(TUNE).map((k) => 'gripnote' + k)); api.setQuest('gripsong', 2); } }, n0('That\'s five. For a moment there\'s nothing. Then the big one by the platform sings it back to you.', { made: true }), n0('Then the ones along the wall sing it, and then the heaps do, and then all the splinters on the floor, thousands of them. It fills the whole station up to the top. The two sages have stopped what they were doing. One of them\'s got his rifle over his heart, like a hat.')];
  }]; });
  look('h_still', n0('It\'s an alchemist\'s bench. One bottle\'s marked "SMOKE, PURPLE." One\'s marked "SMOKE, MORE PURPLE." One of them isn\'t marked, and it\'s waving.', { made: true }));
  look('h_griptower', n0('This was the middle of Grip Station. It had four floors, and a library, and a very large clock. It all came down on one night, and it\'s still settling.', { heart: 'chapter 9' }));
  // The stair, Stepwell and the library
  U.h_chest = [(S, api) => {
    if (S.flags.crabBeaten) return [n0('The chest\'s empty. A very small blue crab has moved in. It holds up one claw, to show you that it\'s taken.', { made: true })];
    return [n0('It\'s a red chest, on a landing, in the middle of nowhere. There\'s a crab on top of it. The crab\'s as big as a cow.', { heart: 'chapter 9', fx: 'crabclack' }), { menu: [
      { label: 'Fight the crab for the chest. (A fight)', leave: true, then: [{ battle: 'bigcrab', win: [n0('The crab goes off up the wall, sideways. It leaves its second-best shell behind, the way that you\'d leave a hat.', { made: true }), n0('Inside the chest there\'s a red velvet cushion, with a dent in it where a ruby was. Somebody\'s left some coins in the dent, and a note. It says "SORRY. WE NEEDED IT."'), { do: () => { S.flags.crabBeaten = true; api.give('crabshell'); api.earn(180); } }], lose: [{ do: () => api.carriedOut('coralstair', 7, 3, 0) }, n0('You\'re at the top of the stair. The crab\'s carried you all the way up, by the collar, and put you down facing the exit.', { made: true })] }] },
      { label: 'Let it have the chest.', leave: true, then: [n0('You take a step back, and you put your hands behind you. The crab looks at you for a moment. Then it shuffles up, as if it\'s making room.', { made: true })] }] }];
  }];
  look('h_throne', n0('It\'s a throne made of coral, and it\'s much too big for anybody. There\'s a hole in the back of it, about as big as your thumb. That\'s where the shot went.', { heart: 'the epilogue' }));
  look('h_bleachers', n0('They\'re rows of stone seats. There was a wedding here, and then there was wrestling, and people say that you couldn\'t always tell which. There\'s confetti in the cracks.', { heart: 'chapter 12' }));
  U.h_coraldoor = [(S) => (S.flags.libraryOpen ? [] : [n0('It\'s a door, and it\'s grown here. It\'s all coral, and it hasn\'t got a handle. There\'s a small sign, about as high as your knee: "LIBRARY. PLEASE ASK A MONK."', { heart: 'chapter 11' })])];
  look('h_lotus', n0('There\'s a white flower on the water, as big as a table. Every so often it breathes out, and all the lamps burn a bit brighter.', { made: true }));
  U.h_shelf = [(S, api) => { const T = ['HOW TO BREATHE, IN NINE VOLUMES. Volume One is by far the most read.', 'A SAILOR\'S GUIDE TO STAIRS.', 'WHAT THE MOON SAID, by somebody who wasn\'t listening.', 'MY LIFE AS A BARNACLE. It starts slowly, and then it stays there.', 'THE TWO HUNDRED BEST KNOTS. Somebody\'s written in the margin: "201."', 'A CHILD\'S BOOK OF EELS. A child has been sick on it.']; const n = S.flags.shelved = ((S.flags.shelved || 0) % T.length) + 1; return [n0(`You take down a book. It\'s ${T[n - 1]}`, { made: true })]; }];
  look('h_readdesk', 'There\'s a book chained to the desk. The chain\'s to stop it floating away.');
  look('h_drying', 'There\'s a washing line, with pages on it. The one on the end says "...and so they all" and then it\'s too wet to read.');
  look('h_ledge', 'It\'s a post for tying up boats. Under it, somebody\'s scratched "ROBERT WAS HERE," and under that, "SO WAS ROBERT."');

  // ------------------------------------------------ somebody you know already
  const knows = (id, about) => Object.assign(W.npcs.find((n) => n.id === id).about, about);
  knows('osric', { heart: { made: true, say: ['My sister Gwenda says that there\'s a whole country under the end of my rope. She went to measure it. She writes to me every week, and every week it\'s got deeper.'], mark: ['waydown'] }, waydown: { made: true, say: ['That\'s where Gwenda is. The way down\'s in the tunnels, a long way past the end of the rope. Take a light, and tell her that I\'m eating properly.'] } });
  knows('hester', { heart: { made: true, say: ['The walls are WARM down there, and they\'ve got a pattern. Osric says that some rocks are warm. Nobody MAKES a pattern by accident, Osric!'], mark: ['waydown'] } });
  knows('robert', { heart: { made: true, say: ['There was a Broken Drum down there, before there was one up here. I\'ve never been. I don\'t like a cellar that goes on.'] } });
  W.asides.robert = [...(W.asides.robert || []),
    { label: 'I\'ve got your bell. It\'s from the Broken Drum.', if: (S) => S.quests.lastorders === 2, leave: true, then: [n0('Robert puts down the glass that he\'s drying. He takes the bell in both hands, and he turns it round until he\'s found the writing.', { made: true }), { say: '"Last orders." Look at that. It\'s still got the salt on.', made: true },
      n0('He gets up on a stool, and hangs it over the bar. He rings it once. It goes all through the room, and everybody stops talking. A gnome takes his hat off, and he looks at it, as if he doesn\'t know why he did that.', { fx: 'heartbell' }), { say: 'I\'m not going to use it for closing time. I\'ll ring it when somebody\'s come home.', mood: 'pleased' }, { do: (S, api) => { api.take('drumbell'); api.setQuest('lastorders', 3); api.earn(200); api.token('There\'s a bell over the bar, and you know where it\'s been.'); } }] },
    post('drum', [n0('Robert reads it standing up. It\'s from the man who kept the Broken Drum, in Divesse. He got out. He came up through the dark with one bag, and he saw this tavern, with his own sign on it, and he sat down in the road.', { made: true }), { say: 'He says, "They\'ve got my name over your door. I don\'t want it back. I\'d only like to know if you\'re looking after it."' }, { say: 'He\'s going to come in on a Thursday. He doesn\'t say which. ... I\'d better wipe the tables.' }], [{ say: 'That isn\'t for me. It\'s a nice letter, though. I hope that he gets it.', made: true }]),
  ];
  return { LETTERS, SKY, VIRTUES, TUNE, HUES };
})();
