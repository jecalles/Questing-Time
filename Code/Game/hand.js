/*
 * A fight with a handful of dice. It's being tried out: see dice.html, and "A handful of dice" in EXPANSION.md.
 *
 * Your six stats are six dice in your hand, and engine.js shows them as six cards. Whatever you do is led by one of them, and you can add
 * one more. A weapon adds its own. Every die of yours that you roll gets tired, and rolls as a d4 until you
 * catch your breath, which takes your turn and doesn't defend you.
 *
 * What it's about to do is always on show. There are three ways to get at anything, and each is resisted
 * with a different die (Mechanics, Stats): Prowess by Constitution, Intelligence by Wisdom, Charisma by Instinct.
 *
 * Hubrisy is the big bet. As at the table (Mechanics, Abilities) you roll everything twice, and a d4 that you never see says whether the
 * better roll counts or the worse. What's the game's is what rides on it: you said it out loud, so it resists with its best die.
 * If you win, it counts twice over. If you lose, you lose a level of Health, and your whole hand is tired. No tokens.
 *
 * From the table: exploding dice, clicks from the margin, advantage, zones, tokens for +1 after the roll, weapon dice,
 * and a die from a second skill (Mechanics, Playtest rulings). Tired dice are the game's, and so is `CAP`: at the table
 * one lucky roll can finish you, but there's somebody there to make that worth your while.
 *
 * Nothing here draws or has any words in it. The state is plain data, so that tools/sim-hand.mjs can copy it and
 * try things. An enemy that can be fought like this has `hand` in world.js.
 */
