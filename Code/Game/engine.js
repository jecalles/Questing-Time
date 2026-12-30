/*
 * The engine. It moves, rolls, talks and keeps time. It takes the rules from
 * rules.js, pictures from art.js, sound from sound.js and the map from
 * chart.js, and knows nothing about the world: every name, place, line and
 * number comes from world.js.
 */
(() => {
  'use strict';
  const W = window.QT_WORLD;
  const CODEX = window.QT_CODEX || { built: '', people: [], places: [], sessions: [], party: '' };
  const SND = window.QT_SOUND, CHART = window.QT_CHART, WX = window.QT_WEATHER, LAND = window.QT_LANDING, SKY = window.QT_SKY, VOICE = window.QT_VOICE, ART = window.QT_ART, HERE = window.QT_HERE, BAG = window.QT_BAG, ARENA = window.QT_ARENA, TABLE = window.QT_TABLE, LENS = window.QT_LENS, MAGIC = window.QT_MAGIC, RUNE = window.QT_RUNE, COMPANY = window.QT_COMPANY, STEP = window.QT_STEP, HAUL = window.QT_HAUL, GREATER = window.QT_GREATER, TRADE = window.QT_TRADE, FILM = window.QT_FILM, SCENES = window.QT_SCENES;
  const TS = 16;
  const DIRS = [[0, 1], [1, 0], [-1, 0], [0, -1]]; // down, right, left, up
  /** The dark, until art.js has its own: flat, with plain round holes in it. */
  const plainDark = (() => { let c = null; return (g, lights, t, { VW, VH }) => {
    if (!c) c = document.createElement('canvas');
    if (c.width !== VW || c.height !== VH) { c.width = VW; c.height = VH; }
    const k = c.getContext('2d'); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, VW, VH); k.fillStyle = 'rgba(9,6,16,.97)'; k.fillRect(0, 0, VW, VH); k.globalCompositeOperation = 'destination-out';
    for (const [x, y, q] of lights) for (const [m, a] of [[1, 0.45], [0.82, 0.6], [0.62, 1]]) { k.fillStyle = `rgba(0,0,0,${a})`; k.beginPath(); k.arc(x, y, q * m, 0, 7); k.fill(); }
    g.drawImage(c, 0, 0);
  }; })();
  const STATS = ['pro', 'con', 'int', 'wis', 'cha', 'ins'];
  const { art, buildArt, blitChar, lookFor, drawGround, buildings = () => [], drawOver, vignette, darkness = plainDark, drawFight, propAt, portrait, R, blob, hash, rngFrom } = window.QT_ART;
  const relight = (window.QT_ART.kit || {}).settle || (() => {}); // the next picture is not a later moment of the last one, so the light does not creep from one hour to the other
  const { STAT, PROACTIVE, d, roll, netMode, adjustDC } = window.QT_RULES;
  const HEALTH = ['Normal', 'Minor Damage', 'Major Damage', 'Critical Damage', 'Incapacitated', 'Dead'];
  const TIERS = ['Enemy', 'Misaligned', 'Neutral', 'Aligned', 'Ally'];
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Whether the arrows, A and B are on the screen. The same rule shows them, in index.html (`.pad`). */
  const onPad = () => matchMedia('(max-width: 620px), (pointer: coarse)').matches;

  const $ = (s, root = document) => root.querySelector(s);
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
    return n;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 60) : ms)); // for movement. For words, use `reading`
  /** How long some words need, in milliseconds, for somebody who is not in a hurry. */
  const timeFor = (text) => 1500 + text.length * 75;
  /** Leave words up until they have been read, or until Space or a tap on `el`. */
  function reading(text, el, pace = 1, ms = timeFor(text) * pace) {
    return new Promise((res) => {
      const from = performance.now(), end = () => { clearTimeout(t); el.removeEventListener('pointerdown', skip); if (advance === skip) advance = null; res(); };
      const skip = () => { if (performance.now() - from > 300) end(); }; // not with the press that began it
      const t = setTimeout(end, ms);
      el.addEventListener('pointerdown', skip); advance = skip;
    });
  }
  // ================================================================= words
  /** An amount in coppers, as coins: [['gold', 4], ['silver', 2]]. */
  function change(c) {
    const out = [['gold', Math.floor(c / 1000)], ['silver', Math.floor((c % 1000) / 100)], ['copper', c % 100]].filter(([, n]) => n);
    return out.length ? out : [['copper', 0]];
  }
  const coin = (c) => change(c).map(([metal, n]) => `${n} ${metal}`).join(', ');
  function rollText(r) {
    let t = r.parts.join(' + ');
    if (r.parts.length > 1) t += ` = ${r.total}`;
    return t;
  }

  // ================================================================= state
  // save.js has the shape of a saved game, and where it is kept.
  const KEEP = window.QT_SAVE;
  // How you look: a few whole numbers, each a place in one of art.js's lists. Until it has them, only your clothes change.
  const BODY = window.QT_ART.BODY || { cloth: ['Pink', 'Green', 'Yellow', 'Blue', 'Orange', 'Purple'].map((name) => ({ name })) };
  const bodyFor = window.QT_ART.bodyFor || ((race, kit) => ({ cloth: kit % 6 }));
  const heroLook = window.QT_ART.heroLook || ((race, body, shades) => lookFor(race, body.cloth || 0, shades));
  const myLook = () => heroLook(S.race, S.body, has('sunglasses'));
  let S = null, elsewhere = false; // `elsewhere`: another tab has started somebody new ('tab'), or another device has carried on ('device'), and this one must not write over them
  const SYNC = window.QT_SYNC;
  function save() { if (S && !elsewhere) { KEEP.write(S); SYNC.wrote(); } }
  const load = (raw) => { try { return KEEP.fill(W, raw || KEEP.read(), bodyFor); } catch (e) { return null; } };
  window.addEventListener('storage', (e) => {
    if (e.key !== KEEP.KEY || !S || elsewhere || !e.newValue) return;
    try { if (JSON.parse(e.newValue).seed === S.seed) return; } catch (x) { return; }
    elsewhere = 'tab'; toast(`Somebody new has started a game in another tab. ${S.name} is no longer being saved here.`);
  });
  for (const [on, ev] of [[window, 'pagehide'], [document, 'visibilitychange']]) on.addEventListener(ev, () => { if (!(ev === 'pagehide' || document.hidden)) return void catchUpWithSelf(); if (mode === 'world' && !busy) save(); if (S && !elsewhere) SYNC.push(true); });
  // Another device has carried on with your game. It waits here until you have a hand free, and then you are asked.
  let news = null;
  SYNC.on((k) => { news = k; if (S) elsewhere = elsewhere || 'device'; });
  /** You have come back to this page. Has anything happened somewhere else? */
  async function catchUpWithSelf() { if (!S || elsewhere) return; const k = await SYNC.check(); if (S && (k.what === 'newer' || k.what === 'both')) { news = k; elsewhere = elsewhere || 'device'; } }
  const has = (id) => (S.items[id] || 0) > 0;
  /** One more of something that is only counted: fights won, chits sent. */
  function tally(what) { S.tally[what] = (S.tally[what] || 0) + 1; }
  // How long you play, in seconds for each real day. It stops when you have touched nothing for two minutes, and when the page is out of sight.
  const IDLE = 120000;
  let touched = 0, counted = 0, keptAt = 0;
  for (const ev of ['keydown', 'pointerdown', 'pointermove']) window.addEventListener(ev, () => { touched = performance.now(); }, { passive: true, capture: true });
  function playTime(t) {
    const gone = Math.min(1000, t - counted); counted = t;
    if (!S || mode === 'title' || !(gone > 0) || t - touched > IDLE) return;
    const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    S.days[day] = (S.days[day] || 0) + gone / 1000;
    if (t - keptAt > 30000 && mode === 'world' && !busy) { keptAt = t; save(); }
  }
  const holdsPlan = () => !!(cur && cur.plan && has(W.plans[cur.id].item));
  const race = () => W.races[S.race];
  const can = (ab) => race().abilities.includes(ab);

  // ================================================================== maps
  const maps = {};
  /** Things a fight is drawn with that art.js does not have (yet): people out of the figures, and plain boxes. */
  function buildScenes() {
    const c = document.createElement('canvas'); c.width = 24; c.height = 34;
    blitChar(c.getContext('2d'), { size: 's', skin: '#dca37e', hair: '#5a2f2a', top: '#6a3f58', legs: '#2f2a3a', hat: 'cap', hatCol: '#2f2433' }, 2, 0, 4, 17);
    if (!art.pirate) art.pirate = c;
    for (const { scene } of Object.values(W.enemies)) {
      for (const k of ['near', 'far']) if (!art[scene[k]]) scene[k] = 'cobble2';
      if (!art[scene.prop]) art[scene.prop] = unpainted();
    }
  }
  function buildMaps() {
    for (const [id, m] of Object.entries(W.maps)) {
      const w = Math.max(...m.rows.map((r) => r.length));
      for (const r of m.rows) if (r.length !== w) console.warn(`map ${id}: ragged row`);
      const cells = m.rows.map((r) => [...r.padEnd(w, ' ')].map((ch) => {
        if (!W.legend[ch]) { console.warn(`map ${id}: unknown tile "${ch}"`); return W.legend[' ']; }
        const drawn = (k) => (k.or && !art[k.g] ? { ...k, g: k.or } : k), c = drawn(W.legend[ch]); // art.js may not have this one yet
        return c.alt ? { ...c, alt: c.alt.map(drawn) } : c;
      }));
      maps[id] = { ...m, id, w, h: m.rows.length, cells, npcs: [...W.npcs.filter((n) => n.map === id).map((n) => ({ def: n, x: n.x, y: n.y, dir: n.dir || 0 })),
        ...W.npcs.filter((n) => (W.nights.people[n.id] || {}).map === id).map((n) => { const k = W.nights.people[n.id]; return { def: n, x: k.x, y: k.y, dir: k.dir || 0, guest: true }; })] };
    }
  }
  let cur = null;
  const cell = (m, x, y) => (y >= 0 && y < m.h && x >= 0 && x < m.w ? now(m.cells[y][x]) : null);
  const gone = (c) => c.unless && S && S.flags[c.unless];
  /** A cell as it is now: the first `alt` whose flag is set, or whose `when` is true, takes over. `when` gets the weather too. */
  const now = (c) => (c && c.alt && S && c.alt.find((a) => (a.when ? a.when(S, weatherNow()) : S.flags[a.flag]))) || c;
  const solid = (c) => !c || (c.solid && !gone(c));
  const here = (n) => (!n.def.when || (S && n.def.when(S))) && !!n.guest === !!n.in; // some people only turn up later, and some go in at night
  // After dark most people go in: to the Tavern, or home, where they come to the door. `nights` in world.js says who.
  // It is settled when you walk on to a map, so nobody vanishes while you are looking.
  const nightNo = () => Math.floor((S.clock - 12) / 24);
  function goIn() {
    const late = CHART.isNight(S.clock);
    for (const m of Object.values(maps)) for (const n of m.npcs) {
      const k = W.nights.people[n.def.id]; if (!k) continue;
      const was = n.in; n.in = late && !(k.out && k.out(S));
      if (was && !n.in && !n.guest && m === cur && Math.abs(P.x - n.x) + Math.abs(P.y - n.y) < 1) n.in = true; // you are standing where they stand
    }
  }
  /** Who will come to the door at x, y. */
  const behind = (m, x, y) => m.npcs.filter((n) => { const k = n.in && !n.guest && W.nights.people[n.def.id]; return k && k.door === `${x},${y}` && (!n.def.when || n.def.when(S)) && !(k.shy && k.shy(S)); });
  const homes = (m) => m.npcs.filter((n) => n.in && !n.guest && W.nights.people[n.def.id].door).map((n) => W.nights.people[n.def.id].door.split(',').map(Number)).filter(([x, y]) => behind(m, x, y).length);
  /** What you call somebody: what they told you, or else what you can see. */
  const called = (def) => (S && S.heard[`name:${def.id}`] && W.names.people[def.id] ? W.names.people[def.id].name : def.name);
  const npcAt = (m, x, y) => m.npcs.find((n) => n.x === x && n.y === y && here(n));

  // ======================================================== time and the map
  const placeOf = (mapId) => W.maps[mapId].place[0];
  const at = (id) => CHART.where(W.places[id]);
  const weatherNow = () => (S && mode !== 'title' && !(S.flags.fineTill > S.clock) ? WX.at(S.clock, cur) : null); // Ra can see to it that a day's fine
  const dayPart = (clock) => `Day ${CHART.dayOf(clock)}, ${CHART.partOf(clock)}`, today = () => dayPart(S.clock);
  /** Somebody mentioned these places. They go on in pencil, if they are not on already. */
  function pencil(ids) {
    const fresh = (ids || []).filter((id) => !S.marks[id]);
    for (const id of fresh) S.marks[id] = 'pencil';
    if (fresh.length && has('map')) { SND.fx('pencil'); toast(`You pencil in ${listed(fresh.map(named))}.`); }
  }
  /** You have heard of these, and can ask people about them from now on. */
  function learn(ids) {
    const fresh = (ids || []).filter((id) => !S.known[id]);
    for (const id of fresh) S.known[id] = 1;
    if (fresh.length) toast(`Something to ask about: ${listed(fresh.map((id) => W.topics[id].name.replace(/^The /, 'the ')))}.`);
  }
  /** You are standing in these. They go on in ink. */
  function ink(ids) {
    const fresh = ids.filter((id) => S.marks[id] !== 'ink' && !W.places[id].survey), was = S.marks[fresh[0]];
    for (const id of fresh) S.marks[id] = 'ink';
    if (!fresh.length || !has('map')) return;
    const id = fresh[0], P0 = W.places[id];
    const out = was === 'pencil' && P0.sheet === 'shire' ? CHART.km(CHART.pencilled(id, at(id)), at(id)) : 0;
    SND.fx('ink'); toast(`You ink in ${named(id)}.${out ? ` It's ${out.toFixed(1)} km from where you were told.` : ''}${P0.go ? ' You can fast travel there from now on.' : ''}`);
  }
  /** Nobody else has mapped this, so walking here does not ink it. You say whether it goes on: 'ink', or 'off'. */
  async function survey(id) {
    if (!has('map') || S.marks[id] === 'ink' || S.marks[id] === 'off') return;
    await say('', `The official map has nothing here. This is ${named(id)}. You have a pencil and ink. Do you draw it on your map?`, '', null);
    const o = await choose([{ label: 'Draw it on the map.', mark: 'ink' }, { label: 'Leave it off the map.', mark: 'off' }]);
    draw(id, o.mark);
  }
  function draw(id, mark) {
    S.marks[id] = mark; SND.fx(mark === 'ink' ? 'ink' : 'paper'); save();
    toast(mark === 'ink' ? `You draw in ${named(id)}. Anyone who sees your map can find it now.${W.places[id].go ? ' You can fast travel there, too.' : ''}` : `You leave ${named(id)} off your map. You still know where it is.`);
  }
  /** A place, as it is now. Some change: `later` is what is different once its flag is set. */
  const place = (id) => { const p = W.places[id], k = typeof p.later === 'function' ? p.later(S) : p.later && S.flags[p.later.flag] && p.later; return k ? { ...p, ...k } : p; };
  /** You did the work there yourself, so it goes on in ink without your having to stand in it. */
  const built = () => Object.keys(W.places).filter((id) => W.places[id].later && place(id).ink);
  const named = (id) => place(id).name.replace(/^The /, 'the ');
  const listed = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  /** Somebody called "Bramble Q." at the end of a sentence would leave it with two full stops. */
  const stops = (t) => String(t).replace(/(^|[^.])\.\.(?!\.)/g, '$1.');
  /** You know this road now, or this line. The map draws them. */
  function went(from, to, rail) {
    const pair = [from, to].sort().join('-'), been = rail ? (S.rode = S.rode || []) : S.walked;
    if (!been.includes(pair)) been.push(pair);
  }
  /** Let the time a journey takes go by. Returns what to say about it. */
  function journey(from, to, map, rail, free) {
    if (from === to) return '';
    const km = CHART.km(at(from), at(to));
    if (km < 1) return '';
    const w = free ? { clock: S.clock, nights: 0 } : rail ? { clock: S.clock + (W.places[from].rail || W.places[to].rail || CHART.byRail(km)), nights: 0 } : CHART.walk(S.clock, CHART.hours(km));
    S.clock = w.clock;
    const dusk = nightfall(map);
    went(from, to, rail);
    drawMoonChip();
    return (w.nights ? (w.nights > 1 ? ` You sleep ${w.nights} nights on the way.` : below(from) || below(to) ? ' You sleep on a ledge on the way.' : ' You sleep under a hedge on the way.') : '') + dusk;
  }

  /** Some places you only ever come to after dark. */
  function nightfall(m) {
    if (!m.dark || CHART.isNight(S.clock)) return '';
    S.clock = Math.floor(S.clock / 24) * 24 + 20;
    return ` ${m.dark}`;
  }

  // ================================================================ stage
  const stage = $('#stage'), cv = $('#cv');
  let ctx = cv.getContext('2d'); // a cut scene borrows it, to draw somewhere else
  let VW = 320, VH = 200, SC = 3;
  let bat = null; // { f, size }: the fight being drawn, and how large, if it has a say in that
  function fit() {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const room = Math.min(r.width / 980, r.height / 600);
    document.documentElement.style.setProperty('--ui', room >= 2 ? 2 : room >= 1.4 ? 1.5 : 1);
    SC = bat && bat.size ? bat.size(r) : Math.max(2, Math.round(r.width / 320));
    VW = Math.ceil(r.width / SC); VH = Math.ceil(r.height / SC);
    cv.width = VW; cv.height = VH; cv.style.width = VW * SC + 'px'; cv.style.height = VH * SC + 'px';
    ctx.imageSmoothingEnabled = false;
    const box = LAND.clear(VW, VH);
    for (const k of 'xywh') stage.style.setProperty('--clear-' + k, box[k] * SC + 'px');
  }
  // Full screen. Where the browser does not allow it, the game fills the page instead.
  const root = document.documentElement, isFull = () => root.classList.contains('full');
  /** Running as an installed app, which already has the whole screen or a window of its own. */
  const APP = navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (APP) root.classList.add('full');
  async function setFull(on) {
    root.classList.toggle('full', on);
    try {
      if (on && document.fullscreenEnabled && !document.fullscreenElement) await root.requestFullscreen();
      if (!on && document.fullscreenElement) await document.exitFullscreen();
    } catch (e) { /* not allowed here: it fills the page */ }
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !APP) root.classList.remove('full'); });

  let mode = 'title';      // title | world | battle | map
  let busy = false;        // a script is running
  const P = { x: 0, y: 0, px: 0, py: 0, dir: 0, moving: false, tx: 0, ty: 0, step: 0 };
  const cam = { x: 0, y: 0 };
  const held = { 0: false, 1: false, 2: false, 3: false };
  let lastBump = 0;

  function placePlayer(mapId, x, y, dir) {
    cur = maps[mapId];
    Object.assign(P, { x, y, px: x * TS, py: y * TS, dir, moving: false });
    S.map = mapId; S.x = x; S.y = y; S.dir = dir; S.been[mapId] = 1;
    goIn();
    const title = W.titled(S, mapId, cur); $('#place').textContent = title.name;
    $('#place-sub').textContent = title.sub || '';
    ink([...cur.place, ...built()]); drawMoonChip(); sketch();
    if (homes(cur).length && S.heard.late !== nightNo()) { S.heard.late = nightNo(); toast('It\'s late, and most people have gone home. If there\'s a light under a door, you can knock.'); }
    refreshHud(); announce();
  }

  function updateWorld(dt) {
    if (busy) { stroll(dt, true); return; }
    if (!P.moving) {
      if (ousted()) return;
      if (troopTick()) return;
      const dir = [0, 1, 2, 3].find((k) => held[k]);
      if (dir != null) tryStep(dir);
    }
    if (P.moving) {
      const sp = 78 * dt, gx = P.tx * TS, gy = P.ty * TS;
      P.px += Math.sign(gx - P.px) * Math.min(sp, Math.abs(gx - P.px));
      P.py += Math.sign(gy - P.py) * Math.min(sp, Math.abs(gy - P.py));
      P.step += dt * 9;
      if (P.px === gx && P.py === gy) {
        P.moving = false; P.x = P.tx; P.y = P.ty; S.x = P.x; S.y = P.y; S.dir = P.dir;
        const at2 = `${P.x},${P.y}`, wp = cur.warps && cur.warps[at2], tread = cur.tread && cur.tread[at2];
        sketch();
        if (wp) warp(wp); else { announce(); const shown = !busy && premiere(true); if (shown) { busy = true; shown.then(() => { busy = false; }); } else if (tread) stepOn(W.uses[tread]); }
      }
    }
    if (!busy) stroll(dt);
  }
  /** Something that happens because of where you are standing. Most of the time it has nothing to say, and then you keep walking. */
  function stepOn(steps) { const said = steps.flatMap((st) => (typeof st === 'function' ? st(S, api) || [] : [st])); if (said.length) script(said); }

  // -------------------------------------------------- under the ground
  // A map with `lightless` is dark except for your lantern and for cells with `lit`, a radius in pixels, and perhaps `glow`, a colour.
  // `lightless` can ask S, for somewhere that does not stay dark. A light rune is ink, so nothing blows it out, and it lasts half a day.
  // A map with `plan` is one that no map shows. You draw it yourself, as far as you can see, while you carry the sheet for it.
  const seesInDark = () => can('nightvision');
  const isDark = (m) => (typeof m.lightless === 'function' ? m.lightless(S) : !!m.lightless);
  const runeLit = () => S.flags.runeLight > S.clock;
  const lightOf = () => (runeLit() ? 88 : S.flags.lightOut ? 15 : has('lantern') || has('lamp') ? 60 : 30);
  function drawDark(m, cx, cy, t) {
    if (!isDark(m) || seesInDark()) return;
    const lights = [[pinX(P.px) + 8 - cx, pinY(P.py) + 6 - cy, lightOf()]], out = 110;
    if (!m.lamps) { m.lamps = []; m.cells.forEach((row, y) => row.forEach((c, x) => { if (c.lit || (c.alt || []).some((a) => a.lit)) m.lamps.push([x * TS + 8, y * TS + 6, c]); })); }
    for (const [x, y, c] of m.lamps) { const { lit: q, glow: col } = now(c); if (q && x > cx - out && x < cx + VW + out && y > cy - out && y < cy + VH + out) lights.push(col ? [x - cx, y - cy, q, col] : [x - cx, y - cy, q]); }
    darkness(ctx, lights, reduced ? 0 : t, { VW: VW + 1, VH: VH + 1, fine: lens.n });
  }
  const isRock = (c) => !c || /^(void|cavero|cavefa|wallca|wallfa)/.test(c.g);
  /** Put what you can see from here on the plan. */
  function sketch() {
    const m = cur, plan = m.plan && W.plans[m.id];
    if (!plan || !has(plan.item)) return;
    const all = S.drawn = S.drawn || {}, on = (all[m.id] || '0'.repeat(m.w * m.h)).split(''), far = seesInDark() ? 6 : runeLit() ? 5 : S.flags.lightOut ? 1 : has('lantern') || has('lamp') ? 4 : 2;
    let ring = [[P.x, P.y]]; const seen = new Set([P.y * m.w + P.x]);
    for (let k = 0; k <= far; k++) {
      const next = [];
      for (const [x, y] of ring) {
        on[y * m.w + x] = '1';
        for (const [i, j] of [...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const a = x + i, b = y + j, id = b * m.w + a; if (a < 0 || b < 0 || a >= m.w || b >= m.h) continue;
          if (isRock(cell(m, a, b))) on[id] = '1'; else if (!seen.has(id) && !(i && j)) { seen.add(id); next.push([a, b]); }
        }
      }
      ring = next;
    }
    all[m.id] = on.join('');
  }
  // 1 to 9, three by five, for numbering the places on it
  const DIGITS = [0, [2, 6, 2, 2, 7], [6, 1, 2, 4, 7], [6, 1, 2, 1, 6], [5, 5, 7, 1, 1], [7, 4, 6, 1, 6], [3, 4, 6, 5, 2], [7, 1, 2, 2, 2], [2, 5, 2, 5, 2], [2, 5, 3, 1, 6]];
  function planPicture(m, spots) {
    const Z = 7, c = document.createElement('canvas'), g = c.getContext('2d'), on = (S.drawn || {})[m.id] || '', got = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && on[y * m.w + x] === '1';
    c.width = m.w * Z; c.height = m.h * Z; R(g, 0, 0, c.width, c.height, '#e6d7ad');
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (!got(x, y)) continue;
      const rock = isRock(cell(m, x, y)), X = x * Z, Y = y * Z;
      if (rock) { for (let k = 0; k < Z; k += 3) R(g, X + k, Y + ((k * 2 + x) % Z), 2, 1, '#bda675'); continue; }
      R(g, X, Y, Z, Z, '#fdf7df');
      for (const [i, j, a, b, w, h2] of [[0, -1, 0, 0, Z, 1], [0, 1, 0, Z - 1, Z, 1], [-1, 0, 0, 0, 1, Z], [1, 0, Z - 1, 0, 1, Z]]) if (got(x + i, y + j) && isRock(cell(m, x + i, y + j))) R(g, X + a, Y + b, w, h2, '#3b2a1e');
    }
    spots.forEach(([x, y], n) => { const X = x * Z - 1, Y = y * Z - 2; R(g, X, Y, 9, 11, '#3b2a1e'); R(g, X + 1, Y + 1, 7, 9, '#ffd166'); DIGITS[n + 1].forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) R(g, X + 3 + b, Y + 3 + j, 1, 1, '#3b2a1e'); }); });
    R(g, P.x * Z, P.y * Z, Z, Z, '#3b2a1e'); R(g, P.x * Z + 1, P.y * Z + 1, Z - 2, Z - 2, '#e0372a');
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'What you have drawn so far. You are the red mark.');
    return c;
  }
  function planScreen() {
    const plan = W.plans[cur.id], spots = plan.spots(S);
    SND.fx('paper');
    return openPanel('planp', (el, done, onClose) => {
      onClose(() => { SND.fx('paper'); done(); });
      el.append(topbar(plan.name, () => { SND.fx('paper'); done(); }), planPicture(cur, spots.map((k) => k.at)),
        h('p', { class: 'small', text: `You are the red mark.${plan.note ? ' ' + plan.note(S) : ''}` }),
        spots.length ? h('ol', { class: 'spots' }, spots.map((k) => h('li', { text: k.name }))) : '');
    });
  }

  /** The first few steps in from every way out of a map. Nobody stops there. tools/check-paths.mjs says the same of anything that stands still. */
  const lanes = (m) => (m.lanes = m.lanes || new Set(Object.keys(m.warps || {}).flatMap((k) => {
    const [x, y] = k.split(',').map(Number), [i, j] = y === 0 ? [0, 1] : x === 0 ? [1, 0] : x === m.w - 1 ? [-1, 0] : y === m.h - 1 ? [0, -1] : [0, 1];
    return [1, 2, 3, 4, 5].map((n) => `${x + i * n},${y + j * n}`);
  })));
  /** People turn round and potter about. While somebody is talking (`paused`) they only finish the step they are on. */
  function stroll(dt, paused) {
    const m = cur, people = m.npcs.filter(here);
    const free = (x, y) => {
      const c = cell(m, x, y);
      return !solid(c) && !c.use && !(m.warps && m.warps[`${x},${y}`]) && !lanes(m).has(`${x},${y}`) && !people.some((n) => n.x === x && n.y === y)
        && !(P.x === x && P.y === y) && !(P.moving && P.tx === x && P.ty === y);
    };
    window.QT_LIFE.tick(m, people, performance.now(), dt, { free, player: P, paused });
  }
  function tryStep(dir) {
    P.dir = dir;
    const nx = P.x + DIRS[dir][0], ny = P.y + DIRS[dir][1], c = cell(cur, nx, ny);
    if (solid(c) || npcAt(cur, nx, ny)) {
      if (c && c.bump && !gone(c) && performance.now() - lastBump > 1800) { lastBump = performance.now(); SND.fx('bump'); const b = behind(cur, nx, ny).length ? 'There\'s a light under the door. You could knock.' : (cur.bumps || {})[c.bump] || 'Not this way.'; toast(b.say || b, true); pencil(b.mark); learn(b.learn); }
      return;
    }
    P.moving = true; P.tx = nx; P.ty = ny;
    SND.foot(c.g, cur.echo);
  }
  async function warp(wp) { busy = true; await cross(wp); save(); busy = false; if (cur.enter) script(cur.enter); }
  /** How long a travel screen stays: time to read it, and to see the sky move. The day and the time aren't counted as reading. A road you know needs only a glance. */
  const crossing = (words, hours, again) => (again ? Math.max(300 + words.length * 16, hours > 12 ? 1400 : hours ? 1000 : 700) : Math.max(500 + words.length * 45, hours > 12 ? 2200 : hours ? 1500 : 1000));
  // When a line of the story moves the clock and then sends you somewhere in the same breath, the travel screen shows those hours too.
  const slept = { from: 0, to: -1, at: 0 };
  function skip(to) { slept.from = S.clock; slept.to = S.clock = to; slept.at = performance.now(); }
  const below = (id) => !!id && W.places[id].sheet === 'heart'; // no hedges down there, and no sky
  const inTown = (id) => !!id && CHART.km(at(id), at('city')) < 3;
  async function cross(wp) {
    const veil = $('#veil'), sky = $('#veil-sky'), a = wp.from || placeOf(S.map), b = placeOf(wp.to), set = slept.to === S.clock && performance.now() - slept.at < 100 ? slept.from : S.clock;
    const words = ((wp.travel || '') + journey(a, b, W.maps[wp.to], wp.rail, wp.free)).trim(), long = S.clock - set > 0.1; // does any time go by?
    SND.fx(wp.rail ? 'depart' : words || long ? 'road' : 'door');
    veil.classList.add('on');
    await wait(220);
    if (words || long) {
      const key = `way:${hash(wp.travel || `${a}-${b}`)}`, ms = crossing(words, long ? S.clock - set : 0, S.heard[key]), when = $('#veil-when'); S.heard[key] = 1; // kept in the save, so that you still know the road tomorrow
      $('#veil-text').textContent = words; $('#veil-said').textContent = long ? `${today()}.` : ''; $('#veil-more').hidden = false; sky.hidden = when.hidden = !long;
      const stop = long && SKY.play(sky, { from: Math.max(set, S.clock - 48), to: S.clock, ms: ms * 0.7, town: inTown(a) && inTown(b), deep: below(a) || below(b), still: reduced,
        moon: (clock) => moonNow({ clock, map: wp.to }).phase, tell: (clock) => { const t = dayPart(clock); if (when.textContent !== t) when.textContent = t; } });
      await reading(words, veil, 1, ms);
      if (stop) stop();
      $('#veil-text').textContent = $('#veil-said').textContent = when.textContent = ''; $('#veil-more').hidden = sky.hidden = when.hidden = true;
    }
    placePlayer(wp.to, wp.x, wp.y, wp.dir);
    const shown = premiere(); // it is already on when the veil lifts, so that you do not see the end of it first
    veil.classList.remove('on');
    await (shown || wait(160));
  }

  /** The first time you speak to somebody on a day with weather in it, they mention it. */
  function weatherTalk(def) {
    const w = S.flags.fineTill > S.clock ? null : WX.sky(S.clock), mine = W.smalltalk.lines[def.id], day = CHART.dayOf(S.clock), key = `sky:${def.id}`;
    if (!w || !mine || !mine[w.kind] || S.heard[key] === day || cur.weather === false) return [];
    S.heard[key] = day;
    const words = mine[w.kind];
    return [{ say: typeof words === 'function' ? words(S) : words, made: true }];
  }
  /** What somebody says in the Tavern of an evening, the first time you find them there that night. */
  function evening(n) {
    const key = `eve:${n.def.id}`;
    if (!n.guest || S.heard[key] === nightNo()) return [];
    S.heard[key] = nightNo(); return W.nights.people[n.def.id].say;
  }
  function knock(who) {
    return script([{ who: '', say: 'You knock.', fx: 'knock' }, async () => {
      let n = who[0];
      if (who.length > 1) {
        const o = await choose([...who.map((k) => ({ label: `Ask for ${called(k.def)}.`, n: k })), { label: 'Say sorry, and go.' }]);
        if (!o.n) return; n = o.n;
      }
      await run([...W.nights.people[n.def.id].say, ...weatherTalk(n.def), ...[].concat(n.def.talk)], n.def);
    }]);
  }
  function interact() {
    const fx = P.x + DIRS[P.dir][0], fy = P.y + DIRS[P.dir][1];
    let n = npcAt(cur, fx, fy);
    const c = cell(cur, fx, fy);
    if (!n && c && c.counter) n = npcAt(cur, fx + DIRS[P.dir][0], fy + DIRS[P.dir][1]);
    if (n) { if (!n.def.away) n.dir = 3 - P.dir; return script([...evening(n), ...weatherTalk(n.def), ...[].concat(n.def.talk)], n.def); }
    const they = facing(), beside = c && c.use && !gone(c); if (they && !(beside && they.x === P.x && they.y === P.y)) return greet(they); // on the same spot as you, they don't get in the way of what's in front
    const door = behind(cur, fx, fy); if (door.length) return knock(door);
    if (c && c.use && !gone(c)) {
      if (c.use === 'sign') { const raw = (cur.signs || {})[`${fx},${fy}`], t = typeof raw === 'function' ? raw(S) : raw; if (t) { S.heard[`sign:${S.map}:${fx},${fy}`] = 1; script([{ who: '', say: t.say || t, mark: t.mark, learn: t.learn }, ...(t.old ? W.inscription(t.old) : [])]); } return; }
      if (W.uses[c.use]) script(W.uses[c.use]);
    }
  }

  // ---------------------------------------------------------------- draw
  /** Stands in for a prop that art.js does not have yet. */
  let box = null;
  function unpainted() {
    if (!box) { box = document.createElement('canvas'); box.width = 16; box.height = 16; const g = box.getContext('2d'); R(g, 2, 4, 12, 11, '#7a6f8c'); R(g, 3, 5, 10, 9, '#a79bb8'); }
    return box;
  }
  /** How somebody looks at the moment. `looks(S)` in world.js may change part of it: lying down, or holding something. */
  const lookNow = (def) => { const more = def.looks && S && def.looks(S), k = more && JSON.stringify(more); if (!k) return def.look; const all = def.looked = def.looked || {}; return all[k] || (all[k] = { ...def.look, ...more }); };
  /** One of the people. If art.js does not know their size yet, they are drawn large. */
  function figure(n, x, y) {
    if (n.def.prop) { const a = ART.propAt(n.def.prop, n.x, n.y, performance.now()); if (a) return ctx.drawImage(a, x - (a.width === 32 ? 0 : (a.width - TS) / 2), y + TS - a.height); } // somebody who is part of the furniture
    try { blitChar(ctx, lookNow(n.def), n.dir, n.f || kicking(n.def.id), x, y); } catch (e) {
      if (n.def.look.size === 'l') throw e;
      n.def.look = { ...n.def.look, size: 'l' };
    }
  }
  /** Which way somebody is facing, if they may be dancing. */
  const turning = (em, d, t) => (em && em.kind === 'dance' && showing(em) && !reduced ? [0, 1, 3, 2][Math.floor(t / 170) % 4] : d);
  // How finely it is drawn. Whatever moves can stop part of the way through a pixel, `n` steps to each, and so can the camera.
  // What the camera is keeping up with is measured from the camera, and not from the ground, or it would tremble.
  const lens = { n: 1, x: 0, y: 0, ex: 0, ey: 0 }, to = (v) => Math.round(v * lens.n) / lens.n, pinX = (v) => to(v - lens.x) + lens.ex, pinY = (v) => to(v - lens.y) + lens.ey;
  function setLens(x, y, n = fineness()) { lens.n = n; lens.x = x; lens.y = y; lens.ex = to(x); lens.ey = to(y); }
  /** Draw something that only knows about whole pixels, part of the way through one. */
  function nudged(x, y, draw) { const X = Math.floor(x + 1e-4), Y = Math.floor(y + 1e-4); ctx.save(); ctx.translate(x - X, y - Y); draw(X, Y); ctx.restore(); }
  /** What it is drawn on, before it goes on the glass. */
  function slideFor(n) {
    const w = (VW + 1) * n, h2 = (VH + 1) * n, g = slide.getContext('2d'); if (slide.width !== w || slide.height !== h2) { slide.width = w; slide.height = h2; }
    g.setTransform(n, 0, 0, n, 0, 0); g.imageSmoothingEnabled = false; return g;
  }
  // Something old may not manage it. Then it goes back to whole pixels, until the page is loaded again.
  const pace = { rough: false, cost: 0, gap: 0, n: 0, last: 0 };
  function keepUp(cost, t) {
    const gap = t - pace.last; pace.last = t; if (pace.rough || gap > 250 || gap <= 0) return;
    pace.cost += (cost - pace.cost) * 0.03; pace.gap += (gap - pace.gap) * 0.03; if (++pace.n > 150 && (pace.cost > 15 || pace.gap > 45)) pace.rough = true;
  }
  function drawWorld(t) {
    const m = cur;
    // In the ring you look at all of it, a little below the count, and not at yourself.
    // At the table you look at the whole length of it, in what the panel leaves.
    const under = mode === 'table' || (writing && !panel.hidden && panel.classList.contains('battle')) ? panel.getBoundingClientRect().height / SC : 0;
    const [fx, fy] = mode === 'bag' ? [ringAt().middle[0] * TS + 8, ringAt().middle[1] * TS - 8] : mode === 'table' ? [17 * TS, 9 * TS + under / 2 - 4] : writing ? [STONE[0], STONE[1] + under / 2 - 8] : [P.px + 8, P.py + 4];
    cam.x = m.w * TS <= VW ? (m.w * TS - VW) / 2 : Math.max(0, Math.min(m.w * TS - VW, fx - VW / 2));
    cam.y = m.h * TS <= VH ? (m.h * TS - VH) / 2 : Math.max(0, Math.min(m.h * TS - VH + under, fy - VH / 2));
    if (carry) { // the piano stays in the middle of what the bar and the panel leave
      const bar = $('#hud').getBoundingClientRect().bottom / SC, want = panel.getBoundingClientRect().height / SC; carry.under = carry.under ? carry.under + (want - carry.under) * 0.12 : want;
      cam.y = Math.max(-bar, Math.min(Math.max(-bar, m.h * TS - VH + carry.under), P.py - 4 - (VH - carry.under + bar) / 2));
    }
    setLens(cam.x, cam.y); const cx = Math.floor(lens.ex), cy = Math.floor(lens.ey), usual = ctx, begun = performance.now(); ctx = slideFor(lens.n);
    try { paintWorld(m, t, cx, cy); } finally { ctx = usual; }
    project(slide, (lens.ex - cx) * lens.n, (lens.ey - cy) * lens.n, 1 / lens.n, 0, VH); if (!m.outdoor) ctx.drawImage(vignette(VW, VH), 0, 0);
    placeTags(lens.ex, lens.ey); placeSays(lens.ex, lens.ey); keepUp(performance.now() - begun, t);
  }
  /** Everything on the map, drawn a pixel wider than the screen: `cx` and `cy` are whole, and the rest is for project() to move it by. */
  function paintWorld(m, t, cx, cy) {
    const WW = VW + 1, WH = VH + 1; R(ctx, 0, 0, WW, WH, '#120d16');
    const x0 = Math.max(0, Math.floor(cx / TS) - 3), x1 = Math.min(m.w - 1, Math.floor((cx + WW) / TS) + 3);
    const y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(m.h - 1, Math.floor((cy + WH) / TS) + 5);
    const inRing = ringTick(performance.now());
    const things = [], over = [], bubbles = [], since = Math.min(0.05, (t - drawWorld.t || 0) / 1000); drawWorld.t = t;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = now(m.cells[y][x]), dx = x * TS - cx, dy = y * TS - cy;
      drawGround(ctx, c, x, y, dx, dy, t, (i, j) => cell(m, x + i, y + j));
      if (c.o && !gone(c)) { const a = propAt(c.o, x, y, t) || (c.os && propAt(c.os, x, y, t)) || unpainted(); things.push({ y: y * TS + (c.flat ? -1 : 15), draw: () => ctx.drawImage(a, x * TS - cx - (a.width === 32 ? 0 : (a.width - 16) / 2), y * TS - cy + 16 - a.height) }); }
      if (c.over && art[c.over]) over.push([dx, dy, c.over]);
    }
    // Houses stand among them, so that you can be behind one.
    for (const b of buildings(m)) if (b.x < cx + WW && b.x + b.w > cx && b.top < cy + WH && b.top + b.h > cy) things.push({ y: b.y, draw: () => b.draw(ctx, cx, cy) });
    for (const n of m.npcs) if (here(n)) { const px = n.px == null ? n.x * TS : n.px, py = n.py == null ? n.y * TS : n.py; things.push({ y: py + 14, draw: () => nudged(to(px) - cx, to(py) - cy, (x, y) => figure(n, x, y)) }); }
    for (const p of peers.values()) if (p.m === m.id && !(carry && carry.men.some((k) => k.id === p.id))) {
      // They walk to where they were last seen, one way and then the other. We hear about once a second, so further behind is faster.
      const gx = p.x * TS - p.px, gy = p.y * TS - p.py, off = Math.abs(gx) + Math.abs(gy), by = Math.min(off, Math.max(78, off * 1.6) * since);
      if (off) { const first = p.d === 1 || p.d === 2 ? !gy : !!gx; const w = first ? 'px' : 'py', g = first ? gx : gy; p[w] += Math.sign(g) * Math.min(by, Math.abs(g)); p.walked += by / 7; if (off < 0.5) { p.px = p.x * TS; p.py = p.y * TS; } }
      const going = off < 0.5 ? null : p.d === 1 || p.d === 2 ? (gy ? (gy > 0 ? 0 : 3) : gx > 0 ? 1 : 2) : gx ? (gx > 0 ? 1 : 2) : gy > 0 ? 0 : 3;
      const px = to(p.px) - cx, py = to(p.py) - cy;
      things.push({ y: p.py + 13, draw: () => { ctx.globalAlpha = 0.92; nudged(px, py, (x, y) => blitChar(ctx, heroLook(p.r, p.o, false), going == null ? turning(p.em, p.d, t) : going, going == null ? (p.g ? kicking(p.g[0]) : 0) : [1, 0, 2, 0][Math.floor(p.walked) % 4], x, y)); ctx.globalAlpha = 1; } });
      bubbles.push([p.em, p.d, px, py]);
    }
    if (writing || S.flags.greatLight > S.clock) drawGreater(cx, cy, t);
    if (writing && writing.other) { const o = writing.other; things.push({ y: 12 * TS + 14, draw: () => blitChar(ctx, o.look, o.d, 0, o.x * TS - cx, 12 * TS - cy) }); }
    if (carry) drawHaul(things, cx, cy, t); else {
      const f = P.moving ? [1, 0, 2, 0][Math.floor(P.step) % 4] : ringSeat !== null ? kicking(ringSeat) : 0;
      things.push({ y: P.py + 14, draw: () => nudged(pinX(P.px) - cx, pinY(P.py) - cy, (x, y) => blitChar(ctx, myLook(), P.moving ? P.dir : turning(me.em, P.dir, t), f, x, y)) });
      bubbles.push([me.em, P.dir, pinX(P.px) - cx, pinY(P.py) - cy]);
    }
    if (inRing) things.push({ y: P.py + 13, draw: () => drawFoot(cx, cy) });
    drawFeast(things, cx, cy, performance.now());
    things.sort((a, b) => a.y - b.y);
    for (const th of things) th.draw();
    for (const [dx, dy, name] of over) ctx.drawImage(art[name], dx, dy);
    if (performance.now() < glowing) { // the Notice spell
      const star = (sx, sy, k) => { const on = reduced ? 1 : Math.sin(t / 170 + k) * 0.5 + 0.5, r = on > 0.5 ? 4 : 3; for (const [col, b] of [['#6a3a12', 1], ['#ffd23a', 0]]) { R(ctx, sx - r - b, sy - b, r * 2 + 1 + b * 2, 1 + b * 2, col); R(ctx, sx - b, sy - r - b, 1 + b * 2, r * 2 + 1 + b * 2, col); R(ctx, sx - 1 - b, sy - 1 - b, 3 + b * 2, 3 + b * 2, col); } R(ctx, sx - 1, sy - 1, 3, 3, '#fffbe0'); };
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = cell(m, x, y); if (c && c.use && !gone(c)) star(x * TS - cx + 8, y * TS - cy + 3, x * 3 + y); }
      for (const n of m.npcs) if (here(n)) star(n.x * TS - cx + 8, n.y * TS - cy - 12, n.x * 5 + n.y);
    }
    drawOver(ctx, m, t, { cx, cy, VW: WW, VH: WH, bare: true, x0, x1, y0, y1, now, props: m.air ? m.npcs.filter((n) => n.def.prop && here(n)) : [], ...(m.id === 'quad' && S.flags.greatLight > S.clock ? { night: false, hour: 18.6 } : { night: CHART.isNight(S.clock), hour: S.clock % 24 }), weather: weatherNow(), home: homes(m), day: Math.floor((S.clock - 4.5) / 24), covered: $('#veil').classList.contains('on') }); // a greater light rune makes the quad's night look like late afternoon
    drawDark(m, cx, cy, t);
    drawBag(cx, cy);
    for (const [em, d, x, y] of bubbles) if (showing(em) && ART.emote) { const c = ART.emote(em.kind === 'point' ? `point-${d}` : em.kind); if (c) ctx.drawImage(c, x + 8 - (c.width >> 1), y - 13 - c.height); }
  }

  // ============================================================ cut scenes
  // scenes.js has them, and film.js knows how everything stands at any moment. This puts one on the screen.
  // It is kept in the save which ones you have seen, so somebody who has been playing for a while still gets each of them once.
  let film = null; // { id, P, t, map, home, end }
  const filmBox = $('#film'), filmSay = $('#film-say'), filmWho = $('#film-who'), filmText = $('#film-text'), filmFace = $('#film-face');
  const filmCard = $('#film-card'), filmSky = $('#film-sky');
  /** How long ago it was. `days` is counted back from the morning that the game begins, so it goes on getting longer as you play. */
  function longAgo(days) {
    const n = days + CHART.dayOf(S.clock) - 1, say = (k, what) => `${COUNT[k] || k} ${what}${k === 1 ? '' : 's'} ago`;
    return n < 1 ? 'this morning' : n < 14 ? say(n, 'day') : n < 56 ? say(Math.round(n / 7), 'week') : n < 700 ? say(Math.floor(n / 30 + 0.3), 'month') : say(Math.round(n / 365), 'year');
  }
  const big = (t) => t[0].toUpperCase() + t.slice(1);
  const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
  /** The screen before it: what has been going on, and how long ago. The sky runs back to that day. Gives back what takes it away again. */
  function introduce(spec) {
    const to = (1 - spec.ago) * 24 + spec.hour, words = spec.intro, ms = 1400 + words.length * 58, a = placeOf(spec.map);
    const today = !spec.ago && CHART.dayOf(S.clock) === 1; $('#film-ago').textContent = today ? 'Early this morning...' : `${big(CHART.partOf(spec.hour))}, ${longAgo(spec.ago)}...`; $('#film-intro').textContent = words;
    filmCard.hidden = false; $('#film-when').textContent = '';
    if (Object.values(spec.beats).some((b) => (b.do || []).some((c) => c.view))) setTimeout(() => cityBehind(0), 120); // the first look at it takes a moment to paint
    const stop = SKY.play(filmSky, { from: today ? to - 11 : to + 40, to, ms: Math.min(3400, ms * 0.6), town: inTown(a), deep: below(a), still: reduced, moon: () => (spec.moon != null ? spec.moon : 1), tell() {} });
    return { ms, end() { stop(); filmCard.hidden = true; $('#film-when').textContent = big(longAgo(spec.ago)); } };
  }
  /** The ones to watch again. The `opening` is there for everybody, because somebody with an old save never had it. */
  const seenFilms = () => Object.keys(SCENES).filter((id) => S.heard[`film:${id}`] || SCENES[id].opening);
  /** If something happened here, and this character has not seen it, show it. Some have a place on the map that you have to come `near`: [x, y, how near]. */
  function premiere(stepped) {
    const id = Object.keys(SCENES).find((k) => { const s = SCENES[k]; return !s.opening && s.map === cur.id && !S.heard[`film:${k}`] && !!s.near === !!stepped && (!s.near || Math.hypot(P.x - s.near[0], P.y - s.near[1]) <= s.near[2]); });
    return id ? screening(id) : null;
  }
  /** The room as it was: `was` and `put` in the scene stand in for the map's own cells. The second set is the room after the damage. */
  function stageSet(spec) {
    // `set` is for something that did not happen in the room you walk into: another map, or one with `rows` of its own.
    const own = spec.set, m = typeof own === 'string' ? maps[own] : own ? { id: 'film', npcs: [], ...own, w: own.rows[0].length, h: own.rows.length } : maps[spec.map];
    const plain = (ch) => { const { alt, ...c } = W.legend[ch]; return c.or && !art[c.g] ? { ...c, g: c.or } : c; };
    const set = (swap, put) => ({ ...m, npcs: [], plain, cells: m.rows.map((r, y) => [...r].map((ch, x) => plain(put[`${x},${y}`] || swap[ch] || ch))) });
    return { was: set(spec.was || {}, spec.put || {}), then: set({ ...spec.was, ...spec.then }, spec.put || {}) };
  }
  /** Another place in the same scene. `rooms` has a map by name, or `rows`; `people` is for one with everybody who is there now. */
  function roomIn(f, name) {
    if (!f.rooms) f.rooms = {};
    return f.rooms[name] || (f.rooms[name] = stageSet({ ...f.spec.rooms[name], set: f.spec.rooms[name].map || f.spec.rooms[name] }));
  }
  /** Part of another scene, as it stands `shot.t` seconds after the part begins. */
  function glimpse(shot) {
    const own = film.clips || (film.clips = {}), spec = SCENES[shot.clip];
    if (!own[shot.clip]) { dressed(spec); own[shot.clip] = { spec, P: FILM.plan(spec), looks: {}, ...stageSet(spec) }; }
    const f = own[shot.clip]; f.t = shot.from + shot.t; return { f, N: FILM.at(f.P, f.t) };
  }
  // The City, from the title screen, at the size that it is on a wide one, so that everything is in the same place whatever this is.
  const CITY = [326, 204]; let cityCv = null;
  function cityBehind(t) {
    if (!cityCv) { cityCv = document.createElement('canvas'); [cityCv.width, cityCv.height] = CITY; }
    const g = cityCv.getContext('2d'); g.imageSmoothingEnabled = false; LAND.draw(g, t, { VW: CITY[0], VH: CITY[1], hour: 7.1, held: true, empty: true, still: reduced, moon: { phase: 3 }, bridged: !!S.flags.bridged }); return cityCv;
  }
  /** A view of it, moving from `view` to `to`. On a tall screen it is closer, because the picture is not that high. */
  // What a cut scene is seen through: a canvas behind the usual one, with as many pixels as the screen has. The picture
  // is drawn at its own size and put on the glass in one go, so it can move by less than one of its pixels, and be any size.
  const glass = $('#glass'), slide = document.createElement('canvas');
  const sharp = () => (pace.rough ? 1 : VW * SC * (devicePixelRatio || 1) > 4000 ? 1 : devicePixelRatio || 1);
  /** Three steps to a pixel or more, and a number that goes into the screen's own pixels exactly. */
  const fineness = () => { if (pace.rough) return 1; const k = SC * sharp(); return [3, 4, 5, k].find((n) => Number.isInteger(k / n)) || 3; };
  /** Show a picture, with its point (x, y) in the left corner, `top` down. */
  let shown = false;
  function project(img, x, y, zoom, top, high) {
    shown = true;
    const k = SC * sharp(), wide = Math.round(VW * k), tall = Math.round(VH * k), g = glass.getContext('2d');
    if (glass.width !== wide || glass.height !== tall) { glass.width = wide; glass.height = tall; } glass.style.width = VW * SC + 'px'; glass.style.height = VH * SC + 'px'; glass.hidden = false;
    g.imageSmoothingEnabled = false; g.fillStyle = '#120d16'; g.fillRect(0, 0, wide, tall); g.save(); g.beginPath(); g.rect(0, Math.round(top * k), wide, Math.round(high * k)); g.clip();
    g.drawImage(img, Math.round(-x * zoom * k), Math.round((top - y * zoom) * k), img.width * zoom * k, img.height * zoom * k); g.restore();
    ctx.clearRect(0, 0, VW, VH);
  }
  function drawCity(shot, t, top, low) {
    const L = LAND.layout(...CITY), room = VH - top - low, put = (v, all, see) => Math.max(0, Math.min(all - see, v - see / 2));
    const keys = [[0, ...shot.view], ...(shot.by || [])].map(([at, x, y, near]) => { const z = near - 1 + Math.max(1, Math.ceil(room / 158), Math.ceil(VW / CITY[0])); return [at, put(L.city + x, CITY[0], VW / z), put(L.hy + y, 158, room / z), VW / z]; });
    const [x, y, wide] = FILM.path(keys, reduced ? [...keys].reverse().find((k) => k[0] <= shot.t)[0] : shot.t); project(cityBehind(t), x, y, VW / wide, top, room);
  }
  /** Whoever in the cast is somebody from the world looks and sounds like them, but for what the scene says is different. */
  function dressed(spec) {
    for (const c of Object.values(spec.cast)) if (c.hero) Object.assign(c, { name: S.name, look: myLook() }); else if (c.npc && !c.set) { const n = W.npcs.find((k) => k.id === c.npc); Object.assign(c, { set: true, name: c.name || n.name, voice: n.voice, look: { ...n.look, ...c.look } }); }
    return spec.cast;
  }
  const firstToSpeak = (id) => dressed(SCENES[id])[SCENES[id].beats.find((b) => b.say).say.who];
  /** Play one. `again` is from the Codex, wherever you are. Whoever calls this has to be `busy` already. */
  function screening(id, again) {
    return new Promise((res) => {
      const spec = SCENES[id], was = { mode, advance, closer };
      dressed(spec);
      const end = () => {
        if (!film) return;
        if (film.card) film.card.end();
        SND.hush(); film = null; relight(); mode = was.mode; advance = was.advance; closer = was.closer; filmBox.hidden = true; stage.classList.remove('filming'); $('#hud').hidden = false;
        if (!again) { S.heard[`film:${id}`] = 1; save(); } refreshHud(); announce(); res();
      };
      film = { id, spec, P: FILM.plan(spec), t: 0, beat: null, said: null, looks: {}, end, ...stageSet(spec) };
      letGo(); mode = 'film'; dlg.hidden = true; focusBox = null; if (document.activeElement) document.activeElement.blur();
      filmSay.classList.remove('on'); filmText.textContent = filmWho.textContent = ''; $('#film-name').textContent = spec.name;
      filmBox.hidden = false; stage.classList.add('filming'); $('#hud').hidden = true;
      film.card = introduce(spec); film.wait = film.card.ms;
      closer = end; // X, Esc, and the button
      const from = performance.now();
      advance = () => { // on to the next line. Not with the press that opened the door
        if (!film || performance.now() - from < 500) return;
        if (film.card) { film.wait = 0; return; }
        const b = film.P.beats.find((k) => k.from > film.t + 0.05); SND.hush(); if (b && film.t < film.P.now) film.t = b.from; else end();
      };
    });
  }
  /** Move it on, make the noises, and keep the words in step. */
  function filmTick(dt) {
    const f = film, was = f.t;
    if (f.card) { f.wait -= dt * 1000; if (f.wait > 0) return; f.card.end(); f.card = null; SND.fx('page'); }
    f.t += dt;
    if (f.t >= f.P.dur) return f.end();
    for (const c of FILM.between(f.P, was, f.t)) if (c.fx) SND.fx(c.fx, c.v || 1, c.pitch || 1);
    const b = f.P.beats.find((k) => f.t >= k.from && f.t < k.to) || null;
    if (b !== f.beat) {
      f.beat = b; const say = b && b.say, who = say && say.who && f.spec.cast[say.who]; filmFace.hidden = !who; filmSay.classList.toggle('told', !!say && !who);
      filmSay.classList.toggle('on', !!say); f.said = null;
      if (say && !who) { filmWho.textContent = ''; filmText.textContent = say.text; } else if (say) {
        const voice = VOICE.who(hash(who.name), who.look.size, who.voice), long = Math.min(VOICE.room(say.text), (b.to - b.from) * 0.75);
        filmWho.textContent = who.name; filmText.replaceChildren(say.text); f.face = [who.look, say.mood || 'calm']; f.said = { text: say.text, heard: SND.speak(say.text, voice, { room: long, mood: say.mood }), long };
        const g = filmFace.getContext('2d'); g.clearRect(0, 0, 48, 48); g.drawImage(portrait(...f.face), 0, 0);
      }
    }
    if (f.said && !reduced) { // the letters that have not been said yet are there, but cannot be seen, so that nothing moves
      const t = f.t - b.from, n = f.said.heard ? VOICE.reached(f.said.heard, Math.max(0, t - f.said.heard.lag)) : Math.floor((t / f.said.long) * f.said.text.length), k = Math.min(f.said.text.length, n);
      if (k !== f.said.k) { f.said.k = k; filmText.replaceChildren(f.said.text.slice(0, k), h('span', { class: 'unsaid', text: f.said.text.slice(k) })); }
    }
  }
  function drawFilm(t) {
    if (film.card) return R(ctx, 0, 0, VW, VH, '#120d16');
    const F = film, M = FILM.at(F.P, F.t), here2 = F.spec.map === cur.id && !F.spec.set, shot = M.today ? null : M.shot, { f, N } = shot && shot.clip ? glimpse(shot) : { f: F, N: M };
    const top = $('#film-top').getBoundingClientRect().height / SC, low = $('#film-low').getBoundingClientRect().height / SC;
    if (N.today && here2) { if (!f.home) { f.home = true; relight(); } drawWorld(t); } else if (shot && shot.view) drawCity(shot, t, top, low); else {
      const own = shot && shot.room ? roomIn(f, shot.room) : f, lived = own !== f && !!f.spec.rooms[shot.room].people && !N.today, hour = (shot && shot.hour) || f.spec.hour;
      const m = N.today ? maps[f.spec.map] : own.was, swapped = N.cells.length ? Object.fromEntries(N.cells.map((c) => [c.cell.join(), m.plain && m.plain(c.as)])) : null, W0 = m.w * TS, H0 = m.h * TS;
      const jolt = reduced ? 0 : N.shake, home = (v, all, see) => (all <= see ? (all - see) / 2 : Math.max(0, Math.min(all - see, v)));
      const E = FILM.eye(N, { VW, VH, top, low, W: W0, H: H0, still: reduced, home: [home(P.px + 8 - VW / 2, W0, VW), home(P.py + 4 - VH / 2, H0, VH)] }), { zoom } = E; // `home` is where drawWorld will be looking
      let ex = E.x + Math.sin(f.t * 71) * jolt, ey = E.y + Math.cos(f.t * 83) * jolt;
      setLens(ex, ey, N.cam.fine ? fineness() : 1); const { n } = lens, by = (v, pin, p) => (n > 1 && p.going ? pin(v) : to(v)); if (n > 1) { ex = lens.ex; ey = lens.ey; }
      const cx = Math.floor(ex), cy = Math.floor(ey), VW2 = VW + 1, VH2 = VH + 1, x0 = Math.max(0, Math.floor(cx / TS) - 3), x1 = Math.min(m.w - 1, Math.floor((cx + VW2) / TS) + 3), y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(m.h - 1, Math.floor((cy + VH2) / TS) + 5);
      const at2 = (x, y) => (y < 0 || y >= m.h || x < 0 || x >= m.w ? null : N.today ? now(m.cells[y][x]) : (swapped && swapped[`${x},${y}`]) || (N.wreck && Math.hypot(x - N.wreck.x, y - N.wreck.y) < N.wreck.far ? own.then : own.was).cells[y][x]);
      const things = [], usual = ctx; ctx = slideFor(n); try { // the same size however near it is, so that whatever drifts across it stays where it is
      R(ctx, 0, 0, VW2, VH2, '#120d16');
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const c = at2(x, y); drawGround(ctx, c, x, y, x * TS - cx, y * TS - cy, t, (i, j) => at2(x + i, y + j));
        if (c.o && !(N.today && gone(c))) { const a = propAt(c.o, x, y, t) || (c.os && propAt(c.os, x, y, t)) || unpainted(); things.push({ y: y * TS + (c.flat ? -1 : 15), draw: () => ctx.drawImage(a, x * TS - cx - (a.width === 32 ? 0 : (a.width - 16) / 2), y * TS - cy + 16 - a.height) }); }
      }
      for (const b of buildings(m)) things.push({ y: b.y, draw: () => b.draw(ctx, cx, cy) });
      if (N.today || lived) for (const n of N.today ? m.npcs : maps[m.id].npcs) if (here(n)) things.push({ y: n.y * TS + 14, draw: () => figure(n, n.x * TS - cx, n.y * TS - cy) });
      if (!N.today) {
        for (const p of N.people) {
          const c = f.spec.cast[p.id], art2 = (p.look && p.look.art) || c.art, pale = p.look && p.look.pale != null ? p.look.pale : c.pale;
          if (art2) { // a picture, not a person. It is drawn facing left, unless `faces` says that it faces right
            const px = by(p.x * TS, pinX, p) - cx, py = by(p.y * TS, pinY, p) - cy - to(p.up) - (p.f ? 1 : 0), turned = (p.dir === 1) !== (c.faces === 1);
            things.push({ y: p.y * TS + (c.flat ? -1 : 15), draw: () => { const a = propAt(art2, 2, 2, t) || unpainted(), w = a.width, hh = a.height; ctx.save(); if (pale != null) ctx.globalAlpha = pale; ctx.translate(px + 8, py + 16 - (p.turn ? hh / 2 : 0)); if (p.turn) ctx.rotate((p.turn * Math.PI) / 180); if (turned && !c.straight) ctx.scale(-1, 1); ctx.drawImage(a, -Math.round(w / 2), p.turn ? -Math.round(hh / 2) : -hh); ctx.restore(); } });
            continue;
          }
          const key = p.id + JSON.stringify(p.look), look = f.looks[key] || (f.looks[key] = { ...c.look, ...p.look }), wx = by(p.x * TS, pinX, p) - cx, wy = by(p.y * TS, pinY, p) - cy, px = Math.floor(wx), py = Math.floor(wy), up = Math.round(p.up);
          things.push({ y: p.y * TS + 14 + (p.look && p.look.lie ? 6 : 0), draw: () => { ctx.save(); ctx.translate(wx - px, wy - py); if (up > 6) { ctx.globalAlpha = 0.35; blob(ctx, px + 8, py + 15, 6, 2.4, () => '#120d16'); ctx.globalAlpha = 1; } if (pale != null) ctx.globalAlpha = pale; if (p.turn) { ctx.save(); ctx.translate(px + 8, py + 4 - up); ctx.rotate((p.turn * Math.PI) / 180); blitChar(ctx, look, p.dir, p.f, -8, -4, c.scale || 1); ctx.restore(); } else { const wet = p.look && p.look.sunk; if (wet) { ctx.save(); ctx.beginPath(); ctx.rect(px - 20, py - 40 - up, 60, 54); ctx.clip(); } blitChar(ctx, look, p.dir, p.f, c.scale ? px - Math.round((c.scale - 1) * 8) : px, py - up - (c.scale ? Math.round((c.scale - 1) * 13) : 0) + (wet || 0), c.scale || 1); if (wet) ctx.restore(); } ctx.restore(); } });
        }
        for (const k of N.tricks) if (k.pool) things.push({ y: -1, draw: () => { ctx.globalAlpha = 0.85; for (const [q, c] of [[1, k.ink || '#7a1420'], [0.6, k.shine || '#a82030']]) blob(ctx, k.pool[0] * TS + 8 - cx, k.pool[1] * TS + 10 - cy, 13 * k.u * q + 0.5, 6 * k.u * q + 0.5, () => c); ctx.globalAlpha = 1; } });
        for (const k of N.tricks) if (k.rise) { const a = art[k.rise], [x, y] = k.on, n = Math.round(a.height * (1 - (1 - k.u) ** 3)); things.push({ y: y * TS + 15, draw: () => { if (n > 0) ctx.drawImage(a, 0, 0, a.width, n, x * TS - cx - (a.width - 16) / 2, y * TS - cy + 16 - n, a.width, n); } }); }
      }
      things.sort((a, b) => a.y - b.y); for (const th of things) th.draw();
      const see = { px: (x) => x * TS - cx, py: (y) => y * TS - cy, VW: VW2, VH: VH2, still: reduced };
      if (!N.today) FILM.tricks(ctx, N, see);
      relight(); // it is that hour already, and has not just turned into it
      drawOver(ctx, m, t, { cx, cy, VW: VW2, VH: VH2, x0, x1, y0, y1, now, props: [], night: hour > 19 || hour < 6, hour, weather: lived && here2 ? weatherNow() : null, home: [], day: 0, covered: true, bare: true });
      if (N.dark > 0.01 && !N.today) darkness(ctx, N.lights.map((l) => [l.light[0] * TS + 8 - cx, l.light[1] * TS + 4 - cy, (l.size || 60) * Math.min(1, l.t / 0.25), l.colour || '#9a6030']), reduced ? 0 : t, { VW: VW2, VH: VH2, deep: Math.min(1, N.dark), fine: n });
      if (!N.today) FILM.tricks(ctx, N, see, true);
      } finally { ctx = usual; }
      project(slide, (ex - cx) * n, (ey - cy) * n, zoom / n, 0, VH); if (!m.outdoor) ctx.drawImage(vignette(VW, VH), 0, 0);
      placeTags(cx, cy); placeSays(cx, cy);
    }
    const thick = F.spec.clear ? 0 : M.today ? 1 - (F.t - F.P.now) / 1.3 : (M.tricks.find((k) => k.smoke) || { u: 0 }).u; FILM.smoke(ctx, Math.max(0, thick), F.t, { VW, VH, still: reduced, from: [VW / 2, VH / 2], haze: F.spec.haze });
    const dark = Math.max(0, 1 - F.t / FILM.IN, here2 ? 0 : 1 - (F.P.dur - F.t) / FILM.OUT); if (dark > 0) { ctx.globalAlpha = Math.min(1, dark); R(ctx, 0, 0, VW, VH, '#120d16'); ctx.globalAlpha = 1; }
    filmBox.classList.toggle('open', M.today && here2);
  }

  // =================================================================== ui
  const dlg = $('#dlg'), dlgWho = $('#dlg-who'), dlgText = $('#dlg-text'), dlgMore = $('#dlg-more'), dlgOpts = $('#dlg-opts');
  const panel = $('#panel');
  let advance = null, closer = null, focusBox = null, pager = null; // pager turns the pages of the Sheet
  /** The buttons under your thumbs go away when a box opens, so nothing would say they had been let go. */
  const letGo = () => { for (const k of [0, 1, 2, 3]) held[k] = false; };

  // Things said in passing, one after another. Each stays up for as long as it takes to read, and the
  // time goes slowly while there is a conversation to read as well, and stops where it cannot be seen.
  let notes = [], noteUp = null;
  /** `now` is for what you have just walked into: it does not wait its turn, and only the last one matters. */
  let quiet = false; // true while something that will be summed up later is being done
  function toast(text, now) {
    if (quiet) return;
    const at = performance.now(), last = notes[notes.length - 1];
    if (notes.some((n) => n.text === text)) return;
    if (now) { notes = notes.filter((n) => !n.now); notes.unshift({ text, now, at, up: 0 }); }
    else if (last && !last.now && at - last.at < 80 && last.text.length + text.length < 150) last.text += ` ${text}`; // said in the same moment
    else notes.push({ text, at, up: 0 });
  }
  function showNotes(dt) {
    const el = $('#toast'), hide = mode === 'title' || mode === 'map' || !!chatting || !!pen || !!deal || $('#veil').classList.contains('on');
    if (mode === 'title') notes = [];
    const n = hide || film ? null : notes[0];
    if (n && n === noteUp && n.shown === n.text) {
      n.up += dt * 1000 * (dlg.hidden ? 1 : 0.4);
      if (n.up > timeFor(n.text) + 800) { notes.shift(); el.hidden = true; noteUp = null; }
      return;
    }
    el.hidden = !n; noteUp = n || null;
    if (n) { el.textContent = n.shown = n.text; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  }
  // The status bar says things in small pictures. `words` is what each one means, for a pointer resting on it and for a screen reader.
  const drawn = {};
  function icon(name, n) {
    const key = `${name}:${n}`, make = window.QT_ART.icon;
    if (!(key in drawn)) { const c = make && make(name, n); drawn[key] = c ? c.toDataURL() : null; }
    return drawn[key] ? h('img', { class: 'ico', src: drawn[key], alt: '' }) : null;
  }
  /** One of the six stats: its picture, and then its name. Where there isn't much room, the name is only read out. */
  const sign = (k) => h('span', { class: `sign ${k}`, title: STAT[k] }, icon(k), h('span', { class: 'name', text: STAT[k] }));
  const STATKEY = Object.fromEntries(Object.entries(STAT).map(([k, name]) => [name, k])), STATNAME = new RegExp(`\\b(${Object.values(STAT).join('|')})\\b`);
  /** Some words, with a picture by each of the stats that they mention. */
  const signed = (text) => text.split(STATNAME).filter(Boolean).map((t) => (STATKEY[t] ? sign(STATKEY[t]) : t));
  /** Fill one item of the bar: `bits` is [icon, which one, what stands beside it]. With no picture for it, it says `plain`. */
  function item(el, words, bits, plain = words) {
    const pics = bits.map(([name, n]) => icon(name, n));
    el.title = words;
    if (pics.some((p) => !p)) return el.replaceChildren(plain);
    el.replaceChildren(h('span', { class: 'sr', text: words }), ...bits.flatMap(([, , beside], i) => [pics[i], beside === '' || beside == null ? null : h('span', { 'aria-hidden': 'true' }, typeof beside === 'number' ? String(beside) : beside)]).filter(Boolean));
  }
  function refreshHud() {
    if (!S) return;
    const hidden = S.giggle && mode === 'battle';
    const hp = $('#hp'), well = hidden ? 'Feeling fine' : HEALTH[S.health];
    item(hp, well, [['heart', hidden ? 0 : S.health, hidden || S.health ? well : '']]);
    hp.dataset.lvl = hidden ? 0 : S.health;
    $('#hud').classList.toggle('fight', mode === 'battle');
    item($('#tok'), `${S.tokens} Determination Token${S.tokens === 1 ? '' : 's'}`, [['token', undefined, S.tokens]], `${S.tokens} token${S.tokens === 1 ? '' : 's'}`);
    item($('#purse'), coin(S.copper), change(S.copper).map(([metal, n]) => ['coin', metal, n]));
    item($('#clock'), today(), [['sky', Math.floor(S.clock % 24), `Day ${CHART.dayOf(S.clock)}`]]);
    item($('#btn-map'), 'Map', [['map', undefined, h('kbd', { text: 'M' })]]);
    item($('#btn-menu'), 'Sheet', [['sheet', undefined, h('kbd', { text: 'X' })]]);
    $('#btn-map').hidden = !(has('map') || holdsPlan()) || mode === 'battle';
  }

  // The face beside the words: { look, mood, shut }, or null when nobody in particular is talking.
  const faceCv = $('#dlg-face');
  let face = null;
  function showFace(look, mood = 'calm') {
    face = look ? { look, mood, shut: false } : null;
    faceCv.hidden = !face; dlg.classList.toggle('faced', !!face);
    if (face) paintFace();
  }
  function paintFace() { const g = faceCv.getContext('2d'); g.clearRect(0, 0, 48, 48); g.drawImage(portrait(face.look, face.mood, face.shut), 0, 0); }
  function blink(t) {
    if (!face || dlg.hidden || reduced) return;
    const shut = t % 3700 < 140;
    if (shut !== face.shut) { face.shut = shut; paintFace(); }
  }
  /** Who is saying a line, if it is anybody in particular. */
  function speaker(st, npc) {
    if (!st.who || (npc && npc.name === st.who)) return npc;
    const named = W.npcs.filter((p) => p.name === st.who), near = named.length > 1 ? named.filter((p) => p.map === S.map) : named; // some people are listed once for each place they turn up in
    return near.length === 1 ? near[0] : null;
  }
  /** The voice for a line, or null for narration, which has none. */
  function voiceOf(st, who, npc) {
    if (!who) return null;
    const n = speaker(st, npc);
    return VOICE.who(hash(who), n && n.look ? n.look.size : 'm', n && n.voice);
  }
  /** Whose face goes with a line, and how they look. Narration keeps the face of whoever you are talking to. */
  function faceOf(st, npc) {
    const n = speaker(st, npc);
    if (!n || !n.look) return [null];
    const tier = n.faction && !n.party ? S.align[n.faction] : 2;
    return [n.look, st.mood || (tier === 0 ? 'cross' : tier === 4 ? 'pleased' : 'calm')];
  }

  /** Narration is in yellow italics, so that nobody takes it for something that was said. */
  const narrated = (on) => dlg.classList.toggle('told', on);
  function say(who, text, note, voice, whose = [null]) {
    return new Promise((res) => {
      showFace(...whose); narrated(!who);
      dlgText.textContent = ''; // or the last line shows until the first letter of this one
      dlg.hidden = false; dlgOpts.replaceChildren(); focusBox = null;
      dlgWho.textContent = (who || '') + (who && note ? `  ·  ${note}` : ''); dlgWho.hidden = !who;
      dlgMore.hidden = true;
      let i = 0;
      const finish = () => { clearInterval(tick); i = text.length; dlgText.textContent = text; dlgMore.hidden = false; };
      // When you can hear them, the words appear as they are said, and both end together.
      const heard = voice && SND.speak(text, voice, { room: VOICE.room(text), mood: whose[1] }), from = performance.now();
      const tick = setInterval(() => {
        if (heard && !reduced) { const t = (performance.now() - from) / 1000 - heard.lag; i = t >= heard.dur ? text.length : Math.min(text.length - 1, VOICE.reached(heard, t)); } else i += 2;
        dlgText.textContent = text.slice(0, i); if (i >= text.length) finish();
      }, reduced ? 1 : 22);
      advance = () => { SND.hush(); if (i < text.length) return finish(); advance = null; SND.fx('next'); res(); };
    });
  }
  function choose(options) {
    return new Promise((res) => {
      dlg.hidden = false; dlgMore.hidden = true; advance = null;
      dlgOpts.replaceChildren(...options.map((o) => h('button', { class: 'opt', type: 'button', text: o.label, onclick: () => { dlgOpts.replaceChildren(); focusBox = null; SND.fx('pick'); res(o); } })));
      focusBox = dlgOpts; dlgOpts.firstChild.focus({ preventScroll: true });
    });
  }

  /** Show a modal panel. Resolves when something calls the `done` it is given. */
  function openPanel(cls, build) {
    return new Promise((res) => {
      const prevCloser = closer;
      const done = (v) => { panel.hidden = true; panel.replaceChildren(); closer = prevCloser; focusBox = null; pager = null; res(v); };
      letGo();
      panel.className = 'panel ' + cls; panel.hidden = false; panel.scrollTop = 0;
      closer = null;
      build(panel, done, (fn) => { closer = fn; });
      focusBox = panel;
      const first = panel.querySelector('[data-first]') || panel.querySelector('button:not(.shut), input') || panel.querySelector('.shut');
      if (first) first.focus({ preventScroll: true });
    });
  }
  /** The way out of a panel. It sits in a bar that stays in sight while the rest scrolls. */
  const shut = (done) => h('button', { type: 'button', class: 'shut', 'aria-label': 'Close', title: 'Close (X)', text: '×', onclick: () => done() });
  const topbar = (title, done) => h('div', { class: 'topbar' }, h('h2', { text: title }), shut(done));
  const refocus = () => { const b = panel.querySelector('button:not([disabled]):not(.shut)') || panel.querySelector('.shut'); if (b) b.focus({ preventScroll: true }); };

  function dieEl(label, n) {
    const face = h('div', { class: 'die', 'data-d': n }, h('span', { class: 'die-n', text: '?' }), h('span', { class: 'die-d', text: 'd' + n }));
    const note = h('div', { class: 'die-note' });
    return { el: h('div', { class: 'dbox' }, h('div', { class: 'die-label' }, signed(label)), face, note), face, note, n };
  }
  async function spin(box, r) {
    const num = box.face.firstChild;
    box.face.classList.remove('boom'); box.note.textContent = '';
    if (!reduced) for (let i = 0; i < 9; i++) { num.textContent = d(box.n); if (i % 2 === 0) SND.fx('rattle', 0.7, 0.9 + i * 0.03); await wait(42); }
    num.textContent = r.total; SND.fx('land');
    if (r.parts.length > 1) { box.face.classList.add('boom'); SND.fx('boom'); }
    const bits = [];
    if (r.parts.length > 1) bits.push(`Exploded: ${rollText(r)}`);
    if (r.mode > 0) bits.push(`Advantage: kept ${r.total}, dropped ${r.other.total}`);
    if (r.mode < 0) bits.push(`Disadvantage: kept ${r.total}, dropped ${r.other.total}`);
    box.note.textContent = bits.join('. ');
  }

  /** A name for something of yours. Gives back what was typed, or an idea if nothing was. */
  function nameIt(spec) {
    const idea = () => spec.idea[Math.floor(Math.random() * spec.idea.length)];
    return openPanel('check naming', (el, done) => {
      const box = h('input', { type: 'text', maxlength: 16, autocomplete: 'off', value: idea(), 'aria-label': spec.text, 'data-first': '1' });
      const ok = () => done(box.value.trim() || idea());
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ok(); } });
      el.append(h('h2', { text: spec.title }), h('p', { text: spec.text }), box, h('div', { class: 'acts' },
        h('button', { type: 'button', text: 'That\'s its name', onclick: ok }), h('button', { type: 'button', class: 'quiet', text: 'Another idea', onclick: () => { box.value = idea(); SND.fx('rattle'); } })));
    });
  }

  /** A check against a DC. Returns { pass, total, dc }. `hurt` is how failing it hurts, and it costs a level of Health, though never the last one. `pal` is what your squirrel does, if you have one, and it adds a little. */
  function check(spec) {
    const die = S.dice[spec.stat];
    const tier = spec.faction ? S.align[spec.faction] : 2;
    const dc = spec.faction ? adjustDC(spec.dc, tier) : spec.dc;
    const flags = [];
    if (spec.faction && tier === 0) flags.push(-1);
    if (spec.faction && tier === 4) flags.push(1);
    if (S.health >= 3 && PROACTIVE[spec.stat]) flags.push(-1);
    const fey = spec.lie && can('trickster'), fibber = fey || (spec.lie && has('moustache')); // a lie, told by somebody who is good at them, or is wearing a false moustache
    if (fibber) flags.push(1);
    const md = netMode(flags), planned = spec.planned || fibber;
    const auto = planned && dc <= die / 2, pal = spec.pal && has('squirrel') ? (S.flags.squirrelTaught ? 3 : 2) : 0, kit = Object.keys(S.items).map((id) => has(id) && W.items[id]).filter((it) => it && it.helps && it.helps.stat === spec.stat), extra = (spec.bonus || 0) + pal + kit.reduce((n, it) => n + it.helps.n, 0);
    return openPanel('check', (el, done) => {
      const box = dieEl(`Your ${STAT[spec.stat]}`, die);
      const lines = h('div', { class: 'lines' });
      const out = h('div', { class: 'verdict', 'aria-live': 'polite' });
      const acts = h('div', { class: 'acts' });
      const add = (t) => lines.append(h('p', { text: t }));
      if (spec.faction) {
        const f = W.factions[spec.faction];
        add(dc === spec.dc ? `${f.name} are ${TIERS[tier]} toward you. The DC stays ${dc}.` : `${f.name} are ${TIERS[tier]} toward you. DC ${spec.dc} becomes ${dc}.`);
      }
      if (fibber) add(fey ? 'Trickster: this is a lie, so you have advantage.' : 'You put on the false moustache. This is a lie, so you have advantage.');
      if (spec.bonus && !auto) add(`${spec.why || 'Your rune'} adds ${spec.bonus} to the roll.`);
      if (pal && !auto) add(`${S.flags.squirrel} ${spec.pal}. That adds ${pal} to the roll.`);
      if (!auto) for (const it of kit) add(`${it.name.replace(/, on loan$/, '')} adds ${it.helps.n} to the roll.`);
      if (md) add(md > 0 ? 'Rolled with advantage.' : 'Rolled with disadvantage.');
      else if (fibber) add('Something else is against you, so this is an ordinary roll.');
      const stake = spec.hurt && !auto && S.health < 3; if (stake) add('If you fail, you\'ll lose a level of Health.');
      el.append(h('h2', { text: spec.label }), h('p', { class: 'kicker' }, signed(`${STAT[spec.stat]} check, DC ${dc}. ${planned ? 'A Planned Action.' : 'A Snap Decision.'}`)), lines, box.el, out, acts);
      const finish = (pass, total) => {
        SND.fx(pass ? 'pass' : 'fail');
        const again = spec.once && S.flags[`tried:${spec.once}`]; if (spec.once) S.flags[`tried:${spec.once}`] = true; // something you can try all day teaches you something once
        const padded = !pass && stake && has('scarf') && S.flags.scarfDay !== Math.floor(S.clock / 24); if (padded) S.flags.scarfDay = Math.floor(S.clock / 24);
        if (!pass && spec.hurt) { if (stake && !padded) { S.health += 1; SND.fx('hurt'); } out.append(h('p', { class: 'told', text: spec.hurt }), padded ? h('p', { class: 'gain', text: 'The scarf takes the worst of it. You don\'t lose any Health.' }) : stake ? h('p', { class: 'lose', text: S.giggle ? 'You feel fine about it.' : `You're down to ${HEALTH[S.health]}.` }) : ''); }
        if (!pass && !again) { S.tokens += 1; out.append(h('p', { class: 'gain', text: 'You take a Determination Token.' })); }
        refreshHud(); save();
        acts.replaceChildren(h('button', { type: 'button', text: 'Continue', onclick: () => done({ pass, total, dc }) }));
        refocus();
      };
      if (auto) {
        box.face.firstChild.textContent = '✓';
        out.append(h('p', { class: 'win', text: `No roll. DC ${dc} is half your d${die} or less.` }));
        return finish(true, dc);
      }
      acts.append(h('button', { type: 'button', text: `Roll d${die}`, onclick: async () => {
        acts.replaceChildren();
        const r = roll(die, md, dc);
        await spin(box, r);
        let total = r.total + extra;
        const settle = () => {
          const diff = total - dc;
          out.replaceChildren(h('p', { class: diff >= 0 ? 'win' : 'lose', text: diff >= 0
            ? `${total} against DC ${dc}. ${diff >= 10 ? 'Unbelievable.' : diff >= 5 ? 'Effortless.' : 'Success.'}`
            : `${total} against DC ${dc}. Short by ${-diff}.` }));
          if (diff >= 0) return finish(true, total);
          if (planned && S.tokens > 0) {
            acts.replaceChildren(
              h('button', { type: 'button', text: `Spend a token for +1 (you have ${S.tokens})`, onclick: () => { S.tokens -= 1; total += 1; refreshHud(); SND.fx('token'); settle(); refocus(); } }),
              h('button', { type: 'button', class: 'quiet', text: 'Take the failure', onclick: () => finish(false, total) }));
            refocus();
          } else finish(false, total);
        };
        settle();
      } }));
    });
  }

  /**
   * Look something over. Mechanics, Information tiers: a 5 gives some, a 10
   * more, a 15 more again, on Instinct or Intelligence as the player likes.
   * Nothing is chasing you, so it is a Planned Action: tiers at half the die
   * or less come free, and tokens can reach for the next. One look each.
   */
  function look(spec) {
    const key = 'look:' + spec.id, seen = (n) => spec.tiers.slice(0, n).map((k) => k[1]);
    if (S.flags[key] !== undefined) return Promise.resolve(S.flags[key] ? seen(S.flags[key]) : [spec.none]);
    const need = spec.tiers.map((k) => k[0]), top = need[need.length - 1];
    return openPanel('check', (el, done) => {
      const box = dieEl('Instinct or Intelligence', S.dice.ins);
      const out = h('div', { class: 'verdict', 'aria-live': 'polite' }), acts = h('div', { class: 'acts' });
      el.append(h('h2', { text: spec.label }), h('p', { class: 'kicker', text: `A Planned Action. ${need.join(', then ')}: the higher you roll, the more you see.${has('loupe') ? ' Your glass for one eye gives you advantage.' : ''}` }), box.el, out, acts);
      const finish = (n) => { SND.fx(n ? 'pass' : 'fail'); if (!n) { S.tokens += 1; refreshHud(); } S.flags[key] = n; save(); done(n ? seen(n) : [spec.none]); };
      const go = async (stat) => {
        acts.replaceChildren();
        const die = S.dice[stat], free = need.filter((k) => k <= die / 2).length;
        box.el.firstChild.replaceChildren(...signed(`Your ${STAT[stat]}`)); setDie(box, die);
        const r = roll(die, netMode([S.health >= 3 && PROACTIVE[stat] ? -1 : 0, has('loupe') ? 1 : 0]), top); // Ellis's glass
        await spin(box, r);
        let total = r.total;
        const settle = () => {
          const n = Math.max(free, need.filter((k) => k <= total).length), gap = n < need.length ? need[n] - total : 0;
          out.replaceChildren(h('p', { class: n ? 'win' : 'lose', text: n === need.length ? `${total}. You see all of it.` : n ? `${total}. You see some of it.` : `${total}. You see nothing useful, and take a Determination Token.` }),
            free && need[free - 1] > total ? h('p', { class: 'small', text: `Up to ${need[free - 1]} is half your d${die} or less, so you get that much for free.` }) : '');
          acts.replaceChildren(
            gap && gap <= S.tokens ? h('button', { type: 'button', text: `Spend ${gap} token${gap > 1 ? 's' : ''} to see more (you have ${S.tokens})`, onclick: () => { S.tokens -= gap; total += gap; refreshHud(); SND.fx('token'); settle(); } }) : '',
            h('button', { type: 'button', text: 'Continue', onclick: () => finish(n) }));
          refocus();
        };
        settle();
      };
      acts.append(...['ins', 'int'].map((s) => h('button', { type: 'button', text: `${STAT[s]} d${S.dice[s]}`, onclick: () => go(s) })));
    });
  }

  // ---------------------------------------------------------------- script
  const api = {
    coin,
    pay(c) { if (S.copper < c) return false; S.copper -= c; refreshHud(); return true; },
    earn(c) { S.copper += c; refreshHud(); SND.fx('coin'); },
    give(id) {
      S.items[id] = (S.items[id] || 0) + 1; SND.fx('take'); refreshHud();
      if (id === 'map') toast('You sit down, and ink in the places you\'ve been to. Press M, or the Map button, to open it.');
      learn(W.items[id].learn);
    },
    buy(id, price) {
      if (!api.pay(price)) return [{ who: '', say: 'You don\'t have enough money for that.' }];
      api.give(id);
      return [{ who: '', say: `You buy the ${W.items[id].name}.` }];
    },
    rest() { S.flags.slots = 0; if (S.health <= 2) S.health = 0; skip(CHART.morning(S.clock)); goIn(); SND.fx('sleep'); drawMoonChip(); refreshHud(); },
    night: () => CHART.isNight(S.clock),
    /** When it next gets light. */
    dawn: () => CHART.morning(S.clock),
    hour: () => S.clock % 24,
    heal(n) { S.health = Math.max(0, S.health - n); refreshHud(); },
    setQuest(id, stage) {
      S.quests[id] = stage;
      if (stage === 1) { SND.fx('job'); toast(W.quests[id].main ? `The main story: ${W.quests[id].name}. It's at the top of the Jobs page of your Sheet.` : `New job: ${W.quests[id].name}.`); }
      if (stage === W.quests[id].stages.length - 1) SND.fx('jobdone');
    },
    shift(f, delta, why) {
      const before = S.align[f];
      S.align[f] = Math.max(0, Math.min(4, before + delta));
      if (S.align[f] !== before) toast(`${why} ${W.factions[f].name} now see you as ${TIERS[S.align[f]]}.`);
    },
    /** Start drawing: what is in front of you goes on the sheet at once. */
    sketch: () => { sketch(); refreshHud(); },
    /** You found something out. It goes in the notes for whichever job wants it: see `clues` in world.js. */
    clue(id) { const key = `clue:${id}`; if (S.flags[key]) return; S.flags[key] = true; if (!(S.quests.roaddown > 0)) return; SND.fx('pencil'); toast(S.flags.noted ? 'You make a note of that.' : 'You make a note of that. Your notes are on the Jobs page of your Sheet.'); S.flags.noted = true; },
    /** It has got late while you were talking, so people go where they go at night. */
    settle() { goIn(); const to = footing(S.map, P.x, P.y); if (to.x !== P.x || to.y !== P.y) placePlayer(S.map, to.x, to.y, P.dir); refreshHud(); },
    /** Raise a job to a stage, but never start it or set it back. */
    reach(id, stage) { if (S.quests[id] > 0 && S.quests[id] < stage) S.quests[id] = stage; },
    take(id) { S.items[id] = Math.max(0, (S.items[id] || 0) - 1); },
    has: (id) => has(id),
    cards: () => cardsNow(),
    /** Minnow has three of your spares, from whatever you have most of, and you have one that you lacked. */
    swapCards() {
      const c = cardsNow(), title = (id) => W.cards.set.find((q) => q.id === id).name, gave = [];
      for (let i = 0; i < 3; i++) { const id = cardsNow().spare.sort((a, b) => S.items[b] - S.items[a])[0]; S.items[id] -= 1; gave.push(title(id)); }
      const got = c.missing[Math.floor(Math.random() * c.missing.length)]; S.items[got] = 1; SND.fx('take'); save();
      return { gave, got: title(got), left: c.missing.length - 1 };
    },
    /** Something that did you good. */
    token(why) { S.tokens += 1; refreshHud(); SND.fx('token'); toast(`${why} You feel more determined: you have a new Determination Token.`); },
    /** Your light rune is still burning. */
    runeLit: () => runeLit(),
    /** Play a song on a piano with so many keys. The ones that are gone are always the same ones. */
    song(keys, key = 'pianokey') { W.haul.song.forEach((n, i) => { if (n !== null) setTimeout(() => SND.fx(hash(`key ${n}`) % HAUL.KEYS < keys ? key : 'pianothunk', 0.9, 2 ** (n / 12)), i * 230); }); },
    /** Sounds, one after another. */
    notes(ids, gap = 420) { ids.forEach((id, i) => setTimeout(() => SND.fx(id, 0.9), i * gap)); },
    /** Everything worth looking at has a bright edge to it, for so many seconds. */
    glow(secs) { glowing = performance.now() + secs * 1000; },
    /** Up to three things that whoever you are casting at could tell you, and you have not asked. */
    unasked: () => { const n = target && target.npc, a = (n && n.about) || {}; return Object.keys(a).filter((k) => (S.known[k] || S.marks[k]) && !S.heard[`${n.id}:${k}`]).slice(0, 3).map(subject); },
    /** You have been taught a spell. */
    learned(id) { SND.fx('shimmer'); toast(`You can cast ${W.magic.spells[id].name}. It's on the Magic page of your Sheet.`); },
    /** Night Vision: no lamp needed. */
    sees: () => seesInDark(),
    /** The night goes by, and mends nothing. */
    overnight() { skip(CHART.morning(S.clock)); goIn(); drawMoonChip(); refreshHud(); },
    /** Back on your feet, after losing a fight that was not yours. */
    standUp() { S.health = Math.min(3, S.health); refreshHud(); },
    /** Wait for the evening, if it is not dark yet. */
    untilDark() { if (!CHART.isNight(S.clock)) skip(Math.floor(S.clock / 24) * 24 + 21); drawMoonChip(); refreshHud(); },
    /** Whose door you are facing, from the map's `doors`. */
    door: () => (cur.doors || {})[`${P.x + DIRS[P.dir][0]},${P.y + DIRS[P.dir][1]}`],
    carriedOut(map, x, y, dir) { S.health = 2; placePlayer(map, x, y, dir); refreshHud(); },
    async travel(map, x, y, dir, text) { dlg.hidden = true; await cross({ to: map, x, y, dir, travel: text }); },
    /** The same, by train: quicker, and at any hour. */
    async ride(map, x, y, dir, text) { dlg.hidden = true; await cross({ to: map, x, y, dir, travel: text, rail: true }); },
  };

  async function script(steps, npc) {
    if (busy) return;
    busy = true; letGo();
    try { await run(steps, npc); } finally {
      dlg.hidden = true; advance = null; focusBox = null; busy = false;
      refreshHud(); save(); announce();
    }
  }
  // ----------------------------------------------------------- runes
  // rune.js knows the shapes, and how well one was drawn. Drawing is worth up to three on the roll, and nobody has to.
  const knows = (id) => !!S.flags[`rune:${id}`];
  let pen = null; // while a rune is being drawn, this has the arrow keys
  const WAYS = ['down', 'right', 'left', 'up'];
  function inkOn(g, pts, z, t) {
    g.lineCap = 'round'; g.lineWidth = z * 0.042;
    pts.forEach((p, i) => { if (!i) return; const w = reduced ? 0.4 : (Math.sin(i * 0.35 - t / 160) + 1) / 2; g.strokeStyle = w > 0.86 ? '#a9d4ff' : w > 0.5 ? '#4f86ea' : '#2f5cc4'; g.beginPath(); g.moveTo(pts[i - 1][0] * z / 100, pts[i - 1][1] * z / 100); g.lineTo(p[0] * z / 100, p[1] * z / 100); g.stroke(); });
  }
  /** A small picture of a rune, for a list. */
  function glyph(id) {
    const c = h('canvas', { class: 'glyph', width: 40, height: 40, 'aria-hidden': 'true' }), g = c.getContext('2d');
    g.fillStyle = '#f2e3c0'; g.fillRect(0, 0, 40, 40); inkOn(g, RUNE.line(id), 40, 0); return c;
  }
  /** Draw one. Gives back how it went, or null if you put the pen down. `lesson` is with somebody to help you, and nothing hangs on it.
   *  `half` is { name, text, leave }, for part of a rune that somebody else is drawing with you. */
  function drawRune(id, lesson, half) {
    const Z = 150, want = RUNE.line(id), ways = RUNE.keys(id), stops = RUNE.stops(id), touch = matchMedia('(pointer: coarse)').matches;
    return openPanel('rune', (el, done, onClose) => {
      const cv = h('canvas', { class: 'runepad', width: Z, height: Z, tabindex: 0, 'data-first': '1', role: 'img', 'aria-label': `${half ? RUNE.RUNES[id].name : `The ${RUNE.RUNES[id].name.toLowerCase()} rune`}, to be drawn over` }), g = cv.getContext('2d');
      const tip = h('p', { class: 'tip', 'aria-live': 'polite' }), acts = h('div', { class: 'acts' });
      let ink = [], down = false, made = null, step = 0, blots = [], last = 0, gap = 9e9, heard = 0, over = false;
      const end = (v) => { over = true; pen = null; done(v); };
      const nib = () => (step ? stops[step] : ink.length ? null : 0);
      const say = (text) => { if (tip.textContent !== text) tip.textContent = text; };
      const next = () => WAYS.filter((_, d) => RUNE.fits(ways[step], d)).join(' or ');
      const plain = () => {
        acts.replaceChildren(h('button', { type: 'button', text: 'Start again', disabled: !(ink.length || step), onclick: clear }), // always there, so that nothing moves about under your hand
          h('button', { type: 'button', class: 'quiet', text: lesson ? 'Let Penny guide your hand' : half ? `Roll without drawing (DC ${GREATER.dc(0)})` : 'Roll without drawing', onclick: () => end({ bonus: 0, word: '', flick: false, led: true }) }),
          h('button', { type: 'button', class: 'quiet', text: half ? half.leave : 'Not now', onclick: () => end(null) }));
      };
      const clear = () => { ink = []; made = null; step = 0; blots = []; gap = 9e9; say(touch ? 'Start at the red dot, and follow the line without lifting your finger. Finish fast. That\'s the flick.' : 'Start at the red dot. Drag along the line, or press the arrow keys the way that it goes. Finish fast. That\'s the flick.'); plain(); cv.focus({ preventScroll: true }); };
      const finish = (v) => {
        made = v; SND.fx(v.bonus > 1 ? 'shimmer' : 'ink');
        say(`${v.word} ${lesson ? '' : half ? `That makes it DC ${GREATER.dc(v.bonus)}.` : v.bonus ? `It adds ${v.bonus} to your roll.` : 'It adds nothing to your roll.'}`.trim());
        acts.replaceChildren(h('button', { type: 'button', text: lesson ? 'Show Penny' : 'Use this one', onclick: () => end(v) }), h('button', { type: 'button', class: 'quiet', text: 'Draw it again', onclick: clear }), h('button', { type: 'button', class: 'quiet', text: half ? half.leave : 'Not now', onclick: () => end(null) }));
        acts.firstChild.focus({ preventScroll: true });
      };
      const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100, performance.now()]; };
      const near = (a, b, n) => Math.hypot(a[0] - b[0], a[1] - b[1]) < n;
      cv.addEventListener('pointerdown', (e) => {
        if (made) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cv.focus({ preventScroll: true });
        const p = at(e); step = 0; blots = [];
        if (!ink.length || !near(p, ink[ink.length - 1], 18)) { if (!near(p, want[0], 18)) { ink = []; plain(); return say('Start at the red dot.'); } ink = []; }
        down = true; heard = 0; ink.push(p); SND.fx('ink');
      });
      cv.addEventListener('pointermove', (e) => {
        if (!down) return; const p = at(e); if (near(p, ink[ink.length - 1], 0.8)) return;
        ink.push(p); const n = RUNE.length(ink); if (n - heard > 60) { heard = n; SND.fx('ink'); }
      });
      const lift = () => {
        if (!down) return; down = false;
        if (RUNE.whole(id, ink) || RUNE.length(ink) > RUNE.length(want) * 1.5) return finish(RUNE.judge(id, ink));
        plain(); say('You\'ve lifted the pen. Carry on from where you stopped, or start again.');
      };
      cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
      // With the arrow keys, the line keeps to its shape, and going the wrong way makes a blot.
      pen = (dir, repeat) => {
        if (made || document.activeElement !== cv) return false;
        if (repeat || down) return true;
        if (!step) ink = [];
        const t = performance.now();
        if (!RUNE.fits(ways[step], dir)) { blots.push(want[stops[step]]); SND.fx('blot'); say(`That made a blot. The line goes ${next()} from here.`); return true; }
        gap = t - last; last = t; step += 1; if (step === 1) plain(); SND.fx(step % 2 ? 'ink' : 'pencil');
        if (step === ways.length) finish(RUNE.judgeKeys(id, blots.length, gap < 260)); else say(`Next, the line goes ${next()}.`);
        return true;
      };
      const paint = (t) => {
        if (over || panel.hidden) { pen = null; return; }
        g.fillStyle = '#f2e3c0'; g.fillRect(0, 0, Z, Z); g.fillStyle = '#e6d2a4'; for (let k = 15; k < Z; k += 15) { g.fillRect(k, 0, 1, Z); g.fillRect(0, k, Z, 1); }
        g.fillStyle = '#a98f62'; want.forEach(([x, y], i) => { if (i % 2 === 0) g.fillRect(Math.round(x * Z / 100) - 1, Math.round(y * Z / 100) - 1, 2, 2); });
        const [e, f] = [want[want.length - 1], want[want.length - 5]].map(([x, y]) => [x * Z / 100, y * Z / 100]), a = Math.atan2(e[1] - f[1], e[0] - f[0]); // which way it finishes
        g.beginPath(); g.moveTo(e[0] + Math.cos(a) * 5, e[1] + Math.sin(a) * 5); for (const k of [2.4, -2.4]) g.lineTo(e[0] + Math.cos(a + k) * 6, e[1] + Math.sin(a + k) * 6); g.fill();
        inkOn(g, step ? want.slice(0, stops[step] + 1) : ink, Z, t);
        g.fillStyle = '#23305c'; for (const [x, y] of blots) { g.beginPath(); g.arc(x * Z / 100, y * Z / 100 + 3, 4, 0, 7); g.fill(); }
        const n = made ? null : nib(), q = n === null ? null : want[n]; if (q) { g.fillStyle = '#d8434a'; g.beginPath(); g.arc(q[0] * Z / 100, q[1] * Z / 100, reduced ? 4 : 4 + Math.sin(t / 220), 0, 7); g.fill(); }
        requestAnimationFrame(paint);
      };
      el.append(h('h2', { text: half ? half.name : `The ${RUNE.RUNES[id].name.toLowerCase()} rune` }), half ? h('p', { class: 'small', text: half.text }) : '', cv, tip, acts);
      onClose(() => end(null)); clear(); requestAnimationFrame(paint);
    });
  }
  /** Draw it, and then roll for it. Null if you thought better of it. */
  async function castRune(spec) {
    const r = await drawRune(spec.id, spec.lesson); if (!r) return null;
    if (spec.lesson) return { ...r, pass: true };
    return { ...r, ...await check({ stat: 'int', dc: spec.dc, label: spec.label, planned: true, bonus: r.bonus, once: spec.once, hurt: spec.hurt }) };
  }
  // ---------------------------------------------------------------- magic
  // magic.js knows how hard a spell is. What it looks like, and what it does, is `magic` in world.js.
  let glowing = 0, target = null;
  const canCast = (id) => !!S.flags.way && !!S.flags[`spell:${id}`], spellIds = () => Object.keys(W.magic.spells).filter(canCast);
  const nightMoon = () => (CHART.isNight(S.clock) ? moonNow() : null), slotsLeft = () => MAGIC.SLOTS - (S.flags.slots || 0);
  /** Who or what is in front of you. */
  function inFront() {
    const fx = P.x + DIRS[P.dir][0], fy = P.y + DIRS[P.dir][1], c = cell(cur, fx, fy);
    let n = npcAt(cur, fx, fy); if (!n && c && c.counter) n = npcAt(cur, fx + DIRS[P.dir][0], fy + DIRS[P.dir][1]);
    if (n) return { kind: 'person', npc: n.def, id: n.def.id, name: called(n.def) };
    if (c && !gone(c) && (c.use || c.o)) return { kind: 'thing', id: c.use, name: 'whatever is in front of you' };
    return { kind: 'air', name: 'yourself' };
  }
  /** Why it is as hard as it is, in words. */
  function whyDC(id) {
    const f = MAGIC.fit(id, S.flags.way), m = MAGIC.moonFor(id, nightMoon()), out = [];
    out.push(f > 0 ? 'It comes easily to you.' : f < 0 ? 'It doesn\'t come easily to you.' : 'It suits you well enough.');
    if (m) out.push(m > 0 ? 'Tonight\'s moon is helping.' : 'Tonight\'s moon is against it.');
    return out.join(' ');
  }
  /** Cast one of the small spells at what is in front of you. Gives back what there is to say. */
  async function castSpell(id) {
    const sp = W.magic.spells[id], way = S.flags.way, words = W.magic.ways[way], t = target = inFront(), left = slotsLeft(), stat = MAGIC.WAYS[way].stat;
    const how = await openPanel('check cast', (el, done, onClose) => {
      onClose(() => done(null)); let hard = false;
      const row = (k, name, small) => h('button', { type: 'button', disabled: k && !left, onclick: () => done({ clause: k, hard }) }, name, h('small', { text: small }));
      const dcOf = (plus) => `DC ${MAGIC.dc(id, way, nightMoon(), plus)}`;
      const let2 = way === 'innate' ? h('button', { type: 'button', class: 'quiet', 'aria-pressed': 'false', onclick: (e) => { hard = !hard; e.currentTarget.setAttribute('aria-pressed', String(hard)); e.currentTarget.textContent = hard ? 'Letting all of it out' : 'Let all of it out'; tip.textContent = hard ? 'It adds 3 to the roll. If it goes wrong, it\'ll go wrong at you.' : ''; } }, 'Let all of it out') : null, tip = h('p', { class: 'small', 'aria-live': 'polite' });
      el.append(h('h2', { text: `Cast ${sp.name}` }), h('p', { class: 'kicker', text: `At ${t.name}. ${whyDC(id)}` }), h('p', { text: sp.text }),
        h('div', { class: 'acts lenses' }, row(null, 'Cast it', `${STAT[stat]}, ${dcOf(false)}. It costs nothing.`), ...Object.entries(W.magic.clauses).map(([k, c]) => row(k, c.name, `${c.text} ${dcOf(true)}, and one slot.`)), let2, h('button', { type: 'button', class: 'quiet', text: 'Not now', onclick: () => done(null) })), tip,
        h('p', { class: 'small', text: left ? `A clause makes a spell stronger. You have ${left} ${left === 1 ? 'slot' : 'slots'} left. They come back when you sleep in a bed.` : 'You have no slots left, so you can\'t add a clause. They come back when you sleep in a bed.' }));
    });
    if (!how) return [];
    let bonus = 0, why = '';
    if (way === 'derived' && sp.rune && S.flags[`rune:${sp.rune}`]) { const r = await drawRune(sp.rune); if (!r) return []; bonus = r.bonus; }
    if (way === 'innate' && how.hard) { bonus = 3; why = 'Letting all of it out'; }
    if (way === 'gifted' && S.flags.prayed !== Math.floor(S.clock / 24)) { S.flags.prayed = Math.floor(S.clock / 24); bonus = 2; why = 'She likes to hear from you once a day. That'; }
    if (how.clause) S.flags.slots = (S.flags.slots || 0) + 1;
    const r = await check({ stat, dc: MAGIC.dc(id, way, nightMoon(), !!how.clause), label: `Cast ${sp.name}`, planned: true, bonus, why, once: `spell:${id}` });
    if (!r.pass) { if (how.hard) { S.health = Math.min(2, Math.max(S.health, 1)); refreshHud(); } return [{ who: '', say: how.hard ? 'All of it goes off at once, and most of it goes off at you. You\'re singed.' : words.miss, fx: 'puff' }]; }
    S.flags.castPlus = !!how.clause;
    const own = t.id && W.magic.at[t.id] && W.magic.at[t.id][id], about = { name: t.name, plus: !!how.clause };
    const party = t.npc && t.npc.party, went = party ? [{ who: '', say: `Your spell gets as far as ${t.name}, and goes politely round. You have a feeling that it was noticed.` }] : (own || sp[t.kind])(S, api, about);
    return [{ who: '', say: words.how[id], fx: way === 'innate' ? 'crackle' : 'shimmer' }, ...went, ...(how.clause && !party ? [{ who: '', say: sp.clause[how.clause] }] : []), { do: () => { S.flags.castPlus = false; target = null; } }];
  }

  /** The lens rig: a rune on a slide, up to three lenses, and what they do to it on the wall. True once it stands the right way up. */
  function lensRig() {
    const from = LENS.begin((S.seed || 0) + (S.flags.lensTry || 0)), rune = 'light', known = S.heard, base = LENS.see([1, 0, 0, 1], []);
    return openPanel('rune lens', (el, done, onClose) => {
      let inn = [];
      const small = (l) => l.name.replace(/^T/, 't');
      const cv = h('canvas', { class: 'runepad', width: 150, height: 150, role: 'img', 'aria-label': 'The wall that the rig is pointed at' }), g = cv.getContext('2d');
      const goal = h('canvas', { class: 'lensgoal', width: 48, height: 48, role: 'img', 'aria-label': 'The slide: this is how the rune should look' }), gg = goal.getContext('2d');
      const tip = h('p', { class: 'tip', 'aria-live': 'polite' }), slots = h('p', { class: 'kicker' }), acts = h('div', { class: 'acts lenses' });
      const lines = (c, z, m, dx, col) => { const pts = RUNE.line(rune).map((p) => LENS.put(m, p)); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(2, z / 22); c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo']((p[0] * z) / 100 + dx, (p[1] * z) / 100)); c.stroke(); const [x, y] = pts[0]; c.beginPath(); c.arc((x * z) / 100 + dx, (y * z) / 100, z / 16, 0, 7); c.fill(); };
      const paint = (see) => {
        g.fillStyle = '#2b1f3a'; g.fillRect(0, 0, 150, 150); g.fillStyle = see.right ? '#fff3c4' : '#d9c79a'; g.beginPath(); g.arc(75, 75, 72, 0, 7); g.fill();
        if (see.dark) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(75, 75, 62, 34, 0, 0, 7); g.fill(); g.fillStyle = '#5f8a6a'; g.beginPath(); g.arc(75, 75, 28, 0, 7); g.fill(); g.fillStyle = '#1c1028'; g.beginPath(); g.arc(75, 75, 13, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(80, 64, 6, 6); return; }
        g.save(); g.beginPath(); g.arc(75, 75, 72, 0, 7); g.clip();
        if (see.two) lines(g, 150, see.m, 20, 'rgba(90,63,122,.45)');
        lines(g, 150, see.m, see.two ? -8 : 0, see.right ? '#b8541e' : '#4a2f6a'); g.restore();
      };
      const draw = (text) => {
        const see = LENS.see(from, inn); paint(see);
        slots.textContent = inn.length ? `In the slots: ${inn.map((id) => small(LENS.by(id))).join(', then ')}` : 'All three slots are empty.';
        tip.textContent = see.dark && text ? text : `${text ? text + ' ' : ''}${see.words}`;
        if (see.right) { SND.fx('shimmer'); acts.replaceChildren(h('button', { type: 'button', text: 'Look at the wall', onclick: () => done(true) })); acts.firstChild.focus({ preventScroll: true }); return; }
        acts.replaceChildren(...LENS.LENSES.map((l) => h('button', { type: 'button', class: inn.includes(l.id) ? 'in' : '', 'aria-pressed': String(inn.includes(l.id)), 'data-lens': l.id, disabled: !inn.includes(l.id) && inn.length >= LENS.SLOTS, onclick: () => turn(l) }, l.name, h('small', { text: known[`lens:${l.id}`] ? l.does : 'You haven\'t tried it.' }))),
          h('button', { type: 'button', class: 'quiet', text: 'Stop', onclick: () => done(false) }));
      };
      const turn = (l) => { const out = inn.includes(l.id); inn = out ? inn.filter((x) => x !== l.id) : [...inn, l.id]; known[`lens:${l.id}`] = 1; SND.fx(out ? 'paper' : 'pick'); draw(out ? `You take out ${small(l)}.` : l.does); const b = acts.querySelector(`[data-lens="${l.id}"]`); if (b) b.focus({ preventScroll: true }); };
      gg.fillStyle = '#f2e3c0'; gg.fillRect(0, 0, 48, 48); lines(gg, 48, base.m, 0, '#4a2f6a');
      onClose(() => done(false));
      el.append(h('h2', { text: 'The lens rig' }), h('div', { class: 'lensview' }, cv, h('div', {}, goal, h('p', { class: 'small', text: 'This is the slide. Make the wall look like it.' }))), slots, tip, acts);
      draw('');
    });
  }
  /** What anybody can be asked besides what is in their own talk: `asides` in world.js, and mending, once you can. */
  function withMending(menu, npc) {
    const at = npc ? menu.findIndex((o) => o.then && o.then[0] && o.then[0].ask) : -1; if (at < 0) return menu;
    if (W.asides[npc.id]) menu = [...menu.slice(0, at + 1), ...W.asides[npc.id], ...menu.slice(at + 1)];
    const m = W.mends.people[npc.id]; if (!m || !knows('mend') || S.flags[`mend:${npc.id}`]) return menu;
    return [...menu.slice(0, -1), { label: m.label, if: () => !S.flags[`mend:${npc.id}`], then: [{ rune: { id: 'mend', dc: 5, label: m.roll, once: `mend:${npc.id}` },
      pass: [{ do: () => { S.flags[`mend:${npc.id}`] = true; if (m.pay) api.earn(m.pay); } }, ...m.done], fail: [{ who: '', say: 'The ink runs, and the break stays where it is. You can wipe it off and try again.' }], away: [] }] }, menu[menu.length - 1]];
  }

  async function run(steps, npc) {
    for (const st of steps || []) {
      if (typeof st === 'function') { const more = await st(S, api); if (Array.isArray(more)) await run(more, npc); continue; }
      if (st.if) { await run(st.if(S, api) ? st.then : st.else, npc); continue; }
      if (st.fx) SND.fx(st.fx);
      if (st.do) { const more = await st.do(S, api); if (Array.isArray(more)) await run(more, npc); continue; }
      if (st.say !== undefined) {
        const who = st.who !== undefined ? st.who : npc ? npc.name : '';
        const sense = npc && npc.faction && st.who === undefined && can('ancient') ? `you sense: ${TIERS[S.align[npc.faction]]}` : '';
        pencil(st.mark); learn(st.learn);
        await say(who && npc && who === npc.name ? called(npc) : who, typeof st.say === 'function' ? st.say(S) : st.say, st.quote || sense, voiceOf(st, who, npc), faceOf(st, npc));
        continue;
      }
      if (st.menu) {
        if (npc) await run(W.beforeYouAnswer(S, npc.id), npc);
        for (;;) {
          const pick = await choose(withMending(st.menu, npc).filter((o) => !o.if || o.if(S, api)));
          await run(pick.then, npc);
          if (pick.leave) break;
          dlgText.textContent = '…'; narrated(false);
        }
        continue;
      }
      if (st.rune) { dlg.hidden = true; const r = await castRune(st.rune), more = !r ? st.away : r.pass ? st.pass : st.fail; await run(typeof more === 'function' ? more(r) : more, npc); continue; }
      if (st.lens) { dlg.hidden = true; const won = await lensRig(); await run(st.lens(S, api, won), npc); continue; }
      if (st.name) { dlg.hidden = true; await run(st.then(S, await nameIt(st.name)), npc); continue; }
      if (st.check) { dlg.hidden = true; const r = await check(st.check); await run(r.pass ? st.pass : st.fail, npc); continue; }
      if (st.look) { dlg.hidden = true; await run((await look(st.look)).map((text) => ({ who: '', say: text, src: st.look.src })), npc); continue; }
      if (st.battle) { dlg.hidden = true; const r = await fight(st.battle); await run(r === 'win' ? st.win : st.lose, npc); continue; }
      if (st.sum) { dlg.hidden = true; const r = await wearDown(st.sum); await run(r === 'win' ? st.win : st.lose, npc); continue; }
      if (st.drink) { dlg.hidden = true; const r = await drinkOff(st.drink); await run(r === 'win' ? st.win : st.lose, npc); continue; }
      if (st.bag) { dlg.hidden = true; const r = await beanBag(); await run(st.bag(S, api, r), npc); continue; }
      if (st.table) { dlg.hidden = true; const r = await feastTable(); await run(st.table(S, api, r), npc); continue; }
      if (st.haul) { dlg.hidden = true; const r = await haul(); await run(st.haul(S, api, r), npc); continue; }
      if (st.help) { dlg.hidden = true; const r = await bout(st.help); await run(W.helped(st.help)(S, api, r), npc); continue; }
      if (st.greater) { dlg.hidden = true; const r = await greater(); await run(st.greater(S, api, r), npc); continue; }
      if (st.bout) { dlg.hidden = true; const r = await bout(); await run(st.bout(S, api, r), npc); continue; }
      if (st.ask) { dlg.hidden = true; await askAbout(npc); dlg.hidden = false; continue; }
      if (st.survey) { await survey(st.survey); continue; }
      if (st.shop) { dlg.hidden = true; await shop(st.shop); continue; }
      if (st.open === 'board') { dlg.hidden = true; await board(); continue; }
      if (st.open && st.open.startsWith('codex')) { dlg.hidden = true; await menu('codex'); continue; }
    }
  }

  // ---------------------------------------------------------------- battle
  const heroNow = () => ({ dice: S.dice, health: S.health, tokens: S.tokens, grace: can('grace'), trickster: can('trickster') || has('moustache'), armed: has('stick'), lantern: has('lantern'), giggle: S.giggle && can('sweetblood'), ward: knows('ward'), warded: S.flags.wardOn > S.clock, calling: S.calling || '', spells: spellIds(), cast: S.flags.way ? MAGIC.WAYS[S.flags.way].stat : '', spark: canCast('spark') ? { ...MAGIC.WAYS[S.flags.way], tier: MAGIC.tier('spark', S.flags.way, nightMoon()) } : null, pal: has('squirrel') ? S.flags.squirrel : '' });
  function setDie(box, n) { box.n = n; box.face.dataset.d = n; box.face.lastChild.textContent = 'd' + n; box.face.firstChild.textContent = '?'; box.face.classList.remove('boom'); box.note.textContent = ''; }

  /** What's happened so far, from the top down. The newest line is at the bottom, and always in sight. */
  function feed() {
    const all = h('div'), el = h('div', { class: 'log', 'aria-live': 'polite' }, all), fade = () => el.classList.toggle('more', all.offsetHeight > el.clientHeight + 1);
    if (window.ResizeObserver) new ResizeObserver(fade).observe(el); // it gives way to whatever is under it, and the CSS holds on to the last line
    return { el, say(text) { all.append(h('p', {}, signed(text))); while (all.children.length > 12) all.firstChild.remove(); fade(); } };
  }
  // ---------------------------------------------------------- what a fight looks like
  // action.js knows what every move looks like. This part puts the words over it, and walks the two of them about.
  /** Move something in the page, if the player doesn't mind things moving. */
  const move = (el, frames, ms = 220, delay = 0) => { if (el && !reduced && el.animate) el.animate(frames, { duration: ms, delay, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: 'backwards' }); };
  const slideIn = (el) => move(el, [{ transform: 'translateX(-14px)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], 260);
  /** Something flies to where `to` is, from where `from` is (or was: it can be a rectangle). */
  const flight = (from, to) => {
    if (reduced || !from || !to) return; const a = from.getBoundingClientRect ? from.getBoundingClientRect() : from, b = to.getBoundingClientRect(), k = b.width / (parseFloat(getComputedStyle(to).width) || b.width); if (!b.width) return;
    const x = (a.left + a.width / 2 - b.left - b.width / 2) / k, y = (a.top + a.height / 2 - b.top - b.height / 2) / k, q = a.width / b.width;
    move(to, [{ transform: `translate(${x}px, ${y}px) scale(${q})`, zIndex: 9 }, { transform: `translate(${x * 0.45}px, ${y * 0.45 - 16}px) scale(1.25) rotate(160deg)`, zIndex: 9, offset: 0.55 }, { transform: 'rotate(360deg)', zIndex: 9 }], 300);
  };
  const jolt = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  /** The sign for something that only works once: a match, and then what's left of it. */
  const once = (used) => h('span', { class: 'match', title: used ? 'You\'ve tried this.' : 'You can only try this once.' }, icon(used ? 'matchout' : 'match'));
  const CUES = { whoosh: 'whoosh', throw: 'puff', puzzle: 'bubble', jeer: 'em-laugh', shout: 'em-point', breath: 'gust', spark: 'crackle', step: 'step-soft', bump: 'bump', knock: 'knock' };
  const add = (o, more) => Object.defineProperties(o, Object.getOwnPropertyDescriptors(more)); // Object.assign would only take what the live ones say now
  function theatre(def, arm, cry) {
    const box = $('#pops'), badges = {}, A = window.QT_ACTION.stage(def, { arm, cue: (k, late = 0) => { const go = () => (k === 'cry' ? cry('turn') : SND.fx(CUES[k] || k)); if (late && !reduced) setTimeout(go, late * 1000); else go(); } });
    box.replaceChildren();
    let where = null, pace = 460, last = performance.now(), walls = []; const latest = {}, across = () => Math.min(VW * SC, stage.clientWidth);
    /** What's in the corner of the picture already: a box with everything in it, or on a small screen just the few things themselves. */
    const corner = () => { const hud = $('#hud'), me = $('.me', hud) || hud, top = stage.getBoundingClientRect(), solid = (e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'; return (solid(hud) ? [hud] : solid(me) ? [me] : [...me.children]).map((e) => e.getBoundingClientRect()).filter((q) => q.width).map((q) => ({ left: q.left - top.left, right: q.right - top.left, bottom: q.bottom - top.top })); };
    const f = { def, act: A, ease() {
      const now = performance.now(), dt = Math.min(60, now - last), [pz, ez, near] = where(); last = now;
      const go = (k, to, ms) => { const far = to - f[k], step = dt / ms; f[k] = reduced || Math.abs(far) <= step ? to : f[k] + Math.sign(far) * step; return Math.sign(to - f[k]); };
      A.going = go('pz', pz, 420); A.coming = go('ez', ez, pace); go('by', +near, 400);
    }, after() { // the badges stay by their heads
      place();
      const p = A.at; if (!p) return; const wide = across();
      for (const who of Object.keys(badges)) { const b = badges[who], w = b.offsetWidth, hh = b.offsetHeight, q = p[who]; let x = who === 'foe' ? (q.front + 4) * SC - w : q.x * SC - w / 2, y = who === 'foe' ? q.top * SC - hh * 0.3 : q.top * SC - hh - 8; if (who === 'foe' && p.way > 0 && x < (p.hero.now + 14) * SC) x = Math.max(q.head + 14, p.hero.now + 16) * SC; // not in front of your face
        x = Math.max(6, Math.min(wide - w - 6, x)); for (const o of walls) if (x + w > o.left - 4 && x < o.right + 4 && y < o.bottom + 4) y = o.bottom + 4; b.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(4, y))}px)`; }
    } };
    /** Keep everything that's been pinned to one of them where it belongs: over a head or under some feet, and not on top of each other. */
    const pins = [], place = () => {
      const p = A.at; if (!p || !pins.length) return; const wide = across(), at0 = stage.getBoundingClientRect(), solid = (me2.solid ? me2.solid() : []).map((e) => e.getBoundingClientRect()).filter((q) => q.width).map((q) => ({ l: q.left - at0.left - 6, r: q.right - at0.left + 6, b: q.bottom - at0.top + 4 })); // `solid` is what mustn't be covered up
      for (const where of ['over', 'under']) {
        const one = (k) => (typeof k === 'number' ? p.men && p.men[k] : p[k]), all = pins.filter((q) => q.where === where && !q.el.hidden && q.el.childElementCount && one(q.who)).map((q) => { const o = one(q.who), w = q.el.offsetWidth, hh = q.el.offsetHeight, x = where === 'over' && q.who === 'foe' ? p.foe.head : o.x; return { q, w, x: x * SC - w / 2, hh, y: where === 'under' ? (p.men ? p.ground + 9 : o.y + (q.who === 'foe' ? 1 : 3)) * SC : (o.top - 3) * SC - hh }; }).sort((a, b) => a.x + a.w / 2 - b.x - b.w / 2);
        const into = (k) => { k.x = Math.max(8, Math.min(wide - k.w - 8, k.x)); }; all.forEach(into);
        if (all.length > 2) { // several of you, so they go in a row, or in two if they won't fit
          const tight = where === 'over' && all.reduce((t, k) => t + k.w + 6, 6) > wide, rows = tight ? [0, 1].map((r) => all.filter((k, i) => (all.length - 1 - i) % 2 === r)) : [all];
          for (const [r, row] of rows.entries()) {
            for (let i = 1; i < row.length; i++) row[i].x = Math.max(row[i].x, row[i - 1].x + row[i - 1].w + 6);
            for (let i = row.length - 1, end = wide - 6; i >= 0; i--) { row[i].x = Math.min(row[i].x, end - row[i].w); end = row[i].x - 6; }
            if (r) { const top = Math.min(...rows[0].map((k) => k.y)); for (const k of row) k.y = top - k.hh - 6; }
          }
        } else if (all.length > 1) { const [a, b] = all, lap = a.x + a.w + 10 - b.x; if (lap > 0) { a.x -= lap / 2; b.x += lap / 2; into(a); b.x = Math.max(b.x, a.x + a.w + 10); into(b); a.x = Math.min(a.x, b.x - a.w - 10); } }
        for (const { q, w, hh, x, y } of all) { const clear = (l) => { let up = Math.max(4, y); if (where === 'over') for (const o of solid) if (l < o.r && l + w > o.l && up < o.b) up = o.b; return up; }; let by = x, up = clear(x); if (up > y + 6 && where === 'over' && q.who === 'foe') { by = Math.max(x, Math.min(wide - w - 8, (p.foe.head + 9) * SC)); up = clear(by); } q.el.style.visibility = 'visible'; q.el.style.transform = `translate(${Math.round(by)}px, ${Math.round(up)}px)`; }
      }
    }, me2 = {
      f, A, place, solid: null, pin(el, who, where) { pins.push({ el, who, where }); }, follow(fn) { where = fn; [f.pz, f.ez] = fn(); },
      /** It's going to charge. It stands off until action.js says go, and then it covers the ground in `ms`. */
      hold(go) { if (reduced) return go(); A.release = (ms) => { go(); A.release = null; pace = ms / Math.max(1, Math.abs(where()[1] - f.ez)); setTimeout(() => { pace = 460; }, ms + 60); return ms; }; },
      /** Wait for them both to get where they're going. */
      async arrive() { if (reduced) return; for (let i = 0; i < 40; i++) { const [pz, ez] = where(); if (Math.abs(f.pz - pz) < 0.02 && Math.abs(f.ez - ez) < 0.02) return; await wait(40); } },
      /** What one of them is going to throw, by their head. Nothing takes it away. */
      badge(who, ...bits) { if (badges[who]) { badges[who].remove(); delete badges[who]; } if (!bits.length) return; const el = h('div', { class: `badge ${who}`, 'aria-hidden': 'true' }, h('span', {}, ...bits)); box.append(el); badges[who] = el; walls = corner(); },
      /** A word or a number that jumps up over somebody. */
      pop(who, text, cls = '', late = 0) {
        const go = () => { const p = A.at && (typeof who === 'number' ? A.at.men && A.at.men[who] : A.at[who]), now = performance.now(), n = latest[who] && now - latest[who].t < 700 ? latest[who].n + 1 : 0; latest[who] = { t: now, n }; const el = h('div', { class: `pop ${cls}`, 'aria-hidden': 'true' }, h('span', { text })); box.append(el);
          // `room` is because it's a quarter bigger than itself for a moment
          const w = el.offsetWidth, x = p ? (who === 'foe' ? p.foe && p.head || p.x : p.x) * SC : across() / 2, y = (p ? p.top : 40) * SC, room = w * 0.14 + 4; el.style.left = `${Math.round(Math.max(room, Math.min(across() - w - room, x - w / 2)))}px`; el.style.top = `${Math.round(Math.max(el.offsetHeight * 0.6, y - n * el.offsetHeight * 0.8))}px`; setTimeout(() => el.remove(), 1500); };
        if (late && !reduced) setTimeout(go, late); else go();
      },
      end() { box.replaceChildren(); },
    };
    return me2;
  }

  /** The ordinary fights, acted out. `rules` is the fight itself, which has always got to the end of a turn before anybody has seen it, so `catchUp` is for when they have. */
  function onStage(def, rules, shown = () => rules.clicks) {
    const on = theatre(def, has('stick') ? 'stick' : '', () => {}), X = W.handful.pops, seen = { shown: 0, dazed: 0 };
    add(on.f, { end: rules.end, clicks: 0, near: rules.near, by: +rules.near(), get shown() { return seen.shown; }, get dazed() { return seen.dazed; }, get lit() { return rules.lit; } }); on.follow(() => [rules.pz, rules.ez, rules.near()]);
    on.catchUp = () => { seen.shown = shown(); seen.dazed = rules.dazed; on.A.edge = rules.edge; };
    /** For `play`: `id` is what you're doing, and nothing is what it's doing. */
    on.act = (id) => { let first = true; return async (e, land) => {
      const { A, pop } = on, r = e.roll;
      if (e.hurt !== undefined) { await on.arrive(); await A.strike('peck', { n: e.hurt, land() { pop('hero', e.hurt ? X.hurt.replace('{n}', e.hurt) : X.block, e.hurt ? `bad n${e.hurt}` : 'safe'); land(); } }); return true; }
      if (!id || !first) return false; first = false;
      const t = def.tricks.find((k) => `trick:${k.stat}` === id), ok = !!e.hit, n = t ? (ok && t.effect.clicks) || 0 : r && r.b ? e.hit || 0 : 0, how = t ? t.show || 'idea' : { hit: 'swing', throw: 'lob', spark: 'spark', pal: 'idea' }[id];
      if (id === 'guard' || (id === 'ward' && ok)) A.heroSafe();
      if (!how) return false;
      await A[how]({ n: ok ? n : -1, ok, big: n >= 3, stat: t ? t.stat : 'cha', what: def.throw.what, eaten: def.throw.eaten, land() {
        if (n) pop('foe', `-${n}`, `n${Math.min(9, n)}`); else if (r && r.b) pop('foe', r.a.total === r.b.total ? X.tie : X.miss, 'miss'); else if (!ok) pop(t ? 'hero' : 'foe', t ? X.fail : X.miss, 'miss');
        if (ok && t) { const g = t.effect; if (g.dazed) pop('foe', X.off, 'good'); if (g.shield || g.edge || g.footing) pop('hero', X.edge, 'good', g.dazed ? 350 : 0); }
        if (r && r.a.total < (r.b ? r.b.total : r.dc)) A.token(); land();
      } }); return true;
    }; };
    return on;
  }
  /** The parts a fight and a Roll Till You Sum share: dice, log, and playing events out. The dice and the buttons take turns in the same place, `foot`, so that the panel never has to grow. */
  function fightTable(f, draw) {
    const lines = feed(), logEl = lines.el;
    const boxes = { a: dieEl('', 4), b: dieEl('', 4) }, vs = h('div', { class: 'vs', text: 'against' });
    const tray = h('div', { class: 'tray', hidden: true }, boxes.a.el, vs, boxes.b.el);
    const acts = h('div', { class: 'acts' }), foot = h('div', { class: 'foot' }, tray, acts);
    let said = '';
    /** Give whoever is playing time for the last line, and then go on. A tap, or Space, is quicker. Fights go at a quicker pace than walks, and the line stays in the log. */
    const read = (pace = 0.42) => {
      if (!said) return null;
      acts.replaceChildren();
      return reading(said, panel, pace).then(() => { said = ''; });
    };
    const log = (t) => { said = t; lines.say(t); };
    /** `show` acts out what happened: it's given each event, and `land`, which is what comes of it. It gives back true if it has called that. */
    const play = async (events, show) => {
      for (const [i, e] of events.entries()) {
        if (i) await read(); // on a phone each line takes the place of the last
        if (e.roll) {
          const r = e.roll;
          tray.hidden = false;
          acts.replaceChildren(); boxes.a.el.firstChild.replaceChildren(...signed(r.la)); setDie(boxes.a, r.na);
          boxes.b.el.hidden = !r.b; vs.textContent = r.b ? 'against' : r.dc ? `DC ${r.dc}` : '';
          if (r.b) { boxes.b.el.firstChild.replaceChildren(...signed(r.lb)); setDie(boxes.b, r.nb); }
          await Promise.all([spin(boxes.a, r.a), r.b ? spin(boxes.b, r.b) : null]);
        }
        const land = () => {
          log(e.say);
          if (e.hit) SND.fx('hit');
          if (e.hurt) SND.fx('hurt');
          S.health = f.hero.health; S.tokens = f.hero.tokens;
          draw();
        };
        if (!show || !await show(e, land)) land();
      }
    };
    const pick = (opts) => new Promise((res) => {
      tray.hidden = true;
      acts.replaceChildren(...opts.map((o) => h('button', { type: 'button', class: o.quiet ? 'quiet' : '', onclick: () => { acts.replaceChildren(); res(o.id); } }, o.label, o.hint ? h('small', {}, signed(o.hint)) : null)));
      refocus();
    });
    return { logEl, tray, acts, foot, boxes, log, read, play, pick, seen() { said = ''; } };
  }

  /** A fight. If another player is about, they can join in; if nobody is, or you would sooner be alone, it is only you. */
  async function fight(id) {
    if (W.sides[id] && window.QT_TRIAL && window.QT_TRIAL.friends.length) return (await bout(id, true)).over === 'win' ? 'win' : 'lose';
    if (W.sides[id] && [...peers.values()].some((p) => p.m === S.map && (!p.b || waitingFor(p, id)))) { const r = await bout(id, true); if (r.over !== 'alone' && r.over !== 'full') return r.over === 'win' ? 'win' : 'lose'; }
    return battle(id);
  }
  async function battle(id) {
    if (W.enemies[id].hand && !(window.QT_TRIAL && !window.QT_TRIAL.hand)) return handful(id); // the rest of this is the old way, for dice.html?rules=old
    const def = W.enemies[id], f = window.QT_RULES.fight(def, heroNow()), show = onStage(def, f);
    bat = { f: show.f };
    mode = 'battle'; refreshHud(); announce(); soundScene();
    const cry = (k) => { if (def.fx && def.fx[k]) SND.fx(def.fx[k]); };
    cry('start');
    const result = await openPanel('battle', async (el, done) => {
      const zones = h('div', { class: 'zones' }, def.zones.map((z, i) => h('div', { class: 'zone', 'data-z': i, text: z })));
      const foe = h('div', { class: 'foe' });
      const draw = () => {
        foe.textContent = `${def.short}: ${def.states[Math.min(def.states.length - 1, Math.ceil((f.clicks / f.end) * (def.states.length - 1)))]}`;
        for (const z of zones.children) { const i = Number(z.dataset.z); z.classList.toggle('here', i === f.pz); z.classList.toggle('foes', i === f.ez); }
        show.catchUp(); refreshHud();
      };
      const T = fightTable(f, draw);
      el.append(zones, foe, def.rule ? h('p', { class: 'small', text: def.rule }) : '', T.logEl, T.foot);
      const init = f.initiative();
      T.log(init.say); draw();
      let mine = init.first;
      while (!f.over()) {
        if (mine) {
          f.startTurn();
          for (;;) {
            let act = await T.pick(f.options());
            if (act === 'try') { el.classList.add('ideas'); act = await T.pick([...f.tricks(), { id: 'back-out', label: 'Never mind', quiet: true }]); el.classList.remove('ideas'); }
            if (act === 'back-out') continue;
            const r = f.act(act);
            await T.play(r.events, show.act(act)); draw();
            if (r.done || f.over()) break;
          }
        } else { await T.read(); cry('turn'); await T.play(f.enemyTurn(), show.act()); }
        draw();
        mine = !mine;
      }
      const out = f.over();
      if (out === 'win') show.A.leave(); else show.A.fall();
      await T.read();
      T.log(out === 'win' ? `${def.name} ${def.yield ? (def.plural ? 'have had enough' : 'has had enough') : (def.plural ? 'are finished' : 'is finished')}.` : 'You go down.');
      SND.fx(out === 'win' ? 'win' : 'lose');
      if (out === 'win') tally('fights');
      await T.pick([{ id: 'ok', label: 'Continue' }]);
      done(out);
    });
    show.end(); S.giggle = false; bat = null; mode = 'world'; refreshHud(); announce();
    return result;
  }

  // hand.js has the rules of this one, and says what it's for.
  const HAND = window.QT_HAND;
  function dieFace(n, who) { const b = h('b', { text: String(n) }); return { el: h('span', { class: `dice ${who}`, 'data-d': n, 'aria-hidden': true }, window.QT_ART.die(n, who), b), b, n }; }
  /** Some dice in a row. They lie there with their sizes showing until they're thrown, one after another, and the total goes up as they land. */
  function lotOf(list, who) {
    const faces = list.map((k) => { const q = dieFace(k.die, k.gear || k.spark ? 'gear' : k.tired ? 'tired' : who); if (k.stat || k.spark) q.el.dataset.stat = k.stat || 'spark'; return q; }), sum = h('span', { class: 'sum' }), el = h('div', { class: 'lot' }, faces.map((k) => k.el), sum);
    return { el, sum, async land(r, from, quick) {
      let total = 0; for (const q of faces) { q.b.textContent = ''; q.el.classList.add('rolling'); }
      for (const [i, k] of r.dice.entries()) {
        const { b, el: box } = faces[i];
        if (!reduced) for (let t = 0; t < (quick ? (i ? 2 : 4) : i ? 4 : 7); t++) { for (const [j, q] of faces.entries()) if (j >= i) q.b.textContent = d(q.n); if (t % 2 === 0) SND.fx('rattle', 0.7, 0.9 + (from + i) * 0.08); await wait(42); }
        b.textContent = k.total; box.classList.remove('rolling'); box.classList.add('landed'); box.classList.toggle('long', k.total > 9); total += k.total; sum.textContent = total; SND.fx('land', 1, 1 + (from + i) * 0.12);
        if (k.parts.length > 1) { box.classList.add('boom'); SND.fx('boom'); }
        await wait(r.dice.length > 1 ? (quick ? 80 : 170) : 0);
      }
    } };
  }
  /**
   * What's on the screen in any fight with a handful of dice: one line at the top, dice over people's heads, and your own dice along the bottom as six cards,
   * which drop out of the way while there's something to watch. `dice` says how yours are: { size(k), full(k), tired(k) }, and `arm` is what you're holding.
   * `lift` is the card that's helping, and `back` is how to put a card back. Whoever uses it adds `aim(stat)`, for the number on the enemy that a card is up against.
   */
  function cardTable(el, show, arm, dice) {
    const words = h('p', { class: 'told' }), gloss = h('p', { class: 'gloss' }), caption = h('div', { class: 'caption', 'aria-live': 'polite' }, words, gloss);
    const ways = h('div', { class: 'ways' }), cards = h('div', { class: 'cards hand', role: 'group', 'aria-label': 'Your dice' }), book = h('div', { class: 'cards book', role: 'group', 'aria-label': 'Your spells' }), go = h('div', { class: 'go' }), deck = h('div', { class: 'deck' }, ways, cards, book, go);
    const mine = h('div', { class: 'over mine' }), theirs = h('div', { class: 'over its' });
    const T = { words, gloss, caption, ways, cards, go, deck, mine, theirs, lift: '', back: null, out: {}, ours: null, now: '', aim() {} }; let said = '';
    /** The one line at the top. `more` is smaller, for how something works, and `sums` is only for somebody who's listening to it. */
    const tell = (words1, more1 = '', sums = '') => { const text = stops(words1), more = stops(more1); if (words.dataset.t === text + more) return; words.dataset.t = text + more; T.now = text; words.replaceChildren(sums ? h('span', { class: 'sr', text: `${sums} ` }) : '', text); gloss.replaceChildren(...signed(more)); move(caption, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], 200); };
    const log = (text, sums, more) => { said = text; tell(text, more, sums); };
    const read = async (pace = 0.3) => { if (!said) return; T.still(); await reading(said, stage, 1, Math.min(2200, timeFor(said) * pace)); said = ''; };
    // Everybody is drawn as large as there's room for. Under their feet there's what they've got left, and then room to choose between two things a card can do
    let below = 34; const under = () => { const q = getComputedStyle(deck), u = parseFloat(root.style.getPropertyValue('--ui')) || 1; return { u, foot: deck.getBoundingClientRect().height + (parseFloat(q.bottom) + parseFloat(q.getPropertyValue('--spare'))) * u + below * u }; };
    const room = (f, size, plate = 34) => { below = plate; f.low = () => (stage.clientHeight - under().foot) / SC; bat.size = (r) => { const { u, foot } = under(); return size(r, foot, u); }; fit(); for (const c of hand) move(c.el, [{ transform: 'translateY(130px) rotate(9deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, 160 + c.i * 60); if (!reduced) SND.fx('flaps', 0.7); };

    // ---- the cards: one for each of your dice. They stay where they are, and only what's on them changes
    const hand = HAND.STATS.map((k, i) => { const face = h('span', { class: 'face' }), what = h('span', { class: 'what' }), c = { k, i, face, what, n: 0, worn: null, press: null }; c.el = h('button', { type: 'button', class: `card ${k}`, 'data-k': k, onclick: () => { if (c.press) c.press(); }, onpointerenter: () => { if (!T.back && c.press) T.aim(HAND.ANSWER[k]); }, onpointerleave: () => { if (!T.back) T.aim(''); } }, h('span', { class: 'whose' }, icon(k), h('span', { class: 'name', 'data-short': STAT[k].slice(0, 3), text: STAT[k] })), face, what); c.el.style.setProperty('--i', i); c.el.style.setProperty('--y', `${[7, 2, 0, 0, 2, 7][i]}px`); return c; });
    const steel = arm && h('span', { class: 'arm', title: `Your ${arm.name}` }, dieFace(arm.die, 'gear').el); if (steel) hand.find((c) => c.k === 'pro').el.append(steel); // what you're carrying is on the card that uses it, and it's dull when it's no help
    cards.append(...hand.map((c) => c.el));
    const cardOf = (k) => hand.find((c) => c.k === k), dieOn = (k) => { const on = k === 'gear' ? steel : k === 'spark' ? null : cardOf(k).face; return on && on.querySelector('.dice'); }; // a spark comes from nowhere
    /** Deal out what's on the cards: `of` says what each of them is for. `held` leaves the dice as they are, because they're in the middle of being thrown. */
    const deal = (of, held) => { for (const c of hand) {
      const worn2 = dice.tired(c.k), n = dice.size(c.k), q = of(c.k);
      if (!held && (c.worn !== worn2 || c.n !== n)) { c.face.replaceChildren(dieFace(n, worn2 ? 'tired' : 'yours').el); if (c.worn !== null) move(c.el, [{ transform: 'rotateY(88deg) scale(1.04)' }, { transform: 'none' }], 230, c.i * 55); c.worn = worn2; c.n = n; } // turned over
      c.press = q.press || null; c.el.disabled = !q.press; if (steel && c.k === 'pro') steel.classList.toggle('off', !q.armed); c.what.textContent = q.what || ''; for (const m of c.el.querySelectorAll('.match')) m.remove(); if (q.once) c.el.append(once(q.once === 'out'));
      c.el.className = `card ${c.k} ${held ? c.as : c.as = q.as || ''}${c.worn ? ' is-tired' : ''}${q.off ? ' off' : ''}`; c.el.setAttribute('aria-label', `${STAT[c.k]}, d${n}${worn2 ? ', tired' : ''}. ${q.says || q.what || ''}`); if (q.held !== undefined) c.el.setAttribute('aria-pressed', String(q.held)); else c.el.removeAttribute('aria-pressed');
    } };
    const act = (label, small, onclick, cls = '') => h('button', { type: 'button', class: cls, onclick }, h('span', { class: 'what' }, label), small ? [' ', h('span', { class: 'odds' }, small)] : '');
    const offer = (...list) => { go.replaceChildren(...list.filter(Boolean)); const first = go.querySelector('button'); if (first) first.focus({ preventScroll: true }); };
    /** The other cards, when one of them's picked: each can add its die, unless it's tired. */
    const helps = (k, again) => (dice.tired(k) ? { off: true, says: 'Too tired to help.' } : { what: k === T.lift ? 'Put it back' : `+ d${dice.full(k)}`, as: k === T.lift ? 'added' : '', held: k === T.lift, press: () => { T.lift = T.lift === k ? '' : k; SND.fx(T.lift ? 'pick' : 'back'); again(); } });
    /** Your spells, where your cards were: { id, name, what, used, off, press }. */
    const open = (list) => {
      book.replaceChildren(...list.map((q, i) => { const c = h('button', { type: 'button', class: `card spell${q.off ? ' off' : ''}`, 'data-k': q.id, 'aria-label': `${q.name}. ${q.what}${q.used ? '. You\'ve used it' : ''}`, onclick: q.press }, h('span', { class: 'whose' }, h('span', { class: 'name', 'data-short': q.name, text: q.name })), h('span', { class: 'face' }, icon(q.id)), h('span', { class: 'what', text: q.what }), once(q.used)); c.style.setProperty('--i', i + 2.5 - (list.length - 1) / 2); c.style.setProperty('--y', '2px'); return c; }));
      el.dataset.hand = 'book'; for (const [i, c] of [...book.children].entries()) move(c, [{ transform: 'rotateY(88deg) scale(1.04)' }, { transform: 'none' }], 230, i * 45); (book.querySelector('.card:not(.off)') || go.querySelector('button')).focus({ preventScroll: true });
    };
    /** Put `ways` over one of the cards. */
    const above = (k) => { const c = cardOf(k).el; ways.style.left = `${c.offsetLeft + c.offsetWidth / 2}px`; ways.style.setProperty('--at', k === 'pro' || k === 'con' ? '-30%' : '-70%'); };

    // ---- the dice, which are over the head of whoever's throwing them
    const worn = (list) => list.map((k) => ({ ...k, tired: !!k.stat && !k.lent && k.die !== dice.full(k.stat) })), leans = (n) => (n > 0 ? 'Advantage' : n < 0 ? 'Disadvantage' : '');
    const lay = (box, lots, note = '') => { box.className = `over ${box === theirs ? 'its' : 'mine'}${lots.length > 1 ? ' two' : ''}`; box.replaceChildren(...lots.map((q) => q.el), note ? h('span', { class: 'note', text: note }) : ''); show.place(); };
    const sweep = () => { T.out = {}; mine.replaceChildren(); theirs.replaceChildren(); };
    /** A die goes from its card to over somebody's head, and back again if you change your mind. T.out is where each of the dice that are off their cards is, on the screen. */
    const lent = (list, box = mine) => {
      const was = T.out, now = [...box.querySelectorAll('.dice')]; show.place(); T.out = {}; for (const q of now) T.out[q.dataset.stat || 'gear'] = q.getBoundingClientRect();
      for (const q of now) { const k = q.dataset.stat || 'gear'; if ((k === 'gear' || list.includes(k)) && !was[k]) flight(dieOn(k), q); }
      for (const k of Object.keys(was)) if (!T.out[k]) flight(was[k], dieOn(k));
    };
    /** The better roll lights up, and the other one goes dull. */
    const judge = (a, b, lot = T.ours, dc = theirs.querySelector('.dc'), one = mine) => { T.ours = lot; const won = dc ? a >= b : a > b; for (const [box, up2] of [[one, won], [theirs, dc ? !won : b > a]]) { box.classList.toggle('won', up2); box.classList.toggle('lost', !up2 && a !== b); } };
    return Object.assign(T, { hand, steel, cardOf, dieOn, tell, log, read, hush() { said = ''; }, fit: room, deal, open, act, offer, helps, above, worn, leans, lay, sweep, lent, judge });
  }
  /** What an idea has done, in a word over whoever it's done it to: `pop` is the theatre's, and `i` is whoever had the idea. */
  const marksOf = (pop) => (g, i) => {
    const X = W.handful.pops; if (g.dazed) pop('foe', X.off, 'good'); if (g.turn) pop('foe', X.turn, 'good'); if (g.stop) pop('foe', X.stop, 'good');
    for (const k of ['shield', 'edge', 'keen', 'wall', 'mend']) if (g[k]) { pop(i, X[k], 'good', g.dazed ? 350 : 0); break; }
  };
  /** What you've got in your hand: { name, die }, or null. */
  const armNow = () => (window.QT_TRIAL ? window.QT_TRIAL.weapon : has('stick') ? { name: 'stick', die: W.items.stick.die } : null);
  /**
   * A fight with a handful of dice. hand.js has the rules. The picture gets the whole screen, and anything you need to know is beside whoever
   * it's about: what it's going to do is over its head, how much it has left is under its feet, and your Health is under yours. One line at the
   * top says what's going on. Your dice are a hand of six cards, and they drop out of the way while there's something to watch.
   */
  async function handful(id) {
    const def = W.enemies[id], H = def.hand, X = W.handful, you = heroNow(), key = `limp:${id}`, felt = S.flags[key] || 0, arm = armNow(), M = X.moves;
    const bag = HAND.brought(X.extras, you), spells = bag.filter((q) => q.spell), G = HAND.game(def, bag);
    const many = !!(def.plural || H.crowd), it = many ? 'they' : 'it', It = many ? 'They' : 'It', SAY = { they: it, They: It, them: many ? 'them' : 'it', their: many ? 'their' : 'its', Their: many ? 'Their' : 'Its', s: many ? '' : 's', pal: you.pal, stat: STAT[you.cast], more: HAND.AGAIN }, gram = (q) => (q || '').replace(/\{(\w+)\}/g, (all, k) => (k in SAY ? SAY[k] : all));
    const s = G.begin({ dice: { ...S.dice, pro: S.giggle && can('sweetblood') ? window.QT_RULES.stepUp(S.dice.pro) : S.dice.pro }, health: S.health, tokens: S.tokens, weapon: arm && arm.die, grace: you.grace, trickster: you.trickster, lantern: you.lantern, warded: you.warded, calling: you.calling }, felt);
    const cry = (k) => { if (def.fx && def.fx[k]) SND.fx(def.fx[k]); };
    const show = theatre(def, arm && arm.name.split(' ').pop(), cry), { A, pop } = show, marks = marksOf(pop);
    const seen = { left: s.left, off: s.off, pz: s.pz, ez: s.ez, near: G.near(s) }, walk = () => { seen.pz = s.pz; seen.ez = s.ez; seen.near = G.near(s); }; // what the picture has got to. The rules are always ahead of it, until the blow lands
    const f = add(show.f, { lit: !!(H.crowd && you.lantern), end: G.fight, clicks: 0, ez: s.ez, pz: s.pz, by: +G.near(s), near: () => seen.near, get shown() { return G.fight - Math.max(0, seen.left); }, get dazed() { return seen.off ? 1 : 0; } });
    show.follow(() => [seen.pz, seen.ez, seen.near]);
    bat = { f }; mode = 'battle'; refreshHud(); announce(); soundScene();
    cry('start');
    const result = await openPanel('duel', async (el, done, onClose) => {
      const T = cardTable(el, show, arm, { size: (k) => G.size(s, k), full: (k) => s.hero.dice[k], tired: (k) => !!s.tired[k] }), { ways, cards, go, deck, caption, hand, steel, cardOf, tell, log, read, deal, act, offer, helps, worn, leans, lay, lent } = T, { mine, theirs } = T;
      const bar = (n, cls) => h('span', { class: `life ${cls}`, role: 'img' }, Array.from({ length: n }, () => h('i')));
      const life = bar(4, 'mine'), pips = h('span', { class: 'pips2' }), me = h('div', { class: 'plate mine' }, h('span', { class: 'row' }, life, pips));
      const left = bar(G.fight, 'its'), GUARD = Object.fromEntries(H.ways.map((w) => [HAND.ANSWER[w.stat], w.stat])), guards = Object.keys(GUARD).map((k) => h('span', { 'data-k': k, title: `${many ? 'Their' : 'Its'} ${STAT[k]}, which ${it} need${SAY.s} against your ${STAT[GUARD[k]]}` }));
      const them = h('div', { class: 'plate its' }, left, h('span', { class: 'row guards' }, guards));
      const intent = h('button', { type: 'button', class: 'intent', onclick: () => { tell(G.hidden(s) ? H.unseen.tell[s.turn % H.unseen.tell.length] : G.plan(s).tell, sense()); } });
      el.append(me, them, mine, theirs, caption, deck, intent);
      show.pin(me, 'hero', 'under'); show.pin(them, 'foe', 'under'); show.pin(mine, 'hero', 'over'); show.pin(theirs, 'foe', 'over'); show.pin(intent, 'foe', 'over'); show.solid = () => [caption, $('#btn-menu')];
      T.fit(f, (r, foot, u) => Math.max(2, Math.min(Math.floor((r.height - foot - 70 * u) / 60), Math.round(r.width / (r.width > 620 ? 215 : 125)))));

      const met = new Set(); // what you've seen it do
      onClose(() => { if (T.back) T.back(); });
      const sizes = (list) => list.map((k) => `d${k.die}`).join(' + ');
      const draw = () => {
        const hurt = S.health < s.hero.health, richer = S.tokens < s.hero.tokens; seen.left = s.left; seen.off = s.off; A.edge = s.edge;
        S.health = s.hero.health; S.tokens = s.hero.tokens; refreshHud();
        [...life.children].forEach((q, i) => q.classList.toggle('gone', i >= 4 - s.hero.health)); [...left.children].forEach((q, i) => q.classList.toggle('gone', i >= s.left));
        life.setAttribute('aria-label', HEALTH[s.hero.health]); left.setAttribute('aria-label', `${def.short}: ${Math.max(0, s.left)} left of ${G.fight}`);
        pips.replaceChildren(...(s.hero.tokens ? [icon('token'), String(s.hero.tokens)] : [])); pips.title = `${s.hero.tokens} Determination Token${s.hero.tokens === 1 ? '' : 's'}`;
        if (hurt) jolt(me, 'knocked'); if (richer) jolt(pips, 'gained');
        for (const g of guards) { const n = G.hidden(s) ? s.dice[g.dataset.k] : G.resist(s, GUARD[g.dataset.k]); g.replaceChildren(icon(g.dataset.k), String(n)); g.classList.toggle('weak', n < def.dice[g.dataset.k]); }
      };
      /** Which of its dice you'd be up against. */
      const aim = T.aim = (k) => { them.classList.toggle('aimed', !!k); for (const g of guards) g.classList.toggle('on', g.dataset.k === k); };
      const sense = () => (s.off ? `${It} won't attack you ${s.off > 1 ? `for ${s.off} turns` : 'this turn'}, and ${it} only resist${SAY.s} with a d4.` : G.hidden(s) ? H.unseen.how : G.plan(s).how);
      /** What its habits have just made of things: a word over somebody's head, and, the first time, how it works. */
      const habits = (news) => { let first = ''; for (const [i, k] of news.entries()) { if (!H.pops || !H.pops[k]) continue; pop(k === 'holds' || k === 'blows' ? 'hero' : 'foe', H.pops[k], { cracks: 'good', drop: 'good', gone: 'good', shrinks: 'good' }[k] || 'call', 380 + i * 300); if (!met.has('habit')) first = H.habit; met.add('habit'); } if (first) lessons = lessons.filter((q) => q !== H.habit); return first; };
      let lessons = felt ? [] : [!S.tally.fights && X.tip, H.habit].filter(Boolean); // one at a time, at the start of a turn
      if (f.lit) lessons = lessons.filter((q) => q !== H.habit);
      /** What it's going to do, and with what. Its body says so as well. The first time it does something, there's a line about what that means. */
      const foresee = () => {
        const p = G.plan(s), blind = G.hidden(s), odds = blind ? [] : G.threat(s), name = s.off ? 'Not looking' : blind ? '?' : p.name; A.think(s.off ? 'off' : blind ? 'idle' : p.show || p.id); el.dataset.turn = 'you';
        intent.replaceChildren(h('b', { text: name }), ...(odds.length ? [icon(p.stat), ...odds.map((k) => dieFace(k.die, 'foe').el)] : [])); intent.setAttribute('aria-label', `${blind ? 'You can\'t tell' : name}${odds.length ? `, with ${STAT[p.stat]}, ${sizes(odds)}` : ''}. ${sense()}`); intent.hidden = false; show.place();
      };
      const setScene = (tip) => { const p = G.plan(s), id2 = s.off ? 'off' : G.hidden(s) ? 'unseen' : p.id; tell(s.off ? def.dazedLines[s.turn % def.dazedLines.length] : G.hidden(s) ? H.unseen.tell[s.turn % H.unseen.tell.length] : p.tell, tip || (met.has(id2) ? '' : sense())); if (!tip) met.add(id2); };

      // ---- the cards: one for each of your dice. They stay where they are, and only what's on them changes
      /** Everything a die can lead, as things stand. */
      const wayOf = (what) => H.ways.find((q) => q.id === what) || X.extras.spark, choice = (o) => { const t = o.kind === 'trick' && G.idea(o.id); return { o, t, label: gram(t ? t.label : wayOf(o.id).label) }; }, leads = (k) => G.options(s).filter((o) => o.stat === k && o.kind !== 'move' && !o.spell).map(choice).sort((a, b) => (b.o.id === 'ask') - (a.o.id === 'ask')); // the spells are behind a button of their own
      const front = (take, held) => deal((k) => {
        const list = leads(k), w = H.ways.find((q) => q.stat === k), t = def.tricks.find((q) => q.stat === k), tried = t && s.used[`trick:${k}`], why = gram(!w && !t ? X.nothing : !w && tried ? X.tried : X.reach);
        if (list.length) return { armed: list.some((m) => m.o.id === 'hit'), what: list[0].t ? list[0].t.card || list[0].label : list[0].label, once: list.some((m) => m.t) ? 'in' : '', press: take && (() => take(list, 0)), says: list.map((m) => `${m.label}${m.o.id === 'hit' && arm ? `, with your ${arm.name}, d${arm.die}` : m.t ? ', once' : ''}`).join(', or ') };
        return { what: w ? w.label : t ? t.card || t.label : '', once: w || !t ? '' : tried ? 'out' : 'in', off: true, says: why, press: take && (() => { SND.fx('bump'); tell(why, X.lend); }) };
      }, held);
      /** Nothing to choose, so they're out of the way. */
      const still = T.still = (held) => { T.back = null; el.dataset.hand = 'down'; ways.replaceChildren(); front(null, held); go.replaceChildren(); aim(''); }, up = () => { el.dataset.hand = 'up'; };
      /** Your spells, and whether each of them would do anything just now. */
      const known = () => { const o = G.options(s); return spells.map((q) => { const can = o.find((k) => k.id === q.id), used = !can && (s.used[q.id] || 0) >= (q.uses || 1); return { q, can, used, why: gram(used ? X.tried : q.uses ? X.reach : q.effect.mend ? X.full : q.effect.wall ? X.up : X.flowers) }; }); };
      /** What your calling can do, the first time that it's any use. */
      const mine2 = () => { const k = you.calling, now2 = G.options(s); if (met.has(k) || !(k === 'druid' ? now2.some((o) => o.id === 'ask') : k === 'tinker' && now2.some((o) => o.again))) return ''; met.add(k); return gram(M[k].tip); };

      /** Choose what to do. Gives back [what, bold]. */
      const choose = () => new Promise((res) => {
        const end = (what, bold) => { T.back = null; res([what, bold]); };
        const idle = (from) => {
          const was = T.out; T.lift = ''; T.back = null; ways.replaceChildren(); T.sweep(); aim(''); front(picked); up(); for (const k of Object.keys(was)) flight(was[k], T.dieOn(k));
          setScene(from ? '' : s.held ? gram(X.stuck) : s.moved ? '' : mine2() || lessons.shift() || '');
          const o = G.options(s), breath = o.find((k) => k.kind === 'breath'), step = o.find((k) => k.kind === 'move'), rogue = you.calling === 'rogue' && G.near(s);
          go.replaceChildren(...[known().some((k) => !k.used) && act([icon('magic'), X.magic], '', book, 'magic'), breath && act(G.worn(s) ? 'Catch your breath' : 'Wait', breath.free ? M.sorcerer.small : '', () => end('breath')), step && act(rogue ? M.rogue.label : G.near(s) ? 'Fall back' : 'Close in', rogue ? (G.vanish(s) ? gram(M.rogue.small) : '') : step.stat ? [icon('pro'), ` d${G.size(s, 'pro')} against d${s.dice.pro}`] : G.sore(s) ? ['Tires ', icon('con')] : '', () => end(step.id))].filter(Boolean));
          (cards.querySelector(from ? `[data-k="${from}"]:not([disabled])` : '.card:not([disabled], .off)') || go.querySelector('button')).focus({ preventScroll: true });
        };
        const book = () => {
          const shut = () => { SND.fx('back'); idle(); }; SND.fx('pick'); T.back = shut; tell(X.spells); go.replaceChildren(act(X.cards, '', shut));
          T.open(known().map(({ q, can, used, why }) => ({ id: q.id, name: W.magic.spells[q.id].name, what: q.card, used, off: !can, press: () => { if (can) picked([choice(can)], 0); else { SND.fx('bump'); tell(why); } } })));
        };
        const picked = (list, i) => {
          const { o, t, label } = list[i], put = () => { SND.fx('back'); idle(o.stat); };
          SND.fx('pick'); T.back = put;
          const news = met.has(`arm:${o.id}`) ? '' : o.id === 'spark' ? X.extras.spark.gain : arm && X.arm[o.id] ? gram(X.arm[o.id].replace('{arm}', arm.name).replace('{die}', `d${arm.die}`)) : ''; met.add(`arm:${o.id}`); // said the first time that it helps, and the first time that it can't
          const again = () => {
            deal((k) => (k === o.stat ? { armed: o.id === 'hit', what: t && !o.spell ? t.card || label : label, as: 'lead', held: true, press: put } : helps(k, again))); up();
            ways.replaceChildren(...list.filter((m) => m !== list[i]).map((m) => h('button', { type: 'button', onclick: () => picked(list, list.indexOf(m)) }, h('span', { class: 'or', text: 'or ' }), m.t ? once(false) : '', m.label))); // the same die can do something else
            T.above(o.stat);
            if (t) tell(gram(t.gain), [`DC ${o.dc}.`, t.effect.clicks || t.effect.mend || t.effect.stop ? '' : gram(X.nudge).replace('{n}', HAND.NUDGE), t.keep ? gram(t.keep) : o.again ? '' : X.once].filter(Boolean).join(' ')); else setScene(news);
            lay(mine, [lotOf(worn(G.pool(s, o, T.lift)), 'yours')], leans(G.lean(s, o))); lent([o.stat, T.lift]); aim(t ? '' : HAND.ANSWER[o.stat]);
            offer(act('Roll', '', () => end(o.id, false), 'roll'), !t && act('Hubrisy', X.bet, () => end(o.id, true), 'bet'));
          };
          again();
        };
        idle();
      });
      /** Throw it all. */
      const cast = async (r) => {
        const swing = r.k === 'swing', yours = swing ? r.b : r.a, its = swing ? r.a : r.b, rolls = r.bold ? (d(2) === 1 ? [r.two[1], r.two[0]] : r.two) : [yours]; // the better one isn't always on top
        const M = rolls.map((q) => lotOf(worn(q.dice), 'yours')), B = its && lotOf(its.dice, 'foe');
        still(true); intent.hidden = true; lay(mine, M, leans(yours.mode)); lay(theirs, [B || { el: h('span', { class: 'dc', text: `DC ${r.dc}` }) }], its ? leans(its.mode) : '');
        await Promise.all([(async () => { for (const [i, q] of M.entries()) await q.land(rolls[i], i * yours.dice.length); })(), B && B.land(its, 0)]);
        if (r.bold) { await wait(600); M.forEach((q, i) => q.el.classList.add(rolls[i] === r.two[r.keep] ? 'in' : 'out')); SND.fx(r.margin > 0 ? 'boom' : 'fail'); await wait(300); }
        T.judge(yours.total, its ? its.total : r.dc, M[rolls.indexOf(yours)] || M[0], !its); await wait(420);
      };
      /** Would a token or two make a difference? */
      const spend = async (r, gain) => {
        const cost = G.reach(s, r); if (!cost) return 0;
        const got = await new Promise((res) => { const end = (v) => { go.replaceChildren(); if (v) SND.fx('token'); res(v); }; offer(act(`Spend ${cost} token${cost > 1 ? 's' : ''}`, gain, () => end(cost), 'roll'), act(`Keep ${s.hero.tokens > 1 ? 'them' : 'it'}`, '', () => end(0))); });
        if (got) { const swing = r.k === 'swing', n = (swing ? r.b : r.a).total; for (let i = 1; i <= got; i++) { T.ours.sum.textContent = n + i; move(T.ours.sum, [{ transform: 'scale(1.7)' }, { transform: 'none' }], 180); SND.fx('coin', 0.7, 1 + i * 0.1); await wait(130); } T.judge(n + got, swing ? r.a.total : r.k === 'trick' ? r.dc : r.b.total); await wait(250); }
        return got;
      };
      const flop = () => { A.token(); SND.fx('token', 0.6); };
      /** It has a go at you, and you choose what to put in the way, if there's anything to choose. */
      const defend = async (at, say, kind, name, what) => {
        // A wizard who's seen it before can answer with Intelligence instead, which is `apart`, and a bruiser can `stand` there
        const can = G.canStand(s), first = at.apart && !met.has('wizard') ? 'wizard' : can && !met.has('bruiser') ? 'bruiser' : met.has('guard') ? '' : 'guard'; let how = ''; const lead = () => (how === 'apart' ? 'int' : at.answer);
        el.dataset.turn = 'foe'; T.lift = ''; T.out = {}; intent.hidden = true; tell(say, first && gram(M[first] ? M[first].tip : X.guard)); lay(theirs, [lotOf(at.dice, 'foe')]);
        const put = () => lay(mine, [lotOf(worn(G.guard(s, { ...at, answer: lead() }, T.lift)), 'yours')], s.shield ? 'Advantage' : '');
        if (at.apart || can || HAND.STATS.some((k) => k !== at.answer && !s.tired[k])) {
          met.add('guard'); met.add(first); await new Promise((res) => {
            const swap = () => { how = how ? '' : 'apart'; T.lift = ''; T.sweep(); SND.fx(how ? 'pick' : 'back'); again(); };
            const again = () => { deal((k) => (k === lead() ? { what: how ? M.wizard.label : X.block, as: 'lead', ...(how ? { press: swap, held: true } : {}) } : at.apart && !how && k === 'int' ? { what: M.wizard.label, press: swap } : helps(k, again))); up(); put(); lent([lead(), T.lift]); offer(act('Brace yourself', '', () => res(), 'roll'), can && act(M.bruiser.label, gram(M.bruiser.small), () => { how = 'stand'; T.lift = ''; res(); }, 'bet')); }; again();
          });
        } else { put(); await wait(500); }
        const r = G.defend(s, at, T.lift, how); T.lift = ''; await cast(r);
        const got = await spend(r, r.margin < 5 || r.stand ? `${It}'d miss you.` : `${It}'d hurt you less.`), { n, back, news } = G.settle(s, r, got); T.sweep();
        pop('foe', `${name}!`, 'call'); if (r.stand) A.stand();
        await A.strike(kind, { n, what, land() { SND.fx(n ? 'hurt' : 'thunk'); if (!n) SND.fx('clink'); pop('hero', n ? X.pops.hurt.replace('{n}', n) : X.pops.block, n ? `bad n${n}` : 'safe'); draw(); const how2 = habits(news), down = n ? `${window.QT_RULES.band(n)} ${s.hero.health >= 4 ? 'You\'re Incapacitated.' : `You're down to ${HEALTH[s.hero.health]}.`}` : ''; log(back && r.stand ? gram(M.bruiser.done[n ? 1 : 0]) : back ? M.wizard.done : down || 'Nothing gets through.', `${r.a.total} against your ${r.b.total + got}. ${back ? down : ''}`, how2); if (back) { A.foeHit(back, false); SND.fx('hit'); pop('foe', `-${back}`, 'n1', 260); } } });
        A.think('idle'); if (s.hero.health >= 4) A.fall();
      };

      if (felt) S.flags[key] = 0;
      draw(); foresee();
      for (const q of [felt && H.limp, f.lit && def.lit, you.warded && gram(X.warded)].filter(Boolean)) { log(q); await read(); }
      while (!G.over(s)) {
        for (;;) { // your turn
          draw(); foresee();
          const [what, brave] = await choose(), was = s.tired, r = G.act(s, what, T.lift, brave); T.lift = '';
          if (r.k === 'move') {
            still(); if (r.a) { await cast({ ...r, k: 'way' }); T.sweep(); if (!r.clear) { log(gram(X.caught)); await read(); await defend(G.lunge(s), H.plans[0].does, H.plans[0].show || H.plans[0].id, H.plans[0].name); if (G.over(s)) break; } }
            if (r.lost) { A.vanish(); SND.fx('puff'); } SND.fx('step-soft'); walk(); draw(); await show.arrive(); if (r.lost) { foresee(); log(gram(M.rogue.done)); await read(); } continue;
          }
          if (r.k === 'breath') { still(); intent.hidden = true; SND.fx('flaps', 0.7); await A.breath({ land() { draw(); log(r.free ? M.sorcerer.done : HAND.STATS.some((k) => was[k]) ? X.breath : gram(X.wait)); } }); if (r.free) { await read(); continue; } break; }
          const t = r.k === 'trick' && G.idea(r.id), w = !t && wayOf(what);
          if (r.bold) { A.bold = true; SND.fx('swell', 0.7); tell(gram(X.bold)); }
          await cast(r);
          const got = await spend(r, t ? 'It\'d work.' : r.margin < 1 ? 'You\'d get through.' : 'You\'d do one more.'), { n, ok, back: fell, news } = G.settle(s, r, got), sum = `${r.a.total + got} against ${t ? `DC ${r.dc}` : r.b.total}.${ok ? '' : ' You take a Determination Token.'}`;
          const line = t ? gram(ok ? t.pass : t.fail) : fell ? X.wrong : ok ? (n ? `${r.bold ? `${X.came} ` : ''}${n >= HAND.CAP ? w.great : w.good}` : X.even) : w.miss;
          const land = () => {
            const g = t && ok ? t.effect : {}; if (n && !g.stop) { SND.fx('hit'); if (n >= HAND.CAP) SND.fx('thud'); pop('foe', `-${n}`, `n${Math.min(9, n)}${r.bold ? ' bold' : ''}`); } else if (t && ok) SND.fx('pass'); else SND.fx(fell ? 'fail' : 'bump');
            if (t) { if (!ok) pop('hero', X.pops.fail, 'miss'); marks(g, 'hero'); } else if (!n) pop('foe', X.pops[ok ? 'tie' : 'miss'], 'miss');
            draw(); log(line, sum, habits(news)); if (!ok) flop();
          };
          T.sweep(); await A[t ? t.show || 'idea' : w.show || { hit: 'swing', throw: 'lob' }[w.id] || 'idea']({ n: ok ? n : -1, ok, big: n >= HAND.CAP, stat: r.stat, land, what: def.throw.what, eaten: def.throw.eaten });
          A.bold = false; if (fell) { A.heroHit(2); SND.fx('hurt'); pop('hero', X.pops.hurt.replace('{n}', fell), 'bad n2'); if (s.hero.health >= 4) A.fall(); }
          draw(); break;
        }
        if (G.over(s)) break;
        await read(); // its turn
        const p = G.plan(s), far = !G.near(s), at = G.turn(s), rush = p.run && far && (at.k === 'at' || at.k === 'wall'), soft = s.soft === p.id; el.dataset.turn = 'foe'; still(); // `soft` is that it's been turned into flowers
        if (rush) show.hold(walk); else walk();
        if (at.k === 'at') { draw(); if (!rush) await show.arrive(); const shove = p.run && !far; await defend(at, shove ? p.short : p.gang && p.alone && !G.others(s) ? p.alone : p.does, soft ? 'spit' : shove ? 'peck' : p.show || p.id, p.name, soft ? 'flowers' : p.what); await read(); } else if (at.k === 'wall') {
          draw(); intent.hidden = true; if (!rush) await show.arrive(); pop('foe', `${p.name}!`, 'call'); await A.strike(soft ? 'spit' : p.show || p.id, { n: 0, wall: 'hero', what: soft ? 'flowers' : p.what, land() { SND.fx('thud'); SND.fx('knock'); draw(); log(gram(X.wall)); } }); await read();
        } else {
          intent.hidden = true; const line = at.k === 'comes' ? def.moves : at.k === 'wide' ? p.wide : at.k === 'off' ? def.dazedLines[(s.turn + 1) % def.dazedLines.length] : p.does || def.trip.lines[s.turn % def.trip.lines.length];
          if (at.k === 'wide') { pop('foe', `${p.name}!`, 'call'); await A.strike(p.show || p.id, { n: -1, land() { pop('hero', X.pops.wide, 'safe'); log(line); } }); await read(0.25); } else { if (at.k === 'comes') cry('turn'); draw(); log(line); await (at.k === 'comes' ? show.arrive() : A.dither(at.k)); await read(at.k === 'comes' ? 0.12 : 0.25); }
          draw();
        }
        if (!G.over(s)) {
          const news = G.next(s), how = habits(news); T.hush(); if (how) lessons = [how, ...lessons.filter((q) => q !== how)];
          if (news.includes('blows')) { SND.fx('gust'); walk(); draw(); await show.arrive(); } if (news.includes('grows')) cry('turn');
        }
      }
      const over = G.over(s); intent.hidden = true; el.dataset.turn = ''; if (over === 'win') { await wait(200); cry('turn'); A.leave(); } await read();
      if (over === 'lose' && S.flags[key] === undefined) S.flags[key] = HAND.limp(def, s); // the next time, and not after that
      still(); them.hidden = over === 'win'; tell(over === 'win' ? `${def.short} ${def.plural ? 'have' : 'has'} had enough.` : 'You go down.');
      SND.fx(over === 'win' ? 'win' : 'lose'); if (over === 'win') tally('fights');
      offer(act('Continue', '', () => done(over), 'roll'));
    });
    show.end(); S.giggle = false; bat = null; mode = 'world'; fit(); refreshHud(); announce();
    return result;
  }

  /** Roll Till You Sum: wear something down, round by round, while it rolls at you. */
  async function wearDown(spec) {
    const def = W.enemies[spec.enemy], f = window.QT_RULES.fight(def, heroNow());
    const die = S.dice[spec.stat];
    f.pz = f.ez; let worn = 0; const show = onStage(def, f, () => worn * f.end); bat = { f: show.f };
    mode = 'battle'; refreshHud(); announce(); soundScene();
    const cry = (k) => { if (def.fx && def.fx[k]) SND.fx(def.fx[k]); };
    cry('start');
    const result = await openPanel('battle sum', async (el, done) => {
      let total = 0, round = 0;
      const bar = h('div', { class: 'bar' }, h('i')), count = h('p', { class: 'kicker' });
      const draw = () => {
        count.textContent = `Roll Till You Sum. ${STAT[spec.stat]} d${die}, ${Math.min(total, spec.target)} of ${spec.target}. Every explosion counts.`;
        bar.firstChild.style.width = Math.min(100, (total / spec.target) * 100) + '%';
        worn = Math.min(1, total / spec.target); show.catchUp(); refreshHud();
      };
      const T = fightTable(f, draw);
      el.append(h('h2', { text: spec.label }), count, bar, T.logEl, T.foot);
      draw();
      let out = null;
      while (!out) {
        if (round) await T.read();
        T.log(spec.lines[Math.min(round, spec.lines.length - 1)]);
        await T.pick([{ id: 'roll', label: `Roll d${die}` }]);
        const r = roll(die, S.health >= 3 && PROACTIVE[spec.stat] ? -1 : 0);
        total += r.total; round += 1;
        await T.play([{ roll: { la: `Your ${STAT[spec.stat]}`, na: die, a: r }, say: `${r.total} more. ${Math.min(total, spec.target)} of ${spec.target}.` }], async (e, land) => { await show.A.idea({ stat: spec.stat, ok: true, n: 0, land() { show.pop('foe', `+${r.total}`, 'good'); land(); } }); return true; });
        if (total >= spec.target) { out = 'win'; break; }
        await T.read(); cry('turn');
        await T.play(f.enemyTurn(), show.act());
        if (S.health >= 4) { out = 'lose'; show.A.fall(); }
      }
      await T.read();
      T.log(out === 'win' ? 'That does it.' : 'You go down, still talking.');
      SND.fx(out === 'win' ? 'win' : 'lose');
      if (out === 'win') tally('fights');
      await T.pick([{ id: 'ok', label: 'Continue' }]);
      done(out);
    });
    show.end(); bat = null; mode = 'world'; refreshHud(); announce();
    return result;
  }

  function drawBattle(t) {
    if (tagBox.firstChild || sayBox.firstChild) { tagBox.replaceChildren(); sayBox.replaceChildren(); } // nobody else is in this picture
    const f = bat.f, floor = f.low ? VH : VH - (panel.hidden ? 0 : panel.getBoundingClientRect().height / SC);
    if (f.ease) f.ease();
    drawFight(ctx, f, t, { VW, VH, floor, hour: S.clock % 24, weather: weatherNow(), hero: myLook() }); if (f.after) f.after();
  }

  // -------------------------------------------------------- the mixed one
  // Fillibus's group fight. arena.js has the rules, and works out the same fight for everybody in it. world.js has the
  // words, in `mixed`. This part shows it. `match` is your part in one, and it is kept a little after you stop, so
  // that anybody who is behind can still hear how it went.
  let match = null; // { b, folk, until, news }
  const haulGame = HAUL.game(W.haul.stretches);
  // What two or more people can be doing together. Their claims say which, by its place in this list, so add to the end.
  const JOINT = ['mixed', 'haul', 'greater', 'toadstools', 'pirates', 'goose', 'clog'], kits = {};
  /** The rules of a fight for more than one: arena.js. */
  const kitOf = (id) => (kits[id] = kits[id] || (id === 'mixed' ? ARENA.mixed(W.mixed, W.enemies, W.handful.extras) : ARENA.side(id, W.enemies[id], W.handful.extras, W.sides[id], window.QT_TRIAL ? 'clever' : '')));
  const gameOf = (kind) => ({ haul: haulGame, greater: GREATER.game }[JOINT[kind]] || kitOf(JOINT[kind]).game);
  /** Somebody's claim, with what it is about: { kind, c }, or null if it is not one. */
  function jointly(c) {
    const kind = Array.isArray(c) ? c[7] || 0 : -1; if (!JOINT[kind]) return null;
    const got = STEP.clean(c.slice(0, 7), gameOf(kind)); return got && { kind, c: got };
  }
  const claimsOf = (kind) => [...peers.values()].filter((p) => p.j && p.j.kind === kind).map((p) => p.j.c);
  /** Are they waiting for people to join them in this? */
  const waitingFor = (p, what) => !!p && !!p.j && JOINT[p.j.kind] === what && !p.j.c[2];
  /** What you could join them in, where you are: one of JOINT, or nothing. */
  const canJoin = (p) => { const what = p && p.j && !p.j.c[2] && p.m === S.map ? JOINT[p.j.kind] : ''; return what && (what !== 'haul' || S.quests.piano) ? what : ''; };
  function matchNews(t = performance.now()) { if (match) { match.b.hear(claimsOf(match.kind), t); if (match.news) match.news(); } }
  function matchTick(t) {
    if (!match) return;
    if (match.until && t > match.until) { match = null; return announce(); }
    match.b.tick(t); if (match.news) match.news();
  }
  const LINGER = 25000;
  const ownWay = (text) => text[0].toLowerCase() + text.slice(1);

  /** Whoever a number belongs to. Somebody who drops out keeps their name. */
  const whoIs = (own) => (k) => { const p = [...peers.values()].find((q) => q.j && q.j.c[0] === k); if (p) own.folk.set(k, { n: p.n, look: heroLook(p.r, p.o, false), id: p.id }); return own.folk.get(k) || { n: 'Somebody', look: heroLook('human', bodyFor('human', 0), false) }; };
  const one = (n, what, cls = '') => h('span', { class: cls }, h('b', { text: n }), h('small', { text: what }));
  /** Before it starts: who is in it, and whether they are ready. `spare` joins in if there are fewer than `least`. */
  async function gather(el, onClose, own, person, X, spare, least) {
    const b = own.b;
    const list = h('div', { class: 'folk' }), note = h('p', { class: 'small', 'aria-live': 'polite' }), acts = h('div', { class: 'acts' });
    const begun = await new Promise((res) => {
      let was = '';
      const leave = () => res('');
      const show = () => {
        if (b.state()) return res('on'); if (b.full()) return res('full');
        const others = b.gathered(), ready = !!b.claim()[1], key = JSON.stringify([ready, others.map((c) => [c[0], c[1]])]); if (key === was) return; was = key;
        const slow = others.filter((c) => !c[1]).map((c) => person(c[0]).n), held2 = document.activeElement && acts.contains(document.activeElement);
        const by = !others.length;
        list.replaceChildren(one('You', ready ? 'Ready' : 'Not ready yet', ready ? 'set' : ''), ...others.map((c) => one(person(c[0]).n, c[1] ? 'Ready' : 'Not ready yet', c[1] ? 'set' : '')), ...(others.length + 1 >= least ? [] : [one(spare, 'Ready', 'set')]));
        note.textContent = by ? (X.side && !X.solo ? X.left : X.alone) : !ready ? X.when : slow.length ? `Waiting for ${listed(slow)}. If they take too long, you'll start without them.` : 'You\'re starting.';
        acts.replaceChildren(...(by && X.side ? [] : [h('button', { type: 'button', text: by ? `Start with ${spare}` : ready ? 'I\'m not ready after all' : 'I\'m ready', onclick: () => { SND.fx('pick'); b.ready(!ready, performance.now()); show(); } })]), X.solo ? h('button', { type: 'button', class: by ? '' : 'quiet', text: 'Fight by yourself', onclick: () => res('alone') }) : h('button', { type: 'button', class: 'quiet', text: 'Leave', onclick: leave }));
        if (held2) refocus();
      };
      el.append(h('h2', { text: X.name }), h('p', { class: 'small', text: X.gather }), list, note, acts);
      onClose(X.solo ? () => res('alone') : leave); own.news = show; show();
    });
    return { list, begun };
  }

  /**
   * A fight for more than one. `id` is 'mixed', or one of `sides` in world.js. `mine` is that it is your own fight, so you can have it by yourself.
   * Gives back { over: 'win', 'lose', 'time', 'left', 'lost', 'full', 'alone' or '', stood, name }.
   */
  async function bout(id = 'mixed', mine = false) {
    const X = id === 'mixed' ? W.mixed : { ...W.group(id), solo: mine }, K = kitOf(id), kind = JOINT.indexOf(id), arm = armNow(), friends = (window.QT_TRIAL && window.QT_TRIAL.friends) || [];
    if ((id === 'mixed' && S.map !== 'arena') || !STEP.room(claimsOf(kind), K.game)) return { over: 'full' };
    const who = 1 + Math.floor(Math.random() * 999999), sheet = ARENA.sheet(who, { ...heroNow(), weapon: arm && arm.die });
    const own = { kind, b: null, until: 0, news: null, folk: new Map([[who, { n: S.name, look: myLook() }], ...(X.jasper ? [[0, { n: X.jasper.name, look: W.npcs.find((n) => n.id === X.jasper.npc).look }]] : [])]) };
    own.b = ARENA.bout(K, { mine: sheet, spare: friends.length ? friends.map((q) => ARENA.sheet(0, q.hero)) : X.jasper ? ARENA.sheet(0, X.jasper) : null, tell: () => announce() });
    match = own; const { b } = own, person = whoIs(own), end = (r) => {
      own.news = null; if (r.over && r.over !== 'full' && r.over !== 'alone') own.until = performance.now() + LINGER; else match = null;
      S.giggle = false; refreshHud(); announce(); return r;
    };
    matchNews(); announce();
    if (window.QT_TRIAL) b.ready(true, performance.now()); // only at dice.html, where there's nobody to wait for
    const begun = b.state() ? 'on' : await openPanel('battle bout', async (el, done, onClose) => { done((await gather(el, onClose, own, person, X, X.jasper ? X.jasper.name : '', X.jasper ? 2 : 1)).begun); });
    own.news = null; if (begun !== 'on') return end({ over: begun });
    if (b.state().men.length < 2) return end({ over: X.solo ? 'alone' : '' }); // everybody else left at the last moment
    for (;;) {
      const r = await abreast(own, X, K, arm, b.state().men.map((m, i) => ({ ...(m.who || !friends.length ? person(m.who) : friends[i - 1]), who: m.who })));
      if (r.over !== 'again') return end(r); // two of you started it at once, and the other one has more people in it
    }
  }

  /**
   * The fight itself, once everybody's in it. arena.js works it out, the same for all of you, and this shows it: one thing at a time, with everybody's dice over
   * their own heads. It's the screen that `handful` has, with a name and a life bar under each of you. The rules are always ahead of the picture, and `seen` is
   * what the picture has got to.
   */
  async function abreast(own, X, K, arm, men) {
    const { b } = own, me = b.me(), seed = b.claim()[2], moved = () => b.claim()[2] !== seed, X0 = W.handful, P = X0.party, M = X0.moves, says = X.says, first = K.begin(b.claim()[2], b.claim()[5]), had = S.tokens - first.men[me].hero.tokens, armOf = arm ? arm.name.split(' ').pop() : '';
    const snap = (st) => ({ left: st.foe.left, off: st.foe.off, dice: { ...st.foe.dice[K.now(st)] }, health: st.men.map((m) => m.hero.health), tokens: st.men.map((m) => m.hero.tokens), near: st.men.map((m) => m.near), gone: st.men.map((m) => m.gone), walls: st.men.map((m) => !!m.wall), keen: st.men.map((m) => m.keen) });
    let form = K.now(first), seen = snap(first), going = false, tiring = {}, fresh = false, won = false; // `going` is that you've said you'll move, and you're there already, and `tiring` is what that will cost you. `fresh` is a sorcerer who's got their breath back, and still has their turn
    const foe = () => K.foes[form], scene = () => ({ ...foe(), name: X.name, zones: ['', ''], zone: 1, start: 0, open: true, ...(X.side ? {} : { scene: { ...X.scene, sprite: form, bits: foe().scene.bits } }) });
    const plural = !!(foe().plural || foe().hand.crowd), SAY = { they: plural ? 'they' : 'it', They: plural ? 'They' : 'It', them: plural ? 'them' : 'it', s: plural ? '' : 's', dont: plural ? 'don\'t' : 'doesn\'t', their: plural ? 'their' : 'its', Their: plural ? 'Their' : 'Its', pal: heroNow().pal, stat: STAT[first.men[me].cast], more: HAND.AGAIN };
    const gram = (q, more = {}) => (q || '').replace(/\{(\w+)\}/g, (all, k) => (k in more ? more[k] : k in SAY ? SAY[k] : all));
    const them = (j) => (j === me ? 'you' : men[j].n), all = (list) => (list.length > 2 && list.length === seen.health.filter((n, i) => n < 4 && !seen.gone[i]).length && list.includes(me) ? 'all of you' : listed([...list].sort((p, q) => (q === me) - (p === me)).map(them))), two = (pair, i, more) => gram(pair[i === me ? 0 : 1], { n: men[i].n, ...more }), some = (n) => `${n} token${n === 1 ? '' : 's'}`;
    const cry = (k) => { const fx = foe().fx; if (fx && fx[k]) SND.fx(fx[k]); };
    const show = theatre(scene(), armOf, cry), { A, pop } = show, f = show.f, near = (i) => (i === me && going ? !seen.near[i] : seen.near[i]);
    // Everybody in the picture: you, and then the others, a bit further back
    const folk = men.map((m, i) => ({ look: m.look, lane: i === me ? 0 : i < me ? i + 1 : i, by: +seen.near[i], going: 0, down: seen.health[i] >= 4 ? 1 : 0, hit: null, safe: 0, gone: false, lit: !!(foe().hand.crowd && first.men[i].clear) }));
    let last = performance.now();
    add(f, { men: folk, who: me, slide: 0, pz: 0, ez: 1, end: first.foe.full, clicks: 0, near: () => folk.some((m, i) => near(i) && !m.gone), get shown() { return first.foe.full - Math.max(0, seen.left); }, get dazed() { return seen.off ? 1 : 0; } });
    f.ease = () => {
      const now = performance.now(), dt = Math.min(60, now - last); last = now;
      folk.forEach((m, i) => { const far = +near(i) - m.by, step = dt / 420; m.going = reduced || Math.abs(far) <= step ? 0 : Math.sign(far); m.by = m.going ? m.by + m.going * step : +near(i); });
      const slide = f.over ? -1 : 0, far = slide - f.slide; f.slide = reduced || Math.abs(far) <= dt / 300 ? slide : f.slide + Math.sign(far) * dt / 300; A.going = folk[f.who].down ? 0 : folk[f.who].going; A.coming = Math.sign(slide - f.slide);
    };
    const after = f.after; f.after = () => { after(); if (won && !X.side) little(); };
    /** What's left of the mixed one when you've won: the four that it was made of. */
    const little = () => { const T = reduced ? 0 : performance.now(), ground = A.at ? A.at.ground : 90; ARENA.FORMS.forEach((k, i) => { const a = art[k], y = ground - (a.height >> 1) + (i % 2) * 6 - Math.abs(Math.sin(T / 240 + i)) * 2; ctx.drawImage(a, Math.round(VW * 0.52 + i * Math.min(30, VW * 0.115)), Math.round(y), a.width >> 1, a.height >> 1); }); };
    const arrive = async () => { if (!reduced) for (let i = 0; i < 40 && folk.some((m, k) => !m.gone && m.by !== +near(k)); i++) await wait(40); };
    bat = { f }; mode = 'battle'; refreshHud(); announce(); soundScene(); cry('start');

    const out = await openPanel('duel many', async (el, done, onClose) => {
      let held = b.state(); const now = () => (moved() ? held : (held = b.state())), my = () => now().men[me], spent = () => ({ ...(!fresh ? my().tired : my().wall ? { [my().wall]: true } : {}), ...tiring }), T = cardTable(el, show, arm, { size: (k) => (spent()[k] ? HAND.TIRED : my().hero.dice[k]), full: (k) => my().hero.dice[k], tired: (k) => !!spent()[k] });
      const { ways, cards, go, caption, tell, log, read, deal, act, offer, helps, lay, lent, leans, mine, theirs } = T, boxes = men.map((m, i) => (i === me ? mine : h('div', { class: 'over mine' })));
      const bar = (n, cls) => h('span', { class: `life ${cls}`, role: 'img' }, Array.from({ length: n }, () => h('i')));
      const plates = men.map((m, i) => { const life = bar(4, 'mine'), pips = i === me ? h('span', { class: 'pips2' }) : ''; return { life, pips, el: h('div', { class: `plate mine${i === me ? ' self' : ''}` }, h('b', { text: i === me ? 'You' : m.n }), h('span', { class: 'row' }, life, pips)) }; });
      const full = first.foe.full, left = bar(full, `its${full > 11 ? ' fine' : ''}`), GUARD = Object.fromEntries(foe().hand.ways.map((w) => [HAND.ANSWER[w.stat], w.stat])), guards = Object.keys(GUARD).map((k) => h('span', { 'data-k': k, title: `${SAY.they === 'it' ? 'Its' : 'Their'} ${STAT[k]}, which ${SAY.they} need${SAY.s} against your ${STAT[GUARD[k]]}` }));
      const its = h('div', { class: 'plate its' }, left, h('span', { class: 'row guards' }, guards)), intent = h('button', { type: 'button', class: 'intent', onclick: () => { const st = now(); if (st.phase === 'act' && !st.over) tell(telling(st), sense(st)); } });
      el.append(...plates.map((p) => p.el), its, ...boxes, theirs, caption, T.deck, intent);
      plates.forEach((p, i) => { show.pin(p.el, i, 'under'); show.pin(boxes[i], i, 'over'); }); show.pin(its, 'foe', 'under'); show.pin(theirs, 'foe', 'over'); show.pin(intent, 'foe', 'over'); show.solid = () => [caption, $('#btn-menu')];
      T.fit(f, (r, foot, u) => Math.max(2, Math.min(Math.floor((r.height - foot - 70 * u) / 60), Math.round(r.width / (r.width > 620 ? 250 : 165)))), 52);

      const met = new Set(); let quit = null, aimed = '', lost = false; // what you've seen it do, how to leave if you can, what it's just said it'll do, and if it isn't looking
      onClose(() => { if (T.back) T.back(); else if (quit) quit(); });
      /** Whose turn it is to be watched. action.js moves whoever that is, and it needs a moment to find out where they are. */
      const turnTo = async (i) => { if (f.who === i && A.at && A.at.men) return; f.who = i; A.arm = i === me ? armOf : first.men[i].hero.weapon ? 'stick' : ''; A.edge = false; await wait(40); };
      const stood = new Map(); // whose wardrobe is in front of whom
      /** The wardrobes go to whoever they turn out to be for. `walls` is { whoever it's for: whose it is }. */
      const settle = (walls) => { for (const [j, i] of Object.entries(walls)) { const to = Number(j), at = stood.get(i); if (at === to) continue; A.walls.delete(at); stood.set(i, to); } for (const to of stood.values()) if (!A.walls.has(to)) { A.walls.set(to, performance.now() - 200); SND.fx('bump', 0.5); } };
      const sweep = () => { T.sweep(); for (const q of boxes) q.replaceChildren(); };
      const mark = (list) => plates.forEach((p, i) => p.el.classList.toggle('sought', list.includes(i)));
      /** The picture catches up with what's happened. */
      const draw = (to) => {
        const was = seen; if (to) seen = to; S.health = Math.min(4, seen.health[me]); S.tokens = Math.max(0, had + seen.tokens[me]); refreshHud();
        plates.forEach((p, i) => {
          const n = seen.health[i]; [...p.life.children].forEach((q, k) => q.classList.toggle('gone', k >= 4 - n)); p.life.setAttribute('aria-label', HEALTH[n]); p.el.hidden = boxes[i].hidden = seen.gone[i]; p.el.classList.toggle('out', n >= 4);
          folk[i].gone = seen.gone[i]; if (n >= 4 && !folk[i].down) folk[i].down = performance.now(); else if (n < 4) folk[i].down = 0; if (n > was.health[i]) jolt(p.el, 'knocked');
        });
        A.mark = seen.keen[me]; for (const i of [...stood.keys()]) if (!seen.walls[i]) { A.walls.delete(stood.get(i)); stood.delete(i); } // somebody who goes down lets go of it
        const { pips } = plates[me], n = S.tokens; pips.replaceChildren(...(n ? [icon('token'), String(n)] : [])); pips.title = `${n} Determination Token${n === 1 ? '' : 's'}`; if (seen.tokens[me] > was.tokens[me]) jolt(pips, 'gained');
        [...left.children].forEach((q, i) => q.classList.toggle('gone', i >= seen.left)); left.setAttribute('aria-label', `${foe().short}: ${Math.max(0, seen.left)} left of ${full}`);
        const soft = seen.off || lost; for (const g of guards) { const n2 = soft ? HAND.TIRED : seen.dice[g.dataset.k]; g.replaceChildren(icon(g.dataset.k), String(n2)); g.classList.toggle('weak', n2 < foe().dice[g.dataset.k]); }
      };
      T.aim = (k) => { its.classList.toggle('aimed', !!k); for (const g of guards) g.classList.toggle('on', g.dataset.k === k); };

      // ---- what it's going to do, and to whom
      const ownWords = (p) => (X.side && X.forms[form].plans[p.id]) || {}, telling = (st) => { const p = K.plan(st); return st.foe.off ? foe().dazedLines[st.round % foe().dazedLines.length] : ownWords(p).tell || p.tell; };
      /** You're a rogue, and you've said you'll go, and it'll lose sight of you. */
      const lose = (st) => going && seen.near[me] && K.rules(st, me).vanish(K.view(st, me));
      const sense = (st) => {
        const p = K.plan(st), { off } = st.foe, aim = lose(st) ? sought(st) : st.foe.aim, crowd = K.hand(st).crowd, how = crowd && p.reach ? 'all' : p.here || crowd ? 'here' : p.gang ? 'gang' : p.run ? 'run' : p.reach ? 'reach' : 'near';
        if (off) return gram(`{They} won't attack anybody ${off > 1 ? `for ${off} turns` : 'this turn'}, and {they} only resist{s} with a d4.`);
        if (!off && lose(st) && !aim.length) return `${gram(M.rogue.small)}.`;
        const line = X.side && !p.lost ? P.how[how][(how === 'here' ? near(me) : how === 'near' ? aim.includes(me) && near(me) : aim.includes(me)) ? 0 : 1] : p.how; return gram(line, { who: all(aim) });
      };
      /** Who it's going for, if nobody moves but you. */
      const sought = (st) => { const p = K.plan(st), up2 = men.map((m, i) => i).filter((i) => ARENA.up(st.men[i])), crowd = K.hand(st).crowd; return st.foe.off || p.lost || p.idle ? [] : crowd && p.reach ? up2 : p.here || crowd ? up2.filter(near) : st.foe.aim.filter((i) => i !== me || !lose(st)).filter((i) => i !== me || p.reach || p.run || p.wild || p.two || near(me) || !up2.some(near)); };
      const foresee = (st) => {
        const p = K.plan(st), aim = sought(st), odds = K.threat(st, !p.run || aim.some((i) => !near(i))), name = st.foe.off ? 'Not looking' : p.name; A.think(st.foe.off ? 'off' : p.show || p.id); el.dataset.turn = 'you'; mark(aim);
        intent.replaceChildren(h('b', { text: name }), ...(odds.length ? [icon(p.stat), ...odds.map((k) => dieFace(k.die, 'foe').el)] : [])); intent.setAttribute('aria-label', `${name}${odds.length ? `, with ${STAT[p.stat]}, ${odds.map((k) => `d${k.die}`).join(' + ')}` : ''}. ${sense(st)}`); intent.hidden = false; show.place();
      };
      let lessons = X.side ? [!S.tally.fights && X0.tip, foe().hand.habit, gram(P.apart)].filter(Boolean) : []; // one at a time, at the start of a round
      const setScene = (st, tip) => { const p = K.plan(st), id = st.foe.off ? 'off' : p.id, next = X.next && !st.foe.off ? X.next.replace('{next}', X.forms[K.next(st)].is.toLowerCase()) : ''; tell(telling(st), tip || [met.has(id) ? '' : sense(st), next].filter(Boolean).join(' ')); if (!tip) met.add(id); };

      // ---- your cards
      const wayOf = (id) => foe().hand.ways.find((w) => w.id === id) || X0.extras.spark, G = () => K.rules(now(), me);
      /** Work something out as if you'd already moved, if you've said that you will, and got your breath back. */
      const as = (fn) => { const st = now(), m = st.men[me], was = [m.near, m.tired], tired = spent(); if (going) m.near = !m.near; m.tired = tired; try { return fn(st, K.view(st, me)); } finally { [m.near, m.tired] = was; } };
      const options = () => as((st, v) => K.options(st, me, v));
      const entry = (o) => { const t = o.kind === 'trick' && G().idea(o.id), low = o.kind === 'help' ? now().men[o.j].hero.health : 0; return { o, t, first: o.id === 'ask' ? 3 : low >= 4 ? 2 : t ? 1 : 0, label: o.kind === 'help' ? gram(low >= 4 ? P.up : P.bandage, { o: men[o.j].n }) : gram(t ? t.label : wayOf(o.id).label) }; };
      const leads = (k) => options().filter((o) => o.stat === k && o.kind !== 'move' && !o.spell).map(entry).sort((p, q) => q.first - p.first); // the spells are behind a button of their own
      const front = (take, held) => deal((k) => {
        const list = ARENA.up(my()) ? leads(k) : [], w = foe().hand.ways.find((q) => q.stat === k), t = foe().tricks.find((q) => q.stat === k), tried = t && K.view(now(), me).used[`trick:${k}`], why = gram(!w && !t ? X0.nothing : !w && tried ? X0.tried : X0.reach);
        if (list.length) return { armed: list.some((m) => m.o.id === 'hit'), what: list[0].t ? list[0].t.card || list[0].label : list[0].label, once: list.some((m) => m.t) ? 'in' : '', press: take && (() => take(list, 0)), says: list.map((m) => `${m.label}${m.o.id === 'hit' && arm ? `, with your ${arm.name}, d${arm.die}` : m.t ? ', once' : ''}`).join(', or ') };
        return { what: w ? w.label : t ? t.card || t.label : '', once: w || !t ? '' : tried ? 'out' : 'in', off: true, says: why, press: take && (() => { SND.fx('bump'); tell(why, X0.lend); }) };
      }, held);
      T.still = (held) => { T.back = null; el.dataset.hand = 'down'; ways.replaceChildren(); front(null, held); go.replaceChildren(); T.aim(''); }; const still = T.still, up = () => { el.dataset.hand = 'up'; };
      const dull = (list, i) => list.map((k) => ({ ...k, tired: !!k.stat && !k.lent && k.die !== first.men[i].hero.dice[k.stat] }));
      /** Your spells, and whether each of them would do anything just now. */
      const known = () => { const o = options(), used2 = my().used; return HAND.brought(X0.extras, { ...my(), ward: false, pal: '' }).filter((q) => q.spell).map((q) => { const can = o.find((k) => k.id === q.id), used = !can && (used2[q.id] || 0) >= (q.uses || 1); return { q, can, used, why: gram(used ? X0.tried : q.uses ? X0.reach : q.effect.mend ? P.full : q.effect.wall ? X0.up : X0.flowers) }; }); };
      /** What your calling can do, the first time that it's any use. */
      const mine2 = () => { const k = my().hero.calling, now2 = options(); if (met.has(k) || !(k === 'druid' ? now2.some((o) => o.id === 'ask') : k === 'tinker' && now2.some((o) => o.again))) return ''; met.add(k); return gram(M[k].tip); };
      /** Whoever's worst off, which is who a spell to mend somebody is for. */
      const worst = (st) => st.men.reduce((w, m, i) => (!m.gone && m.hero.health > st.men[w].hero.health ? i : w), me);
      /** What an idea does, for all of you. */
      const gains = (t, st) => { const g = t.effect, to = worst(st); return g.wall ? gram(P.gains.wall) : g.mend && to !== me ? gram(P.gains[st.men[to].hero.health >= 4 ? 'raise' : 'mend'], { o: men[to].n }) : t.id !== 'pal' && !t.id.startsWith('trick:') ? gram(t.gain) : [g.clicks ? P.gains.clicks : '', g.dazed && !st.foe.wary ? P.gains.dazed[g.dazed] : '', g.edge ? P.gains.edge : '', g.shield ? P.gains.shield : '', g.footing ? P.gains.footing : '', g.dazed && st.foe.wary ? P.wary : ''].map((q) => gram(q)).filter(Boolean).join(' '); };

      /** What somebody else is going to do, over their head, as soon as they've said. */
      const HAS = { pro: ['pro'], int: ['int'], cha: ['cha'], pal: ['cha'], shout: ['cha'], ask: ['cha'] }, SPELLS = ['ward', 'fetch', 'notice', 'mend', 'turn'];
      const ready = (picks) => picks.forEach((a, i) => {
        if (i === me || seen.gone[i]) return; const st = now(); let bits = [];
        if (a !== ARENA.WAIT && a !== ARENA.GONE && ARENA.up(st.men[i])) { const { what, extra } = ARENA.uncode(a), k = HAS[what] || (SPELLS.includes(what) ? [st.men[i].spells.includes(what) ? st.men[i].cast : 'int'] : what.startsWith('trick:') ? [what.slice(6)] : what.startsWith('help') ? ['wis'] : what === 'spark' ? [st.men[i].spark.stat] : []); bits = k.length ? [...k, extra].filter(Boolean).map((q) => icon(q)) : [h('span', { text: 'Resting' })]; }
        boxes[i].className = 'over mine'; boxes[i].replaceChildren(...(bits.length ? [h('span', { class: 'did' }, bits)] : [])); show.place();
      });
      /**
       * Have you all choose. `ask(send)` is what you're asked, and `show2(picks)` shows what the others have said. If there's nothing for you to choose, you only wait.
       * It ends when it's happened, whoever that was up to, with 'on', or when you've left.
       */
      const together = (ask, show2) => new Promise((res) => {
        const num = b.rounds().length, from = performance.now(), idle = K.game.given(now(), me) !== null; let was = '', sent = idle, over = false, nagged = false, leaving = false;
        const finish = (v) => { if (over) return; over = true; own.news = quit = T.back = null; go.replaceChildren(); res(v); };
        const slow = (picks) => picks.map((a, i) => (a === ARENA.WAIT && i !== me ? men[i].n : '')).filter(Boolean);
        const waiting = (picks) => { const list = slow(picks); if (!list.length || leaving) return; tell(gram(P.waiting, { n: listed(list) }), idle && my().hero.health >= 4 ? P.down[0] : ''); if (!go.childElementCount) go.replaceChildren(act('Leave the fight', '', quit)); };
        const send = (a) => { sent = true; T.back = null; SND.fx('pick'); still(true); b.choose(a, performance.now()); if (own.news) own.news(true); };
        quit = () => { if (leaving) return; leaving = true; T.back = null; el.dataset.hand = 'down'; ways.replaceChildren(); const stay = () => { leaving = false; go.replaceChildren(); if (sent) { was = ''; own.news(); } else ask(send); }; tell(P.quit); offer(act('Stay', '', stay), act('Leave the fight', '', () => { b.choose(ARENA.GONE, performance.now()); finish('left'); })); T.back = stay; };
        own.news = () => {
          if (moved() || b.rounds().length > num || b.left()) return finish('on');
          const picks = b.picks(), key = picks.join(); if (key !== was) { was = key; show2(picks); if (sent) waiting(picks); }
          if (!nagged && !sent && !leaving && !slow(picks).length && picks.some((a, i) => i !== me && men[i].who && !seen.gone[i]) && performance.now() - from > 12000) { nagged = true; tell(T.now, P.hurry); SND.fx('pick'); }
        };
        if (idle) still(); else ask(send); if (own.news) own.news();
      });

      /** The first half of a round: what you'll do. */
      const choose = () => together((send) => {
        const st = now(), step = K.options(st, me).find((o) => o.kind === 'move'), v = K.view(st, me), rules = G(); f.who = me; A.arm = armOf; A.edge = my().edge;
        const end = (what, bold) => { send(ARENA.code({ what, extra: T.lift, bold, move: going, fresh: fresh && what !== 'breath' })); };
        const walk = () => { going = !going; tiring = going ? { ...(rules.sore(v) ? { con: true } : {}), ...(step.stat ? { pro: true } : {}) } : {}; SND.fx('step-soft'); foresee(st); idle(); };
        const breathe = () => { fresh = true; T.back = null; SND.fx('flaps', 0.7); A.breath({ land() {} }); idle(); tell(M.sorcerer.done); };
        const idle = (from) => {
          const was = T.out; T.lift = ''; T.back = null; ways.replaceChildren(); T.sweep(); T.aim(''); front(picked); up(); for (const k of Object.keys(was)) flight(was[k], T.dieOn(k));
          setScene(st, from ? '' : st.men[me].held ? gram(X0.stuck) : going ? sense(st) : mine2() || lessons.shift() || '');
          const deep = !fresh && rules.second(v), rogue = step && rules.is(v, 'rogue') && near(me) !== going;
          go.replaceChildren(...[known().some((k) => !k.used) && act([icon('magic'), X0.magic], '', book, 'magic'), act(HAND.STATS.some((k) => k !== my().wall && spent()[k] && !tiring[k]) ? 'Catch your breath' : 'Wait', deep ? M.sorcerer.small : '', deep ? breathe : () => end('breath')), step && act(going ? 'Stay here' : rogue ? M.rogue.label : step.id === 'back' ? 'Fall back' : 'Close in', going ? '' : rogue ? (rules.vanish(v) ? gram(M.rogue.small) : '') : step.stat ? [icon('pro'), ` d${rules.size(v, 'pro')} against d${v.dice.pro}`] : rules.sore(v) ? ['Tires ', icon('con')] : '', walk)].filter(Boolean));
          (cards.querySelector(from ? `[data-k="${from}"]:not([disabled])` : '.card:not([disabled], .off)') || go.querySelector('button')).focus({ preventScroll: true });
        };
        const book = () => {
          const shut = () => { SND.fx('back'); idle(); }; SND.fx('pick'); T.back = shut; tell(X0.spells); go.replaceChildren(act(X0.cards, '', shut));
          T.open(known().map(({ q, can, used, why }) => ({ id: q.id, name: W.magic.spells[q.id].name, what: q.id === 'mend' ? P.mends : q.card, used, off: !can, press: () => { if (can) picked([entry(can)], 0); else { SND.fx('bump'); tell(why); } } })));
        };
        const picked = (list, i) => {
          const { o, t, label } = list[i], put = () => { SND.fx('back'); idle(o.stat); };
          SND.fx('pick'); T.back = put;
          const news = met.has(`arm:${o.id}`) ? '' : o.id === 'spark' ? X0.extras.spark.gain : arm && X0.arm[o.id] ? gram(X0.arm[o.id].replace('{arm}', arm.name).replace('{die}', `d${arm.die}`)) : ''; met.add(`arm:${o.id}`);
          const again = () => {
            deal((k) => (k === o.stat ? { armed: o.id === 'hit', what: t && !o.spell ? t.card || label : label, as: 'lead', held: true, press: put } : helps(k, again))); up();
            ways.replaceChildren(...list.filter((m) => m !== list[i]).map((m) => h('button', { type: 'button', onclick: () => picked(list, list.indexOf(m)) }, h('span', { class: 'or', text: 'or ' }), m.t ? once(false) : '', m.label)));
            T.above(o.stat);
            if (t) tell(gains(t, st), [`DC ${o.dc}.`, t.effect.clicks || t.effect.mend || t.effect.stop ? '' : gram(X0.nudge).replace('{n}', HAND.NUDGE), t.keep ? gram(t.keep) : o.again ? '' : X0.once].filter(Boolean).join(' ')); else if (o.kind === 'help') tell(gram(st.men[o.j].hero.health >= 4 ? P.upGain : P.bandageGain, { o: men[o.j].n }), `DC ${o.dc}.`); else setScene(st, news);
            lay(mine, [lotOf(dull(as((s, w) => K.pool(s, me, o, T.lift, w)), me), 'yours')], leans(as((s, w) => K.lean(s, me, o, w)))); lent([o.stat, T.lift]); T.aim(o.kind === 'way' ? HAND.ANSWER[o.stat] : '');
            offer(act('Roll', '', () => end(o.what, false), 'roll'), o.kind === 'way' && act('Hubrisy', X0.bet, () => end(o.what, true), 'bet'));
          };
          again();
        };
        idle();
      }, ready);

      /** The other half: what you'll put in the way, and for whom, and whether a token or two would put right what you did before. */
      const guard = () => {
        const st = now(), { mine: answer, cards: spare, own: does } = K.shields(st, me), who = st.at && !st.at.comes ? st.at.who.filter((j) => !(j in st.at.walls)) : [], lead = () => (how === 'apart' ? 'int' : answer), low = [...who].sort((p, q) => st.men[q].hero.health - st.men[p].hero.health)[0], short = my().short; let whom = who.includes(me) ? me : low, spend = false, asked = false, how = ''; // `how` is 'apart' for a wizard's answer, and 'stand' for a bruiser's
        /** Everybody it's going for has got something in front of them already. The rest is what's been lent to them, so far. */
        const put = (picks) => { for (const j of who) { const Gj = K.rules(st, j), v = K.view(st, j), said = j !== me && picks[j] > ARENA.PASS && ARENA.uncover(picks[j]).own && K.shields(st, j).own, list = dull(Gj.guard(v, { answer: (j === me ? how : said) === 'apart' ? 'int' : Gj.answer(v, st.at.stat) }, ''), j); picks.forEach((a, i) => { const c = i === me ? { card: T.lift, whom } : a === ARENA.WAIT || a === ARENA.GONE ? {} : ARENA.uncover(a); if (c.card && c.whom === j) list.push({ stat: c.card, die: st.men[i].hero.dice[c.card], lent: i !== j }); }); lay(boxes[j], [lotOf(list, 'yours')], st.men[j].shield ? 'Advantage' : ''); } };
        const line = aimed;
        return together((send) => {
          const end = () => send(ARENA.cover({ card: T.lift, whom: Math.max(0, whom || 0), spend, own: !!how }));
          const block = () => {
            const idea = spend && short.r.k === 'trick' && G().idea(short.r.id).effect; T.lift = how = ''; T.out = {};
            if (!(spare.length || does) || !who.length || (idea && (idea.stop || (idea.wall && who.length === 1))) || (idea && idea.dazed && !st.foe.wary) || (spend && short.r.k === 'way' && HAND.clicks(short.r.margin + short.cost) - HAND.clicks(short.r.margin) >= st.foe.left)) return end(); // there won't be anything to block, or there's nothing to do it with
            const own = does && !met.has(my().hero.calling) ? gram(M[my().hero.calling].tip) : '', tip = own || (met.has('guard') ? '' : answer ? (who.length > 1 ? P.guardAny : X0.guard) : gram(P.guardFor, { o: who.length > 1 ? 'one of them' : men[low].n })); met.add(own ? my().hero.calling : 'guard'); tell(line, tip);
            const swap = () => { how = how ? '' : 'apart'; T.lift = ''; T.sweep(); SND.fx(how ? 'pick' : 'back'); again(); };
            const again = () => {
              deal((k) => (k === lead() && answer ? { what: how ? M.wizard.label : X0.block, as: 'lead', ...(how ? { press: swap, held: true } : {}) } : does === 'apart' && !how && k === 'int' ? { what: M.wizard.label, press: swap } : helps(k, again))); up(); put(b.picks()); if (whom !== undefined) lent([lead(), T.lift], boxes[whom]);
              ways.replaceChildren(...(T.lift ? who.filter((j) => j !== whom).map((j) => h('button', { type: 'button', onclick: () => { whom = j; T.out = {}; SND.fx('pick'); again(); } }, h('span', { class: 'or', text: 'or ' }), `for ${them(j)}`)) : [])); if (T.lift) T.above(T.lift);
              offer(act(T.lift && whom !== me ? `Help ${men[whom].n}` : answer ? 'Brace yourself' : P.leave, '', end, 'roll'), does === 'stand' && act(M.bruiser.label, gram(M.bruiser.small), () => { how = 'stand'; T.lift = ''; end(); }, 'bet'));
            };
            again();
          };
          if (!short || asked) return block();
          const works = short.r.margin < (short.r.k === 'trick' ? 0 : 1), next = (yes) => () => { spend = yes; asked = true; go.replaceChildren(); if (yes) SND.fx('token'); block(); };
          tell(gram(works ? P.nearly : P.nearlyMore, { c: some(short.cost) })); offer(act(`Spend ${some(short.cost)}`, short.r.k === 'trick' ? 'It\'d work.' : works ? 'You\'d get through.' : 'You\'d do one more.', next(true), 'roll'), act(`Keep ${my().hero.tokens > 1 ? 'them' : 'it'}`, '', next(false)));
        }, (picks) => { if (who.length && !boxes.some((q) => q.contains(document.activeElement))) put(picks); });
      };

      // ---- what happened
      /** What its habits have made of things: a word over somebody's head, and, the first time, how it works. */
      const habits = (news = [], i = me) => { const H = foe().hand; let how = ''; news.forEach((k, n) => { if (!H.pops || !H.pops[k]) return; pop(k === 'holds' || k === 'blows' ? i : 'foe', H.pops[k], { cracks: 'good', drop: 'good', gone: 'good', shrinks: 'good' }[k] || 'call', 380 + n * 300); if (X.side && !met.has('habit')) how = H.habit; met.add('habit'); }); if (how) lessons = lessons.filter((q) => q !== how); return how; };
      /** Throw it all, over somebody's head. Other people's go quicker than yours. */
      const cast = async (i, r, note = '') => {
        const rolls = r.bold ? (d(2) === 1 ? [r.two[1], r.two[0]] : r.two) : [r.a], M = rolls.map((q) => lotOf(dull(q.dice, i), 'yours')), B = r.b && lotOf(r.b.dice, 'foe'), quick = i !== me;
        intent.hidden = true; lay(boxes[i], M, note || leans(r.a.mode)); lay(theirs, [B || { el: h('span', { class: 'dc', text: `DC ${r.dc}` }) }], r.b ? leans(r.b.mode) : '');
        await Promise.all([(async () => { for (const [k, q] of M.entries()) await q.land(rolls[k], k * r.a.dice.length, quick); })(), B && B.land(r.b, 0, quick)]);
        if (r.bold) { await wait(500); M.forEach((q, k) => q.el.classList.add(rolls[k] === r.two[r.keep] ? 'in' : 'out')); SND.fx(r.margin > 0 ? 'boom' : 'fail'); await wait(250); }
        T.judge(r.a.total, r.b ? r.b.total : r.dc, M[rolls.indexOf(r.a)] || M[0], !r.b, boxes[i]); await wait(quick ? 260 : 420);
      };
      const against = (r, ok) => `${r.a.total} against ${r.b ? r.b.total : `DC ${r.dc}`}.${ok ? '' : ' You take a Determination Token.'}`, flop = () => { A.token(); SND.fx('token', 0.6); };
      const marks = marksOf(pop), ideaPops = (g, wise, i) => { if (wise) pop('foe', P.again, 'miss'); marks(wise ? { ...g, dazed: 0 } : g, i); };
      /** What to say about a spell, or a druid, or an idea. `to` is who it was for, if that isn't everybody. */
      const ideaSays = ({ i, id, idea = id, ok, to = -1 }, t, team, ours) => {
        const g = t.effect, o = team.length > 1 ? P.others.team : P.others[t.spell && idea === 'ward' ? 'cast' : idea] || P.others.idea, more = { n: listed(team.map(them)), o: to < 0 || to === i ? '' : them(to), t: ownWay(t.label) };
        if (ok && to >= 0 && g.mend && raised) return two(P.raised, i, more); if (ok && more.o && (g.wall || g.mend)) return two(P[g.wall ? 'fetched' : 'mended'], i, more);
        return ours ? gram(ok ? t.pass : t.fail) : gram(o[ok ? 0 : 1], more);
      };
      let raised = false; // that somebody who was down has just been mended
      const harmed = (n, bold) => { if (!n) return; SND.fx('hit'); if (n >= HAND.CAP) SND.fx('thud'); pop('foe', `-${n}`, `n${Math.min(9, n)}${bold ? ' bold' : ''}`); };
      const SHOW = {
        async gone(e) { draw(e.after); SND.fx('back'); log(two(P.gone, e.i)); },
        async move(e, next) {
          if (e.i === me) { going = false; tiring = {}; }
          if (e.r) { await turnTo(e.i); await cast(e.i, { ...e.r, margin: e.r.a.total - e.r.b.total }); sweep(); }
          if (e.lost) { await turnTo(e.i); A.vanish(); SND.fx('puff'); log(two([M.rogue.done, P.others.rogue], e.i)); }
          draw(e.after); SND.fx('step-soft'); if (e.r && !e.ok) { SND.fx('bump'); log(two(P.caught, e.i)); } if (!next || next.k !== 'move') await arrive();
        },
        async idea(e) {
          const { i, r, ok, n, help } = e, mine2 = i === me || help.includes(me), t = K.rules(now(), i, e.form).idea(e.id), g = ok ? t.effect : {}, team = [i, ...help]; await turnTo(i);
          if (help.length) tell(mine2 ? gram(P.both, { n: listed(team.filter((j) => j !== me).map(them)) }) : gram(P.bothOther, { n: listed(team.map(them)) }));
          await cast(i, r, help.length ? 'Together' : ''); sweep();
          raised = e.to >= 0 && seen.health[e.to] >= 4; const line = ideaSays(e, t, team, mine2), to = e.to >= 0 ? e.to : i; if (g.wall) stood.set(i, to);
          await A[t.show || 'idea']({ who: to, n: ok ? n : -1, ok, big: n >= HAND.CAP, stat: r.stat, what: foe().throw.what, eaten: foe().throw.eaten, land() { if (g.stop) SND.fx('pass'); else harmed(n); if (!n) SND.fx(ok ? 'pass' : 'bump'); if (!ok) pop(i, X0.pops.fail, 'miss'); ideaPops(g, e.wise, to); draw(e.after); log(line, against(r, ok || i !== me), habits(e.news)); if (!ok) flop(); } }); A.ghosts = false;
        },
        async shout(e) { await turnTo(e.i); await cast(e.i, e.r); sweep(); SND.fx(e.ok ? 'pass' : 'bump'); pop(e.i, X0.pops[e.ok ? 'edge' : 'fail'], e.ok ? 'good' : 'miss'); draw(e.after); log(two(e.ok ? P.shout : P.hush, e.i)); },
        async help(e) {
          await turnTo(e.i); await cast(e.i, e.r); sweep(); draw(e.after); SND.fx(e.ok ? 'pass' : 'bump'); pop(e.ok ? e.j : e.i, e.ok ? P.pops[e.down ? 'up' : 'mend'] : X0.pops.fail, e.ok ? 'good' : 'miss'); if (!e.ok) flop();
          log(two(e.ok ? (e.down ? P.raise : P.mend) : P.fumble, e.i, { o: them(e.j) }));
        },
        async through(e) { const w = wayOf(e.id); await turnTo(e.i); await A[w.show || { hit: 'swing', throw: 'lob' }[w.id] || 'idea']({ n: -1, ok: false, stat: e.stat, what: foe().throw.what, land() { SND.fx('splash'); pop('foe', X0.pops.miss, 'miss'); draw(e.after); log(two(says.through, e.i)); } }); },
        async hit(e) {
          const { i, r, n, ok, bold, back } = e, w = wayOf(e.id), o = P.others[e.id] || P.others[e.stat], great = n >= HAND.CAP; await turnTo(i);
          if (bold) { A.bold = true; SND.fx('swell', 0.7); tell(i === me ? gram(X0.bold) : gram(P.others.bold, { n: men[i].n })); }
          await cast(i, r); sweep();
          const line = i === me ? (back ? X0.wrong : ok ? (n ? `${bold ? `${X0.came} ` : ''}${great ? w.great : w.good}` : X0.even) : w.miss) : gram(back ? P.others.wrong : n && bold ? P.others.came : o[n ? +great : 2], { n: men[i].n });
          await A[w.show || { hit: 'swing', throw: 'lob' }[w.id] || 'idea']({ n: ok ? n : -1, ok, big: great, stat: r.stat, what: foe().throw.what, eaten: foe().throw.eaten, land() { harmed(n, bold); if (!n) { SND.fx(back ? 'fail' : 'bump'); pop('foe', X0.pops[ok ? 'tie' : 'miss'], 'miss'); } if (!back) draw(e.after); log(line, against(r, ok || i !== me), habits(e.news)); if (!ok && !back) flop(); } });
          A.bold = false; if (back) { A.heroHit(2); SND.fx('hurt'); pop(i, X0.pops.hurt.replace('{n}', back), 'bad n2'); draw(e.after); }
        },
        async breath(e) { if (e.free && e.i === me) return draw(e.after); await turnTo(e.i); SND.fx('flaps', 0.7); await A.breath({ land() { draw(e.after); log(e.none ? two(P.none, e.i) : e.i !== me ? gram(e.free ? P.others.sorcerer : P.breath, { n: men[e.i].n }) : e.was ? X0.breath : gram(X0.wait)); } }); },
        async comes(e) { cry('turn'); log(gram(P.comes)); f.over = true; await wait(260); draw(e.after); await arrive(); f.over = false; },
        async aims(e, next) {
          const p = foe().hand.plans[e.plan], o = ownWords(p), { crew } = foe().hand, alone = p.gang && crew && e.after.left <= crew.per; el.dataset.turn = 'foe'; intent.hidden = true; mark(e.who); draw(e.after); settle(e.walls); lay(theirs, [lotOf(e.dice, 'foe')]);
          log(gram(e.short && o.short ? o.short : alone && o.alone ? o.alone : o.at || p.at || p.does, { who: all(e.who) })); aimed = T.now; if (!next) T.hush();
        },
        async token(e) {
          await turnTo(e.i); const t = e.idea && K.rules(now(), e.i, e.form).idea(e.idea); for (let i = 0; i < e.cost; i++) { SND.fx('coin', 0.7, 1 + i * 0.1); await wait(110); }
          const to = e.to >= 0 ? e.to : e.i, g = t ? t.effect : {}; pop(e.i, `+${e.cost}`, 'good'); if (e.n) A.foeHit(e.n, false); if (!g.stop) harmed(e.n); if (t) ideaPops(g, e.wise, to); if (g.wall) { stood.set(e.i, to); A.walls.set(to, performance.now()); } draw(e.after); log(two(P.token, e.i, { c: some(e.cost) }), '', habits(e.news)); await wait(300);
        },
        async seek(e) { mark([]); intent.hidden = true; draw(e.after); log(gram(P.seek, { o: them(e.i) })); await A.dither('off'); },
        async off(e) { sweep(); mark([]); draw(e.after); const list = foe().dazedLines; log(list[b.rounds().length % list.length]); await A.dither('off'); },
        async lost(e) { const p = foe().hand.plans[e.plan], trip = foe().trip; mark([]); log(p.does || (trip ? trip.lines[b.rounds().length % trip.lines.length] : p.tell)); await A.dither('lost'); },
        async idle(e) { const p = foe().hand.plans[e.plan]; mark([]); log(p.does); },
        async wide(e) { const p = foe().hand.plans[e.plan]; mark([]); intent.hidden = true; pop('foe', `${p.name}!`, 'call'); await A.strike(p.show || p.id, { n: -1, land() { draw(e.after); log(p.wide); } }); },
        async at(e) {
          const p = foe().hand.plans[e.plan], { hurt, a, walls } = e, soft = e.soft, kind = soft ? 'spit' : e.short ? 'peck' : p.show || p.id, what = soft ? 'flowers' : p.what, safe2 = walls.map((q) => q.j), wood = () => { SND.fx('thud'); SND.fx('knock'); return gram(X0.party.wall, { o: all(safe2) }); };
          for (const { j, by } of walls) stood.delete(by); const crash = () => { for (const j of safe2) if (A.walls.has(j)) A.smash(j); };
          if (!hurt.length) { el.dataset.turn = 'foe'; intent.hidden = true; await turnTo(safe2[0]); sweep(); mark(safe2); pop('foe', `${p.name}!`, 'call'); await A.strike(kind, { n: 0, wall: safe2[0], what, land() { const t = wood(); for (const j of safe2.slice(1)) A.smash(j); draw(e.after); log(t); } }); return; }
          const worst = hurt.find((q) => q.j === me) || [...hurt].sort((x, y) => y.n - x.n)[0], B = lotOf(a.dice, 'foe'), M = hurt.map((q) => lotOf(dull(q.b.dice.map((k) => ({ ...k })), q.j), 'yours')); el.dataset.turn = 'foe'; intent.hidden = true;
          await turnTo(worst.j); sweep(); mark(hurt.map((q) => q.j)); lay(theirs, [B], leans(a.mode)); hurt.forEach((q, i) => lay(boxes[q.j], [M[i]], leans(q.b.mode)));
          await Promise.all([B.land(a, 0), ...hurt.map((q, i) => M[i].land(q.b, i + 1))]); hurt.forEach((q, i) => T.judge(q.b.total, a.total, M[i], null, boxes[q.j])); const some2 = hurt.some((q) => q.n), own = hurt.find((q) => q.how && q.back); if (hurt.some((q) => q.how === 'stand' && q.j === f.who)) A.stand(); theirs.classList.toggle('won', some2); theirs.classList.toggle('lost', !some2); await wait(620);
          sweep(); pop('foe', `${p.name}!`, 'call');
          const line = () => { // you first, and then whoever's hurt, and then whoever isn't
            const you = hurt.find((q) => q.j === me), rest = hurt.filter((q) => q.j !== me), safe = rest.filter((q) => !q.n), bad = rest.filter((q) => q.n); if (!some2 && !own) return 'Nothing gets through.';
            const did = own && (own.how === 'stand' ? (own.j === me ? gram(X0.moves.bruiser.done[own.n ? 1 : 0]) : gram(P.others.bruiser[own.n ? 1 : 0], { n: men[own.j].n })) : own.j === me ? X0.moves.wizard.done : gram(P.others.wizard, { n: men[own.j].n }));
            return [did, you && !(own === you && you.n && !you.fell) && (you.n ? `${window.QT_RULES.band(you.n)} ${you.fell ? P.down[0] : `You're down to ${HEALTH[e.after.health[me]]}.`}` : ''), ...bad.filter((q) => q !== own || q.fell).map((q) => (q.fell ? (men[q.j].who || !says.jasper || men[q.j].n !== X.jasper.name ? gram(P.down[1], { n: men[q.j].n }) : says.jasper) : gram(P.hurt, { n: men[q.j].n, h: HEALTH[e.after.health[q.j]] }))), some2 && (safe.filter((q) => q !== own).length || (you && !you.n && you !== own)) && gram(P.safe, { n: all([...(you && !you.n && you !== own ? [me] : []), ...safe.filter((q) => q !== own).map((q) => q.j)]) })].filter(Boolean).join(' ');
          };
          await A.strike(kind, { n: worst.n, what, land() {
            SND.fx(some2 ? 'hurt' : 'thunk'); if (hurt.some((q) => !q.n)) SND.fx('clink'); const t = performance.now(); let how = '';
            for (const q of hurt) { pop(q.j, q.n ? X0.pops.hurt.replace('{n}', q.n) : X0.pops.block, q.n ? `bad n${q.n}` : 'safe'); if (q !== worst) { if (q.n) folk[q.j].hit = { t, n: q.n }; else folk[q.j].safe = t; } how = habits(q.news, q.j) || how; }
            const w = safe2.length ? wood() : ''; crash(); draw(e.after); log([line(), w].filter(Boolean).join(' '), hurt.some((q) => q.j === me) ? `${a.total} against your ${hurt.find((q) => q.j === me).b.total}.` : '', how); const lose = hurt.reduce((n, q) => n + (q.back || 0), 0); if (lose) { A.foeHit(lose, false); SND.fx('hit'); pop('foe', `-${lose}`, 'n1', 260); }
          } }); if (hurt.some((q) => q.news.includes('blows'))) { SND.fx('gust'); await arrive(); }
        },
        async next(e) {
          mark([]); if (e.news.length) { const how = habits(e.news); if (how) lessons = [how, ...lessons]; cry('turn'); }
          if (e.form2 !== form) { form = e.form2; f.def = scene(); A.wear(f.def); cry('turn'); A.think('idle'); log(says.turns[form]); if (!reduced) A.shake(3, 300); }
        },
      };
      /** Everything that happened in one step, in order. */
      const watch = async (events) => {
        if (!events.some((e) => e.k === 'move' && e.i === me)) { going = false; tiring = {}; }
        fresh = false; still(true); quit = null; if (events.length && events[0].k !== 'at') sweep(); A.edge = false; intent.hidden = events.some((e) => e.k !== 'next' && e.k !== 'gone') || intent.hidden;
        for (const [k, e] of events.entries()) { if (e.k === 'move' && k && events[k - 1].k === 'move' && !events[k - 1].r) { /* they all walk at once */ } else await read(events[k - 1] && events[k - 1].i !== undefined && events[k - 1].i !== me ? 0.2 : 0.28); await SHOW[e.k](e, events[k + 1]); }
      };

      let shown = 0, over = null; draw();
      const rounds = () => b.rounds(), skip = (to) => { shown = to; const past = rounds().slice(0, to).filter((r) => r.events.length).pop(); if (past) { const e = past.events[past.events.length - 1]; form = e.form2 || e.form; f.def = scene(); A.wear(f.def); draw(e.after); } };
      log(says.first, '', P.tip); await read();
      while (!over) {
        if (moved()) return done({ over: 'again' });
        if (shown < rounds().length) {
          if (rounds().length - shown > 1) skip(rounds().length - 1); // they went on without you. Only the last one matters
          const r = rounds()[shown]; await watch(r.events); shown += 1; if (r.over) over = r.over; else if (b.left()) over = 'lost'; continue;
        }
        if (b.left()) { over = 'lost'; break; }
        const st = now();
        if (st.phase === 'act') { await read(); sweep(); await turnTo(me); lost = !!K.plan(st).lost; draw(snap(st)); foresee(st); }
        if (moved()) continue;
        if (await (st.phase === 'act' ? choose() : guard()) === 'left') { S.health = Math.min(3, S.health); return done({ over: 'left' }); }
      }
      intent.hidden = true; el.dataset.turn = ''; if (over === 'win') { await wait(200); cry('turn'); A.leave(); } await read();
      won = over === 'win'; still(); sweep(); mark([]); its.hidden = won; tell(over === 'lose' ? P.lose : over === 'lost' ? P.lost : says[over]);
      SND.fx(won ? 'win' : over === 'lose' ? 'lose' : 'back'); if (won) tally('fights'); if (over !== 'lose') S.health = Math.min(3, S.health); // you can walk away from it
      offer(act('Continue', '', () => done({ over }), 'roll'));
    });
    const other = men.findIndex((m, i) => i !== me); show.end(); if (out.over === 'again') return out; bat = null; mode = 'world'; fit(); refreshHud();
    return { ...out, stood: men.some((m) => !m.who), name: men[other].n };
  }

  // ------------------------------------------------------------- drinking
  /** Roll Till You Sum, from both sides of a table. Whoever gets to the target first is the one still sitting up. */
  function drinkOff(spec) {
    SND.fx('clink');
    return openPanel('battle sum', async (el, done) => {
      let mine = 0, theirs = 0, round = 0;
      const used = {}, bar = (cls) => h('div', { class: 'bar ' + cls }, h('i')), a = bar(''), b = bar('foe');
      const you = h('p', { class: 'kicker' }), foe = h('p', { class: 'kicker' }), tray = h('div', { class: 'tray' }), log = h('p', { 'aria-live': 'polite' }), acts = h('div', { class: 'acts' });
      const draw = () => {
        you.textContent = `You: ${Math.min(mine, spec.target)} of ${spec.target}`; foe.textContent = `${spec.foe}: ${Math.min(theirs, spec.target)} of ${spec.target}`;
        a.firstChild.style.width = Math.min(100, (mine / spec.target) * 100) + '%'; b.firstChild.style.width = Math.min(100, (theirs / spec.target) * 100) + '%';
      };
      const pick = (opts) => new Promise((res) => { acts.replaceChildren(...opts.map((o) => h('button', { type: 'button', text: o.label, onclick: () => { acts.replaceChildren(); SND.fx('pick'); res(o); } }))); acts.firstChild.focus({ preventScroll: true }); });
      el.append(h('h2', { text: spec.label }), h('p', { class: 'small', text: 'Roll Till You Sum. Dice explode, and every roll adds to your total. Whoever gets there first is the one still sitting up.' }), you, a, foe, b, tray, log, acts);
      log.textContent = 'There are two cups on the table. They aren\'t small cups.'; draw();
      for (;;) {
        const how = await pick([{ stat: 'con', label: `Drink (Constitution d${S.dice.con})` },
          !used.cha && { stat: 'cha', label: `Tell a story instead (Charisma d${S.dice.cha})`, say: 'You tell a long story and don\'t touch your cup. By the end of the story, he has somehow drunk it for you.' },
          !used.wis && { stat: 'wis', label: `Eat something first (Wisdom d${S.dice.wis})`, say: 'You eat a whole loaf. Nobody told you not to.' }].filter(Boolean));
        if (how.stat !== 'con') used[how.stat] = true;
        const r = roll(S.dice[how.stat], 0), q = roll(spec.die, 0), one = dieEl('You', S.dice[how.stat]), two = dieEl(spec.foe, spec.die);
        tray.replaceChildren(one.el, two.el);
        await Promise.all([spin(one, r), spin(two, q)]);
        mine += r.total; theirs += q.total; round += 1; SND.fx('clink'); draw();
        log.textContent = how.say || ['He fills your cup again before you\'ve put it down.', 'He\'s telling somebody your life story. It\'s a good one.', 'The table has begun to lean. You\'re on a train, so it may really be leaning.'][round % 3];
        const over = mine >= spec.target || theirs >= spec.target;
        if (!over) continue;
        await reading(log.textContent, panel, 0.55);
        const win = mine >= spec.target && (theirs < spec.target || mine >= theirs);
        log.textContent = win ? `${spec.foe} looks at the cup, and then past it, and goes slowly under the table.` : 'You decide to rest your eyes.';
        SND.fx(win ? 'win' : 'lose');
        await pick([{ label: 'Continue' }]);
        return done(win ? 'win' : 'lose');
      }
    });
  }

  // --------------------------------------------------------------- asking
  const subject = (id) => (W.topics[id] || place(id)).name;
  /** Everything you know enough to ask about, and what this person makes of it. */
  async function askAbout(npc) {
    const about = npc.about || {};
    let all = false, last = null;
    for (;;) {
      const known = [...Object.keys(W.topics).filter((id) => S.known[id]), ...Object.keys(W.places).filter((id) => S.marks[id])];
      const yes = known.filter((id) => about[id]), no = known.filter((id) => !about[id]);
      const live = new Set(Object.keys(S.quests).filter((k) => W.quests[k] && S.quests[k] > 0 && S.quests[k] < W.quests[k].stages.length - 1).flatMap((k) => W.quests[k].about || [])), work = yes.filter((id) => live.has(id)), rest = yes.filter((id) => !live.has(id));
      const mine = W.names.people[npc.id], asked = mine && !S.heard[`name:${npc.id}`];
      const id = await openPanel('ask', (el, done, onClose) => {
        onClose(() => done());
        const chip = (k) => { const heard = S.heard[`${npc.id}:${k}`]; return h('button', { type: 'button', class: heard ? 'heard' : '', 'data-first': k === last, text: subject(k), onclick: () => done(k), 'aria-label': subject(k) + (heard ? ', asked already' : '') }); };
        el.append(h('h2', { text: 'Ask about' }), h('p', { class: 'kicker', text: called(npc) }),
          asked ? h('div', { class: 'chips' }, h('button', { type: 'button', class: S.heard[`no-name:${npc.id}`] ? 'heard' : '', 'data-first': last === 'name', text: 'Their name', onclick: () => done('name') })) : '',
          work.length ? h('div', {}, h('h3', { text: 'To do with your jobs' }), h('div', { class: 'chips' }, work.map(chip)), rest.length ? h('h3', { text: 'Anything else' }) : '') : '',
          yes.length ? h('div', { class: 'chips' }, rest.map(chip)) : h('p', { class: 'kicker', text: known.length ? 'Nothing you know of seems to interest them.' : 'You haven\'t heard about anything to ask yet. Read signs, take flyers, and buy somebody an ale.' }),
          no.length && all ? h('div', {}, h('h3', { text: 'They may not know' }), h('div', { class: 'chips' }, no.map(chip))) : '',
          h('div', { class: 'acts' }, no.length && !all ? h('button', { type: 'button', class: 'quiet', text: 'Something else', onclick: () => { all = true; done('more'); } }) : '', h('button', { type: 'button', class: 'quiet', text: 'That is all', onclick: () => done() })));
      });
      if (!id) return;
      if (id === 'more') continue;
      SND.fx('pick'); last = id;
      if (id === 'name') { // some people will not say, or not yet
        const tells = mine.name && (!mine.when || mine.when(S));
        await run(tells ? mine.say : mine.not, npc);
        S.heard[`${tells ? '' : 'no-'}name:${npc.id}`] = 1; dlg.hidden = true; save(); continue;
      }
      S.heard[`${npc.id}:${id}`] = 1;
      const a = about[id], lines = a && a.say && (typeof a.say === 'function' ? a.say(S, api) : a.say);
      if (!a) await run([].concat(typeof npc.shrug === 'string' ? { say: npc.shrug } : npc.shrug), npc);
      else if (a.steps) await run(a.steps, npc);
      else await run(lines.map((text, i) => ({ say: text, ...(i === lines.length - 1 ? { mark: a.mark, learn: a.learn } : {}) })), npc);
      dlg.hidden = true; save();
    }
  }

  // -------------------------------------------------------------- the map
  // The sheet is drawn on the stage, and a panel beside it lists what is on
  // it. `chart` is what is on screen; null when the map is folded away.
  let chart = null;
  const SHEETS = { shire: 'Squishnestashire', city: 'The City', heart: 'The Heart' };
  const pinBox = $('#pins'), folkBox = $('#folk');
  /** Where somebody else is, on a sheet: the narrowest place there that is on your map, or the City for anywhere in it. Null if it is not on your map. */
  function spotOf(q, sheet) {
    const on = (id) => W.places[id].sheet === sheet && S.marks[id] && S.marks[id] !== 'off', at2 = W.maps[q.m].place;
    return [...at2].reverse().find(on) || (sheet === 'shire' && W.places[at2[0]].sheet === 'city' && on('city') ? 'city' : null);
  }
  /** Everybody else who has a spot on a sheet: place -> [them]. */
  function folkOn(sheet) {
    const out = new Map();
    for (const q of peers.values()) { const id = spotOf(q, sheet); if (id) out.set(id, [...(out.get(id) || []), q]); }
    return out;
  }
  const NEAR = 3600, BESIDE = 2300; // metres you can see round a place, and either side of a road you walked
  const BLOCK = 230; // metres of street you can draw from one spot

  /** Where your jobs go next: [{ job, place }]. A place the map has nothing for stands on the one it is part of. */
  function leads() {
    const out = [], on = (id) => (W.places[id].survey && !['ink', 'pencil'].includes(S.marks[id]) ? W.maps[W.places[id].go.map].place[0] : id);
    for (const [job, stage] of Object.entries(S.quests)) {
      const to = (W.leads[job] || [])[stage];
      for (const place of new Set([].concat(typeof to === 'function' ? to(S) : to).filter(Boolean).map(on))) out.push({ job, place });
    }
    return out;
  }
  /** What is written on a sheet that isn't a place. Some of it can be crossed out, and something else written in. */
  const printed = (sheet) => (W.blanks || []).filter((b) => b.sheet === sheet && (!b.when || b.when(S)));
  /** What to do next for a job, in words. */
  const nextFor = (id) => { const q = W.quests[id], st = S.quests[id]; return (q.log && q.log(S, api).next) || q.stages[st]; };
  /** Where a mark sits on its sheet, in metres. Pencil is a little out. */
  const markAt = (id) => (S.marks[id] === 'pencil' && W.places[id].sheet === 'shire' && !W.places[id].far ? CHART.pencilled(id, at(id)) : at(id));
  function openSheet(sheet) {
    const { w, h: hh } = CHART.size(sheet), c = document.createElement('canvas');
    c.width = w; c.height = hh;
    const g = c.getContext('2d'), img = g.createImageData(w, hh);
    // Only Squishnestashire fills in as you walk it. What the City sheet leaves out, the Red Line, has to be drawn by hand.
    CHART.paint(sheet, img.data, {
      near: Object.keys(S.marks).filter((id) => S.marks[id] === 'ink' && W.places[id] && W.places[id].sheet === sheet && (sheet !== 'city' || W.places[id].survey)).map((id) => [at(id), W.places[id].wide || (sheet === 'city' ? BLOCK : NEAR)]),
      along: S.walked.concat(S.rode || []).map((k) => k.split('-')).filter(([a, b]) => W.places[a] && W.places[b] && (W.places[a].sheet === sheet || W.places[b].sheet === sheet && sheet !== 'city')).map(([a, b]) => [at(a), at(b), BESIDE]),
    });
    g.putImageData(img, 0, 0);
    const ids = Object.keys(W.places).filter((id) => W.places[id].sheet === sheet && S.marks[id] && S.marks[id] !== 'off');
    const jobs = leads(), flags = ids.filter((id) => jobs.some((j) => j.place === id || (id === 'city' && W.places[j.place].sheet === 'city')));
    chart = { sheet, pic: c, w, h: hh, ids, jobs, flags, x: null, y: null, tx: 0, ty: 0, sel: null, drag: null };
    pinBox.replaceChildren(...ids.map((id) => h('button', { type: 'button', tabindex: -1, 'data-id': id, class: `pin ${S.marks[id]}${flags.includes(id) ? ' job' : ''}`, text: place(id).name })),
      ...printed(sheet).map((b) => h('span', { class: `pin blank${b.pen ? ' pen' : ''}`, text: b.text })));
    aim(ids.find((id) => cur.place.includes(id)) || ids[0]);
  }
  function aim(id) {
    if (!id) return;
    chart.sel = id;
    [chart.tx, chart.ty] = CHART.toSheet(chart.sheet, markAt(id));
    if (chart.x === null) { chart.x = chart.tx; chart.y = chart.ty; }
    for (const p of pinBox.children) p.classList.toggle('sel', p.dataset.id === id);
  }
  /** The part of the stage the panel does not cover, in world pixels. */
  function clear() {
    const s = stage.getBoundingClientRect(), p = panel.getBoundingClientRect(), tall = p.width > s.width * 0.8;
    return tall ? [VW, Math.max(40, (p.top - s.top) / SC)] : [Math.max(80, (p.left - s.left) / SC), VH];
  }
  function drawMap(t) {
    const m = chart, [cw, ch] = clear();
    if (!m.drag) { const k = reduced ? 1 : 0.16; m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; }
    const cx = Math.round(m.x - cw / 2), cy = Math.round(m.y - ch / 2);
    R(ctx, 0, 0, VW, VH, '#5a4630');
    R(ctx, -cx - 3, -cy - 3, m.w + 6, m.h + 6, '#3f2a17'); R(ctx, -cx - 2, -cy - 2, m.w + 4, m.h + 4, '#d3bf8e');
    ctx.drawImage(m.pic, -cx, -cy);
    const spot = (at2) => { const [x, y] = CHART.toSheet(m.sheet, at2); return [Math.round(x) - cx, Math.round(y) - cy]; };
    if (m.sheet !== 'city') for (const k of S.walked) { // where you have walked, dotted
      const [a, b] = k.split('-'); if (!W.places[a] || !W.places[b] || below(a) !== (m.sheet === 'heart') && below(b) !== (m.sheet === 'heart')) continue;
      const [x0, y0] = spot(at(a)), [x1, y1] = spot(at(b)), n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 4);
      for (let i = 1; i < n; i++) R(ctx, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 2, 1, '#c2452f');
    }
    const pins = [...pinBox.children];
    m.ids.forEach((id, i) => {
      const [x, y] = spot(markAt(id)), sure = S.marks[id] === 'ink', here = cur.place.includes(id);
      if (sure) { R(ctx, x - 2, y - 2, 5, 5, '#3b2a1e'); R(ctx, x - 1, y - 1, 3, 3, here && Math.floor(t / 400) % 2 ? '#ffd166' : '#c2452f'); } else for (const [a, b] of [[-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]]) R(ctx, x + a, y + b, 1, 1, '#6f6a72');
      if (id === m.sel) for (const [a, b] of [[-5, -5], [4, -5], [-5, 4], [4, 4]]) { R(ctx, x + a, y + (b < 0 ? b : b + 1), 2, 1, '#3b2a1e'); R(ctx, x + (a < 0 ? a : a + 1), y + b, 1, 2, '#3b2a1e'); }
      pins[i].style.transform = `translate(${(x + 0.5) * SC}px, ${(y + 5) * SC}px) translate(-50%, 0)`;
    });
    for (const [i, id] of m.flags.entries()) { // a flag wherever a job goes next
      const [x, y0] = spot(markAt(id)), y = y0 - 3 - (reduced ? 0 : [0, 1, 2, 1][(Math.floor(t / 180) + i) % 4]);
      R(ctx, x - 1, y - 12, 3, 13, '#3b2a1e'); R(ctx, x + 2, y - 12, 8, 7, '#3b2a1e');
      R(ctx, x, y - 11, 1, 11, '#fff8ea'); R(ctx, x + 1, y - 11, 8, 5, '#ff4fa0'); R(ctx, x + 1, y - 7, 8, 1, '#c22a78'); R(ctx, x + 8, y - 9, 2, 1, '#3b2a1e');
    }
    const folk = [...folkOn(m.sheet)]; // whoever else is playing, standing to the left of the mark
    while (folkBox.children.length > folk.length) folkBox.lastChild.remove();
    while (folkBox.children.length < folk.length) folkBox.append(h('span', { class: 'tag' }));
    folk.forEach(([id, all], i) => {
      const [x, y] = spot(markAt(id)), few = all.slice(0, 3), label = all.length > 3 ? `${few.map((q) => q.n).join(', ')} +${all.length - 3}` : few.map((q) => q.n).join(', '), el = folkBox.children[i];
      few.forEach((q, k) => blitChar(ctx, heroLook(q.r, q.o, false), 0, reduced ? 0 : [1, 0, 2, 0][(Math.floor(t / 260) + k) % 4], x - 20 - k * 13, y - 13));
      if (el.textContent !== label) el.textContent = label;
      el.classList.toggle('with', !!troop && all.some((q) => q.u && troop.has(q.u[0])));
      el.style.transform = `translate(${(x - 12 - (few.length - 1) * 6.5) * SC}px, ${(y - 18) * SC}px) translate(-50%, -100%)`;
    });
    printed(m.sheet).forEach((b, i) => { const [x, y] = spot(b.at); pins[m.ids.length + i].style.transform = `translate(${x * SC}px, ${y * SC}px) translate(-50%, -50%)`; });
  }
  /**
   * Fast travel: to any place in ink that has a `go`, from anywhere that you can read a map, indoors or out, but not from a dream (`dream` on
   * the map), which has to be woken up from. It takes as long as the journey takes. A place with `rail` is too far to walk to, so you go by way
   * of the City, and pay the fare. Null if you can't. `skip` is the time when the last leg starts, and `from` is where it starts.
   */
  function fastWay(id) {
    const P1 = W.places[id], from = cur.place[0]; if (!P1.go || S.marks[id] !== 'ink' || cur.place.includes(id) || cur.dream) return null;
    const far = (a, b) => CHART.km(at(a), at(b)) >= 1, foot = (a, b, t) => (far(a, b) ? CHART.walk(t, CHART.hours(CHART.km(at(a), at(b)))).clock : t);
    const goal = P1.goal || named(id), down = below(id) && !below(from), up = below(from) && !below(id);
    const end = W.places[from].rail ? from : P1.rail ? id : null, out = end === id, line = end && W.places[end].line(S), hours = end ? W.places[end].rail : 0;
    const walk = id === 'city' ? (up ? 'You make the long climb back up to the City.' : 'You walk back to the square.')
      : down ? `You make the long climb down to ${goal}.` : up ? `You make the long climb back up, and walk to ${goal}.` : `You walk to ${goal}.`;
    let skipTo = S.clock, there, text = walk;
    if (end) {
      const start = out ? foot(from, 'city', S.clock) : S.clock, hr = start % 24, late = !line.leaves || hr < line.leaves[0] || hr > line.leaves[1], board = late ? CHART.morning(start) : start;
      const first = !out || !far(from, 'city') ? '' : up ? 'You make the long climb back up to the City. ' : 'You walk to the City. ';
      text = `${first}${late && line.late ? `${line.late} ` : ''}${out ? line.out : line.home}${out || id === 'city' ? '' : ` ${walk}`}`;
      skipTo = out || id === 'city' ? board : board + hours; there = out || id === 'city' ? board + hours : foot('city', id, skipTo);
    } else there = foot(from, id, S.clock);
    if (W.maps[P1.go.map].dark && there > S.clock && !CHART.isNight(there)) there = Math.floor(there / 24) * 24 + 20; // as nightfall() does
    const fare = out ? line.fare || 0 : 0;
    return { text, fare, poor: S.copper < fare, by: line && line.name, skip: skipTo, from: end && (out || id !== 'city') ? 'city' : null, rail: !!end && (out || id === 'city'),
      roads: !end ? [] : out ? (far(from, 'city') ? [[from, 'city', false]] : []) : id === 'city' ? [] : [[end, 'city', true]],
      when: there > S.clock ? `If you set out now, you'll be there on day ${CHART.dayOf(there)}, ${CHART.partOf(there)}.` : '' };
  }
  async function mapScreen() {
    mode = 'map'; SND.fx('paper'); $('#hud').hidden = true;
    for (const id of [...cur.place, ...built()]) if (S.marks[id] !== 'ink' && !W.places[id].survey) S.marks[id] = 'ink';
    for (const { place } of leads()) if (!S.marks[place]) S.marks[place] = 'pencil'; // whoever gave you the job said where
    tagBox.replaceChildren(); sayBox.replaceChildren();
    const go = await openPanel('mapp', (el, done, onClose) => {
      onClose(() => done());
      const list = (sheet, open) => {
        if (!chart || chart.sheet !== sheet) openSheet(sheet);
        const canGo = (id) => { const f = fastWay(id); return !!f && !f.poor; };
        const jobsAt = (id) => chart.jobs.filter((j) => j.place === id).map((j) => W.quests[j.job].name);
        const row = (id) => h('button', { type: 'button', class: S.marks[id], 'data-id': id, 'data-first': id === (open || chart.sel), onfocus: () => aim(id), onclick: () => detail(id) },
          place(id).name, h('small', { text: cur.place.includes(id) ? 'You are here' : S.marks[id] !== 'ink' ? 'Pencilled in' : canGo(id) ? 'Inked. You can fast travel here' : 'Inked' }), jobsAt(id).map((t) => h('small', { class: 'lead', text: t })));
        const over = [...new Set(chart.jobs.map((j) => j.place))].filter((id) => W.places[id].sheet !== sheet); // the other side of the map
        const rows = [...chart.ids.filter((id) => jobsAt(id).length).map(row),
          ...over.map((id) => h('button', { type: 'button', class: S.marks[id], onclick: () => { SND.fx('paper'); openSheet(W.places[id].sheet); detail(id); } }, place(id).name, h('small', { text: below(id) ? 'On your map of the Heart' : sheet === 'heart' ? 'On the official map' : 'On the other side of the map' }), jobsAt(id).map((t) => h('small', { class: 'lead', text: t })))),
          ...chart.ids.filter((id) => !jobsAt(id).length).map(row)];
        const turn = (to, text) => h('button', { type: 'button', class: 'quiet', text, onclick: () => { SND.fx('paper'); list(to); } }), deep = Object.keys(S.marks).some(below);
        const others = h('div', { class: 'marks folk' });
        let was = null;
        chart.folk = () => { // it is drawn again only when somebody has come, gone or moved, so that the keyboard keeps its place
          const all = [...peers.values()].sort((a, b) => a.n.localeCompare(b.n)), key = all.map((q) => `${q.id} ${q.m}`).join(); if (key === was) return; was = key;
          const kept = others.contains(document.activeElement) ? document.activeElement.dataset.who : null;
          others.replaceChildren(...(all.length ? [h('h3', { text: 'Who else is playing' })] : []), ...all.map((q) => {
            const to = [sheet, ...Object.keys(SHEETS).filter((k) => k !== sheet)].find((k) => spotOf(q, k)), id = to && spotOf(q, to), what = [q.n, h('small', { text: q.m === S.map ? 'Here with you' : `${W.maps[q.m].name}${id ? '' : '. It isn\'t on your map yet'}` })];
            return id ? h('button', { type: 'button', 'data-who': q.id, onfocus: () => { if (chart && to === chart.sheet) aim(id); }, onclick: () => { if (to !== sheet) { SND.fx('paper'); openSheet(to); } detail(id); } }, what) : h('p', { class: 'nowhere' }, what);
          }));
          if (kept) { const b = others.querySelector(`[data-who="${kept}"]`) || el.querySelector('.marks button'); if (b) b.focus({ preventScroll: true }); }
        };
        chart.folk();
        el.replaceChildren(topbar(SHEETS[sheet], done), h('p', { class: 'small', text: `${today()}. Places in ink are where you've been. Places in pencil are only what you've been told.${chart.jobs.length ? ' A pink flag is where a job goes next.' : ''}` }),
          h('div', { class: 'marks' }, rows), others, h('div', { class: 'acts' },
            sheet === 'heart' ? turn('shire', 'Back to the official map') : turn(sheet === 'shire' ? 'city' : 'shire', 'Turn it over'), deep && sheet !== 'heart' ? turn('heart', 'Unfold the Heart') : null));
        onClose(() => done());
        (el.querySelector(`[data-id="${open || chart.sel}"]`) || el.querySelector('.marks button, .acts button')).focus({ preventScroll: true });
      };
      const detail = (id) => {
        const p = place(id), sure = S.marks[id] === 'ink', here = cur.place.includes(id), km = CHART.km(at(cur.place.find((k) => W.places[k].sheet === p.sheet) || cur.place[0]), at(id)), need = CHART.hours(km), fast = fastWay(id);
        SND.fx('pick'); aim(id); chart.folk = null;
        const lines = [p.text], met = (folkOn(p.sheet).get(id) || []).map((q) => q.n);
        if (met.length) lines.push(`${listed(met)} ${met.length === 1 ? 'is' : 'are'} there now.`);
        const far = p.far ? `It's about ${p.far.toLocaleString('en-GB')} km from the City, off the edge of this map.` : '';
        const byRail = !here && (p.rail || W.places[cur.place[0]].rail); // too far to walk, there or back
        if (far) lines.push(far);
        if (here) lines.push('You are here.');
        else if (byRail) lines.push(`It's too far to walk. The ${(fast && fast.by) || 'train'} ${p.rail || id === 'city' ? '' : 'back to the City '}takes ${CHART.spell(byRail)}.`);
        else if (far) lines.push('Nobody\'s told you how long it takes to walk.');
        else if (km < 1) lines.push('A few minutes from here.');
        else lines.push(`${sure ? '' : 'Something like '}${sure ? km.toFixed(1) : Math.round(km)} km. On foot, ${CHART.spell(need)}.`);
        if (fast && fast.when) lines.push(fast.when);
        if (fast && fast.poor) lines.push(`The ${fast.by} costs ${coin(fast.fare)}, and you haven't got that much.`);
        if (!sure) lines.push(`${p.sheet === 'shire' && !far ? 'You\'ve only been told about it, so it may not be quite here. ' : ''}${p.way || ''}`);
        if (sure && !here && !fast) lines.push(cur.dream ? 'You\'ll have to wake up before you can set off.' : 'You can\'t fast travel here.');
        const jobs = chart.jobs.filter((j) => j.place === id).map((j) => h('p', {}, h('strong', { class: 'lead', text: `${W.quests[j.job].name}. ` }), nextFor(j.job)));
        const inCity = id === 'city' ? chart.jobs.filter((j) => W.places[j.place].sheet === 'city').map((j) => h('p', {}, h('strong', { class: 'lead', text: `${W.quests[j.job].name}. ` }), `${place(j.place).name}, on the other side of the map.`)) : [];
        el.replaceChildren(h('h2', { text: p.name }), ...lines.map((t) => h('p', { text: t })), ...jobs, ...inCity, h('div', { class: 'acts' },
          fast && !fast.poor ? h('button', { type: 'button', text: fast.fare ? `Fast travel (${coin(fast.fare)})` : 'Fast travel', onclick: () => done(id) }) : null,
          p.survey && sure ? h('button', { type: 'button', class: 'quiet', text: 'Scrape it off the map', onclick: () => { draw(id, 'off'); const s = chart.sheet; chart = null; list(s); } }) : null,
          h('button', { type: 'button', class: fast && !fast.poor ? 'quiet' : '', text: 'Back to the map', onclick: () => { SND.fx('back'); list(chart.sheet, id); } })));
        onClose(() => { SND.fx('back'); list(chart.sheet, id); });
        refocus();
      };
      pinBox.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) detail(b.dataset.id); };
      list(below(cur.place[0]) ? 'heart' : 'shire');
    });
    pinBox.replaceChildren(); folkBox.replaceChildren(); pinBox.onclick = null; chart = null; mode = 'world'; $('#hud').hidden = false; refreshHud();
    if (!go) return SND.fx('paper');
    const g = W.places[go].go, fast = fastWay(go);
    if (fast.fare) api.pay(fast.fare);
    for (const r of fast.roads) went(...r);
    if (fast.skip > S.clock) skip(fast.skip);
    await cross({ to: g.map, x: g.x, y: g.y, dir: g.dir, from: fast.from, rail: fast.rail, travel: fast.text });
    if (cur.enter) await run(cur.enter).finally(() => { dlg.hidden = true; advance = null; });
  }
  stage.addEventListener('pointerdown', (e) => {
    if (mode !== 'map' || e.target.closest('.panel, .pin')) return;
    chart.drag = [e.clientX, e.clientY, chart.x, chart.y]; stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (mode !== 'map' || !chart.drag) return;
    const [x, y, cx, cy] = chart.drag, keep = (n, top) => Math.max(0, Math.min(top, n));
    chart.x = chart.tx = keep(cx - (e.clientX - x) / SC, chart.w); chart.y = chart.ty = keep(cy - (e.clientY - y) / SC, chart.h);
  });
  for (const ev of ['pointerup', 'pointercancel']) stage.addEventListener(ev, () => { if (chart) chart.drag = null; });

  // ------------------------------------------------------------ the Board
  const pinned = (f, ...more) => h('article', { class: 'flyer' + (f.id === 'pin' ? ' blank' : '') },
    h('h3', { text: f.title }), h('p', { class: 'body', text: f.body }), h('p', { class: 'from', text: f.from }),
    h('p', { class: 'tag', text: f.tag }), h('p', { class: 'note', text: f.note }), ...more);
  function takeFlyer(f) { quiet = true; try { api.setQuest(f.quest, f.begins ? f.begins(S) : 1); pencil(f.mark); learn(f.learn); } finally { quiet = false; } save(); }
  /** One flyer, that has come off the Board and found you. */
  async function found(quest) {
    SND.fx('paper'); const f = W.flyers.find((k) => k.quest === quest), had = { ...S.marks }, knew = { ...S.known }; if (!f || S.quests[quest]) return;
    const took = await openPanel('boardp', (el, done, onClose) => {
      onClose(() => done());
      el.append(topbar('A flyer', done), h('p', { class: 'kicker', text: 'It blew off the Questing Board, and it landed on your face. Anyone can take a flyer. If you take it, the job\'s yours.' }),
        h('div', { class: 'flyers' }, pinned(f, h('button', { type: 'button', 'data-job': f.quest, text: 'Take this flyer', onclick: () => { takeFlyer(f); done(true); } }))),
        h('div', { class: 'acts' }, h('button', { type: 'button', class: 'quiet', text: 'Put it back on the Board', onclick: () => done() })));
    });
    if (took) tellJobs([f], had, knew);
  }
  async function board() {
    SND.fx('paper');
    const took = [], had = { ...S.marks }, knew = { ...S.known };
    await openPanel('boardp', (el, done, onClose) => {
      onClose(() => done());
      el.append(topbar('The Questing Board', done), h('p', { class: 'kicker', text: 'Anyone can pin up a flyer. If you take one, the job\'s yours.' }));
      const wall = h('div', { class: 'flyers' });
      // The board stays open when you take one: you may want several.
      const draw = () => wall.replaceChildren(...W.flyers.filter((f) => !f.when || f.when(S)).map((f) => { // the rest are not pinned up yet
        const stage = f.quest ? S.quests[f.quest] || 0 : 0;
        const card = pinned(f);
        if (f.quest) card.append(stage === 0
          ? h('button', { type: 'button', 'data-job': f.quest, text: 'Take this flyer', onclick: (e) => take(f, e.detail > 0) })
          : h('p', { class: 'stamp', text: stage >= W.quests[f.quest].stages.length - 1 ? 'DONE' : 'YOURS' }));
        return card;
      }));
      const take = (f, clicked) => {
        const left = () => [...wall.querySelectorAll('[data-job]')], at = left().findIndex((x) => x.dataset.job === f.quest);
        takeFlyer(f); took.push(f); draw();
        (left()[at] || left()[0] || el.querySelector('.shut')).focus({ preventScroll: clicked }); // on to the next one: keys bring it into sight, a click leaves the board where it is
      };
      draw();
      el.append(wall);
    });
    if (took.length) tellJobs(took, had, knew); // the stamp says each one is yours, and the notice waits for the board to close, so that it covers no flyers
  }
  /** Say what somebody has just taken on, and what else that told them. */
  function tellJobs(took, had, knew) {
    const fresh = (key, old) => [...new Set(took.flatMap((f) => f[key] || []))].filter((id) => !old[id]), marks = has('map') ? fresh('mark', had) : [], topics = fresh('learn', knew);
    toast(took.length === 1 ? `New job: ${W.quests[took[0].quest].name}.` : `You took ${took.length} jobs. They're listed under Jobs.`);
    if (marks.length) toast(marks.length > 3 ? `You pencil in ${marks.length} places.` : `You pencil in ${listed(marks.map(named))}.`);
    if (topics.length) toast(topics.length > 3 ? `You have ${topics.length} new things to ask about.` : `Something to ask about: ${listed(topics.map((id) => W.topics[id].name.replace(/^The /, 'the ')))}.`);
  }

  // ---------------------------------------------------------------- shop
  async function shop(id) {
    const sh = W.shops[id];
    let off = false, tried = false, card = null; // the card from the last packet
    for (;;) {
      const act = await openPanel('shop', (el, done, onClose) => {
        onClose(() => done());
        const draw = () => {
          const word = !tried ? '' : off ? ` The ${W.items[sh.haggle].name.toLowerCase()} is half price.` : ' The price is the price.';
          el.replaceChildren(topbar(sh.name, done), h('p', { class: 'kicker', text: `You have ${coin(S.copper)}.${word}` }));
          for (const it of sh.stock) {
            const item = W.items[it], price = off && it === sh.haggle ? item.price / 2 : item.price;
            if (item.kind === 'packet') {
              el.append(h('div', { class: 'row' }, h('div', {}, h('strong', { text: item.name }), h('p', { text: item.text }), h('p', { text: `You've got ${cardsNow().have} of the 12 cards.` })), h('button', { type: 'button', 'data-k': it, disabled: S.copper < price, text: coin(price), onclick: () => {
                if (!api.pay(price)) return;
                const id = cardsNow().all[TRADE.packet(S.seed || 1, 12)]; card = { id, fresh: !has(id) }; SND.fx(card.fresh ? 'take' : 'coin'); S.items[id] = (S.items[id] || 0) + 1; save(); draw(); (el.querySelector(`[data-k="${it}"]:not([disabled])`) || el.querySelector('.shut')).focus({ preventScroll: true });
              } })));
              if (card) el.append(h('div', { class: 'row found', role: 'status' }, picture(card.id), h('div', {}, h('strong', { text: `You got ${nameOf(card.id).replace('Card', 'card')}` }), h('p', { text: W.items[card.id].text }), h('p', { text: card.fresh ? 'You didn\'t have this one.' : `You've got ${S.items[card.id]} of these now, so you can swap one.` }))));
              continue;
            }
            el.append(h('div', { class: 'row' }, h('div', {}, h('strong', { text: item.name }), h('p', { text: item.text })),
              has(it) ? h('span', { class: 'own', text: 'Owned' })
                : h('button', { type: 'button', disabled: S.copper < price, text: coin(price), onclick: () => { if (api.pay(price)) { SND.fx('coin'); api.give(it); save(); draw(); refocus(); } } })));
          }
          if (!tried) el.append(h('div', { class: 'acts' }, h('button', { type: 'button', text: 'Haggle', onclick: () => done('haggle') })));
        };
        draw();
      });
      if (act !== 'haggle') return;
      tried = true;
      const r = await check({ stat: 'cha', dc: sh.haggleDC, faction: sh.faction, label: `Haggle over the ${W.items[sh.haggle].name.toLowerCase()}`, planned: true });
      off = r.pass;
    }
  }

  // ---------------------------------------------------------------- menu
  const TABS = [['sheet', 'Sheet'], ['bag', 'Bag'], ['jobs', 'Jobs'], ['codex', 'Codex'], ['sound', 'Sound'], ['help', 'Help']];
  const tabsNow = () => (S && S.flags.way ? [...TABS, ['magic', 'Magic']] : TABS);
  /** One switch, with its state in its name. `after` redraws whatever it sits in. */
  const soundSwitch = (after) => h('button', { type: 'button', 'data-k': 'mute', 'aria-pressed': String(SND.playing().on), text: SND.playing().on ? 'Sound on' : 'Sound off', onclick: () => { SND.toggle(); after('mute'); } });
  SND.watch(() => { const { on } = SND.playing(); for (const b of document.querySelectorAll('[data-k="mute"]')) { b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(on)); } });
  const fullSwitch = (after) => h('button', { type: 'button', 'data-k': 'full', 'aria-pressed': String(isFull()), text: isFull() ? 'Leave full screen' : 'Full screen', onclick: async () => { await setFull(!isFull()); after('full'); } });
  // Putting the game on the phone or computer as an app. Only the public page has a manifest (build-site.mjs), so nothing is offered anywhere else.
  // Chrome and Edge hand over `offer` when they are willing. An iPhone or iPad never does, and has to be told where its own menu has it.
  const byHand = navigator.standalone === false;
  let offer = null;
  const canInstall = () => !!document.querySelector('link[rel="manifest"]') && !APP && !!(offer || byHand);
  const installSwitch = () => h('button', { type: 'button', class: 'quiet', 'data-k': 'install', hidden: !canInstall(), text: 'Install as an app', onclick: async () => {
    SND.fx('pick');
    if (!offer) return toast('Open the Share menu, and choose "Add to Home Screen". The app keeps its own save, so you\'ll start there with somebody new.');
    const ask = offer; offer = null; // it can only be asked once
    try { await ask.prompt(); } catch (e) { /* it changed its mind */ }
    offered();
  } });
  const offered = () => { for (const b of document.querySelectorAll('[data-k="install"]')) b.hidden = !canInstall(); };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; offered(); });
  addEventListener('appinstalled', () => { offer = null; offered(); toast('Installed. Look for the Board among your apps.'); });
  // How to play, for whichever controls this device has. With the keyboard:
  const KEYS = [
    ['Arrows or WASD', 'Walk. In a list, move up and down it. In the Sheet, up and down scroll.'], ['Space or Enter', 'Talk, read, say yes, and skip to the end of a journey.'], ['X or Esc', 'Open the Sheet, or go back.'],
    ['M', 'Your map, once you\'ve bought one. Pick a place that you\'ve been to, and you can fast travel there. It also shows where everybody else is.'], ['N', 'Send a chit: a line of writing that flies to everybody who\'s playing, wherever they are.'],
    ['1 to 6', 'The pages of the Sheet. Left and right turn them.'], ['B, J, C, H', 'Bag, Jobs, Codex and Help. Once you can do magic, G is the Magic page.'], ['F', 'Full screen, and back again. Esc also leaves it.'], ['E', 'Wave, bow, laugh or dance, when somebody else is playing on the same map. If you\'ve set out with somebody, it also takes you to them.'], ['T', 'Talk to another player who\'s next to you. You type, and it shows over your head.'],
  ];
  // And on a touch screen. The arrows, A and B are only there while you're walking about, so everything else is tapped.
  const TAPS = [
    ['The arrows', 'Walk. Hold one down to keep going.'], ['A', 'Talk to whoever is in front of you, or have a look at what\'s there.'], ['B', 'Open the Sheet. It has your bag, your jobs, the Codex and this page. The Sheet button at the top does the same.'],
    ['Tap', 'Pick from a list, hear the next thing somebody says, and skip to the end of a journey. The × closes whatever is open.'],
    ['Map', 'This button is at the top once you\'ve bought a map. Drag the map to move it. Tap a place that you\'ve been to, and you can fast travel there. It also shows where everybody else is.'],
    ['Players', 'When other people are playing, a number at the top says how many. Tap it to send them all a chit, which is a line of writing that flies to them wherever they are. You can wave, bow, laugh or dance from there too, if somebody is on the same map. If you\'ve set out with somebody, it also takes you to them.'],
  ];
  const howTo = () => {
    const pad = onPad(), press = pad ? 'press A' : 'press Space';
    return [
      h('dl', { class: 'keys' }, (pad ? TAPS : KEYS).flatMap(([k, t]) => [h('dt', { text: k }), h('dd', { text: t })])),
      h('p', { text: `Walk up to people and things, and ${press}. Jobs are pinned to the Board in the square. Anyone else who is playing now shows up in the world with you. Walk up to them and ${press} to wave at them, to say something, to trade, or to set out together. If you set out together, you share a clock, and you can go wherever they go. Up to six of you can keep a bean bag up together: ask Posy or Bess, by the stalls in the square.` }),
    ];
  };
  /** Who is behind it, as Ash asked for it to be put. */
  const credits = () => [
    ...(SYNC.state() === 'off' ? [] : [h('h3', { text: 'What the game keeps' }), h('p', { text: 'Your game is kept on the game\'s own server as well as in this browser, so that you can carry on from another device. It counts how long you play, where you\'ve been and which jobs you\'ve done, and the other players can see those next to your adventurer\'s name. It doesn\'t ask for your email or your real name.' })]),
    h('h3', { text: 'Credits' }),
    h('p', {}, h('strong', { text: 'John' }), ', Dungeon Master. The world of Questing Time! is his.'),
    h('p', {}, h('strong', { text: 'Ash' }), ', AKA Baeon "Bob" Oberoni. This game.'),
  ];
  function menu(startTab) {
    let tab = startTab || 'sheet';
    SND.fx('paper');
    return openPanel('menu', (el, done, onClose) => {
      onClose(() => done());
      const body = h('div', { class: 'tabbody' });
      const tabs = h('div', { class: 'tabs', role: 'tablist', style: `--tabs: ${tabsNow().length}` }, tabsNow().map(([id, label], i) => h('button', { type: 'button', role: 'tab', 'data-tab': id, 'data-first': id === tab, 'aria-label': label, onclick: () => show(id) }, h('kbd', { text: String(i + 1) }), ' ' + label)));
      const bar = h('div', { class: 'topbar' }, tabs, shut(done));
      const show = (id) => { tab = id; SND.fx('next'); draw(); el.scrollTop = 0; bar.querySelector(`[data-tab="${id}"]`).focus({ preventScroll: true }); };
      const again = (k) => { draw(); body.querySelector(`[data-k="${k}"]`).focus({ preventScroll: true }); };
      el.append(bar, body);
      const draw = () => {
        for (const b of tabs.children) b.setAttribute('aria-selected', b.dataset.tab === tab);
        body.replaceChildren(...({ sheet, bag, jobs, codex, sound, help, magic }[tab])().filter(Boolean)); // an empty place would be written out as "null"
      };
      const trade = S.calling && S.calling !== 'none' ? W.callings[S.calling] : null, sheet = () => [
        h('div', { class: 'who' }, headshot(S), h('div', {}, h('h2', { text: S.name }), h('p', { class: 'kicker', text: `${W.whatIs(S)}. ${(trade || race()).blurb}` }))),
        h('div', { class: 'stats' }, STATS.map((s) => h('div', { class: 'stat' }, sign(s), h('b', { text: 'd' + S.dice[s] })))),
        h('p', { text: `Health: ${HEALTH[S.health]}. Determination Tokens: ${S.tokens}. Purse: ${coin(S.copper)}.` }),
        h('h3', { text: 'Abilities' }),
        ...race().abilities.map((a) => h('p', {}, h('strong', { text: W.abilities[a].name + '. ' }), W.abilities[a].text, W.abilities[a].wired ? '' : ' (This doesn\'t do anything in the game yet.)')), trade && h('p', {}, h('strong', { text: `${trade.name}. ` }), trade.fight), race().abilities.length || trade ? null : h('p', { text: 'None. Humans and Dwarves get by on their dice.' }),
        h('h3', { text: 'Alignment' }),
        ...Object.entries(W.factions).map(([id, f]) => h('p', {}, h('strong', { text: `${f.name}: ${TIERS[S.align[id]]}. ` }), f.text)),
        h('h3', { text: 'Tonight' }), h('p', { text: `${today()}. ${moonNow().text}. ${moonNow().gives}` }),
        keptBox(),
        h('div', { class: 'acts' }, h('button', { type: 'button', class: 'quiet danger', text: 'Start over with a new adventurer', onclick: () => { save(); done('restart'); } })),
      ];
      const bag = () => {
        const cards = cardsNow(), thirteen = W.cards.set[12].id, ids = Object.keys(S.items).filter((id) => has(id) && !W.items[id].card), now2 = (v) => (typeof v === 'function' ? v(S) : v);
        return [h('h2', { text: 'Bag' }), ...ids.map((id) => {
          const it = W.items[id];
          const row = h('div', { class: 'row' }, h('div', {}, h('strong', { text: `${now2(it.name)}${S.items[id] > 1 ? ' ×' + S.items[id] : ''}` }), h('p', { text: now2(it.text) })));
          if (id === 'giggle') row.append(h('button', { type: 'button', text: 'Drink', onclick: () => {
            S.items.giggle -= 1;
            if (can('sweetblood')) { S.giggle = true; toast('Your Prowess steps up a die for the next fight, and you\'ll feel fine whatever happens to you.'); }
            else toast('It\'s a sugary drink. You barely notice it.');
            save(); draw(); refocus();
          } }));
          return row;
        }), ids.length || cards.have ? null : h('p', { text: 'Empty.' }),
        ...(cards.have || has(thirteen) ? [h('h3', { text: `${W.cards.name}: ${cards.have} of 12` }), h('ul', { class: 'album' }, W.cards.set.map((c, i) => (has(c.id) ? h('li', { title: c.text }, picture(c.id), h('span', { text: `${i + 1}. ${c.name}${S.items[c.id] > 1 ? ` ×${S.items[c.id]}` : ''}` })) : i < 12 ? h('li', {}, h('span', { class: 'none', text: String(i + 1) }), h('span', { text: 'Not yet' })) : null)).filter(Boolean)),
          h('p', { class: 'small', text: `There's a card in every packet of sweets from the General Store. To swap with another player, stand next to them and choose Trade. Minnow, in the shop, swaps cards as well.` })] : []),
        ...(Object.keys(W.runes).some(knows) ? [h('h3', { text: 'Runes you can draw' }), ...Object.keys(W.runes).filter(knows).map((id) => {
          const r = W.runes[id], can2 = r.cast && r.when(S, isDark(cur) && !seesInDark());
          return h('div', { class: 'row spell' }, glyph(id), h('div', {}, h('strong', { text: r.name }), h('p', { text: r.text })), can2 ? h('button', { type: 'button', text: 'Draw it', onclick: () => { spell = id; closer(); } }) : null);
        })] : [])];
      };
      const magic = () => {
        const words = W.magic.ways[S.flags.way], left = slotsLeft(), all = Object.keys(W.magic.spells), missing = all.length - spellIds().length;
        return [h('h2', { text: 'Magic' }), h('p', {}, h('strong', { text: words.name + '. ' }), words.unmet && S.calling === 'druid' && !S.flags['met:redlady'] ? words.unmet : words.text),
          h('p', { class: 'kicker', text: `Slots: ${'●'.repeat(left)}${'○'.repeat(MAGIC.SLOTS - left)}. ${nightMoon() ? moonNow().text + '.' : 'By day, the moon makes no difference.'}` }),
          ...spellIds().map((id) => { const sp = W.magic.spells[id]; return h('div', { class: 'row' }, h('div', {}, h('strong', { text: sp.name }), h('p', { text: [sp.text, sp.fight].filter(Boolean).join(' ') }), h('p', { class: 'small', text: whyDC(id) })), h('button', { type: 'button', text: 'Cast it', 'aria-label': `Cast ${sp.name}`, onclick: () => { spell = `cast:${id}`; closer(); } })); }),
          h('p', { text: missing ? `There ${missing === 1 ? 'is one more small spell' : `are ${missing === 6 ? 'six' : `${missing} more`} small spells`} to learn. Ask in each of the College's six schools.` : 'You know all six of the small spells.' }),
          h('p', { class: 'small', text: 'You cast a spell at whoever or whatever you\'re facing. If you aren\'t facing anything, you cast it on yourself. A small spell costs nothing. A clause makes it stronger, and uses up a slot.' })];
      };
      const sound = () => {
        const row = (k, label, text) => {
          const n = SND.levels()[k];
          const turn = (by) => h('button', { type: 'button', 'data-k': k + by, disabled: n + by < 0 || n + by > SND.MAX, 'aria-label': `${label} ${by > 0 ? 'louder' : 'quieter'}`, text: by > 0 ? '+' : '−', onclick: () => {
            SND.level(k, n + by); draw();
            if (k === 'voice') { const s = W.npcs.filter((p) => p.look), one = s[Math.floor(Math.random() * s.length)]; SND.speak('Is it louder now? It is a good deal louder.', VOICE.who(hash(one.name), one.look.size, one.voice), { room: 1.6 }); } else SND.fx('pick');
            const again = body.querySelector(`[data-k="${k + by}"]:not([disabled])`) || body.querySelector(`[data-k="${k - by}"]`); again.focus({ preventScroll: true });
          } });
          return h('div', { class: 'row knob' }, h('div', {}, h('strong', { text: label }), h('p', { text })), h('div', { class: 'level' }, turn(-1), h('span', { text: n ? '●'.repeat(n) + '○'.repeat(SND.MAX - n) : 'Off' }), turn(1)));
        };
        const band = window.QT_SCORE.tunes.city.band.filter((b) => b.when(S)).map((b) => b.who);
        return [h('h2', { text: 'Sound' }), h('div', { class: 'row' }, h('div', {}, h('strong', { text: 'All of it' }), h('p', { text: 'Nothing in the game is told by sound alone.' })), soundSwitch(again)), row('music', 'Music', `The tune of the place you're in, or of the fight.${band.length ? ` In the City's waltz: ${listed(band)}.` : ''}`), row('places', 'Background', 'Weather, water, birds, and other people\'s evenings.'), row('voice', 'Voices', 'People talking. You\'re not meant to make out the words.'), row('fx', 'Effects', 'Footsteps, dice, coins and geese.')];
      };
      const help = () => [h('h2', { text: 'Help' }), ...howTo(), h('div', { class: 'acts' }, APP ? null : fullSwitch(again), installSwitch()), ...credits()];
      const jobs = () => {
        const mine = Object.keys(S.quests).filter((id) => S.quests[id] > 0 && W.quests[id]), over = (id) => S.quests[id] >= W.quests[id].stages.length - 1;
        const main = mine.filter((id) => W.quests[id].main), side = mine.filter((id) => !W.quests[id].main && !over(id)), past = mine.filter((id) => !W.quests[id].main && over(id));
        // A job with a `log` says what you want to know, what you've found and where to go. The others only say where to go.
        const card = (id) => {
          const q = W.quests[id], log = q.log && q.log(S, api);
          return h('div', { class: 'job' }, h('h4', { text: q.name }), ...(log ? [h('p', { class: 'want', text: log.want }),
            log.found.length ? h('div', {}, h('h5', { text: 'What you\'ve found' }), h('ul', {}, log.found.map((t) => h('li', { text: t })))) : null,
            over(id) ? h('p', { text: q.stages[S.quests[id]] }) : h('div', {}, h('h5', { text: 'Where next' }), h('p', { text: nextFor(id) }))] : [h('p', { text: q.stages[S.quests[id]] })]));
        };
        const story = W.story(S);
        return [h('h2', { text: 'Jobs' }),
          h('h3', { class: 'part' }, 'The main story'), h('p', { class: 'question', text: story.question }), ...main.map(card), story.next ? h('p', { text: story.next }) : null,
          h('h3', { class: 'part' }, 'Other jobs'), ...side.map(card), side.length ? null : h('p', { text: `${past.length ? 'Nothing at the moment.' : 'Nothing yet.'} Jobs are pinned to the Board in the square.` }),
          ...(past.length ? [h('h3', { class: 'part' }, 'Done'), ...past.map((id) => h('div', { class: 'row' }, h('div', {}, h('strong', { text: W.quests[id].name }), h('p', { text: W.quests[id].stages[S.quests[id]] }))))] : [])];
      };
      // An emblem from art.js, or a plain bullet for whatever has none.
      const emblem = (kind) => { const c = ART.emblem && ART.emblem(kind); if (!c) return h('span', { class: 'emblem bullet', 'aria-hidden': 'true' }); c.className = 'emblem'; c.setAttribute('aria-hidden', 'true'); return c; };
      const bust = (look) => { const c = h('canvas', { class: 'emblem bust', width: 48, height: 48, 'aria-hidden': 'true' }); c.getContext('2d').drawImage(portrait(look, 'calm'), 0, 0); return c; };
      /** Somebody who is in the vault, but does not stand anywhere in the game. */
      const face = (name) => { const f = ART.codexFace && ART.codexFace(name); if (!f) return null; const c = h('canvas', { class: 'emblem bust', width: 48, height: 48, 'aria-hidden': 'true' }); c.getContext('2d').drawImage(f, 0, 0, 48, 48); return c; };
      const link = (e, name) => { const c = ART.emblem && ART.emblem('page'); return h('a', { href: W.vaultUrl + encodeURI(e.path).replace(/#/g, '%23'), target: '_blank', rel: 'noopener', title: 'Open the vault page', 'aria-label': `${name}, in the vault` }, c || '↗'); };
      const DAY = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      /** One entry. The vault opens most of its lines with the name, and that is the title here, so it is taken off the front. */
      const entry = (e, other) => {
        const side = e.name.startsWith('Side Session - '), name = side ? e.name.slice(15).replace(/^./, (c) => c.toUpperCase()) : e.name, met = W.npcs.find((n) => (n.name === name || n.codex === name) && n.look && !n.party);
        const played = e.text.match(/^.*?\(played (\d{4}-\d\d-\d\d)\)\s*[—:]\s*/), low = e.text.toLowerCase(), at = ['', 'the ', 'professor '].map((p) => p + name.toLowerCase()).find((p) => low.startsWith(p) && /^(,|:| —) /.test(low.slice(p.length)));
        const text = (played ? e.text.slice(played[0].length) : at ? e.text.slice(at.length).replace(/^(,|:| —) /, '') : e.text).replace(/^./, (c) => c.toUpperCase());
        return h('div', { class: 'entry' }, (met ? bust(met.look) : face(e.name)) || emblem(W.emblems[e.name] || (side ? 'quill' : other)), h('div', {},
          h('h4', {}, name, ' ', link(e, name)), played ? h('p', { class: 'when', text: `${side ? 'Side session, played' : 'Played'} ${DAY(played[1])}` }) : null, h('p', { text })));
      };
      const list = (title, kind, arr, other) => [h('h3', { class: 'part' }, emblem(kind), title), h('div', { class: 'entries' }, arr.map((e) => entry(e, other)))];
      const codex = () => [
        h('h2', { text: 'Codex' }),
        h('p', { class: 'kicker', text: `The world, as of ${W.asOf.label.toLowerCase()}` }),
        ...(CODEX.party ? [h('h3', { class: 'part' }, emblem('folk'), 'The party'),
          h('div', { class: 'five' }, ['iter', 'pudge', 'bob', 'lark', 'alistrassa'].map((id) => W.npcs.find((n) => n.id === id)).map((n) => h('div', {}, bust(n.look), h('span', { text: n.name })))),
          h('p', { text: CODEX.party })] : []),
        ...(seenFilms().length ? [h('h3', { class: 'part' }, emblem('story'), 'Scenes that you\'ve seen'), h('div', { class: 'entries' }, seenFilms().map((id) => h('div', { class: 'entry' }, bust(firstToSpeak(id).look),
          h('div', {}, h('h4', { text: SCENES[id].name }), h('p', { class: 'when', text: SCENES[id].place }), h('button', { type: 'button', text: 'Watch again', 'aria-label': `Watch ${SCENES[id].name} again`, onclick: () => done({ film: id }) })))))] : []),
        ...list('The story so far', 'story', CODEX.sessions, 'd20'), ...list('Places', 'place', CODEX.places, 'house'), ...list('People', 'folk', CODEX.people, 'person'),
      ];
      draw();
      pager = { show, turn: (by) => { const all = tabsNow(); show(all[(all.findIndex(([id]) => id === tab) + by + all.length) % all.length][0]); } };
    }).then((v) => (v === 'restart' ? title(true) : v && v.film ? screening(v.film, true) : undefined));
  }

  // ------------------------------------------------------ your code, and other devices
  const hoursOf = (s) => { const t = Object.values(s.days || {}).reduce((a, b) => a + b, 0) / 60; return t < 1 ? '' : t < 90 ? ` ${Math.round(t)} minute${Math.round(t) === 1 ? '' : 's'} played.` : ` ${(t / 60).toFixed(1)} hours played.`; };
  const doneOf = (s) => { const n = Object.entries(s.quests || {}).filter(([id, k]) => W.quests[id] && k >= W.quests[id].stages.length - 1).length; return ` ${n} job${n === 1 ? '' : 's'} done.`; };
  /** Two saves, and you pick one. Gives back 'here' or 'there'. */
  function pickSave(el, there, pick) {
    const here2 = KEEP.read(), card = (s, title, k) => { const f = KEEP.fill(W, JSON.parse(JSON.stringify(s)), bodyFor); return h('button', { type: 'button', class: 'go-on', 'data-k': k, onclick: () => pick(k) }, headshot(f), h('span', {}, `${title}: ${f.name}`, h('small', { text: `${whereabouts(f)}${doneOf(f)}${hoursOf(f)}` }))); };
    el.replaceChildren(h('h2', { text: 'Which one do you want to keep?' }), h('p', { text: 'You\'ve played on another device, and on this one as well, and each game has something that the other hasn\'t. You can only carry on with one of them.' }),
      h('div', { class: 'acts' }, card(there, 'The other device', 'there'), card(here2, 'This device', 'here')));
    el.querySelector('[data-k]').focus({ preventScroll: true });
  }
  /** Somebody carried on from another device while this page was open. True if there was something to ask you. */
  function ousted() {
    if (!news) return false;
    const k = news; news = null; busy = true; letGo();
    openPanel('ask', (el, done) => {
      if (k.what === 'both' && KEEP.read()) return pickSave(el, k.save, done);
      el.append(h('h2', { text: 'You\'ve been playing somewhere else' }), h('p', { text: `You've carried on with ${k.save.name} on another device, so this page is behind. ${whereabouts(KEEP.fill(W, JSON.parse(JSON.stringify(k.save)), bodyFor))}` }),
        h('div', { class: 'acts' }, h('button', { type: 'button', 'data-first': '', text: 'Carry on from there', onclick: () => done('there') })));
    }).then((which) => { if (which === 'here') SYNC.keep(k); else SYNC.take(k); busy = false; elsewhere = false; S = load(); begin(); });
    return true;
  }
  const ADDRESS = `${location.origin}${location.pathname}`;
  /** What the Sheet says about where your game is kept. */
  function keptBox() {
    const box = h('div', {}), state = SYNC.state(), code = SYNC.code(), small = (text) => h('p', { class: 'small', text });
    if (elsewhere === 'tab') return small('Not being saved: somebody new has started in another tab.');
    if (elsewhere) return small('Not being saved: you\'ve carried on with this game on another device.');
    if (state === 'off') return small(`${KEEP.said()} It saves by itself.`);
    if (state === 'out') return small(`${KEEP.said()} It isn't being sent to the server, because you got a new code on another device. Choose "I have a code" on the front page, and type the new one.`);
    if (!code) return small(`${KEEP.said()} It'll be on the server as well as soon as there's a connection.`);
    const said = h('p', { class: 'small', role: 'status' }), again = h('button', { type: 'button', class: 'quiet', text: 'Get a new code', onclick: async () => {
      if (again.dataset.sure !== '1') { again.dataset.sure = '1'; again.textContent = 'Yes, get a new code'; said.textContent = `${code} will stop working, and your other devices will need the new code.`; return; }
      again.disabled = true; const r = await SYNC.recode();
      if (r === 'ok') { const b = keptBox(); box.replaceWith(b); b.querySelector('button').focus({ preventScroll: true }); } else { again.disabled = false; said.textContent = r === 'slow' ? 'That\'s enough new codes for today.' : 'The server isn\'t answering. Your code hasn\'t changed.'; }
    } });
    box.append(h('h3', { text: 'Your code' }), h('p', { class: 'code', text: code }),
      h('p', { text: 'To carry on from another device, open the game there, choose "I have a code", and type this. Keep it to yourself, because anybody who has it can play as you.' }),
      h('div', { class: 'acts' }, h('button', { type: 'button', class: 'quiet', text: 'Copy a link with your code in it', onclick: async (e) => { const to = `${ADDRESS}#${code}`; try { await navigator.clipboard.writeText(to); said.textContent = 'Copied. Open it on your other device.'; } catch (x) { said.textContent = to; } e.target.focus({ preventScroll: true }); } }), again), said,
      small(`${KEEP.said()} ${state === 'kept' ? 'It\'s on the server as well.' : 'It\'ll be on the server as well when there\'s a connection.'} It saves by itself.`));
    return box;
  }
  // --------------------------------------------------------------- title
  let view = {}; // what the hilltop looks out on: the day you left it, or an evening
  /** A 48 by 48 face for a save or for somebody not started yet. */
  function headshot(who) {
    const c = h('canvas', { class: 'face', width: 48, height: 48, 'aria-hidden': 'true' });
    c.getContext('2d').drawImage(portrait(heroLook(who.race, who.body, !!(who.items && who.items.sunglasses)), 'calm'), 0, 0);
    return c;
  }
  const whereabouts = (s) => `Day ${CHART.dayOf(s.clock)}. ${W.maps[s.map].name}.`;
  const LABELS = { build: 'Build', skin: 'Skin', face: 'Face', hair: 'Hair', beard: 'Beard', tint: 'Hair colour', cloth: 'Clothes', worn: 'Wearing' };
  /** How many there are to choose from, and what one of them is called. */
  const choices = (k, r) => (typeof BODY[k] === 'number' ? BODY[k] : (Array.isArray(BODY[k]) ? BODY[k] : BODY[k][r] || []).length);
  /** The screen where you say who you are. `back` is what to do instead. */
  /**
   * "And what do you do?" Your dice change places as you try the answers. It's the last page of making somebody, and it's also put to
   * anybody whose game is from before there was a question. `who` is enough of a save to draw, and `done` is given the answer.
   */
  function askCalling(el, who, go, done, back) {
    const early = !who.map, slots = {}, faces = {}, order = STATS.map((s) => W.races[who.race].dice[s]); let chosen = 'none';
    for (const n of order) faces[n] = dieFace(n, 'yours').el;
    const dice = h('div', { class: 'sixdice', role: 'img' }, STATS.map((s) => (slots[s] = h('div', { class: 'slot' }, sign(s), h('span', { class: 'brief', text: STAT[s].slice(0, 3) }))))), info = h('div', { class: 'raceinfo' });
    const list = h('div', { class: 'races callings' }, KEEP.open(W, who).map((id) => h('button', { type: 'button', 'data-c': id, text: W.callings[id].name, onclick: () => { if (chosen !== id) { chosen = id; SND.fx('rattle'); draw(); } } }))), told = h('p', { class: 'small', text: 'Whatever you say, you can still do every job, and learn magic.' });
    const draw = () => {
      const c = W.callings[chosen], now = W.diceFor(who.race, chosen), was = {}; for (const n of order) if (faces[n].isConnected) was[n] = faces[n].getBoundingClientRect();
      for (const s of STATS) slots[s].append(faces[now[s]]);
      dice.setAttribute('aria-label', STATS.map((s) => `${STAT[s]} d${now[s]}`).join(', '));
      if (!reduced) for (const n of order) { const a = was[n], b = faces[n].getBoundingClientRect(); if (a && Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 1) { const x = a.left - b.left, y = a.top - b.top; faces[n].animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${x / 2}px, ${y / 2 - 16}px) rotate(${x > 0 ? -14 : 14}deg)`, offset: 0.5 }, { transform: 'none' }], { duration: 430, easing: 'ease-in-out' }); } }
      for (const b of list.children) b.setAttribute('aria-pressed', b.dataset.c === chosen);
      info.replaceChildren(h('p', { text: c.blurb }), h('p', { class: 'small', text: [c.fight, c.way && !who.flags.way && `You can already do magic, by ${{ derived: 'understanding', innate: 'overwhelming', gifted: 'asking for' }[c.way]} it. You don't know any spells yet, but the College gives them away.`,
        c.kin && `${W.factions[c.kin].name} ${early ? 'start off' : 'will be'} a step friendlier to you.`, !c.top && 'Your dice stay where they are.'].filter(Boolean).join(' ') }));
    };
    el.classList.remove('front'); el.classList.add('creator');
    el.replaceChildren(h('h2', { text: 'And what do you do?' }), h('div', { class: 'mirror still' }, headshot(who)),
      h('div', { class: 'choices' }, early ? null : h('p', { class: 'small', text: `Nobody had thought to ask ${who.name}. You're only asked once, and what you say moves your dice.` }), list, dice, info, told),
      h('div', { class: 'acts' }, h('button', { type: 'button', text: go, onclick: () => done(chosen) }), h('button', { type: 'button', class: 'quiet', text: 'Back', onclick: back })));
    closer = back; pager = null; el.scrollTop = 0; draw(); list.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  }
  function creator(el, done, back, draft = {}) {
    const roll = (n) => Math.floor(Math.random() * n), bare = { beard: 0.6, worn: 0.45 }; // most people have no beard, and a good many no hat
    const any = (r) => Object.fromEntries(Object.keys(BODY).map((k) => [k, Math.random() < (bare[k] || 0) ? 0 : roll(choices(k, r))]));
    const races = Object.keys(W.races); let chosen = draft.race || races[roll(races.length)], body = draft.body || any(chosen), turned = 0;
    const figure = h('canvas', { class: 'figure', width: 128, height: 160, role: 'img', 'aria-label': 'Your character, turning round' }), bust = h('div', { class: 'bust' });
    const info = h('div', { class: 'raceinfo' }), rows = h('div', { class: 'looks' });
    const grid = h('div', { class: 'races' }, Object.entries(W.races).map(([id, r]) => h('button', { type: 'button', 'data-r': id, text: r.name, onclick: () => { chosen = id; for (const k of Object.keys(body)) body[k] = Math.min(body[k], choices(k, id) - 1); draw(); } })));
    const paint = () => {
      const g = figure.getContext('2d'), n = reduced ? 0 : Math.floor(turned / 6) % 4, step = reduced ? 0 : [0, 1, 0, 2][turned % 4];
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, 128, 160); blitChar(g, heroLook(chosen, body, false), [0, 1, 3, 2][n], step, 32, 88, 4);
    };
    const change = (k, by) => { const n = choices(k, chosen); body[k] = (body[k] + by + n) % n; SND.fx('next'); draw(); };
    for (const k of Object.keys(BODY)) rows.append(h('button', { type: 'button', class: 'pick', 'data-pick': k, onclick: (e) => change(k, e.target.closest('.less') ? -1 : 1) }));
    const draw = () => {
      for (const b of grid.children) b.setAttribute('aria-pressed', b.dataset.r === chosen);
      for (const b of rows.children) {
        const k = b.dataset.pick, n = choices(k, chosen), at = body[k], list = BODY[k], one = Array.isArray(list) ? list[at] : null, hex = one ? one.hex : k === 'skin' ? list[chosen][at] : null;
        const word = one ? one.name : '';
        b.setAttribute('aria-label', `${LABELS[k]}: ${word || `${at + 1} of ${n}`}. Left and right change it.`);
        b.replaceChildren(h('span', { class: 'what', text: LABELS[k] }), h('span', { class: 'less', text: '\u2039' }),
          h('span', { class: 'is' }, hex ? h('i', { class: 'swatch', style: `background:${hex}` }) : null, word ? h('b', { text: word }) : h('span', { class: n > 8 ? 'pips many' : 'pips' }, Array.from({ length: n }, (_, i) => h('i', { class: i === at ? 'on' : '' })))), h('span', { class: 'more-of', text: '\u203a' }));
      }
      const r = W.races[chosen];
      info.replaceChildren(h('p', { text: r.blurb }),
        h('div', { class: 'stats' }, STATS.map((s) => h('div', { class: 'stat' }, sign(s), h('b', { text: 'd' + r.dice[s] })))),
        h('p', { class: 'small', text: r.abilities.length ? r.abilities.map((a) => W.abilities[a].name).join(', ') : 'No racial abilities.' }));
      bust.replaceChildren(headshot({ race: chosen, body })); paint();
    };
    const nameIn = h('input', { id: 'hero-name', type: 'text', maxlength: 16, autocomplete: 'off', placeholder: 'Stranger', 'aria-label': 'Your name' }); nameIn.value = draft.name || '';
    el.classList.remove('front'); el.classList.add('creator');
    el.replaceChildren(h('h2', { text: 'Who reads the Board?' }),
      h('div', { class: 'mirror' }, figure, bust, h('button', { type: 'button', text: 'Surprise me', onclick: () => { chosen = races[roll(races.length)]; body = any(chosen); SND.fx('rattle'); draw(); } })),
      h('div', { class: 'choices' }, h('label', { for: 'hero-name', text: 'Name' }), nameIn, grid, info, rows, h('p', { class: 'small', text: 'Your race sets your dice, to begin with. How you look changes nothing but how you look.' })),
      h('div', { class: 'acts' }, h('button', { type: 'button', text: 'Next', onclick: () => {
        const name = nameIn.value.trim().slice(0, 16), who = { name, race: chosen, body };
        askCalling(el, { ...who, flags: {} }, 'Walk into the square', (calling) => { elsewhere = false; S = KEEP.called(W, KEEP.fresh(W, name || 'Stranger', chosen, body), calling); done(); }, () => creator(el, done, back, who));
      } }), h('button', { type: 'button', class: 'quiet', text: 'Back', onclick: back })));
    closer = back; el.scrollTop = 0;
    pager = { show() {}, turn: (by) => { const b = document.activeElement.closest('.pick'); if (b) change(b.dataset.pick, by); else moveFocus(by); } };
    draw(); el.querySelector('[data-pick]').focus({ preventScroll: true });
    const tick = setInterval(() => { if (!figure.isConnected) return clearInterval(tick); turned++; paint(); }, 170);
  }
  function title(again) {
    mode = 'title'; S = null; troop = null; cur = maps.square; $('#hud').hidden = true;
    let saved = load(); news = null;
    const looks = () => { view = saved ? { hour: saved.clock % 24, weather: WX.at(saved.clock, maps.square), moon: moonNow(saved), bridged: !!saved.flags.bridged } : { moon: moonNow() }; };
    looks();
    SND.wake();
    openPanel('title', (el, done) => {
      const start = () => creator(el, done, () => front('new'));
      /** There is one save, so say who goes before anybody does. */
      const sure = () => {
        el.classList.remove('front', 'creator');
        el.replaceChildren(h('h2', { text: `And ${saved.name}?` }), h('div', { class: 'who' }, headshot(saved), h('p', { text: `${saved.name} the ${W.whatIs(saved)}. ${whereabouts(saved)} ${coin(saved.copper)}.` })),
          h('p', { text: `You can only have one adventurer at a time. If you make somebody new, ${saved.name} will be gone${SYNC.code() ? ' from all your devices' : ''}, and you can't get them back.` }),
          h('div', { class: 'acts' }, h('button', { type: 'button', 'data-first': true, text: `Keep ${saved.name}`, onclick: () => front('new') }), h('button', { type: 'button', class: 'quiet danger', text: 'Make somebody new', onclick: start })));
        closer = () => front('new'); el.querySelector('[data-first]').focus({ preventScroll: true });
      };
      // Another device may have carried on since. The page is up at once, and this puts it right when the server answers.
      let asked = null;
      const settle = (k, then) => {
        const go = (which) => { if (which === 'here') SYNC.keep(k); else SYNC.take(k); saved = load(); looks(); then(); };
        if (k.what === 'newer') go('there'); else if (k.what === 'both') { el.classList.remove('front', 'creator'); closer = null; pickSave(el, k.save, go); } else then();
      };
      const ask = () => { const mine = asked = SYNC.check(); mine.then((k) => { if (asked !== mine || !el.classList.contains('front') || el.hidden) return; asked = null; if (k.what === 'newer' || k.what === 'both') settle(k, () => front()); }); };
      const goOn = async (b) => {
        const mine = asked; asked = null; let k = null;
        if (mine) { b.disabled = true; b.querySelector('small').textContent = 'Fetching your game...'; k = await Promise.race([mine, new Promise((r) => setTimeout(r, 3000))]); if (!k) mine.then((late) => { if (late.what === 'newer' || late.what === 'both') { news = late; elsewhere = elsewhere || 'device'; } }); }
        settle(k || { what: 'none' }, () => { const on = () => { elsewhere = false; S = saved; done(); }; if (saved.calling) on(); else askCalling(el, saved, 'Carry on', (calling) => { KEEP.called(W, saved, calling); on(); }, () => { saved = load(); front('go'); }); });
      };
      /** You have played on another device, and have its code. */
      const enter = (given = '') => {
        el.classList.remove('front', 'creator'); asked = null;
        const own = SYNC.code(), note = h('p', { class: 'small', role: 'status' }), box = h('input', { id: 'code', type: 'text', maxlength: 12, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'baruda', 'aria-label': 'Your code' }), back = () => front('code');
        box.value = given;
        const fetchIt = async () => {
          const code = box.value.trim(); if (!code) return box.focus();
          go.disabled = true; note.textContent = 'Fetching your game...';
          const r = await SYNC.join(code); go.disabled = false;
          if (r === 'ok') { saved = load(); looks(); return front(); }
          note.textContent = r === 'wrong' ? 'Nobody has that code. It\'s six letters, and it\'s on your Sheet on the other device.' : r === 'slow' ? 'There have been too many wrong codes today. Try again tomorrow.' : 'The server isn\'t answering. Nothing has changed here. Try again in a minute.';
          box.focus();
        };
        const go = h('button', { type: 'button', text: 'Fetch my game', onclick: fetchIt });
        el.replaceChildren(h('h2', { text: 'Carry on from another device' }), h('p', { text: 'Your code is on the Sheet, on the device where you\'ve been playing.' }),
          ...(saved ? [h('p', { text: own ? `${saved.name} is on this device now. To come back to ${saved.name}, you'll need this code, so write it down: ${own}.` : `${saved.name} is on this device now, and will be replaced.` })] : []),
          h('div', { class: 'choices' }, h('label', { for: 'code', text: 'Code' }), box), h('div', { class: 'acts' }, go, h('button', { type: 'button', class: 'quiet', text: 'Back', onclick: back })), note);
        box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); fetchIt(); } });
        closer = back; box.focus({ preventScroll: true });
      };
      const front = (focus) => {
        el.classList.remove('creator'); el.classList.add('front'); closer = null; pager = null;
        el.replaceChildren(h('h1', { class: 'logo', text: 'Questing Time!' }),
        h('p', { class: 'kicker', text: 'A city that runs on magic, money and candy. Somebody has to clean up after the party.' }),
        h('div', { class: 'acts' },
          saved ? h('button', { type: 'button', class: 'go-on', 'data-k': 'go', onclick: (e) => goOn(e.currentTarget) }, headshot(saved), h('span', {}, `Continue as ${saved.name}`, h('small', { text: whereabouts(saved) }))) : null,
          h('button', { type: 'button', class: saved ? 'quiet' : '', 'data-k': 'new', text: 'New adventurer', onclick: () => (saved ? sure() : start()) })),
          KEEP.keeps() ? '' : h('p', { class: 'kicker', text: 'This browser isn\'t saving games. Yours will be gone when you close the page.' }),
          h('div', { class: 'acts more' }, SYNC.state() === 'off' ? null : h('button', { type: 'button', class: 'quiet', 'data-k': 'code', text: 'I have a code', onclick: () => enter() }), h('button', { type: 'button', class: 'quiet', 'data-k': 'help', text: 'How to play', onclick: help }), soundSwitch(front), APP ? null : fullSwitch(front), installSwitch()));
        if (focus) el.querySelector(`[data-k="${focus}"]`).focus({ preventScroll: true });
      };
      const help = () => { el.classList.remove('front'); el.replaceChildren(h('h2', { text: 'How to play' }), ...howTo(), ...credits(), h('p', { class: 'small', text: `Current to ${W.asOf.label}.` }), h('div', { class: 'acts' }, h('button', { type: 'button', text: 'Back', onclick: () => front('help') }))); refocus(); };
      const given = /^#([a-z]{6})$/.exec(location.hash); // the link from the Sheet. It is taken out of the address, so that nobody shares it by accident
      if (given) history.replaceState(null, '', location.pathname + location.search);
      if (again && saved) sure(); else if (given && given[1] !== SYNC.code()) enter(given[1]); else { front(); ask(); }
    }).then(begin);
  }
  /** Where a save puts you. save.js sees to anybody inside a wall. This is for a map redrawn so that there is no way out of where you were. */
  function footing(mapId, x, y) {
    const m = maps[mapId], open = (a, b) => { const c = cell(m, a, b); return c && !solid(c); }, outs = Object.keys(m.warps || {});
    const flood = (from) => { const seen = new Set(from), q = [...from]; while (q.length) { const [a, b] = q.shift().split(',').map(Number); for (const [i, j] of DIRS) { const k = `${a + i},${b + j}`; if (!seen.has(k) && open(a + i, b + j)) { seen.add(k); q.push(k); } } } return seen; };
    if (!outs.length || (open(x, y) && [...flood([`${x},${y}`])].some((k) => m.warps[k]))) return { x, y };
    const near = [...flood(outs)].filter((k) => !m.warps[k]).map((k) => k.split(',').map(Number)).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
    return near ? { x: near[0], y: near[1] } : { x, y };
  }
  function begin() {
    drawMoonChip();
    mode = 'world'; $('#hud').hidden = false;
    muster(); delete S.flags.pianoUp; // it was put down when the page was
    const at = footing(S.map, S.x, S.y);
    placePlayer(S.map, at.x, at.y, S.dir);
    refreshHud(); save(); SYNC.push(); if (SYNC.behind()) catchUpWithSelf();
    if (!S.flags.started) {
      // It begins with the train that you came on. Then there is a flyer on your face.
      const id = Object.keys(SCENES).find((k) => SCENES[k].opening), job = SCENES[id].flyer;
      script([
        () => screening(id), { do: () => { S.flags.started = true; S.flags.byTurnip = true; save(); } }, () => found(job),
        () => (S.quests[job] ? [{ who: '', say: 'That\'s your first job. Your Sheet has a list of your jobs, and it tells you where to go for each one.' }, { who: '', say: 'There are more jobs on the Questing Board, in the middle of the square. You can take as many as you like.' }]
          : [{ who: '', say: 'You pin it back on the Questing Board, in the middle of the square. There are plenty of other jobs on it.' }]),
        ...W.hail,
      ]);
    }
  }

  // ================================================================= moon
  // Mechanics: the Moon Dice. d12 for the sign, d4 for the phase, once a night.
  const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const GIVES = ['Vigour, appetite, nerve.', 'One band of Health back.', 'Two answers to one question, both true.', 'Memory.', 'Presence.', 'Precision.', 'Balance.', 'A secret.', 'Direction.', 'Endurance.', 'Detachment.', 'Dissolution.'];
  const PHASES = ['New', 'Waxing', 'Full', 'Waning'];
  const realNight = () => { const hr = new Date().getHours(); return hr >= 19 || hr < 6; };
  /** Tonight's moon: one roll for each night of your own journey, or for each real night on the title page. */
  function moonNow(S0 = S) {
    const r = rngFrom(hash(S0 ? `moon-${Math.floor((S0.clock - 6) / 24)}` : `moon-${new Date().toDateString()}`));
    const sign = Math.floor(r() * 12), rolled = Math.floor(r() * 4), here = S0 && W.maps[S0.map].moon, phase = here != null ? here : rolled;
    return { phase, text: `${PHASES[phase]} moon in ${SIGNS[sign]}`, gives: `The moon gives: ${GIVES[sign]}` };
  }
  function drawMoonChip() {
    const c = $('#moon-ico'), g = c.getContext('2d'), moon = moonNow();
    g.clearRect(0, 0, 12, 12);
    blob(g, 5.5, 5.5, 5, 5, (x) => {
      if (moon.phase === 0) return '#4a4266';
      if (moon.phase === 2) return '#fdf6d8';
      return (moon.phase === 1 ? x > 5 : x < 6) ? '#fdf6d8' : '#4a4266';
    });
    $('#moon-text').textContent = moon.text; $('#moon').title = moon.text;
  }

  // ================================================================ sound
  /** Tell sound.js where we are. Cheap, and it only acts on a change, so the frame loop calls it. */
  function soundScene() {
    SND.weather(weatherNow());
    const near = cur && cur.near;
    const ask = { near: !!(S && near && Math.hypot(P.x - near[0], P.y - near[1]) < near[2]), night: S ? CHART.isNight(S.clock) : realNight(), flags: S ? S.flags : {}, quests: S ? S.quests : {}, race: S ? S.race : null, table: livelyNow() };
    if (mode === 'title') return SND.scene('title', 'fields', { ...ask, night: view.hour != null && CHART.isNight(view.hour) });
    if (mode === 'battle') return SND.scene(bat.f.def.music || 'fight', cur.amb, ask);
    if (film && film.t < film.P.now) { const N = FILM.at(film.P, film.t); return SND.scene(N.music, N.amb, { ...ask, near: false }); }
    SND.scene(cur.music, mode === 'map' ? 'paper' : cur.amb, ask);
  }

  // ============================================================= presence
  // Whoever else is in the world right now. here.js finds them, and nothing is kept.
  const peers = new Map(), me = { em: null, n: Math.floor(Math.random() * 1e5), words: [], chits: [], typing: false };
  let room = null, lastSent = '';
  function announce() {
    if (!room) return;
    if (!S || mode === 'title') { if (lastSent) { lastSent = ''; room.leave(); } return; }
    if (!troop) muster();
    const p = { m: S.map, x: P.x, y: P.y, d: P.dir, n: S.name, r: S.race, k: S.kit, o: S.body, b: mode === 'battle' ? 1 : 0, g: ring && ringSeat !== null ? ring.state().mine : 0, e: me.em ? [me.em.kind, me.n] : 0 };
    if (me.words.length) p.w = me.words.map((k) => [k.n, k.text]);
    if (me.typing) p.t = 1;
    if (me.chits.length) p.c = me.chits.map((k) => [k.n, k.text]);
    troop.time(S.clock); p.u = troop.claim();
    if (match) p.a = [...match.b.claim(), match.kind];
    if (mySeat() !== null) p.f = feast.claim();
    if (me.deal) p.s = me.deal;
    const key = JSON.stringify(p);
    if (key === lastSent) return;
    lastSent = key;
    room.tell(p);
  }
  // What you can do at another player: a picture over your head. `api/here.mjs` has the same list. For words, see `chat`.
  const EMOTES = [['wave', 'Wave', 'waves', 'waves at you'], ['bow', 'Bow', 'bows', 'bows to you'], ['laugh', 'Laugh', 'laughs', 'laughs with you'], ['dance', 'Dance', 'dances', 'dances with you'],
    ['point', 'Point', 'points', 'points at you'], ['sweet', 'Offer a sweet', 'holds out a sweet', 'offers you a sweet']];
  const SHOWN = 4000, showing = (em) => (em && performance.now() - em.at < SHOWN ? em : null);
  const says = (kind) => EMOTES.find(([k]) => k === kind);
  /** The one you are facing, or standing on. They do not get in your way, so it could be either. */
  const facing = () => [...peers.values()].find((p) => p.m === S.map && !p.b && ((p.x === P.x + DIRS[P.dir][0] && p.y === P.y + DIRS[P.dir][1]) || (p.x === P.x && p.y === P.y)));
  async function greet(p) {
    const some = [...peers.values()].some((q) => q.m === S.map), mates = troop ? troop.men().map(mate).filter((q) => q && q.m !== S.map) : [], mine = p && p.u && troop.has(p.u[0]);
    if (busy || mode !== 'world' || !(peers.size || (troop && troop.band()))) return;
    busy = true; letGo(); let join = null, talk = false, go = null, swap = false, post = false;
    try {
      showFace(p ? heroLook(p.r, p.o, false) : null);
      dlgWho.textContent = p ? p.n : ''; dlgWho.hidden = !p; narrated(true); dlgText.textContent = mine ? 'You\'ve set out together.' : p ? 'Somebody else who is playing.' : peers.size ? about() : `You've set out with ${listed(troop.men().map(mateName))}.`;
      const o = await choose([...(p ? [] : mates.map((q) => ({ label: `Go to ${q.n} (${W.maps[q.m].name})`, go: q.u[0] }))), ...(p && p.g && BAG.PLACES[S.map] ? [{ label: 'Join in with the bean bag', join: BAG.PLACES[S.map].use }] : []), ...(canJoin(p) ? [{ label: W.joins[canJoin(p)].label.replace('{n}', p.n), join: canJoin(p) }] : []), ...(p && p.plate && S.map === 'block' ? [{ label: 'Sit down at the table', join: 'feasttable' }] : []), ...(p && p.quiet ? [] : p ? [{ label: 'Say something', talk: true }] : []), ...(p && p.u && !p.quiet ? [{ label: 'Trade', swap: true }] : []), ...(p && p.u && !p.quiet && !mine ? [{ label: 'Set out together', ask: true }] : []), ...(peers.size ? [{ label: 'Send a chit to everybody', post: true }] : []), ...(!some ? [] : EMOTES).map(([kind, label]) => ({ kind, label })),
        ...(p ? [{ label: p.quiet ? 'Listen to them again' : 'Stop listening to them', hush: true }] : []), ...(mine || (!p && troop.band() && troop.men().length) ? [{ label: troop.men().length > 1 ? 'Leave the others, and go your own way' : 'Go your own way', part: true }] : []), { label: 'Never mind' }]);
      go = o.go; if (o.ask) { troop.invite(p.u[0], performance.now()); toast(`You've asked ${p.n} to set out with you.`); }
      if (o.part) { const n = listed(troop.men().map(mateName)); troop.part(performance.now()); toast(`You and ${n} have gone your own ways. It's still ${dayAt(S.clock)}, for you.`); }
      join = o.join; talk = !!o.talk; swap = !!o.swap; post = !!o.post;
      if (o.hush) { const on = !p.quiet, id = p.id; if (on) hushed.add(id); else hushed.delete(id); const q = peers.get(id); if (q) { q.quiet = on; q.say = null; } toast(on ? `You won't see what ${p.n} says until you listen to them again.` : `You can see what ${p.n} says again.`); }
      if (o.kind) { me.n = (me.n + 1) % 1e6; me.em = { kind: o.kind, at: performance.now() }; SND.fx('em-' + o.kind); }
    } finally { dlg.hidden = true; focusBox = null; busy = false; announce(); }
    if (post) return writeChit();
    if (talk) return chat(p.id);
    if (swap) return p.s && p.s[1] !== troop.tag() && p.s[4] < TRADE.DONE ? toast(`${p.n} is trading with somebody else at the moment.`) : swapWith(p.u[0]);
    if (go) return follow(go);
    if (join && W.sides[join]) return script([{ help: join }]);
    if (join) script(W.uses[join === 'greater' ? 'plugjoin' : join], W.npcs.find((n) => n.id === { beanbag: 'tibb', squarebag: 'posy', mixed: 'fillibus', haul: 'barrow' }[join]));
  }
  /** Who else is playing, and where, in words. */
  function about() {
    const all = [...peers.values()], here2 = all.filter((q) => q.m === S.map), away = all.filter((q) => q.m !== S.map);
    const said = away.slice(0, 6).map((q) => `${q.n} is at: ${W.maps[q.m].name}.`);
    if (away.length > 6) said.push(`${away.length - 6} more are somewhere else.`);
    return [here2.length ? `${listed(here2.length > 6 ? [...here2.slice(0, 6).map((q) => q.n), `${here2.length - 6} more`] : here2.map((q) => q.n))} ${here2.length === 1 ? 'is' : 'are'} here, and can see you.` : '', ...said].filter(Boolean).join(' ');
  }
  // ------------------------------------------------------ setting out together
  // company.js knows who is in it, and what time it is. This part asks you, tells you, and takes you after them.
  const dayAt = (c) => `day ${CHART.dayOf(c)}, ${CHART.partOf(c)}`;
  let joinedAt = -1e9, troop = null, wants = []; // your company, and what there is to ask you when you have a moment
  const names = new Map(), mate = (tag) => [...peers.values()].find((q) => q.u && q.u[0] === tag), mateName = (tag) => { const q = mate(tag); if (q) names.set(tag, q.n); return names.get(tag) || 'Somebody'; };
  const TROOP = () => `qt-band-${S.seed}`; // so that loading the page again does not part you
  function muster() {
    let from = {}; try { from = JSON.parse(sessionStorage.getItem(TROOP())) || {}; } catch (e) { /* a private window */ }
    if (!(Date.now() - from.at < 20 * 60000)) from = {};
    wants = []; troop = COMPANY.company({ tag: from.tag, band: from.band, on: troopNews, tell: ([tag, band]) => { try { sessionStorage.setItem(TROOP(), JSON.stringify({ tag, band, at: Date.now() })); } catch (e) { /* a private window */ } if (troop) announce(); } });
    troop.time(S.clock);
  }
  function troopNews(what, tag) {
    const n = mateName(tag);
    if (what === 'asked') { if (!mate(tag) || mate(tag).quiet) troop.answer(tag, false, performance.now()); else { SND.fx('joined'); wants.push({ ask: tag }); } }
    if (what === 'together') { SND.fx('joined'); wants = wants.filter((k) => k.ask !== tag); joinedAt = performance.now(); toast(`You and ${n} have set out together. You're sharing a clock now: it's ${dayAt(troop.time(S.clock))}.`); }
    if (what === 'no') toast(`${n} can't set out with you just now.`);
    if (what === 'silent') toast(`${n} hasn't answered. You can ask them again.`);
    if (what === 'full') toast(`Only ${COMPANY.MOST} people can set out together.`);
    if (what === 'parted') toast(`${n} has gone their own way.`);
    if (what === 'away') toast(`${n} has stopped playing for now. If they come back, you'll still be together.`);
    if (what === 'back') toast(`${n} is back. You're still together.`);
  }
  /** Can you get to a map by yourself? You have been there, or could walk to it from here as things are now. */
  function canReach(to) {
    if (S.been[to]) return true;
    const seen = new Set(), q = [[S.map, S.x, S.y]];
    while (q.length) {
      const [m, x, y] = q.pop(), k = `${m} ${x},${y}`; if (seen.has(k)) continue; seen.add(k);
      if (m === to) return true;
      const wp = (maps[m].warps || {})[`${x},${y}`]; if (wp && (m !== S.map || x !== S.x || y !== S.y)) { q.push([wp.to, wp.x, wp.y]); continue; }
      for (const [i, j] of DIRS) if (!solid(cell(maps[m], x + i, y + j))) q.push([m, x + i, y + j]);
    }
    return false;
  }
  const far = (a, b) => placeOf(a) !== placeOf(b) && CHART.km(at(placeOf(a)), at(placeOf(b))) >= 1;
  /** Somebody you set out with has gone to another map. */
  function mateMoved(q, from) {
    if (!S || !troop || !troop.has(q.u[0]) || !far(from, q.m) || S.map === q.m || placeOf(S.map) !== placeOf(from)) return;
    if (canReach(q.m)) wants = [...wants.filter((k) => k.go !== q.u[0]), { go: q.u[0] }]; else toast(`${q.n} has gone to ${W.maps[q.m].name}. You don't know a way there yet.`);
  }
  /** Go after them. The time it takes has gone by already, because they have done the walking. */
  async function follow(tag) {
    const q = mate(tag); if (!q || busy || mode !== 'world') return;
    if (q.m === S.map) return;
    if (!canReach(q.m)) return toast(`${q.n} is at: ${W.maps[q.m].name}. You don't know a way there yet, so you'll have to find one by yourself first.`);
    const m = maps[q.m], spot = [...DIRS.map(([i, j]) => [q.x + i, q.y + j]), [q.x, q.y]].find(([x, y]) => !solid(cell(m, x, y)) && !(m.warps || {})[`${x},${y}`] && !m.npcs.some((n) => here(n) && n.x === x && n.y === y)) || [q.x, q.y], on = footing(q.m, ...spot);
    catchUp(); await warp({ to: q.m, ...on, dir: q.x > on.x ? 1 : q.x < on.x ? 2 : q.y < on.y ? 3 : 0, free: true, travel: far(S.map, q.m) ? `You go with ${q.n} to ${W.maps[q.m].name}.` : '' });
  }
  /** The company's clock, if it is ahead of yours. */
  function catchUp(tell) {
    const was = S.clock, now2 = troop.time(was); if (now2 === was) return;
    skip(now2); goIn(); drawMoonChip(); refreshHud(); save();
    if (tell && now2 - was >= 1 && performance.now() - joinedAt > 6000) { const q = troop.men().map(mate).find((k) => k && k.u[3] / 100 >= now2 - 0.02); toast(`Time has gone by for you and ${q ? q.n : 'the others'}. It's ${dayAt(now2)}.`); }
  }
  /** When you are standing about with nothing to do. True if there was something to ask you. */
  function troopTick() {
    if (!troop) return false;
    troop.tick(performance.now());
    const next = wants.shift();
    if (next && next.swap) { const q = mate(next.swap); if (q && TRADE.asks(q.s, troop.tag())) { swapAsked(q); return true; } return false; }
    if (next && next.ask) { const q = mate(next.ask); if (q && q.u[2] === troop.tag()) { asked(q); return true; } return false; }
    catchUp(!next);
    if (next) { const q = mate(next.go); if (q && troop.has(next.go) && q.m !== S.map) { setOut(q); return true; } }
    return false;
  }
  /** Put something to you, about another player. Gives back whether you said yes. */
  async function putTo(q, text, yes, no) {
    busy = true; letGo();
    try { showFace(heroLook(q.r, q.o, false)); dlgWho.textContent = q.n; dlgWho.hidden = false; narrated(true); dlgText.textContent = text; return !!(await choose([{ label: yes, yes: true }, { label: no }])).yes; } finally { dlg.hidden = true; focusBox = null; busy = false; }
  }
  async function asked(q) {
    const tag = q.u[0], gap = q.u[3] / 100 - S.clock;
    const yes = await putTo(q, `${q.n} is asking you to set out together. You'd share a clock, and when one of you goes somewhere, the other can go too.${gap >= 1 ? ` It's ${dayAt(q.u[3] / 100)} for them, so it would be for you as well.` : ''}`, `Set out with ${q.n}`, 'Not now');
    troop.answer(tag, yes, performance.now()); announce();
  }
  async function setOut(q) {
    const tag = q.u[0], yes = await putTo(q, `${q.n} has set out for ${W.maps[q.m].name}. Do you want to go with them?`, `Go with ${q.n}`, 'Stay here');
    if (yes) follow(tag); else toast(`You can go to ${q.n} later. ${matchMedia('(pointer: coarse)').matches ? 'Tap the number of players at the top.' : 'Press E.'}`);
  }

  // ------------------------------------------------------ trading
  // trade.js makes sure that nothing is lost. This part has the panel, and says what may be traded: never anything for a job, or a keepsake, or a friend.
  const TRADED = ['gear', 'weapon', 'candy', 'card'], tradeable = (id) => Object.hasOwn(W.items, id) && TRADED.includes(W.items[id].kind);
  const swapClean = (c) => { const k = TRADE.clean(c); return k && k[6].every(tradeable) ? k : null; };
  const callers = new Set(); // whoever is asking you, once you have been told
  let deal = null, dealing = 0; // the trade you are in, and what stops you talking about the last one
  function dealSay(c, ms) { clearTimeout(dealing); me.deal = c; if (ms) dealing = setTimeout(() => { me.deal = null; announce(); }, ms); announce(); }
  function swapNews() {
    if (!S || !troop || mode === 'title') return;
    const now2 = performance.now();
    if (deal) deal.b.hear([...peers.values()].map((q) => q.s), now2);
    for (const q of peers.values()) {
      const tag = q.u && q.u[0]; if (!tag) continue;
      if (!TRADE.asks(q.s, troop.tag())) { callers.delete(tag); continue; }
      if (callers.has(tag) || (deal && deal.tag === tag)) continue;
      callers.add(tag);
      if (q.quiet) { if (!deal) dealSay(TRADE.refuse(q.s), 8000); } else { SND.fx('joined'); wants.push({ swap: tag }); }
    }
  }
  async function swapAsked(q) {
    const tag = q.u[0], yes = await putTo(q, `${q.n} wants to trade with you. You each choose what to give, and nothing changes hands until you've both said yes.`, `Trade with ${q.n}`, 'Not now'), now2 = mate(tag);
    if (!now2 || !TRADE.asks(now2.s, troop.tag())) { if (yes) toast(`${q.n} has stopped asking.`); return; }
    if (yes) swapWith(tag); else dealSay(TRADE.refuse(now2.s), 8000);
  }
  const nameOf = (id) => { const n = W.items[id].name; return typeof n === 'function' ? n(S) : n; };
  /** What is in one side of a trade, in words. */
  const inWords = ({ copper, things }) => listed([...(copper ? [coin(copper)] : []), ...[...new Set(things)].map((id) => { const n = things.filter((k) => k === id).length; return nameOf(id) + (n > 1 ? ` ×${n}` : ''); })]) || 'nothing';
  async function swapWith(tag) {
    if (busy || mode !== 'world' || deal) return;
    busy = true; letGo(); callers.add(tag);
    const n = mateName(tag); let draw = () => {}, copper = 0, things = [], changed = 0, moved = false; // `moved`: they changed it after you said yes
    const b = TRADE.trade({ tag: troop.tag(), them: tag, t: performance.now(), tell: (c) => dealSay(c), on: (what) => {
      if (what === 'got') { const g = b.got(); S.copper += g.copper; for (const id of g.things) { S.items[id] = (S.items[id] || 0) + 1; learn(W.items[id].learn); } save(); }
      if (what === 'done') { const g = b.gave(); S.copper = Math.max(0, S.copper - g.copper); for (const id of g.things) S.items[id] = Math.max(0, (S.items[id] || 0) - 1); save(); refreshHud(); SND.fx('coin'); }
      if (what === 'kept') refreshHud();
      if (what === 'offer' || what === 'changed') { changed = performance.now(); moved = moved || what === 'changed'; }
      if (what === 'here' || what === 'yes') SND.fx('pick');
      draw();
    } });
    deal = { b, tag }; b.tick(performance.now());
    const beat = setInterval(() => b.tick(performance.now()), 1000);
    const OVER = {
      done: () => `It's done. You gave ${n}: ${inWords(b.gave())}. ${n} gave you: ${inWords(b.got())}.`,
      kept: () => `${n} dropped out before it was finished. You've got what they gave you (${inWords(b.got())}), and you've still got what you gave.`,
      no: () => `${n} doesn't want to trade just now.`, silent: () => `${n} hasn't answered. You can ask them again.`, gone: () => `${n} has called it off. Nothing has changed hands.`,
    };
    try {
      await openPanel('shop swap', (el, done, onClose) => {
        const leave = () => { if (b.over()) return done(); if (b.off(performance.now())) { done(); toast('You\'ve called it off. Nothing has changed hands.'); } }; // once you have shaken hands, it is too late
        onClose(leave);
        const offer = () => { moved = false; b.offer(copper, things); draw(); };
        const chip = (id, more, on, label) => { const bits = [W.items[id].card ? picture(id) : null, h('span', { text: nameOf(id) + more })].filter(Boolean); return on ? h('button', { type: 'button', class: 'quiet', 'data-k': `${label}${id}`, 'aria-label': `${label} ${nameOf(id)}`, onclick: on }, ...bits) : h('span', { class: 'chip' }, ...bits); };
        const many = (list, make) => [...new Set(list)].map((id) => make(id, list.filter((k) => k === id).length));
        draw = () => {
          const kept = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.k : null, t = b.theirs(), step = b.step(), over = b.over();
          if (over) {
            el.replaceChildren(topbar(`Trading with ${n}`, done), h('p', { role: 'status', text: OVER[over]() }), h('div', { class: 'acts' }, h('button', { type: 'button', 'data-first': '', text: 'Close', onclick: () => done() })));
            return refocus();
          }
          const fixed = step >= TRADE.SHAKE, empty = !copper && !things.length && !(t && (t.copper || t.things.length)), left = (id) => S.items[id] - things.filter((k) => k === id).length;
          const mine = Object.keys(W.items).filter((id) => has(id) && tradeable(id) && left(id) > 0);
          const say = fixed ? 'You\'ve both said yes. Everything is changing hands.' : !t ? `Waiting for ${n} to answer. You can choose what to give while you wait.` : step === TRADE.YES ? `You've said yes. Waiting for ${n} to say yes as well.` : moved ? `${n} has changed what they're giving, so your yes doesn't count any more. Have another look.` : t.yes ? `${n} has said yes to this. If you say yes too, it's done.` : 'Choose what you\'ll give. Nothing changes hands until you\'ve both said yes.';
          const by = (c) => h('button', { type: 'button', class: 'quiet', 'data-k': `c${c}`, disabled: fixed || copper + c < 0 || copper + c > Math.min(S.copper, TRADE.COPPER), 'aria-label': `${Math.abs(c)} copper ${c > 0 ? 'more' : 'less'}`, text: `${c > 0 ? '+' : '−'}${Math.abs(c)}`, onclick: () => { copper += c; offer(); } });
          el.replaceChildren(topbar(`Trading with ${n}`, leave), h('p', { class: 'tip', role: 'status', text: say }),
            h('div', { class: 'sides' },
              h('div', { class: step >= TRADE.YES ? 'yes' : '' }, h('h3', { text: 'You give' }), h('div', { class: 'chips' }, copper ? h('span', { class: 'chip', text: coin(copper) }) : null, ...many(things, (id, k) => chip(id, k > 1 ? ` ×${k}` : '', fixed ? null : () => { things.splice(things.indexOf(id), 1); offer(); }, 'Take back')), copper || things.length ? null : h('span', { text: 'Nothing yet.' }))),
              h('div', { class: t && t.yes ? 'yes' : '' }, h('h3', { text: `${n} gives` }), h('div', { class: 'chips' }, t && t.copper ? h('span', { class: 'chip', text: coin(t.copper) }) : null, ...many(t ? t.things : [], (id, k) => chip(id, `${k > 1 ? ` ×${k}` : ''}${has(id) ? '' : ' (new to you)'}`)), t && (t.copper || t.things.length) ? null : h('span', { text: 'Nothing yet.' })))),
            h('div', { class: 'acts' }, step === TRADE.YES ? h('button', { type: 'button', 'data-k': 'yes', text: 'Wait, let me think', onclick: () => { b.wait(); draw(); } })
              : h('button', { type: 'button', 'data-k': 'yes', disabled: fixed || !t || empty, text: 'Say yes to this', onclick: () => { if (performance.now() - changed < 700) return; moved = false; b.yes(); SND.fx('pick'); draw(); } }), h('button', { type: 'button', class: 'quiet', 'data-k': 'off', disabled: fixed, text: 'Call it off', onclick: leave })),
            h('h3', { text: `Give some money (you have ${coin(S.copper)})` }), h('div', { class: 'acts coins' }, [-100, -10, -1, 1, 10, 100].map(by)),
            h('h3', { text: 'What you could give' }), h('div', { class: 'chips' }, ...mine.map((id) => { const c = chip(id, left(id) > 1 ? ` ×${left(id)}` : '', () => { things.push(id); offer(); }, 'Give'); c.disabled = fixed || things.length >= TRADE.MOST; return c; }), mine.length ? null : h('span', { text: 'You\'ve got nothing to trade but copper. The General Store sells picture cards, in packets of sweets.' })));
          const f = kept && el.querySelector(`[data-k="${kept}"]:not([disabled])`); if (f) f.focus({ preventScroll: true }); else if (kept !== null) refocus();
        };
        draw();
      });
    } finally { clearInterval(beat); deal = null; busy = false; dealSay(me.deal, 25000); }
  }
  // ------------------------------------------------------ picture cards
  const pictures = {};
  /** A card's picture, from its letters. */
  function picture(id) {
    if (!pictures[id]) {
      const c = document.createElement('canvas'), g = c.getContext('2d'), k = W.cards.set.find((q) => q.id === id); c.width = 16; c.height = 10;
      k.art.split('/').forEach((row, y) => [...row].forEach((p, x) => { g.fillStyle = W.cards.paint[p]; g.fillRect(x, y, 1, 1); }));
      pictures[id] = c.toDataURL();
    }
    return h('img', { class: 'pic', src: pictures[id], alt: '' });
  }
  /** The twelve in the packets: how many of them you have, which you could spare, and which you lack. */
  function cardsNow() {
    const all = W.cards.set.slice(0, 12).map((c) => c.id);
    return { all, have: all.filter(has).length, missing: all.filter((id) => !has(id)), spare: all.flatMap((id) => Array(Math.max(0, (S.items[id] || 0) - 1)).fill(id)) };
  }

  // Talking: you type, and it shows in a bubble over your head, for anybody on the same map. Nothing is kept.
  // `me.words` are the last few things you said, each until everybody has had time to hear it.
  const hushed = new Set(); // whoever you have stopped listening to, until you close the page
  const chatBox = $('#chat'), chatText = $('#chat-text'), chatLog = $('#chat-log');
  let chatting = null, mySay = null; // who you are talking to, and the bubble over you
  const HEARD = 8000, EAR = 2; // how long words are passed on, and how many steps away people can be
  const playerVoice = (name, look) => VOICE.who(hash(name), look.size);
  const inEar = (q) => q.m === S.map && ((q.plate && mySeat() !== null) || Math.max(Math.abs(q.x - P.x), Math.abs(q.y - P.y)) <= EAR);
  const bubble = (text) => ({ text, at: performance.now(), until: performance.now() + timeFor(text) + 2500 });
  function chatNote(who, text) {
    chatLog.append(who ? h('p', {}, h('b', { text: `${who}: ` }), text) : h('p', { class: 'note', text }));
    while (chatLog.children.length > 30) chatLog.firstChild.remove();
    chatLog.scrollTop = chatLog.scrollHeight;
  }
  // Chits: a line to everybody who is playing, on any map. It flies in on a piece of paper, and waits until they have a hand free to catch it.
  // `me.chits` are the last ones you sent, each until everybody has asked. They ask at least every five seconds.
  const FLIES = 15000, DRIES = 10000, STALE = 10 * 60000, chitBox = $('#chit'), caught = new Set();
  let post = [], chitUp = null, sentAt = -1e9, pigeonhole = []; // what is waiting to be read, what is being read, and the last few that came and went
  const keepChit = (who, text) => { pigeonhole = [...pigeonhole, { who, text }].slice(-8); };
  function writeChit() {
    if (busy || mode !== 'world') return null;
    if (!room || !peers.size) return toast('Nobody else is playing just now, so there\'s nobody to send a chit to.');
    busy = true; letGo(); chatting = 'chit'; chatBox.classList.remove('high'); chatBox.classList.add('post');
    $('#chat-who').textContent = 'A chit to everybody'; chatText.value = ''; chatText.placeholder = 'Write your chit'; chatText.setAttribute('aria-label', 'What your chit says'); $('#chat-send').textContent = 'Send it';
    chatLog.replaceChildren(); for (const k of pigeonhole) chatNote(k.who, k.text);
    chatNote('', 'It flies to everybody who\'s playing now, wherever they are.');
    chatBox.hidden = false; chatText.focus({ preventScroll: true });
    return new Promise((res) => {
      closer = () => { chatBox.hidden = true; chatBox.classList.remove('post'); chatting = null; closer = null; busy = false; chatText.blur(); chatText.placeholder = 'Say something'; chatText.setAttribute('aria-label', 'What you say'); $('#chat-send').textContent = 'Say it'; res(); };
    });
  }
  function sendChit() {
    const text = HERE.plain(chatText.value), t = performance.now();
    if (!text) return;
    if (!room || !peers.size) return chatNote('', 'Nobody else is playing just now, so there\'s nobody to catch it.');
    if (t - sentAt < DRIES) return chatNote('', 'The ink on your last chit is still wet. Give it a few seconds.');
    const c = { n: me.n = (me.n + 1) % 1e6, text }, n = peers.size;
    sentAt = t; me.chits = [...me.chits, c].slice(-2); keepChit('You', text); tally('chits'); SND.fx('tube');
    setTimeout(() => { me.chits = me.chits.filter((k) => k !== c); announce(); }, FLIES);
    closer(); announce(); save(); toast(`Your chit folds itself up and flies off to ${n === 1 ? [...peers.values()][0].n : `${n} other players`}.`);
  }
  /** Whatever chits somebody has sent that you have not caught yet. */
  function catchChits(q, id) {
    for (const [n, text] of (Array.isArray(q.c) ? q.c.slice(-2) : []).filter((k) => Array.isArray(k) && Number.isInteger(k[0])).map(([n, s]) => [n, HERE.plain(s)])) {
      const key = `${id} ${n}`; if (!text || caught.has(key)) continue;
      caught.add(key); const who = String(q.n || 'Stranger').slice(0, 16);
      keepChit(who, text); post = [...post, { who, text, at: performance.now(), up: 0 }].slice(-6);
      if (chatting === 'chit') chatNote(who, text);
    }
  }
  function showChits(dt) {
    const t = performance.now(); if (mode === 'title') post = [];
    post = post.filter((k) => k === chitUp || t - k.at < STALE);
    const free = ['map', 'bag', 'table', 'haul'].includes(mode) || (mode === 'world' && !busy), k = free && dlg.hidden && !$('#veil').classList.contains('on') ? post[0] || null : null;
    if (k && k === chitUp) { k.up += dt * 1000; if (k.up > timeFor(k.text) + 3000) { post.shift(); chitUp = null; chitBox.hidden = true; } return; }
    if (k === chitUp) return;
    chitUp = k; chitBox.hidden = !k;
    if (k) { k.up = 0; SND.fx('tube'); chitBox.replaceChildren(h('small', { text: `A chit from ${k.who}` }), h('p', { text: k.text })); chitBox.classList.remove('in'); void chitBox.offsetWidth; chitBox.classList.add('in'); }
  }
  chitBox.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (chitUp) chitUp.up = Infinity; }); // out of the way
  function typing(on) { if (me.typing !== on) { me.typing = on; announce(); } }
  function chat(id) {
    const p = peers.get(id), table = !id && mySeat() !== null, before = closer; // with nobody in particular, it is the whole table
    if (!table && (!p || busy || mode !== 'world')) return null;
    busy = true; letGo(); chatting = id || 'table'; chatBox.classList.toggle('high', table);
    $('#chat-who').textContent = table ? 'Everybody at the table' : p.n; chatLog.replaceChildren(); chatText.value = '';
    if (table) chatNote('', 'Anybody on this map can see what you say.');
    else if (p.say) chatNote(p.n, p.say.text); else chatNote('', 'Anybody on this map can see what you say.');
    if (p) notes = notes.filter((n) => !n.text.startsWith(`${p.n} is talking to you.`));
    chatBox.hidden = false; chatText.focus({ preventScroll: true });
    return new Promise((res) => {
      closer = () => { chatBox.hidden = true; chatting = null; closer = table ? before : null; busy = table; chatText.blur(); typing(false); if (table && !panel.hidden) refocus(); res(); };
    });
  }
  function sayIt() {
    if (chatting === 'chit') return sendChit();
    const text = HERE.plain(chatText.value);
    if (!text) return;
    if (mySeat() === null && (!room || ![...peers.values()].some(inEar))) return chatNote('', 'There\'s nobody near enough to hear you.');
    const w = { n: me.n = (me.n + 1) % 1e6, text };
    me.words = [...me.words, w].slice(-3); me.em = null; mySay = bubble(text); chatText.value = ''; me.typing = false;
    chatNote('You', text); SND.speak(text, playerVoice(S.name, myLook()), { room: 1.2 }); announce();
    setTimeout(() => { me.words = me.words.filter((k) => k !== w); announce(); }, HEARD);
  }
  chatBox.addEventListener('submit', (e) => { e.preventDefault(); sayIt(); });
  chatText.addEventListener('input', () => { if (chatting !== 'chit') typing(!!chatText.value.trim()); });
  chatText.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && closer) { e.preventDefault(); closer(); } });
  $('#chat-shut').addEventListener('click', () => { if (closer) closer(); });
  /** Somebody said something. `id` is who, and `q` is what we know of them. */
  function heard(id, q, text) {
    q.say = bubble(text); q.em = null;
    if (q.m !== S.map || (mode !== 'world' && mode !== 'table')) return;
    const [i, j] = DIRS[q.d], toYou = (q.x + i === P.x && q.y + j === P.y) || (q.x === P.x && q.y === P.y);
    if (chatting && chatting !== 'chit' && inEar(q)) chatNote(q.n, text);
    if (!busy || (chatting && chatting !== 'chit') || mode === 'table') SND.speak(text, playerVoice(q.n, heroLook(q.r, q.o, false)), { room: inEar(q) ? 1.2 : 0.5 });
    if (!toYou || busy) return;
    if (!P.moving) { P.dir = 3 - q.d; S.dir = P.dir; announce(); }
    if (performance.now() - (q.told || -1e9) > 60000) { q.told = performance.now(); toast(`${q.n} is talking to you. Press ${matchMedia('(pointer: coarse)').matches ? 'A' : 'T'} to answer.`); }
  }
  /** Somebody did something. If it was to you, you turn round. */
  function noticed(q) {
    if (q.m !== S.map || mode !== 'world') return;
    SND.fx('em-' + q.em.kind);
    const [i, j] = DIRS[q.d], toYou = (q.x + i === P.x && q.y + j === P.y) || (q.x === P.x && q.y === P.y);
    if (!toYou) return;
    toast(`${q.n} ${says(q.em.kind)[3]}.`);
    if (!busy && !P.moving) { P.dir = 3 - q.d; S.dir = P.dir; announce(); }
  }
  /** Somebody else's look, taken to be numbers and nothing more. An older version sends only the colour of their clothes. */
  function bodyOf(q) {
    const plain = bodyFor(q.r, Math.abs(q.k | 0) % 6);
    if (!q.o || typeof q.o !== 'object') return plain;
    return Object.fromEntries(Object.keys(BODY).map((k) => [k, Number.isInteger(q.o[k]) && q.o[k] >= 0 && q.o[k] < 99 ? q.o[k] : plain[k] || 0]));
  }
  const newcomers = HERE.door();
  /** Tell everybody who has come in, and where to find them. */
  function welcome(came) {
    if (!came.length) return;
    const one = came.length === 1 && came[0], names = came.slice(0, 3).map((q) => q.n);
    if (came.length > 3) names.push(`${came.length - 3} more`);
    SND.fx('joined');
    toast(one ? `${one.n} has joined the game. ${one.m === S.map ? 'They\'re here with you.' : `You can find them at: ${W.maps[one.m].name}.`}` : `${listed(names)} have joined the game.`);
  }
  function hearPeers(list, back) {
    const seen = new Set(), moved = [];
    for (const { id, p } of list) {
      const q = p || {};
      if (typeof q.m !== 'string' || !Object.hasOwn(W.maps, q.m) || !Object.hasOwn(W.races, q.r) || !Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
      seen.add(id);
      if (S && mode !== 'title') catchChits(q, id);
      const old = peers.get(id);
      const next = { id, quiet: hushed.has(id), t: q.t ? 1 : 0, say: old ? old.say : null, told: old ? old.told : 0, wn: [], m: q.m, x: q.x | 0, y: q.y | 0, d: [0, 1, 2, 3].includes(q.d) ? q.d : 0, n: String(q.n || 'Stranger').slice(0, 16), r: q.r, o: bodyOf(q), b: q.b ? 1 : 0, g: BAG.clean(q.g), j: jointly(q.a), u: COMPANY.clean(q.u), plate: TABLE.clean(q.f), s: swapClean(q.s), em: old ? old.em : null, en: 0, f: 0 };
      if (old && old.m === next.m && Math.abs(old.px / TS - next.x) + Math.abs(old.py / TS - next.y) < 9) { next.px = old.px; next.py = old.py; next.walked = old.walked; } else { next.px = next.x * TS; next.py = next.y * TS; next.walked = 0; }
      if (Array.isArray(q.e) && says(q.e[0]) && Number.isInteger(q.e[1])) {
        next.en = q.e[1];
        if (old && old.en !== next.en) { next.em = { kind: q.e[0], at: performance.now() }; if (S) noticed(next); } // whatever they did before you came is over
      }
      const words = (Array.isArray(q.w) ? q.w.slice(-3) : []).filter((k) => Array.isArray(k) && Number.isInteger(k[0])).map(([n, s]) => [n, HERE.plain(s)]).filter(([, s]) => s);
      next.wn = words.map(([n]) => n);
      peers.set(id, next); if (next.u) names.set(next.u[0], next.n); if (old && next.u && old.m !== next.m) moved.push([next, old.m]);
      if (S && old && !match && canJoin(next) && !canJoin(old) && !next.quiet) { SND.fx('joined'); toast(`${W.joins[canJoin(next)].news.replace('{n}', next.n)} Walk up to them if you want to help.`); }
      if (old && !next.quiet && S) for (const [n, text] of words) if (!old.wn.includes(n)) heard(id, next, text); // whatever they said before you came is over
    }
    if (chatting && chatting !== 'table' && chatting !== 'chit' && !(peers.has(chatting) && inEar(peers.get(chatting)))) { if (!chatBox.dataset.gone) { chatBox.dataset.gone = 1; chatNote('', `${$('#chat-who').textContent} has walked off.`); } } else delete chatBox.dataset.gone;
    for (const k of [...peers.keys()]) if (!seen.has(k)) peers.delete(k);
    if (S && troop && mode !== 'title') { troop.hear([...peers.values()].map((q) => q.u).filter(Boolean), performance.now()); for (const [q, from] of moved) mateMoved(q, from); }
    ringNews(); matchNews(); feastNews(); swapNews();
    if (chart && chart.folk) chart.folk();
    const came = newcomers([...peers.values()], back, performance.now());
    if (S && mode !== 'title') welcome(came);
    const n = peers.size;
    const chip = $('#here');
    const mates = troop && S ? troop.men().filter((k) => !troop.away(k)).map(mateName) : [];
    chip.hidden = !n; chip.classList.toggle('with', mates.length > 0);
    item(chip, `${n} other${n === 1 ? '' : 's'} in the world${mates.length ? `. You've set out with ${listed(mates)}` : ''}`, [['people', undefined, n]]);
  }
  // ------------------------------------------------------ the piano
  // haul.js has the rules, and world.js the way there and the words, in `haul`. This part shows it, on the real streets.
  let carry = null; // { men: [{ n, look, id }], me, from, to, x, y, going, shake }: who is carrying it, and where it is, in pixels
  // Where they stand, from the piano's top left corner: at its ends when it is going sideways, and before and behind it when it is not.
  const ENDS = [[-12, 0, 1], [28, 0, 2], [-13, 9, 1], [29, 9, 2]], FILE = [[1, -13, 0], [15, 12, 3], [15, -13, 0], [1, 12, 3]];
  function drawHaul(things, cx, cy, t) {
    const c = carry, step = c.going && Math.floor(t / 150) % 2, up = c.going ? 2 + step : 0, jolt = performance.now() < c.shake ? Math.round(Math.sin(t / 18) * 2) : 0, pic = art.piano, x = pinX(c.x) - cx + jolt, y = pinY(c.y) - cy;
    things.push({ y: c.y + 14, draw: () => { if (pic) ctx.drawImage(pic, x, y + 16 - pic.height - up); else R(ctx, x, y - 8 - up, 32, 22, '#8a5230'); } });
    c.men.forEach((m, i) => { if (m.gone) return; const [dx, dy, d] = (c.side ? ENDS : FILE)[i]; things.push({ y: c.y + dy + 14, draw: () => nudged(x + dx, y + dy, (px, py) => blitChar(ctx, m.look, d, c.going ? [1, 0, 2, 0][(Math.floor(t / 130) + i) % 4] : 0, px, py)) }); const q = m.id && peers.get(m.id); if (q) { q.px = c.x + dx; q.py = c.y + dy; } });
  }
  /** Walk it along a list of corners. */
  async function walkHaul(path) {
    const c = carry, len = path.slice(1).reduce((n, p, i) => n + Math.abs(p[0] - path[i][0]) + Math.abs(p[1] - path[i][1]), 0), each = Math.max(2600, Math.min(6500, len * 210)) / len;
    c.going = true;
    for (let i = 1; i < path.length && carry === c; i++) {
      const [a, b] = [path[i - 1], path[i]], n = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), t0 = performance.now(), ms = reduced ? 400 : n * each; c.side = a[1] === b[1];
      for (let k = 0; k < 1 && carry === c;) { await wait(16); k = Math.min(1, (performance.now() - t0) / ms); c.x = (a[0] + (b[0] - a[0]) * k) * TS; c.y = (a[1] + (b[1] - a[1]) * k) * TS; P.px = c.x + 8; P.py = c.y; if (Math.floor((performance.now() - t0) / 330) !== c.foot) { c.foot = Math.floor((performance.now() - t0) / 330); SND.foot(cell(cur, Math.round(c.x / TS), Math.round(c.y / TS)).g, cur.echo); } }
      P.x = P.tx = b[0]; P.y = P.ty = b[1]; S.x = P.x; S.y = P.y; announce();
    }
    c.going = false;
  }
  function haul() {
    const X = W.haul, says = X.says;
    if (S.map !== X.stretches[0].map || !STEP.room(claimsOf(1), haulGame)) return Promise.resolve({ over: 'full' });
    const who = 1 + Math.floor(Math.random() * 999999), before = S.tokens;
    const own = { kind: 1, b: null, until: 0, news: null, folk: new Map([[who, { n: S.name, look: myLook() }], [0, { n: X.spare.name, look: W.npcs.find((n) => n.id === X.spare.npc).look }]]) };
    own.b = STEP.together({ game: haulGame, mine: STEP.sheet(who, heroNow()), spare: STEP.sheet(0, X.spare), tell: () => announce() });
    match = own; const { b } = own, person = whoIs(own);
    matchNews(); announce();
    return openPanel('battle bout haul', async (el, done, onClose) => {
      const end = (r) => {
        own.news = null; if (r.over && r.over !== 'full') own.until = performance.now() + LINGER; else match = null;
        carry = null; delete S.flags.pianoUp; mode = 'world'; P.px = P.x * TS; P.py = P.y * TS; P.moving = false; refreshHud(); done(r); announce();
      };
      const { list, begun } = await gather(el, onClose, own, person, X, X.spare.name, HAUL.WITH);
      if (begun !== 'on') return end({ over: begun });

      closer = null; own.news = null;
      const me = b.me(), men = b.state().men.map((m) => ({ ...person(m.who), who: m.who })), name = (i) => men[i].n;
      const fill = (pair, i, more = {}) => (Array.isArray(pair) ? pair[i === me ? 0 : 1] : pair).replace(/\{(\w)\}/g, (_, k) => (k === 'n' ? name(i) : more[k]));
      const what = h('div', { class: 'foe' }), rule = h('p', { class: 'small' }), f = { hero: { health: S.health, tokens: S.tokens } };
      let keys = HAUL.KEYS, at = 0;
      const head = () => { what.replaceChildren(h('span', { text: X.stretches[Math.min(at, X.stretches.length - 1)].name }), h('small', { text: says.left(keys) })); refreshHud(); };
      const folkRow = (tell) => list.replaceChildren(...men.map((m, i) => one(i === me ? 'You' : m.n, m.gone ? 'Left' : (tell && tell(i)) || says.idle, `${m.gone ? 'out' : ''}${tell && tell(i) ? ' set' : ''}`)));
      const T = fightTable(f, () => head());
      el.replaceChildren(what, rule, list, T.logEl, T.foot);
      /** Get to where a stretch begins. */
      async function start(k) {
        const w = X.stretches[k], [x, y] = w.path[0]; at = k; S.flags.pianoUp = true;
        if (S.map !== w.map) await cross({ to: w.map, x, y, dir: 0, free: true }); else placePlayer(w.map, x, y, 0);
        mode = 'haul'; carry = { men, me, x: x * TS, y: y * TS, side: w.path[0][1] === w.path[1][1], going: false, shake: 0 }; P.px = carry.x + 8; P.py = carry.y; rule.textContent = w.text; head(); soundScene();
      }
      const lost = (n) => { if (n) { SND.fx('pianobump'); carry.shake = performance.now() + 420; } };
      function told(e, k) {
        const t = X.stretches[k].tasks[e.task]; keys = e.keys === undefined ? keys : e.keys;
        if (e.k === 'gone') { men[e.i].gone = true; return { say: fill(says.gone, e.i) }; }
        if (e.k === 'undone') return { say: `${t.none} ${says.lost(e.n)}`, lost: e.n };
        return { roll: { la: `${e.i === me ? 'Your' : `${name(e.i)}'s`} ${STAT[e.roll.stat]}`, na: e.roll.die, a: e.roll.a, dc: e.roll.dc }, lost: e.n,
          say: `${fill(e.ok ? t.pass : t.fail, e.i)}${e.more.length ? ` ${fill(says.helped, e.more[0], { o: e.i === me ? 'you' : name(e.i) })}` : ''}${e.ok ? '' : ` ${says.lost(e.n)}`}` };
      }
      await start(0); folkRow(); T.log(says.first);
      let shown = 0, out = null;
      while (!out) {
        const rounds = b.rounds();
        if (shown < rounds.length) {
          if (rounds.length - shown > 1) { shown = rounds.length - 1; keys = b.state().keys; await start(shown); } // they went on without us
          const r2 = rounds[shown], did = (i) => { const t = X.stretches[shown].tasks[r2.acts[i] - 1]; return t ? t.doing : ' '; }; el.classList.add('going'); T.seen(); folkRow(did); T.acts.replaceChildren();
          const walk = walkHaul(X.stretches[shown].path);
          for (const e of r2.events) { await T.read(0.45); const v = told(e, shown); await T.play([v]); lost(v.lost); head(); folkRow(did); }
          f.hero.tokens = before + b.state().men[me].tokens; T.acts.replaceChildren(); head();
          await Promise.all([walk, T.read(0.45)]); el.classList.remove('going'); shown += 1;
          if (r2.over) out = r2.over; else if (b.left()) out = 'lost'; else await start(shown);
          continue;
        }
        if (b.left()) { out = 'lost'; break; }
        folkRow(); T.tray.hidden = true;
        if (await decide() === 'left') { b.choose(HAUL.GONE, performance.now()); return end({ over: 'left' }); }
      }
      return end({ over: out, keys: b.state().keys, men: men.filter((m, i) => i !== me && m.who && !m.gone).map((m) => m.n) });

      /** Choose one of the three, and then wait for everybody else. */
      function decide() {
        const num = b.rounds().length, tasks = X.stretches[num].tasks, doing = (a) => (a >= 1 && a <= tasks.length ? tasks[a - 1].doing : '');
        return new Promise((res) => {
          let was = '', over = false;
          const finish = (v) => { if (over) return; over = true; own.news = null; T.acts.replaceChildren(); res(v); };
          const leave = () => h('button', { type: 'button', class: 'quiet', text: 'Put it down, and leave', onclick: () => finish('left') });
          const buttons = tasks.map((t, k) => { const small = h('small'), btn = h('button', { type: 'button', onclick: () => { SND.fx('pick'); T.log(says.chosen(t.doing.toLowerCase())); b.choose(k + 1, performance.now()); } }, t.label, small); btn.note = (by) => { small.replaceChildren(...signed(by.length ? `${listed(by)} ${by.length > 1 ? 'are' : 'is'} doing this. ${STAT[t.stat]} d${b.state().men[me].dice[t.stat]}, with advantage if you help.` : `${STAT[t.stat]} d${b.state().men[me].dice[t.stat]}, DC ${t.dc}`)); }; return btn; });
          T.acts.replaceChildren(...buttons, leave()); refocus();
          own.news = () => {
            if (b.rounds().length > num || b.left()) return finish('on');
            const picks = b.picks(), key = picks.join(); if (key === was) return; was = key;
            folkRow((i) => doing(picks[i])); buttons.forEach((btn, k) => btn.note(picks.map((a, i) => (a === k + 1 && i !== me ? name(i) : '')).filter(Boolean)));
            if (picks[me] !== HAUL.WAIT) { const slow = picks.map((a, i) => (a === HAUL.WAIT ? name(i) : '')).filter(Boolean); if (slow.length) T.acts.replaceChildren(h('p', { class: 'small', text: `Waiting for ${listed(slow)}.` }), leave()); }
          };
          own.news();
        });
      }
    });
  }

  // -------------------------------------------------- the greater rune
  // greater.js has the rules, rune.js the shapes, and world.js the words, in `greater`. This part shows it, on the stone in the quad.
  let writing = null; // { held: [[left, right], ...], at, other: how to draw whoever is not on this map }
  const STONE = [25 * TS, 12.5 * TS]; // the middle of it
  function drawGreater(cx, cy, t) {
    const lit = S.flags.greatLight > S.clock, held = writing ? writing.held : lit ? [[1, 1], [1, 1], [1, 1]] : []; if (!held.length || cur.id !== 'quad') return;
    held.forEach((two, k) => two.forEach((ok, side) => {
      if (!ok) return; const fresh = writing && k === held.length - 1 ? Math.min(1, (performance.now() - writing.at) / 900) : 1, line = RUNE.line(GREATER.half(k, side)), n = reduced ? line.length : Math.ceil(line.length * fresh);
      for (let i = 0; i < n; i++) { const [x, y] = line[i], w = reduced ? 0.5 : (Math.sin(i * 0.3 - t / 200 + k) + 1) / 2, X = Math.round(STONE[0] + (side ? x - (100 - RUNE.MID) : x - RUNE.MID) * 0.36) - cx, Y = Math.round(STONE[1] + (y - 49) * 0.52) - cy; R(ctx, X - 1, Y - 1, 3, 3, lit ? '#ffb84a' : '#3f74dc'); R(ctx, X, Y, 2, 2, w > 0.7 ? '#fffbe0' : lit ? '#ffe89a' : '#a9d4ff'); }
    }));
    if (lit && !reduced) for (let i = 0; i < 16; i++) { const k = (t / 4200 + i * 0.377) % 1, x = STONE[0] + Math.sin(i * 2.4 + k * 3) * 30 - cx, y = STONE[1] + Math.cos(i * 1.9) * 18 - k * 46 - cy; ctx.globalAlpha = Math.min(1, (1 - k) * 1.6); R(ctx, Math.round(x), Math.round(y), 1 + (i % 3 === 0), 1 + (i % 3 === 0), i % 2 ? '#fff6cf' : '#ffd36a'); ctx.globalAlpha = 1; }
  }
  async function greater() {
    const X = W.greater, says = X.says, kind = JOINT.indexOf('greater');
    if (S.map !== 'quad' || !STEP.room(claimsOf(kind), GREATER.game)) return { over: 'full' };
    const who = 1 + Math.floor(Math.random() * 999999), before = S.tokens, penny = W.npcs.find((n) => n.id === X.spare.npc), stat = S.flags.way ? MAGIC.WAYS[S.flags.way].stat : 'int';
    const own = { kind, b: null, until: 0, news: null, folk: new Map([[who, { n: S.name, look: myLook() }], [0, { n: X.spare.name, look: penny.look }]]) };
    own.b = STEP.together({ game: GREATER.game, mine: STEP.sheet(who, heroNow()), spare: STEP.sheet(0, X.spare), tell: () => announce() });
    match = own; const { b } = own, person = whoIs(own); matchNews(); announce();
    const end = (r) => { own.news = null; if (r.over && r.over !== 'full') own.until = performance.now() + LINGER; else match = null; writing = null; refreshHud(); announce(); return r; };
    const begun = await openPanel('battle bout', async (el, done, onClose) => { const g = await gather(el, onClose, own, person, X, X.spare.name, GREATER.TWO); own.news = null; done(g.begun); });
    if (begun !== 'on') return end({ over: begun });

    const me = b.me(), men = b.state().men.map((m) => ({ ...person(m.who), who: m.who })), it = 1 - me, name = (i) => men[i].n;
    const fill = (pair, i) => pair[i === me ? 0 : 1].replace('{n}', name(i)), f = { hero: { health: S.health, tokens: S.tokens } };
    placePlayer('quad', me ? 27 : 22, 12, me ? 2 : 1); writing = { held: [], at: 0, other: men[it].who ? null : { look: men[it].look, x: me ? 22 : 27, d: me ? 1 : 2 } }; announce();
    const result = (over) => end({ over, held: GREATER.count(b.state().held), lit: over === 'done' && GREATER.works(b.state().held), spare: !men[it].who, name: name(it) });
    for (let k = 0; k < X.strokes.length; k++) {
      const w = X.strokes[k], num = k;
      // Your half. If you take too long about it, the other one goes on without you, and then the paper is taken away.
      let late = false; own.news = () => { if ((b.rounds().length > num || b.left()) && closer && !late) { late = true; closer(); } };
      const ink = b.rounds().length > num ? null : await drawRune(GREATER.half(k, me), false, { name: RUNE.RUNES[GREATER.half(k, me)].name, text: `${k ? '' : `${me ? says.right : says.left} `}${w.text}`, leave: 'Put down the brush' });
      own.news = null; late = late || b.rounds().length > num;
      if (!ink && !late) { b.choose(GREATER.GONE, performance.now()); return end({ over: 'left' }); }
      if (!late) b.choose(GREATER.act(ink.bonus, stat), performance.now());
      const more = await openPanel('battle bout', async (el, done) => {
        const what = h('div', { class: 'foe' }), list = h('div', { class: 'folk' }), T = fightTable(f, () => refreshHud());
        const head = () => what.replaceChildren(h('span', { text: w.name }), h('small', { text: `${says.held[GREATER.count(writing.held)]}.` }));
        const folk = (tell) => list.replaceChildren(...men.map((m, i) => one(i === me ? 'You' : m.n, tell(i), tell(i) === says.drawn ? 'set' : '')));
        el.append(what, list, T.logEl, T.foot); head(); folk((i) => (i === me ? says.drawn : says.drawing));
        await new Promise((res) => {
          let shown = false;
          own.news = () => {
            if (b.rounds().length > num || b.left()) { own.news = null; return res(); }
            if (!shown) { shown = true; T.acts.replaceChildren(h('p', { class: 'small', text: `Waiting for ${name(it)} to finish the other half.` }), h('button', { type: 'button', class: 'quiet', text: 'Put down the brush', onclick: () => { b.choose(GREATER.GONE, performance.now()); own.news = null; res(); } })); refocus(); }
          };
          own.news();
        });
        const r = b.rounds()[num]; if (!r) return done('left');
        folk(() => says.drawn); T.acts.replaceChildren(); writing.held.push([false, false]); writing.at = performance.now();
        for (const e of r.events) {
          await T.read(0.45);
          if (e.k !== 'drew') { await T.play([{ say: fill(says[e.k], e.i) }]); continue; }
          if (e.i === me && !e.ok) f.hero.tokens = before + b.state().men[me].tokens;
          await T.play([{ roll: { la: `${e.i === me ? 'Your' : `${name(e.i)}'s`} ${STAT[e.roll.stat]}`, na: e.roll.die, a: e.roll.a, dc: e.roll.dc }, say: fill(e.ok ? w.pass : w.fail, e.i) }]);
          if (e.ok) { writing.held[num][e.i] = true; writing.at = performance.now(); SND.fx('shimmer'); }
          head();
        }
        await T.read(0.6); return done('on');
      });
      if (more === 'left' || b.left()) return end({ over: 'left' });
      if (b.rounds()[num].over) return result(b.rounds()[num].over);
    }
    return result('half');
  }

  // ------------------------------------------------------ the bean bag
  // bag.js knows the rules and where the bag is. This part shows it, and passes the news on.
  let ring = null, ringSeat = null, ringOver = null, ringBeat = false, ringWas = '';
  const kicks = {}; // who kicked last, and when: a seat or a host's id
  const kicking = (who) => (performance.now() - (kicks[who] || 0) < 170 ? 1 : 0);
  const ringAt = () => BAG.PLACES[ring ? ring.map : S.map]; // where it is, or where there could be one
  const ringClaims = () => [...peers.values()].filter((p) => p.m === (ring ? ring.map : S.map) && p.g).map((p) => p.g);
  const inSeat = (seat) => (seat === ringSeat ? 'you' : ([...peers.values()].find((p) => p.m === S.map && p.g && p.g[0] === seat) || { n: 'somebody' }).n);
  const kickCount = (n) => `${n} kick${n === 1 ? '' : 's'}`;
  /** The two people whose bean bag it is come and stand where they play, and go back afterwards. Look at the middle, everybody. */
  function hosts(on) {
    const at = ring && ring.map; if (!at) return;
    for (const k of BAG.PLACES[at].hosts) {
      const n = maps[at].npcs.find((q) => q.def.id === k.id); if (!n || !n.life) continue;
      const [x, y] = on ? k.at : [n.home.x, n.home.y];
      if (on) { n.life.wait = 9; n.x = x; n.y = y; if (n.px === x * TS && n.py === y * TS) n.dir = y < BAG.PLACES[at].middle[1] ? 0 : 3; } else if (n.inRing) { n.x = x; n.y = y; n.dir = n.home.dir; }
      n.inRing = on;
    }
  }
  const facingIn = ([x, y]) => { const [mx, my] = ringAt().middle; return x < mx ? 1 : x > mx ? 2 : y < my ? 0 : 3; };
  function ringEvent(what, who, n) {
    if (!ring || S.map !== ring.map) return;
    const near = ringSeat !== null ? 1 : 0.5;
    if (what === 'kick') { kicks[who] = performance.now(); SND.fx('sack', near, 1 + Math.min(n || 0, 70) * 0.006); }
    if (what === 'over' || what === 'lost') SND.fx('bump', 0.8 * near);
    if (ringSeat === null) return;
    if (what === 'clean') { ringSay('A clean kick!'); SND.fx('pick', 0.7); }
    if (what === 'scuff') ringSay('You only just got it. The next one will be wild.');
    if (what === 'early') ringSay('Too early!');
    if (what === 'move') { const [x, y] = ringAt().seats[who]; ringSeat = who; placePlayer(ring.map, x, y, facingIn([x, y])); }
    if (what === 'full') { ringOver = 'full'; if (closer) closer(); }
    if (what === 'over' || what === 'lost') {
      const { cur: c, partOf } = ring.state(), best = S.flags.bagBest || 0;
      ringRun.last = who; if (c[0] === ringSeat) ringRun.played = true;
      if (partOf) { ringRun.played = true; ringRun.best = Math.max(ringRun.best, who); if (who > best) { S.flags.bagBest = who; save(); } }
      ringSay(what === 'lost' ? `The bag never came down. That was ${kickCount(who)}.` : `${c[0] === ringSeat ? 'You missed it' : `${inSeat(c[0])} missed it`}. That was ${kickCount(who)}${partOf && who > best && best ? ', your best yet' : ''}.`, true);
    }
  }
  let ringRun = { best: 0, last: 0, played: false }, ringTold = { text: '', until: 0 };
  function ringSay(text, stay) { ringTold = { text, until: performance.now() + (stay ? 1e9 : 900) }; }
  function ringNews() {
    if (!S) return;
    const claims = ringClaims();
    if (!ring && claims.length && BAG.PLACES[S.map]) ring = BAG.ring({ at: S.map, on: ringEvent }); // nothing to do with you, but you can watch
    if (ring) ring.hear(claims, performance.now());
  }
  /** Once a frame. Is there anything to draw? */
  function ringTick(t) {
    if (!ring) return false;
    if (ringSeat === null && (S.map !== ring.map || !ringClaims().length)) { hosts(false); ring = null; return false; }
    hosts(true); ring.tick(t);
    if (ringSeat !== null) ringWords(t);
    return S.map === ring.map;
  }
  function ringWords(t) {
    const n = ring.count(t), { next, players } = ring.state(), live = ring.live(), press = onPad() ? 'Press A, or tap,' : 'Press Space';
    if (live && ringTold.until > t + 1000) ringTold.until = 0; // a new run
    if (live && n > BAG.RECORD && !ringBeat) { ringBeat = true; SND.fx('win'); ringSay(`${n}! That beats twenty-one!`); ringTold.until = t + 1900; }
    if (!live) ringBeat = false;
    const start = `${press} to start.`;
    const text = !live ? `${ringTold.until > t ? ringTold.text + ' ' : ''}${ringRun.last || ringTold.until > t ? `${press} to go again.` : start}`
      : ringTold.until > t ? ringTold.text : next === ringSeat ? (n < 5 ? `${press} as the bag reaches your foot.` : 'It\'s coming to you!') : `It's going to ${inSeat(next)}.`;
    const best = `${S.flags.bagBest ? `Your best: ${S.flags.bagBest}. ` : ''}${ringAt().best}: ${BAG.RECORD}.${players.length > 1 ? ` Playing: ${listed([...players.filter((k) => k !== ringSeat), ringSeat].map(inSeat))}.` : ''}`;
    const all = `${n}|${text}|${best}`; if (all === ringWas) return; ringWas = all;
    $('#ring-n').textContent = n; if ($('#ring-say').textContent !== text) $('#ring-say').textContent = text; $('#ring-best').textContent = best;
  }
  /** Play until you have had enough. What it gives back is how it went: { played, best, last, full }. */
  function beanBag() {
    if (ring && ring.map !== S.map) { hosts(false); ring = null; }
    const at = S.map, claims = ringClaims(), seat = BAG.seatFor(claims);
    if (!BAG.PLACES[at] || seat < 0) return Promise.resolve({ full: true, best: 0 });
    return new Promise((res) => {
      const [x, y] = BAG.PLACES[at].seats[seat], stop = $('#ring-stop'), before = closer;
      ringSeat = seat; ringOver = null; ringRun = { best: 0, last: 0, played: false }; ringTold = { text: '', until: 0 }; ringWas = '';
      ring = BAG.ring({ at, seat, nonce: Math.floor(Math.random() * 1e6), die: S.dice.pro, tell: () => announce(), on: ringEvent });
      placePlayer(at, x, y, facingIn([x, y])); mode = 'bag'; letGo();
      ring.hear(claims, performance.now()); announce();
      const kick = () => ring && ring.kick(performance.now());
      const done = () => {
        advance = null; closer = before; cv.removeEventListener('pointerdown', kick); $('#ring').hidden = true; $('#hud').hidden = false; stop.onclick = null;
        ringSeat = null; mode = 'world'; if (!ringClaims().length) hosts(false); ring = null; ringNews();
        announce(); save(); res({ ...ringRun, full: ringOver === 'full' });
      };
      advance = kick; closer = done; cv.addEventListener('pointerdown', kick);
      stop.textContent = 'Stop playing'; stop.onclick = done; $('#ring').hidden = false; $('#hud').hidden = true;
    });
  }
  // ------------------------------------------------- the Feast Week table
  // table.js knows the rules and where the plate is. world.js has the words and the neighbours, in `feast`. This part shows
  // it, to whoever is sitting there and to anybody walking past.
  let feast = null, feastUi = null; // the table as we see it, and the panel, if we are sitting at it
  const FT = W.feast, folks = FT.folk.map((look, i) => ({ look, i, on: false, at: -1e9, say: null })); // `at`: when they last sat down or got up
  const plate = { from: null, at: -1e9, seat: 0, fell: [], fellAt: -1e9 }, cupsUp = new Map(); // what moved last, and who has raised a cup
  let feastTalk = 0, feastSaid = [];
  const feastClaims = () => [...peers.values()].filter((p) => p.m === 'block' && p.plate).map((p) => p.plate);
  const atSeat = (k) => { const p = [...peers.values()].find((q) => q.m === 'block' && q.plate && q.plate[0] === k); return p ? p.n : 'Somebody'; };
  const mySeat = () => (feastUi && feast ? feast.seat() : null);
  const livelyNow = () => (feast && S && S.map === 'block' ? Math.max(0, feast.lively(performance.now())) : 0);
  function feastNews(t = performance.now()) {
    const claims = feastClaims();
    if (!feast && claims.length && S && S.map === 'block') feast = TABLE.table({ on: feastEvent }); // you are only walking past
    if (feast) feast.hear(claims, t);
  }
  function feastEvent(what, a) {
    const t = performance.now(), says = FT.says;
    if (what === 'turn') {
      const s = feast.state(), old = plate.heap || [];
      if (s.what === TABLE.FELL) { plate.fell = old; plate.fellAt = t; }
      const mid = s.what === TABLE.ATE ? old.slice(0, -1) : TABLE.food(s.what) ? [...old, s.what] : old, called2 = (k) => (k ? FT.foods[k].name : '');
      plate.ate = called2(old[old.length - 1]); plate.nib = called2(mid[mid.length - 1]); // what was eaten, which nobody passes on
      plate.heap = s.heap; plate.from = plate.seat; plate.seat = s.to; plate.at = t;
      if (feastUi) feastUi.turn(s);
    }
    if (what === 'cup') { cupsUp.set(a, t); if (feastUi) SND.fx('clink'); }
    if (what === 'cheers') { for (let i = 0; i < folks.length; i++) cupsUp.set(`f${i}`, t + i * 60); if (feastUi) { SND.fx('win', 0.6); feastUi.say(says.cheers); } }
    if (what === 'move' && feastUi) sitAt(a);
    if (feastUi && (what === 'people' || what === 'full')) feastUi[what](a);
  }
  const sitAt = (k) => { const [x, y] = TABLE.SEATS[k]; placePlayer('block', x, y, y < 9 ? 0 : 3); };
  /** Once a frame: the neighbours come and go, and have something to say. */
  function feastTick(t) {
    if (feast && mySeat() === null && (S.map !== 'block' || !feastClaims().length)) feast = null;
    if (feast) feast.tick(t);
    if (!S || S.map !== 'block') { for (const f of folks) { f.on = false; f.at = -1e9; f.say = null; } return; }
    const lively = feast ? feast.lively(t) : -1, want = TABLE.folkFor(lively);
    folks.forEach((f, i) => { const on = i < want; if (on !== f.on && t > f.at + 1200) { f.on = on; f.at = on && i < 2 && f.at < 0 ? -1e8 : t + (on ? i * 260 : 0); f.say = null; } });
    if (feastUi) feastUi.tick(t);
    if (want < 2 || t < feastTalk) return;
    if (!feastTalk) { feastTalk = t + 4000; return; }
    feastTalk = t + 13000 - lively * 1500 + Math.random() * 3000;
    const there = folks.filter((f) => f.on && t > f.at + 1200), salt = Math.random() < 0.25, from = salt ? FT.salt : lively > 2 && Math.random() < 0.45 ? FT.loud : FT.talk;
    const fresh = from.filter((k) => !feastSaid.includes(k[0])), lines = (fresh.length ? fresh : from)[Math.floor(Math.random() * (fresh.length || from.length))];
    if (there.length < 2) return;
    feastSaid = [...feastSaid, lines[0]].slice(-12);
    const who = salt ? [folks[0], folks[1]] : [...there].sort(() => Math.random() - 0.5);
    lines.forEach((text, i) => setTimeout(() => {
      const f = who[i]; if (!f.on || !S || S.map !== 'block') return;
      f.say = bubble(text); if (feastUi && !chatting) SND.speak(text, VOICE.who(hash(`feast${f.i}`), 's'), { room: 0.45 });
    }, i * (timeFor(lines[0]) * 0.7 + 400)));
    if (lines[1]) feastTalk += timeFor(lines[0]);
  }
  const clock01 = (t, from, ms) => Math.max(0, Math.min(1, (t - from) / ms));
  /** Everybody at the table, and what is on it. `things` is what drawWorld sorts and draws. */
  function drawFeast(things, cx, cy, t) {
    if (!S || S.map !== 'block') return;
    const top = 9 * TS - cy;
    const stool = (x, y) => { R(ctx, x + 2, y + 9, 12, 3, '#7d4f3c'); R(ctx, x + 2, y + 9, 12, 1, '#b5764c'); R(ctx, x + 3, y + 12, 2, 3, '#5a3630'); R(ctx, x + 11, y + 12, 2, 3, '#5a3630'); };
    const cup = (x, y, at) => { const k = clock01(t, at, 1300); if (t < at || k >= 1) return; const up = Math.round(Math.sin(Math.min(1, k * 3) * Math.PI / 2) * 5), gx = x + 12, gy = y - 1 - up; R(ctx, gx - 1, gy - 1, 6, 7, '#3a2a3e'); R(ctx, gx, gy, 4, 5, '#ffd166'); R(ctx, gx, gy, 4, 1, '#fff8ea'); R(ctx, gx + 5, gy + 1, 1, 3, '#ffd166'); };
    for (const f of folks) {
      const k = clock01(t, f.at, 1000), near = f.on ? k : 1 - k; if (!near || (f.on && t < f.at)) continue;
      const [sx, sy] = TABLE.FOLK[f.i], off = (1 - near) * 44 * (sy < 9 ? -1 : 1), x = sx * TS - cx, y = Math.round(sy * TS + off) - cy, walking = near < 1;
      const dir = walking ? ((sy < 9) === f.on ? 0 : 3) : sy < 9 ? 0 : 3;
      f.px = sx * TS; f.py = y + cy;
      things.push({ y: y + cy + 14, draw: () => { const nod = !walking && !reduced && Math.floor(t / 420 + f.i * 1.7) % 5 === 0 ? 1 : 0; blitChar(ctx, f.look, dir, walking && !reduced ? [1, 0, 2, 0][Math.floor(t / 110) % 4] : 0, x, y + nod); if (!walking && sy > 9) stool(x, y); if (cupsUp.has(`f${f.i}`)) cup(x, y, cupsUp.get(`f${f.i}`)); } });
    }
    if (!feast) return;
    for (const k of feast.here()) { // the people who are playing sit on something too
      const [sx, sy] = TABLE.SEATS[k], x = sx * TS - cx, y = sy * TS - cy;
      things.push({ y: sy * TS + 14.5, draw: () => { if (sy > 9) stool(x, y); if (cupsUp.has(k)) cup(x, y, cupsUp.get(k)); } });
    }
    const s = feast.state(), lively = livelyNow(), food = (k, x, y) => { const [a, b] = FT.foods[k].col, w = [0, 5, 7, 9][TABLE.FOODS[k][0]], tall = TABLE.FOODS[k][0] * 2; R(ctx, x - (w >> 1), y - tall, w, tall, b); R(ctx, x - (w >> 1) + 1, y - tall, w - 2, Math.max(1, tall - 1), a); };
    for (let i = 0; i < lively; i++) { // candles
      const x = (12 + ((i * 4 + 1) % 10)) * TS + 12 - cx, y = top + 4, up = reduced ? 0 : Math.floor(t / 130 + i) % 2;
      things.push({ y: 9 * TS + 15.4, draw: () => { R(ctx, x, y - 5, 2, 6, '#fff3e0'); R(ctx, x, y - 8 - up, 2, 3 + up, '#ffb347'); R(ctx, x, y - 7, 1, 2, '#fff6c0'); } });
    }
    const spot = (k) => { const [x, y] = TABLE.SEATS[k]; return [x * TS + 8 - cx, top + (y < 9 ? 7 : 13)]; };
    const [ax, ay] = spot(plate.from ?? s.to), [bx, by] = spot(s.to), k = reduced ? 1 : clock01(t, plate.at, 700), ease = k * k * (3 - 2 * k), px = Math.round(ax + (bx - ax) * ease), py = Math.round(ay + (by - ay) * ease);
    things.push({ y: 9 * TS + 15.6, draw: () => {
      R(ctx, px - 8, py, 16, 2, '#8a8298'); R(ctx, px - 7, py - 1, 14, 2, '#fffaf4');
      let y = py - 1; const wob = reduced ? 0 : Math.min(3.2, TABLE.high(s.heap) / 9);
      s.heap.forEach((f, i) => { const lean = Math.sin(t / 330 + i * 0.25) * wob * (i / Math.max(6, s.heap.length)); food(f, px + Math.round(lean) + (hash(`h${i}`) % 3) - 1, y); y -= TABLE.FOODS[f][0] * 2; });
      const gone = clock01(t, plate.fellAt, 900); if (gone < 1 && !reduced) plate.fell.forEach((f, i) => { const q = hash(`x${i}`), vx = ((q % 60) - 30) * 1.1, vy = -20 - (q >> 6) % 30; food(f, Math.round(ax + vx * gone), Math.round(ay - i * 3 + vy * gone + 90 * gone * gone)); });
    } });
  }
  /** Sit down until you have had enough. What it gives back is { full, sent, best }. */
  function feastTable() {
    const claims = feastClaims(), order = TABLE.SEATS.map((s, k) => [Math.hypot(s[0] - P.x, s[1] - P.y), k]).sort((a, b) => a[0] - b[0]);
    const seat = (order.find(([, k]) => TABLE.seatFor(claims, k) === k) || [0, -1])[1];
    if (S.map !== 'block' || seat < 0) return Promise.resolve({ full: true });
    return openPanel('battle feast', (el, done, onClose) => {
      const run = { sent: 0, best: 0, full: false }, says = FT.says;
      const what = h('div', { class: 'foe' }), lines = feed(), tray = h('div', { class: 'tray', hidden: true }), acts = h('div', { class: 'acts' }), rest = h('div', { class: 'acts rest' });
      const name = (k) => (k === feast.seat() ? 'You' : atSeat(k)), fill = (pair, by, more = {}) => (Array.isArray(pair) ? pair[by === feast.seat() ? 0 : 1] : pair).replace(/\{(\w)\}/g, (_, q) => (q === 'n' ? name(by) : more[q]));
      const say = (text) => lines.say(text);
      const inches = (n) => `${n} inch${n === 1 ? '' : 'es'}`;
      let rolling = false, was = '', people = null, parked = false; // `parked`: we moved the keyboard's place to the buttons underneath, and not the player
      const leave = () => { if (run.over) return; run.over = true; feastUi = null; feast = null; mode = 'world'; done(run); feastNews(); announce(); save(); };
      const act = async (k) => {
        const [, stat] = TABLE.FOODS[k] || [], s = feast.state(); if (rolling) return;
        SND.fx('pick'); tray.hidden = true;
        if (!stat) { // eating, or sending
          const ate = s.heap[s.heap.length - 1]; if (!feast.act(k, performance.now())) return;
          if (k === TABLE.ATE && ate && S.health > 0) { S.health -= 1; refreshHud(); say(`You feel better for that. ${HEALTH[S.health]}.`); }
          return;
        }
        const dc = TABLE.dcOf(s.heap, k), die = S.dice[stat], box = dieEl(`Your ${STAT[stat]}`, die), r = roll(die, S.health >= 3 && PROACTIVE[stat] ? -1 : 0, dc);
        rolling = true; draw(); tray.replaceChildren(box.el, h('div', { class: 'vs', text: `DC ${dc}` })); tray.hidden = false;
        await spin(box, r); await wait(900); rolling = false; if (run.over || !feast) return;
        const ok = r.total >= dc; if (!ok) { S.tokens += 1; refreshHud(); }
        feast.act(ok ? k : TABLE.FELL, performance.now()); draw();
      };
      function draw() {
        const s = feast.state(), mine = s.to === feast.seat(), high = TABLE.high(s.heap), key = [s.n, s.to, mine, rolling].join(); if (key === was) return; was = key;
        if (mine && !rolling) tray.hidden = true; // the dice and the buttons take turns, so that the panel keeps its height
        what.replaceChildren(h('span', { text: `${FT.title}: ${high ? `${inches(high)} high` : 'empty'}` }), h('small', { text: mine ? 'It\'s your turn' : `${name(s.to)} has the plate` }));
        const held2 = acts.contains(document.activeElement) || document.activeElement === document.body || (parked && rest.contains(document.activeElement));
        acts.replaceChildren(...(!mine || rolling ? [] : [
          ...(high >= TABLE.READY ? [h('button', { type: 'button', class: 'send', onclick: () => act(TABLE.SENT) }, 'Send the plate', h('small', { text: 'It goes to somebody who couldn\'t come.' }))] : []),
          ...TABLE.offers(s.n).map((k) => { const [size, stat] = TABLE.FOODS[k]; return h('button', { type: 'button', onclick: () => act(k) }, `Add ${FT.foods[k].name}`, h('small', {}, signed(`+${size}. ${STAT[stat]} d${S.dice[stat]}, DC ${TABLE.dcOf(s.heap, k)}`)), h('small', { class: 'how', text: `${FT.how[stat]}.` })); }),
          ...(s.heap.length ? [h('button', { type: 'button', class: 'quiet', onclick: () => act(TABLE.ATE) }, `Eat ${FT.foods[s.heap[s.heap.length - 1]].name}`, h('small', { text: S.health ? 'It makes the plate lower, and you feel better.' : 'It makes the plate lower.' }))] : []),
        ]));
        if (held2 && !chatting) { const b = acts.querySelector('button') || rest.querySelector('button'); if (b) b.focus({ preventScroll: true }); parked = !acts.children.length; }
      }
      rest.addEventListener('pointerdown', () => { parked = false; }); rest.addEventListener('keydown', () => { parked = false; });
      feastUi = {
        say, tick: draw,
        turn(s) {
          const more = { f: TABLE.food(s.what) ? FT.foods[s.what].name : plate.ate || 'something', h: inches(s.size), w: FT.to[s.sent % FT.to.length] };
          const deed = TABLE.food(s.what) ? says.put : { [TABLE.ATE]: says.ate, [TABLE.SENT]: says.sent, [TABLE.FELL]: says.fell, [TABLE.PASS]: says.pass }[s.what];
          const anew = s.what === TABLE.SENT || s.what === TABLE.FELL, next = s.nb === 50 ? fill(says.nibble, 0, { f: plate.nib || 'something' }) : s.nb ? fill(anew ? says.fresh : says.then, 0, { f: FT.foods[s.nb].name }) : '';
          if (s.by !== feast.seat() && !rolling) tray.hidden = true;
          if (deed) say(`${fill(deed, s.by, more)} ${next}`);
          if (s.what === TABLE.SENT) { run.sent += 1; run.best = Math.max(run.best, s.size); SND.fx('jobdone', 0.7); } else if (s.what === TABLE.FELL) { SND.fx('bump'); SND.fx('em-laugh', 0.8); } else if (deed) SND.fx('land', 0.8);
          if (!anew) run.best = Math.max(run.best, TABLE.high(s.heap));
          if (s.to === feast.seat() && s.by !== s.to) SND.fx('next');
          draw(); announce();
        },
        people(now2) { if (people) { for (const k of now2) if (!people.has(k) && k !== feast.seat()) say(fill(says.sits, k)); for (const [k, n] of people) if (!now2.includes(k)) say(says.leaves.replace('{n}', n)); } people = new Map(now2.map((k) => [k, name(k)])); was = ''; draw(); },
        full() { run.full = true; leave(); },
      };
      mode = 'table'; plate.heap = []; plate.from = null; plate.seat = seat; feastTalk = 0;
      feast = TABLE.table({ seat, nonce: Math.floor(Math.random() * 1e6), tell: () => announce(), on: feastEvent });
      sitAt(seat);
      rest.append(h('button', { type: 'button', text: 'Raise your cup', onclick: () => feast.raise(performance.now()) }), h('button', { type: 'button', text: 'Say something', onclick: () => chat(null) }), h('button', { type: 'button', class: 'quiet', text: 'Get up', onclick: leave }));
      el.append(what, lines.el, h('div', { class: 'foot' }, tray, acts), rest); onClose(leave);
      say(FT.start); feastNews(); feastUi.people(feast.here()); draw(); announce(); soundScene();
    });
  }

  /** With nobody else playing, the two who are always at it kick it to each other. */
  const PAIRS = { square: ['posy', 'bess'], quad: ['tibb', 'orsa'] };
  function passing(t) {
    const two = cur && PAIRS[cur.id] && PAIRS[cur.id].map((id) => cur.npcs.find((n) => n.def.id === id && here(n))); if (!two || !two[0] || !two[1]) return null;
    const long = 1300, k = Math.floor(t / long) % 2, u = reduced ? 0 : (t % long) / long, a = two[k], b = two[1 - k], [ax, ay, bx, by] = [a.px / TS, a.py / TS, b.px / TS, b.py / TS];
    if (Math.abs(ax - bx) + Math.abs(ay - by) > 7) return null;
    if (u < 0.12) kicks[a.def.id] = t;
    return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, up: 4 * u * (1 - u) * 26 };
  }
  /** The bag, and its shadow on the grass under it. */
  function drawBag(cx, cy) {
    const b = ring ? ring.where(performance.now()) : passing(performance.now()); if (!b) return;
    const x = Math.round(b.x * TS + 8 - cx), y = Math.round(b.y * TS + 14 - cy), up = Math.round(b.up), w = up > 40 ? 1 : up > 16 ? 2 : 3;
    ctx.globalAlpha = 0.35; R(ctx, x - w, y, w * 2, 2, '#120d16'); ctx.globalAlpha = 1;
    const top = y - up - 4, turn = Math.floor(performance.now() / 110) % 2;
    R(ctx, x - 3, top - 1, 6, 5, '#3a2a3e'); R(ctx, x - 2, top - 2, 4, 7, '#3a2a3e');
    R(ctx, x - 2, top - 1, 4, 5, '#f4ecdc'); R(ctx, x - 1 + turn, top - 1, 1, 5, '#d8554a'); R(ctx, x - 2, top + 3, 4, 1, '#cbbfae');
  }
  /** A ring round your foot that closes as the bag comes down. It is yellow while a kick would count. */
  function drawFoot(cx, cy) {
    const due = ring && ring.due(); if (!due || ringSeat === null) return;
    const t = performance.now(), left = Math.max(0, (due.at - t) / (due.at - due.from)), ok = Math.abs(t - due.at) <= due.room, x = Math.round(P.px - cx + 8), y = Math.round(P.py - cy + 14);
    const rx = 7 + Math.round(left * 18), ry = 3 + Math.round(left * 8), n = 8 + rx * 2;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; R(ctx, Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), ok ? 2 : 1, ok ? 2 : 1, ok ? '#ffd95e' : '#fdf6ec'); }
  }

  const tagBox = $('#tags'), sayBox = $('#says');
  /** The bubbles: one for everybody on this map who is saying something, or typing, and one for you. */
  function placeSays(cx, cy) {
    const now = performance.now(), want = [], on = (k) => (k && now < k.until ? k.text : '');
    if (mode === 'world' || mode === 'bag' || mode === 'table') {
      for (const f of folks) if (f.on && on(f.say)) want.push([f.say.text, f.px, f.py, 14, f.say.at, 'A neighbour', TABLE.FOLK[f.i][1] > 9]);
      for (const p of peers.values()) if (p.m === cur.id && !p.quiet) { const text = on(p.say) || (p.t ? '...' : ''); if (text) want.push([text, p.px, p.py, 26, p.say ? p.say.at : 0, p.n, p.plate && p.y > 9]); }
      if (on(mySay)) want.push([mySay.text, P.px, P.py, 14, mySay.at, 'You', mode === 'table' && P.y > 9]);
    }
    const edge = mode === 'table' ? panel.getBoundingClientRect().top - stage.getBoundingClientRect().top + 2 : Infinity; // what hangs under the table stays out from under the panel
    want.sort((a, b) => b[4] - a[4]); // the newest sits over its speaker, and an older one in its way moves up
    sayBox.classList.toggle('over', mode === 'table'); // there is less room above a table
    const down = [];
    while (sayBox.children.length > want.length) sayBox.lastChild.remove();
    while (sayBox.children.length < want.length) sayBox.append(h('div', { class: 'bubble' }));
    want.forEach(([text, px, py, up, , who, below], i) => {
      const el = sayBox.children[i], wide = VW * SC;
      el.dataset.who = who;
      if (el.textContent !== text) el.textContent = text;
      el.classList.toggle('mine', who === 'You' && text === on(mySay)); el.classList.remove('up');
      const w = el.offsetWidth, x = Math.round((px - cx + 8) * SC), at = Math.max(w / 2 + 6, Math.min(wide - w / 2 - 6, x));
      el.classList.toggle('under', !!below);
      let y = below ? Math.round((py - cy + 26) * SC) + el.offsetHeight + 16 : Math.max(el.offsetHeight + 14, Math.round((py - cy - up) * SC));
      if (below) y = Math.min(y, edge);
      for (const b of down) if (at - w / 2 < b.r && at + w / 2 > b.l && y > b.t && y - el.offsetHeight < b.b) { el.classList.add('up'); y = below && b.b + el.offsetHeight + 10 < edge ? b.b + el.offsetHeight + 10 : b.t - 2; }
      down.push({ l: at - w / 2, r: at + w / 2, t: y - el.offsetHeight - 8, b: y });
      el.style.setProperty('--tail', `${Math.max(14 - w / 2, Math.min(w / 2 - 14, x - at))}px`);
      el.style.transform = `translate(${Math.round(at - w / 2)}px, ${y - 8}px) translateY(-100%)`;
    });
  }
  function placeTags(cx, cy) {
    const want = [];
    if (mode === 'world' || mode === 'bag' || mode === 'table' || mode === 'haul') for (const [id, p] of peers) if (p.m === cur.id) want.push([id, p]);
    while (tagBox.children.length > want.length) tagBox.lastChild.remove();
    while (tagBox.children.length < want.length) tagBox.append(h('span', { class: 'tag' }));
    want.forEach(([, p], i) => {
      const em = showing(p.em), el = tagBox.children[i], label = p.b ? `${p.n} (in a fight)` : em && !ART.emote ? `${p.n} ${says(em.kind)[2]}` : p.n;
      if (el.textContent !== label) el.textContent = label;
      el.classList.toggle('with', !!(troop && p.u && troop.has(p.u[0])));
      el.style.transform = `translate(${Math.round((p.px - cx + 8) * SC)}px, ${Math.round((p.py - cy + (p.plate && p.y > 9 ? 17 : em && ART.emote ? -34 : -12)) * SC)}px) translate(-50%, ${p.plate && p.y > 9 ? 0 : -100}%)`; // under the ones on the near side of the table
    });
  }
  async function connect() {
    try {
      room = await HERE.join(hearPeers, () => { room = null; peers.clear(); ringNews(); matchNews(); feastNews(); $('#here').hidden = true; });
      announce();
    } catch (e) { room = null; }
  }

  // ================================================================ input
  const KEYDIR = { ArrowDown: 0, s: 0, ArrowRight: 1, d: 1, ArrowLeft: 2, a: 2, ArrowUp: 3, w: 3 };
  function moveFocus(delta) {
    if (!focusBox) return false;
    const els = [...focusBox.querySelectorAll('button:not([disabled]), input, a[href]')];
    if (!els.length) return false;
    const i = els.indexOf(document.activeElement);
    els[(i + delta + els.length) % els.length].focus();
    return true;
  }
  // Up and down in the Sheet scroll it. A button that is in sight, and next in that
  // direction, is picked out on the way, so that the keyboard can still reach it.
  let glide = null; // { dir, owed, held }: which way it is going, and how far a single press still has to go
  const inSheet = () => !!pager && !panel.hidden && panel.classList.contains('menu');
  function scrollPanel(dir) {
    const box = panel.getBoundingClientRect(), els = [...panel.querySelectorAll('button:not([disabled])')].filter((b) => !b.closest('.topbar'));
    const at = els.indexOf(document.activeElement), next = at < 0 ? (dir > 0 ? els[0] : null) : els[at + dir] || (dir < 0 ? panel.querySelector('.tabs [aria-selected="true"]') : null);
    const end = dir > 0 ? panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2 : panel.scrollTop <= 1, r = next && next.getBoundingClientRect();
    if (next && (end || (!next.closest('.tabs') && r.top >= box.top && r.bottom <= box.bottom))) next.focus({ preventScroll: true });
    if (!end) glide = { dir, owed: 72 + (glide && glide.dir === dir ? Math.max(0, glide.owed) : 0), held: false }; // quick presses add up
  }
  function rollOn(dt) {
    if (!glide) return;
    if (!inSheet()) { glide = null; return; }
    const by = glide.held ? dt * 620 : Math.min(dt * 620, glide.owed); panel.scrollTop += glide.dir * Math.ceil(by); glide.owed -= by;
    if (glide.owed <= 0 && !glide.held) glide = null;
  }
  /** Up, down, left or right while the Sheet is open. */
  function turnSheet(dir, held) {
    if (dir === 0 || dir === 3) { if (!held) scrollPanel(dir === 0 ? 1 : -1); else glide = { dir: dir === 0 ? 1 : -1, owed: 0, held: true }; return; }
    if (held) return;
    if (document.activeElement.closest('.level')) moveFocus(dir === 1 ? 1 : -1); else pager.turn(dir === 1 ? 1 : -1);
  }
  function pressA() {
    const a = document.activeElement;
    if (focusBox && a && focusBox.contains(a) && a.tagName === 'BUTTON') return a.click();
    if (advance) return advance();
    if (mode === 'world' && !busy) interact();
  }
  function pressB() {
    if (closer) return closer();
    openMenu();
  }
  let spell = null; // a rune picked out of the Bag, to draw once the Sheet is shut
  function openMenu(tab) {
    if (mode === 'world' && !busy && panel.hidden) { busy = true; menu(tab).finally(() => { busy = false; save(); const id = spell; spell = null; if (id) script(id.startsWith('cast:') ? [() => castSpell(id.slice(5))] : W.runes[id].cast(S, api)); }); }
  }
  function pressMap() {
    if (mode === 'map' && closer) return closer();
    if (mode !== 'world' || busy || !panel.hidden) return;
    if (holdsPlan()) { busy = true; planScreen().finally(() => { busy = false; save(); }); return; }
    if (isDark(cur)) return toast(typeof cur.lightless === 'function' ? 'It\'s too dark in here to read your map.' : 'Your map doesn\'t show anything under the ground.');
    if (!has('map')) return toast('You haven\'t got a map. The General Store sells them.');
    busy = true; mapScreen().finally(() => { busy = false; save(); });
  }
  window.addEventListener('keydown', (e) => {
    const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    if (typing) { if (e.key === 'Escape') e.target.blur(); if (e.key === 'Enter') { e.preventDefault(); moveFocus(1); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; // the browser's own
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const page = (/^[1-9]$/.test(k) && tabsNow()[k - 1] && tabsNow()[k - 1][0]) || { b: 'bag', j: 'jobs', c: 'codex', h: 'help', g: S && S.flags.way ? 'magic' : '' }[k];
    if (page) { e.preventDefault(); if (!e.repeat) { if (pager) pager.show(page); else openMenu(page); } return; }
    if (k === 'f') { e.preventDefault(); if (!e.repeat) setFull(!isFull()); return; }
    if (k in KEYDIR) {
      e.preventDefault();
      if (pen && pen(KEYDIR[k], e.repeat)) return;
      if (inSheet()) return turnSheet(KEYDIR[k], e.repeat);
      if (pager && (KEYDIR[k] === 1 || KEYDIR[k] === 2) && !document.activeElement.closest('.level')) { if (!e.repeat) pager.turn(KEYDIR[k] === 1 ? 1 : -1); return; }
      if (focusBox) { if (!e.repeat) moveFocus(KEYDIR[k] === 0 || KEYDIR[k] === 1 ? 1 : -1); return; }
      held[KEYDIR[k]] = true; return;
    }
    if (k === 'Enter' || k === ' ') {
      const a = document.activeElement;
      if (a && a.tagName === 'A' && k === 'Enter') return; // the browser follows it
      e.preventDefault();
      if (!e.repeat) { if (a && a.tagName === 'BUTTON') a.click(); else pressA(); } // held down, it does not run on into the next list
      return;
    }
    if (k === 'e') { e.preventDefault(); if (!e.repeat) greet(facing()); return; }
    if (k === 't') { e.preventDefault(); const q = facing() || [...peers.values()].find((p) => !p.b && !p.quiet && inEar(p)); if (!e.repeat && q && !busy) { if (q.quiet) greet(q); else chat(q.id); } return; }
    if (k === 'm') { e.preventDefault(); if (!e.repeat) pressMap(); return; }
    if (k === 'n') { e.preventDefault(); if (!e.repeat) writeChit(); return; }
    if (k === 'x' || k === 'Escape') { e.preventDefault(); if (!e.repeat) pressB(); }
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ' && e.target && e.target.tagName === 'BUTTON') e.preventDefault(); });
  window.addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYDIR) { held[KEYDIR[k]] = false; if (glide) glide.held = false; } });
  $('#toast').addEventListener('pointerdown', () => { if (noteUp) noteUp.up = Infinity; }); // out of the way
  window.addEventListener('blur', () => { glide = null; for (const k of [0, 1, 2, 3]) held[k] = false; });
  for (const b of document.querySelectorAll('[data-dir]')) {
    const dir = Number(b.dataset.dir);
    const down = (e) => { e.preventDefault(); if (inSheet()) turnSheet(dir); else if (focusBox) moveFocus(dir === 0 || dir === 1 ? 1 : -1); else held[dir] = true; };
    const up = () => { held[dir] = false; };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  $('#btn-a').addEventListener('click', (e) => { e.currentTarget.blur(); pressA(); });
  $('#btn-b').addEventListener('click', (e) => { e.currentTarget.blur(); pressB(); });
  $('#film-skip').addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); if (film) film.end(); });
  filmBox.addEventListener('click', () => { if (film && advance) advance(); });
  $('#btn-menu').addEventListener('click', (e) => { e.currentTarget.blur(); pressB(); });
  dlg.addEventListener('click', (e) => { if (advance && !e.target.closest('button')) advance(); });
  $('#here').addEventListener('click', () => greet(facing()));
  $('#btn-map').addEventListener('click', (e) => { e.currentTarget.blur(); pressMap(); });

  // ================================================================= boot
  let last = 0, ticks = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (mode === 'world') updateWorld(dt); else if (mode === 'bag' || mode === 'haul') stroll(dt, true); // the hosts walk to where they play
    if (film) filmTick(dt);
    shown = false; if (film) drawFilm(t); else if (mode === 'title') LAND.draw(ctx, t, { VW, VH, ...view, still: reduced }); else if (mode === 'battle' && bat) drawBattle(t); else if (mode === 'map' && chart) drawMap(t); else if (cur) drawWorld(t);
    if (!shown && !glass.hidden) glass.hidden = true;
    matchTick(performance.now()); feastTick(performance.now()); blink(t); rollOn(dt); showNotes(dt);
    if (cur && ticks++ % (film ? 4 : 15) === 0) soundScene();
    playTime(performance.now()); showChits(dt);
    requestAnimationFrame(frame);
  }
  function start(hot) {
    buildArt(); buildScenes(); buildMaps(); fit(); drawMoonChip();
    new ResizeObserver(fit).observe(stage);
    const carried = hot && hot.save ? load(hot.save) : null;
    if (carried) { S = carried; cur = maps[S.map]; begin(); } else title();
    requestAnimationFrame(frame);
    connect();
  }
  // A small hook for tests and for poking at the world from the console.
  window.__qt = {
    state: () => S, mode: () => mode, busy: () => busy, rules: window.QT_RULES,
    pos: () => ({ map: cur && cur.id, x: P.x, y: P.y, dir: P.dir, moving: P.moving }),
    go: (mapId, x, y, dir = 0) => { placePlayer(mapId, x, y, dir); save(); },
    footing, warp, script,
    sound: SND, chart: CHART, ink, pencil, people: () => cur.npcs.filter(here), bag: () => ring, film: () => film, play: (id) => { busy = true; return screening(id, true).finally(() => { busy = false; }); }, bout: () => match, feast: () => feast, folks,
  };
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(() => ({ save: S })); } catch (e) { /* older viewer */ }
  let booted = false;
  const boot = (data) => { if (booted) return; booted = true; start(data || {}); };
  if (hot && hot.ready) { try { hot.ready(boot); } catch (e) { /* fall through */ } setTimeout(boot, 1500); }
  else boot(hot && hot.data);
})();
