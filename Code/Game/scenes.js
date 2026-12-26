/*
 * The cut scenes: what happened at the table, in the places where it happened.
 *
 * Each one plays the first time that a character walks into the place, and it
 * can be watched again from the Codex. The players have agreed to have what they
 * said tightened for these. A line marked `exact` is word for word, and it names the
 * log that it is in. Any other line says shortly what the log says happened.
 *
 * tools/check-film.mjs holds every scene to thirty seconds, looks up the exact
 * lines, and sees that everybody stays inside the room. film.js says what a
 * beat can have in it.
 */
window.QT_SCENES = (() => {
  // The party, as they were. They are drawn as they are in the camp, without what has happened to them since.
  const party = {
    pudge: { npc: 'pudge', look: { bandage: false } }, iter: { npc: 'iter' }, bob: { npc: 'bob' }, lark: { npc: 'lark' },
  };
  // The face that Finnegan was born with. The one that he has now is the opposite in every feature: fair, and flat in the nose.
  const finnegan = { name: 'Finnegan', voice: { pitch: 1.05, pace: 1.12 }, look: { size: 's', skin: '#dca37e', hair: '#3a2430', beard: '#4a2f36', chin: 'trim', top: '#7a8a5a', legs: '#4a3a34', cut: 'short', waistcoat: '#8a4a3a' } };

  return {
    // Session Zero, in the tavern in Hamlet. The mushroom and the hole are still there.
    barley: {
      name: 'The envelope', place: 'The Hamlet Tavern', when: 'Before you got here', map: 'barley', src: 'Sessions/Session Zero.md',
      music: 'tavern', amb: 'tavern', hour: 20, cam: [9.4, 5],
      // The room before, and after. Anything that is not here is as the map has it. The toadstools came up later.
      was: { '-': '_', '*': '_', O: '_', M: '_', m: '_', 'Ꮋ': '_', 'Ꮌ': '_' }, then: { '*': '-', M: '-', m: '-' },
      put: { '13,3': 'o', '12,3': 's', '14,3': 's' },
      cast: {
        finnegan: { ...finnegan, at: [9, 5.4], dir: 1 },
        pudge: { ...party.pudge, at: [11, 5.2], dir: 2 }, bob: { ...party.bob, at: [12.6, 6.2], dir: 2 },
        iter: { ...party.iter, at: [12.6, 4.5], dir: 2 }, lark: { ...party.lark, at: [8, 3.9], dir: 1 },
        barley: { npc: 'barley', at: [4, 2], dir: 0 },
        farmer: { at: [2.9, 5.1], dir: 0, look: { size: 'm', skin: '#e2b08c', hair: '#8a5a3a', top: '#6f8a4a', legs: '#4a3a34', hat: 'straw' } },
        drinker: { at: [5, 6.3], dir: 2, look: { size: 's', skin: '#d8a080', hair: '#c8783a', top: '#a8503f', legs: '#3b2a1e', beard: '#c8783a' } },
      },
      beats: [
        { say: { who: 'finnegan', text: 'Here it is! The deed to my new farm!', mood: 'pleased' }, do: [
          { at: 0.5, throw: 'envelope', from: [9.4, 5], to: [10.6, 5], up: 12, in: 0.45 }, { at: 0.95, throw: 'envelope', from: [10.6, 5], to: [10.6, 5], in: 1.5 }, { at: 0.95, fx: 'paper' },
        ] },
        { say: { who: 'pudge', text: 'It is one line long.' }, do: [
          { cam: [10.6, 4.6], zoom: 2 }, { face: 'pudge', dir: 0 }, { throw: 'letter', from: [11, 5.3], to: [11, 5.3], in: 1.65 }, { fx: 'page' },
        ] },
        { for: 1.7, do: [
          { rune: [11, 5.2] }, { fx: 'sigil' }, { at: 0.55, flash: '#c2202a', in: 0.6 }, { at: 0.55, fx: 'boom' }, { at: 0.55, shake: 4, in: 0.6 }, { at: 0.55, cam: [10.6, 5], zoom: 1 },
          { at: 0.62, fx: 'crystalfall' }, { at: 0.7, puff: 'violet', on: [11, 5], size: 12 },
          { at: 0.6, go: 'finnegan', to: [8.4, 5.6], up: 8, in: 0.3 }, { at: 0.95, face: 'finnegan', dir: 1 }, { at: 0.6, go: 'bob', to: [13, 6.4], up: 6, in: 0.3 }, { at: 0.95, face: 'bob', dir: 2 },
          { at: 0.6, go: 'iter', to: [13, 4.4], up: 6, in: 0.3 }, { at: 0.95, face: 'iter', dir: 2 }, { at: 0.6, go: 'lark', to: [7.6, 3.8], up: 8, in: 0.3 }, { at: 0.95, face: 'lark', dir: 1 },
          { at: 0.9, face: 'farmer', dir: 1 }, { at: 1, face: 'drinker', dir: 1 }, { at: 1.1, face: 'barley', dir: 1 },
        ] },
        { say: { who: 'pudge', text: 'That was written to kill whoever read it. My armour ate it.', mood: 'cross' }, do: [{ face: 'pudge', dir: 2 }] },
        { say: { who: 'finnegan', text: 'But the College gave it to me!' }, do: [{ at: 0.2, face: 'finnegan', dir: 0 }, { at: 0.8, face: 'finnegan', dir: 1 }] },
        { say: { who: 'bob', text: 'Killing Finnegan seems to be of interest to my master.', part: 'seems to be of interest to my master', exact: 'Sessions/Session Zero.md' }, do: [
          { cam: [11.2, 5.1], zoom: 2 }, { at: 0.3, go: 'bob', to: [12.1, 6.3], in: 0.5 }, { at: 1.5, face: 'pudge', dir: 1 }, { at: 1.7, face: 'iter', dir: 0 }, { at: 2.2, face: 'lark', dir: 0 }, { at: 2.5, face: 'finnegan', dir: 0 },
        ] },
        { say: { who: 'lark', text: 'Finnegan, you\'re one of us!', exact: 'Sessions/Session Zero.md', mood: 'pleased' }, for: 2.5, do: [
          { music: 'fight' }, { cam: [9.4, 5], zoom: 1 }, { go: 'finnegan', to: [7.6, 7.6], in: 0.45 }, { at: 0.1, go: 'lark', to: [7.4, 5.6], in: 0.4 }, { at: 0.55, puff: 'violet', on: [7.6, 7.6], size: 16, in: 1.1 }, { at: 0.55, fx: 'puff' },
          { at: 0.95, throw: 'squirrel', from: [7.4, 5.6], to: [7.9, 7.4], up: 14, in: 0.35 }, { at: 1.3, fx: 'snip' }, { at: 1.3, throw: 'squirrel', from: [7.9, 7.4], to: [5.6, 7.6], up: 16, in: 0.5 },
          { at: 1.3, go: 'finnegan', to: [9.4, 7.4], in: 0.35 }, { at: 1.65, go: 'finnegan', to: [13.4, 7.3], in: 0.55 }, { at: 0.3, face: 'pudge', dir: 0 }, { at: 0.4, face: 'bob', dir: 2 }, { at: 1.9, face: 'bob', dir: 0 }, { at: 1.2, go: 'pudge', to: [9.8, 4.5], in: 0.5 }, { at: 1.8, face: 'pudge', dir: 0 },
          { at: 2.2, go: 'finnegan', to: [13.5, 5.4], in: 0.3 },
        ] },
        { say: { who: 'iter', text: 'Mind the floor, darlings.' }, for: 1.7, do: [
          { go: 'iter', to: [13.9, 5.5], in: 0.5 }, { at: 0.5, face: 'iter', dir: 2 }, { go: 'finnegan', to: [9.6, 5.4], in: 0.7 }, { at: 0.7, go: 'finnegan', to: [9.4, 7], in: 0.35 }, { at: 1.05, go: 'finnegan', to: [11, 6.6], in: 0.45 },
          { at: 0.2, go: 'bob', to: [13.2, 7.5], in: 0.4 }, { at: 0.7, face: 'bob', dir: 2 }, { at: 0.5, shake: 1.5, in: 1.2 }, { at: 0.5, fx: 'rumble' },
        ] },
        { for: 2.1, do: [
          { rise: 'bigmush', on: [11, 6], in: 0.35 }, { wreck: [11, 6] }, { fx: 'boom', pitch: 0.6 }, { fx: 'thunk' }, { shake: 6, in: 0.5 }, { puff: 'dust', on: [11, 6], size: 34, in: 1 },
          { go: 'finnegan', to: [9.6, 5.8], up: 92, in: 1.15, spin: true }, { at: 0.56, fx: 'thud', pitch: 1.3 }, { at: 0.56, shake: 3 }, { at: 0.56, puff: 'dust', on: [10.3, 1.2], size: 12 },
          { at: 1.15, look: 'finnegan', lie: 1 }, { at: 1.15, fx: 'thud' }, { at: 1.15, shake: 3 }, { at: 1.15, puff: 'dust', on: [9.6, 6], size: 12, in: 0.6 },
          { at: 0.1, go: 'pudge', to: [8.2, 4.4], up: 6, in: 0.4 }, { at: 0.5, face: 'pudge', dir: 1 }, { at: 0.6, go: 'lark', to: [6.6, 5.4], in: 0.4 }, { at: 1, face: 'lark', dir: 1 }, { at: 0.2, face: 'farmer', dir: 1 },
          { at: 1.3, go: 'bob', to: [12.7, 7.6], in: 0.3 }, { at: 1.6, go: 'bob', to: [11.6, 7.6], in: 0.45 },
        ] },
        { say: { who: 'bob', text: 'I will protect him!' }, for: 2.5, do: [
          { go: 'bob', to: [10.9, 7], in: 0.75 }, { at: 0.75, look: 'bob', lie: 2 }, { at: 0.75, fx: 'rope' }, { at: 0.75, go: 'bob', to: [9.7, 5.9], up: 26, in: 0.5 }, { at: 1.25, fx: 'thud', pitch: 0.7 }, { at: 1.25, fx: 'thunk' }, { at: 1.25, shake: 5, in: 0.45 }, { at: 1.25, puff: 'dust', on: [9.7, 6.1], size: 20 },
        ] },
        { say: { who: 'barley', text: 'Who\'s paying for my floor?', mood: 'cross' }, for: 2.1, do: [{ cam: [5, 2.5], zoom: 2 }, { face: 'barley', dir: 0 }, { face: 'pudge', dir: 2 }, { at: 0.1, face: 'iter', dir: 2 }, { at: 0.2, face: 'lark', dir: 3 }, { at: 0.5, face: 'farmer', dir: 3 }] },
        { for: 2.5, do: [
          { cam: [9.4, 5], zoom: 1 }, { face: 'lark', dir: 1 }, { throw: 'bomb', from: [6.6, 5.2], to: [8.6, 6.4], up: 22, in: 0.4 }, { at: 0.4, puff: 'grey', on: [8.6, 6.4], size: 26 }, { at: 0.4, fx: 'puff', pitch: 0.6 }, { at: 0.4, fx: 'gust' }, { at: 0.35, smoke: true, in: 0.75 },
          { at: 1.25, now: true },
        ] },
      ],
    },
  };
})();
