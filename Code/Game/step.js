/*
 * Doing something together, a round at a time, with nobody in charge. The mixed
 * one in the arena is played with this, and so is carrying the piano.
 *
 * Everybody chooses at once, and then the round happens. The whole thing is a
 * number (the seed), who was in it, and a list of what each of them did, round by
 * round. The dice come from the seed, so everybody works out the same story.
 * Players hear from each other about twice a second, and each carries a claim:
 *
 *   [who, ready, seed, round, act, party, log]
 *
 * `who` is a number made up for the evening. While people gather, seed is 0 and
 * `party` is your own sheet. After that, `party` is everybody's, `log` is every
 * round so far, and `act` is what you have chosen for round `round`, or WAIT. When
 * you know what everybody has chosen, you can write the round down. The longest log
 * is the true one, so somebody who missed a round catches up.
 *
 * What is being done is a `game`:
 *
 *   begin(seed, party)    -> how things stand: { men: [{ who, gone }], over, ... }
 *   resolve(st, acts)     play a round. It changes `st`, and gives back what happened
 *   stand(st, i)          what the one who is not a player does (who 0)
 *   most, rounds          people, and rounds, at the most
 *   least                 with fewer than this, the one who is not a player joins in
 *   given(st, i)          what somebody does if there is nothing for them to choose, or null. Nobody waits for them
 *   cells, top            how many numbers there are on its sheets, if it is more than CELLS, and the biggest number that is a choice
 *
 * Nothing here draws, makes a sound or has any words in it. arena.js and haul.js
 * have the rules, and their checkers play them with slow lines.
 */
