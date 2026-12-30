/**
 * Play the Feast Week table a great many times:
 *
 *   node Code/Game/tools/check-table.mjs
 *
 * First, how high plates get before they are sent or fall, for people who send as soon as they can
 * and people who push it. Then, whether people agree: one to six of them, over slow
 * lines, with some who walk off, some who sit down late, some who do nothing, and some whose phone
 * goes to sleep. Everybody has to see the same plate, and it has to keep moving.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'table.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_TABLE: T, QT_RULES: R, QT_WORLD: W } = box.window, any = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0; const no = (...a) => { bad++; if (bad < 20) console.log(...a); };
const races = Object.keys(W.races), dieOf = (race, s) => W.races[race].dice[s];
/** Somebody's turn. They send the plate at `goal`, and choose what they are likeliest to manage, or the biggest thing if they are bold. */
function choose(state, race, goal, bold) {
  const h = T.high(state.heap); if (h >= goal) return T.SENT;
  const a = T.offers(state.n).map((k) => { const die = dieOf(race, T.FOODS[k][1]), dc = T.dcOf(state.heap, k); let p = 0; for (let i = 0; i < 60; i++) p += R.roll(die, 0, dc).total >= dc; return [p / 60 + (bold ? T.FOODS[k][0] * 0.1 : 0), k, die, dc]; }).sort((x, y) => y[0] - x[0])[0];
  return R.roll(a[2], 0, a[3]).total >= a[3] ? a[1] : T.FELL;
}
for (const goal of [T.READY, 15, 20, 25, 30]) {
  let sent = 0, turns = 0; const N = 3000;
  for (let i = 0; i < N; i++) { let s = [0, 0, 0, 0, 0, 0, 0, []]; const race = any(races); for (;;) { const what = choose({ n: s[0], heap: s[7] }, race, goal); s = T.after(s, 0, what, 0); s[0] += Math.floor(Math.random() * 50); turns++; if (what === T.SENT) { sent++; break; } if (what === T.FELL) break; } }
  const p = sent / N; console.log(`sent at ${goal}: ${Math.round(p * 100)}% of plates get there, in ${(turns / N).toFixed(1)} turns`);
  if (goal === T.READY && (p < 0.6 || p > 0.97)) no('that is too', p < 0.6 ? 'hard' : 'easy');
  if (goal === 20 && (p < 0.08 || p > 0.75)) no('a very high plate is too', p < 0.08 ? 'hard' : 'easy');
}
for (const f of T.FOODS.slice(1)) if (!R.STAT[f[1]]) no('a food asks for a die there is not');
if (W.feast) T.FOODS.forEach((f, k) => { if (f && !W.feast.foods[k]) no('world.js does not say what food', k, 'is'); });
const cells = [...T.SEATS, ...T.FOLK].map(String); if (new Set(cells).size !== cells.length) no('two people sit in the same place');
const ok = [2, 77, 0, 5, 1, 0, 4, 2, 1, 0, [1, 4, 1]];
if (!T.clean(ok)) no('an honest claim is refused');
for (const c of [null, [], [9, ...ok.slice(1)], [...ok.slice(0, 10), 'x'], [...ok.slice(0, 10), [0]], [...ok.slice(0, 10), Array(41).fill(1)], [...ok.slice(0, 6), 30, ...ok.slice(7)], [...ok.slice(0, 3), 1.5, ...ok.slice(4)]]) if (T.clean(c)) no('a claim that is not one is let in:', JSON.stringify(c));

// A phone that slept for ten minutes, and wakes up to somebody who does nothing, waits no longer for them than anybody else would.
{
  const b = T.table({ seat: 0, nonce: 1 }), other = [1, 2, 0, 5, 1, 0, 1, 0, 1, 0, [1, 1]]; b.hear([other], 1000); b.tick(1100);
  b.hear([[1, 2, 0, 9, 1, 0, 1, 0, 1, 0, [1, 1, 1]]], 600000); let t = 600000; while (b.turn() === 1 && t < 1200000) b.tick(t += 500);
  if (t - 600000 > 45000) no('somebody who had been asleep waited', Math.round((t - 600000) / 1000), 's to pass the plate on');
}
let stuck = 0, longest = 0, lost = 0;
function together() {
  const n = 1 + Math.floor(Math.random() * 7), lag = any([200, 500, 900, 1500]), men = [], wire = new Map();
  for (let i = 0; i < n; i++) {
    const m = { i, at: Math.random() < 0.6 ? Math.random() * 2000 : Math.random() * 60000, race: any(races), goal: any([10, 14, 20]), left: Math.random() < 0.25 ? 20000 + Math.random() * 80000 : 1e9, lazy: Math.random() < 0.12, nap: Math.random() < 0.15 ? 15000 + Math.random() * 60000 : 1e9, think: 0, ask: 0, full: false };
    m.wake = m.nap + 5000 + Math.random() * 40000; men.push(m);
  }
  let turned = 0, last = 0, now = 0;
  for (let t = 0; t < 180000; t += 100) {
    for (const m of men) {
      if (t < m.at || m.full) continue;
      if (t > m.left) { wire.delete(m.i); m.b = null; m.full = true; continue; }
      if (t > m.nap && t < m.wake) { wire.delete(m.i); continue; }
      const claims = [...wire].filter(([i]) => i !== m.i).map(([, c]) => JSON.parse(c));
      if (!m.b) { const seat = T.seatFor(claims); if (seat < 0) { m.full = true; continue; } m.b = T.table({ seat, nonce: Math.floor(Math.random() * 1e6), on: (k) => { if (k === 'full') m.full = true; } }); }
      if (t >= m.ask) { m.ask = t + lag * (0.6 + Math.random() * 0.8); m.b.hear(claims, t); if (m.full) { wire.delete(m.i); continue; } wire.set(m.i, JSON.stringify(m.b.claim())); }
      if (m.b.turn() === m.b.seat() && !m.lazy) { m.think = m.think || t + 1500 + Math.random() * 5000; if (t > m.think) { m.think = 0; m.b.act(choose(m.b.state(), m.race, m.goal), t); wire.set(m.i, JSON.stringify(m.b.claim())); } } else m.think = 0;
      m.b.tick(t);
      if (Math.random() < 0.002) m.b.raise(t);
    }
    const up = men.filter((m) => m.b && !m.full && !(t > m.nap && t < m.wake)), top = Math.max(0, ...up.map((m) => m.b.state().n));
    if (top !== now || !up.length || up.every((m) => m.lazy)) { if (top < now && up.length) lost++; now = top; last = t; }
    longest = Math.max(longest, t - last); if (t - last > 90000) { stuck++; no('the plate stopped:', n, 'people, lag', lag, up.length, 'there,', up.filter((m) => m.lazy).length, 'doing nothing'); break; }
  }
  // Then everybody stops, and the news goes round.
  const up = men.filter((m) => m.b && !m.full);
  for (let k = 0; k < 4; k++) for (const m of up) m.b.hear(up.filter((q) => q !== m).map((q) => q.b.claim()), 180000 + k);
  if (new Set(up.map((m) => JSON.stringify(m.b.claim().slice(3)))).size > 1) no('people see different plates:', up.map((m) => JSON.stringify(m.b.claim())).join(' '));
  if (new Set(up.map((m) => m.b.seat())).size !== up.length) no('two people are on one chair');
  if (new Set(up.map((m) => m.b.turn())).size > 1) no('people disagree about whose turn it is');
  return up.length;
}
const N = 300; for (let i = 0; i < N; i++) together();
console.log(`${N} tables, the longest wait for the plate ${Math.round(longest / 1000)} s, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
