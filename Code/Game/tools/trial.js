/**
 * The page for trying out a fight with a handful of dice: http://localhost:5210/dice.html, and /dice.html on the public
 * page (see serve.mjs and build-site.mjs). It isn't part of the game, and nothing in the game links to it.
 *
 * It runs before anything else, and hides the browser's storage and the game's server, so that a real save is never read or
 * written here and nobody sees you. First it asks who you'd like to be. That goes in the address, and then the game
 * begins with a stranger at the last farm, in the middle of the fight. What happens afterwards is the real job.
 */
(() => {
  'use strict';
  const kept = new Map(), fake = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); }, clear: () => kept.clear(), key: (i) => [...kept.keys()][i] || null, get length() { return kept.size; } };
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, value: fake });
  const real = window.fetch; window.fetch = (u, o) => (/(^|\/)api\//.test(String(u && u.url || u)) ? Promise.reject(new Error('not from here')) : real(u, o));

  const ask = new URLSearchParams(location.search), WEAPONS = { none: null, stick: { name: 'stick', die: 4 }, broadsword: { name: 'broadsword', die: 6 } };
  const race = ask.get('race'), weapon = ask.get('weapon') in WEAPONS ? ask.get('weapon') : 'stick', old = ask.get('rules') === 'old';
  window.QT_TRIAL = { hand: !old, weapon: WEAPONS[weapon] };
  // The engine takes a game that's already going from here, when it starts
  if (race) window.claude = { hot: { get data() {
    const W = window.QT_WORLD; if (!W.races[race]) return null;
    const s = window.QT_SAVE.fresh(W, 'Stranger', race, window.QT_ART.bodyFor(race, 0));
    Object.assign(s, { map: 'lastfarm', x: 15, y: 9, dir: 1, clock: 10 }); s.flags.started = true; s.quests.goose = 2; for (const id of Object.keys(window.QT_SCENES)) s.heard[`film:${id}`] = 1;
    s.marks.lastfarm = 'ink'; s.been.lastfarm = 1; s.items = { ...s.items, map: 1, squash: 1, ...(weapon === 'none' ? {} : { stick: 1 }) }; if (weapon === 'none') delete s.items.stick;
    return { save: s };
  } } };

  const el = (tag, more = {}, ...kids) => { const n = Object.assign(document.createElement(tag), more); n.append(...kids); return n; };
  const css = `
#trial{position:fixed;inset:0;z-index:9999;overflow:auto;background:#1a1224;color:#f6ecd9;font:20px/1.25 'Jersey 20',ui-monospace,monospace;-webkit-font-smoothing:none}
#trial>div{max-width:760px;margin:0 auto;padding:22px 18px 40px}#trial h1{font:400 clamp(38px,9vw,60px)/.95 'Jersey 20',ui-monospace,monospace;color:#ff7ab8;text-shadow:3px 3px 0 #5a1f47;margin:0 0 12px}
#trial h2{font:400 30px/1 'Jersey 15',ui-monospace,monospace;color:#7fe0b0;margin:24px 0 8px}#trial p{margin:0 0 10px}#trial ul{margin:0;padding:0 0 0 20px}#trial li{margin:0 0 7px}#trial b{font-weight:400;color:#ffd166}
#trial .row{display:grid;align-items:stretch;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}#trial button{font:inherit;color:inherit;text-align:left;background:#3d2a52;border:2px solid #5d4578;border-radius:6px;padding:8px 12px;cursor:pointer}#trial button:hover{background:#4d3667}
#trial button:focus-visible{outline:3px solid #ffd166;outline-offset:2px}#trial button[aria-pressed=true]{border-color:#ffd166;background:#5a3f78}#trial button small{display:block;font:15px/1.2 'Jersey 15',ui-monospace,monospace;color:#bfb0cf}#trial .hand{display:flex;margin:4px 0 0 -4px}
#trial .hand span{position:relative;width:34px;height:34px;display:grid;place-items:center}#trial .hand canvas{position:absolute;inset:0;width:34px;height:34px;image-rendering:pixelated}#trial .hand i{position:relative;font:15px/1 'Jersey 15',monospace;color:#3b2a1e}
#trial .hand canvas:last-child{inset:auto;left:10px;bottom:-15px;width:14px;height:14px}#trial .row .hand{margin-bottom:16px}#trial .key{display:flex;flex-wrap:wrap;gap:2px 16px;font:15px 'Jersey 15',ui-monospace,monospace;color:#bfb0cf}#trial .key canvas{width:18px;height:18px;image-rendering:pixelated;vertical-align:-4px;margin-right:5px}#trial .go{background:#a83a78;border-color:#ff7ab8;font-size:30px;padding:10px 24px;margin:22px 12px 0 0}#trial .quiet{background:none;margin-top:22px}
#again{position:fixed;z-index:60;right:8px;bottom:8px;font:15px 'Jersey 15',ui-monospace,monospace;color:#f6ecd9;background:#2a1c38;border:2px solid #5d4578;border-radius:6px;padding:6px 10px;cursor:pointer}`;
  const page = location.pathname;
  window.addEventListener('load', async () => {
    document.head.append(el('style', { textContent: css }));
    const until = async (f) => { for (let i = 0; i < 200; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } return null; };
    await until(() => window.__qt && window.QT_ART.art && Object.keys(window.QT_ART.art).length);
    const W = window.QT_WORLD;
    if (race && W.races[race]) {
      const again = el('button', { id: 'again', type: 'button', textContent: 'Start again', onclick: () => { location.href = page; } }); document.body.append(again);
      setInterval(() => { again.hidden = window.__qt.mode() === 'battle'; }, 250);
      await until(() => window.__qt.mode() === 'world' && !window.__qt.busy());
      // the fight as the job has it, with what happens if you win and if you lose
      window.__qt.script([(S, api) => W.uses.rick[0](S, api)[1].menu.find((k) => /^Drive it off/.test(k.label)).then]);
      return;
    }
    let who = 'human', what = 'stick';
    const face = (n, k) => el('span', { title: window.QT_RULES.STAT[k] }, window.QT_ART.die(n), el('i', { textContent: n }), window.QT_ART.icon(k));
    const races = el('div', { className: 'row' }), arms = el('div', { className: 'row' });
    const draw = () => {
      races.replaceChildren(...Object.entries(W.races).map(([id, r]) => { const b = el('button', { type: 'button', onclick: () => { who = id; draw(); races.querySelector('[aria-pressed=true]').focus(); } }, r.name, el('span', { className: 'hand' }, ...['pro', 'con', 'int', 'wis', 'cha', 'ins'].map((k) => face(r.dice[k], k)))); b.setAttribute('aria-pressed', String(id === who)); return b; }));
      arms.replaceChildren(...[['none', 'Nothing', 'You have disadvantage when you hit it.'], ['stick', 'A walking stick', 'Adds a d4 to your Prowess when you\'re right beside the goose.'], ['broadsword', 'A broadsword', 'Adds a d6 to your Prowess when you\'re right beside the goose.']].map(([id, name, small]) => { const b = el('button', { type: 'button', onclick: () => { what = id; draw(); arms.querySelector('[aria-pressed=true]').focus(); } }, name, el('small', { textContent: small })); b.setAttribute('aria-pressed', String(id === what)); return b; }));
    };
    draw();
    const go = (rules) => { location.href = `${page}?race=${who}&weapon=${what}${rules}`; }, li = (html) => el('li', { innerHTML: html });
    document.body.append(el('div', { id: 'trial' }, el('div', {},
      el('h1', { textContent: 'A handful of dice' }),
      el('p', { textContent: 'A new way to fight in Questing Time!, to see if it\'s any fun. You\'re up against a giant goose that\'s sitting on a hayrick and won\'t get off. It takes about two minutes. Nothing here touches your own game.' }),
      el('ul', {},
        li('You have six cards, one for each stat, with <b>its die</b> and what you can do with it. Pick one, add another to it if you like, and roll. Anything with <b>a match</b> by it only works once.'),
        li('A die that you\'ve rolled is <b>tired</b>, and rolls as a d4. Catch your breath to get them all back. That takes your turn, and it doesn\'t defend you.'),
        li('<b>What the goose is about to do</b> is over its head, with the dice it\'ll roll. Where you\'re standing matters.'),
        li('<b>What it resists you with</b> is under its feet: Constitution against your Prowess, Wisdom against your Intelligence, and Instinct against your Charisma. Go for the small number.'),
        li('When something of yours fails, you get a <b>token</b>. After a roll, each one you spend adds 1.'),
        li('<b>Hubrisy</b> is the big bet. You roll everything twice, and you don\'t get to know whether the better or the worse one counts. Win, and it counts double. Lose, and it hurts.'),
        li('One roll can take 2 off the goose at most, or 2 off you. Only Hubrisy can do more.')),
      el('h2', { textContent: 'Who are you?' }), el('p', {}, el('span', { className: 'key' }, ...['pro', 'con', 'int', 'wis', 'cha', 'ins'].map((k) => el('span', {}, window.QT_ART.icon(k), window.QT_RULES.STAT[k])))), races,
      el('h2', { textContent: 'What are you carrying?' }), arms,
      el('button', { type: 'button', className: 'go', textContent: 'Fight the goose', onclick: () => go('') }),
      el('button', { type: 'button', className: 'quiet', textContent: 'Fight it the old way, to compare', onclick: () => go('&rules=old') }))));
  });
})();
