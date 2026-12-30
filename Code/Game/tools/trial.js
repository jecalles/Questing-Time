/**
 * The page for trying out any fight in the game, without having to go and find it: http://localhost:5210/dice.html, and
 * /dice.html on the public page (see serve.mjs and build-site.mjs). It isn't part of the game, and nothing in the game links to it.
 *
 * It runs before anything else, and hides the browser's storage and the game's server, so that a real save is never read or
 * written here and nobody sees you. First it asks what you'd like to fight, and who you'd like to be. That goes in the address, and
 * then the game begins with a stranger who's in the middle of it. `?rules=old` is the fight as it was before 29 December, and `&friends=2` has the
 * computer play two friends of yours.
 */
(() => {
  'use strict';
  const kept = new Map(), fake = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); }, clear: () => kept.clear(), key: (i) => [...kept.keys()][i] || null, get length() { return kept.size; } };
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, value: fake });
  const real = window.fetch; window.fetch = (u, o) => (/(^|\/)api\//.test(String(u && u.url || u)) ? Promise.reject(new Error('not from here')) : real(u, o));

  const ask = new URLSearchParams(location.search), WEAPONS = { none: null, stick: { name: 'stick', die: 4 }, broadsword: { name: 'broadsword', die: 6 } };
  const race = ask.get('race'), weapon = ask.get('weapon') in WEAPONS ? ask.get('weapon') : 'stick', old = ask.get('rules') === 'old', bring = (ask.get('bring') || '').split(','), calling = ask.get('calling') || 'none';
  const SPELLS = ['ward', 'fetch', 'notice', 'mend', 'spark', 'turn'], cast = SPELLS.filter((id) => bring.includes(`cast:${id}`) || bring.includes('spells') || (id === 'spark' && bring.includes('spark')));
  // Where each of them is, and if you fight it by walking up to something, what that is and what you'd choose. What happens afterwards is the real thing, then
  const PLACES = { goose: ['lastfarm', 15, 9, 'rick', /^Drive it off/], toadstools: ['barley', 7, 7, 'swarm', /^Attack/], pirates: ['depot', 18, 10], clog: ['sewer', 17, 12, 'sluice2', /^Fight/], ember: ['arena', 7, 8], puddle: ['arena', 7, 8], pebble: ['arena', 7, 8], draught: ['arena', 7, 8], lastwave: ['drumcellar', 9, 7, 'h_wave', /^Fight/], bigcrab: ['coralstair', 12, 13, 'h_chest', /^Fight/], mixed: ['arena', 7, 8] };
  const enemy = ask.get('enemy') in PLACES ? ask.get('enemy') : 'goose', [where, atX, atY, use, choice] = PLACES[enemy];
  // The computer can play some friends of yours, against anything that more than one of you can fight. They're all from somewhere you aren't, and each of them has a stick, a calling and two spells
  const TEAM = ['goose', 'toadstools', 'pirates', 'clog', 'mixed'], count = old || !TEAM.includes(enemy) ? 0 : Math.min(3, Math.max(0, Math.floor(Number(ask.get('friends')) || 0)));
  const DOES = [{ calling: 'bruiser', spells: ['mend', 'turn'], cast: 'pro' }, { calling: 'sorcerer', spells: ['fetch', 'notice'], cast: 'cha' }, { calling: 'rogue', spells: ['mend', 'ward'], cast: 'int' }];
  window.QT_TRIAL = { hand: !old, weapon: WEAPONS[weapon], get friends() {
    const { races, diceFor } = window.QT_WORLD, { bodyFor, heroLook } = window.QT_ART;
    return Object.keys(races).filter((r) => r !== race).slice(0, count).map((r, i) => ({ n: races[r].name, look: heroLook(r, bodyFor(r, i + 1), false), hero: { ...DOES[i], dice: diceFor(r, DOES[i].calling), health: 0, tokens: 0, weapon: 4, grace: races[r].abilities.includes('grace'), trickster: races[r].abilities.includes('trickster') } }));
  } };
  // The engine takes a game that's already going from here, when it starts
  if (race) window.claude = { hot: { get data() {
    const W = window.QT_WORLD; if (!W.races[race]) return null;
    const s = window.QT_SAVE.fresh(W, 'Stranger', race, window.QT_ART.bodyFor(race, 0));
    if (W.callings[calling]) window.QT_SAVE.called(W, s, calling); const dice = s.dice;
    Object.assign(s, { map: where, x: atX, y: atY, dir: 1, clock: 10 }); s.flags.started = true; s.quests.goose = s.quests.floor = 2; for (const id of Object.keys(window.QT_SCENES)) s.heard[`film:${id}`] = 1;
    for (const id of Object.keys(W.places)) s.marks[id] = 'ink'; s.been[where] = 1; for (const k of ['lantern', 'squirrel']) if (bring.includes(k)) s.items[k] = 1; if (bring.includes('squirrel')) s.flags.squirrel = 'Biscuit';
    if (bring.includes('ward')) s.flags['rune:ward'] = true; for (const id of cast) s.flags[`spell:${id}`] = true; if (cast.length && !s.flags.way) s.flags.way = { pro: 'innate', int: 'derived', cha: 'gifted' }[['pro', 'int', 'cha'].sort((a, b) => dice[b] - dice[a])[0]];
    s.items = { ...s.items, map: 1, squash: 1, ...(weapon === 'none' ? {} : { stick: 1 }) }; if (weapon === 'none') delete s.items.stick;
    return { save: s };
  } } };

  const el = (tag, more = {}, ...kids) => { const n = Object.assign(document.createElement(tag), more); n.append(...kids); return n; };
  const css = `
#trial{position:fixed;inset:0;z-index:9999;overflow:auto;background:#1a1224;color:#f6ecd9;font:20px/1.25 'Jersey 20',ui-monospace,monospace;-webkit-font-smoothing:none}
#trial>div{max-width:760px;margin:0 auto;padding:22px 18px 40px}#trial h1{font:400 clamp(38px,9vw,60px)/.95 'Jersey 20',ui-monospace,monospace;color:#ff7ab8;text-shadow:3px 3px 0 #5a1f47;margin:0 0 12px}
#trial h2{font:400 30px/1 'Jersey 15',ui-monospace,monospace;color:#7fe0b0;margin:24px 0 8px}#trial p{margin:0 0 10px}#trial ul{margin:0;padding:0 0 0 20px}#trial li{margin:0 0 7px}#trial b{font-weight:400;color:#ffd166}
#trial .row{display:grid;align-items:stretch;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}#trial button{font:inherit;color:inherit;text-align:left;background:#3d2a52;border:2px solid #5d4578;border-radius:6px;padding:8px 12px;cursor:pointer}#trial button:hover{background:#4d3667}
#trial button:focus-visible{outline:3px solid #ffd166;outline-offset:2px}#trial button[aria-pressed=true]{border-color:#ffd166;background:#5a3f78}#trial button small{display:block;font:15px/1.2 'Jersey 15',ui-monospace,monospace;color:#bfb0cf}#trial [hidden]{display:none}#trial .hand{display:flex;margin:4px 0 0 -4px}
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
      const after = (say) => [{ who: '', say }];
      window.__qt.script(use ? [(S, api) => W.uses[use][0](S, api).find((k) => k.menu).menu.find((k) => choice.test(k.label)).then] : enemy === 'mixed' ? [{ bout: (S, api, r) => after(r.over === 'win' ? 'You won. In the game, Fillibus would have something to say about it.' : 'That\'s the end of the fight.') }] : [{ battle: enemy, win: after('You won. In the game, this is where the job would carry on.'), lose: after('You lost. If you fought it again, it\'d still feel some of what you did.') }]);
      return;
    }
    let who = 'human', what = 'stick', foe = 'goose', team = 0, does = 'none'; const got = new Set();
    const face = (n, k) => el('span', { title: window.QT_RULES.STAT[k] }, window.QT_ART.die(n), el('i', { textContent: n }), window.QT_ART.icon(k));
    const races = el('div', { className: 'row' }), arms = el('div', { className: 'row' }), foes = el('div', { className: 'row' }), bag = el('div', { className: 'row' }), trades = el('div', { className: 'row' }), mates = el('div', { className: 'row' }), alone = el('p', { textContent: 'You\'ll have to fight this one by yourself.' });
    const choice2 = (box, list, on, press) => box.replaceChildren(...list.map(([id, name, small]) => { const b = el('button', { type: 'button', onclick: () => { press(id); draw(); [...box.children][list.findIndex((k) => k[0] === id)].focus(); } }, name, small ? el('small', { textContent: small }) : ''); b.setAttribute('aria-pressed', String(on(id))); return b; }));
    const before = el('button', { type: 'button', className: 'quiet', textContent: 'Fight it the old way', onclick: () => go('&rules=old') });
    const draw = () => {
      before.hidden = foe === 'mixed' || (team > 0 && TEAM.includes(foe)); // the old way was only ever for one
      choice2(foes, Object.keys(PLACES).map((id) => [id, (W.enemies[id] || W[id]).name, W.maps[PLACES[id][0]].name]), (id) => id === foe, (id) => { foe = id; });
      mates.hidden = !(alone.hidden = TEAM.includes(foe)); choice2(mates, [['0', foe === 'mixed' ? 'Only Sir Jasper' : 'Nobody', 'It\'s you against it.'], ['1', 'One friend', 'It\'s tougher, so that it\'s still a fight.'], ['2', 'Two friends', 'It goes for more of you at once.'], ['3', 'Three friends', 'Four people is the most there can be.']], (id) => Number(id) === team, (id) => { team = Number(id); });
      choice2(bag, [['lantern', 'A lantern', 'The toadstools don\'t like it.'], ['ward', 'The ward rune', 'You can draw it once, with Intelligence.'], ['spells', 'All six spells', 'They\'re behind the Magic button. Each works once, and a spark works twice.'], ['squirrel', 'A squirrel', 'It\'ll join in once, if you ask it nicely.']], (id) => got.has(id), (id) => { if (!got.delete(id)) got.add(id); });
      races.replaceChildren(...Object.entries(W.races).map(([id, r]) => { const b = el('button', { type: 'button', onclick: () => { who = id; draw(); races.querySelector('[aria-pressed=true]').focus(); } }, r.name, el('span', { className: 'hand' }, ...['pro', 'con', 'int', 'wis', 'cha', 'ins'].map((k) => face(W.diceFor(id, does)[k], k)))); b.setAttribute('aria-pressed', String(id === who)); return b; }));
      choice2(trades, Object.entries(W.callings).map(([id, c]) => [id, c.name, c.fight || 'Your dice stay where your race has them.']), (id) => id === does, (id) => { does = id; });
      choice2(arms, [['none', 'Nothing', 'You have disadvantage when you hit it.'], ['stick', 'A walking stick', 'Adds a d4 to your Prowess when you\'re close enough to use it.'], ['broadsword', 'A broadsword', 'Adds a d6. Nobody\'s selling them in the game yet.']], (id) => id === what, (id) => { what = id; });
    };
    draw();
    const go = (rules) => { location.href = `${page}?race=${who}${does === 'none' ? '' : `&calling=${does}`}&weapon=${what}&enemy=${foe}${team && TEAM.includes(foe) ? `&friends=${team}` : ''}${got.size ? `&bring=${[...got].join(',')}` : ''}${rules}`; }, li = (html) => el('li', { innerHTML: html });
    document.body.append(el('div', { id: 'trial' }, el('div', {},
      el('h1', { textContent: 'A handful of dice' }),
      el('p', { textContent: 'Every fight in Questing Time!, without having to go and find it. Each one takes about two minutes. Nothing here touches your own game.' }),
      el('ul', {},
        li('You have six cards, one for each stat, with <b>its die</b> and what you can do with it. Pick one, add another to it if you like, and roll. Anything with <b>a match</b> by it only works once.'),
        li('A die that you\'ve rolled is <b>tired</b>, and rolls as a d4. Catch your breath to get them all back. That takes your turn, and it doesn\'t defend you.'),
        li('<b>What it\'s about to do</b> is over its head, with the dice it\'ll roll. Where you\'re standing matters.'),
        li('<b>What it resists you with</b> is under its feet: Constitution against your Prowess, Wisdom against your Intelligence, and Instinct against your Charisma. Go for the small number.'),
        li('When something of yours fails, you get a <b>token</b>. After a roll, each one you spend adds 1.'),
        li('<b>Hubrisy</b> is the big bet. You roll everything twice, and you don\'t get to know whether the better or the worse one counts. Win, and it counts double. Lose, and it hurts.'),
        li('One roll can take 2 off it at most, or 2 off you. Only Hubrisy can do more.'),
        li('<b>If you\'ve got friends with you,</b> you all choose at once. Anybody whose name is red is who it\'s going for, and you can put one of your cards in the way for them. Here, the computer plays your friends.'),
        li('<b>Each of them has a habit of its own,</b> and you\'re told what it is when the fight starts.')),
      el('h2', { textContent: 'What are you fighting?' }), foes,
      el('h2', { textContent: 'Who\'s with you?' }), mates, alone,
      el('h2', { textContent: 'Who are you?' }), el('p', {}, el('span', { className: 'key' }, ...['pro', 'con', 'int', 'wis', 'cha', 'ins'].map((k) => el('span', {}, window.QT_ART.icon(k), window.QT_RULES.STAT[k])))), races,
      el('h2', { textContent: 'And what do you do?' }), trades,
      el('h2', { textContent: 'What are you carrying?' }), arms,
      el('h2', { textContent: 'Anything else?' }), bag,
      el('button', { type: 'button', className: 'go', textContent: 'Fight', onclick: () => go('') }),
      before)));
  });
})();
