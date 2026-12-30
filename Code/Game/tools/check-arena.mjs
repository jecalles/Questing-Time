/**
 * Play the fights for more than one a great many times: Fillibus's mixed one, and every enemy that you can fight side by side.
 *
 *   node Code/Game/tools/check-arena.mjs [fights a cell]
 *
 * First, the rules that are only for a group: arena.js says what they are, and each has a small test here. Then how hard each fight is, for somebody
 * who's never seen one ("New", who picks a card with a big number on it) and for somebody careful ("Good", who plays as Sir Jasper would if he were clever).
 * Then, whether people agree: one to four of them, with slow lines, some who walk off, some whose phone goes to sleep, and some who won't make up
 * their minds. Everybody has to see the same fight, and it has to end. Each kind of fight is played on its own, all of them at once.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'hand.js', 'step.js', 'arena.js', 'magic.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_ARENA: A, QT_STEP: T, QT_HAND: H, QT_MAGIC: M, QT_WORLD: W } = box.window, N = Number(process.argv[2] || 260), races = Object.keys(W.races), any = (a) => a[Math.floor(Math.random() * a.length)], seed = () => 1 + Math.floor(Math.random() * 999998);
const said = []; let bad = 0; const no = (...a) => { bad++; if (bad < 20) said.push(a.join(' ')); };
const hero = (race, more = {}) => ({ dice: W.races[race].dice, health: 0, tokens: 0, grace: W.races[race].abilities.includes('grace'), trickster: W.races[race].abilities.includes('trickster'), armed: true, weapon: 4, giggle: false, ...more });
const X = W.handful.extras, jas = A.sheet(0, W.mixed.jasper), make = (id) => (id === 'mixed' ? A.mixed(W.mixed, W.enemies, X) : A.side(id, W.enemies[id], X, W.sides[id])), KINDS = ['mixed', ...Object.keys(W.sides)], SPELLS = M.SPELLS || ['ward', 'fetch', 'notice', 'mend', 'turn'], CALLINGS = A.CALLINGS.slice(1);
const kitted = () => ({ calling: any(A.CALLINGS), spells: SPELLS.filter(() => Math.random() < 0.5), cast: any(['pro', 'int', 'cha']) });
const group = (n, more) => Array.from({ length: n }, (_, i) => A.sheet(i + 1, hero(any(races), more)));

// ---------------------------------------------------------------- how people play
const STATS = H.STATS, biggest = (m, l) => l.reduce((b, k) => (!b || m.hero.dice[k] > m.hero.dice[b] ? k : b), ''), ready = (m, not) => STATS.filter((k) => k !== not && !m.tired[k]);
const WAYS = {
  /** Never fought one before: goes for a card with a big number, adds another half of the time, and puts something in the way if it's after them. */
  New(K, st, i) {
    const m = st.men[i], only = K.given(st, i); if (only !== null) return only;
    if (st.phase === 'guard') { const { mine, cards } = K.shields(st, i), who = st.at && st.at.who.length ? st.at.who : [0]; return A.cover({ card: Math.random() < (mine ? 0.7 : 0.35) ? biggest(m, cards) : '', whom: mine ? i : any(who), spend: !!m.short, own: !!K.shields(st, i).own && Math.random() < 0.6 }); }
    if (ready(m).length < 2 && K.rules(st, i).second(K.view(st, i))) { const c = K.options(st, i).filter((k) => k.kind === 'way' || k.kind === 'trick').sort((a, b) => m.hero.dice[b.stat] - m.hero.dice[a.stat])[0]; if (c) return A.code({ what: c.what, extra: biggest(m, STATS.filter((k) => k !== c.stat)), fresh: true }); }
    if (ready(m).length < 2) return A.code({ what: 'breath' });
    const o = K.options(st, i), fallen = o.find((k) => k.kind === 'help' && st.men[k.j].hero.health >= 4); if (fallen && Math.random() < 0.6 && !m.tired.wis) return A.code({ what: fallen.what, extra: biggest(m, ready(m, 'wis')) });
    const move = !m.near && o.some((k) => k.id === 'close') && Math.random() < 0.5; if (move) m.near = true; const up = K.options(st, i).filter((k) => (k.kind === 'way' || k.kind === 'trick') && !m.tired[k.stat]).sort((a, b) => m.hero.dice[b.stat] - m.hero.dice[a.stat]); if (move) m.near = false;
    if (!up.length) return A.code({ what: 'breath', move: move || (!m.near && o.some((k) => k.id === 'close')) });
    const c = up[Math.floor(Math.random() * Math.min(3, up.length))]; return A.code({ what: c.what, move, extra: Math.random() < 0.5 ? biggest(m, ready(m, c.stat)) : '' });
  },
  Good(K, st, i) { const only = K.given(st, i); return only !== null ? only : A.friend(K, st, i); },
  /** Anything at all that the screen would let them do. */
  Any(K, st, i) {
    const m = st.men[i], only = K.given(st, i); if (only !== null) return only;
    if (st.phase === 'guard') return A.cover({ card: any(['', ...K.shields(st, i).cards]), whom: any(st.at && st.at.who.length ? st.at.who : [0]), spend: !!m.short && Math.random() < 0.5, own: Math.random() < 0.5 });
    const o = K.options(st, i), move = o.some((k) => k.kind === 'move') && Math.random() < 0.4, k = any(o.filter((q) => q.kind !== 'move')); return A.code({ what: k.what, extra: any(['', ...STATS]), bold: k.kind === 'way' && Math.random() < 0.2, move, fresh: Math.random() < 0.3 });
  },
};
const acts = (K, st, way) => st.men.map((m, i) => (m.gone ? 0 : m.who ? way(K, st, i) : K.game.stand(st, i)));
const whole = (K, party, way, look) => { const st = K.begin(seed(), party.flat()); while (!st.over) { const e = K.resolve(st, acts(K, st, way)); if (look) look(st, e); } return st; };

