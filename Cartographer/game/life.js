/*
 * Small signs of life: people turn round now and then, and sometimes walk a
 * step or two and come back.
 *
 *   QT_LIFE.tick(m, npcs, t, dt, { free, player, paused })
 *
 * Call it once a frame on the world map, with the people who are present.
 * `paused` is true while somebody is talking or a panel is open: a step that
 * is half done is finished, and nothing new begins. `free(x, y)` is false for anything a person must not stand on:
 * walls, doors, warps, signs, other people and the player. `t` is in
 * milliseconds and `dt` in seconds.
 *
 * It changes n.dir, n.x and n.y, which are always whole cells, and sets n.px,
 * n.py (where to draw them, in pixels) and n.f (which walking frame). Nobody
 * goes more than a couple of cells from n.home. `still: true` on somebody in
 * world.js keeps them exactly as they are.
 */
window.QT_LIFE = (() => {
  const TS = 16, SPEED = 34;                         // pixels a second: a stroll, under half the player's pace
  const DIRS = [[0, 1], [1, 0], [-1, 0], [0, -1]];   // down, right, left, up
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Each person has their own dice, so a crowd never turns all at once. */
  function dice(id) {
    let a = 2166136261;
    for (let i = 0; i < id.length; i++) a = Math.imul(a ^ id.charCodeAt(i), 16777619);
    return () => { a = (a + 0x6D2B79F5) | 0; let k = Math.imul(a ^ (a >>> 15), 1 | a); k = (k + Math.imul(k ^ (k >>> 7), 61 | k)) ^ k; return ((k ^ (k >>> 14)) >>> 0) / 4294967296; };
  }
  const toward = (n, x, y) => (Math.abs(x - n.x) > Math.abs(y - n.y) ? (x > n.x ? 1 : 2) : y > n.y ? 0 : 3);
  const counter = (m, x, y) => !!(m.cells[y] && m.cells[y][x] && m.cells[y][x].counter);

  function settle(m, n) {
    const roll = dice(n.def.id || n.def.name || 'somebody');
    n.home = { x: n.x, y: n.y, dir: n.dir };
    n.px = n.x * TS; n.py = n.y * TS; n.f = 0;
    n.life = {
      roll, step: 0, wait: 1 + roll() * 12, met: 0,
      serves: DIRS.some(([i, j]) => counter(m, n.x + i, n.y + j)),   // behind a counter: turns, and stays
      reach: n.def.party ? 1 : m.outdoor ? 2 : 1,
      walks: n.def.party ? 0.12 : 0.4,                              // how often a change is a step and not a turn
    };
  }

  /** Would somebody standing here cut the way past? True if the free cells round it are still joined to each other without it. */
  function roomToPass(free, x, y) {
    const ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([i, j]) => free(x + i, y + j));
    let sides = 0, runs = 0;
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 0 && ring[i]) sides++;
      if (ring[i] && !ring[(i + 7) % 8] && (i % 2 === 0 || ring[(i + 1) % 8])) runs++; // a corner alone leads nowhere
    }
    return sides >= 2 && runs <= 1;
  }

  function change(m, n, free, player) {
    const L = n.life, { roll } = L, home = n.home, away = Math.abs(n.x - home.x) + Math.abs(n.y - home.y);
    const near = Math.abs(player.x - n.x) + Math.abs(player.y - n.y) <= 2;
    if (!L.serves && !near && (away ? roll() < 0.7 : roll() < L.walks)) {
      const ways = [0, 1, 2, 3].filter((d) => {
        const x = n.x + DIRS[d][0], y = n.y + DIRS[d][1], off = Math.abs(x - home.x) + Math.abs(y - home.y);
        if (off > L.reach || (away && off > away && roll() < 0.6)) return false;
        if (Math.abs(player.x - x) + Math.abs(player.y - y) <= 1 || !free(x, y)) return false;
        return off === 0 || roomToPass(free, x, y);
      });
      if (ways.length) {
        n.dir = ways[Math.floor(roll() * ways.length)];
        n.x += DIRS[n.dir][0]; n.y += DIRS[n.dir][1];
        L.wait = 2 + roll() * 6;
        return;
      }
    }
    if (n.dir !== home.dir && roll() < (n.def.party || L.serves ? 0.85 : 0.5)) n.dir = home.dir;
    else { // a glance to one side; nobody spins right round
      const sides = n.dir === 0 || n.dir === 3 ? [1, 2] : [0, 3];
      n.dir = sides[Math.floor(roll() * 2)];
    }
    L.wait = n.dir === home.dir ? 8 + roll() * 16 : 1.6 + roll() * 3.4;
  }

  function tick(m, npcs, t, dt, { free, player, paused }) {
    for (const n of npcs) {
      if (!n.life) settle(m, n);
      const L = n.life, gx = n.x * TS, gy = n.y * TS;
      if (calm && calm.matches) { n.px = gx; n.py = gy; n.f = 0; continue; }
      if (n.px !== gx || n.py !== gy) { // half way through a step
        const go = SPEED * dt;
        n.px += Math.sign(gx - n.px) * Math.min(go, Math.abs(gx - n.px));
        n.py += Math.sign(gy - n.py) * Math.min(go, Math.abs(gy - n.py));
        L.step += dt * 5;
        n.f = n.px === gx && n.py === gy ? 0 : [1, 0, 2, 0][Math.floor(L.step) % 4];
        continue;
      }
      n.f = 0;
      if (n.def.still || paused) continue;
      const dx = player.x - n.x, dy = player.y - n.y, off = Math.abs(dx) + Math.abs(dy);
      const over = off === 2 && (!dx || !dy) && counter(m, n.x + dx / 2, n.y + dy / 2);
      if (off === 1 || over) { // company: look up, after a moment
        L.met += dt;
        if (L.met > 0.35 && L.met < 5) n.dir = toward(n, player.x, player.y);
        L.wait = Math.max(L.wait, 2.5);
        if (L.met < 5) continue;
      } else L.met = 0;
      L.wait -= dt;
      if (L.wait <= 0) change(m, n, free, player);
    }
  }
  return { tick };
})();
