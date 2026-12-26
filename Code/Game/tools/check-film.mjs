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
 * A line marked `heart` is from the book of the campaign before this one (QT_HEART_TEXT), or, for
 * `heart: 'the table'`, from its recordings (QT_HEART_TAPES).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const game = join(dirname(fileURLToPath(import.meta.url)), '..'), vault = join(game, '../..'), box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js', 'film.js', 'scenes.js']) vm.runInNewContext(readFileSync(join(game, f), 'utf8'), box, { filename: f });
const { QT_WORLD: W, QT_FILM: F, QT_SCENES: SCENES, QT_SCORE: SC } = box.window, art = readFileSync(join(game, 'art.js'), 'utf8') + readFileSync(join(game, 'heartart.js'), 'utf8');
let bad = 0, id = '';
const no = (...a) => { bad++; console.log(`  ${id}: ${a.join(' ')}`); };
const plain = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').toLowerCase();
const DOES = ['go', 'face', 'look', 'lift', 'exit', 'throw', 'puff', 'rune', 'rise', 'wreck', 'enter', 'turn', 'shot', 'burst', 'cell', 'beam', 'dark', 'light', 'pool', 'ring', 'cam', 'shake', 'flash', 'smoke', 'fx', 'music', 'now', 'home', 'room', 'view', 'clip'];
const FASTEST = 21; // letters a second. Subtitles in films go up to about this
const maps = new Set();
// The recordings were written down by a machine, so only the letters count.
const TAPES = process.env.QT_TRANSCRIPTS || join(vault, 'Sessions/transcripts'), letters = (s) => plain(s).replace(/[^a-z0-9]+/g, ''), tapes = {}; let unheard = 0;
const tape = (n) => tapes[n] || (tapes[n] = letters(readFileSync(join(TAPES, `${n}.txt`), 'utf8').split('\n').map((l) => l.replace(/^[^:]{1,40}: /, '')).join(' ')));
// The same for the Heart: the book in QT_HEART_TEXT, and a folder of its recordings in QT_HEART_TAPES. Neither is in the vault.
const { QT_HEART_TEXT, QT_HEART_TAPES } = process.env, bare = (s) => letters(s.split('\n').map((l) => l.replace(/^\[[^\]]*\]:? ?/, '').replace(/^[^:]{1,40}: /, '')).join(' '));
const book = QT_HEART_TEXT && existsSync(QT_HEART_TEXT) ? letters(readFileSync(QT_HEART_TEXT, 'utf8')) : null, spoken = QT_HEART_TAPES && existsSync(QT_HEART_TAPES) ? readdirSync(QT_HEART_TAPES).filter((f) => f.endsWith('.txt')).map((f) => bare(readFileSync(join(QT_HEART_TAPES, f), 'utf8'))).join(' ') : null;
const drawn = (o) => art.includes(`'${o}'`) || art.includes(`${o}:`) || art.includes(`art.${o}`);

