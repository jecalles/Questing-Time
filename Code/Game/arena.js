/*
 * Fights for more than one: two to four people, against one thing, with a handful of dice each.
 *
 * hand.js has the rules for any one of you: your six dice, what each of them can do, what's tired, what an attack does. This file
 * has what's different when there are more of you. See "Side by side" in EXPANSION.md.
 *
 *   Everybody chooses at once, and then the round happens.  Whatever you do is still led by one die, with one more if you like.
 *   You're beside it, or you're further off.  Close in or fall back, for free, before anything else happens.
 *   Ideas come first, then attacks.  An idea works once for the whole party, and what it does is for everybody. If two of you have
 *     the same one, you do it together, and add up your dice.
 *   It says who it's going for.  It leaves you alone if you're further off and somebody else is beside it, unless it can reach you.
 *   Then it has its go, and anybody can put a card in the way, for themselves or for somebody else.
 *   Tokens are for your own roll, never for anybody else's (Mechanics, Determination Tokens).
 *   It can't lose two turns running to two different ideas. Otherwise there'd be enough of you to see that it never had one.
 *   If you're down, you can shout. If somebody helps you up, you're back in it.
 *   A spell is yours, and so is what it does, but: a wardrobe is for whoever's worst off, if it isn't you that it's after. Mend is for whoever's worst off, and
 *     that can be somebody who's down. If it's lost sight of a rogue, it doesn't go for anybody else instead. A sorcerer's first breath goes with whatever else they do.
 *
 * What's being fought is a `kit`, and there are two sorts:
 *
 *   side(id, def, ...)     any enemy in world.js, with more of it for more people. It keeps its own dice and its own habits
 *   mixed(def, foes, ...)  Fillibus's four elementals in one. It's made of something else every round, and `forms` in world.js has
 *                          what each of them does: `wild` goes for everybody if nobody's harmed it, `idle` doesn't attack at all,
 *                          `two` goes for two of you, and `pair` can't be harmed unless two of you attack it at once
 *
 * Nobody is in charge: step.js keeps everybody together, and says how. A round is two of its steps: what you all do, and then what
 * you put in the way. The second one is skipped if there's nothing for anybody to choose.
 *
 * Nothing here draws, makes a sound or has any words in it. engine.js shows it, world.js has the words, and tools/check-arena.mjs
 * plays it with slow lines and people who walk off, and says how hard it is.
 */
