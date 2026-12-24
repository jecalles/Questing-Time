/**
 * Play the mixed one, Fillibus's group fight, a great many times:
 *
 *   node game/tools/check-arena.mjs [fights a cell]
 *
 * First, how hard it is: "Mash" only ever attacks, and "Play" reads the rule on
 * the screen. Then, whether people agree: two to four of them, with slow lines, some
 * who walk off, some whose phone goes to sleep, and some who will not make up their minds. Everybody has to
 * see the same fight, and it has to end.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'step.js', 'arena.js', 'world.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_ARENA: A, QT_WORLD: W } = box.window, N = Number(process.argv[2] || 1500), races = Object.keys(W.races);
const tricks = Object.fromEntries(A.FORMS.map((f) => [f, W.enemies[f].tricks])), any = (a) => a[Math.floor(Math.random() * a.length)];
let bad = 0; const no = (...a) => { bad++; if (bad < 20) console.log(...a); };
const hero = (race) => ({ dice: W.races[race].dice, health: 0, grace: W.races[race].abilities.includes('grace'), trickster: W.races[race].abilities.includes('trickster'), armed: true, giggle: false });
const jas = A.sheet(0, W.mixed.jasper), hit = (die, dc) => { let p = 0, reach = 1, base = 0; for (let i = 0; i < 6; i++) { const need = dc - base; if (need <= die) return p + reach * (die - Math.max(need, 1) + 1) / die; reach /= die; base += die; } return p; };

const ways = {
  Mash: (st, i) => (A.up(st.men[i]) ? A.HIT : A.SHOUT),
  Play(st, i) {
    const m = st.men[i], o = A.options(st, i, tricks), f = A.now(st); if (!A.up(m)) return A.SHOUT;
    const fallen = o.find((a) => a >= A.HELP && a < A.SHOUT && st.men[a - A.HELP].health >= 4), standing = st.men.filter(A.up).length;
    if (fallen && hit(m.dice.wis, 5) > 0.45 && !(f === 'puddle' && standing < 3)) return fallen;
    if (f === 'puddle') return A.HIT;
    const t = o.filter((a) => a >= A.TRICK && a < A.HELP).map((a) => { const k = tricks[f].find((q) => q.stat === A.TRY[a - A.TRICK]); return [hit(m.dice[k.stat], A.dcOf(k)) * (k.effect.clicks ? 1 : 0.8), a]; }).sort((a, b) => b[0] - a[0])[0];
    if (t && t[0] >= 0.55 && !(st.edge >= st.round && f !== 'pebble')) return t[1];
    if (f === 'pebble') return t ? t[1] : A.HIT;
    if (m.dice.con >= 12 && f === 'ember' && standing > 2) return A.FRONT;
    return A.HIT;
  },
};
function alone(party, way) {
  const st = A.begin(1 + Math.floor(Math.random() * 999998), party.flat()); let least = st.end;
  while (!st.over) { A.resolve(st, st.men.map((m, i) => (m.gone ? 0 : m.who ? way(st, i) : A.jasper(st, i))), tricks); least = st.end - st.clicks; }
  return [st.over, st.round, least];
}
const row = (label, make) => { const out = [label.padEnd(26)]; for (const w of Object.values(ways)) { let won = 0; const turns = []; for (let i = 0; i < N; i++) { const [o, r] = alone(make(), w); if (o === 'win') won++; turns.push(r); } turns.sort((a, b) => a - b); out.push(`${Math.round(100 * won / N)}%`.padStart(9), String(turns[N >> 1]).padStart(7)); out.last = won / N; } console.log(out.join('')); return out.last; };
console.log(''.padEnd(26) + Object.keys(ways).flatMap((w) => [`${w} wins`.padStart(9), 'rounds'.padStart(7)]).join('') + `     (${N} fights a cell)`);
const low = [];
for (const r of races) low.push([r, row(`${r}, with Sir Jasper`, () => [A.sheet(1, hero(r)), jas])]);
for (const n of [2, 3, 4]) row(`${n} people`, () => Array.from({ length: n }, (_, i) => A.sheet(i + 1, hero(any(races)))));
for (const [r, p] of low) if (p < 0.4 || p > 0.97) no(`${r} with Sir Jasper wins ${Math.round(p * 100)}% of the time, which is too ${p < 0.4 ? 'hard' : 'easy'}`);

// What it is made of: all four in every four, and never the same twice running.
for (let s = 1; s < 400; s++) { const f = Array.from({ length: 20 }, (_, r) => A.form(s, r)); for (let r = 1; r < 20; r++) if (f[r] === f[r - 1]) no('the same thing twice running, with seed', s); for (let r = 0; r < 20; r += 4) if (new Set(f.slice(r, r + 4)).size !== 4) no('one of the four is missing, with seed', s); }
// Claims from somebody who is making them up.
const good = [5, 1, 0, 0, 99, A.sheet(5, hero(races[0])), []];
if (!A.clean(good)) no('an honest claim is refused');
for (const c of [null, 'x', [], [0, 1, 0, 0, 99, good[5], []], [5, 1, 0, 0, 99, good[5].slice(1), []], [5, 1, 9, 0, 99, good[5], [1, 2, 99]], [5, 1, 0, 0, 99, A.sheet(6, hero(races[0])), []], [5, 1, 9, 0, 1.5, good[5], []], [5, 1, 9, 0, 99, Array(45).fill(0), []]]) if (A.clean(c)) no('a claim that is not one is let in:', JSON.stringify(c));

// Together, over slow lines.
function together() {
  const n = 1 + Math.floor(Math.random() * 4), lag = any([200, 500, 900, 1500]), leaves = Math.random() < 0.35, slow = Math.random() < 0.25, men = [], wire = new Map();
  const add = (i, at) => { const m = { i, at, gone: false, own: null, nap: 0 }; m.b = A.bout({ mine: A.sheet(1 + Math.floor(Math.random() * 999999), hero(any(races))), jas, tricks, tell: (c) => { m.own = JSON.stringify(c); } }); m.own = JSON.stringify(m.b.claim()); m.ask = at; m.think = 0; men.push(m); };
  for (let i = 0; i < n; i++) add(i, Math.random() * 3000);
  const quitter = leaves && n > 1 ? any(men) : null, sleeper = slow && n > 1 ? any(men) : null, pocket = n > 1 && Math.random() < 0.3 ? any(men) : null, pocketAt = 9000 + Math.random() * 50000, back = pocketAt + 3000 + Math.random() * 60000, quitAt = 8000 + Math.random() * 60000;
  let t = 0; const news = []; // [when it can be seen, who, claim]
  for (; t < 1500000; t += 100) {
    for (const m of men) {
      if (t < m.at || m.gone) continue;
      if (m === quitter && t > quitAt) { m.gone = true; wire.delete(m.i); news.push([t, m.i, null]); continue; }
      if (m === pocket && t > pocketAt && t < back) { wire.delete(m.i); continue; } // a phone in a pocket: nothing runs, and nobody hears from it
      if (!m.b.claim()[1] && t > m.at + 4000 + m.i * 300) m.b.ready(true, t);
      const st = m.b.state();
      if (st && !st.over && !m.b.left() && m.b.claim()[4] === A.WAIT) { m.think = m.think || t + 2500 + Math.random() * 6000 + (m === sleeper && Math.random() < 0.3 ? 70000 : 0); if (t >= m.think) { m.think = 0; const i = m.b.me(); m.b.choose(any([ways.Play(st, i), ways.Play(st, i), any(A.options(st, i, tricks))]), t); } }
      if (m.b.claim()[4] !== A.WAIT) m.think = 0;
      if (t >= m.ask) { m.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(m.i, m.own); const heard = [...wire].filter(([i]) => i !== m.i).map(([, c]) => JSON.parse(c)); m.b.hear(heard, t); wire.set(m.i, m.own); }
      m.b.tick(t);
    }
    const left = men.filter((m) => !m.gone); if (left.length && left.every((m) => m.b.full() || m.b.left() || (m.b.state() && m.b.state().over)) && t > 12000) break;
  }
  const done = men.filter((m) => !m.gone && m.b.state() && !m.b.left()), by = new Map();
  if (t >= 1500000) no('a fight never ended:', n, 'people, lag', lag, quitter ? 'one left' : '', sleeper ? 'one dithers' : '');
  for (const m of done) { const c = m.b.claim(); const k = JSON.stringify([c[5], c[6], m.b.state().men.map((x) => x.health), m.b.state().over]); if (by.has(c[2]) && by.get(c[2]) !== k) no('two people saw different fights:', n, lag, by.get(c[2]), k); by.set(c[2], k); }
  if (JSON.stringify(men[0].b.claim()).length > 900) no('a claim is too long to send:', JSON.stringify(men[0].b.claim()).length);
  return { t, n, fights: by.size, men: done.length };
}
const runs = Array.from({ length: 240 }, together), split = runs.filter((r) => r.fights > 1).length;
console.log(`${runs.length} fights together, the longest ${Math.round(Math.max(...runs.map((r) => r.t)) / 60000)} minutes, ${split} where people ended up in different ones`);
if (split > 12) no('too many people are split up');
console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
