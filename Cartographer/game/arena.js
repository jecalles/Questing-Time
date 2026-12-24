/*
 * The mixed one: Fillibus's four elementals in one, for two to four people.
 *
 * Everybody chooses at once, and then the round happens. What it does changes
 * with what it is made of, which is something else every round:
 *
 *   fire    if nobody harms it that round, it goes for everybody
 *   water   one person hitting it goes straight through. It takes two at once
 *   stone   very hard, and too slow to hit back. It cracks each time it is harmed
 *   wind    it goes round whoever is standing in front, and at two people
 *
 * Nobody is in charge: step.js keeps everybody together, and says how.
 *
 * Nothing here draws, makes a sound or has any words in it. engine.js shows it,
 * world.js has the words, and tools/check-arena.mjs plays it with slow lines
 * and people who walk off, and says how hard it is.
 */
window.QT_ARENA = (() => {
  'use strict';
  const R = window.QT_RULES, STEP = window.QT_STEP, { STATS, CELLS, dice } = STEP;
  const TRY = ['int', 'con', 'wis', 'cha', 'ins'];
  const FORMS = ['ember', 'puddle', 'pebble', 'draught'];
  const MOST = 4, ROUNDS = 20; // people, and rounds before Fillibus stops it
  const NONE = 0, HIT = 1, FRONT = 2, TRICK = 3, HELP = 8, SHOUT = 12, { GONE, WAIT } = STEP;
  const CON = 8, PRO = 12, HARD = 20, DC = 7; // the numbers that say how hard it is. `end` is the other
  const end = (n) => [0, 5, 10, 18, 27][n];

  /** What it is made of in a round. All four come before any comes again, and never the same one twice running. */
  function form(seed, round) {
    const turn = (k) => { const rnd = dice(seed, 1000 + k), a = [...FORMS]; for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const k = Math.floor(round / 4), now = turn(k); let before = null;
    for (let i = 0; i <= k; i++) { const a = turn(i); if (a[0] === before) a.push(a.shift()); before = a[3]; if (i === k) return a[round % 4]; }
    return now[round % 4];
  }

  /** A fight at its beginning. `party` is a flat list of sheets. */
  function begin(seed, party) {
    const men = STEP.people(party);
    return { seed, men, round: 0, clicks: 0, end: end(men.length), con: { ember: CON, puddle: CON, pebble: HARD, draught: CON }, edge: -1, shield: -1, dazed: 0, over: null };
  }
  const up = (m) => !m.gone && m.health < 4;
  const now = (st) => form(st.seed, st.round);
  const dcOf = (t) => t.dc + DC - 5;

  /** What somebody could do this round: [act]. */
  function options(st, i, tricks) {
    const m = st.men[i], f = now(st);
    if (m.gone) return [];
    if (!up(m)) return [SHOUT];
    return [HIT, FRONT, ...TRY.map((s, k) => (tricks[f].some((t) => t.stat === s) && !m.used[f + s] ? TRICK + k : -1)).filter((a) => a > 0),
      ...st.men.map((o, j) => (j !== i && !o.gone && o.health >= 2 ? HELP + j : -1)).filter((a) => a > 0)];
  }

  /** Sir Jasper. He was once alive, and remembers what one does. */
  function jasper(st, i) {
    const m = st.men[i], f = now(st), fallen = st.men.findIndex((o, j) => j !== i && !o.gone && o.health >= 4);
    if (!up(m)) return SHOUT;
    if (fallen >= 0 && f !== 'puddle') return HELP + fallen;
    if (f === 'pebble' && !m.used.pebblecon) return TRICK + 1;
    return f === 'ember' && st.men.some((o) => o.health >= 2) ? FRONT : HIT;
  }

  /**
   * Play one round. `acts` is one for each person. It changes `st`, and returns what happened, in order:
   *   { k, i, j, roll, n, ... , after }    `i` did it, `j` had it done to them, `n` clicks; `after` is how things stand then
   */
  function resolve(st, acts, tricks) {
    const out = [], f = now(st), men = st.men;
    const tell = (e) => out.push({ ...e, form: f, after: { health: men.map((m) => m.health), gone: men.map((m) => m.gone), clicks: st.clicks, end: st.end } });
    R.using(dice(st.seed, st.round), () => {
      const front = [], low = (m, s) => (m.health >= 3 && R.PROACTIVE[s] ? -1 : 0);
      let harmed = false;
      const harm = (n) => { st.clicks = Math.min(st.end, st.clicks + n); harmed = true; if (f === 'pebble') st.con.pebble = Math.max(4, R.stepDown(st.con.pebble)); if (st.clicks >= st.end) st.over = 'win'; };
      const test = (m, s, dc, mode = 0) => { const r = R.roll(m.dice[s], R.netMode([mode, low(m, s)]), dc), ok = r.total >= dc; if (!ok) m.tokens += 1; return { ok, roll: { stat: s, die: m.dice[s], a: r, dc } }; };
      const each = (want, fn) => acts.forEach((a, i) => { if (!st.over && !men[i].gone && want(a, men[i])) fn(men[i], i, a); });
      acts.forEach((a, i) => { if (a === GONE && !men[i].gone) {
        const n = men.filter((m) => !m.gone).length; men[i].gone = true;
        if (n > 1) st.end = st.clicks + Math.max(1, Math.ceil(((st.end - st.clicks) * end(n - 1)) / end(n))); // there is less of it for fewer people
        tell({ k: 'gone', i });
      } });
      each((a, m) => a === FRONT && up(m), (m, i) => { front.push(i); tell({ k: 'front', i }); });
      each((a, m) => a === NONE && up(m), (m, i) => tell({ k: 'none', i }));
      each((a, m) => a === SHOUT && !up(m), (m, i) => { const r = test(m, 'cha', DC); if (r.ok) st.edge = st.round; tell({ k: 'shout', i, ...r }); });
      each((a, m) => a >= TRICK && a < HELP && up(m), (m, i, a) => {
        const t = tricks[f].find((k) => k.stat === TRY[a - TRICK]); if (!t || m.used[f + t.stat]) return;
        m.used[f + t.stat] = true;
        const r = test(m, t.stat, dcOf(t), t.lie && m.trickster ? 1 : 0), g = t.effect;
        if (r.ok) { if (g.edge) st.edge = st.round + 1; if (g.shield) st.shield = st.round + 1; if (g.dazed) st.dazed = Math.max(st.dazed, g.dazed); if (g.clicks) harm(g.clicks); }
        tell({ k: 'trick', i, stat: t.stat, ...r, n: r.ok && g.clicks ? g.clicks : 0 });
      });
      const hitters = acts.filter((a, i) => a === HIT && up(men[i])).length, alone = men.filter(up).length < 2;
      each((a, m) => a === HIT && up(m), (m, i) => {
        if (f === 'puddle' && hitters < 2 && !alone) return tell({ k: 'through', i });
        const s = m.dice.int > m.dice.pro ? 'int' : 'pro', a = R.roll(m.dice[s], R.netMode([st.edge >= st.round ? 1 : 0, s === 'pro' && !m.armed ? -1 : 0, low(m, s)])), b = R.roll(st.con[f]), n = R.clicksFor(a.total - b.total), die = st.con[f];
        if (a.total < b.total) m.tokens += 1;
        if (n) harm(n);
        return tell({ k: 'hit', i, n, roll: { stat: s, die: m.dice[s], a, foe: 'con', foeDie: die, b } });
      });
      each((a, m) => a >= HELP && a < SHOUT && up(m), (m, i, a) => {
        const o = men[a - HELP]; if (!o || o === m || o.gone || !o.health) return;
        const down = o.health >= 4, r = test(m, 'wis', DC - 1);
        if (r.ok) o.health = down ? 2 : o.health - 1;
        tell({ k: 'help', i, j: a - HELP, down, ...r });
      });
      if (st.over) return;
      // Its turn.
      const swing = (j, all) => {
        const m = men[j], s = R.defence(m), a = R.roll(PRO), b = R.roll(m.dice[s], front.includes(j) || st.shield >= st.round ? 1 : 0), n = R.clicksFor(a.total - b.total);
        m.health = Math.min(4, m.health + n);
        tell({ k: 'swing', j, n, all, fell: m.health >= 4, roll: { foe: 'pro', foeDie: PRO, a, stat: s, die: m.dice[s], b } });
      };
      const standing = () => men.map((m, j) => j).filter((j) => up(men[j]));
      const some = (n) => { const a = standing(), got = []; while (a.length && got.length < n) got.push(...a.splice(R.d(a.length) - 1, 1)); return got; };
      if (st.dazed > 0) { st.dazed -= 1; tell({ k: 'dazed' }); } else if (f === 'pebble') tell({ k: 'slow' });
      else if (f === 'ember' && !harmed) { tell({ k: 'grown' }); for (const j of standing()) swing(j, true); } else if (f === 'draught') for (const j of some(2)) swing(j);
      else { const n = men.filter((m) => !m.gone).length > 2 ? 2 : 1, up2 = front.filter((j) => up(men[j])); if (up2.length) for (let k = 0; k < n; k++) { const j = up2[k % up2.length]; if (up(men[j])) swing(j); } else for (const j of some(n)) swing(j); }
      if (!men.some(up)) st.over = 'lose';
    });
    st.round += 1;
    if (!st.over && st.round >= ROUNDS) st.over = 'time';
    return out;
  }

  /** All of that, as step.js wants it. `tricks` is what can be tried on each of its four shapes. */
  const game = (tricks) => ({ most: MOST, least: 2, rounds: ROUNDS, begin, resolve: (st, acts) => resolve(st, acts, tricks), stand: jasper });
  const PLAIN = game({});
  const clean = (c) => STEP.clean(c, PLAIN), room = (claims) => STEP.room(claims, PLAIN);
  const bout = ({ mine, jas, tricks, tell, random }) => STEP.together({ game: game(tricks), mine, spare: jas, tell, random });
  return { FORMS, STATS, TRY, MOST, NONE, HIT, FRONT, TRICK, HELP, SHOUT, GONE, WAIT, CELLS, form, now, begin, options, resolve, jasper, sheet: STEP.sheet, clean, bout, room, dcOf, end, up, dc: DC, help: DC - 1 };
})();
