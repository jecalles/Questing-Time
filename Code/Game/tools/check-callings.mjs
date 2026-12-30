/**
 * Check what you do, and what people make of it: the dice, the saves, the spells, and the lines.
 *
 *   node Code/Game/tools/check-callings.mjs      # from the vault's folder
 *
 * John's dice are read from Mechanics/Stat Blocks.md, so if he changes them there, this says so.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), copy = (x) => JSON.parse(JSON.stringify(x));
const load = (files) => { const box = { window: {}, console, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } }; for (const f of files) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f }); return box.window; };
const { QT_WORLD: W } = load(['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js']), { QT_SAVE: K } = load(['save.js']);
let bad = 0; const no = (...a) => { bad++; console.log('  ' + a.join(' ')); };
const races = Object.keys(W.races), all = Object.keys(W.callings), real = all.filter((c) => c !== 'none'), size = (d) => Object.values(d).sort((a, b) => a - b).join();

// The dice. Everybody has one of each, the pair a calling uses is on top, and the three that John wrote out are as he wrote them.
const PAIR = { pro: ['pro', 'con'], int: ['int', 'wis'], cha: ['cha', 'ins'] };
for (const r of races) for (const c of all) {
  const d = W.diceFor(r, c), top = W.callings[c].top; if (size(d) !== '4,6,8,10,12,20') no(r, c, 'does not have one of each die:', JSON.stringify(d));
  if (c === 'none' && JSON.stringify(d) !== JSON.stringify(W.races[r].dice)) no(r, 'has different dice for doing nothing');
  if (top && !(W.races[r].blocks || {})[c] && PAIR[top].some((k) => d[k] < 12)) no(r, c, 'does not have its two biggest dice where it needs them');
}
const page = join(here, '..', '..', 'Mechanics', 'Stat Blocks.md'); let blocks = 0;
if (existsSync(page)) {
  const text = readFileSync(page, 'utf8'), part = { munchkin: 'The Munchkin', highelf: 'High Elves', human: 'Humans', fey: 'Fey (Seelie)', drau: 'Drau', dwarf: 'Dwarves' }, named = { prowess: 'pro', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha', instinct: 'ins' };
  const under = (h, deep) => { const at = text.indexOf(`\n${deep} ${h}\n`); if (at < 0) return ''; const rest = text.slice(at + 4), end = rest.search(new RegExp(`\\n#{1,${deep.length}} `)); return end < 0 ? rest : rest.slice(0, end); };
  const same = (r, c, his) => { blocks++; const mine = W.diceFor(r, c); if (Object.keys(his).length !== 6) return no('cannot read the dice for', r, c, 'on John\'s page'); for (const k in his) if (his[k] !== mine[k]) no(`${r} ${c}: ${k} is a d${his[k]} on John's page, and a d${mine[k]} here`); };
  const long = (s) => Object.fromEntries([...s.matchAll(/D(\d+) (\w+)/g)].map((m) => [named[m[2].toLowerCase()], +m[1]]).filter(([k]) => k));
  for (const [r, h] of Object.entries(part)) {
    const s = under(h, '##'), skews = (s.match(/Caster skews — .*/) || [''])[0]; same(r, 'none', long((s.match(/^D20 .*$/m) || [''])[0]));
    for (const [w, c] of [['Derived', 'wizard'], ['Innate', 'sorcerer'], ['Gifted', 'druid']]) same(r, c, Object.fromEntries([...(skews.split(`${w}: `)[1] || '').split(/ · (?=Innate|Gifted)|\. See/)[0].matchAll(/(\w{3}) D(\d+)/g)].map((m) => [m[1].toLowerCase(), +m[2]])));
  }
  same('dwarf', 'tinker', long((under('Dwarves (Artificer) — variant', '###').match(/D20 .*$/m) || [''])[0]));
}

// A new game, and old ones. You say it once, it moves your dice, and somebody is friendlier for it.
for (const r of races) for (const c of all) {
  const s = K.fresh(W, 'X', r, { cloth: 1 }), was = copy(s); K.called(W, s, c); const { kin, way } = W.callings[c];
  if (kin && s.align[kin] !== was.align[kin] + 1) no(r, c, 'is no friendlier with', kin); if (s.flags.way !== way) no(r, c, 'does magic by', s.flags.way);
  if (JSON.stringify(K.fill(W, copy(s), () => ({ cloth: 1 }))) !== JSON.stringify(s)) no(r, c, 'does not come back the same'); if (/undefined|none|Nothing/.test(W.whatIs(s))) no('is called', W.whatIs(s));
}
{ const s = K.fresh(W, 'X', 'human', { cloth: 1 }); delete s.calling; s.flags.way = 'innate'; s.quests.spells = 2; K.fill(W, s, () => ({ cloth: 1 })); const o = K.open(W, s);
  if (s.calling !== '') no('an old save is not asked'); if (!o.includes('sorcerer') || o.includes('wizard') || o.includes('druid') || !o.includes('none')) no('somebody who feels their magic could be:', o.join()); }

