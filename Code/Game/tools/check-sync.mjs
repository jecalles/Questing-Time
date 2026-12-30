/**
 * Try carrying on from another device, with lines that drop:
 *
 *   (cd Code/Game && npm install)          # once, for a Postgres to try it on
 *   node Code/Game/tools/check-sync.mjs
 *
 * It runs sync.js and save.js as several browsers would, against the real
 * api/save.mjs, with a database in memory. Nothing goes on the internet.
 */
import { readFileSync } from 'node:fs';
import { randomFillSync } from 'node:crypto';
import vm from 'node:vm';

delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL; // never the real one
const { POST, newCode, tidyCode } = await import('../api/save.mjs'), { ask, ready } = await import('../api/_db.mjs');
if (!(await ready())) { console.log('No database to try it on. Run `npm install` in Code/Game first.'); process.exit(1); }

let bad = 0; const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const same = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) no(`${what}: got ${JSON.stringify(a)}, not ${JSON.stringify(b)}`); };
const code = ['save.js', 'sync.js'].map((f) => new vm.Script(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), { filename: f }));
const call = (body, from = '1.1.1.1', extra = {}) => POST(new Request('http://x/api/save', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { host: 'x', 'x-forwarded-for': from, ...extra } }));

/** A browser. `line` is 'up', 'down' (nothing leaves) or 'deaf' (it gets there, and the answer does not). */
function device(from) {
  const kept = {}, d = { line: 'up', kept }, localStorage = { getItem: (k) => kept[k] ?? null, setItem(k, v) { kept[k] = String(v); }, removeItem(k) { delete kept[k]; } };
  const box = { window: { addEventListener() {} }, localStorage, performance, console, crypto: { getRandomValues: (a) => randomFillSync(a) }, setTimeout: () => 1, clearTimeout() {},
    fetch: async (u, o) => { const line = typeof d.line === 'function' ? d.line() : d.line; if (line === 'down') throw new Error('no line'); const r = await call(o.body, from); if (line === 'deaf') throw new Error('no answer'); return r; } };
  vm.createContext(box); for (const s of code) s.runInContext(box);
  d.sync = box.window.QT_SYNC; d.keep = box.window.QT_SAVE; d.sync.on((k) => { d.clash = k; });
  d.save = () => d.keep.read();
  d.start = (name, hero) => { d.keep.write({ v: 1, hero, name, heard: {}, days: {}, quests: {}, n: 0 }); d.sync.wrote(); };
  d.play = (secs, more = {}) => { const s = d.save(); s.n += 1; s.days['2026-12-26'] = (s.days['2026-12-26'] || 0) + secs; Object.assign(s.heard, more); d.keep.write(s); d.sync.wrote(); };
  d.look = async (which = 'there') => { const k = await d.sync.check(); if (k.what === 'newer') d.sync.take(k); else if (k.what === 'both') { if (which === 'there') d.sync.take(k); else await d.sync.keep(k); } d.clash = null; return k.what; };
  return d;
}
const time = (d) => d.save().days['2026-12-26'] || 0;

// Codes: three syllables, forgiving about how they are typed, and never rude.
for (let i = 0; i < 20000; i++) { const c = newCode(); if (tidyCode(c) !== c || /nig|fag|rape|nazi|puta/.test(c)) { no('a bad code:', c); break; } }
same([tidyCode(' Ba-Ru da'), tidyCode('barud'), tidyCode('bbruda'), tidyCode(7), tidyCode('barudaba')], ['baruda', null, null, null, null], 'tidying codes');

// The ordinary way: play here, carry on there, come back.
const a = device('1.1.1.1'), b = device('2.2.2.2');
a.start('Moss', 'herooooo1'); await a.sync.push(); const mine = a.sync.code();
if (tidyCode(mine) !== mine) no('no code after the first save'); same(a.sync.state(), 'kept', 'after the first save');
a.play(300); await a.sync.push();
same(await b.sync.join(mine.toUpperCase()), 'ok', 'joining'); same(b.save(), a.save(), 'what arrived');
b.play(600); await b.sync.push();
same(await a.look(), 'newer', 'coming back'); same(time(a), 900, 'time after coming back'); same(await a.look(), 'same', 'looking again');

