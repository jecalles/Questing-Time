// Every spell, every way, every moon; and that there are words for all of it.
// node tools/check-magic.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const box = { window: {} }; vm.createContext(box);
for (const f of ['magic.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), box, { filename: f });
const M = box.window.QT_MAGIC, W = box.window.QT_WORLD, words = W.magic; let bad = 0; const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const spells = Object.keys(M.SCHOOL), ways = Object.keys(M.WAYS), clauses = Object.keys(words.clauses);
// each way has two schools that suit it, and two that don't, so that no choice is the wrong one
for (const w of ways) { const f = spells.map((s) => M.fit(s, w)); if (f.filter((n) => n === 1).length !== 2 || f.filter((n) => n === -1).length !== 2) no(w, 'is not fair:', f.join(' ')); }
for (const s of M.SIGNS) if (M.SIGNS.filter((x) => x === s).length !== 2) no(s, 'should have two signs');
let easiest = 9, hardest = 0, casts = 0;
for (const s of spells) for (const w of ways) for (let sign = 0; sign < 12; sign++) for (let phase = 0; phase < 4; phase++) for (const plus of [false, true]) {
  const moon = { sign, phase }, dc = M.dc(s, w, moon, plus); casts++; easiest = Math.min(easiest, dc); hardest = Math.max(hardest, dc);
  if (phase === 0 && dc !== M.dc(s, w, null, plus)) no('a new moon changes', s);
}
if (easiest < 3 || hardest > 6) no('a cast can be DC', easiest, 'to', hardest);
// words
for (const w of ways) { const x = words.ways[w]; if (!x) { no('no words for', w); continue; } for (const k of ['name', 'text', 'miss']) if (!x[k]) no(w, 'has no', k); for (const s of spells) if (!x.how[s]) no(w, 'has no way to cast', s); }
const S0 = () => ({ flags: { way: 'derived', squirrel: 'Biscuit' }, quests: {}, items: {}, marks: {}, known: {}, heard: {}, align: {}, clock: 30, map: 'square', health: 1 });
const api = new Proxy({ has: () => false, unasked: () => [], name: 'Somebody' }, { get: (t, k) => t[k] || (() => {}) });
const flat = (list) => [].concat(list).flatMap((s) => (typeof s === 'function' ? flat(s(S0(), api) || []) : [s]));
for (const s of spells) {
  const sp = words.spells[s]; if (!sp) { no('no spell called', s); continue; }
  for (const k of ['name', 'text']) if (!sp[k]) no(s, 'has no', k);
  for (const k of ['person', 'thing', 'air']) { const got = sp[k] && flat(sp[k](S0(), api, { name: 'Somebody', plus: false })); if (!got || !got.some((x) => x && x.say)) no(s, 'has nothing to say at', k); }
  for (const c of clauses) if (!sp.clause[c]) no(s, 'has nothing for the clause', c);
}
for (const [id, on] of Object.entries(words.at)) {
  if (!W.npcs.some((n) => n.id === id) && !W.uses[id]) no('magic at', id, 'which is nobody and nothing');
  for (const [s, f] of Object.entries(on)) { if (!M.SCHOOL[s]) no(id, 'has a spell that does not exist:', s); const got = flat(f(S0(), api, { name: 'Somebody', plus: false })); if (!got.length) no(id, 'does nothing with', s); }
}
for (const n of W.npcs.filter((p) => p.party)) if (words.at[n.id]) no('the party are not to be cast at:', n.id);
console.log(`${spells.length} spells, ${ways.length} ways, ${casts} casts from DC ${easiest} to ${hardest}, ${Object.keys(words.at).length} people and things with an answer of their own, ${bad} problems`);
process.exitCode = bad ? 1 : 0;
