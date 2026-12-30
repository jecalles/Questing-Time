/*
 * The bean bag: a ring of people keeping it in the air. One person can play, and
 * so can six. There is a ring on the College quad, with Tibb and Orsa, and one in
 * the town square, with Posy and Bess. The two have nothing to do with each other.
 *
 * Between two people who are playing, the bag always goes by way of one of those
 * hosts, who never miss. So the count goes up by two each time somebody kicks.
 *
 * Players hear from each other about once a second, and nobody is in charge.
 * So everybody carries a claim, the last thing they did with the bag:
 *
 *   [seat, nonce, run, count, to, wild]
 *
 * "In this run I made it `count`, and it is coming down at seat `to`." The
 * furthest claim is where the bag is, and only the person it is coming to can
 * take it further. `to` is OVER when somebody missed. Nobody's clock matters:
 * your flight begins when you hear that it is yours, and until then the bag
 * hangs in the air. `wild` is how badly it was kicked, from 0 to 3.
 *
 * Nothing here draws or makes a sound. engine.js does, and tools/check-bag.mjs
 * plays it with slow lines and people who walk off.
 */
window.QT_BAG = (() => {
  'use strict';
  const OVER = 9, RECORD = 21;
  // Where everybody stands, in cells from the middle of the ring. A seat is a place in this list.
  const ROUND = [[-3, 0], [3, 0], [-2, 2], [2, -2], [-2, -2], [2, 2]];
  /** One ring, on one map. `use` is what world.js calls joining in, and `best` is what the panel says there is to beat. */
  const pitch = (middle, north, south, use, best) => ({
    middle, use, best, seats: ROUND.map(([x, y]) => [middle[0] + x, middle[1] + y]),
    hosts: [{ id: north, at: [middle[0], middle[1] - 2] }, { id: south, at: [middle[0], middle[1] + 2] }],
  });
  const PLACES = {
    quad: pitch([18, 12], 'tibb', 'orsa', 'beanbag', 'Tibb and Orsa\'s best'),
    square: pitch([12, 10], 'posy', 'bess', 'squarebag', 'The best at the College'),
  };
  const DROP = 240, PASS = 520, RISE = 700, EARLY = 0.4, CLEAN = 55, LOST = 9000, GRACE = 1500;

  const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
  /** Somebody else's claim, if it is one. */
  function clean(c) {
    if (!Array.isArray(c) || c.length !== 6) return null;
    const [seat, nonce, run, count, to, wild] = c;
    return whole(seat, ROUND.length - 1) && whole(nonce, 1e6) && whole(run, 1e6) && whole(count, 998) && (whole(to, ROUND.length - 1) || to === OVER) && whole(wild, 3) ? [seat, nonce, run, count, to, wild] : null;
  }
  /** Is claim a further on than claim b? Everybody gets the same answer, whatever order they hear in. */
  function further(a, b) {
    if (!b) return true;
    if (a[2] !== b[2]) return a[2] > b[2];
    if (a[3] !== b[3]) return a[3] > b[3];
    if (a[0] === b[0] && a[1] === b[1]) return a[4] !== b[4]; // the same person has changed their mind about where it goes
    if ((a[4] === OVER) !== (b[4] === OVER)) return a[4] === OVER;
    return a[0] !== b[0] ? a[0] < b[0] : a[1] < b[1];
  }

  function chance(run, count) {
    let h = Math.imul(run + 1, 0x9e3779b1) ^ Math.imul(count + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
  }
  /** How long it takes to come down to you, in ms. It gets quicker, and a wild one is harder to guess. */
  const flight = (run, count, wild) => Math.round(Math.max(600, 1150 - count * 9) * (1 + (chance(run, count) - 0.5) * (0.2 + wild * 0.14)));
  /** How far out you can be, either way, in ms. `die` is your Prowess. */
  const leeway = (count, die, wild) => Math.max(80, 95 + die * 8 - wild * 9 - Math.max(0, count - RECORD - 1));

  /**
   * One person's view of the ring on the map `at`. `seat` is null for somebody who is only watching.
   *   tell(claim)     say it to everybody else
   *   on(what, who)   'kick' (seat, or a host's id), 'clean', 'scuff', 'early', 'over' (count), 'lost' (count), 'move' (seat), 'full'
   */
  function ring({ at: map = 'quad', seat = null, nonce = 0, die = 6, tell = () => {}, on = () => {} }) {
    const { seats: SEATS, middle: MIDDLE, hosts: HOSTS } = PLACES[map], host = (count) => HOSTS[(count >> 1) % 2];
    let others = [], cur = null, legs = [], mine = seat === null ? null : [seat, nonce, 0, 0, OVER, 0];
    let swung = false, topRun = 0, played = 0, stopped = 0, given = null; // given up on: a claim that nobody ever answered
    const taken = () => [...others.map((c) => c[0]), ...(seat === null ? [] : [seat])].sort((a, b) => a - b);
    const live = () => !!cur && cur[4] !== OVER;
    const yours = () => live() && seat !== null && cur[4] === seat;
    const after = (from) => { const all = taken(); return all.find((s) => s > from) ?? all[0]; };
    const claim = (run, count, to, wild) => { mine = [seat, nonce, run, count, to, wild]; tell(mine); return mine; };

    /** Where the bag is at time t: { x, y } in cells, `up` in pixels, and the leg it is on. */
    function where(t) {
      const leg = legs.find((k) => t < k.t0 + k.ms) || legs[legs.length - 1];
      if (!leg) return null;
      const p = Math.max(0, Math.min(1, (t - leg.t0) / leg.ms)), at = (i) => leg.from[i] + (leg.to[i] - leg.from[i]) * p;
      if (leg.kind === 'hang') { // up, and it stays up until we hear
        const q = 1 - (1 - p) ** 2;
        return { x: leg.from[0] + (leg.to[0] - leg.from[0]) * q, y: leg.from[1] + (leg.to[1] - leg.from[1]) * q, up: 4 + 58 * q + (p === 1 ? Math.sin((t - leg.t0) / 300) * 2 : 0), leg, p };
      }
      if (leg.kind === 'fall') return { x: at(0), y: at(1), up: leg.up * (1 - p * p), leg, p };
      return { x: at(0), y: at(1), up: 4 + (leg.up || 16) * 4 * p * (1 - p), leg, p };
    }

    function follow(c, t) {
      const was = where(t), knew = !!cur && cur[2] === c[2];
      cur = c; swung = false; topRun = Math.max(topRun, c[2]); legs = [];
      let at = t; const add = (k) => { legs.push({ ...k, t0: at }); at += k.ms; };
      if (c[4] === OVER) {
        const [x, y] = SEATS[c[0]];
        add({ kind: 'fall', ms: 260, from: was ? [was.x, was.y] : [x, y], to: [x + (x < MIDDLE[0] ? 0.6 : -0.6), y + 0.3], up: was ? was.up : 0 });
        stopped = t; on('over', c[3]); return;
      }
      const h = host(c[3]), to = SEATS[c[4]];
      if (c[3] > 0 && knew) {
        if (c[0] !== seat && was) add({ kind: 'fall', ms: DROP, from: [was.x, was.y], to: SEATS[c[0]], up: was.up });
        add({ kind: 'pass', ms: PASS, from: SEATS[c[0]], to: h.at, up: 14, by: c[0], count: c[3] - 1 });
      }
      if (c[4] === seat) { const ms = flight(c[2], c[3], c[5]); add({ kind: 'yours', ms, from: h.at, to, up: 12 + ms / 40, by: h.id, count: c[3] }); }
      else add({ kind: 'hang', ms: RISE, from: h.at, to, by: h.id, count: c[3] });
    }

    /** What everybody else is saying now. */
    function hear(claims, t) {
      others = claims.map(clean).filter(Boolean);
      if (seat !== null && others.some((c) => c[0] === seat && c[1] < nonce)) { // two people in one place: one of them moves
        const free = SEATS.findIndex((_, i) => !others.some((c) => c[0] === i));
        if (free < 0) { on('full'); return; }
        seat = free; mine = [seat, ...mine.slice(1)]; tell(mine); on('move', seat);
      }
      let best = cur;
      for (const c of others) if (c[2] > 0 && further(c, best) && !(given && c[2] === given[2] && c[3] <= given[3])) best = c;
      if (best !== cur) follow(best, t);
    }

    function tick(t) {
      for (const k of legs) if (k.by !== undefined && !k.said && t >= k.t0) { k.said = true; on('kick', k.by, k.count); }
      if (!live()) return;
      const last = legs[legs.length - 1], due = last.t0 + last.ms;
      if (yours()) {
        if (t > due + leeway(cur[3], die, cur[5])) follow(claim(cur[2], cur[3], OVER, 0), t);
      } else if (seat !== null && cur[0] === seat && cur[1] === nonce && t > due + GRACE && !taken().includes(cur[4])) {
        follow(claim(cur[2], cur[3], after(seat), cur[5]), t); // whoever it was going to has gone
      } else if (t > due + LOST) { given = cur; cur = [...cur.slice(0, 4), OVER, 0]; stopped = t; on('lost', cur[3]); }
    }

    /** Your foot. Too early is as bad as too late, but nothing counts until it is well on its way to you. */
    function kick(t) {
      tick(t);
      if (seat === null) return;
      if (!live()) { if (t - stopped > 700) follow(claim(topRun + 1, 0, seat, 0), t); return; }
      if (!yours() || swung) return;
      const leg = legs[legs.length - 1], due = leg.t0 + leg.ms, off = t - due, room = leeway(cur[3], die, cur[5]);
      if (leg.kind !== 'yours' || t < leg.t0 + leg.ms * EARLY) return;
      if (off < -room) { swung = true; on('early'); return; }
      const good = Math.abs(off) <= CLEAN, bad = Math.abs(off) > room * 0.6;
      const [, , run, count, , wild] = cur;
      played = run; on(good ? 'clean' : bad ? 'scuff' : 'fair');
      follow(claim(run, Math.min(998, count + 2), after(seat), good ? Math.max(0, wild - 1) : bad ? Math.min(3, wild + 1) : wild), t);
    }

    return {
      map, hear, tick, kick, where, live, yours,
      /** For drawing: when it reaches your foot, and how close is close enough. */
      due() { if (!yours() || swung) return null; const k = legs[legs.length - 1]; return { at: k.t0 + k.ms, from: k.t0, room: leeway(cur[3], die, cur[5]) }; },
      /** The count to show: the bag in the air has been kicked this many times. */
      count(t) { if (!cur) return 0; let n = null; for (const k of legs) if (k.count !== undefined && t >= k.t0) n = k.count; return n ?? (legs.some((k) => k.count !== undefined) ? Math.max(0, cur[3] - 2) : cur[3]); },
      state: () => ({ cur, seat, mine, players: taken(), next: live() ? cur[4] : null, partOf: !!cur && played === cur[2] }),
    };
  }
  const seatFor = (claims) => ROUND.findIndex((_, i) => !claims.some((c) => c && c[0] === i));
  return { OVER, RECORD, PLACES, clean, further, flight, leeway, ring, seatFor };
})();