// ---------------------------------------------------------------- the rules for a group, one at a time
function rules() {
  const each = (id, n, times, fn, more) => { const K = make(id); for (let i = 0; i < times; i++) fn(K, K.begin(seed(), group(n, more).flat())); };
  // Whatever's going on, it adds up, and nobody can do something for somebody else that they can't
  for (const id of KINDS) for (const n of id === 'mixed' ? [1, 3] : [2, 4]) { const K = make(id); let off = 0; for (let i = 0; i < 120; i++) { off = 0; whole(K, [...group(n, { ward: true, pal: 'Biscuit', lantern: Math.random() < 0.5, spark: any(Object.values(M.WAYS)), tokens: any([0, 3]), ...kitted() }), ...(n === 1 ? [jas] : [])], WAYS.Any, (st, events) => {
    if (st.foe.left > st.foe.full || st.men.some((m) => m.hero.health < 0 || m.hero.health > 4 || m.hero.tokens < 0)) no(id, 'something is out of bounds:', JSON.stringify(st.men.map((m) => m.hero)));
    for (const e of events) { if (e.k === 'off') { off += 1; if (off > 2) no(id, 'loses turn after turn'); } if (['at', 'wide', 'lost', 'idle', 'comes'].includes(e.k)) off = 0; if (e.k === 'at' && e.hurt.some((h) => h.b.dice.some((k) => !(k.die >= 4)))) no(id, 'somebody blocks with nothing'); if (e.k === 'move' && e.near === undefined) no('a move that goes nowhere'); }
  }); } }
  // The same idea at the same time is one idea, and it adds up everybody's dice. Afterwards nobody can have it
  each('goose', 3, 60, (K, st) => { const e = K.resolve(st, [0, 1, 2].map(() => A.code({ what: 'trick:int' }))), k = e.filter((q) => q.k === 'idea'); if (k.length !== 1 || k[0].help.length !== 2 || k[0].r.a.dice.length !== 3) no('three people with one idea do not have it together'); if (!st.over && [0, 1, 2].some((i) => A.up(st.men[i]) && K.options(st, i).some((o) => o.id === 'trick:int'))) no('an idea works twice'); if (!st.over && st.men.some((m) => !m.tired.int)) no('helping with an idea is not tiring'); });
  // One of you goes straight through the water, and two don't
  { const K = make('mixed'); let ones = 0, twos = 0; for (let i = 0; i < 900 && (ones < 20 || twos < 20); i++) { const st = K.begin(seed(), group(2).flat()); if (K.now(st) !== 'puddle') continue; for (const m of st.men) m.near = true; const both = i % 2, e = K.resolve(st, [A.code({ what: 'pro' }), A.code({ what: both ? 'pro' : 'breath' })]); if (both) { twos++; if (e.some((k) => k.k === 'through')) no('two of you go through the water'); } else { ones++; if (!e.some((k) => k.k === 'through') || st.foe.left !== st.foe.full) no('one of you hurts the water'); } } if (ones < 20) no('it is never water'); }
  // If you fall back and somebody else is beside it, it leaves you alone, unless it can reach you
  each('goose', 2, 400, (K, st) => { const p = K.plan(st); if (p.id !== 'peck') return; st.men[0].near = true; st.men[1].near = false; K.resolve(st, [A.code({ what: 'breath' }), A.code({ what: 'breath' })]); if (st.at && st.at.who.includes(1)) no('the goose pecks somebody who is out of reach'); });
  // Somebody who's down can't do anything but shout, and can be helped up. A die that's been lent is tired
  each('goose', 2, 60, (K, st) => { st.men[1].hero.health = 4; if (K.options(st, 1).some((o) => o.what !== 'shout')) no('somebody fights from the floor'); if (K.given(st, 1) === null) no('somebody on the floor has something to choose'); const e = K.resolve(st, [A.code({ what: 'help1', extra: 'con' }), A.code({ what: 'pro' })]), h = e.find((k) => k.k === 'help'); if (!h || !e.some((k) => k.k === 'shout')) return no('nobody helps, or nobody shouts'); if (h.ok !== (st.men[1].hero.health < 4) && !e.some((k) => k.k === 'at')) no('helping somebody up does nothing'); });
  { const K = make('goose'); let lent = 0; for (let i = 0; i < 400 && lent < 40; i++) { const st = K.begin(seed(), group(2).flat()); K.resolve(st, [A.code({ what: 'breath' }), A.code({ what: 'breath' })]); if (st.phase !== 'guard' || !st.at || st.at.who.length !== 1) continue; const j = st.at.who[0], i2 = 1 - j, card = K.shields(st, i2).cards[0]; if (!card || K.shields(st, i2).mine) continue; const e = K.resolve(st, [0, 1].map((k) => (k === i2 ? A.cover({ card, whom: j }) : A.PASS))).find((k) => k.k === 'at'); lent++; if (!e || e.hurt[0].from[0] !== i2 || e.hurt[0].b.dice.length !== 2) no('a card in the way of somebody else does not count'); else if (!st.men[i2].tired[card]) no('a card that was lent is not tired'); } if (lent < 40) no('nobody ever had a chance to help'); }
  // A token is for your own roll, and it puts right what it said it would
  { let spent = 0; for (let i = 0; i < 900 && spent < 60; i++) { const K = make('goose'), st = K.begin(seed(), group(2, { tokens: 4 }).flat()); K.resolve(st, [A.code({ what: 'trick:wis' }), A.code({ what: 'breath' })]); const s = st.men[0].short; if (!s || st.over) continue; const had = st.men.map((m) => m.hero.tokens); if (st.men[1].short) no('somebody can put right what they did not do'); const e = K.resolve(st, [A.cover({ spend: true }), A.PASS]).find((k) => k.k === 'token'); spent++; if (!e || !e.ok || !st.men[0].shield || !st.men[1].shield) no('a token does not put it right, for both of them'); if (st.men[1].hero.tokens < had[1]) no('somebody else pays'); if (st.men[0].hero.tokens !== had[0] - s.cost - 1) no('a token costs the wrong amount', had[0], s.cost, st.men[0].hero.tokens); } if (spent < 60) no('nobody is ever nearly there'); }
  moves(); spells();
  // Working out what to do doesn't do anything
  for (const id of KINDS) each(id, 3, 12, (K, st) => { while (!st.over) { const was = JSON.stringify(st); for (let i = 0; i < 3; i++) { A.friend(K, st, i); K.options(st, i); K.shields(st, i); K.threat(st); } const now = JSON.stringify(st); if (now !== was) return no(id, 'thinking about it changes it'); K.resolve(st, acts(K, st, WAYS.New)); } }, { ward: true, spark: M.WAYS.gifted || Object.values(M.WAYS)[0], calling: any(CALLINGS), spells: SPELLS, cast: 'cha' });
}
/** A fight with one of each of these in it, all beside it, and it's going for `aim` with its first plan that isn't anything odd. */
function stage(id, people, aim, change = () => {}) {
  const K = make(id), st = K.begin(seed(), people.map((p, i) => A.sheet(i + 1, hero('human', p))).flat()), H2 = K.hand(st);
  st.foe.plan = H2.plans.findIndex((p) => p.usual && !p.lost && !p.idle && !p.here); st.foe.aim = [...aim]; for (const m of st.men) m.near = true; change(st); return { K, st };
}
const wait = (n, i, act) => Array.from({ length: n }, (_, j) => (j === i ? A.code(act) : A.code({ what: 'breath' })));
/** What each calling can do, when there are more of you. */
function moves() {
  const T2 = 60, pass = (n, i, c) => Array.from({ length: n }, (_, j) => (j === i ? A.cover(c) : A.PASS));
  for (let q = 0; q < T2; q++) {
    // A wizard has to have seen it before, and it has to be after them
    { const { K, st } = stage('goose', [{ calling: 'wizard' }, {}], [0, 1].slice(0, 1 + (q % 2))); K.resolve(st, wait(2, 0, { what: 'breath' })); if (K.shields(st, 0).own) no('a wizard knows what it does before it has done it'); }
    { const { K, st } = stage('goose', [{ calling: 'wizard' }, {}], [q % 2], (s) => { s.foe.met['goose' + make('goose').plan(s).id] = 1; }); K.resolve(st, wait(2, 0, { what: 'breath' })); const own = K.shields(st, 0).own; if (st.at.who.includes(0) !== (own === 'apart')) no('a wizard takes apart what is not after them, or cannot when it is'); if (own) { const was = st.foe.left, e = K.resolve(st, pass(2, 0, { own: true })).find((k) => k.k === 'at').hurt.find((h) => h.j === 0); if (e.stat !== 'int' || !st.men[0].tired.int || st.men[0].tired.pro) no('taking it apart uses the wrong die'); if (!e.n !== (st.foe.left === was - 1)) no('taking it apart does not cost it one, or does when it should not'); } }
    // A sorcerer's first breath is as well as something else. Nobody else's is
    for (const calling of ['sorcerer', 'tinker']) { const { K, st } = stage('goose', [{ calling }, {}], [1], (s) => { s.men[0].tired = { pro: true, int: true, con: true }; }), e = K.resolve(st, wait(2, 0, { what: 'pro', fresh: true })), got = e.some((k) => k.k === 'breath' && k.i === 0 && k.free), yes = calling === 'sorcerer'; if (got !== yes || !e.some((k) => k.k === 'hit' && k.i === 0)) no(calling, 'gets their breath back and hits it, or does not when they should'); if (yes && (st.men[0].tired.con || K.rules(st, 0).second(K.view(st, 0)))) no('a sorcerer breathes twice, or it does nothing'); }
    // A druid can only ask when it's half beaten, and if it listens, it's over for everybody
    { const { K, st } = stage('goose', [{ calling: 'druid' }, {}], [1]); if (K.options(st, 0).some((o) => o.id === 'ask')) no('a druid can ask it to stop straight away'); st.foe.left = Math.floor(st.foe.full / 2); if (!K.options(st, 0).some((o) => o.id === 'ask') || K.options(st, 1).some((o) => o.id === 'ask')) no('the wrong people can ask it to stop'); const e = K.resolve(st, wait(2, 0, { what: 'ask' })).find((k) => k.k === 'idea'); if (!e || e.ok !== (st.over === 'win')) no('it listens and carries on, or it does not and stops'); if (!st.over && K.options(st, 0).some((o) => o.id === 'ask')) no('a druid can ask twice'); }
    // A bruiser has to be hurt, and then it's one level at the most, and nothing's tired
    { const { K, st } = stage('goose', [{ calling: 'bruiser' }, {}], [0], (s) => { s.men[0].hero.health = q % 2; s.men[0].hero.dice.pro = 4; }); K.resolve(st, wait(2, 0, { what: 'breath' })); if ((K.shields(st, 0).own === 'stand') !== !!(q % 2)) no('a bruiser stands there when they are not hurt, or cannot when they are'); if (q % 2) { const was = st.foe.left, e = K.resolve(st, pass(2, 0, { own: true })).find((k) => k.k === 'at').hurt[0]; if (e.n > 1 || STATS.some((k) => st.men[0].tired[k]) || st.foe.left !== was - 1) no('standing there does not do what it says'); if (K.rules(st, 0).canStand(K.view(st, 0))) no('a bruiser stands there twice'); } }
    // A tinker can have another go at an idea, whoever had it first, and it's harder
    { const { K, st } = stage('goose', [{ calling: 'tinker' }, {}], [1]); K.resolve(st, wait(2, 1, { what: 'trick:int' })); if (!st.over) { if (st.phase === 'guard') K.resolve(st, [A.PASS, A.PASS]); const [a, b] = [0, 1].map((i) => K.options(st, i).find((o) => o.id === 'trick:int')), first = make('goose').foes.goose.tricks.find((t) => t.stat === 'int').dc; if (!st.over && A.up(st.men[0]) && (!a || !a.again || a.dc !== first + H.AGAIN || b)) no('the wrong people can try an idea again'); if (a && !st.over && A.up(st.men[0])) { K.resolve(st, wait(2, 0, { what: 'trick:int' })); if (!st.over && A.up(st.men[0]) && K.options(st, 0).some((o) => o.id === 'trick:int')) no('a tinker tries again, and again'); } } }
    // It loses sight of a rogue, and doesn't go for anybody else instead. If it's after two of you, there's still one
    { const { K, st } = stage('goose', [{ calling: 'rogue' }, {}, {}], [0]), e = K.resolve(st, wait(3, 0, { what: 'breath', move: true })); if (!e.some((k) => k.k === 'seek') || e.some((k) => k.k === 'at' || k.k === 'off') || st.foe.off || st.men[0].near) no('it finds a rogue, or goes for somebody else'); }
    { const { K, st } = stage('goose', [{ calling: 'rogue' }, {}, {}], [1]), e = K.resolve(st, wait(3, 0, { what: 'breath', move: true })), m = e.find((k) => k.k === 'move'); if (!m.ok || m.lost || m.r || !K.rules(st, 0).vanish({ ...K.view(st, 0), safe: false })) no('a rogue uses it up when nobody is after them'); if (!st.at || !st.at.who.includes(1)) no('a rogue saves somebody else'); }
    { const { K, st } = stage('goose', [{ calling: 'rogue' }, {}, {}, {}], [0, 2]); K.resolve(st, wait(4, 0, { what: 'breath', move: true })); if (!st.at || st.at.who.join() !== '2') no('it goes for the wrong people when it has lost one of them'); }
  }
}
/** What each spell does, and who for. */
function spells() {
  const all = { spells: SPELLS, cast: 'int', tokens: 15 }, cast = (what, people, aim, change) => { const { K, st } = stage('goose', people, aim, (s) => { s.men[0].hero.dice.int = 12; if (change) change(s); }), had = K.threat(st), e = K.resolve(st, wait(people.length, 0, { what })), k = e.find((x) => x.k === 'idea'); return { K, st, e, k, had }; };
  for (let q = 0; q < 80; q++) {
    // A wardrobe is for whoever's worst off, unless it's after you
    { const mine = q % 2, { K, st, k } = cast('fetch', [all, {}, {}, {}], mine ? [0, 1] : [1, 2], (s) => { s.men[1].hero.health = 1; s.men[2].hero.health = 2; }); if (k.ok) { const to = mine ? 0 : 2; if (st.at.walls[to] !== 0 || Object.keys(st.at.walls).length !== 1 || !st.men[0].tired.int) no('a wardrobe is in front of the wrong person'); if (K.shields(st, to).mine) no('somebody behind a wardrobe has to get out of the way'); const was = st.men[to].hero.health, a = st.phase === 'guard' ? K.resolve(st, Array(4).fill(A.PASS)).find((x) => x.k === 'at') : null; if (a && (a.walls.length !== 1 || a.hurt.some((h) => h.j === to) || st.men[to].hero.health !== was)) no('it goes through a wardrobe'); if (a && st.men[0].wall) no('a wardrobe lasts for ever'); if (a && !st.over) { K.resolve(st, wait(4, 0, { what: 'breath' })); if (st.men[0].tired.int) no('holding a wardrobe is tiring after it has gone'); } } }
    { const { K, st, k } = cast('notice', [all, {}], [1]); if (k.ok && (!st.men[0].keen || st.men[1].keen || (!st.over && K.lean(st, 0, { id: 'cha', kind: 'way', stat: 'cha' }) !== 1))) no('noticing something is for the wrong people'); if (k.ok && k.n !== K.hand(st).worth && !st.over) no('noticing something does not hurt'); }
    // Mending is for whoever's worst off, and it can get them up
    { const bad = q % 2 ? 4 : 2, { st, k } = cast('mend', [all, {}, {}], [0], (s) => { s.men[0].hero.health = 1; s.men[2].hero.health = bad; s.men[2].tired = { con: true, cha: true }; }); if (k.ok && (k.to !== 2 || k.n || st.men[2].tired.cha)) no('mending is for the wrong person, or does the wrong thing'); if (k.ok && st.men[2].hero.health > bad - 1 && !A.up(st.men[2])) no('mending does not get anybody up'); }
    { const { K, st } = stage('goose', [all, {}], [1]); if (K.options(st, 0).some((o) => o.id === 'mend')) no('there is nobody to mend'); st.men[1].hero.health = 1; if (!K.options(st, 0).some((o) => o.id === 'mend')) no('there is somebody to mend, and it is not there'); }
    // Flowers are flowers, whoever they hit
    { const { K, st, k, had } = cast('turn', [all, {}, {}, {}], [1, 2]); if (k.ok && st.at && (st.at.dice.length !== 1 || st.at.dice[0].die !== 4 || had.length < 2)) no('flowers hurt'); if (k.ok && !st.over && K.options(st, 0).some((o) => o.id === 'turn')) no('it can be turned into flowers twice'); }
    // A token does what the roll would have, and in time
    for (const what of ['fetch', 'turn', 'mend']) { const { K, st, k } = cast(what, [{ ...all, tokens: 15 }, {}], [1], (s) => { s.men[0].hero.dice.int = 4; s.men[1].hero.health = 1; }); if (k.ok || !st.men[0].short || st.phase !== 'guard') continue; const e = K.resolve(st, [A.cover({ spend: true }), A.PASS]), a = e.find((x) => x.k === 'at'), t = e.find((x) => x.k === 'token'); if (!t || (what === 'mend' && t.to !== 1)) no('a token does not put a spell right:', what); if (what === 'fetch' && a.walls.length !== 1) no('a wardrobe is too late'); if (what === 'turn' && a.a.dice.length !== 1) no('flowers are too late'); }
  }
}
/** Numbers there and back again, and claims from somebody who's making them up. */
function numbers() {
  for (const what of A.WHATS) for (const extra of ['', ...STATS]) for (const bold of [false, true]) for (const move of [false, true]) for (const fresh of [false, true]) { const n = A.code({ what, extra, bold, move, fresh }), q = A.uncode(n); if (n < 100 || n > A.TOP || q.what !== what || q.extra !== extra || q.bold !== bold || q.move !== move || q.fresh !== fresh) no('a choice does not come back as it went:', what, extra); }
  for (const card of ['', ...STATS]) for (let whom = 0; whom < A.MOST; whom++) for (const spend of [false, true]) for (const own of [false, true]) { const n = A.cover({ card, whom, spend, own }), q = A.uncover(n); if (n < 100 || n > A.TOP || q.card !== card || q.whom !== whom || q.spend !== spend || q.own !== own) no('a card in the way does not come back as it went:', card, whom); }
  const K = make('mixed'), clean = (c) => T.clean(c, K.game), good = [5, 1, 0, 0, 99, A.sheet(5, hero(races[0])), []];
  if (!clean(good)) no('an honest claim is refused');
  for (const c of [null, 'x', [], [0, 1, 0, 0, 99, good[5], []], [5, 1, 0, 0, 99, good[5].slice(1), []], [5, 1, 9, 0, 99, good[5], [1, 2, 99]], [5, 1, 0, 0, 99, A.sheet(6, hero(races[0])), []], [5, 1, 9, 0, 1.5, good[5], []], [5, 1, 9, 0, 99, Array(50).fill(0), []], [5, 1, 9, 1, A.TOP + 1, good[5], [100]], [5, 1, 9, 1, 99, good[5], [A.TOP + 1]], [5, 1, 9, 0, 99, [...good[5].slice(0, -1), -1], []]]) if (clean(c)) no('a claim that is not one is let in:', JSON.stringify(c));
  for (const [k, w] of Object.entries(M.WAYS)) for (const bag of [{}, { lantern: true, ward: true, pal: 'Biscuit', weapon: 6, tokens: 7 }, { warded: true, tokens: 40 }]) {
    if (!T.WAYS.some((q) => q && q.stat === w.stat && q.resist === w.resist)) no('step.js and magic.js do not agree about', k);
    const st = K.begin(9, [...A.sheet(5, hero(races[0], { weapon: 0, spark: w, ...bag })), ...jas]), m = st.men[0], h = m.hero;
    if (!m.spark || m.spark.stat !== w.stat || h.weapon !== (bag.weapon || 0) || h.tokens !== Math.min(15, bag.tokens || 0) || m.clear !== !!bag.lantern || m.knows !== !!bag.ward || m.pal !== !!bag.pal || m.shield !== !!bag.warded || STATS.some((s) => h.dice[s] !== W.races[races[0]].dice[s])) no('a sheet loses something on the way:', k, JSON.stringify(bag));
  }
  for (const calling of A.CALLINGS) for (const cast of ['', 'pro', 'int', 'cha']) for (const some of [[], ['mend'], ['ward', 'turn'], SPELLS]) { const m = K.begin(9, [...A.sheet(5, hero(races[0], { calling, cast, spells: some })), ...jas]).men[0]; if (m.hero.calling !== calling || m.cast !== cast || m.spells.join() !== (cast ? some : []).join()) no('a calling or a spell is lost on the way:', calling, cast, some.join()); }
  if (T.people(A.sheet(5, hero(races[0])), K.game)[0].spark) no('somebody with no magic can throw a spark');
  // What the mixed one is made of: all four in every four, and never the same twice running
  for (let s = 1; s < 400; s++) { const f = Array.from({ length: 20 }, (_, r) => A.form(s, r)); for (let r = 1; r < 20; r++) if (f[r] === f[r - 1]) no('the same thing twice running, with seed', s); for (let r = 0; r < 20; r += 4) if (new Set(f.slice(r, r + 4)).size !== 4) no('one of the four is missing, with seed', s); }
}
/** Is there something to say about everything that can happen? */
function words() {
  const holes = new Set(['n', 'who', 'o', 'h', 'c', 't', 'they', 'They', 'them', 's', 'dont', 'pal', 'their', 'Their']), look = (v, at) => { if (typeof v === 'string') { for (const [, k] of v.matchAll(/\{(\w+)\}/g)) if (!holes.has(k)) no('nobody knows what', `{${k}}`, 'is, in', at); } else if (v && typeof v === 'object') for (const k of Object.keys(v)) look(v[k], `${at}.${k}`); };
  look(W.handful.party, 'party'); for (const [id, s] of Object.entries(W.sides)) {
    const { plans } = W.enemies[id].hand; for (const p of plans) { const own = s.plans[p.id]; if (!p.lost && !(own && own.at)) no(id, 'has nothing to say when it goes for somebody with', p.id); if (own && own.at && !own.at.includes('{who}')) no(id, p.id, 'does not say who'); if (p.short && !(own && own.short)) no(id, p.id, 'has nothing to say when there is no room'); if (p.gang && !(own && own.alone)) no(id, p.id, 'has nothing to say when there is only one of them'); if (p.here && !p.wide) no(id, p.id, 'has nothing to say when it misses everybody'); if (p.lost && !p.does && !W.enemies[id].trip) no(id, p.id, 'has nothing to say when it is not looking'); }
    for (const k of Object.keys(s.plans)) if (!plans.some((p) => p.id === k)) no(id, 'has words for something it never does:', k);
  }
  for (const f of A.FORMS) { const p = W.mixed.forms[f].plan; if (!p.tell || !p.how || !(p.idle ? p.does : p.at)) no('the mixed one has nothing to say as', f); }
}

