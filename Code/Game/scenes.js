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

  const seamus = { name: 'Seamus', voice: { pitch: 1.05, pace: 1.12 }, look: { size: 's', skin: '#f2c8a4', hair: '#f0d070', top: '#7a8a5a', legs: '#4a3a34', cut: 'swept', waistcoat: '#8a4a3a', codex: 'Seamus' } };
  const snarfa = { name: 'Snarfa', voice: { pitch: 1.02, pace: 0.9, breath: 1.3 }, look: { size: 'm', skin: '#edb650', hair: '#c98838', top: '#9fc4e0', legs: '#f28a78', cut: 'short', dog: true, codex: 'Snarfa' } };
  const pirate = { voice: { pitch: 0.85, throat: 0.9 }, look: { size: 's', skin: '#dca37e', hair: '#5a2f2a', top: '#6a3f58', legs: '#2f2a3a', hat: 'cap', hatCol: '#2f2433', hold: 'blunderbuss', eyepatch: true } };

  return {
    // Session Zero, in the tavern in Hamlet. The mushroom and the hole are still there.
    barley: {
      name: 'The envelope', place: 'The Hamlet Tavern', map: 'barley', src: 'Sessions/Session Zero.md', ago: 72, hour: 20, moon: 2,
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
    // Session Zero, that first evening, and four in the morning after it. The table had the second half of it in Lark's tent.
    drum: {
      name: 'Two out of three', place: 'The Tavern', map: 'drum', src: 'Sessions/Session Zero.md', ago: 73, hour: 19, moon: 2, haze: 'grey',
      intro: 'Pudge has sat in the Tavern for a day and a half, waiting for a job to come in. Iter and Bob have only just met him. They came up out of the caves last night.',
      music: 'tavern', amb: 'tavern', cam: [8, 4.6],
      cast: {
        pudge: { ...party.pudge, at: [10.4, 4.4], dir: 2 }, iter: { ...party.iter, at: [8.4, 4.5], dir: 1 }, bob: { ...party.bob, at: [6.9, 5], dir: 1 }, robert: { npc: 'robert', at: [5, 2], dir: 0 },
        lark: { ...party.lark, at: [7, 8], dir: 3, later: true }, finnegan: { ...finnegan, at: [8.1, 8], dir: 3, later: true },
        yuhai: { name: 'Yuhai', voice: { pitch: 0.8, pace: 0.8, breath: 1.6 }, at: [12.6, 4.6], dir: 2, later: true, pale: 0.8, look: { size: 'l', skin: '#c8cfe8', hair: '#e8ecf8', beard: '#e8ecf8', top: '#a8b0d0', legs: '#8a92b8', robe: true, cut: 'long' } },
      },
      beats: [
        { say: { who: 'pudge', text: 'Hey, you guys here for the quest?', heard: 'session 0' }, do: [{ cam: [8.6, 4.2], zoom: 2 }] },
        { say: { who: 'bob', text: 'Are we?', heard: 'session 0' }, for: 1.3 },
        { for: 1.3, do: [
          { cam: [8, 4.6], zoom: 1 }, { fx: 'door' }, { at: 0.1, fx: 'thud' }, { at: 0.1, shake: 3 }, { at: 0.1, enter: 'lark' }, { at: 0.2, enter: 'finnegan' }, { at: 0.1, puff: 'violet', on: [7.5, 8], size: 15 },
          { at: 0.3, go: 'lark', to: [7.4, 6.4], in: 0.7 }, { at: 0.4, go: 'finnegan', to: [8.6, 6.6], in: 0.7 }, { at: 0.2, face: 'pudge', dir: 0 }, { at: 0.2, face: 'iter', dir: 0 }, { at: 0.3, face: 'bob', dir: 0 },
          { at: 0.3, throw: 'squirrel', from: [7, 8], to: [3, 7.4], up: 16, in: 0.6 }, { at: 0.5, throw: 'squirrel', from: [8, 8], to: [13, 7.4], up: 18, in: 0.7 },
        ] },
        { say: { who: 'lark', text: 'I\'m in great need of entertainment, adventure, and a little coin.', heard: 'session 0' }, do: [{ at: 0.6, face: 'lark', dir: 1 }] },
        { say: { who: 'finnegan', text: 'Oh, well, I\'ve got at least two out of three of those for you.', heard: 'session 0', mood: 'pleased' }, do: [{ face: 'finnegan', dir: 2 }] },
        { say: { who: 'finnegan', text: 'There\'s an envelope in Hamlet. Go and get it for me.' }, do: [{ at: 0.2, face: 'finnegan', dir: 3 }] },
        { say: { who: 'bob', text: 'To the quest! What could possibly go wrong?', part: 'What could possibly go wrong', heard: 'session 0' }, do: [
          { cam: [8, 5], zoom: 2 }, { at: 0.1, go: 'bob', to: [7, 5], up: 9, in: 0.4 }, { at: 0.5, fx: 'clink' }, { at: 1, go: 'pudge', to: [10.2, 4.5], up: 5, in: 0.3 }, { at: 1.3, fx: 'clink' },
        ] },
        { say: { text: 'Nobody asked Finnegan which one was missing. It\'s now four in the morning.' }, for: 4.4, do: [
          { cam: [8, 4.6], zoom: 1 }, { dark: 0.72, in: 1 }, { light: [12.5, 2], size: 54, colour: '#6a4a20', till: 'end' }, { music: 'camp' }, { at: 0.6, exit: 'robert' }, { at: 0.9, go: 'finnegan', to: [5.6, 6.2], in: 0.6 }, { at: 1.5, look: 'finnegan', lie: 2 },
          { at: 0.7, go: 'lark', to: [4.7, 5], in: 0.6 }, { at: 1.4, face: 'lark', dir: 1 }, { at: 0.6, go: 'iter', to: [9.3, 5.6], in: 0.8 }, { at: 1.5, face: 'iter', dir: 1 }, { at: 0.6, go: 'pudge', to: [10.6, 7.6], in: 0.8 }, { at: 1.5, face: 'pudge', dir: 1 }, { at: 0.6, go: 'bob', to: [9.6, 7], in: 0.6 }, { at: 1.2, go: 'bob', to: [11.4, 7], in: 0.4 }, { at: 1.6, go: 'bob', to: [12.4, 6.6], in: 0.4 }, { at: 2.2, face: 'bob', dir: 3 },
          { at: 2, burst: 'ash', on: [12.4, 5.8], in: 1.4 }, { at: 1.9, light: 'bob', size: 34, colour: '#2a3a68', till: 'end' }, { at: 1.8, fx: 'shimmer' },
        ] },
        { for: 1.7, do: [
          { fx: 'heartbell' }, { burst: 'ash', on: [12.6, 5], in: 1.3, wide: 1.4 }, { at: 0.3, puff: 'grey', on: [12.6, 4.6], size: 18, in: 1.2 }, { at: 0.5, light: [12.6, 4.4], size: 60, colour: '#2c3f70', till: 'gone' }, { at: 0.5, enter: 'yuhai' }, { at: 0.5, face: 'yuhai', dir: 0 }, { at: 0.5, shake: 2, in: 0.8 },
          { at: 0.9, look: 'bob', lie: 1 }, { at: 0.8, fx: 'thunk' }, { at: 0.6, face: 'lark', dir: 1 },
        ] },
        { say: { who: 'yuhai', text: 'Lead the Bobs in my name, in the light of the moon.', heard: 'session 0' }, do: [{ cam: [11.6, 4.8], zoom: 2 }] },
        { say: { who: 'yuhai', text: 'And that\'s, my son, why we always buy short-term bonds.', heard: 'session 0', mood: 'pleased' }, do: [{ at: 0.2, look: 'bob', lie: 0 }] },
        { say: { who: 'bob', text: 'I hear your words. I don\'t understand them.', part: 'I don\'t understand them', heard: 'session 0' }, do: [{ at: 1.9, look: 'yuhai', pale: 0.35 }, { at: 2.3, look: 'yuhai', pale: 0.15 }] },
        { mark: 'gone', for: 1.6, do: [
          { exit: 'yuhai' }, { burst: 'ash', on: [12.6, 5], in: 0.9 }, { puff: 'grey', on: [12.6, 5.2], size: 12 }, { fx: 'puff' }, { at: 0.2, look: 'bob', lie: 2 }, { at: 0.25, fx: 'thud' }, { at: 0.2, cam: [8, 4.6], zoom: 1 },
          { at: 0.7, throw: 'vial', from: [10, 6.4], to: [12.3, 6.2], up: 14, in: 0.5 }, { at: 1.2, fx: 'clink' },
        ] },
        { say: { who: 'iter', text: 'What was that?' }, for: 1.6, do: [{ face: 'iter', dir: 1 }] },
        { say: { who: 'lark', text: 'That\'s so Yuhai.', heard: 'session 0' }, for: 1.8, do: [{ cam: [5.4, 4.8], zoom: 2 }] },
        { mark: 'end', for: 2.2, do: [{ cam: [8, 4.6], zoom: 1 }, { smoke: true, in: 0.7 }, { fx: 'gust', v: 0.6 }, { at: 0.8, now: true }] },
      ],
    },

    // Session Zero, before anything else: the first thing that anybody said at the table.
    dig: {
      name: 'The way out', place: 'The UKaves', map: 'dig', src: 'Sessions/Session Zero.md', ago: 73, hour: 2, moon: 2, haze: 'black',
      intro: 'Iter grew up down here, and she can see in the dark. Bob can\'t. A lady in red has told her that she\'d find a man in the caves, and that she should follow him.',
      music: 'mist', amb: 'tunnels', cam: [18, 9], dark: 1,
      was: { 'ნ': 'ბ', 'პ': 'ბ', 'ჟ': 'ბ', 'ო': 'ბ' }, put: { '21,8': 'ტ', '10,5': 'ტ', '17,12': 'ტ' },
      cast: { bob: { ...party.bob, at: [22, 10], dir: 2 }, iter: { ...party.iter, at: [23.3, 10], dir: 2 } },
      beats: [
        { for: 1.4, do: [{ light: 'bob', size: 34, colour: '#2a2050', till: 'moon' }, { light: 'iter', size: 40, colour: '#2a2050', till: 'moon' }, { light: [21, 8], size: 44, colour: '#5a3a9a', till: 'end' }, { light: [10, 5], size: 40, colour: '#5a3a9a', till: 'end' }, { light: [17, 12], size: 40, colour: '#5a3a9a', till: 'end' }, { go: 'bob', to: [20, 10], in: 1.4 }, { go: 'iter', to: [21.3, 10], in: 1.4 }, { fx: 'drip' }, { at: 0.8, fx: 'drip', pitch: 1.2 }] },
        { say: { who: 'bob', text: 'What the fuck am I doing here?', heard: 'session 0' }, do: [{ cam: [20.6, 9.4], zoom: 2 }, { face: 'bob', dir: 3 }] },
        { say: { who: 'iter', text: 'Oh, it\'s okay, darling. You just have to trust me.', heard: 'session 0' } },
        { say: { who: 'bob', text: 'Why are you leading me through this dark cave?', heard: 'session 0' }, do: [{ at: 0.2, face: 'bob', dir: 1 }] },
        { say: { who: 'iter', text: 'That\'s a good question.', heard: 'session 0' }, for: 2.2, do: [{ at: 0.8, face: 'iter', dir: 0 }] },
        { for: 1.7, do: [{ cam: [17.6, 9], zoom: 1, in: 0.8 }, { go: 'bob', to: [15, 9], in: 1.6 }, { at: 0.2, go: 'iter', to: [16.3, 9], in: 1.6 }, { at: 0.5, fx: 'drip' }] },
        { say: { who: 'iter', text: 'I realize now, I\'m following you, and I\'m the one that can see.', heard: 'session 0' }, do: [{ cam: [15.6, 8.4], zoom: 2 }, { at: 0.2, face: 'iter', dir: 0 }] },
        { say: { who: 'iter', text: 'You can\'t see my hands, but I\'m waving.', part: 'You can\'t see my hands', heard: 'session 0' }, do: [{ face: 'iter', dir: 2 }, { at: 1.3, fx: 'snip' }, { at: 1.3, face: 'bob', dir: 0 }, { at: 1.7, fx: 'snip' }, { at: 1.7, face: 'bob', dir: 1 }, { at: 2.1, fx: 'snip' }, { at: 2.1, face: 'bob', dir: 0 }] },
        { say: { who: 'bob', text: 'You keep slapping me in the face.', part: 'slapping me in the face', heard: 'session 0', mood: 'cross' } },
        { say: { text: 'A few hours later, there\'s some light that isn\'t mushrooms.' }, for: 3.2, do: [
          { cam: [14, 5], zoom: 1, in: 1.6 }, { go: 'iter', to: [14, 6.6], in: 1.2 }, { at: 0.2, go: 'bob', to: [13, 7.2], in: 1.2 }, { at: 1.3, dark: 0.7, in: 1.2 }, { at: 1.2, light: [13.5, 1.5], size: 110, colour: '#3a4f88', till: 'end' }, { at: 1.2, fx: 'shimmer' }, { at: 1.4, look: 'bob', lie: 1 }, { at: 1.4, fx: 'thunk', v: 0.5 }, { at: 1.5, face: 'iter', dir: 0 },
        ] },
        { mark: 'moon', say: { who: 'iter', text: 'You should be able to see now.', heard: 'session 0' }, do: [{ cam: [13.6, 6], zoom: 2 }, { light: 'iter', size: 70, colour: '#26345c', till: 'end' }] },
        { say: { who: 'bob', text: 'I see you. That\'s what you look like.', heard: 'session 0', mood: 'pleased' }, do: [{ look: 'bob', lie: 0 }, { face: 'bob', dir: 1 }, { face: 'iter', dir: 2 }] },
        { say: { who: 'bob', text: 'I don\'t know where we are, but I know where we need to be.', part: 'but I know where we need to be', heard: 'session 0' }, do: [{ at: 0.3, face: 'bob', dir: 3 }] },
        { mark: 'end', for: 2.4, do: [{ cam: [13.6, 4.6], zoom: 1, in: 0.8 }, { go: 'bob', to: [13.4, 3], in: 0.9 }, { at: 0.2, go: 'iter', to: [14, 4], in: 0.8 }, { at: 0.5, smoke: true, in: 0.7 }, { at: 1.2, now: true }] },
      ],
    },

    // Session One. Munge is all right now.
    parlour: {
      name: 'A toast', place: 'The Don\'s House', map: 'parlour', src: 'Sessions/Session One.md', ago: 71, hour: 13, haze: 'grey',
      intro: 'The party have brought Finnegan to Don Zuccaro\'s house. The Don has had him taken into the back room, and nobody will say why. Lark has some truth serum.',
      music: 'oldest', amb: 'parlour', cam: [8, 4.8],
      put: { '4,1': 'd', '3,3': '_', '4,3': '_', '5,3': '_', '6,3': '_', '2,3': '_' }, was: { 'Ꮞ': '_' },
      cast: {
        don: { npc: 'don', at: [10, 5.3], dir: 2 }, ziggy: { npc: 'ziggy', at: [13, 7], dir: 0 }, iter: { ...party.iter, at: [6.2, 5.2], dir: 1 }, bob: { ...party.bob, at: [4.2, 6.4], dir: 1 }, lark: { ...party.lark, at: [5.2, 7], dir: 2 }, pudge: { ...party.pudge, at: [3, 4.9], dir: 1 },
        munge: { npc: 'munge', at: [4, 2.2], dir: 0, later: true, look: { hold: null } },
      },
      beats: [
        { say: { who: 'bob', text: 'What about an accidental coughing fit?', heard: 'session 1' }, do: [{ cam: [4.8, 5.8], zoom: 2 }] },
        { say: { who: 'lark', text: 'All right, Bob. Now we\'re cooking.', heard: 'session 1', mood: 'pleased' } },
        { say: { who: 'iter', text: 'Is it okay if I just do a little dance for you?', heard: 'session 1' }, do: [{ cam: [8, 4.8], zoom: 1 }, { go: 'iter', to: [7, 5.4], in: 0.5 }] },
        { for: 2.3, do: [
          { go: 'iter', to: [6.4, 6.4], in: 0.6, spin: true, up: 4 }, { at: 0.6, go: 'iter', to: [7.6, 6.6], in: 0.6, spin: true, up: 4 }, { at: 1.2, go: 'iter', to: [7, 5.2], in: 0.6, spin: true, up: 4 }, { at: 0.2, fx: 'clunk' }, { at: 0.55, fx: 'clunk' }, { at: 0.8, fx: 'clunk' }, { at: 1.25, fx: 'clunk' }, { at: 1.4, fx: 'clunk' }, { at: 1.8, fx: 'clunk' },
          { at: 0.2, go: 'bob', to: [4.3, 6.4], up: 5, in: 0.3 }, { at: 0.8, go: 'bob', to: [4.2, 6.4], up: 5, in: 0.3 }, { at: 1.4, go: 'bob', to: [4.3, 6.4], up: 5, in: 0.3 },
          { at: 0.6, go: 'lark', to: [8.4, 7.4], in: 0.7 }, { at: 1.3, go: 'lark', to: [8.8, 6.2], in: 0.3 }, { at: 1.6, face: 'lark', dir: 1 }, { at: 1.8, puff: 'green', on: [10, 4.9], size: 15, in: 1.3 }, { at: 1.8, fx: 'puff' },
        ] },
        { say: { who: 'lark', text: 'Oh, Don, I\'m so sorry. I\'m so sorry. My allergies!', heard: 'session 1' }, do: [{ face: 'don', dir: 0 }] },
        { say: { who: 'bob', text: 'So you have no intention of killing him, after all?', heard: 'session 1' }, do: [{ go: 'bob', to: [7.4, 6.6], in: 0.9 }, { go: 'iter', to: [6.8, 5], in: 0.3 }, { at: 0.4, face: 'don', dir: 2 }, { at: 0.95, face: 'bob', dir: 1 }] },
        { say: { who: 'don', text: 'On my mother\'s life, I will not put a hand on the man.', heard: 'session 1' }, do: [{ cam: [9.2, 5], zoom: 2 }] },
        { say: { who: 'iter', text: 'Someone else is going to.', heard: 'session 1' }, for: 2, do: [{ face: 'iter', dir: 1 }] },
        { for: 1.4, do: [{ cam: [7.4, 4.4], zoom: 1 }, { fx: 'squelch' }, { at: 0.1, fx: 'thud', pitch: 0.7 }, { at: 0.1, shake: 2 }, { at: 0.3, pool: [4, 1.9], in: 1.6 }, { at: 0.4, face: 'iter', dir: 2 }, { at: 0.4, face: 'bob', dir: 2 }, { at: 0.5, face: 'lark', dir: 2 }, { at: 0.5, face: 'pudge', dir: 3 }, { at: 0.8, fx: 'thud', pitch: 0.6 }] },
        { say: { who: 'lark', text: 'I\'ll pour a little out for the homie.', part: 'pour a little out for', heard: 'session 1' }, do: [{ throw: 'cup', from: [8.8, 5.6], to: [8.8, 5.6], in: 2 }, { at: 0.8, burst: 'splash', on: [8.8, 6], in: 0.6, wide: 0.3 }, { at: 0.8, fx: 'splash', v: 0.4 }] },
        { say: { who: 'iter', text: 'Cheers to his tiny death!', part: 'cheers to his tiny death', heard: 'session 1', mood: 'pleased' }, do: [{ at: 0.9, fx: 'clink' }] },
        { say: { who: 'don', text: 'No one dies in this house.', heard: 'session 1', mood: 'cross' }, for: 2.4, do: [{ at: 1.5, fx: 'thud', pitch: 0.6 }, { at: 1.5, shake: 2 }] },
        { for: 1.3, do: [
          { music: 'fight' }, { go: 'pudge', to: [4, 2.6], in: 0.5 }, { at: 0.5, cell: [4, 1], as: 'ი' }, { at: 0.5, fx: 'boom' }, { at: 0.5, fx: 'chisel' }, { at: 0.5, shake: 5 }, { at: 0.5, burst: 'wood', on: [4, 1.6], wide: 1.4 }, { at: 0.5, puff: 'dust', on: [4, 2], size: 22 },
          { at: 0.6, enter: 'munge' }, { at: 0.6, look: 'munge', lie: 1 }, { at: 0.6, go: 'pudge', to: [6, 3], up: 5, in: 0.4 }, { at: 1, face: 'pudge', dir: 2 },
        ] },
        { say: { who: 'munge', text: 'Boss, they got him.', heard: 'session 1' }, for: 2.3, do: [{ cam: [5, 3], zoom: 2 }, { music: 'oldest' }] },
        { say: { who: 'iter', text: 'Too many people want him dead. How is he still alive?', part: 'How is he still alive', heard: 'session 1' }, do: [{ cam: [7.4, 4.4], zoom: 1 }, { go: 'iter', to: [5.6, 4], in: 0.6 }, { at: 0.6, face: 'iter', dir: 2 }, { at: 1, burst: 'sparkle', on: [4, 2], in: 1.2 }] },
        { mark: 'end', for: 2.2, do: [{ smoke: true, in: 0.7 }, { at: 0.8, now: true }] },
      ],
    },

    // The end of Session Two, and the beginning of Session Three. The table left it there for a week.
    depot: {
      name: 'A live one', place: 'The Red Line Depot', map: 'depot', src: 'Sessions/Session Three.md', ago: 70, hour: 5.6, haze: 'dust',
      intro: 'Train pirates have taken Finnegan, and he\'s tied up in one of their cars. Bob is going in to get him. He\'s been told to be very, very quiet.',
      music: 'depot', amb: 'depot', cam: [15, 12],
      was: { 'ц': 'т', 'ы': 'я', 'Ꮭ': 'я' }, put: { '9,11': 'э', '10,11': 'э', '9,12': 'э', '24,9': 'э', '25,9': 'э' },
      cast: {
        car1: { art: 'cargocar', at: [15, 14.4] }, car2: { art: 'cargocar', at: [18.4, 14.4] },
        bob: { name: 'Bob', voice: { pitch: 0.92, pace: 0.88, breath: 1.8 }, at: [11.2, 13], dir: 1, look: { size: 'l', skin: '#a8a0a4', hair: '#b8b0b4', beard: '#c0b8bc', cut: 'bald', top: '#9a9296', legs: '#6a6468' } },
        iter: { ...party.iter, at: [8, 11.6], dir: 1 }, alistrassa: { npc: 'alistrassa', at: [8, 13], dir: 1 }, snarfa: { ...snarfa, at: [6.8, 12.4], dir: 1 }, pudge: { ...party.pudge, at: [6.4, 11], dir: 1 },
        finnegan: { ...finnegan, at: [15.3, 13.7], dir: 2, later: true },
        pirate: { ...pirate, name: 'A train pirate', at: [22.4, 11.2], dir: 2, later: true }, two: { ...pirate, at: [25.4, 12.2], dir: 2, later: true, look: { ...pirate.look, top: '#4a6a58', hatCol: '#7a3040' } }, three: { ...pirate, at: [23.6, 12.8], dir: 2, later: true, look: { ...pirate.look, top: '#6a5a3a', hatCol: '#3a4a6a' } },
      },
      beats: [
        { say: { who: 'iter', text: 'Bob, no noises.', heard: 'session 2' }, for: 1.9, do: [{ go: 'bob', to: [12.8, 13], in: 1.7 }, { at: 0.3, fx: 'creak', v: 0.6 }, { at: 0.8, fx: 'creak', v: 0.6, pitch: 1.3 }, { at: 1.3, fx: 'creak', v: 0.6 }] },
        { say: { who: 'bob', text: 'I\'m making noises, but really quietly.', part: 'but really quietly', heard: 'session 2' }, for: 2.6, do: [{ cam: [14, 12.6], zoom: 2 }, { at: 0.4, fx: 'creak', v: 0.4 }] },
        { for: 1.3, do: [{ go: 'bob', to: [14.6, 13.8], up: 26, in: 0.6 }, { at: 0.55, lift: 'bob', up: 9, in: 0.05 }, { at: 0.6, fx: 'thunk', v: 0.6 }, { at: 0.6, go: 'car1', to: [15, 14.45], in: 0.1 }, { at: 0.7, face: 'bob', dir: 1 }] },
        { say: { who: 'bob', text: 'Poke.', heard: 'session 2' }, for: 1.4, do: [{ at: 0.7, enter: 'finnegan' }, { at: 0.7, lift: 'finnegan', up: 13, in: 0.12 }] },
        { say: { who: 'finnegan', text: 'AAAAAH! WHO\'S THAT? WHO\'S POKING ME?', mood: 'cross' }, for: 2.1, do: [{ shake: 2, in: 1.6 }, { cam: [14, 12], zoom: 1 }] },
        { say: { who: 'iter', text: 'No, no, no. We\'re being sneaky. We\'re being sneaky!', heard: 'session 2' }, do: [{ cam: [8.6, 11.6], zoom: 2 }] },
        { say: { who: 'pirate', text: 'Looks like we got a live one, boys.', heard: 'session 2' }, do: [{ music: 'fight' }, { cam: [23.4, 11.4], zoom: 2 }, { enter: 'pirate' }, { at: 0.3, enter: 'two' }, { at: 0.5, enter: 'three' }] },
        { for: 2, do: [
          { cam: [16, 12], zoom: 1 }, ...[0, 0.25, 0.5, 0.85, 1.1, 1.4].flatMap((t, i) => [{ at: t, shot: [[22, 11.2], [25, 12.2], [23.2, 12.8]][i % 3], to: [[14.6, 12.4], [10, 10.8], [16, 13], [13, 11.8], [9.6, 11], [15.6, 12.6]][i] }, { at: t, fx: 'boom', v: 0.5, pitch: 1.5 }]),
          { at: 0.3, go: 'iter', to: [8, 11.2], in: 0.2 }, { at: 0.85, go: 'bob', to: [14, 12.6], up: 14, in: 0.5 }, { at: 0.85, lift: 'bob', up: 0, in: 0.3 }, { at: 1.35, look: 'bob', lie: 1 }, { at: 1.35, fx: 'thud' }, { at: 0.4, go: 'car1', to: [17, 14.4], in: 1.6 }, { at: 0.4, go: 'finnegan', to: [17.3, 13.7], in: 1.6 }, { at: 0.4, go: 'car2', to: [20.4, 14.4], in: 1.6 }, { at: 0.4, fx: 'carhum' },
        ] },
        { say: { who: 'alistrassa', text: 'I\'ve never been in a fight before!', heard: 'session 3' }, for: 2.2, do: [{ cam: [9, 12], zoom: 2 }, { go: 'alistrassa', to: [8.2, 13], up: 4, in: 0.3 }] },
        { say: { who: 'iter', text: 'I\'m going to try having a mushroom appear underneath the train.', part: 'I\'m going to try having a mushroom appear underneath', heard: 'session 3' }, for: 3.6, do: [{ cam: [15, 12], zoom: 1 }, { go: 'iter', to: [8, 12.9], in: 0.25 }, { at: 0.25, go: 'iter', to: [11.6, 12.9], in: 0.5 }, { at: 0.2, go: 'car1', to: [19, 14.4], in: 2.4 }, { at: 0.2, go: 'finnegan', to: [19.3, 13.7], in: 2.4 }, { at: 0.2, go: 'car2', to: [22.4, 14.4], in: 2.4 }, { at: 1.2, fx: 'rumble' }, { at: 1.2, shake: 2, in: 1.3 }] },
        { for: 2, do: [
          { rise: 'bigmush', on: [20, 15], in: 0.35 }, { fx: 'boom', pitch: 0.6 }, { shake: 7, in: 0.7 }, { puff: 'dust', on: [20, 14.6], size: 36, in: 1.1 }, { exit: 'finnegan' }, { go: 'car1', to: [17.6, 12.8], up: 46, in: 0.9 }, { turn: 'car1', by: 190, in: 0.9 }, { go: 'car2', to: [24.6, 13], up: 52, in: 1 }, { turn: 'car2', by: -175, in: 1 },
          { at: 0.9, fx: 'thud', pitch: 0.6 }, { at: 0.9, shake: 5 }, { at: 0.9, puff: 'dust', on: [17.6, 13], size: 24 }, { at: 1, fx: 'chain' }, { at: 1, puff: 'dust', on: [24.6, 13], size: 24 }, { at: 0.1, go: 'pudge', to: [6.4, 13], in: 0.3 }, { at: 0.4, go: 'pudge', to: [15.6, 13.2], in: 1.4 }, { at: 0.2, exit: 'three' }, { at: 0.3, go: 'pirate', to: [28, 11], in: 0.8 }, { at: 0.3, go: 'two', to: [29, 12.4], in: 0.8 },
        ] },
        { say: { who: 'bob', text: 'Is it gonna be okay in there?', heard: 'session 3' }, do: [{ look: 'bob', lie: 0 }, { face: 'bob', dir: 1 }, { at: 0.5, enter: 'finnegan' }, { at: 0.5, lift: 'finnegan', up: 0, in: 0.01 }, { at: 0.5, look: 'finnegan', lie: 1 }, { at: 0.5, go: 'finnegan', to: [16.9, 13.4], up: 12, in: 0.35 }, { at: 0.85, fx: 'thunk' }] },
        { say: { who: 'snarfa', text: 'Do you want to be here?', heard: 'session 3' }, for: 2, do: [{ cam: [9, 11.6], zoom: 2 }, { go: 'snarfa', to: [9.6, 13], in: 0.4 }, { at: 0.4, face: 'snarfa', dir: 2 }, { go: 'alistrassa', to: [8.4, 13], in: 0.1 }, { at: 0.2, face: 'alistrassa', dir: 1 }] },
        { say: { who: 'alistrassa', text: 'If you could send me, like, 400 feet that way, that\'d be great.', part: 'that way, that\'d be great', heard: 'session 3' }, do: [{ at: 1.6, face: 'alistrassa', dir: 2 }] },
        { for: 1.3, do: [{ cam: [10, 11], zoom: 1 }, { at: 0.2, puff: 'violet', on: [8.4, 13.2], size: 15 }, { at: 0.2, fx: 'sigil' }, { at: 0.3, burst: 'sparkle', on: [8.4, 13], in: 0.8 }, { at: 0.35, lift: 'alistrassa', up: 420, in: 0.7 }, { at: 0.35, fx: 'gust' }, { at: 0.7, face: 'iter', dir: 3 }, { at: 0.8, face: 'snarfa', dir: 3 }] },
        { say: { who: 'alistrassa', text: 'The good news is that\'s too far away to be shot!', heard: 'session 3' } },
        { say: { who: 'iter', text: 'You know that she\'s going to fall to her death, right?', part: 'to her death, right', heard: 'session 3' }, do: [{ cam: [10, 11.6], zoom: 2 }, { go: 'iter', to: [11, 12.8], in: 0.3 }, { at: 0.4, face: 'iter', dir: 2 }, { at: 0.5, face: 'snarfa', dir: 1 }] },
        { say: { who: 'snarfa', text: 'Why do you think I put her up in the sky, bro?', heard: 'session 3' } },
        { for: 2.6, do: [{ cam: [10, 11], zoom: 1 }, { lift: 'alistrassa', up: 90, in: 2.4 }, { burst: 'feathers', on: [8.4, 9], in: 2 }, { fx: 'shimmer' }, { at: 0.6, smoke: true, in: 0.7 }, { at: 1.4, now: true }] },
      ],
    },
    // Session Four, in the front hall. He has had the face since the end of Session Three.
    abjuration: {
      name: 'His name is Seamus', place: 'Abjuration', map: 'abjuration', src: 'Sessions/Session Four.md', ago: 60, hour: 17,
      intro: 'Finnegan was dead for a little while. Snarfa brought him back, and now half of the College wants him dead again. He needs a new face, quickly.',
      music: 'college', amb: 'abjuration', cam: [11.6, 9],
      cast: {
        finnegan: { ...finnegan, at: [11.6, 9.6], dir: 0 }, seamus: { ...seamus, at: [11.6, 9.6], dir: 0, later: true }, snarfa: { ...snarfa, at: [13, 9.2], dir: 2 }, iter: { ...party.iter, at: [10, 9.1], dir: 1 }, alistrassa: { npc: 'alistrassa', at: [9.2, 9.9], dir: 1 }, bob: { ...party.bob, at: [13.6, 10], dir: 2 },
      },
      beats: [
        { for: 1.9, do: [{ at: 0.3, fx: 'sigil' }, { at: 0.3, puff: 'white', on: [11.6, 9.3], size: 17, in: 1.4 }, { at: 0.3, burst: 'sparkle', on: [11.6, 9], in: 1.3, wide: 1.2 }, { at: 0.7, exit: 'finnegan' }, { at: 0.7, enter: 'seamus' }, { at: 0.9, burst: 'sparkle', on: [11.6, 9], in: 1 }, { at: 0.8, fx: 'shimmer' }] },
        { say: { who: 'seamus', text: 'I don\'t even recognize myself! This is fantastic!', heard: 'session 4', mood: 'pleased' }, do: [{ cam: [11.6, 9.3], zoom: 2 }, { at: 0.4, go: 'seamus', to: [11.7, 9.6], up: 8, in: 0.35 }, { at: 1.1, face: 'seamus', dir: 1 }, { at: 1.4, face: 'seamus', dir: 3 }, { at: 1.7, face: 'seamus', dir: 2 }, { at: 2, face: 'seamus', dir: 0 }] },
        { say: { who: 'iter', text: 'You need a new name to go with it. Who are you?' } },
        { say: { who: 'seamus', text: 'My name is Finnegan.', heard: 'session 4' }, for: 2 },
        { say: { who: 'iter', text: 'Not if you want to continue living.', part: 'if you want to continue living', heard: 'session 4' }, for: 2.4, do: [{ at: 0.2, go: 'iter', to: [10.5, 9.4], in: 0.3 }] },
        { say: { who: 'seamus', text: 'I really would. My name\'s not Finnegan, it\'s Seamus!', part: 'My name\'s not Finnegan, it\'s Seamus', heard: 'session 4', mood: 'pleased' }, do: [{ face: 'seamus', dir: 2 }] },
        { say: { who: 'seamus', text: 'Hello, everybody! I\'m not Finnegan!' }, for: 2.3, do: [{ cam: [11.6, 9], zoom: 1 }, { go: 'seamus', to: [11.6, 10.8], in: 0.5 }, { at: 0.5, face: 'seamus', dir: 0 }, { at: 0.8, face: 'alistrassa', dir: 3 }, { at: 0.7, face: 'bob', dir: 0 }, { at: 1.7, face: 'iter', dir: 1 }] },
        { say: { who: 'iter', text: 'Is there a way that you can keep him from saying the word "Finnegan"?', part: 'is there a way that you can keep him from saying the word', heard: 'session 4' } },
        { for: 1.7, do: [{ cam: [11.6, 9.6], zoom: 2 }, { face: 'snarfa', dir: 2 }, { at: 0.2, fx: 'shimmer', pitch: 0.7 }, { at: 0.2, burst: 'sparkle', on: [11.6, 10.4], in: 0.9, wide: 0.5 }, { at: 0.7, fx: 'snip' }, { at: 0.8, face: 'seamus', dir: 1 }, { at: 1, go: 'seamus', to: [11.7, 10.8], up: 5, in: 0.25 }, { at: 1.3, go: 'seamus', to: [11.6, 10.8], up: 5, in: 0.25 }] },
        { say: { who: 'iter', text: 'Now, is he able to still speak?', part: 'is he able to still speak', heard: 'session 4' }, for: 2.2 },
        { say: { who: 'snarfa', text: 'Oh, no. That\'s the first thing I did.', heard: 'session 4' }, do: [{ at: 0.3, go: 'seamus', to: [12, 10.8], up: 9, in: 0.3 }, { at: 0.7, go: 'seamus', to: [11.6, 10.8], up: 9, in: 0.3 }, { at: 1.2, go: 'seamus', to: [11.9, 10.8], up: 9, in: 0.3 }] },
        { say: { who: 'iter', text: 'I think that this is fine.', heard: 'session 4' }, for: 2, do: [{ cam: [11.6, 9], zoom: 1 }, { go: 'seamus', to: [9.4, 10.9], in: 0.8 }, { at: 0.9, go: 'seamus', to: [13.6, 10.9], in: 1.2 }] },
        { say: { who: 'alistrassa', text: 'Ideal, actually.', heard: 'session 4' }, for: 1.7, do: [{ at: 0.6, go: 'seamus', to: [11.6, 10.8], in: 0.7 }, { at: 1.4, face: 'seamus', dir: 0 }] },
        { say: { who: 'bob', text: 'Not for poor Seamus here.', part: 'Not for poor', heard: 'session 4' }, do: [{ at: 0.3, face: 'seamus', dir: 1 }] },
        { mark: 'end', for: 2.1, do: [{ smoke: true, in: 0.7 }, { fx: 'gust', v: 0.6 }, { at: 0.8, now: true }] },
      ],
    },

    // Session Five. The hole has been filled in since, and what was left of Bob is still there.
    quad: {
      name: 'The last song', place: 'The College of Mages', map: 'quad', src: 'Sessions/Session Five.md', ago: 60, hour: 21, moon: 2, haze: 'violet',
      intro: 'Snarfa is throwing a party. Calliope is singing, and Ra, who\'s a sun god, is a guest. Alistrassa wants one beam of light from him, after the last song.',
      music: 'camp', amb: 'quad', cam: [22.4, 10.6],
      was: { 'ö': 'ä', 'ê': 'ä', '.': 'ä', '$': 'ä' }, put: { '24,8': '_', '25,8': '_', '26,8': '_', '27,8': '_', '23,8': 'ĺ', '28,8': 'ĺ' },
      cast: {
        ra: { name: 'Ra', voice: { pitch: 0.62, pace: 0.85, breath: 0.6 }, at: [18.8, 9.6], dir: 1, scale: 1.3, look: { size: 'xl', skin: '#e0a83c', hair: '#3a5aa8', top: '#f2c84a', legs: '#fff0c0', robe: true, eagle: true, codex: 'Ra' } },
        calliope: { name: 'Calliope', voice: { pitch: 1.3, pace: 0.85, breath: 1.3 }, at: [25.5, 8], dir: 0, look: { size: 'm', skin: '#d8a888', hair: '#c8ccdc', top: '#6a5ab0', legs: '#4a3f88', robe: true, cut: 'long', codex: 'Calliope' } },
        alistrassa: { npc: 'alistrassa', at: [20.4, 13], dir: 3 }, iter: { ...party.iter, at: [19, 12.4], dir: 1 }, snarfa: { ...snarfa, at: [18, 13], dir: 1 }, pudge: { ...party.pudge, at: [16.4, 11.4], dir: 1 }, bob: { ...party.bob, at: [25.6, 10.8], dir: 3 },
        s1: { at: [24.6, 10], dir: 3, look: { size: 'm', skin: '#e2b08c', hair: '#5a3a2a', top: '#4a6fae', legs: '#3a3448' } }, s2: { at: [26.7, 10.1], dir: 3, look: { size: 's', skin: '#c08a68', hair: '#2a2036', top: '#b8503f', legs: '#3a3448', cut: 'bun' } }, s3: { at: [27.2, 11.3], dir: 3, look: { size: 'm', skin: '#8fb86a', hair: '#3a5a3a', top: '#c8a040', legs: '#4a3a34' } }, s4: { at: [24.2, 11.4], dir: 3, look: { size: 'm', skin: '#f0c8a8', hair: '#d8803a', top: '#5a8a6a', legs: '#3a3448', cut: 'long' } },
        bones: { art: 'bobsbones', at: [23.8, 12.2], later: true, straight: true },
      },
      beats: [
        { say: { who: 'calliope', text: 'Last one for the night!', heard: 'session 5', mood: 'pleased' }, do: [{ light: [25.5, 8], size: 90, colour: '#a08ae0', till: 'dark' }, { throw: 'orb', from: [19, 7.2], to: [19, 7.2], in: 99 }, ...['s1', 'bob', 's3', 's2', 's4'].flatMap((id, i) => [0.1, 0.6, 1.1].map((t) => ({ at: t + i * 0.09, lift: id, up: 7, in: 0.14 })).concat([0.3, 0.8, 1.3].map((t) => ({ at: t + i * 0.09, lift: id, up: 0, in: 0.14 }))))] },
        { for: 1.7, do: [{ music: 'fight' }, { at: 0.1, fx: 'sigil' }, { at: 0.35, beam: [22, 12], from: [18.8, 7.4], ink: 'sun', wide: 20, till: 'off' }, { at: 0.35, fx: 'boom' }, { at: 0.35, flash: '#ffd45a', in: 0.5 }, { at: 0.35, light: [22, 12], size: 130, colour: '#c87a20', till: 'off' }, { at: 0.4, shake: 5, in: 1.2 }, { at: 0.4, burst: 'glass', on: [22, 12], in: 1.1, wide: 2 }, { at: 0.5, fx: 'crystalfall' }, { at: 0.5, pool: [22, 12], ink: '#4a2418', shine: '#140a10' }, { at: 0.6, burst: 'fire', on: [22, 12] }, { at: 0.9, face: 'calliope', dir: 2 }] },
        { say: { who: 'calliope', text: 'Well. That\'s all I\'ve got.', part: 'that\'s all I\'ve got', heard: 'session 5' }, for: 2, do: [{ face: 'calliope', dir: 0 }, { at: 1.1, go: 'calliope', to: [28.2, 9], in: 0.7 }, { shake: 2, in: 2 }] },
        { say: { who: 'alistrassa', text: 'It\'s like melting a hole in the ground!', heard: 'session 5' }, do: [{ cam: [20.8, 11.4], zoom: 2 }, { shake: 2, in: 2.4 }, { burst: 'fire', on: [22, 12], in: 1.2 }, { at: 1.2, burst: 'stone', on: [22, 12], in: 1 }, { at: 0.9, face: 'alistrassa', dir: 2 }] },
        { say: { who: 'bob', text: 'God damn it.', heard: 'session 5' }, for: 1.6, do: [{ cam: [23.6, 11.2], zoom: 1 }, { go: 'bob', to: [24.6, 11.9], up: 8, in: 0.4 }, { at: 0.45, go: 'bob', to: [23.8, 12.2], up: 8, in: 0.35 }, { at: 0.5, shake: 2, in: 1 }] },
        { for: 1.3, do: [{ exit: 'bob' }, { enter: 'bones' }, { flash: '#fff0b0' }, { fx: 'puff' }, { burst: 'ash', on: [23.8, 11.4], in: 1.2 }, { burst: 'sparkle', on: [23.8, 11.4], in: 0.7 }, { at: 0.3, face: 's4', dir: 0 }, { at: 0.4, face: 's1', dir: 0 }, { at: 0.5, face: 's3', dir: 2 }, { at: 0.8, fx: 'clack' }] },
        { say: { who: 'snarfa', text: 'He\'s really strong. Like, he just killed Bob. He wasn\'t even trying.', part: 'he just killed Bob. He wasn\'t even trying', heard: 'session 5' }, do: [{ cam: [19.6, 11.4], zoom: 2 }, { face: 'snarfa', dir: 1 }, { shake: 2, in: 2.5 }] },
        { say: { who: 'alistrassa', text: 'Could he chill out, like, a little bit?', heard: 'session 5' }, do: [{ shake: 2, in: 2 }] },
        { say: { who: 'iter', text: 'Ra. Darling. I think we\'re done.', heard: 'session 5' }, do: [{ cam: [20.4, 10.6], zoom: 1 }, { go: 'iter', to: [17.9, 10.9], in: 0.6 }, { at: 0.6, face: 'iter', dir: 1 }, { shake: 2, in: 2 }] },
        { say: { who: 'ra', text: 'Wait, I thought we were all one. This is so confusing.', heard: 'session 5' }, do: [{ cam: [19.4, 8.7], zoom: 2 }, { face: 'ra', dir: 0 }] },
        { mark: 'off', for: 1.8, do: [{ cam: [21.6, 11.4], zoom: 1 }, { fx: 'chain', pitch: 0.7 }, { music: 'oldest' }, { puff: 'violet', on: [22, 11.6], size: 26, in: 1.6 }, { at: 0.8, burst: 'ash', on: [22, 11.6], wide: 2, in: 1 }, { at: 0.8, fx: 'moths' }, { light: [22, 12], size: 80, colour: '#8a4ac8', till: 'end' }, { at: 1.1, puff: 'violet', on: [21.4, 11], size: 14, in: 1.4 }, { at: 1.3, puff: 'violet', on: [22.8, 10.8], size: 14, in: 1.4 }, { at: 1.2, fx: 'swell', pitch: 0.6 }] },
        { say: { who: 'alistrassa', text: 'I think we might have unleashed some demons.', heard: 'session 5' }, do: [{ face: 'alistrassa', dir: 1 }, { at: 0.6, puff: 'violet', on: [22.4, 10], size: 14, in: 1.6 }] },
        { mark: 'dark', for: 0.4 },
        { mark: 'end', for: 2.2, do: [{ smoke: true, in: 0.7 }, { fx: 'gust', v: 0.6 }, { at: 0.8, now: true }] },
      ],
    },

    // Session Six. It is in the middle of town, but it is not on the map of the square: this is the bridge as it was.
    bridge: {
      name: 'Very old bridge', place: 'The Broken Bridge', map: 'square', near: [5, 12, 3.4], src: 'Sessions/Session Six.md', ago: 59, hour: 1, moon: 2,
      intro: 'Somebody has blown up part of the street outside the College, and run off with Inspector Ada Crane\'s books. The party are chasing them. Pudge has Seamus with him.',
      music: 'fight', amb: 'square', cam: [14.6, 7.4],
      set: { outdoor: true, rows: [
        '3333333333333~~~444444444444444', '3333333333333~~~444444444444444', '3333333333333~~~444444444444444', '3333333333333~~~444444444444444', 'HwHHdHwHHwHHH~~~HHwHHdHHwHHwHHH',
        ':::L:::::::::~~~:::::::::L:::::', ':::::::::::::~~~:::::::::::::::', '::::::::::::ubb:bbu::::::::::::', '::::::::::::ubb:bbu::::::::::::', ':::::::::::::~~~:::::::::::::::', '::BC:::::::::~~~::::::::::::C::',
        '1111111111111~~~222222222222222', '1111111111111~~~222222222222222', '1111111111111~~~222222222222222', '1111111111111~~~222222222222222', '1111111111111~~~222222222222222',
      ].map((r, i) => (i === 7 || i === 8 ? ':::::::::::::bbb:::::::::::::::' : r)) },
      cast: {
        pudge: { ...party.pudge, at: [10, 7.6], dir: 1 }, seamus: { ...seamus, at: [9.2, 7.6], dir: 1 }, alistrassa: { npc: 'alistrassa', at: [7.6, 7.2], dir: 1 }, iter: { ...party.iter, at: [6.6, 8.2], dir: 1 }, bob: { ...party.bob, at: [5.4, 7.4], dir: 1 }, lark: { ...party.lark, at: [4.6, 8.6], dir: 1 },
        plank: { art: 'floorshroom', at: [12.4, 9.2], later: true, scale: 1.4, straight: true },
      },
      beats: [
        { say: { who: 'alistrassa', text: 'Pudge, you\'re essentially indestructible, right?', part: 'You\'re essentially indestructible, right', heard: 'session 6' }, do: [{ cam: [9, 7], zoom: 2 }, { at: 0.5, face: 'pudge', dir: 2 }] },
        { say: { who: 'pudge', text: 'Seems to be.', heard: 'session 6' }, for: 1.5 },
        { say: { who: 'alistrassa', text: 'So would you walk about 20 feet in front of us?', part: 'So would you walk about', heard: 'session 6' } },
        { for: 1.4, do: [{ cam: [13.4, 7.4], zoom: 1 }, { go: 'pudge', to: [14, 7.4], in: 1.3 }, { go: 'seamus', to: [13.3, 7.8], in: 1.3 }, { at: 0.4, go: 'alistrassa', to: [9.6, 7], in: 0.9 }, { at: 0.4, go: 'iter', to: [10.6, 8.2], in: 1 }, { at: 0.5, go: 'bob', to: [8.2, 7.6], in: 0.9 }, { at: 0.5, go: 'lark', to: [8.6, 8.8], in: 0.9 }, { at: 1.3, fx: 'clack' }] },
        { for: 1.8, do: [
          { fx: 'boom' }, { fx: 'rumble' }, { shake: 6, in: 0.7 }, ...[13, 14, 15].flatMap((x) => [7, 8].map((y) => ({ at: 0.3 + (x === 14 ? 0 : 0.12), cell: [x, y], as: '~' }))), { burst: 'stone', on: [14, 7.4], wide: 1.6, in: 1 }, { puff: 'dust', on: [14, 7.6], size: 26 },
          { at: 0.15, go: 'pudge', to: [14.2, 8.8], up: 10, in: 0.5 }, { at: 0.15, go: 'seamus', to: [13.4, 9.4], up: 14, in: 0.5 }, { at: 0.62, look: 'pudge', sunk: 13 }, { at: 0.62, look: 'seamus', sunk: 8 }, { at: 0.62, burst: 'splash', on: [14, 8.8], wide: 1.4 }, { at: 0.62, fx: 'splash' }, { at: 0.7, go: 'seamus', to: [13.6, 10.4], in: 3 }, { at: 0.7, go: 'pudge', to: [14.3, 9.8], in: 3 },
        ] },
        { say: { who: 'iter', text: 'He can\'t scream!', part: 'He can\'t scream', heard: 'session 6' }, for: 1.9, do: [{ go: 'iter', to: [12.2, 9], in: 0.5 }, { at: 0.5, face: 'iter', dir: 1 }] },
        { for: 1.7, do: [{ enter: 'plank' }, { turn: 'plank', by: 90, in: 0.01 }, { go: 'plank', to: [13.6, 9.8], in: 0.35 }, { fx: 'swell' }, { at: 0.4, fx: 'squelch' }, { at: 0.5, burst: 'splash', on: [14, 10.6] }, { at: 0.7, go: 'pudge', to: [11.2, 9], up: 16, in: 0.5 }, { at: 0.75, look: 'pudge', sunk: 0 }, { at: 0.75, go: 'seamus', to: [10.2, 9.4], up: 20, in: 0.5 }, { at: 0.75, look: 'seamus', sunk: 0 }, { at: 1.2, fx: 'thud' }, { at: 1.2, burst: 'splash', on: [11, 9.4], in: 0.6 }, { at: 1.3, exit: 'plank' }, { at: 1.3, puff: 'dust', on: [13.4, 10], size: 12 }] },
        { say: { who: 'pudge', text: 'That was unpleasant.', heard: 'session 6' }, for: 2, do: [{ cam: [11.6, 8], zoom: 2 }, { face: 'pudge', dir: 0 }, { at: 0.8, face: 'seamus', dir: 0 }] },
        { say: { who: 'pudge', text: 'Very old bridge.', heard: 'session 6' }, for: 1.8, do: [{ face: 'pudge', dir: 1 }] },
        { say: { who: 'bob', text: 'They\'ve gone around that corner!', part: 'They\'ve gone around that corner', heard: 'session 6' }, do: [{ cam: [14.4, 7.4], zoom: 1 }, { go: 'bob', to: [11, 7.6], in: 0.6 }, ...[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => ({ at: t, fx: 'clack', v: 0.6 - i * 0.1 }))] },
        { for: 1.9, do: [{ rise: 'bigmush', on: [14, 9], in: 0.4 }, { fx: 'swell' }, { fx: 'splash', v: 0.5 }, { burst: 'splash', on: [14, 8.6] }, { at: 0.3, go: 'iter', to: [12.4, 7.6], in: 0.35 }, { at: 0.7, go: 'iter', to: [14, 6], up: 14, in: 0.4 }, { at: 1.1, go: 'iter', to: [16.6, 7.6], up: 34, in: 0.7 }, { at: 1.1, fx: 'swell', pitch: 1.6 }, { at: 1.8, fx: 'land' }] },
        { say: { who: 'bob', text: 'Boing.', heard: 'session 6' }, for: 1.4, do: [{ at: 0.1, go: 'iter', to: [22, 7.4], in: 1 }] },
        { for: 0.9, do: [{ cam: [20.4, 7.2], zoom: 1, in: 0.5 }, { at: 0.1, go: 'iter', to: [23.4, 7.4], up: 5, in: 0.3 }, { at: 0.35, look: 'iter', lie: 2 }, { at: 0.4, fx: 'thud' }, { at: 0.4, shake: 3 }, { at: 0.4, puff: 'dust', on: [23.6, 7.6], size: 13 }] },
        { say: { who: 'iter', text: 'God damn it, lady! We\'re just trying to help!', part: 'God damn it, lady', heard: 'session 6', mood: 'cross' }, do: [{ cam: [22.6, 6.8], zoom: 2 }] },
        { for: 1.9, do: [{ cam: [16, 7.4], zoom: 1 }, { smoke: true, in: 0.8 }, { fx: 'gust', v: 0.6 }] },
      ],
    },

    // Session Seven, the morning after the last one. Ada was with them.
    tree: {
      name: 'A strategic resource', place: 'The Squirrel Tree', map: 'road', near: [22, 7, 4.5], src: 'Sessions/Session Seven.md', ago: 59, hour: 6.8,
      intro: 'Ra\'s beam killed Bob, and he came back. Then he walked out into the night, without his robes. The party have followed his footprints, and they stop here.',
      music: 'shire', amb: 'fields', cam: [22, 6], put: { '24,6': 't', '25,6': 't' },
      cast: {
        bob: { name: 'Bob', at: [24.7, 5.49], dir: 0, look: { size: 'l', skin: '#e8b898', hair: '#f4f0ea', beard: '#f4f0ea', cut: 'bald', top: '#e8b898', legs: '#e8b898' }, voice: { pitch: 0.92 } },
        iter: { ...party.iter, at: [18.6, 6.9], dir: 1 }, pudge: { ...party.pudge, at: [16.4, 7], dir: 1 }, lark: { ...party.lark, at: [17.6, 7.6], dir: 1 }, alistrassa: { npc: 'alistrassa', at: [15, 7.5], dir: 1 }, ada: { npc: 'ada', name: 'Ada Crane', at: [14.2, 6.8], dir: 1 },
      },
      beats: [
        { for: 1.8, do: [{ look: 'bob', lie: 1 }, { go: 'iter', to: [24.4, 7.2], in: 1.4 }, { go: 'lark', to: [23.1, 7.6], in: 1.4 }, { go: 'pudge', to: [21.6, 7.4], in: 1.4 }, { go: 'alistrassa', to: [20.2, 7.6], in: 1.4 }, { go: 'ada', to: [18.8, 7], in: 1.4 }, { at: 1.5, face: 'iter', dir: 3 }, { at: 1.5, face: 'lark', dir: 3 }] },
        { say: { who: 'lark', text: 'I say leave him asleep.', heard: 'session 7' }, do: [{ cam: [23.4, 6.2], zoom: 2 }] },
        { say: { who: 'iter', text: 'I\'m so glad we found him!', part: 'I\'m so glad we found him', heard: 'session 7', mood: 'pleased' } },
        { say: { who: 'alistrassa', text: 'Bob is a strategic resource. His sand is worth a fortune.', part: 'Bob is a strategic resource', heard: 'session 7' }, do: [{ cam: [21.4, 6.4], zoom: 2 }] },
        { say: { who: 'pudge', text: 'We need to squeeze him, get some sand out of him.', heard: 'session 7' }, do: [{ face: 'pudge', dir: 0 }] },
        { for: 2, do: [{ cam: [22.4, 6], zoom: 1 }, { go: 'iter', to: [26.4, 6.9], in: 0.6 }, { at: 0.6, go: 'iter', to: [26.3, 5.4], in: 0.35 }, { at: 1, puff: 'dust', on: [24.7, 5.3], size: 15, in: 0.8 }, { at: 1, fx: 'rope' }, { at: 1.15, look: 'bob', top: '#8a9a5a', legs: '#8a9a5a', robe: true, skin: '#e8b898' }, { at: 1.4, fx: 'snip' }] },
        { say: { who: 'iter', text: 'There. That\'s my tent. Pudge, you carry him.' }, do: [{ at: 0.3, go: 'pudge', to: [23.2, 7.2], in: 0.5 }, { at: 0.8, go: 'pudge', to: [24.9, 7.3], in: 0.5 }, { at: 1.4, face: 'pudge', dir: 2 }, { at: 1.5, lift: 'bob', up: 5, in: 0.35 }, { at: 1.5, go: 'bob', to: [24.4, 7.35], up: 8, in: 0.4 }, { at: 1.6, fx: 'thunk', v: 0.5 }] },
        { say: { who: 'lark', text: 'Pudge, you\'re like a suitcase!' }, for: 2.1, do: [{ cam: [23.8, 6.4], zoom: 2 }, { go: 'lark', to: [23.2, 7.6], in: 0.2 }, { at: 0.4, face: 'lark', dir: 1 }, { at: 1, face: 'pudge', dir: 0 }] },
        { say: { who: 'ada', text: 'Did you really believe for a minute that you were a suitcase?', heard: 'session 7' }, do: [{ go: 'ada', to: [21.9, 7.1], in: 0.7 }, { at: 0.7, face: 'ada', dir: 1 }, { at: 1.2, face: 'pudge', dir: 2 }] },
        { say: { who: 'pudge', text: 'Sometimes.', heard: 'session 7' }, for: 1.8 },
        { for: 1.1, do: [{ cam: [22, 6], zoom: 1 }, { go: 'pudge', to: [21, 7.3], in: 1.8 }, { go: 'bob', to: [20.6, 7.35], in: 1.8 }, { at: 0.1, go: 'iter', to: [26.4, 6.9], in: 0.3 }, { at: 0.4, go: 'iter', to: [24, 7], in: 0.7 }, { go: 'ada', to: [18, 6.8], in: 1 }, { go: 'alistrassa', to: [16.6, 7.5], in: 0.9 }] },
        { say: { who: 'iter', text: 'You\'re holding him like a baby. No burping!', part: 'No burping', heard: 'session 7' }, do: [{ at: 0.7, go: 'pudge', to: [20.8, 7.3], up: 3, in: 0.2 }, { at: 1, burst: 'sand', on: [20.6, 7], in: 1.6, wide: 0.6 }, { at: 1, fx: 'clink', v: 0.5 }, { at: 1.6, go: 'pudge', to: [17.6, 7.3], in: 1.2 }, { at: 1.6, go: 'bob', to: [17.2, 7.35], in: 1.2 }] },
        { mark: 'end', for: 2.2, do: [{ go: 'lark', to: [21, 7.6], in: 1 }, { go: 'iter', to: [21.8, 7], in: 0.9 }, { smoke: true, in: 0.8 }, { at: 0.9, now: true }] },
      ],
    },

    // Session Eight. The second half of the fight was at the bottom of the stairs. Nobody at the table knew who it was, so it is a shape.
    stacks: {
      name: 'So awake', place: 'The Abjuration library', map: 'stacks', src: 'Sessions/Session Eight.md', ago: 26, hour: 2, haze: 'black',
      intro: 'Alistrassa has been reading for days, and she hasn\'t slept. Iter has a jug of sleeping potion. Lark has told her that you can\'t just drug people, so she\'s going to ask.',
      music: 'college', amb: 'abjuration', cam: [10.6, 4.8], dark: 0.35,
      was: { 'Պ': 'ā', 'Ջ': 'ā', 'Ո': 'ā', 'Չ': 'ā', 'ą': 'ā' }, put: { '10,4': 'ŏ', '11,4': 'ŭ' },
      cast: {
        alistrassa: { npc: 'alistrassa', at: [10.6, 5.2], dir: 3 }, iter: { ...party.iter, at: [8, 5.6], dir: 1 }, lark: { ...party.lark, at: [6.6, 6.3], dir: 1 },
        shape: { at: [11.7, 5.1], dir: 2, later: true, look: { size: 'l', skin: '#1a1424', hair: '#120d16', top: '#120d16', legs: '#120d16', robe: true, hood: true, deep: { hood: '#1a1424' } } },
      },
      beats: [
        { say: { who: 'iter', text: 'I desperately need you to rest.', heard: 'session 8' }, do: [...[[2, 3], [19, 3], [5, 4], [16, 4], [10.5, 4]].map((at) => ({ light: at, size: at[0] === 10.5 ? 80 : 60, colour: '#6a4420', till: 'out' })), { at: 0.3, go: 'iter', to: [9.2, 5.4], in: 0.5 }] },
        { say: { who: 'alistrassa', text: 'The numbers say that you actually don\'t die until, like, day number eight.', part: 'you actually don\'t die until', heard: 'session 8' }, do: [{ cam: [10, 5], zoom: 2 }, { at: 0.4, face: 'alistrassa', dir: 2 }] },
        { say: { who: 'alistrassa', text: 'Hope is on the horizon! I\'m so awake!', part: 'Hope is on the horizon', heard: 'session 8', mood: 'pleased' }, do: [{ at: 0.9, throw: 'book', from: [10.6, 4.4], to: [10.7, 4.4], up: 18, in: 0.6 }] },
        { mark: 'out', for: 1.1, do: [{ cam: [10.6, 4.8], zoom: 1 }, { fx: 'blowout' }, { music: 'gripair' }, { dark: 1, in: 0.15 }, ...[[2, 3], [19, 3], [5, 4], [16, 4], [10.5, 4]].map((at) => ({ light: at, size: 11, colour: '#c8843a', till: 'back' })), { light: 'iter', size: 26, colour: '#20284a', till: 'back' }, { light: 'alistrassa', size: 26, colour: '#20284a', till: 'back' }] },
        { say: { who: 'alistrassa', text: 'Can someone turn on the lights?', part: 'can someone turn on the lights', heard: 'session 8' }, for: 2.5, do: [{ face: 'alistrassa', dir: 0 }, { at: 0.8, enter: 'shape' }, { at: 0.8, look: 'shape', pale: 0.5 }, { at: 1.9, go: 'shape', to: [11.1, 5.1], in: 0.4 }, { at: 1.4, fx: 'thud', pitch: 0.4, v: 0.6 }] },
        { for: 0.8, do: [{ go: 'alistrassa', to: [10, 5.6], up: 8, in: 0.3 }, { shake: 3 }, { fx: 'thunk' }, { at: 0.1, exit: 'shape' }, { at: 0.1, puff: 'black', on: [11.2, 4.8], size: 14 }] },
        { say: { who: 'alistrassa', text: 'There were just hands around my neck!', heard: 'session 8' }, do: [{ face: 'alistrassa', dir: 1 }, { at: 0.7, face: 'alistrassa', dir: 3 }, { at: 1.3, face: 'alistrassa', dir: 0 }] },
        { say: { who: 'iter', text: 'I can see in the dark, and there\'s nobody here. Show yourself!', part: 'show yourself', heard: 'session 8', mood: 'cross' }, do: [{ go: 'iter', to: [8.6, 5.8], in: 0.4 }, { at: 0.5, face: 'iter', dir: 1 }, { at: 1.9, puff: 'green', on: [11.8, 5.6], size: 20, in: 1.4 }, { at: 1.9, fx: 'puff' }] },
        { for: 2, do: [
          { fx: 'thud', pitch: 0.4 }, { at: 0.2, throw: 'book', from: [10, 5], to: [11.8, 5.2], up: 8, in: 0.3 }, { at: 0.5, fx: 'hit' }, { at: 0.5, enter: 'shape' }, { at: 0.5, go: 'shape', to: [12.4, 5.9], in: 0.3 }, { at: 0.5, look: 'shape', pale: 0.45 }, { at: 0.5, shake: 3 }, { at: 0.8, face: 'shape', dir: 2 },
          { at: 1, burst: 'salt', on: [12, 5.4], in: 1, wide: 1.4 }, { at: 1, fx: 'crystalfall' }, { at: 1.15, look: 'shape', pale: 1 }, { at: 1.1, light: 'shape', size: 46, colour: '#3a3468', till: 'back' },
        ] },
        { say: { who: 'alistrassa', text: 'I choose life.', heard: 'session 8' }, for: 1.6, do: [{ go: 'alistrassa', to: [8.2, 6.2], in: 0.6 }, { at: 0.6, face: 'alistrassa', dir: 1 }, { at: 0.2, go: 'shape', to: [10.4, 6], in: 1.2 }] },
        { for: 1.2, do: [{ go: 'iter', to: [9.2, 6], in: 0.2 }, { at: 0.2, face: 'iter', dir: 1 }, { at: 0.25, go: 'shape', to: [9.9, 6], up: 12, in: 0.3 }, { at: 0.5, fx: 'hit' }, { at: 0.5, shake: 5 }, { at: 0.5, flash: '#8a7ac8' }, { at: 0.55, look: 'iter', lie: 2 }, { at: 0.75, fx: 'thud' }, { at: 0.8, go: 'alistrassa', to: [7.6, 5.6], in: 0.3 }, { at: 1.1, face: 'alistrassa', dir: 0 }] },
        { say: { who: 'alistrassa', text: 'Lark, send your squirrels! Make them bite his ankles!', heard: 'session 8' }, do: [{ cam: [9, 5.2], zoom: 2 }, { at: 0.4, go: 'lark', to: [7.4, 6.8], in: 0.4 }] },
        { for: 1.9, do: [{ cam: [10.6, 4.8], zoom: 1 }, ...[0, 0.14, 0.28, 0.42, 0.56].flatMap((t, i) => [{ at: t, throw: 'squirrel', from: [7.6, 6.4], to: [9.8 + (i % 3) * 0.5, 6 - (i % 2) * 0.5], up: 12 + i * 3, in: 0.4 }, { at: t + 0.4, fx: 'snip', pitch: 1 + i * 0.1 }, { at: t + 0.4, throw: 'squirrel', from: [9.6 + (i % 3) * 0.5, 6.4 - (i % 2) * 0.5], to: [9.8 + (i % 3) * 0.5, 6.4 - (i % 2) * 0.5], up: 6, in: 1.1 - t }]), { at: 0.6, go: 'shape', to: [10.4, 6], up: 5, in: 0.3 }, { at: 1.3, look: 'shape', lie: 1 }, { at: 1.35, fx: 'thud' }, { at: 1.35, shake: 3 }] },
        { mark: 'back', for: 1.5, do: [{ dark: 0.3, in: 0.7 }, { fx: 'match' }, { music: 'college' }, { exit: 'shape' }, { puff: 'black', on: [10.4, 6], size: 20, in: 1.4 }, ...[[2, 3], [19, 3], [5, 4], [16, 4], [10.5, 4]].map((at) => ({ light: at, size: 80, colour: '#5a3a1c', till: 'end' })), { at: 0.5, go: 'lark', to: [8.2, 6.6], in: 0.4 }] },
        { say: { who: 'alistrassa', text: 'Maybe a nap is in order.', part: 'maybe a nap is in order', heard: 'session 8' }, for: 2.2, do: [{ cam: [8.8, 5.2], zoom: 2 }, { face: 'alistrassa', dir: 0 }] },
        { say: { who: 'iter', text: 'Four hours. I\'ll wait here.' }, for: 2.2 },
        { mark: 'end', for: 2.2, do: [{ cam: [10.6, 4.8], zoom: 1 }, { smoke: true, in: 0.7 }, { at: 0.8, now: true }] },
      ],
    },

    // Session Ten, out in the quad, and then Session Eleven at the clinic. It plays behind Snarfa's curtain because that is where it left him.
    bedside: {
      name: 'Shot by a moonbeam', place: 'Behind the curtain', map: 'bedside', set: 'quad', src: 'Sessions/Session Ten.md', ago: 4, hour: 22, moon: 3, haze: 'black',
      intro: 'A comet has come down in the College quad. Her name is Hailey, and she used to be Snarfa\'s girlfriend. Bob has lost his robes again, so he\'s in a towel.',
      music: 'moonbeneath', amb: 'quad', cam: [22.6, 10.8], dark: 0.3,
      cast: {
        hailey: { name: 'Hailey', voice: { pitch: 1.55, pace: 0.95, breath: 1.2 }, at: [22.6, 10], dir: 0, look: { size: 'm', skin: '#e8f6ff', hair: '#ffffff', top: '#d0ecff', legs: '#b8e0ff', robe: true, cut: 'long', codex: 'Hailey' } },
        snarfa: { ...snarfa, at: [21.2, 10], dir: 1 }, iter: { ...party.iter, at: [24.1, 10.2], dir: 2 }, lark: { ...party.lark, at: [19.6, 11.6], dir: 1 }, pudge: { ...party.pudge, at: [18.4, 12.8], dir: 1 },
        bob: { ...party.bob, at: [21, 12.4], dir: 3, look: { robe: false, top: '#e8b898', legs: '#f6f0e6' } }, alistrassa: { npc: 'alistrassa', at: [18.6, 11.2], dir: 1 },
        tim: { npc: 'tim', away: true },
      },
      beats: [
        { say: { who: 'iter', text: 'Are you the comet that we just saw?', part: 'are you the comet that we just saw', heard: 'session 10' }, do: [{ light: 'hailey', size: 84, colour: '#4a6a90', till: 'shot' }, { burst: 'sparkle', on: [22.6, 9.8], in: 1.6 }, { fx: 'shimmer' }] },
        { say: { who: 'hailey', text: 'Oh yeah, I was just stopping by. I make such an entrance.', part: 'I was just stopping by', heard: 'session 10', mood: 'pleased' }, do: [{ cam: [21.8, 10.6], zoom: 2 }, { at: 0.4, face: 'hailey', dir: 1 }, { at: 0.8, face: 'snarfa', dir: 0 }] },
        { say: { who: 'hailey', text: 'So you\'re Bob. Which Bob? I hear there\'s many.', part: 'Which Bob? I hear there\'s many', heard: 'session 10' }, do: [{ face: 'hailey', dir: 0 }] },
        { say: { who: 'bob', text: 'We are legion.', heard: 'session 10' }, for: 1.8 },
        { say: { who: 'lark', text: 'What\'s the gossip, shiny lady?', heard: 'session 10' }, do: [{ at: 0.1, go: 'lark', to: [19.9, 11.4], up: 6, in: 0.3 }] },
        { say: { who: 'hailey', text: 'The Moon\'s boyfriend, Yuhai? Turns out he was once a mortal.', part: 'Turns out he was once a mortal', heard: 'session 10' } },
        { say: { who: 'bob', text: 'He was a false prophet!', part: 'He was a false prophet', heard: 'session 10', mood: 'cross' }, for: 2 },
        { for: 1.5, do: [{ cam: [22.6, 11], zoom: 1 }, { music: 'gripair' }, { dark: 0.85, in: 0.5 }, { fx: 'heartbell', pitch: 0.6 }, { at: 0.5, light: 'bob', size: 24, colour: '#c8dcff', till: 'shot' }, { at: 0.4, face: 'iter', dir: 3 }, { at: 0.5, face: 'snarfa', dir: 3 }, { at: 0.6, face: 'bob', dir: 0 }, { at: 0.9, fx: 'swell' }] },
        { say: { who: 'bob', text: 'The moon is shooting at me now?', heard: 'session 10' }, for: 2, do: [{ at: 0.9, go: 'hailey', to: [21.8, 11.7], in: 0.6 }, { at: 1, go: 'snarfa', to: [20.7, 11.2], in: 0.6 }] },
        { mark: 'shot', for: 1.9, do: [
          { beam: [21.4, 12.1], ink: 'moon', wide: 44, in: 1.2 }, { light: [21.4, 12], size: 190, colour: '#6a88c0', in: 1.6 }, { flash: '#e8f2ff', in: 0.7 }, { fx: 'boom' }, { fx: 'thunder' }, { shake: 9, in: 1.3 }, { at: 0.1, exit: 'hailey' }, { at: 0.1, exit: 'bob' }, { at: 0.2, look: 'snarfa', lie: 2, skin: '#7a6048', hair: '#4a3a34', top: '#6a6a78', legs: '#7a5a50' }, { at: 0.15, go: 'snarfa', to: [19.4, 11.4], up: 14, in: 0.4 }, { at: 0.1, go: 'iter', to: [25.6, 11], up: 8, in: 0.3 }, { at: 0.5, face: 'iter', dir: 2 }, { at: 0.1, go: 'lark', to: [19, 13], up: 10, in: 0.4 },
          { at: 0.9, burst: 'ash', on: [21.4, 11.8], in: 1.2, wide: 1.6 }, { at: 1.1, throw: 'towel', from: [21.2, 11], to: [21.5, 12.8], in: 0.7 },
        ] },
        { for: 1.4, do: [{ throw: 'towel', from: [21.5, 12.8], to: [21.5, 12.8], in: 30 }, { fx: 'puff', v: 0.4 }, { dark: 0.45, in: 1 }, { puff: 'grey', on: [19.6, 11], size: 14, in: 1.4 }] },
        { say: { who: 'iter', text: 'Oh God, oh God, oh God.', part: 'Oh God, oh God', heard: 'session 10' }, for: 2.2, do: [{ go: 'iter', to: [20.4, 11.4], in: 0.8 }, { at: 0.8, face: 'iter', dir: 2 }, { at: 1, puff: 'green', on: [19.4, 11.4], size: 14, in: 1.2 }] },
        { for: 2.2, do: [{ music: 'moonbeneath' }, { cam: [22, 10], zoom: 1 }, { throw: 'comet', from: [30, 7.4], to: [14, 9], up: 10, in: 2.2 }, { fx: 'shimmer', v: 0.6 }, { burst: 'sparkle', on: [22.6, 11], in: 2, wide: 1.2 }, { at: 0.6, face: 'lark', dir: 3 }, { at: 0.8, face: 'iter', dir: 3 }] },
        { say: { who: 'alistrassa', text: 'Snarfa got shot by a moonbeam from the sky.', part: 'got shot by a moonbeam from the sky', heard: 'session 11' }, do: [{ smoke: true, in: 0.7 }] },
        { say: { who: 'tim', text: 'From a moonbeam? Oh, yeah, that explains it.', part: 'yeah, that explains it', heard: 'session 11' } },
        { for: 0.6 },
      ],
    },

    // Session Eleven, at eight in the morning. Nobody at the table saw who put the tea there, and there is nobody to see here.
    mess: {
      name: 'No raisins', place: 'The mess hall', map: 'mess', src: 'Sessions/Session Eleven.md', ago: 3, hour: 8, haze: 'green',
      intro: 'It\'s the morning after the moonbeam. Everybody else is asleep. Something smells wonderful, and Pudge has followed his nose down the stairs, with Patsy on his shoulders.',
      music: 'shire', amb: 'mess', cam: [9.6, 5],
      cast: {
        pudge: { ...party.pudge, at: [9.6, 9.2], dir: 3 }, patsy: { npc: 'patsy', name: 'Patsy', at: [9.6, 9.25], dir: 3 }, alistrassa: { npc: 'alistrassa', at: [9.6, 9.4], dir: 3, later: true },
      },
      beats: [
        { say: { who: 'pudge', text: 'Ooh, that sounds amazing.', heard: 'session 11', mood: 'pleased' }, do: [{ lift: 'patsy', up: 27, in: 0.01 }, { go: 'pudge', to: [9.7, 6.6], up: 8, in: 1 }, { go: 'patsy', to: [9.7, 6.65], up: 8, in: 1 }, { at: 1, go: 'pudge', to: [9.5, 4], up: 8, in: 0.9 }, { at: 1, go: 'patsy', to: [9.5, 4.05], up: 8, in: 0.9 }] },
        { say: { who: 'pudge', text: 'Shortbread, and no raisins. Is there tea as well?', part: 'is there tea as well', heard: 'session 11' }, do: [{ cam: [9.6, 2.8], zoom: 2 }, { at: 0.2, go: 'pudge', to: [10.6, 4], in: 0.3 }, { at: 0.2, go: 'patsy', to: [10.6, 4.05], in: 0.3 }, { at: 0.55, face: 'pudge', dir: 3 }, { at: 0.55, face: 'patsy', dir: 3 }, { at: 1.1, throw: 'bread', from: [10, 1.8], to: [10.6, 3], up: 8, in: 0.4 }, { at: 1.5, fx: 'crackle' }, { at: 1.8, go: 'pudge', to: [8.6, 4], in: 0.4 }, { at: 1.8, go: 'patsy', to: [8.6, 4.05], in: 0.4 }] },
        { for: 2, do: [{ face: 'pudge', dir: 1 }, { face: 'patsy', dir: 1 }, { fx: 'splash', v: 0.3, pitch: 1.6 }, { at: 0.1, throw: 'cup', from: [9, 2.8], to: [9.2, 3.8], in: 0.6 }, { at: 0.7, face: 'pudge', dir: 0 }, { at: 0.7, throw: 'cup', from: [9.2, 3.8], to: [8.6, 3.7], in: 1 }, { at: 1.2, fx: 'drip' }] },
        { say: { who: 'pudge', text: 'No!', heard: 'session 11' }, for: 1.5, do: [{ music: 'gripair' }, { throw: 'cup', from: [8.6, 3.7], to: [10.2, 4.6], up: 10, in: 0.4 }, { at: 0.4, fx: 'crystalfall' }, { flash: '#7ab85a', in: 0.8 }, { shake: 4, in: 0.8 }, { fx: 'heartbell', pitch: 0.6 }, { puff: 'green', on: [8.6, 3.4], size: 15, in: 1.3 }, { at: 0.1, look: 'pudge', skin: '#a8b878' }] },
        { say: { who: 'pudge', text: 'Magic poison?', part: 'magic poison', heard: 'session 11' }, for: 1.7, do: [{ go: 'pudge', to: [9, 4.4], in: 0.5 }, { go: 'patsy', to: [9, 4.45], in: 0.5 }, { at: 0.5, face: 'pudge', dir: 0 }, { at: 0.5, face: 'patsy', dir: 0 }] },
        { say: { who: 'pudge', text: 'But Patsy\'s fine, right? I didn\'t give him the tea.', part: 'I didn\'t give him the tea', heard: 'session 11' }, do: [{ at: 0.4, go: 'patsy', to: [9.1, 4.45], up: 4, in: 0.2 }, { at: 0.7, go: 'patsy', to: [9, 4.45], up: 4, in: 0.2 }] },
        { say: { who: 'patsy', text: 'Someone tried to kill you.', part: 'someone tried to kill you', heard: 'session 11' }, for: 2.1 },
        { say: { who: 'pudge', text: 'Yeah, I know.', heard: 'session 11' }, for: 1.6 },
        { say: { who: 'pudge', text: 'How did they know I would be there?', part: 'how did they know I would be there', heard: 'session 11' }, for: 3, do: [{ cam: [9.6, 5], zoom: 1, in: 0.9 }, { at: 0.6, face: 'pudge', dir: 1 }, { at: 1.1, face: 'pudge', dir: 2 }, { at: 1.6, face: 'pudge', dir: 0 }] },
        { for: 1.9, do: [{ go: 'pudge', to: [8.8, 3.6], in: 0.2 }, { go: 'patsy', to: [8.8, 3.65], in: 0.2 }, { at: 0.25, face: 'pudge', dir: 3 }, { at: 0.4, cell: [9, 2], as: 'ā' }, { at: 0.4, fx: 'clink' }, { at: 0.4, throw: 'teapot', from: [9, 1.8], to: [9.4, 3.2], in: 0.3 }, { at: 0.7, throw: 'teapot', from: [9.4, 3.2], to: [9.5, 6.4], in: 0.9 }, { at: 0.7, go: 'pudge', to: [10.2, 6.8], in: 0.9 }, { at: 0.7, go: 'patsy', to: [10.2, 6.85], in: 0.9 }, { at: 1.6, throw: 'teapot', from: [9.5, 6.4], to: [9.5, 6.4], in: 2.5 }, { at: 0.9, fx: 'door' }, { at: 1, enter: 'alistrassa' }, { at: 1, go: 'alistrassa', to: [8.4, 7.2], in: 0.6 }, { at: 1.65, face: 'alistrassa', dir: 1 }, { at: 1.65, face: 'pudge', dir: 2 }] },
        { say: { who: 'alistrassa', text: 'Oh, you brought tea!', heard: 'session 11', mood: 'pleased' }, for: 2, do: [{ cam: [9.6, 6], zoom: 2 }, { music: 'shire' }] },
        { say: { who: 'pudge', text: 'No! Please no.', heard: 'session 11' }, for: 1.8, do: [{ at: 0.2, throw: 'teapot', from: [9.5, 6.4], to: [10.8, 4.8], in: 0.2 }, { at: 0.4, throw: 'teapot', from: [10.8, 4.8], to: [10.8, 4.8], in: 9 }] },
        { mark: 'end', for: 2.1, do: [{ cam: [9.6, 5], zoom: 1 }, { smoke: true, in: 0.7 }, { at: 0.8, now: true }] },
      ],
    },

    // Session Eleven, the same afternoon. How many geese there were is anybody's guess. The table's went up and down.
    lake: {
      name: 'I cast Gun', place: 'The Goose Lake', map: 'lake', src: 'Sessions/Session Eleven.md', ago: 3, hour: 14.5, haze: 'white',
      intro: 'The party are on the road to the Sharp Forest, and the road goes past a lake. The geese here are fourteen feet tall, and somebody has walked too close to the nests.',
      music: 'fight', amb: 'lake', cam: [20, 9.6],
      was: { N: '.', n: '.', 'Ꮏ': '.', 'Ꮋ': '.', v: '.', p: '.', 'Ꮎ': '=', 'Ꮍ': '.', P: '.', i: '.', I: '.', l: '.' }, put: { '27,11': 'π' },
      cast: {
        pudge: { ...party.pudge, at: [18.4, 10.4], dir: 0 }, pin: { art: 'gooselunge', at: [19, 9.7] }, bob: { ...party.bob, at: [14, 11.4], dir: 1, look: { robe: false, top: '#e8b898', legs: '#f6f0e6' } },
        alistrassa: { npc: 'alistrassa', at: [23.6, 12.2], dir: 1, look: { hold: null } }, thief: { art: 'goose', at: [28.4, 11] }, thief2: { art: 'goose', at: [30.6, 10.6] },
        lark: { ...party.lark, at: [6, 15.6], dir: 2 }, g1: { art: 'goose', at: [3.4, 15], faces: 1 }, g2: { art: 'goose', at: [2.6, 17.2], faces: 1 }, g3: { art: 'goose', at: [4.4, 18.6], faces: 1 }, lark2: { ...party.lark, at: [13.4, 13.4], dir: 1, later: true }, g4: { art: 'goose', at: [10, 14], faces: 1, later: true }, iter: { ...party.iter, at: [15.6, 12.4], dir: 1 },
      },
      beats: [
        { for: 1.5, do: [{ look: 'pudge', lie: 2 }, { fx: 'honk' }, { at: 0.2, shake: 3 }, { at: 0.2, burst: 'feathers', on: [18.8, 9], in: 1.2 }, { at: 0.5, go: 'pin', to: [18.8, 9.9], up: 5, in: 0.25 }, { at: 0.9, fx: 'honk', pitch: 0.8 }, { at: 0.9, go: 'pin', to: [19, 9.7], up: 5, in: 0.25 }, { at: 0.9, shake: 3 }] },
        { say: { who: 'pudge', text: 'I\'m trying my best over here! Help me out!', part: 'Help me out', heard: 'session 11' }, do: [{ cam: [18.6, 9.6], zoom: 2 }, { at: 0.6, go: 'pin', to: [18.8, 9.9], up: 5, in: 0.25 }, { at: 0.6, fx: 'honk' }] },
        { say: { who: 'alistrassa', text: 'How do I keep ending up in these fights for my life?', heard: 'session 11' }, do: [{ cam: [24, 11.2], zoom: 2 }, { at: 0.6, face: 'alistrassa', dir: 2 }, { at: 1.6, face: 'alistrassa', dir: 0 }] },
        { say: { who: 'lark', text: 'We don\'t want any trouble, guys. We\'re just passing through.', part: 'we don\'t want any trouble, guys. We\'re just passing through', heard: 'session 11' }, do: [{ cam: [5.4, 15.6], zoom: 1, in: 0.01 }, { at: 0.8, go: 'g1', to: [3.8, 15], in: 0.5 }, { at: 1.6, go: 'g2', to: [3, 17], in: 0.5 }, { at: 1.8, fx: 'honk', v: 0.6 }] },
        { say: { who: 'alistrassa', text: 'The thing is, I don\'t know how to use a blunderbuss.', heard: 'session 11' }, do: [{ cam: [25.4, 10.8], zoom: 1, in: 0.01 }, { look: 'alistrassa', hold: 'blunderbuss' }, { at: 1, cam: [24.4, 11.2], zoom: 2 }, { face: 'alistrassa', dir: 0 }, { at: 0.4, go: 'thief', to: [28, 11.2], in: 0.3 }, { at: 0.9, burst: 'leaves', on: [27, 11], in: 0.6, wide: 0.5 }] },
        { for: 1.4, do: [{ cam: [24, 11.4], zoom: 2 }, { fx: 'shimmer' }, { burst: 'sand', on: [23.6, 11.4], in: 1.3, wide: 0.9 }, { throw: 'lens', from: [22.4, 11.8], to: [23.4, 11.2], up: 8, in: 0.5 }, { at: 0.5, throw: 'lens', from: [23.4, 11.2], to: [24, 11.3], in: 0.9 }, { at: 0.3, throw: 'lens', from: [25, 12], to: [24.4, 11.1], up: 10, in: 0.5 }, { at: 0.8, throw: 'lens', from: [24.4, 11.1], to: [24.4, 11.1], in: 0.6 }, { at: 1, face: 'alistrassa', dir: 1 }, { at: 1, fx: 'clack' }] },
        { say: { who: 'alistrassa', text: 'Is it loaded?', heard: 'session 11' }, for: 1.5 },
        { say: { who: 'alistrassa', text: 'I cast Gun.', heard: 'session 11' }, for: 1.6, do: [{ cam: [25.6, 11], zoom: 1 }] },
        { for: 1.4, do: [{ shot: [24.4, 11.9], to: [28, 10.6], in: 0.18 }, { fx: 'boom' }, { shake: 9, in: 0.8 }, { flash: '#fff6c0' }, { puff: 'white', on: [24.8, 11.6], size: 20, in: 1.3 }, { go: 'alistrassa', to: [21.8, 12.2], up: 7, in: 0.35 }, { at: 0.35, face: 'alistrassa', dir: 1 }, { at: 0.12, exit: 'thief' }, { at: 0.12, burst: 'feathers', on: [28.2, 10.4], in: 1.8, wide: 2 }, { at: 0.12, burst: 'feathers', on: [28.2, 9.8], in: 1.4, wide: 1.2 }, { at: 0.3, go: 'thief2', to: [30.4, 10.6], up: 10, in: 0.3 }, { at: 0.5, fx: 'honk', pitch: 1.4 }] },
        { say: { who: 'alistrassa', text: 'And get away from my food!', part: 'away from my food', heard: 'session 11', mood: 'cross' }, do: [{ go: 'alistrassa', to: [25, 12.2], in: 0.6 }, { at: 0.3, turn: 'thief2', by: 0 }, { at: 0.4, go: 'thief2', to: [35, 9], in: 1.2 }, { at: 1.6, exit: 'thief2' }] },
        { for: 1.7, do: [{ cam: [18.6, 10], zoom: 1, in: 0.01 }, { go: 'bob', to: [17.4, 10.8], in: 0.6 }, { at: 0.6, go: 'bob', to: [18.6, 9.8], up: 20, in: 0.4 }, { at: 0.7, go: 'pin', to: [19.6, 8.8], up: 26, in: 0.4 }, { at: 0.7, fx: 'hit' }, { at: 0.7, shake: 4 }, { at: 1, burst: 'feathers', on: [19.4, 9], in: 1.6, wide: 1.8 }, { at: 1.05, exit: 'pin' }, { at: 1, fx: 'honk', pitch: 0.6 }, { at: 1.4, look: 'pudge', lie: 0 }] },
        { say: { who: 'lark2', text: 'I have this gigantic goose.', heard: 'session 11', mood: 'pleased' }, do: [{ music: 'shire' }, { exit: 'lark' }, { exit: 'g1' }, { exit: 'g2' }, { exit: 'g3' }, { enter: 'lark2' }, { enter: 'g4' }, { go: 'lark2', to: [17.4, 13], in: 0.8 }, { go: 'g4', to: [14.4, 13.4], in: 1 }, { at: 0.9, face: 'lark2', dir: 0 }, { at: 0.2, go: 'alistrassa', to: [20.6, 12.2], in: 0.9 }, { at: 1.1, face: 'alistrassa', dir: 2 }, { at: 1.4, face: 'pudge', dir: 0 }] },
        { say: { who: 'alistrassa', text: 'I have little trust for geese at this time in my life.', heard: 'session 11' }, do: [{ cam: [18.4, 11.8], zoom: 2 }] },
        { mark: 'end', for: 2.3, do: [{ cam: [18.4, 11], zoom: 1 }, { at: 0.1, fx: 'honk', v: 0.7 }, { at: 0.3, smoke: true, in: 0.7 }, { at: 1.1, now: true }] },
      ],
    },
  };
})();
