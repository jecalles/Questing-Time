/**
 * Build atlas.js: the Cartographer's map, redrawn small enough to play on.
 *
 *   npm run ir                                  # from Code/Cartographer/, writes out/ir.json
 *   node Code/Game/tools/build-atlas.mjs [ir.json]
 *
 * The Cartographer works in metres, to the building. The game wants two
 * pictures in its own pixels, so this paints them: Squishnestashire at 150 metres a
 * pixel and the City at 10, one letter per pixel, run-length packed. It also
 * lifts the position of every named place, and whether the vault or the
 * Cartographer named it.
 *
 * Anything the Cartographer marks `secret` is left out.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(process.argv[2] || join(game, '..', 'Cartographer', 'out', 'ir.json'));
if (!existsSync(from)) {
  console.error(`No map data at ${from}\nRun \`npm run ir\` in Code/Cartographer/ first, or pass the path to an ir.json.`);
  process.exit(1);
}
const F = JSON.parse(readFileSync(from, 'utf8')).features.filter((f) => !f.secret);

/** A picture of `box` (metres) at `m` metres a pixel, painted a letter at a time. */
function sheet(box, m, paper) {
  const [x0, y0, x1, y1] = box, w = Math.round((x1 - x0) / m), h = Math.round((y1 - y0) / m);
  const px = Array.from({ length: h }, () => Array(w).fill(paper));
  const at = ([x, y]) => [(x - x0) / m, (y - y0) / m];
  const put = (x, y, ch, only) => { if (y >= 0 && y < h && x >= 0 && x < w && (!only || only.includes(px[y][x]))) px[y][x] = typeof ch === 'function' ? ch(px[y][x]) : ch; };
  return {
    fill(f, ch, only) {
      const P = f.points.map(at), ys = P.map((p) => p[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(h - 1, Math.ceil(Math.max(...ys))); y++) {
        const c = y + 0.5, hits = [];
        P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] <= c) !== (b[1] <= c)) hits.push(a[0] + ((c - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
        hits.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hits.length; i += 2) for (let x = Math.max(0, Math.ceil(hits[i] - 0.5)); x < Math.min(w, hits[i + 1] - 0.5); x++) put(x, y, ch, only);
      }
      return this;
    },
    line(points, ch, only) {
      const P = points.map(at);
      for (let i = 0; i + 1 < P.length; i++) {
        const [a, b] = [P[i], P[i + 1]], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
        for (let k = 0; k <= n; k++) put(Math.floor(a[0] + ((b[0] - a[0]) * k) / n), Math.floor(a[1] + ((b[1] - a[1]) * k) / n), ch, only);
      }
      return this;
    },
    /** Letters for what lies inside a closed ring of `wall` pixels, and outside it. */
    ring(wall, inside, outside) {
      const seen = px.map((r) => r.map((c) => c === wall)), todo = [[0, 0]];
      while (todo.length) {
        const [x, y] = todo.pop();
        if (y < 0 || y >= h || x < 0 || x >= w || seen[y][x]) continue;
        seen[y][x] = true; px[y][x] = outside[px[y][x]] || px[y][x];
        todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      let n = 0;
      seen.forEach((r, y) => r.forEach((s, x) => { if (!s) { n++; px[y][x] = inside[px[y][x]] || px[y][x]; } }));
      if (n < 2000) throw new Error('The ring of ' + wall + ' is not closed');
      return this;
    },
    done: () => ({ x: x0, y: y0, m, w, h, rows: px.map((r) => r.join('').replace(/(.)\1*/g, (run, ch) => ch + (run.length > 1 ? run.length.toString(36).toUpperCase() : ''))) }),
  };
}
const pick = (layer, style) => F.filter((f) => f.layer === layer && (!style || (f.style || '').startsWith(style)));

// ---------------------------------------------------------------- Squishnestashire
// p land, s sea, h shallows, r fresh water, w wood, c candy forest, o moor,
// m mountain, k its shaded side, n snow, v houses, l lane, d high road,
// t rail, y the City
const shire = sheet([-38500, -35000, 51500, 34600], 150, 'p'); // the frame of the Cartographer's own sheet
for (const f of pick('farmland', 'moor')) shire.fill(f, 'o');
for (const f of pick('forest', 'forest')) shire.fill(f, 'w');
for (const f of pick('forest', 'candy')) shire.fill(f, 'c');
for (const f of pick('peak', 'peak')) shire.fill(f, f.style === 'peak-snow' ? 'n' : f.style === 'peak-shade' ? 'k' : 'm');
for (const f of pick('shallows', 'shallows')) shire.fill(f, 'h');
for (const f of pick('sea')) shire.fill(f, 's');
for (const f of pick('water')) shire.fill(f, 'r', 'pwco');
for (const f of pick('waterline')) shire.line(f.points, 'r', 'pwcomk');
for (const f of pick('settlement')) shire.fill(f, 'v', 'pwo');
for (const f of pick('laneline', 'laneline')) shire.line(f.points, 'l', 'pwcov');
for (const f of pick('laneline', 'highroad')) shire.line(f.points, 'd', 'pwcovlmk');
for (const f of pick('rail')) shire.line(f.points, 't');
for (const f of pick('boundary', 'builtup')) shire.fill(f, 'y', 'pwcovld');
for (const f of pick('rail')) shire.line(f.points, 't');

// ----------------------------------------------------------------- the City
// p ground, r water, b houses, g green, q paving, j precinct, a wall or range,
// f cliff, t rail, e the brick road, and inside it: z ground, x houses,
// i streets. The official sheet leaves those three blank.
const city = sheet([-2100, -1800, 2300, 2100], 10, 'p');
const red = (f) => f.district === 'red-line';
for (const f of pick('district')) if (red(f)) city.fill(f, 'z');
for (const f of pick('block')) city.fill(f, red(f) ? 'x' : 'b');
for (const f of pick('hollow')) city.fill(f, f.style === 'square' ? 'q' : 'g');
for (const f of pick('precinct')) city.fill(f, 'j');
for (const f of [...pick('range'), ...pick('keep'), ...pick('wall')]) city.fill(f, 'a');
for (const f of pick('court')) city.fill(f, 'q');
for (const f of pick('water')) city.fill(f, 'r');
for (const f of pick('cliff', 'cliff')) city.line(f.points, 'f');
for (const f of pick('roadway')) if (f.style !== 'ringway') city.fill(f, 'q', 'pbgqzx');
for (const f of pick('rail')) city.line(f.points, 't');
for (const f of pick('roadway', 'ringway')) city.fill(f, 'e').line([...f.points, f.points[0]], 'e');
city.ring('e', { p: 'z', b: 'x', q: 'i', g: 'z' }, { z: 'p', x: 'b' }); // the third that fell outside the bricks looks like anywhere else

const points = {};
for (const f of pick('landmark')) {
  if (!f.name || points[f.name]) continue; // two villages share a name; the first keeps it
  points[f.name] = [...f.points[0].map(Math.round), f.canon ? 1 : 0];
}
const atlas = { shire: shire.done(), city: city.done(), points };
const out = join(game, 'atlas.js');
writeFileSync(out, `// Generated by tools/build-atlas.mjs from the Cartographer's map. Do not edit.\nwindow.QT_ATLAS = ${JSON.stringify(atlas).replace(/"rows":\[/g, '"rows":[\n').replace(/","/g, '",\n"').replace(/</g, '\\u003c')};\n`);
console.log(`atlas.js: Squishnestashire ${atlas.shire.w}x${atlas.shire.h}, City ${atlas.city.w}x${atlas.city.h}, ${Object.keys(points).length} places, ${Math.round(readFileSync(out).length / 1024)} KB`);
