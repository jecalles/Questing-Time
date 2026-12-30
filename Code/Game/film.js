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
 * A beat can be named with `mark`, and something that lasts can go on `till` that beat begins, not for so
 * long. A line with no `who` is a caption: nobody says it.
 *
 * What can happen, all with `at`, and `in` for how long it takes:
 *   { go: id, to: [x, y], up }   somebody moves; `up` throws them that many pixels into the air on the way. With `ride`, they are carried, and don't walk
 *   { face: id, dir }            0 down, 1 right, 2 left, 3 up
 *   { look: id, ...fields }      part of how they look changes: { lie: 1 } puts them on the floor
 *   { lift: id, up }            somebody is picked up, that many pixels, and stays there. 0 puts them down
 *   { look: id, sunk: n }        that many pixels of them are under water. `pale` is how solid they are, 0 to 1
 *   { exit: id }                 they are not there any more
 *   { enter: id }                they are, now: for somebody in the cast who has `later: true`
 *   { turn: id, by }             tips somebody over, by so many degrees, and leaves them there
 *   { throw: what, from, to, up, stay }  a small thing in the air: see SMALL
 *   { shot: [x, y], to }         a gun goes off
 *   { ring: [x, y], ink, size }  a shock wave, spreading out along the ground
 *   { burst: what, on, wide }    a lot of small things at once: see BITS
 *   { puff: colour, on: [x, y], size }   a cloud
 *   { rune: [x, y] }             a rune goes off
 *   { rise: art, on: [x, y] }    something comes up through the floor, and stays up
 *   { cell: [x, y], as }         one cell of the room turns into something else, a letter from the legend
 *   { beam: [x, y], from, wide, ink }  light comes down: out of the sky, or from somewhere. ink is 'sun', 'moon', 'red', 'violet', or 'water', which pours
 *   { dark: 0 to 1 }             how dark it is. { light: [x, y] or id, size, colour } can be seen by
 *   { pool: [x, y], ink }        something spreads out on the floor, and stays
 *   { wreck: [x, y] }            the room turns into what it is `then`, outwards from here
 *   { cam: [x, y], zoom }        cut to this. With `in`, it moves there smoothly, and so does the zoom. With `even`, it goes
 *                                at one speed, to keep up with something
 *   { home: true }               ends up looking at exactly what you see when the game carries on
 *   { room: name, hour }         from here on it is somewhere else: one of the scene's own `rooms`
 *   { view: [x, y, zoom], by: [[seconds, x, y, zoom], ...] }   the City from the title screen, with nobody in front of it, and what to look at next, all in one
 *                                smooth move. x and y are pixels from the middle of the City, on the horizon
 *   { clip: scene, from }        part of another scene, beginning `from` seconds into it, without its words
 *   { shake: pixels }  { flash: colour }  { smoke: true }  { fx: sound, v, pitch }  { music: tune, or 'none' }
 *   { now: true }                from here on it is the place as it is today. The smoke clears after it.
 *
 * Somebody in the cast is `npc` (a person in the game), or `look`, or `art` (a picture out of art.js:
 * a goose, a train), or `hero`, which is whoever is playing. `away: true` is for a voice, with nobody to see. `scale` makes them bigger.
 * `up` is for somebody who begins in the air, or on top of something, that many pixels.
 */