window.QT_STEP = (() => {
  'use strict';
  const R = window.QT_RULES;
  const STATS = ['pro', 'con', 'int', 'wis', 'cha', 'ins'], CELLS = 9; // and numbers on a sheet
  const NONE = 0, GONE = 19, WAIT = 99;
  const WAYS = [null, { stat: 'int', resist: 'wis' }, { stat: 'pro', resist: 'con' }, { stat: 'cha', resist: 'ins' }]; // how somebody throws a spark: see WAYS in magic.js
  const ABSENT = 20000, DITHER = 45000, IMPATIENT = 25000, ELSEWHERE = 6000; // ms: gone from the world; there, but not choosing; not ready, when others are; and in another one without us

  const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most, cellsOf = (game) => (game && game.cells) || CELLS;
  /** What somebody can say that they do: a small number, or, for a `game` with a `top`, one from 100 up. */
  const actOk = (n, small, game) => whole(n, small) || (Number.isInteger(n) && n >= 100 && n <= (game.top || 0));
  /** A sheet: who, the six dice as steps of the ladder, Health, and then some yeses and noes, and how they throw a spark, in one number. Who 0 is not a player. A game with more `cells` has more after that: see arena.js. */
  const sheet = (who, h) => [who, ...STATS.map((s) => R.LADDER.indexOf(s === 'pro' && h.giggle ? R.stepUp(h.dice.pro) : h.dice[s])), Math.min(3, h.health), (h.grace ? 1 : 0) + (h.armed ? 2 : 0) + (h.trickster ? 4 : 0) + (h.warded ? 8 : 0) + 16 * Math.max(0, h.spark ? WAYS.findIndex((w) => w && w.stat === h.spark.stat) : 0)];
  const sheetOk = (p, cells = CELLS) => p.length === cells && p.slice(CELLS).every((n) => whole(n, 1e6)) && whole(p[0], 1e6) && p.slice(1, 7).every((n) => whole(n, 5)) && whole(p[7], 3) && whole(p[8], 63);
  const cut = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
  /** Somebody else's claim, if it is one. */
  function clean(c, game) {
    const MOST = game.most, ROUNDS = game.rounds;
    if (!Array.isArray(c) || c.length !== 7) return null;
    const [who, ready, seed, round, act, party, log] = c;
    if (!whole(who, 1e6) || !who || !whole(ready, 1) || !whole(seed, 1e6) || !whole(round, ROUNDS) || !actOk(act, 99, game) || !Array.isArray(party) || !Array.isArray(log)) return null;
    const men = cut(party, cellsOf(game));
    if (!men.length || men.length > MOST || !men.every((p) => sheetOk(p, cellsOf(game))) || (!seed && (log.length || party[0] !== who || men.length !== 1))) return null;
    if (log.length % men.length || log.length > ROUNDS * men.length || !log.every((n) => actOk(n, GONE, game))) return null;
    return c;
  }

  /** The same numbers for everybody, from a seed and a round. */
  function dice(seed, round) {
    let a = (Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(round + 7, 0x85ebca6b)) >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  /** The people on a flat list of sheets, before anything has happened to them. */
  const people = (party, game) => cut(party, cellsOf(game)).map((p) => ({ who: p[0], dice: Object.fromEntries(STATS.map((s, i) => [s, R.LADDER[p[i + 1]]])), health: p[7], grace: !!(p[8] & 1), armed: !!(p[8] & 2), trickster: !!(p[8] & 4), warded: !!(p[8] & 8), spark: WAYS[p[8] >> 4], used: {}, tokens: 0, gone: false }));

  /**
   * One person's part in it, from gathering to the end.
   *   sheet    your own, from sheet()
   *   spare    the sheet of the one who is not a player. A list of them is for trying things out: they're all in it, whoever else is
   *   tell(claim)   say it to everybody else
   */
  function together({ game, mine, spare, tell = () => {}, random = Math.random }) {
    const who = mine[0], cells = cellsOf(game), sheets = (list) => cut(list, cells);
    let claim = [who, 0, 0, 0, WAIT, mine, []], others = new Map(), seen = new Map(), since = 0, readySince = 0, ticked = 0;
    let st = null, rounds = [], full = false;
    const say = (c) => { claim = c; tell(claim); };
    const size = () => (claim[2] ? claim[5].length / cells : 0);
    const gathered = () => [...others.values()].filter((c) => !c[2]);
    const names = () => sheets(claim[5]).map((p) => p[0]);

    /** Take it as it stands, and work out everything that has happened in it. */
    function take(seed, party, log, act = WAIT) {
      st = game.begin(seed, party); rounds = [];
      for (const acts of cut(log, st.men.length)) rounds.push({ acts, events: game.resolve(st, acts), round: rounds.length, over: st.over });
      since = 0; say([who, 1, seed, rounds.length, act, party, log]);
    }
    /** Is this a truer story than ours, of something we are in? */
    function truer(c) {
      const at = c[2] ? sheets(c[5]).findIndex((p) => p[0] === who) : -1; if (at < 0) return false;
      const a = c[6], b = claim[6];
      if (c[2] !== claim[2] && cut(a, c[5].length / cells).some((acts) => acts[at] === GONE)) return false; // they gave up on us in that one
      if (!claim[2]) return !!claim[1];
      // Two of them can start at once. The one with the most people in it is the one to be in, so nobody's left behind
      if (c[2] !== claim[2]) return rounds.every((r) => !r.over) && (a.length !== b.length ? a.length > b.length : !b.length && (c[5].length !== claim[5].length ? c[5].length > claim[5].length : c[2] < claim[2]));
      if (a.length !== b.length) return a.length > b.length;
      const i = a.findIndex((n, k) => n !== b[k]); return i >= 0 && a[i] > b[i];
    }
    function hear(claims, t) {
      others = new Map(claims.map((k) => clean(k, game)).filter((c) => c && c[0] !== who).map((c) => [c[0], c]));
      for (const k of others.keys()) seen.set(k, t);
      let best = null; for (const c of others.values()) if (truer(c)) { if (!best || c[6].length > best[6].length || (c[6].length === best[6].length && c[2] < best[2])) best = c; }
      if (best) take(best[2], best[5], best[6]);
      tick(t);
    }
    /** What one of them has chosen for the round that is coming, as far as we have heard. */
    const chose = (m, i) => { if (!m.who) return game.stand(st, i); const only = game.given ? game.given(st, i) : null; if (only !== null) return only; if (m.who === who) return claim[4]; const c = others.get(m.who); return c && c[2] === claim[2] && c[3] === rounds.length ? c[4] : WAIT; };
    /** They're in another one that we aren't in, or they changed their mind just as it started. Either way they won't be coming. */
    const elsewhere = (k) => { const c = others.get(k); return !!c && (c[2] ? c[2] !== claim[2] && !sheets(c[5]).some((p) => p[0] === who) : !c[1]); };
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
        const party = [claim, ...yes].sort((a, b) => a[0] - b[0]).slice(0, game.most);
        if (!party.includes(claim)) { full = true; return; }
        const all5 = party.map((c) => c[5]), more = spare && Array.isArray(spare[0]) ? spare : all5.length < game.least ? [spare] : [];
        take(1 + Math.floor(random() * 999999), [...all5, ...more].slice(0, game.most).flat(), []);
        return;
      }
      if (!st || st.over) return;
      const all = names(), me = all.indexOf(who); if (st.men[me].gone) return;
      const picks = st.men.map((m, i) => (m.gone ? NONE : chose(m, i)));
      if (picks.every((a) => a !== WAIT)) return write(picks);
      if (picks[me] === WAIT) return;
      since = since || t;
      // Somebody has not chosen. Whoever has, and comes first, settles it after a while; the next one does if they do not.
      const turn = picks.map((a, i) => i).filter((i) => picks[i] !== WAIT && st.men[i].who && !st.men[i].gone).indexOf(me) * 3000;
      const late = picks.map((a, i) => (a !== WAIT ? a : elsewhere(all[i]) && t - since > ELSEWHERE + turn ? GONE : !others.has(all[i]) && t - Math.max(since, seen.get(all[i]) || 0) > ABSENT + turn ? GONE : others.has(all[i]) && t - since > DITHER + turn ? NONE : WAIT));
      if (late.every((a) => a !== WAIT)) write(late);
    }
    return {
      hear, tick, size,
      ready(on, t) { if (!claim[2]) { readySince = 0; say([who, on ? 1 : 0, 0, 0, WAIT, mine, []]); tick(t); } },
      choose(act, t) { if (claim[2] && (claim[4] === WAIT || act === GONE) && !st.over) { say([...claim.slice(0, 4), act, claim[5], claim[6]]); tick(t); } },
      picks() { return st ? st.men.map((m, i) => (m.gone ? GONE : chose(m, i))) : []; },
      claim: () => claim, state: () => st, rounds: () => rounds, me: () => names().indexOf(who), gathered, full: () => full,
      left: () => !!st && st.men[names().indexOf(who)].gone,
    };
  }
  /** Is there room for one more, among those who are gathering? */
  const room = (claims, game) => claims.map((k) => clean(k, game)).filter((c) => c && !c[2]).length < game.most;
  return { STATS, WAYS, CELLS, NONE, GONE, WAIT, whole, sheet, cut, clean, dice, people, together, room };
})();
