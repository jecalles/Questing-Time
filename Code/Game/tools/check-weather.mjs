/*
 * Check weather.js: the same clock always gives the same sky, it comes and
 * goes gently, most hours are clear, and it stays out of where it should not be.
 * Run it from anywhere: node tools/check-weather.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (files) => { const box = { window: {}, console }; for (const f of files) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f }); return box.window; };
const one = load(['weather.js']).QT_WEATHER, two = load(['weather.js']).QT_WEATHER, { QT_WORLD: W } = load(['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js']);
const problems = new Set(), seen = {}, STEP = 0.1, DAYS = 2000;
const out = { outdoor: true }, name = (w) => (w ? `${w.kind} ${w.amount.toFixed(4)}` : 'clear');
let clear = 0, n = 0, last = null;

// the second copy is asked backwards, so nothing can be remembering what it said before
const back = []; for (let i = DAYS * 24 / STEP - 1; i >= 0; i--) back[i] = name(two.at(i * STEP, out));
for (let i = 0; i < DAYS * 24 / STEP; i++) {
  const clock = i * STEP, w = one.at(clock, out), day = Math.floor(clock / 24);
  n++; if (!w) clear++; else seen[w.kind] = (seen[w.kind] || 0) + 1;
  if (name(w) !== back[i]) problems.add(`day ${day}: two people would see different skies`);
  if (w && !['rain', 'storm', 'wind', 'snow'].includes(w.kind)) problems.add(`"${w.kind}" is not a kind of weather`);
  if (w && !(w.amount > 0 && w.amount <= 1)) problems.add(`day ${day}: amount ${w.amount} is out of range`);
  if (w && day === 0) problems.add('the first day should be clear');
  const a = w ? w.amount : 0, b = last ? last.amount : 0;
  if (Math.abs(a - b) > 0.21) problems.add(`day ${day}: the weather jumps from ${name(last)} to ${name(w)}`);
  last = w;
  if (one.at(clock, { outdoor: false }) || one.at(clock, { outdoor: true, weather: false }) || one.at(clock, null)) problems.add('there is weather where there should be none');
}
for (const k of ['rain', 'storm', 'wind', 'snow']) if (!seen[k]) problems.add(`it never comes to ${k}`);
if (clear / n < 0.6) problems.add(`only ${Math.round((clear / n) * 100)}% of hours are clear`);
const wet = Object.entries(W.maps).filter(([, m]) => Array.from({ length: 2400 }, (_, i) => one.at(i, m)).some(Boolean)).map(([id]) => id);
for (const [id, m] of Object.entries(W.maps)) if (wet.includes(id) !== !!(m.outdoor && m.weather !== false)) problems.add(`${id} has the wrong idea about weather`);

// two afternoons everybody tests with
for (const [day, kind] of [[3, 'rain'], [8, 'storm']]) { const w = one.sky((day - 1) * 24 + 15); if (!w || w.kind !== kind) problems.add(`day ${day}, three o'clock, should be ${kind}`); }

console.log(`${DAYS} days: ${Math.round((clear / n) * 100)}% of hours clear, ${Object.entries(seen).map(([k, v]) => `${Math.round((v / n) * 100)}% ${k}`).join(', ')}. It reaches ${wet.join(', ')}.`);
let y = ''; for (let d = 0; d < 21; d++) { const s = []; for (const hr of [9, 15, 21]) s.push(name(one.sky(d * 24 + hr)).slice(0, 8)); y += `  day ${d + 1}: ${s.join(' / ')}\n`; }
console.log(`The first three weeks, at nine, three and nine:\n${y}`);
for (const p of problems) console.log('PROBLEM', p);
console.log(`${problems.size} problems`);
process.exit(problems.size ? 1 : 0);
