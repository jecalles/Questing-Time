/*
 * Cut scenes: the clock, and the tricks. scenes.js has the scenes themselves,
 * and engine.js puts one on the screen.
 *
 *   QT_FILM.plan(scene)        works out when everything happens; { dur, beats, cues, cast }
 *   QT_FILM.at(plan, t)        everything as it is `t` seconds in
 *   QT_FILM.tricks(g, now, v)  draws what is not a person: smoke, runes, things in the air
 *
 * A scene is a list of beats, one after another. A beat has a line (`say`), or
 * a length (`for`), and things that happen in it (`do`), each `at` so many
 * seconds after the beat begins. `at()` depends on nothing but the time, so a
 * line can be skipped, a test can look at any moment, and everything still
 * ends up where it should. plan() and at() draw nothing, so that
 * tools/check-film.mjs can run them.
 *
 * What can happen, all with `at`, and `in` for how long it takes:
 *   { go: id, to: [x, y], up }   somebody moves; `up` throws them that many pixels into the air on the way
 *   { face: id, dir }            0 down, 1 right, 2 left, 3 up
 *   { look: id, ...fields }      part of how they look changes: { lie: 1 } puts them on the floor
 *   { lift: id, up }            somebody is picked up, that many pixels, and stays there. 0 puts them down
 *   { exit: id }                 they are not there any more
 *   { throw: what, from, to, up, stay }  a small thing in the air: 'envelope', 'squirrel', 'bomb'
 *   { puff: colour, on: [x, y], size }   a cloud
 *   { rune: [x, y] }             a rune goes off
 *   { rise: art, on: [x, y] }    something comes up through the floor, and stays up
 *   { wreck: [x, y] }            the room turns into what it is `then`, outwards from here
 *   { cam: [x, y], zoom }        look at this
 *   { shake: pixels }  { flash: colour }  { smoke: true }  { fx: sound, v, pitch }  { music: tune }
 *   { now: true }                from here on it is the place as it is today. The smoke clears after it.
 */