// Somebody carries on while this page is open: it is told, and there is nothing to choose if it has done next to nothing.
b.play(200); await b.sync.push(); a.play(30, { 'film:envelope': 1 }); await a.sync.push();
same(a.clash && a.clash.what, 'newer', 'a small clash'); a.sync.take(a.clash); a.clash = null; same(a.save().heard['film:envelope'], 1, 'a scene seen on either one'); same(time(a), 1100, 'time after a small clash');
await a.sync.push(); same(await b.look(), 'newer', 'the other one'); same(b.save().heard['film:envelope'], 1, 'the scene, on the other one');

// Both have really been played. You choose, and what you did not choose is still on the server.
b.play(500); await b.sync.push(); a.line = 'down'; a.play(700); await a.sync.push(); a.line = 'up'; const theirs = time(b), ours = time(a);
let k = await a.sync.check(); same(k.what, 'both', 'two real games'); await a.sync.keep(k); same(time(a), Math.max(ours, theirs), 'time after choosing this one');
same(await b.look(), 'newer', 'the one that was not chosen'); same(b.save().n, a.save().n, 'the one that was chosen');
if (!(await ask("SELECT save FROM copies WHERE why = 'lost'")).some((r) => JSON.parse(r.save).days['2026-12-26'] === theirs)) no('the save that was not chosen has gone');

// Answers that never come: no second player, and nothing to choose between.
const c = device('3.3.3.3'); c.line = 'deaf'; c.start('Pip', 'herooooo2'); await c.sync.push(); same(c.sync.code(), null, 'with no answer'); c.play(400); c.line = 'up'; await c.sync.push(); await c.sync.push();
same((await ask("SELECT count(*)::int AS n FROM heroes WHERE hero = 'herooooo2'"))[0].n, 1, 'players made'); const pip = c.sync.code();
same(await c.look(), 'same', 'after that'); same(JSON.parse((await ask("SELECT save FROM heroes WHERE hero = 'herooooo2'"))[0].save).days['2026-12-26'], 400, 'and it all arrived');
c.play(500); c.line = 'deaf'; await c.sync.push(true); c.line = 'up'; c.play(10); same(await c.look(), 'same', 'a goodbye with no answer'); await c.sync.push(); same(await c.look(), 'same', 'and after it');
c.play(500); await Promise.all([c.sync.push(), c.sync.push(true)]); same(await c.look(), 'same', 'two at the same moment');

// Somebody new, on a device that had somebody: nobody is lost, and nobody is replaced before the server has them.
const d = device('4.4.4.4'); d.start('Fern', 'herooooo3'); d.line = 'down'; same(await d.sync.join(pip), 'lost', 'joining with no line'); same(d.save().name, 'Fern', 'who is still here');
d.line = 'up'; same(await d.sync.join(pip), 'ok', 'joining'); same(d.save().name, 'Pip', 'who is here now'); same((await ask("SELECT count(*)::int AS n FROM heroes WHERE hero = 'herooooo3'"))[0].n, 1, 'Fern, on the server');
d.start('Bramble', 'herooooo4'); await d.sync.push(); same(await c.look(), 'newer', 'a new adventurer'); same(c.save().name, 'Bramble', 'on the other device'); same((await ask("SELECT count(*)::int AS n FROM heroes WHERE hero = 'herooooo2'"))[0].n, 1, 'Pip, on the server');
d.start('Nettle', 'herooooo5'); c.play(5); await c.sync.push(); await d.sync.push(); same(d.clash && d.clash.what, 'both', 'a new adventurer and an old one'); await d.look('here');

