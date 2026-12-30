/**
 * Play a handful-of-dice fight many times, and say who wins and what they did.
 *
 *   node Code/Game/tools/sim-hand.mjs [enemy] [fights] [weapon die, or 0] [one race, or all] [calling] [what they've brought: spark,ward,fetch,notice,mend,turn,pal]
 *
 * A calling gives them its dice, and what it can do in a fight. IDLE=1 leaves out what it can do, to see what that's worth.
 *
 * "Mash" always rolls the biggest dice in its hand, and catches its breath when they've gone. "Careful" tries out everything it
 * could do in its head a few hundred times, and picks what goes best. "New" is somebody who's never fought one, and picks a card because
 * it's got a big number on it. Real people are somewhere between those two, and it's their fight that ought to be about five rounds (Ash).
 * There ought to be a good gap between them, and not much of one between the races. "Bold" bets on Hubrisy whenever its two biggest dice are
 * ready: it shouldn't be better than Mash, or much worse. "Quick" is how many were won in two rounds or fewer, and nobody ought to win in one roll.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console }; vm.createContext(box);
for (const f of ['rules.js', 'hand.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_HAND: HAND, QT_WORLD: W } = box.window, { STATS } = HAND;
const [id = 'goose', fights = '60', weapon = '4', only = 'all', calling = 'none', bring = ''] = process.argv.slice(2), def = W.enemies[id];
const twist = JSON.parse(process.env.TWIST || '{}'); if (twist.fight) def.hand.fight = twist.fight; for (const p of def.hand.plans) Object.assign(p, twist[p.id]); // to try other numbers: TWIST='{"fight":8,"honk":{"plus":10}}'
Object.assign(HAND.BET, twist.bet); let G; const X = W.handful.extras, best = (dice) => ['int', 'pro', 'cha'].reduce((b, k) => (dice[k] > dice[b] ? k : b)), top = (W.callings[calling] || {}).top;
/** What they've got with them. A spell goes on their best way of doing magic, or their calling's. */
const laden = (dice) => HAND.game(def, [...bring.split(',').filter(Boolean).map((k) => ({ id: k, ...X[k], ...(X[k].spell || k === 'spark' ? { stat: (W.callings[calling] || {}).way ? top : best(dice) } : {}) })), ...(calling === 'druid' && !process.env.IDLE ? [{ id: 'ask', ...X.ask }] : [])]);
const copy = (s) => ({ ...s, hero: { ...s.hero }, tired: { ...s.tired }, used: { ...s.used }, dice: { ...s.dice } });
const ready = (s, not) => STATS.filter((k) => k !== not && !s.tired[k]);
const biggest = (s, list) => list.reduce((b, k) => (!b || s.hero.dice[k] > s.hero.dice[b] ? k : b), '');
const tokens = (s, r) => { const c = G.reach(s, r); return c && c <= 4 ? c : 0; };

