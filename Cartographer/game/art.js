/*
 * The art. Every picture in the game is drawn here, in code: tiles, standing
 * things, people, weather, and the backdrop of a fight. There are no image
 * files. It decides how things look and nothing about how they behave.
 *
 * engine.js uses exactly what is returned at the bottom. world.js names tiles
 * and props by the keys of `art`, and people by the fields drawChar reads.
 * A cell is 16 by 16; a standing thing may be any size, and stands on the
 * bottom middle of its cell (32 wide ones start at the cell's left edge).
 */
window.QT_ART = (() => {
  'use strict';
  const TS = 16;
  function hash(str) { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rngFrom(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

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
  // ---------------------------------------------------------- the palette
  // Warm light, cool shadows. Every ramp runs dark to light, and its darkest
  // steps lean to blue or plum, never to black.
  const PAL = {
    grass: ['#4b8f4a', '#68ad4c', '#7cbf52', '#93cf5f', '#b7e27a'],
    leaf: ['#1f5a55', '#2c7650', '#46994a', '#74bb4b', '#a8d95e', '#d6f086'],
    path: ['#9a6a58', '#c6935f', '#dfb377', '#ecc88d', '#f8dfab'],
    trunk: ['#5b3844', '#7d4f40', '#a26e48', '#c5935c'],
    thatch: ['#7c5046', '#a87647', '#cd9d4e', '#e6c063', '#f6dc8c'],
    timber: ['#54333f', '#7a4a3b', '#a06a45', '#c08c58'],
    plaster: ['#ab8f9c', '#d6b998', '#f0dbb2', '#fdf0d0'],
    stone: ['#6b6480', '#8f88a0', '#b5aec0', '#d8d2da'],
  };
  const SHADOW = 'rgba(40,38,92,.30)';
  const still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const css = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return css(A.map((v, i) => v + (B[i] - v) * k)); };
  /** Four tones of any one colour, shadow to light, for clothes and hair. */
  const tones = (c) => [mix(c, '#3a2560', 0.46), mix(c, '#4a3070', 0.22), c, mix(c, '#fff4c8', 0.36)];

  /** An edge round a sprite in a deep tone of whatever it touches, lighter where the light falls. */
  function selout(c) {
    const g = c.getContext('2d'), w = c.width, hh = c.height, a = g.getImageData(0, 0, w, hh).data, edge = [];
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < hh && a[(y * w + x) * 4 + 3] > 40 ? (y * w + x) * 4 : -1);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      if (at(x, y) >= 0) continue;
      const below = at(x, y + 1), right = at(x + 1, y), left = at(x - 1, y), up = at(x, y - 1);
      const k = below >= 0 ? below : right >= 0 ? right : left >= 0 ? left : up;
      if (k < 0) continue;
      const lit = up < 0 && left < 0 ? 0.46 : 0.34;
      edge.push([x, y, css([a[k] * lit + 20, a[k + 1] * (lit - 0.02) + 10, a[k + 2] * lit + 30])]);
    }
    for (const [x, y, col] of edge) R(g, x, y, 1, 1, col);
    return c;
  }
  /** A pool of shade on the ground, painted behind what is already there. */
  function pool(c, cx, cy, rx, ry) {
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'destination-over';
    blob(g, cx, cy, rx, ry, () => SHADOW);
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  function sprite(name, w, hh, fn, shade) {
    const c = cvs(w, hh), g = c.getContext('2d', { willReadFrequently: true });
    fn(g, rngFrom(hash(name)));
    selout(c);
    if (shade) pool(c, ...shade);
    if (name) art[name] = c;
    return c;
  }
  /** Leaves in plump clumps [x, y, r], lowest first. Each clump is lit on its own, so the crown reads as many. */
  function foliage(g, r, clumps, pal = PAL.leaf) {
    let top = 1e9, bot = -1e9;
    for (const [, y, q] of clumps) { top = Math.min(top, y - q); bot = Math.max(bot, y + q); }
    for (const [cx, cy, q] of clumps) {
      const a0 = r() * 6.28, bumps = 5 + ((r() * 3) | 0);
      for (let y = Math.floor(cy - q - 1); y <= cy + q + 1; y++) for (let x = Math.floor(cx - q - 1); x <= cx + q + 1; x++) {
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy * 1.08);
        if (d > q * (0.93 + 0.1 * Math.cos(Math.atan2(dy, dx) * bumps + a0))) continue;
        const face = (-dx * 0.62 - dy) / q, high = 1 - (y - top) / (bot - top);
        let v = 1.55 + face * 1.5 + high * 1.25 + (r() - 0.5) * 0.75;
        if (d > q - 1.3 && face < 0.1) v -= 1.1;
        R(g, x, y, 1, 1, pal[Math.max(0, Math.min(pal.length - 1, Math.round(v)))]);
      }
      // a few leaf tips catch the sun
      for (let i = 0; i < q * 0.7; i++) {
        const x = Math.round(cx - q * 0.75 + r() * q), y = Math.round(cy - q * 0.75 + r() * q * 0.9);
        if (Math.hypot(x - cx, y - cy) < q - 1.5) { R(g, x, y, 2, 1, pal[Math.min(pal.length - 1, 4)]); R(g, x + 1, y + 1, 1, 1, pal[2]); }
      }
    }
  }
  /** The upper part of a sprite leaning one pixel, for wind. */
  function leaning(c, from) {
    const o = cvs(c.width, c.height), g = o.getContext('2d');
    g.drawImage(c, 0, from, c.width, c.height - from, 0, from, c.width, c.height - from);
    g.drawImage(c, 0, 0, c.width, from, 1, 0, c.width, from);
    return o;
  }

  // ------------------------------------------------------------- the ground
  // Ground is painted a cell at a time, the first time a cell with those
  // neighbours turns up, then kept. Texture runs across cells: it repeats
  // every 8 cells (128 pixels), so no seam shows.
  const SPAN = 128;
  const noise1 = (seed, step, lo, hi) => { // a smooth ragged line, SPAN long, that joins up
    const r = rngFrom(hash(seed)), n = SPAN / step, pts = Array.from({ length: n }, () => lo + r() * (hi - lo));
    return Array.from({ length: SPAN }, (_, i) => { const k = i / step, a = Math.floor(k), f = k - a, u = f * f * (3 - 2 * f); return pts[a % n] * (1 - u) + pts[(a + 1) % n] * u; });
  };
  const noise2 = (seed, step) => { // soft patches, 0 to 1
    const r = rngFrom(hash(seed)), n = SPAN / step, pts = Array.from({ length: n * n }, r);
    return (x, y) => {
      const X = (x & (SPAN - 1)) / step, Y = (y & (SPAN - 1)) / step, a = Math.floor(X), b = Math.floor(Y);
      const u = (X - a) ** 2 * (3 - 2 * (X - a)), v = (Y - b) ** 2 * (3 - 2 * (Y - b)), p = (i, j) => pts[(j % n) * n + (i % n)];
      return (p(a, b) * (1 - u) + p(a + 1, b) * u) * (1 - v) + (p(a, b + 1) * (1 - u) + p(a + 1, b + 1) * u) * v;
    };
  };
  const patch = noise2('patch', 32), grain = noise2('grain', 8), fine = noise2('fine', 4);
  const wob = [0, 1, 2, 3].map((i) => noise1('edge' + i, 8, 1.4, 4.4)), blade = noise1('blade', 2, -0.9, 0.9);

  const TURF = { grass: 1, grass2: 1, darkturf: 1 };
  // neighbours as bits: N 1, E 2, S 4, W 8, NE 16, SE 32, SW 64, NW 128
  const AROUND8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  function maskOf(near, set) { let m = 0; for (let i = 0; i < 8; i++) { const c = near(AROUND8[i][0], AROUND8[i][1]); if (c && set[c.g]) m |= 1 << i; } return m; }
  /** How far a pixel of a cell is past the ragged edge of the neighbours in `m`: 0 or less is under them. Corners come out round. */
  function depth(m, px, py, wx, wy, round = 7) {
    const X = (wx + px) & (SPAN - 1), Y = (wy + py) & (SPAN - 1), far = 99;
    const n = m & 1 ? py - wob[0][X] - blade[X] : far, s = m & 4 ? 15 - py - wob[1][X] - blade[X] : far;
    const w = m & 8 ? px - wob[2][Y] : far, e = m & 2 ? 15 - px - wob[3][Y] : far;
    const join = (a, b) => (a < round && b < round ? round - Math.hypot(round - a, round - b) : Math.min(a, b));
    let d = Math.min(join(n, w), join(n, e), join(s, w), join(s, e));
    if (m & 128 && !(m & 9)) d = Math.min(d, Math.hypot(px + 1, py + 1) - 4);
    if (m & 16 && !(m & 3)) d = Math.min(d, Math.hypot(16 - px, py + 1) - 4);
    if (m & 32 && !(m & 6)) d = Math.min(d, Math.hypot(16 - px, 16 - py) - 4);
    if (m & 64 && !(m & 12)) d = Math.min(d, Math.hypot(px + 1, 16 - py) - 4);
    return d;
  }

  /** One pixel of turf, before tufts. */
  function turfAt(X, Y) {
    const v = patch(X, Y) * 0.7 + grain(X, Y) * 0.3;
    return PAL.grass[v > 0.6 ? 3 : 2];
  }
  const TUFTS = [ // small, so a tuft never leaves its cell
    ['.3.3', '.32.', '121.'], ['3..3.', '32.32', '.121.'], ['.4.', '32.', '21.'], ['3.', '21'],
  ];
  function tuft(g, x, y, rows) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') R(g, x + i, y + j, 1, 1, PAL.grass[+ch]); })); }
  const FLOWERS = [['#fff7ea', '#ffce54'], ['#ff9cc2', '#fff0c0'], ['#ffd95e', '#f0923c'], ['#b9a4f4', '#fff0c0'], ['#ff8a72', '#ffe08a']];
  function flower(g, x, y, [petal, eye]) {
    R(g, x + 1, y + 3, 1, 1, PAL.grass[0]); R(g, x, y + 3, 1, 1, PAL.grass[1]);
    R(g, x, y, 3, 3, petal); R(g, x, y + 2, 1, 1, mix(petal, '#6a4a90', 0.3)); R(g, x + 2, y + 2, 1, 1, mix(petal, '#6a4a90', 0.3));
    R(g, x + 1, y + 1, 1, 1, eye);
  }
  function paintTurf(g, wx, wy, flowers) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) R(g, x, y, 1, 1, turfAt(wx + x, wy + y));
    const r = rngFrom(hash(`turf${wx},${wy}`)), n = flowers ? 2 : (r() * 3.4) | 0;
    for (let i = 0; i < n; i++) tuft(g, 1 + ((r() * 10) | 0), 1 + ((r() * 11) | 0), TUFTS[(r() * TUFTS.length) | 0]);
    if (flowers) {
      const a = FLOWERS[(r() * FLOWERS.length) | 0], b = FLOWERS[(r() * FLOWERS.length) | 0];
      for (const [x, y, f] of [[2, 2, a], [9, 1, b], [5, 8, a], [11, 10, a], [1, 11, b]]) flower(g, x + ((r() * 2) | 0), y + ((r() * 2) | 0), f);
    } else if (r() < 0.05) flower(g, 3 + ((r() * 8) | 0), 3 + ((r() * 8) | 0), FLOWERS[0]);
  }
  /** Turf creeping in over the edge of whatever is in the cell, with the shade it throws. */
  function creep(g, m, wx, wy, dark, soft) {
    if (!m) return;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = depth(m, x, y, wx, wy);
      if (d <= 0) {
        // the lip: dark where the turf ends facing us, bright where blades stand up from below
        const down = depth(m, x, y + 1, wx, wy) > 0, up = depth(m, x, y - 1, wx, wy) > 0;
        const side = depth(m, x + 1, y, wx, wy) > 0 || depth(m, x - 1, y, wx, wy) > 0;
        R(g, x, y, 1, 1, down ? PAL.grass[0] : up ? PAL.grass[4] : side ? PAL.grass[1] : turfAt(wx + x, wy + y));
      } else if (depth(m, x, y - 1, wx, wy) <= 0 || depth(m, x - 1, y, wx, wy) <= 0) R(g, x, y, 1, 1, dark);
      else if (d < 2.6 && soft) R(g, x, y, 1, 1, soft);
    }
  }
  function paintPath(g, wx, wy, m) {
    const p = PAL.path;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const v = patch(wx + x + 40, wy + y) * 0.35 + grain(wx + x, wy + y) * 0.4 + fine(wx + x, wy + y) * 0.25;
      R(g, x, y, 1, 1, v > 0.6 ? p[3] : v < 0.33 ? mix(p[2], p[1], 0.35) : p[2]);
    }
    const r = rngFrom(hash(`path${wx},${wy}`));
    for (let i = (r() * 3) | 0; i > 0; i--) { // pebbles
      const x = 2 + ((r() * 11) | 0), y = 2 + ((r() * 11) | 0);
      R(g, x, y, 2, 1, p[4]); R(g, x, y + 1, 2, 1, p[1]);
    }
    if (r() < 0.4) R(g, 3 + ((r() * 9) | 0), 3 + ((r() * 9) | 0), 3, 1, p[1]);
    creep(g, m, wx, wy, p[0], p[1]);
  }

  /** Ground kinds that change with their neighbours. Anything not here is one plain tile. */
  const GROUND = {
    grass: { id: 1, paint: (g, wx, wy) => paintTurf(g, wx, wy, false) },
    grass2: { id: 2, paint: (g, wx, wy) => paintTurf(g, wx, wy, true) },
    road: { id: 3, joins: TURF, paint: paintPath },
  };
  const kept = new Map();
  function groundTile(kind, x, y, near) {
    const G = GROUND[kind], m = G.joins && near ? maskOf(near, G.joins) : 0;
    const key = ((G.id * 256 + m) * 8 + (y & 7)) * 8 + (x & 7);
    let c = kept.get(key);
    if (!c) { c = cvs(16, 16); G.paint(c.getContext('2d'), (x & 7) * 16, (y & 7) * 16, m); kept.set(key, c); }
    return c;
  }

  // --------------------------------------------------------------- houses
  // world.js lays a house as rows of roof over two rows of wall. Here the
  // whole house is painted once for its size, a cell wider all round so the
  // eaves and the shade can fall outside it, and each cell shows its part.
  const ROOFS = { roof_thatch: 1 };
  const WALLS = { wall: 1, wall_window: 1, wall_boarded: 1, door: 1 };
  const MAX = 14;
  /** The house that the cell at (i, j) from here belongs to, or null. */
  function houseAt(near, i, j) {
    const at = (a, b) => { const c = near(a, b); return c ? c.g : ''; };
    let g = at(i, j), up = 0;
    if (WALLS[g]) { while (WALLS[at(i, j - up)] && up < 4) up++; g = at(i, j - up); }
    if (!ROOFS[g]) return null;
    const y = j - up;
    let l = 0, r = 0, u = 0, d = 0, wh = 0;
    while (l < MAX && at(i - l - 1, y) === g) l++;
    while (r < MAX && at(i + r + 1, y) === g) r++;
    while (u < MAX && at(i, y - u - 1) === g) u++;
    while (d < MAX && at(i, y + d + 1) === g) d++;
    while (wh < 4 && WALLS[at(i, y + d + 1 + wh)]) wh++;
    return { kind: g, x: i - l, y: y - u, w: l + r + 1, rh: u + d + 1, wh };
  }
  const houses = new Map();
  function houseArt(h) {
    const key = `${h.kind}/${h.w}/${h.rh}/${h.wh}`;
    let c = houses.get(key);
    if (!c) { c = cvs((h.w + 2) * 16, (h.rh + h.wh + 2) * 16); paintHouse(c, h); houses.set(key, c); }
    return c;
  }
  function paintHouse(c, h) {
    const g = c.getContext('2d', { willReadFrequently: true }), r = rngFrom(hash(`house${h.w},${h.rh}`));
    const W = h.w * 16, x0 = 16, y0 = 16, wy = y0 + h.rh * 16, base = wy + h.wh * 16, T = PAL.timber, P = PAL.plaster, S = PAL.stone, H = PAL.thatch;
    // walls: plaster between timbers, on a footing of stones
    R(g, x0, wy - 8, W, base - wy + 8, P[2]);
    for (let y = wy; y < base; y++) for (let x = x0; x < x0 + W; x++) { const v = fine(x, y + 60) * 0.5 + grain(x, y) * 0.5; if (v > 0.63) R(g, x, y, 1, 1, P[3]); else if (v < 0.3) R(g, x, y, 1, 1, mix(P[2], P[1], 0.5)); }
    const beam = (x, y, w, hh) => { R(g, x, y, w, hh, T[2]); if (w > hh) { R(g, x, y, w, 1, T[3]); R(g, x, y + hh - 1, w, 1, T[1]); R(g, x, y + hh, w, 1, P[1]); } else { R(g, x, y, 1, hh, T[3]); R(g, x + w - 1, y, 1, hh, T[1]); R(g, x + w, y, 1, hh, P[1]); } };
    beam(x0, wy + 13, W, 3);
    for (const x of [x0, x0 + W - 3]) beam(x, wy, 3, base - wy);
    for (let k = 2; k < h.w - 1; k += 2) beam(x0 + k * 16 - 1, wy, 2, 13);
    for (let x = x0; x < x0 + W; x += 6) { const w = Math.min(5, x0 + W - x); R(g, x, base - 4, Math.min(6, x0 + W - x), 4, S[0]); R(g, x, base - 4, w, 3, S[r() < 0.5 ? 1 : 2]); R(g, x, base - 4, w, 1, S[2]); }
    // roof: thatch in combed courses, rounded at the shoulders, thick at the eaves
    const over = 5, eave = wy + 6, top = y0 - 3, L = x0 - over, RR = x0 + W + over - 1;
    const inset = (y) => (y < top + 9 ? Math.round(9 - Math.sqrt(Math.max(0, 81 - (top + 9 - y) ** 2))) : 0);
    const sag = (x) => Math.round(blade[(x * 3) & 127] * 0.8);
    for (let x = L; x <= RR; x++) for (let y = top; y <= eave + sag(x); y++) {
      const q = inset(y); if (x < L + q || x > RR - q) continue;
      const lap = (y - top + 60 - Math.round(1.2 * Math.sin(x / 11) + rnd2(x, 7) * 2.6)) % 12, strand = rnd2(x >> (rnd2(x, 3) > 0.6 ? 1 : 0), Math.floor((y + x * 5) / 7));
      let v = 2.75 + (strand - 0.5) * 1.7 - ((x - L) / (RR - L)) * 0.7 - ((y - top) / (eave - top)) * 0.35 + (lap === 0 ? -1.1 : lap === 1 ? 0.7 : lap > 9 ? -0.35 : 0);
      if (y > eave - 3 + sag(x)) v = strand > 0.5 ? 1.2 : 0.5;
      if (x > RR - q - 2) v -= 0.9;
      if (x < L + q + 2 || y < top + 7) v += 0.35;
      R(g, x, y, 1, 1, H[Math.max(0, Math.min(4, Math.round(v)))]);
    }
    // the ridge: a rolled cap, pegged down
    for (let x = L + 5; x <= RR - 5; x++) {
      R(g, x, top, 1, 6, H[3]); R(g, x, top, 1, 1, H[4]); if (rnd2(x, 1) > 0.55) R(g, x, top + 1, 1, 3, H[4]); R(g, x, top + 5, 1, 1, H[1]); R(g, x, top + 6, 1, 1, H[1]);
      const k = (x - L) % 12; if (k < 5) { R(g, x, top + 1 + k, 1, 1, H[1]); R(g, x + 1, top + 5 - k, 1, 1, H[1]); }
    }
    // the chimney
    if (h.w > 4) {
      const cx = x0 + W - 28, cy = top - 7;
      R(g, cx, cy, 11, 19, S[1]);
      for (let j = 0; j < 5; j++) for (let i = j % 2 ? -2 : 0; i < 11; i += 5) { const a = Math.max(0, i), b = Math.min(11, i + 4); R(g, cx + a, cy + 3 + j * 3, b - a, 2, S[r() < 0.4 ? 1 : 2]); }
      R(g, cx + 9, cy, 2, 19, S[0]); R(g, cx - 1, cy, 13, 3, S[2]); R(g, cx - 1, cy, 13, 1, S[3]); R(g, cx + 2, cy, 7, 1, S[0]);
      R(g, cx - 1, cy + 19, 13, 1, H[0]);
    }
    selout(c);
    // the shade under the eaves, and what the house throws on the ground
    g.fillStyle = 'rgba(120,62,96,.32)';
    for (let x = x0; x < x0 + W; x++) g.fillRect(x, eave + 2 + sag(x), 1, 4);
    g.globalCompositeOperation = 'destination-over';
    R(g, x0 - 1, base, W + 6, 3, SHADOW); R(g, x0 + W, wy + 14, 6, base - wy - 14, SHADOW);
    g.globalCompositeOperation = 'source-over';
  }
  const rnd2 = (x, y) => (hash(`${x},${y}`) >>> 8 & 1023) / 1023;
  function houseCell(ctx, h, i, j, dx, dy) { ctx.drawImage(houseArt(h), (i - h.x + 1) * 16, (j - h.y + 1) * 16, 16, 16, dx, dy, 16, 16); }
  function tile(name, w, hh, fn, edged) {
    const c = cvs(w, hh), g = c.getContext('2d', { willReadFrequently: true });
    fn(g, rngFrom(hash(name)));
    art[name] = edged ? outline(c) : c;
  }

  const vary = {};   // name -> [variant][frame]
  const fits = {};   // what goes in a wall: see houseCell
  function fit(name, fn) { const c = cvs(16, 16); fn(c.getContext('2d')); fits[name] = c; }
  /** The picture of a standing thing at a cell: which of its kind it is, and how the wind has it. */
  function propAt(name, x, y, t) {
    const v = vary[name];
    if (!v) return art[name];
    const k = hash(`${x},${y}`), frames = v[k % v.length];
    if (still || frames.length < 2) return frames[0];
    return frames[Math.sin(t / 900 + x * 0.55 + y * 0.3) + 0.35 * Math.sin(t / 370 + (k & 7)) > 0.55 ? 1 : 0];
  }

  function buildArt() {
    const grass = (g) => paintTurf(g, 32, 32, false);
    tile('grass', 16, 16, grass);
    tile('grass2', 16, 16, (g) => paintTurf(g, 48, 32, true));
    tile('road', 16, 16, (g) => paintPath(g, 16, 16, 0));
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
    tile('roof_thatch', 16, 16, (g) => g.drawImage(houseArt({ kind: 'roof_thatch', w: 4, rh: 2, wh: 2 }), 32, 24, 16, 16, 0, 0, 16, 16));
    tile('roof_faded', 16, 16, roof('#8a6f84', '#6a5466', '#9c8296'));
    const wall = (g) => { R(g, 0, 0, 16, 16, '#ead9b5'); R(g, 0, 0, 16, 1, '#70482a'); R(g, 0, 15, 16, 1, '#8d7250'); R(g, 0, 0, 1, 16, '#c9b78f'); };
    tile('wall', 16, 16, wall);
    tile('wall_window', 16, 16, (g) => { wall(g); R(g, 3, 3, 10, 9, '#70482a'); R(g, 4, 4, 8, 7, '#7fc6e8'); R(g, 7, 4, 1, 7, '#70482a'); R(g, 4, 7, 8, 1, '#70482a'); R(g, 5, 5, 1, 1, '#ffffff'); });
    tile('wall_boarded', 16, 16, (g) => { R(g, 0, 0, 16, 16, '#b9a78a'); R(g, 0, 0, 16, 1, '#5a4030'); R(g, 3, 3, 10, 9, '#3a2c26'); R(g, 2, 4, 12, 2, '#8d6a45'); R(g, 2, 8, 12, 2, '#7d5c3a'); R(g, 0, 15, 16, 1, '#6a5466'); });
    tile('door', 16, 16, (g) => { wall(g); R(g, 3, 1, 10, 15, '#5a3a1e'); R(g, 4, 2, 8, 14, '#8a5527'); R(g, 7, 2, 1, 14, '#6e431e'); R(g, 10, 8, 1, 2, '#ffd166'); });
    tile('bridge', 16, 16, (g, r) => { stones(g, r, '#6f6880', ['#a9a2b8', '#9d96ad']); R(g, 0, 0, 16, 2, '#57506a'); R(g, 0, 14, 16, 2, '#57506a'); });
    tile('crops', 16, 16, (g, r) => { R(g, 0, 0, 16, 16, '#7a5a3a'); for (let y = 1; y < 16; y += 4) for (let x = 1; x < 16; x += 4) { R(g, x, y, 2, 2, '#4fa15d'); R(g, x + 1, y - 1, 1, 1, '#72c279'); } });
    tile('wheat', 16, 16, (g, r) => { R(g, 0, 0, 16, 16, '#c9a23a'); for (let x = 0; x < 16; x += 2) for (let y = (x % 4 ? 0 : 2); y < 16; y += 4) { R(g, x, y, 1, 3, '#e6c35a'); R(g, x, y + 3, 1, 1, '#a07a20'); } });

    // what sits in a wall. The wall behind is the house's own.
    fit('window', (g) => {
      const T = PAL.timber;
      R(g, 2, 1, 12, 10, T[1]); R(g, 2, 1, 12, 1, T[3]); R(g, 2, 1, 1, 10, T[2]);
      R(g, 4, 3, 8, 7, '#7ec4dc'); R(g, 4, 3, 8, 2, '#5b8fc0'); R(g, 5, 5, 2, 2, '#d9f6f4'); R(g, 9, 4, 2, 3, '#d9f6f4'); R(g, 7, 3, 1, 7, T[2]); R(g, 4, 6, 8, 1, T[2]);
      R(g, 1, 11, 14, 3, T[2]); R(g, 1, 11, 14, 1, T[3]); R(g, 1, 13, 14, 1, T[0]); // a box of flowers
      for (const [x, c] of [[1, '#ff7f8f'], [4, '#ffd95e'], [7, '#ff7f8f'], [10, '#fff7ea'], [13, '#ff7f8f']]) { R(g, x, 10, 2, 1, PAL.leaf[3]); R(g, x, 9, 2, 1, c); }
    });
    fit('door', (g) => {
      const T = PAL.timber, S = PAL.stone;
      blob(g, 7.5, 5.5, 6, 6.5, () => T[1]); R(g, 2, 5, 12, 9, T[1]); R(g, 2, 5, 1, 9, T[3]);
      blob(g, 7.5, 6, 4.4, 5, () => T[2]); R(g, 4, 6, 8, 8, T[2]);
      for (const x of [6, 9]) R(g, x, 2, 1, 12, T[1]); R(g, 4, 6, 1, 8, T[3]); R(g, 4, 5, 8, 1, T[0]); R(g, 4, 11, 8, 1, T[0]);
      R(g, 10, 8, 1, 2, '#ffe08a'); R(g, 1, 14, 14, 2, S[2]); R(g, 1, 14, 14, 1, S[3]);
    });

    // standing things
    const leaf = (x, y, k, cx, cy) => (k > 0.86 ? '#28603a' : (x - cx) + (y - cy) > 3 ? '#2f7a3d' : (x - cx) + (y - cy) < -6 ? '#62b064' : '#3f8f4a');
    // three trees, each upright and leaning; the plain name is the first of them
    const crowns = [
      [[8, 21, 6], [21, 21, 6], [14.5, 23, 6], [6.5, 14, 6], [22.5, 14, 6], [14.5, 15, 8], [10, 8, 6.5], [18.5, 8.5, 6.5], [14, 6, 5.5]],
      [[9, 22, 5.5], [20, 21.5, 6.5], [14, 23, 5], [7, 16, 5.5], [21.5, 14.5, 6.5], [13.5, 15, 8], [12, 8, 7], [18, 7, 5]],
      [[8, 20, 6.5], [21, 22, 5.5], [15, 23, 5.5], [6.5, 13, 5.5], [22, 16, 5.5], [15, 15, 8], [9.5, 8, 5.5], [17, 7.5, 7]],
    ];
    vary.tree = crowns.map((clumps, i) => {
      const c = sprite('', 30, 41, (g, r) => {
        for (let k = 0; k < i * 7; k++) r();
        const T = PAL.trunk;
        R(g, 12, 24, 6, 14, T[1]); R(g, 12, 24, 2, 14, T[2]); R(g, 13, 30, 1, 5, T[3]); R(g, 17, 24, 1, 14, T[0]);
        R(g, 12, 24, 6, 5, T[0]); R(g, 11, 36, 2, 3, T[2]); R(g, 17, 36, 2, 3, T[0]); R(g, 14, 37, 2, 2, T[1]);
        foliage(g, r, clumps);
      }, [16, 38, 11, 2.6]);
      return [c, leaning(c, 17)];
    });
    art.tree = vary.tree[0][0];
    vary.bush = [[[5, 11, 4], [13, 11, 4], [9, 9.5, 5.5]], [[5, 10, 4.5], [13, 11, 4], [9, 11, 4.5], [10, 8, 4]]].map((clumps, i) => {
      const c = sprite('', 18, 17, (g, r) => {
        foliage(g, r, clumps);
        if (i) for (const [x, y] of [[4, 10], [9, 7], [13, 11], [8, 13]]) { R(g, x, y, 2, 2, '#f2718f'); R(g, x, y, 1, 1, '#ffc6d4'); }
      }, [10, 14.5, 8, 2]);
      return [c];
    });
    art.bush = vary.bush[0][0];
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
    { // the squirrel tree: an old one, wide as a house, and lived in
      const c = sprite('squirreltree', 58, 70, (g, r) => {
        const T = PAL.trunk;
        for (let y = 38; y < 67; y++) { const w = y > 60 ? 13 + (y - 60) * 1.6 : 13 + (y < 44 ? 1 : 0), x = Math.round(29 - w / 2); R(g, x, y, Math.round(w), 1, T[1]); R(g, x, y, 4, 1, T[2]); R(g, x + Math.round(w) - 3, y, 3, 1, T[0]); }
        for (const [x, y, hh] of [[25, 46, 9], [28, 50, 12], [32, 45, 8], [30, 60, 6], [22, 60, 5]]) R(g, x, y, 1, hh, T[0]);
        R(g, 24, 48, 1, 10, T[3]); R(g, 22, 38, 14, 6, T[0]);
        blob(g, 29, 53, 3, 3.6, (x, y, k) => (k > 0.55 ? T[2] : '#3d2338')); // a front door
        foliage(g, r, [[13, 35, 8], [45, 35, 8], [24, 38, 8], [35, 38, 8], [9, 26, 8], [49, 26, 8], [21, 28, 10], [38, 28, 10], [14, 16, 9], [44, 16, 9], [29, 20, 12], [22, 10, 8.5], [36, 10, 8.5]]);
        const squirrel = (x, y, flip) => {
          const p = (i, j, w, hh, col) => R(g, flip ? x + 9 - i - w : x + i, y + j, w, hh, col);
          p(6, 0, 3, 5, '#e07a3a'); p(7, 0, 2, 2, '#ffb36b'); p(5, 4, 3, 2, '#b9542f'); // tail
          p(2, 3, 4, 4, '#c96530'); p(1, 1, 3, 3, '#e07a3a'); p(2, 0, 1, 1, '#c96530'); p(0, 3, 2, 1, '#ffe0b0'); p(1, 2, 1, 1, '#3a2030'); p(2, 4, 1, 2, '#ffe0b0');
        };
        squirrel(8, 28, false); squirrel(41, 24, true); squirrel(27, 36, false);
      }, [31, 66, 21, 3.6]);
      vary.squirreltree = [[c, leaning(c, 22)]];
    }

    // the goose job
    tile('reeds', 16, 24, (g) => { for (const [x, y] of [[2, 6], [5, 2], [8, 8], [11, 3], [14, 7]]) { R(g, x, y, 1, 24 - y, '#5d8a3a'); R(g, x, y, 1, 5, '#8a5a2c'); } }, false);
    const goose = (g) => {
      blob(g, 32, 34, 18, 12, (x, y, k) => (y > 41 ? '#cfd3de' : k > 0.88 ? '#dfe3ec' : '#f7f8fb'));
      blob(g, 37, 33, 12, 7, (x, y, k) => (k > 0.8 ? '#b9bfd0' : '#e6e9f1'));
      for (const x of [31, 36, 41]) R(g, x, 34, 5, 1, '#b9bfd0');
      R(g, 48, 26, 6, 5, '#f7f8fb'); R(g, 51, 24, 4, 3, '#dfe3ec');
      for (let y = 10; y < 32; y++) R(g, 15 + Math.round(Math.sin((y - 10) / 7) * 2) + (y > 24 ? (y - 24) >> 1 : 0), y, 7, 1, '#f7f8fb');
      blob(g, 17, 8, 6, 5, () => '#f7f8fb');
      R(g, 4, 8, 9, 2, '#e8862e'); R(g, 5, 10, 8, 2, '#c96a1c'); for (let x = 5; x < 12; x += 2) R(g, x, 10, 1, 1, '#fff4d8');
      R(g, 14, 6, 3, 3, '#fff'); R(g, 14, 7, 2, 1, '#1d1420');
      for (const x of [27, 36]) { R(g, x, 45, 2, 9, '#e8862e'); R(g, x - 3, 53, 6, 2, '#c96a1c'); }
    };
    const rick = (g, r, y0) => {
      for (let y = 0; y < 26; y++) { const w = 26 + Math.round(Math.min(1, y / 12) * 18); R(g, 32 - (w >> 1), y0 + y, w, 1, '#d9b95c'); }
      speckOn(g, r, ['#c2a044', '#ead07c', '#b08d38'], 150);
    };
    tile('goose', 58, 56, goose, true);
    tile('rick', 64, 32, (g, r) => rick(g, r, 5), true);
    tile('rickgoose', 64, 72, (g, r) => { rick(g, r, 45); const c = cvs(58, 46), k = c.getContext('2d'); k.drawImage(art.goose, 0, 0); g.drawImage(c, 2, 2); }, true);
    const twigs = (g, r) => { blob(g, 23.5, 22, 22, 9, (x, y, k) => (k > 0.6 ? '#8a6a3c' : '#5a4224')); speckOn(g, r, ['#a98a52', '#6f5430', '#c2a86a'], 120); };
    tile('nest', 48, 32, (g, r) => { twigs(g, r); blob(g, 23.5, 18, 6, 8, (x, y) => (x + y < 38 ? '#fbf6e6' : '#e6dcc0')); R(g, 21, 14, 2, 2, '#fff'); }, true);
    tile('nestempty', 48, 32, twigs, true);
    tile('nestgoose', 64, 64, (g, r) => { const n = art.nestempty; const c = cvs(58, 46), k = c.getContext('2d'); k.drawImage(art.goose, 0, 0); g.drawImage(c, 2, 4); g.drawImage(n, 8, 32); }, false);
    tile('leafheap', 48, 24, (g, r) => { blob(g, 23.5, 15, 22, 9, () => '#a5682c'); speckOn(g, r, ['#c98a3a', '#8a4f22', '#d9a94c', '#7a8a3a', '#b5531f'], 260); }, true);
    tile('leafflat', 48, 24, (g, r) => { blob(g, 23.5, 18, 22, 5.5, (x, y, k) => (k < 0.35 ? null : '#a5682c')); speckOn(g, r, ['#c98a3a', '#8a4f22', '#d9a94c', '#b5531f'], 130); });
    tile('feathers', 48, 24, (g, r) => { blob(g, 23.5, 14, 20, 8, (x, y, k) => (k > 0.8 ? '#cfd3de' : '#f0f2f7')); speckOn(g, r, ['#dfe3ec', '#b9bfd0', '#ffffff'], 120); R(g, 6, 20, 5, 2, '#e8862e'); R(g, 38, 20, 5, 2, '#e8862e'); }, true);
    tile('darkturf', 16, 16, (g, r) => { grass(g, r); blob(g, 7.5, 8, 7, 5, (x, y, k) => (k > 0.75 ? '#5a6a3a' : '#5b3a35')); });
  }

  const KITS = ['#ff7ab8', '#7fe0b0', '#ffd166', '#7fc0ee', '#e8862e', '#b79cf0'];
  const RACE_LOOK = {
    human: { size: 'm', skin: '#f0bd92', hair: '#7a4a2c', cut: 'short' },
    munchkin: { size: 's', skin: '#f3bf94', hair: '#d2502f', cut: 'tuft' },
    highelf: { size: 'm', skin: '#fbe3c8', hair: '#f2dc84', cut: 'long', ears: true },
    fey: { size: 'm', skin: '#f6d6b4', hair: '#6fd3a4', cut: 'leafy', ears: true, wings: true },
    drau: { size: 'm', skin: '#9a8fc9', hair: '#f1ecff', cut: 'swept', ears: true },
    dwarf: { size: 'd', skin: '#e2a878', hair: '#a5622f', cut: 'short', beard: '#a5622f' },
  };
  const own = new Map(); // one object a look, so its sheet is found again without rebuilding the key
  function lookFor(raceId, kit, shades) {
    const k = `${raceId}/${kit % KITS.length}/${shades ? 1 : 0}`;
    if (!own.has(k)) own.set(k, { ...RACE_LOOK[raceId], top: KITS[kit % KITS.length], legs: '#4a4270', shades });
    return own.get(k);
  }

  // People are drawn as letters: H hair, S skin, T top, L legs, and so on; the
  // case and the digit pick the tone. '.' is nothing. No outline is drawn in:
  // selout adds it. A head is 10 by 10 on everyone, which is what makes a
  // munchkin look small and a dwarf look broad.
  const HEADS = [
    [ // facing us
      '..iHHHHH..', '.iiHHHHHH.', 'iiHHHHHHHh', 'iHHHHHHHHh', 'HHHSHHSHHh', 'HHSSSSSSHh', 'HSSESSESSh', '.SSESSESS.', '.ScSSSScS.', '..sSSSSs..'],
    [ // facing right
      '..iHHHHH..', '.iiHHHHHH.', 'iiHHHHHHHH', 'iHHHHHHHHS', 'HHHHHHSHSS', 'hHHHsSSSSS', 'hHHSsSSESS', '.hHSSSSESS', '..hsSScSS.', '...sSSSS..'],
    null, // facing left is the right-hand one turned over
    [ // facing away
      '..iHHHHH..', '.iiHHHHHH.', 'iiHHHHHHHh', 'iHHHHHHHHh', 'HHHHHHHHHh', 'HHHHHHHHHh', 'HHHHHHHHhh', '.HHHHHHHh.', '.hHHHHHhh.', '..shhhhs..'],
  ];
  const put = (g, x, y, rows, pal, flip) => rows.forEach((row, j) => { const w = row.length; for (let i = 0; i < w; i++) { const c = pal[row[flip ? w - 1 - i : i]]; if (c) R(g, x + i, y + j, 1, 1, c); } });

  /** One frame of a person, feet on the bottom edge of a 16 by 24 cell. dir: 0 down, 1 right, 2 left, 3 up. f: 0 stand, 1 and 2 stride. */
  function drawChar(g, ox, oy, sp, dir, f, shut) {
    const dm = { s: { body: 4, leg: 2, w: 6 }, d: { body: 5, leg: 3, w: 10 }, m: { body: 6, leg: 4, w: 6 }, l: { body: 8, leg: 5, w: 10 } }[sp.size || 'm'];
    const side = dir === 1 || dir === 2, flip = dir === 2;
    const K = tones(sp.skin), H = tones(sp.hair), T = tones(sp.top), L = tones(sp.legs), boot = mix(sp.legs, '#5b2f2a', 0.62);
    const pal = { S: K[2], s: K[1], c: mix(sp.skin, '#ff6f7c', 0.42), H: H[2], h: H[1], i: H[3], E: '#3a2440' };
    if (shut) pal.E = K[1];
    const foot = oy + 23, dip = f ? 1 : 0;                      // the body drops a pixel into each stride
    const ly = foot - dm.leg, by = ly - dm.body + dip, hy = by - 9, hx = ox + 3;
    const bw = side ? Math.max(5, dm.w - 2) : dm.w, bx = ox + 8 - (bw >> 1);

    const wing = (x, y, m) => { // two pairs, thin as sugar
      const p = (i, j, w, c) => R(g, m ? x - i - w + 1 : x + i, y + j, w, 1, c), a = '#d8f7ff', b = '#a9e3f4', d = '#ffd3ec';
      p(1, 0, 3, a); p(0, 1, 5, a); p(0, 2, 5, b); p(0, 3, 4, d); p(0, 4, 3, b); p(0, 5, 3, a); p(1, 6, 2, d);
    };
    if (sp.wings && dir === 0) { wing(bx + bw, by - 1); wing(bx - 1, by - 1, true); }
    if (sp.wings && side) wing(flip ? bx + bw - 1 : bx, by - 1, !flip);
    // long hair falls behind the body
    const long = sp.cut === 'long';
    if (long && dir === 0) { R(g, hx, hy + 6, 2, 7, H[2]); R(g, hx + 8, hy + 6, 2, 7, H[1]); }

    // legs
    if (sp.robe) {
      for (let j = 0; j < dm.leg; j++) { const w = bw + (j > 0 ? 2 : 0), x = ox + 8 - (w >> 1) + (f && j === dm.leg - 1 ? (f === 1 ? 1 : -1) : 0); R(g, x, ly + j, w, 1, T[2]); R(g, x + w - 2, ly + j, 2, 1, T[1]); R(g, x, ly + j, 1, 1, T[3]); }
      R(g, bx, ly + dm.leg - 1, bw, 1, T[1]);
    } else if (side) {
      const s = f ? (dm.leg > 2 ? 2 : 1) : 0, c = ox + 7, fwd = flip ? -1 : 1;
      const leg = (off, near) => { for (let j = dip; j < dm.leg; j++) R(g, c + Math.round((off * fwd * (j + 1)) / dm.leg), ly + j, 3, 1, j === dm.leg - 1 ? boot : near ? L[2] : L[1]); if (near) R(g, c + off * fwd + (flip ? -1 : 3), ly + dm.leg - 1, 1, 1, boot); };
      leg(f === 1 ? -s : s, false); leg(f === 1 ? s : -s, true);
    } else {
      const lw = dm.w > 8 ? 4 : 3, gap = dm.w > 8 ? 1 : 0;
      const leg = (x, up, tone) => { const n = dm.leg - (up ? 1 : 0); R(g, x, ly + dip, lw, n - dip, tone); R(g, x, ly + n - 1, lw, 1, boot); };
      leg(ox + 8 - gap - lw, f === 1, L[2]); leg(ox + 8 + gap, f === 2, L[1]);
      if (!f) R(g, ox + 7, ly, 1, dm.leg - 1, L[0]);
    }

    // body, rounded at the shoulder and lit from the left
    R(g, bx, by, bw, dm.body, T[2]); R(g, bx + 1, by, bw > 6 ? 3 : 2, 1, T[3]); R(g, bx, by + 1, 1, dm.body > 4 ? 2 : 1, T[3]); R(g, bx + bw - 1, by + 1, 1, dm.body - 1, T[1]);
    R(g, bx, by + dm.body - 1, bw, 1, T[1]);
    if (sp.apron && dir !== 3) {
      const ax = side ? (flip ? bx : bx + 2) : bx + 1, aw = side ? bw - 2 : bw - 2;
      R(g, ax, by + 1, aw, dm.body - 1 + Math.min(2, dm.leg - 1), '#fbf3df'); R(g, ax + aw - 1, by + 1, 1, dm.body + 1, '#dccdc8'); R(g, ax, by + dm.body - 2, aw, 1, '#e7d9cd');
    }
    if (sp.apron && dir === 3) R(g, bx, by + dm.body - 2, bw, 1, '#fbf3df');
    if (!sp.robe && !sp.apron) R(g, bx, by + dm.body - 1, bw, 1, L[0]); // a belt
    // arms swing against the legs
    const an = dm.body - 1;
    if (!side) {
      const arm = (x, sw, tone) => { R(g, x, by + 1 - (sw < 0 ? 1 : 0), 2, an + (sw > 0 ? 0 : -1), tone); R(g, x, by + an + (sw > 0 ? 1 : sw < 0 ? -1 : 0), 2, 1, K[2]); };
      arm(bx - 2, f === 1 ? 1 : f ? -1 : 0, T[2]); arm(bx + bw, f === 2 ? 1 : f ? -1 : 0, T[1]);
    } else {
      const sw = (f === 1 ? -2 : f === 2 ? 2 : 0) * (flip ? -1 : 1), c = ox + 7;
      for (let j = 1; j < an + 1; j++) R(g, c + Math.round((sw * j) / an), by + j, 2, 1, j === an ? K[2] : T[j === 1 ? 2 : 1]);
    }
    if (sp.wings && dir === 3) { wing(bx + bw - 2, by - 1); wing(bx + 1, by - 1, true); }

    // head
    put(g, hx, hy, HEADS[flip ? 1 : dir], pal, flip);
    const hp = (i, j, w, hh, c) => R(g, flip ? hx + 10 - i - w : hx + i, hy + j, w, hh, c); // in the right-hand view, turned over for left
    if (sp.cut === 'tuft') { hp(4, -1, 3, 1, H[2]); hp(5, -2, 2, 1, H[3]); }
    if (sp.cut === 'leafy') { hp(1, -1, 2, 2, H[3]); hp(4, -2, 2, 3, H[2]); hp(7, -1, 2, 2, H[1]); }
    if (sp.cut === 'swept') { hp(5, -1, 4, 1, H[3]); if (dir === 0) R(g, hx + 5, hy + 4, 4, 2, H[2]); if (side) hp(6, 4, 3, 1, H[2]); }
    if (long) {
      if (side) { hp(0, 7, 4, 6, H[2]); hp(0, 7, 1, 6, H[1]); hp(1, 13, 2, 1, H[1]); }
      if (dir === 3) { R(g, hx + 1, hy + 7, 8, 7, H[2]); R(g, hx + 7, hy + 7, 2, 7, H[1]); R(g, hx + 2, hy + 6, 1, 7, H[3]); R(g, hx + 2, hy + 14, 6, 1, H[1]); }
    }
    if (sp.cut === 'bun') { if (side) { hp(-1, 1, 3, 3, H[2]); hp(-1, 1, 1, 1, H[3]); } else { hp(3, -2, 4, 2, H[2]); hp(3, -2, 2, 1, H[3]); } }
    if (sp.ears) { // long, and up at the tip
      if (side) { hp(3, 6, 2, 2, K[2]); hp(2, 5, 2, 1, K[2]); hp(1, 4, 1, 1, K[2]); hp(3, 7, 1, 1, K[1]); }
      else { hp(-1, 5, 1, 3, K[2]); hp(-2, 4, 1, 2, K[2]); hp(10, 5, 1, 3, K[1]); hp(11, 4, 1, 2, K[1]); }
    }
    if (sp.beard && dir !== 3) {
      const B = tones(sp.beard);
      if (dir === 0) { R(g, hx, hy + 8, 10, 2, B[2]); R(g, hx + 1, hy + 10, 8, 2, B[2]); R(g, hx + 3, hy + 12, 4, 1, B[1]); R(g, hx + 3, hy + 8, 4, 1, B[3]); R(g, hx + 4, hy + 9, 2, 1, mix(sp.skin, '#b0403a', 0.5)); R(g, hx + 8, hy + 9, 1, 3, B[1]); R(g, hx, hy + 7, 1, 1, B[2]); R(g, hx + 9, hy + 7, 1, 1, B[1]); }
      else { hp(4, 8, 6, 2, B[2]); hp(5, 10, 5, 2, B[2]); hp(6, 12, 3, 1, B[1]); hp(7, 8, 3, 1, B[3]); hp(4, 9, 1, 2, B[1]); }
    }
    if (sp.shades && dir !== 3) { if (dir === 0) { R(g, hx + 1, hy + 6, 8, 1, '#2b2140'); R(g, hx + 1, hy + 6, 3, 2, '#2b2140'); R(g, hx + 6, hy + 6, 3, 2, '#2b2140'); R(g, hx + 2, hy + 6, 1, 1, '#8f86c8'); R(g, hx + 7, hy + 6, 1, 1, '#8f86c8'); } else { hp(3, 6, 7, 1, '#2b2140'); hp(6, 6, 4, 2, '#2b2140'); hp(7, 6, 1, 1, '#8f86c8'); } }
    if (sp.hat === 'straw') {
      const B = PAL.thatch;
      hp(1, -2, 8, 5, B[3]); hp(2, -3, 6, 1, B[4]); hp(1, -2, 2, 3, B[4]); hp(8, -1, 1, 3, B[2]); hp(1, 1, 8, 1, '#c8584a');
      hp(-2, 2, 14, 2, B[3]); hp(-1, 2, 9, 1, B[4]); hp(-1, 4, 12, 1, B[1]);
    }
    if (sp.hat === 'cap') {
      const B = tones(sp.hatCol || '#c2452f');
      hp(0, 1, 10, 3, B[2]); hp(1, 0, 8, 1, B[2]); hp(2, -1, 6, 1, B[2]); hp(2, 0, 3, 1, B[3]); hp(1, 1, 2, 2, B[3]); hp(8, 1, 2, 3, B[1]); hp(4, -2, 2, 1, B[3]);
      if (dir === 0) { R(g, hx, hy + 4, 10, 1, B[1]); R(g, hx + 1, hy + 4, 7, 1, B[0]); } else if (side) { hp(7, 3, 6, 1, B[2]); hp(6, 4, 7, 1, B[0]); }
    }
  }
  const CW = 26, CH = 34, CX = 5, CY = 8;   // a frame, and where the 16 by 24 cell sits in it
  const sheets = new Map(), looks = new WeakMap();
  /** Every frame of one look: stand and two strides, then the same with eyes shut. */
  function sheetFor(sp) {
    let c = looks.get(sp);
    if (c) return c;
    const key = JSON.stringify(sp);
    c = sheets.get(key);
    if (!c) {
      const who = { cut: sp.beard ? 'short' : sp.robe && sp.size === 'm' && !sp.ears ? 'bun' : sp.ears ? 'long' : 'short', ...sp };
      c = cvs(CW * 6, CH * 4);
      const g = c.getContext('2d');
      for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 6; f++) {
        const one = cvs(CW, CH);
        drawChar(one.getContext('2d', { willReadFrequently: true }), CX, CY, who, dir, f % 3, f > 2);
        g.drawImage(pool(selout(one), CX + 8, CY + 22.5, sp.size === 'd' || sp.size === 'l' ? 8 : 6.5, 2.2), f * CW, dir * CH);
      }
      sheets.set(key, c);
    }
    looks.set(sp, c);
    return c;
  }
  function blitChar(g, sp, dir, f, px, py, scale = 1) {
    const c = sheetFor(sp), blink = !still && !f && dir !== 3 && (performance.now() + (hash(sp.top + sp.hair + sp.skin) % 3400)) % 3400 < 130;
    g.drawImage(c, (f + (blink ? 3 : 0)) * CW, dir * CH, CW, CH, Math.round(px - CX * scale), Math.round(py - (CY + 8) * scale), CW * scale, CH * scale);
  }

  // ================================================================ scenes
  /** The ground of one cell. `near(i, j)` is the cell that far away, for edges and corners. */
  function drawGround(ctx, c, x, y, dx, dy, t, near) {
    if (near && (ROOFS[c.g] || WALLS[c.g])) {
      const h = houseAt(near, 0, 0);
      if (h) {
        houseCell(ctx, h, 0, 0, dx, dy);
        const f = c.g === 'door' ? fits.door : c.g === 'wall_window' ? fits.window : null;
        if (f) ctx.drawImage(f, dx, dy);
        return;
      }
    }
    if (GROUND[c.g]) ctx.drawImage(groundTile(c.g, x, y, near), dx, dy);
    else if (c.g === 'water') {
      const wf = Math.floor(t / 420) % 3, k = hash(`${x},${y},${Math.floor(t / 300)}`);
      ctx.drawImage(art['water' + ((wf + x + y) % 3)], dx, dy);
      if (k % 7 === 0) R(ctx, dx + (k >> 4) % 14, dy + (k >> 9) % 14, 2, 1, '#ffffff');
    } else ctx.drawImage(art[c.g], dx, dy);
    if (!near) return;
    const done = []; // eaves and shade from the houses next door; there can be one each side
    for (let i = 0; i < 8; i++) {
      const [a, b] = AROUND8[i], n = near(a, b);
      if (!n || !(ROOFS[n.g] || WALLS[n.g])) continue;
      const h = houseAt(near, a, b);
      if (h && !done.includes(h.x * 64 + h.y)) { done.push(h.x * 64 + h.y); houseCell(ctx, h, 0, 0, dx, dy); }
    }
  }

  /** Weather, light and anything overhead. v = { cx, cy, VW, VH, x0, x1, y0, y1, night }, in world pixels. */
  function drawOver(ctx, m, t, v) {
    const { cx, cy, VW, VH, x0, x1, y0, y1 } = v;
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
    if (m.outdoor && v.night) { ctx.globalAlpha = 0.3; R(ctx, 0, 0, VW, VH, '#141a4a'); ctx.globalAlpha = 1; }
  }

  /** The backdrop and figures of a fight. v = { VW, VH, floor, hero }: `floor` is how much of the height is clear of the panel. */
  function drawFight(ctx, f, t, v) {
    const { VW, VH } = v;
    const def = f.def, sc = def.scene, n = def.zones.length, zw = VW / n, share = Math.min(1, (f.shown || f.clicks) / f.end);
    R(ctx, 0, 0, VW, VH, sc.sky || '#241828');
    const split = n - 1; // the last zone has its own ground
    for (let x = 0; x < VW; x += 16) { ctx.drawImage(art[sc.wall], x, 14); for (let y = 30; y < VH; y += 16) ctx.drawImage(art[x + 8 > zw * split ? sc.far : sc.near], x, y); }
    for (let i = 1; i < n; i++) for (let y = 30; y < VH; y += 6) R(ctx, Math.round(zw * i), y, 1, 3, 'rgba(255,255,255,.25)');
    const ground = Math.max(56, Math.round(v.floor * 0.84));
    const ez = zw * f.ez + zw / 2, home = zw * def.zone + zw / 2, prop = art[sc.prop];
    ctx.drawImage(prop, Math.round(home - prop.width / 2 + zw * 0.22), ground - prop.height + 6);
    if (sc.body) {
      const bodies = Math.max(0, Math.round(14 * (1 - share)));
      for (let i = 0; i < bodies; i++) {
        const k = hash('b' + i), bx = ez - zw * 0.36 + (k % Math.round(zw * 0.6)), by = ground - 8 + ((k >> 8) % 22);
        ctx.drawImage(art[sc.body], Math.round(bx), Math.round(by + Math.sin(t / 260 + i) * 1.2));
      }
    }
    const px = zw * f.pz + zw / 2 - (f.near() ? zw * 0.3 : 0);
    if (sc.sprite) { const a = art[sc.sprite], sway = f.dazed ? Math.sin(t / 200) * 4 : Math.sin(t / 420); ctx.drawImage(a, Math.round(Math.min(VW - a.width, ez - a.width / 2 + (f.near() ? zw * 0.12 : 0)) + sway), ground - a.height + 6); }
    if (f.lit) { ctx.globalAlpha = 0.22; blob(ctx, px, ground, 34, 22, () => '#ffe9a6'); ctx.globalAlpha = 1; }
    blitChar(ctx, v.hero, 1, Math.floor(t / 400) % 2 ? 0 : 1, px - 16, ground - 26, 2);
  }

  return { art, buildArt, propAt, blitChar, lookFor, drawGround, drawOver, drawFight, R, blob, hash, rngFrom };
})();
