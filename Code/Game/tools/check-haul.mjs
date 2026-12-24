/**
 * Carry the piano a great many times:
 *
 *   node Code/Game/tools/check-haul.mjs [goes a cell]
 *
 * First, how much of it gets there: "Any" chooses anything, and "Best" covers the
 * most it can with the dice it has. Then, whether people agree: one to four of them,
 * with slow lines, some who walk off, and some whose phone goes to sleep. Everybody
 * has to see the same thing happen, and it has to end. Last, that the way there is
 * ground you can carry a piano over.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'step.js', 'haul.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_STEP: T, QT_HAUL: H, QT_WORLD: W } = box.window, N = Number(process.argv[2] || 2000), races = Object.keys(W.races), G = H.game(W.haul.stretches), any = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0; const no = (...a) => { bad++; if (bad < 20) console.log(...a); };
const hero = (race) => ({ dice: W.races[race].dice, health: 0, grace: false, trickster: W.races[race].abilities.includes('trickster'), armed: false, giggle: false }), spare = T.sheet(0, W.haul.spare);

const ways = {
  Any: () => 1 + Math.floor(Math.random() * 3),
  Best(st, i, taken) { // the best of what nobody is doing yet
    const { tasks } = W.haul.stretches[st.round], odds = (k) => st.men[i].dice[tasks[k - 1].stat] - tasks[k - 1].dc + (taken.includes(k) ? -9 : 0);
    return [1, 2, 3].sort((a, b) => odds(b) - odds(a))[0];
  },
};
function carry(party, way) {
  const st = G.begin(1 + Math.floor(Math.random() * 999998), party.flat());
  while (!st.over) { const acts = st.men.map((m, i) => (m.who ? 0 : G.stand(st, i))); st.men.forEach((m, i) => { if (m.who) acts[i] = way(st, i, acts); }); G.resolve(st, acts); }
  return st.keys;
}
console.log(''.padEnd(26) + Object.keys(ways).flatMap((w) => [`${w}: keys`.padStart(11), '45+'.padStart(6), '70+'.padStart(6)]).join('') + `     (${N} goes a cell)`);
const mean = {};
for (const n of [1, 2, 3, 4]) {
  const out = [`${n} ${n > 1 ? 'people' : 'person'}${n < H.WITH ? ', and Barrow' : ''}`.padEnd(26)];
  for (const [k, way] of Object.entries(ways)) {
    const got = Array.from({ length: N }, () => carry([...Array.from({ length: n }, (_, i) => T.sheet(i + 1, hero(any(races)))), ...(n < H.WITH ? [spare] : [])], way)), over = (x) => `${Math.round(100 * got.filter((g) => g >= x).length / N)}%`.padStart(6);
    (mean[k] = mean[k] || [])[n] = got.reduce((a, b) => a + b, 0) / N; out.push(mean[k][n].toFixed(0).padStart(11), over(45), over(70));
  }
  console.log(out.join(''));
}
const m = mean.Best;
if (m[1] < 40) no('one person on their own gets too little of it there:', m[1]);
if (m[2] < m[1] + 5) no('a second person does not help enough:', m[1], m[2]);
if (m[4] > 86) no('four people cannot lose any of it:', m[4]);

// Together, over slow lines.
function together() {
  const n = 1 + Math.floor(Math.random() * 4), lag = any([200, 500, 900, 1500]), men = [], wire = new Map();
  for (let i = 0; i < n; i++) { const q = { i, at: Math.random() * 3000, own: null, think: 0 }; q.ask = q.at; q.b = T.together({ game: G, mine: T.sheet(1 + Math.floor(Math.random() * 999999), hero(any(races))), spare, tell: (c) => { q.own = JSON.stringify(c); } }); q.own = JSON.stringify(q.b.claim()); men.push(q); }
  const quitter = n > 1 && Math.random() < 0.35 ? any(men) : null, pocket = n > 1 && Math.random() < 0.3 ? any(men) : null, quitAt = 8000 + Math.random() * 40000, pocketAt = 9000 + Math.random() * 30000, back = pocketAt + 3000 + Math.random() * 60000;
  let t = 0, ended = 0; const END = 900000;
  for (; t < END; t += 100) {
    for (const q of men) {
      if (t < q.at || q.gone) continue;
      if (q === quitter && t > quitAt) { q.gone = true; wire.delete(q.i); continue; }
      if (q === pocket && t > pocketAt && t < back) { wire.delete(q.i); continue; }
      if (!q.b.claim()[1] && t > q.at + 4000 + q.i * 300) q.b.ready(true, t);
      const st = q.b.state();
      if (st && !st.over && !q.b.left() && q.b.claim()[4] === T.WAIT) { q.think = q.think || t + 2500 + Math.random() * 6000; if (t >= q.think) { q.think = 0; q.b.choose(ways.Any(), t); } } else q.think = 0;
      if (t >= q.ask) { q.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(q.i, q.own); q.b.hear([...wire].filter(([i]) => i !== q.i).map(([, c]) => T.clean(JSON.parse(c), G)).filter(Boolean), t); wire.set(q.i, q.own); }
      q.b.tick(t);
    }
    const all = men.filter((q) => !q.gone).every((q) => q.b.full() || q.b.left() || (q.b.state() && q.b.state().over)) && !(pocket && t > pocketAt && t < back);
    ended = all ? ended || t : 0; if (ended && t > 12000 && t - ended > 6000) break; // long enough for all of them to hear how it ended
  }
  if (t >= END) no('it never got there:', n, 'people, lag', lag, quitter ? 'one left' : '', pocket ? 'one asleep' : '');
  const by = new Map();
  for (const q of men) { const st = q.b.state(); if (q.gone || !st || q.b.left()) continue; const key = q.b.claim()[2], saw = JSON.stringify([st.keys, q.b.rounds().map((r) => r.events)]); if (by.has(key) && by.get(key) !== saw) return 'split'; by.set(key, saw); }
  return n;
}
let split = 0; for (let i = 0; i < 240; i++) if (together() === 'split') split++;
if (split) no('people saw different things happen:', split, 'times in 240');
console.log(`240 goes together over slow lines: ${split} split`);

// The way there.
for (const w of W.haul.stretches) {
  const m2 = W.maps[w.map], solid = (x, y) => { const l = W.legend[[...(m2.rows[y] || '')][x]]; const now = l && (l.alt || []).find((a) => a.flag === 'pianoUp') || l; return !l || now.solid || W.npcs.some((q) => q.map === w.map && q.x === x && q.y === y && !['minnie', 'barrow'].includes(q.id)); };
  if (new Set(w.tasks.map((t) => t.stat)).size !== 3) no(w.name, 'has two things that take the same die');
  w.path.slice(1).forEach(([x, y], i) => { const [a, b] = w.path[i]; if (a !== x && b !== y) no(w.name, 'has a corner cut off'); for (let k = 0; k <= Math.abs(x - a) + Math.abs(y - b); k++) { const cx = a + Math.sign(x - a) * k, cy = b + Math.sign(y - b) * k; for (const p of [cx, cx + 1]) if (solid(p, cy)) no(`${w.name}: the piano goes through something at ${w.map} ${p},${cy}`); } });
}
console.log(`${bad ? 'FAILED: ' : ''}${bad} problems`); process.exit(bad ? 1 : 0);
