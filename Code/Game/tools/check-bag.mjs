/*
 * Check bag.js: play the bean bag with one to six people who hear from each
 * other late, start at the same moment, take the same place, and walk off in
 * the middle. Run it from anywhere: node tools/check-bag.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { clean as serviceClean } from '../api/here.mjs';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: { matchMedia: () => ({ matches: false }) }, console };
for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js', 'bag.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_WORLD: W, QT_BAG: B } = box.window, problems = new Set(), no = (...k) => problems.add(k.join(' '));

function dice(a) { return () => { a = (a + 0x6D2B79F5) | 0; let k = Math.imul(a ^ (a >>> 15), 1 | a); k = (k + Math.imul(k ^ (k >>> 7), 61 | k)) ^ k; return ((k ^ (k >>> 14)) >>> 0) / 4294967296; }; }
const bell = (roll) => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll());

// ---- the place
for (const [id, at] of Object.entries(B.PLACES)) {
  const m = W.maps[id], spots = [...at.seats, ...at.hosts.map((k) => k.at)], [x0, y0] = at.middle;
  for (const [x, y] of spots) { const c = W.legend[m.rows[y][x]]; if (!c || c.solid || c.use || (m.warps || {})[`${x},${y}`]) no('nobody can stand on', id, 'at', x, y); }
  for (const [x, y] of spots) if ([1, 2].some((k) => (W.legend[m.rows[y + k][x]] || {}).solid)) no('something hides whoever stands on', id, 'at', x, y);
  for (let y = y0 - 2; y <= y0 + 2; y++) for (let x = x0 - 3; x <= x0 + 3; x++) { const c = W.legend[m.rows[y][x]], corner = Math.abs(x - x0) === 3 && Math.abs(y - y0) === 2; if (!corner && (!c || c.solid)) no('there is something in the middle of the ring on', id, 'at', x, y); }
  if (new Set(spots.map(String)).size !== spots.length) no('two people stand in one place on', id);
  for (const k of at.hosts) if (!W.npcs.some((n) => n.id === k.id && n.map === id)) no(k.id, 'is not on', id);
  for (const n of W.npcs) if (n.map === id && !at.hosts.some((k) => k.id === n.id) && at.seats.some(([x, y]) => Math.abs(x - n.x) + Math.abs(y - n.y) <= 2)) no(n.id, 'is in the way');
  if (!W.uses[at.use]) no('nobody can join in on', id);
  const r = B.ring({ at: id, seat: 0, nonce: 1 }); r.kick(1000); const p = r.where(1000); // the bag starts with the first of the two
  if (!p || String([p.x, p.y]) !== String(at.hosts[0].at)) no('the bag on', id, 'starts somewhere else');
}

// ---- what goes down the line
const good = [2, 123456, 7, 40, 1, 2];
if (String(serviceClean({ m: 'quad', r: 'human', g: good }).g) !== String(good)) no('the service spoils a claim');
if ('g' in serviceClean({ m: 'quad', r: 'human', g: [1, 2] }) || 'g' in serviceClean({ m: 'quad', r: 'human', g: 0 })) no('the service passes on something that is not a claim');
for (const bad of [null, 'x', [], [6, 0, 1, 0, 0, 0], [0, 0, 1, 0, 7, 0], [0, 0, 1, 0, 0, 4], [0, 0, 1.5, 0, 0, 0], [0, -1, 1, 0, 0, 0], [0, 0, 1, 999, 0, 0], [0, 0, 1, '2', 0, 0], [0, 0, 1, NaN, 0, 0]]) if (B.clean(bad)) no('takes', JSON.stringify(bad), 'for a claim');

/** A game. Each player: { join, leave, sd, seat, nonce, starts }: sd is how far off their foot usually is, in ms. */
function play(players, { seed, end, lag }) {
  const roll = dice(seed), wires = [], said = new Map(), out = { best: 0, overs: [], lost: 0, still: 0, runs: 0 };
  const ps = players.map((k, i) => ({ ...k, i, ring: null, posted: -1e9, asked: -1e9, wants: false, aim: null, moved: 0, last: '' }));
  for (let t = 0; t < end; t += 16) {
    for (const p of ps) {
      if (!p.ring && !p.gone && t >= p.join) {
        const now = [...said.values()].map((k) => k.g);
        p.ring = B.ring({ seat: p.seat ?? Math.max(0, B.seatFor(now)), nonce: p.nonce ?? Math.floor(roll() * 1e6), die: 6, tell: () => { p.wants = true; },
          on: (what, who) => { if (what === 'over') out.overs.push([p.i, p.ring ? p.ring.state().cur[2] : 0, who]); if (what === 'lost') out.lost++; if (what === 'full') p.leave = t; } });
        p.wants = true;
      }
      if (!p.ring) continue;
      if (t >= p.leave) { p.ring = null; p.gone = true; wires.push({ at: t + 30 + roll() * lag, f: () => said.delete(p.i) }); continue; }
      // one post does both: it says where you are, and brings back where everybody else is
      if (t - p.posted >= (p.wants ? 450 : 450 + roll() * 60) && !p.waiting) {
        p.posted = t; p.wants = false; p.waiting = true; const g = [...p.ring.state().mine], there = t + 20 + roll() * lag / 2;
        wires.push({ at: there, f: () => { if (p.gone) { p.waiting = false; return; } said.set(p.i, { g }); const back = [...said].filter(([j]) => j !== p.i).map(([, k]) => k.g); wires.push({ at: there + 20 + roll() * lag / 2, f: () => { p.waiting = false; if (p.ring) p.ring.hear(back, now); } }); } });
      }
      p.ring.tick(t);
      const due = p.ring.due();
      if (due) { if (!p.aim || p.aim.at !== due.at) p.aim = { at: due.at, press: due.at + bell(roll) * p.sd }; if (p.aim.press !== null && t >= p.aim.press) { p.ring.kick(t); p.aim.press = null; } }
      if (p.mash && t % 96 === 0) p.ring.kick(t);
      if (!p.ring.live() && p.starts !== false && t >= (p.first ?? p.join) && roll() < (p.keen ? 1 : 0.01)) p.ring.kick(t);
      const c = p.ring.state().cur, sum = String(c);
      if (sum !== p.last) { p.last = sum; p.moved = t; } if (c) { out.best = Math.max(out.best, c[3]); out.runs = Math.max(out.runs, c[2]); }
      if (p.ring.live()) out.still = Math.max(out.still, t - p.moved);
    }
    now = t; for (let i = wires.length - 1; i >= 0; i--) if (wires[i].at <= t) wires.splice(i, 1)[0].f();
  }
  out.seats = ps.filter((p) => p.ring).map((p) => p.ring.state().seat); out.states = ps.filter((p) => p.ring).map((p) => String(p.ring.state().cur)); out.live = ps.some((p) => p.ring && p.ring.live());
  return out;
}
let now = 0;
const NEVER = 1e9, one = (k) => ({ join: 0, leave: NEVER, sd: 40, ...k });

