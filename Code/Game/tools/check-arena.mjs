/**
 * Play the fights for more than one a great many times: Fillibus's mixed one, and
 * every enemy that you can fight side by side.
 *
 *   node Code/Game/tools/check-arena.mjs [fights a cell]
 *
 * First, how hard each one is: "Mash" only ever attacks, and "Play" reads the rule on
 * the screen. Then, whether people agree: one to four of them, with slow lines, some
 * who walk off, some whose phone goes to sleep, and some who will not make up their minds. Everybody has to
 * see the same fight, and it has to end. Each kind of fight is played on its own, all of them at once.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'step.js', 'arena.js', 'magic.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_ARENA: A, QT_STEP: T, QT_MAGIC: M, QT_WORLD: W } = box.window, N = Number(process.argv[2] || 1500), races = Object.keys(W.races), any = (a) => a[Math.floor(Math.random() * a.length)];
const said = []; let bad = 0; const no = (...a) => { bad++; if (bad < 20) said.push(a.join(' ')); };
const hero = (race, more = {}) => ({ dice: W.races[race].dice, health: 0, grace: W.races[race].abilities.includes('grace'), trickster: W.races[race].abilities.includes('trickster'), armed: true, giggle: false, ...more });
const jas = A.sheet(0, W.mixed.jasper), hit = (die, dc) => { let p = 0, reach = 1, base = 0; for (let i = 0; i < 6; i++) { const need = dc - base; if (need <= die) return p + reach * (die - Math.max(need, 1) + 1) / die; reach /= die; base += die; } return p; };
const row = (label, cells) => said.push(label.padEnd(30) + cells.join(''));

/** One kind of fight. `spare` is there for somebody who comes alone, if anybody is. */
function play(name, K, spare) {
  const ways = {
    Mash: (st, i) => (A.up(st.men[i]) ? A.HIT : A.SHOUT),
    Play(st, i) {
      const m = st.men[i], o = K.options(st, i), f = K.now(st), odd = K.what(f); if (!A.up(m)) return A.SHOUT;
      const fallen = o.find((a) => a >= A.HELP && a < A.SHOUT && st.men[a - A.HELP].health >= 4), standing = st.men.filter(A.up).length;
      if (fallen && hit(m.dice.wis, K.help) > 0.45 && !(odd.through && standing < 3)) return fallen;
      if (odd.through) return A.HIT;
      const t = o.filter((a) => a >= A.TRICK && a < A.HELP).map((a) => { const k = K.tricks(f).find((q) => q.stat === A.TRY[a - A.TRICK]); return [hit(m.dice[k.stat], K.dcOf(k)) * (k.effect.clicks ? 1 : 0.8) + (k.effect.footing && !st.footing ? 0.3 : 0), a]; }).sort((a, b) => b[0] - a[0])[0];
      if (t && t[0] >= 0.55 && !(st.edge >= st.round && !odd.slow)) return t[1];
      if (odd.slow) return t ? t[1] : A.HIT;
      if (o.includes(A.SPARK) && m.dice[m.spark.stat] / K.foe(st, f, m.spark.resist) > Math.max(m.dice.pro, m.dice.int) / st.con[f]) return A.SPARK;
      if (m.dice.con >= 12 && odd.all && standing > 2) return A.FRONT;
      return A.HIT;
    },
  };
  const alone = (party, way) => { const st = K.begin(1 + Math.floor(Math.random() * 999998), party.flat()); while (!st.over) K.resolve(st, st.men.map((m, i) => (m.gone ? 0 : m.who ? way(st, i) : K.game.stand(st, i)))); return [st.over, st.round]; };
  const tell = (label, make) => { const cells = [], won = {}; for (const [k, w] of Object.entries(ways)) { let n = 0; const turns = []; for (let i = 0; i < N; i++) { const [o, r] = alone(make(), w); if (o === 'win') n++; turns.push(r); } turns.sort((a, b) => a - b); cells.push(`${Math.round(100 * n / N)}%`.padStart(9), String(turns[N >> 1]).padStart(7)); won[k] = n / N; } row(label, cells); return won; };
  row(`${name}`, Object.keys(ways).flatMap((w) => [`${w} wins`.padStart(9), 'rounds'.padStart(7)]));
  const group = (n, more) => () => Array.from({ length: n }, (_, i) => A.sheet(i + 1, hero(any(races), more)));
  if (spare) for (const r of races) { const p = tell(`  ${r}, and Sir Jasper`, () => [A.sheet(1, hero(r)), spare]).Play; if (p < 0.4 || p > 0.985) no(`${r} with Sir Jasper wins ${Math.round(p * 100)}% of the time, which is too ${p < 0.4 ? 'hard' : 'easy'}`); }
  for (const n of [2, 3, 4]) {
    const p = tell(`  ${n} people`, group(n)); if (spare) continue;
    if (p.Play < 0.6 || p.Play > 0.985) no(`${n} people beat ${name} ${Math.round(p.Play * 100)}% of the time, which is too ${p.Play < 0.6 ? 'hard' : 'easy'}`);
  }
  const plain = tell('  2 people, no magic', group(2)).Play;
  for (const [way, spark] of Object.entries(M.WAYS)) { const p = tell(`  2 people, with ${way} sparks`, group(2, { spark })).Play; if (p < plain - 0.12) no('sparks make', name, 'harder:', way); }
  if (tell('  2 people, warded', group(2, { warded: true })).Play < plain - 0.03) no('a ward makes', name, 'harder');
  for (let i = 0; i < 160; i++) together(K, ways, spare, name);
}

