/*
 * The picture on the travel screen: the sky, from when you set out to when you
 * get there. The sun goes over from left to right and sets, the moon comes up
 * after it in tonight's phase, and the weather is whatever it was on the way.
 * It is painted with the landing screen's own sky, clouds and moon.
 *
 * On the way down to the Heart, and all through it, there's no sky. There it is a
 * candle in a cave, which burns down as the hours go, one candle to twelve hours.
 *
 *   QT_SKY.play(canvas, { from, to, ms, moon, town, still, tell })
 *       from, to   hours on the game's clock. It can run backwards, which is how a cut scene begins
 *       ms         how long to take over it
 *       moon       (clock) => the phase of that night's moon, 0 to 3
 *       town       true for a way that never leaves the City: roofs, not fields
 *       deep       true underground: the candle
 *       still      show only when you arrive, with nothing moving
 *       tell       (clock), called as it goes, so the words can keep up
 *     gives back a function that stops it.
 *   QT_SKY.sun(hour), QT_SKY.moon(hour)   how far along its way it is, 0 to 1, or null when it is down
 */
window.QT_SKY = (() => {
  const { R, blob, rngFrom, hash } = window.QT_ART, { mix, cvs, rnd2, fall, lampsAt } = window.QT_ART.kit, B = window.QT_LANDING.brushes, WX = window.QT_WEATHER;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (v, n) => ((v % n) + n) % n;
  const PX = 3;                                   // screen pixels to one of these
  const RISE = 6, SET = 19.6, UP = 18.7, DOWN = 6.7; // the sun's hours, and the moon's
  const LOW = 0.05;                               // each is drawn this much before it is up and after it is down, behind the hills
  const part = (k) => (k < -LOW || k > 1 + LOW ? null : k);
  const sun = (hour) => part((hour - RISE) / (SET - RISE));
  const moon = (hour) => part((wrap(hour - UP + 2, 24) - 2) / (DOWN + 24 - UP));

  // ============================================================= the ground
  const tree = (g, x, y, q, snow) => { R(g, x, y - 2, 1, 3, '#6a4a3a'); blob(g, x + 0.5, y - 2 - q, q, q * 1.1, (i, j) => (i + j < x + y - 3 - q ? (snow ? '#ffffff' : '#8cc46c') : j > y - 2 - q * 0.5 ? '#3f7a50' : snow ? '#d5e2ee' : '#5fa05c')); };
  function house(g, x, y, w, h, wall, roof, lit, snow) {
    const peak = Math.ceil(w / 2);
    R(g, x, y - h, w, h, wall); R(g, x + w - 2, y - h, 2, h, mix(wall, '#3b3560', 0.28));
    R(g, x + w - 4, y - h - peak, 2, peak, '#8a5a50');
    for (let j = 0; j < peak; j++) R(g, x + j - 1, y - h - j - 1, w - 2 * j + 2, 1, snow && j > 0 ? '#f2f6fc' : j ? roof : mix(roof, '#3b3560', 0.35));
    for (let j = y - h + 2; j < y - 3; j += 5) for (let i = x + 2; i < x + w - 3; i += 4) { R(g, i, j, 2, 2, '#4c5478'); lit.push([i, j]); }
  }
  /** Fields, or roofs, in daylight. The rows with nothing painted in them are left clear, for the sky. */
  function ground(W, H, town, snow) {
    const c = cvs(W, H), g = c.getContext('2d'), lit = [], r = rngFrom(hash(town ? 'roofs' : 'fields')), tall = Math.round(H * 0.3);
    const line = (base, a, b, s) => (x) => Math.round(H - tall * base - Math.sin(x / a + s) * tall * 0.13 - Math.sin(x / b + s * 2) * tall * 0.06);
    const band = (top, fill, edge) => { for (let x = 0; x < W; x++) { const y = top(x); R(g, x, y, 1, H - y, fill); R(g, x, y, 1, 1, edge); } };
    band(line(0.92, 37, 15, 1), snow ? '#c3d0e4' : '#86a9b6', snow ? '#e4ecf6' : '#9cbcc4');
    const mid = line(0.62, 44, 21, 3);
    band(mid, snow ? '#dfe8f2' : '#7fb96a', snow ? '#ffffff' : '#a2d27e');
    if (town) {
      const walls = ['#f4e2c8', '#f2c6cf', '#e8d3a6', '#c9d8e6', '#f0b9a0', '#d9cbe6'], roofs = ['#c2545a', '#5b7fa8', '#8a5fa0', '#c98046', '#4f8f86'];
      for (const [y, small] of [[H - Math.round(tall * 0.34), 1], [H - 3, 0]]) for (let x = -4 - Math.floor(r() * 6); x < W;) { const w = (small ? 8 : 12) + Math.floor(r() * 6), h = (small ? 6 : 8) + Math.floor(r() * (small ? 5 : 7)); house(g, x, y, w, h, walls[Math.floor(r() * 6)], roofs[Math.floor(r() * 5)], lit, snow); x += w + (r() < 0.25 ? 5 : 1); }
      R(g, 0, H - 3, W, 3, snow ? '#eef3fa' : '#a99aa6');
    } else {
      for (let i = 0; i < W / 7; i++) { const x = Math.floor(r() * W); if (r() < 0.6) tree(g, x, mid(x) + 1, 2 + r() * 1.6, snow); }
      { const x = Math.round(W * 0.71), y = mid(x + 6) + 3; house(g, x, y, 13, 6, '#f4e2c8', '#c2545a', lit, snow); tree(g, x - 5, y, 3.6, snow); tree(g, x + 17, y, 3, snow); }
      const near = line(0.26, 61, 27, 5);
      band(near, snow ? '#f2f6fc' : '#62a457', snow ? '#ffffff' : '#8cc76c');
      for (let x = 2; x < W; x += 9) { const y = near(x); R(g, x, y - 4, 1, 5, '#8a6448'); if (x + 9 < W) for (let i = 1; i < 9; i++) R(g, x + i, Math.round(y + ((near(x + 9) - y) * i) / 9) - 3, 1, 1, '#a87c58'); } // a fence, along the road
    }
    return { c, lit, tall };
  }

  // ============================================================== the frame
  /** What only changes every five minutes of the clock: the sky's colour, the clouds' and the ground's. */
  function light(W, H, clock, town, had) {
    const step = Math.floor(clock * 12), key = [step, W, H].join('/'); if (had && had.key === key) return had;
    const wx = WX.sky(step / 12), hour = wrap(step / 12, 24), hv = B.heavy(wx), ink = B.skyInks(hour, wx), low = clamp(1 - Math.abs(hour - 18.5) / 1.7, 0, 1) * (1 - hv);
    const snow = !!wx && wx.kind === 'snow' && wx.amount > 0.25, land = B.once(`way${W}/${H}${!!town}${snow}`, () => ground(W, H, town, snow));
    return { key, wx, hour, hv, ink, low, land, sky: B.paintSky(W, H - Math.round(land.tall * 0.6), hour, wx), clouds: B.dyed(hour, ink, low, hv), near: B.bathe(land.c, B.lit(hour, wx), ink[2], 0.04 + low * 0.1 + hv * 0.15) };
  }
  function paint(ctx, W, H, clock, L, o, T) {
    const { hv, low, land } = L, hour = wrap(clock, 24), hy = H - land.tall, dark = clamp(Math.max((hour - 19.2) / 1.6, (5.6 - hour) / 1.2), 0, 1);
    const across = (k) => Math.round(W * (0.07 + 0.86 * k)), over = (k) => Math.round(hy + 6 - Math.sin(k * Math.PI) * (hy - 9)); // both go up from the left and down on the right
    ctx.globalAlpha = 1; ctx.drawImage(L.sky, 0, 0);
    if (dark > 0 && hv < 0.8) for (let i = 0; i < (W * hy) / 170; i++) { ctx.globalAlpha = dark * (1 - hv) * (0.35 + rnd2(i, 3) * 0.65); R(ctx, Math.floor(wrap(rnd2(i, 1) * W + clock * W * 0.03, W)), Math.floor(rnd2(i, 2) * hy), 1, 1, i % 7 ? '#dfe6ff' : '#ffe9c8'); }
    ctx.globalAlpha = 1;
    const m = moon(hour); if (m != null) B.paintMoon(ctx, across(m), over(m), o.moon(clock), clamp(Math.max((hour - 18.6) / 0.9, (6.8 - hour) / 1), 0, 1) * (1 - hv * 0.85));
    const s = sun(hour);
    if (s != null) {
      const x = across(s), y = over(s), down = clamp(1 - Math.sin(clamp(s, 0, 1) * Math.PI) * 2.6, 0, 1), a = 1 - hv * 0.8;
      ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(B.once('waysun' + (down > 0.35), () => (down > 0.35 ? B.bloom(44, '#ff8a48', 0.62) : B.bloom(44, '#ffd890', 0.34))), x - 44, y - 44); ctx.globalCompositeOperation = 'source-over';
      const face = mix('#fff6c8', '#ffb050', down); blob(ctx, x, y, 7.5, 7.5, (i, j) => (j > y + 3 ? mix(face, '#ff8a48', down * 0.6) : face)); ctx.globalAlpha = 1;
    }
    const n = Math.round((W / 80) * (1 + hv * 2.4));
    for (let i = 0; i < n; i++) { ctx.globalAlpha = 0.72 + hv * 0.24; ctx.drawImage(L.clouds[i % 6], Math.round(wrap((i / n + rnd2(i, 9) * 0.2) * (W + 100) + clock * 11, W + 100) - 95), Math.round(hy * (0.02 + rnd2(i, 14) * 0.6) - 3)); } // blown along, the way the hours go
    ctx.globalAlpha = 1; ctx.drawImage(L.near, 0, 0);
    const lamps = clamp(Math.max(lampsAt(hour), hv * 0.4 - 0.1), 0, 1);
    for (const [x, y] of land.lit) if (lamps > 0.1 + rnd2(x, y) * 0.75 && !((hour > 23 || hour < 5) && rnd2(y, x) < 0.6)) R(ctx, x, y, 2, 2, '#ffd98a');
    if (L.wx && !o.still) fall(ctx, T, L.wx, W, H, 0);
  }

  // ========================================================= where there's no sky
  const LASTS = 12; // hours to a candle
  function cave(W, H) {
    const c = cvs(W, H), g = c.getContext('2d'), mid = W / 2, shelf = H - Math.max(6, Math.round(H * 0.14));
    for (let y = 0; y < H; y++) R(g, 0, y, W, 1, mix('#120a16', '#34101c', (y / H) ** 2));
    const teeth = (n, seed, long, col, edge) => { for (let i = 0; i < n; i++) {
      const x = Math.round(((i + rnd2(i, seed)) / n) * W), away = Math.min(1, Math.abs(x - mid) / (W * 0.3)), h = Math.round(H * long * (0.25 + rnd2(i, seed + 1) * 0.75) * (0.35 + 0.65 * away)), w = 2 + h * 0.2, up = rnd2(i, seed + 2) < 0.4;
      for (let j = 0; j < h; j++) { const q = Math.max(0, Math.round(w * (1 - j / h))), y = up ? H - 1 - j : j; R(g, x - q, y, q * 2 + 1, 1, col); R(g, x < mid ? x + q : x - q, y, 1, 1, edge); } // the side towards the light
    } };
    teeth(Math.ceil(W / 11), 3, 0.62, '#241019', '#3a1a24'); teeth(Math.ceil(W / 19), 8, 0.78, '#170b12', '#5a2a2c');
    for (let x = 0; x < W; x++) { const y = shelf + Math.round(Math.sin(x / 13) * 1.2 + Math.abs(x - mid) / (W * 0.16)); R(g, x, y, 1, H - y, '#3a2028'); R(g, x, y, 1, 1, Math.abs(x - mid) < W * 0.24 ? '#a8684c' : '#5e3238'); if (rnd2(x, 5) > 0.8) R(g, x, y + 3, 2, 1, '#2a161e'); }
    return { c, shelf, mid: Math.round(mid) };
  }
  function burning(ctx, W, H, clock, o, T) {
    const { c, shelf, mid } = B.once(`cave${W}/${H}`, () => cave(W, H)), gone = Math.max(0, clock - Math.min(o.from, o.to)) / LASTS, used = Math.floor(gone), tall = Math.min(34, shelf - 14), h = Math.max(2, Math.round(tall * (1 - (gone - used)))), top = shelf - h;
    const flick = o.still ? 0 : Math.sin(T / 90) * 0.5 + Math.sin(T / 37 + 2) * 0.5, lean = Math.round(flick * 0.8);
    ctx.globalAlpha = 1; ctx.drawImage(c, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 + flick * 0.08; ctx.drawImage(B.once('candle', () => B.bloom(70, '#e0702c', 0.5)), mid - 70, top - 75); ctx.globalAlpha = 1; ctx.drawImage(B.once('candle2', () => B.bloom(18, '#ffc870', 0.6)), mid - 18, top - 23); ctx.globalCompositeOperation = 'source-over';
    const wax = (x, y, w, n) => { R(ctx, x, y, w, n, '#ecd9b0'); R(ctx, x, y, 2, n, '#fff3d2'); R(ctx, x + w - 2, y, 2, n, '#c09a78'); };
    for (let i = 0; i < used; i++) { const x = mid - 17 - i * 11; wax(x, shelf - 2, 7, 3); R(ctx, x - 1, shelf, 9, 1, '#d8bf98'); R(ctx, x + 3, shelf - 4, 1, 2, '#2a161e'); } // the ones that have burned out
    wax(mid - 4, top, 8, h + 1); R(ctx, mid - 6, shelf, 12, 1, '#d8bf98'); R(ctx, mid - 4, top, 8, 1, '#fffbe8');
    for (let q = 1; q < LASTS / 2; q++) { const y = shelf - Math.round((tall * q) / (LASTS / 2)); if (y > top + 1) R(ctx, mid - 4, y, 8, 1, '#a83440'); } // a ring for every two hours
    R(ctx, mid + 3, top + 2, 1, Math.min(5, h - 1), '#fff3d2'); R(ctx, mid - 1, top - 2, 1, 2, '#2a161e');
    blob(ctx, mid - 0.5 + lean * 0.4, top - 5, 2.4, 4, () => '#ff9a3c'); blob(ctx, mid - 0.5, top - 4, 1.4, 2.4, () => '#fff0a8'); R(ctx, mid - 1 + lean, top - 10, 1, 2, '#ff8a34');
  }

  function play(canvas, o) {
    const W = Math.max(40, Math.round(canvas.clientWidth / PX)), H = Math.max(20, Math.round(canvas.clientHeight / PX)), ctx = canvas.getContext('2d');
    canvas.width = W; canvas.height = H; ctx.imageSmoothingEnabled = false;
    const began = performance.now(), ease = (k) => k * k * (3 - 2 * k);
    let on = true, L = null;
    const frame = (now) => {
      if (!on) return;
      const k = o.still ? 1 : clamp((now - began - 120) / o.ms, 0, 1), clock = o.from + (o.to - o.from) * ease(k); // a moment to see when you set out
      if (o.deep) burning(ctx, W, H, clock, o, now); else { L = light(W, H, clock, o.town, L); paint(ctx, W, H, clock, L, o, now); }
      o.tell(clock);
      if (!o.still) requestAnimationFrame(frame);
    };
    frame(began);
    return () => { on = false; };
  }
  return { play, sun, moon };
})();
