/*
 * Runes that you draw. This knows their shapes, and how well one was drawn.
 *
 *   QT_RUNE.RUNES[id]        -> { name, path }: the points that the line goes through, in a box of 100 by 100
 *   QT_RUNE.line(id)         -> the same line, made smooth: [[x, y], ...], evenly spaced
 *   QT_RUNE.stops(id)        -> where on that line each of the points of its path comes
 *   QT_RUNE.judge(id, drawn) -> { bonus, word, flick, back }: `drawn` is [[x, y, ms], ...]
 *   QT_RUNE.keys(id)         -> the ways to go, one after another, for somebody with arrow keys: [[dx, dy], ...]
 *   QT_RUNE.fits(way, dir)   -> would that arrow do? 0 down, 1 right, 2 left, 3 up
 *   QT_RUNE.judgeKeys(id, blots, flick) -> the same answer as `judge`
 *
 * Canon: the magic is in the ink, and somebody who copies a rune exactly is doing
 * magic. What takes years is the flick, "because the motion of the line is part of
 * the shape" (Lore/Magic System.md). So a rune has a beginning and an end, it is
 * drawn without lifting the pen, and it ends fast. The three shapes are made up.
 *
 * Nothing here draws or listens. tools/check-rune.mjs draws each one thousands of
 * times, well and badly.
 */
window.QT_RUNE = (() => {
  const RUNES = {
    // A lamp: out from the middle, once round, and away.
    light: { name: 'Light', path: [[50, 54], [60, 46], [50, 36], [35, 42], [31, 58], [42, 72], [60, 73], [73, 60], [76, 42], [84, 14]] },
    // A stitch: down through, back over itself, and through again.
    mend: { name: 'Mending', path: [[14, 30], [30, 62], [46, 76], [56, 60], [44, 44], [32, 58], [46, 76], [66, 70], [78, 48], [88, 20]] },
    // A wall with somebody inside it: up, over, down, and shut.
    ward: { name: 'Ward', path: [[22, 84], [18, 50], [30, 22], [54, 14], [76, 28], [82, 56], [70, 80], [50, 74], [44, 56], [56, 44], [92, 42]] },
  };
  // The greater light rune, which takes two people (greater.js). These are the left half of each of its three
  // strokes, and the right half is the same thing in a mirror. The middle of the whole rune is at x = MID.
  const MID = 90, HALVES = {
    ring: { name: 'The ring', path: [[90, 86], [64, 83], [42, 70], [33, 49], [40, 28], [62, 15], [90, 12]] },
    lamp: { name: 'The lamp', path: [[90, 76], [62, 70], [44, 52], [52, 32], [74, 28], [82, 46], [66, 58], [34, 60]] },
    flick: { name: 'The flick', path: [[90, 50], [74, 62], [60, 52], [68, 36], [56, 24], [34, 26], [10, 10]] },
  };
  for (const [id, h] of Object.entries(HALVES)) { RUNES[`${id}L`] = { name: `${h.name}, on the left`, path: h.path }; RUNES[`${id}R`] = { name: `${h.name}, on the right`, path: h.path.map(([x, y]) => [100 - x, y]) }; }
  const N = 72; // points along a line
  const MOST = 3;
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const clamp = (v) => Math.max(0, Math.min(1, v));

  /** The same line, as `n` points the same distance apart. */
  function even(pts, n) {
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + far(pts[i], pts[i - 1]));
    const all = at[at.length - 1], out = []; if (!all) return pts.length ? Array.from({ length: n }, () => pts[0].slice(0, 2)) : [];
    for (let k = 0, i = 1; k < n; k++) {
      const want = (all * k) / (n - 1);
      while (i < pts.length - 1 && at[i] < want) i++;
      const f = at[i] === at[i - 1] ? 0 : (want - at[i - 1]) / (at[i] - at[i - 1]);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
    }
    return out;
  }
  const length = (pts) => pts.reduce((n, p, i) => (i ? n + far(p, pts[i - 1]) : 0), 0);

  /** Through every point, with no corners (Catmull-Rom). */
  const lines = {}, stop = {};
  const stops = (id) => { line(id); return stop[id]; };
  function line(id) {
    if (lines[id]) return lines[id];
    const p = RUNES[id].path, out = [], mark = [];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
      mark.push(out.length);
      for (let k = 0; k < 14; k++) { const t = k / 14; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
    }
    mark.push(out.length); out.push(p[p.length - 1]);
    const all = length(out); stop[id] = mark.map((i) => Math.round((length(out.slice(0, i + 1)) / all) * (N - 1)));
    return (lines[id] = even(out, N));
  }

  /** How far apart two lines are, on average, going along them together. A line that runs a little ahead or behind is let off. */
  function apart(a, b) {
    const slack = 5, one = (p, q) => p.reduce((sum, pt, i) => { let best = Infinity; for (let j = Math.max(0, i - slack); j <= Math.min(N - 1, i + slack); j++) best = Math.min(best, far(pt, q[j])); return sum + best; }, 0) / N;
    return Math.max(one(a, b), one(b, a));
  }
  const WORDS = ['It\'s a rune, just about.', 'Anybody could read that.', 'That\'s a neat piece of work.', 'It\'s neat, and it has the flick.'];
  const verdict = (neat, flick) => { const n = neat >= 0.72 ? 2 : neat >= 0.42 ? 1 : 0, bonus = Math.min(MOST, n + (n && flick ? 1 : 0)); return { neat, flick: !!flick, bonus, back: false, word: n === 1 && flick ? 'It\'s wobbly, but it has the flick.' : WORDS[bonus] }; };

  /** Is there enough of a line here to be the whole rune? */
  const whole = (id, drawn) => drawn.length > 3 && length(drawn) > length(line(id)) * 0.8 && far(drawn[drawn.length - 1], line(id)[N - 1]) < 22;

  function judge(id, drawn) {
    const want = line(id), got = even(drawn, N), miss = apart(want, got);
    const back = apart(want, [...got].reverse()) < miss * 0.6;
    // The flick: the last fifth of the line, in a good deal less than a fifth of the time.
    const all = length(drawn), t0 = drawn[0][2], took = drawn[drawn.length - 1][2] - t0;
    let gone = 0, i = 1; for (; i < drawn.length && gone < all * 0.8; i++) gone += far(drawn[i], drawn[i - 1]);
    const last = drawn[drawn.length - 1][2] - drawn[Math.min(i, drawn.length) - 1][2];
    const flick = took > 250 && last < took * 0.13;
    return back ? { ...verdict(0, false), back: true, word: 'You drew it from the wrong end.' } : verdict(clamp(1 - (miss - 1.5) / 8), flick);
  }

  const keys = (id) => RUNES[id].path.slice(1).map((p, i) => [p[0] - RUNES[id].path[i][0], p[1] - RUNES[id].path[i][1]]);
  const DIRS = [[0, 1], [1, 0], [-1, 0], [0, -1]];
  /** On a slant, either of its two arrows will do. */
  const fits = ([dx, dy], dir) => (DIRS[dir][0] * dx + DIRS[dir][1] * dy) / Math.hypot(dx, dy) > 0.38;
  const judgeKeys = (id, blots, flick) => verdict(clamp(1 - blots * 0.2), flick);

  return { RUNES, MOST, MID, line, stops, whole, judge, keys, fits, judgeKeys, length };
})();
