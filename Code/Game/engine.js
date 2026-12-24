/*
 * The engine. It draws, moves, rolls and talks. It knows the rules of
 * Questing Time! and nothing about the world: every name, place, line and
 * number comes from world.js.
 */
(() => {
  'use strict';
  const W = window.QT_WORLD;
  const CODEX = window.QT_CODEX || { built: '', people: [], places: [], sessions: [], party: '' };
  const TS = 16;
  const DIRS = [[0, 1], [1, 0], [-1, 0], [0, -1]]; // down, right, left, up
  const STATS = ['pro', 'con', 'int', 'wis', 'cha', 'ins'];
  const STAT = { pro: 'Prowess', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma', ins: 'Instinct' };
  const PROACTIVE = { pro: 1, int: 1, cha: 1 };
  const HEALTH = ['Normal', 'Minor Damage', 'Major Damage', 'Critical Damage', 'Incapacitated', 'Dead'];
  const TIERS = ['Enemy', 'Misaligned', 'Neutral', 'Aligned', 'Ally'];
  const LADDER = [4, 6, 8, 10, 12, 20];
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 60) : ms));
  function hash(str) { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rngFrom(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ================================================================= rules
  const d = (n) => 1 + Math.floor(Math.random() * n);
  /** One exploding die. A DC check stops at the first success; an opposed roll runs out. */
  function explode(n, stopAt = Infinity) {
    const parts = []; let total = 0;
    for (;;) { const r = d(n); parts.push(r); total += r; if (r !== n || total >= stopAt || parts.length > 30) break; }
    return { die: n, parts, total };
  }
  /** mode: 1 advantage, -1 disadvantage, 0 straight. The whole pool is rolled twice. */
  function roll(n, mode = 0, stopAt = Infinity) {
    const a = explode(n, stopAt);
    if (!mode) return { ...a, mode: 0, other: null };
    const b = explode(n, stopAt);
    const hi = a.total >= b.total ? a : b, lo = hi === a ? b : a;
    return mode > 0 ? { ...hi, mode, other: lo } : { ...lo, mode, other: hi };
  }
  const netMode = (flags) => Math.sign(flags.reduce((s, f) => s + f, 0));
  /** Alignment moves the DC by 20%, never by less than 1, never below 1. */
  function adjustDC(dc, tier) {
    if (tier === 2) return dc;
    const up = tier < 2;
    let adj = Math.round(dc * (up ? 1.2 : 0.8));
    if (adj === dc) adj += up ? 1 : -1;
    return Math.max(1, adj);
  }
  const clicksFor = (margin, step = 5) => (margin >= 1 ? 1 + Math.floor(margin / step) : 0);
  const band = (c) => ['No harm done.', 'A glancing hit.', 'A solid hit.', 'A bad one.', 'Near enough to fatal.'][Math.min(c, 4)];
  const stepUp = (n) => LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(n) + 1)];
  function coin(c) {
    const g = Math.floor(c / 1000), s = Math.floor((c % 1000) / 100), k = c % 100;
    const out = [];
    if (g) out.push(`${g} gold`); if (s) out.push(`${s} silver`); if (k || !out.length) out.push(`${k} copper`);
    return out.join(', ');
  }
  function rollText(r) {
    let t = r.parts.join(' + ');
    if (r.parts.length > 1) t += ` = ${r.total}`;
    return t;
  }

  // ================================================================= state
  const SAVE = 'qt-board-save-v1';
  let S = null;
  function newState(name, race) {
    const align = {};
    for (const [id, f] of Object.entries(W.factions)) align[id] = 1 + (f.kin.includes(race) ? 1 : 0);
    return {
      v: 1, name, race, dice: { ...W.races[race].dice }, health: 0, tokens: 0,
      copper: W.start.copper, items: { ...W.start.items }, flags: {}, quests: {}, align,
      map: W.start.map, x: W.start.x, y: W.start.y, dir: W.start.dir,
      ale: 0, kit: Math.floor(Math.random() * 6), lit: false, giggle: false,
    };
  }
  function save() { if (!S) return; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* private window */ } }
  function load(raw) {
    try {
      const s = raw || JSON.parse(localStorage.getItem(SAVE) || 'null');
      if (s && s.v === 1 && W.races[s.race] && W.maps[s.map]) return s;
    } catch (e) { /* no storage */ }
    return null;
  }
  const has = (id) => (S.items[id] || 0) > 0;
  const race = () => W.races[S.race];
  const can = (ab) => race().abilities.includes(ab);

  // =================================================================== art
  const art = {};
  const cvs = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return c; };
  const R = (g, x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(x, y, w, hh); };
  function speck(g, r, cols, n, w = 16, hh = 16) { for (let i = 0; i < n; i++) R(g, (r() * w) | 0, (r() * hh) | 0, 1, 1, cols[(r() * cols.length) | 0]); }
  /** Speckle only what is already painted, so nothing strays onto transparent ground. */
  function speckOn(g, r, cols, n) {
    const w = g.canvas.width, hh = g.canvas.height, a = g.getImageData(0, 0, w, hh).data;
    for (let i = 0; i < n * 4 && n > 0; i++) {
      const x = (r() * w) | 0, y = (r() * hh) | 0;
      if (a[(y * w + x) * 4 + 3] > 40) { R(g, x, y, 1, 1, cols[(r() * cols.length) | 0]); n--; }
    }
  }
  function blob(g, cx, cy, rx, ry, fn) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      const k = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (k <= 1) { const c = fn(x, y, k); if (c) R(g, x, y, 1, 1, c); }
    }
  }
  /** A one-pixel dark edge round whatever is drawn, so sprites read on any ground. */
  function outline(c, col = '#1d1420') {
    const g = c.getContext('2d'), w = c.width, hh = c.height;
    const src = g.getImageData(0, 0, w, hh), a = src.data, edge = [];
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < hh && a[(y * w + x) * 4 + 3] > 40;
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push([x, y]);
    }
    for (const [x, y] of edge) R(g, x, y, 1, 1, col);
    return c;
  }
  function tile(name, w, hh, fn, edged) {
    const c = cvs(w, hh), g = c.getContext('2d', { willReadFrequently: true });
    fn(g, rngFrom(hash(name)));
    art[name] = edged ? outline(c) : c;
  }

  function buildArt() {
    const grass = (g, r) => { R(g, 0, 0, 16, 16, '#5fb26a'); speck(g, r, ['#4fa15d', '#72c279', '#4a9a58'], 26); };
    tile('grass', 16, 16, grass);
    tile('grass2', 16, 16, (g, r) => {
      grass(g, r);
      for (const [x, y, c] of [[3, 4, '#ffd1e8'], [11, 6, '#fff1a8'], [6, 12, '#ffffff'], [13, 13, '#ffb3d1']]) { R(g, x, y, 2, 2, c); R(g, x, y + 2, 1, 1, '#3d8a4b'); }
    });
    tile('road', 16, 16, (g, r) => { R(g, 0, 0, 16, 16, '#cba56c'); speck(g, r, ['#b8905a', '#d9b780', '#ad8650'], 30); });
    const stones = (g, r, mortar, cols) => {
      R(g, 0, 0, 16, 16, mortar);
      for (let row = 0; row < 4; row++) for (let x = (row % 2 ? -3 : 0); x < 16; x += 6) {
        const c = cols[(r() * cols.length) | 0];
        R(g, x, row * 4, 5, 3, c); R(g, x, row * 4, 5, 1, 'rgba(255,255,255,.18)');
      }
    };
    tile('cobble', 16, 16, (g, r) => stones(g, r, '#8a8199', ['#b9b1c9', '#aea6bf', '#c4bdd2']));
    tile('cobble2', 16, 16, (g, r) => { stones(g, r, '#5e5468', ['#8a8094', '#7f7589', '#948a9e']); speck(g, r, ['#d97aa8', '#c2608f'], 9); });
    tile('brick', 16, 16, (g, r) => {
      R(g, 0, 0, 16, 16, '#6b2620');
      for (let row = 0; row < 4; row++) for (let x = (row % 2 ? -4 : 0); x < 16; x += 8) {
        R(g, x, row * 4, 7, 3, ['#b8432f', '#a83a29', '#c24e37'][(r() * 3) | 0]); R(g, x, row * 4, 7, 1, 'rgba(255,255,255,.12)');
      }
    });
    for (let f = 0; f < 3; f++) tile('water' + f, 16, 16, (g, r) => {
      R(g, 0, 0, 16, 16, '#3d86c6'); speck(g, r, ['#347bb8', '#4a93d2'], 18);
      for (const [x, y] of [[1, 3], [9, 7], [4, 12], [12, 14]]) R(g, (x + f * 3) % 14, y, 4, 1, '#7fc0ee');
    });
    const planks = (g, r) => {
      R(g, 0, 0, 16, 16, '#b07a45');
      for (let y = 3; y < 16; y += 4) R(g, 0, y, 16, 1, '#8d5c30');
      for (const [x, y] of [[5, 0], [12, 4], [3, 8], [10, 12]]) R(g, x, y, 1, 3, '#8d5c30');
      speck(g, r, ['#a26d3b', '#bd8751'], 14);
    };
    tile('floor', 16, 16, planks);
    tile('floor_broken', 16, 16, (g, r) => {
      planks(g, r);
      for (let i = 0; i < 5; i++) { const x = (r() * 12) | 0, y = (r() * 12) | 0; R(g, x, y, 3, 1, '#3b2416'); R(g, x + 1, y + 1, 2, 1, '#3b2416'); R(g, x + 2, y + 2, 1, 1, '#2a1a12'); }
      speck(g, r, ['#e9dfc8', '#3b2416'], 8);
    });
    tile('hole', 16, 16, (g, r) => { planks(g, r); blob(g, 7.5, 7.5, 7, 6.5, (x, y, k) => (k > 0.72 ? '#3b2416' : '#150d0a')); });
    tile('rug', 16, 16, (g) => { R(g, 0, 0, 16, 16, '#9c3b55'); R(g, 0, 0, 16, 1, '#ffd166'); R(g, 0, 15, 16, 1, '#ffd166'); for (let x = 2; x < 16; x += 4) R(g, x, 6, 2, 4, '#c85f79'); });
    tile('mat', 16, 16, (g, r) => { planks(g, r); R(g, 1, 6, 14, 9, '#6d597a'); R(g, 2, 7, 12, 7, '#8a7499'); });
    tile('void', 16, 16, (g) => R(g, 0, 0, 16, 16, '#120d16'));
    tile('wallcap', 16, 16, (g) => { R(g, 0, 0, 16, 16, '#2b1f26'); R(g, 0, 0, 16, 2, '#3d2d36'); });
    const plaster = (g) => { R(g, 0, 0, 16, 16, '#e3d5b2'); R(g, 0, 0, 16, 2, '#70482a'); R(g, 0, 13, 16, 3, '#c2b190'); R(g, 0, 0, 1, 16, '#70482a'); R(g, 15, 0, 1, 16, '#70482a'); };
    tile('wallface', 16, 16, plaster);
    tile('wallshelf', 16, 16, (g, r) => {
      plaster(g); R(g, 2, 6, 12, 1, '#70482a'); R(g, 2, 11, 12, 1, '#70482a');
      for (let i = 0; i < 4; i++) { R(g, 3 + i * 3, 3, 2, 3, ['#7fe0b0', '#ff7ab8', '#ffd166', '#7fc0ee'][(r() * 4) | 0]); R(g, 3 + i * 3, 8, 2, 3, ['#c2452f', '#7fe0b0', '#ffd166', '#b9b1c9'][(r() * 4) | 0]); }
    });
    const roof = (base, dark, lite) => (g) => {
      R(g, 0, 0, 16, 16, base);
      for (let row = 0; row < 4; row++) { R(g, 0, row * 4 + 3, 16, 1, dark); for (let x = (row % 2 ? 0 : 4); x < 16; x += 8) R(g, x, row * 4, 1, 3, dark); R(g, 0, row * 4, 16, 1, lite); }
    };
    tile('roof_drum', 16, 16, roof('#5d62a6', '#444883', '#7479bd'));
    tile('roof_store', 16, 16, roof('#2f8f83', '#226b62', '#46a89b'));
    tile('roof_pink', 16, 16, roof('#d06a9a', '#a94d79', '#e488b3'));
    tile('roof_mustard', 16, 16, roof('#c99a2e', '#a07a20', '#dfb44a'));
    tile('roof_thatch', 16, 16, (g, r) => { R(g, 0, 0, 16, 16, '#c8a85a'); for (let y = 0; y < 16; y += 2) for (let x = (y % 4 ? 1 : 0); x < 16; x += 3) R(g, x, y, 1, 2, '#a98a40'); speck(g, r, ['#dcc078'], 14); });
    tile('roof_faded', 16, 16, roof('#8a6f84', '#6a5466', '#9c8296'));
    const wall = (g) => { R(g, 0, 0, 16, 16, '#ead9b5'); R(g, 0, 0, 16, 1, '#70482a'); R(g, 0, 15, 16, 1, '#8d7250'); R(g, 0, 0, 1, 16, '#c9b78f'); };
    tile('wall', 16, 16, wall);
    tile('wall_window', 16, 16, (g) => { wall(g); R(g, 3, 3, 10, 9, '#70482a'); R(g, 4, 4, 8, 7, '#7fc6e8'); R(g, 7, 4, 1, 7, '#70482a'); R(g, 4, 7, 8, 1, '#70482a'); R(g, 5, 5, 1, 1, '#ffffff'); });
    tile('wall_boarded', 16, 16, (g) => { R(g, 0, 0, 16, 16, '#b9a78a'); R(g, 0, 0, 16, 1, '#5a4030'); R(g, 3, 3, 10, 9, '#3a2c26'); R(g, 2, 4, 12, 2, '#8d6a45'); R(g, 2, 8, 12, 2, '#7d5c3a'); R(g, 0, 15, 16, 1, '#6a5466'); });
    tile('door', 16, 16, (g) => { wall(g); R(g, 3, 1, 10, 15, '#5a3a1e'); R(g, 4, 2, 8, 14, '#8a5527'); R(g, 7, 2, 1, 14, '#6e431e'); R(g, 10, 8, 1, 2, '#ffd166'); });
    tile('bridge', 16, 16, (g, r) => { stones(g, r, '#6f6880', ['#a9a2b8', '#9d96ad']); R(g, 0, 0, 16, 2, '#57506a'); R(g, 0, 14, 16, 2, '#57506a'); });
    tile('crops', 16, 16, (g, r) => { R(g, 0, 0, 16, 16, '#7a5a3a'); for (let y = 1; y < 16; y += 4) for (let x = 1; x < 16; x += 4) { R(g, x, y, 2, 2, '#4fa15d'); R(g, x + 1, y - 1, 1, 1, '#72c279'); } });
    tile('wheat', 16, 16, (g, r) => { R(g, 0, 0, 16, 16, '#c9a23a'); for (let x = 0; x < 16; x += 2) for (let y = (x % 4 ? 0 : 2); y < 16; y += 4) { R(g, x, y, 1, 3, '#e6c35a'); R(g, x, y + 3, 1, 1, '#a07a20'); } });

    // standing things
    const leaf = (x, y, k, cx, cy) => (k > 0.86 ? '#28603a' : (x - cx) + (y - cy) > 3 ? '#2f7a3d' : (x - cx) + (y - cy) < -6 ? '#62b064' : '#3f8f4a');
    tile('tree', 16, 32, (g, r) => { R(g, 6, 20, 4, 12, '#6f4a2a'); R(g, 6, 20, 1, 12, '#52351c'); blob(g, 7.5, 11, 7.5, 10.5, (x, y, k) => leaf(x, y, k, 7.5, 11)); }, true);
    tile('bush', 16, 16, (g) => blob(g, 7.5, 9, 7, 6, (x, y, k) => leaf(x, y, k, 7.5, 9)), true);
    tile('lamp', 16, 32, (g) => { R(g, 7, 9, 2, 21, '#3a3340'); R(g, 5, 29, 6, 3, '#3a3340'); R(g, 4, 2, 8, 8, '#3a3340'); R(g, 5, 3, 6, 6, '#ffe9a6'); R(g, 6, 4, 2, 2, '#ffffff'); R(g, 6, 0, 4, 2, '#3a3340'); }, true);
    tile('sign', 16, 16, (g) => { R(g, 7, 9, 2, 7, '#6f4a2a'); R(g, 2, 2, 12, 8, '#70482a'); R(g, 3, 3, 10, 6, '#c59a5a'); R(g, 4, 5, 8, 1, '#70482a'); R(g, 4, 7, 5, 1, '#70482a'); }, true);
    tile('board', 32, 32, (g) => {
      R(g, 3, 6, 2, 26, '#6f4a2a'); R(g, 27, 6, 2, 26, '#6f4a2a'); R(g, 0, 2, 32, 22, '#70482a'); R(g, 2, 4, 28, 18, '#a9743f'); R(g, 0, 0, 32, 3, '#8d5c30');
      const paper = (x, y, w, hh, c) => { R(g, x, y, w, hh, c); for (let i = 2; i < hh - 1; i += 2) R(g, x + 1, y + i, w - 2, 1, 'rgba(60,40,30,.45)'); R(g, x + ((w / 2) | 0), y, 1, 1, '#c2452f'); };
      paper(4, 6, 7, 9, '#f1e3b8'); paper(13, 5, 6, 7, '#ffffff'); paper(21, 7, 7, 10, '#ffb3d1'); paper(12, 14, 8, 7, '#f1e3b8'); paper(5, 16, 5, 5, '#fff1a8');
    }, true);
    tile('barrel', 16, 16, (g) => { R(g, 3, 2, 10, 13, '#8d5c30'); R(g, 4, 2, 8, 13, '#a9743f'); R(g, 3, 5, 10, 1, '#4a3626'); R(g, 3, 11, 10, 1, '#4a3626'); R(g, 5, 2, 6, 1, '#c59a5a'); }, true);
    tile('crate', 16, 16, (g) => { R(g, 2, 4, 12, 11, '#a9743f'); R(g, 2, 4, 12, 1, '#c59a5a'); R(g, 2, 9, 12, 1, '#70482a'); R(g, 7, 4, 1, 11, '#70482a'); R(g, 2, 4, 1, 11, '#70482a'); R(g, 13, 4, 1, 11, '#70482a'); }, true);
    tile('fence', 16, 16, (g) => { R(g, 0, 7, 16, 2, '#c59a5a'); R(g, 0, 11, 16, 2, '#c59a5a'); for (const x of [2, 7, 12]) R(g, x, 4, 2, 11, '#a9743f'); }, true);
    tile('hay', 16, 16, (g, r) => { R(g, 1, 5, 14, 10, '#d9b95c'); speckOn(g, r, ['#c2a044', '#ead07c'], 22); R(g, 5, 5, 1, 10, '#8d6a2a'); R(g, 10, 5, 1, 10, '#8d6a2a'); }, true);
    tile('counter', 16, 16, (g) => { R(g, 0, 2, 16, 14, '#70482a'); R(g, 0, 2, 16, 5, '#c59a5a'); R(g, 0, 2, 16, 1, '#dcb673'); R(g, 0, 7, 16, 1, '#52351c'); for (const x of [4, 11]) R(g, x, 9, 1, 6, '#52351c'); });
    tile('table', 16, 16, (g) => { R(g, 1, 4, 14, 8, '#c59a5a'); R(g, 1, 4, 14, 1, '#dcb673'); R(g, 1, 11, 14, 2, '#8d5c30'); R(g, 2, 13, 2, 3, '#70482a'); R(g, 12, 13, 2, 3, '#70482a'); R(g, 9, 5, 3, 4, '#e9dfc8'); R(g, 12, 6, 1, 2, '#e9dfc8'); }, true);
    tile('stool', 16, 16, (g) => { R(g, 4, 7, 8, 3, '#c59a5a'); R(g, 5, 10, 1, 5, '#70482a'); R(g, 10, 10, 1, 5, '#70482a'); }, true);
    tile('shelf', 16, 16, (g, r) => { R(g, 1, 0, 14, 16, '#70482a'); for (const y of [1, 6, 11]) { R(g, 2, y, 12, 4, '#3a2c26'); for (let x = 3; x < 13; x += 3) R(g, x, y + 1, 2, 3, ['#7fe0b0', '#ff7ab8', '#ffd166', '#7fc0ee', '#e9dfc8'][(r() * 5) | 0]); } });
    tile('lectern', 16, 16, (g) => { R(g, 6, 8, 4, 8, '#70482a'); R(g, 2, 3, 12, 6, '#8d5c30'); R(g, 3, 2, 10, 5, '#f1e3b8'); R(g, 8, 2, 1, 5, '#b9a078'); R(g, 4, 4, 3, 1, '#6d597a'); R(g, 10, 4, 2, 1, '#6d597a'); }, true);
    tile('stall', 32, 32, (g) => {
      R(g, 2, 10, 2, 22, '#6f4a2a'); R(g, 28, 10, 2, 22, '#6f4a2a');
      for (let x = 0; x < 32; x += 4) R(g, x, 2, 4, 9, (x / 4) % 2 ? '#fff4f8' : '#ff7ab8');
      for (let x = 0; x < 32; x += 4) R(g, x, 11, 4, 2, (x / 4) % 2 ? '#e9d5dd' : '#d94a8f');
      R(g, 2, 20, 28, 4, '#c59a5a'); R(g, 2, 24, 28, 5, '#8d5c30');
      for (const [x, c] of [[5, '#e8862e'], [10, '#e8862e'], [15, '#7c9a3d'], [20, '#ffd166'], [24, '#c2452f']]) { R(g, x, 16, 4, 4, c); R(g, x + 1, 15, 2, 1, '#3d8a4b'); }
    }, true);
    tile('rail', 16, 16, (g) => { R(g, 0, 4, 16, 6, '#6a6478'); R(g, 0, 4, 16, 1, '#8a8499'); R(g, 0, 9, 16, 1, '#4a4558'); R(g, 3, 6, 2, 2, '#7fe3ff'); R(g, 11, 6, 2, 2, '#7fe3ff'); });
    tile('pylon', 16, 24, (g) => { R(g, 5, 0, 6, 24, '#6a6478'); R(g, 5, 0, 1, 24, '#8a8499'); R(g, 3, 20, 10, 4, '#4a4558'); }, true);
    tile('car', 44, 24, (g) => {
      for (let y = 6; y < 18; y++) { const inset = Math.max(0, y - 12); R(g, 2 + inset, y, 40 - inset * 2, 1, y < 8 ? '#a9a2b8' : '#8a8499'); }
      R(g, 2, 6, 40, 1, '#c4bdd2');
      for (const [x, c] of [[7, '#e8862e'], [13, '#e8862e'], [19, '#7c9a3d'], [25, '#e8862e'], [31, '#ffd166']]) { R(g, x, 2, 5, 4, c); R(g, x + 2, 1, 1, 1, '#3d8a4b'); }
      for (const x of [10, 20, 30]) R(g, x, 19, 4, 2, '#7fe3ff');
    }, true);
    tile('bigmush', 48, 64, (g, r) => {
      for (let y = 28; y < 64; y++) { const w = 12 + Math.round(Math.sin((y - 28) / 12) * 2) + (y > 56 ? (y - 56) : 0); const sx = Math.round(24 - w / 2); R(g, sx, y, w, 1, '#e9dfc8'); R(g, sx, y, 2, 1, '#c9bda0'); }
      R(g, 6, 26, 36, 5, '#bfae93'); for (let x = 7; x < 42; x += 2) R(g, x, 27, 1, 4, '#9a8a72');
      blob(g, 24, 15, 23, 14, (x, y, k) => (y > 24 ? null : k > 0.9 ? '#52306f' : y < 8 ? '#a579cf' : '#7b4fa3'));
      for (const [x, y, s] of [[12, 10, 3], [22, 5, 4], [33, 9, 3], [28, 16, 2], [17, 17, 2], [38, 16, 2], [8, 17, 2]]) blob(g, x, y, s, s * 0.8, () => '#f3e7ff');
    }, true);
    tile('toadstools', 16, 16, (g) => {
      for (const [x, y] of [[2, 6], [9, 3], [7, 10]]) { R(g, x + 2, y + 3, 2, 3, '#e9dfc8'); R(g, x, y, 6, 3, '#d0527a'); R(g, x + 1, y - 1, 4, 1, '#d0527a'); R(g, x + 1, y, 1, 1, '#fff'); R(g, x + 4, y + 1, 1, 1, '#fff'); }
    }, true);
    tile('squirreltree', 48, 64, (g, r) => {
      R(g, 19, 34, 10, 30, '#6b4627'); R(g, 19, 34, 2, 30, '#4f331b'); R(g, 15, 60, 18, 4, '#6b4627');
      blob(g, 24, 21, 23, 20, (x, y, k) => leaf(x, y, k, 24, 21));
      for (const [x, y] of [[9, 30], [36, 27], [26, 37]]) { R(g, x, y, 3, 2, '#b5651d'); R(g, x + 3, y - 2, 2, 3, '#d98a3d'); R(g, x, y, 1, 1, '#1d1420'); }
    }, true);
  }

  const KITS = ['#ff7ab8', '#7fe0b0', '#ffd166', '#7fc0ee', '#e8862e', '#b79cf0'];
  const RACE_LOOK = {
    human: { size: 'm', skin: '#e8b48a', hair: '#6b4423' },
    munchkin: { size: 's', skin: '#e8b48a', hair: '#c2452f' },
    highelf: { size: 'm', skin: '#f6dcc0', hair: '#f0e6a0', ears: true },
    fey: { size: 'm', skin: '#f1d2b0', hair: '#7fe0b0', ears: true, wings: true },
    drau: { size: 'm', skin: '#8e86b5', hair: '#f3f0ff', ears: true },
    dwarf: { size: 'd', skin: '#d9a273', hair: '#8d5c30', beard: '#8d5c30' },
  };
  const lookFor = (raceId, kit, shades) => ({ ...RACE_LOOK[raceId], top: KITS[kit % KITS.length], legs: '#3b3550', shades });

  /** One frame of a person, feet on the bottom edge of a 16 by 24 cell. */
  function drawChar(g, ox, oy, sp, dir, f) {
    const dm = { s: { body: 4, leg: 3, wide: 0 }, d: { body: 5, leg: 3, wide: 1 }, m: { body: 6, leg: 5, wide: 0 }, l: { body: 9, leg: 6, wide: 1 } }[sp.size || 'm'];
    const headH = 8, dark = '#2a1c24';
    const y0 = oy + 24 - (headH + dm.body + dm.leg) - (f ? 1 : 0);
    const hx = ox + 4, bw = 8 + dm.wide * 2, bx = ox + 4 - dm.wide, by = y0 + headH, ly = by + dm.body;
    const side = dir === 1 || dir === 2;
    if (sp.wings && dir !== 0) { R(g, bx - 2, by - 1, 2, 5, '#c9f3ff'); R(g, bx + bw, by - 1, 2, 5, '#c9f3ff'); }
    // legs
    const l1 = dm.leg + (f === 1 ? 0 : f ? 1 : 0), l2 = dm.leg + (f === 2 ? 0 : f ? 1 : 0);
    if (sp.robe) { R(g, bx, ly, bw, dm.leg + (f ? 1 : 0) - 1, sp.top); R(g, ox + 5, ly + dm.leg + (f ? 1 : 0) - 1, 2, 1, dark); R(g, ox + 9, ly + dm.leg + (f ? 1 : 0) - 1, 2, 1, dark); }
    else {
      R(g, ox + 5, ly, 2, l1, sp.legs); R(g, ox + 9, ly, 2, l2, sp.legs);
      R(g, ox + 5, ly + l1 - 1, 2, 1, dark); R(g, ox + 9, ly + l2 - 1, 2, 1, dark);
    }
    // body and arms
    R(g, bx, by, bw, dm.body, sp.top);
    R(g, bx, by + dm.body - 1, bw, 1, 'rgba(0,0,0,.18)');
    if (!side) { R(g, bx - 1, by + 1, 1, dm.body - 2, sp.top); R(g, bx + bw, by + 1, 1, dm.body - 2, sp.top); R(g, bx - 1, by + dm.body - 1, 1, 1, sp.skin); R(g, bx + bw, by + dm.body - 1, 1, 1, sp.skin); }
    else { const ax = dir === 1 ? bx + 3 + (f === 1 ? 1 : 0) : bx + bw - 5 - (f === 1 ? 1 : 0); R(g, ax, by + 1, 2, dm.body - 2, 'rgba(0,0,0,.15)'); R(g, ax, by + dm.body - 1, 2, 1, sp.skin); }
    if (sp.apron && dir !== 3) R(g, ox + 5, by + 1, 6, dm.body - 1, '#f2ead8');
    if (sp.wings && dir === 0) { R(g, bx - 3, by - 1, 2, 5, '#c9f3ff'); R(g, bx + bw + 1, by - 1, 2, 5, '#c9f3ff'); }
    // head
    R(g, hx, y0, 8, headH, sp.skin);
    if (sp.ears && !side) { R(g, hx - 1, y0 + 3, 1, 2, sp.skin); R(g, hx + 8, y0 + 3, 1, 2, sp.skin); }
    if (dir === 0) {
      R(g, hx, y0, 8, 3, sp.hair); R(g, hx, y0 + 3, 1, 2, sp.hair); R(g, hx + 7, y0 + 3, 1, 2, sp.hair);
      R(g, hx + 2, y0 + 4, 1, 2, dark); R(g, hx + 5, y0 + 4, 1, 2, dark);
      if (sp.shades) R(g, hx + 1, y0 + 4, 6, 2, '#15101c');
      if (sp.beard) R(g, hx + 1, y0 + 6, 6, 3, sp.beard);
    } else if (dir === 3) {
      R(g, hx, y0, 8, 6, sp.hair);
    } else {
      const back = dir === 1 ? hx : hx + 5, eye = dir === 1 ? hx + 6 : hx + 1;
      R(g, hx, y0, 8, 3, sp.hair); R(g, back, y0 + 3, 3, 3, sp.hair);
      R(g, eye, y0 + 4, 1, 2, dark);
      if (sp.ears) R(g, dir === 1 ? hx + 3 : hx + 4, y0 + 4, 1, 2, sp.skin);
      if (sp.shades) R(g, dir === 1 ? hx + 4 : hx, y0 + 4, 4, 2, '#15101c');
      if (sp.beard) R(g, dir === 1 ? hx + 3 : hx, y0 + 6, 5, 3, sp.beard);
    }
    if (sp.hat === 'straw') { R(g, hx - 2, y0 + 1, 12, 1, '#b8983f'); R(g, hx + 1, y0 - 2, 6, 3, '#d9b95c'); }
    if (sp.hat === 'cap') { R(g, hx, y0 - 1, 8, 3, sp.hatCol || '#c2452f'); if (dir !== 3) R(g, dir === 2 ? hx - 2 : hx + (dir === 1 ? 7 : 4), y0 + 1, 3, 1, sp.hatCol || '#c2452f'); }
  }
  const sheets = new Map();
  function sheetFor(sp) {
    const key = JSON.stringify(sp);
    if (sheets.has(key)) return sheets.get(key);
    const c = cvs(18 * 3, 26 * 4), g = c.getContext('2d', { willReadFrequently: true });
    for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) drawChar(g, f * 18 + 1, dir * 26 + 1, sp, dir, f);
    outline(c);
    sheets.set(key, c);
    return c;
  }
  function blitChar(g, sp, dir, f, px, py, scale = 1) {
    g.drawImage(sheetFor(sp), f * 18, dir * 26, 18, 26, Math.round(px - 1 * scale), Math.round(py - 9 * scale), 18 * scale, 26 * scale);
  }

  // ================================================================== maps
  const maps = {};
  function buildMaps() {
    for (const [id, m] of Object.entries(W.maps)) {
      const w = Math.max(...m.rows.map((r) => r.length));
      for (const r of m.rows) if (r.length !== w) console.warn(`map ${id}: ragged row`);
      const cells = m.rows.map((r) => [...r.padEnd(w, ' ')].map((ch) => {
        if (!W.legend[ch]) { console.warn(`map ${id}: unknown tile "${ch}"`); return W.legend[' ']; }
        return W.legend[ch];
      }));
      maps[id] = { ...m, id, w, h: m.rows.length, cells, npcs: W.npcs.filter((n) => n.map === id).map((n) => ({ def: n, x: n.x, y: n.y, dir: n.dir || 0 })) };
    }
  }
  let cur = null;
  const cell = (m, x, y) => (y >= 0 && y < m.h && x >= 0 && x < m.w ? m.cells[y][x] : null);
  const gone = (c) => c.unless && S && S.flags[c.unless];
  const solid = (c) => !c || (c.solid && !gone(c));
  const npcAt = (m, x, y) => m.npcs.find((n) => n.x === x && n.y === y);

  // ================================================================ stage
  const stage = $('#stage'), cv = $('#cv'), ctx = cv.getContext('2d');
  let VW = 320, VH = 200, SC = 3;
  function fit() {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    SC = Math.max(2, Math.round(r.width / 320));
    VW = Math.ceil(r.width / SC); VH = Math.ceil(r.height / SC);
    cv.width = VW; cv.height = VH; cv.style.width = VW * SC + 'px'; cv.style.height = VH * SC + 'px';
    ctx.imageSmoothingEnabled = false;
  }

  let mode = 'title';      // title | world | battle
  let busy = false;        // a script is running
  const P = { x: 0, y: 0, px: 0, py: 0, dir: 0, moving: false, tx: 0, ty: 0, step: 0 };
  const cam = { x: 0, y: 0 };
  const held = { 0: false, 1: false, 2: false, 3: false };
  let lastBump = 0;

  function placePlayer(mapId, x, y, dir) {
    cur = maps[mapId];
    Object.assign(P, { x, y, px: x * TS, py: y * TS, dir, moving: false });
    S.map = mapId; S.x = x; S.y = y; S.dir = dir;
    $('#place').textContent = cur.name;
    $('#place-sub').textContent = cur.sub || '';
    announce();
  }

  function updateWorld(dt) {
    if (busy) return;
    if (!P.moving) {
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
        const wp = cur.warps && cur.warps[`${P.x},${P.y}`];
        if (wp) warp(wp); else announce();
      }
    }
  }
  function tryStep(dir) {
    P.dir = dir;
    const nx = P.x + DIRS[dir][0], ny = P.y + DIRS[dir][1], c = cell(cur, nx, ny);
    if (solid(c) || npcAt(cur, nx, ny)) {
      if (c && c.bump && !gone(c) && performance.now() - lastBump > 1800) { lastBump = performance.now(); toast((cur.bumps || {})[c.bump] || 'Not this way.'); }
      return;
    }
    P.moving = true; P.tx = nx; P.ty = ny;
    if (Math.floor(P.step) % 2 === 0) beep(140, 0.02, 'triangle', 0.015);
  }
  async function warp(wp) {
    busy = true;
    const veil = $('#veil');
    veil.classList.add('on');
    await wait(220);
    placePlayer(wp.to, wp.x, wp.y, wp.dir);
    if (wp.travel) { $('#veil-text').textContent = wp.travel; await wait(1100); $('#veil-text').textContent = ''; }
    veil.classList.remove('on');
    await wait(160);
    save();
    busy = false;
  }

  function interact() {
    const fx = P.x + DIRS[P.dir][0], fy = P.y + DIRS[P.dir][1];
    let n = npcAt(cur, fx, fy);
    const c = cell(cur, fx, fy);
    if (!n && c && c.counter) n = npcAt(cur, fx + DIRS[P.dir][0], fy + DIRS[P.dir][1]);
    if (n) { n.dir = 3 - P.dir; return script(n.def.talk, n.def); }
    if (c && c.use && !gone(c)) {
      if (c.use === 'sign') { const t = (cur.signs || {})[`${fx},${fy}`]; if (t) script([{ who: '', say: t }]); return; }
      if (W.uses[c.use]) script(W.uses[c.use]);
    }
  }

  // ---------------------------------------------------------------- draw
  function drawWorld(t) {
    const m = cur;
    const fx = mode === 'title' ? 17.5 * TS : P.px + 8, fy = mode === 'title' ? 10 * TS : P.py + 4;
    cam.x = m.w * TS <= VW ? (m.w * TS - VW) / 2 : Math.max(0, Math.min(m.w * TS - VW, fx - VW / 2));
    cam.y = m.h * TS <= VH ? (m.h * TS - VH) / 2 : Math.max(0, Math.min(m.h * TS - VH, fy - VH / 2));
    const cx = Math.round(cam.x), cy = Math.round(cam.y);
    R(ctx, 0, 0, VW, VH, '#120d16');
    const x0 = Math.max(0, Math.floor(cx / TS) - 1), x1 = Math.min(m.w - 1, Math.floor((cx + VW) / TS) + 1);
    const y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(m.h - 1, Math.floor((cy + VH) / TS) + 4);
    const wf = Math.floor(t / 420) % 3, things = [], over = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = m.cells[y][x], dx = x * TS - cx, dy = y * TS - cy;
      if (c.g === 'water') {
        ctx.drawImage(art['water' + ((wf + x + y) % 3)], dx, dy);
        const k = hash(`${x},${y},${Math.floor(t / 300)}`);
        if (k % 7 === 0) R(ctx, dx + (k >> 4) % 14, dy + (k >> 9) % 14, 2, 1, '#ffffff');
      } else ctx.drawImage(art[c.g], dx, dy);
      if (c.o && !gone(c)) { const a = art[c.o]; things.push({ y: y * TS + 15, draw: () => ctx.drawImage(a, x * TS - cx - (a.width === 32 ? 0 : (a.width - 16) / 2), y * TS - cy + 16 - a.height) }); }
      if (c.over) over.push([dx, dy, c.over]);
    }
    for (const n of m.npcs) things.push({ y: n.y * TS + 14, draw: () => blitChar(ctx, n.def.look, n.dir, 0, n.x * TS - cx, n.y * TS - cy) });
    for (const p of peers.values()) if (p.m === m.id) {
      p.px += (p.x * TS - p.px) * 0.2; p.py += (p.y * TS - p.py) * 0.2;
      things.push({ y: p.py + 13, draw: () => { ctx.globalAlpha = 0.92; blitChar(ctx, lookFor(p.r, p.k, false), p.d, 0, p.px - cx, p.py - cy); ctx.globalAlpha = 1; } });
    }
    if (mode !== 'title') {
      const f = P.moving ? 1 + (Math.floor(P.step) % 2) : 0;
      things.push({ y: P.py + 14, draw: () => blitChar(ctx, lookFor(S.race, S.kit, has('sunglasses')), P.dir, f, P.px - cx, P.py - cy) });
    }
    things.sort((a, b) => a.y - b.y);
    for (const th of things) th.draw();
    for (const [dx, dy, name] of over) ctx.drawImage(art[name], dx, dy);
    if (m.id === 'square') { // a freight car floats in from the Shire
      const span = m.w * TS + 120, x = ((t / 38) % span) - 60, bob = Math.round(Math.sin(t / 500) * 1.5);
      ctx.drawImage(art.car, Math.round(x - cx), TS - 13 - cy + bob);
    }
    if (m.fog === 'redline') { // sweet fog off the Red Line
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const k = (x - 24) + (y - 14); if (k < 4) continue;
        ctx.globalAlpha = Math.min(0.34, (k - 3) * 0.035) * (0.8 + 0.2 * Math.sin(t / 900 + x));
        R(ctx, x * TS - cx, y * TS - cy, TS, TS, '#ff9ccb');
      }
      ctx.globalAlpha = 1;
    }
    if (m.mist) { // Hamlet's shiny mist
      ctx.globalAlpha = 0.16; R(ctx, 0, 0, VW, VH, '#dff4ff'); ctx.globalAlpha = 1;
      for (let i = 0; i < 46; i++) {
        const k = hash(`mist${i},${Math.floor(t / 520 + i * 0.37)}`);
        R(ctx, k % VW, (k >> 10) % VH, 1, 1, '#ffffff');
        if (k % 5 === 0) R(ctx, (k % VW) - 1, (k >> 10) % VH, 3, 1, 'rgba(255,255,255,.6)');
      }
    }
    if (m.outdoor && moon.night) { ctx.globalAlpha = 0.3; R(ctx, 0, 0, VW, VH, '#141a4a'); ctx.globalAlpha = 1; }
    placeTags(cx, cy);
  }

  // =================================================================== ui
  const dlg = $('#dlg'), dlgWho = $('#dlg-who'), dlgText = $('#dlg-text'), dlgMore = $('#dlg-more'), dlgOpts = $('#dlg-opts');
  const panel = $('#panel');
  let advance = null, closer = null, focusBox = null;

  function toast(text) {
    const tEl = $('#toast');
    tEl.textContent = text; tEl.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { tEl.hidden = true; }, 3400);
  }
  function refreshHud() {
    if (!S) return;
    const hidden = S.giggle && mode === 'battle';
    const hp = $('#hp');
    hp.textContent = hidden ? 'Feeling fine' : HEALTH[S.health];
    hp.dataset.lvl = hidden ? 0 : S.health;
    $('#hud').classList.toggle('fight', mode === 'battle');
    $('#tok').textContent = `${S.tokens} token${S.tokens === 1 ? '' : 's'}`;
    $('#purse').textContent = coin(S.copper);
  }

  function say(who, text, sense) {
    return new Promise((res) => {
      dlg.hidden = false; dlgOpts.replaceChildren(); focusBox = null;
      dlgWho.textContent = (who || '') + (who && sense ? `  ·  you sense: ${sense}` : ''); dlgWho.hidden = !who;
      dlgMore.hidden = true;
      let i = 0;
      const finish = () => { clearInterval(tick); i = text.length; dlgText.textContent = text; dlgMore.hidden = false; };
      const tick = setInterval(() => { i += 2; dlgText.textContent = text.slice(0, i); if (i >= text.length) finish(); }, reduced ? 1 : 22);
      advance = () => { if (i < text.length) return finish(); advance = null; beep(520, 0.03); res(); };
    });
  }
  function choose(options) {
    return new Promise((res) => {
      dlg.hidden = false; dlgMore.hidden = true; advance = null;
      dlgOpts.replaceChildren(...options.map((o) => h('button', { class: 'opt', type: 'button', text: o.label, onclick: () => { dlgOpts.replaceChildren(); focusBox = null; beep(660, 0.03); res(o); } })));
      focusBox = dlgOpts; dlgOpts.firstChild.focus({ preventScroll: true });
    });
  }

  /** Show a modal panel. Resolves when something calls the `done` it is given. */
  function openPanel(cls, build) {
    return new Promise((res) => {
      const prevCloser = closer;
      const done = (v) => { panel.hidden = true; panel.replaceChildren(); closer = prevCloser; focusBox = null; res(v); };
      panel.className = 'panel ' + cls; panel.hidden = false; panel.scrollTop = 0;
      closer = null;
      build(panel, done, (fn) => { closer = fn; });
      focusBox = panel;
      const first = panel.querySelector('button, input');
      if (first) first.focus({ preventScroll: true });
    });
  }
  const refocus = () => { const b = panel.querySelector('button:not([disabled])'); if (b) b.focus({ preventScroll: true }); };

  function dieEl(label, n) {
    const face = h('div', { class: 'die', 'data-d': n }, h('span', { class: 'die-n', text: '?' }), h('span', { class: 'die-d', text: 'd' + n }));
    const note = h('div', { class: 'die-note' });
    return { el: h('div', { class: 'dbox' }, h('div', { class: 'die-label', text: label }), face, note), face, note, n };
  }
  async function spin(box, r) {
    const num = box.face.firstChild;
    box.face.classList.remove('boom'); box.note.textContent = '';
    if (!reduced) for (let i = 0; i < 9; i++) { num.textContent = d(box.n); beep(300 + i * 30, 0.015, 'square', 0.012); await wait(42); }
    num.textContent = r.total;
    if (r.parts.length > 1) { box.face.classList.add('boom'); beep(880, 0.12, 'sawtooth', 0.03); }
    const bits = [];
    if (r.parts.length > 1) bits.push(`Exploded: ${rollText(r)}`);
    if (r.mode > 0) bits.push(`Advantage: kept ${r.total}, dropped ${r.other.total}`);
    if (r.mode < 0) bits.push(`Disadvantage: kept ${r.total}, dropped ${r.other.total}`);
    box.note.textContent = bits.join('. ');
  }

  /** A check against a DC. Returns { pass, total, dc }. */
  function check(spec) {
    const die = S.dice[spec.stat];
    const tier = spec.faction ? S.align[spec.faction] : 2;
    const dc = spec.faction ? adjustDC(spec.dc, tier) : spec.dc;
    const flags = [];
    if (spec.faction && tier === 0) flags.push(-1);
    if (spec.faction && tier === 4) flags.push(1);
    if (S.health >= 3 && PROACTIVE[spec.stat]) flags.push(-1);
    const md = netMode(flags);
    const auto = spec.planned && dc <= die / 2;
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
      if (md) add(md > 0 ? 'Rolled with advantage.' : 'Rolled with disadvantage.');
      el.append(h('h2', { text: spec.label }), h('p', { class: 'kicker', text: `${STAT[spec.stat]} check, DC ${dc}. ${spec.planned ? 'A Planned Action.' : 'A Snap Decision.'}` }), lines, box.el, out, acts);
      const finish = (pass, total) => {
        if (!pass) { S.tokens += 1; out.append(h('p', { class: 'gain', text: 'You take a Determination Token.' })); }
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
        let total = r.total;
        const settle = () => {
          const diff = total - dc;
          out.replaceChildren(h('p', { class: diff >= 0 ? 'win' : 'lose', text: diff >= 0
            ? `${total} against DC ${dc}. ${diff >= 10 ? 'Unbelievable.' : diff >= 5 ? 'Effortless.' : 'Success.'}`
            : `${total} against DC ${dc}. Short by ${-diff}.` }));
          if (diff >= 0) return finish(true, total);
          if (spec.planned && S.tokens > 0) {
            acts.replaceChildren(
              h('button', { type: 'button', text: `Spend a token for +1 (you have ${S.tokens})`, onclick: () => { S.tokens -= 1; total += 1; refreshHud(); beep(700, 0.04); settle(); refocus(); } }),
              h('button', { type: 'button', class: 'quiet', text: 'Take the failure', onclick: () => finish(false, total) }));
            refocus();
          } else finish(false, total);
        };
        settle();
      } }));
    });
  }

  // ---------------------------------------------------------------- script
  const api = {
    coin,
    pay(c) { if (S.copper < c) return false; S.copper -= c; refreshHud(); return true; },
    earn(c) { S.copper += c; refreshHud(); beep(900, 0.08); },
    give(id) { S.items[id] = (S.items[id] || 0) + 1; },
    buy(id, price) {
      if (!api.pay(price)) return [{ who: '', say: 'You are short.' }];
      api.give(id);
      return [{ who: '', say: `You pocket the ${W.items[id].name}.` }];
    },
    rest() { if (S.health <= 2) S.health = 0; refreshHud(); },
    heal(n) { S.health = Math.max(0, S.health - n); refreshHud(); },
    setQuest(id, stage) { S.quests[id] = stage; if (stage === 1) toast(`New job: ${W.quests[id].name}.`); },
    shift(f, delta, why) {
      const before = S.align[f];
      S.align[f] = Math.max(0, Math.min(4, before + delta));
      if (S.align[f] !== before) toast(`${why} ${W.factions[f].name}: ${TIERS[before]} to ${TIERS[S.align[f]]}.`);
    },
    carriedOut() { S.health = 2; placePlayer('barley', 7, 7, 3); refreshHud(); },
  };

  async function script(steps, npc) {
    if (busy) return;
    busy = true;
    try { await run(steps, npc); } finally {
      dlg.hidden = true; advance = null; focusBox = null; busy = false;
      refreshHud(); save(); announce();
    }
  }
  async function run(steps, npc) {
    for (const st of steps || []) {
      if (typeof st === 'function') { const more = await st(S, api); if (Array.isArray(more)) await run(more, npc); continue; }
      if (st.if) { await run(st.if(S) ? st.then : st.else, npc); continue; }
      if (st.do) { const more = await st.do(S, api); if (Array.isArray(more)) await run(more, npc); continue; }
      if (st.say !== undefined) {
        const who = st.who !== undefined ? st.who : npc ? npc.name : '';
        const sense = npc && npc.faction && st.who === undefined && can('ancient') ? TIERS[S.align[npc.faction]] : '';
        await say(who, typeof st.say === 'function' ? st.say(S) : st.say, sense);
        continue;
      }
      if (st.menu) {
        for (;;) {
          const pick = await choose(st.menu.filter((o) => !o.if || o.if(S)));
          await run(pick.then, npc);
          if (pick.leave) break;
          dlgText.textContent = '…';
        }
        continue;
      }
      if (st.check) { dlg.hidden = true; const r = await check(st.check); await run(r.pass ? st.pass : st.fail, npc); continue; }
      if (st.battle) { dlg.hidden = true; const r = await battle(st.battle); await run(r === 'win' ? st.win : st.lose, npc); continue; }
      if (st.sum) { dlg.hidden = true; const r = await wearDown(st.sum); await run(r === 'win' ? st.win : st.lose, npc); continue; }
      if (st.shop) { dlg.hidden = true; await shop(st.shop); continue; }
      if (st.open === 'board') { dlg.hidden = true; await board(); continue; }
      if (st.open && st.open.startsWith('codex')) { dlg.hidden = true; await menu('codex'); continue; }
    }
  }

  // ---------------------------------------------------------------- battle
  let bat = null;
  function defenceDie() {
    if (can('grace')) return S.dice.pro >= S.dice.ins ? ['pro', S.dice.pro] : ['ins', S.dice.ins];
    return ['con', S.dice.con];
  }
  function hurtPlayer(clicks) { S.health = Math.min(4, S.health + clicks); refreshHud(); }

  /** The enemy rolls at you. Shared by the fight and by Roll Till You Sum. */
  async function enemySwing(E, boxes, log, guarded) {
    const [st, die] = defenceDie();
    boxes.a.el.firstChild.textContent = `${E.short}: Prowess`; boxes.b.el.firstChild.textContent = `Your ${STAT[st]}`;
    setDie(boxes.a, E.dice.pro); setDie(boxes.b, die);
    const a = roll(E.dice.pro), b = roll(die, guarded ? 1 : 0);
    await Promise.all([spin(boxes.a, a), spin(boxes.b, b)]);
    const clicks = clicksFor(a.total - b.total);
    if (clicks) { hurtPlayer(clicks); beep(110, 0.15, 'sawtooth', 0.04); }
    log(clicks ? `${E.short} gets into you: ${a.total} against ${b.total}. ${band(clicks)}` : `${E.short} rolls ${a.total} against your ${b.total}. Nothing gets through.`);
  }
  function setDie(box, n) { box.n = n; box.face.dataset.d = n; box.face.lastChild.textContent = 'd' + n; box.face.firstChild.textContent = '?'; box.face.classList.remove('boom'); box.note.textContent = ''; }
  function hurtEnemy(E, def, clicks, log) {
    E.clicks += clicks;
    if (!E.dropped && def.drop && E.clicks >= def.drop.at && E.clicks < def.dead) { E.dropped = true; E.dice = { ...def.drop.dice }; log(def.drop.text); }
  }

  async function battle(id) {
    const def = W.enemies[id];
    const E = { short: def.short, dice: { ...def.dice }, clicks: 0, dropped: false, zone: def.zone };
    const proDie = S.giggle && can('sweetblood') ? stepUp(S.dice.pro) : S.dice.pro;
    bat = { def, E, pz: def.start, lit: false, guard: false, t0: performance.now() };
    mode = 'battle'; refreshHud(); announce();
    const result = await openPanel('battle', async (el, done) => {
      const zones = h('div', { class: 'zones' }, def.zones.map((z, i) => h('div', { class: 'zone', 'data-z': i, text: z })));
      const foe = h('div', { class: 'foe' });
      const logEl = h('div', { class: 'log', 'aria-live': 'polite' });
      const boxes = { a: dieEl('', 4), b: dieEl('', 4) };
      const tray = h('div', { class: 'tray' }, boxes.a.el, h('div', { class: 'vs', text: 'against' }), boxes.b.el);
      const acts = h('div', { class: 'acts' });
      el.append(zones, foe, tray, logEl, acts);
      const log = (t) => { logEl.prepend(h('p', { text: t })); while (logEl.children.length > 3) logEl.lastChild.remove(); };
      const draw = () => {
        foe.textContent = `${def.short}: ${HEALTH[Math.min(5, E.clicks)]}${E.dropped ? ', half its bodies gone' : ''}`;
        for (const z of zones.children) z.classList.toggle('here', Number(z.dataset.z) === bat.pz);
        refreshHud();
      };
      const engulfed = () => def.kind === 'swarm' && bat.pz === E.zone && !bat.lit;
      const pick = (opts) => new Promise((res) => {
        acts.replaceChildren(...opts.map((o) => h('button', { type: 'button', class: o.quiet ? 'quiet' : '', title: o.hint || null, onclick: () => { acts.replaceChildren(); res(o.id); } },
          o.label, o.hint ? h('small', { text: o.hint }) : null)));
        refocus();
      });

      // initiative: Prowess, exploding, once per fight; ties to the bigger die
      const mine = explode(proDie), theirs = explode(E.dice.pro);
      const first = mine.total !== theirs.total ? mine.total > theirs.total : proDie >= E.dice.pro;
      log(`Initiative. You roll ${mine.total}, ${def.short.toLowerCase()} rolls ${theirs.total}. ${first ? 'You go first.' : 'It goes first.'}`);
      draw();

      const playerTurn = async () => {
        let moved = false, handled = false;
        bat.guard = false;
        for (;;) {
          const here = bat.pz === E.zone;
          const opts = [];
          if (here) opts.push({ id: 'hit', label: 'Attack', hint: `Prowess d${proDie} against Constitution d${E.dice.con}${engulfed() ? ', engulfed' : ''}` });
          opts.push({ id: 'guard', label: 'Defend', hint: 'Advantage on your next resistance roll this round' });
          if (!moved) opts.push({ id: 'move', label: here ? 'Fall back' : 'Close in', hint: here ? 'Leave its zone. It may get a swing.' : `Move to ${def.zones[E.zone]}` });
          if (!handled && has('lantern') && !bat.lit) opts.push({ id: 'light', label: 'Light the lantern', hint: 'Object interaction. Light is a way out of a swarm.' });
          const act = await pick(opts);
          if (act === 'light') { handled = true; bat.lit = true; log('You light the lantern. The toadstools lean away from it.'); beep(600, 0.1); continue; }
          if (act === 'move') {
            moved = true;
            if (S.health >= 2) { // reduced mobility: Constitution to cross a zone
              const dc = S.health >= 3 ? 8 : 5, r = roll(S.dice.con, 0, dc);
              if (r.total < dc) { log(`You try to move and your body says no: Constitution ${r.total} against DC ${dc}.`); S.tokens += 1; draw(); continue; }
            }
            if (here) { // leaving a zone in melee
              const a = roll(proDie, engulfed() ? -1 : 0), b = roll(E.dice.pro);
              if (a.total < b.total) { log(`You break away badly: ${a.total} against ${b.total}. It gets a swing.`); await enemySwing(E, boxes, log, false); if (S.health >= 4) return; }
              else log(`You disengage cleanly: ${a.total} against ${b.total}.`);
              bat.pz = E.zone === 0 ? 1 : E.zone - 1;
            } else bat.pz = E.zone;
            draw(); continue;
          }
          if (act === 'guard') { bat.guard = true; log('You set yourself.'); return; }
          if (act === 'hit') {
            const flags = [];
            if (engulfed()) flags.push(-1);
            if (S.health >= 3) flags.push(-1);
            if (!has('stick')) flags.push(-1);
            boxes.a.el.firstChild.textContent = 'Your Prowess'; boxes.b.el.firstChild.textContent = `${E.short}: Constitution`;
            setDie(boxes.a, proDie); setDie(boxes.b, E.dice.con);
            const a = roll(proDie, netMode(flags)), b = roll(E.dice.con);
            await Promise.all([spin(boxes.a, a), spin(boxes.b, b)]);
            const margin = a.total - b.total, clicks = clicksFor(margin);
            if (margin < 0) { S.tokens += 1; log(`${a.total} against ${b.total}. You miss, and take a Determination Token.`); }
            else if (!clicks) log(`${a.total} against ${b.total}. A tie: you win the roll and do no harm.`);
            else { log(`${a.total} against ${b.total}, a margin of ${margin}. ${band(clicks)} ${clicks} click${clicks > 1 ? 's' : ''}.`); beep(240, 0.08, 'square', 0.04); hurtEnemy(E, def, clicks, log); }
            return;
          }
        }
      };
      const enemyTurn = async () => {
        if (bat.pz !== E.zone) { log('The toadstools sway, and wait.'); await wait(500); return; }
        await wait(950);
        await enemySwing(E, boxes, log, bat.guard);
        bat.guard = false;
      };

      let out = null;
      while (!out) {
        for (const who of first ? ['you', 'it'] : ['it', 'you']) {
          if (who === 'you') await playerTurn(); else await enemyTurn();
          draw();
          if (E.clicks >= def.dead) { out = 'win'; break; }
          if (S.health >= 4) { out = 'lose'; break; }
        }
      }
      log(out === 'win' ? `${def.name} is finished.` : 'You go down.');
      beep(out === 'win' ? 990 : 90, 0.25, 'triangle', 0.05);
      acts.replaceChildren(h('button', { type: 'button', text: 'Continue', onclick: () => done(out) }));
      refocus();
    });
    S.giggle = false; bat = null; mode = 'world'; refreshHud(); announce();
    return result;
  }

  /** Roll Till You Sum: wear something down, round by round, while it rolls at you. */
  async function wearDown(spec) {
    const def = W.enemies[spec.enemy];
    const E = { short: def.short, dice: { ...def.dice }, clicks: 0, dropped: false, zone: def.zone };
    const die = S.dice[spec.stat];
    bat = { def, E, pz: def.zone, lit: false, guard: false };
    mode = 'battle'; refreshHud(); announce();
    const result = await openPanel('battle sum', async (el, done) => {
      let total = 0, round = 0;
      const bar = h('div', { class: 'bar' }, h('i'));
      const count = h('p', { class: 'kicker' });
      const logEl = h('div', { class: 'log', 'aria-live': 'polite' });
      const boxes = { a: dieEl('', 4), b: dieEl('', 4) };
      const tray = h('div', { class: 'tray' }, boxes.a.el, h('div', { class: 'vs', text: 'then' }), boxes.b.el);
      const acts = h('div', { class: 'acts' });
      el.append(h('h2', { text: spec.label }), count, bar, tray, logEl, acts);
      const log = (t) => { logEl.prepend(h('p', { text: t })); while (logEl.children.length > 3) logEl.lastChild.remove(); };
      const draw = () => { count.textContent = `Roll Till You Sum. ${STAT[spec.stat]} d${die}, ${total} of ${spec.target}. Every explosion counts.`; bar.firstChild.style.width = Math.min(100, (total / spec.target) * 100) + '%'; E.clicks = Math.min(def.dead, (total / spec.target) * def.dead); refreshHud(); };
      draw();
      let out = null;
      while (!out) {
        log(spec.lines[Math.min(round, spec.lines.length - 1)]);
        await new Promise((res) => { acts.replaceChildren(h('button', { type: 'button', text: `Roll d${die}`, onclick: res })); refocus(); });
        acts.replaceChildren();
        boxes.a.el.firstChild.textContent = `Your ${STAT[spec.stat]}`; setDie(boxes.a, die); setDie(boxes.b, 4); boxes.b.el.firstChild.textContent = '';
        const r = roll(die, S.health >= 3 && PROACTIVE[spec.stat] ? -1 : 0);
        await spin(boxes.a, r);
        total += r.total; round += 1; draw();
        if (total >= spec.target) { out = 'win'; break; }
        await wait(350);
        await enemySwing(E, boxes, log, false);
        if (S.health >= 4) out = 'lose';
      }
      log(out === 'win' ? 'That does it.' : 'You go down, still talking.');
      beep(out === 'win' ? 990 : 90, 0.25, 'triangle', 0.05);
      acts.replaceChildren(h('button', { type: 'button', text: 'Continue', onclick: () => done(out) }));
      refocus();
    });
    bat = null; mode = 'world'; refreshHud(); announce();
    return result;
  }

  function drawBattle(t) {
    const def = bat.def, E = bat.E, n = def.zones.length, zw = VW / n;
    R(ctx, 0, 0, VW, VH, '#241828');
    for (let x = 0; x < VW; x += 16) { ctx.drawImage(art.wallface, x, 14); for (let y = 30; y < VH; y += 16) ctx.drawImage(x / 16 > (VW / 16) * 0.5 ? art.floor_broken : art.floor, x, y); }
    for (let i = 1; i < n; i++) for (let y = 30; y < VH; y += 6) R(ctx, Math.round(zw * i), y, 1, 3, 'rgba(255,255,255,.25)');
    const ground = Math.max(56, Math.round((VH - (panel.hidden ? 0 : panel.getBoundingClientRect().height / SC)) * 0.84));
    const ez = zw * E.zone + zw / 2;
    ctx.drawImage(art.bigmush, Math.round(ez - 24 + zw * 0.22), ground - 58);
    const bodies = Math.max(0, Math.round(14 * (1 - E.clicks / def.dead)));
    for (let i = 0; i < bodies; i++) {
      const k = hash('b' + i), bx = ez - zw * 0.36 + (k % Math.round(zw * 0.6)), by = ground - 8 + ((k >> 8) % 22);
      ctx.drawImage(art.toadstools, Math.round(bx), Math.round(by + Math.sin(t / 260 + i) * 1.2));
    }
    const px = zw * bat.pz + zw / 2 - (bat.pz === E.zone ? zw * 0.3 : 0);
    if (bat.lit) { ctx.globalAlpha = 0.22; blob(ctx, px, ground, 34, 22, () => '#ffe9a6'); ctx.globalAlpha = 1; }
    blitChar(ctx, lookFor(S.race, S.kit, has('sunglasses')), 1, Math.floor(t / 400) % 2 ? 0 : 1, px - 16, ground - 26, 2);
  }

  // ------------------------------------------------------------ the Board
  function board() {
    return openPanel('boardp', (el, done, onClose) => {
      onClose(() => done());
      el.append(h('h2', { text: 'The Questing Board' }), h('p', { class: 'kicker', text: 'Anyone can pin a flyer. Take one and the job is yours.' }));
      const wall = h('div', { class: 'flyers' });
      for (const f of W.flyers) {
        const stage = f.quest ? S.quests[f.quest] || 0 : 0;
        const card = h('article', { class: 'flyer' + (f.id === 'pin' ? ' blank' : '') },
          h('h3', { text: f.title }), h('p', { class: 'body', text: f.body }), h('p', { class: 'from', text: f.from }),
          h('p', { class: 'tag', text: f.tag }), h('p', { class: 'note', text: f.note }));
        if (f.quest) card.append(stage === 0
          ? h('button', { type: 'button', text: 'Take this flyer', onclick: () => { api.setQuest(f.quest, 1); beep(760, 0.06); save(); done(); } })
          : h('p', { class: 'stamp', text: stage >= 4 ? 'DONE' : 'YOURS' }));
        wall.append(card);
      }
      el.append(wall, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'quiet', text: 'Step away', onclick: () => done() })));
    });
  }

  // ---------------------------------------------------------------- shop
  async function shop(id) {
    const sh = W.shops[id];
    let off = false, tried = false;
    for (;;) {
      const act = await openPanel('shop', (el, done, onClose) => {
        onClose(() => done());
        const draw = () => {
          const word = !tried ? '' : off ? ' The lantern is half price.' : ' The price is the price.';
          el.replaceChildren(h('h2', { text: sh.name }), h('p', { class: 'kicker', text: `You have ${coin(S.copper)}.${word}` }));
          for (const it of sh.stock) {
            const item = W.items[it], price = off && it === 'lantern' ? item.price / 2 : item.price;
            el.append(h('div', { class: 'row' }, h('div', {}, h('strong', { text: item.name }), h('p', { text: item.text })),
              has(it) ? h('span', { class: 'own', text: 'Owned' })
                : h('button', { type: 'button', disabled: S.copper < price, text: coin(price), onclick: () => { if (api.pay(price)) { api.give(it); beep(820, 0.05); save(); draw(); refocus(); } } })));
          }
          el.append(h('div', { class: 'acts' },
            tried ? null : h('button', { type: 'button', text: 'Haggle', onclick: () => done('haggle') }),
            h('button', { type: 'button', class: 'quiet', text: 'Leave', onclick: () => done() })));
        };
        draw();
      });
      if (act !== 'haggle') return;
      tried = true;
      const r = await check({ stat: 'cha', dc: sh.haggleDC, faction: sh.faction, label: 'Haggle over the lantern', planned: true });
      off = r.pass;
    }
  }

  // ---------------------------------------------------------------- menu
  function menu(startTab) {
    let tab = startTab || 'sheet';
    return openPanel('menu', (el, done, onClose) => {
      onClose(() => done());
      const tabs = [['sheet', 'Sheet'], ['bag', 'Bag'], ['jobs', 'Jobs'], ['codex', 'Codex'], ['notes', 'Notes']];
      const body = h('div', { class: 'tabbody' });
      const bar = h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([id, label]) => h('button', { type: 'button', role: 'tab', 'data-tab': id, text: label, onclick: () => { tab = id; draw(); } })));
      el.append(bar, body, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'quiet', text: 'Close', onclick: () => done() })));
      const draw = () => {
        for (const b of bar.children) b.setAttribute('aria-selected', b.dataset.tab === tab);
        body.replaceChildren(...({ sheet, bag, jobs, codex, notes }[tab])());
        body.scrollTop = 0;
      };
      const sheet = () => [
        h('h2', { text: S.name }), h('p', { class: 'kicker', text: `${race().name}. ${race().blurb}` }),
        h('div', { class: 'stats' }, STATS.map((s) => h('div', { class: 'stat' }, h('span', { text: STAT[s] }), h('b', { text: 'd' + S.dice[s] })))),
        h('p', { text: `Health: ${HEALTH[S.health]}. Determination Tokens: ${S.tokens}. Purse: ${coin(S.copper)}.` }),
        h('h3', { text: 'Abilities' }),
        ...(race().abilities.length ? race().abilities.map((a) => h('p', {}, h('strong', { text: W.abilities[a].name + '. ' }), W.abilities[a].text, W.abilities[a].wired ? '' : ' (Not wired into this slice yet.)')) : [h('p', { text: 'None. Humans and Dwarves get by on their dice.' })]),
        h('h3', { text: 'Alignment' }),
        ...Object.entries(W.factions).map(([id, f]) => h('p', {}, h('strong', { text: `${f.name}: ${TIERS[S.align[id]]}. ` }), f.text)),
        h('h3', { text: 'Tonight' }), h('p', { text: `${moon.text}. ${moon.gives}` }),
      ];
      const bag = () => {
        const ids = Object.keys(S.items).filter(has);
        return [h('h2', { text: 'Bag' }), ...ids.map((id) => {
          const it = W.items[id];
          const row = h('div', { class: 'row' }, h('div', {}, h('strong', { text: `${it.name}${S.items[id] > 1 ? ' ×' + S.items[id] : ''}` }), h('p', { text: it.text })));
          if (id === 'giggle') row.append(h('button', { type: 'button', text: 'Drink', onclick: () => {
            S.items.giggle -= 1;
            if (can('sweetblood')) { S.giggle = true; toast('Your Prowess steps up a die for the next fight, and you will feel fine whatever happens to you.'); }
            else toast('A sugary drink. It barely registers.');
            save(); draw(); refocus();
          } }));
          return row;
        }), ids.length ? null : h('p', { text: 'Empty.' })];
      };
      const jobs = () => {
        const mine = Object.entries(S.quests).filter(([, st]) => st > 0);
        return [h('h2', { text: 'Jobs' }), ...mine.map(([id, st]) => h('div', { class: 'row' }, h('div', {}, h('strong', { text: W.quests[id].name }), h('p', { text: W.quests[id].stages[st] })))),
          mine.length ? null : h('p', { text: 'Nothing yet. Jobs are pinned to the Board in the square.' })];
      };
      const link = (e) => h('a', { href: W.vaultUrl + encodeURI(e.path).replace(/#/g, '%23'), target: '_blank', rel: 'noopener', text: 'Vault page' });
      const list = (title, arr) => [h('h3', { text: title }), ...arr.map((e) => h('p', { class: 'entry' }, e.text, ' ', link(e)))];
      const codex = () => [
        h('h2', { text: 'Codex' }),
        h('p', { class: 'kicker', text: `Each line is the vault's own description of its page, current to ${W.asOf.label}.` }),
        CODEX.party ? h('p', { text: CODEX.party }) : null,
        ...list('The story so far, at the table', CODEX.sessions), ...list('Places', CODEX.places), ...list('People', CODEX.people),
      ];
      const notes = () => [
        h('h2', { text: 'Notes for the table' }),
        h('p', { class: 'kicker', text: 'What this slice took from the vault, what it made up, and what the rules left it to decide.' }),
        h('h3', { text: 'From the vault' }), h('ul', {}, W.notes.canon.map((t) => h('li', { text: t }))),
        h('h3', { text: 'Made up for the game' }), h('ul', {}, W.notes.made.map((t) => h('li', { text: t }))),
        h('h3', { text: 'Rulings the game had to make' }), h('ul', {}, W.notes.open.map((t) => h('li', { text: t }))),
        h('div', { class: 'acts' }, h('button', { type: 'button', class: 'quiet danger', text: 'Start over with a new adventurer', onclick: () => { try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ } S = null; done('restart'); } })),
      ];
      draw();
    }).then((v) => { if (v === 'restart') title(); });
  }

  // --------------------------------------------------------------- title
  function title() {
    mode = 'title'; cur = maps.square; $('#hud').hidden = true;
    const saved = load();
    openPanel('title', (el, done) => {
      const pickRace = (name) => {
        let chosen = 'human';
        const info = h('div', { class: 'raceinfo' });
        const grid = h('div', { class: 'races' }, Object.entries(W.races).map(([id, r]) => h('button', { type: 'button', 'data-r': id, text: r.name, onclick: () => { chosen = id; draw(); } })));
        const draw = () => {
          for (const b of grid.children) b.setAttribute('aria-pressed', b.dataset.r === chosen);
          const r = W.races[chosen];
          info.replaceChildren(h('p', { text: r.blurb }),
            h('div', { class: 'stats' }, STATS.map((s) => h('div', { class: 'stat' }, h('span', { text: STAT[s] }), h('b', { text: 'd' + r.dice[s] })))),
            h('p', { class: 'small', text: r.abilities.length ? r.abilities.map((a) => W.abilities[a].name).join(', ') : 'No racial abilities.' }));
        };
        const nameIn = h('input', { id: 'hero-name', type: 'text', maxlength: 16, autocomplete: 'off', value: name, 'aria-label': 'Your name' });
        el.replaceChildren(h('h2', { text: 'Who reads the Board?' }),
          h('label', { for: 'hero-name', text: 'Name' }), nameIn,
          h('p', { class: 'kicker', text: 'Six stats, six dice, one of each. Your race sets the pattern.' }), grid, info,
          h('div', { class: 'acts' }, h('button', { type: 'button', text: 'Walk into the square', onclick: () => {
            S = newState((nameIn.value || 'Stranger').trim().slice(0, 16) || 'Stranger', chosen);
            done();
          } })));
        draw();
      };
      el.append(h('p', { class: 'eyebrow', text: 'A playable slice of' }), h('h1', { class: 'logo', text: 'Questing Time!' }),
        h('p', { class: 'kicker', text: 'A city that runs on magic, money and candy. Somebody has to clean up after the party.' }),
        h('div', { class: 'acts' },
          saved ? h('button', { type: 'button', text: `Continue as ${saved.name}`, onclick: () => { S = saved; done(); } }) : null,
          h('button', { type: 'button', class: saved ? 'quiet' : '', text: 'New adventurer', onclick: () => pickRace('') })),
        h('p', { class: 'small', text: `Current to ${W.asOf.label}. Arrows or WASD to walk, Z or Enter to act, X or Esc for your sheet.` }));
    }).then(begin);
  }
  function begin() {
    mode = 'world'; $('#hud').hidden = false;
    placePlayer(S.map, S.x, S.y, S.dir);
    refreshHud(); save();
    if (!S.flags.started) {
      S.flags.started = true;
      script([
        { who: '', say: 'New Squishnesta. It smells faintly of bubblegum.' },
        { who: '', say: 'Jobs are pinned to the Questing Board, in the middle of the square.' },
      ]);
    }
  }

  // ================================================================= moon
  // Mechanics: the Moon Dice. d12 for the sign, d4 for the phase, once a night.
  const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const GIVES = ['Vigour, appetite, nerve.', 'One band of Health back.', 'Two answers to one question, both true.', 'Memory.', 'Presence.', 'Precision.', 'Balance.', 'A secret.', 'Direction.', 'Endurance.', 'Detachment.', 'Dissolution.'];
  const PHASES = ['New', 'Waxing', 'Full', 'Waning'];
  const moon = (() => {
    const now = new Date(), hr = now.getHours();
    const nightOf = new Date(now.getTime() - (hr < 6 ? 864e5 : 0));
    const r = rngFrom(hash(`moon-${nightOf.getFullYear()}-${nightOf.getMonth()}-${nightOf.getDate()}`));
    const sign = Math.floor(r() * 12), phase = Math.floor(r() * 4);
    return { sign, phase, night: hr >= 19 || hr < 6, text: `${PHASES[phase]} moon in ${SIGNS[sign]}`, gives: `The moon gives: ${GIVES[sign]}` };
  })();
  function drawMoonChip() {
    const c = $('#moon-ico'), g = c.getContext('2d');
    g.clearRect(0, 0, 12, 12);
    blob(g, 5.5, 5.5, 5, 5, (x) => {
      if (moon.phase === 0) return '#4a4266';
      if (moon.phase === 2) return '#fdf6d8';
      return (moon.phase === 1 ? x > 5 : x < 6) ? '#fdf6d8' : '#4a4266';
    });
    $('#moon-text').textContent = moon.text;
  }

  // ================================================================ sound
  let ac = null, muted = false;
  function beep(freq, dur = 0.05, type = 'square', vol = 0.03) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = vol;
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (e) { /* no audio */ }
  }

  // ============================================================= presence
  // Whoever has this page open right now. Positions only; nothing persists.
  const peers = new Map();
  let room = null, lastSent = '';
  function announce() {
    if (!room || !S || mode === 'title') return;
    const p = { m: S.map, x: P.x, y: P.y, d: P.dir, n: S.name, r: S.race, k: S.kit, b: mode === 'battle' ? 1 : 0 };
    const key = JSON.stringify(p);
    if (key === lastSent) return;
    lastSent = key;
    room.presence(p).catch(() => {});
  }
  function hearPeers(list) {
    const seen = new Set();
    for (const pr of list) {
      if (pr.sameTab || pr.kind !== 'viewer') continue;
      const q = pr.presence || {};
      if (typeof q.m !== 'string' || !W.maps[q.m] || !W.races[q.r] || !Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
      seen.add(pr.peer);
      const old = peers.get(pr.peer);
      const next = { m: q.m, x: q.x | 0, y: q.y | 0, d: [0, 1, 2, 3].includes(q.d) ? q.d : 0, n: String(q.n || 'Stranger').slice(0, 16), r: q.r, k: (q.k | 0) % 6, b: q.b ? 1 : 0 };
      if (old && old.m === next.m) { next.px = old.px; next.py = old.py; } else { next.px = next.x * TS; next.py = next.y * TS; }
      peers.set(pr.peer, next);
    }
    for (const k of [...peers.keys()]) if (!seen.has(k)) peers.delete(k);
    const n = peers.size;
    const chip = $('#here');
    chip.hidden = false;
    chip.textContent = n ? `${n} other${n === 1 ? '' : 's'} in the world` : 'Nobody else is here';
  }
  const tagBox = $('#tags');
  function placeTags(cx, cy) {
    const want = [];
    if (mode === 'world') for (const [id, p] of peers) if (p.m === cur.id) want.push([id, p]);
    while (tagBox.children.length > want.length) tagBox.lastChild.remove();
    while (tagBox.children.length < want.length) tagBox.append(h('span', { class: 'tag' }));
    want.forEach(([, p], i) => {
      const el = tagBox.children[i], label = p.b ? `${p.n} (in a fight)` : p.n;
      if (el.textContent !== label) el.textContent = label;
      el.style.transform = `translate(${Math.round((p.px - cx + 8) * SC)}px, ${Math.round((p.py - cy - 12) * SC)}px) translate(-50%, -100%)`;
    });
  }
  async function connect() {
    try {
      if (!window.claude || !window.claude.use) return;
      room = await window.claude.use('room');
      if (!room) return;
      room.onPeers((ch) => hearPeers(ch.peers), () => { room = null; peers.clear(); $('#here').hidden = true; });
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
  function pressA() {
    const a = document.activeElement;
    if (focusBox && a && focusBox.contains(a) && a.tagName === 'BUTTON') return a.click();
    if (advance) return advance();
    if (mode === 'world' && !busy) interact();
  }
  function pressB() {
    if (closer) return closer();
    if (mode === 'world' && !busy && panel.hidden) { busy = true; menu().finally(() => { busy = false; save(); }); }
  }
  window.addEventListener('keydown', (e) => {
    const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    if (typing) { if (e.key === 'Escape') e.target.blur(); if (e.key === 'Enter') { e.preventDefault(); moveFocus(1); } return; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k in KEYDIR) {
      e.preventDefault();
      if (focusBox) { if (!e.repeat) moveFocus(KEYDIR[k] === 0 || KEYDIR[k] === 1 ? 1 : -1); return; }
      held[KEYDIR[k]] = true; return;
    }
    if (k === 'z') { e.preventDefault(); if (!e.repeat) pressA(); return; }
    if (k === 'Enter' || k === ' ') {
      const a = document.activeElement;
      if (a && (a.tagName === 'BUTTON' || a.tagName === 'A')) return; // the browser clicks it
      e.preventDefault(); if (!e.repeat) pressA(); return;
    }
    if (k === 'x' || k === 'Escape') { e.preventDefault(); if (!e.repeat) pressB(); }
  });
  window.addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYDIR) held[KEYDIR[k]] = false; });
  window.addEventListener('blur', () => { for (const k of [0, 1, 2, 3]) held[k] = false; });
  for (const b of document.querySelectorAll('[data-dir]')) {
    const dir = Number(b.dataset.dir);
    const down = (e) => { e.preventDefault(); if (focusBox) moveFocus(dir === 0 || dir === 1 ? 1 : -1); else held[dir] = true; };
    const up = () => { held[dir] = false; };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  $('#btn-a').addEventListener('click', (e) => { e.currentTarget.blur(); pressA(); });
  $('#btn-b').addEventListener('click', (e) => { e.currentTarget.blur(); pressB(); });
  $('#btn-menu').addEventListener('click', (e) => { e.currentTarget.blur(); pressB(); });
  dlg.addEventListener('click', (e) => { if (advance && !e.target.closest('button')) advance(); });
  $('#mute').addEventListener('click', (e) => { e.currentTarget.blur(); muted = !muted; e.currentTarget.textContent = muted ? 'Sound off' : 'Sound on'; e.currentTarget.setAttribute('aria-pressed', !muted); });

  // ================================================================= boot
  let last = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (mode === 'world') updateWorld(dt);
    if (mode === 'battle' && bat) drawBattle(t); else if (cur) drawWorld(t);
    requestAnimationFrame(frame);
  }
  function start(hot) {
    buildArt(); buildMaps(); fit(); drawMoonChip();
    new ResizeObserver(fit).observe(stage);
    const carried = hot && hot.save ? load(hot.save) : null;
    if (carried) { S = carried; cur = maps[S.map]; begin(); } else title();
    requestAnimationFrame(frame);
    connect();
  }
  // A small hook for tests and for poking at the world from the console.
  window.__qt = {
    state: () => S, mode: () => mode, busy: () => busy, rules: { roll, explode, adjustDC, clicksFor },
    pos: () => ({ map: cur && cur.id, x: P.x, y: P.y, dir: P.dir, moving: P.moving }),
    go: (mapId, x, y, dir = 0) => { placePlayer(mapId, x, y, dir); save(); },
  };
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(() => ({ save: S })); } catch (e) { /* older viewer */ }
  let booted = false;
  const boot = (data) => { if (booted) return; booted = true; start(data || {}); };
  if (hot && hot.ready) { try { hot.ready(boot); } catch (e) { /* fall through */ } setTimeout(boot, 1500); }
  else boot(hot && hot.data);
})();
