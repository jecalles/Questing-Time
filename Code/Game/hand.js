/*
 * A fight with a handful of dice. See "A handful of dice" in EXPANSION.md. You can try any of them at dice.html.
 * This file has the rules for one of you. arena.js has the rest of them, for two to four, and asks this one what each of you can do.
 *
 * Your six stats are six dice in your hand, and engine.js shows them as six cards. Whatever you do is led by one of them, and you can add
 * one more. A weapon adds its own. Every die of yours that you roll gets tired, and rolls as a d4 until you
 * catch your breath, which takes your turn and doesn't defend you.
 *
 * What it's about to do is always on show. There are three ways to get at anything, and each is resisted
 * with a different die (Mechanics, Stats): Prowess by Constitution, Intelligence by Wisdom, Charisma by Instinct.
 *
 * Hubrisy is the big bet. As at the table (Mechanics, Abilities) you roll everything twice, and a d4 that you never see says whether the
 * better roll counts or the worse. What's the game's is what rides on it: you said it out loud, so it resists with a d20.
 * If you win, it counts twice over. If you lose, you lose a level of Health, and your whole hand is tired. No tokens.
 *
 * From the table: exploding dice, clicks from the margin, advantage, zones, tokens for +1 after the roll, weapon dice,
 * and a die from a second skill (Mechanics, Provisional). Tired dice are the game's, and so is `CAP`: at the table
 * one lucky roll can finish you, but there's somebody there to make that worth your while.
 *
 * Every enemy has a habit of its own, and it's one line of `hand` in world.js or heart.js:
 *   crowd    it's all round you: beside it, your Prowess has disadvantage, until you've a lantern or your footing (Mechanics, Stat Blocks, Swarm)
 *   crew     { per, die }: there's one more of them for every `per` it has left, and a plan with `gang` adds a die for each of the others
 *   cracks   its Constitution steps down each time it's harmed
 *   holds    when it hurts you, you're stuck to it, and can't move on your next turn
 *   grows    its Prowess steps up for every round that nobody harms it, and drops back when somebody does
 *   blows    when it's had a go at you, you're a zone away
 *   unseen   you can't tell what it's going to do, until a trick with `seen` works
 *   through  nothing gets at it from another zone, not even a spark. (Its `ways` are all `near`, too)
 *   order    it does its plans in this order, over and over, instead of at random
 *   feeds    when it hurts you, it gets this much back
 *   drop     { at, dice }: when it's down to `at`, its dice are smaller
 *   slow     (on the enemy itself) crossing a zone takes its whole turn
 *
 * Whatever you do for a living (`callings` in world.js) gives you one thing that nobody else can do, and it's always something that's already
 * on the screen, doing a bit more for you. DESIGN.md says why they're these:
 *   wizard    if you've seen it make a move before, you can answer that move with Intelligence. Stop it like that, and it loses 1
 *   sorcerer  the first time you catch your breath, it doesn't take your turn
 *   druid     `ask`: when half of it's gone, you can ask it to stop, once. The less there is left, the easier it is, and if it does, you've won
 *   bruiser   `stand`: once, when you're hurt already, let it hit you. It does one level at most, none of your dice get tired, and it loses 1
 *   tinker    `again`: one idea that you've tried already can be tried a second time, and it's a little harder
 *   rogue     you can always leave its zone without being seen. The first time you do, it wastes its turn looking for you
 *
 * A spell is an idea, led by whichever stat your sort of magic uses, and each works once. (A spark is a way at it, and works twice.)
 *   ward      you've advantage whenever it attacks you
 *   fetch     something's in the way, and the next attack hits that instead. Until it does, you're concentrating, and the die that led it stays tired
 *   notice    you can see where to hit it: that's worth as much as its own best idea, and you've advantage on every attack from then on
 *   mend      a level of Health back, and your breath with it
 *   turn      whatever it's about to do, it does that with a d4 and nothing else for the rest of the fight. So it matters when you cast it
 *
 * Nothing here draws or has any words in it. The state is plain data, so that tools/sim-hand.mjs can copy it and
 * try things. When a habit does something, its name comes back in `news`, and engine.js says what that means.
 */
