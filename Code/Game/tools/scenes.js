/**
 * The list of cut scenes at http://localhost:5210/scenes (see serve.mjs). It isn't part of the game.
 *
 * It runs before anything else, and hides the browser's storage from the game, so a real save
 * is never read or written here. Then it walks somebody new into the square, and lists every scene.
 */
(() => {
  const kept = new Map(), fake = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); }, clear: () => kept.clear(), key: (i) => [...kept.keys()][i] || null, get length() { return kept.size; } };
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, value: fake });
  const real = window.fetch; window.fetch = (u, o) => (/(^|\/)api\//.test(String(u && u.url || u)) ? Promise.reject(new Error('not from here')) : real(u, o));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f) => { for (let i = 0; i < 200; i++) { const v = f(); if (v) return v; await wait(50); } throw new Error('the game did not get that far'); };
  const button = (words) => [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.includes(words));
  window.addEventListener('load', async () => {
    await until(() => window.__qt && button('New adventurer')); button('New adventurer').click();
    (await until(() => document.querySelector('#panel input'))).value = 'Usher'; document.querySelector('#panel input').dispatchEvent(new Event('input', { bubbles: true }));
    (await until(() => button('Walk into the square'))).click(); await until(() => __qt.film && __qt.film()); document.querySelector('#film-skip').click(); (await until(() => button('Put it back'))).click(); // the opening, which is in the list as well
    const list = document.createElement('div'); list.id = 'usher';
    list.innerHTML = '<style>#usher{position:fixed;inset:0;z-index:9999;background:#120d16;color:#fff6e0;overflow:auto;padding:24px;font:16px/1.4 system-ui,sans-serif}#usher h1{font-size:22px;margin:0 0 4px}#usher p{margin:0 0 16px;color:#b8b2c4}#usher button{display:block;width:100%;max-width:560px;text-align:left;margin:0 0 8px;padding:10px 14px;background:#2a2036;color:inherit;border:1px solid #5a4a78;border-radius:6px;font:inherit;cursor:pointer}#usher button:hover,#usher button:focus{background:#3d2f52}#usher small{color:#b8b2c4;display:block}#usher .seen{opacity:.6}</style><h1>Cut scenes</h1><p>Click one to play it. Skip, X or Esc brings you back here. Your save isn\'t touched.</p>';
    for (const [id, s] of Object.entries(QT_SCENES)) {
      const b = document.createElement('button'), P = QT_FILM.plan(s); b.textContent = s.name; const w = document.createElement('small'); w.textContent = `${s.place} · ${Math.round(P.dur)} seconds`; b.append(w);
      b.onclick = async () => { list.hidden = true; b.blur(); await __qt.play(id); b.className = 'seen'; list.hidden = false; b.focus({ preventScroll: true }); };
      list.append(b);
    }
    document.body.append(list);
  });
})();
