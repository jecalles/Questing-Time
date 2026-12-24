/**
 * Draw every rune a great many times, well and badly:
 *
 *   node Code/Game/tools/check-rune.mjs
 *
 * A steady hand must do better than a shaky one, a scribble must be worth nothing,
 * and somebody with only the arrow keys must be able to do as well as anybody. Each
 * rune is checked on its own, all of them at once.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const box = { window: {} };
vm.runInNewContext(readFileSync(new URL('../rune.js', import.meta.url), 'utf8'), box);
const R = box.window.QT_RUNE;
const said = [], log = (...a) => said.push(a.join(' '));
let bad = 0; const no = (...a) => { bad++; log(...a); };

const wave = (n) => { const a = Array.from({ length: 4 }, () => [Math.random() * 6 + 1, Math.random() * 7]); return (i) => a.reduce((s, [f, p]) => s + Math.sin((i / n) * f * 6.28 + p), 0) / 2; };
/** Somebody drawing: `shake` is how far off they go, and `flick` whether they finish fast. `scale` and `slip` are how big, and where. */
function hand(id, { shake = 0, flick = false, scale = 1, slip = 0 } = {}) {
  const l = R.line(id), wx = wave(l.length), wy = wave(l.length); let t = 0;
  return l.map(([x, y], i) => { t += (flick && i > l.length * 0.78 ? 5 : 25) * (0.8 + Math.random() * 0.4); return [50 + (x - 50) * scale + wx(i) * shake + slip, 50 + (y - 50) * scale + wy(i) * shake, t]; });
}
const mean = (id, how, n = 400) => { let sum = 0; for (let i = 0; i < n; i++) sum += R.judge(id, hand(id, how)).bonus; return sum / n; };

function look(id) {
  const r = R.RUNES[id];
  if (r.path.flat().some((v) => v < 4 || v > 96)) no(id, 'goes off the paper');
  if (R.line(id).flat().some((v) => v < 2 || v > 98)) no(id, 'bulges off the paper');
  const best = mean(id, { flick: true }), steady = mean(id, { shake: 1.5 }), fair = mean(id, { shake: 6 }), poor = mean(id, { shake: 16 }), odd = mean(id, { shake: 2, scale: 0.92, slip: 3 });
  log(`${r.name}: perfect ${best.toFixed(2)}, steady ${steady.toFixed(2)}, a little small and off centre ${odd.toFixed(2)}, shaky ${fair.toFixed(2)}, very shaky ${poor.toFixed(2)}`);
  if (best < 2.99) no(id, 'cannot be drawn perfectly');
  if (steady < 1.9) no(id, 'is too hard for a steady hand');
  if (odd < 1.4) no(id, 'minds too much about where it is');
  if (fair < 0.8 || fair > 1.8) no(id, 'does not know a shaky hand from a steady one');
  if (poor > 0.9) no(id, 'is pleased with anything');
  // Backwards, half of it, a straight line, a dot, and a scribble.
  const back = hand(id).reverse().map(([x, y], i) => [x, y, i * 20]);
  if (!R.judge(id, back).back || R.judge(id, back).bonus) no(id, 'can be drawn backwards');
  if (R.whole(id, hand(id).slice(0, 40))) no(id, 'is finished half way');
  if (!R.whole(id, hand(id, { shake: 4 }))) no(id, 'is never finished');
  const a = R.line(id)[0], b = R.line(id)[71];
  if (R.judge(id, Array.from({ length: 30 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 29, a[1] + ((b[1] - a[1]) * i) / 29, i * 20])).bonus > 1) no(id, 'can be a straight line');
  for (const one of [[[50, 50, 0]], [[50, 50, 0], [50, 50, 9]]]) if (R.whole(id, one) || !(R.judge(id, one).bonus === 0)) no(id, 'can be a dot');
  let lucky = 0; for (let i = 0; i < 500; i++) if (R.judge(id, Array.from({ length: 60 }, (_, k) => [Math.random() * 100, Math.random() * 100, k * 15])).bonus) lucky++;
  if (lucky > 5) no(id, 'can be scribbled', lucky);
  // No other rune will pass for it.
  for (const other of Object.keys(R.RUNES)) if (other !== id && R.judge(id, hand(other, { flick: true })).bonus > 0) no(id, 'can be done by drawing', other);
  const stops = R.stops(id); if (stops.length !== r.path.length || stops[0] !== 0 || stops[stops.length - 1] !== 71 || stops.some((k, i) => i && k <= stops[i - 1]) || stops.some((k, i) => Math.hypot(R.line(id)[k][0] - r.path[i][0], R.line(id)[k][1] - r.path[i][1]) > 4)) no(id, 'has its corners in the wrong places', stops.join(' '));
  // Arrow keys: every step can be made, no step can be made with every arrow, and doing it right is as good as drawing it.
  R.keys(id).forEach((w, i) => { const n = [0, 1, 2, 3].filter((d) => R.fits(w, d)).length; if (n < 1 || n > 2) no(id, 'step', i + 1, 'can be made with', n, 'arrows'); });
  if (R.judgeKeys(id, 0, true).bonus !== R.MOST || R.judgeKeys(id, 0, false).bonus !== 2 || R.judgeKeys(id, 2, false).bonus !== 1 || R.judgeKeys(id, 9, true).bonus !== 0) no(id, 'is not fair to arrow keys');
}
if (!isMainThread) { look(workerData); parentPort.postMessage({ said, bad }); } else {
  const ids = Object.keys(R.RUNES), all = await Promise.all(ids.map((id) => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: id }); w.once('message', res); w.once('error', rej); })));
  for (const one of all) { console.log(one.said.join('\n')); bad += one.bad; }
  console.log(`${ids.length} runes, ${bad} problem${bad === 1 ? '' : 's'}`);
  process.exit(bad ? 1 : 0);
}
