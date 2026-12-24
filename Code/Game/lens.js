/*
 * The lens rig: a lamp, a slide with a rune on it, three slots, and a drawer of rejects.
 *
 *   QT_LENS.LENSES           -> [{ id, name, does, m }]: `m` turns the picture, `two` makes two of it, `dark` puts it out
 *   QT_LENS.begin(n)         -> how the picture is before any lens is in: one of four, all of which need at least two lenses
 *   QT_LENS.see(from, ids)   -> { m, two, dark, right, words }: the picture on the wall, with those lenses in, in that order
 *   QT_LENS.put(m, [x, y])   -> where a point of a picture of 100 by 100 goes
 *
 * Nothing here draws or listens. tools/check-lens.mjs tries every way of filling the slots.
 */
window.QT_LENS = (() => {
  const SLOTS = 3;
  const LENSES = [
    { id: 'green', name: 'The green one', does: 'It turns the picture a quarter of the way round, to the right.', m: [0, -1, 1, 0] },
    { id: 'thick', name: 'The thick one', does: 'It swaps the top and the bottom.', m: [1, 0, 0, -1] },
    { id: 'chip', name: 'The chipped one', does: 'It swaps the left and the right.', m: [-1, 0, 0, 1] },
    { id: 'wavy', name: 'The wavy one', does: 'It makes two of everything. You only want one.', two: true },
    { id: 'no', name: 'The one marked NO', does: 'All that you can see is your own eye, and it\'s enormous.', dark: true },
  ];
  const by = (id) => LENSES.find((l) => l.id === id);
  const times = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]].map((n) => n + 0);
  const WORDS = { '1,0,0,1': 'the right way up', '0,-1,1,0': 'on its side, with its top to the right', '-1,0,0,-1': 'upside down', '0,1,-1,0': 'on its side, with its top to the left',
    '-1,0,0,1': 'back to front', '1,0,0,-1': 'upside down and back to front', '0,1,1,0': 'on its side and back to front, with its top to the left', '0,-1,-1,0': 'on its side and back to front, with its top to the right' };
  // From each of these, no one lens is enough.
  const FROM = [[0, 1, 1, 0], [-1, 0, 0, -1], [0, -1, -1, 0], [0, -1, 1, 0]];

  const begin = (n) => FROM[((n % FROM.length) + FROM.length) % FROM.length];
  function see(from, ids) {
    let m = from, two = false, dark = false;
    for (const id of ids.slice(0, SLOTS)) { const l = by(id); if (l.m) m = times(l.m, m); two = two || !!l.two; dark = dark || !!l.dark; }
    const right = !two && !dark && String(m) === '1,0,0,1';
    return { m, two, dark, right, words: dark ? 'There\'s no rune on the wall. There\'s only a very large eye, and it\'s yours.' : `The rune on the wall is ${WORDS[String(m)]}${two ? ', and there are two of it' : ''}.` };
  }
  const put = (m, [x, y]) => [50 + m[0] * (x - 50) + m[1] * (y - 50), 50 + m[2] * (x - 50) + m[3] * (y - 50)];
  return { LENSES, SLOTS, by, begin, see, put, WORDS };
})();