// The lines. Everybody is somebody, and about ten people notice, one of them near where you start.
const START = ['square', 'drum', 'store', 'ellis'], count = {}, seen = {}, near = {}, whole = [...races, ...real, 'none', ...races.flatMap((r) => real.map((c) => `${r} ${c}`))]; let lines = 0;
for (const [id, list] of Object.entries(W.notices)) {
  const n = W.npcs.find((k) => k.id === id); if (!n) { no('there is nobody called', id); continue; } if (n.party || n.heart) no(id, 'should not have a made-up line about you');
  for (const [k, v] of Object.entries(list)) {
    if (!whole.includes(k)) no(id, 'notices something that nobody can be:', k); for (const w of k.split(' ')) { count[w] = (count[w] || 0) + 1; if (START.includes(n.map)) near[w] = true; }
    for (const t of [].concat(typeof v === 'string' || Array.isArray(v) ? v : v.say)) { lines++; if (seen[t]) no(id, 'and', seen[t], 'say the same thing'); seen[t] = id; if (t.length > 285) no(id, 'goes on too long about', k, `(${t.length})`); if (/\b(isn't|not) (a|an|the) [^.]*\. It's (a|an|the) /.test(t)) no(id, 'has the old voice:', t); }
  }
}
for (const k of [...races, ...real]) { if ((count[k] || 0) < 9) no('only', count[k] || 0, 'people notice a', k); if (!near[k]) no('nobody near the square notices a', k); }
if ((count.none || 0) < 6) no('only', count.none, 'people ask somebody who does nothing');

// Meet every one of them, as everybody. They say it once, one thing at a time, and before you can answer. `run` is a small stand-in for engine.js.
async function talk(S, id, api) {
  const said = [], n = W.npcs.find((k) => k.id === id); let answered = false;
  const run = async (steps, deep = 0) => { for (const st of steps || []) {
    if (answered || deep > 40) return; if (typeof st === 'function') { const more = await st(S, api); if (Array.isArray(more)) await run(more, deep + 1); continue; } if (st.if) { await run(st.if(S, api) ? st.then : st.else, deep + 1); continue; } if (st.do) { const more = await st.do(S, api); if (Array.isArray(more)) await run(more, deep + 1); continue; }
    if (st.say !== undefined) said.push(typeof st.say === 'function' ? st.say(S) : st.say); if (st.menu) { await run(W.beforeYouAnswer(S, id), deep + 1); answered = true; } } };
  await run([].concat(n.talk)); return said;
}
const idle = new Proxy({}, { get: (_, k) => (k === 'has' ? () => false : k === 'coin' ? String : k === 'hour' ? () => 10 : k === 'cards' ? () => ({ spare: [], missing: [], have: [] }) : () => false) });
const LATER = ['lastfarmer', 'surveyor']; // these two are in the middle of something when you find them, so they get round to it the next time
let met = 0, late = [];
for (const [id, list] of Object.entries(W.notices)) for (const r of races) for (const c of all) {
  const mine = Object.entries(list).filter(([k]) => k === r || k === c || k === `${r} ${c}`), both = mine.some(([k]) => k.includes(' ')), want = both ? mine.filter(([k]) => k.includes(' ')) : mine; if (!mine.length) continue; met++;
  const S = K.called(W, K.fresh(W, 'X', r, { cloth: 1 }), c); S.flags.started = true; const heard = [];
  for (let i = 0; i < 4; i++) { const said = await talk(S, id, idle), now = Object.values(list).map((v) => [].concat(typeof v === 'string' || Array.isArray(v) ? v : v.say)[0]).filter((t) => said.includes(t)); if (now.length > 1) no(id, 'says two things at once to a', r, c); if (!i && !now.length && !late.includes(id)) { late.push(id); if (!LATER.includes(id)) no(id, 'does not say it the first time you meet'); } heard.push(...now); }
  if (heard.length !== want.length) no(id, 'said', heard.length, 'of', want.length, 'things to a', r, c); if (new Set(heard).size !== heard.length) no(id, 'said it twice to a', r, c);
}

// Somebody who arrives able to do magic can learn all six spells, without the flyer or with it.
const teach = ['penny', 'fillibus', 'lartha', 'tim', 'jeff', 'muriel'];
for (const c of ['wizard', 'sorcerer', 'druid']) for (const flyer of [false, true]) {
  const S = K.called(W, K.fresh(W, 'X', 'human', { cloth: 1 }), c), f = W.flyers.find((k) => k.quest === 'spells'), api = new Proxy({ setQuest: (id, n) => { if (n < (S.quests[id] || 0)) no(id, 'went backwards'); S.quests[id] = n; }, learned() {}, token() {} }, { get: (o, k) => o[k] || (() => false) });
  if (flyer) S.quests.spells = f.begins(S);
  for (const id of teach) { const o = W.asides[id].filter((k) => /small spell/.test(k.label) && (!k.if || k.if(S, api))); if (o.length !== 1) { no(c, 'cannot learn from', id); continue; } const run = async (steps) => { for (const st of steps) { const more = typeof st === 'function' ? st(S, api) : st.do ? st.do(S, api) : null; if (Array.isArray(more)) await run(more); } }; await run(o[0].then); }
  if (S.quests.spells !== 3) no(c, 'did not finish the six small spells'); if (W.asides[c === 'wizard' ? 'penny' : c === 'druid' ? 'redlady' : 'jeff'].some((k) => /teach me to do magic/.test(k.label) && k.if(S, api))) no('a', c, 'is still offered another way of doing magic');
}
console.log(`${lines} lines about you from ${Object.keys(W.notices).length} people, ${met} meetings, ${blocks} of John's blocks compared, ${bad} problem${bad === 1 ? '' : 's'}`);
if (process.argv[2]) { console.log(Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')); console.log('Not until the second time:', late.join(', ')); }
process.exit(bad ? 1 : 0);
