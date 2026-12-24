/**
 * Is it easy to get about? Every way out of a map has to be easy to see, and
 * nothing small may stand in front of it or make you go a long way round.
 *
 *   node Code/Game/tools/check-paths.mjs            # from the vault's folder
 *   node Code/Game/tools/check-paths.mjs square     # and say what is on the best ways across one map
 *
 * A "small thing" is anything solid that stands on ground you could walk on:
 * a lamp, a barrel, a sign, a bush, a person. A tile marked `big` is a building,
 * a tent or a heap of rubble, and counts as a wall. Exits non-zero if anything is wrong.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const W = box.window.QT_WORLD, L = W.legend, show = process.argv.slice(2);
let bad = 0, walks = 0, ways = 0;
const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };

const LANE = 5;   // how many steps in from a way out have to be clear, right across it
const TURN = 2;   // a turn is as much trouble as this many steps
const MORE = 4;   // how much further than straight there is still easy: about two sidesteps
const DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]];
const ground = new Set(Object.values(L).filter((l) => !l.solid).map((l) => l.g));
// Rows of these are meant to be in the way, like a wall. So is the Well, which is in the middle of its own square.
const WALLS = /fence|hedge|counter|^tree$|^bush$|stalagmite|^well$|feasttable/;

for (const [id, m] of Object.entries(W.maps)) {
  const rows = m.rows.map((r) => [...r]), h = rows.length, w = rows[0].length, warps = m.warps || {}, at = (x, y) => L[(rows[y] || [])[x]];
  const people = new Map();
  for (const n of W.npcs) { if (n.map === id) people.set(`${n.x},${n.y}`, n.id); const k = W.nights.people[n.id]; if (k && k.map === id) people.set(`${k.x},${k.y}`, `${n.id} (at night)`); }
  const small = (x, y) => { const c = at(x, y); return people.get(`${x},${y}`) || (c && c.solid && !c.big && !(c.alt || []).some((a) => !a.solid) && ground.has(c.g) ? c.o || 'part of something' : null); };
  const wall = (x, y) => { const c = at(x, y); if (!c) return true; if (!c.solid || (c.alt || []).some((a) => !a.solid)) return false; return c.big || !ground.has(c.g) || c.over || WALLS.test(c.o || '') || (!c.o && WALLS.test((at(x - 1, y) || {}).o || '')); };

  const outs = []; // cells side by side that go to the same place are one way out
  for (const [k, wp] of Object.entries(warps)) {
    const [x, y] = k.split(',').map(Number), o = outs.find((q) => q.to === wp.to && q.cells.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1));
    if (o) o.cells.push([x, y]); else outs.push({ to: wp.to, cells: [[x, y]] });
  }
  ways += outs.length;
  for (const o of outs) {
    const [x0, y0] = o.cells[0], [i, j] = y0 === 0 ? [0, 1] : x0 === 0 ? [1, 0] : x0 === w - 1 ? [-1, 0] : y0 === h - 1 ? [0, -1] : [0, 1], along = !i;
    // Can you see it? What is on each side of it has to be a wall, or a different ground.
    const beside = o.cells.flatMap(([x, y]) => (along ? [[x - 1, y], [x + 1, y]] : [[x, y - 1], [x, y + 1]])).filter(([x, y]) => at(x, y) && !o.cells.some(([a, b]) => a === x && b === y));
    if (beside.some(([x, y]) => !at(x, y).solid && at(x, y).g === at(x0, y0).g)) no(id, 'nothing shows that there is a way out to', o.to, 'at', `${x0},${y0}`);
    // Is it clear in front?
    if (m.outdoor) for (const [x, y] of o.cells) for (let n = 1; n <= LANE; n++) { const a = x + i * n, b = y + j * n; if (wall(a, b) && !small(a, b)) break; if (small(a, b)) { if (WALLS.test(small(a, b))) break; no(id, small(a, b), 'is in front of the way out to', o.to, 'at', `${a},${b}`); } }
  }

  // The cheapest walk from one way out to another.
  const walk = (from, to, shut) => {
    const ends = new Set(to.map(String)), cost = new Map(), back = new Map(), q = [[]];
    for (const [x, y] of from) for (let d = 0; d < 4; d++) { cost.set(`${x},${y},${d}`, 0); q[0].push([x, y, d]); }
    for (let c = 0; c < q.length; c++) for (const [x, y, d] of q[c] || []) {
      const k = `${x},${y},${d}`; if (cost.get(k) !== c) continue;
      if (ends.has(`${x},${y}`)) { const path = []; for (let p = k; p; p = back.get(p)) path.push(p.split(',').slice(0, 2).map(Number)); return { c, path }; }
      DIRS.forEach(([a, b], e) => {
        const nx = x + a, ny = y + b, s = `${nx},${ny}`, nc = c + 1 + (e === d ? 0 : TURN), nk = `${s},${e}`;
        if (shut(nx, ny) || (warps[s] && !ends.has(s)) || nc >= (cost.has(nk) ? cost.get(nk) : Infinity)) return;
        cost.set(nk, nc); back.set(nk, k); (q[nc] = q[nc] || []).push([nx, ny, e]);
      });
    }
    return null;
  };
  for (let a = 0; a < outs.length; a++) for (let b = a + 1; b < outs.length; b++) {
    walks++;
    const clear = walk(outs[a].cells, outs[b].cells, wall), real = walk(outs[a].cells, outs[b].cells, (x, y) => wall(x, y) || !!small(x, y));
    const over = clear ? [...new Set(clear.path.map(([x, y]) => small(x, y) && `${small(x, y)} at ${x},${y}`).filter(Boolean))] : [];
    if (clear && (!real || real.c - clear.c > MORE)) no(id, `${outs[a].to} to ${outs[b].to}:`, real ? `${real.c - clear.c} further round` : 'no way at all round', over.join(', '));
    else if (show.includes(id)) console.log(`  ${outs[a].to} to ${outs[b].to}: ${clear ? `${real.c} (${clear.c} if there was nothing there${over.length ? ': ' + over.join(', ') : ''})` : 'shut'}`);
  }
}
console.log(`${ways} ways out, ${walks} walks between them, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
