/*
 * The landing screen: the whole city, from a hilltop a long way off to the
 * east, with the party looking out over it.
 *
 * The city is not made up here. It is the Cartographer's own sheet (atlas.js),
 * opened by chart.js and seen in perspective: every house stands on a cell that
 * has a house in it, the river runs where the river runs, and the railway comes
 * down from the Station to the Red Line Depot along the near side of town. The
 * middle is stretched a little so the College and the Castle do not stand in
 * front of each other, and the famous things are drawn larger than life.
 *
 * Looking west: the Red Line on the left, the scarp and the Falls right of the
 * Castle, the Station on the right, the mountains behind with the sun going
 * down on them, and the sea where they stop.
 *
 *   QT_LANDING.hour()   the hour on show, which runs on from the one it was given
 *   QT_LANDING.draw(ctx, t, { VW, VH, hour, weather, moon, bridged, still })
 *   QT_LANDING.clear(VW, VH)   the part kept free for the menu, { x, y, w, h }
 */
window.QT_LANDING = (() => {
  const A = window.QT_ART, CH = window.QT_CHART, { R, blob, hash, rngFrom } = A;
  const { settle, cvs, rgb, mix, tones, selout, foliage, fall, lampsAt, rnd2, PAL, SLATE, ASHLAR, BONE } = A.kit;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (v, n) => ((v % n) + n) % n, ease = (k) => k * k * (3 - 2 * k);
  const smooth = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));

  /** Where things go, for any shape of screen. */
  function layout(VW, VH) {
    const tall = VW < VH * 1.1;
    const hy = Math.round(tall ? clamp(VH * 0.235, 58, 150) : VH * 0.36);          // the horizon
    const feet = tall ? hy + Math.round(clamp(VH * 0.26, 88, 130)) : VH - 17;      // where the party stands
    return { tall, hy, feet, brow: feet - 27, city: Math.round(tall ? VW * 0.53 : VW * 0.68), party: Math.round(tall ? (VW - 195) / 2 + 10 : VW * 0.308), near: tall ? Math.min(1, VW / 195) : VW / 318 };
  }
  function clear(VW, VH) {
    const L = layout(VW, VH);
    if (L.tall) { const y = L.feet + 38; return { x: 6, y, w: VW - 12, h: VH - y - 6 }; } // on the grass, under everybody
    return { x: 6, y: 6, w: L.party - 2, h: L.feet - 52 }; // over the fields, above Alistrassa
  }

  // ============================================================== the sky
  const SKY = [
    [0, '#121a42', '#1f2a62', '#38488c'], [4.6, '#161f4c', '#2d3674', '#5c5a98'], [6, '#4a5aa8', '#b08ec0', '#ffc2ae'], [7.5, '#5a9edc', '#a8d2ee', '#ffe6cc'],
    [10, '#469fe0', '#86caf2', '#d8f0f6'], [15, '#4a9fde', '#90ccf0', '#e4f2ee'], [17, '#5a92d4', '#b4c4de', '#ffe2a4'], [18.4, '#5a68b8', '#d694ae', '#ffc067'],
    [19.4, '#43408e', '#b0609e', '#ff9560'], [20.3, '#272c6c', '#5c4a94', '#c87294'], [21.5, '#161f4c', '#2a3270', '#4c5294'], [24, '#121a42', '#1f2a62', '#38488c'],
  ];
  const between = (table, h) => { let i = 0; while (i < table.length - 2 && table[i + 1][0] <= h) i++; const a = table[i], b = table[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); return a.slice(1).map((c, j) => mix(c, b[j + 1], k)); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /** How wet and heavy the sky is, 0 to 1. */
  /** A canvas that will be read back. */
  const raw = (w, h) => { const c = cvs(w, h); c.getContext('2d', { willReadFrequently: true }); return c; };
  const heavy = (wx) => (!wx || wx.kind === 'wind' ? 0 : clamp((wx.amount == null ? 0.6 : wx.amount) * 1.25, 0, 1));
  function skyInks(hour, wx) {
    const day = clamp(Math.min((hour - 5) / 2, (20.6 - hour) / 2), 0, 1), k = heavy(wx) * 0.86;
    const lead = wx && wx.kind === 'storm' ? ['#4a5272', '#6a7490', '#8f98a8'] : wx && wx.kind === 'snow' ? ['#a3aecb', '#c0c9de', '#dfe4ee'] : ['#7886a6', '#98a5bc', '#bcc6cf'];
    return between(SKY, hour).map((c, i) => mix(c, mix(mix(['#1a2146', '#262f5a', '#3a4470'][i], c, 0.2), lead[i], day), k));
  }
  function paintSky(VW, hy, hour, wx) {
    const h = hy + 24, c = cvs(VW, h), g = c.getContext('2d'), ink = skyInks(hour, wx), N = 15, ramp = [];
    for (let i = 0; i <= N; i++) { const k = i / N; ramp.push(rgb(k < 0.55 ? mix(ink[0], ink[1], k / 0.55) : mix(ink[1], ink[2], (k - 0.55) / 0.45))); }
    const im = g.createImageData(VW, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < VW; x++) {
      const v = clamp((y / hy) ** 1.15, 0, 1) * N, i = Math.min(N, Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)] / 40 + 0.3)), o = (y * VW + x) * 4;
      im.data[o] = ramp[i][0]; im.data[o + 1] = ramp[i][1]; im.data[o + 2] = ramp[i][2]; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  const clouds = [];
  /** A heap of cloud, in three tones that are coloured later by the hour. */
  function cloud(n) {
    const r = rngFrom(hash('cloud' + n)), w = 46 + Math.floor(r() * 44), hh = 14 + Math.floor(r() * 9), c = raw(w, hh + 2), g = c.getContext('2d'), puffs = [];
    for (let i = 0; i < 7; i++) { const k = (i + 0.5) / 7, q = (0.35 + Math.sin(k * Math.PI) * 0.65) * hh * 0.52 * (0.75 + r() * 0.4); puffs.push([6 + k * (w - 12), hh - q * 0.8, q]); }
    const inside = (x, y) => y <= hh && puffs.some(([a, b, q]) => ((x - a) / (q * 1.35)) ** 2 + ((y - b) / q) ** 2 < 1);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (inside(x, y)) R(g, x, y, 1, 1, !inside(x - 1, y - 2) ? '#ffffff' : !inside(x + 1, y + 3) || y > hh - 3 ? '#808080' : '#c8c8c8');
    return c;
  }
  function dye(c, light, mid, dark) { // three greys into three inks
    const o = cvs(c.width, c.height), g = o.getContext('2d'), im = c.getContext('2d').getImageData(0, 0, c.width, c.height), L = rgb(light), M = rgb(mid), D = rgb(dark);
    for (let i = 0; i < im.data.length; i += 4) if (im.data[i + 3]) { const v = im.data[i] > 230 ? L : im.data[i] > 160 ? M : D; im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; }
    g.putImageData(im, 0, 0);
    return o;
  }

  // ==================================================== mountains and coast
  const FARH = 46; // the horizon is row 40
  function paintFar(FARW, snow) {
    const c = cvs(FARW, FARH), g = c.getContext('2d'), base = 40, mid = FARW / 2;
    const sea = mid + 74; // where the range runs out
    for (let y = base - 3; y < FARH; y++) R(g, sea - 26, y, FARW - sea + 26, 1, y < base - 1 ? '#7fb4d4' : '#5b98c4');
    for (let i = 0; i < 46; i++) R(g, sea - 10 + Math.floor(rnd2(i, 3) * (FARW / 2 - 70)), base - 2 + Math.floor(rnd2(i, 4) * 4), 3 + (i % 4), 1, '#b4d8e6');
    const r = rngFrom(hash('range'));
    const peak = (x, h, w, tone) => {
      const K = ['#6c6f9e', '#8388b2', '#a2a7ca', '#c3c8de'].map((k) => mix(k, '#b9cde4', tone)), W = ['#c9d6ee', '#ffffff'].map((k) => mix(k, '#c4d6ea', tone * 0.7)), lean = (r() - 0.5) * 5, sd = Math.floor(r() * 999);
      for (let j = 0; j < h; j++) {
        const k = j / h, half = (w / 2) * k * (0.8 + 0.2 * k), jag = (rnd2(j >> 1, sd) - 0.5) * 3 * k, ridge = x + lean * (1 - k) + Math.sin(j * 0.7 + sd) * 1.5 * k, y = base - h + j;
        for (let i = Math.round(x + lean * (1 - k) - half + jag); i <= x + lean * (1 - k) + half - jag * 0.5; i++) {
          const lit = i < ridge, cap = j < h * (snow ? 0.85 : 0.42) + (rnd2(i, sd) - 0.5) * 5 && h > 14;
          R(g, i, y, 1, 1, cap ? W[lit ? 1 : 0] : K[lit ? (rnd2(i + sd, j) > 0.72 ? 3 : 2) : rnd2(i, j + sd) > 0.8 ? 0 : 1]);
        }
      }
    };
    for (let i = 0; i < 16; i++) { const k = i / 15; peak(mid - 66 + k * 128 + r() * 8, 12 + r() * 9 + Math.sin(k * Math.PI) * 5, 26 + r() * 12, 0.5); }
    for (let i = 0; i < 12; i++) { const k = i / 11; peak(mid - 48 + k * 108 + r() * 9, 15 + r() * 13 * Math.sin(k * Math.PI * 0.94 + 0.2), 28 + r() * 14, 0.15); }
    // the woods along the south, and the downs in front of everything
    for (let x = 0; x < FARW; x++) {
      const a = Math.round(5 + 2.4 * Math.sin(x / 31) + 1.8 * Math.sin(x / 13 + 1) + (x < mid - 60 ? 3 : 0)), y = base - a;
      if (x < sea - 10) { R(g, x, y, 1, a + 6, snow ? '#c6d3e6' : '#7ba6ac'); if (rnd2(x >> 1, 8) > 0.45) R(g, x, y - 1, 1, 2, snow ? '#a9b9d0' : '#64939e'); }
      const b = Math.round((2 + 1.6 * Math.sin(x / 43 + 2) + 1.2 * Math.sin(x / 17)) * clamp((sea + 14 - x) / 40, 0, 1)) - (x > sea + 4 ? 2 : 0); R(g, x, base - b, 1, b + 6, x > sea ? (snow ? '#e6edf6' : '#a5c79c') : snow ? '#dbe5f1' : '#a8ccb4');
    }
    return c;
  }

  // =============================================================== the city
  // Metres, as the Cartographer has them: x is east, y is south.
  const TURN = (17 * Math.PI) / 180, FAR = 4300, EYE = [FAR * Math.cos(TURN), -FAR * Math.sin(TURN)], F = [-Math.cos(TURN), Math.sin(TURN)], SIDE = [-F[1], F[0]];
  const DROP = 150000;                          // how steeply the ground falls away from the horizon
  const SPREAD = [[-1.6, -420], [-0.62, -124], [-0.3, -66], [-0.04, -40], [0.066, -26], [0.108, 33], [0.15, 49], [0.3, 76], [0.42, 100], [0.7, 150], [1.6, 420]]; // angle to pixels, with the middle opened out
  const bend = (v, a, b) => { let i = 0; while (i < SPREAD.length - 2 && SPREAD[i + 1][a] <= v) i++; const p = SPREAD[i], q = SPREAD[i + 1]; return p[b] + ((v - p[a]) / (q[a] - p[a])) * (q[b] - p[b]); };
  const SCARP = [[-1320, -690], [-960, -735], [-640, -700], [-320, -590], [-60, -545], [150, -528], [335, -480], [560, -455], [800, -400], [960, -330]];
  const scarpAt = (x) => { if (x <= SCARP[0][0]) return SCARP[0][1]; for (let i = 1; i < SCARP.length; i++) if (x <= SCARP[i][0]) { const [a, b] = SCARP[i - 1], [c, d] = SCARP[i]; return b + ((x - a) / (c - a)) * (d - b); } return -330; };
  /** How high the ground stands, in pixels at the Castle's distance. */
  function height(x, y) {
    const over = y - scarpAt(x), up = smooth(-26, 6, over); // above the scarp, or below it
    const ledge = 13 * smooth(-2300, -1100, x) * (1 - smooth(560, 1250, x)) * (1 - 0.8 * smooth(250, 1150, over));
    const hill = 10 * Math.exp(-((x + 60) ** 2 + (y + 300) ** 2) / 460 ** 2) + 4 * Math.exp(-((x + 700) ** 2 + (y + 330) ** 2) / 500 ** 2);
    return up * (ledge + hill);
  }
  const HOR = 26; // the row of the picture the horizon is on
  const sheet = {};
  const cellOf = (id, x, y) => { const s = sheet[id] || (sheet[id] = CH.open(id)), i = Math.floor((x - s.x) / s.m), j = Math.floor((y - s.y) / s.m); return i < 0 || j < 0 || i >= s.w || j >= s.h ? '' : s.text[j * s.w + i]; };
  const nearTo = (x, y, ch, q) => cellOf('city', x + q, y) === ch || cellOf('city', x - q, y) === ch || cellOf('city', x, y + q) === ch || cellOf('city', x, y - q) === ch;
  /** Is there something in the next stretch behind this spot that a house here would hide? */
  const hides = (x, y, ch, far) => { for (let q = 0; q <= far; q += 20) if (cellOf('city', x + F[0] * q, y + F[1] * q) === ch) return true; return false; };
  const rowOf = (d, hh) => HOR + DROP / d - (hh * 3700) / d;
  /** Where a place on the map comes out in the picture: [x from the middle, row, distance]. */
  function spot(x, y) {
    const rx = x - EYE[0], ry = y - EYE[1], d = rx * F[0] + ry * F[1];
    return [bend((rx * SIDE[0] + ry * SIDE[1]) / d, 0, 1), rowOf(d, height(x, y)), d];
  }
  const at = (name) => CH.where({ at: name });

  const FIELD = ['#9ccb62', '#b6d66c', '#e8cf74', '#8abf5c', '#d9c06a', '#a8d070', '#c5dc80'], ROOFS = {
    town: ['#c8745a', '#b8655a', '#d08a62', '#a86a6c', '#c99a6c'], rich: ['#7d86b8', '#8f7fb4', '#6f94b4', '#a58fb8'], red: ['#b4484e', '#c2584a', '#9c4258', '#cf6e58', '#a85a78'], works: ['#8d8b9c', '#7f8ea4', '#a08a86'],
  };
  /** The city by day, with what will be lit after dark. */
  function paintCity(W, CITYH, bridged, snow) {
    const c = cvs(W, CITYH), g = c.getContext('2d'), mid = W / 2, own = new Int32Array(W * CITYH), lit = [], live = { smoke: [], rail: [], wet: [], falls: null };
    const WATER = -1; let me = 0; // whoever painted a pixel last owns it, so a window behind a wall does not shine through
    const P = (x, y, w, h, col) => { R(g, x, y, w, h, col); for (let j = Math.max(0, y); j < Math.min(CITYH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) own[j * W + i] = me; };
    const light = (x, y, w, h, col, when, kind) => { P(x, y, w, h, kind === 'lamp' ? '#f4e2b0' : '#5a5a86'); lit.push({ x, y, w, h, col, when, me, kind }); };
    const haze = (col, d) => mix(col, snow ? '#dbe4f0' : '#b4d2dc', clamp((d - 3000) / 9000, 0, 0.72));

    // The ground, a column at a time from the back, each step filled down to the next.
    const rows = []; for (let d = 60000; d > (DROP / (CITYH - HOR)) * 0.9; d *= d > 9000 ? 0.93 : 0.9935) rows.push(d);
    for (let px = 0; px < W; px++) {
      const s = bend(px - mid, 1, 0);
      let last = null;
      for (const d of rows) {
        const x = EYE[0] + F[0] * d + SIDE[0] * s * d, y = EYE[1] + F[1] * d + SIDE[1] * s * d, hh = height(x, y), Y = Math.round(rowOf(d, hh));
        if (Y >= CITYH) break;
        let k = cellOf('city', x, y), col;
        const out = !k; if (out) k = cellOf('shire', x, y) || 'p';
        if (!out && k !== 'r' && nearTo(x, y, 'r', 46)) k = 'r'; else if (!out && k !== 'e' && nearTo(x, y, 'e', 22)) k = 'e';
        const v = rnd2(Math.floor(x / 30), Math.floor(y / 30));
        if (k === 'r') { col = v > 0.7 ? '#8fd4ee' : '#58b0dc'; }
        else if (out && k === 'w') col = v > 0.5 ? '#4f9356' : '#3f7f54';
        else if (out && k === 'c') col = v > 0.5 ? '#f0a4c8' : '#dc86b4';
        else if (k === 'e') col = '#cc4a3a';
        else if (k === 'q' || k === 'j') col = v > 0.6 ? '#ecd6a8' : '#dfc596';
        else if (k === 'i' || k === 'z') col = v > 0.5 ? '#c98a78' : '#b87a74';
        else if (k === 'g') col = v > 0.5 ? '#86c95a' : '#74b852';
        else if (k === 'b' || k === 'x') col = v > 0.5 ? '#a8c878' : '#98b870';
        else { const a = Math.floor((x + 0.3 * y) / 420), b = Math.floor((y - 0.24 * x) / 330), f = FIELD[Math.floor(rnd2(a, b) * 6.99)]; col = Math.floor(y / 26) & 1 ? f : mix(f, '#7fae5a', 0.16); if (wrap(x + 0.3 * y, 420) < 26 || wrap(y - 0.24 * x, 330) < 20) col = '#6ba555'; }
        if (snow && k !== 'r') col = mix(col, '#f2f6fc', k === 'q' || k === 'e' || k === 'i' ? 0.55 : k === 'w' ? 0.6 : 0.86);
        col = haze(col, d);
        if (last == null) last = Y;
        const cliff = hh - height(x + 26, y - 40) > 5 && Math.abs(y - scarpAt(x)) < 90;
        if (Y >= last) { const n = Math.max(1, Y - last); R(g, px, Y - n + 1, 1, n, cliff ? mix('#8d7f9c', '#b8a8b4', rnd2(px, Y)) : col); for (let j = Math.max(0, Y - n + 1); j <= Y; j++) own[j * W + px] = k === 'r' && !cliff ? WATER : 0; }
        last = Y;
      }
    }
    // the face of the scarp, on the side we can see
    for (let i = 0; i < 700; i++) {
      const x = -1320 + (i / 699) * 2280, y = scarpAt(x), [px, top, d] = spot(x, y + 8), foot = rowOf(d, 0), X = Math.round(mid + px);
      for (let Y = Math.round(top); Y <= Math.round(foot); Y++) { const v = rnd2(X >> 1, Y), band = (Y - top) / (foot - top + 0.01); R(g, X, Y, 1, 1, haze(band < 0.12 ? (snow ? '#ffffff' : '#9fd06a') : v > 0.72 ? '#cbbcc2' : v > 0.3 ? '#a596aa' : '#83769a', d)); if (X >= 0 && X < W) own[Y * W + X] = 0; }
    }

    // Everything that stands up, from the back to the front.
    const things = [], r = rngFrom(hash('houses'));
    for (let d = 6200; d > 1900; d -= d * d * (2.1 / DROP)) for (let px = -mid; px < mid; px += clamp(12500 / d, 2.6, 5.4)) {
      const X = px + (r() - 0.5) * 2, s = bend(X, 1, 0), dd = d * (1 + (r() - 0.5) * 0.02), x = EYE[0] + F[0] * dd + SIDE[0] * s * dd, y = EYE[1] + F[1] * dd + SIDE[1] * s * dd, k = cellOf('city', x, y);
      if (Math.hypot(x + 200, y + 190) < 190 || Math.hypot(x - 120, y + 400) < 170 || Math.hypot(x - 930, y + 1300) < 110 || Math.hypot((x - 440) / 1.7, y - 10) < 120 || Math.hypot(x - 640, y - 350) < 110) continue;
      if (k !== 'b' && k !== 'x') { if ((!k || k === 'p' || k === 'g') && r() < (k === 'g' ? 0.3 : 0.05)) things.push({ d: dd, kind: 'tree', x: X, y: rowOf(dd, height(x, y)) }); continue; }
      if (hides(x, y, 'r', y > -480 ? 330 : 200) || hides(x, y, 'e', 190) || nearTo(x, y, 'r', 40)) { if (r() < 0.1) things.push({ d: dd, kind: 'tree', x: X, y: rowOf(dd, height(x, y)) }); continue; }
      const edge = Math.hypot(x, y) / 2100, thin = x > 1100 && y < 0 ? 0.35 : x < -900 || y > 900 && x < 300 ? 0.55 : k === 'x' ? 0 : 0.12;
      if (r() < thin * edge * 1.5) { if (r() < 0.6) things.push({ d: dd, kind: 'tree', x: X, y: rowOf(dd, height(x, y)) }); continue; }
      const hood = k === 'x' ? 'red' : x < -430 && y > -560 ? 'rich' : Math.hypot(x - 1560, y + 470) < 480 || Math.hypot(x - 900, y + 1270) < 330 ? 'works' : 'town';
      things.push({ d: dd, kind: 'house', hood, x: X, y: rowOf(dd, height(x, y)), n: r(), m: r(), q: r() });
    }
    const put = (name, kind, dx = 0, dy = 0) => { const [a, b] = Array.isArray(name) ? name : at(name), [x, y, d] = spot(a, b); things.push({ d: d - 60, kind, x: x + dx, y: y + dy }); };
    put('College of Mages', 'college'); put('Castle', 'castle'); put('Train Station', 'station'); put('Broken Bridge', 'bridge'); put('Red Line Depot', 'depot'); put('Schoolhouse Library', 'school');
    put('General Market', 'market', -9, 9); put('The Battered Drum', 'tavern', -12, 5); put('Western Garrison', 'fort'); put('Millbank Manor', 'manor'); put('Falls', 'falls');

    const SN = '#f4f8fd', roofed = (x, y, w, n, col) => { P(x, y, w, n, snow ? mix(col, SN, 0.82) : col); P(x, y, w, 1, snow ? '#ffffff' : mix(col, '#fff0c0', 0.3)); if (n > 1) P(x + w - 1, y + 1, 1, n - 1, mix(snow ? '#b9c6de' : col, '#4a3070', 0.25)); };
    const cone = (x, y, q, n, cap, h) => { for (let j = 0; j < n; j++) { const w = Math.max(0, Math.round((j / n) ** 1.15 * q)); P(x - w, y - n + j, w * 2 + 1, 1, h(cap[2])); P(x - w, y - n + j, Math.max(1, w), 1, h(snow && j < n * 0.7 ? '#eef3fb' : cap[3])); if (w) P(x + w, y - n + j, 1, 1, h(cap[1])); } P(x - q, y, q * 2 + 1, 1, h(cap[0])); };
    const wallOf = (x, y, w, n, S, h) => { P(x, y, w, n, h(S[2])); P(x, y, 1, n, h(S[3])); if (w > 3) P(x + w - 2, y, 2, n, h(S[1])); else P(x + w - 1, y, 1, n, h(S[1])); };
    const GILT = '#f0c050', CREAM = ['#a78aa0', '#cfb0b4', '#f0dcd0', '#fff4e6'], ROSE = ['#7c3a68', '#b04c80', '#d9709a', '#f4a0bc'];
    const STAND = {
      tree(o, x, y, z, h) { const q = z > 1.2 ? 3 : 2, c = snow ? ['#8fa3bd', '#eaf1f9'] : ['#3f8450', '#6cb052']; P(x - 1, y - q, q + 1, q, h(c[0])); P(x - 1, y - q - 1, q, 2, h(c[1])); },
      house(o, x, y, z, h) {
        const red = o.hood === 'red', w = Math.max(2, Math.round((red ? 2.4 + o.n * 1.6 : o.hood === 'works' ? 4.4 + o.n * 2 : 2.8 + o.n * 2.2) * z)), n = Math.max(1, Math.round((red ? 2 + o.m * 1.9 : 1.5 + o.m * 1.1) * z)), rh = Math.max(1, Math.round((red ? 1.4 : 1.6) * z));
        const roof = ROOFS[o.hood], col = h(roof[Math.floor(o.q * roof.length)]), wall = h(red ? ['#e2b49c', '#d49a8c', '#ecc6a4'][Math.floor(o.m * 3)] : o.hood === 'works' ? '#d0c4c4' : ['#f2e2c2', '#ead2b4', '#f6ead4'][Math.floor(o.m * 3)]), x0 = x - (w >> 1);
        P(x0, y - n, w, n + 1, wall); P(x0 + w - 1, y - n, 1, n + 1, mix(wall, '#5a3a78', 0.3)); roofed(x0, y - n - rh, w, rh, col); if (!snow) P(x0, y - n, w, 1, mix(wall, '#4a3070', 0.28));
        const candy = ['#ff9ad0', '#9dffd8', '#ffd27a', '#ff7f9a'];
        for (let i = x0 + (w > 3 ? 1 : 0); i < x0 + w - 1; i += 2) if (n > 1 && rnd2(i + me, y) < (red ? 0.62 : 0.5)) light(i, y - n + 1 + (n > 3 && rnd2(i, me) > 0.5 ? 1 : 0), 1, 1, red && rnd2(me, i) < 0.5 ? candy[Math.floor(rnd2(i, me + 5) * 4)] : rnd2(me, i) > 0.8 ? '#fff0b8' : '#ffc860', rnd2(me, 11), 'pane');
        if (o.q * 97 % 1 < (red ? 0.05 : 0.085) && z > 0.8) { P(x0 + 1, y - n - rh - 1, 1, 2, h('#9a7078')); live.smoke.push({ me, x: x0 + 1, y: y - n - rh - 2, seed: o.n }); }
      },
      college(o, x, y, z, h) { // six spires round one quad, Evocation on the Castle side
        const S = ASHLAR.slice(1), C = SLATE, ring = [[-9, -5, 15, 9], [9, -5, 17, 10], [-20, 0, 17, 10], [20, 0, 18, 11], [-10, 4, 20, 12], [10, 4, 17, 11]];
        P(x - 24, y - 5, 49, 9, h(snow ? SN : '#a7d06a')); P(x - 13, y - 2, 27, 3, h('#ead7b0'));
        wallOf(x - 8, y - 9, 17, 5, S, h); for (const [a, b] of [[-20, -8], [9, 20]]) for (let i = a; i <= b; i++) { const k = Math.abs(i) / 20; P(x + i, y - 8 + Math.round(k * 4), 1, 5, h(S[a < 0 ? 2 : 1])); }
        for (const [i, [a, b, t, n]] of ring.entries()) {
          if (i === 4) { for (let j = -20; j <= 20; j++) { const k = Math.max(0, (Math.abs(j) - 10) / 10), yy = y - 1 + Math.round((1 - k) * 4); P(x + j, yy - 5, 1, 5, h(S[j < 4 ? 2 : 1])); P(x + j, yy - 6, 1, 1, snow ? '#ffffff' : h(C[3])); } P(x - 2, y - 3, 5, 6, h(S[3])); P(x - 1, y - 1, 3, 4, h('#4c4470')); for (let j = -17; j < 18; j += 3) if (Math.abs(j) > 3) light(x + j, y - 1 + Math.round((1 - Math.max(0, (Math.abs(j) - 10) / 10)) * 4) - 3, 1, 2, '#ffd884', rnd2(j, 5) * 0.8, 'pane'); }
          const X = x + a, Y = y + b, w = i > 1 ? 5 : 3; wallOf(X - (w >> 1), Y - t, w, t, S, h); P(X - (w >> 1), Y - t, w, 1, h(S[3]));
          for (let j = 3; j < t - 3; j += 4) light(X - (i > 1 && j % 8 === 3 ? 1 : 0), Y - t + j, 1, 2, i === 3 ? '#ffa050' : ['#ffe08a', '#bfe0ff', '#ffd070'][(i + j) % 3], rnd2(i * 7, j) * 0.9, 'pane');
          cone(X, Y - t, i > 1 ? 4 : 3, n, C, h); P(X, Y - t - n - 2, 1, 2, GILT);
          if (i === 3) live.fire = [X, Y - t - n - 3]; if (i === 4) live.books = [x, Y - t - 4];
        }
      },
      castle(o, x, y, z, h) { // gaudy, and it knows it
        const tower = (a, b, w, t, n, cap = ROSE) => { wallOf(x + a - (w >> 1), y + b - t, w, t, CREAM, h); P(x + a - (w >> 1) - 1, y + b - t, w + 2, 1, h(GILT)); cone(x + a, y + b - t - 1, (w >> 1) + 1, n, cap, h); P(x + a, y + b - t - n - 3, 1, 3, h('#7a5a78')); P(x + a + 1, y + b - t - n - 3, 3, 2, h(cap === ROSE ? GILT : ROSE[2])); for (let j = 3; j < t - 2; j += 4) light(x + a, y + b - t + j, 1, 2, '#ffd070', rnd2(a + 40, j) * 0.7, 'pane'); };
        const BLUE = ['#33508c', '#4c78b8', '#74a4dc', '#a8ccf2'];
        tower(-8, -3, 3, 20, 8, BLUE); tower(9, -3, 3, 18, 8, BLUE); wallOf(x - 8, y - 17, 17, 16, CREAM, h); P(x - 9, y - 18, 19, 1, h(GILT)); for (let i = -8; i < 9; i += 2) P(x + i, y - 19, 1, 1, h(CREAM[3]));
        tower(0, -12, 7, 12, 13); for (let i = -6; i < 7; i += 3) if (i) light(x + i, y - 13, 1, 3, '#ffe09a', rnd2(i + 9, 3) * 0.6, 'pane'); for (let i = -6; i < 7; i += 4) P(x + i, y - 9, 2, 5, h(ROSE[2]));
        wallOf(x - 15, y - 6, 31, 7, CREAM, h); for (let i = -15; i < 16; i += 2) P(x + i, y - 7, 1, 1, h(CREAM[3])); tower(-15, 1, 5, 12, 8); tower(15, 1, 5, 13, 8); P(x - 2, y - 5, 5, 6, h(GILT)); P(x - 1, y - 4, 3, 5, h('#5a3a5c')); for (const i of [-10, -6, 6, 10]) light(x + i, y - 4, 1, 1, '#ffc860', 0.2 + rnd2(i + 20, 1) * 0.4, 'pane');
      },
      falls(o, x, y, z, h) { const foot = Math.round(rowOf(o.d + 60, 0)) + 2, top = y - 1; P(x - 4, top, 9, foot - top + 1, h('#85789c')); P(x - 3, top, 7, 1, h('#58b0dc')); P(x - 2, top + 1, 5, foot - top, h('#dff4fc')); live.falls = [x - 2, top + 1, 5, foot, me]; },
      station(o, x, y, z, h) { P(x - 13, y - 6, 27, 8, h('#c9b8a8')); P(x - 13, y - 6, 1, 8, h('#e6d8c4')); for (let j = 0; j < 7; j++) { const w = Math.round(12 * Math.sqrt(1 - ((6 - j) / 7) ** 2)); P(x - w, y - 12 + j, w * 2 + 1, 1, h(snow && j < 4 ? '#f2f6fc' : j % 2 ? '#8fb8cc' : '#b4d6e2')); } for (let i = -9; i <= 9; i += 6) { P(x + i, y - 10, 1, 5, h('#5f6a86')); light(x + i + 2, y - 3, 2, 3, '#ffd884', 0.15, 'pane'); } P(x - 1, y - 15, 3, 4, h('#e6d8c4')); light(x, y - 14, 1, 1, '#fff4c8', 0.05, 'pane'); P(x - 14, y + 1, 29, 1, h('#8b7a80')); },
      depot(o, x, y, z, h) { P(x - 14, y - 6, 28, 8, h('#a8705c')); for (let i = -14; i < 14; i += 3) P(x + i, y - 6, 1, 8, h('#8c5650')); roofed(x - 15, y - 10, 30, 4, h('#96604f')); P(x - 6, y - 10, 4, 3, h('#c58a5c')); P(x + 2, y - 3, 5, 5, h('#4c3a50')); light(x + 3, y - 2, 3, 4, '#ff9f50', 0.4, 'pane'); light(x - 9, y - 3, 2, 1, '#ffc860', 0.5, 'pane'); P(x + 10, y - 16, 2, 7, h('#7a5058')); live.smoke.push({ me, x: x + 10, y: y - 17, seed: 0.4 }); },
      school(o, x, y, z, h) { P(x - 4, y - 3, 8, 4, h('#f4e6cc')); roofed(x - 5, y - 6, 10, 3, h('#d8402f')); P(x - 1, y - 9, 2, 3, h('#f4e6cc')); light(x - 3, y - 2, 1, 2, '#ffd070', 0.3, 'pane'); light(x + 1, y - 2, 1, 2, '#ffd070', 0.5, 'pane'); },
      market(o, x, y, z, h) { P(x - 10, y - 1, 21, 4, h('#ecd6a8')); [['#e2574c', -10], ['#4f9fd0', -4], ['#f0b840', 3], ['#5fb46a', 8]].forEach(([c, i], n) => { const Y = y + (n & 1) * 2; P(x + i, Y - 2, 5, 3, h('#a87850')); for (let k = 0; k < 5; k++) P(x + i + k, Y - 4, 1, 2, h(k & 1 ? '#fff6e4' : c)); light(x + i + 2, Y - 2, 1, 1, '#ffc060', 0.1 + n * 0.1, 'lamp'); }); },
      tavern(o, x, y, z, h) { P(x - 5, y - 6, 11, 7, h('#f0d8ac')); P(x - 5, y - 3, 11, 1, h('#8a5a48')); roofed(x - 6, y - 10, 13, 4, h('#b86a44')); for (const i of [-3, 0, 3]) light(x + i, y - 5, 2, 2, '#ffb84c', 0.02, 'pane'); light(x - 2, y - 2, 2, 2, '#ffb84c', 0.02, 'pane'); P(x + 3, y - 13, 2, 4, h('#9a7078')); live.smoke.push({ me, x: x + 3, y: y - 14, seed: 0.8 }); },
      fort(o, x, y, z, h) { P(x - 5, y - 4, 10, 4, h('#a7a3b6')); for (const i of [-6, 4]) P(x + i, y - 6, 3, 6, h('#bdb9c8')); P(x, y - 8, 1, 4, h('#6a6480')); P(x + 1, y - 8, 2, 2, h('#4c78b8')); },
      manor(o, x, y, z, h) { P(x - 6, y - 6, 12, 7, h('#d9c3c0')); roofed(x - 7, y - 10, 14, 4, h('#5f5488')); for (let i = -4; i < 5; i += 3) light(x + i, y - 4, 1, 2, '#e8ffd0', 0.6 + rnd2(i + 9, 2) * 0.3, 'pane'); },
      bridge(o, x, y, z, h) { // three arches; the middle one went in the river in Session Six
        const D = snow ? '#ffffff' : '#efe6e2', deck = (a, b, c) => { P(x + a, y - 4, b - a, 1, D); P(x + a, y - 3, b - a, 3, '#a898b4'); P(x + a, y - 3, b - a, 1, '#c4b6c8'); for (const i of c) { P(x + i, y, 2, 4, '#8a7c9e'); P(x + i, y, 1, 4, '#b4a6c0'); } };
        P(x - 14, y - 1, 30, 6, '#4fa8d8'); for (const [i, k, w] of [[-10, 3, 5], [5, 2, 6], [-2, 4, 4], [10, 4, 3]]) P(x + i, y + k, w, 1, '#a8e0f4');
        deck(-15, -4, [-14, -8, -5]); deck(4, 16, [4, 9, 14]);
        if (bridged) { P(x - 5, y - 5, 10, 4, '#5f6684'); P(x - 5, y - 5, 10, 1, '#c4cadc'); P(x - 3, y - 1, 7, 1, '#6fb4ff'); live.lit2 = [x - 3, y - 1, 7, 1]; } else { P(x - 4, y - 3, 1, 2, '#a898b4'); P(x + 3, y - 2, 1, 2, '#a898b4'); P(x - 2, y + 2, 2, 2, '#8a7c9e'); P(x + 1, y + 3, 2, 1, '#a898b4'); }
      },
    };
    things.sort((a, b) => b.d - a.d);
    for (const o of things) { me++; const x = Math.round(mid + o.x), y = Math.round(o.y), z = clamp(3700 / o.d, 0.6, 1.8), h = (col) => haze(col, o.d); STAND[o.kind](o, x, y, z, h); }

    // the line from the Station to the Depot, and on out of town; the cars run on it
    const LINE = [[2400, -1170], [930, -1300]], NEAR = [[930, -1300], [1240, -870], [1560, -430], [1700, 100], [1835, 630], [1660, 1100], [1500, 1545], [1490, 2300], [1480, 4200]];
    const lay = (pts) => { const o = []; for (let i = 1; i < pts.length; i++) for (let k = 0; k < 1; k += 0.004) o.push(spot(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k)); return o; };
    me++; for (const pts of [LINE, NEAR]) { let was = null; for (const [x, y] of lay(pts)) { const X = Math.round(mid + x), Y = Math.round(y); if (X === was) continue; was = X; P(X, Y, 1, 1, '#5b4a66'); P(X, Y + 1, 1, 1, X % 3 ? '#8b7a80' : '#6b5a6c'); if (X % 13 === 0) P(X, Y + 2, 1, 2, '#6f6076'); } }
    live.rail = NEAR.length ? (() => { const seen = {}, o = []; for (const [x, y, d] of lay(NEAR)) { const X = Math.round(x); if (seen[X] == null) { seen[X] = 1; o.push([X, Math.round(y), d]); } } return o; })() : [];

    // Only water that nothing stands in front of may glint, and only the part of the Falls that shows may run.
    for (let y = 0; y < CITYH; y++) for (let x = 0; x < W - 1; x++) if (own[y * W + x] === WATER && own[y * W + x + 1] === WATER) live.wet.push(x, y);
    if (live.falls) { const [x, y, w, foot, who] = live.falls; live.fall = []; for (let j = y; j <= foot; j++) for (let i = 0; i < w; i++) if (own[j * W + x + i] === who) live.fall.push(i, j); }
    live.lit = lit.filter((l) => own[l.y * W + l.x] === l.me);
    live.smoke = live.smoke.filter((l) => own[(l.y + 1) * W + l.x] === l.me).sort((a, b) => a.x - b.x).filter((_, i) => i % 2 === 0); // every other one is lit, all along the city
    return { c, live, mid };
  }

  // ================================================================ light
  /** Light hanging over a district: fades to nothing, dithered so there are no rings in it. */
  function bloom(q, col, a) {
    const c = cvs(q * 2, q * 2), g = c.getContext('2d'), im = g.createImageData(q * 2, q * 2), k = rgb(col);
    for (let y = 0; y < q * 2; y++) for (let x = 0; x < q * 2; x++) { const d = Math.hypot(x - q, (y - q) * 1.5) / q; if (d < 1) { const v = (1 - d) ** 1.7 * a * 24, n = Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)] / 16); im.data.set([k[0], k[1], k[2], (n / 24) * 255], (y * q * 2 + x) * 4); } }
    g.putImageData(im, 0, 0);
    return c;
  }
  const LIT = [[0, '#525db0'], [4.6, '#5a66b4'], [6, '#c8a0c4'], [7.5, '#ffe4cf'], [10, '#ffffff'], [15.5, '#ffffff'], [17.3, '#ffe9c4'], [18.4, '#f6b8a0'], [19.4, '#a97fb8'], [20.3, '#6e6cba'], [21.5, '#525db0'], [24, '#525db0']];
  /** The colour of the light, by the hour and the weather. */
  const lit = (h, wx) => mix(between(LIT, h)[0], h > 6 && h < 19.5 ? '#a4aec8' : '#454c8c', heavy(wx) * (wx && wx.kind === 'storm' ? 0.85 : 0.62));
  /** The six clouds, in the colours of the hour. */
  const dyed = (h, ink, low, hv) => { const dim = 1 - clamp(Math.min(h - 5, 20.5 - h), 0, 1); return Array.from({ length: 6 }, (_, i) => dye(clouds[i] || (clouds[i] = cloud(i)), mix(mix('#ffffff', ink[2], 0.25 + low * 0.45 + dim * 0.5), ink[1], hv * 0.55), mix(mix('#e4eaf6', ink[1], 0.35 + dim * 0.45), ink[0], hv * 0.4), mix(mix('#b8c6e4', ink[1], 0.6), ink[0], 0.25 + hv * 0.3))); };
  /** A layer in the light of the hour: multiplied, then misted over with the colour of the sky behind it. */
  function bathe(c, mul, mist, k, rim, top) {
    const o = cvs(c.width, c.height), g = o.getContext('2d');
    g.drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; R(g, 0, 0, o.width, o.height, mul);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0);
    if (k) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; R(g, 0, 0, o.width, o.height, mist); g.globalAlpha = 1; }
    if (top) { g.globalCompositeOperation = 'source-atop'; for (let y = 0; y < top[1]; y++) { g.globalAlpha = top[2] * (1 - y / top[1]) ** 1.5; R(g, 0, top[0] + y, o.width, 1, mist); } g.globalAlpha = 1; }
    if (rim && rim.k > 0.03) { // the low sun is behind them, so it catches their edges
      const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w = c.width, on = (x, y) => x >= 0 && y >= 0 && x < w && y < c.height && a[(y * w + x) * 4 + 3] > 200;
      g.globalCompositeOperation = 'source-atop';
      for (let y = 0; y < c.height; y++) for (let x = 0; x < w; x++) if (on(x, y)) { const t = !on(x, y - 1) || !on(x, y - 2) ? 1 : !on(x - 1, y) || !on(x + 1, y) ? 0.6 : 0; if (t) { g.globalAlpha = rim.k * t; R(g, x, y, 1, 1, rim.col); } }
      g.globalAlpha = 1;
    }
    return o;
  }

  // ============================================================ the hilltop
  const TURF = PAL.grass, crest = (x) => 26 + Math.round(3.2 * Math.sin(x / 47 + 0.6) + 1.4 * Math.sin(x / 19));
  const treeAt = (L) => L.party + Math.round(L.tall ? -4 : -19 * L.near); // where the trunk stands. Upright, there is no more room to its left
  function paintHill(VW, VH, L, snow) {
    const w = VW + 40, c = raw(w, VH - L.brow + 26), g = c.getContext('2d'), hh = c.height, r = rngFrom(hash('hill')), feet = L.feet - L.brow + 26;
    const ink = snow ? ['#a9bcd8', '#c6d3e8', '#dce6f3', '#eef3fb', '#ffffff'] : ['#3f8450', ...TURF.slice(1)];
    for (let x = 0; x < w; x++) for (let y = crest(x); y < hh; y++) {
      const deep = clamp((y - feet) / 60, 0, 1), n = 0.5 + 0.2 * Math.sin(x / 9 + Math.sin(y / 5) * 1.6) + 0.18 * Math.sin(y / 3.6 + x / 23) + (rnd2(x, y) - 0.5) * 0.3, near = y - crest(x);
      R(g, x, y, 1, 1, near === 0 ? ink[4] : near < 3 ? ink[3] : mix(n > 0.72 ? mix(ink[3], ink[2], 0.4) : n > 0.28 ? ink[2] : mix(ink[1], ink[2], 0.3), ink[0], deep * 0.55));
    }
    const blade = (x, y, k) => { R(g, x, y - 2, 1, 3, ink[k]); R(g, x + 2, y - 3, 1, 4, ink[k]); R(g, x + 4, y - 1, 1, 2, ink[k]); R(g, x + 2, y - 3, 1, 1, ink[4]); };
    for (let i = 0; i < (w * hh) / 90; i++) { const x = Math.floor(r() * w), y = crest(x) + 4 + Math.floor(r() * (hh - crest(x))); blade(x, y, r() > 0.5 ? 1 : 0); }
    for (let x = 0; x < w; x += 3 + Math.floor(r() * 7)) { const n = 1 + Math.floor(r() * 3); R(g, x, crest(x) - n, 1, n + 1, ink[3]); } // the grass along the skyline
    if (!snow) for (let i = 0; i < w / 5; i++) { const x = Math.floor(r() * w), y = crest(x) + 5 + Math.floor(r() * (hh - 30)), [p, e] = [['#ffffff', '#f4c84a'], ['#f7a8c8', '#fff2a8'], ['#a9b8f8', '#fff2a8'], ['#ffd85a', '#d8843a']][Math.floor(r() * 4)]; R(g, x - 1, y, 3, 1, p); R(g, x, y - 1, 1, 3, p); R(g, x, y, 1, 1, e); }
    for (const [i, j, q] of [[L.party - 30, 9, 3]]) if (i > 0) { const x = i + 20, y = feet + j; blob(g, x, y, q * 1.4, q, (a, b) => (a + b < x + y - q * 0.6 ? (snow ? '#ffffff' : PAL.stone[3]) : a + b > x + y + q * 0.7 ? PAL.stone[0] : PAL.stone[1 + (a < x ? 1 : 0)])); R(g, x - q, y + q, q * 2, 1, ink[0]); }
    { // the tree, on its own, with a bough the squirrels like
      const x = treeAt(L) + 20, y = feet - 3, k = TRUNK;
      for (let b = -9; b <= 13; b++) for (let a = -52; a <= 66; a++) { const d = Math.hypot((a - 7) / 56, (b - 2) / 10), leaf = 0.5 + 0.5 * Math.sin((a + b * 2) / 3.7) * Math.sin(b / 1.7 + a / 6.1), root = Math.hypot((a - 3) / 24, (b - 3) / 5); if (y + b > crest(x + a) + 1 && (root < 1 || leaf > d * 1.5 - 0.62)) { g.globalAlpha = root < 1 ? 0.5 : 0.36; R(g, x + a, y + b, 1, 1, snow ? '#4a5a96' : '#1c3a58'); } } g.globalAlpha = 1; // its shade, with the light coming through
      for (const [mx, my, ex, ey, w, up] of [[-9, 0, -20, 2, 5, 0.5], [10, -1, 22, 1, 5, -0.5], [-6, 2, -12, 6, 5.4, 0.4], [7, 2, 13, 6, 5.4, -0.4], [-1, 2, 1, 7, 6, 0]]) { limb(g, x + mx * 0.35, y - 6, x + mx, y + my, w + 1.6, w, k, up); limb(g, x + mx, y + my, x + ex, y + ey, w, 1.6, k, up); if (snow) R(g, x + mx - 2, y + my - 2, 4, 1, '#ffffff'); } // it goes down into the ground, and not all at once
      for (let j = 0; j < 75; j++) { const q = 4.7 + (j < 8 ? (8 - j) * 0.36 : 0) - j * 0.022, o = Math.round(Math.sin(j / 21) * 3); for (let i = Math.round(-q); i <= q; i++) R(g, x + o + i, y - j, 1, 1, k[i < -q * 0.45 ? 3 : i < q * 0.2 ? 2 : i < q * 0.65 ? 1 : 0]); if (rnd2(j, 4) > 0.6) R(g, x + o - 1 + (j % 3), y - j, 1, 2, k[1]); }
      for (let j = 0; j < 34; j++) { const Y = y - 43 - Math.round(j * 0.32 - (j / 18) ** 2); R(g, x - 1 - j, Y, 1, j > 26 ? 2 : j > 13 ? 3 : 4, k[1]); R(g, x - 1 - j, Y, 1, 1, snow ? '#ffffff' : k[3]); }
      for (const [a, b, n] of [[-22, 4, 1], [-16, 5, 0], [-12, 8, 1], [-7, 6, 0], [-3, 9, 1], [3, 8, 0], [6, 6, 1], [11, 8, 0], [16, 4, 1], [21, 3, 0]]) blade(x + a, y + b, n); // and the grass has grown up round it
    }
    return c;
  }
  const TRUNK = PAL.trunk;
  function paintCrown(snow) {
    const w = 96, hh = 76, c = raw(w, hh), g = c.getContext('2d'), r = rngFrom(hash('crown'));
    foliage(g, r, [[18, 45, 13], [77, 46, 13], [33, 52, 14], [62, 52, 14], [47, 58, 14], [30, 29, 15], [65, 27, 15], [47, 17, 14], [14, 33, 9], [81, 34, 9], [47, 37, 17]]);
    selout(c);
    if (snow) { // it lies wherever the light does
      const a = g.getImageData(0, 0, w, hh).data;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, lit = a[o + 1]; if (a[o + 3] > 200 && lit > 145) R(g, x, y, 1, 1, lit > 200 ? '#ffffff' : lit > 180 ? '#f2f6fc' : '#cfdbee'); }
    }
    return c;
  }

  // ============================================================== the party
  // Larger than on the map, each doing one thing. Every figure stands on row 74
  // of its own canvas, 36 across. What they are doing comes from their sheets.
  const FW = 72, FH = 80, FX = 36, FY = 74;
  const tone = (T, v) => T[clamp(Math.round(v), 0, T.length - 1)];
  const ell = (g, cx, cy, rx, ry, T, up = 0) => blob(g, cx, cy, rx, ry, (x, y) => tone(T, 1.75 + up - ((x - cx) / rx) * 0.85 - ((y - cy) / ry) * 1.05));
  function limb(g, x0, y0, x1, y1, w0, w1, T, up = 0) {
    const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1, q = Math.max(w0, w1) / 2 + 1;
    for (let y = Math.floor(Math.min(y0, y1) - q); y <= Math.max(y0, y1) + q; y++) for (let x = Math.floor(Math.min(x0, x1) - q); x <= Math.max(x0, x1) + q; x++) {
      const k = clamp(((x - x0) * dx + (y - y0) * dy) / (n * n), 0, 1), a = x - x0 - dx * k, b = y - y0 - dy * k, half = (w0 + (w1 - w0) * k) / 2;
      if (Math.hypot(a, b) <= half) R(g, x, y, 1, 1, tone(T, 1.8 + up - ((a * 0.75 + b * 0.65) / half) * 1.3));
    }
  }
  /** A garment: [row, left, right] down its length, lit from the left. */
  function cloth(g, rows, T, up = 0) {
    for (let i = 1; i < rows.length; i++) { const [a, l0, r0] = rows[i - 1], [b, l1, r1] = rows[i]; for (let y = a; y < b || (i === rows.length - 1 && y === b); y++) { const k = (y - a) / (b - a || 1), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x < r; x++) R(g, x, y, 1, 1, tone(T, 2.75 + up - ((x - l) / (r - l)) * 2.3)); } }
  }
  const dots = (g, list, c) => { for (const [x, y, w = 1, h = 1] of list) R(g, x, y, w, h, c); };
  /** A head in profile. way: 1 looks right, -1 left. */
  function profile(g, x, y, way, K, H, o = {}) {
    ell(g, x, y, 6, 6.3, K, 0.3); const X = (i, w = 1) => (way > 0 ? x + i : x - i - w + 1);
    blob(g, x, y, 6.7, 7, (a, b) => { const u = (a - x) * way, v = b - y; return u < (v < -2 ? 9 : v < 1 ? 0.5 : -1.2) && v < 5.4 ? tone(H, 1.9 - ((a - x) * 0.13 + v * 0.17)) : null; });
    R(g, X(6), y + 1, 1, 1, K[2]); R(g, X(5), y + 4, 1, 1, K[1]); if (!o.noeye) { R(g, X(3), y - (o.up ? 1 : 0), 1, o.shut ? 1 : 2, '#3a2440'); } R(g, X(1, 2), y + 3, 2, 1, mix(K[2], '#ff7888', 0.35));
    if (!o.ear) { R(g, X(-1, 2), y, 2, 2, K[2]); R(g, X(-1), y + 2, 1, 1, K[1]); }
  }
  const T4 = (c) => tones(c);
  const LEATHER = T4('#8a5f3c'), STEEL = ['#4a4a66', '#74768f', '#a3a6b8', '#d6d8e0'], NIGHT = ['#1a1524', '#2b2539', '#463d5e', '#71668f'];

  const DRAWN = {
    /** Pudge, cross-legged on the grass and facing us, with the bone over his knees. f is what his free hand is doing times 8, and where he is looking.
        The hand: 0 on the bone, 1 down at the woodpile, 2 with a log in it, 3 having let go of the log. Looking: 0 at us, 1 blinking, 2 right, 3 left, 4 up at the squirrel. */
    pudge(g, f) {
      const K = T4('#c99a78'), H = T4('#4a3428'), L = T4('#5b4436'), B = T4('#5a3a34'), hand = f >> 3, look = f & 7;
      g.save(); g.translate(0, 15);
      const bound = (x, y) => { dots(g, [[x, y, 6, 4]], '#f6efe0'); dots(g, [[x, y + 3, 6, 1]], '#d2c4c0'); dots(g, [[x + 1, y - 1, 2, 1], [x + 4, y + 4, 2, 1]], PAL.leaf[3]); }; // leaves, and a clean strip over them
      cloth(g, [[27, 24, 48], [30, 19, 53], [38, 20, 52], [50, 23, 49], [54, 23, 49]], LEATHER);
      for (const y of [35, 42]) for (let x = 21; x < 51; x++) R(g, x, y + ((x - 36) ** 2 > 120 ? -1 : 0), 1, 1, LEATHER[1]);
      for (let j = 0; j < 6; j++) R(g, 31 + j, 27 + j, 11 - j * 2, 1, K[j < 3 ? 1 : 2]); R(g, 36, 33, 1, 17, LEATHER[0]); for (let y = 34; y < 49; y += 3) { R(g, 34, y, 5, 1, '#d8b98a'); R(g, 34, y + 1, 1, 1, LEATHER[0]); R(g, 38, y + 1, 1, 1, LEATHER[0]); } // open at the neck, and laced
      R(g, 23, 50, 26, 3, '#4c3038'); R(g, 23, 50, 26, 1, '#6e4a44'); for (let x = 24; x < 48; x += 4) { R(g, x, 53, 3, 3, LEATHER[2]); R(g, x + 2, 53, 1, 3, LEATHER[1]); } R(g, 34, 49, 5, 5, '#e2b04a'); R(g, 35, 50, 3, 3, '#4c3038'); R(g, 34, 49, 4, 1, '#ffe08a');
      dots(g, [[25, 37], [26, 38], [27, 39], [28, 38], [29, 37], [27, 45], [28, 46], [29, 45], [42, 38], [43, 39], [44, 38], [43, 45], [44, 46], [45, 45], [44, 47]], '#7cc0f4'); // the College's runes, that eat spells
      /** The thigh bone of something large, from the end he holds to the end he hits with. */
      const femur = (x0, y0, x1, y1) => {
        const n = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / n, v = (y1 - y0) / n; limb(g, x0, y0, x1, y1, 4, 5.4, BONE, 0.3);
        for (const m of [-1, 1]) { ell(g, x1 - v * 3.1 * m, y1 + u * 3.1 * m, 3.8, 4, BONE, m * (v + u) > 0 ? 0 : 0.4); ell(g, x0 - v * 1.7 * m, y0 + u * 1.7 * m, 2.6, 2.5, BONE); } R(g, Math.round(x1 + u * 3), Math.round(y1 + v * 3), 1, 2, BONE[1]);
      };
      const fist = (x, y) => { ell(g, x, y, 4.3, 3.8, K, 0.4); dots(g, [[x - 4, y - 1, 4, 1], [x - 4, y + 1, 4, 1]], K[1]); dots(g, [[x - 3, y - 3, 3, 1]], K[3]); };
      const pads = () => { ell(g, 21, 30, 5, 3.6, LEATHER, 0.4); ell(g, 51, 30, 5, 3.6, LEATHER); };
      const Q = T4('#86735c'), boot = (x, y, way, k) => { const X = (i, w) => (way > 0 ? x + i : x - i - w + 1); R(g, X(-1, 12), y - 1, 12, 7, '#2e1f26'); R(g, X(0, 3), y, 3, 5, '#b08a62'); R(g, X(0, 3), y, 3, 1, '#d8b98a'); R(g, X(3, 6), y, 6, 5, B[1 + k]); R(g, X(3, 6), y, 6, 1, B[2 + k]); R(g, X(9, 2), y + 1, 2, 4, B[1 + k]); R(g, X(9, 2), y + 1, 2, 1, B[2 + k]); g.clearRect(X(10, 1), y - 1, 1, 1); }; // a boot on its side, toe that way
      R(g, 18, 44, 36, 5, Q[0]); limb(g, 40, 50, 55, 51, 9, 8.6, Q, 0); limb(g, 32, 50, 17, 51, 9, 8.6, Q, 0.4); // his knees, out to the sides
      limb(g, 56, 55, 42, 56, 7, 6, [Q[0], Q[0], Q[0], Q[0]]); limb(g, 56, 55.6, 42, 56.4, 6, 5, Q, -0.3); boot(33, 53, -1, 0); limb(g, 16, 54.6, 34, 56, 7.4, 6.4, [Q[0], Q[0], Q[0], Q[0]]); limb(g, 16, 55.4, 34, 56.6, 6.2, 5, Q, 0.4); boot(37, 54, 1, 1); // and one shin over the other
      femur(54, 44, 12, 42); limb(g, 20, 32, 14, 41, 7, 6.4, K); limb(g, 14, 40, 25, 42, 6, 4.6, K, 0.3); bound(12, 35); fist(26, 42); pads();
      const [ex, ey, hx, hy] = [[58, 40, 47, 43], [60, 40, 65, 50], [62, 42, 64, 30], [60, 35, 69, 34]][hand]; limb(g, 52, 33, ex, ey, 7, 6.2, K, -0.3); if (hand === 2) { limb(g, 56, 28, 70, 26, 5, 5, TRUNK, 0.5); ell(g, 56, 28, 1.6, 2.4, ['#a87850', '#c8966a', '#d8a878', '#ecc89a'], 0.4); } limb(g, ex, ey, hx, hy, 6, 4.8, K); if (hand === 3) { ell(g, hx, hy, 2.8, 3, K, 0.3); R(g, hx, hy - 4, 2, 3, K[2]); } else fist(hx, hy); ell(g, 51, 30, 5, 3.6, LEATHER);
      // his head. Everything on it goes across a little when he looks to one side
      const flip = look === 3, side = look === 2 || flip, d = side ? 2 : 0, P = (x, y, w, h, c) => R(g, flip ? 72 - x - w : x, y, w, h, c);
      R(g, 32, 24, 8, 5, K[1]); P(28 + d, 17, 2, 4, K[flip ? 1 : 2]); P(28 + d, 18, 1, 2, K[1]); if (!side) P(43, 17, 2, 4, K[1]); // neck and ears
      ell(g, 36, 17, 7.4, 8, K, 0.3); ell(g, 36, 21, 7, 5.4, K, 0.4); // a wide face, and a jaw to go with it
      blob(g, 36, 15, 8.2, 7.6, (x, y) => { const q = (flip ? 71 - x : x) - d; return y < 13 + (q < 30 || q > 41 + d ? 5 : (q * 5) % 3) ? ((x * 3 + y) % 5 === 0 ? H[1] : tone(H, 2.4 - (x - 30) * 0.13)) : null; });
      if (side) P(30, 17, 3, 4, K[flip ? 1 : 2]), P(31, 18, 1, 2, K[1]); // the ear that is towards us
      const up = look === 4 ? 1 : 0; P(31 + d, 15 - up, 4, 1, H[1]); P(38 + d, 15 - up, side ? 3 : 4, 1, H[1]); // brows, level
      if (look === 1) { P(32, 18, 2, 1, K[0]); P(39, 18, 2, 1, K[0]); } else if (side) { P(33, 17, 4, 2, '#fff4ea'); P(40, 17, 3, 2, '#fff4ea'); P(35, 17, 2, 2, '#3a2440'); P(41, 17, 2, 2, '#3a2440'); }
      else { P(31, 16, 3, 3, up ? '#fff4ea' : K[2]); P(38, 16, 3, 3, up ? '#fff4ea' : K[2]); P(31, 17, 3, 2, '#fff4ea'); P(38, 17, 3, 2, '#fff4ea'); P(32, 17 - up, 2, 2, '#3a2440'); P(38, 17 - up, 2, 2, '#3a2440'); }
      P(35 + d * 1.5, 18, 3, 3, K[2]); P(35 + d * 1.5, 18, 1, 2, K[3]); P(34 + d * 1.5, 21, side ? 4 : 5, 1, K[1]); // a nose
      const pink = mix(K[2], '#ff7888', 0.35); P(30 + d, 21, 3, 1, pink); if (!side) P(40, 21, 3, 1, pink); P(33 + d, 23, side ? 5 : 6, 1, '#8a4a48'); P(32 + d, 22, 1, 1, '#8a4a48'); if (!side) P(39, 22, 1, 1, '#8a4a48'); P(34 + d, 25, 4, 1, K[1]); // he promises he is not scary
      g.restore();
    },
    /** Bob: bald, a white beard, and what used to be a white robe. 0 sits hunched with his arms round his knees, 1 is getting up, 2 is standing, and there is a great deal of him. 3 has his hands together and is looking up. */
    bob(g, f) {
      const T = ['#877d92', '#b9afba', '#e4dcd8', '#fbf7ef'], ROPE = '#b8945e', K = T4('#d0a184'), W = ['#a59cb0', '#d2cbd4', '#f0ecea', '#ffffff'];
      const patch = (x, y) => { R(g, x, y, 5, 4, '#cdbfae'); dots(g, [[x, y + 4], [x + 2, y + 4], [x + 4, y - 1]], T[0]); };
      const hem = (x0, x1, y) => { for (let x = x0; x < x1; x++) { const n = Math.floor(rnd2(x, 5) * 3.8); if (n) g.clearRect(x, y - n + 1, 1, n); } };
      const ash = (n, x0, y0, w, h) => { for (let i = 0; i < n; i++) R(g, x0 + Math.floor(rnd2(i, 61) * w), y0 + Math.floor(rnd2(i, 62) * h), 1, 1, i % 3 ? '#a79fa8' : '#6e6670'); };
      const bell = (x, y) => { R(g, x, y, 5, 5, '#e2b04a'); R(g, x, y, 2, 4, '#ffe08a'); R(g, x + 2, y + 4, 1, 1, '#6a4420'); };
      /** His head, three quarters on, looking left at the others. */
      const head = (x, y, high) => {
        if (high) { // his face is turned to the sky, so there is less of the top of his head and more under his chin
          ell(g, x, y, 6.8, 7, K, 0.4); R(g, x + 4, y + 1, 2, 4, K[2]); R(g, x + 5, y + 2, 1, 3, K[1]); dots(g, [[x - 5, y - 4, 4, 1]], '#fbe2cc');
          dots(g, [[x - 7, y - 4, 3, 1], [x - 1, y - 5, 4, 1]], W[3]); dots(g, [[x - 5, y - 2, 2, 1], [x, y - 3, 2, 1]], '#fff4ea'); dots(g, [[x - 5, y - 3, 1, 1], [x, y - 4, 1, 1]], '#3a2440'); R(g, x - 4, y - 3, 2, 3, K[3]); R(g, x - 5, y - 1, 2, 1, K[1]);
          for (let j = 0; j < 12; j++) { const q = j < 3 ? 5.6 : 6 - (j - 3) * 0.5, cx = x - 2.4 - j * 0.1, l = Math.round(cx - q), r = Math.round(cx + q); for (let a = l; a < r; a++) R(g, a, y + 2 + j, 1, 1, tone(W, 2.9 - ((a - l) / (r - l)) * 1.7 - ((a + (j >> 1)) % 3 === 0 ? 0.6 : 0))); }
          R(g, x + 2, y + 1, 2, 3, W[1]); R(g, x - 6, y + 2, 6, 1, W[3]); R(g, x - 5, y + 3, 4, 1, '#8a5258'); return;
        }
        ell(g, x, y, 6.6, 7.6, K, 0.35); dots(g, [[x - 4, y - 6, 4, 1], [x - 5, y - 5, 3, 1]], '#fbe2cc'); // the light on top of it
        R(g, x + 4, y, 2, 4, K[2]); R(g, x + 5, y + 1, 1, 3, K[1]); R(g, x - 6, y - 1, 9, 1, K[1]);
        dots(g, [[x - 6, y - 2, 3, 1], [x - 1, y - 2, 4, 1]], W[3]); dots(g, [[x - 5, y, 1, 2], [x, y, 1, 2]], '#3a2440'); R(g, x - 4, y, 2, 4, K[1]); R(g, x - 4, y, 1, 3, K[3]); // brows, eyes, and a nose that has been broken
        for (let j = 0; j < 14; j++) { const q = j < 3 ? 6 : 6.4 - (j - 3) * 0.44, cx = x - 1 - j * 0.12, l = Math.round(cx - q + (j < 2 ? 1 : 0)), r = Math.round(cx + q); for (let a = l; a < r; a++) R(g, a, y + 4 + j, 1, 1, tone(W, 2.9 - ((a - l) / (r - l)) * 1.7 - j * 0.05 - ((a + (j >> 1)) % 3 === 0 ? 0.6 : 0))); }
        R(g, x + 3, y + 2, 2, 3, W[1]); R(g, x - 5, y + 4, 7, 1, W[3]); R(g, x - 4, y + 5, 4, 1, '#8a5258'); dots(g, [[x + 2, y - 4], [x - 6, y + 9], [x + 2, y + 11]], '#8f8890'); // and a little of Yuhai
      };
      if (f === 0) {
        cloth(g, [[46, 35, 49], [50, 31, 53], [57, 29, 55], [66, 28, 56], [73, 26, 58]], T); // a back like a door
        for (const [x, a, b] of [[47, 52, 72], [52, 57, 72]]) for (let y = a; y < b; y++) R(g, x + ((y >> 3) & 1), y, 1, 1, T[1]); patch(46, 63);
        limb(g, 40, 70, 26, 56, 10, 9, T, 0.3); limb(g, 26, 56, 22, 69, 9, 8, T, 0.1); limb(g, 44, 71, 33, 58, 9, 8, T, -0.3); limb(g, 33, 58, 31, 69, 8, 7, T, -0.4); // his knees, up
        R(g, 15, 71, 9, 3, K[2]); R(g, 15, 71, 7, 1, K[3]); R(g, 26, 71, 9, 3, K[1]); dots(g, [[15, 73], [17, 73], [26, 73], [28, 73]], K[0]); // bare feet, and big ones
        ell(g, 47, 52, 5.6, 5.4, T, 0.5); limb(g, 47, 54, 42, 63, 8.4, 7.4, K, 0.2); limb(g, 42, 63, 28, 60, 7.4, 5.4, K, 0.5); for (let x = 42; x < 53; x++) R(g, x, 56 + ((x * 7) % 3), 1, 2, T[x & 1 ? 1 : 2]); // the sleeve gave up at the shoulder
        ell(g, 24, 60, 3.9, 3.2, K, 0.4); dots(g, [[21, 59, 1, 3], [23, 61, 1, 2], [25, 61, 1, 2]], K[1]);
        R(g, 45, 69, 12, 2, ROPE); for (let x = 46; x < 57; x += 3) R(g, x, 70, 1, 1, '#80623c'); bell(49, 68); ash(18, 30, 52, 26, 20); head(35, 40);
      } else {
        const up = f > 1 ? 0 : 8, y = (n) => n + (n < 46 ? up : 0); // getting up is the same man with less of him unfolded
        cloth(g, [[y(20), 28, 45], [y(24), 21, 52], [y(32), 22, 51], [46, 26, 47], [58, 25, 48], [73, 22, 51]], T, 0.1); // shoulders, then hardly any waist
        for (const x of [30, 36, 42]) for (let j = 50; j < 72; j++) R(g, x + ((j >> 4) & 1), j, 1, 1, T[1]); patch(39, 60); hem(22, 51, 73);
        for (let j = 0; j < 13; j++) { const w = Math.round((13 - j) * 0.42); R(g, 35 - w, y(21 + j), w * 2 + 1, 1, K[j < 9 ? 2 : 1]); } R(g, 35, y(25), 1, 6, K[1]); dots(g, [[30, y(28), 4, 1], [36, y(28), 4, 1]], K[1]); // open at the chest, which is also large
        R(g, 27, 73, 6, 1, K[2]); R(g, 40, 73, 6, 1, K[1]);
        const pray = f === 3, [ax, ay, hx, hy] = pray ? [15, 38, 30, 39] : f === 2 ? [15, 36, 17, 48] : [15, 46, 20, 55]; // arms: a shoulder, an upper arm, and a forearm, and you can tell which is which
        limb(g, 20, y(26), ax, ay, 9, 8.4, K, 0.4); if (!pray) { limb(g, ax, ay, hx, hy, 8.4, 5, K, 0.3); ell(g, hx, hy + 2, 3.5, 3.6, K, 0.2); } limb(g, 53, y(26), 72 - ax, ay, 9, 8.4, K, -0.2); if (!pray) { limb(g, 72 - ax, ay, 72 - hx, hy, 8.4, 5, K, -0.3); ell(g, 72 - hx, hy + 2, 3.5, 3.6, K, -0.2); }
        dots(g, [[ax - 1, ay - 3, 1, 4], [ax + 1, ay + 1, 3, 1], [72 - ax + 1, ay - 3, 1, 4], [72 - ax - 2, ay + 1, 3, 1]], K[1]);
        ell(g, 21, y(24), 6, 5, T, 0.6); ell(g, 52, y(24), 6, 5, T); for (let x = 15; x < 27; x++) { R(g, x, y(28) + ((x * 5) % 3), 1, 2, T[x & 1 ? 1 : 2]); R(g, x + 31, y(28) + ((x * 7) % 3), 1, 2, T[x & 1 ? 0 : 1]); } // what is left of the sleeves
        R(g, 26, 46, 22, 2, ROPE); R(g, 26, 47, 22, 1, '#80623c'); R(g, 43, 48, 2, 9, ROPE); bell(28, 48); ash(26, 24, y(24), 25, 46); R(g, 33, y(17), 6, 5, K[1]); head(36, y(9), pray);
        if (pray) { limb(g, 16, 39, 31, 36, 8, 5, K, 0.3); limb(g, 56, 39, 41, 36, 8, 5, K, -0.3); limb(g, 36, 38, 36, 26.5, 11, 6, [K[0], K[0], K[0], K[0]]); limb(g, 33.6, 38, 34.6, 28, 4.6, 3, K, 1); limb(g, 38.4, 38, 37.4, 28, 4.6, 3, K, 0.4); R(g, 36, 27, 1, 13, K[0]); dots(g, [[33, 34, 2, 1], [38, 34, 2, 1], [33, 36, 2, 1], [38, 36, 2, 1]], K[1]); } // palm to palm
      }
      g.globalCompositeOperation = 'source-atop'; for (let x = 12; x < 62; x++) { const n = 3 + Math.floor(rnd2(x >> 1, 8) * 4); R(g, x, 74 - n, 1, n, 'rgba(74,84,132,.34)'); } g.globalCompositeOperation = 'source-over'; // the wet has got into the hem
    },
    /** Iter, back to the light, under the parasol. f is what her free hand is doing times 4 (0 folded, 1 coming up, 2 held out flat), and how far round the parasol is. */
    iter(g, f) {
      const hand = f >> 2, turn = (f & 3) / 4;
      const K = T4('#6f6a8c'), H = T4('#1d1a24').map((c, i) => mix(c, '#5a5478', i * 0.16)), D = ['#a79cae', '#d6ccd2', '#f4ede2', '#fffdf6'];
      blob(g, 41, 20, 21, 15, (x, y, k) => { const a = Math.atan2((y - 20) / 15, (x - 41) / 21), rib = Math.abs((((a / 0.785 + 8.4 + turn) % 1) + 1) % 1 - 0.5); if (y > 27 + 3.4 * Math.abs(Math.sin((x - 41) / 4.4))) return null; return k > 0.88 ? (y < 20 ? NIGHT[3] : NIGHT[2]) : rib < 0.05 + 0.03 / Math.sqrt(k + 0.01) ? NIGHT[0] : x + y < 52 ? NIGHT[2] : NIGHT[1]; });
      R(g, 41, 3, 1, 3, NIGHT[3]); for (let j = 0; j < 40; j++) R(g, 42 + Math.round(j * 0.12), 20 + j, 1, 1, j < 26 ? '#6a5a64' : '#4a3d48'); // the stick
      cloth(g, [[37, 30, 41], [40, 28, 43], [48, 30, 42], [51, 29, 43], [62, 25, 48], [73, 21, 52]], D, 0.2);
      for (const [x, a, b, w] of [[32, 52, 72, -3], [36, 52, 73, 0], [40, 52, 72, 3], [44, 58, 72, 3]]) for (let y = a; y < b; y++) R(g, x + Math.round(((y - a) / (b - a)) * w), y, 1, 1, D[1]);
      for (let x = 21; x < 52; x += 2) R(g, x, 73, 1, 1, D[3]); for (let x = 24; x < 49; x += 3) R(g, x, 66, 2, 1, '#fffdf6'); g.clearRect(44, 70, 2, 4); g.clearRect(27, 71, 1, 3); g.clearRect(35, 72, 2, 2); // lace, and where it is torn
      for (const [x, y, q] of [[27, 68, 2.4], [45, 63, 2], [33, 59, 1.6], [39, 69, 2.2], [40, 45, 1.4], [30, 47, 1.2]]) blob(g, x, y, q, q * 0.8, (a, b) => (rnd2(a, b) > 0.35 ? '#4a4350' : '#8f8690'));
      R(g, 31, 37, 10, 1, D[3]); R(g, 30, 50, 12, 1, D[1]); if (hand) { const [x, y] = hand === 1 ? [23, 53] : [19, 48]; limb(g, 29, 40, 26, 49, 4, 4, D, 0.2); limb(g, 26, 49, x + 2, y, 3.6, 3, D, 0.4); ell(g, x, y, 2.4, 1.6, K, 0.6); R(g, x - 3, y - 1, 2, 1, K[3]); } else { limb(g, 29, 40, 27, 51, 4, 4, D, 0.2); limb(g, 27, 51, 33, 54, 3.6, 3, D); ell(g, 34, 54, 2, 2, K); } limb(g, 42, 40, 46, 46, 4, 4, D, -0.2); limb(g, 46, 46, 45, 41, 3.4, 3, D); ell(g, 45, 40, 2.2, 2.2, K, 0.4);
      cloth(g, [[24, 29, 43], [33, 28, 44]], H); cloth(g, [[33, 28, 32], [47, 27, 31]], H); cloth(g, [[33, 41, 44], [46, 42, 45]], H); R(g, 34, 34, 4, 4, K[1]);
      ell(g, 36, 29, 6, 6.4, K, 0.3); dots(g, [[27, 26], [28, 27, 2, 2], [30, 28, 1, 3]], K[2]); dots(g, [[45, 26], [43, 27, 2, 2], [42, 28, 1, 3]], K[1]);
      blob(g, 36, 27, 6.8, 6.6, (x, y) => (y < 25 || (y < 30 && (x < 31 || x > 40)) ? tone(H, 2.4 - (x - 30) * 0.15 - (y - 20) * 0.1) : null));
      R(g, 31, 28, 10, 1, '#17121f'); R(g, 31, 28, 4, 3, '#17121f'); R(g, 37, 28, 4, 3, '#17121f'); dots(g, [[32, 28, 1, 2], [38, 28, 1, 2]], '#8f86c8'); R(g, 35, 33, 3, 1, '#4c3a5c'); // it is all rather amusing
    },
    /** The golem, sitting down, a good way off. A plain face, and something red behind it. */
    golem(g) {
      const M = STEEL, D = ['#33304c', '#4a4a66', '#6c6e88', '#8d90a6'];
      for (const [k, up] of [[-1, 0.1], [1, -0.4]]) { limb(g, 36 + k * 9, 55, 36 + k * 14, 63, 4.4, 4.2, D, up); limb(g, 36 + k * 14, 62, 36 + k * 14, 69, 4.8, 4.4, M, up); R(g, 36 + k * 14 - 3, 69, 6, 3, M[1]); R(g, 36 + k * 14 - 3, 69, 5, 1, M[2]); } // leaning on its hands
      cloth(g, [[52, 30, 42], [54, 27, 45], [60, 28, 44], [69, 30, 42]], M); R(g, 28, 60, 16, 1, M[1]); R(g, 28, 57, 16, 1, M[1]); R(g, 36, 53, 1, 9, M[1]); R(g, 30, 64, 12, 2, D[0]); dots(g, [[32, 54, 1, 5], [40, 54, 1, 5], [31, 56, 3, 1], [39, 57, 3, 1]], '#d0505a'); // light, in the seams
      for (const [k, up] of [[-1, 0.4], [1, -0.1]]) ell(g, 36 + k * 9, 53.5, 3.8, 3, M, up);
      for (const [k, up] of [[-1, 0.2], [1, -0.2]]) { limb(g, 36 + k * 4, 67, 36 + k * 8, 70, 6, 6, D, up); blob(g, 36 + k * 9, 70, 4.6, 5, () => M[0]); blob(g, 36 + k * 9, 69.6, 4, 4.4, (x, y) => (x + y < 104 + k * 9 ? M[3] : y > 72 ? M[1] : M[2])); R(g, 36 + k * 9 - 3, 71, 6, 1, M[1]); } // its feet, soles towards us
      R(g, 34, 49, 5, 3, D[0]); ell(g, 36, 45.6, 4.8, 5, M, 0.2); R(g, 32, 47, 8, 4, M[2]); R(g, 39, 46, 2, 4, M[1]); R(g, 32, 50, 8, 1, M[0]); R(g, 36, 40, 1, 4, M[3]); R(g, 33, 45, 7, 2, '#241526'); dots(g, [[34, 45, 2, 1], [37, 45, 2, 1]], '#ff5a48'); R(g, 34, 49, 4, 1, '#54304a');
    },
    /** The fire they are all round, without the fire: stones, logs, and what is underneath. */
    hearth(g) {
      blob(g, 36, 70, 17, 5, () => '#3a2a38'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.2, x = 36 + Math.cos(a) * 15, y = 70 + Math.sin(a) * 4.4; if (y < 71) ell(g, x, y, 2.8, 2.2, PAL.stone, 0.3); }
      limb(g, 25, 71, 45, 66, 4.4, 3.8, TRUNK, 0.2); limb(g, 47, 71, 28, 65, 4.4, 3.8, TRUNK); limb(g, 36, 73, 36, 63, 4.4, 3.4, TRUNK, 0.3); dots(g, [[24, 70, 2, 2], [46, 70, 2, 2], [35, 72, 2, 2]], '#d8a878'); dots(g, [[30, 69, 4, 1], [38, 68, 4, 1], [35, 67, 3, 1]], '#ff9a3c');
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.2, x = 36 + Math.cos(a) * 15, y = 70 + Math.sin(a) * 4.4; if (y >= 71) ell(g, x, y, 3, 2.4, PAL.stone, 0.5); }
    },
    /** Lark's rucksack: the plate, a canister and its hose, two spare vials, and the sleeping mat clipped on top. */
    ruck(g) {
      const C = T4('#6b5a80'), M = T4('#4f8a86');
      R(g, 26, 53, 2, 20, STEEL[1]); R(g, 45, 53, 2, 20, STEEL[0]); cloth(g, [[53, 29, 44], [57, 27, 46], [70, 27, 46], [73, 28, 45]], C);
      cloth(g, [[63, 30, 40], [71, 30, 40]], C, 0.6); R(g, 30, 63, 10, 2, C[3]); R(g, 30, 65, 10, 1, C[0]); R(g, 34, 64, 2, 3, '#e2b04a'); R(g, 31, 56, 1, 6, C[1]); R(g, 40, 56, 1, 6, C[1]);
      limb(g, 27, 53, 46, 53, 7, 7, M, 0.2); ell(g, 26, 53, 2.4, 3.4, M, 0.8); dots(g, [[25, 52, 2, 1], [26, 54]], M[0]); for (const x of [32, 41]) { R(g, x, 49, 2, 9, '#4c3038'); R(g, x, 55, 2, 1, '#e2b04a'); }
      for (const [x, c, h] of [[42, '#9be88a', '#e2ffd0'], [46, '#c9a0f4', '#f0e0ff']]) { R(g, x, 61, 4, 10, '#5d5f74'); R(g, x + 1, 62, 2, 7, c); R(g, x + 1, 62, 1, 4, h); R(g, x, 60, 4, 1, '#e9c65c'); }
      for (const [x, y] of [[25, 60], [24, 61], [23, 63], [23, 65], [23, 67], [24, 69], [25, 71], [24, 73], [22, 73], [20, 73]]) R(g, x, y, 2, 2, '#4a4a5c'); R(g, 18, 72, 3, 2, '#e9c65c');
    },
    /** Somebody's pack, plain leather, with a map out of the top and a tin mug on a string. */
    pack(g) {
      const F = T4('#a8743e'); limb(g, 41, 60, 45, 50, 3.4, 3.4, ['#b89a70', '#d8c090', '#f0e0b8', '#fff6e0']); R(g, 44, 49, 3, 1, '#b89a70');
      cloth(g, [[58, 31, 43], [61, 28, 46], [71, 27, 47], [73, 28, 46]], LEATHER); cloth(g, [[57, 31, 43], [60, 28, 46], [65, 28, 46], [67, 31, 43]], F, 0.2); R(g, 30, 68, 14, 1, LEATHER[0]);
      for (const x of [32, 40]) { R(g, x, 61, 2, 9, '#4c3038'); R(g, x - 1, 66, 4, 3, '#e2b04a'); R(g, x, 67, 2, 1, '#4c3038'); } limb(g, 28, 62, 24, 71, 2, 2, LEATHER, -0.4); limb(g, 24, 72, 28, 73, 2, 2, LEATHER, -0.4); R(g, 35, 55, 5, 1, '#4c3038'); R(g, 34, 56, 1, 2, '#4c3038'); R(g, 40, 56, 1, 2, '#4c3038');
      R(g, 47, 66, 4, 5, STEEL[2]); R(g, 47, 66, 1, 5, STEEL[3]); R(g, 47, 66, 4, 1, STEEL[0]); R(g, 51, 67, 1, 3, STEEL[1]); R(g, 47, 62, 1, 4, '#d8c8a8');
    },
    /** Firewood, ends on, and one piece of it by itself. */
    pile(g) { for (const [x, y] of [[29, 71], [36, 71], [43, 71], [32.5, 65.4], [39.5, 65.4]]) { ell(g, x, y, 3.6, 3.4, TRUNK, 0.2); ell(g, x, y, 2.5, 2.4, ['#a87850', '#c8966a', '#d8a878', '#ecc89a'], 0.3); R(g, Math.round(x), Math.round(y), 1, 1, '#a87850'); } },
    billet(g) { limb(g, 29, 70, 44, 69, 5, 5, TRUNK, 0.3); ell(g, 29, 70, 1.6, 2.4, ['#a87850', '#c8966a', '#d8a878', '#ecc89a'], 0.4); },
    /** What comes up round Iter. f is which kind times 4, and how far up it has come. */
    shroom(g, f) {
      const kind = f >> 2, n = f & 3, [tall, rx, ry] = [[2, 1.6, 1.4], [4, 2.6, 2], [7, 4.4, 3], [6, 5.2, 2.6]][n], h = tall + [0, 2, -1][kind] * (n > 1 ? 1 : 0), C = [T4('#c8485c'), T4('#8a68c0'), T4('#e0c090')][kind], S = ['#b8a89c', '#d8ccc0', '#f0e8da', '#fffaf0'];
      limb(g, 36, 74, 36, 74 - h, n > 1 ? 3 : 2, 2, S, 0.2); const y = 74 - h; blob(g, 36, y, rx, ry, (a, b) => (b > y + ry * 0.35 ? S[0] : tone(C, 2.1 - ((a - 36) / rx) * 0.9 - ((b - y) / ry) * 0.9)));
      if (n > 1 && kind < 2) dots(g, [[34, y - 2], [37, y - 1], [33, y], [39, y - (n > 2 ? 1 : 0)]], kind ? '#e8d8ff' : '#fff4ea');
    },
    /** Winkel, over by the golem, writing it all down. 0 and 1 write, 2 looks up. */
    winkel(g, f) {
      const K = T4('#dcb498'), H = T4('#8a5434'), C = T4('#6f6250'), y = f === 2 ? 58 : 59; // he is a gnome, and as far off as the golem is
      R(g, 33, 70, 2, 3, '#4c4a5c'); R(g, 37, 70, 2, 3, '#3a384a'); R(g, 32, 72, 4, 2, '#5a3a30'); R(g, 37, 72, 4, 2, '#4a2e28');
      cloth(g, [[63, 33, 39], [66, 32, 40], [71, 31, 41]], C); R(g, 39, 65, 1, 6, '#b89a70'); R(g, 33, 67, 6, 1, C[0]); R(g, 34, 69, 2, 1, '#8a7a9c'); // a coat out of the camp, and mended
      R(g, 39, 66, 6, 1, '#fff6e0'); R(g, 39, 67, 6, 1, '#8a4a5c'); limb(g, 35, 64, 39, 65, 2.6, 2.2, C, 0.3); R(g, 40, f === 1 ? 65 : 64, 2, 1, K[2]); R(g, 42, f === 1 ? 64 : 63, 1, 1, '#d8c070'); R(g, 43, f === 1 ? 63 : 62, 1, 1, '#ffe9a0'); // the notes so far
      ell(g, 36, y, 3.7, 3.8, K, 0.4); blob(g, 35.6, y - 0.6, 4.5, 4.6, (a, b) => (a - 36 < (b < y - 2 ? 9 : b < y ? -0.5 : -1.6) && b < y + 3 ? tone(H, 1.9 - (a - 36) * 0.16 - (b - y) * 0.2) : null)); dots(g, [[33, y - 6], [36, y - 6, 2, 1], [39, y - 5]], H[2]);
      R(g, 38, y - (f === 2 ? 1 : 0), 1, 1, '#3a2440'); R(g, 40, y + 1, 1, 1, K[3]); R(g, 38, y + 2, 1, 1, K[1]); R(g, 34, y, 2, 1, K[2]); // a gnome's nose
      R(g, 31, 65, 3, 3, '#b0803c'); R(g, 32, 66, 1, 1, '#7ce0d8'); // the device, under his arm
    },
    /** Lark, off the ground, counting. f: which way the arm goes, 0 to 3; 4 to 7 the same with the wings down. Looks left. */
    lark(g, f) {
      const K = T4('#5a3328'), H = T4('#2b1c22').map((c, i) => mix(c, '#6a8a4a', i * 0.14)), T = T4('#4b3a5c'), C = T4('#8c6a5a'), I = '#c9a0f4', down = f > 3, a = f % 4;
      const wing = (x, y, len, tilt, c1, c2) => { for (let i = 0; i < len; i++) { const w = Math.round(Math.sin(((i + 1) / (len + 1)) * Math.PI) * len * 0.34) + 1; for (let j = -w; j <= w; j++) { g.globalAlpha = Math.abs(j) === w ? 0.95 : 0.55; R(g, x + i, Math.round(y + i * tilt + j), 1, 1, Math.abs(j) === w ? '#f2fdff' : j < 0 ? c1 : c2); } } g.globalAlpha = 1; };
      wing(41, 40, 20, down ? 0.35 : -0.75, '#c8f2fc', '#f6cdea'); wing(41, 45, 14, down ? 0.75 : 0.15, '#bfe8f8', '#e8c8f4');
      cloth(g, [[41, 37, 44], [48, 38, 48], [60, 39, 50]], C); for (let x = 39; x < 50; x += 2) R(g, x, 61, 1, 1, C[3]); dots(g, [[43, 50, 2, 1], [45, 55, 2, 1], [41, 57]], '#d8b49a'); // the cloak, alive, more or less
      limb(g, 36, 55, 35, 64, 4, 3.4, K); limb(g, 39, 55, 41, 63, 4, 3.4, K, -0.4); R(g, 32, 63, 6, 5, '#9a9aa8'); R(g, 32, 63, 5, 1, '#d2d2dc'); R(g, 39, 62, 5, 5, '#80808f'); dots(g, [[35, 57], [36, 59], [35, 61], [40, 58]], I);
      cloth(g, [[41, 33, 41], [46, 33, 41]], T); cloth(g, [[46, 34, 41], [50, 34, 41]], K); cloth(g, [[50, 33, 42], [56, 33, 42]], T4('#3a2c48')); dots(g, [[35, 47], [36, 48], [38, 47], [39, 49]], I);
      R(g, 41, 40, 4, 10, '#5d5f74'); R(g, 41, 40, 4, 1, '#e9c65c'); R(g, 42, 42, 2, 6, '#9be88a'); R(g, 42, 42, 1, 4, '#e2ffd0'); R(g, 36, 43, 6, 1, '#8a8ca4'); // the rig
      const [hx, hy] = [[23, 34], [22, 42], [25, 50], [31, 40]][a]; if (a === 3) { limb(g, 36, 43, 31, 47, 3.4, 3, K); limb(g, 31, 47, 31, 41, 3, 2.6, K); } else { limb(g, 35, 43, hx + 2, hy, 3.4, 2.6, K); R(g, hx - 1, hy - 1, 2, 1, K[2]); dots(g, [[Math.round((35 + hx) / 2), Math.round((43 + hy) / 2)]], I); }
      profile(g, 37, 34, -1, K, H, { ear: true }); dots(g, [[37, 34, 3, 2], [39, 33, 3, 1], [41, 32, 2, 1]], K[2]); dots(g, [[31, 26, 2, 3], [34, 24, 2, 3], [38, 25, 3, 2], [42, 28, 2, 3]], H[2]); dots(g, [[34, 24], [38, 25], [31, 26]], '#7fae5a'); dots(g, [[35, 37], [36, 36]], I); R(g, 33, 34, 1, 1, '#fff4ea');
    },
    /** Alistrassa on a stump, cutting a lens. 0 and 1 cut, 2 looks up at the College. Faces right. */
    alistrassa(g, f) {
      const K = T4('#f0d9c4'), H = T4('#e8dcb8'), T = T4('#5a6fb0'), S = '#e8dcc0', G = '#e9c65c', up = f === 2;
      ell(g, 32, 66, 10, 4, TRUNK, 0.6); R(g, 22, 66, 20, 8, TRUNK[1]); R(g, 22, 66, 4, 8, TRUNK[2]); R(g, 38, 67, 4, 7, TRUNK[0]); dots(g, [[25, 70, 1, 3], [30, 69, 1, 5], [35, 70, 1, 3]], TRUNK[0]);
      cloth(g, [[40, 28, 38], [44, 26, 40], [56, 26, 41], [62, 25, 48]], T); cloth(g, [[58, 30, 49], [62, 27, 52], [70, 40, 53], [73, 42, 55]], T, -0.1); R(g, 47, 72, 8, 2, '#4a3c50');
      R(g, 36, 42, 3, 18, S); R(g, 38, 42, 1, 18, '#c8b8a4'); R(g, 36, 57, 3, 1, G); R(g, 27, 56, 14, 1, G); for (let x = 29; x < 53; x += 3) R(g, x, x < 41 ? 62 : 70, 1, 1, '#8fd0ff'); for (let y = 63; y < 72; y++) R(g, 45 + ((y - 63) >> 2), y, 1, 1, T[1]);
      const hy = up ? 31 : 33, hx = up ? 33 : 35; cloth(g, [[hy - 2, hx - 7, hx - 1], [hy + 8, 25, 32], [57, 24, 30]], H); dots(g, [[27, 42, 1, 14]], H[1]);
      profile(g, hx, hy, 1, K, H, { up, ear: true }); dots(g, [[hx - 1, hy, 3, 2], [hx - 3, hy - 1, 2, 1], [hx - 5, hy - 2, 2, 1], [hx - 6, hy - 3]], K[2]); dots(g, [[hx - 1, hy + 2, 2, 1]], K[1]);
      dots(g, [[hx - 1, hy - 1, 3, 1], [hx + 2, hy - 2, 4, 1], [hx + 2, hy + 2, 4, 1], [hx + 2, hy - 1, 1, 3], [hx + 5, hy - 1, 1, 3]], G); R(g, hx + 4, hy - 1, 1, 1, '#d8f4fc'); R(g, hx + 5, hy - 4, 1, 2, '#6fd8f0');
      const ly = up ? 51 : 46; limb(g, 33, 45, 40, 52, 5, 4.4, T); limb(g, 40, 52, 46, ly + 2, 4.4, 3.4, T, 0.2); ell(g, 47, ly + 1, 2, 2, K, 0.4); // the lens, at arm's length
      blob(g, 51, ly - 1, 3.4, 3.6, (x, y, k) => (k > 0.55 ? G : x + y < 49 + ly ? '#ecfbff' : '#8fdcf4')); if (!up) { limb(g, 36, 46, 44, f ? 43 : 42, 4, 3, T, 0.4); ell(g, 45, f ? 43 : 42, 1.8, 1.8, K, 0.5); for (let j = 0; j < 5; j++) R(g, 46 + j, (f ? 42 : 41) + (j >> 1), 1, 1, j > 3 ? '#ffffff' : '#c8a050'); } else { ell(g, 40, 57, 2, 2, K); }
    },
  };
  /** A squirrel, 12 by 11, looking left. */
  function squirrel(n, f) {
    const c = raw(12, 11), g = c.getContext('2d'), bald = n === 4, T = T4(bald ? '#dba89c' : ['#b8643c', '#a8583e', '#8a6a58', '#c8804a'][n]);
    if (bald) for (let i = 0; i < 6; i++) R(g, 7 + (i > 2 ? 1 : 0) + (f && i < 3 ? 1 : 0), 3 + i, 1, 1, T[1]); else { ell(g, 8 + f * 0.6, 4.4, 1.9, 3.4, T, 0.5); R(g, 7, 7, 2, 2, T[1]); }
    ell(g, 5, 7, 2.1, 2.4, T); ell(g, 3.4, 4, 1.9, 1.7, T, 0.4); R(g, 4, 2, 1, 1, T[2]); R(g, 2, 4, 1, 1, '#2a1c30'); R(g, 3, 9, 4, 1, T[1]); R(g, 2, 7, 2, 1, T[3]); if (!bald) R(g, 4, 7, 1, 2, '#f4dcc0');
    return selout(c);
  }

  /** One figure in this light, drawn the first time it is wanted. */
  function fig(B, name, f = 0) {
    const key = name + f;
    if (!B.figs.has(key)) {
      const plain = once('fig' + key, () => { if (name === 'squirrel') return squirrel(f >> 1, f & 1); if (name === 'crown') return paintCrown(!!f); const c = raw(FW, FH); DRAWN[name](c.getContext('2d', { willReadFrequently: true }), f); return selout(c); });
      B.figs.set(key, bathe(plain, B.near, B.ink[1], 0, B.rim));
    }
    return B.figs.get(key);
  }
  /** The fire on one side of somebody: strongest on the edge that is towards it, and gone by the time it is round the back. way: -1 the fire is to the left, 1 to the right. */
  function warmth(name, f, way) {
    return once(`warm${name}${f}${way}`, () => {
      const c = raw(FW, FH), g = c.getContext('2d', { willReadFrequently: true }); DRAWN[name](g, f); const p = g.getImageData(0, 0, FW, FH), a = p.data;
      for (let y = 0; y < FH; y++) for (let i = 0, d = 0; i < FW; i++) {
        const x = way < 0 ? i : FW - 1 - i, o = (y * FW + x) * 4; if (a[o + 3] < 128) { d = Math.max(0, d - 3); a[o + 3] = 0; continue; }
        const lit = (a[o] * 0.3 + a[o + 1] * 0.59 + a[o + 2] * 0.11) / 255, k = 0.16 + 0.84 * Math.max(0, 1 - d / 22) ** 1.4; d++;
        a[o] = 255; a[o + 1] = 118 + lit * 40; a[o + 2] = 26 + lit * 22; a[o + 3] = Math.round(255 * k * (0.1 + 0.9 * lit ** 0.6));
      }
      g.putImageData(p, 0, 0); return c;
    });
  }
  /** The wet grass Bob is sitting in: flattened, dark, and with the water standing in it. */
  function wet(B) {
    if (!B.figs.has('wet')) B.figs.set('wet', bathe(once('wet', () => {
      const c = raw(64, 18), g = c.getContext('2d');
      for (let y = 0; y < 18; y++) for (let x = 0; x < 64; x++) {
        const k = ((x - 31) / 27) ** 2 + ((y - 8) / 6.4) ** 2 + 0.16 * Math.sin(x / 3.1 + y) + 0.12 * Math.sin(x / 7 - y * 1.7), n = rnd2(x + 5, y + 90);
        if (k < 0.62 && n > 0.03 + k * 0.16) R(g, x, y, 1, 1, y < 7 ? '#3c5870' : (x + y * 5) % 19 < 5 && y & 1 ? '#a4c4cc' : n > 0.93 ? '#86aab6' : '#5a8094');
        else if (k < 0.62) R(g, x, y, 1, 1, n > 0.05 ? '#4a7c50' : '#35563f'); // grass, coming through
        else if (k < 0.74) R(g, x, y, 1, 1, y > 8 && n > 0.35 ? '#86aab6' : '#35563f');
        else if (k < 1.16 && (k < 0.98 || (x + y) & 1)) R(g, x, y, 1, 1, n > 0.7 ? '#3c6a45' : '#2f5540');
      }
      for (const [x, y, n] of [[7, 9, 4], [12, 12, 4], [20, 13, 3], [27, 14, 4], [35, 13, 3], [43, 14, 4], [50, 11, 4], [54, 9, 3]]) { R(g, x, y - n, 1, n, '#4f8a4c'); R(g, x + 1, y - n + 1, 1, n - 1, '#38663f'); } // blades standing up through it
      return c;
    }), B.near, B.ink[1], 0));
    return B.figs.get('wet');
  }
  /** One picture of the fire itself, 28 by 36, burning on row 31. 0 to 5, and 6 to 11 the same with a new log on it. */
  function flames(f) {
    const c = raw(28, 36), g = c.getContext('2d'), tip = [20, 23, 18, 22, 25, 19][f % 6] + (f > 5 ? 5 : 0), lean = [0, 1, 0.4, -0.8, 0.2, -0.4][f % 6];
    const lick = (cx, base, wide, tall, to, col) => { for (let k = 0; k < tall; k++) { const u = k / tall, q = wide * Math.sqrt(1 - u) * (u < 0.2 ? 0.75 + u : 1), x = cx + to * u * u * 4 + Math.sin(k * 0.7 + f * 1.05) * 0.9 * u; R(g, Math.round(x - q), base - k, Math.max(1, Math.round(q * 2)), 1, col); } };
    lick(14, 31, 8, tip, lean, '#e0482c'); lick(8, 30, 3.4, 10 + (f % 3) * 3, -0.8, '#e0482c'); lick(20, 30, 3.4, 12 + ((f + 1) % 3) * 3, 0.8, '#e0482c');
    lick(14, 31, 6, tip - 5, lean, '#ff8f38'); lick(9, 30, 2, 6 + (f % 3) * 2, -0.6, '#ff8f38'); lick(19, 30, 2, 8 + ((f + 1) % 3) * 2, 0.6, '#ff8f38'); lick(14, 31, 4.2, tip - 9, lean, '#ffd257'); lick(14, 31, 2.4, 7, 0, '#fff8d8');
    return c;
  }
  // Where each of them is, along from the right of the tree and up from the grass, on a screen 318 across. A wider or narrower
  // one moves them apart or together, so that they fill it from side to side and nobody is off the end.
  const WIDE = { pack: [-81, 5], alistrassa: [-50, 3], lark: [5, 0], ruck: [19, -4], pudge: [58, 2], pile: [77, -6], fire: [98, 3], golem: [116, -21], winkel: [138, -20], bob: [154, 4], iter: [187, 3] };
  // Upright there is not the width, so they are in two rows, and nobody is out of the picture.
  const TALL = { ruck: [80, -3], alistrassa: [17, 0], lark: [55, 0], pudge: [34, 30], pile: [52, 20], fire: [71, 27], winkel: [100, -19], golem: [122, -20], pack: [129, 1], bob: [112, 31], iter: [156, 33] };
  function party(ctx, T, v, B, still) {
    const { L } = B, near = L.near, PLACE = Object.fromEntries(Object.entries(L.tall ? TALL : WIDE).map(([n, [x, y]]) => [n, [Math.round(x * near), y]])), x0 = L.party, y0 = L.feet, warm = clamp(B.lamps, 0, 1);
    if (!L.tall) PLACE.pudge[0] = Math.max(PLACE.pudge[0], PLACE.fire[0] - 40), PLACE.pile[0] = Math.round((PLACE.pudge[0] + PLACE.fire[0]) / 2); // however wide it is, he can reach
    const put = (c, x, y, way) => { if (way > 0) ctx.drawImage(c, x - FX, y - FY); else { ctx.save(); ctx.translate(x, y - FY); ctx.scale(-1, 1); ctx.drawImage(c, -FX, 0); ctx.restore(); } };
    const show = (name, f, way = 1) => { const [x, y] = PLACE[name]; put(fig(B, name === 'fire' ? 'hearth' : name, f), x0 + x, y0 + y, way); };
    const shade = (name, rx, dx = 0) => { const [x, y] = PLACE[name]; ctx.globalAlpha = 0.28; blob(ctx, x0 + x + dx, y0 + y, rx, 2.4, () => '#28265c'); ctx.globalAlpha = 1; };
    const light = (x, y, q, col, a) => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(once('lamp' + q + col, () => bloom(q, col, 0.8)), Math.round(x - q), Math.round(y - q)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    // Pudge has the fire to look after. Every so often he takes a log off the pile and puts it on, and for a while there is more fire
    const p = still ? 0 : T % 24000, fed = p - 14150, high = !still && fed > 0 && fed < 5000 ? Math.min(1, fed / 160) * (1 - Math.max(0, fed - 1800) / 3200) : 0, burn = (still ? 1 : 1 + Math.sin(T / 130) * 0.05 + Math.sin(T / 57) * 0.04) + high * 0.4;
    /** How the fire falls on somebody. Most of it only shows when there is not much other light. */
    const lit = (name, f, k, flip = 1, dx = 0, dy = 0) => { const [x, y] = PLACE[name], way = (PLACE.fire[0] < x ? -1 : 1) * flip; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp((0.1 + warm * 0.9) * k * burn, 0, 1); put(warmth(name, f, way), x0 + x + dx, y0 + y + dy, flip); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    /** And the glow round somebody who is right beside it. */
    const beside = (name) => { const [x, y] = PLACE[name]; light(x0 + x + (PLACE.fire[0] < x ? -14 : 14), y0 + y - 16, 26, '#ff8a3c', 0.05 + warm * burn * 0.36); };
    // Lark does not keep still in the air, in any direction
    const roam = still ? 0 : Math.round(Math.sin(T / 3300) * 6 + Math.sin(T / 1270) * 2);
    for (const [n, q, d] of [['alistrassa', 15, 4], ['lark', 8, roam], ['pudge', 21], ['iter', 15], ['golem', 13], ['winkel', 6], ['bob', 20], ['ruck', 12], ['pack', 12], ['pile', 11]]) shade(n, q, d);
    { // where Bob sits is wet. It stays wet when he gets up
      const x = x0 + PLACE.bob[0] - 33, y = y0 + PLACE.bob[1] - 6; ctx.drawImage(wet(B), x, y);
      for (const [i, j, w, n] of [[9, 9, 3, 1], [14, 11, 4, 2], [22, 12, 3, 3], [12, 13, 2, 4]]) { const k = still ? 0.6 : 0.5 + 0.5 * Math.sin(T / 310 + n * 2.1); ctx.globalAlpha = warm * (0.3 + k * 0.5); R(ctx, x + i, y + j, w, 1, k > 0.6 ? '#ffd28a' : '#f0924c'); } // the fire, in the water
      if (!still) { const b = T / 5200, q = b - Math.floor(b), i = 20 + Math.floor(rnd2(Math.floor(b), 44) * 24); if (q < 0.22) { const r = 1 + Math.floor(q * 22); ctx.globalAlpha = (1 - q / 0.22) * 0.8; for (const m of [-1, 1]) R(ctx, x + i + m * r, y + 11, 2, 1, '#d6ecfa'); R(ctx, x + i - r + 2, y + 12, Math.max(1, r * 2 - 2), 1, '#d6ecfa'); } } // and a drip, now and then
      ctx.globalAlpha = 1;
    }

    // the golem has gone and sat by itself, over at the edge of the hill
    show('golem', 0); lit('golem', 0, 0.45); { const x = x0 + PLACE.golem[0], y = y0 + PLACE.golem[1] - 29, k = 0.55 + 0.45 * Math.sin(T / 1500), n = 0.35 + 0.65 * warm; light(x, y, 10, '#ff4a3c', (0.35 + k * 0.4) * n); light(x, y + 13, 12, '#e83a3c', (0.18 + k * 0.25) * n); for (const i of [-2, 1]) R(ctx, x + i, y, 2, 1, k > 0.5 ? '#ff8a70' : '#ff5a48'); }
    // and Winkel is next to it, writing down what it does, which is nothing
    { const f = still ? 0 : T % 12000 > 9600 ? 2 : Math.floor(T / 240) & 1, way = PLACE.golem[0] < PLACE.winkel[0] ? -1 : 1; show('winkel', f, way); lit('winkel', f, 0.6, way); }

    // the tree, and who lives in it today
    const sway = still ? 0 : Math.round(Math.sin(T / 2600) * (B.w && B.w.kind !== 'snow' ? 1.6 : 0.8)), tx = treeAt(L), ty = y0 - 120;
    ctx.drawImage(fig(B, 'crown', B.snow ? 1 : 0), tx - 47 + sway, ty);
    const flick = (n) => (!still && Math.floor(T / 260 + n * 7) % 11 < 2 ? 1 : 0), sq = (n, x, y, turn) => { const c = fig(B, 'squirrel', n * 2 + flick(n)); if (turn) { ctx.save(); ctx.translate(x + 12, y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); } else ctx.drawImage(c, x, y); };
    sq(0, tx - 17, y0 - 58); sq(1, tx - 31, y0 - 61, true);

    show('pack', 0); lit('pack', 0, L.tall ? 0.6 : 0.15);
    // Alistrassa. The light is hers: a lamp to cut by, and a rune going into the glass
    const a = T % 14000, gaze = !still && a > 9400, cut = gaze ? 2 : Math.floor(T / 420) & 1; show('alistrassa', cut); lit('alistrassa', cut, 0.25);
    { const x = x0 + PLACE.alistrassa[0] + 15, y = y0 - 28 + (gaze ? 5 : 0); if (warm > 0.2) light(x, y + 4, 30, '#ffb860', warm * 0.55); light(x, y, 9, '#7ce4ff', 0.5 + 0.3 * Math.sin(T / 500)); if (!gaze && !still) for (let i = 0; i < 3; i++) { const k = wrap(T / 420 + i / 3, 1); ctx.globalAlpha = 1 - k; R(ctx, Math.round(x + (rnd2(i, Math.floor(T / 420 + i / 3)) - 0.3) * 12 * k), Math.round(y - 2 + k * k * 9 - k * 4), 1, 1, i ? '#fff0b0' : '#a8f0ff'); } ctx.globalAlpha = 1; }

    show('ruck', 0); lit('ruck', 0, 0.45);
    // Lark counts. Two in the tree, two on the grass having words, and one on Pudge
    const say = Math.floor((T % 9000) / 1000), bald = say === 4, turned = say > 1 && say < 5, up = still ? 0 : Math.round(Math.sin(T / 560) * 2), arm = say < 2 ? 0 : say < 4 ? 2 : bald ? 0 : 3, f = arm + (!still && Math.floor(T / 90) & 1 ? 4 : 0), lx = x0 + PLACE.lark[0] + roam, ly = y0 - 9 + up;
    light(lx, ly - 26, 24, '#9a5ce0', 0.3 + warm * 0.3);
    if (turned) { ctx.save(); ctx.translate(lx + FX, ly - FY); ctx.scale(-1, 1); ctx.drawImage(fig(B, 'lark', f), 0, 0); ctx.restore(); } else ctx.drawImage(fig(B, 'lark', f), lx - FX, ly - FY);
    lit('lark', f, 0.35, turned ? -1 : 1, roam, up - 9 - PLACE.lark[1]);

    // Pudge, by the fire. He looks about him, and once up, at what is on his head
    { const at = still ? null : [[1500, 3300, 3], [5200, 6900, 4], [8600, 10400, 2], [12500, 15400, 2], [18200, 20600, 3]].find(([a, b]) => p >= a && p < b), hand = still ? 0 : p < 12800 ? 0 : p < 13250 ? 1 : p < 13750 ? 2 : p < 14400 ? 3 : 0, f = hand * 8 + (at ? at[2] : !still && T % 4700 < 140 ? 1 : 0);
      show('pile', 0); lit('pile', 0, 0.8); show('pudge', f); lit('pudge', f, 1); beside('pudge'); sq(4, x0 + PLACE.pudge[0] - 6, y0 + PLACE.pudge[1] - 59 - (!still && p >= 12800 && p < 12920 ? 2 : !still && p >= 13750 && p < 13900 ? 3 : 0)); } // which has to hold on

    // Yes and No, having words on the grass between the fire and Bob
    { const x = x0 + (L.tall ? 43 : Math.round((PLACE.fire[0] + PLACE.bob[0]) / 2) - 13), y = y0 - (L.tall ? 12 : 14); sq(2, x, y + (still ? 0 : Math.floor(T / 180) % 9 === 0 ? -1 : 0), true); sq(3, x + 13, y + 1 + (still ? 0 : Math.floor(T / 180) % 9 === 5 ? -1 : 0)); }

    // the fire, in the middle of them. It lights itself, so only the hearth takes the light of the hour
    const [fx, fy] = [x0 + PLACE.fire[0], y0 + PLACE.fire[1]], blaze = still ? 0 : Math.floor(T / 120) % 6 + (high > 0.25 ? 6 : 0); show('fire', 0);
    if (!still) for (let i = 0; i < 5; i++) { const k = wrap(T / 11000 + i / 5, 1), q = 1.6 + k * 3.4; ctx.globalAlpha = (1 - k) * Math.min(1, k * 6) * 0.3; blob(ctx, Math.round(fx + k * k * 9 + Math.sin(k * 5 + i) * 2), Math.round(fy - 24 - k * 34), q, q * 0.85, () => mix('#efe6ee', B.mul, 0.4)); } ctx.globalAlpha = 1;
    ctx.drawImage(once('blaze' + blaze, () => flames(blaze)), fx - 14, fy - 34);
    if (!still) for (let i = 0; i < 7; i++) { const b = T / 1700 + rnd2(i, 51), n = Math.floor(b), k = b - n; ctx.globalAlpha = 1 - k; R(ctx, Math.round(fx + (rnd2(i, n) - 0.5) * 12 + Math.sin(k * 7 + i) * 3), Math.round(fy - 14 - k * 32), 1, 1, k < 0.5 ? '#ffd87c' : '#ff8a48'); } ctx.globalAlpha = 1;
    if (p >= 13750 && fed < 0) { const k = 1 + fed / 400, x = x0 + PLACE.pudge[0] + 33; ctx.drawImage(fig(B, 'billet'), Math.round(x + (fx - x) * k) - FX, Math.round(y0 + PLACE.pudge[1] - 28 + (fy - 8 - y0 - PLACE.pudge[1] + 28) * k * k - Math.sin(k * Math.PI) * 7) - FY + 4); } // on it goes
    if (!still && fed > 0 && fed < 1500) for (let i = 0; i < 20; i++) { const k = fed / (800 + rnd2(i, 71) * 700); if (k < 1) { ctx.globalAlpha = 1 - k; R(ctx, Math.round(fx + (rnd2(i, 72) - 0.5) * (10 + k * 40)), Math.round(fy - 10 - Math.sin(k * 1.9) * (16 + rnd2(i, 73) * 32)), 1, 1, i % 3 ? '#ffd87c' : '#fff4c8'); } } ctx.globalAlpha = 1;

    // Bob drops ash. Every 43 seconds, and first at 15, he stands up straight, puts his hands together, and looks up
    const b = still ? 13000 : (T + 28000) % 43000, bf = b < 13000 ? (b < 500 || b > 12500 ? 1 : b < 1500 || b > 11600 ? 2 : 3) : 0, bx = x0 + PLACE.bob[0], by = y0 + PLACE.bob[1]; show('bob', bf); lit('bob', bf, 1); beside('bob');
    if (!still) { for (let i = 0; i < 9; i++) { const k = wrap(T / 5200 + rnd2(i, 31), 1), n = Math.floor(T / 5200 + rnd2(i, 31)), high = bf > 1 ? 56 : 26; ctx.globalAlpha = (1 - k) * 0.8; R(ctx, Math.round(bx + (rnd2(i, n) - 0.5) * 34 + k * 9 + Math.sin(k * 9 + i) * 2), Math.round(by - high + k * high * (0.6 + rnd2(n, i) * 0.4)), 1, 1, mix(i % 3 ? '#b8b2b4' : '#6a6670', B.near, 0.35)); } ctx.globalAlpha = 1; }
    { const q = T / 900, x = Math.round(bx + Math.cos(q) * 19), y = Math.round(by - (bf > 1 ? 66 : 38) + Math.sin(q * 1.7) * 6), o = !still && Math.floor(T / 100) & 1, c = mix('#f6ecd0', B.near, 0.3); R(ctx, x, y, 1, 2, '#8a7660'); if (o) { R(ctx, x - 2, y - 1, 2, 2, c); R(ctx, x + 1, y - 1, 2, 2, c); } else { R(ctx, x - 2, y + 1, 2, 1, c); R(ctx, x + 1, y + 1, 2, 1, c); } } // the moth is out of its cage

    // Iter. Now and then she turns her hand over, and things come up out of the ground, and breathe out, and go back
    { const C = 20000, q = still ? 9000 : (T + 3000) % C, n = Math.floor((T + 3000) / C), hand = q < 4300 || q > 13200 ? 0 : q < 4520 || q > 12980 ? 1 : 2, turn = !still && q > 15500 && q < 18700 ? Math.floor((q - 15500) / 200) & 3 : 0, f = hand * 4 + turn, ix = x0 + PLACE.iter[0], iy = y0 + PLACE.iter[1];
      const come = (from, to) => clamp(Math.min((q - from) / 260, (to - q) / 260), 0, 4), glow = clamp(Math.min((q - 4300) / 1500, (13600 - q) / 1500), 0, 1);
      show('iter', f); lit('iter', f, 0.45);
      if (glow > 0) { light(ix, iy - 44, 22, '#8fe8c0', glow * (0.16 + warm * 0.42)); light(ix, iy, 30, '#7fd8b8', glow * (0.06 + warm * 0.26)); } // her head does this when she tells it to
      const up = [[-20, 1, 1, 4], [19, 1, 0, 4], [-13, 4, 0, 2], [13, 5, 2, 2], [-5, 6, 2, 2], [6, 6, 1, 4]].map(([x, y, kind, most], i) => [x, y, kind, 1700 + i * 430, 13800 + i * 260, 6000 + i * 520, most]); if (hand === 2) up.push([-17, -27, 0, 4700, 12900, 7200, 2]); // and one in her hand
      for (const [x, y, kind, from, to, , most] of up) { const k = Math.min(most, Math.ceil(come(from, to))); if (k > 0) ctx.drawImage(fig(B, 'shroom', kind * 4 + (k > 3 ? 2 : k === 3 ? 3 : k - 1)), ix + x - FX, iy + y - FY); }
      for (const [x, y, kind, , , puff] of up) for (const again of [0, 3400]) for (let i = 0; i < 6; i++) { const k = (q - puff - again - i * 60) / (2600 + rnd2(i, x + 90) * 1400); if (k <= 0 || k >= 1) continue; ctx.globalAlpha = Math.min(1, (1 - k) * 1.5) * (0.65 + warm * 0.35); R(ctx, Math.round(ix + x + (rnd2(i + n, x + 60) - 0.6) * 26 * k + Math.sin(k * 6 + i) * 2), Math.round(iy + y - 8 - (1 - (1 - k) ** 2) * (16 + rnd2(i, x + 70) * 22)), 1, 1, ['#ffc0d0', '#d8c0ff', '#fff0b0'][kind]); } ctx.globalAlpha = 1; }
    if (!still) for (const [i, d] of [[-15, 0], [3, 0.4], [19, 0.7]]) { const k = wrap(T / 2600 + d, 1); if (k < 0.5) R(ctx, x0 + PLACE.iter[0] + 5 + i, y0 + PLACE.iter[1] - 45 + Math.round((k * 2) ** 2 * 40), 1, 2, mix('#8a80b8', B.near, 0.4)); } // it has not rained

    light(fx, fy - 14, 84, '#ff8a3c', (0.1 + warm * 0.4) * burn); light(fx, fy - 12, 30, '#ffc060', (0.14 + warm * 0.4) * burn);
  }

  // ============================================================= the frame
  const made = new Map(), once = (key, fn) => { if (!made.has(key)) made.set(key, fn()); return made.get(key); };
  let baked = [], madeFor = '';   // the last two, because the picture is always on its way from one to the next
  /** Everything that only changes with the hour, the weather, the save or the size of the screen. */
  function bake(VW, VH, hour, wx, bridged) {
    const h = Math.round(hour * 6) / 6, kind = wx && wx.kind || '', amt = wx ? Math.round((wx.amount == null ? 0.6 : wx.amount) * 5) / 5 : 0, key = [VW, VH, h, kind, amt, bridged].join('/');
    const had = baked.find((b) => b.key === key); if (had) return had;
    const w = kind ? { kind, amount: amt } : null, snow = kind === 'snow' && amt > 0.25, L = layout(VW, VH), wide = Math.max(560, 2 * Math.max(L.city, VW - L.city) + 60), deep = Math.max(116, L.brow - L.hy + HOR + 16), hv = heavy(w);
    if (made.size > 40 && madeFor !== `${VW}/${VH}`) made.clear(); madeFor = `${VW}/${VH}`; // only for a new size: painting the city again takes a fifth of a second
    const far = once(`far${wide}${snow}`, () => paintFar(wide, snow)), city = once(`city${wide}/${deep}${bridged}${snow}`, () => paintCity(wide, deep, bridged, snow)), hill = once(`hill${VW}/${VH}${snow}`, () => paintHill(VW, VH, L, snow));
    const mul = lit(h, w), ink = skyInks(h, w), low = clamp(1 - Math.abs(h - 18.5) / 1.7, 0, 1) * (1 - hv), lamps = clamp(Math.max(lampsAt(h), hv * 0.4 - 0.1), 0, 1);
    const near = mix(mul, '#5a4a8c', low * 0.42);
    const glow = cvs(wide, deep), g = glow.getContext('2d'), soft = cvs(wide, deep), sg = soft.getContext('2d');
    for (const l of city.live.lit) if (lamps > 0.05 + l.when * 0.85) { const late = h > 23 || h < 5 ? rnd2(l.x, l.y) < 0.42 : false; if (late) continue; R(g, l.x, l.y, l.w, l.h, l.col); if (rnd2(l.y, l.x) < 0.5 || l.w > 1) { sg.globalAlpha = 0.16; R(sg, l.x - 1, l.y - 1, l.w + 2, l.h + 2, l.col); } }
    const night = lamps * (1 - 0.4 * hv);
    if (night > 0.1) { sg.globalAlpha = night; for (const [name, q, col, a] of [['The Well', 58, '#e0508c', 0.3], ['General Market', 40, '#d08838', 0.26], ['Castle', 44, '#d09050', 0.2], ['College of Mages', 46, '#7a70e0', 0.28], ['Train Station', 34, '#c09048', 0.26]]) { const [x, y] = spot(...at(name)); sg.globalCompositeOperation = 'lighter'; sg.drawImage(bloom(q, col, a), Math.round(city.mid + x - q), Math.round(y - 8 - q)); } }
    const B = { key, h, L, w, snow, low, lamps, night, ink, mul, near, city, lit: glow, soft, sky: paintSky(VW, L.hy, h, w), far: bathe(far, mul, ink[2], 0.3 + low * 0.18 + hv * 0.4), town: bathe(city.c, mul, ink[2], 0.03 + low * 0.05 + hv * 0.18, null, [HOR, 46, 0.34 + low * 0.18 + hv * 0.3]), hill: bathe(hill, near, ink[1], hv * 0.06, { k: low * 0.5, col: '#ffb878' }), figs: new Map(), rim: { k: low * 0.75, col: '#ffbe80' } };
    B.clouds = dyed(h, ink, low, hv);
    baked = [B, ...baked].slice(0, 2);
    return B;
  }

  function paintMoon(ctx, x, y, phase, k) {
    const q = 7.4;
    ctx.globalAlpha = k * (phase === 0 ? 0.35 : 0.9); ctx.globalCompositeOperation = 'lighter'; { const n = phase === 2 ? 44 : 28; ctx.drawImage(once('ring' + phase, () => bloom(n, '#8f9ae8', 0.5)), x - n, y - n); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
    blob(ctx, x, y, q, q, (i, j) => {
      const u = (i - x) / q, v = (j - y) / q, edge = Math.sqrt(Math.max(0, 1 - v * v)) * 0.28, on = phase === 2 || (phase === 1 && u > edge - 0.12) || (phase === 3 && u < 0.12 - edge);
      if (!on) return phase === 0 && u * u + v * v > 0.78 ? '#6f74b0' : '#2b3170';
      return (u + 0.35) ** 2 + (v + 0.2) ** 2 < 0.07 || (u - 0.3) ** 2 + (v - 0.35) ** 2 < 0.05 || (u - 0.25) ** 2 + (v + 0.45) ** 2 < 0.025 ? '#dcd6c4' : u + v > 0.75 ? '#e8e0c8' : '#fdf6d8';
    });
    ctx.globalAlpha = 1;
  }

  // While somebody looks at it, the day goes on: from the hour it is given, an hour every twelve seconds, round and round.
  const PACE = 8000, day = { from: null, last: 0, gone: 0, hour: 19.4 };
  function later(hour, t) {
    const dt = t - day.last; if (day.from !== hour || dt < 0 || dt > 3000) { day.from = hour; day.gone = 0; } else day.gone += dt; // a different save, or somebody has been away
    day.last = t; return wrap(hour + day.gone / PACE, 24);
  }
  let over = null;
  /**
   * The whole picture. t in milliseconds. The colours are baked every ten minutes of the hill's own time, and it is
   * always part of the way from one of those to the next; what moves across the sky goes by the exact hour.
   * For a cut scene, `held` keeps it at one hour while everything still moves, and `empty` leaves out the hill, and whoever is on it.
   */
  function draw(ctx, t, v) {
    settle(); const { VW, VH, still } = v, set = v.hour == null ? 19.4 : wrap(v.hour, 24), wx = v.weather || null, at = (h) => bake(VW, VH, h, wx, !!v.bridged);
    if (still || v.held) { if (!v.held) day.hour = set; return paint(ctx, t, v, at(set), set); }
    const hour = day.hour = later(set, t), step = Math.floor(hour * 6), k = hour * 6 - step;
    paint(ctx, t, v, at(step / 6), hour);
    if (k < 0.02) return;
    if (!over || over.width !== VW || over.height !== VH) over = cvs(VW, VH);
    paint(over.getContext('2d'), t, v, at(((step + 1) % 144) / 6), hour);
    ctx.globalAlpha = k; ctx.drawImage(over, 0, 0); ctx.globalAlpha = 1;
  }
  function paint(ctx, t, v, B, h) {
    const { VW, VH, moon, still } = v, { L, low, city } = B, T = still ? 4000 : t;
    const hv = heavy(B.w), dark = clamp(Math.max((h - 19.2) / 1.6, (5.6 - h) / 1.2), 0, 1);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';

    // sky
    ctx.drawImage(B.sky, 0, 0); if (VH > B.sky.height) R(ctx, 0, B.sky.height, VW, VH - B.sky.height, B.ink[2]);
    if (dark > 0 && hv < 0.8) for (let i = 0; i < Math.round((VW * L.hy) / 260); i++) { const x = Math.floor(rnd2(i, 1) * VW), y = Math.floor(rnd2(i, 2) ** 1.3 * (L.hy - 6)), tw = still ? 1 : 0.7 + 0.3 * Math.sin(T / 700 + i * 2.4); ctx.globalAlpha = dark * (1 - hv) * tw * (0.35 + rnd2(i, 3) * 0.65); R(ctx, x, y, 1, 1, i % 7 ? '#dfe6ff' : '#ffe9c8'); if (i % 23 === 0) { ctx.globalAlpha *= 0.45; R(ctx, x - 1, y, 3, 1, '#dfe6ff'); R(ctx, x, y - 1, 1, 3, '#dfe6ff'); } }
    ctx.globalAlpha = 1;
    const sx = Math.round(L.city + 30); // the sun comes down over the mountains
    if (h > 14.5 && h < 19.6 && hv < 0.75) {
      const y = Math.round(L.hy - (19 - h) * L.hy * 0.3 - 5), a = (1 - hv / 0.75) * clamp(Math.min((h - 14.5) / 0.8, (19.6 - h) / 0.5), 0, 1);
      ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; const halo = once('halo' + (low > 0.3), () => bloom(96, low > 0.3 ? '#ff8a48' : '#ffe0a0', 0.62)); ctx.drawImage(halo, sx - 96, y - 96); ctx.globalCompositeOperation = 'source-over';
      blob(ctx, sx, y, 8.5, 8.5, (i, j) => (low > 0.35 ? (j > y + 3 ? '#ff9a50' : j > y - 3 ? '#ffb85c' : '#ffd87c') : '#fff6c8')); ctx.globalAlpha = 1;
    }
    const nightly = clamp(Math.max((h - 18.6) / 0.9, (6.8 - h) / 1), 0, 1), along = wrap(h - 18.6, 24) / 12.2;
    if (nightly > 0 && hv < 0.85) paintMoon(ctx, Math.round(VW * (L.tall ? 0.76 : 0.9) - along * VW * (L.tall ? 0.4 : 0.3)), Math.round(L.hy * (0.34 - 0.14 * Math.sin(along * Math.PI))), moon && moon.phase != null ? moon.phase : 2, nightly * (1 - hv));
    const nc = Math.round((L.tall ? 3 : 4) + hv * 7);
    for (let i = 0; i < nc; i++) { const c = B.clouds[i % 6], x = Math.round(wrap(rnd2(i, 9) * 900 + 12, VW + 140) - 100), y = Math.round(L.hy * (0.06 + rnd2(i, 14) * 0.62) - 4); ctx.globalAlpha = 0.78 + hv * 0.2; ctx.drawImage(c, x, y); }
    ctx.globalAlpha = 1;

    // mountains and the sea, then the city
    ctx.drawImage(B.far, L.city - B.far.width / 2, L.hy - 40);
    const cx = L.city - city.mid, cy = L.hy - HOR + 1, on = (x) => x > -8 && x < VW + 8;
    ctx.drawImage(B.town, cx, cy);
    const live = city.live;
    if (!still) { // the river, the Falls
      const wet = live.wet; if (wet.length) for (let i = Math.min(46, wet.length >> 5); i--;) { const n = Math.floor(T / 420 + rnd2(i, 6) * 50), q = Math.floor(rnd2(i, n) * (wet.length / 2)) * 2, x = cx + wet[q]; if (on(x)) { ctx.globalAlpha = 0.6; R(ctx, x, cy + wet[q + 1], 2, 1, low > 0.3 ? '#ffd9a0' : dark > 0.5 ? '#a8b8f0' : '#e6f8ff'); } }
    }
    if (live.falls) { const [x, y, w, foot] = live.falls; for (let n = 0; n < live.fall.length; n += 2) { const i = live.fall[n], j = live.fall[n + 1], k = rnd2(i, Math.floor(j - T / 70 + i * 3)); if (k > 0.55) { ctx.globalAlpha = 0.7; R(ctx, cx + x + i, cy + j, 1, 1, k > 0.8 ? '#ffffff' : '#7ec4e4'); } } for (let i = 0; i < 6; i++) { const k = wrap(T / 1600 + i / 6, 1); ctx.globalAlpha = (1 - k) * 0.4 * (1 - dark * 0.5); blob(ctx, cx + x + 2 + Math.round((rnd2(i, 5) - 0.5) * 12 * (0.5 + k)), cy + foot + 1 - Math.round(k * 5), 1.6 + k * 2, 1.2 + k, () => '#f4fbff'); } }
    ctx.globalAlpha = 1;

    // lights
    ctx.globalCompositeOperation = 'lighter'; if (B.lamps > 0.05) ctx.drawImage(B.soft, cx, cy); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(B.lit, cx, cy);
    if (live.lit2 && B.lamps > 0.2) R(ctx, cx + live.lit2[0], cy + live.lit2[1], live.lit2[2], 1, '#9ad0ff');
    if (!still && B.lamps > 0.5) { const l = live.lit, n = Math.floor(T / 900); for (let i = 0; i < 9; i++) { const q = l[Math.floor(rnd2(i, n + i * 13) * l.length)]; if (q && on(cx + q.x)) { ctx.globalAlpha = 0.6; R(ctx, cx + q.x, cy + q.y, q.w, q.h, '#3b3666'); } } ctx.globalAlpha = 1; }
    if (live.fire) { const [x, y] = live.fire, f = Math.floor(T / 130) % 4; R(ctx, cx + x - 1, cy + y, 3, 2, '#ff8a3c'); R(ctx, cx + x - (f & 1), cy + y - 1, 2, 2, '#ffd27a'); if (f === 2) R(ctx, cx + x, cy + y - 3, 1, 2, '#ffb050'); }
    if (live.books) for (let i = 0; i < 5; i++) { const a = T / (2300 + i * 400) + i * 1.3, x = cx + live.books[0] + Math.round(Math.cos(a) * (12 + i * 3)), y = cy + live.books[1] - i * 3 + Math.round(Math.sin(a * 1.6) * 4); R(ctx, x, y, 2, 1, mix(['#fff6e0', '#f0a0a0', '#a8d8f0'][i % 3], B.mul, 0.35)); if (Math.floor(T / 200 + i) & 1) R(ctx, x + (i & 1 ? 2 : -1), y - 1, 1, 1, '#ffffff'); } // anything that can fly, flies
    { const pale = mix(mix('#fffaf6', B.mul, 0.32), B.ink[2], 0.12), grey = mix(mix('#a9a3ba', B.mul, 0.42), B.ink[1], 0.2), lean = B.w ? (B.w.kind === 'snow' ? 7 : 15) : 6; // chimneys: a puff leaves small and thick, and is wide and thin by the time it goes
      for (const s of live.smoke) if (on(cx + s.x)) for (let i = 0; i < 6; i++) { const k = wrap(T / (12800 + s.seed * 5200) + i / 6 + s.seed * 3.7, 1), q = 1.1 + k * 2.6, x = cx + s.x + Math.round(k * k * lean + Math.sin(k * 5 + s.seed * 9) * 1.2), y = cy + s.y - Math.round(k * 17); ctx.globalAlpha = (1 - k) ** 0.7 * 0.92; blob(ctx, x, y, q, q * 0.85, (a, b) => (a + b <= x + y ? pale : grey)); } }
    ctx.globalAlpha = 1;

    // a train of stone basins, floating a little off its line, from the Station to the Depot
    const rail = live.rail, len = rail.length; if (len > 60) for (let i = 0; i < 7; i++) { const p = still ? len * 0.42 + i * 10 : wrap(T / 62, len + 260) - 90 + i * 10, r0 = rail[Math.round(len - 1 - p)]; if (!r0 || p < 0 || p > len - 1) continue; const x = cx + city.mid + r0[0], y = cy + r0[1] - 5 - (Math.floor(T / 600 + i * 0.7) & 1); const C = ['#6b6f8c', '#9a9fb8', '#cfd2de'].map((k) => mix(k, mix(k, B.mul, 0.55), 1)); R(ctx, x - 4, y, 9, 4, C[1]); R(ctx, x - 4, y, 9, 1, C[2]); R(ctx, x - 3, y + 3, 7, 1, C[0]); R(ctx, x - 3, y - 1, 7, 1, ['#e8c65c', '#7cb858', '#d8784c', '#e8d8b0'][i % 4]); ctx.globalAlpha = 0.5 + 0.5 * B.lamps; R(ctx, x - 3, y + 4, 7, 1, '#6fb4ff'); ctx.globalAlpha = 1; }
    ctx.globalAlpha = clamp(Math.min((h - 5.5) * 2, (20 - h) * 2), 0, 1);
    if (h > 5.5 && h < 20 && hv < 0.7) for (let i = 0; i < 7; i++) { const a = T / 1000, x = Math.round(wrap(a * 5 + (i < 4 ? i * 9 : 170 + i * 11), VW + 160) - 80), y = Math.round(L.hy * 0.55 + (i < 4 ? Math.abs(i - 1.5) * 5 : i * 3) + Math.sin(a / 2 + i) * 3), up = !still && Math.floor(a * 5 + i * 1.7) % 4 < 2, c = mix('#3b3560', B.ink[1], 0.25); R(ctx, x, y, 1, 1, c); R(ctx, x - 2, y + (up ? -1 : 0), 2, 1, c); R(ctx, x + 1, y + (up ? -1 : 0), 2, 1, c); }

    // the hilltop
    ctx.globalAlpha = 1; if (!v.empty) { ctx.drawImage(B.hill, -20, L.brow - 26); party(ctx, T, v, B, still); }
    if (!still && B.w) fall(ctx, T, B.w, VW, VH, 0);
  }

  /** The hour it is showing now, 0 to 24. */
  const hour = () => day.hour;

  // The same sky, for sky.js.
  return { draw, clear, layout, hour, brushes: { skyInks, heavy, paintSky, dyed, lit, bathe, bloom, paintMoon, once } };
})();
