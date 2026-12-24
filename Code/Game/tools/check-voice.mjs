/*
 * Check voice.js against every line in the game: each comes out as something,
 * in the time there is for it, at a pitch and with a mouth that a person could have.
 *
 *   node Code/Game/tools/check-voice.mjs      # from the vault's folder
 *
 * It cannot tell you whether it sounds like somebody. Use your ears for that.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), src = ['world.js', 'heart.js'].map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
const load = (files) => { const box = { window: {}, console }; for (const f of files) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f }); return box.window; };
const { QT_VOICE: V, QT_WORLD: W } = load(['atlas.js', 'chart.js', 'score.js', 'voice.js', 'world.js', 'heart.js']);
let bad = 0, longest = 0, over = 0, said = 0;
const no = (...a) => { if (bad++ < 20) console.log('  ' + a.join(' ')); };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const lines = [...src.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1].replace(/\\(.)/g, '$1')).filter((t) => /[A-Za-z] [A-Za-z]|^[A-Z][a-z]+[.!?]$/.test(t));
const people = W.npcs.filter((n) => n.look), moods = ['calm', 'pleased', 'cross'];
lines.forEach((text, i) => {
  const n = people[i % people.length], who = V.who(hash(n.name), n.look.size, n.voice), room = V.room(text), P = V.plan(text, who, { room, mood: moods[i % 3] });
  said++; longest = Math.max(longest, P.dur); if (P.dur > room * 1.3 + 0.35) { over++; if (P.dur > room * 1.8 + 0.6) no('too long:', P.dur.toFixed(1), 's for', room.toFixed(1), JSON.stringify(text.slice(0, 60))); }
  if (!P.seg.length) no('silent:', JSON.stringify(text.slice(0, 60)));
  if (P.marks.some(([m, n], k) => k && (m < P.marks[k - 1][0] || n < P.marks[k - 1][1])) || V.reached(P, P.dur + 0.01) !== text.length || V.reached(P, 0) > 2) no('the words do not keep up with the voice:', JSON.stringify(text.slice(0, 60)));
  let t = 0;
  for (const s of P.seg) {
    if (![s.t, s.d, s.hz, s.to, s.v, ...s.form].every(Number.isFinite)) { no('not a number in', JSON.stringify(text.slice(0, 60))); break; }
    if (s.t < t - 1e-6) no('goes back on itself:', JSON.stringify(text.slice(0, 60))); t = s.t + s.d;
    if (s.hz < 45 || s.hz > 900) no(n.name, 'reaches', Math.round(s.hz), 'Hz in', JSON.stringify(text.slice(0, 60)));
    if (s.d < 0.04 || s.d > 0.4) no('a sound', s.d.toFixed(2), 's long in', JSON.stringify(text.slice(0, 60)));
    if (!(s.form[0] < s.form[1] && s.form[1] < s.form[2])) no('a mouth nobody has');
  }
  if (JSON.stringify(P) !== JSON.stringify(V.plan(text, who, { room, mood: moods[i % 3] }))) no('not the same twice:', JSON.stringify(text.slice(0, 60)));
});
// people who say something without being in the list of people ('A child', 'Mum'), whom the engine hands over with no voice of their own
const extras = [...new Set([...src.matchAll(/who: '((?:[^'\\\n]|\\.)+)'/g)].map((m) => m[1].replace(/\\(.)/g, '$1')))].filter((w) => !W.npcs.some((n) => n.name === w));
for (const w of extras) for (const own of [null, undefined]) try { if (!V.plan('Is it a tortoise?', V.who(hash(w), 'm', own)).seg.length) no(w, 'is silent'); } catch (e) { no(w, 'cannot speak:', e.message); }
if (!extras.length) no('found nobody outside the list of people, so this did not look properly');
const q = V.plan('Is it a tortoise?', V.who(9, 'm')).seg, a = V.plan('It is a tortoise.', V.who(9, 'm')).seg;
if (!(q[q.length - 1].hz > q[0].hz * 0.98 && a[a.length - 1].hz < a[0].hz)) no('a question should go up at the end, and an answer down');
console.log(`${said} lines, ${people.length} voices, the longest ${longest.toFixed(1)} s, ${over} a little over their time, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
