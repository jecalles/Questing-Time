/**
 * Draw the greater rune a great many times, two people at a time:
 *
 *   node Code/Game/tools/check-greater.mjs [goes a cell]
 *
 * First, how often it works, for people who draw badly and well. Then, whether the
 * two agree about it, over slow lines, with some who walk off, and some whose phone
 * goes to sleep.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'step.js', 'rune.js', 'greater.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_STEP: T, QT_GREATER: G, QT_RUNE: P, QT_WORLD: W } = box.window, N = Number(process.argv[2] || 3000), races = Object.keys(W.races), any = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0; const no = (...a) => { bad++; if (bad < 20) console.log(...a); };
const hero = (race) => ({ dice: W.races[race].dice, health: 0, grace: false, trickster: false, armed: false, giggle: false }), spare = T.sheet(0, W.greater.spare), best = (m) => any(G.WAYS.filter((s) => m.dice[s] === Math.max(...G.WAYS.map((k) => m.dice[k]))));

for (let b = 0; b < 4; b++) for (const s of G.WAYS) { const a = G.act(b, s), r = G.read(a); if (!(a > 0 && a < T.GONE) || r.bonus !== b || r.stat !== s) no('an act does not come back as it went:', b, s); }
for (const a of [0, T.GONE, T.WAIT, -1]) if (G.read(a)) no(a, 'is read as a drawing');
for (let k = 0; k < G.STROKES.length; k++) for (const side of [0, 1]) if (!P.RUNES[G.half(k, side)]) no('there is no shape for', G.half(k, side));
if (W.greater.strokes.length !== G.STROKES.length) no('world.js has words for a different number of strokes');

function draw(party, bonus) { const st = G.game.begin(1 + Math.floor(Math.random() * 999998), party.flat()); while (!st.over) G.game.resolve(st, st.men.map((m, i) => (m.who ? G.act(bonus(), best(m)) : G.game.stand(st, i)))); return G.works(st.held); }
const hands = { 'a scribble': () => 0, 'wobbly': () => 1, 'neat': () => 2, 'with the flick': () => 3 };
console.log(''.padEnd(24) + Object.keys(hands).map((k) => k.padStart(15)).join('') + `     (${N} goes a cell)`);
const got = {};
for (const [who, party] of [['one, and Penny', () => [T.sheet(1, hero(any(races))), spare]], ['two', () => [T.sheet(1, hero(any(races))), T.sheet(2, hero(any(races)))]]]) {
  got[who] = Object.values(hands).map((bonus) => { let n = 0; for (let i = 0; i < N; i++) if (draw(party(), bonus)) n++; return n / N; });
  console.log(who.padEnd(24) + got[who].map((p) => `${Math.round(p * 100)}%`.padStart(15)).join(''));
}
for (const [who, p] of Object.entries(got)) { if (p[3] < 0.85) no(who, 'can draw it perfectly, and it still does not work'); if (p[0] > 0.7) no(who, 'can scribble, and it works anyway'); if (p[1] < 0.35) no(who, 'have too little chance with a wobbly line'); }

function together() {
  const n = 1 + Math.floor(Math.random() * 3), lag = any([200, 500, 900, 1500]), men = [], wire = new Map();
  for (let i = 0; i < n; i++) { const q = { i, at: Math.random() * 3000, own: null, think: 0 }; q.ask = q.at; q.b = T.together({ game: G.game, mine: T.sheet(1 + Math.floor(Math.random() * 999999), hero(any(races))), spare, tell: (c) => { q.own = JSON.stringify(c); } }); q.own = JSON.stringify(q.b.claim()); men.push(q); }
  const quitter = n > 1 && Math.random() < 0.3 ? any(men) : null, pocket = n > 1 && Math.random() < 0.3 ? any(men) : null, quitAt = 8000 + Math.random() * 40000, pocketAt = 9000 + Math.random() * 20000, back = pocketAt + 3000 + Math.random() * 60000;
  let t = 0, ended = 0; const END = 600000;
  for (; t < END; t += 100) {
    for (const q of men) {
      if (t < q.at || q.gone) continue;
      if (q === quitter && t > quitAt) { q.gone = true; wire.delete(q.i); continue; }
      if (q === pocket && t > pocketAt && t < back) { wire.delete(q.i); continue; }
      if (!q.b.claim()[1] && t > q.at + 4000 + q.i * 300) q.b.ready(true, t);
      const st = q.b.state();
      if (st && !st.over && !q.b.left() && q.b.claim()[4] === T.WAIT) { q.think = q.think || t + 5000 + Math.random() * 20000; if (t >= q.think) { q.think = 0; q.b.choose(G.act(Math.floor(Math.random() * 4), any(G.WAYS)), t); } } else q.think = 0;
      if (t >= q.ask) { q.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(q.i, q.own); q.b.hear([...wire].filter(([i]) => i !== q.i).map(([, c]) => T.clean(JSON.parse(c), G.game)).filter(Boolean), t); wire.set(q.i, q.own); }
      q.b.tick(t);
    }
    const all = men.filter((q) => !q.gone).every((q) => q.b.full() || q.b.left() || (q.b.state() && q.b.state().over)) && !(pocket && t > pocketAt && t < back);
    ended = all ? ended || t : 0; if (ended && t > 12000 && t - ended > 6000) break; // long enough for all of them to hear how it ended
  }
  if (t >= END) no('it never ended:', n, 'people, lag', lag);
  const by = new Map();
  for (const q of men) { const st = q.b.state(); if (q.gone || !st || q.b.left()) continue; const key = q.b.claim()[2], saw = JSON.stringify([st.held, q.b.rounds().map((r) => r.events)]); if (by.has(key) && by.get(key) !== saw) return 'split'; by.set(key, saw); }
  return n;
}
let split = 0; for (let i = 0; i < 240; i++) if (together() === 'split') split++;
if (split) no('the two of them saw different things happen:', split, 'times in 240');
console.log(`240 goes together over slow lines: ${split} split`);
console.log(`${bad ? 'FAILED: ' : ''}${bad} problems`); process.exit(bad ? 1 : 0);
