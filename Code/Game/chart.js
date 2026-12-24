/*
 * The map in your pack: distances, days, and painting a sheet from atlas.js.
 * No page and no game state in here, so tools/check-world.mjs can run it too.
 *
 * A place is blank until somebody mentions it, in pencil until you have stood
 * there, and in ink after that. The official sheet comes with the
 * rivers, the railway and the City printed on it. Everything
 * else shows once you have been near it.
 */
window.QT_CHART = (() => {
  const A = window.QT_ATLAS;
  const PACE = 3.5;        // km an hour, with stops
  const WINDING = 1.1;     // how much longer the road is than a straight line
  const DAWN = 7, DUSK = 21;

  const where = (place) => (Array.isArray(place.at) ? place.at : A.points[place.at]);
  const km = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / 1000;
  const hours = (kilometres) => (kilometres * WINDING) / PACE;
  const byRail = (kilometres) => kilometres / 24; // the vault gives no speed. A gentle push

  /** Walk for so many hours from a time on the clock. You walk by day; a short way can be done in the dark. */
  function walk(clock, need) {
    let t = clock, left = need, nights = 0;
    if (need <= 2) return { clock: t + need, nights };
    for (;;) {
      const hr = ((t % 24) + 24) % 24;
      if (hr < DAWN || hr >= DUSK) { t += (DAWN - hr + 24) % 24; nights += 1; continue; }
      const today = Math.min(left, DUSK - hr);
      t += today; left -= today;
      if (left <= 1e-9) return { clock: t, nights };
    }
  }
  /** The next morning, for sleeping. */
  const morning = (clock) => { const hr = clock % 24; return clock + ((DAWN - hr + 24) % 24 || 24); };
  const isNight = (clock) => clock % 24 >= 19 || clock % 24 < 6;
  const dayOf = (clock) => Math.floor(clock / 24) + 1;
  const partOf = (clock) => { const hr = clock % 24; return hr < 5 ? 'night' : hr < 7 ? 'dawn' : hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : hr < 21 ? 'evening' : 'night'; };
  function spell(h) {
    if (h < 0.4) return 'a few minutes';
    if (h < 1.5) return 'about an hour';
    if (h < 7.5) return `about ${Math.round(h)} hours`;
    if (h <= DUSK - DAWN) return `a long day, about ${Math.round(h)} hours`;
    return `about ${Math.ceil(h / (DUSK - DAWN))} days`;
  }

  /** Where a place gets pencilled. People are vague: 1 to 2.2 km out, the same way every time. */
  function pencilled(id, at) {
    let x = 2166136261;
    for (const c of id) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
    const turn = ((x % 360) * Math.PI) / 180, off = 1000 + ((x >>> 9) % 1200);
    return [at[0] + Math.cos(turn) * off, at[1] + Math.sin(turn) * off];
  }

  // ------------------------------------------------------------- the sheets
  const INK = {
    p: '#efe0b6', s: '#7fa9b8', h: '#a5c6c4', r: '#6f9fb5', w: '#8fa56a', c: '#f2a0c4', o: '#d9ca9b', m: '#b39c7c', k: '#8f7a60', n: '#fbf6e8',
    v: '#a9743f', l: '#cdb07a', d: '#9a6a3c', t: '#3b2a1e', y: '#c98d62', b: '#cdb084', g: '#a9bb7a', q: '#f7efd6', j: '#d9c08a', a: '#6f5a3a',
    f: '#7a6650', z: '#e8c9b8', x: '#d08a78', i: '#f0dccb', e: '#c2452f',
  };
  const HIDDEN = { shire: 'wcovld', city: 'zxi' };
  // A sheet may bring its own colours (`ink`), and say what is not on it until you have been near it (`hidden`).
  const split = (ink) => Object.fromEntries(Object.entries(ink).map(([k, v]) => [k, [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))]));
  const plainInk = split(INK);
  const opened = {};
  /** One letter per pixel, unpacked once. */
  function open(id) {
    if (opened[id]) return opened[id];
    const s = A[id];
    const text = s.rows.map((r) => {
      const line = r.replace(/([a-z])([0-9A-Z]+)/g, (_, ch, n) => ch.repeat(parseInt(n, 36)));
      if (line.length !== s.w) throw new Error(`${id}: a row is ${line.length} wide, not ${s.w}`);
      return line;
    }).join('');
    return (opened[id] = { ...s, text });
  }
  const toSheet = (id, [x, y]) => { const s = A[id]; return [(x - s.x) / s.m, (y - s.y) / s.m]; };

  /**
   * Fill RGBA `data` with a sheet. `known` is what you have seen of it, in
   * metres: near = [[at, radius]], along = [[from, to, radius]].
   */
  function paint(id, data, known) {
    const s = open(id), hidden = s.hidden || HIDDEN[id], rgb = s.ink ? s.rgb || (s.rgb = split(s.ink)) : plainInk;
    const near = known.near.map(([at, r]) => [...toSheet(id, at), (r / s.m) ** 2]);
    const along = known.along.map(([a, b, r]) => [...toSheet(id, a), ...toSheet(id, b), (r / s.m) ** 2]);
    const seen = (x, y) => near.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < r)
      || along.some(([ax, ay, bx, by, r]) => {
        const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        return (x - ax - k * dx) ** 2 + (y - ay - k * dy) ** 2 < r;
      });
    for (let i = 0; i < s.text.length; i++) {
      const x = i % s.w, y = (i / s.w) | 0;
      let ch = s.text[i];
      if (hidden.includes(ch) && !seen(x, y)) ch = 'p';
      const c = rgb[ch], grain = ((x * 7 + y * 13) ^ (x * y)) % 11 === 0 ? -7 : 0, o = i * 4;
      data[o] = c[0] + grain; data[o + 1] = c[1] + grain; data[o + 2] = c[2] + grain; data[o + 3] = 255;
    }
  }
  return { where, km, hours, byRail, walk, morning, isNight, dayOf, partOf, spell, pencilled, open, toSheet, paint, size: (id) => A[id] };
})();