// ---- alone: a steady foot gets past the record, an unsteady one does not, and hammering the key gets you nowhere
const alone = (k, n) => Array.from({ length: n }, (_, i) => play([one(k)], { seed: i + 1, end: 60000, lag: 200 }).best).sort((a, b) => a - b), mid = (a) => a[a.length >> 1];
const steady = mid(alone({ sd: 35 }, 40)), fair = mid(alone({ sd: 75 }, 40)), poor = mid(alone({ sd: 150 }, 40)), mash = alone({ sd: 0, mash: true, starts: false }, 20).pop();
if (steady <= B.RECORD) no('somebody with a steady foot only gets to', steady);
if (poor > B.RECORD) no('somebody with no aim gets to', poor);
if (mash > 8) no('hammering the key gets you to', mash);

// ---- together
let games = 0, longest = 0;
const see = (name, o) => {
  games++; longest = Math.max(longest, o.still);
  if (o.still > 14000) no(name, 'got stuck for', o.still, 'ms');
  if (new Set(o.seats).size !== o.seats.length) no(name, 'two people ended up in one place');
  if (!o.runs) no(name, 'never started');
};
for (let s = 1; s <= 40; s++) for (const lag of [60, 400, 1500]) {
  const n = 2 + (s % 5);
  const o = play(Array.from({ length: n }, () => one({ sd: 60 })), { seed: s, end: 50000, lag }); see(`${n} people, lag ${lag}, game ${s}:`, o);
  // everybody who saw a run end agrees about how it went, unless it went on again after they thought it was over
  const ends = {}; for (const [, run, c] of o.overs) (ends[run] ??= new Set()).add(c);
  if (Object.values(ends).some((k) => k.size > 1)) o.split = true;
  // the same place, the same moment
  see(`one place, lag ${lag}, game ${s}:`, play([one({ seat: 0, keen: true }), one({ seat: 0, keen: true }), one({ seat: 1, keen: true, join: 40 })], { seed: s, end: 40000, lag }));
  // somebody goes, with or without the bag, and somebody else turns up
  see(`people leaving, lag ${lag}, game ${s}:`, play([one({}), one({ leave: 5000 + s * 317 }), one({ leave: 9000 + s * 211 }), one({ join: 12000, starts: false })], { seed: s, end: 50000, lag }));
}
// with nobody missing, everybody sees the same bag, and it gets past the record
for (const lag of [60, 400, 1500]) for (let s = 1; s <= 10; s++) {
  const o = play([one({ sd: 5 }), one({ sd: 5, starts: false }), one({ sd: 5, starts: false })], { seed: s, end: 150000, lag });
  if (o.lost || o.overs.length) no(`three perfect people, lag ${lag}: the bag came down anyway`);
  if (o.best <= B.RECORD) no(`three perfect people, lag ${lag}, only got to`, o.best);
}
// a seventh is turned away
if (play(Array.from({ length: 7 }, (_, i) => one({ join: i * 1500 })), { seed: 3, end: 30000, lag: 200 }).seats.length > 6) no('seven people are in a ring for six');

for (const p of problems) console.log('PROBLEM', p);
console.log(`Best run in a minute, middle of 40: a steady foot ${steady}, a fair one ${fair}, a poor one ${poor}; hammering the key, at most ${mash}`);
console.log(`${games} games together, the longest wait for the bag ${(longest / 1000).toFixed(1)} s, ${problems.size} problem${problems.size === 1 ? '' : 's'}`);
process.exit(problems.size ? 1 : 0);