// ---------------------------------------------------------------- how hard it is
const row = (label, cells) => said.push(label.padEnd(30) + cells.join(''));
function play(id, K, spare) {
  const alone = (party, way) => { const st = whole(K, party, way); return [st.over, st.round + 1]; };
  const tell = (label, party, ways = ['New', 'Good'], times = N) => { const cells = [], won = {}; for (const k of ways) { let n = 0, all = 0, quick = 0; for (let i = 0; i < times; i++) { const [o, r] = alone(party(), WAYS[k]); if (o === 'win') { n++; if (r <= 2) quick++; } all += r; } const long = all / times; cells.push(`${Math.round(100 * n / times)}%`.padStart(9), long.toFixed(1).padStart(7)); won[k] = n / times; if (long < 3 || long > 9) no(label, 'takes', long.toFixed(1), 'rounds against', id); if (quick > times * 0.03) no(label, 'can finish', id, 'off in two rounds'); } row(label, cells); return won; };
  row(id, ['New wins'.padStart(9), 'rounds'.padStart(7), 'Good wins'.padStart(10), 'rounds'.padStart(7)]);
  const fair = (who, p) => { if (p.New < 0.55 || p.New > 0.985) no(who, `beat ${id}`, `${Math.round(p.New * 100)}% of the time the first time, which is too`, p.New < 0.55 ? 'hard' : 'easy'); if (p.Good !== undefined && p.Good < 0.66) no(who, `beat ${id} only`, `${Math.round(p.Good * 100)}% of the time, however careful they are`); };
  if (spare) for (const r of races) fair(`${r} and Sir Jasper`, tell(`  ${r}, and Sir Jasper`, () => [A.sheet(1, hero(r)), spare], ['New', 'Good'], Math.round(N * 0.7)));
  for (const n of [2, 3, 4]) fair(`${n} people`, tell(`  ${n} people`, () => group(n)));
  // Nothing that you can bring makes it harder
  const plain = tell('  2, with nothing special', () => group(2), ['Good'], N * 2).Good, helps = (label, more, give) => { const p = tell(label, () => group(2, more()), ['Good']).Good; if (p < plain - give) no(label.trim(), 'does worse against', id, Math.round(p * 100), Math.round(plain * 100)); };
  helps('  2, with sparks', () => ({ spark: any(Object.values(M.WAYS)) }), 0.12); helps('  2, who know the ward', () => ({ ward: true }), 0.12); helps('  2, warded already', () => ({ warded: true }), 0.09); helps('  2, with a squirrel each', () => ({ pal: 'Biscuit' }), 0.12); helps('  2, with lanterns', () => ({ lantern: true }), 0.12);
  helps('  2, who know every spell', () => ({ spells: SPELLS, cast: any(['pro', 'int', 'cha']), spark: any(Object.values(M.WAYS)) }), 0.1); for (const c of CALLINGS) helps(`  2, each a ${c}`, () => ({ calling: c }), 0.12);
  fair('4 people with everything', tell('  4, with a calling and spells', () => Array.from({ length: 4 }, (_, i) => A.sheet(i + 1, hero(any(races), { calling: any(CALLINGS), spells: SPELLS, cast: any(['pro', 'int', 'cha']) }))), ['New', 'Good']));
}