// Together, over slow lines.
let split = 0, longest = 0, runs = 0;
function together(K, ways, spare, name) {
  const n = 1 + Math.floor(Math.random() * 4), lag = any([200, 500, 900, 1500]), leaves = Math.random() < 0.35, slow = Math.random() < 0.25, men = [], wire = new Map(); runs++;
  const add = (i, at) => { const m = { i, at, gone: false, own: null, nap: 0 }; m.b = A.bout(K, { mine: A.sheet(1 + Math.floor(Math.random() * 999999), hero(any(races), { warded: Math.random() < 0.3, spark: any([null, ...Object.values(M.WAYS)]) })), spare, tell: (c) => { m.own = JSON.stringify(c); } }); m.own = JSON.stringify(m.b.claim()); m.ask = at; m.think = 0; men.push(m); };
  for (let i = 0; i < n; i++) add(i, Math.random() * 3000);
  const quitter = leaves && n > 1 ? any(men) : null, sleeper = slow && n > 1 ? any(men) : null, pocket = n > 1 && Math.random() < 0.3 ? any(men) : null, pocketAt = 9000 + Math.random() * 50000, back = pocketAt + 3000 + Math.random() * 60000, quitAt = 8000 + Math.random() * 60000;
  let t = 0, ended = 0; const END = 1500000;
  for (; t < END; t += 100) {
    for (const m of men) {
      if (t < m.at || m.gone) continue;
      if (m === quitter && t > quitAt) { m.gone = true; wire.delete(m.i); continue; }
      if (m === pocket && t > pocketAt && t < back) { wire.delete(m.i); continue; } // a phone in a pocket: nothing runs, and nobody hears from it
      if (!m.b.claim()[1] && t > m.at + 4000 + m.i * 300) m.b.ready(true, t);
      const st = m.b.state();
      if (st && !st.over && !m.b.left() && m.b.claim()[4] === A.WAIT) { m.think = m.think || t + 2500 + Math.random() * 6000 + (m === sleeper && Math.random() < 0.3 ? 70000 : 0); if (t >= m.think) { m.think = 0; const i = m.b.me(); m.b.choose(any([ways.Play(st, i), ways.Play(st, i), any(K.options(st, i))]), t); } }
      if (m.b.claim()[4] !== A.WAIT) m.think = 0;
      if (t >= m.ask) { m.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(m.i, m.own); m.b.hear([...wire].filter(([i]) => i !== m.i).map(([, c]) => T.clean(JSON.parse(c), K.game)).filter(Boolean), t); wire.set(m.i, m.own); }
      m.b.tick(t);
    }
    const left = men.filter((m) => !m.gone), all = left.length && left.every((m) => m.b.full() || m.b.left() || (m.b.state() && m.b.state().over)) && !(pocket && t > pocketAt && t < back);
    ended = all ? ended || t : 0; if (ended && t > 12000 && t - ended > 6000) break; // long enough for all of them to hear how it ended
  }
  const done = men.filter((m) => !m.gone && m.b.state() && !m.b.left()), by = new Map(); longest = Math.max(longest, t);
  if (t >= END) no(name, 'never ended:', n, 'people, lag', lag, quitter ? 'one left' : '', sleeper ? 'one dithers' : '');
  for (const m of done) { const c = m.b.claim(), k = JSON.stringify([c[5], c[6], m.b.state().men.map((x) => x.health), m.b.state().over]); if (by.has(c[2]) && by.get(c[2]) !== k) no('two people saw different fights:', name, n, lag, by.get(c[2]), k); by.set(c[2], k); }
  if (JSON.stringify(men[0].b.claim()).length > 900) no('a claim is too long to send:', JSON.stringify(men[0].b.claim()).length);
  if (by.size > 1) split++;
}

