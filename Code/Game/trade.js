/*
 * Two players swapping things. You offer, they offer, and both say yes.
 *
 * Nobody is in charge, and the service keeps nothing. Each of the two says over
 * and over what they are offering, and what they think of the other's offer:
 *
 *   [tag, them, rev, seen, step, copper, things]
 *
 * `tag` and `them` are the two players' numbers, as in company.js. `rev` starts
 * anywhere, so that no trade is mistaken for the last one, and goes up each time your
 * offer changes. `seen` is the `rev` of theirs that you have said yes
 * to. `things` is a list of item ids. The steps are:
 *
 *   0 OFFER   still choosing         1 YES     yes to exactly what they are offering now
 *   2 SHAKE   both have said yes, so it cannot be taken back      3 DONE   I have what you gave me
 *   4 OFF     no, or no longer
 *
 * If either changes their offer, the other's yes no longer counts. You take what they
 * are giving once you see that they are shaking hands on it too, and you only let go of
 * yours once they say that they have it. So if somebody drops out at the very last
 * moment, the worst that can happen is that one of you still has what you gave. Nothing
 * can ever be lost.
 *
 * At the end is which picture card is in a packet of sweets.
 *
 * Nothing here draws or has any words in it, and it does not know what is in your
 * bag. engine.js does, and tools/check-trade.mjs plays it with slow lines and people
 * who walk off.
 */