// A new code signs the others out.
same(await d.sync.recode(), 'ok', 'a new code'); if (d.sync.code() === pip) no('the code is the same'); c.play(5); await c.sync.push(); same([c.sync.state(), c.sync.code()], ['out', null], 'the other device');
same(await c.sync.join(pip), 'wrong', 'the old code'); same(await c.sync.join(d.sync.code()), 'ok', 'the new code'); same(c.save().name, 'Nettle', 'who came');

// Guessing. Wrong codes run out, even all at once, and the right one does not help after that.
const token = (n) => String(n).padStart(48, '0'), tries = await Promise.all(Array.from({ length: 60 }, (_, i) => call({ do: 'join', token: token(i), code: 'zuzuzu' }, '6.6.6.6').then((r) => r.status)));
same(tries.filter((s) => s === 404).length, 20, 'guesses that were looked at'); same((await call({ do: 'join', token: token(99), code: d.sync.code() }, '6.6.6.6')).status, 429, 'the right code after too many wrong ones');
for (let i = 0; i < 40; i++) if ((await call({ do: 'join', token: token(200 + i), code: d.sync.code() }, '7.7.7.7')).status !== 200) { no('right codes run out'); break; }

// What it will not take.
const good = { do: 'put', token: token(1), rev: 1, hero: 'herooooo1', mark: 'markmark', save: JSON.stringify({ v: 1, name: 'x', hero: 'herooooo1' }) };
for (const [what, body, status, extra] of [['nonsense', 'x', 400], ['nothing', 'null', 400], ['another question', { ...good, do: 'constructor' }, 400], ['no token', { ...good, token: 'x' }, 400], ['somebody unknown', good, 401], ['a save that is not one', { ...good, save: '{}' }, 400],
  ['somebody else\'s name on it', { ...good, hero: 'herooooo2' }, 400], ['something enormous', { ...good, save: 'x'.repeat(200000) }, 413], ['a long one', { ...good, save: JSON.stringify({ v: 1, name: 'x', hero: 'herooooo1', x: 'y'.repeat(61000) }) }, 400], ['another site', good, 403, { origin: 'http://elsewhere' }], ['half a revision', { ...good, rev: 1.5 }, 400]]) same((await call(body, '8.8.8.8', extra)).status, status, what);
const odd = device('9.9.9.9'); odd.start('Half \ud83d', 'herooooo6'); await odd.sync.push(); same(odd.sync.state(), 'kept', 'half an emoji and a nought'); 
if (JSON.stringify(await ask('SELECT token FROM devices')).includes(odd.sync.peek().token)) no('a token is kept as it is');

// Three devices, one player, and a line that cannot be trusted: at the end they all have the same game.
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const three = [device('10.0.0.1'), device('10.0.0.2'), device('10.0.0.3')]; three[0].start('Sorrel', 'herooooo7'); await three[0].sync.push(); for (const t of three.slice(1)) same(await t.sync.join(three[0].sync.code()), 'ok', 'joining');
for (const t of three) t.line = () => { const r = rnd(); return r < 0.15 ? 'down' : r < 0.3 ? 'deaf' : 'up'; };
let most = 0;
for (let i = 0; i < 400; i++) {
  const t = three[Math.floor(rnd() * 3)], r = rnd();
  if (r < 0.45) { t.play(1 + Math.floor(rnd() * 200)); most = Math.max(most, time(t)); } else if (r < 0.75) { await t.sync.push(r < 0.5); if (t.clash) await t.look(rnd() < 0.5 ? 'here' : 'there'); } else await t.look(rnd() < 0.5 ? 'here' : 'there');
}
for (const t of three) t.line = 'up';
for (let i = 0; i < 3; i++) for (const t of three) { await t.look(); await t.sync.push(); await t.sync.push(); }
for (const t of three.slice(1)) same(t.save(), three[0].save(), 'three devices at the end'); for (const t of three) same(t.sync.state(), 'kept', 'three devices at the end');
const copies = (await ask("SELECT count(*)::int AS n FROM copies WHERE hero = 'herooooo7'"))[0].n; if (copies > 61) no('too many copies:', copies);
console.log(`400 turns on three devices, ${copies} copies kept, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