// ---------------------------------------------------------------- together, over slow lines
let split = 0, ghosts = 0, longest = 0, runs = 0, claims = 0;
function together(id, K, spare) {
  const n = 1 + Math.floor(Math.random() * 4), lag = any([200, 500, 900, 1500]), leaves = Math.random() < 0.35, slow = Math.random() < 0.25, men = [], wire = new Map(); runs++;
  const add = (i, at) => { const m = { i, at, gone: false, own: null, nap: 0 }; m.b = A.bout(K, { mine: A.sheet(1 + Math.floor(Math.random() * 999999), hero(any(races), { warded: Math.random() < 0.3, tokens: any([0, 0, 5, 15]), ward: Math.random() < 0.3, spark: any([null, ...Object.values(M.WAYS)]), ...kitted() })), spare, tell: (c) => { m.own = JSON.stringify(c); } }); m.own = JSON.stringify(m.b.claim()); m.ask = at; m.think = 0; men.push(m); };
  for (let i = 0; i < n; i++) add(i, Math.random() * 3000);
  const quitter = leaves && n > 1 ? any(men) : null, polite = Math.random() < 0.5, sleeper = slow && n > 1 ? any(men) : null, pocket = n > 1 && Math.random() < 0.3 ? any(men) : null, pocketAt = 9000 + Math.random() * 50000, back = pocketAt + 3000 + Math.random() * 60000, quitAt = 8000 + Math.random() * 60000;
  const tardy = n > 1 && Math.random() < 0.4 ? any(men) : null, tardyFor = 20000 + Math.random() * 12000, fickle = n > 1 && Math.random() < 0.15 ? any(men) : null; let wavered = 0; // somebody who's ready just as the others stop waiting for them, and somebody who changes their mind
  let t = 0, ended = 0; const END = 1800000;
  for (; t < END; t += 100) {
    for (const m of men) {
      if (t < m.at || m.gone) continue;
      if (m === quitter && t > quitAt && !polite) { m.gone = true; wire.delete(m.i); continue; }
      if (m === quitter && t > quitAt && polite && m.b.state() && !m.b.state().over && !m.b.left() && m.b.claim()[4] !== A.GONE) m.b.choose(A.GONE, t); // whether they'd chosen something already or not
      if (m === pocket && t > pocketAt && t < back) { wire.delete(m.i); continue; } // a phone in a pocket: nothing runs, and nobody hears from it
      if (!m.b.claim()[1] && t > m.at + 4000 + m.i * 300 + (m === tardy ? tardyFor : 0) && !(m === fickle && wavered && t < wavered)) m.b.ready(true, t);
      if (m === fickle && !wavered && m.b.claim()[1] && !m.b.state() && Math.random() < 0.05) { wavered = t + 4000 + Math.random() * 20000; m.b.ready(false, t); }
      const st = m.b.state(), me = st ? m.b.me() : -1;
      if (st && !st.over && !m.b.left() && m.b.claim()[4] === A.WAIT && K.given(st, me) === null) { m.think = m.think || t + 2500 + Math.random() * 6000 + (m === sleeper && Math.random() < 0.3 ? 70000 : 0); if (t >= m.think) { m.think = 0; m.b.choose(any([WAYS.New, WAYS.Any])(K, st, me), t); } }
      if (m.b.claim()[4] !== A.WAIT) m.think = 0;
      if (t >= m.ask) { m.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(m.i, m.own); m.b.hear([...wire].filter(([i]) => i !== m.i).map(([, c]) => T.clean(JSON.parse(c), K.game)).filter(Boolean), t); wire.set(m.i, m.own); }
      m.b.tick(t); claims = Math.max(claims, m.own.length);
      // Whoever it is that you're still waiting for, are they in another fight, and wide awake in it? After a while that's not waiting, it's being stuck
      const now = m.b.state(); if (now && !now.over && !m.b.left() && m.b.claim()[4] !== A.WAIT) {
        const slowOnes = now.men.map((q) => (q.who && !q.gone ? men.find((z) => z.b.claim()[0] === q.who) : null)).filter((o) => o && o !== m && !(o.b.claim()[2] === m.b.claim()[2] && (o.b.claim()[4] !== A.WAIT || o.b.claim()[3] !== m.b.claim()[3])));
        m.ghosts = slowOnes.length && slowOnes.every((o) => !o.gone && !(o === pocket && t > pocketAt && t < back + 3000) && o.b.claim()[2] !== m.b.claim()[2]) && !(m === pocket && t > pocketAt && t < back + 3000) ? (m.ghosts || 0) + 100 : 0; if (m.ghosts === 20000) ghosts++;
      }
    }
    const left = men.filter((m) => !m.gone), all = left.length && left.every((m) => m.b.full() || m.b.left() || (m.b.state() && m.b.state().over)) && !(pocket && t > pocketAt && t < back);
    ended = all ? ended || t : 0; if (ended && t > 12000 && t - ended > 6000) break; // long enough for all of them to hear how it ended
  }
  const done = men.filter((m) => !m.gone && m.b.state() && !m.b.left()), by = new Map(); longest = Math.max(longest, t);
  if (t >= END) no(id, 'never ended:', n, 'people, lag', lag, quitter ? 'one left' : '', sleeper ? 'one dithers' : '');
  for (const m of done) { const c = m.b.claim(), k = JSON.stringify([c[5], c[6], m.b.state().men.map((x) => [x.hero.health, x.hero.tokens, x.near]), m.b.state().foe.left, m.b.state().over]); if (by.has(c[2]) && by.get(c[2]) !== k) no('two people saw different fights:', id, n, lag, by.get(c[2]), k); by.set(c[2], k); }
  if (by.size > 1 && !tardy && !fickle) split++;
}