window.QT_ARENA = (() => {
  'use strict';
  const R = window.QT_RULES, STEP = window.QT_STEP, HAND = window.QT_HAND, { dice } = STEP, STATS = HAND.STATS;
  const FORMS = ['ember', 'puddle', 'pebble', 'draught'];
  const MOST = 4, ROUNDS = 15; // people, and rounds before it's stopped
  const { NONE, GONE, WAIT } = STEP, CELLS = STEP.CELLS + 2;
  const HELP = 5, SHOUT = 5; // the DC to help somebody up, and to be heard from the floor
  // The numbers that say how hard it is, for one, two, three and four people: how many times as much of it there is, how many of you it goes for
  // when it goes for somebody, and the die it adds because there are so many of you.
  const MORE = [0, 1, 2, 3, 4], AIMS = [0, 1, 1, 2, 3], CROSS = [0, 0, 8, 8, 10];

  // ---- what somebody chooses, as a number
  const WHATS = ['breath', 'pro', 'int', 'cha', 'spark', ...['int', 'con', 'wis', 'cha', 'ins'].map((k) => `trick:${k}`), 'ward', 'pal', 'help0', 'help1', 'help2', 'help3', 'shout', 'fetch', 'notice', 'mend', 'turn', 'ask'];
  const EXTRA = ['', ...STATS], BASE = 100, KINDS = 24, TOP = BASE + KINDS * EXTRA.length * 8 - 1, PASS = BASE;
  /** What you do: { what, extra, bold, move, fresh }. `fresh` is a sorcerer, getting their breath back first. */
  const code = ({ what, extra = '', bold = false, move = false, fresh = false }) => BASE + WHATS.indexOf(what) + KINDS * (EXTRA.indexOf(extra) + EXTRA.length * ((bold ? 1 : 0) + (move ? 2 : 0) + (fresh ? 4 : 0)));
  function uncode(n) { const k = n - BASE; if (!(k >= 0) || n > TOP) return { what: 'breath', extra: '', bold: false, move: false, fresh: false }; const q = Math.floor(k / KINDS), z = Math.floor(q / EXTRA.length); return { what: WHATS[k % KINDS] || 'breath', extra: EXTRA[q % EXTRA.length], bold: !!(z & 1), move: !!(z & 2), fresh: !!(z & 4) }; }
  /** What you put in the way: { card, whom, spend, own }. `own` is that you're doing what only your calling can: see `shields`. */
  const cover = ({ card = '', whom = 0, spend = false, own = false }) => BASE + EXTRA.indexOf(card) + EXTRA.length * (whom + MOST * ((spend ? 1 : 0) + (own ? 2 : 0)));
  function uncover(n) { const k = n - BASE; if (!(k >= 0) || k >= EXTRA.length * MOST * 4) return { card: '', whom: 0, spend: false, own: false }; const q = Math.floor(k / EXTRA.length), z = Math.floor(q / MOST); return { card: EXTRA[k % EXTRA.length], whom: q % MOST, spend: !!(z & 1), own: !!(z & 2) }; }

  const CALLINGS = ['', 'wizard', 'sorcerer', 'druid', 'bruiser', 'tinker', 'rogue'], SPELLS = ['ward', 'fetch', 'notice', 'mend', 'turn'], CAST = ['', 'pro', 'int', 'cha']; // step.js knows about sparks already
  /**
   * Your sheet: step.js's, and then your bag, which is a lantern, the ward rune, a squirrel, a weapon and your tokens in one number, and then what you do for a living,
   * which spells you know, and what you cast them with, in another.
   */
  const sheet = (who, h) => [...STEP.sheet(who, h), (h.lantern ? 1 : 0) + (h.ward ? 2 : 0) + (h.pal ? 4 : 0) + 8 * (h.weapon ? R.LADDER.indexOf(h.weapon) + 1 : 0) + 64 * Math.min(15, h.tokens || 0),
    Math.max(0, CALLINGS.indexOf(h.calling)) + 8 * SPELLS.reduce((t, id, i) => t + ((h.spells || []).includes(id) ? 2 ** i : 0), 0) + 256 * Math.max(0, CAST.indexOf(h.cast))];
  const up = (m) => !m.gone && m.hero.health < 4;

  /** What the mixed one is made of in a round. All four come before any comes again, and never the same one twice running. */
  function form(seed, round) {
    const turn = (k) => { const rnd = dice(seed, 1000 + k), a = [...FORMS]; for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const k = Math.floor(round / 4); let before = null, a = null;
    for (let i = 0; i <= k; i++) { a = turn(i); if (a[0] === before) a.push(a.shift()); before = a[3]; }
    return a[round % 4];
  }

  /**
   * The rules, for a kind of fight:
   *   foes            { form: its entry in `enemies` }
   *   form(seed, round)    which of them it is
   *   extras          `extras` in `handful`: what a spark, a ward and a squirrel do
   *   more, aims, cross    MORE, AIMS and CROSS, if this one has its own
   *   stand           'plain' or 'clever', if somebody who isn't a player can be in it: see `friend`
   */
  function kit({ foes, form: which, extras, more = MORE, aims = AIMS, cross = CROSS, stand }) {
    const made = new Map(), known = new WeakMap(); // each enemy at each size, and what each of you can do to it
    /** An enemy, with as much of it as there is for `n` people. */
    function def(f, n) {
      const key = f + n; if (made.has(key)) return made.get(key);
      const d = foes[f], H = d.hand, k = more[n], fight = Math.round(H.fight * k);
      const q = { ...d, hand: { ...H, fight, crew: H.crew && { ...H.crew, per: fight / Math.ceil(H.fight / H.crew.per) }, drop: H.drop && { ...H.drop, at: Math.round(H.drop.at * k) } } };
      made.set(key, q); return q;
    }
    const now = (st) => which(st.seed, st.round), hand = (st) => def(now(st), st.size).hand, plan = (st) => hand(st).plans[st.foe.plan];
    const rules = (st, i, f = now(st)) => { const m = st.men[i], k = known.get(m) || known.set(m, {}).get(m); return k[f] || (k[f] = HAND.game(def(f, st.size), HAND.brought(extras, { spells: m.spells, cast: m.cast, ward: m.knows, warded: m.warded, pal: m.pal, calling: m.hero.calling }))); };
    const key = (f, id) => (id.startsWith('trick:') ? f + id : id);

    /** The fight as hand.js would see it, if there were nobody in it but you. What's the enemy's is everybody's, and the rest is yours. */
    function view(st, i) {
      const m = st.men[i], F = st.foe, f = now(st), v = {}, at = (k, get, set) => Object.defineProperty(v, k, { get, set, enumerable: true });
      for (const k of ['hero', 'tired', 'edge', 'shield', 'clear', 'held', 'moved', 'wall', 'keen']) at(k, () => m[k], (x) => { m[k] = x; });
      for (const k of ['left', 'off', 'seen', 'stung', 'dropped', 'plan', 'last']) at(k, () => F[k], (x) => { F[k] = x; });
      at('dice', () => F.dice[f], (x) => { F.dice[f] = x; }); at('soft', () => F.soft[f] || '', (x) => { F.soft[f] = x; });
      at('hurt', () => st.men[worst(st, i)].hero.health, () => {}); at('safe', () => { const p = plan(st); return p.reach && all(st, p) ? false : !F.aim.includes(i); }, () => {});
      at('used', () => { const u = { ...m.used }; for (const k of Object.keys(F.used)) if (k.startsWith(f)) u[k.slice(f.length)] = 1; return u; }, () => {});
      at('others', () => standing(st).length > 1, () => {});
      at('pz', () => (m.near ? 1 : 0), (x) => { m.near = x === 1; }); at('ez', () => 1, () => {});
      return v;
    }

    /** A fight at its beginning. `party` is a flat list of sheets. */
    function begin(seed, party) {
      const men = STEP.people(party, game).map((m, i) => {
        const bag = party[i * CELLS + STEP.CELLS], does = party[i * CELLS + STEP.CELLS + 1], arm = (bag >> 3) & 7, cast = CAST[does >> 8] || (m.spark ? m.spark.stat : ''), d = foes[which(seed, 0)];
        return { who: m.who, gone: false, spark: m.spark, cast, spells: [...(cast ? SPELLS.filter((id, k) => (does >> 3) & (1 << k)) : []), ...(m.spark ? ['spark'] : [])], warded: m.warded, wall: '', keen: false, lost: false, knows: !!(bag & 2), pal: !!(bag & 4), used: {}, tired: {}, near: d.start === d.zone, edge: false, shield: m.warded, clear: !!(bag & 1), held: 0, moved: false, short: null,
          hero: { dice: m.dice, health: m.health, tokens: bag >> 6, weapon: arm ? R.LADDER[arm - 1] : 0, grace: m.grace, trickster: m.trickster, calling: CALLINGS[does & 7] || '' } };
      });
      const st = { seed, men, size: men.length, round: 0, step: 0, phase: 'act', at: null, over: null, foe: { left: 0, full: 0, dice: Object.fromEntries(Object.entries(foes).map(([f, d]) => [f, { ...d.dice }])), off: 0, wary: false, seen: false, stung: false, dropped: false, plan: 0, last: -1, aim: [], was: [], used: {}, soft: {}, met: {} } }; // `soft` is what's been turned into flowers, and `met` is what you've all seen it do
      st.foe.left = st.foe.full = hand(st).fight;
      R.using(dice(seed, 900), () => think(st)); return st;
    }
    /** Whoever's worst off. If it's as bad for `i`, it's them. */
    function worst(st, i) { let w = i; st.men.forEach((m, j) => { if (!m.gone && m.hero.health > st.men[w].hero.health) w = j; }); return w; }
    const standing = (st) => st.men.map((m, j) => j).filter((j) => up(st.men[j])), near = (st) => standing(st).filter((j) => st.men[j].near), far = (st) => standing(st).filter((j) => !st.men[j].near);

    /** How many of you it goes for, if it isn't everybody. A plan for the whole crew is for one of you, and otherwise there's one of you for each of them. */
    const many = (st, p) => { const n = standing(st).length, crew = hand(st).crew; return p.two ? 2 : crew && !p.gang ? Math.ceil(st.foe.left / crew.per) : p.run || p.gang ? 1 : aims[n]; };
    /** Who it could go for with this, as things stand. Empty is nobody. */
    const within = (st, p) => (p.wild || p.two || p.reach ? standing(st) : p.run && far(st).length ? far(st) : near(st).length ? near(st) : standing(st));
    /** Some of them, and not the same ones as last time if there's a choice. */
    function some(st, list, n) { const got = [], pool = list.map((j) => ({ j, k: (st.foe.was.includes(j) ? 0 : 10) + R.d(6) + j / 10 })).sort((a, b) => b.k - a.k); for (const q of pool.slice(0, n)) got.push(q.j); return got.sort((a, b) => a - b); }
    /** With some things, it goes for everybody it can reach. */
    const all = (st, p) => !!(p.here || (hand(st).crowd && !p.lost));
    /** What it does next, and to whom. */
    function think(st) {
      const H = hand(st), F = st.foe, can = H.plans.map((p, k) => (p.when && !(p.when === 'near' ? near(st) : far(st)).length ? 0 : k === F.last && !p.usual ? 0 : p.often || 1));
      let n = R.d(can.reduce((t, w) => t + w, 0)); F.plan = can.findIndex((w) => w && (n -= w) <= 0); F.last = F.plan;
      const p = plan(st); F.aim = p.lost || p.idle || all(st, p) ? [] : some(st, within(st, p), many(st, p)); if (F.aim.length) F.was = F.aim;
    }
    /** The dice it'll roll, as things stand. */
    function threat(st, room = true) {
      const p = plan(st), H = hand(st), D = st.foe.dice[now(st)]; if (p.lost || p.idle || st.foe.off) return []; if (st.foe.soft[now(st)] === p.id) return [{ die: HAND.TIRED }];
      const extra = cross[standing(st).length];
      return [{ die: D[p.stat] }, ...(p.plus && (!p.run || room) ? [{ die: p.plus, plus: true }] : []), ...(p.gang ? Array.from({ length: Math.max(0, Math.ceil(st.foe.left / H.crew.per) - 1) }, () => ({ die: H.crew.die, plus: true })) : []), ...(extra ? [{ die: extra, plus: true }] : [])];
    }

    /** Everything that somebody could do from where they are: { id, kind, stat, dc }. `what` is what `code` calls it. */
    function options(st, i, v = view(st, i)) {
      const m = st.men[i], G = rules(st, i); if (m.gone) return [];
      if (!up(m)) return [{ id: 'shout', what: 'shout', kind: 'shout', stat: 'cha', dc: SHOUT }];
      const o = G.options(v).filter((k) => k.kind !== 'breath').map((k) => ({ ...k, what: k.kind === 'way' && k.id !== 'spark' ? k.stat : k.id }));
      st.men.forEach((q, j) => { if (j !== i && !q.gone && q.hero.health >= 2) o.push({ id: `help${j}`, what: `help${j}`, kind: 'help', stat: 'wis', dc: HELP, j }); });
      return [...o, { id: 'breath', what: 'breath', kind: 'breath' }];
    }
    /** The dice you'd roll for something, and whether you've advantage. */
    const pool = (st, i, o, extra, v = view(st, i)) => rules(st, i).pool(v, o, extra), lean = (st, i, o, v = view(st, i)) => (o.kind === 'help' || o.kind === 'shout' ? 0 : rules(st, i).lean(v, o));
    /**
     * What you could put in the way: { mine: the die that answers it, or '' if it isn't after you or there's a wardrobe there already, cards: the rest that aren't tired,
     * own: 'apart' if a wizard could answer it with Intelligence, or 'stand' if a bruiser could let it hit them }.
     */
    function shields(st, i) {
      const m = st.men[i], at = st.at; if (!up(m) || !at || !at.who.some((j) => !(j in at.walls))) return { mine: '', cards: [], own: '' };
      const G = rules(st, i), mine = at.who.includes(i) && !(i in at.walls) ? G.answer(view(st, i), at.stat) : '';
      return { mine, cards: STATS.filter((k) => k !== mine && !m.tired[k]), own: !mine ? '' : m.hero.calling === 'wizard' && mine !== 'int' && st.foe.met[now(st) + plan(st).id] ? 'apart' : G.canStand(view(st, i)) ? 'stand' : '' };
    }
    /** If there's nothing for them to choose, this is what they do. */
    function given(st, i) {
      const m = st.men[i]; if (st.phase === 'act') return up(m) || m.gone ? null : code({ what: 'shout' });
      const q = shields(st, i); return m.short || q.cards.length || q.own ? null : PASS;
    }

    /**
     * Play one step: what you all do, or what you put in the way. `acts` is one for each person. It changes `st`, and gives back what happened, in order:
     *   { k, i, j, r, n, ..., after }    `i` did it, `j` had it done to them, `r` is the roll and `n` the harm; `after` is how things stand then
     */
    function resolve(st, acts) {
      const out = [], men = st.men, F = st.foe, f = now(st);
      const tell = (e) => { out.push({ ...e, form: f, after: { left: F.left, off: F.off, dice: { ...F.dice[f] }, walls: men.map((m) => !!m.wall), keen: men.map((m) => m.keen), health: men.map((m) => m.hero.health), tokens: men.map((m) => m.hero.tokens), near: men.map((m) => m.near), gone: men.map((m) => m.gone) } }); };
      R.using(dice(st.seed, st.step), () => {
        acts.forEach((a, i) => { if (a !== GONE || men[i].gone) return;
          const n = men.filter((m) => !m.gone).length; men[i].gone = true; men[i].short = null;
          if (n > 1) F.left = Math.max(1, Math.ceil((F.left * more[n - 1]) / more[n])); // there's less of it for fewer people
          if (st.at) { st.at.who = st.at.who.filter((j) => j !== i); if (!st.at.who.length) st.at = null; } F.aim = F.aim.filter((j) => j !== i);
          tell({ k: 'gone', i });
        });
        if (!men.some((m) => !m.gone)) { st.over = 'lose'; return; }
        if (st.phase === 'act') doAll(st, acts, tell); else blockAll(st, acts, tell);
        if (F.left <= 0) st.over = 'win'; else if (!men.some(up)) st.over = 'lose';
        if (st.over || st.phase === 'guard') return;
        // The round's over. Its habits do what they do, and it thinks of something else.
        const H = hand(st), news = [];
        if (H.grows && !F.stung && F.dice[f].pro < 20) { F.dice[f].pro = R.stepUp(F.dice[f].pro); news.push('grows'); }
        for (const m of men) { m.moved = m.lost = false; m.short = null; if (m.held) m.held -= 1; }
        F.stung = false; st.at = null; st.round += 1;
        if (st.round >= ROUNDS) { st.over = 'time'; return; }
        think(st); tell({ k: 'next', news, round: st.round, plan: F.plan, aim: F.aim, form2: now(st) });
      });
      st.step += 1; return out;
    }

    /** It's lost its last turn already, and it won't fall for anything like that again until it's had one. True if that's just happened. */
    function wary(st, g, off) { if (!g.dazed || !st.foe.wary) return false; st.foe.off = off; return true; }
    /** An idea has worked, or it hasn't, and this is what comes of it, for whoever it's for. Everything but a spell is for everybody. `to` is who's been mended, or who's behind the wardrobe. */
    function carry(st, i, r) {
      const m = st.men[i], F = st.foe, G = rules(st, i), off = F.off, was = [m.hero.health, m.tired], done = G.settle(view(st, i), r), g = done.ok ? G.idea(r.id).effect : {}, wise = wary(st, g, off); let to = -1;
      if (g.wall) { const p = plan(st), who = all(st, p) ? (p.reach ? standing(st) : near(st)) : F.aim.filter((j) => up(st.men[j])), on = Object.entries(wardrobes(st, who)).find(([, k]) => k === i); to = on ? Number(on[0]) : i; } // as things stand. `lineUp` has the last word
      if (g.mend) { [m.hero.health, m.tired] = was; to = worst(st, i); const q = st.men[to]; q.hero.health = Math.max(0, q.hero.health - g.mend); q.tired = q.wall ? { [q.wall]: true } : {}; }
      if (r.id.startsWith('trick:') || r.id === 'pal') for (const q of st.men) if (up(q)) { if (g.edge) q.edge = true; if (g.shield) q.shield = true; if (g.footing) q.clear = true; }
      return { ...done, wise, to };
    }
    /** What you all do. */
    function doAll(st, acts, tell) {
      const men = st.men, F = st.foe, f = now(st), H = hand(st), W = acts.map((a, i) => (up(men[i]) ? uncode(a) : { what: 'shout' })), V = men.map((m, i) => view(st, i)), G = men.map((m, i) => rules(st, i));
      const did = men.map(() => false), each = (fn) => men.forEach((m, i) => { if (!m.gone && !did[i] && F.left > 0) fn(i, W[i], m); });
      // Somebody who only just missed, and has the tokens to put it right, can say so when they choose what to put in the way.
      const nearly = (i, r, had) => { const cost = G[i].reach({ hero: { tokens: had } }, r); men[i].short = cost ? { cost, r: { k: r.k, id: r.id, stat: r.stat, margin: r.margin }, form: f } : null; };
      each((i, w, m) => { if (!w.fresh || !up(m) || !G[i].second(V[i])) return; G[i].act(V[i], 'breath'); m.used.breath = 1; tell({ k: 'breath', i, was: true, free: true }); });
      each((i, w, m) => {
        if (!w.move || !up(m) || !G[i].options(V[i]).some((o) => o.kind === 'move')) return;
        const was = m.near, off = F.off, r = G[i].act(V[i], was ? 'back' : 'close'); if (!r.clear) m.near = was; if (r.lost) { F.off = off; m.lost = true; m.used.slip = 1; } // it only loses the one of you
        tell({ k: 'move', i, near: m.near, ok: r.clear, r: r.a ? r : null, lost: !!r.lost });
      });
      // What each of them is up to, now that they've moved. If it can't be done from there, they get their breath back.
      const O = men.map((m, i) => { if (m.gone) return null; const list = options(st, i, V[i]); return list.find((o) => o.what === W[i].what) || list.find((o) => o.kind === 'breath'); });
      each((i, w, m) => {
        if (O[i].kind !== 'trick') return; if (!G[i].options(V[i]).some((o) => o.id === O[i].id)) { O[i] = { kind: 'breath' }; return; } // somebody's already seen to that
        const id = O[i].id, own = !id.startsWith('trick:'), help = own ? [] : men.map((q, j) => j).filter((j) => j > i && !did[j] && O[j] && O[j].id === id && up(men[j])), had = m.hero.tokens;
        const theirs = help.map((j) => G[j].pool(V[j], O[j], W[j].extra)); help.forEach((j, q) => { G[j].tire(V[j], theirs[q]); did[j] = true; });
        const r = G[i].act(V[i], id, w.extra, false, theirs.flat().map((k) => ({ ...k, stat: k.stat, lent: true }))); did[i] = true; if (own) m.used[id] = 1; else { if (O[i].again) for (const j of [i, ...help]) men[j].used.again = 1; F.used[key(f, id)] = 1; }
        const { n, ok, news, wise, to } = carry(st, i, r); nearly(i, r, had);
        tell({ k: 'idea', i, help, id, stat: r.stat, r, n, ok, news, wise, to });
      });
      each((i, w) => {
        if (O[i].kind !== 'shout') return; did[i] = true;
        const r = HAND.roll([{ stat: 'cha', die: men[i].hero.dice.cha }]), ok = r.total >= SHOUT; if (ok) for (const m of men) if (up(m)) m.edge = true; tell({ k: 'shout', i, r: { k: 'trick', a: r, dc: SHOUT, margin: r.total - SHOUT }, ok });
      });
      each((i, w, m) => {
        if (O[i].kind !== 'help') return; did[i] = true;
        const j = O[i].j, q = men[j], pool2 = G[i].pool(V[i], O[i], w.extra), a = HAND.roll(pool2), ok = a.total >= HELP; G[i].tire(V[i], pool2);
        const down = q.hero.health >= 4; if (ok) q.hero.health = down ? 2 : Math.max(0, q.hero.health - 1); else m.hero.tokens += 1;
        tell({ k: 'help', i, j, down, r: { k: 'trick', a, dc: HELP, margin: a.total - HELP }, ok });
      });
      const hitters = O.filter((o, i) => o && o.kind === 'way' && !did[i]).length, alone = standing(st).length < 2;
      each((i, w, m) => {
        if (O[i].kind !== 'way') return; did[i] = true;
        if (H.pair && hitters < 2 && !alone) { tell({ k: 'through', i, stat: O[i].stat, id: O[i].id }); return; }
        const had = m.hero.tokens, r = G[i].act(V[i], O[i].id, w.extra, w.bold); if (O[i].id === 'spark') m.used.spark = (m.used.spark || 0) + 1;
        const { n, ok, back, news } = G[i].settle(V[i], r); nearly(i, r, had);
        tell({ k: 'hit', i, id: O[i].id, stat: r.stat, r, n, ok, bold: !!r.bold, back: back || 0, news });
      });
      each((i, w, m) => { did[i] = true; const was = STATS.some((k) => m.tired[k] && k !== m.wall); m.tired = m.wall ? { [m.wall]: true } : {}; tell({ k: 'breath', i, was, none: acts[i] === NONE }); });
      if (F.left <= 0) { if (men.some((m) => m.short)) for (const m of men) m.short = null; return; }
      if (!men.some(up)) return;
      lineUp(st, tell);
      if (men.some((m, i) => { const q = shields(st, i); return m.short || q.cards.length || q.own; })) st.phase = 'guard'; else strike(st, tell, men.map(() => null));
    }

    /** Who's got a wardrobe in front of them, and whose it is: { j: i }. It's for whoever's worst off, unless it's after the one who put it there. */
    function wardrobes(st, who) {
      const to = {}, stands = st.men.map((m, i) => i).filter((i) => st.men[i].wall && up(st.men[i]));
      for (const i of stands) if (who.includes(i)) to[i] = i;
      for (const i of stands) if (!who.includes(i)) { const j = who.filter((k) => !(k in to)).sort((a, b) => st.men[b].hero.health - st.men[a].hero.health || a - b)[0]; if (j !== undefined) to[j] = i; }
      return to;
    }
    /** It's about to have its go. Who's in front of it, now that you've all moved? If it's coming at anybody, that goes in `at`. */
    function lineUp(st, tell) {
      const F = st.foe, p = plan(st), H = hand(st); st.at = null;
      if (F.off || p.lost || p.idle) return;
      const go = (all2, more2 = {}) => {
        const who = all2.filter((j) => !st.men[j].lost); if (!who.length && all2.length) { st.at = { seek: all2[0], who: [], walls: {} }; return; } // it's still looking for them
        if (!who.length) return;
        st.at = { who, walls: wardrobes(st, who), plan: F.plan, stat: p.stat, dice: threat(st, more2.room !== false), ...more2 }; tell({ k: 'aims', who, plan: F.plan, stat: p.stat, dice: st.at.dice, walls: st.at.walls, soft: F.soft[now(st)] === p.id, short: more2.room === false, turned: !!more2.turned });
      };
      if (F.aim.some((j) => st.men[j].lost) && F.aim.every((j) => st.men[j].lost || !up(st.men[j]))) return go(F.aim.filter((j) => st.men[j].lost));
      if (p.wild && !F.stung) return go(standing(st));
      if (p.here) return go(near(st)); // or there's nobody there, and it's wasted
      const aim = F.aim.filter((j) => up(st.men[j]));
      if (H.crowd) { if (p.reach) return go(standing(st)); if (near(st).length) return go(near(st)); } else if (p.wild || p.two || p.reach) return go(aim.length ? aim : some(st, standing(st), 1));
      else if (p.run && aim.length) { const off = aim.filter((j) => !st.men[j].near); return go(off.length ? off : aim, { room: !!off.length }); }
      const here = near(st), still = aim.filter((j) => st.men[j].near);
      if (here.length) { const n = Math.min(here.length, Math.max(1, F.aim.length)), got = still.length ? still : some(st, here, n); return go(got, { turned: !still.length }); }
      for (const m of st.men) if (up(m)) m.near = true; // nobody's beside it, so it comes to you
      tell({ k: 'comes' }); if (foes[now(st)].slow) { st.at = { comes: true, who: [], walls: {} }; return; }
      return go(aim.length ? aim : some(st, standing(st), 1));
    }

    /** What you put in the way, and any tokens, and then it has its go. */
    function blockAll(st, acts, tell) {
      const men = st.men, F = st.foe, C = acts.map((a, i) => (up(men[i]) && a !== NONE && a !== GONE ? uncover(a) : { card: '', whom: 0, spend: false, own: false }));
      C.forEach((c, i) => {
        const m = men[i], q = m.short; if (!c.spend || !q || F.left <= 0) return;
        const G = rules(st, i), v = view(st, i); m.hero.tokens -= q.cost + (q.r.margin < 0 ? 1 : 0); // you got one for failing, and now you haven't
        if (q.r.k === 'trick') { const { n, news, wise, to } = carry(st, i, { ...q.r, margin: 0 }); tell({ k: 'token', i, cost: q.cost, idea: q.r.id, stat: q.r.stat, n, ok: true, news, wise, to }); } else {
          const n = HAND.clicks(q.r.margin + q.cost) - HAND.clicks(q.r.margin); tell({ k: 'token', i, cost: q.cost, id: q.r.id, stat: q.r.stat, n, ok: true, news: G.sting(v, n) });
        }
      });
      for (const m of men) m.short = null;
      st.phase = 'act'; if (F.left <= 0) return;
      if (F.off) st.at = null; else if (st.at && st.at.who.length) { st.at.walls = wardrobes(st, st.at.who); st.at.dice = threat(st, st.at.room !== false); } // a token may have put something there, or made it softer
      strike(st, tell, C);
    }

    /** It has its go. One roll, and everybody it's going for answers it with whatever's in front of them. */
    function strike(st, tell, C) {
      const men = st.men, F = st.foe, p = plan(st), at = st.at, H = hand(st);
      if (F.off) { F.off -= 1; F.wary = true; tell({ k: 'off' }); return; }
      if (at && at.seek !== undefined) { tell({ k: 'seek', i: at.seek }); return; } // it's still wary, if it was: that isn't a turn it's had
      F.wary = false;
      if (p.lost || p.idle) { tell({ k: p.idle ? 'idle' : 'lost', plan: F.plan }); return; }
      if (!at) { tell({ k: 'wide', plan: F.plan }); return; }
      if (at.comes) return;
      const walled = at.who.filter((j) => j in at.walls), who = at.who.filter((j) => !(j in at.walls)), own = who.map((j) => (C[j] && C[j].own ? shields(st, j).own : '')); for (const j of walled) men[at.walls[j]].wall = ''; F.met[now(st) + p.id] = 1;
      const a = HAND.roll(at.dice), hurt = [], news = [], lent = who.map(() => []);
      C.forEach((c, i) => { if (!c || !c.card || men[i].tired[c.card] || !up(men[i])) return; const q = who.indexOf(c.whom); if (q < 0 || (c.whom === i && c.card === (own[q] === 'apart' ? 'int' : rules(st, i).answer(view(st, i), at.stat)))) return; lent[q].push({ i, stat: c.card, die: men[i].hero.dice[c.card] }); });
      // What everybody puts in the way is settled before anything lands, and then those dice are tired
      const walls = who.map((j, q) => { const v = view(st, j), G = rules(st, j), stat = own[q] === 'apart' ? 'int' : G.answer(v, at.stat); return { j, stat, how: own[q], own: G.guard(v, { answer: stat }, ''), cards: lent[q], shield: men[j].shield }; });
      for (const w of walls) { if (w.how === 'stand') men[w.j].used.stand = 1; else men[w.j].tired[w.stat] = true; for (const c of w.cards) men[c.i].tired[c.stat] = true; }
      for (const w of walls) {
        const b = HAND.roll([...w.own, ...w.cards.map((c) => ({ stat: c.stat, die: c.die, lent: c.i !== w.j }))], w.shield ? 1 : 0), margin = a.total - b.total, v = view(st, w.j), left = F.left, s = rules(st, w.j).settle(v, { k: 'swing', margin, apart: w.how === 'apart', stand: w.how === 'stand' }, 0);
        F.left = Math.min(F.full, s.back ? F.left : Math.max(left, F.left)); if (!up(men[w.j])) men[w.j].wall = ''; hurt.push({ j: w.j, stat: w.stat, b, n: s.n, back: s.back, how: w.how, margin, from: w.cards.map((c) => c.i), fell: !up(men[w.j]), news: s.news });
        if (H.blows && up(men[w.j]) && men[w.j].near) { men[w.j].near = false; hurt[hurt.length - 1].news.push('blows'); }
      }
      tell({ k: 'at', plan: F.plan, a, stat: at.stat, short: at.room === false, hurt, news, walls: walled.map((j) => ({ j, by: at.walls[j] })), soft: F.soft[now(st)] === p.id });
    }

    const did = new WeakMap(); // whoever isn't a player only has to think once in each step
    const think2 = (st, i) => { let q = did.get(st); if (!q || q.step !== st.step) did.set(st, q = { step: st.step }); return i in q ? q[i] : (q[i] = friend(K, st, i, stand === 'clever')); };
    const game = { most: MOST, least: stand ? 2 : 1, rounds: ROUNDS * 2, cells: CELLS, top: TOP, begin, resolve, given, stand: (st, i) => { const only = given(st, i); return only === null ? think2(st, i) : only; } };
    const K = { game, begin, resolve, now, next: (st) => which(st.seed, st.round + 1), hand, plan, view, rules, options, pool, lean, shields, given, threat, standing, near, foes, all };
    return K;
  }

  // ---------------------------------------------------------------- somebody who isn't a player
  // How often things happen, worked out and not rolled, so that everybody's Sir Jasper does the same.
  const seen = new Map();
  /** How likely each total is, for some dice, with 1 for advantage. A die explodes three times at the most, which is near enough. */
  function chances(list, mode = 0) {
    const key = [...list].sort((a, b) => a - b).join('+') + (mode > 0 ? 'a' : mode < 0 ? 'd' : ''); if (seen.has(key)) return seen.get(key);
    const one = (n) => { const p = []; for (let e = 0; e < 3; e++) for (let k = 1; k <= n; k++) if (k < n || e === 2) p[e * n + k] = (1 / n) ** (e + 1); return Array.from(p, (x) => x || 0); };
    let p = [1]; for (const n of list) { const q = one(n), t = Array(p.length + q.length - 1).fill(0); p.forEach((x, i) => { if (x) q.forEach((y, j) => { t[i + j] += x * y; }); }); p = t; }
    if (mode) { let c = 0; const cum = p.map((x) => (c += x)); p = p.map((x, i) => (mode > 0 ? cum[i] ** 2 - (i ? cum[i - 1] ** 2 : 0) : (1 - (i ? cum[i - 1] : 0)) ** 2 - (1 - cum[i]) ** 2)); }
    seen.set(key, p); return p;
  }
  const worth = new Map();
  /** How much harm one lot of dice does to another, on the whole. */
  function harm(a, b, ma = 0, mb = 0) {
    const key = `${[...a].sort((x, y) => x - y)}/${ma}/${[...b].sort((x, y) => x - y)}/${mb}`; if (worth.has(key)) return worth.get(key);
    const p = chances(a, ma), q = chances(b, mb); let t = 0; p.forEach((x, i) => { if (x > 1e-6) for (let j = 0; j < i && j < q.length; j++) if (q[j]) t += x * q[j] * HAND.clicks(i - j); });
    worth.set(key, t); return t;
  }
  const passes = (list, dc, mode = 0) => chances(list, mode).reduce((t, x, i) => (i >= dc ? t + x : t), 0), faces = (list) => list.map((k) => k.die);

  /** What a sensible friend does: Sir Jasper, and whoever else isn't a player. The checks play this way as well. If they aren't `clever`, they leave the ideas to you. */
  function friend(K, st, i, clever = true) {
    const m = st.men[i], G = K.rules(st, i), F = st.foe, dear = (k) => 0.022 * (m.hero.dice[k] - 4), fresh = STATS.filter((k) => !m.tired[k]);
    if (st.phase === 'guard') {
      const { cards } = K.shields(st, i), at = st.at; let best = [0.04, '', 0], mine = false;
      if (at && !F.off) for (const j of at.who.filter((k) => !(k in at.walls))) {
        const v = K.view(st, j), Gj = K.rules(st, j), own = faces(Gj.guard(v, { answer: Gj.answer(v, at.stat) }, '')), adv = st.men[j].shield ? 1 : 0, was = harm(faces(at.dice), own, 0, adv), low = st.men[j].hero.health, care = (low >= 3 ? 1.9 : low === 2 ? 1.35 : 1) * (j === i ? 1 : 0.8);
        if (j === i) { const q = K.shields(st, i).own; mine = q === 'stand' ? was > 1.1 : q === 'apart' && harm(faces(at.dice), faces(Gj.guard(v, { answer: 'int' }, '')), 0, adv) < was + 0.15; }
        for (const k of cards) { const gain = (was - harm(faces(at.dice), [...own, m.hero.dice[k]], 0, adv)) * care - dear(k); if (gain > best[0] && !(j === i && mine)) best = [gain, k, j]; }
      }
      return cover({ card: best[1], whom: best[2], spend: !!m.short && m.short.cost <= 4, own: mine });
    }
    const crowd = K.standing(st).length, H = K.hand(st), was = m.tired, calm = G.second(K.view(st, i)) && STATS.filter((k) => was[k]).length > 1; let best = [-1, { what: 'breath' }];
    if (calm) m.tired = m.wall ? { [m.wall]: true } : {};
    const weigh = (v, moved) => {
      const o = K.options(st, i, v), others = K.near(st).filter((j) => j !== i).length, p = K.plan(st);
      // Being beside it is worse for you if you're hurt, and better for everybody else
      const place = (m.near ? (m.hero.health >= 2 ? -0.12 * m.hero.health : 0) + (others ? 0 : 0.15) - (p.here && !F.off ? 0.7 : 0) : (others ? 0.05 : -0.15)) - (moved && !m.near && !G.slip({ ...v, pz: 1 }) ? 0.3 : 0);
      const say = (value, w) => { if (value + place > best[0]) best = [value + place, { ...w, move: moved }]; };
      say(0.03 * STATS.filter((k) => m.tired[k]).reduce((t, k) => t + m.hero.dice[k] - 4, 0), { what: 'breath' });
      for (const k of o) for (const x of k.kind === 'way' || k.kind === 'trick' || k.kind === 'help' ? ['', ...fresh.filter((q) => q !== k.stat)] : []) {
        const list = faces(K.pool(st, i, k, x, v)), mode = K.lean(st, i, k, v), cost = (m.tired[k.stat] ? 0 : dear(k.stat)) + (x ? dear(x) : 0);
        if (k.kind === 'way') { if (H.pair && crowd < 2) continue; say(harm(list, [G.resist(v, k.stat)], mode) - cost, { what: k.what, extra: x }); }
        if (k.kind === 'trick' && clever) { const g = G.idea(k.id).effect, own = k.id === 'ward', bad = Math.max(...st.men.map((q) => (q.gone ? 0 : q.hero.health))), more = g.stop ? F.left - 1 : g.mend ? (bad >= 4 ? 0.7 : bad === 3 ? 0 : -0.4) : (g.wall || g.turn) && (F.off || p.lost || p.idle) ? -0.6 : g.wall ? 0 : g.turn ? (p.plus ? 0.2 : -0.1) : g.keen ? Math.min(0.6, (0.12 * F.left) / crowd) : 0;
          say(passes(list, k.dc, mode) * ((g.clicks ? g.clicks * H.worth : 1) + more + (g.dazed && !F.wary ? (F.off || p.lost || p.idle ? 0.1 : 0.5) + 0.3 * (g.dazed - 1) : 0) + (g.edge && !m.edge ? 0.22 * crowd : 0) + (g.shield && !m.shield ? 0.22 * (own ? 1 : crowd) : 0) + (g.footing && !m.clear ? 0.5 : 0)) - cost, { what: k.what, extra: x }); }
        if (k.kind === 'help') { const h = st.men[k.j].hero.health; say(passes(list, k.dc) * (h >= 4 ? 1.7 : h === 3 ? 0.8 : 0.35) - cost, { what: k.what, extra: x }); }
      }
    };
    weigh(K.view(st, i), false);
    if (!m.held && !(m.hero.health >= 2 && m.tired.con)) { const at = m.near; m.near = !at; weigh(K.view(st, i), true); m.near = at; }
    m.tired = was; return code({ ...best[1], fresh: calm });
  }

  /** Any enemy that you can fight side by side. `own` is its entry in `sides`, which can say how hard it is. */
  const side = (id, def, extras, own = {}, stand = '') => kit({ foes: { [id]: def }, form: () => id, extras, more: own.more || MORE, aims: own.aims || AIMS, cross: own.cross || CROSS, stand });
  /** The mixed one. `M` is `mixed` in world.js, which says what each form does. The ideas, and everything you can do to it, are the elementals' own. */
  const mixed = (M, foes, extras) => kit({ form, extras, stand: 'plain', more: M.more, aims: M.aims || AIMS, cross: M.cross || CROSS,
    foes: Object.fromEntries(FORMS.map((f) => [f, { ...foes[f], dice: { ...foes[f].dice, ...M.forms[f].dice }, hand: { ...foes[f].hand, fight: 1, grows: false, unseen: undefined, pair: !!M.forms[f].pair, plans: [{ often: 1, usual: true, ...M.forms[f].plan }] } }])) });

  const bout = (k, { mine, spare, tell, random }) => STEP.together({ game: k.game, mine, spare, tell, random });
  return { FORMS, STATS, WHATS, MOST, ROUNDS, CALLINGS, NONE, GONE, WAIT, PASS, TOP, CELLS, HELP, SHOUT, form, mixed, side, sheet, bout, up, code, uncode, cover, uncover, friend, harm, passes, chances };
})();
