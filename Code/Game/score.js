/*
 * The score: every tune, background and sound effect, written as data.
 * sound.js plays it and knows nothing about the world. There are no audio
 * files, so nothing is downloaded and nothing is borrowed.
 *
 * All of it was made up for the game except where a `src:` says otherwise.
 *
 * Tunes. One token is one step; `per` steps make a bar. A note starts a
 * sound, `-` holds it, `.` is silence, `|` marks a bar and is checked.
 * `chords` gives one chord a bar and `comp` says how the band plays it.
 * `level` evens the tunes out against each other.
 * Instead of one `lead`, a tune may have `lines`, each coming in `at` a bar, and
 * instead of one `comp`, `sections`, each with its own band and drums.
 * `band` is players who join in only `when` something is so. They play all the way
 * through, on top of the rest, and `who` says who they are in the Sound tab.
 * `then` is the sections that follow the first. Each is the first one again, with whatever it
 * changes: new `chords` and notes make a new section, `lead: { with }` gives the old notes to
 * somebody else, `from` and `bars` take only some of its bars, and `level` evens the section out
 * against the first. `also` is more lines on top;
 * one with no notes doubles the lead, `up` so many semitones. Without counting its `rest`, a
 * tune lasts a minute or more, and tools/check-sound.mjs checks that.
 * `rest` is how many steps of quiet follow before the tune comes round again.
 * A tune goes on from where it stopped if you're soon back, unless it says `top`, and `sudden` is for fights.
 */
