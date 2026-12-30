/*
 * Fights for more than one: two to four people, against one thing.
 *
 * Everybody chooses at once, and then the round happens. What is being fought is a
 * `kit`, and there are two sorts:
 *
 *   mixed(foes)     Fillibus's four elementals in one. It is made of something else every round:
 *       fire          if nobody harms it that round, it goes for everybody
 *       water         one person hitting it goes straight through. It takes two at once
 *       stone         very hard, and too slow to hit back. It cracks each time it is harmed
 *       wind          it goes round whoever is standing in front, and at two people
 *   side(id, def, tough)   any enemy in world.js, with more of it for more people, and more again if it is `tough`. It keeps its own dice, and:
 *       a swarm       goes for everybody, and gets in the way of anybody hitting it until somebody finds the root
 *       a crew        goes for one more person than anything else would
 *       `cracks`, `drop` and `trip` do what they do in rules.js
 *
 * Nobody is in charge: step.js keeps everybody together, and says how. A kit has
 * the rules that it wants, in `game`.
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
  const MOST = 4, ROUNDS = 20, SPARKS = 2; // people, rounds before it is stopped, and sparks for each person
  const NONE = 0, HIT = 1, FRONT = 2, TRICK = 3, HELP = 8, SHOUT = 12, SPARK = 13, { GONE, WAIT } = STEP;
  // The numbers that say how hard it is, for the mixed one and then for anything else. `more` is how much more of it there is for one, two, three and four people.
  const CON = 8, PRO = 12, HARD = 20, DC = 7;
  const END = [0, 5, 10, 18, 27], MORE = [0, 1, 2, 3.4, 5.4];

  /** What it is made of in a round. All four come before any comes again, and never the same one twice running. */
  function form(seed, round) {
    const turn = (k) => { const rnd = dice(seed, 1000 + k), a = [...FORMS]; for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const k = Math.floor(round / 4), now = turn(k); let before = null;
    for (let i = 0; i <= k; i++) { const a = turn(i); if (a[0] === before) a.push(a.shift()); before = a[3]; if (i === k) return a[round % 4]; }
    return now[round % 4];
  }
  const up = (m) => !m.gone && m.health < 4;

  /**
   * The rules, for a kind of fight:
   *   foes      { form: its entry in `enemies` }: what can be tried on it, and its Wisdom and Instinct
   *   form(seed, round), con, pro, end(people), up    which form; its dice; how much of it there is; and what is added to the DC of a trick
   *   does      { form: { all, through, slow, cracks, round, swarm, crew, trip, drop } }: what is odd about it
   */
  function kit({ foes, form: which, con, pro, end, up: more, does, dc, stand }) {
    const what = (f) => does[f] || {}, tricks = (f) => foes[f].tricks, dcOf = (t) => t.dc + more, now = (st) => which(st.seed, st.round);
    /** A fight at its beginning. `party` is a flat list of sheets. */
    function begin(seed, party) {
      const men = STEP.people(party);
      return { seed, men, round: 0, clicks: 0, end: end(men.length), con: { ...con }, edge: -1, shield: -1, dazed: 0, footing: false, dropped: false, over: null };
    }
    const proOf = (st, f) => (st.dropped ? foes[f].drop.dice.pro : pro), other = (st, f, s) => (st.dropped ? foes[f].drop : foes[f]).dice[s];

    /** What somebody could do this round: [act]. */
    function options(st, i) {
      const m = st.men[i], f = now(st);
      if (m.gone) return [];
      if (!up(m)) return [SHOUT];
      return [HIT, FRONT, ...TRY.map((s, k) => (tricks(f).some((t) => t.stat === s) && !m.used[f + s] ? TRICK + k : -1)).filter((a) => a > 0), ...(m.spark && (m.used.spark || 0) < SPARKS ? [SPARK] : []),
        ...st.men.map((o, j) => (j !== i && !o.gone && o.health >= 2 ? HELP + j : -1)).filter((a) => a > 0)];
    }

    /**
     * Play one round. `acts` is one for each person. It changes `st`, and returns what happened, in order:
     *   { k, i, j, roll, n, ... , after }    `i` did it, `j` had it done to them, `n` clicks; `after` is how things stand then
     */
    function resolve(st, acts) {
      const out = [], f = now(st), odd = what(f), men = st.men;
      const tell = (e) => out.push({ ...e, form: f, after: { health: men.map((m) => m.health), gone: men.map((m) => m.gone), clicks: st.clicks, end: st.end } });
      const whole = st.dropped;
      R.using(dice(st.seed, st.round), () => {
        const front = [], low = (m, s) => (m.health >= 3 && R.PROACTIVE[s] ? -1 : 0);
        let harmed = false;
        const harm = (n) => {
          st.clicks = Math.min(st.end, st.clicks + n); harmed = true; if (st.clicks >= st.end) st.over = 'win';
          if (odd.cracks) st.con[f] = Math.max(4, R.stepDown(st.con[f]));
          if (odd.drop && !st.dropped && st.clicks >= st.end * odd.drop) { st.dropped = true; st.con[f] = foes[f].drop.dice.con; }
        };
        const test = (m, s, dc2, mode = 0) => { const r = R.roll(m.dice[s], R.netMode([mode, low(m, s)]), dc2), ok = r.total >= dc2; if (!ok) m.tokens += 1; return { ok, roll: { stat: s, die: m.dice[s], a: r, dc: dc2 } }; };
        const each = (want, fn) => acts.forEach((a, i) => { if (!st.over && !men[i].gone && want(a, men[i])) fn(men[i], i, a); });
        acts.forEach((a, i) => { if (a === GONE && !men[i].gone) {
          const n = men.filter((m) => !m.gone).length; men[i].gone = true;
          if (n > 1) st.end = st.clicks + Math.max(1, Math.ceil(((st.end - st.clicks) * end(n - 1)) / end(n))); // there is less of it for fewer people
          tell({ k: 'gone', i });
        } });
        each((a, m) => a === FRONT && up(m), (m, i) => { front.push(i); tell({ k: 'front', i }); });
        each((a, m) => a === NONE && up(m), (m, i) => tell({ k: 'none', i }));
        each((a, m) => a === SHOUT && !up(m), (m, i) => { const r = test(m, 'cha', dc); if (r.ok) st.edge = Math.max(st.edge, st.round); tell({ k: 'shout', i, ...r }); });
        each((a, m) => a >= TRICK && a < HELP && up(m), (m, i, a) => {
          const t = tricks(f).find((k) => k.stat === TRY[a - TRICK]); if (!t || m.used[f + t.stat]) return;
          m.used[f + t.stat] = true;
          const r = test(m, t.stat, dcOf(t), t.lie && m.trickster ? 1 : 0), g = t.effect;
          if (r.ok) { if (g.edge) st.edge = st.round + 1; if (g.shield) st.shield = st.round + 1; if (g.footing) st.footing = true; if (g.dazed) st.dazed = Math.max(st.dazed, g.dazed); if (g.clicks) harm(g.clicks); }
          tell({ k: 'trick', i, stat: t.stat, ...r, n: r.ok && g.clicks ? g.clicks : 0 });
        });
        const hits = (a, m) => up(m) && (a === HIT || (a === SPARK && m.spark && (m.used.spark || 0) < SPARKS));
        const hitters = acts.filter((a, i) => hits(a, men[i])).length, alone = men.filter(up).length < 2;
        each(hits, (m, i, act) => {
          const spark = act === SPARK; if (spark) m.used.spark = (m.used.spark || 0) + 1;
          if (odd.through && hitters < 2 && !alone) return tell({ k: 'through', i });
          const s = spark ? m.spark.stat : m.dice.int > m.dice.pro ? 'int' : 'pro', foe = spark ? m.spark.resist : 'con', die = foe === 'con' ? st.con[f] : other(st, f, foe);
          const a = R.roll(m.dice[s], R.netMode([st.edge >= st.round ? 1 : 0, !spark && s === 'pro' && !m.armed ? -1 : 0, !spark && odd.swarm && !st.footing ? -1 : 0, low(m, s)])), b = R.roll(die), n = R.clicksFor(a.total - b.total);
          if (a.total < b.total) m.tokens += 1;
          if (n) harm(n);
          return tell({ k: spark ? 'spark' : 'hit', i, n, roll: { stat: s, die: m.dice[s], a, foe, foeDie: die, b } });
        });
        each((a, m) => a >= HELP && a < SHOUT && up(m), (m, i, a) => {
          const o = men[a - HELP]; if (!o || o === m || o.gone || !o.health) return;
          const down = o.health >= 4, r = test(m, 'wis', dc - 1);
          if (r.ok) o.health = down ? 2 : o.health - 1;
          tell({ k: 'help', i, j: a - HELP, down, ...r });
        });
        if (st.over) return;
        if (st.dropped && !whole) tell({ k: 'drop' });
        // Its turn.
        const foePro = proOf(st, f);
        const swing = (j, all) => {
          const m = men[j], s = R.defence(m), a = R.roll(foePro), b = R.roll(m.dice[s], front.includes(j) || m.warded || st.shield >= st.round ? 1 : 0), n = R.clicksFor(a.total - b.total);
          m.health = Math.min(4, m.health + n);
          tell({ k: 'swing', j, n, all, fell: m.health >= 4, roll: { foe: 'pro', foeDie: foePro, a, stat: s, die: m.dice[s], b } });
        };
        const standing = () => men.map((m, j) => j).filter((j) => up(men[j]));
        const some = (n) => { const a = standing(), got = []; while (a.length && got.length < n) got.push(...a.splice(R.d(a.length) - 1, 1)); return got; };
        if (st.dazed > 0) { st.dazed -= 1; tell({ k: 'dazed' }); } else if (odd.slow) tell({ k: 'slow' });
        else if (odd.trip && R.roll(other(st, f, odd.trip.stat), 0, odd.trip.dc).total < odd.trip.dc) tell({ k: 'trip' });
        else if (odd.all && !harmed) { tell({ k: 'grown' }); for (const j of standing()) swing(j, true); } else if (odd.swarm) for (const j of standing()) swing(j, true);
        else if (odd.round) for (const j of some(2)) swing(j);
        else { const n = (men.filter((m) => !m.gone).length > 2 ? 2 : 1) + (odd.crew ? 1 : 0), up2 = front.filter((j) => up(men[j])); if (up2.length) for (let k = 0; k < n; k++) { const j = up2[k % up2.length]; if (up(men[j])) swing(j); } else for (const j of some(n)) swing(j); }
        if (!men.some(up)) st.over = 'lose';
      });
      st.round += 1;
      if (!st.over && st.round >= ROUNDS) st.over = 'time';
      return out;
    }
    const game = { most: MOST, least: stand ? 2 : 1, rounds: ROUNDS, begin, resolve, stand: stand || (() => HIT) };
    return { game, options, form: which, now, tricks, dcOf, dc, help: dc - 1, what, foe: (st, f, s) => (s === 'con' ? st.con[f] : other(st, f, s)), begin, resolve };
  }

  /** Sir Jasper, who stands in for anybody who comes to the mixed one alone. He was once alive, and remembers what one does. */
  function jasper(st, i) {
    const m = st.men[i], f = form(st.seed, st.round), fallen = st.men.findIndex((o, j) => j !== i && !o.gone && o.health >= 4);
    if (!up(m)) return SHOUT;
    if (fallen >= 0 && f !== 'puddle') return HELP + fallen;
    if (f === 'pebble' && !m.used.pebblecon) return TRICK + 1;
    return f === 'ember' && st.men.some((o) => o.health >= 2) ? FRONT : HIT;
  }
  const mixed = (foes) => kit({ foes, form, con: { ember: CON, puddle: CON, pebble: HARD, draught: CON }, pro: PRO, end: (n) => END[n], up: DC - 5, dc: DC, stand: jasper,
    does: { ember: { all: true }, puddle: { through: true }, pebble: { slow: true, cracks: true }, draught: { round: true } } });
  const side = (id, def, tough = 1) => kit({ foes: { [id]: def }, form: () => id, con: { [id]: def.dice.con }, pro: def.dice.pro, end: (n) => Math.round((def.yield || def.dead) * MORE[n] * tough), up: 0, dc: 5,
    does: { [id]: { swarm: def.kind === 'swarm', crew: def.kind === 'crew', cracks: !!def.cracks, trip: def.trip, drop: def.drop ? def.drop.at / def.dead : 0 } } });

  const bout = (k, { mine, spare, tell, random }) => STEP.together({ game: k.game, mine, spare, tell, random });
  return { FORMS, STATS, TRY, MOST, ROUNDS, SPARKS, NONE, HIT, FRONT, TRICK, HELP, SHOUT, SPARK, GONE, WAIT, CELLS, form, mixed, side, sheet: STEP.sheet, bout, end: (n) => END[n], up };
})();
