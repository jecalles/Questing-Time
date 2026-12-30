/*
 * Check save.js: can somebody who stopped playing a long time ago carry on?
 *
 *   node Code/Game/tools/check-saves.mjs      # from the vault's folder
 *
 * tools/saves/ has one save for each shape a save has had. They are written out
 * by hand to match what the game kept at the time, and belong to nobody. When a
 * save gains something new, keep a copy from before it there, and never edit the
 * ones that are there already.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
let kept = {}, full = false;
const localStorage = { getItem: (k) => kept[k] ?? null, setItem(k, v) { if (full) throw new Error('no storage'); kept[k] = String(v); }, removeItem(k) { delete kept[k]; } };
const load = (files) => { const box = { window: {}, console, localStorage }; for (const f of files) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f }); return box.window; };
const { QT_WORLD: W } = load(['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js']), { QT_SAVE: K } = load(['save.js']);
let bad = 0;
const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const bodyFor = (race, kit) => ({ cloth: kit % 6 }), copy = (x) => JSON.parse(JSON.stringify(x));

const now = K.fresh(W, 'Now', 'human', { cloth: 2 }), dir = join(here, 'tools', 'saves'), files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const stands = (s) => { const c = W.legend[W.maps[s.map].rows[s.y][s.x]]; return c && !c.solid; };
if (!stands(now)) no('somebody new starts on something solid');
for (const f of files) {
  const old = JSON.parse(readFileSync(join(dir, f), 'utf8')), s = K.fill(W, copy(old), bodyFor);
  if (!s) { no(f, 'cannot be loaded'); continue; }
  for (const k of Object.keys(now)) if (typeof s[k] !== typeof now[k]) no(f, `has no ${k} after filling in`);
  for (const id of Object.keys(W.factions)) if (!(s.align[id] >= 0 && s.align[id] <= 4)) no(f, 'does not know where it stands with', id);
  for (const k of ['name', 'race', 'copper', 'health', 'tokens', 'map', 'x', 'y']) if (s[k] !== old[k]) no(f, `came back with a different ${k}`);
  for (const k of ['flags', 'quests', 'items']) if (JSON.stringify(s[k]) !== JSON.stringify(old[k])) no(f, `came back with different ${k}`);
  if (s.body.cloth !== old.kit) no(f, 'came back in different clothes');
  if (!stands(s)) no(f, 'is standing on something solid');
  for (const k of s.walked) { // you get to the last farm, the lake and the camp from the City, whatever the save says
    const [a, b] = k.split('-'), east = ['lastfarm', 'lake', 'camp'], north = ['hamlet', 'squirreltree', 'weststop', 'northstop'];
    if ((east.includes(a) && north.includes(b)) || (east.includes(b) && north.includes(a))) no(f, 'still has a road that has moved:', k);
  }
  const twice = JSON.stringify(s); if (JSON.stringify(K.fill(W, copy(s), bodyFor)) !== twice) no(f, 'changes again when it is loaded a second time');
  console.log(`  ${f.padEnd(24)} ${s.name}, day ${1 + Math.floor(s.clock / 24)}, ${W.maps[s.map].name}`);
}
// a map that has gone, a wall where the floor was, and things that are not saves
for (const [what, to] of [['a map that has gone', { map: 'nowhere' }], ['a wall', { map: 'divination', x: 0, y: 0 }], ['off the edge', { x: 999, y: -4 }]]) {
  const s = K.fill(W, { ...copy(now), ...to }, bodyFor); if (!s || !stands(s)) no('somebody left on', what, 'is not put anywhere');
}
// a ward on yourself once went under the same name as the one on the library door, so you could never ward the door
for (const [what, flags, door] of [['a ward on, and the door not done', { warded: 400 }, undefined], ['a ward on, and the door done', { warded: 400, wardFor: 'harm' }, true]]) {
  const s = K.fill(W, { ...copy(now), flags: { ...now.flags, ...flags } }, bodyFor); if (!s || s.flags.warded !== door || s.flags.wardOn !== 400) no('somebody with', what, 'comes back wrong:', JSON.stringify(s && s.flags));
}
for (const junk of [null, {}, { v: 2 }, { v: 1, race: 'goose' }, 'x', 7]) if (K.fill(W, junk, bodyFor)) no('took', JSON.stringify(junk), 'for a save');

K.write(now); if (JSON.stringify(K.read()) !== JSON.stringify(now)) no('what is written is not what is read');
if (Object.keys(kept).length !== 1) no('there is more than one thing kept:', Object.keys(kept).join(', '));
kept[K.KEY] = '{"v":1,'; if (K.read() !== null) no('half a save was read');
kept = {}; full = true; const { QT_SAVE: P } = load(['save.js']); P.write(now); if (P.keeps() || !/not keeping/.test(P.said())) no('a browser that keeps nothing is not owned up to');

console.log(`${files.length} old saves, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