/** It's their go: they defend, by `how`, and the round ends. */
function foe(s, how) {
  const t = G.turn(s);
  if (t.k === 'at') { const r = G.defend(s, t, ...how(s, t)); G.settle(s, r, tokens(s, r)); }
  if (!G.over(s)) G.next(s);
}
function go(s, id2, extra, how, bold) { // one thing. True if that was your turn
  const r = G.act(s, id2, extra, bold); if (r.bold && !quiet) { bets++; if (r.margin > 0) wins++; }
  if (r.k === 'move') { if (!r.clear) { const at = G.lunge(s), q = G.defend(s, at, ...how(s, at)); G.settle(s, q, tokens(s, q)); } return false; }
  if (r.free) return false;
  if (r.k !== 'breath') G.settle(s, r, tokens(s, r));
  return true;
}
const guardBig = (s, at) => [biggest(s, ready(s, at.answer))];
const mean2 = (list) => list.reduce((t, k) => t + (k + 1) / 2, 0);
/** With whatever their calling can do as well: a bruiser stands there if it's more than they could stop, and a wizard answers with Intelligence if it's the bigger die. */
const guardWise = (s, at) => { const x = wise(s, at); if (G.canStand(s) && mean2(at.dice.map((k) => k.die)) > G.size(s, at.answer) / 2 + 5) return ['', 'stand']; return at.apart && s.hero.dice.int > G.size(s, at.answer) && !s.tired.int ? [wise(s, { ...at, answer: 'int' }), 'apart'] : [x]; };
const wise = (s, at) => { const mean = at.dice.reduce((t, k) => t + (k.die + 1) / 2, 0); if (G.size(s, at.answer) >= mean * 2) return ''; const list = ready(s, at.answer).filter((k) => s.hero.dice[k] >= 6).sort((a, b) => s.hero.dice[a] - s.hero.dice[b]); return list.find((k) => (s.hero.dice[k] + G.size(s, at.answer) + 2) / 2 >= mean) || list.pop() || ''; };
const bold = (s) => { const [id2, x] = mash(s); return id2 === 'breath' ? [id2, ''] : [id2, x, !!x && s.hero.health < 3]; };
function mash(s) { const o = G.options(s), ways = o.filter((k) => k.kind === 'way').sort((a, b) => G.size(s, b.stat) - G.size(s, a.stat)); if (!ways.length) return [o.some((k) => k.id === 'close') ? 'close' : 'breath', '']; if (s.tired[ways[0].stat]) return ['breath', '']; return [ways[0].id, biggest(s, ready(s, ways[0].stat))]; }
/** Somebody who hasn't fought it before: one of their three biggest dice, whatever it's for, with another half the time, until there's nothing left. */
function fresh(s) {
  const up = G.options(s).filter((k) => (k.kind === 'way' || k.kind === 'trick') && !s.tired[k.stat]).sort((a, b) => G.size(s, b.stat) - G.size(s, a.stat)); if (!up.length || STATS.filter((k) => !s.tired[k]).length < 2) return ['breath', ''];
  if (!up.some((k) => k.kind === 'way') && Math.random() < 0.7 && G.options(s).some((k) => k.id === 'close')) return ['close', '']; // nothing on the cards is any good from here
  const c = up[Math.floor(Math.random() * Math.min(3, up.length))]; return [c.id, Math.random() < 0.5 ? biggest(s, ready(s, c.stat)) : ''];
}
/** Quick and sensible: for playing a fight out in its head. */
function sense(s) {
  const o = G.options(s), w = o.filter((k) => k.kind === 'way').map((k) => [k, (G.size(s, k.stat) - G.resist(s, k.stat)) / 2]).sort((a, b) => b[1] - a[1])[0];
  if (!w) return [o.some((k) => k.id === 'close') ? 'close' : o.some((k) => k.id === 'breath') ? 'breath' : o[0].id, ''];
  if (s.tired[w[0].stat] && o.some((k) => k.id === 'breath') && !G.open(s)) return ['breath', ''];
  const keep = G.threat(s).length ? G.answer(s, G.plan(s).stat) : '', spare = ready(s, w[0].stat).filter((k) => k !== keep);
  return [w[0].id, biggest(s, spare)];
}
function play(s, pick, how) { for (let n = 0; !G.over(s) && n < 60; n++) { for (let g = 0; g < 4; g++) { const [a, x, bold] = pick(s); if (go(s, a, x, how, bold) || G.over(s)) break; } if (!G.over(s)) foe(s, how); } return G.over(s) === 'win' ? 1 : 0; }
function careful(s) {
  const all = []; for (const o of G.options(s)) { all.push([o.id, '']); if (o.kind === 'way' || o.kind === 'trick') for (const k of ready(s, o.stat)) all.push([o.id, k]); if (o.kind === 'way' && !twist.meek) for (const k of ['', ...ready(s, o.stat)]) all.push([o.id, k, true]); }
  const tried = (list, n) => list.map((c) => { let w = c[3] ? c[3].w : 0, m = c[3] ? c[3].m : 0; for (let i = 0; i < n; i++) { const t = copy(s); const done = go(t, c[0], c[1], guardWise, c[2]); if (!G.over(t)) { if (done) foe(t, guardWise); if (!G.over(t)) w += play(t, sense, guardWise); else w += G.over(t) === 'win' ? 1 : 0; } else w += G.over(t) === 'win' ? 1 : 0; m++; } return [c[0], c[1], c[2], { w, m }]; }).sort((a, b) => b[3].w / b[3].m - a[3].w / a[3].m);
  return tried(tried(tried(all, 40).slice(0, 8), 120).slice(0, 3), 300)[0];
}
let bets = 0, wins = 0, quiet = true; const bet = {}, N = Number(fights), out = { mash: {}, new: {}, bold: {}, careful: {} }, len = { mash: 0, new: 0, bold: 0 }, fast = { mash: 0, new: 0, bold: 0, careful: 0 }, did = {}; let raced = 0; let turns = 0, played = 0, after = 0, breaths = 0, was = '', last = 0;
for (const [race, r] of Object.entries(W.races)) {
  if (only !== 'all' && only !== race) continue;
  const hero = () => ({ calling: process.env.IDLE ? '' : calling, dice: W.diceFor(race, calling), health: Number(process.env.HURT || 0), tokens: 0, weapon: Number(weapon), grace: r.abilities.includes('grace'), trickster: r.abilities.includes('trickster') });
  G = laden(hero().dice); let w; for (const [who, pick, how] of [['mash', mash, guardBig], ['new', fresh, guardWise], ['bold', bold, guardBig]]) { w = 0; for (let i = 0; i < 4000; i++) { const s = G.begin(hero()), won = play(s, pick, how); w += won; len[who] += s.turn + 1; fast[who] += won && s.turn < 2 ? 1 : 0; } out[who][race] = Math.round(w / 40); } raced++;
  w = 0; for (let i = 0; i < N; i++) { const s = G.begin(hero()); was = ''; const won = play(s, (t) => { quiet = true; const c = careful(t); quiet = false; const k = c[2] ? 'HUBRISY' : c[0].startsWith('trick') ? 'try' : c[0].split(':')[0]; if (c[2]) bet[G.over(t) ? 0 : t.hero.health] = (bet[t.hero.health] || 0) + 1; did[k] = (did[k] || 0) + 1; if (k === 'breath') { breaths++; if (was && was !== 'breath' && last !== 'breath') after++; } last = was; was = k; return c; }, guardWise); w += won; fast.careful += won && s.turn < 2 ? 1 : 0; turns += s.turn + 1; played++; } out.careful[race] = Math.round((100 * w) / Math.max(1, N));
}
const sum = Object.values(did).reduce((a, b) => a + b, 0), avg = (o) => Math.round(Object.values(o).reduce((a, b) => a + b, 0) / Object.keys(o).length);
console.log(`${def.name}, ${G.fight} to wear down, a d${weapon} in hand`);
for (const k of Object.keys(out)) console.log(`  ${k.padEnd(8)} wins ${avg(out[k])}% in ${(k === 'careful' ? turns / Math.max(1, played) : len[k] / raced / 4000).toFixed(1)} rounds, quick ${Math.round((100 * fast[k]) / (k === 'careful' ? Math.max(1, played) : raced * 4000))}%  ${JSON.stringify(out[k])}`);
console.log(`  Careful did: ${Object.entries(did).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round((100 * n) / sum)}%`).join(', ')}${Object.keys(bet).length ? `. Bet the farm at Health ${JSON.stringify(bet)}, and ${wins} of ${bets} came off` : ''}`);