window.QT_FILM = (() => {
  const MOST = 60, IN = 0.7, OUT = 0.3; // seconds. Half a minute is about right, and some need longer. Nobody should sit through more than a minute of it. IN and OUT are how long it takes to open and to close
  /** How long a line stays up, in seconds. */
  const hold = (text) => 0.75 + text.length * 0.045;
  const WALK = 5.2; // cells a second, for anybody who is not told how long to take
  const LAST = { throw: 0.4, puff: 0.9, rune: 1.6, rise: 0.5, wreck: 0.6, shake: 0.35, flash: 0.3, smoke: 0.8, cam: 0, lift: 0.3 };

  function plan(scene) {
    const cues = [], beats = [], cast = {};
    let t = IN;
    for (const b of scene.beats) {
      const long = b.for || hold(b.say.text);
      beats.push({ from: t, to: t + long, say: b.say || null });
      for (const c of b.do || []) cues.push({ ...c, at: t + (c.at || 0) });
      t += long;
    }
    cues.sort((a, b) => a.at - b.at);
    const P = { scene, dur: t + OUT, beats, cues, cast };
    for (const [id, c] of Object.entries(scene.cast)) cast[id] = { id, x: c.at[0], y: c.at[1], dir: c.dir || 0, legs: [] };
    for (const c of cues) {
      const kind = Object.keys(LAST).find((k) => c[k] !== undefined);
      if (kind && c.in === undefined) c.in = LAST[kind];
      if (!c.go) continue;
      const a = cast[c.go], from = spot(a, c.at), far = Math.hypot(c.to[0] - from.x, c.to[1] - from.y);
      if (c.in === undefined) c.in = far / WALK;
      a.legs.push({ at: c.at, in: c.in, x0: from.x, y0: from.y, x1: c.to[0], y1: c.to[1], up: c.up || 0, spin: !!c.spin, far });
    }
    const cut = cues.find((c) => c.now);
    P.now = cut ? cut.at : P.dur;
    return P;
  }
  /** Where somebody is. Setting off again before they arrive starts from wherever they had got to. */
  function spot(a, t) {
    let k = null; for (const l of a.legs) if (l.at <= t) k = l;
    if (!k) return { x: a.x, y: a.y, up: 0, leg: null, u: 1 };
    const u = k.in ? Math.min(1, (t - k.at) / k.in) : 1;
    return { x: k.x0 + (k.x1 - k.x0) * u, y: k.y0 + (k.y1 - k.y0) * u, up: 4 * u * (1 - u) * k.up, leg: k, u };
  }

  function at(P, t) {
    const now = { t, people: [], tricks: [], cam: { x: P.scene.cam[0], y: P.scene.cam[1], zoom: 1 }, shake: 0, music: P.scene.music, wreck: null, today: t >= P.now };
    const gone = new Set(), face = {}, look = {}, high = {};
    for (const c of P.cues) {
      if (c.at > t) break;
      const u = c.in ? Math.min(1, (t - c.at) / c.in) : 1;
      if (c.exit) gone.add(c.exit);
      if (c.face) face[c.face] = c;
      if (c.lift) high[c.lift] = (high[c.lift] || 0) + (c.up - (high[c.lift] || 0)) * u;
      if (c.look) { const { look: id, at: when, ...rest } = c; look[id] = { ...look[id], ...rest }; }
      if (c.music) now.music = c.music;
      if (c.wreck) now.wreck = { x: c.wreck[0], y: c.wreck[1], far: ((t - c.at) / c.in) * 9 };
      if (c.cam) { const k = c.in ? u * u * (3 - 2 * u) : 1, was = now.cam; now.cam = { x: was.x + (c.cam[0] - was.x) * k, y: was.y + (c.cam[1] - was.y) * k, zoom: c.zoom || 1 }; }
      if (c.shake && u < 1) now.shake = Math.max(now.shake, c.shake * (1 - u));
      if (c.rise || ((c.throw || c.puff || c.rune || c.flash) && (u < 1 || c.stay)) || c.smoke) now.tricks.push({ ...c, u, t: t - c.at });
    }
    for (const a of Object.values(P.cast)) {
      if (gone.has(a.id)) continue;
      const s = spot(a, t), k = s.leg, going = k && s.u < 1 && k.far > 0.05;
      let dir = a.dir;
      if (k && k.far > 0.05) dir = Math.abs(k.x1 - k.x0) >= Math.abs(k.y1 - k.y0) ? (k.x1 > k.x0 ? 1 : 2) : k.y1 > k.y0 ? 0 : 3;
      if (going && k.spin) dir = [0, 1, 3, 2][Math.floor(t * 12) % 4];
      if (face[a.id] && (!k || face[a.id].at >= k.at)) dir = face[a.id].dir;
      now.people.push({ id: a.id, x: s.x, y: s.y, up: s.up + (high[a.id] || 0), dir, f: going && !k.up ? [1, 0, 2, 0][Math.floor((s.u * k.far) * 2.4) % 4] : 0, look: look[a.id] || null });
    }
    now.beat = P.beats.find((b) => t >= b.from && t < b.to) || null;
    return now;
  }
  /** The cues that go by between two moments, for the ones that make a noise. */
  const between = (P, a, b) => P.cues.filter((c) => c.at > a && c.at <= b);

  // ---------------------------------------------------------------- tricks
  const rnd = (i, n) => { const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s); };
  const SMALL = {
    envelope(R, x, y) { R(x - 5, y - 4, 11, 8, '#5a3a4a'); R(x - 4, y - 3, 9, 6, '#fff6e0'); R(x - 3, y - 2, 2, 1, '#d9c7a4'); R(x + 2, y - 2, 2, 1, '#d9c7a4'); R(x - 1, y - 1, 3, 1, '#d9c7a4'); R(x - 1, y - 1, 3, 3, '#c2303a'); R(x, y, 1, 1, '#ff8a8a'); },
    letter(R, x, y) { R(x - 5, y - 6, 11, 13, '#5a3a4a'); R(x - 4, y - 5, 9, 11, '#fff6e0'); R(x - 2, y, 5, 1, '#c2303a'); },
    squirrel(R, x, y, way, k) {
      const m = (i, j, w, hh, c) => R(way < 0 ? x - i - w + 1 : x + i, y + j, w, hh, c), leg = Math.floor(k * 14) % 2;
      m(-8, -6, 4, 7, '#7a3a26'); m(-7, -7, 3, 7, '#c8703a'); m(-7, -7, 1, 3, '#f0a868'); m(-4, -2, 8, 4, '#7a3a26'); m(-4, -2, 7, 3, '#d8804a'); m(3, -5, 4, 4, '#d8804a'); m(4, -6, 1, 1, '#7a3a26'); m(5, -4, 1, 1, '#241c30'); m(7, -3, 1, 1, '#241c30');
      m(leg ? 3 : 4, 1, 2, 1, '#7a3a26'); m(leg ? -5 : -4, 1, 2, 1, '#7a3a26');
    },
    bomb(R, x, y, way, k) { R(x - 2, y - 2, 5, 5, '#3a2a48'); R(x - 1, y - 3, 3, 7, '#3a2a48'); R(x - 1, y - 1, 1, 1, '#a592d8'); R(x + 1, y - 5, 1, 2, '#c8a878'); if (Math.floor(k * 20) % 2) R(x + 1, y - 6, 2, 2, '#ffd23a'); },
  };
  /** A bank of cloud: [x, y, size, how solid] for each lump. All the dark goes on first and the light last, so that they run together. */
  function bank(g, lumps, [dark, mid, light], shine = 0.55) {
    for (const [k, c, o, a] of [[1, dark, 0, 1], [0.86, mid, -0.07, 1], [0.44, light, -0.3, shine]]) {
      g.fillStyle = c;
      for (const [x, y, q, solid] of lumps) {
        const r = q * k, X = Math.round(x + o * q), Y = Math.round(y + o * q); if (r < 0.7) continue;
        g.globalAlpha = Math.max(0, Math.min(1, solid)) * a;
        for (let j = -Math.round(r); j <= r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); if (w) g.fillRect(X - w, Y + j, w * 2, 1); }
      }
    }
    g.globalAlpha = 1;
  }
  const CLOUD = { grey: ['#5a5068', '#8d86a0', '#c8c2d4'], violet: ['#6a3f8c', '#a06be0', '#dcc0ff'], dust: ['#6e5648', '#a58a72', '#dcc7a8'] };

  /** v: { px, py } turns a cell into a place on the screen, { VW, VH } is how much there is, `still` is for somebody who has asked for less movement. `under` draws only what people stand in front of. */
  function tricks(g, now, v) {
    const R = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, hh); };
    for (const k of now.tricks) {
      if (k.throw) {
        const u = k.u, x = v.px(k.from[0] + (k.to[0] - k.from[0]) * u) + 8, y = v.py(k.from[1] + (k.to[1] - k.from[1]) * u) + 2 - 4 * u * (1 - u) * (k.up || 0);
        SMALL[k.throw]((a, b, w, hh, c) => R(a, b, w, hh, c), Math.round(x), Math.round(y), k.to[0] < k.from[0] ? -1 : 1, k.t);
      }
      if (k.puff) {
        const [x, y] = [v.px(k.on[0]) + 8, v.py(k.on[1]) + 6], size = k.size || 14, n = 13, lumps = [[x, y - k.u * 7, size * 0.5 * (1 - k.u * 0.8), (1 - k.u) * 2.2]];
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd(i, 1), d = size * (0.25 + 0.9 * Math.sqrt(k.u)) * (0.4 + rnd(i, 2) * 0.6); lumps.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - k.u * 7, size * (0.26 + rnd(i, 3) * 0.24) * (1 - k.u * 0.6), (1 - k.u) * 2.2]); }
        bank(g, lumps, CLOUD[k.puff]);
      }
      if (k.rune) {
        // One line that writes itself in red, and then goes off.
        const x = v.px(k.rune[0]) + 8, y = v.py(k.rune[1]) - 30, on = Math.min(1, k.t / 0.35), burst = Math.max(0, (k.t - 0.55) / (k.in - 0.55));
        if (burst > 0) for (const m of [0, 0.22]) { const q = (burst - m) * 74; if (q > 0 && burst < 0.98) { g.globalAlpha = (1 - burst) * 0.9; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.28; R(x + Math.cos(a) * q - 1, y + 14 + Math.sin(a) * q * 0.6 - 1, 3, 3, i & 1 ? '#ff5a4a' : '#ffd0b8'); } g.globalAlpha = 1; } }
        g.globalAlpha = burst > 0 ? Math.max(0, 1 - burst * 1.6) : 1;
        const line = [[-10, 0], [-6, -7], [-3, 5], [1, -8], [4, 4], [7, -3], [10, 0]];
        for (const [w, c] of [[5, '#6a1020'], [3, '#f0303a'], [1, '#ffe0d0']]) for (let i = 0; i < line.length - 1; i++) for (let s = 0; s <= 10; s++) { const q = (i + s / 10) / (line.length - 1); if (q > on) continue; const X = line[i][0] + (line[i + 1][0] - line[i][0]) * (s / 10), Y = line[i][1] + (line[i + 1][1] - line[i][1]) * (s / 10); R(x + X - (w >> 1), y + Y - (w >> 1), w, w, c); }
        g.globalAlpha = 1;
      }
    }
    for (const k of now.tricks) if (k.flash && !v.still) { g.globalAlpha = (1 - k.u) * 0.55; R(0, 0, v.VW, v.VH, k.flash); g.globalAlpha = 1; }
  }
  /** Smoke over everything, spreading from `from`, a place on the screen, and thinning out the same way. `full` is how thick it is: at 1, nothing can be seen through it. */
  function smoke(g, full, t, { VW, VH, still, from }) {
    if (full <= 0) return;
    const step = 21, lumps = [], reach = Math.hypot(Math.max(from[0], VW - from[0]), Math.max(from[1], VH - from[1]));
    for (let j = 0, n = 0; j * step < VH + step; j++) for (let i = 0; i * step < VW + step; i++, n++) {
      const x = (i + rnd(n, 5) * 0.7 - 0.35) * step, y = (j + rnd(n, 6) * 0.7 - 0.35) * step, late = (Math.hypot(x - from[0], y - from[1]) / reach) * 0.42 + rnd(n, 4) * 0.16, u = Math.max(0, Math.min(1, (full - late) / 0.42));
      if (u) lumps.push([x + (still ? 0 : Math.sin(t * 0.9 + n) * 3), y + (still ? 0 : Math.cos(t * 0.7 + n * 2) * 2), step * (0.75 + rnd(n, 7) * 0.55) * (0.35 + 0.65 * u), u * 1.6]);
    }
    if (full >= 1) { g.fillStyle = CLOUD.grey[1]; g.fillRect(0, 0, VW, VH); }
    bank(g, lumps, CLOUD.grey, 0.5 - Math.min(1, full) * 0.36);
  }
  return { MOST, IN, OUT, hold, plan, at, between, tricks, smoke, SMALL, CLOUD };
})();
