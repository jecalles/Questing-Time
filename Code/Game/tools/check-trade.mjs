/**
 * Swap things a great many times, over slow lines, with people who change their
 * minds, walk off, or put their phone away:
 *
 *   node Code/Game/tools/check-trade.mjs [trades]
 *
 * Nothing may ever be lost. If neither of them leaves, either both hand their things
 * over or neither does, and each gets exactly what was offered when they said yes.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const box = { window: {} };
vm.runInNewContext(readFileSync(new URL('../trade.js', import.meta.url), 'utf8'), box);
const { QT_TRADE: T } = box.window, N = Number(process.argv[2] || 6000), any = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0; const no = (...a) => { bad++; if (bad < 20) console.log(...a); };

const good = [5, 7, 1, 0, 0, 20, ['stick']];
if (!T.clean(good)) no('refuses an honest claim');
for (const c of [null, 'x', [], [5, 5, 1, 0, 0, 0, []], [0, 7, 1, 0, 0, 0, []], [5, 7, 0, 0, 0, 0, []], [5, 7, 1, 0, 5, 0, []], [5, 7, 1, 0, 0, -1, []], [5, 7, 1, 0, 0, 1.5, []], [5, 7, 1, 0, 0, 0, 'stick'], [5, 7, 1, 0, 0, 0, ['a b']], [5, 7, 1, 0, 0, 0, Array(9).fill('stick')], [5, 7, 1, 0, 0, 0, [], 1]]) if (T.clean(c)) no('takes', JSON.stringify(c));

const THINGS = ['stick', 'map', 'lantern', 'cow', 'goose', 'hay'], tally = {};
function swap() {
  const lag = any([200, 500, 900, 1500]), wire = new Map(), log = [];
  const men = [0, 1].map((i) => { const m = { i, tag: i + 5, bag: Object.fromEntries(THINGS.map((k) => [k, 2])), copper: 500, on: true, news: [], own: null, ask: Math.random() * lag }; return m; });
  const start = (m, t) => { m.b = T.trade({ tag: m.tag, them: 11 - m.tag, t, tell: (c) => { m.own = JSON.stringify(c); }, on: (what) => { m.news.push(what); log.push([t, m.i, what]); const g = m.b.gave(), r = m.b.got(); if (what === 'got') { m.copper += r.copper; for (const k of r.things) m.bag[k] += 1; m.swapped = [JSON.stringify(g), JSON.stringify(r)]; } if (what === 'done') { m.copper -= g.copper; for (const k of g.things) m.bag[k] -= 1; m.given = true; } } }); };
  const last = Math.random() < 0.3 ? men.map((m) => [m.tag, 11 - m.tag, 1 + Math.floor(Math.random() * 1e9), 1 + Math.floor(Math.random() * 1e9), any([T.SHAKE, T.DONE, T.OFF]), 5, ['cow']]) : null; // what each was still saying about the trade before this one
  if (last) wire.set(1, JSON.stringify(last[1]));
  start(men[0], 0); const answer = 1000 + Math.random() * 5000;
  const quitter = Math.random() < 0.3 ? any(men) : null, pocket = !quitter && Math.random() < 0.25 ? any(men) : null, offAt = 4000 + Math.random() * 30000, back = offAt + Math.random() * 40000;
  let t = 0; const END = 200000;
  for (; t < END; t += 50) {
    if (!men[1].b && t > answer) start(men[1], t);
    for (const m of men) {
      if (!m.b || (m === quitter && t > offAt)) { if (m === quitter && t > offAt) wire.delete(m.i); continue; }
      if (m === pocket && t > offAt && t < back) { wire.delete(m.i); continue; }
      if (t > 90000) m.b.off(t); // enough is enough
      if (Math.random() < 0.012 && !m.b.over()) { const r = Math.random(); if (r < 0.35) m.b.offer(any([0, 5, 40]), THINGS.filter(() => Math.random() < 0.3)); else if (r < 0.9) m.b.yes(); else if (r < 0.95) m.b.wait(); else if (r < 0.96) m.b.off(t); }
      if (t >= m.ask) { m.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(m.i, m.own); m.b.hear([...wire].filter(([i]) => i !== m.i).map(([, c]) => T.clean(JSON.parse(c))), t); wire.set(m.i, m.own); }
      m.b.tick(t);
    }
    if (t > 60000 && men.every((m) => (m.b && m.b.over()) || (m === quitter && t > offAt))) break;
  }
  const [a, b] = men, what = `${lag} ms${quitter ? ', one leaves' : ''}${pocket ? ', one is away for a while' : ''}`;
  if (t >= END && !(quitter && !a.b.over())) no('it never ended:', what, a.news.join(), b.news.join());
  for (const m of men) { if (['got', 'done', 'kept'].some((w) => m.news.filter((k) => k === w).length > 1) || (m.given && !m.swapped)) no('it happened twice:', what); if (m.swapped && Object.values(m.bag).some((n) => n < 1)) no('something went missing:', what, JSON.stringify(m.bag)); }
  if (a.swapped && b.swapped && (a.swapped[0] !== b.swapped[1] || a.swapped[1] !== b.swapped[0])) no('they swapped different things:', what, a.swapped, b.swapped);
  if ((a.given && !b.swapped) || (b.given && !a.swapped)) no('somebody let go of something that never arrived:', what);
  const both = !!a.given && !!b.given, one = !both && (a.swapped || b.swapped);
  if (one && !quitter && !pocket) no('only one of them handed anything over, and nobody left:', what, a.news.join(), b.news.join());
  const total = (k) => a.bag[k] + b.bag[k]; if (THINGS.some((k) => total(k) < 4) || a.copper + b.copper < 1000) no('there is less than there was:', what);
  if (!one && (THINGS.some((k) => total(k) !== 4) || a.copper + b.copper !== 1000)) no('there is more or less than there was:', what);
  const k = both ? 'both' : one ? 'only one' : 'neither'; tally[k] = (tally[k] || 0) + 1;
}
for (let i = 0; i < N; i++) swap();

// Somebody who asks, and is told no; and somebody who asks a player who never answers.
for (const [answer, want] of [[(c) => T.refuse(c), 'no'], [() => null, 'silent']]) {
  let said = null, end = '', at = 0; const b = T.trade({ tag: 5, them: 6, tell: (c) => { said = c; }, on: (w) => { end = end || w; } }); b.tick(0);
  if (!T.asks(T.clean(said), 6) || T.asks(T.clean(said), 7)) no('asking one person is not asking that person');
  for (; at < 60000 && !end; at += 500) b.hear([T.clean(answer(said))].filter(Boolean), at);
  if (end !== want) no(`it should have ended with ${want}, and it was ${end || 'nothing'}`);
}
console.log(`${N} trades: ${Object.entries(tally).map(([k, n]) => `${k} handed their things over ${n} times`).join(', ')}`);
if ((tally.both || 0) < N * 0.3) no('hardly any of them came to anything');
if ((tally['only one'] || 0) > N * 0.03) no('too many of them were only half done');
// How many packets it takes to get all twelve cards: alone, with Minnow taking three spares for one; and with a friend as well, each giving the other whatever they can spare.
const CARDS = 12, SETS = 3000, mid = (a) => a.sort((x, y) => x - y)[a.length >> 1], buy = (m) => { m.has[T.packet(m.seed, CARDS)] += 1; m.n += 1; }, full = (m) => m.has.every(Boolean), man = () => ({ seed: 1 + Math.floor(Math.random() * 1e9), has: Array(CARDS).fill(0), n: 0 });
const spare = (m) => m.has.reduce((n, k) => n + Math.max(0, k - 1), 0), drop = (m) => { m.has[m.has.indexOf(Math.max(...m.has))] -= 1; };
const minnow = (m) => { while (spare(m) >= 3 && !full(m)) { drop(m); drop(m); drop(m); m.has[m.has.indexOf(0)] += 1; } };
const took = { luck: [], minnow: [], friend: [] };
for (let i = 0; i < SETS; i++) {
  const a = man(); while (!full(a)) buy(a); took.luck.push(a.n);
  const b = man(); while (!full(b)) { buy(b); minnow(b); } took.minnow.push(b.n);
  const c = man(), e = man(); while (!full(c) || !full(e)) { buy(c); buy(e); for (const [x, y] of [[c, e], [e, c]]) x.has.forEach((k, j) => { if (k > 1 && !y.has[j]) { x.has[j] -= 1; y.has[j] += 1; } }); minnow(c); minnow(e); } took.friend.push(c.n);
}
console.log(`all twelve cards, usually: ${mid(took.luck)} packets by luck alone, ${mid(took.minnow)} with Minnow, ${mid(took.friend)} each with Minnow and a friend`);
if (mid(took.minnow) > 25 || mid(took.friend) >= mid(took.minnow)) no('the cards are too hard to collect, or a friend is no help');
console.log(`${bad ? 'FAILED: ' : ''}${bad} problems`); process.exit(bad ? 1 : 0);
