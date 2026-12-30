/**
 * Check world.js and heart.js: can every map be walked, and does every citation exist?
 *
 *   node Code/Game/tools/check-world.mjs      # from the vault's folder
 *
 * Exits non-zero if anything is wrong.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const vault = join(here, '..', '..');
const [upstairs, below] = ['world.js', 'heart.js'].map((f) => readFileSync(join(here, f), 'utf8')), text = upstairs + below;
const box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
vm.runInNewContext(upstairs, box, { filename: 'world.js' });
vm.runInNewContext(below, box, { filename: 'heart.js' });
const W = box.window.QT_WORLD;

let bad = 0;
const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
// The rest of the game is never run here, so at least see that every file of it can be read.
for (const f of readdirSync(here).filter((n) => n.endsWith('.js'))) { try { new vm.Script(readFileSync(join(here, f), 'utf8'), { filename: f }); } catch (e) { no(f, 'will not start:', e.message); } }
// Two functions with one name at the same depth: the second quietly takes the place of the first.
{ const seen = new Set(); for (const [, f] of readFileSync(join(here, 'engine.js'), 'utf8').matchAll(/^  (?:async )?function (\w+)/gm)) { if (seen.has(f)) no('engine.js has two functions called', f); seen.add(f); } }
const AROUND = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const xy = (k) => k.split(',').map(Number);
const warps = Object.values(W.maps).flatMap((m) => Object.values(m.warps || {}));
// The trains put you down as well, and so does a curtain: fare('map', x, y), api.ride('map', x, y) and api.travel('map', x, y).
for (const k of text.matchAll(/(?:fares?|api\.ride|api\.travel)\('(\w+)', (\d+), (\d+)/g)) warps.push({ to: k[1], x: +k[2], y: +k[3] });

const ids = W.npcs.map((n) => n.id);
for (const id of Object.keys(W.asides)) if (!ids.includes(id)) no('there is something to ask', id, 'who is not anybody');
for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) no('two people have the id', id);

for (const [id, m] of Object.entries(W.maps)) {
  const h = m.rows.length, w = m.rows[0].length;
  const at = (x, y) => W.legend[(m.rows[y] || '')[x]];
  const solid = (x, y) => { const c = at(x, y); return !c || (c.solid && !(c.alt || []).some((a) => !a.solid)); }; // some open up later
  const inside = Object.entries(W.nights.people).filter(([, k]) => k.map === id).map(([who, k]) => ({ id: `${who} (at night)`, x: k.x, y: k.y }));
  const people = [...W.npcs.filter((n) => n.map === id), ...inside];
  for (const n of inside) if (people.some((p) => p !== n && p.x === n.x && p.y === n.y)) no(id, n.id, 'is on top of somebody');

  m.rows.forEach((r, y) => {
    if (r.length !== w) no(id, 'row', y, 'is the wrong length');
    [...r].forEach((ch, x) => {
      const c = W.legend[ch];
      if (!c) return no(id, `unknown tile "${ch}" at`, x, y);
      if (c.use === 'sign' && !(m.signs || {})[`${x},${y}`]) no(id, 'sign with no text at', x, y);
      if (c.use === 'door') { const d = (m.doors || {})[`${x},${y}`]; if (!d) no(id, 'door with nobody behind it at', x, y); else if (d !== 'missed' && !W.doors[d]) no(id, 'door to nobody in doors:', d); }
      if (c.use && c.use !== 'sign' && !W.uses[c.use]) no(id, 'nothing in uses for', c.use);
    });
  });
  for (const [k, use] of Object.entries(m.tread || {})) if (!W.uses[use]) no(id, 'nothing in uses for the step at', k); else if (solid(...xy(k))) no(id, 'a step on something solid at', k);
  if (m.plan) {
    const plan = (W.plans || {})[id];
    if (!plan) no(id, 'is drawn as you go, and is not in plans'); else if (!W.items[plan.item]) no(id, 'is drawn on an item that is not there:', plan.item);
  }
  for (const k of Object.keys(m.signs || {})) if ((at(...xy(k)) || {}).use !== 'sign') no(id, 'sign text with no sign at', k);
  for (const k of Object.keys(m.doors || {})) if ((at(...xy(k)) || {}).use !== 'door') no(id, 'somebody is behind a door that is not there, at', k);
  for (const [k, wp] of Object.entries(m.warps || {})) {
    if (!wp.rail && [m, W.maps[wp.to]].some((x) => x && (x.place || []).some((q) => (W.places[q] || {}).rail)) && m !== W.maps[wp.to]) no(id, 'exit at', k, 'walks to or from a place that is too far to walk to');
    const to = W.maps[wp.to];
    if (solid(...xy(k))) no(id, 'exit on a solid tile at', k);
    if (!to || !W.legend[to.rows[wp.y][wp.x]] || W.legend[to.rows[wp.y][wp.x]].solid) no(id, 'exit at', k, 'lands somewhere solid');
    else if ((to.warps || {})[`${wp.x},${wp.y}`]) no(id, 'exit at', k, 'lands on another exit');
  }
  for (const wp of warps) if (wp.to === id && solid(wp.x, wp.y)) no(id, 'somebody arrives on something solid at', wp.x, wp.y);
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
  for (const [who, k] of Object.entries(W.nights.people)) if (k.door && (W.npcs.find((n) => n.id === who) || {}).map === id) {
    const [x, y] = xy(k.door);
    if ((at(x, y) || {}).bump !== 'locked') no(id, who, 'has no door at', k.door); else if (!seen.has(`${x},${y + 1}`)) no(id, who, 'lives behind a door that cannot be reached');
  }
  const uses = {};
  m.rows.forEach((r, y) => [...r].forEach((ch, x) => { const u = (W.legend[ch] || {}).use; if (u) uses[u] = uses[u] || beside(x, y); }));
  for (const [u, ok] of Object.entries(uses)) if (!ok) no(id, u, 'cannot be reached');
}

// The map in your pack: every place is on the atlas, every mark is a place, every way in works.
const { QT_CHART: chart, QT_SCORE: score } = box.window;
for (const sheet of ['shire', 'city', 'heart']) chart.open(sheet);
for (const [id, p] of Object.entries(W.places)) {
  const at = chart.where(p);
  if (!at) { no('place', id, `is not in atlas.js as "${p.at}"`); continue; }
  const [x, y] = chart.toSheet(p.sheet, at), s = chart.size(p.sheet);
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) no('place', id, 'is off the edge of its sheet');
  if (!p.src && !p.made && !p.heart) no('place', id, 'says neither src nor made, nor heart');
  if (p.go) {
    const m = W.maps[p.go.map], c = m && W.legend[(m.rows[p.go.y] || '')[p.go.x]];
    if (!c || c.solid) no('place', id, 'arrives somewhere solid');
    else if ((m.warps || {})[`${p.go.x},${p.go.y}`]) no('place', id, 'arrives on an exit');
    else if (!m.place.includes(id)) no('place', id, 'arrives on a map that is not marked as it');
    if (W.npcs.some((n) => n.map === p.go.map && n.x === p.go.x && n.y === p.go.y)) no('place', id, 'arrives on top of somebody');
  }
}
// Walk off the left of a map, and you should be going west.
for (const [id, m] of Object.entries(W.maps)) for (const [k, wp] of Object.entries(m.warps || {})) {
  const [a, b] = [m, W.maps[wp.to]].map((q) => q.outdoor && (q.place || []).map((r) => W.places[r]).find((r) => r && r.sheet === 'shire')), x = xy(k)[0], side = x === 0 ? -1 : x === m.rows[0].length - 1 ? 1 : 0;
  if (!a || !b || !side || wp.rail) continue;
  const [p, q] = [chart.where(a), chart.where(b)], dx = q[0] - p[0];
  if (Math.abs(dx) > Math.abs(q[1] - p[1]) && Math.sign(dx) !== side) no(id, 'exit at', k, `goes ${side < 0 ? 'west' : 'east'}, and ${wp.to} is the other way`);
}
// It is a shire, and there are others (Lore/Map Data.md). Only a logged quote may call it "the Shire".
text.split('\n').forEach((l, i) => { if (/\bthe shire\b/i.test(l.replace(/quote\('(?:[^'\\]|\\.)*'/g, ''))) no('line', i + 1, 'says "the Shire"'); });
for (const [id, m] of Object.entries(W.maps)) {
  for (const k of m.place || ['(none)']) if (!W.places[k]) no(id, 'is marked as a place that does not exist:', k);
  if (m.music !== null && !score.tunes[m.music]) no(id, 'has no tune called', m.music);
  if (!score.places[m.amb]) no(id, 'has no background called', m.amb);
}
for (const k of text.matchAll(/mark: \[([^\]]*)\]/g)) for (const id of k[1].match(/\w+/g) || []) if (!W.places[id]) no('a mark names no place:', id);

// Asking: every subject and every answer is real, and somebody can teach you each one.
const taught = new Set();
for (const k of text.matchAll(/learn: \[([^\]]*)\]/g)) for (const id of k[1].match(/\w+/g) || []) { taught.add(id); if (!W.topics[id]) no('nothing to learn called', id); }
for (const id of Object.keys(W.topics)) {
  if (W.places[id]) no('subject', id, 'has the same name as a place');
  if (!taught.has(id)) no('subject', id, 'is never learned');
  if (!W.npcs.some((n) => n.about && n.about[id])) no('subject', id, 'is known to nobody');
}
let answers = 0;
for (const n of W.npcs) {
  if (n.about && !n.shrug) no(n.id, 'has no shrug');
  for (const [id, a] of Object.entries(n.about || {})) {
    answers++;
    if (!W.topics[id] && !W.places[id]) no(n.id, 'is asked about something that does not exist:', id);
    if (!a.src && !a.made && !a.heart && !(a.steps || []).some((s) => s.quote)) no(n.id, 'on', id, 'says neither src nor made');
    if (typeof a.say === 'function') for (const n2 of [0, 99]) {
      // a new game, and one where everything is finished and everybody likes you
      const S = { flags: {}, items: {}, marks: {}, known: {}, quests: Object.fromEntries(Object.keys(W.quests).map((q) => [q, n2])), align: Object.fromEntries(Object.keys(W.factions).map((f) => [f, Math.min(n2, 4)])) };
      const got = a.say(S, { has: () => !!n2 });
      if (!Array.isArray(got) || !got.length || got.some((s) => typeof s !== 'string')) no(n.id, 'on', id, 'has nothing to say in some games');
    }
    if (!a.steps && typeof a.say !== 'function' && !(Array.isArray(a.say) && a.say.length)) no(n.id, 'on', id, 'has nothing to say');
  }
}

// The party: only narration, words their player has passed, or words that are in the log they cite.
const plain = (s) => s.replace(/\]\([^)]*\)/g, ']').replace(/[[\]*]/g, '').replace(/\s+/g, ' ');
let quotes = 0;
for (const n of W.npcs.filter((p) => p.party)) {
  const walkSteps = (list) => {
    for (const s of [].concat(list)) {
      if (typeof s === 'function') for (const met of [false, true]) walkSteps(s({ flags: { ['met:' + n.id]: met } }, {}));
      else if (s.say !== undefined) {
        if (s.quote) { quotes++; if (!existsSync(join(vault, s.src)) || !plain(readFileSync(join(vault, s.src), 'utf8')).includes(s.say.replace(/\.$/, ''))) no(n.id, 'is quoted, but it is not in', s.src + ':', s.say); } else if (s.who !== '' && !s.approved) no(n.id, 'says something nobody has passed:', s.say);
      }
      for (const o of s.menu || []) walkSteps(o.then || []);
      walkSteps(s.then || []); walkSteps(s.else || []);
    }
  };
  walkSteps(n.talk); if (n.shrug) walkSteps(n.shrug);
  for (const a of Object.values(n.about || {})) { if (!a.steps) no(n.id, 'needs steps, not say, in about'); else walkSteps(a.steps); }
}

// Small talk belongs to somebody, has a line for every kind of weather there is, and never to the party.
for (const [id, set] of Object.entries(W.smalltalk.lines)) {
  const n = W.npcs.find((p) => p.id === id);
  if (!n) { no('small talk for nobody:', id); continue; }
  if (n.party) no(id, 'should not have small talk');
  for (const k of ['rain', 'storm', 'wind', 'snow']) if (!set[k]) no(id, 'has nothing to say about', k);
}

// Where people go at night, and what they are called: only people who were made up, and everybody has something to say.
const vaultText = [];
const readAll = (dir) => { for (const f of readdirSync(dir, { withFileTypes: true })) { if (f.name.startsWith('.') || ['Cartographer', 'Game'].includes(f.name)) continue; const p = join(dir, f.name); if (f.isDirectory()) readAll(p); else if (f.name.endsWith('.md')) vaultText.push(f.name, readFileSync(p, 'utf8')); } };
readAll(vault); const canon = vaultText.join('\n');
for (const [id, k] of Object.entries(W.nights.people)) {
  const n = W.npcs.find((p) => p.id === id);
  if (!n) { no('a night for nobody:', id); continue; }
  if (n.party || new RegExp(`\\b${n.name}\\b`).test(canon) && /[A-Z]\w+ [A-Z]/.test(n.name)) no(id, 'is in the vault, and must not be moved');
  if (!k.gone && !(k.say || []).length) no(id, 'has nothing to say at night');
  if (!k.gone && !k.door && !W.maps[k.map]) no(id, 'goes nowhere at night');
}
const called = new Set(W.npcs.map((n) => n.name));
for (const [id, k] of Object.entries(W.names.people)) {
  const n = W.npcs.find((p) => p.id === id);
  if (!n) { no('a name for nobody:', id); continue; }
  if (n.party || !n.about) no(id, 'cannot be asked for a name');
  if (!k.name && !k.not) no(id, 'neither tells you nor refuses');
  const canonical = k.name && n.codex === k.name; // somebody from the vault in disguise: their own job says the name
  if (canonical ? !text.includes(`S.heard['name:${id}'] = 1`) : k.name && !(k.say || []).length) no(id, 'does not say it');
  if (k.when && !k.not) no(id, 'has nothing to say until then');
  if (!k.name || canonical) continue;
  if (called.has(k.name)) no(id, 'has the same name as somebody:', k.name);
  called.add(k.name);
  for (const w of k.name.split(' ')) if (new RegExp(`\\b${w}\\b`).test(canon)) no(id, 'has a name that is in the vault:', w);
}

// A place that changes does it when something in a script sets the flag, and says something different afterwards.
for (const [id, p] of Object.entries(W.places)) if (p.later && typeof p.later !== 'function') {
  if (!text.includes(`flags.${p.later.flag} = true`)) no('place', id, 'waits for a flag that nothing sets:', p.later.flag);
  for (const k of ['name', 'text', 'way']) if (p.later[k] && p.later[k] === p[k]) no('place', id, 'has the same', k, 'afterwards');
}
// And if you did it yourself, it has to go on your map in ink, because there is nowhere to stand that would do it.
if (!W.places.bridge.later || !W.places.bridge.later.ink) no('the bridge stays broken on the map');

// Conditions in scripts name real factions and real jobs.
for (const k of text.matchAll(/\.align\.(\w+)/g)) if (!W.factions[k[1]]) no('a condition names a faction that does not exist:', k[1]);
for (const k of text.matchAll(/api\.shift\('(\w+)'/g)) if (!W.factions[k[1]]) no('a script changes a faction that does not exist:', k[1]);
for (const n of W.npcs) if (n.faction && !W.factions[n.faction]) no(n.id, 'belongs to a faction that does not exist:', n.faction);
for (const k of text.matchAll(/\.quests\.(\w+)/g)) if (!W.quests[k[1]]) no('a condition names a job that does not exist:', k[1]);

// Every stage of a job that is under way has somewhere to put a flag on the map, however much of the stage is done.
for (const [id, q] of Object.entries(W.quests)) {
  const l = W.leads[id] || [];
  if (l.length !== q.stages.length) no('job', id, 'has', q.stages.length, 'stages, but leads for', l.length);
  if (l[0] || l[l.length - 1]) no('job', id, 'has a flag before it starts, or after it is done');
  l.slice(1, -1).forEach((to, i) => {
    if (typeof to !== 'function') { if (![].concat(to).length || [].concat(to).some((p) => !W.places[p])) no('job', id, 'stage', i + 1, 'has a flag nowhere:', to); return; }
    const names = [...new Set([...text.matchAll(/'((?:fed|hand|pet|fits):\w+)'/g)].map((k) => k[1]).concat(['eager', 'polite', 'dark', 'pickles', 'grudge'].map((k) => 'fed:' + k), 'hand:decimal', 'hand:blink', 'hand:later', 'wrenUp'))];
    for (let n = 0; n < 400; n++) { // any mixture of what could be done by then. A stage that is all done has moved on, so nothing left is only wrong when something is
      const flags = Object.fromEntries(names.filter(() => Math.random() < n / 400).map((k) => [k, true])), marks = Object.fromEntries(['well', 'bills', 'oldest', 'library', 'manor'].filter(() => Math.random() < 0.5).map((k) => [k, Math.random() < 0.8 ? 'ink' : 'off']));
      const got = [].concat(to({ flags, marks, items: {}, quests: { [id]: i + 1 } })).filter(Boolean);
      if (got.some((p) => !W.places[p])) { no('job', id, 'stage', i + 1, 'has a flag nowhere:', got); break; }
      const over = id === 'petition' && flags['pet:west'] && flags['pet:north'], few = id === 'blank' && Object.values(marks).length === 5;
      if (!got.length && !over && !few) { no('job', id, 'stage', i + 1, 'has no flag with', Object.keys(flags).join(' ')); break; }
    }
  });
}
for (const id of Object.keys(W.leads)) if (!W.quests[id]) no('flags for a job that does not exist:', id);
for (const [id, p] of Object.entries(W.places)) if (p.go && !W.maps[p.go.map].place.includes(id)) no(id, 'can be fast travelled to, but its `go` lands somewhere else');
for (const [id, p] of Object.entries(W.places)) if (!!p.rail !== !!p.line) no(id, 'needs both `rail` and `line`, or neither');
for (const [id, p] of Object.entries(W.places)) if (p.survey && p.go && W.places[W.maps[p.go.map].place[0]].survey) no(id, 'is not on the map, and neither is what it is part of');

// Everything that a tile says is standing on it has been drawn, and everything drawn in frames says how fast it moves. Without that it isn't drawn at all.
{
  const [art, deep] = ['art.js', 'heartart.js'].map((f) => readFileSync(join(here, f), 'utf8')), paint = art + deep, speeds = art.match(/const MOVES = \{([\s\S]*?)\};/)[1] + deep.match(/PACE = \{([\s\S]*?)\}/)[1];
  const drawn = (name) => new RegExp(`['.\\s{]${name}\\b`).test(paint) || (/\d$/.test(name) && paint.includes(`'${name.replace(/\d$/, '')}' + `)); // some are drawn five at a time, and are numbered
  for (const [ch, l] of Object.entries(W.legend)) for (const t of [l, ...(l.alt || [])]) for (const k of ['o', 'over']) if (t[k] && !drawn(t[k])) no('tile', ch, 'has a', t[k], 'on it, and nobody has drawn one');
  for (const [, name] of paint.matchAll(/(?:moving|heaped)\('(\w+)'/g)) if (!new RegExp(`\\b${name}:`).test(speeds)) no(name, 'is drawn in frames, but is not in MOVES');
}

// The Codex names its pictures by page. codex.js is made again after each session, so a page can go or change its name.
vm.runInNewContext(readFileSync(join(here, 'codex.js'), 'utf8'), box);
const pages = [...box.window.QT_CODEX.places, ...box.window.QT_CODEX.people].map((e) => e.name);
for (const name of Object.keys(W.emblems)) if (!pages.includes(name)) no('an emblem for a page that is not in the Codex:', name);

// Failing a check costs something, and it says how
for (const f of ['world.js', 'heart.js']) for (const k of readFileSync(join(here, f), 'utf8').matchAll(/\b(?:check: \{ stat|rune: \{(?=[^}]*\bdc:))[^}]*\}?/g)) if (!/hurt: '/.test(k[0])) no('a check that does not say how it hurts:', k[0].slice(0, 110));

// Every page we cite has to be there, and so does the heading, because John moves things about
const slug = (s) => s.replace(/^#+ /, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const cites = new Set([...text.matchAll(/src: (?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g)].map((k) => (k[1] || k[2]).replace(/\\'/g, "'"))), cited = new Set([...cites].map((k) => k.split('#')[0]));
for (const f of cited) if (!existsSync(join(vault, f))) no('cited but not in the vault:', f);
for (const k of cites) { const [f, at] = k.split('#'); if (at && existsSync(join(vault, f)) && !readFileSync(join(vault, f), 'utf8').split('\n').some((l) => /^#+ /.test(l) && slug(l) === at)) no('cited, but there is no such heading:', k); }

console.log(`${Object.keys(W.maps).length} maps, ${W.npcs.length} people, ${answers} answers, ${quotes} quotes checked, ${cited.size} vault pages cited, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
