/**
 * Check heart.js: do Medulla, Pamplemouse and Ynneth only say what they said?
 *
 *   node Code/Game/tools/check-heart.mjs                               # from the vault's folder
 *   QT_HEART_TEXT="…/The Drowning Heart.txt" node Code/Game/tools/check-heart.mjs
 *
 * The three of them belong to the people who played them. Everything that they say has to be
 * marked `drowned: true`, and with the book to hand each line is looked up in it, word for word.
 * The book isn't in the vault, so without it the lines are counted, and not looked up.
 * It also sees that every `heart:` names a chapter, and that every letter can be delivered.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const W = box.window.QT_WORLD, { LETTERS, VIRTUES } = box.window.QT_HEART;
let bad = 0;
const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };

const file = process.env.QT_HEART_TEXT, plain = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+/g, ' ');
if (file && !existsSync(file)) no('there is no book at', file);
const book = file && existsSync(file) ? plain(readFileSync(file, 'utf8')) : null;

const THREE = ['medulla', 'pamplemouse', 'ynneth'], lines = new Set();
// Every way that a conversation can go, before and after everything has happened.
const games = [0, 1, 99].flatMap((n) => [false, true].map((met) => ({ flags: Object.fromEntries(THREE.map((id) => ['met:' + id, met])), items: {}, marks: {}, known: {}, quests: Object.fromEntries(Object.keys(W.quests).map((q) => [q, n])) })));
const api = new Proxy({}, { get: () => () => false });
const walk = (id, list, S) => {
  for (let s of [].concat(list)) {
    if (typeof s === 'function') { walk(id, s(S, api) || [], S); continue; }
    if (s.say !== undefined && s.who !== '') {
      if (!s.drowned) no(id, 'says something that is not marked as from the book:', s.say);
      if (!s.heart) no(id, 'says something, and it does not say which chapter:', s.say);
      if (book && !book.includes(plain(s.say))) no(id, 'never said this in the book:', s.say);
      lines.add(id + s.say);
    }
    for (const o of s.menu || []) walk(id, o.then || [], S);
    walk(id, s.then || [], S); walk(id, s.else || [], S);
  }
};
for (const id of THREE) {
  const n = W.npcs.find((p) => p.id === id);
  if (!n || !n.drowned) { no(id, 'is not there, or is not marked as somebody who was played'); continue; }
  if (n.about || n.shrug || W.asides[id] || W.smalltalk.lines[id] || (W.nights.people[id])) no(id, 'has been given something else to say');
  for (const S of games) walk(id, n.talk, structuredClone(S));
}
const text = readFileSync(join(here, 'heart.js'), 'utf8'), marks = [...text.replace(/^\/\*[\s\S]*?\*\//, '').matchAll(/heart: '([^']*)'/g)].map((k) => k[1]);
for (const m of new Set(marks)) if (!/^(chapter ([1-9]|1[0-3])|the epilogue|the table)$/.test(m)) no('no such chapter:', m);
for (const [k, [, who]] of Object.entries(LETTERS)) if (!W.npcs.some((n) => n.id === who)) no('the letter', k, 'is for nobody:', who);

// Whatever order you do things in, all six of the stones can be lit by jobs that are down there.
const over = { flags: {}, quests: Object.fromEntries(Object.entries(W.quests).map(([id, q]) => [id, q.stages.length - 1])) }, start = { flags: {}, quests: {} };
for (const v of VIRTUES.slice(1)) { if (!v[1](over)) no('nothing lights the stone for', v[0]); if (v[1](start)) no('the stone for', v[0], 'lights by itself'); }

console.log(`${lines.size} lines from people who were played, ${book ? 'all looked up in the book' : 'not looked up: set QT_HEART_TEXT to the book'}, ${marks.length} marks, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