for (const [k, spec] of Object.entries(SCENES)) {
  id = k; const m = W.maps[spec.map], P = F.plan(spec);
  if (!m) { no('there is no map', spec.map); continue; }
  const rooms = Object.fromEntries(Object.entries(spec.rooms || {}).map(([r, o]) => [r, { put: {}, ...o, rows: o.rows || (W.maps[o.map] || {}).rows }])); for (const r in rooms) if (!rooms[r].rows) no('there is no map for', r); // the places that it goes to
  const door = spec.opening || spec.map + (spec.near || ''); if (maps.has(door)) no('begins in the same place as another scene'); maps.add(door);
  const room = typeof spec.set === 'string' ? W.maps[spec.set] : spec.set || m; if (!room) { no('there is no map', spec.set); continue; }
  for (const q of [room, ...Object.values(rooms)]) if (q.rows.some((r) => [...r].length !== [...q.rows[0]].length)) no('its rows are not all as long as each other');
  for (const f of ['name', 'place', 'music', 'amb', 'intro', 'ago', 'hour']) if (!spec[f] && spec[f] !== 0) no('has no', f); if (spec.flyer && !W.flyers.some((f) => f.quest === spec.flyer && !f.when)) no('ends with a flyer that is not on the Board yet');
  if (!SC.tunes[spec.music]) no('no tune called', spec.music); if (!SC.places[spec.amb]) no('no background called', spec.amb);
  if (spec.heart ? !/^chapter ([1-9]|1[0-3])$/.test(spec.heart) : !spec.src || !existsSync(join(vault, spec.src))) no('its source is not in the vault:', spec.src || spec.heart);
  for (const r of [room, ...Object.values(rooms)].flatMap((q) => q.rows).flatMap((q) => [...q])) { const c = W.legend[r]; if (!c) no('no cell like', r); else if (c.o && !drawn(c.o)) no('no picture called', c.o); }
  if ((spec.intro || '').length > 170) no('has an introduction too long for a phone:', spec.intro.length);
  if (spec.haze && !F.CLOUD[spec.haze]) no('no cloud of', spec.haze);
  if (P.dur > F.MOST) no(`lasts ${P.dur.toFixed(1)} seconds`);
  if (spec.set) { if (P.now !== P.dur) no('has a set of its own, so it cannot turn into today'); } else if (P.now === P.dur) no('never comes back to today'); else if (P.dur - P.now < 1.3 && !spec.clear) no('ends before the smoke has cleared');
  if (/ember/i.test(JSON.stringify(spec).replace('"air":"ember"', ''))) no('has Ember in it');

  // who is in it
  for (const [who, c] of Object.entries(spec.cast)) { const n = c.npc && W.npcs.find((q) => q.id === c.npc); if (c.npc && !n) no('nobody in the game is called', c.npc); if (c.art && !art.includes(`'${c.art}'`)) no('no picture called', c.art); if (!c.npc && !c.look && !c.art && !c.hero) no(who, 'does not look like anything'); }
  for (const b of spec.beats) {
    if (b.say && b.say.heart && !spec.heart) no('a line from the Heart, and it does not happen there:', b.say.text);
    if (!b.say && !b.for) no('a beat with no line and no length');
    if (b.say) {
      const { who, text, exact, part, heard, heart } = b.say, long = b.for || F.hold(text), c = spec.cast[who];
      if (!who) { if (exact || heard) no('a caption that somebody is meant to have said:', text); } else if (!c) no('a line for somebody who is not there:', who); else if (!c.npc && !c.name) no(who, 'speaks, and has no name');
      if (text.length / (long - 0.3) > FASTEST) no(`only ${long} seconds for "${text}"`);
      if (text.length > 74) no('too long for two lines on a phone:', text);
      if (exact) { const f = join(vault, exact); if (!existsSync(f)) no('no such log:', exact); else if (!plain(readFileSync(f, 'utf8')).includes(plain(part || text).replace(/[.,!?]$/, ''))) no('that is not in', exact + ':', part || text); }
      if (heard) { if (!existsSync(join(TAPES, `${heard}.txt`))) unheard++; else if (!tape(heard).includes(letters(part || text))) no('nobody says that in', heard + ':', part || text); }
      if (heart) { if (!/^(chapter ([1-9]|1[0-3])|the table)$/.test(heart)) no('no such chapter:', heart); const from = heart === 'the table' ? spoken : book; if (!from) unheard++; else if (!from.includes(letters(part || text))) no('that is not in', heart + ':', part || text); }
      if (part && !text.toLowerCase().includes(part.toLowerCase())) no('the line does not have its own part in it:', text);
    }
    for (const c of b.do || []) {
      const does = DOES.filter((d) => c[d] !== undefined); if (does.length !== 1) no('one thing has to happen in each part, and not', does.length, JSON.stringify(c));
      if ((c.at || 0) >= (b.for || F.hold(b.say.text)) + 0.001) no('something happens after its beat is over:', JSON.stringify(c));
      for (const who of [c.go, c.face, c.look, c.exit, c.lift, c.enter, c.turn, typeof c.light === 'string' ? c.light : null]) if (who && !spec.cast[who]) no('nobody is called', who);
      if (c.fx && !SC.fx[c.fx]) no('no sound called', c.fx); if (c.music && c.music !== 'none' && !SC.tunes[c.music]) no('no tune called', c.music);
      if (c.throw && !F.SMALL[c.throw]) no('nothing to throw called', c.throw); if (c.puff && !F.CLOUD[c.puff]) no('no cloud of', c.puff); if (c.burst && !F.BITS[c.burst]) no('no bits of', c.burst); if (c.beam && c.ink && !F.LIGHT[c.ink]) no('no light called', c.ink); if (c.cell && !W.legend[c.as]) no('no cell like', c.as); if (c.ring && c.ink && !F.LIGHT[c.ink]) no('no light called', c.ink); if (c.cell && W.legend[c.as] && W.legend[c.as].o && !drawn(W.legend[c.as].o)) no('no picture called', W.legend[c.as].o);
      if (c.room && !rooms[c.room]) no('no room called', c.room); if (c.view && (c.view.length !== 3 || (c.by || []).some((v, i, all) => v.length !== 4 || v[0] <= (i ? all[i - 1][0] : 0)))) no('a view is x, y and how close, and then each place to go on to, with its time first');
      if (c.clip) { const q = SCENES[c.clip]; if (!q) no('no scene called', c.clip); else { if (!(c.from >= 0) || c.from + (b.for || F.hold(b.say.text)) > F.plan(q).now) no('that is not a part of', c.clip); } }
      if (c.till && !spec.beats.some((q) => q.mark === c.till)) no('goes on until a beat that is not there:', c.till);
      if (c.rise && !art.includes(`'${c.rise}'`)) no('no picture called', c.rise);
    }
  }

  // the camera: it arrives before it is sent anywhere else, it is back at the usual size when the game carries on, and it never turns or stops with a jerk
  { const cams = P.cues.filter((c) => c.cam); cams.forEach((c, i) => { const next = cams[i + 1]; if (c.zoom !== undefined && !(c.zoom >= 1 && c.zoom <= 3)) no('a zoom is from 1 to 3, and not', c.zoom); if (c.in > 0.05 && next && next.at < c.at + c.in - 0.001) no('the camera is sent somewhere else before it arrives, at', next.at.toFixed(1)); }); }
  for (const c of P.cues) if (c.home) { const z = F.at(P, c.at + 0.001).cam.zoom; if (z !== 1) no('goes home before the zoom is over, at', c.at.toFixed(1)); }
  const cuts = P.cues.filter((c) => (c.cam && !c.in) || c.room || c.view || c.clip).map((c) => c.at), moves = P.cues.filter((c) => (c.cam && c.in > 0.05) || c.home), jerks = new Set();
  for (const [VW, VH, top, low] of [[334, 234, 13, 40], [195, 390, 19, 64], [390, 180, 18, 48], [340, 200, 11, 34]]) for (const c of moves) {
    let was = null, speed = null; const step = 0.002;
    for (let s = Math.max(0, c.at - 0.02); s < Math.min(P.now, c.at + c.in + 0.02); s += step) {
      const N = F.at(P, s), q = N.shot && N.shot.room ? rooms[N.shot.room] : room, W2 = [...q.rows[0]].length * 16, H2 = q.rows.length * 16, home = (v, all, see) => Math.round(all <= see ? (all - see) / 2 : Math.max(0, Math.min(all - see, v)));
      if (N.shot && !N.shot.room) { was = speed = null; continue; } // nobody sees it
      if (cuts.some((k) => k > s - step && k <= s)) { was = speed = null; }
      const e = F.eye(N, { VW, VH, top, low, W: W2, H: H2, home: [home(15 * 16 + 8 - VW / 2, W2, VW), home(9 * 16 + 4 - VH / 2, H2, VH)] }), mid = [e.x + VW / e.zoom / 2, e.y + VH / e.zoom / 2, 200 / e.zoom];
      const now = was && mid.map((v, i) => (v - was[i]) / step); if (now && speed && Math.hypot(...now.map((v, i) => v - speed[i])) > 14) jerks.add(s.toFixed(1)); was = mid; speed = now;
    }
  }
  if (jerks.size) no('the camera jerks at', [...jerks].join(', '));

  // where everybody is, ten times a second
  const put = spec.put || {}, swap = { ...spec.was };
  let shot = null; const place = () => (shot && rooms[shot.room]) || room;
  const ground = (x, y) => { const now = place(), ch = now.rows[y] && [...now.rows[y]][x], as = turned[`${x},${y}`]; return ch === undefined ? null : W.legend[as || (now === room ? put : now.put)[`${x},${y}`] || swap[ch] || ch]; };
  let turned = {};
  const inside = (p) => p.x >= 0 && p.y >= 1 && p.x <= [...place().rows[0]].length - 1 && p.y <= place().rows.length - 1, told = new Set();
  let before = null;
  for (let t = 0; t <= P.dur; t += 0.1) {
    const N = F.at(P, t); turned = Object.fromEntries(N.cells.map((q) => [q.cell.join(), q.as])); shot = N.shot;
    if (shot && !shot.room) { before = null; continue; } // nobody in this scene is in the picture
    if (before && (before.shot || {}).at !== (shot || {}).at) before = null; // they are somewhere else now
    for (const p of N.people) {
      if (spec.cast[p.id].art || (p.look && p.look.sunk)) continue;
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
  console.log(`${spec.name}: ${P.dur.toFixed(1)} seconds, ${secs.length} lines (${secs.filter((b) => b.say.exact || b.say.heard || b.say.heart).length} word for word), ${Object.keys(spec.cast).length} people`);
}
console.log(`${Object.keys(SCENES).length} scenes, ${bad} problems${unheard ? `, and ${unheard} lines from recordings that are not on this computer` : ''}`); process.exitCode = bad ? 1 : 0;
