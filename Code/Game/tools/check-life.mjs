/*
 * Check life.js: run every map for half an hour of game time, with a player
 * wandering about, and see that people behave.
 * Run it from anywhere: node tools/check-life.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (calm) => {
  const box = { window: { matchMedia: () => ({ matches: calm }) }, console };
  for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js', 'life.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
  return box.window;
};
const DIRS = [[0, 1], [1, 0], [-1, 0], [0, -1]];
const problems = new Set();
let steps = 0, turns = 0, people = 0, movers = 0;

for (const calm of [false, true]) {
  const { QT_WORLD: W, QT_LIFE: life } = load(calm);
  for (const [id, map] of Object.entries(W.maps)) {
    const w = Math.max(...map.rows.map((r) => r.length)), h = map.rows.length;
    const cells = map.rows.map((r) => [...r.padEnd(w, ' ')].map((ch) => W.legend[ch] || W.legend[' '])), m = { ...map, id, w, h, cells };
    const npcs = W.npcs.filter((n) => n.map === id).map((n) => ({ def: n, x: n.x, y: n.y, dir: n.dir || 0 }));
    // the fullest it gets: whoever comes in for the evening as well
    for (const n of W.npcs) { const k = W.nights.people[n.id]; if (k && k.map === id) npcs.push({ def: { ...n, x: k.x, y: k.y, dir: k.dir }, x: k.x, y: k.y, dir: k.dir || 0 }); }
    const open = (x, y) => y >= 0 && y < h && x >= 0 && x < w && !cells[y][x].solid;
    const plain = (x, y) => open(x, y) && !cells[y][x].use && !(m.warps && m.warps[`${x},${y}`]);
    const at = (x, y) => npcs.some((n) => n.x === x && n.y === y);
    const start = Object.keys(m.warps || {})[0], [sx, sy] = start ? start.split(',').map(Number) : [1, 1];
    // everywhere you can get to from the way in, with people standing where they are
    const reach = () => {
      const seen = new Set([`${sx},${sy}`]), todo = [[sx, sy]];
      while (todo.length) { const [x, y] = todo.pop(); for (const [i, j] of DIRS) { const k = `${x + i},${y + j}`; if (!seen.has(k) && open(x + i, y + j) && !at(x + i, y + j)) { seen.add(k); todo.push([x + i, y + j]); } } }
      return seen;
    };
    // what matters is that every person, warp and usable thing can still be walked up to
    const goals = [...Object.keys(m.warps || {}).map((k) => k.split(',').map(Number))];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cells[y][x].use) goals.push([x, y]);
    const got = (seen, [x, y]) => seen.has(`${x},${y}`) || DIRS.some(([i, j]) => seen.has(`${x + i},${y + j}`));
    const first = reach(), wanted = goals.filter((g) => got(first, g));
    const player = { x: sx, y: sy };
    const free = (x, y) => plain(x, y) && !at(x, y) && !(player.x === x && player.y === y);
    const moved = new Set(), dt = 1 / 30;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (calm ? 3000 : 54000); i++) {
      if (i % 9 === 0 && rnd() < 0.5) { const [a, b] = DIRS[Math.floor(rnd() * 4)]; if (open(player.x + a, player.y + b) && !at(player.x + a, player.y + b)) { player.x += a; player.y += b; } }
      const was = npcs.map((n) => [n.x, n.y, n.dir]);
      const paused = i % 400 > 300; // somebody is talking, a quarter of the time
      life.tick(m, npcs, i * dt * 1000, dt, { free, player, paused });
      npcs.forEach((n, k) => {
        const who = `${id}: ${n.def.id}`, [x, y, d] = was[k], hop = Math.abs(n.x - x) + Math.abs(n.y - y);
        if (hop) { steps++; moved.add(n); if (hop > 1) problems.add(`${who} jumped`); if (!plain(n.x, n.y)) problems.add(`${who} stood somewhere they should not`); if (n.x === player.x && n.y === player.y) problems.add(`${who} walked into the player`); if (npcs.some((o) => o !== n && o.x === n.x && o.y === n.y)) problems.add(`${who} walked into somebody`); }
        if (n.dir !== d) turns++;
        if (paused && (hop || n.dir !== d)) problems.add(`${who} moved while somebody was talking`);
        if (i % 400 > 316 && (n.px !== n.x * 16 || n.py !== n.y * 16 || n.f)) problems.add(`${who} was left half way through a step`);
        if (calm && (hop || n.dir !== d)) problems.add(`${who} moved under reduced motion`);
        if (n.def.still && (hop || n.dir !== d)) problems.add(`${who} is meant to stay still`);
        if (!Number.isInteger(n.x) || !Number.isInteger(n.y)) problems.add(`${who} is between cells`);
        if (Math.abs(n.x - n.def.x) + Math.abs(n.y - n.def.y) > 2) problems.add(`${who} went too far from home`);
        if (Math.abs(n.px - n.x * 16) + Math.abs(n.py - n.y * 16) > 16.001) problems.add(`${who} is drawn away from where they are`);
        if (hop) { const seen = reach(); for (const g of wanted) if (!got(seen, g)) problems.add(`${who} blocks the way to ${g}`); }
      });
    }
    if (!calm) { people += npcs.length; movers += moved.size; }
  }
}
for (const p of problems) console.log('  ' + p);
console.log(`${people} people, ${movers} of them walk, ${steps} steps and ${turns} turns in half an hour a map, ${problems.size} problems`);
process.exit(problems.size ? 1 : 0);
