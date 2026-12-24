/**
 * Set people out together over slow lines, and see that they agree:
 *
 *   node Code/Game/tools/check-company.mjs
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const box = { window: {} };
vm.runInNewContext(readFileSync(new URL('../company.js', import.meta.url), 'utf8'), box);
const { QT_COMPANY: C } = box.window;
let bad = 0; const no = (...a) => { bad++; if (bad < 20) console.log(...a); };

for (const c of [null, 'x', [], [0, 0, 0, 0], [1, 2, 3], [1, 0, 0, -4], [1, 0, 1.5, 4], [1, 2e9, 0, 4], [1, 0, 0, 4, 5]]) if (C.clean(c)) no('takes', JSON.stringify(c));
if (!C.clean([5, 0, -7, 800])) no('refuses an honest claim');

/** Some people, and the line between them. Each asks about once in `lag` ms. */
function world(n, lag, days = () => 8) {
  const men = Array.from({ length: n }, (_, i) => { const m = { i, clock: days(i), log: [], own: null, ask: Math.random() * lag, on: true }; m.make = (from = {}) => { m.b = C.company({ ...from, tell: (c) => { m.own = JSON.stringify(c); }, on: (what, who) => m.log.push([what, who]) }); m.b.time(m.clock); m.b.tick(0); }; m.make(); return m; });
  const wire = new Map(); let t = 0;
  const run = (ms, each = () => {}) => { for (const end = t + ms; t < end; t += 50) for (const m of men) {
    if (!m.on) continue;
    each(m, t); m.clock = m.b.time(m.clock); m.b.tick(t);
    if (t >= m.ask) { m.ask = t + lag * (0.6 + Math.random() * 0.8); wire.set(m.i, m.own); m.b.hear([...wire].filter(([i]) => i !== m.i).map(([, c]) => JSON.parse(c)), t); wire.set(m.i, m.own); }
  } };
  return { men, run, now: () => t, off(m) { m.on = false; wire.delete(m.i); }, says: (m, what) => m.log.filter(([k]) => k === what).length, who: (m) => m.b.tag() };
}
const yes = (w) => (m, t) => { const q = m.log.find((k) => k[0] === 'asked' && !k.done); if (q) { q.done = true; m.b.answer(q[1], true, t); } };
const together = (w, men, what) => { const band = men[0].b.band(); for (const m of men) { if (!band || m.b.band() !== band) no(what, 'and they are not together'); if (m.b.men().length !== men.length - 1) no(what, 'and somebody counts', m.b.men().length); if (w.says(m, 'together') !== men.length - 1) no(what, 'and somebody is told', w.says(m, 'together'), 'times'); } };

for (let k = 0; k < 300; k++) {
  const lag = [300, 900, 1500, 3000][k % 4], long = lag * 6 + 1000;
  { // one asks, the other says yes, and the clock is the later of the two
    const w = world(2, lag, (i) => 8 + i * 200 + Math.random() * 20), [a, b] = w.men, far = Math.max(a.clock, b.clock); w.run(long);
    a.b.invite(w.who(b), w.now()); w.run(long, yes(w)); together(w, w.men, 'one asks'); w.run(long);
    if (Math.abs(a.clock - far) > 0.02 || Math.abs(b.clock - far) > 0.02) no('the clocks are', a.clock, b.clock, 'not', far);
    b.clock += 11; w.run(long); if (Math.abs(a.clock - b.clock) > 0.02) no('a night went by for one of them');
    if (w.says(b, 'asked') !== 1) no('somebody was asked', w.says(b, 'asked'), 'times');
    // one loads the page again
    const { 0: tag, 1: band } = b.b.claim(); w.off(b); w.run(8000); b.log = []; b.make({ tag, band }); b.on = true; w.run(long);
    if (a.b.band() !== b.b.band() || w.says(a, 'parted') || w.says(a, 'away')) no('loading the page again parts them');
    // and one leaves
    a.b.part(w.now()); w.run(long); if (a.b.band() || b.b.band() || w.says(b, 'parted') !== 1 || w.says(b, 'over') !== 1) no('parting', a.b.band(), b.b.band(), b.log);
    const at = a.clock; b.clock += 24; w.run(long); if (a.clock !== at) no('they part, and still share a clock');
  }
  { // both ask at once
    const w = world(2, lag), [a, b] = w.men; w.run(long); a.b.invite(w.who(b), w.now()); b.b.invite(w.who(a), w.now()); w.run(long * 2); together(w, w.men, 'both ask');
  }
  { // no, and then yes
    const w = world(2, lag), [a, b] = w.men; w.run(long); a.b.invite(w.who(b), w.now()); w.run(long, (m, t) => { const q = m.log.find((x) => x[0] === 'asked' && !x.done); if (q) { q.done = true; m.b.answer(q[1], false, t); } });
    if (a.b.band() || b.b.band() || w.says(a, 'no') !== 1) no('a no', a.log); w.run(12000); a.b.invite(w.who(b), w.now()); w.run(long, yes(w)); together(w, w.men, 'a second time of asking');
  }
  { // nobody answers
    const w = world(2, lag), [a, b] = w.men; w.run(long); a.b.invite(w.who(b), w.now()); w.run(60000); if (w.says(a, 'silent') !== 1 || a.b.band()) no('silence', a.log);
  }
  { // a third is asked by one of two, and then a fourth asks to come in
    const w = world(4, lag), [a, b, c, d2] = w.men; w.run(long); a.b.invite(w.who(b), w.now()); w.run(long, yes(w)); w.run(25000); b.b.invite(w.who(c), w.now()); w.run(long, yes(w)); w.run(25000); together(w, [a, b, c], 'a third');
    d2.b.invite(w.who(c), w.now()); w.run(long, yes(w)); w.run(25000); together(w, [a, b, c, d2], 'a fourth');
    w.off(a); w.run(70000); if (!b.b.away(w.who(a)) || w.says(b, 'away') !== 1) no('somebody drops out, and nobody notices'); a.on = true; w.run(long); if (w.says(b, 'back') !== 1 || w.says(b, 'parted')) no('and comes back', b.log);
  }
}
console.log(`${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