window.QT_FILM = (() => {
  const MOST = 60, IN = 0.7, OUT = 0.3; // seconds. Half a minute is about right, and some need longer. Nobody should sit through more than a minute of it. IN and OUT are how long it takes to open and to close
  /** How long a line stays up, in seconds. */
  const hold = (text) => 0.75 + text.length * 0.045;
  const WALK = 5.2; // cells a second, for anybody who is not told how long to take
  const LAST = { throw: 0.4, puff: 0.9, rune: 1.6, rise: 0.5, wreck: 0.6, shake: 0.35, flash: 0.3, smoke: 0.8, cam: 0, lift: 0.3, turn: 0.4, shot: 0.22, burst: 0.9, beam: 1.5, light: 1.5, dark: 0.5, pool: 1.6, ring: 1.1, home: 0.6 };

  function plan(scene) {
    const cues = [], beats = [], cast = {}, marks = {};
    let t = IN;
    for (const b of scene.beats) {
      const long = b.for || hold(b.say.text);
      if (b.mark) marks[b.mark] = t;
      beats.push({ from: t, to: t + long, say: b.say || null });
      for (const c of b.do || []) cues.push({ ...c, at: t + (c.at || 0) });
      t += long;
    }
    // How it stands to begin with is how it stands from the first moment, while the picture is still coming up out of the dark.
    for (const c of cues) if (c.at === IN && (c.room || c.view || c.clip || (c.cam && !c.in) || c.look || c.exit || c.enter || c.cell)) c.at = 0;
    cues.sort((a, b) => a.at - b.at);
    const P = { scene, dur: t + OUT, beats, cues, cast };
    for (const [id, c] of Object.entries(scene.cast)) if (!c.away) cast[id] = { id, x: c.at[0], y: c.at[1], dir: c.dir || 0, later: c.later, high: c.up || 0, legs: [] };
    for (const c of cues) {
      const kind = Object.keys(LAST).find((k) => c[k] !== undefined);
      if (c.till) c.in = Math.max(0.1, marks[c.till] - c.at);
      if (kind && c.in === undefined) c.in = LAST[kind];
      if (!c.go) continue;
      const a = cast[c.go], from = spot(a, c.at), far = Math.hypot(c.to[0] - from.x, c.to[1] - from.y);
      if (c.in === undefined) c.in = far / WALK;
      a.legs.push({ at: c.at, in: c.in, x0: from.x, y0: from.y, x1: c.to[0], y1: c.to[1], up: c.up || 0, spin: !!c.spin, ride: !!c.ride, far });
    }
    // People move by whole pixels of the picture, and a camera that moves by less, along with one of them, would make them tremble. So those are `fine`.
    let eye = scene.cam;
    for (const c of cues) if (c.cam) {
      const vx = (c.cam[0] - eye[0]) / (c.in || 1), vy = (c.cam[1] - eye[1]) / (c.in || 1), v = Math.hypot(vx, vy); eye = c.cam;
      if (c.in > 0.05 && v > 0.1) c.fine = Object.values(cast).some((a) => [0.3, 0.5, 0.7].some((k) => {
        const p = spot(a, c.at + c.in * k), q = spot(a, c.at + c.in * k + 0.05), ux = (q.x - p.x) * 20, uy = (q.y - p.y) * 20, u = Math.hypot(ux, uy);
        return u > v * 0.4 && u < v * 2.5 && ux * vx + uy * vy > u * v * 0.7;
      }));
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
    const first = { x: P.scene.cam[0], y: P.scene.cam[1], zoom: 1 }, now = { t, people: [], tricks: [], cam: { from: first, to: first, k: 1, zoom: 1 }, shake: 0, music: P.scene.music, wreck: null, shot: null, home: 0, amb: P.scene.amb, today: t >= P.now, dark: P.scene.dark || 0, lights: [], cells: [] };
    const gone = new Set(Object.values(P.cast).filter((a) => a.later).map((a) => a.id)), tip = {}, face = {}, look = {}, high = Object.fromEntries(Object.values(P.cast).map((a) => [a.id, a.high]));
    for (const c of P.cues) {
      if (c.at > t) break;
      const u = c.in ? Math.min(1, (t - c.at) / c.in) : 1;
      if (c.exit) gone.add(c.exit);
      if (c.enter) gone.delete(c.enter);
      if (c.turn) tip[c.turn] = (tip[c.turn] || 0) + (c.by - (tip[c.turn] || 0)) * u;
      if (c.dark !== undefined) now.dark += (c.dark - now.dark) * u;
      if (c.light && (u < 1 || c.stay)) now.lights.push({ ...c, u, t: t - c.at });
      if (c.cell) now.cells.push(c);
      if (c.face) face[c.face] = c;
      if (c.lift) high[c.lift] = (high[c.lift] || 0) + (c.up - (high[c.lift] || 0)) * u;
      if (c.look) { const { look: id, at: when, ...rest } = c; look[id] = { ...look[id], ...rest }; }
      if (c.music) now.music = c.music === 'none' ? null : c.music;
      if (c.wreck) now.wreck = { x: c.wreck[0], y: c.wreck[1], far: ((t - c.at) / c.in) * 9 };
      if (c.room || c.view || c.clip) { now.shot = { ...c, u, t: t - c.at }; if (c.room) { now.tricks = []; now.lights = []; now.cells = []; now.wreck = null; now.amb = P.scene.rooms[c.room].amb || P.scene.amb; } } // nothing from the last place comes along
      if (c.home) now.home = u;
      if (c.cam) { const k = !c.in ? 1 : c.even ? u : u * u * (3 - 2 * u), to = { x: c.cam[0], y: c.cam[1], zoom: c.zoom || 1 }, from = c.in ? now.cam.to : to; now.cam = { from, to, k, zoom: 1 / (1 / from.zoom + (1 / to.zoom - 1 / from.zoom) * k), fine: !!c.fine && u < 1 }; }
      if (c.shake && u < 1) now.shake = Math.max(now.shake, c.shake * (1 - u));
      if (c.rise || c.pool || ((c.throw || c.puff || c.rune || c.flash || c.shot || c.burst || c.beam || c.ring) && (u < 1 || c.stay)) || c.smoke) now.tricks.push({ ...c, u, t: t - c.at });
    }
    for (const a of Object.values(P.cast)) {
      if (gone.has(a.id)) continue;
      const s = spot(a, t), k = s.leg, going = k && s.u < 1 && k.far > 0.05;
      let dir = a.dir;
      if (k && k.far > 0.05) dir = Math.abs(k.x1 - k.x0) >= Math.abs(k.y1 - k.y0) ? (k.x1 > k.x0 ? 1 : 2) : k.y1 > k.y0 ? 0 : 3;
      if (going && k.spin) dir = [0, 1, 3, 2][Math.floor(t * 12) % 4];
      if (face[a.id] && (!k || face[a.id].at >= k.at)) dir = face[a.id].dir;
      now.people.push({ id: a.id, x: s.x, y: s.y, up: s.up + (high[a.id] || 0), dir, f: going && !k.up && !k.ride ? [1, 0, 2, 0][Math.floor((s.u * k.far) * 2.4) % 4] : 0, look: look[a.id] || null, turn: tip[a.id] || 0, going: !!going });
    }
    now.lights = now.lights.map((l) => { if (Array.isArray(l.light)) return l; const p = now.people.find((q) => q.id === l.light); return p ? { ...l, light: [p.x, p.y - p.up / 16] } : null; }).filter(Boolean);
    now.beat = P.beats.find((b) => t >= b.from && t < b.to) || null;
    return now;
  }
  /**
   * Where the camera is: the point of the map in the top left corner of the screen, and how near it is. `v` is the size of the screen
   * and how much of it is covered at the top and the bottom, the size of the map, and where the game will be looking from (`home`).
   * A move is a straight line from one picture to the next. Each picture stays inside the room, so everything between them does.
   */
  function eye(N, v) {
    const see = (c) => {
      const z = v.still ? 1 : c.zoom, near = Math.max(0, Math.min(1, 2 - z)); // a close-up can look past the edge of the room
      const fit = (mid, all, wide) => { const a = mid - wide / 2; return a + ((all <= wide ? (all - wide) / 2 : Math.max(0, Math.min(all - wide, a))) - a) * near; };
      return [fit(c.x * 16 + 8, v.W, v.VW / z), fit(c.y * 16 + 8, v.H, (v.VH - v.top - v.low) / z) - v.top / z, v.VW / z];
    };
    const go = (a, b, k) => a.map((p, i) => p + (b[i] - p) * k); let e = go(see(N.cam.from), see(N.cam.to), N.cam.k);
    if (N.home && v.home) e = go(e, [...v.home, v.VW], N.home * N.home * (3 - 2 * N.home));
    return { x: e[0], y: e[1], zoom: v.VW / e[2] };
  }
  /** A smooth way through some places: [[seconds, a, b, ...], ...]. It never turns sharply, and never goes further than the next one. */
  function path(keys, t) {
    if (t <= keys[0][0]) return keys[0].slice(1); const last = keys.length - 1; if (t >= keys[last][0]) return keys[last].slice(1);
    const i = keys.findIndex((k) => k[0] > t) - 1, h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h;
    const slope = (j, n) => (keys[j + 1][n] - keys[j][n]) / (keys[j + 1][0] - keys[j][0]), pace = (j, n) => { if (j === 0 || j === last) return 0; const a = slope(j - 1, n), b = slope(j, n); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
    return keys[i].slice(1).map((p, k) => { const n = k + 1, q = keys[i + 1][n]; return p * (1 + 2 * u) * (1 - u) ** 2 + q * u * u * (3 - 2 * u) + h * (pace(i, n) * u * (1 - u) ** 2 - pace(i + 1, n) * u * u * (1 - u)); });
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
    vial(R, x, y) { R(x - 2, y - 4, 5, 9, '#3a2a48'); R(x - 1, y - 1, 3, 5, '#b8b4c8'); R(x - 1, y - 1, 1, 5, '#f0ecf8'); R(x - 1, y - 5, 3, 2, '#b8865a'); },
    rock(R, x, y) { R(x - 3, y - 3, 7, 6, '#3a3448'); R(x - 2, y - 2, 5, 4, '#8d86a0'); R(x - 2, y - 2, 3, 1, '#c8c2d4'); },
    turnip(R, x, y) { R(x - 3, y - 2, 7, 5, '#5a3a5c'); R(x - 2, y + 3, 5, 1, '#5a3a5c'); R(x - 2, y - 2, 5, 2, '#b45a9c'); R(x - 2, y, 5, 3, '#f6ecf2'); R(x - 2, y - 2, 2, 1, '#e09ccc'); R(x, y + 3, 1, 2, '#d8c4d0'); R(x - 2, y - 5, 2, 3, '#4c9560'); R(x + 1, y - 6, 2, 4, '#7cbf6e'); },
    // a sheet of paper, turning over as it goes; and the same one, when it has stopped on somebody's face
    flyer(R, x, y, way, k) { const w = [11, 7, 3, 7][Math.floor(k * 12) % 4], o = w >> 1; R(x - o - 1, y - 7, w + 2, 14, '#5a3a4a'); R(x - o, y - 6, w, 12, '#fff0c8'); if (w > 5) { R(x - o + 1, y - 4, w - 2, 2, '#c2456a'); for (const j of [0, 2]) R(x - o + 1, y + j, w - 3, 1, '#a08a78'); } },
    flyerflat(R, x, y, way, k) { const f = Math.floor(k * 9) % 2; R(x - 7, y - 7, 14, 14, '#5a3a4a'); R(x - 6, y - 6, 12, 12, '#fff0c8'); R(x - 4, y - 4, 8, 2, '#c2456a'); for (const j of [0, 2]) R(x - 4, y + j, 7 - j, 1, '#a08a78'); R(x - 7 - f, y + 5 - f, 4, 3, '#5a3a4a'); R(x - 6 - f, y + 5 - f, 3, 2, '#e8d0a0'); R(x + 5 + f, y - 8, 3, 3, '#5a3a4a'); R(x + 5 + f, y - 7, 2, 2, '#e8d0a0'); },
    book(R, x, y, way, k) { const o = Math.floor(k * 10) % 2; R(x - 6, y - 4, 12, 9, '#2f2140'); R(x - 5, y - 3, 10, 7, '#7a3a5a'); R(x - 5, y - 3 + o, 10, 1, '#c46a8a'); R(x - 5, y + 3, 10, 1, '#fff6e0'); },
    cup(R, x, y) { R(x - 4, y - 3, 8, 6, '#4a3a4a'); R(x - 3, y - 2, 6, 4, '#fff6e0'); R(x - 3, y - 2, 6, 1, '#a8683a'); R(x + 4, y - 2, 2, 3, '#4a3a4a'); },
    towel(R, x, y) { R(x - 7, y - 2, 15, 6, '#5a5468'); R(x - 6, y - 1, 13, 4, '#f6f0e6'); R(x - 6, y + 2, 13, 1, '#d8cfd4'); R(x - 3, y - 1, 1, 4, '#6f9fd0'); R(x + 3, y - 1, 1, 4, '#6f9fd0'); },
    teapot(R, x, y) { R(x - 6, y - 5, 12, 10, '#2f3a68'); R(x - 9, y - 3, 3, 4, '#2f3a68'); R(x + 6, y - 4, 3, 7, '#2f3a68'); R(x - 5, y - 4, 10, 8, '#8fc0ec'); R(x - 4, y - 4, 4, 3, '#e4f4ff'); R(x - 8, y - 2, 3, 2, '#8fc0ec'); R(x + 6, y - 3, 2, 5, '#6a98d0'); R(x + 5, y - 2, 1, 3, '#2f3a68'); R(x - 5, y + 2, 10, 2, '#5a88c4'); R(x - 2, y - 7, 4, 3, '#2f3a68'); R(x - 1, y - 6, 2, 2, '#e4f4ff'); R(x - 1, y, 3, 1, '#ffffff'); },
    pot(R, x, y) { R(x - 5, y - 4, 10, 8, '#3a2a30'); R(x - 4, y - 3, 8, 6, '#a86a3a'); R(x - 4, y - 3, 3, 5, '#d8a060'); R(x - 6, y - 5, 12, 2, '#6a4028'); R(x - 3, y - 6, 3, 1, '#d8e8c0'); },
    bread(R, x, y) { R(x - 5, y - 3, 10, 7, '#7a4a2a'); R(x - 4, y - 2, 8, 5, '#d8a05a'); R(x - 4, y - 2, 6, 1, '#f4d090'); },
    lens(R, x, y) { R(x - 4, y - 4, 9, 9, '#c98a34'); R(x - 3, y - 3, 7, 7, '#d8f4fc'); R(x - 2, y - 2, 2, 2, '#ffffff'); },
    phone(R, x, y) { R(x - 3, y - 5, 6, 10, '#241c30'); R(x - 2, y - 4, 4, 8, '#8fe0ff'); R(x - 2, y - 4, 4, 1, '#ffffff'); },
    orb(R, x, y, way, k) { const q = Math.floor(k * 6) % 2; R(x - 6 - q, y - 2, 13 + 2 * q, 5, '#ff9a2c'); R(x - 2, y - 6 - q, 5, 13 + 2 * q, '#ff9a2c'); R(x - 5, y - 5, 11, 11, '#ff9a2c'); R(x - 4, y - 4, 9, 9, '#ffd45a'); R(x - 3, y - 3, 6, 6, '#fffbe0'); },
    comet(R, x, y, way, k) { for (let i = 9; i > 0; i--) R(x - way * i * 4, y - i, 5, Math.max(1, 5 - (i >> 1)), i > 5 ? '#5a7fc0' : '#9fc4f0'); R(x - 2, y - 2, 6, 6, '#c8e8ff'); R(x - 1, y - 1, 3, 3, '#ffffff'); },
    lute(R, x, y) { for (let i = 0; i < 8; i++) R(x + 1 + i, y - 1 - i, 2, 2, i % 2 ? '#5a3424' : '#8a5a34'); R(x - 6, y - 2, 9, 8, '#4a2a1c'); R(x - 5, y - 1, 7, 6, '#d8944a'); R(x - 5, y - 1, 4, 2, '#f4c47a'); R(x - 3, y + 1, 3, 2, '#3a1c18'); R(x + 8, y - 10, 3, 3, '#4a2a1c'); },
    halflute(R, x, y) { for (let i = 0; i < 8; i++) R(x - 3 + i, y + 3 - i, 2, 2, i % 2 ? '#5a3424' : '#8a5a34'); R(x + 4, y - 6, 3, 3, '#4a2a1c'); R(x - 5, y + 2, 3, 3, '#d8944a'); R(x + 5, y - 3, 1, 9, '#e8e0f0'); },
    stone(R, x, y) { R(x - 5, y - 6, 10, 12, '#2f3a68'); R(x - 4, y - 5, 8, 10, '#8fa8e0'); R(x - 4, y - 5, 2, 10, '#dfe8ff'); R(x - 1, y - 3, 1, 6, '#ffffff'); R(x, y - 3, 3, 1, '#ffffff'); R(x, y, 2, 1, '#ffffff'); },
    shard(R, x, y) { for (let j = -8; j < 9; j++) { const w = Math.max(1, 5 - Math.abs(j) * 0.55); R(x - w / 2, y + j, w, 1, '#955ad8'); R(x - w / 2, y + j, 1, 1, '#f2e4ff'); } },
    axe(R, x, y) { for (let i = 0; i < 16; i++) R(x - 1, y - 6 + i, 2, 1, i % 3 ? '#8a5a34' : '#5a3424'); R(x - 8, y - 12, 16, 10, '#241c30'); R(x - 7, y - 11, 14, 8, '#7c7e9a'); R(x - 7, y - 11, 14, 2, '#d4d8e8'); R(x - 8, y - 9, 2, 5, '#e8ecf8'); R(x + 6, y - 9, 2, 5, '#a4a8c0'); R(x - 1, y - 13, 2, 11, '#5a3424'); },
    drip(R, x, y) { R(x, y - 2, 1, 1, '#bfe8f4'); R(x - 1, y - 1, 3, 3, '#7fc0d8'); R(x - 1, y - 1, 1, 2, '#ffffff'); },
    // drops of water that have stopped in the air
    drops(R, x, y) { for (let i = 0; i < 46; i++) { const a = Math.round(x + (rnd(i, 21) - 0.5) * 250), b = Math.round(y + (rnd(i, 22) - 0.5) * 120), n = i % 3 ? 1 : 2; R(a, b, n, n + 1, i % 4 ? '#bfe8f4' : '#ffffff'); R(a, b + n + 1, n, 1, '#5a9ac0'); } },
    // something under the water, looking up. It takes its time
    eye(R, x, y, way, k) {
      const open = Math.max(0, Math.min(1, (k - 0.5) / 0.9)), look = Math.round(Math.sin(k * 1.3) * 3);
      for (let j = -17; j <= 17; j++) { const w = Math.round(44 * Math.sqrt(Math.max(0, 1 - (j / 17) ** 2))), lid = Math.abs(j) > 13 * open; R(x - w, y + j, w * 2, 1, lid ? '#0d2436' : '#07121e'); if (!lid) { R(x - w, y + j, 3, 1, '#2a8a94'); R(x + w - 3, y + j, 3, 1, '#1c5a6c'); const q = Math.round(15 * Math.sqrt(Math.max(0, 1 - (j / 14) ** 2))); R(x - q + look, y + j, q * 2, 1, '#2fb0a4'); R(x - Math.round(q * 0.3) + look, y + j, Math.round(q * 0.6), 1, '#02060c'); } }
      if (open > 0.5) { R(x - 10 + look, y - 7, 4, 3, '#eafffa'); R(x + 7 + look, y + 4, 2, 1, '#66e4d2'); }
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
  /** What a burst is made of: the colours, how many, how far up they go, and how big they are. */
  const BITS = {
    stone: [['#8d86a0', '#c8c2d4', '#5a5068'], 22, 26, 3], splash: [['#bfe8f4', '#7fc0d8', '#ffffff'], 26, 24, 2], feathers: [['#fffaf0', '#d6d2e4', '#ffffff'], 24, 14, 3], sand: [['#ffe9a8', '#e8c060', '#fff8d8'], 26, 16, 1], sparkle: [['#ffffff', '#dff6ff', '#ffe9a8'], 26, 12, 2],
    salt: [['#ffffff', '#e8e4f0'], 30, 14, 1], ash: [['#8d86a0', '#5a5068', '#b8b2c4'], 34, 10, 2], blood: [['#a81830', '#d8303a', '#6a1020'], 20, 14, 2], fire: [['#ffd23a', '#ff8a2c', '#e8402c', '#fff0a8'], 34, 30, 3], glass: [['#d8f4fc', '#8fd0ff', '#ffffff', '#c8a0f0'], 34, 20, 2], wood: [['#8a5a34', '#c8905a', '#5a3a24'], 24, 26, 3], leaves: [['#6aa84a', '#8cc46c', '#c8903a'], 20, 12, 2],
  };
  const LIGHT = { sun: ['#ff9a2c', '#ffd45a', '#fffbe0'], moon: ['#7f9fe8', '#c8dcff', '#ffffff'], red: ['#8a1024', '#e8303a', '#ffd0c0'], violet: ['#6a3fb8', '#b07af0', '#f4e4ff'], green: ['#2c7a1c', '#8ad040', '#f2ffc8'], water: ['#1f6a86', '#66b8d0', '#e4fbff'] };
  const CLOUD = { grey: ['#5a5068', '#8d86a0', '#c8c2d4'], violet: ['#6a3f8c', '#a06be0', '#dcc0ff'], dust: ['#6e5648', '#a58a72', '#dcc7a8'], black: ['#120d16', '#2a2036', '#4a3f5e'], green: ['#3a6a3a', '#7ab85a', '#d0f0a0'], white: ['#b8c4dc', '#e4ecf8', '#ffffff'] };

  /** What gives its own light, and so is as bright at night as it is by day. */
  const shines = (k) => !!(k.beam || k.ring || k.shot || k.flash || k.rune || k.throw === 'comet' || k.throw === 'orb' || ['fire', 'sparkle', 'glass'].includes(k.burst));
  /** v: { px, py } turns a cell into a place on the screen, { VW, VH } is how much there is, `still` is for somebody who has asked for less movement. `lit` draws only what shines, and without it, only what doesn't. */
  function tricks(g, now, v, lit) {
    const R = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, hh); };
    for (const k of now.tricks) {
      if (shines(k) !== !!lit) continue;
      if (k.throw) {
        const u = k.u, x = v.px(k.from[0] + (k.to[0] - k.from[0]) * u) + 8, y = v.py(k.from[1] + (k.to[1] - k.from[1]) * u) + 2 - 4 * u * (1 - u) * (k.up || 0);
        SMALL[k.throw]((a, b, w, hh, c) => R(a, b, w, hh, c), Math.round(x), Math.round(y), k.to[0] < k.from[0] ? -1 : 1, k.t);
      }
      if (k.puff) {
        const [x, y] = [v.px(k.on[0]) + 8, v.py(k.on[1]) + 6], size = k.size || 14, n = 13, lumps = [[x, y - k.u * 7, size * 0.5 * (1 - k.u * 0.8), (1 - k.u) * 2.2]];
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd(i, 1), d = size * (0.25 + 0.9 * Math.sqrt(k.u)) * (0.4 + rnd(i, 2) * 0.6); lumps.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - k.u * 7, size * (0.26 + rnd(i, 3) * 0.24) * (1 - k.u * 0.6), (1 - k.u) * 2.2]); }
        bank(g, lumps, CLOUD[k.puff]);
      }
      if (k.burst) {
        const [cols, n, high, big] = BITS[k.burst], x = v.px(k.on[0]) + 8, y = v.py(k.on[1]) + 8, wide = (k.wide || 1) * 26;
        for (let i = 0; i < n * (k.wide > 1.5 ? 1.6 : 1); i++) { const late = rnd(i, 9) * 0.25, u = Math.max(0, Math.min(1, (k.u - late) / (1 - late))); if (!u || u >= 1) continue; const s = 1 + Math.floor(rnd(i, 3) * big), a = (rnd(i, 1) - 0.5) * 2; R(x + a * wide * Math.sqrt(u), y - 4 * u * (1 - u) * high * (0.5 + rnd(i, 2)) + u * u * 8 + (rnd(i, 4) - 0.5) * 8, s, s, cols[i % cols.length]); }
      }
      if (k.shot) {
        const [x0, y0, x1, y1] = [v.px(k.shot[0]) + 8, v.py(k.shot[1]) - 2, v.px(k.to[0]) + 8, v.py(k.to[1]) - 2], far = Math.hypot(x1 - x0, y1 - y0) || 1;
        for (let q = Math.max(0, k.u * 1.3 - 0.35) * far; q < Math.min(1, k.u * 1.3) * far; q += 2) R(x0 + ((x1 - x0) * q) / far, y0 + ((y1 - y0) * q) / far, 2, 1, q % 6 < 3 ? '#fff6c0' : '#ffb04a');
        if (k.u < 0.5) for (const [w, c] of [[9, '#ff8a2c'], [6, '#ffd23a'], [3, '#ffffff']]) { R(x0 - w / 2, y0 - 1, w, 3, c); R(x0 - 1, y0 - w / 2, 3, w, c); }
      }
      if (k.ring) {
        const x = v.px(k.ring[0]) + 8, y = v.py(k.ring[1]) + 8, ink = LIGHT[k.ink || 'moon'], size = k.size || 190;
        for (const m of [0, 0.13, 0.26]) { const q = Math.max(0, k.u - m) * size; if (q < 2) continue; g.globalAlpha = Math.max(0, 1 - k.u) * (1 - m * 2); const n = Math.round(24 + q * 0.9); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; R(x + Math.cos(a) * q - 2, y + Math.sin(a) * q * 0.62 - 1, 4, 3, ink[m ? 1 : 2]); } }
        g.globalAlpha = 1;
      }
      if (k.beam) {
        const ink = LIGHT[k.ink || 'moon'], x1 = v.px(k.beam[0]) + 8, y1 = v.py(k.beam[1]) + 12, x0 = k.from ? v.px(k.from[0]) + 8 : x1, y0 = k.from ? v.py(k.from[1]) : -20, on = Math.min(1, k.t / 0.16) * (k.stay ? 1 : Math.min(1, (1 - k.u) * k.in / 0.25)), wide = (k.wide || 18) * on, shake = v.still ? 0 : Math.sin(k.t * 40) * 0.8;
        if (wide > 0.5) for (const [w, c, al] of [[1.5, ink[0], 0.28], [1, ink[1], 0.7], [0.5, ink[2], 1]]) { g.globalAlpha = al; for (let y = Math.round(y0); y <= y1; y++) { const q = (y - y0) / Math.max(1, y1 - y0), ww = wide * w * (k.from ? 0.55 + q * 0.45 : 1); R(x0 + (x1 - x0) * q - ww / 2 + shake, y, Math.max(1, Math.round(ww)), 1, c); } for (let j = -5; j <= 5; j++) { const ww = wide * w * 1.5 * Math.sqrt(1 - (j / 6) ** 2); R(x1 - ww / 2, y1 + j * 0.8 * (w + 0.3), ww, 1, c); } }
        g.globalAlpha = 1;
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
    if (lit) for (const k of now.tricks) if (k.flash && !v.still) { g.globalAlpha = (1 - k.u) * 0.55; R(0, 0, v.VW, v.VH, k.flash); g.globalAlpha = 1; }
  }
  /** Smoke over everything, spreading from `from`, a place on the screen, and thinning out the same way. `full` is how thick it is: at 1, nothing can be seen through it. */
  function smoke(g, full, t, { VW, VH, still, from, haze = 'grey' }) {
    if (full <= 0) return;
    const step = 21, lumps = [], reach = Math.hypot(Math.max(from[0], VW - from[0]), Math.max(from[1], VH - from[1]));
    for (let j = 0, n = 0; j * step < VH + step; j++) for (let i = 0; i * step < VW + step; i++, n++) {
      const x = (i + rnd(n, 5) * 0.7 - 0.35) * step, y = (j + rnd(n, 6) * 0.7 - 0.35) * step, late = (Math.hypot(x - from[0], y - from[1]) / reach) * 0.42 + rnd(n, 4) * 0.16, u = Math.max(0, Math.min(1, (full - late) / 0.42));
      if (u) lumps.push([x + (still ? 0 : Math.sin(t * 0.9 + n) * 3), y + (still ? 0 : Math.cos(t * 0.7 + n * 2) * 2), step * (0.75 + rnd(n, 7) * 0.55) * (0.35 + 0.65 * u), u * 1.6]);
    }
    if (full >= 1) { g.fillStyle = CLOUD[haze][1]; g.fillRect(0, 0, VW, VH); }
    bank(g, lumps, CLOUD[haze], 0.5 - Math.min(1, full) * 0.36);
  }
  return { MOST, IN, OUT, hold, plan, at, between, eye, path, tricks, smoke, SMALL, CLOUD, BITS, LIGHT };
})();