window.QT_HAND = (() => {
  'use strict';
  const R = window.QT_RULES;
  const STATS = ['pro', 'con', 'int', 'wis', 'cha', 'ins'], ANSWER = { pro: 'con', int: 'wis', cha: 'ins' };
  const TIRED = 4, STEP = 5, CAP = 2; // what a tired die rolls as, the margin that is worth one more click, and the most that one hit can do, to it or to you
  const BET = { pays: 2, costs: 1 }; // Hubrisy: how many times over it counts, and the Health it costs you if it goes wrong (0 is by how much you missed)
  const clicks = (margin) => Math.min(CAP, R.clicksFor(margin, STEP));
  const BRACED = 20; // what it resists with if you've told it what's coming
  const NUDGE = 1; // what any idea that works takes off it, if doing harm isn't the point of it
  const LISTENS = 3, AGAIN = 2; // how hard it is to talk it into stopping, for each fifth of it that's left, and how much harder an idea is the second time

  /** Several dice rolled as one. With advantage or disadvantage the whole lot is rolled twice. */
  function roll(dice, mode = 0) {
    const once = () => { const got = dice.map((k) => ({ ...k, ...R.explode(k.die) })); return { dice: got, total: got.reduce((t, k) => t + k.total, 0) }; };
    const a = once(); if (!mode) return { ...a, mode: 0, other: null };
    const b = once(), hi = a.total >= b.total ? a : b, lo = hi === a ? b : a;
    return mode > 0 ? { ...hi, mode, other: lo.total } : { ...lo, mode, other: hi.total };
  }

  /** `extras` is what you've brought with you: a spark is a way at it that works from anywhere and adds a die, and the rest are ideas like its own `tricks`. */
  function game(def, extras = []) {
    const H = def.hand, near = (s) => s.pz === s.ez, plan = (s) => H.plans[s.plan];
    const IDEAS = [...def.tricks.map((t) => ({ ...t, id: `trick:${t.stat}` })), ...extras.filter((t) => !t.uses)], SPARKS = extras.filter((t) => t.uses), idea = (id) => IDEAS.find((t) => t.id === id), half = Math.floor(H.fight / 2);
    const open = (s) => s.off > 0 || !!plan(s).lost; // it isn't thinking about you
    const hidden = (s) => !!H.unseen && !s.seen && !s.off; // and you can't tell whether it is or not
    const others = (s) => (H.crew ? Math.max(0, Math.ceil(s.left / H.crew.per) - 1) : 0);

    const is = (s, calling) => s.hero.calling === calling;

    /** `hero` is { dice, health, tokens, weapon, grace, trickster, lantern, warded, calling }. `limp` is how much of the last fight it still feels. */
    function begin(hero, limp = 0) {
      const s = { hero: { ...hero }, tired: {}, pz: def.start, ez: def.zone, left: H.fight - limp, dice: { ...def.dice }, off: 0, edge: false, shield: !!hero.warded, clear: !!hero.lantern, seen: false, held: 0, stung: false, struck: false, dropped: false, used: {}, moved: false, turn: 0, plan: -1, last: -1, wall: '', keen: false, soft: '', met: {} };
      think(s); return s;
    }
    const size = (s, k) => (s.tired[k] ? TIRED : s.hero.dice[k]);
    const over = (s) => (s.left <= 0 ? 'win' : s.hero.health >= 4 ? 'lose' : null);
    /** What it does next. It never does the same special thing twice running. */
    function think(s) {
      if (H.order) { s.plan = H.plans.findIndex((p) => p.id === H.order[s.turn % H.order.length]); return; }
      const can = H.plans.map((p, i) => [i, (p.when && p.when !== (near(s) ? 'near' : 'far')) || (i === s.last && !p.usual) ? 0 : p.often]);
      let n = R.d(can.reduce((t, [, w]) => t + w, 0)); s.last = s.plan = can.find(([, w]) => (n -= w) <= 0)[0];
    }
    /** The dice it'll roll at you, as things stand: it needs room for a run-up. */
    const threat = (s) => { const p = plan(s); return p.lost || s.off ? [] : s.soft === p.id ? [{ die: TIRED }] : [{ die: s.dice[p.stat] }, ...(p.plus && !(p.run && near(s)) ? [{ die: p.plus, plus: true }] : []), ...(p.gang ? Array.from({ length: others(s) }, () => ({ die: H.crew.die, plus: true })) : [])]; };
    /** The die that answers it. Faerie's Grace dodges, with whichever is bigger. */
    const answer = (s, stat) => (stat === 'pro' && s.hero.grace ? (size(s, 'pro') >= size(s, 'ins') ? 'pro' : 'ins') : ANSWER[stat]);
    const resist = (s, stat) => (open(s) ? TIRED : s.dice[ANSWER[stat]]);
    const sore = (s) => s.hero.health >= 2; // moving takes Constitution
    const slip = (s) => is(s, 'rogue') || (!hidden(s) && (open(s) || !!plan(s).here)); // it's busy, and won't see you go. It never sees a rogue go
    const vanish = (s) => is(s, 'rogue') && !s.used.slip && !open(s) && !plan(s).here && !s.safe; // and has to look for them, if there's any need for it to
    const second = (s) => is(s, 'sorcerer') && !s.used.breath && worn(s); // a sorcerer's breath, the first time
    /** How hard an idea is. (`s.others` is that you aren't on your own: it's harder to get it to listen to one of you.) */
    const dcOf = (s, t) => (t.id === 'ask' ? LISTENS * (Math.ceil((s.left * 5) / H.fight) + (s.others ? 1 : 0)) : t.dc + (s.used[t.id] ? AGAIN : 0));
    /** Whether there's any point in an idea, as things stand. (With other people about, `s.hurt` is whoever's worst off, and `s.safe` is that it isn't after you: arena.js.) */
    const some = (s, t) => { const g = t.effect; return !(g.mend && !(s.hurt === undefined ? s.hero.health : s.hurt)) && !(g.wall && s.wall) && !(g.turn && (s.soft || (!hidden(s) && open(s)))) && !(g.stop && s.left > half); };
    const spent = (s, t) => !!s.used[t.id] && !(is(s, 'tinker') && !s.used.again && t.id !== 'ask');

    const ways = (s) => [...H.ways.filter((w) => !w.at || w.at === (near(s) ? 'near' : 'far')), ...SPARKS.filter((w) => (s.used[w.id] || 0) < w.uses && !(H.through && !near(s)))];
    const tricks = (s) => IDEAS.filter((t) => !spent(s, t) && some(s, t) && !(H.close && t.id === `trick:${t.stat}` && H.close.includes(t.stat) && !near(s)));
    const worn = (s) => STATS.some((k) => s.tired[k] && k !== s.wall); // tired, and a breath would help
    /** Everything you could do: { id, kind, stat }. */
    function options(s) {
      const o = [...ways(s).map((w) => ({ id: w.id, kind: 'way', stat: w.stat, spell: !!w.spell })), ...tricks(s).map((t) => ({ id: t.id, kind: 'trick', stat: t.stat, dc: dcOf(s, t), again: !!s.used[t.id], spell: !!t.spell }))];
      if (worn(s) || !ways(s).length) o.push({ id: 'breath', kind: 'breath', free: second(s) }); // or there's nothing you can reach it with, and all you can do is wait
      if (!s.moved && !s.held && !(sore(s) && s.tired.con)) o.push(near(s) ? { id: 'back', kind: 'move', stat: slip(s) ? '' : 'pro' } : { id: 'close', kind: 'move' });
      return o;
    }
    /** The dice you'd roll for it. */
    const pool = (s, o, extra) => [{ stat: o.stat, die: size(s, o.stat) }, ...(o.id === 'hit' && s.hero.weapon ? [{ gear: true, die: s.hero.weapon }] : []), ...(SPARKS.some((w) => w.id === o.id) ? [{ spark: true, die: SPARKS.find((w) => w.id === o.id).die }] : []), ...(extra && extra !== o.stat && !s.tired[extra] ? [{ stat: extra, die: s.hero.dice[extra] }] : [])];
    const breathe = (s) => { s.tired = s.wall ? { [s.wall]: true } : {}; };
    const tire = (s, dice) => { for (const k of dice) if (k.stat) s.tired[k.stat] = true; };
    const fibs = (s, t) => !!(t.lie && s.hero.trickster);
    /** Advantage: 1, -1 or 0. */
    const lean = (s, o) => R.netMode([o.kind === 'way' && (s.edge || s.keen) ? 1 : 0, o.id === 'hit' && !s.hero.weapon ? -1 : 0, o.id === 'hit' && H.crowd && !s.clear ? -1 : 0, s.hero.health >= 3 && R.PROACTIVE[o.stat] ? -1 : 0, o.kind === 'trick' && fibs(s, idea(o.id)) ? 1 : 0]);
    /** It's been harmed, for `n`. Gives back what its habits made of that. */
    function sting(s, n) {
      const news = [], was = others(s); if (n <= 0) return news;
      s.left -= n; s.stung = true; if (s.left <= 0) return news;
      if (H.grows && s.dice.pro > def.dice.pro) { s.dice.pro = def.dice.pro; news.push('shrinks'); }
      if (H.cracks && s.dice.con > TIRED) { s.dice.con = R.stepDown(s.dice.con); news.push('cracks'); }
      if (H.drop && !s.dropped && s.left <= H.drop.at) { s.dropped = true; s.dice = { ...s.dice, ...H.drop.dice }; news.push('drop'); }
      if (others(s) < was) news.push('gone');
      return news;
    }

    /**
     * Do something. What comes back has been rolled and hasn't happened yet: see if `reach` can better it, then `settle` it.
     *   { k: 'way' | 'trick', a, b, dc, margin }    `a` is yours and `b` is its
     *   { k: 'breath', free } or { k: 'move', a, b, clear, lost }    done already. If it was `free`, it's still your turn. If you aren't clear, it gets a swing: `lunge`. `lost` is a rogue, and it's looking for you
     * `more` is other people's dice, if they're in on it too: see arena.js.
     */
    function act(s, id, extra, bold, more = []) {
      const o = options(s).find((k) => k.id === id);
      if (o.kind === 'breath') { breathe(s); if (o.free) s.used.breath = 1; return { k: 'breath', free: !!o.free }; }
      if (o.kind === 'move') {
        s.moved = true; if (sore(s)) s.tired.con = true;
        const to = id === 'close' ? s.pz + Math.sign(s.ez - s.pz) : s.ez > 0 ? s.ez - 1 : s.ez + 1;
        if (id === 'close' || slip(s)) { const lost = id === 'back' && vanish(s); if (lost) { s.used.slip = 1; s.off = 1; } s.pz = to; return { k: 'move', id, clear: true, lost }; }
        const mine = [{ stat: 'pro', die: size(s, 'pro') }], a = roll(mine, s.hero.health >= 3 ? -1 : 0), b = roll([{ die: s.dice.pro }]), clear = a.total >= b.total;
        tire(s, mine); s.pz = to; return { k: 'move', id, a, b, clear };
      }
      const dice = [...pool(s, o, extra), ...more], mode = lean(s, o); tire(s, pool(s, o, extra));
      if (o.kind === 'trick') { s.used[s.used[o.id] ? 'again' : o.id] = 1; const a = roll(dice, mode); return { k: 'trick', id, stat: o.stat, dc: o.dc, a, margin: a.total - o.dc }; }
      if (SPARKS.some((w) => w.id === id)) s.used[id] = (s.used[id] || 0) + 1;
      s.edge = false;
      if (bold) {
        const two = [roll(dice), roll(dice)].sort((x, y) => y.total - x.total), keep = R.d(4) % 2, a = two[keep], b = roll([{ die: BRACED }]); // even is luck, and odd isn't
        return { k: 'way', bold: true, id, stat: o.stat, two, keep, a, b, margin: a.total - b.total };
      }
      const a = roll(dice, mode), b = roll([{ die: resist(s, o.stat) }]);
      return { k: 'way', id, stat: o.stat, a, b, margin: a.total - b.total };
    }
    /** How many tokens it would take to do one better, if you have them. */
    function reach(s, r) {
      if (r.bold) return 0;
      const n = clicks(r.margin), over = r.margin - STEP * (CAP - 1), cost = r.k === 'trick' ? -r.margin : r.k === 'way' ? (r.margin < 1 ? 1 - r.margin : n < CAP ? STEP * n - r.margin : 0) : n < 1 ? 0 : n === 1 || r.stand ? r.margin : over + 1;
      return cost > 0 && cost <= s.hero.tokens ? cost : 0;
    }
    /** It happens. `spent` is how many tokens you put on it. Gives back { n: clicks, ok, back, news }. `back` is what it cost whoever started it. */
    function settle(s, r, spent = 0) {
      s.hero.tokens -= spent; const m = r.margin + (r.k === 'swing' ? -spent : spent);
      if (r.k === 'swing') {
        const n = r.stand ? Math.min(1, clicks(m)) : clicks(m), news = []; s.hero.health = Math.min(4, s.hero.health + n);
        const up = s.hero.health < 4, back = up && (r.stand || (r.apart && !n)) ? NUDGE : 0; if (back) news.push(...sting(s, back));
        if (n && up && s.left > 0) {
          if (H.feeds && s.left < H.fight) { s.left = Math.min(H.fight, s.left + H.feeds); news.push('feeds'); }
          if (H.holds && near(s)) { s.held = 2; news.push('holds'); } // two, because this round isn't over yet
        }
        return { n, ok: !n, back, news };
      }
      if (r.k === 'trick') {
        const ok = m >= 0, g = ok ? idea(r.id).effect : {}, n = !ok || g.mend ? 0 : g.stop ? s.left : (g.clicks || 0) * H.worth || NUDGE;
        if (!ok) s.hero.tokens += 1;
        if (g.edge) s.edge = true; if (g.shield) s.shield = true; if (g.dazed) s.off = Math.max(s.off, g.dazed); if (g.footing) s.clear = true; if (g.seen) s.seen = true;
        if (g.wall) s.wall = r.stat; if (g.mend) { s.hero.health = Math.max(0, s.hero.health - g.mend); breathe(s); } if (g.turn) s.soft = plan(s).id; if (g.keen) s.keen = true;
        return { n, ok, news: sting(s, n) };
      }
      const n = clicks(m) * (r.bold ? BET.pays : 1); if (m < 0) s.hero.tokens += 1;
      if (r.bold && m < 0) { const back = BET.costs || clicks(-m); s.hero.health = Math.min(4, s.hero.health + back); for (const k of STATS) s.tired[k] = true; return { n: 0, ok: false, back, news: [] }; }
      return { n, ok: m >= 0, news: sting(s, n) };
    }
    /** What it does if you turn your back on it. */
    const lunge = (s) => ({ dice: [{ die: s.dice.pro }], stat: 'pro', answer: answer(s, 'pro') });
    /**
     * Its turn. It does what it said it would:
     *   { k: 'lost' | 'off' | 'comes' | 'wide' }    nothing gets as far as you. A plan with `reach` does, from wherever it is
     *   { k: 'wall' }                               it has a go at whatever you've put in the way
     *   { k: 'at', dice, stat, answer, apart }      it has a go at you: `defend`, then `reach` and `settle`. `apart` is that you've seen this one before, and know how to answer it
     */
    function turn(s) {
      const p = plan(s);
      if (s.off) { s.off -= 1; return { k: 'off' }; }
      if (p.lost) return { k: 'lost' };
      const dice = threat(s);
      if (p.here && !near(s)) return { k: 'wide' };
      if (p.run) s.ez = s.pz; else if (!near(s) && !p.reach) { s.ez += Math.sign(s.pz - s.ez); if (def.slow || !near(s)) return { k: 'comes' }; }
      const known = !!s.met[p.id]; s.met = { ...s.met, [p.id]: 1 };
      if (s.wall) { s.wall = ''; return { k: 'wall' }; }
      s.struck = true; const a = answer(s, p.stat); return { k: 'at', dice, stat: p.stat, answer: a, apart: known && a !== 'int' && is(s, 'wizard') };
    }
    /** What you'd put in its way. */
    const guard = (s, at, extra) => pool(s, { id: 'guard', stat: at.answer }, extra);
    /** `how` is 'apart' for a wizard's answer, or 'stand' for a bruiser's. */
    function defend(s, at, extra, how = '') {
      const dice = guard(s, how === 'apart' ? { ...at, answer: 'int' } : at, how === 'stand' ? '' : extra), a = roll(at.dice), b = roll(dice, s.shield ? 1 : 0); if (how === 'stand') s.used.stand = 1; else tire(s, dice);
      return { k: 'swing', a, b, margin: a.total - b.total, apart: how === 'apart', stand: how === 'stand' };
    }
    const canStand = (s) => is(s, 'bruiser') && !s.used.stand && s.hero.health > 0;
    /** The round's over, and it thinks of something else. Gives back what its habits did in the meantime. */
    function next(s) {
      const news = [];
      if (H.grows && !s.stung && s.dice.pro < 20) { s.dice.pro = R.stepUp(s.dice.pro); news.push('grows'); }
      if (H.blows && s.struck) { if (near(s)) s.pz = s.ez > 0 ? s.ez - 1 : s.ez + 1; news.push('blows'); }
      s.stung = s.struck = s.moved = false; if (s.held) s.held -= 1; s.turn += 1; think(s); return news;
    }
    return { begin, is, idea, hidden, others, size, over, near, plan, open, threat, answer, resist, sore, slip, ways, tricks, options, pool, tire, lean, sting, act, reach, settle, lunge, turn, guard, defend, canStand, second, vanish, worn, dcOf, next, fight: H.fight };
  }
  /**
   * What somebody has brought to a fight, for `game`. `X` is `extras` of `handful` in world.js. `spells` are the ones they know, and `cast` is the stat they do magic with.
   * `ward` is that they can draw one, which they only need to if they can't cast it, and `warded` is that they've done it already.
   */
  const brought = (X, { spells = [], cast, ward, warded, pal, calling }) => [...spells.filter((id) => X[id] && !(id === 'ward' && warded)).map((id) => ({ ...X[id], ...(id === 'ward' ? X.cast : {}), spell: true, id, stat: cast })), ward && !warded && !spells.includes('ward') && { ...X.ward, id: 'ward' }, pal && { ...X.pal, id: 'pal' }, calling === 'druid' && { ...X.ask, id: 'ask' }].filter(Boolean);
  /** What it still feels if you come back for another go: half of what you did, the first time and never again. */
  const limp = (def, s) => Math.max(0, Math.min(Math.floor(def.hand.fight / 2), Math.floor((def.hand.fight - s.left) / 2)));
  return { STATS, ANSWER, TIRED, STEP, CAP, BET, NUDGE, LISTENS, AGAIN, roll, game, brought, limp, clicks };
})();
