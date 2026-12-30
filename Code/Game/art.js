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
  const DEEP_ART = window.QT_HEART_ART || null; // everything that is only seen in the Heart: heartart.js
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
  function blob(g, cx, cy, rx, ry, fn) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      const k = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (k <= 1) { const c = fn(x, y, k); if (c) R(g, x, y, 1, 1, c); }
    }
  }
  /** A filled shape on a canvas n across, from its corners: x, y, x, y. No soft edges. */
  function poly(g, n, col, pts) {
    for (let y = 0; y < n; y++) {
      const at = [], Y = y + 0.5;
      for (let i = 0; i < pts.length; i += 2) { const x0 = pts[i], y0 = pts[i + 1], x1 = pts[(i + 2) % pts.length], y1 = pts[(i + 3) % pts.length]; if (y0 <= Y !== y1 <= Y) at.push(x0 + (Y - y0) / (y1 - y0) * (x1 - x0)); }
      at.sort((a, b) => a - b); for (let i = 0; i + 1 < at.length; i += 2) for (let x = Math.ceil(at[i] - 0.5); x + 0.5 < at[i + 1]; x++) R(g, x, y, 1, 1, col);
    }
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
  const patch = noise2('patch', 32), grain = noise2('grain', 8), fine = noise2('fine', 4), low = noise2('low', 16);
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
  function creep(g, m, wx, wy, dark, soft, ramp = PAL.grass, at = turfAt) {
    if (!m) return;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = depth(m, x, y, wx, wy);
      if (d <= 0) {
        // the lip: dark where the turf ends facing us, bright where blades stand up from below
        const down = depth(m, x, y + 1, wx, wy) > 0, up = depth(m, x, y - 1, wx, wy) > 0;
        const side = depth(m, x + 1, y, wx, wy) > 0 || depth(m, x - 1, y, wx, wy) > 0;
        R(g, x, y, 1, 1, down ? ramp[0] : up ? ramp[4] : side ? ramp[1] : at(wx + x, wy + y));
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

  const rnd2 = (x, y) => { let k = Math.imul(x + 911, 374761393) ^ Math.imul(y + 577, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 8 & 1023) / 1023; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick4 = (ramp, v) => ramp[clamp(Math.round(v), 0, ramp.length - 1)];

  // Which kinds a kind has an edge against.
  const NAMES = ['grass', 'grass2', 'darkturf', 'road', 'cobble', 'cobble2', 'brick', 'water', 'bridge', 'crops', 'wheat', 'floor', 'floor_broken', 'hole', 'rug', 'mat', 'void', 'wallcap', 'wallface', 'wallshelf', 'specwall',
    'wall', 'wall_window', 'wall_boarded', 'door', 'roof_thatch', 'roof_drum', 'roof_store', 'roof_pink', 'roof_mustard', 'roof_faded',
    'rlstreet', 'yard', 'track', 'wall_shop', 'wall_ware', 'roof_rl1', 'roof_rl2', 'roof_ware',
    'crater', 'quadstone', 'plug', 'carpet', 'woodhall', 'labfloor', 'arenafloor', 'roof_spire', 'spirewall', 'spiredoor', 'spirewin',
    'stationfloor', 'platform', 'wall_station', 'stationglass', 'cabbages', 'onions',
    'candymoss', 'candymoss2', 'syrup', 'sea', 'sand', 'quay', 'jetty',
    'cavefloor', 'caverock', 'caveface', 'cavepool', 'sewerfloor', 'sewercap', 'sewerface', 'sewerwater', 'sewerbed', 'cliffface', 'slategrass', 'slategrass2', ...(DEEP_ART ? DEEP_ART.names : [])];
  const only = (...n) => Object.fromEntries(n.map((k) => [k, 1]));
  const allBut = (...n) => Object.fromEntries(NAMES.filter((k) => !n.includes(k)).map((k) => [k, 1]));
  const SAND = only('road'), BRIDGE = only('bridge'), WATER = only('water', 'syrup'), MOSSY = only('candymoss', 'candymoss2'), INWALL = only('wallface', 'wallshelf', 'specwall'), CAPS = only('wallcap', 'void'), STATION = only('wall_station', 'stationglass');

  /** Rounded stones, packed. Each has its own tone and is lit from the top left. */
  function paintStones(g, wx, wy, ramp, size = 8) {
    const n = SPAN / size, pt = (a, b) => { const A = ((a % n) + n) % n, B = ((b % n) + n) % n; return [(a + 0.5 + (b & 1 ? 0.5 : 0) + (rnd2(A, B) - 0.5) * 0.45) * size, (b + 0.5 + (rnd2(B + 50, A) - 0.5) * 0.4) * size, rnd2(A + 90, B)]; };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x + 0.5, Y = wy + y + 0.5, a = Math.floor(X / size), b = Math.floor(Y / size);
      let d1 = 99, d2 = 99, q = null;
      for (let i = -2; i <= 1; i++) for (let k = -1; k <= 1; k++) { const o = pt(a + i, b + k), d = Math.hypot((X - o[0]) * 0.92, (Y - o[1]) * 1.12); if (d < d1) { d2 = d1; d1 = d; q = o; } else if (d < d2) d2 = d; }
      const gap = d2 - d1, face = -(X - q[0]) * 0.5 - (Y - q[1]);
      R(g, x, y, 1, 1, gap < 0.95 ? ramp[0] : gap < 2 && face < -0.6 ? ramp[1] : gap < 2.6 && face > 1.7 ? ramp[4] : ramp[q[2] > 0.72 ? 3 : 2]);
    }
  }
  function dust(g, m, wx, wy, tone, far) { // whatever lies next door, trodden in
    if (m) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = depth(m, x, y, wx, wy, 5) + 1; if (d <= 0) R(g, x, y, 1, 1, tone(wx + x, wy + y)); else if (d < far && rnd2(wx + x, wy + y) > 0.35 + d / far * 0.6) R(g, x, y, 1, 1, tone(wx + x, wy + y)); }
  }
  const sandAt = (X, Y) => PAL.path[grain(X, Y) > 0.55 ? 3 : 2];

  const COBBLE = ['#ab9fb0', '#bbafbb', '#c9bdc3', '#d2c8ca', '#ded5d3'], SUGAR = ['#8d5f86', '#aa7ba0', '#c497b4', '#d2a9c0', '#f0cfda'];
  const BRICK = ['#7e4350', '#a84f4a', '#c4614f', '#d67a5c', '#eb9f78'];
  const SEA = ['#3a86c4', '#4596cf', '#66b5de', '#98d9e6', '#ecfbf4'], EARTH = ['#5c3d52', '#7f5350', '#a5714f', '#c08d5e'];
  const RIVER = { SEA, EARTH, turf: PAL.grass, at: turfAt };
  const SOIL = ['#69404a', '#855049', '#9f6850', '#b57f5c'];
  const WHEAT = ['#9b6a3e', '#c18a3f', '#dcae4a', '#f0cb63', '#fbe58f'];
  const BOARD = ['#7b4a3e', '#a76f49', '#c08a58', '#cd9a66', '#dcb07c'];
  const ROOM = ['#54333f', '#8a5642', '#cdae90', '#ecd6ae', '#f8e8c6'];

  function paintBrick(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = Y >> 2, a = X + (row & 1 ? 4 : 0), n = (a >> 3) & 15, i = a & 7, k = Y & 3, tone = rnd2(n + 200, row), worn = grain(X, Y);
      R(g, x, y, 1, 1, i === 7 || k === 3 ? BRICK[0] : tone > 0.93 ? mix(BRICK[1], '#e9a0c0', 0.45) : k === 0 && worn > 0.4 ? BRICK[tone > 0.5 ? 4 : 3] : BRICK[tone > 0.66 ? 3 : tone > 0.22 ? 2 : 1]);
      if (worn < 0.24 && (i > 5 || k === 3)) R(g, x, y, 1, 1, PAL.grass[1]); // moss in the joints
    }
    creep(g, m, wx, wy, BRICK[0], null);
  }

  /** Water: turf, a bank where it faces us, foam, the shallows, then the deep. */
  function paintWater(g, wx, wy, m, br, f, { SEA, EARTH, turf, at } = RIVER) {
    const w = f * 1.571;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, d = m ? depth(m, x, y, wx, wy, 9) : 99;
      if (d <= 0) {
        const down = depth(m, x, y + 1, wx, wy, 9) > 0, side = depth(m, x + 1, y, wx, wy, 9) > 0 || depth(m, x - 1, y, wx, wy, 9) > 0, up = depth(m, x, y - 1, wx, wy, 9) > 0;
        R(g, x, y, 1, 1, down ? turf[0] : up ? turf[4] : side ? turf[1] : at(X, Y));
        continue;
      }
      const n = m & 1 ? y - wob[0][X & 127] - blade[X & 127] : 99;
      if (n <= 4 && d > n - 2.5) { R(g, x, y, 1, 1, n < 1 ? EARTH[0] : n < 2.2 ? EARTH[rnd2(X, 5) > 0.6 ? 3 : 2] : n < 3.2 ? EARTH[rnd2(X >> 1, 6) > 0.7 ? 2 : 1] : EARTH[0]); continue; }
      const s = m & 1 ? Math.min(d, n - 4) : d, lap = Math.sin((X + Y) * 0.19 + w) * 0.7;
      let c;
      if (s < 1.2 + lap) c = SEA[4];
      else if (s < 3.4 + lap * 0.6) c = SEA[3];
      else if (s < 6.2 + lap * 0.5) c = SEA[2];
      else { const v = patch(X + 20, Y) * 0.6 + grain(X, Y) * 0.4; c = SEA[v > 0.5 ? 1 : 0]; }
      R(g, x, y, 1, 1, c);
    }
    const r = rngFrom(hash(`rip${wx},${wy}`)); // ripples, each out for three beats in four
    for (let i = 0; i < 3; i++) {
      const x = 1 + ((r() * 9) | 0), y = 1 + ((r() * 13) | 0), n = 3 + ((r() * 3) | 0), beat = (r() * 4) | 0, k = (f + beat) & 3;
      if (k === 3 || (m && depth(m, x, y, wx, wy, 9) < 7) || (m && depth(m, x + n, y, wx, wy, 9) < 7)) continue;
      R(g, x + (k === 1 ? 1 : 0), y, n, 1, SEA[2]); if (n > 3) R(g, x + 1 + (k === 1 ? 1 : 0), y + 1, n - 3, 1, SEA[2]); if (k === 1) R(g, x + 2, y, 2, 1, SEA[3]);
    }
    if (br & 1) { // the side of the bridge, and its arch
      const S = PAL.stone;
      for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) { const X = (wx + x) & 31, arch = ((X - 15.5) / 11) ** 2 + ((y - 9) / 6.5) ** 2 < 1; if (!arch) R(g, x, y, 1, 1, y === 0 ? S[2] : ((X + (y >> 2) * 4) & 7) === 0 || (y & 3) === 3 ? S[0] : S[1]); else R(g, x, y, 1, 1, '#2f4f86'); }
      R(g, 0, 9, 16, 3, 'rgba(38,52,120,.35)');
    }
  }
  function paintBridge(g, wx, wy, m, dry) {
    const S = PAL.stone;
    paintStones(g, wx, wy, [S[0], S[1], S[2], '#c6c0ca', S[3]], 8);
    if (m & 1) { R(g, 0, 0, 16, 6, S[2]); R(g, 0, 0, 16, 1, S[3]); R(g, 0, 4, 16, 1, S[1]); R(g, 0, 5, 16, 1, S[0]); for (let x = 0; x < 16; x += 8) R(g, x + ((wx >> 1) & 7), 1, 1, 4, S[1]); R(g, 0, 6, 16, 1, SHADOW); }
    if (m & 4) { R(g, 0, 11, 16, 5, S[2]); R(g, 0, 10, 16, 1, S[0]); R(g, 0, 11, 16, 1, S[3]); R(g, 0, 15, 16, 1, S[1]); for (let x = 0; x < 16; x += 8) R(g, x + ((wx >> 1) & 7), 12, 1, 3, S[1]); }
    for (const [bit, x] of [[8, 0], [2, 11]]) if (m & bit) { R(g, x, 0, 5, 16, S[2]); R(g, x, 0, 1, 16, S[3]); R(g, x + 4, 0, 1, 16, S[1]); for (let y = 3; y < 16; y += 8) R(g, x + 1, y, 3, 1, S[1]); R(g, x ? 10 : 5, 0, 1, 16, S[0]); if (!x) R(g, 6, 0, 1, 16, SHADOW); } // one that is walked along the other way
    if (dry) for (let y = 0; y < 16; y++) { // the broken end: somebody dropped it
      const cut = 5 + Math.round(blade[(y * 3) & 127] * 3 + (y % 5));
      R(g, 0, y, cut, 1, SEA[y % 7 === 2 ? 2 : 1]); R(g, cut, y, 1, 1, S[0]); R(g, cut + 1, y, 1, 1, S[3]); if (y % 6 === 1) R(g, 1 + (y % 4), y, 2, 1, S[1]);
    }
  }

  function paintCrops(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = wx + x, Y = wy + y, k = Y & 7, v = fine(X, Y); R(g, x, y, 1, 1, k === 7 || k === 0 ? SOIL[0] : k === 1 ? SOIL[v > 0.5 ? 1 : 0] : k < 5 ? SOIL[v > 0.62 ? 3 : 2] : SOIL[v > 0.7 ? 2 : 1]); }
    creep(g, m, wx, wy, SOIL[0], SOIL[1]);
    const L = PAL.leaf;
    const V = [['#c65a1c', '#ee8a30', '#ffc070'], ['#c65a1c', '#ee8a30', '#ffc070'], ['#c08a1c', '#f2c040', '#fff0a0'], ['#4f7a3a', '#88b050', '#d0e088']];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { // a squash to a space, lying among its leaves
      const x = i * 8, y = j * 8, k = rnd2(wx + x, wy + y), C = V[(k * 4) | 0], s = k * 10 % 1 > 0.5 ? 1 : 0;
      if (m && depth(m, x + 4, y + 3, wx, wy) < 2.5) continue;
      R(g, x + 1, y + 6, 6, 1, SOIL[0]);
      R(g, x, y + 1, 3, 3, L[2]); R(g, x, y + 1, 2, 1, L[3]); R(g, x + 5, y, 3, 3, L[2]); R(g, x + 5, y, 2, 1, L[4]); R(g, x + 6, y + 3, 1, 2, L[1]); R(g, x, y + 4, 1, 1, L[1]); // broad leaves
      R(g, x + 1 + s, y + 3, 5, 3, C[1]); R(g, x + 2 + s, y + 2, 3, 1, C[1]); R(g, x + 1 + s, y + 5, 5, 1, C[0]); R(g, x + 5 + s, y + 3, 1, 2, C[0]); R(g, x + 2 + s, y + 3, 1, 1, C[2]); R(g, x + 3 + s, y + 3, 1, 3, C[0]); R(g, x + 3 + s, y + 1, 1, 1, L[1]);
    }
  }
  function paintWheat(g, wx, wy, m, _, f) {
    const lean = f - 1;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y;
      if (m && depth(m, x, y, wx, wy) <= 0) { R(g, x, y, 1, 1, turfAt(X, Y)); continue; }
      const front = m & 4 ? 15 - y - wob[1][X & 127] - blade[X & 127] : 99, h = X - (((Y + 40) & 7) < 4 ? lean : 0), col = h >> 1;
      const at = Y + ((rnd2(col & 63, 9) * 8) | 0), lap = at & 7, t = rnd2(col & 63, at >> 3);
      let v = lap < 4 ? 3 - (h & 1) * 0.9 + (lap === 0 ? 0.8 : 0) + (t - 0.5) : lap < 6 ? 1.6 : 1;
      if (front < 6) v = front < 1 ? 0 : (X & 1 ? 1.7 : 0.6) + (front > 4.5 ? 1 : 0);       // stalks, where the field faces us
      if (m & 1 && y - wob[0][X & 127] - blade[X & 127] < 2) v = X & 1 ? 4 : 3;                  // ears against the grass behind
      if (m & 2 && 15 - x - wob[3][Y & 127] < 1.5) v -= 1;
      R(g, x, y, 1, 1, pick4(WHEAT, v));
    }
    if (m & 4) for (let x = 0; x < 16; x++) { const e = 16 - Math.ceil(wob[1][(wx + x) & 127] + blade[(wx + x) & 127]); R(g, x, e, 1, 2, PAL.grass[0]); }
  }
  function paintStain(g, wx, wy, m) {
    paintTurf(g, wx, wy, false);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = depth(m, x, y, wx, wy, 9); if (d > 0.9) R(g, x, y, 1, 1, mix(turfAt(wx + x, wy + y), '#6b3148', fine(wx + x, wy + y) > 0.55 ? 0.72 : 0.84)); else if (d > -0.4 && rnd2(wx + x, y) > 0.4) R(g, x, y, 1, 1, mix(turfAt(wx + x, wy + y), '#6b4048', 0.45)); }
  }

  // indoors
  function boards(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = (Y >> 3) & 15, k = Y & 7, end = (X + row * 37) & 63, streak = grain((X >> 1) + row * 9, Y * 3), plank = rnd2(((X + row * 37) >> 6) & 1, row);
      let v = 2 + (plank > 0.6 ? 0.6 : 0) + (streak > 0.62 ? 0.7 : streak < 0.3 ? -0.55 : 0);
      if (k === 0) v = 3.6; if (k === 7 || end === 0) v = 0.4; if (end === 1 && k > 0) v = 3;
      R(g, x, y, 1, 1, pick4(BOARD, v));
      if ((end === 3 || end === 61) && (k === 2 || k === 5)) R(g, x, y, 1, 1, BOARD[0]);
    }
    if (m & 1) { R(g, 0, 0, 16, 4, 'rgba(84,40,72,.30)'); R(g, 0, 4, 16, 2, 'rgba(84,40,72,.14)'); }
  }
  function paintBroken(g, wx, wy, m) {
    boards(g, wx, wy, m);
    const r = rngFrom(hash(`brk${wx},${wy}`));
    for (let i = r() < 0.42 ? 0 : r() < 0.8 ? 1 : 2; i > 0; i--) { // a gap, with splinters
      const x = 1 + ((r() * 7) | 0), y = ((r() * 2) | 0) * 8 + 1, n = 5 + ((r() * 4) | 0);
      for (let k = 0; k < 6; k++) { const a = x + ((r() * 2.5) | 0), b = n - ((r() * 3) | 0); R(g, a, y + k, b, 1, k === 0 ? '#3a2036' : '#4b2b3e'); if (r() > 0.5) R(g, a + b, y + k, 1, 1, BOARD[4]); }
    }
    for (let i = 0; i < 4; i++) { const x = (r() * 14) | 0, y = (r() * 14) | 0; R(g, x, y, 2, 1, i & 1 ? '#a884c4' : BOARD[4]); R(g, x + 1, y + 1, 1, 1, i & 1 ? '#8661a8' : BOARD[1]); }
  }
  function paintHole(g, wx, wy, m) {
    paintBroken(g, wx, wy, m);
    blob(g, 7.5, 8, 7.8, 7.2, (x, y, k) => (k > 0.8 + rnd2(x, y) * 0.25 ? null : k > 0.62 ? (y < 8 ? BOARD[1] : BOARD[4]) : k > 0.45 ? '#4b2b46' : '#2c1a36'));
    for (const [x, y] of [[5, 9], [9, 8]]) R(g, x, y, 1, 1, '#d59be8'); // something down there is looking back
  }
  function paintRug(g, wx, wy, m) {
    const C = ['#7c3358', '#a8426a', '#c65a78', '#f2c668'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = (wx + x) & 15, Y = (wy + y) & 15, d = Math.abs(X - 7.5) + Math.abs(Y - 7.5); R(g, x, y, 1, 1, d < 2.2 ? C[3] : d < 5 ? C[2] : d > 12 ? C[2] : (X + Y) & 1 ? C[1] : mix(C[1], C[0], 0.25)); }
    const trim = (x, y, w, hh, a, b) => { R(g, x, y, w, hh, a); };
    if (m & 1) { trim(0, 0, 16, 1, C[0]); trim(0, 1, 16, 1, C[3]); trim(0, 2, 16, 1, C[0]); } if (m & 4) { trim(0, 13, 16, 1, C[0]); trim(0, 14, 16, 1, C[3]); trim(0, 15, 16, 1, C[0]); }
    for (const [bit, x, k] of [[8, 0, 1], [2, 13, -1]]) if (m & bit) for (let y = 0; y < 16; y++) { R(g, x, y, 3, 1, C[0]); R(g, k > 0 ? 2 : 13, y, 1, 1, C[3]); if (y & 1) R(g, k > 0 ? 0 : 15, y, 1, 1, '#f7e3c0'); else R(g, k > 0 ? 0 : 15, y, 1, 1, BOARD[1]); }
  }
  function paintMat(g, wx, wy, m) {
    boards(g, wx, wy, 0);
    R(g, 0, 0, 16, 16, 'rgba(255,236,170,.30)'); // daylight, or the lamp over the door
    const a = m & 8 ? 2 : 0, b = m & 2 ? 14 : 16;
    R(g, a, 4, b - a, 10, '#5d8a64'); R(g, a, 4, b - a, 1, '#86b27a'); R(g, a, 13, b - a, 1, '#3f6558');
    for (let x = a + 1; x < b - 1; x += 2) R(g, x, 6, 1, 6, '#76a270');
    if (m & 8) R(g, a, 4, 1, 10, '#86b27a'); if (m & 2) R(g, b - 1, 4, 1, 10, '#3f6558');
  }
  function paintWallface(g, wx, wy) {
    R(g, 0, 0, 16, 16, ROOM[3]);
    for (let y = 2; y < 11; y++) for (let x = 0; x < 16; x++) { const v = grain(wx + x, y * 3); if (v > 0.62) R(g, x, y, 1, 1, ROOM[4]); }
    R(g, 0, 0, 16, 2, ROOM[1]); R(g, 0, 0, 16, 1, PAL.timber[2]); R(g, 0, 2, 16, 2, ROOM[2]);
    R(g, 0, 10, 16, 6, ROOM[1]); R(g, 0, 10, 16, 1, PAL.timber[3]); R(g, 0, 15, 16, 1, ROOM[0]); // panelling
    for (let x = 3; x < 16; x += 4) R(g, x, 11, 1, 4, ROOM[0]);
    if (!((wx >> 4) & 3)) { R(g, 0, 0, 3, 16, PAL.timber[1]); R(g, 0, 0, 1, 16, PAL.timber[2]); R(g, 3, 2, 1, 8, ROOM[2]); }
  }
  const JARS = ['#6fd3a4', '#ff8ab4', '#ffd166', '#7fc0ee', '#e98a4a', '#b79cf0', '#f7ecd0', '#d2574a'];
  function jars(g, r, x0, x1, y) { // a row of bottles and jars standing on y
    for (let x = x0; x < x1 - 1;) { const c = JARS[(r() * 8) | 0], h = 2 + ((r() * 2.6) | 0); if (r() > 0.13) { R(g, x, y - h, 2, h, c); R(g, x + 1, y - h, 1, h, mix(c, '#4a3070', 0.3)); R(g, x, y - h, 1, 1, '#fffaf0'); if (h > 3) R(g, x, y - h - 1, 1, 1, '#c5935c'); } x += 3; }
  }
  function paintWallshelf(g, wx, wy) {
    paintWallface(g, 16, wy);
    const r = rngFrom(hash(`jar${wx},${wy}`));
    R(g, 0, 1, 16, 13, '#6b4146');
    for (const y of [7, 13]) { jars(g, r, 1, 15, y); R(g, 0, y, 16, 1, PAL.timber[3]); R(g, 0, y + 1, 16, 1, PAL.timber[0]); }
  }
  function paintSpecwall(g, wx, wy) { // spectacles by the row, for people who come up to the second rail
    paintWallface(g, 16, wy);
    const r = rngFrom(hash(`spec${wx},${wy}`));
    R(g, 0, 1, 16, 14, '#5a3648');
    for (const y of [1, 8]) {
      R(g, 0, y, 16, 1, PAL.timber[3]); R(g, 0, y + 1, 16, 1, PAL.timber[1]);
      for (const x of [0, 8]) {
        R(g, x + 3, y + 1, 1, 2, '#ffe6a0'); if (r() < 0.12) continue; // sold
        const c = ['#f2c14e', '#ff7f9c', '#7fd6c0', '#d8d2e8', '#e98a4a', '#b79cf0'][(r() * 6) | 0];
        R(g, x, y + 3, 7, 1, c); for (const i of [0, 4]) { R(g, x + i, y + 3, 3, 4, c); R(g, x + i + (i ? 0 : 1), y + 4, 2, 2, '#9adcf2'); R(g, x + i + (i ? 0 : 1), y + 4, 1, 1, '#f0fdff'); } R(g, x, y + 6, 1, 1, '#5a3648'); R(g, x + 6, y + 6, 1, 1, '#5a3648');
      }
    }
    R(g, 0, 15, 16, 1, PAL.timber[0]);
  }
  function paintCap(g, wx, wy, m) {
    R(g, 0, 0, 16, 16, '#38253f');
    for (let y = 0; y < 16; y += 4) for (let x = ((wy + y) >> 2) & 1 ? 0 : 4; x < 16; x += 8) { R(g, x, y, 7, 3, '#402b48'); }
    const T = PAL.timber;
    if (m & 1) { R(g, 0, 0, 16, 3, T[1]); R(g, 0, 0, 16, 1, T[2]); R(g, 0, 3, 16, 1, '#2a1a32'); }
    if (m & 4) { R(g, 0, 12, 16, 4, T[1]); R(g, 0, 12, 16, 1, T[3]); R(g, 0, 11, 16, 1, '#2a1a32'); }
    if (m & 8) { R(g, 0, 0, 3, 16, T[1]); R(g, 0, 0, 1, 16, T[2]); R(g, 3, 0, 1, 16, '#2a1a32'); }
    if (m & 2) { R(g, 13, 0, 3, 16, T[1]); R(g, 13, 0, 1, 16, T[3]); R(g, 12, 0, 1, 16, '#2a1a32'); }
    if (m & 32 && !(m & 6)) { R(g, 13, 12, 3, 4, T[1]); R(g, 13, 12, 3, 1, T[3]); R(g, 13, 12, 1, 4, T[3]); }
    if (m & 64 && !(m & 12)) { R(g, 0, 12, 3, 4, T[1]); R(g, 0, 12, 3, 1, T[3]); }
    if (m & 16 && !(m & 3)) { R(g, 13, 0, 3, 3, T[1]); R(g, 13, 0, 1, 3, T[3]); }
    if (m & 128 && !(m & 9)) { R(g, 0, 0, 3, 3, T[1]); }
  }

  const TAFFY = ['#6d5470', '#8d7088', '#a3849a', '#b698a6', '#cbb0b6'], CINDER = ['#4c4660', '#5f586f', '#716a7e', '#857d8c', '#a098a0'], RUNE = ['#2f6fd0', '#5fb4ff', '#d8f4ff'];
  /** The Red Line's streets: cobbles that were once pretty, and what has melted into them. */
  function paintSticky(g, wx, wy, m) {
    paintStones(g, wx, wy, TAFFY);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, spill = (j) => { const U = X + wob[0][j & 127] * 3 + wob[2][(X + j) & 127] * 2, V = j + wob[1][X & 127] * 3 + wob[3][(X - j) & 127] * 2; return low(U + 40, V + 12) * 0.5 + patch(U + 70, V + 90) * 0.5; }, v = spill(Y), up = spill(Y - 1);
      if (v > 0.7) R(g, x, y, 1, 1, up <= 0.7 ? '#dcbfa8' : v > 0.76 ? '#a07a74' : '#b18c80'); // a spill of syrup, with a skin on it
      else if (rnd2(X, Y) > 0.985) R(g, x, y, 1, 1, ['#d89ab4', '#9fc4b4', '#d9c08a'][(X + Y) % 3]);
    }
    creep(g, m, wx, wy, TAFFY[0], null);
  }
  const cinders = (g, wx, wy) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = wx + x, Y = wy + y, v = patch(X, Y + 20) * 0.5 + fine(X, Y) * 0.5, q = rnd2(X, Y); R(g, x, y, 1, 1, q > 0.965 ? CINDER[4] : q > 0.9 ? CINDER[3] : q < 0.07 ? CINDER[0] : CINDER[v > 0.56 ? 2 : 1]); } };
  function paintYard(g, wx, wy, m) {
    cinders(g, wx, wy);
    const r = rngFrom(hash(`yard${wx},${wy}`));
    if (r() > 0.6) { const x = 2 + ((r() * 10) | 0), y = 3 + ((r() * 9) | 0); R(g, x, y, 4, 2, CINDER[3]); R(g, x, y, 3, 1, CINDER[4]); R(g, x, y + 2, 4, 1, CINDER[0]); }
    if (r() > 0.8) { const x = 3 + ((r() * 9) | 0), y = 4 + ((r() * 8) | 0); R(g, x, y, 3, 1, '#a8603e'); R(g, x + 1, y + 1, 2, 1, '#7d4436'); } // something rusted off something
    creep(g, m, wx, wy, CINDER[0], null);
  }
  /** One track, left to right: two stone rails with blue runes cut in them. Nothing touches them; the cars float. */
  function paintTrack(g, wx, wy) {
    cinders(g, wx, wy);
    const S = PAL.stone;
    for (const x of [1, 9]) { R(g, x, 0, 5, 16, '#5b3f4a'); R(g, x, 0, 5, 1, '#80584f'); R(g, x, 0, 1, 16, '#754f4c'); R(g, x + 5, 1, 1, 15, CINDER[0]); }
    for (const y of [2, 10]) {
      R(g, 0, y, 16, 4, S[1]); R(g, 0, y, 16, 1, S[3]); R(g, 0, y + 3, 16, 1, S[0]); R(g, 0, y + 4, 16, 1, CINDER[0]); R(g, 15, y, 1, 4, S[0]);
      const k = ((wx >> 4) * 3 + y) % 4; R(g, 3, y + 1, 9, 2, RUNE[0]);
      for (const [x, j] of [[[4, 0], [5, 1], [7, 0], [8, 0], [10, 1]], [[4, 1], [6, 0], [7, 1], [9, 0], [10, 0]], [[4, 0], [6, 1], [8, 1], [9, 0], [11, 1]], [[3, 1], [5, 0], [7, 1], [8, 0], [10, 1]]][k]) R(g, x, y + 1 + j, 1, 1, RUNE[2]);
    }
  }

  // the College
  const ASHLAR = ['#80769a', '#a096b6', '#bfb6cc', '#d3ccda', '#ebe5ea'], SLATE = ['#3b2f6b', '#544690', '#7262b2', '#9484d0', '#beb2ea'], SET = ['#a87e58', '#c79c6a', '#dcb780', '#ecd09c', '#fae6bc'];
  /** Square-cut paving, swept. Every fourth slab or so has worn paler. */
  function paintQuadstone(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = Y >> 3, a = (X + (row & 1) * 8) & 127, i = a & 15, j = Y & 7, t = rnd2(a >> 4, row), v = fine(X, Y);
      R(g, x, y, 1, 1, i === 15 || j === 7 ? ASHLAR[1] : i === 0 || j === 0 ? ASHLAR[4] : t > 0.74 ? mix(ASHLAR[3], ASHLAR[4], 0.5) : v > 0.7 ? mix(ASHLAR[3], ASHLAR[2], 0.4) : v < 0.2 && t < 0.4 ? mix(ASHLAR[3], ASHLAR[2], 0.7) : ASHLAR[3]);
    }
    creep(g, m, wx, wy, ASHLAR[0], null);
  }
  /** Sand, poured down a hole and set on the way: a round of stone the wrong colour. */
  function paintPlug(g, wx, wy, m) {
    paintTurf(g, wx, wy, false);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = depth(m, x, y, wx, wy, 12), X = wx + x, Y = wy + y; if (d <= 0) continue;
      const run = (patch(X, Y) * 5 + low(X + 20, Y) * 3 + Y * 0.12) % 1, lit = depth(m, x, y - 1, wx, wy, 12) <= 0;
      R(g, x, y, 1, 1, d < 1.4 ? (lit ? '#6f5560' : SET[0]) : d < 2.6 ? SET[4] : run < 0.14 ? SET[1] : run < 0.26 ? SET[3] : fine(X, Y) > 0.66 ? SET[3] : SET[2]);
    }
  }
  /** Where somebody blew the road up. */
  function paintCrater(g, wx, wy, m, m2) {
    paintPath(g, wx, wy, 0);
    const r = rngFrom(hash(`crater${wx},${wy}`));
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = depth(m, x, y, wx, wy, 12) + (fine(wx + x, wy + y) - 0.5) * 2.4, up = depth(m, x, y - 3, wx, wy, 12);
      const c = d < -1 ? null : d < 1.2 ? PAL.path[4] : d < 3 ? PAL.path[1] : d < 6 ? (up < 3 ? '#4a3148' : '#7a5550') : d < 9 ? '#5a3f4e' : grain(wx + x, wy + y) > 0.6 ? '#4d374c' : '#412e46';
      if (c) R(g, x, y, 1, 1, c); else if (rnd2(wx + x, wy + y) > 0.55) R(g, x, y, 1, 1, PAL.path[1]);
    }
    for (let i = 0; i < 4; i++) { const x = 1 + ((r() * 12) | 0), y = 1 + ((r() * 12) | 0); if (depth(m, x, y, wx, wy, 12) < 4) continue; const c = r() > 0.5 ? ASHLAR : PAL.path; R(g, x, y, 3, 2, c[1]); R(g, x, y, 2, 1, c[3]); R(g, x, y + 2, 3, 1, '#2f2138'); }
    creep(g, m2, wx, wy, PAL.path[0], null);
  }

  const shade = (g, m) => { if (m & 1) { R(g, 0, 0, 16, 4, 'rgba(60,34,80,.30)'); R(g, 0, 4, 16, 2, 'rgba(60,34,80,.14)'); } }; // under a wall
  /** The good carpet, which every spire has: plum, with a small gold figure and a gold edge. */
  function paintCarpet(g, wx, wy, m) {
    const C = ['#4a2a5e', '#63397a', '#734690', '#8a5ca6', '#dcae58'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = (wx + x) & 15, Y = (wy + y) & 15, u = Math.abs(((X + 8) & 15) - 7.5), v = Math.abs(((Y + 8) & 15) - 7.5), d = Math.abs(X - 7.5) + Math.abs(Y - 7.5);
      R(g, x, y, 1, 1, d < 2 ? C[4] : d > 3 && d < 5 ? C[3] : u + v < 2 ? C[3] : (x + y) & 1 && fine(wx + x, wy + y) > 0.6 ? C[1] : C[2]);
    }
    const lay = (x, y, w, hh, c) => R(g, x, y, w, hh, c);
    if (m & 1) { lay(0, 0, 16, 1, C[0]); lay(0, 1, 16, 2, C[1]); lay(0, 3, 16, 1, C[4]); } if (m & 4) { lay(0, 12, 16, 1, C[4]); lay(0, 13, 16, 2, C[1]); lay(0, 15, 16, 1, C[0]); }
    if (m & 8) { const a = m & 1 ? 3 : 0, b = m & 4 ? 13 : 16; lay(0, 0, 1, 16, C[0]); lay(1, 0, 2, 16, C[1]); lay(3, a, 1, b - a, C[4]); } if (m & 2) { const a = m & 1 ? 3 : 0, b = m & 4 ? 13 : 16; lay(15, 0, 1, 16, C[0]); lay(13, 0, 2, 16, C[1]); lay(12, a, 1, b - a, C[4]); }
    for (const [bit, side, x, y] of [[128, 9, 0, 0], [16, 3, 13, 0], [32, 6, 13, 13], [64, 12, 0, 13]]) if (m & bit && !(m & side)) { lay(x, y, 3, 3, C[1]); lay(x ? 12 : 3, y ? 12 : 0, 1, 4, C[4]); lay(x ? 12 : 0, y ? 12 : 3, 4, 1, C[4]); }
  }
  /** Parquet in squares of four blocks, turned about. Worn pale where people walk, which is everywhere. */
  function paintWoodhall(g, wx, wy, m) {
    const B = ['#74493f', '#8c5b45', '#9c6a4a', '#aa7850', '#bb8b5e'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, a = X >> 3, b = Y >> 3, up = (a + b) & 1, i = up ? X & 7 : Y & 7, j = up ? Y & 7 : X & 7, t = rnd2(a * 5 + (i >> 2), b * 7 + up);
      let v = 2.2 + (t - 0.5) * 0.9 + (grain(up ? X * 3 : X, up ? Y : Y * 3) - 0.5) * 1.2 + (patch(X, Y) - 0.5) * 0.7; if ((i & 3) === 3) v = 0.9; if ((i & 3) === 0) v += 0.6; if (j === 7) v = 0.6;
      R(g, x, y, 1, 1, pick4(B, v));
    }
    shade(g, m);
  }
  /** Laboratory tiles. Something has been spilled on them, several times, and it did not all come off. */
  function paintLabfloor(g, wx, wy, m) {
    const L = ['#7d8aa4', '#a4b2c2', '#c0ccd4', '#d4dee0', '#eaf2ee'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = wx + x, Y = wy + y, i = X & 7, j = Y & 7, odd = ((X >> 3) + (Y >> 3)) & 1; R(g, x, y, 1, 1, i === 7 || j === 7 ? L[1] : i === 0 || j === 0 ? L[4] : odd ? (fine(X, Y) > 0.75 ? L[2] : L[3]) : fine(X, Y) > 0.75 ? '#b2c0ca' : L[2]); }
    shade(g, m);
  }

  const DEEP = ['#2e2946', '#454064', '#5c5880', '#746f98', '#9791b8'];
  /** The Conjuration arena: big dark slabs under the College, scored, scorched, and mopped. */
  function paintArena(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = (Y >> 4) & 7, i = (X + (row & 1) * 16) & 31, j = Y & 15, v = patch(X, Y) * 0.6 + grain(X, Y) * 0.4;
      R(g, x, y, 1, 1, i === 31 || j === 15 ? DEEP[0] : i === 0 || j === 0 ? DEEP[3] : v > 0.62 ? mix(DEEP[2], DEEP[3], 0.4) : v < 0.34 ? mix(DEEP[1], DEEP[2], 0.5) : DEEP[2]);
    }
    shade(g, m);
  }

  // the railway
  const HALL = ['#8f7f98', '#c4b4bc', '#dccfcc', '#ece2d8', '#fbf6ea'], IRON = ['#2c5560', '#3f7c80', '#6aa9a2', '#a8d8c8'];
  /** The Station floor: big pale slabs with a dark stone let in at each corner, polished until the roof shows in it. */
  function paintHall(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, u = Math.min(x, 15 - x), v = Math.min(y, 15 - y), odd = ((X >> 4) + (Y >> 4)) & 1, sheen = (X - Y + 256) & 63, t = low(X, Y);
      const gem = (((X + 8) >> 4) + ((Y + 8) >> 4)) & 1 ? 9 : (x < 8 ? x : 15 - x) + (y < 8 ? y : 15 - y);
      let c = odd ? mix(HALL[3], HALL[2], 0.6) : HALL[3];
      if (sheen < 9 || (sheen > 12 && sheen < 15)) c = mix(c, HALL[4], 0.6); else if (t < 0.36) c = mix(c, HALL[1], 0.28);
      if (x === 15 || y === 15) c = mix(HALL[1], HALL[2], 0.45); else if (u === 0 || v === 0) c = mix(c, HALL[4], 0.7);
      if (gem < 3) c = x < 8 && y < 8 ? '#a690b4' : '#937ca6'; else if (gem === 3) c = mix(HALL[1], HALL[2], 0.4);
      R(g, x, y, 1, 1, c);
    }
    shade(g, m);
  }
  /** A platform: worn flags, and where the rails are, a painted line, a pale lip and the drop. */
  function paintPlatform(g, wx, wy, m, m2) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = Y >> 3, a = (X + (row & 1) * 8) & 127, i = a & 15, j = Y & 7, t = rnd2((a >> 4) + 31, row), v = fine(X, Y);
      R(g, x, y, 1, 1, i === 15 || j === 7 ? HALL[1] : i === 0 || j === 0 ? HALL[3] : t > 0.7 ? mix(HALL[2], HALL[3], 0.6) : t < 0.22 ? mix(HALL[2], HALL[1], 0.5) : v > 0.74 ? mix(HALL[2], HALL[1], 0.4) : HALL[2]);
    }
    creep(g, m, wx, wy, HALL[0], null);
    const paint = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) R(g, x + i, y + j, 1, 1, fine(wx + x + i, wy + y + j) > 0.8 ? HALL[2] : (w > h ? j : i) ? '#e8b84c' : '#fbdc84'); };
    if (m2 & 1) { R(g, 0, 0, 16, 3, HALL[4]); R(g, 0, 2, 16, 1, HALL[1]); paint(0, 5, 16, 2); }
    if (m2 & 4) { R(g, 0, 10, 16, 2, HALL[4]); R(g, 0, 12, 16, 4, HALL[0]); R(g, 0, 12, 16, 1, HALL[1]); R(g, 0, 15, 16, 1, '#4b3c58'); for (let x = 0; x < 16; x += 8) R(g, x + 7, 12, 1, 3, '#6c5c7c'); paint(0, 6, 16, 2); }
    if (m2 & 8) { R(g, 0, 0, 2, 16, HALL[4]); R(g, 2, 0, 1, 16, HALL[1]); } if (m2 & 2) { R(g, 14, 0, 2, 16, HALL[4]); R(g, 13, 0, 1, 16, HALL[1]); }
  }
  /** A Station wall: its top where there is more wall below, and its face where there is not. */
  function paintHallWall(g, wx, wy, m) {
    if (m & 4) {
      R(g, 0, 0, 16, 16, '#a596b4'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (fine(wx + x, wy + y) > 0.7) R(g, x, y, 1, 1, '#b1a3be');
      if (!(m & 8)) { R(g, 0, 0, 2, 16, HALL[4]); R(g, 2, 0, 1, 16, '#83739a'); } if (!(m & 2)) { R(g, 14, 0, 2, 16, HALL[1]); R(g, 13, 0, 1, 16, '#83739a'); }
      if (!(m & 1)) { R(g, 0, 0, 16, 2, HALL[4]); R(g, 0, 2, 16, 1, '#83739a'); }
      if (m & 2 && m & 8) { R(g, 0, 8, 16, 2, IRON[1]); R(g, 0, 8, 16, 1, IRON[3]); R(g, 0, 10, 16, 1, IRON[0]); for (const x of [3, 11]) R(g, x, 9, 1, 1, IRON[3]); R(g, 0, 12, 16, 4, HALL[3]); R(g, 0, 12, 16, 1, HALL[4]); for (let x = 1; x < 16; x += 4) R(g, x, 14, 2, 2, HALL[1]); } // the girder, and a row of teeth under it
      return;
    }
    R(g, 0, 0, 16, 16, HALL[3]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (fine(wx + x, wy + y) > 0.72) R(g, x, y, 1, 1, HALL[4]);
    if (!(m & 1)) { R(g, 0, 0, 16, 3, '#a596b4'); R(g, 0, 0, 16, 1, HALL[4]); R(g, 0, 3, 16, 1, '#83739a'); } else R(g, 0, 0, 16, 1, HALL[1]);
    R(g, 0, 10, 16, 1, IRON[0]); R(g, 0, 9, 16, 1, IRON[2]); R(g, 0, 11, 16, 4, IRON[1]); for (let x = 3; x < 16; x += 4) R(g, x, 11, 1, 4, IRON[0]); R(g, 0, 11, 16, 1, IRON[2]); R(g, 0, 15, 16, 1, '#4b3c58');
    if (!(m & 8)) R(g, 0, 3, 1, 12, HALL[4]); if (!(m & 2)) R(g, 15, 3, 1, 12, HALL[0]);
  }
  /** The glass between the piers: green iron, and as much sky as they could get in. */
  function paintHallGlass(g, wx, wy, m, m2) {
    paintHallWall(g, wx, wy, m & ~4);
    const l = !(m2 & 8), r = !(m2 & 2), top = m & 1 ? 1 : 4, bot = 13;
    for (let y = top; y < bot; y++) for (let x = 0; x < 16; x++) {
      const k = Math.min(l ? x : 99, r ? 15 - x : 99), bend = k < 8 ? 8 - Math.sqrt(Math.max(0, 64 - (8 - k) ** 2)) : 0, d = y - top - bend * 0.8;
      if (d < 0 || k < 1) continue;
      const X = wx + x, gl = (X + y * 2) & 31;
      R(g, x, y, 1, 1, d < 1 || k < 2 || y === bot - 1 ? IRON[1] : (X & 7) === 0 || y === top + 6 ? IRON[2] : gl < 5 || gl === 7 ? '#eefaf6' : y < top + 4 ? '#8fc8e2' : y < top + 8 ? '#aedcea' : '#cbeaec');
    }
    R(g, 0, 13, 16, 1, HALL[4]); R(g, 0, 14, 16, 1, HALL[1]);
  }
  const furrows = (g, wx, wy) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = wx + x, Y = wy + y, k = Y & 15, v = fine(X, Y); R(g, x, y, 1, 1, k > 13 || k === 0 ? SOIL[0] : k < 3 ? SOIL[v > 0.5 ? 1 : 0] : k < 11 ? SOIL[v > 0.64 ? 3 : 2] : SOIL[v > 0.7 ? 2 : 1]); } };
  const CABBAGE = ['#2f6a56', '#4c9560', '#7cbf6e', '#b4e08c', '#e6f8c0'], ONION = ['#7d4036', '#b26a38', '#dc9c48', '#f4c878', '#fff0c4'];
  /** One cabbage: a tight pale heart, and the big leaves standing round it. */
  function cabbage(g, cx, cy, q, a = 0) {
    for (let i = 0; i < 6; i++) { const t = a + i * 1.047, x = cx + Math.cos(t) * q * 0.62, y = cy + Math.sin(t) * q * 0.5 + q * 0.12; blob(g, x, y, q * 0.62, q * 0.56, (X, Y, k) => (k > 0.7 ? (Y > cy ? CABBAGE[0] : CABBAGE[1]) : CABBAGE[Y > cy + q * 0.35 ? 1 : 2])); }
    blob(g, cx, cy - q * 0.08, q * 0.66, q * 0.6, (X, Y, k) => (k > 0.8 && X + Y > cx + cy ? CABBAGE[1] : X + Y < cx + cy - q * 0.4 ? CABBAGE[4] : CABBAGE[3]));
    const X = Math.round(cx), Y = Math.round(cy); R(g, X, Y - 1, 1, 3, CABBAGE[2]); if (q > 4) { R(g, X - 2, Y - 1, 2, 1, CABBAGE[2]); R(g, X + 1, Y, 2, 1, CABBAGE[2]); }
  }
  /** One turnip, lying any way up. */
  function turnip(g, cx, cy, q, a = 0) {
    const s = Math.sin(a * 2.3) * 0.7, X = Math.round(cx), Y = Math.round(cy), top = Math.round(cy - q * 0.8);
    for (const [d, n] of [[-2, 3], [0, 5], [2, 4]]) for (let i = 0; i < n; i++) R(g, Math.round(X + d * (0.5 + i * 0.22) + s * i), top - i, i === n - 1 ? 1 : 2, 1, CABBAGE[i > 2 ? 3 : i ? 2 : 1]);
    blob(g, cx, cy, q, q * 0.92, (x, y, k) => (k > 0.74 ? (y > cy ? '#a88aa0' : '#6a3a68') : y < cy - q * 0.12 + s ? (x + y < cx + cy - q * 0.7 ? '#e6a6d2' : '#b45a9c') : x > cx + q * 0.3 ? '#dccad8' : '#fdf4f8')); R(g, X, Math.round(cy + q * 0.9), 1, 2, '#c4aebe');
  }
  /** One onion. `tip` is the dry end of it, when that points up. */
  function onion(g, cx, cy, q, tip) {
    const X = Math.round(cx), Y = Math.round(cy); if (tip) { R(g, X, Math.round(cy - q) - 1, 1, 2, ONION[1]); }
    blob(g, cx, cy, q, q * 0.95, (x, y, k) => (k > 0.66 ? (y > cy || x > cx + 1 ? ONION[0] : ONION[1]) : x + y < cx + cy - q * 0.45 ? ONION[4] : x > cx + q * 0.3 ? ONION[1] : x < cx - q * 0.1 ? ONION[3] : ONION[2]));
  }
  function paintCabbages(g, wx, wy, m) {
    furrows(g, wx, wy); creep(g, m, wx, wy, SOIL[0], SOIL[1]);
    const k = rnd2(wx + 3, wy + 7), q = 5.4 + k * 1.2; blob(g, 9, 11, q, 2.6, () => SOIL[0]); cabbage(g, 7.5, 7.5, q, k * 6);
  }
  function paintOnions(g, wx, wy, m) {
    furrows(g, wx, wy); creep(g, m, wx, wy, SOIL[0], SOIL[1]);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const k = rnd2(wx + i * 5, wy + j * 9 + 2), x = 3 + i * 8, y = 6 + j * 8; if (m && depth(m, x + 1, y, wx, wy) < 2) continue;
      R(g, x - 1, y + 1, 5, 1, SOIL[0]); R(g, x, y - 2, 3, 3, ONION[2]); R(g, x, y - 2, 1, 2, ONION[4]); R(g, x + 2, y - 1, 1, 2, ONION[1]);
      R(g, x + 1, y - 6, 1, 4, '#5fae62'); R(g, x - 1, y - 5 - (k > 0.5 ? 1 : 0), 1, 3, '#8fd47a'); R(g, x, y - 3, 1, 1, '#8fd47a'); R(g, x + 3, y - 5, 1, 2, '#3f8a58'); R(g, x + 2, y - 3, 1, 1, '#3f8a58'); if (k > 0.7) R(g, x + 4, y - 4, 1, 1, '#3f8a58');
    }
  }

  // The candy forest. The moss is sugared, the stream is syrup, and it all wants to be on your boots.
  const MOSS = ['#46988a', '#66b896', '#88d2a4', '#a6e2b2', '#e0fad8'], mossAt = (X, Y) => (rnd2(X * 3, Y + 7) > 0.992 ? '#f6fff2' : MOSS[patch(X, Y) * 0.7 + grain(X, Y) * 0.3 > 0.58 ? 3 : 2]);
  const SYRUP = { SEA: ['#b4622a', '#c67630', '#dd9640', '#f4c46c', '#ffedbc'], EARTH: ['#6b3a4a', '#94565a', '#b8766a', '#d89a80'], turf: MOSS, at: mossAt };
  const SWEETS = [['#f56a9c', '#ffd0e0'], ['#ffb03c', '#ffeab0'], ['#a884f0', '#e6d8ff'], ['#fffaf0', '#ff9cc2'], ['#ff7a62', '#ffd2b0']];
  function paintMoss(g, wx, wy, flowers) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) R(g, x, y, 1, 1, mossAt(wx + x, wy + y));
    const r = rngFrom(hash(`moss${wx},${wy}`));
    for (let i = (r() * 3.2) | 0; i > 0; i--) { const x = 1 + ((r() * 11) | 0), y = 2 + ((r() * 11) | 0); R(g, x, y, 3, 1, MOSS[4]); R(g, x - 1, y + 1, 1, 1, MOSS[1]); R(g, x, y + 1, 3, 1, MOSS[1]); R(g, x + 3, y + 1, 1, 1, MOSS[0]); } // a curl of it
    if (!flowers) return;
    for (const [x, y, tall] of [[2, 1, 1], [10, 3, 0], [5, 8, 0], [11, 8, 1], [1, 11, 0]]) {
      const [c, l] = SWEETS[(r() * SWEETS.length) | 0], X = x + ((r() * 2) | 0), Y = y + ((r() * 2) | 0);
      if (tall) { R(g, X + 1, Y + 4, 1, 3, '#fffaf0'); R(g, X + 2, Y + 6, 2, 1, MOSS[0]); R(g, X, Y, 4, 4, c); for (const [i, j] of [[0, 0], [3, 0], [0, 3], [3, 3]]) R(g, X + i, Y + j, 1, 1, mossAt(wx + X + i, wy + Y + j)); R(g, X + 1, Y, 2, 1, l); R(g, X + 1, Y + 2, 1, 1, l); } // a lolly, wild
      else { R(g, X, Y + 1, 4, 2, c); R(g, X + 1, Y, 2, 1, c); R(g, X + 1, Y, 1, 1, '#ffffff'); R(g, X, Y + 1, 1, 1, l); R(g, X, Y + 3, 4, 1, MOSS[0]); } // a gumdrop
    }
  }

  const SLATEGRASS = ['#4f5a70', '#5f6a80', '#707b90', '#8590a4', '#a8b2c0'], SLATEROCK = ['#3e4459', '#5a6278', '#7c8498', '#a4abba', '#ccd2da'], WORN = ['#8a92a0', '#9ea5b0', '#b0b6be', '#c2c7cc'];
  /** The meadow that Iter gets to by way of mushrooms: grass, but the colour of slate. Trodden, it is paler. */
  function paintSlate(g, wx, wy, m, path) {
    const at = (X, Y) => SLATEGRASS[patch(X, Y) * 0.65 + grain(X, Y) * 0.35 > 0.55 ? 3 : 2];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = wx + x, Y = wy + y, d = path ? (m ? depth(m, x, y, wx, wy) : 9) : -1; R(g, x, y, 1, 1, d <= 0 ? at(X, Y) : d < 1.3 ? SLATEGRASS[1] : pick4(WORN, 1.4 + (patch(X, Y) - 0.5) * 1.6 + (fine(X, Y) - 0.5) * 1.5)); }
    const r = rngFrom(hash(`slate${wx},${wy},${path}`));
    if (path) { if (r() > 0.4) { const x = 5 + ((r() * 5) | 0), y = 5 + ((r() * 5) | 0); R(g, x, y, 2, 1, WORN[3]); R(g, x, y + 1, 2, 1, SLATEGRASS[2]); } return; }
    for (let i = 2 + ((r() * 3) | 0); i > 0; i--) { const x = 1 + ((r() * 12) | 0), y = 3 + ((r() * 10) | 0), c = SLATEGRASS[r() > 0.3 ? 4 : 3]; R(g, x, y - 1, 1, 2, c); R(g, x + 1, y, 1, 2, SLATEGRASS[1]); R(g, x + 2, y - 2, 1, 3, c); R(g, x, y + 1, 1, 1, SLATEGRASS[1]); R(g, x + 2, y + 1, 1, 1, SLATEGRASS[0]); }
  }

  // Seaside.
  const BRINE = ['#2f7dbb', '#3a8cc8', '#5cabd8', '#96d8e2', '#f4fdf6'], BEACH = ['#c79c6c', '#dcb986', '#efd8a8', '#f8e6c0', '#fff6de'], beachAt = (X, Y) => BEACH[patch(X, Y + 60) * 0.5 + grain(X, Y) * 0.5 > 0.56 ? 3 : 2];
  const GRANITE = ['#5c5878', '#8a859f', '#a9a4b8', '#bbb6c6', '#dedae2'], DECK = ['#4f3f50', '#8a7068', '#a98c78', '#bda28a', '#d8c4a6'];
  /** The sea: surf where it meets sand, a line of foam where it meets a wall, and a slow swell. */
  function paintSea(g, wx, wy, m, hard, f) {
    const wash = [0, 1.7, 2.7, 1.3][f];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, d = m ? depth(m, x, y, wx, wy, 9) : 99, e = d - wash;
      const v = patch(X + 20, Y) * 0.6 + grain(X, Y) * 0.4; let c = BRINE[v > 0.52 ? 1 : 0];
      if (d <= 0) c = d < -1.5 ? beachAt(X, Y) : BEACH[1];
      else if (e < 0) c = rnd2(X, Y) > 0.7 ? BRINE[4] : '#cfe6d2'; // going back out
      else if (e < 1.5) c = BRINE[4]; else if (e < 4.4) c = BRINE[3]; else if (e < 8 + grain(X, Y) * 2) c = BRINE[2];
      const w = Math.min(hard & 1 ? y : 99, hard & 4 ? 15 - y : 99, hard & 8 ? x : 99, hard & 2 ? 15 - x : 99), k = rnd2((X + Y * 3 + f * 5) >> 1, 9);
      if (w < 1) c = k > 0.35 ? BRINE[4] : BRINE[3]; else if (w < 2) c = k > 0.6 ? BRINE[3] : BRINE[0]; else if (w < 4) c = mix(BRINE[0], '#2c4a90', 0.3);
      R(g, x, y, 1, 1, c);
    }
    const r = rngFrom(hash(`sea${wx},${wy}`));
    for (let i = 0; i < 2; i++) { // the swell
      const n = 4 + ((r() * 4) | 0), x = 1 + ((r() * (13 - n)) | 0), y = 2 + i * 7 + ((r() * 3) | 0), k = (f + ((r() * 4) | 0)) & 3, Y = y + (k > 1 ? 1 : 0);
      if (k === 3 || (m && Math.min(depth(m, x, Y + 1, wx, wy, 9), depth(m, x + n, Y + 1, wx, wy, 9)) < 10)) continue;
      R(g, x + 1, Y, n - 1, 1, k === 1 ? BRINE[3] : BRINE[2]); R(g, x - 1, Y + 1, 2, 1, BRINE[2]); R(g, x + n, Y + 1, 2, 1, BRINE[2]);
    }
  }
  function paintBeach(g, wx, wy, m, wet) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, ridge = Math.sin(Y * 0.79 + Math.sin(X * 0.098) * 2.2), w = wet ? depth(wet, x, y, wx, wy) + 3 : 99;
      R(g, x, y, 1, 1, w < 5 && rnd2(X, Y) > w / 5 ? BEACH[1] : ridge > 0.86 && low(X, Y) > 0.52 ? BEACH[4] : ridge < -0.9 && low(X, Y) > 0.52 ? mix(BEACH[2], BEACH[1], 0.6) : beachAt(X, Y));
    }
    dust(g, m, wx, wy, sandAt, 4);
  }
  function paintQuay(g, wx, wy, m, m2) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = Y >> 3, a = (X + (row & 1) * 11 + (row & 2) * 3) & 127, n = Math.floor(a / 16), i = a & 15, j = Y & 7, t = rnd2(n + 60, row), v = fine(X, Y);
      R(g, x, y, 1, 1, i === 15 || j === 7 ? GRANITE[grain(X, Y) < 0.3 ? 0 : 1] : i === 0 || j === 0 ? GRANITE[v > 0.4 ? 4 : 3] : v > 0.78 ? GRANITE[3] : v < 0.16 ? GRANITE[1] : GRANITE[t > 0.6 ? 3 : 2]);
      if (grain(X, Y) < 0.2 && (i > 13 || j === 7)) R(g, x, y, 1, 1, '#6a9a86'); // weed, in the joints
    }
    dust(g, m2, wx, wy, beachAt, 5);
    const lip = (x, y, w, h) => { R(g, x, y, w, h, GRANITE[3]); if (w > h) { R(g, x, y, w, 1, GRANITE[4]); R(g, x, y + h - 1, w, 1, GRANITE[1]); R(g, x, y + h, w, 1, GRANITE[0]); R(g, 7, y + 1, 1, h - 1, GRANITE[1]); } else { R(g, x, y, 1, h, GRANITE[4]); R(g, x + w - 1, y, 1, h, GRANITE[1]); R(g, x ? x - 1 : x + w, y, 1, h, GRANITE[0]); R(g, x, y + 7, w, 1, GRANITE[1]); } };
    if (m & 8) lip(0, 0, 5, 16); if (m & 2) lip(11, 0, 5, 16); if (m & 1) lip(0, 0, 16, 5);
  }
  function paintJetty(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, row = Y >> 2, k = Y & 3, v = 2 + (rnd2(row, 5) - 0.4) * 1.3 + (grain(X >> 1, Y * 5) - 0.5) * 1.2;
      R(g, x, y, 1, 1, k === 3 ? DECK[0] : k === 0 ? pick4(DECK, v + 1) : pick4(DECK, Math.max(1, v)));
    }
    for (const [bit, x] of [[8, 0], [2, 12]]) if (m & bit) { R(g, x, 0, 4, 16, DECK[2]); R(g, x, 0, 1, 16, DECK[4]); R(g, x + 3, 0, 1, 16, DECK[0]); if (!(wy & 16)) { R(g, x, 3, 4, 7, DECK[0]); R(g, x, 3, 4, 4, DECK[3]); R(g, x, 3, 4, 1, DECK[4]); R(g, x + 3, 4, 1, 3, DECK[1]); } } // the tops of the piles
    if (m & 1) { R(g, 0, 0, 16, 3, DECK[3]); R(g, 0, 0, 16, 1, DECK[4]); R(g, 0, 3, 16, 1, DECK[0]); }
  }

  // Under the City. Painted in full light: the dark is laid over it afterwards, by darkness().
  const CAVE = ['#241f3a', '#38324f', '#524b69', '#6c6583', '#8e88a2', '#b9b4c6'], TROD = ['#443e5a', '#5b546f', '#6e6781', '#7f7890', '#a19bae'], trodAt = (X, Y) => TROD[patch(X, Y + 30) * 0.45 + grain(X, Y) * 0.35 + fine(X, Y) * 0.2 > 0.57 ? 3 : 2];
  const OLD = ['#35283f', '#54404f', '#6f535c', '#876868', '#b39a94'], PALE = ['#756d88', '#9b93a6', '#bdb5bd', '#d6cfd0', '#efeae4'], TAR = ['#8a2f6a', '#c4568f', '#ee82b4', '#ffb0d0', '#ffe6f1'];
  const STILL = { SEA: ['#1b2148', '#232c5a', '#34457c', '#5d75ac', '#b4c6e6'], EARTH: ['#1d1930', '#38324f', '#524b69', '#6c6583'], turf: TROD, at: trodAt };
  const under = (g, m) => { if (m & 1) { R(g, 0, 0, 16, 3, 'rgba(18,12,40,.42)'); R(g, 0, 3, 16, 2, 'rgba(18,12,40,.22)'); } };
  function paintCavefloor(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) R(g, x, y, 1, 1, trodAt(wx + x, wy + y));
    const r = rngFrom(hash(`cave${wx},${wy}`));
    for (let i = (r() * 3) | 0; i > 0; i--) { const x = 1 + ((r() * 11) | 0), y = 2 + ((r() * 11) | 0), w = 2 + ((r() * 2) | 0); R(g, x, y, w, 1, TROD[4]); R(g, x, y + 1, w, 1, TROD[1]); R(g, x + w, y + 1, 1, 1, TROD[0]); }
    if (r() < 0.12) { const x = 3 + ((r() * 7) | 0), y = 4 + ((r() * 7) | 0); blob(g, x + 2, y + 1, 4, 1.8, (i, j) => (j < y + 1 ? '#4c4f78' : '#8f9cc4')); R(g, x + 1, y, 2, 1, '#d6e0f2'); } // damp
    under(g, m);
  }
  /** Rock from above: dark, with the light catching it where it stops. */
  function paintCaverock(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, d = m ? depth(m, x, y, wx, wy) + 1.5 : 99, v = patch(X, Y) * 0.6 + grain(X, Y) * 0.4;
      R(g, x, y, 1, 1, d < 1.6 ? CAVE[3] : d < 2.8 ? CAVE[2] : d < 5 + fine(X, Y) * 2 ? CAVE[1] : v > 0.6 ? '#2a2542' : v < 0.34 ? '#1e1a31' : CAVE[0]);
    }
  }
  function paintCaveface(g, wx, wy, m) {
    for (let x = 0; x < 16; x++) { const X = wx + x, a = Math.floor((X + wob[0][X & 127] * 2) / 7), i = ((X + Math.round(wob[0][X & 127] * 2)) % 7 + 7) % 7, tone = rnd2(a & 31, 3);
      for (let y = 0; y < 16; y++) { const v = 2.5 + (tone - 0.5) * 1.3 - (i > 4 ? 0.9 : i < 1 ? -0.8 : 0) - (y / 15) * 1.3 + (fine(X, y * 3 + a) - 0.5) * 0.8; R(g, x, y, 1, 1, y < 1 ? CAVE[4] : y < 2 ? CAVE[3] : y > 14 ? CAVE[0] : pick4(CAVE, clamp(v, 0, 4))); } }
    for (let k = 0; k < 2; k++) { const x = Math.floor(rnd2(wx + k, wy + 5) * 14), h = 3 + Math.floor(rnd2(wx, k + 7) * 6); R(g, x, 2, 1, h, CAVE[5]); R(g, x + 1, 2, 1, h + 1, CAVE[1]); } // wet
    if (m & 8) R(g, 0, 0, 2, 16, CAVE[0]); if (m & 2) { R(g, 14, 0, 2, 16, CAVE[0]); }
  }
  const oldBrick = (g, wx, wy, y0, y1, dim, at = 0) => { for (let y = y0; y < y1; y++) for (let x = 0; x < 16; x++) { const Y = wy + y + at, X = wx + x, row = Y >> 2, a = X + (row & 1) * 4, i = a & 7, j = Y & 3, t = rnd2((a >> 3) & 15, row & 31), w = grain(X, Y); R(g, x, y, 1, 1, i === 7 || j === 3 ? OLD[0] : pick4(OLD, clamp((j === 0 ? 3 : 2) + (t > 0.7 ? 0.7 : t < 0.2 ? -0.8 : 0) - dim, 0, 4))); if (w < 0.2 && (j === 3 || i > 5)) R(g, x, y, 1, 1, '#47685e'); } };
  function paintSewerfloor(g, wx, wy, m, edge) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { // laid flat, end on, and always wet
      const X = wx + x, Y = wy + y, wide = ((X >> 4) + (Y >> 4)) & 1, i = X & 15, j = Y & 15, n = wide ? j >> 2 : i >> 2, end = wide ? (i + (n & 1) * 8) & 15 : (j + (n & 1) * 8) & 15, joint = (wide ? j & 3 : i & 3) === 3 || end === 15, t = rnd2((X >> 4) * 4 + n, (Y >> 4) * 4 + (end >> 3) + 40), wet = low(X, Y * 2);
      R(g, x, y, 1, 1, wet > 0.75 ? (joint ? '#8e86a0' : '#b4aec4') : joint ? '#6d5c6c' : t > 0.6 ? '#97858f' : t < 0.2 ? '#836f7d' : '#8d7a87'); // in fours, turned about, and always wet
    }
    under(g, m);
    const kerb = (x, y, w, h) => { R(g, x, y, w, h, '#8b8198'); if (w > h) { R(g, x, y, w, 1, '#bdb4c4'); R(g, x, y + h - 1, w, 1, '#4c435c'); R(g, 7, y, 1, h, '#4c435c'); } else { R(g, x, y, 1, h, '#bdb4c4'); R(g, x + w - 1, y, 1, h, '#4c435c'); R(g, x, y + 7, w, 1, '#4c435c'); } };
    if (edge & 8) kerb(0, 0, 4, 16); if (edge & 2) kerb(12, 0, 4, 16); if (edge & 1) kerb(0, 0, 16, 4); if (edge & 4) kerb(0, 12, 16, 4);
  }
  function paintSewercap(g, wx, wy, m) {
    R(g, 0, 0, 16, 16, '#231b30'); for (let y = 0; y < 16; y += 4) for (let x = ((wy + y) >> 2) & 1 ? 0 : 4; x < 16; x += 8) R(g, x, y, 7, 3, '#2b2139');
    const cope = (x, y, w, h) => { R(g, x, y, w, h, OLD[2]); if (w > h) { R(g, x, y, w, 1, OLD[4]); for (let i = 7; i < x + w; i += 8) R(g, i, y, 1, h, OLD[0]); R(g, x, y + h, w, y ? 0 : 1, '#17111f'); } else { R(g, x, y, 1, h, OLD[4]); for (let j = 7; j < 16; j += 8) R(g, x, j, w, 1, OLD[0]); R(g, x ? x - 1 : x + w, y, 1, h, '#17111f'); } };
    if (m & 8) cope(0, 0, 4, 16); if (m & 2) cope(12, 0, 4, 16); if (m & 1) cope(0, 0, 16, 4); if (m & 4) cope(0, 12, 16, 4);
    for (const [bit, no, x, y] of [[32, 6, 12, 12], [64, 12, 0, 12], [16, 3, 12, 0], [128, 9, 0, 0]]) if (m & bit && !(m & no)) { R(g, x, y, 4, 4, OLD[2]); R(g, x, y, 4, 1, OLD[4]); R(g, x, y, 1, 4, OLD[4]); }
  }
  function paintSewerface(g, wx, wy) {
    oldBrick(g, wx, wy, 0, 16, 0); R(g, 0, 0, 16, 2, OLD[4]); R(g, 0, 2, 16, 1, OLD[0]); R(g, 0, 13, 16, 3, 'rgba(26,16,44,.5)');
    const k = rnd2(wx + 9, wy + 4), x = 2 + Math.floor(k * 11); if (k > 0.35) { R(g, x, 3, 2, 5 + Math.floor(k * 7), '#4f7a68'); R(g, x, 3, 1, 3 + Math.floor(k * 7), '#7fae8c'); R(g, x + 2, 3, 1, 3, '#4f7a68'); } // green, where it runs
    if (k < 0.18) { R(g, x, 6, 6, 3, OLD[0]); R(g, x + 1, 5, 3, 1, OLD[1]); } // a brick or two gone
  }
  /** What the walkways stand over: the far bank of the channel shows, the near one does not. */
  const bank = (g, wx, m) => { if (m & 1) { oldBrick(g, wx, 0, 0, 6, 0.8); R(g, 0, 0, 16, 1, OLD[3]); R(g, 0, 6, 16, 1, '#1d1530'); } for (const [bit, x] of [[8, 0], [2, 14]]) if (m & bit) { R(g, x, 0, 2, 16, OLD[1]); R(g, x ? x - 1 : 2, 0, 1, 16, '#1d1530'); } };
  function paintSewerwater(g, wx, wy, m, _, f) {
    const C = ['#4a4674', '#5b5284', '#8c6ba6', '#d88fbc', '#ffd9e8'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = wx + x, Y = wy + y, v = patch(X + 9, Y) * 0.55 + grain(X, Y) * 0.45; R(g, x, y, 1, 1, C[v > 0.68 ? 2 : v > 0.45 ? 1 : 0]); }
    const r = rngFrom(hash(`sew${wx},${wy}`)); // sugar, on its way somewhere
    for (let i = 0; i < 4; i++) { const n = 3 + ((r() * 5) | 0), y = 2 + i * 4 + ((r() * 2) | 0), x0 = (r() * 16) | 0; for (let k = 0; k < n; k++) R(g, (x0 + k + f * 4) & 15, y, 1, 1, i === 1 && k < 2 ? C[4] : i & 1 ? C[3] : C[2]); }
    if (m & 1) for (let x = 0; x < 16; x++) R(g, x, 7, 1, 1, (x + f * 2 + wx) % 6 < 3 ? C[4] : C[3]); bank(g, wx, m); if (m & 4) R(g, 0, 15, 16, 1, C[3]);
  }
  function paintSewerbed(g, wx, wy, m) {
    oldBrick(g, wx, wy, 0, 16, 1);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = low(wx + x, (wy + y) * 2) * 0.6 + patch(wx + x, wy + y) * 0.4; if (v > 0.64) R(g, x, y, 1, 1, v > 0.72 ? '#c98cb4' : '#8a5f8e'); else if (v < 0.33) R(g, x, y, 1, 1, OLD[0]); }
    const r = rngFrom(hash(`bed${wx},${wy}`)); if (r() < 0.25) { const x = 3 + ((r() * 8) | 0), y = 9 + ((r() * 4) | 0); if (r() < 0.5) { R(g, x, y, 4, 1, '#d8d2da'); R(g, x + 4, y - 1, 2, 3, '#d8d2da'); } else blob(g, x + 1, y, 2, 2, (i, j, k) => (k > 0.4 ? '#e2b04a' : null)); } // a spoon, or a ring
    bank(g, wx, m);
  }
  function paintCliff(g, wx, wy, m) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = wx + x, Y = wy + y, V = Y + wob[1][X & 127] * 1.4, a = Math.floor((X + wob[2][Y & 127] * 3 + Math.floor(V / 11) * 5) / 13), i = (((X + Math.round(wob[2][Y & 127] * 3) + Math.floor(V / 11) * 5) % 13) + 13) % 13, j = ((V % 11) + 11) % 11, t = rnd2(a & 15, Math.floor(V / 11) & 15);
      R(g, x, y, 1, 1, pick4(PALE, clamp(2.6 + (t - 0.5) * 0.9 - (j > 9.4 ? 1.7 : j < 1.3 ? -1.2 : 0) - (i > 11 ? 1.4 : i < 1 ? -0.6 : 0) + (fine(X, Y) - 0.5) * 0.7, 0, 4)));
    }
    const r = rngFrom(hash(`clf${wx},${wy}`)); if (r() < 0.22) { const x = 3 + ((r() * 8) | 0), y = 6 + ((r() * 5) | 0); R(g, x - 1, y + 2, 5, 1, PALE[0]); R(g, x, y, 3, 2, PAL.leaf[2]); R(g, x - 1, y + 1, 1, 1, PAL.leaf[1]); R(g, x, y, 2, 1, PAL.leaf[4]); if (r() < 0.5) R(g, x + 2, y - 1, 1, 1, '#ff9cc2'); } // something has got a grip
    if (m & 1) for (let x = 0; x < 16; x++) { const X = wx + x, n = 4 + Math.round(wob[0][X & 127] + blade[X & 127]); for (let y = 0; y < n; y++) R(g, x, y, 1, 1, turfAt(X, wy + y)); R(g, x, n, 1, 1, PAL.grass[0]); R(g, x, n + 1, 1, 1, PALE[0]); if (X % 5 === 2) R(g, x, n, 1, 2, PAL.grass[1]); }
    if (m & 4) { for (let x = 0; x < 16; x++) { const h = 2 + Math.round((wob[3][(wx + x) & 127] - 1.4) * 0.5 + rnd2((wx + x) >> 2, 8) * 2); R(g, x, 16 - h, 1, h, PALE[1]); R(g, x, 16 - h, 1, 1, PALE[3]); } R(g, 0, 15, 16, 1, PALE[0]); }
    if (m & 8) R(g, 0, m & 1 ? 5 : 0, 1, 16, PALE[4]); if (m & 2) R(g, 14, m & 1 ? 5 : 0, 2, 16, PALE[0]);
  }

  // What has happened to a floor. The floor itself comes round again every eight
  // cells, so these are put down by the cell and never line up.
  const MARKS = {
    sand: { n: 8, odds: 0.2, paint(g, r, k) {
      const x = 3 + ((r() * 8) | 0), y = 4 + ((r() * 7) | 0);
      if (k < 2) { R(g, x, y, 4, 3, '#f7a6a0'); R(g, x + 1, y - 1, 2, 1, '#ffd6cc'); R(g, x + 1, y, 1, 3, '#ffd6cc'); R(g, x + 3, y, 1, 3, '#d87a86'); R(g, x, y + 3, 4, 1, BEACH[0]); } // a shell
      else if (k === 2) { for (const [i, j, w, h] of [[2, 0, 1, 2], [0, 2, 5, 1], [1, 3, 3, 1], [0, 4, 2, 1], [3, 4, 2, 1]]) R(g, x + i, y + j, w, h, '#f08a4c'); R(g, x + 2, y + 2, 1, 1, '#ffd08a'); R(g, x + 1, y + 5, 4, 1, BEACH[0]); } // a starfish
      else if (k < 5) { R(g, x, y, 5, 1, '#4c8a66'); R(g, x + 2, y + 1, 5, 1, '#386e5c'); R(g, x + 1, y + 2, 2, 1, '#4c8a66'); R(g, x + 6, y - 1, 1, 1, '#4c8a66'); } // weed
      else if (k < 7) for (let i = 0; i < 3; i++) { R(g, x + i * 3, y + (i & 1) * 3, 2, 2, BEACH[1]); R(g, x + i * 3, y + (i & 1) * 3, 2, 1, BEACH[0]); } // somebody was here
      else { R(g, x, y, 3, 2, '#b8a8a8'); R(g, x, y, 2, 1, '#e4d8d4'); R(g, x, y + 2, 3, 1, BEACH[0]); }
    } },
    arenafloor: { n: 14, odds: 0.15, paint(g, r, k) {
      const x = 4 + r() * 8, y = 4 + r() * 8;
      if (k < 5) { const a = r() * 3.1, n = 1 + (r() * 3 | 0), len = 4 + r() * 5; for (let q = 0; q < n; q++) for (let i = 0; i < len; i++) { const X = Math.round(x + Math.cos(a) * (i - len / 2) - Math.sin(a) * q * 3), Y = Math.round(y + Math.sin(a) * (i - len / 2) + Math.cos(a) * q * 3); R(g, X, Y, 1, 1, i ? DEEP[1] : DEEP[0]); R(g, X, Y + 1, 1, 1, 'rgba(151,145,184,.45)'); } } // scratches, from something with a grip
      else if (k < 10) { const q = 2.4 + r() * 3.6, w = 1 + r() * 0.5; blob(g, 8, 8, q * w, q * 0.7, (i, j, d) => (d > 0.55 && rnd2(i + k * 9, j) > 0.55 ? null : d > 0.6 ? 'rgba(46,41,70,.4)' : 'rgba(46,41,70,.62)')); } // scorched
      else if (k < 12) for (let i = 0; i < 5; i++) { const a = r() * 6.3, d = r() * 5; R(g, Math.round(8 + Math.cos(a) * d), Math.round(8 + Math.sin(a) * d * 0.7), 1 + (r() * 2 | 0), 1, DEEP[i & 1 ? 3 : 0]); } // chipped
      else { const X = Math.round(x) - 2, Y = Math.round(y) - 2; R(g, X + 1, Y, 1, 5, RUNE[0]); R(g, X, Y + (k & 1), 4, 1, RUNE[1]); R(g, X + 3, Y + 1, 1, 3, RUNE[k & 1 ? 0 : 2]); if (k & 1) R(g, X, Y + 4, 3, 1, RUNE[1]); } // the wards that hold it all in
    } },
    labfloor: { n: 10, odds: 0.22, paint(g, r, k) { // it has been mopped
      const c = ['#8fc4b0', '#c8a4c8', '#d4bc8a', '#6a6478'][k & 3], x = 5 + r() * 6, y = 5 + r() * 6, q = 1.4 + r() * 3.2; g.globalAlpha = 0.5; blob(g, x, y, q, q * 0.7, (i, j, d) => (d > 0.55 ? c : mix(c, '#d4dee0', 0.4))); if (k > 5) R(g, Math.round(x + q + 1), Math.round(y - 1), 1, 1, c); g.globalAlpha = 1;
    } },
  };
  const marked = {};
  function mark(ctx, kind, x, y, dx, dy) {
    const M = MARKS[kind];
    if (!M || rnd2(x * 13 + 5, y * 29 + 3) > M.odds) return;
    const all = marked[kind] || (marked[kind] = Array.from({ length: M.n }, (_, k) => { const c = cvs(16, 16); M.paint(c.getContext('2d'), rngFrom(hash(kind + k)), k); return c; }));
    ctx.drawImage(all[Math.floor(rnd2(y * 17 + 1, x * 23 + 9) * 0.999 * M.n)], dx, dy);
  }

  /**
   * How each kind of ground is painted: paint(g, wx, wy, m, m2, frame). `m`
   * is which neighbours are in `joins`, `m2` which are in `also`.
   */
  const GROUND = {
    grass: { id: 1, paint: (g, wx, wy) => paintTurf(g, wx, wy, false) },
    grass2: { id: 2, paint: (g, wx, wy) => paintTurf(g, wx, wy, true) },
    road: { id: 3, joins: TURF, also: MOSSY, corners: true, paint: (g, wx, wy, m, m2) => { paintPath(g, wx, wy, m); creep(g, m2, wx, wy, PAL.path[0], PAL.path[1], MOSS, mossAt); } },
    cobble: { id: 4, joins: TURF, also: SAND, paint: (g, wx, wy, m, m2) => { paintStones(g, wx, wy, COBBLE); dust(g, m2, wx, wy, sandAt, 5); creep(g, m, wx, wy, COBBLE[0], null); } },
    cobble2: { id: 5, joins: TURF, paint: (g, wx, wy, m) => { paintStones(g, wx, wy, SUGAR); const r = rngFrom(hash(`sug${wx},${wy}`)); for (let i = 0; i < 5; i++) R(g, (r() * 16) | 0, (r() * 16) | 0, 1, 1, i & 1 ? '#ffe9f2' : '#ff9cc2'); creep(g, m, wx, wy, SUGAR[0], null); } },
    brick: { id: 6, joins: TURF, paint: paintBrick },
    water: { id: 7, joins: allBut('water', 'bridge'), also: BRIDGE, frames: 4, paint: paintWater },
    bridge: { id: 8, joins: WATER, paint: paintBridge },
    crops: { id: 9, joins: allBut('crops'), paint: paintCrops },
    wheat: { id: 10, joins: allBut('wheat'), frames: 3, paint: paintWheat },
    darkturf: { id: 11, joins: allBut('darkturf'), paint: paintStain },
    floor: { id: 12, joins: INWALL, paint: boards },
    floor_broken: { id: 13, joins: INWALL, paint: paintBroken },
    hole: { id: 14, joins: INWALL, paint: paintHole },
    rug: { id: 15, joins: allBut('rug'), paint: paintRug },
    mat: { id: 16, joins: CAPS, paint: paintMat },
    wallface: { id: 17, paint: paintWallface },
    wallshelf: { id: 18, paint: paintWallshelf },
    wallcap: { id: 19, joins: allBut('wallcap', 'void'), paint: paintCap },
    rlstreet: { id: 20, joins: TURF, paint: paintSticky },
    yard: { id: 21, joins: TURF, paint: paintYard },
    track: { id: 22, joins: TURF, paint: paintTrack },
    quadstone: { id: 23, joins: TURF, paint: paintQuadstone },
    plug: { id: 24, joins: allBut('plug'), paint: paintPlug },
    carpet: { id: 26, joins: allBut('carpet'), paint: paintCarpet },
    woodhall: { id: 27, joins: INWALL, paint: paintWoodhall },
    labfloor: { id: 28, joins: INWALL, paint: paintLabfloor },
    arenafloor: { id: 29, joins: INWALL, paint: paintArena },
    stationfloor: { id: 30, joins: STATION, paint: paintHall },
    platform: { id: 31, joins: TURF, also: only('track'), paint: paintPlatform },
    wall_station: { id: 32, joins: STATION, paint: paintHallWall },
    stationglass: { id: 33, joins: STATION, also: only('stationglass'), paint: paintHallGlass },
    cabbages: { id: 34, joins: allBut('cabbages'), paint: paintCabbages },
    onions: { id: 35, joins: allBut('onions'), paint: paintOnions },
    candymoss: { id: 36, paint: (g, wx, wy) => paintMoss(g, wx, wy, false) },
    candymoss2: { id: 37, paint: (g, wx, wy) => paintMoss(g, wx, wy, true) },
    syrup: { id: 38, joins: allBut('syrup', 'bridge'), also: BRIDGE, frames: 4, paint: (g, wx, wy, m, m2, f) => paintWater(g, wx, wy, m, m2, f, SYRUP) },
    sea: { id: 39, joins: only('sand'), also: only('quay', 'jetty'), frames: 4, paint: paintSea },
    sand: { id: 40, joins: SAND, also: only('sea'), corners: true, paint: paintBeach },
    quay: { id: 41, joins: only('sea'), also: only('sand', 'road'), paint: paintQuay },
    jetty: { id: 42, joins: only('sea'), paint: paintJetty },
    cavefloor: { id: 43, joins: only('caveface'), paint: paintCavefloor },
    caverock: { id: 44, joins: allBut('caverock', 'void'), paint: paintCaverock },
    caveface: { id: 45, joins: allBut('caveface', 'caverock', 'void'), paint: paintCaveface },
    cavepool: { id: 46, joins: allBut('cavepool'), paint: (g, wx, wy, m) => paintWater(g, wx, wy, m, 0, 0, STILL) },
    sewerfloor: { id: 47, joins: only('sewerface'), also: only('sewerwater', 'sewerbed'), paint: paintSewerfloor },
    sewercap: { id: 48, joins: allBut('sewercap', 'void'), paint: paintSewercap },
    sewerface: { id: 49, paint: paintSewerface },
    sewerwater: { id: 50, joins: allBut('sewerwater', 'sewerbed'), frames: 4, paint: paintSewerwater },
    sewerbed: { id: 51, joins: allBut('sewerbed', 'sewerwater'), paint: paintSewerbed },
    cliffface: { id: 52, joins: allBut('cliffface'), paint: paintCliff },
    specwall: { id: 53, paint: paintSpecwall },
    slategrass: { id: 54, paint: (g, wx, wy) => paintSlate(g, wx, wy, 0, false) },
    slategrass2: { id: 55, joins: only('slategrass'), paint: (g, wx, wy, m) => paintSlate(g, wx, wy, m, true) },
    crater: { id: 25, joins: allBut('crater'), also: TURF, paint: paintCrater },
  };
  if (DEEP_ART) Object.assign(GROUND, DEEP_ART.ground({ R, blob, mix, rnd2, clamp, pick4, patch, grain, fine, low, wob, hash, rngFrom, only, allBut, NAMES, CAVE, paintWater }));
  const kept = new Map();
  function groundTile(kind, x, y, near, frame = 0) {
    const G = GROUND[kind], m = G.joins && near ? maskOf(near, G.joins) : 0;
    let m2 = G.also && near ? maskOf(near, G.also) & (G.corners ? 255 : 15) : 0;
    if (kind === 'bridge' && near && !near(-1, 0)) m2 = 1;
    const key = ((((G.id * 256 + m) * 256 + m2) * 4 + frame) * 8 + (y & 7)) * 8 + (x & 7);
    let c = kept.get(key);
    if (!c) { c = cvs(16, 16); G.paint(c.getContext('2d'), (x & 7) * 16, (y & 7) * 16, m, m2, frame); kept.set(key, c); }
    return c;
  }

  // --------------------------------------------------------------- houses
  // world.js lays a house as rows of roof over two rows of wall. Here the
  // whole house is painted once for its size, a cell wider all round so the
  // eaves and the shade can fall outside it, and each cell shows its part.
  const ROOFS = {
    roof_thatch: { thatch: true, wall: PAL.plaster, beam: PAL.timber },
    roof_drum: { tile: ['#3f3f74', '#565a98', '#6f77b6', '#8d97d0', '#b3bce6'], wall: ['#a78a94', '#d2b08c', '#eccf9f', '#fae6bd'], beam: PAL.timber, dormers: true, patched: ['#8a5a6e', '#b0786c'] },
    roof_store: { tile: ['#24626e', '#2f8a84', '#46aa98', '#6fc8ac', '#a5e3c4'], wall: ['#ab939c', '#dcc7a4', '#f4e6c4', '#fff6de'], beam: ['#3f4a5a', '#4f7470', '#6b9a86', '#9cc4a4'], awning: ['#fff4e0', '#38a08e'] },
    roof_pink: { tile: ['#9a4680', '#c9629a', '#e985b2', '#f8a9c8', '#ffd0de'], wall: ['#c08aa4', '#f0c0c4', '#ffe2dc', '#fff4ec'], beam: ['#8a4a78', '#b86a94', '#e39ab4', '#ffcfd8'], icing: '#fffaf4' },
    roof_mustard: { tile: ['#8a5a3c', '#ba8034', '#dba43f', '#f0c25a', '#fce08c'], wall: ['#ab8f8c', '#e0c49a', '#f6e4b8', '#fff4d6'], beam: ['#5c3a3e', '#8a5a40', '#b4804c', '#d8a866'], icing: '#ffe0a0' },
    roof_faded: { tile: ['#5a4a68', '#75637e', '#8f7b92', '#a893a4', '#c2afb8'], wall: ['#7c6a80', '#a28f98', '#b8a5a6', '#c9b8b2'], beam: ['#4a3a4e', '#665260', '#7f6a72', '#9a868a'], holes: true },
    // the Red Line: sweetshop colours, a long time after
    roof_rl1: { tile: ['#6b4468', '#8e5f82', '#ac7a98', '#c69aae', '#dcbcc4'], wall: ['#8a7084', '#bca3a4', '#d6c0b4', '#e8d8c6'], beam: ['#5a3f5c', '#7d5a74', '#a07c8c', '#c2a2a6'], icing: '#ddd0cc', holes: true },
    roof_rl2: { tile: ['#3f5a68', '#567c80', '#729a94', '#94b5a8', '#bcd2c0'], wall: ['#847684', '#b8a898', '#d2c4aa', '#e6dabe'], beam: ['#5c3f4c', '#805a58', '#a47c6a', '#c6a288'], icing: '#d9d2bc', holes: true },
    roof_ware: { tile: ['#573440', '#83473f', '#a86044', '#c48256', '#dba97a'], wall: ['#5a4a58', '#7d6664', '#967b70', '#ae9484'], beam: ['#46323f', '#65474a', '#83605a', '#a37e70'], sheet: true },
    roof_spire: { spire: true, tile: SLATE, wall: ASHLAR, beam: ASHLAR },
  };
  const WALLS = { wall: 1, wall_window: 1, wall_boarded: 1, wall_shop: 1, wall_ware: 1, door: 1, spirewall: 1, spiredoor: 1, spirewin: 1 };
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
  const chimneyAt = (h) => (h.kind === 'roof_thatch' ? h.w * 16 - 28 : 10);
  const hasChimney = (h) => h.w > 4 && h.kind !== 'roof_faded' && h.kind !== 'roof_ware' && h.kind !== 'roof_spire';
  /** One of the College's: a long hall in pale stone, and out of the middle of it a spire. */
  function paintSpire(c, h) {
    const g = c.getContext('2d', { willReadFrequently: true }), S = ASHLAR, H = SLATE, G = ['#a8742c', '#e2b04a', '#ffe08a'];
    const W = h.w * 16, x0 = 16, y0 = 16, wy = y0 + h.rh * 16, base = wy + h.wh * 16, mid = x0 + W / 2, big = h.w > 5;
    const blocks = (x, y, w, hh, k = 0) => { for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const row = Math.floor(j / 5), a = i + (row & 1) * 5, b = a % 10, t = rnd2(Math.floor(a / 10) + row * 7, row + k); R(g, x + i, y + j, 1, 1, j % 5 === 4 || b === 9 ? S[1] : j % 5 === 0 ? S[3] : t > 0.8 ? S[3] : t < 0.14 ? mix(S[2], S[1], 0.5) : S[2]); } };
    const band = (x, y, w) => { R(g, x, y, w, 3, S[3]); R(g, x, y, w, 1, S[4]); R(g, x, y + 3, w, 1, S[0]); };
    // the walls: courses, a string of small arches under the eaves, a buttress at each end
    blocks(x0, wy - 6, W, base - wy + 6);
    for (let x = x0 + 8; x < x0 + W - 10; x += 8) { R(g, x + 1, wy + 7, 5, 5, S[1]); R(g, x + 2, wy + 6, 3, 1, S[1]); R(g, x + 2, wy + 8, 3, 4, S[0]); }
    band(x0, wy + 12, W);
    for (const x of [x0 - 1, x0 + W - 6]) { blocks(x, wy + 2, 7, base - wy - 2, 3); R(g, x, wy + 2, 1, base - wy - 2, S[4]); R(g, x + 6, wy + 2, 1, base - wy - 2, S[0]); R(g, x, wy + 13, 7, 3, S[4]); R(g, x, wy + 16, 7, 1, S[0]); }
    R(g, x0 - 2, base - 4, W + 4, 4, S[1]); R(g, x0 - 2, base - 4, W + 4, 1, S[4]); R(g, x0 - 2, base - 1, W + 4, 1, S[0]);
    // slates: a run of them between two rows, `half` wide either side at a height
    const slates = (cx, top, end, half) => {
      for (let y = top; y <= end; y++) { const q = Math.round(half(y)); for (let x = -q; x <= q; x++) {
        const row = Math.floor((end - y) / 4), k = (end - y) % 4, a = x + 400 + (row & 1) * 3, t = rnd2(Math.floor(a / 6), row + cx);
        let v = 2.2 - (x / (q + 1)) * 1.25 + (t > 0.8 ? 0.6 : t < 0.15 ? -0.5 : 0) + (k === 0 ? -1.1 : k === 3 ? 0.5 : 0) - (a % 6 === 0 ? 0.5 : 0); if (y === end) v = 0;
        R(g, Math.round(cx) + x, y, 1, 1, pick4(H, v)); } }
    };
    const cone = (cx, top, end, q) => {
      slates(cx, top, end, (y) => q * ((y - top) / (end - top)) ** 1.22 + 0.6);
      const y1 = Math.round(top + (end - top) * 0.55), n = Math.round(q * 0.55 ** 1.22); R(g, cx - n, y1, n * 2 + 1, 1, G[1]); R(g, cx - n, y1, n, 1, G[2]);
      R(g, cx, top - 5, 1, 6, G[0]); R(g, cx - 1, top - 5, 3, 3, G[1]); R(g, cx - 1, top - 5, 1, 1, G[2]); R(g, cx, top - 7, 1, 2, G[2]);
    };
    const lancet = (x, y, w, hh) => { blob(g, x + (w - 1) / 2, y + 2, w / 2 + 0.8, 3.4, () => S[0]); R(g, x - 1, y + 2, w + 2, hh, S[0]); blob(g, x + (w - 1) / 2, y + 2, w / 2, 2.4, () => '#5a78c8'); R(g, x, y + 2, w, hh - 1, '#5a78c8'); R(g, x, y + 2, 1, hh - 2, '#a8d0f4'); R(g, x + w - 1, y + 3, 1, hh - 3, '#e8b45c'); R(g, x - 1, y + hh + 2, w + 2, 1, S[4]); };
    // the tower first, then the hall roof across its foot
    const eave = wy + 3, ridge = Math.round(wy - Math.min(h.rh * 16 * 0.46, 34)), q = clamp(Math.round(W * 0.17), 9, 17), foot = Math.max(30, Math.round(y0 + (ridge - y0) * 0.68));
    blocks(mid - q, foot, q * 2, ridge - foot + 12, 5); R(g, mid - q, foot, 2, ridge - foot + 12, S[4]); for (let k = 0; k < 4; k++) R(g, mid + q - 4 + k, foot, 1, ridge - foot + 12, mix(S[2], S[0], 0.25 + k * 0.2));
    if (ridge - foot > 12) for (const x of q > 12 ? [mid - 8, mid + 4] : [mid - 2]) lancet(x, foot + 6, 4, Math.min(11, ridge - foot - 7));
    slates(mid, ridge, eave, (y) => W / 2 + 4 - Math.max(0, 9 - (y - ridge) * 0.9));
    R(g, x0 + 5, ridge, W - 10, 2, G[1]); R(g, x0 + 5, ridge, W - 10, 1, G[2]); R(g, mid - q, ridge - 1, q * 2, 3, S[1]);
    R(g, x0 - 4, eave, W + 8, 1, H[0]); R(g, x0 - 4, eave - 1, W + 8, 1, H[3]);
    cone(mid, 9, foot + 1, q + 4); R(g, mid - q - 4, foot + 1, q * 2 + 9, 1, H[0]);
    if (big) for (const x of [x0 + 7, x0 + W - 8]) { blocks(x - 5, ridge + 4, 11, eave - ridge - 2, 9); R(g, x - 5, ridge + 4, 1, eave - ridge - 2, S[4]); R(g, x + 5, ridge + 4, 1, eave - ridge - 2, S[0]); R(g, x - 1, ridge + 9, 3, 6, '#3f4a8c'); R(g, x - 1, ridge + 9, 1, 4, '#8fb4ea'); R(g, x - 6, eave - 1, 13, 3, S[3]); R(g, x - 6, eave + 2, 13, 1, S[0]); cone(x, ridge - 14, ridge + 5, 8); }
    selout(c);
    for (let x = x0; x < x0 + W; x++) if (Math.abs(x - x0 - 3) > 4) { g.fillStyle = 'rgba(64,44,110,.34)'; g.fillRect(x, eave + 2, 1, 3); }
    g.globalCompositeOperation = 'destination-over'; R(g, x0 - 2, base, W + 8, 3, SHADOW); R(g, x0 + W, wy + 14, 6, base - wy - 14, SHADOW); g.globalCompositeOperation = 'source-over';
  }
  function paintHouse(c, h) {
    if (ROOFS[h.kind].spire) return paintSpire(c, h);
    const g = c.getContext('2d', { willReadFrequently: true }), r = rngFrom(hash(`house${h.kind}${h.w},${h.rh}`)), K = ROOFS[h.kind];
    const W = h.w * 16, x0 = 16, y0 = 16, wy = y0 + h.rh * 16, base = wy + h.wh * 16, T = K.beam, P = K.wall, S = PAL.stone, H = K.thatch ? PAL.thatch : K.tile;
    // walls: plaster between timbers, on a footing of stones
    R(g, x0, wy - 8, W, base - wy + 8, P[2]);
    for (let y = wy; y < base; y++) for (let x = x0; x < x0 + W; x++) { const v = fine(x, y + 60) * 0.5 + grain(x, y) * 0.5; if (v > 0.63) R(g, x, y, 1, 1, P[3]); else if (v < 0.3) R(g, x, y, 1, 1, mix(P[2], P[1], 0.5)); }
    const beam = (x, y, w, hh) => { R(g, x, y, w, hh, T[2]); if (w > hh) { R(g, x, y, w, 1, T[3]); R(g, x, y + hh - 1, w, 1, T[1]); R(g, x, y + hh, w, 1, P[1]); } else { R(g, x, y, 1, hh, T[3]); R(g, x + w - 1, y, 1, hh, T[1]); R(g, x + w, y, 1, hh, P[1]); } };
    beam(x0, wy + 13, W, 3);
    for (const x of [x0, x0 + W - 3]) beam(x, wy, 3, base - wy);
    for (let k = 2; k < h.w - 1; k += 2) beam(x0 + k * 16 - 1, wy, 2, 13);
    for (let x = x0; x < x0 + W; x += 6) { const w = Math.min(5, x0 + W - x); R(g, x, base - 4, Math.min(6, x0 + W - x), 4, S[0]); R(g, x, base - 4, w, 3, S[r() < 0.5 ? 1 : 2]); R(g, x, base - 4, w, 1, S[2]); }
    const over = K.thatch ? 5 : 4, eave = wy + (K.thatch ? 6 : 5), top = y0 - 3, L = x0 - over, RR = x0 + W + over - 1;
    const inset = (y) => { const n = K.thatch ? 9 : 5; return y < top + n ? Math.round(n - Math.sqrt(Math.max(0, n * n - (top + n - y) ** 2))) : 0; };
    const sag = (x) => (K.thatch ? Math.round(blade[(x * 3) & 127] * 0.8) : 0);
    if (K.thatch) { // combed straw, rounded at the shoulders, thick at the eaves
      for (let x = L; x <= RR; x++) for (let y = top; y <= eave + sag(x); y++) {
        const q = inset(y); if (x < L + q || x > RR - q) continue;
        const lap = (y - top + 60 - Math.round(1.2 * Math.sin(x / 11) + rnd2(x, 7) * 2.6)) % 12, strand = rnd2(x >> (rnd2(x, 3) > 0.6 ? 1 : 0), Math.floor((y + x * 5) / 7));
        let v = 2.75 + (strand - 0.5) * 1.7 - ((x - L) / (RR - L)) * 0.7 - ((y - top) / (eave - top)) * 0.35 + (lap === 0 ? -1.1 : lap === 1 ? 0.7 : lap > 9 ? -0.35 : 0);
        if (y > eave - 3 + sag(x)) v = strand > 0.5 ? 1.2 : 0.5;
        if (x > RR - q - 2) v -= 0.9;
        if (x < L + q + 2 || y < top + 7) v += 0.35;
        R(g, x, y, 1, 1, pick4(H, v));
      }
      for (let x = L + 5; x <= RR - 5; x++) { // the ridge: a rolled cap, pegged down
        R(g, x, top, 1, 6, H[3]); R(g, x, top, 1, 1, H[4]); if (rnd2(x, 1) > 0.55) R(g, x, top + 1, 1, 3, H[4]); R(g, x, top + 5, 1, 2, H[1]);
        const k = (x - L) % 12; if (k < 5) { R(g, x, top + 1 + k, 1, 1, H[1]); R(g, x + 1, top + 5 - k, 1, 1, H[1]); }
      }
    } else if (K.sheet) { // corrugated iron, in sheets that no longer match
      for (let y = top; y <= eave; y++) for (let x = L; x <= RR; x++) {
        const k = (x - L) % 4, sx = Math.floor((x - L) / 20), sy = Math.floor((y - top + (sx & 1) * 5) / 19), lap = (y - top + (sx & 1) * 5) % 19, t = rnd2(sx + 5, sy + h.w), v = 2 + (t - 0.5) * 1.3 + (k === 0 ? 0.9 : k === 2 ? -0.8 : 0) - ((x - L) / (RR - L)) * 0.5 + (lap === 0 ? 0.8 : lap === 18 ? -1.3 : 0);
        const rust = patch(x, y * 1.5) * 0.6 + grain(x, y) * 0.4; R(g, x, y, 1, 1, y > eave - 2 ? H[y === eave ? 0 : 3] : t > 0.8 && rust < 0.55 ? pick4(['#4b4a62', '#6a6a80', '#87889a', '#a5a6b2', '#c6c6cc'], v) : pick4(H, v));
        if (t < 0.1 && lap > 6 && lap < 13 && (x - L) % 20 > 6 && (x - L) % 20 < 15) R(g, x, y, 1, 1, lap === 7 ? H[0] : '#33243a');
      }
      R(g, L, top, RR - L + 1, 3, H[1]); R(g, L, top, RR - L + 1, 1, H[4]);
    } else { // round-ended tiles in courses, each a shade of its own
      for (let y = top; y <= eave; y++) for (let x = L; x <= RR; x++) {
        const q = inset(y); if (x < L + q || x > RR - q) continue;
        const Y = y - top, row = Math.floor(Y / 6), k = Y % 6, a = x - L + (row & 1 ? 4 : 0), i = a % 8, n = Math.floor(a / 8), t = rnd2(n + 31, row + h.w), cut = i === 0 || i === 7 ? 3 : i === 1 || i === 6 ? 4 : 5;
        let v = 2.15 + (t > 0.72 ? 0.7 : t < 0.2 ? -0.5 : 0) - ((x - L) / (RR - L)) * 0.5 - (Y / (eave - top)) * 0.3, col = null;
        if (k > cut) v = 0.4; else if (k === cut) v -= 1; else if (k === 0) v -= 0.8; else if (i < 3 && k === 2) v += 0.9;
        if (K.patched && t > 0.94) col = K.patched[k >= cut ? 0 : 1];
        if (K.holes && t > 0.93) v = k > cut ? 0 : 0.3;
        if (y > eave - 2) { v = y === eave ? 0.3 : 3.4; col = null; }
        R(g, x, y, 1, 1, col || pick4(H, v));
      }
      R(g, L + 4, top, RR - L - 7, 4, H[2]); R(g, L + 4, top, RR - L - 7, 1, H[4]); R(g, L + 4, top + 3, RR - L - 7, 1, H[0]);
      for (let x = L + 9; x < RR - 5; x += 7) R(g, x, top + 1, 1, 2, H[1]);
      if (K.icing) for (let x = L + 1; x < RR; x++) { const n = [2, 3, 4, 4, 3, 2, 1, 1][(x - L) & 7] + ((x - L) % 24 === 10 ? 2 : 0); R(g, x, eave - 1, 1, n + 1, K.icing); R(g, x, eave - 1 + n + 1, 1, 1, mix(K.icing, '#a05a90', 0.4)); }
      if (K.dormers && h.rh > 2) for (const dx of [0.24, 0.62]) {
        const x = Math.round(x0 + W * dx), y = top + 18;
        R(g, x, y + 5, 16, 13, P[2]); R(g, x + 3, y + 7, 10, 9, T[1]); R(g, x + 4, y + 8, 8, 7, '#ffd98a'); R(g, x + 4, y + 8, 8, 2, '#e8a45c'); R(g, x + 7, y + 8, 1, 7, T[1]); R(g, x, y + 17, 16, 1, T[1]);
        for (let k = 0; k < 8; k++) { R(g, x + 7 - k - 1, y + k - 1, 3, 2, H[k & 1 ? 3 : 4]); R(g, x + 8 + k - 1, y + k - 1, 3, 2, H[k & 1 ? 1 : 2]); R(g, x + 8 - k, y + k + 1, k * 2, 1, P[2]); }
        R(g, x + 16, y + 9, 2, 9, H[0]);
      }
    }
    if (hasChimney(h)) {
      const cx = x0 + chimneyAt(h), cy = top - 7;
      R(g, cx, cy, 11, 19, S[1]);
      for (let j = 0; j < 5; j++) for (let i = j % 2 ? -2 : 0; i < 11; i += 5) { const a = Math.max(0, i), b = Math.min(11, i + 4); R(g, cx + a, cy + 3 + j * 3, b - a, 2, S[r() < 0.4 ? 1 : 2]); }
      R(g, cx + 9, cy, 2, 19, S[0]); R(g, cx - 1, cy, 13, 3, S[2]); R(g, cx - 1, cy, 13, 1, S[3]); R(g, cx + 2, cy, 7, 1, S[0]);
      R(g, cx - 1, cy + 19, 13, 1, H[0]);
    }
    selout(c);
    // the shade under the eaves, and what the house throws on the ground
    g.fillStyle = 'rgba(120,62,96,.32)';
    for (let x = x0; x < x0 + W; x++) if (!K.icing) g.fillRect(x, eave + 2 + sag(x), 1, 4);
    if (K.awning) { // a striped awning along the front
      const ay = wy + 6;
      for (let x = x0 + 1; x < x0 + W - 1; x++) { const k = ((x - x0 - 1) >> 3) & 1, i = (x - x0 - 1) & 7, n = i === 0 || i === 7 ? 9 : 10, a = K.awning[k]; R(g, x, ay, 1, n, a); R(g, x, ay, 1, 1, mix(a, '#ffffff', 0.4)); R(g, x, ay + 7, 1, n - 7, mix(a, '#4a3a80', 0.22)); R(g, x, ay + n, 1, 1, mix(a, '#3a2560', 0.6)); }
    }
    g.globalCompositeOperation = 'destination-over';
    R(g, x0 - 1, base, W + 6, 3, SHADOW); R(g, x0 + W, wy + 14, 6, base - wy - 14, SHADOW);
    g.globalCompositeOperation = 'source-over';
  }
  const snowHouses = new Map();
  function snowHouse(h) { // the upper roof under snow, sliding toward the eaves
    const from = houseArt(h);
    if (!snowHouses.has(from)) {
      const c = cvs(from.width, from.height), g = c.getContext('2d'), a = from.getContext('2d').getImageData(0, 0, from.width, from.height).data; g.drawImage(from, 0, 0);
      const cx = hasChimney(h) ? 16 + chimneyAt(h) : -99, end = 16 + h.rh * 16 * 0.62;
      if (ROOFS[h.kind].spire) { // it slides off a spire, and stays on whatever is left
        for (let x = 0; x < from.width; x++) for (let y = 0, run = 0; y < 16 + h.rh * 16; y++) { const on = a[(y * from.width + x) * 4 + 3] > 200; run = on ? run + 1 : 0; const n = 4 + wob[0][(x * 3) & 127] * 1.3; if (run > 1 && run < n) R(g, x, y, 1, 1, run > n - 2 ? '#a9b9de' : run > n - 4 ? '#dfe7f6' : '#ffffff'); }
      } else for (let x = 12; x < from.width - 11; x++) { const low = end + wob[1][(x * 2) & 127] * 3 + blade[x & 127] * 2; for (let y = 12; y < low; y++) if (!(x >= cx - 2 && x < cx + 13 && y < 28) && a[(y * from.width + x) * 4 + 3] > 200) R(g, x, y, 1, 1, y > low - 2 ? '#b4c3e2' : y > low - 4 ? '#dfe7f6' : grain(x, y) > 0.62 ? '#ffffff' : '#f1f5fc'); }
      snowHouses.set(from, c);
    }
    return snowHouses.get(from);
  }
  const houseNow = (h) => (sky.kind === 'snow' && sky.amount > 0.3 ? snowHouse(h) : houseArt(h));
  /** What is set into a wall: the door, a window, a shop front. `h` is the house, counted from this cell. */
  function fitting(ctx, g, h, dx, dy) {
    if (g === 'wall_ware') { const k = rnd2(h.x + 40, h.y + h.w), f = fits['ware' + (k > 0.72 ? 1 : k > 0.4 ? 2 : 0)], cut = h.y + h.rh === 0 ? 10 : 0; ctx.drawImage(f, 0, cut, 16, 16 - cut, dx, dy + cut, 16, 16 - cut); return; }
    const f = g === 'door' ? fits.door : g === 'spiredoor' ? fits.spiredoor : g === 'spirewin' ? fits.spirewin : g === 'wall_window' ? (h.kind === 'roof_thatch' ? fits.window : fits.citywindow) : g === 'wall_boarded' && -h.x & 1 ? fits.boarded : g === 'wall_shop' ? fits.shop : null;
    if (f) ctx.drawImage(f, dx, dy);
  }
  const bodies = new Map(), built = new WeakMap();
  /** A house without the shade it throws, which stays on the ground. */
  function houseBody(h) {
    const from = houseNow(h);
    if (!bodies.has(from)) {
      const c = cvs(from.width, from.height), g = c.getContext('2d'), im = from.getContext('2d').getImageData(0, 0, from.width, from.height);
      for (let i = 3; i < im.data.length; i += 4) if (im.data[i] < 250) im.data[i] = 0;
      g.putImageData(im, 0, 0); bodies.set(from, c);
    }
    return bodies.get(from);
  }
  /** The houses of a map as things that stand on it. The ground has them too, but engine.js draws these again in
      order with the people and the bushes, so whatever is behind a house is behind it. `y` is where it stands:
      a little short of its own bottom edge, so that somebody in the doorway is in front. */
  function buildings(m) {
    if (built.has(m)) return built.get(m);
    const list = [], g = (x, y) => (m.cells[y] && m.cells[y][x] ? m.cells[y][x].g : '');
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const k = g(x, y); if (!ROOFS[k] || g(x - 1, y) === k || g(x, y - 1) === k) continue;
      const h = houseAt((i, j) => (m.cells[y + j] || [])[x + i], 0, 0), set = [];
      for (let j = h.rh; j < h.rh + h.wh; j++) for (let i = 0; i < h.w; i++) set.push([i, j, g(x + i, y + j)]);
      list.push({ x: (x - 1) * 16, top: (y - 1) * 16, w: (h.w + 2) * 16, h: (h.rh + h.wh + 2) * 16, y: (y + h.rh + h.wh - 1) * 16 + 8, draw(ctx, cx, cy) {
        ctx.drawImage(houseBody(h), (x - 1) * 16 - cx, (y - 1) * 16 - cy);
        for (const [i, j, w] of set) fitting(ctx, w, { ...h, x: -i, y: -j }, (x + i) * 16 - cx, (y + j) * 16 - cy);
      } });
    }
    built.set(m, list);
    return list;
  }
  function houseCell(ctx, h, i, j, dx, dy) { ctx.drawImage(houseNow(h), (i - h.x + 1) * 16, (j - h.y + 1) * 16, 16, 16, dx, dy, 16, 16); }
  function tile(name, w, hh, fn) {
    const c = cvs(w, hh), g = c.getContext('2d', { willReadFrequently: true });
    fn(g, rngFrom(hash(name)));
    art[name] = c;
  }

  // What drawOver was last told, for the ground, the props and fights, which are not told themselves.
  const sky = { hour: 12, kind: '', amount: 0, roofed: false, home: [], map: null };
  /** Which way and how far things throw a shadow: longer near dawn and dusk, west in the morning and east in the evening. 0 is none. */
  function slant() {
    const h = sky.hour; if (sky.roofed) return 0;
    if (sky.kind === 'rain' || sky.kind === 'storm' || sky.kind === 'snow') return 0;
    if (h >= 6.4 && h < 10.4) return h < 7.6 ? -3 : h < 9 ? -2 : -1;
    if (h >= 15 && h < 19.2) return h > 17.8 ? 3 : h > 16.4 ? 2 : 1;
    return 0;
  }
  const LONG = { tree: 1, squirreltree: 1, bush: 1, lamp: 1, sign: 1, pylon: 1, hay: 1, barrel: 1, crate: 1, reeds: 1, rick: 1, rickgoose: 1, meetingbell: 1, postbox: 1, onionrack: 1, candytree: 1, candytree2: 1, candybush: 1, sourtree: 1, sweettree: 1, minttree: 1, salttree: 1, buttertree: 1, pails: 1, potplant: 1, beacon: 1, bathingcart: 1, icecart: 1, fishrack: 1 };
  const cast = new WeakMap(), white = new WeakMap();
  /** The same picture with its long shadow on the ground beside it. Wider by the same on both sides, so it stands where it did. */
  function withShadow(c, n) {
    let set = cast.get(c); if (!set) cast.set(c, set = {});
    if (set[n]) return set[n];
    const w = c.width, hh = c.height, pad = Math.ceil(hh * 0.3 * Math.abs(n)) + 2, o = cvs(w + pad * 2, hh), g = o.getContext('2d'), a = c.getContext('2d').getImageData(0, 0, w, hh).data, seen = new Set();
    for (let y = 0; y < hh - 2; y++) { const up = hh - 3 - y, sx = Math.round(up * 0.3 * n), sy = hh - 3 - Math.round(up * 0.22); for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 200) { const k = sy * 4096 + x + pad + sx; if (!seen.has(k)) { seen.add(k); R(g, x + pad + sx, sy, 1, 1, 'rgba(52,40,104,.22)'); } } }
    g.drawImage(c, pad, 0);
    return (set[n] = o);
  }
  /** The same picture with snow lying on whatever faces up: a thin cap with a blue edge, so the thing still shows its shape. */
  function snowed(c) {
    if (white.has(c)) return white.get(c);
    const w = c.width, hh = c.height, o = cvs(w, hh), g = o.getContext('2d'), a = c.getContext('2d').getImageData(0, 0, w, hh).data;
    g.drawImage(c, 0, 0);
    const on = (x, y) => x >= 0 && x < w && y >= 0 && y < hh && a[(y * w + x) * 4 + 3] > 200, deep = hh > 24 ? 3 : 2;
    for (let x = 0; x < w; x++) {
      let y = 0; while (y < hh && !on(x, y)) y++;
      if (y > hh - 5) continue;
      const n = deep + Math.round(wob[0][(x * 3) & 127] * 0.5);
      if (on(x, y)) R(g, x, y, 1, 1, '#8798c4'); // the outline goes cold where snow sits on it
      for (let k = 1; k <= n; k++) if (on(x, y + k)) R(g, x, y + k, 1, 1, k === n ? '#9fb0d8' : k === 1 ? '#ffffff' : '#d9e4f6');
    }
    white.set(c, o);
    return o;
  }
  let fenceRun = 0;   // which sides the fence in the last cell drawn joins; propAt is asked for the same cell next
  const fences = []; // by which sides they join: N 1, E 2, S 4, W 8
  const vary = {};   // name -> [variant][frame]
  const fits = {};   // what goes in a wall: see houseCell
  function fit(name, fn) { const c = cvs(16, 16); fn(c.getContext('2d')); fits[name] = c; }
  /** The picture of a standing thing at a cell: which of its kind it is, how the wind has it, and what the hour and the sky do to it. */
  function propAt(name, x, y, t) {
    let c = pose(name, x, y, t);
    if (!c) return c;
    if (sky.kind === 'snow' && sky.amount > 0.3 && OUT[name]) c = snowed(c);
    const n = LONG[name] ? slant() : 0;
    return n && c.width !== 32 ? withShadow(c, n) : c;
  }
  const MOVES = { campfire: 130, candles: 240, cargocar: 620, cabbagecar: 620, turnipcar: 620, cabbagehalf: 620, chaincar: 620, onioncar: 620, coach: 700, departures: 850, departuresall: 850, gooseswim: 900, whaleback: 1500, netfloats: 900, rowboat: 900, trolley: 700, pails: 520, ropelamp: 1300, glowshrooms: 1100, floorcrack: 640, drainpipe: 420, stove: 240, tortoisebox: 1900, goosesleep: 1500, squirrels: 1100, horse: 1300, horsescar: 1700, floatstone: 420, flyingbook: 190, cauldron: 260, furnace: 170, glassbox: 1100, tubes: 110, hearth: 120, hearthplain: 120, runecouch: 1500, writingdesk: 420, wardline: 300, snarfabed: 380, lensdrawer: 700, radeck: 260 }; // the ones that move, and how long each picture is up
  const OUT = { ...LONG, tent: 1, handcart: 1, well: 1, tallfence: 1, log: 1, packs: 1, awning_butcher: 1, feasttable: 1, fence: 1, board: 1, stall: 1, nest: 1, nestempty: 1, leafheap: 1, archway: 1, fallenbeam: 1, bobsbones: 1, cliphedge: 1, hedgeladder: 1, snowman: 1, stallsquash: 1, oldchair: 1, chairaway: 1, ropeheap: 1, palering: 1, stumpbare: 1, bellpost: 1, rickdent: 1, cabbageheap: 1, turnipheap: 1, luggage: 1, scales: 1, candyhedge: 1, stump: 1, bollard: 1, lobsterpots: 1, sandbarrels: 1, cavemouth: 1, spoil: 1, mugstall: 1, deckchair: 1, buffer: 1, bufferrope: 1, rowboat: 1, piano: 1, dustsheet: 1, tablecar: 1, yardcar: 1 };
  function pose(name, x, y, t) {
    if (name === 'fence') return fences[fenceRun] || art.fence;
    if (name === 'stall' && vary.stallshut && (sky.hour >= 20.5 || sky.hour < 6.5)) return vary.stallshut[0][0];
    if (name === 'lamp' && art.lampout && lampsAt(sky.hour) === 0) return art.lampout; // Posy and Bess put them out in the morning
    if (MOVES[name] && vary[name]) return vary[name][still ? 0 : Math.floor(t / MOVES[name] + rnd2(x * 7, y * 5 + x) * vary[name].length) % vary[name].length];
    const v = vary[name];
    if (!v) return art[name];
    const k = hash(`${x},${y}`), frames = v[k % v.length];
    if (still || frames.length < 2) return frames[0];
    const gust = sky.kind === 'wind' || sky.kind === 'storm' ? 1 + sky.amount * 2.2 : 1;
    return frames[Math.sin((t * gust) / 900 + x * 0.55 + y * 0.3) + 0.35 * Math.sin((t * gust) / 370 + (k & 7)) > 0.55 - (gust - 1) * 0.2 ? 1 : 0];
  }

  function buildArt() {
    makeWeather();
    // one plain picture of every ground, for anything that asks for it by name
    for (const k of Object.keys(GROUND)) if (k !== 'water') art[k] = groundTile(k, 1, 1, null);
    for (let f = 0; f < 3; f++) art['water' + f] = groundTile('water', 1, 1, null, f);
    tile('void', 16, 16, (g) => R(g, 0, 0, 16, 16, '#1c1228'));
    for (const k of Object.keys(ROOFS)) tile(k, 16, 16, (g) => g.drawImage(houseArt({ kind: k, w: 4, rh: 2, wh: 2 }), 32, 24, 16, 16, 0, 0, 16, 16));
    const plainWall = (g) => g.drawImage(houseArt({ kind: 'roof_thatch', w: 4, rh: 2, wh: 2 }), 40, 64, 16, 16, 0, 0, 16, 16);
    tile('wall', 16, 16, plainWall);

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

    fit('spirewin', (g) => { // tall and pointed, in coloured glass
      const S = ASHLAR; blob(g, 7.5, 4, 4.6, 4.6, () => S[0]); R(g, 3, 4, 10, 9, S[0]); R(g, 3, 4, 1, 9, S[1]);
      blob(g, 7.5, 4.4, 3.2, 3.6, () => '#5a78c8'); R(g, 5, 4, 6, 8, '#5a78c8');
      for (const [x, y, w, hh, col] of [[5, 5, 2, 3, '#8fc4f0'], [9, 5, 2, 3, '#e8b45c'], [5, 9, 2, 3, '#e07a98'], [9, 9, 2, 3, '#7cc8a8'], [6, 2, 3, 2, '#f6e0a0']]) R(g, x, y, w, hh, col);
      R(g, 7, 1, 1, 11, S[0]); R(g, 5, 8, 6, 1, S[0]); R(g, 2, 13, 12, 1, S[4]); R(g, 2, 14, 12, 1, S[1]);
    });
    fit('spiredoor', (g) => { // two leaves, iron straps, and a step worn in the middle
      const S = ASHLAR, D = ['#4a2f4a', '#6d4456', '#8e5c5c', '#b07c68'];
      blob(g, 7.5, 5.5, 7, 6.4, () => S[4]); R(g, 1, 5, 14, 9, S[4]); R(g, 14, 5, 1, 9, S[1]); blob(g, 7.5, 6, 5.6, 5.4, () => D[0]); R(g, 2, 6, 12, 8, D[0]);
      blob(g, 7.5, 6.4, 4.6, 4.6, () => D[1]); R(g, 3, 6, 10, 8, D[1]); for (const x of [4, 6, 9, 11]) R(g, x, 4, 1, 10, D[2]); R(g, 7, 2, 1, 12, D[0]); for (const y of [6, 11]) { R(g, 3, y, 4, 1, '#e2b04a'); R(g, 8, y, 5, 1, '#e2b04a'); }
      R(g, 6, 9, 1, 1, '#ffe08a'); R(g, 8, 9, 1, 1, '#ffe08a'); R(g, 0, 14, 16, 2, S[3]); R(g, 0, 14, 16, 1, S[4]); R(g, 5, 15, 6, 1, S[2]);
    });
    { const plain = (g) => g.drawImage(houseArt({ kind: 'roof_spire', w: 6, rh: 3, wh: 2 }), 40, 80, 16, 16, 0, 0, 16, 16); tile('spirewall', 16, 16, plain); for (const k of ['spiredoor', 'spirewin']) tile(k, 16, 16, (g) => { plain(g); g.drawImage(fits[k], 0, 0); }); }

    // standing things
    const leaf = (x, y, k, cx, cy) => (k > 0.86 ? '#28603a' : (x - cx) + (y - cy) > 3 ? '#2f7a3d' : (x - cx) + (y - cy) < -6 ? '#62b064' : '#3f8f4a');
    fit('citywindow', (g) => { // tall and round-headed, with a sweet-striped sill
      const T = PAL.timber;
      blob(g, 7.5, 5, 5.6, 5.6, () => T[1]); R(g, 2, 5, 12, 6, T[1]); R(g, 2, 5, 1, 6, T[3]);
      blob(g, 7.5, 5, 4, 4, () => '#6fb4d8'); R(g, 4, 5, 8, 6, '#7ec4dc'); R(g, 5, 4, 2, 3, '#d9f6f4'); R(g, 9, 7, 2, 2, '#d9f6f4'); R(g, 7, 1, 1, 10, T[2]); R(g, 4, 6, 8, 1, T[2]);
      for (let x = 1; x < 15; x++) R(g, x, 11, 1, 2, (x >> 1) & 1 ? '#fff6ea' : '#f58aa8'); R(g, 1, 13, 14, 1, '#a65c80');
    });
    fit('boarded', (g) => {
      R(g, 2, 2, 12, 11, '#3b2a44'); R(g, 2, 2, 12, 1, '#665260'); R(g, 2, 2, 1, 11, '#665260');
      for (const [y, k] of [[3, 0], [7, 1], [10, 0]]) for (let x = 0; x < 16; x++) { const e = y + Math.round((k ? x : 15 - x) / 8); R(g, x, e, 1, 2, x % 7 === 3 ? '#7a5c54' : '#9c7a64'); R(g, x, e, 1, 1, '#bb9a7c'); }
    });
    fit('shop', (g) => { // a shop window with a light on in it, and something on the sill
      const T = ['#5a3f5c', '#7d5a74', '#a07c8c', '#c2a2a6'];
      R(g, 0, 1, 16, 12, T[1]); R(g, 0, 1, 16, 1, T[3]); R(g, 0, 12, 16, 1, T[0]); R(g, 1, 3, 14, 8, '#ffd98a'); R(g, 1, 3, 14, 2, '#e8a45c'); R(g, 3, 5, 5, 3, '#fff2c0');
      R(g, 1, 7, 14, 1, '#b5764c'); for (const [x, c] of [[2, '#d9785f'], [5, '#c08a4a'], [9, '#b96a86'], [12, '#c08a4a']]) { R(g, x, 5, 2, 2, c); R(g, x, 9, 3, 2, mix(c, '#fff0c0', 0.3)); }
      R(g, 8, 3, 1, 8, T[2]); R(g, 0, 13, 16, 1, T[2]);
    });
    for (const n of [0, 1, 2]) fit('ware' + n, (g) => { // boards, some of them not there
      for (let x = 0; x < 16; x += 4) { R(g, x, 0, 3, 14, x & 4 ? '#8c7068' : '#96796e'); R(g, x + 3, 0, 1, 14, '#5f4a53'); R(g, x, 0, 1, 14, '#a98e82'); }
      if (n === 1) { R(g, 4, 3, 7, 9, '#2b1f38'); R(g, 4, 3, 3, 2, '#8c7068'); R(g, 8, 10, 3, 2, '#96796e'); R(g, 7, 3, 1, 9, '#3d2d48'); R(g, 4, 5, 3, 1, '#c0a690'); R(g, 8, 10, 3, 1, '#c0a690'); } // two boards broken off
      if (n === 2) { R(g, 8, 5, 3, 1, '#c0a690'); R(g, 8, 6, 3, 1, '#4a3a4a'); R(g, 1, 9, 1, 2, '#4a3a4a'); R(g, 13, 3, 1, 2, '#4a3a4a'); }
      R(g, 0, 13, 16, 1, '#57434e');
    });
    tile('wall_shop', 16, 16, (g) => { plainWall(g); g.drawImage(fits.shop, 0, 0); });
    tile('wall_ware', 16, 16, (g) => { plainWall(g); g.drawImage(fits.ware1, 0, 0); });
    tile('wall_window', 16, 16, (g) => { plainWall(g); g.drawImage(fits.window, 0, 0); });
    tile('wall_boarded', 16, 16, (g) => { plainWall(g); g.drawImage(fits.boarded, 0, 0); });
    tile('door', 16, 16, (g) => { plainWall(g); g.drawImage(fits.door, 0, 0); });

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
    // Wood, in one hand: a lit top edge, a dark foot, and grain.
    const T = PAL.timber, wood = (g, x, y, w, hh) => { R(g, x, y, w, hh, T[2]); R(g, x, y, w, 1, T[3]); if (hh > 2) R(g, x, y + hh - 1, w, 1, T[1]); };
    const post = (g, x, y, w, hh) => { R(g, x, y, w, hh, T[2]); R(g, x, y, 1, hh, T[3]); R(g, x + w - 1, y, 1, hh, T[1]); };
    for (const [name, on] of [['lamp', 1], ['lampout', 0]]) sprite(name, 18, 36, (g) => {
      const I = ['#3d3560', '#5a5288', '#8179ae'];
      R(g, 8, 14, 2, 18, I[1]); R(g, 8, 14, 1, 18, I[2]); R(g, 6, 32, 6, 2, I[1]); R(g, 7, 30, 4, 2, I[1]); R(g, 6, 32, 6, 1, I[2]); R(g, 7, 15, 4, 1, I[0]); R(g, 7, 23, 4, 1, I[0]);
      R(g, 5, 5, 8, 9, on ? '#ffe08a' : '#a9bccc'); R(g, 6, 6, 3, 5, on ? '#fffbe0' : '#dcebf2'); R(g, 11, 5, 2, 9, on ? '#f7b95c' : '#7f94aa'); if (!on) R(g, 8, 10, 2, 3, '#5a5288'); R(g, 5, 13, 8, 1, I[0]); R(g, 4, 3, 10, 2, I[1]); R(g, 4, 3, 10, 1, I[2]); R(g, 6, 1, 6, 2, I[1]); R(g, 6, 1, 3, 1, I[2]);
    }, [10, 33, 7, 2]);
    sprite('sign', 18, 20, (g) => {
      post(g, 8, 11, 3, 8); wood(g, 2, 2, 14, 9); R(g, 3, 3, 12, 7, '#e8bf80'); R(g, 3, 3, 12, 1, '#fbe0a8'); R(g, 3, 9, 12, 1, '#c08c58');
      for (const [x, y, w] of [[5, 5, 8], [5, 7, 5]]) R(g, x, y, w, 1, T[1]); R(g, 3, 4, 1, 1, T[0]); R(g, 14, 4, 1, 1, T[0]);
    }, [10, 18, 6, 1.8]);
    { // the Board: the best-loved bit of carpentry in the square
      const c = sprite('board', 32, 40, (g) => {
        post(g, 3, 12, 3, 27); post(g, 26, 12, 3, 27); wood(g, 2, 9, 28, 23); R(g, 4, 11, 24, 19, '#c99a6a'); R(g, 4, 11, 24, 1, T[1]); R(g, 4, 11, 1, 19, T[1]);
        for (const [x, y] of [[8, 14], [18, 27], [25, 21], [12, 25]]) R(g, x, y, 1, 1, '#a97a52');
        for (let y = 0; y < 7; y++) { const w = 18 + y * 2; R(g, 16 - w / 2, 2 + y, w, 1, y % 3 === 2 ? '#a8405e' : y % 3 ? '#d9607c' : '#f0899a'); } R(g, 7, 1, 18, 1, '#ffb3b8'); R(g, 1, 9, 30, 1, '#7c3358');
        const paper = (x, y, w, hh, col, pin) => { R(g, x + 1, y + 1, w, hh, 'rgba(84,40,72,.4)'); R(g, x, y, w, hh, col); R(g, x, y + hh - 1, w, 1, mix(col, '#a06a80', 0.3)); for (let k = 3; k < hh - 1; k += 2) R(g, x + 1, y + k, w - 2 - (k % 3), 1, mix(col, '#5a4070', 0.5)); R(g, x + (w >> 1), y, 1, 1, pin); };
        paper(6, 13, 6, 8, '#fff3cf', '#e0483e'); paper(13, 12, 6, 7, '#ffffff', '#3f8fd0'); paper(20, 13, 7, 9, '#ffc4d8', '#e0483e'); paper(12, 21, 7, 8, '#fff3cf', '#46a878'); paper(6, 23, 5, 6, '#ffe58a', '#e0483e'); paper(21, 24, 6, 5, '#cfeee0', '#8a5ac0');
      });
      pool(c, 17, 38, 15, 1.9);
    }
    sprite('barrel', 18, 20, (g) => {
      for (let y = 3; y < 18; y++) { const w = y < 5 || y > 15 ? 10 : 12, x = 9 - w / 2; R(g, x, y, w, 1, T[2]); R(g, x, y, 3, 1, T[3]); R(g, x + w - 3, y, 3, 1, T[1]); }
      for (const y of [6, 13]) { R(g, 3, y, 12, 2, '#7a7498'); R(g, 4, y, 3, 1, '#b5aec8'); R(g, 12, y, 3, 2, '#5a5278'); }
      R(g, 5, 2, 8, 3, T[3]); R(g, 6, 3, 6, 1, T[2]); R(g, 7, 7, 1, 6, T[1]); R(g, 10, 8, 1, 5, T[1]);
    }, [10.5, 18, 8, 1.9]);
    sprite('crate', 18, 19, (g) => {
      R(g, 2, 3, 14, 4, '#dba86c'); R(g, 2, 3, 14, 1, '#f0cb8f'); R(g, 6, 3, 1, 3, T[2]); R(g, 11, 3, 1, 3, T[2]);
      R(g, 2, 7, 14, 10, T[2]); for (let x = 4; x < 15; x += 3) R(g, x, 9, 1, 6, T[1]); wood(g, 2, 7, 14, 2); wood(g, 2, 15, 14, 2); post(g, 2, 7, 2, 10); post(g, 14, 7, 2, 10);
      for (let k = 0; k < 6; k++) R(g, 4 + k * 1.7 | 0, 14 - k, 2, 1, T[3]);
    }, [10.5, 17, 9, 1.8]);
    vary.fence = null; fences.length = 0;
    for (let m = 0; m < 16; m++) fences.push(sprite('', 18, 22, (g) => { // rails run to whichever neighbours carry on the fence
      const rail = (x, w) => { for (const y of [9, 14]) { R(g, x, y, w, 2, T[2]); R(g, x, y, w, 1, '#dba86c'); } }, stile = (x, y) => { R(g, x, y, 3, 16, T[2]); R(g, x, y, 1, 16, '#dba86c'); R(g, x + 2, y, 1, 16, T[1]); R(g, x, y, 3, 1, '#f0cb8f'); };
      if (m & 1) R(g, 8, 0, 2, 6, T[1]);
      const side = m & 10 || !(m & 5);
      if (side) { rail(m & 8 || !(m & 2) ? 0 : 8, m & 8 && m & 2 ? 18 : !(m & 10) ? 18 : 10); }
      if (m & 4) { R(g, 8, 18, 2, 4, T[2]); R(g, 8, 18, 1, 4, '#dba86c'); }
      if (side && !(m & 5)) { stile(3, 5); stile(12, 5); } else stile(7, 5);
    }, m & 10 || !(m & 5) ? [9, 20, 9, 1.4] : [10, 20, 4, 1.6]));
    art.fence = fences[10];
    sprite('hay', 22, 21, (g, r) => { // a round bale, end on
      const S = PAL.thatch;
      for (let y = 4; y < 19; y++) { const q = y < 7 ? 7 - y : y > 16 ? y - 16 : 0; for (let x = 8; x < 21 - q; x++) R(g, x, y, 1, 1, pick4(S, 3.1 - (y - 4) * 0.13 + (rnd2(x >> 1, y) - 0.5) * 1.4)); }
      blob(g, 8, 11, 6.5, 7.6, (x, y, k) => { const a = Math.atan2(y - 11, x - 8), q = Math.sqrt(k) * 6.5 + a * 0.5; return pick4(S, k > 0.85 ? 1.6 : (q % 2.2 < 1 ? 2.2 : 3.6)); });
      R(g, 13, 4, 1, 15, S[1]); R(g, 17, 4, 1, 15, S[1]);
      for (const [x, y] of [[2, 18], [20, 18], [16, 19]]) R(g, x, y, 2, 1, S[3]);
    }, [12, 18.6, 10.5, 1.9]);
    // indoors
    const topT = '#e2ad74', topL = '#f6cf98';
    tile('counter', 16, 20, (g) => {
      R(g, 0, 9, 16, 11, T[1]); for (const x of [0, 8]) { R(g, x + 1, 11, 6, 7, T[2]); R(g, x + 1, 11, 6, 1, T[0]); R(g, x + 6, 11, 1, 7, T[3]); } R(g, 0, 18, 16, 2, T[0]);
      R(g, 0, 2, 16, 6, topT); R(g, 0, 2, 16, 1, topL); R(g, 3, 4, 7, 1, '#d09a62'); R(g, 11, 6, 4, 1, '#d09a62'); R(g, 0, 7, 16, 1, T[3]); R(g, 0, 8, 16, 1, T[0]); R(g, 0, 1, 16, 1, T[0]);
    });
    { const plain = art.counter, set = [[[4, -2, 'mug']], [[9, -1, 'jar']], [[3, -1, 'cloth']], []];
      vary.counter = set.map((things) => { const c = cvs(16, 23), g = c.getContext('2d'); g.drawImage(plain, 0, 3); for (const [x, , k] of things) { if (k === 'mug') { R(g, x, 4, 5, 6, '#5b3844'); R(g, x + 1, 4, 3, 5, '#c9a0a0'); R(g, x + 1, 4, 3, 2, '#fff6e0'); R(g, x + 1, 6, 1, 3, '#ead0c0'); } if (k === 'jar') { R(g, x, 3, 5, 7, '#5b3844'); R(g, x + 1, 4, 3, 5, '#ff8ab4'); R(g, x + 1, 4, 1, 4, '#ffd0e0'); R(g, x + 1, 3, 3, 1, '#c5935c'); } if (k === 'cloth') { R(g, x, 7, 6, 3, '#f7f0e2'); R(g, x, 9, 6, 1, '#cfc0cc'); } } return [c]; }); }
    sprite('table', 22, 21, (g) => {
      R(g, 4, 13, 2, 6, T[1]); R(g, 16, 13, 2, 6, T[1]); R(g, 9, 14, 4, 5, T[1]); R(g, 9, 14, 1, 5, T[2]);
      blob(g, 10.5, 10, 9.6, 5, () => T[1]); blob(g, 10.5, 8.6, 9.6, 5, (x, y, k) => (k > 0.8 && x + y < 19 ? topL : k > 0.8 ? T[3] : topT)); R(g, 5, 8, 6, 1, '#d09a62'); R(g, 11, 11, 5, 1, '#d09a62');
      R(g, 12, 4, 4, 5, '#8d8aa8'); R(g, 12, 4, 4, 2, '#fff6e0'); R(g, 13, 6, 1, 3, '#d8d2da'); R(g, 16, 5, 1, 3, '#8d8aa8'); blob(g, 7, 8, 2.4, 1.4, () => '#fbf3df'); R(g, 6, 8, 2, 1, '#e0a05c');
    }, [11.5, 19, 9, 1.8]);
    sprite('stool', 16, 15, (g) => { R(g, 4, 7, 2, 7, T[1]); R(g, 10, 7, 2, 7, T[1]); R(g, 5, 11, 6, 1, T[1]); blob(g, 7.5, 6.5, 5.4, 3, () => T[1]); blob(g, 7.5, 5.4, 5.4, 2.8, (x, y, k) => (k > 0.7 && y < 6 ? '#f29aa4' : '#d2627c')); }, [8.5, 13.6, 6, 1.3]);
    // Ellis's shop. Everything in it is Munchkin-sized
    { const BR = ['#7a5230', '#b8843c', '#e2b456', '#ffe6a0'], ST = PAL.stone, GL = ['#5a9cc4', '#8fd4ee', '#d4f4ff'];
      sprite('lenswheel', 22, 23, (g) => { // a treadle, a wet stone, and a very long afternoon
        for (const x of [3, 17]) { R(g, x, 10, 2, 11, T[1]); R(g, x, 10, 1, 11, T[3]); } R(g, 2, 17, 18, 2, T[2]); R(g, 2, 17, 18, 1, T[3]);
        blob(g, 10.5, 8.5, 7, 7, (x, y, k) => (k > 0.8 ? (x + y < 19 ? ST[3] : ST[0]) : k > 0.68 ? ST[2] : ((x * 5 + y * 3) % 11 ? ST[1] : ST[2])));
        for (const [x, y] of [[6, 4], [7, 3], [8, 2], [9, 2], [5, 6]]) R(g, x, y, 1, 1, '#ffffff'); // still wet
        blob(g, 10.5, 8.5, 1.9, 1.9, (x, y) => (x + y < 19 ? BR[3] : BR[1])); R(g, 11, 8, 6, 1, BR[2]); R(g, 17, 7, 2, 3, BR[1]);
        R(g, 5, 13, 12, 4, T[1]); R(g, 5, 13, 12, 1, T[3]); R(g, 6, 14, 10, 1, GL[1]); R(g, 8, 14, 3, 1, GL[2]); // the trough it turns in
        R(g, 12, 9, 1, 11, '#453f5e'); R(g, 6, 20, 9, 2, T[2]); R(g, 6, 20, 9, 1, T[3]);
        R(g, 3, 5, 1, 2, GL[1]); R(g, 2, 9, 1, 1, GL[2]);
      }, [11, 21.2, 9.5, 1.6]);
      sprite('lenstray', 26, 17, (g) => { // rounds of glass, in felt, so that nothing touches anything
        for (const x of [3, 20]) { R(g, x, 9, 3, 6, T[1]); R(g, x, 9, 1, 6, T[2]); } R(g, 1, 3, 24, 7, T[2]); R(g, 1, 3, 24, 1, topL); R(g, 1, 9, 24, 2, T[1]); R(g, 1, 10, 24, 1, T[0]);
        R(g, 3, 4, 20, 5, '#7a2f56'); R(g, 3, 4, 20, 1, '#5a2044'); R(g, 3, 8, 20, 1, '#a04a74');
        [4, 8, 12, 16, 20].forEach((x, i) => { const lit = i === 3; R(g, x, 4, 2, 4, GL[lit ? 2 : 1]); R(g, x - 1, 5, 4, 2, GL[lit ? 2 : 1]); R(g, x + 1, 7, 1, 1, GL[0]); R(g, x + 2, 6, 1, 1, GL[0]); R(g, x, 5, 1, 1, '#ffffff'); });
        R(g, 16, 1, 1, 4, '#ffffff'); R(g, 14, 5, 5, 1, '#ffffff'); R(g, 16, 5, 1, 3, '#ffffff'); // that one has found the window
      }, [13, 15.4, 11.5, 1.4]);
      sprite('lowstool', 16, 11, (g) => { R(g, 4, 5, 2, 5, T[1]); R(g, 10, 5, 2, 5, T[1]); R(g, 4, 5, 1, 5, T[2]); blob(g, 7.5, 4.6, 5.2, 2.4, () => T[1]); blob(g, 7.5, 3.6, 5.2, 2.3, (x, y, k) => (k > 0.7 && y < 4 ? topL : topT)); R(g, 5, 4, 4, 1, '#d09a62'); }, [8, 9.8, 6, 1.1]);
      tile('eyechart', 16, 16, (g) => { // read the bottom line. No, the bottom one
        R(g, 3, 1, 12, 13, 'rgba(70,34,52,.34)'); R(g, 2, 0, 12, 13, '#fff8e2'); R(g, 13, 0, 1, 13, '#d8c4b8'); R(g, 2, 12, 12, 1, '#d8c4b8'); R(g, 2, 0, 12, 1, BR[1]); R(g, 2, 0, 12, 1, BR[2]);
        const K = '#33204a'; R(g, 6, 2, 1, 5, K); R(g, 7, 2, 3, 1, K); R(g, 7, 4, 2, 1, K); R(g, 7, 6, 3, 1, K);
        R(g, 4, 8, 1, 2, K); R(g, 5, 9, 1, 1, K); R(g, 7, 8, 2, 1, K); R(g, 7, 9, 1, 1, K); R(g, 10, 8, 1, 1, K); R(g, 10, 9, 2, 1, K); for (const x of [4, 6, 8, 10]) R(g, x, 11, 1, 1, '#8a7a94');
      });
    }
    vary.shelf = [0, 1, 2].map((n) => { // full height, against the wall
      const c = cvs(16, 28), g = c.getContext('2d'), r = rngFrom(hash('shelf' + n));
      R(g, 0, 0, 16, 28, T[0]); R(g, 1, 0, 14, 27, '#5a3648'); R(g, 0, 0, 16, 3, T[2]); R(g, 0, 0, 16, 1, T[3]); R(g, 0, 3, 1, 25, T[2]); R(g, 15, 3, 1, 25, T[1]);
      for (const y of [10, 17, 24]) {
        if ((y + n) % 3 === 0) for (let x = 2; x < 14; x += 2) { const q = JARS[(r() * 8) | 0], h = 4 + ((r() * 2) | 0); R(g, x, y - h, 2, h, q); R(g, x + 1, y - h, 1, h, mix(q, '#4a3070', 0.4)); } // books
        else for (const x of [2, 6, 10]) { const q = JARS[(r() * 8) | 0], h = 4 + ((r() * 2) | 0); R(g, x, y - h, 3, h, q); R(g, x + 2, y - h, 1, h, mix(q, '#4a3070', 0.35)); R(g, x, y - h, 1, h - 1, mix(q, '#ffffff', 0.5)); R(g, x, y - h, 3, 1, '#c5935c'); }
        R(g, 1, y, 14, 2, T[2]); R(g, 1, y, 14, 1, T[3]);
      }
      R(g, 1, 26, 14, 2, T[1]);
      return [c];
    });
    art.shelf = vary.shelf[0][0];
    sprite('lectern', 18, 22, (g) => {
      post(g, 7, 11, 4, 8); wood(g, 4, 18, 10, 2); for (let k = 0; k < 4; k++) R(g, 2 + (k >> 1), 8 + k, 14 - (k >> 1) * 2, 1, k ? T[2] : T[3]);
      R(g, 2, 3, 14, 6, '#8a3f5e'); R(g, 3, 2, 6, 6, '#fff3cf'); R(g, 9, 2, 6, 6, '#f6e2b8'); R(g, 9, 2, 1, 6, '#c9a87e'); for (const [x, y, w] of [[4, 3, 4], [4, 5, 3], [10, 3, 4], [10, 5, 4]]) R(g, x, y, w, 1, '#8d7aa0'); R(g, 11, 7, 1, 4, '#e0483e');
    }, [10, 20, 7, 1.7]);
    { // market stalls: squash, sweets, and flowers
      const wares = [
        { a: '#f58aa8', b: '#fffaf0', put: (g) => { for (const [x, y, c, q] of [[5, 21, '#f0923c', 3], [11, 21, '#e8763a', 3], [17, 21, '#8fb04a', 3], [23, 21, '#ffd166', 2.6], [27, 22, '#d2574a', 2]]) { blob(g, x, y, q, q * 0.85, (i, j, k) => (i + j < x + y - 1.5 ? mix(c, '#fff4c8', 0.4) : k > 0.6 && i + j > x + y ? mix(c, '#6a2a60', 0.3) : c)); R(g, x, y - 3, 1, 1, PAL.leaf[2]); } } },
        { a: '#8fdcc8', b: '#fffaf0', put: (g) => { for (const [x, c] of [[4, '#ff8ab4'], [9, '#7fc0ee'], [14, '#ffd166'], [19, '#b79cf0'], [24, '#ff8a72']]) { R(g, x, 18, 4, 6, '#e8f6f4'); R(g, x, 20, 4, 4, c); R(g, x, 20, 1, 4, mix(c, '#ffffff', 0.5)); R(g, x + 3, 20, 1, 4, mix(c, '#4a3070', 0.3)); R(g, x, 17, 4, 1, '#c5935c'); } } },
        { a: '#ffd97a', b: '#fffaf0', put: (g) => { for (const [x, c] of [[4, '#ff8ab4'], [10, '#fff7ea'], [16, '#b79cf0'], [22, '#ff7f6e']]) { R(g, x + 1, 21, 4, 3, '#a26e48'); R(g, x, 18, 6, 3, PAL.leaf[2]); for (const [i, j] of [[0, 17], [2, 16], [4, 17], [1, 19], [4, 19]]) { R(g, x + i, j, 2, 2, c); R(g, x + i, j, 1, 1, mix(c, '#ffffff', 0.5)); } } } },
      ];
      vary.stall = wares.map(({ a, b, put: fill }) => [sprite('', 32, 38, (g) => {
        post(g, 2, 12, 2, 24); post(g, 28, 12, 2, 24); R(g, 3, 14, 26, 10, '#7a4a5a'); fill(g);
        wood(g, 1, 24, 30, 4); R(g, 2, 28, 28, 8, T[1]); for (let x = 4; x < 30; x += 5) R(g, x, 28, 1, 8, T[0]); R(g, 2, 28, 28, 1, T[0]);
        for (let x = 1; x < 31; x++) { const k = ((x - 1) / 5 | 0) & 1, c = k ? b : a, i = (x - 1) % 5, n = i === 0 || i === 4 ? 13 : 14; R(g, x, 2, 1, n - 2, c); R(g, x, 2, 1, 2, mix(c, '#ffffff', 0.45)); R(g, x, 10, 1, n - 9, mix(c, '#5a3a80', 0.2)); R(g, x, 9, 1, 1, mix(c, '#5a3a80', 0.35)); }
      })]);
      vary.stallshut = [[sprite('', 32, 38, (g) => { // shut for the night, under a cloth
        post(g, 2, 12, 2, 24); post(g, 28, 12, 2, 24); for (let x = 3; x < 29; x++) { const n = 20 + ((x >> 1) % 3); R(g, x, 12, 1, n, x % 6 < 2 ? '#8d86ac' : x % 6 < 4 ? '#a59ec0' : '#7a7299'); }
        R(g, 2, 33, 28, 3, T[1]); R(g, 1, 9, 30, 4, '#a59ec0'); R(g, 1, 9, 30, 1, '#c6c0da'); R(g, 1, 12, 30, 1, '#6a628c'); R(g, 3, 22, 26, 1, T[3]); R(g, 3, 23, 26, 1, T[0]);
      })]];
      for (const [c] of vary.stall.concat(vary.stallshut)) pool(c, 17, 36, 15, 1.9);
      art.stall = vary.stall[0][0];
    }
    // the floating freight line
    const I = ['#4b466e', '#6f6a96', '#9791b8', '#c3bfd8'];
    tile('rail', 16, 16, (g) => { R(g, 0, 3, 16, 8, I[1]); R(g, 0, 3, 16, 1, I[3]); R(g, 0, 4, 16, 2, I[2]); R(g, 0, 10, 16, 1, I[0]); R(g, 0, 11, 16, 1, '#3a3358'); R(g, 0, 2, 16, 1, '#4b466e'); for (const x of [2, 10]) { R(g, x, 7, 4, 2, '#8ff0f4'); R(g, x, 7, 2, 1, '#ffffff'); } R(g, 7, 6, 1, 4, I[0]); });
    sprite('pylon', 18, 28, (g) => { R(g, 6, 0, 6, 26, I[1]); R(g, 6, 0, 2, 26, I[2]); R(g, 11, 0, 1, 26, I[0]); for (const y of [6, 14]) { R(g, 6, y, 6, 1, I[0]); R(g, 6, y + 1, 6, 1, I[2]); } R(g, 3, 22, 12, 4, I[1]); R(g, 3, 22, 12, 1, I[3]); R(g, 3, 25, 12, 1, I[0]); R(g, 8, 10, 2, 2, '#8ff0f4'); }, [10, 26, 8, 1.8]);
    sprite('car', 48, 28, (g) => {
      for (const [x, y, q, c] of [[9, 7, 4, '#f0923c'], [17, 6, 5, '#e8763a'], [26, 7, 4.4, '#8fb04a'], [33, 6, 4.6, '#f0923c'], [40, 8, 3.4, '#ffd166']]) { blob(g, x, y, q, q * 0.85, (i, j, k) => (i + j < x + y - 3 ? mix(c, '#fff4c8', 0.45) : k > 0.55 && i > x ? mix(c, '#6a2a60', 0.3) : (i - x) % 3 === 0 ? mix(c, '#6a2a60', 0.14) : c)); R(g, x, Math.round(y - q) - 1, 1, 2, PAL.leaf[1]); }
      for (let y = 9; y < 22; y++) { const q = Math.max(0, y - 15); R(g, 3 + q, y, 42 - q * 2, 1, y < 11 ? '#f0cb8f' : y < 13 ? T[3] : y & 3 ? T[2] : T[1]); }
      for (const x of [10, 20, 30, 38]) R(g, x, 11, 2, 10, I[1]); R(g, 3, 9, 42, 1, '#fbe0a8');
      for (const x of [12, 22, 32]) { R(g, x, 23, 5, 2, '#8ff0f4'); R(g, x + 1, 23, 2, 1, '#ffffff'); }
    });
    sprite('bigmush', 58, 70, (g, r) => { // it has the floor, and it is not giving it back
      const M = ['#4d2f78', '#6f479f', '#9465c2', '#b98be0', '#e0bdf6'], K = ['#a88a9c', '#d6bda8', '#f1e0c4', '#fff6e2'];
      for (let y = 32; y < 67; y++) { const w = 14 + Math.round(Math.sin((y - 32) / 10) * -1.6) + (y > 58 ? (y - 58) * 1.3 : 0), x = Math.round(29 - w / 2); for (let i = 0; i < w; i++) R(g, x + i, y, 1, 1, pick4(K, 2.9 - (i / w) * 2.4 + (rnd2(x + i, y >> 2) - 0.5))); }
      blob(g, 29, 31, 21, 5.5, (x, y, k) => (y < 30 ? null : (x & 1) ? '#c9a8b4' : k > 0.7 ? '#8d6a8a' : '#e6cdc4'));
      blob(g, 29, 19, 27, 17, (x, y, k) => { if (y > 30 - Math.abs(x - 29) * 0.06) return null; const v = 2.3 - (x - 29) * 0.045 - (y - 17) * 0.1 - (k > 0.86 ? 0.9 : 0) + (rnd2(x, y) - 0.5) * 0.35; return pick4(M, v); });
      for (const [x, y, q] of [[15, 12, 4], [27, 6, 4.4], [41, 11, 3.8], [33, 18, 3], [20, 21, 2.8], [47, 21, 2.6], [8, 22, 2.4]]) blob(g, x, y, q, q * 0.8, (i, j, k) => (i + j > x + y + q * 0.7 ? '#e3c8ec' : '#fff6fb'));
      for (const [x, y] of [[24, 44], [33, 44]]) { R(g, x, y, 2, 3, '#4d2f58'); R(g, x, y, 1, 1, '#ffffff'); } R(g, 27, 49, 5, 1, '#8d5f72'); // it knows you are here
      for (const [x, y, q] of [[17, 63, 4], [42, 64, 3.4]]) { R(g, x - 1, y, 3, 4, K[2]); blob(g, x, y - 1, q, q * 0.7, (i, j) => (j > y - 1 ? null : M[i < x ? 3 : 2])); }
    }, [31, 66.5, 22, 3]);
    vary.toadstools = [0, 1].map((n) => { // small, pink, and organised
      const mk = (lean) => sprite('', 20, 20, (g) => {
        for (const [x, y, q] of n ? [[13, 7, 4], [5, 8, 3.6], [9, 12, 4.6]] : [[6, 6, 4], [14, 8, 3.8], [8, 13, 4.4]]) {
          R(g, x - 1, y + 1, 3, 4, '#fbeed6'); R(g, x + 1, y + 1, 1, 4, '#d6b6b4');
          blob(g, x + lean, y, q, q * 0.78, (i, j, k) => (j > y + 1 ? null : i + j < x + lean + y - q * 0.7 ? '#ff9ab8' : k > 0.72 && i > x ? '#b03e74' : '#e85a8c'));
          R(g, x + lean - 2, y - 2, 2, 1, '#fff6fb'); R(g, x + lean + 1, y - 1, 2, 2, '#fff6fb'); R(g, x - 1, y + 3, 1, 1, '#4a2a4c'); R(g, x + 1, y + 3, 1, 1, '#4a2a4c');
        }
      }, [10.5, 17.6, 8.5, 1.8]);
      return [mk(0), mk(1)];
    });
    art.toadstools = vary.toadstools[0][0];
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
    vary.reeds = [0, 1].map((n) => {
      const c = sprite('', 20, 30, (g, r) => {
        for (const [x, y, b] of n ? [[3, 10, 0], [6, 4, 1], [10, 9, 0], [13, 5, 1], [16, 12, 0]] : [[3, 7, 1], [7, 11, 0], [9, 3, 1], [13, 9, 0], [16, 6, 1]]) {
          for (let k = y; k < 29; k++) R(g, x + (k < y + 5 ? 1 : 0), k, k > 20 ? 2 : 1, 1, PAL.leaf[k < 14 ? 4 : k < 22 ? 3 : 2]);
          if (b) { R(g, x, y, 2, 6, '#a2603e'); R(g, x, y, 1, 5, '#c98a56'); R(g, x + 1, y - 2, 1, 2, PAL.thatch[3]); }
        }
        for (let i = 0; i < 6; i++) R(g, 1 + i * 3, 25 - ((r() * 4) | 0), 1, 5, PAL.leaf[1 + (i % 3)]);
      }, [11, 28, 9, 1.6]);
      return [c, leaning(c, 14)];
    });
    art.reeds = vary.reeds[0][0];

    // It is the size of a cart. It has been up there three days. It has teeth.
    const F = ['#7f86b4', '#a9b0d2', '#d3d8ec', '#f3f3fa', '#fffdf6'], O = ['#a8482c', '#d96a2c', '#f5923c', '#ffc067'];
    const neckAt = (pose, k) => (pose === 'lunge' ? [30 - k * 20, 33 - Math.sin(k * 2.6) * 10 - k * 3] : [27 - Math.sin(k * 3.1) * 5 - k * 6, 38 - k * 26]);
    const goose = (g, pose) => {
      const sit = pose === 'sit';
      const feather = (cx, cy, rx, ry, base) => blob(g, cx, cy, rx, ry, (x, y, k) => pick4(F, base - ((x - cx) / rx) * 0.75 - ((y - cy) / ry) * 1.35 - (k > 0.86 && y > cy ? 0.5 : 0)));
      // tail, up like a flag
      for (let k = 0; k < 11; k++) { R(g, 55 + (k >> 1), 34 - k, 9 - (k >> 1), 2, F[k & 3 ? 3 : 2]); }
      if (!sit) for (const x of [32, 45]) { // legs, and feet like dinner plates
        R(g, x, 50, 4, 8, O[2]); R(g, x, 50, 1, 8, O[3]); R(g, x + 3, 50, 1, 8, O[1]);
        for (let k = 0; k < 4; k++) R(g, x - 5 + (k < 2 ? 1 : 0), 57 + k, 11 - (k < 2 ? 2 : 0), 1, k === 0 ? O[3] : k === 3 ? O[0] : O[2]); for (const i of [-3, 0, 3]) R(g, x + i, 59, 1, 2, O[0]);
      }
      feather(41, 38, 20, 14, 2.9);
      for (let i = 30; i < 55; i += 4) R(g, i, 49 + (i % 3), 3, 1, F[1]);
      // the wing: three rows of feathers
      blob(g, 45, 35, 14, 9, (x, y, k) => { const row = Math.floor((y - 24) / 5), u = Math.abs(((x + row * 4 + 700) % 7) - 3), v = (y - 24) % 5, lip = 4 - (u >> 1) * 2; return k > 0.86 ? F[y > 35 ? 1 : 3] : y < 29 ? F[4] : v === lip ? F[1] : v > lip ? F[2] : F[row > 2 ? 2 : 3]; });
      for (const [x, y] of [[57, 36], [59, 33], [56, 39]]) { R(g, x, y, 5, 2, F[2]); R(g, x, y + 1, 5, 1, F[1]); }
      // neck and head
      for (let k = 0; k <= 1; k += 0.03) { const [x, y] = neckAt(pose, k), q = 6.6 - k * 2.2; blob(g, x, y, q, q, (i) => pick4(F, 3.4 - ((i - x) / q) * 1.1)); }
      const [hx, hy] = neckAt(pose, 1), X = Math.round(hx), Y = Math.round(hy) - 1;
      blob(g, X, Y, 7, 6, (x, y, k) => pick4(F, 3.6 - ((y - Y) / 6) * 0.9 - (k > 0.8 && x > X ? 0.8 : 0)));
      const open = pose === 'honk' ? 7 : pose === 'lunge' ? 4 : 2;
      for (let k = 0; k < 11; k++) { const w = k < 8 ? 3 : 2; R(g, X - 5 - k, Y - 1 + (k > 6 ? 1 : 0), 1, w, O[2]); R(g, X - 5 - k, Y - 1 + (k > 6 ? 1 : 0), 1, 1, O[3]); }
      R(g, X - 8, Y - 1, 2, 1, O[0]); // a nostril, flared
      for (let k = 0; k < 9; k++) { const y = Y + 2 + Math.round((k / 9) * open); R(g, X - 5 - k, y, 1, open - Math.round((k / 9) * open) + 1, '#7c2348'); R(g, X - 5 - k, Y + 2 + open - (k > 6 ? 1 : 0), 1, 2, O[1]); }
      R(g, X - 11, Y + 1 + open, 5, 1, '#f58aa8'); // tongue
      for (let k = 0; k < 9; k += 2) { R(g, X - 6 - k, Y + 2, 1, 1, '#fffdf6'); if (open > 2) R(g, X - 7 - k, Y + 1 + open, 1, 1, '#fffdf6'); }
      if (pose === 'blink') { R(g, X - 4, Y - 3, 4, 4, F[2]); R(g, X - 4, Y - 1, 4, 1, F[0]); } else { R(g, X - 4, Y - 3, 4, 4, '#ffd95e'); R(g, X - 4, Y - 2, 2, 2, '#3a2040'); R(g, X - 4, Y - 2, 1, 1, '#ffffff'); } // one eye, and an opinion
      R(g, X - 5, Y - 4, 3, 1, F[0]); R(g, X - 3, Y - 5, 4, 1, F[0]); R(g, X - 2, Y - 4, 3, 1, F[1]);
      R(g, X + 2, Y - 7, 2, 2, F[3]); R(g, X + 4, Y - 6, 2, 1, F[2]); R(g, X, Y - 7, 1, 1, F[3]); // it has not slept
    };
    sprite('goose', 68, 62, (g) => goose(g, 'stand'), [42, 59, 22, 2.4]);
    sprite('gooselunge', 84, 62, (g) => { g.translate(12, 0); goose(g, 'lunge'); g.translate(-12, 0); }, [54, 59, 26, 2.4]);
    for (const pose of ['honk', 'blink']) sprite('goose' + pose, 68, 62, (g) => goose(g, pose), [42, 59, 22, 2.4]); // only in a fight
    const sitting = cvs(68, 62); goose(sitting.getContext('2d', { willReadFrequently: true }), 'sit');
    const rick = (g, y0) => { // a loaf of hay, roped down
      for (let y = 0; y < 29; y++) { const w = Math.round(30 + Math.min(1, Math.sqrt(y / 13)) * 24), x = 34 - (w >> 1); for (let i = 0; i < w; i++) R(g, x + i, y0 + y, 1, 1, pick4(PAL.thatch, 3.5 - (i / w) * 1.2 - (y / 29) * 1.1 + (rnd2((x + i) >> 1, (y + i) >> 2) - 0.5) * 1.8)); }
      for (const x of [20, 47]) for (let y = 1; y < 27; y++) R(g, x + (x < 34 ? -1 : 1) * Math.round(Math.sqrt(y) * 1.1), y0 + y, 1, 1, PAL.thatch[0]);
      for (const [x, y] of [[6, 27], [58, 28], [3, 28], [62, 27]]) R(g, x, y0 + y, 3, 1, PAL.thatch[3]);
    };
    sprite('rick', 68, 36, (g) => rick(g, 5), [36, 33.5, 31, 2.4]);
    sprite('rickgoose', 68, 84, (g) => { g.drawImage(sitting, 0, 0, 68, 53, 0, 8, 68, 53); rick(g, 53); }, [36, 81.5, 31, 2.4]);
    const twig = ['#5e3d42', '#8a5e48', '#b08654', '#d6b274'];
    const nest = (g, r, front) => { // front: only the near rim, to go over whatever sits in it
      if (!front) { blob(g, 27, 21, 25, 11, () => twig[1]); blob(g, 27, 18, 19, 6.5, (x, y, k) => (k > 0.6 ? twig[0] : '#4b2f40')); }
      for (let i = 0; i < 190; i++) { const a = r() * 6.283, q = 0.8 + r() * 0.24, x = Math.round(27 + Math.cos(a) * 24 * q), y = Math.round(21 + Math.sin(a) * 10.5 * q - (r() * 3)), n = 3 + ((r() * 4) | 0); if (front && y < 22) continue; R(g, x - (n >> 1), y, n, 1, twig[1 + ((r() * 3) | 0)]); if (r() < 0.3) R(g, x, y + 1, 2, 1, twig[0]); }
    };
    const egg = (g) => { blob(g, 27, 14, 7.4, 10, (x, y, k) => (x + y < 33 ? '#fffdf6' : x + y > 48 || k > 0.85 && x > 27 ? '#d8c4d2' : '#f6ead8')); for (const [x, y] of [[24, 18], [30, 10], [29, 17], [25, 8]]) R(g, x, y, 2, 1, '#d6c0a8'); R(g, 23, 8, 2, 4, '#ffffff'); };
    sprite('nest', 54, 34, (g, r) => { nest(g, r); egg(g); nest(g, r, true); }, [28, 31, 25, 2.4]);
    sprite('nestempty', 54, 34, (g, r) => { nest(g, r); nest(g, r, true); for (const [x, y] of [[21, 19], [33, 17]]) { R(g, x, y, 4, 1, F[3]); R(g, x + 1, y + 1, 3, 1, F[2]); } }, [28, 31, 25, 2.4]);
    sprite('nestgoose', 72, 74, (g, r) => { g.save(); g.translate(9, 40); nest(g, r); g.restore(); g.drawImage(sitting, 0, 0, 68, 54, 0, 6, 68, 54); g.save(); g.translate(9, 40); nest(g, r, true); g.restore(); }, [37, 71.4, 26, 2.2]);
    const LEAVES = ['#8a4a3c', '#b5633a', '#d98a3e', '#efb254', '#c24f3e', '#9a9a48'];
    const scatter = (g, r, n, place) => { for (let i = 0; i < n; i++) { const [x, y] = place(r), c = LEAVES[(r() * 6) | 0]; R(g, x, y, 2, 2, c); R(g, x, y, 1, 1, mix(c, '#fff0b0', 0.35)); if (r() < 0.5) R(g, x + 2, y, 1, 1, c); } };
    sprite('leafheap', 54, 32, (g, r) => { // something under here is breathing
      blob(g, 27, 20, 23, 12, (x, y) => (y > 29 ? null : x + y > 52 ? '#7c4238' : '#a55a38'));
      scatter(g, r, 270, () => { const a = r() * 6.283, q = Math.sqrt(r()); return [Math.round(26 + Math.cos(a) * 21 * q), Math.min(28, Math.round(19 + Math.sin(a) * 10 * q))]; });
      R(g, 45, 24, 5, 2, F[3]); R(g, 47, 26, 4, 1, F[1]); R(g, 6, 26, 5, 2, O[2]); R(g, 5, 28, 5, 1, O[1]);
    }, [28, 29.4, 25, 2.2]);
    sprite('leafflat', 54, 28, (g, r) => { // a goose-shaped place where a goose is not
      scatter(g, r, 150, () => { const a = r() * 6.283, q = 0.68 + r() * 0.34; return [Math.round(26 + Math.cos(a) * 24 * q), Math.min(24, Math.round(17 + Math.sin(a) * 8.6 * q))]; });
      R(g, 22, 17, 5, 1, F[3]); R(g, 30, 14, 4, 1, F[2]);
    });
    sprite('feathers', 54, 28, (g, r) => { // one that did not walk away
      for (const [x, y, w] of [[9, 23, 1], [40, 24, 1]]) { R(g, x, y, 6, 2, O[2]); R(g, x - 1, y - 1, 2, 4, O[1]); }
      blob(g, 27, 17, 19, 7.6, (x, y, k) => pick4(F, 3.5 - (y - 12) * 0.2 - (x - 27) * 0.03 - (k > 0.85 ? 0.5 : 0)));
      for (let i = 0; i < 26; i++) { const x = 11 + ((r() * 30) | 0), y = 13 + ((r() * 9) | 0); R(g, x, y, 4, 1, F[1]); R(g, x + 1, y - 1, 3, 1, F[4]); }
      for (const [x, y] of [[3, 14], [48, 11], [46, 21], [5, 20], [13, 7], [39, 6]]) { R(g, x, y, 4, 1, F[3]); R(g, x + 1, y + 1, 3, 1, F[1]); }
    }, [28, 23, 22, 2.6]);

    // ------------------------------------------------- the party's camp
    const K = PAL.trunk, moving = (name, n, w, hh, fn, shade) => { vary[name] = Array.from({ length: n }, (_, f) => sprite('', w, hh, (g, r) => fn(g, f, r), shade)); art[name] = vary[name][0]; };
    moving('campfire', 4, 20, 26, (g, f) => {
      for (const [x, y] of [[2, 21], [5, 23], [9, 24], [13, 23], [16, 21], [4, 18], [14, 18]]) { R(g, x, y, 3, 2, PAL.stone[1]); R(g, x, y, 2, 1, PAL.stone[3]); }
      for (let i = 0; i < 12; i++) { R(g, 4 + i, 20 - (i >> 2), 2, 2, K[i % 5 ? 1 : 2]); R(g, 14 - i, 21 - (i >> 2), 2, 2, K[i % 5 ? 2 : 3]); }
      R(g, 7, 20, 6, 2, '#ffb84a');
      const tips = [[0, 15, 1], [1, 13, -1], [-1, 16, 0], [1, 14, 1]][f];
      const flame = (cx, base, wide, tall, lean, c) => { for (let k = 0; k < tall; k++) { const u = k / tall, q = wide * Math.sqrt(Math.max(0, 1 - u)) * (u < 0.2 ? 0.75 + u : 1), x = cx + lean * u * u * 3 + Math.sin(k * 0.9 + f * 1.6) * 0.7 * u; R(g, Math.round(x - q), base - k, Math.max(1, Math.round(q * 2)), 1, c); } };
      flame(10, 20, 5, tips[1], tips[2], '#e8542e'); flame(6, 19, 2, 7 + (f & 1) * 2, -1, '#e8542e'); flame(14, 19, 2, 8 - (f & 1) * 2, 1, '#e8542e');
      flame(10, 20, 3.7, tips[1] - 4, tips[2], '#ff9a3c'); flame(10, 20, 2.4, tips[1] - 7, tips[2], '#ffd95e'); flame(10, 20, 1.2, 4, 0, '#fffbe0');
    }, [10, 23, 9, 2.4]);
    sprite('log', 18, 14, (g) => {
      for (let y = 0; y < 8; y++) R(g, 2, 4 + y, 13, 1, K[y === 0 ? 3 : y < 3 ? 2 : y < 6 ? 1 : 0]);
      for (const [x, y, w] of [[4, 6, 4], [10, 7, 3], [6, 9, 5], [3, 10, 2]]) R(g, x, y, w, 1, K[0]); R(g, 5, 4, 3, 1, PAL.leaf[3]); R(g, 6, 5, 2, 1, PAL.leaf[2]);
      blob(g, 14, 7.5, 2.4, 4, (x, y, k) => (k > 0.7 ? K[1] : k > 0.3 ? '#e2b683' : '#c08a5c'));
    }, [10, 11.6, 8, 1.8]);
    sprite('tent', 34, 34, (g) => { // canvas over a ridge pole, one flap tied back
      const C = ['#8a7088', '#b89f94', '#dcc8a4', '#f2e4c0'];
      for (let y = 0; y < 25; y++) { const q = Math.round(1 + y * 0.56); for (let x = -q; x <= q; x++) { const fold = (x + 40 + (y >> 2)) % 7 === 0; R(g, 16 + x, 5 + y, 1, 1, x < -q + 2 ? C[3] : x > q - 2 ? C[0] : fold ? C[1] : x < 0 ? C[3] : C[2]); } }
      for (let y = 7; y < 25; y++) { const q = Math.round((y - 7) * 0.34); R(g, 16 - q, 5 + y, q * 2 + 1, 1, y < 13 ? '#2f2240' : '#43304c'); }
      for (let y = 9; y < 25; y++) { const q = Math.round((y - 7) * 0.34); R(g, 16 + q - Math.round((y - 7) * 0.16), 5 + y, Math.max(1, Math.round((y - 7) * 0.16)), 1, C[1]); }
      R(g, 9, 27, 13, 3, '#7a5a86'); R(g, 9, 27, 13, 1, '#a07eaa'); // a blanket
      R(g, 15, 2, 2, 5, K[2]); R(g, 15, 2, 1, 5, K[3]); for (const [x, d] of [[1, 1], [31, -1]]) { for (let i = 0; i < 5; i++) R(g, x + d * i, 29 - i, 1, 1, '#e8d8b8'); R(g, x, 29, 1, 3, K[1]); }
    }, [17, 30.6, 16, 2.2]);
    sprite('packs', 20, 20, (g) => {
      R(g, 3, 6, 9, 11, '#a4643c'); R(g, 3, 6, 9, 2, '#c4844c'); R(g, 3, 6, 1, 11, '#c4844c'); R(g, 11, 6, 1, 11, '#7b4438'); R(g, 4, 10, 7, 1, '#7b4438'); R(g, 6, 9, 2, 3, '#ffd98a'); R(g, 4, 13, 6, 3, '#8e5236');
      blob(g, 7.5, 4.5, 5.5, 2.6, (x, y) => (y < 4 ? '#8fb0a4' : '#64887f')); R(g, 5, 2, 1, 5, '#3f5a5c'); R(g, 10, 2, 1, 5, '#3f5a5c');
      blob(g, 14.5, 13, 4, 4.4, (x, y) => (x + y < 25 ? '#e2cf9c' : '#bda073')); R(g, 13, 8, 3, 2, '#bda073'); R(g, 13, 10, 4, 1, '#8a5a48');
    }, [11, 17, 9, 1.8]);
    const COAT = ['#5e3440', '#8a4c3c', '#b06a44', '#cc8c5a'], MANE = '#4a2c40';
    const barrel = (g, cx, cy, rx, ry) => blob(g, cx, cy, rx, ry, (x, y, k) => pick4(COAT, 2.5 - ((y - cy) / ry) * 1.2 - ((x - cx) / rx) * 0.3 - (k > 0.85 && y > cy ? 0.4 : 0)));
    const hhead = (g, x, y, shut) => { barrel(g, x, y, 3.6, 3.2); barrel(g, x - 4, y + 2, 3.2, 2.4); R(g, x - 7, y + 2, 2, 2, '#e8c8b0'); R(g, x - 6, y + 2, 1, 1, COAT[0]); R(g, x - 2, y - 1, 2, 1, '#2f1c34'); if (!shut) R(g, x - 2, y - 2, 1, 1, '#fff6e6'); R(g, x + 1, y - 5, 2, 3, COAT[2]); R(g, x + 1, y - 5, 1, 2, COAT[3]); };
    const horse = (g, up, f) => { // one horse, grazing or with its head up
      for (const [x, far] of [[20, 1], [37, 1], [15, 0], [32, 0]]) { R(g, x, 24, 3, 14, COAT[far ? 0 : 1]); R(g, x - (far ? 0 : 1), 22, far ? 3 : 5, 4, COAT[far ? 0 : 1]); if (!far) R(g, x, 24, 1, 12, COAT[2]); R(g, x - 1, 37, 4, 2, '#3a2438'); R(g, x, 35, 3, 1, far ? COAT[1] : '#e8c8b0'); }
      barrel(g, 25, 20, 12.6, 6.6); barrel(g, 34, 19, 5.8, 6.4); barrel(g, 17, 19.6, 5.4, 6.4);
      for (let i = 0; i < 12; i++) { const x = 15 - i * (up ? 0.5 : 0.75), y = 18 + i * (up ? -0.95 : 0.95), q = 4.4 - i * 0.12; blob(g, x, y, q, q, (px, py) => pick4(COAT, 2.5 - (py - 18) * 0.05 + (x - px) * (up ? 0.16 : 0.1))); if (i > 0) R(g, Math.round(x + (up ? 3 : -4) - (i & 1)), Math.round(y - (up ? 1 : 3)), 3, 2, i % 3 ? MANE : '#6e4458'); }
      hhead(g, up ? 8 : 5, up ? 7 : 30 + f, false); if (!up) R(g, 0, 34 + f, 3, 1, PAL.leaf[3]); R(g, up ? 8 : 3, up ? 3 : 26 + f, 4, 2, MANE);
      for (let i = 0; i < 16; i++) R(g, 39 + Math.round(Math.sqrt(i) * 0.8) + (f && i > 9 ? 1 : 0), 15 + i, 3 - (i > 12 ? 1 : 0), 1, i % 3 ? MANE : '#6e4458');
    };
    moving('horse', 2, 48, 42, (g, f) => horse(g, false, f), [26, 38.6, 17, 2]);
    moving('horsescar', 2, 48, 42, (g, f) => { // on its feet, mended, and not to be ridden
      horse(g, true, f);
      for (let i = 0; i < 20; i++) { const x = 15 + i, y = Math.round(21.5 + Math.sin((i / 19) * Math.PI) * 2.2); R(g, x, y, 1, 1, '#f0a8a0'); if (i % 3 === 1) { R(g, x, y - 1, 1, 3, '#3f86e0'); R(g, x + (i % 2 ? 1 : -1), y - 1, 1, 1, '#9ad4ff'); } } // the scar, and the runes that closed it, in blue ink
    }, [26, 38.6, 17, 2]);
    moving('goosesleep', 2, 54, 38, (g, f) => {
      const y0 = f ? 0 : 1; for (let k = 0; k < 8; k++) R(g, 45 + (k >> 1), 20 - k, 6 - (k >> 1), 2, F[k & 3 ? 3 : 2]);
      const feather = (cx, cy, rx, ry, base) => blob(g, cx, cy, rx, ry, (x, y, k) => pick4(F, base - ((x - cx) / rx) * 0.75 - ((y - cy) / ry) * 1.35 - (k > 0.86 && y > cy ? 0.5 : 0)));
      feather(27, 23, 22, 11.5, 2.9); for (let k = 0; k <= 1; k += 0.04) { const a = 2.7 + k * 2.3; feather(20 + Math.cos(a) * 10, 15 + y0 + Math.sin(a) * 7.5, 5.4 - k, 5.2 - k, 3.1); }
      feather(26, 11 + y0, 6.4, 5.6, 3.2); R(g, 23, 11 + y0, 4, 1, '#4a3a5c'); R(g, 23, 10 + y0, 1, 1, '#4a3a5c'); R(g, 28, 13 + y0, 5, 3, O[2]); R(g, 28, 13 + y0, 5, 1, O[3]); // one shut eye, and the beak going in under
      blob(g, 34, 21 + y0, 14, 8, (x, y, k) => { const row = Math.floor((y - 12) / 5), u = Math.abs(((x + row * 4 + 700) % 7) - 3), v = (y - 12) % 5, lip = 4 - (u >> 1) * 2; return k > 0.86 ? F[y > 21 ? 1 : 3] : y < 16 ? F[4] : v === lip ? F[1] : v > lip ? F[2] : F[3]; });
      for (let i = 10; i < 44; i += 5) R(g, i, 31 + (i % 2), 4, 1, F[1]);
    }, [28, 33.6, 23, 2.6]);
    moving('squirrels', 2, 26, 20, (g, f) => { // five, each round its own tail
      const Q = ['#7a3830', '#b8522a', '#e2783a', '#f8b06a'];
      for (const [x, y, m] of [[8, 6, 1], [17, 6, -1], [5, 13, 1], [21, 13, -1], [13, 13, 1]]) {
        const b = f && m > 0 ? -1 : 0;
        const Z = x === 17 ? ['#b87a74', '#e0a698', '#f4c8b8', '#ffe4d6'] : Q; // one of them is bald
        blob(g, x, y + b, 4.8, 4, (i, j, k) => (k > 0.74 ? Z[0] : pick4(Z, 2.2 - (j - y) * 0.4)));
        for (let a = 0; a < 5; a += 0.35) R(g, Math.round(x + m * Math.cos(a) * 2.6), Math.round(y + b - Math.sin(a) * 1.9), 1, 1, Z[3]);
        R(g, x - m * 3 - (m < 0 ? 0 : 1), y + b, 2, 2, '#fbe3c0'); R(g, x - m * 2, y + b, 1, 1, '#4a2434'); R(g, x - m * 2, y - 3 + b, 1, 1, Z[2]);
      }
    }, [13, 17, 12, 1.8]);

    // ------------------------------------------- the Red Line, streets
    const DULL = ['#7d5a74', '#a07c8c', '#c2a2a6'];
    sprite('awning_butcher', 32, 38, (g) => {
      post(g, 2, 12, 2, 24); post(g, 28, 12, 2, 24); R(g, 3, 13, 26, 11, '#5c3f4c');
      for (const [x, hh, k] of [[6, 7, 0], [11, 9, 1], [17, 6, 0], [22, 8, 1]]) { R(g, x + 1, 13, 1, 3, PAL.stone[2]); if (k) { R(g, x, 16, 3, hh - 3, '#b8505a'); R(g, x, 16, 1, hh - 3, '#dc8078'); R(g, x + 1, 16 + hh - 4, 2, 1, '#f3d8c4'); } else for (let j = 0; j < 2; j++) { R(g, x, 16 + j * 3, 3, 2, '#c4685a'); R(g, x, 16 + j * 3, 1, 1, '#eaa088'); } }
      wood(g, 1, 24, 30, 4); R(g, 3, 28, 26, 7, T[1]); for (let x = 5; x < 28; x += 5) R(g, x, 28, 1, 7, T[0]);
      R(g, 5, 22, 7, 2, '#c4685a'); R(g, 5, 22, 7, 1, '#eaa088'); R(g, 20, 20, 1, 4, T[3]); R(g, 21, 19, 5, 3, PAL.stone[2]); R(g, 21, 19, 5, 1, PAL.stone[3]);
      for (let x = 0; x < 32; x++) { const k = (x >> 2) & 1, a = k ? '#e6d8cc' : '#b0525e', n = 9 + (x & 3 ? 1 : 0); R(g, x, 4, 1, n, a); R(g, x, 4, 1, 1, mix(a, '#ffffff', 0.35)); R(g, x, 10, 1, n - 6, mix(a, '#4a3a80', 0.25)); } R(g, 18, 7, 4, 3, '#9a7a80'); // mended
    }, [17, 35.4, 15, 1.9]);
    sprite('well', 32, 38, (g) => {
      const S = PAL.stone; post(g, 4, 9, 3, 18); post(g, 25, 9, 3, 18); wood(g, 6, 13, 20, 3); R(g, 14, 13, 4, 3, '#d8c09a'); R(g, 15, 16, 1, 7, '#d8c09a');
      blob(g, 15.5, 25, 13, 4.6, (x, y, k) => (k > 0.62 ? S[3] : '#2c2646')); R(g, 9, 26, 12, 2, '#3f5f92'); R(g, 11, 26, 5, 1, '#7fa8cc');
      for (let x = 3; x < 29; x++) { const d = Math.round(Math.sqrt(1 - ((x - 15.5) / 13.2) ** 2) * 4.4); for (let j = 0; j < 8; j++) R(g, x, 25 + d + j - 1, 1, 1, ((x + ((j >> 2) & 1) * 3) % 7 === 0) || j % 4 === 3 ? S[0] : x < 12 ? S[2] : S[1]); }
      for (let k = 0; k < 7; k++) { R(g, 14 - k * 2, 2 + k, 4 + k * 4, 1, k & 1 ? DULL[1] : DULL[2]); } R(g, 1, 9, 30, 2, DULL[0]); R(g, 13, 19, 5, 4, T[2]); R(g, 13, 20, 5, 1, S[2]);
    }, [17, 35, 15, 2]);
    sprite('sugarheap', 20, 16, (g, r) => { // left where it fell
      blob(g, 9.5, 10, 8, 5.4, (x, y, k) => (y > 13 ? null : x + y < 16 ? '#efe0dc' : k > 0.75 ? '#a98aa4' : '#d3b8c0')); blob(g, 7, 7, 4.4, 4, (x, y) => (x + y < 13 ? '#fbf0ea' : '#dcc4ca'));
      for (let i = 0; i < 16; i++) R(g, 3 + ((r() * 13) | 0), 6 + ((r() * 7) | 0), 1, 1, ['#d884a0', '#8fbcae', '#d8b870', '#fffaf4'][i & 3]); R(g, 12, 6, 1, 6, '#f4e6e0'); blob(g, 12, 5, 2.4, 2.4, (x, y) => ((x + y) & 2 ? '#c4607e' : '#e8d4d4'));
    }, [11, 13, 9, 1.8]);
    sprite('feasttable', 34, 26, (g) => { // whatever everybody had, on one cloth
      for (const x of [3, 28]) post(g, x, 16, 2, 8); R(g, 1, 8, 32, 9, '#f0e4d4'); R(g, 1, 8, 32, 1, '#fffaf0'); R(g, 1, 14, 32, 5, '#d6c2c4'); for (let x = 1; x < 33; x++) { if (x & 2) R(g, x, 18, 1, 1, '#b0525e'); if ((x >> 2) & 1) R(g, x, 13, 1, 1, '#c88a94'); }
      blob(g, 8, 8.5, 5, 3.4, (x, y) => (y < 8 ? '#e6a65a' : '#b8703c')); for (const x of [5, 8, 11]) R(g, x, 6, 1, 2, '#f8d090');
      blob(g, 18, 9.5, 4.6, 2.2, () => '#8a8298'); blob(g, 18, 8.6, 3.6, 1.5, () => '#c8643e'); R(g, 16, 8, 2, 1, '#f0a060'); R(g, 17, 3, 1, 3, 'rgba(255,255,255,.55)'); R(g, 19, 1, 1, 3, 'rgba(255,255,255,.4)');
      for (const [x, c] of [[25, '#c2554c'], [28, '#dba43f'], [26, '#8fae5a']]) { blob(g, x, c === '#8fae5a' ? 7 : 9.4, 2, 2, () => c); R(g, x - 1, c === '#8fae5a' ? 6 : 8, 1, 1, '#fff0d0'); } R(g, 13, 11, 2, 2, '#b5764c'); R(g, 22, 11, 2, 2, '#b5764c');
    }, [18, 23.4, 16, 1.9]);
    sprite('handcart', 34, 26, (g) => {
      wood(g, 6, 8, 22, 9); for (let x = 10; x < 28; x += 5) R(g, x, 9, 1, 7, T[0]); R(g, 6, 7, 22, 2, T[3]);
      for (const [x, y, c] of [[9, 5, '#c9a0a8'], [15, 4, '#a8b8a8'], [21, 5, '#d0b888']]) { blob(g, x + 1, y + 1, 4, 3.6, (i, j) => (j > 7 ? null : i + j < x + y + 2 ? mix(c, '#fff8e8', 0.4) : c)); R(g, x, y - 3, 2, 2, mix(c, '#4a3a60', 0.3)); }
      for (let i = 0; i < 6; i++) R(g, 28 + i, 11 - (i >> 1), 2, 2, T[2]); R(g, 28, 17, 2, 6, T[1]);
      blob(g, 14, 18, 5.6, 5.6, (x, y, k) => (k > 0.6 ? T[1] : k < 0.08 ? T[3] : x === 14 || y === 18 || Math.abs(x - 14) === Math.abs(y - 18) ? T[2] : null));
    }, [18, 23.6, 14, 1.9]);
    moving('candles', 2, 18, 18, (g, f) => {
      wood(g, 2, 13, 14, 3);
      for (const [x, hh, c] of [[3, 5, '#e8d0d4'], [7, 8, '#f6e8cc'], [11, 4, '#c8d4c4'], [13, 6, '#f0dcc0']]) { R(g, x, 13 - hh, 2, hh, c); R(g, x, 13 - hh, 1, hh, '#fffaf0'); R(g, x + 1, 14 - hh + 1, 1, 2, '#fffaf0'); R(g, x, 10 - hh + ((f + x) & 1), 1, 2, '#ffd95e'); R(g, x, 12 - hh, 1, 1, '#ff9a3c'); }
    }, [10, 15, 8, 1.6]);
    sprite('bread', 20, 17, (g) => {
      const W = PAL.thatch; const loaf = (x, y, rx, ry) => { blob(g, x, y, rx, ry, (i, j, k) => (j < y - ry * 0.3 ? '#f0b868' : k > 0.75 ? '#a05c38' : '#d08a48')); for (let i = -1; i < 2; i++) R(g, Math.round(x + i * 3), Math.round(y - ry * 0.5), 1, 2, '#fbe0a8'); };
      loaf(6.5, 6.5, 4.6, 3.4); loaf(13, 6, 4.4, 3.2); loaf(10, 8, 4.8, 3.2);
      for (let y = 9; y < 15; y++) for (let x = 2 + (y > 12 ? 1 : 0); x < 18 - (y > 12 ? 1 : 0); x++) R(g, x, y, 1, 1, W[((x >> 1) + (y >> 1)) & 1 ? 1 : 2]); R(g, 1, 9, 18, 1, W[3]);
    }, [11, 14.6, 9, 1.7]);

    // --------------------------------------------- the Red Line, depot
    sprite('tallfence', 16, 42, (g) => { // ten feet of wood: not sturdy, but loud
      R(g, 0, 14, 16, 3, T[1]); R(g, 0, 31, 16, 3, T[1]);
      for (const [x, y, c] of [[0, 3, 0], [4, 1, 1], [8, 4, 0], [12, 2, 1]]) { const a = c ? '#8c6a5e' : '#9d7a68'; R(g, x, y, 4, 38 - y, a); R(g, x + 1, y - 1, 2, 1, a); R(g, x, y, 1, 38 - y, '#bd9a80'); R(g, x + 3, y, 1, 38 - y, '#5e444c'); R(g, x + 1, 15, 1, 1, '#3f2e40'); R(g, x + 1, 32, 1, 1, '#3f2e40'); }
      R(g, 5, 22, 1, 5, '#6b4e52'); R(g, 10, 8, 1, 6, '#6b4e52'); R(g, 9, 26, 2, 2, '#4a3444');
    }); { const g = art.tallfence.getContext('2d'); g.globalCompositeOperation = 'destination-over'; R(g, 0, 38, 16, 3, SHADOW); g.globalCompositeOperation = 'source-over'; }
    const basin = (g, y0) => { // an open stone basin, riding on nothing
      const S = ['#565070', '#7a7390', '#9d96ac', '#c2bcc8', '#e0dade'];
      blob(g, 26, 14 + y0, 24, 9, (x, y, k) => (k > 0.74 ? S[y < 14 + y0 ? 3 : 4] : k > 0.6 ? S[0] : y < 13 + y0 ? '#37304c' : y < 17 + y0 ? '#4a4260' : '#5f5774'));
      for (let x = 2; x < 51; x++) { const u = (x - 26) / 24.2, d = Math.sqrt(Math.max(0, 1 - u * u)), a = Math.round(14 + y0 + d * 9), b = Math.round(21 + y0 + d * 9); for (let y = a; y < b; y++) R(g, x, y, 1, 1, y === a ? S[4] : y >= b - 2 ? S[0] : pick4(S, 2.7 - u * 1.1 - (y - a) * 0.12 + (rnd2(x >> 1, y) - 0.5) * 0.7)); }
      for (let i = 0; i < 9; i++) { const x = 9 + i * 4, d = Math.round(Math.sqrt(1 - ((x - 26) / 24.2) ** 2) * 9), y = 18 + y0 + d; R(g, x, y, 2, 3, RUNE[0]); R(g, x + (i & 1), y + (i % 3), 1, 1, RUNE[2]); R(g, x + ((i + 1) & 1), y + ((i + 1) % 3), 1, 1, RUNE[1]); }
      R(g, 12, 19 + y0, 1, 5, S[0]); R(g, 13, 22 + y0, 1, 4, S[0]);
    };
    const lifted = (name, dy) => { for (const c of vary[name]) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 26, 34 + dy, 17, 2.4, (x) => (x % 5 < 2 ? 'rgba(190,232,255,.75)' : 'rgba(95,180,255,.5)')); blob(g, 26, 34 + dy, 24, 4.6, () => SHADOW); g.globalCompositeOperation = 'source-over'; } };
    moving('cargocar', 2, 54, 40, (g, f) => basin(g, f)); lifted('cargocar', 0);
    // Bramblebeard's table: a car that is off its rail, so it stands on the ground, with a cloth over the middle of it. `yardcar` is the same one after the cloth is folded.
    moving('chaincar', 2, 54, 40, (g, f) => { basin(g, f); for (let k = 0; k < 13; k++) { const x = 8 + k * 3, y = Math.round(9 + f + Math.sin(k / 12 * 3.14) * 9); R(g, x, y, 3, 3, k & 1 ? '#4a3c50' : '#c0b0b0'); R(g, x + 1, y + 1, 1, 1, '#2a2036'); } for (const x of [6, 45]) for (let y = 12; y < 37; y += 3) { R(g, x, y + (y < 14 ? f : 0), 2, 3, (y / 3 | 0) & 1 ? '#8a7c88' : '#c0b0b0'); } for (const x of [4, 43]) { R(g, x, 35, 6, 3, '#4a4660'); R(g, x, 35, 6, 1, '#a8a4c4'); } }); lifted('chaincar', 0); // it wants to go up
    const grounded = [27, 41, 25, 3.4];
    sprite('yardcar', 54, 46, (g) => basin(g, 13), grounded);
    sprite('tablecar', 54, 46, (g) => {
      basin(g, 13); const C = ['#8e3040', '#c04a50', '#f6e9d8', '#d9bfb4'];
      for (let x = 9; x < 44; x++) {
        const d = Math.sqrt(1 - ((x - 26) / 25) ** 2) * 9.6, y0 = Math.round(27 - d), y1 = Math.round(27 + d), hem = y1 + 5 + ((x >> 2) & 1), edge = x === 9 || x === 43;
        for (let y = y0; y < hem; y++) { const odd = ((x - 1) >> 2) + ((y - (y < y1 ? 0 : 1)) >> 2) & 1, front = y >= y1; R(g, x, y, 1, 1, y === y1 - 1 ? (odd ? '#dd7470' : '#fffaf0') : y === hem - 1 ? C[0] : odd ? C[front || edge ? 0 : 1] : C[front || edge ? 3 : 2]); }
      }
      const mug = (x, y, side) => { R(g, x, y, 5, 6, T[1]); R(g, x, y, 2, 6, T[3]); R(g, x, y + 2, 5, 1, '#8a8298'); R(g, x + (side ? 5 : -1), y + 2, 1, 3, T[2]); R(g, x, y - 1, 5, 2, '#fff3d6'); R(g, x + 1, y - 2, 2, 1, '#fffaf0'); };
      mug(13, 19, 0); mug(28, 18, 1); mug(35, 27, 1); mug(16, 28, 0);
      blob(g, 25, 28, 5.4, 2.6, () => '#e9e2ea'); blob(g, 25, 27.4, 3.8, 1.9, (x, y) => (y < 27 ? '#f0b868' : '#c07a40')); R(g, 23, 26, 1, 2, '#fbe0a8'); R(g, 26, 26, 1, 2, '#fbe0a8');
      R(g, 36, 13, 7, 9, '#c9822c'); R(g, 36, 13, 2, 9, '#f2bd55'); R(g, 42, 14, 1, 8, '#8a5226'); R(g, 37, 10, 5, 3, '#f6dc9a'); R(g, 37, 9, 5, 1, T[2]); R(g, 38, 15, 3, 3, '#fff0c8'); // the honey stuff
    }, grounded);
    // The same car, heaped. The heap goes in the basin, so it is painted back to front inside the rim.
    const heaped = (name, one, rows) => { moving(name, 2, 54, 54, (g, f) => { basin(g, f + 14); for (const [y, half, q, n] of rows) for (let i = 0; i < n; i++) { const x = 26 + (n > 1 ? (i / (n - 1)) * 2 - 1 : 0) * half; one(g, x + (rnd2(i, y) - 0.5) * 1.4, y + f + (rnd2(y, i) - 0.5) * 1.6, q, n < 5 ? i + y : 0); } }); lifted(name, 14); };
    heaped('cabbagecar', cabbage, [[20, 13, 5, 4], [14, 8, 5, 3], [24, 18, 5, 5], [18, 11, 5.4, 3], [11, 0, 5, 1], [28, 14, 5.4, 4]]);
    heaped('turnipcar', turnip, [[13, 9, 4.2, 3], [16, 14, 4.2, 4], [20, 17, 4.4, 5], [24, 18, 4.4, 5], [28, 16, 4.4, 4], [32, 9, 4.2, 3]]);
    heaped('onioncar', onion, [[10, 3, 4, 2], [14, 9, 4, 4], [18, 14, 4, 5], [22, 18, 4, 6], [26, 16, 4.2, 5], [30, 10, 4.2, 4]]);
    sprite('chains', 18, 14, (g) => {
      const link = (x, y, flat) => { if (flat) { R(g, x, y, 4, 3, '#8a7c88'); R(g, x + 1, y + 1, 2, 1, '#4a3c50'); R(g, x, y, 4, 1, '#c0b0b0'); } else { R(g, x, y, 2, 4, '#7a5a54'); R(g, x, y, 1, 4, '#b08070'); } };
      for (const [x, y, k] of [[2, 9, 1], [5, 7, 0], [6, 9, 1], [9, 8, 0], [10, 9, 1], [13, 7, 0], [4, 5, 1], [7, 4, 0], [8, 5, 1], [11, 4, 0], [6, 2, 1]]) link(x, y, k);
    }, [10, 11.6, 8, 1.7]);
    sprite('cat', 18, 18, (g) => { // it was here before you
      const C = ['#4a3a50', '#6a566a', '#8c7480', '#b09a98']; blob(g, 9, 12, 4.4, 4.6, (x, y) => pick4(C, 2.6 - (x - 8) * 0.25 - (y - 12) * 0.15)); blob(g, 8, 6, 4, 3.4, (x, y) => pick4(C, 2.8 - (x - 7) * 0.2 - (y - 6) * 0.2));
      R(g, 4, 1, 2, 3, C[2]); R(g, 10, 1, 2, 3, C[1]); R(g, 5, 3, 1, 1, '#e8a0a0'); R(g, 6, 6, 1, 2, '#ffe06a'); R(g, 10, 6, 1, 2, '#ffe06a'); R(g, 8, 8, 1, 1, '#e8a0a0'); R(g, 6, 15, 2, 2, C[3]); R(g, 9, 15, 2, 2, C[3]);
      for (const y of [10, 12]) R(g, 11, y, 2, 1, C[0]); for (let i = 0; i < 6; i++) R(g, 13 + (i > 3 ? 1 : 0), 16 - i, 2, 2, C[i > 4 ? 3 : 1]);
    }, [10, 16, 7, 1.6]);

    // -------------------------------------------------- the College, outside
    { const S = ASHLAR, cut = ['#b8aec4', '#d8d0dc', '#f0eaee', '#ffffff'], G = ['#a8742c', '#e2b04a', '#ffe08a'];
      sprite('archway', 82, 80, (g, r) => { // three cells of way through, a pier each side
        const cx = 40.5, spring = 40, inner = 25, outer = 38;
        for (let y = 2; y < 77; y++) for (let x = 0; x < 82; x++) {
          const dx = x - cx, side = Math.abs(dx); let on;
          if (y >= spring) on = side > inner && side < outer; else { const d = Math.hypot(dx, (y - spring) * 0.94); on = d > inner && d < outer || (y > 14 && side > 29 && side < outer); }
          if (!on) continue;
          const row = Math.floor(y / 6), a = x + (row & 1) * 5, j = y % 6, t = rnd2(Math.floor(a / 10), row + (x > 40 ? 9 : 0));
          let c = j === 5 || a % 10 === 9 ? S[1] : j === 0 ? S[3] : t > 0.78 ? S[3] : t < 0.15 ? mix(S[2], S[1], 0.5) : S[2];
          if (y < spring && Math.hypot(dx, (y - spring) * 0.94) <= outer) { const an = Math.floor((Math.atan2(spring - y, dx) / Math.PI) * 15), d = Math.hypot(dx, (y - spring) * 0.94), f = (Math.atan2(spring - y, dx) / Math.PI) * 15 - an; if (d < outer - 3) c = f < 0.09 || d < inner + 1 ? S[1] : an & 1 ? S[3] : S[2]; else c = d > outer - 1.4 ? S[4] : S[3]; }
          if (x > cx && (side > outer - 2 || (y >= spring && side < inner + 2))) c = S[1];
          R(g, x, y, 1, 1, c);
        }
        for (const x of [1, 65]) { for (const [y, hh] of [[38, 4], [70, 7]]) { R(g, x, y, 16, hh, S[3]); R(g, x, y, 16, 1, S[4]); R(g, x, y + hh - 1, 16, 1, S[0]); } }
        // the seal, cut again not long ago: paler than everything round it, and not a chip on it
        blob(g, 40.5, 13, 12.4, 12, (x, y, k) => (k > 0.84 ? (x + y < 53 ? cut[3] : cut[0]) : k > 0.7 ? cut[1] : cut[2]));
        for (let i = 0; i < 6; i++) { const a0 = -Math.PI / 2 + (i * Math.PI) / 3, a1 = a0 + Math.PI / 3; for (let k = 0; k <= 8; k++) { const u = k / 8, x = 40.5 + (Math.cos(a0) * (1 - u) + Math.cos(a1) * u) * 8, y = 13 + (Math.sin(a0) * (1 - u) + Math.sin(a1) * u) * 8; R(g, Math.round(x), Math.round(y), 1, 1, '#7d6f98'); } R(g, Math.round(40.5 + Math.cos(a0) * 8) - 1, Math.round(13 + Math.sin(a0) * 8) - 1, 2, 2, G[1]); }
        R(g, 36, 11, 4, 5, '#8f80ac'); R(g, 41, 11, 4, 5, '#8f80ac'); R(g, 36, 10, 4, 5, '#ffffff'); R(g, 41, 10, 4, 5, '#ffffff'); R(g, 37, 12, 2, 1, '#b8aec4'); R(g, 42, 12, 2, 1, '#b8aec4'); // an open book
        for (let i = 0; i < 9; i++) R(g, (r() * 14 + (i & 1 ? 1 : 66)) | 0, 75 + (i % 3 ? 1 : 0), 2, 1, cut[2 + (i & 1)]); // the dust from it, not all swept up
      }, [42, 76, 1, 1]);
      { const g = art.archway.getContext('2d'); g.globalCompositeOperation = 'destination-over'; for (const x of [12, 76]) blob(g, x - 2, 76, 10, 2.6, () => SHADOW); g.globalCompositeOperation = 'source-over'; }
    }
    sprite('fallenbeam', 52, 30, (g, r) => { // it was holding something up
      const B = ['#2c2036', '#4a3440', '#75503f', '#9c7048', '#c49460'];
      for (let i = 0; i < 46; i++) { const y = Math.round(20 - i * 0.24 + (i > 41 ? (i - 41) * 0.8 : 0)), burnt = clamp((i - 26) / 14, 0, 1); for (let j = 0; j < 9; j++) { if (i < 3 && (j + i) % 3 === 0 || i > 40 && rnd2(i, j) < (i - 40) / 6) continue; const c = j === 0 ? B[4] : j < 3 ? B[3] : j < 7 ? (rnd2(i >> 2, j) > 0.7 ? B[1] : B[2]) : B[1]; R(g, 3 + i, y + j, 1, 1, mix(c, B[0], burnt * (0.55 + rnd2(i, j) * 0.45))); } }
      for (const x of [12, 27]) { const y = Math.round(20 - (x - 3) * 0.24); R(g, x, y - 1, 3, 11, '#6b6480'); R(g, x, y - 1, 1, 11, '#b5aec0'); R(g, x + 1, y + 2, 1, 1, '#d8d2da'); }
      for (const [x, y, w] of [[2, 25, 5], [17, 26, 6], [31, 23, 5], [42, 20, 4]]) { R(g, x, y, w, 3, ASHLAR[2]); R(g, x, y, w, 1, ASHLAR[4]); R(g, x, y + 2, w, 1, ASHLAR[0]); }
      for (const [x, y] of [[44, 11], [40, 13]]) R(g, x, y, 1, 1, '#ff8a4a');
    }, [27, 27, 24, 2.4]);
    moving('floatstone', 4, 18, 26, (g, f) => { // step on when it is your turn
      const y = 9 + [0, -1, -2, -1][f], S = ASHLAR;
      for (let j = 0; j < 11; j++) { const q = [7, 7, 7, 6, 6, 5, 4, 4, 3, 2, 1][j]; for (let i = -q; i <= q; i++) R(g, 8 + i, y + 2 + j, 1, 1, rnd2(i + 9, j >> 1) > 0.8 ? S[2] : i < -q + 2 ? S[2] : i > q * 0.3 ? S[0] : S[1]); } blob(g, 8.5, y + 1.4, 7.4, 3.4, (i, j, k) => (k > 0.72 && i + j < 9 + y ? S[4] : S[3])); R(g, 5, y + 1, 4, 1, S[2]); R(g, 10, y + 2, 3, 1, S[2]);
      R(g, 4, y + 6, 2, 1, RUNE[1]); R(g, 7, y + 7, 1, 2, RUNE[2]); R(g, 8, y + 7, 2, 1, RUNE[1]); R(g, 11, y + 6, 1, 2, RUNE[1]);
    }, null);
    for (const [f, c] of vary.floatstone.entries()) pool(c, 9, 23.4, 6 - [0, 0.6, 1.2, 0.6][f], 1.6);
    sprite('bobsbones', 22, 44, (g) => { // still on its feet. A robe from the belt down, and nobody from the belt up
      const C = ['#4a4248', '#5f584f', '#7a7268', '#968d7e'], B = BONE;
      for (let y = 0; y < 15; y++) { const q = 5 + (y >> 2); for (let x = -q; x < q; x++) { if (y > 11 && (x * 3 + 40) % 5 < y - 11) continue; R(g, 10 + x, 24 + y, 1, 1, x < -q + 2 ? C[3] : (x + 20) % 4 === 0 ? C[0] : x > q - 3 ? C[0] : x > 1 ? C[1] : C[2]); } }
      R(g, 6, 37, 3, 4, '#c79c84'); R(g, 11, 37, 3, 4, '#b48a78'); R(g, 5, 40, 4, 2, '#d8b196'); R(g, 11, 40, 4, 2, '#c79c84'); R(g, 5, 23, 10, 2, '#8a6a4c'); R(g, 5, 23, 10, 1, '#b08a5c');
      R(g, 9, 11, 2, 12, B[2]); for (let y = 12; y < 23; y += 2) R(g, 9, y, 2, 1, B[0]); // a spine
      for (const [y, q] of [[12, 5], [14, 6], [16, 5], [18, 4]]) { R(g, 10 - q, y, q * 2, 1, B[3]); R(g, 10 - q, y + 1, 1, 1, B[1]); R(g, 9 + q, y + 1, 1, 1, B[0]); } R(g, 4, 11, 12, 1, B[2]); R(g, 6, 21, 8, 2, B[2]); R(g, 7, 22, 2, 1, B[0]); R(g, 11, 22, 2, 1, B[0]);
      for (const x of [2, 16]) { R(g, x, 12, 2, 6, B[2]); R(g, x + (x < 9 ? 0 : 0), 18, 2, 1, B[0]); R(g, x + (x < 9 ? -1 : 1), 19, 2, 6, B[1]); for (const k of [0, 1, 2]) R(g, x + (x < 9 ? -1 : 0) + k, 25, 1, 2, B[2]); }
      blob(g, 9.5, 5.6, 5, 4.8, (x, y, k) => (x + y < 13 ? B[3] : k > 0.72 && x > 10 ? B[1] : B[2])); R(g, 7, 9, 6, 2, B[1]); for (const x of [7, 9, 11]) R(g, x, 9, 1, 2, B[3]);
      R(g, 6, 5, 3, 3, '#3d2f42'); R(g, 11, 5, 3, 3, '#3d2f42'); R(g, 9, 8, 1, 1, '#6b5560');
      R(g, 12, 15, 1, 6, PAL.leaf[2]); R(g, 13, 18, 2, 1, PAL.leaf[3]); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) R(g, 12 + i, 14 + j, 1, 1, '#ff6f8c'); R(g, 12, 14, 1, 1, '#ffe08a'); // somebody comes and changes it
      for (const [x, y] of [[1, 41], [17, 40], [3, 42], [15, 42]]) R(g, x, y, 3, 1, SET[3]); // sand
    }, [11, 41.6, 8.5, 1.9]);

    // --------------------------------------------------- the College, inside
    const LEATHER = ['#8a3a4e', '#3f5f8e', '#3f7a62', '#b0763a', '#6d4a92', '#a84f3c', '#4a4a72', '#c79a4c'], BRASS = ['#7a5230', '#b8843c', '#e2b456', '#ffe6a0'], PAPER = ['#cdb491', '#efe0ba', '#fff8e2'];
    const spines = (g, r, x0, x1, y, tall) => { // books upright on y, with a gap here and there and one leaning
      for (let x = x0; x < x1;) { const w = r() < 0.3 ? 3 : 2, hh = tall - ((r() * 3) | 0), c = LEATHER[(r() * 8) | 0]; if (x + w > x1) break; if (r() > 0.07) { R(g, x, y - hh, w, hh, c); R(g, x, y - hh, 1, hh, mix(c, '#fff0c8', 0.35)); if (w > 2) R(g, x + 2, y - hh, 1, hh, mix(c, '#2a1840', 0.35)); if (r() > 0.4) R(g, x, y - hh + 2, w, 1, BRASS[2]); } x += w; }
    };
    vary.tallshelf = [0, 1, 2, 3].map((n) => { // to the ceiling, side by side, no gap between them
      const c = cvs(16, 46), g = c.getContext('2d'), r = rngFrom(hash('tallshelf' + n));
      R(g, 0, 0, 16, 46, T[0]); R(g, 1, 4, 14, 40, '#4b2d44'); R(g, 0, 0, 16, 4, T[2]); R(g, 0, 0, 16, 1, T[3]); R(g, 0, 3, 16, 1, T[1]); R(g, 6, 1, 4, 2, BRASS[2]);
      for (const y of [12, 20, 28, 36, 43]) { spines(g, r, 1, 15, y, 7); if (r() < 0.35) { const x = 2 + ((r() * 6) | 0); R(g, x, y - 7, 6, 7, '#4b2d44'); for (const [k, col] of [[2, 0], [4, 3], [6, 1]]) { R(g, x, y - k, 6, 2, LEATHER[(col + n) & 7]); R(g, x + 5, y - k, 1, 2, PAPER[2]); } } R(g, 0, y, 16, 1, T[3]); R(g, 0, y + 1, 16, 1, T[1]); }
      R(g, 0, 4, 1, 42, T[2]); R(g, 15, 4, 1, 42, T[1]); return [c];
    });
    art.tallshelf = vary.tallshelf[0][0];
    vary.notice = [['#fff8e2', '#d2574a'], ['#f3e6bd', '#4f86c0'], ['#fbeef2', '#d9a53a']].map(([paper, pin], n) => { // a card on the wall, pinned by somebody in a hurry
      const c = cvs(16, 16), g = c.getContext('2d'), x = 4 + (n & 1), y = 3; R(g, x + 1, y + 1, 8, 8, 'rgba(70,34,52,.34)'); R(g, x, y, 8, 8, paper); R(g, x + 7, y, 1, 8, mix(paper, '#8a6a7c', 0.3)); R(g, x, y + 7, 8, 1, mix(paper, '#8a6a7c', 0.4)); R(g, x + 6, y + 7, 2, 1, mix(paper, '#8a6a7c', 0.65));
      R(g, x + 1, y + 2, [5, 4, 5][n], 1, '#4a3a5c'); R(g, x + 1, y + 4, [4, 5, 5][n], 1, '#9a8494'); R(g, x + 1, y + 5, [5, 3, 4][n], 1, '#9a8494'); if (n === 1) R(g, x + 5, y + 5, 2, 2, '#c8503f'); R(g, x + 3, y - 1, 2, 2, pin); R(g, x + 3, y - 1, 1, 1, '#ffffff'); return [c];
    });
    art.notice = vary.notice[0][0];
    sprite('crystalpile', 32, 46, (g, r) => { // soul crystals, heaped to the ceiling. Something in each of them is awake
      const INK = [['#4a2f86', '#7a4fc8', '#ae84f0', '#e6d2ff'], ['#7a2c74', '#c0509e', '#f08cc8', '#ffd8f0'], ['#2c4a8e', '#4a86cc', '#86c4f4', '#dcf4ff'], ['#2a6a72', '#48aaa4', '#8ce4d0', '#e0fff4']];
      const gem = (x, y, h, w, lean, k) => { const C = INK[k]; for (let j = 0; j < h; j++) { const q = j < w ? (j + 1) / w : j > h - 3 ? (h - j) / 3 : 1, a = w / 2 * q, cx = x + lean * (1 - j / h); for (let i = Math.round(cx - a); i < cx + a; i++) R(g, i, y - h + j, 1, 1, i < cx - a * 0.35 ? C[3] : i < cx + a * 0.15 ? C[2] : i < cx + a * 0.6 ? C[1] : C[0]); } };
      for (let row = 0; row < 7; row++) for (let i = 0; i < 7; i++) { const half = 5 + row * 1.6, x = 16 + ((i + 0.5) / 7 * 2 - 1) * half + (r() - 0.5) * 3; gem(clamp(x, 4, 28), 15 + row * 4.8, 8 + r() * 6, 4 + r() * 2.4, (x - 16) * 0.32 + (r() - 0.5) * 3, r() < 0.55 ? 0 : 1 + ((r() * 3) | 0)); }
      for (const [x, y] of [[9, 20], [19, 12], [24, 30], [13, 33], [20, 25]]) { R(g, x, y - 1, 1, 3, '#ffffff'); R(g, x - 1, y, 3, 1, '#ffffff'); }
    });
    sprite('couch', 32, 24, (g) => { // where Fillibus lounges. It has been set alight, and forgiven
      const C = ['#5c2350', '#8a3a72', '#b8568e', '#e08ab0'];
      R(g, 3, 4, 26, 11, C[2]); R(g, 4, 3, 24, 1, C[3]); R(g, 3, 5, 26, 1, C[3]); R(g, 15, 5, 2, 9, C[1]); for (const x of [9, 22]) for (const y of [8, 11]) { R(g, x, y, 1, 1, C[0]); R(g, x + 1, y - 1, 1, 1, C[3]); }
      R(g, 4, 13, 24, 6, C[2]); R(g, 4, 13, 24, 2, C[3]); R(g, 15, 13, 2, 6, C[1]); R(g, 4, 18, 24, 2, C[1]); for (const x of [1, 26]) { R(g, x, 9, 5, 11, C[2]); R(g, x, 8, 5, 2, C[3]); R(g, x + 4, 10, 1, 10, C[1]); R(g, x + 1, 11, 2, 2, C[1]); } R(g, 2, 20, 28, 1, C[0]); for (const x of [3, 27]) R(g, x, 21, 2, 2, PAL.timber[1]);
      R(g, 6, 9, 6, 5, '#e2b456'); R(g, 6, 9, 6, 1, '#ffe08a'); R(g, 11, 10, 1, 4, '#b8843c'); blob(g, 24, 15.5, 2, 1.4, () => '#3a2034'); // a cushion, and the hole that spell made
    }, [16, 21.6, 14.4, 2]);
    vary.bleachers = [0, 1, 2, 3].map((n) => { // benches up the wall, one above the other, no gap between them
      const c = cvs(16, 46), g = c.getContext('2d'); R(g, 0, 0, 16, 46, DEEP[0]);
      for (let k = 0; k < 5; k++) { const y = 4 + k * 8.4 | 0; R(g, 0, y, 16, 3, PAL.timber[2]); R(g, 0, y, 16, 1, PAL.timber[3]); R(g, 0, y + 2, 16, 1, PAL.timber[1]); R(g, 0, y + 3, 16, 1, '#1b1730'); R(g, 0, y + 4, 16, 4, DEEP[1]); R(g, 0, y + 4, 16, 1, DEEP[2]); R(g, 3, y + 3, 2, 5, PAL.timber[0]); R(g, 11, y + 3, 2, 5, PAL.timber[0]); if (rnd2(k, n + 3) > 0.55) R(g, 2 + Math.floor(rnd2(n, k) * 9), y, 4, 2, '#4a3440'); }
      R(g, 0, 45, 16, 1, '#1b1730'); return [c];
    });
    art.bleachers = vary.bleachers[0][0];
    sprite('bowl', 16, 12, (g) => { // water, and a crumb of shortbread, for nobody anybody has seen
      blob(g, 7, 7, 5.6, 3.2, (x, y, k) => (y > 7 ? '#8fa4cc' : '#e8eefa')); blob(g, 7, 6, 4.2, 1.9, (x, y) => (x + y < 12 ? '#d2f4ff' : '#6cbce4')); R(g, 3, 8, 7, 1, '#5a78b8'); R(g, 5, 5, 2, 1, '#ffffff'); R(g, 12, 8, 3, 2, '#e8c078'); R(g, 12, 8, 2, 1, '#ffe4a4'); R(g, 14, 10, 1, 1, '#c8985a'); R(g, 11, 10, 1, 1, '#e8c078');
    }, [7.5, 9.4, 7, 1.8]);
    sprite('ladder', 18, 46, (g) => { // on a rail, so it can be pushed along
      for (let y = 2; y < 44; y++) { const x = 4 + Math.round((44 - y) * 0.03); R(g, x, y, 2, 1, T[3]); R(g, x + 1, y, 1, 1, T[2]); R(g, x + 9 - Math.round((44 - y) * 0.03), y, 2, 1, T[2]); }
      for (let y = 7; y < 42; y += 6) { R(g, 6, y, 8, 2, T[3]); R(g, 6, y + 1, 8, 1, T[1]); } R(g, 2, 2, 14, 2, BRASS[1]); R(g, 2, 2, 14, 1, BRASS[3]); for (const x of [3, 12]) R(g, x, 42, 4, 3, BRASS[0]);
    }, [10, 44, 7, 1.4]);
    const desk = (g, w, y, hh) => { // a good desk seen from the front: a lit top and panels
      R(g, 0, y, w, 7, topT); R(g, 0, y, w, 1, topL); R(g, 0, y + 6, w, 1, T[3]); for (const [x, j, n] of [[4, 3, 8], [16, 4, 9], [9, 5, 5]]) R(g, x, y + j - 1, n, 1, '#d09a62');
      R(g, 1, y + 7, w - 2, hh - 7, T[1]); R(g, 1, y + 7, w - 2, 1, T[0]); for (let x = 3; x < w - 6; x += 9) { R(g, x, y + 9, 7, hh - 12, T[2]); R(g, x, y + 9, 7, 1, T[0]); R(g, x + 6, y + 9, 1, hh - 12, T[3]); } R(g, 1, y + hh - 2, w - 2, 2, T[0]);
    };
    sprite('visitordesk', 32, 30, (g) => { // sign in, get a chit, get it stamped
      desk(g, 32, 9, 19); R(g, 3, 8, 11, 6, PAPER[1]); R(g, 3, 8, 11, 1, PAPER[2]); R(g, 8, 8, 1, 6, PAPER[0]); for (const [x, y, w] of [[4, 10, 3], [4, 12, 3], [10, 10, 3], [10, 12, 2]]) R(g, x, y, w, 1, '#8d7aa0');
      R(g, 18, 5, 2, 3, T[2]); R(g, 17, 8, 4, 2, '#a83c50'); R(g, 17, 10, 4, 1, '#6d2a40'); R(g, 17, 5, 4, 1, T[3]); // the stamp
      blob(g, 26.5, 10, 3, 2.6, (x, y) => (y > 10 ? BRASS[1] : x < 26 ? BRASS[3] : BRASS[2])); R(g, 26, 6, 1, 2, BRASS[1]); R(g, 23, 12, 7, 1, BRASS[0]); // a bell
      R(g, 11, 19, 10, 5, PAPER[1]); R(g, 11, 19, 10, 1, PAPER[2]); R(g, 13, 21, 6, 1, '#7d5f86');
    }, [17, 28.4, 15, 1.6]);
    sprite('readtable', 32, 30, (g) => { // somebody's place, kept
      R(g, 2, 17, 3, 11, T[1]); R(g, 27, 17, 3, 11, T[1]); R(g, 2, 17, 1, 11, T[2]); R(g, 27, 17, 1, 11, T[2]); R(g, 0, 9, 32, 8, topT); R(g, 0, 9, 32, 1, topL); R(g, 0, 16, 32, 2, T[2]); R(g, 0, 18, 32, 1, T[0]); R(g, 5, 14, 9, 1, '#d09a62'); R(g, 20, 11, 8, 1, '#d09a62');
      R(g, 15, 6, 2, 6, BRASS[2]); R(g, 13, 12, 6, 1, BRASS[1]); R(g, 11, 2, 10, 4, '#3f9470'); R(g, 12, 1, 8, 1, '#7cc8a0'); R(g, 11, 2, 3, 3, '#7cc8a0'); R(g, 11, 6, 10, 1, '#ffeeaa'); // a green lamp
      R(g, 2, 10, 5, 5, PAPER[2]); R(g, 7, 10, 5, 5, PAPER[1]); R(g, 1, 14, 12, 1, LEATHER[0]); for (const y of [11, 13]) { R(g, 3, y, 3, 1, '#a99ab4'); R(g, 8, y, 3, 1, '#a99ab4'); }
      for (const [k, c] of [[0, 1], [2, 3], [4, 4]]) { R(g, 22 + (k >> 1), 12 - k, 8, 2, LEATHER[c]); R(g, 22 + (k >> 1), 12 - k, 8, 1, mix(LEATHER[c], '#fff0c8', 0.35)); R(g, 29 + (k >> 1), 12 - k, 1, 2, PAPER[2]); }
    }, [17, 28.2, 15, 1.7]);
    moving('flyingbook', 4, 22, 36, (g, f) => { // on its way to whoever wrote the chit
      const y = 9 + [0, 1, 2, 1][f], lift = [-4, -1, 3, -1][f];
      for (const m of [-1, 1]) for (let i = 1; i < 9; i++) { const yy = Math.round(y + (lift * i) / 8 + (i > 4 ? 0 : -1)), x = 10 + m * i; R(g, x, yy, 1, 5, i > 7 ? LEATHER[4] : m < 0 ? PAPER[2] : PAPER[1]); R(g, x, yy + 5, 1, 1, LEATHER[4]); if (i > 1 && i < 7) { R(g, x, yy + 1, 1, 1, '#b9a8c0'); R(g, x, yy + 3, 1, 1, '#b9a8c0'); } }
      R(g, 10, y - 1, 1, 7, PAPER[0]); R(g, 10, y + 5, 1, 2, '#4a2f6a'); R(g, 11, y + 7, 1, 3, '#e0483e');
    }, null);
    for (const [f, c] of vary.flyingbook.entries()) pool(c, 10.5, 33.4, 6.5 - [0.8, 0.4, 0, 0.4][f], 1.5);

    // ------------------------------------- Abjuration: the common room, and the library over it after dark
    { // small runes, cut or written: three across and five down. The shapes are made up
      const GLYPH = ['101111101001010', '010101010111010', '110100111001011', '100110101011001', '111001010100111', '010111010101101', '011010110010110'];
      const glyph = (g, n, x, y, col) => { [...GLYPH[n % GLYPH.length]].forEach((b, i) => { if (b === '1') R(g, x + (i % 3), y + ((i / 3) | 0), 1, 1, col); }); };
      const VELVET = ['#5e1634', '#94243e', '#c43c4c', '#e8685e', '#ffa488'];
      sprite('velvetcouch', 32, 28, (g) => { // the best seat in the room, and everybody knows it
        const V = VELVET;
        for (let x = 2; x < 30; x++) { const top = 5 - Math.round(3 * Math.sin((x - 2) / 27 * Math.PI)); R(g, x, top, 1, 2, x < 16 ? T[3] : T[2]); R(g, x, top + 2, 1, 15 - top, V[2]); R(g, x, top + 2, 1, 1, V[3]); } // a back that rises in the middle, with wood along it
        R(g, 14, 1, 4, 2, BRASS[2]); R(g, 14, 1, 2, 1, BRASS[3]);
        for (const [y, x0] of [[7, 9], [11, 6]]) for (let x = x0; x < 27; x += 6) { R(g, x, y, 1, 1, V[0]); R(g, x - 1, y - 1, 1, 1, V[1]); R(g, x + 1, y - 1, 1, 1, V[1]); R(g, x - 1, y + 1, 2, 1, V[3]); }
        R(g, 5, 14, 22, 1, V[0]); R(g, 5, 15, 22, 6, V[2]); R(g, 5, 15, 22, 2, V[3]); R(g, 7, 15, 6, 1, V[4]); R(g, 18, 15, 5, 1, V[4]); R(g, 16, 15, 1, 6, V[1]); R(g, 5, 20, 22, 1, V[1]);
        for (const m of [0, 1]) { const x = m ? 26 : 1; R(g, x, 12, 5, 10, V[m ? 1 : 2]); R(g, m ? 26 : 5, 12, 1, 10, V[m ? 2 : 1]); blob(g, x + 2, 11, 2.6, 2.6, (i, j, k) => (k < 0.2 ? BRASS[2] : i + j < x + 12 ? V[4] : i + j < x + 14 ? V[3] : V[1])); } // the arms roll over
        R(g, 1, 22, 30, 2, T[2]); R(g, 1, 22, 30, 1, T[3]); for (let x = 3; x < 30; x += 3) R(g, x, 22, 1, 1, BRASS[2]); for (const x of [2, 27]) { R(g, x, 24, 3, 1, T[1]); R(g, x + (x < 9 ? 0 : 1), 25, 2, 1, BRASS[1]); }
        for (let x = 20; x < 28; x++) { const n = 9 + ((x >> 1) & 1); R(g, x, 6, 1, n, x % 4 < 2 ? '#5fa8c4' : '#8fd0dc'); R(g, x, 6, 1, 1, '#d8f4f8'); R(g, x, 5 + n, 1, 1, '#fff8e2'); } R(g, 9, 13, 5, 6, '#fff8e2'); for (const y of [14, 16]) R(g, 10, y, 3, 1, '#8d7aa0'); R(g, 9, 18, 5, 1, '#d8c4a0'); // a blanket over the back, and the list
      }, [16, 25.4, 14.4, 2]);
      moving('runecouch', 4, 32, 26, (g, f, r) => { // cut from one stone. It is a great deal softer than it looks
        const S = ASHLAR, on = [0, 1, 2, 1][f], INKS = [mix(RUNE[0], S[1], 0.72), mix(RUNE[1], S[1], 0.62), mix(RUNE[1], S[1], 0.34)];
        const slab = (x, y, w, hh, k = 0) => { R(g, x, y, w, hh, S[2 - k]); R(g, x, y, w, 1, S[4 - k]); R(g, x, y, 1, hh, S[3 - k]); R(g, x + w - 1, y + 1, 1, hh - 1, S[1 - k] || S[0]); };
        slab(3, 3, 26, 12); R(g, 3, 3, 1, 1, S[1]); R(g, 28, 3, 1, 1, S[0]); R(g, 6, 5, 20, 8, S[1]); R(g, 6, 5, 20, 1, S[0]); R(g, 6, 12, 20, 1, S[3]);
        for (let i = 0; i < 3; i++) glyph(g, i * 2 + 1, 8 + i * 6 + (i >> 1), 6, INKS[on]);
        slab(5, 14, 22, 4); R(g, 5, 14, 22, 2, S[4]); R(g, 9, 15, 5, 1, S[3]); R(g, 18, 15, 6, 1, S[3]); slab(5, 18, 22, 5, 1); // a seat, worn to the shape of whoever sits in it
        for (const x of [1, 26]) { slab(x, 9, 5, 14); R(g, x, 9, 5, 2, S[4]); glyph(g, x < 9 ? 4 : 5, x + 1, 13, INKS[on]); }
        for (let i = 0; i < 9; i++) R(g, 3 + ((r() * 26) | 0), 16 + ((r() * 7) | 0), 1, 1, S[1]); R(g, 20, 19, 1, 2, S[0]); R(g, 21, 21, 1, 2, S[0]);
      }, [16, 23.4, 14.8, 2]);
      for (const [name, runes] of [['hearth', true], ['hearthplain', false]]) moving(name, 4, 32, 46, (g, f) => { // it roars. Somebody has left the kettle where it will stay hot
        const S = PAL.stone, W = ['#5e566f', '#857d92', '#a8a0b0', '#c8c0c8'];
        for (let y = 0; y < 42; y++) for (let x = y < 13 ? 4 : 1; x < (y < 13 ? 28 : 31); x++) { const row = Math.floor(y / 5), a = x + (row & 1) * 4, i = a & 7, j = y % 5, t = rnd2((a >> 3) + 3, row + 11); R(g, x, y, 1, 1, i === 7 || j === 4 ? W[0] : pick4(W, 2 + (j === 0 ? 0.8 : 0) + (t - 0.5) * 1.5 - (x > 25 ? 0.8 : 0))); }
        R(g, 0, 13, 32, 4, T[2]); R(g, 0, 13, 32, 1, T[3]); R(g, 0, 16, 32, 1, T[0]); for (const x of [2, 27]) { R(g, x, 17, 3, 3, T[1]); R(g, x, 17, 1, 3, T[2]); } // the mantel, and what lives on it
        R(g, 3, 9, 3, 4, '#f4ead8'); R(g, 3, 9, 1, 4, '#ffffff'); R(g, 6, 10, 1, 2, '#d8cbbb'); R(g, 3, 11, 3, 1, '#5a8fd0'); R(g, 8, 10, 3, 3, '#f4ead8'); R(g, 8, 11, 3, 1, '#d2574a'); R(g, 11, 11, 1, 1, '#d8cbbb');
        R(g, 22, 7, 2, 6, LEATHER[1]); R(g, 24, 6, 2, 7, LEATHER[0]); R(g, 26, 8, 2, 5, LEATHER[2]); for (const x of [22, 24, 26]) R(g, x, 9, 2, 1, BRASS[2]);
        blob(g, 16, 7, 3.4, 3.4, (x, y, k) => (k > 0.62 ? BRASS[x + y < 23 ? 3 : 1] : '#fff8e2')); R(g, 16, 5, 1, 3, '#4a3a5c'); R(g, 17, 7, 1, 1, '#4a3a5c'); R(g, 13, 11, 7, 2, BRASS[1]); // a clock
        blob(g, 15.5, 28, 11.4, 8.6, (x, y) => (y > 28 ? null : S[x < 12 ? 3 : 2])); R(g, 4, 28, 24, 13, S[2]); R(g, 4, 28, 1, 13, S[3]); R(g, 15, 19, 3, 4, S[3]); for (const [x, y] of [[8, 21], [23, 21], [5, 26], [26, 26]]) R(g, x, y, 1, 2, S[1]); for (const y of [32, 37]) { R(g, 4, y, 3, 1, S[1]); R(g, 25, y, 3, 1, S[1]); }
        blob(g, 15.5, 29, 8.6, 6.6, () => '#3a1a34'); R(g, 7, 29, 18, 12, '#3a1a34'); blob(g, 15.5, 36, 8.4, 8, (x, y) => (y > 40 ? null : (x + y) & 1 ? '#7c2a34' : '#5e2234'));
        const flame = (cx, wide, tall, lean, c) => { for (let k = 0; k < tall; k++) { const u = k / tall, q = wide * Math.sqrt(Math.max(0, 1 - u)) * (u < 0.2 ? 0.78 + u : 1), x = cx + lean * u * u * 3 + Math.sin(k * 0.8 + f * 1.6) * 0.8 * u; R(g, Math.max(7, Math.round(x - q)), 38 - k, Math.max(1, Math.min(25, Math.round(x + q)) - Math.max(7, Math.round(x - q))), 1, c); } };
        const h = [[13, 9, 10], [11, 11, 8], [14, 8, 11], [12, 10, 9]][f], w = [0, 1, -1, 1][f];
        flame(16, 5.4, h[0], w, '#e8542e'); flame(11.4, 2.8, h[1], -w * 0.4, '#e8542e'); flame(20.6, 2.8, h[2], w * 0.4, '#e8542e'); flame(16, 4, h[0] - 4, w, '#ff9a3c'); flame(11.5, 1.9, h[1] - 3, -w * 0.4, '#ff9a3c'); flame(20.5, 1.9, h[2] - 3, w * 0.4, '#ff9a3c'); flame(16, 2.6, h[0] - 7, w, '#ffd95e'); flame(11.6, 1.2, h[1] - 6, 0, '#ffd95e'); flame(20.4, 1.2, h[2] - 6, 0, '#ffd95e'); flame(16, 1.4, 4, 0, '#fffbe0');
        const [sx, sy] = [[12, 27], [19, 25], [14, 24], [20, 28]][f]; R(g, sx, sy, 1, 1, '#ffd95e');
        for (const [x, y, n] of [[8, 38, 16], [11, 36, 10]]) { R(g, x, y, n, 2, PAL.trunk[1]); R(g, x, y, n, 1, '#e8763a'); R(g, x, y, 2, 2, PAL.trunk[3]); R(g, x + n - 2, y, 2, 2, PAL.trunk[2]); } for (const x of [7, 23]) { R(g, x, 34, 2, 7, '#453f5e'); R(g, x, 33, 2, 2, BRASS[2]); }
        if (runes) for (const [x, n] of [[1, 2], [28, 5]]) { R(g, x - 1, 22, 5, 9, S[1]); glyph(g, n, x, 24, '#7fd0ff'); } // one rune on each side
        R(g, 0, 41, 32, 4, S[2]); R(g, 0, 41, 32, 1, S[3]); R(g, 0, 44, 32, 1, S[0]); R(g, 7, 41, 18, 1, ['#ffd9a0', '#ffc890', '#ffd9a0', '#ffc890'][f]); R(g, 10, 42, 12, 1, '#e8b494'); for (const x of [10, 21]) R(g, x, 43, 1, 1, S[1]);
      });
      moving('writingdesk', 4, 32, 32, (g, f) => { // the ink is the magic. The rest is handwriting
        const INK = ['#1f3f9a', '#2f6fd0', '#5fb4ff', '#d8f4ff'];
        const quill = (x, y, lean, a, b) => { for (let k = 0; k < 9; k++) { const X = x + Math.round(lean * k * 0.62), w = k < 3 || k > 7 ? 0 : 1; R(g, X, y - k, 1, 1, k < 3 ? '#efe0ba' : b); if (w) R(g, X - (lean < 0 ? 0 : 1) + (lean < 0 ? 1 : 0), y - k, 1, 1, a); if (w && k > 4) R(g, X + (lean < 0 ? -1 : 1), y - k + 1, 1, 1, a); } }; // one feather, leaning
        const bottle = (x, y, w, n) => { R(g, x, y, w, 5, INK[1]); R(g, x, y, w, 1, '#c8e4f4'); R(g, x, y + 1, 1, 4, INK[2]); R(g, x + w - 1, y + 1, 1, 4, INK[0]); R(g, x + 1, y - 2, w - 2, 2, '#c8e4f4'); const q = (f + n) & 3; if (q < 3) R(g, x + 1 + (q % (w - 2)), y + 3 - q, 1, 1, INK[3]); };
        desk(g, 32, 12, 18);
        quill(7, 10, -1, '#ffffff', '#b4c0d8'); bottle(3, 10, 5, 0); bottle(9, 13, 4, 2);
        R(g, 15, 12, 7, 6, PAPER[1]); R(g, 14, 12, 7, 5, PAPER[2]); R(g, 14, 17, 8, 1, PAPER[0]); R(g, 15, 13, 5, 1, INK[1]); R(g, 15, 15, 4, 1, INK[(f & 1) + 1]);
        for (const [k, w] of [[0, 8], [1, 8], [2, 7]]) { R(g, 23, 14 - k * 2, w, 2, PAPER[k & 1 ? 1 : 2]); R(g, 23, 15 - k * 2, w, 1, PAPER[0]); } R(g, 24, 10, 5, 1, '#a99ab4');
        R(g, 24, 5, 4, 4, BRASS[1]); R(g, 24, 5, 1, 4, BRASS[2]); R(g, 24, 5, 4, 1, BRASS[3]); { const P = '#4f8a6a', Q = '#8cc49a'; for (let k = 0; k < 4; k++) { R(g, 27 + (k >> 1), 4 - k, 1, 1, P); if (k > 0) R(g, 26 + (k >> 1), 4 - k, 1, 1, Q); } } // and one in a pot
        R(g, 10, 18, 2, 1, INK[1]); R(g, 10, 19, 1, 3, INK[1]); if (f !== 3) R(g, 10, 19 + f, 1, 1, INK[3]); // a drip, down the front
      }, [17, 30.4, 15, 1.6]);
      const BALL = ['.wwww..', 'wwwpww.', 'wwpddpw', 'wpwwdpp', 'wwdppdd', '.pwpdd.', '..ddd..'], OPEN = ['...wwwww.', '.wwbbbww.', 'wwwwwwwpd', 'wbbbbwpd.', '.wwwwwwp.', '..pbbwpd.', '..ddppd..'], WAD = ['.www.', 'wwpwp', 'wpwdd', 'wwpdd', '.ddd.'];
      const wad = (g, rows, x, y) => rows.forEach((row, j) => [...row].forEach((k, i) => { const c = { w: '#fffaf0', p: PAPER[1], d: PAPER[0], b: '#4a80d0' }[k]; if (c) R(g, x + i, y + j, 1, 1, c); }));
      vary.crumpled = [[[BALL, 2, 2], [OPEN, 6, 8]], [[WAD, 10, 3], [BALL, 3, 7]], [[OPEN, 1, 2], [WAD, 9, 9]]].map((bits) => { // "Dear Mum," and "The answer is," mostly
        const c = sprite('', 16, 16, (g) => { for (const [rows, x, y] of bits) wad(g, rows, x, y); }); for (const [rows, x, y] of bits) pool(c, x + rows[0].length / 2 + 0.3, y + rows.length - 0.2, rows[0].length / 2, 1.4); return [c];
      });
      art.crumpled = vary.crumpled[0][0];
      const runelamp = (g, on) => {
        const I = ['#3d3560', '#5a5288', '#8179ae'], C = on ? ['#7cc4ff', '#c4ecff', '#ffffff'] : ['#4a5a86', '#6a7ea8', '#94a8c8'];
        R(g, 9, 16, 2, 18, I[1]); R(g, 9, 16, 1, 18, I[2]); R(g, 7, 34, 6, 2, I[1]); R(g, 6, 36, 8, 1, I[1]); R(g, 7, 34, 6, 1, I[2]); for (const y of [19, 27]) { R(g, 8, y, 4, 1, BRASS[1]); R(g, 8, y, 2, 1, BRASS[2]); }
        blob(g, 9.5, 9, 5.6, 6, (x, y, k) => (x + y < 14 ? C[2] : k > 0.7 && x + y > 18 ? C[0] : C[1])); if (!on) R(g, 6, 5, 2, 2, '#c4d2e4'); // a round glass
        glyph(g, 5, 8, 6, on ? '#2f6fd0' : '#33406a'); R(g, 9, 11, 1, 2, on ? '#2f6fd0' : '#33406a');
        R(g, 6, 14, 8, 2, I[1]); R(g, 6, 14, 8, 1, I[2]); R(g, 8, 1, 4, 2, I[1]); R(g, 8, 1, 2, 1, I[2]); R(g, 9, 0, 1, 1, BRASS[2]);
      };
      sprite('runelamp', 20, 39, (g) => runelamp(g, false), [11, 36.6, 7, 1.8]);
      sprite('runelamplit', 30, 39, (g) => { g.translate(5, 0); runelamp(g, true); g.setTransform(1, 0, 0, 1, 0, 0); }, [16, 36.6, 7, 1.8]);
      { const g = art.runelamplit.getContext('2d'); g.globalCompositeOperation = 'destination-over'; for (const [q, a] of [[9, 0.3], [11.6, 0.2], [14.4, 0.13]]) blob(g, 14.5, 10, q, Math.min(q, 10.4), () => `rgba(150,208,255,${a})`); blob(g, 15, 36.4, 11, 2.2, () => 'rgba(206,234,255,.2)'); g.globalCompositeOperation = 'source-over'; }
      // Lines on the floor. Each cell begins and ends the same, so any number of them make one line.
      const salt = (g, n, gap) => {
        const mid = (x) => 8 + Math.round(Math.sin(x / 15 * Math.PI) * [1.2, -1.1, 0.7, 0, 0.4][n]), clear = (x) => gap && x > 2 + (n & 1) && x < 12;
        if (gap) blob(g, 7.4, 9, 5.4, 3.8, (x, y, k) => (k > 0.5 && rnd2(x * 3, y * 7) > 0.5 ? null : k < 0.34 ? 'rgba(30,16,34,.85)' : 'rgba(52,28,42,.55)'));
        for (let x = 0; x < 16; x++) { if (clear(x)) continue; const y = mid(x), t = x % 15 ? rnd2((x >> 1) + n * 17, 5) : 0.5; R(g, x, y + 3, 1, 1, 'rgba(48,26,44,.4)'); R(g, x, y, 1, 3, '#f4f2fa'); R(g, x, y, 1, 1, '#ffffff'); R(g, x, y + 2, 1, 1, '#bfbcd8'); if (t > 0.6) R(g, x, y - 1, 1, 1, '#e6e4f2'); if (t < 0.3) R(g, x, y + 1, 1, 1, '#dcdaea'); }
        for (let i = 0; i < (gap ? 0 : 3); i++) R(g, 1 + Math.floor(rnd2(i, n + 31) * 14), rnd2(i, n + 7) > 0.5 ? 13 : 5, 1, 1, i & 1 ? '#ffffff' : '#dcdaea');
        if (gap) for (const [x, y, w] of [[1, 12, 2], [4, 13, 1], [13, 12, 1], [12, 5, 2], [2, 5, 1], [14, 14, 1], [10, 14, 1], [9, 4, 1], [3, 10, 1], [11, 7, 1]]) R(g, x, y, w, 1, w > 1 ? '#ffffff' : '#dcdaea'); // blown both ways
      };
      vary.saltline = [0, 1, 2].map((n) => { const c = cvs(16, 16); salt(c.getContext('2d'), n, false); return [c]; }); art.saltline = vary.saltline[0][0];
      tile('saltgap', 16, 16, (g) => salt(g, 4, true));
      vary.wardline = [0, 1, 2, 3].map((f) => { // the same line, by somebody who can write
        const c = cvs(16, 16), g = c.getContext('2d'), K = ['#2a5cc8', '#4a94f0', '#9ad8ff', '#f0fbff'];
        for (let y = 5; y < 13; y++) for (let x = 0; x < 16; x++) if ((x + y) & 1) R(g, x, y, 1, 1, 'rgba(70,140,255,.2)'); R(g, 0, 12, 16, 1, K[0]);
        for (let i = 0; i < 3; i++) { const x = 1 + i * 5 + (i >> 1), w = [0, 5, 3][i]; glyph(g, w, x + 1, 7, 'rgba(28,20,64,.6)'); glyph(g, w, x, 6, K[i === f ? 3 : f === 3 ? 1 : 2]); }
        R(g, f * 4, 12, 4, 1, K[2]); R(g, f * 4 + 1, 12, 2, 1, K[3]); return c;
      });
      art.wardline = vary.wardline[0];
      sprite('floorshroom', 32, 46, (g, r) => { // it came up in the night, through a floor that is on a first storey
        const M = ['#8f7f9e', '#b9aabc', '#dccfd2', '#f3e9e2', '#fffaf0'], B = ['#4a2c38', '#74493f', '#9c6a4a', '#bb8b5e', '#dcae7c'];
        blob(g, 15.5, 40, 12, 4, () => '#2a1626');
        for (const [x0, y0, x1, y1] of [[8, 40, 1, 32], [23, 40, 30, 33], [10, 43, 2, 43], [21, 43, 29, 42]]) { const n = Math.abs(x1 - x0); for (let k = 0; k <= n; k++) { const X = x0 + Math.sign(x1 - x0) * k, Y = Math.round(y0 + (y1 - y0) * k / n); R(g, X, Y - 1, 1, 1, B[4]); R(g, X, Y, 1, 2, k % 5 === 3 ? B[2] : B[3]); R(g, X, Y + 2, 1, 1, B[0]); if (k === n) { R(g, X, Y, 1, 1, B[4]); R(g, X, Y - 2, 1, 1, B[3]); } } } // the boards it lifted
        for (let y = 18; y < 43; y++) { const u = (y - 18) / 24, w = 4.4 + u * u * 3; for (let x = Math.round(15.5 - w); x <= 15.5 + w; x++) { const s = (x - 15.5) / w; R(g, x, y, 1, 1, pick4(M, 3 - s * 1.1 - (y < 23 ? 1.5 : 0) - (rnd2(x, y >> 2) > 0.8 ? 0.8 : 0) + (s < -0.5 ? 0.5 : 0))); } }
        blob(g, 15.5, 25, 6.8, 1.9, (x, y) => (y > 25 ? M[1] : M[4])); for (const x of [11, 14, 18]) R(g, x, 27, 1, 2, M[2]); // a skirt
        blob(g, 15.5, 17, 14, 4.6, (x, y) => ((x + 40) % 3 === 0 ? M[0] : '#a493ac')); // under the cap
        blob(g, 15.5, 15.6, 14.6, 13.4, (x, y, k) => { if (y > 16 + Math.round(1.6 * Math.cos((x - 15.5) / 5))) return null; const f = (-(x - 15.5) * 0.55 - (y - 15.6)) / 14; return pick4(M, 2 + f * 2.6 - (k > 0.84 && x > 17 ? 0.9 : 0) + ((x + y) & 1 ? 0.18 : -0.18)); });
        for (const [x, y, q] of [[10, 8, 2.4], [18, 6, 1.8], [23, 11, 2.2], [15, 12, 1.6], [5, 13, 1.4]]) blob(g, x, y, q, q * 0.75, (i, j) => (i + j < x + y ? '#d8c4e4' : '#bda4d0'));
        for (const [x, y, q] of [[7, 38, 2.6]]) { R(g, x, y, 2, 5, M[2]); R(g, x, y, 1, 5, M[4]); blob(g, x + 0.5, y, q, q * 0.9, (i, j) => (j > y ? null : i + j < x + y - 1 ? M[4] : M[2])); } // a small one
        for (const [x, y, dx] of [[9, 41, 1], [18, 43, 1], [12, 44, 1]]) for (let k = 0; k < 5; k++) { const Y = y + (k > 2 ? 1 : 0); R(g, x + k * dx, Y - 1, 1, 1, B[4]); R(g, x + k * dx, Y, 1, 1, B[2]); } // splinters across its foot
      }, [16.5, 42.4, 15, 2.8]);
      sprite('mopbucket', 20, 36, (g) => { // nobody has admitted to it
        const K = ['#4a5c7c', '#6f86a6', '#9db4cc', '#d4e4f0'];
        blob(g, 9.5, 23, 6.4, 2.2, (x, y) => (y < 23 ? K[1] : K[2])); blob(g, 9.5, 23.4, 5, 1.5, () => '#2c2540'); R(g, 5, 23, 3, 1, '#4a5c7c'); // dry, all the way down
       
        for (let k = 0; k < 21; k++) { const x = 15 - Math.round(k * 0.24); R(g, x, 1 + k, 2, 1, T[3]); R(g, x + 1, 1 + k, 1, 1, T[2]); } // the handle leans
        for (let i = 0; i < 6; i++) { const n = [3, 5, 4, 5, 4, 3][i]; R(g, 6 + i, 20, 1, n, i & 1 ? '#fff8e2' : '#d8cbbb'); } R(g, 8, 19, 4, 2, '#c45a5e');
        for (let y = 24; y < 34; y++) { const w = 6 - (y - 24) * 0.17; for (let x = Math.round(9.5 - w); x <= 9.5 + w; x++) { const s = (x - 9.5) / w; if (y === 24 && Math.abs(s) < 0.75) continue; R(g, x, y, 1, 1, s < -0.6 ? K[3] : s < 0.15 ? K[2] : s < 0.7 ? K[1] : K[0]); } }
        R(g, 5, 27, 10, 1, K[0]); R(g, 5, 31, 9, 1, K[0]); for (const x of [3, 15]) R(g, x, 24, 1, 2, BRASS[1]); for (let k = 0; k < 12; k++) R(g, 4 + k, 26 + Math.round(Math.sin(k / 11 * Math.PI) * 3), 1, 1, '#e8eef4'); // its own handle, hanging down
      }, [11, 33.4, 8, 1.9]);
    }

    // ------------------------------------- a piano, which two to four people carry across the City
    { // art.piano is the bare thing, for carrying. Standing in a place, propAt gives it with its shade under it
      const W = ['#4a2430', '#74392f', '#9e573a', '#c47e4c', '#e6b072'], IVORY = ['#c9b69c', '#f0e4cc', '#fffaf0'];
      const piano = (g, hurt) => {
        R(g, 1, 4, 30, 23, W[2]); R(g, 1, 4, 1, 23, W[3]); R(g, 29, 4, 2, 23, W[1]);
        R(g, 0, 2, 32, 3, W[3]); R(g, 0, 2, 32, 1, W[4]); R(g, 0, 4, 32, 1, W[1]); R(g, 1, 5, 30, 1, W[0]); // the lid
        for (const [x, w] of [[7, 5], [13, 6], [20, 5]]) { R(g, x, 7, w, 6, W[1]); R(g, x + 1, 8, w - 1, 5, W[2]); R(g, x, 12, w, 1, W[3]); } // three panels
        R(g, 15, 9, 2, 3, BRASS[2]); R(g, 14, 10, 4, 1, BRASS[2]); R(g, 15, 9, 1, 1, BRASS[3]); // a brass flower let into the middle one
        R(g, 0, 14, 32, 1, W[4]); R(g, 0, 15, 32, 5, W[2]); R(g, 0, 15, 2, 5, W[3]); R(g, 30, 15, 2, 5, W[1]); R(g, 3, 15, 26, 1, W[0]); // the shelf the keys are on
        R(g, 3, 16, 26, 3, IVORY[1]); R(g, 3, 18, 26, 1, IVORY[2]); for (let x = 5; x < 29; x += 3) R(g, x, 18, 1, 1, IVORY[0]);
        for (let i = 0; i < 13; i++) if (![2, 6, 9].includes(i)) R(g, 4 + i * 2, 16, 1, 2, '#2e1c30');
        R(g, 0, 19, 32, 1, W[1]); R(g, 1, 20, 30, 1, W[0]); // and the dark under it
        R(g, 6, 22, 20, 4, W[1]); R(g, 7, 23, 19, 3, W[2]); R(g, 6, 25, 20, 1, W[3]);
        for (const x of [1, 28]) { R(g, x, 20, 3, 8, W[3]); R(g, x, 20, 1, 8, W[4]); R(g, x + 2, 20, 1, 8, W[1]); R(g, x, 23, 3, 1, W[1]); R(g, x + 1, 28, 2, 1, BRASS[1]); }
        R(g, 1, 26, 30, 2, W[1]); R(g, 1, 26, 30, 1, W[2]); for (const x of [13, 17]) { R(g, x, 26, 2, 2, BRASS[2]); R(g, x, 26, 1, 1, BRASS[3]); }
        R(g, 5, 2, 3, 1, W[3]); R(g, 22, 3, 4, 1, W[4]); R(g, 25, 2, 2, 1, '#f6d09a'); R(g, 0, 17, 1, 2, W[4]); // worn pale where hands go
        const candle = (x, m) => { R(g, x, 11, 2, 1, BRASS[1]); R(g, x + (m < 0 ? 1 : 0), 9, 1, 2, BRASS[2]); R(g, x - 1, 9, 4, 1, BRASS[3]); R(g, x, 6, 2, 3, IVORY[2]); R(g, x + 1, 6, 1, 3, IVORY[0]); R(g, x, 5, 1, 1, '#4a3440'); };
        candle(3, -1);
        if (!hurt) { candle(27, 1); return; }
        R(g, 26, 9, 2, 1, BRASS[1]); R(g, 28, 10, 1, 2, BRASS[2]); R(g, 28, 12, 3, 1, BRASS[3]); R(g, 30, 11, 1, 1, BRASS[2]); // bent, and the candle gone from it
        for (const [x, w] of [[8, 2], [17, 3], [25, 2]]) { R(g, x, 16, w, 3, '#2a1626'); R(g, x, 18, w, 1, W[1]); } R(g, 14, 17, 2, 3, IVORY[2]); R(g, 14, 20, 2, 1, IVORY[0]); // three gone, and one hanging out
        for (const [x, y] of [[21, 1], [21, 0], [22, -1], [23, -2], [24, -2], [25, -1], [24, 0], [23, -1], [23, -3], [24, -4], [25, -5], [26, -5], [27, -4], [27, -3]]) R(g, x, y, 1, 1, y < -2 ? BRASS[3] : BRASS[2]); // a string, that got away
        R(g, 0, 2, 2, 1, W[1]); R(g, 0, 3, 1, 2, W[1]); R(g, 9, 2, 1, 3, W[0]); R(g, 10, 4, 1, 3, W[0]); R(g, 11, 6, 1, 2, W[0]); // a corner off, and a crack
        R(g, 19, 21, 6, 3, W[4]); R(g, 19, 23, 6, 1, W[3]); R(g, 20, 22, 1, 1, W[0]); R(g, 23, 22, 1, 1, W[0]); for (const [x, y] of [[10, 24], [12, 23], [27, 21], [5, 15], [13, 11]]) R(g, x, y, 2, 1, W[4]); // mended, and scraped
      };
      for (const [name, hurt] of [['piano', false], ['pianogaps', true]]) {
        const tall = hurt ? 36 : 30, bare = sprite(name, 32, tall, (g) => { g.translate(0, tall - 30); piano(g, hurt); g.setTransform(1, 0, 0, 1, 0, 0); }), stood = cvs(32, tall); stood.getContext('2d').drawImage(bare, 0, 0); pool(stood, 16.5, tall - 2.4, 15.4, 2); vary[name] = [[stood]];
      }
      const sheet = sprite('dustsheet', 32, 20, (g) => { // where it was
        const L = ['#a8968e', '#d2c2ae', '#efe4cf', '#fffaf0'], B = '#7fa6cc';
        for (const [y, x, w] of [[12, 8, 16], [9, 9, 14], [6, 8, 15]]) { R(g, x, y, w, 4, L[2]); R(g, x + 1, y, w - 2, 1, L[3]); R(g, x + 1, y + 3, w - 1, 1, L[0]); R(g, x, y + 1, 1, 2, L[3]); R(g, x + w - 1, y, 1, 1, L[1]); R(g, x + w - 1, y + 2, 1, 1, L[1]); R(g, x + w - 5, y + 1, 1, 2, B); R(g, x + w - 3, y + 1, 1, 2, B); g.clearRect(x, y, 1, 1); g.clearRect(x, y + 3, 1, 1); } // folds are round on one side
        for (let k = 0; k < 7; k++) { R(g, 10 + k, 4 - (k > 1 && k < 6 ? 1 : 0), 13 - k, 3, L[k ? 2 : 1]); } R(g, 11, 3, 10, 1, L[3]); R(g, 18, 3, 1, 4, B); R(g, 20, 4, 1, 3, B); for (const [x, y, h] of [[5, 13, 3], [6, 12, 5], [7, 11, 6], [8, 11, 5], [9, 12, 3]]) { R(g, x, y, 1, h, x & 1 ? L[2] : L[3]); R(g, x, y + h - 1, 1, 1, L[1]); } // one corner has come out of the fold
      });
      { const g = sheet.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 16, 16.4, 8.6, 1.8, () => SHADOW); for (const [x, y] of [[2.5, 8], [28.5, 8], [2.5, 17], [28.5, 17]]) { blob(g, x, y, 1.9, 1.3, () => 'rgba(34,16,40,.78)'); blob(g, x, y + 0.6, 2.5, 1.5, () => 'rgba(255,240,214,.34)'); } g.globalCompositeOperation = 'source-over'; } // four dents
    }

    // ------------------------------------- the warehouse
    { // Packing crates, built into a staircase by two people who were in a hurry. It goes up to nothing.
      // Its footing is three cells; the picture has as much empty on its left as those need, so that the first cell can draw it.
      const LOT = [['#8a5a3c', '#a8744c', '#c49262', '#e2b884'], ['#7c5a48', '#98745a', '#b49272', '#d2b592'], ['#86543c', '#9e6a44', '#ba8452', '#dcaa72']];
      const box = (g, x, y, w, C, n) => { // seen from the front, a little from above
        R(g, x, y, w, 13, C[1]); for (let i = 3; i < w - 2; i += 3) R(g, x + i, y + 2, 1, 9, C[0]); R(g, x, y, w, 2, C[2]); R(g, x, y, w, 1, C[3]); R(g, x, y + 11, w, 2, C[2]); R(g, x, y + 12, w, 1, C[0]); R(g, x, y, 2, 13, C[2]); R(g, x, y, 1, 12, C[3]); R(g, x + w - 2, y + 1, 2, 12, C[1]); R(g, x + w - 1, y + 1, 1, 12, C[0]);
        for (const [i, j] of [[0, 1], [w - 2, 1], [0, 11], [w - 2, 11]]) R(g, x + i + (i ? 1 : 0), y + j, 1, 1, '#4a4058'); // nails
        if (n % 3 === 0) for (let k = 0; k < 8; k++) R(g, x + 2 + Math.round(k * (w - 5) / 7), y + 10 - k, 2, 1, C[2]);
        if (n === 4) { R(g, x + 6, y + 3, 1, 3, '#5a3048'); R(g, x + 4, y + 6, 5, 1, '#5a3048'); R(g, x + 5, y + 7, 3, 1, '#5a3048'); R(g, x + 6, y + 8, 1, 1, '#5a3048'); } // this way up, it says. It is not
        if (n === 7) { R(g, x + 4, y + 4, 5, 5, '#fff3cf'); R(g, x + 5, y + 5, 3, 1, '#a86a7c'); R(g, x + 5, y + 7, 2, 1, '#a86a7c'); }
        if (n === 5) { R(g, x + 6, y + 3, 3, 7, '#2a1a30'); R(g, x + 6, y + 6, 3, 1, C[2]); } // a slat gone
      };
      const lid = (g, x, y, w, C) => { R(g, x, y, w, 4, C[3]); R(g, x + 1, y, w - 1, 1, mix(C[3], '#fff4d8', 0.45)); R(g, x, y + 3, w, 1, C[2]); for (let i = 4; i < w; i += 4) R(g, x + i, y, 1, 4, C[2]); };
      sprite('cratestair', 80, 66, (g) => {
        let n = 0; for (let col = 3; col >= 0; col--) for (let k = 0; k <= col; k++) { // the tall one first, at the back of them
          const x = 32 + col * 11 + [[0], [0, -2], [0, 1, -1], [0, 1, -1, 1]][col][k], w = 13, y = 51 - k * 13, C = LOT[(n * 2 + col) % 3]; box(g, x, y, w, C, n); if (k === col) lid(g, x, y - 4, w, C); else R(g, x, y, w, 1, C[0]); n++;
        }
        R(g, 34, 59, 1, 3, '#d9b98c'); for (let i = 0; i < 12; i++) R(g, 57 + i, 36 + Math.round(Math.sin(i / 11 * Math.PI) * 3), 1, 1, i & 1 ? '#d9b98c' : '#a8825c'); // a rope round one, to be careful
      }, [57, 63.6, 23, 2]);
      sprite('payclock', 32, 58, (g) => { // you can see it from everywhere on the floor, which is what it is for
        const G = ['#2f4a4e', '#46696a', '#648c86', '#94b8a8'], face = '#fff6dc';
        R(g, 2, 21, 28, 34, G[1]); R(g, 2, 21, 1, 34, G[3]); R(g, 28, 21, 2, 34, G[0]); R(g, 0, 18, 32, 4, G[2]); R(g, 0, 18, 32, 1, G[3]); R(g, 0, 21, 32, 1, G[0]); // the booth, in office green
        R(g, 5, 24, 22, 14, '#2a1a30'); R(g, 6, 25, 20, 13, '#6a4a48'); R(g, 6, 25, 20, 5, '#e8b060'); R(g, 8, 26, 12, 4, '#ffd98a'); R(g, 7, 34, 6, 4, LEATHER[1]); R(g, 7, 34, 6, 1, PAPER[2]); R(g, 19, 31, 5, 7, LEATHER[0]); R(g, 19, 31, 5, 1, PAPER[2]); // a light on inside, and the books
        for (const x of [9, 13, 18, 22]) R(g, x, 24, 1, 14, BRASS[1]); R(g, 5, 29, 22, 1, BRASS[2]); R(g, 13, 33, 6, 5, '#2a1a30'); R(g, 13, 32, 6, 1, BRASS[2]); // a grille, with a gap to push an envelope through
        R(g, 0, 38, 32, 4, T[2]); R(g, 0, 38, 32, 1, T[3]); R(g, 0, 41, 32, 1, T[0]); R(g, 13, 38, 5, 2, PAPER[2]); R(g, 13, 39, 5, 1, PAPER[0]); R(g, 25, 37, 3, 1, BRASS[2]); R(g, 25, 36, 2, 1, BRASS[3]); // one envelope, and a very small heap of coins
        R(g, 5, 44, 22, 9, G[0]); R(g, 6, 45, 21, 8, G[2]); R(g, 6, 45, 20, 1, G[1]); R(g, 7, 46, 18, 6, face); // PAY
        ['110010101', '101101101', '110111010', '100101010', '100101010'].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') R(g, 9 + i + ((i / 3) | 0) * 2, 47 + j - (j > 3 ? 0 : 0), 1, 1, '#8a3a4e'); })); R(g, 2, 54, 28, 1, G[0]);
        blob(g, 15.5, 9.5, 9.6, 9.6, (x, y) => BRASS[x + y < 20 ? 3 : x + y < 28 ? 2 : 1]); blob(g, 15.5, 9.5, 8, 8, (x, y, k) => (k > 0.86 && x + y < 25 ? '#d8c4a4' : face)); // the clock
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; R(g, Math.round(15.5 + Math.sin(a) * 6.4), Math.round(9.5 - Math.cos(a) * 6.4), 1, 1, i % 3 ? '#a08a9a' : '#3a2a48'); }
        for (let k = 0; k < 6; k++) R(g, 15, 9 - k, 1, 1, '#3a2a48'); for (let k = 0; k < 5; k++) R(g, 16 + k, 10 + (k >> 1), 1, 1, '#3a2a48'); R(g, 15, 9, 2, 2, '#c8503f'); R(g, 10, 18, 12, 1, BRASS[1]); // not quite twenty past anything
      }, [17, 56.2, 15, 1.7]);
    }

    // ------------------------------------- the next stories: ledgers, a new department, lenses, a sunny beach, a grey meadow
    {
      const book = (g, x, y, w, c, i) => { R(g, x, y, w, 3, LEATHER[c]); R(g, x, y, w, 1, mix(LEATHER[c], '#fff0c8', 0.35)); R(g, x + w - 1, y, 1, 3, PAPER[2]); R(g, x + 2, y, 1, 3, BRASS[2]); R(g, x + 4, y + 1, 3, 1, i & 1 ? PAPER[1] : BRASS[3]); };
      const shade2 = (g, x, y, c) => { for (let i = 0; i < 6; i++) R(g, x + 2 - (i >> 1), y + i, 6 + (i >> 1) * 2, 1, i < 1 ? mix(c, '#ffffff', 0.7) : i < 4 ? mix(c, '#ffffff', 0.35) : c); R(g, x, y + 6, 10, 1, '#ffeeaa'); };
      sprite('ledgerdesk', 32, 40, (g) => { // the numbers were different yesterday
        desk(g, 32, 20, 18); [0, 5, 1, 6].forEach((c, i) => book(g, 1 + (i & 1), 22 - i * 3, 11, c, i)); [2, 4].forEach((c, i) => book(g, 20 + (i & 1), 22 - i * 3, 11, c, i + 1)); R(g, 21, 15, 10, 4, PAPER[1]); R(g, 21, 15, 5, 4, PAPER[2]); R(g, 26, 15, 1, 4, PAPER[0]); for (const j of [16, 17]) { R(g, 22, j, 3, 1, '#6a78a4'); R(g, 28, j, 2, 1, '#6a78a4'); }
        R(g, 15, 8, 2, 12, BRASS[2]); R(g, 16, 8, 1, 12, BRASS[1]); R(g, 13, 20, 6, 1, BRASS[1]); shade2(g, 11, 2, '#3f9470');
        R(g, 10, 20, 11, 7, PAPER[2]); for (const j of [21, 23, 25]) { R(g, 12, j, 4, 1, '#6a78a4'); R(g, 17, j, 2, 1, j === 23 ? '#c8503f' : '#6a78a4'); } // one page, held flat
        R(g, 9, 19, 13, 1, '#d8f4f8'); R(g, 9, 27, 13, 1, '#7ab0c4'); R(g, 9, 19, 1, 9, '#d8f4f8'); R(g, 21, 19, 1, 9, '#7ab0c4'); g.globalAlpha = 0.3; R(g, 10, 20, 11, 7, '#a8e0f0'); g.globalAlpha = 0.8; for (let k = 0; k < 5; k++) R(g, 12 + k, 25 - k, 2, 1, '#ffffff'); g.globalAlpha = 1; // under a sheet of glass
      }, [17, 38.4, 15, 1.6]);
      const plain = (g, y) => { const P = ['#9a7458', '#c49a70', '#dcb688', '#f4d8a8']; R(g, 0, y, 32, 7, P[2]); R(g, 0, y, 32, 1, P[3]); R(g, 0, y + 6, 32, 1, P[0]); R(g, 4, y + 3, 9, 1, P[1]); R(g, 19, y + 4, 8, 1, P[1]); R(g, 1, y + 7, 30, 11, P[1]); R(g, 1, y + 7, 30, 1, P[0]); for (const [x, w] of [[3, 8], [21, 8]]) for (const j of [9, 13]) { R(g, x, y + j, w, 3, P[2]); R(g, x, y + j, w, 1, P[3]); R(g, x + 3, y + j + 1, 2, 1, BRASS[1]); } R(g, 12, y + 8, 8, 9, P[0]); R(g, 13, y + 9, 7, 8, '#7a5a48'); R(g, 1, y + 17, 30, 1, P[0]); }; // so new that it still smells of the shop
      sprite('emptydesk', 32, 34, (g) => { plain(g, 14); const L = ['#a8968e', '#d2c2ae', '#efe4cf', '#fffaf0']; for (const [y, x, w] of [[15, 9, 15], [12, 10, 13]]) { R(g, x, y, w, 3, L[2]); R(g, x + 1, y, w - 2, 1, L[3]); R(g, x + 1, y + 2, w - 1, 1, L[1]); R(g, x + w - 4, y, 1, 3, '#7fa6cc'); g.clearRect(x, y === 12 ? y : -9, 1, 1); } }, [17, 32.4, 15, 1.6]);
      sprite('deptdesk', 32, 40, (g) => { // a department
        R(g, 11, 6, 12, 15, T[1]); R(g, 11, 5, 12, 2, T[3]); R(g, 11, 6, 2, 15, T[2]); R(g, 21, 6, 2, 15, T[0]); for (const x of [14, 17]) R(g, x, 8, 2, 12, T[2]); // the chair, behind it
        plain(g, 20); R(g, 5, 9, 2, 12, BRASS[2]); R(g, 6, 9, 1, 12, BRASS[1]); R(g, 3, 21, 6, 1, BRASS[1]); shade2(g, 1, 3, '#d87a4a');
        R(g, 12, 16, 11, 5, BRASS[1]); R(g, 12, 16, 11, 1, BRASS[3]); R(g, 13, 17, 9, 3, BRASS[2]); R(g, 14, 18, 7, 1, '#5a3048'); R(g, 11, 21, 13, 1, BRASS[0]); // whose it is
        R(g, 26, 18, 4, 5, '#2f6fd0'); R(g, 26, 18, 1, 5, '#5fb4ff'); R(g, 26, 17, 4, 1, '#c8e4f4'); R(g, 27, 15, 2, 2, '#c8e4f4'); for (let k = 0; k < 8; k++) { R(g, 28 + (k >> 2), 16 - k, 1, 1, '#b4c0d8'); if (k > 2) R(g, 27 + (k >> 2), 16 - k, 1, 1, '#ffffff'); }
        R(g, 11, 23, 8, 3, PAPER[2]); R(g, 11, 25, 8, 1, PAPER[0]); R(g, 12, 23, 5, 1, '#6a78a4');
      }, [17, 38.4, 15, 1.6]);
      const lens = (g, x, y, q, gl) => { blob(g, x, y, q, q, (i, j, k) => (k > 0.62 ? BRASS[i + j < x + y ? 3 : 1] : i + j < x + y - q * 0.5 ? '#f2fdff' : i + j > x + y + q * 0.6 ? '#7ab4d0' : '#b4e4f2')); if (gl) { R(g, Math.round(x - q * 0.3), Math.round(y - q * 0.3) - 1, 1, 3, '#ffffff'); R(g, Math.round(x - q * 0.3) - 1, Math.round(y - q * 0.3), 3, 1, '#ffffff'); } };
      moving('lensdrawer', 6, 22, 46, (g, f) => { // each in its own dent in the velvet
        R(g, 3, 1, 16, 43, T[1]); R(g, 2, 0, 18, 3, T[2]); R(g, 2, 0, 18, 1, T[3]); R(g, 3, 3, 1, 41, T[2]); R(g, 18, 3, 1, 41, T[0]); R(g, 2, 42, 18, 2, T[0]);
        for (const y of [4, 9, 14, 30, 36]) { R(g, 5, y, 12, 4, T[2]); R(g, 5, y, 12, 1, T[3]); R(g, 5, y + 3, 12, 1, T[0]); R(g, 9, y + 1, 4, 1, BRASS[2]); R(g, 9, y + 2, 4, 1, BRASS[0]); }
        R(g, 5, 19, 12, 2, '#1c1028'); R(g, 1, 20, 20, 8, T[2]); R(g, 1, 20, 20, 1, T[3]); R(g, 2, 21, 18, 5, '#5a2a6a'); R(g, 2, 21, 18, 1, '#3a1a48'); R(g, 1, 26, 20, 3, T[2]); R(g, 1, 26, 20, 1, T[3]); R(g, 1, 28, 20, 1, T[0]); R(g, 9, 27, 4, 1, BRASS[2]);
        [4.5, 9, 13.5, 18].forEach((x, i) => lens(g, Math.min(x, 17.6), 23.4, 2, i === f)); R(g, 2, 29, 18, 1, '#2a1626');
      }, [12, 43.8, 9, 1.6]);
      sprite('lensrig', 32, 34, (g) => { // light goes in at one end
        for (const x of [1, 28]) { post(g, x, 4, 3, 26); R(g, x - (x < 9 ? 1 : 0), 29, 4, 2, T[1]); R(g, x - (x < 9 ? 1 : 0), 29, 4, 1, T[3]); } wood(g, 0, 3, 32, 3); wood(g, 2, 22, 28, 3); for (const x of [1, 29]) R(g, x + (x > 9 ? 1 : 0), 1, 1, 2, BRASS[2]);
        for (const x of [8, 16, 24]) { R(g, x - 1, 6, 1, 4, BRASS[1]); R(g, x - 1, 18, 1, 4, BRASS[1]); lens(g, x - 0.5, 13.5, 4.2, false); R(g, x - 3, 11, 2, 1, '#ffffff'); R(g, x - 3, 11, 1, 2, '#ffffff'); }
        R(g, 0, 17, 5, 5, BRASS[1]); R(g, 0, 17, 5, 1, BRASS[3]); R(g, 1, 11, 3, 6, '#ffe08a'); R(g, 1, 11, 2, 4, '#fffbe0'); R(g, 0, 10, 5, 1, BRASS[2]); g.globalAlpha = 0.35; for (let i = 0; i < 26; i++) R(g, 5 + i, 13, 1, 2, '#fff2b0'); g.globalAlpha = 1; // the lamp, and where the light goes
      }, [17, 31, 14.6, 1.7]);
      moving('radeck', 4, 32, 40, (g, f) => { // the sun, on his day off
        const F = ['#a05a20', '#dc9428', '#ffc83c', '#fff0a0'], K = ['#a8642c', '#d08a3c', '#ecae54', '#ffd888'], B = ['#b8541e', '#ee8c2a', '#ffb23c'], S = ['#e0605a', '#fff4e0'];
        for (let i = 0; i < 27; i++) { const x = 3 + i, y = i < 14 ? 29 : 29 - Math.round((i - 14) * 1.25); R(g, x, y, 1, 5, S[(i >> 1) & 1]); R(g, x, y + 4, 1, 1, mix(S[(i >> 1) & 1], '#7a3058', 0.35)); } R(g, 2, 33, 26, 2, T[2]); R(g, 2, 33, 26, 1, T[3]); for (const [x, h] of [[4, 4], [24, 4]]) { R(g, x, 34, 2, h, T[1]); R(g, x, 34, 1, h, T[3]); } for (let k = 0; k < 9; k++) R(g, 28, 24 + k, 2, 1, T[1]); // a deckchair, let right back
        for (let i = 0; i < 9; i++) { R(g, 4 + i, 26 + (i < 2 ? -1 : 0), 1, i < 2 ? 4 : 3, i < 1 ? K[3] : K[2]); } R(g, 5, 28, 8, 1, K[1]); R(g, 3, 24, 2, 3, K[3]); // his feet up
        for (let i = 0; i < 8; i++) R(g, 12 + i, 25 - (i >> 2), 1, 5, i % 3 ? '#fffaf0' : '#e2d4c4'); R(g, 13, 25, 7, 1, '#2f7fd0'); // linen
        for (let i = 0; i < 8; i++) { const x = 18 + i, y = 24 - i; R(g, x, y - 2, 3, 6, K[i > 5 ? 1 : 2]); R(g, x, y - 2, 1, 1, K[3]); } R(g, 20, 15, 7, 2, F[2]); R(g, 21, 17, 6, 1, '#2f7fd0'); R(g, 21, 18, 5, 1, '#d8404a'); // the collar
        blob(g, 23, 10, 5.4, 5.2, (x, y) => (x + y < 30 ? F[3] : x + y > 36 ? F[1] : F[2])); for (const [x, y] of [[26, 14], [28, 12], [25, 16], [22, 15], [27, 9]]) { R(g, x, y, 2, 1, F[1]); R(g, x, y - 1, 1, 1, F[3]); } R(g, 28, 13, 2, 3, F[1]);
        R(g, 15, 9, 4, 2, B[2]); R(g, 14, 10, 4, 2, B[1]); R(g, 14, 12, 1, 2, B[0]); R(g, 17, 11, 2, 1, B[0]); R(g, 20, 8, 2, 2, '#3a2034'); R(g, 20, 8, 1, 1, '#ffffff'); R(g, 19, 6, 4, 1, F[0]); // an eagle, from the neck up
        for (let i = 0; i < 6; i++) R(g, 13 + i, 20 + (i >> 2), 1, 2, K[2]); R(g, 12, 19, 2, 3, K[3]); // an arm out, and what is at the end of it
        R(g, 8, 17, 5, 5, '#ff9a5c'); R(g, 8, 17, 5, 1, '#ffe08a'); R(g, 8, 17, 1, 5, '#ffd0a0'); R(g, 9, 22, 3, 1, '#e0604a'); R(g, 11, 13, 1, 4, '#fff4e0'); R(g, 6, 14, 5, 1, '#e85a8a'); R(g, 7, 13, 3, 1, '#ff9ab8'); R(g, 8, 15, 1, 2, '#c08c58');
      }, [16, 37.6, 14, 1.8]);
      vary.radeck.forEach((c, f) => { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + f * Math.PI / 24, long = (i + f) & 1 ? 12 : 10; for (let r = 7; r < long; r++) R(g, Math.round(22.5 + Math.cos(a) * r), Math.round(10.5 + Math.sin(a) * r), 1, 1, r > 9 ? 'rgba(255,214,106,.5)' : 'rgba(255,226,138,.85)'); } blob(g, 22.5, 10.5, 9, 9, (x, y, k) => (k > 0.72 ? 'rgba(255,226,138,.55)' : 'rgba(255,246,204,.85)')); g.globalCompositeOperation = 'source-over'; });
      // Where the Red Lady is. Nothing else lives there.
      vary.slatestone = [[[8, 9, 6, 5.6], [13, 12, 3.4, 2.8]], [[9, 11, 6.6, 3.8]], [[7, 8, 3.8, 6.6], [12, 12, 4, 3]]].map((bits, n) => [sprite('', 18, 18, (g) => { for (const [x, y, a, b] of bits) blob(g, x, y, a, b, (i, j) => { const v = (i - x) / a * 0.8 + (j - y) / b; return y + b > 15.6 && j > 15 ? null : pick4(SLATEROCK, 2.4 - v * 1.5 + ((j + (i >> 2) + n) % 4 === 0 ? -0.7 : 0)); }); }, [9.5, 15, 7.6, 1.8])]);
      art.slatestone = vary.slatestone[0][0];
      vary.slatereeds = [0, 1, 2].map((n) => { // thin, and a long way apart, and all leaning the same way
        const draw = (blow) => { const c = cvs(22, 28), g = c.getContext('2d'); for (const [x, tall] of [[[5, 13], [8, 19], [10, 11], [12, 16], [15, 9]], [[6, 17], [9, 10], [11, 20], [14, 12]], [[4, 9], [7, 15], [11, 12], [13, 18], [16, 11]]][n]) { let X = x; for (let k = 0; k < tall; k++) { const u = k / tall; X = Math.round(x + (2.2 + blow) * u * u); R(g, X, 25 - k, 1, 1, u < 0.25 ? SLATEROCK[0] : u < 0.6 ? SLATEROCK[1] : SLATEGRASS[4]); } R(g, X, 23 - tall, 2, 3, '#dfe4ea'); R(g, X + 1, 25 - tall, 1, 2, '#aab4c0'); R(g, X + 2, 24 - tall, 1, 2, '#c4ccd6'); R(g, x + 1, 22, 1, 3, SLATEROCK[1]); R(g, x + 2, 21, 1, 2, SLATEGRASS[4]); } return pool(c, 11, 25.4, 6.5, 1.3); };
        return [draw(0), draw(1.3)];
      });
      art.slatereeds = vary.slatereeds[0][0];
    }

    // the clinic
    const LINEN = ['#a9b4cc', '#cdd6e4', '#e8eef4', '#ffffff'], MINT = ['#4f9a8a', '#74bfa8', '#a4dcc4', '#d2f2e0'];
    sprite('bed', 18, 34, (g) => { // made, with the corners done
      R(g, 1, 3, 16, 10, T[1]); R(g, 1, 3, 16, 1, T[3]); R(g, 2, 1, 14, 3, T[2]); R(g, 2, 1, 14, 1, T[3]); R(g, 2, 9, 14, 20, LINEN[2]); R(g, 2, 9, 1, 20, LINEN[3]); R(g, 15, 9, 1, 20, LINEN[1]);
      R(g, 4, 7, 10, 6, LINEN[3]); R(g, 4, 12, 10, 1, LINEN[1]); R(g, 13, 8, 1, 4, LINEN[1]); R(g, 2, 16, 14, 13, MINT[1]); R(g, 2, 15, 14, 2, MINT[3]); R(g, 2, 16, 1, 13, MINT[2]); R(g, 15, 17, 1, 12, MINT[0]); for (let y = 20; y < 28; y += 4) for (let x = 4 + (y & 4 ? 2 : 0); x < 14; x += 4) R(g, x, y, 1, 1, MINT[2]);
      R(g, 1, 27, 16, 5, T[2]); R(g, 1, 27, 16, 1, T[3]); R(g, 1, 31, 16, 1, T[0]); R(g, 5, 29, 8, 1, T[1]);
    }, [10, 32, 8.5, 1.5]);
    // ------------------------------------- people at home: a bed in the clinic, and two desks up the spire
    { // Snarfa, asleep. He is stable. Every hair of him is singed, and he is dreaming about something nice
      const F = ['#8a5230', '#c98838', '#edb650', '#ffe09a'], E = ['#6e3f2c', '#a8682e', '#cf9040', '#eab860'], C = tones('#2fa39a'), BURNT = '#4a2c30', N = 16, OX = 5, OY = 18;
      moving('snarfabed', N, 28, 52, (g, f) => {
        const up = f > 3 && f < 11 ? 1 : 0; g.translate(OX, OY); // up: he breathes in
        R(g, 1, 3, 16, 10, T[1]); R(g, 1, 3, 16, 1, T[3]); R(g, 2, 1, 14, 3, T[2]); R(g, 2, 1, 14, 1, T[3]); R(g, 2, 9, 14, 20, LINEN[2]); R(g, 2, 9, 1, 20, LINEN[3]); R(g, 15, 9, 1, 20, LINEN[1]);
        R(g, 15, -2, 2, 6, T[2]); R(g, 15, -2, 1, 6, T[3]); R(g, 13, -4, 6, 4, C[2]); R(g, 14, -5, 4, 1, C[3]); R(g, 13, -4, 2, 2, C[3]); R(g, 18, -3, 1, 3, C[1]); R(g, 11, -1, 4, 1, C[1]); // his cap, on the bedpost, on backwards
        R(g, 2, 2, 14, 12, LINEN[3]); R(g, 2, 13, 14, 1, LINEN[1]); R(g, 15, 3, 1, 10, LINEN[1]); R(g, 3, 2, 12, 1, LINEN[2]); R(g, 3, 12, 3, 1, LINEN[2]);
        blob(g, 8.5, 8.6, 4.5, 4.6, (x, y) => (x + y < 13 ? F[3] : x + y > 21 ? F[1] : F[2])); R(g, 6, 10, 6, 3, '#fff0cc'); R(g, 7, 13, 4, 1, '#eccf98'); // his face, turned up
        for (const [x0, m, k] of [[4, -1, 2], [13, 1, 1]]) for (const [d, y, h] of [[0, 5, 3], [1, 5, 6], [2, 7, 5]]) { const x = x0 + m * d; R(g, x, y, 1, h, E[d ? k : k + 1]); if (d) R(g, x, y + h - 1, 1, 1, BURNT); } // two big ears, let fall on the pillow
        for (const [x, y] of [[6, 5], [8, 4], [9, 4], [11, 5]]) R(g, x, y, 1, 1, BURNT); // singed at the tips
        for (const x of [5, 10]) { R(g, x, 7, 1, 1, '#6e3f2c'); R(g, x + 1, 8, 1, 1, '#6e3f2c'); R(g, x + 2, 7, 1, 1, '#6e3f2c'); } R(g, 8, 10, 2, 1, '#3a2034'); R(g, 6, 11, 1, 1, '#b0784a'); R(g, 7, 12, 4, 1, '#b0784a'); R(g, 11, 11, 1, 1, '#b0784a'); // shut eyes, a nose, and a smile
        R(g, 2, 16 - up, 14, 13 + up, MINT[1]); R(g, 2, 15 - up, 14, 2, MINT[3]); R(g, 2, 16, 1, 13, MINT[2]); R(g, 15, 17, 1, 12, MINT[0]); blob(g, 8.5, 21 - up * 0.6, 4.6, 4.4 + up * 0.6, (x, y) => (x + y < 27 ? MINT[2] : null)); R(g, 5, 26, 3, 2, MINT[2]); R(g, 10, 26, 3, 2, MINT[2]); for (const [x, y] of [[4, 23], [13, 20], [12, 25], [7, 25]]) R(g, x, y, 1, 1, MINT[0]); // the shape of him
        R(g, 1, 27, 16, 5, T[2]); R(g, 1, 27, 16, 1, T[3]); R(g, 1, 31, 16, 1, T[0]); R(g, 5, 26, 8, 5, '#fff8e2'); R(g, 5, 30, 8, 1, '#d8c4a0'); R(g, 6, 27, 5, 1, '#8d7aa0'); R(g, 6, 29, 3, 1, '#8d7aa0'); g.setTransform(1, 0, 0, 1, 0, 0);
      }, [OX + 10, OY + 32, 8.5, 1.5]);
      const RING = [[2, 0], [1, 1], [3, 1], [0, 2], [4, 2], [0, 3], [2, 3], [4, 3], [1, 4], [3, 4], [2, 5], [2, 6], [1, 7], [2, 7], [3, 7]]; // a smoke ring that has thought about it
      const thread = (k) => [12 + Math.sin(k * 0.62) * 2.2, 25 - k];
      vary.snarfabed.forEach((c, f) => { // the first picture is the whole rune, for anybody who has asked for nothing to move
        const g = c.getContext('2d'), n = (f + 8) % N, puff = (x, y, a, col = '#f4eeff') => { g.globalAlpha = a; R(g, Math.round(x), Math.round(y), 1, 1, col); };
        if (n < 8) for (let k = 0; k < 14; k++) { const head = n * 2.4 + 1; if (k > head || k < head - 11) continue; const [x, y] = thread(k), a = Math.min(1, (head - k) / 3 + 0.3) * 0.8; puff(x, y, a); if (k > 5) puff(x + 1, y, a * 0.5, '#cfc2f0'); }
        const born = clamp((n - 4) / 3, 0, 1), gone = clamp((n - 11) / 5, 0, 1), rise = Math.max(0, n - 8) * 0.55, off = Math.max(0, n - 9) * 0.7;
        if (n > 4) RING.forEach(([x, y], i) => { if (i / RING.length > born) return; const w = gone * (rnd2(i, 3) - 0.5) * 5, a = (1 - gone) * 0.95; puff(11 + x + off + w, 5 + y - rise, a, i % 4 === 1 ? '#cfe4ff' : '#ffffff'); puff(12 + x + off + w, 5 + y - rise, a * 0.32, '#a592d8'); });
        g.globalAlpha = 1;
      });
      const cup = (g, x, y, col) => { const D = mix(col, '#4a3070', 0.35); R(g, x - 1, y + 3, 7, 1, '#fffaf0'); R(g, x, y, 5, 3, col); R(g, x, y, 5, 1, '#fffaf0'); R(g, x + 1, y, 3, 1, '#8a5030'); R(g, x + 4, y + 1, 1, 2, D); R(g, x + 5, y + 1, 1, 1, col); };
      const open = (g, x, y, c) => { R(g, x, y + 3, 13, 2, LEATHER[c]); R(g, x + 1, y, 5, 4, PAPER[2]); R(g, x + 7, y, 5, 4, PAPER[1]); R(g, x + 6, y + 1, 1, 3, PAPER[0]); R(g, x + 1, y + 3, 11, 1, PAPER[0]); R(g, x + 2, y + 1, 3, 1, '#a99ab4'); R(g, x + 8, y + 1, 3, 1, '#a99ab4'); };
      const heap = (g, x, y, cs) => cs.forEach((c, i) => { const d = [0, 1, -1, 0][i & 3]; R(g, x + d, y - i * 2 - 2, 11, 2, LEATHER[c]); R(g, x + d, y - i * 2 - 2, 11, 1, mix(LEATHER[c], '#fff0c8', 0.35)); R(g, x + d + 10, y - i * 2 - 2, 1, 2, PAPER[2]); R(g, x + d + 2, y - i * 2 - 2, 1, 2, BRASS[2]); });
      sprite('deandesk', 32, 42, (g) => { // he is part of the way through all of them
        desk(g, 32, 22, 18);
        R(g, 15, 9, 2, 13, BRASS[2]); R(g, 16, 9, 1, 13, BRASS[1]); for (let i = 0; i < 6; i++) R(g, 13 - (i >> 1), 3 + i, 6 + (i >> 1) * 2, 1, i < 1 ? '#fff2c0' : i < 4 ? '#ffd98a' : '#f0b45c'); R(g, 11, 9, 10, 1, '#c8803c'); R(g, 15, 2, 2, 1, BRASS[3]); // one lamp
        heap(g, 1, 26, [0, 3, 4, 2]); open(g, 0, 13, 1); cup(g, 3, 9, '#5fa8c4');
        heap(g, 20, 26, [6, 1]); open(g, 19, 17, 2); cup(g, 23, 13, '#e07a98');
        open(g, 9, 23, 0); cup(g, 13, 19, '#7cbc7a');
      }, [17, 40.4, 15, 1.6]);
      sprite('fairydesk', 32, 32, (g, r) => { // nobody goes past it without saying who they are
        const B = ['#8f7a6a', '#c8b294', '#e6d6b6', '#fbf3dc'], L = PAL.leaf;
        R(g, 1, 17, 30, 13, B[1]); for (let x = 2; x < 30; x += 4) { R(g, x, 18, 3, 11, B[2]); R(g, x, 18, 1, 11, B[3]); } for (const [x, y] of [[4, 22], [11, 26], [19, 21], [27, 25], [23, 27]]) R(g, x, y, 2, 1, B[0]); R(g, 1, 29, 30, 1, B[0]); // birch, with the bark on
        R(g, 0, 11, 32, 6, B[2]); R(g, 0, 11, 32, 1, B[3]); R(g, 0, 16, 32, 1, B[0]); R(g, 4, 13, 24, 2, '#9ccc9c'); R(g, 4, 13, 24, 1, '#bfe4b4');
        for (let x = 0; x < 32; x++) { const y = 17 + Math.round(Math.sin(x * 0.72) * 1.2), n = 1 + (x % 5 === 2 ? 3 : x % 3 === 0 ? 2 : 0); R(g, x, y, 1, n, L[(x + n) % 3 + 1]); if (x % 5 === 2) { R(g, x - 1, y + 1, 3, 1, L[3]); R(g, x, y + n, 1, 1, L[4]); } } // ivy, along the front
        for (const [x, y] of [[3, 19], [13, 21], [24, 19], [30, 21]]) { R(g, x - 1, y, 3, 1, '#ff9ab8'); R(g, x, y - 1, 1, 3, '#ff9ab8'); R(g, x, y, 1, 1, '#ffe08a'); }
        for (let y = 2; y < 30; y++) { const x = 1 + Math.round(Math.sin(y * 0.5) * 1); R(g, x, y, 1, 1, L[1]); if (y % 4 === 1) { R(g, x + 1, y - 1, 2, 2, L[3]); R(g, x + 2, y - 1, 1, 1, L[4]); } if (y % 4 === 3 && x > 0) R(g, x - 1, y - 1, 1, 2, L[2]); } R(g, 2, 1, 2, 2, L[4]); // and up one corner, because it likes her
        R(g, 7, 4, 11, 7, T[2]); R(g, 7, 4, 11, 1, T[3]); R(g, 8, 5, 9, 5, '#fff8e2'); R(g, 9, 6, 7, 1, '#c8587a'); R(g, 9, 8, 5, 1, '#8d7aa0'); R(g, 9, 11, 2, 1, T[1]); R(g, 14, 11, 2, 1, T[1]); // one sign
        R(g, 23, 6, 3, 1, BRASS[2]); R(g, 22, 7, 5, 1, BRASS[2]); R(g, 21, 8, 7, 3, BRASS[2]); R(g, 21, 8, 2, 3, BRASS[3]); R(g, 22, 7, 2, 1, BRASS[3]); R(g, 26, 8, 2, 3, BRASS[1]); R(g, 22, 8, 1, 1, '#ffffff'); R(g, 20, 11, 9, 1, BRASS[0]); R(g, 24, 4, 1, 2, BRASS[1]); // one bell
      }, [17, 30.2, 15, 1.7]);
    }

    sprite('bedcurtain', 22, 46, (g) => { // drawn right round, and still
      R(g, 0, 2, 22, 2, BRASS[1]); R(g, 0, 2, 22, 1, BRASS[3]); for (let x = 2; x < 21; x += 4) R(g, x, 3, 1, 3, BRASS[0]);
      for (let x = 1; x < 21; x++) { const k = (x + 1) % 5, end = 41 + (k === 2 ? 1 : k === 0 ? -1 : 0); R(g, x, 5, 1, end - 5, k === 0 ? MINT[0] : k === 1 ? MINT[1] : k === 3 ? MINT[3] : MINT[2]); R(g, x, end - 4, 1, 1, LINEN[3]); R(g, x, end - 1, 1, 1, MINT[0]); }
      for (const x of [5, 11]) { R(g, x, 42, 5, 3, '#ffd166'); R(g, x, 44, 5, 1, '#c08a3c'); R(g, x + 2, 42, 1, 2, '#e85a8a'); R(g, x + 1, 43, 3, 1, '#e85a8a'); } // side by side
    }, [12, 43.6, 10, 1.7]);
    vary.medshelf = [0, 1].map((n) => { // everything labelled, in the same hand
      const c = cvs(16, 30), g = c.getContext('2d'), r = rngFrom(hash('medshelf' + n)), W = ['#8c9ab6', '#b9c6d8', '#dfe8f0', '#ffffff'];
      R(g, 0, 0, 16, 30, W[0]); R(g, 1, 3, 14, 26, '#5d6a8a'); R(g, 0, 0, 16, 3, W[2]); R(g, 0, 0, 16, 1, W[3]);
      for (const y of [11, 19, 27]) {
        for (let x = 2; x < 14; x += y === 19 && n ? 6 : 4) { const q = ['#e2805a', '#7fc0a8', '#9a8ad0', '#e6c25a', '#7fb4e0', '#d87a9a'][(r() * 6) | 0]; if (y === 19 && n) { R(g, x, y - 4, 5, 4, LINEN[2]); R(g, x, y - 4, 5, 1, LINEN[3]); R(g, x, y - 2, 5, 1, LINEN[1]); } else { R(g, x, y - 5, 3, 5, q); R(g, x, y - 5, 1, 5, mix(q, '#ffffff', 0.55)); R(g, x + 1, y - 3, 2, 2, LINEN[3]); R(g, x + 1, y - 6, 1, 1, '#c5935c'); } }
        R(g, 0, y, 16, 1, W[3]); R(g, 0, y + 1, 16, 1, W[1]);
      }
      R(g, 0, 3, 1, 27, W[2]); R(g, 15, 3, 1, 27, W[0]); return [c];
    });
    art.medshelf = vary.medshelf[0][0];

    // Transmutation
    const IRON = ['#2c2740', '#453f5e', '#676082', '#9690ac'];
    moving('cauldron', 4, 26, 28, (g, f) => {
      for (const x of [5, 18]) R(g, x, 21, 3, 5, IRON[0]); R(g, 9, 23, 8, 2, '#e8542e'); R(g, 10, 22 - (f & 1), 6, 2, '#ff9a3c'); R(g, 12, 21 - (f & 1), 2, 2, '#ffe08a');
      blob(g, 12.5, 15, 10.5, 8, (x, y, k) => (k > 0.86 ? IRON[0] : (x - 12) + (y - 15) * 1.4 < -9 ? IRON[3] : (x - 12) + (y - 15) < 1 ? IRON[2] : IRON[1])); blob(g, 12.5, 9.4, 11, 3.8, () => IRON[2]); R(g, 3, 7, 8, 1, IRON[3]);
      blob(g, 12.5, 9.4, 9, 2.7, (x, y) => (y < 8 ? '#2f7a68' : (x + f * 3) % 7 < 2 ? '#a8f0c0' : '#5ecf9a'));
      for (const [x, y, q] of [[[8, 8, 1.6], [15, 6, 1]], [[8, 6, 1.2], [16, 9, 1.8]], [[11, 9, 1.8], [7, 4, 0.8]], [[11, 6, 1.2], [17, 8, 1.4]]][f]) blob(g, x, y, q, q, (i, j) => (i + j < x + y ? '#e2ffe8' : '#8ae8b4'));
    }, [14, 25.4, 11, 1.9]);
    moving('furnace', 3, 32, 46, (g, f) => { // for glass. It has not been let go out since the trains
      const B = BRICK; for (let y = 8; y < 44; y++) for (let x = 1; x < 31; x++) { if (y < 14 && (x < 14 - y + 1 || x > 16 + y)) continue; const row = y >> 2, a = x + (row & 1) * 3; R(g, x, y, 1, 1, (y & 3) === 3 || a % 7 === 0 ? B[0] : (y & 3) === 0 ? B[3] : rnd2(Math.floor(a / 7), row) > 0.7 ? B[3] : x > 24 ? B[1] : B[2]); }
      blob(g, 26, 10, 4.6, 2.6, (x, y) => (y > 10 ? '#b98448' : x + y < 34 ? '#fbe2a8' : '#e8bc74')); R(g, 21, 11, 10, 2, '#c8d4e4'); R(g, 21, 12, 10, 1, '#8ea0ba'); R(g, 25, 9, 1, 1, '#a86a3a'); R(g, 27, 10, 1, 1, '#a86a3a'); // somebody's lunch
      R(g, 11, 0, 10, 10, B[1]); R(g, 11, 0, 3, 10, B[2]); R(g, 10, 0, 12, 3, PAL.stone[1]); R(g, 10, 0, 12, 1, PAL.stone[3]);
      blob(g, 15.5, 25, 9, 9, () => PAL.stone[1]); R(g, 7, 25, 18, 8, PAL.stone[1]); blob(g, 15.5, 25, 7, 7, () => '#7c2338'); R(g, 9, 25, 14, 8, '#7c2338');
      const w = [0, 1, -1][f]; blob(g, 15.5 + w, 28, 5.6, 5.5, () => '#e8542e'); blob(g, 15.5, 29, 4.4, 4, () => '#ff9a3c'); blob(g, 15.5 - w, 30, 3, 2.8, () => '#ffe08a'); R(g, 14, 30, 3, 2, '#fffbe0'); R(g, 7, 33, 18, 2, PAL.stone[2]); R(g, 7, 33, 18, 1, PAL.stone[3]);
      R(g, 5, 38, 22, 4, IRON[1]); R(g, 5, 38, 22, 1, IRON[3]); for (let x = 7; x < 26; x += 3) R(g, x, 39, 1, 3, IRON[0]); R(g, 26, 26, 2, 14, T[3]); R(g, 26, 23, 2, 3, IRON[3]); blob(g, 26.5, 21, 2.4, 2.8, (x, y) => (x + y < 47 ? '#ffe9b0' : '#f0a058')); // a gather of glass on its pipe
    }, [17, 44, 15.5, 1.7]);
    moving('glassbox', 6, 22, 40, (g, f) => { // whatever it is, it has not settled
      wood(g, 2, 28, 18, 3); post(g, 4, 31, 3, 7); post(g, 15, 31, 3, 7); R(g, 7, 33, 8, 1, T[1]);
      R(g, 3, 5, 16, 23, 'rgba(188,232,244,.42)'); const C = ['#b04a7e', '#e0709a', '#ffb0c4'], cx = 11, cy = 19;
      const q = [[4, 4], [3, 6], [6, 3], [5, 5], [4, 3], [3, 5]][f]; blob(g, cx, cy + 6 - q[1], q[0], q[1], (x, y, k) => (x + y < cx + cy + 4 - q[1] ? C[2] : k > 0.75 ? C[0] : C[1]));
      if (f === 1) for (const m of [-1, 1]) { R(g, cx + m * 4, cy - 3, 2, 1, C[1]); R(g, cx + m * 5, cy - 4, 2, 2, C[2]); } // nearly wings
      if (f === 2) for (const x of [6, 9, 13, 16]) R(g, x, 25, 1, 3, C[0]); // nearly legs
      if (f === 3) for (const [x, y] of [[8, 13], [11, 11], [14, 13]]) { R(g, x, y, 1, 3, C[0]); R(g, x - 1, y - 1, 3, 2, '#ffe08a'); } // nearly flowers
      if (f === 4) { R(g, 14, 21, 4, 2, C[1]); R(g, 17, 19, 1, 3, C[2]); } if (f === 5) { R(g, 10, 12, 1, 4, '#5fae6a'); R(g, 11, 11, 4, 2, '#8fd070'); R(g, 7, 13, 3, 1, '#8fd070'); }
      if (f === 0 || f === 4) { R(g, 9, 21, 1, 2, '#3a2040'); R(g, 12, 21, 1, 2, '#3a2040'); }
      R(g, 2, 3, 18, 2, BRASS[2]); R(g, 2, 3, 18, 1, BRASS[3]); R(g, 2, 27, 18, 2, BRASS[1]); for (const x of [2, 19]) R(g, x, 4, 1, 24, BRASS[x < 9 ? 3 : 1]); R(g, 4, 6, 1, 14, '#ffffff'); R(g, 6, 6, 1, 6, 'rgba(255,255,255,.7)'); R(g, 9, 1, 4, 2, BRASS[1]);
    }, [12, 38, 9, 1.6]);
    vary.blackcurtain = [0, 1].map((n) => { // meets the next one, so a row of them is one curtain
      const c = cvs(16, 40), g = c.getContext('2d'), K = ['#0f0b18', '#1d1729', '#2d2540', '#453a5c'];
      R(g, 0, 0, 16, 2, IRON[2]); R(g, 0, 0, 16, 1, IRON[3]); for (let x = 0; x < 16; x++) { const k = (x + n * 3) % 8, end = 38 + (k > 1 && k < 5 ? 1 : 0); R(g, x, 2, 1, end - 2, k === 0 ? K[0] : k === 1 ? K[1] : k === 3 ? K[3] : k < 5 ? K[2] : K[1]); R(g, x, 3, 1, 1, K[0]); } for (let x = 2; x < 16; x += 4) R(g, x, 1, 1, 2, IRON[3]);
      return [c];
    });
    art.blackcurtain = vary.blackcurtain[0][0];
    sprite('dragoncrate', 32, 36, (g, r) => { // one says it is full, one says it is empty. The crate has no opinion
      R(g, 1, 6, 30, 28, '#231a30'); for (let y = 9; y < 32; y += 6) { R(g, 1, y, 30, 4, T[2]); R(g, 1, y, 30, 1, T[3]); R(g, 1, y + 3, 30, 1, T[1]); for (let k = 0; k < 4; k++) R(g, 3 + ((r() * 24) | 0), y + 1 + (k & 1), 3, 1, T[1]); }
      wood(g, 0, 3, 32, 5); R(g, 1, 4, 30, 1, '#dba86c'); wood(g, 0, 31, 32, 3); for (const x of [0, 14, 28]) { post(g, x, 5, 4, 28); for (const y of [7, 31]) R(g, x + 1, y, 1, 1, '#e8e0ea'); }
      R(g, 0, 18, 32, 2, IRON[1]); R(g, 0, 18, 32, 1, IRON[3]); R(g, 13, 16, 6, 7, BRASS[1]); R(g, 13, 16, 6, 1, BRASS[3]); R(g, 15, 18, 2, 3, IRON[0]);
      for (const [x, y] of [[5, 33], [10, 34], [22, 34], [26, 33], [18, 33]]) { R(g, x, y, 3, 1, PAL.thatch[3]); R(g, x + 1, y - 1, 2, 1, PAL.thatch[4]); }
      R(g, 21, 10, 6, 5, PAPER[1]); R(g, 21, 10, 6, 1, PAPER[2]); R(g, 23, 12, 2, 1, '#7d5f86'); R(g, 23, 9, 1, 2, '#e0483e');
      blob(g, 7.5, 8, 3, 3, (x, y) => (x + y < 14 ? '#ff7a6c' : x + y > 17 ? '#8e2030' : '#d23c40')); R(g, 7, 8, 2, 1, '#8e2030'); R(g, 6, 11, 1, 2, '#b03038'); // wax, across the lid
    }, [17, 34, 15.5, 1.7]);
    { const from = art.dragoncrate; sprite('dragoncushion', 32, 40, (g) => { g.drawImage(from, 0, 0); blob(g, 25, 36, 6, 3, (x, y, k) => (k > 0.8 ? '#8e2f58' : x + y < 59 ? '#f08aa8' : '#d2587e')); for (const x of [19, 31]) R(g, x, 35, 1, 2, '#ffe08a'); R(g, 25, 35, 1, 1, '#8e2f58'); }); }

    // the tube room, and breakfast
    moving('tubes', 6, 16, 46, (g, f) => { // brass and glass, floor to ceiling, and a chit going past
      R(g, 0, 0, 16, 46, '#4a3458'); R(g, 0, 0, 16, 2, T[1]);
      for (const [x, way, n] of [[1, -1, 0], [9, 1, 3]]) {
        R(g, x, 0, 6, 46, '#86b8c8'); R(g, x, 0, 1, 46, '#dff6f8'); R(g, x + 1, 0, 1, 46, '#b4dce4'); R(g, x + 5, 0, 1, 46, '#5a86a0');
        const y = (((f + n) % 6) * 9 * way + 90) % 54 - 5; R(g, x + 1, y, 4, 6, PAPER[1]); R(g, x + 1, y, 4, 1, PAPER[2]); R(g, x + 2, y + 2, 2, 1, '#8a6ac0'); R(g, x + 2, y + 4, 2, 1, '#8a6ac0'); for (const k of [1, 2, 3]) R(g, x + 2, y - way * k * 2 + (way < 0 ? 5 : 0), 2, 1, '#d8f4ff');
        for (const yy of [4, 22, 40]) { R(g, x - 1, yy, 8, 3, BRASS[1]); R(g, x - 1, yy, 8, 1, BRASS[3]); R(g, x - 1, yy + 2, 8, 1, BRASS[0]); }
      }
      R(g, 0, 12, 16, 1, BRASS[0]); R(g, 0, 32, 16, 1, BRASS[0]);
    }, null);
    sprite('sortdesk', 32, 40, (g, r) => { // a hole for everyone. Some have two
      R(g, 1, 2, 30, 18, T[1]); R(g, 0, 0, 32, 3, T[2]); R(g, 0, 0, 32, 1, T[3]);
      for (let y = 4; y < 18; y += 5) for (let x = 2; x < 29; x += 5) { R(g, x, y, 4, 4, '#3f2740'); if (r() < 0.72) { const n = 1 + ((r() * 3) | 0); for (let k = 0; k < n; k++) R(g, x + (k & 1), y + 3 - k, 3, 1, k & 1 ? PAPER[1] : PAPER[2]); } }
      desk(g, 32, 19, 19); for (const [x, y, w, c] of [[3, 20, 5, 1], [5, 18, 5, 2], [12, 21, 4, 2], [21, 20, 6, 1], [22, 18, 6, 2], [22, 16, 5, 1]]) { R(g, x, y, w, 3, PAPER[c]); R(g, x, y + 2, w, 1, PAPER[0]); R(g, x + 1, y + 1, 2, 1, '#8a6ac0'); }
      R(g, 17, 17, 3, 4, '#3b4a90'); R(g, 17, 17, 3, 1, '#8fa8e8'); R(g, 19, 11, 1, 6, '#ffffff'); R(g, 20, 10, 1, 4, '#e0dcee');
    }, [17, 38.4, 15, 1.6]);
    sprite('chitbasket', 18, 20, (g, r) => {
      for (const [x, y] of [[4, 5], [8, 3], [11, 5], [6, 6], [10, 7]]) { R(g, x, y, 4, 4, PAPER[1 + (x & 1)]); R(g, x + 1, y + 1, 2, 1, '#8a6ac0'); }
      for (let y = 8; y < 18; y++) { const q = y < 10 ? 7 : 6 - ((y - 10) >> 2); for (let x = -q; x < q; x++) R(g, 9 + x, y, 1, 1, y < 10 ? (y === 8 ? '#f0cb8f' : T[3]) : ((x >> 1) + (y >> 1)) & 1 ? '#d8a868' : x > 3 ? T[1] : T[2]); }
      R(g, 1, 17, 3, 1, PAPER[2]); R(g, 14, 18, 3, 1, PAPER[1]);
    }, [10, 17.6, 7.5, 1.6]);
    for (const [name, prop] of [['messtable', 0], ['messtablebook', 1]]) sprite(name, 32, 26, (g) => { // laid for two hundred. Nobody at it
      for (const x of [2, 26]) { R(g, x, 13, 4, 11, T[1]); R(g, x, 13, 1, 11, T[2]); } R(g, 0, 4, 32, 9, topT); R(g, 0, 4, 32, 1, topL); for (const y of [7, 10]) R(g, 0, y, 32, 1, '#d09a62'); R(g, 0, 12, 32, 2, T[2]); R(g, 0, 14, 32, 1, T[0]);
      R(g, 4, 18, 24, 3, T[3]); R(g, 4, 18, 24, 1, topL); R(g, 4, 21, 24, 1, T[0]); for (const x of [6, 24]) R(g, x, 21, 2, 4, T[1]);
      for (const x of [5, 15, 26]) { blob(g, x, 9, 3.4, 1.9, (i, j, k) => (k > 0.6 ? '#a9c4e4' : '#ffffff')); R(g, x - 1, 8, 3, 1, '#fbe2a8'); R(g, x - 1, 9, 3, 1, '#d8a458'); } for (const x of [10, 21]) { R(g, x - 1, 5, 3, 3, '#7fb4e0'); R(g, x - 1, 5, 3, 1, '#ffffff'); R(g, x + 2, 6, 1, 1, '#5a86b4'); } // a plate, a cup, and a piece of shortbread each
      if (prop) { R(g, 24, 22, 8, 3, '#3f7a62'); R(g, 24, 22, 8, 1, '#8cc49a'); R(g, 31, 22, 1, 3, '#fff8e2'); } // THE EVEN KEEL
    }, [17, 24.4, 15.5, 1.7]);
    const stand = (g) => { R(g, 8, 17, 3, 7, T[1]); R(g, 8, 17, 1, 7, T[2]); R(g, 5, 23, 9, 2, T[1]); blob(g, 9.5, 15, 8.4, 3.6, () => T[1]); blob(g, 9.5, 14, 8.4, 3.6, (x, y, k) => (k > 0.76 && x + y < 22 ? topL : topT)); blob(g, 9.5, 14, 6.6, 2.6, () => '#f4ecdc'); };
    sprite('teapot', 20, 28, (g) => { // on a table of its own. Washed, dried and put back
      stand(g); const P = ['#3f6a9c', '#6fa0d0', '#a8d0ee', '#eaf8ff']; blob(g, 9, 9.6, 5, 4.4, (x, y, k) => (x + y < 15 ? P[3] : k > 0.7 && x > 9 ? P[0] : y > 11 ? P[1] : P[2])); R(g, 6, 5, 6, 1, P[1]); R(g, 8, 3, 2, 2, P[2]); R(g, 13, 9, 2, 2, P[1]); R(g, 15, 7, 1, 3, P[2]); R(g, 16, 6, 1, 1, P[3]); R(g, 2, 7, 2, 1, P[1]); R(g, 1, 8, 1, 3, P[1]); R(g, 2, 11, 2, 1, P[0]); for (const [x, y] of [[8, 9], [10, 10]]) R(g, x, y, 1, 1, '#ffd95e'); R(g, 13, 13, 4, 2, P[3]); R(g, 13, 15, 3, 1, P[1]);
    }, [10.5, 25, 7, 1.5]);
    sprite('teapotcosy', 20, 28, (g) => { // the same pot, in wool, with ears
      stand(g); const C = ['#a8424e', '#d8606a', '#f08a86', '#ffc0b0']; R(g, 14, 8, 2, 2, '#6fa0d0'); R(g, 15, 7, 1, 2, '#a8d0ee'); R(g, 16, 6, 1, 1, '#eaf8ff'); R(g, 2, 8, 1, 3, '#6fa0d0'); R(g, 3, 7, 1, 1, '#6fa0d0'); for (const x of [4, 11]) { R(g, x, 1, 3, 4, C[1]); R(g, x + 1, 2, 1, 2, C[3]); }
      blob(g, 9, 9, 5.8, 5.2, (x, y) => (y % 3 === 0 ? '#fff0dc' : (x + y) & 1 ? C[x + y < 16 ? 3 : 2] : C[x > 11 ? 0 : 1])); R(g, 6, 8, 1, 2, '#3a2040'); R(g, 11, 8, 1, 2, '#3a2040'); R(g, 8, 10, 2, 1, '#3a2040');
    }, [10.5, 25, 7, 1.5]);
    sprite('shortbread', 20, 28, (g) => { // fresh, and nobody to eat it
      stand(g); blob(g, 9.5, 12.6, 6.6, 2.6, (x, y, k) => (k > 0.7 ? '#c3d2ea' : '#ffffff')); for (const [x, y] of [[5, 10], [9, 10], [13, 10], [7, 8], [11, 8], [9, 6]]) { R(g, x - 1, y, 4, 3, '#e8bc74'); R(g, x - 1, y, 4, 1, '#fbe2a8'); R(g, x - 1, y + 2, 4, 1, '#b98448'); R(g, x, y + 1, 1, 1, '#b98448'); R(g, x + 2, y + 1, 1, 1, '#b98448'); }
    }, [10.5, 25, 7, 1.5]);

    // Things that somebody in the College talks about.
    sprite('oldchair', 18, 28, (g) => { // seen from the front
      for (const x of [3, 13]) { post(g, x, 3, 2, 15); R(g, x, 20, 2, 7, T[1]); R(g, x, 20, 1, 7, T[2]); } wood(g, 3, 2, 12, 3); wood(g, 4, 8, 10, 2); R(g, 2, 15, 14, 5, topT); R(g, 2, 15, 14, 1, topL); R(g, 2, 19, 14, 2, T[1]); R(g, 5, 23, 8, 1, T[1]);
    }, [10, 26, 7.5, 1.6]);
    sprite('chairaway', 18, 28, (g) => { // seen from the side, looking left
      R(g, 3, 20, 2, 7, T[1]); R(g, 3, 20, 1, 7, T[2]); post(g, 12, 2, 3, 25); wood(g, 11, 2, 4, 2); for (const y of [7, 11]) R(g, 11, y, 2, 1, T[1]); R(g, 2, 15, 12, 4, topT); R(g, 2, 15, 12, 1, topL); R(g, 2, 18, 12, 2, T[1]);
    }, [10, 26, 7.5, 1.6]);
    vary.hookwall = [0, 1].map((n) => { // standing chits, as thick as your hand is wide. Every one of them is still doing what it says
      const c = cvs(16, 46), g = c.getContext('2d'), r = rngFrom(hash('hookwall' + n)); R(g, 0, 0, 16, 46, '#5a3a40'); R(g, 0, 0, 16, 2, T[2]);
      for (let row = 0; row < 7; row++) for (let i = 0; i < 3; i++) { const x = i * 5 + (r() < 0.5 ? 0 : 1), y = 3 + row * 6; R(g, x + 2, y, 1, 2, BRASS[3]); for (let k = 3; k >= 0; k--) { const h = 6 + ((r() * 4) | 0) - k; R(g, x + (k & 1), y + 2 + k, 5, h, k ? PAPER[k & 1] : PAPER[r() < 0.6 ? 2 : 1]); } R(g, x + 1, y + 4, 3, 1, r() < 0.3 ? '#c8503f' : '#8a6ac0'); R(g, x + 1, y + 6, 2, 1, '#8d7aa0'); }
      R(g, 0, 44, 16, 2, T[1]); return [c];
    });
    art.hookwall = vary.hookwall[0][0];
    sprite('sink', 32, 27, (g) => { // stone, with a pump, and every pot in the College
      R(g, 1, 8, 30, 17, PAL.stone[1]); R(g, 1, 8, 1, 17, PAL.stone[3]); R(g, 0, 6, 32, 7, PAL.stone[3]); R(g, 0, 6, 32, 1, '#f0ecf2'); R(g, 0, 12, 32, 1, PAL.stone[0]); R(g, 3, 7, 18, 4, '#4a4260'); R(g, 4, 9, 16, 2, '#7fc4dc'); R(g, 6, 9, 5, 1, '#eafcff'); for (const [x, y] of [[8, 8], [13, 9], [11, 7]]) R(g, x, y, 2, 2, '#ffffff');
      R(g, 22, 0, 2, 8, IRON[2]); R(g, 17, 0, 6, 2, IRON[2]); R(g, 17, 1, 2, 3, IRON[1]); R(g, 24, 1, 4, 1, IRON[3]); for (const [x, y, c] of [[24, 6, '#7fb4e0'], [27, 5, '#e2805a'], [25, 2, '#e6c25a']]) { R(g, x, y, 5, 4, c); R(g, x, y, 5, 1, '#ffffff'); R(g, x + 4, y + 1, 1, 3, mix(c, '#2a1840', 0.35)); } R(g, 5, 15, 22, 8, PAL.stone[2]); R(g, 5, 15, 22, 1, PAL.stone[0]);
    }, [17, 25, 15, 1.7]);
    sprite('piletable', 32, 40, (g) => { // please don't look at the pile
      for (const x of [2, 27]) { R(g, x, 26, 3, 12, T[1]); R(g, x, 26, 1, 12, T[2]); } R(g, 0, 19, 32, 7, topT); R(g, 0, 19, 32, 1, topL); R(g, 0, 25, 32, 2, T[1]);
      [0, 5, 2, 7, 1, 4, 6, 3].forEach((c, i) => { const x = 4 + [0, 1, -1, 2, 0, 1, 3, 2][i]; R(g, x, 20 - i * 2.5 | 0, 13, 3, LEATHER[c]); R(g, x, 20 - i * 2.5 | 0, 13, 1, mix(LEATHER[c], '#fff0c8', 0.35)); R(g, x + 12, 21 - i * 2.5 | 0, 1, 2, PAPER[2]); });
      [6, 1, 3, 0, 5].forEach((c, i) => { const x = 18 + [0, 1, 0, -1, 1][i]; R(g, x, 20 - i * 3, 11, 3, LEATHER[c]); R(g, x, 20 - i * 3, 11, 1, mix(LEATHER[c], '#fff0c8', 0.35)); R(g, x + 10, 21 - i * 3, 1, 2, PAPER[2]); });
    }, [17, 38, 15, 1.7]);
    sprite('onetube', 12, 46, (g) => { // for the chits: down through the floor, to the tube room
      R(g, 3, 0, 6, 45, '#86b8c8'); R(g, 3, 0, 1, 45, '#dff6f8'); R(g, 8, 0, 1, 45, '#5a86a0'); for (const y of [3, 18, 40]) { R(g, 2, y, 8, 3, BRASS[2]); R(g, 2, y, 8, 1, BRASS[3]); R(g, 2, y + 2, 8, 1, BRASS[0]); } R(g, 3, 25, 6, 5, '#3a2448'); R(g, 1, 30, 10, 2, BRASS[2]); R(g, 1, 30, 10, 1, BRASS[3]); R(g, 4, 9, 4, 6, PAPER[2]); R(g, 5, 11, 2, 1, '#8a6ac0');
    }, [6.5, 44, 5.5, 1.5]);
    sprite('oddcrate', 18, 22, (g) => { // it came for Transmutation. It isn't like the others
      R(g, 1, 4, 16, 16, '#5a7a6a'); R(g, 1, 4, 16, 1, '#a8d0b0'); R(g, 1, 4, 1, 16, '#8cb89a'); R(g, 16, 5, 1, 15, '#3a5450'); for (const y of [8, 15]) { R(g, 1, y, 16, 2, IRON[1]); R(g, 1, y, 16, 1, IRON[3]); } R(g, 5, 5, 8, 11, PAPER[2]); for (const [x, y, w] of [[7, 7, 4], [10, 8, 1], [9, 9, 2], [8, 10, 2], [8, 13, 2]]) R(g, x, y, w, 1, '#c8503f'); R(g, 6, 7, 1, 1, '#c8503f'); for (const [x, y] of [[3, 1], [8, 0], [13, 2]]) { R(g, x, y, 1, 3, '#bdf0c8'); R(g, x + 1, y + 1, 1, 1, '#ffffff'); } // and it hums
    }, [10, 20, 8, 1.6]);
    sprite('seminarboard', 24, 20, (g) => { // smaller and smaller, as far as the skirting board
      R(g, 0, 0, 24, 19, T[1]); R(g, 0, 0, 24, 1, T[3]); R(g, 1, 1, 22, 17, '#2f4a48'); for (const [y, w, c] of [[3, 16, '#ffffff'], [4, 14, '#ffffff'], [7, 18, '#d8ece4'], [10, 17, '#b4d0c8'], [12, 19, '#9abcb2'], [14, 18, '#84a89e'], [15, 19, '#789c92'], [16, 20, '#6c9086'], [17, 20, '#628478']]) for (let x = 2; x < 2 + w; x++) if ((x * 7 + y * 3) % 5) R(g, x, y, 1, 1, c); R(g, 1, 18, 22, 1, T[3]); R(g, 16, 17, 3, 1, '#ffffff');
    });
    { // the desk with BACK SOON on it, and a flower next to that
      const from = art.visitordesk; sprite('clerkdesk', 32, 36, (g) => { g.drawImage(from, 0, 6); R(g, 14, 12, 3, 4, '#a8d0ee'); R(g, 14, 12, 1, 4, '#ffffff'); R(g, 15, 5, 1, 7, PAL.leaf[2]); R(g, 16, 8, 2, 1, PAL.leaf[3]); for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) R(g, 15 + i, 4 + j, 1, 1, '#ff8ab4'); R(g, 14, 3, 3, 3, '#ffb4cc'); R(g, 15, 4, 1, 1, '#ffd95e'); });
    }
    { // the mushroom, once the floor has been mended round it
      const from = art.floorshroom; sprite('shroomhome', 32, 46, (g) => {
        g.drawImage(from, 0, 0, 32, 38, 0, 3, 32, 38); g.clearRect(0, 27, 10, 19); g.clearRect(22, 27, 10, 19); g.clearRect(0, 41, 32, 5); R(g, 9, 40, 14, 1, '#8a5a3c');
        blob(g, 7, 41, 6, 3, (x, y, k) => (k > 0.8 ? '#3a4a80' : x + y < 46 ? '#8fb0ec' : '#5f7fc8')); R(g, 7, 40, 1, 1, '#3a4a80'); R(g, 22, 40, 9, 3, LEATHER[5]); R(g, 22, 40, 4, 1, '#e8a088'); R(g, 27, 40, 4, 1, '#e8a088'); R(g, 26, 39, 1, 4, '#6d2a30'); R(g, 22, 43, 9, 1, PAPER[2]); // a cushion, and a book, face down
      }, [16.5, 42.4, 15, 2.4]);
    }
    sprite('acornshelf', 16, 46, (g) => { g.drawImage(vary.tallshelf[1][0], 0, 0); R(g, 1, 21, 14, 7, '#4b2d44'); R(g, 1, 21, 4, 7, LEATHER[1]); R(g, 1, 21, 1, 7, '#8fa8e8'); R(g, 11, 21, 4, 7, LEATHER[0]); R(g, 11, 21, 1, 7, '#d8808c'); R(g, 6, 24, 3, 3, '#c08a4c'); R(g, 6, 23, 3, 1, '#6d4a34'); R(g, 7, 22, 1, 1, '#6d4a34'); R(g, 6, 24, 1, 2, '#ecc080'); R(g, 6, 28, 4, 3, PAPER[2]); R(g, 7, 29, 2, 1, '#c8503f'); });
    sprite('casefiles', 16, 46, (g) => { // eighteen between the two of them. All eighteen say the same thing
      R(g, 0, 0, 16, 46, T[0]); R(g, 1, 4, 14, 40, '#4b2d44'); R(g, 0, 0, 16, 4, T[2]); R(g, 0, 0, 16, 1, T[3]); R(g, 6, 1, 4, 2, BRASS[2]);
      for (const y of [16, 29, 42]) { for (let i = 0; i < 3; i++) { const x = 2 + i * 4; R(g, x, y - 10, 4, 10, '#b4b0c4'); R(g, x, y - 10, 1, 10, '#e0dcea'); R(g, x + 3, y - 10, 1, 10, '#7a7492'); R(g, x + 1, y - 7, 2, 4, '#c8404a'); } R(g, 0, y, 16, 1, T[3]); R(g, 0, y + 1, 16, 1, T[1]); } R(g, 0, 4, 1, 42, T[2]); R(g, 15, 4, 1, 42, T[1]);
    });
    sprite('curtaincard', 16, 40, (g) => { g.drawImage(vary.blackcurtain[0][0], 0, 0); R(g, 4, 15, 9, 8, PAPER[2]); R(g, 4, 22, 9, 1, PAPER[0]); for (const [y, w] of [[17, 7], [19, 5]]) R(g, 5, y, w, 1, '#5a4668'); R(g, 8, 14, 1, 2, '#e0483e'); });
    sprite('fern', 24, 34, (g) => { // it has been asked a great many questions
      const L = PAL.leaf; for (const [m, k] of [[-1, 1], [1, 1], [-1, 0.6], [1, 0.6], [-1, 0.2], [1, 0.2]]) for (let i = 0; i < 13; i++) { const x = Math.round(12 + m * i * (0.3 + k * 0.6)), y = Math.round(20 - i * (1.5 - k * 0.7) + (i * i) * 0.07 * (0.4 + k)); R(g, x, y, 1, 1, L[1]); if (i > 2 && i % 2 === 0) { R(g, x, y - 2, 1, 2, L[3]); R(g, x, y + 1, 1, 2, L[2]); } }
      R(g, 7, 21, 10, 3, '#d8845c'); R(g, 7, 21, 10, 1, '#f4b48c'); for (let y = 24; y < 32; y++) { const q = 4 - ((y - 24) >> 2); R(g, 12 - q, y, q * 2, 1, '#c06a48'); R(g, 12 - q, y, 1, 1, '#e8a080'); }
    }, [12.5, 31.4, 6.5, 1.6]);

    // Things that somebody in the City or the Hamlet talks about.
    for (const [name, up] of [['cliphedge', 0], ['hedgeladder', 1]]) sprite(name, 16, up ? 34 : 24, (g) => { // cut flat, every week, by a man who minds
      const L = PAL.leaf, y0 = up ? 12 : 2; for (let y = 0; y < 20; y++) for (let x = 0; x < 16; x++) { const t = rnd2(x >> 1, y >> 1), k = y < 2 ? 3 : y < 5 ? (t > 0.4 ? 3 : 2) : y > 16 ? (t > 0.5 ? 1 : 0) : t > 0.8 ? 3 : t > 0.3 ? 2 : 1; R(g, x, y0 + y, 1, 1, L[k]); } R(g, 0, y0, 16, 1, L[4] || L[3]); for (const [x, y] of [[4, 7], [11, 11]]) R(g, x, y0 + y, 2, 2, '#ffd9e6');
      if (up) { for (let y = 0; y < 32; y++) { R(g, 3 + ((32 - y) >> 4), y, 2, 1, T[3]); R(g, 11 - ((32 - y) >> 4), y, 2, 1, T[2]); } for (let y = 3; y < 31; y += 5) { R(g, 5, y, 6, 2, T[3]); R(g, 5, y + 1, 6, 1, T[1]); } }
    });
    sprite('leanladder', 16, 40, (g) => { for (let y = 1; y < 38; y++) { const o = (38 - y) >> 3; R(g, 1 + o, y, 2, 1, T[3]); R(g, 8 + o, y, 2, 1, T[2]); R(g, 9 + o, y, 1, 1, T[1]); } for (let y = 4; y < 36; y += 5) { const o = (38 - y) >> 3; R(g, 3 + o, y, 5, 2, T[3]); R(g, 3 + o, y + 1, 5, 1, T[1]); } }, [7, 37.6, 6, 1.6]);
    vary.stallsquash = [vary.stall[0]];
    sprite('snowman', 20, 30, (g) => { const W = (x, y, k) => (x + y < 14 + k ? '#ffffff' : '#dfe7f6'); blob(g, 9.5, 22, 7.4, 6.4, (x, y, k) => (k > 0.8 && x > 10 ? '#b4c3e2' : W(x, y, 18))); blob(g, 9.5, 13, 5.4, 4.8, (x, y, k) => (k > 0.8 && x > 10 ? '#b4c3e2' : W(x, y, 8))); blob(g, 9.5, 6.4, 4, 3.8, (x, y, k) => (k > 0.8 && x > 10 ? '#b4c3e2' : W(x, y, 2)));
      R(g, 8, 5, 1, 1, '#2a1a30'); R(g, 11, 5, 1, 1, '#2a1a30'); R(g, 10, 7, 4, 1, '#f0923c'); R(g, 5, 9, 9, 2, '#d2574a'); R(g, 12, 10, 2, 5, '#d2574a'); for (const y of [13, 16]) R(g, 9, y, 1, 1, '#2a1a30'); R(g, 0, 11, 4, 1, T[1]); R(g, 0, 9, 1, 2, T[1]); R(g, 15, 12, 4, 1, T[1]); R(g, 18, 10, 1, 2, T[1]); R(g, 6, 1, 8, 2, '#4a4152'); R(g, 7, 0, 6, 1, '#4a4152'); }, [10, 27.6, 8, 1.8]);
    sprite('reservedtable', 22, 26, (g) => { // nobody has sat at it for years, and everybody goes round it
      R(g, 4, 18, 2, 6, T[1]); R(g, 16, 18, 2, 6, T[1]); R(g, 9, 19, 4, 5, T[1]); R(g, 9, 19, 1, 5, T[2]); blob(g, 10.5, 15, 9.6, 5, () => T[1]); blob(g, 10.5, 13.6, 9.6, 5, (x, y, k) => (k > 0.8 && x + y < 24 ? topL : (x + y) % 5 === 0 ? '#d8c4b4' : '#cfa888')); // dust
      R(g, 6, 6, 10, 8, '#fff8e2'); R(g, 6, 13, 10, 1, '#d8c4a0'); R(g, 15, 7, 1, 7, '#e6d6b6'); R(g, 7, 8, 7, 1, '#c8503f'); R(g, 7, 10, 7, 1, '#6a5a72'); R(g, 7, 12, 4, 1, '#6a5a72'); R(g, 15, 15, 5, 3, '#ffd97a'); R(g, 16, 16, 3, 1, '#a86a4c');
    }, [11.5, 24, 9, 1.8]);
    sprite('leanshelf', 16, 20, (g) => { for (let x = 0; x < 15; x++) { const y = 13 - Math.round(x * 0.28); R(g, x, y, 1, 2, T[3]); R(g, x, y + 2, 1, 1, T[1]); } for (const [x, y] of [[2, 15], [11, 13]]) R(g, x, y, 2, 4, T[1]); for (let k = 0; k < 5; k++) { R(g, 4 + (k >> 1), 6 + k, 8 - k, 1, k ? '#8fd4ee' : '#eafcff'); R(g, 4 + (k >> 1), 6 + k, 1, 1, '#ffffff'); } R(g, 6, 7, 4, 1, '#c8f0fa'); });
    tile('lowbeam', 16, 16, (g) => { R(g, 0, 0, 16, 6, '#6d4234'); R(g, 0, 0, 16, 1, '#a06a48'); R(g, 0, 5, 16, 1, '#452634'); g.globalAlpha = 0.28; R(g, 0, 6, 16, 3, '#2a1626'); g.globalAlpha = 1; for (const [x, y, w] of [[2, 3, 6], [9, 4, 5], [5, 2, 3]]) R(g, x, y, w, 1, '#573040'); });
    tile('lowlamp', 16, 24, (g) => { R(g, 0, 0, 16, 6, '#6d4234'); R(g, 0, 0, 16, 1, '#a06a48'); R(g, 0, 5, 16, 1, '#452634'); g.globalAlpha = 0.28; R(g, 0, 6, 16, 3, '#2a1626'); g.globalAlpha = 1; R(g, 7, 6, 1, 6, '#5a4668'); R(g, 4, 11, 8, 2, '#3f9470'); R(g, 5, 10, 6, 1, '#6fc09a'); R(g, 3, 13, 10, 1, '#2f7a5c'); R(g, 6, 14, 4, 3, '#ffe08a'); R(g, 6, 14, 2, 2, '#fffbe0'); });
    sprite('buckets', 30, 18, (g) => { for (const [x, y] of [[1, 3], [16, 5]]) { for (let j = 0; j < 10; j++) { const q = j >> 2; R(g, x + (q >> 1), y + j, 11 - (q >> 1) * 2, 1, j === 2 || j === 7 ? '#5a4a56' : '#a87a50'); R(g, x + (q >> 1), y + j, 2, 1, '#d8ac78'); R(g, x + 9 - (q >> 1), y + j, 2, 1, '#7a5238'); } blob(g, x + 5, y, 5.4, 2, (i, j, k) => (k > 0.72 ? '#d8ac78' : '#7fc4dc')); R(g, x + 3, y, 3, 1, '#eafcff'); } }, [15, 15.6, 14, 1.6]);
    tile('hoofprints', 16, 16, (g) => { g.globalAlpha = 0.62; for (const [x, y] of [[1, 9], [6, 12], [9, 5], [13, 8]]) { R(g, x, y, 1, 3, '#5a3a38'); R(g, x + 3, y, 1, 3, '#5a3a38'); R(g, x + 1, y - 1, 2, 1, '#5a3a38'); } g.globalAlpha = 1; });
    tile('gooseprints', 16, 16, (g) => { g.globalAlpha = 0.62; for (const [x, y] of [[1, 9], [8, 2]]) { R(g, x + 3, y, 1, 6, '#4a3a38'); for (const m of [-1, 1]) for (let k = 0; k < 4; k++) R(g, x + 3 + m * k, y + 4 - k, 1, 1, '#4a3a38'); R(g, x + 1, y + 2, 5, 1, '#4a3a38'); } g.globalAlpha = 1; });

    sprite('printpress', 34, 36, (g) => { // still warm
      wood(g, 2, 22, 28, 6); for (const x of [3, 26]) post(g, x, 26, 3, 8); R(g, 2, 21, 28, 1, topL);
      R(g, 5, 3, 3, 19, IRON[1]); R(g, 5, 3, 1, 19, IRON[3]); R(g, 24, 3, 3, 19, IRON[1]); R(g, 24, 3, 1, 19, IRON[3]); R(g, 3, 1, 26, 4, IRON[2]); R(g, 3, 1, 26, 1, IRON[3]); R(g, 3, 4, 26, 1, IRON[0]); // the frame
      R(g, 14, 5, 4, 7, BRASS[2]); for (const y of [6, 8, 10]) R(g, 14, y, 4, 1, BRASS[0]); R(g, 14, 5, 1, 7, BRASS[3]); R(g, 17, 8, 13, 2, T[2]); R(g, 17, 8, 13, 1, topL); R(g, 29, 7, 3, 4, T[1]); // the screw, and the bar you pull
      R(g, 8, 12, 16, 3, IRON[1]); R(g, 8, 12, 16, 1, IRON[3]); R(g, 7, 17, 18, 5, '#3a2a40'); R(g, 7, 17, 18, 1, '#6a5678'); R(g, 9, 16, 15, 3, '#fff8e8'); for (const y of [17]) for (let x = 10; x < 23; x += 2) R(g, x, y, 1, 1, '#6a5a72'); // the last sheet
      R(g, 10, 27, 11, 3, '#fff8e8'); R(g, 10, 29, 11, 1, '#d8c4a0'); R(g, 11, 28, 8, 1, '#a89ab0'); R(g, 23, 27, 1, 5, '#3a2a40');
    }, [17, 33.4, 14, 2]);
    sprite('shelfbare', 16, 28, (g) => { R(g, 0, 0, 16, 28, T[0]); R(g, 1, 0, 14, 27, '#5a3648'); R(g, 0, 0, 16, 3, T[2]); R(g, 0, 0, 16, 1, T[3]); R(g, 0, 3, 1, 25, T[2]); R(g, 15, 3, 1, 25, T[1]); for (const y of [10, 17, 24]) { R(g, 1, y, 14, 2, T[2]); R(g, 1, y, 14, 1, T[3]); } R(g, 5, 1, 6, 2, '#fff3d6'); R(g, 6, 1, 4, 1, '#c8503f'); R(g, 1, 26, 14, 2, T[1]); }); // a good shelf, with a label
    sprite('ropeheap', 30, 24, (g) => { // all the rope there is
      const Q = ['#7a5238', '#a87a50', '#d0a870', '#f0d8a4']; for (const [x, y, rx, ry] of [[14, 17, 13, 4.6], [14, 12.5, 10.5, 4], [15, 8, 7.5, 3.2]]) { blob(g, x, y + 2, rx, ry, () => Q[0]); blob(g, x, y, rx, ry, (i, j, k) => (k < 0.16 ? '#4a3040' : Math.floor(Math.sqrt(k) * rx / 1.7) & 1 ? Q[1] : (i * 2 + j) % 5 === 0 ? Q[3] : Q[2])); }
      for (let i = 0; i < 9; i++) R(g, 20 + i, 19 - (i >> 2) + (i > 5 ? i - 5 : 0), 2, 2, Q[i & 1 ? 1 : 2]);
    }, [15, 21, 13, 2]);
    sprite('councilslot', 16, 20, (g) => { R(g, 2, 5, 12, 11, BRASS[1]); R(g, 2, 5, 12, 1, BRASS[3]); R(g, 2, 5, 1, 11, BRASS[2]); R(g, 13, 5, 1, 11, BRASS[0]); R(g, 2, 15, 12, 1, BRASS[0]); R(g, 4, 7, 8, 2, '#1f1428'); R(g, 4, 9, 8, 1, BRASS[3]); for (let x = 4; x < 12; x += 2) R(g, x, 11, 1, 2, '#5a3a24'); R(g, 5, 14, 6, 1, '#1f1428'); });
    [['diner1', { size: 's', skin: '#f0c9a8', hair: '#8d8a9a', top: '#6a5a8c', legs: '#3f3650', beard: '#c9c4d0', cut: 'bald' }], ['diner2', { size: 's', skin: '#d99e78', hair: '#c9c4d0', top: '#a8455a', legs: '#4a3448', cut: 'bun' }]].forEach(([name, look], k) => // the two who can't stand each other
      sprite(name, 22, 34, (g) => { R(g, 4, 25, 13, 3, '#7d4f3c'); R(g, 4, 25, 13, 1, '#b5764c'); R(g, 5, 28, 2, 4, '#5a3630'); R(g, 14, 28, 2, 4, '#5a3630'); drawChar(g, 3, 7, look, k ? 2 : 1, 0); }, [11, 31.4, 7, 1.7]));
    heaped('cabbagehalf', cabbage, [[29, 13, 5, 4]]);
    sprite('bellpost', 30, 38, (g) => { R(g, 13, 3, 5, 32, T[2]); R(g, 13, 3, 1, 32, T[3]); R(g, 17, 3, 1, 32, T[1]); R(g, 12, 1, 7, 3, T[3]); R(g, 12, 1, 7, 1, topL); R(g, 12, 33, 7, 2, T[1]); R(g, 3, 6, 11, 2, T[2]); R(g, 3, 6, 11, 1, topL); for (let k = 0; k < 4; k++) R(g, 9 + k, 8 + k, 2, 1, T[1]); R(g, 5, 8, 1, 3, IRON[3]); R(g, 6, 10, 2, 1, IRON[3]); for (const y of [19, 26]) { R(g, 13, y, 4, 3, T[0]); R(g, 13, y, 3, 2, '#2f1c30'); R(g, 13, y + 3, 5, 1, topL); } }, [16, 35, 7, 1.8]); // she takes the bell in at night
    sprite('palering', 30, 22, (g) => { // small, and pale, and a long way from the others
      const P = ['#8d869a', '#bdb6c6', '#e2dde6', '#ffffff']; for (let i = 0; i < 9; i++) { const n = i / 9 * 6.283 - 1.2, x = Math.round(14 + Math.cos(n) * 11), y = Math.round(12 + Math.sin(n) * 6), q = 1.8 + (i % 3) * 0.4; R(g, x, y, 1, 4, P[2]); R(g, x + 1, y, 1, 4, P[1]); blob(g, x + 0.5, y, q + 0.6, q * 0.75, (u, v) => (v > y ? P[1] : u + v < x + y ? P[3] : P[2])); }
    }, [15, 18.4, 12, 1.8]);
    sprite('stumpbare', 28, 23, (g) => {
      const W = ['#7a4a4a', '#a87258', '#d8a87c', '#f2d0a4', '#ffecca']; for (let y = 9; y < 20; y++) { const w = 11 + (y > 17 ? y - 17 : 0); for (let x = -w; x < w; x++) R(g, 13 + x, y, 1, 1, pick4(W, 2 - (x + w) / w * 1 + (rnd2(x >> 1, y >> 3) - 0.5) * 1.1)); }
      blob(g, 12.5, 9, 11.5, 5, (x, y, k) => (k > 0.86 ? W[1] : Math.floor(Math.sqrt(k) * 5.2) & 1 ? W[3] : W[4])); for (const [y, xs] of [[7, [5, 6, 8, 10, 11, 13, 15, 16, 18]], [9, [4, 6, 7, 9, 11, 12, 14, 17, 19]], [11, [7, 9, 10, 12, 14, 15]]]) for (const x of xs) R(g, x, y, 1, 1, '#8a7ac0'); // chalk
    }, [15, 20.6, 12.5, 2]);
    sprite('rickdent', 68, 36, (g) => { rick(g, 5); g.save(); g.globalCompositeOperation = 'destination-out'; blob(g, 34, 4, 17, 6.5, () => '#000'); g.restore(); for (let x = 18; x < 51; x++) { const y = Math.round(4 + 6.5 * Math.sqrt(Math.max(0, 1 - ((x - 34) / 17) ** 2))); R(g, x, y, 1, 2, PAL.thatch[0]); } for (const [x, y] of [[25, 11], [40, 10]]) { R(g, x, y, 5, 1, '#ffffff'); R(g, x + 1, y + 1, 3, 1, '#d8d0e6'); } }, [36, 33.5, 31, 2.4]);
    tile('bigfeather', 16, 16, (g) => { for (let k = 0; k < 12; k++) { const x = 2 + k, y = 11 - (k >> 1); R(g, x, y - (k > 2 && k < 11 ? 2 : 0), 1, k > 2 && k < 11 ? 4 : 1, '#f4f0fa'); R(g, x, y + 1, 1, 1, '#c4bcd8'); R(g, x, y, 1, 1, '#a89ec0'); } });

    tile('washing1', 16, 20, (g) => { for (let x = 0; x < 16; x++) R(g, x, 2 + (x >> 2), 1, 1, '#f4e8dc'); R(g, 2, 3, 6, 9, '#fffaf0'); R(g, 7, 4, 1, 8, '#d8c8d4'); R(g, 0, 4, 2, 3, '#fffaf0'); R(g, 2, 11, 6, 1, '#d8c8d4'); R(g, 10, 5, 5, 7, '#7fa6cc'); R(g, 10, 5, 1, 7, '#a8cdec'); R(g, 12, 9, 1, 3, '#4f6f9c'); for (const x of [3, 6, 11, 14]) R(g, x, 2 + (x >> 2), 1, 2, '#b5764c'); }); // somebody's shirts
    tile('washing2', 16, 20, (g) => { for (let x = 0; x < 16; x++) R(g, x, 6 - (x >> 2), 1, 1, '#f4e8dc'); R(g, 1, 6, 8, 11, '#f6d8e2'); R(g, 1, 6, 1, 11, '#ffeef4'); R(g, 8, 6, 1, 11, '#d0a0b8'); R(g, 1, 16, 8, 1, '#d0a0b8'); for (const [x, y] of [[3, 8], [6, 11], [3, 14]]) R(g, x, y, 1, 1, '#c8648c'); R(g, 11, 4, 3, 6, '#c8643e'); R(g, 11, 4, 1, 6, '#f0a070'); R(g, 13, 9, 2, 1, '#c8643e'); for (const x of [2, 7, 12]) R(g, x, 6 - (x >> 2), 1, 2, '#b5764c'); });
    sprite('mapposter', 14, 18, (g) => { R(g, 1, 1, 11, 11, '#fff3d6'); R(g, 1, 11, 11, 1, '#d8c4a0'); R(g, 11, 2, 1, 10, '#e6d6b6'); R(g, 3, 3, 2, 7, '#c8707c'); R(g, 5, 6, 5, 1, '#c8707c'); R(g, 7, 3, 1, 7, '#c8707c'); R(g, 9, 8, 2, 2, '#7fa6cc'); R(g, 6, 1, 1, 1, '#d2574a'); R(g, 8, 4, 2, 1, '#6a5a72'); }); // HELLO
    sprite('pianosheet', 32, 34, (g) => { for (let y = 25; y < 33; y++) for (let x = 0; x < 32; x++) { const e = y > 30 ? 2 : 0; if (x < e || x > 31 - e) continue; R(g, x, y, 1, 1, y === 32 ? '#d2c2ae' : (x * 3 + y * 5) % 19 < 2 ? '#e2d4c0' : '#fffaf0'); } for (const x of [3, 6, 25, 28]) R(g, x, 29, 1, 4, '#7fa6cc'); g.drawImage(vary.piano[0][0], 0, 0); });
    sprite('gatepost', 18, 38, (g) => { const S = ['#6d6484', '#948ba8', '#bdb4c8', '#e2dae4', '#fbf4f2']; R(g, 3, 9, 11, 26, S[2]); R(g, 3, 9, 3, 26, S[3]); R(g, 11, 9, 3, 26, S[1]); for (const y of [15, 22, 29]) R(g, 3, y, 11, 1, S[1]); R(g, 1, 7, 15, 3, S[3]); R(g, 1, 7, 15, 1, S[4]); R(g, 1, 9, 15, 1, S[0]); R(g, 1, 34, 15, 3, S[1]); R(g, 1, 34, 15, 1, S[3]); blob(g, 8, 3.6, 3.6, 3.6, (x, y) => (x + y < 11 ? S[4] : x < 10 ? S[2] : S[1])); }, [9, 35.6, 8, 1.8]);
    sprite('dontable', 22, 26, (g) => { // laid for one
      R(g, 9, 16, 4, 8, T[1]); R(g, 9, 16, 1, 8, T[2]); R(g, 6, 23, 10, 1, T[0]); blob(g, 10.5, 14, 9.6, 5, () => '#d8c4cc'); blob(g, 10.5, 12, 9.6, 4.8, (x, y, k) => (k > 0.82 ? '#e6d4d8' : '#fffaf4')); for (let x = 2; x < 20; x += 3) R(g, x, 16, 1, 3, '#fffaf4');
      blob(g, 10, 12, 4, 2.2, (x, y, k) => (k > 0.6 ? '#c9b0c0' : '#f6ecf0')); R(g, 8, 11, 4, 1, '#c8643e'); R(g, 5, 11, 1, 3, '#a89ab0'); R(g, 15, 11, 1, 3, '#a89ab0'); R(g, 16, 6, 3, 3, '#8a2f4a'); R(g, 17, 9, 1, 2, '#d8c8d4'); R(g, 16, 11, 3, 1, '#d8c8d4'); R(g, 16, 5, 3, 1, '#f0d8e0');
    }, [11, 24, 8.5, 1.7]);
    sprite('donchair', 20, 34, (g) => { const C = ['#5a1f3a', '#8a3550', '#b8506a', '#e08a98']; R(g, 2, 3, 15, 24, T[0]); R(g, 3, 1, 13, 4, BRASS[2]); R(g, 3, 1, 13, 1, BRASS[3]); R(g, 4, 5, 11, 18, C[1]); R(g, 4, 5, 3, 18, C[2]); R(g, 4, 5, 11, 1, C[3]); for (const [x, y] of [[7, 9], [11, 9], [9, 13], [7, 17], [11, 17]]) R(g, x, y, 1, 1, C[0]); R(g, 2, 26, 2, 6, T[1]); R(g, 15, 26, 2, 6, T[1]); }, [10, 32, 8, 1.6]);
    sprite('swordstand', 16, 32, (g) => { // the swordstick has to stay in there till Feast Week is over
      R(g, 9, 4, 2, 11, '#2a2430'); R(g, 9, 4, 1, 11, '#5b4f66'); R(g, 9, 6, 2, 1, '#eef4fb'); R(g, 8, 5, 4, 1, BRASS[2]); blob(g, 10, 2.4, 2.8, 2.4, (x, y, k) => (k > 0.7 ? BRASS[0] : x + y < 12 ? BRASS[3] : BRASS[2])); // a black stick with a brass knob, and a bit of the blade showing
      R(g, 3, 4, 2, 2, T[2]); R(g, 2, 5, 1, 3, T[2]); R(g, 4, 6, 2, 9, '#3f6a9c'); R(g, 4, 6, 1, 9, '#7fa6cc'); R(g, 6, 7, 2, 8, '#a8455a');
      R(g, 2, 14, 11, 15, BRASS[2]); R(g, 2, 14, 2, 15, BRASS[3]); R(g, 11, 14, 2, 15, BRASS[1]); for (const y of [14, 21, 28]) { R(g, 1, y, 13, 1, BRASS[y === 14 ? 3 : 0]); }
    }, [8, 29.4, 6.5, 1.6]);
    sprite('sidetable', 18, 22, (g) => { for (const x of [3, 13]) { R(g, x, 12, 2, 8, T[1]); R(g, x, 12, 1, 8, T[2]); } R(g, 1, 8, 16, 4, topT); R(g, 1, 8, 16, 1, topL); R(g, 1, 11, 16, 2, T[1]); R(g, 4, 7, 6, 2, '#d2574a'); R(g, 4, 7, 6, 1, '#ff9a90'); R(g, 9, 7, 2, 2, '#fffaf0'); R(g, 13, 5, 2, 4, '#c98a5a'); }, [9, 19.8, 7.5, 1.6]); // a candy bar, and the cork, if anybody ever finds it
    sprite('meatrail', 48, 16, (g) => { R(g, 0, 2, 48, 1, IRON[2]); R(g, 0, 3, 48, 1, IRON[0]); const M = ['#8a3a38', '#c85a4a', '#e88a70', '#ffd0b8'];
      for (const x of [6, 34]) { R(g, x + 3, 3, 1, 2, IRON[3]); blob(g, x + 3.5, 9, 4, 4.6, (i, j, k) => (k > 0.76 ? M[0] : i + j < x + 11 ? M[3] : i + j < x + 14 ? M[2] : M[1])); R(g, x + 3, 13, 2, 2, '#fff3e0'); } // hams
      for (const [x, n] of [[17, 3], [24, 2]]) for (let k = 0; k < n; k++) { const y = 4 + k * 4; R(g, x + (k & 1), y, 3, 4, M[1]); R(g, x + (k & 1), y, 1, 3, M[2]); R(g, x + 1, y + 3, 1, 1, M[0]); } for (let k = 0; k < 4; k++) R(g, 18 + k * 2, 4 + (k === 1 || k === 2 ? 1 : 0), 2, 2, M[k & 1 ? 2 : 1]); });
    tile('meatparcels', 16, 16, (g) => { for (const [x, y] of [[0, 0], [8, 1]]) { R(g, x, y, 7, 5, '#b08458'); R(g, x, y, 7, 1, '#e0b888'); R(g, x + 6, y + 1, 1, 4, '#80583c'); R(g, x + 3, y, 1, 5, '#e85a6a'); R(g, x, y + 2, 7, 1, '#e85a6a'); R(g, x + 2, y - (y ? 1 : 0), 1, 1, '#ffb0b8'); R(g, x + 4, y - (y ? 1 : 0), 1, 1, '#ffb0b8'); } }); // brown paper, and a bow
    tile('warmcrack', 16, 16, (g) => { g.globalAlpha = 0.28; R(g, 10, 0, 6, 16, '#ffb45a'); g.globalAlpha = 0.5; R(g, 13, 0, 3, 16, '#ffc46a'); g.globalAlpha = 1; R(g, 15, 0, 1, 16, '#ffe6a0'); });

    tile('bookdown', 16, 16, (g) => { R(g, 3, 8, 10, 6, '#5a3f8a'); R(g, 3, 8, 10, 1, '#8f6fc8'); R(g, 3, 13, 10, 1, '#fff6e0'); R(g, 3, 14, 10, 1, '#3a2860'); R(g, 5, 10, 6, 1, '#ffd97a'); R(g, 7, 11, 2, 1, '#ffd97a'); R(g, 9, 6, 1, 3, '#d9566a'); });
    sprite('mugcrate', 18, 28, (g) => { g.drawImage(art.crate, 0, 9); R(g, 6, 5, 6, 8, '#5b3844'); R(g, 7, 5, 4, 7, '#fff6e0'); R(g, 7, 5, 4, 1, '#d8c4a0'); R(g, 10, 6, 1, 6, '#d8c4a0'); R(g, 12, 7, 2, 4, '#5b3844'); R(g, 12, 8, 1, 2, '#fff6e0'); R(g, 7, 8, 3, 1, '#8a3a4e'); }); // B. GROUNDSHAKER
    sprite('complaints', 18, 22, (g) => { for (let j = 0; j < 12; j++) { const q = j >> 2; R(g, 3 + (q >> 1), 8 + j, 11 - (q >> 1) * 2, 1, j === 2 || j === 9 ? IRON[0] : IRON[2]); R(g, 3 + (q >> 1), 8 + j, 2, 1, IRON[3]); R(g, 12 - (q >> 1), 8 + j, 2, 1, IRON[1]); } R(g, 3, 7, 11, 2, '#2a1a30'); for (const [x, y, c] of [[4, 2, '#fffaf0'], [8, 0, '#fff3d6'], [11, 3, '#fffaf0'], [6, 5, '#f3dcc8']]) { R(g, x, y, 4, 7, c); R(g, x + 1, y + 2, 2, 1, '#8a6a80'); R(g, x + 3, y, 1, 7, '#d8c4b4'); } R(g, 5, 12, 7, 3, '#fffaf0'); R(g, 6, 13, 5, 1, '#c03048'); }, [9, 20, 7, 1.6]);
    sprite('pointslever', 20, 32, (g) => { R(g, 3, 24, 13, 5, IRON[1]); R(g, 3, 24, 13, 1, IRON[3]); R(g, 3, 28, 13, 1, IRON[0]); for (let k = 0; k < 20; k++) { R(g, 9 + Math.round(k * 0.3), 24 - k, 2, 1, IRON[k & 7 ? 2 : 3]); } R(g, 13, 1, 5, 5, '#c03048'); R(g, 13, 1, 5, 1, '#f07a6a'); R(g, 6, 22, 7, 3, IRON[2]); }, [10, 28.6, 8, 1.6]);
    // -------------------------------------------------- the railway
    { // Three by five, for the one board in the City that has to be read. Each row of a letter is three bits.
      const ABC = { A: [2, 5, 7, 5, 5], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], R: [6, 5, 6, 5, 5], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], W: [5, 5, 7, 7, 5], '.': [0, 0, 0, 0, 2] };
      for (const [name, last] of [['departures', 'SEASIDE   OH.'], ['departuresall', 'SEASIDE ON TIME']]) moving(name, 8, 62, 52, (g, f) => {
        const LINES = ['WEST  ON TIME', 'NORTH ON TIME', 'EAST  ON TIME', last], all = last.length > 13; // the long one has to be squeezed in
        for (const x of [8, 51]) { R(g, x, 40, 3, 11, IRON[1]); R(g, x, 40, 1, 11, IRON[2]); R(g, x - 1, 49, 5, 2, IRON[0]); }
        R(g, 1, 4, 60, 38, IRON[0]); R(g, 2, 5, 58, 36, IRON[1]); R(g, 1, 4, 60, 1, IRON[3]); R(g, 1, 5, 1, 36, IRON[2]); R(g, 3, 9, 56, 31, '#241a30');
        R(g, 22, 0, 18, 9, IRON[1]); R(g, 22, 0, 18, 1, IRON[3]); blob(g, 30.5, 4.5, 3.8, 3.8, (x, y, k) => (k > 0.72 ? '#e2b04a' : '#fff8e4')); R(g, 30, 2, 1, 3, '#3a2440'); R(g, 31, 4, 2, 1, '#3a2440'); // a clock, which is right
        LINES.forEach((line, n) => [...line].forEach((ch, i) => {
          const x = 5 + i * 4 - (all && n === 3 ? (i > 9 ? 4 : i > 6 ? 2 : 0) : 0), y = 10 + n * 7 + (n === 3 ? 1 : 0), late = n === 3 && !all, turning = f === 3 + (i & 1) && n === (all ? 0 : 3) && i > (all ? 5 : 8) || f === 6 && n === 1 && i > 5; if (!(all && n === 3 && ch === ' ')) R(g, x - 1, y, 3, 6, '#3a2e48'); if (turning) { R(g, x - 1, y + 2, 3, 2, '#7a6c88'); return; }
          (ABC[ch] || []).forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) R(g, x - 1 + b, y + j, 1, 1, late ? '#ff9a72' : i < (n === 3 ? 7 : 6) ? '#fff2cc' : '#a8e4b4'); });
        }));
        R(g, 3, 38, 56, 1, '#4a3c58');
      }, [32, 49.6, 27, 2]);
    }
    sprite('pigeonholes', 54, 46, (g, r) => { // everything the City could not deliver, floor to ceiling
      R(g, 1, 0, 52, 44, T[1]); R(g, 0, 0, 54, 3, T[2]); R(g, 0, 0, 54, 1, T[3]); R(g, 1, 3, 1, 41, T[2]); R(g, 0, 42, 54, 3, T[2]); R(g, 0, 42, 54, 1, T[3]); R(g, 0, 44, 54, 1, T[0]);
      const post2 = ['#f6ead0', '#e2cfae', '#f3b6c8', '#b8d6ee'], env = (x, y, w, hh, c) => { R(g, x, y, w, hh, c); R(g, x, y + hh - 1, w, 1, mix(c, '#7a5a80', 0.4)); R(g, x + w - 1, y, 1, hh, mix(c, '#7a5a80', 0.25)); };
      for (let y = 4; y < 40; y += 9) for (let x = 3; x < 48; x += 8) {
        R(g, x, y, 7, 8, '#3f2740'); R(g, x, y, 7, 1, '#2c1a30'); const k = r(), n = 2 + ((r() * 3) | 0);
        if (k < 0.5) for (let i = 0; i < n; i++) R(g, x + (i & 1), y + 7 - i * 2, 6, 1, post2[i & 1]); // lying flat, tied up
        else if (k < 0.85) for (let i = 0; i < 3; i++) { R(g, x + i * 2, y + 2 + (i === 1 ? 1 : 0), 2, 6, post2[i === 2 ? 1 : r() > 0.8 ? 2 : 0]); R(g, x + i * 2 + 1, y + 2 + (i === 1 ? 1 : 0), 1, 6, '#b9a08e'); } // on end
        else { env(x + 1, y + 3, 6, 6, post2[r() > 0.6 ? 3 : 0]); R(g, x + 3, y + 5, 2, 2, '#d9566a'); } // on its way out
        if (k < 0.5 && n > 3) R(g, x + 3, y + 1, 1, 7, '#c0566e');
      }
      for (const [x, y, c] of [[3, 41, 0], [12, 42, 1], [30, 41, 3], [42, 42, 0]]) env(x, y, 6, 3, post2[c]);
    }, [28, 44.4, 25, 1.4]);
    sprite('bench', 24, 22, (g) => { // slats, polished by people waiting
      for (const x of [2, 19]) { R(g, x, 3, 3, 16, IRON[1]); R(g, x, 3, 1, 16, IRON[2]); R(g, x + 2, 12, 1, 8, IRON[0]); R(g, x - 1, 19, 4, 1, IRON[0]); } for (const y of [3, 6, 9]) { R(g, 2, y, 20, 2, y === 3 ? T[3] : T[2]); R(g, 2, y, 20, 1, topL); R(g, 2, y + 2, 20, 1, T[0]); }
      R(g, 1, 12, 22, 4, topT); R(g, 1, 12, 22, 1, topL); R(g, 1, 14, 22, 1, '#c08a58'); R(g, 1, 16, 22, 1, T[1]); for (const x of [1, 20]) { R(g, x, 9, 3, 1, IRON[3]); R(g, x + 1, 10, 1, 2, IRON[1]); }
    }, [13, 20, 11, 1.6]);
    sprite('luggage', 24, 28, (g) => { // three cases, a hatbox, and somebody's net
      const box = (x, y, w, h, c) => { R(g, x, y, w, h, c[1]); R(g, x, y, w, 1, c[3]); R(g, x, y + 1, 1, h - 1, c[2]); R(g, x + w - 1, y + 1, 1, h - 1, c[0]); R(g, x, y + h - 1, w, 1, c[0]); for (const i of [3, w - 5]) { R(g, x + i, y, 2, h, c[0]); R(g, x + i, y + 2, 2, 1, '#ffe08a'); } };
      box(2, 17, 19, 9, ['#5c3436', '#965848', '#b87858', '#e0a878']); R(g, 9, 16, 5, 1, '#5c3436'); box(4, 10, 15, 7, ['#2c5560', '#3f8a90', '#66b0ac', '#aee0d0']); R(g, 9, 13, 3, 2, '#fff2cc'); R(g, 13, 19, 4, 3, '#f3b6c8'); R(g, 14, 20, 2, 1, '#d9566a');
      blob(g, 11, 8, 6, 2.6, () => '#b85c86'); R(g, 5, 4, 13, 4, '#e88ab0'); for (let x = 6; x < 18; x += 3) R(g, x, 4, 1, 5, '#fff0f4'); blob(g, 11, 4, 6.4, 2.6, (x, y, k) => (k > 0.72 ? '#c9709a' : '#ffc4d8')); R(g, 9, 2, 5, 2, '#8a5ac0'); R(g, 11, 1, 1, 3, '#c0a0f0');
      R(g, 21, 2, 1, 23, T[2]); blob(g, 20.5, 3, 2.6, 3, (x, y, k) => (k > 0.5 ? T[1] : (x + y) & 1 ? '#fff6ea' : null));
    }, [13, 25.6, 10.5, 1.8]);
    moving('coach', 2, 66, 58, (g, f) => { // the only car in the country with a roof
      const y0 = f, S = ['#565070', '#7a7390', '#9d96ac', '#c2bcc8', '#e0dade'], BL = ['#2f6a94', '#4a93bc', '#7cc0da', '#c0e8f0'], cx = 32;
      const edge = (u, q) => Math.sqrt(Math.max(0, 1 - u * u)) * q;
      for (let x = 3; x < 62; x++) { const d = Math.round(edge((x - cx) / 30.5, 8)), t = 33 + y0 - d, b = 33 + y0 + d; R(g, x, t, 1, b - t, '#4a4260'); } // the floor, seen past the seats
      for (const [y, n, c] of [[21, 6, 0], [28, 6, 1]]) for (let i = 0; i < n; i++) { const x = 9 + i * 8, C = ['#7a2f58', '#b04c80', '#e08ab0']; R(g, x, y + y0, 6, 8, C[1]); R(g, x, y + y0, 6, 1, C[2]); R(g, x + 5, y + y0 + 1, 1, 7, C[0]); R(g, x + 1, y + y0 + 5, 5, 3, C[c ? 2 : 1]); R(g, x + 2, y + y0 + 2, 2, 1, '#ffe08a'); } // two rows, all facing the sea
      for (let x = 2; x < 63; x++) { const u = (x - cx) / 30.6, d = edge(u, 9), a = Math.round(31 + y0 + d), b = Math.round(39 + y0 + d); for (let y = a; y < b; y++) R(g, x, y, 1, 1, y === a ? S[4] : y >= b - 2 ? S[0] : pick4(S, 2.7 - u * 1.1 - (y - a) * 0.12 + (rnd2(x >> 1, y) - 0.5) * 0.7)); if (a + 2 < b) R(g, x, a + 1, 1, 2, x % 6 < 3 ? BL[2] : BL[3]); }
      for (let i = 0; i < 11; i++) { const x = 11 + i * 4, y = Math.round(35 + y0 + edge((x - cx) / 30.6, 9)); R(g, x, y, 2, 3, RUNE[0]); R(g, x + (i & 1), y + (i % 3), 1, 1, RUNE[2]); R(g, x + ((i + 1) & 1), y + ((i + 1) % 3), 1, 1, RUNE[1]); }
      for (const x of [4, 14, 25, 37, 48, 58]) { const a = 10 + y0, b = Math.round(31 + y0 + edge((x + 0.5 - cx) / 30.6, 9)); R(g, x, a, 2, b - a, '#fff4e0'); R(g, x + 1, a, 1, b - a, '#c9a8a0'); }
      for (let y = 1; y < 14; y++) { const u = (y - 1) / 12, w = Math.round(24 + 8 * Math.sqrt(1 - (1 - u) ** 2)); for (let x = cx - w; x < cx + w; x++) { const st = Math.floor((x - cx + 64) / 6) & 1; R(g, x, y + y0, 1, 1, y === 1 ? '#ffffff' : st ? (y > 9 ? BL[1] : BL[2]) : y > 9 ? '#e0d4d8' : '#fff8ec'); } }
      R(g, 0, 13 + y0, 64, 1, '#e2b04a'); for (let x = 0; x < 64; x++) { const st = Math.floor((x - cx + 64) / 6) & 1, k = (x - cx + 64) % 6; R(g, x, 14 + y0, 1, k === 0 || k === 5 ? 2 : 3, st ? BL[1] : '#fff8ec'); } // a scalloped edge
      R(g, 31, 0, 2, 2 + y0, '#e2b04a'); R(g, 18, 18 + y0, 3, 3, '#ffe08a'); R(g, 44, 18 + y0, 3, 3, '#ffe08a'); R(g, 18, 18 + y0, 1, 1, '#fffbe0'); R(g, 44, 18 + y0, 1, 1, '#fffbe0');
    });
    for (const c of vary.coach) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 33, 52, 22, 2.4, (x) => (x % 5 < 2 ? 'rgba(190,232,255,.75)' : 'rgba(95,180,255,.5)')); blob(g, 33, 52, 30, 4.8, () => SHADOW); g.globalCompositeOperation = 'source-over'; }
    sprite('turnipheap', 38, 28, (g) => { for (const [x, y, q] of [[19, 9, 4], [13, 13, 4.2], [25, 13, 4.2], [7, 19, 4.2], [19, 16, 4.4], [31, 19, 4], [13, 21, 4.2], [25, 21, 4.4]]) turnip(g, x, y, q, x); }, [20, 25, 16, 2.2]);
    sprite('cabbageheap', 38, 28, (g) => { for (const [x, y, q] of [[18, 7, 5], [12, 12, 5], [24, 12, 5], [7, 18, 5.2], [18, 15, 5.4], [29, 18, 5], [12, 21, 5.4], [24, 21, 5.4]]) cabbage(g, x, y, q, x); }, [20, 25, 16, 2.2]);
    sprite('meetingbell', 30, 38, (g) => { // seven say dawn, and seven say breakfast
      R(g, 13, 3, 5, 32, T[2]); R(g, 13, 3, 1, 32, T[3]); R(g, 17, 3, 1, 32, T[1]); R(g, 12, 1, 7, 3, T[3]); R(g, 12, 1, 7, 1, topL); R(g, 12, 33, 7, 2, T[1]);
      R(g, 3, 6, 11, 2, T[2]); R(g, 3, 6, 11, 1, topL); for (let k = 0; k < 4; k++) R(g, 9 + k, 8 + k, 2, 1, T[1]); // an arm, and its brace
      for (const y of [19, 26]) { R(g, 13, y, 4, 3, T[0]); R(g, 13, y, 3, 2, '#2f1c30'); R(g, 13, y + 3, 5, 1, topL); } // cut, and cut again
      const B = ['#8a5a24', '#c98a34', '#f0c050', '#fff0b0']; R(g, 5, 8, 2, 4, T[1]); R(g, 5, 8, 1, 4, T[3]); // the handle it was meant to be held by
      [2, 3, 3, 3, 4, 4, 5].forEach((w, k) => { for (let x = -w; x <= w; x++) R(g, 5 + x + (x > 0 ? 0 : 0), 12 + k, 1, 1, B[k === 5 ? 1 : x < 1 - w + (k > 2 ? 1 : 0) ? 3 : x < 1 ? 2 : x < w ? 1 : 0]); }); R(g, 1, 19, 10, 1, B[0]); R(g, 5, 19, 2, 2, '#5a3a2c');
    }, [16, 35, 7, 1.8]);
    sprite('scales', 34, 34, (g) => { // a plate in the ground, and a dial that has seen everything
      blob(g, 14, 27, 13, 5, () => '#4b3c58'); blob(g, 14, 26, 12.4, 4.6, (x, y, k) => (k > 0.78 ? '#e2b04a' : (x + y * 2) % 6 < 1 ? '#7a7390' : x + y < 36 ? '#b5aec8' : '#9d96ac'));
      R(g, 26, 14, 3, 16, IRON[1]); R(g, 26, 14, 1, 16, IRON[2]); R(g, 24, 29, 7, 2, IRON[0]); blob(g, 26.5, 8.5, 7, 7, (x, y, k) => (k > 0.88 ? IRON[0] : k > 0.66 ? '#e2b04a' : '#fff8e4'));
      for (const [x, y] of [[23, 9], [24, 5], [27, 4], [30, 6], [30, 9]]) R(g, x, y, 1, 1, '#8a5a6e'); R(g, 26, 8, 1, 1, '#3a2440'); R(g, 25, 9, 1, 1, '#d9402f'); R(g, 24, 10, 1, 1, '#d9402f'); // none of a ton
    }, [18, 30, 14, 2.2]);
    sprite('onionrack', 34, 36, (g) => { // somebody's washing
      for (const x of [2, 28]) { R(g, x, 3, 3, 30, T[2]); R(g, x, 3, 1, 30, T[3]); R(g, x + 2, 3, 1, 30, T[1]); } R(g, 0, 4, 33, 3, T[2]); R(g, 0, 4, 33, 1, topL); R(g, 0, 6, 33, 1, T[0]);
      for (const [x, n] of [[7, 4], [15, 5], [23, 4]]) { R(g, x + 1, 7, 1, 3 + n * 4, '#e8d8a0'); for (let k = 0; k < n; k++) { onion(g, x + (k & 1 ? 2.8 : 0.2), 11 + k * 4.4, 3.4); } R(g, x, 7, 3, 1, '#8fae62'); }
    }, [17, 33, 15, 2]);
    sprite('postbox', 20, 32, (g) => { // painted once a year, on top of last year
      const P = ['#7c2440', '#b8344c', '#dc5a5c', '#f8a090']; for (let y = 7; y < 28; y++) for (let x = 4; x < 16; x++) R(g, x, y, 1, 1, P[x < 5 ? 2 : x < 7 ? 3 : x < 11 ? 2 : x < 14 ? 1 : 0]);
      blob(g, 9.5, 6, 7.4, 4, (x, y, k) => (y > 7 ? P[0] : x + y < 12 ? P[3] : k > 0.7 && x > 9 ? P[1] : P[2])); R(g, 2, 7, 16, 1, P[0]); R(g, 3, 27, 14, 3, '#3a2f48'); R(g, 3, 27, 14, 1, '#5a4c6c');
      R(g, 6, 11, 8, 1, '#2a1830'); R(g, 6, 12, 8, 1, P[3]); R(g, 6, 15, 8, 6, '#fff6e4'); for (const y of [16, 18]) R(g, 7, y, 6, 1, '#a08a98'); R(g, 6, 20, 8, 1, '#d8c4c0'); for (const [x, y] of [[5, 23], [12, 24], [14, 10]]) R(g, x, y, 1, 3, P[3]); // drips
    }, [10.5, 29, 8, 1.8]);

    // -------------------------------------------------- the candy forest
    // The trees are the candy. Two sorts make the wood, and the five in the clearing are told apart by their shape as much as their colour.
    {
      const PINK = ['#8e4482', '#bd5a94', '#e880b0', '#f9a2c4', '#ffc8dc', '#fff0f6'], AMBER = ['#7e3c30', '#aa5a2e', '#d08234', '#eba848', '#f9cc78', '#fff0c0'], TOFFEE = ['#5a2e38', '#84463a', '#ac6a42', '#d29a5c'], WHITE = '#fffaf2';
      /** A twist of sugar from one point to another: `C` is dark, body and stripe. */
      const cane = (g, x0, y0, x1, y1, w, C) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); for (let j = 0; j < w; j++) R(g, x + j, y, 1, 1, j === w - 1 ? C[0] : (k + j) % 5 < 2 ? C[2] : C[1]); } };
      const sweets = (g, r, cx, cy, rx, ry, n, cols) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.82, x = Math.round(cx + Math.cos(a) * rx * d), y = Math.round(cy + Math.sin(a) * ry * d), c = cols[i % cols.length]; R(g, x, y, 3, 2, c); R(g, x + 1, y - 1, 1, 1, c); R(g, x, y, 1, 1, '#ffffff'); R(g, x, y + 2, 3, 1, mix(c, '#5a2050', 0.5)); } };
      const drips = (g, cols, xs) => xs.forEach(([x, y, n]) => { R(g, x, y, 2, n, cols[3]); R(g, x + 1, y, 1, n, cols[2]); R(g, x, y + n, 2, 1, cols[1]); R(g, x, y + n - 2, 1, 1, cols[5]); });
      vary.candytree = [[[8, 18, 5.5], [18, 18, 5.5], [13, 19, 5.5], [6.5, 12, 5], [19.5, 12, 5], [13, 12, 7.5], [10, 6.5, 5], [16, 6.5, 5]], [[8, 17, 5], [18, 18, 5.5], [13, 18, 5.5], [7, 11, 5.5], [19, 11.5, 5], [13, 10, 7], [13, 6, 5]], [[9, 18, 5.5], [18, 17, 5], [6, 13, 4.5], [19.5, 13, 5], [13, 12, 7.5], [11, 6, 4.5], [17, 7, 4.5]]].map((clumps, i) => {
        const c = sprite('', 27, 37, (g, r) => { for (let k = 0; k < i * 7; k++) r(); cane(g, 11, 20, 11, 34, 5, ['#c0588c', WHITE, '#f27aa8']); R(g, 11, 20, 5, 3, '#8e4482'); R(g, 10, 34, 7, 1, '#8e4482'); foliage(g, r, clumps, PINK); sweets(g, r, 13, 12, 9, 9, 4, [WHITE, '#ffd45c', '#b48cf4']); }, [14.5, 34.4, 9, 2.4]);
        return [c, leaning(c, 16)];
      });
      art.candytree = vary.candytree[0][0];
      const old = [[8, 24, 7], [26, 24, 7], [17, 26, 7], [6.5, 16, 6.5], [27.5, 16, 6.5], [17, 17, 10], [11, 9, 7], [23, 9, 7], [17, 7, 6.5]];
      vary.candytree2 = [old, old.map(([x, y, q], i) => [34 - x, y + (i & 1), q - (i % 3 === 0 ? 0.7 : 0)])].map((clumps, i) => {
        const c = sprite('', 35, 49, (g, r) => { for (let k = 0; k < i * 5; k++) r(); for (let y = 26; y < 46; y++) { const w = y > 42 ? 5 + (y - 42) : 4; for (let x = -w; x < w; x++) R(g, 17 + x, y, 1, 1, pick4(TOFFEE, 2.4 - (x + w) / w * 1.1 + (rnd2(x, y >> 2) - 0.5) * 0.9 - (y < 32 ? 0.8 : 0))); } foliage(g, r, clumps, AMBER); drips(g, AMBER, [[6, 29, 5], [11, 31, 4], [22, 32, 6], [28, 29, 4]]); }, [19, 46, 13, 2.8]);
        return [c, leaning(c, 20)];
      });
      art.candytree2 = vary.candytree2[0][0];
      vary.candybush = [[PINK, ['#ffd45c', WHITE]], [AMBER, ['#f56a9c', WHITE]], [['#5b4a9a', '#7a64ba', '#a088da', '#c0acf0', '#ddd0fc', '#f8f4ff'], ['#ff9cc2', '#ffe08a']]].map(([pal, dots], i) => [sprite('', 20, 18, (g, r) => { foliage(g, r, [[5, 12, 4], [14, 12, 4], [10, 10 - (i & 1), 5.6]], pal); sweets(g, r, 9.5, 10, 7, 4.5, 4, dots); }, [11, 15.6, 8.5, 2])]);
      art.candybush = vary.candybush[0][0];
      // barley sugar, all thorns. It runs the width of the wood
      const BARLEY = [['#8a3a2a', '#e08a34', '#ffd27a'], ['#96343c', '#e86a3e', '#ffc09a'], ['#8a4a20', '#f0b03c', '#fff0b0']];
      vary.candyhedge = [0, 1, 2, 3].map((n) => [sprite('', 22, 27, (g, r) => {
        for (let x = 0; x < 22; x++) { const h = 9 + Math.round(wob[1][(x * 5 + n * 9) & 127]); R(g, x, 25 - h, 1, h, x % 5 === n ? '#6a2c34' : '#54263a'); }
        for (let i = 0; i < 4; i++) { const x = 1 + i * 5, x1 = clamp(x + [5, -4, 6, -5][(i + n) % 4], 1, 17), h = 15 + ((r() * 8) | 0), C = BARLEY[(i + n) % 3]; for (let k = 0; k < h + 1; k++) R(g, Math.round(x + (x1 - x) * k / h) - 1, 25 - k, 6, 1, '#54263a'); cane(g, x, 25, x1, 25 - h, 4, C); R(g, x1 + 1, 24 - h, 2, 1, C[2]); for (let k = 1; k < 4; k++) { const X = Math.round(x + (x1 - x) * k / 4), Y = Math.round(25 - h * k / 4); if (k & 1) { R(g, X - 2, Y, 2, 1, C[1]); R(g, X - 3, Y - 1, 1, 1, C[2]); } else { R(g, X + 4, Y, 2, 1, C[1]); R(g, X + 6, Y - 1, 1, 1, C[2]); } } }
      }, [11, 25, 11, 1.8])]);
      art.candyhedge = vary.candyhedge[0][0];

      // the clearing
      const trunk = (g, x, y0, y1, w, C) => { for (let y = y0; y < y1; y++) { const e = y > y1 - 3 ? y - y1 + 3 : 0; for (let i = -e; i < w + e; i++) R(g, x + i, y, 1, 1, pick4(C, 2.8 - (i / w) * 2.4 - (y < y0 + 4 ? 1 : 0))); } };
      const five = (name, w, hh, from, fn, shade) => { const c = sprite(name, w, hh, fn, shade); vary[name] = [[c, leaning(c, from)]]; };
      five('sourtree', 38, 47, 20, (g, r) => { // every bit of it has a point on
        const C = ['#5c7c22', '#8cb020', '#bcd82c', '#def04c', '#f6ff96', '#ffffe0']; trunk(g, 16, 26, 44, 6, ['#5e6a30', '#86923c', '#b0b850', '#dce084']);
        for (const [cx, cy, q, n] of [[10, 23, 9.5, 9], [28, 23, 9.5, 9], [18.5, 25, 9, 8], [10, 12, 9, 9], [28, 12, 9, 8], [19, 14, 13.5, 11]]) { const a0 = r() * 2; for (let y = Math.floor(cy - q); y <= cy + q; y++) for (let x = Math.floor(cx - q); x <= cx + q; x++) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + a0 + 6.3) * n / 6.283, p = Math.abs((a % 1) - 0.5) * 2, lim = q * (0.6 + 0.4 * p); if (d <= lim) R(g, x, y, 1, 1, pick4(C, 2.3 + (-dx * 0.6 - dy) / q * 1.7 + (p > 0.55 ? 0.7 : -0.5) - (d > lim - 1.2 ? 0.7 : 0))); } }
        for (let i = 0; i < 26; i++) R(g, 6 + ((r() * 26) | 0), 5 + ((r() * 22) | 0), 1, 1, '#ffffff');
        for (const [x, y] of [[9, 20], [24, 9], [27, 24], [16, 17]]) { blob(g, x + 1.5, y + 2, 2.6, 3, (i, j, k) => (k > 0.7 && i + j > x + y + 3 ? '#c89a14' : '#ffe22e')); R(g, x + 1, y, 1, 1, '#ffffff'); }
      }, [20.5, 44, 13, 2.6]);
      five('sweettree', 36, 48, 20, (g) => { // honey, in storeys, and it has not set
        const C = ['#96481c', '#cc7620', '#f0a02c', '#ffc24a', '#ffe08a', '#fffadc']; trunk(g, 15, 32, 45, 6, ['#6e3a2c', '#9c5a30', '#c88440', '#f0b45c']);
        for (const [cy, rx, ry, xs] of [[29, 16.5, 7, [4, 12, 21, 29]], [20, 13.5, 7, [7, 17, 26]], [11.5, 10, 6.4, [10, 22]], [5, 5.4, 4, []]]) {
          blob(g, 17.5, cy, rx, ry, (x, y, k) => (k > 0.8 && y > cy ? C[0] : pick4(C, 3.1 - (x - 17.5) / rx * 1.1 - (y - cy) / ry * 1.5)));
          for (const x of xs) { const y = Math.round(cy + ry * Math.sqrt(1 - ((x - 17) / rx) ** 2)) - 3, h = 4 + (x % 3); R(g, x, y, 3, h, C[3]); R(g, x + 2, y, 1, h, C[1]); R(g, x, y + h, 3, 1, C[0]); R(g, x, y + h - 2, 1, 1, C[5]); } R(g, Math.round(17 - rx * 0.55), Math.round(cy - ry * 0.45), 4, 1, C[5]); R(g, Math.round(17 - rx * 0.7), Math.round(cy - ry * 0.45) + 1, 2, 1, C[5]);
        }
        for (const [x, y] of [[4, 11], [30, 8], [32, 20]]) { R(g, x, y, 3, 2, '#3a2434'); R(g, x + 1, y, 1, 2, '#ffd23c'); R(g, x + 1, y - 1, 2, 1, '#ffffff'); } // bees, who know
      }, [19.5, 45, 12, 2.6]);
      five('minttree', 32, 52, 24, (g) => { // a peppermint, standing up
        cane(g, 13, 38, 13, 48, 5, ['#8ab0a4', WHITE, '#3fae78']); const G = ['#1f7a5e', '#37a873', '#74cf98'], W = ['#a8c8c8', '#e6f4ec', '#ffffff'];
        for (let y = 4; y < 41; y++) { const t = (y - 4) / 37, w = Math.min(14.5, 1.6 + t * 14.5) - (y > 38 ? (y - 38) * 1.6 : 0), scal = ((y - 4) % 9) > 6 ? 1 : 0; for (let x = Math.ceil(15.5 - w - scal); x <= 15.5 + w + scal; x++) { const u = (x - 15.5) / (w + 1), b = (y + Math.asin(clamp(u, -1, 1)) * 4.4 + 40) % 12 < 6, k = u < -0.35 ? 2 : u < 0.45 ? 1 : 0; R(g, x, y, 1, 1, (b ? G : W)[k]); } }
        for (const [x, y, m] of [[15, 3, -1], [17, 3, 1]]) { for (let k = 0; k < 6; k++) R(g, m < 0 ? x - k : x + k - 1, y - Math.round(Math.sin(k / 5 * 3.1) * 2), 1, 3 - (k > 4 ? 1 : 0), k & 1 ? '#54c48a' : '#8fe6b4'); } R(g, 15, 1, 2, 4, '#1f7a5e');
      }, [17, 48.6, 12, 2.6]);
      five('salttree', 38, 47, 18, (g) => { // liquorice: wheels, laces, and no leaves at all
        const C = ['#17111f', '#2c2438', '#463c58', '#74688e', '#b4aaca']; for (let y = 20; y < 44; y++) { const e = y > 41 ? y - 41 : 0; for (let i = -e; i < 6 + e; i++) R(g, 16 + i, y, 1, 1, C[i < 1 ? 3 : (i + y) % 4 === 0 ? 2 : i < 4 ? 1 : 0]); }
        for (const [x1, y1] of [[8, 20], [29, 20], [9, 9], [28, 9], [18, 7]]) for (let k = 0; k <= 16; k++) { const x = Math.round(18 + (x1 - 18) * k / 16), y = Math.round(29 + (y1 - 29) * k / 16); R(g, x, y, 3, 2, C[1]); R(g, x, y, 1, 1, C[3]); }
        for (const [cx, cy, q] of [[8, 22, 7], [30, 21, 7], [8.5, 9.5, 7], [28.5, 8.5, 7], [18.5, 14, 8]]) { blob(g, cx, cy, q, q, () => C[1]); for (let a = 0; a < 6.283 * (q / 2.4); a += 0.09) { const d = a / 6.283 * 2.4, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d); if (d < q - 0.8) R(g, x, y, 1, 1, x + y < cx + cy - 2 ? C[4] : C[3]); } R(g, Math.round(cx) - 1, Math.round(cy) - 1, 2, 2, '#ff7ab0'); R(g, Math.round(cx) - 1, Math.round(cy) - 1, 1, 1, '#ffd0e4'); }
        for (const [x, y, n] of [[4, 28, 7], [10, 28, 10], [27, 27, 9], [33, 27, 6]]) { R(g, x, y, 1, n, C[2]); R(g, x + 1, y + n, 1, 1, C[2]); R(g, x + 1, y, 1, n - 1, C[0]); }
        for (const [x, y] of [[5, 5], [13, 19], [24, 5], [33, 16], [17, 9], [27, 17], [11, 41], [23, 42]]) R(g, x, y, 1, 1, '#ffffff'); // the salt
      }, [20.5, 44, 12, 2.6]);
      five('buttertree', 38, 47, 20, (g) => { // cut in squares while it was warm
        const C = ['#a8662a', '#dca24a', '#f8d684', '#ffe9ac', '#fffbe4']; trunk(g, 16, 28, 44, 6, ['#7c4a34', '#ac7442', '#d6a35c', '#f6d48c']);
        const slab = (x, y, w, h) => { R(g, x, y, w, h, C[2]); R(g, x + 1, y - 1, w - 2, 1, C[3]); R(g, x, y, w, 1, C[3]); R(g, x, y, 1, h, C[3]); R(g, x, y + h - 2, w, 2, C[1]); R(g, x + 1, y + h, w - 2, 1, C[0]); R(g, x + w - 1, y + 1, 1, h - 1, C[1]); R(g, x + 2, y + 1, 3, 1, C[4]); R(g, x + 2, y + 2, 1, 2, C[4]); for (const [i, j] of [[-1, 0], [w, 0]]) R(g, x + i, y + 1, 1, h - 2, C[0]); };
        for (const [x, y] of [[4, 25], [14, 27], [24, 25], [2, 16], [12, 17], [22, 17], [29, 16], [6, 7], [16, 7], [25, 8], [13, 1 + 1]]) slab(x, y, x === 29 ? 7 : 10, 9);
      }, [20.5, 44, 12, 2.6]);

      moving('pails', 4, 34, 47, (g, f, r) => { // it does not hurt them. They have been asked
        for (let y = 22; y < 44; y++) { const w = 5 + (y > 40 ? y - 40 : 0); for (let x = -w; x < w; x++) R(g, 19 + x, y, 1, 1, pick4(TOFFEE, 2.6 - (x + w) / w * 1.1 + (rnd2(x, y >> 2) - 0.5) * 0.8 - (y < 28 ? 0.8 : 0))); }
        foliage(g, rngFrom(hash('pails')), [[9, 19, 6.5], [27, 19, 6], [18, 20, 7], [9, 11, 6], [27, 11, 6], [18, 9, 8]], AMBER);
        R(g, 10, 30, 6, 2, '#8f88a0'); R(g, 10, 30, 6, 1, '#d8d2da'); R(g, 9, 31, 2, 2, '#6b6480'); R(g, 12, 28, 1, 2, '#b5aec0');
        if (f === 1) R(g, 9, 33, 1, 1, '#f9cc78'); if (f === 2) { R(g, 9, 33, 1, 2, '#f9cc78'); R(g, 9, 34, 1, 1, '#d08234'); } if (f === 3) R(g, 9, 35, 1, 2, '#f9cc78');
        const M = ['#5c5878', '#8a859f', '#bbb6c6', '#eceaf0']; for (let y = 36; y < 45; y++) { const w = 6 - ((y - 36) >> 2); for (let x = -w; x < w; x++) R(g, 9 + x, y, 1, 1, y === 41 ? M[0] : pick4(M, 2.7 - (x + w) / w * 1.3)); } blob(g, 8.5, 36, 6, 2, () => M[3]); blob(g, 8.5, 36.2, 4.8, 1.4, (x) => (f === 0 && Math.abs(x - 9) < 2 ? '#fff0c0' : x < 8 ? '#eba848' : '#d08234'));
      }, [18, 44.6, 14, 2.2]);
      sprite('stump', 28, 23, (g) => { // scrubbed. Somebody eats off it, or prays at it
        const W = ['#7a4a4a', '#a87258', '#d8a87c', '#f2d0a4', '#ffecca']; for (let y = 9; y < 20; y++) { const w = 11 + (y > 17 ? y - 17 : 0); for (let x = -w; x < w; x++) R(g, 13 + x, y, 1, 1, pick4(W, 2 - (x + w) / w * 1 + (rnd2(x >> 1, y >> 3) - 0.5) * 1.1)); }
        blob(g, 12.5, 9, 11.5, 5, (x, y, k) => (k > 0.86 ? W[1] : Math.floor(Math.sqrt(k) * 5.2) & 1 ? W[3] : W[4]));
        blob(g, 17.4, 8.6, 4, 2.6, (x, y, k) => (k > 0.6 ? '#8a4a78' : '#c47aa8')); R(g, 20, 7, 2, 1, '#ffe08a'); R(g, 21, 8, 1, 2, '#ffe08a'); // a bag, and the end of its string
        blob(g, 11.5, 7.6, 7, 3, () => '#6b6480'); blob(g, 11.5, 6.4, 7, 2.8, (x, y, k) => (k > 0.8 && y > 6 ? '#8f88a0' : x + y < 15 ? '#e8e2ea' : '#c4bece'));
      }, [15, 20.6, 12.5, 2]);
      const ring = [[17, 3], [24, 4], [29, 8], [30, 13], [25, 17], [18, 19], [11, 18], [5, 15], [3, 10], [6, 5], [11, 3]];
      sprite('sourpatch', 36, 26, (g) => { // thumb-high, in a ring, and they stop talking when you come
        blob(g, 17.5, 13.6, 11, 6, (x, y, k) => (k > 0.8 ? MOSS[1] : MOSS[(x + y * 2) % 7 < 1 ? 4 : 3]));
        const Q = [['#a8283e', '#ee4a5a', '#ff96a0'], ['#b87a10', '#ffc62c', '#fff0a0'], ['#3c8a34', '#76cc4a', '#c8f49c'], ['#2c62b8', '#4f9cf0', '#b0dcff'], ['#b85414', '#ff8a34', '#ffc890']];
        [...ring].sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => { const C = Q[(i * 2 + (i >> 2)) % 5]; R(g, x - 1, y + 2, 3, 4, WHITE); R(g, x + 1, y + 2, 1, 4, '#d8c0cc'); R(g, x - 1, y + 3, 1, 1, '#4a2440'); R(g, x + 1, y + 3, 1, 1, '#4a2440'); R(g, x - 2, y + 6, 5, 1, MOSS[0]); blob(g, x, y + 0.5, 3.4, 2.7, (i2, j) => (j > y + 1 ? C[0] : i2 + j < x + y - 1 ? C[2] : C[1])); for (const [a, b] of [[-1, -1], [1, 0], [-2, 1]]) R(g, x + a, y + b, 1, 1, '#ffffff'); });
      });
      sprite('patchbare', 36, 22, (g) => { // they came up easily
        blob(g, 17.5, 11, 15.5, 8, (x, y, k) => (k > 0.42 && k < 0.95 && rnd2(x, y) > 0.12 ? SOIL[rnd2(x >> 1, y) > 0.6 ? 2 : 1] : null)); for (const [x, y] of ring) { blob(g, x, y + 0.5, 2, 1.3, () => SOIL[0]); R(g, x - 1, y + 2, 3, 1, SOIL[3]); } for (const [x, y] of [[8, 13], [22, 5], [27, 13], [14, 17]]) { R(g, x, y, 3, 1, MOSS[3]); R(g, x + 1, y + 1, 3, 1, MOSS[0]); } R(g, 20, 17, 2, 1, WHITE); R(g, 6, 9, 1, 2, WHITE);
      });
    }

    // -------------------------------------------------- the other goose, on the water
    moving('gooseswim', 4, 74, 58, (g, f) => { const y0 = [0, 1, 1, 0][f]; g.drawImage(sitting, 0, 0, 68, 46, 3, 6 + y0, 68, 46); g.clearRect(0, 50, 74, 8); });
    vary.gooseswim.forEach((c, f) => { const g = c.getContext('2d'); for (let x = 18; x < 66; x++) R(g, x, 49 + ((x + f) % 5 < 2 ? 0 : 1), 1, 1, x % 7 < 5 ? '#ecfbf4' : '#98d9e6'); g.globalCompositeOperation = 'destination-over'; blob(g, 43, 50, 22, 3, () => 'rgba(236,251,244,.5)'); for (const q of [25, 30]) for (let a = 0.2; a < 3; a += 0.03) R(g, Math.round(43 + Math.cos(a) * (q + (f & 1))), Math.round(50 + Math.sin(a) * (q - 20) * 0.7), 1, 1, q > 26 ? '#66b5de' : '#98d9e6'); g.globalCompositeOperation = 'source-over'; });

    // -------------------------------------------------- Seaside
    {
      const rope = ['#8a6650', '#cfae7c', '#f6e6bc'], cord = (g, x, y, w) => { for (let i = 0; i < w; i++) { R(g, x + i, y, 1, 2, i % 3 ? rope[2] : rope[1]); R(g, x + i, y + 2, 1, 1, rope[0]); } }, RED = ['#8e2c44', '#cc4650', '#f07a6a'], CREAM = '#fff6e6', SEAWEED = '#4c8a66';
      const afloat = (name, cx, y, q) => vary[name].forEach((c, f) => { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; for (const [d, col] of [[1, '#f4fdf6'], [4, '#96d8e2']]) for (let a = 0; a < 6.28; a += 0.02) if (Math.sin(a * 9 + f + d) > -0.5) R(g, Math.round(cx + Math.cos(a) * (q + d)), Math.round(y + Math.sin(a) * (3 + d * 0.5)), 1, 1, col); blob(g, cx, y, q + 1, 3.6, () => 'rgba(34,62,130,.45)'); g.globalCompositeOperation = 'source-over'; });
      moving('whaleback', 4, 98, 52, (g, f) => { // as long as the street, and very tired
        const W = ['#2a3560', '#3b4c80', '#5069a0', '#7590c0', '#a8c2de'], b = [0, 1, 2, 1][f], X0 = 5, X1 = 80, base = 44, top = (x) => { const t = (x - X0) / (X1 - X0); if (t < 0 || t > 1) return 0; return (t < 0.3 ? 24 * Math.pow(Math.sin(t / 0.3 * 1.5708), 0.55) : 24 * Math.pow(Math.cos((t - 0.3) / 0.7 * 1.5), 0.85) + 1) + b * Math.sin(t * 3.14); };
        for (let x = X0; x <= X1; x++) { const h = top(x); for (let y = Math.round(base - h); y < base + 1; y++) { const k = (y - base + h) / Math.max(4, h), u = (x - X0) / 75; R(g, x, y, 1, 1, pick4(W, 3.9 - k * 3 - (u - 0.3) * 0.9 + (rnd2(x >> 2, y >> 1) - 0.5) * 0.7)); if (u < 0.34 && y > base - 9 && (y - base + 30 + (x >> 4)) % 3 === 0) R(g, x, y, 1, 1, '#a8c2de'); } }
        for (let y = 33; y < 45; y++) { const x = 80 + Math.round((44 - y) * 0.35), w = 8 - Math.round((44 - y) * 0.25); R(g, x - 3, y, w, 1, W[2]); R(g, x - 3, y, 1, 1, W[3]); R(g, x - 4 + w, y, 1, 1, W[0]); }
        for (const m of [-1, 1]) for (let k = 0; k <= 13; k++) { const x = 83 + m * k, y = 32 - Math.sin(k / 13 * 2.7) * 7 + (k > 10 ? 1 : 0), h = 2 + Math.sin(Math.min(1, k / 9) * 1.6) * 5 - Math.max(0, k - 8) * 1.1; if (x > 96) continue; for (let j = 0; j <= h; j++) R(g, x, Math.round(y + j), 1, 1, W[j < 1 ? 4 : j < h - 1.5 ? (m < 0 ? 3 : 2) : 1]); } // her tail, which she has stopped using
        R(g, 17, 35, 5, 1, W[0]); R(g, 16, 34, 1, 1, W[0]); R(g, 22, 34, 1, 1, W[0]); R(g, 17, 32, 5, 1, W[4]); R(g, 16, 33, 7, 1, W[1]); // one eye, shut
        for (const [x, y] of [[9, 30], [12, 27], [11, 33], [27, 23], [30, 24], [26, 26]]) { R(g, x, y, 2, 2, '#e4dcd4'); R(g, x + 1, y + 1, 1, 1, '#9a8c98'); }
        for (let x = 30; x <= X1 - 2; x++) { const h = top(x); for (let y = Math.round(base - h); y < base; y++) { const yy = Math.round((y - base) * (1 + (x - 30) * 0.004)), p = ((x + yy * 1.2 + 200) % 8 + 8) % 8, q = ((x - yy * 1.2 + 200) % 8 + 8) % 8; if (p < 1 || q < 1) R(g, x, y, 1, 1, rope[p < 1 && q < 1 ? 2 : 1]); } } // the net
        for (let x = 30; x < 78; x += 8) { const y = Math.round(base - 2 + (x % 3)); blob(g, x, y, 2.4, 2, (i, j) => (j < y ? RED[2] : RED[1])); } for (let y = Math.round(base - top(30)); y < base; y++) R(g, 29 + (y & 1), y, 2, 1, rope[y & 1 ? 2 : 1]);
        const ix = 50, iy = Math.round(base - top(ix)); blob(g, ix, iy + 1, 4, 2.4, () => W[3]); for (let k = 0; k < 11; k++) { R(g, ix + (k >> 1), iy - k, 2, 1, k < 4 ? '#6a3a3a' : '#9a5a44'); R(g, ix + (k >> 1), iy - k, 1, 1, '#c8886a'); } R(g, ix + 4, iy - 13, 4, 3, '#6a3a3a'); R(g, ix + 5, iy - 12, 2, 1, W[4]); // the iron. She has grown round it
        if (f === 2) for (const [x, y] of [[33, 14], [31, 11], [35, 10], [33, 8]]) R(g, x, y, 2, 1, '#ffffff');
      });
      afloat('whaleback', 43, 44, 39);
      moving('rowboat', 2, 38, 26, (g, f) => {
        const y0 = f, H = ['#2c5560', '#3f8a90', '#66b0ac', '#b4e4d4']; for (let y = 0; y < 12; y++) { const w = 17 - y * y * 0.045; for (let x = Math.round(18 - w); x < 18 + w; x++) { const e = Math.abs(x - 18) / 17, up = Math.round(e * e * 3.4); if (y >= 0) R(g, x, 9 + y0 + y - up, 1, 1, y < 2 ? CREAM : (y % 4) === 3 ? H[0] : H[y < 6 ? 2 : 1]); } }
        for (let x = 5; x < 31; x++) { const e = (x - 18) / 14, d = Math.sqrt(Math.max(0, 1 - e * e)) * 4; R(g, x, Math.round(9 + y0 - d * 0.5), 1, Math.round(d) + 1, '#6e4a44'); } for (const x of [11, 21]) { R(g, x, 6 + y0, 4, 5, topT); R(g, x, 6 + y0, 4, 1, topL); R(g, x + 3, 7 + y0, 1, 4, T[1]); }
        for (let k = 0; k < 24; k++) { R(g, 5 + k, 5 + y0 + (k >> 3), 1, 1, '#f6d9a0'); R(g, 5 + k, 6 + y0 + (k >> 3), 1, 1, '#a06a45'); } R(g, 1, 3 + y0, 5, 3, '#f6d9a0'); R(g, 1, 5 + y0, 5, 1, '#c08c58'); // an oar, shipped
        for (let k = 0; k < 24; k++) { const y = 10 + y0 - (k > 13 ? k - 13 : 0) + (k < 5 ? 1 : 0); if (y > 0) { R(g, 9 + k, y, 1, 1, '#f6d9a0'); R(g, 9 + k, y + 1, 1, 1, '#a06a45'); } } R(g, 32, y0, 4, 4, '#f6d9a0'); R(g, 35, y0, 1, 4, '#c08c58'); // and the bent one
      });
      afloat('rowboat', 18, 20, 13);
      moving('netfloats', 4, 98, 52, (g, f) => { // something is under there. From the shore you can only see the floats, and a dark shape
        blob(g, 43, 41, 38, 5.4, (x, y, k) => (k > 0.8 && (x + y) & 1 ? null : 'rgba(34,46,100,.5)')); blob(g, 82, 41, 9, 3, () => 'rgba(34,46,100,.4)');
        for (let a = 0; a < 6.28; a += 0.32) { const x = Math.round(44 + Math.cos(a) * 40), y = Math.round(41 + Math.sin(a) * 7 + (Math.sin(a * 5 + f * 1.57) > 0 ? 1 : 0)); blob(g, x, y, 2.4, 2, (i, j) => (j < y ? RED[2] : RED[1])); R(g, x - 1, y - 1, 1, 1, CREAM); R(g, x - 3, y + 2, 6, 1, '#d8f2f4'); }
        for (let a = 0; a < 6.28; a += 0.05) if (Math.sin(a * 16) > -0.2) R(g, Math.round(44 + Math.cos(a) * 40), Math.round(42 + Math.sin(a) * 7), 1, 1, rope[1]);
        if (f === 2) for (const [x, y] of [[30, 37], [34, 38], [31, 35], [28, 38]]) R(g, x, y, 2, 1, '#eafcff'); // bubbles
      });
      sprite('fogbell', 22, 40, (g) => { R(g, 3, 4, 2, 33, T[2]); R(g, 3, 4, 1, 33, T[3]); R(g, 16, 4, 2, 33, T[1]); R(g, 1, 3, 19, 3, T[2]); R(g, 1, 3, 19, 1, topL); R(g, 3, 28, 15, 2, T[1]); R(g, 10, 6, 1, 2, IRON[2]);
        [2, 3, 4, 4, 4, 5, 5, 6].forEach((w, k) => { for (let x = -w; x <= w; x++) R(g, 10 + x, 8 + k, 1, 1, BRASS[k === 7 ? 0 : x < 1 - w + 2 ? 3 : x < 2 ? 2 : 1]); }); R(g, 9, 16, 3, 2, BRASS[0]); for (let k = 0; k < 9; k++) R(g, 10 + (k & 1), 18 + k, 1, 1, rope[k & 1 ? 1 : 2]); }, [11, 37, 9, 1.8]);
      sprite('bollardlean', 24, 24, (g) => { const I = ['#2a2844', '#454266', '#6c6892', '#a8a4c4']; blob(g, 14, 21, 7, 2, () => I[0]); for (let y = 6; y < 21; y++) for (let x = 0; x < 9; x++) R(g, 9 + x - ((21 - y) >> 2), y, 1, 1, y > 10 && y < 14 ? (x < 3 ? '#cfc8e0' : I[1]) : I[x < 1 ? 2 : x < 3 ? 3 : x < 5 ? 2 : x < 7 ? 1 : 0]); blob(g, 9, 5, 7, 3.6, (x, y, k) => (k > 0.76 && y > 5 ? I[0] : x + y < 12 ? I[3] : I[2])); }, [14, 21.6, 8, 1.8]); // still leaning
      sprite('bollard', 20, 24, (g) => { // iron, and everything the harbour has is tied to it
        const I = ['#2a2844', '#454266', '#6c6892', '#a8a4c4']; for (let y = 6; y < 21; y++) for (let x = 0; x < 9; x++) R(g, 5 + x, y, 1, 1, I[x < 1 ? 2 : x < 3 ? 3 : x < 5 ? 2 : x < 7 ? 1 : 0]); blob(g, 9.5, 21, 7, 2, () => I[0]); blob(g, 9.5, 20.4, 6.4, 1.8, (x) => (x < 9 ? I[2] : I[1])); blob(g, 9.5, 5, 7, 3.6, (x, y, k) => (k > 0.76 && y > 5 ? I[0] : x + y < 12 ? I[3] : I[2]));
        for (const y of [9, 12, 15]) cord(g, 4, y, 11); R(g, 3, 10, 1, 7, rope[1]); R(g, 15, 10, 1, 7, rope[0]); for (let k = 0; k < 6; k++) R(g, 14 + (k >> 1), 17 + (k >> 1), 2, 2, rope[k & 1 ? 1 : 2]);
      }, [11, 21.6, 8, 1.8]);
      sprite('lobsterpots', 30, 30, (g) => {
        const pot = (x, y) => { for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) { const e = j < 3 ? 3 - j : 0; if (i < e || i >= 14 - e) continue; R(g, x + i, y + j, 1, 1, i === e || i === 13 - e || j === 0 || j === 9 || i === 6 ? T[j === 0 ? 3 : 2] : (i + j) % 3 === 0 || (i - j + 12) % 3 === 0 ? rope[1] : '#4a3450'); } R(g, x, y + 9, 14, 1, T[0]); };
        pot(1, 17); pot(14, 17); pot(7, 7); R(g, 17, 22, 5, 3, RED[1]); R(g, 17, 22, 2, 1, RED[2]); R(g, 22, 21, 2, 2, RED[1]); R(g, 22, 25, 2, 1, RED[1]); // one is occupied
        blob(g, 4, 14, 2.6, 2.6, (x, y) => (y < 14 ? CREAM : RED[1])); R(g, 9, 5, 9, 2, SEAWEED); R(g, 10, 7, 2, 3, SEAWEED);
      }, [16, 27, 14, 2]);
      sprite('sandbarrels', 32 + 2, 31, (g, r) => { // it is only sand. There is a great deal of paperwork about it
        const cask = (x, y) => { for (let j = 0; j < 16; j++) { const w = 6.5 + Math.sin(j / 15 * 3.14) * 1.4; for (let i = Math.round(-w); i < w; i++) R(g, Math.round(x + i), y + j, 1, 1, j === 3 || j === 11 ? '#6b6480' : j === 4 || j === 12 ? T[0] : pick4(T, 2.9 - (i + w) / w * 1.2 + ((i & 3) === 0 ? -0.5 : 0))); } blob(g, x - 0.5, y, 6.6, 2.4, () => T[1]); blob(g, x - 0.5, y - 1.4, 5.6, 3.2, (i, j) => (rnd2(i, j) > 0.8 ? BEACH[1] : i + j < x + y - 3 ? BEACH[4] : BEACH[2])); };
        cask(9, 6); cask(24, 6); cask(16.5, 11); for (let i = 0; i < 16; i++) R(g, 4 + ((r() * 26) | 0), 27 + ((r() * 2) | 0), 2, 1, BEACH[2]);
      }, [18, 28, 15, 2]);
      sprite('fishrack', 36, 32, (g) => { // today's
        for (const x of [2, 31]) { R(g, x, 4, 3, 26, T[2]); R(g, x, 4, 1, 26, T[3]); R(g, x + 2, 4, 1, 26, T[1]); } for (const y of [4, 17]) { R(g, 0, y, 36, 2, T[2]); R(g, 0, y, 36, 1, topL); R(g, 0, y + 2, 36, 1, T[0]); }
        const fish = (x, y, C) => { R(g, x + 1, y, 2, 1, C[0]); for (const [j, a, w] of [[1, 0, 4], [2, 0, 4], [3, 0, 4], [4, 0, 4], [5, 0, 4], [6, 1, 2], [7, 0, 4], [8, 0, 1], [8, 3, 1]]) { R(g, x + a, y + j, w, 1, C[1]); R(g, x + a, y + j, 1, 1, C[2]); if (w > 2) R(g, x + a + w - 1, y + j, 1, 1, C[0]); } R(g, x + 1, y + 2, 1, 1, '#241a30'); };
        const F1 = ['#50709a', '#88b0cc', '#dff2f6'], F2 = ['#a8505a', '#f08a80', '#ffd6c4'], F3 = ['#6a7a4a', '#a8b868', '#eef0b8']; [F1, F1, F2, F1, F3].forEach((c, i) => fish(6 + i * 5, 7, c)); [F2, F1, F1, F3].forEach((c, i) => fish(8 + i * 5 + (i > 1 ? 1 : 0), 20, c));
      }, [18, 29.6, 17, 1.8]);
      sprite('beacon', 24, 54, (g) => { // you are too close
        for (let y = 38; y < 51; y++) { const w = 7 + ((y - 38) >> 2); for (let x = -w; x < w; x++) R(g, 11 + x, y, 1, 1, (y - 38) % 5 === 4 ? GRANITE[0] : pick4(GRANITE, 3.4 - (x + w) / w * 1.3)); } R(g, 4, 38, 14, 1, GRANITE[4]);
        for (let y = 17; y < 38; y++) for (let x = 0; x < 6; x++) { const red = ((y - 17) / 7 | 0) & 1; R(g, 8 + x, y, 1, 1, red ? RED[x < 2 ? 2 : x < 4 ? 1 : 0] : x < 4 ? CREAM : '#d2bcc4'); }
        R(g, 4, 15, 14, 2, '#454266'); R(g, 4, 15, 14, 1, '#8884ac'); R(g, 5, 5, 12, 10, '#ffe08a'); R(g, 7, 6, 4, 7, '#fffbe4'); R(g, 14, 5, 3, 10, '#f7b95c'); for (const x of [4, 10, 17]) R(g, x, 5, 1, 10, '#454266'); for (let k = 0; k < 4; k++) { R(g, 4 + k * 2 - (k ? 1 : 0), 4 - k, 14 - k * 4 + (k ? 2 : 0), 1, RED[k ? 2 : 1]); }
        R(g, 3, 33, 18, 9, '#6a3a3a'); R(g, 4, 34, 16, 7, CREAM); for (const [x, y, w] of [[5, 35, 4], [10, 35, 3], [14, 35, 5], [6, 37, 6], [13, 37, 4], [7, 39, 9]]) R(g, x, y, w, 1, '#8e2c44'); // IF YOU CAN READ THIS
      }, [13, 51, 11, 2]);
      const spoked = (g, x, y, q) => { blob(g, x, y, q, q, (i, j, k) => (k > 0.66 ? (i + j < x + y ? T[2] : T[0]) : Math.abs(i - x) < 0.8 || Math.abs(j - y) < 0.8 ? T[3] : null)); };
      sprite('icecart', 42, 48, (g) => { // in December
        R(g, 23, 6, 2, 26, T[3]); R(g, 24, 6, 1, 26, T[1]); for (let y = 0; y < 12; y++) { const w = Math.round(17 * Math.sqrt(Math.min(1, (y + 1) / 10))); for (let x = -w; x < w; x++) { const st = Math.floor((x / Math.max(3, w)) * 4 + 8) & 1; if (y < 10 || (x + w) % 6 < 4) R(g, 24 + x, y + 1, 1, 1, st ? (y > 8 ? '#e06a90' : '#ff9cbc') : y > 8 ? '#e4d2d8' : '#fffaf2'); } } R(g, 23, 0, 2, 2, '#e2b04a');
        R(g, 4, 25, 34, 15, '#5aa8b8'); R(g, 4, 25, 34, 1, '#b8ecec'); R(g, 4, 25, 1, 15, '#8fd4d8'); R(g, 37, 26, 1, 14, '#3a7a94'); R(g, 4, 39, 34, 1, '#2c5a78'); R(g, 2, 22, 38, 3, '#fffaf2'); R(g, 2, 24, 38, 1, '#c8b8c8'); for (const x of [9, 17, 31]) { blob(g, x, 21, 3, 2.4, (i, j) => (j < 21 ? '#ffffff' : '#a8b4cc')); R(g, x - 1, 18, 2, 1, '#e2b04a'); }
        R(g, 11, 28, 20, 9, '#fffaf2'); [[7, 2, 2, 2, 7], [3, 4, 4, 4, 3], [7, 4, 6, 4, 7], [3, 4, 2, 1, 6]].forEach((L, n) => L.forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) R(g, 13 + n * 4 + b, 30 + j, 1, 1, '#c03c68'); }));
        spoked(g, 11, 40, 5.4); spoked(g, 31, 40, 5.4); R(g, 38, 27, 4, 2, T[3]); R(g, 41, 27, 1, 3, T[1]);
      }, [22, 45, 18, 2]);
      vary.deckchair = [['#4a93bc', CREAM], ['#e0605a', CREAM], ['#e8b03c', '#fff2c8']].map((C) => [sprite('', 24, 24, (g) => {
        for (const [x, m] of [[3, 1], [19, -1]]) { R(g, x, 9, 2, 13, T[1]); R(g, x + (m > 0 ? 0 : 1), 2, 1, 1, topL); } R(g, 5, 20, 14, 1, T[0]);
        for (let y = 2; y < 20; y++) { const w = 6 + (y > 10 ? (y - 10) * 0.22 : 0), sag = y > 10 && y < 14; for (let x = Math.round(12 - w); x < 12 + w; x++) { const k = Math.floor((x - 12 + w) / (w * 2) * 5); R(g, x, y, 1, 1, sag ? mix(C[k & 1], '#4a2a6a', 0.28) : y > 13 ? mix(C[k & 1], '#ffffff', 0.18) : C[k & 1]); } }
        for (let y = 1; y < 21; y++) { const w = 6 + (y > 10 ? (y - 10) * 0.22 : 0); R(g, Math.round(12 - w) - 2, y, 2, 1, T[3]); R(g, Math.round(12 + w), y, 2, 1, T[2]); } R(g, 4, 1, 16, 2, topT); R(g, 4, 1, 16, 1, topL); R(g, 2, 19, 20, 2, topT); R(g, 2, 19, 20, 1, topL); R(g, 1, 11, 4, 1, topL); R(g, 1, 12, 4, 1, T[1]); R(g, 19, 11, 4, 1, topL); R(g, 19, 12, 4, 1, T[1]);
      }, [13, 21.4, 9, 1.8])]);
      art.deckchair = vary.deckchair[0][0];
      sprite('bathingcart', 44, 54, (g) => { // so that you can go down to the sea without the sea seeing you
        for (let y = 14; y < 41; y++) for (let x = 6; x < 36; x++) { const st = ((x - 6) / 5 | 0) & 1, sh = x > 32 || y < 17; R(g, x, y, 1, 1, st ? (sh ? '#3a7a9c' : (x - 6) % 5 === 0 ? '#8ccce4' : '#58a6c8') : sh ? '#d2bcc4' : CREAM); }
        for (let y = 0; y < 15; y++) { const w = 3 + y * 1.2; for (let x = Math.round(21 - w); x < 21 + w; x++) R(g, x, y + 1, 1, 1, y < 2 || Math.abs(x - 20.5) > w - 3.5 ? RED[x < 21 ? 2 : 1] : ((x - 6) / 5 | 0) & 1 ? '#58a6c8' : CREAM); } R(g, 2, 15, 5, 2, RED[1]); R(g, 35, 15, 5, 2, RED[0]);
        blob(g, 20.5, 10, 2.6, 2.6, (x, y, k) => (k > 0.5 ? T[1] : '#3a2a50')); R(g, 14, 20, 13, 21, T[1]); R(g, 15, 21, 11, 20, '#e8a04c'); for (const x of [18, 22]) R(g, x, 21, 1, 20, '#b8703c'); R(g, 15, 21, 11, 1, '#ffd08a'); R(g, 23, 31, 2, 2, '#ffe9a0');
        R(g, 4, 41, 34, 3, T[2]); R(g, 4, 41, 34, 1, topL); R(g, 4, 43, 34, 1, T[0]); spoked(g, 9, 45, 5.6); spoked(g, 33, 45, 5.6); for (const [y, w] of [[44, 11], [47, 13]]) { R(g, 21 - (w >> 1), y, w, 3, T[2]); R(g, 21 - (w >> 1), y, w, 1, topL); R(g, 21 - (w >> 1), y + 2, w, 1, T[0]); }
      }, [22, 50.6, 18, 2.2]);
      moving('trolley', 2, 58, 42, (g, f) => { // a flat stone, and it hates the ground
        const y0 = f, S = ['#565070', '#7a7390', '#9d96ac', '#c2bcc8', '#e0dade']; blob(g, 28.5, 25 + y0, 26, 7, (x, y, k) => (k > 0.86 ? S[2] : (x * 3 + y * 7) % 23 < 1 ? S[2] : x + y * 2 < 74 ? S[4] : S[3])); for (let x = 3; x < 55; x++) { const d = Math.sqrt(Math.max(0, 1 - ((x - 28.5) / 26) ** 2)) * 7, a = Math.round(25 + y0 + d); for (let j = 0; j < 5; j++) R(g, x, a + j, 1, 1, S[j > 3 ? 0 : x < 24 ? 2 : 1]); if (x % 6 < 3) R(g, x, a + 1, 1, 2, RUNE[x % 6 === 1 ? 2 : 1]); }
        for (const [x, up] of [[9, f ? 0 : 3], [45, f ? 3 : 0]]) { R(g, x + 1, 8 + up + y0, 2, 17 - up, IRON[1]); R(g, x + 1, 8 + up + y0, 1, 17 - up, IRON[3]); R(g, x - 3, 6 + up + y0, 10, 3, T[2]); R(g, x - 3, 6 + up + y0, 10, 1, topL); R(g, x - 3, 8 + up + y0, 10, 1, T[0]); R(g, x - 1, 24 + y0, 6, 2, IRON[0]); R(g, x - 1, 24 + y0, 6, 1, IRON[2]); }
        R(g, 25, 21 + y0, 7, 4, '#fff6e4'); R(g, 26, 22 + y0, 5, 1, '#a08a98'); R(g, 25, 24 + y0, 7, 1, '#d8c4c0'); // a card
      });
      for (const c of vary.trolley) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 29, 37, 19, 2.2, (x) => (x % 5 < 2 ? 'rgba(190,232,255,.75)' : 'rgba(95,180,255,.5)')); blob(g, 29, 37, 26, 4, () => SHADOW); g.globalCompositeOperation = 'source-over'; }
      const stop = (g, tied) => { // the end of the line
        for (let k = 0; k < 17; k++) { R(g, 14 + k, 11 + k, 4, 2, T[1]); R(g, 14 + k, 11 + k, 4, 1, T[3]); } R(g, 6, 26, 26, 3, T[1]); R(g, 6, 26, 26, 1, T[3]);
        R(g, 10, 4, 7, 24, T[2]); R(g, 10, 4, 1, 24, T[3]); R(g, 16, 4, 1, 24, T[0]); R(g, 9, 2, 9, 3, T[3]); R(g, 9, 2, 9, 1, topL); for (let y = 0; y < 10; y++) { R(g, 7, 14 + y, 11, 1, y < 5 ? RED[y ? 1 : 2] : CREAM); } R(g, 17, 14, 1, 10, RED[0]); R(g, 7, 23, 11, 1, '#b89aa8');
        R(g, 3, 17, 5, 3, IRON[1]); R(g, 3, 17, 5, 1, IRON[3]); blob(g, 3, 18.5, 2.4, 5, (x, y) => (y < 17 ? IRON[3] : x > 3 ? IRON[0] : IRON[2]));
        if (tied) { for (const y of [6, 9, 12]) cord(g, 8, y, 11); for (let k = 0; k < 8; k++) R(g, 18 + (k >> 2), 12 + k, 2, 1, rope[k & 1 ? 1 : 2]); blob(g, 9, 9, 2.6, 2.8, (x, y) => (x + y < 18 ? rope[2] : rope[1])); }
      };
      sprite('buffer', 34, 31, (g) => stop(g, false), [19, 28.6, 14, 1.8]);
      sprite('bufferrope', 34, 31, (g) => stop(g, true), [19, 28.6, 14, 1.8]);
    }

    // -------------------------------------------------- under the City
    {
      const GOLD = ['#8a5a24', '#c98a34', '#f0c050', '#fff0b0'], ROPE3 = ['#8a6650', '#cfae7c', '#f6e6bc'], LETTERS = { E: [7, 4, 6, 4, 7], H: [5, 5, 7, 5, 5], K: [5, 5, 6, 5, 5], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7] };
      const write = (g, s, x, y, c) => [...s].forEach((ch, n) => (LETTERS[ch] || []).forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) R(g, x + n * 4 + b, y + j, 1, 1, c); }));
      const twist2 = (g, x, y, n) => { for (let k = 0; k < n; k++) R(g, x, y + k, 1, 1, ROPE3[k % 3 ? 1 : 2]); };
      const lampAt = (g, x, y, q = 0) => { R(g, x - 1, y, 3, 1, IRON[1]); R(g, x - 3, y + 1, 7, 1, IRON[2]); R(g, x - 3, y + 2, 7, 7 + q, '#ffd070'); R(g, x - 2, y + 3, 3, 5 + q, '#fffbe0'); R(g, x + 3, y + 2, 1, 7 + q, '#f0a048'); R(g, x - 3, y + 2, 1, 7 + q, IRON[1]); R(g, x - 3, y + 9 + q, 7, 1, IRON[1]); R(g, x - 1, y + 10 + q, 3, 1, IRON[0]); };
      sprite('cavemouth', 48, 52, (g) => { // it goes in a good deal further than you would like
        for (let y = 2; y < 52; y++) for (let x = 0; x < 48; x++) {
          const u = (x - 23.5) / 24, top = 3 + Math.pow(Math.abs(u), 2.2) * 24 + wob[0][(x * 3) & 127] * 0.8; if (y < top) continue;
          const v = (x - 23.5) / 14.5, in0 = 14 + Math.pow(Math.abs(v), 2.4) * 22 + wob[1][(x * 4) & 127] * 1.1;
          if (Math.abs(v) < 1 && y > in0) { const d = y - in0, e = (1 - Math.abs(v)) * 14; R(g, x, y, 1, 1, d < 2 || e < 1.6 ? CAVE[1] : d < 5 || e < 3.4 ? CAVE[0] : '#120e1e'); continue; }
          const t = rnd2((x + (y >> 3) * 5) >> 3, y >> 3); R(g, x, y, 1, 1, pick4(PALE, clamp(3 - (u + 1) * 0.7 + (t - 0.5) * 1.3 - ((y & 7) === 7 ? 1.2 : 0) + (y < top + 2 ? 1 : 0) - (Math.abs(v) < 1.14 && y > in0 - 3 ? 1.1 : 0), 0, 4)));
        }
        for (const [x, y, n] of [[8, 13, 7], [14, 8, 6], [30, 7, 9], [36, 11, 6], [20, 5, 5]]) { for (let k = 0; k < n; k++) R(g, x + (k & 1), y + k, 1, 1, PAL.leaf[k & 1 ? 2 : 3]); R(g, x - 1, y, 3, 2, PAL.leaf[3]); R(g, x - 1, y, 2, 1, PAL.leaf[4]); }
      });
      moving('ropelamp', 2, 20, 40, (g, f) => { twist2(g, 9, 0, 14); twist2(g, 9 + f, 14, 12); lampAt(g, 9 + f, 26); });
      for (const c of vary.ropelamp) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 9.5, 37.5, 8, 1.8, () => 'rgba(255,208,112,.34)'); g.globalCompositeOperation = 'source-over'; }
      sprite('ropecoil', 22, 17, (g) => { for (const [y, q] of [[11, 8.4], [8.4, 7.6], [6, 6.6]]) { blob(g, 10, y, q, 3.6, (x, yy, k) => (k > 0.86 && yy > y ? ROPE3[0] : (x + yy * 2) % 4 < 2 ? ROPE3[1] : ROPE3[2])); } blob(g, 10, 5.4, 3.6, 1.6, () => '#4a3450'); for (let k = 0; k < 6; k++) R(g, 16 + (k >> 1), 11 + (k >> 1), 2, 1, ROPE3[k & 1 ? 1 : 2]); }, [12, 14.4, 9.5, 1.8]);
      sprite('trestle', 32, 27, (g) => { // everything they have found so far, and a card for each
        for (const x of [3, 25]) { for (let k = 0; k < 12; k++) { R(g, x + 2 - (k >> 2), 13 + k, 2, 1, T[2]); R(g, x + 2 + (k >> 2), 13 + k, 2, 1, T[1]); } } R(g, 0, 9, 32, 4, topT); R(g, 0, 9, 32, 1, topL); R(g, 0, 13, 32, 2, T[1]); R(g, 0, 14, 32, 1, T[0]);
        R(g, 2, 4, 5, 6, '#b8643c'); R(g, 3, 3, 3, 1, '#b8643c'); R(g, 2, 4, 1, 6, '#e89a68'); R(g, 6, 5, 1, 2, '#5b3844'); blob(g, 11.5, 8, 2.6, 2, (x, y) => (y < 8 ? GOLD[2] : GOLD[1])); R(g, 16, 6, 6, 3, PALE[2]); R(g, 16, 6, 6, 1, PALE[4]); R(g, 18, 7, 2, 1, PALE[0]); R(g, 25, 3, 2, 7, '#5fa8a8'); R(g, 24, 3, 4, 1, '#b4e4d4'); R(g, 28, 7, 3, 3, '#8a7ac0');
        for (const x of [3, 10, 17, 25]) { R(g, x, 11, 4, 2, '#fffaf0'); R(g, x + 1, 12, 2, 1, '#8a6a80'); }
      });
      sprite('spoil', 36, 28, (g) => { // what comes out has to go somewhere
        for (let y = 7; y < 26; y++) { const w = Math.round(15.5 * Math.pow((y - 5) / 20, 0.75)); for (let x = -w; x < w; x++) { const t = rnd2((x + 40) >> 1, y >> 1); R(g, 16 + x, y, 1, 1, pick4(CAVE, 3.4 - (x / w) * 0.9 - (y - 7) * 0.05 + (t - 0.5) * 1.7)); } } for (const [x, y] of [[9, 20], [19, 14], [23, 22], [13, 16]]) { R(g, x, y, 3, 2, CAVE[5]); R(g, x, y + 2, 3, 1, CAVE[1]); }
        for (let k = 0; k < 17; k++) { R(g, 30 - Math.round(k * 0.45), 1 + k, 2, 1, k & 7 ? T[3] : T[2]); R(g, 32 - Math.round(k * 0.45), 1 + k, 1, 1, T[1]); } R(g, 28, 0, 6, 2, T[2]); R(g, 20, 17, 6, 5, IRON[2]); R(g, 20, 17, 1, 5, IRON[3]); R(g, 21, 22, 4, 1, IRON[1]);
      }, [18, 25.4, 16, 2]);
      vary.stalagmite = [[[6, 22, 5], [13, 14, 4]], [[11, 25, 5.5], [4, 11, 3]], [[5, 13, 4], [13, 18, 4.6], [9, 8, 4]]].map((all, n) => [sprite('', 20, 31, (g) => { for (const [cx, h, q] of all) for (let k = 0; k < h; k++) { const w = Math.max(0.6, q * Math.pow(k / h, 0.8)), y = 28 - h + k; for (let x = Math.round(cx - w); x <= cx + w; x++) R(g, x, y, 1, 1, pick4(CAVE, 3.6 - ((x - cx) / w) * 1.2 - (k % 5 === 4 ? 0.8 : 0) + (k < 2 ? 1.4 : 0))); } }, [11, 28, 8 + (n & 1), 1.8])]);
      art.stalagmite = vary.stalagmite[0][0];
      moving('glowshrooms', 3, 24, 22, (g, f) => { // the only thing down here that is pleased to see you
        const C = ['#2f6a9c', '#5fb0dc', '#a8e4fa', '#f0ffff']; for (const [x, y, q] of [[15, 7, 5], [6, 11, 4], [20, 15, 2.6], [11, 16, 2]]) { R(g, x - 1, y, 2, 19 - y, '#d8eef6'); R(g, x, y, 1, 19 - y, '#8ab4d0'); blob(g, x, y, q, q * 0.72, (i, j) => (j > y + q * 0.25 ? C[f === 1 ? 2 : 1] : i + j < x + y - q * 0.5 ? C[3] : C[f ? 2 : 2 - (i > x + 1 ? 1 : 0)])); R(g, Math.round(x - q + 1), Math.round(y + q * 0.6), Math.round(q * 2 - 2), 1, C[f === 1 ? 3 : 2]); }
      }, [12, 19.4, 9, 1.6]);
      for (const [f, c] of vary.glowshrooms.entries()) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 11.5, 12, 11.4, 9.6, (x, y, k) => ((x + y) & 1 && k > 0.55 ? null : `rgba(130,215,255,${f === 1 ? 0.24 : 0.17})`)); g.globalCompositeOperation = 'source-over'; }
      sprite('wetstair', 32, 42, (g) => { // cut for somebody with a great deal more leg
        R(g, 0, 6, 32, 36, PALE[1]); R(g, 0, 6, 32, 1, PALE[3]); R(g, 0, 6, 2, 36, PALE[2]); R(g, 30, 6, 2, 36, PALE[0]); R(g, 6, 2, 20, 4, PALE[1]); R(g, 6, 2, 20, 1, PALE[3]); R(g, 11, 0, 10, 2, PALE[2]); R(g, 11, 0, 10, 1, PALE[4]); // square-cut, in steps, as they like it
        R(g, 4, 10, 24, 32, '#0f0b1a'); const S = [[10, 5, 0.86], [15, 6, 0.66], [21, 8, 0.42], [29, 13, 0.12]];
        for (const [y, h, dim] of S) { const a = Math.round((41 - y) / 11), tr = Math.max(2, Math.round(h * 0.42)); for (let x = 4 + a; x < 28 - a; x++) for (let j = 0; j < h; j++) { const base = j < tr ? PALE[3] : PALE[1], shine = j < tr && low(x * 3, y * 7) > 0.56; R(g, x, y + j, 1, 1, mix(shine ? '#cfe2f6' : j === 0 ? PALE[4] : base, '#0f0b1a', dim)); } R(g, 4 + a, y + h - 1, 24 - a * 2, 1, mix(PALE[0], '#0f0b1a', Math.min(1, dim + 0.2))); }
        for (const x of [1, 29]) for (const y of [14, 24, 34]) { R(g, x, y, 2, 1, GOLD[2]); R(g, x, y + 2, 2, 1, GOLD[1]); }
      });
      sprite('trestlebare', 32, 27, (g) => { for (const x of [3, 25]) for (let k = 0; k < 12; k++) { R(g, x + 2 - (k >> 2), 13 + k, 2, 1, T[2]); R(g, x + 2 + (k >> 2), 13 + k, 2, 1, T[1]); } R(g, 0, 9, 32, 4, topT); R(g, 0, 9, 32, 1, topL); R(g, 0, 13, 32, 2, T[1]); R(g, 0, 14, 32, 1, T[0]); }); // packed up
      tile('cleanpatch', 16, 16, (g) => { blob(g, 8, 9, 7, 4.6, (x, y, k) => (k > 0.8 ? 'rgba(235,225,250,.42)' : 'rgba(30,20,50,.34)')); });
      const lay = (name, at, n = 16) => tile(name, 16, 16, (g) => { for (let k = 0; k < n; k++) { const [x, y] = at(k); R(g, x, y + 1, 2, 2, 'rgba(20,12,34,.5)'); R(g, x, y, 2, 2, ROPE3[k % 3 ? 2 : 1]); } });
      lay('ropeacross', (k) => [k, 11 + (k > 4 && k < 11 ? 1 : 0)]); lay('ropeup', (k) => [7 + (k > 3 && k < 9 ? 1 : 0), k]); lay('ropebend', (k) => (k < 9 ? [15 - k, 11] : [7, 19 - k]), 20);
      lay('ropeleftdown', (k) => (k < 8 ? [k, 11] : [7, k + 4]), 12); lay('ropedownright', (k) => (k < 4 ? [7, 15 - k] : [k + 3, 11]), 13); lay('ropeleftup', (k) => (k < 8 ? [k, 11] : [7, 18 - k]), 19); lay('ropebend2', (k) => [7, Math.min(10, k)]);
      for (const [name, both] of [['deephole', false], ['deepholerope', true]]) sprite(name, 32, 22, (g) => { // the way down to the Heart: warm, and red a long way below
        blob(g, 15.5, 12, 15.5, 9.5, (x, y, k) => (k > 0.86 ? PALE[y < 12 ? 1 : 3] : k > 0.72 ? PALE[0] : y < 7 ? '#4a1a2c' : y < 9 ? '#34101f' : k < 0.4 && y > 11 ? '#8a2434' : '#1a0812'));
        blob(g, 15.5, 15, 5, 2.6, (x, y, k) => (k < 0.5 ? '#d8503c' : '#b03038')); for (const [x, y] of [[13, 4], [18, 5], [28, 9]]) R(g, x, y, 1, 4, '#5c2438');
        for (let k = 0; k < 11; k++) R(g, 7 + (k > 5 ? 1 : 0), 5 + k, 2, 1, k % 3 ? '#8a6a52' : '#5e4438'); R(g, 6, 0, 3, 6, '#3a3444'); R(g, 6, 0, 1, 6, '#8d88a8'); R(g, 5, 0, 5, 1, '#8d88a8'); R(g, 5, 4, 5, 2, '#8a6a52'); // the old rope, and its spike
        if (both) { for (let k = 0; k < 11; k++) R(g, 23, k, 2, 1, ROPE3[k % 3 ? 2 : 1]); for (let k = 11; k < 15; k++) R(g, 23, k, 2, 1, ROPE3[0]); } // the College's
      });
      sprite('deepboard', 18, 26, (g) => { for (const x of [3, 13]) { R(g, x, 10, 2, 15, T[1]); R(g, x, 10, 1, 15, T[2]); } R(g, 0, 2, 18, 11, T[0]); R(g, 1, 3, 16, 9, topT); R(g, 1, 3, 16, 1, topL); R(g, 3, 5, 12, 2, '#8a1c2c'); R(g, 3, 8, 8, 1, '#5a2030'); R(g, 12, 8, 3, 1, '#5a2030'); R(g, 3, 10, 10, 1, '#5a2030'); }); // it says that it isn't for children
      sprite('sitstone', 28, 15, (g) => { blob(g, 13.5, 8, 12.4, 5, () => PALE[0]); blob(g, 13.5, 5.6, 12.4, 4.4, (x, y, k) => (k > 0.84 ? PALE[2] : (x * 3 + y * 7) % 19 < 1 ? PALE[2] : PALE[3])); R(g, 7, 3, 9, 1, PALE[4]); }, [14, 12, 12, 1.6]); // a good height for sitting on
      sprite('waypost', 20, 40, (g) => { // square, exact, and much too good to be down here
        R(g, 2, 34, 15, 4, PALE[1]); R(g, 2, 34, 15, 1, PALE[3]); R(g, 2, 37, 15, 1, PALE[0]); R(g, 4, 6, 11, 28, PALE[2]); R(g, 4, 6, 1, 28, PALE[4]); R(g, 13, 6, 2, 28, PALE[1]); R(g, 14, 6, 1, 28, PALE[0]); R(g, 5, 3, 9, 3, PALE[2]); R(g, 5, 3, 9, 1, PALE[4]); R(g, 7, 0, 5, 3, PALE[3]); R(g, 7, 0, 5, 1, PALE[4]);
        for (let k = 0; k < 5; k++) { R(g, 9, 7, 1, 7, GOLD[2]); for (const m of [-1, 1]) for (const a of [0.4, 0.85]) R(g, Math.round(9 + m * k * a), 13 - k, 1, 1, GOLD[a < 0.5 ? 2 : 1]); } R(g, 6, 14, 7, 1, GOLD[2]); R(g, 6, 15, 7, 1, GOLD[0]); // a fan, in gold
        for (const [y, s] of [[18, '1011011'], [20, '1101101'], [22, '0111010'], [26, '1110111'], [28, '1011010']]) [...s].forEach((b, i) => { if (b === '1') R(g, 6 + i, y, 1, 1, '#4c4468'); }); R(g, 6, 31, 7, 1, GOLD[1]);
      }, [11, 37.6, 9, 1.8]);
      moving('floorcrack', 4, 32, 30, (g, f) => { // warm, and there is a tune in it
        const pts = [[0, 26], [4, 23], [10, 25], [13, 20], [19, 23], [23, 19], [31, 21]]; for (let n = 0; n < 6; n++) { const [a, b] = pts[n], [c, d] = pts[n + 1]; for (let x = a; x <= c; x++) { const y = Math.round(b + (d - b) * (x - a) / (c - a)), w = Math.round(1.7 * Math.sin((x + 1) / 33 * 3.14)); R(g, x, y - (w >> 1) - 1, 1, 1, CAVE[1]); R(g, x, y - (w >> 1), 1, w + 1, w > 1 && f & 1 ? '#fff6cc' : '#ffd870'); } } R(g, 14, 25, 1, 3, CAVE[1]); R(g, 9, 26, 1, 2, CAVE[1]); R(g, 23, 18, 1, 2, CAVE[1]);
        const y = 11 - f * 4, x = 14 + (f & 1) * 2; if (f < 3) { R(g, x, y, 1, 5, '#ffe9a0'); R(g, x - 2, y + 4, 3, 2, '#ffe9a0'); R(g, x + 1, y, 2, 1, '#ffe9a0'); R(g, x + 2, y + 1, 1, 1, '#ffe9a0'); }
      });
      for (const c of vary.floorcrack) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; blob(g, 15.5, 22.5, 15, 6, (x, y, k) => ((x + y) & 1 && k > 0.5 ? null : 'rgba(255,196,90,.3)')); g.globalCompositeOperation = 'source-over'; }
      const ladder = (g, x, y0, y1) => { for (let y = y0 + 3; y < y1; y += 5) { R(g, x, y, 12, 2, '#8d88a8'); R(g, x, y, 12, 1, '#d6d2e4'); } for (const i of [0, 10]) { R(g, x + i, y0, 2, y1 - y0, '#6c6788'); R(g, x + i, y0, 1, y1 - y0, '#bab5cc'); } };
      sprite('ladderup', 34, 66, (g) => ladder(g, 11, 0, 62), null);
      { const g = art.ladderup.getContext('2d'); g.globalCompositeOperation = 'source-over'; for (let y = 0; y < 64; y++) { const w = 7 + y * 0.12; for (let x = Math.round(17 - w); x < 17 + w; x++) if (Math.abs(x - 17) < w - 1.5 || (x + y) & 1) R(g, x, y, 1, 1, `rgba(255,246,205,${(0.42 - y * 0.0035).toFixed(3)})`); } blob(g, 17, 62, 15.5, 3.4, (x, y, k) => (k > 0.75 && (x + y) & 1 ? null : 'rgba(255,246,205,.4)')); for (const [x, y] of [[12, 18], [22, 30], [15, 43], [20, 9], [24, 50]]) R(g, x, y, 1, 1, '#fffbe4'); } // and dust in it
      const wheel = (g) => { R(g, 13, 14, 6, 17, IRON[1]); R(g, 13, 14, 1, 17, IRON[2]); R(g, 9, 29, 14, 3, IRON[0]); R(g, 9, 29, 14, 1, IRON[2]); const C = ['#7c2440', '#b8344c', '#dc5a5c', '#f8a090']; for (let a = 0; a < 6.283; a += 0.02) for (const q of [12, 11, 10]) { const x = Math.round(15.5 + Math.cos(a) * q), y = Math.round(13 + Math.sin(a) * q); R(g, x, y, 1, 1, x + y < 22 ? C[3] : q > 11 && a > 0 && a < 2.4 ? C[0] : C[q < 11 ? 1 : 2]); } for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3; for (let q = 0; q < 10; q++) { const x = Math.round(15.5 + Math.cos(a) * q), y = Math.round(13 + Math.sin(a) * q); R(g, x, y, 2, 1, C[1]); R(g, x, y - 1, 1, 1, C[2]); } } blob(g, 15.5, 13, 3, 3, (x, y) => (x + y < 28 ? GOLD[3] : GOLD[1])); };
      sprite('sluicewheel', 32 + 2, 34, (g) => wheel(g), [17, 31.6, 11, 1.8]);
      const strand = (g, x0, y0, x1, y1, sag, w) => { for (let k = 0; k <= 30; k++) { const u = k / 30, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u + Math.sin(u * 3.14) * sag), q = Math.max(1, Math.round(w * (1 - Math.sin(u * 3.14) * 0.6))); R(g, x, y, 2, q, TAR[2]); R(g, x, y, 2, 1, TAR[4]); R(g, x, y + q, 2, 1, TAR[1]); } };
      sprite('sluicewheelstuck', 34, 36, (g) => { wheel(g); strand(g, 3, 9, 26, 5, 5, 4); strand(g, 5, 20, 28, 14, 4, 4); strand(g, 8, 3, 24, 24, 3, 3); for (const [x, y, q] of [[15, 12, 5], [6, 14, 3], [25, 19, 3.6], [15, 30, 7]]) blob(g, x, y, q, q * 0.7, (i, j, k) => (k > 0.8 && j > y ? TAR[0] : i + j < x + y - q * 0.5 ? TAR[4] : i + j < x + y + 1 ? TAR[3] : TAR[2])); for (const [x, y, n] of [[5, 16, 7], [26, 21, 8], [12, 22, 5]]) { R(g, x, y, 2, n, TAR[2]); R(g, x, y, 1, n, TAR[3]); R(g, x, y + n, 2, 1, TAR[1]); }  R(g, 2, 24, 4, 6, '#8a4a34'); R(g, 2, 28, 7, 2, '#5b3040'); R(g, 2, 24, 1, 5, '#c07850'); R(g, 22, 25, 10, 2, '#3f3650'); R(g, 24, 20, 6, 5, '#5a5072'); R(g, 24, 23, 6, 1, '#d9566a'); R(g, 24, 20, 6, 1, '#8a80a4'); }, [17, 33.6, 12, 1.8]); // and somebody's boot, and somebody's hat
      moving('drainpipe', 4, 18, 24, (g, f) => { blob(g, 8.5, 8, 7.4, 7.2, (x, y, k) => (k > 0.55 ? (x + y < 14 ? IRON[3] : x + y < 19 ? IRON[2] : IRON[0]) : y > 10 ? '#5b5284' : '#120e1e')); R(g, 6, 13, 5, 4, '#4f7a68'); R(g, 7, 17, 2, 3, '#4f7a68'); R(g, 7, 13, 1, 5, '#7fae8c'); if (f) R(g, 9, 11 + f * 3, 1, 2, '#ffb0d0'); else { R(g, 9, 13, 2, 1, '#ffb0d0'); R(g, 6, 22, 2, 1, '#ffd9e8'); R(g, 11, 22, 2, 1, '#ffd9e8'); } });
      sprite('sewergate', 20, 36, (g) => { blob(g, 9.5, 11, 9.6, 10, (x, y) => (y > 11 ? null : OLD[2])); R(g, 0, 11, 20, 24, OLD[2]); R(g, 0, 11, 1, 24, OLD[4]); blob(g, 9.5, 11, 7.6, 8, (x, y) => (y > 11 ? null : '#120e1e')); R(g, 2, 11, 16, 24, '#120e1e'); for (let x = 3; x < 18; x += 3) { const t = Math.round(11 - Math.sqrt(Math.max(0, 1 - ((x - 9.5) / 7.6) ** 2)) * 8); R(g, x, t, 1, 35 - t, '#a8a3bc'); R(g, x + 1, t, 1, 35 - t, '#565070'); } for (const y of [15, 28]) { R(g, 2, y, 16, 2, '#8d88a8'); R(g, 2, y, 16, 1, '#c8c4d6'); R(g, 2, y + 2, 16, 1, '#3a3550'); } R(g, 8, 20, 5, 5, GOLD[1]); R(g, 8, 20, 5, 1, GOLD[3]); R(g, 10, 22, 1, 2, '#3a2440'); });
      sprite('lostshelf', 32, 42, (g) => { // nothing in the City is lost. It is all here, and he knows whose it is
        R(g, 0, 0, 32, 41, T[1]); R(g, 0, 0, 32, 2, topL); R(g, 0, 0, 1, 41, T[3]); R(g, 31, 2, 1, 39, T[0]); for (const y of [3, 16, 29]) { R(g, 2, y, 28, 10, '#3f2740'); R(g, 2, y, 28, 1, '#2c1a30'); R(g, 1, y + 10, 30, 2, topT); R(g, 1, y + 10, 30, 1, topL); R(g, 1, y + 12, 30, 1, T[0]); }
        const tag = (x, y) => { R(g, x, y, 3, 2, '#fffaf0'); R(g, x + 1, y - 1, 1, 1, '#d9566a'); };
        for (const x of [3, 8]) { R(g, x, 6, 3, 6, '#8a4a34'); R(g, x, 11, 5, 2, '#5b3040'); R(g, x, 6, 1, 5, '#c07850'); } tag(5, 13); R(g, 16, 10, 11, 2, '#3f8a90'); R(g, 17, 12, 9, 1, '#2c5560'); R(g, 21, 4, 1, 6, T[3]); R(g, 22, 5, 3, 4, '#fffaf2'); R(g, 18, 6, 3, 3, '#f3b6c8'); tag(19, 13); // boots, and a boat
        R(g, 4, 21, 7, 2, '#f58aa8'); for (let x = 4; x < 11; x += 2) { R(g, x, 23, 1, 1, '#fffdf6'); if (x < 10) R(g, x + 1, 23, 1, 1, '#d8c8d0'); } R(g, 4, 24, 7, 2, '#d9668c'); tag(6, 26); R(g, 17, 20, 4, 6, 'rgba(150,220,200,1)'); R(g, 18, 18, 2, 2, '#c08c58'); R(g, 18, 21, 2, 4, '#fff6e0'); R(g, 17, 20, 1, 6, '#e0fff4'); tag(18, 26); blob(g, 26, 23.4, 2.6, 2.6, (x, y, k) => (k > 0.5 ? GOLD[2] : '#fff8e4')); tag(25, 26); // teeth, a letter, a watch
        blob(g, 7, 35, 3.6, 3.4, (x, y) => (x + y < 41 ? '#e8b8a0' : '#b87860')); R(g, 5, 32, 1, 1, '#3a2040'); R(g, 8, 32, 1, 1, '#3a2040'); tag(5, 39); R(g, 14, 32, 7, 7, '#5a72c0'); R(g, 14, 32, 7, 1, '#a0b4f0'); R(g, 16, 34, 3, 3, '#ffd95e'); tag(16, 39); R(g, 24, 34, 5, 5, '#c0566e'); R(g, 25, 31, 1, 3, '#c0566e'); R(g, 27, 32, 1, 2, '#c0566e'); tag(25, 39);
      });
      moving('stove', 2, 24, 50, (g, f) => { R(g, 14, 0, 4, 24, IRON[1]); R(g, 14, 0, 1, 24, IRON[3]); R(g, 13, 8, 6, 2, IRON[0]); R(g, 3, 22, 18, 3, IRON[2]); R(g, 3, 22, 18, 1, IRON[3]); R(g, 4, 25, 16, 19, IRON[1]); R(g, 4, 25, 1, 19, IRON[2]); R(g, 18, 25, 2, 19, IRON[0]); for (const x of [4, 17]) R(g, x, 44, 3, 4, IRON[0]); R(g, 7, 29, 10, 9, IRON[0]); R(g, 8, 30, 8, 7, f ? '#ff9a3c' : '#f0803c'); R(g, 9, 32 + f, 3, 5 - f, '#ffd870'); R(g, 13, 33 - f, 2, 4 + f, '#ffd870'); for (const x of [10, 13]) R(g, x, 29, 1, 9, IRON[0]); R(g, 6, 17, 8, 5, '#c0566e'); R(g, 6, 17, 8, 1, '#f0a0ac'); R(g, 4, 18, 2, 2, '#c0566e'); R(g, 8, 15, 4, 2, '#8e3a54'); }, [13, 47.4, 10, 1.8]);
      sprite('armchair', 28, 30, (g) => { // sat in every night for a very long time
        const C = ['#4a5a3a', '#6d8250', '#93a868', '#bccc8c']; blob(g, 13.5, 9, 10, 8.4, (x, y) => (x + y < 18 ? C[3] : C[2])); R(g, 4, 9, 20, 14, C[1]); R(g, 6, 8, 15, 10, C[2]); for (const [x, y] of [[9, 8], [14, 7], [18, 9], [11, 12], [16, 12]]) R(g, x, y, 1, 1, C[0]); R(g, 6, 17, 15, 5, C[3]); R(g, 6, 21, 15, 2, C[1]); R(g, 15, 17, 6, 4, '#c0566e'); R(g, 15, 17, 6, 1, '#f0a0ac'); // a patch
        for (const x of [1, 21]) { blob(g, x + 2.5, 14, 3.4, 3, () => C[3]); R(g, x, 14, 6, 11, C[1]); R(g, x, 14, 1, 11, C[2]); R(g, x + 5, 14, 1, 11, C[0]); } R(g, 1, 24, 26, 2, C[0]); R(g, 3, 26, 2, 2, T[1]); R(g, 22, 26, 2, 2, T[0]);
      }, [15, 27.6, 12.5, 1.8]);
      moving('tortoisebox', 2, 28, 22, (g, f) => { // do not wake it. It has only just gone off
        R(g, 1, 9, 25, 11, T[2]); blob(g, 13.5, 9, 12.4, 3, (x, y) => (rnd2(x, y) > 0.5 ? '#f0cb63' : '#dcae4a')); blob(g, 14, 7 - f, 7.4, 5.4, (x, y, k) => (k > 0.86 ? '#4a5a34' : (x + 60) % 5 === 0 || (y + 60) % 4 === 0 ? '#5f7440' : x + y < 17 - f ? '#b4c06c' : '#8c9c50')); blob(g, 5, 9, 2.8, 2, () => '#a8a868'); R(g, 4, 9, 2, 1, '#4a4a34');
        R(g, 1, 11, 25, 9, T[2]); R(g, 1, 11, 25, 1, topL); R(g, 1, 15, 25, 1, T[0]); R(g, 1, 19, 25, 1, T[0]); for (const x of [1, 24]) { R(g, x, 10, 2, 10, T[3]); } for (const [x, y] of [[4, 10], [20, 9], [23, 12], [9, 11]]) R(g, x, y, 3, 1, '#f0cb63'); R(g, 10, 13, 8, 5, '#fffaf0'); R(g, 11, 14, 6, 1, '#8a6a80'); R(g, 11, 16, 4, 1, '#8a6a80');
      }, [15, 19.6, 13, 1.8]);

      // up top
      tile('grate', 16, 16, (g) => { R(g, 1, 3, 14, 11, IRON[0]); R(g, 1, 3, 14, 1, IRON[2]); R(g, 1, 3, 1, 11, IRON[2]); for (let x = 3; x < 14; x += 2) { R(g, x, 5, 1, 7, '#100c1a'); } R(g, 2, 8, 12, 1, IRON[1]); R(g, 1, 14, 14, 1, 'rgba(40,38,92,.3)'); });
      sprite('strawbox', 28, 22, (g) => { // DO NOT
        R(g, 1, 9, 25, 11, T[2]); blob(g, 13.5, 8, 12, 3.6, (x, y) => (rnd2(x, y) > 0.5 ? '#f0cb63' : '#dcae4a')); for (const [x, y] of [[6, 5], [12, 4], [18, 5], [22, 6]]) R(g, x, y, 4, 1, '#f8dc88');
        R(g, 1, 11, 25, 9, T[2]); R(g, 1, 11, 25, 1, topL); R(g, 1, 15, 25, 1, T[0]); R(g, 1, 19, 25, 1, T[0]); for (const x of [1, 24]) R(g, x, 10, 2, 10, T[3]); for (const [x, y] of [[4, 10], [20, 9], [23, 12], [9, 11]]) R(g, x, y, 3, 1, '#f0cb63'); R(g, 10, 13, 8, 5, '#fffaf0'); R(g, 11, 14, 6, 1, '#8a6a80'); R(g, 11, 16, 4, 1, '#8a6a80');
      }, [15, 19.6, 13, 1.8]);
      sprite('armchairnew', 28, 30, (g) => { g.drawImage(art.armchair, 0, 0); R(g, 8, 15, 12, 6, '#3a3258'); R(g, 8, 15, 12, 1, '#5a5080'); R(g, 8, 20, 12, 1, '#241e3a'); blob(g, 13.6, 17.8, 2.8, 1.8, (x, y) => (y < 17.5 ? '#b4c06c' : '#8c9c50')); R(g, 17, 17, 1, 1, '#b4c06c'); R(g, 12, 19, 1, 1, '#8c9c50'); R(g, 15, 19, 1, 1, '#8c9c50'); }); // a dark cushion, with a tortoise on it
      sprite('snowtortoise', 22, 16, (g) => { blob(g, 10, 7.6, 7.4, 5.2, (x, y, k) => (k > 0.82 ? '#b4c3e2' : (x + 60) % 4 === 0 || (y + 60) % 4 === 0 ? '#d4def0' : '#ffffff')); blob(g, 18, 9, 2.6, 2.4, (x, y) => (y < 9 ? '#ffffff' : '#d4def0')); R(g, 18, 8, 1, 1, '#2a1a30'); for (const x of [5, 13]) R(g, x, 12, 3, 2, '#d4def0'); }, [11, 13.8, 8, 1.6]);
      sprite('mugstall', 32, 42, (g) => { // candles, and mugs that say so
        for (const x of [1, 29]) { R(g, x, 6, 2, 34, T[2]); R(g, x, 6, 1, 34, T[3]); } for (let x = 0; x < 32; x++) { const st = (x >> 2) & 1, h = 9 + ((x & 3) === 0 || (x & 3) === 3 ? 0 : 1); R(g, x, 1, 1, h, st ? '#fffaf2' : '#3f62b4'); R(g, x, h, 1, 1, st ? '#d2bcc4' : '#2c4488'); } R(g, 0, 0, 32, 1, '#8aa4e4');
        R(g, 3, 12, 26, 9, '#fffaf2'); R(g, 3, 20, 26, 1, '#c8b8c8'); write(g, 'THE UK', 5, 14, '#c03048');
        R(g, 0, 28, 32, 12, T[2]); R(g, 0, 26, 32, 3, topT); R(g, 0, 26, 32, 1, topL); R(g, 0, 29, 32, 1, T[0]); for (let x = 3; x < 32; x += 7) R(g, x, 30, 1, 10, T[1]); R(g, 0, 39, 32, 1, T[0]);
        for (const [x, c] of [[2, '#fffaf2'], [8, '#d9485a'], [14, '#fffaf2']]) { R(g, x, 22, 4, 5, c); R(g, x + 4, 23, 1, 3, c); R(g, x, 26, 4, 1, mix(c, '#4a2a5a', 0.4)); R(g, x + 1, 24, 2, 1, c === '#fffaf2' ? '#3f62b4' : '#fffaf2'); } for (const [x, h, c] of [[21, 5, '#f3b6c8'], [24, 7, '#fff0c8'], [28, 4, '#b8d6ee']]) { R(g, x, 27 - h, 2, h, c); R(g, x, 25 - h, 1, 1, '#ffb050'); R(g, x, 26 - h, 1, 1, '#5b3844'); }
      });
      tile('hanglamps', 16, 34, (g) => { twist2(g, 4, 0, 9); twist2(g, 12, 0, 17); lampAt(g, 4, 9, -1); const P = ['#8a3a7a', '#d870a8', '#ffc4dc']; blob(g, 12, 22, 3.4, 4.6, (x, y) => (x + y < 33 ? P[2] : x < 13 ? P[1] : P[0])); R(g, 11, 17, 3, 1, GOLD[1]); R(g, 11, 27, 3, 1, GOLD[1]); R(g, 12, 28, 1, 3, GOLD[2]); }); selout(art.hanglamps);
      vary.potplant = [['#c4685a', '#e89a80', '#8e3e48'], ['#3f8a90', '#8fd4d0', '#2c5560'], ['#e2b04a', '#fbe08a', '#a06a34']].map((C, n) => [sprite('', 24, 34, (g, r) => { R(g, 6, 21, 12, 3, C[1]); R(g, 7, 24, 10, 7, C[0]); R(g, 7, 24, 1, 7, C[1]); R(g, 15, 24, 2, 7, C[2]); R(g, 7, 31, 10, 1, C[2]);
        if (n === 0) foliage(g, r, [[7, 16, 4.5], [16, 16, 4.5], [11.5, 10, 6]]); else if (n === 1) for (const [dx, h] of [[-8, 13], [-4, 18], [0, 20], [4, 17], [8, 12]]) for (let k = 0; k < h; k++) { const x = Math.round(11 + dx * Math.pow(k / h, 1.4)), y = 21 - k + Math.round(Math.pow(k / h, 3) * Math.abs(dx) * 0.7); R(g, x, y, k > h - 4 ? 1 : 2, 1, PAL.leaf[k % 5 === 4 ? 4 : dx > 0 ? 2 : 3]); } else { for (const [x, y] of [[6, 12], [11, 6], [16, 11]]) { R(g, x, y, 1, 22 - y, PAL.leaf[1]); blob(g, x, y, 3.4, 3.4, (i, j, k) => (k < 0.2 ? '#8a5a24' : i + j < x + y ? '#fff0f6' : '#f0a4c8')); } blob(g, 8, 18, 3, 2, () => PAL.leaf[3]); blob(g, 15, 18, 3, 2, () => PAL.leaf[2]); } }, [13, 31.4, 8, 1.6])]);
      art.potplant = vary.potplant[0][0];
    }

    // Conjuration's four. Small, bad-tempered and not people. Each looks left, and a second picture is for close to.
    {
      const eyes = (g, x, y, cross) => { for (const i of [0, 7]) { R(g, x + i, y, 4, 4, '#ffffff'); R(g, x + i, y + 1, 2, 3, '#2a1838'); R(g, x + i, y + 1, 1, 1, '#ffffff'); } R(g, x - 1, y - (cross ? 0 : 1), 4, 1, '#2a1838'); R(g, x + 8, y - (cross ? 0 : 1), 4, 1, '#2a1838'); if (cross) { R(g, x + 2, y + 1, 2, 1, '#2a1838'); R(g, x + 7, y + 1, 2, 1, '#2a1838'); } };
      const mouth = (g, x, y, near, dark, tongue) => { if (near) { blob(g, x, y, 4.5, 3.6, () => dark); R(g, x - 2, y + 1, 4, 2, tongue); } else { R(g, x - 3, y, 6, 1, dark); R(g, x - 4, y + 1, 1, 1, dark); } };
      const FI = ['#a83028', '#e8542e', '#ff8a3c', '#ffc04a', '#fff0a0'], WA = ['#2a5aa8', '#3f86d0', '#66b5ec', '#a4dcfa', '#f0fcff'], ST = ['#4f4a68', '#6f6a88', '#918ca8', '#b5b0c4', '#dedae4'], AI = ['#8fa8c8', '#b4cbe0', '#d2e4f0', '#ecf6fa', '#ffffff'];
      const ember = (g, near) => { // a flame that has been told no
        const dx = near ? -6 : 0, tongues = [[24, 24, 14, 38, -3], [13, 30, 7, 22, -5], [35, 30, 7, 24, 4], [20, 22, 7, 34, 2], [30, 24, 7, 32, -1]];
        for (const [lvl, grow] of [[1, 1], [2, 0.82], [3, 0.6]]) for (const [cx, , wide, tall, lean] of tongues) for (let k = 0; k < tall * grow; k++) { const u = k / (tall * grow), q = wide * grow * Math.sqrt(Math.max(0, 1 - u)) * (u < 0.12 ? 0.55 + u * 3 : u < 0.25 ? 0.95 : 1); R(g, Math.round(cx + dx * u + lean * u * u * 2 + Math.sin(k * 0.45 + cx) * 1.2 * u - q), 54 - k, Math.max(1, Math.round(q * 2)), 1, FI[lvl]); }
        blob(g, 24 + dx * 0.3, 47, 9, 7, () => FI[4]); R(g, 13, 53, 23, 1, FI[1]); R(g, 16, 54, 17, 1, FI[1]); for (const [x, y] of [[8, 20], [40, 16], [31, 6], [15, 10]]) R(g, x + dx, y, 2, 2, FI[3]);
        eyes(g, 16 + dx * 0.6 | 0, 35, near); mouth(g, 22 + dx * 0.6 | 0, 45, near, FI[0], FI[2]);
      };
      const puddle = (g, near) => { // it stood up
        const dx = near ? -5 : 0; blob(g, 25, 52, 22, 4.6, (x, y, k) => (k > 0.8 ? WA[1] : k > 0.55 ? WA[3] : WA[2]));
        for (let y = 12; y < 52; y++) { const u = (y - 12) / 40, q = (near ? 6 : 7) + u * 8 + Math.sin(y * 0.38) * 1.3 - (y < 17 ? (17 - y) * 1.3 : 0), cx = 25 + dx * (1 - u) + Math.sin(y * 0.16) * 2; for (let x = -Math.round(q); x <= q; x++) R(g, Math.round(cx) + x, y, 1, 1, pick4(WA, 2.2 - (x / q) * 1.15 + ((x + y * 2) % 11 === 0 ? 0.8 : 0))); }
        blob(g, 25 + dx, 13, 5, 4.6, (x, y) => (x + y < 37 + dx ? WA[4] : WA[2])); R(g, 27 + dx, 6, 2, 4, WA[2]); R(g, 28 + dx, 4, 1, 2, WA[3]);
        for (const [x, y, q] of [[7, 30, 2.4], [43, 24, 2], [41, 38, 2.6], [10, 18, 1.6]]) blob(g, x + dx, y, q, q * 1.2, (i, j) => (i + j < x + dx + y ? WA[4] : WA[2])); for (const [x, y] of [[21, 24], [30, 41], [20, 45]]) { R(g, x, y, 2, 2, WA[3]); R(g, x, y, 1, 1, WA[4]); }
        eyes(g, 17 + dx * 0.7 | 0, 25, near); mouth(g, 23 + dx * 0.6 | 0, 36, near, WA[0], WA[3]);
      };
      const pebble = (g, near) => { // a heap that has decided
        const dx = near ? -5 : 0, rock = (cx, cy, rx, ry, k0) => blob(g, cx, cy, rx, ry, (x, y, k) => (k > 0.88 && y > cy ? ST[0] : pick4(ST, 2.5 - ((x - cx) / rx) * 0.95 - ((y - cy) / ry) * 1.25 + (rnd2(x >> 1, y + k0) > 0.86 ? -0.8 : 0))));
        rock(15, 51, 6.5, 5, 1); rock(35, 51, 6.5, 5, 2); rock(25, 40, 16, 12, 3); rock(24 + dx, 23, 12.5, 10.5, 4); rock(near ? 3 : 6, near ? 33 : 42, 5.5, 5, 5); rock(near ? 40 : 45, near ? 30 : 42, 5.5, 5, 6);
        for (const [x, y] of [[33, 34], [34, 35], [35, 37], [34, 39], [17, 44], [18, 45], [20, 46]]) R(g, x, y, 1, 2, ST[0]); blob(g, 31 + dx, 14, 5, 2.4, () => PAL.leaf[3]); R(g, 28 + dx, 13, 5, 1, PAL.leaf[4]); R(g, 34, 31, 5, 2, PAL.leaf[2]);
        eyes(g, 15 + dx, 20, near); mouth(g, 21 + dx, 29, near, '#2f2a48', ST[1]);
      };
      const draught = (g, near) => { // somebody left a door open, and this came in
        const dx = near ? -6 : 0; for (let y = 6; y < 55; y++) { const u = (y - 6) / 49, q = (19 * (1 - u) ** 0.8 + 2.4) * (y < 12 ? Math.sqrt((y - 5) / 7) : 1), cx = 25 + dx * (1 - u) + Math.sin(y * 0.24) * 3; for (let x = -Math.round(q); x <= q; x++) { const w = (y + Math.round((x / q) * 4 + Math.sqrt(Math.max(0, 1 - (x / q) ** 2)) * 5)) % 8; if (w === 7 && Math.abs(x) > q * 0.35) continue; R(g, Math.round(cx) + x, y, 1, 1, AI[w < 1 ? 4 : w < 3 ? 3 : w < 5 ? 2 : x > q * 0.4 ? 0 : 1]); } }
        for (const [x, y, c] of [[5, 38, '#d98a3e'], [42, 30, '#b5633a'], [38, 46, '#e6b04e'], [9, 50, '#9a9a48']]) { R(g, x, y, 3, 2, c); R(g, x + 2, y - 1, 1, 1, c); } R(g, 43, 14, 5, 6, PAPER[2]); R(g, 44, 16, 3, 1, '#8a6ac0'); R(g, 44, 18, 2, 1, '#8a6ac0'); // somebody's chit
        eyes(g, 15 + dx, 17, near); mouth(g, 21 + dx, 27, near, '#5a7098', AI[2]);
      };
      const clog = (g, near) => { // it was only ever sugar, until it had company
        const dx = near ? -6 : 0, lump = (cx, cy, rx, ry) => blob(g, cx, cy, rx, ry, (x, y, k) => (k > 0.9 && y > cy ? TAR[0] : pick4(TAR, 2.5 - ((x - cx) / rx) * 0.9 - ((y - cy) / ry) * 1.2 + ((x * 2 + y * 3) % 17 === 0 ? 0.9 : 0))));
        lump(25, 50, 22, 6); lump(12, 42, 9, 9); lump(38, 42, 9, 9); lump(25 + dx * 0.4, 36, 16, 15); lump(24 + dx, 21, 13, 11);
        for (const [x, y, n] of [[7, 46, 6], [41, 45, 7], [15 + dx, 28, 6], [33 + dx, 27, 8]]) { R(g, x, y, 3, n, TAR[2]); R(g, x, y, 1, n, TAR[3]); R(g, x, y + n, 3, 1, TAR[1]); }
        const boot = (x, y, m) => { R(g, x, y, 5, 7, '#6e4034'); R(g, x, y, 1, 7, '#a87050'); R(g, m > 0 ? x : x - 4, y + 5, 9, 4, '#6e4034'); R(g, m > 0 ? x : x - 4, y + 8, 9, 1, '#3a2034'); R(g, x, y, 5, 1, '#d29a5c'); }; if (near) { boot(1, 24, -1 + 2); boot(41, 28, 1); } else { boot(4, 33, 1); boot(41, 31, 1); }
        for (const [x, y] of [[33, 46], [16, 49]]) { R(g, x, y - 7, 1, 7, '#d8d2da'); R(g, x + 1, y - 7, 1, 7, '#8f88a0'); blob(g, x + 0.5, y - 9, 2, 2.6, (i) => (i < x + 1 ? '#fbf8fc' : '#b5aec0')); } // spoons
        { const X = 24 + dx, H = ['#3a3464', '#57508c', '#8a82c0']; blob(g, X + 1, 12, 11, 2.6, () => H[0]); blob(g, X + 1, 11, 11, 2.2, () => H[1]); R(g, X - 5, 1, 12, 10, H[1]); R(g, X - 5, 1, 2, 10, H[2]); R(g, X + 5, 1, 2, 10, H[0]); R(g, X - 5, 8, 12, 2, '#e2b04a'); R(g, X - 5, 0, 12, 1, H[2]); } // somebody's good hat
        eyes(g, 15 + dx, 18, near); mouth(g, 21 + dx, 29, near, TAR[0], TAR[3]);
      };
      for (const [name, fn, wide] of [['clog', clog, 21], ['ember', ember, 15], ['puddle', puddle, 21], ['pebble', pebble, 19], ['draught', draught, 9]]) { sprite(name, 50, 58, (g) => fn(g, false), [26, 55, wide, 2.2]); sprite(name + 'lunge', 58, 58, (g) => { g.translate(8, 0); fn(g, true); g.translate(-8, 0); }, [34, 55, wide, 2.2]); }
    }
    if (DEEP_ART) DEEP_ART.build({ R, blob, poly, mix, tones, rnd2, clamp, pick4, sprite, tile, moving, foliage, art, vary, cvs, wob, patch, grain, MOVES, LONG, OUT, PAL, BONE, SHADOW });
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

  /** Markings that give off a little light: a haze round every pixel of that colour, on the skin and off it. */
  function aura(c, ink, haze) {
    const g = c.getContext('2d'), w = c.width, a = g.getImageData(0, 0, w, c.height).data, [r0, g0, b0] = rgb(ink), [hr, hg, hb] = rgb(haze), lit = [];
    for (let i = 0; i < a.length; i += 4) if (a[i + 3] && a[i] === r0 && a[i + 1] === g0 && a[i + 2] === b0) lit.push([(i / 4) % w, Math.floor(i / 4 / w)]);
    for (const [x, y] of lit) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) R(g, x + i, y + j, 1, 1, `rgba(${hr},${hg},${hb},.3)`);
    for (const [x, y] of lit) R(g, x, y, 1, 1, ink);
  }
  const BONE = ['#8f7c78', '#c4b398', '#ebdfc2', '#fffaee'], GOLD = '#e9c65c', SILK = ['#1a1524', '#2b2539', '#463d5e', '#71668f'];
  /**
   * The party's own things, over the ordinary figure. Each is a field of the
   * look: club, bandage, glasses, parasol, mould, hunch, cloak, rig, tattoo,
   * horns, hooves. What they are comes from the player sheets.
   */
  function PARTY(g, q) {
    const { sp, dir, side, flip, K, H, T, dm, bx, bw, by, hx, hy, ox, bp, tall, ink } = q, C = sp.cloak && tones(sp.cloak), foot = by + tall;
    const femur = (x, top, bot) => { // the thigh bone of something large
      R(g, x, top, 3, bot - top, BONE[2]); R(g, x, top, 1, bot - top, BONE[3]); R(g, x + 2, top, 1, bot - top, BONE[1]);
      R(g, x - 2, top - 3, 3, 4, BONE[2]); R(g, x + 2, top - 3, 3, 4, BONE[1]); R(g, x - 2, top - 3, 2, 1, BONE[3]); R(g, x + 2, top - 3, 2, 1, BONE[2]); R(g, x + 1, top - 2, 1, 1, BONE[0]); R(g, x - 1, bot, 5, 2, BONE[1]); R(g, x + 1, bot + 1, 1, 1, BONE[0]);
    };
    const canopy = (cx, cy, rx, ry, under) => { // black, open, and always about to drip
      blob(g, cx, cy, rx, ry, (x, y, k) => { const a = Math.atan2((y - cy) / ry, (x - cx) / rx), rib = Math.abs(((a / 0.785 + 8.5) % 1) - 0.5); return k > 0.86 ? (y < cy ? SILK[3] : SILK[2]) : k > 0.03 && rib < 0.08 + 0.05 / Math.sqrt(k) ? SILK[under ? 1 : 0] : under ? (x + y < cx + cy ? '#5a5074' : SILK[2]) : x + y < cx + cy - rx * 0.5 ? SILK[2] : SILK[1]; });
      R(g, Math.round(cx), Math.round(cy), 1, 1, SILK[3]);
      for (const [i, n] of [[-0.75, 2], [-0.3, 3], [0.2, 2], [0.7, 3]]) R(g, Math.round(cx + i * rx), Math.round(cy + ry * Math.sqrt(1 - i * i)), 1, n, SILK[2]);
    };
    return {
      behind() {
        if (sp.parasol && dir === 0) { canopy(ox + 11, hy + 1, 11, 8.6, true); R(g, bx + bw + 1, by - 2, 1, 7, '#5a4a52'); }
        if (sp.parasol && side) canopy(ox + (flip ? 14 : 1), hy, 8, 9, true);
        if (C && dir === 0) for (let j = 0; j < tall - 1; j++) { const o = j > 4 ? 3 : 2; R(g, bx - o, by + j, bw + o * 2, 1, C[j < 2 ? 2 : 1]); }
        if (C && dir === 0) for (let x = bx - 3; x < bx + bw + 3; x += 2) R(g, x, by + tall - 1, 1, 1, C[3]);
        if (sp.club && dir === 3) femur(bx - 6, hy, by + 9);
        if (sp.hooves && side) bp(-2, dm.body - 2, 3, 2, H[1]); // a tail
      },
      onBody() {
        if (sp.club) { // leather, buckled, with runes the College cut in it
          for (const y of [2, 5]) R(g, bx + (y > 3 ? 1 : 0), by + y, bw - (y > 3 ? 2 : 0), 1, T[1]);
          R(g, bx, by + dm.body - 3, bw, 2, mix(sp.top, '#3a2030', 0.55)); R(g, bx, by + dm.body - 1, bw, 2, T[1]); for (let x = bx + 1; x < bx + bw; x += 3) R(g, x, by + dm.body, 1, 2, T[0]);
          if (dir === 0) { R(g, bx + 5, by + dm.body - 3, 2, 2, GOLD); for (const [i, j] of [[3, 3], [4, 4], [6, 3], [7, 4], [8, 3]]) R(g, bx + i, by + j, 1, 1, '#6fb4e8'); }
          if (dir === 3) for (const [i, j] of [[4, 3], [5, 4], [6, 3], [7, 4]]) R(g, bx + i, by + j, 1, 1, '#6fb4e8');
          if (!side) { for (const [x, c] of [[bx - 3, 3], [bx + bw - 1, 2]]) { R(g, x, by, 4, 3, T[c]); R(g, x, by + 2, 4, 1, T[1]); } }
          else { bp(3, 0, 5, 3, T[3]); bp(3, 2, 5, 1, T[1]); }
          if (dir === 0) { const x = bx + bw + 2; femur(x, hy + 1, by + 11); R(g, x - 1, by + 8, 4, 2, K[2]); R(g, x - 1, by + 9, 4, 1, K[1]); }
        }
        if (sp.bandage) { // leaves, and a clean strip over them
          const x = dir === 0 ? bx - 3 : dir === 3 ? bx + bw : flip ? ox + 7 : ox + 7, w = side ? 2 : 3; R(g, x, by + 5, w, 3, '#f6efe0'); R(g, x, by + 7, w, 1, '#d2c4c0'); R(g, x + 1, by + 4, w - 1, 1, PAL.leaf[3]); R(g, x, by + 6, 1, 1, PAL.leaf[2]);
        }
        if (sp.mould) { // a long dress: lace at the neck and hem, torn, and going black in spots
          const wide = side ? 9 : 12, x0 = ox + 8 - (wide >> 1);
          for (let j = dm.body - 1; j < tall; j++) { const n = Math.min(wide, bw + (j - dm.body + 2) * 2), x = ox + 8 - (n >> 1); R(g, x, by + j, n, 1, T[2]); R(g, x, by + j, 1, 1, T[3]); R(g, x + n - 2, by + j, 2, 1, T[1]); if (j > dm.body) R(g, x + (n >> 1) - 1, by + j, 1, 1, T[1]); }
          for (let x = x0; x < x0 + wide; x += 2) R(g, x, foot - 1, 1, 1, '#fffdf6'); g.clearRect(x0 + (side ? 6 : 8), foot - 2, 1, 2); g.clearRect(x0 + 2, foot - 1, 1, 1);
          R(g, bx + 1, by, bw - 2, 1, '#fffdf6'); R(g, bx, by + dm.body - 2, bw, 1, T[1]);
          for (const [i, j, c] of [[4, 2, 1], [0, 6, 0], [1, 6, 1], [5, 8, 0], [-1, 8, 1]]) if (!side || i < 5) R(g, bx + i, by + j, 1, 1, c ? '#8f8690' : '#4a4350');
        }
        if (sp.parasol && dir === 0) R(g, bx + bw, by + 4, 2, 2, K[2]);
        if (sp.hunch) { // a cultist's robe, gone at the edges
          if (side) { bp(-2, -1, 5, 5, T[2]); bp(-2, -1, 4, 1, T[3]); bp(-3, 1, 1, 4, T[1]); } else { R(g, bx - 1, by - 1, bw + 2, 3, T[2]); R(g, bx, by - 2, bw, 1, T[3]); }
          for (const [i, j, c] of [[1, 5, 1], [2, 6, 1], [6, 4, 0], [7, 5, 1], [3, 9, 1], [6, 10, 0]]) if (i < bw) R(g, bx + i, by + j, 1, 2, T[c]);
          R(g, bx + (side ? 2 : 6), by + 7, 3, 2, mix(sp.top, '#a08a6c', 0.5)); R(g, bx, by + dm.body - 2, bw, 1, '#a8916c'); // a patch, and rope for a belt
          for (let x = bx - 2; x < bx + bw + 2; x++) { const n = Math.floor(rnd2(x - bx + 9, 5) * 3.4); if (n) g.clearRect(x, foot - n, 1, n); }
        }
        if (sp.glasses) { // robes: a stole down the front, and a cloak with Penny's runes along the hem
          if (dir === 0) { for (const x of [bx + 1, bx + bw - 3]) { R(g, x, by, 2, tall - 1, '#e8dcc0'); R(g, x + 1, by, 1, tall - 1, '#c8b8a4'); R(g, x, by + tall - 3, 2, 1, GOLD); } R(g, bx, by + dm.body - 2, bw, 1, GOLD); }
          if (dir === 3 || side) { if (side) bp(-1, 1, 3, tall - 2, T[1]); for (let x = 0; x < (side ? 3 : bw); x += 2) bp(side ? x - 1 : x, tall - 3, 1, 1, '#8fd0ff'); }
        }
        if (sp.tattoo) { // cropped top, shorts, and the Forest's marks on the rest
          const M = tones(mix(sp.skin, '#1c1420', 0.12)), S = tones(sp.legs); R(g, bx, by + 2, bw, 2, M[2]); R(g, bx + bw - 1, by + 2, 1, 2, M[1]); R(g, bx, by + 4, bw, 1, S[2]); R(g, bx, by + 5, bw, 1, S[1]);
          if (dir === 0) for (const [i, j] of [[1, 2], [2, 3], [4, 2], [-2, 3], [-1, 2], [bw, 3], [bw + 1, 2], [1, 6], [4, 6]]) R(g, bx + i, by + j, 1, 1, ink);
          if (side) for (const [i, j] of [[3, 2], [1, 3], [2, 6]]) bp(i, j, 1, 1, ink);
        }
        if (sp.hooves) for (const [i, j] of [[0, 0], [bw - 1, 1]]) R(g, bx + i - (i ? -1 : 1), by + dm.body + j, 1, 2, tones(sp.hair)[i ? 1 : 2]); // shaggy at the knee
        if (C && dir === 3) { for (let j = 0; j < tall - 1; j++) { const o = j > 3 ? 2 : 1; R(g, bx - o, by + j, bw + o * 2, 1, C[2]); R(g, bx - o, by + j, 1, 1, C[3]); R(g, bx + bw + o - 2, by + j, 2, 1, C[1]); } for (let x = bx - 2; x < bx + bw + 2; x += 2) R(g, x, by + tall - 1, 1, 1, C[3]); for (const [i, j] of [[0, 6], [4, 7]]) R(g, bx + i, by + j, 1, 1, '#d8b49a'); }
      },
      beforeHead() {
        if (C && side) { bp(-2, 0, 3, tall - 2, C[2]); bp(-3, 3, 2, tall - 4, C[1]); bp(-3, tall - 1, 1, 1, C[3]); bp(-1, tall - 2, 1, 1, C[3]); }
        if (C) { if (side) bp(-2, -2, 4, 3, C[3]); else R(g, hx + (dir ? 1 : 0), by - 1, dir ? 8 : 10, 2, C[dir ? 3 : 2]); } // the hood, down
        if (sp.rig) {
          const P = '#5d5f74', V = '#9be88a';
          if (dir === 3) { bp(1, 0, 4, 6, P); bp(1, 0, 4, 1, '#8a8ca4'); bp(2, 1, 2, 4, V); bp(2, 1, 1, 3, '#e2ffd0'); bp(2, 0, 2, 1, GOLD); R(g, bx, by + 1, 1, 5, '#8a8ca4'); R(g, bx + bw - 1, by + 1, 1, 5, '#7a7c92'); }
          if (side) { bp(-5, 0, 3, 6, P); bp(-5, 0, 3, 1, GOLD); bp(-5, 1, 1, 4, V); bp(-4, 1, 1, 3, '#e2ffd0'); bp(-2, 1, 5, 1, '#8a8ca4'); bp(3, 1, 1, 3, '#8a8ca4'); bp(4, 3, 2, 1, GOLD); }
          if (dir === 0) { for (const x of [bx, bx + bw - 1]) R(g, x, by, 1, 4, '#8a8ca4'); R(g, bx + bw - 1, by + 4, 1, 1, GOLD); R(g, bx, by + 4, 1, 1, GOLD); }
        }
        if (sp.club && side) for (let i = 0; i < 18; i++) { const x = bw + 1 - i, y = 6 - Math.round(i * 0.55); bp(x, y, 1, 3, BONE[2]); bp(x, y, 1, 1, BONE[3]); bp(x, y + 2, 1, 1, BONE[1]); if (i === 17) { bp(x - 2, y - 2, 4, 4, BONE[2]); bp(x - 2, y - 2, 3, 1, BONE[3]); bp(x - 1, y + 2, 4, 3, BONE[1]); } if (i === 1) bp(x - 1, y, 2, 3, K[2]); }
      },
      onHead(hp) {
        if (sp.glasses && dir !== 3) {
          if (side) { hp(4, 6, 2, 1, GOLD); hp(6, 5, 3, 1, GOLD); hp(6, 6, 1, 2, GOLD); hp(8, 6, 1, 2, '#bfe8f8'); hp(7, 8, 2, 1, GOLD); hp(9, 4, 1, 2, '#6fd8f0'); }
          else { for (const x of [2, 6]) { hp(x, 5, 2, 1, GOLD); hp(x, 8, 2, 1, GOLD); } hp(2, 6, 1, 2, '#d8f4fc'); hp(7, 6, 1, 2, '#d8f4fc'); hp(4, 6, 2, 1, GOLD); hp(8, 4, 1, 2, '#6fd8f0'); hp(8, 6, 1, 1, GOLD); } // a spare lens, slid up
        }
        if (sp.tattoo && dir !== 3) for (const [i, j] of side ? [[5, 8]] : [[4, 5], [2, 8]]) hp(i, j, 1, 1, ink);
        if (sp.tattoo && !q.shut) { if (side) hp(8, 6, 1, 1, '#fff4ea'); else if (!dir) { hp(2, 6, 1, 1, '#fff4ea'); hp(7, 6, 1, 1, '#fff4ea'); } }
        if (sp.horns) {
          if (side) { hp(4, -2, 2, 3, BONE[1]); hp(3, -3, 2, 2, BONE[2]); hp(1, -3, 2, 1, BONE[2]); hp(3, 5, 3, 2, K[2]); hp(1, 6, 3, 2, K[1]); }
          else { hp(1, -2, 2, 3, BONE[2]); hp(0, -4, 2, 2, BONE[3]); hp(7, -2, 2, 3, BONE[1]); hp(8, -4, 2, 2, BONE[2]); hp(-2, 5, 2, 2, K[2]); hp(-3, 6, 1, 2, K[1]); hp(10, 5, 2, 2, K[1]); hp(12, 6, 1, 2, K[1]); }
        }
        if (sp.dog) { // floppy ears, a muzzle, and a cap on backwards
          const F = ['#8a5230', '#c98838', '#edb650', '#ffe09a'], C = tones('#2fa39a');
          hp(1, -1, 8, 2, C[2]); hp(0, 1, 10, 2, C[2]); hp(1, -1, 4, 1, C[3]); hp(9, 0, 1, 3, C[1]); if (dir === 3) hp(2, 3, 6, 1, C[0]); if (side) hp(-3, 2, 4, 1, C[1]);
          if (side) { hp(2, 3, 3, 7, F[1]); hp(2, 3, 1, 6, F[2]); hp(3, 9, 2, 1, F[0]); hp(8, 6, 5, 3, F[3]); hp(8, 8, 5, 1, F[2]); hp(12, 6, 1, 1, '#241c30'); hp(9, 9, 3, 1, '#8a4a38'); }
          else { hp(-2, 3, 3, 7, F[1]); hp(-2, 3, 1, 6, F[2]); hp(9, 3, 3, 7, F[0]); hp(9, 3, 2, 6, F[1]); if (!dir) { hp(3, 6, 4, 4, F[3]); hp(4, 6, 2, 1, '#241c30'); hp(4, 9, 2, 1, '#8a4a38'); } }
        }
        if (sp.eagle) { // a beak, and the striped cloth that goes with being a god
          const N = ['#2f7fa8', '#ffd45a'], O = ['#b8541e', '#ffb23c'];
          for (let j = 0; j < 9; j++) { const c = N[j & 1]; if (side) hp(0, j, 4, 1, c); else { hp(-2, j + 1, 2, 1, c); hp(10, j + 1, 2, 1, c); if (dir === 3) hp(0, j, 10, 1, c); } }
          hp(1, -1, 8, 2, N[1]); hp(4, -2, 2, 1, '#c2303a');
          if (side) { hp(9, 5, 3, 2, O[1]); hp(11, 7, 1, 2, O[0]); hp(7, 5, 1, 2, '#ff8a2c'); } else if (!dir) { hp(4, 6, 2, 2, O[1]); hp(4, 8, 2, 1, O[0]); }
        }
        if (sp.hunch && dir === 3) { hp(2, 8, 6, 1, K[1]); hp(1, 9, 8, 1, T[1]); hp(1, 7, 1, 1, K[1]); hp(8, 7, 1, 1, K[1]); } // where the neck would be, if he stood up
        if (sp.parasol && dir === 3) canopy(ox + 6, hy + 3, 10.5, 8.6);
      },
    };
  }

  /** A suit of armour that walks about. There is nobody in it: the visor is dark all the way back. */
  function drawArmour(g, ox, oy, sp, dir, f) {
    const M = ['#474c66', ...tones(sp.top).slice(1)], side = dir === 1 || dir === 2, flip = dir === 2, dip = f ? 1 : 0, by = oy + 9 + dip, hy = by - 11, P = (i, j, w, n, c) => R(g, flip ? ox + 16 - i - w : ox + i, j, w, n, c), RED = tones(sp.plume || '#c2404a');
    for (const [x, up, k] of side ? [[f === 1 ? 8 : 6, f === 2, 1], [f === 1 ? 5 : f ? 8 : 6, 0, 2]] : [[3, f === 1, 2], [9, f === 2, 1]]) { const n = up ? 1 : 0; P(x, oy + 17, 4, 5 - n, M[k]); P(x, oy + 17, 1, 5 - n, M[k + 1 > 3 ? 3 : k + 1]); P(x, oy + 19, 4, 1, M[0]); P(x - (side ? 0 : 0), oy + 21 - n, side ? 5 : 4, 2, M[k]); P(x, oy + 21 - n, 3, 1, M[3]); }
    const x0 = side ? 4 : 3, w = side ? 8 : 10; P(x0, by, w, 6, M[2]); P(x0, by, w, 1, M[3]); P(x0, by + 1, 2, 4, M[3]); P(x0 + w - 2, by + 1, 2, 5, M[1]); P(x0 + 1, by + 6, w - 2, 2, M[1]); P(x0 + 1, by + 6, w - 2, 1, M[0]); if (dir === 0) { P(7, by + 1, 2, 5, M[3]); P(9, by + 1, 1, 5, M[0]); } if (dir === 3) for (const j of [2, 4]) P(5, by + j, 6, 1, M[1]);
    const arm = (x, sw, k) => { P(x, by + 1, 3, 6 + sw, M[k]); P(x, by + 4, 3, 1, M[0]); P(x, by + 7 + sw, 3, 2, M[k + 1 > 3 ? 3 : k + 1]); }; if (side) arm(7 + (f === 1 ? -2 : f ? 2 : 0), 0, 2); else { arm(0, f === 1 ? 1 : 0, 2); arm(13, f === 2 ? 1 : 0, 1); }
    for (const [x, k] of side ? [[6, 3]] : [[-1, 3], [12, 2]]) { P(x, by - 1, 5, 3, M[k]); P(x, by + 1, 5, 1, M[1]); }
    P(3, hy + 1, 10, 9, M[2]); P(4, hy, 8, 1, M[3]); P(3, hy + 2, 2, 5, M[3]); P(11, hy + 1, 2, 9, M[1]); P(4, hy + 10, 8, 1, M[0]); // the helm
    if (dir === 0) { P(4, hy + 4, 8, 2, '#120e1c'); P(7, hy + 3, 2, 7, M[3]); P(9, hy + 6, 1, 4, M[1]); for (const x of [5, 10]) for (const j of [7, 9]) P(x, hy + j, 1, 1, '#120e1c'); } else if (side) { P(7, hy + 4, 7, 2, '#120e1c'); P(12, hy + 6, 2, 3, M[2]); P(13, hy + 6, 1, 2, M[3]); for (const j of [7, 9]) P(10, hy + j, 1, 1, '#120e1c'); } else P(7, hy + 1, 1, 9, M[1]);
    if (side) { P(3, hy - 3, 6, 3, RED[2]); P(3, hy - 3, 5, 1, RED[3]); P(1, hy - 2, 3, 5, RED[1]); } else { P(6, hy - 4, 4, 5, RED[2]); P(6, hy - 4, 2, 4, RED[3]); if (dir === 3) P(7, hy, 3, 6, RED[1]); }
  }
  /** A blob in a hat, smoking. No legs and no hurry: it leans, and the rest of it follows. */
  function drawBlob(g, ox, oy, sp, dir, f, shut) {
    const B = [mix(sp.skin, '#1f4a5a', 0.55), mix(sp.skin, '#2a6a5a', 0.28), sp.skin, mix(sp.skin, '#f4ffc8', 0.5)], side = dir === 1 || dir === 2, m = dir === 2 ? -1 : 1, wide = [0, 1.2, -0.6][f], tall = [0, -1.4, 0.8][f], cx = ox + 7.5, cy = oy + 13 - tall / 2;
    blob(g, cx, oy + 20, 8.4 + wide, 3.2, (x, y, k) => (y > oy + 21 ? B[0] : x < cx - 3 ? B[2] : B[1])); blob(g, cx + (side ? m : 0), cy, 6.6 + wide / 2, 9.6 + tall / 2, (x, y, k) => (k > 0.8 && x > cx ? B[0] : x > cx + 2.5 ? B[1] : (x - cx + 3) ** 2 / 4 + (y - cy + 5) ** 2 / 6 < 1 ? B[3] : B[2]));
    for (const [i, j] of [[-3, 6], [2, 3], [4, 8], [-5, 9]]) { R(g, Math.round(cx + i), Math.round(cy + j), 1, 1, B[3]); R(g, Math.round(cx + i) + 1, Math.round(cy + j) + 1, 1, 1, B[1]); } // things in suspension
    const y0 = Math.round(cy - 3), eye = (x) => { if (shut) R(g, x, y0 + 1, 2, 1, B[0]); else { R(g, x, y0, 2, 3, '#fffdf0'); R(g, x + (side ? (m > 0 ? 1 : 0) : 0), y0 + 1, 1, 2, '#2a2438'); } };
    if (dir === 0) { eye(ox + 4); eye(ox + 10); R(g, ox + 6, y0 + 5, 4, 1, B[0]); } else if (side) { eye(m > 0 ? ox + 11 : ox + 3); R(g, m > 0 ? ox + 10 : ox + 3, y0 + 5, 3, 1, B[0]); }
    if (dir !== 3) { const x = side ? (m > 0 ? ox + 13 : ox - 1) : ox + 10; R(g, x, y0 + 5, 3, 1, '#fffaf0'); R(g, side && m < 0 ? x - 1 : x + 3, y0 + 5, 1, 1, '#ff8a3c'); const e = side && m < 0 ? x - 1 : x + 3; R(g, e, y0 + 2, 1, 2, '#c8c4d4'); R(g, e + 1, y0, 1, 2, '#d8d4e2'); R(g, e, y0 - 3, 1, 2, '#e4e0ea'); }
    fedora(sp, (i, j, w, n, c) => R(g, ox + 3 + (side ? m : 0) + (dir === 2 ? 10 - i - w : i), Math.round(cy - 13) + j, w, n, c));
  }
  /** Pinched at the crown, down at the front, a band round it. P draws from the corner of a head ten across. */
  function fedora(sp, P) { const B = tones(sp.hatCol || '#5a5060'); P(1, 0, 8, 4, B[2]); P(1, -1, 3, 1, B[3]); P(6, -1, 3, 1, B[2]); P(4, 0, 2, 1, B[0]); P(1, 0, 3, 2, B[3]); P(8, 0, 1, 4, B[1]); P(1, 3, 8, 1, '#2a2030'); P(-2, 4, 14, 1, B[3]); P(-1, 5, 13, 1, B[1]); }

  // ------------------------------------------------------------ making somebody
  // What the character creator can ask for. A body is a few places in these
  // lists, kept in saves and sent to other players, so a list only ever grows
  // at the end. Looks change nothing in the rules. Race still sets the size,
  // the ears, the wings and the skins on offer; everything else is for everybody.
  const FACES = 12; // eyes, nose and freckles: the first six are the ones the six colours used to come with
  const FIGURES = { // across the front, across the side, and whether there is a belly
    s: [[4, 4], [6, 5], [8, 6], [10, 8], [10, 9, 1]], m: [[4, 4], [6, 5], [8, 6], [10, 8], [10, 9, 1]], d: [[6, 5], [8, 6], [10, 8], [12, 9], [12, 10, 1]],
  }, STOOD = { s: 1, m: 1, d: 2 }; // the notch each size was drawn at before there were notches
  const BODY = {
    build: 5,
    skin: {
      human: ['#5a3328', '#7a4a34', '#97603f', '#b57c52', '#cf9a6e', '#e3ae84', '#f0bd92', '#fbdcc0'],
      munchkin: ['#5e372c', '#7f4e38', '#a0683f', '#bd8358', '#d69f76', '#e8b186', '#f3bf94', '#fddcc4'],
      highelf: ['#54362e', '#80543c', '#a87650', '#c8986a', '#dcb48a', '#eecaa4', '#fbe3c8', '#f4e6dc'],
      fey: ['#5a3328', '#8a5a3e', '#b98a5e', '#f6d6b4', '#a8cf9a', '#8cbcc8', '#e8b0c4', '#b8a4d8'],
      drau: ['#3c3654', '#565078', '#6f6a8c', '#7f74b4', '#9a8fc9', '#b4b0d4', '#8fa0bc', '#c8b8dc'],
      dwarf: ['#553024', '#7a4a32', '#9c6440', '#b87c50', '#cf9468', '#e2a878', '#f0c09a', '#a89488'],
    },
    face: FACES,
    hair: [['none', 'None'], ['short', 'Short'], ['swept', 'Swept over'], ['tuft', 'Tuft'], ['leafy', 'Leafy'], ['bob', 'Bob'], ['long', 'Long'], ['waves', 'Waves'], ['bun', 'Bun'], ['tail', 'Ponytail'], ['plait', 'Plait'], ['bunches', 'Bunches'], ['curls', 'Curls'], ['cloud', 'Cloud'], ['locs', 'Locs'], ['rows', 'Cornrows'], ['crest', 'Crest']].map(([id, name]) => ({ id, name })),
    beard: [['none', 'None'], ['full', 'Full'], ['stubble', 'Stubble'], ['tache', 'Moustache'], ['goatee', 'Goatee'], ['trim', 'Trimmed'], ['burns', 'Side whiskers'], ['long', 'Long'], ['plaits', 'Plaited']].map(([id, name]) => ({ id, name })),
    tint: [['Brown', '#7a4a2c'], ['Ginger', '#d2502f'], ['Straw', '#f2dc84'], ['Mint', '#6fd3a4'], ['Moonlight', '#f1ecff'], ['Chestnut', '#a5622f'], ['Soot', '#383044'], ['Bark', '#4e3230'], ['Auburn', '#8a3530'], ['Slate', '#9694a6'], ['Rose', '#ee8cb8'], ['Sky', '#5f9ee0'], ['Violet', '#8a68c8'], ['Marigold', '#eca436']].map(([name, hex]) => ({ name, hex })),
    // and: the colour of whatever is worn with it
    cloth: [['Candyfloss', '#ff7ab8', '#5a74c8'], ['Mint', '#7fe0b0', '#c8584a'], ['Butter', '#ffd166', '#54469a'], ['Sky', '#7fc0ee', '#e8862e'], ['Marmalade', '#e8862e', '#3f7f8a'], ['Lilac', '#b79cf0', '#e2b04a'], ['Brick', '#c2452f', '#e8c878'], ['Moss', '#5f8f4a', '#d86a4a'], ['Ink', '#3f5fa8', '#ffd166'], ['Cream', '#efe4cc', '#c2452f'], ['Plum', '#7a4a86', '#7fe0b0'], ['Leather', '#9a6a42', '#5f8f4a']].map(([name, hex, and]) => ({ name, hex, and })),
    worn: [['none', 'Nothing'], ['cap', 'Cap'], ['straw', 'Straw hat'], ['pointed', 'Pointed hat'], ['fedora', 'Felt hat'], ['woolly', 'Woolly hat'], ['kerchief', 'Kerchief'], ['flowers', 'Flowers'], ['specs', 'Glasses'], ['scarf', 'Scarf']].map(([id, name]) => ({ id, name })),
  };
  const COVERS = { cap: 1, straw: 1, pointed: 1, fedora: 1, woolly: 1, kerchief: 1 }; // hats that sit where the top of the hair would be
  const dim = (c) => { const [r, g, b] = rgb(c); return r * 0.3 + g * 0.59 + b * 0.11 < 112; };
  const raceOf = (id) => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(RACE_LOOK, id) ? id : 'human');
  const notch = (v, n, or) => (Number.isInteger(v) && v >= 0 && v < n ? v : or);
  /** The body of somebody who only ever chose a race and was given a colour. */
  function bodyFor(raceId, kit) {
    const id = raceOf(raceId), L = RACE_LOOK[id], k = notch(kit % KITS.length, KITS.length, 0), tint = BODY.tint.findIndex((t) => t.hex === L.hair);
    return { build: STOOD[L.size], face: k, skin: BODY.skin[id].indexOf(L.skin), hair: BODY.hair.findIndex((h) => h.id === L.cut), beard: L.beard ? 1 : 0, tint, cloth: k, worn: 0 };
  }
  const plain = new Map(), made = new Map(), SHELF = 96;
  /** Keep the newest n, so that trying everything on does not fill the memory. */
  function shelve(map, key, v, n) { map.set(key, v); if (map.size > n) map.delete(map.keys().next().value); return v; }
  /** The look of a made body. Anything missing or out of range is what bodyFor would say: bodies arrive from other people's games. */
  function heroLook(raceId, body, shades) {
    const id = raceOf(raceId), b = body && typeof body === 'object' ? body : {};
    if (!plain.has(id)) plain.set(id, bodyFor(id, 0));
    const d = plain.get(id), skins = BODY.skin[id], build = notch(b.build, BODY.build, d.build), skin = notch(b.skin, skins.length, d.skin), hair = notch(b.hair, BODY.hair.length, d.hair), beard = notch(b.beard, BODY.beard.length, d.beard), tint = notch(b.tint, BODY.tint.length, d.tint), cloth = notch(b.cloth, BODY.cloth.length, d.cloth), worn = notch(b.worn, BODY.worn.length, 0), face = notch(b.face, FACES, d.face), dark = shades ? 1 : 0;
    const key = `${id}/${build}/${skin}/${hair}/${beard}/${tint}/${cloth}/${worn}/${face}/${dark}`;
    if (made.has(key)) return made.get(key);
    const L = RACE_LOOK[id], C = BODY.cloth[cloth], w = BODY.worn[worn].id, col = BODY.tint[tint].hex, cut = BODY.hair[hair].id, chin = BODY.beard[beard].id;
    const sp = { size: L.size, skin: skins[skin], hair: col, cut: cut === 'none' ? 'bald' : cut, top: C.hex, legs: '#4a4270', face: L.skin + L.hair + KITS[face % KITS.length] + (face < KITS.length ? '' : face), trim: C.and };
    if (L.ears) sp.ears = true;
    if (L.wings) sp.wings = true;
    if (shades) sp.shades = true;
    if (build !== STOOD[L.size]) { sp.fig = FIGURES[L.size][build]; sp.bulk = build - STOOD[L.size]; }
    if (chin !== 'none') { sp.beard = col; if (chin !== 'full') sp.chin = chin; }
    if (w === 'specs') sp.specs = !shades; // sunglasses go on instead
    else if (w === 'scarf') sp.scarf = C.and;
    else if (w !== 'none') { sp.hat = w; sp.hatCol = C.and; if (COVERS[w]) sp.capped = true; }
    return shelve(made, key, sp, SHELF);
  }

  // Hair on the figure, over the plain head. Places are counted on the ten by
  // ten of the head, facing right; hp turns them over for left. behind is drawn
  // before the body, over after the head. q.cap is the first row not under a hat.
  const curly = (i, j) => ((i * 5 + j * 3 + 70) % 7 < 2 ? 0.8 : (i * 3 + j * 5 + 60) % 6 < 2 ? -0.8 : 0);
  /** A round mass of curls, leaving the face clear if asked. */
  function bush(q, cx, cy, rx, ry, to = 99, face) {
    for (let j = Math.max(q.cap, Math.ceil(cy - ry)); j <= Math.min(to, cy + ry); j++) for (let i = Math.ceil(cx - rx); i <= cx + rx; i++) {
      const u = (i - cx) / rx, v = (j - cy) / ry; if (u * u + v * v > 1 || (face && i > 4 && j > 3)) continue;
      q.hp(i, j, 1, 1, pick4(q.H, 2.3 - u * 0.8 - v * 0.7 + curly(i, j)));
    }
  }
  const curlsAt = (big) => ({
    behind(q) { if (!q.dir) bush(q, 4.5, 3 - big, 6.4 + big * 1.3, 5.8 + big * 1.2, 8); },
    over(q) { if (q.dir === 3) bush(q, 4.5, 3.2 - big, 6.4 + big * 1.3, 6 + big * 1.2); else if (q.side) bush(q, 3.4 - big * 0.2, 3 - big, 5.8 + big * 1.3, 5.8 + big * 1.2, 8, true); else bush(q, 4.5, 0.8 - big * 1.4, 5.6 + big, 2.7 + big, 2); },
  });
  const wave = [0, 1, 1, 0];
  const HAIR = {
    bob: {
      behind({ hp, H, dir }) { if (!dir) { hp(-1, 4, 2, 6, H[2]); hp(9, 4, 2, 6, H[1]); } },
      over({ hp, H, dir, side }) {
        if (side) { hp(-1, 3, 4, 6, H[2]); hp(-1, 3, 1, 6, H[1]); hp(3, 6, 1, 3, H[2]); hp(0, 9, 4, 1, H[1]); hp(1, 4, 1, 4, H[3]); }
        else if (dir) { hp(-1, 4, 12, 5, H[2]); hp(8, 4, 3, 5, H[1]); hp(0, 9, 10, 1, H[1]); hp(1, 4, 1, 4, H[3]); }
        else { hp(0, 5, 1, 5, H[2]); hp(9, 5, 1, 5, H[1]); hp(-1, 5, 1, 3, H[3]); }
      },
    },
    waves: {
      behind({ hp, H, dir }) { if (!dir) for (let j = 4; j < 15; j++) { const o = wave[j & 3]; hp(-1 - o, j, 3, 1, H[2]); hp(-1 - o, j, 1, 1, H[3]); hp(8 + o, j, 3, 1, H[1]); } },
      over({ hp, H, dir, side }) {
        if (side) for (let j = 4; j < 15; j++) { const o = wave[j & 3]; hp(-o, j, j > 6 ? 4 : 3, 1, H[2]); hp(-o, j, 1, 1, H[1]); hp(2 - o, j, 1, 1, H[3]); }
        else if (dir) for (let j = 4; j < 16; j++) { const o = wave[j & 3], n = j > 14 ? 2 : 0; hp(n - o, j, 10 + (o - n) * 2, 1, H[2]); hp(8 + o - n, j, 2, 1, H[1]); for (const i of [2, 5]) hp(i + o, j, 1, 1, H[i < 3 ? 3 : 1]); }
      },
    },
    tail: {
      behind({ hp, H, dir, cap }) { if (!dir) { if (cap < 0) { hp(3, -2, 5, 3, H[2]); hp(3, -2, 2, 1, H[3]); } hp(10, 5, 2, 6, H[1]); hp(10, 11, 1, 1, H[1]); } },
      over({ hp, H, dir, side, cap, sp }) {
        const d = cap < 0 ? 0 : 4;
        if (side) { hp(-2, d, 2, 3, H[2]); hp(-4, d + 1, 3, 7, H[2]); hp(-4, d + 2, 1, 6, H[1]); hp(-3, d + 1, 1, 5, H[3]); hp(-4, d + 8, 2, 1, H[1]); hp(0, d, 1, 3, sp.trim); }
        else if (dir) { hp(2, d + 2, 6, 8, H[1]); hp(3, d + 2, 4, 9, H[2]); hp(4, d + 3, 1, 7, H[3]); hp(4, d + 11, 2, 1, H[1]); hp(3, d + 1, 4, 1, sp.trim); }
      },
    },
    plait: {
      over({ hp, H, dir, side, tall, sp }) {
        const n = Math.min(4, (tall + 1) >> 1), x = side ? -1 : dir ? 3 : 7, w = dir === 3 ? 4 : 3, y = side || dir ? 6 : 8;
        for (let i = 0; i < n; i++) { const o = dir === 3 ? 0 : i & 1; hp(x + o, y + i * 2, w, 2, H[i & 1 ? 1 : 2]); hp(x + o, y + i * 2, w - 2, 1, H[3]); hp(x + o + w - 1, y + i * 2 + 1, 1, 1, H[0]); }
        hp(x + 1, y + n * 2, w - 1, 1, sp.trim); hp(x + 1, y + n * 2 + 1, w - 2, 1, H[1]);
      },
    },
    bunches: {
      over({ hp, H, side, sp }) {
        if (side) { hp(0, 4, 4, 1, sp.trim); hp(0, 5, 4, 5, H[2]); hp(0, 5, 1, 5, H[1]); hp(2, 5, 1, 4, H[3]); hp(1, 10, 2, 2, H[1]); return; }
        for (const m of [0, 1]) { const p = (i, j, w, n, c) => hp(m ? 10 - i - w : i, j, w, n, c); p(-1, 3, 1, 2, sp.trim); p(-4, 3, 3, 6, H[m ? 1 : 2]); p(-4, 4, 1, 4, H[m ? 1 : 3]); p(-3, 2, 2, 1, H[2]); p(-4, 9, 2, 2, H[1]); }
      },
    },
    curls: curlsAt(0),
    cloud: curlsAt(1.5),
    locs: {
      behind({ hp, H, dir }) { if (!dir) for (const [i, n, t] of [[-2, 8, 2], [0, 10, 1], [8, 10, 2], [10, 8, 1]]) { hp(i, 4, 2, n, H[t]); hp(i, 4, 1, n - 1, H[t + 1]); for (let j = 6; j < n + 3; j += 3) hp(i, j, 2, 1, H[t - 1]); } },
      over({ hp, H, dir, side, cap }) {
        for (let i = side ? -1 : dir ? -1 : 1; i < (side ? 4 : dir ? 11 : 9); i += 2) {
          if (cap < 0) hp(i + (dir ? 1 : 0), dir ? 0 : 1, 1, 3, H[1]);
          if (!dir) continue;
          const n = 9 + ((i * 3 + 9) % 4), y = side && i > 1 ? 5 : 3; hp(i, y, 2, n, H[2]); hp(i + 1, y, 1, n, H[1]); hp(i, y, 1, 2, H[3]); for (let j = y + 3 + (i & 2) / 2; j < y + n; j += 3) hp(i, j, 2, 1, H[1]); hp(i + 1, y + 1, 1, n - 2, H[0]);
        }
      },
    },
    rows: {
      over({ hp, H, dir, side, sp }) {
        if (side) { for (const [j, i, w] of [[0, 3, 5], [2, 1, 7], [4, 0, 5], [6, 0, 3]]) hp(i, j, w, 1, H[2]); for (const i of [-1, 1]) { hp(i, 7, 1, 5, H[2]); hp(i, 12, 1, 1, sp.trim); } }
        else if (dir) for (let i = 0; i < 10; i += 2) { hp(i, i % 8 ? 0 : 2, 1, 11 - (i % 8 ? 0 : 2), H[2]); hp(i, 11, 1, 1, sp.trim); }
        else for (let i = 1; i < 10; i += 2) hp(i, i === 9 ? 2 : 0, 1, i === 9 ? 3 : i % 4 === 3 ? 4 : 5, H[2]);
      },
    },
    crest: {
      over({ hp, H, dir, side, cap }) {
        const up = cap < 0;
        if (side) { if (up) [-1, -3, -2, -4, -3, -5, -3, -4, -2].forEach((t, i) => { hp(i, t, 1, 2 - t + (i ? 0 : 3), H[2]); hp(i, t, 1, 2, H[3]); hp(i, 1, 1, 1, H[1]); }); hp(-1, up ? 0 : 4, 2, up ? 6 : 3, H[1]); }
        else if (dir) { hp(3, up ? -3 : 4, 4, up ? 11 : 4, H[2]); hp(6, up ? -3 : 4, 1, up ? 11 : 4, H[1]); if (up) { hp(3, -3, 1, 9, H[3]); hp(4, -5, 2, 2, H[2]); } }
        else if (up) { hp(3, -3, 4, 6, H[2]); hp(4, -5, 2, 2, H[3]); hp(3, -3, 1, 5, H[3]); hp(6, -2, 1, 5, H[1]); hp(4, 3, 2, 1, H[1]); }
      },
    },
  };
  /** Whiskers other than the full beard, on the figure. */
  function whiskers(sp, dir, hp, B, tall) {
    const side = dir !== 0, c = sp.chin, thin = mix(sp.skin, sp.beard, 0.42);
    if (c === 'stubble') { if (side) { hp(5, 8, 4, 1, thin); hp(4, 9, 5, 1, thin); hp(8, 8, 2, 1, sp.skin); } else { hp(1, 8, 1, 1, thin); hp(8, 8, 1, 1, thin); hp(2, 9, 6, 1, thin); } }
    if (c === 'burns') { if (side) { hp(3, 6, 2, 4, B[2]); hp(5, 8, 1, 2, B[1]); } else { hp(0, 6, 1, 3, B[2]); hp(1, 7, 1, 3, B[2]); hp(9, 6, 1, 3, B[1]); hp(8, 7, 1, 3, B[1]); } }
    if (c === 'trim') { if (side) { hp(4, 7, 1, 2, B[2]); hp(4, 9, 6, 1, B[2]); hp(5, 10, 4, 1, B[1]); hp(7, 8, 3, 1, B[2]); } else { hp(1, 7, 1, 2, B[2]); hp(8, 7, 1, 2, B[1]); hp(2, 9, 6, 1, B[2]); hp(3, 10, 4, 1, B[1]); hp(3, 8, 4, 1, B[2]); } }
    if (c === 'tache' || c === 'goatee') { if (side) { hp(7, 8, 3, 1, B[2]); hp(6, 9, 1, 1, B[1]); } else { hp(3, 8, 4, 1, B[2]); hp(2, 9, 1, 1, B[2]); hp(7, 9, 1, 1, B[1]); } }
    if (c === 'goatee') { if (side) { hp(8, 9, 2, 3, B[2]); hp(8, 11, 1, 1, B[1]); } else { hp(4, 10, 2, 2, B[2]); hp(5, 10, 1, 2, B[1]); } }
    if (c === 'long' || c === 'plaits') {
      const n = Math.min(c === 'long' ? 8 : 6, tall - 1);
      if (side) { hp(4, 8, 6, 2, B[2]); hp(7, 8, 3, 1, B[3]); hp(4, 9, 1, 1, B[1]); } else { hp(0, 7, 1, 2, B[2]); hp(9, 7, 1, 2, B[1]); hp(0, 8, 10, 2, B[2]); hp(3, 8, 4, 1, B[3]); hp(4, 9, 2, 1, mix(sp.skin, '#b0403a', 0.5)); }
      if (c === 'long') for (let j = 0; j < n; j++) { const w = Math.max(2, (side ? 5 : 8) - Math.floor((j * (side ? 3 : 6)) / n)), x = side ? 5 + (j > 3 ? 1 : 0) : 5 - (w >> 1); hp(x, 10 + j, w, 1, j === n - 1 ? B[1] : B[2]); hp(x + w - 1, 10 + j, 1, 1, B[1]); if (w > 4 || side) hp(x + 1, 10 + j, 1, 1, B[3]); }
      else { hp(side ? 5 : 1, 10, side ? 4 : 8, 1, B[1]); for (const x of side ? [6] : [2, 6]) for (let j = 0; j < n; j++) { hp(x, 10 + j, 2, 1, B[j & 1 ? 1 : 2]); if (j === n - 2) hp(x, 10 + j, 2, 1, GOLD); if (j & 1) hp(x, 10 + j, 1, 1, B[2]); } }
    }
  }
  const POSY = ['#ff8ab0', '#ffe07a', '#fffaf0', '#9ac0f8'];
  /** The hats that only the creator has, on the figure. */
  function hats(sp, dir, hp) {
    const side = dir === 1 || dir === 2, B = tones(sp.hatCol);
    if (sp.hat === 'woolly') { hp(1, -1, 8, 1, B[2]); hp(0, 0, 10, 2, B[2]); hp(2, -1, 3, 1, B[3]); hp(1, 0, 2, 2, B[3]); hp(8, 0, 2, 2, B[1]); for (let i = -1; i < 11; i++) hp(i, 2, 1, 2, B[i & 1 ? 3 : 1]); hp(3, -4, 4, 3, '#fbf3df'); hp(6, -3, 1, 2, '#dccdc8'); }
    if (sp.hat === 'kerchief') {
      hp(1, -1, 8, 1, B[2]); hp(0, 0, 10, 3, B[2]); hp(2, -1, 3, 1, B[3]); hp(1, 0, 1, 2, B[3]); hp(9, 1, 1, 2, B[1]); hp(0, 3, 10, 1, B[1]);
      for (const [i, j] of [[3, 1], [6, 0], [7, 2], [1, 2], [5, 2]]) hp(i, j, 1, 1, '#fffaf0');
      if (side) { hp(-2, 3, 3, 2, B[2]); hp(-2, 5, 1, 3, B[1]); hp(0, 5, 1, 2, B[2]); } if (dir === 3) { hp(2, 3, 6, 2, B[2]); hp(4, 3, 2, 2, B[0]); hp(3, 5, 1, 3, B[2]); hp(6, 5, 1, 2, B[1]); }
    }
    if (sp.hat === 'flowers') { hp(0, 3, 10, 1, PAL.leaf[1]); for (let n = 0; n < 5; n++) { const i = n * 2, j = n & 1 ? 1 : 2; hp(i, j, 2, 2, POSY[(n + (side ? 1 : 0)) % 4]); hp(i + 1, j + 1, 1, 1, n % 4 === 1 ? '#e8963c' : '#ffd166'); } }
  }

  // The same again for the 48 by 48 face. P has the brush, the tones, where the
  // face is, lit (light from the upper left), and cap (hair over the skull down
  // to a line). behind goes under the shoulders, front over the face.
  const ringlets = (P, grow, r) => {
    const { g, H, cy, rx, ry, lit } = P, low = cy + 7, ok = (y) => y >= P.brim && y <= low, tone = (x, y, k) => (ok(y) ? lit(H, x, y, k, 2 + curly(x >> 1, y >> 1) * 0.8) : null);
    blob(g, 24, cy - 3, rx + grow, ry + grow * 0.7, tone); for (let i = 0; i < 18; i++) { const a = (i / 9) * Math.PI; blob(g, 24 + Math.cos(a) * (rx + grow - 0.5), cy - 3 + Math.sin(a) * (ry + grow * 0.7 - 0.5), r, r, (x, y) => (ok(y) ? pick4(H, (x + y < 24 + cy ? 2.6 : 1.4) + curly(x >> 1, y >> 1) * 0.6) : null)); }
  };
  const parted = (P, low) => P.cap((x) => (Math.abs(x - 24) > P.side ? P.cy + low : P.cy - 12 + Math.abs(x - 24) * 0.75), (x, y, k) => (x === 24 ? P.K[1] : (x + (y >> 1)) % 5 === 0 ? P.H[1] : P.lit(P.H, x, y, k, 2.4)));
  const strand = (g, H, x, y, n, t) => { for (let j = 0; j < n && y + j < 48; j++) { const k = (j + x) % 5 === 0 ? 1 : 0; R(g, x, y + j, 3, 1, H[t - k]); R(g, x, y + j, 1, 1, H[Math.min(3, t + 1 - k)]); R(g, x + 2, y + j, 1, 1, H[Math.max(0, t - 1 - k)]); } };
  const LOCKS = {
    bob: {
      behind({ g, H, cy, rx, lit }) { blob(g, 24, cy + 1, rx + 4, 15, (x, y, k) => (y > cy + 12 ? null : lit(H, x, y, k, 1.7))); },
      front({ cap, cy, side }) { cap((x) => (Math.abs(x - 24) > side ? cy + 12 : cy - 6)); },
    },
    waves: {
      behind({ g, H, cy, rx, lit }) { blob(g, 24, cy - 2, rx + 3, 14, (x, y, k) => lit(H, x, y, k, 1.8)); for (let y = cy - 2; y < 47; y++) { const w = rx + 3.4 + Math.sin(y * 0.75) * 1.7; for (let x = Math.round(24 - w); x <= 24 + w; x++) R(g, x, y, 1, 1, (x + Math.round(Math.sin(y * 0.75) * 2)) % 5 === 0 ? H[1] : lit(H, x, y, 0, 1.9)); } },
      front({ cap, cy, side, H, lit }) { cap((x) => (Math.abs(x - 24) > side ? cy + 9 : cy - 11 + Math.abs(x - 19) * 0.55), (x, y, k) => ((x + Math.round(Math.sin(y * 0.75) * 2)) % 6 === 0 ? H[1] : lit(H, x, y, k, 2.4))); },
    },
    tail: {
      behind({ g, H, cy, rx, lit, sp, brim }) { const x0 = 24 + rx, d = brim > 0 ? 8 : 0; blob(g, x0 + 4, cy + 4 + d / 2, 4.6, 13, (x, y, k) => (y > 47 ? null : (x + (y >> 2)) % 4 === 0 ? H[1] : pick4(H, x < x0 + 4 ? 2.6 : 1.5))); if (!d) blob(g, x0 - 1, cy - 9, 5, 4.4, (x, y, k) => lit(H, x, y, k, 2.8)); R(g, Math.round(x0 + 1), cy - 6 + d, 5, 2, sp.trim); },
      front({ cap, cy, side, H, lit }) { cap((x) => (Math.abs(x - 24) > side ? cy + 1 : cy - 10 + Math.abs(x - 24) * 0.25), (x, y, k) => ((x * 2 + y * 3) % 9 === 0 ? H[1] : lit(H, x, y, k, 2.4))); },
    },
    plait: {
      front(P) { const { g, H, cy, rx, sp } = P; parted(P, 6); const x0 = Math.round(24 + rx - 1); let y = cy + 8, n = 0; for (; y < 42; y += 4, n++) blob(g, x0 + (n & 1 ? 1 : -1), y, 3.8, 2.9, (x, j) => (x + j < x0 + y - 1 ? H[3] : x + j > x0 + y + 2 ? H[1] : H[2])); R(g, x0 - 2, y - 1, 5, 2, sp.trim); blob(g, x0, y + 3, 2.4, 3, (x, j) => (j > 47 ? null : H[x < x0 ? 2 : 1])); },
    },
    bunches: {
      behind({ g, H, cy, rx, sp }) { for (const m of [-1, 1]) { const x0 = 24 + m * (rx + 5.5); blob(g, x0, cy + 5, 4.8, 10, (x, y, k) => (x < 0 || x > 47 ? null : (x + (y >> 2)) % 4 === 0 ? H[1] : pick4(H, (m < 0 ? 2.6 : 1.7) + (x < x0 ? 0.4 : -0.4)))); R(g, Math.round(24 + m * (rx + 3)) - 1, cy - 5, 3, 4, sp.trim); } },
      front(P) { parted(P, 1); },
    },
    curls: {
      behind(P) { ringlets(P, 2.4, 3.2); },
      front(P) { const { g, H, cy, cap, side, lit } = P; cap((x) => (Math.abs(x - 24) > side ? cy + 4 : cy - 8), (x, y, k) => lit(H, x, y, k, 2.2 + curly(x >> 1, y >> 1) * 0.7)); for (const [x, y] of [[15, -7], [19, -8], [24, -8], [28, -7], [33, -7]]) blob(g, x, cy + y, 2.7, 2.6, (i, j) => (j < P.brim ? null : i + j < x + cy + y ? H[3] : i + j > x + cy + y + 2 ? H[1] : H[2])); },
    },
    cloud: {
      behind(P) { ringlets(P, 6, 3.2); },
      front(P) { P.cap((x) => (Math.abs(x - 24) > P.side ? P.cy + 1 : P.cy - 9 + ((x * 3) % 4) * 0.5), (x, y, k) => P.lit(P.H, x, y, k, 2.1 + curly(x >> 1, y >> 1) * 0.8)); },
    },
    locs: {
      behind({ g, H, cy, rx }) { for (let i = 0; i < 12; i++) strand(g, H, Math.round(24 - rx - 4 + (i * (rx * 2 + 6)) / 11), cy - 5, 24 + ((i * 5) % 4) * 2, i < 7 ? 2 : 1); },
      front({ g, H, cap, cy, rx, side, lit }) { cap((x) => (Math.abs(x - 24) > side ? cy + 3 : cy - 8 + Math.abs(x - 24) * 0.2), (x, y, k) => (x % 3 === 0 ? H[1] : lit(H, x, y, k, 2.4))); for (const [m, d, n] of [[-1, 0, 17], [-1, 3, 14], [1, 0, 16], [1, 3, 18]]) strand(g, H, Math.round(24 + m * (rx + d - 0.5)) - 1, cy + 1, n, m < 0 ? 2 : 1); },
    },
    rows: {
      behind({ g, H, cy, sp }) { for (const [x, n] of [[11, 14], [14, 17], [32, 17], [35, 14]]) { strand(g, H, x, cy + 4, n, 2); R(g, x, cy + 3 + n, 3, 2, sp.trim); } },
      front({ cap, cy, side, H, scalp }) { cap((x) => (Math.abs(x - 24) > side ? cy + 1 : cy - 9.5 + ((x - 24) / 8) ** 2 * 2), (x, y) => { const v = Math.floor((x - 24) / (0.62 + (y - cy + 14) * 0.045) + 50) % 5; return v === 0 ? scalp : (y + v) % 3 === 0 ? H[1] : v < 3 ? H[3] : H[2]; }); },
    },
    crest: {
      front({ g, H, cap, cy, rx, ry, side, brim, scalp }) { cap((x) => (Math.abs(x - 24) > side ? cy : cy - 8), (x, y) => (((x - 24) / (rx - 0.6)) ** 2 + ((y - cy) / (ry - 0.6)) ** 2 > 1 ? null : scalp)); for (let x = 18; x < 31; x++) { const top = Math.max(1, cy - ry - 8 + Math.abs(x - 24) + ((x * 5) % 4)); for (let y = Math.max(top, brim); y < cy - 7 + ((x * 3) % 3); y++) R(g, x, y, 1, 1, pick4(H, 2.9 - (x - 18) * 0.16 + (y < top + 2 ? 0.6 : 0) - ((x + (y >> 2)) % 4 === 0 ? 0.8 : 0))); } },
    },
  };
  /** Whiskers other than the full beard, on the face. */
  function whiskersOn({ g, sp, K, cy, rx, ry, lit }) {
    const c = sp.chin, B = tones(sp.beard), thin = mix(sp.skin, sp.beard, 0.4), E = (x) => Math.abs(x - 24), jaw = (fn) => blob(g, 24, cy + 1.4, rx - 0.2, ry - 0.8, fn);
    if (c === 'stubble') { jaw((x, y) => (y < cy + (E(x) < 7 ? 6 : 4) || (x + y) & 1 ? null : thin)); return; }
    if (c === 'burns') { for (const m of [-1, 1]) blob(g, 24 + m * (rx - 1.4), cy + 5, 3, 7, (x, y, k) => ((x + y) % 4 === 0 ? B[1] : lit(B, x, y, k, 2.3))); return; }
    if (c === 'trim') jaw((x, y, k) => (y < cy + 3 || ((x - 24) / (rx - 3.4)) ** 2 + ((y - cy - 3) / 6.6) ** 2 < 1 ? null : (x * 3 + y) % 5 === 0 ? B[1] : lit(B, x, y, k, 2.2)));
    if (c === 'long' || c === 'plaits') blob(g, 24, cy + (c === 'long' ? 17 : 12), rx - (c === 'long' ? 0.5 : 1), c === 'long' ? 15 : 7.5, (x, y, k) => (y < cy + 4 + (E(x) < 7 ? 3 : 0) || y > 47 ? null : (x * 3 + (y >> 2)) % 7 === 0 ? B[1] : lit(B, x, y, k, 2.3)));
    if (c === 'plaits') for (const m of [-1, 1]) for (let i = 0, y = cy + 18; y < 48; y += 3, i++) { const x0 = 24 + m * 5; blob(g, x0 + (i & 1 ? 0.6 : -0.6), y, 3, 2.2, (x, j) => (j > 47 ? null : x + j < x0 + y ? B[3] : B[m < 0 ? 2 : 1])); if (i === 1) R(g, x0 - 2, y - 1, 5, 2, GOLD); }
    if (c === 'goatee') blob(g, 24, cy + 13, 3.6, 3.8, (x, y, k) => (y < cy + 10 ? null : lit(B, x, y, k, 2.4)));
    for (const m of [-1, 1]) for (let i = 0; i < 6; i++) R(g, 24 + (m < 0 ? -1 - i : i), cy + 6 + (i > 3 ? 1 : 0), 1, i > 4 ? 1 : 2, B[i === 0 ? 1 : m < 0 ? 3 : 2]);
    if (c === 'tache') { R(g, 17, cy + 6, 1, 2, B[3]); R(g, 16, cy + 5, 1, 1, B[2]); R(g, 30, cy + 6, 1, 2, B[2]); R(g, 31, cy + 5, 1, 1, B[1]); }
  }
  /** The hats that only the creator has, on the face. */
  function hatsOn({ g, sp, cy, rx, lit }) {
    const B = tones(sp.hatCol);
    if (sp.hat === 'woolly') { blob(g, 24, cy - 7, rx + 1.8, 11, (x, y, k) => (y > cy - 7 ? null : x % 3 === 0 ? B[1] : lit(B, x, y, k, 2.4))); blob(g, 24, cy - 6, rx + 2.6, 3, (x) => (x % 3 === 0 ? B[1] : x < 28 ? B[3] : B[2])); blob(g, 24, Math.max(4, cy - 19), 4.8, 4.4, (x, y) => ((x * 3 + y * 5) % 7 < 2 ? '#dccdc8' : '#fbf3df')); }
    if (sp.hat === 'kerchief') { const x0 = Math.round(24 + rx + 1); blob(g, x0 + 2, cy + 3, 2.2, 4, (x) => B[x < x0 + 2 ? 2 : 1]); blob(g, x0 + 4, cy, 3, 2, () => B[2]); blob(g, 24, cy - 4, rx + 2, 11.6, (x, y, k) => { const low = cy - 7 + Math.abs(x - 24) * 0.42; return y > low ? null : y > low - 1.2 ? B[1] : (x + 2) % 6 < 2 && (y + ((x + 2) % 12 < 6 ? 0 : 3)) % 6 < 2 ? '#fffaf0' : lit(B, x, y, k, 2.3); }); R(g, x0, cy - 1, 2, 2, B[0]); }
    if (sp.hat === 'flowers') for (let n = 0; n < 9; n++) { const x0 = Math.round(24 + (n - 4) * 3.4), y0 = Math.round(cy - 10 + (n - 4) ** 2 * 0.36 + (n & 1)); R(g, x0 - 2, y0 + 2, 5, 1, PAL.leaf[n & 1 ? 1 : 3]); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) R(g, x0 + i * 2 - (i > 0 ? 1 : 0), y0 + j * 2 - (j > 0 ? 1 : 0), 2, 2, POSY[n % 4]); R(g, x0, y0, 2, 2, n % 4 === 1 ? '#e8963c' : '#ffd166'); }
  }

  /** What somebody has in their hands. `p` draws from the corner of the body, and turns it over for left and for behind. */
  const HOLD = {
    // the small things: each is out in front of them, in the hand on the right
    notebook(p, { bw, K }) { p(bw - 1, 1, 5, 6, '#7a3a5a'); p(bw, 1, 4, 5, '#fff8e2'); p(bw, 1, 1, 5, '#e2d2b4'); p(bw + 1, 2, 2, 1, '#8d7aa0'); p(bw + 1, 4, 2, 1, '#8d7aa0'); p(bw + 4, -1, 1, 4, '#ffffff'); p(bw - 1, 5, 2, 2, K[2]); },
    ledger(p, { bw, K }) { p(bw - 2, 0, 7, 7, '#3f5f8e'); p(bw - 1, 0, 5, 6, '#fff8e2'); for (const y of [1, 3]) p(bw, y, 3, 1, '#6a78a4'); p(bw, 5, 2, 1, '#c8503f'); p(bw - 2, 5, 2, 2, K[2]); },
    upbook(p, { bw, K }) { p(bw - 2, 0, 8, 6, '#a84f3c'); p(bw - 2, 5, 8, 1, '#7a2f34'); p(bw - 1, 1, 6, 1, '#ffe6a0'); p(bw + 2, 3, 2, 2, '#ffe6a0'); p(bw - 1, 6, 6, 1, '#fff8e2'); p(bw - 2, 3, 2, 2, K[2]); }, // the title is at the bottom, and so it is the wrong way up
    map(p, { bw, side, K }) { const x = side ? bw - 1 : -1, w = side ? 6 : bw + 2; p(x, 1, w, 6, '#efe0ba'); p(x, 1, w, 1, '#fff8e2'); p(x, 6, w, 1, '#cdb491'); for (let i = 1; i < w - 1; i++) p(x + i, 3 + (i & 1), 1, 1, i % 3 ? '#c8503f' : '#5a8fd0'); p(x, 4, 1, 2, K[2]); p(x + w - 1, 4, 1, 2, K[2]); },
    bag(p, { bw, K }) { const B = tones('#a8804c'); p(bw - 1, 2, 6, 5, B[2]); p(bw - 1, 2, 2, 4, B[3]); p(bw + 4, 3, 1, 4, B[1]); p(bw, 1, 4, 1, '#d8c078'); p(bw, -2, 4, 3, '#f0dc98'); p(bw + 1, -1, 2, 1, '#b8944c'); p(bw - 1, -1, 1, 1, '#f0dc98'); p(bw + 4, -2, 1, 1, '#f0dc98'); p(bw - 1, 1, 2, 2, K[2]); }, // more knot than bag
    pole(p, { bw, K }) { for (let i = 0; i < 24; i++) p(bw + 1, i - 13, 2, 1, (i >> 2) & 1 ? '#fffaf0' : '#d2574a'); p(bw + 1, -14, 2, 1, '#8b6f98'); p(bw, 3, 3, 2, K[2]); },
    guitar(p, { bw, side, K }) { // no holes in it, and no cable
      const G = tones('#e0523e'), x = side ? -1 : -2; p(x + 1, 1, 3, 1, G[3]); p(x, 2, 5, 2, G[2]); p(x, 2, 1, 2, G[3]); p(x + 1, 4, 4, 1, G[1]); p(x + 1, 3, 1, 1, '#fff0d0');
      const n = side ? bw - 1 : bw - 3; for (let i = 0; i < 6; i++) p(n + i, 2 - (i >> 1), 1, 1, i & 1 ? '#c08c58' : '#7a4a3b'); p(n + 6, -2, 2, 2, '#3a2a48'); p(n + 6, -2, 1, 1, '#ffe6a0'); p(n + 3, 1, 1, 1, K[3]); p(x + 3, 2, 1, 1, K[2]);
    },
    blunderbuss(p, { bw, K }) { // he has it by the wrong end
      const W = tones('#8a5636'), M = ['#4a4866', '#7c7e9a', '#aeb2c6'], x = bw; p(x, -4, 4, 3, W[2]); p(x, -4, 1, 3, W[3]); p(x + 3, -4, 1, 3, W[1]); p(x, -5, 3, 1, '#e2b456'); p(x + 1, -1, 2, 4, W[2]); p(x + 2, -1, 1, 4, W[1]); p(x + 3, 1, 1, 2, '#b8843c');
      p(x + 1, 3, 2, 6, M[1]); p(x + 1, 3, 1, 6, M[2]); p(x, 9, 4, 1, M[1]); p(x - 1, 10, 6, 1, '#e2b456'); p(x, 11, 4, 1, '#241c30'); p(x, 5, 3, 2, K[2]); p(x, 5, 1, 1, K[3]);
    },
    tommygun(p, { bw, side, K }) {
      const W = tones('#b06a3c'), M = ['#34324c', '#5c5e7c', '#a4a8c0'], x = side ? -3 : -4; p(x, 2, 3, 2, W[2]); p(x, 2, 3, 1, W[3]); p(x + 3, 1, 6, 1, M[2]); p(x + 3, 2, 6, 1, M[1]); p(x + 9, 1, 4, 1, M[2]); p(x + 13, 0, 1, 2, M[0]); p(x + 5, 3, 4, 2, M[1]); p(x + 5, 3, 2, 1, M[2]); p(x + 6, 5, 2, 1, M[0]); p(x + 10, 2, 1, 2, W[2]); p(x + 3, 3, 2, 1, K[2]); p(x + 10, 2, 1, 1, K[2]);
    },
  };
  /** One frame of a person, feet on the bottom edge of a 16 by 24 cell. dir: 0 down, 1 right, 2 left, 3 up. f: 0 stand, 1 and 2 stride. */
  function drawChar(g, ox, oy, sp, dir, f, shut) {
    if (sp.armour) return drawArmour(g, ox, oy, sp, dir, f);
    if (sp.blob) return drawBlob(g, ox, oy, sp, dir, f, shut);
    const sizes = { s: { body: 4, leg: 2, w: 6 }, d: { body: 5, leg: 3, w: 10 }, m: { body: 6, leg: 4, w: 6 }, t: { body: 8, leg: 6, w: 6 }, l: { body: 8, leg: 5, w: 10 }, xl: { body: 10, leg: 6, w: 12 } }, dm = { ...(sizes[sp.size || 'm'] || sizes.l) }; // a size it does not know is a large one
    if (sp.rig) { dm.body = 5; dm.leg = 3; } // small, but not a munchkin
    if (sp.glasses) dm.w = 8; // tall, not broad
    if (sp.fig) dm.w = sp.fig[0]; else if (sp.bulk > 0) dm.w += sp.bulk;
    const side = dir === 1 || dir === 2, flip = dir === 2;
    const K = tones(sp.skin), H = tones(sp.cut === 'bald' ? mix(sp.skin, '#fff0dc', 0.18) : sp.hair), T = tones(sp.top), deep = sp.face && dim(sp.skin), Q = sp.cut === 'rows' ? tones(mix(sp.skin, sp.hair, 0.35)) : sp.cut === 'crest' ? tones(mix(sp.skin, sp.hair, 0.14)) : H, bare = sp.tattoo ? mix(sp.skin, '#1c1420', 0.5) : null, L = tones(bare || (sp.hooves ? mix(sp.hair, '#c08a5c', 0.25) : sp.legs)), boot = sp.hunch ? sp.skin : bare ? '#9a9aa8' : sp.hooves ? '#3a2834' : mix(sp.legs, '#5b2f2a', 0.62);
    const SL = sp.club || sp.hunch || sp.vest || sp.dress ? K : sp.coat ? ['#a7b0c8', '#ccd4e2', '#e9edf4', '#ffffff'] : bare ? tones(mix(sp.skin, '#1c1420', 0.25)) : T; // what the arms are in: sleeves, or nothing
    const pal = { S: K[2], s: K[1], c: mix(sp.skin, '#ff6f7c', deep ? 0.2 : 0.42), H: Q[2], h: Q[1], i: Q[3], E: deep ? '#1c1020' : '#3a2440' };
    if (shut) pal.E = K[1];
    if (sp.unseen) { pal.E = pal.S = pal.c = mix(sp.skin, '#4a1030', 0.26); pal.s = mix(sp.skin, '#4a1030', 0.42); } // her face is her own business
    const foot = oy + 23, dip = f ? 1 : 0;                      // the body drops a pixel into each stride
    const ly = foot - dm.leg, by = ly - dm.body + dip, hy = by - 9 + (sp.hunch ? 3 : 0), hx = ox + 3 + (sp.hunch && side ? (flip ? -3 : 3) : 0);
    const bw = side ? (sp.fig ? sp.fig[1] : Math.max(5, dm.w - 2)) : dm.w, bx = ox + 8 - (bw >> 1);

    const bp = (i, j, w, hh, c) => R(g, flip ? bx + bw - i - w : bx + i, by + j, w, hh, c); // on the body, turned over for left
    const tall = dm.body + dm.leg - dip, kit = PARTY(g, { sp, dir, side, flip, K, H, T, L, dm, bx, bw, by, hx, hy, ox, oy, bp, tall, shut, ink: sp.tattoo && mix(sp.tattoo, '#f4e0ff', 0.35) });
    const hp = (i, j, w, hh, c) => R(g, flip ? hx + 10 - i - w : hx + i, hy + j, w, hh, c); // on the head: the right-hand view, turned over for left
    const locks = HAIR[sp.cut], hq = locks && { hp, H, sp, dir, side, tall, cap: sp.capped ? 2 : -99 };
    const held = HOLD[sp.hold], inHand = () => held((i, j, w, hh, c) => R(g, flip || dir === 3 ? bx + bw - i - w : bx + i, by + j, w, hh, c), { bw, side, K });
    kit.behind();
    if (held && dir === 3) inHand(); // seen past them
    const wing = (x, y, m) => { // two pairs, thin as sugar
      const p = (i, j, w, c) => R(g, m ? x - i - w + 1 : x + i, y + j, w, 1, c), a = '#d8f7ff', b = '#a9e3f4', d = '#ffd3ec';
      p(1, 0, 3, a); p(0, 1, 5, a); p(0, 2, 5, b); p(0, 3, 4, d); p(0, 4, 3, b); p(0, 5, 3, a); p(1, 6, 2, d);
    };
    const wy = by - (sp.rig ? 5 : 1);
    if (sp.wings && dir === 0) { wing(bx + bw + (sp.rig ? 1 : 0), wy); wing(bx - (sp.rig ? 2 : 1), wy, true); }
    if (sp.wings && side) wing(flip ? bx + bw - 1 : bx, wy, !flip);
    // long hair falls behind the body
    const long = sp.cut === 'long';
    if (long && dir === 0) { R(g, hx, hy + 6, 2, 7, H[2]); R(g, hx + 8, hy + 6, 2, 7, H[1]); }
    if (locks && locks.behind) locks.behind(hq);

    // legs
    if (sp.robe) {
      for (let j = 0; j < dm.leg; j++) { const w = bw + (j > 0 ? 2 : 0), x = ox + 8 - (w >> 1) + (f && j === dm.leg - 1 ? (f === 1 ? 1 : -1) : 0); R(g, x, ly + j, w, 1, T[2]); R(g, x + w - 2, ly + j, 2, 1, T[1]); R(g, x, ly + j, 1, 1, T[3]); }
      R(g, bx, ly + dm.leg - 1, bw, 1, T[1]);
    } else if (side) {
      const s = f ? (dm.leg > 2 ? 2 : 1) : 0, c = ox + 7, fwd = flip ? -1 : 1;
      const leg = (off, near) => { for (let j = dip; j < dm.leg; j++) R(g, c + Math.round((off * fwd * (j + 1)) / dm.leg), ly + j, 3, 1, j === dm.leg - 1 ? boot : near ? L[2] : L[1]); if (near) R(g, c + off * fwd + (flip ? -1 : 3), ly + dm.leg - 1, 1, 1, boot); };
      leg(f === 1 ? -s : s, false); leg(f === 1 ? s : -s, true);
    } else {
      const lw = dm.w > 8 ? 4 : dm.w < 6 ? 2 : 3, gap = dm.w > 8 ? 1 : 0;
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
    if (sp.fig && sp.fig[2]) { const y = dm.body - 2; if (side) { bp(bw, 1, 1, dm.body - 1, T[1]); bp(bw - 2, 2, 2, y, T[2]); } else { R(g, bx, by + y, bw, 2, T[2]); R(g, bx + bw - 2, by + y, 2, 2, T[1]); } bp(1, dm.body, bw - 2, 1, T[1]); } // and over it
    if (sp.coat) { // a white coat, open down the front, over whatever they came in
      const C = ['#a7b0c8', '#d3dae6', '#f1f4f8', '#ffffff'], hh = dm.body + Math.min(3, dm.leg - 1);
      if (dir === 0) { const gap = Math.max(2, bw - 6), a = (bw - gap) >> 1; R(g, bx, by, a, hh, C[2]); R(g, bx, by, 1, hh, C[3]); R(g, bx + bw - a, by, a, hh, C[2]); R(g, bx + bw - 1, by, 1, hh, C[1]); R(g, bx + a - 1, by + 1, 1, hh - 1, C[1]); R(g, bx + bw - a, by + dm.body - 2, a, 1, C[1]); }
      else { R(g, bx, by, bw, hh, C[2]); R(g, bx, by, bw, 1, C[3]); R(g, bx + bw - 1, by + 1, 1, hh - 1, C[1]); if (dir === 3) R(g, bx + (bw >> 1), by + dm.body - 1, 1, hh - dm.body + 1, C[0]); else bp(bw - 1, 1, 1, dm.body - 1, T[2]); }
    }
    // arms swing against the legs
    const an = dm.body - 1;
    if (!side) {
      const aw = sp.size === 'xl' ? 3 : 2, arm = (x, sw, tone) => { R(g, x, by + 1 - (sw < 0 ? 1 : 0), aw, an + (sw > 0 ? 0 : -1), tone); R(g, x, by + an + (sw > 0 ? 1 : sw < 0 ? -1 : 0), aw, 1, K[2]); };
      arm(bx - aw, f === 1 ? 1 : f ? -1 : 0, SL[2]); arm(bx + bw, f === 2 ? 1 : f ? -1 : 0, SL[1]);
    } else {
      const sw = (f === 1 ? -2 : f === 2 ? 2 : 0) * (flip ? -1 : 1), c = ox + 7;
      for (let j = 1; j < an + 1; j++) R(g, c + Math.round((sw * j) / an), by + j, 2, 1, j === an ? K[2] : SL[j === 1 ? 2 : 1]);
    }
    if (sp.waistcoat) { const W = tones(sp.waistcoat); if (side) { bp(bw - 2, 1, 2, dm.body - 2, W[2]); bp(bw - 1, 3, 1, 1, '#ffe08a'); } else if (!dir) { R(g, ox + 6, by, 4, dm.body - 1, W[2]); R(g, ox + 6, by, 1, dm.body - 1, W[3]); R(g, ox + 7, by, 2, 2, '#fff8ea'); R(g, ox + 8, by + 3, 2, 1, '#ffe08a'); } } // and a watch on a chain
    if (sp.dress) { const w = bw + 4, x = ox + 8 - (w >> 1); R(g, bx, by + dm.body - 3, bw, 1, T[0]); R(g, x + 1, ly - 2, w - 2, 1, T[2]); R(g, x, ly - 1, w, 2, T[2]); R(g, x, ly - 1, 2, 2, T[3]); R(g, x + w - 2, ly - 1, 2, 2, T[1]); R(g, x + 4, ly - 1, 1, 2, T[1]); } // short, and it swings
    if (sp.pin) for (let i = 1; i < bw; i += 2) R(g, bx + i, by + 1, 1, dm.body - 2, T[3]); // pinstripes
    if (sp.tie && dir !== 3) { const C = tones(sp.tie); if (side) bp(bw - 1, 0, 1, dm.body - 1, C[2]); else { R(g, ox + 7, by, 2, 1, C[3]); R(g, ox + 7, by + 1, 2, dm.body - 2, C[2]); R(g, ox + 8, by + 1, 1, dm.body - 2, C[1]); } }
    if (sp.bow && dir !== 3) { const C = tones(sp.bow); if (side) bp(bw - 2, 0, 2, 2, C[2]); else { R(g, ox + 5, by, 2, 2, C[3]); R(g, ox + 9, by, 2, 2, C[1]); R(g, ox + 7, by, 2, 2, C[2]); R(g, ox + 7, by + 1, 2, 1, C[0]); } }
    kit.onBody();
    if (held && dir !== 3) inHand();
    if (sp.wings && dir === 3) { wing(bx + bw - 2 + (sp.rig ? 1 : 0), wy); wing(bx + 1 - (sp.rig ? 1 : 0), wy, true); }

    // head
    kit.beforeHead();
    if (sp.scarf) {
      const C = tones(sp.scarf), w = Math.max(8, bw + 2), x = ox + 8 - (w >> 1), sway = f === 1 ? 1 : 0;
      R(g, x, by, w, 3, C[2]); R(g, x, by + 1, 2, 1, C[3]); R(g, x, by + 2, w, 1, C[1]); for (let i = 2; i < w; i += 3) R(g, x + i, by + 1, 1, 1, C[3]);
      if (side) { bp(-3 - sway, 1, 4, 2, C[2]); bp(-4 - sway, 2, 2, 3, C[1]); bp(-4 - sway, 5, 2, 1, C[3]); } else { const n = Math.min(5, dm.body), t = dir ? x + 2 : x + w - 4; R(g, t, by + 2, 3, n, C[2]); R(g, t + 2, by + 2, 1, n, C[1]); R(g, t, by + n, 3, 1, C[3]); R(g, t, by + n + 2, 1, 1, C[2]); R(g, t + 2, by + n + 2, 1, 1, C[1]); }
    }
    put(g, hx, hy, HEADS[flip ? 1 : dir], pal, flip);
    if (deep && !shut) { if (side) hp(8, 6, 1, 1, '#fff4ea'); else if (!dir) { hp(2, 6, 1, 1, '#fff4ea'); hp(7, 6, 1, 1, '#fff4ea'); } } // so the eyes show
    if (locks) locks.over(hq);
    if (sp.cut === 'tuft' && !sp.capped) { hp(4, -1, 3, 1, H[2]); hp(5, -2, 2, 1, H[3]); }
    if (sp.cut === 'leafy' && !sp.capped) { hp(1, -1, 2, 2, H[3]); hp(4, -2, 2, 3, H[2]); hp(7, -1, 2, 2, H[1]); }
    if (sp.cut === 'swept') { if (!sp.capped) hp(5, -1, 4, 1, H[3]); if (dir === 0) R(g, hx + 5, hy + 4, 4, 2, H[2]); if (side) hp(6, 4, 3, 1, H[2]); }
    if (long) {
      if (side) { hp(0, 7, 4, 6, H[2]); hp(0, 7, 1, 6, H[1]); hp(1, 13, 2, 1, H[1]); }
      if (dir === 3) { R(g, hx + 1, hy + 7, 8, 7, H[2]); R(g, hx + 7, hy + 7, 2, 7, H[1]); R(g, hx + 2, hy + 6, 1, 7, H[3]); R(g, hx + 2, hy + 14, 6, 1, H[1]); }
    }
    if (sp.cut === 'bun' && sp.capped) { if (side) { hp(-2, 5, 3, 3, H[2]); hp(-2, 5, 1, 1, H[3]); } else if (dir) { hp(3, 6, 4, 3, H[2]); hp(3, 6, 2, 1, H[3]); hp(3, 8, 4, 1, H[1]); } } // under the hat, at the back
    else if (sp.cut === 'bun') { if (side) { hp(-1, 1, 3, 3, H[2]); hp(-1, 1, 1, 1, H[3]); } else { hp(3, -2, 4, 2, H[2]); hp(3, -2, 2, 1, H[3]); } }
    if (sp.ears) { // long, and up at the tip
      if (side) { hp(3, 6, 2, 2, K[2]); hp(2, 5, 2, 1, K[2]); hp(1, 4, 1, 1, K[2]); hp(3, 7, 1, 1, K[1]); }
      else { hp(-1, 5, 1, 3, K[2]); hp(-2, 4, 1, 2, K[2]); hp(10, 5, 1, 3, K[1]); hp(11, 4, 1, 2, K[1]); }
    }
    if (sp.beard && dir !== 3) {
      const B = tones(sp.beard);
      if (sp.chin) whiskers(sp, dir, hp, B, tall);
      else if (dir === 0) { R(g, hx, hy + 8, 10, 2, B[2]); R(g, hx + 1, hy + 10, 8, 2, B[2]); R(g, hx + 3, hy + 12, 4, 1, B[1]); R(g, hx + 3, hy + 8, 4, 1, B[3]); R(g, hx + 4, hy + 9, 2, 1, mix(sp.skin, '#b0403a', 0.5)); R(g, hx + 8, hy + 9, 1, 3, B[1]); R(g, hx, hy + 7, 1, 1, B[2]); R(g, hx + 9, hy + 7, 1, 1, B[1]); }
      else { hp(4, 8, 6, 2, B[2]); hp(5, 10, 5, 2, B[2]); hp(6, 12, 3, 1, B[1]); hp(7, 8, 3, 1, B[3]); hp(4, 9, 1, 2, B[1]); }
    }
    if (sp.shades && dir !== 3) { if (dir === 0) { R(g, hx + 1, hy + 6, 8, 1, '#2b2140'); R(g, hx + 1, hy + 6, 3, 2, '#2b2140'); R(g, hx + 6, hy + 6, 3, 2, '#2b2140'); R(g, hx + 2, hy + 6, 1, 1, '#8f86c8'); R(g, hx + 7, hy + 6, 1, 1, '#8f86c8'); } else { hp(3, 6, 7, 1, '#2b2140'); hp(6, 6, 4, 2, '#2b2140'); hp(7, 6, 1, 1, '#8f86c8'); } }
    if (sp.cigar && dir !== 3) { if (side) { hp(9, 8, 3, 1, sp.cigar); hp(12, 8, 1, 1, '#ff9a3c'); } else { hp(6, 8, 3, 1, sp.cigar); hp(9, 8, 1, 1, '#ff9a3c'); } }
    if (sp.specs && dir !== 3) { const at = dir === 0 ? [[1, 4], [6, 4]] : [[6, 4]], F = '#5a4668'; for (const [i, w] of at) { hp(i, 5, w - 1, 1, F); hp(i, 8, w - 1, 1, F); hp(i - 1, 6, 1, 2, F); hp(i + w - 1, 6, 1, 2, F); } if (dir === 0) R(g, hx + 5, hy + 6, 1, 1, F); }
    if (sp.hat === 'pointed') { // it has been sat on, and put right, more than once
      const B = tones(sp.hatCol || '#54469a'), rows = [[4, 2], [4, 3], [3, 4], [3, 4], [2, 6], [2, 6], [1, 8], [1, 8]], bend = side ? -1 : 1;
      rows.forEach(([i, w], j) => { const o = j < 2 ? bend * 2 : j < 4 ? bend : 0; hp(i + o, j - 6, w, 1, B[2]); hp(i + o, j - 6, Math.max(1, w >> 2), 1, B[3]); hp(i + o + w - 1, j - 6, 1, 1, B[1]); });
      hp(1, 1, 8, 1, '#e2b04a'); hp(-2, 2, 14, 2, B[2]); hp(-1, 2, 8, 1, B[3]); hp(-1, 4, 12, 1, B[0]);
    }
    if (sp.moustache && dir !== 3) { const M = tones(sp.moustache); if (side) { hp(6, 8, 4, 1, M[2]); hp(5, 7, 1, 1, M[2]); hp(10, 7, 1, 1, M[3]); } else { hp(2, 8, 3, 1, M[2]); hp(5, 8, 3, 1, M[1]); hp(1, 7, 1, 1, M[3]); hp(8, 7, 1, 1, M[1]); hp(2, 6, 1, 1, M[2]); hp(7, 6, 1, 1, M[1]); } } // coiled at both ends
    if (sp.monocle && dir !== 3) { const G = '#ffd45a'; if (side) { hp(7, 5, 2, 1, G); hp(6, 6, 1, 1, G); hp(9, 6, 1, 2, G); hp(6, 8, 1, 3, '#c98a34'); } else { hp(6, 5, 2, 1, G); hp(5, 6, 1, 2, G); hp(8, 6, 1, 1, G); hp(9, 8, 1, 2, '#c98a34'); } }
    if (sp.dent && dir !== 3) { const at = side ? 7 : 1; hp(at, 3, 2, 2, K[2]); hp(at, 3, 2, 1, K[0]); hp(at + 1, 4, 1, 1, K[1]); } // where the brick was
    if (sp.cheeks && dir !== 3) { const C = mix(sp.skin, '#ff6f7c', 0.45); if (side) { hp(6, 7, 4, 2, K[2]); hp(7, 7, 3, 2, C); hp(10, 7, 1, 2, K[2]); } else { hp(-1, 7, 3, 2, K[3]); hp(8, 7, 3, 2, K[2]); hp(0, 8, 2, 1, C); hp(8, 8, 2, 1, C); } } // packed
    if (sp.hat === 'bowler') { const B = tones(sp.hatCol || '#4a4258'); hp(2, -3, 6, 1, B[2]); hp(1, -2, 8, 4, B[2]); hp(2, -3, 3, 1, B[3]); hp(1, -2, 2, 2, B[3]); hp(8, -2, 1, 4, B[1]); hp(1, 1, 8, 1, sp.band || '#a83a52'); hp(-1, 2, 12, 1, B[3]); hp(-1, 3, 12, 1, B[1]); hp(-2, 1, 1, 1, B[2]); hp(11, 1, 1, 1, B[1]); }
    if (sp.hat === 'wide') { // a point that has thought better of it, and a brim you could shelter under
      const B = tones(sp.hatCol), way = side ? -1 : 1; for (let j = 0; j < 9; j++) { const w = 2 + Math.round(j * 0.75), i = 5 - (w >> 1) + (j < 5 ? way * Math.round((5 - j) * 0.8) : 0); hp(i, j - 8, w, 1, B[2]); hp(i, j - 8, Math.max(1, w >> 2), 1, B[3]); hp(i + w - 1, j - 8, 1, 1, B[1]); }
      hp(1, 1, 8, 1, B[0]); hp(-4, 2, 18, 1, B[2]); hp(-3, 2, 10, 1, B[3]); hp(-3, 3, 16, 1, B[1]); hp(0, 4, 10, 1, '#4a1030');
      if (sp.bauble) { const i = 5 + way * 5; hp(i, -8, 1, 2, '#8f93b0'); hp(i - 1, -6, 3, 3, '#c4c9de'); hp(i - 1, -6, 2, 1, '#ffffff'); hp(i + 1, -4, 1, 1, '#8f93b0'); }
    }
    if (sp.hat === 'fedora') fedora(sp, (i, j, w, n, c) => hp(i + (sp.askew ? 2 : 0), j - 1 - (sp.askew ? 1 : 0) + (sp.askew && i + w > 9 && w < 9 ? 1 : 0), w, n, c));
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
    if (sp.eyepatch && dir !== 3) { const i = side ? 7 : 6; hp(i, 6, 3, 2, '#1f1828'); hp(i - 1, 5, 2, 1, '#1f1828'); if (!side) hp(2, 4, 3, 1, '#1f1828'); }
    if (sp.hat === 'tricorn') { // low in front, and up at the corners
      const B = tones(sp.hatCol || '#2f2433'), E = '#e2b04a';
      hp(2, -3, 6, 2, B[2]); hp(2, -3, 3, 1, B[3]); hp(1, -1, 8, 2, B[2]); hp(-1, 1, 12, 2, B[1]); hp(-2, -1, 3, 3, B[2]); hp(9, -1, 3, 3, B[1]); hp(1, 3, 8, 1, B[0]);
      hp(-2, -2, 2, 1, E); hp(10, -2, 2, 1, E); hp(0, -1, 1, 1, E); hp(9, -1, 1, 1, E); hp(1, 0, 8, 1, E); if (!dir) { hp(4, 1, 2, 1, '#f6efe4'); hp(4, 2, 2, 1, '#cfc4c4'); }
    }
    if (sp.bird) { const y = -5; hp(3, y, 4, 3, '#5f8fc0'); hp(3, y, 2, 1, '#a8cdec'); hp(6, y - 1, 3, 3, '#5f8fc0'); hp(9, y, 1, 1, '#f0a83c'); hp(7, y - 1, 1, 1, '#1f1828'); hp(4, y + 2, 2, 1, '#f4e4c8'); hp(1, y + 1, 2, 1, '#3f6a9c'); } // asleep, or thinking
    if (sp.pens) { hp(-1, 2, 1, 4, '#3b4a90'); hp(-2, 1, 1, 2, '#8fa8e8'); hp(10, 2, 1, 4, '#3b4a90'); hp(11, 1, 1, 2, '#8fa8e8'); if (dir !== 3) hp(side ? 7 : 4, 9, 2, 1, '#3f62c8'); } // one behind each ear, and some of what was in them
    if (sp.toffee && dir !== 3) { hp(side ? 6 : 3, 9, 4, 1, '#c07a2c'); hp(side ? 7 : 4, 10, 1, 1, '#c07a2c'); hp(side ? 6 : 3, 9, 1, 1, '#f0b45c'); }
    if (sp.wisps) for (const [i, j] of [[[-4, 3], [13, -1], [-3, 13]], [[-5, 0], [14, 4], [12, 14]], [[-3, -3], [13, 1], [-5, 9]]][f]) { hp(i, j, 1, 2, '#ff9a3c'); hp(i, j - 1, 1, 1, '#ffe08a'); hp(i + 1, j + 1, 1, 1, '#e8542e'); }
    if (sp.face && sp.hat) hats(sp, dir, hp);
    kit.onHead(hp);
    if (sp.deep) DEEP_ART.figure({ R, mix, tones, blob }, { g, sp, dir, side, hp, bp, bx, by, bw, hx, hy, ox, oy, dm, tall, shut, K, H, T });
  }
  const CW = 36, CH = 42, CX = 10, CY = 15;   // a frame, and where the 16 by 24 cell sits in it
  const sheets = new Map(), trying = new Map(), looks = new WeakMap(); // trying: made bodies, which come and go
  /** Puts somebody who is standing sideways flat on their front, with their head to that side. */
  function laid(c, way) {
    const up = cvs(CW, CH), m = way === 2 ? -1 : 1; up.getContext('2d').drawImage(c, 0, 0);
    const g = c.getContext('2d'); g.clearRect(0, 0, CW, CH); g.setTransform(0, 1 * m, -1 * m, 0, CX + 8 + m * (CY + 10), CY + 18 - m * (CX + 8)); g.drawImage(up, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  }
  /** Every frame of one look: stand and two strides, then the same with eyes shut. */
  function sheetFor(sp) {
    let c = looks.get(sp);
    if (c) return c;
    const key = JSON.stringify(sp);
    const store = sp.face ? trying : sheets;
    c = store.get(key);
    if (!c) {
      const who = { cut: sp.beard ? 'short' : sp.robe && sp.size === 'm' && !sp.ears ? 'bun' : sp.ears ? 'long' : 'short', ...sp };
      c = cvs(CW * 6, CH * 4);
      const g = c.getContext('2d');
      for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 6; f++) {
        const one = cvs(CW, CH);
        drawChar(one.getContext('2d', { willReadFrequently: true }), CX, CY, who, sp.lie || dir, sp.lie ? 0 : f % 3, f > 2);
        if (sp.lie) laid(one, sp.lie);
        selout(one); if (sp.tattoo) aura(one, mix(sp.tattoo, '#f4e0ff', 0.35), sp.tattoo);
        g.drawImage(pool(one, CX + 8, CY + 22.5, sp.lie ? 13 : sp.size === 'xl' ? 9.5 : sp.size === 'd' || sp.size === 'l' ? 8 : 6.5, 2.2), f * CW, dir * CH);
      }
      shelve(store, key, c, sp.face ? SHELF : Infinity);
    }
    looks.set(sp, c);
    return c;
  }
  function blitChar(g, sp, dir, f, px, py, scale = 1) {
    const c = sheetFor(sp), blink = !still && !f && dir !== 3 && (performance.now() + (hash(sp.top + sp.hair + sp.skin) % 3400)) % 3400 < 130;
    if (scale === 1) { if (stood.length > 80) stood.length = 0; stood.push([c, f * CW, dir * CH, Math.round(px - CX), Math.round(py - CY - 8)]); }
    g.drawImage(c, (f + (blink ? 3 : 0)) * CW, dir * CH, CW, CH, Math.round(px - CX * scale), Math.round(py - (CY + 8) * scale), CW * scale, CH * scale);
    const T = still ? 900 : performance.now(), dot = (x, y, w, hh, col) => R(g, Math.round(px) + Math.round(x) * scale, Math.round(py) + Math.round(y) * scale, w * scale, hh * scale, col);
    if (sp.moth) { const a = T / 620, x = 8 + Math.cos(a) * 12, y = -13 + Math.sin(a * 1.7) * 4, up = Math.floor(T / 90) & 1; dot(x, y, 1, 2, '#8a7660'); if (up) { dot(x - 2, y - 1, 2, 2, '#f2e6c4'); dot(x + 1, y - 1, 2, 2, '#d8c79c'); } else { dot(x - 2, y + 1, 2, 1, '#f2e6c4'); dot(x + 1, y + 1, 2, 1, '#d8c79c'); } }
    if (sp.parasol && !still) { const k = (T / 1500) % 1, x = dir === 1 ? -4 : dir === 2 ? 19 : dir === 3 ? -3 : 19; if (k < 0.55) dot(x, -2 + (k / 0.55) ** 2 * 16, 1, 2, '#6a5f94'); } // it has not rained
  }

  // A face for talking to, from the same fields as the figure, so everybody has
  // one. Small things the fields do not say (eyes, nose, freckles) are picked
  // from the look itself, so a person keeps their face.
  const faces = new Map(), triedFaces = new Map();
  /** A plain warm ground behind a face, darker to one side. */
  function backing(G, sp) {
    if (sp.on) return BEHIND[sp.on](G, sp);
    const bg = mix('#f4dcae', sp.top, 0.22);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x += 1) R(G, x, y, 1, 1, Math.hypot(x - 17, y - 15) < 21 + rnd2(x, y) * 3 ? mix(bg, '#fff6dc', 0.4) : x + y > 74 + rnd2(y, x) * 4 ? mix(bg, '#6a4a80', 0.2) : bg);
  }
  function armourFace(sp, mood) { // a tilt of the visor is all the expression there is
    const one = cvs(48, 48), g = one.getContext('2d', { willReadFrequently: true }), M = ['#474c66', ...tones(sp.top).slice(1)], RED = tones(sp.plume || '#c2404a'), v = mood === 'cross' ? 2 : mood === 'pleased' ? -1 : 0;
    for (let i = 0; i < 16; i++) { const a = i / 15, x = 24 + Math.sin(a * 2.4) * 16, y = 9 - Math.sin(a * 2.2) * 7 + a * 16; blob(g, x, y, 4.4 - a, 4 - a, (p, q) => (p + q < x + y - 2 ? RED[3] : i % 4 === 3 ? RED[0] : RED[2])); }
    blob(g, 24, 53, 23, 13, (x, y, k) => (y > 47 ? null : k > 0.82 ? M[3] : x < 20 ? M[2] : M[1])); for (const m of [-1, 1]) blob(g, 24 + m * 17, 44, 8, 6.4, (x, y, k) => (y > 47 ? null : k > 0.72 && y > 45 ? M[0] : x + y < 24 + m * 17 + 42 ? M[3] : M[m < 0 ? 2 : 1])); R(g, 15, 38, 18, 4, M[1]); R(g, 15, 38, 18, 1, M[3]); R(g, 15, 41, 18, 1, M[0]);
    blob(g, 24, 22, 13, 16.5, (x, y, k) => pick4(M, 2.7 - ((x - 16) / 18) * 1.7 + (x < 20 && y < 16 ? 0.7 : 0) - (k > 0.85 && x > 24 ? 0.6 : 0))); R(g, 11, 27, 26, 1, M[0]); R(g, 23, 6, 2, 13, M[3]); R(g, 25, 6, 1, 13, M[0]);
    for (let x = 13; x < 36; x++) { const y = 19 + Math.round(Math.abs(x - 24) * 0.14) + v; R(g, x, y, 1, 5, '#120e1c'); R(g, x, y - 1, 1, 1, M[3]); R(g, x, y + 5, 1, 1, x < 26 ? M[3] : M[2]); } R(g, 23, 25 + v, 2, 12, M[3]); R(g, 25, 25 + v, 1, 12, M[0]);
    for (const m of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R(g, 24 + m * (4 + i * 3) - (m > 0 ? 0 : 0), 29 + j * 3, 1, 2, '#1c1628'); for (const x of [12, 36]) { R(g, x - 1, 21, 3, 3, '#e2b456'); R(g, x - 1, 21, 2, 1, '#ffe6a0'); }
    return selout(one);
  }
  function blobFace(sp, mood, shut) {
    const one = cvs(48, 48), g = one.getContext('2d', { willReadFrequently: true }), B = [mix(sp.skin, '#1f4a5a', 0.55), mix(sp.skin, '#2a6a5a', 0.28), sp.skin, mix(sp.skin, '#f4ffc8', 0.5)], H = tones(sp.hatCol || '#5a5060');
    blob(g, 24, 50, 22, 12, (x, y, k) => (y > 47 ? null : k > 0.86 ? B[3] : x < 24 ? B[2] : B[1])); blob(g, 24, 28, 15.5, 19, (x, y, k) => (y > 47 ? null : k > 0.84 && x > 22 ? B[0] : k > 0.6 && x > 27 ? B[1] : (x - 15) ** 2 / 9 + (y - 23) ** 2 / 26 < 1 ? B[3] : B[2]));
    for (const [x, y, q] of [[14, 40, 1.8], [31, 41, 2.2], [34, 31, 1.4], [21, 44, 1.3]]) blob(g, x, y, q, q, (a, b) => (a + b < x + y ? B[3] : B[1]));
    for (const [x, m] of [[15, -1], [27, 1]]) { if (shut) { R(g, x, 24, 6, 1, B[0]); continue; } const t = mood === 'cross' ? 2 : mood === 'pleased' ? 1 : 0; R(g, x, 20 + t, 6, 7 - t, '#fffdf0'); R(g, x + 2, 22 + (t >> 1), 3, 5 - (t >> 1), '#2a2438'); R(g, x + 2, 22 + (t >> 1), 1, 1, '#ffffff'); R(g, x - 1, 19 + t + (mood === 'cross' && m > 0 ? 0 : 0), 8, 1, B[0]); }
    if (mood === 'pleased') { R(g, 18, 33, 11, 1, B[0]); R(g, 17, 32, 1, 1, B[0]); R(g, 19, 34, 8, 1, B[0]); } else R(g, 18, 33 + (mood === 'cross' ? 1 : 0), 10, 1, B[0]);
    for (let i = 0; i < 9; i++) R(g, 27 + i, 33 + (i >> 2), 1, 2, i > 7 ? '#ff8a3c' : i > 6 ? '#d8d0d8' : '#fffaf0'); for (const [x, y, w] of [[37, 30, 1], [38, 27, 2], [37, 24, 2], [39, 20, 2], [38, 17, 3], [41, 14, 2]]) R(g, x, y, w, 2, '#e4e0ea');
    blob(g, 24, 10, 13, 10, (x, y, k) => (y > 14 ? null : x > 22 && x < 26 && y < 4 ? null : pick4(H, 2.7 - ((x - 14) / 20) * 1.6))); R(g, 11, 12, 26, 3, '#2a2030'); R(g, 11, 12, 26, 1, '#4c3c54'); blob(g, 24, 16.5, 21, 2.8, (x, y) => (y > 17 ? H[0] : x < 22 ? H[3] : H[2])); // the hat
    return selout(one);
  }
  const codexed = new Map();
  /** A 48 by 48 bust. mood: 'calm', 'pleased' or 'cross'. shut: eyes closed, for a blink. */
  function portrait(sp, mood = 'calm', shut = false) {
    if (sp.codex) { if (!codexed.has(sp.codex)) codexed.set(sp.codex, codexFace(sp.codex)); if (codexed.get(sp.codex)) return codexed.get(sp.codex); } // the face that the Codex has for them
    const turn = sp.eyes === 'changing' && !still ? Math.floor(performance.now() / 1300) % 6 : 0, key = JSON.stringify(sp) + mood + shut + turn;
    const kept = sp.face ? triedFaces : faces;
    if (kept.has(key)) return kept.get(key);
    if (sp.armour || sp.blob) { const c = cvs(48, 48); backing(c.getContext('2d'), sp); c.getContext('2d').drawImage((sp.armour ? armourFace : blobFace)(sp, mood, shut), 0, 0); faces.set(key, c); return c; }
    const one = cvs(48, 48), g = one.getContext('2d', { willReadFrequently: true }), seed = hash(sp.face || sp.skin + sp.hair + sp.top + (sp.hat || '')), r = rngFrom(seed);
    const cut = sp.cut || (sp.beard ? 'short' : sp.robe && sp.size === 'm' && !sp.ears ? 'bun' : sp.ears ? 'long' : 'short');
    const K = tones(sp.skin), H = tones(sp.hair), T = tones(sp.top), small = sp.size === 's', broad = sp.size === 'd' || sp.size === 'l';
    const [hr, hg, hb] = rgb(sp.hair), old = !sp.face && Math.max(hr, hg, hb) - Math.min(hr, hg, hb) < 16 && hr > 110;
    const eye0 = ['#5a8a4a', '#4a7ab8', '#7a5030', '#6a5a9a', '#3f8a8a'][(r() * 5) | 0], eye = sp.eyes === 'changing' ? ['#e0486a', '#f09a2c', '#d8c82c', '#3fb45e', '#3f8ee0', '#a04fe0'][turn] : eye0, nose = r(), freck = r() < 0.3 && !old;
    const cy = small ? 26 : 23, bulk = sp.bulk || 0, rx = (broad ? 13.4 : small ? 13 : 12.2) + bulk * 0.45, ry = small ? 12 : 13;
    const lit = (ramp, x, y, k, base = 2.2) => pick4(ramp, base - 0.15 + Math.max(0, 1 - Math.hypot((x - 18) / 8, (y - cy + 7) / 7)) * 1.5 - Math.max(0, (x - 28) / 9) * 1.1 - (k > 0.84 && x > 24 ? 0.7 : 0));
    const deep = sp.face && dim(sp.skin), rim = sp.capped ? cy - 8 : -99, P = { g, H, K, T, sp, cy, rx, ry, lit, side: rx - 2.6, brim: rim, scalp: mix(sp.skin, sp.hair, sp.cut === 'rows' ? 0.3 : 0.22) };
    if (deep) K[3] = mix(sp.skin, '#ffd0a4', 0.17); // a soft light: the usual one goes chalky
    if (sp.parasol) { // the underside of it, behind her
      blob(g, 31, 15, 23, 18, (x, y, k) => { const a = Math.atan2((y - 15) / 18, (x - 31) / 23), rib = Math.abs(((a / 0.785 + 8.5) % 1) - 0.5); return x > 47 || x < 0 || y < 0 ? null : k > 0.9 ? SILK[3] : rib < 0.05 ? SILK[0] : x + y < 40 ? '#5a5074' : SILK[2]; });
      for (const [x, y, n] of [[13, 27, 3], [43, 30, 4], [38, 32, 2]]) R(g, x, y, 1, n, SILK[1]);
    }
    if (sp.club) { R(g, 40, 8, 5, 40, BONE[2]); R(g, 40, 8, 1, 40, BONE[3]); R(g, 44, 8, 1, 40, BONE[1]); blob(g, 39, 6, 4, 4.4, (x, y) => (x + y < 44 ? BONE[3] : BONE[2])); blob(g, 45, 6, 3.6, 4.4, (x, y) => (x > 47 ? null : x + y < 50 ? BONE[2] : BONE[1])); R(g, 42, 3, 1, 4, BONE[0]); R(g, 41, 20, 1, 6, BONE[1]); }
    if (sp.wings) for (const m of [-1, 1]) { blob(g, 24 + m * 17, 30, 7, 11, (x, y, k) => (k > 0.72 ? '#8fd0ea' : (x + y) % 5 === 0 ? '#ffd3ec' : '#d8f7ff')); }
    if (cut === 'long') { blob(g, 24, cy + 6, rx + 3.4, 19, (x, y, k) => lit(H, x, y, k, 1.7)); }
    if (LOCKS[cut] && LOCKS[cut].behind) LOCKS[cut].behind(P);
    if (cut === 'bun') blob(g, sp.capped ? 24 + rx : 24, sp.capped ? cy + 8 : cy - 14, 6, 5, (x, y, k) => lit(H, x, y, k, 2.4));
    // shoulders and neck
    const sw = (broad ? 21 : small ? 14 : 17) + bulk * (broad ? 1.6 : 2);
    blob(g, 24, 51, sw, 13, (x, y, k) => (y > 47 ? null : pick4(T, 2 + (x < 22 && k > 0.62 && k < 0.88 ? 0.8 : 0) - (x > 29 && k > 0.45 ? 0.9 : 0))));
    R(g, 20, cy + 9, 8, 8, K[1]); R(g, 20, cy + 9, 3, 8, K[2]);
    if (sp.robe) { for (let i = 0; i < 6; i++) { R(g, 17 + i, 40 + i, 3, 2, T[3]); R(g, 28 - i, 40 + i, 3, 2, T[1]); } }
    else if (sp.apron) { R(g, 15, 42, 18, 6, '#fbf3df'); R(g, 31, 42, 2, 6, '#dccdc8'); R(g, 16, 38, 2, 5, '#fbf3df'); R(g, 30, 38, 2, 5, '#dccdc8'); }
    else { R(g, 18, 39, 12, 2, T[3]); R(g, 19, 41, 10, 1, T[1]); }
    if (sp.coat) for (const m of [-1, 1]) for (let y = 38; y < 48; y++) { const a = 5 + Math.max(0, 44 - y) * 0.25, b = Math.min(sw - 1, 6 + (y - 37) * 2.6); for (let i = Math.round(a); i <= b; i++) R(g, 24 + m * i, y, 1, 1, i < a + 2 ? '#d3dae6' : m < 0 ? (i > b - 2 ? '#ffffff' : '#f1f4f8') : i > b - 3 ? '#b9c2d6' : '#e3e8f0'); }
    if (sp.club) { for (const [x, m] of [[6, 1], [36, -1]]) { R(g, x, 41, 7, 7, T[m > 0 ? 3 : 1]); R(g, x, 44, 7, 1, T[0]); } for (let i = 0; i < 8; i++) R(g, 16 + i * 2, 41 + i, 3, 2, T[0]); R(g, 21, 44, 2, 2, GOLD); for (const [x, y] of [[28, 44], [30, 45], [32, 44], [31, 46]]) R(g, x, y, 1, 1, '#6fb4e8'); }
    if (sp.mould) { R(g, 17, 37, 14, 3, '#fffdf6'); for (let x = 17; x < 31; x += 2) R(g, x, 40, 1, 1, '#fffdf6'); for (const [x, y, c] of [[12, 43, 1], [13, 44, 0], [34, 42, 1], [28, 45, 0], [20, 44, 1]]) R(g, x, y, 1, 1, c ? '#8f8690' : '#4a4350'); }
    if (sp.cloak) { const C = tones(sp.cloak); for (let i = 0; i < 8; i++) { R(g, 9 + i, 39 - (i >> 1), 5, 9 + (i >> 1), C[i < 4 ? 2 : 3]); R(g, 34 - i, 39 - (i >> 1), 5, 9 + (i >> 1), C[i < 4 ? 1 : 2]); } for (let y = 38; y < 48; y += 2) { R(g, 20, y, 1, 1, C[3]); R(g, 27, y, 1, 1, C[1]); } }
    if (sp.rig) for (const x of [16, 31]) { R(g, x, 37, 2, 11, '#5d5f74'); R(g, x, 37, 1, 11, '#9a9cb4'); R(g, x, 42, 2, 1, GOLD); }
    if (sp.hunch) { R(g, 15, 43, 5, 4, mix(sp.top, '#a08a6c', 0.5)); for (const [x, y] of [[14, 43], [20, 45], [17, 42], [16, 47]]) R(g, x, y, 1, 1, '#d8c8a4'); }
    if (sp.glasses) { for (let i = 0; i < 7; i++) { R(g, 15 + i, 38 + i, 3, 4, '#e8dcc0'); R(g, 31 - i, 38 + i, 3, 4, '#c8b8a4'); } R(g, 15, 38, 1, 1, GOLD); R(g, 33, 38, 1, 1, GOLD); }
    if (sp.scarf) { const C = tones(sp.scarf); blob(g, 24, cy + 14, 13.5, 5, (x, y) => (y > 47 ? null : (x + y) % 7 < 2 ? C[3] : y > cy + 16 ? C[1] : C[2])); for (let y = cy + 15; y < 48; y++) { R(g, 29, y, 7, 1, (y - cy) % 6 < 2 ? C[3] : C[2]); R(g, 34, y, 2, 1, C[1]); } }
    // ears, then the head
    for (const m of [-1, 1]) {
      if (sp.horns) for (let i = 0; i < 9; i++) R(g, Math.round(24 + m * (rx - 1 + i) - (m < 0 ? 1 : 0)), Math.round(cy - 1 + i * 0.7), 2, 5 - (i > 6 ? 2 : 0), i > 1 && i < 6 && m ? mix(sp.skin, '#e0607a', 0.18) : K[m < 0 ? 2 : 1]);
      else if (sp.ears) for (let i = 0; i < 9; i++) R(g, Math.round(24 + m * (rx - 1 + i * 0.95) - (m < 0 ? 1 : 0)), Math.round(cy + 1 - i * 0.85), 2, Math.max(1, 6 - (i * 0.6 | 0)), i < 4 && i > 0 ? mix(sp.skin, '#e0607a', 0.25) : K[m < 0 ? 2 : 1]);
      else blob(g, 24 + m * rx, cy + 2, 2.6, 3.4, () => K[m < 0 ? 2 : 1]);
    }
    blob(g, 24, cy, rx, ry, (x, y, k) => lit(K, x, y, k, 2.15));
    blob(g, 24, cy + 4, rx - 0.6, ry - 3.4, (x, y, k) => lit(K, x, y, k, 2.15)); // cheeks
    for (const m of [-1, 1]) blob(g, 24 + m * 8, cy + 6, 2.8, 1.8, () => mix(sp.skin, '#ff6f7c', (mood === 'pleased' ? 0.42 : 0.26) * (deep ? 0.55 : 1)));
    if (freck) for (const [x, y] of [[15, 5], [17, 4], [18, 6], [30, 4], [32, 6], [31, 5]]) R(g, x, cy + y, 1, 1, K[1]);
    if (old) { for (const m of [-1, 1]) { R(g, 24 + m * 9 - 1, cy + 4, 3, 1, K[1]); R(g, 24 + m * 5 - 1, cy + 8, 1, 2, K[1]); } R(g, 20, cy - 6, 8, 1, K[1]); }
    // eyes
    const ey = cy - 1, dark = '#3a2440', brow = mix(sp.hair, '#3a2440', old ? 0.25 : 0.45);
    for (const m of [-1, 1]) {
      const x = m < 0 ? 16 : 28;
      if (shut) R(g, x, ey + 3, 4, 1, dark);
      else if (mood === 'pleased') { R(g, x, ey + 1, 4, 1, dark); R(g, x - 1, ey + 2, 1, 2, dark); R(g, x + 4, ey + 2, 1, 2, dark); R(g, x, ey + 2, 4, 1, eye); R(g, x + 1, ey + 3, 2, 1, dark); }
      else {
        const top = mood === 'cross' ? 1 : 0;
        R(g, x, ey + top, 4, 5 - top, '#fffdf8'); R(g, x + (m < 0 ? 1 : 0), ey + top, 3, 5 - top, eye); R(g, x + 1, ey + 1 + top, 2, 3 - top, dark); R(g, x + 1, ey + top, 1, 1, '#ffffff'); R(g, x, ey - 1 + top, 4, 1, dark); R(g, m < 0 ? x - 1 : x + 4, ey + top, 1, 1, dark);
      }
      if (!sp.nobrows) for (let i = 0; i < 5; i++) R(g, x + i - (m < 0 ? 1 : 0), ey - 4 + (mood === 'cross' ? (m < 0 ? i >> 1 : (4 - i) >> 1) + 1 : mood === 'pleased' ? -(i > 0 && i < 4 ? 1 : 0) : i === (m < 0 ? 0 : 4) ? 1 : 0), 1, old || (sp.beard && !sp.chin) ? 2 : 1, brow);
    }
    R(g, 23, cy + 4, nose > 0.6 ? 3 : 2, nose > 0.3 ? 2 : 1, deep ? mix(sp.skin, '#ffc890', 0.24) : K[1]); if (nose > 0.6) R(g, 23, cy + 3, 1, 1, K[3]);
    const lip = deep ? mix(sp.skin, '#e0707c', 0.5) : mix(sp.skin, '#8a2a48', 0.6);
    const mouth = () => { if (mood === 'pleased') { R(g, 20, cy + 8, 8, 1, lip); R(g, 21, cy + 9, 6, 1, '#fffaf0'); R(g, 22, cy + 10, 4, 1, lip); R(g, 19, cy + 7, 1, 1, lip); R(g, 28, cy + 7, 1, 1, lip); } else if (mood === 'cross') { R(g, 21, cy + 8, 6, 1, lip); R(g, 20, cy + 9, 1, 1, lip); R(g, 27, cy + 9, 1, 1, lip); } else { R(g, 21, cy + 8, 6, 1, lip); R(g, 20, cy + 7, 1, 1, lip); } };
    if (sp.chin) whiskersOn(P);
    else if (sp.beard) {
      const B = tones(sp.beard);
      blob(g, 24, cy + 13, rx + (broad ? 1 : -1.5), broad ? 11 : 7.5, (x, y, k) => (y < cy + 5 + (Math.abs(x - 24) < 7 ? 2 : 0) || y > 47 ? null : (x * 3 + (y >> 2)) % 7 === 0 ? B[1] : lit(B, x, y, k, 2.3)));
      R(g, 17, cy + 6, 14, 2, B[3]); R(g, 16, cy + 7, 3, 2, B[2]); R(g, 29, cy + 7, 3, 2, B[1]); R(g, 21, cy + 8, 6, 3, B[1]);
    }
    mouth();
    // hair in front
    const cap = (low, fn) => blob(g, 24, cy - 2, rx + 1.8, ry + 0.6, (x, y, k) => (y > low(x) || y < rim ? null : fn ? fn(x, y, k) : (x + (y >> 1)) % 6 === 0 && y > cy - 11 ? H[1] : lit(H, x, y, k, 2.4)));
    const edge = Math.abs, side = rx - 2.6;
    P.cap = cap;
    if (LOCKS[cut]) LOCKS[cut].front(P);
    else if (cut === 'swept') cap((x) => (edge(x - 24) > side ? cy + 1 : cy - 9 + (x - 14) * 0.42));
    else if (cut === 'long') cap((x) => (edge(x - 24) > side ? cy + 14 : cy - 10 + edge(x - 24) * 0.5));
    else if (cut === 'bun') cap((x) => (edge(x - 24) > side ? cy + 2 : cy - 9 + edge(x - 24) * 0.3));
    else if (cut === 'leafy') { cap((x) => (edge(x - 24) > side ? cy + 5 : cy - 6 + ((x * 5) % 7) * 0.5)); for (const [x, y, q] of [[14, -13, 4], [21, -16, 4.4], [29, -15, 4.4], [35, -11, 3.6]]) if (!sp.capped) blob(g, x, cy + y, q * 0.6, q, (i, j, k) => (i < x ? H[3] : H[2])); }
    else if (cut === 'tuft') { cap((x) => (edge(x - 24) > side ? cy + 2 : cy - 8 + ((x * 3) % 5) * 0.6)); for (const [x, y, q] of [[21, -15, 4], [26, -17, 5]]) if (!sp.capped) blob(g, x, cy + y, q * 0.7, q, (i) => (i < x ? H[3] : H[2])); }
    else if (cut === 'bald') { blob(g, 19, cy - 8, 4.4, 2.4, (x, y, k) => (k > 0.6 ? null : K[3])); R(g, 17, cy - 9, 4, 1, mix(K[3], '#ffffff', 0.6)); } // it takes a shine
    else cap((x) => (edge(x - 24) > side ? cy + 3 : cy - 7 + ((x * 3 + seed % 5) % 6) * 0.5 - (x > 27 ? 2 : 0)));
    if (sp.shades) { R(g, 13, ey - 1, 22, 2, '#2b2140'); for (const x of [14, 26]) { R(g, x, ey - 1, 8, 6, '#2b2140'); R(g, x + 1, ey, 3, 1, '#8f86c8'); R(g, x + 1, ey + 1, 1, 2, '#6a5fa8'); } }
    if (sp.pens) { for (const [x, m] of [[9, -1], [37, 1]]) { R(g, x, cy - 9, 2, 12, '#3b4a90'); R(g, x, cy - 9, 1, 12, '#8fa8e8'); R(g, x + m, cy - 13, 2, 4, '#ffe6a0'); } R(g, 21, cy + 11, 4, 1, '#3f62c8'); R(g, 23, cy + 10, 2, 1, '#3f62c8'); } // blue ink, on her chin
    if (sp.toffee) { R(g, 20, cy + 9, 8, 2, '#c07a2c'); R(g, 21, cy + 11, 5, 1, '#c07a2c'); R(g, 23, cy + 12, 1, 3, '#c07a2c'); R(g, 20, cy + 9, 3, 1, '#f0b45c'); }
    if (sp.bird) { R(g, 19, 1, 9, 5, '#5f8fc0'); R(g, 19, 1, 5, 2, '#a8cdec'); R(g, 26, 0, 6, 4, '#5f8fc0'); R(g, 32, 1, 2, 1, '#f0a83c'); R(g, 29, 1, 1, 1, '#1f1828'); R(g, 21, 5, 5, 1, '#f4e4c8'); R(g, 14, 2, 5, 2, '#3f6a9c'); }
    if (sp.specs) { const F = '#5a4668'; for (const x of [14, 26]) { R(g, x, ey - 2, 8, 1, F); R(g, x, ey + 6, 8, 1, F); R(g, x - 1, ey - 1, 1, 7, F); R(g, x + 8, ey - 1, 1, 7, F); R(g, x + 6, ey - 1, 1, 2, '#e4fbff'); } R(g, 23, ey, 2, 1, F); }
    if (sp.hat === 'pointed') { const B = tones(sp.hatCol || '#54469a'); for (let y = 0; y < cy - 7; y++) { const u = (y + 1) / (cy - 7), q = 2 + u * (rx - 2.4), x0 = 24 + (1 - u) ** 2 * 8; for (let x = Math.round(x0 - q); x <= x0 + q; x++) R(g, x, y, 1, 1, pick4(B, 2.5 - ((x - x0) / q) * 1.1 + ((y + (x >> 2)) % 9 === 0 ? -0.6 : 0))); } R(g, Math.round(24 - rx + 1), cy - 9, Math.round(rx * 2 - 2), 2, '#e2b04a'); R(g, 22, cy - 10, 4, 4, '#ffe08a'); blob(g, 24, cy - 6, 21, 3.2, (x, y) => (y > cy - 5 ? B[0] : x < 22 ? B[3] : B[2])); }
    if (sp.hat === 'fedora') { const B = tones(sp.hatCol || '#5a5060'); blob(g, 24, cy - 10, 12.5, 9, (x, y) => (y > cy - 7 || (x > 22 && x < 26 && y < cy - 16) ? null : pick4(B, 2.7 - ((x - 14) / 20) * 1.6))); R(g, 12, cy - 9, 24, 3, '#2a2030'); blob(g, 24, cy - 6, 20, 2.8, (x, y) => (y > cy - 6 ? B[0] : x < 22 ? B[3] : B[2])); }
    if (sp.hat === 'straw') { const B = PAL.thatch; blob(g, 24, cy - 10, 11, 9, (x, y) => (y > cy - 7 ? null : (x + y) % 3 === 0 ? B[2] : x < 21 ? B[4] : x > 30 ? B[2] : B[3])); R(g, 13, cy - 9, 22, 2, '#c8584a'); blob(g, 24, cy - 6, 22, 3.2, (x, y, k) => (y > cy - 5 ? B[1] : (x + y * 2) % 5 === 0 ? B[2] : x < 24 ? B[4] : B[3])); }
    if (sp.hat === 'cap') { const B = tones(sp.hatCol || '#c2452f'); blob(g, 24, cy - 7, rx + 1.6, 10, (x, y, k) => (y > cy - 5 ? null : x === 24 || edge(x - 24) === 7 ? B[1] : lit(B, x, y, k, 2.4))); blob(g, 25, cy - 4, 14, 2.6, (x, y) => (y > cy - 4 ? B[0] : B[2])); R(g, 23, cy - 18, 3, 2, B[3]); }
    if (sp.eyepatch) { for (let i = 0; i < 22; i++) R(g, 14 + i, ey - 5 + Math.round(i * 0.34), 1, 1, '#1f1828'); blob(g, 30, ey + 2.4, 4.6, 4.2, (x, y) => (x + y < 30 + ey ? '#4a3f58' : '#1f1828')); }
    if (sp.hat === 'tricorn') {
      const B = tones(sp.hatCol || '#2f2433'); blob(g, 24, cy - 11, 12, 8, (x, y) => (y > cy - 7 ? null : pick4(B, 2.8 - ((x - 14) / 20) * 1.5)));
      for (let x = 3; x < 46; x++) { const t = Math.abs(x - 24.5) / 21.5, y0 = Math.round(cy - 10 - t * t * 6), y1 = Math.round(cy - 5 - t * t * 5); for (let y = y0; y < y1; y++) R(g, x, y, 1, 1, y === y0 ? '#e2b04a' : y === y1 - 1 ? B[0] : B[x < 20 ? 3 : x < 34 ? 2 : 1]); }
      blob(g, 24, cy - 8, 2.4, 1.8, () => '#f6efe4'); R(g, 23, cy - 8, 1, 1, '#2b2140'); R(g, 25, cy - 8, 1, 1, '#2b2140');
    }
    if (sp.face && sp.hat) hatsOn(P);
    if (sp.glasses) { for (const x of [14, 27]) { R(g, x, ey - 2, 7, 1, GOLD); R(g, x, ey + 6, 7, 1, '#b98f3c'); R(g, x - 1, ey - 1, 1, 7, GOLD); R(g, x + 7, ey - 1, 1, 7, '#b98f3c'); R(g, x + 5, ey, 1, 2, '#e4fbff'); } R(g, 22, ey, 4, 1, GOLD); blob(g, 36, ey - 7, 4, 4, (x, y, k) => (k > 0.55 ? GOLD : x + y < 36 + ey - 7 ? '#d6f8ff' : '#6fd8f0')); R(g, 35, ey - 3, 1, 2, GOLD); } // and one of the spare lenses, slid up
    if (sp.horns) for (const m of [-1, 1]) for (let i = 0; i < 13; i++) { const x = 24 + m * (5 + Math.sin(i / 5) * 5), y = cy - 10 - i, n = i > 9 ? 2 : i > 5 ? 3 : 4; R(g, Math.round(x - n / 2), Math.round(y), n, 1, i % 3 === 0 ? BONE[0] : BONE[m < 0 ? 2 : 1]); if (i % 3) R(g, Math.round(x - n / 2), Math.round(y), 1, 1, BONE[3]); }
    if (sp.deep) DEEP_ART.face({ R, mix, tones, blob, pick4 }, { g, sp, cy, ey, rx, ry, K, H, T, mood, shut });
    selout(one);
    if (sp.tattoo) { // the Forest's marks, each in its own small light
      const ink = mix(sp.tattoo, '#f4e0ff', 0.35); for (const [x, y, w, hh] of [[23, cy - 7, 2, 1], [22, cy - 6, 1, 2], [25, cy - 6, 1, 2], [23, cy - 4, 2, 1], [14, cy + 6, 1, 3], [15, cy + 8, 3, 1], [15, cy + 5, 2, 1], [33, cy + 6, 1, 3], [30, cy + 8, 3, 1], [31, cy + 5, 2, 1], [22, cy + 13, 1, 3], [25, cy + 12, 1, 3], [23, cy + 16, 2, 1]]) R(g, x, y, w, hh, ink);
      aura(one, ink, sp.tattoo);
    }
    if (sp.moth) { for (const [x, y, w, hh, c] of [[6, 6, 1, 4, '#8a7660'], [2, 4, 4, 3, '#f2e6c4'], [7, 4, 4, 3, '#d8c79c'], [3, 7, 3, 2, '#d8c79c'], [7, 7, 3, 2, '#c0ab84'], [3, 5, 1, 1, '#8a7660'], [9, 5, 1, 1, '#8a7660'], [5, 3, 1, 1, '#8a7660'], [7, 3, 1, 1, '#8a7660']]) R(g, x, y, w, hh, c); }
    // a plain warm ground behind, darker to one side
    const c = cvs(48, 48), G = c.getContext('2d'); backing(G, sp);
    G.drawImage(one, 0, 0);
    return shelve(kept, key, c, sp.face ? SHELF * 2 : Infinity);
  }

  // -------------------------------------------------- faces for the Codex
  // People the Codex lists who do not stand in the game. What the vault says of
  // how somebody looks is drawn; where it says nothing they are kept plain. A look
  // does for most of them, with a thing or two laid over it.
  const CODEXFACES = (() => {
    const DK = '#33204a', TIN = ['#5d5f74', '#8f93b0', '#c4c9de', '#ffffff'];
    const own = (sp, mood) => { const c = cvs(48, 48); c.getContext('2d', { willReadFrequently: true }).drawImage(portrait(sp, mood), 0, 0); return c; };
    const over = (c, fn, edged = true) => { const o = cvs(48, 48), g = o.getContext('2d', { willReadFrequently: true }); fn(g); c.getContext('2d').drawImage(edged ? selout(o) : o, 0, 0); return c; };
    const onto = (c, fn) => over(c, fn, false);
    const round = (T, cx, cy, rx, ry, base = 2.3) => (x, y, k) => (y > 47 ? null : pick4(T, base - ((x - cx) / rx) * 0.8 - ((y - cy) / ry) * 0.7 - (k > 0.86 && x > cx ? 0.5 : 0)));
    const ball = (g, T, cx, cy, rx, ry, base) => blob(g, cx, cy, rx, ry, round(T, cx, cy, rx, ry, base));
    /** Every stripe of a pinstripe, on whatever is showing of a coat, and a shirt and tie in the neck of it. */
    const suit = (c, top, tie) => {
      const g = c.getContext('2d', { willReadFrequently: true }), a = g.getImageData(0, 0, 48, 48).data, T = tones(top), cloth = new Set(T), L = mix(top, '#e8def8', 0.5), B = tones(tie);
      for (let y = 39; y < 48; y++) for (let x = 0; x < 48; x++) { const k = (y * 48 + x) * 4; if (x % 3 === 1 && cloth.has(css([a[k], a[k + 1], a[k + 2]]))) R(g, x, y, 1, 1, L); }
      for (let y = 39; y < 48; y++) { const q = Math.max(1, Math.round(6 - (y - 39) * 0.6)); R(g, 24 - q - 2, y, 2, 1, T[3]); R(g, 24 + q, y, 2, 1, T[0]); R(g, 24 - q, y, q * 2, 1, '#fff8ea'); R(g, 24 + q - 1, y, 1, 1, '#dccfd8'); }
      R(g, 22, 40, 4, 2, B[2]); R(g, 22, 40, 2, 1, B[3]); R(g, 23, 42, 2, 6, B[2]); R(g, 24, 42, 1, 6, B[1]); return c;
    };
    const mug = (g, x, y, T) => { R(g, x, y, 9, 9, T[2]); R(g, x, y, 2, 9, T[3]); R(g, x + 7, y, 2, 9, T[1]); R(g, x, y, 9, 2, '#fff6e4'); R(g, x + 1, y + 1, 7, 1, '#7a4a34'); };
    const steam = (c, x, y) => onto(c, (g) => { for (const [i, j] of [[0, 0], [1, -1], [1, -2], [0, -3], [0, -4], [1, -5], [4, -1], [5, -2], [5, -3], [4, -4]]) R(g, x + i, y + j, 1, 1, '#fffdf6'); });
    return {
      'Ada Crane'() { // a gentleman of another age, with her own moustache
        const c = own({ size: 'm', skin: '#f0cdae', hair: '#6b3f2a', top: '#5a4a6e', cut: 'short', capped: true, bulk: -1 });
        over(c, (g) => { const B = tones('#4a4258'); blob(g, 24, 15, 12, 12, (x, y) => (y > 14 ? null : pick4(B, 2.8 - ((x - 15) / 18) * 1.7))); R(g, 12, 12, 24, 3, '#a83a52'); R(g, 12, 12, 9, 1, '#d8607a'); blob(g, 24, 15.5, 17.5, 2.2, (x, y) => (y > 16 ? B[0] : x < 22 ? B[3] : B[2])); });
        onto(c, (g) => {
          for (let i = 0; i < 6; i++) { R(g, 18 + i, 38 + i, 3, 2, '#fff8ea'); R(g, 27 - i, 38 + i, 3, 2, '#e2d4dc'); } R(g, 22, 40, 4, 3, '#a83a52'); R(g, 22, 40, 2, 1, '#d8607a'); R(g, 17, 44, 14, 4, '#c98a3c'); R(g, 17, 44, 14, 1, '#f0bc68'); R(g, 24, 45, 1, 3, '#8a5a34'); for (const y of [45, 47]) R(g, 25, y, 1, 1, '#ffe6a0'); for (let i = 0; i < 6; i++) R(g, 26 + i, 46 + (i > 1 && i < 5 ? 1 : 0), 1, 1, '#ffe08a');
          for (const x of [27, 32]) R(g, x, 21, 1, 7, GOLD); R(g, 28, 20, 4, 1, GOLD); R(g, 28, 28, 4, 1, '#b98f3c'); R(g, 32, 28, 1, 10, '#b98f3c'); R(g, 31, 22, 1, 2, '#e4fbff');
          const M = tones('#6b3f2a'); for (const m of [-1, 1]) for (const [i, j, w] of [[0, 30, 5], [4, 31, 5], [8, 30, 3], [10, 27, 2], [8, 26, 3], [7, 27, 1], [8, 28, 1]]) R(g, m < 0 ? 24 - i - w : 24 + i, j, w, i < 5 ? 2 : i === 10 ? 3 : 1, M[m < 0 ? 2 : 1]); R(g, 21, 30, 3, 1, M[3]);
        }); return c;
      },
      Dartha: () => own({ size: 's', skin: '#d8b8d8', hair: '#7fc48a', top: '#c8587a', wings: true, ears: true, cut: 'leafy' }),
      'Dean Alistair': () => own({ size: 'm', skin: '#f0d4bc', hair: '#eceaf0', top: '#e6e4ee', robe: true, ears: true, cut: 'long', beard: '#f2f0f4', chin: 'long', hat: 'pointed', hatCol: '#dcdaf0' }),
      'Evelyn Mirrorstone'() {
        const c = own({ size: 'm', skin: '#d9a783', hair: '#a6a6ae', top: '#6a4a92', robe: true, cut: 'tail' });
        return onto(c, (g) => { for (const x of [14, 27]) { R(g, x, 27, 7, 1, '#4a3a5c'); R(g, x - 1, 24, 1, 3, '#4a3a5c'); R(g, x + 7, 24, 1, 3, '#4a3a5c'); R(g, x + 5, 24, 1, 2, '#e4fbff'); } R(g, 22, 25, 4, 1, '#4a3a5c'); }); // rims on the lower half and none above
      },
      Jeremy: () => own({ size: 'm', skin: '#e2b08c', hair: '#5c4636', top: '#6d5a48', cut: 'swept' }, 'cross'), // it was a rude reply
      'Mark Thornbush'() {
        const c = own({ size: 's', skin: '#eec4a2', hair: '#8a5a3a', top: '#4f6a9e', robe: true, hat: 'pointed', hatCol: '#4f6a9e', cut: 'short' });
        return onto(c, (g) => { for (const [x, y] of [[14, 23], [15, 22], [16, 22], [17, 21], [18, 21], [29, 21], [30, 21], [31, 22], [32, 22], [33, 23]]) R(g, x, y, 1, 1, '#6a4030'); R(g, 21, 34, 7, 1, '#eec4a2'); for (const [x, y] of [[20, 35], [21, 34], [22, 34], [23, 35], [24, 35], [25, 34], [26, 34], [27, 35]]) R(g, x, y, 1, 1, '#a04a58'); R(g, 37, 23, 1, 1, '#c8ecff'); R(g, 36, 24, 3, 3, '#8fd4f4'); R(g, 36, 24, 1, 2, '#f2fcff'); R(g, 37, 27, 1, 1, '#5aa4d4'); });
      },
      Munge() { // eight feet of him, so he does not all fit
        const sp = { size: 'l', skin: '#c08e6c', hair: '#4a342c', top: '#3f3a48', cut: 'short', bulk: 2 }, K = tones(sp.skin), V = tones('#46414f'), c = cvs(48, 48), g = c.getContext('2d', { willReadFrequently: true }); backing(g, { top: '#9a6a8a' });
        over(c, (q) => { for (const m of [-1, 1]) ball(q, K, 24 + m * 16, 45, 10, 9.5, m < 0 ? 2.5 : 1.7); blob(q, 24, 50, 19, 13, (x, y) => (y > 47 ? null : pick4(V, 2.4 - ((x - 10) / 28) * 1.6))); for (const [x, y] of [[8, 41], [7, 44], [8, 46], [40, 41], [41, 44], [40, 46]]) R(q, x, y, 1, 2, V[x < 24 ? 3 : 1]); });
        const head = cvs(48, 48), hg = head.getContext('2d', { willReadFrequently: true }); // the head alone
        ball(hg, K, 24, 24, 15, 15, 2.5); ball(hg, K, 24, 30, 14.6, 9.5, 2.3); for (const m of [-1, 1]) ball(hg, K, 24 + m * 15, 25, 3, 4, m < 0 ? 2.4 : 1.4);
        const HR = tones(sp.hair); blob(hg, 24, 21, 16, 15, (x, y) => (y > (Math.abs(x - 24) > 12 ? 23 : 13 + ((x * 3) % 5) * 0.5) ? null : pick4(HR, 2.7 - ((x - 14) / 20) * 1.6))); selout(head); g.drawImage(head, 0, 0);
        return onto(c, (q) => {
          for (const x of [15, 28]) { R(q, x, 23, 5, 1, DK); R(q, x, 24, 5, 4, '#fffdf8'); R(q, x + 1, 24, 3, 4, '#6a4a34'); R(q, x + 2, 25, 1, 3, DK); R(q, x + 1, 24, 1, 1, '#ffffff'); } R(q, 14, 19, 6, 2, HR[1]); R(q, 28, 19, 6, 2, HR[1]); R(q, 14, 21, 2, 1, HR[1]); R(q, 32, 21, 2, 1, HR[1]); // soft-spoken, and careful with it
          ball(q, K, 24, 29.5, 3.4, 2.2, 1.9); R(q, 20, 34, 8, 1, '#8a4a48'); R(q, 19, 33, 1, 1, '#8a4a48'); R(q, 28, 33, 1, 1, '#8a4a48'); for (const x of [15, 30]) R(q, x, 31, 3, 1, mix(sp.skin, '#ff6f7c', 0.3));
          const B = tones('#d8323e'); R(q, 17, 40, 14, 6, B[0]); for (let i = 0; i < 5; i++) { R(q, 18 + i, 41 + (i >> 1), 1, 4 - (i >> 1), i < 2 ? B[3] : B[2]); R(q, 29 - i, 41 + (i >> 1), 1, 4 - (i >> 1), B[1]); } R(q, 23, 41, 2, 4, B[2]);
        });
      },
      Penny() {
        const H = tones('#7a4a34'), c = own({ size: 'm', skin: '#e8b892', hair: '#7a4a34', top: '#4a7ab0', robe: true, cut: 'long' });
        onto(c, (g) => { for (let x = 13; x < 36; x++) { const n = 19 + ((x * 5) % 3 === 0 ? 1 : 0); for (let y = 13; y < n; y++) R(g, x, y, 1, 1, (x + (y >> 1)) % 5 === 0 ? H[1] : x < 21 && y < 17 ? H[3] : x > 30 ? H[1] : H[2]); } });
        over(c, (g) => mug(g, 36, 38, tones('#e0627e'))); return steam(c, 37, 35); // the second of the day
      },
      'Red Lady'() { // one scarlet figure, and her face is her own business
        const c = cvs(48, 48), G = c.getContext('2d', { willReadFrequently: true }), S = tones('#d8243c'), D = ['#4a1030', '#7a1630', '#a81c36', '#d8243c'];
        for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) R(G, x, y, 1, 1, y < 33 ? mix('#7d879c', '#b4bccb', Math.min(1, Math.max(0, y / 33 + (rnd2(x, y) - 0.5) * 0.16))) : rnd2(x, y >> 1) > 0.7 ? '#8a96a8' : rnd2(x + 9, y) > 0.6 ? '#4f5a70' : '#647086');
        over(c, (g) => {
          blob(g, 24, 33, 13.5, 17, (x, y) => (y < 20 || y > 47 ? null : (x + (y >> 2)) % 5 === 0 ? D[0] : D[x < 20 ? 2 : 1])); blob(g, 24, 52, 15, 13, (x, y) => (y > 47 ? null : pick4(S, 2.6 - ((x - 13) / 22) * 1.8))); R(g, 21, 33, 7, 9, D[1]); R(g, 21, 33, 3, 9, D[2]);
          blob(g, 24, 27, 9, 10.6, (x, y) => (y < 25 ? D[1] : y < 28 ? D[2] : x < 21 ? '#f04a5a' : x < 28 ? D[3] : D[2])); R(g, 21, 33, 6, 1, D[0]); R(g, 22, 34, 4, 1, '#ff8a8a'); R(g, 23, 30, 2, 1, D[2]);
        });
        over(c, (g) => { for (let y = 3; y < 21; y++) { const u = (y - 3) / 18, q = 1.4 + u * 11, x0 = 24 + (1 - u) ** 2.2 * 13; for (let x = Math.round(x0 - q); x <= x0 + q; x++) R(g, x, y, 1, 1, pick4(S, 2.6 - ((x - x0) / q) * 1.2)); } R(g, 12, 18, 24, 2, D[0]); blob(g, 24, 22, 23, 4, (x, y) => (y > 23 ? S[0] : y > 22 ? S[1] : x < 24 ? S[3] : S[2])); });
        return over(c, (g) => { R(g, 39, 5, 1, 4, TIN[1]); ball(g, TIN, 39.5, 11.5, 2.9, 2.9, 2.2); R(g, 38, 10, 1, 1, '#ffffff'); });
      },
      Seamus() { // the face he was given
        const K = tones('#f2c8a4'), c = own({ size: 's', skin: '#f2c8a4', hair: '#f0d070', top: '#7a8a5a', cut: 'swept' }, 'calm');
        return onto(c, (g) => { R(g, 21, 29, 6, 3, K[2]); R(g, 20, 31, 8, 2, K[2]); R(g, 20, 31, 8, 1, K[3]); R(g, 20, 32, 8, 1, K[1]); R(g, 21, 32, 2, 1, K[0]); R(g, 25, 32, 2, 1, K[0]); });
      },
      'Slo Mo'() {
        const top = '#4a4668', K = tones('#d09a72'), c = suit(own({ size: 's', skin: '#d09a72', hair: '#2f2630', top, cut: 'short', bulk: 3 }), top, '#c8a03c');
        onto(c, (g) => { for (const x of [16, 28]) { R(g, x - 1, 25, 6, 2, K[2]); R(g, x - 1, 27, 6, 1, DK); } }); // in his own time
        over(c, (g) => { mug(g, 37, 38, tones('#8fc4d8')); }); return steam(c, 38, 35);
      },
      Snarfa() { // he looks like a dog, and he is not a dog, and nobody asks
        const c = cvs(48, 48), F = ['#8a5230', '#c98838', '#edb650', '#ffe09a'], E = ['#6e3f2c', '#a8682e', '#cf9040', '#eab860'], P = ['#5a4a86', '#7f6cb4', '#a592d8', '#cfc2f0'], C = tones('#2fa39a'); backing(c.getContext('2d'), { top: '#a592d8' });
        over(c, (g) => { blob(g, 24, 51, 19, 13, (x, y, k) => (y > 47 ? null : P[clamp(Math.round(2.3 - ((x - 12) / 26) * 1.6 + ((x * 7 + y * 5) % 5 === 0 ? 0.8 : (x * 3 + y) % 4 === 0 ? -0.7 : 0)), 0, 3)])); for (const m of [-1, 1]) for (let i = 0; i < 6; i++) R(g, m < 0 ? 15 + i : 30 - i, 38 + (i >> 1), 4, 5, P[m < 0 ? 3 : 1]); R(g, 24, 42, 1, 6, '#e8e4f4'); R(g, 23, 43, 1, 2, TIN[2]); });
        over(c, (g) => { ball(g, F, 24, 22, 12.6, 13, 2.5); ball(g, F, 24, 29, 10.4, 8.4, 2.4); for (const [x, y] of [[13, 31], [14, 33], [35, 30], [34, 33], [16, 35], [32, 35]]) R(g, x, y, 1, 2, F[1]); ball(g, ['#c9a070', '#eccf98', '#fff0cc', '#fffbe8'], 24, 30.5, 7.6, 5.8, 2.3); });
        over(c, (g) => { for (const m of [-1, 1]) { for (let i = 0; i < 22; i++) { const u = i / 21, w = 3 + Math.sin(u * 2.7) * 5.4, x0 = 24 + m * (12 + Math.sin(u * 1.9) * 4.6); for (let x = Math.round(x0 - w / 2); x <= x0 + w / 2; x++) R(g, x, 14 + i, 1, 1, pick4(E, (m < 0 ? 2.5 : 1.7) - ((x - x0) / w) * 1.3 - ((x * 5 + i * 3) % 11 === 0 ? 0.8 : 0))); } } });
        over(c, (g) => { blob(g, 24, 15, 13, 12.5, (x, y) => (y > 14 || (y > 9 && Math.hypot(x - 24, (y - 15) * 1.1) < 5.4) ? null : x === 24 || Math.abs(x - 24) === 8 ? C[1] : pick4(C, 2.8 - ((x - 14) / 20) * 1.6))); R(g, 11, 13, 26, 2, C[1]); R(g, 11, 13, 12, 1, C[3]); R(g, 23, 2, 3, 1, C[3]); }); // on backwards: the gap is at the front
        return onto(c, (g) => {
          blob(g, 24, 11.5, 4, 2, () => F[2]); R(g, 22, 10, 2, 2, F[3]); for (const x of [15, 28]) { R(g, x, 20, 5, 4, '#fffdf4'); R(g, x + 1, 21, 3, 3, '#7a4a2c'); R(g, x + 2, 21, 1, 3, DK); R(g, x + 1, 22, 1, 1, '#ffffff'); R(g, x - 1, 19, 7, 2, F[2]); R(g, x - 1, 21, 7, 1, F[0]); R(g, x, 24, 5, 1, F[1]); R(g, x + 1, 17, 4, 1, F[0]); }
          blob(g, 24, 27.4, 3.4, 2, () => DK); R(g, 22, 26, 2, 1, '#8a76a4'); R(g, 24, 29, 1, 3, F[0]); R(g, 20, 32, 9, 1, '#8a4a38'); R(g, 19, 31, 1, 1, '#8a4a38'); R(g, 29, 31, 1, 1, '#8a4a38'); for (const [x, y] of [[19, 28], [18, 30], [29, 28], [30, 30]]) R(g, x, y, 1, 1, '#c99a68');
        });
      },
      'Tommy Two Cheeks'() {
        const top = '#5a4a5e', K = tones('#ecb48c'), c = suit(own({ size: 's', skin: '#ecb48c', hair: '#8a4a2c', top, cut: 'short' }), top, '#4f9a8a');
        over(c, (g) => { for (const m of [-1, 1]) ball(g, K, 24 + m * 10, 33, 6, 5, m < 0 ? 2.8 : 2.1); });
        onto(c, (g) => { R(g, 18, 30, 12, 7, K[2]); R(g, 22, 34, 5, 1, '#a04a58'); R(g, 23, 30, 3, 2, K[1]); for (const x of [12, 32]) R(g, x, 33, 4, 2, mix('#ecb48c', '#ff6f7c', 0.45)); R(g, 13, 31, 1, 1, '#fff2dc'); const Q = tones('#8a4a2c'); R(g, 12, 15, 7, 1, Q[3]); R(g, 11, 16, 8, 3, Q[0]); R(g, 12, 19, 6, 1, Q[0]); R(g, 13, 17, 5, 2, '#4a2430'); R(g, 12, 20, 6, 1, Q[3]); }); // the brick
        return over(c, (g) => { const B = tones('#6a5870'), at = (x) => Math.round((x - 26) * 0.34); for (let x = 18; x < 40; x++) { const u = (x - 29) / 11.5, hh = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 11); for (let y = 15 - hh; y < 15; y++) R(g, x, y + at(x), 1, 1, y > 11 ? '#2a2030' : Math.abs(x - 28) < 2 && y < 6 ? B[1] : pick4(B, 2.7 - ((x - 18) / 20) * 1.5)); } for (let x = 10; x < 47; x++) R(g, x, 15 + at(x) - (x < 14 ? 1 : 0), 1, 3, B[x < 26 ? 3 : 2]), R(g, x, 17 + at(x), 1, 1, B[0]); });
      },
      Ziggy() {
        const top = '#3a3f66', c = suit(own({ size: 's', skin: '#e4ac84', hair: '#2a2430', top, cut: 'swept' }, 'cross'), top, '#d8323e');
        return onto(c, (g) => { R(g, 32, 43, 4, 1, '#fff8ea'); R(g, 33, 42, 2, 1, '#fff8ea'); R(g, 32, 44, 4, 1, '#c8bcd0'); });
      },
      'Bartholomew Groundshaker': () => own({ size: 'd', skin: '#d9a07a', hair: '#7a5236', beard: '#8a5e3c', top: '#5a7288', apron: true, cut: 'short' }),
      Calliope: () => onto(own({ size: 'm', skin: '#eccab0', hair: '#b2b0c6', top: '#eef0f8', cut: 'long', on: 'mist' }), (g) => { for (const x of [16, 28]) { R(g, x, 22, 4, 5, '#fffdf8'); const q = x < 20 ? x + 1 : x; ['#7a5ae0', '#3f8ee0', '#2fb8a0', '#8ccc4a', '#f0b83c'].forEach((col, i) => R(g, q, 22 + i, 3, 1, col)); R(g, x + 1, 23, 2, 3, DK); R(g, x + 1, 22, 1, 1, '#ffffff'); } for (let y = 38; y < 48; y++) for (let x = 0; x < 48; x++) { const v = low(x * 2 + 30, y * 4 + 9) * 0.6 + rnd2(x, y) * 0.16; if (v > 0.98 - (y - 37) * 0.066) R(g, x, y, 1, 1, v > 0.62 ? '#ffffff' : '#e6ebf6'); } }),
      Hailey() { // light, in a woman's shape
        const c = own({ size: 'm', skin: '#cdeeff', hair: '#f0fbff', top: '#dff6ff', cut: 'long', on: 'night' });
        return onto(c, (g) => {
          for (const x of [16, 28]) { R(g, x, 22, 4, 5, '#ffffff'); R(g, x, 23, 4, 4, '#5cc8f8'); R(g, x + 1, 24, 2, 2, '#1f7fd0'); R(g, x + 1, 23, 1, 1, '#ffffff'); R(g, x, 21, 4, 1, '#5a9cd0'); }
          for (let y = 36; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot((x - 24) / 23, (y - 49) / 13); if (d < 1 && (d < 0.72 || (x + y) & 1)) R(g, x, y, 1, 1, d < 0.6 ? '#ffffff' : d < 0.85 ? '#eafaff' : '#bfe8ff'); }
          for (const [x, y] of [[40, 10], [43, 15], [39, 5], [5, 30], [44, 27], [7, 12]]) { R(g, x, y - 1, 1, 3, '#dff6ff'); R(g, x - 1, y, 3, 1, '#dff6ff'); }
        });
      },
      'Halvard Ironspur'() { // one in each hand
        const c = own({ size: 'd', skin: '#c98a66', hair: '#8f3f2a', beard: '#8f3f2a', top: '#6a6f86', cut: 'short', on: 'swords' }), K = tones('#c98a66');
        return over(c, (g) => { for (const m of [-1, 1]) { const X = (v, w = 1) => (m < 0 ? v : 48 - v - w); R(g, X(3, 9), 36, 9, 2, '#e2b456'); R(g, X(3, 9), 36, 9, 1, '#ffe6a0'); R(g, X(6, 3), 38, 3, 9, '#7a3040'); ball(g, K, m < 0 ? 7.5 : 39.5, 42, 4, 3.4, m < 0 ? 2.5 : 1.9); for (const y of [40, 42, 44]) R(g, X(4, 5), y, 5, 1, K[1]); R(g, X(6, 3), 46, 3, 2, '#e2b456'); } });
      },
      Jimmy() { // about twelve
        const c = own({ size: 's', skin: '#efc09a', hair: '#5a3426', top: '#c8323e', cut: 'tuft' });
        onto(c, (g) => { for (const x of [16, 28]) { const Q = '#241c2e'; R(g, x, 23, 4, 2, Q); R(g, x + 1, 21, 2, 2, Q); R(g, x - 1, 25, 1, 4, Q); R(g, x + 4, 25, 1, 4, Q); R(g, x, 30, 4, 1, Q); R(g, x + 1, 31, 2, 3, Q); R(g, x + 1, 34, 1, 2, Q); } }); // stage paint, round the eyes
        return over(c, (g) => { for (let i = 0; i < 22; i++) { R(g, 46 - i * 0.16 | 0, 0, 0, 0, DK); R(g, 39, 14 + i, 4, 1, i % 4 === 0 ? TIN[2] : '#7a4a34'); R(g, 40, 14 + i, 1, 1, '#f4e8d4'); } R(g, 38, 6, 6, 8, '#a83a52'); R(g, 38, 6, 6, 1, '#e8788a'); for (const y of [7, 9, 11]) { R(g, 37, y, 1, 1, TIN[2]); R(g, 44, y, 1, 1, TIN[2]); } ball(g, tones('#e8b43c'), 42, 44, 9, 9, 2.3); R(g, 39, 36, 4, 8, '#7a4a34'); R(g, 40, 36, 1, 9, '#f4e8d4'); });
      },
      Ra() { // eagle-headed, golden
        const c = cvs(48, 48), G = c.getContext('2d', { willReadFrequently: true }), F = ['#a05a20', '#dc9428', '#ffc83c', '#fff0a0'];
        for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 23, y - 20), a = ((Math.atan2(y - 20, x - 23) / Math.PI * 8 + 16) % 1); R(G, x, y, 1, 1, d < 19 ? '#fff6cc' : d < 21 ? '#ffe28a' : a < 0.5 ? '#ffd46a' : '#ffbe58'); }
        over(c, (g) => { blob(g, 23, 52, 19, 13, (x, y) => (y > 47 ? null : pick4(tones('#d89a4a'), 2.5 - ((x - 10) / 26) * 1.5))); for (let y = 37; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 23, (y - 32) * 1.25); if (d < 17.5 && d > 5) R(g, x, y, 1, 1, d < 8 ? '#ffd45a' : d < 11 ? ((x + y) % 4 ? '#2f7fd0' : '#8fd4ff') : d < 13 ? '#ffd45a' : d < 16 ? (x % 4 ? '#d8404a' : '#ff9a8a') : '#e0982c'); } });
        over(c, (g) => {
          poly(g, 48, F[1], [30, 8, 37, 20, 36, 35, 33, 38, 30, 36, 27, 40, 23, 37, 19, 40, 16, 36, 13, 37, 13, 26]); ball(g, F, 23, 18, 13.4, 12.6, 2.6); poly(g, 48, F[2], [12, 20, 25, 28, 26, 36, 23, 36, 19, 39, 16, 35, 13, 36]);
          for (const [x, y] of [[16, 31], [21, 33], [26, 31], [30, 28], [29, 33], [32, 31], [31, 23], [33, 18], [27, 26]]) { R(g, x, y, 3, 1, F[1]); R(g, x + 1, y + 1, 1, 1, F[0]); R(g, x, y - 1, 2, 1, F[3]); } for (const [x, y] of [[34, 9], [36, 13], [37, 18]]) { R(g, x, y, 3, 2, F[1]); R(g, x + 2, y - 1, 2, 1, F[2]); }
        });
        over(c, (g) => { const B = ['#b8541e', '#ee8c2a', '#ffb23c', '#ffe08a']; poly(g, 48, B[2], [15, 15, 15, 26, 9, 26, 8, 29, 6, 34, 4, 34, 2, 28, 3, 21, 7, 16]); poly(g, 48, B[3], [15, 15, 15, 18, 8, 19, 4, 25, 3, 26, 3, 21, 7, 16]); poly(g, 48, B[1], [8, 25, 9, 27, 6, 34, 4, 34, 3, 30]); R(g, 8, 25, 8, 1, B[0]); poly(g, 48, B[1], [16, 26, 16, 29, 10, 28, 9, 26]); R(g, 9, 19, 2, 1, B[0]); });
        return onto(c, (g) => { R(g, 17, 16, 6, 5, '#fff8d8'); R(g, 18, 16, 4, 5, '#ff8a2c'); R(g, 19, 17, 2, 3, DK); R(g, 19, 17, 1, 1, '#ffffff'); R(g, 14, 14, 10, 2, F[0]); R(g, 23, 15, 3, 2, F[0]); R(g, 13, 13, 8, 1, F[3]); R(g, 22, 21, 6, 1, DK); R(g, 27, 20, 3, 1, DK); R(g, 17, 21, 6, 1, DK); });
      },
    };
  })();
  /** What else can stand behind a face than a plain warm ground. */
  const BEHIND = {
    mist(G) { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const v = low(x * 3 + 5, y * 2 + 40) - Math.abs(x - 24) * 0.012; R(G, x, y, 1, 1, v > 0.6 ? '#ffffff' : v > 0.42 ? '#f2f4fc' : v > 0.26 ? '#e4e8f6' : '#d2d9ee'); } },
    night(G) { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 24, y - 24) + rnd2(x, y) * 3; R(G, x, y, 1, 1, d < 19 ? '#6fb8ec' : d < 23 ? '#4a86cc' : d < 28 ? '#3a5fa8' : rnd2(x * 3, y + 7) > 0.985 ? '#e6f4ff' : '#2c3f82'); } },
    swords(G, sp) {
      backing(G, { top: sp.top }); const o = cvs(48, 48), g = o.getContext('2d', { willReadFrequently: true });
      for (const m of [-1, 1]) for (let y = 3; y < 37; y++) { const u = (36 - y) / 33, x = 6 - Math.sin(u * 2.5) * 5 + u * u * 6, w = u > 0.94 ? 2 : u > 0.86 ? 4 : 3 + Math.round(u * 2.6); for (let k = 0; k < w; k++) { const p = Math.round(x) + k; R(g, m < 0 ? p : 47 - p, y, 1, 1, k === 0 ? '#ffffff' : k === w - 1 ? '#8f9ac0' : '#cfd8ee'); } } // twin, and curved
      selout(o); G.drawImage(o, 0, 0);
    },
  };
  /** The 48 by 48 bust of somebody the Codex names, by the name of their page. A new canvas each time; null for anybody it does not know. */
  function codexFace(name) { return Object.prototype.hasOwnProperty.call(CODEXFACES, name) ? CODEXFACES[name]() : null; }

  // ================================================================ scenes
  const WETS = { road: 1, cobble: 1, cobble2: 1, brick: 1, rlstreet: 1, yard: 1, quadstone: 1, plug: 1, crater: 1, platform: 1, quay: 1 }, SNOWS = { ...TURF, road: 0.55, cobble: 0.7, cobble2: 0.55, brick: 0.6, rlstreet: 0.6, yard: 0.8, quadstone: 0.65, plug: 0.5, crater: 0.5, track: 0.45, crops: 0.5, cabbages: 0.4, onions: 0.45, platform: 0.65, wheat: 0.5, bridge: 0.7, candymoss: 0.9, candymoss2: 0.8, sand: 0.55, quay: 0.65, jetty: 0.6, slategrass: 1, slategrass2: 0.7 };
  for (const k in TURF) SNOWS[k] = 1;
  const drifts = new Map(), pools = new Map();
  /** What the weather leaves on the ground: puddles with rings in them, rings on open water, or snow. All of it runs on from cell to cell. */
  function lying(ctx, kind, x, y, dx, dy, t, near) {
    if (sky.kind === 'rain' || sky.kind === 'storm') {
      const sea = kind === 'water' || kind === 'sea' || kind === 'syrup';
      if (!sea && !WETS[kind]) return;
      let wet = sea;
      if (!sea) {
        const key = (x & 15) * 16 + (y & 15), side = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([i, j]) => !WETS[(near(i, j) || {}).g]), full = `${key}/${side}`;
        if (!pools.has(full)) {
          const c = cvs(16, 16), g = c.getContext('2d'); let n = 0;
          const at = (i, j) => { const X = (x & 15) * 16 + i, Y = (y & 15) * 16 + j, rim = Math.min(side[3] ? i : 9, side[1] ? 15 - i : 9, side[0] ? j : 9, side[2] ? 15 - j : 9); const U = X + wob[2][Y & 127] * 3 + wob[0][(X + Y) & 127] * 2, V = Y + wob[3][X & 127] * 2 + wob[1][(X - Y) & 127]; return low(U, V * 2) * 0.62 + patch(U / 2 + 30, V / 2 + 50) * 0.38 - (rim < 5 ? (5 - rim) * 0.08 : 0); };
          for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = at(i, j); if (v > 0.735) { n++; R(g, i, j, 1, 1, at(i, j - 1) <= 0.735 ? '#66749f' : at(i, j + 1) <= 0.735 ? '#cfe2f2' : (i + j * 3 + x * 16) % 23 < 4 && v > 0.77 ? '#bcd5ec' : '#93afd4'); } }
          pools.set(full, { c, wet: n > 70 });
        }
        const p = pools.get(full); ctx.drawImage(p.c, dx, dy); wet = p.wet;
      }
      if (wet && !still) { const b = t / 900 + rnd2(x + 5, y + 9) * 5, n = Math.floor(b), life = b - n, q = 1 + life * 4, px = dx + 8 + Math.round((rnd2(n, x * 9 + y) - 0.5) * 6), py = dy + 8 + Math.round((rnd2(y * 7 + x, n) - 0.5) * 6); ctx.globalAlpha = (1 - life) * 0.8; R(ctx, Math.round(px - q), py, 1, 1, '#ffffff'); R(ctx, Math.round(px + q), py, 1, 1, '#ffffff'); R(ctx, Math.round(px - q / 2), Math.round(py - q / 2), Math.round(q), 1, '#ffffff'); R(ctx, Math.round(px - q / 2), Math.round(py + q / 2), Math.round(q), 1, '#e4f0fb'); ctx.globalAlpha = 1; }
    } else if (sky.kind === 'snow' && SNOWS[kind]) {
      const deep = Math.round(sky.amount * 4), own = SNOWS[kind], side = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([i, j]) => SNOWS[(near(i, j) || {}).g] || own), key = `${deep}/${own}/${side}/${x & 7}/${y & 7}`;
      if (!drifts.has(key)) {
        const c = cvs(16, 16), g = c.getContext('2d');
        const at = (i, j) => { // how far above bare ground; two kinds of ground share the difference where they meet
          const X = (x & 7) * 16 + i, Y = (y & 7) * 16 + j; let q = own;
          for (const [k, d] of [[0, j], [1, 15 - i], [2, 15 - j], [3, i]]) if (d < 8) q += (side[k] - own) * 0.5 * (1 - d / 8);
          const U = X + wob[2][Y & 127] * 2.4, V = Y + wob[3][X & 127] * 2.4; return patch(U + 64, V + 32) * 0.62 + low(U, V) * 0.38 - (1.0 - q * (0.3 + deep * 0.13));
        };
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = at(i, j); if (v > 0) R(g, i, j, 1, 1, at(i, j + 1) <= 0 ? '#9fb0d6' : at(i, j + 2) <= 0 ? '#ccd8ee' : at(i, j - 1) <= 0 ? '#ffffff' : v > 0.34 ? '#f8faff' : v > 0.16 ? '#eef3fb' : '#e3eaf7'); }
        drifts.set(key, c);
      }
      ctx.drawImage(drifts.get(key), dx, dy);
    }
  }
  // Seaside: from the buffer, over the road, down the quay to the bollard, and into the sea. It is tight. It lies under people, so it is drawn with the ground.
  const ROPE = { x0: 16, y0: 5, x1: 28, y1: 21, c: null, art() {
    if (ROPE.c) return ROPE.c;
    const c = cvs(208, 272), g = c.getContext('2d'), run = (x0, y0, x1, y1, up0, up1) => {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))), at = (k) => [Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n)];
      for (let k = 0; k <= n; k++) { const [x, y] = at(k); R(g, x, y + Math.round(up0 + (up1 - up0) * k / n), 2, 1, 'rgba(40,38,92,.28)'); }
      for (let k = 0; k <= n; k++) { const [x, y] = at(k); R(g, x - 1, y, 4, 2, '#7a5650'); } for (let k = 0; k <= n; k++) { const [x, y] = at(k); R(g, x, y, 2, 2, k % 4 < 2 ? '#f6e6bc' : '#cfae7c'); }
    };
    run(195, 252, 10, 54, 12, 9); run(9, 50, 24, 14, 8, 1);
    for (const [q, col] of [[6, '#96d8e2'], [3, '#f4fdf6']]) for (let a = 0; a < 6.28; a += 0.15) R(g, Math.round(24 + Math.cos(a) * q), Math.round(14 + Math.sin(a) * q * 0.45), 1, 1, col); // where it goes in
    return (ROPE.c = c);
  } };
  /** The ground of one cell. `near(i, j)` is the cell that far away, for edges and corners. */
  function drawGround(ctx, c, x, y, dx, dy, t, near) {
    if (c.o === 'fence' && near) { fenceRun = 0; for (let i = 0; i < 4; i++) { const n = near(AROUND8[i][0], AROUND8[i][1]); if (n && (n.o === 'fence' || n.o === 'hay')) fenceRun |= 1 << i; } }
    if (near && (ROOFS[c.g] || WALLS[c.g])) {
      const h = houseAt(near, 0, 0);
      if (h) {
        if (ROOFS[h.kind].spire) { const n = [near(0, h.y - 1), near(h.x - 1, 0), near(h.x + h.w, 0)].find((q) => q && GROUND[q.g]); const under = n ? n.g : 'quadstone'; ctx.drawImage(groundTile(under, x, y, null), dx, dy); if (sky.amount > 0.25) lying(ctx, under, x, y, dx, dy, still ? 0 : t, near); } // there is sky round a spire, so there has to be ground behind it
        houseCell(ctx, h, 0, 0, dx, dy);
        fitting(ctx, c.g, h, dx, dy);
        return;
      }
    }
    if (GROUND[c.g]) {
      const T = still ? 0 : t;
      const f = c.g === 'water' ? Math.floor(T / 420 + ((x * 3 + y * 5) & 7) * 0.12) & 3 : c.g === 'syrup' ? Math.floor(T / 1300 + ((x * 3 + y * 5) & 7) * 0.12) & 3 : c.g === 'sea' ? Math.floor(T / 760) & 3 : c.g === 'sewerwater' ? Math.floor(T / 380) & 3 : GROUND[c.g].pace ? Math.floor(T / GROUND[c.g].pace) % GROUND[c.g].frames : c.g === 'wheat' ? 1 + Math.round(Math.sin(T / 640 - x * 0.45 + y * 0.2) * 0.9 * (0.6 + 0.4 * Math.sin(T / 2900))) : 0;
      ctx.drawImage(groundTile(c.g, x, y, near, f), dx, dy); mark(ctx, c.g, x, y, dx, dy);
      if ((c.g === 'water' || c.g === 'sea') && !still) { const b = Math.floor(T / 260), k = rnd2(x * 7 + y * 131, b >> 2); if (k > 0.94) { const px = dx + 3 + ((k * 7919) % 10 | 0), py = dy + 4 + ((k * 104729) % 9 | 0), n = b & 3; R(ctx, px, py, 1, 1, '#ffffff'); if (n === 1 || n === 2) { R(ctx, px - 1, py, 3, 1, '#ffffff'); R(ctx, px, py - 1, 1, 3, '#ffffff'); } } }
    } else ctx.drawImage(art[c.g], dx, dy);
    if (sky.amount > 0.25 && near) lying(ctx, c.g, x, y, dx, dy, still ? 0 : t, near);
    if (near && x >= ROPE.x0 && x <= ROPE.x1 && y >= ROPE.y0 && y <= ROPE.y1) { const end = near(ROPE.x1 - x, ROPE.y1 - y); if (end && end.o === 'bufferrope') ctx.drawImage(ROPE.art(), (x - ROPE.x0) * 16, (y - ROPE.y0) * 16, 16, 16, dx, dy, 16, 16); }
    if (c.over === 'rail') R(ctx, dx, dy + 11, 16, 5, SHADOW);
    if (!near) return;
    const done = []; // eaves and shade from the houses next door; there can be one each side
    for (let i = 0; i < 8; i++) {
      const [a, b] = AROUND8[i], n = near(a, b);
      if (!n || !(ROOFS[n.g] || WALLS[n.g])) continue;
      const h = houseAt(near, a, b);
      if (h && !done.includes(h.x * 64 + h.y)) { done.push(h.x * 64 + h.y); houseCell(ctx, h, 0, 0, dx, dy); }
    }
  }

  // ------------------------------------------------------- weather and light
  /** The colour of the light at an hour, laid over an outdoor map by multiplying. White is plain day. */
  const HOURS = [[0, '#7480cc'], [4.5, '#7883cc'], [6, '#dcaac4'], [7, '#ffe0c8'], [8.5, '#fff6e6'], [10, '#ffffff'], [15.5, '#ffffff'], [17.5, '#ffecc4'], [18.8, '#ffcaa6'], [19.8, '#cda2c8'], [21, '#8088d0'], [24, '#7480cc']];
  const lightAt = (hour) => { let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] <= hour) i++; const [a, p] = HOURS[i], [b, q] = HOURS[i + 1]; return mix(p, q, clamp((hour - a) / (b - a), 0, 1)); };
  /** How far the lamps are up: 0 by day, 1 by night. */
  const lampsAt = (hour) => clamp(hour > 12 ? (hour - 17.8) / 1.4 : (7 - hour) / 1.2, 0, 1);
  // Some places have light of their own, on top of the hour.
  const MOOD = { lastfarm: '#fbf3e4', lake: '#dfe9f2', candywood: '#fff2ee' };

  const glows = new Map();
  /** A soft round light in four steps, so it sits with the pixels. */
  function glow(q, col) {
    const key = q + col;
    if (!glows.has(key)) {
      const c = cvs(q * 2, q * 2), g = c.getContext('2d'), [r0, g0, b0] = rgb(col);
      for (const [k, a] of [[1, 0.035], [0.86, 0.04], [0.7, 0.07], [0.52, 0.12], [0.3, 0.16]]) blob(g, q - 0.5, q - 0.5, q * k, q * k * 0.9, () => `rgba(${r0},${g0},${b0},${a})`);
      glows.set(key, c);
    }
    return glows.get(key);
  }
  /** A tile of drifting stuff. `cut` is how much of it is clear; it comes in three thicknesses. */
  function drift(w, hh, seed, cut, col, sx, sy, alphas) {
    const c = cvs(w, hh), g = c.getContext('2d'), im = g.createImageData(w, hh), q = rgb(col), r = rngFrom(hash(seed)), nx = w / sx, ny = hh / sy;
    const pts = Array.from({ length: nx * ny }, r), pt2 = Array.from({ length: nx * ny * 4 }, r);
    const at = (P, X, Y, W, HH) => { const a = Math.floor(X), b = Math.floor(Y), u = (X - a) ** 2 * (3 - 2 * (X - a)), v = (Y - b) ** 2 * (3 - 2 * (Y - b)), p = (i, j) => P[(j % HH) * W + (i % W)]; return (p(a, b) * (1 - u) + p(a + 1, b) * u) * (1 - v) + (p(a, b + 1) * (1 - u) + p(a + 1, b + 1) * u) * v; };
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const v = (at(pts, x / sx, y / sy, nx, ny) * 0.68 + at(pt2, x / sx * 2, y / sy * 2, nx * 2, ny * 2) * 0.32 - cut) / (1 - cut), k = v <= 0 ? 0 : v < 0.22 ? 1 : v < 0.48 ? 2 : 3;
      if (k) im.data.set([q[0], q[1], q[2], alphas[k - 1] * 255], (y * w + x) * 4);
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  let weather = null;
  function makeWeather() {
    weather = {
      mist: drift(256, 128, 'mist', 0.42, '#f2fbff', 64, 16, [0.11, 0.19, 0.27]),
      cloud: drift(512, 512, 'cloud', 0.56, '#2c3a78', 128, 128, [0.05, 0.09, 0.12]),
      fog: drift(256, 256, 'fog', 0.3, '#ffb3d6', 64, 32, [0.3, 0.5, 0.68]),
    };
  }
  const wrap = (v, n) => ((v % n) + n) % n;
  function lay(ctx, c, ox, oy, VW, VH) { // tile a picture over the view
    for (let y = -Math.round(wrap(oy, c.height)); y < VH; y += c.height) for (let x = -Math.round(wrap(ox, c.width)); x < VW; x += c.width) ctx.drawImage(c, x, y);
  }
  const known = new WeakMap();
  /** What on a map smokes or shines, found once. */
  // Things that give light after dark: [x and y of the light from the cell, reach, colour, how much it flickers].
  const LIGHTS = { campfire: [8, 6, 84, '#d8743c', 1], candles: [8, 6, 30, '#c98440', 0.6], cargocar: [8, 12, 30, '#2f6fd0', 0], cabbagecar: [8, 12, 30, '#2f6fd0', 0], cabbagehalf: [8, 12, 30, '#2f6fd0', 0], chaincar: [8, 12, 30, '#2f6fd0', 0], onioncar: [8, 12, 30, '#2f6fd0', 0], coach: [8, -14, 44, '#d8a050', 0], trolley: [8, 12, 30, '#2f6fd0', 0], beacon: [8, -28, 92, '#d8a050', 0.4] };
  function about(m) {
    let a = known.get(m);
    if (a) return a;
    a = { smoke: [], panes: [], lamps: [], lights: [], doors: [], spores: [] };
    const g = (x, y) => (y >= 0 && y < m.h && x >= 0 && x < m.w ? m.cells[y][x].g : '');
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const c = m.cells[y][x]; if (c.g === 'stationfloor') a.roofed = true;
      if (ROOFS[c.g] && g(x - 1, y) !== c.g && g(x, y - 1) !== c.g) {
        let w = 0; while (g(x + w, y) === c.g) w++;
        const h = { kind: c.g, w };
        if (hasChimney(h)) a.smoke.push([x * TS + chimneyAt(h) + 5, y * TS - 11]);
        if (c.g === 'roof_drum') for (const k of [0.24, 0.62]) a.panes.push([x * TS + Math.round(w * 16 * k) + 4, y * TS + 23, 8, 7]);
      }
      if (c.g === 'wall_window') a.panes.push([x * TS + 4, y * TS + 2, 8, 8]);
      if (c.g === 'spirewin') a.panes.push([x * TS + 5, y * TS + 2, 6, 10]);
      if (c.g === 'wall_shop') a.panes.push([x * TS + 1, y * TS + 3, 14, 8]);
      if (/^wall_[ws][ih]/.test(c.g) && y + 1 < m.h) { const o = m.cells[y + 1][x].o, l = x && m.cells[y + 1][x - 1].o; if (o === 'awning_butcher' || l === 'awning_butcher' || o === 'stall' || l === 'stall') a.panes.pop(); } // something stands in front of it
      if (LIGHTS[c.o]) a.lights.push([x * TS + LIGHTS[c.o][0], y * TS + LIGHTS[c.o][1], ...LIGHTS[c.o].slice(2)]);
      if (c.g === 'track') a.lights.push([x * TS + 8, y * TS + 8, 13, '#2f5fc0', 0]);
      if (c.o === 'lamp') a.lamps.push([x * TS + 8, y * TS - 11]);
      if (c.o === 'bigmush') a.spores.push([x * TS + 8, y * TS - 30]);
    }
    known.set(m, a);
    return a;
  }
  // What the wind carries over each map: [colours, how many, speed across, speed down].
  const BLOWN = {
    square: [['#ffb3d1', '#ffd6e6', '#fff4f8'], 14, 11, 9], road: [['#fffdf0', '#fff3b8'], 12, 16, 4],
    candywood: [['#ffffff', '#ffd2e4', '#fff0c0'], 18, 5, 7], seaside: [['#ffffff', '#eefaff'], 9, 34, 3],
    lastfarm: [['#e6b04e', '#c98a3a', '#f3d27a'], 12, 26, 8], lake: [['#d98a3e', '#b5633a', '#e6b04e'], 16, 15, 11],
  };
  let edgeFog = null;
  /** The pink fog past the Red Line, thickening away from it: two sheets the size of the map, that slide against each other. */
  function redline(m) {
    if (edgeFog && edgeFog.m === m) return edgeFog.sheets;
    const W = m.w * TS + 48, H = m.h * TS + 48;
    const sheets = [0, 1].map((n) => {
      const c = cvs(W, H), g = c.getContext('2d');
      lay(g, weather.fog, n * 97, n * 61, W, H);
      g.globalCompositeOperation = 'destination-in';
      const d = 1 / Math.SQRT2, from = ((24 + 14 + 1.5) * TS + 48) * d, to = from + 17 * TS * d, gr = g.createLinearGradient(from * d, from * d, to * d, to * d);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.42)'); gr.addColorStop(1, 'rgba(0,0,0,.95)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      return c;
    });
    edgeFog = { m, sheets };
    return sheets;
  }
  const vig = new Map();
  function vignette(VW, VH) { // indoors: the corners of the room are dim
    const key = VW * 4096 + VH;
    if (!vig.has(key)) {
      if (vig.size > 4) vig.clear();
      const c = cvs(VW, VH), g = c.getContext('2d'), k = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.42, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.56);
      k.addColorStop(0, 'rgba(22,10,30,0)'); k.addColorStop(1, 'rgba(22,10,30,.46)'); g.fillStyle = k; g.fillRect(0, 0, VW, VH);
      vig.set(key, c);
    }
    return vig.get(key);
  }

  /** Rain, snow, or the streaks a wind makes. All of it hangs in the world, so it does not slide with the camera. */
  function falling(ctx, T, v) {
    const { cx, cy, VW, VH } = v, n = Math.round(((VW * VH) / 64000) * (10 + sky.amount * 170)), storm = sky.kind === 'storm', W = VW + 40, H = VH + 40;
    if (still) return; // the wet ground, the snow and the grey light still tell it
    if (sky.kind === 'rain' || storm) {
      const lean = storm ? 0.55 : 0.22;
      for (let i = 0; i < n; i++) {
        const k = rnd2(i, 3), y = wrap(rnd2(i, 8) * 997 + (T / 1000) * (230 + k * 120) - cy, H) - 20, x = wrap(k * 1409 - (T / 1000) * (230 + k * 120) * lean - cx, W) - 20, len = 4 + Math.round(k * 4);
        ctx.globalAlpha = 0.34 + k * 0.3; for (let j = 0; j < len; j += 2) R(ctx, Math.round(x - j * lean), Math.round(y + j), 1, 2, '#dcebfa');
      }
      for (let i = 0; i < n / 5; i++) { const b = T / 260 + rnd2(i, 12) * 40, q = Math.floor(b), f = b - q, x = Math.floor(wrap(rnd2(i, q) * 1301 - cx, VW)), y = Math.floor(wrap(rnd2(q, i) * 1103 - cy, VH)); ctx.globalAlpha = (1 - f) * 0.7; R(ctx, x - 1 - (f > 0.5 ? 1 : 0), y - (f > 0.5 ? 1 : 0), 1, 1, '#f2f8ff'); R(ctx, x + 1 + (f > 0.5 ? 1 : 0), y - (f > 0.5 ? 1 : 0), 1, 1, '#f2f8ff'); }
      if (storm) { const b = Math.floor(T / 11000), k = T - b * 11000 - rnd2(b, 71) * 7000; if (k > 0 && k < 700) { ctx.globalAlpha = Math.sin((k / 700) * Math.PI) * 0.2; R(ctx, 0, 0, VW, VH, '#e8ecff'); } } // sheet lightning: one slow swell, never a flicker
    } else if (sky.kind === 'snow') {
      for (let i = 0; i < n * 1.6; i++) { const k = rnd2(i, 3), y = wrap(rnd2(i, 8) * 997 + (T / 1000) * (16 + k * 22) - cy, H) - 20, x = wrap(k * 1409 + Math.sin(T / 1400 + i) * 9 + (T / 1000) * 6 - cx, W) - 20, q = k > 0.72 ? 2 : 1; ctx.globalAlpha = 0.65 + k * 0.35; R(ctx, Math.round(x), Math.round(y), q, q, '#ffffff'); }
    } else for (let i = 0; i < 5 + sky.amount * 9; i++) { // a wind you can see
      const b = T / 1500 + rnd2(i, 5) * 9, q = Math.floor(b), f = b - q, x0 = wrap(rnd2(i, q) * 1709 - cx, W) - 60 + f * 90, y0 = wrap(rnd2(q, i + 9) * 1201 - cy, VH);
      ctx.globalAlpha = Math.sin(f * Math.PI) * 0.5; for (let j = 0; j < 26; j++) R(ctx, Math.round(x0 + j), Math.round(y0 + Math.sin((j + f * 40) / 7) * 1.6), 1, 1, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  /** How far a wet sky dims everything under it. */
  const greyed = () => mix('#ffffff', sky.kind === 'storm' ? '#8c96bc' : '#b4bfd8', Math.min(1, sky.amount * 1.3));

  // The clock jumps when somebody travels or sleeps. The light does not: it goes forward from the old hour to the new one, in one to four and a half
  // seconds, or twice that if there was a night in between. If you spent that night getting somewhere, it is still dark when you get there, for a second.
  const DARK = 4.5, STILL_DARK = 1000;
  const dusk = { to: null, from: 0, span: 0, run: 0, last: 0, day: 0, map: '', night: false, behind: false, veil: '#ffffff', was: '#ffffff', shown: 12, abed: false, awake: 1, seen: '' }; // awake: how far up the lights are of the people who go to bed early
  /** The next picture is not a later moment of the last one: somebody has been at the title, and it may be another game. */
  const settle = () => { dusk.to = null; };
  /** The hour to light a map by. `day` goes up by one each night, and `covered` is while the curtain is down. The answer is how much of the change has happened, 0 to 1. */
  const late = (hour) => hour >= 22.5 || hour < 5.5; // some people have gone to bed, and their windows are dark
  function easing(hour, t, map, day, covered) {
    const D = dusk, gone = clamp(t - D.last, 0, 100); D.run += gone; D.last = t;
    if (D.to == null || still) { D.to = D.from = hour; D.span = 0; D.was = null; D.behind = false; }
    else if (hour !== D.to) { D.from = D.shown; D.span = wrap(hour - D.shown, 24); D.to = hour; D.was = D.veil; D.run = 0; D.night = day > D.day; D.behind = !!covered; D.abed = late(D.from); }
    if (D.behind && map !== D.map && D.night) { D.from = hour >= DARK && hour < 19 ? DARK : hour; D.span = hour - D.from; D.was = null; D.abed = false; }
    if (D.behind) { D.run = D.night && map !== D.start ? -STILL_DARK : 0; if (!covered) D.behind = false; } // nothing happens where it cannot be seen
    else D.start = map;
    D.map = map; D.day = day;
    const u = D.span ? clamp(D.run / (clamp(700 + D.span * 350, 1000, 4500) * (D.night ? 2 : 1)), 0, 1) : 1, k = u * u * (3 - 2 * u);
    if (k === 1) D.was = null;
    D.shown = k === 1 ? hour : wrap(D.from + D.span * k, 24);
    if (k === 1 || late(hour) || hour > 12) D.abed = late(D.shown); // on the way to day, nobody lights a window: what is lit goes out as it gets light
    { const w = D.abed ? 0 : 1; D.awake = still || D.behind || map !== D.seen ? w : D.awake + clamp(w - D.awake, -gone / 1500, gone / 1500); D.seen = map; }
    return k;
  }

  // Somebody is in, and will come to the door: a lit fanlight, light under the
  // door and on the step, and now and then whoever it is, walking past inside.
  const stood = []; // the people drawn since the last drawOver, because one of them may be at the door
  let porch = null, spill = null;
  function inside(ctx, x, y, T, cx, cy, k) {
    if (!porch) { porch = cvs(16, 16); spill = cvs(24, 9); }
    const g = porch.getContext('2d'), px = x * TS - cx, py = y * TS - cy;
    g.clearRect(0, 0, 16, 16);
    R(g, 6, 2, 4, 1, '#ffd98a'); R(g, 5, 3, 6, 2, '#ffd98a'); R(g, 5, 3, 3, 1, '#fff2bc'); R(g, 7, 2, 1, 3, '#a8683c'); // the fanlight
    R(g, 4, 12, 8, 1, 'rgba(255,170,80,.45)'); R(g, 4, 13, 8, 1, '#fff2bc'); R(g, 3, 14, 10, 1, '#ffcf7c'); R(g, 1, 15, 14, 1, 'rgba(255,176,92,.75)'); R(g, 3, 15, 10, 1, '#f4b468');
    const walk = wrap(T / 1100 + rnd2(x, y) * 9, 9); if (!still && walk < 1) { const i = Math.floor(walk * 11) + 2, a = Math.max(4, i), b = Math.min(12, i + 3); if (b > a) { R(g, a, 13, b - a, 1, '#8a5a44'); R(g, a, 14, b - a, 1, '#b07c54'); } }
    const q = spill.getContext('2d'); q.clearRect(0, 0, 24, 9);
    for (let j = 0; j < 9; j++) R(q, 7 - (j >> 1), j, 10 + (j >> 1) * 2, 1, `rgba(232,154,74,${j < 3 ? 0.34 : j < 6 ? 0.22 : 0.11})`); // out over the ground, wider as it goes
    g.globalCompositeOperation = q.globalCompositeOperation = 'destination-out'; // whoever is at the door has their back to us, and the light is on the other side of them
    for (const [c, sx, sy, qx, qy] of stood) if (Math.abs(qx + CX - px) < 30 && qy + CY > py - 4 && qy + CY < py + 40) { g.drawImage(c, sx, sy, CW, CH, qx - px, qy - py, CW, CH); q.drawImage(c, sx, sy, CW, CH, qx - px + 4, qy - py - 16, CW, CH); }
    g.globalCompositeOperation = q.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k; ctx.drawImage(porch, px, py);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(spill, px - 4, py + 16); ctx.drawImage(glow(22, '#e89a4a'), px + 8 - 22, py + 13 - 22);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  /**
   * Weather, light and anything overhead. v = { cx, cy, VW, VH, x0, x1, y0, y1, night, hour, weather, home }, in world pixels; `hour` runs 0 to 24.
   * `day` is a number that goes up each night, and `covered` is true while something hides the map: the light waits until it can be seen.
   * `home` is the doors with somebody behind them who will answer, as [x, y] cells. Left out, there are none.
   * `weather` is { kind: 'rain' | 'storm' | 'snow' | 'wind', amount: 0 to 1 }, or nothing for a clear day.
   */
  function drawOver(ctx, m, t, v) {
    const { cx, cy, VW, VH } = v, a = about(m), T = still ? 0 : t;
    const eased = easing(v.hour == null ? (v.night ? 23 : 12) : v.hour, t, m.id, v.day || 0, v.covered), hour = dusk.shown, lamps = lampsAt(hour);
    const wx = v.weather || null, wet = wx && (wx.kind === 'rain' || wx.kind === 'storm');
    sky.hour = hour; sky.kind = wx && m.outdoor ? wx.kind : ''; sky.amount = wx && m.outdoor ? wx.amount == null ? 0.6 : wx.amount : 0;
    sky.roofed = !!a.roofed; // the Station has a glass roof: daylight, but no clouds, no long shadows and no fireflies
    const seen = (x, y, q) => x > cx - q && x < cx + VW + q && y > cy - q && y < cy + VH + q;
    if ((v.home && v.home.length) || eased === 1 || sky.map !== m) sky.home = v.home || []; // when it turns to day in a moment, they go out as the light comes up
    sky.map = m;

    if (!m.outdoor) {
      stood.length = 0;
      for (const [x, y] of still ? [] : a.spores) for (let i = 0; i < 22; i++) { // spores, going up
        const k = rnd2(i, 5), life = wrap(T / (5200 + k * 3000) + k * 7, 1), sx = x + Math.sin(life * 5 + i) * (8 + k * 26) + (rnd2(i, 9) - 0.5) * 60, sy = y + 34 - life * 58;
        ctx.globalAlpha = Math.min(1, (1 - life) * 2, life * 5) * 0.75; R(ctx, Math.round(sx - cx), Math.round(sy - cy), 1 + (i % 4 === 0), 1, i % 3 ? '#e0bdf6' : '#fff6fb');
      }
      ctx.globalAlpha = 1;
      if (m.air && DEEP_ART) DEEP_ART.air({ R, lay, weather, glow, rnd2, wrap, mix, still }, ctx, m, T, v);
      if (!v.bare) ctx.drawImage(vignette(VW, VH), 0, 0); // a cut scene puts it on afterwards, so that it doesn't zoom
      return;
    }

    if (m.id === 'square') { // a freight car floats in from the Shire
      const span = m.w * TS + 120, x = ((T / 38) % span) - 60, bob = Math.round(Math.sin(T / 500) * 1.5);
      ctx.drawImage(art.car, Math.round(x - cx), TS - 17 - cy + bob);
    }
    for (const [x, y] of still ? [] : a.smoke) if (seen(x, y, 50)) for (let i = 0; i < 5; i++) { // chimney smoke, thinning as it climbs
      const life = wrap(T / 4200 + i / 5 + x * 0.013, 1), q = 1.6 + life * 4, sx = x + life * 13 + Math.sin(life * 6 + x) * 2, sy = y - life * 27;
      ctx.globalAlpha = (1 - life) * 0.62; blob(ctx, Math.round(sx - cx), Math.round(sy - cy), q, q * 0.85, (i2, j2) => (i2 + j2 < Math.round(sx - cx) + Math.round(sy - cy) ? '#fffaf6' : '#d9d3e4'));
    }
    ctx.globalAlpha = 1;
    if (!m.mist && !a.roofed && m.id !== 'square' && sky.amount < 0.5) { ctx.globalAlpha = (1 - lamps) * (1 - sky.amount * 2); if (lamps < 1) lay(ctx, weather.cloud, cx - T / 85, cy - T / 210, VW, VH); ctx.globalAlpha = 1; }

    const blown = BLOWN[m.id];
    if (blown && !still) {
      const windy = sky.kind === 'wind' || sky.kind === 'storm' ? 1 + sky.amount * 3 : 1, [cols, n0, vx0, vy] = blown, n = Math.round(n0 * windy), vx = vx0 * windy, W = VW + 24, H = VH + 24;
      for (let i = 0; i < n; i++) {
        const k = rnd2(i, 77), x = wrap(k * 977 + (T / 1000) * vx * (0.7 + k * 0.6) - cx, W) - 12, y = wrap(rnd2(i, 31) * 733 + (T / 1000) * vy * (0.7 + k * 0.6) + Math.sin(T / 700 + i * 2) * 5 - cy, H) - 12, flat = Math.sin(T / 260 + i) > 0;
        R(ctx, Math.round(x), Math.round(y), flat ? 2 : 1, flat ? 1 : 2, cols[i % cols.length]);
      }
    }
    if (m.fog === 'redline') { // sweet fog off the Red Line
      const [p, q] = redline(m), s = Math.sin(T / 5200) * 14, u = Math.cos(T / 6900) * 10;
      ctx.drawImage(p, Math.round(-24 - cx + s), Math.round(-24 - cy + u)); ctx.globalAlpha = 0.75; ctx.drawImage(q, Math.round(-24 - cx - s), Math.round(-24 - cy - u)); ctx.globalAlpha = 1;
    }

    // the hour
    const light = a.roofed ? mix(lightAt(hour), '#ffeedd', 0.4) : lightAt(hour), mood = MOOD[m.id];
    ctx.globalCompositeOperation = 'multiply';
    if (light !== '#ffffff') R(ctx, 0, 0, VW, VH, light);
    if (mood) R(ctx, 0, 0, VW, VH, mood);
    const veil = wet ? greyed() : sky.kind === 'snow' ? mix('#ffffff', '#dbe4f4', sky.amount) : '#ffffff'; // the weather's share of it comes and goes with the hour
    dusk.veil = dusk.was ? mix(dusk.was, veil, eased) : veil; if (dusk.veil !== '#ffffff') R(ctx, 0, 0, VW, VH, dusk.veil);
    ctx.globalCompositeOperation = 'source-over';
    if (m.mist) { // Hamlet's shiny mist: two sheets, and things that glint in it
      lay(ctx, weather.mist, cx - T / 95, cy, VW, VH); ctx.globalAlpha = 0.7; lay(ctx, weather.mist, cx + 90 + T / 140, cy * 1.0 + 58, VW, VH); ctx.globalAlpha = 1;
      if (!still) for (let i = 0; i < 26; i++) {
        const beat = T / 1500 + rnd2(i, 3) * 9, n = Math.floor(beat), k = beat - n, x = Math.floor(wrap(rnd2(i, n) * 1511 - cx, VW)), y = Math.floor(wrap(rnd2(n, i + 40) * 1213 - cy, VH)), big = i % 4 === 0 && k > 0.3 && k < 0.7;
        ctx.globalAlpha = Math.sin(k * Math.PI); R(ctx, x, y, 1, 1, '#ffffff');
        if (big) { R(ctx, x - 2, y, 5, 1, '#ffffff'); R(ctx, x, y - 2, 1, 5, '#ffffff'); }
      }
      ctx.globalAlpha = 1;
    }
    if (sky.kind) falling(ctx, T, v);
    if (lamps > 0) { // windows and street lamps come up as the light goes
      ctx.globalAlpha = lamps;
      const wall = (x, y) => /^wall/.test(m.cells[y] && m.cells[y][x] ? m.cells[y][x].g : ''), up = (x, y) => sky.home.some(([i, j]) => { const d = (x >> 4) - i; return y >> 4 === j && (Math.abs(d) === 1 || (Math.abs(d) === 2 && wall(i + d / 2, j))); }); // beside a door somebody will come to
      for (const [x, y, w, hh] of a.panes) {
        const on = !seen(x, y, 24) ? 0 : rnd2(x, y) < 0.55 && !up(x, y) ? lamps * dusk.awake : lamps; if (!on) continue; // some have gone to bed
        const px = x - cx, py = y - cy; ctx.globalAlpha = on * 0.8; if (w > 8) { ctx.globalAlpha = on * 0.5; R(ctx, px, py, 7, hh, '#ffc870'); R(ctx, px + 8, py, 6, hh, '#ffc870'); R(ctx, px, py, 7, 2, '#fff2bc'); R(ctx, px + 8, py, 6, 2, '#fff2bc'); } else { R(ctx, px, py, 3, hh, '#ffd98a'); R(ctx, px + 4, py, 4, hh, '#ffd98a'); R(ctx, px, py, 3, 2, '#fff2bc'); R(ctx, px + 4, py, 4, 2, '#fff2bc'); } ctx.globalAlpha = on;
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow(18, '#e89a4a'), px + (w >> 1) - 18, py + 5 - 18); ctx.globalCompositeOperation = 'source-over';
      }
      for (const [x, y] of sky.home) if (seen(x * TS + 8, y * TS + 8, 40)) inside(ctx, x, y, T, cx, cy, lamps);
      ctx.globalAlpha = lamps; ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, q, col, flick] of a.lights) if (seen(x, y, q + 8)) {
        const f = still || !flick ? 1 : 1 + Math.sin(T / 130 + x) * 0.025 * flick + Math.sin(T / 57 + y) * 0.018 * flick, w = q * 2 * f;
        ctx.drawImage(glow(q, col), x - cx - w / 2, y - cy - w / 2, w, w); if (flick) ctx.drawImage(glow(q >> 2, '#ffd890'), x - cx - (q >> 2), y - cy - (q >> 2));
      }
      for (const [x, y] of a.lamps) if (seen(x, y, 60)) { ctx.drawImage(glow(46, '#d98a48'), x - cx - 46, y - cy - 34); ctx.drawImage(glow(12, '#ffe0a0'), x - cx - 12, y - cy - 12); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      if (!still && !m.mist && !a.roofed && m.id !== 'square' && m.id !== 'seaside') for (let i = 0; i < 16; i++) { // fireflies
        const k = rnd2(i, 19), x = Math.round(wrap(k * 1777 + Math.sin(T / 2100 + i) * 14 - cx, VW)), y = Math.round(wrap(rnd2(i, 23) * 1319 + Math.cos(T / 1700 + i * 2) * 9 - cy, VH)), on = Math.sin(T / 520 + i * 1.7);
        if (on > 0) { ctx.globalAlpha = on * lamps; R(ctx, x, y, 1, 1, '#f4ff9c'); ctx.globalAlpha = on * lamps * 0.3; R(ctx, x - 1, y - 1, 3, 3, '#d8f06a'); }
      }
      ctx.globalAlpha = 1;
    }
    stood.length = 0;
  }

  // -------------------------------------------------------------- the dark
  const stamps = new Map(), GRID4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let pitch = null;
  /** What one light takes out of the dark: all of it near to, then less in five steps, each worn into the next. */
  function stamp(q) {
    if (!stamps.has(q)) {
      const c = cvs(q * 2, q * 2), g = c.getContext('2d'), im = g.createImageData(q * 2, q * 2);
      for (let y = 0; y < q * 2; y++) for (let x = 0; x < q * 2; x++) { const d = Math.hypot(x + 0.5 - q, (y + 0.5 - q) * 1.12) / q, v = clamp((1 - d) / 0.42, 0, 1) * 5, n = Math.min(5, Math.floor(v + GRID4[(y & 3) * 4 + (x & 3)] / 16 * 0.7)); im.data[(y * q * 2 + x) * 4 + 3] = [0, 58, 116, 172, 220, 255][n]; }
      g.putImageData(im, 0, 0); if (stamps.size > 60) stamps.clear(); stamps.set(q, c);
    }
    return stamps.get(q);
  }
  /**
   * The dark, over everything, with a hole in it for each light: [x, y, radius, colour] in the pixels of the view. The first is what you carry. Colour may be left out; what you carry is warm.
   * Which maps are dark, who can see in it and how far a light goes is for engine.js to say.
   */
  function darkness(ctx, lights, t, { VW, VH, deep = 1, fine = 1 }) {
    if (!pitch || pitch.width !== VW * fine || pitch.height !== VH * fine) pitch = cvs(VW * fine, VH * fine);
    const g = pitch.getContext('2d'), at = (v) => Math.round(v * fine) / fine; g.setTransform(fine, 0, 0, fine, 0, 0); g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH); R(g, 0, 0, VW, VH, 'rgba(9,6,20,.955)'); g.globalCompositeOperation = 'destination-out';
    const on = lights.map(([x, y, q, col], i) => [at(x), at(y), Math.max(4, Math.round(q + (still ? 0 : Math.sin(t / 210 + i * 2.1) * 0.7 + Math.sin(t / 83 + i) * 0.5))), col || (i ? '' : '#9a6030')]).filter(([x, y, q]) => x > -q && y > -q && x < VW + q && y < VH + q);
    for (const [x, y, q] of on) g.drawImage(stamp(q), x - q, y - q);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; for (const [x, y, q, col] of on) if (col) ctx.drawImage(glow(q, col), x - q, y - q);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = deep; ctx.drawImage(pitch, 0, 0, VW, VH); ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- fights
  let backdrop = { key: '' };
  /** Everything behind a fight, painted once for a size of window. `far` is where the ground meets what is behind it. */
  function setting(def, VW, VH, far, dusk) {
    const white = def.scene.wall === 'fence' && sky.kind === 'snow' && sky.amount > 0.25, key = `${def.name}${def.open ? '+' : ''}/${VW}/${VH}/${far}/${dusk}/${white && Math.round(sky.amount * 4)}`;
    if (backdrop.key === key) return backdrop.c;
    const c = cvs(VW, VH), g = c.getContext('2d'), sc = def.scene, n = def.zones.length, zw = VW / n, split = zw * (n - 1);
    const ground = (kind, x, y) => (GROUND[kind] ? groundTile(kind, x, y, null) : art[kind]);
    if (sc.wall === 'fence') { // out in the open: sky, hills, somebody's wheat, and the yard fence
      const blue = white ? '#b9c6de' : sc.sky || '#8fd0ee';
      for (let y = 0; y < far; y++) R(g, 0, y, VW, 1, mix(blue, '#fff3d4', clamp(Math.round((y / far) * 6) / 7, 0, 1)));
      for (let i = 0; i < 5; i++) { const x = rnd2(i, 2) * VW, y = 4 + rnd2(i, 4) * far * 0.35, q = 6 + rnd2(i, 6) * 7; for (const [a, b, k] of [[-q, 2, 0.7], [0, 0, 1], [q, 2, 0.65]]) blob(g, x + a, y + b, q * k * 1.3, q * k * 0.6, (px, py) => (py > y + b + 1 ? '#e3e6f6' : '#fffdf8')); }
      const hill = (base, amp, step, col, lit) => { for (let x = 0; x < VW; x++) { const y = Math.round(far - base - amp * Math.sin(x / step + base) - amp * 0.5 * Math.sin(x / (step * 0.43))); R(g, x, y, 1, far - y, col); R(g, x, y, 1, 1, lit); } };
      hill(27, 5, 37, '#a6d4bc', '#cbe8c8'); hill(20, 3, 23, '#86c486', '#b0e090');
      for (let x = 0; x < VW; x++) { const y = Math.round(far - 17 - 1.5 * Math.sin(x / 19)); if (Math.sin(x / 41) > -0.1) { R(g, x, y, 1, far - y, WHEAT[2]); R(g, x, y, 1, 1, WHEAT[4]); if (x & 1) R(g, x, y + 1, 1, far - y, WHEAT[1]); } else R(g, x, y, 1, far - y, PAL.grass[2]); }
      const r = rngFrom(hash('hedge')); for (let x = -4; x < VW + 6;) { const q = 4 + r() * 4; if (r() < 0.55) foliage(g, r, [[x, far - 15, q], [x + q, far - 14, q * 0.8]]); x += q * 2.4; }
      for (let y = far; y < VH + 16; y += 16) for (let x = 0; x < VW; x += 16) { const kind = (x + 8 > split && rnd2(x, y) > 0.66) ? sc.far : sc.near; g.drawImage(ground(kind, x >> 4, (y - far) >> 4), x, y); if (white) lying(g, kind, x >> 4, (y - far) >> 4, x, y, 0, () => ({ g: kind })); }
      if (sc.rim) { // you are standing in a stone car, and the last zone is the gap between it and the next one
        const S = ['#565070', '#7a7390', '#9d96ac', '#c2bcc8', '#e0dade'], band = (x0, x1) => { for (let x = x0; x < x1; x++) for (let y = far - 11; y < far + 2; y++) R(g, x, y, 1, 1, y === far - 11 ? S[4] : y > far - 1 ? S[0] : S[rnd2(x >> 1, y) > 0.72 ? 1 : 2]); for (let x = x0 + 4; x < x1 - 4; x += 9) { R(g, x, far - 7, 3, 4, '#2f6fd0'); R(g, x + 1, far - 6, 1, 2, '#bee8ff'); } };
        const a = Math.round(split - 6), b = a + 16; band(0, VW); R(g, a, far - 11, b - a, VH - far + 11, '#2a2238'); for (let y = far - 6; y < VH; y += 9) { R(g, a, y, b - a, 3, '#5a3a34'); R(g, a, y, b - a, 1, '#8a5e4c'); } for (const x of [a - 2, b]) { R(g, x, far - 11, 2, VH - far + 11, S[4]); }
        for (let k = 0; k < 7; k++) R(g, a - 3 + k * 3, far + 14 + Math.round(Math.sin(k / 6 * 3.14) * 4), 3, 3, k & 1 ? '#8a7c88' : '#d8c8c8'); // the coupling
      } else for (let x = -8; x < VW; x += 18) { const f = white ? snowed(fences[10]) : fences[10]; g.drawImage(f, x, far - 16); }
    } else if (sc.wall === 'arena') { // under the College: arches, torches, and benches for whoever is watching, which is nobody
      for (let y = 0; y < far; y++) for (let x = 0; x < VW; x++) { const row = Math.floor(y / 8), a = x + (row & 1) * 9, t = rnd2(Math.floor(a / 18), row); R(g, x, y, 1, 1, y % 8 === 7 || a % 18 === 17 ? DEEP[0] : y % 8 === 0 ? DEEP[2] : t > 0.75 ? mix(DEEP[1], DEEP[2], 0.5) : DEEP[1]); }
      const bays = Math.max(3, Math.round(VW / 74)), bw = VW / bays;
      for (let i = 0; i < bays; i++) {
        const cx = Math.round(bw * (i + 0.5)), q = Math.min(24, bw * 0.34), top = Math.max(7, far - 46);
        blob(g, cx, top + q * 0.8, q + 3, q * 0.8 + 3, (x, y) => (y > top + q * 0.8 ? null : DEEP[3])); R(g, Math.round(cx - q - 3), Math.round(top + q * 0.8), Math.round(q * 2 + 6), far, DEEP[3]);
        blob(g, cx, top + q * 0.8, q, q * 0.8, (x, y) => (y > top + q * 0.8 ? null : '#1b1730')); R(g, Math.round(cx - q), Math.round(top + q * 0.8), Math.round(q * 2), far, '#1b1730');
        for (let y = Math.round(top + q); y < far - 14; y += 5) R(g, Math.round(cx - q), y, Math.round(q * 2), 1, '#262042');
        for (let x = Math.round(cx - q) + 3; x < cx + q; x += 6) { R(g, x, Math.round(top + 4), 1, far - top - 12, DEEP[2]); } // bars
      }
      for (let i = 0; i <= bays; i++) { const x = Math.round(clamp(bw * i, 6, VW - 7)); R(g, x - 2, 12, 5, far - 12, DEEP[2]); R(g, x - 2, 12, 1, far - 12, DEEP[4]); R(g, x + 2, 12, 1, far - 12, DEEP[0]); g.globalCompositeOperation = 'lighter'; g.drawImage(glow(30, '#b0703c'), x - 30, 18 - 30); g.globalCompositeOperation = 'source-over'; R(g, x - 1, 20, 3, 6, PAL.timber[1]); R(g, x - 2, 19, 5, 2, '#8179ae'); blob(g, x, 16, 2.4, 3.6, (a, b) => (b > 16 ? '#ffe08a' : '#ff9a3c')); }
      R(g, 0, far - 13, VW, 5, DEEP[3]); R(g, 0, far - 13, VW, 1, DEEP[4]); R(g, 0, far - 8, VW, 8, DEEP[1]); R(g, 0, far - 8, VW, 1, DEEP[0]); R(g, 0, far - 1, VW, 1, DEEP[0]);
      for (let y = far; y < VH + 16; y += 16) for (let x = 0; x < VW; x += 16) { const kind = x + 8 > split ? sc.far : sc.near; g.drawImage(ground(kind, x >> 4, (y - far) >> 4), x, y); mark(g, kind, x >> 4, (y - far) >> 4, x, y); }
      R(g, 0, far, VW, 4, 'rgba(20,12,44,.4)');
      { const cx = split + zw / 2, cy = far + Math.max(18, (VH - far) * 0.3), rx = zw * 0.46, ry = Math.min(15, (VH - far) * 0.3); for (let a = 0; a < 6.283; a += 0.012) for (const k of [1, 0.84]) if (k === 1 || Math.floor(a * 9) % 3) R(g, Math.round(cx + Math.cos(a) * rx * k), Math.round(cy + Math.sin(a) * ry * k), 1, 1, k === 1 ? '#e6def4' : '#a89ccc'); } // the chalk circle they come out of
      g.drawImage(vignette(VW, VH), 0, 0);
    } else if (sc.wall === 'heart' && DEEP_ART) {
      DEEP_ART.backdrop({ R, blob, mix, rnd2, glow, ground, vary, art, cvs }, g, sc, { VW, VH, far, split, zw });
      g.drawImage(vignette(VW, VH), 0, 0);
    } else if (sc.wall === 'sewerface') { // a long brick tunnel, and where the others come into it
      for (let y = -16; y < far; y += 16) for (let x = 0; x < VW; x += 16) { const c2 = cvs(16, 16); oldBrick(c2.getContext('2d'), x & 127, (y + 16) & 127, 0, 16, y < far * 0.3 ? 1 : 0.4); g.drawImage(c2, x, y + (far & 15)); }
      const bays = Math.max(2, Math.round(VW / 110)), bw = VW / bays; for (let i = 0; i < bays; i++) { const cx = Math.round(bw * (i + 0.5)), q = Math.min(25, bw * 0.3), top = Math.max(9, far - 44), hh = Math.round(top + q * 0.85);
        for (const [d, col] of [[4, OLD[4]], [3, OLD[2]], [1, OLD[0]], [0, '#120e1e']]) { blob(g, cx, hh, q + d, q * 0.85 + d, (x, y) => (y > hh ? null : d === 3 && Math.floor(Math.atan2(y - hh, x - cx) * 7) & 1 ? OLD[3] : col)); R(g, Math.round(cx - q - d), hh, Math.round(q * 2 + d * 2), far - hh, col); }
        R(g, Math.round(cx - q), far - 4, Math.round(q * 2), 4, '#8c6ba6'); R(g, Math.round(cx - q), far - 4, Math.round(q * 2), 1, '#ffd9e8'); } // pink, coming down every one of them
      for (let i = 0; i <= bays; i++) { const x = Math.round(clamp(bw * i, 7, VW - 8)); g.globalCompositeOperation = 'lighter'; g.drawImage(glow(34, '#b0703c'), x - 34, 20 - 34); g.globalCompositeOperation = 'source-over'; g.drawImage(vary.ropelamp[0], x - 10, -14); }
      R(g, 0, 5, VW, 4, IRON[1]); R(g, 0, 5, VW, 1, IRON[3]); R(g, 0, 9, VW, 1, '#1d1530'); for (let x = 30; x < VW; x += 58) { R(g, x, 3, 5, 8, IRON[2]); R(g, x, 3, 5, 1, IRON[3]); R(g, x + 4, 3, 1, 8, IRON[0]); }
      for (let y = far; y < VH + 16; y += 16) for (let x = 0; x < VW; x += 16) g.drawImage(ground(x + 8 > split ? sc.far : sc.near, x >> 4, (y - far) >> 4), x, y);
      R(g, 0, far, VW, 5, 'rgba(20,12,44,.45)'); for (let i = 0; i < 9; i++) { const x = split + rnd2(i, 5) * zw, y = far + 14 + rnd2(i, 8) * (VH - far - 20), q = 4 + rnd2(i, 3) * 9; blob(g, x, y, q, q * 0.36, (a, b, k) => (k > 0.7 && b > y ? TAR[1] : a + b < x + y - q * 0.5 ? TAR[4] : TAR[3])); }
      g.drawImage(vignette(VW, VH), 0, 0);
    } else { // indoors: a papered wall, a shelf, a window on the hour
      const H = far;
      R(g, 0, 0, VW, H, ROOM[3]);
      for (let y = 0; y < H; y++) for (let x = 0; x < VW; x++) if (((x >> 3) & 1) && y > 6) R(g, x, y, 1, 1, '#e4c79c'); else if (grain(x, y) > 0.66) R(g, x, y, 1, 1, ROOM[4]);
      R(g, 0, 0, VW, 5, PAL.timber[1]); R(g, 0, 4, VW, 1, PAL.timber[2]); R(g, 0, 5, VW, 4, ROOM[2]);
      R(g, 0, H - 15, VW, 15, ROOM[1]); R(g, 0, H - 15, VW, 2, PAL.timber[3]); for (let x = 5; x < VW; x += 9) { R(g, x, H - 12, 6, 9, PAL.timber[2]); R(g, x, H - 12, 6, 1, ROOM[0]); } R(g, 0, H - 2, VW, 2, ROOM[0]);
      const r = rngFrom(hash('bar')), bar = Math.round(zw * 0.74);
      R(g, 8, 8, bar - 16, Math.max(6, H - 26), '#6b4146'); for (let y = 17; y < H - 16; y += 10) { jars(g, r, 10, bar - 9, y); jars(g, r, 11, bar - 9, y); R(g, 8, y, bar - 16, 2, PAL.timber[3]); R(g, 8, y + 2, bar - 16, 1, PAL.timber[0]); }
      const wx = Math.round(VW - zw * 0.3); if (H > 34) { R(g, wx - 13, 8, 26, 21, PAL.timber[1]); R(g, wx - 11, 10, 22, 17, dusk ? '#3b4a90' : '#a6dcee'); R(g, wx - 11, 10, 22, 5, dusk ? '#4f62ac' : '#7fc4e8'); if (dusk) for (const [x, y] of [[-7, 13], [4, 12], [8, 18], [-3, 20]]) R(g, wx + x, y, 1, 1, '#fff6d0'); else R(g, wx - 8, 21, 12, 3, '#8fce7c'); R(g, wx - 1, 10, 2, 17, PAL.timber[2]); R(g, wx - 11, 18, 22, 1, PAL.timber[2]); R(g, wx - 14, 29, 28, 2, PAL.timber[3]); }
      for (let y = far; y < VH + 16; y += 16) for (let x = 0; x < VW; x += 16) g.drawImage(ground(x + 8 > split ? sc.far : sc.near, x >> 4, (y - far) >> 4), x, y);
      R(g, 0, far, VW, 5, 'rgba(84,40,72,.3)');
      const by = far + 6; for (let x = 0; x < bar; x += 16) g.drawImage(vary.counter[(x >> 4) % 4][0], x, by - 17); R(g, bar + (16 - bar % 16) % 16, by - 12, 2, 18, PAL.timber[0]); // the bar
      g.drawImage(vignette(VW, VH), 0, 0);
    }
    if (!def.open) for (let i = 1; i < n; i++) for (let y = far + 8; y < VH; y += 7) R(g, Math.round(zw * i) - ((y >> 2) & 1), y, 2, 3, 'rgba(255,250,225,.34)'); // where one zone stops
    backdrop = { key, c };
    return c;
  }

  /** The backdrop and figures of a fight. v = { VW, VH, floor, hero }: `floor` is how much of the height is clear of the panel. */
  const TINTED = new WeakMap();
  /** The same picture in one flat colour, for the moment that something's hit. */
  function flat(a, col) { let c = TINTED.get(a); if (!c) TINTED.set(a, c = {}); if (!c[col]) { const k = c[col] = cvs(a.width, a.height), g = k.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-atop'; R(g, 0, 0, k.width, k.height, col); } return c[col]; }
  const spare = cvs(120, 120);
  /** You, or a copy of you, at twice the size, with your feet at x, y. */
  function drawHero(ctx, look, frame, x, y, { dir = 1, turn = 0, sx = 1, sy = 1, flash = 0, alpha = 1 } = {}) {
    const g = spare.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 120, 120); blitChar(g, look, dir, frame, 44, 64, 2);
    if (flash) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = flash; R(g, 0, 0, 120, 120, '#ff5a5a'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); if (turn) ctx.rotate(turn); ctx.scale(sx, sy); ctx.drawImage(spare, -60, -93); ctx.restore();
  }
  const AT_REST = { hero: { x: 0, y: 0, turn: 0, flash: 0, walk: 0, dir: 1, sx: 1, sy: 1, ghost: 0, alpha: 1 }, foe: { x: 0, y: 0, sx: 1, sy: 1, flash: 0, pose: '', flip: false, alpha: 1 }, shake: 0, dim: 0, red: 0, bold: 0, draw: [] };
  const LANES = [0, 10, 4, 14], TALL = new WeakMap();
  /** How far it is from somebody's feet to the top of their hat, when they're drawn at twice the size. */
  function tall(look) { const c = sheetFor(look); let n = TALL.get(c); if (!n) { const { data } = c.getContext('2d').getImageData(0, CH, CW, CH); let row = 0; while (row < CH && !data.subarray(row * CW * 4, (row + 1) * CW * 4).some((v, i) => i % 4 === 3 && v > 40)) row++; TALL.set(c, n = Math.max(47, 29 + 2 * (CY + 8) - 2 * row)); } return n; }
  /**
   * Where everybody stands, when there are several of you. `f.men` is them, and `lane` is 0 for you, and then the rest, further back. `by` is 0 if they're further off
   * and 1 if they're beside it, or something in between if they're walking.
   */
  function places(f, front, ground, t) {
    const n = f.men.length, wide = Math.min(32, (front * 0.6 - 17) / Math.max(1, n - 0.5)), close = Math.min(21, (front * 0.5) / n);
    return f.men.map((m) => {
      const k = m.by * m.by * (3 - 2 * m.by), e = m.hit ? t - m.hit.t : 999, back = e < 70 ? e / 70 : e < 520 ? 1 - (e - 70) / 450 : 0, x = 17 + m.lane * wide + (front - 9 - m.lane * close - 17 - m.lane * wide) * k, y = ground + 3 - LANES[m.lane];
      return { x, now: x - back * (6 + (m.hit ? m.hit.n : 0) * 4), y, mid: y - 18, top: y - 1 - tall(m.look), flash: e < 130 ? 1 : 0, turn: m.down ? -Math.PI / 2 * Math.min(1, (t - m.down) / 360) : -0.16 * back };
    });
  }
  /** A fight, over the panel. `f.act`, if there is one, is what's happening in it: action.js. */
  function drawFight(ctx, f, t, v) {
    const { VW, VH } = v, T = still ? 0 : t, def = f.def, sc = def.scene, n = def.zones.length, zw = VW / n, share = Math.min(1, (f.shown || f.clicks) / f.end), near = f.near(), by = f.by == null ? +near : f.by, way = f.act && !near && f.pz > f.ez + 0.4 ? -1 : 1; // `by` is how far they've got to being side by side, and `way` is which way you have to face to see it
    const ground = f.low ? Math.round(f.low()) - 4 : Math.min(Math.max(56, Math.round(v.floor * 0.84)), Math.max(44, Math.round(v.floor) - 4)), far = clamp(ground - 22, 30, f.low ? VH : 74); // `low` is where their feet go, if the picture has the whole screen
    const hour = v.hour == null ? sky.hour : v.hour, lamps = lampsAt(hour), out = sc.wall === 'fence', A = f.act ? f.act.frame() : AT_REST, { hero, foe } = A;
    const wx = out && v.weather || null; sky.kind = wx ? wx.kind : ''; sky.amount = wx ? wx.amount : 0;
    const back = setting(def, VW, VH, far, lamps > 0.5 ? 1 : 0); ctx.drawImage(back, 0, 0); ctx.save();
    if (A.shake > 0.4) { ctx.translate(Math.round(Math.sin(t / 13) * A.shake), Math.round(Math.cos(t / 17) * A.shake * 0.6)); ctx.drawImage(back, 0, 0); }
    const big2 = f.men ? (sc.sprite ? art[sc.sprite].width / 2 : zw * 0.4) : 0, base2 = f.men ? VW - Math.max(VW * 0.25, big2 + 5) : 0, ez = f.men ? base2 + (f.slide || 0) * VW * 0.16 : zw * f.ez + zw / 2, home = f.men ? base2 : zw * def.zone + zw / 2, prop = sky.kind === 'snow' && sky.amount > 0.3 ? snowed(art[sc.prop]) : art[sc.prop];
    ctx.drawImage(prop, Math.round(Math.min(VW - prop.width * 0.8, home - prop.width / 2 + zw * 0.22)), ground - prop.height + (sc.sprite ? -4 : 6));
    if (A.dim) { ctx.globalAlpha = A.dim; R(ctx, -9, -9, VW + 18, VH + 18, '#1a0f2a'); ctx.globalAlpha = 1; }
    const all = f.men ? places(f, base2 - big2 * (sc.sprite ? 0.75 : 1), ground, t) : null, me = all && all[f.who];
    const spot = zw * f.pz + zw / 2 - by * zw * 0.3, px = me ? me.x : sc.sprite ? spot - by * Math.max(0, spot - (VW - 13 - art[sc.sprite].width * 0.85)) : spot; // on a narrow screen you stand back a bit, so that it isn't half out of the picture
    const at = me && f.act ? { VW, VH, ground, way, men: all, hero: { x: me.x, now: Math.max(14, me.now + hero.x), y: me.y, mid: me.mid + hero.y, top: me.top + hero.y } } : f.act ? { VW, VH, ground, way, hero: { x: px, now: Math.max(14, px + hero.x * way), y: ground + 3, mid: ground - 15 + hero.y, top: ground - 45 + hero.y } } : null;
    if (way < 0) { foe.x *= -1; foe.flip = !foe.flip; hero.x *= -1; hero.turn *= -1; hero.dir = hero.dir === 2 ? 1 : 2; } // everything happens the other way round
    if (sc.body) { // a crowd of them, the back row first
      const few = sc.count, bodies = Math.max(0, few ? Math.ceil(few * (1 - share)) : Math.round(14 * (1 - share))), row = [], big = few ? 2 : 1; // a few are drawn as large as you are
      for (let i = 0; i < bodies; i++) {
        if (few) { row.push([ez + (i - (few - 1) / 2) * Math.min(26, (zw * 0.8) / few) - 24, ground - 60 + (i % 2) * 9, i]); continue; }
        const k = hash('b' + i); row.push([ez - zw * 0.38 + (k % Math.round(zw * 0.62)), ground - 26 + ((k >> 8) % 24), i]); }
      row.sort((a, b) => a[1] - b[1]); ctx.globalAlpha = foe.alpha;
      for (const [bx, by2, i] of row) { const k = vary[sc.body] && vary[sc.body][i % vary[sc.body].length], a0 = k ? k[!still && Math.sin(T / 300 + i * 1.3) > 0.2 ? 1 % k.length : 0] : art[sc.body], a = foe.flash ? flat(a0, '#ffffff') : a0; ctx.drawImage(a, Math.round(bx + foe.x), Math.round(by2 + foe.y - Math.abs(Math.sin(T / 260 + i)) * (f.dazed ? 0 : 1.6)), a.width * big, a.height * big); }
      ctx.globalAlpha = 1; const w = Math.max(24, few ? 56 : zw * 0.7), h = few ? 56 : 30; if (at) at.foe = { x: ez, now: ez + foe.x, y: ground + (few ? 6 : 13), w, h, front: ez - w / 2, head: ez, top: ground - h, eye: ground - h * 0.6, mid: ground - h * 0.4 };
    }
    if (sc.sprite) {
      const base = art[sc.sprite], close = near && !f.dazed && !(f.act && f.act.mood), pose = foe.pose || (close ? 'lunge' : ''), a = art[sc.sprite + pose] || base, sway = f.dazed ? Math.sin(T / 200) * 4 : Math.sin(T / 420);
      const x0 = (all ? ez - base.width / 2 : Math.max(by * (px + 13), Math.min(VW - base.width, ez - base.width / 2 + by * zw * 0.12))) + sway, y0 = ground - base.height + 8 + (near ? 0 : Math.round(Math.sin(T / 520)));
      const cx = x0 + base.width / 2, cy = y0 + base.height - 3, lean = (a.width - base.width) * (sc.sprite === 'goose' ? 0.75 : 0.5); // a pose can be wider than the thing is, in front
      if (foe.alpha > 0) {
        const pic = foe.flash ? flat(a, '#ffffff') : a; ctx.save(); ctx.globalAlpha = foe.alpha; ctx.translate(Math.round(cx + foe.x), Math.round(cy + foe.y)); ctx.scale(foe.flip ? -foe.sx : foe.sx, foe.sy); ctx.drawImage(pic, Math.round(-base.width / 2 - lean), 3 - base.height); ctx.restore();
        if (f.dazed) for (let i = 0; i < 4; i++) { const w = T / 320 + i * 1.571, sx = Math.round(x0 + foe.x + 21 + Math.cos(w) * 13), sy = Math.round(y0 + 2 + Math.sin(w) * 4); R(ctx, sx - 1, sy, 3, 1, '#ffe58a'); R(ctx, sx, sy - 1, 1, 3, '#fffbe0'); }
      }
      if (at) at.foe = { x: cx, now: cx + foe.x, y: cy + 3, w: base.width, h: base.height, front: x0 + base.width * (way < 0 ? 0.88 : sc.sprite === 'goose' ? 0.12 : 0.16), head: x0 + base.width * (sc.sprite === 'goose' ? (foe.flip ? 0.68 : 0.32) : 0.5), top: y0 + 3, eye: y0 + base.height * (sc.sprite === 'goose' ? 0.2 : 0.4), mid: y0 + base.height * 0.55 };
    }
    if (at) f.act.at = at;
    const step = still ? 0 : hero.walk ? [1, 0, 2, 0][Math.floor(t / 95) % 4] : Math.floor(t / 400) % 2 ? 0 : 1, hx = Math.max(14, px + hero.x), hy = ground + 3 + hero.y;
    if (all) for (const [m, q] of f.men.map((m2, i) => [m2, all[i]]).sort((a, b) => a[1].y - b[1].y)) { // whoever's furthest back goes first
      if (m.gone) continue; const on = q === me, pace = still || m.down ? 0 : m.going || (on && hero.walk) ? [1, 0, 2, 0][Math.floor(t / 95) % 4] : Math.floor(t / 400 + m.lane * 0.5) % 2 ? 0 : 1, X = Math.max(14, q.now + (on ? hero.x : 0));
      if (on && hero.ghost) for (const g of [-1, 1]) drawHero(ctx, m.look, pace, X + g * (17 + Math.sin(T / 500) * 3) * hero.ghost, q.y - 1, { ...hero, alpha: 0.42 * hero.ghost });
      drawHero(ctx, m.look, pace, X, q.y + (on ? hero.y : 0), on && !m.down ? { ...hero, flash: Math.max(hero.flash, q.flash), turn: hero.turn + q.turn } : { dir: m.going < 0 ? 2 : 1, turn: still ? (m.down ? -Math.PI / 2 : 0) : q.turn, flash: q.flash });
      const safe = m.safe ? t - m.safe : 999; if (safe < 420) { const w = Math.round(30 * (safe < 84 ? 2 - safe / 84 : 1)); ctx.globalAlpha = safe > 300 ? (420 - safe) / 120 : 1; ctx.drawImage(icon('con'), Math.round(q.x + 13 - w / 2), Math.round(q.mid - w / 2), w, w); ctx.globalAlpha = 1; }
    }
    if (!all && hero.ghost) for (const m of [-1, 1]) drawHero(ctx, v.hero, step, hx + m * (17 + Math.sin(T / 500) * 3) * hero.ghost, hy - 1, { ...hero, alpha: 0.42 * hero.ghost });
    if (!all) drawHero(ctx, v.hero, step, hx, hy, hero);
    if (at) f.act.over(ctx, A);
    ctx.restore(); ctx.globalAlpha = 1;
    if (A.red) { ctx.globalAlpha = A.red; for (const [x, y, w, hh] of [[0, 0, VW, 5], [0, v.floor - 5, VW, 5], [0, 0, 5, v.floor], [VW - 5, 0, 5, v.floor]]) R(ctx, x, y, w, hh, '#ff3b4a'); ctx.globalAlpha = A.red * 0.35; R(ctx, 0, 0, VW, v.floor, '#ff3b4a'); ctx.globalAlpha = 1; }
    if (out) { // the same light as outdoors
      const light = lightAt(hour);
      if (light !== '#ffffff') { ctx.globalCompositeOperation = 'multiply'; R(ctx, 0, 0, VW, VH, light); if (lamps > 0) { ctx.globalAlpha = lamps; R(ctx, 0, 0, VW, far - 16, '#8f94d8'); ctx.globalAlpha = 1; } ctx.globalCompositeOperation = 'source-over'; }
      if (lamps > 0.4) for (let i = 0; i < 26; i++) { ctx.globalAlpha = lamps * (still ? 0.8 : 0.55 + 0.45 * Math.sin(T / 700 + i * 2)); R(ctx, Math.floor(rnd2(i, 61) * VW), Math.floor(rnd2(i, 62) * (far - 40)), 1, 1, '#fff6d0'); }
      ctx.globalAlpha = 1;
      if (sky.kind === 'rain' || sky.kind === 'storm') { ctx.globalCompositeOperation = 'multiply'; R(ctx, 0, 0, VW, VH, greyed()); ctx.globalCompositeOperation = 'source-over'; }
      if (sky.kind) falling(ctx, T, { cx: 0, cy: 0, VW, VH });
    }
    for (const [lx, ly] of all ? f.men.map((m, i) => m.lit && !m.gone && [all[i].x, all[i].y - 3]).filter(Boolean) : f.lit ? [[px, ground]] : []) { // a lantern
      ctx.globalCompositeOperation = 'lighter'; const q = 42 + (still ? 0 : Math.round(Math.sin(T / 170))); ctx.drawImage(glow(q, '#c98a3c'), Math.round(lx - q), ly - 12 - q); ctx.globalCompositeOperation = 'source-over';
      const x = Math.round(lx + 10), y = ly - 12; R(ctx, x, y, 6, 8, '#4b2f58'); R(ctx, x + 1, y + 2, 4, 5, '#ffe08a'); R(ctx, x + 2, y + 3, 2, 3, '#fffbe0'); R(ctx, x + 1, y - 2, 4, 1, '#4b2f58'); }
  }

  // ================================================================= icons
  // Small signs for the dark status bar, 12 by 12. No outline: the bar is the outline.
  const HEART = ['............', '.xxxx..xxxx.', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx', '.xxxxxxxxxx.', '..xxxxxxxx..', '...xxxxxx...', '....xxxx....', '.....xx.....', '............'];
  const ICONS = {
    // The six stats: an arm, a shield, a book, an owl, something to say, and a flash of lightning
    pro: [{ s: '#ffb27a', l: '#ffd9ae', D: '#e07a4c', k: '#9c4a34' }, '............', '..kssk......', '.kslssk.....', '.kssDkk.....', '.kssk.......', '.kssk.......', '.kssk.ksssk.', '.kssskslllsk', '.ksssssssssk', '..ksssssssDk', '...kDDDDDDk.', '....kkkkkk..'],
    con: [{ b: '#58b4e8', l: '#b4e6f6', d: '#3a78b8', k: '#24466e' }, '.kkkkkkkkkk.', '.klllbbbddk.', '.klbbbbbddk.', '.klbbbbbddk.', '.klbbbbbddk.', '.klbbbbbddk.', '.klbbbbbddk.', '.kbbbbbdddk.', '..kbbbbddk..', '...kbbddk...', '....kbdk....', '.....kk.....'],
    int: [{ p: '#fbf0d6', d: '#d9c4a0', v: '#a884e8', V: '#6c4bb0', k: '#8a7698' }, '............', '.ppp....ppp.', 'vpppppppdppv', 'vpkkpppdkkpv', 'vppppppdpppv', 'vpkkpppdkkpv', 'vppppppdpppv', 'vpkkpppdkkpv', 'vppppppdpppv', 'VVpppppdppVV', '.VVVVppVVVV.', '.....VV.....'],
    wis: [{ o: '#5fc48c', O: '#38875f', w: '#fff6e6', k: '#24343a', y: '#ffc23a', l: '#a4ecc2' }, '.o........o.', '.oo......oo.', '.oooooooooo.', '.owwwoowwwo.', '.owkwoowkwo.', '.owwwyywwwo.', '.oooooooooo.', '.OolololooO.', '.OolololooO.', '.OOooooooOO.', '..OOOOOOOO..', '...y....y...'],
    cha: [{ p: '#ff7ab8', l: '#ffc2dc', P: '#c94a8c', w: '#fff6fb' }, '............', '..llllllll..', '.lpppppppPp.', '.lppppppppP.', '.lpwpwpwppP.', '.lpwpwpwppP.', '.lppppppppP.', '.PpppppppPP.', '..PPPppPPP..', '...PpP......', '...PP.......', '...P........'],
    ins: [{ y: '#ffe06a', l: '#fff8c4', Y: '#e8a02c' }, '.......yyy..', '......lyyY..', '.....lyyY...', '....lyyY....', '...lyyyyyy..', '..lyyyyyyY..', '.....lyyY...', '....lyyY....', '...lyyY.....', '...lyY......', '..lyY.......', '..yY........'],
    // Something that only works once: a match, and the same match afterwards
    match: [{ y: '#ffe06a', w: '#fffbe0', o: '#ff9a3c', r: '#e8542e', s: '#e8c890', S: '#b08654' }, '.......oo...', '......oyyo..', '......oywyo.', '.....oywwyo.', '.....oywyyr.', '......oyyr..', '.....sSrr...', '....sS......', '...sS.......', '..sS........', '.sS.........', '............'],
    matchout: [{ k: '#4a3d58', K: '#6f5f80', g: '#a893b8', s: '#8a7698', S: '#6a5880' }, '.....g......', '......g.....', '.....g......', '......gkk...', '......kKk...', '......kkk...', '.....sSk....', '....sS......', '...sS.......', '..sS........', '.sS.........', '............'],
    // Magic, and the six spells: a circle, a wardrobe, an eye, a heart that's been stitched up, a spark, and a flower
    magic: [{ y: '#ffe06a', w: '#fffbe0', s: '#8a7698', S: '#5d4a72' }, '.......y....', '....y..y..y.', '.....y.y.y..', '......ywy...', '....yywwwyy.', '......ywy...', '.....y.y.y..', '....ys.y..y.', '...ssS.y....', '..ssS.......', '.ssS........', '.sS.........'],
    ward: [{ v: '#a884e8', l: '#dccbff', w: '#ffffff' }, '....vvvv....', '..vvllllvv..', '.vll.ww.llv.', '.vl.w..w.lv.', 'vl..w..w..lv', 'vl...ww...lv', 'vl...ww...lv', 'vl..wwww..lv', '.vl..ww..lv.', '.vll.ww.llv.', '..vvllllvv..', '....vvvv....'],
    fetch: [{ k: '#5a3426', l: '#d99a62', d: '#a8683e', y: '#ffe06a' }, 'kkkkkkkkkkkk', 'kllllllllllk', '.kddddddddk.', '.kdlldklldk.', '.kdlldklldk.', '.kdllykyldk.', '.kdlldklldk.', '.kdlldklldk.', '.kddddddddk.', '.kkkkkkkkkk.', '.kk......kk.', '............'],
    notice: [{ l: '#dccbff', w: '#ffffff', b: '#58b4e8', k: '#24343a' }, '............', '.l...ll...l.', '..l......l..', '....llll....', '..llwwwwll..', '.lwwbbbbwwl.', 'lwwwbkkbwwwl', 'lwwwbkkbwwwl', '.lwwbbbbwwl.', '..llwwwwll..', '....llll....', '............'],
    mend: [{ r: '#ff7a8a', R: '#c94a6c', l: '#ffc2cc', w: '#fffdf6' }, '............', '..rrr..rrr..', '.rllrrrrrrr.', '.rlrrrrrwrR.', '.rrrwrrwrrR.', '.rrrrwwrrrR.', '..rrrwwrrR..', '...rwrrwR...', '...wrrrR....', '....rrR.....', '.....R......', '............'],
    spark: [{ y: '#ffe06a', o: '#ff9a3c', w: '#fffbe0' }, '.....yy.....', '.....yy.....', '.o..oyyo..o.', '..yo.yy.oy..', '...ywwwwy...', 'yyyywwwwyyyy', 'yyyywwwwyyyy', '...ywwwwy...', '..yo.yy.oy..', '.o..oyyo..o.', '.....yy.....', '.....yy.....'],
    turn: [{ p: '#ff7ab8', P: '#c94a8c', y: '#ffe06a', g: '#5fae5a', G: '#3f7f4c' }, '....pp.pp...', '...pppppppp.', '...ppPyyPpp.', '....pyyyyp..', '...ppPyyPpp.', '...pppppppp.', '....pp.pp...', '......g.....', '.gg...g.....', '.gGg..g.gg..', '..gGg.ggGg..', '....gggg....'],
    token: [{ p: '#ff7ab8', P: '#c94a8c', l: '#ffc2dc', w: '#fff6fb' }, '.....ll.....', '...llppPP...', '.llppppppPP.', '.lpppwwpppP.', '.lpppwwpppP.', '.lpwwwwwwpP.', '.lppwwwwppP.', '.lppwwwwppP.', '.lpwwppwwpP.', '.PPppppppPP.', '...PPppPP...', '.....PP.....'],
    map: [{ p: '#f3dfae', d: '#cfa978', D: '#a87a58', r: '#ff5a5a', g: '#5fae6a', b: '#5aa9d6' }, '............', 'ppp......ppp', 'ppppddddpppp', 'ggppddddpprp', 'gppprdddprpr', 'pprpddrdpprp', 'prppddddrppp', 'ppppbdddpppp', 'pppbbbddpppp', 'pppDdbbbpppp', 'DDD.DDDD.DDD', '............'],
    sheet: [{ p: '#fbf0d6', d: '#c9ae92', k: '#7d5f86', r: '#ff7ab8' }, '.pppppppd...', '.pppppppdd..', '.prrrrppddd.', '.pppppppppp.', '.pkkpkkkkpp.', '.pppppppppp.', '.pkkpkkkppp.', '.pppppppppp.', '.pkkpkkkkpp.', '.pppppppppp.', '.dddddddddd.', '............'],
    people: [{ h: '#c98a5a', s: '#f2c49a', b: '#ff7ab8', H: '#8a6cc0', S: '#d9a27c', m: '#7fe0b0' }, '............', '.......HHH..', '..hhh..HSHH.', '.hhhhh.SSSH.', '.hsssh.SSS..', '..sss..SSS..', '..sss.mmmmm.', '.bbbbb.mmmmm', 'bbbbbbbmmmmm', 'bbbbbbbmmmmm', 'bbbbbbbmmmmm', '............'],
    soundon: [{ s: '#fbf0d6', d: '#c9ae92', w: '#7fe0b0' }, '............', '....ss....w.', '...sss..w..w', '..ssss...w.w', 'dsssss.w.w.w', 'dsssss.w.w.w', 'dsssss.w.w.w', 'dsssss.w.w.w', '..dsss...w.w', '...dss..w..w', '....ds....w.', '............'],
    soundoff: [{ s: '#a893b8', d: '#7d6a92', w: '#ff7a7a' }, '............', '....ss......', '...sss......', '..ssss.w...w', 'dsssss.ww.ww', 'dsssss..www.', 'dsssss..www.', 'dsssss.ww.ww', '..dsss.w...w', '...dss......', '....ds......', '............'],
  };
  // Dice, all of a size. Corners are in circles of one, from the top, clockwise.
  const DIE = {
    4: [14, [[0, -0.98], [1, 0.84], [-1, 0.84]], [[0, -0.98, 0, 0.3], [1, 0.84, 0, 0.3], [-1, 0.84, 0, 0.3]]],
    6: [14, [[-0.82, -0.82], [0.82, -0.82], [0.82, 0.82], [-0.82, 0.82]], []],
    8: [14, [[0, -1], [0.92, 0], [0, 1], [-0.92, 0]], [[-0.92, 0, 0, 0.42], [0, 0.42, 0.92, 0]]],
    10: [14, [[0, -1], [0.95, -0.05], [0, 1], [-0.95, -0.05]], [[-0.95, -0.05, -0.4, 0.3], [-0.4, 0.3, 0.4, 0.3], [0.4, 0.3, 0.95, -0.05], [0, 1, 0, 0.45]]],
    12: [14, [[0, -1], [0.62, -0.78], [0.98, -0.25], [0.98, 0.32], [0.6, 0.82], [0, 1], [-0.6, 0.82], [-0.98, 0.32], [-0.98, -0.25], [-0.62, -0.78]], [[0, -1, 0, -0.66], [0, -0.66, 0.62, -0.2], [0.62, -0.2, 0.38, 0.52], [0.38, 0.52, -0.38, 0.52], [-0.38, 0.52, -0.62, -0.2], [-0.62, -0.2, 0, -0.66], [0.62, -0.2, 0.98, -0.25], [0.38, 0.52, 0.6, 0.82], [-0.38, 0.52, -0.6, 0.82], [-0.62, -0.2, -0.98, -0.25]]],
    20: [14, [[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]], [[0, -0.62, 0.6, 0.42], [0.6, 0.42, -0.6, 0.42], [-0.6, 0.42, 0, -0.62], [0, -1, 0, -0.62], [0.87, -0.5, 0, -0.62], [-0.87, -0.5, 0, -0.62], [0.87, -0.5, 0.6, 0.42], [-0.87, -0.5, -0.6, 0.42], [0.87, 0.5, 0.6, 0.42], [-0.87, 0.5, -0.6, 0.42], [0, 1, 0.6, 0.42], [0, 1, -0.6, 0.42]]],
  };
  const DIEPAINT = { yours: ['#fff3cf', '#efdba6', '#cfb27a', '#5b3a2c'], tired: ['#6a5880', '#584870', '#4a3b60', '#33264a'], gear: ['#eef4fb', '#c3cfe0', '#94a3bd', '#3a4258'], foe: ['#ffb39a', '#e9795c', '#bd5140', '#4d1c22'] };
  /** A die to put a number on, 30 by 30. `who` is 'yours', 'tired', 'gear' or 'foe'. A new canvas each time. */
  function die(n, who = 'yours') {
    const c = cvs(30, 30), g = c.getContext('2d'), [r, pts, lines] = DIE[n] || DIE[6], [hi, mid, lo, edge] = DIEPAINT[who], P = pts.map(([x, y]) => [15 + x * r, 15 + y * r]);
    const on = (x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { const X = x + 0.5, Y = y + 0.5; if (on(X, Y)) R(g, x, y, 1, 1, !on(X - 1, Y) || !on(X + 1, Y) || !on(X, Y - 1) || !on(X, Y + 1) ? edge : x + y < 30 - r * 0.5 ? hi : x + y > 30 + r * 0.55 ? lo : mid); }
    g.globalAlpha = 0.28; for (const [a, b, e, f] of lines) { const m = Math.ceil(Math.max(Math.abs(e - a), Math.abs(f - b)) * r); for (let i = 1; i < m; i++) R(g, Math.floor(15 + (a + ((e - a) * i) / m) * r), Math.floor(15 + (b + ((f - b) * i) / m) * r), 1, 1, edge); } g.globalAlpha = 1;
    return c;
  }
  /**
   * A 12 by 12 picture for the status bar, a new canvas each time so it can go straight into the page.
   *   'sky' (hour 0 to 23), 'heart' (health step, 0 is Normal, 5 and up is the worst), 'coin' ('copper' | 'silver' | 'gold'),
   *   'sound' (true | false), 'token', 'map', 'sheet', 'people', and the six stats: 'pro', 'con', 'int', 'wis', 'cha', 'ins'
   */
  function icon(name, n) {
    const c = cvs(12, 12), g = c.getContext('2d');
    if (name === 'sound') name = n === false ? 'soundoff' : 'soundon';
    if (ICONS[name]) { const [pal, ...rows] = ICONS[name]; put(g, 0, 0, rows, pal); return c; }
    if (name === 'coin') { // told apart by the pips as well as the metal: one, two, three
      const [dark, mid, light, mark] = { copper: ['#9c4f35', '#d9824f', '#ffbe8c', '#6e2f28'], silver: ['#7f86a8', '#c3cade', '#ffffff', '#4f5578'], gold: ['#c08428', '#ffd166', '#fff3b8', '#8a5518'] }[n] || [];
      if (!dark) return c;
      const cut = [4, 2, 1, 1, 0, 0, 0, 0, 1, 1, 2, 4], on = (x, y) => y >= 0 && y < 12 && x >= cut[y] && x < 12 - cut[y];
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (on(x, y)) R(g, x, y, 1, 1, on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1) ? mid : x + y < 11 ? light : dark);
      for (const [x, y] of { copper: [[5, 5]], silver: [[3, 5], [7, 5]], gold: [[5, 3], [3, 6], [7, 6]] }[n]) R(g, x, y, 2, 2, mark);
    } else if (name === 'sky') {
      const h = ((Math.floor(n) % 24) + 24) % 24, sun = h >= 6 && h < 19, k = sun ? (h - 6) / 12 : ((h + 5) % 24) / 10, low = h < 8 && h > 4 || h > 16 && h < 20;
      const [top, foot, land] = !sun && !low ? ['#1d2350', '#39428a', '#1f3a4a'] : low ? ['#7a6cc0', '#ffb27a', '#4d6a58'] : ['#58b4e8', '#b4e6f6', '#5fae5a'];
      for (let y = 0; y < 12; y++) for (let x = y === 0 || y === 11 ? 1 : 0; x < (y === 0 || y === 11 ? 11 : 12); x++) R(g, x, y, 1, 1, y > 9 ? land : mix(top, foot, y / 9));
      const x = Math.round(k * 6), y = Math.round(5 - Math.sin(k * Math.PI) * 4); // the top left of a body six across, or five
      if (sun) { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if ((i && i < 5) || (j && j < 5)) R(g, x + i, y + j, 1, 1, i + j < 4 ? '#fffbd8' : i + j > 7 ? '#ffc23a' : '#ffe06a'); } else {
        blob(g, x + 2.5, y + 2.5, 2.9, 2.9, (i, j) => ((i - x - 4) ** 2 + (j - y - 1.4) ** 2 < 5.2 ? null : '#fff6cf'));
        for (const [i, j] of [[1, 1], [10, 2], [6, 0], [2, 7], [9, 7]]) if (Math.hypot(i - x - 2.5, j - y - 2.5) > 3.6) R(g, i, j, 1, 1, '#cdd6ff');
      }
      for (let i = 1; i < 11; i++) R(g, i, 10, 1, 1, land);
    } else if (name === 'heart') {
      const step = clamp(Math.floor(n) || 0, 0, 5), on = (x, y) => y >= 0 && y < 12 && HEART[y][x] === 'x';
      const crack = [0, 6, 6, 5, 4, 5, 6, 5, 5, 5, 5, 0]; // where it splits, by row
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
        if (!on(x, y)) continue;
        const rim = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
        let full = x === 2 && y > 1 && y < 5 || x === 3 && y === 2 ? '#ffd0dc' : x > 8 || y > 7 ? '#d8344f' : '#ff5a72', X = x, Y = y;
        if (step === 1) { if (x > 7 && y < 4 && !(x === 8 && y === 3)) continue; } // a piece out of the shoulder
        if (step === 2) { if (x === crack[y] || y < 6 && x === crack[y] + 1) continue; if (x > crack[y]) full = rim ? '#d8344f' : null; } // cracked, and one side run dry
        if (step === 3) { if (y < 8) full = rim ? '#d8344f' : null; if (x === crack[y] && y < 6) full = null; } // the last of it, in the bottom
        if (step === 4) full = rim && (x + y) % 3 ? '#b06a86' : null; // nothing left but a broken line
        if (step === 5) { full = '#9c93ac'; if (x === crack[y] || x === crack[y] + 1) continue; if (x > crack[y]) { Y = y + 1; if (y > 9) continue; } else if (rim) full = '#c4bcd0'; } // in two, and grey
        if (full) R(g, X, Y, 1, 1, full);
      }
    }
    return c;
  }

  // --------------------------------------------------------- the emblems
  // One small picture for each thing the Codex lists. Symbols, not likenesses:
  // nobody gets a face here that the vault does not give them. The pen works in
  // edges, 0 to 24: f fills a shape, e an ellipse, l draws a line of whole pixels.
  const EMBLEMS = (() => {
    const RED = tones('#e8475c'), BLUE = tones('#4a90e0'), GOLD = tones('#f4b93e'), GREEN = tones('#56b44e'), PLUM = tones('#a06ae0'), WOOD = tones('#b87a48'), GREY = tones('#a9a6c4'), PAPER = ['#c49a78', '#e6c896', '#fff0cc', '#fffbe8'], PINK = tones('#ff8cc6'), TEAL = tones('#3fb8b0'), DARK = '#33204a';
    const roofed = (p, x, y, w, hh, T, wall = PAPER) => { // a small house: its left edge, the ridge, how wide, how tall
      const m = x + w / 2, eave = y + Math.round(hh * 0.5); p.r(x + 1, eave, w - 2, y + hh - eave, wall[2]); p.r(x + w - 3, eave, 2, y + hh - eave, wall[1]); p.r(x + 1, eave, w - 2, 1, wall[0]);
      p.f(T[2], m, y - 0.5, x + w + 0.5, eave, x - 0.5, eave); p.f(T[1], m, y - 0.5, x + w + 0.5, eave, m, eave); p.r(x, eave - 1, w, 1, T[0]);
    };
    const bust = (p, x, y, q, T) => { const b = y + q * 3.9; p.f(T[1], x - q * 1.5, b, x - q * 1.5, y + q * 2.9, x - q * 0.9, y + q * 2.2, x + q * 0.9, y + q * 2.2, x + q * 1.5, y + q * 2.9, x + q * 1.5, b); p.f(T[2], x - q * 1.5, b, x - q * 1.5, y + q * 2.9, x - q * 0.9, y + q * 2.2, x + q * 0.4, y + q * 2.2, x + q * 0.8, b); p.e(x, y + q, q, q * 1.05, T[1]); p.e(x - q * 0.14, y + q * 0.95, q * 0.82, q * 0.88, T[2]); p.e(x - q * 0.35, y + q * 0.6, q * 0.34, q * 0.34, T[3]); };
    const shieldly = (p, T, x, y, w, hh) => p.f(T, x, y, x + w, y, x + w, y + hh * 0.5, x + w * 0.82, y + hh * 0.78, x + w / 2, y + hh, x + w * 0.18, y + hh * 0.78, x, y + hh * 0.5);
    return {
      story(p) { p.f(RED[1], 1, 7, 12, 9, 23, 7, 23, 20, 12, 22, 1, 20); p.f(PAPER[2], 2, 5, 7, 4, 12, 7, 12, 20, 7, 17, 2, 18); p.f(PAPER[1], 22, 5, 17, 4, 12, 7, 12, 20, 17, 17, 22, 18); p.l(11, 7, 11, 19, PAPER[0]); for (const y of [7, 10, 13]) { p.l(4, y, 8, y + 1, '#a06a78'); p.l(15, y + 1, 19, y, '#94607a'); } p.f(GOLD[2], 17, 4, 20, 4, 20, 11, 18.5, 9, 17, 11); },
      place(p) { p.f(PAPER[2], 1, 8, 8, 5, 8, 20, 1, 23); p.f(PAPER[1], 8, 5, 15, 8, 15, 23, 8, 20); p.f(PAPER[2], 15, 8, 23, 5, 23, 20, 15, 23); p.f(GREEN[3], 1, 15, 8, 12, 8, 20, 1, 23); p.f(GREEN[2], 8, 14, 15, 17, 15, 23, 8, 20); p.l(15, 19, 22, 14, BLUE[2], 2); for (const [x, y] of [[4, 18], [6, 16], [9, 16], [11, 15], [13, 13]]) p.r(x, y, 1, 1, RED[1]); p.f(RED[1], 11, 7, 20, 7, 15.5, 15); p.e(15.5, 5.5, 4.5, 4.5, RED[1]); p.e(15, 5.2, 3.6, 3.8, RED[2]); p.e(15.5, 5.5, 1.6, 1.6, '#fff6e0'); },
      folk(p) { bust(p, 16, 1, 4.4, PLUM); p.cut(8.5, 9.5, 5.6, 5.8); p.f(null, 0, 23, 0, 17, 4, 13, 13, 13, 17, 17, 17, 23); bust(p, 8.5, 5, 4.6, GOLD); },

      d20(p) { p.f(RED[1], 12, 1, 22, 6.5, 22, 17.5, 12, 23, 2, 17.5, 2, 6.5); p.f(RED[2], 12, 1, 2, 6.5, 2, 17.5, 6, 16, 12, 5.5); p.f(mix(RED[2], RED[3], 0.5), 12, 1, 12, 5.5, 2, 6.5); p.f(RED[0], 6, 16.5, 18, 16.5, 12, 23); p.f(RED[1], 2, 17.5, 6, 16.5, 12, 23); p.f(RED[3], 12, 5, 19, 17, 5, 17); p.dots(8, 11, ['xxx.xxx', '..x.x.x', 'xxx.x.x', 'x...x.x', 'xxx.xxx'], '#5a1238'); },
      quill(p) { p.l(3, 21, 12, 12, PAPER[1]); p.f(BLUE[2], 22, 1, 23, 5, 19, 12, 12, 16, 8, 16, 8, 12, 12, 5, 17, 2); p.f(BLUE[3], 22, 1, 17, 2, 12, 5, 8, 12, 8, 15.5); p.l(8, 15, 20, 3, '#fffbe8'); p.l(15, 12, 18, 11, BLUE[1]); p.l(12, 14, 15, 13, BLUE[1]); p.l(3, 21, 6, 18, GOLD[1]); p.l(9, 21, 12, 20, PINK[2]); p.l(12, 20, 15, 21, PINK[2]); p.l(16, 21, 20, 20, PINK[2]); },

      college(p) { p.r(3, 14, 5, 9, GREY[2]); p.f(BLUE[2], 5.5, 7, 9, 14, 2, 14); p.r(16, 12, 5, 11, GREY[1]); p.f(BLUE[1], 18.5, 5, 22, 12, 15, 12); p.r(8, 10, 8, 13, PAPER[2]); p.r(13, 10, 3, 13, PAPER[1]); p.f(PLUM[2], 12, 0.5, 17.5, 10, 6.5, 10); p.f(PLUM[1], 12, 0.5, 17.5, 10, 12.5, 10); p.r(7, 9, 10, 1, PLUM[0]); p.r(11, 12, 2, 3, GOLD[2]); p.r(10, 18, 4, 5, WOOD[0]); p.r(5, 16, 1, 2, GOLD[2]); p.r(18, 15, 1, 2, GOLD[2]); },
      rune(p) { p.f(GREY[1], 7, 3, 12, 1, 17, 3, 20, 9, 20, 22, 4, 22, 4, 9); p.f(GREY[2], 7, 3, 12, 1, 14, 2, 16, 9, 16, 22, 4, 22, 4, 9); p.f(GREY[3], 7, 3, 12, 1, 8, 5, 6, 10, 6, 15, 4, 15, 4, 9); p.f('#6f8fc4', 7, 5, 11, 4, 17, 6, 17, 14, 12, 18, 11, 20, 7, 20); for (const [a, b, c, d] of [[8, 6, 8, 18], [10, 9, 14, 6], [10, 14, 14, 11]]) p.l(a, b, c, d, '#7ff0ff', 2); p.l(8, 6, 8, 18, '#e8ffff'); p.r(1, 21, 22, 2, GREEN[1]); p.r(1, 21, 14, 1, GREEN[2]); p.r(3, 19, 2, 2, GREEN[2]); p.r(19, 20, 2, 1, GREEN[2]); },
      flame(p) { p.f(RED[2], 13, 1, 15, 6, 18, 9, 19, 6, 21, 12, 21, 17, 18, 22, 12, 23, 6, 22, 3, 17, 3, 12, 6, 7, 7, 10, 10, 7); p.f('#ff9a3c', 13, 6, 14, 11, 17, 13, 18, 17, 16, 21, 12, 23, 8, 21, 6, 17, 7, 13, 10, 13); p.f('#ffd84a', 12, 11, 15, 16, 15, 20, 12, 22.5, 9, 20, 9, 16); p.e(12, 19.5, 1.8, 2.6, '#fffbe0'); },
      flask(p) { p.f('#bfe8f4', 9, 4, 15, 4, 15, 10, 22, 21, 20, 23, 4, 23, 2, 21, 9, 10); p.f(GREEN[2], 7, 14, 17, 14, 21, 21, 19.5, 22, 4.5, 22, 3, 21); p.f(GREEN[1], 14, 14, 17, 14, 21, 21, 19.5, 22, 15, 22); p.r(7, 14, 10, 1, GREEN[3]); p.r(8, 2, 8, 2, '#eefcff'); p.e(9, 18.5, 1.5, 1.5, '#e8ffc0'); p.e(14, 17, 1, 1, '#e8ffc0'); p.e(13, 20.5, 1, 1, GREEN[3]); p.l(10, 5, 10, 10, '#ffffff'); p.r(11, 11, 2, 2, GREEN[3]); },
      leafcross(p) { p.f(TEAL[1], 8, 1, 16, 1, 16, 8, 23, 8, 23, 16, 16, 16, 16, 23, 8, 23, 8, 16, 1, 16, 1, 8, 8, 8); p.r(9, 2, 6, 20, TEAL[3]); p.r(2, 9, 20, 6, TEAL[3]); p.f(GREEN[1], 6, 18, 6, 11, 11, 6, 18, 5, 18, 12, 13, 17); p.f(GREEN[2], 6, 18, 6, 11, 11, 6, 18, 5); p.l(5, 18, 16, 7, '#efffc0'); p.l(9, 14, 9, 10, '#d3f29a'); p.l(12, 11, 15, 11, '#d3f29a'); },
      broom(p) { p.l(20, 2, 11, 11, WOOD[2], 2); p.l(20, 2, 11, 11, WOOD[3]); p.f(GOLD[2], 9, 9, 15, 15, 9, 23, 6, 21, 4, 22, 3, 19, 1, 18, 2, 14); p.f(GOLD[1], 15, 15, 9, 23, 7, 21, 12, 13); for (const [a, b, c, d] of [[9, 12, 4, 16], [10, 14, 5, 19], [12, 15, 8, 20]]) p.l(a, b, c, d, GOLD[0]); p.l(8, 9, 14, 15, RED[2], 2); },
      crate(p) { p.r(2, 5, 20, 18, WOOD[2]); p.r(2, 5, 20, 3, WOOD[3]); p.r(2, 20, 20, 3, WOOD[1]); p.r(2, 5, 3, 18, WOOD[3]); p.r(19, 5, 3, 18, WOOD[1]); for (const y of [8, 19]) p.r(5, y, 14, 1, WOOD[0]); p.r(5, 9, 14, 10, WOOD[1]); p.f(WOOD[3], 5, 19, 5, 16, 16, 9, 19, 9, 19, 12, 8, 19); p.f(WOOD[2], 5, 19, 5, 18, 19, 9, 19, 12, 8, 19); for (const [x, y] of [[3, 6], [20, 6], [3, 21], [20, 21]]) p.r(x, y, 1, 1, '#fff0cc'); },
      spectacles(p) { for (const x of [6.5, 17.5]) { p.e(x, 13, 5.5, 5.6, GOLD[x < 9 ? 2 : 1]); p.e(x, 13, 4.4, 4.5, '#5ab8dc'); p.e(x - 0.5, 12.5, 3.4, 3.5, '#8fe0f4'); p.l(x - 2.5, 13, x + 0.5, 10, '#f2ffff'); p.l(x - 0.5, 14, x + 1.5, 12, '#d8f8ff'); } p.r(11, 11, 2, 2, GOLD[3]); p.r(1, 10, 2, 2, GOLD[3]); p.r(21, 10, 2, 2, GOLD[2]); },
      village(p) { roofed(p, 11, 3, 11, 13, BLUE); p.r(15, 11, 3, 2, GOLD[2]); roofed(p, 2, 8, 12, 14, RED); p.r(6, 17, 3, 5, WOOD[0]); p.e(18.5, 18.5, 4, 3.8, GREEN[1]); p.e(17.8, 17.8, 2.8, 2.6, GREEN[2]); p.r(1, 21, 22, 2, GREEN[2]); },
      mountains(p) { p.f(PLUM[1], 16, 4, 23, 21, 9, 21); p.f('#fffaf4', 16, 4, 18.5, 10, 16, 9, 14, 10.5); p.f(BLUE[2], 8.5, 6, 16, 21, 1, 21); p.f(BLUE[1], 8.5, 6, 16, 21, 9.5, 21); p.f('#fffaf4', 8.5, 6, 12, 13, 9.5, 11.5, 7.5, 13.5, 5, 13); p.r(1, 20, 22, 3, GREEN[2]); p.r(1, 22, 22, 1, GREEN[1]); },
      farm(p) { p.f(RED[2], 9, 2, 15, 5, 17, 10, 17, 18, 1, 18, 1, 10, 3, 5); p.f(RED[0], 9, 1, 16, 4.5, 18, 10, 16, 10, 14.5, 6, 9, 3, 3.5, 6, 2, 10, 0.5, 10, 2, 4.5); p.r(5, 11, 8, 7, '#fff0dc'); p.r(6, 12, 6, 6, RED[1]); p.l(6, 12, 11, 17, '#fff0dc'); p.l(11, 12, 6, 17, '#fff0dc'); p.r(8, 6, 2, 2, GOLD[2]); p.r(1, 18, 22, 5, GREEN[2]); p.l(1, 21, 14, 18, GOLD[2]); p.l(4, 22, 20, 18, GOLD[2]); p.l(12, 22, 22, 20, GOLD[2]); for (const x of [18, 20, 22]) { p.r(x, 12, 1, 7, GOLD[1]); p.r(x - (x > 21 ? 1 : 0), 10, 1 + (x > 21 ? 1 : 0), 4, GOLD[3]); } },
      arch(p) { p.e(12, 11.5, 10.5, 10.5, GREY[2]); p.r(1, 12, 22, 11, GREY[2]); p.r(1, 11, 1, 1, null); p.cut(12, 12.5, 5.5, 6); p.r(7, 12, 10, 11, null); for (const [a, b, c, d] of [[7, 8, 3, 5], [16, 8, 20, 5], [11, 1, 11, 5], [1, 12, 6, 12], [17, 12, 22, 12], [1, 17, 6, 17], [17, 17, 22, 17]]) p.l(a, b, c, d, GREY[0]); p.r(5, 13, 1, 10, GREY[1]); p.r(21, 13, 2, 10, GREY[1]); p.f(GOLD[2], 9.5, 1, 14.5, 1, 13.5, 7, 10.5, 7); },
      castle(p) { p.r(4, 13, 16, 10, PAPER[2]); p.r(15, 13, 5, 10, PAPER[1]); for (const x of [8, 11, 14]) p.r(x, 11, 2, 2, PAPER[2]); for (const [x, T] of [[2, PINK], [18, PINK]]) { p.r(x, 11, 4, 12, PAPER[x < 9 ? 3 : 1]); p.f(T[2], x + 2, 5, x + 5, 11, x - 1, 11); p.f(T[1], x + 2, 5, x + 5, 11, x + 2, 11); } p.r(9, 9, 6, 5, PAPER[2]); p.f(PINK[2], 12, 2, 16, 9, 8, 9); p.f(PINK[1], 12, 2, 16, 9, 12, 9); p.r(12, 1, 4, 2, GOLD[2]); p.r(10, 17, 4, 6, WOOD[0]); p.r(11, 16, 2, 1, WOOD[0]); p.r(11, 11, 2, 2, BLUE[2]); p.r(3, 14, 1, 3, BLUE[2]); p.r(19, 14, 1, 3, BLUE[2]); },
      cellar(p) { p.r(1, 2, 22, 21, GREY[1]); p.r(1, 2, 22, 2, GREY[3]); p.r(1, 2, 2, 21, GREY[2]); p.r(4, 5, 16, 16, DARK); for (let i = 0; i < 5; i++) { p.r(4 + i * 3, 18 - i * 3 + 0, 16 - i * 3, 3, i < 1 ? DARK : DARK); } for (let i = 0; i < 5; i++) { p.r(4 + i * 3, 6 + i * 3, 4, 1, [GOLD[3], GOLD[2], GOLD[1], '#a87060', '#74506a'][i]); p.r(4, 7 + i * 3, 4 + i * 3 - 0, 2, ['#c49a6a', '#a87a60', '#8a6060', '#6a4a62', '#4e3658'][i]); } },
      house(p) { p.r(16, 4, 3, 7, WOOD[1]); roofed(p, 2, 3, 20, 20, TEAL); p.r(10, 16, 4, 7, WOOD[1]); p.r(13, 19, 1, 1, GOLD[3]); for (const x of [5, 16]) { p.r(x, 15, 3, 4, WOOD[0]); p.r(x, 15, 3, 3, GOLD[3]); } p.e(12, 9, 1.6, 1.6, GOLD[3]); },
      coins(p) { for (const [x, y, n] of [[16.5, 9, 4], [8, 12.5, 3]]) for (let i = n - 1; i >= 0; i--) { const v = y + i * 3; p.e(x, v + 1.8, 6.2, 3, GOLD[0]); p.e(x, v, 6.2, 3, GOLD[2]); if (!i) { p.e(x, v, 4.4, 1.9, GOLD[1]); p.e(x, v + 0.2, 3.6, 1.4, GOLD[3]); } } p.r(8, 1, 1, 5, '#fffbe0'); p.r(6, 3, 5, 1, '#fffbe0'); },
      shop(p) { p.r(3, 9, 18, 14, PAPER[2]); p.r(18, 9, 3, 14, PAPER[1]); p.r(5, 13, 8, 6, WOOD[0]); p.r(6, 14, 6, 4, '#8fe0f4'); p.l(6, 16, 8, 14, '#f2ffff'); p.r(15, 13, 4, 10, WOOD[1]); p.r(15, 17, 1, 1, GOLD[3]); for (let i = 0; i < 7; i++) { p.r(1 + i * 3, 3, 3, 7, i % 2 ? '#fff6e4' : RED[2]); p.r(1 + i * 3, 8, 3, 2, i % 2 ? '#ead2c0' : RED[1]); if (i % 2 === 0) p.r(2 + i * 3, 10, 1, 1, RED[1]); } p.r(2, 2, 19, 1, RED[0]); p.r(1, 21, 14, 2, WOOD[2]); },
      tankard(p) { p.e(18, 14, 5, 5.4, GOLD[1]); p.cut(18, 14, 2.8, 3.2); p.r(4, 7, 13, 16, WOOD[2]); p.r(13, 7, 4, 16, WOOD[1]); p.r(5, 7, 2, 16, WOOD[3]); for (const x of [8, 12]) p.r(x, 8, 1, 14, WOOD[0]); p.r(4, 11, 13, 2, GOLD[2]); p.r(4, 19, 13, 2, GOLD[2]); p.r(13, 11, 4, 2, GOLD[1]); p.r(13, 19, 4, 2, GOLD[1]); for (const [x, y, q] of [[5.5, 6, 3], [10.5, 4.6, 3.6], [15, 6, 3]]) p.e(x, y, q, q, '#fff8e4'); p.r(6, 8, 2, 3, '#fff8e4'); p.r(8, 5, 5, 3, '#fff8e4'); p.e(12, 5.8, 1, 1, '#e6d0b8'); },
      fountain(p) { p.e(12, 18, 11, 5, GREY[1]); p.e(12, 17, 11, 4.4, GREY[3]); p.e(12, 17, 9, 3, BLUE[2]); p.r(11, 9, 3, 9, GREY[2]); p.e(12.5, 10, 5, 2, GREY[2]); p.e(12.5, 9.4, 4, 1.2, BLUE[3]); for (const [a, b, c, d] of [[12, 1, 12, 8], [10, 3, 8, 5], [8, 5, 7, 10], [14, 3, 16, 5], [16, 5, 17, 10], [5, 12, 5, 15], [19, 12, 19, 15]]) p.l(a, b, c, d, '#a8ecff'); p.r(11, 1, 3, 3, '#e6fbff'); p.l(6, 17, 9, 18, '#c8f4ff'); p.l(15, 18, 18, 17, '#c8f4ff'); },
      board(p) { p.r(4, 4, 2, 19, WOOD[1]); p.r(18, 4, 2, 19, WOOD[0]); p.f(WOOD[3], 12, 1, 23, 5, 1, 5); p.r(2, 5, 20, 13, WOOD[1]); p.r(3, 6, 18, 11, WOOD[2]); p.r(4, 7, 5, 6, PAPER[2]); p.r(10, 7, 5, 4, PINK[3]); p.r(10, 12, 5, 4, PAPER[3]); p.r(16, 8, 4, 6, '#c8ecff'); for (const [x, y] of [[6, 7], [12, 7], [12, 12], [18, 8]]) p.r(x, y, 1, 1, RED[1]); for (const [x, y, w] of [[5, 9, 3], [5, 11, 2], [11, 9, 3], [11, 14, 3], [17, 10, 2], [17, 12, 2]]) p.r(x, y, w, 1, WOOD[0]); },
      train(p) { p.f(GREY[1], 5, 23, 8, 20, 16, 20, 19, 23); p.r(4, 21, 16, 1, WOOD[1]); p.f(RED[2], 7, 2, 17, 2, 20, 5, 20, 19, 4, 19, 4, 5); p.f(RED[1], 14, 2, 17, 2, 20, 5, 20, 19, 16, 19); p.r(6, 5, 12, 6, DARK); p.r(7, 6, 4, 4, '#8fe0f4'); p.r(13, 6, 4, 4, '#8fe0f4'); p.l(7, 8, 9, 6, '#f2ffff'); p.l(13, 8, 15, 6, '#f2ffff'); p.r(4, 12, 16, 1, GOLD[2]); p.e(7.5, 15.5, 1.6, 1.6, GOLD[3]); p.e(16.5, 15.5, 1.6, 1.6, GOLD[3]); p.r(10, 14, 4, 3, RED[0]); p.r(4, 18, 16, 2, GREY[0]); p.r(9, 3, 6, 1, GOLD[3]); },
      candy(p) { p.f(PINK[1], 1, 6, 8, 11, 8, 13, 1, 18, 3, 12); p.f(PINK[1], 23, 6, 16, 11, 16, 13, 23, 18, 21, 12); p.l(2, 8, 6, 11, PINK[3]); p.l(21, 8, 17, 11, PINK[3]); p.e(12, 12, 6.6, 6.6, RED[2]); p.f('#fff6ea', 9, 6, 12, 5.4, 10, 12, 12, 18.5, 9, 18, 7, 12); p.f('#fff6ea', 15, 6.5, 17.5, 8.5, 15.5, 12, 17, 16, 15, 17.6, 13, 12); p.e(9, 9, 1.4, 1.4, '#ffffff'); },
      river(p) { p.e(12, 12, 11, 11, GREEN[2]); p.e(9, 7, 6, 4, GREEN[3]); p.f(BLUE[2], 12, 1, 17, 2, 15, 6, 11, 9, 11, 11, 17, 14, 19, 17, 17, 21.5, 12, 23, 8, 22, 12, 18, 11, 16, 6, 13, 5, 9, 9, 5); p.f(BLUE[3], 13, 1, 15, 2, 13, 5, 8, 9, 8, 11, 14, 15, 15, 18, 12, 22, 11, 22, 13, 18, 12, 16, 7, 12, 7, 8, 11, 5); p.r(8, 10, 2, 1, '#f2ffff'); p.r(13, 16, 2, 1, '#f2ffff'); for (const [x, y] of [[18, 9], [4, 16]]) { p.e(x, y, 2, 2.4, GREEN[1]); p.e(x - 0.5, y - 0.5, 1.2, 1.4, '#c4ee7c'); } },
      schoolhouse(p) { p.r(3, 13, 18, 10, PAPER[2]); p.r(17, 13, 4, 10, PAPER[1]); p.f(RED[2], 5, 8, 19, 8, 23, 14, 1, 14); for (const x of [7, 11, 15]) p.l(x, 8, x + (x - 11 >> 1), 13, RED[1]); p.r(1, 13, 22, 1, RED[0]); p.r(9, 4, 6, 4, PAPER[2]); p.r(10, 4, 4, 4, DARK); p.r(11, 5, 2, 2, GOLD[2]); p.r(10, 7, 4, 1, GOLD[2]); p.f(RED[2], 12, 0.5, 17, 4, 7, 4); p.r(10, 17, 4, 6, WOOD[1]); for (const x of [5, 16]) { p.r(x, 16, 3, 4, '#8fe0f4'); p.r(x, 18, 3, 1, '#fff6e4'); } },
      tree(p) { p.f(WOOD[1], 10, 12, 14, 12, 14, 20, 15, 23, 6, 23, 10, 20); p.r(10, 13, 2, 8, WOOD[2]); for (const [x, y, q] of [[12, 6.5, 5.5], [6.5, 11, 5.4], [17.5, 11, 5.4], [12, 12, 5]]) p.e(x, y, q, q, GREEN[1]); for (const [x, y, q] of [[11, 5.6, 4.2], [5.8, 10, 3.9], [16.6, 10, 3.9], [11, 11, 3.4]]) p.e(x, y, q, q, GREEN[2]); for (const [x, y] of [[9.5, 4], [4.5, 8.5], [15.5, 8.5]]) p.e(x, y, 1.7, 1.5, GREEN[3]); p.dots(15, 15, ['x.......', 'xxx.....', 'xxxx....', '.xxx....', 'xxxxx...', '.xxxx...', '.xxxxx..', '..xxxx..'], '#e88a4a'); p.dots(15, 15, ['.....xx.', '....xxxx', '....x.xx', '......xx', '.....xx.', '.....xx.'], '#ffb878'); p.r(16, 17, 1, 1, DARK); p.r(16, 20, 1, 2, '#ffe6c0'); },
      hides(p) { p.r(3, 5, 18, 16, DARK); p.r(2, 2, 2, 21, WOOD[2]); p.r(20, 2, 2, 21, WOOD[1]); p.r(1, 3, 22, 2, WOOD[3]); p.r(2, 20, 20, 1, WOOD[1]); p.f('#c87848', 5, 6, 8, 6, 9.5, 8, 11, 6, 13, 6, 14.5, 8, 16, 6, 19, 6, 19, 9, 16.5, 11, 17, 15, 19, 17, 19, 19, 16, 19, 14, 17.5, 12, 19.5, 10, 17.5, 8, 19, 5, 19, 5, 17, 7, 15, 7.5, 11, 5, 9); p.f('#f2b880', 9.5, 9, 14, 9, 14.5, 12, 14, 16, 10, 16, 9, 12); for (const [x, y] of [[4, 6], [19, 6], [4, 18], [19, 18], [11, 5], [12, 5]]) p.r(x, y, 1, 1, PAPER[3]); },
      cave(p) { p.f(GREY[1], 1, 22, 2, 13, 6, 6, 11, 2, 16, 3, 21, 9, 23, 17, 23, 22); p.f(GREY[2], 1, 22, 2, 13, 6, 6, 11, 2, 14, 3, 9, 8, 6, 14, 5, 22); p.f(GREY[3], 6, 7, 11, 2.6, 12, 4, 8, 7.5); p.f(DARK, 7, 22, 7, 15, 10, 10, 14, 10, 17, 15, 17, 22); p.f('#6a4a8a', 9, 22, 9.5, 18, 12, 15, 14.5, 18, 15, 22); p.f(GREY[2], 10, 10, 11.6, 10, 11, 14); p.f(GREY[1], 13, 10, 15, 11, 14, 14); p.r(1, 21, 22, 2, GREEN[2]); p.r(8, 21, 8, 2, '#8a6a9a'); },
      shield(p) { shieldly(p, GREY[3], 2, 2, 20, 21); shieldly(p, BLUE[2], 4, 4, 16, 17); p.f(BLUE[1], 12, 4, 20, 4, 20, 12, 17, 17, 12, 21); p.r(11, 4, 2, 16, GOLD[2]); p.r(4, 9, 16, 2, GOLD[2]); p.e(12, 10, 2.6, 2.6, GOLD[3]); for (const [x, y] of [[2, 3], [21, 3], [11, 22]]) p.r(x, y, 1, 1, GREY[0]); },

      sun(p) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), q = i % 2 ? 10.8 : 11; const w = i % 2 ? 2.2 : 3; p.f(i % 2 ? '#ff9a3c' : GOLD[2], 12 + c * q, 12 + s * q, 12 - s * w + c * 5, 12 + c * w + s * 5, 12 + s * w + c * 5, 12 - c * w + s * 5); } p.e(12, 12, 6.6, 6.6, '#ff9a3c'); p.e(12, 12, 5.8, 5.8, '#ffd84a'); p.e(10.8, 10.8, 3.6, 3.6, '#fff3a0'); },
      moon(p) { p.e(12, 12, 10.5, 10.5, '#c8bedc'); p.e(11.2, 11.4, 9.5, 9.6, '#f4ecd4'); p.e(9.5, 9, 6, 5.6, '#fffbea'); for (const [x, y, q] of [[14.5, 8, 2.5], [8, 14.5, 3], [16, 15.5, 2], [7.5, 7.5, 1.4], [12.5, 19, 1.5]]) { p.e(x, y, q, q, '#d2c6d2'); p.e(x + 0.5, y + 0.6, q - 0.7, q - 0.7, '#e2d8da'); } },
      planet(p) { p.e(12, 12, 10.5, 10.5, BLUE[1]); p.e(11.3, 11.3, 9.6, 9.6, BLUE[2]); p.f(GREEN[2], 5, 5, 10, 2.5, 13, 4, 11, 8, 13, 10, 9, 14, 6, 12, 3, 12, 3, 8); p.f(GREEN[2], 15, 11, 20, 9, 21.5, 13, 19, 18, 15, 20, 14, 15); p.f(GREEN[2], 6, 17, 10, 17, 12, 21, 9, 21); p.f(GREEN[3], 5, 6, 9, 3.5, 10, 5, 7, 9, 4, 10); p.f(GREEN[1], 18, 11, 20, 9, 21.5, 13, 19, 18, 17, 19); p.l(12, 6, 18, 6, '#f2fbff'); p.l(8, 15, 14, 15, '#f2fbff'); p.l(16, 7, 19, 7, '#f2fbff'); },
      comet(p) { p.f('#5a8ae8', 23, 1, 15, 17, 6, 11); p.f('#8fd8ff', 21, 3, 13, 17, 7, 12); p.f('#d8f6ff', 18, 6, 11, 16, 8, 13); p.l(12, 4, 16, 1, '#8fd8ff'); p.l(19, 15, 22, 10, '#8fd8ff'); p.e(8, 16, 6, 6, '#a8ecff'); p.e(7.6, 15.8, 4.6, 4.6, '#e6fbff'); p.e(6.8, 15, 2.4, 2.4, '#ffffff'); },
      lyre(p) { p.f(GOLD[2], 3, 2, 7, 2, 8, 5, 6, 9, 8, 15, 16, 15, 18, 9, 16, 5, 17, 2, 21, 2, 22, 8, 20, 17, 15, 22, 9, 22, 4, 17, 2, 8); p.f(GOLD[1], 17, 2, 21, 2, 22, 8, 20, 17, 15, 22, 12, 22, 12, 18, 17, 15, 19, 9); p.f(GOLD[3], 3, 3, 5, 3, 4, 8, 6, 15, 5, 15, 3, 8); p.f(DARK, 8, 7, 16, 7, 18, 10, 16, 16, 8, 16, 6, 10); p.r(5, 5, 14, 2, PLUM[2]); for (const x of [9, 12, 15]) p.r(x - (x > 14 ? 1 : 0), 7, 1, 10, '#fffbe8'); p.r(8, 17, 7, 1, WOOD[0]); },
      guitar(p) { p.l(21, 2, 11, 12, WOOD[0], 2); p.r(19, 1, 4, 4, WOOD[1]); p.r(19, 1, 1, 1, GOLD[3]); p.r(22, 4, 1, 1, GOLD[3]); p.e(11.5, 12.5, 4.6, 4.6, RED[1]); p.e(7.5, 16.5, 6.5, 6.5, RED[1]); p.e(11, 12, 3.6, 3.6, '#ff9a3c'); p.e(7, 16, 5.4, 5.4, '#ff9a3c'); p.e(5.6, 14.2, 2, 1.6, '#ffd08a'); p.e(10, 14, 2, 2, DARK); p.l(20, 3, 6, 17, '#fffbe8'); p.l(4, 16, 7, 19, WOOD[0]); },
      goose(p) { p.e(9.5, 17, 8.5, 5.6, '#d6d2e4'); p.e(9.5, 16, 7.8, 4.6, '#fffaf0'); p.f('#fffaf0', 1, 11, 6, 13, 5, 18); p.f('#fffaf0', 13, 19, 12, 12, 13.5, 6, 18, 6, 17, 13, 17.5, 18); p.f('#d6d2e4', 16, 8, 18, 7, 17, 13, 17.5, 18, 15.5, 19); p.e(15.5, 5, 3.8, 3.6, '#fffaf0'); p.f('#ff9a3c', 18, 3, 23, 5, 23, 7, 18, 7); p.r(18, 5, 5, 1, '#b8483c'); for (const x of [19, 21]) p.r(x, 5, 1, 1, '#ffffff'); p.r(16, 4, 1, 1, DARK); p.l(4, 15, 7, 18, '#b9b2d0'); p.l(7, 18, 11, 18, '#b9b2d0'); p.l(11, 18, 12, 16, '#b9b2d0'); p.r(7, 21, 1, 2, '#ff9a3c'); p.r(11, 21, 1, 2, '#ff9a3c'); },
      squirrel(p) { const N = tones('#d8804a'); p.e(6.5, 9, 5.5, 7.6, N[1]); p.e(6, 8, 4, 5.8, N[2]); p.e(4.8, 5.8, 1.8, 2.6, N[3]); p.cut(10, 13.5, 1.6, 4); p.e(12.5, 17.5, 5.6, 5.4, N[1]); p.e(12.5, 17, 4.8, 4.8, N[2]); p.e(14.5, 18, 2.6, 3.8, '#ffe6c0'); p.e(16.5, 9.5, 4.4, 4, N[2]); p.r(14, 3, 2, 4, N[2]); p.r(17, 3, 2, 4, N[1]); p.r(18, 8, 1, 2, DARK); p.e(19, 11, 1.8, 1.4, '#ffe6c0'); p.r(20, 10, 1, 1, DARK); p.e(19, 17, 2, 2.4, GOLD[2]); p.r(17, 14, 4, 2, WOOD[1]); p.r(18, 13, 1, 1, WOOD[0]); p.r(18, 16, 1, 1, GOLD[3]); p.r(8, 21, 9, 2, N[1]); },
      helm(p) { p.f(GREY[2], 12, 1, 18, 3, 21, 8, 21, 18, 17, 23, 7, 23, 3, 18, 3, 8, 6, 3); p.f(GREY[1], 12, 1, 18, 3, 21, 8, 21, 18, 17, 23, 13, 23); p.f(GREY[3], 11, 2, 7, 4, 4.5, 8, 4.5, 11, 7, 11, 8, 6); p.r(4, 9, 16, 5, DARK); p.r(6, 10, 4, 3, RED[2]); p.r(14, 10, 4, 3, RED[2]); p.r(7, 11, 2, 1, '#ffc0a0'); p.r(15, 11, 2, 1, '#ffc0a0'); p.r(11, 2, 2, 7, GREY[0]); p.r(11, 14, 2, 8, GREY[0]); for (const y of [17, 19]) { p.r(7, y, 2, 1, DARK); p.r(15, y, 2, 1, DARK); } },
      cog(p) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, c = Math.cos(a), s = Math.sin(a), at = (q, w) => [12 + c * q - s * w, 12 + s * q + c * w]; p.f(c + s > 0.4 ? GOLD[1] : GOLD[2], ...at(11.2, 2), ...at(11.2, -2), ...at(6, -2.8), ...at(6, 2.8)); } p.e(12, 12, 8.4, 8.4, GOLD[1]); p.e(11.5, 11.5, 7.4, 7.4, GOLD[2]); p.e(9.6, 9.4, 3.6, 3.2, GOLD[3]); p.e(12, 12, 4.4, 4.4, GOLD[0]); p.cut(12, 12, 3.3, 3.3); for (const [x, y] of [[9, 9], [14, 9], [9, 14], [14, 14]]) p.r(x, y, 1, 1, GOLD[0]); },
      swords(p) { for (const m of [0, 1]) { const x = (v) => (m ? 24 - v : v); p.f('#eef4ff', x(2), 1, x(8), 3, x(14), 8, x(18), 16, x(15.5), 17.5, x(11), 10.5, x(6), 6); p.f('#a8b4dc', x(2), 1, x(6), 6, x(11), 10.5, x(15.5), 17.5, x(16.5), 17, x(12), 9.5, x(7), 5); p.f(GOLD[2], x(13), 18, x(19), 14.5, x(20), 16.5, x(14), 20); p.f(RED[1], x(16.5), 19, x(18.7), 17.6, x(21), 22, x(19), 23); } },
      book(p) { p.f(PLUM[1], 4, 3, 6, 1, 21, 1, 21, 21, 19, 23, 4, 23); p.r(6, 19, 14, 3, PAPER[2]); p.r(6, 20, 14, 1, PAPER[1]); p.r(4, 2, 16, 17, PLUM[2]); p.r(4, 2, 3, 20, PLUM[0]); p.r(5, 2, 1, 20, PLUM[1]); p.r(8, 3, 11, 1, PLUM[3]); p.r(9, 5, 9, 11, GOLD[2]); p.r(10, 6, 7, 9, PLUM[2]); p.r(11, 8, 5, 1, GOLD[3]); p.r(12, 10, 3, 1, GOLD[3]); p.f(RED[2], 15, 19, 18, 19, 18, 23.5, 16.5, 22, 15, 23.5); },
      figurine(p) { const C = tones('#e0986a'); p.r(5, 20, 14, 3, WOOD[1]); p.r(5, 20, 14, 1, WOOD[3]); p.e(11, 5.5, 3.8, 4, C[1]); p.e(10.6, 5.2, 3, 3.2, C[2]); p.r(9, 3, 2, 1, C[3]); p.f(C[2], 8, 9, 14, 9, 15, 16, 7, 16); p.f(C[1], 12, 9, 14, 9, 15, 16, 12, 16); p.r(8, 16, 2, 4, C[2]); p.r(12, 16, 2, 4, C[1]); p.l(7, 10, 5, 14, C[2], 2); p.l(14, 10, 17, 8, C[1], 2); p.r(18, 4, 1, 8, WOOD[3]); p.r(16, 2, 6, 3, GREY[2]); p.r(16, 2, 6, 1, GREY[3]); },
      person(p) { bust(p, 12, 1, 5.6, PLUM); },
      vial(p) { p.r(9, 1, 6, 4, WOOD[2]); p.r(13, 1, 2, 4, WOOD[1]); p.r(8, 5, 8, 2, '#eefcff'); p.f('#b8dcf0', 9, 7, 15, 7, 15, 9, 18, 12, 18, 21, 16, 23, 8, 23, 6, 21, 6, 12, 9, 9); p.f('#6a607c', 7, 15, 10, 14, 14, 15.5, 17, 14.5, 17, 21, 15.5, 22, 8.5, 22, 7, 21); p.f('#4e4562', 13, 16, 17, 15, 17, 21, 15.5, 22, 13, 22); for (const [x, y] of [[8, 17], [11, 16], [10, 20], [14, 18], [12, 19], [15, 20]]) p.r(x, y, 1, 1, '#a89cb8'); p.r(7, 12, 1, 8, '#ffffff'); p.r(8, 10, 1, 2, '#ffffff'); },
    };
  })();
  const OPENPAGE = ['.......xxxxx', '..........xx', 'xxxxx....x.x', 'x.......x..x', 'x......x...x', 'x.....x.....', 'x....x......', 'x........x..', 'x........x..', 'x........x..', 'x........x..', 'xxxxxxxxxx..'];
  const emblems = new Map();
  /**
   * A 24 by 24 picture for the left of a line in the Codex, on nothing, with a pale edge so that it stands off a dark page.
   * A new canvas each time, so it can go straight into the page; null for a kind it does not know. The kinds are the keys of
   * EMBLEMS, and 'page': the mark for "open the page", in one flat pink, twelve dots across, so half size is sharp as well.
   */
  function emblem(kind) {
    if (kind !== 'page' && !Object.prototype.hasOwnProperty.call(EMBLEMS, kind)) return null;
    if (!emblems.has(kind)) emblems.set(kind, drawEmblem(kind));
    const c = cvs(24, 24); c.getContext('2d').drawImage(emblems.get(kind), 0, 0); return c;
  }
  function drawEmblem(kind) {
    const c = cvs(24, 24), g = c.getContext('2d', { willReadFrequently: true });
    if (kind === 'page') { OPENPAGE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'x') R(g, x * 2, y * 2, 2, 2, '#ff8cc6'); })); return c; }
    const r = (x, y, w, hh, col) => { x = Math.round(x); y = Math.round(y); if (col) R(g, x, y, w, hh, col); else g.clearRect(x, y, w, hh); };
    const e = (cx, cy, rx, ry, col) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) r(x, y, 1, 1, col); };
    EMBLEMS[kind]({
      r, e, cut: (cx, cy, rx, ry) => e(cx, cy, rx, ry, null),
      l(x0, y0, x1, y1, col, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) r(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col); },
      dots(x, y, rows, col) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') r(x + i, y + j, 1, 1, col); })); },
      f(col, ...pts) { poly({ set fillStyle(c) {}, fillRect: (x, y, w, hh) => r(x, y, w, hh, col) }, 24, col, pts); },
    });
    const a = g.getImageData(0, 0, 24, 24).data, on = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 24 && a[(y * 24 + x) * 4 + 3] > 0, edge = [];
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (!on(x, y)) for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (on(x + i, y + j)) { const k = ((y + j) * 24 + x + i) * 4; edge.push([x, y, mix(css([a[k], a[k + 1], a[k + 2]]), '#fff0d8', 0.66)]); break; }
    for (const [x, y, col] of edge) R(g, x, y, 1, 1, col);
    return c;
  }

  // ----------------------------------------------------------- the emotes
  // What one player waves at another: a bubble over the head, drawn dot for dot in
  // the world, so nothing in it is finer than a dot or two.
  const EMOTES = {
    wave: ['....k.k.k.....', '.b.kykykyk.k..', 'b..kykykykkyk.', '...kykykykkyk.', '.k.kyyyyyyyyk.', 'kykkyyyyyyyyk.', 'kyykyyyyyyyok.', '.kyyyyyyyyyok.', '..kyyyyyyyok..', '...kyyyyyok...', '....kkkkkk....'],
    bow: ['.kkkk.........', 'khhhhkkkkkk...', 'khyyykbbbbbk..', 'kyyyykbbbbbbk.', 'kyyyykbbbbbbk.', '.kkkkkbkkbbbk.', '.....kbk.kmmk.', '.....kyk.kmmk.', '......k..kmmk.', '.........kmmk.', '........kmmmk.', '........kkkkk.'],
    laugh: ['...kkkkkkk...', '..kyyyyyyyk..', '.kyykyyykyyk.', 'kyykykykykyyk', 'kyyyyyyyyyyyk', 'kykkkkkkkkkyk', 'bykwwwwwwwkyb', 'bbykrrrrrkybb', '.kyykkkkkyyk.', '..kyyyyyyok..', '...kkkkkkk...'],
    dance: ['.........bb...', '.........bbbb.', '...rr....bbbbb', '...rrrr..bb.bb', '...rrrrr.bb..b', '...rr.rr.bb...', '...rr.bbbbb...', '...rr.bbbbb...', '.rrrr.bbbb....', 'rrrrr..bb.....', 'rrrrr.........', '.rrr..........'],
    point: ['......k.....', '......kk....', '......krk...', 'kkkkkkkrrk..', 'krrrrrrrrrk.', 'krrrrrrrrrrk', 'krrrrrrrrrrk', 'krrrrrrrrrk.', 'kkkkkkkrrk..', '......krk...', '......kk....', '......k.....'],
    sweet: ['kk...kkkk...kk', 'kpk.krrwwk.kpk', 'kppkrrwwrrkppk', '.kpkrwwrrwkpk.', '.kpkwwrrwwkpk.', 'kppkwrrwwrkppk', 'kpk.krwwrk.kpk', 'kk...kkkk...kk'],
  };
  const EMOTE_INK = { k: '#3a2850', y: '#ffc83c', o: '#e09a2c', r: '#e8475c', p: '#ff8cc6', b: '#3f86dc', m: '#8a5ac8', h: '#8a4a34', w: '#ffffff' };
  const emotes = new Map();
  /**
   * A 20 by 20 speech bubble with a picture in it, its tail at the bottom middle: 'wave', 'bow', 'laugh', 'dance', 'sweet', and
   * 'point-0' to 'point-3', which way by the directions people face (down, right, left, up). null for anything else.
   */
  function emote(kind) {
    if (emotes.has(kind)) return emotes.get(kind);
    const way = /^point-[0-3]$/.test(kind) ? +kind.slice(6) : -1, own = kind !== 'point' && Object.prototype.hasOwnProperty.call(EMOTES, kind);
    if (way < 0 && !own) return null;
    const c = cvs(20, 20), g = c.getContext('2d'), rows = EMOTES[way < 0 ? kind : 'point'], w = rows[0].length, hh = rows.length, K = EMOTE_INK.k, W = '#fffdf4';
    R(g, 2, 0, 16, 16, K); R(g, 1, 1, 18, 14, K); R(g, 0, 2, 20, 12, K); R(g, 7, 16, 6, 1, K); R(g, 8, 17, 4, 1, K); R(g, 9, 18, 2, 1, K);
    R(g, 2, 1, 16, 14, W); R(g, 1, 2, 18, 12, W); R(g, 8, 15, 4, 1, W); R(g, 9, 16, 2, 1, W); R(g, 2, 14, 16, 1, '#ddd2e2');
    R(g, 8, 14, 4, 1, W);
    const X = (20 - w) >> 1, Y = 2 + ((12 - hh) >> 1);
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { const [i, j] = way === 0 ? [y, x] : way === 2 ? [w - 1 - x, y] : way === 3 ? [y, w - 1 - x] : [x, y]; R(g, X + i, Y + j, 1, 1, EMOTE_INK[ch]); } }));
    emotes.set(kind, c); return c;
  }

  /** Rain, snow or wind over a picture that is not a map. */
  function fall(ctx, T, wx, VW, VH, cx) { sky.kind = wx ? wx.kind : ''; sky.amount = wx ? wx.amount == null ? 0.6 : wx.amount : 0; if (sky.kind) falling(ctx, T, { cx, cy: 0, VW, VH }); }
  // The brushes, for landing.js, so that the hilltop is painted with the same hand.
  const kit = { settle, cvs, rgb, mix, tones, selout, foliage, glow, drift, lay, fall, lightAt, lampsAt, rnd2, PAL, SLATE, ASHLAR, BONE };

  return { turnip, art, buildArt, propAt, portrait, blitChar, lookFor, BODY, bodyFor, heroLook, drawGround, buildings, drawOver, vignette, darkness, drawFight, icon, die, emblem, emote, codexFace, R, blob, hash, rngFrom, kit };
})();
