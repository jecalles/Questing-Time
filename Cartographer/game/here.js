/*
 * Who else is here. The game asks in one place, and does not know who answers.
 *
 *   QT_HERE.join(hear, gone)   -> { tell(me), leave() }, or null for a game for one
 *
 * `hear` is called with [{ id, p }] for everybody else, whenever that changes;
 * `p` is whatever their game told us, so take nothing in it on trust. `gone`
 * is called if the answers stop for good.
 *
 * In the Claude artifact, the page's own room answers. Anywhere else, it is
 * api/here.mjs, if there is one. Neither keeps anything once people leave.
 */
window.QT_HERE = (() => {
  async function room(hear, gone) {
    const r = await window.claude.use('room');
    if (!r) return null;
    r.onPeers((ch) => hear(ch.peers.filter((k) => !k.sameTab && k.kind === 'viewer').map((k) => ({ id: k.peer, p: k.presence || {} }))), gone);
    return { tell: (p) => { r.presence(p).catch(() => {}); }, leave() {} };
  }

  // How long to wait between asking, in ms: with somebody in the same ring with the bean bag (`g`), in the arena (`a`), at the table (`f`) or talking (`w`, `t`), with somebody on the same map, with somebody anywhere, and alone.
  const QUICK = 450, NEAR = 900, SOME = 3000, ALONE = 5000, URL = 'api/here';
  async function service(hear, gone) {
    const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
    let me = null, timer = 0, asking = false, again = false, last = 0, gap = ALONE, missed = 0, over = false, quick = false;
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
        quick = !!me && !!(me.w || me.t || here.some((k) => k.p && ((me.g && k.p.g) || (me.a && k.p.a) || (me.f && k.p.f) || (k.p.m === me.m && (k.p.w || k.p.t)))));
        gap = here.some((k) => k.p && me && k.p.m === me.m) ? near() : here.length ? SOME : ALONE;
        if (me) hear(here);
      } catch (e) { missed += 1; gap = Math.min(60000, 4000 * 2 ** missed); if (missed > 6) { over = true; gone(); } }
      asking = false; next(again && !missed ? Math.max(0, near() - (performance.now() - last)) : gap); again = false;
    }
    const leave = () => { clearTimeout(timer); if (me) try { navigator.sendBeacon(URL, JSON.stringify({ id, gone: 1 })); } catch (e) { /* it is forgotten in a few seconds anyway */ } };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else ask(); });
    return {
      tell(p) { const quiet = !me; me = p; if (quiet) return ask(); if (gap < ALONE) next(Math.max(0, near() - (performance.now() - last))); },
      leave() { leave(); me = null; hear([]); },
    };
  }

  /** One short line of plain text, from somebody who could be anybody. api/here.mjs has the same function, and says what it is for. */
  function plain(s) {
    return typeof s === 'string' ? [...s.normalize('NFC').replace(/[\s\p{C}]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, 80).join('') : '';
  }

  const join = async (hear, gone) => { try { return await (window.claude && window.claude.use ? room : service)(hear, gone); } catch (e) { return null; } };
  return { join, plain };
})();
