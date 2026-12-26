/*
 * The cut scenes: what happened at the table, in the places where it happened.
 *
 * Each one plays the first time that a character walks into the place, and it
 * can be watched again from the Codex. The players have agreed to have what they
 * said tightened for these. A line is marked `exact` if it is word for word in a log,
 * and names the log, or `heard` if it is word for word in the recording of a session,
 * and names the session. `part` is for when only some of the line is. Any other line
 * says shortly what happened. The recordings are the table's own, and are not in the vault.
 *
 * First there is a screen that says what has been going on (`intro`), and how long ago
 * it was: `ago` is in days, back from the morning that the game begins. That is around
 * 20 December, by the logs. `hour` is the time of day.
 *
 * tools/check-film.mjs looks up the lines, and sees that there is time to read them, and
 * that everybody stays inside the room. film.js says what a beat can have in it.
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
      name: 'The envelope', place: 'The Hamlet Tavern', map: 'barley', src: 'Sessions/Session Zero.md', ago: 74, hour: 20, moon: 2,
      intro: 'Finnegan, a munchkin, has hired four strangers to fetch an envelope for him. They\'ve found it, here in Hamlet. Now he wants to open it.',
      music: 'tavern', amb: 'tavern', cam: [9.4, 5],
      // The room before, and after. Anything that is not here is as the map has it. The toadstools came up later.
      was: { '-': '_', '*': '_', O: '_', M: '_', m: '_', 'Ꮋ': '_', 'Ꮌ': '_' }, then: { '*': '-', M: '-', m: '-' },
      put: { '13,3': 'o', '12,3': 's', '14,3': 's' },
      cast: {
        finnegan: { ...finnegan, at: [9, 5.5], dir: 1 }, lark: { ...party.lark, at: [10.1, 5.3], dir: 2 },
        pudge: { ...party.pudge, at: [11.5, 5.2], dir: 2 }, bob: { ...party.bob, at: [12.8, 6.2], dir: 2 }, iter: { ...party.iter, at: [12.6, 4.4], dir: 2 },
        barley: { npc: 'barley', at: [4, 2], dir: 0 },
        farmer: { at: [2.9, 5.1], dir: 0, look: { size: 'm', skin: '#e2b08c', hair: '#8a5a3a', top: '#6f8a4a', legs: '#4a3a34', hat: 'straw' } },
        drinker: { at: [5, 6.3], dir: 2, look: { size: 's', skin: '#d8a080', hair: '#c8783a', top: '#a8503f', legs: '#3b2a1e', beard: '#c8783a' } },
      },
      beats: [
        { say: { who: 'finnegan', text: 'Give me, give me, give me!', mood: 'pleased', heard: 'session 0' }, for: 2.3, do: [
          { throw: 'envelope', from: [10, 4], to: [10, 4], in: 2.3 }, { at: 0.3, go: 'finnegan', to: [9.1, 5.5], up: 13, in: 0.45 }, { at: 0.9, go: 'finnegan', to: [9.2, 5.5], up: 15, in: 0.45 }, { at: 1.5, go: 'finnegan', to: [9.1, 5.5], up: 13, in: 0.45 },
          { at: 0.3, fx: 'land', v: 0.4 }, { at: 0.9, fx: 'land', v: 0.4 }, { at: 1.5, fx: 'land', v: 0.4 },
        ] },
        { say: { who: 'pudge', text: 'I will break the seal.', heard: 'session 0' }, for: 2.1, do: [
          { face: 'lark', dir: 1 }, { throw: 'envelope', from: [10, 4], to: [11.5, 5], up: 10, in: 0.4 }, { at: 0.4, fx: 'paper' }, { at: 0.45, cam: [11.2, 4.7], zoom: 2 }, { at: 0.4, face: 'pudge', dir: 0 }, { at: 0.4, throw: 'envelope', from: [11.5, 5.3], to: [11.5, 5.3], in: 0.8 }, { at: 1.2, throw: 'letter', from: [11.5, 5.3], to: [11.5, 5.3], in: 0.9 }, { at: 1.2, fx: 'page' },
        ] },
        { for: 1.7, do: [
          { rune: [11.5, 5.2] }, { fx: 'sigil' }, { at: 0.55, flash: '#c2202a', in: 0.6 }, { at: 0.55, fx: 'boom' }, { at: 0.55, shake: 4, in: 0.6 }, { at: 0.55, cam: [10.6, 5], zoom: 1 },
          { at: 0.62, fx: 'crystalfall' }, { at: 0.7, puff: 'violet', on: [11.5, 5], size: 12 },
          { at: 0.6, go: 'finnegan', to: [8.4, 5.6], up: 8, in: 0.3 }, { at: 0.95, face: 'finnegan', dir: 1 }, { at: 0.6, go: 'bob', to: [13.2, 6.4], up: 6, in: 0.3 }, { at: 0.95, face: 'bob', dir: 2 },
          { at: 0.6, go: 'iter', to: [13, 4.3], up: 6, in: 0.3 }, { at: 0.95, face: 'iter', dir: 2 }, { at: 0.6, go: 'lark', to: [8.8, 4.1], up: 8, in: 0.3 }, { at: 0.95, face: 'lark', dir: 1 },
          { at: 0.9, face: 'farmer', dir: 1 }, { at: 1, face: 'drinker', dir: 1 }, { at: 1.1, face: 'barley', dir: 1 },
        ] },
        { say: { who: 'pudge', text: 'It damages whoever reads it. I just saved your life.', part: 'I just saved your life', heard: 'session 0' }, do: [{ face: 'pudge', dir: 2 }] },
        { say: { who: 'finnegan', text: 'Well, paper cuts are very dangerous.', part: 'Paper cuts are very dangerous', heard: 'session 0' }, do: [{ at: 0.1, go: 'iter', to: [9.8, 4.4], in: 0.9 }, { at: 1, go: 'iter', to: [9.4, 5.5], in: 0.4 }] },
        { say: { who: 'iter', text: 'You idiot! You almost died! It was trying to kill you!', part: 'You almost died', heard: 'session 0', mood: 'cross' }, do: [
          { cam: [9.2, 4.7], zoom: 2 }, { face: 'iter', dir: 2 }, { at: 0.05, lift: 'finnegan', up: 13, in: 0.25 }, { at: 0.05, fx: 'land', v: 0.4 }, { at: 0.9, shake: 1, in: 0.4 },
        ] },
        { say: { who: 'finnegan', text: 'No! The wizards told me it was the deeds of my new farmstead.', part: 'The wizards told me it was the deeds of my new farmstead', heard: 'session 0' } },
        { say: { who: 'iter', text: 'And that\'s why you\'re an idiot.', part: 'And that\'s why you\'re a', heard: 'session 0' }, for: 2.3, do: [{ at: 1.5, lift: 'finnegan', up: 0, in: 0.4 }, { at: 1.9, fx: 'thunk', v: 0.5 }] },
        { say: { who: 'bob', text: 'Pudge, your College wants him dead. So we kill him?' }, do: [
          { cam: [12, 5.1], zoom: 2 }, { at: 0.2, go: 'bob', to: [12.7, 6.1], in: 0.5 }, { at: 0.5, face: 'pudge', dir: 1 },
        ] },
        { say: { who: 'pudge', text: 'That seems to be of interest to my master.', heard: 'session 0' }, do: [{ at: 0.1, face: 'pudge', dir: 0 }] },
        { say: { who: 'finnegan', text: 'What?', heard: 'session 0' }, for: 1.1, do: [{ cam: [8.9, 4.7], zoom: 2 }, { face: 'finnegan', dir: 0 }, { face: 'iter', dir: 1 }, { face: 'lark', dir: 1 }] },
        { for: 2.6, do: [
          { music: 'fight' }, { cam: [9.4, 5], zoom: 1 }, { go: 'finnegan', to: [7.6, 7.6], in: 0.45 }, { at: 0.1, go: 'lark', to: [7.4, 5.6], in: 0.4 }, { at: 0.55, puff: 'violet', on: [7.6, 7.6], size: 16, in: 1.1 }, { at: 0.55, fx: 'puff' },
          { at: 0.95, throw: 'squirrel', from: [7.4, 5.6], to: [7.9, 7.4], up: 14, in: 0.35 }, { at: 1.3, fx: 'snip' }, { at: 1.3, throw: 'squirrel', from: [7.9, 7.4], to: [5.6, 7.6], up: 16, in: 0.5 },
          { at: 1.3, go: 'finnegan', to: [9.4, 7.4], in: 0.35 }, { at: 1.65, go: 'finnegan', to: [13.4, 7.3], in: 0.55 }, { at: 0.3, face: 'pudge', dir: 0 }, { at: 0.4, face: 'bob', dir: 2 }, { at: 1.9, face: 'bob', dir: 0 }, { at: 1.2, go: 'pudge', to: [9.8, 4.5], in: 0.5 }, { at: 1.8, face: 'pudge', dir: 0 },
          { at: 0.3, go: 'iter', to: [9.6, 4.3], in: 0.3 }, { at: 0.6, go: 'iter', to: [13.9, 4.3], in: 0.9 }, { at: 1.5, face: 'iter', dir: 0 }, { at: 2.2, go: 'finnegan', to: [13.5, 5.6], in: 0.3 },
        ] },
        { say: { who: 'iter', text: 'Bob! No, don\'t kill him!', part: 'No, don\'t kill him', heard: 'session 0', mood: 'cross' }, for: 1.9, do: [
          { go: 'iter', to: [14, 5.4], in: 0.4 }, { at: 0.4, face: 'iter', dir: 2 }, { go: 'finnegan', to: [9.6, 5.4], in: 0.7 }, { at: 0.7, go: 'finnegan', to: [9.4, 7], in: 0.35 }, { at: 1.05, go: 'finnegan', to: [11, 6.6], in: 0.45 },
          { at: 0.2, go: 'bob', to: [13.2, 7.5], in: 0.4 }, { at: 0.7, face: 'bob', dir: 2 }, { at: 0.5, shake: 1.5, in: 1.3 }, { at: 0.5, fx: 'rumble' },
        ] },
        { for: 1.5, do: [
          { rise: 'bigmush', on: [11, 6], in: 0.35 }, { wreck: [11, 6] }, { fx: 'boom', pitch: 0.6 }, { fx: 'thunk' }, { shake: 6, in: 0.5 }, { puff: 'dust', on: [11, 6], size: 34, in: 1 },
          { go: 'finnegan', to: [9.6, 5.8], up: 92, in: 1.15, spin: true }, { at: 0.56, fx: 'thud', pitch: 1.3 }, { at: 0.56, shake: 3 }, { at: 0.56, puff: 'dust', on: [10.3, 1.2], size: 12 },
          { at: 1.15, look: 'finnegan', lie: 1 }, { at: 1.15, fx: 'thud' }, { at: 1.15, shake: 3 }, { at: 1.15, puff: 'dust', on: [9.6, 6], size: 12, in: 0.6 },
          { at: 0.1, go: 'pudge', to: [8.2, 4.4], up: 6, in: 0.4 }, { at: 0.5, face: 'pudge', dir: 1 }, { at: 0.6, go: 'lark', to: [6.6, 5.4], in: 0.4 }, { at: 1, face: 'lark', dir: 1 }, { at: 0.2, face: 'farmer', dir: 1 },
        ] },
        { say: { who: 'iter', text: 'We\'re just trying to lightly maim him!', part: 'We\'re just trying to lightly maim', heard: 'session 0' }, for: 2.4, do: [{ at: 1, go: 'bob', to: [12.7, 7.6], in: 0.3 }, { at: 1.4, go: 'bob', to: [11.6, 7.6], in: 0.45 }] },
        { say: { who: 'bob', text: 'This man shall not be touched!', part: 'This man shall not be', heard: 'session 0' }, for: 2.9, do: [
          { at: 0.3, go: 'bob', to: [10.9, 7], in: 0.75 }, { at: 1.05, look: 'bob', lie: 2 }, { at: 1.05, fx: 'rope' }, { at: 1.05, go: 'bob', to: [9.7, 5.9], up: 26, in: 0.5 }, { at: 1.55, fx: 'thud', pitch: 0.7 }, { at: 1.55, fx: 'thunk' }, { at: 1.55, shake: 5, in: 0.45 }, { at: 1.55, puff: 'dust', on: [9.7, 6.1], size: 20 },
        ] },
        { say: { who: 'barley', text: 'Look at my floor! Please leave.', part: 'Please leave', heard: 'session 0', mood: 'cross' }, for: 2.5, do: [{ cam: [5, 2.5], zoom: 2 }, { face: 'barley', dir: 0 }, { face: 'pudge', dir: 2 }, { at: 0.1, face: 'iter', dir: 2 }, { at: 0.2, face: 'lark', dir: 3 }, { at: 0.5, face: 'farmer', dir: 3 }] },
        { say: { who: 'iter', text: 'Yeah. I\'m so sorry.', part: 'I\'m so sorry', heard: 'session 0' }, for: 2, do: [{ cam: [9.4, 5], zoom: 1 }, { at: 1, face: 'lark', dir: 1 }] },
        { for: 2.5, do: [
          { throw: 'bomb', from: [6.6, 5.2], to: [8.6, 6.4], up: 22, in: 0.4 }, { at: 0.4, puff: 'grey', on: [8.6, 6.4], size: 26 }, { at: 0.4, fx: 'puff', pitch: 0.6 }, { at: 0.4, fx: 'gust' }, { at: 0.35, smoke: true, in: 0.75 },
          { at: 1.25, now: true },
        ] },
      ],
    },
  };
})();
