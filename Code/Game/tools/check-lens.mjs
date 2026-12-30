// Every way of filling the slots of the lens rig, from every way that it can begin.
// node tools/check-lens.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const box = { window: {} }; vm.runInNewContext(readFileSync(new URL('../lens.js', import.meta.url), 'utf8'), box);
const L = box.window.QT_LENS; let bad = 0; const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const ids = L.LENSES.map((l) => l.id), ways = [[]];
for (let i = 0; i < ways.length; i++) if (ways[i].length < L.SLOTS) for (const id of ids) if (!ways[i].includes(id)) ways.push([...ways[i], id]);
const seen = new Set();
for (let n = 0; n < 4; n++) {
  const from = L.begin(n); seen.add(String(from));
  const wins = ways.filter((w) => L.see(from, w).right), least = Math.min(...wins.map((w) => w.length));
  if (!wins.length) no('beginning', n, 'has no way to be put right'); else if (least < 2) no('beginning', n, 'needs only', least);
  for (const w of ways) if (!L.see(from, w).words || /undefined/.test(L.see(from, w).words)) no('nothing to say about', w);
  if (wins.some((w) => w.includes('no') || w.includes('wavy'))) no('beginning', n, 'can be won with a bad lens');
  // what is drawn is what is said: the top of the picture ends up where the words say that it does
  for (const w of ways) { const s = L.see(from, w); if (s.dark) continue; const [x, y] = L.put(s.m, [50, 0]), top = y === 0 ? 'up' : y === 100 ? 'down' : x > 50 ? 'right' : 'left';
    const said = /upside down/.test(s.words) ? 'down' : /to the right/.test(s.words) ? 'right' : /to the left/.test(s.words) ? 'left' : 'up';
    if (top !== said) no('from', n, 'with', w.join('+'), 'the top is', top, 'and the words say', said); }
  console.log(`beginning ${n}: ${L.see(from, []).words} ${wins.length} ways, at least ${least} lenses`);
}
if (seen.size !== 4) no('two beginnings are the same');
for (let n = -9; n < 9; n++) if (!L.begin(n)) no('no beginning for', n);
console.log(`${ways.length} ways to fill the slots, ${bad} problems`); process.exitCode = bad ? 1 : 0;