window.QT_SCORE = (() => {
  // How a note sounds: attack, decay, sustain level, release.
  const instruments = {
    reed: { wave: 'pulse', a: 0.012, d: 0.12, s: 0.55, r: 0.06, v: 0.5 },
    flute: { wave: 'triangle', a: 0.03, d: 0.1, s: 0.8, r: 0.12, v: 0.95, vib: 5 },
    pluck: { wave: 'triangle', a: 0.004, d: 0.35, s: 0, r: 0.05, v: 0.9 },
    bell: { parts: [[1, 1], [3, 0.28], [6.2, 0.1]], a: 0.003, d: 1.3, s: 0, r: 0.4, v: 0.75 },
    pad: { wave: 'triangle', a: 0.35, d: 0.2, s: 0.8, r: 0.6, v: 0.5 },
    bass: { wave: 'triangle', a: 0.008, d: 0.3, s: 0.45, r: 0.06, v: 1 },
    lute: { wave: 'sawtooth', lp: 1500, a: 0.004, d: 0.55, s: 0, r: 0.05, v: 0.5 },
    whistle: { parts: [[1, 1], [2, 0.12]], a: 0.04, d: 0.1, s: 0.85, r: 0.1, v: 0.6, vib: 6 },
    piano: { parts: [[1, 1], [2, 0.4], [3, 0.16], [4, 0.07]], a: 0.004, d: 0.9, s: 0, r: 0.12, v: 0.7 },
    hammer: { parts: [[1, 1], [2.76, 0.6], [5.4, 0.3]], a: 0.002, d: 0.2, s: 0, r: 0.04, v: 0.7 },
  };

  const cityTune = `E5 - G5 - E5 - | C5 - - - D5 E5 | F5 - A5 - F5 - | D5 - - - - . |
    E5 - G5 - C6 - | A5 - - - G5 E5 | F#5 - A5 - F#5 - | G5 - - - - . |
    A5 - - G5 F5 - | G#5 - - G5 F5 - | E5 - G5 - E5 - | C#5 - E5 - A5 - |
    F5 - E5 F5 A5 - | G5 - F5 - D5 - | C5 - - - E5 G5 | C5 - - - - .`;
  const cityChords = 'C C F G C Am D7 G F Fm C A7 Dm G7 C C';

  // A slow line under the waltz, for when it comes back.
  const cityUnder = `G4 - - - - - | E4 - - - - - | F4 - - - A4 - | B4 - - - - . |
    C5 - - - - - | A4 - - - - - | C5 - - - - - | B4 - - - - . |
    C5 - - - - - | C5 - - - G#4 - | G4 - - - - - | G4 - - - - - |
    F4 - - - A4 - | B4 - - - F4 - | E4 - - - - - | E4 - - - - .`;

  // What others play along to the city's waltz: the Five Families in the city, and the neighbours at the Feast Week table.
  const joinIn = {
    whistle: `. . . . . . | . . . . G5 A5 | C6 - - - A5 - | B5 - - - - . |
          . . . . . . | . . . . . . | A5 - - - C6 - | B5 - - - D6 . |
          C6 - - - A5 - | C6 - - - G#5 - | G5 - - - C6 - | E6 - - - C#6 - |
          D6 - - - F6 - | D6 - - - B5 - | C6 - - - - - | E6 - - C6 - .`,
    hammers: `. . . . . . | . . . G4 . G4 | . . . . . . | . . . D5 . G4 |
          . . . . . . | . . . A4 . A4 | . . . . . . | . . . D5 . G4 |
          . . . . . . | . . . C5 . C5 | . . . . . . | . . . A4 . E4 |
          . . . . . . | . . . D5 . G4 | . . . G4 . G4 | C5 . . C5 . .`,
    piano: `. . . . . . | . G4 C5 E5 . . | . . . . . . | . B4 D5 G5 B5 . |
          . . . . . . | . C5 E5 A5 . . | . . . . . . | . B5 G5 D5 B4 . |
          . . C5 - . . | . . C5 - . . | . . C5 - . . | . A4 C#5 E5 . . |
          . . A4 - . . | . . B4 - . . | . G4 C5 E5 . . | . G5 E5 C5 E5 C6`,
  };

  // The table's own theme tune, note for note from Questing_Time_Theme.mid, on this band.
  // A bar here is half a bar there, because the chord changes twice a bar.
  const qt = {
    clock: `B4 - G4 - B4 - G4 - | D5 - G4 - B4 - G4 - | B4 - G4 - B4 - G4 - | C5 - G4 - B4 - G4 -`,
    verse: `D5 - B4 - - - A4 - | - - - - . . . . | B4 - A4 - A4 - G4 G4 | - - E4 - - - B4 - |
      - - C5 - B4 - A4 - | - - B4 - A4 - G4 - | - - - - . . . . | . . . . . . . . |
      D5 - B4 - - - A4 - | - - - - . . . . | B4 - A4 - A4 - G4 G4 | - - E4 - E4 - G4 - |
      B4 - - - . . A4 - | - - - - . . G4 - | - - - - . . . . | . . . . . . . .`,
    hook: `G4 - G5 - - - F#5 - | - - G5 - - - B4 - | - - A4 - A4 - G4 - | G4 - - - - - . .`,
    high: `G4 - G5 - - - F#5 - | - - G5 - - - G5 - | - - F#5 - F#5 - E5 - | F#5 E5 - - - - . .`,
    home: `G4 - G5 - - - F#5 - | - - G5 - - - B4 - | - - A4 - A4 - G4 - | G4 - - - B4 - A4 - |
      - - G4 - - - A4 - | - - - - - - G4 - | - - - - - - - - | - - . . . . . .`,
    bridge: `Bb4 - - - - - - - | Ab4 - Bb4 - C5 - Eb5 - | - - D5 - - - C5 - | - - Bb4 - G4 - Bb4 - |
      - - F4 - Bb4 - - - | Ab4 - Bb4 - C5 - Eb5 - | - - D5 - - - C5 - | - - Bb4 - G4 - Bb4 - |
      - - F4 - Bb4 - - - | Ab4 - Bb4 - C5 - Eb5 - | - - D5 - - - C5 - | - - Bb4 - G4 - - -`,
    climb: `. . . . G4 G4 G4 G4 | - - F#4 - - - E4 - | E4 - - - E4 - - - | E4 - F#4 - G4 - B4 - |
      - - . . G4 G4 G4 G4 | - - F#4 - - - E4 - | E4 - - - E4 - - - | C4 - D4 - E4 - G4 -`,
    climbLow: `. . . . D4 D4 D4 D4 | - - D4 - - - C4 - | C4 - - - C4 - - - | B3 - C#4 - D4 - G4 - |
      - - . . D4 D4 D4 D4 | - - D4 - - - C4 - | C4 - - - C4 - - - | G3 - A3 - B3 - D4 -`,
    tag: `D5 - B4 - - - A4 - | - - - - - - . .`,
  };
  const again = (...a) => a.join(' | ');
  const down = (s) => s.replace(/\d/g, (n) => n - 1);

  const tunes = {
    title: { top: true, level: 0.8, name: 'Questing Time!', src: 'Questing_Time_Theme.mid', per: 8, speed: 5.53, rest: 32,
      chords: `G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C
        G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C
        Bb Ab Eb Cm Bb Ab Eb Cm Bb Ab Eb Cm G D Am C G D Am C
        G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C G Dsus4 Am7 C G G G G`,
      sections: [{ at: 0, comp: 'pad', with: 'pad', v: 0.2 }, { at: 4, comp: 'arp', with: 'pluck', v: 0.2 },
        { at: 20, comp: 'strum', with: 'lute', v: 0.55, drums: ['beat', 'push'] }, { at: 36, comp: 'pad', with: 'pad', v: 0.3 },
        { at: 48, comp: 'bass', drums: ['beat', 'push'] },
        { at: 56, comp: 'strum', with: 'lute', v: 0.55, drums: ['beat', 'push'] }, { at: 72, comp: 'arp', with: 'pluck', v: 0.18 }, { at: 76, comp: 'pad', with: 'pad', v: 0.2 }],
      lines: [
        { with: 'bell', v: 0.24, notes: again(qt.clock, qt.clock, qt.clock, qt.clock, qt.clock) },
        { with: 'flute', v: 0.27, at: 4, notes: qt.verse },
        { with: 'reed', v: 0.62, at: 20, notes: again(qt.hook, qt.hook, qt.home) },
        { with: 'flute', v: 0.24, at: 20, notes: down(again(qt.hook, qt.hook, qt.home)) },
        { with: 'bell', v: 0.34, at: 36, notes: qt.bridge },
        { with: 'flute', v: 0.17, at: 36, notes: qt.bridge },
        { with: 'reed', v: 0.66, at: 48, notes: qt.climb },
        { with: 'lute', v: 0.8, at: 48, notes: qt.climbLow },
        { with: 'reed', v: 0.62, at: 56, notes: again(qt.hook, qt.high, qt.home) },
        { with: 'flute', v: 0.24, at: 56, notes: down(again(qt.hook, qt.high, qt.home)) },
        { with: 'bell', v: 0.22, at: 56, notes: again(qt.clock, qt.clock, qt.clock, qt.clock, qt.clock) },
        { with: 'flute', v: 0.36, at: 76, notes: qt.tag },
      ] },
    city: { level: 1.4, name: 'Magic, Money and Candy', per: 6, speed: 4.4, rest: 60, chords: cityChords, comp: 'waltz', compWith: 'pluck', compV: 0.3,
      lead: { with: 'reed', v: 0.42, notes: cityTune },
      // One player from each of the Five Families, once you know them. Each has what is heard in their own street.
      band: [
        { who: 'Bill\'s lute', when: (S) => S.quests.doors >= 2, with: 'lute', v: 0.34, notes: `C4 - E4 - G4 - | A4 - G4 - E4 - | F4 - A4 - C5 - | B4 - G4 - D4 - |
          C4 - G4 - E4 - | A4 - E4 - C4 - | D4 - F#4 - A4 - | G4 - D4 - B3 - |
          F4 - A4 - C5 - | C5 - F4 - G#4 - | E4 - G4 - C5 - | C#5 - A4 - G4 - |
          F4 - A4 - D4 - | B3 - D4 - F4 - | E4 - G4 - E4 - | C4 - G3 - C4 .` },
        { who: 'the corners, whistling', when: (S) => S.quests.count >= 1, with: 'whistle', v: 0.17, notes: joinIn.whistle },
        { who: 'the bootleggers\' hammers', when: (S) => S.flags['met:bramble'], with: 'hammer', v: 0.2, notes: joinIn.hammers },
        { who: 'the Don\'s clock', when: (S) => S.flags['met:don'], with: 'bell', v: 0.24, notes: `G4 - - - - - | . . . . . . | C5 - - - - - | . . . . . . |
          G4 - - - - - | . . . . . . | D5 - - - - - | . . . . . . |
          C5 - - - - - | . . . . . . | G4 - - - - - | . . . . . . |
          D5 - - - - - | . . . . . . | C5 - - - - - | G4 - - - - .` },
        { who: 'the Millbanks\' piano', when: (S) => S.flags['met:winnie'] || S.flags['met:mrsm'], with: 'piano', v: 0.24, notes: joinIn.piano },
      ],
      then: [
        // The side streets: the same town, with fewer people about.
        { level: 0.56, chords: 'Am Em F C Am Em D7 G F G Em Am Dm F G7 G7', comp: 'climb', compV: 0.24,
          lead: { with: 'flute', v: 0.4, notes: `C6 - - B5 A5 - | G5 - - E5 - - | A5 - - G5 F5 - | E5 - - - - . |
            C6 - - B5 A5 - | B5 - - G5 - - | A5 - F#5 - A5 - | D5 - - - - . |
            . . F5 A5 C6 - | . . G5 B5 D6 - | B5 - G5 - E5 - | C6 - - A5 - - |
            F5 - A5 - D5 - | C5 - F5 - A5 - | G5 - - F5 - D5 | B4 - D5 - G5 .` },
          band: [`A3 - E4 - C5 - | B3 - E4 - G4 - | A3 - C4 - F4 - | G3 - C4 - E4 - |
            A3 - E4 - C5 - | B3 - E4 - G4 - | A3 - D4 - F#4 - | G3 - B3 - D4 - |
            A3 - C4 - F4 - | B3 - D4 - G4 - | B3 - E4 - G4 - | A3 - C4 - E4 - |
            A3 - D4 - F4 - | A3 - C4 - F4 - | B3 - D4 - F4 - | B3 - F4 - G4 .`, null, null, null,
          `. . C5 E5 . . | . . B4 E5 . . | . . A4 C5 . . | . . G4 C5 E5 . | . . C5 E5 . . | . . B4 E5 . . | . . A4 F#4 . . | . . G4 B4 D5 . |
            . . A4 - . . | . . B4 - . . | . . B4 - . . | . . C5 - . . | . . A4 - . . | . . A4 - . . | . B4 D5 F5 . . | G5 F5 D5 B4 G4 .`] },
        { level: 0.8, drums: 'waltz', also: [{ with: 'flute', v: 0.26, notes: cityUnder }, { with: 'lute', v: 0.24, up: -12 }] },
      ] },
    tavern: { level: 0.55, name: 'The Drum, Battered', per: 6, speed: 5.4, rest: 36, chords: 'D D C D D G A D G D C G D C A7 D', comp: 'jig', compWith: 'pluck', compV: 0.32, drums: 'jig',
      lead: { with: 'flute', v: 0.45, notes: `D5 F#5 A5 A5 F#5 D5 | E5 F#5 E5 D5 - A4 | C5 E5 G5 G5 E5 C5 | D5 - E5 F#5 - - |
        A5 - F#5 D5 F#5 A5 | B5 - A5 G5 - E5 | C#5 E5 A5 G5 F#5 E5 | D5 - D5 D5 - . |
        B4 D5 G5 G5 F#5 G5 | A5 F#5 D5 D5 - E5 | E5 G5 E5 C5 D5 E5 | D5 - B4 G4 - - |
        D5 F#5 A5 A5 B5 A5 | G5 E5 C5 C5 D5 E5 | F#5 E5 C#5 A4 B4 C#5 | D5 - - D5 - .` },
      then: [
        { level: 1.55, chords: 'G G D D Em Em A A7 G D Em Bm G A7 D D', compWith: 'lute',
          lead: { with: 'reed', v: 0.36, notes: `B5 A5 B5 G5 - D5 | G5 A5 B5 D6 - B5 | A5 F#5 A5 D5 - F#5 | A5 - F#5 D5 - - |
            G5 F#5 G5 E5 - B4 | E5 F#5 G5 B5 - G5 | A5 E5 C#5 A4 C#5 E5 | G5 - F#5 E5 - . |
            B5 A5 B5 G5 - D5 | A5 F#5 D5 A4 D5 F#5 | G5 - B5 E5 - G5 | F#5 - D5 B4 - - |
            B4 D5 G5 B5 A5 G5 | A5 G5 E5 C#5 E5 G5 | F#5 D5 F#5 A5 - F#5 | D5 - D5 D5 - .` } },
        // Everybody has a drink, and somebody has a feeling.
        { level: 1.15, chords: 'Bm Bm A A G G F#7 F#7 Bm A G D Em G A7 A7', comp: 'roll', compV: 0.22, drums: null,
          lead: { with: 'whistle', v: 0.3, notes: `F#5 - B5 B5 - A5 | F#5 - D5 B4 - - | E5 - A5 A5 - G5 | E5 - C#5 A4 - - |
            D5 - G5 G5 - F#5 | D5 - B4 G4 - - | A#4 C#5 F#5 E5 C#5 A#4 | C#5 - - F#4 - . |
            B4 D5 F#5 B5 - F#5 | A4 C#5 E5 A5 - E5 | G4 B4 D5 G5 - D5 | F#5 - A5 D5 - - |
            E5 F#5 G5 B5 - G5 | D5 G5 B5 A5 - G5 | E5 - G5 C#5 - E5 | A5 - - A4 B4 C#5` } },
        { compWith: 'lute', also: [{ with: 'lute', v: 0.4, up: -12 }] },
      ] },
    shire: { level: 0.7, name: 'One Crop, Every Field', per: 8, speed: 3.0, rest: 64, chords: 'G D Em C G C D D Em Bm C G C G D7 G', comp: 'arp', compWith: 'pluck', compV: 0.24,
      lead: { with: 'flute', v: 0.42, notes: `B4 - D5 - G5 - - - | F#5 - E5 D5 A4 - - - | G4 - B4 - E5 - D5 - | C5 - E5 - D5 C5 - - |
        B4 - D5 - G5 - A5 - | G5 - E5 - C5 - - - | D5 - F#5 - A5 - G5 F#5 | A5 - - - - - . . |
        B5 - A5 G5 E5 - - - | D5 - F#5 - B4 - - - | E5 - G5 - C5 - E5 - | D5 - - - B4 - - - |
        E5 - D5 C5 G4 - - - | B4 - D5 - G5 - - - | F#5 - E5 - A4 - C5 - | B4 - - - G4 - . .` },
      then: [
        { level: 1.15, chords: 'C G Am Em C G Am D7', comp: 'pad', compWith: 'pad', compV: 0.24,
          lead: { with: 'whistle', v: 0.28, notes: `E5 - G5 - C6 - - - | B5 - G5 - D5 - - - | C5 - E5 - A5 - G5 - | G5 - - - E5 - . . |
            E5 - G5 - C6 - B5 A5 | B5 - D6 - G5 - - - | A5 - G5 E5 C5 - E5 - | F#5 - - - D5 - . .` } },
        { from: 8, compWith: 'lute', compV: 0.2, also: [{ with: 'bell', v: 0.2, notes: `G4 - - - B4 - - - | F#4 - - - D5 - - - | E4 - - - G4 - - - | B4 - - - D5 - - - |
          G4 - - - E4 - - - | G4 - - - B4 - - - | A4 - - - F#4 - - - | G4 - - - - - . .` }] },
      ] },
    mist: { level: 1.1, name: 'Shiny a While Now', per: 8, speed: 2.1, rest: 48, chords: 'F G Em F F G Am Am Dm Em F G F Em F F', comp: 'pad', compWith: 'pad', compV: 0.3,
      lead: { with: 'bell', v: 0.32, notes: `. . C5 - - - E5 - | D5 - - - B4 - - - | . . B4 - - - G4 - | A4 - - - - - - - |
        . . C5 - - - F5 - | E5 - D5 - B4 - - - | C5 - - - E5 - A4 - | - - - - - - . . |
        . . F5 - - - E5 - | D5 - - - B4 - - - | . . A4 - C5 - E5 - | D5 - - - - - - - |
        C5 - - - A4 - - - | B4 - - - G4 - - - | A4 - - - - - C5 - | F5 - - - - - . .` },
      then: [
        { chords: 'Dm Am F G Dm Em F F', comp: 'arp', compWith: 'pluck', compV: 0.15,
          lead: { with: 'whistle', v: 0.2, notes: `. . A5 - - - F5 - | E5 - - - C5 - - - | . . A4 - C5 - F5 - | D5 - - - - - - - |
            . . A5 - - - G5 F5 | G5 - - - E5 - B4 - | C5 - A4 - - - C5 - | A4 - - - - - . .` } },
      ] },
    edge: { level: 0.7, name: 'Where the Farms Give Out', per: 6, speed: 2.7, rest: 72, chords: 'Am G F E Am C G Am F C Dm E Am G F Am', comp: 'roll', compWith: 'pluck', compV: 0.22,
      lead: { with: 'flute', v: 0.4, notes: `A4 - C5 - E5 - | D5 - - - B4 - | C5 - A4 - F4 - | G#4 - - - - . |
        A4 - C5 - E5 - | G5 - - - E5 - | D5 - B4 - G4 - | A4 - - - - . |
        F5 - E5 - C5 - | E5 - - - G4 - | F4 - A4 - D5 - | B4 - G#4 - E4 - |
        A4 - C5 - E5 - | D5 - G5 - D5 - | C5 - A4 - C5 - | A4 - - - - .` },
      then: [
        // You can see a long way from here.
        { level: 1.2, chords: 'F C G Am F C E E', comp: 'hold', compWith: 'pad', compV: 0.24,
          lead: { with: 'whistle', v: 0.28, notes: `A5 - - - F5 - | G5 - - - E5 - | D5 - G5 - B5 - | A5 - - - E5 . |
            F5 - A5 - C6 - | G5 - E5 - C5 - | B4 - E5 - G#5 - | E5 - - - - .` } },
        { from: 8, also: [{ with: 'lute', v: 0.32, up: -12 }] },
      ] },
    camp: { level: 0.75, name: 'Farthest from Squishnestashire', per: 6, speed: 2.1, rest: 90, chords: 'D G D A Bm G Em A G D Bm A G D A D', comp: 'roll', compWith: 'pluck', compV: 0.2,
      lead: { with: 'flute', v: 0.36, notes: `F#5 - - D5 - A4 | B4 - - D5 - - | F#5 - E5 D5 - - | E5 - - - . . |
        D5 - - B4 - F#4 | G4 - B4 D5 - - | E5 - G5 F#5 - E5 | A4 - - - . . |
        B4 - D5 G5 - - | F#5 - - D5 - - | D5 - C#5 B4 - - | A4 - - - . . |
        B4 - - G4 - B4 | A4 - D5 F#5 - - | E5 - - C#5 - A4 | D5 - - - . .` },
      then: [
        { level: 1.25, chords: 'G A F#m Bm G D Em A', comp: 'hold', compWith: 'pad', compV: 0.22,
          lead: { with: 'pluck', v: 0.42, notes: `B4 - - D5 - G5 | E5 - - C#5 - A4 | C#5 - - F#5 - A5 | F#5 - - D5 - . |
            G5 - F#5 E5 - D5 | F#5 - - A4 - - | G4 - B4 E5 - G5 | E5 - - - - .` } },
        { from: 8, also: [{ with: 'bell', v: 0.12 }, { with: 'pluck', v: 0.22, up: -12 }] },
      ] },
    // The City's waltz, slower, and in two places it goes to the wrong note.
    redline: { level: 1.3, name: 'Magic, Money and Candy (sticky)', per: 6, speed: 3.2, rest: 54, chords: 'C C F G Cm Am D7 G F Fm C A7 Dm G7 Cm C', comp: 'waltz', compWith: 'pluck', compV: 0.26,
      lead: { with: 'reed', v: 0.36, notes: `E5 - G5 - E5 - | C5 - - - D5 E5 | F5 - A5 - F5 - | D5 - - - - . |
        Eb5 - G5 - C6 - | A5 - - - G5 E5 | F#5 - A5 - F#5 - | G5 - - - - . |
        A5 - - G5 F5 - | G#5 - - G5 F5 - | E5 - G5 - E5 - | C#5 - E5 - Bb5 - |
        F5 - E5 F5 A5 - | G5 - F5 - D5 - | Eb5 - - - C5 - | C5 - - - - .` },
      then: [
        // Round the back of the Well, where it stops pretending.
        { level: 0.56, chords: 'Cm Fm G Cm Ab Eb D7 G7', comp: 'climb', compV: 0.24,
          lead: { with: 'flute', v: 0.36, notes: `C5 - Eb5 - G5 - | Ab5 - - F5 - C5 | B4 - D5 - G5 - | Eb5 - - - - . |
            C5 - Eb5 - Ab5 - | G5 - - Eb5 - Bb4 | F#5 - A5 - C6 - | B5 - G5 - F5 .` } },
        { compWith: 'bell', compV: 0.16, lead: { with: 'pluck', v: 0.5 }, also: [{ with: 'reed', v: 0.18, up: -12 }] },
      ] },
    // The same again on Bill's own instrument, and in a better mood.
    bills: { level: 0.9, name: 'Magic, Money and Meat', per: 6, speed: 3.9, rest: 48, chords: 'C C F G C Am D7 G F Fm C A7 Dm G7 C C', comp: 'waltz', compWith: 'bass', compV: 0.3,
      lead: { with: 'lute', v: 0.46, notes: `E5 - G5 G5 E5 - | C5 - - C5 D5 E5 | F5 - A5 A5 F5 - | D5 - - - - . |
        E5 - G5 - C6 C6 | A5 - - - G5 E5 | F#5 - A5 A5 F#5 - | G5 - - - - . |
        A5 - - G5 F5 - | G#5 - - G5 F5 - | E5 - G5 G5 E5 - | C#5 - E5 - A5 - |
        F5 - E5 F5 A5 - | G5 - F5 F5 D5 - | C5 - - - E5 G5 | C5 - C5 - C5 .` },
      // The table in the road, when people sit down at it. `table` is how lively it is, from 0 to 5.
      band: [
        { who: 'somebody whistling', when: (S) => S.table >= 1, with: 'whistle', v: 0.16, notes: joinIn.whistle },
        { who: 'spoons on cups', when: (S) => S.table >= 2, with: 'hammer', v: 0.18, notes: joinIn.hammers },
        { who: 'a squeezebox', when: (S) => S.table >= 3, with: 'reed', v: 0.2, notes: `C5 - E5 E5 C5 - | G4 - - G4 B4 C5 | A4 - F5 F5 A4 - | B4 - - - - . |
          C5 - E5 - G5 G5 | E5 - - - C5 C5 | D5 - F#5 F#5 D5 - | B4 - - - - . |
          F5 - - C5 A4 - | F5 - - C5 G#4 - | C5 - E5 E5 C5 - | A4 - C#5 - E5 - |
          D5 - A4 D5 F5 - | B4 - D5 D5 B4 - | G4 - - - C5 E5 | E4 - E4 - E4 .` },
        { who: 'a piano through a window', when: (S) => S.table >= 4, with: 'piano', v: 0.24, notes: joinIn.piano },
        { who: 'everybody singing', when: (S) => S.table >= 5, with: 'flute', v: 0.3, notes: cityTune },
      ],
      then: [
        { chords: 'F C G7 C F C D7 G F C E7 Am Dm G7 C G7', comp: 'jig',
          lead: { with: 'lute', v: 0.46, notes: `F5 A5 C6 A5 F5 - | E5 G5 C6 G5 E5 - | D5 F5 B5 F5 D5 - | E5 - C5 - - . |
            F5 A5 C6 A5 F5 - | E5 G5 C6 G5 E5 - | F#5 - A5 - C6 - | B5 - G5 - - . |
            A5 A5 . A5 C6 - | G5 G5 . G5 C6 - | G#5 - B5 - E5 - | A5 - E5 C5 - . |
            D5 F5 A5 - F5 - | B4 D5 G5 - F5 - | E5 - C5 - G4 - | G4 A4 B4 C5 D5 .` },
          band: [`. . . . . . | . . . . . . | . . . . . . | G5 A5 G5 E5 - . | . . . . . . | . . . . . . | . . . . . . | D6 - B5 - - . |
            F5 - - A5 - - | E5 - - G5 - - | E5 - - G#5 - - | E5 - - A5 - . | A5 - - F5 - - | D5 - - B5 - - | C6 - - G5 - - | B5 - - - - .`,
          `. . C5 . C5 . | . . C5 . C5 . | . . D5 . D5 . | C5 . C5 C5 . . | . . C5 . C5 . | . . C5 . C5 . | . . D5 . D5 . | D5 . D5 D5 . . |
            . . C5 . C5 . | . . C5 . C5 . | . . B4 . B4 . | C5 . C5 C5 . . | . . D5 . D5 . | . . D5 . D5 . | . . C5 . C5 . | D5 . D5 D5 . .`,
          `A4 - - C5 - - | G4 - - C5 - - | B4 - - D5 - - | C5 - G4 - - . | A4 - - C5 - - | G4 - - C5 - - | A4 - - D5 - - | D5 - B4 - - . |
            C5 C5 . C5 A4 - | C5 C5 . C5 G4 - | B4 - D5 - B4 - | C5 - C5 A4 - . | A4 - D5 - A4 - | G4 - B4 - D5 - | C5 - G4 - E4 - | F4 - - - - .`,
          `F4 . A4 . C5 . | E4 . G4 . C5 . | D4 . F4 . B4 . | E4 . G4 C5 . . | F4 . A4 . C5 . | E4 . G4 . C5 . | F#4 . A4 . C5 . | G4 . B4 D5 . . |
            F4 . A4 . C5 . | E4 . G4 . C5 . | E4 . G#4 . B4 . | E4 . A4 C5 . . | D4 . F4 . A4 . | D4 . G4 . B4 . | E4 . G4 . C5 . | D5 B4 G4 F4 D4 .`,
          `F5 - - - C5 - | E5 - - - C5 - | D5 - - - B4 - | E5 - C5 - - . | F5 - - - C5 - | E5 - - - C5 - | F#5 - - - D5 - | G5 - - - - . |
            A5 - A5 - F5 - | G5 - G5 - E5 - | E5 - E5 - G#4 - | A4 - C5 - - . | F5 - - - D5 - | F5 - - - D5 - | E5 - - - C5 - | G4 - - - - .`] },
        { drums: 'waltz', also: [{ with: 'lute', v: 0.24, up: -12 }] },
      ] },
    // The waltz again, on what each house has: a clock and a flute, a good piano, and hammers.
    oldest: { level: 1.0, name: 'Magic, Money and Manners', per: 6, speed: 2.7, rest: 60, chords: 'Am Am Dm E Am C D7 G F Fm C A7 Dm E Am Am', comp: 'waltz', compWith: 'bell', compV: 0.16,
      lead: { with: 'flute', v: 0.38, notes: `E5 - C5 - E5 - | A4 - - - B4 C5 | D5 - F5 - D5 - | B4 - - - - . |
        E5 - A5 - C6 - | G5 - - - E5 C5 | F#5 - A5 - F#5 - | D5 - - - - . |
        A5 - - G5 F5 - | G#5 - - F5 C5 - | E5 - G5 - E5 - | C#5 - E5 - G5 - |
        F5 - E5 D5 A4 - | G#4 - B4 - E5 - | C5 - - - B4 - | A4 - - - - .` },
      then: [
        // The good room, which is only for visitors.
        { level: 1.2, chords: 'F C Dm Am F C Bb E7', comp: 'hold', compWith: 'pad', compV: 0.22,
          lead: { with: 'piano', v: 0.34, notes: `A5 - - C6 - - | G5 - - E5 - - | F5 - E5 D5 - - | E5 - - - - . |
            A5 - C6 - F5 - | G5 - C6 - E5 - | D5 - F5 - Bb5 - | G#5 - E5 - - .` } },
        { from: 8, also: [{ with: 'bell', v: 0.13 }, { with: 'flute', v: 0.18, up: -12 }] },
      ] },
    manor: { level: 1.0, name: 'Magic, Money and Lawns', per: 6, speed: 3.6, rest: 60, chords: 'C G Am F C Am D7 G F C F C Dm G7 C C', comp: 'waltz', compWith: 'pluck', compV: 0.2,
      lead: { with: 'pluck', v: 0.46, notes: `G5 - E5 - G5 - | D5 - - - B4 D5 | C5 - E5 - A5 - | F5 - - - - . |
        E5 - G5 - C6 - | A5 - - - G5 E5 | F#5 - A5 - F#5 - | G5 - - - - . |
        A5 - F5 - A5 - | G5 - E5 - C5 - | A5 - F5 - D5 - | E5 - - - - . |
        F5 - E5 F5 A5 - | G5 - F5 - D5 - | C5 - - - E5 G5 | C5 - - - - .` },
      then: [
        // Croquet.
        { level: 0.6, chords: 'G D Em C G A7 D7 G7', comp: 'climb', compV: 0.18,
          lead: { with: 'flute', v: 0.34, notes: `B5 - - A5 G5 - | A5 - - F#5 - - | G5 - F#5 E5 - - | E5 - - - - . |
            D5 - G5 - B5 - | C#6 - A5 - G5 - | F#5 - A5 - C6 - | B5 - G5 - F5 .` } },
        { level: 0.8, lead: { with: 'piano', v: 0.4 }, also: [{ with: 'flute', v: 0.24, notes: `E4 - - - - - | D4 - - - G4 - | E4 - - - - - | F4 - - - A4 . |
          G4 - - - - - | A4 - - - - - | C5 - - - A4 - | B4 - - - - . | C5 - - - A4 - | C5 - - - G4 - | A4 - - - F4 - | G4 - - - - . |
          F4 - - - A4 - | B4 - - - F4 - | E4 - - - - - | E4 - - - - .` }] },
      ] },
    // "The semester is over": the halls are quiet, so this is mostly gaps
    college: { level: 0.8, name: 'Six Spires, Nobody In', per: 6, speed: 2.7, rest: 80, chords: 'Am Em F C Dm Am Dm E7 Am G F C Dm E7 Am Am', comp: 'waltz', compWith: 'bell', compV: 0.12,
      lead: { with: 'flute', v: 0.3, notes: `E5 - - A5 - - | G5 - - B4 - - | C5 - D5 C5 A4 - | G4 - - - - . |
        F5 - - D5 - - | E5 - C5 A4 - - | D5 - F5 B4 - - | G#4 - - - - . |
        A4 - C5 E5 - - | D5 - B4 G4 - - | A4 - C5 F5 - - | E5 - - - - . |
        D5 - F5 A5 - - | G#5 - E5 B4 - - | C5 - B4 A4 - - | A4 - - - - .` },
      then: [
        { chords: 'F C Dm Am F G E7 E7', comp: 'hold', compWith: 'pad', compV: 0.2,
          lead: { with: 'pluck', v: 0.42, notes: `C5 - F5 A5 - - | G5 - E5 C5 - - | D5 - F5 A5 - - | E5 - - - - . |
            F5 - - A4 - - | G5 - D5 B4 - - | G#4 - B4 D5 - - | E5 - - - - .` } },
        { level: 1.2, from: 8, compWith: 'pluck', compV: 0.16, lead: { with: 'bell', v: 0.28 }, also: [{ with: 'flute', v: 0.14, up: -12 }] },
      ] },
    // The College's shelves: on tiptoe, in case somebody looks up.
    books: { level: 0.95, name: 'You Have to Ask', per: 8, speed: 3.4, rest: 72, chords: 'C Am Dm G C Em F G C Am Dm E7 F C G C', comp: 'tiptoe', compWith: 'pluck', compV: 0.2,
      lead: { with: 'pluck', v: 0.42, notes: `E5 . G5 . E5 . C5 . | A4 . C5 . E5 - - . | F5 . A5 . F5 . D5 . | B4 . D5 . G5 - - . |
        E5 . G5 . C6 . G5 . | B5 . G5 . E5 - - . | A5 . F5 . C5 . F5 . | D5 - - - . . . . |
        E5 . G5 . E5 . C5 . | A4 . C5 . A5 - - . | F5 . D5 . A4 . D5 . | G#4 . B4 . E5 - - . |
        C5 . F5 . A5 . F5 . | G5 . E5 . C5 . E5 . | D5 . B4 . G4 . B4 . | C5 - - - . . . .` },
      then: [
        // Chapter two. You'd forgotten that you were standing up.
        { level: 0.65, chords: 'F F C C Dm A7 Dm G7', comp: 'pad', compWith: 'pad', compV: 0.2,
          lead: { with: 'flute', v: 0.32, notes: `A4 - - - C5 - F5 - | A5 - - - F5 - . . | G4 - - - C5 - E5 - | G5 - - - E5 - . . |
            F5 - E5 - D5 - A4 - | C#5 - E5 - G5 - E5 - | F5 - - - D5 - A4 - | B4 - D5 - F5 - . .` } },
        { from: 8, lead: { with: 'bell', v: 0.28 }, also: [{ with: 'pluck', v: 0.3, up: -12 }] },
      ] },
    // Restoration: a lullaby, for people who've been told to lie still.
    healing: { level: 0.9, name: 'Bumps and Bruises', per: 6, speed: 2.6, rest: 66, chords: 'F C Dm Bb F Am Gm C Dm Am Bb F Gm C7 F F', comp: 'roll', compWith: 'pluck', compV: 0.16,
      lead: { with: 'piano', v: 0.36, notes: `C5 - - A4 - C5 | E5 - - C5 - - | D5 - F5 A5 - - | F5 - - D5 - . |
        C5 - - A4 - C5 | E5 - - A5 - - | G5 - F5 D5 - Bb4 | C5 - - - - . |
        A5 - - F5 - D5 | E5 - - C5 - - | D5 - F5 Bb5 - - | A5 - - F5 - . |
        G5 - F5 D5 - - | E5 - C5 Bb4 - - | A4 - C5 F5 - - | F5 - - - - .` },
      then: [
        { level: 0.85, chords: 'Bb F C Dm Bb F G7 C', comp: 'hold', compWith: 'pad', compV: 0.22,
          lead: { with: 'flute', v: 0.32, notes: `F5 - - Bb5 - - | A5 - G5 F5 - - | E5 - - G5 - - | F5 - E5 D5 - . |
            D5 - - F5 - - | C5 - - A4 - - | B4 - D5 F5 - - | E5 - - - - .` } },
        { from: 8, also: [{ with: 'flute', v: 0.2, up: -12 }] },
      ] },
    // Where the magic's done. It can't settle on a key, and nor could you.
    spells: { level: 0.9, name: 'Don\'t Lean on Anything', per: 8, speed: 4.2, rest: 64, chords: 'D E D E Bm E G A D E D E F#m Bm G A', comp: 'arp', compWith: 'pluck', compV: 0.22,
      lead: { with: 'bell', v: 0.32, notes: `F#5 - A5 - . . F#5 - | G#5 - B5 - - - . . | A5 - F#5 - . . D5 - | B4 - E5 - - - . . |
        D5 - F#5 - B5 - F#5 - | G#5 - E5 - B4 - . . | B4 - D5 - G5 - B5 - | A5 - - - E5 - . . |
        F#5 - A5 - . . D6 - | B5 - G#5 - - - . . | A5 - F#5 - . . A5 - | G#5 - E5 - - - . . |
        C#5 - F#5 - A5 - F#5 - | D5 - B4 - F#5 - D5 - | G5 - D5 - B4 - D5 - | C#5 - E5 - A5 - . .` },
      then: [
        // It's meant to be doing that.
        { chords: 'Bb C Bb C Dm C Bb A', comp: 'halves', compWith: 'pad', compV: 0.2,
          lead: { with: 'whistle', v: 0.24, notes: `D5 - - - F5 - Bb5 - | G5 - - - E5 - C5 - | F5 - - - D5 - Bb4 - | E5 - - - - - . . |
            A5 - - - F5 - D5 - | G5 - - - E5 - C5 - | F5 - D5 - Bb4 - D5 - | C#5 - - - E5 - . .` } },
        { level: 0.85, compWith: 'lute', lead: { with: 'flute', v: 0.34 }, also: [{ with: 'bell', v: 0.14 }] },
      ] },
    rails: { level: 0.7, name: 'The Long Way Round', per: 8, speed: 4.4, rest: 56, chords: 'G Em C D G Em Am D C G Am Em C D G G', comp: 'arp', compWith: 'pluck', compV: 0.26,
      lead: { with: 'reed', v: 0.34, notes: `D5 - B4 - G4 - B4 D5 | E5 - - - B4 - - - | C5 - E5 - G5 - E5 C5 | D5 - - - A4 - . . |
        D5 - B4 - G4 - B4 D5 | G5 - - - E5 - - - | C5 - E5 - A5 - G5 E5 | F#5 - - - D5 - . . |
        E5 - G5 - E5 - C5 - | D5 - - - B4 - - - | C5 - B4 - A4 - C5 - | B4 - - - G4 - - - |
        E5 - G5 - C5 - E5 - | F#5 - A5 - D5 - F#5 - | G5 - D5 - B4 - D5 - | G4 - - - - - . .` },
      then: [
        // Through the fields, with nothing to stop for.
        { level: 0.7, chords: 'C C G G Am Am D D C Bm Am G Am C D D7', comp: 'strum', compWith: 'lute', compV: 0.24,
          lead: { with: 'flute', v: 0.4, notes: `E5 - G5 - C6 - G5 E5 | E5 - - - C5 - . . | D5 - G5 - B5 - G5 D5 | D5 - - - B4 - . . |
            C5 - E5 - A5 - E5 C5 | E5 - - - A4 - . . | F#5 - A5 - D5 - F#5 - | A5 - - - - - . . |
            G5 - G5 E5 - - C5 - | F#5 - F#5 D5 - - B4 - | E5 - E5 C5 - - A4 - | D5 - - - B4 - G4 - |
            A4 - C5 - E5 - A5 - | G5 - E5 - C5 - E5 - | F#5 - D5 - A4 - D5 - | C5 - - - A4 - . .` } },
        { level: 0.85, from: 8, also: [{ with: 'flute', v: 0.3, up: -12 }, { with: 'bell', v: 0.1 }] },
      ] },
    // Minor, and then major. That is the joke.
    candywood: { level: 0.9, name: 'Sour First', per: 6, speed: 2.9, rest: 60, chords: 'Dm A7 Dm Gm D G A7 D Dm A7 Dm Gm D G A7 D', comp: 'roll', compWith: 'pluck', compV: 0.2,
      lead: { with: 'bell', v: 0.32, notes: `D5 - F5 - A5 - | G5 - E5 - C#5 - | D5 - A4 - F4 - | G4 - Bb4 - - . |
        A4 - D5 - F#5 - | G5 - D5 - B4 - | E5 - G5 - C#5 - | D5 - - - - . |
        F5 - E5 D5 A4 - | E5 - - - C#5 - | D5 - F5 - A5 - | Bb5 - A5 G5 - . |
        F#5 - A5 - D5 - | B4 - D5 - G5 - | E5 - C#5 - A4 - | D5 - - - - .` },
      then: [
        // The middle, which is chewy.
        { level: 1.2, chords: 'Bb F Gm Dm Bb F A7 A7', comp: 'waltz', compWith: 'bell', compV: 0.13,
          lead: { with: 'pluck', v: 0.46, notes: `D5 - F5 - Bb5 - | A5 - - F5 - C5 | Bb4 - D5 - G5 - | F5 - - - D5 . |
            Bb5 - A5 G5 F5 - | A5 - F5 - C5 - | C#5 - E5 - G5 - | A5 - - - - .` } },
        { level: 0.9, from: 8, also: [{ with: 'flute', v: 0.24, up: -12 }] },
      ] },
    seaside: { level: 0.75, name: 'Nobody Will Own Up to It', per: 6, speed: 3.6, rest: 60, chords: 'G G F G C G D7 G G G F C G D7 G G', comp: 'roll', compWith: 'pluck', compV: 0.24,
      lead: { with: 'reed', v: 0.33, notes: `D5 - D5 B4 - G4 | B4 - D5 G5 - - | F5 - F5 C5 - A4 | B4 - - G4 - . |
        E5 - E5 G5 - E5 | D5 - B4 G4 - B4 | A4 - D5 C5 - A4 | G4 - - - . . |
        G5 - G5 D5 - B4 | D5 - G5 B5 - - | A5 - F5 C5 - F5 | E5 - - C5 - . |
        D5 - B4 D5 - G5 | F#5 - D5 A4 - C5 | B4 - - G4 - - | G4 - - - . .` },
      then: [
        { chords: 'C G D7 G C G A7 D7', comp: 'hold', compWith: 'pad', compV: 0.22,
          lead: { with: 'whistle', v: 0.27, notes: `E5 - G5 E5 - C5 | D5 - G5 B4 - - | A4 - D5 F#5 - A5 | G5 - - D5 - . |
            E5 - G5 C6 - G5 | B5 - G5 D5 - - | C#5 - E5 A5 - G5 | F#5 - - D5 - .` } },
        // Everybody now, although they'll all deny it.
        { level: 0.9, drums: 'jig', also: [{ with: 'flute', v: 0.26, notes: `B4 - - G4 - - | D4 - - G4 - - | A4 - - F4 - - | D4 - - - - . | G4 - - E4 - - | G4 - - D4 - - |
          F#4 - - A4 - - | B4 - - - - . | B4 - - G4 - - | B4 - - D5 - - | C5 - - A4 - - | G4 - - E4 - . | B4 - - G4 - - | A4 - - F#4 - - | D4 - - - - - | D4 - - - - .` }] },
      ] },
    depot: { level: 0.75, name: 'Two Stones Having an Argument', per: 8, speed: 3.7, rest: 32, chords: 'Dm Dm C Dm F C Dm A7 Dm Dm C Dm Bb C Dm Dm', comp: 'drive', compWith: 'bass', compV: 0.3, drums: 'drive',
      lead: { with: 'reed', v: 0.3, notes: `D4 - F4 - A4 - F4 - | D4 - - - . . A4 G4 | E4 - G4 - C5 - G4 - | D4 - - - - - . . |
        A4 - C5 - F5 - C5 - | G4 - - - . . E4 G4 | F4 - A4 - D5 - A4 - | C#4 - E4 - A4 - . . |
        D4 - F4 - A4 - F4 - | D5 - - - . . A4 G4 | E4 - G4 - C5 - G4 - | D4 - - - - - . . |
        D5 - Bb4 - F4 - Bb4 - | C5 - G4 - E4 - G4 - | A4 - F4 - D4 - F4 - | D4 - - - - - . .` },
      then: [
        // The other stone's side of it.
        { chords: 'Bb Bb C C Gm Gm A7 A7', comp: 'gallop', drums: 'gallop',
          lead: { with: 'lute', v: 0.5, notes: `D5 - - F5 - - Bb4 - | D5 - Bb4 - F4 - . . | E5 - - G5 - - C5 - | E5 - C5 - G4 - . . |
            G4 - Bb4 - D5 - G5 - | F5 - D5 - Bb4 - G4 - | A4 - C#5 - E5 - G5 - | E5 - - - C#5 - A4 .` } },
        { from: 8, also: [{ with: 'hammer', v: 0.13, up: 12 }] },
      ] },
    // Down in the Heart. Each is for the town that it plays in, and the rest of the Heart has no tune at all.
    moonbeneath: { level: 0.9, name: 'She Isn\'t Looking', per: 6, speed: 2.5, rest: 84, chords: 'Dm Bb F C Dm Gm A7 A7 F C Bb F Gm Dm A7 D', comp: 'roll', compWith: 'pluck', compV: 0.17,
      lead: { with: 'bell', v: 0.3, notes: `D5 - - A5 - - | F5 - - D5 - - | C5 - F5 A5 - - | G5 - - - - . |
        F5 - - A5 - - | Bb5 - A5 G5 - - | E5 - - A4 - - | C#5 - - - - . |
        A5 - - C6 - - | G5 - - E5 - - | F5 - D5 Bb4 - - | C5 - - - - . |
        D5 - - G5 - - | F5 - E5 D5 - - | C#5 - E5 A4 - - | D5 - - - - .` },
      then: [
        // Nor is anybody else.
        { level: 0.9, chords: 'Gm Dm Bb F Gm Dm E7 A7', comp: 'hold', compWith: 'pad', compV: 0.22,
          lead: { with: 'flute', v: 0.28, notes: `Bb4 - - D5 - - | A4 - - F5 - - | D5 - F5 Bb5 - - | A5 - - - - . |
            G5 - - D5 - - | F5 - - A4 - - | G#4 - B4 E5 - - | C#5 - - E5 - .` } },
        { from: 8, also: [{ with: 'flute', v: 0.18, up: -12 }] },
      ] },
    hollow: { level: 0.95, name: 'Mud (a Love Song)', per: 6, speed: 3.9, rest: 48, chords: 'Gm Gm Cm D7 Gm Eb Cm D7 Bb F Cm Gm Eb Cm D7 Gm', comp: 'waltz', compWith: 'bass', compV: 0.3,
      lead: { with: 'reed', v: 0.32, notes: `G4 - G4 Bb4 - G4 | D5 - - - Bb4 - | C5 - C5 Eb5 - C5 | A4 - - - . . |
        G4 - G4 Bb4 - D5 | G5 - - Eb5 - - | C5 - D5 Eb5 - C5 | D5 - - - . . |
        F5 - F5 D5 - Bb4 | C5 - A4 F4 - - | Eb5 - D5 C5 - Eb5 | D5 - Bb4 G4 - - |
        G4 - Bb4 Eb5 - - | D5 - C5 G4 - . | F#4 - A4 C5 - A4 | G4 - - . G4 .` },
      band: [{ who: 'Philip, on a lute', when: (S) => S.quests.hollowbar >= 3, with: 'lute', v: 0.36, notes: `G4 D4 Bb4 D4 G4 D4 | G4 D4 Bb4 D4 G4 D4 | C4 G4 Eb4 G4 C5 G4 | D4 F#4 A4 F#4 C5 A4 |
          G4 D4 Bb4 D4 G4 D4 | Eb4 G4 Bb4 G4 Eb4 G4 | C4 G4 Eb4 G4 C5 G4 | D4 F#4 A4 F#4 C5 A4 |
          Bb3 F4 D4 F4 Bb4 F4 | F4 A4 C5 A4 F4 A4 | C4 G4 Eb4 G4 C5 G4 | G4 D4 Bb4 D4 G4 D4 |
          Eb4 G4 Bb4 G4 Eb4 G4 | C4 G4 Eb4 G4 C5 G4 | D4 F#4 A4 F#4 C5 A4 | G4 D4 Bb4 D4 G4 .` }],
      then: [
        // The verse about her eyes, which are also mud.
        { level: 0.7, chords: 'Eb Bb F Gm Eb Bb D7 D7 Gm F Eb D7 Cm Gm D7 Gm', comp: 'jig', compV: 0.26,
          lead: { with: 'flute', v: 0.36, notes: `G5 - G5 Eb5 - Bb4 | F5 - - D5 - - | C5 - C5 A4 - F4 | G4 - Bb4 D5 - . |
            G5 - G5 Eb5 - Bb4 | F5 - - Bb5 - - | A5 - F#5 D5 - C5 | A4 - - - . . |
            Bb4 - D5 G5 - D5 | A4 - C5 F5 - C5 | G4 - Bb4 Eb5 - Bb4 | F#4 - A4 D5 - - |
            Eb5 - Eb5 C5 - G4 | D5 - D5 Bb4 - G4 | A4 - C5 F#4 - A4 | G4 - - . G4 .` },
          band: [`Eb4 G4 Bb4 G4 Eb4 G4 | Bb3 F4 D4 F4 Bb4 F4 | F4 A4 C5 A4 F4 A4 | G4 D4 Bb4 D4 G4 D4 |
            Eb4 G4 Bb4 G4 Eb4 G4 | Bb3 F4 D4 F4 Bb4 F4 | D4 F#4 A4 F#4 C5 A4 | D4 F#4 A4 F#4 C5 A4 |
            G4 D4 Bb4 D4 G4 D4 | F4 A4 C5 A4 F4 A4 | Eb4 G4 Bb4 G4 Eb4 G4 | D4 F#4 A4 F#4 C5 A4 |
            C4 G4 Eb4 G4 C5 G4 | G4 D4 Bb4 D4 G4 D4 | D4 F#4 A4 F#4 C5 A4 | G4 D4 Bb4 D4 G4 .`] },
        { drums: 'waltz', also: [{ with: 'reed', v: 0.18, up: -12 }] },
      ] },
    // The station's own five notes are the first five here: red, green, blue, purple, green. Until they're mended, there are only the chords.
    gripair: { level: 0.9, name: 'Passengers Are Invited to Look Up', per: 8, speed: 2.7, rest: 72, chords: 'C F Am G C F G C Am Em F C F G C C', comp: 'pad', compWith: 'pad', compV: 0.24,
      lead: { with: 'pad', v: 0.1, notes: `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . |
        . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | C4 - - - - - - .` },
      band: [{ who: 'the roof of Grip Station', when: (S) => S.quests.gripsong >= 2, with: 'bell', v: 0.36, notes: `G4 - C5 - D5 - G5 - | C5 - - - - - - - | E5 - D5 - C5 - A4 - | D5 - - - - - . . |
        G4 - C5 - D5 - G5 - | A5 - - - G5 - F5 - | D5 - - - B4 - - - | C5 - - - - - . . |
        E5 - - - C5 - A4 - | B4 - - - G4 - - - | A4 - C5 - F5 - - - | E5 - - - - - . . |
        F5 - E5 - D5 - C5 - | B4 - - - D5 - - - | G4 - C5 - D5 - G5 - | C5 - - - - - . .` }],
      then: [
        // The five notes come back near the end, over the wrong chord, and then the right one.
        { chords: 'Am Em F C Am F Gsus4 G', comp: 'halves', lead: null,
          band: [`E5 - - - C5 - A4 - | B4 - - - G4 - - - | A4 - C5 - F5 - - - | G5 - - - - - . . |
            A5 - G5 - E5 - C5 - | F5 - - - C5 - A4 - | G4 - C5 - D5 - G5 - | D5 - - - - - . .`] },
      ] },
    stepwell: { level: 0.85, name: 'A Shanty with One Word in It', per: 6, speed: 3.3, rest: 72, chords: 'Em Em D Em G D Am B7 Em G D Am Em D B7 Em', comp: 'roll', compWith: 'pluck', compV: 0.2,
      lead: { with: 'whistle', v: 0.26, notes: `E5 - B4 E5 - F#5 | G5 - - F#5 E5 - | D5 - A4 D5 - F#5 | E5 - - - - . |
        G5 - G5 B5 - G5 | A5 - F#5 D5 - - | C5 - E5 A5 - G5 | F#5 - - - - . |
        G5 - E5 B4 - E5 | D5 - G5 B5 - - | A5 - F#5 D5 - F#5 | E5 - C5 A4 - - |
        B4 - E5 G5 - - | F#5 - D5 A4 - - | B4 - D#5 F#5 - D#5 | E5 - - - - .` },
      then: [
        { chords: 'C G D Em C Am B7 B7', comp: 'hold', compWith: 'pad', compV: 0.22,
          lead: { with: 'flute', v: 0.34, notes: `G5 - E5 C5 - E5 | D5 - G5 B5 - - | A5 - F#5 D5 - F#5 | G5 - - E5 - . |
            E5 - G5 C6 - G5 | E5 - A5 C6 - - | B5 - A5 F#5 - D#5 | B4 - - - - .` } },
        // The rest of the court comes in, an octave down, because they're under more water.
        { also: [{ with: 'reed', v: 0.2, up: -12 }, { with: 'pad', v: 0.16, up: -12 }] },
      ] },
    fight: { top: true, sudden: true, level: 0.85, name: 'Planned Actions Only', per: 8, speed: 5.1, rest: 0, chords: 'Dm Dm Bb C Dm Dm Gm A7 Bb C Dm F Gm Bb A7 A7', comp: 'drive', compWith: 'pluck', compV: 0.26, drums: 'drive',
      lead: { with: 'reed', v: 0.36, notes: `D5 . D5 F5 . E5 D5 . | A4 . A4 D5 . E5 F5 . | F5 . F5 D5 . F5 Bb5 . | G5 . E5 C5 . E5 G5 . |
        A5 . A5 F5 . E5 D5 . | F5 . D5 A4 . D5 F5 . | G5 . Bb5 A5 . G5 D5 . | E5 - C#5 - A4 - C#5 E5 |
        D5 - F5 - Bb5 - A5 G5 | G5 - E5 - C5 - - . | F5 - A5 - D5 - E5 F5 | C5 - F5 - A5 - - . |
        Bb5 . A5 G5 . F5 D5 . | D5 . F5 Bb5 . A5 F5 . | E5 - G5 - A5 - G5 E5 | C#5 - E5 - A4 - - .` },
      then: [
        { level: 0.8, chords: 'Gm Gm Dm Dm Eb Eb A7 A7 Gm C F Bb Eb A7 Dm A7', comp: 'gallop', drums: 'gallop',
          lead: { with: 'flute', v: 0.5, notes: `G5 - - D5 - - Bb4 - | Bb5 . A5 . G5 . D5 . | F5 - - D5 - - A4 - | A5 . G5 . F5 . D5 . |
            Eb5 - - G5 - - Bb5 - | G5 . Eb5 . Bb4 . Eb5 . | C#5 E5 G5 E5 A5 - G5 - | E5 - C#5 - A4 - . . |
            G4 Bb4 D5 G5 D5 Bb4 D5 . | C5 E5 G5 C6 G5 E5 G5 . | F4 A4 C5 F5 C5 A4 C5 . | Bb4 D5 F5 Bb5 F5 D5 F5 . |
            G5 - Bb5 - Eb5 - G5 - | E5 - G5 - C#5 - E5 - | D5 . F5 . A5 . D6 . | C#6 - A5 - G5 E5 C#5 .` } },
        { compWith: 'lute', drums: ['beat', 'push'], also: [{ with: 'lute', v: 0.34, up: -12 }] },
      ] },
    // For things that were conjured, and other things that shouldn't be up and about. The rest get the other one.
    bigfight: { top: true, sudden: true, level: 0.8, name: 'It Was Fine Until It Moved', per: 6, speed: 5.6, rest: 0, chords: 'Em Em C D Em Em Am B7 Em G D Am C D B7 B7', comp: 'jig', compWith: 'lute', compV: 0.4, drums: 'charge',
      lead: { with: 'reed', v: 0.38, notes: `E5 - E5 G5 F#5 E5 | B4 - B4 E5 - . | C5 - E5 G5 - E5 | D5 F#5 A5 F#5 - . |
        E5 - E5 G5 F#5 E5 | B5 - A5 G5 - . | A5 G5 E5 C5 E5 A5 | F#5 - D#5 B4 - . |
        B5 - B5 G5 - E5 | D5 - G5 B5 - . | A5 - A5 F#5 - D5 | C5 - E5 A5 - . |
        G5 E5 C5 G5 E5 C5 | A5 F#5 D5 A5 F#5 D5 | B4 D#5 F#5 A5 F#5 D#5 | B5 - - B4 . .` },
      then: [
        // It gets up again.
        { level: 0.7, chords: 'Am Am Em Em F F B7 B7 Am D G C Am F B7 B7', comp: 'roll', compWith: 'pluck', compV: 0.28, drums: 'jig',
          lead: { with: 'flute', v: 0.5, notes: `C5 - - E5 - - | A5 - - E5 C5 . | B4 - - E5 - - | G5 - - E5 B4 . |
            A4 - - C5 - - | F5 - - C5 A4 . | D#5 - F#5 A5 - F#5 | B4 - - - . . |
            E5 - A5 C6 - A5 | F#5 - A5 D6 - A5 | D5 - G5 B5 - G5 | E5 - G5 C6 - G5 |
            A5 - E5 C5 - E5 | A5 - F5 C5 - F5 | F#5 D#5 B4 F#5 D#5 B4 | A5 F#5 D#5 B4 . .` } },
        { also: [{ with: 'lute', v: 0.34, up: -12 }] },
        { chords: 'Em B7 Em B7 G D Am B7 C G Am Em C Am B7 B7',
          lead: { with: 'reed', v: 0.36, notes: `G5 - F#5 E5 - B4 | D#5 - F#5 B4 - . | G5 - B5 E5 - G5 | F#5 - D#5 B4 - . |
            B5 - G5 D5 - G5 | A5 - F#5 D5 - . | C6 - A5 E5 - A5 | B5 - - F#5 - . |
            E5 C5 G4 E5 C5 G4 | D5 B4 G4 D5 B4 G4 | C5 A4 E5 C5 A4 E5 | B4 G4 E5 B4 G4 E5 |
            C5 E5 G5 C6 - G5 | A4 C5 E5 A5 - E5 | D#5 - F#5 - A5 - | B5 - A5 F#5 D#5 B4` } },
      ] },
  };

  // Backgrounds. `n` layers are filtered noise that never stops and sways a
  // little. `fx` layers drop a sound in now and then, `every` so many seconds.
  // `when` is asked about the hour, the job flags and who is listening.
  const day = (s) => !s.night, night = (s) => s.night;
  const dryday = (s) => day(s) && !s.wet, drynight = (s) => night(s) && !s.wet;
  const wind = { n: 'pink', bp: 420, q: 0.6, v: 0.16, sway: [0.09, 0.6] };
  const fields = [wind, { fx: 'bird', every: [3, 10], v: 0.6, when: dryday }, { fx: 'cricket', every: [0.9, 2.2], v: 0.5, when: drynight }, { fx: 'owl', every: [14, 40], v: 0.6, when: night }];
  const places = {
    square: [{ n: 'pink', bp: 520, q: 0.8, v: 0.13, sway: [0.31, 0.5], when: day }, { n: 'brown', lp: 700, v: 0.13, sway: [0.12, 0.3] },
      { fx: 'carhum', every: [9, 22], v: 0.6 }, { fx: 'bird', every: [7, 20], v: 0.35, when: dryday }, { fx: 'townbell', every: [45, 100], v: 0.5 }, { fx: 'cricket', every: [2, 6], v: 0.25, when: drynight }],
    tavern: [{ n: 'pink', bp: 430, q: 0.9, v: 0.2, sway: [0.43, 0.5] }, { n: 'brown', lp: 260, v: 0.14, sway: [0.2, 0.3] },
      { fx: 'crackle', every: [0.15, 0.9], v: 0.6 }, { fx: 'clink', every: [2.5, 9], v: 0.5 }],
    shop: [{ n: 'brown', lp: 240, v: 0.08, sway: [0.1, 0.3] }, { fx: 'tick', every: [1, 1], v: 0.5 }],
    fields,
    // Session Zero: "a shiny mist over the whole village ... and lute music, somehow a bad cover of itself, that only Iter could hear."
    // Iter is a Drau. That every Drau can hear it is made up.
    hamlet: [{ n: 'brown', lp: 900, v: 0.12, sway: [0.17, 0.3] }, { fx: 'shimmer', every: [2.5, 7], v: 0.5 }, { fx: 'cricket', every: [2, 5], v: 0.3, when: drynight },
      { fx: 'badlute', every: [9, 18], v: 0.8, when: (s) => s.race === 'drau', src: 'Sessions/Session Zero.md' }],
    brokenfloor: [{ n: 'brown', lp: 220, v: 0.12, sway: [0.2, 0.3] }, { fx: 'crackle', every: [0.4, 2], v: 0.45 }, { fx: 'creak', every: [5, 14], v: 0.5 },
      { fx: 'puff', every: [2, 6], v: 0.4, when: (s) => !s.flags.swarmCleared }],
    farm: [...fields, { fx: 'honkfar', every: [8, 20], v: 0.5, when: (s) => !s.flags.gooseGone }],
    lake: [wind, { n: 'brown', lp: 520, v: 0.2, sway: [0.28, 0.8] }, { fx: 'lap', every: [1.8, 4.5], v: 0.5 }, { fx: 'honkfar', every: [12, 32], v: 0.4 }, { fx: 'cricket', every: [1, 3], v: 0.4, when: drynight }],
    redline: [{ n: 'pink', bp: 480, q: 0.8, v: 0.13, sway: [0.27, 0.5] }, { n: 'brown', lp: 400, v: 0.13, sway: [0.1, 0.4] },
      { fx: 'sugar', every: [0.4, 2.2], v: 0.5 }, { fx: 'cornercall', every: [9, 24], v: 0.5 }, { fx: 'clink', every: [2, 7], v: 0.5 }, { fx: 'drip', every: [4, 11], v: 0.5 }],
    block: [{ n: 'pink', bp: 480, q: 0.8, v: 0.13, sway: [0.27, 0.5] }, { fx: 'sugar', every: [0.8, 3], v: 0.4 }, { fx: 'cleaver', every: [5, 14], v: 0.3 }, { fx: 'clink', every: [1, 4], v: 0.6 }, { fx: 'cornercall', every: [14, 34], v: 0.4 }],
    butcher: [{ n: 'brown', lp: 260, v: 0.12, sway: [0.2, 0.3] }, { fx: 'cleaver', every: [2, 6], v: 0.55 }, { fx: 'crackle', every: [0.1, 0.6], v: 0.5 }],
    oldest: [{ n: 'brown', lp: 360, v: 0.14, sway: [0.08, 0.4] }, { fx: 'sugar', every: [2, 6], v: 0.3 }, { fx: 'clink', every: [3, 9], v: 0.4 }, { fx: 'townbell', every: [50, 110], v: 0.3 }],
    parlour: [{ n: 'brown', lp: 200, v: 0.08, sway: [0.1, 0.3] }, { fx: 'tick', every: [1, 1], v: 0.4 }, { fx: 'crackle', every: [0.3, 1.2], v: 0.4 }, { fx: 'purr', every: [5, 12], v: 0.5 }],
    press: [{ n: 'brown', lp: 240, v: 0.1, sway: [0.1, 0.3] }, { fx: 'press', every: [2.4, 3.2], v: 0.35 }, { fx: 'creak', every: [9, 22], v: 0.3 }],
    garden: [{ n: 'pink', bp: 420, q: 0.6, v: 0.1, sway: [0.09, 0.6] }, { fx: 'bird', every: [4, 12], v: 0.6, when: dryday }, { fx: 'snip', every: [3, 9], v: 0.5, when: day }, { fx: 'cricket', every: [1, 3], v: 0.4, when: drynight }],
    depot: [{ n: 'brown', lp: 300, v: 0.2, sway: [0.07, 0.4] }, { fx: 'sigil', every: [3, 8], v: 0.6 }, { fx: 'chain', every: [4, 12], v: 0.5 }, { fx: 'hammer', every: [2, 9], v: 0.4, when: day }, { fx: 'carhum', every: [10, 24], v: 0.8 }],
    camp: [wind, { fx: 'crackle', every: [0.12, 0.7], v: 0.7 }, { fx: 'cricket', every: [1.2, 3], v: 0.4 }, { fx: 'goosesnore', every: [5, 8], v: 0.4 }, { fx: 'whicker', every: [18, 45], v: 0.3 }, { fx: 'owl', every: [20, 50], v: 0.5 }],
    station: [{ n: 'brown', lp: 420, v: 0.15, sway: [0.09, 0.4] }, { fx: 'carhum', every: [6, 15], v: 0.7 }, { fx: 'flaps', every: [14, 34], v: 0.45 }, { fx: 'sigil', every: [7, 18], v: 0.3 }, { fx: 'tick', every: [1, 1], v: 0.25 }],
    stop: [...fields, { fx: 'carhum', every: [16, 40], v: 0.5 }],
    // Where the Red Lady is: wind, and nothing for it to blow against.
    meadow: [wind, { n: 'brown', lp: 260, v: 0.12, sway: [0.05, 0.6] }, { fx: 'shimmer', every: [9, 24], v: 0.25 }],
    candywood: [wind, { fx: 'drip', every: [0.8, 3], v: 0.5 }, { fx: 'sugar', every: [2, 6], v: 0.35 }, { fx: 'bird', every: [5, 14], v: 0.5, when: dryday }, { fx: 'owl', every: [12, 34], v: 0.5, when: night }, { fx: 'shimmer', every: [9, 24], v: 0.25 }],
    seaside: [{ n: 'brown', lp: 620, v: 0.24, sway: [0.11, 0.85] }, { n: 'pink', hp: 1200, v: 0.05, sway: [0.11, 0.9] }, { fx: 'surf', every: [5, 9], v: 0.6 }, { fx: 'gull', every: [4, 14], v: 0.5, when: dryday },
      { fx: 'creak', every: [6, 16], v: 0.35 }, { fx: 'whale', every: [13, 28], v: 0.45, when: (s) => !s.flags.netEnd }],
    quad: [wind, { fx: 'farfire', every: [6, 18], v: 0.5 }, { fx: 'sack', every: [1.2, 3.5], v: 0.35, when: dryday }, { fx: 'bird', every: [9, 24], v: 0.35, when: dryday }, { fx: 'owl', every: [12, 34], v: 0.5, when: night }, { fx: 'townbell', every: [60, 120], v: 0.25 }],
    hall: [{ n: 'brown', lp: 220, v: 0.1, sway: [0.07, 0.5] }, { fx: 'farfire', every: [5, 15], v: 0.7 }, { fx: 'tube', every: [8, 22], v: 0.3 }, { fx: 'creak', every: [10, 26], v: 0.4 }],
    reading: [{ n: 'brown', lp: 200, v: 0.08, sway: [0.1, 0.3] }, { fx: 'page', every: [3, 11], v: 0.5 }, { fx: 'tick', every: [1, 1], v: 0.3 }, { fx: 'tube', every: [14, 34], v: 0.25 }],
    tubes: [{ n: 'pink', bp: 300, q: 1.2, v: 0.14, sway: [0.21, 0.5] }, { fx: 'tube', every: [1.5, 5], v: 0.6 }, { fx: 'thunk', every: [3, 9], v: 0.5 }, { fx: 'stamp', every: [5, 16], v: 0.4 }],
    mess: [{ n: 'brown', lp: 240, v: 0.1, sway: [0.1, 0.3] }, { fx: 'kettle', every: [12, 28], v: 0.5 }, { fx: 'clink', every: [4, 12], v: 0.4 }, { fx: 'crackle', every: [0.2, 1.1], v: 0.4 }],
    clinic: [{ n: 'brown', lp: 200, v: 0.07, sway: [0.1, 0.3] }, { fx: 'tick', every: [1, 1], v: 0.3 }, { fx: 'clink', every: [6, 16], v: 0.3 }, { fx: 'page', every: [9, 22], v: 0.3 }],
    labs: [{ n: 'brown', lp: 280, v: 0.16, sway: [0.13, 0.4] }, { fx: 'crackle', every: [0.1, 0.5], v: 0.5 }, { fx: 'bubble', every: [0.4, 1.8], v: 0.5 }, { fx: 'hammer', every: [8, 20], v: 0.25 }, { fx: 'tone', every: [6, 15], v: 0.35 }],
    arena: [{ n: 'brown', lp: 180, v: 0.18, sway: [0.05, 0.6] }, { fx: 'tone', every: [2.5, 7], v: 0.5 }, { fx: 'drip', every: [5, 14], v: 0.4 }, { fx: 'farfire', every: [9, 26], v: 0.5 }],
    abjuration: [{ n: 'brown', lp: 220, v: 0.1, sway: [0.08, 0.4] }, { fx: 'crackle', every: [0.15, 0.9], v: 0.5 }, { fx: 'pencil', every: [4, 13], v: 0.35 }, { fx: 'page', every: [8, 20], v: 0.35 }, { fx: 'clink', every: [14, 34], v: 0.25 }],
    stacks: [{ n: 'brown', lp: 170, v: 0.1, sway: [0.05, 0.6] }, { fx: 'creak', every: [6, 18], v: 0.35 }, { fx: 'page', every: [5, 16], v: 0.3 }, { fx: 'drip', every: [9, 24], v: 0.3, when: (s) => !s.flags.stacksLit }, { fx: 'shimmer', every: [10, 26], v: 0.25, when: (s) => s.flags.stacksLit }],
    paper: [{ n: 'brown', lp: 200, v: 0.06, sway: [0.1, 0.3] }],
    divination: [{ n: 'brown', lp: 240, v: 0.09, sway: [0.06, 0.5] }, { fx: 'crackle', every: [0.3, 1.4], v: 0.35 }, { fx: 'creak', every: [5, 13], v: 0.25 }, { fx: 'shimmer', every: [9, 24], v: 0.35 }],
    tanners: [wind, { fx: 'bird', every: [5, 14], v: 0.5, when: dryday }, { fx: 'cricket', every: [1.5, 4], v: 0.35, when: drynight }, { fx: 'drip', every: [4, 11], v: 0.3 }, { fx: 'townbell', every: [50, 110], v: 0.3 }],
    cliff: [{ n: 'pink', bp: 360, q: 0.7, v: 0.2, sway: [0.07, 0.7] }, { fx: 'gust', every: [7, 18], v: 0.35 }, { fx: 'pebble', every: [6, 18], v: 0.5 }, { fx: 'owl', every: [16, 40], v: 0.4, when: drynight }],
    // No tune plays underground. What there is instead is a long way down.
    dig: [{ n: 'brown', lp: 170, v: 0.16, sway: [0.05, 0.5] }, { fx: 'chisel', every: [3, 9], v: 0.5 }, { fx: 'drip', every: [3, 9], v: 0.45 }, { fx: 'crackle', every: [0.4, 1.6], v: 0.3 }],
    tunnels: [{ n: 'brown', lp: 130, v: 0.2, sway: [0.04, 0.7] }, { fx: 'drip', every: [2, 8], v: 0.6 }, { fx: 'pebble', every: [11, 32], v: 0.4 }, { fx: 'jazz', every: [5, 7.5], v: 0.4, when: (s) => s.near }, { fx: 'broom', every: [19, 40], v: 0.4, when: (s) => s.near }],
    sewer: [{ n: 'brown', lp: 480, v: 0.2, sway: [0.16, 0.5] }, { n: 'pink', bp: 760, q: 0.9, v: 0.06, sway: [0.31, 0.6] }, { fx: 'drip', every: [0.8, 3.2], v: 0.6 }, { fx: 'bubble', every: [2, 7], v: 0.4 }, { fx: 'lap', every: [3, 8], v: 0.35 }],
    // The Heart. It's warm, and it's a long way down, and there's a sort of slow thud to it that you only notice when you stop.
    waydown: [{ n: 'brown', lp: 140, v: 0.22, sway: [0.05, 0.7] }, { fx: 'thud', every: [2.6, 2.9], v: 0.3 }, { fx: 'pebble', every: [9, 26], v: 0.4 }, { fx: 'gust', every: [12, 30], v: 0.2 }],
    divesse: [{ n: 'brown', lp: 420, v: 0.17, sway: [0.09, 0.5] }, { fx: 'drip', every: [0.8, 3], v: 0.6 }, { fx: 'lap', every: [3, 8], v: 0.4 }, { fx: 'creak', every: [8, 20], v: 0.35 }, { fx: 'heartbell', every: [30, 70], v: 0.12, when: (s) => !(s.quests && s.quests.lastorders >= 2) }],
    drumcellar: [{ n: 'brown', lp: 360, v: 0.22, sway: [0.2, 0.7] }, { fx: 'swell', every: [4, 9], v: 0.4, when: (s) => !s.flags.waveEnd }, { fx: 'drip', every: [1, 4], v: 0.6 }, { fx: 'creak', every: [5, 13], v: 0.4 }],
    sands: [wind, { n: 'pink', hp: 2400, v: 0.025, sway: [0.13, 0.8] }, { fx: 'canvas', every: [2, 8], v: 0.4 }, { fx: 'crackle', every: [0.2, 1], v: 0.4 }, { fx: 'clink', every: [6, 16], v: 0.4 }],
    moontown: [{ n: 'pink', bp: 460, q: 0.8, v: 0.1, sway: [0.21, 0.5] }, { fx: 'moths', every: [7, 18], v: 0.35 }, { fx: 'handbell', every: [40, 90], v: 0.2 }, { fx: 'clink', every: [5, 14], v: 0.4 }],
    moontemple: [{ n: 'brown', lp: 210, v: 0.13, sway: [0.05, 0.5] }, { fx: 'tone', every: [5, 12], v: 0.45, when: (s) => !(s.quests && s.quests.sixstones >= 2) }, { fx: 'broomsweep', every: [3, 7], v: 0.4 }, { fx: 'shimmer', every: [9, 24], v: 0.3 }, { fx: 'pebble', every: [14, 40], v: 0.4 }],
    hollow: [{ n: 'brown', lp: 380, v: 0.16, sway: [0.16, 0.5] }, { fx: 'squelch', every: [2, 7], v: 0.4 }, { fx: 'bubble', every: [3, 9], v: 0.35 }, { fx: 'bleat', every: [16, 40], v: 0.35 }, { fx: 'hammer', every: [10, 26], v: 0.25 }],
    pulse: [{ n: 'brown', lp: 170, v: 0.2, sway: [0.05, 0.7] }, { fx: 'thud', every: [2.6, 2.9], v: 0.35 }, { fx: 'gust', every: [6, 16], v: 0.35 }, { fx: 'chain', every: [11, 28], v: 0.35 }],
    outpost: [{ n: 'brown', lp: 260, v: 0.14, sway: [0.09, 0.5] }, { fx: 'engine', every: [2.2, 2.4], v: 0.4, when: (s) => !(s.flags.engineEnd && s.flags.engineEnd !== 'left') }, { fx: 'chain', every: [8, 22], v: 0.4 }, { fx: 'pebble', every: [9, 28], v: 0.4 }],
    grip: [{ n: 'brown', lp: 200, v: 0.13, sway: [0.06, 0.5] }, { fx: 'crystalfall', every: [6, 18], v: 0.4 }, { fx: 'shimmer', every: [5, 14], v: 0.35 }, { fx: 'bubble', every: [6, 16], v: 0.3 }],
    stair: [{ n: 'brown', lp: 300, v: 0.18, sway: [0.09, 0.7] }, { fx: 'drip', every: [1, 4], v: 0.6 }, { fx: 'crabpop', every: [5, 14], v: 0.4 }, { fx: 'whale', every: [24, 55], v: 0.18 }],
    stepwell: [{ n: 'brown', lp: 480, v: 0.2, sway: [0.09, 0.8] }, { fx: 'lap', every: [2, 6], v: 0.5 }, { fx: 'clack', every: [6, 15], v: 0.35 }, { fx: 'whale', every: [18, 40], v: 0.25 }],
    corallibrary: [{ n: 'brown', lp: 220, v: 0.1, sway: [0.07, 0.5] }, { fx: 'page', every: [3, 9], v: 0.5 }, { fx: 'drip', every: [3, 10], v: 0.5 }, { fx: 'bubble', every: [7, 18], v: 0.3 }],
  };

  // Weather, laid over whatever background is playing. The same layers as above,
  // and louder or softer with how hard it is coming down.
  const weather = {
    rain: [{ n: 'pink', hp: 900, v: 0.13, sway: [0.11, 0.3] }, { n: 'brown', lp: 480, v: 0.12, sway: [0.07, 0.4] }, { fx: 'raindrop', every: [0.05, 0.3], v: 0.5 }],
    storm: [{ n: 'pink', hp: 700, v: 0.2, sway: [0.16, 0.5] }, { n: 'brown', lp: 560, v: 0.24, sway: [0.09, 0.7] }, { fx: 'raindrop', every: [0.03, 0.16], v: 0.6 }, { fx: 'gust', every: [5, 13], v: 0.8 }, { fx: 'thunder', every: [14, 38], v: 0.9 }],
    wind: [{ n: 'brown', lp: 620, v: 0.2, sway: [0.08, 0.9] }, { fx: 'gust', every: [3, 9], v: 0.8 }],
    snow: [{ n: 'brown', lp: 260, v: 0.1, sway: [0.05, 0.6] }, { fx: 'gust', every: [14, 32], v: 0.25 }],
  };

  // Effects. Each part: `w` a wave or `n` a noise or `i` an instrument;
  // `f` pitch, or [from, to]; `bp`/`lp`/`hp` a filter, or [from, to];
  // `t` when it starts, `d` how long, `v` how loud, `a` how slowly it arrives.
  const fx = {
    // the piano: one key, a key that is not there, and the whole of it meeting a wall
    pianokey: [{ w: 'triangle', f: 262, a: 0.004, d: 0.8, v: 0.34 }, { w: 'sine', f: 524, a: 0.004, d: 0.45, v: 0.12 }, { w: 'sine', f: 786, a: 0.004, d: 0.2, v: 0.05 }],
    pluck: [{ w: 'sawtooth', f: 262, lp: 900, a: 0.003, d: 0.5, v: 0.16 }, { w: 'triangle', f: 262, a: 0.003, d: 0.7, v: 0.2 }],
    pianothunk: [{ w: 'sine', f: [120, 80], d: 0.06, v: 0.22 }, { n: 'pink', bp: 600, q: 2, d: 0.03, v: 0.1 }],
    pianobump: [{ w: 'sine', f: [110, 60], d: 0.16, v: 0.45 }, ...[131, 139, 185, 233, 277].map((f, k) => ({ w: 'triangle', f, t: 0.02 + k * 0.012, a: 0.004, d: 0.9, v: 0.09 }))],
    // hands and feet
    'step-soft': [{ n: 'pink', bp: 900, q: 0.8, d: 0.06, v: 0.7 }],
    'step-stone': [{ n: 'white', bp: 2300, q: 1.4, d: 0.03, v: 0.16 }, { w: 'sine', f: [170, 110], d: 0.03, v: 0.12 }],
    'step-wood': [{ w: 'sine', f: [210, 120], d: 0.05, v: 0.3 }, { n: 'pink', bp: 700, q: 1, d: 0.03, v: 0.1 }],
    whoosh: [{ n: 'white', bp: [600, 3400], q: 0.9, d: 0.17, v: 0.24, a: 0.06 }],
    bump: [{ w: 'sine', f: [130, 80], d: 0.09, v: 0.4 }],
    knock: [0, 0.17, 0.36].flatMap((at) => [{ w: 'sine', f: [210, 120], t: at, d: 0.07, v: 0.4 }, { n: 'pink', bp: [900, 700], q: 2, t: at, d: 0.04, v: 0.35 }]),
    door: [{ n: 'pink', bp: [500, 900], q: 3, d: 0.16, v: 0.3 }, { w: 'sine', f: [120, 70], t: 0.15, d: 0.1, v: 0.45 }],
    road: [0, 0.28, 0.56, 0.84].map((t, k) => ({ n: 'pink', bp: 850, q: 0.8, t, d: 0.07, v: 0.8 - k * 0.15 })),
    // the College. "They hummed at a natural frequency."
    tone: [{ w: 'sine', f: 440, a: 0.3, d: 1.6, v: 0.1 }, { w: 'sine', f: 660, t: 0.12, a: 0.4, d: 1.5, v: 0.06 }, { w: 'sine', f: 1100, t: 0.2, a: 0.4, d: 1.1, v: 0.025 }],
    bubble: [{ w: 'sine', f: [220, 520], d: 0.09, v: 0.25 }],
    splash: [{ n: 'white', bp: [900, 2600], q: 0.8, a: 0.02, d: 0.35, v: 0.35 }, { w: 'sine', f: [320, 140], d: 0.18, v: 0.25 }],
    rumble: [{ n: 'brown', lp: 160, a: 0.05, d: 0.8, v: 0.7 }, { w: 'sine', f: [70, 45], d: 0.5, v: 0.4 }],
    tube: [{ n: 'pink', bp: [300, 1500], q: 2.5, a: 0.08, d: 0.45, v: 0.4 }, { n: 'brown', lp: 300, t: 0.4, d: 0.08, v: 0.4 }],
    thunk: [{ w: 'sine', f: [140, 70], d: 0.12, v: 0.55 }, { n: 'pink', bp: 700, q: 0.8, d: 0.05, v: 0.3 }],
    stamp: [{ w: 'sine', f: [110, 60], d: 0.08, v: 0.55 }, { n: 'white', bp: 1800, q: 1, d: 0.03, v: 0.2 }],
    page: [{ n: 'white', bp: [2600, 4200], q: 0.9, a: 0.05, d: 0.2, v: 0.14 }],
    kettle: [{ w: 'sine', f: [1500, 2100], a: 0.5, d: 1.6, v: 0.07 }, { n: 'white', bp: 3000, q: 1.5, a: 0.4, d: 1.7, v: 0.07 }],
    farfire: [{ n: 'brown', lp: [200, 700], a: 0.12, d: 0.7, v: 0.35 }, { w: 'sine', f: [90, 45], t: 0.1, d: 0.4, v: 0.2 }],
    sack: [{ n: 'pink', bp: 1100, q: 1, d: 0.05, v: 0.3 }, { w: 'sine', f: [190, 130], d: 0.05, v: 0.15 }],
    // the page
    next: [{ w: 'triangle', f: [560, 640], d: 0.04, v: 0.25 }],
    pick: [{ w: 'triangle', f: [660, 880], d: 0.06, v: 0.28 }],
    // what players do to each other: small, because somebody else decides when you hear them
    joined: [{ i: 'bell', f: 'G5', d: 0.5, v: 0.09 }, { i: 'bell', f: 'C6', t: 0.13, d: 0.8, v: 0.09 }],
    'em-wave': [{ w: 'triangle', f: [587, 740], d: 0.08, v: 0.22 }, { w: 'triangle', f: [740, 880], t: 0.12, d: 0.12, v: 0.22 }],
    'em-bow': [{ w: 'triangle', f: [587, 392], d: 0.22, v: 0.22 }, { n: 'pink', bp: 900, q: 1, t: 0.02, d: 0.12, v: 0.12 }],
    'em-laugh': [0, 0.1, 0.2, 0.3].map((t, k) => ({ w: 'triangle', f: [760 - k * 55, 600 - k * 50], t, d: 0.07, v: 0.22 })),
    'em-dance': [[0, 523], [0.14, 659], [0.28, 784], [0.42, 659], [0.56, 1047]].map(([t, f]) => ({ w: 'triangle', f, t, d: 0.1, v: 0.22 })),
    'em-point': [{ w: 'triangle', f: [494, 988], d: 0.12, v: 0.22 }],
    'em-sweet': [{ n: 'white', bp: 5200, q: 2, d: 0.05, v: 0.14 }, { n: 'white', bp: 4300, q: 2, t: 0.09, d: 0.06, v: 0.14 }, { w: 'triangle', f: [880, 1175], t: 0.17, d: 0.12, v: 0.2 }],
    back: [{ w: 'triangle', f: [600, 420], d: 0.06, v: 0.25 }],
    paper: [{ n: 'white', bp: [2600, 5200], q: 0.9, d: 0.13, v: 0.2, a: 0.03 }, { n: 'white', bp: [4200, 2000], q: 0.9, t: 0.12, d: 0.12, v: 0.15, a: 0.02 }],
    blot: [{ n: 'pink', bp: [700, 260], q: 1.5, d: 0.12, v: 0.3 }, { w: 'sine', f: [180, 110], t: 0.01, d: 0.1, v: 0.2 }],
    pencil: [0, 0.09, 0.2].map((t) => ({ n: 'white', bp: [3200, 4600], q: 2.5, t, d: 0.07, v: 0.17, a: 0.01 })),
    ink: [{ n: 'white', bp: [2200, 3600], q: 2, d: 0.2, v: 0.16, a: 0.03 }, { n: 'white', bp: [3400, 1900], q: 2, t: 0.22, d: 0.22, v: 0.16, a: 0.03 },
      { i: 'bell', f: 'G5', t: 0.4, d: 0.5, v: 0.22 }, { i: 'bell', f: 'C6', t: 0.52, d: 0.8, v: 0.26 }],
    job: [{ i: 'pluck', f: 'C5', d: 0.2, v: 0.4 }, { i: 'pluck', f: 'E5', t: 0.09, d: 0.2, v: 0.4 }, { i: 'pluck', f: 'G5', t: 0.18, d: 0.35, v: 0.45 }],
    jobdone: [{ i: 'reed', f: 'G4', d: 0.12, v: 0.3 }, { i: 'reed', f: 'C5', t: 0.13, d: 0.12, v: 0.3 }, { i: 'reed', f: 'E5', t: 0.26, d: 0.12, v: 0.3 }, { i: 'reed', f: 'G5', t: 0.39, d: 0.4, v: 0.34 }, { i: 'bell', f: 'C6', t: 0.39, d: 1, v: 0.26 }],
    coin: [{ w: 'square', f: 1320, d: 0.05, v: 0.12 }, { w: 'square', f: 1760, t: 0.06, d: 0.16, v: 0.12 }],
    take: [{ w: 'triangle', f: [420, 700], d: 0.1, v: 0.3 }],
    sleep: [{ i: 'bell', f: 'E5', d: 1, v: 0.28 }, { i: 'bell', f: 'C5', t: 0.35, d: 1, v: 0.28 }, { i: 'bell', f: 'G4', t: 0.7, d: 1.6, v: 0.3 }],
    // dice and fighting
    rattle: [{ n: 'white', bp: 2800, q: 2.5, d: 0.022, v: 0.3 }, { w: 'triangle', f: [420, 300], d: 0.02, v: 0.14 }],
    land: [{ w: 'sine', f: [260, 150], d: 0.07, v: 0.42 }, { n: 'white', bp: 1900, q: 1.5, d: 0.04, v: 0.24 }],
    boom: [{ n: 'white', lp: [5200, 400], d: 0.35, v: 0.32 }, { w: 'square', f: [440, 1320], d: 0.2, v: 0.12 }, { i: 'bell', f: 'E6', t: 0.08, d: 0.7, v: 0.26 }],
    token: [{ i: 'bell', f: 'A5', d: 0.4, v: 0.3 }, { i: 'bell', f: 'D6', t: 0.06, d: 0.5, v: 0.22 }],
    pass: [{ i: 'pluck', f: 'E5', d: 0.15, v: 0.35 }, { i: 'pluck', f: 'A5', t: 0.09, d: 0.3, v: 0.4 }],
    fail: [{ i: 'pluck', f: 'E4', d: 0.18, v: 0.4 }, { i: 'pluck', f: 'Eb4', t: 0.13, d: 0.35, v: 0.4 }],
    hit: [{ n: 'white', bp: [2400, 700], q: 1, d: 0.1, v: 0.42 }, { w: 'square', f: [260, 120], d: 0.09, v: 0.16 }],
    hurt: [{ w: 'sawtooth', f: [190, 70], d: 0.2, v: 0.24 }, { n: 'brown', lp: 500, d: 0.16, v: 0.6 }],
    win: [{ i: 'reed', f: 'D5', d: 0.1, v: 0.3 }, { i: 'reed', f: 'F#5', t: 0.11, d: 0.1, v: 0.3 }, { i: 'reed', f: 'A5', t: 0.22, d: 0.1, v: 0.3 }, { i: 'reed', f: 'D6', t: 0.33, d: 0.5, v: 0.32 }],
    lose: [{ i: 'reed', f: 'D4', d: 0.2, v: 0.3 }, { i: 'reed', f: 'C#4', t: 0.22, d: 0.2, v: 0.3 }, { i: 'reed', f: 'C4', t: 0.44, d: 0.7, v: 0.3 }],
    // things that live here
    surf: [{ n: 'white', bp: [500, 1500], q: 0.5, a: 1.1, d: 2.6, v: 0.2 }, { n: 'pink', hp: 1800, t: 1.5, a: 0.4, d: 1.6, v: 0.09 }],
    gull: [{ w: 'sawtooth', f: [1250, 820], bp: 1500, q: 3, d: 0.22, v: 0.16, a: 0.03 }, { w: 'sawtooth', f: [1200, 780], bp: 1400, q: 3, t: 0.3, d: 0.2, v: 0.13, a: 0.03 }, { w: 'sawtooth', f: [1120, 700], bp: 1300, q: 3, t: 0.58, d: 0.3, v: 0.1, a: 0.03 }],
    whale: [{ w: 'sine', f: [150, 245], a: 0.5, d: 1.6, v: 0.24 }, { w: 'sine', f: [245, 118], t: 1.5, a: 0.3, d: 2.1, v: 0.22 }, { w: 'sine', f: [302, 487], t: 0.2, a: 0.6, d: 1.4, v: 0.05 }],
    dinnerhorn: [{ w: 'sawtooth', f: 196, lp: 900, a: 0.08, d: 0.5, v: 0.22 }, { w: 'sawtooth', f: [294, 288], lp: 1000, t: 0.55, a: 0.06, d: 1.2, v: 0.24 }],
    honk: [{ w: 'sawtooth', f: [310, 235], bp: 900, q: 2.2, d: 0.2, v: 0.75, a: 0.02 }, { w: 'sawtooth', f: [340, 210], bp: 800, q: 2.2, t: 0.24, d: 0.3, v: 0.8, a: 0.02 }],
    honkfar: [{ w: 'sawtooth', f: [330, 250], bp: 700, q: 3, d: 0.2, v: 0.14, a: 0.04 }, { w: 'sawtooth', f: [350, 230], bp: 650, q: 3, t: 0.3, d: 0.25, v: 0.12, a: 0.04 }],
    sigil: [{ w: 'sine', f: [220, 226], d: 1.8, v: 0.12, a: 0.6 }, { w: 'sine', f: [331, 329], d: 1.8, v: 0.07, a: 0.7 }, { i: 'bell', f: 'A5', t: 0.5, d: 0.9, v: 0.05 }],
    chain: [0, 0.07, 0.13, 0.22, 0.27].map((t, k) => ({ n: 'white', bp: 3400 - k * 260, q: 7, t, d: 0.05, v: 0.24 - k * 0.03 })),
    hammer: [0, 0.42].map((t) => ({ w: 'triangle', f: [1240, 1180], t, d: 0.16, v: 0.12 })),
    press: [{ n: 'brown', lp: 700, d: 0.16, v: 0.6 }, { n: 'pink', bp: [900, 1800], q: 1, t: 0.3, d: 0.2, v: 0.2, a: 0.05 }, { w: 'sine', f: [110, 70], t: 0.56, d: 0.12, v: 0.4 }],
    purr: [{ n: 'brown', lp: 170, d: 1.5, v: 0.5, a: 0.4 }, { w: 'triangle', f: [52, 48], d: 1.5, v: 0.14, a: 0.4 }],
    snip: [{ n: 'white', bp: 4200, q: 4, d: 0.03, v: 0.18 }, { n: 'white', bp: 3600, q: 4, t: 0.09, d: 0.04, v: 0.2 }],
    sugar: [{ n: 'white', bp: 5200, q: 3, d: 0.01, v: 0.16 }, { n: 'white', bp: 4300, q: 3, t: 0.05, d: 0.008, v: 0.1 }],
    cornercall: [{ w: 'sine', f: [980, 1320], d: 0.14, v: 0.09, a: 0.03 }, { w: 'sine', f: [1320, 1100], t: 0.17, d: 0.24, v: 0.08, a: 0.02 }],
    raindrop: [{ w: 'sine', f: [1500, 2300], d: 0.02, v: 0.05 }, { n: 'white', bp: 4200, q: 2, d: 0.012, v: 0.1 }],
    gust: [{ n: 'pink', bp: [340, 620], q: 1.6, d: 1.5, v: 0.32, a: 1.1 }],
    thunder: [{ n: 'brown', lp: [420, 90], d: 2.6, v: 0.7, a: 0.12 }, { n: 'brown', lp: [240, 70], t: 0.9, d: 3, v: 0.45, a: 0.3 }],
    // under the City
    jazz: [['D5', 0, 0.3], ['F5', 0.36, 0.14], ['A5', 0.54, 0.3], ['G#5', 0.9, 0.14], ['A5', 1.08, 0.62], ['C6', 1.8, 0.14], ['A5', 1.98, 0.3], ['F5', 2.34, 0.14], ['D5', 2.52, 0.9]].map(([f, t, d]) => ({ i: 'reed', f, t, d, v: 0.12 }))
      .concat([['D3', 0], ['F3', 0.54], ['A3', 1.08], ['B3', 1.62], ['C4', 2.16], ['A3', 2.7]].map(([f, t]) => ({ i: 'bass', f, t, d: 0.4, v: 0.2 }))),
    broom: [0, 0.32, 0.64].map((t) => ({ w: 'sine', f: [105, 62], t, d: 0.13, v: 0.5 })),
    pebble: [0, 0.17, 0.29, 0.37].map((t, k) => ({ n: 'white', bp: 1900 + k * 220, q: 5, t, d: 0.03, v: 0.24 - k * 0.05 })),
    chisel: [0, 0.38, 0.76].map((t) => ({ w: 'triangle', f: [2100, 1900], t, d: 0.05, v: 0.08 })),
    rope: [{ w: 'triangle', f: [190, 92], d: 0.5, v: 0.4 }, { n: 'pink', bp: [500, 1500], q: 2, t: 0.12, d: 0.4, v: 0.16, a: 0.1 }],
    blowout: [{ n: 'pink', bp: [900, 260], q: 0.9, d: 0.75, v: 0.5, a: 0.18 }, { n: 'white', hp: 3200, t: 0.5, d: 0.35, v: 0.05 }],
    match: [{ n: 'white', bp: [2400, 5200], q: 1, d: 0.18, v: 0.24, a: 0.03 }, { n: 'pink', bp: [1500, 800], q: 0.8, t: 0.16, d: 0.7, v: 0.2, a: 0.08 }],
    sluice: [{ w: 'sawtooth', f: [84, 122], bp: 640, q: 5, d: 0.7, v: 0.32, a: 0.12 }, { n: 'brown', lp: [300, 1100], t: 0.5, d: 1.9, v: 0.6, a: 0.5 }, { n: 'pink', bp: [500, 1300], q: 0.7, t: 0.6, d: 1.7, v: 0.2, a: 0.5 }],
    clog: [{ n: 'brown', lp: [260, 620], d: 0.7, v: 0.6, a: 0.2 }, { w: 'sine', f: [95, 230], d: 0.5, v: 0.3, a: 0.1 }, { w: 'sine', f: [260, 540], t: 0.55, d: 0.09, v: 0.26 }],
    drip: [{ w: 'sine', f: [900, 1500], d: 0.05, v: 0.12 }, { w: 'sine', f: [900, 1500], t: 0.34, d: 0.05, v: 0.04 }],
    cleaver: [{ n: 'white', bp: [2600, 900], q: 1.2, d: 0.05, v: 0.34 }, { w: 'sine', f: [170, 80], d: 0.1, v: 0.4 }],
    goosesnore: [{ n: 'pink', bp: [240, 420], q: 2, d: 1.3, v: 0.5, a: 0.6 }, { w: 'sawtooth', f: [150, 128], bp: 420, q: 3, t: 1.5, d: 0.7, v: 0.12, a: 0.2 }],
    whicker: [0, 0.09, 0.18, 0.27, 0.36].map((t, k) => ({ w: 'sawtooth', f: [430 - k * 34, 380 - k * 34], bp: 820, q: 1.8, t, d: 0.08, v: 0.22 - k * 0.03, a: 0.015 })),
    puff: [{ n: 'pink', bp: [500, 1500], q: 1.2, d: 0.22, v: 0.24, a: 0.04 }, { w: 'sine', f: [180, 330], d: 0.12, v: 0.12 }],
    bird: [{ w: 'sine', f: [2700, 3300], d: 0.07, v: 0.07, a: 0.01 }, { w: 'sine', f: [3200, 2600], t: 0.1, d: 0.08, v: 0.07, a: 0.01 }, { w: 'sine', f: [2900, 3500], t: 0.24, d: 0.09, v: 0.06, a: 0.01 }],
    cricket: [0, 0.055, 0.11].map((t) => ({ w: 'sine', f: 4300, t, d: 0.035, v: 0.045, a: 0.008 })),
    owl: [{ w: 'sine', f: [390, 370], d: 0.28, v: 0.14, a: 0.06 }, { w: 'sine', f: [390, 340], t: 0.45, d: 0.5, v: 0.14, a: 0.08 }],
    // rooms and weather
    crackle: [{ n: 'white', bp: 3000, q: 1.5, d: 0.012, v: 0.2 }],
    clink: [{ w: 'sine', f: 2350, d: 0.12, v: 0.06 }, { w: 'sine', f: 3520, t: 0.01, d: 0.09, v: 0.04 }],
    tick: [{ n: 'white', bp: 3600, q: 4, d: 0.014, v: 0.22 }],
    grind: [{ n: 'white', bp: 2600, q: 3, d: 0.9, v: 0.14, a: 0.25 }, { w: 'triangle', f: [310, 296], d: 0.9, v: 0.05, a: 0.2 }],
    creak: [{ w: 'sawtooth', f: [92, 128], bp: 700, q: 5, d: 0.4, v: 0.3, a: 0.12 }],
    lap: [{ n: 'pink', lp: [900, 350], d: 0.7, v: 0.28, a: 0.25 }],
    // the railway
    depart: [{ w: 'sine', f: [70, 150], a: 0.5, d: 2.2, v: 0.24 }, { w: 'sine', f: [105, 225], t: 0.1, a: 0.6, d: 2.1, v: 0.12 }, { n: 'pink', bp: [260, 900], q: 0.7, t: 0.6, a: 0.7, d: 1.7, v: 0.2 }],
    flaps: Array.from({ length: 11 }, (_, i) => ({ n: 'white', bp: 1700 + (i % 3) * 260, q: 2, t: i * 0.06, d: 0.025, v: 0.22 })),
    handbell: [{ i: 'bell', f: 'D5', d: 1.4, v: 0.34 }, { i: 'bell', f: 'D5', t: 0.35, d: 1.4, v: 0.3 }, { i: 'bell', f: 'D5', t: 0.7, d: 1.6, v: 0.26 }],
    carhum: [{ w: 'sine', f: [110, 116], d: 3.4, v: 0.16, a: 1.4 }, { w: 'sine', f: [165, 174], d: 3.4, v: 0.08, a: 1.6 }],
    townbell: [{ i: 'bell', f: 'G4', d: 2.4, v: 0.3 }, { i: 'bell', f: 'G4', t: 1.5, d: 2.4, v: 0.24 }],
    shimmer: [{ i: 'bell', f: 'B6', d: 0.9, v: 0.07 }, { i: 'bell', f: 'E7', t: 0.12, d: 0.9, v: 0.05 }, { i: 'bell', f: 'F#6', t: 0.3, d: 1, v: 0.06 }],
    badlute: [['E4', 0, 0], ['G4', 0.3, -25], ['C5', 0.62, 35], ['B4', 0.86, -40], ['G4', 1.3, 20], ['G4', 1.42, -30], ['C4', 1.95, -45]]
      .map(([f, t, off]) => ({ i: 'lute', f, off, t, d: 0.6, v: 0.24 })),
    // the Heart
    thud: [{ w: 'sine', f: [62, 40], d: 0.22, v: 0.5, a: 0.03 }, { w: 'sine', f: [54, 36], t: 0.34, d: 0.26, v: 0.32, a: 0.03 }],
    swell: [{ n: 'brown', lp: [240, 1300], a: 0.5, d: 1.3, v: 0.6 }, { n: 'white', bp: [900, 2400], q: 0.6, t: 0.7, a: 0.25, d: 0.9, v: 0.16 }],
    heartbell: [{ i: 'bell', f: 'D4', d: 3, v: 0.42 }, { i: 'bell', f: 'A4', t: 0.02, d: 2, v: 0.12 }, { w: 'sine', f: 146, a: 0.01, d: 2.4, v: 0.14 }],
    crabclack: [0, 0.11, 0.3].map((t) => ({ n: 'white', bp: 2100, q: 6, t, d: 0.03, v: 0.5 })).concat([0, 0.11, 0.3].map((t) => ({ w: 'triangle', f: [420, 240], t, d: 0.05, v: 0.24 }))),
    crabpop: [{ w: 'sine', f: [300, 1100], d: 0.05, v: 0.2 }, { n: 'white', bp: 3600, q: 3, t: 0.05, d: 0.02, v: 0.1 }],
    clack: [0, 0.09, 0.16, 0.31].map((t, k) => ({ w: 'triangle', f: [900 - k * 90, 520], t, d: 0.03, v: 0.22 })),
    clunk: [{ w: 'sine', f: [150, 62], d: 0.15, v: 0.55 }, { n: 'white', bp: 1300, q: 3, t: 0.02, d: 0.06, v: 0.22 }, { w: 'triangle', f: [520, 500], t: 0.03, d: 0.22, v: 0.06 }],
    engine: [0, 0.28, 0.56, 0.84, 1.12, 1.4, 1.68, 1.96].map((t, k) => ({ w: 'sawtooth', f: [k % 2 ? 58 : 66, 48], lp: 420, t, d: 0.2, v: 0.2, a: 0.02 })),
    moths: Array.from({ length: 14 }, (_, i) => ({ n: 'white', bp: 1500 + ((i * 5) % 7) * 190, q: 2, t: i * 0.055 + (i % 3) * 0.02, d: 0.04, v: 0.1, a: 0.01 })),
    bleat: [{ w: 'sawtooth', f: [410, 380], bp: 1100, q: 2, d: 0.13, v: 0.22, a: 0.02 }, ...[0.13, 0.21, 0.29, 0.37].map((t) => ({ w: 'sawtooth', f: [395, 350], bp: 1000, q: 2, t, d: 0.07, v: 0.18, a: 0.015 }))],
    canvas: [{ n: 'pink', bp: [500, 900], q: 1.2, d: 0.12, v: 0.3, a: 0.03 }, { n: 'pink', bp: [800, 400], q: 1.2, t: 0.16, d: 0.16, v: 0.22, a: 0.03 }],
    squelch: [{ n: 'pink', bp: [260, 900], q: 3, d: 0.14, v: 0.4, a: 0.03 }, { w: 'sine', f: [140, 260], t: 0.08, d: 0.07, v: 0.16 }],
    broomsweep: [0, 0.42].map((t) => ({ n: 'white', bp: [1800, 3000], q: 0.9, t, d: 0.26, v: 0.1, a: 0.08 })),
    crystalfall: [['E6', 0], ['B6', 0.1], ['G6', 0.17], ['D7', 0.3]].map(([f, t], k) => ({ i: 'bell', f, t, d: 0.6, v: 0.1 - k * 0.018 })),
    ...Object.fromEntries(['G4', 'A4', 'C5', 'D5', 'G5'].map((f, i) => ['gripnote' + i, [{ i: 'bell', f, d: 1.9, v: 0.42 }, { i: 'flute', f, d: 0.7, v: 0.1 }]])),
    shanty: [['E5', 0], ['B4', 0.36], ['E5', 0.54], ['F#5', 0.9], ['G5', 1.08], ['F#5', 1.62], ['E5', 1.8]].map(([f, t]) => ({ i: 'whistle', f, t, d: 0.3, v: 0.24 })).concat([0.54, 1.08, 1.62, 2.1].map((t) => ({ w: 'triangle', f: [820, 500], t, d: 0.03, v: 0.24 }))),
    'step-sand': [{ n: 'pink', bp: [1500, 700], q: 0.7, d: 0.09, v: 0.5 }],
    'step-wet': [{ n: 'white', bp: [700, 1900], q: 0.9, d: 0.09, v: 0.26, a: 0.01 }, { w: 'sine', f: [260, 420], d: 0.05, v: 0.08 }],
    'step-mud': [{ n: 'pink', bp: [280, 760], q: 2.2, d: 0.1, v: 0.55, a: 0.02 }],
  };

  // What the ground sounds like underfoot, by the art it is drawn with.
  const ground = { cobble: 'step-stone', cobble2: 'step-stone', rlstreet: 'step-stone', yard: 'step-stone', brick: 'step-stone', bridge: 'step-wood', floor: 'step-wood', floor_broken: 'step-wood', door: 'step-wood', quadstone: 'step-stone', plug: 'step-stone', woodhall: 'step-wood', labfloor: 'step-stone', arenafloor: 'step-stone', cavefloor: 'step-stone', sewerfloor: 'step-stone', sewerbed: 'step-stone',
    blacksand: 'step-sand', soot: 'step-sand', moonpave: 'step-stone', moonfloor: 'step-stone', heartfloor: 'step-stone', viaduct: 'step-stone', pulserail: 'step-stone', gripfloor: 'step-stone', stepstone: 'step-stone', coralfloor: 'step-stone', shallows: 'step-wet', puddle: 'step-wet', mud: 'step-mud', duckboard: 'step-wood' };

  return { instruments, tunes, places, weather, fx, ground };
})();