if (!isMainThread) {
  if (workerData === 'mixed') play(W.mixed.name, A.mixed(Object.fromEntries(A.FORMS.map((f) => [f, W.enemies[f]]))), jas); else play(W.enemies[workerData].name, A.side(workerData, W.enemies[workerData], W.sides[workerData].tough), null);
  parentPort.postMessage({ said, bad, split, longest, runs });
} else {
  // What the mixed one is made of: all four in every four, and never the same twice running.
  for (let s = 1; s < 400; s++) { const f = Array.from({ length: 20 }, (_, r) => A.form(s, r)); for (let r = 1; r < 20; r++) if (f[r] === f[r - 1]) no('the same thing twice running, with seed', s); for (let r = 0; r < 20; r += 4) if (new Set(f.slice(r, r + 4)).size !== 4) no('one of the four is missing, with seed', s); }
  // Claims from somebody who is making them up.
  const clean = (c) => T.clean(c, A.mixed(W.enemies).game), good = [5, 1, 0, 0, 99, A.sheet(5, hero(races[0])), []];
  if (!clean(good)) no('an honest claim is refused');
  for (const c of [null, 'x', [], [0, 1, 0, 0, 99, good[5], []], [5, 1, 0, 0, 99, good[5].slice(1), []], [5, 1, 9, 0, 99, good[5], [1, 2, 99]], [5, 1, 0, 0, 99, A.sheet(6, hero(races[0])), []], [5, 1, 9, 0, 1.5, good[5], []], [5, 1, 9, 0, 99, Array(45).fill(0), []]]) if (clean(c)) no('a claim that is not one is let in:', JSON.stringify(c));
  // A sheet comes back as it went.
  for (const [k, w] of Object.entries(M.WAYS)) { if (!T.WAYS.some((q) => q && q.stat === w.stat && q.resist === w.resist)) no('step.js and magic.js do not agree about', k); const [m] = T.people(A.sheet(5, hero(races[0], { spark: w, warded: true }))); if (!m.spark || m.spark.stat !== w.stat || !m.warded || !m.armed) no('a sheet loses something on the way:', k); }
  if (T.people(A.sheet(5, hero(races[0])))[0].spark) no('somebody with no magic can throw a spark');
  const kinds = ['mixed', ...Object.keys(W.sides)];
  const all = await Promise.all(kinds.map((k) => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: k, argv: [String(N)] }); w.once('message', res); w.once('error', rej); })));
  for (const one of all) { said.push(...one.said); bad += one.bad; split += one.split; runs += one.runs; longest = Math.max(longest, one.longest); }
  console.log(said.join('\n'));
  console.log(`${runs} fights together, the longest ${Math.round(longest / 60000)} minutes, ${split} where people ended up in different ones     (${N} fights a cell)`);
  if (split > runs * 0.05) { console.log('too many people are split up'); bad++; }
  console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
  process.exit(bad ? 1 : 0);
}
