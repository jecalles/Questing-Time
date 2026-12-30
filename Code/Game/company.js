/*
 * Setting out together. You ask somebody, they say yes, and from then on you are
 * in one company: you share a clock, and can go wherever the others go.
 *
 * Nobody is in charge. Everybody in the world carries a claim:
 *
 *   [tag, band, ask, clock]
 *
 * `tag` is a number for you, made up when the page loads. `band` is the company's
 * number, or 0. `ask` is the tag of somebody you are asking, or minus the tag of
 * somebody you are saying no to. `clock` is your game's clock, in hundredths of an
 * hour. Whoever answers yes picks the number, and asks back; the one who asked
 * first takes the same number. Then you are together.
 *
 * The company's clock is the furthest on of everybody's, so nobody's day goes
 * backwards, and nothing that waits until tomorrow waits twice. When you part, you
 * keep the day you have.
 *
 * Nothing here draws or has any words in it. engine.js does, and
 * tools/check-company.mjs plays it with slow lines and people who walk off.
 */
window.QT_COMPANY = (() => {
  'use strict';
  const MOST = 6, BIG = 1e9;
  const PATIENT = 45000, SHY = 8000, BRIEF = 20000; // ms: how long you go on asking, saying no, and saying yes
  const AWAY = 60000, LONG = 20 * 60000; // not heard from; and gone for so long that it is over
  const whole = (n) => Number.isInteger(n) && n >= 0 && n <= BIG;
  /** Somebody else's claim, if it is one. */
  const clean = (c) => (Array.isArray(c) && c.length === 4 && whole(c[0]) && c[0] && whole(c[1]) && whole(Math.abs(c[2])) && whole(c[3]) ? c.slice() : null);
  const some = (random) => 1 + Math.floor(random() * (BIG - 1));

  /**
   * One person's part in it.
   *   tag, band    from before, if the page has only been loaded again
   *   on(what, tag)   'asked' (by them), 'together', 'no', 'silent' (they never answered), 'parted' (they left), 'away', 'back', 'over', 'full'
   */
  function company({ tag = 0, band = 0, tell = () => {}, on = () => {}, random = Math.random } = {}) {
    tag = tag || some(random);
    let ask = 0, since = 0, clock = 0, others = new Map(), said = '';
    const men = new Map(); // tag -> { at, away }: whoever is in it, and when we last heard
    const deaf = new Map(); // tag -> until when a question of theirs is old news
    const asking = new Set(); // whose question we have passed on, and not answered
    const claim = () => [tag, band, ask, Math.round(clock * 100)];
    const say = () => { const c = claim(), key = c.join(); if (key !== said) { said = key; tell(c); } };
    const inBand = (b) => (b ? [...others.values()].filter((c) => c[1] === b) : []);
    const set = (a, t) => { ask = a; since = t; };
    function enter(b) { if (band !== b) { men.clear(); band = b; } }
    function leave() { band = 0; men.clear(); }

    /** What everybody else is saying. */
    function hear(claims, t) {
      others = new Map(claims.map(clean).filter((c) => c && c[0] !== tag).map((c) => [c[0], c]));
      for (const [who, c] of others) {
        if (c[2] !== tag) { asking.delete(who); if (c[2] !== -tag) deaf.delete(who); }
        else if (ask === who) { // each of you is asking the other, so that is a yes. Whoever answered has the number
          if (!band || c[1] !== band) { if (c[1] && (tag > who || !inBand(band).length)) enter(c[1]); else if (!band && tag < who) enter(some(random)); }
        } else if (!(band && c[1] === band) && !asking.has(who) && !(deaf.get(who) > t)) { asking.add(who); on('asked', who); }
        if (c[2] === -tag && ask === who) { set(0, t); on('no', who); }
      }
      for (const c of inBand(band)) {
        const m = men.get(c[0]);
        if (!m) { men.set(c[0], { at: t, away: false }); on('together', c[0]); } else { if (m.away) on('back', c[0]); m.at = t; m.away = false; }
        if (ask === c[0] && c[2] !== tag) set(0, t);
      }
      for (const who of [...men.keys()]) if (others.has(who) && others.get(who)[1] !== band) { men.delete(who); on('parted', who); if (!men.size) { leave(); on('over', who); } }
      tick(t);
    }
    function tick(t) {
      if (ask > 0 && men.has(ask) && t - since > BRIEF) set(0, t);
      else if (ask > 0 && !men.has(ask) && t - since > PATIENT) { const who = ask; set(0, t); if (band && !men.size) leave(); on('silent', who); }
      else if (ask < 0 && t - since > SHY) set(0, t);
      for (const [who, m] of [...men]) {
        if (!m.away && t - m.at > AWAY) { m.away = true; on('away', who); }
        if (t - m.at > LONG) { men.delete(who); if (!men.size) { leave(); on('over', who); } }
      }
      say();
    }
    return {
      hear, tick, claim,
      /** Ask somebody to set out with you. */
      invite(who, t) { if (men.size + 2 > MOST) return on('full', who); set(who, t); return tick(t); },
      /** Answer somebody who has asked you. */
      answer(who, yes, t) {
        asking.delete(who); const c = others.get(who);
        if (!yes || !c) { deaf.set(who, t + PATIENT + SHY); set(-who, t); return tick(t); }
        const theirs = inBand(c[1]).length - 1, mine = men.size;
        if (Math.max(theirs, mine) + 2 > MOST) { set(-who, t); return on('full', who); }
        if (!band || theirs > mine) enter(c[1] || band || some(random));
        set(who, t); return tick(t);
      },
      part(t) { leave(); set(0, t); tick(t); },
      /** Your own clock, and the company's: whichever is further on. */
      time(mine) { clock = mine; let far = mine; for (const c of inBand(band)) if (men.has(c[0])) far = Math.max(far, c[3] / 100); return far > mine + 0.02 ? far : mine; },
      has: (who) => men.has(who), away: (who) => !!men.get(who) && men.get(who).away, men: () => [...men.keys()],
      tag: () => tag, band: () => band, asked: () => ask,
    };
  }
  return { MOST, clean, company };
})();
