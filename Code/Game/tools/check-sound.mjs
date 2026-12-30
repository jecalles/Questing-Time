/**
 * Check score.js: does every tune add up and last a minute, and does every sound asked for exist?
 *
 *   node Code/Game/tools/check-sound.mjs      # from the vault's folder
 *
 * It cannot tell you whether a tune is any good. Use the Sound tab for that.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(here, f), 'utf8');
const quiet = { addEventListener() {} };
const box = { window: { ...quiet }, document: { ...quiet }, localStorage: { getItem: () => null, setItem() {} } };
for (const f of ['score.js', 'sound.js']) vm.runInNewContext(read(f), box, { filename: f });
const { QT_SCORE: score, QT_SOUND: sound } = box.window;

const MINUTE = 60; // Ash, December 2026: no tune shorter than this, not counting the quiet after it
let bad = 0;
const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const parts = (where, list) => {
  for (const p of list) {
    if (p.i) { if (!score.instruments[p.i]) no(where, 'has no instrument', p.i); try { sound.midi(p.f); } catch (e) { no(where, e.message); } } else if (!p.w && !['white', 'pink', 'brown'].includes(p.n)) no(where, 'has a part with no wave or noise');
    if (!(p.d > 0) || !(p.v > 0 && p.v <= 1)) no(where, 'has a part with a bad length or loudness');
  }
};
for (const [id, t] of Object.entries(score.tunes)) {
  try {
    const c = sound.compile(id, '1'.repeat((t.band || []).length)); // with everybody in
    for (const e of c.ev) if (!e.drum && !score.instruments[e.with]) { no(id, 'has no instrument', e.with); break; }
    const long = c.steps / c.speed, parts = t.lines ? t.sections : sound.laid(id);
    if (long < MINUTE) no(id, 'lasts', long.toFixed(1), 's, and a tune should last', MINUTE, 'before it repeats');
    if (new Set(parts.map((p) => JSON.stringify({ ...p, where: null, at: null }))).size < 2) no(id, 'is the same all the way through');
    console.log(`  ${id.padEnd(12)}${String(Math.round(long)).padStart(4)} s, then ${String(Math.round((c.loop - c.steps) / c.speed)).padStart(2)} s of quiet  ${t.name}`);
  } catch (e) { no(id + ':', e.message); }
}
for (const [id, list] of Object.entries(score.fx)) parts(id, list);
for (const [id, layers] of Object.entries({ ...score.places, ...score.weather })) for (const l of layers) if (l.fx ? !score.fx[l.fx] : !l.n) no(id, 'has a layer with no sound:', l.fx);
for (const id of Object.keys(score.weather)) if (score.places[id]) no('weather', id, 'has the same name as a place');
for (const [g, name] of Object.entries(score.ground)) if (!score.fx[name]) no('ground', g, 'has no sound', name);

const asked = new Set();
for (const m of read('engine.js').matchAll(/SND\.fx\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) asked.add(q[1]);
for (const m of (read('world.js') + read('heart.js')).matchAll(/fx: (?:'([\w-]+)'|\{([^}]*)\})/g)) for (const q of (m[1] ? `'${m[1]}'` : m[2]).matchAll(/'([\w-]+)'/g)) asked.add(q[1]);
// One for each emote. The service lets through only what is on its list, so the game's list has to be the same.
asked.delete('em-');
const theirs = read('api/here.mjs').match(/EMOTES = \[([^\]]*)\]/)[1].match(/\w+/g), ours = [...read('engine.js').match(/const EMOTES = ([\s\S]*?\]\]);/)[1].matchAll(/\['(\w+)'/g)].map((m) => m[1]);
if (theirs.join() !== ours.join()) no('api/here.mjs has the emotes', theirs.join(', '), 'and engine.js has', ours.join(', '));
for (const k of ours) asked.add('em-' + k);
// Every tune that a place, a fight or a cut scene asks for, and the two that engine.js knows by name.
const tunes = new Set(['title', 'fight']);
for (const m of ['world.js', 'heart.js', 'scenes.js'].map(read).join('\n').matchAll(/\bmusic: '(\w+)'/g)) if (m[1] !== 'none') tunes.add(m[1]);
for (const id of tunes) if (!score.tunes[id]) no('nothing in score.js for the tune', id);
for (const id of Object.keys(score.tunes)) if (!tunes.has(id)) no(id, 'is never played');
for (const name of asked) if (!score.fx[name]) no('nothing in score.js for the sound', name);

console.log(`${Object.keys(score.tunes).length} tunes, ${Object.keys(score.places).length} backgrounds, ${Object.keys(score.weather).length} kinds of weather, ${Object.keys(score.fx).length} effects, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
