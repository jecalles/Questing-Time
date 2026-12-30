/**
 * Try the service that players hear each other through, with awkward players:
 *
 *   node Code/Game/tools/check-here.mjs
 *
 * It runs api/here.mjs with its own memory, so nothing goes on the internet.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { POST, clean, plain } from '../api/here.mjs';

let bad = 0;
const no = (...a) => { bad++; console.log(...a); }, same = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) no(what, 'gave', JSON.stringify(a), 'not', JSON.stringify(b)); };
const box = { window: { addEventListener() {} }, document: { addEventListener() {} } };
vm.runInNewContext(readFileSync(new URL('../here.js', import.meta.url), 'utf8'), box);
const page = box.window.QT_HERE.plain;

// What is typed: the service and the page must agree, and neither lets through what could break a bubble.
for (const [from, to] of [
  ['hello', 'hello'], ['  two   words \n here ', 'two words here'], ['', ''], ['   ', ''], [null, ''], [{ a: 1 }, ''], [12, ''],
  ['<b onclick=x>hi</b>', '<b onclick=x>hi</b>'], // it is only ever written as text, so this is just an odd thing to say
  ['a\u202Eb\u200Bc\u0000d', 'a b c d'], ['e' + '\u0301'.repeat(40), 'é\u0301\u0301'], ['🐿️ ok', '🐿️ ok'], ['x'.repeat(300), 'x'.repeat(80)], ['🐿'.repeat(90), '🐿'.repeat(80)], ['Привет, 你好', 'Привет, 你好'],
]) { same(plain(from), to, `the service, with ${JSON.stringify(from)},`); same(page(from), plain(from), `the page, with ${JSON.stringify(from)},`); }

// Who has just come in: told once, and not again when they load the page again or look at another tab.
const door = box.window.QT_HERE.door(), min = 60000, moss = { id: 'a', n: 'Moss', r: 'human', o: { hair: 1 } }, fern = { id: 'b', n: 'Fern', r: 'human', o: { hair: 1 } };
const names = (...a) => door(...a).map((q) => q.n);
same(names([moss], true, 0), [], 'the first answer');
same(names([moss, fern], false, 5000), ['Fern'], 'somebody new');
same(names([moss, fern], false, 10000), [], 'the same two again');
same(names([moss], false, min), [], 'somebody leaving');
same(names([moss, { ...fern, id: 'c' }], false, 2 * min), [], 'somebody loading the page again');
same(names([moss, { ...fern, id: 'd', o: { hair: 2 } }], false, 3 * min), ['Fern'], 'somebody else with the same name');
same(names([moss], false, 9 * min), [], 'somebody who has stood still for a long time');
same(names([moss, { ...fern, id: 'e' }], false, 15 * min), ['Fern'], 'somebody back after a long time');
same(names([moss, { ...fern, id: 'f', n: 'Pip' }], true, 16 * min), [], 'whoever came while you were away');

const me = { m: 'square', r: 'human', n: 'Pip', x: 3, y: 4, d: 1 };
same(clean({ ...me, w: [[1, 'one'], [2, 'two'], [3, 'three'], [4, 'four']] }).w, [[2, 'two'], [3, 'three'], [4, 'four']], 'four lines at once');
same(clean({ ...me, w: ['x', [1], [2, ''], [-5, 'odd']] }).w, [[0, 'odd']], 'broken lines');
same(clean({ ...me, w: 'x', t: 'yes' }).w, undefined, 'a line that is not a list');

// A chit to everybody: the last two, and cleaned in the same way.
same(clean({ ...me, c: [[1, 'one'], [2, 'two'], [3, ' thr\u202Eee ']] }).c, [[2, 'two'], [3, 'thr ee']], 'three chits at once');
for (const c of ['x', [], ['x', [1], [2, '']], { length: 1 }]) same(clean({ ...me, c }).c, undefined, 'a chit that is not one');

// The fight in the arena: whole numbers, and no more of them than a fight has.
const claim = [5, 1, 77, 2, 99, Array(18).fill(1), Array(4).fill(1)];
same(clean({ ...me, a: claim }).a, claim, 'an honest fight');
same(clean({ ...me, a: [...claim, 1] }).a, [...claim, 1], 'an honest piano');
same(clean({ ...me, a: [5, 1, 77, 2, 99, Array(900).fill(1), Array(900).fill('x')] }).a.map((k) => (k.length === undefined ? k : k.length)), [5, 1, 77, 2, 99, 44, 120], 'a fight that is far too long');
for (const a2 of ['x', [], [1, 2, 3, 4, 5, 6, 7], { length: 7 }]) same(clean({ ...me, a: a2 }).a, undefined, 'a fight that is not one');

// Who you have set out with: four whole numbers, and one of them may be a no.
same(clean({ ...me, u: [5, 77, -9, 1250] }).u, [5, 77, -9, 1250], 'an honest company');
same(clean({ ...me, u: [5, 'x', 1.5, 1e12] }).u, [5, 0, 0, 0], 'a company of nonsense');
for (const u of ['x', [], [1, 2, 3], { length: 4 }]) same(clean({ ...me, u }).u, undefined, 'a company that is not one');

// The Feast Week table, and a plate with no end to it.
const plate = [2, 77, 0, 5, 1, 0, 4, 2, 1, 0, [1, 4, 1]];
same(clean({ ...me, f: plate }).f, plate, 'an honest plate');
same(clean({ ...me, f: [...plate.slice(0, 10), Array(900).fill(3)] }).f[10].length, 40, 'a plate that is far too high');
for (const f of ['x', [], plate.slice(1), Array(11).fill(1)]) same(clean({ ...me, f }).f, undefined, 'a plate that is not one');

// What somebody would swap: whole numbers, and the names of at most eight things.
const swap = [5, 77, 123456789, 9, 1, 250, ['stick', 'cardgoose']];
same(clean({ ...me, s: swap }).s, swap, 'an honest offer');
same(clean({ ...me, s: [5, 'x', 1.5, 1e12, -1, 0, ['<b>', 7, 'stick', ...Array(900).fill('map')]] }).s, [5, 0, 0, 0, 0, 0, ['stick', ...Array(5).fill('map')]], 'an offer of nonsense');
for (const s of ['x', [], [1, 2, 3], Array(7).fill(1)]) same(clean({ ...me, s }).s, undefined, 'an offer that is not one');

// Two on one map and one on another.
const ask = async (k, p, extra = {}) => { const r = await POST(new Request('http://x/api/here', { method: 'POST', body: JSON.stringify({ id: String(k).repeat(24), p, ...extra }), headers: { host: 'x' } })); return { status: r.status, ...(await r.json()) }; };
await ask(1, { ...me, w: [[7, 'can you hear me']], t: 1 });
const near = await ask(2, { ...me, n: 'Moss' }), far = await ask(3, { ...me, n: 'Fern', m: 'quad' }), looking = await ask(4);
const pip = (r) => r.here.find((k) => k.p.n === 'Pip').p;
same(pip(near).w, [[7, 'can you hear me']], 'somebody beside them'); same(pip(near).t, 1, 'somebody beside them');
same(pip(far).w, undefined, 'somebody on another map'); same(pip(looking).w, undefined, 'somebody who has not come in');
await ask(1, { ...me, c: [[8, 'to everybody']] });
same(pip(await ask(3, { ...me, n: 'Fern', m: 'quad' })).c, [[8, 'to everybody']], 'a chit, on another map');
if ('at' in pip(near)) no('it says when somebody was last heard from');
if (JSON.stringify(near).includes('1'.repeat(24))) no('it gives away an id');
await ask(1, me); same(pip(await ask(2, me)).w, undefined, 'once it has been said');
if ((await ask(1, { ...me, w: [[1, 'x'.repeat(2100)]] })).status !== 413) no('it takes something enormous');
await ask(1, null, { gone: 1 }); same((await ask(2, me)).here.some((k) => k.p.n === 'Pip'), false, 'after they have gone');
console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
