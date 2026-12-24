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
 * Nobody is in charge. A whole fight is a number (the seed), who was in it, and
 * a list of what each of them did, round by round. The dice come from the seed, so
 * everybody works out the same fight. Players hear from each other about twice a
 * second, and each carries a claim:
 *
 *   [who, ready, seed, round, act, party, log]
 *
 * `who` is a number made up for the evening. While people gather, seed is 0 and
 * `party` is your own sheet. In a fight, `party` is everybody's, `log` is every
 * round so far, and `act` is what you have chosen for round `round`, or WAIT. When you know
 * what everybody has chosen, you can write the round down. The longest log is
 * the true one, so somebody who missed a round catches up.
 *
 * Nothing here draws, makes a sound or has any words in it. engine.js shows it,
 * world.js has the words, and tools/check-arena.mjs plays it with slow lines
 * and people who walk off, and says how hard it is.
 */
window.QT_ARENA = (() => {
  'use strict';
  const R = window.QT_RULES;
  const STATS = ['pro', 'con', 'int', 'wis', 'cha', 'ins'], TRY = ['int', 'con', 'wis', 'cha', 'ins'];
  const FORMS = ['ember', 'puddle', 'pebble', 'draught'];
  const MOST = 4, ROUNDS = 20, CELLS = 9; // people, rounds before Fillibus stops it, and numbers on a sheet
  const NONE = 0, HIT = 1, FRONT = 2, TRICK = 3, HELP = 8, SHOUT = 12, GONE = 13, WAIT = 99;
  const ABSENT = 20000, DITHER = 45000, IMPATIENT = 25000; // ms: gone from the world; there, but not choosing; and not ready, when others are
  const CON = 8, PRO = 12, HARD = 20, DC = 7; // the numbers that say how hard it is. `end` is the other
  const end = (n) => [0, 5, 10, 18, 27][n];

  const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
  /** A sheet: who, the six dice as steps of the ladder, Health, and three yeses and noes. Who 0 is Sir Jasper. */
  const sheet = (who, h) => [who, ...STATS.map((s) => R.LADDER.indexOf(s === 'pro' && h.giggle ? R.stepUp(h.dice.pro) : h.dice[s])), Math.min(3, h.health), (h.grace ? 1 : 0) + (h.armed ? 2 : 0) + (h.trickster ? 4 : 0)];
  const sheetOk = (p) => p.length === CELLS && whole(p[0], 1e6) && p.slice(1, 7).every((n) => whole(n, 5)) && whole(p[7], 3) && whole(p[8], 7);
  const cut = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
  /** Somebody else's claim, if it is one. */
  function clean(c) {
    if (!Array.isArray(c) || c.length !== 7) return null;
    const [who, ready, seed, round, act, party, log] = c;
    if (!whole(who, 1e6) || !who || !whole(ready, 1) || !whole(seed, 1e6) || !whole(round, ROUNDS) || !whole(act, 99) || !Array.isArray(party) || !Array.isArray(log)) return null;
    const men = cut(party, CELLS);
    if (!men.length || men.length > MOST || !men.every(sheetOk) || (!seed && (log.length || party[0] !== who || men.length !== 1))) return null;
    if (log.length % men.length || log.length > ROUNDS * men.length || !log.every((n) => whole(n, GONE))) return null;
    return c;
  }

  /** The same numbers for everybody, from a seed and a round. */
  function dice(seed, round) {
    let a = (Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(round + 7, 0x85ebca6b)) >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  /** What it is made of in a round. All four come before any comes again, and never the same one twice running. */
  function form(seed, round) {
    const turn = (k) => { const rnd = dice(seed, 1000 + k), a = [...FORMS]; for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const k = Math.floor(round / 4), now = turn(k); let before = null;
    for (let i = 0; i <= k; i++) { const a = turn(i); if (a[0] === before) a.push(a.shift()); before = a[3]; if (i === k) return a[round % 4]; }
    return now[round % 4];
  }

  /** A fight at its beginning. `party` is a flat list of sheets. */
  function begin(seed, party) {
    const men = cut(party, CELLS).map((p) => ({ who: p[0], dice: Object.fromEntries(STATS.map((s, i) => [s, R.LADDER[p[i + 1]]])), health: p[7], grace: !!(p[8] & 1), armed: !!(p[8] & 2), trickster: !!(p[8] & 4), used: {}, tokens: 0, gone: false }));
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

  /**
   * One person's part in it, from gathering to the end.
   *   sheet    your own, from sheet()
   *   jas      Sir Jasper's
   *   tell(claim)   say it to everybody else
   */
  function bout({ mine, jas, tricks, tell = () => {}, random = Math.random }) {
    const who = mine[0];
    let claim = [who, 0, 0, 0, WAIT, mine, []], others = new Map(), seen = new Map(), since = 0, readySince = 0, ticked = 0;
    let st = null, rounds = [], full = false;
    const say = (c) => { claim = c; tell(claim); };
    const size = () => (claim[2] ? claim[5].length / CELLS : 0);
    const gathered = () => [...others.values()].filter((c) => !c[2]);
    const people = () => cut(claim[5], CELLS).map((p) => p[0]);

    /** Take a fight as it stands, and work out everything that has happened in it. */
    function take(seed, party, log, act = WAIT) {
      st = begin(seed, party); rounds = [];
      for (const acts of cut(log, st.men.length)) rounds.push({ acts, events: resolve(st, acts, tricks), round: rounds.length, over: st.over });
      since = 0; say([who, 1, seed, rounds.length, act, party, log]);
    }
    /** Is this a truer story than ours, of a fight we are in? */
    function truer(c) {
      if (!c[2] || !cut(c[5], CELLS).some((p) => p[0] === who)) return false;
      if (!claim[2]) return !!claim[1];
      const a = c[6], b = claim[6];
      if (c[2] !== claim[2]) return (!b.length || a.length > b.length) && (a.length > b.length || c[2] < claim[2]) && rounds.every((r) => !r.over);
      if (a.length !== b.length) return a.length > b.length;
      const i = a.findIndex((n, k) => n !== b[k]); return i >= 0 && a[i] > b[i];
    }
    function hear(claims, t) {
      others = new Map(claims.map(clean).filter((c) => c && c[0] !== who).map((c) => [c[0], c]));
      for (const k of others.keys()) seen.set(k, t);
      let best = null; for (const c of others.values()) if (truer(c)) { if (!best || c[6].length > best[6].length || (c[6].length === best[6].length && c[2] < best[2])) best = c; }
      if (best) take(best[2], best[5], best[6]);
      tick(t);
    }
    function write(acts) { take(claim[2], claim[5], [...claim[6], ...acts]); }

    function tick(t) {
      const slept = ticked ? t - ticked : 0; ticked = t;
      if (slept > 4000) { // the page was out of sight, so nobody else has been away: we have
        const on = (at) => Math.min(t, at + slept); // the news may have come in first, and nothing has happened later than now
        if (since) since = on(since); if (readySince) readySince = on(readySince);
        for (const [k, at] of seen) seen.set(k, on(at));
      }
      if (!claim[2]) { // gathering
        if (!claim[1]) { readySince = 0; return; }
        readySince = readySince || t;
        const all = gathered(), yes = all.filter((c) => c[1]), wait = yes.length && t - readySince > IMPATIENT;
        if (all.length > yes.length && !wait) return;
        if (yes.some((c) => c[0] < who) && t - readySince < IMPATIENT + 5000) return; // theirs to start
        const party = [claim, ...yes].sort((a, b) => a[0] - b[0]).slice(0, MOST);
        if (!party.includes(claim)) { full = true; return; }
        const sheets = party.map((c) => c[5]); if (sheets.length < 2) sheets.push(jas);
        take(1 + Math.floor(random() * 999999), sheets.flat(), []);
        return;
      }
      if (!st || st.over) return;
      const names = people(), me = names.indexOf(who); if (st.men[me].gone) return;
      const picks = st.men.map((m, i) => { if (m.gone) return NONE; if (!m.who) return jasper(st, i); if (i === me) return claim[4]; const c = others.get(m.who); return c && c[2] === claim[2] && c[3] === rounds.length && c[4] !== WAIT ? c[4] : WAIT; });
      if (picks.every((a) => a !== WAIT)) return write(picks);
      if (picks[me] === WAIT) return;
      since = since || t;
      // Somebody has not chosen. Whoever has, and comes first, settles it after a while; the next one does if they do not.
      const turn = picks.map((a, i) => i).filter((i) => picks[i] !== WAIT && st.men[i].who && !st.men[i].gone).indexOf(me) * 3000;
      const late = picks.map((a, i) => (a !== WAIT ? a : !others.has(names[i]) && t - Math.max(since, seen.get(names[i]) || 0) > ABSENT + turn ? GONE : others.has(names[i]) && t - since > DITHER + turn ? NONE : WAIT));
      if (late.every((a) => a !== WAIT)) write(late);
    }
    return {
      hear, tick, size,
      ready(on, t) { if (!claim[2]) { readySince = 0; say([who, on ? 1 : 0, 0, 0, WAIT, mine, []]); tick(t); } },
      choose(act, t) { if (claim[2] && claim[4] === WAIT && !st.over) { say([...claim.slice(0, 4), act, claim[5], claim[6]]); tick(t); } },
      /** What each of them has chosen for the round that is coming, as far as we have heard. */
      picks() { return st ? st.men.map((m, i) => { if (m.gone) return GONE; if (!m.who) return jasper(st, i); if (m.who === who) return claim[4]; const c = others.get(m.who); return c && c[2] === claim[2] && c[3] === rounds.length ? c[4] : WAIT; }) : []; },
      claim: () => claim, state: () => st, rounds: () => rounds, me: () => people().indexOf(who), gathered, full: () => full,
      left: () => !!st && st.men[people().indexOf(who)].gone,
    };
  }
  /** Is there room to stand in the circle? */
  const room = (claims) => claims.map(clean).filter((c) => c && !c[2]).length < MOST;
  return { FORMS, STATS, TRY, MOST, NONE, HIT, FRONT, TRICK, HELP, SHOUT, GONE, WAIT, CELLS, form, now, begin, options, resolve, jasper, sheet, clean, bout, room, dcOf, end, up, dc: DC, help: DC - 1 };
})();
