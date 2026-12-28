/*
 * The rules: dice, checks and the zone fight, with no drawing in them.
 *
 * Everything here follows the vault's Mechanics. It is its own file so that
 * tools/sim-fights.mjs can play thousands of fights with the same code the
 * game runs. Names, numbers and wording come from world.js.
 */
window.QT_RULES = (() => {
  'use strict';
  const STAT = { pro: 'Prowess', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma', ins: 'Instinct' };
  const PROACTIVE = { pro: 1, int: 1, cha: 1 };
  const LADDER = [4, 6, 8, 10, 12, 20];

  let chance = Math.random;
  const d = (n) => 1 + Math.floor(chance() * n);
  /** Do something with dice that fall the way `rng` says, so that several people can each work it out and agree. */
  function using(rng, fn) { const was = chance; chance = rng; try { return fn(); } finally { chance = was; } }
  /** One exploding die. A DC check stops at the first success; an opposed roll runs out. */
  function explode(n, stopAt = Infinity) {
    const parts = []; let total = 0;
    for (;;) { const r = d(n); parts.push(r); total += r; if (r !== n || total >= stopAt || parts.length > 30) break; }
    return { die: n, parts, total };
  }
  /** mode: 1 advantage, -1 disadvantage, 0 straight. The whole pool is rolled twice. */
  function roll(n, mode = 0, stopAt = Infinity) {
    const a = explode(n, stopAt);
    if (!mode) return { ...a, mode: 0, other: null };
    const b = explode(n, stopAt);
    const hi = a.total >= b.total ? a : b, lo = hi === a ? b : a;
    return mode > 0 ? { ...hi, mode, other: lo } : { ...lo, mode, other: hi };
  }
  const netMode = (flags) => Math.sign(flags.reduce((s, f) => s + f, 0));
  /** Alignment moves the DC by 20%, never by less than 1, never below 1. */
  function adjustDC(dc, tier) {
    if (tier === 2) return dc;
    const up = tier < 2;
    let adj = Math.round(dc * (up ? 1.2 : 0.8));
    if (adj === dc) adj += up ? 1 : -1;
    return Math.max(1, adj);
  }
  const clicksFor = (margin, step = 5) => (margin >= 1 ? 1 + Math.floor(margin / step) : 0);
  const band = (c) => ['No harm done.', 'A glancing hit.', 'A solid hit.', 'A bad one.', 'Near enough to fatal.'][Math.min(c, 4)];
  const stepUp = (n) => LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(n) + 1)];

  const stepDown = (n) => LADDER[Math.max(0, LADDER.indexOf(n) - 1)];

  /** The die that answers a physical attack: Constitution, or the better of two for Faerie's Grace. */
  function defence(hero) {
    if (hero.grace) return hero.dice.pro >= hero.dice.ins ? 'pro' : 'ins';
    return 'con';
  }

  /**
   * One fight, as a thing you ask questions of. `hero` is
   * { dice, health, tokens, grace, armed, lantern, giggle } and is changed as
   * the fight goes on. Every step returns a list of events for someone to show:
   *   { say }                                   a line for the log
   *   { roll: {...}, say, hurt }                two dice, then the line
   */
  function fight(def, hero) {
    const f = {
      def, hero, dice: { ...def.dice }, clicks: 0, dropped: false,
      ez: def.zone, pz: def.start, used: {}, guard: false, edge: false, footing: false, shield: !!hero.warded, dazed: 0, lit: false,
      moved: false, handled: false, stung: true,
    };
    // Four rules a thing can bring with it, each one line in world.js:
    //   grows    its Prowess steps up for every turn nobody harms it, and drops back when somebody does
    //   through  thrown things go straight through it
    //   cracks   its Constitution steps down each time it is harmed
    //   blows    when it has had its turn at you, you are a zone away
    const end = def.solo || def.yield || def.dead; // `solo` is for when there's only one of you: fewer, so that nobody's there all day
    f.end = end;
    f.near = () => f.pz === f.ez;
    f.over = () => (f.clicks >= end ? 'win' : hero.health >= 4 ? 'lose' : null);
    f.engulfed = () => def.kind === 'swarm' && f.near() && !f.lit && !f.footing;
    f.pro = () => (hero.giggle ? stepUp(hero.dice.pro) : hero.dice.pro);

    const hurtFoe = (n, out) => {
      f.clicks += n; f.stung = true;
      if (def.grows && f.dice.pro > def.dice.pro) { f.dice.pro = def.dice.pro; if (f.clicks < end) out.push({ say: def.grows.down }); }
      if (def.cracks && f.dice.con > 4 && f.clicks < end) { f.dice.con = stepDown(f.dice.con); out.push({ say: `${def.cracks} Its Constitution is a d${f.dice.con} now.` }); }
      if (def.drop && !f.dropped && f.clicks >= (def.drop.solo || def.drop.at) && f.clicks < end) { f.dropped = true; f.dice = { ...def.drop.dice }; out.push({ say: def.drop.text }); }
    };
    /** Injury and the state of the ground, for a proactive roll. */
    const hinder = (stat) => (hero.health >= 3 && PROACTIVE[stat] ? -1 : 0);
    /** Trickster (Mechanics, Abilities): a lie is a Planned Action, with advantage. So it is with a false moustache on. */
    const fibs = (t) => !!(t.lie && hero.trickster);
    const sure = (t) => fibs(t) && t.dc <= hero.dice[t.stat] / 2;

    f.initiative = () => {
      const mine = explode(f.pro()), theirs = explode(f.dice.pro);
      const first = mine.total !== theirs.total ? mine.total > theirs.total : f.pro() >= f.dice.pro;
      return { first, say: `Initiative. You roll ${mine.total}, ${def.short.toLowerCase()} rolls ${theirs.total}. ${first ? 'You go first.' : def.plural ? 'They go first.' : 'It goes first.'}` };
    };
    f.startTurn = () => { f.moved = false; f.handled = false; f.guard = false; };

    const throwStat = () => (f.pro() >= hero.dice.int ? 'pro' : 'int');
    f.options = () => {
      const o = [], edge = f.edge ? ', with advantage' : '';
      if (f.near()) o.push({ id: 'hit', label: 'Attack', hint: `Prowess d${f.pro()} against Constitution d${f.dice.con}${f.engulfed() ? ', engulfed' : ''}${edge}` });
      else {
        const s = throwStat();
        o.push({ id: 'throw', label: def.throw.label, hint: def.through ? 'It would go straight through' : `${STAT[s]} d${s === 'pro' ? f.pro() : hero.dice.int} against Constitution d${f.dice.con}${edge}` });
      }
      if (f.tricks().length) o.push({ id: 'try', label: 'Try something', hint: 'One idea for each stat. Each works once.' });
      if (hero.spark && (f.used.spark || 0) < 2) o.push({ id: 'spark', label: 'Throw a spark', hint: `${STAT[hero.spark.stat]} d${hero.dice[hero.spark.stat]} against ${STAT[hero.spark.resist]} d${f.dice[hero.spark.resist]}${hero.spark.tier > 0 ? ', with advantage' : hero.spark.tier < 0 ? ', with disadvantage' : ''}. From any zone, ${f.used.spark ? 'once more' : 'twice'}.` });
      if (hero.ward && !f.used.ward && !f.shield) o.push({ id: 'ward', label: 'Draw a ward', hint: `Intelligence d${hero.dice.int}, DC 5. Then you have advantage whenever ${def.plural ? 'they attack' : 'it attacks'} you. One try.` });
      if (hero.pal && !f.used.pal) o.push({ id: 'pal', label: `Send in ${hero.pal}`, hint: `Charisma d${hero.dice.cha}, DC 5. ${def.plural ? 'They lose' : 'It loses'} a turn, and your next attack has advantage. One go.` });
      o.push({ id: 'guard', label: 'Defend', hint: `You have advantage if ${def.plural ? 'they attack' : 'it attacks'} you this round.` });
      if (!f.moved) {
        if (f.near()) o.push({ id: 'back', label: 'Fall back', hint: 'Leave its zone. It may get a swing.' });
        else o.push({ id: 'close', label: 'Close in', hint: `${def.zones[f.pz + Math.sign(f.ez - f.pz)]}, one zone on` });
      }
      if (def.kind === 'swarm' && !f.handled && hero.lantern && !f.lit) o.push({ id: 'light', label: 'Light the lantern', hint: 'You can still do something else. Swarms don\'t like it.' });
      return o;
    };
    f.tricks = () => def.tricks.filter((t) => !f.used[t.stat]).map((t) => ({ id: 'trick:' + t.stat, label: t.label, hint: `${STAT[t.stat]} d${hero.dice[t.stat]}, DC ${t.dc}${sure(t) ? ', no roll' : fibs(t) ? ', with advantage' : ''}. ${t.gain}` }));

    /** Do one thing. Returns { events, done }; `done` means the action is spent. */
    f.act = (id) => {
      const out = [];
      if (id === 'light') { f.handled = true; f.lit = true; out.push({ say: def.lit }); return { events: out, done: false }; }
      if (id === 'guard') { f.guard = true; out.push({ say: 'You get ready to defend yourself.' }); return { events: out, done: true }; }
      if (id === 'back' || id === 'close') {
        f.moved = true;
        if (hero.health >= 2) { // reduced mobility: Constitution to cross a zone
          const dc = hero.health >= 3 ? 8 : 5, r = roll(hero.dice.con, 0, dc);
          if (r.total < dc) { hero.tokens += 1; out.push({ say: `You try to move, but you're hurt too badly: Constitution ${r.total} against DC ${dc}.` }); return { events: out, done: false }; }
        }
        if (id === 'close') { f.pz += Math.sign(f.ez - f.pz); out.push({ say: `You move one zone closer. ${def.zones[f.pz]}.` }); return { events: out, done: false }; }
        const a = roll(f.pro(), f.engulfed() ? -1 : 0), b = roll(f.dice.pro);
        const to = f.ez > 0 ? f.ez - 1 : f.ez + 1;
        if (a.total < b.total && !f.dazed) { out.push({ say: `You break away badly: ${a.total} against ${b.total}. ${def.plural ? 'They get' : 'It gets'} a swing.` }); swing(out); }
        else out.push({ say: `You get clear: ${a.total} against ${b.total}.` });
        if (hero.health < 4) f.pz = to;
        return { events: out, done: hero.health >= 4 };
      }
      if (id === 'throw' && def.through) { out.push({ say: def.through }); return { events: out, done: true }; }
      if (id === 'hit' || id === 'throw') {
        const stat = id === 'hit' ? 'pro' : throwStat(), die = stat === 'pro' ? f.pro() : hero.dice[stat];
        const mode = netMode([f.edge ? 1 : 0, id === 'hit' && f.engulfed() ? -1 : 0, id === 'hit' && !hero.armed ? -1 : 0, hinder(stat)]);
        f.edge = false;
        const a = roll(die, mode), b = roll(f.dice.con), margin = a.total - b.total, n = clicksFor(margin);
        let say;
        if (margin < 0) { hero.tokens += 1; say = `${a.total} against ${b.total}. You miss, and take a Determination Token.`; }
        else if (!n) say = `${a.total} against ${b.total}. A tie: you win the roll and do no harm.`;
        else say = `${a.total} against ${b.total}, a margin of ${margin}. ${band(n)} ${n} click${n > 1 ? 's' : ''}.`;
        out.push({ roll: { la: `Your ${STAT[stat]}`, na: die, a, lb: `${def.short}: Constitution`, nb: f.dice.con, b }, say, hit: n });
        if (n) hurtFoe(n, out);
        return { events: out, done: true };
      }
      if (id === 'spark') { // the small spell: your way's die, against what resists it
        f.used.spark = (f.used.spark || 0) + 1;
        const { stat, resist, tier } = hero.spark, a = roll(hero.dice[stat], netMode([tier, hinder(stat)])), b = roll(f.dice[resist]), margin = a.total - b.total, n = clicksFor(margin);
        if (margin < 0) hero.tokens += 1;
        out.push({ roll: { la: `Your ${STAT[stat]}`, na: hero.dice[stat], a, lb: `${def.short}: ${STAT[resist]}`, nb: f.dice[resist], b }, hit: Math.max(0, n), say: margin < 0 ? `${a.total} against ${b.total}. The spark goes wide, and you take a Determination Token.` : !n ? `${a.total} against ${b.total}. The spark lands, and goes out.` : `${a.total} against ${b.total}, a margin of ${margin}. The spark lands. ${band(n)} ${n} click${n > 1 ? 's' : ''}.` });
        if (n > 0) hurtFoe(n, out);
        return { events: out, done: true };
      }
      if (id === 'ward') { // a rune from Penny, drawn on your own sleeve
        f.used.ward = true;
        const r = roll(hero.dice.int, hinder('int'), 5), ok = r.total >= 5;
        if (ok) f.shield = true; else hero.tokens += 1;
        out.push({ roll: { la: 'Your Intelligence', na: hero.dice.int, a: r, dc: 5 }, say: `${r.total} against DC 5. ${ok ? 'You draw a ward on your sleeve, and the ink takes. It\'ll hold until the fight\'s over.' : 'You draw a ward on your sleeve, and it smudges. Now you\'ve got ink on your sleeve, and a Determination Token.'}`, hit: ok ? 1 : 0 });
        return { events: out, done: true };
      }
      if (id === 'pal') { // your squirrel, from the top of the squirrel tree
        f.used.pal = true;
        const r = roll(hero.dice.cha, hinder('cha'), 5), ok = r.total >= 5;
        if (ok) { f.edge = true; f.dazed = Math.max(f.dazed, 1); } else hero.tokens += 1;
        out.push({ roll: { la: 'Your Charisma', na: hero.dice.cha, a: r, dc: 5 }, hit: ok ? 1 : 0, say: `${r.total} against DC 5. ${ok ? `${hero.pal} comes out of your bag like a cork, and goes everywhere at once. ${def.plural ? 'They don\'t' : 'It doesn\'t'} know where to look.` : `${hero.pal} looks out of your bag, and goes back in. You take a Determination Token.`}` });
        return { events: out, done: true };
      }
      const t = def.tricks.find((k) => 'trick:' + k.stat === id);
      f.used[t.stat] = true;
      const die = hero.dice[t.stat], easy = sure(t), r = easy ? null : roll(die, netMode([hinder(t.stat), fibs(t) ? 1 : 0]), t.dc), ok = easy || r.total >= t.dc;
      if (!ok) hero.tokens += 1;
      if (easy) out.push({ say: `No roll. DC ${t.dc} is half your d${die} or less, and this is a lie. ${t.pass}`, hit: 1 });
      else out.push({ roll: { la: `Your ${STAT[t.stat]}`, na: die, a: r, dc: t.dc }, say: `${r.total} against DC ${t.dc}. ${ok ? t.pass : t.fail}`, hit: ok ? 1 : 0 });
      if (ok) {
        const g = t.effect;
        if (g.edge) f.edge = true;
        if (g.footing) f.footing = true;
        if (g.shield) f.shield = true;
        if (g.dazed) f.dazed = Math.max(f.dazed, g.dazed);
        if (g.clicks) hurtFoe(g.clicks, out);
      }
      return { events: out, done: true };
    };

    /** The enemy rolls at you. */
    function swing(out) {
      const s = defence(hero), die = hero.dice[s];
      const a = roll(f.dice.pro), b = roll(die, f.guard || f.shield ? 1 : 0), n = clicksFor(a.total - b.total);
      f.guard = false;
      hero.health = Math.min(4, hero.health + n);
      out.push({ roll: { la: `${def.short}: Prowess`, na: f.dice.pro, a, lb: `Your ${STAT[s]}`, nb: die, b }, hurt: n,
        say: n ? `${def.short} ${def.plural ? 'get' : 'gets'} you: ${a.total} against ${b.total}. ${band(n)}` : `${def.short} rolls ${a.total} against your ${b.total}. Nothing gets through.` });
    }
    f.swing = () => { const out = []; swing(out); return out; };

    /** Tripping (Mechanics, Conditions): a check before acting on what it sees. */
    const seesStraight = () => !def.trip || roll(f.dice[def.trip.stat], 0, def.trip.dc).total >= def.trip.dc;
    const pick = (lines) => lines[Math.floor(Math.random() * lines.length)];

    f.enemyTurn = () => {
      const out = [];
      if (def.grows) {
        if (!f.stung && f.dice.pro < 20) { f.dice.pro = stepUp(f.dice.pro); out.push({ say: `${def.grows.up} Its Prowess is a d${f.dice.pro} now.` }); }
        f.stung = false;
      }
      if (f.dazed > 0) { f.dazed -= 1; out.push({ say: pick(def.dazedLines) }); f.guard = false; return out; }
      if (!seesStraight()) { out.push({ say: pick(def.trip.lines) }); f.guard = false; return out; }
      if (!f.near()) {
        f.ez += Math.sign(f.pz - f.ez);
        out.push({ say: def.moves });
        if (def.slow || !f.near()) { f.guard = false; return out; }
      }
      swing(out);
      if (def.blows && hero.health < 4) { f.pz = f.ez > 0 ? f.ez - 1 : f.ez + 1; out.push({ say: def.blows }); }
      return out;
    };
    return f;
  }

  return { STAT, PROACTIVE, LADDER, d, using, explode, roll, netMode, adjustDC, clicksFor, band, stepUp, stepDown, defence, fight };
})();
