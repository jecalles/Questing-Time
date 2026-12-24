/*
 * The Feast Week table on Bill's block, for one to six people and whoever else
 * sits down. A plate goes round it. Everybody puts something on top, and when
 * it is high enough it is sent to somebody who could not come. Or it falls over.
 *
 * It is one person's turn at a time. After each person, one of the neighbours adds
 * something too, so one person alone still has company. Nobody is in charge:
 * everybody carries the plate as they last saw it,
 *
 *   [seat, nonce, cup, n, to, sent, what, by, nb, size, heap]
 *
 * and the largest `n`, which goes up by one a turn, is the truth. `to` is whose
 * turn it is, `what` is what `by` did (a food, or one of the words below), `nb` is what
 * the neighbour did, `size` is how high the plate was when it left or fell, and
 * `heap` is the food on it, from the bottom. `cup` goes up when you raise yours.
 *
 * If somebody leaves, it is the next person's turn. If somebody is there but does
 * nothing for a while, the next person can pass the plate on without them.
 *
 * Nothing here draws, makes a sound or has any words in it. engine.js shows it, world.js
 * has the words and the foods, and tools/check-table.mjs plays it.
 */
window.QT_TABLE = (() => {
  'use strict';
  // Where people sit, in cells, going round. The neighbours sit between them, and more of them come as it gets livelier.
  const SEATS = [[13, 8], [16, 8], [19, 8], [20, 10], [17, 10], [14, 10]];
  const FOLK = [[15, 8], [15, 10], [18, 10], [18, 8], [12, 8], [21, 10], [21, 8], [12, 10]];
  const ATE = 50, SENT = 51, FELL = 52, PASS = 53; // `what`, when it is not a food
  const READY = 10, MOST = 40, LIVELY = 5;         // high enough to send, the most things on a plate, and as lively as it gets
  const IDLE = 30000, STEP = 5000, TOAST = 9000, GLOW = 60000; // ms
  // What there is to put on it: how much higher it makes the plate, and which die it asks for. world.js says what each is.
  const FOODS = [null, [1, 'pro'], [1, 'ins'], [1, 'wis'], [2, 'pro'], [2, 'int'], [2, 'wis'], [2, 'cha'], [3, 'con'], [3, 'int'], [3, 'ins'], [3, 'cha'], [3, 'pro']];
  const SMALL = [1, 2, 3];

  const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
  const food = (n) => whole(n, FOODS.length - 1) && n > 0;
  const deed = (n) => n === 0 || food(n) || (n >= ATE && n <= PASS);
  /** Somebody else's claim, if it is one. */
  function clean(c) {
    if (!Array.isArray(c) || c.length !== 11 || !c.slice(0, 10).every((n) => whole(n, 1e6)) || !Array.isArray(c[10])) return null;
    const [seat, , , , to, , what, by, nb, , heap] = c;
    return seat < SEATS.length && to < SEATS.length && by < SEATS.length && deed(what) && (nb === 0 || nb === ATE || food(nb)) && heap.length <= MOST && heap.every(food) ? c : null;
  }
  function dice(n, salt) {
    let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  const high = (heap) => heap.reduce((a, k) => a + FOODS[k][0], 0);
  /** The three things in front of you: one of each size. Everybody sees the same three. */
  const offers = (n) => [1, 2, 3].map((size) => { const a = FOODS.map((f, k) => (f && f[0] === size ? k : 0)).filter(Boolean); return a[Math.floor(dice(n, size) * a.length)]; });
  /** How hard it is to put one more thing on. */
  const dcOf = (heap, k) => FOODS[k][0] + Math.floor(high(heap) / 7);

  /** A plate `heap` with one more thing done to it by a neighbour. They are careful, and they do not always add. */
  function neighbour(n, heap) {
    if (heap.length > 3 && dice(n, 9) < 0.18) return [ATE, heap.slice(0, -1)];
    const k = SMALL[Math.floor(dice(n, 7) * SMALL.length)]; return heap.length < MOST ? [k, [...heap, k]] : [0, heap];
  }
  /** What the table looks like after somebody's turn. `s` is [n, to, sent, what, by, nb, size, heap]. */
  function after(s, by, what, to) {
    const n = s[0] + 1; let heap = s[7], sent = s[2], size = 0;
    if (food(what)) heap = [...heap, what];
    else if (what === ATE) heap = heap.slice(0, -1);
    else if (what === SENT || what === FELL) { size = high(heap); heap = []; if (what === SENT) sent += 1; }
    const [nb, now] = neighbour(n, heap);
    return [n, to, sent, what, by, nb, size, now];
  }
  const further = (a, b) => (a[0] !== b[0] ? a[0] > b[0] : JSON.stringify(a) < JSON.stringify(b));

  /**
   * One person's view of the table. `seat` is null for somebody who is only walking past.
   *   tell()          there is something new to say to everybody else
   *   on(what, ...)   something happened: 'turn' (the new state), 'cup' (seat), 'cheers', 'move' (seat), 'full'
   */
  function table({ seat = null, nonce = 0, tell = () => {}, on = () => {} } = {}) {
    let s = [0, seat || 0, 0, 0, seat || 0, 0, 0, []], cup = 0, others = new Map(), since = 0, ticked = 0, over = false;
    const raised = new Map(); let glow = -1e9, heardAny = false;
    const cups = new Map();
    const here = () => { const a = [...others.keys()]; if (seat !== null) a.push(seat); return [...new Set(a)].sort((x, y) => x - y); };
    const following = (k) => { const a = here(); return a.find((x) => x > k) ?? a[0] ?? k; };
    /** Whose turn it is. If they have gone, it is whoever sits next. */
    const turn = () => (here().includes(s[1]) ? s[1] : following(s[1]));
    const set = (next, t) => { s = next; since = t; on('turn', s); };
    function lift(k, t) {
      raised.set(k, t); on('cup', k);
      if (here().every((x) => t - (raised.get(x) ?? -1e9) < TOAST) && t - glow > TOAST) { glow = t; raised.clear(); on('cheers'); }
    }
    function hear(claims, t) {
      const good = claims.map(clean).filter(Boolean), was = here().join();
      if (seat !== null) {
        const same = good.filter((c) => c[0] === seat && c[1] !== nonce);
        if (same.some((c) => c[1] < nonce)) { // two sat down on one chair. The other one keeps it
          const free = SEATS.findIndex((x, k) => !good.some((c) => c[0] === k)), mine = s[1] === seat && s[0] === 0; if (free < 0) { over = true; on('full'); return; }
          seat = free; if (mine) s = [...s.slice(0, 1), free, ...s.slice(2)]; on('move', free); tell();
        }
      }
      others = new Map(good.filter((c) => c[0] !== seat).map((c) => [c[0], c]));
      let best = s; for (const c of good) { const o = c.slice(3); if ((!heardAny && seat !== null && s[0] === 0 && o[0] >= 0 && c[0] !== seat && best === s) || further(o, best)) best = o; }
      if (good.length) heardAny = true;
      if (best !== s && JSON.stringify(best) !== JSON.stringify(s)) { set(best, t); tell(); }
      for (const [k, c] of others) { const id = `${k}:${c[1]}`; if (cups.has(id) && cups.get(id) !== c[2]) lift(k, t); cups.set(id, c[2]); }
      if (here().join() !== was) on('people', here());
      tick(t);
    }
    function tick(t) {
      const slept = ticked ? t - ticked : 0; ticked = t; since = since || t;
      if (slept > 4000) since = Math.min(t, since + slept); // our page was asleep, which says nothing about them. The news may have come in first
      if (seat === null || over || turn() === seat) return;
      const a = here(), k = turn(), order = (a.indexOf(seat) - a.indexOf(k) + a.length) % a.length;
      if (t - since > IDLE + order * STEP) act(PASS, t, k);
    }
    function act(what, t, by = seat) {
      if (over || (what !== PASS && turn() !== seat)) return false;
      set(after(s, by, what, following(by)), t); tell(); return true;
    }
    return {
      hear, tick, act, turn, following,
      raise(t) { cup += 1; lift(seat, t); tell(); },
      claim: () => (seat === null ? null : [seat, nonce, cup, ...s]),
      state: () => ({ n: s[0], to: turn(), sent: s[2], what: s[3], by: s[4], nb: s[5], size: s[6], heap: s[7] }),
      here, seat: () => seat,
      /** How lively it is, from 0 to 5: more people, plates sent off, and everybody drinking at once. */
      lively: (t) => { const n = here().length; return n ? Math.min(LIVELY, n - 1 + Math.min(2, s[2]) + (t - glow < GLOW ? 1 : 0)) : -1; },
    };
  }
  /** An empty chair, or -1. */
  const seatFor = (claims, from = 0) => { const got = claims.map(clean).filter(Boolean).map((c) => c[0]); for (let i = 0; i < SEATS.length; i++) { const k = (from + i) % SEATS.length; if (!got.includes(k)) return k; } return -1; };
  /** How many neighbours come. The first two are there all of Feast Week, whoever else is, and pass the salt. */
  const folkFor = (lively) => (lively < 0 ? 2 : Math.min(FOLK.length, 2 + Math.ceil(lively * 1.2)));
  return { SEATS, FOLK, FOODS, ATE, SENT, FELL, PASS, READY, LIVELY, clean, offers, dcOf, high, after, table, seatFor, folkFor, food };
})();
