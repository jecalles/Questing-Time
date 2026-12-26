/**
 * Check the cut scenes, without drawing them.
 *
 *   node Code/Game/tools/check-film.mjs
 *
 * Each is a minute at the most, leaves long enough to read every line, and
 * keeps everybody inside the room, on ground that they could stand on, and in the
 * right place whatever is skipped. Every sound, tune and picture that it asks for has to
 * exist, and every line marked `exact` has to be in the log that it names.
 *
 * A line marked `heard` has to be in the recording of that session. Those are private, so
 * they are looked up only where there is a copy: in QT_TRANSCRIPTS, or in Sessions/transcripts.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const game = join(dirname(fileURLToPath(import.meta.url)), '..'), vault = join(game, '../..'), box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js', 'film.js', 'scenes.js']) vm.runInNewContext(readFileSync(join(game, f), 'utf8'), box, { filename: f });
const { QT_WORLD: W, QT_FILM: F, QT_SCENES: SCENES, QT_SCORE: SC } = box.window, art = readFileSync(join(game, 'art.js'), 'utf8') + readFileSync(join(game, 'heartart.js'), 'utf8');
let bad = 0, id = '';
const no = (...a) => { bad++; console.log(`  ${id}: ${a.join(' ')}`); };
const plain = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').toLowerCase();
const DOES = ['go', 'face', 'look', 'lift', 'exit', 'throw', 'puff', 'rune', 'rise', 'wreck', 'cam', 'shake', 'flash', 'smoke', 'fx', 'music', 'now'];
const FASTEST = 21; // letters a second. Subtitles in films go up to about this
const maps = new Set();
// The recordings were written down by a machine, so only the letters count.
const TAPES = process.env.QT_TRANSCRIPTS || join(vault, 'Sessions/transcripts'), letters = (s) => plain(s).replace(/[^a-z0-9]+/g, ''), tapes = {}; let unheard = 0;
const tape = (n) => tapes[n] || (tapes[n] = letters(readFileSync(join(TAPES, `${n}.txt`), 'utf8').split('\n').map((l) => l.replace(/^[^:]{1,40}: /, '')).join(' ')));

for (const [k, spec] of Object.entries(SCENES)) {
  id = k; const m = W.maps[spec.map], P = F.plan(spec);
  if (!m) { no('there is no map', spec.map); continue; }
  if (maps.has(spec.map)) no('has the same map as another scene, and only one of them would play'); maps.add(spec.map);
  for (const f of ['name', 'place', 'music', 'amb', 'intro', 'ago', 'hour']) if (!spec[f]) no('has no', f);
  if (!SC.tunes[spec.music]) no('no tune called', spec.music); if (!SC.places[spec.amb]) no('no background called', spec.amb);
  if (!spec.src || !existsSync(join(vault, spec.src))) no('its source is not in the vault:', spec.src);
  if ((spec.intro || '').length > 170) no('has an introduction too long for a phone:', spec.intro.length);
  if (P.dur > F.MOST) no(`lasts ${P.dur.toFixed(1)} seconds`);
  if (P.now === P.dur) no('never comes back to today'); else if (P.dur - P.now < 1.3) no('ends before the smoke has cleared');
  if (/ember/i.test(JSON.stringify(spec))) no('has Ember in it');

  // who is in it
  for (const [who, c] of Object.entries(spec.cast)) { const n = c.npc && W.npcs.find((q) => q.id === c.npc); if (c.npc && !n) no('nobody in the game is called', c.npc); if (!c.npc && !c.look) no(who, 'does not look like anything'); }
  for (const b of spec.beats) {
    if (!b.say && !b.for) no('a beat with no line and no length');
    if (b.say) {
      const { who, text, exact, part, heard } = b.say, long = b.for || F.hold(text), c = spec.cast[who];
      if (!c) no('a line for somebody who is not there:', who); else if (!c.npc && !c.name) no(who, 'speaks, and has no name');
      if (text.length / (long - 0.3) > FASTEST) no(`only ${long} seconds for "${text}"`);
      if (text.length > 74) no('too long for two lines on a phone:', text);
      if (exact) { const f = join(vault, exact); if (!existsSync(f)) no('no such log:', exact); else if (!plain(readFileSync(f, 'utf8')).includes(plain(part || text).replace(/[.,!?]$/, ''))) no('that is not in', exact + ':', part || text); }
      if (heard) { if (!existsSync(join(TAPES, `${heard}.txt`))) unheard++; else if (!tape(heard).includes(letters(part || text))) no('nobody says that in', heard + ':', part || text); }
      if (part && !text.toLowerCase().includes(part.toLowerCase())) no('the line does not have its own part in it:', text);
    }
    for (const c of b.do || []) {
      const does = DOES.filter((d) => c[d] !== undefined); if (does.length !== 1) no('one thing has to happen in each part, and not', does.length, JSON.stringify(c));
      if ((c.at || 0) >= (b.for || F.hold(b.say.text)) + 0.001) no('something happens after its beat is over:', JSON.stringify(c));
      for (const who of [c.go, c.face, c.look, c.exit, c.lift]) if (who && !spec.cast[who]) no('nobody is called', who);
      if (c.fx && !SC.fx[c.fx]) no('no sound called', c.fx); if (c.music && !SC.tunes[c.music]) no('no tune called', c.music);
      if (c.throw && !F.SMALL[c.throw]) no('nothing to throw called', c.throw); if (c.puff && !F.CLOUD[c.puff]) no('no cloud of', c.puff);
      if (c.rise && !art.includes(`'${c.rise}'`)) no('no picture called', c.rise);
    }
  }

  // where everybody is, ten times a second
  const w = m.rows[0].length, put = spec.put || {}, swap = { ...spec.was };
  const ground = (x, y) => { const ch = m.rows[y] && m.rows[y][x]; return ch === undefined ? null : W.legend[put[`${x},${y}`] || swap[ch] || ch]; };
  const inside = (p) => p.x >= 0 && p.y >= 1 && p.x <= w - 1 && p.y <= m.rows.length - 1, told = new Set();
  let before = null;
  for (let t = 0; t <= P.dur; t += 0.1) {
    const N = F.at(P, t);
    for (const p of N.people) {
      if (![p.x, p.y, p.up].every(Number.isFinite)) no(p.id, 'is nowhere at', t.toFixed(1));
      if (!inside(p) && !told.has(p.id)) { told.add(p.id); no(p.id, `is outside the room at ${t.toFixed(1)}: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`); }
      const c = ground(Math.round(p.x), Math.round(p.y)), key = p.id + Math.round(p.x) + Math.round(p.y);
      if (!N.today && p.up < 1 && (!c || c.solid) && !told.has(key)) { told.add(key); no(p.id, `stands in something solid at ${t.toFixed(1)}: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`); }
      const q = before && before.people.find((o) => o.id === p.id), far = q ? Math.hypot(p.x - q.x, p.y - q.y) : 0;
      if (far > 1.7) no(p.id, `jumps ${far.toFixed(1)} cells at ${t.toFixed(1)}`);
    }
    before = N;
  }
  const secs = P.beats.filter((b) => b.say);
  console.log(`${spec.name}: ${P.dur.toFixed(1)} seconds, ${secs.length} lines (${secs.filter((b) => b.say.exact || b.say.heard).length} word for word), ${Object.keys(spec.cast).length} people`);
}
console.log(`${Object.keys(SCENES).length} scenes, ${bad} problems${unheard ? `, and ${unheard} lines from recordings that are not on this computer` : ''}`); process.exitCode = bad ? 1 : 0;
