/*
 * Carrying something awkward a long way, together. It is the piano, for now.
 *
 * The way there is cut into stretches, and each has three things that need doing.
 * Everybody chooses one at once. Whatever nobody does goes wrong by itself, and
 * two people doing the same thing do it better than one. So two people do better
 * than one, and three can see to everything. It always gets there: what is at
 * stake is how much of it does.
 *
 * With one or two players, somebody who is not a player helps, and says first
 * what he will do. step.js keeps everybody together, and has the claims.
 *
 * Nothing here draws or has any words in it. world.js has the stretches, and
 * tools/check-haul.mjs says how well people do.
 */
window.QT_HAUL = (() => {
  'use strict';
  const R = window.QT_RULES, STEP = window.QT_STEP, { NONE, GONE } = STEP;
  const MOST = 4, WITH = 3, KEYS = 88, THINGS = 3; // people; with fewer than this, he helps; keys on a piano; things to do in a stretch

  /** `stretches` is a list of { tasks: [{ stat, dc, lie }, ...] }. What somebody does is 1, 2 or 3: which of the tasks. */
  function game(stretches) {
    const begin = (seed, party) => ({ seed, men: STEP.people(party), round: 0, keys: KEYS, over: null });
    /** He does whatever he is best at, and the first of them if there is nothing in it. */
    function stand(st, i) {
      const { tasks } = stretches[Math.min(st.round, stretches.length - 1)], die = (t) => st.men[i].dice[t.stat];
      return 1 + tasks.indexOf(tasks.reduce((a, b) => (die(b) > die(a) ? b : a)));
    }
    /** Play one stretch. What happened: { k: 'did', task, i, more, ok, roll, n }, { k: 'undone', task, n } or { k: 'gone', i }. `n` is the keys it cost. */
    function resolve(st, acts) {
      const out = [], { tasks } = stretches[st.round];
      const lose = (n) => { const was = st.keys; st.keys = Math.max(0, st.keys - n); return was - st.keys; };
      R.using(STEP.dice(st.seed, st.round), () => {
        acts.forEach((a, i) => { if (a === GONE && !st.men[i].gone) { st.men[i].gone = true; out.push({ k: 'gone', i }); } });
        const did = tasks.map((t, k) => st.men.map((m, i) => i).filter((i) => !st.men[i].gone && acts[i] === k + 1));
        tasks.forEach((t, k) => {
          if (!did[k].length) return;
          const [i, ...more] = [...did[k]].sort((a, b) => st.men[b].dice[t.stat] - st.men[a].dice[t.stat] || a - b), m = st.men[i], die = m.dice[t.stat];
          const a = R.roll(die, R.netMode([more.length ? 1 : 0, t.lie && m.trickster ? 1 : 0]), t.dc), ok = a.total >= t.dc;
          if (!ok) m.tokens += 1;
          out.push({ k: 'did', task: k, i, more, ok, n: ok ? 0 : lose(R.d(4)), roll: { stat: t.stat, die, a, dc: t.dc }, keys: st.keys });
        });
        tasks.forEach((t, k) => { if (!did[k].length) out.push({ k: 'undone', task: k, n: lose(2 + R.d(3)), keys: st.keys }); });
      });
      st.round += 1;
      if (st.round >= stretches.length) st.over = 'done';
      return out;
    }
    return { most: MOST, least: WITH, rounds: stretches.length, begin, resolve, stand };
  }
  return { MOST, WITH, KEYS, THINGS, NONE, GONE, WAIT: STEP.WAIT, game };
})();