window.QT_TRADE = (() => {
  'use strict';
  const OFFER = 0, YES = 1, SHAKE = 2, DONE = 3, OFF = 4, BIG = 1e9, MOST = 8, COPPER = 1e6; // the most things, and copper, in one offer
  const PATIENT = 45000, AWAY = 20000, LINGER = 25000; // ms: how long you wait for an answer; how long somebody can be silent; and how long you go on saying that it is done
  const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
  /** Somebody else's claim, if it is one. */
  function clean(c) {
    if (!Array.isArray(c) || c.length !== 7 || !whole(c[0], BIG) || !c[0] || !whole(c[1], BIG) || !c[1] || c[0] === c[1]) return null;
    if (!whole(c[2], BIG) || !c[2] || !whole(c[3], BIG) || !whole(c[4], OFF) || !whole(c[5], COPPER) || !Array.isArray(c[6]) || c[6].length > MOST) return null;
    return c[6].every((s) => typeof s === 'string' && /^[a-zA-Z]{1,20}$/.test(s)) ? c : null;
  }

  /**
   * Your half of one trade.
   *   tell(claim)   say it to everybody
   *   on(what)      'here' (they have answered), 'offer' (theirs has changed), 'changed' (and you had said yes to the old one), 'yes' (they have said yes), 'shake', then 'got' (take what is in got()),
   *                 and then 'done' (let go of what is in gave()) or 'kept' (they went, so keep it). Or it stops: 'no', 'silent', 'gone'
   * got() and gave() are { copper, things }.
   */
  function trade({ tag, them, tell = () => {}, on = () => {}, t = 0, random = Math.random }) {
    let rev = 1 + Math.floor(random() * (BIG - 1e6)), seen = 0, step = OFFER, copper = 0, things = [], theirs = null, heard = 0, began = t, over = '', got = null, was = '', at = 0;
    const claim = () => [tag, them, rev, seen, step, copper, things];
    const say = () => { const key = JSON.stringify(claim()); if (key !== was) { was = key; tell(claim()); } };
    const agreed = () => !!theirs && theirs[2] === seen && theirs[3] === rev && theirs[4] >= YES && theirs[4] <= DONE;
    const stop = (what, now) => { over = what; at = now; if (step < DONE) step = OFF; say(); on(what); };
    function hear(claims, now) {
      if (over) return;
      const c = claims.find((k) => k && k[0] === them && k[1] === tag) || null;
      if (!c) return tick(now);
      if (!theirs && (c[4] === OFF ? c[3] !== rev : c[4] >= SHAKE)) return tick(now); // that is the last trade, not this one
      const old = theirs; theirs = c; heard = now;
      if (step === DONE) { // you have theirs: have they got yours?
        if (c[3] === rev && c[4] === DONE) { over = 'done'; at = now; on('done'); } else if (c[4] === OFF) stop('kept', now);
        return;
      }
      if (c[4] === OFF) return stop(old ? 'gone' : 'no', now);
      const news = !old ? ['here'] : old[2] !== c[2] ? [step === YES ? 'changed' : 'offer'] : []; // told once everything below is settled
      if (step === YES && c[2] !== seen) { step = OFFER; seen = 0; }
      if (step === SHAKE && !agreed() && c[4] < SHAKE) { step = OFFER; seen = 0; news.push('changed'); } // they changed their mind before they knew
      if (c[4] >= YES && c[3] === rev && !(old && old[4] >= YES && old[3] === rev)) news.push('yes');
      if (step === YES && agreed()) { step = SHAKE; news.push('shake'); }
      if (step === SHAKE && agreed() && c[4] >= SHAKE) { step = DONE; got = { copper: c[5], things: c[6].slice() }; say(); news.forEach(on); on('got'); if (c[4] === DONE) { over = 'done'; at = now; on('done'); } return; }
      say(); news.forEach(on); tick(now);
    }
    function tick(now) {
      if (over) return;
      if (!theirs && now - began > PATIENT) return stop('silent', now);
      if (theirs && now - heard > AWAY) stop(step === DONE ? 'kept' : 'gone', now);
      else say();
    }
    return {
      hear, tick, claim,
      /** Change what you are offering. False if it is too late. */
      offer(c, list) { if (over || step >= SHAKE) return false; copper = Math.max(0, Math.min(COPPER, c | 0)); things = list.slice(0, MOST); rev += 1; seen = 0; step = OFFER; say(); return true; },
      yes() { if (over || step !== OFFER || !theirs) return false; seen = theirs[2]; step = YES; say(); return true; },
      wait() { if (over || step !== YES) return false; rev += 1; seen = 0; step = OFFER; say(); return true; },
      off(now) { if (over || step >= SHAKE) return false; over = 'off'; at = now; step = OFF; say(); return true; },
      theirs: () => (theirs ? { copper: theirs[5], things: theirs[6], yes: theirs[4] >= YES && theirs[4] <= DONE && theirs[3] === rev } : null),
      gave: () => ({ copper, things: things.slice() }), got: () => got, step: () => step, over: () => over,
      /** Can you stop saying anything about it? */
      spent: (now) => !!over && now - at > LINGER,
    };
  }
  /** Is this somebody asking you to trade with them? And what to say if you would rather not. */
  const asks = (c, tag) => !!c && c[1] === tag && c[4] < SHAKE;
  const refuse = (c) => [c[1], c[0], 1, c[2], OFF, 0, []];

  // ---- the picture cards, which are there to be swapped
  // Which card is in a packet. Three of them hardly ever turn up for you, and which three goes
  // by your adventurer's own number: so yours are easy for somebody else to find.
  const SCARCE = 3, ODDS = 5; // how many are scarce, and how many times likelier each of the rest is
  const scarce = (seed, n) => { let k = Math.abs(Math.floor(seed)) || 1; const all = Array.from({ length: n }, (_, i) => i), out = []; while (out.length < SCARCE) { k = (k * 48271 + 11) % 2147483647; out.push(all.splice(k % all.length, 1)[0]); } return out; };
  function packet(seed, n, random = Math.random) {
    const few = scarce(seed, n), bag = Array.from({ length: n }, (_, i) => i).flatMap((i) => Array(few.includes(i) ? 1 : ODDS).fill(i));
    return bag[Math.floor(random() * bag.length)];
  }
  return { OFFER, YES, SHAKE, DONE, OFF, MOST, COPPER, clean, trade, asks, refuse, scarce, packet };
})();
