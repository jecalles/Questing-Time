/*
 * What you can see happening in a fight. Every move has a wind-up, a blow, and something it does to whoever it lands on, and
 * the number, the bar and the sound all wait for the blow.
 *
 * `stage()` is one fight's worth. `drawFight` in art.js asks it for `frame()`, which says how far out of their places the two of
 * them are, and gives back what it drew in `at`. engine.js tells it what's happened: `swing`, `lob`, `point` and the rest are yours,
 * `strike` is theirs, and each gives back a promise and calls `land` when the blow falls. Nothing here knows any rules.
 * When there are several of you, `at.hero` is whoever's doing something, and art.js draws the rest standing by. `wear` is for an enemy that turns into something else.
 *
 * An enemy's `scene` in world.js can say what flies off it (`bits`), and a trick or a plan says how it looks with `show`.
 * Anything without one still gets a plain version. If the player would sooner things kept still, `land` is called at once,
 * and only the words appear.
 */
window.QT_ACTION = (() => {
  'use strict';
  const { R, blob, icon, turnip } = window.QT_ART;
  const still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const HUE = { pro: ['#ffb27a', '#ffe0bd'], con: ['#58b4e8', '#b4e6f6'], int: ['#a884e8', '#dccbff'], wis: ['#5fc48c', '#a4ecc2'], cha: ['#ff7ab8', '#ffc2dc'], ins: ['#ffe06a', '#fff8c4'] };
  const BITS = { feather: ['#fffdf6', '#f3f3fa', '#d3d8ec'], chip: ['#e8dcc8', '#b9a078', '#8a7698'], mush: ['#ff9ac4', '#fff0f6', '#a884e8'], goo: ['#ffb7d9', '#ff7ab8', '#fff0f6'], spark: ['#ffe06a', '#ff9a3c', '#e8542e'], drop: ['#b4e6f6', '#58b4e8', '#f4fdf6'], stone: ['#c3c8d8', '#8f94a8', '#5fae5a'], puff: ['#f4fdf6', '#cfe6ee', '#a9c4d8'] };
  // Small letters to throw about, five across
  const GLYPH = { '?': ['.xxx.', 'xx.xx', '...xx', '..xx.', '..x..', '.....', '..x..'], '!': ['..xx.', '..xx.', '..xx.', '..xx.', '..x..', '.....', '..x..'], '#': ['.x.x.', 'xxxxx', '.x.x.', 'xxxxx', '.x.x.', '.....', '.....'], '@': ['.xxx.', 'x...x', 'x.xxx', 'x.x.x', 'x.xx.', 'x....', '.xxx.'], '*': ['..x..', 'x.x.x', '.xxx.', 'x.x.x', '..x..', '.....', '.....'], z: ['xxxx.', '..x..', '.x...', 'xxxx.', '.....', '.....', '.....'], n: ['..xx.', '..x.x', '..x..', '..x..', 'xxx..', 'xxx..', '.....'], o: ['.....', '.xxx.', 'x...x', 'x...x', 'x...x', '.xxx.', '.....'], i: ['..x..', '.....', '.xx..', '..x..', '..x..', '.xxx.', '.....'] };
  const glyph = (g, ch, x, y, col, edge = '#2b1c38', s = 1) => {
    const rows = GLYPH[ch] || GLYPH['*']; x = Math.round(x); y = Math.round(y);
    if (edge) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (rows[j][i] === 'x') R(g, x + (i - 1) * s, y + (j - 1) * s, 3 * s, 3 * s, edge);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (rows[j][i] === 'x') R(g, x + i * s, y + j * s, s, s, col);
  };
  const lerp = (a, b, k) => a + (b - a) * k, soft = (k) => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** Where something is at `e`, from a list of times and places: key(e, 0, 0, 140, -6, 250, 18). */
  const key = (e, ...at) => { for (let i = 2; i < at.length; i += 2) if (e < at[i]) return lerp(at[i - 1], at[i + 1], soft(Math.max(0, (e - at[i - 2]) / (at[i] - at[i - 2])))); return at[at.length - 1]; };
  /** A line of whole pixels, `w` thick. */
  const rod = (g, x, y, a, from, to, w, col) => { for (let i = from; i <= to; i++) R(g, Math.round(x + Math.cos(a) * i - w / 2), Math.round(y + Math.sin(a) * i - w / 2), w, w, col); };
  const ringOf = (g, x, y, r, from, to, col, w = 1) => { const n = Math.max(6, Math.ceil(r * (to - from))); for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; R(g, Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), w, w, col); } };

  // ------------------------------------------------------------- what you hit things with
  const ARMS = {
    broadsword(g, x, y, a) { rod(g, x, y, a, -5, 27, 5, '#2b2438'); rod(g, x, y, a, -4, 0, 3, '#8a4a34'); rod(g, x, y, a, 2, 26, 3, '#c3cfe0'); rod(g, x, y, a, 3, 25, 1, '#ffffff'); const c = a + Math.PI / 2; for (let i = -4; i <= 4; i++) R(g, Math.round(x + Math.cos(a) * 2 + Math.cos(c) * i - 1), Math.round(y + Math.sin(a) * 2 + Math.sin(c) * i - 1), 3, 3, '#e2b04a'); },
    stick(g, x, y, a) { rod(g, x, y, a, -4, 25, 4, '#3d2536'); rod(g, x, y, a, -3, 24, 2, '#b87a48'); blob(g, x + Math.cos(a) * 25, y + Math.sin(a) * 25, 3, 3, (i, j, k) => (k > 0.6 ? '#3d2536' : '#d99a62')); },
    fist(g, x, y, a) { const X = x + Math.cos(a) * 9, Y = y + Math.sin(a) * 9; blob(g, X, Y, 4.6, 4.2, (i, j, k) => (k > 0.66 ? '#5b3a2c' : i + j < X + Y ? '#ffd9ae' : '#e8a878')); },
  };
  const LOBBED = {
    turnip: (g, x, y, a) => turnip(g, x, y, 7, a),
    boot: (g, x, y, a) => { const s = Math.sin(a) > 0 ? 1 : -1; R(g, x - 3, y - 6, 6, 9, '#2b1c38'); R(g, x - 2, y - 5, 4, 8, '#8a5e48'); R(g, x - 3 + (s < 0 ? -4 : 0), y + 1, 10, 5, '#2b1c38'); R(g, x - 2 + (s < 0 ? -4 : 0), y + 2, 8, 3, '#a87a58'); },
    lump: (g, x, y) => blob(g, x, y, 4.6, 4.2, (i, j, k) => (k > 0.7 ? '#2b1c38' : i + j < x + y ? '#c3c8d8' : '#8f94a8')),
    water: (g, x, y, a) => { for (let i = 0; i < 5; i++) blob(g, x - i * 3, y + Math.sin(a + i) * 3, 3.4 - i * 0.4, 3.2 - i * 0.4, () => (i % 2 ? '#58b4e8' : '#b4e6f6')); },
    tankard: (g, x, y, a) => { const s = Math.cos(a) > 0 ? 1 : -1; R(g, x - 5, y - 6, 10, 12, '#2b1c38'); R(g, x - 4, y - 3, 8, 8, '#a87a58'); R(g, x - 4 + (s > 0 ? 0 : 6), y - 3, 2, 8, '#c99a6c'); R(g, x - 4, y - 5, 8, 3, '#fffdf6'); R(g, x - 4, y + 2, 8, 1, '#e2b04a'); R(g, x + (s > 0 ? 5 : -8), y - 2, 3, 6, '#2b1c38'); R(g, x + (s > 0 ? 5 : -7), y - 1, 2, 4, '#e2b04a'); },
    bone: (g, x, y, a) => { rod(g, x, y, a, -8, 8, 4, '#2b1c38'); for (const e of [-8, 8]) blob(g, x + Math.cos(a) * e, y + Math.sin(a) * e, 3.6, 3.6, () => '#2b1c38'); rod(g, x, y, a, -8, 8, 2, '#e8dcc8'); for (const e of [-8, 8]) blob(g, x + Math.cos(a) * e, y + Math.sin(a) * e, 2.5, 2.5, () => '#fff6dc'); },
    chair: (g, x, y, a) => { const b = a + Math.PI / 2, at2 = (i, j) => [x + Math.cos(a) * i + Math.cos(b) * j, y + Math.sin(a) * i + Math.sin(b) * j]; for (const [w, col] of [[4, '#2b1c38'], [2, '#b87a48']]) { rod(g, ...at2(-5, -9), b, 0, 18, w, col); rod(g, ...at2(-5, 1), a, 0, 10, w, col); rod(g, ...at2(5, 1), b, 0, 8, w, col); } },
    spark: (g, x, y, a) => { for (let i = 0; i < 5; i++) { const X = x + Math.cos(a * 0.7 + i * 1.3) * (2 + i), Y = y + Math.sin(a + i * 1.9) * (2 + i); R(g, Math.round(X), Math.round(Y), 3, 3, ['#ffffff', '#ffe06a', '#ffc23a', '#ff9a3c', '#e8542e'][i]); } },
    flowers: (g, x, y, a) => { const s = Math.cos(a) > 0 ? 1 : -1; rod(g, x, y + 1, Math.PI / 2 + s * 0.35, 0, 8, 3, '#2b1c38'); rod(g, x, y + 1, Math.PI / 2 + s * 0.35, 0, 7, 1, '#5fae5a'); for (const [i, j, col] of [[-5, -1, '#ff7ab8'], [5, -1, '#ffe06a'], [0, -6, '#fffdf6']]) { blob(g, x + i, y + j, 4.4, 4.2, (u, v, k) => (k > 0.72 ? '#2b1c38' : k < 0.12 ? '#e8a02c' : col)); } },
    sock: (g, x, y) => { R(g, x - 4, y - 7, 7, 10, '#2b1c38'); R(g, x - 4, y + 1, 11, 6, '#2b1c38'); R(g, x - 3, y - 6, 5, 9, '#ff7ab8'); R(g, x - 3, y + 2, 9, 4, '#ff7ab8'); R(g, x - 3, y - 6, 5, 2, '#fffdf6'); R(g, x - 3, y - 2, 5, 2, '#ffc2dc'); R(g, x + 4, y + 2, 2, 4, '#fffdf6'); },
    squash: (g, x, y) => { blob(g, x, y, 6.4, 5, (i, j, k) => (k > 0.8 ? '#7a3a1c' : Math.round(i) % 4 === 0 ? '#d96a2c' : i + j < x + y ? '#ffc067' : '#f5923c')); R(g, Math.round(x), Math.round(y - 7), 2, 3, '#4f7a3a'); },
  };

  /** A wardrobe, standing on `y`. */
  const wardrobe = (g, x, y) => {
    const X = Math.round(x - 13), Y = Math.round(y - 42), k = '#2b1c38'; R(g, X, Y, 26, 42, k); R(g, X - 2, Y, 30, 5, k); R(g, X - 1, Y + 1, 28, 3, '#d99a62'); R(g, X + 1, Y + 5, 24, 33, '#a8683e'); R(g, X + 1, Y + 38, 24, 1, '#7d4a30'); R(g, X + 4, Y + 39, 18, 3, '#1a1224');
    for (const d of [2, 14]) { R(g, X + d, Y + 7, 10, 29, '#7d4a30'); R(g, X + d + 1, Y + 8, 8, 12, '#c98a5a'); R(g, X + d + 1, Y + 22, 8, 13, '#c98a5a'); R(g, X + d + 1, Y + 8, 8, 1, '#e8b080'); R(g, X + d + 1, Y + 22, 8, 1, '#e8b080'); } R(g, X + 10, Y + 20, 2, 3, '#ffe06a'); R(g, X + 14, Y + 20, 2, 3, '#ffe06a');
  };

  function stage(def, { arm = '', cue = () => {} } = {}) {
    const acts = [], bits = []; let dust, bird; const wear = (d) => { dust = BITS[d.scene.bits] || BITS.chip; bird = d.scene.bits === 'feather'; }; wear(def);
    const clock = () => performance.now(), after = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
    let at = null, moodAt = 0, scraped = 0, sparked = 0, stepped = 0;
    const me = {
      mood: '', going: 0, coming: 0, // which way each of them is walking
      ghosts: false, edge: false, bold: false, down: 0, gone: 0, release: null, arm, walls: new Map(), mark: false, // whose wardrobes are up, and whether you can see where to hit it
      get at() { return at; }, set at(v) { at = v; },
    };
    /** Something that takes a while. `fn` is given how long it's been, the frame to change, and where everybody is. */
    const run = (ms, fn) => { if (still) return; acts.push({ from: clock(), ms, fn }); };
    const bit = (b) => { if (!still && bits.length < 160) bits.push({ t0: clock() + (b.wait || 0), x: 0, y: 0, vx: 0, vy: 0, g: 0, ms: 600, ...b }); };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const shake = (n, ms = 260) => run(ms, (e, c) => { c.shake = Math.max(c.shake, n * (1 - e / ms)); });

    const spotOf = (who) => at && (typeof who === 'number' ? at.men && at.men[who] : at[who]), before = (q) => q.x + 21 * at.way; // and where a wardrobe goes
    // ----------------------------------------------------------- the small stuff
    const burst = (x, y, n, big) => { // a star where the blow fell
      const col = big ? '#ffe06a' : '#fffdf6', r = 7 + n * 3; bit({ ms: 200 + n * 25, draw: (g, u) => { const q = r * (0.5 + u * 0.7), w = u < 0.5 ? 3 : 2; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; rod(g, x, y, a, q * (i % 2 ? 0.35 : 0.5) + u * 6, q * (i % 2 ? 0.8 : 1.25), w, i % 2 ? '#ff9a3c' : col); } if (u < 0.35) blob(g, x, y, q * 0.5, q * 0.5, () => '#ffffff'); } });
    };
    const fluff = (x, y, n) => { for (let i = 0; i < n; i++) { const col = dust[i % dust.length], w = rnd(1.5, 3.5), ph = rnd(0, 6); bit(bird ? { x, y, vx: rnd(-50, 60), vy: rnd(-90, -20), g: 90, drag: 2.2, ms: rnd(700, 1300), draw: (g, u, X, Y) => { const s = Math.sin(u * 9 + ph) * 4; R(g, Math.round(X + s), Math.round(Y), Math.round(w + 1), 2, '#7f86b4'); R(g, Math.round(X + s), Math.round(Y), Math.round(w + 1), 1, col); } } : { x, y, vx: rnd(-70, 70), vy: rnd(-110, -30), g: 320, ms: rnd(350, 700), draw: (g, u, X, Y) => R(g, Math.round(X), Math.round(Y), Math.round(w), Math.round(w), col) }); } };
    const puff = (x, y, n = 3, col = '#fff6dc') => { for (let i = 0; i < n; i++) { const r = rnd(2, 4), vx = rnd(-26, 26); bit({ x: x + rnd(-6, 6), y: y + rnd(-2, 1), vx, vy: rnd(-22, -6), ms: rnd(260, 460), alpha: 0.75, draw: (g, u, X, Y) => blob(g, X, Y, r * (0.7 + u), r * (0.7 + u) * 0.8, () => col) }); } };
    const rise = (who, ch, col, n = 3) => { for (let i = 0; i < n; i++) bit({ wait: i * 130, ms: 800, draw: (g, u) => { const p = at && at[who]; if (p) { g.globalAlpha = 1 - u * u; glyph(g, ch, p.x - 3 + (i - (n - 1) / 2) * 11 + Math.sin(u * 7 + i) * 2, p.top - 4 - u * 16, col); } } }); };
    const words = (x, y, cols, say = ['#', '@', '*', '!']) => ({ ms: 520, draw: (g, u) => { const w = 32, k = Math.min(1, u * 5), X = Math.round(x), Y = Math.round(y - 14 * k); R(g, X, Y, Math.round(w * k), 13, '#2b1c38'); if (k === 1) { R(g, X + 1, Y + 1, w - 2, 11, '#fffaf0'); R(g, X - 2, Y + 9, 4, 3, '#2b1c38'); R(g, X - 1, Y + 9, 4, 2, '#fffaf0'); say.forEach((ch, i) => ch && glyph(g, ch, X + 3 + i * 7, Y + 3, cols[i % cols.length], '')); } } });
    const shield = () => { const p = at && at.hero; if (!p) return; const pic = icon('con'); bit({ ms: 420, draw: (g, u) => { const q = u < 0.2 ? 2 + (1 - u / 0.2) : 2, w = Math.round(12 * q * 1.25); g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; g.drawImage(pic, Math.round(at.hero.x + 13 - w / 2), Math.round(at.hero.mid - w / 2), w, w); } }); for (let i = 0; i < 6; i++) bit({ x: p.x + 24, y: p.mid, vx: rnd(10, 80), vy: rnd(-60, 40), g: 160, ms: 320, draw: (g, u, X, Y) => R(g, Math.round(X), Math.round(Y), 2, 2, i % 2 ? '#ffffff' : '#b4e6f6') }); };

    const shieldOn = (q) => { if (q) bit({ ms: 420, draw: (g, u) => { const w = Math.round(12 * (u < 0.2 ? 2 + (1 - u / 0.2) : 2) * 1.25); g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; g.drawImage(icon('con'), Math.round(q.x + 13 - w / 2), Math.round(q.mid - w / 2), w, w); } }); };
    const FALL = 300, heart = icon('heart', 0), weak = () => [at.foe.front + at.foe.w * 0.2 * at.way + at.foe.now - at.foe.x, at.foe.mid];
    /** That was the end of the wardrobe. */
    const smash = (who) => { const q = spotOf(who); me.walls.delete(who); if (!q) return; const x = before(q); burst(x, q.mid, 2); shake(4, 300); puff(x, q.y, 5); for (let i = 0; i < 16; i++) { const col = ['#c98a5a', '#a8683e', '#7d4a30', '#e8b080'][i % 4], w = rnd(2, 7), h2 = rnd(2, 4); bit({ x: x + rnd(-10, 10), y: q.y - rnd(4, 38), vx: rnd(-90, 60) * at.way, vy: rnd(-150, -30), g: 420, floor: q.y - 2, ms: rnd(600, 950), draw: (g, u, X, Z) => { g.globalAlpha = Math.min(1, (1 - u) * 3); R(g, Math.round(X), Math.round(Z), Math.round(w), Math.round(h2), col); } }); } bit({ x, y: q.y - 30, vx: -30 * at.way, vy: -120, g: 300, floor: q.y - 6, ms: 1300, draw: (g, u, X, Z) => LOBBED.sock(g, Math.round(X), Math.round(Z)) }); };
    // ---------------------------------------------------------------- being hit
    /** It's been hit, for `n`. */
    const foeHit = (n, big) => {
      if (!at) return; const p = at.foe, far = 6 + n * 3;
      run(110, (e, c) => { c.foe.flash = 1; }); run(460, (e, c) => { c.foe.x += key(e, 0, 0, 60, far, 460, 0); c.foe.sx *= key(e, 0, 0.9, 130, 1.05, 260, 1); });
      shake(big ? 6 : 1.5 + n, big ? 420 : 240); burst(p.front + p.w * 0.16, p.mid, n, big); fluff(p.front + p.w * 0.25, p.mid, 4 + n * 4);
    };
    const heroHit = (n) => {
      if (!at) return; const p = at.hero;
      run(130, (e, c) => { c.hero.flash = 1; }); run(520, (e, c) => { c.hero.x += key(e, 0, 0, 70, -8 - n * 4, 520, 0); c.hero.turn += key(e, 0, 0, 70, -0.18, 340, 0); c.red = Math.max(c.red, key(e, 0, 0.32, 420, 0)); });
      shake(2 + n * 2, 320); burst(p.x + 6, p.mid, n); puff(p.x, p.y, 4);
    };
    const heroSafe = () => { run(300, (e, c) => { c.hero.x += key(e, 0, 0, 60, -4, 300, 0); }); shield(); shake(1, 120); };
    const token = () => { if (at) bit({ ms: 900, wait: 260, draw: ((pic) => (g, u) => { g.globalAlpha = u > 0.75 ? (1 - u) * 4 : 1; g.drawImage(pic, Math.round(at.hero.x - 6), Math.round(at.hero.top - 6 - soft(Math.min(1, u * 1.4)) * 20)); })(icon('token')) }); };

    // -------------------------------------------------------------------- yours
    const Y = {
      /** Hit it with whatever's in your hand. */
      async swing({ n, big, land }) {
        const from = at, reach = from ? clamp((from.foe.front - from.hero.x) * from.way - 16, 5, 40) : 8, draw = ARMS[me.arm] || ARMS.fist;
        run(640, (e, c) => {
          c.hero.x += key(e, 0, 0, 170, -9, 270, reach, 400, reach, 640, 0); c.hero.turn += key(e, 0, 0, 170, -0.12, 270, 0.14, 420, 0.1, 640, 0);
          const a = key(e, 0, -0.9, 170, -2.5, 270, 0.55, 400, 0.75, 640, -0.9);
          c.draw.push((g) => { const x = at.hero.now + 9, y = at.hero.mid + 4; if (e > 175 && e < 400) for (let k = 0; k < 3; k++) { g.globalAlpha = 0.5 - k * 0.14; ringOf(g, x, y, 25 - k * 4, Math.max(-2.4, a - 1.5), a, k ? '#fff6dc' : '#ffffff', 2); } g.globalAlpha = 1; draw(g, x, y, a); });
        });
        cue('whoosh', 0.17); await after(270); land(); if (n > 0) foeHit(n, big); else if (at) { fluff(at.foe.front + 10, at.foe.mid, bird ? 3 : 2); run(200, (e, c) => { c.foe.sx *= key(e, 0, 0.96, 200, 1); }); } await after(330);
      },
      /** Throw something. If it misses, it's caught, or it goes past. */
      async lob({ n, big, land, what = 'turnip', eaten }) {
        const draw = LOBBED[what] || LOBBED.lump, fly = 400, p = at;
        run(300, (e, c) => { c.hero.x += key(e, 0, 0, 130, -6, 190, 5, 300, 0); c.hero.turn += key(e, 0, 0, 130, -0.16, 190, 0.16, 300, 0); });
        await after(170); cue('throw');
        const from = p && [p.hero.x + 12 * p.way, p.hero.mid - 10], to = p && [p.foe.front + (n > 0 ? 6 : eaten ? 3 : p.foe.w * 0.9) * p.way, n > 0 || eaten ? p.foe.eye : p.foe.y - 4], up = p && Math.min(Math.max(20, Math.abs(to[0] - from[0]) * 0.24), Math.max(12, Math.min(from[1], to[1]) - 10));
        if (p) bit({ ms: fly, draw: (g, u) => { const x = lerp(from[0], to[0], u), y = lerp(from[1], to[1], u) - 4 * u * (1 - u) * up; g.globalAlpha = 0.3; R(g, Math.round(x - 4), p.foe.y - 1, 8, 2, '#120d16'); g.globalAlpha = 1; draw(g, x, y, u * 11); } });
        if (n <= 0 && eaten) run(fly + 260, (e, c) => { if (e > fly - 170) { c.foe.pose = 'lunge'; c.foe.flip = false; c.foe.sx *= key(e, fly, 1, fly + 90, 1.07, fly + 260, 1); } });
        await after(fly); land();
        if (n > 0) { foeHit(n, big); if (p) { const v = rnd(-60, -30) * p.way; bit({ x: to[0], y: to[1], vx: v, vy: -90, g: 420, ms: 620, floor: p.foe.y - 3, draw: (g, u, X, Z) => draw(g, X, Z, u * 9) }); } } else if (p && !eaten) { puff(to[0], to[1], 4); bit({ x: to[0], y: to[1], vx: 40 * p.way, vy: -60, g: 420, floor: p.foe.y - 3, ms: 600, draw: (g, u, X, Z) => draw(g, X, Z, u * 9) }); }
        await after(300);
      },
      /** Give it something to think about: three question marks, and it has to look round. */
      async point({ n, big, land }) {
        const p = at, [col, light] = HUE.int, fly = 380; run(260, (e, c) => { c.hero.x += key(e, 0, 0, 90, 5, 260, 0); });
        if (p) for (let i = 0; i < 3; i++) bit({ wait: i * 90, ms: fly + 260 - i * 90, draw: (g, u, x, y, e) => { const k = Math.min(1, e / fly), a = clock() / 150 + i * 2.1; const X = lerp(p.hero.x + 8, p.foe.head + Math.cos(a) * 13, soft(k)), Z = lerp(p.hero.top - 2, p.foe.top - 4 + Math.sin(a) * 4, soft(k)) - Math.sin(k * 3.14) * 14; glyph(g, '?', X, Z, i % 2 ? light : col); } });
        cue('puzzle'); await after(fly + 260); land();
        if (n > 0) { const beat = big ? 120 : 300; run(big ? 960 : 600, (e, c) => { c.foe.flip = Math.floor(e / beat) % 2 === 0; c.foe.x += big ? Math.sin(e / 40) * 3 : 0; }); foeHit(n, big); rise('foe', '?', light, 2); } else { run(420, (e, c) => { c.foe.pose = 'lunge'; c.foe.flip = false; c.foe.x += key(e, 0, 0, 90, -9, 420, 0); }); rise('foe', '!', '#ff8a72', 1); }
        await after(300);
      },
      /** Say something about its mother. */
      async insult({ n, big, land }) {
        const p = at, [col, light] = HUE.cha; run(320, (e, c) => { c.hero.x += key(e, 0, 0, 110, 6, 320, 0); c.hero.sy *= key(e, 0, 1, 70, 0.94, 140, 1.04, 320, 1); });
        if (p) { bit(words(p.hero.x + (p.way > 0 ? 14 : -46), p.hero.top + 8, ['#c94a8c', '#8a3a6c'])); for (let i = 0; i < 4; i++) { const ch = '#@*!'[i]; bit({ wait: 200 + i * 60, ms: 290, draw: (g, u) => { const x = lerp(p.hero.x + 40 * p.way, p.foe.front + 12 * p.way, u * u), y = lerp(p.hero.top + 2, p.foe.eye - 3 + (i - 1.5) * 7, u) - Math.sin(u * 3.14) * 5; glyph(g, ch, x, y, i % 2 ? light : col); } }); } }
        cue('jeer'); await after(520); land();
        if (n > 0) { foeHit(n, big); run(620, (e, c) => { c.foe.sy *= key(e, 0, 1, 120, big ? 0.72 : 0.86, 420, big ? 0.72 : 0.88, 620, 1); }); } else { run(520, (e, c) => { c.foe.y -= Math.abs(Math.sin(e / 83)) * 5; }); rise('foe', 'n', light, 2); }
        await after(300);
      },
      // ---- the ideas that only work once. `ok` is whether it did
      async scatter({ ok, land }) {
        const p = at, all = [0, 1, 2, 3, 4].map((i) => ({ i, x: p ? p.foe.front - 6 + i * p.foe.w * 0.16 : 0 }));
        run(520, (e, c) => { c.hero.x += Math.sin(e / 42) * 2; c.hero.turn += Math.sin(e / 42) * 0.08; }); cue('throw');
        if (p) for (const { i, x } of all) { bit({ wait: i * 60, ms: 360, draw: (g, u) => LOBBED.squash(g, lerp(p.hero.x + 10, x, u), lerp(p.hero.mid, p.foe.y - 3, u) - 4 * u * (1 - u) * (24 + i * 5)) }); const gone = ok ? 280 + i * 190 : 210; bit({ wait: i * 60 + 360, ms: gone, draw: (g) => LOBBED.squash(g, x, p.foe.y - 3) }); }
        await after(640); land();
        if (ok) run(1050, (e, c) => { const q = (e % 210) / 210; c.foe.pose = 'lunge'; c.foe.flip = false; c.foe.y += Math.sin(q * 3.14) * 4; c.foe.x += key(e, 0, -8, 1050, 10); }); else { run(420, (e, c) => { c.foe.pose = 'lunge'; c.foe.flip = false; c.foe.x += key(e, 0, 0, 90, -4, 420, 0); }); rise('foe', '!', '#ffc067', 1); }
        await after(ok ? 700 : 320);
      },
      /** Up onto its neck. */
      async cling({ ok, n, big, land }) {
        const p = at, up = 300, buck = 900; if (!p) { land(); return; }
        const seat = [((p.foe.head + p.foe.x * 2) / 3 - p.hero.x) * p.way, p.foe.top + 20 - p.hero.y];
        run(up + buck, (e, c) => { const k = soft(Math.min(1, e / up)), on = e > up, w = on ? Math.sin(e / 45) : 0; c.hero.x += seat[0] * k + w * 5; c.hero.y += seat[1] * k - Math.sin(Math.min(1, e / up) * 3.14) * 16 + (on ? -Math.abs(Math.sin(e / 90)) * 7 : 0); c.hero.turn += on ? w * 0.22 : 0.2 * k; if (on) { c.foe.x += w * 5; c.foe.y -= Math.abs(Math.sin(e / 90)) * 7; c.foe.flip = Math.floor(e / 260) % 2 === 1; } });
        cue('step'); await after(up); cue('cry'); for (let i = 0; i < 4; i++) setTimeout(() => { if (at) { puff(at.foe.x, at.foe.y, 3); fluff(at.foe.x, at.foe.top + 20, 3); } }, still ? 0 : i * 210);
        await after(buck); land();
        run(420, (e, c) => { const k = 1 - soft(e / 420); c.hero.x += seat[0] * k; c.hero.y += seat[1] * k - Math.sin((e / 420) * 3.14) * 20; if (!ok) c.hero.turn -= (e / 420) * 6.283; });
        if (ok) { foeHit(n, big); rise('foe', 'z', '#b4e6f6', 2); } await after(420); puff(p.hero.x, p.hero.y, 4); if (!ok) { cue('bump'); shake(3); }
      },
      /** It sees three of you. You stand behind the wrong one. */
      async triple({ ok, land }) {
        run(700, (e, c) => { c.hero.ghost = Math.max(c.hero.ghost, key(e, 0, 0, 500, 1, 700, ok ? 1 : 0)); }); rise('foe', '@', HUE.wis[1], 3); cue('puzzle'); await after(640); if (ok) me.ghosts = true; land(); if (!ok) rise('foe', '!', '#ff8a72', 1); await after(260);
      },
      async shout({ ok, land }) {
        const p = at, rings = (x, y, a, b, col, way) => { if (p.way < 0) [x, a, b, way] = [way > 0 ? x - 20 : x, a + Math.PI, b + Math.PI, -way]; for (let i = 0; i < 4; i++) bit({ wait: i * 80, ms: 420, draw: (g, u) => { g.globalAlpha = 1 - u; ringOf(g, x + way * 4, y, 8 + u * 46, a, b, col, 2); } }); };
        run(420, (e, c) => { c.hero.sy *= key(e, 0, 1, 90, 0.92, 170, 1.1, 420, 1); }); await after(90); cue('shout'); if (p) rings(p.hero.x + 10, p.hero.top + 16, -0.7, 0.7, HUE.cha[0], 1);
        await after(420); land();
        if (ok) run(1000, (e, c) => { const q = key(e, 0, 1, 130, 0.7, 760, 0.7, 1000, 1); c.foe.sx *= q; c.foe.sy *= q; c.foe.x += e < 760 ? Math.sin(e / 22) * 1.2 : 0; }); else { cue('cry'); if (p) rings(p.foe.front, p.foe.eye, 2.4, 3.9, '#fffdf6', -1); run(520, (e, c) => { c.foe.pose = 'honk'; c.foe.flip = false; c.hero.x += key(e, 0, 0, 120, -12, 520, 0); c.hero.turn += key(e, 0, 0, 120, -0.2, 520, 0); }); }
        await after(420);
      },
      /** Wait for it to blink, and go. */
      async dash({ ok, land }) {
        const p = at, far = p ? Math.max(18, Math.abs(p.foe.x - p.hero.x) + p.foe.w * 0.6) : 30; run(420, (e, c) => { c.foe.pose = ok && e > 200 ? 'blink' : c.foe.pose; c.hero.x += key(e, 0, 0, 420, -5); c.hero.sy *= key(e, 0, 1, 420, 0.93); }); await after(420);
        if (ok) { cue('whoosh'); run(760, (e, c) => { c.foe.pose = e < 200 ? 'blink' : c.foe.pose; c.hero.x += key(e, 0, -5, 170, far, 420, far, 760, 0); c.hero.dir = e > 430 ? 2 : 1; c.hero.walk = 1; if (e < 190 || e > 430) c.draw.push((g) => { g.globalAlpha = 0.6; for (let i = 0; i < 5; i++) R(g, Math.round(at.hero.now - ((e < 190) === (at.way > 0) ? 34 : -14) + (i % 2) * 6), Math.round(at.hero.top + 8 + i * 9), 22, 1, '#ffffff'); g.globalAlpha = 1; }); }); await after(190); land(); if (at) burst(at.foe.x, at.foe.mid, 1); run(620, (e, c) => { c.foe.flip = Math.floor(e / 155) % 2 === 1; }); await after(560); } else { land(); rise('hero', 'i', HUE.ins[0], 1); run(420, (e, c) => { c.hero.x += key(e, 0, -5, 420, 0); }); await after(320); }
      },
      /** Any other bright idea: something in the colour of the stat goes across, and works or doesn't. */
      async idea({ stat = 'int', ok, n, big, land }) {
        const p = at, [col, light] = HUE[stat], pic = icon(stat); run(300, (e, c) => { c.hero.x += key(e, 0, 0, 120, 5, 300, 0); });
        if (p) bit({ ms: 430, draw: (g, u) => { const x = lerp(p.hero.x, p.foe.head, soft(u)), y = lerp(p.hero.top - 8, p.foe.top + 2, u) - Math.sin(u * 3.14) * 18; g.drawImage(pic, Math.round(x - 9), Math.round(y - 9), 18, 18); } }); cue('puzzle'); await after(430); land();
        if (ok && n > 0) foeHit(n, big); else if (ok) { if (p) for (let i = 0; i < 10; i++) bit({ x: p.foe.head, y: p.foe.top + 6, vx: rnd(-50, 50), vy: rnd(-60, 10), g: 60, ms: 520, draw: (g, u, X, Z) => R(g, Math.round(X), Math.round(Z), 2, 2, i % 2 ? col : light) }); run(420, (e, c) => { c.foe.x += Math.sin(e / 30) * 3; }); } else rise('foe', '!', '#ff8a72', 1); await after(320);
      },
      async spark(o) { const p = at; run(260, (e, c) => { c.hero.x += key(e, 0, 0, 90, 5, 260, 0); }); if (p) bit({ ms: 300, draw: (g, u) => { const x = lerp(p.hero.x + 14 * p.way, p.foe.front + 8 * p.way, u), y = lerp(p.hero.mid - 6, p.foe.eye, u); for (let i = 0; i < 6; i++) R(g, Math.round(x - i * 5 * p.way), Math.round(y + Math.sin(u * 26 + i) * 3), 3, 3, i ? '#ffc23a' : '#ffffff'); } }); cue('spark'); await after(300); o.land(); if (o.n > 0) foeHit(o.n, o.big); else puff(p ? p.foe.front : 0, p ? p.foe.eye : 0, 3); await after(300); },
      // ---- the spells, and what a druid says. `who` is whoever has it done to them, if there are several of you
      async ward({ ok, land, who = 'hero' }) {
        const q = spotOf(who); if (q) bit({ ms: 620, draw: (g, u) => { const k = ok ? 1 : 1 - Math.max(0, u - 0.4) * 1.6; if (k <= 0) return; g.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; for (let i = 0; i < 4; i++) ringOf(g, q.x, q.mid, 27 * Math.min(1, u * 3) * k, u * 5 + i * 1.571, u * 5 + i * 1.571 + 1.1, i % 2 ? '#dccbff' : '#a884e8', 2); } });
        cue('puzzle'); await after(430); land(); if (ok) shieldOn(q); else if (q) puff(q.x, q.mid, 4, '#dccbff'); await after(340);
      },
      async fetch({ ok, land, who = 'hero' }) {
        run(420, (e, c) => { c.hero.sy *= key(e, 0, 1, 120, 0.94, 220, 1.05, 420, 1); }); cue('whoosh'); await after(200); const q = spotOf(who);
        if (ok) { me.walls.set(who, clock()); await after(FALL); cue('bump'); shake(5, 320); if (q) for (const k of [-12, 0, 12]) puff(before(q) + k, q.y, 3); land(); } else { if (q) bit({ x: before(q), y: q.y - 90, vy: 30, g: 520, floor: q.y - 5, ms: 1000, draw: (g, u, X, Z) => LOBBED.sock(g, Math.round(X), Math.round(Z)) }); await after(FALL + 160); cue('step'); land(); } await after(320);
      },
      async notice({ ok, n, big, land }) {
        const p = at; if (p) bit({ ms: 520, draw: (g, u) => { const k = soft(Math.min(1, u * 1.2)), X = lerp(p.foe.x, weak()[0], k) + Math.sin(u * 9) * (1 - k) * 22, Z = lerp(p.foe.top, weak()[1], k), r2 = lerp(30, 7, k); ringOf(g, X, Z, r2 + 1, 0, 6.283, '#2b1c38', 3); ringOf(g, X, Z, r2, 0, 6.283, '#ffe06a', 2); } }); cue('puzzle'); await after(520); land();
        if (ok) { me.mark = true; foeHit(n, big); } else rise('hero', '?', HUE.wis[1], 2); await after(320);
      },
      async mend({ ok, land, who = 'hero' }) {
        const q = spotOf(who); if (q) for (let i = 0; i < 14; i++) { const a = i * 0.9, col = ['#fffdf6', '#a4ecc2', '#ffc2dc'][i % 3]; bit({ wait: i * 28, ms: 520, draw: (g, u) => { const X = Math.round(q.x + Math.cos(a + u * 5) * 15 * (1 - u * 0.5)), Z = Math.round(q.y - 2 - u * 42); g.globalAlpha = Math.min(1, (1 - u) * 3); R(g, X - 1, Z, 5, 1, col); R(g, X + 1, Z - 2, 1, 5, col); } }); }
        cue('breath'); await after(520); land(); if (ok && q) burst(q.x, q.mid, 0); await after(380);
      },
      async turn({ ok, n, big, land }) {
        const p = at, X = p && p.foe.front + 6 * p.way, Z = p && p.foe.eye + 4; run(260, (e, c) => { c.hero.x += key(e, 0, 0, 90, 5, 260, 0); }); if (p) for (let i = 0; i < 12; i++) { const a = i * 0.52; bit({ ms: 400, draw: (g, u) => { const q = 26 * (1 - u); R(g, Math.round(X + Math.cos(a + u * 4) * q), Math.round(Z + Math.sin(a + u * 4) * q), 2, 2, i % 2 ? '#ff7ab8' : '#ffe06a'); } }); }
        cue('puzzle'); await after(400); if (p) puff(X, Z, 7); land(); if (p) bit({ x: X, y: Z, vy: ok ? -20 : 40, g: 60, ms: ok ? 1000 : 420, floor: p.foe.y - 4, draw: (g, u, x, y) => { if (ok) LOBBED.flowers(g, x, y, 0); else { R(g, Math.round(x) - 5, Math.round(y) - 5, 10, 10, '#2b1c38'); R(g, Math.round(x) - 4, Math.round(y) - 4, 8, 8, '#b87a48'); R(g, Math.round(x) - 2, Math.round(y) - 2, 2, 2, '#fffdf6'); R(g, Math.round(x) + 1, Math.round(y) - 2, 2, 2, '#fffdf6'); } } }); if (ok && n > 0) foeHit(n, big); await after(480);
      },
      async ask({ ok, land }) {
        const p = at; run(420, (e, c) => { c.hero.sy *= key(e, 0, 1, 140, 0.95, 420, 1); }); if (p) bit(words(p.hero.x + (p.way > 0 ? 14 : -46), p.hero.top + 8, ['#5fae5a'], ['', '?', '?'])); cue('step'); await after(620); land();
        if (ok) { run(900, (e, c) => { c.foe.sy *= key(e, 0, 1, 300, 0.88, 900, 0.88); }); if (p) for (let i = 0; i < 3; i++) bit({ wait: i * 150, ms: 760, draw: (g, u) => { g.globalAlpha = 1 - u * u; g.drawImage(heart, Math.round(p.foe.head - 6 + (i - 1) * 15), Math.round(p.foe.top - 4 - u * 18)); } }); await after(700); } else { run(420, (e, c) => { c.foe.pose = 'lunge'; c.foe.flip = false; c.foe.x += key(e, 0, 0, 90, -9, 420, 0); }); rise('foe', '#', '#ff8a72', 2); await after(420); }
      },
      /** Hands on knees. */
      async breath({ land }) {
        const p = at; run(900, (e, c) => { c.hero.sy *= 1 + Math.sin(e / 143) * 0.05; }); if (p) for (let i = 0; i < 20; i++) { const a = rnd(0, 6.28), r = rnd(34, 56); bit({ wait: i * 26, ms: 380, draw: (g, u) => { const q = r * (1 - u * u); g.globalAlpha = Math.min(1, u * 3); rod(g, p.hero.x + Math.cos(a) * q, p.hero.mid + Math.sin(a) * q * 0.8, a, 0, 6 * (1 - u), 1, i % 3 ? '#b4e6f6' : '#ffffff'); } }); } cue('breath'); land(); await after(700);
      },
    };

    // ------------------------------------------------------------------- theirs
    /** It has a go at you. `n` is how much of it gets through. */
    async function strike(kind, { n, land, what, wall = null }) { // `wall` is whose wardrobe it hits, if it does
      const p = at, d2 = p ? clamp((p.foe.front - p.hero.x) * p.way - 8, 5, 400) : 8, hit = () => { land(); if (wall !== null) smash(wall); if (n > 0) heroHit(n); else if (wall === null) heroSafe(); };
      if (kind === 'honk') {
        run(760, (e, c) => { const q = key(e, 0, 1.06, 230, 1.2, 290, 0.92, 420, 1.04, 760, 1); c.foe.sx *= q; c.foe.sy *= q; c.foe.pose = e > 235 ? 'honk' : ''; }); await after(240); cue('cry'); shake(4, 480);
        if (p) for (let i = 0; i < 6; i++) bit({ wait: i * 60, ms: 460, draw: (g, u) => { g.globalAlpha = 1 - u; ringOf(g, p.foe.front + 2, p.foe.eye + 2, 6 + u * (d2 + 50), 2.3 - (p.way < 0 ? Math.PI : 0), 3.98 - (p.way < 0 ? Math.PI : 0), i % 2 ? '#ffe06a' : '#fffdf6', 2); } });
        await after(170); if (n < 0) { land(); await after(500); return; } hit(); if (n > 0) run(560, (e, c) => { c.hero.x -= Math.sin(e / 20) * 1.5; }); await after(420); return;
      }
      if (kind === 'spit' || kind === 'cloud') { // from where it is, across to you
        const far = kind === 'cloud', fly = far ? 620 : 380, draw = LOBBED[what] || LOBBED.lump;
        run(420, (e, c) => { c.foe.x += key(e, 0, 0, 190, 8, 270, -7, 420, 0); const q = key(e, 0, 1, 190, 1.1, 270, 0.94, 420, 1); c.foe.sx *= q; c.foe.sy *= 2 - q; if (e > 190) c.foe.pose = 'lunge'; }); await after(190); cue('cry'); cue('throw');
        if (p && far) for (let i = 0; i < 26; i++) { const y0 = p.foe.y - rnd(4, 24), y1 = p.hero.mid + rnd(-16, 16), r = rnd(2, 4.5), lag = rnd(0, 0.3); bit({ wait: i * 9, ms: fly + 160, draw: (g, u) => { const k = soft(Math.max(0, Math.min(1, (u - lag) / (1 - lag)))); g.globalAlpha = 0.8 * (1 - u * u); blob(g, lerp(p.foe.front, p.hero.x + (n > 0 ? 0 : 16 * p.way), k), lerp(y0, y1, k) - Math.sin(k * 3.14) * 12 + Math.sin(u * 12 + i) * 2, r * (0.7 + u), r * (0.7 + u) * 0.85, () => dust[i % dust.length]); } }); }
        else if (p) { const a = [p.foe.front, p.foe.eye], b = [p.hero.x + 8 * p.way, p.hero.mid - 4], up = Math.min(26, Math.abs(a[0] - b[0]) * 0.2); bit({ ms: fly, draw: (g, u) => draw(g, lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 4 * u * (1 - u) * up, -u * 11) }); }
        await after(fly); hit(); if (p && !far) bit({ x: p.hero.x + 12 * p.way, y: p.hero.mid - 4, vx: 46 * p.way, vy: -80, g: 420, ms: 520, floor: p.hero.y - 3, draw: (g, u, X, Z) => draw(g, X, Z, u * 9) }); await after(320); return;
      }
      if (kind === 'slam') { // up, and then down on top of you
        const over = n < 0 ? 0 : d2 * 0.7;
        run(900, (e, c) => { c.foe.sy *= key(e, 0, 1.12, 330, 1.36, 440, 0.66, 600, 0.8, 900, 1); c.foe.sx *= key(e, 0, 0.94, 330, 0.84, 440, 1.3, 600, 1.16, 900, 1); c.foe.x += key(e, 0, 0, 330, 5, 440, -over, 620, -over, 900, 0); if (e > 330 && e < 620) c.foe.pose = 'lunge'; });
        await after(300); cue('cry'); await after(140); cue('bump'); shake(6, 420); if (p) { for (const q of [-0.4, 0, 0.4]) puff(p.foe.x - over * p.way + p.foe.w * q, p.foe.y, 4); fluff(p.foe.x - over * p.way, p.foe.y - 6, 6); }
        if (n < 0) land(); else hit(); await after(480); return;
      }
      if (kind === 'charge' && me.release) { // it's been standing off, all this while
        run(230, (e, c) => { c.foe.pose = 'lunge'; c.foe.x += key(e, 0, 0, 230, 9); }); await after(200); cue('cry'); const ms = me.release(430); run(ms, (e, c) => { c.foe.pose = 'lunge'; c.shake = Math.max(c.shake, 1.2); }); for (let i = 0; i * 55 < ms; i++) setTimeout(() => { if (at) { puff(at.foe.now + at.foe.w * 0.3, at.foe.y, 3); if (bird && i % 2) fluff(at.foe.now, at.foe.mid, 1); } }, i * 55);
        await after(ms - 20); hit(); run(420, (e, c) => { c.foe.pose = 'lunge'; c.foe.x += key(e, 0, -10, 90, -14, 420, 0); }); await after(440); return;
      }
      run(620, (e, c) => { if (e > 110 && e < 440) c.foe.pose = 'lunge'; c.foe.x += key(e, 0, 0, 160, 8, 250, -d2, 350, -d2 + (n > 0 ? 0 : 6), 620, 0); c.foe.y += key(e, 160, 0, 250, 3, 350, 0); }); await after(110); cue('cry'); await after(140); hit(); await after(370);
    }
    /** It isn't having a go at you at all. */
    async function dither(kind) {
      if (kind === 'lost') { run(900, (e, c) => { c.foe.flip = true; c.foe.x += Math.abs(Math.sin(e / 72)) * 7; c.foe.pose = Math.floor(e / 113) % 2 ? 'lunge' : ''; }); if (at) for (let i = 0; i < 4; i++) setTimeout(() => { if (at) { puff(at.foe.x + at.foe.w * 0.5, at.foe.mid, 2, '#d99a62'); rise('foe', '#', '#ff8a72', 1); cue('knock'); } }, still ? 0 : i * 210); await after(880); } else if (kind === 'off') { rise('foe', '?', HUE.wis[1], 3); await after(420); }
    }

    // ---------------------------------------------------------------- each frame
    /** What its body says about what it's going to do next. */
    function brood(now, c) {
      const m = me.mood, a = now - moodAt;
      if (m && !['idle', 'off', 'lost', 'charge', 'honk', 'slam', 'spit', 'cloud'].includes(m)) { c.foe.x -= Math.max(0, Math.sin(a / 230)) * 3; c.foe.y += Math.max(0, Math.sin(a / 230)); }
      if (m === 'charge') { const k = a % 760; c.foe.pose = 'lunge'; c.foe.x += 6 + key(k, 0, 0, 110, 4, 240, -2, 330, 0); if (at && now - scraped > 760) { scraped = now; puff(at.foe.x + 10, at.foe.y, 3); } }
      if (m === 'slam') { const q = Math.min(1, a / 500), w = Math.sin(a / 60) * 0.012; c.foe.sy *= 1 + q * 0.12 + w; c.foe.sx *= 1 - q * 0.06 - w; }
      if (m === 'spit') { c.foe.x += 3 + Math.sin(a / 240) * 2; c.foe.sx *= 1 + Math.sin(a / 240) * 0.03; }
      if (m === 'cloud' && at && now - scraped > 420) { scraped = now; const f = at.foe; bit({ x: f.x + rnd(-0.4, 0.4) * f.w, y: f.y - rnd(4, 18), vx: rnd(-6, 6), vy: -16, ms: 900, alpha: 0.7, draw: (g, u, X, Z) => blob(g, X, Z, 1.5 + u * 2, 1.4 + u * 2, () => dust[0]) }); }
      if (m === 'honk') { const q = 1.05 + Math.sin(a / 300) * 0.035; c.foe.sx *= q; c.foe.sy *= q; }
      if (m === 'lost') { c.foe.flip = true; if (a % 1500 < 400) c.foe.y -= Math.sin((a % 1500) / 127) * 2; }
    }
    me.frame = () => {
      const now = clock(), c = { hero: { x: 0, y: 0, turn: 0, flash: 0, walk: 0, dir: 1, sx: 1, sy: 1, ghost: me.ghosts ? 1 : 0, alpha: 1 }, foe: { x: 0, y: 0, sx: 1, sy: 1, flash: 0, pose: '', flip: false, alpha: 1 }, shake: 0, dim: 0, red: 0, bold: 0, draw: [] };
      if (still) { if (me.down) c.hero.turn = -Math.PI / 2; if (me.gone) c.foe.alpha = 0; return c; }
      if (!me.gone) brood(now, c);
      for (let i = 0; i < acts.length; i++) { const a = acts[i], e = now - a.from; if (e >= a.ms) { acts.splice(i--, 1); continue; } a.fn(e, c); }
      if (me.going) { c.hero.walk = 1; c.hero.dir = me.going > 0 === (!at || at.way > 0) ? 1 : 2; } if (me.coming) { c.foe.y -= Math.abs(Math.sin(now / 62)) * 3; if (c.foe.pose !== 'lunge') c.foe.flip = me.coming > 0 === (!at || at.way > 0); }
      if ((me.going || me.coming) && at && now - stepped > 105) { stepped = now; if (me.going) puff(at.hero.now, at.hero.y, 1); if (me.coming) puff(at.foe.now, at.foe.y, 2); }
      if (me.bold) { c.dim = 0.42; c.bold = 1; if (at && now - sparked > 45) { sparked = now; const s = rnd(-14, 14); bit({ x: at.hero.now + s, y: at.hero.y - rnd(0, 26), vy: rnd(-70, -30), ms: 480, draw: (g, u, X, Z) => R(g, Math.round(X), Math.round(Z), 2, u < 0.5 ? 4 : 2, u < 0.4 ? '#ffc2dc' : '#ff7ab8') }); } }
      else if (me.edge && at && now - sparked > 170) { sparked = now; const s = rnd(-13, 13); bit({ x: at.hero.now + s, y: at.hero.y - rnd(2, 30), vy: -26, ms: 640, draw: (g, u, X, Z) => { const w = u > 0.3 && u < 0.7 ? 1 : 0; R(g, Math.round(X) - w, Math.round(Z), 1 + 2 * w, 1, '#ffe06a'); R(g, Math.round(X), Math.round(Z) - w, 1, 1 + 2 * w, '#fff8c4'); } }); }
      if (me.down) { const k = Math.min(1, (now - me.down) / 360); c.hero.turn = -soft(k) * (Math.PI / 2); c.hero.ghost = 0; }
      if (me.gone) { const e = now - me.gone; if (bird) { c.foe.flip = true; c.foe.x += (e / 1000) ** 2 * 260 + e * 0.05; c.foe.y -= Math.abs(Math.sin(e / 58)) * 5; if (e < 1300 && at && now - stepped > 70) { stepped = now; puff(at.foe.now, at.foe.y, 2); fluff(at.foe.now, at.foe.mid, 1); } } else { const k = Math.min(1, e / 700); c.foe.sy *= 1 - k * 0.8; c.foe.alpha = 1 - k; } }
      return c;
    };
    /** Everything that's flying about, over the top of the two of them. */
    me.over = (g, c) => {
      const now = clock(); for (const [who, t0] of me.walls) { const q = spotOf(who); if (q) { const u = still ? 1 : Math.min(1, (now - t0) / FALL); wardrobe(g, before(q), q.y - (1 - u * u) * (q.y + 6)); } }
      if (me.mark && at && !me.gone && me.mood !== 'gone') { const [x, y] = weak(), k = still ? 5 : 5 + Math.sin(now / 240); ringOf(g, x, y, k + 1, 0, 6.283, '#2b1c38', 2); ringOf(g, x, y, k, 0, 6.283, '#ffe06a', 1); R(g, Math.round(x), Math.round(y), 1, 1, '#fff8c4'); }
      for (const d of c.draw) { d(g); g.globalAlpha = 1; }
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i], e = now - b.t0; if (e < 0) continue; if (e >= b.ms) { bits.splice(i--, 1); continue; }
        const t = e / 1000, slow = b.drag ? (1 - Math.exp(-b.drag * t)) / b.drag : t; let y = b.y + b.vy * slow + (b.g * t * t) / (b.drag ? 2 + b.drag * 2 : 2); if (b.floor && y > b.floor) y = b.floor - Math.abs(Math.sin((y - b.floor) / 9)) * 3;
        g.globalAlpha = b.alpha || 1; b.draw(g, e / b.ms, b.x + b.vx * slow, y, e); g.globalAlpha = 1;
      }
    };
    return Object.assign(me, Y, {
      strike, dither, smash, foeHit, heroHit, heroSafe, token, puff, shake, wear,
      think(m) { if (m !== me.mood) { me.mood = m; moodAt = clock(); } },
      /** It loses sight of you. */
      vanish() { if (at) puff(at.hero.x, at.hero.y - 14, 9, '#cfc4da'); run(760, (e, c) => { c.hero.alpha *= key(e, 0, 1, 90, 0.12, 520, 0.12, 760, 1); }); },
      /** You aren't going anywhere. */
      stand() { run(1100, (e, c) => { c.hero.sx *= key(e, 0, 1, 160, 1.14, 900, 1.14, 1100, 1); c.hero.sy *= key(e, 0, 1, 160, 0.95, 900, 0.95, 1100, 1); }); },
      fall() { me.down = clock(); shake(4); }, leave() { me.gone = clock(); me.mood = ''; },
    });
  }
  return { stage, BITS, LOBBED };
})();
