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
for (const f of ['rules.js', 'hand.js', 'world.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_HAND: HAND, QT_WORLD: W } = box.window, { STATS } = HAND, some = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0, fights = 0; const seen = {}, told = new Set(), no = (...a) => { const k = a.join(' '); if (told.has(k)) return; told.add(k); bad++; console.error('  ' + k); }, saw = (k) => { seen[k] = (seen[k] || 0) + 1; };

for (const k of ['tip', 'guard', 'block', 'tried', 'reach', 'lend', 'once', 'bet', 'breath', 'bold', 'came', 'wrong', 'even', 'caught']) if (!W.handful[k]) no('no words for', k);
for (const [id, def] of Object.entries(W.enemies)) {
  const H = def.hand; if (!H) continue;
  // the words
  for (const k of ['pro', 'int', 'cha']) if (!H.ways.some((w) => w.stat === k)) no(id, 'has no way at it with', k);
  for (const w of H.ways) for (const k of ['label', 'good', 'great', 'miss']) if (!w[k]) no(id, w.id, 'has no', k);
  for (const p of H.plans) { for (const k of ['name', 'tell', 'how', ...(p.lost ? [] : ['does', 'stat']), ...(p.here ? ['wide'] : []), ...(p.run ? ['short'] : [])]) if (!p[k]) no(id, p.id, 'has no', k); }
  // they've got to fit: what's on a card is a few words, and what's at the top is one line that goes away again
  for (const c of [...H.ways.map((w) => w.label), ...def.tricks.map((t) => t.card || t.label)]) if (c.length > 14) no(id, 'has too much on a card:', c);
  for (const t of [...H.ways.flatMap((w) => [w.good, w.great, w.miss]), ...H.plans.flatMap((p) => [p.tell, p.does, p.short, p.wide])]) if (t && t.length > 90) no(id, 'takes too long to say', t);
  if (H.fight <= HAND.CAP * HAND.BET.pays) no(id, 'can be seen off with one roll');
  if (!H.limp) no(id, 'has no limp'); if (!H.plans.some((p) => p.usual)) no(id, 'has nothing it can do twice running');
  for (const when of ['near', 'far']) if (!H.plans.some((p) => !p.when || p.when === when)) no(id, 'has nothing to do when you are', when);
  const G = HAND.game(def);
  for (let n = 0; n < 6000; n++) {
    const r = some(Object.values(W.races)), s = G.begin({ dice: { ...r.dice }, health: some([0, 0, 1, 2]), tokens: some([0, 0, 3]), weapon: some([0, 4, 6]), grace: r.abilities.includes('grace'), trickster: r.abilities.includes('trickster') }, some([0, 0, 2])); fights++;
    const guard = (at) => { const x = some(['', ...STATS]), was = s.hero.health, tired = { ...s.tired }, q = G.defend(s, at, x), c = G.reach(s, q), t = s.hero.tokens; if (!s.tired[at.answer]) no('defended with a die, and it is not tired'); if (x && x !== at.answer && !tired[x] && q.b.dice.length !== 2) no('a die was put in the way and did not count'); const g = G.settle(s, q, c && Math.random() < 0.5 ? c : 0); if (s.hero.health - was > HAND.CAP) no('one hit cost more than', HAND.CAP); if (s.hero.tokens > t) no('a hit on you gave you a token'); if (g.n < 0) no('a hit that heals'); };
    for (let k = 0; !G.over(s); k++) {
      if (k > 400) { no(id, 'went on for ever'); break; }
      const o = some(G.options(s)), extra = some(['', ...STATS]), bold = o.kind === 'way' && Math.random() < 0.2, before = JSON.parse(JSON.stringify(s)), a = G.act(s, o.id, extra, bold); saw(bold ? 'hubrisy' : o.kind);
      if (o.kind === 'breath') { if (STATS.some((q) => s.tired[q])) no('still tired after a breath'); if (s.shield !== before.shield || s.edge !== before.edge) no('a breath did something else'); } else if (o.kind === 'move') {
        if (s.pz < 0 || s.pz >= def.zones.length) no('walked off the end'); if (!a.clear) { guard(G.lunge(s)); saw('caught'); } if (!G.over(s)) continue;
      } else {
        if (!s.tired[o.stat]) no('rolled a die, and it is not tired'); if (before.tired[o.stat] && a.a.dice[0].die !== HAND.TIRED) no('a tired die rolled as more than a d4');
        const c = G.reach(s, a); if (bold && c) no('tokens on Hubrisy'); if (c > s.hero.tokens) no('offered more tokens than there are');
        const t = s.hero.tokens, g = G.settle(s, a, c && Math.random() < 0.5 ? c : 0);
        if (g.back) { saw('wrong'); if (STATS.some((q) => !s.tired[q])) no('lost a bet and kept some dice'); } if (bold && g.n && g.n % HAND.BET.pays) no('a bet that did not pay in full'); if (g.n > HAND.CAP * (bold ? HAND.BET.pays : 1)) no('one roll took', g.n); if (o.kind === 'trick' && g.ok !== g.n > 0) no('a trick that worked and took nothing off it, or the other way round'); if (!g.ok && s.hero.tokens !== t + 1) no('something failed without a token');
      }
      if (G.over(s)) break;
      const p = G.plan(s), far = !G.near(s), was = G.threat(s), t = G.turn(s); saw(t.k === 'at' ? p.id : t.k);
      if (t.k === 'at') { if (!G.near(s)) no('it hit you from another zone'); if (JSON.stringify(t.dice) !== JSON.stringify(was)) no('it did not do what it said'); if (p.here && far) no('a honk reached you'); guard(t); }
      if (!G.over(s)) G.next(s);
      if (s.hero.health < 0 || s.hero.health > 4 || s.hero.tokens < 0) no('a number that cannot be', JSON.stringify(s.hero));
    }
    const l = HAND.limp(def, s); if (l < 0 || l > H.fight / 2) no('a limp of', l);
  }
  for (const k of ['way', 'trick', 'breath', 'move', 'hubrisy', 'wrong', 'caught', 'off', 'lost', 'comes', 'wide', ...H.plans.filter((p) => !p.lost).map((p) => p.id)]) if (!seen[k]) no(id, 'never saw', k);
}
console.log(`${fights} fights, ${Object.keys(seen).length} sorts of thing seen, ${bad} problem${bad === 1 ? '' : 's'}`); process.exit(bad ? 1 : 0);
