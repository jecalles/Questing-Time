/*
 * The one saved game. It is kept in this browser and nowhere else, under one
 * key, and there is no list of slots. Nothing here draws or asks anything:
 * engine.js says when to write, and asks before anybody is replaced.
 *
 * A save from an older version is filled in by fill(). Whenever a save gains
 * something new, fill() has to supply it, and tools/check-saves.mjs has to be
 * given a copy of a save from before (tools/saves/).
 */
window.QT_SAVE = (() => {
  const KEY = 'qt-board-save-v1';
  const some = (n) => Math.floor(Math.random() * n);
  /** A name for one adventurer that no other has, so that a server can tell them apart. It is not a secret. */
  const newHero = () => Array.from({ length: 3 }, () => some(36 ** 5).toString(36).padStart(5, '0')).join('');

  /** Somebody new, standing in the square on the first morning. */
  function fresh(W, name, race, body) {
    const align = {};
    for (const [id, f] of Object.entries(W.factions)) align[id] = 1 + (f.kin.includes(race) ? 1 : 0);
    return {
      v: 1, hero: newHero(), name, race, calling: 'none', body, kit: body.cloth % 6 || 0, dice: { ...W.races[race].dice }, health: 0, tokens: 0,
      copper: W.start.copper, items: { ...W.start.items }, flags: {}, quests: {}, align,
      map: W.start.map, x: W.start.x, y: W.start.y, dir: W.start.dir, ale: 0, lit: false, giggle: false,
      clock: 8, seed: some(1e9), marks: {}, walked: [], known: {}, heard: {}, been: {}, days: {}, tally: {},
    };
  }
  /** You've said what you do. It moves your dice and it may bring some magic with it, and you're only asked once. Any calling with a way of doing magic that isn't yours is no good to you: see `open`. */
  function called(W, s, calling) {
    const c = W.callings[calling], f = c.kin; s.calling = calling; s.dice = W.diceFor(s.race, calling);
    if (f) s.align[f] = Math.min(4, s.align[f] + 1);
    if (c.way && !s.flags.way) { s.flags.way = c.way; if (s.quests.spells === 1) s.quests.spells = 2; }
    return s;
  }
  /** What you could say you do. If you've already chosen how you do magic, that rules out the callings that do it another way. */
  const open = (W, s) => Object.keys(W.callings).filter((k) => !W.callings[k].way || !s.flags.way || W.callings[k].way === s.flags.way);
  /** Bring a save of any age up to now. `bodyFor(race, kit)` is the look it always had. Null if it is not a save. */
  function fill(W, s, bodyFor) {
    if (!s || s.v !== 1 || !W.races[s.race]) return null;
    const taken = W.flyers.filter((f) => f.quest && s.quests[f.quest]);
    // from before there was a map or a clock
    if (!s.marks) { s.marks = {}; s.walked = []; s.clock = 8; s.seed = some(1e9); for (const f of taken) for (const id of f.mark || []) s.marks[id] = 'pencil'; }
    // from before you could ask about things
    if (!s.known) {
      s.known = {}; s.heard = {};
      for (const f of taken) for (const id of f.learn || []) s.known[id] = 1;
      for (const i of Object.keys(s.items)) for (const id of (W.items[i] || {}).learn || []) s.known[id] = 1;
    }
    // from before you could choose how you look
    s.body = { ...bodyFor(s.race, s.kit || 0), ...s.body }; // the lists have grown since some of them
    for (const [id, f] of Object.entries(W.factions)) if (s.align[id] === undefined) s.align[id] = 1 + (f.kin.includes(s.race) ? 1 : 0);
    // from before the last farm, the lake and the camp were on the Forest road: you got to them from the City, and not by way of Hamlet
    // from before anybody kept a list of the maps you have stood on. It says where you can follow somebody to
    if (!s.been) { s.been = {}; for (const [id, how] of Object.entries(s.marks)) if (how === 'ink' && W.places[id] && W.places[id].go) s.been[W.places[id].go.map] = 1; }
    // from before anybody counted how long you play (seconds, for each real day), or how often you do some things
    if (!s.hero) s.hero = newHero();
    if (!s.days) s.days = {};
    // from before anybody asked what you do. Empty means that you haven't been asked yet, and engine.js asks
    if (typeof s.calling !== 'string' || (s.calling && !W.callings[s.calling])) s.calling = '';
    if (!s.tally) s.tally = {};
    const east = ['lastfarm', 'lake', 'camp'], north = ['hamlet', 'squirreltree', 'weststop', 'northstop'];
    s.walked = [...new Set(s.walked.map((k) => { const [a, b] = k.split('-'), far = [a, b].find((q) => east.includes(q)); return far && [a, b].some((q) => north.includes(q)) ? ['city', far].sort().join('-') : k; }))];
    if (s.map === 'camp' && s.x > 27) s.x = 27; // the road goes on at that end now
    // from before you could see Bramblebeard's table
    if (s.flags.car === 'won') { s.flags.tableBare = true; if (s.flags.bridged) s.flags.tableGone = true; }
    // from when a ward on yourself went under the same name as the one on the library door, which it stopped you from ever warding
    if (typeof s.flags.warded === 'number') { s.flags.wardOn = s.flags.warded; if (s.flags.wardFor) s.flags.warded = true; else delete s.flags.warded; }
    // the ground may have changed under somebody since
    const row = W.maps[s.map] && W.maps[s.map].rows[s.y], c = row && W.legend[row[s.x]];
    if (!c || (c.solid && !c.unless && !(c.alt || []).some((a) => (a.when ? a.when(s, null) : s.flags[a.flag]) && !a.solid))) Object.assign(s, { map: W.start.map, x: W.start.x, y: W.start.y, dir: W.start.dir });
    return s;
  }

  let works = null, last = 0;
  /** Does this browser keep anything? A private window may not. */
  function keeps() {
    if (works === null) try { localStorage.setItem(KEY + '-try', '1'); localStorage.removeItem(KEY + '-try'); works = true; } catch (e) { works = false; }
    return works;
  }
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); works = true; last = Date.now(); } catch (e) { works = false; } }

  /** When it last saved, in words, for the Sheet. */
  function said() {
    if (!keeps()) return 'This browser is not keeping your game. It will be gone when you close the page.';
    const m = Math.floor((Date.now() - last) / 60000);
    return `Saved ${!last || m < 1 ? 'just now' : m === 1 ? 'a minute ago' : `${m} minutes ago`}, in this browser.`;
  }
  return { KEY, fresh, called, open, fill, read, write, keeps, said };
})();
