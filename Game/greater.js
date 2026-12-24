/*
 * A greater rune: one that is too big for one person, so two people draw it.
 *
 * There are three strokes, and each of the two draws a half of every one, at the
 * same time. The better you draw your half, the easier the roll. A half that holds
 * stays on the stone, and enough of them make a rune. Penny draws the other half
 * for somebody who comes alone. step.js keeps the two together, and has the claims.
 *
 * Canon: a serious working is countersigned by other wizards (Lore/Magic System.md).
 * That it takes two to draw one, and everything else here, is made up.
 *
 * Nothing here draws or has any words in it. rune.js has the shapes, world.js the
 * words, in `greater`, and tools/check-greater.mjs says how often it works.
 */
window.QT_GREATER = (() => {
  'use strict';
  const R = window.QT_RULES, STEP = window.QT_STEP, { GONE, WAIT, NONE } = STEP;
  const TWO = 2, STROKES = ['ring', 'lamp', 'flick'], DC = 8, WORTH = 2, ENOUGH = 4; // for a scribble; what each step of neatness takes off that; and how many halves have to hold, out of six
  const WAYS = ['int', 'pro', 'cha']; // what you roll: it is how you do magic, or Intelligence

  /** What somebody did in a round, as one number: how well they drew it, 0 to 3, and what they roll. 0 is that they did not. */
  const dcOf = (bonus) => DC - WORTH * bonus;
  const act = (bonus, stat) => 1 + Math.max(0, Math.min(3, bonus)) + 4 * Math.max(0, WAYS.indexOf(stat));
  const read = (a) => (a > 0 && a < GONE ? { bonus: (a - 1) % 4, stat: WAYS[Math.floor((a - 1) / 4)] } : null);
  /** Which rune in rune.js is somebody's half of a stroke. The first of the two has the left. */
  const half = (stroke, side) => STROKES[stroke] + (side ? 'R' : 'L');

  /** Her hand is steadier than she thinks it is. */
  const STEADY = 2;
  const game = {
    most: TWO, least: TWO, rounds: STROKES.length,
    begin: (seed, party) => ({ seed, men: STEP.people(party), round: 0, held: [], over: null }),
    stand: () => act(STEADY, 'int'),
    /** Draw one stroke. What happened: { k: 'drew', i, ok, bonus, roll }, { k: 'none', i } or { k: 'gone', i }. */
    resolve(st, acts) {
      const out = [], held = [false, false];
      R.using(STEP.dice(st.seed, st.round), () => acts.forEach((a, i) => {
        const m = st.men[i]; if (m.gone) return;
        if (a === GONE) { m.gone = true; out.push({ k: 'gone', i }); return; }
        const how = read(a); if (!how) { out.push({ k: 'none', i }); return; }
        const die = m.dice[how.stat], dc = dcOf(how.bonus), r = R.roll(die, 0, dc), ok = r.total >= dc;
        if (!ok) m.tokens += 1;
        held[i] = ok; out.push({ k: 'drew', i, ok, bonus: how.bonus, roll: { stat: how.stat, die, a: r, dc } });
      }));
      st.held.push(held); st.round += 1;
      if (st.men.some((m) => m.gone)) st.over = 'half'; else if (st.round >= STROKES.length) st.over = 'done';
      return out;
    },
  };
  const count = (held) => held.flat().filter(Boolean).length;
  return { STROKES, WAYS, dc: dcOf, ENOUGH, NONE, GONE, WAIT, TWO, act, read, half, game, count, works: (held) => count(held) >= ENOUGH };
})();