window.QT_HAND = (() => {
  'use strict';
  const R = window.QT_RULES;
  const STATS = ['pro', 'con', 'int', 'wis', 'cha', 'ins'], ANSWER = { pro: 'con', int: 'wis', cha: 'ins' };
  const TIRED = 4, STEP = 5, CAP = 2; // what a tired die rolls as, the margin that is worth one more click, and the most that one hit can do, to it or to you
  const BET = { pays: 2, costs: 1 }; // Hubrisy: how many times over it counts, and the Health it costs you if it goes wrong (0 is by how much you missed)
  const clicks = (margin) => Math.min(CAP, R.clicksFor(margin, STEP));
  const NUDGE = 1; // what any idea that works takes off it, if doing harm isn't the point of it

  /** Several dice rolled as one. With advantage or disadvantage the whole lot is rolled twice. */
  function roll(dice, mode = 0) {
    const once = () => { const got = dice.map((k) => ({ ...k, ...R.explode(k.die) })); return { dice: got, total: got.reduce((t, k) => t + k.total, 0) }; };
    const a = once(); if (!mode) return { ...a, mode: 0, other: null };
    const b = once(), hi = a.total >= b.total ? a : b, lo = hi === a ? b : a;
    return mode > 0 ? { ...hi, mode, other: lo.total } : { ...lo, mode, other: hi.total };
  }

  function game(def) {
    const BEST = Math.max(...Object.values(def.dice));
    const H = def.hand, near = (s) => s.pz === s.ez, plan = (s) => H.plans[s.plan];
    const open = (s) => s.off > 0 || !!plan(s).lost; // it isn't thinking about you

    /** `hero` is { dice, health, tokens, weapon, grace, trickster }. `limp` is how much of the last fight it still feels. */
    function begin(hero, limp = 0) {
      const s = { hero: { ...hero }, tired: {}, pz: def.start, ez: def.zone, left: H.fight - limp, off: 0, edge: false, shield: false, used: {}, moved: false, turn: 0, plan: -1, last: -1 };
      think(s); return s;
    }
    const size = (s, k) => (s.tired[k] ? TIRED : s.hero.dice[k]);
    const over = (s) => (s.left <= 0 ? 'win' : s.hero.health >= 4 ? 'lose' : null);
    /** What it does next. It never does the same special thing twice running. */
    function think(s) {
      const can = H.plans.map((p, i) => [i, (p.when && p.when !== (near(s) ? 'near' : 'far')) || (i === s.last && !p.usual) ? 0 : p.often]);
      let n = R.d(can.reduce((t, [, w]) => t + w, 0)); s.plan = can.find(([, w]) => (n -= w) <= 0)[0]; s.last = s.plan;
    }
    /** The dice it'll roll at you, as things stand: it needs room for a run-up. */
    const threat = (s) => { const p = plan(s); return p.lost || s.off ? [] : [{ die: def.dice[p.stat] }, ...(p.plus && !(p.run && near(s)) ? [{ die: p.plus, plus: true }] : [])]; };
    /** The die that answers it. Faerie's Grace dodges, with whichever is bigger. */
    const answer = (s, stat) => (stat === 'pro' && s.hero.grace ? (size(s, 'pro') >= size(s, 'ins') ? 'pro' : 'ins') : ANSWER[stat]);
    const resist = (s, stat) => (open(s) ? TIRED : def.dice[ANSWER[stat]]);
    const sore = (s) => s.hero.health >= 2; // moving takes Constitution
    const slip = (s) => open(s) || !!plan(s).here; // it's busy, and won't see you go

    const ways = (s) => H.ways.filter((w) => !w.at || w.at === (near(s) ? 'near' : 'far'));
    const tricks = (s) => def.tricks.filter((t) => !s.used[t.stat] && !(H.close && H.close.includes(t.stat) && !near(s)));
    /** Everything you could do: { id, kind, stat }. */
    function options(s) {
      const o = [...ways(s).map((w) => ({ id: w.id, kind: 'way', stat: w.stat })), ...tricks(s).map((t) => ({ id: 'trick:' + t.stat, kind: 'trick', stat: t.stat, dc: t.dc }))];
      if (STATS.some((k) => s.tired[k])) o.push({ id: 'breath', kind: 'breath' });
      if (!s.moved && !(sore(s) && s.tired.con)) o.push(near(s) ? { id: 'back', kind: 'move', stat: slip(s) ? '' : 'pro' } : { id: 'close', kind: 'move' });
      return o;
    }
    /** The dice you'd roll for it. */
    const pool = (s, o, extra) => [{ stat: o.stat, die: size(s, o.stat) }, ...(o.id === 'hit' && s.hero.weapon ? [{ gear: true, die: s.hero.weapon }] : []), ...(extra && extra !== o.stat && !s.tired[extra] ? [{ stat: extra, die: s.hero.dice[extra] }] : [])];
    const tire = (s, dice) => { for (const k of dice) if (k.stat) s.tired[k.stat] = true; };
    const fibs = (s, t) => !!(t.lie && s.hero.trickster);
    /** Advantage: 1, -1 or 0. */
    const lean = (s, o) => R.netMode([o.kind === 'way' && s.edge ? 1 : 0, o.id === 'hit' && !s.hero.weapon ? -1 : 0, s.hero.health >= 3 && R.PROACTIVE[o.stat] ? -1 : 0, o.kind === 'trick' && fibs(s, def.tricks.find((t) => t.stat === o.stat)) ? 1 : 0]);

    /**
     * Do something. What comes back has been rolled and hasn't happened yet: see if `reach` can better it, then `settle` it.
     *   { k: 'way' | 'trick', a, b, dc, margin }    `a` is yours and `b` is its
     *   { k: 'breath' } or { k: 'move', a, b, clear }    done already. If you aren't clear, it gets a swing: `lunge`
     */
    function act(s, id, extra, bold) {
      const o = options(s).find((k) => k.id === id);
      if (o.kind === 'breath') { s.tired = {}; return { k: 'breath' }; }
      if (o.kind === 'move') {
        s.moved = true; if (sore(s)) s.tired.con = true;
        const to = id === 'close' ? s.pz + Math.sign(s.ez - s.pz) : s.ez > 0 ? s.ez - 1 : s.ez + 1;
        if (id === 'close' || slip(s)) { s.pz = to; return { k: 'move', id, clear: true }; }
        const mine = [{ stat: 'pro', die: size(s, 'pro') }], a = roll(mine, s.hero.health >= 3 ? -1 : 0), b = roll([{ die: def.dice.pro }]), clear = a.total >= b.total;
        tire(s, mine); s.pz = to; return { k: 'move', id, a, b, clear };
      }
      const dice = pool(s, o, extra), mode = lean(s, o); tire(s, dice);
      if (o.kind === 'trick') { s.used[o.stat] = true; const a = roll(dice, mode); return { k: 'trick', stat: o.stat, dc: o.dc, a, margin: a.total - o.dc }; }
      s.edge = false;
      if (bold) {
        const two = [roll(dice), roll(dice)].sort((x, y) => y.total - x.total), keep = R.d(4) % 2, a = two[keep], b = roll([{ die: BEST }]); // even is luck, and odd isn't
        return { k: 'way', bold: true, id, stat: o.stat, two, keep, a, b, margin: a.total - b.total };
      }
      const a = roll(dice, mode), b = roll([{ die: resist(s, o.stat) }]);
      return { k: 'way', id, stat: o.stat, a, b, margin: a.total - b.total };
    }
    /** How many tokens it would take to do one better, if you have them. */
    function reach(s, r) {
      if (r.bold) return 0;
      const n = clicks(r.margin), over = r.margin - STEP * (CAP - 1), cost = r.k === 'trick' ? -r.margin : r.k === 'way' ? (r.margin < 1 ? 1 - r.margin : n < CAP ? STEP * n - r.margin : 0) : n < 1 ? 0 : n === 1 ? r.margin : over + 1;
      return cost > 0 && cost <= s.hero.tokens ? cost : 0;
    }
    /** It happens. `spent` is how many tokens you put on it. Gives back { n: clicks, ok }. */
    function settle(s, r, spent = 0) {
      s.hero.tokens -= spent; const m = r.margin + (r.k === 'swing' ? -spent : spent);
      if (r.k === 'swing') { const n = clicks(m); s.hero.health = Math.min(4, s.hero.health + n); return { n, ok: !n }; }
      if (r.k === 'trick') {
        const ok = m >= 0, g = ok ? def.tricks.find((t) => t.stat === r.stat).effect : {}, n = ok ? (g.clicks || 0) * H.worth || NUDGE : 0;
        if (!ok) s.hero.tokens += 1;
        if (g.edge) s.edge = true; if (g.shield) s.shield = true; if (g.dazed) s.off = Math.max(s.off, g.dazed);
        s.left -= n; return { n, ok };
      }
      const n = clicks(m) * (r.bold ? BET.pays : 1); if (m < 0) s.hero.tokens += 1;
      if (r.bold && m < 0) { const back = BET.costs || clicks(-m); s.hero.health = Math.min(4, s.hero.health + back); for (const k of STATS) s.tired[k] = true; return { n: 0, ok: false, back }; }
      s.left -= n; return { n, ok: m >= 0 };
    }
    /** What it does if you turn your back on it. */
    const lunge = (s) => ({ dice: [{ die: def.dice.pro }], stat: 'pro', answer: answer(s, 'pro') });
    /**
     * Its turn. It does what it said it would:
     *   { k: 'lost' | 'off' | 'comes' | 'wide' }    nothing gets as far as you
     *   { k: 'at', dice, stat, answer }             it has a go at you: `defend`, then `reach` and `settle`
     */
    function turn(s) {
      const p = plan(s);
      if (s.off) { s.off -= 1; return { k: 'off' }; }
      if (p.lost) return { k: 'lost' };
      const dice = threat(s);
      if (p.here && !near(s)) return { k: 'wide' };
      if (p.run) s.ez = s.pz; else if (!near(s)) { s.ez += Math.sign(s.pz - s.ez); if (!near(s)) return { k: 'comes' }; }
      return { k: 'at', dice, stat: p.stat, answer: answer(s, p.stat) };
    }
    /** What you'd put in its way. */
    const guard = (s, at, extra) => pool(s, { id: 'guard', stat: at.answer }, extra);
    function defend(s, at, extra) { const dice = guard(s, at, extra), a = roll(at.dice), b = roll(dice, s.shield ? 1 : 0); tire(s, dice); return { k: 'swing', a, b, margin: a.total - b.total }; }
    /** The round's over, and it thinks of something else. */
    function next(s) { s.moved = false; s.turn += 1; think(s); }
    return { begin, size, over, near, plan, open, threat, answer, resist, sore, slip, ways, tricks, options, pool, lean, act, reach, settle, lunge, turn, guard, defend, next, fight: H.fight, best: BEST };
  }
  /** What it still feels if you come back for another go: half of what you did, the first time and never again. */
  const limp = (def, s) => Math.max(0, Math.min(Math.floor(def.hand.fight / 2), Math.floor((def.hand.fight - s.left) / 2)));
  return { STATS, ANSWER, TIRED, STEP, CAP, BET, NUDGE, roll, game, limp, clicks };
})();
