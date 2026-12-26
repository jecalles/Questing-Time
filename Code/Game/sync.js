/*
 * Carrying on from another device. save.js keeps the game in this browser, and that is
 * still the copy you play from. This sends it to api/save.mjs a few seconds after it
 * changes, and finds out whether another device has done the same since.
 *
 *   check()        -> { what: 'same' | 'newer' | 'both' | 'none', save }   ask the server. `both`: each has something the other has not
 *   wrote()           the game has just been saved here
 *   push()            send it now
 *   take(save)        play from the server's copy, from here on
 *   keep()            play from this one, and let it replace the server's
 *   join(code)     -> 'ok' | 'wrong' | 'slow' | 'lost'                     this device belongs to that player now
 *   recode()       -> the same                                             a new code, and other devices are signed out
 *   on(fn)            fn({ what, save }) when a save was refused, because another device has saved since
 *
 * With no server, or no line to it, the game goes on from the browser and sends what it
 * has when it can. Nothing here draws or asks anything: engine.js does, and
 * tools/check-sync.mjs plays it with several devices and lines that drop.
 */
window.QT_SYNC = (() => {
  const URL = 'api/save', KEY = 'qt-board-sync-v1', KEEP = window.QT_SAVE;
  const SOON = 4000, GAP = 20000; // ms: how long after a change, and how long between one save and the next
  const SMALL = 120; // seconds of play. If less than this would be lost, there is nothing to choose between
  let off = !!(window.claude && window.claude.use), timer = 0, sending = null, last = -1e9, tell = () => {}, stuck = false, trouble = 0;

  // What this device knows: { token, code, rev, n, done, sent: [{ mark, n }], hero, played, out }. `n` counts saves here, and `done` is the last that the server has.
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function change(fn) { const m = read(); fn(m); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* a private window */ } return m; }
  const letters = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const played = (s) => Object.values((s && s.days) || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const dirty = (m) => (m.n || 0) !== (m.done || 0);

  /** Ask the server something. What comes back always says one of: ok, off (there is none), lost (no line), slow (too often), or what it answered. */
  async function post(body, last2) {
    let r; try { r = await fetch(URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: !!last2 }); } catch (e) { trouble += 1; return { lost: true }; }
    let k = null; try { k = await r.json(); } catch (e) { /* a page, and not an answer */ }
    if (r.status === 503 || r.status === 501 || r.status === 405 || (r.status === 404 && !(k && k.wrong))) { off = true; return { off: true }; }
    if (r.status === 429) { trouble += 1; return { slow: true }; }
    if (!k || (!r.ok && !k.wrong && !k.out)) { trouble += 1; return { lost: true }; }
    trouble = 0;
    if (k.out) change((m) => { m.out = 1; });
    return r.ok ? { ...k, ok: true } : k;
  }
  /** The server's newest save has this mark. If it is one of ours, then it arrived. */
  function known(r) {
    return change((m) => {
      if (r.code) m.code = r.code;
      const mine = (m.sent || []).find((k) => k.mark === r.mark);
      if (mine && !(m.rev > r.rev)) { m.rev = r.rev; m.done = Math.max(m.done || 0, mine.n); m.played = mine.played; m.hero = mine.hero; m.sent = m.sent.filter((k) => k.n > mine.n); }
    });
  }
  function parse(text) { try { return JSON.parse(text); } catch (e) { return null; } }
  /** The server has something newer. Is there anything here that it has not got? */
  function compare(r) {
    const theirs = parse(r.save), mine = KEEP.read(), m = read(); if (!theirs) return { what: 'none' };
    const lose = mine && dirty(m) && (mine.hero !== m.hero || played(mine) - (m.played || 0) >= SMALL);
    return { what: lose ? 'both' : 'newer', save: theirs, rev: r.rev };
  }

  let checking = null;
  function check() { return checking || (checking = look().finally(() => { checking = null; })); }
  async function look() {
    const m = read(); if (off || !m.token || m.out) return { what: 'none' };
    if (sending) await sending;
    if (!read().code) return { what: 'none' }; // it has never answered, so there is nothing there yet
    const r = await post({ do: 'get', token: m.token, rev: read().rev || 0 });
    if (!r.ok) return { what: 'none' };
    const now = known(r);
    if (r.rev === now.rev) { if (dirty(now)) soon(); return { what: 'same' }; }
    if (!r.save) return { what: 'none' };
    const k = compare(r); stuck = k.what !== 'none'; return k;
  }

  /** Send what is here. `end` is for a page that is going away, when there may be no time for the answer. */
  function push(end) {
    clearTimeout(timer); timer = 0;
    if (sending && !end) return sending.then(() => { if (!stuck && dirty(read())) soon(); });
    const job = send(end); if (end) return job;
    sending = job.finally(() => { sending = null; }); return sending;
  }
  async function send(end) {
    const s = KEEP.read(); let m = read();
    if (off || stuck || m.out || !s || !s.hero || (m.code && !dirty(m))) return;
    if (end && !m.code && sending) return; // the first one is on its way
    const mark = letters(8), n = m.n || 0;
    m = change((k) => { if (!k.token) { k.token = letters(24); delete k.code; } k.sent = [...(k.sent || []), { mark, n, played: played(s), hero: s.hero }].slice(-6); }); // written down before it goes, in case the answer never comes
    if (read().token !== m.token) return; // this browser keeps nothing, so it would be somebody new every time
    last = performance.now();
    const body = { token: m.token, hero: s.hero, mark, save: JSON.stringify(s) };
    const r = await post(m.code ? { do: 'put', rev: m.rev || 0, over: !!m.over, ...body } : { do: 'new', ...body }, end);
    if (r.ok && r.clash) { const now = known(r); if (now.rev === r.rev) return soon(); const k = compare(r); if (!stuck && k.what !== 'none') { stuck = true; tell(k); } return; }
    if (r.ok) { if (m.over) change((k) => { delete k.over; }); known({ mark, ...r }); if (r.mark && r.mark !== mark) change((k) => { if (!k.rev) k.rev = r.rev; }); }
    if (!r.off && !r.out && dirty(read())) soon();
  }
  function soon() {
    if (off || stuck || timer) return;
    timer = setTimeout(() => { timer = 0; push(); }, Math.max(SOON, GAP - (performance.now() - last)) * Math.min(16, 2 ** trouble));
  }

  function took(save, rev) { change((m) => { m.rev = rev; m.done = m.n = (m.n || 0) + 1; m.sent = []; m.played = played(save); m.hero = save.hero; delete m.out; }); KEEP.write(save); stuck = false; }
  /** What should be true whichever save is kept: a scene that you have seen has been seen, and time that you have played has been played. */
  function both(to, from) {
    if (!from || to.hero !== from.hero) return to;
    const heard = { ...to.heard }, days = { ...to.days };
    for (const [k, v] of Object.entries(from.heard || {})) if (k.startsWith('film:')) heard[k] = v;
    for (const [d, s] of Object.entries(from.days || {})) days[d] = Math.max(days[d] || 0, Number(s) || 0);
    return { ...to, heard, days };
  }
  window.addEventListener('online', () => { trouble = 0; clearTimeout(timer); timer = 0; if (dirty(read())) soon(); });
  return {
    check, push, wrote() { change((m) => { m.n = (m.n || 0) + 1; }); soon(); },
    on(fn) { tell = fn; },
    take(k) { const mine = KEEP.read(), save = both(k.save, mine), more = JSON.stringify(save) !== JSON.stringify(k.save); took(save, k.rev); if (more) { change((m) => { m.n += 1; }); soon(); } },
    keep(k) { const mine = KEEP.read(); KEEP.write(both(mine, k.save)); change((m) => { m.rev = k.rev; m.n = (m.n || 0) + 1; m.sent = []; m.over = 1; }); stuck = false; return push(); },
    async join(code) {
      const old = read(), s = KEEP.read();
      if (s && !old.out && !stuck && (!old.code || dirty(old))) { await push(); if (off) return 'lost'; const m = read(); if (!m.code || dirty(m)) return 'lost'; } // nobody is replaced here until the server has them
      const token = letters(24), r = await post({ do: 'join', token, code });
      if (r.wrong) return 'wrong'; if (r.slow) return 'slow'; const save = r.ok && parse(r.save); if (!save) return 'lost';
      change((m) => { for (const k of Object.keys(m)) delete m[k]; m.token = token; m.code = r.code; });
      took(save, r.rev); return 'ok';
    },
    async recode() { const m = read(); if (!m.code || m.out) return 'lost'; const r = await post({ do: 'code', token: m.token }); if (!r.ok) return r.slow ? 'slow' : 'lost'; change((k) => { k.code = r.code; }); return 'ok'; },
    /** The code for this player, once there is one. */
    code: () => { const m = read(); return m.out ? null : m.code || null; },
    /** Where the save is: 'off' (only here), 'out' (this device has been signed out), 'kept' or 'waiting'. */
    state: () => { const m = read(); return off ? 'off' : m.out ? 'out' : m.code && (!dirty(m) || !trouble) ? 'kept' : 'waiting'; },
    /** The server had something newer, and nobody has been asked about it yet. */
    behind: () => stuck,
    peek: read, // for tests
  };
})();
