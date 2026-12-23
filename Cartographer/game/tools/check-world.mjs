/**
 * Check world.js: can every map be walked, and does every citation exist?
 *
 *   node game/tools/check-world.mjs      # from Cartographer/
 *
 * Exits non-zero if anything is wrong.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const vault = join(here, '..', '..');
const text = readFileSync(join(here, 'world.js'), 'utf8');
const box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
vm.runInNewContext(text, box, { filename: 'world.js' });
const W = box.window.QT_WORLD;

let bad = 0;
const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const AROUND = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const xy = (k) => k.split(',').map(Number);
const warps = Object.values(W.maps).flatMap((m) => Object.values(m.warps || {}));

for (const [id, m] of Object.entries(W.maps)) {
  const h = m.rows.length, w = m.rows[0].length;
  const at = (x, y) => W.legend[(m.rows[y] || '')[x]];
  const solid = (x, y) => { const c = at(x, y); return !c || c.solid; };
  const people = W.npcs.filter((n) => n.map === id);

  m.rows.forEach((r, y) => {
    if (r.length !== w) no(id, 'row', y, 'is the wrong length');
    [...r].forEach((ch, x) => {
      const c = W.legend[ch];
      if (!c) return no(id, `unknown tile "${ch}" at`, x, y);
      if (c.use === 'sign' && !(m.signs || {})[`${x},${y}`]) no(id, 'sign with no text at', x, y);
      if (c.use && c.use !== 'sign' && !W.uses[c.use]) no(id, 'nothing in uses for', c.use);
    });
  });
  for (const k of Object.keys(m.signs || {})) if ((at(...xy(k)) || {}).use !== 'sign') no(id, 'sign text with no sign at', k);
  for (const [k, wp] of Object.entries(m.warps || {})) {
    const to = W.maps[wp.to];
    if (solid(...xy(k))) no(id, 'exit on a solid tile at', k);
    if (!to || !W.legend[to.rows[wp.y][wp.x]] || W.legend[to.rows[wp.y][wp.x]].solid) no(id, 'exit at', k, 'lands somewhere solid');
    else if ((to.warps || {})[`${wp.x},${wp.y}`]) no(id, 'exit at', k, 'lands on another exit');
  }
  for (const n of people) if (solid(n.x, n.y)) no(id, n.id, 'stands on something solid');

  // Walk the map from every way in.
  const todo = warps.filter((wp) => wp.to === id).map((wp) => [wp.x, wp.y]);
  if (id === W.start.map) todo.push([W.start.x, W.start.y]);
  const seen = new Set(todo.map(String)), taken = new Set(people.map((n) => `${n.x},${n.y}`));
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [a, b] of AROUND) {
      const k = `${x + a},${y + b}`;
      if (seen.has(k) || taken.has(k) || y + b < 0 || y + b >= h || x + a < 0 || x + a >= w || solid(x + a, y + b)) continue;
      seen.add(k); todo.push([x + a, y + b]);
    }
  }
  const beside = (x, y) => AROUND.some(([a, b]) => seen.has(`${x + a},${y + b}`)
    || ((at(x + a, y + b) || {}).counter && seen.has(`${x + 2 * a},${y + 2 * b}`)));
  for (const k of Object.keys(m.warps || {})) if (!seen.has(k)) no(id, 'exit cannot be reached at', k);
  for (const n of people) if (!beside(n.x, n.y)) no(id, n.id, 'cannot be spoken to');
  const uses = {};
  m.rows.forEach((r, y) => [...r].forEach((ch, x) => { const u = (W.legend[ch] || {}).use; if (u) uses[u] = uses[u] || beside(x, y); }));
  for (const [u, ok] of Object.entries(uses)) if (!ok) no(id, u, 'cannot be reached');
}

// The map in your pack: every place is on the atlas, every mark is a place, every way in works.
const { QT_CHART: chart, QT_SCORE: score } = box.window;
for (const sheet of ['shire', 'city']) chart.open(sheet);
for (const [id, p] of Object.entries(W.places)) {
  const at = chart.where(p);
  if (!at) { no('place', id, `is not in atlas.js as "${p.at}"`); continue; }
  const [x, y] = chart.toSheet(p.sheet, at), s = chart.size(p.sheet);
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) no('place', id, 'is off the edge of its sheet');
  if (!p.src && !p.made) no('place', id, 'says neither src nor made');
  if (p.go) {
    const m = W.maps[p.go.map], c = m && W.legend[(m.rows[p.go.y] || '')[p.go.x]];
    if (!c || c.solid) no('place', id, 'arrives somewhere solid');
    else if ((m.warps || {})[`${p.go.x},${p.go.y}`]) no('place', id, 'arrives on an exit');
    else if (!m.place.includes(id)) no('place', id, 'arrives on a map that is not marked as it');
    if (W.npcs.some((n) => n.map === p.go.map && n.x === p.go.x && n.y === p.go.y)) no('place', id, 'arrives on top of somebody');
  }
}
for (const [id, m] of Object.entries(W.maps)) {
  for (const k of m.place || ['(none)']) if (!W.places[k]) no(id, 'is marked as a place that does not exist:', k);
  if (!score.tunes[m.music]) no(id, 'has no tune called', m.music);
  if (!score.places[m.amb]) no(id, 'has no background called', m.amb);
}
for (const k of text.matchAll(/mark: \[([^\]]*)\]/g)) for (const id of k[1].match(/\w+/g) || []) if (!W.places[id]) no('a mark names no place:', id);

const cited = new Set([...text.matchAll(/src: '((?:[^'\\]|\\.)*)'/g)].map((k) => k[1].replace(/\\'/g, "'").split('#')[0]));
for (const f of cited) if (!existsSync(join(vault, f))) no('cited but not in the vault:', f);

console.log(`${Object.keys(W.maps).length} maps, ${W.npcs.length} people, ${cited.size} vault pages cited, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
