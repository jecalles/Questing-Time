/*
 * Who else is here. The game asks in one place, and does not know who answers.
 *
 *   QT_HERE.join(hear, gone)   -> { tell(me), leave() }, or null for a game for one
 *
 * `hear` is called with [{ id, p }] for everybody else, whenever that changes;
 * `p` is whatever their game told us, so take nothing in it on trust. Its second
 * argument is true when you have only just come, or come back: whoever is there
 * then was there already. `gone` is called if the answers stop for good.
 *
 *   QT_HERE.door()             -> newcomers(people, back, at): which of them have just come
 *
 * In the Claude artifact, the page's own room answers. Anywhere else, it is
 * api/here.mjs, if there is one. Neither keeps anything once people leave.
 */
window.QT_HERE = (() => {
  async function room(hear, gone) {
    const r = await window.claude.use('room');
    if (!r) return null;
    const came = performance.now(); // the first few answers are the room filling up
    r.onPeers((ch) => hear(ch.peers.filter((k) => !k.sameTab && k.kind === 'viewer').map((k) => ({ id: k.peer, p: k.presence || {} })), performance.now() - came < 4000), gone);
    return { tell: (p) => { r.presence(p).catch(() => {}); }, leave() {} };
  }

  // How long to wait between asking, in ms: with somebody in the same ring with the bean bag (`g`), in the arena (`a`), at the table (`f`), swapping things (`s`) or talking (`w`, `t`), with somebody on the same map, with somebody anywhere, and alone.
  const QUICK = 450, NEAR = 900, SOME = 3000, ALONE = 5000, URL = 'api/here';
  const AWAY = 20000; // with no answer for this long, you have been away
  async function service(hear, gone) {
    const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
    let me = null, timer = 0, asking = false, again = false, last = 0, gap = ALONE, missed = 0, over = false, quick = false, heard = -1e9;
    const near = () => (quick ? QUICK : NEAR);
    const post = (body) => fetch(URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    // Is anybody answering? A plain folder of files is not, and then this is a game for one.
    try { const r = await post({ id }); if (!r.ok || !Array.isArray((await r.json()).here)) return null; } catch (e) { return null; }
    const next = (ms) => { clearTimeout(timer); if (!over) timer = setTimeout(ask, ms); };
    async function ask() {
      if (!me || document.hidden) return;
      if (asking) { again = true; return; }
      asking = true; last = performance.now();
      try {
        const r = await post({ id, p: me }); if (!r.ok) throw new Error(r.status);
        const { here } = await r.json(); missed = 0;
        quick = !!me && !!(me.w || me.t || here.some((k) => k.p && ((me.g && k.p.g) || (me.a && k.p.a) || (me.f && k.p.f) || (me.s && k.p.s) || (k.p.m === me.m && (k.p.w || k.p.t)))));
        gap = here.some((k) => k.p && me && k.p.m === me.m) ? near() : here.length ? SOME : ALONE;
        if (me) { const at = performance.now(); hear(here, at - heard > AWAY); heard = at; }
      } catch (e) { missed += 1; gap = Math.min(60000, 4000 * 2 ** missed); if (missed > 6) { over = true; gone(); } }
      asking = false; next(again && !missed ? Math.max(0, near() - (performance.now() - last)) : gap); again = false;
    }
    const leave = () => { clearTimeout(timer); if (me) try { navigator.sendBeacon(URL, JSON.stringify({ id, gone: 1 })); } catch (e) { /* it is forgotten in a few seconds anyway */ } };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else ask(); });
    return {
      tell(p) { const quiet = !me; me = p; if (quiet) return ask(); if (gap < ALONE) next(Math.max(0, near() - (performance.now() - last))); },
      leave() { leave(); me = null; heard = -1e9; hear([], true); },
    };
  }

  /** One short line of plain text, from somebody who could be anybody. api/here.mjs has the same function, and says what it is for. */
  function plain(s) {
    return typeof s === 'string' ? [...s.normalize('NFC').replace(/[\s\p{C}]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, 80).join('') : '';
  }

  /**
   * Who has just come in. A game has a new id each time its page is loaded, and is not here at all while
   * its tab is out of sight, so somebody with the same name and look within five minutes is the same person
   * coming back, and not news. `people` is [{ id, n, r, o }], and `at` is the time in ms.
   */
  const AGAIN = 5 * 60000;
  function door() {
    const seen = new Map(), names = (q) => [`id ${q.id}`, `is ${q.n} ${q.r} ${JSON.stringify(q.o || 0)}`];
    let last = [];
    return (people, back, at) => {
      for (const q of last) for (const k of names(q)) seen.set(k, at); // here until now, however long ago we last heard
      last = [...people];
      return people.filter((q) => { const known = names(q).some((k) => at - seen.get(k) < AGAIN); for (const k of names(q)) seen.set(k, at); return !known && !back; });
    };
  }

  const join = async (hear, gone) => { try { return await (window.claude && window.claude.use ? room : service)(hear, gone); } catch (e) { return null; } };
  return { join, plain, door };
})();