if (!isMainThread) {
  const { id, what } = workerData, K = make(id), spare = id === 'mixed' ? jas : null;
  if (what === 'rules') { numbers(); words(); rules(); } else if (what === 'hard') play(id, K, spare); else for (let i = 0; i < 130; i++) together(id, K, spare);
  parentPort.postMessage({ said, bad, split, ghosts, longest, runs, claims });
} else {
  const jobs = [{ id: 'mixed', what: 'rules' }, ...KINDS.map((id) => ({ id, what: 'hard' })), ...KINDS.map((id) => ({ id, what: 'together' }))];
  const all = await Promise.all(jobs.map((j) => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: j, argv: [String(N)] }); w.once('message', res); w.once('error', rej); })));
  for (const one of all) { said.push(...one.said); bad += one.bad; split += one.split; ghosts += one.ghosts; runs += one.runs; longest = Math.max(longest, one.longest); claims = Math.max(claims, one.claims); }
  console.log(said.join('\n'));
  console.log(`${runs} fights together, the longest ${Math.round(longest / 60000)} minutes, ${split} where people ended up in different ones, ${ghosts} where somebody waited for people who weren't coming, the longest claim ${claims} characters     (${N} fights a cell)`);
  if (ghosts) { console.log('somebody was left waiting for people who are in another fight'); bad++; }
  if (split > runs * 0.05) { console.log('too many people are split up'); bad++; }
  if (claims > 900) { console.log('a claim is too long to send'); bad++; }
  console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
  process.exit(bad ? 1 : 0);
}
