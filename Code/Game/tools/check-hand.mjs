/**
 * Check the fight with a handful of dice (hand.js): play it badly, thousands of times, and see that the rules hold.
 *
 *   node Code/Game/tools/check-hand.mjs
 *
 * How often people win is tools/sim-hand.mjs. Exits non-zero if anything is wrong.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console }; vm.createContext(box);
for (const f of ['rules.js', 'hand.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_HAND: HAND, QT_WORLD: W } = box.window, { STATS } = HAND, some = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0, fights = 0, sorts = 0, seen; const told = new Set(), no = (...a) => { const k = a.join(' '); if (told.has(k)) return; told.add(k); bad++; console.error('  ' + k); }, saw = (k) => { seen[k] = (seen[k] || 0) + 1; };

for (const k of ['tip', 'guard', 'block', 'tried', 'reach', 'lend', 'once', 'bet', 'breath', 'bold', 'came', 'wrong', 'even', 'caught', 'nothing', 'stuck', 'wait', 'warded']) if (!W.handful[k]) no('no words for', k);
// what somebody might bring with them
const EXTRAS = [{ id: 'spark', stat: 'int', ...W.handful.extras.spark }, { id: 'ward', ...W.handful.extras.ward }, { id: 'pal', ...W.handful.extras.pal }], fits = (id, what) => { for (const x of what) if (x && x.length > 90) no(id, 'takes too long to say', x); };
fits('what you bring', EXTRAS.flatMap((x) => [x.good, x.great, x.miss, x.pass, x.fail, x.gain]));
// a habit is a rule in hand.js, a line that says what it is, and, if you can see it happen, a word that goes over somebody's head
const HABITS = { crowd: '', crew: 'gone', cracks: 'cracks', holds: 'holds', grows: 'grows', blows: 'blows', unseen: '', through: '', order: '', feeds: 'feeds', drop: 'drop' };
for (const [id, def] of Object.entries(W.enemies)) {
  const H = def.hand; if (!H) { no(id, 'can\'t be fought'); continue; } seen = {}; const own = Object.keys(HABITS).filter((k) => H[k]);
  if (own.length && !H.habit) no(id, 'has a habit that nobody mentions'); for (const k of own) if (HABITS[k] && !(H.pops && H.pops[HABITS[k]])) no(id, 'has no word for', k); for (const k of Object.keys(H.pops || {})) if (!own.some((q) => HABITS[q] === k) && !(k === 'shrinks' && H.grows)) no(id, 'has a word for something it never does:', k);
  if (H.through && H.ways.some((w) => w.at !== 'near')) no(id, 'lets things through, and has a way at it from another zone');
  if (H.order) for (const k of H.order) if (!H.plans.some((p) => p.id === k)) no(id, 'has a plan in its order that is not there:', k); if (def.slow && H.plans.some((p) => p.run)) no(id, 'is slow, and runs');
  // the words
  for (const k of ['pro', 'int', 'cha']) if (!H.ways.some((w) => w.stat === k)) no(id, 'has no way at it with', k);
  for (const w of H.ways) for (const k of ['label', 'good', 'great', 'miss']) if (!w[k]) no(id, w.id, 'has no', k);
  for (const p of H.plans) { for (const k of ['name', 'tell', 'how', ...(p.lost && def.trip ? [] : ['does']), ...(p.lost ? [] : ['stat']), ...(p.here ? ['wide'] : []), ...(p.run ? ['short'] : [])]) if (!p[k]) no(id, p.id, 'has no', k); }
  // they've got to fit: what's on a card is a few words, and what's at the top is one line that goes away again
  for (const c of [...H.ways.map((w) => w.label), ...def.tricks.map((t) => t.card || t.label)]) if (c.length > 14) no(id, 'has too much on a card:', c);
  for (const t of [...H.ways.flatMap((w) => [w.good, w.great, w.miss]), ...H.plans.flatMap((p) => [p.tell, p.does, p.short, p.wide, p.alone]), H.habit, H.limp]) if (t && t.length > 90) no(id, 'takes too long to say', t);
  if (H.fight <= HAND.CAP * HAND.BET.pays) no(id, 'can be seen off with one roll');
  if (!H.limp) no(id, 'has no limp'); if (!H.plans.some((p) => p.usual)) no(id, 'has nothing it can do twice running');
  for (const when of ['near', 'far']) if (!H.plans.some((p) => !p.when || p.when === when)) no(id, 'has nothing to do when you are', when);
  const bare = HAND.game(def), laden = HAND.game(def, EXTRAS);
  for (let n = 0; n < 6000; n++) {
    const G = n % 2 ? bare : laden; let stuck = false;
    const r = some(Object.values(W.races)), s = G.begin({ dice: { ...r.dice }, health: some([0, 0, 1, 2]), tokens: some([0, 0, 3]), weapon: some([0, 4, 6]), grace: r.abilities.includes('grace'), trickster: r.abilities.includes('trickster'), lantern: Math.random() < 0.3, warded: Math.random() < 0.2 }, some([0, 0, 2])), full = { ...def.dice }; fights++;
    const guard = (at) => { const x = some(['', ...STATS]), was = s.hero.health, tired = { ...s.tired }, q = G.defend(s, at, x), c = G.reach(s, q), t = s.hero.tokens; if (!s.tired[at.answer]) no('defended with a die, and it is not tired'); if (x && x !== at.answer && !tired[x] && q.b.dice.length !== 2) no('a die was put in the way and did not count'); const g = G.settle(s, q, c && Math.random() < 0.5 ? c : 0); g.news.forEach(saw); if (s.hero.health - was > HAND.CAP) no('one hit cost more than', HAND.CAP); if (s.hero.tokens > t) no('a hit on you gave you a token'); if (g.n < 0) no('a hit that heals'); return g; };
    for (let k = 0; !G.over(s); k++) {
      if (k > 400) { no(id, 'went on for ever'); break; }
      const list = G.options(s); if (!list.some((q) => q.kind !== 'move')) { no(id, 'left you with nothing to do'); break; } if (stuck && list.some((q) => q.kind === 'move')) no(id, 'let go of you too soon');
      const hit = list.find((q) => q.id === 'hit'); if (hit && !s.edge && s.hero.weapon && s.hero.health < 3 && G.lean(s, hit) !== (H.crowd && !s.clear ? -1 : 0)) no(id, 'crowds you when it should not, or does not when it should');
      const o = some(list), extra = some(['', ...STATS]), bold = o.kind === 'way' && Math.random() < 0.2, before = JSON.parse(JSON.stringify(s)), a = G.act(s, o.id, extra, bold); saw(bold ? 'hubrisy' : o.kind);
      if (o.kind === 'breath') { if (STATS.some((q) => s.tired[q])) no('still tired after a breath'); if (s.shield !== before.shield || s.edge !== before.edge) no('a breath did something else'); } else if (o.kind === 'move') {
        if (s.pz < 0 || s.pz >= def.zones.length) no('walked off the end'); if (!a.clear) { guard(G.lunge(s)); saw('caught'); } if (!G.over(s)) continue;
      } else {
        if (!s.tired[o.stat]) no('rolled a die, and it is not tired'); if (before.tired[o.stat] && a.a.dice[0].die !== HAND.TIRED) no('a tired die rolled as more than a d4');
        const c = G.reach(s, a); if (bold && c) no('tokens on Hubrisy'); if (c > s.hero.tokens) no('offered more tokens than there are');
        const t = s.hero.tokens, g = G.settle(s, a, c && Math.random() < 0.5 ? c : 0); g.news.forEach(saw);
        if (g.back) { saw('wrong'); if (STATS.some((q) => !s.tired[q])) no('lost a bet and kept some dice'); } if (bold && g.n && g.n % HAND.BET.pays) no('a bet that did not pay in full'); if (g.n > HAND.CAP * (bold ? HAND.BET.pays : 1)) no('one roll took', g.n); if (o.kind === 'trick' && g.ok !== g.n > 0) no('a trick that worked and took nothing off it, or the other way round'); if (!g.ok && s.hero.tokens !== t + 1) no('something failed without a token');
      }
      if (G.over(s)) break;
      const p = G.plan(s), far = !G.near(s), was = G.threat(s), t = G.turn(s), dice = { ...s.dice }; saw(t.k === 'at' ? p.id : t.k);
      if (t.k === 'at') { if (!G.near(s) && !p.reach) no(id, 'hit you from another zone'); if (def.slow && far && !p.reach) no(id, 'is slow, and got across and hit you'); if (JSON.stringify(t.dice) !== JSON.stringify(was)) no('it did not do what it said'); if (p.here && far) no('a honk reached you'); stuck = guard(t).news.includes('holds'); } else stuck = false; if (JSON.stringify(dice) !== JSON.stringify(s.dice)) no(id, 'changed its dice while it was having a go at you');
      if (!G.over(s)) for (const k of G.next(s)) saw(k); if (!G.over(s) && s.held && !stuck) no(id, 'kept hold of you for too long'); if (s.left > H.fight) no(id, 'has more left than it started with'); if (!H.grows && !H.cracks && !H.drop && JSON.stringify(s.dice) !== JSON.stringify(full)) no(id, 'has different dice now');
      if (s.hero.health < 0 || s.hero.health > 4 || s.hero.tokens < 0) no('a number that cannot be', JSON.stringify(s.hero));
    }
    const l = HAND.limp(def, s); if (l < 0 || l > H.fight / 2) no('a limp of', l);
  }
  for (const k of ['way', 'trick', 'breath', 'move', 'hubrisy', 'wrong', 'caught', 'off', ...(H.plans.some((p) => p.lost) ? ['lost'] : []), ...(H.plans.some((p) => p.here) ? ['wide'] : []), ...(H.plans.every((p) => p.reach || p.run || p.here || p.when === 'near') || (def.zones.length < 3 && !def.slow) ? [] : ['comes']), ...own.map((k) => HABITS[k]).filter(Boolean), ...H.plans.filter((p) => !p.lost).map((p) => p.id)]) if (!seen[k]) no(id, 'never saw', k);
  sorts = Math.max(sorts, Object.keys(seen).length);
}
// Every screen that openPanel puts up is given `done`, which is the only way to close it. Once something wrote over it, and Roll Till You Sum could never end.
for (const [i, line] of readFileSync(join(here, 'engine.js'), 'utf8').split('\n').entries()) if (/(?<!const |let |[.\w])done [-+]?= /.test(line)) no(`engine.js:${i + 1} writes over done, so that screen will never close`);
console.log(`${fights} fights, ${sorts} sorts of thing seen, ${bad} problem${bad === 1 ? '' : 's'}`); process.exit(bad ? 1 : 0);
