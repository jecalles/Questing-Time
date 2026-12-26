/*
 * The world pack: everything the game says and shows that is not engine.
 *
 * This is the file that changes when the vault changes. The engine never
 * names a place, a person or a rule number; it reads them from here.
 *
 * Every entry carries where it came from:
 *   src:  a path in the vault (github.com/jecalles/Questing-Time), meaning the
 *         fact is the table's.
 *   made: true, meaning it was made up for the game and is the GM's to keep,
 *         rewrite or strike.
 * NPC wording is always a draft. The facts under it are cited.
 */
window.QT_WORLD = (() => {
  const asOf = { session: 11, label: 'Session Eleven', vault: '2026-12-21' };
  const vaultUrl = 'https://github.com/jecalles/Questing-Time/blob/main/';

  // ---------------------------------------------------------------- rules
  // Mechanics/Stat Blocks.md, Quick Reference. One d20 down to one d4 each.
  const races = {
    human: {
      name: 'Human', size: 'm', illuminated: false,
      dice: { pro: 10, con: 20, int: 6, wis: 4, cha: 12, ins: 8 },
      blurb: 'Typically farmers and countryfolk. Salt of the earth, hearty, no-nonsense.',
      abilities: [],
    },
    munchkin: {
      name: 'Munchkin', size: 's', illuminated: false,
      dice: { pro: 4, con: 10, int: 6, wis: 8, cha: 20, ins: 12 },
      blurb: 'Humanoid small people, and a human subspecies with a trace of Elf blood too thin to give them magic.',
      abilities: ['sweetblood'],
    },
    highelf: {
      name: 'High Elf', size: 'm', illuminated: true,
      dice: { pro: 12, con: 6, int: 8, wis: 20, cha: 4, ins: 10 },
      blurb: 'Comical parodies of themselves. Long lives, grace and airs, a stagnant and decadent culture.',
      abilities: ['ancient'],
    },
    fey: {
      name: 'Fey (Seelie)', size: 'm', illuminated: true,
      dice: { pro: 20, con: 4, int: 6, wis: 8, cha: 12, ins: 10 },
      blurb: 'Trickster spirits and faeries.',
      abilities: ['grace', 'trickster', 'ancient'],
    },
    drau: {
      name: 'Drau', size: 'm', illuminated: true,
      dice: { pro: 4, con: 6, int: 10, wis: 12, cha: 8, ins: 20 },
      blurb: 'A cave people, and opportunistic colonizers. Streetsmart and worldly next to the kin they left behind.',
      abilities: ['nightvision'],
    },
    dwarf: {
      name: 'Dwarf', size: 'd', illuminated: true,
      dice: { pro: 12, con: 20, int: 8, wis: 10, cha: 6, ins: 4 },
      blurb: "The City's industrial folk: train-depot logistics, and what fine industry happens locally.",
      abilities: [],
    },
  };

  // Mechanics/Abilities.md. `wired` says whether this slice applies it.
  const abilities = {
    sweetblood: { name: 'Sweet Blood', wired: true,
      text: "Sugar, nutmeg, and mad honey hit a Munchkin's body far harder than they hit anyone else's." },
    ancient: { name: 'Ancient Instinct', wired: true,
      text: 'Illuminated creatures sense the true alignment of anyone near them, passively and without a roll.' },
    grace: { name: "Faerie's Grace", wired: true,
      text: 'Roll Prowess or Instinct for all reactive rolls.' },
    trickster: { name: 'Trickster', wired: true,
      text: 'Roll all deception rolls as Planned Actions and with advantage.' },
    nightvision: { name: 'Night Vision', wired: true,
      text: 'Sees perfectly in the dark. In bright light, rolls Constitution before any check that depends on seeing. Sunglasses cancel the penalty.' },
  };

  // Lore/Factions.md. `kin` is the shared racial identity that lifts a
  // stranger from Misaligned to Neutral (Mechanics, Racial Identity).
  const factions = {
    homesteaders: { name: 'The Homesteaders', kin: ['human', 'munchkin'],
      text: 'The farm folk of Squishnestashire and their kin in the City. They want to be left alone.' },
    families: { name: 'The Five Families', kin: ['munchkin'],
      text: "Five crime families running the Red Line's underground trade." },
    college: { name: 'The College of Mages', kin: [],
      text: 'Canonizes the Derived Magics. The dominant political faction of the City.' },
    merchants: { name: "The Merchants' Guild", kin: [],
      text: "Governs the City's legal trade, such as anyone does." },
    mechanics: { name: 'The Mechanics Guild', kin: ['dwarf'],
      text: "The dwarves' guild. They build and run the trains." },
  };

  // Mechanics/Items and Equipment.md for the canon ones. Prices in copper:
  // 1 gold = 10 silver = 1,000 copper.
  // The chair for Alistrassa's department: where each one comes from, and what the Dean finds when he sits in it.
  const CHAIRS = {
    mess: { text: 'It\'s one of the two hundred chairs from the mess hall. It\'s the only one that\'s ever been taken anywhere.', sat: 'It\'s a good, plain chair. It doesn\'t wobble. I didn\'t know that we owned one.' },
    labs: { text: 'It used to be a bookcase. If you leave a book on the seat, it holds on to it.', sat: 'I put my book down on this chair, and now it won\'t give it back. I think we\'d better let it have that one.' },
    fate: { text: 'There\'s a label tied to it, in a sealed envelope. It isn\'t addressed to you.', sat: 'It\'s very comfortable, but I have a feeling that I\'m in somebody\'s place. I\'ll get up again.' },
  };
  const dept = (k, v = true) => ({ do: (S, api) => { S.flags[k] = v; if (S.flags.deptDesk && S.flags.deptChair && S.flags.deptSign) api.reach('depart', 3); } });
  // A line of Ada's accounts: what it said on the day you copied it, and what it says the next day. It's a different one each time you try.
  const SUMS = ['2 silver and 6 copper', '4 silver and 1 copper', '3 silver and 9 copper', '5 silver and 2 copper'], GOODS = ['Forty candles', 'A barrel of lamp oil', 'Nine brooms', 'A new bell for the gate'];
  const figure = (S) => { const n = (S.seed || 0) + (S.flags.figTry || 0); return { what: GOODS[n % 4], was: SUMS[(n * 3 + 1) % 4], now: SUMS[(n * 3 + 2) % 4] }; };
  const figDue = (S) => Math.floor(S.clock / 24) > (S.flags.figDay || 0);
  const items = {
    rasice: { name: 'An ice, for the gentleman in the deckchair', kind: 'job', made: true, text: 'It\'s a double, with butterscotch. Mr Pomfret has wrapped it in four towels.' },
    tommyletter: { name: 'Tommy\'s letter to the Don', kind: 'job', made: true, text: (S) => (S.flags.tommyRead ? 'It\'s four pages long, and it says that there\'s nothing to report. You know, because you read it.' : 'It\'s four pages long, and it\'s sealed with a boiled sweet. It\'s addressed to the Don.') },
    deptlist: { name: 'Alistrassa\'s list', kind: 'job', made: true,
      text: 'It says: "1. A desk, for an assistant. Not HIS desk. Nobody is to move his desk. 2. A chair. 3. A sign for the door. 4. Please do not tidy anything." There\'s a 5, but it\'s been crossed out very hard.' },
    deptchair: { name: 'A chair for the department', kind: 'job', made: true, text: (S) => CHAIRS[S.flags.deptChair || 'mess'].text },
    deptsign: { name: 'A sign for the department\'s door', kind: 'job', made: true, text: (S) => `It's a slate, about as long as your arm. It says: "${S.flags.deptSign || 'KARMIC RESTORATION'}"` },
    nolens: { name: 'A lens marked NO', kind: 'keep', made: true,
      text: 'Ellis wrote NO on the edge of it in grease pencil. When you look through it, all that you can see is your own eye.' },
    figcopy: { name: 'Your copy of the figures', kind: 'job', made: true,
      text: (S) => `It's one line from page forty of the College's accounts, in your own handwriting. It says: "${figure(S).what}, ${figDue(S) ? figure(S).now : figure(S).was}."` },
    libcard: { name: 'A library card', kind: 'keep', made: true,
      text: 'It says that you may borrow one book. Jeremy has signed it, and written "RELUCTANTLY" across the corner.' },
    romance: { name: 'The Giant and the Sleeper', kind: 'keep', made: true,
      text: 'The first two chapters of a romance by Florian Moue. Somebody weeps on every page. On the last one, a single line has been changed: "He was cold, so he carried him."' },
    stick: { name: 'Walking stick', kind: 'weapon', made: true,
      text: 'A weapon for fighting up close. With it, you don\'t have disadvantage when you swing.' },
    map: { learn: ['maps'], name: 'Official map', kind: 'gear', price: 50, made: true,
      text: 'Squishnestashire on one side and the City on the other. "Complete and correct." Press M, or the Map button, to open it.' },
    runeink: { name: 'A bottle of rune ink', kind: 'keep', made: true,
      text: 'Penny gave you this in Abjuration. The ink\'s blue, and it shimmers while it\'s wet. The magic\'s in the ink, so all you have to do is draw the right shape.' },
    saltthread: { name: 'A thread of salt', kind: 'keep', made: true,
      text: 'It was a line of salt across the doorway of the Abjuration library. You mended it, and it came up in one piece. It holds together, as long as you don\'t think about it too hard.' },
    sockbag: { name: 'Bean bag made from a sock', kind: 'keep', made: true,
      text: 'Posy and Bess gave you this in the town square, for keeping it up for more than twenty-one kicks. It\'s very well darned.' },
    beanbag: { name: 'Old bean bag', kind: 'keep', made: true,
      text: 'Tibb and Orsa gave you this for beating their record on the College quad. It isn\'t good for anything, and you wouldn\'t swap it.' },
    feastspoon: { name: 'Somebody else\'s spoon', kind: 'keep', made: true,
      text: 'An old woman gave you this at the Feast Week table, for a plate twenty inches high. There\'s no record that you have it.' },
    folio: { name: 'A countersigned sheet', kind: 'keep', made: true, text: (S) => `It's a drawing of the greater light rune. You've signed it, and so has ${S.flags.greaterWith || 'Penny'}. It means that either of you would have written the same thing.` },
    rosette: { name: 'Singed rosette', kind: 'keep', made: true,
      text: 'Fillibus gave you this for beating all four of his elementals at once. It says BEST IN SHOW. It was singed before you got it.' },
    squirrel: { name: (S) => `${S.flags.squirrel}, your squirrel`, kind: 'friend', made: true,
      text: (S) => (S.flags.squirrelTaught ? 'It lives in here now. Lark\'s squirrels have taught it to ask for things. It\'s good at finding what\'s small, and going where you won\'t fit.' : 'It lives in here now, and it\'s eaten one corner of everything. It\'s good at finding what\'s small, and going where you won\'t fit.') },
    lantern: { name: 'Lantern', kind: 'gear', price: 200, made: true,
      text: 'You can see in the dark with it. In a fight, lighting it is one way to get out of a swarm.' },
    sunglasses: { name: 'Sunglasses', kind: 'gear', price: 100, src: 'Mechanics/Items and Equipment.md#sunglasses',
      text: 'Tinted lenses. They only make a difference if you come from a cave.' },
    sweets: { name: 'A packet of boiled sweets', kind: 'packet', price: 10, made: true,
      text: 'Six boiled sweets, and one picture card from a set of twelve. You can swap cards with other players, or with Minnow, who\'s in the shop most days.' },
    giggle: { name: 'Giggle Juice', kind: 'candy', price: 20, src: 'Mechanics/Items and Equipment.md#giggle-juice',
      text: 'A sugary drink that wakes you up. It only has an effect on Munchkin blood.' },
    egg: { name: 'Goose egg', kind: 'job', made: true,
      text: 'It\'s the size of a bucket. It stays warm if you keep it inside your coat.' },
    parcel: { name: 'Butcher\'s parcel', kind: 'job', made: true,
      text: 'Good meat, in brown paper, with a bow. It won\'t be good tomorrow.' },
    drains: { name: 'Some Drains of the Lower Lawn', kind: 'job', made: true,
      text: 'It\'s volume two. It isn\'t the book you asked for. A chit in the front says it\'s on loan to F. Sedge.' },
    quarto: { name: 'A clean quarto', kind: 'job', made: true,
      text: 'One big sheet of good paper, stamped by Procurement. Whatever you write on it will happen, so be careful how you word it.' },
    petition: { name: 'Hamlet\'s petition', kind: 'job', made: true,
      text: 'One sheet of paper, asking for Hamlet to be a township again. It has sixty-one names, eleven crosses and a paw print, and there\'s room for more at the bottom.' },
    oldletters: { name: 'Two old letters', kind: 'job', made: true,
      text: 'They\'re both stamped NO SUCH LINE. They sat in the same pigeonhole for twenty years.' },
    pill: { name: 'A sweet in a twist of paper', kind: 'job', made: true,
      text: 'It\'s a pill, made to look like a sweet. Lil Mikey says don\'t eat it. He said it twice.' },
    horn: { name: 'The farmer\'s dinner horn', kind: 'keep', made: true,
      text: 'You can hear it a long way off. Two geese believe it means squash.' },
    lamp: { name: 'A College lamp', kind: 'keep', made: true,
      text: 'It\'s one of Divination\'s. It used to hang from the ceiling with a great many others. It has a number on it, and the number\'s very long.' },
    sheet: { name: 'A clean sheet, on a board', kind: 'job', made: true,
      text: 'It\'s for drawing the tunnels on. When you\'re in them, press M, or the Map button, to see how much you\'ve drawn.' },
    tortoise: { name: 'A box of straw', kind: 'job', made: true,
      text: 'KEEP LEVEL. DO NOT KNOCK. Admiral the tortoise is asleep in it. He weighs more than you\'d think.' },
    ticket: { name: 'A ticket', kind: 'job', made: true,
      text: 'ONE TORTOISE. ASLEEP. COLLECT IN SPRING. The writing\'s small, and very square.' },
    ring: { name: 'A wedding ring', kind: 'job', made: true,
      text: 'There\'s a tag on it. TANNERS, BY THE SECOND GRATE. A LONG TIME AGO. It has BUCKLE written inside.' },
    receipt: { name: 'A receipt', kind: 'job', made: true,
      text: 'It says RECEIVED, with a number, and a very good stamp. It doesn\'t say what they received.' },
    specsmoke: { name: 'Spectacles that make it evening', kind: 'job', made: true,
      text: 'Smoked lenses. Even the sun looks dim through them.' },
    specnear: { name: 'Spectacles that see your nose', kind: 'job', made: true,
      text: 'With these on, you can read the grain in the wood of a table. You can\'t find the table.' },
    specfar: { name: 'Spectacles that see the Castle', kind: 'job', made: true,
      text: 'With these on, you can count the tiles on the Castle roof. You have to hold on to something.' },
    loupe: { name: 'A glass for one eye', kind: 'keep', made: true,
      text: 'A magnifying glass that fits in one eye, from Ellis. You have advantage when you look something over. He said he was sorry about that.' },
    squash: { name: 'Sack of squash', kind: 'job', made: true,
      text: 'It\'s what the last farm grows. A goose could eat a whole sack of it, and would like to.' },
  };

  // What you can fight. The dice are the vault's; `tricks` are the game's.
  //
  // A trick is one idea per stat, each good for one try in a fight. The rules
  // let a player attempt anything and leave the DC to the GM; this is that,
  // written down. Effects: edge (advantage on your next attack), footing (the
  // swarm no longer hampers you), shield (advantage when it rolls at you, for
  // the rest of the fight), dazed (it loses that many turns), clicks (harm).
  const enemies = {
    // Mechanics/Stat Blocks.md, Swarm: the worked example is a swarm of
    // toadstools, with these dice and this drop at three clicks.
    toadstools: {
      name: 'A swarm of toadstools', short: 'The swarm', kind: 'swarm', fx: { start: 'puff', turn: 'puff' },
      dice: { pro: 4, con: 10, int: 6, wis: 8, cha: 20, ins: 12 },
      drop: { at: 3, dice: { pro: 4, con: 8, int: 4, wis: 6, cha: 12, ins: 10 },
        text: 'Half the toadstools are gone. The swarm\'s weaker now, and rolls smaller dice.' },
      dead: 5,
      zones: ['By the bar', 'Round the hole'], zone: 1, start: 0,
      scene: { wall: 'wallface', near: 'floor', far: 'floor_broken', prop: 'bigmush', body: 'toadstools' },
      states: ['All over the boards', 'Thinning', 'Thinning', 'Half gone', 'Only a few left', 'Finished'],
      throw: { label: 'Throw a tankard' },
      lit: 'You light the lantern. The toadstools lean away from it.',
      slow: true, moves: 'The toadstools creep across the boards toward you. That takes their whole turn.',
      dazedLines: ['The toadstools sway, and don\'t do anything.', 'The toadstools turn their caps one way, and then the other. Nothing comes of it.'],
      tricks: [
        { stat: 'con', dc: 6, label: 'Jump on the loose floorboards', gain: 'Harms them.', effect: { clicks: 2 },
          pass: 'One of the boards breaks, and a dozen toadstools go down with it.', fail: 'The board doesn\'t break. Your knees nearly do.' },
        { stat: 'int', dc: 5, label: 'Look for their root', gain: 'They stop hampering you, and your next attack has advantage.', effect: { footing: true, edge: true },
          pass: 'They\'re all growing from one root. Now you know where to stand, and where to hit.', fail: 'You can\'t find it. They all look the same.' },
        { stat: 'wis', dc: 5, label: 'Ignore the spores', gain: 'You have advantage whenever they attack you, all fight.', effect: { shield: true },
          pass: 'You remind yourself that the floor isn\'t breathing. Good. That helps.', fail: 'You breathe some in. Now the floor\'s breathing.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell them the bar\'s closing', gain: 'They lose two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You shout "Time, please!" like a tavern keep. The toadstools hesitate.', fail: 'You shout "Time, please!" The toadstools act as if they haven\'t finished their drinks.' },
        { stat: 'ins', dc: 6, label: 'Wait for them to lean', gain: 'They lose a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'They lean, and they\'re off balance. Now you can hit them.', fail: 'You go too early. They hadn\'t started to lean yet.' },
      ],
      src: 'Mechanics/Stat Blocks.md#swarm',
    },
    // Mechanics/Stat Blocks.md: "Train pirate (crew of three) is the Munchkin
    // base with Prowess and Instinct swapped". They only want the car, so they give up at three clicks.
    pirates: {
      name: 'Three train pirates', short: 'The crew', kind: 'crew', plural: true, fx: { start: 'cornercall', turn: 'cornercall' },
      dice: { pro: 12, con: 10, int: 6, wis: 8, cha: 20, ins: 4 },
      yield: 3, dead: 5,
      zones: ['Your end of the car', 'The middle', 'The coupling'], zone: 2, start: 0,
      scene: { sky: '#8fd0ee', wall: 'fence', rim: true, near: 'quay', far: 'quay', prop: 'crate', body: 'pirate', count: 3 },
      states: ['All aboard', 'Hanging on', 'One of them\'s gone', 'Gone'],
      throw: { label: 'Throw a turnip' },
      moves: 'The pirates come along the edge of the car, one behind another, whistling.',
      dazedLines: ['The pirates are arguing about whose turn it is.', 'One pirate\'s dropped a boot over the side. They all watch it go.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Unhook the next car', gain: 'Harms them.', effect: { clicks: 1 },
          pass: 'You lift the chain off. The next car gets left behind, with a pirate standing on it.', fail: 'It\'s a very good chain. It won\'t come off.' },
        { stat: 'con', dc: 6, label: 'Hold on round the bend', gain: 'They lose a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The car leans over. You were holding on to the side. They were holding on to each other.', fail: 'The car leans over. You were holding on to a sack.' },
        { stat: 'wis', dc: 5, label: 'Watch their feet', gain: 'You have advantage whenever they attack you, all fight.', effect: { shield: true },
          pass: 'They\'re all stepping in time. Now you can see each attack coming.', fail: 'There are too many feet. You lose track.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell them this car\'s empty', gain: 'They lose two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'They stop to look. It is empty. They look at each other.', fail: 'They know it\'s empty. They\'re stealing the car.' },
        { stat: 'ins', dc: 6, label: 'Duck under a railway signal', gain: 'Harms them.', effect: { clicks: 1 },
          pass: 'You duck, and the pirate behind you doesn\'t. There\'s a noise like a gong.', fail: 'There wasn\'t a signal. Now you\'re lying on the floor.' },
      ],
      src: 'Mechanics/Stat Blocks.md#skews',
    },
    // Mechanics/Stat Blocks.md, Beast, the brute. It gives up at three clicks:
    // Session Eleven's geese are territorial, and this is not its territory.
    goose: {
      name: 'A giant goose', short: 'The goose', kind: 'beast', fx: { start: 'honk', turn: 'honk' },
      dice: { pro: 12, con: 20, int: 4, wis: 8, cha: 6, ins: 10 },
      yield: 3, dead: 5,
      zones: ['The gate', 'The yard', 'The hayrick'], zone: 2, start: 0,
      scene: { sky: '#8fd0ee', wall: 'fence', near: 'grass', far: 'grass2', prop: 'rick', sprite: 'goose' },
      states: ['Unbothered', 'Annoyed', 'Having doubts', 'Leaving'],
      throw: { label: 'Throw a turnip' },
      moves: 'The goose comes at you across the yard, faster than something that size ought to move.',
      dazedLines: ['The goose is staring at something behind you. There\'s nothing behind you.', 'The goose has forgotten what it was doing.'],
      // Mechanics, Conditions: Tripping. The DC is the game's.
      trip: { stat: 'wis', dc: 4, lines: ['The goose bites the fence with great conviction.', 'The goose attacks its own shadow, and loses.', 'The goose honks at the sky, and seems to think that it\'s won.'] },
      tricks: [
        { stat: 'int', dc: 5, label: 'Lay a trail of squash', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You scatter some squash. The goose follows it round the yard, and then round again.', fail: 'The goose eats the whole trail, and looks at you for more.' },
        { stat: 'con', dc: 6, label: 'Hang on until it gets tired', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You hang on to its neck, and it can\'t shake you off. The goose is beginning to regret this.', fail: 'The goose shakes you off.' },
        { stat: 'wis', dc: 5, label: 'Work out what it can see', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true },
          pass: 'The goose is seeing three of you. You stand behind one that isn\'t there.', fail: 'You look into its eyes. You decide that you don\'t want to know what it can see.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Shout at it like a farmer', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'You shout. Some part of the goose remembers being small, and being told off.', fail: 'You shout. The goose shouts back. It\'s better at it.' },
        { stat: 'ins', dc: 6, label: 'Rush it when it blinks', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'It blinks one eye at a time. You go on the second one.', fail: 'You wait. It doesn\'t blink.' },
      ],
      src: 'Mechanics/Stat Blocks.md#beast',
    },
    // The Ward-guard, from Mechanics/Stat Blocks.md: "Swap Pro and Con. Slow and durable. It will not
    // leave its ward line." This one is not conjured. It is taffy, and it has been down there a long time.
    clog: {
      name: 'The Clog', short: 'The taffy', kind: 'conjured', music: 'bigfight', fx: { start: 'clog', turn: 'clog' },
      dice: { pro: 8, con: 20, int: 4, wis: 6, cha: 10, ins: 12 },
      yield: 3, dead: 5,
      zones: ['The walkway', 'The wheel'], zone: 1, start: 0,
      scene: { wall: 'sewerface', near: 'sewerfloor', far: 'sewerfloor', prop: 'sluicewheelstuck', sprite: 'clog' },
      rule: 'It\'s a huge lump of taffy, stuck to the wheel. Every time you harm it, it stretches thinner, and gets easier to hurt.',
      cracks: 'The taffy stretches, and a boot falls out of it.', slow: true,
      states: ['Set', 'Tacky', 'Stringy', 'Syrup'],
      throw: { label: 'Throw a boot at it' },
      moves: 'The taffy leans over. It takes a while, and then it\'s a good deal closer to you.',
      dazedLines: ['The taffy has found a spoon in itself, and is looking at it.', 'The taffy has got itself stuck to the wall. It\'s blaming the wall.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Find a loose end', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You find a loose end, tie it to a railing, and walk away backwards.', fail: 'You find a loose end. It\'s the end of somebody\'s scarf.' },
        { stat: 'con', dc: 6, label: 'Pull, and keep pulling', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You pull until it\'s as long as the tunnel. Then it snaps in half.', fail: 'You pull. Now you\'re stuck to it.' },
        { stat: 'wis', dc: 5, label: 'Keep your boots wet', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true },
          pass: 'Taffy can\'t stick to anything wet. You stand in the gutter, and feel clever.', fail: 'You only manage to wet one boot.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell it that it\'s bath time', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'The taffy goes completely still. It knows that water would dissolve it.', fail: 'The taffy doesn\'t know what a bath is.' },
        { stat: 'ins', dc: 6, label: 'Wait for it to sag', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'It\'s soft, so sooner or later it sags. You\'re ready when it does.', fail: 'You go too early. It was only breathing.' },
      ],
      src: 'Mechanics/Stat Blocks.md#conjured-thing',
    },
    // Fillibus's four, for the Conjuration arena. Mechanics/Stat Blocks.md, Conjured
    // Thing: strong, quick, single-minded, and weak in Wisdom, with the Prowess taken
    // down, because "a small caged creature is a weaker one". Each has one rule of
    // its own (see rules.js), and those are the game's. They give up at three clicks.
    // The mephit, by the block: "Swap Pro and Ins". It grows.
    ember: {
      name: 'A fire elemental, small', short: 'The fire', kind: 'conjured', music: 'bigfight', fx: { start: 'farfire', turn: 'farfire' },
      dice: { pro: 6, con: 8, int: 8, wis: 4, cha: 6, ins: 20 },
      yield: 3, dead: 5,
      zones: ['Your end', 'The middle', 'The circle'], zone: 2, start: 0,
      scene: { wall: 'arena', near: 'arenafloor', far: 'arenafloor', prop: 'crate', sprite: 'ember' },
      rule: 'If you don\'t harm the fire on your turn, it grows. If you do, it shrinks back.',
      grows: { up: 'Nobody\'s hit the fire, and it\'s grown.', down: 'The fire flickers, and shrinks back.' },
      states: ['Crackling', 'Smoking', 'Low', 'Out'],
      throw: { label: 'Throw a bucket of water' },
      moves: 'The fire comes at you across the stone, in a hurry, leaving small black footprints.',
      dazedLines: ['The fire has found a splinter of wood, and is busy eating it.', 'The fire\'s trying to burn a flagstone. It\'s very determined.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Put a bucket over it', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You drop the bucket over the fire. Without any air, it goes very quiet in there.', fail: 'You drop the bucket over the fire. The bucket has a hole in it.' },
        { stat: 'con', dc: 6, label: 'Stand in the smoke', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The fire waits for you to cough. You don\'t. That was its whole plan.', fail: 'The fire waits for you to cough. You cough.' },
        { stat: 'wis', dc: 5, label: 'Watch which way it leans', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true },
          pass: 'A fire always leans the way it\'s about to go. Now you can see each attack coming.', fail: 'You watch which way it leans. It\'s leaning at you.' },
        { stat: 'cha', dc: 5, label: 'Order it back into the circle', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You sound as if you\'re in charge. The fire looks at the circle, and then at you. It isn\'t sure.', fail: 'You order it back. The fire has never done as it was told in its life.' },
        { stat: 'ins', dc: 6, label: 'Step in when it burns low', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'Every flame dips now and then. You step in just as this one does.', fail: 'It wasn\'t burning low. It was breathing in.' },
      ],
      src: 'Mechanics/Stat Blocks.md#conjured-thing',
    },
    // The mephit again. You have to be next to it.
    puddle: {
      name: 'A water elemental, small', short: 'The water', kind: 'conjured', music: 'bigfight', fx: { start: 'splash', turn: 'splash' },
      dice: { pro: 6, con: 8, int: 8, wis: 4, cha: 6, ins: 20 },
      yield: 3, dead: 5,
      zones: ['Your end', 'The middle', 'The circle'], zone: 2, start: 0,
      scene: { wall: 'arena', near: 'arenafloor', far: 'arenafloor', prop: 'crate', sprite: 'puddle' },
      rule: 'Anything you throw goes straight through the water. You\'ll have to get close and hit it.',
      through: 'It goes in one side of the water and out of the other. The elemental watches it go.',
      states: ['Standing up', 'Slopping', 'Leaning', 'A puddle'],
      throw: { label: 'Throw something at it' },
      moves: 'The water slides across the floor toward you.',
      dazedLines: ['The water has found the drain, and is thinking about it.', 'The water has noticed its own reflection. It\'s looking at it.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Open the drain', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You kick the drain open. There\'s a long, rude noise, and now there\'s less of the water.', fail: 'That wasn\'t the drain. That was a rune, and now your boot tingles.' },
        { stat: 'con', dc: 5, label: 'Wade straight through it', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You walk right through, and out of the other side. It takes a moment to close up again.', fail: 'You get one foot in. It\'s even colder than it looked.' },
        { stat: 'wis', dc: 5, label: 'Find the part that keeps still', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true },
          pass: 'There\'s a bit in the middle that never moves. If you stay in line with that, it can\'t surprise you.', fail: 'All of it\'s moving.' },
        { stat: 'cha', dc: 5, label: 'Tell it to settle down', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'It settles. That\'s what water wants to do, if you ask it nicely.', fail: 'It does the opposite.' },
        { stat: 'ins', dc: 6, label: 'Move when it sloshes', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The water sloshes to the left, and has to slosh all the way back. You wait for that.', fail: 'You wait for the water to slosh back. Only some of it does. The rest gets you.' },
      ],
      src: 'Mechanics/Stat Blocks.md#conjured-thing',
    },
    // The ward-guard: "Swap Pro and Con. Slow and durable."
    pebble: {
      name: 'An earth elemental, small', short: 'The stone', kind: 'conjured', music: 'bigfight', fx: { start: 'rumble', turn: 'rumble' },
      dice: { pro: 8, con: 20, int: 8, wis: 4, cha: 6, ins: 12 },
      yield: 3, dead: 5,
      zones: ['Your end', 'The middle', 'The circle'], zone: 2, start: 0,
      scene: { wall: 'arena', near: 'arenafloor', far: 'arenafloor', prop: 'crate', sprite: 'pebble' },
      rule: 'It\'s very hard, and very slow. Every time you harm it, it cracks, and the next hit\'s easier.',
      cracks: 'Something inside the stone cracks, like a plate.', slow: true,
      states: ['Solid', 'Chipped', 'In two pieces', 'Gravel'],
      throw: { label: 'Throw a rock at it' },
      moves: 'The stone takes one step toward you. That takes its whole turn, and you feel it in your teeth.',
      dazedLines: ['The stone has stopped moving. It\'s just being a rock for a while.', 'A bit\'s fallen off the stone. It\'s looking for the bit.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Look for a crack', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'There\'s a line down the middle of it. You wedge something in, and push.', fail: 'There isn\'t a crack. It\'s solid all the way through.' },
        { stat: 'con', dc: 6, label: 'Push it back', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You push, and it pushes. Then it topples over backwards.', fail: 'You push, and it pushes. It weighs a good deal more than you do.' },
        { stat: 'wis', dc: 5, label: 'Watch its feet', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true },
          pass: 'It always lifts its left foot first. Now you can see each attack coming.', fail: 'You watch the wrong foot.' },
        { stat: 'cha', dc: 6, label: 'Tell it to stay', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You tell it to stay. It\'s a rock. Staying is what it\'s best at.', fail: 'You tell it to stay. It\'s been told that all its life, and it\'s tired of it.' },
        { stat: 'ins', dc: 6, label: 'Get behind it', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'It turns round to look for you. By then, you\'ve had plenty of time to hit it.', fail: 'You get behind it. It turns out that it has fists on that side, too.' },
      ],
      src: 'Mechanics/Stat Blocks.md#conjured-thing',
    },
    // The servant: "Pro D6, Ins D20". It will not have you near it.
    draught: {
      name: 'An air elemental, small', short: 'The wind', kind: 'conjured', music: 'bigfight', fx: { start: 'gust', turn: 'gust' },
      dice: { pro: 6, con: 8, int: 8, wis: 4, cha: 6, ins: 20 },
      yield: 3, dead: 5,
      zones: ['Your end', 'The circle'], zone: 1, start: 0,
      scene: { wall: 'arena', near: 'arenafloor', far: 'arenafloor', prop: 'crate', sprite: 'draught' },
      rule: 'Every time the wind attacks you, it blows you back to where you started.',
      blows: 'The wind blows you back to where you started. Your hat takes a little longer to land.',
      states: ['Blowing', 'Gusting', 'Only a draught', 'Shut'],
      throw: { label: 'Throw a chair' },
      moves: 'The wind\'s over there. Now it\'s over here.',
      dazedLines: ['The wind has gone off to rattle something.', 'The wind has got hold of a sheet of paper, and is reading it very fast.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Shut the far door', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You shut a door that you hadn\'t noticed was open. The wind drops.', fail: 'You shut the door. The wind opens it again.' },
        { stat: 'con', dc: 5, label: 'Lean into the wind', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You lean on the wind, and the wind leans on you. You\'re heavier.', fail: 'You lean into the wind. It stops, and you fall over.' },
        { stat: 'wis', dc: 5, label: 'Watch your sleeves', gain: 'You have advantage whenever it attacks you, all fight.', effect: { shield: true },
          pass: 'You can\'t see the wind, but you can see which way it\'s blowing your sleeves.', fail: 'Your sleeve blows up into your face.' },
        { stat: 'cha', dc: 6, label: 'Whistle for it', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You whistle. The wind goes behind you, to hear where that came from.', fail: 'You whistle. The wind whistles back. It\'s much better at it.' },
        { stat: 'ins', dc: 6, label: 'Go when the wind drops', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The wind always drops for a moment. You\'re ready when it does.', fail: 'You go too early. The wind hadn\'t dropped.' },
      ],
      src: 'Mechanics/Stat Blocks.md#conjured-thing',
    },
  };

  // The four of them in one, for the group fight in the arena. The rules are in arena.js. Fillibus made a cage "bigger on the
  // inside" in the vault, where "a small caged creature is a weaker one"; putting all four in it is the game's.
  // Each line of `says` is what you read when you did it, and when somebody else did. {n} did it, and {o} had it done to them.
  const mixed = {
    made: true, name: 'The mixed one', music: 'bigfight',
    // Sir Jasper stands in for anybody who comes alone. He is armour, so he is hard to hurt.
    jasper: { name: 'Sir Jasper', npc: 'jasper', dice: { pro: 10, con: 12, int: 6, wis: 8, cha: 8, ins: 6 }, health: 0, armed: true, grace: false, trickster: false, giggle: false },
    zones: ['', '', ''], zone: 2, scene: { wall: 'arena', near: 'arenafloor', far: 'arenafloor', prop: 'crate' },
    when: 'The fight starts when everybody is ready.',
    gather: 'The mixed one is all four elementals at once. It changes into a different one every round. Everybody chooses what to do at the same time, and then the round happens.',
    alone: 'Another player can join you if they talk to Fillibus, or walk up to you. If nobody comes, Sir Jasper will fight beside you.',
    forms: {
      ember: { is: 'Fire', rule: 'If nobody harms it this round, it attacks everybody.', hit: 'and a good part of it goes out.', miss: 'but it leans out of the way.' },
      puddle: { is: 'Water', rule: 'One attack goes straight through it. Two people have to attack in the same round.', hit: 'and it slops all over the floor.', miss: 'but it closes up again.' },
      pebble: { is: 'Stone', rule: 'It\'s very hard, and too slow to attack. Every time it\'s harmed it cracks, and it stays cracked.', hit: 'and a piece of it falls off.', miss: 'and it doesn\'t notice.' },
      draught: { is: 'Wind', rule: 'It attacks two people, and it goes round anybody who stands in front.', hit: 'and it drops for a moment.', miss: 'but it isn\'t there any more.' },
    },
    says: {
      first: 'Four elementals get up at once, in one body. They haven\'t agreed on which way is forward.',
      turns: { ember: 'The mixed one catches light. It\'s fire now.', puddle: 'The mixed one melts, and stands up again. It\'s water now.', pebble: 'The mixed one goes hard and grey. It\'s stone now.', draught: 'The mixed one blows away, and then blows back. It\'s wind now.' },
      gone: ['You\'ve left the fight.', '{n} has left the fight.'],
      front: ['You stand in front of the others.', '{n} stands in front of the others.'],
      none: ['You couldn\'t decide, and the round went by.', '{n} couldn\'t decide, and the round went by.'],
      shout: ['You can\'t get up, so you shout to the others instead. Everybody attacks with advantage this round.', '{n} shouts to the others from the floor. Everybody attacks with advantage this round.'],
      hush: ['You try to shout from the floor, but nobody hears you.', '{n} tries to shout from the floor, but nobody hears.'],
      works: ['', '{n} tries to {t}, and it works.'], fails: ['', '{n} tries to {t}, but it doesn\'t work.'],
      through: ['You attack the water, and go straight through it. It takes two of you at once.', '{n} attacks the water, and goes straight through it. It takes two people at once.'],
      hit: ['You hit the mixed one, {x}', '{n} hits the mixed one, {x}'], miss: ['You swing at the mixed one, {x}', '{n} swings at the mixed one, {x}'],
      spark: ['You throw a spark at the mixed one, {x}', '{n} throws a spark at the mixed one, {x}'], fizz: ['You throw a spark at the mixed one, but it goes out on the way.', '{n} throws a spark at the mixed one, but it goes out on the way.'],
      raise: ['You help {o} to stand up again.', '{n} helps {o} to stand up again.'], mend: ['You bandage {o}, and it helps.', '{n} bandages {o}, and it helps.'],
      fumble: ['You try to help {o}, but there isn\'t time.', '{n} tries to help {o}, but there isn\'t time.'],
      dazed: 'The mixed one loses its turn. It\'s trying to remember which one it is.',
      slow: 'The stone lifts one foot. That takes it the whole round, so it doesn\'t attack anybody.',
      grown: 'Nobody harmed the fire, so it flares up and attacks everybody.',
      swing: ['The mixed one hits you.', 'The mixed one hits {o}.'], dodge: ['The mixed one attacks you, and misses.', 'The mixed one attacks {o}, and misses.'],
      down: ['The mixed one knocks you down. Somebody has to help you up.', 'The mixed one knocks {o} down. Somebody has to help them up.'],
      jasper: 'The mixed one knocks Sir Jasper into several pieces. Every one of them apologises. Somebody has to help him up.',
      win: 'The mixed one comes apart. Four small elementals look at each other, and then walk back into the circle without a word.',
      lose: 'Nobody is left standing.', time: 'Fillibus claps his hands. That was twenty rounds, and he\'s stopping the fight.',
      lost: 'The others have finished the round without you, because they hadn\'t heard from you for a while.',
    },
    gains: { clicks: 'Harms it.', edge: 'Everybody attacks with advantage for two rounds.', shield: 'Everybody defends with advantage for two rounds.', dazed: ['', 'It loses a turn.', 'It loses two turns.'] },
  };

  /*
   * Fighting side by side. Any enemy with an entry here can be fought by two to four people at once, wherever its fight is.
   * arena.js has the rules, and the enemy keeps its own dice. `them` is what to call it in the middle of a sentence, and `rule` is
   * its rule for a group. `tough` is how much more of it there is than there would be. `thanks` is for somebody who only came to help. Everything else is made from the enemy's own entry, below.
   */
  const sides = {
    toadstools: { them: 'the toadstools', plural: true, rule: 'They attack everybody, every round. They\'re all round your feet, so it\'s hard to hit them until somebody finds their root.', where: 'the Hamlet Tavern',
      footing: 'They stop getting in everybody\'s way.', hit: ['You flatten some toadstools.', '{n} flattens some toadstools.'], miss: ['You kick out at the toadstools, and hit the floor.', '{n} kicks out at the toadstools, and hits the floor.'],
      thanks: 'Matthew Barley shakes your hand, and gives you forty copper for your trouble. "That\'s the first time anybody\'s come in here to help with the floor", he says.' },
    pirates: { them: 'the pirates', plural: true, rule: 'There are three of them, so they attack more people than most things would.', where: 'the night train',
      hit: ['You knock one of the pirates sideways.', '{n} knocks one of the pirates sideways.'], miss: ['You swing at a pirate, and he isn\'t there.', '{n} swings at a pirate, and he isn\'t there.'],
      thanks: 'The train gets back to the depot at dawn. Phineas counts forty copper into your hand, and then he counts the cars.' },
    goose: { them: 'the goose', rule: 'It\'s very hard to hurt. It isn\'t seeing straight, so now and then it attacks something that isn\'t there.', where: 'the Last Farm',
      hit: ['You hit the goose, and some feathers come off.', '{n} hits the goose, and some feathers come off.'], miss: ['You hit the goose, and it doesn\'t notice.', '{n} hits the goose, and it doesn\'t notice.'],
      thanks: 'The farmer gives you forty copper, and a long look. "You did that for nothing?" he says. "Well, now you didn\'t."' },
    clog: { them: 'the taffy', tough: 2.8, rule: 'Every time somebody harms it, it stretches thinner, and gets easier to hurt.', where: 'the sewer under the Tanners',
      hit: ['You pull a long piece off the taffy.', '{n} pulls a long piece off the taffy.'], miss: ['You hit the taffy, and it lets go of you slowly.', '{n} hits the taffy, and it lets go again slowly.'],
      thanks: 'As the taffy floats away, forty copper and a spoon come loose from it. You leave the spoon.' },
  };
  /** Everything the group fight says, for one of those, in the same shape as `mixed`. */
  const group = (id) => {
    const def = enemies[id], s = sides[id], The = s.them[0].toUpperCase() + s.them.slice(1), v = (one, many) => (s.plural ? many : one), it = v('it', 'them'), M = mixed.says;
    return {
      made: true, side: true, name: def.name, them: s.them, its: v('Its', 'Their'), states: def.states, plural: !!s.plural, when: 'The fight starts when everybody is ready.',
      gather: `You're about to fight ${s.them}. Everybody chooses what to do at the same time, and then the round happens. The more people there are, the harder ${s.them} ${v('is', 'are')} to beat.`,
      alone: 'There\'s somebody else here who could help you. They can join in if they walk up to you, or you can fight by yourself.', left: 'Whoever you came to help has gone.',
      forms: { [id]: { rule: s.rule } }, dazed: def.dazedLines, trip: def.trip ? def.trip.lines : [], drop: def.drop ? def.drop.text : '',
      says: { ...M, first: `${The} ${v('looks', 'look')} at each of you in turn, and ${v('doesn\'t seem', 'don\'t seem')} worried.`, hit: s.hit, miss: s.miss,
        spark: [`You throw a spark, and it hits ${s.them}.`, `{n} throws a spark, and it hits ${s.them}.`], fizz: [`You throw a spark at ${s.them}, and it goes out on the way.`, `{n} throws a spark at ${s.them}, and it goes out on the way.`],
        swing: [`${The} ${v('hits', 'hit')} you.`, `${The} ${v('hits', 'hit')} {o}.`], dodge: [`${The} ${v('attacks', 'attack')} you, and ${v('misses', 'miss')}.`, `${The} ${v('attacks', 'attack')} {o}, and ${v('misses', 'miss')}.`],
        down: [`${The} ${v('knocks', 'knock')} you down. Somebody has to help you up.`, `${The} ${v('knocks', 'knock')} {o} down. Somebody has to help them up.`],
        win: `${The} ${v('has', 'have')} had enough. You've won.`, time: `Everybody has to stop and get their breath back. ${The} ${v('doesn\'t', 'don\'t')}. You've lost.` },
      gains: { ...mixed.gains, clicks: `Harms ${it}.`, footing: s.footing || '', dazed: ['', `${v('It loses', 'They lose')} a turn.`, `${v('It loses', 'They lose')} two turns.`] },
    };
  };
  /** What happens to somebody who only came to help. `r` is { over, name }, from the engine, and `name` is whose fight it was. */
  const helped = (id) => (S, api, r) => {
    const s = sides[id];
    if (!r.over || r.over === 'alone') return [];
    if (r.over === 'full') return [{ who: '', say: 'There are already four people in that fight. There isn\'t room for anybody else.', made: true }];
    if (r.over === 'left') return [{ who: '', say: `You leave the fight, and the others go on without you.`, made: true }];
    if (r.over !== 'win') return [{ do: () => { api.standUp(); } }, { who: '', say: `You and ${r.name} have lost. When you've got your breath back, you help each other out of there.`, made: true }];
    if (S.flags[`helped:${id}`] === today(S)) return [{ who: '', say: `You've helped ${r.name} to beat ${s.them}. You've already been thanked for that once today, so nobody makes a fuss.`, made: true }];
    return [{ do: () => { S.flags[`helped:${id}`] = today(S); api.earn(40); } }, { who: '', say: s.thanks, made: true }];
  };

  // What you hear when another player near you is waiting for somebody to join them, and what you can say to it. {n} is who.
  const joins = {
    mixed: { news: '{n} is about to fight the mixed one.', label: 'Fight the mixed one with {n}' }, haul: { news: '{n} is about to carry a piano.', label: 'Carry the piano with {n}' },
    greater: { news: '{n} is about to draw a greater rune, and it takes two.', label: 'Draw the other half of the rune with {n}' },
    ...Object.fromEntries(Object.entries(sides).map(([id, s]) => [id, { news: `{n} is about to fight ${s.them}.`, label: `Fight ${s.them} with {n}` }])),
  };

  // The greater light rune, on the smooth stone in the quad. greater.js has the rules, and rune.js the shapes. The first of two is when it was you.
  const greater = {
    made: true, name: 'The greater light rune',
    spare: { name: 'Penny', npc: 'penny', dice: { pro: 4, con: 6, int: 10, wis: 8, cha: 6, ins: 6 }, health: 0, armed: false, grace: false, trickster: false, giggle: false },
    gather: 'It takes two people to draw this rune. There are three strokes: the ring, the lamp, and the flick. You each draw half of every stroke, at the same time. Six halves have to be drawn, and four of them have to hold.',
    alone: 'Another player can join you if they look at the stone, or walk up to you. If nobody comes, Penny will draw the other half.',
    when: 'You\'ll start drawing when you\'re both ready.',
    strokes: [
      { name: 'The ring', text: 'This is the wall of the lamp. It goes all the way round, to keep the light in one place.', pass: ['Your half of the ring holds. The ink sinks into the stone, and shines.', '{n}\'s half of the ring holds. The ink sinks into the stone, and shines.'], fail: ['Your half of the ring dries up before it\'s finished.', '{n}\'s half of the ring dries up before it\'s finished.'] },
      { name: 'The lamp', text: 'This is the part that burns. It\'s the light rune that Penny teaches, with somebody else\'s half in the way.', pass: ['Your half of the lamp holds. It\'s warm, for a drawing.', '{n}\'s half of the lamp holds. It\'s warm, for a drawing.'], fail: ['Your half of the lamp smokes a little, and goes out.', '{n}\'s half of the lamp smokes a little, and goes out.'] },
      { name: 'The flick', text: 'This is where the light gets out. Finish it fast, and let go.', pass: ['You let go of the line at exactly the right moment, and it keeps going without you.', '{n} lets go of the line at exactly the right moment, and it keeps going.'], fail: ['You hold on to the line for a moment too long, and it stops where you stopped.', '{n} holds on to the line for a moment too long, and it stops there.'] },
    ],
    says: {
      left: 'You each take a brush, and kneel down on one side of the stone. You have the left half.', right: 'You each take a brush, and kneel down on one side of the stone. You have the right half.',
      none: ['You didn\'t finish your half in time.', '{n} didn\'t finish their half in time.'], gone: ['You\'ve put down your brush, and gone.', '{n} has put down the brush, and gone.'],
      drawing: 'Drawing', drawn: 'Finished this one', held: ['Nothing has held yet', 'One half holds', 'Two halves hold', 'Three halves hold', 'Four halves hold. That\'s enough', 'Five halves hold', 'All six halves hold'],
    },
  };

  // The piano, from the yard by the Well to the College's mess hall. haul.js has the rules. Minnie, Barrow and the piano are the game's.
  // `path` is where its left end goes, in cells. `none` is what happens when nobody does a thing. The first of two is when it was you.
  const NUMS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
  const haul = {
    made: true, name: 'The piano',
    spare: { name: 'Barrow', npc: 'barrow', dice: { pro: 8, con: 10, int: 6, wis: 6, cha: 4, ins: 6 }, health: 0, armed: false, grace: false, trickster: false, giggle: false },
    gather: 'You\'re carrying a piano to the College. There are six stretches, and three things need doing in each. Everybody chooses one at the same time. If nobody does a thing, it goes wrong, and keys fall out. If two people do the same thing, they do it better.',
    alone: 'Another player can join you if they talk to Barrow, or walk up to you. Barrow makes up the numbers until there are three of you.',
    when: 'You\'ll lift the piano when everybody is ready.',
    stretches: [
      { name: 'Out of the yard', map: 'well', path: [[28, 9], [28, 8], [16, 8], [16, 1]], text: 'The piano has to go past the Well, and up between the houses. There\'s washing hanging across the street.', tasks: [
        { stat: 'con', dc: 5, label: 'Lift the heavy end', doing: 'Lifting', pass: ['You lift the heavy end. Both ends are the heavy end.', '{n} lifts the heavy end. Both ends are the heavy end.'], fail: ['You lift the heavy end, and then you put it down again very suddenly.', '{n} lifts the heavy end, and then puts it down again very suddenly.'], none: 'Nobody lifts the heavy end, so it drags along the street.' },
        { stat: 'pro', dc: 5, label: 'Steer it round the Well', doing: 'Steering', pass: ['You steer the piano round the Well, with an inch to spare.', '{n} steers the piano round the Well, with an inch to spare.'], fail: ['You steer the piano round most of the Well.', '{n} steers the piano round most of the Well.'], none: 'Nobody steers, and the Well doesn\'t move out of the way.' },
        { stat: 'cha', dc: 5, label: 'Ask people to move their washing', doing: 'Asking', pass: ['You ask nicely, and somebody lifts a whole line of shirts for you with a broom.', '{n} asks nicely, and somebody lifts a whole line of shirts with a broom.'], fail: ['You ask about the washing. You get a long story about the washing, and a wet sheet in the face.', '{n} asks about the washing, and gets a long story about the washing. The piano gets a wet sheet.'], none: 'Nobody asks about the washing, so the piano is wearing some of it.' },
      ] },
      { name: 'Over the red brick', map: 'square', path: [[13, 26], [13, 18]], text: 'It\'s a narrow road between two houses, and the bricks are old. Some of them are loose.', tasks: [
        { stat: 'con', dc: 5, label: 'Take the weight', doing: 'Taking the weight', pass: ['You take the weight, and your boots sink a little way into the road.', '{n} takes the weight, and sinks a little way into the road.'], fail: ['You take the weight for eleven steps. It\'s twelve steps.', '{n} takes the weight for eleven steps. It\'s twelve steps.'], none: 'Nobody takes the weight, and the piano bounces up the road one brick at a time.' },
        { stat: 'wis', dc: 5, label: 'Watch for loose bricks', doing: 'Watching the bricks', pass: ['You call out every loose brick before anybody treads on it.', '{n} calls out every loose brick before anybody treads on it.'], fail: ['You find a loose brick, by standing on it.', '{n} finds a loose brick, by standing on it.'], none: 'Nobody watches the ground, and somebody finds a loose brick with the whole piano.' },
        { stat: 'ins', dc: 5, label: 'Catch it when it tips', doing: 'Ready to catch it', pass: ['The piano tips over, and you\'re already there.', 'The piano tips over, and {n} is already there.'], fail: ['The piano tips one way, and you jump the other way.', 'The piano tips one way, and {n} jumps the other way.'], none: 'The piano tips over, and everybody shouts "Got it!" Nobody\'s got it.' },
      ] },
      { name: 'Across the square', map: 'square', path: [[13, 17], [14, 17], [14, 12], [1, 12]], text: 'Posy and Bess are playing with their bean bag, right where the piano needs to go. They\'re on thirty-eight kicks.', tasks: [
        { stat: 'pro', dc: 5, label: 'Kick the bean bag back', doing: 'Watching the bean bag', pass: ['The bean bag comes at the piano, and you kick it back over the top. Posy counts it as thirty-nine.', 'The bean bag comes at the piano, and {n} kicks it back over the top. Posy counts it as thirty-nine.'], fail: ['You kick at the bean bag, and it goes inside the piano. Bess has to reach in for it.', '{n} kicks at the bean bag, and it goes inside the piano. Bess has to reach in for it.'], none: 'The bean bag hits the piano, and plays a high note. Posy counts it.' },
        { stat: 'cha', dc: 5, label: 'Shout for room', doing: 'Shouting', pass: ['You shout "Piano!", and the whole square gets out of the way.', '{n} shouts "Piano!", and the whole square gets out of the way.'], fail: ['You shout "Piano!", and everybody comes closer to look at it.', '{n} shouts "Piano!", and everybody comes closer to look at it.'], none: 'Nobody warns anybody, and a man walks into the piano while he\'s reading a flyer.' },
        { stat: 'con', dc: 6, label: 'Keep it moving', doing: 'Pushing on', pass: ['You keep the piano moving. It would be much harder to start it again.', '{n} keeps the piano moving. It would be much harder to start it again.'], fail: ['You stop for a rest, and the piano doesn\'t.', '{n} stops for a rest, and the piano doesn\'t.'], none: 'Everybody slows down at once, and the piano sits down in the road.' },
      ] },
      { name: 'Over the bridge', map: 'quad', path: [[45, 29], [36, 29]], text: 'The way over the river is through a stone train car, and the train car is nearly as narrow as the piano.', tasks: [
        { stat: 'int', dc: 6, label: 'Work out which way up it goes', doing: 'Working it out', pass: ['You work out that the piano fits if it goes in on its back.', '{n} works out that the piano fits if it goes in on its back.'], fail: ['You work out that the piano fits upside down. It fits upside down, but it doesn\'t like it.', '{n} works out that the piano fits upside down. It fits upside down, but it doesn\'t like it.'], none: 'Nobody works out which way up the piano goes, so it goes through every way up.' },
        { stat: 'con', dc: 6, label: 'Lift it over the step', doing: 'Lifting', pass: ['You lift the piano over the step, and make a noise like a goose.', '{n} lifts the piano over the step, and makes a noise like a goose.'], fail: ['You lift the piano nearly as high as the step.', '{n} lifts the piano nearly as high as the step.'], none: 'Nobody lifts the piano over the step, and it takes the step with its face.' },
        { stat: 'ins', dc: 5, label: 'Let go at the right moment', doing: 'Waiting to let go', pass: ['You let go at just the right moment, and the piano slides out on to the bank by itself.', '{n} lets go at just the right moment, and the piano slides out on to the bank by itself.'], fail: ['You let go one moment before everybody else.', '{n} lets go one moment before everybody else.'], none: 'Everybody waits for somebody else to let go, and then everybody lets go.' },
      ] },
      { name: 'Across the College lawns', map: 'quad', path: [[36, 29], [22, 29], [22, 15], [5, 15]], text: 'There are signs all over the grass. The grass gets up when it\'s annoyed.', tasks: [
        { stat: 'wis', dc: 5, label: 'Read the signs', doing: 'Reading the signs', pass: ['You read all the signs, and one of them says "NOT TODAY". You go round that lawn.', '{n} reads all the signs, and one of them says "NOT TODAY". You go round that lawn.'], fail: ['You read the sign that says "KEEP OFF", and you\'re standing on it.', '{n} reads the sign that says "KEEP OFF", and is standing on it.'], none: 'Nobody reads the signs, and the piano goes over three separate rules.' },
        { stat: 'pro', dc: 6, label: 'Go fast, before the grass notices', doing: 'Going fast', pass: ['You go fast, and the grass only gets hold of one shoelace.', '{n} goes fast, and the grass only gets hold of one shoelace.'], fail: ['You go fast, but the grass was already awake.', '{n} goes fast, but the grass was already awake.'], none: 'Nobody hurries, and the grass has time to grow up through the pedals.' },
        { stat: 'int', dc: 5, label: 'Find a way round', doing: 'Finding a way round', pass: ['You find a gravel path. It goes where you want to go, which isn\'t usual here.', '{n} finds a gravel path. It goes where you want to go, which isn\'t usual here.'], fail: ['You find a way round, and it brings you back to the same spire.', '{n} finds a way round, and it brings you back to the same spire.'], none: 'Nobody finds a way round, so the piano goes through a flower bed.' },
      ] },
      { name: 'The mess hall door', map: 'hall', path: [[3, 7], [3, 4], [19, 4], [19, 2]], text: 'The piano is two fingers wider than the door of the mess hall. The door is very old, and it\'s proud of its width.', tasks: [
        { stat: 'int', dc: 6, label: 'Measure it again', doing: 'Measuring', pass: ['You measure it again. If the piano leans a little, it\'s only one finger too wide.', '{n} measures it again. If the piano leans a little, it\'s only one finger too wide.'], fail: ['You measure it again. Now it\'s three fingers too wide.', '{n} measures it again. Now it\'s three fingers too wide.'], none: 'Nobody measures the piano, and it finds out how wide it is from the door.' },
        { stat: 'con', dc: 6, label: 'Push', doing: 'Pushing', pass: ['You push, and the piano goes in like a cork.', '{n} pushes, and the piano goes in like a cork.'], fail: ['You push, and the piano pushes back.', '{n} pushes, and the piano pushes back.'], none: 'Nobody pushes, so the piano stays in the doorway until somebody inside pulls it.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell the door that it\'s wider than it thinks', doing: 'Talking to the door', pass: ['You tell the door that everybody says how wide it is. The door breathes in.', '{n} tells the door that everybody says how wide it is. The door breathes in.'], fail: ['You tell the door that it\'s very wide, and the door is offended.', '{n} tells the door that it\'s very wide, and the door is offended.'], none: 'Nobody says anything to the door, and the door doesn\'t help.' },
      ] },
    ],
    says: {
      idle: 'Choosing', first: 'Everybody takes hold of the piano. What will you do for the first stretch?',
      left: (n) => `${n} of the 88 keys still work`, chosen: (t) => `You've chosen: ${t}.`,
      lost: (n) => (n > 1 ? `${NUMS[n]} keys fall out.` : n ? 'One key falls out.' : 'There are no more keys to fall out.'),
      gone: ['You\'ve put your end down, and gone.', '{n} has put the piano down, and gone.'], helped: ['You helped {o} with that.', '{n} helped {o} with that.'],
    },
    // The one song that Minnie teaches, in steps up from the first note. null is a rest. It was written for this.
    song: [0, 4, 7, 4, 9, 7, 4, null, 2, 5, 9, 5, 7, 4, 0, null, 0, 4, 7, 12, 11, 9, 7, null, 5, 4, 2, 7, 0, null, 0, 0],
  };

  // The Feast Week table on Bill's block. table.js has the rules. The week is canon: "a village fed itself and its neighbours out
  // of whatever surplus a good season left, with no accounting kept". The plate, and everybody at the table, are the game's.
  // {n} did it, {f} is the food, {h} is how high the plate was, and {w} is who it went to. The first of two is when it was you.
  const feast = {
    made: true,
    title: 'The plate', start: 'Everybody puts something on the plate, and then passes it on. When it\'s ten inches high, you can send it to somebody who couldn\'t come.',
    // In the order of FOODS in table.js, which says how high each one is and which die it takes. `col` is how it's drawn: light, and dark.
    foods: [null,
      { name: 'a bread roll', col: ['#f0b868', '#b8703c'] }, { name: 'a boiled egg', col: ['#fffaf0', '#d8c8c0'] }, { name: 'a candied cherry', col: ['#ff6a7a', '#b0304a'] },
      { name: 'a pork chop', col: ['#e8a088', '#a85a48'] }, { name: 'a string of sausages', col: ['#c8643e', '#7a3428'] }, { name: 'a jelly', col: ['#8fe0a0', '#3f9a6a'] }, { name: 'a slice of pie', col: ['#f0c878', '#a86a38'] },
      { name: 'a whole cabbage', col: ['#b8dc88', '#5f9a4a'] }, { name: 'a wheel of cheese', col: ['#ffd95e', '#c8902e'] }, { name: 'a roast squash', col: ['#f0a048', '#b05a28'] }, { name: 'a cake', col: ['#ffc2dc', '#c94a8c'] }, { name: 'a ham', col: ['#f09aa0', '#a84a58'] },
    ],
    how: { pro: 'Put it on with a steady hand', con: 'Hold up the whole plate while you do it', int: 'Work out which way round it goes', wis: 'Wait until the plate stops moving', cha: 'Get somebody to hold the rest still', ins: 'Let go at the right moment' },
    to: ['the night shift at the depot', 'a couple with a new baby', 'an old man who says he isn\'t hungry', 'a woman with a bad foot', 'the house with the blue curtains', 'somebody who\'s fallen out with half the table', 'a family who only moved in today', 'the house where nobody ever answers. The plates always come back clean'],
    says: {
      put: ['You put {f} on the plate.', '{n} puts {f} on the plate.'], ate: ['You take {f} off the top, and eat it.', '{n} takes {f} off the top, and eats it.'],
      sent: ['You send the plate, all {h} of it, to {w}.', '{n} sends the plate, all {h} of it, to {w}.'],
      fell: ['You add one thing too many, and it all falls over. The plate was {h} high.', '{n} adds one thing too many, and it all falls over. The plate was {h} high.'],
      pass: ['You were busy, so somebody passed the plate on.', '{n} was busy, so somebody passed the plate on.'],
      then: 'Then a neighbour adds {f}.', nibble: 'Then a neighbour eats {f} off the top.', fresh: 'Somebody brings a clean plate, with {f} on it already.',
      cheers: 'Everybody raises a cup at the same time, and the whole table cheers.',
      sits: '{n} sits down.', leaves: '{n} gets up.',
    },
    // The neighbours, in the order they come. The first two can't stand each other.
    folk: [
      { size: 's', skin: '#f0c9a8', hair: '#8d8a9a', top: '#6a5a8c', legs: '#3f3650', beard: '#c9c4d0', cut: 'bald' }, { size: 's', skin: '#d99e78', hair: '#c9c4d0', top: '#a8455a', legs: '#4a3448', cut: 'bun' },
      { size: 's', skin: '#8a5a3c', hair: '#231a22', top: '#d8a04a', legs: '#4a3a30', hat: 'cap', hatCol: '#5f8a80' }, { size: 's', skin: '#f1c6a4', hair: '#c86a3a', top: '#5fa08a', legs: '#3a4a52', cut: 'long' },
      { size: 's', skin: '#5a3328', hair: '#2b1c22', top: '#e07a9a', legs: '#6a3a5a', cut: 'tuft' }, { size: 's', skin: '#e8b896', hair: '#e0b050', top: '#4f7fa8', legs: '#33405c', hat: 'straw', hatCol: '#e8cc78' },
      { size: 's', skin: '#a8714e', hair: '#4a2a3c', top: '#8fae5a', legs: '#4c5a3a', apron: true, cut: 'bun' }, { size: 's', skin: '#f0d0b8', hair: '#5a4a6a', top: '#c8643e', legs: '#5a3428', beard: '#5a4a6a', cut: 'swept' },
    ],
    // What they say, in passing. Two lines together are one neighbour and then another. `salt` is for the first two.
    salt: [['Pass the salt, please.', 'I passed you the salt last year.'], ['I\'m only sitting here because it\'s Feast Week.', 'I\'m only sitting here because it\'s the last chair.'], ['You\'ve got gravy on your sleeve.', 'I know I\'ve got gravy on my sleeve. I put it there.'], ['This is very good soup.', 'I made that soup. Say it louder.']],
    talk: [['Is anybody writing this down?'], ['Nobody writes anything down in Feast Week. It\'d spoil it.'], ['My chair\'s a bucket. It\'s a good bucket.'], ['I brought a cabbage. Has anybody seen my cabbage?', 'I think I\'m eating your cabbage.'],
      ['My grandmother sat at this table. It was a different table.'], ['Eat up. If there\'s any left, we have to do this again tomorrow.', 'We\'re doing it again tomorrow anyway.'], ['The trick with a full plate is not to breathe near it.'], ['Don\'t put the jelly at the bottom. That\'s how we lost the last plate.'],
      ['Who\'s that at the end of the table?', 'I don\'t know. I gave them some pie.'], ['I only came out to shut my door.'], ['I\'ve had three dinners. I\'m starting to slow down.'], ['There\'s room for one more here, if everybody breathes in.'],
      ['Somebody\'s put a candle in the cheese.', 'It\'s a very good candle.'], ['Bill sent over another ham. Nobody asked him to.', 'Nobody ever has to ask him.']],
    loud: [['Everybody sing the bit you know!', 'I only know the bit in the middle.'], ['I can hear this from my kitchen! I\'m not in my kitchen!'], ['Pass that plate down here! We\'re wasting away!'], ['Who taught you to dance sitting down?', 'Nobody. You can tell.'], ['This is the best one since the last one!']],
  };

  const start = { map: 'square', x: 15, y: 9, dir: 0, copper: 350, items: { stick: 1 } };

  // ----------------------------------------------------------------- maps
  function mk(w, h, fill) {
    const g = Array.from({ length: h }, () => Array(w).fill(fill));
    const api = {
      fill(x, y, ww, hh, ch) {
        for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (g[j] && i >= 0 && i < w) g[j][i] = ch;
        return api;
      },
      put(x, y, ch) { if (g[y] && x >= 0 && x < w) g[y][x] = ch; return api; },
      many(ch, pts) { for (const [x, y] of pts) api.put(x, y, ch); return api; },
      house(x, y, ww, roofRows, roofCh, opt = {}) {
        api.fill(x, y, ww, roofRows, roofCh);
        const wy = y + roofRows;
        api.fill(x, wy, ww, 2, opt.wall || 'H');
        for (const dx of opt.windows || []) api.put(x + dx, wy + 1, opt.win || 'w');
        if (opt.door != null) api.put(x + opt.door, wy + 1, opt.doorCh || 'D');
        return api;
      },
      room(w2, h2, floor = '_') {
        api.fill(0, 0, w2, h2, 'V').fill(1, 1, w2 - 2, 1, 'W').fill(1, 2, w2 - 2, h2 - 3, floor);
        return api;
      },
      /** A passage two cells wide, from point to point, square to the map. */
      dig(pts, ch) {
        for (let k = 1; k < pts.length; k++) {
          const [[a, b], [c2, d2]] = [pts[k - 1], pts[k]];
          for (let y = Math.min(b, d2); y <= Math.max(b, d2) + 1; y++) for (let x = Math.min(a, c2); x <= Math.max(a, c2) + 1; x++) if (g[y] && g[y][x] === fill) g[y][x] = ch;
        }
        return api;
      },
      /** Give the rock a face, wherever there is floor in front of it. Do this last. */
      faces(ch) { for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) if (g[y][x] === fill && g[y + 1][x] !== fill && g[y + 1][x] !== ch) g[y][x] = ch; return api; },
      done() { return g.map((r) => r.join('')); },
    };
    return api;
  }

  // g: ground art, o: standing object, over: drawn above everyone.
  // The College's rope, in the UKaves. Bunt pulls it all in, and once he's been found it's put back for good.
  const ropeGone = (S) => !!S.flags.buntLost && !S.flags.buntFound;
  const legend = {
    '.': { g: 'grass' }, ',': { g: 'grass2' }, ':': { g: 'cobble' }, '=': { g: 'road' }, '#': { g: 'brick' },
    ';': { g: 'cobble2', solid: true, bump: 'redline' },
    '~': { g: 'water', solid: true }, 'b': { g: 'bridge' }, 'u': { g: 'bridge', solid: true, bump: 'bridge', alt: [{ flag: 'bridged', g: 'bridge', o: 'cargocar' }] },
    'T': { g: 'grass', o: 'tree', solid: true }, 't': { g: 'grass', o: 'bush', solid: true },
    'L': { g: 'cobble', o: 'lamp', solid: true },
    'X': { g: 'grass', over: 'rail', solid: true }, 'x': { g: 'road', over: 'rail' },
    'Z': { g: 'water', over: 'rail', solid: true }, 'Y': { g: 'grass', o: 'pylon', over: 'rail', solid: true },
    '1': { g: 'roof_drum', solid: true }, '2': { g: 'roof_store', solid: true }, '3': { g: 'roof_pink', solid: true },
    '4': { g: 'roof_mustard', solid: true }, '5': { g: 'roof_thatch', solid: true }, '6': { g: 'roof_faded', solid: true },
    'H': { g: 'wall', solid: true }, 'w': { g: 'wall_window', solid: true }, 'h': { g: 'wall_boarded', solid: true },
    'D': { g: 'door' }, 'd': { g: 'door', solid: true, bump: 'locked' },
    '[': { g: 'cobble', o: 'board', solid: true, use: 'board' }, ']': { g: 'cobble', solid: true, use: 'board' },
    'S': { g: 'cobble', o: 'sign', solid: true, use: 'sign' }, '$': { g: 'grass', o: 'sign', solid: true, use: 'sign' },
    'A': { g: 'cobble', o: 'stall', solid: true }, 'a': { g: 'cobble', solid: true },
    'B': { g: 'cobble', o: 'barrel', solid: true }, 'C': { g: 'cobble', o: 'crate', solid: true },
    'F': { g: 'grass', o: 'fence', solid: true },
    'f': { g: 'crops', solid: true }, 'g': { g: 'wheat', solid: true }, 'y': { g: 'grass', o: 'hay', solid: true },
    'G': { g: 'grass', o: 'squirreltree', solid: true, use: 'squirreltree' }, '%': { g: 'grass', solid: true, use: 'squirreltree' },
    ' ': { g: 'void', solid: true },
    '_': { g: 'floor' }, '-': { g: 'floor_broken' }, 'O': { g: 'hole', solid: true, use: 'swarm' },
    'W': { g: 'wallface', solid: true }, 'K': { g: 'wallshelf', solid: true }, 'V': { g: 'wallcap', solid: true },
    'c': { g: 'floor', o: 'counter', solid: true, counter: true }, 'o': { g: 'floor', o: 'table', solid: true },
    's': { g: 'floor', o: 'stool', solid: true }, 'k': { g: 'floor', o: 'barrel', solid: true },
    'q': { g: 'floor', o: 'crate', solid: true }, 'r': { g: 'rug' }, 'J': { g: 'floor', o: 'shelf', solid: true },
    'E': { g: 'floor', o: 'lectern', solid: true, use: 'chronicle' },
    'R': { g: 'floor', o: 'reservedtable', os: 'table', solid: true, use: 'finnegan_table' },
    'M': { g: 'floor_broken', o: 'bigmush', solid: true, use: 'swarm' }, 'm': { g: 'floor_broken', solid: true, use: 'swarm' },
    '*': { g: 'floor_broken', o: 'toadstools', solid: true, use: 'swarm', unless: 'swarmCleared' },
    'e': { g: 'mat' },
    // the goose job. `alt` takes over once its flag is set.
    // the piano, in the yard by the Well and then in the mess hall. It is two cells wide, and the first one draws it
    'Վ': { g: 'rlstreet', or: 'cobble2', o: 'pianosheet', os: 'crate', solid: true, use: 'yardpiano', alt: [{ flag: 'pianoUp', g: 'rlstreet', or: 'cobble2' }, { flag: 'pianoDone', g: 'rlstreet', or: 'cobble2', o: 'dustsheet', os: 'leafflat', flat: true }] },
    'Տ': { g: 'rlstreet', or: 'cobble2', solid: true, use: 'yardpiano', alt: [{ flag: 'pianoUp', g: 'rlstreet', or: 'cobble2' }, { flag: 'pianoDone', g: 'rlstreet', or: 'cobble2' }] },
    // The Red Lady's meadow; a mushroom by itself in the candy forest; and the warm patch of sand beside Ra
    'タ': { g: 'sand', or: 'road', solid: true, lit: 44, glow: '#8a5a20' }, 'チ': { g: 'candymoss', or: 'grass', o: 'palering', os: 'toadstools', solid: true, use: 'greyshroom' },
    'ツ': { g: 'slategrass', or: 'grass' }, 'テ': { g: 'slategrass2', or: 'road' }, 'ト': { g: 'slategrass', or: 'grass', o: 'slatestone', os: 'bush', solid: true }, 'ナ': { g: 'slategrass', or: 'grass', o: 'slatereeds', os: 'bush', solid: true },
    // Alistrassa's room, off the Dean's study: the sign, the rig and its drawer, the old desk, the new one, and the case files
    'ク': { g: 'wallface', o: 'notice', solid: true, use: 'karmicsign' }, 'ケ': { g: 'woodhall', or: 'floor', o: 'lensrig', os: 'workbench', solid: true, use: 'lensrig' },
    'コ': { g: 'woodhall', or: 'floor', o: 'lensdrawer', os: 'tallshelf', solid: true, use: 'lensdrawer' }, 'サ': { g: 'woodhall', or: 'floor', o: 'ledgerdesk', os: 'readtable', solid: true, use: 'olddesk' },
    'シ': { g: 'woodhall', or: 'floor', alt: [{ flag: 'deptDone', g: 'woodhall', or: 'floor', o: 'deptdesk', os: 'readtable', solid: true, use: 'newdesk' }, { flag: 'deptDesk', g: 'woodhall', or: 'floor', o: 'emptydesk', os: 'readtable', solid: true, use: 'newdesk' }] },
    'ス': { g: 'woodhall', or: 'floor', alt: [{ flag: 'deptDesk', g: 'woodhall', or: 'floor', solid: true, use: 'newdesk' }] }, 'セ': { g: 'woodhall', or: 'floor', o: 'casefiles', os: 'tallshelf', solid: true, use: 'casefiles' },
    // Ada's table in the reading room, and a bookcase in Abjuration with a gap behind it
    'カ': { g: 'wallshelf', solid: true, use: 'shelfgap' }, 'キ': { g: 'woodhall', or: 'floor', o: 'ledgerdesk', os: 'readtable', solid: true },
    // the pay office at the depot, and the staircase in the warehouse. It is three cells wide, and the first one draws it
    'イ': { g: 'floor', o: 'cratestair', os: 'crate', solid: true, use: 'cratestair' }, 'ウ': { g: 'floor', solid: true, use: 'cratestair' },
    'エ': { g: 'yard', or: 'cobble2', o: 'payclock', os: 'lectern', solid: true, use: 'payclock' }, 'オ': { g: 'yard', or: 'cobble2', solid: true, use: 'payclock' },
    'Ր': { g: 'woodhall', or: 'floor', alt: [{ flag: 'pianoGaps', g: 'woodhall', or: 'floor', o: 'pianogaps', os: 'crate', solid: true, use: 'messpiano' }, { flag: 'pianoDone', g: 'woodhall', or: 'floor', o: 'piano', os: 'crate', solid: true, use: 'messpiano' }] },
    'Ց': { g: 'woodhall', or: 'floor', alt: [{ flag: 'pianoDone', g: 'woodhall', or: 'floor', solid: true, use: 'messpiano' }] },
    // up the Restoration spire, and behind the curtain in the clinic
    'Ւ': { g: 'woodhall', or: 'floor', o: 'deandesk', os: 'readtable', solid: true, counter: true }, 'Փ': { g: 'woodhall', or: 'floor', solid: true, counter: true }, 'Ք': { g: 'woodhall', or: 'floor', o: 'fairydesk', os: 'visitordesk', solid: true, counter: true },
    'Օ': { g: 'door', solid: true, use: 'deandoor', alt: [{ flag: 'darthaOk', g: 'woodhall', or: 'floor' }] }, 'ア': { g: 'door', solid: true, use: 'karmicdoor' }, 'Ֆ': { g: 'woodhall', or: 'floor', o: 'snarfabed', os: 'bed', solid: true, use: 'snarfa' },
    'Q': { g: 'grass', o: 'rickgoose', solid: true, use: 'rick', alt: [{ flag: 'gooseGone', g: 'grass', o: 'rickdent', os: 'rick', solid: true, use: 'rick' }] },
    'j': { g: 'grass', solid: true, use: 'rick' },
    'N': { g: 'grass', o: 'nest', solid: true, use: 'nest', alt: [
      { flag: 'gooseHome', g: 'grass', o: 'nestgoose', solid: true, use: 'nest' }, { flag: 'eggSat', g: 'grass', o: 'nestgoose', solid: true, use: 'nest' },
      { flag: 'eggTaken', g: 'grass', o: 'nestempty', solid: true, use: 'nest' }] },
    'n': { g: 'grass', solid: true, use: 'nest' },
    'p': { g: 'grass', o: 'feathers', solid: true, use: 'carcass' }, 'v': { g: 'grass', solid: true, use: 'carcass' },
    'l': { g: 'grass', o: 'leafheap', solid: true, use: 'heaps', alt: [{ flag: 'gooseUp', g: 'grass', o: 'leafflat', solid: true, use: 'heaps' }] }, 'I': { g: 'grass', o: 'leafflat', solid: true, use: 'heaps' },
    'i': { g: 'grass', solid: true, use: 'heaps' },
    'P': { g: 'darkturf', solid: true, use: 'darkturf' }, 'z': { g: 'grass', o: 'reeds', solid: true },
    'U': { g: 'road', solid: true, bump: 'coast' },
    // the Red Line. `or` is what to draw until art.js has the first choice.
    'º': { g: 'cobble2' }, 'ρ': { g: 'rlstreet', or: 'cobble2' },
    'ς': { g: 'roof_rl1', or: 'roof_faded', solid: true }, 'υ': { g: 'roof_rl2', or: 'roof_pink', solid: true },
    'χ': { g: 'wall_shop', or: 'wall_window', solid: true }, 'α': { g: 'rlstreet', or: 'cobble2', o: 'awning_butcher', solid: true },
    'Δ': { g: 'door', solid: true, use: 'door' }, 'ζ': { g: 'rlstreet', or: 'cobble2', o: 'sign', solid: true, use: 'sign' },
    'ψ': { g: 'rlstreet', or: 'cobble2', o: 'sugarheap', solid: true, use: 'sugar' }, 'Ψ': { g: 'rlstreet', or: 'cobble2', o: 'lamp', solid: true },
    'φ': { g: 'rlstreet', or: 'cobble2', o: 'feasttable', solid: true, use: 'feast' }, 'Φ': { g: 'rlstreet', or: 'cobble2', solid: true, use: 'feast' },
    'ξ': { g: 'rlstreet', or: 'cobble2', o: 'well', solid: true, use: 'well' }, 'Ξ': { g: 'rlstreet', or: 'cobble2', solid: true, use: 'well' },
    'ω': { g: 'rlstreet', or: 'cobble2', o: 'handcart', solid: true }, 'Ω': { g: 'rlstreet', or: 'cobble2', solid: true },
    'β': { g: 'rlstreet', or: 'cobble2', o: 'bread', solid: true, counter: true }, 'κ': { g: 'rlstreet', or: 'cobble2', o: 'candles', solid: true, counter: true },
    'ε': { g: 'rlstreet', or: 'cobble2', o: 'crate', solid: true }, 'ν': { g: 'rlstreet', or: 'cobble2', o: 'barrel', solid: true },
    'ж': { g: 'rug', o: 'cat', solid: true, use: 'cat' }, 'э': { g: 'rlstreet', or: 'cobble2', o: 'crate', solid: true, use: 'lookout' },
    'ю': { g: 'floor', o: 'crate', solid: true, use: 'kitchens' }, 'п': { g: 'floor', o: 'printpress', os: 'crate', solid: true, use: 'press' },
    'я': { g: 'yard', or: 'cobble2' }, 'т': { g: 'track', or: 'road', solid: true, use: 'track' }, 'ф': { g: 'yard', or: 'cobble2', o: 'tallfence', solid: true, use: 'tallfence' },
    'ц': { g: 'track', or: 'road', o: 'cargocar', solid: true, use: 'cargocar' }, 'щ': { g: 'yard', or: 'cobble2', o: 'chains', solid: true },
    // Bramblebeard's table is a car. If you win it, the cloth comes off, and then it goes to be the bridge.
    'Ŵ': { g: 'yard', or: 'cobble2', o: 'tablecar', os: 'cargocar', solid: true, use: 'cartable', alt: [{ flag: 'tableGone', g: 'yard', or: 'cobble2' }, { flag: 'tableBare', g: 'yard', or: 'cobble2', o: 'yardcar', os: 'cargocar', solid: true, use: 'cartable' }] },
    'ŵ': { g: 'yard', or: 'cobble2', solid: true, use: 'cartable', alt: [{ flag: 'tableGone', g: 'yard', or: 'cobble2' }] },
    'й': { g: 'roof_ware', or: 'roof_faded', solid: true }, 'и': { g: 'wall_ware', or: 'wall_boarded', solid: true },
    'ы': { g: 'yard', or: 'cobble2', o: 'mugcrate', os: 'crate', solid: true, use: 'mug' }, 'б': { g: 'yard', or: 'cobble2', o: 'barrel', solid: true },
    'л': { g: 'yard', or: 'cobble2', o: 'lamp', solid: true }, 'д': { g: 'yard', or: 'cobble2', o: 'sign', solid: true, use: 'sign' },
    // the party's camp. Out of letters, so Greek from here on.
    'λ': { g: 'grass', o: 'campfire', solid: true, use: 'campfire' }, 'ι': { g: 'grass', o: 'log', solid: true },
    'Λ': { g: 'grass', o: 'tent', solid: true, use: 'tents' }, 'δ': { g: 'grass', solid: true, use: 'tents' },
    'π': { g: 'grass', o: 'packs', solid: true, use: 'packs' }, 'σ': { g: 'grass', o: 'squirrels', solid: true, use: 'squirrels' },
    'η': { g: 'grass', o: 'horse', solid: true, use: 'horse' }, 'θ': { g: 'grass', solid: true, use: 'horse' },
    'Η': { g: 'grass', o: 'horsescar', solid: true, use: 'horsescar' }, 'Θ': { g: 'grass', solid: true, use: 'horsescar' },
    'γ': { g: 'grass', o: 'goosesleep', solid: true, use: 'goosefriend' }, 'Γ': { g: 'grass', solid: true, use: 'goosefriend' },
    // the College, outside. Accented letters from here on.
    'ä': { g: 'quadstone', or: 'cobble' }, 'ö': { g: 'plug', or: 'cobble2', use: 'plugstone' }, 'ü': { g: 'quadstone', or: 'cobble', solid: true },
    'ï': { g: 'crater', or: 'road', solid: true, use: 'crater' }, 'î': { g: 'crater', or: 'road', o: 'fallenbeam', solid: true, use: 'crater' },
    'ê': { g: 'quadstone', or: 'cobble', o: 'bobsbones', solid: true, use: 'bobsbones' }, 'ò': { g: 'quadstone', or: 'cobble', o: 'archway' },
    'à': { g: 'roof_spire', or: 'roof_drum', solid: true }, 'è': { g: 'spirewall', or: 'wall', solid: true }, 'é': { g: 'spirewin', or: 'wall_window', solid: true },
    'ĺ': { g: 'quadstone', or: 'cobble', o: 'lamp', solid: true },
    'ì': { g: 'spiredoor', or: 'door', solid: true, use: 'sign' }, 'í': { g: 'spiredoor', or: 'door' },
    'ó': { g: 'quadstone', or: 'cobble', o: 'sign', solid: true, use: 'sign' }, 'ô': { g: 'road', o: 'sign', solid: true, use: 'sign' },
    // and inside. Things two cells wide have a second, empty cell after them.
    'ā': { g: 'woodhall', or: 'floor' }, 'ē': { g: 'carpet', or: 'rug' }, 'ī': { g: 'wallface', o: 'notice', solid: true, use: 'sign' }, 'ĩ': { g: 'wallface', o: 'notice', solid: true, use: 'sinkcard' },
    'ō': { g: 'carpet', or: 'rug', o: 'floatstone', solid: true, use: 'floatstone' }, 'č': { g: 'woodhall', or: 'floor', o: 'lectern', solid: true, use: 'portersbook' },
    'ū': { g: 'woodhall', or: 'floor', o: 'tallshelf', solid: true, use: 'shelves' }, 'ă': { g: 'woodhall', or: 'floor', o: 'ladder', solid: true }, 'ą': { g: 'woodhall', or: 'floor', o: 'flyingbook' },
    'ĕ': { g: 'woodhall', or: 'floor', o: 'visitordesk', solid: true, counter: true }, 'ĭ': { g: 'woodhall', or: 'floor', solid: true, counter: true },
    'ŏ': { g: 'woodhall', or: 'floor', o: 'readtable', solid: true }, 'ŭ': { g: 'woodhall', or: 'floor', solid: true }, 'ď': { g: 'woodhall', or: 'floor', o: 'stool', solid: true },
    'ħ': { g: 'woodhall', or: 'floor', o: 'counter', solid: true, counter: true }, 'ŀ': { g: 'woodhall', or: 'floor', o: 'crate', solid: true },
    'ę': { g: 'woodhall', or: 'floor', o: 'tubes', solid: true, use: 'tubes' }, 'į': { g: 'woodhall', or: 'floor', o: 'sortdesk', solid: true }, 'ų': { g: 'woodhall', or: 'floor', o: 'chitbasket', solid: true, use: 'chitbasket' },
    'ļ': { g: 'labfloor', or: 'floor' }, 'ľ': { g: 'labfloor', or: 'floor', solid: true, use: 'furnace' }, 'ł': { g: 'labfloor', or: 'floor', o: 'furnace', solid: true, use: 'furnace' },
    'ń': { g: 'labfloor', or: 'floor', o: 'cauldron', solid: true, use: 'cauldron' }, 'ň': { g: 'labfloor', or: 'floor', o: 'glassbox', solid: true, use: 'glassbox' }, 'ņ': { g: 'labfloor', or: 'floor', o: 'blackcurtain', solid: true, use: 'darkroom' },
    'ő': { g: 'labfloor', or: 'floor', o: 'dragoncrate', solid: true, use: 'dragoncrate', alt: [{ when: (S) => S.quests.dragon > 3, g: 'labfloor', or: 'floor', o: 'dragoncushion', os: 'dragoncrate', solid: true, use: 'dragoncrate' }] }, 'ø': { g: 'labfloor', or: 'floor', solid: true, use: 'dragoncrate' }, 'œ': { g: 'labfloor', or: 'floor', o: 'bowl', solid: true, use: 'bowl' },
    'ŕ': { g: 'labfloor', or: 'floor', o: 'crystalpile', solid: true, use: 'crystals' }, 'ř': { g: 'labfloor', or: 'floor', solid: true, use: 'crystals' },
    'ś': { g: 'labfloor', or: 'floor', o: 'readtable', solid: true }, 'š': { g: 'labfloor', or: 'floor', solid: true },
    'ş': { g: 'arenafloor', or: 'floor' }, 'ť': { g: 'arenafloor', or: 'floor', o: 'bleachers', solid: true }, 'ţ': { g: 'arenafloor', or: 'floor', o: 'couch', solid: true }, 'ŧ': { g: 'arenafloor', or: 'floor', solid: true }, 'ŝ': { g: 'arenafloor', or: 'floor', o: 'crate', solid: true },
    // the railway. Capital accented letters from here on.
    'Á': { g: 'stationfloor', or: 'cobble' }, 'Í': { g: 'platform', or: 'cobble2' }, 'É': { g: 'track', or: 'road', solid: true, use: 'rails' },
    'Ü': { g: 'wall_station', or: 'spirewall', solid: true }, 'Ö': { g: 'stationglass', or: 'spirewin', solid: true },
    'Ó': { g: 'stationfloor', or: 'cobble', o: 'departures', solid: true, use: 'departures', alt: [{ flag: 'netEnd', g: 'stationfloor', or: 'cobble', o: 'departuresall', os: 'departures', solid: true, use: 'departures' }] }, 'Ú': { g: 'stationfloor', or: 'cobble', solid: true, use: 'departures' },
    'È': { g: 'stationfloor', or: 'cobble', o: 'pigeonholes', solid: true, use: 'deadletters' }, 'Ë': { g: 'stationfloor', or: 'cobble', solid: true, use: 'deadletters' },
    'Ì': { g: 'stationfloor', or: 'cobble', o: 'counter', solid: true, counter: true }, 'À': { g: 'stationfloor', or: 'cobble', o: 'bench', solid: true },
    'Ù': { g: 'stationfloor', or: 'cobble', o: 'lamp', solid: true }, 'Û': { g: 'platform', or: 'cobble2', o: 'crate', solid: true }, 'Ò': { g: 'platform', or: 'cobble2', o: 'luggage', solid: true },
    'Ô': { g: 'platform', or: 'cobble2', o: 'sign', solid: true, use: 'sign' }, 'Ç': { g: 'stationfloor', or: 'cobble', o: 'sign', solid: true, use: 'sign' },
    'Â': { g: 'track', or: 'road', o: 'cargocar', solid: true, use: 'westline' }, 'Ê': { g: 'track', or: 'road', o: 'cargocar', solid: true, use: 'northline' }, 'Î': { g: 'track', or: 'road', o: 'coach', solid: true, use: 'seasideline' },
    'Ą': { g: 'track', or: 'road', o: 'cabbagecar', solid: true, use: 'westhome' }, 'Ę': { g: 'track', or: 'road', o: 'onioncar', solid: true, use: 'northhome' },
    // the candy forest, and Seaside. Capital Cyrillic from here on. `os` stands in for an object that art.js does not have yet, as `or` does for ground.
    'А': { g: 'candymoss', or: 'grass' }, 'Б': { g: 'candymoss2', or: 'grass2' }, 'В': { g: 'syrup', or: 'water', solid: true, use: 'syrup' },
    'Г': { g: 'candymoss', or: 'grass', o: 'candytree', os: 'tree', solid: true }, 'Д': { g: 'candymoss', or: 'grass', o: 'candytree2', os: 'tree', solid: true }, 'Е': { g: 'candymoss', or: 'grass', o: 'candybush', os: 'bush', solid: true },
    'Ж': { g: 'candymoss', or: 'grass', o: 'candyhedge', os: 'bush', solid: true, use: 'candyhedge' }, 'З': { g: 'candymoss', or: 'grass', o: 'candyhedge', os: 'bush', solid: true, use: 'candyhedge', alt: [{ flag: 'patchOpen', g: 'candymoss', or: 'grass' }] },
    'И': { g: 'candymoss', or: 'grass', o: 'sourtree', os: 'tree', solid: true, use: 'sourtree' }, 'Й': { g: 'candymoss', or: 'grass', o: 'sweettree', os: 'tree', solid: true, use: 'sweettree' }, 'К': { g: 'candymoss', or: 'grass', o: 'minttree', os: 'tree', solid: true, use: 'minttree' },
    'Л': { g: 'candymoss', or: 'grass', o: 'salttree', os: 'tree', solid: true, use: 'salttree' }, 'М': { g: 'candymoss', or: 'grass', o: 'buttertree', os: 'tree', solid: true, use: 'buttertree' },
    'Н': { g: 'candymoss', or: 'grass', o: 'pails', os: 'barrel', solid: true, use: 'pails' }, 'О': { g: 'candymoss', or: 'grass', o: 'stump', os: 'log', solid: true, use: 'stump', alt: [{ flag: 'tansyKnows', g: 'candymoss', or: 'grass', o: 'stumpbare', os: 'log', solid: true, use: 'stump' }] },
    'П': { g: 'candymoss', or: 'grass', o: 'sourpatch', os: 'toadstools', solid: true, use: 'patch', alt: [{ flag: 'patchPulled', g: 'candymoss', or: 'grass', o: 'patchbare', os: 'leafflat', solid: true, use: 'patch' }] },
    'Р': { g: 'candymoss', or: 'grass', o: 'sign', solid: true, use: 'sign' },
    'С': { g: 'sea', or: 'water', solid: true }, 'Т': { g: 'sand', or: 'road' }, 'У': { g: 'quay', or: 'cobble2' }, 'Ф': { g: 'jetty', or: 'bridge' },
    'Х': { g: 'sea', or: 'water', o: 'netfloats', os: 'whaleback', solid: true, alt: [{ flag: 'netEnd', g: 'sea', or: 'water', solid: true }, { when: (S) => S.quests.nets >= 3, g: 'sea', or: 'water', o: 'whaleback', solid: true }] }, 'Ц': { g: 'sea', or: 'water', o: 'rowboat', os: 'crate', solid: true, use: 'rowboat' },
    'Ч': { g: 'quay', or: 'cobble2', o: 'beacon', os: 'lamp', solid: true, use: 'beacon' }, 'Ш': { g: 'quay', or: 'cobble2', o: 'lobsterpots', os: 'crate', solid: true }, 'Щ': { g: 'quay', or: 'cobble2', o: 'sandbarrels', os: 'barrel', solid: true, use: 'sandbarrels' },
    'Ъ': { g: 'sand', or: 'road', o: 'icecart', os: 'handcart', solid: true, use: 'icecart' }, 'Ы': { g: 'sand', or: 'road', o: 'deckchair', os: 'stool', solid: true, use: 'deckchair' }, 'Ь': { g: 'sand', or: 'road', o: 'bathingcart', os: 'crate', solid: true, use: 'bathingcart' },
    'Э': { g: 'track', or: 'road', o: 'trolley', os: 'cargocar', solid: true, use: 'trolley', alt: [{ flag: 'netEnd', g: 'track', or: 'road', o: 'coach', os: 'cargocar', solid: true, use: 'seasidehome' }] },
    'Ю': { g: 'track', or: 'road', o: 'bufferrope', os: 'crate', solid: true, use: 'buffer', alt: [{ flag: 'netEnd', g: 'track', or: 'road', o: 'buffer', os: 'crate', solid: true, use: 'buffer' }] },
    'Я': { g: 'quay', or: 'cobble2', o: 'fishrack', os: 'bread', solid: true, use: 'fishrack' }, 'в': { g: 'quay', or: 'cobble2', o: 'bollard', os: 'barrel', solid: true, use: 'bollard', alt: [{ flag: 'netEnd', g: 'quay', or: 'cobble2', o: 'bollardlean', os: 'barrel', solid: true, use: 'bollard' }] }, 'г': { g: 'quay', or: 'cobble2', o: 'sign', solid: true, use: 'sign' }, 'з': { g: 'sand', or: 'road', o: 'sign', solid: true, use: 'sign' },
    'к': { g: 'track', or: 'road', o: 'cargocar', solid: true, use: 'eastline' },
    'м': { g: 'water', solid: true, alt: [{ flag: 'eggSat', g: 'water', solid: true }, { flag: 'gooseUp', g: 'water', o: 'gooseswim', os: 'goosesleep', solid: true }] },
    'ㇰ': { g: 'platform', or: 'cobble2', o: 'turnipheap', os: 'crate', solid: true },
    'Ć': { g: 'cabbages', or: 'crops', solid: true }, 'Č': { g: 'onions', or: 'crops', solid: true },
    'Ň': { g: 'grass', o: 'meetingbell', solid: true, use: 'meetingbell', alt: [{ when: (S) => S.clock % 24 >= 20.5 || S.clock % 24 < 6.5, g: 'grass', o: 'bellpost', os: 'meetingbell', solid: true, use: 'bellpost' }] }, 'Ś': { g: 'platform', or: 'cobble2', o: 'scales', solid: true, use: 'scales' },
    'Ř': { g: 'grass', o: 'onionrack', solid: true, use: 'onionrack' }, 'Š': { g: 'grass', o: 'postbox', solid: true, use: 'postbox' }, 'Ď': { g: 'grass', o: 'cabbageheap', solid: true },
    'ž': { g: 'woodhall', or: 'floor', o: 'bed', solid: true }, 'ź': { g: 'woodhall', or: 'floor', o: 'bedcurtain', solid: true, use: 'bedcurtain' }, 'ż': { g: 'woodhall', or: 'floor', o: 'medshelf', solid: true, use: 'medshelf' },
    // under the City. Georgian from here on. `lit` is how far a thing lights the dark, in pixels.
    'ა': { g: 'caverock', or: 'wallcap', solid: true }, 'ბ': { g: 'cavefloor', or: 'yard' }, 'გ': { g: 'caveface', or: 'wallface', solid: true }, 'დ': { g: 'cavepool', or: 'water', solid: true },
    'ე': { g: 'sewercap', or: 'wallcap', solid: true }, 'ვ': { g: 'sewerface', or: 'wallface', solid: true }, 'ზ': { g: 'sewerfloor', or: 'labfloor' }, 'თ': { g: 'sewerwater', or: 'water', solid: true },
    'ი': { g: 'sewerwater', or: 'water', solid: true, alt: [{ flag: 'sluice', g: 'sewerbed', or: 'yard' }] }, 'კ': { g: 'sewerbed', or: 'yard', alt: [{ flag: 'sluice', g: 'sewerwater', or: 'water', solid: true }] },
    'ლ': { g: 'cliffface', or: 'wallcap', solid: true }, 'მ': { g: 'cavefloor', or: 'yard', o: 'cavemouth', os: 'archway' },
    'ნ': { g: 'cavefloor', or: 'yard', o: 'ropelamp', os: 'lamp', solid: true, lit: 74 }, 'ო': { g: 'cavefloor', or: 'yard', o: 'ropecoil', os: 'barrel', solid: true, use: 'ropecoil', alt: [{ when: (S) => S.flags.buntLost && !S.flags.buntFound, g: 'cavefloor', or: 'yard', o: 'cleanpatch', os: 'leafflat', flat: true, solid: true, use: 'ropecoil' }] },
    'პ': { g: 'cavefloor', or: 'yard', o: 'trestle', os: 'readtable', solid: true, use: 'trestle', alt: [{ when: (S) => S.quests.rope >= 6 && S.flags.ropeEnd !== 'open' && Math.floor(S.clock / 24) > S.flags.ropeDay, g: 'cavefloor', or: 'yard', o: 'trestlebare', os: 'readtable', solid: true, use: 'trestle' }] }, 'ჟ': { g: 'cavefloor', or: 'yard', solid: true, use: 'trestle' }, 'რ': { g: 'cavefloor', or: 'yard', o: 'spoil', os: 'crate', solid: true, use: 'spoil' },
    'ს': { g: 'cavefloor', or: 'yard', o: 'stalagmite', os: 'bush', solid: true }, 'ტ': { g: 'cavefloor', or: 'yard', o: 'glowshrooms', os: 'toadstools', solid: true, use: 'blueroom', lit: 44, glow: '#406080' },
    'უ': { g: 'cavefloor', or: 'yard', o: 'wetstair', os: 'crate', solid: true, use: 'longstair' }, 'ფ': { g: 'cavefloor', or: 'yard', solid: true, use: 'longstair' },
    'ქ': { g: 'cavefloor', or: 'yard', o: 'waypost', os: 'lectern', solid: true, use: 'waypost' }, 'ღ': { g: 'cavefloor', or: 'yard', o: 'floorcrack', os: 'feathers', solid: true, use: 'floorcrack', lit: 26 }, 'ყ': { g: 'cavefloor', or: 'yard', solid: true, use: 'floorcrack' },
    'შ': { g: 'sewerfloor', or: 'labfloor', o: 'ladderup', os: 'ladder', solid: true, use: 'ladderup', lit: 58 }, 'ჩ': { g: 'sewerfloor', or: 'labfloor', o: 'sluicewheel', os: 'barrel', solid: true, use: 'sluice' },
    'ც': { g: 'sewerfloor', or: 'labfloor', o: 'sluicewheelstuck', os: 'sugarheap', solid: true, use: 'sluice2', alt: [{ flag: 'clogGone', g: 'sewerfloor', or: 'labfloor', o: 'sluicewheel', os: 'barrel', solid: true, use: 'sluice2' }] },
    'ძ': { g: 'sewerface', or: 'wallface', o: 'drainpipe', os: 'notice', solid: true, use: 'drainpipe' }, 'წ': { g: 'sewerfloor', or: 'labfloor', o: 'sewergate', os: 'chains', solid: true, use: 'sumpgate', alt: [{ flag: 'gateOpen', g: 'sewerfloor', or: 'labfloor' }] },
    'ჺ': { g: 'cavefloor', or: 'yard', o: 'sewergate', os: 'chains', solid: true, use: 'sumpgate', alt: [{ flag: 'gateOpen', g: 'cavefloor', or: 'yard' }] },
    'ჭ': { g: 'sewerfloor', or: 'labfloor', o: 'lostshelf', os: 'crystalpile', solid: true, use: 'lostshelf' }, 'ხ': { g: 'sewerfloor', or: 'labfloor', solid: true, use: 'lostshelf' },
    'ჯ': { g: 'sewerfloor', or: 'labfloor', o: 'stove', os: 'furnace', solid: true, use: 'stove', lit: 78 }, 'ჰ': { g: 'sewerfloor', or: 'labfloor', o: 'armchair', os: 'stool', solid: true, use: 'armchair', alt: [{ when: (S) => S.flags.washEnd === 'down', g: 'sewerfloor', or: 'labfloor', o: 'armchairnew', os: 'stool', solid: true, use: 'armchair' }] },
    'ჱ': { g: 'sewerfloor', or: 'labfloor', o: 'strawbox', os: 'crate', solid: true, use: 'tortoisebox', alt: [{ flag: 'boxGone', g: 'sewerfloor', or: 'labfloor' }, { when: (S) => S.quests.washed >= 3, g: 'sewerfloor', or: 'labfloor', o: 'tortoisebox', os: 'crate', solid: true, use: 'tortoisebox' }] },
    'ჲ': { g: 'cobble', o: 'grate', os: 'leafflat', solid: true, use: 'tannergrate' }, 'ჳ': { g: 'grass', o: 'mugstall', os: 'stall', solid: true, counter: true }, 'ჴ': { g: 'grass', solid: true, counter: true },
    'ჵ': { g: 'woodhall', or: 'floor', over: 'hanglamps' }, 'ჶ': { g: 'woodhall', or: 'floor', o: 'potplant', os: 'toadstools', solid: true, use: 'potplant' },
    'ჹ': { g: 'cavefloor', or: 'yard', solid: true, use: 'deepdown' }, 'ჼ': { g: 'grass', o: 'tent', solid: true }, 'ჿ': { g: 'grass', solid: true },
    // Ellis's shop. Armenian from here on.
    'Ա': { g: 'specwall', or: 'wallshelf', solid: true, use: 'specwall' }, 'Բ': { g: 'wallface', o: 'eyechart', os: 'notice', solid: true, use: 'eyechart' },
    'Գ': { g: 'floor', o: 'lenswheel', os: 'barrel', solid: true, use: 'lenswheel' }, 'Դ': { g: 'floor', solid: true, use: 'lenswheel' },
    'Ե': { g: 'floor', o: 'lenstray', os: 'table', solid: true, use: 'lenstray' }, 'Զ': { g: 'floor', solid: true, use: 'lenstray' },
    'Է': { g: 'floor', o: 'lowstool', os: 'stool', solid: true, use: 'lowstool' },
    // Abjuration, and the library over it. More Armenian. `flat` is for something on the floor that people stand on top of.
    'Ը': { g: 'carpet', or: 'rug', o: 'velvetcouch', os: 'couch', solid: true, use: 'velvetcouch' }, 'Թ': { g: 'carpet', or: 'rug', solid: true, use: 'velvetcouch' },
    'Ժ': { g: 'woodhall', or: 'floor', o: 'runecouch', os: 'couch', solid: true, use: 'runecouch' }, 'Ի': { g: 'woodhall', or: 'floor', solid: true, use: 'runecouch' },
    'Լ': { g: 'woodhall', or: 'floor', o: 'hearth', os: 'stove', solid: true, use: 'hearth' }, 'Խ': { g: 'woodhall', or: 'floor', solid: true, use: 'hearth' },
    'Ծ': { g: 'woodhall', or: 'floor', o: 'writingdesk', os: 'readtable', solid: true, counter: true }, 'Կ': { g: 'woodhall', or: 'floor', solid: true, counter: true },
    'Հ': { g: 'woodhall', or: 'floor', o: 'crumpled', os: 'leafflat', flat: true }, 'Ձ': { g: 'wallface', o: 'seminarboard', os: 'notice', solid: true, use: 'seminar' },
    'Ղ': { g: 'woodhall', or: 'floor', o: 'clerkdesk', os: 'visitordesk', solid: true, use: 'clerksdesk' }, 'Ճ': { g: 'woodhall', or: 'floor', solid: true, use: 'clerksdesk' },
    'Մ': { g: 'woodhall', or: 'floor', o: 'mopbucket', os: 'barrel', solid: true, use: 'mopbucket' }, 'Յ': { g: 'carpet', or: 'rug', o: 'sign', solid: true, use: 'sign' },
    'Ն': { g: 'woodhall', or: 'floor', o: 'runelamp', os: 'lamp', solid: true, use: 'landinglamp', alt: [{ flag: 'landingLit', g: 'woodhall', or: 'floor', o: 'runelamplit', os: 'lamp', solid: true, use: 'landinglamp', lit: 68, glow: '#5a90d8' }] },
    'Շ': { g: 'woodhall', or: 'floor', o: 'runelamp', os: 'lamp', solid: true, use: 'farlamp', alt: [{ flag: 'stacksLit', g: 'woodhall', or: 'floor', o: 'runelamplit', os: 'lamp', solid: true, use: 'farlamp' }] },
    'Ո': { g: 'woodhall', or: 'floor', o: 'saltline', os: 'feathers', flat: true, use: 'saltline', alt: [{ flag: 'warded', g: 'woodhall', or: 'floor', o: 'wardline', os: 'leafflat', flat: true, use: 'saltline' }, { flag: 'saltGone', g: 'woodhall', or: 'floor', use: 'saltline' }] },
    'Չ': { g: 'woodhall', or: 'floor', o: 'saltgap', os: 'feathers', flat: true, use: 'saltline', alt: [{ flag: 'warded', g: 'woodhall', or: 'floor', o: 'wardline', os: 'leafflat', flat: true, use: 'saltline' }, { flag: 'saltGone', g: 'woodhall', or: 'floor', use: 'saltline' }] },
    'Պ': { g: 'floor_broken', o: 'floorshroom', os: 'bigmush', solid: true, use: 'floorshroom', alt: [{ flag: 'shroomStay', g: 'woodhall', or: 'floor', o: 'shroomhome', os: 'floorshroom', solid: true, use: 'floorshroom' }, { flag: 'shroomGone', g: 'woodhall', or: 'floor' }, { flag: 'shroomOut', g: 'floor_broken', solid: true, use: 'floorshroom' }] },
    'Ջ': { g: 'floor_broken', solid: true, use: 'floorshroom', alt: [{ flag: 'shroomStay', g: 'woodhall', or: 'floor', solid: true, use: 'floorshroom' }, { flag: 'shroomGone', g: 'woodhall', or: 'floor' }] },
    'Ռ': { g: 'woodhall', or: 'floor', o: 'tallshelf', solid: true, use: 'stackshelf' }, 'Ս': { g: 'woodhall', or: 'floor', o: 'acornshelf', os: 'tallshelf', solid: true, use: 'acornshelf' },
    'ć': { g: 'woodhall', or: 'floor', o: 'messtable', solid: true }, 'ĉ': { g: 'woodhall', or: 'floor', o: 'teapot', solid: true, use: 'teapot', alt: [{ when: (S) => S.quests.pot > 3, g: 'woodhall', or: 'floor', o: 'teapotcosy', os: 'teapot', solid: true, use: 'teapot' }] }, 'ċ': { g: 'woodhall', or: 'floor', o: 'shortbread', solid: true, use: 'shortbread' },
    // Things that somebody talks about. Cherokee from here on.
    'Ꭰ': { g: 'road', o: 'chairaway', os: 'stool', solid: true, use: 'crater' }, 'Ꭱ': { g: 'woodhall', or: 'floor', o: 'hookwall', os: 'tubes', solid: true, use: 'hookwall' },
    'Ꭲ': { g: 'woodhall', or: 'floor', o: 'sink', os: 'barrel', solid: true, use: 'sinkcard' }, 'Ꭳ': { g: 'woodhall', or: 'floor', solid: true, use: 'sinkcard' },
    'Ꭴ': { g: 'woodhall', or: 'floor', o: 'oldchair', os: 'stool', solid: true, alt: [{ flag: 'deptChair', g: 'woodhall', or: 'floor' }] },
    'Ꭵ': { g: 'woodhall', or: 'floor', o: 'messtablebook', solid: true, alt: [{ when: (S) => S.flags['book:keel'] === 'back', g: 'woodhall', or: 'floor', o: 'messtable', solid: true }] },
    'Ꭶ': { g: 'woodhall', or: 'floor', o: 'piletable', os: 'readtable', solid: true, use: 'sedgepile' }, 'Ꭷ': { g: 'woodhall', or: 'floor', o: 'onetube', os: 'barrel', solid: true, use: 'onetube' }, 'Ꭸ': { g: 'woodhall', or: 'floor', o: 'oddcrate', os: 'crate', solid: true, use: 'oddcrate' },
    'Ꭹ': { g: 'labfloor', or: 'floor', o: 'curtaincard', os: 'blackcurtain', solid: true, use: 'darkroom' }, 'Ꭺ': { g: 'woodhall', or: 'floor', o: 'fern', os: 'potplant', solid: true, use: 'fern' }, 'Ꭻ': { g: 'bridge', o: 'cargocar' },
    'Ꭼ': { g: 'grass', o: 'cliphedge', os: 'bush', solid: true, use: 'cliphedge' }, 'Ꮀ': { g: 'grass', o: 'hedgeladder', os: 'bush', solid: true, use: 'cliphedge' }, 'Ꮁ': { g: 'cobble', o: 'leanladder', os: 'ladder', solid: true, use: 'lampladder' },
    'Ꮂ': { g: 'cobble', o: 'stallsquash', os: 'stall', solid: true, alt: [{ when: (S) => S.clock % 24 >= 20.5 || S.clock % 24 < 6.5, g: 'cobble', o: 'stallshut', os: 'stall', solid: true }] },
    'Ꮃ': { g: 'grass', alt: [{ when: (S, wx) => wx && wx.kind === 'snow' && wx.amount > 0.3, g: 'grass', o: 'snowman', solid: true, use: 'snowman' }] },
    'Ꮄ': { g: 'floor', o: 'hearthplain', os: 'stove', solid: true, use: 'drumfire', lit: 60 }, 'Ꮅ': { g: 'floor', solid: true, use: 'drumfire' }, 'Ꮆ': { g: 'wallface', o: 'leanshelf', solid: true, use: 'leanshelf' }, 'Ꮇ': { g: 'floor', over: 'lowbeam' }, 'Ꮈ': { g: 'floor', over: 'lowlamp' },
    'Ꮉ': { g: 'grass', o: 'oldchair', os: 'stool', solid: true }, 'Ꮊ': { g: 'floor', o: 'bench', os: 'stool', solid: true }, 'Ꮋ': { g: 'floor', o: 'buckets', os: 'barrel', solid: true, use: 'buckets' }, 'Ꮌ': { g: 'floor', solid: true, use: 'buckets' },
    'Ꮍ': { g: 'grass', o: 'hoofprints', os: 'leafflat', flat: true }, 'Ꮎ': { g: 'road', o: 'hoofprints', os: 'leafflat', flat: true }, 'Ꮏ': { g: 'grass', alt: [{ flag: 'gooseDriven', g: 'grass', o: 'gooseprints', os: 'leafflat', flat: true }] },
    'Ꮐ': { g: 'floor', o: 'shelfbare', os: 'shelf', solid: true, use: 'warshelf' }, 'Ꮑ': { g: 'platform', or: 'cobble2', o: 'ropeheap', os: 'crate', solid: true, use: 'ropeheap', alt: [{ flag: 'wrenUp', g: 'platform', or: 'cobble2' }] },
    'Ꮒ': { g: 'track', or: 'road', o: 'trolley', os: 'cargocar', solid: true, use: 'stationtrolley' }, 'Ꮓ': { g: 'wall_station', o: 'councilslot', os: 'wallshelf', solid: true, use: 'councilslot' },
    'Ꮔ': { g: 'rlstreet', or: 'cobble2', o: 'diner1', os: 'stool', solid: true, use: 'feast' }, 'Ꮕ': { g: 'rlstreet', or: 'cobble2', o: 'diner2', os: 'stool', solid: true, use: 'feast' }, // the neighbours who can't stand each other
    'Ꮖ': { g: 'track', or: 'road', o: 'cabbagehalf', os: 'cabbagecar', solid: true, use: 'westhalf', alt: [{ flag: 'westWork', g: 'track', or: 'road', o: 'cabbagecar', solid: true, use: 'westhome' }] },
    'Ꮗ': { g: 'road', o: 'bigfeather', os: 'leafflat', flat: true, alt: [{ flag: 'gooseGone', g: 'road' }] },
    'Ꮘ': { g: 'cobble2', over: 'washing1' }, 'Ꮙ': { g: 'cobble2', over: 'washing2' }, 'Ꮚ': { g: 'wall', solid: true, alt: [{ when: (S) => S.flags.mapEnd === 'library', g: 'wall', o: 'mapposter', os: 'wallshelf', solid: true, use: 'mapposter' }] },
    'Ꮛ': { g: 'cobble', o: 'gatepost', os: 'lamp', solid: true }, 'Ꮜ': { g: 'rug', o: 'dontable', os: 'table', solid: true }, 'Ꮝ': { g: 'rug', o: 'donchair', os: 'stool', solid: true }, 'Ꮞ': { g: 'floor', o: 'gunstand', os: 'barrel', solid: true, use: 'gunstand' },
    'Ꮟ': { g: 'floor', o: 'sidetable', os: 'table', solid: true }, 'Ꮠ': { g: 'floor', o: 'hearthplain', os: 'stove', solid: true, lit: 60 }, 'Ꮡ': { g: 'floor', solid: true }, 'Ꮢ': { g: 'floor', o: 'stove', os: 'furnace', solid: true, lit: 50 },
    'Ꮣ': { g: 'wallface', o: 'meatrail', os: 'wallshelf', solid: true }, 'Ꮤ': { g: 'floor', o: 'counter', over: 'meatparcels', solid: true, counter: true }, 'Ꮥ': { g: 'floor', o: 'crate', over: 'warmcrack', solid: true, use: 'kitchens' },
    'Ꮦ': { g: 'jetty', or: 'bridge', o: 'fogbell', os: 'lamp', solid: true, use: 'fogbell' }, 'Ꮧ': { g: 'track', or: 'road', solid: true, use: 'rails', alt: [{ when: (S) => S.flags.netEnd && S.flags.wrenUp && !S.flags.wrenBack, g: 'track', or: 'road', o: 'trolley', os: 'cargocar', solid: true, use: 'wrentrolley' }] },
    'Ꮨ': { g: 'cavefloor', or: 'yard', o: 'ropeacross', os: 'leafflat', flat: true, alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard' }] }, 'Ꮩ': { g: 'cavefloor', or: 'yard', o: 'ropebend', os: 'leafflat', flat: true, alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard' }] }, 'Ꮪ': { g: 'cavefloor', or: 'yard', o: 'ropeup', os: 'leafflat', flat: true, alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard' }] },
    'Ꮲ': { g: 'cavefloor', or: 'yard', o: 'ropeleftdown', os: 'leafflat', flat: true, alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard' }] }, 'Ꮳ': { g: 'cavefloor', or: 'yard', o: 'ropedownright', os: 'leafflat', flat: true, alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard' }] }, 'Ꮴ': { g: 'cavefloor', or: 'yard', o: 'ropeleftup', os: 'leafflat', flat: true, alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard' }] },
    'Ꮵ': { g: 'cavefloor', or: 'yard', o: 'deepholerope', os: 'water', solid: true, use: 'deepdown', lit: 52, glow: '#a03848', alt: [{ when: ropeGone, g: 'cavefloor', or: 'yard', o: 'deephole', os: 'water', solid: true, use: 'deepdown', lit: 52, glow: '#a03848' }] }, 'Ꮶ': { g: 'cavefloor', or: 'yard', o: 'deepboard', os: 'notice', solid: true, use: 'deepdown' },
    'Ꮫ': { g: 'cavefloor', or: 'yard', o: 'sitstone', os: 'stool', solid: true, use: 'sitstone' }, 'Ꮬ': { g: 'sewerfloor', or: 'labfloor', alt: [{ when: (S) => S.flags.washEnd === 'down', g: 'sewerfloor', or: 'labfloor', o: 'oldchair', os: 'stool', solid: true, use: 'secondchair' }] },
    'Ꮭ': { g: 'yard', or: 'cobble2', o: 'complaints', os: 'barrel', solid: true, use: 'complaints' }, 'Ꮮ': { g: 'yard', or: 'cobble2', o: 'pointslever', os: 'barrel', solid: true, use: 'pointslever' }, 'Ꮯ': { g: 'track', or: 'road', o: 'chaincar', os: 'cargocar', solid: true, use: 'chaincar' },
    'Ꮰ': { g: 'cobble', alt: [{ when: (S, wx) => wx && wx.kind === 'snow' && wx.amount > 0.3, g: 'cobble', o: 'snowtortoise', solid: true, use: 'snowtortoise' }] },
    'Ꮱ': { g: 'grass', o: 'bookdown', os: 'leafflat', flat: true }, // ASPECTUAL HARMONICS, on the ninth chapter
  };

  const maps = {};

  // The square is laid out for the game. Its bearings follow the vault and
  // the Cartographer: river to the west, the station to the north, the Red Line to the south,
  // the Hamlet road leaving north-west, and the Forest road leaving east.
  maps.square = {
    name: 'New Squishnesta', sub: 'The town square', outdoor: true, fog: 'redline',
    place: ['city', 'board'], music: 'city', amb: 'square',
    rows: mk(36, 28, '.')
      .fill(0, 0, 3, 28, '~')
      .fill(8, 5, 21, 12, ':')
      .many(',', [[4, 5], [5, 9], [30, 4], [32, 8], [31, 10], [4, 18], [22, 18], [24, 19], [6, 21], [21, 22], [33, 2], [30, 17], [33, 19], [27, 22], [35, 9]])
      .many('T', [[4, 0], [10, 0], [11, 0], [14, 0], [18, 0], [24, 0], [27, 0], [28, 0], [32, 0], [34, 0], [35, 0],
        [4, 3], [3, 8], [4, 16], [3, 20], [5, 22], [31, 3], [34, 5], [30, 7], [33, 10], [25, 21], [23, 20], [33, 21], [28, 20], [35, 18]])
      .many('t', [[9, 3], [10, 4], [30, 10], [32, 14], [11, 17], [19, 17], [22, 17], [6, 16], [30, 21], [26, 18]])
      .fill(0, 1, 3, 1, 'Z').fill(3, 1, 33, 1, 'X')
      .many('Y', [[10, 1], [18, 1], [26, 1], [34, 1]])
      .fill(6, 0, 2, 13, '=').put(6, 1, 'x').put(7, 1, 'x')
      .fill(20, 0, 2, 7, '=').put(20, 1, 'x').put(21, 1, 'x') // Station Road, north between the Drum and the store
      .fill(29, 12, 7, 2, '=').put(29, 11, '$')
      .fill(3, 12, 3, 1, '=').fill(0, 12, 3, 1, 'b').put(0, 12, 'u')
      .house(12, 2, 8, 3, '1', { door: 3, windows: [1, 5, 6] })
      .house(22, 3, 7, 2, '2', { door: 3, windows: [1, 5] })
      .put(13, 7, 'S').put(22, 7, 'S').put(27, 7, 'S').put(5, 5, '$').put(4, 11, '$')
      .put(17, 11, '[').put(18, 11, ']')
      .many('L', [[9, 7], [27, 9], [9, 15], [27, 15]])
      .put(26, 11, 'A').put(27, 11, 'a').put(22, 14, 'A').put(23, 14, 'a').put(11, 15, 'A').put(12, 15, 'a')
      .many('B', [[9, 6], [28, 10], [8, 15]]).many('C', [[10, 6], [24, 14], [10, 15]])
      .house(8, 18, 5, 2, '3', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(15, 18, 6, 2, '4', { door: 3, windows: [1, 5] }).put(22, 21, '$').put(12, 17, '$')
      // The Red Line is at the bottom: a road between the two houses, then the red brick, which is a road as well, and goes all the way round it.
      .fill(13, 17, 2, 6, '=').fill(3, 23, 33, 2, '#').fill(3, 25, 33, 3, ';')
      .house(6, 25, 6, 1, '6', { door: 2, doorCh: 'd', windows: [3, 5], win: 'h' }).house(17, 25, 7, 1, '6', { door: 4, doorCh: 'd', windows: [1, 5], win: 'h' }).house(27, 25, 6, 1, '6', { door: 1, doorCh: 'd', windows: [3], win: 'h' })
      .fill(13, 25, 2, 3, 'º')
      .put(26, 11, 'Ꮂ').put(8, 7, 'Ꮁ').put(11, 22, 'Ꮃ')
      .done(),
    warps: {
      '6,0': { to: 'road', x: 42, y: 12, dir: 2, travel: 'You walk out along the Hamlet road.' },
      '7,0': { to: 'road', x: 42, y: 13, dir: 2, travel: 'You walk out along the Hamlet road.' },
      '0,12': { to: 'quad', x: 44, y: 29, dir: 2, travel: 'You climb down into the stone train car, walk across it, and climb out on the other side. It makes a good bridge.' },
      '20,0': { to: 'station', x: 21, y: 21, dir: 3, travel: 'You go up Station Road, and all the way to the north end of town.' },
      '21,0': { to: 'station', x: 22, y: 21, dir: 3, travel: 'You go up Station Road, and all the way to the north end of town.' },
      '35,12': { to: 'lastfarm', x: 1, y: 9, dir: 1, travel: 'You take the Forest road out of the City. You walk past one field after another, until there\'s only one farm left.' },
      '35,13': { to: 'lastfarm', x: 1, y: 10, dir: 1, travel: 'You take the Forest road out of the City. You walk past one field after another, until there\'s only one farm left.' },
      '15,6': { to: 'drum', x: 7, y: 8, dir: 3 },
      '25,6': { to: 'store', x: 5, y: 6, dir: 3 },
      '18,21': { to: 'ellis', x: 5, y: 6, dir: 3 },
      // "The bricks are a road, not a wall, and anyone may walk it."
      ...Object.fromEntries([13, 14].map((x) => [`${x},27`, { to: 'well', x: x + 3, y: 1, dir: 0, travel: 'You walk over the red brick.' }])),
    },
    signs: {
      '12,17': { say: 'The sign says MILLBANK STREET. It\'s on the wrong side of the red brick, outside the Red Line. Somebody keeps it clean.', learn: ['millbank'], src: 'Lore/Factions.md#the-millbanks' },
      '22,21': { say: 'ELLIS. SPECTACLES. Under that, in smaller letters: NEAR, FAR, AND BOTH. Under that, in tiny letters: YOU SHOULD COME IN.', mark: ['ellis'], made: true },
      '13,7': 'THE BATTERED DRUM. Formerly the Broken Drum. Formerly the Mended Drum.',
      '27,7': 'GENERAL STORE. A bit of everything.',
      '22,7': { say: 'STATION ROAD. Vegetables keep left.', mark: ['station'] },
      '5,5': { say: "HAMLET. A long day's walk, north-west. Well past the squirrel tree.", mark: ['hamlet', 'squirreltree'] },
      '29,11': { say: 'THE FOREST ROAD. The last farm, most of a day\'s walk. The Sharp Forest, a great deal further.', mark: ['lastfarm', 'sharp'] },
      '4,11': { say: 'BRIDGE STREET. The Castle. The College of Mages.', mark: ['castle', 'college'] },
    },
    bumps: {
      redline: { say: 'The Red Line. The bricks are a road, not a wall, and anyone may walk it.', mark: ['redline'] },
      bridge: { say: 'Bridge Street runs on to the river, and stops. Somebody blew up the bridge, and nobody\'s put it back.', mark: ['bridge'], src: 'Sessions/Session Six.md' },
      locked: 'Nobody answers.',
    },
  };

  maps.drum = {
    name: 'The Tavern', sub: 'Formally, the Battered Drum',
    place: ['drum'], music: 'tavern', amb: 'tavern',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[3, 1], [4, 1], [7, 1], [8, 1]])
      .fill(2, 3, 8, 1, 'c').many('k', [[2, 2], [9, 2]])
      .put(12, 3, 'R').put(13, 3, 's')
      .many('o', [[3, 6], [11, 6]]).many('s', [[2, 6], [12, 6]])
      .fill(6, 5, 3, 2, 'r')
      .put(14, 5, 'E')
      .put(7, 9, 'e').put(8, 9, 'e')
      .put(13, 2, 'Ꮄ').put(14, 2, 'Ꮅ')
      .done(),
    warps: { '7,9': { to: 'square', x: 15, y: 7, dir: 0 }, '8,9': { to: 'square', x: 15, y: 7, dir: 0 } },
  };

  maps.store = {
    name: 'The General Store', sub: 'A bit of everything',
    place: ['store'], music: 'city', amb: 'shop',
    rows: mk(12, 9, ' ').room(12, 9)
      .many('K', [[2, 1], [3, 1], [8, 1], [9, 1]])
      .fill(3, 3, 5, 1, 'c')
      .many('J', [[1, 5], [1, 6], [10, 5], [10, 6], [9, 2]]).many('q', [[1, 2], [10, 3]]).put(2, 2, 'k')
      .put(5, 8, 'e').put(6, 8, 'e')
      .done(),
    warps: { '5,8': { to: 'square', x: 25, y: 7, dir: 0 }, '6,8': { to: 'square', x: 25, y: 7, dir: 0 } },
  };

  // "Everything Munchkin-sized." The room is made up.
  maps.ellis = {
    name: 'Ellis\'s Shop', sub: 'Spectacles',
    place: ['ellis'], music: 'city', amb: 'shop',
    rows: mk(12, 8, ' ').room(12, 8)
      .many('Ա', [[1, 1], [2, 1], [3, 1], [4, 1], [8, 1], [9, 1], [10, 1]]).put(6, 1, 'Բ')
      .fill(2, 3, 3, 1, 'c')
      .put(9, 3, 'Գ').put(10, 3, 'Դ').put(9, 5, 'Ե').put(10, 5, 'Զ')
      .many('Է', [[1, 5], [7, 4]])
      .put(5, 7, 'e').put(6, 7, 'e')
      .put(5, 1, 'Ꮆ').put(1, 4, 'Ꮇ').put(2, 4, 'Ꮇ').put(3, 4, 'Ꮇ').put(4, 4, 'Ꮈ').put(5, 4, 'Ꮇ').put(6, 4, 'Ꮇ').put(8, 4, 'Ꮇ').put(9, 4, 'Ꮇ').put(10, 4, 'Ꮇ')
      .done(),
    warps: { '5,7': { to: 'square', x: 18, y: 22, dir: 0 }, '6,7': { to: 'square', x: 18, y: 22, dir: 0 } },
  };

  maps.road = {
    name: 'Squishnestashire', sub: 'The road to Hamlet', outdoor: true,
    place: ['squirreltree'], music: 'shire', amb: 'fields',
    rows: mk(44, 16, '.')
      .fill(33, 2, 9, 8, 'f').fill(2, 6, 10, 8, 'f').fill(18, 10, 10, 5, 'f').fill(18, 0, 9, 2, 'f')
      .fill(30, 12, 14, 2, '=').fill(30, 7, 2, 7, '=').fill(14, 7, 18, 2, '=').fill(14, 2, 2, 7, '=').fill(0, 2, 16, 2, '=')
      .many(',', [[17, 5], [26, 5], [28, 10], [13, 10], [36, 14], [40, 11], [8, 4], [3, 15], [29, 3]])
      .many('T', [[0, 0], [3, 0], [7, 0], [12, 0], [28, 0], [31, 0], [43, 0], [43, 5], [43, 9], [0, 5], [0, 9], [0, 14],
        [13, 14], [16, 15], [29, 15], [35, 15], [41, 15], [11, 5], [32, 10], [17, 3]])
      .many('t', [[13, 6], [16, 10], [28, 6], [33, 11], [38, 11], [9, 1], [5, 4]])
      .many('y', [[30, 4], [31, 3], [14, 11], [15, 12]])
      .put(22, 6, 'G').put(21, 6, '%').put(23, 6, '%')
      .put(32, 11, '$').put(13, 4, '$')
      .put(17, 9, 'Ꭼ').put(18, 9, 'Ꭼ').put(19, 9, 'Ꭼ').put(20, 9, 'Ꭼ').put(21, 9, 'Ꭼ').put(22, 9, 'Ꭼ').put(23, 9, 'Ꭼ').put(24, 9, 'Ꭼ').put(25, 9, 'Ꭼ').put(26, 9, 'Ꮀ').put(27, 9, 'Ꭼ').put(28, 9, 'Ꭼ')
      .done(),
    warps: {
      '43,12': { to: 'square', x: 6, y: 1, dir: 0, travel: 'You walk back to the City.' },
      '43,13': { to: 'square', x: 7, y: 1, dir: 0, travel: 'You walk back to the City.' },
      '0,2': { to: 'hamlet', x: 28, y: 8, dir: 2, travel: 'You walk for the rest of a long day.' },
      '0,3': { to: 'hamlet', x: 28, y: 9, dir: 2, travel: 'You walk for the rest of a long day.' },
    },
    signs: {
      '32,11': 'HAMLET, north-west. The City is behind you.',
      '13,4': 'HAMLET. Fewer than a hundred people. Mind the bridge.',
    },
  };

  // Session Zero: "a handful of buildings on the corner of a brook, a stone
  // bridge into town", under a shiny mist.
  maps.hamlet = {
    name: 'Hamlet', sub: 'The only named village in Squishnestashire', outdoor: true, mist: true,
    place: ['hamlet'], music: 'mist', amb: 'hamlet',
    rows: mk(30, 20, '.')
      .fill(0, 0, 5, 7, 'f')
      .fill(22, 0, 2, 17, '~').fill(0, 15, 24, 2, '~')
      .fill(22, 8, 2, 2, 'b').fill(24, 8, 6, 2, '=').fill(3, 8, 19, 2, '=')
      .house(8, 2, 7, 3, '5', { door: 3, windows: [1, 5] }).put(11, 7, '=').put(12, 7, '$').put(2, 10, '$')
      .house(16, 3, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(4, 10, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(13, 10, 5, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .many('T', [[6, 0], [7, 1], [16, 0], [20, 1], [25, 2], [27, 5], [28, 13], [25, 12], [26, 17], [2, 18], [9, 18], [16, 18],
        [21, 18], [29, 0], [0, 12], [20, 12]])
      .many('t', [[5, 7], [15, 7], [21, 7], [10, 12], [19, 14], [26, 11], [3, 11]])
      .many(',', [[17, 7], [7, 14], [11, 14], [27, 15], [24, 4], [19, 11]])
      .many('y', [[5, 3], [5, 5]]).many('F', [[5, 0], [5, 1], [5, 2], [5, 4], [5, 6], [2, 8], [2, 9]])
      .put(17, 7, 'Ꮉ').put(20, 7, '$')
      .done(),
    // Session Zero has only Iter hear it, and Iter is a Drau. That any Drau would is made up.
    enter: [{ if: (S) => S.race === 'drau' && !S.flags.heardLute, then: [
      { who: '', say: 'You can hear lute music in the mist. It sounds like a bad copy of itself.', src: 'Sessions/Session Zero.md' },
      { who: '', say: 'Nobody else seems to hear it.', src: 'Sessions/Session Zero.md' },
      { do: (S) => { S.flags.heardLute = true; } },
    ] }],
    warps: {
      '29,8': { to: 'road', x: 1, y: 2, dir: 1, travel: 'You walk the long road back.' },
      '29,9': { to: 'road', x: 1, y: 3, dir: 1, travel: 'You walk the long road back.' },
      '11,6': { to: 'barley', x: 7, y: 8, dir: 3 },
    },
    signs: {
      '20,7': 'THE STORE. LETTERS TAKEN HERE. Under that: "Shut. Knock loudly. If it\'s about the squash, don\'t."', '12,7': 'THE TAVERN. M. Barley, keep.', '2,10': 'HAMLET ENDS HERE. The road does, too.' },
    bumps: { locked: 'The door\'s shut.' },
  };

  maps.barley = {
    name: 'The Hamlet Tavern', sub: 'The floor has not recovered',
    place: ['hamlet'], music: 'tavern', amb: 'brokenfloor',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[3, 1], [4, 1]])
      .fill(2, 3, 5, 1, 'c').put(2, 2, 'k')
      .fill(8, 3, 7, 5, '-')
      .put(11, 6, 'M').put(10, 6, 'm').put(12, 6, 'm')
      .many('O', [[9, 4], [13, 7]])
      .many('*', [[9, 6], [8, 5], [13, 5], [12, 7], [10, 7], [9, 3]])
      .put(3, 6, 'o').put(2, 6, 's').put(4, 7, 's')
      .put(7, 9, 'e').put(8, 9, 'e')
      .put(3, 8, 'Ꮊ').put(11, 8, 'Ꮋ').put(12, 8, 'Ꮌ')
      .done(),
    warps: { '7,9': { to: 'hamlet', x: 11, y: 7, dir: 0 }, '8,9': { to: 'hamlet', x: 11, y: 7, dir: 0 } },
  };

  // Session Eleven: "a few hours past the last farm of Squishnestashire, by a
  // lake". The farm has no name in the vault, so it has none here. It is
  // on the road to the Sharp Forest, which leaves the City east-north-east (Lore/Map Data.md).
  maps.lastfarm = {
    name: 'The Last Farm', sub: 'Where the farms stop', outdoor: true,
    place: ['lastfarm'], music: 'edge', amb: 'farm',
    rows: mk(34, 18, '.')
      .fill(0, 9, 34, 2, '=').fill(1, 13, 13, 4, 'f').fill(18, 13, 14, 4, 'g')
      .house(21, 3, 7, 3, '5', { door: 3, doorCh: 'd', windows: [1, 5] }).put(24, 8, '=')
      .put(11, 6, 'Q').put(10, 6, 'j').put(12, 6, 'j')
      .many('F', [[6, 3], [7, 3], [8, 3], [14, 3], [15, 3], [16, 3], [6, 4], [6, 5], [6, 7], [17, 3], [17, 4], [17, 5]])
      .many('y', [[15, 5], [19, 5]]).many('B', []).put(30, 8, '$').put(3, 8, '$')
      .many('T', [[0, 0], [2, 1], [4, 0], [9, 0], [13, 0], [18, 0], [23, 1], [28, 0], [31, 1], [33, 4], [0, 5], [2, 4], [31, 6], [0, 12], [15, 12], [33, 12], [16, 17], [33, 17]])
      .many('t', [[4, 6], [19, 7], [29, 5], [15, 15], [0, 15]])
      .many(',', [[8, 7], [14, 7], [20, 11], [5, 11], [28, 12], [26, 2]])
      .put(30, 9, 'Ꮗ').put(27, 10, 'Ꮗ')
      .done(),
    warps: {
      '0,9': { to: 'square', x: 34, y: 12, dir: 2, travel: 'You walk back to the City.' },
      '0,10': { to: 'square', x: 34, y: 13, dir: 2, travel: 'You walk back to the City.' },
      '33,9': { to: 'lake', x: 1, y: 12, dir: 1, travel: 'You walk for a few hours past the last farm.' },
      '33,10': { to: 'lake', x: 1, y: 13, dir: 1, travel: 'You walk for a few hours past the last farm.' },
    },
    signs: { '3,8': 'THE LAST FARM. No salesmen. No army recruiters. No geese.', '30,8': { say: 'THIS WAY TO THE LAKE. If you go past the lake, take care.', mark: ['lake'] } },
    bumps: { locked: 'The door\'s barred from the inside. It sounds as if somebody\'s pushed a dresser against it, too.' },
  };

  // Session Eleven, again: a lake, a nest, a tree line, and a clearing where
  // three geese were laid under leaves.
  maps.lake = {
    name: 'The Goose Lake', sub: 'A few hours past the last farm', outdoor: true,
    place: ['lake'], music: 'edge', amb: 'lake',
    rows: mk(36, 22, '.')
      .fill(11, 1, 17, 7, '~').fill(9, 2, 21, 5, '~').fill(13, 0, 12, 1, '~')
      .fill(0, 12, 36, 2, '=')
      .many('z', [[9, 7], [10, 7], [10, 8], [11, 8], [12, 8], [27, 8], [28, 7], [29, 7], [30, 6], [24, 8]])
      .put(18, 9, 'N').put(17, 9, 'n').put(19, 9, 'n').put(21, 6, 'м')
      .put(26, 10, 'p').put(25, 10, 'v').put(27, 10, 'v').put(29, 16, 'p').put(28, 16, 'v').put(30, 16, 'v')
      .put(23, 16, 'P').put(24, 16, 'P')
      .put(6, 18, 'l').put(5, 18, 'i').put(7, 18, 'i').put(11, 17, 'I').put(10, 17, 'i').put(12, 17, 'i').put(12, 20, 'I').put(11, 20, 'i').put(13, 20, 'i')
      .many('T', [[1, 16], [3, 15], [5, 15], [7, 15], [12, 15], [14, 15], [16, 16], [17, 18], [16, 20], [1, 18], [2, 20], [4, 21], [7, 21], [9, 21], [15, 21], [18, 21],
        [0, 1], [2, 0], [4, 2], [1, 4], [3, 6], [5, 5], [1, 9], [4, 9], [33, 1], [35, 3], [32, 4], [34, 7], [22, 20], [27, 20], [34, 19]])
      .many('t', [[6, 8], [32, 9], [20, 18], [31, 20], [0, 20], [7, 3]])
      .many(',', [[14, 10], [22, 10], [31, 11], [20, 15], [26, 18], [8, 16], [8, 11]])
      .put(26, 16, 'Ꮍ').put(27, 15, 'Ꮍ').put(28, 14, 'Ꮍ').put(29, 13, 'Ꮎ').put(31, 13, 'Ꮎ').put(33, 13, 'Ꮎ').put(35, 13, 'Ꮎ').put(22, 10, 'Ꮏ').put(26, 10, 'Ꮏ').put(24, 11, 'Ꮏ')
      .done(),
    warps: {
      '0,12': { to: 'lastfarm', x: 32, y: 9, dir: 2, travel: 'You walk back to the last farm.' },
      '0,13': { to: 'lastfarm', x: 32, y: 10, dir: 2, travel: 'You walk back to the last farm.' },
      '35,12': { to: 'camp', x: 1, y: 12, dir: 1, travel: 'You walk on along the road.' },
      '35,13': { to: 'camp', x: 1, y: 13, dir: 1, travel: 'You walk on along the road.' },
    },
  };

  // ---------------------------------------------------------- the railway
  // "The lines run radially out from the City, with little or no connection between villages. That is a design, not an accident."
  // And: "The trains are set up for agriculture and goods, not people." There is a passenger train (Session Four).
  // The vault calls Hamlet the only named village in Squishnestashire, so the two stops here have no names, and the people in them mind.
  maps.station = {
    name: 'The Train Station', sub: 'Where the lines meet', outdoor: true, weather: false,
    place: ['station'], music: 'rails', amb: 'station',
    rows: mk(44, 23, '.')
      .fill(0, 0, 44, 2, 'Ü').fill(0, 1, 44, 1, 'Ö').many('Ü', [[0, 1], [7, 1], [14, 1], [21, 1], [22, 1], [29, 1], [36, 1], [43, 1]])
      .fill(0, 2, 44, 2, 'É').put(9, 3, 'Î').put(13, 3, 'Î')
      .fill(0, 4, 44, 3, 'Í').fill(0, 7, 44, 2, 'É').fill(21, 7, 2, 2, 'Í').fill(0, 9, 44, 2, 'Í')
      .put(8, 8, 'Â').put(28, 8, 'к').put(35, 8, 'Ê')
      .fill(0, 11, 44, 8, 'Á').fill(0, 19, 44, 1, 'Ü').fill(20, 19, 4, 1, 'Á').many('Ö', [[4, 19], [5, 19], [10, 19], [11, 19], [32, 19], [33, 19], [38, 19], [39, 19]])
      .fill(20, 20, 4, 3, '=')
      .fill(2, 12, 11, 1, 'Ü').fill(2, 13, 1, 2, 'Ü').fill(12, 13, 1, 2, 'Ü').fill(3, 14, 9, 1, 'Ì')
      .put(21, 13, 'Ú').put(22, 13, 'Ó').put(23, 13, 'Ú')
      .put(33, 12, 'Ë').put(34, 12, 'È').put(35, 12, 'Ë')
      .many('À', [[16, 17], [18, 17], [27, 17], [29, 17], [17, 5], [27, 5]]).many('Ù', [[14, 12], [30, 12], [2, 17], [41, 17]])
      .put(11, 10, 'Ô').put(25, 10, 'Ô').put(38, 10, 'Ô').put(6, 5, 'Ô').put(36, 13, 'Ç').put(13, 16, 'Ç')
      .many('Û', [[32, 9], [40, 10], [4, 9]]).put(17, 9, 'ㇰ').put(11, 5, 'Ò')
      .many('T', [[1, 21], [6, 22], [12, 21], [30, 22], [36, 21], [42, 22]]).many('t', [[17, 21], [26, 21], [9, 21], [33, 21]])
      .put(27, 9, 'Ꮑ').put(17, 3, 'Ꮒ').put(10, 12, 'Ꮓ')
      .done(),
    warps: Object.fromEntries([20, 21, 22, 23].map((x) => [`${x},22`, { to: 'square', x: x < 22 ? 20 : 21, y: 1, dir: 0, travel: 'You walk back down Station Road.' }])),
    signs: {
      '11,10': { say: 'WEST LINE. Cabbages come in. Empty cars go out.', mark: ['weststop'] },
      '38,10': { say: 'NORTH LINE. Onions come in. Empty cars go out.', mark: ['northstop'] },
      '25,10': { say: 'EAST LINE. Squash comes in. Empty cars go out. Get off at the sixth stop for the candy forest. Please wipe your feet before you come back.', mark: ['candywood'] },
      '6,5': { say: 'SEASIDE TRAIN. Passengers only. Please have your ticket and your hat ready.', mark: ['seaside'] },
      '36,13': 'UNDELIVERED LETTERS. Do not add to them.',
      '13,16': 'SEVEN LINES. ONE STATION. Under it, in pencil: "Why?" Under that, in ink: "Efficiency."',
    },
    enter: [{ do: (S) => { if (S.flags.netEnd && S.flags.wrenUp) S.flags.wrenBack = true; } }, { if: (S) => !S.flags.sawStation, then: [
      { do: (S) => { S.flags.sawStation = true; } },
      { who: '', say: 'Everything here\'s made of stone, and all of it\'s been polished. It still smells of cabbage.', made: true },
    ] }],
  };
  maps.weststop = {
    name: 'West Line, Last Stop', sub: 'It hasn\'t got a name', outdoor: true,
    place: ['weststop'], music: 'shire', amb: 'stop',
    rows: mk(34, 22, '.')
      .fill(11, 3, 23, 2, 'É').fill(9, 5, 20, 2, 'Í').put(17, 4, 'Ą').put(23, 4, 'Ą').put(27, 5, 'Ś').many('Ď', [[10, 7], [12, 7], [28, 7]]).put(13, 5, 'Ô')
      .fill(17, 7, 2, 8, '=').fill(0, 13, 34, 2, '=')
      .house(3, 8, 6, 2, '5', { door: 3, doorCh: 'd', windows: [1, 4] }).house(25, 8, 6, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .house(9, 8, 1, 1, '.', { wall: '.' })
      .put(15, 10, 'Ň')
      .fill(1, 16, 14, 5, 'Ć').fill(20, 16, 13, 5, 'Ć').put(16, 15, '$')
      .many('T', [[0, 0], [4, 1], [7, 3], [1, 5], [9, 1], [32, 11], [33, 7], [0, 11], [21, 11], [16, 21], [19, 21]])
      .many('t', [[11, 11], [23, 11], [2, 12], [31, 12], [6, 5], [17, 16]]).many(',', [[13, 9], [20, 8], [12, 12], [5, 6], [30, 6], [22, 9], [18, 18], [3, 3]])
      .put(23, 4, 'Ꮖ').many('Ꮃ', [12, 13, 14, 15, 16, 17, 18, 22, 23, 24, 25, 26, 27, 28].map((x) => [x, 2])) // fourteen snowmen, in two sevens
      
      .done(),
    warps: {
      '0,13': { to: 'hamlet', x: 27, y: 9, dir: 2, travel: 'You walk over the fields to Hamlet. The road stops after the first field. You have to go round a great many cabbages.' },
      '0,14': { to: 'hamlet', x: 27, y: 9, dir: 2, travel: 'You walk over the fields to Hamlet. The road stops after the first field. You have to go round a great many cabbages.' },
      '33,13': { to: 'square', x: 6, y: 1, dir: 0, travel: 'You walk all the long way back to the City.' },
      '33,14': { to: 'square', x: 7, y: 1, dir: 0, travel: 'You walk all the long way back to the City.' },
    },
    signs: {
      '13,5': 'LAST STOP. There\'s a space above that for the village\'s name. It\'s empty, but somebody\'s dusted it.',
      '16,15': { say: 'HAMLET, over the fields. NO WAY THROUGH TO THE NORTH LINE.', mark: ['hamlet'] },
    },
    bumps: { locked: 'There\'s nobody in. They\'re all out in the far cabbage fields.' },
  };
  maps.northstop = {
    name: 'North Line, Fourth Stop', sub: 'It hasn\'t got a name either', outdoor: true,
    place: ['northstop'], music: 'shire', amb: 'stop',
    rows: mk(34, 22, '.')
      .fill(0, 16, 34, 2, 'É').fill(8, 14, 18, 2, 'Í').put(14, 16, 'Ę').put(21, 16, 'Ę').put(11, 15, 'Ô').many('Û', [[24, 14], [25, 14]])
      .fill(16, 8, 2, 6, '=').fill(0, 7, 34, 2, '=')
      .house(5, 2, 7, 2, '5', { door: 3, doorCh: 'd', windows: [1, 5] }).house(21, 2, 6, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .many('Ř', [[13, 5], [15, 5], [28, 5]]).put(19, 10, 'Š').put(15, 9, '$')
      .fill(1, 10, 12, 4, 'Č').fill(22, 10, 11, 4, 'Č').fill(1, 19, 32, 3, 'Č')
      .many('T', [[0, 1], [3, 0], [14, 0], [18, 1], [30, 0], [32, 3], [29, 2], [0, 4], [14, 12]])
      .many('t', [[2, 5], [19, 4], [31, 5], [20, 13], [14, 2]]).many(',', [[4, 6], [18, 5], [26, 6], [20, 9], [14, 10], [3, 15], [29, 15], [30, 6]])
      .done(),
    warps: {
      '0,7': { to: 'hamlet', x: 27, y: 8, dir: 2, travel: 'You walk over the fields to Hamlet. The road stops after the first field. It\'s noon before you stop smelling onions.' },
      '0,8': { to: 'hamlet', x: 27, y: 9, dir: 2, travel: 'You walk over the fields to Hamlet. The road stops after the first field. It\'s noon before you stop smelling onions.' },
      '33,7': { to: 'square', x: 6, y: 1, dir: 0, travel: 'You walk all the long way back to the City.' },
      '33,8': { to: 'square', x: 7, y: 1, dir: 0, travel: 'You walk all the long way back to the City.' },
    },
    signs: {
      '11,15': 'FOURTH STOP. Somebody\'s tried to scratch a name on it. They got as far as THE.',
      '15,9': { say: 'HAMLET, over the fields. NO WAY THROUGH TO THE WEST LINE.', mark: ['hamlet'] },
    },
    bumps: { locked: 'There\'s nobody in. There\'s a note on the door: "Picking onions. The far field."' },
  };

  // "The munchkin candy forests grow here. The Sour Patch mushroom is local to them." How one is laid out is made up.
  maps.candywood = {
    name: 'The Candy Forest', sub: 'A mile from the sixth stop on the East Line', outdoor: true,
    place: ['candywood', 'patch'], music: 'candywood', amb: 'candywood',
    rows: mk(38, 24, 'А')
      .fill(18, 0, 2, 9, '=').fill(6, 9, 26, 2, '=').fill(18, 11, 2, 1, '=')
      .fill(0, 12, 38, 2, 'В').fill(18, 12, 2, 2, 'b').fill(18, 14, 2, 3, '=')
      .house(23, 5, 6, 2, '5', { door: 2, doorCh: 'd', windows: [0, 4] })
      .put(8, 8, 'О').put(20, 4, 'Р').many('Н', [[21, 8], [30, 8], [12, 7], [15, 8]])
      .put(10, 16, 'И').put(14, 18, 'К').put(18, 18, 'М').put(23, 18, 'Л').put(27, 16, 'Й')
      .fill(0, 20, 38, 1, 'Ж').put(30, 20, 'З').put(20, 22, 'П').put(36, 18, 'チ')
      .many('Г', [[1, 1], [5, 2], [9, 1], [13, 2], [16, 4], [22, 2], [27, 1], [31, 3], [35, 1], [3, 5], [11, 5], [34, 6], [1, 9], [36, 9], [2, 16], [6, 18], [32, 17], [36, 15], [2, 22], [12, 22], [35, 22]])
      .many('Д', [[3, 3], [7, 4], [11, 0], [15, 1], [24, 3], [29, 2], [33, 1], [36, 4], [1, 6], [6, 6], [13, 4], [32, 7], [4, 11], [34, 11], [4, 15], [1, 18], [34, 18], [7, 22], [16, 22], [27, 22]])
      .many('Е', [[8, 2], [18, 11], [26, 11], [30, 5], [9, 11], [21, 15], [16, 15], [30, 15], [8, 19], [24, 22], [33, 22]].filter(([x]) => x !== 18))
      .many('Б', [[10, 3], [21, 6], [14, 9], [12, 15], [25, 15], [20, 17], [12, 19], [26, 19], [22, 21], [30, 22], [3, 8], [33, 9]].filter(([, y]) => y !== 9))
      .done(),
    warps: Object.fromEntries([18, 19].map((x) => [`${x},0`, { to: 'station', x: 28, y: 9, dir: 0, rail: true, travel: 'You walk up the lane to the sixth stop, and ride back to the City on top of a load of squash.' }])),
    signs: { '20,4': 'CANDY FOREST. These trees are for work. Do not lick them. If you must lick one, tell somebody, because you\'ll be stuck to it.' },
    bumps: { locked: 'The door isn\'t locked. It\'s stuck shut with toffee.' },
    enter: [{ if: (S) => !S.flags.sawCandy, then: [{ do: (S) => { S.flags.sawCandy = true; } }, { who: '', say: 'It smells like being six years old, and being told that you can have one sweet, and taking two.', made: true }] }],
  };
  // "The sea, catching the late light, with a long train running out beside it." The rest of the place is made up.
  maps.seaside = {
    name: 'Seaside', sub: 'The end of the line', outdoor: true,
    place: ['seaside'], music: 'seaside', amb: 'seaside',
    rows: mk(44, 25, '.')
      .fill(0, 0, 44, 8, 'С').fill(0, 8, 24, 3, 'У').fill(24, 7, 20, 8, 'Т').fill(28, 6, 12, 1, 'Т')
      .fill(2, 3, 2, 5, 'У').put(2, 3, 'Ч').fill(11, 3, 3, 5, 'Ф').put(14, 5, 'Ц').put(19, 4, 'Х')
      .fill(0, 11, 24, 4, 'У').house(1, 11, 6, 2, '6', { door: 2, doorCh: 'd', windows: [0, 4] }).house(10, 11, 7, 2, '5', { door: 3, doorCh: 'd', windows: [1, 5] })
      .fill(0, 15, 43, 2, '=').fill(43, 15, 1, 2, 'U').fill(14, 17, 3, 2, '=').fill(4, 19, 26, 2, 'Í').fill(0, 21, 28, 2, 'É').put(20, 21, 'Э').put(28, 21, 'Ю')
      .put(16, 8, 'в').put(8, 8, 'Ш').put(5, 8, 'Ш').many('Я', [[1, 9], [19, 12], [21, 12]]).many('Щ', [[21, 8], [22, 8], [22, 9]])
      .put(34, 11, 'Ъ').put(32, 12, 'タ').many('Ы', [[30, 9], [32, 8], [39, 12]]).put(40, 9, 'Ь').put(27, 13, 'з').put(18, 18, '$').put(8, 10, 'г')
      .many('T', [[1, 18], [36, 18], [41, 20], [33, 21], [38, 23], [31, 24]]).many('t', [[8, 18], [22, 18], [30, 18], [35, 22], [42, 23]]).many(',', [[11, 17], [27, 17], [39, 18], [33, 19], [36, 21], [10, 23], [20, 24], [3, 24]])
      .put(11, 3, 'Ꮦ').put(24, 21, 'Ꮧ')
      .done(),
    warps: {}, // the only way in or out is the railway: see `rail` on the place
    signs: {
      '27,13': 'BEACH. Open all year. The sea is not included.',
      '18,18': 'SEASIDE. Under it, scratched with a key: "All right, it IS nice."',
      '8,10': 'HARBOUR RULES. Rule One: mind the edge. There\'s no Rule Two. The man who was writing it didn\'t mind the edge.',
    },
    bumps: { locked: 'There\'s nobody in. They\'re all down on the quay.', coast: 'This road only goes round the farms above the town. The City\'s much too far to walk. You\'ll have to go by rail.' },
    enter: [{ if: (S) => !S.flags.netEnd && !S.flags.sawSea, then: [{ do: (S) => { S.flags.sawSea = true; } }, { who: '', say: 'There\'s a rope tied to the end of the railway. It goes over the road, and down the quay, and into the sea. Something\'s pulling it tight.', made: true }] }],
  };

  // ------------------------------------------------------- the Red Line
  // It is on nobody's map, so walking it does not ink it: `survey` places ask.
  // As the Cartographer has them: the square is to the north, the Manor to the north-west, and Bill's to the east.
  maps.well = {
    name: 'The Red Line', sub: 'The Well', outdoor: true, fog: 'redline',
    place: ['redline', 'well'], music: 'redline', amb: 'redline',
    rows: mk(36, 24, 'ρ')
      .fill(0, 0, 1, 24, '#').fill(0, 0, 36, 1, '#')
      .house(2, 1, 6, 2, 'υ', { door: 2, doorCh: 'd', windows: [3, 5], win: 'h' })
      .house(9, 1, 7, 2, 'ς', { door: 3, doorCh: 'Δ', windows: [1, 5] })
      .house(18, 1, 6, 2, '6', { door: 4, doorCh: 'd', windows: [1], win: 'h' })
      .house(26, 1, 8, 2, 'υ', { door: 2, doorCh: 'Δ', windows: [0, 5] })
      .house(2, 16, 7, 2, 'ς', { door: 5, doorCh: 'd', windows: [1, 3], win: 'h' })
      .house(11, 17, 6, 2, '6', { door: 2, doorCh: 'Δ', windows: [1, 3], win: 'h' })
      .house(19, 17, 7, 2, 'υ', { door: 3, doorCh: 'd', windows: [1, 5] })
      .house(28, 16, 7, 2, 'ς', { door: 1, doorCh: 'd', windows: [3, 5], win: 'h' })
      // Streets of older stone go to all four ways out, and there are houses along the edge everywhere else.
      .fill(16, 0, 2, 9, 'º').fill(8, 0, 1, 9, 'º').fill(8, 8, 9, 1, 'º').fill(16, 9, 4, 3, 'º').fill(20, 10, 16, 2, 'º').fill(17, 12, 2, 12, 'º')
      .fill(35, 0, 1, 9, '6').put(35, 9, 'h').fill(35, 13, 1, 10, '6').fill(1, 22, 16, 1, '6').fill(1, 23, 16, 1, 'h').fill(19, 22, 17, 1, '6').fill(19, 23, 17, 1, 'h')
      .put(17, 10, 'ξ').put(18, 10, 'Ξ')
      .put(23, 9, 'φ').put(24, 9, 'Φ')
      .many('Ψ', [[7, 6], [25, 6], [9, 14], [26, 14], [16, 16], [19, 16]])
      .many('ψ', [[5, 6], [19, 6], [33, 7], [7, 13], [27, 21], [13, 21]])
      .many('ε', [[11, 7], [33, 13]]).many('ν', [[12, 7], [34, 6]])
      .put(29, 13, 'ω').put(30, 13, 'Ω')
      .put(15, 6, 'ζ').put(33, 9, 'ζ').put(9, 6, 'ζ').put(21, 16, 'ζ').put(28, 9, 'Վ').put(29, 9, 'Տ')
      .put(23, 10, 'Ꮔ').put(24, 10, 'Ꮕ')
      .put(16, 3, 'Ꮘ').put(17, 3, 'Ꮙ').put(3, 4, 'Ꮚ').put(9, 4, 'Ꮚ').put(21, 4, 'Ꮚ').put(30, 4, 'Ꮚ').put(4, 19, 'Ꮚ').put(33, 19, 'Ꮚ')
      .done(),
    warps: {
      ...Object.fromEntries([16, 17].map((x) => [`${x},0`, { to: 'square', x: x - 3, y: 26, dir: 3, travel: 'You walk back over the red brick.' }])),
      '8,0': { to: 'manor', x: 14, y: 15, dir: 3 },
      '17,23': { to: 'oldest', x: 16, y: 1, dir: 0 }, '18,23': { to: 'oldest', x: 17, y: 1, dir: 0 },
      '35,10': { to: 'block', x: 1, y: 7, dir: 1 }, '35,11': { to: 'block', x: 1, y: 8, dir: 1 }, '35,12': { to: 'block', x: 1, y: 8, dir: 1 },
    },
    enter: [
      { if: (S) => !S.flags.sawRedline, then: [
        { who: '', say: 'You notice the smell first. It\'s sugar, a great deal of it, starting to rot.', src: 'Lore/Places/The Red Line.md' },
        { who: '', say: 'Then somebody waves you over to a table. It\'s Feast Week, and people have opened their doors to everybody.', src: 'Lore/Factions.md#feast-week', learn: ['feast', 'candy'] },
        { do: (S) => { S.flags.sawRedline = true; } },
      ] },
      { survey: 'well' },
      { if: (S) => S.flags.mapEnd === 'library' && !S.flags.sawPosters, then: [
        { who: '', say: 'Your map\'s up on the wall. It\'s on every wall. Somebody\'s written HELLO on it, and somebody else has corrected a street.', made: true },
        { do: (S) => { S.flags.sawPosters = true; } },
      ] },
    ],
    doors: { '12,4': 'pickles', '28,4': 'grudge', '13,20': 'missed' },
    signs: { '15,6': 'WELCOME TO MUNCHKINLAND. Somebody\'s painted over the word MUNCHKINLAND, and somebody else has painted it back.', '9,6': { say: 'MILLBANK MANOR. Under that, in small, neat letters: "Kindly wipe your feet."', mark: ['manor'], made: true },
      '21,16': { say: 'THE OLDEST STREET. Somebody\'s added: "And the quietest. Keep it that way."', mark: ['oldest'], made: true },
      '33,9': { say: 'B. BUTCHERSON, HIGH CLASS BUTCHER. This way. It\'s Feast Week, so don\'t bring money.', mark: ['bills'] } },
    bumps: { locked: 'Nobody answers. The door\'s been painted shut. It looks as if it\'s been that way for years.' },
  };

  maps.block = {
    name: 'The Red Line', sub: 'Bill\'s block', outdoor: true, fog: 'redline',
    place: ['redline', 'bills'], music: 'bills', amb: 'block',
    rows: mk(40, 24, 'ρ')
      .house(1, 1, 6, 2, '6', { door: 3, doorCh: 'Δ', windows: [1, 5] })
      .house(9, 1, 8, 2, 'ς', { door: 3, windows: [1, 5, 6], win: 'χ' }).put(14, 5, 'α').put(15, 5, 'Ω')
      .house(17, 1, 7, 2, '4', { door: 5, doorCh: 'd', windows: [1, 3], win: 'χ' })
      .house(24, 1, 6, 2, '3', { door: 4, doorCh: 'd', windows: [1], win: 'χ' })
      .house(32, 1, 7, 2, 'υ', { door: 2, doorCh: 'd', windows: [3, 5], win: 'h' })
      .house(2, 12, 7, 2, 'υ', { door: 5, doorCh: 'd', windows: [1, 3], win: 'h' })
      .house(11, 12, 7, 2, 'ς', { door: 3, doorCh: 'Δ', windows: [1, 5] })
      .house(22, 12, 6, 2, '6', { door: 2, doorCh: 'd', windows: [3, 5], win: 'h' })
      .house(30, 12, 8, 2, 'ς', { door: 4, doorCh: 'Δ', windows: [1, 6] })
      .fill(0, 22, 40, 2, '6').fill(0, 23, 40, 1, 'h').fill(18, 22, 3, 2, 'ρ').put(22, 18, 'э').put(17, 21, 'ζ')
      .fill(0, 0, 1, 6, '6').put(0, 6, 'h').fill(0, 10, 1, 12, '6').fill(0, 7, 4, 3, 'º')
      .put(19, 6, 'β').put(26, 6, 'κ')
      .many('φ', [[12, 9], [14, 9], [16, 9], [18, 9], [20, 9]]).many('Φ', [[13, 9], [15, 9], [17, 9], [19, 9], [21, 9]]) // one long table. table.js says who sits where
      .put(7, 6, 'ω').put(8, 6, 'Ω')
      .many('Ψ', [[4, 10], [24, 10], [37, 10], [17, 17]])
      .many('ψ', [[34, 6], [28, 10], [9, 18], [25, 20], [38, 18]])
      .many('ε', [[15, 6], [31, 6]]).many('ν', [[16, 6], [30, 20]])
      .put(3, 6, 'ζ').put(10, 6, 'ζ')
      .put(15, 8, 'Φ').put(15, 10, 'Φ')
      .done(),
    warps: {
      '0,7': { to: 'well', x: 34, y: 10, dir: 2 }, '0,8': { to: 'well', x: 34, y: 11, dir: 2 }, '0,9': { to: 'well', x: 34, y: 12, dir: 2 },
      '12,4': { to: 'butchers', x: 7, y: 8, dir: 3 },
      ...Object.fromEntries([18, 19, 20].map((x) => [`${x},23`, { to: 'depot', x: x, y: 1, dir: 0 }])),
    },
    enter: [{ survey: 'bills' }],
    doors: { '4,4': 'eager', '14,15': 'polite', '34,15': 'dark' },
    signs: { '3,6': { say: 'THE WELL. Mind the step. There is no step. Mind it anyway.', mark: ['well'] }, '17,21': { say: 'THE DEPOT. This is not a short cut.', mark: ['depot'] }, '10,6': 'FEAST WEEK. Take what you need. Then take a bit more.' },
    bumps: { locked: 'Nobody answers.' },
  };

  maps.butchers = {
    name: 'Butcherson\'s', sub: 'High class butcher',
    place: ['redline', 'bills'], music: 'bills', amb: 'butcher',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[3, 1], [4, 1], [9, 1], [10, 1]])
      .fill(2, 3, 10, 1, 'c').many('k', [[2, 2], [13, 2]]).many('q', [[14, 2], [14, 3]])
      .many('J', [[1, 5], [1, 6]]).put(14, 6, 'ю').put(12, 6, 'o').put(11, 6, 's').put(13, 6, 's')
      .put(7, 9, 'e').put(8, 9, 'e')
      .put(7, 1, 'Ꮣ').put(4, 3, 'Ꮤ').put(10, 3, 'Ꮤ').put(1, 2, 'Ꮢ').put(14, 5, 'Ꮥ').put(14, 6, 'Ꮥ')
      .done(),
    warps: { '7,9': { to: 'block', x: 12, y: 5, dir: 0 }, '8,9': { to: 'block', x: 12, y: 5, dir: 0 } },
  };

  // "Old stone in the Red Line's oldest street." The library is down the end.
  maps.oldest = {
    name: 'The Red Line', sub: 'The oldest street', outdoor: true, fog: 'redline',
    place: ['redline', 'oldest'], music: 'oldest', amb: 'oldest',
    rows: mk(34, 18, 'ρ')
      .fill(0, 0, 34, 1, '6').fill(16, 0, 2, 1, 'ρ')
      .house(1, 3, 7, 2, 'υ', { door: 3, doorCh: 'd', windows: [1, 5] })
      .house(10, 2, 13, 3, '6', { door: 6, windows: [1, 3, 9, 11] })
      .house(26, 3, 6, 2, 'υ', { door: 2, windows: [5], win: 'h' })
      .fill(0, 15, 34, 2, 'ς').fill(0, 17, 34, 1, 'h')
      .many('Ψ', [[12, 7], [20, 7], [4, 12], [29, 12]])
      .put(9, 11, 'φ').put(10, 11, 'Φ').put(22, 11, 'φ').put(23, 11, 'Φ')
      .many('ψ', [[31, 13], [2, 9]]).many('ε', [[31, 8]]).put(26, 7, 'ζ')
      .put(9, 10, 'Ꮔ').put(10, 10, 'Ꮕ').put(22, 10, 'Ꮔ').put(23, 10, 'Ꮕ')
      .done(),
    warps: {
      '16,0': { to: 'well', x: 17, y: 22, dir: 3 }, '17,0': { to: 'well', x: 18, y: 22, dir: 3 },
      '16,6': { to: 'parlour', x: 7, y: 8, dir: 3 }, '28,6': { to: 'library', x: 7, y: 8, dir: 3 },
    },
    enter: [{ survey: 'oldest' }],
    signs: { '26,7': 'BOOKS MENDED. The word MENDED is in newer paint than the rest.' },
    bumps: { locked: 'The doorstep\'s worn down in the middle, it\'s so old. Nobody answers.' },
  };
  maps.parlour = {
    name: 'The Don\'s House', sub: 'Wipe your feet',
    place: ['redline', 'oldest'], music: 'oldest', amb: 'parlour',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[9, 1], [10, 1], [11, 1], [12, 1]])
      .fill(8, 4, 5, 4, 'r').put(12, 6, 'ж').put(13, 2, 'J').put(14, 2, 'J')
      .fill(2, 3, 4, 1, 'c').many('k', [[1, 2]]).put(1, 6, 'o').put(2, 6, 's')
      .put(7, 9, 'e').put(8, 9, 'e')
      .put(9, 5, 'Ꮜ').put(10, 4, 'Ꮝ').put(6, 8, 'Ꮞ').put(14, 5, 'Ꮟ').put(6, 2, 'Ꮠ').put(7, 2, 'Ꮡ').put(2, 2, 'Ꮢ')
      .done(),
    warps: { '7,9': { to: 'oldest', x: 16, y: 7, dir: 0 }, '8,9': { to: 'oldest', x: 16, y: 7, dir: 0 } },
  };
  maps.library = {
    name: 'The Anarchist\'s Library', sub: 'Please do not be quiet',
    place: ['redline', 'library'], music: 'oldest', amb: 'press',
    rows: mk(16, 10, ' ').room(16, 10)
      .many('K', [[2, 1], [3, 1], [4, 1], [9, 1], [10, 1], [13, 1]])
      .many('J', [[1, 3], [1, 4], [1, 5], [1, 6], [5, 5], [5, 6]]).fill(8, 3, 4, 1, 'c')
      .put(13, 5, 'п').put(14, 5, 'q').put(3, 7, 's').put(10, 6, 'o').put(9, 6, 's')
      .put(7, 9, 'e').put(8, 9, 'e')
      .put(5, 5, 'Ꮐ')
      .done(),
    warps: { '7,9': { to: 'oldest', x: 28, y: 7, dir: 0 }, '8,9': { to: 'oldest', x: 28, y: 7, dir: 0 } },
    enter: [{ survey: 'library' }],
  };
  maps.manor = {
    name: 'The Red Line', sub: 'Millbank Manor', outdoor: true, fog: 'redline',
    place: ['redline', 'manor'], music: 'manor', amb: 'garden',
    rows: mk(30, 17, '.')
      .house(8, 1, 14, 3, '4', { door: 7, doorCh: 'd', windows: [1, 3, 5, 9, 11, 13] })
      .fill(14, 6, 2, 11, ':').fill(8, 6, 14, 1, ':')
      .many('t', [[12, 8], [17, 8], [12, 10], [17, 10], [12, 12], [17, 12], [12, 14], [17, 14], [6, 4], [23, 4]])
      .many('T', [[2, 2], [4, 6], [1, 10], [4, 14], [25, 2], [27, 6], [28, 11], [25, 14], [8, 13], [21, 13]])
      .many(',', [[7, 9], [10, 11], [20, 9], [23, 11], [9, 15], [20, 15]])
      .put(13, 16, 'Ꮛ').put(16, 16, 'Ꮛ')
      .done(),
    warps: { '14,16': { to: 'well', x: 8, y: 1, dir: 0 }, '15,16': { to: 'well', x: 8, y: 1, dir: 0 } },
    enter: [{ survey: 'manor' }],
    bumps: { locked: 'It\'s a very clean door. You feel as if somebody inside already knows you\'re here.' },
  };
  // "Rusted, half-disused", "about ten feet of wood", and "the warehouse walls are holed".
  maps.depot = {
    name: 'The Red Line Depot', sub: 'Mind the cars', outdoor: true, fog: 'redline',
    place: ['redline', 'depot'], music: 'depot', amb: 'depot',
    rows: mk(40, 24, 'я')
      .fill(0, 4, 40, 1, 'ф').fill(18, 4, 3, 1, 'я').fill(0, 0, 40, 1, '6').fill(18, 0, 3, 1, 'ρ')
      .fill(0, 14, 40, 2, 'т').fill(22, 14, 2, 2, 'я')
      .put(8, 14, 'ц').put(15, 15, 'ц').put(33, 14, 'ц')
      .house(2, 7, 11, 2, 'й', { wall: 'и', door: 5 })
      .house(27, 6, 10, 2, 'й', { wall: 'и' })
      .put(17, 8, 'ы').many('щ', [[14, 9], [25, 9], [6, 18]]).many('б', [[27, 18], [28, 18], [33, 18], [12, 19]])
      .many('л', [[16, 7], [24, 12], [32, 19], [10, 12]]).put(22, 6, 'д').put(25, 18, 'д').put(23, 8, 'エ').put(24, 8, 'オ')
      .fill(29, 19, 3, 2, 'ŵ').put(30, 20, 'Ŵ')
      .put(16, 8, 'Ꮭ').put(17, 16, 'Ꮮ').put(33, 14, 'Ꮯ')
      .done(),
    warps: { ...Object.fromEntries([18, 19, 20].map((x) => [`${x},0`, { to: 'block', x, y: 22, dir: 3 }])), '7,10': { to: 'warehouse', x: 6, y: 8, dir: 3 } },
    signs: { '22,6': 'NO ENTRY. NO CLIMBING. WE CAN HEAR YOU.', '25,18': 'THE DOCKS. There\'s no water here. Do not mention it.' },
    bumps: { locked: 'Nobody answers. There are enough holes in the door that you can have a good look in anyway.' },
  };

  // Session Two: "Pudge and Munge built the surrounding crates into a staircase". That it is still standing is made up. What was in
  // the crates is the table's, so there is nothing in here but the staircase.
  maps.warehouse = {
    name: 'A warehouse', sub: 'It\'s mostly holes', place: ['redline', 'depot'], music: 'depot', amb: 'depot',
    rows: mk(14, 10, ' ').room(14, 10)
      .put(5, 4, 'イ').put(6, 4, 'ウ').put(7, 4, 'ウ').many('q', [[1, 2], [2, 2], [1, 3], [11, 2], [12, 2], [12, 3], [12, 7], [1, 7], [2, 7]]).many('k', [[10, 2], [1, 8]])
      .put(6, 9, 'e').put(7, 9, 'e')
      .done(),
    warps: { '6,9': { to: 'depot', x: 7, y: 11, dir: 0 }, '7,9': { to: 'depot', x: 7, y: 11, dir: 0 } },
  };

  // Where the last session left the party. After each session, change this,
  // the names in `stands` below, and what the camp has lying about in it.
  // `dark` means you always get there after nightfall, and `moon` is the one
  // that was up: "a new moon, dark, and the stars looked brighter for it".
  // `weather: false` keeps the sky clear, since they could see those stars.
  maps.camp = {
    name: 'A Camp', sub: 'On the road to the Sharp Forest', outdoor: true, dark: 'You see a fire after dark.', moon: 0, weather: false,
    place: ['camp'], music: 'camp', amb: 'camp',
    rows: mk(30, 19, '.')
      .fill(0, 12, 28, 2, '=').fill(28, 12, 2, 2, 'U')
      .put(15, 8, 'λ').put(13, 7, 'ι').put(17, 9, 'ι').put(13, 9, 'ι')
      .put(10, 4, 'Λ').put(11, 4, 'δ').put(14, 3, 'Λ').put(15, 3, 'δ').put(18, 4, 'Λ').put(19, 4, 'δ')
      .put(12, 5, 'π').put(21, 5, 'π')
      .put(5, 7, 'η').put(4, 7, 'θ').put(6, 7, 'θ').put(7, 10, 'Η').put(6, 10, 'Θ').put(8, 10, 'Θ')
      .put(24, 9, 'γ').put(23, 9, 'Γ').put(25, 9, 'Γ').put(20, 9, 'σ')
      .many('T', [[0, 1], [2, 0], [4, 2], [7, 1], [10, 1], [13, 0], [17, 1], [21, 1], [24, 2], [27, 1], [29, 3], [28, 6], [1, 4], [0, 7], [2, 10], [29, 9],
        [1, 16], [4, 17], [7, 16], [10, 18], [14, 17], [18, 18], [21, 16], [25, 17], [28, 16]])
      .many('t', [[3, 5], [7, 4], [25, 5], [27, 10], [12, 16], [23, 15], [5, 15]])
      .many(',', [[9, 8], [11, 11], [19, 11], [22, 7], [16, 5], [8, 14], [17, 15]])
      .put(19, 8, 'Ꮱ')
      .done(),
    warps: {
      '0,12': { to: 'lake', x: 34, y: 12, dir: 2, travel: 'You walk back to the lake.' },
      '0,13': { to: 'lake', x: 34, y: 13, dir: 2, travel: 'You walk back to the lake.' },
    },
    bumps: { coast: { say: 'The road goes on to the Sharp Forest. That part of the game isn\'t finished yet.', mark: ['sharp'] } },
  };

  // The College, after the party. "Six vertices round the quad, a spire at each. Picture the clock: Evocation at nine, Abjuration at three."
  // Which school has which of the other four is not set in the vault, except by pairs. Here it is Restoration at one and Transmutation at seven,
  // Conjuration at eleven and Divination at five.
  maps.quad = {
    name: 'The College of Mages', sub: 'The semester is over', outdoor: true,
    place: ['college'], music: 'college', amb: 'quad',
    rows: mk(48, 34, '.')
      .fill(13, 7, 18, 1, 'ä').fill(11, 8, 22, 10, 'ä').fill(3, 14, 38, 2, 'ä').fill(17, 18, 10, 7, 'ä').fill(11, 24, 22, 2, 'ä')
      .house(11, 1, 6, 4, 'à', { door: 3, doorCh: 'í', windows: [1, 5], win: 'é', wall: 'è' })
      .house(27, 1, 6, 4, 'à', { door: 3, doorCh: 'í', windows: [1, 5], win: 'é', wall: 'è' })
      .house(3, 8, 6, 4, 'à', { door: 2, doorCh: 'í', windows: [0, 4], win: 'é', wall: 'è' })
      .house(35, 8, 6, 4, 'à', { door: 3, doorCh: 'í', windows: [1, 5], win: 'é', wall: 'è' })
      .house(11, 18, 6, 4, 'à', { door: 3, doorCh: 'í', windows: [1, 5], win: 'é', wall: 'è' })
      .house(27, 18, 6, 4, 'à', { door: 3, doorCh: 'í', windows: [1, 5], win: 'é', wall: 'è' })
      .fill(23, 11, 4, 3, 'ö').put(28, 12, 'ê').many('ĺ', [[12, 9], [31, 9], [12, 16], [31, 16], [18, 21], [25, 21]])
      .fill(0, 26, 48, 1, 't').fill(20, 26, 5, 1, 'ü').fill(21, 26, 3, 1, 'ä').put(22, 26, 'ò')
      .fill(21, 27, 3, 2, '=').fill(0, 29, 48, 2, '=')
      .many('F', [[10, 27], [10, 28], [10, 31], [10, 32], [10, 33]])
      .fill(5, 28, 5, 4, 'ï').put(7, 30, 'î').put(12, 28, 'ô').put(20, 27, '$').many('ó', [[12, 7], [32, 7], [12, 24], [32, 24], [40, 14]])
      .fill(21, 31, 3, 3, '=').put(25, 32, '$')
      .fill(45, 0, 3, 34, '~').fill(45, 29, 3, 2, 'b')
      .fill(21, 9, 8, 1, '.').fill(20, 10, 10, 5, '.').fill(23, 11, 3, 3, 'ö').put(28, 12, 'ê') // the lawn, with the new stone in it
      .put(3, 14, 'ó').put(34, 28, '$').put(29, 13, '$').put(37, 31, '$')
      .many('T', [[1, 2], [4, 1], [7, 4], [20, 1], [23, 2], [36, 2], [40, 4], [43, 1], [1, 9], [43, 11], [1, 17], [2, 20], [2, 23], [9, 21], [37, 19], [41, 22], [43, 17], [36, 24], [15, 33], [28, 33], [36, 32], [42, 33], [1, 32], [2, 28]])
      .many('t', [[9, 7], [34, 7], [9, 17], [34, 17], [18, 5], [25, 5], [38, 28], [30, 28]])
      .many(',', [[6, 6], [22, 4], [38, 6], [4, 17], [39, 17], [6, 22], [38, 21], [16, 28], [26, 32], [33, 31], [18, 32]])
      .put(10, 30, 'Ꭰ').put(46, 30, 'Ꭻ')
      .done(),
    warps: {
      '47,29': { to: 'square', x: 2, y: 12, dir: 1, travel: 'You walk back over the river.' },
      '47,30': { to: 'square', x: 2, y: 12, dir: 1, travel: 'You walk back over the river.' },
      '5,13': { to: 'hall', x: 3, y: 7, dir: 3 }, '14,6': { to: 'arena', x: 12, y: 13, dir: 3 },
      '30,6': { to: 'clinic', x: 6, y: 8, dir: 3 }, '14,23': { to: 'labs', x: 9, y: 10, dir: 3 }, '30,23': { to: 'divination', x: 11, y: 10, dir: 3 }, '38,13': { to: 'abjuration', x: 11, y: 11, dir: 3 },
      ...Object.fromEntries([21, 22, 23].map((x) => [`${x},33`, { to: 'tanners', x: 34, y: 10, dir: 2, travel: 'You walk up the hill.' }])),
    },
    signs: {
      '12,7': 'CONJURATION. There\'s a second door behind this one, and a third behind that. Please shut all three.',
      '32,7': 'RESTORATION. "Bumps and bruises, ground floor. Surgery, upstairs." Under that: "We don\'t do karma."',
      '40,14': 'ABJURATION. "Come in, and shut the door behind you." The step\'s warm. You feel a good deal safer while you\'re standing on it.',
      '3,14': 'EVOCATION, AND THE LONG HALL. Readers, eaters and people with forms, this door. Please knock if you\'re on fire.',
      '34,28': 'KEEP OFF THE GRASS. It\'s a polite notice. The grass isn\'t polite.', '29,13': 'NOT TODAY.', '37,31': 'THIS LAWN IS ASLEEP. Please go round.',
      '12,24': 'TRANSMUTATION. "We helped build the train lines." The rest of the sign keeps turning into a slightly different sign.',
      '32,24': 'DIVINATION. There\'s a card under the sign: WE KNOW YOU\'RE HERE. COME IN.',
      '25,32': { say: 'THE TANNERS, ON THE HILL. Somebody\'s added: AND THE CAVES, IF YOU MUST.', mark: ['tanners', 'caves'] },
      '20,27': { say: 'THE COLLEGE OF MAGES. VISITORS: the public reading room is in the long hall. Go in at Evocation, on your left. Kindly keep off the new stone in the lawn.', mark: ['college'] },
      '12,28': { say: 'ROAD CLOSED. The Castle is straight ahead. You can\'t go straight ahead.', mark: ['castle'], src: 'Lore/The College of Mages.md' },
    },
    enter: [{ if: (S) => !S.flags.sawQuad, then: [
      { do: (S) => { S.flags.sawQuad = true; } },
      { who: '', say: 'You can still hear the town square from here, over the water. You hadn\'t noticed how loud it was.' },
    ] }],
  };
  maps.hall = {
    name: 'The long hall', sub: 'Evocation, and the rooms beyond it',
    place: ['college'], music: 'college', amb: 'hall',
    rows: mk(30, 9, ' ').room(30, 9, 'ā').fill(1, 4, 28, 2, 'ē')
      .many('K', [[2, 1], [3, 1], [4, 1], [5, 1], [10, 1], [11, 1], [16, 1], [17, 1], [18, 1], [23, 1], [24, 1]])
      .many('D', [[7, 1], [13, 1], [20, 1], [26, 1]]).many('ī', [[8, 1], [14, 1], [21, 1], [27, 1]])
      .put(11, 7, 'č').many('ō', [[28, 3], [27, 5]])
      .put(3, 8, 'e').put(4, 8, 'e')
      .done(),
    warps: {
      '3,8': { to: 'quad', x: 5, y: 14, dir: 0 }, '4,8': { to: 'quad', x: 5, y: 14, dir: 0 },
      '7,1': { to: 'reading', x: 11, y: 11, dir: 3 }, '13,1': { to: 'procurement', x: 5, y: 6, dir: 3 },
      '20,1': { to: 'mess', x: 9, y: 9, dir: 3 }, '26,1': { to: 'tuberoom', x: 8, y: 7, dir: 3, travel: 'You go down one flight of stairs, minding your head.' },
    },
    signs: {
      '8,1': { say: 'READING ROOM. Open to the public. Under that, in pencil: "Has anyone told the public?"' },
      '14,1': 'PROCUREMENT. "If you want it, I have a form for it. If you need it, I have two."',
      '21,1': 'MESS HALL. Breakfast from eight. Somebody\'s pinned a blank card over the breakfast hours.',
      '27,1': 'DOWNSTAIRS: TUBE ROOM, GROUNDSKEEPING. If the floating stones are busy, please take the stairs. The floating stones aren\'t busy.',
    },
  };
  maps.reading = {
    name: 'The public reading room', sub: 'You can\'t browse. You have to ask',
    place: ['college'], music: 'books', amb: 'reading',
    rows: mk(24, 13, ' ').room(24, 13, 'ā').fill(11, 3, 2, 9, 'ē')
      .fill(1, 2, 9, 1, 'ū').fill(14, 2, 9, 1, 'ū').put(10, 2, 'ă')
      .many('ŏ', [[3, 6], [6, 6], [18, 5]]).many('ŭ', [[4, 6], [7, 6], [19, 5]]).many('ď', [[3, 7], [6, 5], [19, 6]])
      .put(15, 9, 'ĕ').put(16, 9, 'ĭ').put(18, 9, 'ų').put(7, 9, 'キ').put(8, 9, 'ŭ').many('ą', [[9, 4], [21, 7], [3, 10]])
      .put(11, 12, 'e').put(12, 12, 'e')
      .put(6, 6, 'Ꭶ').put(14, 9, 'Ꭷ')
      .done(),
    warps: { '11,12': { to: 'hall', x: 7, y: 2, dir: 0 }, '12,12': { to: 'hall', x: 7, y: 2, dir: 0 } },
  };
  maps.procurement = {
    name: 'Procurement', sub: 'One form or two',
    place: ['college'], music: 'books', amb: 'reading',
    rows: mk(12, 8, ' ').room(12, 8, 'ā')
      .many('K', [[2, 1], [3, 1], [4, 1], [7, 1], [8, 1], [9, 1]])
      .fill(3, 3, 6, 1, 'ħ').put(2, 3, 'ų').many('ŀ', [[1, 2], [10, 2], [10, 3], [10, 5]])
      .put(5, 7, 'e').put(6, 7, 'e')
      .put(10, 5, 'Ꭸ')
      .done(),
    warps: { '5,7': { to: 'hall', x: 13, y: 2, dir: 0 }, '6,7': { to: 'hall', x: 13, y: 2, dir: 0 } },
  };
  // "A hub of tubes on the first basement level ... A few secretaries keep it."
  maps.tuberoom = {
    name: 'The tube room', sub: 'Every chit gets where it\'s going', weather: false,
    place: ['college'], music: 'spells', amb: 'tubes',
    rows: mk(18, 9, ' ').room(18, 9, 'ā')
      .fill(2, 2, 14, 1, 'ę').fill(7, 2, 4, 1, 'Ꭱ')
      .many('į', [[3, 4], [8, 4], [13, 4]]).many('ĭ', [[4, 4], [9, 4], [14, 4]]).many('ų', [[6, 4], [11, 4]])
      .put(8, 8, 'e').put(9, 8, 'e')
      .done(),
    warps: { '8,8': { to: 'hall', x: 26, y: 2, dir: 0 }, '9,8': { to: 'hall', x: 26, y: 2, dir: 0 } },
  };
  // "At 8 a.m. the mess hall is empty: oolong, fresh shortbread, nobody to eat it."
  maps.mess = {
    name: 'The mess hall', sub: 'The table\'s laid for two hundred',
    place: ['college'], music: 'college', amb: 'mess',
    rows: mk(20, 11, ' ').room(20, 11, 'ā')
      .many('ć', [[2, 5], [4, 5], [6, 5], [12, 5], [14, 5], [16, 5], [2, 8], [4, 8], [6, 8], [12, 8], [14, 8], [16, 8]])
      .many('ŭ', [[3, 5], [5, 5], [7, 5], [13, 5], [15, 5], [17, 5], [3, 8], [5, 8], [7, 8], [13, 8], [15, 8], [17, 8]])
      .put(9, 2, 'ĉ').put(10, 2, 'ċ').put(14, 1, 'ĩ').many('K', [[3, 1], [4, 1], [5, 1]]).put(6, 2, 'Ր').put(7, 2, 'Ց')
      .put(9, 10, 'e').put(10, 10, 'e')
      .put(14, 2, 'Ꭲ').put(15, 2, 'Ꭳ').put(18, 2, 'Ꭴ').put(16, 8, 'Ꭵ')
      .done(),
    warps: { '9,10': { to: 'hall', x: 20, y: 2, dir: 0 }, '10,10': { to: 'hall', x: 20, y: 2, dir: 0 } },
  };

  // "The clinic: bumps and bruises below, surgery above." Snarfa is behind the curtain, and stays there.
  maps.clinic = {
    name: 'The Restoration clinic', sub: 'Bumps and bruises', music: 'healing', amb: 'clinic', place: ['college'],
    rows: mk(14, 10, ' ').room(14, 10, 'ā')
      .fill(1, 2, 5, 1, 'ż').many('ž', [[8, 3], [10, 3], [8, 7]]).put(12, 3, 'ź').put(2, 6, 'ŏ').put(3, 6, 'ŭ').put(3, 7, 'ď')
      .put(7, 1, 'D').put(8, 1, 'ī').put(6, 9, 'e').put(7, 9, 'e')
      .done(),
    warps: { '6,9': { to: 'quad', x: 30, y: 7, dir: 0 }, '7,9': { to: 'quad', x: 30, y: 7, dir: 0 }, '7,1': { to: 'study', x: 8, y: 11, dir: 3, travel: 'You go up the stairs. There are a great many stairs.' } },
    signs: { '8,1': { say: 'UP THE STAIRS, FIRST DOOR: SURGERY. ALL THE WAY UP: THE DEAN. PLEASE DON\'T MIX THEM UP.', learn: ['dean'] } },
  };
  // "The dean's study, Restoration. Up the spire. A small vestibule, a fairy at a desk. The dean reads." The next room is where the last
  // person at the karmic-restoration desk worked. It is Alistrassa's now, and the Dean has the key.
  maps.study = {
    name: 'The Dean\'s study', sub: 'Up the Restoration spire', music: 'healing', amb: 'reading', place: ['college'],
    rows: mk(18, 13, ' ').room(18, 13, 'ā').fill(0, 6, 18, 1, 'V').fill(0, 7, 18, 1, 'W').put(8, 6, 'ā').put(8, 7, 'Օ')
      .fill(1, 2, 5, 1, 'ū').fill(13, 2, 4, 1, 'ū').put(11, 1, 'ア').put(12, 1, 'ク').fill(6, 4, 6, 2, 'ē').put(8, 3, 'Ւ').put(9, 3, 'Փ')
      .put(2, 4, 'ŏ').put(3, 4, 'ŭ').put(14, 4, 'ŏ').put(15, 4, 'ŭ').many('ď', [[4, 5], [2, 10], [2, 11]]).many('ą', [[5, 3], [13, 5]])
      .put(11, 9, 'Ք').put(12, 9, 'Փ').many('ჶ', [[1, 9], [16, 9], [16, 11]])
      .put(8, 12, 'e').put(9, 12, 'e')
      .done(),
    warps: { '8,12': { to: 'clinic', x: 7, y: 2, dir: 0, travel: 'You go back down all the stairs.' }, '9,12': { to: 'clinic', x: 7, y: 2, dir: 0, travel: 'You go back down all the stairs.' } },
  };
  // "The dead wizard's library. Off the dean's study. A messy room; a ledger in blue ink with a splatter where the pen stopped; eighteen case
  // files, all deceased." The lens rig is Alistrassa's. That it's kept in here is made up.
  maps.karmic = {
    name: 'Karmic Restoration', sub: 'Please don\'t tidy anything', music: 'healing', amb: 'reading', place: ['college'],
    rows: mk(16, 10, ' ').room(16, 10, 'ā').fill(1, 2, 3, 1, 'ū').many('セ', [[5, 2], [6, 2]]).put(9, 2, 'ū').put(10, 2, 'ă')
      .put(3, 5, 'サ').put(4, 5, 'ŭ').put(3, 6, 'ď').put(12, 3, 'ケ').put(13, 3, 'ŭ').put(14, 3, 'コ').put(11, 6, 'シ').put(12, 6, 'ス')
      .many('ą', [[6, 4], [9, 7], [2, 8]]).put(1, 4, 'ჶ').fill(7, 5, 2, 4, 'ē')
      .put(7, 9, 'e').put(8, 9, 'e')
      .done(),
    warps: { '7,9': { to: 'study', x: 11, y: 2, dir: 0 }, '8,9': { to: 'study', x: 11, y: 2, dir: 0 } },
  };
  // "A slate-grey meadow with one scarlet figure in it." You can only get here by eating something.
  maps.meadow = {
    name: 'A slate-grey meadow', sub: 'You\'re asleep, probably', place: ['candywood'], dream: true, music: null, amb: 'meadow',
    rows: mk(22, 15, 'ツ').fill(10, 6, 2, 9, 'テ').fill(9, 5, 4, 1, 'テ')
      .many('ト', [[3, 2], [17, 1], [6, 7], [16, 9], [2, 11], [19, 12], [13, 1]]).many('ナ', [[1, 5], [2, 5], [7, 3], [15, 4], [16, 4], [20, 7], [5, 10], [6, 10], [14, 12], [18, 9], [3, 13], [8, 12]])
      .done(),
    warps: Object.fromEntries([10, 11].map((x) => [`${x},14`, { to: 'candywood', x: 34, y: 19, dir: 0, travel: 'The grey goes thin, and you can see candy trees through it. You wake up with moss on your face.' }])),
  };
  // Behind the curtain. "Snarfa is stable, and incapacitated." When he wakes at the table, he wakes here.
  maps.bedside = {
    name: 'Behind the curtain', sub: 'Somebody\'s asleep', music: 'healing', amb: 'clinic', place: ['college'],
    rows: mk(10, 8, ' ').room(10, 8, 'ā').put(1, 2, 'ż').put(2, 2, 'ż').put(5, 3, 'Ֆ').put(4, 4, 'ď').put(8, 2, 'ჶ')
      .put(4, 7, 'e').put(5, 7, 'e')
      .done(),
    warps: { '4,7': { to: 'clinic', x: 12, y: 4, dir: 0 }, '5,7': { to: 'clinic', x: 12, y: 4, dir: 0 } },
  };
  // "Reaction chambers, cauldrons, glass furnaces, glass boxes with something changing inside, a dark room behind black curtains."
  maps.labs = {
    name: 'Transmutation', sub: 'Don\'t lean on anything', music: 'spells', amb: 'labs', place: ['college'],
    rows: mk(20, 12, ' ').room(20, 12, 'ļ')
      .put(2, 3, 'ł').put(3, 3, 'ľ').many('ń', [[6, 3], [8, 3]]).fill(11, 2, 4, 1, 'ņ').put(12, 2, 'Ꭹ').put(17, 2, 'ŕ').put(18, 2, 'ř')
      .many('ň', [[2, 6], [2, 9], [17, 8]]).put(9, 6, 'ő').put(10, 6, 'ø').put(12, 7, 'œ')
      .many('ś', [[5, 8], [14, 5]]).many('š', [[6, 8], [15, 5]])
      .put(9, 11, 'e').put(10, 11, 'e')
      .done(),
    warps: { '9,11': { to: 'quad', x: 14, y: 24, dir: 0 }, '10,11': { to: 'quad', x: 14, y: 24, dir: 0 } },
  };
  // "An arena larger than the room that held it, a football field of pocked and singed stone under curling bleachers."
  maps.arena = {
    name: 'The Conjuration arena', sub: 'It\'s bigger than the tower it\'s in', music: 'spells', amb: 'arena', place: ['college'],
    rows: mk(26, 15, ' ').room(26, 15, 'ş')
      .fill(1, 2, 9, 1, 'ť').fill(16, 2, 9, 1, 'ť').put(12, 3, 'ţ').put(13, 3, 'ŧ').many('ŝ', [[2, 11], [3, 12], [23, 10], [22, 12]])
      .put(12, 14, 'e').put(13, 14, 'e')
      .done(),
    warps: { '12,14': { to: 'quad', x: 14, y: 7, dir: 0 }, '13,14': { to: 'quad', x: 14, y: 7, dir: 0 } },
    enter: [{ if: (S) => !S.flags.sawArena, then: [
      { do: (S) => { S.flags.sawArena = true; } },
      { who: '', say: 'You go through three doors, one behind another, into a tower thirty feet across. The room inside is far bigger than that. You go back out, and look at the tower, and come in again.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
    ] }],
  };

  // "The calmest room in the College. Rune-stone couches, tea, a writing room with ink and quills, intro texts, a seminar on the board."
  maps.abjuration = {
    name: 'Abjuration', sub: 'The calmest room in the College', music: 'books', amb: 'abjuration', place: ['college'],
    rows: mk(24, 13, ' ').room(24, 13, 'ā')
      .many('K', [[2, 1], [3, 1], [4, 1], [21, 1]]).put(22, 1, 'カ').put(20, 1, 'Ձ').put(16, 1, 'D').put(17, 1, 'ī')
      .fill(9, 4, 6, 5, 'ē').fill(2, 8, 4, 3, 'ē').put(11, 2, 'Լ').put(12, 2, 'Խ').put(11, 6, 'Ը').put(12, 6, 'Թ')
      .put(6, 9, 'Ժ').put(7, 9, 'Ի').put(15, 10, 'Ժ').put(16, 10, 'Ի')
      .put(19, 5, 'Ծ').put(20, 5, 'Կ').put(19, 8, 'Ծ').put(20, 8, 'Կ').many('Հ', [[18, 6], [21, 6], [22, 4], [18, 9]])
      .put(3, 5, 'Ղ').put(4, 5, 'Ճ').put(3, 9, 'Յ').many('ჶ', [[1, 11], [22, 11]]).put(13, 2, 'Մ')
      .put(11, 12, 'e').put(12, 12, 'e')
      .done(),
    warps: { '11,12': { to: 'quad', x: 38, y: 14, dir: 0 }, '12,12': { to: 'quad', x: 38, y: 14, dir: 0 }, '16,1': { to: 'stacks', x: 10, y: 13, dir: 3, travel: 'You go up the stairs.' } },
    signs: {
      '17,1': { say: 'THE ABJURATION LIBRARY, UP THE STAIRS. Under that, on a card in very neat capitals: DAMP.' },
      '3,9': { say: 'MIND THE CONE. The rug here covers a hole, thirty feet across at the top, that was melted into the floor. "RA, ONCE," says the sign. "PLEASE STOP ASKING HIM TO DO IT AGAIN."', src: 'Lore/The College of Mages.md' },
    },
    enter: [{ if: (S) => !S.flags.sawAbjuration, then: [
      { do: (S) => { S.flags.sawAbjuration = true; } },
      { who: '', say: 'The fire\'s lit, and there\'s a red velvet couch in front of it. There are runes on nearly everything else. If the College is ever attacked, this is the room that everybody runs to, and you can feel why.', src: 'Lore/The College of Mages.md' },
    ] }],
  };
  // Session Eight: the lights went out in here, and there was a fight, with salt, spores and squirrels. Who came, and why, is the table's, and nobody here knows.
  // That the salt and the mushroom are still here, and that a broken ward keeps out the light, is made up.
  maps.stacks = {
    name: 'The Abjuration library', sub: 'Up the stairs', music: 'books', amb: 'stacks', place: ['college'], weather: false,
    lightless: (S) => !S.flags.stacksLit,
    rows: mk(22, 15, ' ').room(22, 15, 'ā').fill(0, 9, 22, 1, 'V').fill(0, 10, 22, 1, 'W')
      .fill(2, 2, 7, 1, 'Ռ').fill(13, 2, 7, 1, 'Ռ').fill(2, 7, 5, 1, 'Ռ').fill(15, 7, 5, 1, 'Ռ').put(16, 7, 'Ս').put(9, 2, 'ă')
      .many('Շ', [[1, 5], [20, 5], [12, 2]]).put(10, 5, 'Պ').put(11, 5, 'Ջ')
      .put(4, 4, 'ŏ').put(5, 4, 'ŭ').put(16, 4, 'ŏ').put(17, 4, 'ŭ').many('ď', [[4, 5], [17, 5]]).many('ą', [[7, 5], [14, 4]])
      .put(10, 9, 'ā').put(11, 9, 'ā').put(10, 10, 'Ո').put(11, 10, 'Չ')
      .put(8, 12, 'Ն').put(18, 12, 'ŏ').put(19, 12, 'ŭ').many('ŀ', [[1, 13], [2, 13]])
      .put(10, 14, 'e').put(11, 14, 'e')
      .done(),
    warps: { '10,14': { to: 'abjuration', x: 16, y: 2, dir: 0, travel: 'You go back down the stairs.' }, '11,14': { to: 'abjuration', x: 16, y: 2, dir: 0, travel: 'You go back down the stairs.' } },
    enter: [(S, api) => (S.flags.sawStacks || S.flags.stacksLit ? [] : [
      { do: () => { S.flags.sawStacks = true; } },
      { who: '', say: api.sees() ? 'There\'s no light in the library at all. You can see in the dark, so you can tell that the lamps are whole, and that nobody\'s been up here for a while.' : 'There\'s no light in the library at all. It smells of paper, and also of something else, which is a bit like a wood in the autumn.' },
    ])],
  };

  // --------------------------------------------------------------- places
  // What can go on the map in your pack. `at` is a name in atlas.js, which
  // has the Cartographer's position for it, or a point in metres. `go` is
  // where you turn up. A place with no `go` is not built yet.
  // Under the City. Canon: "The City's sewers open into it, and a cave mouth sits near the Castle's cliff", and that the
  // College "keeps archaeologists and geologists on the question without closing it". How far down it goes is John's.
  // "Divination smelled of sage, sandalwood and incense ... Lamps beyond counting hung from ropes and sat on shelves, and there were plants everywhere."
  maps.divination = {
    name: 'Divination', sub: 'They knew you were coming', music: 'spells', amb: 'divination', place: ['college'],
    rows: mk(24, 12, ' ').room(24, 12, 'ā')
      .fill(11, 3, 2, 8, 'ē').many('K', [[2, 1], [3, 1], [4, 1], [7, 1], [16, 1], [19, 1], [20, 1], [21, 1]])
      .many('ჵ', [[2, 2], [5, 2], [8, 2], [14, 2], [17, 2], [21, 2], [3, 5], [9, 5], [15, 5], [20, 5], [6, 8], [17, 8]])
      .put(11, 4, 'ĕ').put(12, 4, 'ĭ').many('ŏ', [[3, 7], [18, 7]]).many('ŭ', [[4, 7], [19, 7]]).many('ď', [[3, 8], [19, 6]])
      .many('ჶ', [[1, 2], [6, 2], [13, 2], [22, 2], [1, 6], [22, 6], [1, 9], [8, 9], [15, 9], [22, 9]])
      .put(11, 11, 'e').put(12, 11, 'e')
      .put(17, 6, 'Ꭺ')
      .done(),
    warps: { '11,11': { to: 'quad', x: 30, y: 24, dir: 0 }, '12,11': { to: 'quad', x: 30, y: 24, dir: 0 } },
  };
  maps.tanners = {
    name: 'The Tanners', sub: 'On the hill', outdoor: true,
    place: ['tanners'], music: 'city', amb: 'tanners',
    rows: mk(36, 22, '.')
      .fill(0, 7, 36, 5, ':')
      .house(3, 2, 8, 3, '1', { door: 3, doorCh: 'd', windows: [1, 5, 6] }).house(14, 2, 7, 3, '4', { door: 3, doorCh: 'd', windows: [1, 5] }).house(24, 2, 9, 3, '1', { door: 4, doorCh: 'd', windows: [1, 2, 6, 7] })
      .house(6, 14, 7, 3, '4', { door: 3, doorCh: 'd', windows: [1, 5] }).house(20, 14, 9, 3, '1', { door: 4, doorCh: 'd', windows: [1, 2, 6, 7] })
      .put(18, 9, 'ჲ').put(29, 8, 'ჲ').many('L', [[6, 8], [15, 11], [25, 8], [29, 11]]).put(12, 7, 'S').put(2, 12, '$')
      .many('t', [[2, 6], [12, 5], [22, 5], [34, 5], [4, 13], [14, 13], [18, 13], [30, 13]]).many('T', [[1, 1], [12, 1], [22, 1], [34, 2], [3, 16], [16, 17], [32, 16], [1, 20], [15, 20], [30, 20], [34, 19]])
      .many(',', [[2, 4], [13, 3], [33, 4], [2, 14], [17, 15], [31, 18], [10, 20], [24, 20]])
      .put(16, 10, 'Ꮰ')
      .done(),
    warps: {
      ...Object.fromEntries([7, 8, 9, 10, 11].map((y) => [`35,${y}`, { to: 'quad', x: 22, y: 32, dir: 3, travel: 'You walk down the hill to the College.' }])),
      ...Object.fromEntries([7, 8, 9, 10, 11].map((y) => [`0,${y}`, { to: 'cliff', x: 17, y: 18, dir: 3, travel: 'You go round under the Castle wall, and down a great many steps.' }])),
    },
    signs: {
      '12,7': 'THE TANNERS. Under that: "Nobody has tanned any leather here for two hundred years. Kindly do not sniff."',
      '2,12': { say: 'TO THE CAVES. 311 STEPS. Under that, somebody\'s scratched "319."', mark: ['caves'] },
    },
    bumps: { locked: 'The brass knocker\'s in the shape of a hand. You feel that it doesn\'t want to shake yours. Nobody answers.' },
  };
  maps.cliff = {
    name: 'Under the Castle', sub: 'The foot of the cliff', outdoor: true,
    place: ['caves'], music: null, amb: 'cliff',
    rows: mk(34, 20, '.')
      .fill(0, 0, 34, 8, 'ლ').put(17, 7, 'მ')
      .fill(16, 8, 3, 12, '=')
      .put(21, 10, 'ჳ').put(22, 10, 'ჴ').put(13, 10, '$').put(8, 11, 'ჼ').put(9, 11, 'ჿ').put(5, 13, 'ჼ').put(6, 13, 'ჿ')
      .many('T', [[1, 9], [30, 9], [32, 12], [2, 17], [28, 17], [25, 18], [10, 18]]).many('t', [[4, 9], [12, 8], [26, 8], [29, 14], [3, 15], [23, 15], [13, 16]])
      .many(',', [[7, 9], [24, 12], [20, 14], [9, 16], [27, 11], [31, 16], [14, 18]])
      .done(),
    warps: { '17,7': { to: 'dig', x: 13, y: 14, dir: 3 }, '16,19': { to: 'tanners', x: 1, y: 10, dir: 1, travel: 'You climb back up all the steps. You count 319.' }, '17,19': { to: 'tanners', x: 1, y: 10, dir: 1, travel: 'You climb back up all the steps. You count 319.' }, '18,19': { to: 'tanners', x: 1, y: 10, dir: 1, travel: 'You climb back up all the steps. You count 319.' } },
    signs: { '13,10': { say: 'THE UKAVES. PROPERTY OF THE COLLEGE, AS FAR AS THE ROPE GOES. Under that: "We didn\'t choose the name."', mark: ['caves'], src: 'Lore/Places/The UKaves.md' } },
  };
  maps.dig = {
    name: 'The UKaves', sub: 'The College\'s dig', lightless: true, echo: 0.2, weather: false,
    place: ['caves'], music: null, amb: 'dig',
    rows: mk(28, 16, 'ა').fill(3, 4, 22, 9, 'ბ').fill(6, 3, 9, 1, 'ბ').fill(5, 13, 14, 1, 'ბ').fill(13, 13, 2, 3, 'ბ').fill(13, 0, 2, 4, 'ბ').fill(24, 4, 1, 3, 'ა').fill(3, 11, 2, 2, 'ა')
      .many('ნ', [[7, 4], [20, 4], [6, 11], [21, 11], [12, 7], [16, 13]]).put(7, 8, 'პ').put(8, 8, 'ჟ').put(18, 8, 'პ').put(19, 8, 'ჟ')
      .many('რ', [[4, 6], [23, 9], [10, 12]]).put(16, 4, 'ო').many('ს', [[3, 9], [22, 6], [17, 12], [24, 11]])
      .faces('გ').put(15, 4, 'Ꮨ').put(14, 4, 'Ꮩ').put(14, 3, 'Ꮪ').put(14, 2, 'Ꮪ').put(14, 1, 'Ꮪ').put(14, 0, 'Ꮪ').done(),
    warps: { '13,15': { to: 'cliff', x: 17, y: 8, dir: 0 }, '14,15': { to: 'cliff', x: 17, y: 8, dir: 0 }, '13,0': { to: 'tunnels', x: 23, y: 32, dir: 3 }, '14,0': { to: 'tunnels', x: 24, y: 32, dir: 3 } },
    enter: [(S) => (S.flags.lightOut ? [{ do: () => { S.flags.lightOut = false; } }, { who: '', say: 'There are lamps here, and you can see again. You relight your own, and then you just look at a wall for a while, because you can.', fx: 'match' }] : [])],
  };
  // No map has this, so you draw it: see `plans`.
  maps.tunnels = {
    name: 'The UKaves', sub: 'The upper tunnels', lightless: true, plan: true, echo: 0.3, weather: false, near: [40, 20, 9],
    place: ['caves'], music: null, amb: 'tunnels',
    rows: mk(48, 34, 'ა')
      .dig([[23, 33], [23, 27], [16, 27], [16, 22], [9, 22]], 'ბ').fill(4, 20, 7, 6, 'ბ')
      .dig([[16, 22], [16, 15], [9, 15], [9, 10]], 'ბ').fill(5, 7, 9, 4, 'ბ')
      .dig([[16, 15], [25, 15], [25, 8], [38, 8]], 'ბ').fill(36, 6, 7, 5, 'ბ')
      .dig([[25, 15], [25, 21], [32, 21], [32, 15], [40, 15], [40, 18]], 'ბ').fill(37, 18, 8, 6, 'ბ')
      .dig([[32, 8], [32, 15]], 'ბ').dig([[25, 8], [19, 8], [19, 4]], 'ბ').dig([[32, 21], [32, 27], [28, 27]], 'ბ').dig([[16, 27], [9, 27], [9, 31]], 'ბ')
      .dig([[41, 23], [41, 28], [44, 28], [44, 32]], 'ბ').dig([[42, 8], [45, 8], [45, 13]], 'ბ').fill(43, 11, 4, 5, 'ბ').put(44, 14, 'Ꮵ').put(45, 14, 'ჹ').put(43, 13, 'Ꮶ')
      .fill(5, 21, 2, 2, 'დ').many('ტ', [[8, 20], [10, 21], [4, 24], [9, 25], [7, 23]])
      .put(8, 7, 'უ').put(9, 7, 'ფ').put(39, 7, 'ქ').put(40, 21, 'ღ').put(41, 21, 'ყ').many('დ', [[43, 18], [44, 18], [44, 19]])
      .many('ს', [[5, 10], [13, 8], [36, 10], [42, 6], [37, 23], [19, 5], [29, 28], [10, 30], [12, 10], [33, 24], [42, 10]])
      .put(44, 32, 'ჺ').put(45, 32, 'ჺ').faces('გ').put(9, 23, 'Ꮫ')
      // the College's rope, from the dig to the hole: whoever took the other end in went down it
      .fill(24, 29, 1, 5, 'Ꮪ').put(24, 28, 'Ꮲ').fill(18, 28, 6, 1, 'Ꮨ').put(17, 28, 'Ꮩ').fill(17, 17, 1, 11, 'Ꮪ').put(17, 16, 'Ꮳ').fill(18, 16, 7, 1, 'Ꮨ').put(25, 16, 'Ꮴ')
      .fill(25, 10, 1, 6, 'Ꮪ').put(25, 9, 'Ꮳ').fill(26, 9, 19, 1, 'Ꮨ').put(45, 9, 'Ꮲ').fill(45, 10, 1, 4, 'Ꮪ').done(),
    warps: { '23,33': { to: 'dig', x: 13, y: 1, dir: 0 }, '24,33': { to: 'dig', x: 14, y: 1, dir: 0 }, '44,33': { to: 'sewer', x: 8, y: 20, dir: 3 }, '45,33': { to: 'sewer', x: 8, y: 20, dir: 3 } },
    tread: Object.fromEntries([[32, 21], [33, 21], [32, 22], [33, 22], [31, 21], [31, 22]].map(([x, y]) => [`${x},${y}`, 'hello'])),
  };
  maps.sewer = {
    name: 'Under the Tanners', sub: 'They built it for cows', lightless: true, echo: 0.24, weather: false,
    place: ['tanners'], music: null, amb: 'sewer',
    rows: mk(36, 24, 'ე')
      .fill(2, 3, 32, 4, 'ზ').fill(1, 7, 34, 3, 'თ').fill(1, 7, 17, 3, 'ი').fill(18, 7, 1, 3, 'ვ')
      .fill(2, 10, 32, 4, 'ზ').fill(1, 14, 34, 3, 'თ').fill(19, 14, 16, 3, 'კ').fill(18, 14, 1, 3, 'ვ')
      .fill(2, 17, 32, 4, 'ზ').fill(16, 17, 2, 2, 'ე').put(8, 21, 'წ').put(8, 22, 'ზ')
      .put(5, 3, 'შ').put(14, 3, 'ჩ').put(18, 11, 'ც').put(26, 17, 'ჭ').put(27, 17, 'ხ').put(31, 17, 'ჯ').put(30, 19, 'ჰ').put(24, 17, 'ჱ')
      .faces('ვ').many('ძ', [[10, 2], [22, 2], [29, 2]]).put(32, 19, 'Ꮬ').done(),
    warps: { '8,22': { to: 'tunnels', x: 44, y: 31, dir: 3, travel: 'You go down some steps. They don\'t look as if anybody built them.' } },
    enter: [(S) => (S.flags.lightOut ? [{ do: () => { S.flags.lightOut = false; } }, { who: '', say: 'There\'s a stove at the far end of the sewer, and it\'s lit. You\'re so glad to see it that you could cry. You light your lamp at it instead.', fx: 'match' }] : [])],
  };

  const places = {
    tanners: { sheet: 'city', name: 'The Tanners', at: [-420, -330], go: { map: 'tanners', x: 33, y: 9, dir: 2 }, src: 'Lore/Places/The Tanners.md',
      text: 'It\'s up on the hill, near the aristocracy. Don\'t sniff.', way: 'Go over the river to the College, and take the road up the hill, across from the arch.' },
    caves: { sheet: 'city', name: 'The cave mouth', at: 'The UKaves', go: { map: 'cliff', x: 17, y: 17, dir: 3 }, src: 'Lore/Places/The UKaves.md',
      text: 'It\'s at the foot of the Castle\'s cliff. The caves go deep, and nobody will say more than that.', way: 'Go through the Tanners, and down the steps. There are 311 of them, or 319.' },
    city: { sheet: 'shire', name: 'New Squishnesta', at: 'New Squishnesta', go: { map: 'square', x: 15, y: 9, dir: 0 }, src: 'Lore/New Squishnesta.md',
      text: 'This is the City. Every railway line starts here.' },
    squirreltree: { sheet: 'shire', name: 'The squirrel tree', at: 'Squirrel Tree', go: { map: 'road', x: 22, y: 8, dir: 3 }, src: 'Lore/Places/The Squirrel Tree.md',
      text: 'It\'s a landmark on the long walk to Hamlet.', way: 'Take the road out of the top of the square.' },
    hamlet: { sheet: 'shire', name: 'Hamlet', at: 'Hamlet', go: { map: 'hamlet', x: 24, y: 9, dir: 2 }, src: 'Lore/Places/Hamlet.md',
      text: 'Fewer than a hundred people live here, under a shiny mist.', way: 'Take the road out of the top of the square, and keep on past the squirrel tree.' },
    // "Under a day" from the City, and "a few hours" short of the lake, on the road to the Forest (Lore/Map Data.md). The exact spot is made up.
    lastfarm: { sheet: 'shire', name: 'The last farm', at: [28000, -12110], go: { map: 'lastfarm', x: 3, y: 9, dir: 1 }, src: 'Sessions/Session Eleven.md',
      text: 'There aren\'t any more farms after this one.', way: 'Take the Forest road, out of the east side of the square. It\'s most of a day\'s walk.' },
    lake: { sheet: 'shire', name: 'The goose lake', at: 'Giant Geese', go: { map: 'lake', x: 3, y: 12, dir: 1 }, src: 'Sessions/Session Eleven.md',
      text: 'Giant geese nest by the water.', way: 'It\'s a few hours past the last farm.' },
    // Session Eleven gives "at camp", on the road past the lake. The exact spot is made up.
    camp: { sheet: 'shire', name: 'The party\'s camp', at: [43310, -18225], go: { map: 'camp', x: 2, y: 12, dir: 1 }, src: 'Sessions/Session Eleven.md',
      text: 'There\'s a fire by the road, with two horses and a goose.', way: 'Go on past the goose lake.' },
    // `far`: how many kilometres off it is, for somewhere that is not on the sheet. The mark is where the way there leaves it.
    sharp: { sheet: 'shire', name: 'To the Sharp Forest', at: [50300, -21050], far: 4300, src: 'Lore/Map Data.md',
      text: 'The road there goes over plains, through scrub and woods, and over the mountains.', way: 'That part of the game isn\'t finished yet.' },
    // `rail`: hours by train. Nobody walks to a place that has it, there or back (Ash, 23 December). `line` is how you get there and back from the
    // map: the same train, fare and trolley that you find at the platforms. Without `leaves`, you go through the night.
    seaside: { sheet: 'shire', name: 'Seaside', at: [-31000, 32150], far: 320, rail: 9, go: { map: 'seaside', x: 15, y: 19, dir: 3 }, src: 'Sessions/Session Five.md',
      text: 'There\'s a beach here. People save up for the ticket.', way: 'The Seaside train goes there, when it\'s running. Ask at the Station.',
      line: (S) => (S.flags.netEnd ? { name: 'train', fare: 200, leaves: [7, 9], late: 'You sleep on the platform, and catch the morning train.', out: 'You spend the whole day on the train to Seaside, watching fields go by.', home: 'You ride all the way back up the line to the City.' }
        : { name: 'trolley', out: 'You pump the handle of Wren\'s trolley right through the night and most of the next day, all the way to Seaside.', home: 'You pump the handle of Wren\'s trolley right through the night and most of the next day, all the way back to the City.' }) },
    // The Cartographer has three candy forests, all guesses. This is the edge of the one the East Line goes by.
    candywood: { sheet: 'shire', name: 'The candy forest', at: [20300, 2400], go: { map: 'candywood', x: 18, y: 2, dir: 0 }, src: 'Lore/Places/Squishnestashire.md',
      text: 'You smell it before you see it.', way: 'Climb in an empty car on the East Line, and get down at the sixth stop.' },
    patch: { sheet: 'shire', survey: true, name: 'The sour patch', at: [20450, 3300], go: { map: 'candywood', x: 30, y: 19, dir: 0 }, made: true,
      text: 'You can\'t find it by looking. Taste the sour tree, then the sweet tree.' },

    board: { sheet: 'city', name: 'The Questing Board', at: 'Questing Board', go: { map: 'square', x: 17, y: 12, dir: 3 }, src: 'Lore/Places/The Questing Board.md',
      text: 'It\'s in the town square. Jobs are pinned here.' },
    drum: { sheet: 'city', name: 'The Tavern', at: 'The Battered Drum', go: { map: 'drum', x: 7, y: 8, dir: 3 }, src: 'Lore/Places/The Tavern.md',
      text: 'It\'s officially called the Battered Drum. Robert runs it.', way: 'It\'s on the square.' },
    store: { sheet: 'city', name: 'The General Store', at: 'General Store', go: { map: 'store', x: 5, y: 7, dir: 3 }, src: 'Lore/Places/The General Store.md',
      text: 'A bit of everything.', way: 'It\'s on the square.' },
    ellis: { sheet: 'city', name: 'Ellis\'s Shop', at: 'Ellis\'s Shop', go: { map: 'ellis', x: 5, y: 6, dir: 3 }, src: 'Lore/Places/Ellis\'s Shop.md',
      text: 'He makes spectacles. Mind your head on the beams.', way: 'It\'s at the bottom of the square, on this side of the red brick.' },
    well: { sheet: 'city', survey: true, name: 'The Well', at: [1010, 985], go: { map: 'well', x: 17, y: 12, dir: 3 }, src: 'Player Materials/Player Primer.md',
      text: 'A well, and whoever is sitting round it.', way: 'It\'s a little way in from the red brick.' },
    bills: { sheet: 'city', survey: true, name: 'Bill\'s block', at: [1570, 1185], go: { map: 'block', x: 12, y: 6, dir: 3 }, src: 'Lore/Places/The Red Line.md',
      text: 'A butcher, a baker and a candlestick maker, all in a row.', way: 'Go on east past the Well.' },
    oldest: { sheet: 'city', survey: true, name: 'The oldest street', at: [1185, 1125], go: { map: 'oldest', x: 16, y: 9, dir: 0 }, src: 'Lore/Places/The Don\'s House.md',
      text: 'This street\'s older than anything the Castle has written down. The Don lives here.', way: 'Go south from the Well, between the houses.' },
    library: { sheet: 'city', survey: true, name: 'The library', at: [1300, 1010], go: { map: 'library', x: 7, y: 8, dir: 3 }, src: 'Lore/Places/The Red Line.md',
      text: 'The sign says that it mends books.', way: 'It\'s at the end of the oldest street.' },
    manor: { sheet: 'city', survey: true, name: 'Millbank Manor', at: [852, 708], go: { map: 'manor', x: 14, y: 13, dir: 3 }, src: 'Lore/Places/The Red Line.md',
      text: 'It has the only lawn in the Red Line.', way: 'Go to the north-west corner by the Well, and up between the first two houses.' },
    lookout: { sheet: 'city', survey: true, name: 'Blink\'s corner', at: [1625, 1290], made: true,
      text: 'You can see both ends of the street from here. A lookout uses it.' },
    kitchens: { sheet: 'city', survey: true, name: 'The back of Bill\'s', at: [1600, 1130], src: 'Lore/Factions.md#the-butcher',
      text: 'There\'s a door behind the crates, and warm air comes under it.' },
    college: { sheet: 'city', name: 'The College of Mages', at: 'College of Mages', src: 'Lore/The College of Mages.md',
      text: 'It has six schools, with a spire each.', go: { map: 'quad', x: 22, y: 28, dir: 3 }, way: 'Go down Bridge Street and over the river, once somebody\'s mended the bridge.',
      later: { flag: 'bridged', way: 'Go down Bridge Street and over the river.' } },
    castle: { sheet: 'city', name: 'The Castle', at: 'Castle', src: 'Lore/Places/The Castle.md',
      text: 'This is the seat of culture and power.', way: 'It\'s over the river, and past the College. Somebody blew up the road. That part of the game isn\'t finished yet.' },
    bridge: { sheet: 'city', name: 'The broken bridge', at: 'Broken Bridge', src: 'Sessions/Session Six.md',
      text: 'There\'s a gap of fifteen feet in the middle of it.', way: 'Go down Bridge Street, on the west side of the square.',
      // `later`: what is different once that flag is set. `ink`: you did it yourself, so you are sure of it.
      later: { flag: 'bridged', ink: true, name: 'The mended bridge', text: 'There was a gap of fifteen feet in the middle of it. Now there\'s a train car in the gap. You put it there.' } },
    station: { sheet: 'city', name: 'The Train Station', at: 'Train Station', src: 'Lore/Questing Time! Geography.md',
      text: 'All the train lines meet here.', go: { map: 'station', x: 21, y: 21, dir: 3 }, way: 'Go up Station Road, on the north side of the square, between the Battered Drum and the General Store.' },
    // The Cartographer has a village at each of these, on its line, and no name on either. How the stops are counted is made up.
    weststop: { sheet: 'shire', name: 'West Line, last stop', at: 'Miller Fold', go: { map: 'weststop', x: 18, y: 7, dir: 0 }, made: true,
      text: 'They grow cabbages here, and nothing else. The village has no name.', way: 'Climb in an empty car on the West Line, at the Train Station.' },
    northstop: { sheet: 'shire', name: 'North Line, fourth stop', at: 'Tallythorpe', go: { map: 'northstop', x: 17, y: 13, dir: 3 }, made: true,
      text: 'They grow onions here, and nothing else. The village has no name either.', way: 'Climb in an empty car on the North Line, at the Train Station.' },
    redline: { sheet: 'city', name: 'The Red Line', at: [1130, 1100], src: 'Lore/Places/The Red Line.md',
      go: { map: 'well', x: 2, y: 11, dir: 1 },
      text: 'The official map has nothing here but three words: "of no interest". You decide what goes in.', way: 'Go south from the square, between the two houses, and over the red brick.' },
    depot: { sheet: 'city', name: 'The Red Line Depot', at: 'Red Line Depot', src: 'Lore/Places/The Red Line Depot.md',
      text: 'It\'s rusty, and half of it isn\'t used.', go: { map: 'depot', x: 19, y: 1, dir: 0 }, way: 'It\'s on the far edge of the Red Line. Go on through Bill\'s block.' },
  };
  // What the official sheet has printed where the Red Line should be: "to the College's mapmakers it's just a ghetto of no interest".
  const blanks = [{ sheet: 'city', at: [1130, 1240], text: 'of no interest', src: 'Lore/Places/The Red Line.md' }];

  // --------------------------------------------------------------- subjects
  // What you can ask people about, besides the places on your map. You have to
  // hear of a thing before you can ask: a `learn` list on a line, a sign, a
  // flyer or a rumour. Each person's answers are under `about`, below.
  const topics = {
    runes: { name: 'Runes', kind: 'things' },
    darkroom: { name: 'The library that went dark', kind: 'things' },
    squirrel: { name: 'Your squirrel', kind: 'things' },
    piano: { name: 'The piano', kind: 'things' },
    greater: { name: 'The greater rune', kind: 'things' },
    figures: { name: 'The figures that change', kind: 'things' },
    lenses: { name: 'The night of the lenses', kind: 'things' },
    ra: { name: 'The sun god', kind: 'people' },
    redlady: { name: 'The Red Lady', kind: 'people' },
    tommy: { name: 'Tommy Two Cheeks', kind: 'people' },
    hours: { name: 'The night the moon stood still', kind: 'things' },
    crates: { name: 'The staircase of crates', kind: 'things' },
    sleeper: { name: 'The man under the squirrel tree', kind: 'people' },
    snarfa: { name: 'Snarfa', kind: 'people' },
    dean: { name: 'Dean Alistair', kind: 'people' },
    party: { name: 'The party', kind: 'people' },
    finnegan: { name: 'Finnegan Bramblebush', kind: 'people' },
    bartholomew: { name: 'Bartholomew Groundshaker', kind: 'people' },
    bill: { name: 'Bill the Butcher', kind: 'people' },
    don: { name: 'The Don', kind: 'people' },
    ruby: { name: 'Ruby', kind: 'people' },
    bramblebeard: { name: 'Bramblebeard', kind: 'people' },
    millbank: { name: 'The Millbanks', kind: 'people' },
    feast: { name: 'Feast Week', kind: 'things' },
    count: { name: 'The short count', kind: 'things' },
    armour: { name: 'The man in black armour', kind: 'people' },
    families: { name: 'The five families', kind: 'things' },
    ceding: { name: 'The third that was given up', kind: 'things' },
    candy: { name: 'Candy', kind: 'things' },
    trains: { name: 'The trains', kind: 'things' },
    maps: { name: 'The official map', kind: 'things' },
    geese: { name: 'Giant geese', kind: 'things' },
    floor: { name: 'The floor in Hamlet', kind: 'things' },
    township: { name: 'Hamlet, the township', kind: 'things' },
    petition: { name: 'The petition', kind: 'things' },
    stops: { name: 'Stops with no names', kind: 'things' },
    deadpost: { name: 'Letters that never came', kind: 'things' },
    pills: { name: 'The bad pills', kind: 'things' },
    nets: { name: 'What is in the nets', kind: 'things' },
    sand: { name: 'The sand trade', kind: 'things' },
    dig: { name: 'The dig', kind: 'things' },
    sewers: { name: 'The sewers', kind: 'things' },
    admiral: { name: 'Admiral', kind: 'people' },
    halfway: { name: 'Halfway', kind: 'people' },
    mist: { name: 'The shiny mist', kind: 'things' },
    war: { name: 'The war', kind: 'things' },
    sky: { name: 'The night the sky went white', kind: 'things' },
    moon: { name: 'The Moon', kind: 'things' },
    chits: { name: 'Chits', kind: 'things' },
    tea: { name: 'The pot of tea', kind: 'things' },
    elementals: { name: 'Elementals', kind: 'things' },
    dragon: { name: 'The invisible dragon', kind: 'things' },
  };

  /** Somebody you can ask. `first` is said once, `again` after that. `extra` goes in the menu above "Leave". */
  const meet = (id, first, again, extra = []) => [
    (S) => { const met = S.flags['met:' + id]; S.flags['met:' + id] = true; return met ? [].concat(again) : first; },
    { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, ...extra, { label: 'Leave.', leave: true }] },
  ];

  // ------------------------------------------------------------- the party
  // They belong to their players. Three rules, and check-world.mjs holds the
  // game to the first two:
  //   1. They say only what the logs say they said: `quote(words, session)`.
  //      A line their player has written or passed goes in as
  //      `{ say: '...', approved: 'the player, the date' }`.
  //   2. Everything else is narration, with who: '', of what the log shows.
  //   3. Nothing here tells what the table kept private, and nothing you do
  //      changes them.
  const quote = (say, session, file) => ({ say, quote: session, src: file || `Sessions/${session}.md` });
  const tell = (say, more) => ({ who: '', say, ...more });
  // Drafts that the players asked to have put in as they were written, so that they
  // can try them in the game. Any of them can still be changed by the player.
  const said = (say, player) => ({ say, approved: `${player}, through Ash, 23 December 2026, to try in the game` });
  /** The one thing somebody asks a stranger. Two answers, and what each does. */
  const asks = (line, ...answers) => ({ label: 'Do you want to ask me anything?', then: [
    line, { menu: answers.map(([label, ...then]) => ({ label, leave: true, then })) },
  ] });
  const s11 = 'Session Eleven';

  // Where everybody is: map, x, y, and which way they face. Winkel is far down
  // the coast, so he is not here yet. Ember's player has left the campaign.
  const stands = {
    pudge: ['camp', 12, 8, 1],
    patsy: ['camp', 12, 9, 1],
    iter: ['camp', 15, 6, 0],
    alistrassa: ['camp', 18, 8, 2],
    lark: ['camp', 23, 10, 3],
    bob: ['camp', 20, 6, 3],
  };

  const party = [
    { id: 'pudge', name: 'Pudge', voice: { pace: 0.86, loud: 0.95 }, sheet: 'Player Sheets/Pudge.md',
      look: { size: 'xl', skin: '#c99a78', hair: '#4a3428', top: '#8a5f3c', legs: '#5b4436', club: true, bandage: true },
      talk: meet('pudge', [
        tell('A half-giant sits by the fire with a bone as long as you are across his knees. There are leaves bound over a bite.'),
        quote('I promise I\'m not scary.', 'Session Six'),
        said('You can sit. There is room. I checked.', 'Alyssa'),
      ], said('You are still in one piece. Good.', 'Alyssa'), [
        asks(said('Did you eat today?', 'Alyssa'), ['Yes.', tell('Pudge nods.')], ['Not yet.', tell('Pudge frowns. He clearly thinks you should.')]),
      ]),
      shrug: [tell('Pudge thinks about it for longer than you expected, and shakes his head.'), said('That is a question for the College.', 'Alyssa')],
      about: {
        crates: { steps: [said('Munge and I made that. We only wanted to reach a box. It is a good staircase.', 'Alyssa')], src: 'Sessions/Session Two.md' },
        sleeper: { steps: [tell('He looks across the fire, at the tall man who is looking up at the sky.'), said('He was cold. So I carried him.', 'Alyssa')], src: 'Sessions/Session Seven.md' },
        party: { steps: [quote('Bob is a strategic resource.', 'Session Seven'), said('I was told to watch them. Now I would do it anyway.', 'Alyssa')], src: 'Player Sheets/Pudge.md' },
        geese: { steps: [tell('He puts a hand over the leaves on his bite.'), said('They were very big. I do not say that often.', 'Alyssa')], src: 'Sessions/Session Eleven.md' },
        sharp: { steps: [quote('This is the farthest I\'ve stepped from the Shire.', s11), tell('He looks down the road, where there is more of it.')] },
        college: { steps: [said('They gave me the armour. It is good armour.', 'Alyssa')], src: 'Player Sheets/Pudge.md' },
      } },
    { id: 'alistrassa', name: 'Alistrassa', voice: { pitch: 1.45, throat: 1.1, pace: 1.05 }, sheet: 'Player Sheets/Alistrassa.md',
      look: { size: 'l', skin: '#f0d9c4', hair: '#e8dcb8', top: '#5a6fb0', legs: '#46568a', robe: true, ears: true, glasses: true, cut: 'long' },
      talk: meet('alistrassa', [
        tell('A six-foot high elf in College robes holds a lens up to the fire, and then a second lens behind it.'),
        tell('She tells you that her name is Alistrassa.'),
        quote('Alice for short.', 'Session Two'),
        said('Hello. Sorry. Hold this lens. By the edge. Thank you. Who are you?', 'Athena'),
      ], said('You again. Good. You held it properly.', 'Athena'), [
        { label: 'Could you help me with something?', then: [
          quote('I will help you with this if you will help me with that.', 'Session Two'),
          tell('Neither of you has anything that needs doing tonight. It is late.'),
        ] },
        asks(said('How do you do that? Just sit down, and then be sitting?', 'Athena'),
          ['It takes practice.', tell('She nods, and does not look any more relaxed.')], ['I have never thought about it.', tell('She looks at you with open envy.')]),
      ]),
      shrug: [tell('She slides a different lens across, looks at you through it, and slides it back.'), said('That one is out of focus. Ask me another.', 'Athena')],
      about: {
        geese: { steps: [tell('There is a blunderbuss on the grass beside her. She has worked out which end is which.'), quote('I cast Gun.', s11), said('I had it backwards. The gun, not the goose. I would like that written down correctly.', 'Athena')], src: 'Sessions/Session Eleven.md' },
        college: { steps: [said('I have a desk. I had just got it how I like it.', 'Athena')], src: 'Player Sheets/Alistrassa.md' },
        party: { steps: [quote('I\'m glad I have all of you.', s11)] },
        city: { steps: [tell('This is her first night outside the City since she moved there. She is looking up at the stars.'), said('There are more of them out here. I keep counting, and losing my place.', 'Athena')], src: 'Sessions/Session Eleven.md' },
      } },
    { id: 'iter', name: 'Iter', voice: { pitch: 1.12, pace: 0.88, breath: 1.7 }, sheet: 'Player Sheets/Iter Bravus.md',
      look: { size: 'm', skin: '#6f6a8c', hair: '#1d1a24', top: '#f2ece0', legs: '#e3dacb', robe: true, ears: true, cut: 'long', shades: true, parasol: true, mould: true },
      talk: meet('iter', [
        tell('A dark elf in a long white dress, with sunglasses on, at night. Her parasol is dripping. It has not rained.'),
        { if: (S) => S.health > 0, then: [
          quote('Are you okay? Are you hurt?', 'Session Six'),
          said('Hold still. This will smell of cellars, and then you will feel better.', 'Aera'),
          tell('She breathes a cloud of spores over you. It does smell of cellars, and you do feel better.', { src: 'Player Sheets/Iter Bravus.md' }),
          { do: (S, api) => { api.heal(1); } },
          tell('There is room by the fire, if you want to sleep.'),
        ], else: [said('Darling, you look dreadful. Sit. Mind the dress, it is alive in places.', 'Aera')] },
      ], [quote('We were attacked by basically nothing this whole time.', s11), quote('After that one time in the library. And the munchkins.', s11)], [
        asks(said('And who have you been disobeying lately?', 'Aera'),
          ['Nobody.', tell('She looks disappointed in you, as far as you can tell through the sunglasses.'), quote('Oh, darling, that\'s ridiculous. Can\'t you give us a moment of your time to explain?', 'Her sheet', 'Player Sheets/Iter Bravus.md')], ['Nearly everybody.', tell('She smiles, and makes room for you by the fire.')]),
      ]),
      shrug: said('No, darling. Ask me something dull.', 'Aera'),
      about: {
        party: { steps: [said('I would not call it a party, darling. Nobody was invited.', 'Aera')], src: 'Player Sheets/Iter Bravus.md' },
        city: { steps: [said('They leave the lights on all night. I take it personally.', 'Aera')], src: 'Player Sheets/Iter Bravus.md' },
        mist: { steps: [
          tell('She winces, as if somebody a long way off had played a wrong note.', { src: 'Sessions/Session Zero.md' }),
          { if: (S) => S.race === 'drau', then: [tell('You know the one.')] },
        ], src: 'Sessions/Session Zero.md' },
        geese: { steps: [tell('She looks over at the horse with the scar. It is standing up.'), said('One of them got into the horse. I put back what I could.', 'Aera')], src: 'Sessions/Session Eleven.md' },
      } },
    { id: 'lark', name: 'Lark', voice: { pace: 1.05 }, sheet: 'Player Sheets/Lark Myca Roux.md',
      look: { size: 's', skin: '#5a3328', hair: '#2b1c22', top: '#4b3a5c', legs: '#3a2c48', wings: true, cut: 'leafy', tattoo: '#a06be0', rig: true, cloak: '#8c6a5a' },
      talk: meet('lark', [
        tell('A small fae with purple markings is leaning on a giant goose. The goose is asleep. She is talking to it anyway.'),
        said('Oh, hello! This is my goose. We met today. We are taking it slowly.', 'Robyn'),
      ], [said('The goose remembers you. I can tell. It did not wake up.', 'Robyn'), quote('Karma\'s bent, because karma\'s mushrooms.', 'Session Six')], [
        { label: 'I have got a squirrel now. Do you want to see?', if: (S) => !!S.flags.squirrel, then: [(S) => (S.flags.squirrelTaught ? [
          said(`How is ${S.flags.squirrel}? Is it eating? It should always be eating.`, 'Robyn'),
          tell(`${S.flags.squirrel} goes to see the other five, and comes back with something that it did not have before.`, { made: true }),
        ] : [
          tell('She is holding out both hands before you have finished asking.', { made: true }),
          said('Oh, look at you! What is it called?', 'Robyn'),
          tell(`You tell her that it is called ${S.flags.squirrel}.`, { made: true }),
          said(`Hello, ${S.flags.squirrel}. This is Larry, and Curly, and Yes, and No, and that one is The Bald One, I Think.`, 'Robyn'),
          tell(`${S.flags.squirrel} goes in under her cloak. The heap of squirrels gets bigger, and turns over.`, { made: true }),
          said('Now I have to count them all again. Six. Seven? One of those was my elbow.', 'Robyn'),
          tell(`When ${S.flags.squirrel} comes out, it smells of mushrooms, and it looks very pleased with itself.`, { made: true }),
          said('They have taught it how to ask for things. It is going to be so much more use to you now. And it is going to want things.', 'Robyn'),
          { do: (S2) => { S2.flags.squirrelTaught = true; } },
          tell(`From now on, ${S.flags.squirrel} is a bigger help when you roll for something.`, { made: true }),
        ])] },
        { label: 'How many squirrels do you have?', then: [said('There are five. Count them for me? I keep getting a different number.', 'Robyn')] },
        asks(said('Have you got any mushrooms on you? Any kind. I am not fussy.', 'Robyn'),
          ['No, sorry.', tell('She does not seem to mind. She tells the goose.')], ['I am not sure.', tell('She looks at you with a great deal more interest.')]),
      ]),
      shrug: said('Ooh. No. Do you want to hold a squirrel?', 'Robyn'),
      about: {
        geese: { src: 'Sessions/Session Eleven.md', steps: [
          said('A meal a day and an adventure. I would have taken that deal.', 'Robyn'),
          tell('That is what she has promised the goose.'),
          { if: (S) => S.flags.gooseHome, then: [tell('You tell her about the one on the hayrick, and the egg. She listens to all of it.')] },
        ] },
        sharp: { steps: [quote('Have you ever heard of the Sharp Forest, huh, buddy?', s11), tell('That was to the goose. Then she turns to you.'), said('My family are from there. No, I am not calling them. I know what they would say.', 'Robyn')], src: 'Player Sheets/Lark Myca Roux.md' },
        lake: { steps: [tell('There were three more, laid down in a clearing under leaves. She had put the leaves on herself.')], src: 'Sessions/Session Eleven.md' },
      } },
    { id: 'bob', name: 'Bob', voice: { pitch: 0.92, pace: 0.88, breath: 1.8 }, sheet: 'Player Sheets/Baeon "Bob" Oberoni.md',
      look: { size: 'l', skin: '#d0a184', hair: '#e8e4e2', beard: '#efebea', cut: 'bald', top: '#e4dcd8', legs: '#c4b8c0', robe: true, hunch: true, moth: true },
      talk: meet('bob', [
        tell('A very tall man in a ragged robe is standing outside the light, looking up. There is no moon tonight. A moth is going round his head.'),
        quote('What the fuck am I doing here?', 'Session Zero', 'Character Logs/Baeon Bob Oberoni.md'),
      ], [tell('He is still looking up.'), said('You came back. I do that.', 'Ash')], [
        asks(said('Do you play the cowbell?', 'Ash'), ['Yes.', tell('He nods slowly. He looks pleased.')], ['No.', tell('He nods slowly, as if there is still time.')]),
      ]),
      shrug: [tell('He thinks hard about it.'), said('I would have to know that first.', 'Ash')],
      about: {
        sleeper: { steps: [said('I went to sleep under a tree. I woke up on a sofa. I thought it was a very good tree.', 'Ash')], src: 'Sessions/Session Seven.md' },
        moon: { steps: [tell('He looks at the place in the sky where the moon would be.'), said('She is up there. You cannot see her tonight. That is not the same as not being there.', 'Ash')], src: 'Sessions/Session Eleven.md' },
        geese: { steps: [tell('He is cleaning a dagger on the grass.'), said('Three of them. I do not know how. I never know how.', 'Ash')], src: 'Sessions/Session Eleven.md' },
        party: { steps: [said('They keep coming back for me. I keep coming back too.', 'Ash')], src: 'Player Sheets/Baeon "Bob" Oberoni.md' },
      } },
    // Not a player's character, but John's, and with things to be careful of. He says nothing.
    { id: 'patsy', name: 'Faun', sheet: 'Sessions/Session Eleven.md',
      look: { size: 'm', skin: '#c79a72', hair: '#6b4a30', top: '#5f7a4a', legs: '#7a5a3c', horns: true, hooves: true, cut: 'tuft' },
      talk: [
        tell('A faun is folding leaves for the big man\'s bite. He smells of evergreen and pine.', { src: 'Sessions/Session Eight.md' }),
        tell('He looks at you, and at your hands, and goes back to the leaves.'),
      ] },
  ].map((p) => ({ ...p, party: true, map: stands[p.id][0], x: stands[p.id][1], y: stands[p.id][2], dir: stands[p.id][3] }));

  // ------------------------------------------------- the Red Line's people
  const list = ['eager', 'polite', 'dark', 'pickles', 'grudge'];
  const fed = (S) => list.filter((id) => S.flags['fed:' + id]).length;
  const hands = ['decimal', 'blink', 'later'];
  const counted = (S) => hands.filter((id) => S.flags['hand:' + id]).length;
  // The greater light rune. `r` is { over, held, lit, spare, name }, from the engine: how it went, how many of the six halves held, and who drew the rest.
  const greaterEnd = (S, api, r) => {
    const again = 'The ink\'s still wet, so you can start again whenever you like.', her = (say, mood) => ({ who: 'Penny', say, made: true, mood });
    if (r.over === 'full') return [{ who: '', say: 'There are already two people kneeling on the stone with brushes. A greater rune only takes two. You can have a go when they\'ve finished.', made: true }];
    if (!r.over) return [];
    if (r.over === 'left') return [{ who: '', say: `You put down your brush, and get up. Half a rune doesn't do anything, so it fades. ${again}`, made: true }];
    if (r.over === 'lost' || r.over === 'half') return [{ who: '', say: `${r.over === 'half' ? `${r.name} has put down the other brush, and gone` : `${r.name} hadn't heard from you for a while, and has finished without you`}. Half a rune doesn't do anything, so it fades. ${again}`, made: true }];
    if (!r.lit) return [
      { who: '', say: `${r.held > 2 ? 'The rune shines for about as long as it takes to say "oh". Then it goes out, one line at a time.' : 'The lines sit there on the stone, looking wet. Nothing else happens, and then they fade.'} ${r.held === 1 ? 'Only one of the six halves held' : r.held ? `${['', '', 'Two', 'Three'][r.held]} of the six halves held` : 'None of the six halves held'}, and it needs four.`, made: true, fx: 'back' },
      r.spare ? her(r.held > 2 ? 'That was NEARLY it. Did you see it? Do you want to go again? I want to go again.' : 'That\'s all right. Mine wobbled as well. Do you want to go again?') : { who: '', say: again, made: true },
    ];
    const first = !S.flags.greaterDone, job = S.quests.bigrune && S.quests.bigrune < 3;
    return [
      { do: () => { S.flags.greaterDone = true; S.flags.greatLight = api.dawn(); S.flags.runeLight = Math.max(S.flags.runeLight || 0, api.dawn()); S.flags.lightOut = false; if (first) { S.flags.greaterWith = r.name; api.give('folio'); } } },
      { who: '', say: `${r.held === 6 ? 'All six halves hold, and they close up without a gap.' : 'It isn\'t perfect, but it holds.'} The light starts in the middle of the stone, and goes out along every line that you and ${r.name} drew. Then it goes on, over the lawn, and up the spires, and in at all the windows.`, made: true, fx: 'shimmer' },
      { who: '', say: 'For one night, nobody on the quad needs a lamp. Somebody opens a window, and shouts to ask if it\'s morning. Somebody else shouts back that it isn\'t, but not to waste it.', made: true },
      ...(r.spare ? [her('It worked. It WORKED. That\'s the biggest thing I\'ve ever written, and I only wrote half of it!', 'pleased')] : []),
      ...(first ? [{ who: '', say: `A greater rune is signed by both of the people who drew it. You sign the sheet, under ${r.name}'s name. There's a little of the light left on your hands. It'll last until morning, and you can see by it anywhere.`, made: true }]
        : [{ who: '', say: 'There\'s a little of the light left on your hands. It\'ll last until morning, and you can see by it anywhere.', made: true }]),
      ...(job ? [
        r.spare ? her('Here\'s one silver and fifty copper. It\'s the prize money I got for coming third in Handwriting. I was going to buy a lamp with it.') : { who: '', say: 'Penny has come out on to the step of the Abjuration spire, with a blanket round her, to look at it. She gives you one silver and fifty copper, and goes on looking.', made: true },
        { do: () => { api.earn(150); api.setQuest('bigrune', 3); api.shift('college', 1, 'You lit up the College\'s quad for a night.'); } },
      ] : first ? [{ do: () => { api.earn(50); } }, { who: '', say: 'Somebody has left a cup of squash and fifty copper at the edge of the stone. There\'s a note under the cup. It says "THANK YOU, I FOUND MY OTHER SHOE".', made: true }] : []),
    ];
  };
  const drawGreater = { greater: greaterEnd };
  const brushUp = (S, api) => (api.night() ? [] : [{ do: () => { api.untilDark(); } }, { who: '', say: 'You wait on the grass until it\'s dark, and mix the ink.', made: true }]);
  const RUNEJOB = [
    { label: 'Do you ever draw bigger ones?', if: (S) => !!S.flags['rune:light'] && !S.quests.bigrune, leave: true, then: [(S, api) => bigIdea(S, api)] },
  ];
  const bigIdea = (S, api) => [
    { say: 'I want to. There\'s a greater rune for light. It\'s the same rune as ours, but it\'s as big as a room, and it would light up the whole quad for a night.', made: true },
    { learn: ['greater'], say: 'It takes two people. You each draw half of every line, at the same time. Then you both sign it, and that\'s called countersigning. It means that if it goes wrong, it\'s both of you.', src: 'Lore/Magic System.md' },
    { say: 'The lines can\'t cross a join, or the light gets out through it. The new stone in the lawn is all one piece, so it hasn\'t got any joins. There\'s a sign that says to keep off it. I thought that we could be quick.', made: true },
    { menu: [
      { label: 'I\'ll draw the other half.', leave: true, then: [
        { do: () => api.setQuest('bigrune', 2) },
        { say: 'Really? Then meet me at the stone, in the middle of the quad, when it\'s dark. You wouldn\'t see if it had worked in the daytime.', made: true, mood: 'pleased' },
        { say: 'If you\'ve got a friend who wants to do it with you, that\'s fine. I\'ll watch from the step. If you haven\'t, it\'s me.' }] },
      { label: 'Not today.', leave: true, then: [{ do: () => { if (!S.quests.bigrune) api.setQuest('bigrune', 1); } }, { say: 'All right. It\'s been a stone for a year. It\'ll still be a stone tomorrow.', made: true }] },
    ] },
  ];

  // The bean bag on the quad (bag.js, and beanBag in engine.js). `r` is how it went: { played, best, last, full }.
  // The record is twenty-one kicks, which is what Tibb has always said. Everything here is made up.
  // The piano. `r` is { over, keys, men }, from the engine: how it went, how many keys still work, and the names of the other players.
  const haulJob = { haul: (S, api, r) => {
    const again = 'If you want to carry it, the piano and Barrow are in the yard by the Well.';
    if (r.over === 'full') return [{ who: 'Barrow', say: 'There are four people on this piano. It\'s only got four corners. Wait for the next go.', made: true }];
    if (!r.over) return [];
    if (r.over === 'left') return [{ who: '', say: `You put your end of the piano down, and walk away. ${again}`, made: true }];
    if (r.over === 'lost') return [{ who: '', say: `The others have carried the piano on without you, because they hadn't heard from you for a while. ${again}`, made: true }];
    const n = r.keys, crew = r.men.length ? `You and ${r.men.length > 1 ? `${r.men.slice(0, -1).join(', ')} and ${r.men[r.men.length - 1]}` : r.men[0]}` : 'You and Barrow';
    if (S.flags.pianoDone) return [
      { do: () => api.travel('mess', 8, 3, 1) },
      { who: '', say: `${crew} have got the piano to the mess hall. ${n} of its keys still work.`, made: true },
      { who: 'Mrs Hallow, the cook', say: 'You did this once already, and you came back to help. Here\'s fifty copper, and don\'t argue.', made: true }, { do: () => api.earn(50) },
    ];
    return [
      { do: async () => { S.flags.pianoDone = true; S.flags.pianoKeys = n; if (n < 60) S.flags.pianoGaps = true; await api.travel('mess', 8, 3, 1); } },
      { who: '', say: `${crew} put the piano down in the mess hall. ${n} of its 88 keys still work.`, made: true },
      ...(n >= 70 ? [
        { who: 'Mrs Hallow, the cook', say: 'Look at that. It\'s still a piano. The last thing I had brought over that river was a dresser, and it came as firewood.', made: true },
        { who: 'Mrs Hallow, the cook', say: 'There are two hundred places laid in this hall, and at breakfast you can hear every single person chew. Now I\'ll have a tune on instead.' },
      ] : n >= 45 ? [
        { who: 'Mrs Hallow, the cook', say: 'Well, most of it\'s here. I\'ve had worse things than that arrive with a bow on.', made: true },
        { who: 'Mrs Hallow, the cook', say: 'There are two hundred places laid in this hall, and at breakfast you can hear every single person chew. A tune with some holes in it will still cover that.' },
      ] : [
        { who: 'Mrs Hallow, the cook', say: 'I ordered a piano, and you\'ve brought me a sideboard that hums.', made: true },
        { who: 'Mrs Hallow, the cook', say: 'Never mind. There are two hundred places laid in this hall, and at breakfast you can hear every single person chew. If somebody hits that hard enough, I won\'t.' },
      ]),
      { who: 'Mrs Hallow, the cook', say: `I said I'd pay two silver, and five copper more for every key that works. That's ${200 + 5 * n} copper. Go on, play something.`, made: true },
      { do: () => { api.earn(200 + 5 * n); api.setQuest('piano', 2); api.shift('college', 1, 'You brought a piano to the College\'s mess hall.'); } },
    ];
  } };
  const carryIt = { label: 'Carry the piano to the College. (Other players can help)', if: (S) => S.quests.piano === 1 && S.flags.bridged, leave: true, then: [haulJob] };
  const carryAgain = { label: 'Help somebody else to carry a piano. (Other players can help)', if: (S) => S.quests.piano === 2, leave: true, then: [haulJob] };
  const takePiano = { label: 'I\'ll carry your piano.', if: (S) => !S.quests.piano && S.flags.bridged, then: [{ do: (S, api) => api.setQuest('piano', 1) }, { say: 'Good. Barrow will help you, and you should bring a friend if you have one. Talk to either of us when you\'re ready to lift it.' }] };

  const bagGame = { bag: (S, api, r) => {
    if (r.full) return [{ who: '', say: 'There are six people playing with the bean bag already. There isn\'t room for one more, but you can watch.' }];
    if (!r.played) return [];
    const n = r.best, first = !S.flags.bagPlayed; S.flags.bagPlayed = true;
    if (n > 21 && !S.flags.bagWon) return [
      { do: (S2) => { S2.flags.bagWon = true; } },
      { who: 'Tibb', say: `That was ${n} kicks! We only ever got to twenty-one, and I think I counted some of those twice.`, made: true },
      { who: 'Orsa', say: `I counted too. It really was ${n}. That's the new record, and it's yours.` },
      { who: 'Tibb', say: 'You get to keep the old bean bag, then. It\'s a tradition. It starts today.' },
      { do: () => { api.give('beanbag'); api.shift('college', 1, 'You beat the bean bag record on the College quad.'); } },
      { who: '', say: 'Tibb gives you the old bean bag with both hands. There are more stitches in it than cloth.' },
    ];
    return [{ who: 'Tibb', made: true, say: n > 21 ? `${n} kicks! You don't even look tired. I'm tired, and I was only counting.`
      : first ? `${n === 0 ? 'That was no kicks' : `That was ${n} kicks`}. That's really good, for a first go.`
        : n < 10 ? `That was ${n} kicks. Everybody's bad at it until they're good at it. I'm still waiting.`
          : n < 16 ? `That was ${n} kicks! We'd have been shouting by then. We shout at ten.`
            : `That was ${n} kicks! You nearly got our record. I stopped breathing.` }];
  } };
  const playBag = { label: 'Can I play with the bean bag?', then: [
    (S) => (S.flags.bagPlayed ? [] : [
      { who: 'Tibb', say: 'Yes! Stand there. When the bag comes down to your foot, kick it. Don\'t kick it before that. I always kick it before that.', made: true },
      { who: 'Orsa', say: 'If you kick it cleanly, it flies nicely for the next person. If you only just get it, it goes all over the place.' },
    ]), bagGame,
  ] };
  // The other bean bag, in the town square, with the lamplighters. The number to beat is still Tibb and Orsa's.
  const squareGame = { bag: (S, api, r) => {
    if (r.full) return [{ who: '', say: 'There are six people playing with the bean bag already. There isn\'t room for one more, but you can watch.' }];
    if (!r.played) return [];
    const n = r.best, first = !S.flags.bagPlayed; S.flags.bagPlayed = true;
    if (n > 21 && !S.flags.sockWon) return [
      { do: (S2) => { S2.flags.sockWon = true; } },
      { who: 'Posy', say: `That was ${n} kicks! Two students over at the College can only do twenty-one, and they've told everybody about it.`, made: true },
      { who: 'Bess', say: `I counted it too, and it was ${n}. You should have the bean bag. I'll make us another one. I've got plenty of socks.` },
      { do: () => api.give('sockbag') },
      { who: '', say: 'Bess gives you the bean bag. It\'s still warm from being kicked.' },
    ];
    return [{ who: 'Posy', made: true, say: n > 21 ? `${n} kicks! People have stopped shopping to watch you.`
      : first ? `${n === 0 ? 'That was no kicks' : `That was ${n} kicks`}. That's fine for a first go. On my first go I kicked Bess.`
        : n < 10 ? `That was ${n} kicks. We can go again. The lamps don't need us until it gets dark.`
          : n < 16 ? `That was ${n} kicks! That's a good one. Bess and I usually drop it before that.`
            : `That was ${n} kicks! The best anybody's done at the College is twenty-one. You nearly had them.` }];
  } };
  const playSquare = { label: 'Can I play with the bean bag?', then: [
    (S) => (S.flags.bagPlayed ? [] : [
      { who: 'Posy', say: 'Yes, come and stand in the ring. When the bag comes down to your foot, kick it. If you kick too early, you\'ll miss it.', made: true },
      { who: 'Bess', say: 'A clean kick makes it easier for the next person. A bad one makes it harder. There\'s room for six, if you\'ve got friends with you.' },
    ]), squareGame,
  ] };
  const askOr = (extra) => ({ menu: [{ label: 'Ask about...', then: [{ ask: true }] }, ...extra, { label: 'Leave.', leave: true }] });
  // What Penny says about a rune that you have drawn: see rune.js for what `r` has in it.
  const rated = (r) => [{ made: true, mood: r.bonus > 1 ? 'pleased' : undefined, say: r.led ? 'I did most of that one. It doesn\'t matter. Everybody starts with somebody else\'s hand on the pen.'
    : r.bonus > 2 ? 'That\'s the flick! You did the flick! It took me weeks to get that!'
      : r.bonus > 1 ? 'Oh, that\'s neat. If you finish the line faster, you\'ll have the flick as well.'
        : r.flick ? 'The line wobbles, but the flick at the end is really good. You can\'t teach that. I\'ve tried.'
          : r.bonus ? 'I can read that, and so will the ink. Go slowly round the bends, and then finish fast.' : 'Well, it\'s a rune. I\'ve handed in worse than that, and passed.' }];
  const RUNENAMES = { light: 'The light rune', mend: 'The mending rune', ward: 'The ward' };
  const practise = (S) => [{ say: 'Which rune do you want to practise? I\'ve got lots of paper.', made: true }, { menu: [
    ...Object.keys(RUNENAMES).map((id) => ({ label: `${RUNENAMES[id]}.`, if: (S2) => !!S2.flags[`rune:${id}`], leave: true, then: [{ rune: { id, lesson: true }, pass: rated, away: [] }] })),
    { label: 'Never mind.', leave: true }] }];
  const dampEnd = (how) => [{ do: (S, api) => { S.flags.dampEnd = how; api.earn(300); api.setQuest('damp', 11); api.shift('college', 1, 'You put the Abjuration library right.'); } },
    { who: '', say: 'He counts three silver into your hand. Then he picks up the bucket, looks round for somewhere to put it, and puts it back where it was.' }];
  // Ellis's three pairs. Each went to the wrong person, and each of them is being polite about it.
  const pairs = { specsmoke: 'The dark pair. (They make it look like evening)', specnear: 'The close-up pair. (You can see your own nose)', specfar: 'The far-off pair. (You can see the Castle)' };
  const wearers = ['decimal', 'blink', 'kathy'];
  const allOf = (S, key) => wearers.every((id) => S.flags[key + ':' + id]);
  const eyes = (id, { has, wants, no, how, yes }) => [
    { label: 'How are the new spectacles?', if: (S) => S.quests.specs === 1 && !S.flags['specs:' + id], leave: true, then: [
      ...how, { do: (S, api) => { S.flags['specs:' + id] = true; api.give(has); return allOf(S, 'specs') ? [{ who: '', say: 'That\'s all three pairs. Now you have to work out who needs which.', made: true }] : []; } },
    ] },
    { label: 'Try these on.', if: (S) => S.quests.specs === 1 && S.flags['specs:' + id] && !S.flags['fits:' + id], leave: true, then: [
      { menu: [
        ...Object.entries(pairs).map(([pair, label]) => ({ label, if: (S) => S.items[pair] > 0, leave: true, then: pair === wants ? [
          { do: (S, api) => { api.take(pair); S.flags['fits:' + id] = true; } }, ...yes, { say: 'They pinch.' },
          { do: (S, api) => { if (allOf(S, 'fits')) { api.reach('specs', 2); return [{ who: '', say: 'That\'s everybody wearing the right pair. Go and tell Ellis what they said.', made: true }]; } return []; } },
        ] : pair === has ? [{ say: 'Those are the ones I just gave you.' }] : no })),
        { label: 'In a minute.', leave: true },
      ] },
    ] },
  ];
  const petitionEnd = (end) => ({ do: (S) => { S.flags.petEnd = end; S.flags.petDay = Math.floor(S.clock / 24); } });
  const printIt = { label: 'Could you print this?', if: (S) => S.quests.petition === 3, leave: true, then: [
    { who: '', say: 'Errata reads the petition. Errata reads all of the names.' },
    { say: 'Two villages we\'ve never heard of have signed this. And a cat.', made: true },
    { say: 'People here think Squishnestashire\'s one farmer with a bad attitude. People there think we\'re a heap of sugar with knives. How many copies do you want? Don\'t answer. It\'s a lot.' },
    { menu: [
      { label: 'Print it. (Copies go out in the crates)', leave: true, then: [
        { who: '', say: 'The copies go out hidden in the empty crates on their way back to Squishnestashire. Nobody ever checks an empty crate.', fx: 'press' },
        petitionEnd('press'), { do: (S, api) => { api.take('petition'); api.setQuest('petition', 4); api.shift('families', 1, 'The Red Line printed Hamlet\'s petition for you.'); api.shift('homesteaders', 1, 'There\'s a copy of the petition in every crate in Squishnestashire.'); } },
      ] },
      { label: 'Let me think about it.', leave: true, then: [{ say: 'Good. That\'s what the chairs are for.' }] },
    ] },
  ] };
  const redline = [
    { id: 'bill', map: 'butchers', x: 7, y: 2, dir: 0, name: 'Bill', faction: 'families',
      look: { size: 'd', skin: '#efb793', hair: '#c9c2bb', top: '#d8574f', legs: '#4a3a3a', apron: true, beard: '#c9c2bb' },
      talk: [(S, api) => {
        const q = S.quests.doors || 0, n = fed(S), left = S.items.parcel || 0;
        const missed = { label: 'You missed a door. There\'s a boarded-up house by the Well.', if: (S2) => S2.flags.missedMet && !S2.flags['fed:missed'] && !(S2.flags.missedTold && S2.items.parcel), leave: true, then: [
          { say: 'The boarded-up one? By the Well? There\'s somebody living in there?' },
          { say: 'I thought they\'d gone. I\'d got it into my head they\'d gone, and I never went up and knocked.' },
          { say: 'Here. Take them the big parcel. No, hang on, let me do the string again. Say it\'s from Bill. Say I\'m sorry. No, don\'t tell them I said that. Just see they get it.' },
          { do: (S2) => { S2.flags.missedTold = true; api.give('parcel'); } },
        ] };
        if (q < 2) return [
          { say: q === 1 ? 'You took my flyer! Come here, let me look at you. Two good arms, and you can read. You\'ll do, love.' : 'In, in, you\'re letting the warm out! It\'s Feast Week. Are you hungry? You look hungry. You look like you walked here. Who let you walk here on an empty stomach?', src: 'Lore/Factions.md#the-butcher', learn: ['feast'] },
          { say: 'Now, I\'ve got five parcels of meat for five doors, and the one boy I had to carry them has gone off with the cart. That\'s lovely meat, that is. Tomorrow it won\'t be.', made: true },
          { say: 'You don\'t take any money, and you don\'t write anything down. If anybody says thank you, tell them it\'s Feast Week. If they say they couldn\'t possibly, tell them Bill says they could.', src: 'Lore/Factions.md#feast-week' },
          { menu: [
            { label: 'I\'ll take the parcels round.', leave: true, then: [
              { do: () => { for (let i = 0; i < 5; i++) api.give('parcel'); api.setQuest('doors', 2); } },
              { say: 'Good! Three doors on this street, and two up by the Well. Look for the ones that seem lived in, you\'ll know. And don\'t bring me any back.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'Not now.', leave: true },
          ] },
        ];
        if (q === 2 && n < 5) return [{ say: left ? `Still ${left} to go? It's three doors on this street and two up by the Well, all told. Go on, while it's fresh. You can come back and get warm after.` : 'No parcels left, and there\'s still a door to do? Then somebody had two. Good. They\'ll have needed it. Here\'s another, and don\'t you go asking them about it.' },
          { if: () => !left, then: [{ do: () => api.give('parcel') }] }, askOr([missed])];
        if (q === 2) return [
          { say: 'All five! Well done, you. And everybody\'s had some? Look at me. Nobody got missed?' },
          { menu: [
            { label: 'One was. There\'s a boarded-up house by the Well.', if: missed.if, leave: true, then: missed.then },
            { label: 'Nobody was missed.', if: (S2) => !S2.flags.missedMet || !!S2.flags['fed:missed'] || !!S2.flags.missedTold, leave: true },
            { label: 'Say nothing about the boarded-up house.', if: missed.if, leave: true },
          ] },
          { say: 'Here, six silver. Put your hand out. That\'s for your legs, not for the meat. Nobody pays for meat this week, and nobody gets paid for it.' },
          { do: () => { api.earn(600); api.setQuest('doors', 3); } },
          { if: (S2) => S2.flags['fed:missed'], then: [{ do: () => api.shift('families', 1, 'You took a parcel to the boarded-up house by the Well, which Bill had missed.') }] },
        ];
        return [{ say: 'There you are, love! Sit down. Eat something. Eat that.' }, askOr([missed])];
      }],
      shrug: 'You\'re asking a butcher. Have a sausage.',
      about: {
        feast: { src: 'Lore/Factions.md#feast-week', say: ['Feast Week? It\'s older than me. It\'s older than the bricks. If you had more than you needed, you opened your door, and in they all came.', 'They call it Bill\'s week round here, and I tell them to pack it in. It isn\'t mine. I\'ve just got the biggest oven.'] },
        bill: { made: true, say: ['Me? What\'s to know? I\'m Bill! I like feeding people, and I don\'t like being told they\'re not hungry. And I\'ve got a very sharp knife. For the meat.'] },
        finnegan: { src: 'Lore/Factions.md#the-butcher', say: ['Finnegan. I owe that man a week\'s wages, you know. I\'d like him to come in and get them.', 'I\'d like that very much.'] },
        don: { src: 'Lore/Factions.md#the-butcher', say: ['Oh, he\'s a gentleman, the Don. Somebody needs provisions, he sends them to me. I don\'t ask him what they\'re for, and he doesn\'t ask me what they cost. Lovely manners.'] },
        redline: { made: true, say: ['My gran called it Munchkinland till the day she died, and she\'d have clipped your ear for calling it anything else. I just call it home. The rest is brickwork.'] },
        candy: { src: 'Lore/Factions.md#the-butcher', say: ['I wanted to be a confectioner, did you know that? These hands! You wouldn\'t think it, would you? But I had a way with sugar.', 'Still have. Anyway. I\'ve got this counter to wipe down.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: (S) => ({ college: ['Two young people from the College came in with your map and a measuring stick, and they measured my counter. Thin as string, the pair of them. I gave them a pie.', 'You should\'ve come to me before you gave them that map. I\'d rather you\'d asked.'], library: ['Your map\'s up in the library window, and I\'m on it! It says BILL, in letters, and there\'s a sausage! I\'ve been telling everybody who comes in. I\'m telling you, and you drew it!'], don: ['I hear there was a map of us, and now the Don\'s seen to it that there isn\'t. Well. That\'s one way to keep a place tidy.'], winnie: ['Winnie showed me your map. You\'ve drawn the whole third we gave up, and my gran\'s house is on there. I had to go and see to something in the back.'] }[S.flags.mapEnd] || ['Is that your map? Give it here, let me see. Oh. You\'ve not put anybody on it.', 'No, you leave it like that, love, if it\'s all the same to you. Mind the grease.']) },
        families: { made: true, say: ['Family? I\'ve got my boy, and my sister, and everybody on this street, whether they like it or not.'] },
      } },
    { id: 'bambi', map: 'block', x: 19, y: 5, dir: 0, name: 'Bambi', faction: 'families',
      look: { size: 's', skin: '#f1c6a4', hair: '#d98a4a', top: '#f0d7e2', legs: '#8a5a6a', apron: true, cut: 'bun' },
      talk: meet('bambi', [
        { say: 'I\'m Bambi the Baker. Put your money away. Nobody pays in Feast Week.', src: 'Lore/Factions.md#feast-week', learn: ['feast'] },
        { say: 'This bun\'s plain. That one\'s plain with a hole in. That one\'s for Bill, and if you touch it he\'ll be nice about it, and you\'ll never forget it.', made: true },
      ], { say: 'What\'ll it be? Plain, or plain with a hole in?' }, [
        { label: 'What\'s in this sweet?', if: (S) => S.quests.pills === 1, leave: true, then: [
          { who: '', say: 'Bambi doesn\'t take it from you. She sniffs it from a long way off, and then from closer.', made: true },
          { say: 'That sweet\'s been pressed, not boiled. It\'s chalk, with peppermint to hide the chalk. And the sugar\'s been scraped off something else first.' },
          { say: 'There\'s sap in there too. Real sap. You can\'t make that. You have to go and get it from a tree, and the trees are in the candy forest.', src: 'Lore/Places/Squishnestashire.md', mark: ['candywood'] },
          { say: 'The candied squash comes from out that way, on the East Line. I always know when a load\'s come in. The whole street smells like a birthday.', mark: ['station'] },
          { do: (S, api) => api.setQuest('pills', 2) },
          { say: 'Whoever pressed this has never baked a thing in their life. You wouldn\'t DO that to a peppermint.', mood: 'cross' },
        ] },
        { label: 'Take a plain one.', then: [{ who: '', say: 'It\'s bread. It\'s the first thing you\'ve had on this street that isn\'t sweet, and you hadn\'t known how much you wanted that.', made: true }] },
      ]),
      shrug: 'I start work at three in the morning. By the time I hear any news, it\'s yesterday\'s.',
      about: {
        bill: { src: 'Lore/Places/The Red Line.md', say: ['Bill\'s next door. I do the pastry for his pies, and he does the filling. If anybody asks which of us is the better cook, we both say him.'] },
        feast: { made: true, say: ['In Feast Week, nobody writes anything down. My bookkeeper goes away for it. She says it\'s for her nerves.'] },
        candy: { made: true, say: ['I don\'t do candy. I do bread.', 'People come in from the candy shops and look at my bread as if it\'s let them down. I still do bread.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['Some of my flour comes in through the depot. The rest comes in some other way, and it\'s got a lovely flavour, and I don\'t ask.'] },
        war: { src: 'Sessions/Session One.md', say: ['They come round collecting, and they say it\'s for the war. I say, is it our war? They say, sign here.'] },
      } },
    { id: 'kathy', map: 'block', x: 26, y: 5, dir: 0, name: 'Kathy', faction: 'families',
      look: { size: 's', skin: '#d99e78', hair: '#3a2a3c', top: '#6f8f7a', legs: '#46574c', cut: 'long' },
      talk: meet('kathy', [
        { say: 'I\'m Kathy. I make candlesticks. Yes, that\'s a butcher next door, and yes, that\'s a baker.', src: 'Lore/Places/The Red Line.md' },
        { say: 'Go on, say the rhyme. Everybody gets to say it once.', made: true },
      ], { say: 'You\'ve already said the rhyme. Once is all you get.' }, eyes('kathy', { has: 'specfar', wants: 'specsmoke',
        how: [{ say: 'They\'re lovely. I can see a candlestick in a window at the far end of the street. It\'s one of mine.', made: true }, { say: 'I\'ve also walked into four candlesticks that are right here.' }, { who: '', say: 'Kathy holds the spectacles out to you, and misses your hand.' }],
        no: [{ say: 'I can see the wick. I can see the INSIDE of the wick.', made: true }, { who: '', say: 'There\'s a small smell of burning.' }, { say: 'That was my eyebrow. These aren\'t the ones.' }],
        yes: [{ who: '', say: 'Kathy lights a candle and looks at it through the dark lenses. Then she goes on looking at it.', made: true }, { say: 'There\'s a blue bit at the bottom of the flame. I\'ve made nine thousand candlesticks, and nobody ever told me.' }] })),
      shrug: 'I only know candlesticks. If you can\'t stand a candle in it, ask somebody else.',
      about: {
        bill: { made: true, say: ['Bill bought forty candlesticks off me, the year nobody else was buying. He hasn\'t got forty candles.', 'He thinks I haven\'t noticed.'] },
        feast: { made: true, say: ['In Feast Week there\'s a candle in every window. That\'s my part of it. Look down the street tonight.'] },
        ellis: { made: true, say: (S) => (S.quests.specs >= 3 ? ['I went back to tell Ellis that my new spectacles pinch. He shook my hand.'] : ['Ellis says my candles are too bright. I say his shop\'s too far underground.']) },
        well: { src: 'Player Materials/Player Primer.md', say: ['I put a candle by the Well now and then. The feyfolk like it, and it\'s the only place round here where nobody\'s selling anything.'] },
        families: { made: true, say: ['I sell to all five families. You can\'t threaten a person while you\'re choosing candlesticks. I\'ve seen them try.'] },
        sky: { made: true, say: ['The night the sky went white, you could\'ve seen the whole street without one candle. You don\'t forget a night like that, in my trade.'] },
      } },
    { id: 'decimal', map: 'block', x: 36, y: 7, dir: 2, name: 'Decimal', faction: 'families',
      look: { size: 's', skin: '#8a5a3c', hair: '#231a22', top: '#4f8fa8', legs: '#3a3550', hat: 'cap', hatCol: '#c8c04a' },
      talk: [(S, api) => (S.quests.count === 1 && !S.flags['hand:decimal'] ? [
        { say: 'Deuce sent you. Deuce sends everyone. The bag\'s got two hundred and forty in it. I counted it, I counted it again, and I tied it.', made: true },
        { say: 'You think I can\'t count? Go on, then. Here\'s tonight\'s bag, and it\'s the same again. You count it.' },
        { check: { stat: 'int', dc: 5, label: 'Count the corner\'s take', planned: true },
          pass: [{ who: '', say: 'You get two hundred and forty, and a button. Decimal hadn\'t mentioned the button, because it isn\'t money.' }],
          fail: [{ who: '', say: 'You get two hundred and thirty-eight, and then two hundred and forty-one.' }, { say: 'It\'s two hundred and forty. You were doing well, up to a hundred.' }] },
        { who: '', say: 'Decimal ties the bag with a knot you\'ve never seen before, and won\'t let go of it until the runner comes.' },
        { do: () => { S.flags['hand:decimal'] = true; } },
        { say: 'Later carries it from here. Blink watches Later. That\'s all there is to it.' },
      ] : [{ say: S.quests.count >= 2 ? 'I said there was two hundred and forty in that bag, and there was. Tell everyone.' : 'I\'m counting.' }, askOr(eyes('decimal', { has: 'specsmoke', wants: 'specnear',
        how: [{ say: 'They\'re lovely. Tell Ellis they\'re lovely. I put them on, and it was evening. I took them off, and it wasn\'t.', made: true }, { say: 'I did that eleven times. I have to take them off to count.' }],
        no: [{ say: 'There are four hundred and twelve tiles on the Castle roof. One\'s loose.', made: true }, { say: 'I can\'t find my hands.' }],
        yes: [{ say: 'There\'s WRITING on these coins.', made: true }, { who: '', say: 'Decimal reads a copper, and then the next one, and then all of them. They all say the same thing.' }, { say: 'I always thought it was a pattern.' }] }))])],
      shrug: 'Four hundred and six. You tried to make me lose my place, and I didn\'t.',
      about: {
        count: { made: true, say: ['The bag\'s never short when it leaves me. It\'s only short when they say it is.'] },
        ellis: { made: true, say: ['Ellis\'s shop is four steps down, with six rows of spectacles, and he\'s sold one pair. I went in to count.'] },
        ruby: { src: 'Lore/Factions.md#the-corner-crew', say: ['Ruby keeps a book of what every corner earns. She checks my numbers against it. They\'ve never been different.'] },
        candy: { made: true, say: ['I count the candy. I don\'t eat it. You can\'t do both.'] },
      } },
    { id: 'blink', map: 'block', x: 21, y: 18, dir: 3, name: 'Blink', faction: 'families',
      look: { size: 's', skin: '#f0c9a8', hair: '#a8452c', top: '#8a4f7a', legs: '#4a3a52', cut: 'tuft' },
      talk: [(S, api) => (S.quests.count === 1 && !S.flags['hand:blink'] ? [
        { say: 'I\'m the lookout. I look at things. I watched that bag from Decimal\'s hand to the end of the street.', made: true },
        { check: { stat: 'ins', dc: 5, label: 'Is Blink telling the truth?', planned: true },
          pass: [{ who: '', say: 'You wait for Blink to look away, the way liars do. It doesn\'t happen. In all the time you\'re standing there, Blink doesn\'t even blink.' }],
          fail: [{ who: '', say: 'You look away first. Everybody does.' }] },
        { say: 'I watched Later carry that bag the whole way. He didn\'t stop once. He did sneeze.' },
        { do: () => { S.flags['hand:blink'] = true; } },
      ] : [{ say: S.quests.count >= 2 ? 'I saw you go in to Deuce, and I saw you come out.' : 'I can see you.' }, askOr(eyes('blink', { has: 'specnear', wants: 'specfar',
        how: [{ say: 'I can see my nose. I can see ALL of it. I watched it for an hour, and it didn\'t do anything.', made: true }, { say: 'They\'re lovely spectacles. I keep them in my pocket, where they\'re safe.' }],
        no: [{ say: 'Who put the sun out?', made: true }, { say: 'Not these. I couldn\'t see a thing. Somebody could\'ve said I\'d blinked.' }],
        yes: [{ say: 'There\'s a man on the depot wall, and he\'s got odd socks on. He doesn\'t know.', made: true }, { who: '', say: 'You look. You can just about see that there\'s a wall. You take Blink\'s word for the socks.' }] }))])],
      shrug: 'I didn\'t see that.',
      about: {
        maps: { made: true, say: (S) => (S.marks.lookout === 'ink' ? ['You drew me on your map. I saw you do it. The whole point of me was that nobody knew I was here.'] : ['Are you drawing a map? Don\'t draw me. If I\'m on a map, I\'m not a lookout. I\'m a landmark.']) },
        ellis: { made: true, say: ['Ellis asked me to read the bottom line of his chart. I read him what it said on the back.'] },
        count: { made: true, say: ['I watched the bag the whole way, and I never saw anybody touch it. That\'s what\'s wrong with it.'] },
        party: { src: 'Sessions/Session Three.md', say: ['I saw smoke over the depot, the night of the shooting. I\'m not saying who I saw under it.'] },
      } },
    { id: 'later', map: 'well', x: 31, y: 8, dir: 0, name: 'Later', faction: 'families',
      look: { size: 's', skin: '#c98d62', hair: '#1f1a1e', top: '#c8743a', legs: '#33424f', hat: 'cap', hatCol: '#4a5a78', hold: 'bag' },
      talk: [(S, api) => (S.quests.count === 1 && !S.flags['hand:later'] ? [
        { say: 'They call me Later because I\'m always on time. It was funny when I was six.', made: true },
        { say: 'I carry the bag from Decimal up to Ruby\'s people. I don\'t open it. I wouldn\'t know how. Look at that knot.' },
        { check: { stat: 'wis', dc: 5, label: 'Look at the knot', planned: true },
          pass: [{ who: '', say: 'It\'s Decimal\'s knot, and it\'s only been tied once. The string has just the one crease in it.' }],
          fail: [{ who: '', say: 'You try to undo the knot, to see if anybody could. You can\'t. So Later probably couldn\'t either.' }] },
        { do: () => { S.flags['hand:later'] = true; } },
      ] : [{ say: 'I\'m on time. I\'m always on time. Ask anyone.' }, askOr([])])],
      shrug: 'Can\'t stop. Well, I can stop. I\'m early.',
      about: {
        ruby: { src: 'Lore/Factions.md#the-corner-crew', say: ['I hand the bag in at Ruby\'s door, and I hear a pencil. That\'s as near to her as I get.'] },
        count: { made: true, say: ['The bag weighs the same at both ends. I\'ve carried it every night for a year. My arm would know.'] },
        bills: { made: true, say: ['Bill\'s is four minutes from here. Three if there are pies.'] },
      } },
    { id: 'minnie', map: 'well', x: 27, y: 9, dir: 0, name: 'Minnie Crotchet', faction: 'families', made: true,
      look: { size: 's', skin: '#e8b896', hair: '#d8d4dc', top: '#7a4a6a', legs: '#4a3a52', cut: 'bun' },
      talk: [(S) => {
        const q = S.quests.piano || 0, met = S.flags['met:minnie']; S.flags['met:minnie'] = true;
        const menu = { menu: [takePiano, carryIt, carryAgain, { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q === 2) return [{ say: S.flags.pianoKeys >= 70 ? 'I hear that my piano got to the College with nearly all its keys. Sit up straight. That was very nicely done.' : S.flags.pianoKeys >= 45 ? 'I hear that my piano lost a few keys on the way. So did my last pupil, and he\'s playing in public now.' : `I hear that my piano has ${S.flags.pianoKeys} keys left. My song only needs nine of them. I hope they're the right nine.`, made: true }, menu];
        if (q === 1) return [{ say: 'The piano goes to Mrs Hallow, in the mess hall at the College. Lift with your knees, and don\'t let anybody lean on the high notes.', made: true }, menu];
        return [
          ...(met ? [] : [{ say: 'I teach the piano. I\'ve taught everybody on the Red Line to play the same song. It\'s the only one I know, but they all know it very well.', made: true, learn: ['piano'] }]),
          { say: S.flags.bridged ? 'I\'m moving up two flights of stairs, and my piano isn\'t. Mrs Hallow has bought it, for the mess hall at the College. All it needs is somebody to carry it there.' : 'I\'m moving up two flights of stairs, and my piano isn\'t. Mrs Hallow at the College has bought it, but it can\'t get over the river until somebody mends the bridge.', made: true }, menu];
      }],
      shrug: 'I couldn\'t tell you. Have you been practising?',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['It\'s gone to a good home. I keep putting my tea down where it used to be.'] : ['It\'s older than I am, and it\'s been dropped less often. Eighty-eight keys, and I\'ve wiped jam off every one.']) },
        feast: { made: true, say: ['In Feast Week, somebody always asks me to play, and everybody always joins in. They have to. It\'s the only song we\'ve all got.'] },
        bill: { made: true, say: ['Bill was a pupil of mine. He had a lovely heart, and hands like two hams. I told him to do something with that.'] },
      } },
    { id: 'barrow', map: 'well', x: 30, y: 9, dir: 2, name: 'Barrow', faction: 'families', made: true, when: (S) => !S.flags.pianoUp,
      look: { size: 'm', skin: '#8a5a3c', hair: '#231a22', top: '#8a7a4a', legs: '#3f3a34', hat: 'cap', hatCol: '#5a4a3a', beard: '#231a22' },
      talk: meet('barrow', (S) => [{ say: 'I\'m Barrow. I carry things. I haven\'t got a barrow. People ask.', made: true, learn: ['piano'] }, { say: S.flags.pianoDone ? 'The piano\'s gone. I\'m waiting for the next heavy thing.' : S.flags.bridged ? 'This is a two-man piano. I\'m one man.' : 'I\'m here for the piano. The bridge is broken. I get paid by the day.', made: true }],
        (S) => [{ say: S.quests.piano === 1 ? 'I\'ll take the heavy end. You do the thinking.' : S.flags.pianoDone ? 'I\'ve still got the shape of that piano in my shoulder.' : 'I\'m still here. So is the piano. Ask Minnie about it.', made: true }], [carryIt, carryAgain]),
      shrug: 'I don\'t know. I could lift it.',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['It was a good piano. I\'ve dropped better.'] : ['It\'s heavy at one end. I\'ve looked at both ends. It\'s that one.']) },
        college: { made: true, say: ['I took a wardrobe to the College once. They asked me which school it was for. I said it was for clothes.'] },
        bridge: { made: true, say: (S) => (S.flags.bridged ? ['There\'s a train car in the gap now. I\'d like to meet whoever lifted that.'] : ['There\'s a gap of fifteen feet in the bridge. I can throw a chair fifteen feet. I can\'t throw a piano.']) },
      } },
    { id: 'deuce', map: 'well', x: 11, y: 12, dir: 1, name: 'Deuce', faction: 'families',
      look: { size: 's', skin: '#a9714a', hair: '#2a1f2b', top: '#3a3f5c', legs: '#2c2a3a', cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.count || 0;
        if (!q) return [
          { say: 'You\'re not from round here. Good. I need somebody who isn\'t from any corner.', made: true, learn: ['ruby'] },
          { say: 'My corner sends up everything it takes at the end of the day, and they tell us it got there short. My corner says it wasn\'t them. Every other corner says it was.', made: true, learn: ['count'] },
          { say: 'I speak for Ruby. Her corner\'s earned the most three times running, so she\'s in charge. She\'s busy.', src: 'Lore/Factions.md#the-corner-crew' },
          { menu: [
            { label: 'I\'ll follow the money.', leave: true, then: [
              { do: () => api.setQuest('count', 1) },
              { say: 'Decimal counts it and Blink watches it. They\'re both on Bill\'s block. Then Later carries it. He\'s over there, being early.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'Sorry, it\'s not my corner.', leave: true },
          ] },
        ];
        if (q === 1 && counted(S) < 3) return [{ say: ['Talk to Decimal, Blink and Later, in any order. They\'ll all be rude.', 'That\'s one of them. Two to go.', 'One more to talk to. What do you think so far? No. Don\'t tell me yet.'][counted(S)] }, askOr([])];
        if (q === 1) return [
          { say: 'So? Who\'s taking it?' },
          { menu: [
            { label: 'Nobody. It\'s all there when it\'s handed in.', leave: true, then: [
              { say: 'Yeah.' },
              { say: 'Ruby said you\'d say that. She wanted to hear it from somebody who doesn\'t have a corner.', made: true },
            ] },
            { label: 'Decimal, I think.', leave: true, then: [
              { say: 'No. I counted that bag again myself, after Decimal did. I wanted to know what kind of person you were.' },
              { say: 'Go on. Tell me what you really saw.' },
              { who: '', say: 'You tell him: two hundred and forty, tied with one knot, and carried without a stop.' },
            ] },
          ] },
          { say: 'We send up two hundred and forty. Then our share comes back, and it\'s been worked out as if we\'d sent two hundred. It\'s the same every time, for every corner.', src: 'Lore/Factions.md#the-corner-crew' },
          { menu: [
            { label: 'So the money goes missing at the top.', leave: true, then: [{ say: 'I didn\'t say that. You didn\'t say that. We\'re two people by a well, not saying anything.' }] },
            { label: 'Where does the rest go?', leave: true, then: [{ say: 'If I knew that, I wouldn\'t be asking a stranger.' }] },
          ] },
          { say: 'Here\'s eight silver. Count it.' },
          { do: () => { api.earn(800); api.setQuest('count', 2); } },
          { do: () => api.shift('families', 1, 'You followed the corner\'s money for Deuce.') },
        ];
        return [{ say: 'You count straight. That\'s rarer than you\'d think.' }, askOr([])];
      }],
      shrug: 'That\'s not my corner.',
      about: {
        ruby: { src: 'Lore/Factions.md#the-corner-crew', say: ['Whoever\'s corner earns the most is in charge until the next count. Ruby\'s won three times running. Nobody\'s ever done that. The old families have started saying good morning to her.', 'You won\'t meet her. She\'s doing the numbers.'] },
        count: { made: true, say: (S) => (S.quests.count >= 2 ? ['The money came up short again, by the same amount. Whoever it is, they\'re tidy.'] : ['The money\'s right when we send it up, and our share\'s wrong when it comes back down.']) },
        families: { src: 'Lore/Factions.md#the-corner-crew', say: ['They call the Corner Crew a family. We aren\'t one. We\'re whoever\'s on the corner.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Bill\'s candy\'s the best there is, and he\'ll give you a pie. He\'s still one of the five. All of that\'s true.'] },
        candy: { src: 'Lore/Factions.md#the-corner-crew', say: ['We sell taffy, chocolate and butterscotch. If somebody sells you a pill, that isn\'t us.', 'I mean it. That isn\'t us.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: (S) => ({ college: ['There\'s a College man on my corner with a measuring stick and your map. He says he isn\'t here. He wrote that down too.'], library: ['Your map\'s on my wall. I didn\'t put it there. I haven\'t taken it down either.'], don: ['I heard the Don burned your map. That\'s good. Or it\'s not good. Ask me in a year.'], winnie: ['Winnie had you put the old border on. You know what that makes the Red Line? Two thirds of itself.'] }[S.flags.mapEnd] || ['If I\'m not on a map, nobody comes looking for me. But if I\'m not on a map, nobody comes to help, either.', 'You tell me which is better.']) },
        party: { src: 'Lore/Factions.md#the-corner-crew', say: ['One of that lot was meant to come and see Ruby. The one with the squirrels. It didn\'t happen.'] },
      } },
    { id: 'mikey', map: 'well', x: 13, y: 13, dir: 3, name: 'Lil Mikey', faction: 'families',
      look: { size: 'xl', skin: '#b98a68', hair: '#3b2c26', top: '#7a9a5a', legs: '#4a4152' },
      talk: meet('mikey', [
        { say: 'I\'m Lil Mikey. Yeah. You can laugh at it once.', src: 'Lore/Factions.md#the-corner-crew' },
        { say: 'I look after these corner kids. They think they look after me.', made: true },
      ], (S) => [{ say: 'All right?' }], [
        { label: 'You look cross.', if: (S) => !S.quests.pills, leave: true, then: [
          { say: 'I\'m not cross. This is my face when I\'m being careful.', made: true, mood: 'cross' },
          { say: 'Pim ate a sweet that somebody gave her. She thought it was sherbet. It was sour, and then it was sweet, and then she laughed until Thursday.', learn: ['pills'] },
          { say: 'She\'s all right. She says the pill told her a joke, and she won\'t repeat it until she gets it.' },
          { say: 'Everybody wants to know WHO sold it to her. If I found him, there\'d just be another one. I want to know WHERE it comes from. Where does a thing like that grow?', learn: ['candy'] },
          { say: 'Here\'s another of the pills. Don\'t eat it. Take it to Bambi the Baker, on Bill\'s block. She can taste a cake and tell you which field the wheat was in. Do NOT eat it.', mark: ['bills'] },
          { do: (S, api) => { api.give('pill'); api.setQuest('pills', 1); } },
        ] },
        { label: 'I found where the pills come from.', if: (S) => S.quests.pills === 4, leave: true, then: [(S, api) => [
          { who: '', say: 'You tell Mikey about the wood, and the woman on the stump, and the eleven silver, and the note that said "For the poorly".' },
          { say: 'For the poorly. That\'s what they told her.', made: true, mood: 'cross' },
          { who: '', say: 'Mikey doesn\'t say anything for a bit. He\'s very big when he doesn\'t say anything.' },
          { say: S.flags.patchPulled ? 'And you pulled up the whole patch. It\'ll grow back. Things do. But that\'s a year without it, and a year\'s a lot of Thursdays.' : 'And you left the mushrooms there. ... No, fair enough. All a mushroom does is tell jokes. It\'s not to blame for who\'s selling tickets.' },
          S.marks.patch === 'ink' ? { say: 'You drew the patch on your map? Then whoever reads your map can find it too. I\'d scrape that off. I\'m not telling you to. I\'m just standing here, being this size, and saying it.' }
            : S.marks.patch === 'off' ? { say: 'And you kept the patch off your map. Good. Some things aren\'t on a map because somebody was careful.' } : { say: 'Don\'t go putting that patch on a map.' },
          { say: 'So they\'ve lost the woman who picked for them. They\'ll find another. So I\'ll tell every corner what one of those pills looks like, and every corner\'s going to tell me when they see one. I\'ve got a lot of corners.' },
          { say: 'This money\'s from all of them. It\'s mostly coppers. Pim put in the button.', mood: 'pleased' },
          { do: () => { api.take('pill'); api.earn(600); api.setQuest('pills', 5); if (S.marks.patch !== 'ink') api.shift('families', 1, 'You found where the bad pills come from, and kept it quiet.'); } },
        ]] },
      ]),
      shrug: 'You would have to ask someone shorter.',
      about: {
        redline: { made: true, say: ['The doors in the Red Line are small. The people aren\'t.'] },
        feast: { made: true, say: ['Feast Week\'s the best week. Somebody gives me a chair. If it breaks, nobody says anything about the chair.'] },
        candy: { src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom', say: ['There are bad pills about. They\'re sour, and then they\'re sweet. They don\'t come from this lot. This lot sell taffy, and you can see what\'s in taffy. It\'s taffy.'] },
        pills: { src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom', say: (S) => (S.quests.pills >= 5 ? ['There was one of those pills on Tuesday, over by the bakery. Four of my kids sat on it till I got there. On the pill, I mean. Not on the person.'] : ['The pills aren\'t ours. They never have been. They turn up already pressed, and nobody\'s ever seen who brings them in.']) },
        candywood: { made: true, say: ['I\'d like to see the candy forest. The trees would be about my size.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['The fence round the depot\'s ten foot high. I can see over it if I stand on something. It\'s mostly rust in there.'] },
      } },
    { id: 'pim', map: 'well', x: 15, y: 13, dir: 2, when: (S) => S.quests.pills >= 1, name: 'Pim', faction: 'families',
      look: { size: 's', skin: '#8a5a3c', hair: '#2a1c24', top: '#e0a030', legs: '#4a4152', cut: 'tuft' },
      talk: [(S) => [{ say: S.quests.pills >= 5 ? 'I GOT the joke. Last night. No, I can\'t tell you. You had to be a mushroom.' : 'Don\'t make me laugh. I\'ve got a stitch.', made: true }, { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]],
      shrug: 'Is that the joke? Is that part of it?',
      about: {
        pills: { made: true, say: (S) => (S.quests.pills >= 5 ? ['I used to sell on this corner. Now I tell people what NOT to buy. It\'s the same corner.'] : ['It was only a little pill. He said, go on. I don\'t know what he looked like. He looked like somebody saying, go on.', 'It told me a joke, and it\'s a good one. I know it is. I\'ve got all of it except the end.']) },
        candy: { made: true, say: ['I sell taffy. I\'m good at it. You don\'t have to say anything, you just pull it.'] },
        candywood: { made: true, say: ['Is it true you can lick the trees in the candy forest?'] },
        redline: { made: true, say: ['This is my corner. That one\'s Mikey\'s. He\'s on my corner because I\'m poorly.'] },
      } },
    { id: 'feywell', map: 'well', x: 19, y: 9, dir: 2, name: 'Somebody by the Well', faction: null,
      look: { size: 's', skin: '#a8c8b0', hair: '#5a7a5c', top: '#c9b0d8', legs: '#7a6a90', wings: true, ears: true, cut: 'leafy' },
      talk: meet('feywell', [
        { say: 'Sit down. Not there. That\'s where Grampus sits.', src: 'Sessions/Session Four.md' },
        { who: '', say: 'There is nobody there.', src: 'Sessions/Session Four.md' },
      ], { say: 'You can sit anywhere but there.' }),
      shrug: 'The Well might know. It hasn\'t said.',
      about: {
        well: { src: 'Player Materials/Player Primer.md', say: ['We were coming to this Well before there was a street. We were coming here before there was a here.'] },
        redline: { made: true, say: ['They laid the red bricks in a ring. Rings belong to the fey. Nobody asked us about it.'] },
      } },
  ];

  // The main job. Five places to decide about, and two more that somebody would rather you did not.
  const asked = ['well', 'bills', 'oldest', 'library', 'manor'], risky = ['lookout', 'kitchens'];
  const decided = (S) => asked.filter((id) => S.marks[id] === 'ink' || S.marks[id] === 'off').length;
  const drawn = (S, ids = asked) => ids.filter((id) => S.marks[id] === 'ink').length;
  const ready = (S) => S.quests.blank === 1 && decided(S) === 5 && drawn(S) >= 3;
  const notReady = (S) => (decided(S) < 5 ? `You've settled ${decided(S)} of the five places. We need the Well, Bill's block, the oldest street, the library and the manor.` : 'There\'s hardly anything on your map. Draw at least three places, or it\'s a picture of a brick road.');
  /** Hand the sheet over for good. `end` is who has it. */
  const handOver = (end) => ({ do: (S, api) => { S.flags.mapEnd = end; api.setQuest('blank', 2); } });
  const redline2 = [
    { id: 'mapmaker', map: 'square', x: 22, y: 9, dir: 0, name: 'Assistant mapmaker', faction: 'college',
      look: { size: 'm', skin: '#e2b48e', hair: '#5a4632', top: '#6d7fae', legs: '#3e4560', robe: true, specs: true, hold: 'map' },
      talk: [(S, api) => {
        const q = S.quests.blank || 0;
        if (q === 2) return [{ say: S.flags.mapEnd === 'college' ? 'Your map\'s gone to be engraved. It took a whole afternoon to get "Of no interest" off the old plate.' : 'We heard you\'d finished the map. We didn\'t hear it from you. We\'ve put it down as weather damage.' }, askOr([])];
        if (q === 0) return [
          { say: 'We\'re redrawing the map of the City, complete and correct. There\'s one small corner missing. It\'s the Red Line.', src: 'Lore/Places/The Red Line.md', learn: ['maps'] },
          { say: 'None of us has been there. We aren\'t afraid. It\'s just that our map says it\'s "of no interest", and one doesn\'t go somewhere of no interest.', made: true },
          { menu: [
            { label: 'I\'ll draw it.', leave: true, then: [
              { if: () => !api.has('map'), then: [{ say: 'You\'ll need a copy to draw on. Take this one. It\'s very slightly wrong.' }, { do: () => api.give('map') }] },
              { do: () => api.setQuest('blank', 1) },
              { say: 'Draw us five places. We\'ll pay two gold, and more if you draw anything that people would rather you didn\'t. We never manage to get those.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'No.', leave: true },
          ] },
        ];
        if (!ready(S)) return [{ say: notReady(S) }, askOr([])];
        return [{ say: 'Is that the finished map? May I?' }, askOr([
          { label: 'Hand over the map.', leave: true, then: [
            { who: '', say: () => (drawn(S, risky) ? `Your map has ${['', 'one place', 'two places'][drawn(S, risky)]} on it that somebody asked you, more or less, to leave off.` : 'You\'ve left off the places that somebody would mind. It\'s a fair map, and a careful one.') },
            { menu: [
              { label: 'Give it to the College. (Two gold or more)', leave: true, then: [
                { say: () => (drawn(S, risky) ? 'Oh, this is very good. Look, there\'s a back door. We never get back doors.' : 'Hm. There aren\'t any back doors on it. Well. Two gold is two gold.') },
                { do: () => api.earn(2000 + 500 * drawn(S, risky)) }, handOver('college'),
                { do: () => api.shift('college', 1, 'You gave the College your map of the Red Line.') }, { do: () => api.shift('families', -1, 'People in the Red Line heard that you\'d mapped them for the College.') },
              ] },
              { label: 'Keep it.', leave: true },
            ] },
          ] },
        ])];
      }],
      shrug: 'It isn\'t on the map, so I couldn\'t say.',
      about: {
        maps: { made: true, say: ['"Of no interest" is three words. Drawing the Red Line would have taken a week. You see how these things happen.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: ['I\'ve never seen the Red Line. One assumes it has streets.'] },
        bridge: { src: 'Sessions/Session Six.md', say: (S) => (S.flags.bridged ? ['We have to decide whether a train car in a gap counts as a bridge. It\'s under B for now.'] : ['The bridge fell down, but we\'re leaving it on the map. It\'d be a lot of work to take it off, and then somebody would mend it.']) },
        college: { src: 'Lore/The College of Mages.md', say: ['Our office is under one of the College\'s staircases. I\'d tell you which, but nobody\'s mapped it.'] },
      } },
    { id: 'surveyor', map: 'well', x: 21, y: 13, dir: 1, name: 'Surveyor', faction: 'college', when: (S) => S.flags.mapEnd === 'college',
      look: { size: 'm', skin: '#f0cfae', hair: '#b88a4a', top: '#6d7fae', legs: '#3e4560', robe: true, hold: 'pole' },
      talk: [{ say: 'Hold this end. Higher. You\'re standing where we might put a shopfront.', made: true }, { say: 'It\'s a lovely map of yours. We\'re only checking that it\'s all really here.', made: true }],
      shrug: 'Hold still.', about: { maps: { made: true, say: ['You can\'t do anything with a place until it\'s on a map. Then you can do all sorts.'] } } },

    // ------------------------------------------------- the oldest street
    { id: 'doorman', map: 'oldest', x: 18, y: 7, dir: 0, still: true, name: 'Doorman', faction: 'families',
      look: { size: 's', skin: '#c08a62', hair: '#2a2024', top: '#2f2b3a', legs: '#2f2b3a', hat: 'cap', hatCol: '#7a2f3c' },
      talk: meet('doorman', [
        { say: 'It\'s Feast Week, so the door\'s open. It\'ll stay open for as long as you\'re polite.', made: true, learn: ['don', 'feast'] },
      ], { say: 'Wipe your feet.' }),
      shrug: 'I only do the door. Ask that one inside.',
      about: {
        don: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['The Don\'ll answer anything you ask him. Then you\'ll come out, and you won\'t know anything you didn\'t know before. It\'s a gift.'] },
        library: { made: true, say: ['The sign on the library says they mend books. If you see a book in there that isn\'t mended, you didn\'t see it.'] },
        feast: { src: 'Lore/Factions.md#feast-week', say: ['Nobody gets hurt in Feast Week. It\'d be rude.'] },
      } },
    { id: 'nonna', map: 'parlour', x: 4, y: 2, dir: 0, name: 'Nonna', faction: 'families',
      look: { size: 's', skin: '#dca985', hair: '#e4dfe2', top: '#3a2f3e', legs: '#3a2f3e', robe: true, apron: true, cut: 'bun' },
      talk: meet('nonna', [
        { say: 'Guests! And nobody tells me! Come here, look at this face, there\'s nothing on it. Sit. You want candy spaghetti, or peppermint pasta?', src: 'Player Materials/People You\'ve Met.md#nonna' },
        { say: 'Well? The water\'s boiling, child, it won\'t wait for you.', made: true },
      ], { say: 'You\'re thinner than you were. Who\'s feeding you? Nobody. Sit, sit, and mind the pot.' }, [
        { label: 'Could Munge have a cork?', if: (S) => S.flags.corkWanted && !S.flags.corkGot, then: [{ say: 'For the big one\'s blunderbuss? At last, somebody with sense. Here\'s a good one, it\'s from the cognac. You take it to Munge, and tell him to eat something. He\'s wasting away.', made: true }, { do: (S) => { S.flags.corkGot = true; } }] },
        { label: 'I\'ll have the spaghetti.', then: [{ who: '', say: 'It\'s spaghetti, and it\'s candy, with garlic in it and peppermint grated over the top, and by about the third forkful you\'ve stopped arguing with it. Nonna stands over you until the plate\'s clean.', src: 'Player Materials/People You\'ve Met.md#nonna' }] },
      ]),
      shrug: 'What do I know? I know you\'re not eating. Eat.',
      about: {
        tommy: { made: true, say: ['Tommy? A good boy. Those cheeks, I could pull them all day! There\'s no room in there for my cooking, and he eats it anyway, every bit. I don\'t ask how.'] },
        don: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['The Don\'s my great-nephew. I\'ve seen him in the bath. Everybody\'s afraid of him, and that\'s nice for him, and then he comes in my kitchen and tells me it\'s too much garlic.'] },
        party: { src: 'Sessions/Session One.md', say: ['Those travellers? They ate here. Too thin, all of them. One of them didn\'t finish the plate. A bad stomach, they told me. A bad stomach! At my table!'] },
        bill: { made: true, say: ['Bill sends us sausages. Good sausages. I send them back with a sauce on, so he knows what they\'re for.'] },
        candy: { src: 'Sessions/Session One.md', say: ['Candy\'s an ingredient. My nonna put it in, and her nonna put it in. You want to make a fuss, go and make a fuss about salt.'] },
      } },
    { id: 'munge', map: 'parlour', x: 14, y: 4, dir: 2, name: 'Munge', faction: 'families',
      look: { size: 'xl', skin: '#c08e6c', hair: '#4a342c', top: '#3f3a48', legs: '#4a4038', cut: 'short', bow: '#d8323e', vest: true, hold: 'blunderbuss', codex: 'Munge' },
      talk: [(S, api) => {
        const met = S.flags['met:munge']; S.flags['met:munge'] = true;
        const cork = [
          { check: { stat: 'ins', dc: 5, label: 'Put the cork in very, very gently', planned: true }, pass: [
            { who: '', say: 'You push the cork into the wide end of the blunderbuss, and it fits. Munge has been holding his breath. He lets it go, and all the jars on the shelves rattle.', made: true },
            { do: () => { S.flags.mungeCork = true; } }, { say: 'Now it looks different at each end. Thank you. I was going to save this, but I\'d like you to have half.', mood: 'pleased' },
            { who: '', say: 'He snaps a candy bar in two with enormous care, and gives you the bigger half.' }, { do: () => { api.heal(1); api.shift('families', 1, 'You put a cork in Munge\'s blunderbuss.'); } },
          ], fail: [{ who: '', say: 'There\'s a loud pop, and the cork hits the ceiling. Everybody in the room lies down on the floor, except Slo Mo. Munge finds the cork, and holds it out to you in the palm of his hand.', made: true, fx: 'thunk' }] },
        ];
        return [
          ...(met ? [{ say: S.flags.mungeCork ? 'It\'s still got the cork in. I check it every morning.' : 'Hello again. I haven\'t broken anything today.', made: true }] : [
            { who: '', say: 'An enormous man is standing in the corner with his elbows tucked in, so that he won\'t knock anything over. His arms have burst the sleeves of his shirt, and he\'s wearing a very small red bow tie.', src: 'NPC Sheets/Munge.md' },
            { say: 'Hello. I\'m Munge. Please mind the little table. I\'ve been minding it all morning.', made: true, learn: ['finnegan'] },
          ]),
          askOr([
            { label: 'Ask about the blunderbuss he\'s holding.', if: () => !S.flags.mungeCork && !S.flags.corkWanted, then: [
              { say: 'I picked it up at the depot. I don\'t know how it works. I had it the wrong way round, and that\'s how I found out which end is the bad one.', src: 'NPC Sheets/Munge.md' },
              { say: 'I don\'t like to give it to anybody, in case they find out the same way. I\'d feel better with something in the bad end. Could you ask Nonna for a cork? I get in the way when she\'s cooking.', made: true }, { do: () => { S.flags.corkWanted = true; } },
            ] },
            { label: 'Put Nonna\'s cork in the blunderbuss.', if: () => S.flags.corkGot && !S.flags.mungeCork, leave: true, then: cork },
          ]),
        ];
      }],
      shrug: 'I don\'t know. Sorry. I\'d tell you if I did.',
      about: {
        crates: { src: 'Sessions/Session Two.md', say: ['Is it still up? I built that, with Pudge. He held the bottom, and I held the top. I\'d never made anything before. Mostly the boss asks me to break things.'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['I was meant to be minding Finnegan. A lot of people came in at the back, with guns and hammers, and I couldn\'t stop them. They took him. The boss isn\'t angry, but I think about it when I\'m trying to sleep.'] },
        party: { src: 'NPC Sheets/Munge.md', say: ['When I was hurt, one of them mended me. Her name is Iter. She put her hand on my arm, and she... is it warm in here? I would sit down, but I\'m not allowed on these chairs.'] },
        don: { src: 'NPC Sheets/Munge.md', say: ['I got lost when I was a boy, and the boss let me stay. That was seven years ago. I\'ve got a lot bigger since then, and he\'s never once said anything about the food.'] },
        feast: { made: true, say: ['I help to carry the long table out. I carry it by myself, because then nobody\'s fingers get pinched.'] },
      } },
    { id: 'slomo', map: 'parlour', x: 3, y: 6, dir: 2, name: 'Slo Mo', faction: 'families',
      look: { size: 's', skin: '#d09a72', hair: '#2f2630', top: '#4a4668', legs: '#4a4668', cut: 'short', bulk: 3, tie: '#c8a03c', pin: true, codex: 'Slo Mo' },
      talk: [(S, api) => {
        const met = S.flags['met:slomo']; S.flags['met:slomo'] = true;
        const waited = S.flags.slomoOk;
        return [
          { who: '', say: waited ? 'Slo Mo nods at you. It takes a while.' : met ? 'Slo Mo\'s still drinking the same cup of tea.' : 'A broad man in a pinstripe suit is drinking tea, with a candy bar lined up next to the saucer for afterwards. He\'s seen you. He doesn\'t say anything.', src: 'Player Materials/People You\'ve Met.md#slo-mo' },
          { menu: [
            { label: 'Say hello.', then: [{ say: 'Hello.' }, { say: 'People always say it first. Then I say it.', made: true }] },
            { label: 'Wait for him to go first.', if: () => !S.flags.slomoOk, leave: true, then: [
              { who: '', say: 'You wait. Slo Mo waits. Behind you, Ziggy says, "Oh, come on, the pair of you."', made: true }, { who: '', say: 'You go on waiting. The cat gets up, walks all the way round the room, and sits down again.' },
              { who: '', say: 'Slo Mo puts his cup down. He breaks a candy bar in half, and slides one of the halves over to you.' }, { say: 'Not bad. That one\'s caramel.' },
              { do: () => { S.flags.slomoOk = true; api.token('You waited longer than Slo Mo did.'); } },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] },
        ];
      }],
      shrug: 'Hm.',
      about: {
        don: { made: true, say: ['The Don asks a man a question. I stand behind the man. I don\'t say anything. He answers it. Then we get ice cream.'] },
        party: { src: 'Sessions/Session One.md', say: ['One of those travellers took a tea bag of mine, and made something with it. I\'m not angry. But that was the one for after dinner. I\'d like it back.'] },
        candy: { made: true, say: ['First I have the tea. Then I have the candy bar. Caramel and chocolate. I don\'t bite it. It melts by itself.'] },
        feast: { made: true, say: ['It\'s Feast Week. Nobody has to be anywhere. There\'s dinner, and then there\'s the next dinner. I like to know what\'s next.'] },
      } },
    { id: 'ziggy', map: 'parlour', x: 6, y: 6, dir: 1, name: 'Ziggy', faction: 'families',
      look: { size: 's', skin: '#e4ac84', hair: '#2a2430', top: '#3a3f66', legs: '#3a3f66', cut: 'swept', tie: '#d8323e', pin: true, codex: 'Ziggy' },
      talk: meet('ziggy', [
        { say: 'Hey, what? Who are you? You want the Don, that\'s the Don, there, in the white suit. I\'m Ziggy, I\'m his son. What are you looking at? You want a tea?', src: 'Player Materials/People You\'ve Met.md#ziggy', learn: ['don'] },
      ], { say: 'Is it still Feast Week? It was Feast Week the last time I asked. My ma says a week\'s seven days. I love her, but I don\'t think she\'s counted.', made: true }, [
        { label: 'Is there any work?', if: (S) => !S.quests.tommy, leave: true, then: [
          { say: 'Is there! Listen. My father wants a letter from Tommy. Tommy Two Cheeks. He\'s gone off with those travellers, he\'s meant to write home, and he\'s late. I\'d go myself, I\'d be there and back by now!', made: true, learn: ['tommy'] },
          { say: 'He was at the last farm, on the Forest road, so go and find him there and bring my father the letter. Hat on sideways, you can\'t miss him. He won\'t say anything. He never does! I don\'t know how he stands it.' },
          { do: (S, api) => api.setQuest('tommy', 1) },
        ] },
        { label: 'Ask where his Tommy gun is.', then: [{ say: 'It\'s in the umbrella stand. It\'s Feast Week, so it\'s got to stay in the umbrella stand. I go and look at it sometimes, you know? So it doesn\'t think I forgot.', made: true }] },
      ]),
      shrug: 'How should I know? Ask somebody! I\'d go and ask them for you, but I\'m not allowed out. Me! A grown man!',
      about: {
        tommy: { made: true, say: ['Tommy\'s the best of us, and he never says a word. I talk, he nods, it\'s beautiful. Only I asked him a question in March, and he nodded, and I still don\'t know which bit he was nodding at.'] },
        don: { src: 'Player Materials/People You\'ve Met.md#ziggy', say: ['My father starts a sentence, and I\'m out the door before he\'s finished it. It saves time. Then sometimes I\'ve got to come back and ask him how it ended.'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['We brought Finnegan in here in the autumn. I did the talking, Slo Mo did the walking, we got here in the end. And after all that, somebody takes him off us! If it weren\'t Feast Week, I\'d be out looking.'] },
        feast: { made: true, say: ['Nobody can be hurt in Feast Week, and nobody can be hurried. The first one, fine, it\'s nice for people. But the second one? What am I supposed to do all day?'] },
        candy: { made: true, say: ['I eat it walking. I do everything walking. I\'m only standing here because my father told me to stand here. You want to talk about food, ask me about my nonna\'s pasta. No, don\'t, I\'ll cry.'] },
      } },
    { id: 'don', map: 'parlour', x: 10, y: 5, dir: 2, name: 'The Don', codex: 'Don Aldo Zuccaro', faction: 'families',
      look: { size: 's', skin: '#d29a72', hair: '#d8d2d0', top: '#f4efe6', legs: '#f4efe6', bow: '#231d28', cigar: '#8a4a78' },
      talk: [(S, api) => {
        const met = S.flags['met:don']; S.flags['met:don'] = true;
        const q = S.quests.blank || 0;
        const open = met ? [{ say: 'Sit, sit, if you\'re staying. What are you drinking?' }] : [
          { who: '', say: 'The room is all old red leather and sweet smoke. The man in the best chair wears a white suit and a black collar, and his cigar smells of sugar plums. He doesn\'t get up, but he waves you to the seat by the fire.', src: 'NPC Sheets/Don Aldo Zuccaro.md' },
          { say: 'You came in by the front door, in Feast Week, with nothing in your hands! Somebody raised you properly, my friend. Where are your people from? No, let me guess. The coast.', src: 'Lore/Factions.md#feast-week' },
        ];
        if (q === 2 && S.flags.mapEnd === 'don') return [{ say: 'You gave me your map, and I don\'t forget a thing like that. If you\'re hungry, tell Nonna I said you\'re to have seconds.' }, askOr([])];
        return [...open,
          { if: () => q === 1 && !S.flags.donAsked, then: [
            { say: 'So. I hear you\'ve been drawing a map of us.', made: true },
            { say: 'I\'m sure it\'s lovely work. But people see a map, and then they come and look. My family has papers for this street that are older than the Castle, and I\'d be happier if nobody came to check them.', src: 'Lore/Factions.md#the-don' },
            { do: (S2) => { S2.flags.donAsked = true; } },
          ] },
          askOr([
            { label: 'Talk about your map of the Red Line.', if: () => ready(S), leave: true, then: [
              { say: 'I\'d like you to give me your map. I\'m asking over a meal, in Feast Week, because I like you. There are other ways I could ask, and... have you had enough to eat?', src: 'Lore/Factions.md#feast-week' },
              { menu: [
                { label: 'Give him the map. (Two gold, and nobody will see it again)', leave: true, then: [
                  { who: '', say: 'He looks at your map for a long time. He finds his own house, and smiles, and rests a finger on it. Then he puts the map on the fire, and you both watch it go.', fx: 'crackle' },
                  { do: () => { for (const id of [...asked, ...risky]) if (S.marks[id]) S.marks[id] = 'off'; api.earn(2000); } },
                  { say: 'The two gold, that\'s for the paper. For the rest, I owe you, and I\'m good for it.' }, handOver('don'),
                  { do: () => api.shift('families', 1, 'You gave the Don your map, and he burned it.') },
                ] },
                { label: 'Keep the map.', leave: true, then: [{ say: 'Well. You\'ve said no to me, to my face, in my own house. I\'ve had worse evenings. Finish your plate, darling, or Nonna will think it was the sauce.' }] },
              ] },
            ] },
          ]),
        ];
      }],
      shrug: 'Now, that I couldn\'t tell you. Ask me about my family, and I\'ll keep you here all night.',
      about: {
        tommy: { src: 'NPC Sheets/Tommy Two Cheeks.md', say: ['Tommy\'s a sweet boy. He doesn\'t talk, so people forget he\'s listening. I never had a better man. I only wish somebody had taught him to spell.'] },
        chits: { src: 'Mechanics/Items and Equipment.md#ways-and-means-chits', say: ['I don\'t touch chits. The last fellow to hold one is in jail, or he\'s dead, or he\'s on fire, and I\'m the one who has to go and see his wife.', 'If a man says something foolish, I pour him a drink, and he takes it back. A piece of paper just goes and does what it says. What am I going to pour it?'] },
        redline: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['My people were here before the City. There was a village here, sweet little streets, everybody\'s nonna at the window. Then there\'s a wall round it, and they tell us the wall\'s a road. I ask you.'] },
        families: { src: 'Lore/Factions.md#the-don', say: ['When the families quarrel, they come and sit at my table. Nonna feeds them, everybody shouts a little, and nobody has to go and do anything they\'d be sorry for.'] },
        finnegan: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['Finnegan? I\'m waiting for him. Munge thinks it\'s his fault we lost him, the poor boy, and he isn\'t sleeping. I\'ll be taking that up with Finnegan.'] },
        party: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['They\'re friends of the family. My boy Munge was hurt, badly hurt, and one of them put him back together. They can eat here any night they like.'] },
        bramblebeard: { src: 'Sessions/Session One.md', say: ['Bramblebeard\'s a pirate. I don\'t say it to be unkind. He\'s painted it on the side of the train.'] },
        millbank: { src: 'Lore/Factions.md#the-millbanks', say: ['Mrs Millbank keeps her word. She also writes down yours, and reads it back to you. A fine woman. I\'m very careful what I say to her.'] },
        college: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['I\'ve never set foot in the College. I write to them, they write to me, and it\'s all very polite. Not one of them has ever asked me to dinner.'] },
        maps: { made: true, say: ['The best map of this street is in a drawer in this room. There\'s nothing on it but names. I know all their mothers.'] },
      } },
    { id: 'errata', map: 'library', x: 9, y: 2, dir: 0, name: 'Errata', faction: 'families',
      look: { size: 's', skin: '#a9764f', hair: '#c0443c', top: '#3f5f56', legs: '#3a3444', cut: 'swept', specs: true },
      talk: [(S, api) => {
        const met = S.flags['met:errata']; S.flags['met:errata'] = true;
        const open = met ? [{ say: 'We\'re still open. We don\'t have a way of closing.' }] : [
          { say: 'This is a library. Don\'t tell anyone. Tell everyone.', src: 'Lore/Places/The Red Line.md' },
          { say: 'You can take whatever you like. We don\'t ask for it back. We ask who you gave it to.', made: true },
        ];
        if (S.flags.mapEnd === 'library') return [{ say: 'We printed forty copies of your map. A woman on the next street found out that there was a next street.' }, askOr([printIt])];
        return [...open,
          { if: () => S.quests.blank === 1 && !S.flags.errataAsked, then: [
            { say: 'Is that a map with us on it? With US on it?', made: true },
            { say: 'For as long as anyone can remember, the map\'s just had three words where we live. Half this district\'s never been to the other half.', made: true },
            { do: (S2) => { S2.flags.errataAsked = true; } },
          ] },
          askOr([
            printIt,
            { label: 'Talk about your map of the Red Line.', if: () => ready(S), leave: true, then: [
              { say: 'We can\'t pay you for it, but we can print it. Everybody who\'s on it gets a copy, and anybody can cross themselves out.' },
              { menu: [
                { label: 'Give it to the library. (No pay. They\'ll print it for everyone)', leave: true, then: [
                  { if: () => drawn(S, risky) > 0, then: [{ who: '', say: 'Errata looks at your map, picks up a knife, and very gently scrapes something off. "Not that one," Errata says. "People could get hurt if that\'s on there."' }, { do: () => { for (const id of risky) if (S.marks[id] === 'ink') S.marks[id] = 'off'; } }] },
                  { who: '', say: 'The press starts before you\'ve even let go of the map.', fx: 'press' }, handOver('library'),
                  { do: () => api.shift('families', 1, 'The library printed your map for everybody in the Red Line.') }, { do: () => api.shift('homesteaders', 1, 'A copy of your map got as far as Squishnestashire.') },
                ] },
                { label: 'I\'m still thinking.', leave: true, then: [{ say: 'Good. That\'s what the chairs are for.' }] },
              ] },
            ] },
          ]),
        ];
      }],
      shrug: 'We\'ve got a book on that. Somebody\'s borrowed it.',
      about: {
        chits: { made: true, say: (S) => ((chitSettled(S) && { people: ['A student came in from the College. They said a chit had told them to come and ask somebody who lives here.', 'We thought it was a raid. They stayed for soup.'], sedge: ['There\'s somebody up at the College who answers letters about us now. They got two things wrong, and then they wrote back to ask which two.'], book: ['The College\'s book about us is out where people can read it. Good. Now people can argue with it.'] }[S.flags.chitTo]) || ['A chit\'s a piece of paper, and whatever it says, happens. I print pieces of paper. I think about that a lot.']) },
        library: { src: 'Lore/Places/The Red Line.md', say: ['This library does a bit of organising. A very small amount. Last month we got everybody on one stair to agree about a light bulb.'] },
        redline: { made: true, say: ['They say the red bricks are a road. Well, you can walk along a road. You can also walk across it. People forget that.'] },
        families: { made: true, say: ['We don\'t take sides. We lend to all five families. The Butchers are very overdue.'] },
        millbank: { src: 'Lore/Factions.md#the-millbanks', say: ['Winnie, the young one, comes in here. She reads standing up. She\'s read everything we\'ve got about her grandmother.'] },
        maps: { made: true, say: ['A map is a list of who counts.'] },
        war: { src: 'Sessions/Session One.md', say: ['We have a shelf for books about the war. It\'s a good shelf. There\'s nothing on it.'] },
      } },

    // ---------------------------------------------------------- the manor
    { id: 'winnie', map: 'manor', x: 19, y: 10, dir: 2, name: 'Winnie Millbank', faction: 'families',
      look: { size: 's', skin: '#f2cba9', hair: '#7a3f2a', top: '#4f7a8c', legs: '#3b4a5c', cut: 'long' },
      talk: [(S, api) => {
        const met = S.flags['met:winnie']; S.flags['met:winnie'] = true;
        const sign = S.heard['sign:square:25,18'], old = S.heard['oldmunchkin:ceding'], knows = sign && old;
        const open = met ? [{ say: 'Good, you came back. Everybody says they will.' }] : [
          { say: 'You walked up our drive. Nobody does that. They stop at the gate and take their hats off.', made: true, learn: ['millbank'] },
        ];
        if (S.flags.mapEnd === 'winnie') return [{ say: 'Your map\'s on the dining room wall. Grandmother\'s moved her chair so that it\'s behind her.' }, askOr([])];
        return [...open, askOr([
          { label: 'Talk about your map of the Red Line.', if: () => ready(S), leave: true, then: [
            { say: 'Your map\'s wrong. It stops at the red bricks.' },
            { if: () => !knows, then: [
              { if: () => !sign, then: [{ say: 'The Red Line used to be a third bigger. Go and look. There\'s a street sign with my name on it, out on the square, on the wrong side of the bricks.', learn: ['ceding'], src: 'Lore/Factions.md#the-millbanks' }] },
              { if: () => !old, then: [{ say: 'Ask the old Munchkin by the river about the third that was given up. Then come and tell me your map\'s finished.', learn: ['ceding'] }] },
            ], else: [
              { who: '', say: 'You tell Winnie what the old Munchkin by the river said, and about the Millbank street sign that somebody keeps clean.' },
              { say: 'I clean it. So draw where the border used to be, and where it is now, on the same map. I want both.' },
              { menu: [
                { label: 'Draw the old border, and give her the map. (One gold)', leave: true, then: [
                  { who: '', say: 'It takes you the rest of the afternoon. The old border goes out past the square and comes back, and it\'s a good deal longer than the new one.', fx: 'ink' },
                  { say: 'There. Now it\'s a map of something that happened.' },
                  { do: () => api.earn(1000) }, handOver('winnie'), { do: () => api.shift('families', 1, 'You put the old border on your map for Winnie Millbank.') },
                  { say: 'Grandmother\'s going to be so quiet about this.' },
                ] },
                { label: 'I need to think.', leave: true, then: [{ say: 'Think about it, then. But then do it. That\'s the part people never get to.' }] },
              ] },
            ] },
          ] },
        ])];
      }],
      shrug: 'I don\'t know. I hate not knowing. Ask me tomorrow.',
      about: {
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: ['My family gave up a third of the Red Line. There were people living on it. Some of them were us.', 'They say it kept the peace. I\'ve asked them whose.'] },
        millbank: { made: true, say: ['We\'ve got stamped papers for our land. We\'re the only people in the Red Line whose house is where the Castle thinks it is.'] },
        library: { made: true, say: ['I go to the library for the arguments. We don\'t have arguments at home. We have a silence, and then it\'s lunch.'] },
        redline: { src: 'Lore/Factions.md#the-millbanks', say: ['They called us the Red Line, after the wall. Imagine that. You\'re a whole country, and they name you after the wall.'] },
        ruby: { made: true, say: ['I\'d like to meet Ruby. I\'m told people would notice.'] },
      } },
    { id: 'mrsmillbank', map: 'manor', x: 12, y: 7, dir: 1, name: 'Mrs Millbank', faction: 'families',
      look: { size: 's', skin: '#f0d2b8', hair: '#eeeae6', top: '#8a86a8', legs: '#8a86a8', robe: true, cut: 'bun' },
      talk: [(S) => { const met = S.flags['met:mrsm']; S.flags['met:mrsm'] = true; return (S.flags.mapEnd === 'winnie'
        ? [{ say: 'My granddaughter has hung up a map. It is very well drawn. Good afternoon.' }]
        : met ? [{ say: 'How nice. It is you again.' }] : [{ say: 'How nice. A visitor. People so seldom take an interest in us.', src: 'Lore/Factions.md#the-millbanks', learn: ['millbank'] }]).concat(askOr([])); }],
      shrug: 'What an unusual question. Have you seen the hedges?',
      about: {
        chits: { src: 'Mechanics/Items and Equipment.md#ways-and-means-chits', say: ['We have always found chits so convenient. A good many of them are addressed to us by name.', 'One simply has to be on good terms with the people who write them.'] },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: ['When we gave up that land, it was a very long time ago, and it was a very long table.', 'Somebody at that table had to be the one to say yes. I hope you never have to be good at it.'] },
        millbank: { src: 'Lore/Factions.md#the-millbanks', say: ['There have always been Millbanks. One tries to go on being one.'] },
        families: { made: true, say: ['There are some gentlemen in the district who are in business. They are always very civil. So am I.'] },
        maps: { made: true, say: ['I have found it restful, on the whole, not to be on a map.'] },
      } },

    // ---------------------------------------------------------- the depot
    { id: 'phineas', map: 'depot', x: 17, y: 9, dir: 0, name: 'Phineas Smithson', faction: 'mechanics', voice: { loud: 1.35, pitch: 1.15 }, // he has worked beside trains for years
      look: { size: 'd', skin: '#d59d78', hair: '#8a4a2c', top: '#4d6a8a', legs: '#3b3a48', beard: '#8a4a2c', hat: 'cap', hatCol: '#d0a83c' },
      talk: [(S, api) => {
        const q = S.quests.bridge || 0, day = Math.floor(S.clock / 24);
        if (q === 0) return [
          { say: 'OI! Complaints go in the bucket. If you\'re a delivery, you\'re late, and if you\'re from the College, we\'re not in.', src: 'Lore/Places/The Red Line Depot.md', learn: ['trains', 'bartholomew'] },
          askOr([{ label: 'How long is a cargo car?', leave: true, then: [
            { say: 'Eighteen foot, end to end. Why, what\'ve you heard?', made: true },
            { who: '', say: 'You tell him about the broken bridge over the river, and how the gap\'s fifteen foot.', src: 'Sessions/Session Six.md' },
            { say: 'A bridge? Out of one of my cars? Give over. A car\'s only a big stone basin that doesn\'t want to touch the ground.' },
            { who: '', say: 'He hears what he\'s just said. He looks off towards the river, and his lips start moving, doing the sums.' },
            { do: () => api.setQuest('bridge', 1) },
            { say: 'I can\'t give you one. They\'re all counted. But I\'m a car short, and I know where it is. Bramblebeard\'s got it down at the docks, with a tablecloth on, the cheeky beggar.', mark: ['bridge'], learn: ['bramblebeard'], made: true },
            { say: 'Or there\'s tonight\'s train. His pirates\'ll be after the last car, they always are. If somebody happened to be sat in it when they came, they might not get it.' },
          ] }]),
        ];
        if (q === 1) return [{ say: 'Oh, it\'s you. Well? Have you got my car back?' }, askOr([
          { label: 'Ask him to lend you one of his. (Charisma)', if: () => S.flags.phinDay !== day, then: [
            { do: () => { S.flags.phinDay = day; } },
            { check: { stat: 'cha', dc: 8, faction: 'mechanics', label: 'Talk Phineas round', planned: true },
              pass: [{ say: 'I count those cars every night, you know. Every morning and all. I\'ve never once been out.' }, { say: 'So I must\'ve counted wrong today, because there\'s one too many, over by the points. Go on, take it, before I count again.' }, { do: () => { S.flags.car = 'lent'; api.setQuest('bridge', 2); } }],
              fail: [{ say: 'No. They\'re good cars, and they\'ve all got somewhere to be. Ask me again tomorrow, though. I\'m not made of stone.' }] },
          ] },
          { label: 'Say you are the car inspector. (A lie)', if: () => S.flags.phinDay !== day, then: [
            { do: () => { S.flags.phinDay = day; } },
            { who: '', say: 'You ask to see his figures, and you look just over the top of his head while you say it, the way an inspector would.', made: true },
            { check: { stat: 'cha', dc: 8, faction: 'mechanics', label: 'Pretend to be the car inspector', planned: true, lie: true },
              pass: [{ who: '', say: 'He\'s up before you\'ve finished. He puts on his best hat and walks you round the whole yard, counting every car out loud and giving each one a pat.' }, { say: 'Now, that one by the points, that\'s not one of mine, inspector. Never seen it before in my life. You\'d be doing me a kindness if you took it away.' }, { do: () => { S.flags.car = 'lent'; api.setQuest('bridge', 2); } }],
              fail: [{ say: 'We\'ve not got an inspector! I\'ve been asking for one for years. If they\'d sent one, I\'d have had the kettle on.' }, { say: 'Go on, hop it. Try me again tomorrow, and wear a better hat.' }] },
          ] },
          { label: 'Put me on tonight\'s train. (You\'ll fight the pirates)', then: [
            { do: () => api.untilDark() },
            { who: '', say: 'You lie down in a stone cargo car, under a sack that smells of onions. After an hour the train starts to move. An hour after that, somebody lands on the sack.', fx: 'carhum' },
            { battle: 'pirates',
              win: [{ who: '', say: 'The pirates let go, one after another, and the last of them gives you a wave as he shrinks away down the line. It\'s dawn, and you can see your breath, when the car gets back to the depot.' }, { do: () => api.overnight() }, { say: 'That\'s one Bramblebeard had off me last month! Look, it\'s still got my chalk on. Oh, come here, you beauty. Go on, get it down to the river before I go soft and keep it.' }, { do: () => { S.flags.car = 'taken'; api.setQuest('bridge', 2); } }],
              lose: [{ do: () => { api.overnight(); api.carriedOut('depot', 18, 10, 2); } }, { say: 'Put you off at the points, did they, the pirates? And folded your coat for you. They always fold the coat. I\'d sooner they were rude.' }] },
          ] },
        ])];
        if (q === 2) return [
          { say: 'Right. Runes under the car, runes on the two broken ends, and they can\'t stand each other, so up she stays. That\'s all a railway is, is that. Isn\'t it grand?', src: 'Lore/New Squishnesta.md#the-trains' },
          { say: 'Bartholomew\'s the engineer. He\'d have done this in his sleep, and talked all the way through it. Any road. I\'ll hold the lamp, you hold the chalk.' },
          { menu: [
            { label: 'Do it now. (It\'ll take all night)', leave: true, then: [
              { check: { stat: 'int', dc: 6, label: 'Chalk the sigils', planned: true },
                pass: [{ who: '', say: 'The car settles into the gap like a cat into a warm chair, and hangs there, humming, with the river going by underneath.', fx: 'carhum' }],
                fail: [{ who: '', say: 'The car goes into the gap at a slant, has a wobble, and stays put. You can walk across it perfectly well, if you lean.', fx: 'carhum' }] },
              { do: () => { S.flags.bridged = true; if (S.flags.car === 'won') S.flags.tableGone = true; api.setQuest('bridge', 3); api.earn(500); api.overnight(); return api.travel('square', 3, 12, 2, 'You and six dwarves work most of the night by one lamp, passing round one flask of tea.'); } },
              { who: '', say: 'It\'s morning, and there\'s mist coming off the river. Phineas is sitting on the bank with the lamp between his boots, still lit, looking at the bridge.' },
              { say: 'Here, five silver. It was in Bartholomew\'s mug. He\'d not mind. He\'d only have spent it on chalk.' },
              { say: 'Nobody ordered this bridge, and nobody\'s paying for it, so there\'s nobody can tell us to take it out again. I\'ve been sat here going over it, and I\'m right, aren\'t I?' },
              { do: () => api.shift('mechanics', 1, 'You and the depot\'s dwarves mended the river bridge with a cargo car.') },
            ] },
            { label: 'Not tonight.', leave: true },
          ] },
        ];
        return [{ say: 'I walked over our bridge this morning. Twice. I told everybody I\'d gone back for my hat, and I had it on.' }, askOr([])];
      }],
      shrug: 'Don\'t know, and I\'ve no time to find out. There\'s a train due!',
      about: {
        crates: { made: true, say: ['I came in one morning and there\'s a staircase in that warehouse. We\'ve not got an upstairs! And I can\'t pull it down, because some helpful soul\'s gone and put it on the inventory.'] },
        hours: { made: true, say: ['It\'s Tock you want, for hours. I do cars. If I start on hours as well, I\'ll never get home.'] },
        bartholomew: { src: 'NPC Sheets/Bartholomew Groundshaker.md', say: ['He\'s my engineer. He went to show some visitor the sigils. He\'d show anybody, he\'d show a pigeon if it stood still. Nobody\'s seen him since.', 'We\'ve kept his mug.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['Half of it works. I\'d tell you which half, but it\'ll have moved by the time you get there.'] },
        college: { src: 'Lore/Places/The Red Line Depot.md', say: ['People think the College runs this place. They\'re a contractor! I\'ve got that in writing, and I\'ve got the writing in a frame.'] },
        bramblebeard: { src: 'Lore/Factions.md#the-bootleggers', say: ['He cuts the cars off the back of my trains, and then he comes and has a drink with my lads. And they like him! I like him. He asks after my knees.'] },
        party: { src: 'Sessions/Session Three.md', say: ['Some lot had a shoot-out in my yard one night. I never found out who. I know how many holes they left, because I\'m the one going round with the filler.'] },
        trains: { made: true, say: ['Everybody says a train flies. Does it heck. It\'s two stones having an argument, and you\'re sat on one of them. Get down here and look, you can see them at it!'] },
      } },
    { id: 'dagny', map: 'depot', x: 21, y: 11, dir: 0, name: 'Dagny Coalbright', faction: 'mechanics',
      look: { size: 'd', skin: '#c08a62', hair: '#c86a3a', top: '#4a5a6a', legs: '#3b3a48', cut: 'bun' },
      talk: [(S, api) => {
        const q = S.quests.hours || 0, met = S.flags['met:dagny']; S.flags['met:dagny'] = true;
        if (q === 3) return [{ say: ({ paid: 'It\'s on my pay slip, look. "Six hours, moon." I\'ve had a bath, and I\'ve been to bed, and I took the pay slip with me.', off: 'We took our six hours off, the whole shift, all at once. I slept through every minute of mine. I don\'t think anybody\'s ever given me anything as nice.', clock: 'You got that clock put right, and it was home time. It\'d been home time for more than a week, and there we all were, still holding things.' })[S.flags.hoursEnd], made: true }, askOr([])];
        if (q === 2) return [{ say: 'That\'s three who saw it? Good. Go and see Mr Tock, by the big clock. He\'ll want to tell you about the boxes on his form. Don\'t let him get going.', made: true }, askOr([])];
        if (q === 1) return [{ say: `Found anybody who saw the moon stop? ${[!S.flags['saw:blink'] && 'Try Blink, the lookout on Bill\'s block.', !S.flags['saw:bambi'] && 'Try Bambi, the baker. She\'s up all night.', !S.flags['saw:mrsmillbank'] && 'Try Mrs Millbank, up at the Manor. She doesn\'t sleep. She sits up and disapproves.'].filter(Boolean).join(' ')}`, made: true }, askOr([])];
        return [
          { say: met ? 'Still on shift. Same one. Is there any news about our six hours?' : 'Keep your voice down. That\'s Ottar, and he\'s asleep. He has to do it standing up, because if he lies down, that counts as us knocking off.', made: true, learn: ['hours'] },
          { say: 'We knock off when the moon goes behind the warehouse. That\'s the agreement. And one night last week it stopped where it was, for six hours, and didn\'t go behind anything. So we went on working.', src: 'Sessions/Session Two.md' },
          { say: 'The pay office says there weren\'t any extra hours. Well, if there weren\'t, then we\'ve not finished, have we? So it\'s been the one shift ever since. We\'ve had a birthday in it.', made: true },
          askOr([{ label: 'I\'ll find you some people who saw it.', leave: true, then: [{ do: () => api.setQuest('hours', 1) }, { say: 'Three should do it, people who were up all night. There\'s Blink, the lookout on Bill\'s block. There\'s Bambi, the baker. And there\'s Mrs Millbank, up at the Manor. Get some rest first, you look tired.' }] }]),
        ];
      }],
      shrug: 'I don\'t know. I had it a minute ago, and it went.',
      about: {
        hours: { made: true, say: ['I don\'t know why the moon stopped. Nobody does, and they can take their time finding out. It\'s only the six hours\' pay I\'m after.'] },
        moon: { made: true, say: ['I used to like the moon. I used to point it out to people. Now I look at it the way you\'d look at a lodger who\'s behind with the rent.'] },
        bartholomew: { src: 'Sessions/Session Two.md', say: ['The last any of us saw of him, he was locking the gate. It was the same night the moon stopped. There was a party on, down by the warehouses, you could hear it from here.'] },
        crates: { made: true, say: ['We have our dinner on that staircase in the warehouse. It\'s the only thing in this depot that\'s ever gone up.'] },
      } },
    { id: 'ottar', map: 'depot', x: 20, y: 12, dir: 0, name: 'Ottar', faction: 'mechanics', when: (S) => S.quests.hours !== 3,
      look: { size: 'd', skin: '#e0b090', hair: '#e8cc78', top: '#5a4a3a', legs: '#3b3a48', beard: '#e8cc78', hat: 'cap', hatCol: '#4a5a6a', bird: true },
      talk: [{ who: '', say: 'Ottar\'s asleep on his feet with his eyes open, snoring a bit. There\'s a small bird on his hat, and it\'s asleep as well.', made: true }, { say: 'Mind the points.' }, { who: '', say: 'He doesn\'t wake up.' }] },
    { id: 'tock', map: 'depot', x: 23, y: 9, dir: 0, name: 'Mr Tock', faction: 'mechanics',
      look: { size: 'm', skin: '#f0d2b4', hair: '#5a5048', top: '#e8e4dc', legs: '#3a3a44', specs: true, cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.hours || 0, day = Math.floor(S.clock / 24), met = S.flags['met:tock']; S.flags['met:tock'] = true;
        const end = (how, copper, ...more) => [...more, { do: () => { S.flags.hoursEnd = how; api.setQuest('hours', 3); api.earn(copper); api.shift('mechanics', 1, 'You got the depot\'s night shift the six hours they were owed.'); } },
          { who: 'Dagny Coalbright', say: 'Ottar. Ottar. OTTAR. It\'s all right. You can lie down now.' }, { who: '', say: 'Ottar lies down right where he is, all in one go, and somebody puts a coat over him. The bird comes back, and settles on his boots.' }, { who: 'Dagny Coalbright', say: `The shift had a whip-round for you. It's ${copper} copper. I was going to make a speech, but I'm going to bed. Thank you.` }];
        if (q === 3) return [{ say: ({ paid: 'I\'ve drawn a new box on the form, and it says "Moon". It\'s there if anybody should need it, and I hope very much that nobody ever does.', off: 'The night shift has had its six hours off. I had to give a reason, so I\'ve written it down as weather.', clock: 'The clock\'s correct now. I\'d been having my breakfast at lunchtime ever since the moon stopped, and I\'d put it down to nerves.' })[S.flags.hoursEnd], made: true }, askOr([])];
        if (q !== 2) return [{ say: met ? 'The pay office is open, do come up to the hatch. If it\'s about the six hours, I\'m afraid that the answer\'s on the clock.' : 'This is the pay office, and I\'m Mr Tock. If it\'s on the clock, I pay it. If it isn\'t on the clock, then it didn\'t happen, and we can all sleep at night.', made: true, learn: ['hours'] }, askOr([])];
        return [
          { who: '', say: 'You put three things on the counter: a loaf of bread like a brick, a pressed flower, and a piece of paper signed "A Lamp Post". Mr Tock lines them up so that the edges are straight.', made: true },
          { say: 'So a baker, a lady and a piece of street furniture all say that the moon stood still for six hours. Oh dear. My clock says that it didn\'t, you see, and I set that clock myself.' },
          { menu: [
            { label: 'Ask him to write "six hours, moon stopped" on the timesheet. (Charisma)', if: () => S.flags.tockDay !== day, leave: true, then: [
              { check: { stat: 'cha', dc: 7, faction: 'mechanics', label: 'Talk Mr Tock into it', planned: true }, pass: end('paid', 200, { say: 'But there isn\'t a box for the moon.' }, { who: '', say: 'You wait. He looks over his shoulder. Then he picks up a ruler and, very slowly, with his tongue between his teeth, he draws one.' }, { say: 'There. Six hours, at the night rate. Goodness, my heart\'s going. Please don\'t tell anybody that I can do that.' }),
                fail: [{ do: () => { S.flags.tockDay = day; } }, { say: 'I\'m so sorry, but there isn\'t a box on the form for "moon". There won\'t be one tomorrow, either, but do come back and ask me. I\'d feel better if somebody did.' }] },
            ] },
            { label: 'Ask for six hours off for them, instead of the money.', leave: true, then: end('off', 120, { say: 'Time off? Oh, but I can give them time off! There\'s a box for that, look, just here. Nobody\'s ever asked me for it before.' }) },
            { label: 'Ask him what he sets the clock by.', if: () => S.flags.clockSeen, leave: true, then: end('clock', 300, { say: 'By the moon, of course. Every night at ten, when it\'s just over the...' }, { who: '', say: 'Mr Tock stops. He looks at the clock, and then up at the sky. He takes his spectacles off, cleans them for rather a long time, and looks at the clock again.' }, { say: 'Then this clock\'s been six hours slow since the moon stopped. Everybody in this yard has been six hours late for more than a week, and so have I. Oh, those poor people.' }, { who: '', say: 'He winds the clock on by six hours. It strikes home time, and all over the yard forty people put down whatever they were holding.', fx: 'townbell' }) },
            { label: 'Come back later.', leave: true },
          ] },
        ];
      }],
      shrug: 'I\'m afraid that isn\'t a pay matter. I wish it were. I\'d know where to look it up.',
      about: {
        hours: { made: true, say: ['I\'ve nothing against the night shift, they\'re very good people. But if I pay them for what the sky does, where does it stop? The next person would come in with a sunset.'] },
        moon: { made: true, say: ['The moon isn\'t on the payroll. I did check, in case we owed it anything.'] },
        trains: { made: true, say: ['Every car that leaves this yard goes down in my book, and so does every car that comes back. I\'ve been asked not to mention that they aren\'t always the same number.'] },
        depot: { made: true, say: ['I know exactly when everybody in this depot had their lunch. I don\'t do anything about it. I just like to know that they\'ve had it.'] },
      } },
    { id: 'rivet', map: 'depot', x: 26, y: 11, dir: 0, name: 'Rivet', faction: 'mechanics',
      look: { size: 'd', skin: '#8f5f42', hair: '#241c20', top: '#a8643a', legs: '#3b3a48', cut: 'bun' },
      talk: meet('rivet', [
        { say: 'Stand there. No, there, if you\'re fond of that foot. This car wants to go up, and this chain says it\'s stopping down, and I\'m with the chain.', src: 'Lore/New Squishnesta.md#the-trains' },
      ], { say: 'Watch your feet. And your fingers. Still got all of them? Smashing.' }),
      shrug: 'Couldn\'t tell you. Pass us that spanner.',
      about: {
        crates: { made: true, say: ['Whoever put that staircase up knew nothing about building, and was strong as you like. I\'ve had a good kick at it. Soundest thing in the yard.'] },
        trains: { made: true, say: ['Shush a sec. Hear that hum? That\'s a happy car. Now listen to that one. That one\'s not happy. Don\'t stand near that one.'] },
        bartholomew: { src: 'NPC Sheets/Bartholomew Groundshaker.md', say: ['He used to talk to the sigils. Good morning, how are we, all that. We laughed at him. They\'ve not been right since he went, so I say good morning to them now. Shift your elbow.'] },
        bramblebeard: { made: true, say: ['Don\'t drink with him. If you\'re going to drink with him, have a big dinner first, and count your teeth before you start.'] },
      } },
    { id: 'bramblebeard', map: 'depot', x: 30, y: 18, dir: 0, still: true, name: 'Bramblebeard', faction: 'families',
      look: { size: 's', skin: '#e0a27c', hair: '#b5482e', top: '#6a2f4a', legs: '#2f2a3a', beard: '#b5482e', hat: 'tricorn', hatCol: '#2f2433', eyepatch: true },
      talk: [(S) => {
        const met = S.flags['met:bramble']; S.flags['met:bramble'] = true;
        return [
          { say: met ? 'You\'re back! Sit, sit. And you\'ve still got all your teeth. Well, there\'s no rush.' : 'Come aboard, come aboard! Welcome to the docks. Now SIT, you\'re standing there like somebody with a question, and I can\'t be asked things by a person with no drink.', src: 'Lore/Factions.md#the-bootleggers' },
          askOr([
            { label: 'I want that cargo car.', if: () => S.quests.bridge === 1, then: [
              { say: 'My table? You walk into my docks, and you want my TABLE? Oh, I like you. I\'ll drink you for it.', made: true },
              { say: 'We\'ll be on the honey stuff, because nothing else works on us. If you\'re still sitting up when I\'m not, the car\'s yours. I came by it honestly myself, off the back of a train.', src: 'Mechanics/Items and Equipment.md#the-bees-needs' },
              { menu: [
                { label: 'Pour.', leave: true, then: [
                  { drink: { foe: 'Bramblebeard', die: 10, target: 24, label: 'Drink against Bramblebeard for the car' },
                    win: [{ say: 'Did you see that? Did everybody see that? At my own table! No, no, leave me, I\'m going to lie down here now. I was going to anyway. Lovely bit of deck.' }, { who: '', say: 'His crew take the tablecloth off the car and fold it between them, corner to corner, the way somebody\'s mother taught them. One of them shakes your hand.' }, { do: (S2, api) => { S2.flags.car = 'won'; S2.flags.tableBare = true; api.setQuest('bridge', 2); } }],
                    lose: [{ who: '', say: 'It\'s morning, and your whole head tastes of honey. There\'s a tooth in your pocket. You count your own, and they\'re all there, so it must be somebody else\'s.', src: 'Lore/Factions.md#the-bootleggers' }, { do: (S2, api) => { api.overnight(); } }, { say: 'You went down like a gentleman. Slid, really. It was beautiful, we all stood up. Same again tonight?' }] },
                ] },
                { label: 'Perhaps not.', leave: true, then: [{ say: 'Wise! I was wise once. Terrible afternoon. Sit down anyway.' }] },
              ] },
            ] },
          ]),
        ];
      }],
      shrug: 'HA! Not a clue. Ask me another.',
      about: {
        finnegan: { src: 'Lore/Factions.md#the-bootleggers', say: ['Finnegan\'s my brother. Well, half of him is, and wouldn\'t you know it, it\'s the half that owes me money.'] },
        bill: { src: 'Lore/Factions.md#the-bootleggers', say: ['Bill\'s the only honest man in the Red Line. I\'d trust him with my life. The rest of them I wouldn\'t trust with a spoon, and I\'ve lost some lovely spoons.'] },
        depot: { src: 'Lore/Factions.md#the-bootleggers', say: ['Depot? What depot? These are the DOCKS, where the ships come in. If you see a train, that\'s a ship, and if there\'s a nice car on the end of it, that\'s mine.'] },
        trains: { made: true, say: ['Once an hour that train goes past with no roof on, all her cargo sitting out in the fresh air, looking at me, and they call US thieves!'] },
        seaside: { src: 'Sessions/Session Four.md', say: ['I run between here and Seaside. Have you seen the sea? Oh, you should! It\'s just like this, only it never keeps still. I don\'t know how they put up with it.'] },
      } },
  ];

  // Who is behind each door on Bill's round, and what they say about meat.
  const doors = {
    eager: [{ who: 'A child', say: 'MUM! IT\'S THE MEAT!' }, { who: 'Mum', say: 'Let them in, then! Not in those boots.' }, { who: '', say: 'Somebody gives you two biscuits, and you eat them standing on the mat.' }],
    polite: [{ who: 'A hand', say: 'We don\'t owe anybody anything.' }, { who: '', say: 'The hand takes the parcel, goes in, and comes out again with a jar of buttons.' }, { who: 'A hand', say: 'That\'s not payment. Those are just some buttons.' }],
    dark: [{ who: 'Through the door', say: 'Leave it on the step.' }, { who: '', say: 'You leave the parcel on the step. You\'re nearly at the corner when the door opens.' }, { who: 'Through the door', say: 'Is Bill well? Tell him my leg\'s held up. The one he saw to.' }],
    pickles: [{ who: 'An old couple', say: 'Is it Feast Week already?' }, { who: 'An old couple', say: 'He never forgets us. Tell Bill thank you. No, tell him it was tough. He likes to worry.' }],
    grudge: [{ who: 'A man in a doorway', say: 'From Bill? I haven\'t spoken to Bill in four years.' }, { who: '', say: 'He looks at the parcel for some time. He doesn\'t give it back.' }, { who: 'A man in a doorway', say: 'What cut is it?', src: 'Lore/Factions.md#feast-week' }],
  };

  // --------------------------------------------------------------- people
  // Robert tells one of these per ale, newest first. `s` is the session that
  // made it public; nothing later than asOf.session is told.
  const rumours = [
    { s: 0, src: 'Lore/New Squishnesta.md',
      text: 'Nobody knows what happened to Old Squishnesta. Some say it never existed.' },
    { s: 0, learn: ['party', 'finnegan', 'floor'], src: 'Sessions/Session Zero.md',
      text: "Four strangers took Finnegan's job out in Hamlet. I hear the tavern floor there still hasn't recovered." },
    { s: 0, src: 'Sessions/Session Zero.md', mark: ['caves'],
      text: 'Two people walked out of the caves under the Castle. She was leading him by the hand, and he was grey with ash from top to toe. They\'d been down there for days. People don\'t come OUT of there.' },
    { s: 1, learn: ['war'], src: 'Sessions/Session One.md',
      text: 'We\'ve had two or three years of going without, to pay for a war. Everyone knows there\'s a war on. Ask anyone who it\'s against.' },
    { s: 3, src: 'Sessions/Session Three.md', mark: ['depot'],
      text: 'There was a shoot-out at the old depot, on the far edge of the Red Line. Nobody official\'s said a word about it.' },
    { s: 5, learn: ['sky'], src: 'Sessions/Session Five.md',
      text: 'The night of the party at the College, the sky went bright, and a white dome came down over the whole city. The College hasn\'t explained it. The College never does.' },
    { s: 6, src: 'Sessions/Session Six.md', mark: ['bridge', 'college', 'castle'],
      text: 'Somebody blew up the road between the College and the Castle, and the bridge over the Brightwater, on the same night. That\'s two charges. They knew what they were doing.' },
    // Eight and Nine happened under the College and behind its doors. Nobody in a tavern knows.
    { s: 10, learn: ['moon'], src: 'Sessions/Session Ten.md',
      text: 'Did you see the Moon? She rolled over to full while people stood and watched. Then she went dark, all but one point, and a light came down on the College.' },
    { s: 10, src: 'Sessions/Session Ten.md',
      text: 'There was a comet, the same night as that business with the Moon. People say it was dimmer than it should\'ve been, as if somebody had been at it.' },
    { s: 11, learn: ['geese', 'party'], src: 'Sessions/Session Eleven.md', mark: ['lastfarm', 'lake'],
      text: 'Two horses and no wagon went out past the last farm, and there was trouble with geese at the lake. When I say geese, I mean the big ones.' },
  ];

  const sayRumour = (S, api) => {
    const known = rumours.filter((r) => r.s <= asOf.session).reverse();
    const r = known[S.ale % known.length];
    S.ale += 1;
    return [{ say: r.text, mark: r.mark, learn: r.learn }];
  };

  const npcs = [
    // ------------------------------------------------ the square
    { id: 'oldmunchkin', map: 'square', x: 4, y: 13, dir: 2, name: 'Old Munchkin', faction: 'families', voice: { pace: 0.85, pitch: 0.84, breath: 1.8 },
      look: { size: 's', skin: '#e8b48a', hair: '#d9d9e0', top: '#7a4fa3', legs: '#3b2a4a', hat: 'cap', hatCol: '#c2452f' },
      talk: meet('oldmunchkin', [
        { say: 'That river\'s the Brightwater. They call it the Squish now.', src: 'Lore/Places/The River Squish.md' },
        { say: 'It glistens. There\'s something in the water itself. Old maps and old people still say Brightwater.' },
        { say: 'And past the red brick is Munchkinland. You\'ll hear another name for that, too.', mark: ['redline'], src: 'Lore/New Squishnesta.md' },
      ], { say: 'It\'s still the Brightwater, whatever they tell you.' }),
      shrug: 'I only know about the river, and it\'s got two names.',
      about: {
        redline: { src: 'Lore/Places/The Red Line.md', say: ['It\'s Munchkinland. My gran called it that, and hers did.', 'Then somebody laid a road of red brick round it, and named the whole place after the road.'], learn: ['ceding'] },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: (S) => (S.align.families >= 2 ? ['There used to be a third more of Munchkinland. The Millbanks settled it, to keep the peace. One day the new border went down, and that third was on the outside.', 'There\'s a street out there with the Millbank name on it. That\'s all they\'ve got left of it, and they were the ones who gave it away.'] : ['There used to be a third more of Munchkinland. One day the new border went down, and that third was on the outside.', 'They said it was to keep the peace. Ask who got to keep what.']) },
        bridge: { src: 'Sessions/Session Six.md', say: ['I heard the bridge come down. I thought it was the College blowing something up again.', 'I\'ve fished off this bank for sixty years, and now there\'s a bridge in it.'] },
        maps: { made: true, say: ['Does your map say Brightwater? No? Then they haven\'t finished it.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Bill gives out free meat on feast days. He forgets what you owe him.', 'You don\'t forget. That\'s how it works.'], learn: ['families'] },
        families: { src: 'Player Materials/Player Primer.md#names-everyone-knows', say: ['There are five families. You won\'t hear me say so near the Castle.'] },
        candy: { src: 'Lore/Places/The Red Line.md', say: ['Candy was a treat, once. You had it at harvest time.', 'Now look how much of it\'s on the pavement, and tell me it\'s a treat.'] },
      } },
    { id: 'student', map: 'square', x: 19, y: 9, dir: 0, name: 'College student', faction: 'college',
      look: { size: 'm', skin: '#f1d2b0', hair: '#e9e2a8', top: '#3b5fa8', legs: '#3b5fa8', robe: true, ears: true },
      talk: meet('student', [
        { say: 'The trains don\'t cancel gravity, whatever you\'ve heard.', learn: ['trains'], src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'A word of advice. If you cross a mage and he rips you to shreds, they\'ll say it was your own fault.', src: 'Lore/New Squishnesta.md' },
        { say: 'I\'ve got exams. The Divination school\'s packed, and all the others have gone quiet.', mark: ['college'], src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
      ], { say: 'I\'m revising. This is what it looks like.', made: true }),
      shrug: 'That\'s not on the reading list.',
      about: {
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['A chit\'s a slip of paper. You write what you want on it, and it comes. If you write it badly, that comes as well.', 'Don\'t sign a chit you haven\'t read. Don\'t sign one you have read, either, if it\'s long.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The runes under the cars and the runes on the track repel each other. A gentle push of evocation moves the train along.', 'People say trains float. They\'re falling, and the track won\'t let them.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['The College is six schools, with a spire each and one quad in the middle. You don\'t browse in our library. You write a chit, and the book comes to you.', 'If you owe the library a book, somebody comes to you for that as well.'] },
        castle: { src: 'Lore/Places/The Castle.md', say: ['The Castle\'s next door to the College. They\'ve got the crown, and we\'ve got the stairs.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['There was a party in the quad. Then there was a great deal of light, and then there was a dome over the whole city.', 'They told us it was a College matter. I live at the College, and that\'s all they told me.'] },
        moon: { src: 'Sessions/Session Ten.md', say: ['The Moon rolled over to full while I was looking at her. You can\'t revise for that.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: ['The College\'s mapmakers did that map. "Complete and correct", they say.', 'The bit in the corner that says "of no interest"? I haven\'t been there either.'], mark: ['redline'] },
        bridge: { src: 'Sessions/Session Six.md', say: ['The bridge came down the same night as the road. I have to walk round by the Tanners to get to a lecture.'] },
      } },
    { id: 'farmer', map: 'square', x: 28, y: 11, dir: 2, name: 'Homesteader', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#6b4423', top: '#7c9a3d', legs: '#5a4630', hat: 'straw' },
      talk: meet('farmer', [
        { say: 'I\'m up from Squishnestashire with the squash. They load the train cars out there, and they float in here.', learn: ['trains'], src: 'Lore/Places/Squishnestashire.md' },
        { say: 'The trains don\'t stop for us, though. If you want to see your cousin two villages over, you walk. Mostly we want to be left alone.', mark: ['station'] },
      ], { say: 'Want a squash?' }),
      shrug: 'I don\'t know. I grow squash.',
      about: {
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['The train lines all run out from the City, like spokes. They never go from one village to another.', 'I asked once whether that was an accident. The man wrote my name down.'] },
        seaside: { src: 'Sessions/Session Five.md', say: ['There\'s a beach at Seaside. My sister\'s got a picture of it. That\'s as near as any of us has been.'] },
        stops: { made: true, say: ['My village hasn\'t got a name. It\'s Second Stop, South-west. When people ask where I\'m from I say "south-west", and by the time I\'ve said "second", they\'ve gone.'] },
        station: { made: true, mark: ['seaside'], say: ['The station\'s at the north end of town. Every squash in the City\'s been through it.', 'There\'s a line to Seaside from there, too. I\'ve never been.'] },
        hamlet: { src: 'Lore/Places/Hamlet.md', say: ['Hamlet\'s the only village of ours they bothered to give a name. It isn\'t even a township now.'], learn: ['township'] },
        township: { src: 'Lore/Places/Hamlet.md', say: ['Hamlet was a township until they dissolved it, not twenty years back. Nobody came to tell them. There was a letter.'] },
        war: { src: 'Sessions/Session One.md', say: ['The war takes a third of our squash. I\'ve never seen the war.', 'I\'ve seen the forms.'] },
        geese: { made: true, say: (S) => (S.quests.goose >= 5 ? ['You\'re the one who sorted out that goose? I heard about it from a man who heard it on the squash train.'] : ['Ordinary geese are fine. You mean the ones at the lake? No. Those aren\'t geese, those are weather.']), mark: ['lake'] },
        maps: { made: true, say: ['Your map\'s got the railway on it, and the City. The rest\'s just yellow. I live in the yellow.'] },
      } },
    { id: 'dwarf', map: 'square', x: 22, y: 15, dir: 3, name: 'Depot hand', faction: 'mechanics',
      look: { size: 'd', skin: '#d9a273', hair: '#a8562a', top: '#5a6b7c', legs: '#2f3640', beard: '#a8562a', hat: 'cap', hatCol: '#39424e' },
      talk: meet('dwarf', [
        { say: 'A cargo car\'s an open stone basin. It\'s got no roof and no doors. Freight goes in over the side and comes out the same way.', learn: ['trains'], src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'We\'re short an engineer at the depot. Nobody\'s seen Bartholomew Groundshaker since the night of the shooting.', mark: ['depot'], learn: ['bartholomew'], src: 'NPC Sheets/Bartholomew Groundshaker.md' },
      ], { say: 'We still haven\'t found our engineer.' }),
      shrug: 'You\'re asking the wrong dwarf. I lift things.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['There are runes under the cars, and runes on the track, and they can\'t stand each other. That\'s the whole railway.', 'We build the cars. The College makes them hate each other.'] },
        bartholomew: { src: "Player Materials/People You've Met.md#bartholomew-groundshaker", say: ['Bartholomew\'s the best sigil man on the line. He\'d show anybody how the runes work. Anybody at all. We\'d told him to be careful about that.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['The depot\'s on the far edge of the Red Line, and half of it\'s rust. The fence is ten foot high, and it rattles so much that you can hear somebody climb it from the river.', 'Phineas Smithson\'s the foreman. He\'s having a bad year.'] },
        bridge: { made: true, say: ['They say the gap in the bridge is fifteen foot. We\'ve got cargo cars longer than that.', 'I\'m not suggesting anything. I\'m only saying how long they are.'] },
        station: { made: true, say: ['The Train Station\'s the College\'s, and it\'s polished. Ours is the depot, with the holes in it.'] },
        college: { src: 'Lore/Places/The Red Line Depot.md', say: ['The College is a contractor at our depot. They\'ll tell you it\'s the other way about.'] },
      } },
    // They are here day and night: they light the lamps, wait, and put them out again.
    { id: 'posy', map: 'square', x: 11, y: 10, dir: 1, name: 'Posy', faction: 'merchants', made: true,
      look: { size: 'm', skin: '#b9825a', hair: '#2f2118', top: '#d08a2e', legs: '#4a4038', hat: 'cap', hatCol: '#4a4038' },
      talk: meet('posy', [
        { say: 'Bess and I light the lamps in this square. We light them when it gets dark, and we put them out in the morning. In between, we play with a bean bag.', made: true },
        { say: 'Do you want a go?', made: true },
      ], { say: 'The lamps are all looked after, so we\'re playing with the bean bag. Do you want a go?', made: true }, [playSquare]),
      shrug: 'I don\'t know about that. I only know about lamps.',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['You brought that piano right through the middle of our game! Bess won\'t let me count the kick that hit it. I think it was the best one.'] : ['If a piano\'s going to the College, it\'ll have to come through here. It can go round us. We\'re busy.']) },
        college: { made: true, say: ['There are two students at the College who play with a bean bag too. They say their best is twenty-one kicks. When they get past ten, you can hear them shouting from here.'] },
        board: { made: true, say: ['Our lamps are bright enough to read the Board by at night. That was meant to be a good thing. Now people stand there all night, reading it.'] },
        redline: { made: true, say: ['We only do the lamps on this side of the red brick. I asked Bess why, and she said that\'s as far as she wants to carry the ladder.'] },
      } },
    { id: 'bess', map: 'square', x: 13, y: 10, dir: 2, name: 'Bess', faction: 'merchants', made: true,
      look: { size: 'm', skin: '#e6b694', hair: '#c9c4bc', top: '#4f7a78', legs: '#4a4038', apron: true },
      talk: meet('bess', [
        { say: 'I\'ve been lighting the lamps in this square for thirty years. Posy started in the spring, and brought the bean bag idea along. I made the bag, out of a sock.', made: true },
        { say: 'You can have a go with it, if you like.', made: true },
      ], { say: 'Posy counts the kicks out loud. I count them again, properly. Do you want a go?', made: true }, [playSquare]),
      shrug: 'Nobody\'s told me anything about that.',
      about: {
        bridge: { made: true, say: (S) => (S.flags.bridged ? ['People can get over the river again, now that there\'s a train car in the gap. I\'ve walked across it twice, just to have a look at it.'] : ['The bridge has a gap in the middle, so hardly anybody comes up Bridge Street now. That does leave more room for the bean bag.']) },
        drum: { made: true, say: ['When people come out of the Drum at night, they stop under our lamps to count their money. Then they sigh, and go home.'] },
        hamlet: { made: true, say: ['The mist in Hamlet shines by itself, so they don\'t need a lamplighter. I wouldn\'t like to live there.'] },
      } },
    { id: 'cornerkid', map: 'square', x: 12, y: 22, dir: 2, name: 'Corner kid', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#2a1c24', top: '#ff7ab8', legs: '#2f3640', hat: 'cap', hatCol: '#ffd166' },
      talk: meet('cornerkid', [
        { say: 'This is the Red Line. The bricks are a road, not a wall. Anyone can walk in.', mark: ['redline'], learn: ['candy'], src: 'Lore/Places/The Red Line.md' },
      ], { say: 'You again.' }, [
        { label: 'What are you selling?', then: [
          { say: 'Giggle Juice. It\'s twenty copper. It starts out as just a sugary drink.', src: 'Mechanics/Items and Equipment.md#giggle-juice' },
          { menu: [
            { label: 'Buy one (20 copper)', leave: true, then: [(S, api) => api.buy('giggle', 20)] },
            { label: 'No.', leave: true },
          ] },
        ] },
      ]),
      shrug: 'Who wants to know?',
      about: {
        piano: { made: true, say: ['Miss Crotchet taught me that song, on a table, because my hands were sticky. I can still play it on any table you like.'] },
        candy: { src: 'Lore/Places/The Red Line.md', say: ['That smell\'s candy. The sugar rots in the street. You stop noticing.', 'You haven\'t been selling any, have you? If you have, don\'t tell me about it.'] },
        redline: { src: 'Lore/Factions.md#the-corner-crew', say: ['This is my corner. The next one\'s somebody else\'s. It matters where mine stops.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: ['Show me your map. Ha! There\'s nothing on it.', 'That\'s where I live. Right there, in the nothing.'] },
        families: { made: true, say: ['My family? I\'ve got a mum. Was there anything else?'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Bill\'s candy\'s the best. Everybody\'ll tell you so, and they aren\'t just being nice.'] },
        don: { src: 'Lore/Factions.md#the-don', say: ['I\'ve never met the Don. I never want to be the sort of person who has.'] },
        depot: { src: 'Sessions/Session Three.md', say: ['There was shooting at the depot. I wasn\'t there. Nobody was there. It was very loud for a place with nobody in it.'] },
      } },

    // -------------------------------------------------- the Drum
    { id: 'robert', map: 'drum', x: 5, y: 2, dir: 0, name: 'Robert', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#4a3626', top: '#8a3d2e', legs: '#3b2a1e', apron: true, beard: '#4a3626' },
      talk: [
        { if: (S) => !S.flags.metRobert, then: [
          { say: 'Welcome to the Tavern. The sign says the Battered Drum. Before that it said the Broken Drum, and then the Mended Drum.', src: 'Lore/Places/The Tavern.md' },
          { say: 'We gave up on fixing it.' },
          { do: (S) => { S.flags.metRobert = true; } },
        ], else: [{ say: 'You\'re back again. What\'ll it be?' }] },
        { menu: [
          { label: 'An ale. (5 copper)', then: [(S, api) => {
            if (!api.pay(5)) return [{ say: 'An ale\'s five copper. You\'ve got less than that.' }];
            const out = [];
            if (S.race === 'munchkin') out.push({ who: '', say: 'The ale does nothing for you. Ordinary alcohol never does. It takes mad honey to get a Munchkin drunk.', src: 'Mechanics/Items and Equipment.md#the-bees-needs' });
            return out.concat(sayRumour(S, api));
          }] },
          { label: 'A bed for the night. (2 silver)', then: [(S, api) => {
            if (S.health === 0 && !api.night()) return [{ say: 'You look fine to me, and it isn\'t dark. Keep your silver.' }];
            if (S.health >= 3) return [{ say: 'You\'re hurt too badly for a bed to fix. The student in the white coat can mend you, for silver.' }];
            if (!api.pay(200)) return [{ say: 'A bed\'s two silver. Come back when you\'ve got it.' }];
            api.rest();
            return [{ who: '', say: 'You sleep the whole night, and wake up mended.' }];
          }] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Any work?', then: [
            { say: 'Jobs go on the Questing Board, out in the square. Anyone can pin a flyer. Take one, and the job\'s yours.', src: 'Player Materials/Player Primer.md#the-board' },
            { say: 'Then you come in here and tell people you\'ve taken it. That\'s the custom.' },
          { if: (S, api) => !api.has('map'), then: [{ say: 'If the job\'s out of town, get a map first. The store next door sells them. If you add anything to it, use pencil.' }] },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'I just pour the drinks. I only know what I overhear, and I haven\'t overheard that.',
      about: {
        squirrel: { made: true, say: ['I\'ve nothing against squirrels. I\'m told they\'ve had one in the tavern in Hamlet, and it cost them a floor. Keep yours in the bag.'] },
        drum: { src: 'Lore/Places/The Tavern.md', say: ['This place was the Broken Drum, then the Mended Drum, and now it\'s the Battered Drum.', 'If anybody asks what the official name is, they\'ve come about the taxes.'] },
        finnegan: { src: 'Lore/Places/The Tavern.md', say: ['Finnegan Bramblebush worked out of that table by the wall, handing jobs to whoever answered.', 'He sent four strangers to Hamlet for an envelope a while back. I haven\'t seen him since.', 'I\'ve seen a good many people looking for him.'], learn: ['party'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Finnegan\'s four strangers met in here. One of them sat waiting for a day and a half first.', 'I hear about them more than I see them now. It\'s generally about something that needs mending.'] },
        floor: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['Matthew Barley wrote to me about his floor. The whole letter said "Floor." I think he\'s happy.'] : ['That\'s the floor of Matthew Barley\'s tavern. I sent him my regards, and the name of a carpenter.']), mark: ['hamlet'] },
        war: { src: 'Sessions/Session One.md', say: ['Everyone knows there\'s a war on. Ask anyone who it\'s against.', 'Go on. I\'ve tried it with a full room, and nobody could tell me.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: ['The Red Line\'s got a tavern of its own. I don\'t send people there, and I don\'t stop them going.'] },
        college: { made: true, say: ['People from the College don\'t come in here to be thanked, and they don\'t come in to be blamed.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['It went bright enough to read by, in the middle of the night. Then a white mist went up, and came down over the whole city like a lid.', 'We sold a lot of ale that night. Nobody wanted to be the first one out of the door.'] },
      } },
    { id: 'mender', map: 'drum', x: 11, y: 7, dir: 3, name: 'Restoration student', faction: 'college',
      look: { size: 'm', skin: '#c98d62', hair: '#2a1c24', top: '#e8e2d0', legs: '#e8e2d0', robe: true },
      talk: meet('mender', [
        { say: 'I\'m a second-year in Restoration. For five silver I can Mend you, one Health step at a time. It\'s the first thing they teach us.', mark: ['college'], src: 'Mechanics/Stat Blocks.md#wizard' },
      ], { say: 'It\'s five silver a step. You know how it works.' }, [
        { label: 'Mend me. (5 silver)', then: [(S, api) => {
          if (S.health === 0) return [{ say: 'You aren\'t hurt.' }];
          if (!api.pay(500)) return [{ say: 'It\'s five silver. I\'ve got a bar tab to settle.' }];
          api.heal(1);
          return [{ who: '', say: 'You feel better by one Health step.' }];
        }] },
      ]),
      shrug: 'That\'s not Restoration. You\'d have to ask one of the other schools.',
      about: {
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['My school does bodies. It\'s bumps and bruises downstairs, and surgery upstairs.', 'If there\'s something wrong with your karma, we don\'t treat that.'] },
        sky: { made: true, say: ['The night the sky went white, we had a queue. It was mostly sunburn. At midnight.'] },
        candy: { made: true, say: ['We get people in who\'ve had too much candy. We\'re not supposed to ask which street it came from.'] },
        geese: { made: true, say: ['Did a goose peck you, or bite you? If it\'s a bite, wash it and then come in. If you can still count to ten on your fingers, take your time.'] },
      } },
    { id: 'florian', map: 'drum', x: 9, y: 5, dir: 0, name: 'Florian Moue', faction: 'merchants',
      look: { size: 'm', skin: '#e8c0a0', hair: '#3a2a2a', top: '#7a3a5a', legs: '#3a3040', cut: 'long', hold: 'notebook' },
      talk: meet('florian', [{ say: 'Hush, I\'m in the middle of a kiss. There. I\'m Florian Moue. I write romances. You\'ve probably got one hidden at home.', made: true }, { say: 'This one\'s true. I saw it happen, under the squirrel tree on the Hamlet road, and I haven\'t stopped writing since.', learn: ['sleeper'] }],
        { say: 'I\'m on chapter nineteen. They still haven\'t spoken to each other. It\'s agony.', made: true }),
      shrug: 'I don\'t know. But if you like, I could make it terribly sad.',
      about: {
        sleeper: { made: true, say: (S) => (S.flags.florianTold ? ['"He was cold, so he carried him." I\'ve been a writer for thirty years, and I\'ve been putting in far too many words.'] : ['I was passing in a cart. A giant knelt down under that tree, by moonlight, and took his sleeping love in his arms. He was weeping. I was weeping. The horse was weeping.', 'If I only knew what he SAID. A man like that must have said something.']) },
        drum: { made: true, say: ['I do all my writing in here. When I need a broken heart, I only have to wait until closing time.'] },
        moon: { made: true, say: ['There\'s always a moon in my books. My publisher says I use it too much. I\'d like to see him manage without it.'] },
      } },
    { id: 'regular', map: 'drum', x: 4, y: 6, dir: 2, name: 'Regular', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#8c8c96', top: '#4f6d7a', legs: '#3b2a1e' },
      talk: meet('regular', [
        { say: 'The Don runs things the old way, and he expects respect. Bill the Butcher\'s sweet as anything. I wouldn\'t cross either of them.', learn: ['bill', 'don', 'families'], src: 'Player Materials/Player Primer.md#names-everyone-knows' },
        { say: 'You didn\'t hear the word "family" from me.' },
      ], { say: 'Whatever it was, you didn\'t hear it from me.' }),
      shrug: 'I just drink here.',
      about: {
        families: { src: 'Player Materials/Player Primer.md#names-everyone-knows', say: ['There are five families. Everyone knows, and nobody says it where a City official can hear.', 'Are you a City official?'] },
        don: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['The Don wears a white suit and keeps a cat. If he calls you a friend, go home and think about it.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['The whole Red Line would riot for Bill. He\'d tell them not to, and send round a pie.'] },
        war: { made: true, say: ['The war\'s going well. It must be. It\'s been going for years.'] },
        party: { made: true, say: ['There were four of them, at that table over there. One\'s very large. I moved my stool, and nobody had asked me to.'] },
      } },

    // -------------------------------------------------- the store
    { id: 'shopkeep', map: 'store', x: 5, y: 2, dir: 0, name: 'Shopkeep', faction: 'merchants',
      look: { size: 'm', skin: '#f1d2b0', hair: '#c2452f', top: '#2f8f83', legs: '#3b2a1e', apron: true },
      talk: [
        { if: (S) => !S.flags.metShop, then: [
          { say: 'Welcome! You look like someone at the start of something.', src: 'Lore/Places/The General Store.md' },
          { do: (S) => { S.flags.metShop = true; } },
        ], else: [{ say: 'Welcome back! Still at the start of something?' }] },
        { menu: [
          { label: 'Show me what you\'ve got.', then: [{ shop: 'general' }] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Is there a back room?', then: [
            { say: 'A what? Ha! No. Everything we sell\'s out here, where you can see it.', src: 'Lore/Places/The General Store.md' },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'We might have one out the back! That\'s just an expression.',
      about: {
        squirrel: { made: true, say: ['That\'s a lovely squirrel. It\'s just that I had eleven walnuts on this counter when you came in.'] },
        maps: { made: true, say: ['The map\'s our best seller! It\'s complete and correct. It says so on the front.', 'If it\'s missing from the map, we don\'t stock it.'] },
        store: { src: 'Lore/Places/The General Store.md', say: ['We sell a bit of everything! Everything you can see, at any rate.'] },
        ellis: { made: true, say: ['If you want to look good, we do sunglasses! If you want to see, try Ellis at the bottom of the square!'] },
        candy: { made: true, say: ['We do a boiled sweet. It\'s a sweet, and it\'s been boiled. It won\'t do anything else to you.', 'There\'s a picture card in every packet! Minnow over there wants all twelve, and hasn\'t got ten copper, so Minnow stands there and tells everybody else what they\'re missing.'] },
        party: { made: true, say: ['Adventurers? I love adventurers. They buy rope and never come back for the change.'] },
        college: { made: true, say: ['College people are lovely customers. They pay with little pieces of paper, and I\'ve learned not to keep two in the same drawer.'] },
      } },

    { id: 'minnow', map: 'store', x: 8, y: 5, dir: 2, still: true, name: 'Minnow', faction: 'merchants', made: true,
      look: { size: 's', skin: '#c98f63', hair: '#3a2a20', top: '#5b8fb0', legs: '#6b5138', cut: 'swept' },
      talk: [
        (S) => { const met = S.flags['met:minnow']; S.flags['met:minnow'] = true; return met ? [{ say: 'Have you got any new cards? You can show me. I\'ve washed one of my hands.' }] : [
          { say: 'I\'m Minnow. I\'m collecting Twelve Things Seen from the Train. They\'re picture cards, and there\'s one in every packet of boiled sweets. A packet\'s ten copper, at that counter.' },
          { say: 'You never get the ones you want, so you have to swap with other people. If you give me three that you\'ve got spare, I\'ll give you one that you haven\'t got.' },
        ]; },
        { menu: [
          { label: 'Here are three spares. What have you got for me?', if: (S, api) => { const c = api.cards(); return c.spare.length > 2 && c.missing.length > 0; }, then: [
            (S, api) => { const r = api.swapCards(); return [
              { who: '', say: `You give Minnow three spare cards: "${r.gave[0]}", "${r.gave[1]}" and "${r.gave[2]}". Minnow gives you "${r.got}".` },
              { say: r.left ? `That\'s ${12 - r.left} out of twelve! You only need ${r.left === 1 ? 'one' : r.left} more.` : 'That\'s twelve. You\'ve got TWELVE!' },
            ]; },
          ] },
          { label: 'I\'d like to swap, but I haven\'t got three spares.', if: (S, api) => { const c = api.cards(); return c.spare.length < 3 && c.missing.length > 0; }, then: [
            (S, api) => { const c = api.cards(); return c.have ? [
              { say: `You\'ve got ${c.have} out of twelve. ${['You haven\'t got any spares.', 'You\'ve only got one spare.', 'You\'ve only got two spares.'][c.spare.length]}` },
              { say: 'You could buy some more sweets. You should ask the other adventurers to swap as well, because the ones you can\'t find are easy for somebody else.' },
            ] : [{ say: 'You haven\'t got any cards at all! Buy some sweets at the counter. You don\'t even have to like sweets.' }]; },
          ] },
          { label: 'I\'ve got all twelve cards.', if: (S, api) => !S.flags.cardSet && !api.cards().missing.length, then: [
            { who: '', say: 'You lay the twelve cards out on the floor, in order. Minnow looks at every one of them, with both hands held behind.' },
            { say: 'There\'s a thirteenth card. It\'s never in the packets. You have to write to the printer, and say that you\'ve got all the others.' },
            { say: 'I wrote and said I had, and I hadn\'t. I\'ve felt funny about it ever since. You really have, so it\'s yours.' },
            { do: (S, api) => { S.flags.cardSet = true; api.give('cardinside'); api.token('You\'ve finished the set.'); } },
            { who: '', say: 'Minnow gives you card thirteen, "The Inside of the Train".' },
          ] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'Is there a card of it? Then I don\'t know.',
      about: {
        store: { made: true, say: ['I\'m allowed to stand here all day, as long as I don\'t lean on anything. I go home when the lamps get lit.'] },
        candy: { made: true, say: ['I don\'t like the sweets. I give them to my gran. She\'s got thirty-one of them in a jar, and she doesn\'t like them either.'] },
        trains: { made: true, say: ['I\'ve never been on a train. I know what you see out of the window, though. I know nine of the twelve.'] },
        maps: { made: true, say: ['Is there a card of a map? No. Then what are you showing me it for?'] },
      } },

    // ------------------------------------------------- the spectacles shop
    // The vault gives him a trade, a pupil and one line. How he looks and how he talks are made up.
    { id: 'ellis', map: 'ellis', x: 3, y: 2, dir: 0, name: 'Ellis', faction: null,
      look: { size: 's', skin: '#e6b890', hair: '#b9b2c4', top: '#6b5f9a', legs: '#4a3b52', apron: true, specs: true, cut: 'swept' },
      talk: [(S, api) => {
        const met = S.flags['met:ellis'], q = S.quests.specs || 0; S.flags['met:ellis'] = true;
        const small = races[S.race].size === 's';
        if (q === 2) return [
          { say: 'Well? What did they say?' },
          { who: '', say: 'You tell him. All three of them say their spectacles pinch.' },
          { say: 'They PINCH.' },
          { who: '', say: 'He puts down his cloth. He\'s so pleased that he has to sit down.' },
          { say: 'Nobody says that about a pair they aren\'t wearing.', made: true },
          { say: 'Here\'s four silver for your legs. And take this. It goes in one eye. After that you\'ll notice things, and I\'m sorry.' },
          { do: () => { api.earn(400); api.give('loupe'); api.setQuest('specs', 3); } },
        ];
        return [
          ...(met ? [{ say: q === 1 ? 'Near ones for the one who counts. Far ones for the one who looks. Smoked ones for the one who stares at flames. It isn\'t hard. I told the lad it wasn\'t hard.' : q === 3 ? 'Kathy was in here this morning, to complain that hers pinch. It was wonderful.' : 'What can\'t you see? Things that are near, or things that are far?' }] : [
            small ? { say: 'Come in. You can stand up straight in here. Go on.', made: true } : { say: 'Mind the beam. And that one. And the lamp. I\'m sorry. This place was built for people.', made: true },
            { say: 'I\'m Ellis. I make spectacles for near, and for far, and for both in one pair, with a line across. The line\'s the clever part.', src: 'Lore/Places/Ellis\'s Shop.md' },
          ]),
          { menu: [
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'You look like you\'ve got a problem.', if: (S2) => !S2.quests.specs, leave: true, then: [
              { say: 'I made three pairs for Bill\'s block. One\'s for seeing near, for somebody who counts all day. One\'s for seeing far, for a lookout. One\'s smoked glass, for somebody who stares at flames.', made: true, mark: ['bills'] },
              { say: 'I sent a lad round with them. He found the right three people, but he didn\'t check who got which pair.' },
              { say: 'And all three of them sent word that their spectacles are lovely. That\'s how I knew.' },
              { who: '', say: 'You say that "lovely" sounds all right.' },
              { say: 'It\'s their first pair of spectacles! You get a headache, and you fall off a step! NOBODY says they\'re lovely. They aren\'t wearing them!' },
              { menu: [
                { label: 'I\'ll go and swap them round.', leave: true, then: [{ do: () => { api.setQuest('specs', 1); } }, { say: 'It\'s Decimal, Blink and Kathy. Ask them how their spectacles are. They\'ll lie to you. They\'re being kind.' }] },
                { label: 'Not now.', leave: true, then: [{ say: 'No. Well. They aren\'t in any danger. They\'re only being polite, and walking into things.' }] },
              ] },
            ] },
            { label: 'Could you make me a pair of spectacles?', if: (S2) => !S2.flags.fitted, then: [
              { who: '', say: 'He looks at your left eye, and then your right eye, and then, for some reason, your ears. He writes down four numbers.', made: true },
              { say: 'I can. It\'ll take a few weeks.', src: 'Lore/Places/Ellis\'s Shop.md' },
              { who: '', say: 'You ask if he could do it any faster.' },
              { say: 'I\'m no magician.', src: 'Player Materials/People You\'ve Met.md#ellis' },
              { do: (S2) => { S2.flags.fitted = true; } },
            ] },
            { label: 'Leave.', leave: true },
          ] },
        ];
      }],
      shrug: 'I couldn\'t tell you. Now, if you held it a bit closer...',
      about: {
        lenses: { made: true, say: ['I ground every one of those lenses, and then I sent them up to the College to have the runes put on. I heard that the sun did it. I\'d have given them a better polish, if I\'d known who was coming.'] },
        snarfa: { src: 'NPC Sheets/Snarfa.md', say: ['I taught Snarfa to blow glass. He made me a bowl, the first week, and it leaned. I\'ve still got it. I\'ve built a shelf that leans the other way.'] },
        ellis: { src: 'Lore/Places/Ellis\'s Shop.md', say: ['My shop\'s at the south end of town, right by the red bricks. People ask me which side I\'m on. I\'m on the ground floor.'] },
        college: { src: 'NPC Sheets/Snarfa.md', say: ['I taught one of the College\'s people to blow glass, once. That was Snarfa. Glass is all breathing, and he was the best I ever had at breathing out.'] },
        party: { src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', say: ['One of those four came to me about some lenses, for the College. She\'d brought a drawing. I\'ll do a great deal for somebody with a drawing.'] },
        maps: { made: true, say: ['The writing on the maps gets smaller every year. I\'m not complaining. I sent the mapmakers a thank-you card.'] },
        candy: { made: true, say: ['Candy gets on people\'s lenses. I can tell you what anybody on this side of town has been eating, and with which hand.'] },
        sky: { made: true, say: ['I was looking through smoked glass when the sky went white. I recommend smoked glass.', 'I sold nine smoked pairs the next day. The next day\'s a bit late.'] },
        redline: { made: true, say: ['People come over from the Red Line with their collars up, and pretend they were looking for some other shop.', 'They don\'t mind being seen with a knife. They mind being seen squinting.'] },
        trains: { made: true, say: ['Have you seen how small they print the train timetable? Lovely people. I wouldn\'t change a thing.'] },
      } },

    // --------------------------------------------------- the road
    { id: 'hob', map: 'road', x: 25, y: 8, dir: 0, still: true, name: 'Hob Nettle', faction: 'homesteaders',
      look: { size: 'm', skin: '#d8a078', hair: '#7a6a4a', top: '#6a7a3a', legs: '#5a4a36', hat: 'straw', hatCol: '#d8c078' },
      talk: meet('hob', [{ say: 'I cut the hedges along this road. If you stand still long enough, I\'ll do you as well.', made: true }, { say: 'You see all sorts from the top of a ladder. I saw a man asleep under that squirrel tree once, with nothing on.', src: 'Sessions/Session Seven.md', learn: ['sleeper'] }],
        { say: 'I\'ve done that side of the road. By the time I\'ve done this side, that side\'ll need doing.', made: true }),
      shrug: 'I can\'t help you there. It isn\'t a hedge.',
      about: {
        sleeper: { src: 'Sessions/Session Seven.md', say: ['A very big man came down the road, early on. He wrapped the sleeping one up in a tent, put him over his arm, and walked off toward the City. He was careful with his head. That\'s all there was to it.', 'There are two people going round telling it differently. One of them\'s at the Drum, and the other\'s at the station. They were in the same cart!'] },
        squirrel: { made: true, say: (S) => [`I know that one! It threw a nut at me in November. ${S.flags.squirrel}, is it? It's got a very good arm, has ${S.flags.squirrel}.`] },
        hamlet: { made: true, say: ['I don\'t do the hedges in Hamlet. You can\'t see them for the mist. I tried it once, and I cut somebody\'s washing.'] },
      } },
    { id: 'farmhand', map: 'road', x: 29, y: 9, dir: 1, name: 'Farmhand', faction: 'homesteaders',
      look: { size: 's', skin: '#e8b48a', hair: '#6b4423', top: '#c99a2e', legs: '#5a4630', hat: 'straw' },
      talk: meet('farmhand', [
        { say: 'It\'s squash in every field, as far as you can walk. The City likes it that way.', src: 'Lore/Places/Squishnestashire.md' },
        { say: 'Hamlet\'s on past the squirrel tree. You\'ll know the tree when you see it.', mark: ['hamlet', 'squirreltree'], src: 'Lore/Places/Hamlet.md' },
      ], { say: 'Still here. Still the same field.', made: true }),
      shrug: 'I couldn\'t say. I\'ve been in this field all day.',
      about: {
        squirrel: { made: true, say: ['You climbed the squirrel tree, and you came back with a squirrel. Well, I don\'t know what else you\'d come back with.'] },
        squirreltree: { made: true, say: ['The squirrel tree\'s a tree, and it\'s got squirrels in it. People come all the way out from the City to be told that.'] },
        hamlet: { src: 'Sessions/Session Zero.md', say: ['Follow the road. When the air gets shiny, you\'re in Hamlet.'], learn: ['mist'] },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['The train goes over the far field and never stops. I wave at it, but it\'s full of squash, and squash doesn\'t wave back.'] },
        party: { src: 'Sessions/Session Eleven.md', say: ['Two horses, a wizard, and somebody the size of a barn? I\'d have noticed. They\'ll have gone out by the Forest road, on the other side of the City.'], mark: ['lastfarm'] },
      } },

    // ---------------------------------------------------- Hamlet
    { id: 'elder', map: 'hamlet', x: 16, y: 7, dir: 0, name: 'Old woman', faction: 'homesteaders', voice: { pace: 0.85, breath: 2 },
      look: { size: 'm', skin: '#e8b48a', hair: '#d9d9e0', top: '#6d597a', legs: '#6d597a', robe: true },
      talk: [(S, api) => {
        const letter = (S.items.oldletters ? [{ who: '', say: 'You give her the letter that was meant for her. She knows the handwriting on the other one, the one that never left the City. It\'s her own.' }, { do: () => { api.take('oldletters'); S.flags.elderLetter = true; } }] : []); // she gets it whoever has the petition
        const q = S.quests.petition || 0, met = S.flags['met:elder']; S.flags['met:elder'] = true;
        const hello = met ? [] : [
          { say: 'This is Hamlet. There are fewer than a hundred of us. We were a township until they dissolved it, not twenty years back.', learn: ['township'], src: 'Lore/Places/Hamlet.md' },
          { say: 'Nobody polices us. We\'ve had about three deaths in three years, and all of them were natural.' },
        ];
        const pitch = [
          { say: 'Can you read? Then read this.', made: true },
          { who: '', say: 'It\'s a petition, on one sheet. It asks for Hamlet to be made a township again. It\'s been signed with sixty-one names, eleven crosses, and a paw print.' },
          { say: 'A village can\'t ask for itself. That\'s the rule. Two other villages have to sign it as well.', learn: ['petition'] },
          { say: 'And no train line joins one village to another. They made that rule about two villages, and then they built the railway so that we\'d never meet any.', src: 'Lore/Questing Time! Geography.md#trains' },
          { say: 'There\'s a village at the end of the West Line, and one on the North Line. They haven\'t even got names. I\'ve lived between them for seventy years, and I\'ve never met anybody from either.', learn: ['stops'], mark: ['station', 'weststop', 'northstop'] },
          { say: 'You\'ll want to know my name. I\'ll give it to you when there\'s a town for me to be from.' },
          { menu: [
            { label: 'I\'ll take the petition round. (To both villages)', leave: true, then: [{ do: () => { api.give('petition'); api.setQuest('petition', 2); } }, { say: 'Go to the Station, in the City. You have to go into the City to get out to anywhere else. And don\'t fold it.' }] },
            { label: 'Not now.', leave: true, then: [{ say: 'Well, it\'s waited twenty years.' }] },
          ] },
        ];
        if (q === 1) return [...hello, ...pitch];
        if (q === 2) return [
          { say: S.flags['pet:west'] || S.flags['pet:north'] ? 'You\'ve been to one of them? You\'ve MET them? What are they like?' : 'Have you been to the two villages yet? Is there anybody there?', made: true },
          { if: (S2) => S2.flags['pet:west'] || S2.flags['pet:north'], then: [{ who: '', say: S.flags['pet:west'] ? 'You tell her about the village that\'s been arguing over a bell for eleven years. She laughs until she has to hold on to the wall.' : 'You tell her about the letters in the Station that nobody ever delivered. She doesn\'t say anything for a bit.' }] }, askOr([])];
        if (q === 3) return [
          { who: '', say: 'She reads the new names out loud, one at a time. It takes a while. She reads out the crosses, too.' },
          { say: 'Where it says which village they\'re from, one lot have put HERE. And the other lot have put ALSO HERE.', made: true, mood: 'pleased' },
          ...letter,
          { say: 'Well, that\'s everybody. Now, who should we give it to?' },
          { menu: [
            { label: 'You keep it. All three villages. (Never mind the Council)', leave: true, then: [
              { say: 'Then who decides whether we\'re a town?' }, { who: '', say: 'You say that three villages have just decided. It\'s written down.' },
              { who: '', say: 'She thinks about that. Then she goes in, and comes out with the box that Hamlet\'s official seal used to live in. It\'s empty. She\'s kept it very clean.' },
              { say: 'We\'ll want three copies. One for us, one for HERE, and one for ALSO HERE. The wagon can take them on Thursday. We haven\'t got a wagon. We\'ll have to get a wagon.', mood: 'pleased' },
              petitionEnd('home'), { do: () => { api.take('petition'); api.earn(800); api.setQuest('petition', 5); api.shift('homesteaders', 1, 'You got three villages talking to each other.'); } },
              { say: 'We had a collection for you. It\'s eight silver and a button. I\'ve kept the button.' },
            ] },
            { label: 'I\'ll take it to the Council. (They might say no)', leave: true, then: [{ say: 'The Council had our last petition, and they had our seal. The Castle road\'s shut, but there\'s a slot for letters to them at the Station. Get a receipt.', mark: ['station'] }] },
            { label: 'I know somebody with a printing press. (Tell everyone)', if: (S2) => S2.flags['met:errata'], leave: true, then: [{ say: 'Is that in the Red Line? We don\'t agree with the Red Line about much.', src: 'Lore/Factions.md#the-five-families' }, { say: 'Mind you, nobody\'s ever told me what it was we didn\'t agree about.' }] },
            { label: 'I\'m still thinking.', leave: true, then: [{ say: 'Think about it, then. There are a lot of names on that.' }] },
          ] }];
        if (q === 4 && S.flags.petEnd === 'press' && Math.floor(S.clock / 24) <= S.flags.petDay) return [{ say: 'They printed two hundred of them? And they\'re in the crates? Then we\'ll know in the morning. The empty crates always come back on the morning train.', made: true }, ...letter, askOr([])];
        if (q === 4) return [
          ...letter,
          ...(S.flags.petEnd === 'council' ? [
            { who: '', say: 'She holds the Council\'s receipt a long way off, and then close to.' },
            { say: 'It\'s got a number on it. The Council\'s given Hamlet a number. That\'s one more thing than we had on Monday.', made: true },
            { say: 'I\'ve been writing to them for twenty years, and this is the first time anything\'s come back. I\'m going to put it in the box.' },
          ] : [
            { say: 'We found a copy of our petition at the bottom of a squash crate. Then we found one in every squash crate.', made: true },
            { say: 'They\'re coming back signed. There are four hundred names already, and I don\'t know any of these people. Some of them are from the Red Line. One of them\'s put "good luck, farmer".' },
          ]),
          { say: 'We had a collection for you. It\'s eight silver and a button. I\'ve kept the button.' },
          { do: () => { if (api.has('receipt')) api.take('receipt'); api.earn(800); api.setQuest('petition', 5); } }];
        return [...hello, ...(met ? [{ say: ({ home: 'We still aren\'t a township. But now we\'ve met our neighbours, and they aren\'t one either.', council: 'The Council says our petition\'s under consideration. So am I, at my age.', press: 'More signed petitions come every morning. I\'ve stopped counting the names. I\'ve started on the crosses.' })[S.flags.petEnd] || 'There are still fewer than a hundred of us.', made: true }] : []),
          askOr([{ label: 'What\'s in that box you keep?', if: () => q === 0, leave: true, then: pitch }])];
      }],
      shrug: 'I don\'t know. That\'ll be a City thing.',
      about: {
        petition: { made: true, say: (S) => (S.quests.petition >= 5 ? ['That petition was never really for the Council. I see that now. It was so I could find out who\'d sign it.'] : ['The cat signed our petition because the cat was there. Nobody\'s going to say we left anybody out.']) },
        deadpost: { made: true, say: (S) => (S.flags.elderLetter ? ['I wrote to that village on the North Line the week we were dissolved, and they wrote to me. Neither letter was delivered. They sat side by side in a cupboard for twenty years. We could\'ve been friends.'] : ['I wrote to both the other villages, once. You take a letter to the store, and it goes to the City. I don\'t know what happens to it after that.']) },
        township: { src: 'Lore/Places/Hamlet.md', say: ['When Hamlet was a township, we had an official seal, and a man to look after it. Then they wrote and asked for the seal back.', 'I\'ve still got the box it came in.'] },
        hamlet: { src: 'Lore/Places/Hamlet.md', say: ['Hamlet\'s a store, a tavern, and each other. You can see all of it from here.'] },
        mist: { src: 'Sessions/Session Zero.md', say: ['The mist\'s been shiny for a while now. My knees haven\'t been any worse.'] },
        party: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['Those travellers were here for one evening. The sweeping up took longer. You\'re the first person who\'s come back to see about it.'] : ['Those travellers were here for one evening. The sweeping up took longer.']) },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['There\'s no train stop in Hamlet. There was going to be one, back when we were a township.'] },
        war: { made: true, say: ['They took names for the war, and then a letter came to say they had enough. I kept that one too.'] },
      } },
    { id: 'mistfarmer', map: 'hamlet', x: 10, y: 10, dir: 3, name: 'Munchkin farmer', faction: 'homesteaders',
      look: { size: 's', skin: '#d9a273', hair: '#4a3626', top: '#b56576', legs: '#355070', hat: 'straw' },
      talk: meet('mistfarmer', [
        { say: 'The mist? It\'s been shiny for a while now. Nobody knows why.', learn: ['mist'], src: 'Sessions/Session Zero.md' },
      ], { say: 'The mist\'s still shiny.' }),
      shrug: 'I don\'t know. I\'d have to ask the squash.',
      about: {
        mist: { made: true, say: ['That mist doesn\'t get the leaves wet. Mist is supposed to.', 'The squash seem to like it. I haven\'t asked them why.'] },
        redline: { src: 'Lore/Factions.md#the-five-families', say: ['I\'ve got cousins in the Red Line. We don\'t agree on much. They think I\'m just a farmer, and I think they\'ve forgotten how.'] },
        township: { made: true, say: (S) => (S.quests.petition ? ['I signed something! There was finally something to sign!'] : ['I\'d sign something to get our township back. If there was something to sign.']) },
        petition: { made: true, say: ['I\'m the third name on the petition. I pressed quite hard. You can feel me on the back.'] },
      } },
    { id: 'child', map: 'hamlet', x: 19, y: 10, dir: 2, name: 'Child', faction: 'homesteaders',
      look: { size: 's', skin: '#f1d2b0', hair: '#c99a2e', top: '#7fe0b0', legs: '#355070' },
      talk: meet('child', [
        { say: 'The night the floor broke, there was a man in the tavern in black armour. It was so black it ate the light.', learn: ['armour'], src: 'Sessions/Session Zero.md' },
      ], { say: 'I\'m not supposed to go in the tavern.', made: true }),
      shrug: 'I don\'t know. Do you know?',
      about: {
        squirrel: { made: true, say: ['Does it BITE? A squirrel bit a man in the face in our tavern. Is it that one?'] },
        armour: { src: 'Sessions/Session Zero.md', say: ['The man in black armour had one arm. The other one was gone. He listened to the Munchkin talk, and he left early.', 'I looked in at him through the window. He looked back.'] },
        floor: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['You got rid of all the TOADSTOOLS. There used to be one in the shape of my uncle.', 'It was better before.'] : ['A squirrel bit a man in the FACE.', 'And then a mushroom as big as a tree came up through the tavern floor. It was the best night.']) },
        party: { made: true, say: ['One of those people\'s a GIANT. I\'d never seen one before. I\'m going to be one.'] },
        geese: { made: true, say: (S) => (S.quests.goose >= 5 ? ['Did you see the goose\'s teeth? Did it see YOU?'] : ['To get near the big geese, you have to be very big, or very quiet. I\'m practising quiet.']) },
        mist: { made: true, say: ['You can write your name in the mist, if you\'re quick.'] },
        petition: { made: true, say: ['I did the paw print. I mean, the cat did it. I held the cat.'] },
      } },

    // --------------------------------------------- Barley's tavern
    { id: 'barley', map: 'barley', x: 4, y: 2, dir: 0, name: 'Matthew Barley', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#6b4423', top: '#a9743f', legs: '#3b2a1e', apron: true },
      talk: [(S, api) => {
        const q = S.quests.floor || 0;
        const chat = { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q >= 4) return [{ say: 'The floor still hasn\'t recovered. But that needs a carpenter, and he can have his own flyer.' }, chat];
        if (q === 3) return [
          { say: 'The toadstools are gone? All of them? I won\'t ask how.' },
          { say: (S2) => `${api.coin(S2.flags.fee)}, as agreed.` },
          { do: (S2) => { api.earn(S2.flags.fee); api.setQuest('floor', 4); } },
          { do: () => api.shift('homesteaders', 1, 'You cleared Matthew Barley\'s floor.') },
          { if: (S2) => !S2.quests.goose, then: [{ say: 'If you want more work, go and see what\'s on the Questing Board. There\'s nothing left to do here.' }] },
        ];
        if (q === 2) return [
          { say: 'The toadstools are through there, round the hole. Mind the hole.' },
          { if: (S2) => S2.health !== 1 && S2.health !== 2, then: [chat] },
          { if: (S2) => S2.health === 1 || S2.health === 2, then: [
            { menu: [
              { label: 'Rest on the bench first.', leave: true, then: [
                { do: () => api.rest() },
                { who: '', say: 'You have a long rest on a tavern bench, and wake up mended. Matthew doesn\'t charge you.', made: true },
              ] },
              { label: 'Go on.', leave: true },
            ] },
          ] },
        ];
        const intro = q === 1
          ? [{ say: 'You took the flyer. Good. Look at it.' }]
          : [{ say: 'You\'re here about the floor? Without the flyer? You\'re supposed to bring the flyer. Fine. Look at it.' }];
        return intro.concat([
          { say: 'A while back, a Munchkin came in for an envelope I was holding. He had four strangers with him.', src: 'Sessions/Session Zero.md' },
          { say: 'By the end of the night there was smoke, a squirrel had bitten somebody in the face, and a mushroom the size of a small tree had come up through my floor.', src: 'Sessions/Session Zero.md' },
          { say: 'The Munchkin bounced off the ceiling. They carried him out in a moth cage, with his arms and legs hanging out of it. Nobody paid.', src: 'Sessions/Session Zero.md' },
          { say: 'I can live with the big mushroom. It\'s the little toadstools I mind. They came up afterwards, round the hole, and there are more every morning.', made: true },
          { say: 'I\'ll pay one gold if you clear them. Use a stick, a lantern, kind words. I don\'t care how.', made: true },
          { menu: [
            { label: 'Ask for a bigger fee. (Charisma)', leave: true, then: [
              { check: { stat: 'cha', dc: 8, faction: 'homesteaders', label: 'Ask for a bigger fee', planned: true },
                pass: [{ say: 'All right, one gold and five silver. You bargain like a Munchkin.' }, { do: (S2) => { S2.flags.fee = 1500; } }],
                fail: [{ say: 'It\'s one gold. The floor ate my savings.' }, { do: (S2) => { S2.flags.fee = 1000; } }] },
            ] },
            { label: 'Say there are twice as many as he thinks. (A lie)', leave: true, then: [
              { check: { stat: 'cha', dc: 8, faction: 'homesteaders', label: 'Say there are twice as many', planned: true, lie: true },
                pass: [{ say: 'TWICE as many? One gold and five silver, then. And keep your voice down. I\'ve got customers.' }, { who: '', say: 'He has one customer, and it\'s you.' }, { do: (S2) => { S2.flags.fee = 1500; } }],
                fail: [{ say: 'I count them every morning. I haven\'t got a great deal else to do. It\'s one gold.' }, { do: (S2) => { S2.flags.fee = 1000; } }] },
            ] },
            { label: 'One gold is fair.', leave: true, then: [{ do: (S2) => { S2.flags.fee = 1000; } }] },
          ] },
          { do: () => api.setQuest('floor', 2) },
          { say: 'The toadstools are through there, round the hole. Mind the hole.' },
        ]);
      }],
      shrug: 'I\'ve got a hole in my floor. I haven\'t been following the news.',
      about: {
        floor: { src: 'Sessions/Session Zero.md', say: ['First there was smoke. Then there was the squirrel. Then the boards went up, just there, and the mushroom kept coming.', 'I\'d only just varnished that floor.'] },
        finnegan: { src: 'Sessions/Session Zero.md', say: ['Finnegan bounced off my ceiling. He left a mark.', 'They took him out in a moth cage with his arms and legs hanging out of it.'], learn: ['party'] },
        party: { src: 'Sessions/Session Zero.md', say: ['There were four of them with Finnegan. I\'d know them again. I\'d like them to know that.'] },
        armour: { src: 'Sessions/Session Zero.md', say: ['The man in black armour listened to the Munchkin brag, and then he left early.', 'I\'ve thought about it since. He\'s the only one who was in here that night and made the right decision.'] },
        township: { made: true, say: ['If Hamlet was still a township, there\'d be a fund for mending floors.'] },
        petition: { made: true, say: ['I signed the petition. I wrote "tavern" after my name. Then I looked at the floor, and I put a question mark.'] },
        mist: { made: true, say: ['The mist stops at my door. I\'m grateful for that. Not much stops at my door.'] },
      } },

    // ---------------------------------------------- the last farm
    // Nobody at the table has said where he is, so the game puts him an hour behind the party. He does not talk. He writes.
    { id: 'tommy', map: 'lastfarm', x: 26, y: 8, dir: 0, name: 'Tommy Two Cheeks', faction: 'families',
      look: { size: 's', skin: '#ecb48c', hair: '#8a4a2c', top: '#5a4a5e', legs: '#5a4a5e', cut: 'short', pin: true, tie: '#4f9a8a', hat: 'fedora', hatCol: '#6a5870', askew: true, dent: true, cheeks: true, codex: 'Tommy Two Cheeks' },
      talk: [(S, api) => {
        const met = S.flags['met:tommy'], q = S.quests.tommy || 0; S.flags['met:tommy'] = true;
        const note = (t) => ({ who: '', say: `He writes something down, and holds it up. It says: "${t}"`, made: true });
        const give = [
          { who: '', say: 'You tell him that the Don is waiting for a letter. He goes red, right up to the dent. He takes four folded pages out of his hat, and seals them with a boiled sweet.', made: true },
          { do: () => { api.give('tommyletter'); if (q) api.reach('tommy', 2); else { api.setQuest('tommy', 1); S.quests.tommy = 2; } } },
          note('For the Don. Please don\'t bend it.'),
          { who: '', say: 'You\'re hardly back on the lane when the boiled sweet starts to come unstuck.' },
          { menu: [
            { label: 'Press it down again.', leave: true, then: [{ who: '', say: 'You press it down with your thumb, and hold it there until it sets. Now your thumb\'s sticky, and your conscience is clear.' }] },
            { label: 'Read the letter.', leave: true, then: [{ do: () => { S.flags.tommyRead = true; } },
              { who: '', say: 'It says: "Dear Don. There is nothing to report. On Monday they shared their soup with me and there was nothing to report. On Tuesday one of them asked about my head and listened to the end. Nothing to report."', made: true },
              { who: '', say: 'It goes on like that for four pages. You fold it up very carefully, and press the sweet back down.' }] },
          ] },
        ];
        return [
          ...(met ? [note(q >= 3 ? 'He wrote back. It just says "Good." I\'m keeping it.' : 'Hello again. I\'m still here.')] : [
            { who: '', say: 'A Munchkin in a good suit is standing by the lane. His hat\'s on sideways, because there\'s a dent in his head, and his cheeks are packed with candy. He doesn\'t say anything.', src: 'Player Materials/People You\'ve Met.md#tommy-two-cheeks', learn: ['tommy'] },
            note('Mouth full. I\'m Tommy. I\'m with them, up the road. I\'m giving them an hour, so that they can have a talk without me.'),
          ]),
          askOr([
            { label: 'The Don is waiting for your letter.', if: () => q === 1, leave: true, then: give },
            { label: 'What are you writing?', if: () => !q, leave: true, then: [note('A letter to the Don. I tell him what they do. I\'ve done four pages. It\'s hard, because I like them.'), { menu: [{ label: 'I\'ll take it to him.', leave: true, then: give }, { label: 'Good luck with it.', leave: true }] }] },
            { label: 'Offer him a sweet.', if: () => !S.flags.tommySweet, then: [{ do: () => { S.flags.tommySweet = true; } }, { who: '', say: 'He looks at the sweet. He looks at you. It takes him a minute to find room for it, but he finds room for it.', made: true }, note('Thank you. That\'s a pear one.')] },
          ]),
        ];
      }],
      shrug: { who: '', say: 'Tommy thinks about it. Then he writes: "I don\'t know. I wasn\'t listening. I was meant to be."' },
      about: {
        tommy: { src: 'Sessions/Session One.md', say: ['He writes: "Somebody dropped a brick on me. It wasn\'t anybody\'s fault. It was a brick."'] },
        party: { src: 'NPC Sheets/Tommy Two Cheeks.md', say: ['He writes: "They know that I tell the Don what they do. They give me breakfast anyway. The big one cuts the crusts off."'] },
        don: { made: true, say: ['He writes: "He\'s waiting for me to write something bad about them. I\'ll let him know."'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['He writes: "I asked him how his sister was. She\'s well."'] },
        candy: { made: true, say: ['He opens his mouth to show you. There are eleven kinds in there, and he\'s got them in order.'] },
        geese: { made: true, say: ['He writes the word "GEESE", and underlines it. Then he moves so that you\'re between him and the lake.'] },
      } },
    { id: 'lastfarmer', map: 'lastfarm', x: 16, y: 8, dir: 2, name: 'Farmer', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#8c8c96', top: '#6b7f3a', legs: '#4a3626', hat: 'straw' },
      talk: [(S, api) => {
        const q = S.quests.goose || 0;
        const bed = { if: (S2) => S2.health === 1 || S2.health === 2, then: [{ menu: [
          { label: 'Can I sleep in your hay?', leave: true, then: [{ do: () => api.rest() }, { who: '', say: 'You have a long rest in the hay by the fence, and wake up mended.', made: true }] },
          { label: 'I\'ll manage.', leave: true },
        ] }] };
        const chat = { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q >= 5) {
          const g = S.quests.goose2 || 0;
          if (g === 2) return [
            ...(S.flags.goose2End === 'woken' ? [{ say: 'I heard that other goose wake up. Everybody heard it wake up. The man on the next farm back has gone to stay with his sister.', made: true }] : [{ say: 'There are two of those geese out there now. They just flew over, low, round and round. They weren\'t after anything. They were just doing it together.', made: true, mood: 'pleased' }]),
            { say: 'I blew the dinner horn for the lads just now, and both geese came. It\'s hours to that lake, and they were here before the lads were.' },
            { say: 'You\'d better have the horn. I\'ll use a bell. Here\'s four silver as well, and be careful where you blow that.' },
            { do: () => { api.earn(400); api.give('horn'); api.setQuest('goose2', 3); } },
          ];
          return [{ say: g === 3 ? 'I put squash out for the geese now. I don\'t know why. Yes, I do.' : S.flags.gooseHome ? 'It\'s quiet without that goose, isn\'t it. I keep looking at the hay.' : 'The goose hasn\'t come back. I still look up a lot.' }, bed,
            { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
              { label: 'What about the other goose? The one asleep in the clearing?', if: () => !g && S.flags.heapsSeen, leave: true, then: [
                { say: 'What other goose?' }, { who: '', say: 'You tell the farmer about the heap of leaves by the lake that goes up and down.' },
                { say: 'It\'s still ASLEEP? It\'s been out there for days. In this cold?' },
                { say: 'I\'m not saying I\'m fond of geese. I\'m saying you don\'t leave a thing out in the cold because you don\'t like its face. Will you go and wake it up? Do it gently. Start at the end without the teeth.', made: true },
                { do: () => api.setQuest('goose2', 1) },
              ] },
              { label: 'Leave.', leave: true }] }];
        }
        if (q === 4) return S.flags.gooseHome ? [
          { say: 'The goose just got up and went? And there was an egg?' },
          { say: 'Well. I\'d have been in a state too.' },
          { say: 'Here\'s one gold and two silver. The two silver\'s for the egg.' },
          { do: () => { api.earn(1200); api.setQuest('goose', 5); } },
          { do: () => api.shift('homesteaders', 1, 'You got the goose home to its egg.') },
        ] : [
          { say: 'I saw the goose fly over. It was low, and it was complaining.' },
          { say: 'I said one gold, and you did what I asked. Here it is.' },
          { do: () => { api.earn(1000); api.setQuest('goose', 5); } },
        ];
        if (q === 2 || q === 3) return [
          { say: q === 3 ? 'It\'s lost an egg. So that\'s what it thinks my hay is.' : 'The goose is still on my hay. I\'ve looked. I keep looking.' },
          { if: () => !api.has('squash'), then: [{ say: 'Take a sack of squash. If that goose will follow anything, it\'ll follow squash.' }, { do: () => api.give('squash') }, { who: '', say: 'You shoulder the sack of squash.' }] },
          bed, chat,
        ];
        return [
          { say: q === 1 ? 'You came about the goose. You\'ll have noticed the goose.' : 'If you\'ve come about the goose, good. If you haven\'t, you have now.' },
          { say: 'A party went by with two horses, making for the lake. Next thing I know, there\'s a giant goose on my hay.', learn: ['party', 'geese'], src: 'Sessions/Session Eleven.md' },
          { say: 'I\'ve had geese off that lake before, and they go for you. This one says good morning to the fence.', made: true },
          { say: 'It thinks my hayrick\'s its egg. I went to fork some hay, and it was very upset.', made: true },
          { say: 'I\'ll pay one gold if you get rid of it. The lake\'s a few hours on, up the road. If I were you, I\'d look there first, and find out what they did to it.', mark: ['lake'] },
          { do: () => api.setQuest('goose', 2) },
        ];
      }],
      shrug: 'I wouldn\'t know. News runs out before it gets this far up the road.',
      about: {
        squirrel: { made: true, say: ['It\'s a small one, isn\'t it? Good. I\'ve had enough of the big sort of animal.'] },
        geese: { src: 'NPC Sheets/Untitled Goose Friend.md', say: ['The geese nest by the lake. Some of them are eleven foot tall. They\'ve got teeth in their beaks. I don\'t know who the teeth are for.', 'You can talk to one of those geese. You wouldn\'t want to talk to two.'] },
        party: { src: 'Sessions/Session Eleven.md', say: ['They had two horses and no wagon. There are feathers on the road past my gate, and some of them are longer than I am.', 'They didn\'t come back this way. So either it went well, or it didn\'t.'], mark: ['lake'] },
        lake: { src: 'Sessions/Session Eleven.md', say: ['The lake\'s a few hours on. It\'s pretty. Don\'t get between a goose and the water.'] },
        sharp: { made: true, say: ['People do go out to the Sharp Forest. I can count the ones who came back past me on one hand, and I\'d have a finger left over.'] },
        lastfarm: { made: true, say: ['There isn\'t another farm after this one. I\'ve looked.'] },
        hamlet: { made: true, say: ['Hamlet? It\'s too busy for me.'] },
      } },
  ];

  // Getting the goose home, however it was managed.
  const gooseHome = (how) => [
    { who: '', say: how },
    { do: (S, api) => { S.flags.gooseGone = true; return api.travel('lake', 18, 11, 3, 'You walk for a few hours, with a goose behind you.'); } },
    { if: (S) => S.flags.eggTaken, then: [{ who: '', say: 'You put the egg back in the nest. The goose watches you do it, first with one eye and then with the other.' }],
      else: [{ who: '', say: 'There\'s a nest at the edge of the water, with one egg in it. The goose stops.' }] },
    { do: (S, api) => { S.flags.eggTaken = false; S.flags.gooseHome = true; api.take('egg'); S.quests.goose = 4; } },
    { who: '', say: 'The goose sits down on the egg and shuffles until it\'s comfortable. It looks at you as if you\'d been the one making a fuss.', made: true },
  ];

  // ---------------------------------------------------------- the railway
  // All of these people are made up. What they say about the lines is the vault's.
  const signed = (key) => ({ do: (S, api) => { S.flags['pet:' + key] = true; if (S.flags['pet:west'] && S.flags['pet:north']) api.setQuest('petition', 3); } });
  // Seaside is a day away. The one passenger train goes in the morning, so if you've missed it you wait. The trolley is slower, and goes when you do.
  const morningTrain = (api, go) => { const late = api.hour() > 9 || api.hour() < 7; if (late) api.overnight(); return go(late ? 'You sleep on the platform, and catch the morning train. ' : ''); };
  const byTrolley = (api, go) => { api.overnight(); return go(); };
  const fare = (map, x, y, dir, text) => ({ label: 'Climb in and ride. (20 copper)', leave: true, then: [(S, api) => (api.pay(20)
    ? [...(S.flags.rodeEmpty ? [] : [{ who: '', say: 'The car has no doors. You climb in over the side, and find that you\'re at the bottom of a very large bowl.', src: 'Lore/New Squishnesta.md#the-trains' }, { do: () => { S.flags.rodeEmpty = true; } }]), { do: () => api.ride(map, x, y, dir, text) }]
    : [{ who: '', say: 'You haven\'t got twenty copper. You could walk. People do.' }])] });
  const railway = [
    { id: 'odda', map: 'station', x: 7, y: 13, dir: 0, name: 'Odda Quill', faction: 'mechanics',
      look: { size: 'd', skin: '#d9a273', hair: '#c9b48a', top: '#33425a', legs: '#2f3640', hat: 'cap', hatCol: '#8a2f3a', cut: 'bun', specs: true },
      talk: [(S, api) => {
        const met = S.flags['met:odda']; S.flags['met:odda'] = true;
        return [...(met ? [{ say: 'You\'re the passenger. I remember. I had to go and find the form.', made: true }] : [
          { say: 'What are you sending? Cabbages, onions, squash or sand?', made: true, learn: ['trains'] },
          { who: '', say: 'You say that you\'re a person.' },
          { say: S.flags.netEnd ? 'Oh! Then you want Seaside. It\'s the platform at the top. The train\'s actually running. I can\'t get over it.' : 'Oh, dear. All right. Only one train here is for people. It goes to Seaside, and today it isn\'t going.', mark: ['seaside'] },
          { say: 'All the others are for vegetables. You can ride out in one of the empty cars, if you like. It\'s twenty copper, and there may be some cabbage in it.', src: 'Lore/New Squishnesta.md#the-trains', mark: ['weststop', 'northstop'] },
        ]), askOr([
          { label: 'I\'ve got a petition for the Council.', if: () => S.quests.petition === 3, leave: true, then: [
            { who: '', say: 'There\'s a brass slot in the wall, marked THE COUNCIL. She looks at your petition, and at the slot, and at you.' },
            { say: 'Anything you put in there goes to the Castle. I\'ve put a good deal in there myself. I\'ve never seen anything come out.', made: true },
            { menu: [
              { label: 'Put the petition in the slot. (For good)', leave: true, then: [
                { who: '', say: 'The petition\'s gone. A bell rings, a long way off. Then something shoots out of the bottom of the slot. It\'s a receipt.', fx: 'tube' }, { who: '', say: 'It says RECEIVED.', fx: 'stamp' },
                petitionEnd('council'), { do: () => { api.take('petition'); api.give('receipt'); api.setQuest('petition', 4); } },
                { say: 'Well, I never. I didn\'t know it gave receipts.', mood: 'pleased' },
              ] },
              { label: 'Keep the petition for now.', leave: true, then: [{ say: 'I didn\'t see a thing. I\'m only the ticket office.' }] },
            ] },
          ] },
        ])];
      }],
      shrug: 'There\'s a form for that. There isn\'t a window for it.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The railway was set up for goods. I\'ve got a price for sand, and a price for wet sand. I haven\'t got a price for somebody\'s aunt.'] },
        seaside: { made: true, say: (S) => (S.flags.netEnd ? ['The Seaside train\'s running! I sold a ticket this morning. To a person! I had to look up what to say.'] : ['The Seaside train\'s being held. There\'s something in the way at the other end. They haven\'t told us what it is. They\'ve told us how big it is.', 'Wren\'s meant to be going up there to see. You\'ll find Wren out on the platform, lying down.']) },
        stops: { src: 'Lore/Questing Time! Geography.md#trains', say: ['Every line starts here, and none of them meets another. If you want to go from a West stop to a North stop, you come all the way in and go all the way out again, and I sell you two tickets.', 'For a while I thought that was why they did it, to sell more tickets. I don\'t think that\'s why.'] },
        deadpost: { made: true, say: ['You see those pigeonholes over there? If a letter\'s going somewhere on the same line, it gets there. If it\'s going to a different line, there\'s no way to send it, so it goes in there.', 'Sorting out those letters isn\'t my job. I\'d like that noted. It isn\'t anybody\'s job at all.'] },
        township: { made: true, say: ['Hamlet was going to have a train stop. I\'ve still got the roll of tickets. It says HAMLET two thousand times.'] },
        petition: { made: true, say: (S) => (S.flags.petEnd === 'council' ? ['Your petition\'s in the Castle now. I think about it when it rains.'] : ['I couldn\'t possibly sign your petition. Not with this pen. This is the Station\'s pen.']) },
        bartholomew: { made: true, say: ['Don\'t get me started on Bartholomew. I\'ve had six letters from the depot asking if he\'s here. If he is, he hasn\'t bought a ticket.'] },
      } },
    { id: 'punt', map: 'station', x: 25, y: 14, dir: 0, name: 'Mr Punt', faction: 'college',
      look: { size: 'm', skin: '#f0cfae', hair: '#8a8f98', top: '#2f3f6a', legs: '#26304a', hat: 'cap', hatCol: '#2f3f6a', beard: '#8a8f98' },
      talk: meet('punt', [
        { say: 'I am the Stationmaster. You are standing in the finest railway station in the City.', made: true },
        { who: '', say: 'You ask if there\'s another one.' },
        { say: 'There is a depot. We do not talk about the depot.', mark: ['depot'] },
      ], { say: 'You will find that every train is on time. We set the clock by them.' }),
      shrug: 'That is not a railway matter. I am so sorry for you.',
      about: {
        station: { src: 'Lore/Questing Time! Geography.md', say: ['Every line in the country runs to this spot. If you stand on that tile there, you are in the way of everything.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['Our trains do not float. Gravity is in perfect working order. The trains are repelled. It is a much more dignified word.'] },
        stops: { made: true, say: ['The stops have numbers instead of names. A number is a fine thing. Nobody can misspell it, and it does not get ideas.'] },
        college: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The College does very well out of our trains, but its people never ride on them. They have their own way of getting about. One hears a sort of pop.'] },
        maps: { made: true, say: ['The railway is on the map! All seven lines. It is the one thing on that map that is exactly where it says.'] },
        township: { made: true, say: ['Hamlet asked for a stop, and we had it all drawn up. Then the township was dissolved, and one cannot stop at a place that is not there on paper.'] },
        seaside: { made: true, say: (S) => (S.flags.netEnd ? ['The Seaside train is on time. I should like to say that it was always going to be on time.'] : ['There is a delay on the Seaside line. They have sent us a telegram about it. It says "OH", and then it says "STOP", and we are not certain that is the end of the sentence.']) },
      } },
    // They ride in with the turnips. In the opening they bring you as well, unless your save is older than that.
    { id: 'mab', map: 'station', x: 19, y: 10, dir: 2, name: 'Mab Rudge', faction: 'homesteaders', voice: { pace: 1.1, pitch: 1.08 },
      look: { size: 's', skin: '#e6ad84', hair: '#b8502a', top: '#8a5a9c', legs: '#4a3a34', cut: 'bun', hat: 'straw', scarf: '#f0d070' },
      talk: [(S) => {
        const met = S.flags['met:mab']; S.flags['met:mab'] = true;
        if (met) return [{ say: S.flags.byTurnip ? 'Three hundred and nine, three hundred and ten... Hello! Are you getting plenty of odd jobs?' : 'Three hundred and nine, three hundred and ten... Hello! I\'m nearly up to the ones that rolled.', made: true }];
        return S.flags.byTurnip ? [{ say: 'It\'s you! I bring all sorts of people in on the turnips, and nobody\'s ever come back to say hello. Did you find the Board?', made: true, mood: 'pleased' }, { say: 'I\'m still picking them up. You tip the car over to empty it. It\'s quick, but it isn\'t tidy.' }]
          : [{ say: 'Mind the turnips! You tip the car over to empty it. It\'s quick, but it isn\'t tidy.', made: true }, { say: 'There were four hundred when I left home. I\'d like there to be four hundred when I go back and tell them about it.' }];
      }, { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }],
      shrug: 'I couldn\'t tell you. I\'d ask the turnips, but they\'ve had a hard morning.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The trains are for vegetables, not for people. Nobody\'s ever told me that I can\'t sit on the vegetables.'] },
        party: { made: true, say: ['I\'d never heard of them two weeks ago. Now everybody I sell a turnip to has got a story. They can\'t all be true. There\'s one with a goose.'] },
        candy: { made: true, say: ['My gran lives on the Red Line. She says you can eat the sweets that come in paper, and you leave the other ones alone.'] },
        families: { made: true, say: ['There are five families on the Red Line, and they all buy turnips. Don\'t borrow money from any of them. I\'ve seen people do that, and now they carry things.'] },
        moon: { made: true, say: ['They say that the moon shot somebody at the College. I wasn\'t there. But I sleep on top of an open car, so now I sleep under my hat.'] },
        station: { made: true, say: ['It\'s a lovely station. It\'s a shame to put turnips on it. That\'s Mr Punt\'s opinion, anyway, and he\'s told me every day this week.'] },
      } },
    { id: 'pell', map: 'station', x: 33, y: 15, dir: 2, name: 'Mrs Trundle', faction: 'homesteaders',
      look: { size: 'm', skin: '#f0c8a8', hair: '#a8a0a0', top: '#4a5a7a', legs: '#3a3a50', cut: 'bun' },
      talk: meet('pell', [{ say: 'Keep hold of your bags, and keep hold of your friends. There\'s a man about who steals PEOPLE. I\'ve seen him do it.', made: true, learn: ['sleeper'] }],
        { say: 'I\'m still here. I\'ve let three trains go. They had strangers on them.', made: true }),
      shrug: 'I wouldn\'t know, and I\'d be careful who you ask.',
      about: {
        sleeper: { made: true, say: ['I was in a cart on the Hamlet road, and I saw it all. A great big man crept up on somebody who was fast asleep, rolled him up in a sheet, and made off with him.', 'There was a gentleman next to me who CRIED. I thought that at least somebody was taking it seriously. It turned out that he was enjoying it.'] },
        trains: { made: true, say: ['I like a train with a window. If I\'m going to be robbed, I want to see who\'s coming.'] },
      } },
    { id: 'plume', map: 'station', x: 15, y: 5, dir: 1, when: (S) => !S.flags.netEnd, name: 'Mrs Plume', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#4a3626', top: '#5fb0a8', legs: '#3a6a78', robe: true, hat: 'straw', cut: 'bun' },
      talk: meet('plume', [
        { say: 'I\'m going to Seaside. I\'ve been saving up for four years. I bought a hat.', made: true, mark: ['seaside'] },
        { say: 'The train hasn\'t gone yet. I got here on Tuesday, to be sure of a seat.' },
      ], { say: 'The train still hasn\'t gone. I\'ve got a very good seat for when it does.' }),
      shrug: 'Don\'t ask me, dear. I\'m on my holidays.',
      about: {
        seaside: { src: 'Sessions/Session Five.md', say: ['There\'s a beach at Seaside. The man said you can see it from the train, all along the last bit, with the light on it.', 'I\'m not going to go in the sea. I\'m going to look at it. I\'m going to look at it until I\'ve had my money\'s worth.'] },
        trains: { made: true, say: ['The Seaside train\'s got SEATS. You go and look. Somebody thought, people will want to sit down. They made a train for a person!'] },
        station: { made: true, say: ['I\'ve been all over this station since Tuesday. I like the clicky departures board best. I\'ve learned to sleep through it.'] },
        war: { made: true, say: ['My husband went to the war. He writes to me. It\'s mostly about the food. I\'m going to send him a shell.'] },
        stops: { made: true, say: ['I\'m from the sixth stop on the East Line. We call it "the Sixth". It sounds like a regiment.'] },
      } },
    { id: 'wren', map: 'station', x: 30, y: 9, dir: 3, still: true, when: (S) => !S.flags.wrenUp || !!S.flags.wrenBack, name: 'Wren', faction: 'college',
      look: { size: 'm', skin: '#a9764f', hair: '#2a1c24', top: '#6a7a4a', legs: '#4a4a3a', cut: 'tuft', specs: true },
      looks: (S) => (S.flags.wrenBack ? null : { lie: 2 }), // until there is a job on, and somebody to do it with
      talk: meet('wren', [
        { who: '', say: 'Somebody\'s lying flat on the platform with one arm down the side, polishing a rune by feel.' },
        { say: 'It costs next to nothing to keep these runes bright, and a fortune to send me out to one that\'s gone dark. So the railway doesn\'t bother, and then one goes dark, and then they send me.', made: true, src: 'Lore/New Squishnesta.md#the-trains', learn: ['trains'] },
      ], { say: 'Don\'t step on the edge. It isn\'t dangerous. I\'ve just polished it.' }, [
        { label: 'I can help you carry that rope. (Ride to Seaside)', if: (S) => !S.flags.netEnd, leave: true, then: [
          { say: 'Could you? They told me to bring all the rope we\'ve got. It\'s a lot more than I thought we had.', made: true },
          { who: '', say: 'There\'s a trolley behind the Seaside train. It\'s a flat stone with a handle at each end that you pump up and down. You take one, and Wren takes the other.' },
          { do: (S, api) => { S.flags.wrenUp = true; if (!S.quests.nets) api.setQuest('nets', 1); return byTrolley(api, () => api.ride('seaside', 24, 20, 3, 'You and Wren take turns at the handle, right through the night and most of the next day. Now you know how much a railway\'s worth of rope weighs.')); } },
        ] },
      ]),
      shrug: 'I only do runes, sorry. Does it glow?',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The rune on the car hates the rune on the track. You keep them both clean, and let them get on with it. Then somebody gives the car a push.', 'It\'s like running a family.'] },
        stops: { src: 'Lore/Questing Time! Geography.md#trains', say: ['I asked if I could lay a short bit of track between two of the stops, so that people could visit. I\'d have done it in my own time.', 'The railway was very nice about it. They said no, and they gave me less of my own time.'] },
        college: { src: 'Lore/New Squishnesta.md#the-trains', say: ['I\'m a field technician for the College. It means there\'s a chair there with my name on it, and I\'ve never sat in it.'] },
        sky: { made: true, say: ['The night the sky went white, every rune on all seven lines lit up at once. You could\'ve read by them, all the way to the sea. I didn\'t get home for nine days.'] },
        seaside: { made: true, say: (S) => (S.flags.netEnd ? ['I\'ve still got sand from Seaside in the trolley. I\'m leaving it in.'] : ['I\'m meant to go up to Seaside and see what\'s stuck. They told me to bring a rope. Then they wrote again, and told me to bring all the rope.']) },
        depot: { made: true, say: ['The dwarves at the depot do their own runes. They don\'t follow the regulations. Theirs are better.'] },
      } },
    // ------------------------------------ the end of the West Line
    { id: 'thrupp', map: 'weststop', x: 16, y: 11, dir: 0, name: 'Gammer Thrupp', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#e6e2da', top: '#7a8f4a', legs: '#5a4630', hat: 'straw', cut: 'bun', apron: true },
      talk: [(S, api) => {
        const met = S.flags['met:thrupp']; S.flags['met:thrupp'] = true;
        const hello = met ? [] : [
          { say: 'You came in the EMPTY car? There\'s never anybody in the empties. That\'s why we call them that.', made: true },
          { say: 'This is the last stop on the line. I can\'t tell you what it\'s called. We\'re still voting on that.', learn: ['stops'] },
        ];
        if (S.flags['pet:west']) return [{ say: S.flags.westVote === 'dawn' ? 'You chose dawn, so dawn it is. I ring the bell, and they groan, and they get up. It\'s lovely.' : 'You chose breakfast, so breakfast it is. It turns out they were all awake at dawn anyway. They\'d been lying there, waiting to be cross.', made: true }, askOr([])];
        if (S.quests.petition !== 2) return [...hello, { say: 'Fourteen of us vote here, and every vote comes out seven against seven. Old Hob was the fifteenth, and he died.', made: true }, askOr([])];
        if (!S.flags.westWork) return [...hello,
          { say: 'You\'re from Hamlet? Is that a real place? It\'s on the map, but so\'s Seaside, and I\'ve never met anybody who\'s been there.', made: true },
          { say: 'If you want us to sign that, there\'ll have to be a vote. And it\'ll come out seven against seven. Every vote has, for eleven years, since old Hob died. He was the fifteenth.', learn: ['petition'] },
          { say: 'You could be our fifteenth. You have to live here, or have done a day\'s work here. That\'s the rule. Wat\'s got a train car that needs filling. Go and help him.' }, askOr([])];
        return [
          { say: 'Let me see your hands. That\'s a blister. You\'ve done a day\'s work, so tonight you live here.', made: true },
          { who: '', say: 'She rings the bell, and people come in from the cabbage fields. There are fourteen of them. They stand in two lines, without being asked.', fx: 'handbell' },
          { say: 'Old business comes before new business. It\'s about this bell. Do I ring it at dawn, or at breakfast? Seven say dawn, and seven say breakfast. We\'ve been arguing about it for eleven years. What do you say?' },
          { menu: [
            { label: '"Dawn."', leave: true, then: [{ do: () => { S.flags.westVote = 'dawn'; } }, { who: '', say: 'Seven people cheer. The other seven say they knew it. One of them says he\'s just glad to have it settled, and then looks surprised that he means it.' }] },
            { label: '"Breakfast."', leave: true, then: [{ do: () => { S.flags.westVote = 'breakfast'; } }, { who: '', say: 'Seven people cheer. The other seven say that the cabbages won\'t like it. The cabbages don\'t comment.' }] },
          ] },
          { say: 'Next, there\'s this petition from Hamlet. Hands up if you\'ll sign it.' },
          { who: '', say: 'You put your hand up, and then you count. You only needed eight. It\'s all of them.', mood: 'pleased' },
          { say: 'Well, we didn\'t want to split seven against seven on this one. It would\'ve looked rude. The petition\'s come all this way.' },
          { who: '', say: 'They all sign. After each name there\'s a space, to say where you\'re from. Nobody knows what to write in it. They all look at Gammer Thrupp.' },
          { who: '', say: 'She takes the pen, and thinks, and writes: HERE.' }, signed('west'),
          { do: () => { if (S.quests.petition === 3) return [{ who: '', say: 'That\'s both villages. Now somebody has to be given the petition. Go and ask the old woman in Hamlet who.' }]; return null; } },
        ];
      }],
      shrug: 'I\'d have to put that to a vote.',
      about: {
        stops: { src: 'Lore/Places/Hamlet.md', say: ['Hamlet\'s got a name. We haven\'t even got a proper number. We\'re just "last".', 'We\'ve voted on a name. It\'s seven for Cabbageton, and seven for anything else.'] },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['There\'s one train. It goes to the City, and it comes back. I asked the man what was further along the other way, and he said there isn\'t another way.'] },
        petition: { made: true, say: (S) => (S.flags['pet:west'] ? ['You can see our HERE on the petition. You can tell it\'s ours. It\'s got a bit of cabbage on it.'] : ['Hamlet\'s petition\'s got nice writing on it. Is that a paw print?']) },
        township: { made: true, say: ['They took Hamlet\'s township away with a letter? We\'ve never had a letter. I\'d be quite flattered.'] },
        deadpost: { made: true, say: ['We do write to the other villages. We write every year, to whoever\'s out there. They never answered. We thought they were shy.'] },
        war: { src: 'Sessions/Session One.md', say: ['They came to take a third of our cabbages for the war. We voted on whether to ask what for. It was seven against seven, and by then they\'d gone.'] },
      } },
    { id: 'wat', map: 'weststop', x: 21, y: 6, dir: 0, name: 'Wat', faction: 'homesteaders',
      look: { size: 'l', skin: '#d9a273', hair: '#a8562a', top: '#c99a2e', legs: '#4a3626', cut: 'tuft' },
      talk: [(S, api) => {
        const want = S.quests.petition === 2 && !S.flags.westWork, met = S.flags['met:wat']; S.flags['met:wat'] = true;
        return [
          ...(met ? [{ say: S.flags.westWork ? 'You\'ve got the arms for loading now. Come back any time.' : 'Up, and over. Up, and over. Sorry, I\'m loading.', made: true }] : [
            { say: 'You have to fill a train car from the bottom. I\'ve tried it the other way.', made: true },
            { say: 'Every cabbage I\'ve ever picked has gone off in one of these cars. I\'ve never seen where they go. I hope it\'s nice.', src: 'Lore/Places/Squishnestashire.md' },
          ]),
          askOr([{ label: want ? 'Thrupp says you\'ve got a car to fill. (A day\'s work)' : 'Can I help you fill that car? (A day\'s work)', leave: true, then: [
            { if: () => api.night(), then: [{ who: '', say: 'You say that you\'ll start first thing in the morning. You sleep in the bottom of the car, in the leaves. Wat wakes you up by filling it.' }, { do: () => api.overnight() }] },
            { say: 'The car\'s got to be full by dark. That\'s six hundred cabbages. I generally count them. It goes quicker.', made: true },
            { check: { stat: 'con', dc: 8, label: 'Load six hundred cabbages', planned: true },
              pass: [{ who: '', say: 'You lift them up, and over. Somewhere past four hundred you stop being a person with a cabbage, and become a place that cabbages go through. It\'s oddly restful.' }, { do: () => api.earn(150) }, { say: 'That\'s a silver and a half for you, and you can keep the last cabbage.', mood: 'pleased' }],
              fail: [{ who: '', say: 'You do well until about ninety. Wat loads the rest around you, and doesn\'t mention it.' }, { do: () => api.earn(80) }, { say: 'Here\'s eighty copper, for your ninety cabbages. I rounded down. You did drop some.' }] },
            { do: () => { api.untilDark(); if (want || S.quests.petition === 2) S.flags.westWork = true; } },
            { if: () => S.quests.petition === 2 && !S.flags['pet:west'], then: [{ who: '', say: 'You\'ve got a blister on your hand. It\'s a good one. Thrupp should see that.' }] },
          ] }]),
        ];
      }],
      shrug: 'I wouldn\'t know. I just lift them up, and over.',
      about: {
        trains: { made: true, say: ['When a car\'s full it doesn\'t sink, not even a bit. That\'s six hundred cabbages! If you put your hand under it, you can feel it pushing back.'] },
        stops: { made: true, say: ['In the vote for a village name, I went for "Watton". So did six others. I didn\'t know I had six friends.'] },
        candy: { made: true, say: ['Somebody left a sweet in the bottom of an empty car, once. It was pink. We cut it into fourteen.'] },
        seaside: { made: true, say: ['Is the sea bigger than a cabbage field? I bet it isn\'t greener.'] },
        geese: { made: true, say: ['A giant goose flew over last week. I said hello to it. I was under the car at the time.'] },
      } },
    { id: 'nell', map: 'weststop', x: 12, y: 12, dir: 2, name: 'Nell', faction: 'homesteaders',
      look: { size: 's', skin: '#f1d2b0', hair: '#a8562a', top: '#e07a4a', legs: '#355070' },
      talk: meet('nell', [
        { say: 'Have you ever had an ONION?', made: true },
        { say: 'I\'ve seen one in a book. It was shut, and then on the next page it was open.' },
      ], { say: 'What\'s an onion like? Is it like a cabbage?' }),
      shrug: 'I don\'t know. We only do cabbages here.',
      about: {
        squirrel: { made: true, say: ['Is there a squirrel in your bag? Is it a WILD one? I had a wild beetle, but it went back.'] },
        stops: { made: true, say: ['There\'s another village. Nobody believes me, but I saw the smoke. It\'s THAT way, and it\'s a day\'s walk, and they have onions.'], mark: ['northstop'] },
        hamlet: { made: true, say: (S) => (S.flags['pet:west'] ? ['Hamlet\'s got a shiny MIST? And a hole in the floor? And we\'ve been stuck HERE?'] : ['Gammer Thrupp says Hamlet\'s only on the map to fill in the corner.']) },
        trains: { made: true, say: ['One day I\'m going to get in a train car. I\'ll lie flat and pretend I\'m a cabbage, and I\'ll see where they go.'] },
        party: { made: true, say: ['Is it true that one of those adventurers has squirrels? How many? Do they TALK?'] },
      } },
    // ---------------------------- the fourth stop on the North Line
    { id: 'onley', map: 'northstop', x: 9, y: 6, dir: 0, name: 'Josper Onley', faction: 'homesteaders',
      look: { size: 's', skin: '#c98d62', hair: '#8c8c96', top: '#8a5a6a', legs: '#4a3626', hat: 'straw', beard: '#8c8c96' },
      talk: [(S, api) => {
        const met = S.flags['met:onley']; S.flags['met:onley'] = true;
        const hello = met ? [] : [{ say: 'If you\'re crying, it\'s the onions. If you aren\'t crying, give it a minute.', made: true, learn: ['stops'] }];
        if (S.flags['pet:north']) return [{ say: 'I\'ve written back to Hamlet. Sib\'s going to deliver it by hand. On foot. She\'s been wanting to do that for thirty years.', made: true }, askOr([])];
        if (S.quests.petition === 2 && api.has('oldletters')) return [
          { who: '', say: 'You give him the two old letters. He looks at the stamp on them for a long time. NO SUCH LINE.' },
          { who: '', say: 'He reads the one from Hamlet. His lips move.' },
          { say: 'Hamlet was being dissolved. They were asking us to sign a letter to stop it.', made: true },
          { say: 'And the other one\'s ours, from the same week. We were asking them to stand up with us, and they were asking us.' },
          { say: 'We\'d have signed it. For twenty years I\'ve refused to speak to those people, and they didn\'t even know I wasn\'t speaking to them.' },
          { who: '', say: 'He blows his nose. He says it\'s the onions. Then he goes along the row and knocks on every door.' },
          { who: '', say: 'They all sign the petition. He gets to the space where you say which village you\'re from, and looks for what the last lot wrote.' },
          { who: '', say: S.flags['pet:west'] ? 'It says HERE. He thinks about it. Then he writes: ALSO HERE.' : 'Nobody else has filled it in yet. So he writes: ALSO HERE. "Somebody\'s bound to put HERE," he says.' },
          signed('north'), { do: () => (S.quests.petition === 3 ? [{ who: '', say: 'That\'s both villages. Now somebody has to be given the petition. Go and ask the old woman in Hamlet who.' }] : null) },
        ];
        if (S.quests.petition === 2) return [...hello,
          { say: S.flags.northAsked ? 'If you bring me Hamlet\'s answer to our letter, I\'ll sign your petition.' : 'You want us to sign something for Hamlet? No.', made: true },
          { if: () => !S.flags.northAsked, then: [
            { say: 'We wrote to them, twenty years ago, when they were still a township. We wanted somebody to stand up to the City with us. We\'d never asked anybody for anything before.' },
            { say: 'We never got an answer. They didn\'t say yes, and they didn\'t say no. So you can tell Hamlet we\'re still waiting for the post.', learn: ['deadpost'] },
            { do: () => { S.flags.northAsked = true; } },
          ] }, askOr([])];
        return [...hello, { say: met ? 'It\'s still onions here.' : 'We only grow the one crop. I couldn\'t tell you what a carrot looks like from the top.', src: 'Lore/Places/Squishnestashire.md' }, askOr([])];
      }],
      shrug: 'Is it to do with onions? No? Then I can\'t help you.',
      about: {
        stops: { made: true, say: ['We\'re the fourth stop. So there must be a third, and there must be a fifth. I waved at the third once.', 'We did start choosing a name for this place. We got as far as THE, and then there was an argument.'] },
        hamlet: { made: true, say: (S) => (S.flags['pet:north'] ? ['They\'re good people in Hamlet. I\'ve always said so. Well. I\'ve said so since Tuesday.'] : ['They\'re stuck up in Hamlet. They got a name, and that was the last anybody heard from them.']) },
        township: { made: true, say: (S) => (S.flags['pet:north'] ? ['The City\'s letter got to Hamlet all right, the one that took their township away. Ours never did. So the post works very well for some people.'] : ['I did hear that Hamlet\'s not a township any more. I wasn\'t sorry. I was a bit sorry.']) },
        deadpost: { made: true, say: (S) => (S.flags['pet:north'] ? ['Our letter was in a pigeonhole, in a wall, at the Station. All that time. And the hole had a NUMBER on it.'] : ['I know we sent Hamlet that letter. Sib put it on the train herself.']) },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['I can be in the City in an hour. It\'d take me a day to walk to the next village, if it didn\'t rain. You tell me who the railway\'s for.'] },
        seaside: { made: true, say: ['Seaside\'s further up this line. The passenger train goes straight past us. The people in it look out, and I hold up an onion.'] },
      } },
    { id: 'sib', map: 'northstop', x: 20, y: 10, dir: 0, name: 'Sib Carrow', faction: 'homesteaders',
      look: { size: 'm', skin: '#e4b892', hair: '#5a5560', top: '#a8433a', legs: '#3a3444', hat: 'cap', hatCol: '#a8433a', cut: 'bun' },
      talk: meet('sib', [
        { say: 'I do the post here. I take the letters out of that box, and I put them on that train.', made: true },
        { say: 'I\'ve done it for thirty years. In all that time, no letter\'s ever come the other way.', learn: ['deadpost'] },
      ], { say: 'There\'s no post today. I always look.' }),
      shrug: 'I don\'t know. I could write to somebody and ask.',
      about: {
        deadpost: { made: true, say: (S) => (S.flags['pet:north'] ? ['You found our letter and Hamlet\'s side by side? In the same pigeonhole?', 'Then I did deliver it. I got it to within half an inch.'] : ['Our letters go to the City. Everything goes to the City. Then I suppose they go out again, on whichever line they need.', 'I\'ve never asked at the Station what happens to them. I didn\'t want it to look as if I was checking.']), mark: ['station'] },
        stops: { made: true, say: ['I write "Fourth Stop, North" on the back of our letters, so people can answer. One year I started them "Dear Sir". One year I just put "Please".'] },
        hamlet: { made: true, say: ['It\'d take a day and a bit to walk to Hamlet, over the fields. I\'ve thought about it. I\'ve got the boots.'] },
        trains: { made: true, say: ['The train\'s very quick. I\'ll say that for it. Whatever it does with our letters, it does it very quickly.'] },
        college: { made: true, say: ['The College never writes to us either, but at least it\'s got nice paper to not write on.'] },
      } },
    { id: 'tam', map: 'northstop', x: 14, y: 6, dir: 3, name: 'Tam Reddle', faction: 'homesteaders',
      look: { size: 's', skin: '#e8b48a', hair: '#d8a04a', top: '#5f7fa8', legs: '#4a4252', apron: true, cut: 'swept' },
      talk: meet('tam', [
        { who: '', say: 'A Munchkin is plaiting onions into a rope, very fast. Tears run down to the end of the Munchkin\'s chin, and drip off.' },
        { say: 'The crying\'s meant to stop after a year or so. I\'ve been doing this for nine. I think I\'ve just got into the habit.', made: true },
      ], { say: 'I\'m fine! It\'s only the onions.' }),
      shrug: 'Sorry, I can\'t see what you\'re pointing at. It\'s my eyes.',
      about: {
        stops: { made: true, say: ['I wanted to call this place THE BROOK. We haven\'t got a brook. I thought the name might bring one.'] },
        redline: { src: 'Lore/Factions.md#the-five-families', say: ['My brother moved to the Red Line. He says it\'s all sugar. He sent me a sweet, and I plaited it into the onions by mistake, and it went back to the City.'] },
        candy: { src: 'Lore/Places/Squishnestashire.md', say: ['There are whole forests of candy, you know, but not on this line. They say you can smell them. I wouldn\'t know. I can only smell one thing.'] },
        geese: { made: true, say: ['A giant goose wouldn\'t like it here. Nobody\'s nose likes it here.'] },
        sky: { made: true, say: ['The sky went white in the middle of the night, and we all came out and stood there with our eyes streaming. But they always do that. You couldn\'t have told if anybody was upset.'] },
      } },
  ];

  // ------------------------------------------------------- things you use
  // ----------------------------------------------------------- the College
  // Everybody here is made up but Martha Woolsworth. The rooms, the tubes, the
  // empty mess hall and the pot are the vault's. Nobody here knows who poured
  // the tea, or who for, and none of the three things that clear Alby says
  // anything about it either. Leave it so: the players are looking.
  const potFound = (key) => ({ do: (S, api) => { S.flags['pot:' + key] = true; if (['book', 'seen', 'card'].every((k) => S.flags['pot:' + k])) api.reach('pot', 2); } });
  const onPot = (S, key) => S.quests.pot === 1 && !S.flags['pot:' + key];
  const tubeSeen = (key) => ({ do: (S, api) => { S.flags['tube:' + key] = true; if (['in', 'sort', 'back'].every((k) => S.flags['tube:' + k])) api.reach('chit', 3); } });
  const chitSettled = (S) => S.quests.chit >= 5 && Math.floor(S.clock / 24) > S.flags.chitDay; // it takes a night for anybody to feel it
  const askedFor = (S) => S.quests.chit === 2;
  const sawAlby = [
    { say: 'Alby? At eight o\'clock? He was out here on the quad. He was shouting at us to get off the stone where they filled the hole in.', made: true },
    { say: 'He shouts at us every morning. We\'re fond of it.' },
    potFound('seen'),
  ];
  const bookIt = (stat, name) => ({ label: `Read it with ${name}.`, leave: true, then: [
    { check: { stat, dc: 7, label: 'Read between the lines', planned: true },
      pass: [
        { who: '', say: 'The book uses the word "generously" eleven times. You start to look at what it says just before and just after.' },
        { who: '', say: 'A third of the Red Line was "generously given". The book doesn\'t say who was living on it. There\'s a footnote where it might have, and the footnote says "see drains".', learn: ['ceding'], src: 'Lore/Factions.md#the-millbanks' },
      ],
      fail: [{ who: '', say: 'The book says that walling off the Red Line was a kindness, and that everybody was very generous, and there\'s a nice engraving of a wall. You feel better informed. You aren\'t.' }] },
    { do: (S) => { S.flags.readKindness = true; } },
  ] });
  const college = [
    { id: 'carver', map: 'quad', x: 25, y: 27, dir: 2, name: 'Stone carver', faction: 'mechanics',
      look: { size: 'd', skin: '#c99a78', hair: '#8a8f98', top: '#8d8577', legs: '#4c4a55', beard: '#8a8f98', apron: true },
      talk: meet('carver', [
        { say: 'I\'ve finished carving the College\'s seal over that arch. It\'s the second time this month. They wanted it fresh.', made: true },
        { say: 'It was already fresh. I told them that. They said, fresher.' },
      ], { say: 'If you lean on my seal, I\'ll know.' }),
      shrug: 'I only carve letters. Ask me about an R.',
      about: {
        college: { src: 'Lore/Places/The Archway.md', say: ['That\'s the College\'s seal over the arch, the same as on their envelopes. I get paid by the arch. Somebody else does the envelopes.'] },
        bridge: { made: true, say: ['I came over the new bridge this morning. They\'ve used a train car, so it\'s basically a bath. It\'s a good bath. I\'d have put a rim on it.'] },
        sky: { src: 'Lore/The College of Mages.md', say: ['The night the sky went white, it burned a hole in that lawn you could\'ve dropped a house down. The College filled it with sand, and turned the sand to stone. I\'ve looked at it. There isn\'t one joint. It\'s horrible.'] },
        castle: { src: 'Lore/The College of Mages.md', say: ['Follow the road to the Castle until there\'s a hole where the road should be. The Castle\'s on the other side of that.'] },
      } },
    { id: 'tibb', map: 'quad', x: 20, y: 11, dir: 1, name: 'Tibb', faction: 'college',
      look: { size: 'm', skin: '#e4b892', hair: '#5a3a28', top: '#4a6a9a', legs: '#4a6a9a', robe: true, hat: 'pointed', hatCol: '#4a6a9a', cut: 'tuft' },
      talk: [(S) => (onPot(S, 'seen') ? sawAlby : S.flags['met:tibb'] ? [{ say: S.flags.bagWon ? `The record's ${S.flags.bagBest} kicks now, and it's yours. We've been practising. We're up to nine.` : 'We\'ve kept the bean bag up for twenty-one kicks. That\'s our best. We had our eyes shut, though. When we opened them, it was four.' }, askOr([playBag])] : [
        { do: (S2) => { S2.flags['met:tibb'] = true; } },
        { say: 'Everybody else has gone home for the holidays. We live here. Do you want a go with the bean bag?', made: true }, askOr([playBag]),
      ])],
      shrug: 'Orsa might know. Orsa did the reading.',
      about: {
        greater: { made: true, say: (S) => (S.flags.greaterDone ? ['That was you? We were out here all night! Fifty-three kicks! I counted some of them twice.'] : ['Somebody should put a proper light out here. You wouldn\'t believe how many bean bags are on that roof.']) },
        dragon: { made: true, say: ['The invisible dragon\'s real. I went and stood next to it. I didn\'t see it at all!'] },
        chits: { made: true, say: ['I wrote a chit once, asking for "something good". I got a pear. It was a really good pear.'] },
        tea: { src: 'Lore/The College of Mages.md', say: ['Somebody poisoned a whole pot of tea, with enough to knock out an elephant, and somebody drank it. We don\'t know who did it. We only drink squash now.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['That was a really good party, right up until the sky went white.'] },
        college: { made: true, say: ['The College is mostly stairs. You get to like the stairs. They don\'t get to like you.'] },
      } },
    { id: 'orsa', map: 'quad', x: 21, y: 13, dir: 1, name: 'Orsa', faction: 'college',
      look: { size: 'm', skin: '#d8c0dc', hair: '#e6dfc0', top: '#7a4f8a', legs: '#7a4f8a', robe: true, ears: true, specs: true },
      talk: [(S) => (onPot(S, 'seen') ? sawAlby : S.flags['met:orsa'] ? [{ say: 'Tibb counts the kicks. I make sure there\'s something to count.' }, askOr([playBag])] : [
        { do: (S2) => { S2.flags['met:orsa'] = true; } },
        { say: 'Do you want a go with the bean bag? Stand there. It\'s the only bit of the quad where we haven\'t lost one down a drain.', made: true }, askOr([playBag]),
      ])],
      shrug: 'I took that class. That never came up.',
      about: {
        greater: { made: true, say: (S) => (S.flags.greaterDone ? ['I got the whole of next week\'s reading done by it. Then I remembered that it\'s the holidays.'] : ['It\'s on the syllabus for third years. You have to bring a friend. Tibb says that\'s the hard part.']) },
        elementals: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['Elementals hum. If you know the note, you know which kind it is. I\'m not supposed to like Conjuration, but I like that.'] },
        sky: { src: 'Lore/The College of Mages.md', say: ['A beam of light came down through the lawn, right into Conjuration\'s dungeons. Transmutation filled the hole afterwards. It\'s one piece of stone, all the way down.', 'If you jump on the stone, you can hear that it\'s hollow underneath. We aren\'t allowed to jump.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['A chit\'s an IOU. Everybody lends books and borrows books, and it all goes into one big account. Then you ask for a book, and it comes.', 'It works because nobody\'s ever checked the account.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Elves founded the College as a charity, to teach humans. I\'m one of the elves. I\'m failing Evocation, which is all feelings, and I\'m passing everything that isn\'t.'] },
        tea: { made: true, say: ['People keep asking who poisoned the tea. Nobody\'s asked Alby if he\'s all right.'] },
      } },
    { id: 'queuer', map: 'hall', x: 25, y: 3, dir: 1, name: 'Somebody queueing', faction: 'college',
      look: { size: 'm', skin: '#8a5a40', hair: '#1f1a22', top: '#3f7a6a', legs: '#3f7a6a', robe: true, cut: 'short' },
      talk: meet('queuer', [
        { say: 'I\'m waiting for a floating stone to take me up.', made: true },
        { who: '', say: 'There are two floating stones. Both of them are here, and there\'s nobody else waiting.' },
        { say: 'I think it\'s only polite to give it a minute.' },
      ], { say: 'After you. No, after you.' }),
      shrug: 'I wouldn\'t like to say. There may be somebody ahead of me who knows.',
      about: {
        college: { made: true, say: ['In term time this queue goes all the way back to the door. You make friends. I made one. She got to the front.'] },
        tea: { made: true, say: ['I was in the queue for breakfast the day of the poisoning. I was the whole queue. Then I thought I\'d give it a minute.'] },
      } },
    { id: 'crome', map: 'hall', x: 12, y: 6, dir: 2, name: 'Mr Crome', faction: 'college',
      look: { size: 'm', skin: '#e8cdb4', hair: '#6a6470', top: '#4c5058', legs: '#3a3c46', specs: true, cut: 'short' },
      talk: [(S, api) => {
        const q = S.quests.pot || 0, n = ['book', 'seen', 'card'].filter((k) => S.flags['pot:' + k]).length;
        if (q === 1) return [
          { say: ['You\'re here about the teapot. Yes. I have to fill in a form, and there\'s a box on it that says "Person responsible", and I have to put a name in it.', 'That\'s one piece of evidence. I can\'t fill in a box with only one.', 'That\'s two. I\'m still holding the pen.'][n], made: true },
          { say: n ? 'Is there any more?' : 'Alby had the teapot in his hands, and he\'d washed it. I\'m not saying he did it. I\'m saying his name would fit in the box.' },
          askOr([]),
        ];
        if (q === 2) return [
          { who: '', say: 'You take him through it in order. The porters\' book has Alby on the quad at eight. Two students heard him there. And the card over his sink says WASH ALL POTS AT ONCE, and it\'s signed by Groundskeeping.' },
          { say: 'That\'s my department. That\'s our card.' }, { who: '', say: 'You say that it is.' }, { say: 'I wrote that card. I told him to wash it.', mood: 'cross' },
          { check: { stat: 'cha', dc: 7, faction: 'college', label: 'Persuade him to leave Alby\'s name off', planned: true },
            pass: [{ say: 'I\'ll put "Not known." The rules don\'t say I can\'t. It\'s just that nobody ever has.' }, { who: '', say: 'He writes "Not known" slowly, in very good handwriting, and blots it.' }],
            fail: [{ say: 'I can\'t leave the box empty. They\'ll send the form back.' }, { who: '', say: 'You say that they can keep sending it back until somebody finds out. He thinks about that for some time. Then he writes "Not known", and looks as if he\'s just jumped off a roof.' }] },
          { say: 'They told us to tidy up after the poisoning. I thought that meant finding a name.' },
          { do: () => { api.setQuest('pot', 3); api.shift('college', 1, 'You showed that Alby didn\'t poison the tea.'); } },
        ];
        return [{ say: q > 2 ? 'They haven\'t sent my form back. I check every morning.' : 'If it\'s about the lawn, there\'s a form. If it\'s about the hole in the lawn, there was a form. It was on the lawn.', made: true }, askOr([])];
      }],
      shrug: 'There\'ll be a form for that. I hope there\'s a form for that.',
      about: {
        tea: { src: 'Lore/The College of Mages.md', say: (S) => (S.quests.pot > 2 ? ['I wrote "Not known" on the form about the tea, and it\'s true. Nobody does know. I sleep better than I did when I had a name.'] : ['The tea had sleeping-willow bark in it, enough to knock out an elephant. I had to look up how to spell it.', 'Finding out who poured that tea is somebody else\'s job. I only do the form.']) },
        college: { src: 'Lore/The College of Mages.md', say: ['The wizards have their own council, and it\'s more important than ours. They\'ve never come down to see what we do. So we get on very well.'] },
        sky: { made: true, say: ['I had to report the night the sky went white. There\'s no box on the form for "the sun".'] },
        chits: { made: true, say: ['I\'d rather use a form than a chit. A form does nothing at all until somebody\'s read it. That\'s much safer.'] },
      } },
    { id: 'ottoline', map: 'reading', x: 16, y: 8, dir: 0, name: 'Ottoline Pinch', faction: 'college',
      look: { size: 'm', skin: '#f0d2b4', hair: '#c9b184', top: '#5a6f4a', legs: '#4a4038', specs: true, cut: 'bun' },
      talk: [(S, api) => {
        const q = S.quests.chit || 0;
        if (q < 2) return [
          { say: 'You\'re a visitor. An actual visitor. Don\'t move, I have a stamp.', made: true, learn: ['chits'], mood: 'pleased' },
          { who: '', say: 'She gets out a stamp that says VISITOR. It\'s never been used. She uses it.', fx: 'stamp' },
          { say: 'You don\'t look for a book in here. You ask me for it, and it comes to you. What would you like to know about?', src: 'Lore/The College of Mages.md#how-the-college-works' },
          { menu: [
            { label: 'Who blew up the bridge?', then: [{ say: 'That isn\'t a subject. That\'s a question. We\'re a library.' }] },
            { label: 'The night the sky went white.', then: [{ say: 'All we have on that is a box of letters complaining about the lawn.' }] },
            { label: 'The Red Line.', leave: true, then: [
              { who: '', say: 'She hesitates. Then she writes a chit, very neatly: one book, the Red Line, for a visitor. It goes into the tube beside her desk.', fx: 'tube' },
              { who: '', say: 'You don\'t have to wait long. A book comes flying over the shelves, turns once to find you, and lands.', fx: 'thunk' },
              { who: '', say: 'The title is SOME DRAINS OF THE LOWER LAWN, Volume Two.' },
              { say: 'Oh. That isn\'t what I asked for.' },
              { say: 'A chit does what it says. It always does exactly what it says. So there must be another chit somewhere, telling it to do this.', src: 'Mechanics/Items and Equipment.md#ways-and-means-chits' },
              { say: 'I can\'t leave the desk, in case another visitor comes. But the tube room\'s down the stairs, at the end of the hall. Would you go and ask the people there what happened?' },
              { do: () => { api.give('drains'); api.setQuest('chit', 1); api.setQuest('chit', 2); } },
            ] },
            { label: 'Nothing today.', leave: true, then: [{ say: 'Then I\'ll leave the stamp out, in case you come back.' }] },
          ] },
        ];
        if (q < 5) return [{ say: ['', '', 'The tube room\'s down the stairs, at the end of the hall. There are three desks. Ask at all of them. They don\'t agree about much.', 'Sedge has your book? Sedge is over there, behind that pile. I thought the pile was ours.', 'You need to write a new chit, and hang it on top of the old one. If you look closely enough, that\'s how this whole building works.'][q], made: true }, askOr([])];
        return [
          { if: () => !S.flags.chitPaid, then: [
            { say: ({ book: 'I tried your new chit. I asked for a book on the Red Line, and I got a book on the Red Line. So I asked again, and it came again.', sedge: 'I tried your new chit. I asked about the Red Line, and Sedge came over, looking surprised, and told me about it. Nobody\'s ever told me about anything at this desk.', people: 'I tried your new chit. It sent me a note: "Ask somebody who lives there." I\'ve got my coat out. I haven\'t put it on yet.' })[S.flags.chitTo], made: true, mood: 'pleased' },
            { say: 'We have a small fund for visitors. We\'ve never had a visitor to spend it on. Here.' },
            { do: () => { S.flags.chitPaid = true; api.earn(500); } },
          ], else: [{ say: 'My visitor!', mood: 'pleased' }] },
          askOr(S.flags.readKindness ? [] : [{ label: 'Can I read the Red Line book now?', leave: true, then: [
            { who: '', say: 'The book\'s called A KINDNESS IN BRICK. "Being an Account of the Enclosure of the Southern District, and of Those Who Generously Made It Possible."' },
            { say: 'The College wrote this book, so it makes the College look good. You have to watch for what it leaves out.', src: 'Lore/The College of Mages.md#places-inside' },
            { menu: [bookIt('ins', 'Instinct'), bookIt('wis', 'Wisdom'), { label: 'Another day.', leave: true }] },
          ] }]),
        ];
      }],
      shrug: 'I could write a chit to ask. You\'d be amazed what turns up.',
      about: {
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['You ask for a book, and it comes, with a chit to say that you\'ve got it. Nobody makes you bring it back. Somebody just remembers, that\'s all.'] },
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['People always want to see a list of who does what here. There isn\'t one. You find out who knows, and you ask them.', 'I know everything about this room. I don\'t know anything about the next one, and they don\'t know about this one.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: (S) => (S.quests.chit >= 5 ? ['I used to say we had nothing about the Red Line. In fact we had one book, and a chit making sure nobody ever got it.'] : ['We must have something about the Red Line. We\'ve got two whole volumes on the drains.']) },
        maps: { made: true, say: ['The mapmakers are upstairs. They never come down here to check anything. I\'ve offered.'] },
        tea: { made: true, say: ['Since the poisoning, I bring my own tea in a flask.'] },
      } },
    { id: 'ada', map: 'reading', x: 6, y: 9, dir: 1, name: 'Studentsson', codex: 'Ada Crane', faction: null,
      look: { size: 't', skin: '#f0cdae', hair: '#6b3f2a', top: '#5a4a6e', legs: '#4a4258', cut: 'short', hat: 'bowler', hatCol: '#4a4258', moustache: '#6b3f2a', monocle: true, hold: 'upbook', waistcoat: '#c98a3c', codex: 'Ada Crane' },
      talk: [(S, api) => {
        const q = S.quests.figures || 0, met = S.flags['met:ada'], f = figure(S), day = Math.floor(S.clock / 24); S.flags['met:ada'] = true;
        const copy = (hard) => ({ do: (S2, a) => { S2.flags.figHard = hard; S2.flags.figDay = Math.floor(S2.clock / 24); if (!a.has('figcopy')) a.give('figcopy'); a.setQuest('figures', 2); } });
        const begin = [
          { say: 'This is page forty of the College\'s accounts. Please copy out one line of it, and then keep your copy where I can\'t touch it.', made: true },
          { who: '', say: `The line says: "${f.what}, ${f.was}."` },
          { menu: [
            { label: 'Write it out in your best handwriting.', leave: true, then: [copy(false)] },
            { label: 'Write it out, and press very hard with the pen.', leave: true, then: [{ who: '', say: 'You press so hard that you leave dents in the paper. Ada looks impressed, and then she looks at the state of her pen.' }, copy(true)] },
          ] },
          { say: 'Now remember what it said, and come back tomorrow. I\'ll be here. I\'ll be the one who looks like a student.' },
        ];
        const won = (how) => [
          { say: how === 'memory' ? 'You remember it! It isn\'t only me! I\'ve been told for a year that I\'m bad at sums!' : 'The ink\'s changed, and the dents HAVEN\'T! Look at that! I\'ve been told for a year that I\'m bad at sums!', mood: 'pleased' },
          { who: '', say: 'She writes it all down: what the line said yesterday, what it says today, and who saw it. You sign at the bottom. You both press very hard.' },
          { say: 'It doesn\'t tell us who\'s doing it, or how, or what for. It only proves that it happens. But nobody can tell me to look away now, because there are two of us looking.' },
          { do: () => { S.flags.figEnd = how; api.take('figcopy'); api.earn(how === 'both' ? 300 : 200); api.setQuest('figures', 3); api.token('You were a witness for Ada Crane.'); } },
        ];
        const rub = [{ who: '', say: 'You rub the side of a pencil over your copy. The paper goes grey, except where your pen dented it yesterday.' }, { who: '', say: `The dents say: "${f.what}, ${f.was}."` }];
        if (q === 3) return [{ say: 'I check that line every morning. It\'s changed twice more since you signed for it. I\'ve started to look forward to it.', made: true }, askOr([])];
        if (q === 2 && !figDue(S)) return [{ say: 'It isn\'t tomorrow yet. I\'ve got a very good watch. Come back when you\'ve had some sleep.', made: true }, askOr([])];
        if (q === 2) return [
          { who: '', say: `You take out your copy. It says: "${f.what}, ${f.now}." It's in your own handwriting.`, made: true },
          { say: 'And the ledger says just the same. So has it always said that? This is the part where my supervisor shrugs. What do YOU remember? What did it say when you copied it?' },
          { menu: SUMS.map((x) => ({ label: `${x}.`, leave: true, then: x === f.was
            ? (S.flags.figHard ? [{ say: 'That\'s what I remember, too! But two people could both be wrong. Is there anything that ink couldn\'t change?' }, ...rub, ...won('both')] : won('memory'))
            : S.flags.figHard ? [{ say: 'I remember something else. So now there are three answers. Is there anything that the ink couldn\'t change?' }, ...rub, ...won('dents')]
              : [{ say: 'I remember something else. So now there are three answers, and I can\'t prove any of them. Let\'s try again, with another line. If only there were a way of writing that didn\'t need the ink...' }, { do: () => { S.flags.figTry = (S.flags.figTry || 0) + 1; S.quests.figures = 1; } }] })) },
        ];
        if (q === 1) return [...(met ? [] : [{ who: '', say: 'A very tall, thin woman is reading a book upside down. She\'s wearing a false moustache. Under it, there\'s a real one.', src: 'NPC Sheets/Ada Crane.md' }]), { do: () => { S.heard['name:ada'] = 1; } }, { say: 'You\'re my witness? Thank goodness. My name\'s Ada Crane. I inspect the City\'s accounts, and these ones won\'t keep still.' }, ...begin];
        if (S.heard['name:ada']) return [{ say: 'You know who I am, so I needn\'t do the voice. I still need a witness, for the College\'s accounts.', made: true }, askOr([
          { label: 'I\'ll be your witness.', leave: true, then: [{ do: () => api.setQuest('figures', 1) }, ...begin] },
        ])];
        return [
          { who: '', say: 'A very tall, thin woman is reading a book upside down. She\'s wearing a false moustache. Under it, there\'s a real one.', src: 'NPC Sheets/Ada Crane.md' },
          { say: 'Good day, fellow student. I\'m Studentsson. I come from a long line of students.', src: 'NPC Sheets/Ada Crane.md' },
          { menu: [
            { label: 'One of your moustaches is coming off.', leave: true, then: [
              { say: 'Which one? Oh, bother. Please keep your voice down. My name\'s Ada Crane. I\'m an inspector, from the City Council\'s finance department. I\'m all of the finance department\'s inspectors.', src: 'NPC Sheets/Ada Crane.md', learn: ['figures'] },
              { do: () => { S.heard['name:ada'] = 1; } },
              { say: 'The College\'s figures change. I write down a number, and the next day it\'s a different one, and so are my notes about it. I need a witness who isn\'t me.', src: 'Sessions/Session Seven.md' },
              { menu: [
                { label: 'I\'ll be your witness.', leave: true, then: [{ do: () => api.setQuest('figures', 1) }, ...begin] },
                { label: 'Not today.', leave: true, then: [{ say: 'I quite understand. You\'ve got lectures, I expect. So have I. Students do.' }] },
              ] },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave her to her studies.', leave: true },
          ] },
        ];
      }],
      shrug: 'I haven\'t got a figure for that.',
      about: {
        figures: { src: 'NPC Sheets/Ada Crane.md', say: ['For years, the College\'s accounts added up perfectly, so I was told to stop looking at them. They still add up perfectly. They just add up to something different every morning.'] },
        college: { src: 'NPC Sheets/Ada Crane.md', say: ['The deans have been very slow to answer my letters. I don\'t think they\'re hiding anything. I think that they\'ve lost the letters.'] },
        party: { src: 'NPC Sheets/Ada Crane.md', say: ['I came here with that party. They got my ledgers back for me. Then they went off to look at a forest, and I had a page to finish.'] },
        castle: { made: true, say: ['I\'ve got a desk at the Castle, by the draught. My supervisor sits next to it. If anybody moved my papers, he\'d have been the first to sleep through it.'] },
      } },
    { id: 'sedge', map: 'reading', x: 5, y: 6, dir: 2, name: 'Sedge', faction: 'college',
      look: { size: 'm', skin: '#c08a62', hair: '#3a2a3a', top: '#a8763a', legs: '#a8763a', robe: true, cut: 'tuft', specs: true },
      talk: [(S, api) => {
        const q = S.quests.chit || 0;
        if (q === 3) return [
          { say: 'If it\'s about that book, I can explain. No, I can\'t explain. I asked for a book on drains.', made: true },
          { who: '', say: 'There are forty pages of notes on the table. None of them are about drains.' },
          { say: 'This came instead, in October. It\'s called A KINDNESS IN BRICK. It\'s about the Red Line. I read it. Then I read it again, to work out what was wrong with it.' },
          { say: 'My essay\'s meant to be about drains. It was due in November.' },
          { menu: [
            { label: 'Here, I got your book on drains.', leave: true, then: [
              { who: '', say: 'You put SOME DRAINS OF THE LOWER LAWN on the table. Sedge looks at it the way you\'d look at your own coat on somebody else.' },
              { do: () => { api.take('drains'); } },
            ] },
          ] },
          { say: 'So I got your book, and you got mine. And that old chit\'s still down in the tube room. It\'ll do this to the next person who asks, too, won\'t it?' },
          { say: 'You can\'t cancel an old chit. But you can write a new one and hang it on top. For something that keeps on working, you need a big sheet, called a quarto. Martha\'s got them, in Procurement, next door along.', src: 'Lore/The College of Mages.md#how-the-college-works', mark: ['college'] },
          { do: () => api.setQuest('chit', 4) },
        ];
        if (q >= 5 && !chitSettled(S)) return [{ say: ({ book: 'I have to give the Red Line book back now. I\'m on the last page. I\'ve been on the last page for some time.', sedge: 'You wrote that people should come and ask me? In person? Let me put my notes in order.', people: 'I asked for a book on the Red Line, to test your chit. It told me to go and ask somebody who lives there. I\'m a little frightened, and I\'m going tomorrow.' })[S.flags.chitTo], made: true }, askOr([])];
        if (q >= 5) return [{ say: ({ book: 'I gave the Red Line book back, and I\'ve started on volume two of the drains. It\'s entirely about drains.', sedge: 'People come and ask me about the Red Line. I say what the book says, and what I think it leaves out, and then I say I could be wrong. Nobody\'s ever let me do that last part before.', people: 'I did what the chit said, and went to the Red Line. I sat by a well for an hour, until somebody told me I was in Grampus\'s seat. I\'ve changed my essay.' })[S.flags.chitTo], made: true }, askOr([])];
        return [{ say: q === 4 ? 'Be careful how you word that new chit. It\'ll do what you write. It has no idea what you mean.' : 'I\'ve nearly finished with these books. Please don\'t look at the pile.', made: true }, askOr([])];
      }],
      shrug: 'It isn\'t in this book. I\'ve read the whole thing.',
      about: {
        lenses: { made: true, say: ['I was up here, trying to read, on the night that the sun god came. The whole room kept going gold. I did twelve pages. It\'s the best studying that I\'ve ever done.'] },
        figures: { made: true, say: ['I sit near Studentsson. I heard her count the same page four times, and get four answers. I didn\'t say anything. I thought it was a sort of game.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: (S) => (S.quests.chit >= 3 ? ['The College\'s map says the Red Line\'s "of no interest". The College\'s book says walling it off was "a kindness". I\'d like to meet whoever wrote both with a straight face.'] : ['Why are you asking about the Red Line? Did somebody say something? I\'m only here for the drains.']) },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: ['The book says a third of the Red Line was given away, to keep the peace. It never mentions that people lived there. It\'s so careful not to mention it. That\'s what most of my forty pages are about.'] },
        chits: { made: true, say: ['A chit sent me the best book I\'ve ever read, by mistake. If I\'d got the one I asked for, I\'d know a lot about drains.'] },
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['The elves here write books about how magical they\'ve always been. The humans have to find it all out from scratch. That\'s why the shelves are so full. It\'s mostly us, finding out.'] },
      } },
    { id: 'oldelf', map: 'reading', x: 20, y: 6, dir: 2, name: 'Old elf, writing', faction: 'college', voice: { pace: 0.72, breath: 2.2 },
      look: { size: 'm', skin: '#ead9e0', hair: '#f2f0ea', top: '#cfc6da', legs: '#cfc6da', robe: true, ears: true, cut: 'long' },
      talk: meet('oldelf', [
        { say: 'I am writing my life story. This is chapter ninety. I have just been born.', made: true },
        { say: 'One has to begin with one\'s ancestors. They were all very magical, and it takes some time to say so.', src: 'Lore/The College of Mages.md#how-the-college-works' },
      ], { say: 'I have reached the age of three days in my life story. I am already remarkable.' }),
      shrug: 'I shall cover that in a later chapter.',
      about: {
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['We elves founded the College as a kindness to the humans. They have been very industrious. One can hardly find a seat.'] },
        redline: { made: true, say: ['I believe the matter of the Red Line was settled. The people who settled it told me so at the time.'] },
        war: { made: true, say: ['There have been several wars. My book has not reached this one.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['A very large chit once gave away a whole country. We were all so pleased with the lettering.'] },
      } },
    { id: 'martha', map: 'procurement', x: 6, y: 2, dir: 0, name: 'Martha Woolsworth', faction: 'college',
      look: { size: 's', skin: '#e6b48e', hair: '#7a4a34', top: '#8a3f5a', legs: '#8a3f5a', robe: true, specs: true, cut: 'bun' },
      talk: [(S, api) => {
        const q = S.quests.chit || 0, met = S.flags['met:martha'];
        const quarto = [
          { say: 'You want a quarto, for a standing chit. Is it for you, or are you writing it for somebody else?', made: true },
          { menu: [
            { label: 'It\'s for whoever asks next.', leave: true, then: [{ say: 'Good. Then write it for somebody who\'s tired, and in a hurry, and doesn\'t know what to ask for. That\'s who it\'ll be.', mood: 'pleased' }] },
            { label: 'It\'s for me.', leave: true, then: [{ say: 'Then write it as if it was for somebody you don\'t like, darling. It\'ll come out fairer.' }] },
          ] },
          { who: '', say: 'She stamps the sheet, writes it in her ledger, rules a line under it, and hands it over. The ledger\'s so neat that it could have been printed.', fx: 'stamp' },
          { do: () => { api.give('quarto'); } },
          { say: 'Use plain words. Don\'t put "as needed", and don\'t put "from time to time". There\'s a village that isn\'t there any more because somebody put "from time to time".', src: 'Mechanics/Items and Equipment.md#ways-and-means-chits' },
        ];
        const need = q === 4 && !api.has('quarto');
        return [
          { do: () => { S.flags['met:martha'] = true; } },
          ...(met ? [{ say: need ? 'Hello again, darling. You look like somebody who\'s been told to come and ask me for paper.' : 'Hello, darling. Mind the ink.', made: true }] : [
            { say: 'Come in, darling. Mind the ink, mind the glass, and mind that thing there. I don\'t know what it is. It came for Transmutation.', made: true },
            { say: 'Every bit of paper and every inkpot in this building goes through me. So if you can\'t find it, I can.', src: 'Lore/The College of Mages.md' },
          ]),
          ...(need ? quarto : [askOr([])]),
        ];
      }],
      shrug: 'I haven\'t got that written down, darling. If it isn\'t written down, I don\'t say it.',
      about: {
        figures: { made: true, say: ['If the accounts have been changing, then nobody\'s filled in the form for changing them. I\'ve looked. I looked twice, and I don\'t usually have to.'] },
        dragon: { made: true, say: ['One crate came in for Transmutation, darling, with no sender. I\'ve got it down as "crate". Eustace and Muriel have both been to see me, separately, to get that changed.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['You use a small chit for a book, and a quarto for something serious. If you\'re giving away a country, you want a folio. I keep the folios on the high shelf, and I\'m not tall.', 'They\'re all the same kind of promise. The only difference is the size of the paper.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['The wizards at the College do the wizarding. We do the rest. There\'s a good deal of the rest.'] },
        redline: { made: true, say: ['I\'m a Munchkin, darling. I know where the Red Line is.', 'I send up what the wizards ask for, and I write down what I sent. You\'d be surprised what a tidy ledger remembers.'] },
        tea: { made: true, say: ['That poisoning was a dreadful thing. And poor Alby, who washed the pot. Has anybody sat him down?'] },
        party: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['One of that party came through here before they left. I packed them food for the road, as well as I know how. I hope they\'re eating it.'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['Finnegan used to carry my letters. He never once read one. You\'d be surprised how rare that is.'] },
      } },
    { id: 'perpetua', map: 'tuberoom', x: 3, y: 5, dir: 0, name: 'Perpetua, at In', faction: 'college',
      look: { size: 'm', skin: '#8f5f44', hair: '#c8c4cc', top: '#3f5f7a', legs: '#33425a', specs: true, cut: 'bun' },
      talk: [(S) => (askedFor(S) && !S.flags['tube:in'] ? [
        { say: 'Every chit that gets sent goes past my desk. Tell me what yours said.', made: true },
        { who: '', say: 'You tell her. She\'s already found her copy.' },
        { say: '"One book, the Red Line, for a visitor." That\'s very clear. It\'s beautiful, actually. I sent it off just as it was. Nothing went wrong at my desk.' },
        { say: 'Nothing ever goes wrong at my desk. Go and ask Crisp, at Sorting.' },
        tubeSeen('in'),
      ] : [{ say: S.quests.chit >= 5 ? 'That new chit of yours goes past me now. I say good morning to it.' : 'This desk\'s for chits going in. If you\'ve got one coming out, you want a different desk.', made: true }, askOr([])])],
      shrug: 'I don\'t know anything about that. It never came past my desk, so I\'d say it never happened.',
      about: {
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['Chits go in here, and then they appear wherever they\'re meant to go. You can\'t call one back once it\'s gone. People have tried. People have been bitten.'] },
        college: { made: true, say: ['I\'ve never been above the ground floor of this College. But I know what everybody up there had for lunch.'] },
        tea: { made: true, say: ['People have asked me who sent for the poisoned tea. I told them, nobody has to send for tea. It\'s there every morning at eight o\'clock.'] },
      } },
    { id: 'crisp', map: 'tuberoom', x: 8, y: 5, dir: 0, name: 'Crisp, at Sorting', faction: 'college',
      look: { size: 'm', skin: '#f2dcc4', hair: '#d8a84a', top: '#7a3f3f', legs: '#4a3238', cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.chit || 0;
        if (q === 2 && !S.flags['tube:sort']) return [
          { say: 'Sorting doesn\'t make mistakes. Sorting does what a chit tells it to do. Sometimes the chit\'s a hundred years old.', made: true },
          { who: '', say: 'Behind the desk is a wall of paper on hooks, as thick as your hand is wide. They\'re standing chits. Every one of them is still doing what it says.' },
          { say: 'They\'re in order. They\'re in order of who put them there. I know who put most of them there.' },
          { check: { stat: 'int', dc: 6, label: 'Find the chit that swapped your book', planned: true, pal: 'runs up the wall of paper, and looks behind the hooks' },
            pass: [{ who: '', say: 'You stop reading the words, and look at the hooks. One of them has been worn shiny. The chit on it must get used a lot.' }],
            fail: [{ who: '', say: 'You read a great many chits. One of them has been wishing somebody a happy birthday since before there was a railway. The one you want is the very last one you try.' }] },
          { who: '', say: 'It says "Let any who ask after the Red Line be given something useful instead."' },
          { who: '', say: 'The ink\'s gone brown with age. The name at the bottom is just a blot.' },
          { say: 'Well, it\'s done what it says. Every time somebody asks about the Red Line, it sends them something useful. It\'s mostly drains. Nobody\'s ever complained.' },
          { who: '', say: 'You say that you\'re complaining.' },
          { say: 'Then you\'re the first person who really wanted to know. Ask Dot, at Returns, who\'s got your book.' },
          tubeSeen('sort'),
        ];
        if (q === 4 && api.has('quarto')) return [
          { say: 'You\'ve got a quarto and a pen, and I\'ve got a hook to hang it on. Next time somebody asks about the Red Line, what should happen?', made: true },
          { menu: [
            { label: '"Give them the book."', leave: true, then: [{ do: () => { S.flags.chitTo = 'book'; } }] },
            { label: '"Send them to Sedge, who has read the book."', leave: true, then: [{ do: () => { S.flags.chitTo = 'sedge'; } }] },
            { label: '"Tell them to ask somebody who lives there."', leave: true, then: [{ do: () => { S.flags.chitTo = 'people'; } }, { say: 'That\'d mean going outside the building.' }, { who: '', say: 'You say that it would.' }] },
          ] },
          { check: { stat: 'int', dc: 7, label: 'Word it so it can\'t go wrong', planned: true },
            pass: [{ who: '', say: 'You use plain words, and no commas. Crisp reads it twice, looking for a loophole, and doesn\'t find one.' }],
            fail: [
              { who: '', say: 'Crisp hangs it up. There\'s a noise in the pipes, and somebody\'s boot comes out.', fx: 'thunk' },
              { say: 'You wrote "at once". It\'s in a hurry now.' },
              { who: '', say: 'You cross out "at once", and send the boot back up the tube. Somewhere above you, somebody says thank you.' },
            ] },
          { who: '', say: 'Your chit goes on the hook, on top of the old one. The old one seems to sigh. It\'s only the paper settling.', fx: 'tube' },
          { do: () => { api.take('quarto'); api.setQuest('chit', 5); S.flags.chitDay = Math.floor(S.clock / 24); if (S.flags.chitTo === 'people') api.shift('families', 1, 'You got the College to send people to the Red Line with their questions.'); else api.shift('college', 1, 'You fixed what happens when somebody asks the College about the Red Line.'); } },
          { say: 'That chit\'ll still be working when we\'re both dead. People never think of that. Go and tell Ottoline it\'s done.' },
        ];
        return [{ say: chitSettled(S) ? 'Your chit was used four times yesterday. It\'s wearing a groove in the hook.' : q >= 5 ? 'Your chit\'s up. Nothing\'s happened yet. It\'s waiting for somebody to ask.' : q === 4 ? 'You need a quarto. Not a smaller sheet, and not the back of an envelope. Martha\'s got them, in Procurement.' : 'Don\'t touch the hooks. Some of those chits are holding the ceiling up.', made: true }, askOr([])];
      }],
      shrug: 'There may be a chit about that. If there is, you wouldn\'t thank me for finding it.',
      about: {
        chits: { src: 'Mechanics/Items and Equipment.md#ways-and-means-chits', say: ['A chit always does what it says. That\'s not a boast. That\'s a warning.', 'More than one wizard\'s bankrupted a village by signing the wrong chit. We\'ve got those. They\'re on the bottom hook.'] },
        college: { made: true, say: ['People think magic holds this College up. It\'s held up by things somebody asked for once, and nobody\'s ever stopped.'] },
        redline: { made: true, say: ['Perhaps somebody didn\'t want people asking about the Red Line. Or perhaps they just thought everybody would like a nice book about drains. The chit would look the same either way.'] },
      } },
    { id: 'dot', map: 'tuberoom', x: 13, y: 5, dir: 0, name: 'Dot, at Returns', faction: 'college',
      look: { size: 's', skin: '#f0c8a4', hair: '#4a2f24', top: '#c8a04a', legs: '#5a4a3a', cut: 'tuft' },
      talk: [(S) => (askedFor(S) && !S.flags['tube:back'] ? [
        { say: 'Nobody\'s returned a book since the end of term. I\'ve been dusting.', made: true },
        { who: '', say: 'You ask about the Red Line book. She doesn\'t look anything up. She shuts her eyes.' },
        { say: 'It\'s called A KINDNESS IN BRICK. We\'ve got one copy, and Sedge has it. It went out in October, on a Tuesday, in the rain. Sedge had asked for drains.', src: 'Lore/The College of Mages.md#how-the-college-works' },
        { say: 'But the drains book had already gone, you see. It had gone to somebody who asked about the Red Line. So Sedge got the one that was left.' },
        { say: 'You\'ll find Sedge in the reading room. Sedge hasn\'t been anywhere else since.' },
        tubeSeen('back'),
      ] : [{ say: S.quests.chit >= 5 ? 'Somebody returned a book today. I\'ve put it where I can see it.' : 'If you\'ve borrowed a book, I know about it. I\'m not cross.', made: true }, askOr([])])],
      shrug: 'I only remember what people have borrowed. So if I don\'t know it, it must still be in.',
      about: {
        squirrel: { made: true, say: ['If it eats a page, I need to know which page. That\'s all. I don\'t judge.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['When you borrow a book, you get a chit back, to say you\'ve got it. We don\'t have fines. You just have me, knowing.'] },
        college: { made: true, say: ['There are eleven thousand, four hundred and six books out on loan. I could tell you who\'s got each one. I go through them on the way home. It\'s a comfort.'] },
        geese: { made: true, say: ['We\'ve got ON GEESE, and that\'s out on loan. We\'ve got ON GEESE, A SECOND OPINION. That\'s out too, to the same person. I hope they\'re all right.'] },
      } },
    { id: 'alby', map: 'mess', x: 12, y: 3, dir: 0, name: 'Alby', faction: 'college',
      look: { size: 'm', skin: '#d8a884', hair: '#8a8078', top: '#6a7a5a', legs: '#4a4a42', apron: true, cut: 'short' },
      talk: [(S, api) => {
        const q = S.quests.pot || 0;
        if (!q) return [
          { say: 'It\'s all right, you can have tea. It\'s a new pot. I have to tell everybody that now. "It\'s a new pot."', made: true, learn: ['tea'] },
          { say: 'Somebody drank out of the old one, the morning the big lad got ill. There was bark in it. There was enough to knock out an elephant.', src: 'Sessions/Session Eleven.md' },
          { say: 'I came in, I saw a dirty pot, and I washed it. That\'s my job. Then they told me what had been in it. So now I\'ve washed away the evidence, and they\'re all looking at me.' },
          { menu: [
            { label: 'Did you do it?', then: [{ say: 'No. Thank you for asking. Nobody else has asked. They\'ve just been very nice to me.' }] },
            { label: 'I\'ll prove where you were that morning.', leave: true, then: [
              { do: () => api.setQuest('pot', 1) },
              { say: 'I sign the porters\' book, in the hall. Those two with the bean bag might\'ve seen me out on the quad. And there\'s that card over my sink. You\'d better read the card.' },
              { say: 'I\'m not asking you to find who did it. I don\'t want to know. Whoever it was, they know where I wash up.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'Leave.', leave: true },
          ] },
        ];
        if (q < 3) return [{ say: q === 2 ? 'You\'ve got all three? Then you want Mr Crome, in the long hall. He does everything by the book.' : 'I keep washing the new teapot. I know it\'s clean.', made: true }, askOr([])];
        if (q === 3) return [
          { say: 'What name did Mr Crome put on the form?', made: true }, { who: '', say: 'You tell him it says "Not known".' },
          { who: '', say: 'Alby puts his cloth down. He\'s been holding it the whole time.' },
          { say: 'Well, that\'s right. Nobody does know.' },
          { say: 'Here\'s two silver. It was for a hat. I don\'t need a hat. Now sit down, and I\'ll make you a cup of tea, and I\'ll drink one first.', mood: 'pleased' },
          { do: () => { api.earn(200); api.setQuest('pot', 4); if (S.health > 0 && S.health < 4) api.heal(1); } },
          { who: '', say: 'He drinks his first, to show you that it\'s safe. Then you have yours. It\'s oolong, and it\'s very good.' },
        ];
        return [{ say: 'Sit where you like. There\'s only you. I\'ll put the kettle on, and I\'ll have the first cup.', made: true }, askOr([])];
      }],
      shrug: 'I just wash the pots.',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['Somebody\'s already put a teacup down on the piano. I\'ve moved it. I\'ll be moving it for the rest of my life.'] : ['Mrs Hallow\'s bought a piano for in here. I\'ve been told I\'m not to wash it.']) },
        squirrel: { made: true, say: ['It can have the crust off this. Mrs Hallow doesn\'t allow animals in the mess, so if she asks, it\'s a hat.'] },
        tea: { src: 'Sessions/Session Eleven.md', say: (S) => (S.quests.pot > 2 ? ['The form says "Not known", so it doesn\'t say me. I\'ve got used to it. It\'s a funny thing to be glad about.'] : ['There\'s a pot of oolong here at eight every morning. There always has been. I don\'t know who it\'s for. I keep thinking about that.']) },
        party: { src: 'Sessions/Session Eleven.md', say: ['The big one, in the leather, drank that tea. I never saw him do it. I only saw the chair. They say he got up again. I\'d like to have told him I\'m sorry.'] },
        college: { made: true, say: ['In term time there are two hundred of them in here, and you can\'t hear yourself think. I moan about it. Then they go home, and I lay the table for two hundred anyway.'] },
      } },
    // ------------------------------------ Abjuration. Penny is canon. The porter and the second-year are made up.
    { id: 'penny', map: 'abjuration', x: 19, y: 4, dir: 0, name: 'Penny', faction: 'college',
      look: { size: 'm', skin: '#f0cfb0', hair: '#6a4030', top: '#5a78b4', legs: '#3a4668', robe: true, cut: 'swept', pens: true },
      talk: [(S, api) => {
        const q = S.quests.damp || 0, met = S.flags['met:penny']; S.flags['met:penny'] = true;
        const hello = met ? [] : [
          { say: 'Hi. I\'m Penny. I\'m a first-year, and this is my second cup of tea, so I can nearly talk.', src: 'NPC Sheets/Penny.md' },
          { who: '', say: 'She has a pen behind each ear, and blue ink on her chin. All the crumpled paper on the floor seems to be hers.' },
        ];
        const more = [
          { label: 'Practise a rune.', if: (S2) => !!S2.flags['rune:light'], then: [practise] },
          ...RUNEJOB,
          { label: 'About that greater rune.', if: (S2) => S2.quests.bigrune === 1 && !!S2.flags['rune:light'], leave: true, then: [(S2) => bigIdea(S2, api)] },
          { label: 'When do we draw the greater rune?', if: (S2) => S2.quests.bigrune === 2, then: [{ say: 'As soon as you like. Go to the smooth stone in the middle of the quad, after dark. I\'ll see you from the window, and come out.', made: true }] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ];
        if (q < 2) return [...hello,
          { say: 'If you want the library, it\'s up the stairs, but it\'s been dark since the night the lights went out. Mr Dunnage is looking after it. He\'s the porter, by the stairs, with the bucket.', made: true, learn: ['darkroom'] },
          { menu: more }];
        if (q === 2) return [...hello,
          { say: 'Did Mr Dunnage tell you that the library\'s damp? It isn\'t damp.', made: true },
          { say: 'One night all the lights went out up there, and there was a lot of banging. In the morning the lamps wouldn\'t light. They still won\'t. Nobody\'s told us what happened.', src: 'Sessions/Session Eight.md', learn: ['darkroom'] },
          { say: 'Our lamps are runes, and a rune works on light. So if a rune won\'t light, there\'s something in the way of it. I don\'t know what. I\'ve only looked from the top stair.', src: 'Lore/Magic System.md', learn: ['runes'] },
          { say: 'I could teach you the rune, and you could go up and try it. You don\'t have to be magic. Runes are so easy.' },
          { menu: [
            { label: 'Teach me the rune for light.', leave: true, then: [
              { say: 'This is the light rune. It starts in the middle, goes round once, and then it leaves. Draw it without lifting your pen.' },
              { rune: { id: 'light', lesson: true }, away: [{ say: 'That\'s all right. Come back when you want to try it. I\'ll be here. I\'m always here.' }],
                pass: (r) => [...rated(r),
                  { say: 'Take this bottle of ink. I\'ve got nine. There\'s a lamp on the landing, at the top of the stairs. Try that one first.' },
                  { do: () => { S.flags['rune:light'] = true; api.give('runeink'); api.setQuest('damp', 3); } },
                  { who: '', say: 'You can draw the light rune now. It\'s in your Bag, with the ink.', fx: 'shimmer' }] },
            ] },
            { label: 'Can anybody do magic like this?', then: [
              { say: 'Yes. The magic\'s in the ink. It isn\'t in you, so it doesn\'t cost you anything. If you copy the shape exactly, it works.', src: 'Lore/Magic System.md' },
              { say: 'What takes years is the flick. That\'s the end of the line, when you let go of it. I couldn\'t do the flick for ages, and then I could, and I don\'t know what changed.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Not today.', leave: true },
          ] }];
        if (q === 4) return [
          { who: '', say: 'You tell Penny that the lamp on the landing is lit, and that its light stops dead at a line of salt in the doorway.' },
          { say: 'Salt? In a line? Does it go all the way across?', made: true },
          { who: '', say: 'You say that there\'s a gap in the middle of it, and a scorch mark in the gap.' },
          { say: 'Then it isn\'t a mess. It\'s a ward. Somebody put that salt down to keep something away from them, and they did it in a hurry.' },
          { say: 'It\'s broken, but it hasn\'t stopped. A broken ward forgets what it\'s for. That one\'s keeping everything out, and our light\'s part of everything.' },
          { say: 'You can\'t sweep it up, because the grains hold on to each other. But if you mend the gap, the line will be whole, and then you can lift it up in one go, like a thread.' },
          { menu: [
            { label: 'Teach me the rune for mending.', leave: true, then: [
              { say: 'This is the mending rune. It\'s a stitch. It goes down through the cloth, back over itself, and out again.' },
              { rune: { id: 'mend', lesson: true }, away: [{ say: 'It does look complicated. It\'s only one line, though. Come back when you want to try it.' }],
                pass: (r) => [...rated(r),
                  { do: () => { S.flags['rune:mend'] = true; api.setQuest('damp', 5); } },
                  { say: 'You can mend all sorts of things with that. People will find out, and then they\'ll bring you teapots.' }] },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Not today.', leave: true },
          ] }];
        if (q === 8) return [
          { who: '', say: S.flags.shroomStay ? 'You tell Penny that the library\'s light again, and that there was a mushroom in it. You tell her that it\'s staying.' : 'You tell Penny that the library\'s light again, and that there was a mushroom in it. You tell her that it\'s gone.' },
          { say: S.flags.shroomStay ? 'Is it nice? I think it sounds nice. You could read under it.' : 'You pulled it up yourself? With your arms?', made: true, mood: 'pleased' },
          { say: 'So now there\'s only the doorway. Everybody\'s going to be a bit frightened of that room. I am. Somebody needed that salt, and now it\'s gone.' },
          { say: 'Salt\'s only good for one night, anyway. If you want a room to stay safe, you have to write it down.', src: 'Lore/Magic System.md' },
          { menu: [
            { label: 'Teach me the rune for a ward.', leave: true, then: [
              { say: 'This is the ward, and it\'s my favourite. It\'s a wall, with somebody inside it. You go all the way round them, and then you shut the door.' },
              { rune: { id: 'ward', lesson: true }, away: [{ say: 'I\'ll leave it out on the desk for you.' }],
                pass: (r) => [...rated(r),
                  { do: () => { S.flags['rune:ward'] = true; api.setQuest('damp', 9); } },
                  { say: 'Draw it in the doorway, where the salt was. It\'ll ask you what you want to keep out. Think about that before you start.' },
                  { say: 'If you\'re ever in a fight, you can draw it on your sleeve. I hope you\'re not ever in a fight.' }] },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Not today.', leave: true },
          ] }];
        const line = {
          3: 'Have you tried the lamp on the landing? It\'s at the top of the stairs. Draw the light rune on the glass.',
          5: 'Draw the mending rune on the salt, where the gap is. When the line\'s whole, it\'ll come up.',
          6: 'It\'s lighter on the stairs already. Go and try one of the lamps in the far room. They\'re all one sentence, so if you light one, the others should follow it.',
          7: 'There\'s a MUSHROOM? You don\'t get one that size by accident. Somebody grew it on purpose. If you mend the floor round it, it\'ll stop where it is. If you don\'t want it, pull it up first, and then mend the floor.',
          9: 'Draw the ward in the doorway of the library, where the salt was.',
          10: 'Is the ward done? I thought it was. I felt it from down here. Tell Mr Dunnage, so that he can stop holding that bucket.',
        }[q] || (S.flags.dampEnd === 'fight' ? 'I looked in the porters\' book. It says FIGHT, with a line under it. I don\'t know why that makes me feel better, but it does.' : 'People have started going up to the library again. I can hear them being quiet.');
        return [...hello, { say: line, made: true }, { menu: more }];
      }],
      shrug: 'I don\'t know about that. I only really know about runes.',
      about: {
        greater: { made: true, say: (S) => (S.flags.greaterDone ? ['I asked the older ones if it was any good. They said that you aren\'t supposed to draw on the lawn. Then they asked me how we did the join.'] : ['Everybody who signs a rune is saying that they\'d have written the same thing. If it isn\'t true, the ink doesn\'t take. I think that\'s lovely.']) },
        ra: { made: true, say: ['He\'s really nice. He asked me what I was drawing, and he waited for the whole answer. The table was on fire, but he did wait.'] },
        lenses: { src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', say: ['Snarfa phoned the sun god, and the sun god came to our writing room. I couldn\'t do the flick, before that week. Then I could. I\'ve still got a bit of the paper.', 'He did fifty-one lenses in a row, and he didn\'t miss once. And there was a party going on the whole time, and the music was his heart.'] },
        snarfa: { made: true, say: ['I take my notes down to the clinic, and read them to Snarfa. He\'s taken my course eleven times. If I get something wrong, I\'m sure his ear twitches.'] },
        squirrel: { made: true, say: ['Oh, it\'s got into the ink. No, don\'t move it. Those are quite good, actually. That one\'s nearly a rune.'] },
        runes: { src: 'NPC Sheets/Penny.md', say: ['I like runes because they\'re pretty. You\'re meant to say that it\'s because they\'re the grammar of the universe. They are that as well.', 'A rune\'s a sort of filter. It lets one thing through, and it keeps everything else out. That\'s all magic is, if you write it down.'] },
        darkroom: { src: 'Sessions/Session Eight.md', say: (S) => (S.flags.stacksLit ? ['The library\'s all right now. I still don\'t know what happened up there that night. I don\'t think anybody who does is going to tell a first-year.'] : ['I was asleep down here, under a blanket, the night that the library went dark. There was a bang, and then some more bangs. Then a lot of squirrels came down the stairs.']) },
        party: { src: 'Sessions/Session Six.md', say: ['I did some runes for them. There\'s a parasol, and a cloak, and both of them keep out anything that would hurt you. It was physical harm they asked for. You have to choose.', 'They left for the forest. I hope the runes hold. I checked them four times.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['This is the calmest room in the College. People come here to calm down before exams. Then they fall asleep, and miss the exams.'] },
        tea: { made: true, say: ['I drink a lot of tea. After what happened to the pot in the mess hall, I make my own.'] },
        moon: { made: true, say: ['The older ones say that a ward holds better in some months than in others. Mine all seem to work about the same. Maybe I haven\'t made one that mattered yet.'] },
      } },
    { id: 'dunnage', map: 'abjuration', x: 14, y: 2, dir: 0, name: 'Mr Dunnage, the porter', faction: 'college',
      look: { size: 'm', skin: '#b98560', hair: '#8f8a86', top: '#3f5566', legs: '#2f3a46', hat: 'cap', hatCol: '#3f5566', cut: 'short', beard: '#8f8a86' },
      talk: [(S, api) => {
        const q = S.quests.damp || 0;
        if (q < 2) return [
          { say: 'Mind the bucket. The library upstairs is closed, because of the damp.', made: true, learn: ['darkroom'] },
          { say: 'I\'ve been a porter for thirty-one years, and it\'s the worst damp I\'ve ever had. You can\'t keep a lamp lit in there. You light it, and it goes straight out.' },
          { menu: [
            { label: 'I\'ll go up and have a look at it.', leave: true, then: [
              { say: 'Will you? I\'d be obliged. I\'ve not been up there myself since it started. It\'s my knees.' },
              { who: '', say: 'There doesn\'t seem to be anything wrong with his knees.' },
              { say: 'Talk to young Penny first. She\'s at the writing desk. She has an idea about the lamps. I\'ve told her that it\'s damp, but she\'s young.' },
              { do: () => api.setQuest('damp', 2) },
            ] },
            { label: 'Damp doesn\'t put lamps out.', then: [
              { say: 'This damp does.' }, { who: '', say: 'He moves the bucket a little to the left. There\'s no water in it.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] }];
        if (q === 10) return [
          { who: '', say: 'You tell Mr Dunnage that the lamps are lit, the floor\'s mended, and there\'s a ward on the door.' },
          { say: 'I\'ll have to write it in the porters\' book. There\'s a heading for the day, and a heading for the place, and then there\'s a heading for what it was. So. What was it?', made: true },
          { menu: [
            { label: '"It was damp."', leave: true, then: [
              { who: '', say: 'He writes DAMP, SEEN TO, and blows on the ink. His shoulders come down about two inches.' },
              { say: 'It\'s a great relief, is damp. There\'s a column for it.' }, ...dampEnd('damp')] },
            { label: '"It was a mushroom."', leave: true, then: [
              { say: 'There isn\'t a column for mushrooms. But a mushroom\'s what damp does when nobody\'s looking, so it can go under damp.' },
              { who: '', say: 'He writes DAMP (MUSHROOM). He looks pleased with the brackets.' }, ...dampEnd('mushroom')] },
            { label: '"There was a fight."', leave: true, then: [
              { who: '', say: 'Mr Dunnage doesn\'t write anything for a while.' },
              { say: 'I know there was. I was at the bottom of the stairs, with this bucket. I heard all of it. Then I went and wrote down "damp".' },
              { say: 'There\'s a column for damp, you see. There\'s never been one for that. Not in thirty-one years.' },
              { who: '', say: 'He lays a ruler down the page, and draws a new line, very straight. He writes FIGHT at the top of it. He leaves the space for who it was empty, because nobody\'s told him.' }, ...dampEnd('fight')] },
          ] }];
        const line = q > 10 ? { damp: 'We\'ve had no more damp. I keep the bucket by me, all the same.', mushroom: 'I\'ve put a second bracket in the book since you were here. It\'s a wonderful thing, a bracket.', fight: 'I went up to the library yesterday, on my own two knees. It\'s a nice room. I\'d forgotten.' }[S.flags.dampEnd]
          : q === 2 ? 'Have you talked to young Penny? She\'s at the writing desk, on the right.' : q >= 8 ? 'There\'s light on the stairs. I haven\'t seen that for a good while.' : 'How is it up there? Is it... is it only the damp?';
        return [{ say: line, made: true }, askOr([])];
      }],
      shrug: 'That isn\'t in the book, so I couldn\'t say.',
      about: {
        lenses: { made: true, say: ['There was a party in here, with a god at it. He melted a hole in my floor, thirty feet deep, and it\'s shaped like an ice-cream cone. There isn\'t a column in the book for that.'] },
        darkroom: { made: true, say: (S) => (S.flags.dampEnd === 'fight' ? ['It\'s written down as a fight now. There\'s nobody\'s name against it. If somebody ever tells me, I\'ve left room.'] : S.quests.damp > 10 ? ['The library\'s open again. You can go up and use it.'] : ['It\'s damp. It came on very suddenly, one night. It was quite a loud sort of damp.']) },
        college: { made: true, say: ['There are twelve porters. We carry things in, and we carry things out, and we write it all in the book. The wizards do the rest.'] },
        party: { src: 'Sessions/Session Eight.md', say: ['That lot with the squirrels were up in the library a good deal. One of them reads like other people eat. I used to take her a sandwich.'] },
        runes: { made: true, say: ['I don\'t hold with runes on stairs. You can\'t mop them.'] },
      } },
    { id: 'bettina', map: 'abjuration', x: 19, y: 7, dir: 0, name: 'Bettina Frisk', faction: 'college',
      look: { size: 'm', skin: '#8a5a3c', hair: '#241a1e', top: '#6a4a8c', legs: '#3a2c50', robe: true, cut: 'long' },
      talk: meet('bettina', [
        { say: 'Please don\'t bump the table. I\'m doing spirals.', made: true },
        { who: '', say: 'She\'s drawn the same spiral about two hundred times. Each of them is very slightly different, and she\'s annoyed with all of them.' },
        { say: 'There are five of us second-years who practise spirals together at night. We\'re always a bit out of step. I\'m getting ahead, so that they\'ll all be out of step with ME.', src: 'Sessions/Session Six.md' },
      ], (S) => [{ say: S.flags.stacksLit ? 'The library\'s lit again! I\'ve had a book due back up there since the night it went dark. I\'d been hoping it would stay shut until I\'d finished it.' : 'I\'m on spiral two hundred and eleven. It\'s leaning.', made: true }]),
      shrug: 'Can I tell you at the end of this spiral?',
      about: {
        lenses: { made: true, say: ['I was at that party. The bass line was so good that I asked who was playing. It was his HEART. I haven\'t been able to enjoy a drum since.'] },
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['You can hear the mess hall piano from here, if the wind\'s right. It\'s very good for spirals. It goes round and round.'] : ['Mrs Hallow says there\'s going to be a piano in the mess hall. I hope whoever plays it can keep in step. We can\'t.']) },
        runes: { src: 'Lore/Magic System.md', say: ['Go slowly round the bends, and fast at the end. That\'s all there is to it. It takes about nine years.'] },
        darkroom: { made: true, say: (S) => (S.flags.stacksLit ? ['The library\'s open, and there\'s a proper ward on the door. It\'s not one of ours. It\'s a bit wobbly, but it means it.'] : ['The five of us were down here, doing spirals, when the library went dark. We all drew a straight line at the same moment. It\'s the only time we\'ve ever been in step.']) },
        college: { made: true, say: ['First-years sleep on the couch. Second-years sleep on the table. In third year you get a chair.'] },
      } },
    { id: 'hallow', map: 'mess', x: 16, y: 3, dir: 2, name: 'Mrs Hallow, the cook', faction: 'college',
      look: { size: 'm', skin: '#a8714e', hair: '#2f2430', top: '#e0d8c8', legs: '#5a5a6a', apron: true, cut: 'bun' },
      talk: meet('hallow', [
        { say: 'You\'ll have a piece of shortbread. I wasn\'t asking.', made: true },
        { say: 'I start baking at six, and I leave at seven. In between, there\'s butter.' },
      ], { say: 'You\'re back. Then you\'ll have another piece.' }),
      shrug: 'If it isn\'t in my kitchen, it isn\'t my business.',
      about: {
        lenses: { made: true, say: ['They had a god in for a party, and nobody told the kitchen. Four hundred biscuits, I could have done. He\'d have had to make do with crisps.'] },
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['Six people have played it since it came. It was the same song every time, and not one of them could tell me who taught it to them.', 'I\'d know, if they asked me.'] : ['I\'ve bought a piano, from Minnie Crotchet on the Red Line. She\'s in the yard by the Well. It\'s paid for, and all I need now is somebody to carry it here.']) },
        dragon: { made: true, say: ['Somebody from Transmutation comes for one piece of shortbread, every evening. She says it\'s for a friend. She doesn\'t say which friend. I give her a corner piece.'] },
        tea: { made: true, say: ['I made the shortbread that morning, not the tea. The shortbread was fine. I\'ve told that to four people with notebooks.', 'Alby cries in the pantry. He thinks I think it\'s onions.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['There are six deans in this College, and not one of them\'s ever brought a plate back.'] },
        bill: { made: true, say: ['The meat for the high table used to come from Bill\'s, over the river. Then the bridge went, and we had parsnips. Nobody up there\'s worked out why.'] },
      } },
  ];

  const crateSeen = (key) => ({ do: (S, api) => { S.flags['crate:' + key] = true; if (S.flags['crate:lid'] && S.flags['crate:bowl']) api.reach('dragon', 2); if (S.flags['crate:his'] && S.flags['crate:hers']) api.reach('dragon', 3); } });
  const BOUTS = [
    ['ember', 'The hot one.', 'It\'s fire, but it\'s only small. Don\'t leave it alone, darling. Hit it every turn, because it grows whenever you don\'t.', 'The fire goes out, crossly. There\'s a smell of toast.'],
    ['puddle', 'The wet one.', 'It\'s water. Don\'t bother throwing things, they go straight through. You\'ll have to go right up to it, darling.', 'It lies down, and turns into a puddle, and stays one.'],
    ['pebble', 'The heavy one.', 'It\'s stone, so it\'s slow and it\'s hard. You have plenty of time with this one. Every time you hurt it, it cracks, and the next hit\'s easier.', 'It falls down in several places at once.'],
    ['draught', 'The windy one.', 'It\'s air. Whenever it attacks, it blows you somewhere else. Tie your hat on, darling. Tie yourself on, if you can.', 'A door shuts, a long way off, and the wind stops.'],
  ];
  const boutsWon = (S) => BOUTS.filter(([id]) => S.flags['bout:' + id]).length;
  /** After the mixed one: `r` is { over, others, stood }, from the engine. */
  const mixedFight = { bout: (S, api, r) => {
    if (r.over === 'full') return [{ who: 'Fillibus', say: 'There are four people in the circle already, darling. A fifth would just be scenery. Wait for the next one.', made: true }];
    if (!r.over) return [];
    if (r.over === 'left') return [{ who: 'Fillibus', say: 'Leaving early? Quite right, darling. I leave everything early.', made: true }];
    if (r.over === 'lost') return [{ who: '', say: 'The fight has gone on without you. You\'re standing at the edge of the circle.', made: true }];
    if (r.over === 'lose') return [
      { do: () => { api.carriedOut('clinic', 5, 6, 3); api.heal(4); } },
      { who: 'Tim Aboul', say: r.stood ? 'Fillibus sent a note with you. It says "all four of them, darling". Sir Jasper carried you up here, and then went back for his arm.' : 'Fillibus sent one note for all of you. It says "all four of them, darling". I\'ve run out of chairs.', made: true },
      { who: '', say: 'He waves a hand over you, and you\'re more or less as good as new. He puts one bandage on you anyway. It seems to make him feel better.' },
    ];
    const box = [
      { who: '', say: 'Sir Jasper opens his breastplate. There\'s a first-aid box inside, where other people keep their ribs. He bandages everybody who needs it.', made: true },
      { do: () => api.heal(4) },
    ];
    if (r.over === 'time') return [...box, { who: 'Fillibus', say: 'Twenty rounds, darling! I had to stop it. The elementals were starting to enjoy themselves. Come back and try again.', made: true }];
    const first = !S.flags['bout:mixed'];
    return [...box,
      { do: () => { S.flags['bout:mixed'] = true; api.earn(first ? 400 : 50); } },
      ...(first ? [
        { who: 'Fillibus', say: 'You beat all four at once! I didn\'t think that could be done. I only made it to see what would happen.', made: true, mood: 'pleased' },
        { who: 'Fillibus', say: 'Here\'s four silver, and here\'s a rosette. It\'s from a dog show, darling, but the dog was very good.', made: true },
        { do: () => { api.give('rosette'); api.shift('college', 1, 'You beat Fillibus\'s mixed elemental.'); } },
        ...(r.stood ? [{ who: 'Sir Jasper Montgomery', say: 'It was an honour to stand beside you. I have not been useful since the last inventory.', made: true }] : []),
      ] : [{ who: 'Fillibus', say: 'You beat the mixed one again! It\'ll sulk in four different ways tonight. Here\'s fifty copper, darling.', made: true, mood: 'pleased' }]),
    ];
  } };
  /** After the Feast Week table: `r` is { full, sent, best }. `best` is the highest plate you were there for. */
  const tableGame = { table: (S, api, r) => {
    if (r.full) return [{ who: '', say: 'Every chair at the table is taken. Somebody hands you a sausage, so that you don\'t feel left out.', made: true }];
    const out = [];
    if (r.sent && !S.flags.feastSent) out.push(
      { do: () => { S.flags.feastSent = true; api.shift('families', 1, 'You helped to send a plate to a neighbour in Feast Week.'); } },
      { who: 'An old woman at the table', say: 'You sent a plate to somebody you\'ve never met. That\'s the whole of Feast Week, that is. The rest is only gravy.', made: true });
    if (r.best >= 20 && !S.flags.feastSpoon) out.push(
      { do: () => { S.flags.feastSpoon = true; api.give('feastspoon'); } },
      { who: 'An old woman at the table', say: `That plate was ${r.best} inches high! Here, have my spoon. Nobody's writing it down, so nobody can ask for it back.`, made: true });
    return out.length ? out : [{ who: '', say: 'You get up. Somebody sits down in your place at once.', made: true }];
  } };
  const boutMenu = () => ({ menu: [
    { label: 'All four at once. (For two or more. 4 silver the first time)', leave: true, then: [
      { say: 'I put all four of them in one cage, darling. It\'s bigger on the inside, so I thought they\'d have room. When I opened it, there was only one of them, and it was cross.', made: true },
      { say: 'It\'s too much for one person. If you haven\'t brought anybody, you can have Sir Jasper.' },
      { who: 'Sir Jasper Montgomery', say: 'I would be glad to be of use. It is not on my list, but I shall add it.', made: true },
      mixedFight,
    ] },
    ...BOUTS.map(([id, label, warn, after]) => ({ label, leave: true, then: [
      { say: warn, made: true },
      { who: '', say: 'He draws a circle on the floor without looking at it. Something stands up inside.' },
      { battle: id, win: [
        { who: '', say: after, made: true },
        { do: (S, api) => { const first = !S.flags['bout:' + id]; S.flags['bout:' + id] = true; api.earn(first ? 200 : 50); } },
        (S) => (S.quests.bouts === 1 && boutsWon(S) === 4 ? [
          { say: 'All four! And you\'re still the same shape! I had a second-year student who wasn\'t.', made: true, mood: 'pleased' },
          { say: 'Here\'s four silver. It\'s from the examination budget. I\'ve decided you were an examination.' },
          { do: (S2, api) => { api.earn(400); api.setQuest('bouts', 2); api.shift('college', 1, 'You beat all four of Fillibus\'s elementals.'); } },
        ] : [{ say: S.quests.bouts > 1 ? 'Oh, it does enjoy fighting you. Here\'s fifty copper, for old times\' sake.' : ['', 'That\'s one of the four. It didn\'t even mind. They\'re not people, darling, they don\'t hold it against you.', 'That\'s two. Look at you. You\'re hardly singed.', 'That\'s three. There\'s one you\'ve been avoiding, darling, and it knows.', ''][boutsWon(S)] || 'Come back for another whenever you like.', made: true }]),
      ], lose: [
        { do: (S, api) => { api.carriedOut('clinic', 5, 6, 3); api.heal(4); } },
        { who: 'Tim Aboul', say: 'You\'ve been in Conjuration, I take it. Fillibus always sends a note with them. This one says "sorry, darling", and he\'s drawn a face on it.', made: true },
        { who: '', say: 'He waves a hand over you, and you\'re more or less as good as new. He puts one bandage on you anyway. It seems to make him feel better.' },
      ] },
    ] })),
    { label: 'Not just now.', leave: true },
  ] });
  college.push(
    { id: 'tim', map: 'clinic', x: 5, y: 5, dir: 0, name: 'Tim Aboul', faction: 'college',
      look: { size: 'm', skin: '#e8b896', hair: '#e8b896', top: '#5f8a80', legs: '#4c5a66', coat: true, specs: true, beard: '#f4f2ee', cut: 'bald' },
      talk: [(S, api) => {
        const met = S.flags['met:tim'], today = Math.floor(S.clock / 24);
        const mend = S.health > 0 ? [{ label: 'Can you heal me? (Free, once a day)', leave: true, then: S.flags.timDay === today ? [{ say: 'Twice in one day? No. That isn\'t a treatment, that\'s a habit. Go and sleep on it.', made: true }] : [
          { who: '', say: 'He looks at where you\'re hurt, and waves a hand over it, the way you\'d wave to somebody across a street.', src: 'Lore/The College of Mages.md#places-inside' },
          { do: () => { S.flags.timDay = today; api.heal(4); } },
          { say: 'There. If it comes back, so should you.', made: true },
        ] }] : [];
        return [
          { do: () => { S.flags['met:tim'] = true; } },
          ...(met ? [{ say: 'Keep your voice down, if you would. And sit down, if you\'re going to fall over.', made: true }] : [
            { say: 'We do bumps and bruises on this floor. Surgery\'s up the stairs, which I\'ve always thought was unkind.', src: 'Lore/Places/Restoration.md' },
            { say: 'Please be quiet. I\'ve got somebody asleep.', src: 'NPC Sheets/Tim Aboul.md' },
          ]),
          askOr(mend),
        ];
      }],
      shrug: 'I couldn\'t say. I only know what\'s wrong with people. It\'s quite enough.',
      about: {
        snarfa: { src: 'Sessions/Session Eleven.md', say: ['Snarfa\'s behind the curtain, in the far corner. He\'s stable, and he isn\'t waking up. Do go in and sit with him. I think it helps, and I can\'t prove it.'] },
        dean: { made: true, say: ['The Dean\'s at the very top of the stairs. He\'s kind, he\'s honest, and I never send him to talk to a patient.'] },
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['We\'re Restoration. We mend bodies. If there\'s something wrong with your karma, we can\'t help. We\'re humans, you see.', 'People are very disappointed about the karma. You can see it in their shoulders. I can do something about shoulders.'] },
        tea: { src: 'Sessions/Session Eleven.md', say: ['The tea was full of sleeping-willow bark. It would\'ve knocked out an elephant, and it knocked out one man for a morning. I\'d like to write that up. I\'ve been asked not to.'] },
        sky: { made: true, say: ['The night the sky went white, I had forty people in here with sunburn. In December. At night.'] },
        moon: { src: 'NPC Sheets/Tim Aboul.md', say: ['I\'ve had one patient who was hurt by whatever happened with the Moon. You couldn\'t have walked up to the thing that did it. That\'s all I can say, and it\'s all I know.'] },
        party: { src: 'NPC Sheets/Tim Aboul.md', say: ['I gave one of that party something to help them sleep. I hope they\'re using it. I don\'t think they are.'] },
        elementals: { made: true, say: ['Elementals send me burns, chills and bruises. And one young man who was just very, very windswept. We put him in the corner till it stopped.'] },
      } },
    { id: 'dartha', map: 'study', x: 10, y: 9, dir: 0, name: 'Dartha', faction: 'college',
      look: { size: 's', skin: '#d8b8d8', hair: '#7fc48a', top: '#c8587a', legs: '#8a3a5a', wings: true, ears: true, cut: 'leafy', codex: 'Dartha' },
      talk: [(S) => {
        if (S.flags.darthaOk) return [{ say: 'The Dean\'s door is open. That means you can go in. I don\'t know how to make it any plainer.', made: true }, askOr([])];
        const met = S.flags['met:dartha']; S.flags['met:dartha'] = true;
        const shut = { menu: [
          { label: 'I was wondering whether it might possibly be a good time to...', then: [{ say: 'You ran out of breath before you got to the point. Start at the end next time.' }] },
          { label: 'What a lovely desk you have.', then: [{ say: 'Yes, it is. Nobody climbs all those stairs to say so. What do you want?' }] },
          { label: 'I want to talk to the Dean.', leave: true, then: [{ say: 'Good. You wanted a thing, and you said it. Most people take a quarter of an hour.' }, { do: (S2) => { S2.flags.darthaOk = true; }, fx: 'door' }, { say: 'Go in. He\'s reading. If he tells you that you\'re going to die, he means it kindly.' }] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] };
        return [met ? { say: 'You\'re back. What do you want?', made: true } : { say: 'I\'m Dartha. I sit here, and the Dean sits in there. You\'re not on the list, because I threw the list away. What do you want?', src: 'NPC Sheets/Dartha.md', learn: ['dean'] }, shut];
      }],
      shrug: 'I don\'t know. There. That\'s how you say it.',
      about: {
        dean: { src: 'NPC Sheets/Dean Alistair.md', say: ['His name is Dean, and he\'s the Dean, so he\'s Dean Dean. People laugh. Then they go quiet, because he\'s old and he\'s nice. Then they come out and laugh again.'] },
        college: { made: true, say: ['There are a great many clever people in this College. I\'ve asked all of them what they want, and nine of them knew.'] },
        snarfa: { made: true, say: ['Snarfa\'s asleep at the bottom of these stairs. He may wake up, and he may not. I say that because everybody else down there says "Well..."'] },
        party: { made: true, say: ['One of that party works for us. She came up these stairs, she said what she wanted, and she got it. That\'s how it\'s meant to go.'] },
      } },
    { id: 'alistair', map: 'study', x: 10, y: 3, dir: 0, name: 'Dean Alistair', faction: 'college',
      look: { size: 'm', skin: '#f0d4bc', hair: '#eceaf0', top: '#e6e4ee', legs: '#d8d6e4', robe: true, ears: true, cut: 'long', beard: '#f2f0f4', hat: 'pointed', hatCol: '#dcdaf0', codex: 'Dean Alistair' },
      talk: [(S, api) => {
        const met = S.flags['met:alistair'], day = Math.floor(S.clock / 24); S.flags['met:alistair'] = true;
        return [
          ...(met ? [{ say: 'Come in, come in. Move a book, and sit down.', made: true }] : [
            { who: '', say: 'A very old elf looks up from a book. He leaves one finger on the page, so that he can find his place again.', src: 'NPC Sheets/Dean Alistair.md' },
            { say: 'My name\'s Dean, and I\'m also the Dean. My mother had a great deal of faith in me. What can I do for you?', made: true },
          ]),
          askOr([
            { label: 'Is it true that you tell people they\'re going to die?', then: [{ say: 'I\'m afraid it is. I told somebody so in the autumn, on the day that I hired her. I said that whatever I did, she was very likely to die of it. I was sorry then, and I\'m sorry now, and she\'s been marvellous.', src: 'NPC Sheets/Dean Alistair.md' }, { say: 'It\'s true of everybody, you know. I only mention it when I think that somebody would rather be told.', made: true }] },
            { label: 'What are you reading?', then: [{ say: 'The same book that I was reading last winter. By the time I get to the end of it, I\'ve forgotten the beginning. It\'s saved me a fortune.', made: true }] },
            { label: 'I\'ve had a bad day.', if: () => S.flags.deanDay !== day, then: [
              { say: 'Then I\'m glad you came up. I\'m a great deal older than you, and I\'ve had some very bad days. I can\'t remember a single one of them properly. I remember who I had tea with afterwards.', made: true },
              { who: '', say: 'He pours you a cup of tea. It\'s gone cold. Neither of you mentions it, and you do feel better.', made: true }, { do: () => { S.flags.deanDay = day; api.token('You had tea with Dean Alistair.'); } },
            ] },
          ]),
        ];
      }],
      shrug: 'Do you know, I haven\'t the least idea. Isn\'t that nice, at my age?',
      about: {
        college: { src: 'Lore/The College of Mages.md', say: ['There are six deans, one for each school, and nobody above us. The others voted for me to be the one who talks to the City. I think it was because I was asleep.'] },
        snarfa: { made: true, say: ['Snarfa\'s been a student here for fifty years. He writes to me each autumn, to ask for one more, and I sign it. I\'d very much like to be asked again.'] },
        tea: { made: true, say: ['Somebody put a poison in a teapot in my College, and I don\'t know who it was, or who it was meant for. I still drink the tea. At my age, one has to choose what to be afraid of.'] },
        party: { src: 'NPC Sheets/Dean Alistair.md', say: ['I sent somebody after those travellers, because I\'d heard that they had one of the College\'s runes. I didn\'t know very much about it. I ought to have said so.'] },
        dean: { made: true, say: ['Please don\'t ask people about me. They\'ll be polite, and then you won\'t have learned anything.'] },
      } },
    { id: 'jimmy', map: 'bedside', x: 7, y: 4, dir: 2, name: 'Jimmy', faction: null,
      look: { size: 's', skin: '#efc09a', hair: '#5a3426', top: '#c8323e', legs: '#2f2a3a', cut: 'tuft', hold: 'guitar' },
      talk: [(S, api) => {
        const met = S.flags['met:jimmy'], day = Math.floor(S.clock / 24); S.flags['met:jimmy'] = true;
        const tune = { label: S.flags.pianoDone ? 'Hum Minnie Crotchet\'s song, and see if he joins in.' : 'Hum something, and see if he joins in.', if: () => !S.flags.jimmyPlayed && S.flags.humDay !== day, leave: true, then: [
          { check: { stat: 'cha', dc: S.flags.pianoDone ? 4 : 6, label: 'Hum in tune', planned: true }, pass: [
            { who: '', say: 'Jimmy listens to you, with his head on one side. Then his left hand moves by itself, and he\'s playing.', made: true },
            { do: () => { S.flags.jimmyPlayed = true; api.song(88, 'pluck'); } },
            { who: '', say: 'He plays the whole song, very quietly. The smoke over the bed stops making runes. It makes a longboard, and then a small wave for it to ride on.', made: true },
            { say: 'Did you see that? He heard me! He\'s asleep, and he HEARD me!', mood: 'pleased' }, { do: () => api.token('Jimmy played for Snarfa.') },
          ], fail: [{ do: () => { S.flags.humDay = day; } }, { say: 'That\'s flat. And it\'s in two keys. Snarfa would like that, but I can\'t play along with it. Try me again tomorrow.', made: true }] },
        ] };
        return [met ? { say: S.flags.jimmyPlayed ? 'I play to him every morning now. He hasn\'t woken up. But his ears go.' : 'He\'s the same as he was. So am I.', made: true } : { say: 'I\'m Jimmy. I play the guitar in Snarfa\'s band. I\'m not playing it now. I\'m only holding it, so that it\'s here if he wants it.', src: 'NPC Sheets/Jimmy.md', learn: ['snarfa'] }, askOr([tune])];
      }],
      shrug: 'I don\'t know. I\'m twelve.',
      about: {
        snarfa: { src: 'Player Materials/People You\'ve Met.md#jimmy', say: ['He was passing through our town, and he heard me play. He didn\'t ask how old I was. He asked if I had any other songs. So now I\'m in a band with him, and a goblin, and a drow.'] },
        moon: { made: true, say: ['When I come in, people stop talking about the Moon. So I know that it\'s something to do with the Moon. Nobody\'ll tell me any more than that.'] },
        college: { made: true, say: ['We played on the lawn here, and the grass danced. I didn\'t know that grass could do that. The people who cut it were furious.'] },
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['I\'ve tried the piano in the mess hall. I like the keys that don\'t work best. You can put anything you want in there.'] : ['A piano? In the mess hall? Snarfa\'ll go mad. He\'s always wanted to ride one down some stairs.']) },
      } },
    { id: 'jeremy', map: 'reading', x: 12, y: 3, dir: 0, name: 'Jeremy', faction: 'college',
      look: { size: 'm', skin: '#e2b08c', hair: '#5c4636', top: '#6d5a48', legs: '#4a3f38', cut: 'swept', codex: 'Jeremy' },
      talk: [(S) => {
        const met = S.flags['met:jeremy']; S.flags['met:jeremy'] = true;
        return [
          ...(met ? [{ say: S.flags.jeremyOk ? 'Oh, it\'s you. You may stand there, if you don\'t touch the shelf.' : 'It\'s you again. I\'d hoped that it was a draught.', made: true }] : [
            { say: 'No.', made: true }, { who: '', say: 'You haven\'t asked him anything yet.' },
            { say: 'The answer\'s nearly always no, so I like to get it over with. I\'m Jeremy. I\'m a librarian. I look after the books, and people come in and look at them.', src: 'NPC Sheets/Jeremy.md' },
          ]),
          askOr([
            { label: 'Ask him for a book.', then: [{ say: 'Ask Ottoline, at the desk. She enjoys visitors. We\'ve tried to talk to her about it.', made: true }] },
            { label: 'Be rude back.', if: () => !S.flags.jeremyOk, then: [{ who: '', say: 'You tell Jeremy that you\'ve met friendlier toadstools, and that they were better read.', made: true }, { say: 'Hm. "Better read". That\'s not bad. People usually just go red. You may come back.', mood: 'pleased' }, { do: (S2) => { S2.flags.jeremyOk = true; } }] },
          ]),
        ];
      }],
      shrug: 'If you want to know that, there\'s a building full of books. You\'re standing in it.',
      about: {
        figures: { made: true, say: ['That tall one\'s been in here for weeks, pretending to be a student. She\'s quiet, she\'s careful, and she puts the books back. No student\'s ever done that.'] },
        chits: { src: 'Sessions/Session Seven.md', say: ['Somebody in the College sent me a chit that was so badly worded, I had to sit down. I wrote back and told her so. It\'s the only thing I\'ve enjoyed writing all year.'] },
        redline: { made: true, say: ['The map says that the Red Line\'s "of no interest". I didn\'t write that. When I\'m rude about somebody, I sign it.'] },
        snarfa: { made: true, say: (S) => (S.flags['book:waves'] ? ['Snarfa took a book out of this library before I was born. I know where it is now, so I\'ve nothing left to be cross with him about. I\'d like him to wake up, so that he can give me something.'] : ['Snarfa took a book out of this library before I was born, and he says that he\'s nearly finished it. I want him to wake up. I want that book.']) },
        darkroom: { made: true, say: (S) => (S.flags.stacksLit ? ['The Abjuration library\'s lit again, I hear. So now people can go in there and move things. Thank you very much.'] : ['The Abjuration library\'s been dark for weeks. Nobody\'s borrowed a thing. It\'s the best-kept library in the College.']) },
        college: { made: true, say: ['The semester\'s over, and the students have all gone home. If you listen, you can hear the books relaxing.'] },
      } },
    { id: 'brow', map: 'clinic', x: 9, y: 7, dir: 2, name: 'Student with no eyebrows', faction: 'college',
      look: { size: 'm', skin: '#e09a80', hair: '#4a3a30', top: '#b8543a', legs: '#b8543a', robe: true, cut: 'tuft', nobrows: true },
      talk: meet('brow', [
        { say: 'I\'m fine. This is what my face looks like now.', made: true },
        { say: 'It was only a very small fire elemental. I left it alone for a minute, to go and get a sandwich.' },
      ], { say: 'I\'m drawing my eyebrows back on tomorrow. I haven\'t decided how I feel yet.' }),
      shrug: 'I know I look surprised. I\'m not. I just don\'t know.',
      about: {
        elementals: { made: true, say: ['The hot one gets bigger if you don\'t keep hitting it. You have to go right up to the wet one. The heavy one cracks. And I don\'t remember the windy one. I just remember being at the far end of the room.'] },
        college: { made: true, say: ['They say Evocation\'s all about feeling things. Well, I felt that.'] },
      } },
    { id: 'eustace', map: 'labs', x: 8, y: 7, dir: 1, name: 'Eustace', faction: 'college',
      look: { size: 's', skin: '#e8b08a', hair: '#d8743a', top: '#7a5a3a', legs: '#4a4038', coat: true, beard: '#d8743a', cut: 'tuft' },
      talk: [(S, api) => {
        const q = S.quests.dragon || 0, met = S.flags['met:eustace'];
        const hello = met ? [] : [{ who: '', say: 'A gnome takes hold of your face by both cheeks and turns it to the light. He looks pleased with it, and lets go.', src: 'NPC Sheets/Eustace.md' }];
        const seen = { do: () => { S.flags['met:eustace'] = true; } };
        if (!q) return [seen, ...hello,
          { say: 'You\'ve got eyes! Good! They won\'t help! There\'s a dragon in that crate, and it\'s invisible!', src: 'Sessions/Side Session - Alistrassa and the light elemental.md', learn: ['dragon'] },
          { who: 'Muriel', say: 'There\'s nothing in that crate.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
          { say: 'It LOOKS like there\'s nothing in it! What did I just say it was?', made: true },
          { menu: [
            { label: 'I\'ll take a look at your crate.', leave: true, then: [{ do: () => api.setQuest('dragon', 1) }, { say: 'Go all the way round it! And don\'t lean on it! It doesn\'t like being leaned on!' }, { who: 'Muriel', say: 'It doesn\'t mind. It\'s a crate.' }] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] }];
        if (q === 1) return [seen, ...hello, { say: 'Well? Have you been all the way round the crate? What\'s the dragon doing?', made: true }, askOr([])];
        if (q === 2 && !S.flags['crate:his']) return [seen, ...hello,
          { say: 'What about the lid?', made: true },
          { who: '', say: 'You say that there\'s dust on the seal, so nobody can ever have opened the crate.' },
          { who: '', say: 'He looks over at Muriel. Then he pulls you down by the sleeve until you\'re his height.' },
          { say: 'I\'ve wanted a dragon for twenty years. You can\'t make one. You can only be sent one. And there it was on the doorstep, with my name on it.' },
          { say: 'If I open it and it\'s empty, then I never had a dragon. While it\'s shut, I\'ve got one.' },
          crateSeen('his'), { say: 'Don\'t tell Muriel.' }];
        if (q === 3) return [
          { who: '', say: 'They\'re both looking at you. For all you know, the crate is too.' },
          { menu: [
            { label: '"There\'s a dragon in it."', leave: true, then: [
              { do: () => { S.flags.dragonIs = 'full'; } },
              { say: 'HA!', mood: 'pleased' }, { who: 'Muriel', say: 'Well. If there\'s a dragon in there, somebody ought to be feeding it.', made: true },
              { who: '', say: 'She says it a little too fast. She\'s got a saucer out of her pocket before he\'s finished dancing.' },
            ] },
            { label: '"The crate\'s empty."', leave: true, then: [
              { do: () => { S.flags.dragonIs = 'empty'; } },
              { who: 'Muriel', say: 'Thank you.', made: true }, { who: '', say: 'Nobody says anything for a while. Then all three of you look at the bowl by the crate. There\'s less water in it than there was.' },
              { who: 'Muriel', say: 'That\'s just evaporation.' }, { say: 'It\'s a very THIRSTY evaporation!', mood: 'pleased' },
              { who: '', say: 'Muriel fills the bowl up again. Neither of them says a word about it.' },
            ] },
            { label: '"Tell each other what you told me."', leave: true, then: [
              { do: () => { S.flags.dragonIs = 'told'; } },
              { who: '', say: 'It takes them a minute. Eustace tells the floor that he\'s never dared to open the lid. Muriel tells the ceiling that she\'s been leaving out food and water.' },
              { say: 'You FED it?', mood: 'pleased' }, { who: 'Muriel', say: 'Only in case there was something in there.', made: true },
              { who: '', say: 'He takes hold of both her cheeks. She lets him.' },
            ] },
          ] },
          { do: () => { api.earn(400); api.setQuest('dragon', 4); api.shift('college', 1, 'You settled the argument about the dragon crate.'); } },
          { who: '', say: 'They give you two silver each, for opposite reasons. As you leave, something moves in the straw. It\'s probably just the straw.' },
        ];
        return [seen, ...hello, { say: q === 2 ? 'I\'ve said what I\'ve said about the lid! Go and talk to Muriel! Don\'t tell her what I told you!' : ({ full: 'The dragon\'s had shortbread! It\'s had TWO pieces!', empty: 'We\'re not talking about the dragon! It\'s going very well!', told: 'Muriel feeds the dragon in the mornings. I do the nights. It\'s never been so quiet in there. That\'s how you know it\'s happy!' })[S.flags.dragonIs], made: true }, askOr([])];
      }],
      shrug: 'I could build you something that knows! Give me a week!',
      about: {
        lenses: { made: true, say: ['Paper! Then ink! Then glass! And the light goes through ALL of it! Muriel said that it couldn\'t work, because something has to be conserved! What was conserved was MY ENTHUSIASM!'] },
        figures: { made: true, say: ['Numbers that change by themselves? Everybody says it\'s Transmutation! It isn\'t us! When WE change something, there\'s a smell!'] },
        dragon: { made: true, say: (S) => (S.quests.dragon > 3 ? ['The dragon\'s doing very well! Look at it! No, you can\'t! That\'s how well!'] : ['Put your hand on the side of the crate, first thing in the morning. It\'s warm! Muriel says that\'s the furnace. But it\'s the side AWAY from the furnace!']) },
        trains: { src: 'Lore/Places/Transmutation.md', say: ['We helped build the railway! Us! In here! There\'s a bend in one of the lines where I sneezed!'] },
        college: { made: true, say: ['The other schools sit and think about things. We\'ve got a tool shop!'] },
        elementals: { made: true, say: ['Conjuration brings the elementals here, and we make the cages! Nobody ever asks which is harder!'] },
        sky: { src: 'Lore/The College of Mages.md', say: ['There was a hole in the lawn, all the way down to the dungeons! We poured sand in, and it had turned to stone before it got to the bottom! And nobody\'s even said it\'s a nice bit of stone!'] },
      } },
    { id: 'muriel', map: 'labs', x: 11, y: 7, dir: 2, name: 'Muriel', faction: 'college',
      look: { size: 'm', skin: '#dcc4b8', hair: '#4a5a7a', top: '#5a4a7a', legs: '#4a4060', coat: true, ears: true, specs: true, cut: 'bun' },
      talk: [(S) => {
        const q = S.quests.dragon || 0;
        if (q === 2 && !S.flags['crate:hers']) return [
          { say: 'What bowl?', made: true },
          { who: '', say: 'You both look at the bowl.' },
          { say: 'It\'s for a cat.' }, { who: '', say: 'You ask if there is a cat.' }, { say: 'No.' },
          { say: 'I\'ve thought it through, and that crate\'s certainly empty. Then I go home, and I lie there, and I think: but what if it hasn\'t had any water?' },
          { say: 'It\'s only a saucer of water and a piece of shortbread. If I\'m wrong, it hasn\'t cost anything.' },
          crateSeen('hers'), { say: 'Please don\'t tell Eustace. He\'d be unbearable.' },
        ];
        if (q > 3) return [{ say: ({ full: 'Somebody had to take responsibility for feeding the dragon. I mean, for the crate.', empty: 'The crate\'s empty. It gets thirsty, and it\'s empty.', told: 'I do the dragon\'s breakfast: a saucer of water and a piece of shortbread. I\'ve started saying good morning to the crate. Only to be polite.' })[S.flags.dragonIs], made: true }, askOr([])];
        if (S.flags['met:muriel']) return [{ say: q === 1 ? 'Go round the crate as often as you like. It\'ll be just as empty from the back.' : q === 2 ? 'Have you asked Eustace about the lid? He goes a very odd colour.' : q === 3 ? 'Well, tell Eustace what you think is in it. Tell us both. He\'s holding his breath.' : 'Eustace isn\'t wrong very often. He\'s just very loud when he is.', made: true }, askOr([])];
        return [
          { do: (S2) => { S2.flags['met:muriel'] = true; } },
          { say: 'Eustace will tell you there\'s a dragon in that crate. There isn\'t. He\'s still the best transmuter here, and I check his sums.', src: 'NPC Sheets/Muriel.md', learn: ['dragon'] }, askOr([]),
        ];
      }],
      shrug: 'I\'d want to measure it first.',
      about: {
        lenses: { made: true, say: ['We made the ink for the lenses. It passes light on without keeping any. Eustace says that he invented it. I have the notebooks.'] },
        dragon: { made: true, say: (S) => (S.quests.dragon > 3 ? ['We\'ve agreed on the dragon\'s feeding times. We haven\'t agreed on whether there\'s a dragon.'] : ['Eustace says an invisible dragon and no dragon weigh the same, if the dragon\'s flying. He was so pleased when he thought of that.']) },
        college: { src: 'Lore/The College of Mages.md', say: ['It\'s quiet here at the end of the semester. You can hear which of the cauldrons is out of tune.'] },
        trains: { src: 'Lore/Places/Transmutation.md', say: ['Transmutation made the metal for the trains, and Evocation made them move. If you ask Evocation, they did the whole thing.'] },
        maps: { src: 'NPC Sheets/Muriel.md', say: ['I once made an ink that you can see through. The mapmakers wanted it. I asked what for. They said, for the parts of the map they weren\'t sure about.'] },
      } },
    { id: 'fillibus', map: 'arena', x: 11, y: 4, dir: 0, name: 'Fillibus', faction: 'college',
      look: { size: 'm', skin: '#d8b0a0', hair: '#c86a9a', top: '#e07a4a', legs: '#7a4a9a', robe: true, eyes: 'changing', cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.bouts || 0, met = S.flags['met:fillibus'];
        return [
          { do: () => { S.flags['met:fillibus'] = true; } },
          ...(met ? [{ say: q ? 'Darling! Which one will you fight today?' : 'Darling. You came back. People so often say they will.', made: true, mood: 'pleased' }] : [
            { who: '', say: 'He turns his head to look at you, and it keeps on turning. It goes all the way round, and when his face comes back, his eyes are a different colour.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
            { say: 'A visitor. And in such sensible shoes. I conjure elementals, darling, and somebody has to stand in front of them, and all my students have gone home.', made: true, learn: ['elementals'] },
            { say: 'Most important thing to remember: they\'re not people, darling.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
          ]),
          ...(q ? [{ menu: [{ label: 'I\'d like to fight one. (2 silver the first time)', then: [boutMenu()], leave: true }, { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]
            : [{ menu: [
              { label: 'I\'ll fight your elementals. (2 silver each)', leave: true, then: [
                { do: () => api.setQuest('bouts', 1) },
                { say: 'There are four of them, and I\'ll pay two silver for each. Every one has its own little rule. I\'ll tell you what it is before you start, because I\'m not a monster. The monster will be at the other end of the room.', made: true },
                boutMenu(),
              ] },
              { label: 'Ask about...', then: [{ ask: true }] }, { label: 'I\'d rather not.', leave: true },
            ] }]),
        ];
      }],
      shrug: 'I\'ve simply no idea, darling. Isn\'t it restful?',
      about: {
        elementals: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['Keep fire elementals dry, keep water elementals away from trees, and never let any of them see that you\'re bored.', 'A small elemental in a small cage is a weaker one. People hear that and feel sorry for it. Don\'t. It\'s never felt sorry for you.'] },
        sky: { src: 'Player Materials/People You\'ve Met.md#fillibus', say: ['The night of the party, I\'d drunk something with a rainbow in it, darling, and I had no clothes on, and I talked the sun into stopping. One doesn\'t get many evenings like that.'] },
        dragon: { made: true, say: ['Everybody asks me about that crate. I conjure things, so they think I\'d know. I went and looked, darling, and I\'ll tell you exactly what I told them. It\'s a lovely crate.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['This room\'s bigger than the tower it\'s in. The dungeons are bigger than the room. After that, darling, you\'d have to ask whoever\'s on duty.'] },
        tea: { made: true, say: ['I never touch tea. You\'ve seen what I drink.'] },
      } },
    { id: 'jasper', map: 'arena', x: 15, y: 4, dir: 2, name: 'Sir Jasper Montgomery', faction: 'college',
      look: { size: 'l', skin: '#8d95a8', hair: '#8d95a8', top: '#aab2c4', legs: '#7d8498', armour: true, cut: 'bald' },
      talk: meet('jasper', [
        { say: 'I was once alive.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
        { who: '', say: 'He lets that sink in. There is nobody inside the armour. It has excellent manners all the same.' },
        { say: 'I am now on the College\'s list of furniture.', src: 'NPC Sheets/Sir Jasper Montgomery.md' },
      ], { say: 'They count the furniture every spring. When they get to me, I hold up a hand.' }),
      shrug: 'That was after my time. A good deal is.',
      about: {
        war: { made: true, say: ['I fought in a war. I could not tell you if it is the same one.'] },
        college: { src: 'NPC Sheets/Sir Jasper Montgomery.md', say: ['On the College\'s list, I come between "jars, assorted" and "ladder". I have asked to be moved. They are looking for the form.'] },
        elementals: { made: true, say: ['The small windy elemental gets in at my visor, and hums. I have grown fond of it. Kindly do not tell it so.'] },
        castle: { made: true, say: ['I had the honour of standing in the Castle\'s hall for ninety years. At some point I began to do it on purpose. Nobody noticed.'] },
      } },
    { id: 'gloop', map: 'arena', x: 9, y: 5, dir: 1, name: 'Gloop Glorp McNulty', faction: null,
      look: { size: 'm', skin: '#7ac46a', hair: '#7ac46a', top: '#5fa858', legs: '#5fa858', blob: true, hat: 'fedora', hatCol: '#4a4252', cut: 'bald' },
      talk: meet('gloop', [
        { who: '', say: 'A green blob in a fedora is smoking. Part of the blob takes the cigarette out, taps it, and puts it back in.', src: 'NPC Sheets/Gloop Glorp McNulty.md' },
        { say: 'The name\'s McNulty. I\'m a detective. I\'m between cases.', made: true },
      ], { say: 'You again. That\'s twice I\'ve seen you. Three times is a pattern.' }),
      shrug: 'If I knew that, somebody would owe me money.',
      about: {
        tea: { made: true, say: ['The poisoned tea isn\'t my case. Nobody\'s hired me. You want to know what bothers me about it? Nobody\'s hired me.'] },
        party: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['I had a talk with the tall one, the elf who\'s interested in souls. She was on her way to a forest that\'s full of them. I told her what to watch out for. The bats. The pumas. The trees.', 'I told her the fairies are nice. They are nice.'] },
        dragon: { made: true, say: ['I\'ve got two witnesses. He says there\'s a dragon in the crate. She says there isn\'t. But she\'s the one with crumbs on her sleeve. I\'m only passing through.'] },
        elementals: { made: true, say: ['The water elemental and I don\'t get on. It\'s a texture thing.'] },
      } },
    { id: 'jeff', map: 'hall', x: 2, y: 3, dir: 1, name: 'Jeff', faction: 'college',
      look: { size: 'm', skin: '#c98a5e', hair: '#e0762a', top: '#d8483a', legs: '#33425a', cut: 'swept', wisps: true },
      talk: meet('jeff', [
        { who: '', say: 'He\'s jogging on the spot. Small wisps of fire come off him when he talks, and go out before they land.', src: 'NPC Sheets/Jeff.md' },
        { say: 'Hey! Are you here for the cold plunge? You don\'t have to be on fire first. It helps!', src: 'Lore/The College of Mages.md' },
      ], { say: 'Keep moving! That\'s basically all we teach here!' }),
      shrug: 'Whoa. No idea! But I feel strongly about it!',
      about: {
        lenses: { made: true, say: ['They wanted a light that nobody at the College could make. I offered them more fire. I offered them a LOT more fire. In the end they phoned the sun. I\'d call that agreeing with me.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Evocation isn\'t really a sitting-down school. You feel something, and it comes out as fire, and then you say sorry to the curtains.'] },
        elementals: { made: true, say: ['Fillibus lets me help with the fire elemental! It\'s a great little guy! I know, I know. It\'s not a guy.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['Evocation makes the trains go! It\'s a really gentle push! It\'s the hardest thing we do. The gentle part.'] },
        sky: { made: true, say: ['I do fire. I\'m pretty good at fire. And then the SUN turned up at our party, and I thought, okay. Okay. I need to practise more.'] },
        chits: { made: true, say: ['I\'m not allowed to hold chits any more! They\'re paper!'] },
      } },
  );

  const heapsLook = [
      { who: '', say: 'There are three heaps of leaves in the clearing, each as long as a cart. Two are flat. The third one goes up and down.', src: 'Sessions/Session Eleven.md' },
      { look: { id: 'heaps', label: 'Look over the clearing', none: 'It\'s just leaves. You stay away from the heap that\'s breathing.',
        tiers: [
          [5, 'Something very large lay down under each of these heaps, or was laid there. Then somebody covered it with leaves. It looks almost kind.'],
          [10, 'The air here smells sweet and wrong. Whatever slept here was gassed, but not to kill it.'],
          [15, 'Two trails lead out of the clearing. One goes east beside a person\'s footprints, keeping pace with them. The other goes round in circles, and then west, toward the last farm.'],
        ] } },
      { if: (S) => !S.flags.heapsSeen, then: [{ who: '', say: 'Whatever\'s under the third heap is still asleep. That\'s a job for another day, and possibly for someone else.' }, { do: (S) => { S.flags.heapsSeen = true; } }] },
      { who: '', say: 'There are hoof prints on the road. Two horses went on east.', mark: ['camp'], src: 'Sessions/Session Eleven.md' },
  ];
  // The four overdue books: 'back' if you have it, and 'renewed' if somebody is keeping it, properly.
  const BOOKS = ['harmonics', 'waves', 'keel', 'lost'], book = (k, how) => ({ do: (S, api) => { S.flags['book:' + k] = how; if (BOOKS.every((x) => S.flags['book:' + x])) api.reach('overdue', 2); } });
  const uses = {
    beanbag: [bagGame], squarebag: [squareGame], // joining somebody else who is playing
    mixed: [mixedFight], // the same, in the arena
    haul: [haulJob], // and with the piano
    shelfgap: [(S) => {
      const sq = S.flags.squirrel, got = book('lost', 'back');
      if (S.quests.overdue !== 1 || S.flags['book:lost']) return [{ who: '', say: 'There\'s a gap behind this bookcase, about as wide as three fingers. It breathes dust at you.', made: true }];
      return [
        { who: '', say: 'There\'s a gap behind this bookcase, about as wide as three fingers. A long way down it, you can see the corner of a book. It\'s HOW TO GET LOST, and it\'s doing very well.', made: true },
        { menu: [
          { label: `Send ${sq} in after it.`, if: () => !!sq, leave: true, then: [
            { who: '', say: `${sq} goes in at one end of the gap. You hear it sneeze, and then you hear something being dragged. ${sq} comes out backwards at the other end, grey all over, with a corner of the book in its teeth.`, made: true }, got,
            { who: '', say: 'You blow the dust off both of them.' },
          ] },
          { label: 'Fish for it with a broom handle.', leave: true, then: [{ check: { stat: 'pro', dc: 7, label: 'Fish out the book', planned: true }, pass: [
            { who: '', say: 'You get the book, four quills, a slipper, and a letter that somebody\'s been waiting for since the spring. You put the letter where it can be found.', made: true }, got,
          ], fail: [{ who: '', say: 'You push the book further in. It would help to have somebody very small with you, or to come back when your arm\'s stopped shaking.', made: true }] }] },
          { label: 'Leave it there for now.', leave: true },
        ] },
      ];
    }],
    cratestair: [(S, api) => {
      const first = !S.flags.sawCrates; S.flags.sawCrates = true;
      return [
        first ? { who: '', say: 'Somebody\'s built a staircase out of packing crates, right in the middle of the warehouse. It goes up nearly as far as the roof, and then it stops. It isn\'t a way to anywhere.', src: 'Sessions/Session Two.md', learn: ['crates'] } : { who: '', say: 'The staircase of crates is still here, and it still doesn\'t go anywhere.', made: true },
        { menu: [
          { label: 'Climb it.', leave: true, then: [{ check: { stat: 'pro', dc: 5, label: 'Climb the staircase of crates', planned: true }, pass: [
            { who: '', say: 'You get to the top. There\'s a hole in the roof just there, so you put your head out, and you can see the whole depot, and the river, and the hill with the Castle on it.', made: true },
            { who: '', say: 'You can also see the back of the pay office. There\'s a card pinned up where Mr Tock can read it: SET CLOCK BY MOON.' },
            { who: '', say: 'There\'s one long golden hair on the top crate. Whoever was up here was enjoying themselves.' },
            { do: () => { S.flags.clockSeen = true; if (!S.flags.cratesUp) { S.flags.cratesUp = true; api.token('You climbed the staircase of crates.'); } } },
          ], fail: [{ who: '', say: 'The third step isn\'t joined to the second one. You find that out from above, and then from below. A sack of flour breaks your fall.', made: true, fx: 'thunk' }] }] },
          { label: 'Stay on the ground.', leave: true },
        ] },
      ];
    }],
    payclock: [{ who: '', say: 'The depot\'s pay office has a hatch, a counter, and a clock so big that you can feel the tick in your teeth. The sign says PAY. Under that, in small neat letters, it says THIS IS THE TIME.', made: true }],
    yardpiano: [{ who: '', say: 'It\'s an upright piano, standing in the street on a clean sheet. Somebody\'s tied a label to it that says "MESS HALL".', made: true, learn: ['piano'] }, (S) => (S.quests.piano === 1 ? [{ menu: [carryIt, { label: 'Leave the piano here for now.', leave: true }] }] : [{ who: '', say: 'Minnie Crotchet is watching you, to see if you have jam on your hands.', made: true }])],
    messpiano: [(S, api) => { api.song(S.flags.pianoKeys); return [{ who: '', say: `You play the only song that Minnie Crotchet teaches. ${S.flags.pianoKeys >= 70 ? 'It comes out nearly perfect, and somebody at the far end of the hall hums the last part.' : S.flags.pianoKeys >= 45 ? 'It has a few holes in it, and you hum those bits yourself.' : 'Most of the keys only go "thunk". It\'s still better than listening to people chew.'}`, made: true }]; }],
    // the smooth stone in the quad
    plugstone: [(S, api) => {
      const q = S.quests.bigrune || 0;
      if (S.flags.greatLight > S.clock) return [{ who: '', say: 'The greater light rune is shining on the stone. You can read the sign from here. It says to keep off the stone.', made: true }];
      if (q < 2 && !S.flags.greaterDone) return [{ who: '', say: 'This is the new stone in the lawn. It\'s one enormous piece, and there isn\'t a joint in it anywhere. There\'s a sign by the path that says to keep off it.', src: 'Lore/The College of Mages.md' }];
      return [{ who: '', say: api.night() ? 'The stone\'s all one piece, so there\'s nothing for the lines to cross. It\'s dark enough now to see if a rune has worked.' : 'The stone\'s all one piece, so there\'s nothing for the lines to cross. You\'ll have to wait until it\'s dark to see if the rune has worked.', made: true },
        { menu: [{ label: `${api.night() ? 'Draw' : 'Wait until dark, and draw'} the greater light rune. (Another player can help)`, leave: true, then: [brushUp, drawGreater] }, { label: 'Leave it for now.', leave: true }] }];
    }],
    plugjoin: [brushUp, drawGreater], // somebody else's, from walking up to them
    feasttable: [tableGame], // and at the table on Bill's block
    // Ellis's shop
    specwall: [{ who: '', say: 'There are rows and rows of spectacles, all looking at you. Every pair is about the right size for a doll, or for a busy Munchkin.', src: 'Lore/Places/Ellis\'s Shop.md' }],
    eyechart: [{ who: '', say: 'It\'s a chart of letters that get smaller as they go down. The last line says IF YOU CAN READ THIS, YOU DO NOT NEED ME. SIT DOWN ANYWAY.', made: true }],
    lenswheel: [{ who: '', say: 'It\'s a wet grindstone, turned by a pedal. Ellis works the pedal with one foot, holds the glass against the stone with two fingers, and daydreams for an hour.', made: true, fx: 'grind' }],
    lenstray: [{ who: '', say: 'There are lenses laid out on felt. You look through one, and see a very large eye looking back. It\'s Ellis. He\'d like you to put it down.', made: true }],
    lowstool: [{ who: '', say: 'It\'s a stool, about as high as your shin. You sit on it. It feels the same as sitting on the floor.', made: true }],
    // the railway
    rails: [{ who: '', say: 'There are runes in the rail, and runes under the train, and a hand\'s width of air in between. You drop a coin into the gap, and it shoots off sideways.', src: 'Lore/New Squishnesta.md#the-trains', fx: 'sigil' }],
    departures: [(S) => [
      { who: '', say: 'The departures board does nothing for a moment. Then every flap on it turns over at once.', fx: 'flaps', made: true },
      { who: '', say: 'WEST: CABBAGES, ON TIME. NORTH: ONIONS, ON TIME. EAST: SQUASH, ON TIME. SEASIDE: ' + (S.flags.netEnd ? 'ON TIME.' : 'OH.'), mark: ['weststop', 'northstop', 'seaside'] },
      ...(S.flags.boardRead ? [] : [{ who: '', say: 'There\'s a little map under the board, with seven lines on it. They all start in THE CITY, and none of them meets another.', src: 'Lore/Questing Time! Geography.md#trains' }, { do: () => { S.flags.boardRead = true; } }]),
    ]],
    westline: [{ who: '', say: 'It\'s an empty train car, going back for more cabbages. There\'s one leaf left in the bottom. Somebody\'s chalked WEST, LAST STOP on the side.', made: true, mark: ['weststop'] },
      { menu: [fare('weststop', 18, 7, 0, 'You spend about an hour on your back, watching the sky go by. Now and then a bird looks in.'), { label: 'Stay here.', leave: true }] }],
    northline: [{ who: '', say: 'It\'s an empty train car, going back for more onions. You can tell that somebody scrubs it every day, and that it doesn\'t help.', made: true, mark: ['northstop'] },
      { menu: [fare('northstop', 17, 13, 3, 'It takes most of an hour. You stand up once, to look. It\'s all one field, and then it\'s all another field.'), { label: 'Stay here.', leave: true }] }],
    seasideline: [(S) => [{ who: '', say: 'It\'s a train car with a striped roof, open sides, and two rows of seats. It\'s the train to Seaside. ' + (S.flags.netEnd ? 'There\'s a card tied to one of the poles. Somebody\'s turned it round, and now it says NOW.' : 'There\'s a card tied to one of the poles. It says NOT YET.'), src: 'Sessions/Session Four.md', mark: ['seaside'] },
      ...(S.flags.netEnd ? [{ menu: [{ label: 'Take a seat, and go to Seaside. (2 silver)', leave: true, then: [(S2, api) => (api.pay(200) ? [{ do: () => morningTrain(api, (wait) => api.ride('seaside', 15, 19, 3, wait + 'You spend the whole day sitting down, watching fields go by. All along the last bit you can see the sea, with the light on it.')) }] : [{ who: '', say: 'You haven\'t got two silver. People save up for this.' }])] }, { label: 'Not today.', leave: true }] }] : S.flags.wrenUp ? [{ who: '', say: 'Wren\'s trolley is behind it, where you left it.', made: true },
        { menu: [{ label: 'Pump the handle. (Back to Seaside)', leave: true, then: [{ do: (S2, api) => byTrolley(api, () => api.ride('seaside', 24, 20, 3, 'You pump the handle right through the night and most of the next day. Without the rope it\'s nearly easy.')) }] }, { label: 'Not yet.', leave: true }] }] : [])]],
    eastline: [{ who: '', say: 'It\'s an empty train car, going back for more squash. It smells of squash, and of something else underneath. Is that toffee?', made: true, mark: ['candywood'] },
      { menu: [fare('candywood', 18, 2, 0, 'It takes not quite an hour. You get down at the sixth stop, and walk the last mile towards the smell.'), { label: 'Stay here.', leave: true }] }],
    // the candy forest
    syrup: [{ who: '', say: 'It\'s a stream of syrup. It\'s in no hurry. A leaf floats past so slowly that you get to know it.', made: true }],
    pails: [{ who: '', say: 'It\'s a pail, hung under a tap in the tree. A drop falls in every so often, just when you\'ve decided that there won\'t be another.', fx: 'drip', made: true }],
    candyhedge: [(S) => [{ who: '', say: S.flags.patchOpen ? 'It\'s a barley-sugar hedge. The gap in it is further along.' : 'It\'s a thorn hedge, and every thorn\'s made of barley sugar. You can\'t see over it, and you can\'t see a way through.', made: true }]],
    minttree: [{ do: (S) => { S.flags.tongue = 'mint'; } }, { who: '', say: 'You break off a bit of the tree and eat it. It\'s mint. Your ears go cold. You can\'t taste anything else for a while.', made: true }],
    salttree: [{ do: (S) => { S.flags.tongue = 'salt'; } }, { who: '', say: 'You break off a bit of the tree and eat it. It\'s liquorice, the salty sort. You\'re glad that nobody can see your face.', made: true }],
    buttertree: [{ do: (S) => { S.flags.tongue = 'butter'; } }, { who: '', say: 'You break off a bit of the tree and eat it. It\'s butterscotch, and it\'s lovely. It\'s stuck to your teeth, and it means to stay there.', made: true }],
    sourtree: [{ do: (S) => { S.flags.tongue = 'sour'; } }, { who: '', say: 'You break off a bit of the tree and eat it. It\'s SOUR. It feels as if your whole head\'s been turned inside out.', made: true }],
    sweettree: [(S) => {
      const right = S.flags.tongue === 'sour'; S.flags.tongue = 'sweet';
      if (!right) return [{ who: '', say: 'You break off a bit of the tree and eat it. It\'s sweet, and that\'s all. You feel as if you should have tasted something else first.', made: true }];
      if (S.flags.patchOpen) return [{ who: '', say: 'You break off a bit of the tree and eat it. The sweet comes in behind the sour, like somebody holding a door for you.', made: true }];
      if ((S.quests.pills || 0) < 3) return [{ who: '', say: 'You break off a bit of the tree and eat it. The sweet comes in behind the sour, like somebody holding a door. For a moment there\'s a gap in the hedge. Then it closes again.', made: true }];
      S.flags.patchOpen = true;
      return [{ who: '', say: 'You break off a bit of the tree and eat it. The sweet comes in behind the sour, like somebody holding a door for you.', fx: 'shimmer', made: true }, { who: '', say: 'There\'s a gap in the hedge, down on the right. You\'d swear that it\'s always been there. You\'d also swear that it wasn\'t there a minute ago.' }];
    }],
    stump: [(S) => (S.flags.tansyKnows ? [{ who: '', say: 'There\'s nothing on the stump now. Tansy\'s written across it in chalk: NO MORE. I KNOW NOW. SHAME ON YOU.', made: true }] : [
      { who: '', say: 'It\'s a tree stump, scrubbed clean, with a flat stone on top. There\'s a bag under the stone, with eleven silver in it.', made: true },
      { who: '', say: 'There\'s a note as well. TEN, PLEASE, FOR THE POORLY. Nobody\'s signed it. You put it all back the way it was.', learn: ['pills'] },
    ])],
    patch: [(S, api) => {
      if (S.flags.patchPulled) return [{ who: '', say: 'The mushrooms are gone, and the moss has been dug over. If you put your ear to it, you can hear somebody very small getting to the end of a story.', made: true }];
      if (S.quests.pills !== 3) return [{ who: '', say: 'It\'s a ring of small mushrooms, all covered in sugar. They look as if they\'ve just stopped talking.', made: true }];
      return [
        { who: '', say: 'There\'s a ring of mushrooms in the moss. Every one\'s covered in sugar, like a very kind sort of frost.', src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom' },
        { who: '', say: 'None of them\'s bigger than your thumb. They look as if they\'ve just stopped talking.', made: true },
        { look: { id: 'patch', label: 'Look over the mushroom patch', none: 'They\'re mushrooms. You feel as if they\'re waiting for you to say something first.',
          tiers: [
            [5, 'Somebody\'s been picking here for years, and carefully. She cuts the stalks, and she never takes two that grow together.'],
            [10, 'There\'s only one person\'s footprints here, and they\'re small. They must be Tansy\'s. Whoever pays her has never come to see the mushrooms.'],
            [15, 'There\'s another ring outside this one, very faint, and another outside that. The rings are a great deal older than the wood.'],
          ] } },
        { menu: [
          { label: 'Taste a mushroom. (You\'ll lose the rest of the day)', if: (S2) => !S2.flags.tasted, then: [
            { do: (S2) => { S2.flags.tasted = true; } },
            { who: '', say: 'It\'s sour. Then it\'s sweet. Then somebody who isn\'t there says, "Well, you took your time."', fx: 'shimmer', src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom' },
            { do: (S2, api2) => api2.overnight() },
            { who: '', say: 'It\'s morning. There\'s moss in your ear. You know a joke, but you can\'t tell it to anybody until you get it.', made: true },
          ] },
          { label: 'Pull them all up. (No more pills from here this year)', leave: true, then: [
            { do: (S2) => { S2.flags.patchPulled = true; } }, { who: '', say: 'It takes an hour. The mushrooms come up easily. They\'re very quiet about it, and that\'s the worst part.' },
            { do: () => api.setQuest('pills', 4) }, { who: '', say: 'You bury them under the hedge, and say a few words. It seemed rude not to.' },
          ] },
          { label: 'Leave the mushrooms alone.', leave: true, then: [{ do: () => api.setQuest('pills', 4) }, { who: '', say: 'You leave the mushrooms where they are. Behind you, very quietly, the talking starts again.', made: true }] },
        ] },
        { survey: 'patch' },
      ];
    }],
    // Seaside
    rowboat: [(S, api) => {
      const q = S.quests.nets || 0;
      if (S.flags.netEnd) return [{ who: '', say: 'It\'s a rowing boat. Somebody\'s emptied the water out, and put a cushion in it.', made: true }];
      if (q < 2) return [{ who: '', say: 'It\'s a rowing boat with two oars. One of them\'s bent.', made: true }];
      if (q >= 3) return [{ who: '', say: 'You\'ve seen the whale, and she\'s seen you. There\'s nothing more you can do from the boat.', made: true }];
      return [
        { check: { stat: 'con', dc: 6, label: 'Row out to the net', planned: true },
          pass: [{ who: '', say: 'It takes you forty strokes. You didn\'t know you could row.' }],
          fail: [{ who: '', say: 'You row round in a circle, twice. Everybody on the quay\'s very nice about it. The third time, you get there.' }] },
        { who: '', say: 'You look down. The net goes from green to black, a long way below you. You lift the oars in. It\'s very quiet.' },
        { who: '', say: 'Then an eye opens. It\'s the size of a dinner plate, and it isn\'t angry. It looks as if it had been hoping you were somebody else.', fx: 'whale' },
        { who: '', say: 'It\'s a whale. She\'s as long as the street, and she\'s tangled up in nearly all of the net.', learn: ['nets'] },
        { look: { id: 'whale', label: 'Look over the whale', none: 'She\'s very big. You just look at that for a while.',
          tiers: [
            [5, 'There are three turns of net round her tail, and she\'s stopped pulling. She isn\'t so much stuck as tired.'],
            [10, 'Something small is swimming up and down outside the harbour wall. It turns at the same place every time.'],
            [15, 'Whenever the small one turns, the big one turns toward it, as far as she can.'],
          ] } },
        { who: '', say: 'There\'s an old iron harpoon in her back. It\'s been there so long that she\'s grown round it. There\'s a name cut into the iron, and it\'s BRACK.' },
        { do: () => api.reach('nets', 3) },
      ];
    }],
    beacon: [{ who: '', say: 'It\'s a light on a post, to warn boats. There\'s a sign underneath: IF YOU CAN READ THIS YOU ARE TOO CLOSE.', made: true }],
    fishrack: [{ who: '', say: 'Split fish, hung up to dry. Every one of them is facing out to sea.', made: true }],
    bollard: [(S) => [{ who: '', say: S.flags.netEnd ? 'It\'s a post for tying boats to. It still leans out toward the water, from when it held the whale.' : 'It\'s a post for tying boats to. The rope on it\'s as thick as your arm, and so tight that it hums.', made: true }]],
    sandbarrels: [{ who: '', say: 'There\'s a row of barrels, and every one\'s marked SAND. You look in the top of one. It\'s only sand. It shuffles over a little, to let you see.', src: 'Sessions/Session Four.md', learn: ['sand'] }],
    icecart: [{ who: '', say: 'The sign on the cart says ICES. Under that, in smaller letters, it says ALSO HOT WATER.', made: true }],
    deckchair: [{ who: '', say: 'You try the deckchair. You stay in it for some time. It isn\'t that it\'s comfortable. You just can\'t get out.', made: true }],
    bathingcart: [{ who: '', say: 'It\'s a hut on wheels, for changing in. You can go right down to the sea without the sea seeing you.', made: true }],
    buffer: [(S) => [{ who: '', say: S.flags.netEnd ? 'This is the end of the line. There\'s a groove in the post, where the rope was. They\'ve painted round it.' : 'This is the end of the line. There\'s a rope tied to it. The other end goes across the street, and down the quay, and into the sea.', made: true }]],
    trolley: [(S) => (S.flags.wrenUp ? [{ who: '', say: 'It\'s Wren\'s trolley. It\'s a flat stone that floats above the track, with a handle at each end.', made: true },
      { menu: [{ label: 'Pump the handle. (Back to the City)', leave: true, then: [{ do: (S2, api) => byTrolley(api, () => api.ride('station', 9, 4, 0, 'You pump the handle right through the night and most of the next day. Somehow it\'s uphill in both directions.')) }] }, { label: 'Not yet.', leave: true }] }] : [{ who: '', say: 'It\'s a railway trolley, with a handle at each end. There\'s a card on it: "Property of the railway. So are you, if you touch it."', made: true }])],
    seasidehome: [{ who: '', say: 'It\'s the train to the City, the only one there is with seats. There\'s sand on all of them already.', src: 'Sessions/Session Four.md' },
      { menu: [{ label: 'Take the train home. (Back to the City. You\'ve got a return ticket)', leave: true, then: [{ do: (S, api) => morningTrain(api, (wait) => api.ride('station', 9, 4, 0, wait + 'It takes all day. You mean to look at the view the whole way. You wake up at the Station.')) }] }, { label: 'Not yet.', leave: true }] }],
    westhome: [(S) => [{ who: '', say: 'The car\'s full to the top with cabbages. There\'s room for one more, or for you.', made: true },
      { menu: [{ label: 'Climb in with the cabbages. (Back to the City)', leave: true, then: [{ do: (S2, api) => api.ride('station', 9, 9, 0, 'At the City end they weigh you with the cabbages, and write you down under "Other".') }] }, { label: 'Not yet.', leave: true }] }]],
    northhome: [(S) => [{ who: '', say: 'The car\'s full of onions, right up to the edge. They creak a little when it moves.', made: true },
      { menu: [{ label: 'Climb on top of the onions. (Back to the City)', leave: true, then: [{ do: (S2, api) => api.ride('station', 34, 9, 0, 'By the time you\'re near enough to see the City, your eyes are streaming too much to see it.') }] }, { label: 'Not yet.', leave: true }] }]],
    deadletters: [(S, api) => (S.quests.petition === 2 && S.flags.northAsked && !api.has('oldletters') && !S.flags['pet:north'] ? [
      { who: '', say: 'There are pigeonholes from floor to ceiling, and every one\'s stuffed with letters that nobody delivered. The awful thing is that somebody\'s filed them beautifully.' },
      { check: { stat: 'int', dc: 8, label: 'Find a letter from twenty years ago', planned: true, pal: 'goes in and out of the pigeonholes, and sneezes at the oldest ones' },
        pass: [{ who: '', say: 'They\'re filed by line, then by stop, then by year. You find it in ten minutes.' }],
        fail: [{ who: '', say: 'They\'re filed by line, then by stop, then by year. You only work that out at dusk, after you\'ve searched them all by hand.' }, { do: () => api.untilDark() }] },
      { who: '', say: 'It says "To the Township of HAMLET. From the FOURTH STOP, NORTH." It\'s never been opened. There\'s a stamp across the front: NO SUCH LINE.', fx: 'paper' },
      { who: '', say: 'There\'s another letter behind it. "To the FOURTH STOP, NORTH. From HAMLET." It\'s got the same stamp on it, from the same week.' },
      { who: '', say: 'Two villages wrote to each other, and both letters ended up in the same pigeonhole. They\'ve been leaning on each other for twenty years.' },
      { do: () => api.give('oldletters') }, { who: '', say: 'You take them both. Nobody stops you. Stopping you isn\'t anybody\'s job.' },
    ] : [{ who: '', say: api.has('oldletters') || S.flags['pet:north'] ? 'There\'s one empty pigeonhole now. All the others still have somebody\'s letters in them.' : 'There are pigeonholes from floor to ceiling, stuffed with letters that were never delivered. Every one has the same stamp on it: NO SUCH LINE.', made: true, learn: ['deadpost'] }])],
    meetingbell: [{ who: '', say: 'It\'s a handbell on a post. There are two notches cut in the post, one for dawn and one for breakfast. Both have been cut very deep.', made: true }],
    scales: [{ who: '', say: 'It\'s a weighing scale for train cars. You step on it. It says that you weigh no tons.', made: true }],
    onionrack: [{ who: '', say: 'There are strings of onions hanging on a rack in the sun. They look like somebody\'s washing.', made: true }],
    postbox: [(S) => [{ who: '', say: S.flags['pet:north'] ? 'It\'s a post box. Somebody\'s painted over ALL PLACES, and put HAMLET, BY HAND.' : 'It\'s a post box. It says COLLECTED DAILY. ALL PLACES. It\'s been painted so many times that the slot\'s nearly closed up.', made: true }]],
    // the College
    bedcurtain: [{ who: '', say: 'There\'s a curtain drawn all the way round a bed. Under it there\'s a pair of flip-flops, side by side, very neatly. Somebody\'s tidied them for whoever\'s asleep in there.', src: 'NPC Sheets/Snarfa.md', learn: ['snarfa'] }, { menu: [
      { label: 'Go behind the curtain, quietly.', leave: true, then: [(S, api) => api.travel('bedside', 5, 6, 3)] },
      { label: 'Leave them in peace.', leave: true },
    ] }],
    snarfa: [(S, api) => {
      const day = Math.floor(S.clock / 24), first = !S.flags['met:snarfa']; S.flags['met:snarfa'] = true;
      return [
        first ? { who: '', say: 'It\'s Snarfa. He\'s been a student at the College for fifty years. He looks like a dog, and he isn\'t a dog, and nobody\'s ever explained it. All of his golden fur is scorched at the ends. He\'s asleep, and nobody can wake him.', src: 'NPC Sheets/Snarfa.md', learn: ['snarfa'] } : { who: '', say: 'Snarfa\'s still asleep. His ears are spread out on the pillow. Somebody\'s brushed them.', made: true },
        { who: '', say: 'There\'s a little smoke over the bed, and no fire. It drifts into the shape of a rune, holds it for a moment, and then forgets it.', made: true },
        { menu: [
          { label: 'Sit with him for a while.', if: () => S.flags.satDay !== day, then: [{ who: '', say: 'You sit on the stool, and tell Snarfa about your day. You leave out the boring parts, and then you put them back in, because he might like them. One of his ears moves.', made: true }, { do: () => { S.flags.satDay = day; api.token('You sat with Snarfa for a while.'); } }] },
          { label: 'Read the card at the end of the bed.', then: [{ who: '', say: 'The card says: "Asleep. Stable. Not to be woken by shouting, water, or frying bacon. We have tried bacon. T. Aboul."', made: true }] },
          { label: 'Leave him to sleep.', leave: true },
        ] },
      ];
    }],
    deandoor: [{ who: 'Dartha', say: 'That\'s a door. It\'s shut. Talk to me first.', made: true }],
    karmicdoor: [(S, api) => (S.quests.depart >= 2 ? [{ do: () => api.travel('karmic', 7, 8, 3) }] : [{ who: '', say: 'The door\'s locked. Through the keyhole, you can see a very untidy desk with a ledger open on it.', src: 'Lore/The College of Mages.md#places-inside' }])],
    karmicsign: [(S) => [S.flags.deptDone ? { who: '', say: `The new sign's up. It says: "${S.flags.deptSign}" Somebody has moved the card, and pinned it underneath: "The new underdean is away. Please don't tidy anything."`, made: true }
      : { who: '', say: 'KARMIC RESTORATION. Somebody has pinned a clean card under it: "The new underdean is away. Please don\'t tidy anything."', src: 'Lore/Places/Restoration.md' }]],
    olddesk: [
      { who: '', say: 'This is the desk of the last person who worked here. His ledger\'s still open. It\'s all in blue ink, and it stops halfway along a line, in a splatter.', src: 'Lore/The College of Mages.md#places-inside' },
      { who: '', say: 'You leave it exactly as it is.', made: true },
    ],
    casefiles: [{ who: '', say: 'There are eighteen case files on this shelf. All eighteen are stamped DECEASED. You don\'t take one down.', src: 'Lore/The College of Mages.md#places-inside' }],
    newdesk: [(S) => (S.flags.deptDone ? [{ who: '', say: 'This is the department\'s new desk. It has a lamp, a chair and a clean blotter. Nobody works at it yet.', made: true }]
      : S.quests.depart !== 3 ? [{ who: '', say: `It's the desk from Procurement, with a folded sheet on it. The room still needs ${[!S.flags.deptChair && 'a chair', !S.flags.deptSign && 'a sign for the door'].filter(Boolean).join(' and ')}.`, made: true }]
      : [
        { who: '', say: 'You\'ve got everything on the list. The desk ought to face something. The room gives you three choices.', made: true },
        { menu: [
          { label: 'Face it towards the door.', leave: true, then: [{ who: '', say: 'You turn the desk to face the door, so that whoever comes in is looked at straight away, and not left standing there.' }] },
          { label: 'Face it towards the old desk.', leave: true, then: [{ who: '', say: 'You turn the desk to face the old one. Now nobody in here has to work alone.' }] },
          { label: 'Face it towards the wall.', leave: true, then: [{ who: '', say: 'You turn the desk to face the wall. There\'s nothing to look at but the work. Somebody will be grateful for that, or furious.' }] },
        ] },
        { who: '', say: 'You put the chair behind it, and the lamp on it. Then you go out and hang the sign, and come back in, to see what it\'s like to come in.' },
        { who: '', say: 'It isn\'t much. But an hour ago it was a room where somebody had stopped working. Now it\'s a room where somebody\'s about to start.', fx: 'coin' },
        { do: (S2, api) => { S2.flags.deptDone = true; api.take('deptchair'); api.take('deptsign'); api.take('deptlist'); api.setQuest('depart', 4); } },
      ])],
    greyshroom: [(S) => [
      { who: '', say: 'There\'s a ring of small pale mushrooms here, a long way from all the others. They don\'t smell of sugar. They smell of rain.', made: true, learn: ['redlady'] },
      { menu: [
        { label: S.flags['met:redlady'] ? 'Eat one, and go back to the grey meadow.' : 'Eat one.', leave: true, then: [
          { who: '', say: 'It tastes the way that a cellar smells. You sit down to think about it. Then you lie down to think about it.' },
          { do: (S2, api) => api.travel('meadow', 10, 12, 3, 'Everything that\'s pink goes grey.') },
        ] },
        { label: 'Leave them alone.', leave: true },
      ] },
    ]],
    lensdrawer: [
      { who: '', say: 'The drawer\'s labelled "REJECTS". There are four lenses in it, each in its own dent in the velvet. One of them has NO written on it. You could try them in the rig.', made: true, learn: ['lenses'] },
      (S) => (S.flags.lensDone && !S.flags.noLens ? [{ menu: [
        { label: 'Take the one marked NO.', leave: true, then: [{ who: '', say: 'Nobody\'s going to miss it. That\'s what NO means.' }, { do: (S2, api) => { S2.flags.noLens = true; api.give('nolens'); } }] },
        { label: 'Leave them alone.', leave: true },
      ] }] : []),
    ],
    lensrig: [(S, api) => [
      { who: '', say: S.flags.lensDone ? 'The lamp in the rig is still warm. Somebody has slid a different rune in.' : 'It\'s a wooden rig with a lamp at one end, and slots for three lenses. If you put a rune in front of the lamp, the lenses throw it on to the wall.', src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', learn: ['lenses'] },
      { menu: [
        { label: 'Try the rejected lenses in it.', leave: true, then: [{ lens: (S2, a, won) => (!won ? [{ who: '', say: 'You put the lenses back in their dents in the velvet.', made: true }] : [
          { who: '', say: 'The rune on the wall stands the right way up. Then it works. It\'s the light rune, as tall as you are, and every corner of the room is suddenly noon.', made: true, fx: 'shimmer' },
          { do: () => { S2.flags.runeLight = Math.max(S2.flags.runeLight || 0, S2.clock + 12); S2.flags.lensTry = (S2.flags.lensTry || 0) + 1; } },
          ...(S2.flags.lensDone ? [{ who: '', say: 'Some of the light\'s come off on you, as it did before. It\'ll last for half a day.' }] : [
            { who: '', say: 'You got that out of the rejects. There wasn\'t one good lens in there. There were only some that were wrong in ways that fit together.' },
            { who: '', say: 'Some of the light has come off on you. It\'ll last for half a day.' },
            { do: () => { S2.flags.lensDone = true; a.token('You made a rune out of rejected lenses.'); } },
          ]),
        ]) }] },
        { label: 'Leave it alone.', leave: true },
      ] },
    ]],
    medshelf: [{ who: '', say: 'There are jars on the shelf, all labelled in the same handwriting. "For bruises." "For worse bruises." "For people who say it\'s only a bruise."', made: true }],
    furnace: [{ who: '', say: 'This furnace hasn\'t been out since they were making parts for the railway. Somebody\'s put a pie on top of it.', made: true }],
    cauldron: [{ who: '', say: 'The cauldron\'s full of something green. As you look, it turns a slightly different green, to be polite.', made: true }],
    glassbox: [{ who: '', say: 'Something in a glass box is halfway to being something else. It\'s nearly got wings, and then it\'s nearly got legs. It doesn\'t seem to mind.', src: 'Lore/Places/Transmutation.md' }],
    darkroom: [{ who: '', say: 'It\'s a black curtain with a card on it. "DARK. If you open this, it won\'t be dark, and it\'ll be your fault."', src: 'Lore/The College of Mages.md' }],
    crystals: [{ who: '', say: 'There are empty soul crystals heaped up to the ceiling. One of them glows a little when you get close to it. Then it stops.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' }],
    dragoncrate: [(S) => (S.quests.dragon === 1 && !S.flags['crate:lid'] ? [
      { who: '', say: 'It\'s a big crate, with straw at the foot of it. It\'s dark between the slats. It\'s an ordinary sort of dark.' },
      { who: '', say: 'The only name on the label is Eustace\'s. There\'s a wax seal across the lid. It isn\'t broken, and there\'s dust on it.' },
      { who: '', say: 'So nobody\'s ever opened this crate.' }, crateSeen('lid'),
      { look: { id: 'dragoncrate', label: 'Listen at the slats', src: null, none: 'You hear a crate.', tiers: [[4, 'You hear breathing. You hold your own breath, and it stops.'], [8, 'You start breathing again. The other breathing doesn\'t start straight away.']] } },
    ] : [{ who: '', say: S.quests.dragon > 3 ? 'The crate\'s still shut. Somebody\'s put a small cushion next to it, on the outside.' : 'It\'s dark between the slats. If there\'s anything in the crate, it\'s being very good.', made: true }])],
    bowl: [(S) => [
      { who: '', say: 'It\'s a saucer of water and a corner of shortbread. Somebody\'s put them where Eustace wouldn\'t see them.', made: true },
      ...(S.quests.dragon === 1 && !S.flags['crate:bowl'] ? [{ who: '', say: 'The water\'s fresh. There\'s a ring on the floor where the saucer\'s stood, every night, for a good while.' }, crateSeen('bowl')] : []),
    ]],
    crater: [
      { who: '', say: 'The road stops here, and starts again on the far side of a hole. There\'s a burnt wooden beam lying in the bottom of it. Nobody\'s said who blew it up.', src: 'Lore/The College of Mages.md', mark: ['castle'] },
      { who: '', say: 'Somebody\'s put a chair at the edge, facing the hole. There\'s nobody in it.', made: true },
    ],
    bobsbones: [
      { who: '', say: 'A pair of legs, standing up, in what is left of a robe. From the waist up it is only bones. It has very good posture.', src: 'Lore/The College of Mages.md' },
      { who: '', say: 'There is a flower in the ribs. It is fresh.', made: true, learn: ['party'] },
    ],
    floatstone: [{ who: '', say: 'It\'s a flat stone, floating a hand\'s width above the carpet. You put one foot on it, and it wobbles while it makes up its mind about you.', src: 'Lore/The College of Mages.md' }],
    shelves: [(S) => (S.flags.shelvesRead ? [{ who: '', say: 'You run a finger along the books. They lean away from you, very slightly.', made: true }] : [
      { do: () => { S.flags.shelvesRead = true; } },
      { who: '', say: 'You reach for a book. It doesn\'t move, but somehow your hand ends up somewhere else.', made: true },
      { who: '', say: 'The books here won\'t let you browse. You have to ask at the desk.', src: 'Lore/The College of Mages.md#how-the-college-works' },
    ])],
    hookwall: [{ who: '', say: 'It\'s a wall of paper on hooks, as thick as your hand is wide. These are standing chits. Every one of them is still doing what it says.', made: true, learn: ['chits'] }],
    onetube: [{ who: '', say: 'A glass tube goes down through the floor, to the tube room. There\'s a brass hatch in the side of it, for chits. The hatch has a very strong spring, and it\'s bitten somebody.', made: true, fx: 'tube' }],
    sedgepile: [{ who: '', say: 'It\'s a pile of library books. You can see where Sedge has tried to make it look like two smaller piles.', made: true }],
    oddcrate: [{ who: '', say: 'It\'s a green crate with a question mark on it. It hums. When you lean closer, it hums something else.', made: true }],
    fern: [{ who: '', say: 'You look at the fern. The fern says "damp".', made: true }],
    cliphedge: [{ who: '', say: 'It\'s a hedge, cut perfectly flat. Somebody\'s used a piece of string to get it straight, and then a longer piece of string.', made: true }],
    lampladder: [{ who: '', say: 'It\'s a lamplighter\'s ladder. Somebody\'s written P AND B on it, and somebody else has written B AND P.', made: true }],
    snowman: [{ who: '', say: 'It\'s a snowman, with a scarf that\'s better than yours.', made: true }],
    drumfire: [{ who: '', say: 'The fire\'s lit. There are two pairs of socks drying in front of it, and nobody in the Tavern will say whose they are.', made: true }],
    leanshelf: [{ who: '', say: 'It\'s a crooked shelf, with a crooked glass bowl on it. Between them, they\'ve come out level.', src: 'NPC Sheets/Snarfa.md' }],
    buckets: [{ who: '', say: 'There are two buckets, to catch what comes through the roof. The floor used to do that job.', made: true }],
    mapposter: [{ who: '', say: 'It\'s a copy of your map of the Red Line, pasted on the wall. Somebody\'s written HELLO on it.', made: true }],
    gunstand: [{ who: '', say: 'There are two umbrellas in the umbrella stand, and a Tommy gun. It\'s Feast Week, so the gun has to stay in there, but Ziggy\'s given it a polish anyway.', made: true }],
    fogbell: [{ who: '', say: 'It\'s a big brass bell on a frame, for ringing in the fog. Little Dob\'s in charge of it. The rope\'s been tied up short, so that nobody falls in.', made: true }],
    wrentrolley: [{ who: '', say: 'It\'s Wren\'s trolley. Wren\'s going to take it back to the City.', made: true }],
    sitstone: [{ who: '', say: 'It\'s a flat stone, at a good height for sitting on. The middle of it\'s worn smooth.', made: true }],
    secondchair: [{ who: '', say: 'It\'s a wooden chair, for visitors. There\'s a tag on it: CHAIR, SECOND. It says which drain the chair came down.', made: true }],
    complaints: [{ who: '', say: 'The label on the bucket says COMPLAINTS. It\'s full to the brim, and every envelope in it is still sealed.', made: true }],
    pointslever: [{ who: '', say: 'This lever works the points. It moves the rails over, so that a car goes off down the other track. The handle\'s worn smooth, and you\'d dearly love to pull it, but you leave it alone.', made: true }],
    chaincar: [{ who: '', say: 'An open stone car, chained to the ground at both ends. The chains are tight and creaking, because the car\'s doing its best to go up.', made: true }],
    snowtortoise: [{ who: '', say: 'It\'s a tortoise, made out of snow. Tuck made it. It\'s got a very kind face.', made: true }],
    warshelf: [{ who: '', say: 'The label on this shelf says THE WAR. It\'s a good shelf. There\'s nothing on it.', made: true }],
    ropeheap: [{ who: '', say: 'It\'s a heap of rope, as high as your chest. This is all the rope that the railway\'s got. Wren has to take it to Seaside.', made: true }],
    councilslot: [{ who: '', say: 'It\'s a brass slot in the wall of the ticket office. It\'s marked THE COUNCIL. Anything that you put in it goes to the Castle.', made: true }],
    stationtrolley: [(S) => (S.flags.wrenUp && !S.flags.netEnd ? [{ who: '', say: 'It\'s Wren\'s trolley, where you left it. It\'s a flat stone that floats above the track, with a handle at each end.', made: true },
      { menu: [{ label: 'Pump the handle. (Back to Seaside)', leave: true, then: [{ do: (S2, api) => byTrolley(api, () => api.ride('seaside', 24, 20, 3, 'You pump the handle right through the night and most of the next day. Without the rope it\'s nearly easy.')) }] }, { label: 'Not yet.', leave: true }] }]
      : [{ who: '', say: S.flags.netEnd && S.flags.wrenUp ? 'It\'s Wren\'s trolley. There\'s sand on it, all the way from Seaside.' : 'It\'s a railway trolley: a flat stone that floats above the track, with a handle at each end. There\'s a card on it. It says "Property of the railway. So are you, if you touch it."', made: true }])],
    westhalf: [{ who: '', say: 'This train car\'s only half full of cabbages. Wat\'s still loading it.', made: true }],
    bellpost: [{ who: '', say: 'It\'s a post with a hook on it. The handbell hangs here in the daytime. Gammer Thrupp takes it in at night, so that nobody can move it.', made: true }],
    tubes: [{ who: '', say: 'There are glass tubes with brass bands, from floor to ceiling, and they\'re warm. Something rattles past inside one, in a hurry, and it\'s gone before you\'ve turned your head.', fx: 'tube', src: 'Lore/The College of Mages.md#how-the-college-works' }],
    chitbasket: [{ who: '', say: 'It\'s a basket of chits. "One inkpot." "One book, short." "One book, shorter." "An apology, for D., in person if possible."', made: true, learn: ['chits'] }],
    // Abjuration, and its library
    velvetcouch: [{ who: '', say: 'It\'s a red velvet couch. It\'s so comfortable that there\'s a list of people who are waiting to sit on it. The list is on the couch, and so is a blanket.', src: 'Sessions/Session Six.md' }],
    runecouch: [{ who: '', say: 'The couch is cut out of one block of stone, with runes along the back of it. You sit down, and it\'s soft. You press it with your thumb, and it\'s stone. You sit down again, and it\'s soft.', made: true }],
    hearth: [{ who: '', say: 'The fire\'s roaring. There\'s a rune on each side of the hearth, so that the heat comes out and the sparks don\'t.', made: true }],
    seminar: [{ who: '', say: 'There\'s a seminar on the board. The title is WHAT IS A WARD FOR? Under it somebody\'s written "keeping things out", and somebody else has written "keeping things IN". The two of them have gone on underneath, in smaller and smaller writing, as far as the skirting board.', made: true }],
    clerksdesk: [{ who: '', say: 'This is the clerk\'s desk. Snarfa usually sits here, but he\'s over in the Restoration clinic, so there\'s a card on it that says BACK SOON. Somebody\'s put a flower next to the card.', learn: ['snarfa'], src: 'Lore/The College of Mages.md' }],
    mopbucket: [{ who: '', say: 'It\'s a mop and a bucket. They\'re both completely dry.', made: true }],
    landinglamp: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.landingLit) return [{ who: '', say: 'The lamp on the landing is lit. The light\'s a soft blue-white, and there\'s no heat in it at all.', made: true }];
      if (q !== 3) return [{ who: '', say: 'It\'s a lamp, with a rune cut into the glass where the flame should be. It\'s out. You tap it, and it stays out.', made: true }];
      return [{ who: '', say: 'The rune cut in the glass is the one that Penny showed you. You uncork the ink.', made: true }, { rune: { id: 'light', dc: 4, label: 'Light the lamp on the landing', once: 'landing' }, away: [],
        pass: [{ do: () => { S.flags.landingLit = true; } }, { who: '', say: 'The ink shimmers, and the lamp lights without a sound.', fx: 'shimmer' },
          { who: '', say: 'The light runs across the landing as far as the next doorway, and stops there, as if it had come to a wall. The room on the other side is as dark as it was before.' },
          { who: '', say: 'There\'s a line of salt on the floor, right across that doorway.', src: 'Sessions/Session Eight.md' }, { do: () => api.setQuest('damp', 4) }],
        fail: [{ who: '', say: 'The rune flickers, and goes out again. The ink wipes off with your sleeve, so you can have another go.' }] }];
    }],
    saltline: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.warded) return [{ who: '', say: { harm: 'Your ward runs across the doorway, in small blue runes. It keeps out anybody who means harm. It let you through, so that\'s good to know.', damp: 'Your ward runs across the doorway, in small blue runes. It keeps out the damp. The library\'s the driest room in the College, and the books have started to crackle.', noise: 'Your ward runs across the doorway, in small blue runes. It keeps out noise. You say hello to it, and nothing comes out of your mouth until you\'ve stepped back.' }[S.flags.wardFor], made: true }];
      if (S.flags.saltGone) return q !== 9 ? [{ who: '', say: 'This is where the salt was. The floorboards are cleaner here than anywhere else in the library.', made: true }] : [
        { who: '', say: 'You kneel down in the doorway, and uncork the ink. What do you want the ward to keep out?', made: true },
        { menu: [['harm', 'Anybody who means harm.'], ['damp', 'Damp.'], ['noise', 'Noise. (It\'s a library)']].map(([id, label]) => ({ label, leave: true, then: [{ rune: { id: 'ward', dc: 5, label: 'Ward the library door', once: 'warddoor' }, away: [],
          pass: [{ do: () => { S.flags.warded = true; S.flags.wardFor = id; } }, { who: '', say: 'You go all the way round, and shut the door. The one rune becomes a row of small ones, running from wall to wall. They shimmer, and then they settle.', fx: 'sigil' },
            { who: '', say: 'Nothing looks different. But you notice that you\'ve been holding your shoulders up round your ears since you came upstairs, and now you\'ve stopped.' }, { do: () => api.setQuest('damp', 10) }],
          fail: [{ who: '', say: 'The last bit of the line doesn\'t meet the first bit, so it isn\'t a ward. It\'s a drawing of a snail. You wipe it off.' }] }] })).concat([{ label: 'Leave it for now.', leave: true }]) }];
      if (q === 5) return [{ who: '', say: 'You find the gap in the line of salt, and uncork the ink.', made: true }, { rune: { id: 'mend', dc: 5, label: 'Mend the line of salt', once: 'salt' }, away: [],
        pass: [{ who: '', say: 'You draw the stitch across the gap. The grains on each side of it lean towards each other, and then they\'re touching. The line\'s whole.', fx: 'shimmer' },
          { who: '', say: 'You take hold of one end, and it lifts off the floor in one piece, like a thread out of a hem. You wind it up, and put it in your pocket.' },
          { do: () => { S.flags.saltGone = true; api.give('saltthread'); api.setQuest('damp', 6); } }, { who: '', say: 'Behind you, the light from the landing walks straight into the far room.' }],
        fail: [{ who: '', say: 'The grains shuffle about, and end up with the gap in a different place. You wipe off the ink, and wait for them to settle.' }] }];
      if (!S.flags.landingLit && !api.sees() && !api.runeLit()) return [{ who: '', say: 'There\'s something gritty on the floor, all the way across the doorway. It\'s too dark to see what it is.', made: true }];
      return [{ who: '', say: 'It\'s a line of salt, right across the doorway, laid by somebody in a hurry. There\'s a gap in it, and the floor\'s scorched in the gap. You try to sweep it up with your foot. It won\'t move.', src: 'Sessions/Session Eight.md' },
        ...(q === 4 ? [{ who: '', say: 'Penny might know what to do about it. She\'s down the stairs, at the writing desk.' }] : [])];
    }],
    farlamp: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.stacksLit) return [{ who: '', say: 'The lamp\'s lit. All the lamps in here are one long sentence, and you wrote the first word of it.', made: true }];
      if (q < 6) return [{ who: '', say: S.flags['rune:light'] ? 'You draw the light rune on this lamp. It glimmers, once, and goes out. A rune needs a bit of light to work on, and none of it\'s getting past the salt in the doorway.' : 'It\'s another lamp with a rune cut into the glass, and it\'s out as well.', made: true }];
      return [{ who: '', say: 'The light from the landing reaches this lamp now. You uncork the ink.', made: true }, { rune: { id: 'light', dc: 4, label: 'Light the library', once: 'stacks' }, away: [],
        pass: [{ do: () => { S.flags.stacksLit = true; } }, { who: '', say: 'The lamp lights. The next lamp sees it, and lights too, and then so does the last one. All over the room, books shuffle back from the edges of their shelves.', fx: 'shimmer' },
          { who: '', say: 'Now you can see what\'s in the middle of the floor. It\'s a mushroom. It\'s bigger than you are, and it\'s come up through the floorboards.', src: 'Sessions/Session Eight.md' }, { do: () => api.setQuest('damp', 7) }],
        fail: [{ who: '', say: 'The lamp flickers, and goes out again. A book on the shelf behind you sighs. You wipe off the ink.' }] }];
    }],
    floorshroom: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.shroomStay) return [{ who: '', say: 'The floorboards fit neatly round the foot of the mushroom, and it\'s stopped growing. Somebody\'s left a cushion under it, and a book, face down.', made: true }];
      const mendFloor = (end) => ({ rune: { id: 'mend', dc: 5, label: 'Mend the library floor', once: 'floor' }, away: [],
        pass: [{ do: () => { S.flags[end] = true; } }, { who: '', say: end === 'shroomStay' ? 'You draw the stitch on the boards. They creak, and close up round the foot of the mushroom, as neatly as a collar. It stops growing. It looks quite relieved.' : 'You draw the stitch across the hole. The boards creak, stretch, and lie down side by side again, as if nothing had ever come up between them.', fx: 'shimmer' }, { do: () => api.setQuest('damp', 8) }],
        fail: [{ who: '', say: 'One board mends itself to the wrong board. You wipe off the ink, and they let go of each other.' }] });
      if (S.flags.shroomOut) return [{ who: '', say: 'There\'s a hole in the floor, where the mushroom was. You uncork the ink.', made: true }, mendFloor('shroomGone')];
      if (q !== 7) return [{ who: '', say: api.sees() || api.runeLit() ? 'There\'s an enormous mushroom in the middle of the room. It\'s come up through the floorboards. You\'d want some proper light before you did anything about it.' : 'There\'s something in the middle of the room. It\'s as big as a cow, and it\'s soft. It\'s too dark to see what it is, so you stop touching it.', made: true }];
      return [{ who: '', say: 'The mushroom\'s pale, and taller than you are. Somebody must have grown it in a great hurry. There are split boards all round the foot of it, and it\'s still growing, very slowly.', made: true }, { menu: [
        { label: 'Keep it. (Mend the floor round it, so that it stops growing)', leave: true, then: [mendFloor('shroomStay')] },
        { label: 'Pull it up. (Then mend the hole in the floor)', leave: true, then: [{ check: { stat: 'con', dc: 6, label: 'Pull up the mushroom', planned: true, pal: 'eats round the bottom of the mushroom', once: 'shroom' },
          pass: [{ do: () => { S.flags.shroomOut = true; } }, { who: '', say: 'You put your arms round the mushroom, and lean back. It comes up with a noise like a boot coming out of mud, and you sit down with it in your lap.', fx: 'thunk' }, { who: '', say: 'Two books come and take it away. You don\'t ask. Now there\'s a hole in the floor.' }, mendFloor('shroomGone')],
          fail: [{ who: '', say: 'You pull, and the mushroom pulls back. It lets out a puff of something that smells of autumn, and you sneeze eleven times.' }] }] },
        { label: 'Leave it for now.', leave: true },
      ] }];
    }],
    stackshelf: [(S, api) => [{ who: '', say: S.flags.stacksLit ? 'The books are nearly all theory, and nearly all about wards. There\'s a gap on the shelf, one book wide. The card in it says "Aspectual Harmonics", and then OUT.' : api.sees() || api.runeLit() ? 'The books are all pressed up against the back of the shelf. You get the feeling that they\'d like somebody to put the lights on.' : 'You run your hand along the shelf, in the dark. Some of the books run away from it.', made: true }]],
    acornshelf: [(S, api) => [{ who: '', say: S.flags.stacksLit || api.sees() || api.runeLit() ? 'Somebody\'s left an acorn on this shelf, between two very large books. It\'s been there long enough for the library to give it a card of its own. The card says A.' : 'You run your hand along the shelf, in the dark. There\'s something small, round and hard on it, which isn\'t a book.', made: true }]],
    teapot: [(S) => [{ who: '', say: S.quests.pot > 3 ? 'It\'s the new teapot. Somebody\'s knitted a cosy for it, with ears.' : 'It\'s a blue and white teapot, very clean. There\'s a label tied to the handle: NEW POT. It\'s been written out more than once.', made: true, learn: ['tea'] }]],
    shortbread: [(S) => [{ who: '', say: S.flags.hadShortbread ? 'You\'ve had your piece. You have another.' : 'The shortbread\'s still warm. It\'s laid out for two hundred people. You\'re the first.', made: true }, { do: () => { S.flags.hadShortbread = true; } }]],
    sinkcard: [(S) => [
      { who: '', say: 'There\'s a card over the sink. WASH ALL POTS AT ONCE. NO EXCEPTIONS. By order, Groundskeeping. It\'s signed "E. Crome".', made: true },
      ...(onPot(S, 'card') ? [{ who: '', say: 'So Alby washed the pot because a card told him to. Mr Crome signed that card, and now Mr Crome wants to know who\'s responsible.' }, potFound('card')] : []),
    ]],
    portersbook: [(S) => [
      { who: '', say: 'It\'s the porters\' book. Every porter signs it, with the time, and where they\'re going.', made: true },
      ...(onPot(S, 'book') ? [
        { who: '', say: 'You turn back to the morning of the poisoning. "Half past seven, A. POTTLE, THE QUAD, SWEEPING." Then "Nine, A. POTTLE, MESS HALL, POTS." The ink\'s the same age as the lines around it. Nobody added it later.' },
        { who: '', say: 'So Alby wasn\'t in the mess hall at eight. The book doesn\'t say who was.' }, potFound('book'),
      ] : [{ who: '', say: 'There\'s only one name in it for today. A. POTTLE. That\'s Alby.' }]),
    ]],
    // the Red Line
    door: [(S, api) => {
      const id = api.door(), left = S.items.parcel || 0;
      if (id === 'missed') {
        const eat = [{ do: () => { api.take('parcel'); S.flags['fed:missed'] = true; } }];
        if (S.flags['fed:missed']) return [{ who: '', say: 'You can hear a frying pan, and somebody humming.' }];
        if (S.flags.missedTold && left) return [
          { who: '', say: 'You say the parcel\'s from Bill, and that he\'s sorry. You don\'t say that he told you not to say so.' },
          { who: 'Behind the boards', say: 'Bill said that? He\'d never say that.' },
          { who: 'Behind the boards', say: 'Well. Tell him we only boarded up the window because glass costs too much. We\'re still here.' }, ...eat,
          { if: (S2) => S2.quests.doors >= 3, then: [{ do: () => api.shift('families', 1, 'You took a parcel to the house that Bill had missed.') }] },
        ];
        return [
          { do: () => { S.flags.missedMet = true; } },
          { who: 'Behind the boards', say: left ? 'Is that the meat? No. No, it\'ll be for next door. It was for next door last time.' : 'If it\'s about the meat, you want next door. It\'s always for next door.' },
          { if: () => left > 0, then: [{ menu: [
            { label: 'Give them this parcel. (You\'ll be one short)', leave: true, then: [...eat, { who: 'Behind the boards', say: 'Are you sure? You\'ll be one short.' }, { who: '', say: 'The parcel goes in between two boards, one corner at a time.' }] },
            { label: 'I\'ll tell Bill about you.', leave: true, then: [{ who: 'Behind the boards', say: 'Don\'t make a fuss. He\'ll only bring us a whole pig.' }] },
          ] }] },
        ];
      }
      if (S.flags['fed:' + id]) return [{ who: '', say: 'There\'s a very good smell coming under the door.' }];
      if (S.quests.doors !== 2) return [{ who: '', say: 'Somebody lives here. You have no reason to knock.' }];
      if (!left) return [{ who: '', say: 'You haven\'t got a parcel left for this door. Bill may have one more.' }];
      return [...doors[id], { do: () => { api.take('parcel'); S.flags['fed:' + id] = true; } },
        { if: (S2) => fed(S2) === 5, then: [{ who: '', say: 'That\'s the last of the five doors. Go and tell Bill.' }] }];
    }],
    lookout: [{ who: '', say: 'It\'s a crate, worn shiny. If you sit on it, you can see both ends of the street, and nobody at either end can see you.', made: true }, { survey: 'lookout' }],
    kitchens: [{ who: '', say: 'There\'s a door behind these crates, with warm air coming under it, and after all that sawdust and sausage it smells of hot sugar. Somebody in there always wanted to be a confectioner.', src: 'Lore/Factions.md#the-butcher' }, { survey: 'kitchens' }],
    press: [{ who: '', say: 'It\'s a printing press, and it\'s still warm. The last sheet it printed is a recipe for soup, with a paragraph in the middle that isn\'t about soup.', fx: 'press', made: true }],
    cat: [{ who: '', say: 'The Don\'s cat is warm from the fire, and smells faintly of cigar. It lets you scratch it behind one ear, and then turns its head round so that you can do the other.', src: 'NPC Sheets/Don Aldo Zuccaro.md', fx: 'purr' }],
    mug: [{ who: '', say: 'The mug on this crate says B. GROUNDSHAKER. It\'s been washed, and there isn\'t a speck of dust on it, but nobody\'s drinking out of it.', made: true, learn: ['bartholomew'] }],
    track: [{ who: '', say: 'There\'s a rune every hand\'s width along the rail. They push up at the runes under the cars, and the cars push back, and you can feel the hum of it through your boots.', src: 'Lore/New Squishnesta.md#the-trains', fx: 'sigil' }],
    cartable: [(S) => (S.flags.tableBare ? [{ who: '', say: 'This was Bramblebeard\'s table. With the cloth off it\'s a cargo car again, sticky rings and all, and it\'s yours. Phineas is waiting to take it to the river.', made: true }] : [
      { who: '', say: 'A cargo car, laid for company. There\'s a checked tablecloth over the middle, four mugs, and a big jar of something made from honey that you can smell from here. One of the mugs has a bite out of it.', made: true },
      ...(S.quests.bridge === 1 ? [{ who: '', say: 'This is the car that Phineas is missing, and it\'d reach right across the gap in the bridge. Bramblebeard sees you measuring it by eye, and moves his mug a little closer to himself.', made: true }] : []),
    ])],
    cargocar: [{ who: '', say: 'An open stone basin the size of a cottage, floating just clear of the ground. You put a hand on it, and it leans into you, the way a cow does.', src: 'Lore/New Squishnesta.md#the-trains', fx: 'sigil' }],
    tallfence: [{ who: '', say: 'The fence is ten foot high and none too sturdy. You touch one plank, and the creak goes all the way round the yard.', src: 'Lore/Places/The Red Line Depot.md', fx: 'creak' }],
    feast: [
      { if: (S) => !S.flags.sawFeast, then: [
        { who: '', say: 'There\'s a long table in the middle of the road. Somebody gives you a plate. Then they take it off you, and give it back with more on it.', src: 'Lore/Factions.md#feast-week', made: true, learn: ['feast'] },
        { who: '', say: 'Two people who plainly can\'t stand each other are passing the salt.', src: 'Lore/Factions.md#feast-week' },
        { do: (S) => { S.flags.sawFeast = true; } },
      ], else: [{ who: '', say: 'It\'s the long table in the middle of the road. Somebody moves up to make room for you.', made: true }] },
      { menu: [{ label: 'Sit down. (Alone, or with other players)', leave: true, then: [() => [tableGame]] }, { label: 'Not just now.', leave: true }] },
    ],
    sugar: [{ who: '', say: 'It\'s a heap of sweets that somebody swept up and left. They\'ve melted together in the wet. There\'s a wasp in it that\'s given up.', src: 'Lore/Places/The Red Line.md' }],
    well: [
      { who: '', say: 'It\'s an old stone well, worn smooth on top by people leaning on it. There\'s a dent in the rim where one person always sits. Nobody\'s sitting in it now.', src: 'Sessions/Session Four.md' },
      { look: { id: 'well', label: 'Look down the Well', none: 'It is dark, and it is a well.',
        tiers: [
          [5, 'You drop a pebble. You do not hear it land.'],
          [10, 'You are still listening when you hear a pebble land. It sounds as if it landed next to you.'],
          [15, 'There are stars at the bottom. You look up. It is not the same sky.'],
        ] } },
    ],
    // the party's camp
    campfire: [
      { who: '', say: 'Somebody has built this fire to last. Somebody moves over, and there is room.', fx: 'crackle', made: true },
      { menu: [
        { label: 'Sleep here.', leave: true, then: [
          { do: (S, api) => { api.rest(); return api.travel('lake', 33, 12, 2, 'You sleep warm, and wake mended. In the morning you go back up the road, with the smoke still rising behind you.'); } },
        ] },
        { label: 'Just sit a while.', leave: true, then: [{ who: '', say: 'The fire crackles. The stars are very bright.', src: 'Sessions/Session Eleven.md' }] },
      ] },
    ],
    tents: [{ who: '', say: 'A tent. It is somebody else\'s tent.', made: true }],
    packs: [
      { who: '', say: 'Rope, salt, a great deal of goose, and a parachute.', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'The parachute has been sewn by two people. One of them has gone back over the other one\'s stitches.', src: 'Sessions/Session Eleven.md' },
    ],
    squirrels: [{ who: '', say: 'Five squirrels, asleep in a heap. One of them is bald.', src: 'Player Sheets/Lark Myca Roux.md' }],
    horse: [{ who: '', say: 'A horse. It keeps one ear on the goose.', fx: 'whicker', made: true }],
    horsescar: [
      { who: '', say: 'This one has a scar the length of its belly, and the scar is writing.', fx: 'whicker', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'It is alive, and it has opinions about being ridden.', src: 'Sessions/Session Eleven.md' },
    ],
    goosefriend: [{ who: '', say: 'Twelve feet of goose, more or less, with its head half under its wing. The part of the bill you can see has teeth.', fx: 'goosesnore', src: 'NPC Sheets/Untitled Goose Friend.md' }],
    rick: [(S, api) => {
      if (S.flags.gooseGone) return [{ who: '', say: 'The hayrick has a dent in the top the size of a cart. It\'s still warm.' }];
      const q = S.quests.goose || 0;
      const see = { who: '', say: 'A goose is sitting on the hay. It\'s half as tall again as the farmhouse door, and its pupils are different sizes.', fx: 'honk', src: 'NPC Sheets/Untitled Goose Friend.md' };
      if (q < 2) return [see, { who: '', say: 'There\'s a farmer over there who\'d like to talk about it.' }];
      return [see, { menu: [
        { label: 'Show the goose its egg. (Charisma)', if: () => api.has('egg'), leave: true, then: [
          { check: { stat: 'cha', dc: 5, label: 'Show the goose its egg', planned: true },
            pass: gooseHome('The goose looks at the egg. It looks at the hay. Then it gets down, with dignity, and follows the egg.'),
            fail: [{ who: '', say: 'The goose looks at the egg, and then at the hay, and stays with the bigger one.' }] },
        ] },
        { label: 'Lay a trail of squash. (Intelligence)', if: () => api.has('squash'), leave: true, then: [
          // A beast has Intelligence d4: "a lure, trap or false trail works" (Stat Blocks, Beast).
          { check: { stat: 'int', dc: 5, label: 'Lead a goose with squash', planned: true },
            pass: [{ do: () => api.take('squash') }].concat(gooseHome('You drop one squash every ten paces, heading east, toward the lake. The goose finds the first one by luck, and the rest on purpose.')),
            fail: [{ who: '', say: 'You leave the first squash too close. The goose eats it without getting up.' }] },
        ] },
        { label: 'Talk to the goose. (Charisma)', leave: true, then: [
          // "They can be talked to and tamed one at a time" (Untitled Goose Friend).
          { sum: { stat: 'cha', target: 25, enemy: 'goose', label: 'Talk to the goose',
            lines: ['You tell the goose, kindly, that this is hay.', 'Either the goose is listening, or it\'s about to bite you. Its face looks the same for both.', 'You ask the goose where it lives. It looks east, toward the lake.', 'You say the word "egg". The goose stands up.'] },
            win: gooseHome('You start walking, still talking. After a while you hear very large feet behind you.'),
            lose: [{ do: () => api.carriedOut('lastfarm', 15, 9, 1) }, { who: 'Farmer', say: 'I pulled you out by the belt. The goose let me. I think it was sorry.' }] },
        ] },
        { label: 'Drive it off. (Prowess)', leave: true, then: [
          { battle: 'goose',
            win: [
              { do: (S2) => { S2.flags.gooseGone = true; S2.flags.gooseDriven = true; S2.quests.goose = 4; } },
              { who: '', say: 'The goose takes off, badly, through the top of a hedge. It flies away east with one wing low.' },
            ],
            lose: [{ do: () => api.carriedOut('lastfarm', 15, 9, 1) }, { who: 'Farmer', say: 'I pulled you out by the belt. The goose has gone back to the hay. I think it\'s telling the hay about you.' }] },
        ] },
        { label: 'Leave the goose alone.', leave: true },
      ] }];
    }],
    nest: [(S, api) => {
      if (S.flags.gooseHome || S.flags.eggSat) return [{ who: '', say: S.flags.gooseUp && !S.flags.eggSat ? 'The goose is on its nest. The other goose is out on the water, swimming round and round. It seems happy.' : 'The goose is on its nest. It hisses at you, but only out of good manners.', fx: 'honk' }];
      if (S.flags.eggTaken) return api.has('egg') ? [
        { who: '', say: 'The nest is empty. You have the egg.' },
        { menu: [
          { label: 'Put the egg back.', leave: true, then: [{ do: (S2) => { S2.flags.eggTaken = false; api.take('egg'); } }, { who: '', say: 'You put the egg back, and heap goose down round it.' }] },
          { label: 'Keep it warm a while longer.', leave: true },
        ] },
      ] : [{ who: '', say: 'It\'s an empty nest.' }];
      return [
        { who: '', say: 'It\'s a nest of branches, wide enough to park a cart in. Giant geese nest by water.', src: 'NPC Sheets/Untitled Goose Friend.md' },
        { who: '', say: S.flags.gooseDriven ? 'There\'s one egg in it. There are fresh goose prints round the nest. Something came back, but it didn\'t sit down.' : 'There\'s one egg in it, the size of a bucket. It isn\'t quite cold. Nobody\'s sitting on it.', made: true },
        { do: () => api.reach('goose', 3) },
        { menu: [
          { label: 'Take the egg, and keep it warm. (The goose might want it)', if: (S2) => !S2.flags.gooseDriven, leave: true, then: [
            { do: (S2) => { S2.flags.eggTaken = true; api.give('egg'); } },
            { who: '', say: 'You button your coat round the egg. You look ridiculous, and it\'s worth it.' },
          ] },
          { label: 'Heap goose down round the egg.', if: (S2) => !!S2.flags.gooseDriven, leave: true, then: [{ who: '', say: 'You do what you can to keep it warm. You aren\'t a goose.' }] },
          { label: 'Leave the nest alone.', leave: true },
        ] },
      ];
    }],
    carcass: [
      { who: '', say: 'It\'s a dead goose, or what\'s left of one. It\'s been neatly butchered for the meat.', src: 'Sessions/Session Eleven.md' },
      { look: { id: 'carcass', label: 'Look over the dead geese', src: 'Sessions/Session Eleven.md', none: 'You find feathers. A great many feathers.',
        tiers: [
          [5, 'Two of the geese have bread packed down their throats. They didn\'t eat it. Somebody packed it in.'],
          [10, 'One goose has no head. There\'s shot in the reeds behind where it stood.'],
          [15, 'Every skull has been opened with care, and one small thing\'s been taken out of each. Somebody knew just where to cut.'],
        ] } },
    ],
    heaps: [(S, api) => {
      if (S.flags.gooseUp) return [{ who: '', say: 'There are three heaps of leaves, and all of them are flat now.', made: true }];
      if (S.quests.goose2 !== 1) return heapsLook;
      const up = (end, tail) => [
        { do: () => { S.flags.gooseUp = true; S.flags.goose2End = end; api.setQuest('goose2', 2); } }, ...tail,
        ...(S.flags.gooseHome ? [{ who: '', say: 'The second goose wobbles down to the water and gets in. The first one looks over from its nest and makes a noise you\'ve never heard from a goose. It isn\'t a honk. It\'s about a third of one.', fx: 'honkfar' }]
          : [{ who: '', say: S.flags.eggTaken ? 'The goose goes to the nest and looks in. It\'s empty. Then the goose looks at you. You undo your coat, and give back the egg.' : 'The goose goes down to the water and finds the nest, and the egg that nobody\'s sitting on. It looks round, to see if the egg belongs to anybody.' },
            { who: '', say: 'The goose sits down on the egg and shuffles until it\'s comfortable. That\'s settled, then.', fx: 'honkfar' }, { do: () => { if (S.flags.eggTaken) api.take('egg'); S.flags.eggTaken = false; S.flags.eggSat = true; } }]),
      ];
      return [
        { who: '', say: 'The third heap of leaves goes up and down. There\'s a goose asleep under it. The end of its bill sticks out, with frost on it.', fx: 'goosesnore' },
        { menu: [
          { label: 'Ask the other goose to help. (The one on the nest)', if: () => !!S.flags.gooseHome, leave: true, then: [
            { who: '', say: 'You walk up to the nest, and tell a goose, out loud, that you could do with some help.' },
            { who: '', say: 'The goose looks at you, and then at its egg, and then at you again. It gets up off the nest, and waits. You understand what it wants.' },
            { check: { stat: 'cha', dc: 5, label: 'Sit on an egg, convincingly', planned: true, lie: true },
              pass: [{ who: '', say: 'You sit on the egg, and shuffle until you\'re comfortable. The goose watches you do it, nods once, and goes.' }],
              fail: [{ who: '', say: 'You sit on the egg. The goose comes back twice to move you into a better position. Then it goes.' }] },
            { who: '', say: 'You sit there for two hours. It\'s surprisingly restful. At some point you notice that you\'ve hissed at a duck.', made: true },
            { do: () => up('friend', [{ who: '', say: 'Over in the clearing, the goose stands by the heap of leaves, making the same small noise over and over. Then there are two geese.', fx: 'honkfar' }]) },
          ] },
          { label: 'Sit with the goose until it wakes. (All night)', leave: true, then: [
            { who: '', say: 'You sit down against the goose. It\'s like leaning on a warm hill. You pull some of the leaves over yourself.' },
            { check: { stat: 'con', dc: 6, label: 'Stay awake', planned: true },
              pass: [{ who: '', say: 'You stay awake the whole night. At about four, the goose starts to run in its sleep. You put a hand on it, and it stops.' }],
              fail: [{ who: '', say: 'You\'re asleep before it\'s dark. You wake up once. Somebody has moved the leaves so that they cover you as well.' }] },
            { do: () => api.overnight() },
            { do: () => up('friend', [{ who: '', say: 'In the morning, the goose has one eye open. It looks at you for a long time, the way you look at the ceiling in a strange house. Then it gets up, very carefully, so as not to disturb you.' }]) },
          ] },
          { label: 'Hold a squash under its nose. (It\'ll wake up at once)', if: () => api.has('squash'), leave: true, then: [
            { do: () => api.take('squash') }, { who: '', say: 'For a while, nothing happens. Then the bill twitches. Then the squash is gone, and the goose is awake. It doesn\'t know where it is, and you\'re the nearest person to blame.', fx: 'honk' },
            { sum: { stat: 'cha', target: 20, enemy: 'goose', label: 'Calm the goose down',
              lines: ['You tell the goose that it\'s been asleep. It takes this badly.', 'You tell the goose what day it is. It hadn\'t asked.', 'You tell the goose there\'s a lake nearby. It turns its head, and sees the lake.', 'You tell the goose that you\'re going to stop talking now, and you do. That was all it wanted.'] },
              win: [{ do: () => up('woken', [{ who: '', say: 'The goose stands there, and calms down, and steams a bit.' }]) }],
              lose: [{ do: () => up('woken', [{ do: () => api.carriedOut('lake', 12, 13, 2) }, { who: '', say: 'When you wake up, you\'re on the road. The goose carried you there. It\'s put leaves on you, too.' }]) }] },
          ] },
          { label: 'Let the goose sleep a bit longer.', leave: true },
        ] },
      ];
    }],
    darkturf: [
      { who: '', say: 'There\'s a patch of dark turf the size of a table. Something was cut open here.', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'Hoofprints lead away from it. Whatever it was, somebody mended it, and it got up and walked away.' },
    ],
    board: [{ open: 'board' }],
    chronicle: [
      { who: '', say: 'It\'s a fat ledger on a stand. Somebody\'s been writing down what four strangers got up to.', learn: ['party'] },
      { open: 'codex:sessions' },
    ],
    finnegan_table: [
      { who: '', say: 'There\'s a card on the table: RESERVED. F. BRAMBLEBUSH, CONTRACTS. It\'s gathered dust.', learn: ['finnegan'], src: 'Lore/Places/The Tavern.md' },
      { who: '', say: 'A flyer\'s pinned beside it, for a job. It says to fetch one sealed envelope from the tavern in Hamlet, a long day\'s walk north-west. It doesn\'t say what it pays.', src: 'Sessions/Session Zero.md' },
      { who: '', say: 'Somebody\'s written TAKEN across the flyer.' },
    ],
    // You can adopt a squirrel from the top (Ash asked for it). It rides in your bag, and `pal` on a check is what it does to help.
    squirreltree: [
      { who: '', say: 'This is the squirrel tree. It\'s a landmark on the long walk to Hamlet.', src: 'Lore/Places/The Squirrel Tree.md' },
      (S) => (!S.flags.climbed ? [
        { menu: [
          { label: 'Climb the tree. (Prowess)', leave: true, then: [
            { check: { stat: 'pro', dc: 8, label: 'Climb the squirrel tree', planned: true, once: 'squirreltree' },
              pass: [
                { who: '', say: 'From the top you can see Hamlet. It\'s a handful of roofs on the corner of a brook, under a shiny mist.', src: 'Sessions/Session Zero.md' },
                { do: (S2) => { S2.flags.climbed = true; } },
                adopting,
              ],
              fail: [{ who: '', say: 'You get as far as the first branch. A squirrel watches you come back down.' }] },
          ] },
          { label: 'Walk on.', leave: true },
        ] },
      ] : S.flags.squirrel ? [{ who: '', say: `${S.flags.squirrel} puts its head out of your bag, and looks up at the tree. Then it goes back in.`, made: true }]
        : S.flags.squirrelShy !== undefined && !later(S, 'squirrelShy') ? [{ who: '', say: 'You can hear squirrels up there, but they\'ve all gone in for the day. You could come back tomorrow, and try again.', made: true }] : [
          { menu: [
            { label: 'Climb back up to the squirrels.', leave: true, then: [{ who: '', say: 'You know the way now, and you go straight up.' }, adopting] },
            { label: 'Walk on.', leave: true },
          ] },
        ]),
    ],
    swarm: [(S, api) => {
      if (S.flags.swarmCleared) return [
        { who: '', say: 'There\'s a mushroom the size of a small tree, up through the floor. The little toadstools are gone.' },
      ];
      if ((S.quests.floor || 0) < 2) return [
        { who: '', say: 'There\'s a mushroom the size of a small tree, up through the floor. All round it, the boards are thick with toadstools.' },
        { who: '', say: 'They turn, very slightly, to look at you. You should talk to Matthew Barley first.' },
      ];
      const won = [
        { do: (S2) => { S2.flags.swarmCleared = true; api.setQuest('floor', 3); } },
        { who: '', say: 'The boards are clear. The big mushroom stays where it is. Go and tell Matthew Barley.' },
      ];
      const lost = [
        { do: () => api.carriedOut('barley', 7, 7, 3) },
        { who: 'Matthew Barley', say: 'I dragged you out by the boots. Sit down a while. Those toadstools aren\'t going anywhere.' },
      ];
      return [
        { who: '', say: 'The toadstools turn, very slightly, to look at you.', fx: 'puff' },
        { menu: [
          { label: 'Wade in and fight them. (Prowess)', leave: true, then: [{ battle: 'toadstools', win: won, lose: lost }] },
          { label: 'Talk them into leaving. (Charisma)', leave: true, then: [
            { sum: { stat: 'cha', target: 20, enemy: 'toadstools', label: 'Talk the toadstools into leaving',
              lines: [
                'You crouch at the edge of the hole and start talking. You can\'t tell if toadstools have ears.',
                'A few of the caps tilt toward you. You keep going.',
                'You\'ve got their full attention now, which is worse.',
                'You start making promises on Matthew\'s behalf.',
              ] },
              win: [{ who: '', say: 'The toadstools listen. One by one, they fold their caps and go back down the hole.', made: true }].concat(won),
              lose: lost },
          ] },
          { label: 'Not yet.', leave: true },
        ] },
      ];
    }],
  };

  // ------------------------------------------------------------ the Board
  const flyers = [
    { id: 'spells', quest: 'spells', when: (S) => S.flags.bridged, mark: ['college', 'candywood'], learn: ['runes', 'redlady'], title: 'YOU, TOO, COULD DO MAGIC', from: 'The six schools of the College of Mages, jointly, after some argument',
      body: 'Every school will teach one small spell to any member of the public who can already do a bit. There are three ways to do a bit. You can understand it: see Penny, in Abjuration. You can overwhelm it: see Jeff, in the long hall. You can ask somebody for it. We don\'t know who you\'d see about that. People come back from the candy forest talking about a woman in red.',
      tag: 'New for the game', note: 'The three ways, and what each one rolls, are canon (Lore/Magic System.md), and so is the Red Lady. The six small spells are made up. Casting is something that anybody can learn, whatever they are.' },
    { id: 'bigrune', quest: 'bigrune', when: (S) => !!S.flags['rune:light'], mark: ['college'], learn: ['runes'], title: 'WANTED: SOMEBODY\'S OTHER HAND', from: 'Penny, the writing desk, Abjuration, the College',
      body: 'I want to write a greater rune, and it takes two people. I\'m one. You don\'t have to be a wizard. You do have to be able to draw a line and then let go of it. It would light up the whole quad for a night. I\'ve got the ink.',
      tag: 'New for the game', note: 'It\'s canon that a serious working is countersigned by other wizards (Lore/Magic System.md). The greater light rune, and that it takes two people to draw one, are made up.' },
    { id: 'depart', quest: 'depart', when: (S) => S.flags.bridged, mark: ['college', 'camp'], learn: ['dean', 'lenses'], title: 'HELP WANTED, WITH A DEPARTMENT', from: 'Alistrassa, Underdean of Karmic Restoration, the College (away)',
      body: 'I have six weeks to build a department, and I am not there. My list is on the back of this, and Penny, in Abjuration, has a copy. It is a short list. There is no danger, except from the stairs. Please do not touch the lenses in the drawer, unless you are going to be careful.',
      tag: 'New for the game', note: 'It\'s canon that Alistrassa is an underdean, and has six weeks to build a department from nothing (Session Nine). The list is made up. Whether the Dean gives her a seal, so that she can hire somebody, is for the table to find out.' },
    { id: 'overdue', quest: 'overdue', when: (S) => S.flags.bridged, mark: ['college', 'camp'], learn: ['snarfa'], title: 'OVERDUE', from: 'Jeremy, a librarian, the public reading room, the College',
      body: 'Four of our books are late. Two of the people who have them are no use to me: one\'s asleep, and one\'s left the City. Somebody go and get them. I\'m not asking nicely. I\'m not asking at all. It says so on the card.',
      tag: 'New for the game', note: 'Jeremy the rude librarian, and Aspectual Harmonics, are from Session Seven. It\'s canon that Alistrassa sent for that book. The other three are made up.' },
    { id: 'figures', quest: 'figures', when: (S) => S.flags.bridged, mark: ['college'], learn: ['figures'], title: 'WANTED: SOMEBODY WHO CAN COPY', from: 'A perfectly ordinary student, the public reading room, the College',
      body: 'Must have neat handwriting, a good memory, and no connection with the City Council. I haven\'t got any connection with the City Council either. Look for the moustache.',
      tag: 'New for the game', note: 'Ada Crane, her disguise, and figures that change from one day to the next are from Sessions Six and Seven. The witness is made up. The game doesn\'t say why they change, because the table hasn\'t found out.' },
    { id: 'hours', quest: 'hours', mark: ['redline', 'depot'], learn: ['hours'], title: 'SIX HOURS. WE WANT THEM.', from: 'The night shift, the Red Line Depot',
      body: 'One night last week, the moon stood still for six hours, and we went on working. We want paying for it. Did you see it? Do you know somebody who did? Come to the depot and ask for Dagny. We\'re awake.',
      tag: 'New for the game', note: 'It\'s canon that the moon didn\'t move for six hours, one night at the depot, and that there was a party. The night shift, the pay office and the witnesses are made up. The game doesn\'t say why the moon stopped, because nobody in it knows.' },
    { id: 'piano', quest: 'piano', when: (S) => S.flags.bridged, mark: ['redline', 'college'], learn: ['piano'], title: 'TWO PEOPLE WANTED. ONE PIANO.', from: 'Mrs Hallow, the mess hall, the College',
      body: 'I\'ve bought a piano on the Red Line, and it needs carrying to the College. See Minnie Crotchet, in the yard by the Well. Two silver, and five copper more for every key that still works when it gets here. I\'ll count them.',
      tag: 'New for the game', note: 'The mess hall, laid for two hundred with nobody in it, is canon. The cook, the piano, and everybody who carries it are made up. You can do this job by yourself, but it goes better with other players.' },
    { id: 'floor', quest: 'floor', mark: ['hamlet'], learn: ['floor'], title: 'FLOOR', from: 'M. Barley, the tavern, Hamlet',
      body: 'Help wanted. There are toadstools coming up through my tavern floor. Not the giant mushroom, I can live with that. Fair pay. No wizards.',
      tag: 'New for the game', note: 'Grown from one line in the vault: "the tavern floor has not recovered."' },
    { id: 'goose', quest: 'goose', mark: ['lastfarm'], learn: ['geese'], title: 'GOOSE', from: 'The last farm, on the Forest road',
      body: 'There\'s a goose sitting on my hay. It isn\'t a normal goose. Fair pay to whoever takes it away. Don\'t wear white.',
      tag: 'New for the game', note: 'Grown from Session Eleven: three geese were laid under leaves in a clearing, and one of them went on with the party.' },
    { id: 'rope', quest: 'rope', mark: ['college', 'caves'], learn: ['dig'], title: 'A STEADY HAND', from: 'Lartha, front desk, Divination, the College',
      body: 'Wanted, somebody to draw a map of some tunnels. They\'re dark, and there are a lot of them, and nobody\'s done it properly. You\'ll be fine. We looked.',
      tag: 'New for the game', note: 'The caves, the College\'s digs, and Lartha at her desk are canon. The tunnels, the survey and what\'s in them are made up, and how far down it goes is John\'s to decide.' },
    { id: 'washed', quest: 'washed', mark: ['tanners', 'college'], learn: ['admiral'], title: 'LOST', from: 'Tuck Welt, the Tanners, aged 7 and a bit',
      body: 'ONE ADMRAL. He is green and he is slow. He went down the drane in the big rain. He can swim but he dosent like it. Reward 4 copper and a buton.',
      tag: 'New for the game', note: 'It\'s canon that the sewers run into the caves. The Welts, the tortoise and whoever has been looking after him are made up.' },
    { id: 'doors', quest: 'doors', mark: ['redline', 'bills'], learn: ['bill', 'feast'], title: 'HANDS WANTED', from: 'B. Butcherson, High Class Butcher, the Red Line',
      body: 'It\'s Feast Week, and I need somebody to carry parcels of meat round to my neighbours. There\'ll be pie. Come over the red brick, past the Well, and follow your nose. Not that smell. The other one.',
      tag: 'New for the game', note: 'Feast Week is canon, and so is free meat at Bill\'s. The parcels, and the door he missed, are made up. So are Bill\'s words.' },
    { id: 'blank', quest: 'blank', mark: ['redline'], learn: ['maps'], title: 'SURVEYOR WANTED', from: 'The College\'s mapmakers. See the assistant, on this square',
      body: 'Wanted, somebody to draw the Red Line for the City map, which at present says it\'s of no interest. Must own boots. Please be discreet when asking questions, but not when drawing.',
      tag: 'New for the game', note: 'It\'s canon that the official map has nothing there. The job, the people who want the map, and all four endings are made up. They stay inside the game unless John wants them.' },
    { id: 'maps', title: 'MAPS', from: 'The General Store, on this square',
      body: 'Squishnestashire on one side and the City on the other, by the College\'s own mapmakers. Complete and correct. Fifty copper.',
      tag: 'New for the game', note: 'It\'s canon that official maps leave out the Red Line. The shop, the price and the boast are made up.' },
    { id: 'road', title: 'NOTICE', from: 'By order of the City',
      body: 'The road between the College and the Castle is closed until further notice. So is the bridge over the Brightwater.',
      tag: 'From the table, Session Six', note: 'Somebody blew up the road, and dropped a bridge over the Brightwater.' },
    { id: 'chit', quest: 'chit', when: (S) => S.flags.bridged, mark: ['college'], learn: ['chits'], title: 'VISITORS WELCOME', from: 'The visitor desk, the public reading room, the College',
      body: 'The reading room is open to the public. We don\'t think the public knows. Come and ask us for a book, on any subject.',
      tag: 'New for the game', note: 'The reading room, its visitor desk and how chits work are canon. The mix-up, and everybody in it but Martha, are made up.' },
    { id: 'damp', quest: 'damp', when: (S) => S.flags.bridged, mark: ['college'], learn: ['darkroom'], title: 'DAMP IN THE LIBRARY', from: 'The porters, Abjuration, the College',
      body: 'We have damp in the Abjuration library. It puts the lamps out. Somebody is wanted to go up and look at it. It is only damp. Fair pay. Ask for Mr Dunnage, by the stairs. (It isn\'t damp. Ask for Penny. P.)',
      tag: 'New for the game', note: 'The night that the lights went out in the Abjuration library is from Session Eight, and so are the salt and the mushroom. That they\'re still there, and the porter who calls it damp, are made up. The game doesn\'t say what happened that night, because nobody in it knows.' },
    { id: 'dragon', quest: 'dragon', when: (S) => S.flags.bridged, mark: ['college'], learn: ['dragon'], title: 'SECOND OPINION WANTED', from: 'The bench, Transmutation, the College',
      body: 'There\'s an invisible dragon in our crate. (There isn\'t. M.) There is. Come and tell us who\'s right. Fair pay from both of us. (It\'s empty. Bring a coat, it\'s cold in here at night. M.)',
      tag: 'New for the game', note: 'The crate, and what each of them thinks is in it, are from Alistrassa\'s side session. The lid, the bowl and the endings are made up. The game doesn\'t say what\'s in the crate, because it doesn\'t know.' },
    { id: 'bouts', quest: 'bouts', when: (S) => S.flags.bridged, mark: ['college'], learn: ['elementals'], title: 'SOMEBODY TO FIGHT ELEMENTALS', from: 'Fillibus, Conjuration, the College',
      body: 'My students have all gone home, darling, and my elementals are bored. I need somebody for them to fight. Two silver for each one. Wear something you don\'t love.',
      tag: 'New for the game', note: 'Fillibus, his arena and his elementals are canon. The fights, and what each of the four can do, are made up. Their dice are the vault\'s Conjured Thing.' },
    { id: 'petition', quest: 'petition', mark: ['hamlet', 'station'], learn: ['township'], title: 'NAMES WANTED', from: 'An old woman, Hamlet',
      body: 'I have a petition that needs signing in two other villages. It\'s nothing to do with the war. Must be polite, and not mind sitting on cabbages.',
      tag: 'New for the game', note: 'It\'s canon that Hamlet was a township and was dissolved, that it\'s the only village with a name, and that the lines were laid so villages can\'t meet. The petition, the two stops and everybody in them are made up. However it ends, Hamlet isn\'t a township again: that would be John\'s to say.' },
    { id: 'nets', quest: 'nets', mark: ['seaside', 'station'], learn: ['nets'], title: 'ANOTHER PAIR OF HANDS', from: 'H. Brack, the quay, Seaside',
      body: 'There\'s something big stuck in our net, and the train can\'t run until it\'s out. We need help for a day. You\'ll get wet, and it\'ll look at you. Ask the railway if they\'re sending anybody.',
      tag: 'New for the game', note: 'Seaside, its beach, its one passenger train and the sand are canon. So is "minor fishing and whaling off the southwest coast". Everybody there, and what\'s in the nets, are made up. Lugg\'s missing barrel doesn\'t add up, and the game doesn\'t know the answer.' },
    { id: 'pin', title: 'YOUR FLYER HERE', from: 'The custom',
      body: 'Anyone can pin up a flyer. You don\'t need an introduction. If you take one, the job\'s yours.',
      tag: 'How the game grows', note: 'New jobs arrive as flyers. This one is waiting for the next.' },
  ];

  // ------------------------------------------------- the picture cards
  // One in every packet of boiled sweets, and there to be swapped: trade.js has how often each turns up.
  // The last one is never in a packet. Each picture is sixteen by ten, in the colours of `paint`.
  const cards = { made: true, name: 'Twelve Things Seen from the Train',
    paint: { '.': '#a9d8e8', g: '#8fbf5a', G: '#4f7f3c', w: '#fff6e6', k: '#2f2433', b: '#8a5a3a', y: '#e9bd4e', r: '#c2452f', s: '#9a93a8', u: '#4f8fc0', p: '#f0b39a', o: '#e08a2e' },
    set: [
      { id: 'cardcow', name: 'A Cow', text: 'It\'s looking at you. It looked at the train before yours as well.',
        art: '................/................/..kk............/.wwkwwwwkkww..../.wwwwwkkkkwww.../.ppwwwwkkwwww.../...wwwwwwwwww.../gggwwgggggwwgggg/gggkkgggggkkgggg/gggggggggggggggg' },
      { id: 'cardothercow', name: 'A Different Cow', text: 'The printer wants you to know that this isn\'t the same cow.',
        art: '................/................/............kk../....wwbbwwwwbww./...wwbbbbwwwwww./...wwwbbwwwwwpp./...wwwwwwwwww.../ggggwwgggggwwggg/ggggkkgggggkkggg/gggggggggggggggg' },
      { id: 'cardgoose', name: 'A Goose', text: 'It kept up with the train for a mile. Nobody knows what it wanted.',
        art: '................/.....ww........./...oowk........./.....ww........./.....ww....w..../.....wwwwwww..../.....wwwwww...../ggggggwwwwgggggg/gggggggogogggggg/gggggggggggggggg' },
      { id: 'cardhaystack', name: 'A Haystack', text: 'If you look closely, you can see where somebody\'s been asleep in it.',
        art: '................/.......yy......./......yyyy....../.....yyoyyy...../....yyyyyyyy..../....yoyyyoyy..../...yyyyyyyyyy.../gggyyyoyyyyyyggg/gggyyyyyyoyyyggg/gggggggggggggggg' },
      { id: 'cardscarecrow', name: 'A Scarecrow', text: 'It\'s waving at the train. That\'s only the wind.',
        art: '.......kk......./......kkkk....../.......yy......./..yrrrrrrrrrry../.......rr......./.......rr......./.......bb......./gyggygybbygygygy/gygygygbbggygygy/gggggggggggggggg' },
      { id: 'cardwashing', name: 'Somebody\'s Washing', text: 'Whoever owns those trousers has asked the printer to stop.',
        art: '................/.b............b./.bssssssssssssb./.b.ww..rr.uuu.b./.b.ww.rrr.u.u.b./.b.ww..rr.u.u.b./.b.ww.....u.u.b./gbggggggggggggbg/gbggggggggggggbg/gggggggggggggggg' },
      { id: 'cardriver', name: 'The River', text: 'The back of the card says that the river was running late.',
        art: '................/................/GG....GGG....GGG/gggggggggggggggg/uuuuuuuuuuuuuuuu/uuwwuuuuuuuwwuuu/uuuuuuwwuuuuuuuu/uuuuuuuuuuuuuuuu/gggggggggggggggg/gggggggggggggggg' },
      { id: 'cardfence', name: 'A Long Fence', text: 'It goes on for eleven miles, and so did the artist.',
        art: '................/................/................/.b...b...b...b../bbbbbbbbbbbbbbbb/.b...b...b...b../bbbbbbbbbbbbbbbb/gbgggbgggbgggbgg/gbgggbgggbgggbgg/gggggggggggggggg' },
      { id: 'cardcloud', name: 'A Cloud', text: 'It had gone by the time the card was printed, so you won\'t see this one.',
        art: '................/......www......./....wwwwwww...../..wwwwwwwwwww.../..wwwwwwwwwwww../...ssssssssss.../................/................/GGG.........GGGG/gggggggggggggggg' },
      { id: 'cardbarn', name: 'The Back of a Barn', text: 'The front\'s said to be lovely. The railway goes round the back.',
        art: '................/......rrrr....../....rrrrrrrr..../..rrrrrrrrrrrr../..rbrrbrrbrrbr../..rbrrbrrbrrbr../..rbrrbrrbrrbr../ggrbrrbrrbrrbrgg/gggggggggggggggg/gggggggggggggggg' },
      { id: 'cardlate', name: 'A Man Who Missed the Train', text: 'He ran the whole length of the platform. He\'s got one arm in his coat.',
        art: '................/..k............./.bbb...p......../..p...u........./..uuuu........../.uuu............/..kk............/.k..k.........../ssssssssssssssss/ssssssssssssssss' },
      { id: 'cardtrain', name: 'The Other Train', text: 'It was going the other way, very fast. This is the best that anybody could do.',
        art: '................/................/rrrrrrrrwwrrrr../rrwwrrrrrrrwwrrr/rrrrrrwwrrrrrrrr/wwrrrrrrrrrwwrrr/ssssssskkkssssss/gsgssgggssgggssg/gggggggggggggggg/gggggggggggggggg' },
      { id: 'cardinside', name: 'The Inside of the Train', text: 'This one\'s never in the packets. Somebody\'s sitting by the window, looking out at all the rest. It could be you.',
        art: 'bbbbbbbbbbbbbbbb/bb............bb/bb....kkkk....bb/bb....pppp....bb/bb....kppk....bb/bb....pppp....bb/bb.GGuuuuuuGG.bb/bbgguuuuuuuuggbb/bbbbbbbbbbbbbbbb/bbbbbbbbbbbbbbbb' },
    ] };
  cards.set.forEach((c, i) => { items[c.id] = { name: `Card ${i + 1}: ${c.name}`, kind: i < 12 ? 'card' : 'keep', card: true, made: true, text: c.text }; });

  const shops = { general: { name: 'The General Store', stock: ['sweets', 'map', 'lantern', 'sunglasses'], faction: 'merchants', haggle: 'lantern', haggleDC: 9 } };

  const quests = {
    spells: { name: 'Six small spells', stages: [
      '',
      'There are three ways to do magic, and you can only choose one. To understand it, ask Penny, in Abjuration. To overwhelm it, ask Jeff, in the long hall. To ask for it, find the pale mushrooms at the south-east end of the candy forest, on the East Line.',
      'You can do magic. Every school at the College has one small spell that it\'ll teach you. Ask Penny in Abjuration, Fillibus in the Conjuration arena, Lartha in Divination, Tim Aboul in the Restoration clinic, Jeff in the long hall, and Muriel in Transmutation. The Magic page of your Sheet shows which ones you know.',
      'Done. You know all six of the small spells.',
    ] },
    tommy: { name: 'Nothing to report', stages: [
      '',
      'The Don is waiting for a letter from Tommy Two Cheeks. Tommy travels with the party, and he sends reports home. Find him by the lane at the last farm, on the Forest road, east of the City.',
      'Tommy has given you his letter. Take it to the Don, in the oldest street of the Red Line.',
      'Done. The Don has his report from Tommy. It says that there\'s nothing to report.',
    ] },
    ices: { name: 'A god wants an ice', stages: [
      '',
      'Ra, the sun god, is in a deckchair on the beach at Seaside. He\'d like an ice, but they melt before he can reach them. Ask Mr Pomfret, at the cart further along the beach.',
      'You have an ice wrapped in four towels. Take it to Ra, in his deckchair on the beach, quickly.',
      'Done. The sun god has had an ice.',
    ] },
    depart: { name: 'A department from nothing', stages: [
      '',
      'Alistrassa has six weeks to build a whole department at the College, and she\'s left a list. It needs a desk, a chair and a sign for the door. Somebody has to sign for the desk first. See Dean Alistair, at the top of the Restoration spire.',
      'The Dean has signed for the desk, and he\'s given you the key to the room next to his study. Get the desk from Martha Woolsworth, in Procurement. The stone carver in the quad can make a sign. For a chair, ask Mrs Hallow in the mess hall, Eustace in Transmutation, or Lartha in Divination.',
      'You\'ve got the desk, the chair and the sign. Set them out in the room next to the Dean\'s study, at the top of the Restoration spire. The porters have already carried the desk up.',
      'The department has a desk, a chair and a sign. Go and tell Dean Alistair, in the study next door.',
      'Done. Karmic Restoration has a desk, a chair and a sign on the door. Alistrassa still has to find the rest of it.',
    ] },
    figures: { name: 'The figures that change', stages: [
      '',
      'Ada Crane is an inspector, and she can\'t get her figures to stay the same. She needs a witness. Copy out a line of the accounts for her, in the College\'s public reading room.',
      'You\'ve copied out a line of the College\'s accounts, and you\'re keeping it in your bag. Wait until tomorrow, and then show it to Ada Crane in the reading room.',
      'Done. Ada Crane can prove that the College\'s accounts change by themselves. She doesn\'t know why they do.',
    ] },
    overdue: { name: 'Overdue', stages: [
      '',
      'Four books haven\'t come back to the College\'s library. Alistrassa has ASPECTUAL HARMONICS, at the party\'s camp. Snarfa has THE THEORY OF WAVES, in the Restoration clinic. Mrs Hallow has THE EVEN KEEL, in the mess hall. HOW TO GET LOST fell behind a bookcase in Abjuration.',
      'You know what\'s happened to all four of the books. Go and tell Jeremy, in the College\'s public reading room.',
      'Done. All four of the overdue books are either back, or properly renewed.',
    ] },
    hours: { name: 'Six hours owed', stages: [
      '',
      'The night shift at the depot worked six extra hours on the night that the moon stood still, and nobody will pay them for it. Find three people who saw it. Ask Blink and Bambi, on Bill\'s block, and Mrs Millbank, at Millbank Manor.',
      'Three people say that they saw the moon stand still for six hours. Take what they gave you to Mr Tock, at the pay office in the Red Line Depot.',
      'Done. The night shift at the depot has knocked off at last.',
    ] },
    piano: { name: 'Two people, one piano', stages: [
      '',
      'Mrs Hallow has bought a piano for the College\'s mess hall. Go to the yard by the Well, on the Red Line, and talk to Minnie Crotchet or Barrow when you\'re ready to carry it. Other players can help, and it goes better if they do.',
      'Done. There\'s a piano in the College\'s mess hall. Anybody can play it.',
    ] },
    bigrune: { name: 'Somebody\'s other hand', stages: [
      '',
      'Penny wants to write a greater light rune, and it takes two people to draw one. Talk to her at the writing desk in Abjuration, on the right-hand side of the College quad.',
      'After dark, go to the smooth stone in the middle of the College quad, and draw the greater light rune. Another player can draw the other half. If nobody does, Penny will come out and draw it with you.',
      'Done. The greater light rune worked, and it lit up the whole quad until morning. You can draw it again on any night.',
    ] },
    chit: { name: 'A visitor\'s chit', stages: [
      '',
      'The College\'s reading room is open to visitors. Go over the river, go in at Evocation, and ask at the desk for a book.',
      'You asked for a book about the Red Line, and got one about drains. Find out why. Go down the stairs at the end of the hall to the tube room, and ask at all three desks.',
      'A very old chit makes the College send the wrong book to anyone who asks about the Red Line. Sedge has had the right one since autumn. Look for Sedge in the reading room.',
      'You can\'t cancel an old chit, but you can hang a new one on top of it. Get a clean quarto from Martha Woolsworth, in Procurement, and take it to Crisp in the tube room.',
      'Done. Anyone who asks about the Red Line will get an answer now.',
    ] },
    damp: { name: 'The library after dark', stages: [
      '',
      'The porters say that there\'s damp in the Abjuration library, and that it puts the lamps out. Go to the Abjuration spire, on the right-hand side of the College quad, and talk to Mr Dunnage, by the stairs.',
      'Mr Dunnage says that the library\'s damp. Penny has a different idea. Talk to her at the writing desk, in the same room as Mr Dunnage.',
      'Penny has taught you the light rune. Go up the stairs to the Abjuration library, and draw it on the lamp on the landing.',
      'The lamp on the landing is lit, but its light stops at a line of salt in the next doorway. Go back down, and ask Penny about the salt. She\'s at the writing desk.',
      'There\'s a gap in the line of salt. Go up to the library doorway, and draw the mending rune on the salt. When the line\'s whole, you\'ll be able to lift it.',
      'The salt\'s gone from the library doorway. Go into the far room, and draw the light rune on one of the lamps in there.',
      'The library\'s lit, and there\'s a giant mushroom in the middle of the floor. Decide whether to keep it or pull it up, and mend the floor.',
      'The mushroom\'s seen to, and so is the floor. Go down and tell Penny, at the writing desk. She\'s worried about the doorway.',
      'Penny has taught you the ward. Go up to the library, and draw it in the doorway where the salt was.',
      'The library\'s light, dry and safe. Tell Mr Dunnage, by the stairs in Abjuration, so that he can write it in the porters\' book.',
      'Done. The Abjuration library\'s open again, and you know three runes.',
    ] },
    dragon: { name: 'The invisible dragon', stages: [
      '',
      'Eustace and Muriel, in Transmutation, have a crate. He says there\'s an invisible dragon in it. She says it\'s empty. Look at the crate, and then look all round it.',
      'Nobody\'s ever opened the crate, and somebody\'s been leaving out water. Ask Muriel about the bowl, and Eustace about the lid.',
      'Eustace won\'t open the crate, in case it\'s empty. Muriel feeds it every night, in case it isn\'t. Neither of them knows about the other. Talk to Eustace, and decide what to tell them.',
      'Done. The crate\'s still shut.',
    ] },
    bouts: { name: 'Bouts', stages: [
      '',
      'Fillibus, in the Conjuration arena, needs somebody to fight his elementals. There are four, and each has a rule of its own. Beat one of each.',
      'Done. You can go back and fight them again whenever you like.',
    ] },
    pot: { name: 'The pot', stages: [
      '',
      'Alby washed a poisoned teapot, and he\'s going to get the blame. Find three things that clear him: the porters\' book in the long hall, the students with the bean bag on the quad, and the card over his sink.',
      'You have all three things that clear Alby. Take them to Mr Crome, in the long hall.',
      'Mr Crome has written "Not known" on the form, instead of Alby\'s name. Go and tell Alby.',
      'Done. It wasn\'t Alby. That\'s all anybody knows.',
    ] },
    floor: { name: 'The floor has not recovered', stages: [
      '',
      'Matthew Barley of Hamlet wants help with his tavern floor. Hamlet is a long day\'s walk north-west.',
      'Clear the toadstools from round the hole in the Hamlet tavern. You can fight them, or talk them into leaving.',
      'The toadstools are gone. Go and tell Matthew Barley.',
      'Done. You\'ve been paid, and people in Squishnestashire think better of you.',
    ] },
    doors: { name: 'Open doors', stages: [
      '',
      'Bill the butcher needs a helper for Feast Week. Go south from the square, over the red brick, and east past the Well to his shop.',
      'Deliver Bill\'s five parcels. There are three doors on his own street, and two by the Well. Then go back and tell him.',
      'Done. Everybody\'s been fed, and nobody wrote it down.',
    ] },
    blank: { name: 'The blank on the map', stages: [
      '',
      'The College wants a map of the Red Line. Visit five places, and decide whether to draw each one: the Well, Bill\'s block, the oldest street, the library, and the manor. Draw at least three. The College\'s assistant on the square is paying, but other people will want your map too.',
      'Done. You\'ve given your map away.',
    ] },
    bridge: { name: 'Fifteen feet of nothing', stages: [
      '',
      'Get a cargo car to fill the gap in the bridge. You can talk Phineas into lending you one, ride in the last car of tonight\'s train and fight off the pirates, or beat Bramblebeard in a drinking match for his.',
      'You have a car. Go and see Phineas about fixing it into the bridge.',
      'Done. There\'s a train car in the gap, and people are walking over it.',
    ] },
    specs: { name: 'They are lovely', stages: [
      '',
      'Ellis sent three pairs of spectacles to Bill\'s block, and all three went to the wrong people: Decimal, Blink and Kathy. Get them back, look at what each pair does, and work out who needs it.',
      'Everybody has the right pair now, and they say that they pinch. Go and tell Ellis.',
      'Done. Everybody\'s complaining about their spectacles, so Ellis is happy.',
    ] },
    count: { name: 'The count', stages: [
      '',
      'The money that Deuce\'s corner sends up comes back short. Follow the bag. Talk to Decimal and Blink on Bill\'s block, and to Later by the Well. Then tell Deuce.',
      'Done. Everybody who carries the money is honest, and it still comes back short from the top.',
    ] },
    petition: { name: 'Hamlet wants to be a town again', stages: [
      '',
      'An old woman in Hamlet has a petition that needs signing. Take the Hamlet road, out of the top of the square.',
      'Two other villages have to sign for Hamlet. Go up Station Road, north of the square, to the Train Station, and ride out in the empty cars: one to the end of the West Line, and one to the fourth stop on the North Line.',
      'Both villages have signed. Now decide who gets the petition. You can give it to the old woman in Hamlet to keep, post it to the Council at the ticket office in the Station, or find somebody with a printing press.',
      'You\'ve sent off the petition. Go and tell the old woman in Hamlet. If you had it printed, give the copies a night to get there first.',
      'Done. Hamlet isn\'t a town again, but it\'s met the neighbours.',
    ] },
    pills: { name: 'Sour first, then sweet', stages: [
      '',
      'Somebody\'s selling bad pills in the Red Line, and Lil Mikey wants to know where they come from. Take the one he gave you to Bambi the Baker, on Bill\'s block. She can tell you what\'s in it.',
      'The pill has something from the candy forest in it. Ride an empty car on the East Line from the Train Station, get down at the sixth stop, and ask whoever works there.',
      'Find the mushroom patch, over the stream in the candy forest. To make it appear, taste the sour tree, then the sweet tree, and nothing in between.',
      'You\'ve been to the mushroom patch. Go and tell Lil Mikey, by the Well.',
      'Done. Every corner knows what a bad pill looks like now. Nobody knows who was paying for them.',
    ] },
    goose2: { name: 'The other goose', stages: [
      '',
      'One goose is still asleep under the leaves, in the clearing by the lake. Go and wake it up, gently.',
      'The goose is awake. Go and tell the farmer at the last farm.',
      'Done. You have a dinner horn in your pack. When you blow it, geese come.',
    ] },
    nets: { name: 'A day at Seaside', stages: [
      '',
      'The Seaside train can\'t run, because something large is caught in the nets. Help Wren, on the platform at the Station, take rope to Seaside. Then find Hesper Brack, on the quay.',
      'Somebody has to row out and look in the net. The boat\'s by the jetty.',
      'It\'s a whale. Tell Hesper Brack, and decide what to do with it.',
      'Done. The train\'s running, and Mrs Plume has seen the sea.',
    ] },
    rope: { name: 'Rope and lantern', stages: [
      '',
      'Divination wants somebody with a steady hand, to draw some tunnels. Ask Lartha, at the front desk. It\'s the spire at the lower right of the quad.',
      'The dig\'s at the foot of the Castle\'s cliff. Cross the quad, go up through the Tanners, and then down a great many steps. Ask for Osric Plumb or Hester Quire.',
      'Draw a map of the upper tunnels. Find the four landmarks down there, and give each one a name. Press M, or the Map button, to see how much you\'ve drawn.',
      'You\'ve drawn all four landmarks. Now find your way back to the dig. Listen out: somebody\'s down there in the dark, calling hello.',
      'Everybody\'s back safely. Take the map to Lartha, in Divination. There\'s one box on it that you haven\'t filled in.',
      'Done. There\'s a map of the upper tunnels now. It\'s in a drawer in Divination, and the drawer has your name on it.',
    ] },
    washed: { name: 'What the sewer took', stages: [
      '',
      'Tuck Welt has lost something green down a drain in the Tanners. Ask him about it. The Tanners is up the hill from the College.',
      'Tuck\'s tortoise, Admiral, was washed down the drain. His mother says it\'s gone to live in Squishnestashire. Tuck doesn\'t believe her. Climb down the grate in the middle of the street, and look for him.',
      'Admiral\'s alive. He\'s asleep in a box of straw, by Halfway\'s stove, and he mustn\'t be woken until spring. Talk to Halfway, and decide what\'s best for him.',
      'Go back up to the Tanners, and tell Tuck.',
      'Done. He paid you four copper, and a button.',
    ] },
    goose: { name: 'A goose on the hay', stages: [
      '',
      'A farmer at the last farm wants a goose taken away. Take the Forest road, out of the east side of the square.',
      'A giant goose thinks a hayrick is its egg. Go up to the lake to find out what happened to it, or deal with it here.',
      'The goose\'s real egg is in a nest at the lake, going cold. Get the goose home to it.',
      'The goose is off the hayrick. Go and tell the farmer.',
      'Done. You\'ve been paid.',
    ] },
  };

  /*
   * Where each job goes next, for the flags on the map: one entry for each stage, in the
   * order of `stages` above. An entry is a place, a list of places, or a function of S that
   * returns either. The first stage and the last have none.
   * Somewhere in the Red Line that you have not drawn gets its flag on the Red Line as a
   * whole, because the map has nothing there. So a flag never gives away a back door.
   * If a job can end in a way you are meant to find for yourself, it is not listed here.
   */
  const same = (place, n) => ['', ...Array(n).fill(place), ''];
  const leads = {
    chit: same('college', 4), dragon: same('college', 3), damp: same('college', 10), bouts: same('college', 1), pot: same('college', 3),
    floor: same('hamlet', 3), figures: same('college', 2), depart: same('college', 4), tommy: ['', 'lastfarm', 'oldest', ''], spells: ['', (S) => ['college', 'candywood'], 'college', ''], ices: same('seaside', 2),
    overdue: ['', (S) => [!S.flags['book:harmonics'] && 'camp', !(S.flags['book:waves'] && S.flags['book:keel'] && S.flags['book:lost']) && 'college'], 'college', ''],
    piano: same('well', 1), bigrune: same('college', 2),
    hours: ['', (S) => [!(S.flags['saw:blink'] && S.flags['saw:bambi']) && 'bills', !S.flags['saw:mrsmillbank'] && 'manor'], 'depot', ''],
    doors: ['', 'bills', (S) => (fed(S) === 5 ? 'bills' : [['eager', 'polite', 'dark'].some((k) => !S.flags['fed:' + k]) && 'bills', ['pickles', 'grudge'].some((k) => !S.flags['fed:' + k]) && 'well']), ''],
    blank: ['', (S) => (ready(S) ? 'board' : asked.filter((k) => S.marks[k] !== 'ink' && S.marks[k] !== 'off')), ''],
    bridge: same('depot', 2),
    specs: ['', 'bills', 'ellis', ''],
    count: ['', (S) => (counted(S) === 3 ? 'well' : [!(S.flags['hand:decimal'] && S.flags['hand:blink']) && 'bills', !S.flags['hand:later'] && 'well']), ''],
    petition: ['', 'hamlet', (S) => [!S.flags['pet:west'] && 'weststop', !S.flags['pet:north'] && 'northstop'], ['hamlet', 'station'], 'hamlet', ''],
    pills: ['', 'bills', 'candywood', 'patch', 'well', ''],
    goose2: ['', 'lake', 'lastfarm', ''],
    nets: ['', (S) => (S.flags.wrenUp ? 'seaside' : 'station'), 'seaside', 'seaside', ''],
    rope: ['', 'college', 'caves', 'caves', 'caves', 'college', ''],
    washed: same('tanners', 4),
    goose: ['', 'lastfarm', ['lastfarm', 'lake'], 'lastfarm', 'lastfarm', ''],
  };

  // ------------------------------------ the candy forest, and Seaside
  // Everybody here is made up. Who buys the mushrooms is open at the table, so nobody in the game knows.
  const netsEnd = (end, copper) => ({ do: (S, api) => { S.flags.netEnd = end; api.earn(copper); api.setQuest('nets', 4); if (end !== 'landed') api.shift('homesteaders', 1, 'You got the whale out of the harbour alive.'); } });
  const trainIn = [
    { who: '', say: 'Somebody unties the net\'s rope from the railway. A long way off, in the City, a flap turns over on the departures board.', fx: 'flaps' },
    { who: '', say: 'At four o\'clock the train from the City comes in. Only one person gets off. She\'s wearing a hat.', fx: 'depart' },
  ];
  const coast = [
    { id: 'redlady', map: 'meadow', x: 11, y: 5, dir: 0, still: true, name: 'The Red Lady', codex: 'Red Lady', faction: null,
      look: { size: 'm', skin: '#f4606a', hair: '#5e1430', top: '#c81e36', legs: '#f4606a', cut: 'long', hat: 'wide', hatCol: '#d8243c', bauble: true, dress: true, unseen: true, codex: 'Red Lady' },
      talk: [(S, api) => {
        const met = S.flags['met:redlady']; S.flags['met:redlady'] = true;
        return [
          ...(met ? [{ say: S.flags.way === 'gifted' ? 'There you are. Your handwriting\'s improving. Praying\'s a sort of handwriting.' : 'You came back. Hardly anybody does it twice. It\'s the taste.', made: true }] : [
            { who: '', say: 'Everything here is grey, except for her. She has a short scarlet dress and a wide pointed hat. A silver bauble hangs from the tip of the hat, and turns slowly, though there\'s no wind. You can\'t see her face.', src: 'NPC Sheets/Red Lady.md' },
            { say: 'You\'re new. You aren\'t the one I was expecting. Did you eat something that you found on the ground? They always do. It\'s how I meet people.', made: true, learn: ['redlady', 'moon'] },
            { say: 'I\'m the Red Lady. Sit down, if you can find any down.' },
          ]),
          askOr([
            { label: 'You look worried.', if: () => !S.flags.redWorry, then: [{ do: () => { S.flags.redWorry = true; } },
              { say: 'Is it so easy to see? You can\'t even see my face. I\'ve got a friend who\'s having a bad time, and she hasn\'t asked me for help. So I\'m standing in a field, not helping.', src: 'NPC Sheets/Red Lady.md' },
              { menu: [
                { label: '"You could just tell her that you\'re here."', leave: true, then: [{ say: 'I could. If I say the wrong thing, I\'ll only push her further off. But I don\'t suppose that "I\'m here" is the wrong thing. Hm.', made: true }] },
                { label: '"She\'s lucky to have you."', leave: true, then: [{ say: 'Oh, don\'t. I\'ll cry, and it\'s the wrong colour.', made: true }] },
                { label: 'Sit with her for a while.', leave: true, then: [{ who: '', say: 'You sit in the grey grass. The silver bauble goes on turning, on the end of her hat. After a time it stops, and just hangs there.', made: true }] },
              ] },
              { do: () => api.token('You kept the Red Lady company.') },
            ] },
          ]),
        ];
      }],
      shrug: 'I don\'t know. I haven\'t got answers today. I\'ve only got questions and concerns.',
      about: {
        moon: { src: 'NPC Sheets/Red Lady.md', say: ['She\'s my friend, and she\'s been waning more than she\'s been waxing. I won\'t tell a stranger more than that. But if you\'re ever out at night, look up, would you? She likes to be looked at by somebody who doesn\'t want anything.'] },
        redlady: { made: true, say: ['I look after people who eat mushrooms, and people who are bleeding, and anybody who has to ask for help and hates it. There\'s a good deal of overlap.'] },
        party: { src: 'NPC Sheets/Red Lady.md', say: ['One of them\'s mine. She talks to me in the small hours, and brings birds. I want her to befriend a tree. That isn\'t a riddle. I just think that it would do her good.'] },
        ra: { made: true, say: ['The sun? He\'s very jolly. You can\'t have a quiet word with him. There\'s no shade in it.'] },
        candy: { made: true, say: ['The mushrooms were there before the candy was. They think that it\'s a phase.'] },
        college: { made: true, say: ['I\'m told that they work me out on a blackboard there. I hope that it comes to something nice.'] },
      } },
    { id: 'tansy', map: 'candywood', x: 22, y: 9, dir: 0, name: 'Tansy Brittle', faction: 'homesteaders',
      look: { size: 's', skin: '#c98d62', hair: '#e6e2da', top: '#c05a7a', legs: '#5a4630', cut: 'bun', apron: true },
      talk: meet('tansy', [
        { say: 'Mind the pails. That one\'s toffee, and you\'d be stuck to it till Tuesday.', made: true },
        { say: 'I tap the candy trees for their sap. I take one pail a day, and I never use the same tree two days running. They sulk.', learn: ['candy'] },
      ], (S) => [{ say: S.quests.pills >= 5 ? 'I got a card from the Red Line. There\'s no writing on it, just a drawing. It\'s a very big person, waving.' : S.flags.tansyKnows ? 'I keep going out to look at the stump, in case they\'ve left another note.' : 'Mind the pails.', made: true }], [
        { label: 'Do you know what this is?', if: (S) => S.quests.pills === 2, leave: true, then: [
          { who: '', say: 'You show her the pill. She smells it. Then she sits down on a pail, without looking to see if it has a lid.' },
          { say: 'That\'s one of my mushrooms. That\'s from my patch. What have they DONE to it?' },
          { who: '', say: 'You tell her that a girl called Pim ate one, and couldn\'t stop laughing until Thursday.' },
          { say: 'They told me it was for medicine. There\'s a note on the stump, every new moon. TEN, PLEASE, FOR THE POORLY. And there\'s a bag of money with it.', made: true, learn: ['pills'] },
          { who: '', say: 'You ask her who leaves the note.' },
          { say: 'I\'ve never seen them. I thought, how nice. They\'re shy.' },
          { say: 'They pay me eleven silver for ten little mushrooms. They\'re worth about four. I did think that was generous. I never wondered what the other seven was for.' },
          { say: 'I won\'t pick another one. But the mushrooms are still there, and anybody could find them. You\'d better go and see the patch, and do what you think\'s right.' },
          { say: 'You can\'t find that patch by looking. You have to eat your way in. My nan showed me. Go over the stream, taste the sour tree, then taste the sweet tree, and don\'t taste anything in between.', src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom' },
          { do: (S, api) => { S.flags.tansyKnows = true; S.flags.tongue = ''; api.setQuest('pills', 3); } },
        ] },
      ]),
      shrug: 'I only know trees. Does it come out of a tree?',
      about: {
        redlady: { made: true, say: ['I ate one of those pale mushrooms once, by mistake. I dreamed about a grey field, with a woman in red standing in it, and she asked ME if I was all right. I\'ve never picked that sort since. I\'ve never pulled them up, either.'] },
        candy: { made: true, say: ['The pink sap\'s from the young trees, and the amber\'s from the old ones. Never tap a mint tree in a frost, or you\'ll lose the pail.', 'City people ask me what\'s in candy. It\'s tree. It\'s just tree.'] },
        pills: { made: true, say: (S) => (S.flags.tansyKnows ? ['I\'ve picked those mushrooms for four years, every new moon. I used to choose the nice ones.'] : ['Pills? I had a pill once. It didn\'t agree with me.']) },
        candywood: { src: 'Lore/Places/Squishnestashire.md', say: ['There are three candy forests, and this is the best of them. They say that in the other two as well.'] },
        patch: { made: true, say: (S) => (S.flags.patchPulled ? ['That mushroom patch will grow back. It was here before my nan, and before the trees. You\'ve only made it cross.'] : S.quests.pills >= 4 ? ['You left the mushrooms there. I\'m glad. I don\'t know if that\'s right, but I\'m glad.'] : ['You don\'t find that patch. It decides whether it wants to be found.']) },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The trains only stop at the Sixth because somebody\'s uncle once left a squash on the line.'] },
        stops: { made: true, say: ['This isn\'t the Sixth. That\'s the next village. We\'re just what it smells of.'] },
        geese: { made: true, say: ['One of the giant geese came down here once. It ate a toffee tree. It was stuck here for a WEEK.'] },
      } },
    { id: 'fitch', map: 'candywood', x: 12, y: 10, dir: 3, name: 'Fitch', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#a8562a', top: '#6fae9a', legs: '#5a4630', cut: 'tuft', toffee: true },
      talk: meet('fitch', [
        { say: 'I\'m in charge of quality control. I taste things.', made: true },
        { who: '', say: 'There\'s toffee all down his chin.' },
        { say: 'I have to taste every tree. It wouldn\'t be fair to leave one out.' },
      ], { say: 'We\'ve had a lot of quality today.' }),
      shrug: 'I could look into it. Is it a sort of nougat?',
      about: {
        candy: { made: true, say: ['The amber sweets are the best, and then the pink, and then the amber again.', 'The liquorice tree\'s an accident. Nobody planted it. We don\'t talk about it where it can hear.'] },
        pills: { made: true, say: (S) => (S.flags.tansyKnows ? ['Tansy hasn\'t sat down since you showed her that pill. She never sits down anyway, but this is different.'] : ['Somebody leaves Tansy a bag of money, on the stump. I\'ve never seen them. I did wait up once. I had some nougat with me, and I don\'t remember how the night ended.']) },
        patch: { made: true, say: ['I\'m not allowed near that mushroom patch. I did find it, once. A mushroom called me a name, and I\'m still trying to think of an answer.'] },
        candywood: { made: true, say: ['People think a candy forest would be nice to live in. You try washing it out of a jumper.'] },
      } },
    // ------------------------------------ Seaside
    { id: 'hesper', map: 'seaside', x: 14, y: 9, dir: 0, name: 'Hesper Brack', faction: 'homesteaders',
      look: { size: 'm', skin: '#b9785a', hair: '#8c8c96', top: '#2f4f6a', legs: '#3a3a46', hat: 'cap', hatCol: '#d0a030', cut: 'long' },
      talk: [(S, api) => {
        const q = S.quests.nets || 0, met = S.flags['met:hesper']; S.flags['met:hesper'] = true;
        const hello = met ? [] : [{ say: 'If you\'re from the railway, you\'re late. If you aren\'t, have you got two hands?', made: true }];
        if (S.flags.netEnd) return [{ say: ({
          cut: 'We\'re all knitting a new net. It\'ll be done by spring. I\'ve never been in a room with so much wool and so much bad language.',
          float: 'I keep going down to look at the water, where that whale floated up. A hand\'s width! I\'d never have believed it, and I was holding the rope.',
          geese: 'They\'ll still be telling that story about the geese and the whale when we\'re all dead. And I\'m in it. I said "Mind the GEESE". That\'s my line.',
          landed: 'We\'ve got oil for all the lamps. It\'s a good winter. ... It\'s a good winter.' })[S.flags.netEnd], made: true }, askOr([])];
        if (q < 2) return [...hello,
          { say: 'On Tuesday night we put the net out, off the point. On Wednesday morning something had dragged it into the harbour.', learn: ['nets'] },
          { say: 'There\'s something big in the net. It won\'t swim off, and it won\'t come up. Dob poked it with an oar, and it pushed back. Politely.' },
          { say: 'We ran out of things to tie the net to, so we tied it to the railway. If the train goes, it\'ll pull the net with it, and the quay as well. So the train can\'t go.' },
          { say: 'We\'re a hand short, and nobody here will row out and look. They all saw what it did with Dob\'s oar. The boat\'s at the end of the jetty, if you want to try.' },
          { do: () => api.setQuest('nets', 2) }, askOr([])];
        if (q === 2) return [{ say: 'The boat\'s by the jetty. Row out and see what\'s in the net. Take the straight oar. Well. The straighter one.' }, askOr([])];
        return [
          { who: '', say: 'You tell them that it\'s a whale, as long as the street. Nobody on the quay says anything.' },
          { who: '', say: 'You tell Hesper about the old harpoon in the whale\'s back, and the name on it.' },
          { say: 'That\'s my gran\'s harpoon.' },
          { say: 'She always said she\'d hit a whale once, as long as the street, and that it pulled the boat right round the point and got away with the harpoon. Nobody believed her. I didn\'t believe her.' },
          { say: 'We do hunt whales. We get a small one, some years. We burn the oil in our lamps. One that size would last three winters.', src: 'Lore/New Squishnesta.md' },
          { say: 'And there\'s a little one waiting outside the wall. I\'m not blind. Go on, then. You\'re the one who looked her in the eye. What would you do?' },
          { menu: [
            { label: 'Cut the net, and let her go. (They lose the net)', leave: true, then: [
              { say: 'That\'s the only net we\'ve got. ... Yes. All right. Dob, fetch the big knife.' },
              { check: { stat: 'pro', dc: 6, label: 'Cut the whale free', planned: true, pal: 'goes along the net, and starts on the knots with its teeth' },
                pass: [{ who: '', say: 'There are three turns of net round her tail, and you cut through all three. You feel each one go, all the way up your arm.' }], fail: [{ who: '', say: 'You drop the knife in the sea. Dob, without a word, passes you another one. He\'d thought you might need it.' }] },
              { who: '', say: 'For a moment the whale doesn\'t know she\'s free. Then the whole harbour drops by a foot, and she\'s outside it.', fx: 'splash' }, { who: '', say: 'There are two whales out there now, going away. The little one swims round and round the big one, all the way to the horizon.', fx: 'whale' },
              netsEnd('cut', 600), { say: 'Here\'s six silver. It\'s everything in the tin. We\'ll need a new net. But if she\'d stayed, we\'d have needed a new quay.' }, ...trainIn,
            ] },
            { label: 'Float her out on runes, like a train. (They keep the net, if it works)', if: () => !!S.flags.wrenUp, leave: true, then: [
              { who: 'Wren', say: 'You want to put a rune under a WHALE?' }, { who: '', say: 'Nobody says anything. Wren\'s already counting on their fingers.' },
              { who: 'Wren', say: 'We put one lot of runes on the net, and one lot on the harbour floor, and they hate each other. She goes up a hand\'s width. Then somebody gives her a push.', src: 'Lore/New Squishnesta.md#the-trains' },
              { check: { stat: 'int', dc: 8, label: 'Set the runes the right way up', planned: true },
                pass: [{ who: '', say: 'The runes hum. The net rises out of the water with the whale in it, and there\'s a hand\'s width of air between her and the sea.', fx: 'sigil' }, { who: '', say: 'Little Dob gives the whale a push, with one finger. She glides out over the harbour wall like the evening train.' }, { who: '', say: 'On the far side, the net opens by itself. They can hear the splash in the next village.', fx: 'splash' },
                  netsEnd('float', 1200), { say: 'Here\'s one gold and two silver. We were going to spend it on a new net, and we\'ve still GOT a net.', mood: 'pleased' }],
                fail: [{ who: '', say: 'One of the runes is upside down. It doesn\'t push against the floor, it pushes against the net. There\'s a noise like a sheet tearing, and then there isn\'t a net. There\'s a great deal of string.', fx: 'sigil' }, { who: '', say: 'The whale looks at the string. Then she just swims away. Nobody had thought of that.', fx: 'whale' },
                  { who: 'Wren', say: 'That\'s a result. I\'m writing that down as a result.' }, netsEnd('cut', 600), { say: 'Well, she\'s out. Here\'s six silver. Don\'t ask what we\'ll do with the string.' }] }, ...trainIn,
            ] },
            { label: 'Blow the dinner horn. (It calls the giant geese)', if: () => api.has('horn') && !!S.flags.gooseUp, leave: true, then: [
              { say: 'Is that a tune, or have you hurt yourself?' }, { who: '', say: 'You blow the horn again. The sound goes out along the coast, and nothing happens. Nothing goes on happening for an hour.', fx: 'dinnerhorn' },
              { who: '', say: 'Then somebody on the wall looks up, and says a very rude word.', fx: 'honk' },
              { who: '', say: S.flags.eggSat ? 'One goose, twelve feet tall, comes in low over the water with its feet out. It thinks that horn means squash.' : 'Two geese, twelve feet tall, come in low over the water with their feet out. They think that horn means squash.', src: 'NPC Sheets/Untitled Goose Friend.md' },
              { say: 'Mind the GEESE!' }, { who: '', say: 'You give the geese the end of the rope, and tell them that the squash is out there, past the wall. Little Dob throws one, to show them.' },
              { who: '', say: 'The geese pull. The net goes, and the whale goes with it. For a moment they\'re all in the air at the same time. You\'ll still be thinking about it when you\'re old.', fx: 'splash' },
              netsEnd('geese', 1200), { say: 'Here\'s one gold and two silver. And the geese can have whatever they want to eat.', mood: 'pleased' }, ...trainIn,
            ] },
            { label: 'Kill the whale. (Lamp oil for three winters)', leave: true, then: [
              { who: '', say: 'Nobody argues. It\'s their work, and they\'re good at it, and they\'re quick. Hesper does it herself.' },
              { who: '', say: 'The little whale goes up and down outside the wall until it\'s dark. In the morning it isn\'t there.', fx: 'whale' }, { do: () => api.overnight() },
              netsEnd('landed', 2000), { say: 'Here\'s two gold. That\'s your share, and it\'s fair.' }, { who: '', say: 'She\'s got her gran\'s harpoon back. She\'s cleaning it. She doesn\'t look up.' }, ...trainIn,
            ] },
            { label: 'Let me think.', leave: true, then: [{ say: 'Then think quickly. The whale\'s tired, and so\'s the rope.' }] },
          ] },
        ];
      }],
      shrug: 'I know the sea, and I know boats. That isn\'t either.',
      about: {
        ra: { made: true, say: ['There\'s a man in a deckchair with a bird\'s head. He\'s no trouble. He dried all our nets by waving at them.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['I\'ve put Gran\'s harpoon over my fireplace. I\'ve carved the date she lost it, and the date it came back.'] : ['Whatever\'s in that net has moved the quay by a yard. The quay\'s been there since they built the Station. I measured it twice.']) },
        seaside: { made: true, say: ['It\'s only called Seaside because the railway needed something to write on the front of the train. We always called it "home".'] },
        sand: { src: 'Sessions/Session Four.md', say: ['We don\'t touch the barrels of sand. They\'re on the quay when we get up, and Lugg sees them on to a train. It isn\'t our sand. We\'ve got plenty of our own.'] },
        trains: { made: true, say: ['The trains take our fish up to the City, and they bring visitors down here. By weight, it\'s about even.'] },
        bramblebeard: { src: 'Sessions/Session Four.md', say: ['Bramblebeard runs his own trains out here, at night. He waves. He\'s never set foot in a boat in his life, and don\'t tell him I told you.'] },
        war: { made: true, say: ['They wanted to take our boat for the war. I said, what for? Are you going to war with the sea? They wrote it down.'] },
        geese: { made: true, say: ['I don\'t want any of those giant geese on my quay.'] },
      } },
    { id: 'dob', map: 'seaside', x: 10, y: 9, dir: 1, name: 'Dob', faction: 'homesteaders',
      look: { size: 'xl', skin: '#d9a273', hair: '#5a3a2a', top: '#c9b48a', legs: '#4a4a56', beard: '#5a3a2a' },
      talk: meet('dob', [
        { say: 'I pushed the oar down at it. It pushed the oar back up.', made: true },
        { who: '', say: 'You wait for more, but that\'s the whole story.' },
      ], (S) => [{ say: S.flags.netEnd === 'landed' ? 'My girl isn\'t talking to me, since the whale. She will.' : S.flags.netEnd ? 'That whale said thank you. I was there.' : 'I\'m not scared of whatever\'s in the net. I\'m giving it room.', made: true }]),
      shrug: 'Mm.',
      about: {
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['It was a big whale, wasn\'t it?'] : ['The water\'s warm, just over the net. You can feel it if you put your hand in.']) },
        seaside: { made: true, say: ['Seaside\'s got a front and a back. This is the front.'] },
        sand: { made: true, say: ['I\'ve carried barrels of that sand. Some days they\'re heavy, and some days they\'re light. It depends what I\'m thinking about.'] },
      } },
    { id: 'littledob', map: 'seaside', x: 12, y: 4, dir: 1, still: true, name: 'Little Dob', faction: 'homesteaders',
      look: { size: 's', skin: '#d9a273', hair: '#5a3a2a', top: '#d0a030', legs: '#4a4a56', cut: 'tuft' },
      talk: [(S) => (S.flags.netEnd === 'landed' ? [{ who: '', say: 'She looks at you. Then she goes back to looking over the wall, at the bit of sea where the little whale was.', made: true }] : [
        { say: S.flags.netEnd ? 'The whale went THAT way. If I stand here, I\'ll be the first one to see her come back.' : 'The thing in the net sings. Dad says it\'s only the chain. The chain doesn\'t know that many tunes.', made: true, learn: ['nets'] },
        { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }])],
      shrug: 'Shh. I\'m listening.',
      about: {
        squirrel: { made: true, say: ['I\'m not allowed a squirrel on the boat. I\'m not allowed anything on the boat that\'s cleverer than Dob.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['I gave the whale a name. It\'s a secret. It\'s "Brack".'] : ['There are two voices singing. One\'s in the net, and one\'s out past the wall. The one out there doesn\'t know any of the words yet.']) },
        seaside: { made: true, say: ['When it\'s foggy, I\'m in charge of the bell. I\'ve only fallen in once. I rang it on the way down.'] },
        geese: { made: true, say: (S) => (S.flags.netEnd === 'geese' ? ['The geese and the whale. BEST DAY.'] : ['Are the giant geese really that big? I bet I could ride one.']) },
      } },
    { id: 'lugg', map: 'seaside', x: 20, y: 9, dir: 0, name: 'Ivo Lugg', faction: 'mechanics',
      look: { size: 'd', skin: '#e8b48a', hair: '#3a2a3c', top: '#4a5a4a', legs: '#33333e', specs: true, hold: 'ledger', hat: 'cap', hatCol: '#4a5a4a' },
      talk: meet('lugg', [
        { say: 'I\'m the harbour clerk. I write down what comes in and what goes out. If they match, I\'ve done it right.', made: true },
        { say: 'They don\'t always match. But that\'s only ever the sand.', learn: ['sand'] },
      ], { say: 'What comes in, and what goes out. I\'ve got it all down here.' }),
      shrug: 'I haven\'t got a column for that.',
      about: {
        sand: { src: 'Sessions/Session Four.md', say: ['The sand belongs to the College, bought and paid for. The barrels are on the quay when I get here in the morning. I\'ve never seen what brings them.', 'I count thirty-nine barrels. Then a Munchkin comes for them, with a long moustache and a goatee, and he counts forty. So we write down forty. It\'s been like that every week since I started.', 'So somebody\'s paying for a barrel that isn\'t there. I did ask him who I should tell. He said, "Well, exactly."'] },
        nets: { made: true, say: (S) => (S.flags.netEnd === 'landed' ? ['I had to put the whale under "In". There\'s nothing under "Out". I didn\'t enjoy writing it.'] : S.flags.netEnd ? ['I put down one whale in, and one whale out. It\'s the only thing this week that matched, and it was beautiful.'] : ['I\'ve written the thing in the net down under "In". I\'ve left "Out" blank for now.']) },
        trains: { made: true, say: ['There\'s the proper train, and then there are the ones that come at night. I only do the books for the proper train.'] },
        college: { made: true, say: ['The College always pays for its sand on the day. You\'d think I\'d like that.'] },
        seaside: { made: true, say: ['Seaside\'s a hundred and ninety people, forty boats and one hill. I don\'t know why the visitors come. But I don\'t know why I\'d ever leave.'] },
      } },
    // He has many aspects, so one more on a beach moves nobody.
    { id: 'ra', map: 'seaside', x: 31, y: 12, dir: 0, still: true, prop: 'radeck', name: 'Ra', faction: null,
      look: { size: 'l', skin: '#d08a3c', hair: '#ffc83c', top: '#fffaf0', legs: '#fffaf0', cut: 'short', codex: 'Ra' },
      talk: [(S, api) => {
        const met = S.flags['met:ra'], q = S.quests.ices || 0, night = S.clock % 24 >= 19 || S.clock % 24 < 6, day = Math.floor(S.clock / 24); S.flags['met:ra'] = true;
        return [
          ...(met ? [{ say: night ? 'It\'s night, so I\'m not working. Pull up some sand.' : 'You again! Pull up some sand. It\'s warm on this side.', made: true, mood: 'pleased' }] : [
            { who: '', say: 'It\'s December everywhere else on this beach. Round this deckchair, it\'s July. The man in it is golden, and he has the head of an eagle, and he\'s holding a drink with a parasol in it.', made: true, learn: ['ra', 'lenses'] },
            { say: 'Hello! Sit down. I\'m Ra. I\'m the sun. Well, this is an aspect of mine. The rest of me\'s up there, working.', src: 'NPC Sheets/Ra.md' },
          ]),
          askOr([
            { label: 'Can I get you anything?', if: () => !q, leave: true, then: [
              { say: 'Would you? I\'d love an ice. There\'s a man with a cart, just over there. I\'ve tried to buy one three times. As soon as I walk up to him, he hasn\'t got ices any more. He\'s got soup.', made: true },
              { do: () => api.setQuest('ices', 1) },
            ] },
            { label: 'Give him the ice.', if: () => q === 2, leave: true, then: [
              { who: '', say: 'You unwrap the first towel, and the second, and the third, and the fourth. For about as long as it takes to blink, the sun god is holding an ice.', made: true },
              { who: '', say: 'Then he\'s holding a stick.' },
              { say: 'That was INCREDIBLE. Was that vanilla? It had something in it. It was COLD! Is it always cold?', mood: 'pleased' },
              { do: () => { api.take('rasice'); api.setQuest('ices', 3); api.heal(4); api.token('You bought an ice for the sun.'); } },
              { who: '', say: 'He pats you on the shoulder. You\'re warm right through, down to a bruise that you\'d forgotten about, and then you haven\'t got the bruise.' },
            ] },
            { label: 'Sit in the sun for a while.', if: () => S.flags.raDay !== day, then: [
              { do: () => { S.flags.raDay = day; api.heal(1); } },
              { who: '', say: 'You sit down in the warm sand. Neither of you says anything. It\'s a very good quiet, and you feel better for it.', made: true },
            ] },
            { label: 'Could you come and light something for me?', then: [
              { say: 'People do ask. I can\'t be your light source. I\'ll tell you what I told the last one. I\'m up there every day, and I don\'t charge.', src: 'NPC Sheets/Ra.md' }, { who: '', say: 'He points straight up. You look, and then you wish you hadn\'t.' },
            ] },
          ]),
        ];
      }],
      shrug: 'I\'ve got no idea. I only ever see the tops of things.',
      about: {
        moon: { src: 'Sessions/Session Five.md', say: ['The Moon and I used to go out together. It didn\'t go well. I\'m on holiday, so that\'s all that you\'re getting.'] },
        ra: { src: 'NPC Sheets/Ra.md', say: ['I\'ve got a lot of aspects. There\'s one at the College, I think, and there\'s this one. I put as much of me into each one as I think is polite. This one\'s mostly holiday.', 'Now and then somebody wonders if they could kill me. Nobody big enough has tried for a while. I don\'t find it a very relaxing topic.'] },
        lenses: { src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', say: ['Fifty-one! In a row! I kept time with my heart, and I never missed once. It\'s the best party I\'ve ever done any work at.'] },
        snarfa: { made: true, say: ['Snarfa\'s the only person who phones me just to talk. Everybody else wants a harvest. I\'ve told him that I\'ll pick up whenever he wants me. So I\'m waiting for him to want me.'] },
        party: { made: true, say: ['There was an accident, with those travellers. I went off early, and one of them was standing in the way. He got better. I\'ve thought about it more than I\'d expected to.'] },
        seaside: { made: true, say: ['I\'ve looked at this sea every day since there was a sea. I\'d never put my feet in it. It\'s WET.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['That was a big animal. I waved. I think that it waved.'] : ['Something very big\'s in that net. I can see it from upstairs. It isn\'t angry. It\'s a long way from home.']) },
        sky: { made: true, say: ['The night when the sky went white? People keep looking at me when they say that. I do DAYS.'] },
        college: { made: true, say: ['I like the College. I burned a hole in it once. They were very nice about it, and they\'ve asked me not to stand on the lawn.'] },
      } },
    { id: 'pomfret', map: 'seaside', x: 36, y: 11, dir: 2, still: true, name: 'Mr Pomfret', faction: null,
      look: { size: 'l', skin: '#f0cfae', hair: '#8a8f98', top: '#f0e6e6', legs: '#c86a7a', apron: true, hat: 'straw', beard: '#8a8f98' },
      talk: meet('pomfret', [
        { say: 'ICES! Yes, I know it\'s December. I\'ve sold two ices since October, and I bought one of them myself.', made: true },
      ], { say: 'ICES! ... No? No.' }, [
        { label: 'Buy an ice. (10 copper)', then: [(S, api) => (api.pay(10) ? [{ who: '', say: 'It\'s vanilla, and it\'s colder than the wind. You eat the whole thing, looking at the sea, to prove that you meant to.', made: true }, { say: 'That\'s THREE I\'ve sold!', mood: 'pleased' }] : [{ say: 'You haven\'t got ten copper. I\'d give you one, but I can\'t even give them away. I\'ve tried.' }])] },
      ]),
      shrug: 'I couldn\'t tell you. I could put it in a cone.',
      about: {
        ra: { made: true, say: ['I\'ve got nothing against the gentleman. He\'s very polite. It\'s just that when he comes over, I\'m not in the ice business any more.'] },
        seaside: { src: 'Sessions/Session Five.md', say: ['Visitors save up for years to come here. Then they get off that train, and they just stand and look at the sea. I wouldn\'t try to sell them an ice for the first ten minutes. Not for the world.'] },
        nets: { made: true, say: ['I threw an ice in for whatever\'s in the net. I think it liked it.'] },
        candy: { made: true, say: ['I get the butterscotch from a gentleman with a beard. It gets here at night, and so does he.'] },
        sky: { made: true, say: ['The night the sky went white, the whole sea went white too, right out to the edge. I had my cart out. I sold NOTHING.'] },
      } },
    { id: 'wrensea', map: 'seaside', x: 29, y: 20, dir: 2, still: true, when: (S) => S.flags.wrenUp && !S.flags.wrenBack, name: 'Wren', faction: 'college',
      look: { size: 'm', skin: '#a9764f', hair: '#2a1c24', top: '#6a7a4a', legs: '#4a4a3a', cut: 'tuft', specs: true },
      talk: [(S) => [{ say: S.flags.netEnd === 'float' ? 'I put a rune on a WHALE. The College is going to tell me off for a month, and I\'m going to have the letter framed.' : S.flags.netEnd ? 'That\'s my rope used up. I\'m going to look at the sea for ten minutes, and then I\'ll take the trolley back.' : 'They\'ve tied a net full of sea to the end of a railway. It\'s a good knot. That\'s what frightens me.', made: true }, { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]],
      shrug: 'I only do runes, sorry. Does it glow?',
      about: {
        nets: { src: 'Lore/New Squishnesta.md#the-trains', say: (S) => (S.flags.netEnd ? ['Whatever was in that net, I hope it\'s having a nice day.'] : ['How heavy is that thing in the net? Not that it matters. A rune can lift a cabbage, or a house. You just need two that hate each other.', 'I\'ve got a whole box of spare runes. I\'m just mentioning it.']) },
        seaside: { made: true, say: ['I\'ve kept the runes on this line bright for nine years, and I\'ve never once got off at the end of it.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The line ends right HERE, at that buffer. Anything past that isn\'t my job.'] },
      } },
    { id: 'plumesea', map: 'seaside', x: 36, y: 8, dir: 3, still: true, away: true, when: (S) => !!S.flags.netEnd, name: 'Mrs Plume', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#4a3626', top: '#5fb0a8', legs: '#3a6a78', robe: true, hat: 'straw', cut: 'bun' },
      talk: [(S) => {
        const met = S.flags['met:plumesea']; S.flags['met:plumesea'] = true;
        return [...(met ? [{ say: 'I haven\'t had my money\'s worth of the sea yet. I\'ll let you know.', made: true }] : [
          { who: '', say: 'She\'s standing where the sand goes dark, looking at the sea. She doesn\'t turn round.', made: true }, { say: 'It doesn\'t stop. Nobody told me. I thought the sea would have another side.' },
          { who: '', say: 'You stand there and look as well. It seems to be what you do here.' }]), { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }];
      }],
      shrug: 'I don\'t know, dear. I\'m on my holidays.',
      about: {
        seaside: { src: 'Sessions/Session Five.md', say: ['I saved up for four years to see this. I\'d have done eight.'] },
        war: { made: true, say: ['I\'ve found a shell for my husband. There\'s a bit missing from it. He says there\'s a bit missing from him, too. He was joking. I think he was joking.'] },
        trains: { made: true, say: ['I had a window seat, the whole way here.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd === 'landed' ? ['I came down by the other steps, so I didn\'t have to see what they did to that whale. I\'m not from here. It\'s not for me to say.'] : ['A whale went by, a long way out, and blew. I waved. I was wearing the hat.']) },
      } },
  ];

  // ------------------------------------ under the City
  // Lartha is canon, and so is her desk. Everybody else is made up. What people in the City know about the caves is narrow, and it stays that way.
  const SPOTS = {
    stair: { at: [8, 7], none: 'the stair' }, blue: { at: [8, 22], none: 'the blue cave' },
    post: { at: [39, 7], none: 'the post' }, crack: { at: [40, 21], none: 'the crack' },
  };
  const spotIds = Object.keys(SPOTS), drewIt = (S, id) => S.flags['spot:' + id] !== undefined, allDrawn = (S) => spotIds.every((id) => drewIt(S, id));
  const spotName = (S, id) => S.flags['spot:' + id] || SPOTS[id].none;
  const named = (S) => spotIds.filter((id) => S.flags['spot:' + id]).length;
  const plans = {
    tunnels: { name: 'The upper tunnels', item: 'sheet',
      spots: (S) => spotIds.filter((id) => drewIt(S, id)).map((id) => ({ at: SPOTS[id].at, name: S.flags['spot:' + id] || 'Not named' })).concat(S.flags.heartTold ? [{ at: [45, 14], name: 'The way down' }] : []),
      note: (S) => (S.quests.rope === 3 ? `You have drawn ${spotIds.filter((id) => drewIt(S, id)).length} of the four landmarks. The way in is at the bottom.` : 'The way in is at the bottom.') },
  };
  /** Drawing one of the four, and giving it a name. */
  const nameIt = (id, names) => [(S, api) => {
    if (S.quests.rope !== 3 || drewIt(S, id)) return [];
    const put = (name) => ({ leave: true, then: [
      { do: () => { S.flags['spot:' + id] = name; } },
      { who: '', say: name ? `You draw it on the map, and write ${name.toUpperCase()} next to it. That's its name now. That's all it takes.` : 'You draw it on the map, and leave the line for its name blank. It\'s managed without a name so far.', fx: 'ink' },
      { if: () => allDrawn(S), then: [
        { do: () => { S.flags.buntLost = true; api.setQuest('rope', 4); } },
        { who: '', say: 'That\'s all four landmarks. Somewhere, a long way behind you, something goes twang. It was the rope you followed in.', fx: 'rope' },
        ...(api.sees() ? [{ who: '', say: 'You can see in the dark, so it makes no difference to you. Whoever was holding the other end of that rope may not be so lucky.' }] : [
          { who: '', say: id === 'crack' ? 'The music stops. A great warm breath comes up through the crack, as if a whole room had just laughed.' : 'You turn round too quickly, and there\'s a draught.', fx: 'blowout' },
          ...(api.runeLit() ? [{ who: '', say: 'Your lamp goes out. Your light rune doesn\'t. It\'s only ink, so there\'s nothing to blow on. Whoever was holding the other end of that rope may not have one.' }] : [
            { do: () => { S.flags.lightOut = true; } },
            { who: '', say: 'Your light goes out. It\'s very dark. You\'d thought it was dark before.' },
          ]),
          { who: '', say: 'You\'ve still got the map, and you can follow it by feel. Press M, or the Map button.' },
        ]),
      ] },
    ] });
    return [{ who: '', say: 'There\'s a line on the map for its name. What do you want to call it?' }, { menu: [...names(S, api).map((n) => ({ label: `"${n}."`, ...put(n) })), { label: 'Leave it blank.', ...put('') }] }];
  }];
  const doneRope = (S) => S.quests.rope >= 6;
  const ropeEnd = (end, say) => ({ leave: true, then: [
    { do: (S, api) => { S.flags.ropeEnd = end; S.flags.ropeDay = Math.floor(S.clock / 24); } }, ...say,
    (S) => [{ say: named(S) === 4 ? 'You named all four landmarks. I had your names on a list. I\'ve had the list since May.' : named(S) ? `You named ${named(S)} of the four landmarks. The others would like you to know that they don't mind.` : 'You didn\'t name any of the landmarks. Good. It\'ll be so much easier to file.' }],
    { do: (S, api) => { api.earn(800 + 100 * named(S)); api.setQuest('rope', 6); api.shift('college', 1, 'You drew the tunnels for Divination.'); } },
    { say: 'I had your map copied for you. Yesterday.' }, { who: '', say: 'She gives you the copy. It\'s all there, in your own handwriting, even the line that went wrong when you sneezed.' },
    { if: (S, api) => api.has('lamp'), then: [{ say: 'Keep the lamp. You\'re going to need it. I won\'t say when. It would only worry you.' }] },
  ] });
  const washedEnd = (end) => ({ do: (S, api) => { S.flags.washEnd = end; S.flags.washDay = Math.floor(S.clock / 24); api.setQuest('washed', 5); } });
  const pet = (S) => S.flags.squirrel || 'your squirrel';
  /** At the top of the squirrel tree. */
  const adopting = (S, api) => [
    { who: '', say: 'There\'s a squirrel up here as well. It\'s on the next branch, an arm\'s length away, and it hasn\'t run off.', made: true },
    { menu: [
      { label: 'Try to adopt it. (Charisma)', leave: true, then: [
        { who: '', say: 'You hold out your hand, and keep very still.' },
        { check: { stat: 'cha', dc: 6, label: 'Adopt a squirrel', planned: true, once: 'squirrel' },
          pass: [
            { who: '', say: 'It puts one paw on your finger, and thinks about it. Then it runs up your arm, gets into your bag, and turns round twice.', fx: 'take' },
            { name: { title: 'You\'ve got a squirrel', text: 'What will you call it?', idea: ['Biscuit', 'Conker', 'Mr Teeth', 'Button', 'Crumb', 'Acorn', 'Pocket', 'Nutmeg', 'Bandit', 'Twig'] },
              then: (S2, name) => [{ do: (S3, api2) => { S3.flags.squirrel = name; api2.give('squirrel'); } },
                { who: '', say: `${name} is asleep in your bag before you get to the ground. You can hear it snoring.`, learn: ['squirrel'] },
                { who: '', say: 'It\'ll help you when a job needs somebody small. If you get into a fight, you can ask it to join in. You can ask people what they think of it, too.' }] },
          ],
          fail: [{ who: '', say: 'It smells your fingers, and finds out that they aren\'t food. Then it goes round to the other side of the trunk. You could come back tomorrow, and try again.' }, { do: (S2) => { S2.flags.squirrelShy = Math.floor(S2.clock / 24); } }] },
      ] },
      { label: 'Leave it where it is.', leave: true, then: [{ who: '', say: 'You climb back down. The squirrel watches you all the way.' }] },
    ] },
  ];
  const later = (S, key) => S.flags[key] !== undefined && Math.floor(S.clock / 24) > S.flags[key];

  const below = [
    // ------------------------------------ Divination
    { id: 'lartha', map: 'divination', x: 11, y: 3, dir: 0, name: 'Lartha', faction: 'college',
      look: { size: 'm', skin: '#d8b08a', hair: '#7a5a8c', top: '#8c6aa8', legs: '#5a4672', robe: true, cut: 'bun', specs: true },
      talk: [(S, api) => {
        const q = S.quests.rope || 0, met = S.flags['met:lartha']; S.flags['met:lartha'] = true;
        const hello = met ? [] : [{ say: 'Yes. You are.', made: true }, { who: '', say: 'You were about to ask her if you were in the right place.' }, { say: 'This is Divination, and I\'m Lartha. You\'ve met one of my relations. Everybody has.', src: 'NPC Sheets/Lartha.md' }];
        const line = q >= 6 ? [{ say: S.flags.ropeEnd === 'open' ? 'The dig\'s still open. Osric and Hester each sent me a very happy letter.' : 'The dig\'s closed. We\'ve sent the lamps back. I expect it\'s very quiet down there.', made: true }] : met ? [{ say: q >= 5 ? 'There you are, with the map. You\'ve left one of the boxes empty.' : 'Hello again. No, they haven\'t. No, it\'s on the left. I\'m sorry, you haven\'t asked me those yet.', made: true }] : [];
        const work = [
          { label: q ? 'I\'m here about the flyer.' : 'Is there any work?', if: () => q < 2, leave: true, then: [
            { say: 'I know.' }, { who: '', say: 'She\'s already got it ready for you. It\'s a clean sheet of paper, pinned to a board, and the pencil\'s been sharpened.' },
            { say: 'We have a dig at the foot of the Castle\'s cliff. There are tunnels behind it, and nobody\'s made a proper map of them. The last person drew eleven tunnels. There are nine.', learn: ['dig'], mark: ['caves', 'tanners'] },
            { say: 'There are four landmarks down there with no names. Whoever draws them gets to name them. People find that they care more about that than they expected.' },
            (S2, a) => (a.sees() ? [{ say: 'I put a lamp out for you. You can see in the dark, so you won\'t need it. I did it to be polite.' }] : a.has('lantern') ? [{ say: 'You\'ve brought a lantern. It\'s a good one. Take one of our lamps as well. They like to be asked.' }, { do: () => a.give('lamp') }] : [{ who: '', say: 'She looks up at the ceiling, where a great many lamps are hanging. She thinks about it, and points, and one of them comes down to you on its rope.' }, { do: () => a.give('lamp') }]),
            { say: 'When you get there, ask for Osric Plumb or for Hester Quire. Don\'t ask for both. They\'ll argue, and you\'ll be there until Thursday.' },
            { do: (S2, a) => { a.give('sheet'); a.setQuest('rope', 2); } },
          ] },
          { label: 'Here\'s the map of the tunnels.', if: () => q === 5, leave: true, then: [
            { who: '', say: 'She lays the map flat, and puts a finger on each of the four landmarks in turn. She doesn\'t look at you. She\'s smiling at one of them.' },
            { say: 'You need to fill in this box, marked ORIGIN. You can write one word, or leave it blank. It\'s the only box that anybody upstairs will read.' },
            { say: 'If you write MADE, then Hester was right. If you write GREW, then Osric was. Either way the question\'s answered, so the College stops paying for the dig, and everybody goes home.', src: 'Lore/Places/The UKaves.md' },
            { say: 'Osric and Hester have been arguing down there for six years. They\'ve had a lovely time. Bunt would quite like to go home.' },
            { menu: [
              { label: 'Write MADE. (Hester was right. The dig closes)', ...ropeEnd('made', [{ who: '', say: 'You write MADE. You think of nineteen steps, all of them too high.' }, { say: 'Yes. That\'s what it says. In my vision, you pressed harder.' }]) },
              { label: 'Write GREW. (Osric was right. The dig closes)', ...ropeEnd('grew', [{ who: '', say: 'You write GREW. You think of a crack in the floor, with two sides that used to be one.' }, { say: 'Yes. That\'s what it says. It\'s a nice G.' }]) },
              { label: 'Leave it blank. (The dig stays open)', ...ropeEnd('open', [{ who: '', say: 'You put the pen down. Some of it was made, and some of it grew, and all of it was there before you were.' }, { say: 'Then it\'s still a question. Osric and Hester will be so pleased. They\'ll be unbearable.' }, { say: 'I\'ll get Bunt home for the holiday all the same. I\'ve written the chit. I wrote it in October.' }]) },
            ] },
          ] },
        ];
        return [...hello, ...line, { menu: [...work, { label: 'Is Professor Mirrorstone in?', if: () => !S.flags.askedMirror, then: [
          { do: () => { S.flags.askedMirror = true; } }, { say: 'She isn\'t in. She said you\'d ask, and she told me to say that it was a good question.', made: true }, { say: 'The Professor goes outside, you see. In boots. We\'re all very proud, and a little worried.', src: 'NPC Sheets/Evelyn Mirrorstone.md' },
        ] }, { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }];
      }],
      shrug: 'I do know. I don\'t think you want me to say.',
      about: {
        hours: { made: true, say: ['We foresaw the moon stopping. We thought we\'d spilled something on the page.'] },
        dean: { made: true, say: ['Dean Alistair came to ask us how he\'d die. We told him. He said that it sounded very peaceful, and went back upstairs.'] },
        dig: { made: true, say: (S) => (doneRope(S) ? [S.flags.ropeEnd === 'open' ? 'The dig\'s open. It\'ll be open next year as well. I haven\'t even had to look.' : 'The dig was open for six years. I didn\'t expect to miss it, and I do expect things.'] : ['Hester says that somebody made the caves, and Osric says that they grew. As long as they can\'t agree, it\'s research. If they ever do agree, it\'s only a hole.']) },
        caves: { src: 'Lore/Places/The UKaves.md', say: ['The caves go deep. We don\'t say how deep. It isn\'t a secret. It\'s just that we\'d have to know.', 'People come in and ask me what\'s at the bottom of the caves. I ask them which bottom.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['We\'re across from Conjuration. They bring things into the world, and we ask the things how they are.'] },
        moon: { made: true, say: ['When the Moon did that, we had a form ready. It was the wrong form. That never happens here, and nobody\'s talked about anything else.'] },
        tea: { made: true, say: ['We don\'t know who poisoned the tea. You\'ve no idea what that\'s like, in here, not to know.'] },
        maps: { made: true, say: ['The official map says it\'s complete and correct. That\'s how you can tell that it isn\'t.'] },
        admiral: { made: true, say: ['Admiral\'s asleep. He\'s having a dream about lettuce.'] },
        halfway: { made: true, say: ['Halfway won\'t come up here. I send her a card on her birthday. She\'s never told anyone when it is.'] },
        tanners: { made: true, say: ['The Tanners smells when it rains. They know. We warned them that it would, before they built it.'] },
        party: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['One of that party came to see the Professor. We were expecting her. It\'s so restful when we\'re expecting people.'] },
      } },
    { id: 'wick', map: 'divination', x: 7, y: 5, dir: 3, name: 'Wick', faction: 'college',
      look: { size: 'm', skin: '#8a5a3c', hair: '#2a1c24', top: '#d0a040', legs: '#6a4a72', robe: true, cut: 'tuft' },
      talk: meet('wick', [{ say: 'Four hundred and six lamps. Don\'t talk to me. Four hundred and seven.', made: true }, { who: '', say: 'You ask Wick why.' }, { say: 'I\'m counting the lamps, for my exam. Nobody\'s ever managed to count them. Four hundred and... oh.' }],
        { say: 'I\'ve started again. Eleven. Don\'t say anything. Twelve.' }),
      shrug: 'Is it a number? I can\'t fit another number in my head.',
      about: {
        college: { made: true, say: ['Everybody else at the College has finished for the holiday. We haven\'t. We\'re Divination, so we know exactly when we\'ll finish, and it doesn\'t help.'] },
        dig: { made: true, say: ['I went to the dig once. That\'s where you find out what a lamp\'s for.'] },
        caves: { made: true, say: ['The caves are the only place where I\'ve ever counted the lamps and got it right. There was one. It was mine.'] },
      } },
    { id: 'toft', map: 'divination', x: 16, y: 6, dir: 1, name: 'Amaryllis Toft', faction: 'college',
      look: { size: 'm', skin: '#f1d2b0', hair: '#c8b46a', top: '#5a8a5c', legs: '#3f5a48', robe: true, ears: true, cut: 'long' },
      talk: meet('toft', [{ say: 'I tell the future with ferns.', made: true }, { who: '', say: 'You ask if that\'s difficult.' }, { say: 'Ferns only ever say "damp". But they say it with such conviction.' }], { say: 'The ferns say damp.' }),
      shrug: 'I could ask the fern.',
      about: {
        college: { made: true, say: ['We burn sage to help us think, and sandalwood to calm us down. We burn incense because of the drains.'] },
        sewers: { made: true, say: ['You can smell the sewer in here when the wind\'s wrong. It\'s oddly sweet. I\'ve got a fern that\'s grown quite fat on it.'] },
        tea: { made: true, say: ['I read tea leaves as well. They\'ve asked me not to read the ones from that pot.'] },
      } },
    // ------------------------------------ the Tanners
    { id: 'tuck', map: 'tanners', x: 17, y: 9, dir: 1, when: (S) => !(S.flags.washEnd === 'down' && later(S, 'washDay')), name: 'Tuck Welt', faction: 'merchants', still: true, voice: { pitch: 1.12, pace: 1.12, loud: 1.1 },
      look: { size: 's', skin: '#e8b48a', hair: '#7a4a2a', top: '#4f7fa8', legs: '#5a4630', cut: 'tuft' },
      looks: (S) => (S.quests.washed >= 5 ? null : { lie: 1 }),
      talk: [(S, api) => {
        const q = S.quests.washed || 0;
        const hello = [{ if: () => !S.flags['met:tuck'], then: [{ who: '', say: 'A small boy is lying on his front in the road, with his face against a drain grate.' }, { say: 'ADMIRAL! ... He\'s not answering. He never was a shouter.', made: true, learn: ['admiral', 'sewers'] }, { do: () => { S.flags['met:tuck'] = true; } }] }];
        const tell = { up: [
          { who: '', say: 'You\'ve carried the sleeping tortoise up a ladder and along a street without a bump. Now you have to put the box down.' },
          { check: { stat: 'con', dc: 5, planned: true, label: 'Put the box down without a bump' },
            pass: [{ who: '', say: 'The box touches the step without a sound. Tuck looks in. He looks for a very long time.' }, { say: 'He\'s doing his asleep face.' }, { who: '', say: 'Admiral goes in the cupboard over the stove, where it\'s warm and dark. Nobody in that house will slam a door until April.' }, { do: () => { S.flags.admiralWoke = false; } }],
            fail: [{ who: '', say: 'It\'s only a small bump. In the straw, one eye opens, like somebody who\'s been sent a bill.' }, { say: 'HE LOOKED AT ME!' }, { who: '', say: 'Well, Admiral\'s awake now. They\'ll have to keep him warm and feed him by hand till spring, and he\'s going to be in a filthy temper. You\'ve never seen a boy so happy.' }, { do: () => { S.flags.admiralWoke = true; } }] },
          { do: () => { api.take('tortoise'); } },
        ], ticket: [
          { who: '', say: 'You give Tuck the ticket for his tortoise. He reads it twice. The second time, his lips move.' }, { say: 'He\'s asleep. He\'s only asleep.' }, { say: '"Collect in spring." That\'s a REAL ticket. It\'s got a line you tear along.' },
          { say: 'How many days is it until spring?' }, { who: '', say: 'You work it out together, on your fingers, and then on his, and then on the bars of the grate. He goes indoors to start crossing them off.' }, { do: () => { api.take('ticket'); } },
        ], down: [
          { who: '', say: 'You tell Tuck that Admiral\'s asleep, and warm, and being looked after by somebody who\'d really like a visitor.' }, { say: 'I can go down THERE? Me?' }, { who: '', say: 'Tuck looks at his front door. So do you. His mother\'s been standing in it for some time.' },
          { who: 'Prudence Welt', say: 'Down the sewer.' },
          { check: { stat: 'cha', dc: 6, planned: true, faction: 'merchants', label: 'Tell her about Halfway' },
            pass: [{ who: '', say: 'You tell her about Halfway, and the stove, and the shelf where everything she\'s found has a label. She doesn\'t say anything. She goes inside, and comes out with a cake.' }, { who: 'Prudence Welt', say: 'She\'s lived down there for forty years, and nobody\'s been to visit? Forty YEARS? Get your coat, Tuck.' }],
            fail: [{ who: 'Prudence Welt', say: 'No. Certainly not. I\'m going to go and look at this person first.' }, { who: '', say: 'She goes down the ladder in her good boots. She\'s gone for two hours. When she comes up, there\'s rust on her gloves, and she\'s been laughing.' }, { who: 'Prudence Welt', say: 'Sundays. He can go on Sundays. So can I.' }] },
        ] }[S.flags.washPlan] || [];
        return [...hello, { menu: [
          { label: 'Who\'s Admiral?', if: () => q < 2, leave: true, then: [
            { say: 'He\'s my tortoise. He\'s older than Grandad. He was on his boat, in the gutter, and it was raining, and then it was raining MORE.', made: true },
            { say: 'Mum says he\'s gone to live in Squishnestashire, on a farm. But I saw him go. He went DOWN.' },
            { say: 'You could go down and look for him. You\'re big. You\'ve got hands that can hold a whole tortoise.' },
            { do: () => api.setQuest('washed', 2) },
          ] },
          { label: 'I\'ve found Admiral.', if: () => q === 4, leave: true, then: [...tell,
            { say: 'I\'ve got your reward. I saved it.' }, { who: '', say: 'He gives you four copper and a button. It\'s a good button. It\'s got an anchor on it.' }, { do: () => api.earn(4) }, washedEnd(S.flags.washPlan),
            { who: '', say: 'His mother walks with you to the corner. She puts five silver in your hand and closes your fingers over it, and she can\'t quite manage to say what it\'s for.' }, { do: () => { api.earn(500); api.shift('merchants', 1, 'You found Tuck\'s tortoise.'); } },
          ] },
          { label: 'How\'s Admiral?', if: () => q === 5, leave: true, then: [{ say: ({ up: S.flags.admiralWoke ? 'He bit the coal scuttle! He\'s SO well!' : 'Shh. He\'s asleep in the cupboard. I\'m allowed to look on Wednesdays.', ticket: 'I\'ve got Admiral\'s ticket on the wall. I cross a day off every time I clean my teeth. I\'m cleaning them a LOT.', down: 'I\'m going to see him. I\'m taking a biscuit for Halfway. And I\'m taking one for Admiral, for when it\'s spring.' })[S.flags.washEnd], made: true }] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'Is it a sort of tortoise?',
      about: {
        squirrel: { made: true, say: ['Can it meet Admiral? It\'d have to be quiet. And it\'d have to wait until spring.'] },
        admiral: { made: true, say: (S) => (S.quests.washed >= 5 ? ['Admiral\'s a hundred and four. I\'m seven and a bit. He was here first, so he\'s in charge.'] : ['Admiral\'s a tortoise. He\'s green, and he\'s got a chip out of his shell just here, and he likes to eat yellow things. If you see one without a chip, that\'s a different tortoise.']) },
        sewers: { made: true, say: ['The sewer goes all the way to the sea. Or it goes all the way to the middle of the world. Mr Buckle says one, and Mum says the other, and then she says to come away from there.'] },
        caves: { made: true, say: ['I\'m not allowed in the caves. I\'m not allowed on the steps EITHER. I\'m allowed as far as the lamp.'] },
        tanners: { made: true, say: ['This street used to be all cows. INSIDE OUT ones.'] },
        geese: { made: true, say: ['Is it true the giant geese are as big as a house? A small house, or our house?'] },
        halfway: { made: true, say: (S) => (S.quests.washed >= 5 ? ['Halfway\'s got some teeth on her shelf. Somebody\'s whole TEETH. With a label on.'] : ['Half way to where?']) },
      } },
    { id: 'prudence', map: 'tanners', x: 7, y: 7, dir: 0, name: 'Prudence Welt', faction: 'merchants',
      look: { size: 'm', skin: '#e2ad84', hair: '#5a3424', top: '#7a3f5a', legs: '#4a2f44', cut: 'bun', robe: true },
      talk: meet('prudence', [
        { say: 'We aren\'t tanners. Nobody here makes leather any more. It\'s just what the street\'s called.', made: true },
        { who: '', say: 'You hadn\'t said anything. You may have sniffed.' },
      ], (S, api) => [{ say: S.quests.washed >= 5 ? ({ up: 'I\'ve been told not to use my own stove, in case I wake the tortoise.', ticket: 'I\'ve told Tuck that spring\'s a long way off. He says it\'s ninety-one tooth-cleanings.', down: 'I\'m making a cushion for Halfway\'s chair. It has to be a dark colour, because of where it\'s going.' })[S.flags.washEnd] : api.night() ? 'I\'ve had to put Tuck to bed twice. He keeps going to the window to wave at the drain.' : 'Tuck\'s still at that grate. I can see him from the window. I can see him from all of the windows.', made: true }], [
        { label: 'Your boy\'s asked me to find his tortoise.', if: (S) => S.flags['met:tuck'] && (S.quests.washed || 0) < 3, leave: true, then: [
          { say: 'Oh, he hasn\'t.', made: true }, { say: 'It went down the drain in October, in all that rain. I heard it go. It went round twice, and then it went.' },
          { say: 'I told Tuck it had gone to live in Squishnestashire. It\'s what my mother told me, about a horse.' },
          { say: 'If you do go down there, and you find it... find the shell, I mean. Would you tell him you saw it in a field?' },
          { do: (S, api) => { if ((S.quests.washed || 0) < 2) api.setQuest('washed', 2); } },
        ] },
      ]),
      shrug: 'I\'m sure somebody deals with that.',
      about: {
        tanners: { src: 'Lore/Places/The Tanners.md', say: ['We live on the hill, right by the Castle. On a clear day you can see people arriving for the parties.', 'It only smells when it rains.'] },
        castle: { made: true, say: ['We\'ve been invited to the Castle twice. The first time was a mistake. The second time, we\'d just joined the wrong queue.'] },
        admiral: { made: true, say: (S) => (S.quests.washed >= 5 ? ['Admiral was my grandfather\'s. He was a gift from somebody, and Grandfather would never say who. I thought I\'d lost him. I didn\'t like to tell anyone that I minded.'] : ['Admiral\'s a tortoise. He was a tortoise. He\'s gone to a perfectly nice farm.']) },
        sewers: { made: true, say: ['I don\'t know anything about the sewer. One doesn\'t. That\'s why it has a lid.'] },
        caves: { made: true, say: ['Two people came up those steps from the caves, right past my window. She was leading him, and he was GREY. I\'d put the kettle on before I\'d even thought about it. But by the time I got the door open, they\'d gone.'] },
        halfway: { made: true, say: (S) => (S.flags.washEnd === 'down' ? ['Halfway\'s kept every single thing she\'s found. There\'s a glove of mine down there, from when I was nine. She\'d put a LABEL on it.'] : ['I beg your pardon? Halfway to what?']) },
      } },
    { id: 'buckle', map: 'tanners', x: 27, y: 8, dir: 0, name: 'Mr Buckle', faction: 'merchants', voice: { pace: 0.85, pitch: 0.9, breath: 1.8 },
      look: { size: 'm', skin: '#d8a888', hair: '#e2e2e6', top: '#6a5a4a', legs: '#4a4038', beard: '#e2e2e6', cut: 'bald', hunch: true },
      talk: [(S, api) => {
        const met = S.flags['met:buckle']; S.flags['met:buckle'] = true;
        return [...(met ? [{ say: S.flags.ringHome ? 'My ring still fits. I had to use soap, but it fits.' : 'You\'ll want to stand on the left. The smell comes up on the right.', made: true }] : [
          { say: 'My great-grandad was the last of the real tanners. He had four vats of hides, right under where you\'re standing. That\'s why the drain\'s so big. You could get a cow down it.', made: true, learn: ['sewers'] },
          { who: '', say: 'You ask if a cow ever did go down it.' }, { say: 'Once.' },
        ]), { menu: [
          { label: 'Is this ring yours?', if: () => api.has('ring'), leave: true, then: [
            { who: '', say: 'You give him the wedding ring. He reads the tag. Then he turns the tag over and reads the back, where there\'s nothing written.' },
            { say: 'I never told my wife I\'d lost it. I said it was in my other waistcoat. I told her that for eleven years, and I never owned another waistcoat.' },
            { say: 'She must have known. She used to ask me how the waistcoat was.' }, { who: '', say: 'He doesn\'t say anything else for a bit. You find something to look at on the other side of the road.' },
            { do: () => { api.take('ring'); S.flags.ringHome = true; api.shift('merchants', 1, 'You found Mr Buckle\'s wedding ring.'); } },
          ] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'That was before my time. And I\'ve had a good deal of time.',
      about: {
        sewers: { made: true, say: ['There are two channels in that sewer, and a wheel for each. When one channel\'s full, the other one\'s dry. You can\'t fill both. It was the cheaper design.', 'Water goes where it likes. But with those two wheels, you can give it a choice of two.'] },
        tanners: { made: true, say: ['They moved the rich folk up here because it\'s high ground. We already lived here. There was a reason nobody else wanted to.'] },
        caves: { src: 'Lore/Places/The UKaves.md', say: ['The drains open into the caves, at the bottom. Nobody dug that bit. They were digging a drain, and suddenly there was nothing left to dig.'] },
        castle: { made: true, say: ['My great-grandad made gloves for the Castle. They never paid him. It\'s still in the book.'] },
        admiral: { made: true, say: ['That tortoise bit me, in the year of the comet. The other comet.'] },
      } },
    // ------------------------------------ the foot of the cliff, and the dig
    { id: 'nib', map: 'cliff', x: 23, y: 10, dir: 0, still: true, name: 'Nib Tuppence', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#c2552f', top: '#3f7a8c', legs: '#4a3a5a', hat: 'cap', hatCol: '#d0a030' },
      talk: [(S, api) => {
        const met = S.flags['met:nib']; S.flags['met:nib'] = true;
        return [...(met ? [{ say: 'Do you want a candle, or a mug? You can\'t light the mugs.', made: true }] : [
          { say: 'I was standing right here, trying to sell a candle to a man who didn\'t want one, and two people came OUT of the caves.', src: 'Lore/Places/The UKaves.md' },
          { say: 'She was leading him, and he couldn\'t see, and he was all over ash. So I said, where are you two from, then? And she said, the UK.' },
          { say: 'I was selling mugs with that on by the Thursday.' },
        ]), { menu: [
          { label: 'I\'ll have a mug, please. (30 copper)', if: () => !S.flags.gotMug, then: [() => (api.pay(30) ? [{ do: () => { S.flags.gotMug = true; } }, { who: '', say: 'The mug says THE UK, with a picture of a hole. He\'s put a candle in it for free.', fx: 'coin' }] : [{ who: '', say: 'You haven\'t got thirty copper.' }])] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'If it\'s not on one of my mugs, I don\'t know about it.',
      about: {
        caves: { src: 'Lore/Places/The UKaves.md', say: ['The caves go down. That\'s what I tell people. They say, how far? I say, how many candles do you want?', 'The College would like me to stop calling it "the UK". They\'ve got a word of their own for it. Nobody\'s ever bought a mug with that on.'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Those two who came out of the caves wouldn\'t take a candle. She didn\'t need one, and he said it wouldn\'t help. He was very nice about it.'] },
        dig: { made: true, say: ['There are three of them at the dig. They buy candles, and they buy biscuits. The boy with the rope\'s asked me what day it is. Twice, today.'] },
        castle: { made: true, say: ['The Castle\'s straight up there. Things fall off it. So far I\'ve had a hat, and half a cake.'] },
        tanners: { made: true, say: ['The Tanners is 311 steps up from here. I haven\'t counted them. I know a man who has. He says 319. We don\'t speak.'] },
        redline: { made: true, say: ['The Red Line\'s my home. I only come here to sell things to visitors. There were some, once. There were two of them.'] },
      } },
    { id: 'osric', map: 'dig', x: 9, y: 9, dir: 1, name: 'Osric Plumb', faction: 'college',
      look: { size: 'd', skin: '#c98d62', hair: '#8c8c96', beard: '#8c8c96', top: '#5a7a4c', legs: '#4a4038', hat: 'cap', hatCol: '#c9a24a' },
      talk: [(S, api) => digTalk(S, api, 'osric')],
      shrug: 'Is it a rock? No? Then you want Hester.',
      about: {
        caves: { src: 'Lore/Places/The UKaves.md', say: ['The caves grew. It took water, and time, and nobody in a hurry. They go down further than we\'ve got string.'] },
        dig: { made: true, say: (S) => (doneRope(S) && S.flags.ropeEnd !== 'open' ? ['The dig\'s closed. I\'ve folded up my chair. Then I unfolded it again.'] : ['We\'ve been digging for six years, and we\'ve done forty yards. We\'d have got further, but we keep stopping to argue.']) },
        college: { made: true, say: ['The College sends us a form each year. HAS THE QUESTION BEEN ANSWERED? We each tick a box. We never tick the same one.'] },
        sewers: { made: true, say: ['The sewer\'s nothing to do with me. It\'s bricks. A brick\'s only a rock that somebody\'s been unkind to.'] },
      } },
    { id: 'hester', map: 'dig', x: 17, y: 9, dir: 2, name: 'Hester Quire', faction: 'college',
      look: { size: 'm', skin: '#6a4230', hair: '#1c1420', top: '#b0603a', legs: '#4a3a30', cut: 'bun', specs: true },
      talk: [(S, api) => digTalk(S, api, 'hester')],
      shrug: 'Did somebody make it? If nobody made it, you want Osric, and I\'m sorry for you.',
      about: {
        caves: { src: 'Lore/Places/The UKaves.md', say: ['Somebody made the caves. All of them. You don\'t get a floor by accident. Somebody walked here, and somebody swept.'] },
        dig: { made: true, say: (S) => (doneRope(S) && S.flags.ropeEnd !== 'open' ? ['The dig\'s closed. I\'ve packed up the things I found. There\'s a very good flat stone, and I don\'t know what to do with it. It\'s Osric\'s.'] : ['Osric puts labels on the things I find. He writes ROCK. They ARE rock. That\'s not the POINT.']) },
        college: { made: true, say: ['The College wants one answer, on one line. I\'ve written them four hundred pages. Osric\'s written four hundred more, to say that I\'m wrong. We share a pen.'] },
        maps: { made: true, say: ['The official map has a small drawing of a bat where the caves are. That\'s all it says about them.'] },
      } },
    { id: 'bunt', map: 'dig', x: 15, y: 4, dir: 0, when: (S) => !(S.flags.buntLost && !S.flags.buntFound) && !(doneRope(S) && later(S, 'ropeDay')), name: 'Bunt', faction: 'college', still: true,
      look: { size: 'm', skin: '#f0cfa8', hair: '#d8a24a', top: '#4a6a9a', legs: '#3a3a4a', cut: 'tuft' },
      talk: [(S) => [
        { say: S.flags.buntFound ? 'I counted the steps on the way back. There were six hundred and one. I\'m never going to stand anywhere I can\'t see again.' : S.flags['met:bunt'] ? 'I\'ve still got the rope.' : 'I\'m holding the rope.', made: true },
        { if: () => !S.flags['met:bunt'], then: [{ do: () => { S.flags['met:bunt'] = true; } }, { who: '', say: 'You look along the rope. It goes into the dark, and there\'s nobody pulling on it.' }, { say: 'Somebody went into the tunnels with the other end. They said, "Hold this, I won\'t be long." It was Tuesday.' }, { who: '', say: 'You ask him which Tuesday. You can see that he\'s been trying not to think about that.' }] },
        { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] },
      ]],
      shrug: 'I don\'t know. I only hold the rope.',
      about: {
        dig: { made: true, say: ['Mr Plumb\'s very clever, and Miss Quire\'s very clever. I made them a pot of tea once, and put it down between them, and they both stopped arguing.', 'I\'m meant to be going home for the holiday. Nobody\'s said that I can. I don\'t like to let go of the rope.'] },
        caves: { made: true, say: ['There\'s a noise in the caves at night, down past the end of the rope. Miss Quire says that it\'s somebody, and Mr Plumb says that it\'s wind. It\'s got a TUNE.'] },
        college: { made: true, say: ['I\'m in my first year at the College. I chose Divination because my gran predicted I would.'] },
      } },
    // He went in after the rope. He is only down here until somebody finds him.
    { id: 'buntlost', map: 'tunnels', x: 28, y: 28, dir: 1, when: (S) => S.flags.buntLost && !S.flags.buntFound, name: 'Bunt', faction: 'college', still: true,
      look: { size: 'm', skin: '#f0cfa8', hair: '#d8a24a', top: '#4a6a9a', legs: '#3a3a4a', cut: 'tuft' },
      talk: [(S, api) => [
        { say: 'Hello? Is that... are you a person?', made: true }, { who: '', say: 'You say that you are.' },
        { say: 'The rope PULLED. I thought it was them, coming back. So I came in to help. I pulled in all of the rope, and there was nobody on the end of it.' },
        { say: 'Then my candle went out. They tell you to stand still if you\'re lost. So I\'ve been standing still, in the wrong place.' },
        { menu: [
          { label: 'Hold on to my sleeve. (Lead him out)', leave: true, then: [
            { who: '', say: 'He does. He holds it the same way he held the rope.' },
            ...(S.flags.lightOut ? [{ say: 'I\'ve got matches. I had them the whole time. I just didn\'t have anything to light.' }, { who: '', say: 'You hold out your lamp, and he finds it and lights it. Now there are two of you, and a tunnel, and it\'s only a tunnel.', fx: 'match' }, { do: () => { S.flags.lightOut = false; } }] : api.sees() ? [{ say: 'You can SEE? In THIS?' }, { who: '', say: 'You tell him when there\'s a step coming, and that he\'s doing very well. You\'ve heard that somebody else was led out of these caves like this, and that it worked out.', src: 'Sessions/Session Zero.md' }] : []),
            { who: '', say: 'You open the map. He counts the steps out loud, all the way back.' },
            { do: () => { S.flags.buntFound = true; } },
            { do: async () => { await api.travel('dig', 14, 2, 0, 'It\'s six hundred and one steps back to the dig.'); } },
            { who: 'Osric Plumb', say: 'Bunt! We thought you were holding the rope!' }, { who: 'Hester Quire', say: 'YOU thought he was. I said he\'d gone. I said it was too quiet.' },
            { do: () => { if (S.quests.rope === 4) api.setQuest('rope', 5); } },
          ] },
        ] },
      ]] },
    // ------------------------------------ the sewer
    { id: 'halfway', map: 'sewer', x: 28, y: 19, dir: 0, name: 'Halfway', faction: null, still: true, voice: { pace: 0.88, breath: 1.7 },
      look: { size: 'm', skin: '#7a7290', hair: '#e6e2f0', top: '#5a4a3c', legs: '#3f3830', ears: true, cut: 'long', apron: true },
      talk: [(S, api) => {
        const q = S.quests.washed || 0, met = S.flags['met:halfway']; S.flags['met:halfway'] = true;
        const settle = (plan, item, steps) => ({ leave: true, then: [...steps, { do: () => { S.flags.washPlan = plan; if (item) api.give(item); if (plan === 'up') S.flags.boxGone = true; api.setQuest('washed', 4); } }] });
        return [
          ...(met ? [{ say: q >= 5 && S.flags.washEnd === 'down' ? 'I\'ve got a second chair now, for visitors. I had to go and find one. I haven\'t needed a second chair in forty years.' : 'Wipe your feet. Yes, I know it\'s a sewer. Wipe them.', made: true, learn: ['halfway'] }] : [
            { say: 'Mind the box.', made: true }, { who: '', say: 'She hasn\'t looked up.' },
            { say: 'I\'m Halfway. It isn\'t my real name. It\'s how far I got.', learn: ['halfway'] },
            { say: 'I was on my way up to the City, to see what all the fuss was about, and I stopped here for a sit-down. That was forty years ago. I like it here. It isn\'t too bright, and I still hear the news.' },
            ...(api.sees() ? [{ who: '', say: 'She looks at you, then. She sees that you aren\'t carrying a lamp.' }, { say: 'Oh, you never. You\'re from down below, too. You came all the way UP? And was it worth it?' }] : [{ say: 'I light the stove for visitors. I don\'t need it to see by. You\'re the first visitor I\'ve had, so it\'s been a long time warming up.' }]),
          ]),
          { menu: [
            { label: 'I\'m looking for a tortoise.', if: () => q === 2, leave: true, then: [
              { say: 'Are you, now.' }, { who: '', say: 'She lifts a corner of the straw in the box. There\'s a green shell with a chip out of it, and it\'s going up and down. He\'s breathing.' },
              { say: 'He came down here in October. He had a boat, and he was still ON it. I thought, well, there\'s somebody who knows what he\'s doing.' },
              { say: 'He went to sleep in November, and he\'ll wake up in the spring. Don\'t wake him before then. A tortoise lives on what it\'s already eaten. If he\'s awake all winter, he\'ll starve, and there\'s nothing down here that\'s yellow.' },
              { say: 'Everything that washes down here belongs to somebody. I write a label for it, to say which drain it came from, and when. I put it on the shelf, and I wait for somebody to ask. You\'d be amazed how nobody asks.' },
              { who: '', say: 'You tell her about Tuck, who shouts down the drain every day.' }, { say: 'So THAT\'S who that is. "Admiral!" Every afternoon! I thought it was somebody selling fish.' },
              { do: () => api.setQuest('washed', 3) },
              { say: 'Well? He isn\'t mine. I\'ve only been minding him. What should we do?' },
            ] },
            { label: 'Could I carry him up while he\'s asleep? (He goes home now)', if: () => S.quests.washed === 3, ...settle('up', 'tortoise', [{ say: 'You could, if you\'ve got strong arms. Keep the box level, and don\'t talk to him, and if you have to sneeze, put him down first.' }, { who: '', say: 'She tucks the straw in round him. Then she does it again, though it didn\'t need it.' }, { say: 'I\'ll have to find something else to listen to. He snores. It\'s very quiet. You won\'t have noticed.' }]) },
            { label: 'Could you write me something to show the boy? (He stays till spring)', if: () => S.quests.washed === 3, ...settle('ticket', 'ticket', [{ say: 'I can do better than that. I\'ve got TICKETS. I made them in my second year here, in case it got busy.' }, { who: '', say: 'She writes out a ticket for one tortoise. She tears it along the line, and puts the other half in the straw with him.' }]) },
            { label: 'Could the boy come down here and see him? (He stays till spring, with visitors)', if: () => S.quests.washed === 3, ...settle('down', null, [{ say: 'Down here? To see the tortoise?' }, { who: '', say: 'You say yes, and to see her.' }, { who: '', say: 'She looks at her chair. There\'s only one chair. She moves it a little to the left, and then she moves it back.' }, { say: 'I\'d have to wear something NICE.' }]) },
            { label: 'What\'s on the shelf?', if: () => !S.flags.ringHome && !api.has('ring') && q >= 3, then: [
              { say: 'There are boots, and a boat, and somebody\'s teeth. There\'s a letter in a bottle. I haven\'t read it, so you needn\'t look at me like that.', made: true },
              { say: 'And there\'s this wedding ring. It came down the same week that I got here. It\'s got BUCKLE written inside it. That\'s a funny thing to call a ring.' }, { do: () => api.give('ring') }, { say: 'You go up and down to the street. See if anybody\'s missing it.' },
            ] },
            { label: 'What\'s behind that gate?', if: () => !S.flags.gateOpen, then: [
              { say: 'That gate goes down. It\'s the way I came up. If you keep left, you come out at a dig. If you don\'t keep left, you don\'t.', src: 'Lore/Places/The UKaves.md' }, { say: 'I only bolt it because it bangs. There, it\'s open. Go and see, if you like. Come back, though. People always say they will.' },
              { do: () => { S.flags.gateOpen = true; } }, { who: '', say: 'She goes over to the corner and draws the bolt. She\'s oiled it every week for forty years.', fx: 'creak' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] },
        ];
      }],
      shrug: 'I haven\'t heard anything about that down here. I\'ll keep listening at the drains.',
      about: {
        squirrel: { made: true, say: ['Is it lost? Oh, it\'s yours. That\'s nice. I don\'t get many things down here that are already somebody\'s.'] },
        admiral: { made: true, say: (S) => (S.quests.washed >= 3 ? ['Admiral\'s no trouble. He\'s the best company I\'ve ever had, and he\'s been asleep for most of it.'] : ['Is that the tortoise\'s name? I\'ve been calling him Sir.']) },
        caves: { src: 'Lore/Places/The UKaves.md', say: ['It\'s a long way down through the caves. My feet hurt just from telling you.', 'I won\'t draw you a map of the way down. It isn\'t a secret. It\'s just that you\'d go.'] },
        sewers: { made: true, say: ['They built this sewer to wash away what was left of the cows. I\'ve never seen a cow. I keep a space for one on the shelf.', 'The pink stuff\'s sugar. It comes from the Red Line, after a holiday, and it sets hard. There\'s a great lump of it on the second wheel. You\'ll have met it.'] },
        tanners: { made: true, say: ['I know everybody up in the Tanners by their footsteps. The quick one\'s a mother. Sometimes she stops over the grate. She thinks nobody can tell.'] },
        candy: { made: true, say: ['The candy gets everywhere. I pulled a boot out of a lump of it last week, and then I pulled out another one. They weren\'t a pair. So that was a bad day for two people.'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Two of them went by, on the other side of that gate, a while ago. She was telling him where to put his feet. I nearly said something. I don\'t know what I\'d have said.'] },
        moon: { made: true, say: ['I\'ve seen the Moon in the water down here. She shone down the ladder shaft, once, and sat in the gutter for an hour. She had lovely manners.'] },
      } },
    { id: 'tuckdown', map: 'sewer', x: 26, y: 19, dir: 1, when: (S) => S.flags.washEnd === 'down' && later(S, 'washDay'), name: 'Tuck Welt', faction: 'merchants', still: true, voice: { pitch: 1.12, loud: 0.6, breath: 2.5 },
      look: { size: 's', skin: '#e8b48a', hair: '#7a4a2a', top: '#4f7fa8', legs: '#5a4630', cut: 'tuft' },
      talk: [{ say: 'Shh. ... Can you hear that? That\'s Admiral SNORING.', made: true }, { who: '', say: 'You listen. It\'s very quiet. It sounds like somebody sawing a match in half.' }] },
  ];
  /** The two at the dig. They finish each other's sentences, and always wrongly. */
  function digTalk(S, api, id) {
    const osric = id === 'osric', other = osric ? 'Hester Quire' : 'Osric Plumb', q = S.quests.rope || 0, met = S.flags['met:' + id]; S.flags['met:' + id] = true;
    const lost = S.flags.buntLost && !S.flags.buntFound, over = doneRope(S), mine = S.flags.ropeEnd === (osric ? 'grew' : 'made'), theirs = S.flags.ropeEnd === (osric ? 'made' : 'grew');
    const hello = met ? [{ say: lost ? 'Have you seen Bunt? He was holding the rope for us. The rope\'s gone, and so has he.' : over ? (mine ? 'I was right about the caves. I was right for six years. I thought it would feel bigger than this.' : theirs ? 'So I was wrong about the caves. I\'ve written to say well done. I\'ve written it nine times.' : 'The dig\'s still OPEN! We\'ve got another year! Did you hear that? I\'ll have proved I\'m right by the spring!') : osric ? 'These caves grew.' : 'These caves were made.', made: true }]
      : osric ? [{ say: 'I\'m Osric Plumb. I\'m a geologist. You\'re standing in a hole that took a million years to happen.', made: true, learn: ['dig'] }, { who: other, say: 'It took eleven weeks! There are CHISEL marks!' }, { say: 'That\'s Hester. She\'s an archaeologist. She thinks somebody MADE this cave.' }, { who: '', say: 'He says "made" the way other people say "sneezed on".' }]
        : [{ say: 'I\'m Hester Quire. I\'m an archaeologist. Mind the floor. Somebody built that.', made: true, learn: ['dig'] }, { who: other, say: 'It\'s only a FLOOR because it\'s at the BOTTOM!' }, { say: 'That\'s Osric. He\'s a geologist. He thinks this cave just happened.' }];
    const news = over && !met ? [{ say: mine ? 'And the College says I\'m right. I was right for six years. I thought it would feel bigger than this.' : theirs ? 'The College has settled it, you know. I was wrong. I\'m taking it very well. Look at me.' : 'And the dig\'s still OPEN!', made: true }] : [];
    return [...hello, ...news, { menu: [
      { label: 'I\'ve come to draw the tunnels.', if: () => q === 2, leave: true, then: [
        { say: 'At last. The tunnels are through there, at the back. There are four landmarks in there that we can\'t agree about. If you put them on a map, then at least we\'ll be arguing about the same thing.' },
        ...(osric ? [{ say: 'There\'s a crack in the floor, a good way in. Look at the edges of it. Nobody made that. Just look. That\'s all I ask.' }, { who: other, say: 'And there\'s a STAIR! Ask him about the STAIR!' }] : [{ say: 'There\'s a stair in there, and somebody cut it. Look at the marks. A child could see it. I\'ve shown it to a child.' }, { who: other, say: 'And there\'s a CRACK! Ask her about the CRACK!' }]),
        { say: 'The rope only goes one way, to a hole at the far end, and nobody\'s pulled on it for weeks. For everything else, you\'ll have to follow the map you\'ve drawn. If it\'s a good map, you\'ll be back for tea.' },
        { do: () => { api.setQuest('rope', 3); api.sketch(); } },
      ] },
      { label: 'I heard somebody calling in the tunnels.', if: () => lost, leave: true, then: [{ say: 'Then that\'s Bunt! He shouldn\'t be trusted with a candle. He\'s a good boy, but he breathes too hard.' }, { say: 'Would you go and find him? If the two of us went, we\'d each go a different way.' }, { who: '', say: 'You think back. The voice came from somewhere below the long bend.' }] },
      { label: 'I\'ve finished the map.', if: () => q === 5, leave: true, then: [{ who: '', say: 'They come and look at the map, one on each side of you. For a while nobody says anything.' }, { say: osric ? `You've called it "${spotName(S, 'crack')}." Well. It's a good crack.` : `You've called it "${spotName(S, 'stair')}." Well. It's a good stair.` }, { who: other, say: osric ? 'It\'s a good MAP.' : 'It\'s a good MAP.' }, { who: '', say: 'You leave them agreeing about that. It doesn\'t seem to have happened before, and neither of them knows what to do next.' }, { say: 'Take the map to Lartha, in Divination. There\'s a box on it to say whether all this was made, or it grew. Whatever you write... well. Whatever you write.' }] },
      { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
    ] }];
  }

  Object.assign(uses, {
    // the four
    longstair: [
      { who: '', say: 'There\'s a stair cut into the rock. It\'s wet, and it goes up as far as a wall, and stops. Each step\'s as high as your hip.', made: true },
      { look: { id: 'stair', label: 'Look over the stair', none: 'It\'s a stair. You climb two steps, and then you need a rest.',
        tiers: [[5, 'Somebody cut these steps. They weren\'t worn by water. You can put your thumb in the chisel marks.'], [10, 'There are nineteen steps, and they\'re all exactly the same height. Whoever cut them didn\'t need to measure. They were the right size for them.'], [15, 'The chisel marks slope upward, so the stair was cut from the bottom. Somebody was on their way up, and then, just here, they changed their mind.']] } },
      ...nameIt('stair', () => ['Mind Your Knees', 'Somebody Else\'s Stair', 'The Second Thought']),
    ],
    blueroom: [
      { who: '', say: 'The cave\'s full of mushrooms, as pale as milk, and each one has a little light in it. If you hold your breath, they go dim. If you breathe out, they light up again.', made: true, fx: 'shimmer' },
      (S, api) => (api.sees() ? [{ who: '', say: 'You know these mushrooms from home. You had an aunt who couldn\'t be left alone with them.' }] : []),
      { look: { id: 'blue', label: 'Look over the cave', none: 'It\'s blue. It\'s all very blue.',
        tiers: [[5, 'The mushrooms grow in rows. They aren\'t very straight, but they\'re rows.'], [10, 'It might be a garden that nobody\'s looked after for a very long time. Or it might just be where the damp is.'], [15, 'There\'s a flat stone, at a good height for sitting on. Somebody used to sit here. They haven\'t sat here lately.']] } },
      ...nameIt('blue', () => ['The Blue Room', 'Breathe Out', 'Good Night']),
    ],
    waypost: [
      { who: '', say: 'It\'s a post, carved out of stone, and it\'s taller than you are. The corners are still sharp, and there\'s a neat gold fan near the top.', made: true },
      (S, api) => (api.sees() ? [{ who: '', say: 'There\'s small square writing on it, and you can read it. You haven\'t seen that writing since you were little. It says how far it is to somewhere, in a measure nobody uses up here. It\'s a long way. Under that, it says: MIND THE STEP.', fx: 'page' }] : [{ who: '', say: 'There\'s writing on it. It\'s small, and very square, and it isn\'t in any language you can read. Somebody\'s been keeping the moss off it.' }]),
      { look: { id: 'post', label: 'Look over the post', none: 'It\'s a post. It\'s a much better post than you were expecting.',
        tiers: [[5, 'It isn\'t the same stone as the wall. Somebody brought it here, and that can\'t have been easy.'], [10, 'It\'s facing the other way, toward somebody coming up. You\'re looking at the back.'], [15, 'There\'s a hole in the top, to hold a lamp. There\'s a little soot in it, and the soot isn\'t old.']] } },
      ...nameIt('post', (S, api) => ['Good Manners', 'Whatever It Says', ...(api.sees() ? ['Mind the Step'] : ['The Back of a Sign'])]),
    ],
    floorcrack: [
      { who: '', say: 'There\'s a crack in the floor, as long as you are, and no wider than a hand. Warm air\'s coming up out of it. So is some music.', made: true, fx: 'jazz' },
      { who: '', say: 'It\'s a trumpet. It\'s a very long way down, and it\'s having a wonderful evening.' },
      { look: { id: 'crack', label: 'Look over the crack', none: 'You put your eye to the crack. All you can see is a gold light, a long way off, like a lamp in somebody else\'s house.',
        tiers: [[5, 'Nobody cut this crack. The two sides match. It was all one stone, and then it split.'], [10, 'The air coming up smells of smoke, and oranges, and somebody\'s good coat.'], [15, 'You knock on the floor, twice, to hear if it\'s hollow. There\'s a pause. Then somebody bangs back, three times, with what sounds like a broom.']] } },
      ...nameIt('crack', () => ['The Neighbours', 'Keep It Down', 'Second Trumpet']),
    ],
    hello: [(S) => (S.flags.buntLost && !S.flags.buntFound && !S.flags.heardBunt ? [{ do: () => { S.flags.heardBunt = true; } }, { who: '', say: 'Somebody says, "Hello?"' }, { who: '', say: 'It\'s a small voice, trying to sound like a bigger one. It came from somewhere below you on the map. There must be another passage down there.' }] : [])],
    ropecoil: [(S) => [{ who: '', say: S.flags.buntFound ? 'It\'s the rope. Somebody\'s tied this end to a very large rock, and run the rest of it back through the tunnels, as far as the hole. Nobody has to hold it any more.' : S.flags.buntLost ? 'There\'s no rope here, and no Bunt. There\'s just a clean patch in the dust, where they both used to be.' : 'It\'s a coil of rope. One end goes off into the dark. You give it a small tug. After a while, very gently, something tugs back.', made: true, fx: 'rope' }]],
    trestle: [(S) => (S.quests.rope >= 6 && S.flags.ropeEnd !== 'open' && Math.floor(S.clock / 24) > S.flags.ropeDay ? [{ who: '', say: 'It\'s a bare table. They\'ve packed up everything that they found.', made: true }] : [{ who: '', say: 'It\'s a table of things they\'ve dug up, each with a label. Most of the labels say TOOL. Under that, in different ink, somebody\'s written ROCK. Under one of those, somebody\'s written TOOL again, so hard that the pencil\'s gone through.', made: true }])],
    spoil: [{ who: '', say: 'It\'s the earth they\'ve dug out. Somebody\'s sorted it into two heaps, and then somebody else has sorted it back again.', made: true }],
    potplant: [{ who: '', say: 'It\'s a potted plant. It leans over to read your palm. You get the feeling that it\'s seen better, and that it\'s too polite to say so.', made: true }],
    // the sewer
    tannergrate: [(S, api) => {
      const q = S.quests.washed || 0;
      return [{ who: '', say: 'It\'s an iron grate, a good yard across, with a ladder under it. The air coming up\'s cool, and it smells like a sweetshop that\'s been flooded.', made: true, learn: ['sewers'] },
        ...(q < 2 ? [{ who: '', say: 'You\'ve got no reason to go down there. You\'re very glad about it.' }] : [{ menu: [
          { label: 'Climb down into the sewer.', leave: true, then: [{ do: async () => { await api.travel('sewer', 5, 4, 0, 'You climb down.'); } }, { if: () => !S.flags.sawSewer, then: [{ do: () => { S.flags.sawSewer = true; } }, { who: '', say: api.sees() ? 'You can see perfectly well. It\'s a good clean dark, with a bit of an echo. It almost feels like home.' : api.has('lantern') || api.has('lamp') ? 'Your light only reaches a little way along the wall.' : 'You can see your hands, and not much else. A lantern would\'ve been a good idea.', fx: 'drip' }] }] },
          { label: 'Leave it.', leave: true },
        ] }])];
    }],
    ladderup: [(S, api) => [{ who: '', say: 'It\'s the ladder up to the street. There\'s a square of daylight at the top, with bars across it.', made: true }, { menu: [{ label: 'Climb up to the Tanners.', leave: true, then: [{ do: async () => { await api.travel('tanners', 18, 10, 0, 'You climb up.'); } }] }, { label: 'Not yet.', leave: true }] }]],
    drainpipe: [{ who: '', say: 'It\'s a pipe in the wall. A small pink drop comes out of the end, hangs there, and goes back in.', made: true, fx: 'drip' }],
    sluice: [(S) => [{ who: '', say: S.flags.sluice ? 'It\'s an iron wheel, for the water. The channel on this side\'s dry, so you can cross it. You can hear the other channel running.' : 'It\'s an iron wheel, for the water. The channel on this side\'s full, a yard deep, and pinkish. There\'s an arrow on the wheel. It points both ways.', made: true }, { menu: [
      { label: 'Turn the wheel. (The water changes sides)', leave: true, then: [{ do: () => { S.flags.sluice = !S.flags.sluice; } }, () => [{ who: '', say: S.flags.sluice ? 'The wheel\'s stiff, and then it spins. The water on this side drains away like a bath, and somewhere over on the far side, the other channel fills up.' : 'The wheel spins back. This side fills up again, noisily.', fx: 'sluice' }]] },
      { label: 'Leave the wheel alone.', leave: true },
    ] }]],
    sluice2: [(S, api) => {
      if (S.flags.clogGone) return [{ who: '', say: S.flags.sluice ? 'It\'s the second wheel. The far channel\'s full. The one you crossed to get here is dry.' : 'It\'s the second wheel. The far channel\'s dry. The one you crossed to get here is full.', made: true }, { menu: [
        { label: 'Turn the wheel. (The water changes sides)', leave: true, then: [{ do: () => { S.flags.sluice = !S.flags.sluice; } }, () => [{ who: '', say: S.flags.sluice ? 'The far channel fills up, and the near one drains. You can go back the way you came.' : 'The near channel fills up behind you, and the far one drains with a long rude noise. You can go on.', fx: 'sluice' }]] },
        { label: 'Leave the wheel alone.', leave: true },
      ] }];
      const free = [{ do: () => { S.flags.clogGone = true; api.shift('mechanics', 1, 'You unblocked the sewer under the Tanners.'); } }, { who: '', say: 'The wheel\'s clear, and dripping. It\'ll turn easily now.' }];
      return [
        { who: '', say: 'There\'s a second wheel under here somewhere. All you can see is a great lump of taffy. It\'s been washing down from the Red Line for years, and it\'s got boots stuck in it, and spoons, and somebody\'s hat.', made: true },
        { who: '', say: 'The lump turns round, so that the hat\'s facing you.', fx: 'clog' },
        { menu: [
          { label: 'Wind it round the wheel. (Intelligence)', leave: true, then: [{ check: { stat: 'int', dc: 6, planned: true, label: 'Find the end of the taffy, and wind', pal: 'goes round the lump of taffy with its nose down, looking for an end' }, pass: [{ who: '', say: 'You find a loose end, hook it on the wheel, and turn. The taffy comes off the wall and winds round and round, with a noise like a very long complaint. Now you\'ve got the largest sweet in the City.' }, { who: '', say: 'You roll it into the channel, and it floats off into the dark. The hat\'s the last thing you see. It seems to be raised, to say goodbye.' }, ...free], fail: [{ who: '', say: 'You find a loose end, and pull. The taffy swings a boot at you.' }, { battle: 'clog', win: [{ who: '', say: 'The taffy\'s had enough. It lets go of the wheel, pours itself into the channel, and floats away. It takes the hat.' }, ...free], lose: clogLose(api) }] }] },
          { label: 'Fight the taffy. (Prowess)', leave: true, then: [{ battle: 'clog', win: [{ who: '', say: 'The taffy\'s had enough. It lets go of the wheel, pours itself into the channel, and floats away. It takes the hat.' }, ...free], lose: clogLose(api) }] },
          { label: 'Leave it alone.', leave: true },
        ] },
      ];
    }],
    sumpgate: [(S) => [{ who: '', say: S.map === 'tunnels' ? 'It\'s an iron gate, bolted on the other side. You can smell sugar, and toast.' : 'It\'s an iron gate, with some steps behind it that go down. It\'s bolted. The bolt\'s been oiled, so it must be somebody\'s. You feel that you ought to ask.', made: true, fx: 'creak' }]],
    lostshelf: [(S) => [{ who: '', say: 'Small lost things stand in rows, and every one has a tag. BOOT, LEFT. BOOT, LEFT. BOAT, HIS. TEETH (NOT MINE). Each tag says which drain it came down, and when.', made: true }, ...(S.flags.washEnd === 'down' ? [{ who: '', say: 'There\'s a gap on the shelf now, but the tag\'s still there. It says GLOVE, CHILD\'S. Under that, in the same square writing, it says: ASKED FOR.' }] : [])]],
    stove: [{ who: '', say: 'It\'s a small iron stove, with a kettle on it, and one cup.', made: true, fx: 'crackle' }],
    armchair: [(S) => [{ who: '', say: S.flags.washEnd === 'down' ? 'It\'s an armchair with a new cushion. The cushion\'s a dark colour, and somebody\'s sewn a tortoise on it.' : 'It\'s an armchair. It\'s worn into the shape of one person.', made: true }]],
    tortoisebox: [(S) => [{ who: '', say: S.quests.washed >= 3 ? 'It\'s a box of straw, with a tortoise\'s shell in it. It goes up, and it goes down. There\'s a card: NOT UNTIL SPRING.' : 'It\'s a wooden box, full of straw. There\'s a card on it: DO NOT.', made: true }]],
  });
  function clogLose(api) {
    return [{ who: '', say: 'You wake up at the bottom of the ladder, very sticky. The water washed you here. Somebody\'s put a folded coat under your head, and gone away again.' }, { do: () => api.carriedOut('sewer', 5, 4, 0) }];
  }

  npcs.push(...redline, ...redline2, ...party, ...college, ...railway, ...coast, ...below);
  // What people who were here already have to say about it.
  for (const [id, about] of Object.entries({
    robert: { caves: { src: 'Sessions/Session Zero.md', say: ['Two people walked in here, covered in cave dirt. I\'d just done the floor.', 'I asked them where they\'d come from. They pointed DOWN.'] } },
    oldmunchkin: { caves: { src: 'Lore/Places/The UKaves.md', say: ['There are caves under the City, and they go deep. That\'s what my gran said. She said it in a voice that meant don\'t ask for the rest.'] }, sewers: { made: true, say: ['The sewers run out into the caves, not into the river. If they ran into the river, I\'d have had something to say about it.'] } },
    student: { caves: { src: 'Lore/Places/The UKaves.md', say: ['The College pays people to study the caves. They\'re geologists and archaeologists. It\'s a good job. It never finishes.'] }, dig: { made: true, say: ['There are two people at the dig, and they\'ve shared a tent for six years. Each of them\'s asked for a wall down the middle.'] } },
    dwarf: { caves: { made: true, say: ['We dwarves don\'t dig there. Those caves are already dug. You ask yourself who by, and then you go home and have your dinner.'] }, sewers: { made: true, say: ['The sewer under the Tanners gets blocked. It\'s the candy. We send somebody to clear it every year, and every year they come back with one boot.'] } },
    regular: { caves: { made: true, say: ['I knew a man who went into the caves. He came out again. That\'s the whole story. People are always disappointed.'] } },
    mapmaker: { caves: { made: true, say: ['We\'ve drawn a small bat on the map, where the caves are. It\'s a very accurate bat.'] }, tanners: { made: true, say: ['The Tanners is all in the right place on our map. Nobody up there complains about the map. They complain about the smell.'] } },
    tibb: { dig: { made: true, say: ['Bunt\'s on that dig! Is he back? He\'s my room-mate. I\'ve been eating his biscuits. I thought he\'d be back by now.'] } },
    alby: { sewers: { made: true, say: ['I think about the sewers when I\'m washing up. It all goes down there in the end. There might be somebody at the bottom, holding a bucket.'] }, dig: { made: true, say: ['I send tea out to that dig, and they send the cups back washed. You can always tell who\'s been brought up right.'] } },
    rivet: { sewers: { made: true, say: ['There\'s two wheels down in that sewer. If one\'s stuck, go and look at the other one. That\'s all plumbing is, they just charge more for it.'] } },
    bambi: { sewers: { made: true, say: ['I rinse my baking pans, and it all goes down the sewer. I do hope nobody minds it.'] } },
  })) {
    const n = npcs.find((k) => k.id === id);
    for (const [k, a] of Object.entries(about)) { if (n.about[k]) throw new Error(`${id} already has something to say about ${k}`); n.about[k] = a; }
  }

  // What people say about the weather, before anything else and once a day.
  // All of it is made up, and none of it matters to a job. The party has none:
  // their lines are their players'. Snow never outlasts the fall, so nobody
  // talks about yesterday's.
  const smalltalk = { made: true, lines: {
    hob: { rain: 'Everything I cut in the morning has grown back by tea. That\'s rain for you.', storm: 'I\'ve come down off the ladder. I\'m not stupid.', wind: 'You can\'t cut a hedge straight in this wind. It keeps leaning out of the way.', snow: 'Snow on a hedge makes it look level. I leave it on as long as I can.' },
    dagny: { rain: 'I\'ve brought my soap out. It\'s raining, and that\'s the nearest I\'ve had to a bath since the moon stopped.', storm: 'Don\'t tell Ottar there\'s a storm on. He\'s holding a spanner, and he\'d only worry.', wind: 'If the wind blows Ottar over, does that count as lying down? I\'d better look it up before it gets any stronger.', snow: 'There\'s snow on Ottar\'s shoulders. I was going to brush him off, but he looks that peaceful. I\'ll do it at dinner time.' },
    ziggy: { rain: 'It\'s raining. I could run between the drops, if anybody\'d let me run.', storm: 'Was that thunder, or was that a job? That sounded like a job.', wind: 'You hear that? Even the wind\'s going somewhere.', snow: 'It\'s snowing. Look at it, look how slow it comes down! It\'s like watching Slo Mo put his shoes on.' },
    minnie: { rain: 'Rain makes the high notes go flat. It makes everything go flat, if you leave it out.', storm: 'Thunder comes in too early. It always has.', wind: 'Hold on to your music, if you have any.', snow: 'Put your gloves on. A pianist looks after her fingers, and so should everybody.' },
    barrow: { rain: 'Things are heavier when they\'re wet.', storm: 'I don\'t carry metal in this.', wind: 'I was carrying a mattress on a day like this. I ended up in Hamlet.', snow: 'You can slide things, in snow. It feels like cheating.' },
    lartha: { rain: 'You left your window open in this rain. It\'s all right. You closed it.', storm: 'That was the fourth thunderclap. There\'ll be eleven.', wind: 'Your hat\'s in the river. Or it will be. Hold on to it, or don\'t. It comes to the same.', snow: 'We foresaw this snow for the ninth. The ninth has written to apologise.' },
    tuck: { rain: 'It was raining like this when Admiral went down the drain. It was raining more. It was raining UP.', storm: 'Admiral doesn\'t like bangs. I hope he\'s got something over his head.', wind: 'My flag blew down the hole. So Admiral\'s got a flag now.', snow: 'I made a tortoise out of snow. It\'s a good one. It\'s not as good as Admiral.' },
    prudence: { rain: 'I am so sorry about the smell. There is no smell.', storm: 'We are the highest street in the City. My husband was very pleased about that when we bought it.', wind: 'At least the wind blows the smell toward the Castle.', snow: 'It\'s the one week of the year when we live on a hill and nobody can smell a thing.' },
    buckle: { rain: 'Here comes the rain. Breathe in. That smell\'s history, that is.', storm: 'Great-grandad used to say that thunder was the cows, coming back.', wind: 'I haven\'t got a hat. I had one. You see how that went.', snow: 'The snow melts first over the old vats. There are four of them. I could walk round them with my eyes shut.' },
    nib: { rain: 'It\'s dry in the cave! Candles! It\'s lovely and dry!', storm: 'I heard a bit of the Castle come down just now. It sounded expensive.', wind: 'I\'m going to sell a lit candle to a man in a gale. Watch this.', snow: 'Mugs! For hot drinks! We\'ve only got candles, haven\'t we? I see that now.' },
    mab: { rain: 'It\'s saving me from washing them.', storm: 'Turnips don\'t mind thunder. I\'ve looked into it.', wind: 'If you see a hat go past, it\'s mine.', snow: 'I left them out in the snow for an hour, and now I can\'t tell which ones are turnips.' },
    odda: { rain: 'Wet cabbages weigh more. Everybody thinks I don\'t know that.', storm: 'Thunder makes the runes jumpy. I\'ve told the squash to hold on.', wind: 'Somebody opened both doors at once, and the wind took a whole roll of single tickets.', snow: 'The train\'s on time. Whatever the snow does to it, we\'re saying that it\'s on time.' },
    punt: { rain: 'It is raining outside the station. We do not have it in here.', storm: 'We shall be running normally. Do not touch anything metal, or anything normal.', wind: 'A following wind makes no difference whatever. We put it on the board, all the same.', snow: 'The right kind. I went out and had a word with it.' },
    plume: { rain: 'It\'ll be nice at the seaside. It\'s always nice there. It is in the picture.', storm: 'I expect the storm\'s worse at home. I expect they\'re thinking of me.', wind: 'I\'ve pinned my hat on. I\'ve pinned it to me.', snow: 'I\'ve brought the wrong shoes for snow, and I don\'t care.' },
    wren: { rain: 'The runes fizz a bit in the wet. It\'s not a fault. It\'s a noise.', storm: 'There\'s a line down somewhere, and it\'s going to be at the far end. It\'s always at the far end.', wind: 'The wind took my hat once, and I found it at Third Stop. I live at the other end.', snow: 'Snow doesn\'t settle on the rail. It gets that far, and thinks better of it.' },
    thrupp: { rain: 'Rain\'s good for the cabbages. We all voted for that, all fourteen of us. I had it framed.', storm: 'I rang the bell at the thunder, and the thunder rang it back.', wind: 'Seven of us say the wind\'s from the west. You can guess what the other seven say.', snow: 'Frost makes a cabbage sweeter. You wouldn\'t think there was any more that a cabbage could do.' },
    wat: { rain: 'Wet cabbages are slippy. I\'ve thrown one clean over the car. Twice.', storm: 'I\'m the tallest thing for eleven miles. In a storm, I load sitting down.', wind: 'You have to aim a bit to the left in this wind.', snow: 'I threw a snowball in with the cabbages by mistake. It\'s gone to the City. I hope it\'s nice there.' },
    nell: { rain: 'If you stand in the middle of a cabbage, it rains UP.', storm: 'I counted after the flash and got to nine, and then I counted again, and it was at the end of the FIELD.', wind: 'If I had a really big leaf, the wind could take me with it.', snow: 'There are fourteen snowmen. Seven of them aren\'t speaking to the other seven.' },
    onley: { rain: 'Rain washes the onions out of your eyes. It\'s the best day of the month.', storm: 'There goes the third stop. No, that lightning was behind it. I hope it was behind it.', wind: 'The wind blows the smell of onions off us, and on to somebody else. We\'ve had complaints from cows.', snow: 'White onions, on brown earth, under white snow. I went out to pick some, and I came back with a stone.' },
    sib: { rain: 'The rain gets in at the slot of the post box. I\'m going to put up a little roof for it, with its own little gutter.', storm: 'The post still goes in a storm. I walk it to the train. It\'s eleven steps, and I run nine of them.', wind: 'The wind got one letter away from me. It went off toward Hamlet. I did wonder.', snow: 'You can see from the footprints where everybody\'s been. Nobody\'s been to the post box.' },
    tam: { rain: 'Is it raining? I thought that was me.', storm: 'I can\'t see the storm for crying, but it\'s a good loud one.', wind: 'The onion smell\'s all blowing that way today. I\'m sorry for anybody over there.', snow: 'Onions keep for ever in the cold. So do I, Mum says.' },
    tim: { rain: 'People slip, in the rain. I\'ve made up all the beds.', storm: 'If anyone asks you to hold up a metal rod in this, for their studies, say no, and send them to me.', wind: 'I\'ve had people with grit in the eye all day. I sometimes think that it\'s always the same bit of grit.', snow: 'It\'ll be sprained wrists, in this snow. You wait. Everybody puts a hand out when they fall.' },
    brow: { rain: 'So that\'s what eyebrows are for. The rain\'s going straight in my eyes.', storm: 'It\'d be nice to be able to look worried about the thunder.', wind: 'My whole forehead can feel that wind.', snow: 'Snow lands on my forehead, and I look delighted. I can\'t help it.' },
    eustace: { rain: 'The rain\'s getting in! It\'s getting in through the roof I fixed!', storm: 'Four of those lightning bolts, and a big enough jar! That\'s all I\'m asking!', wind: 'The wind blows down the furnace, and the furnace likes it! Look at it! Stand back!', snow: 'Every snowflake\'s different! Every one! And nobody\'s even checking the work!' },
    muriel: { rain: 'The rain isn\'t getting in through the roof. It\'s getting in through what Eustace did to the roof.', storm: 'Eustace has put a jar on the roof, for the lightning. I\'ve taken the lid away twice.', wind: 'I\'ve put a weight on everything that matters, and on Eustace.', snow: 'I nearly put a blanket over the crate. It\'s a cold corner. For a crate.' },
    fillibus: { rain: 'I hear it\'s raining, darling. We haven\'t had weather in here since the accident.', storm: 'That storm isn\'t one of mine. I\'d be so proud if it were.', wind: 'That wind\'s a cousin of my little draughty one, I expect. They do visit.', snow: 'Is it snowing? How chic. I\'ll have my eyes done to match.' },
    jasper: { rain: 'I shall remain indoors. One has seams.', storm: 'I was struck by lightning, once, in the courtyard. I have pointed north ever since.', wind: 'I believe the wind is whistling through me. I do apologise.', snow: 'I stood guard in snow like this, in my day. In the morning they had to dig out four of us, and one was a statue.' },
    gloop: { rain: 'It rained. It always rains where I work. I bring it with me.', storm: 'It\'s a bad night to be out. It\'s a good night to be asking who else was.', wind: 'The wind keeps putting my cigarette out. I\'m starting to take it personally.', snow: 'Snow is good for my trade. Everybody signs it.' },
    jeff: { rain: 'The rain just hisses when it hits me! I\'m like a kettle! It\'s honestly great!', storm: 'Do NOT race lightning. I raced it.', wind: 'It\'s a windy day! Nobody stands behind me on a windy day!', snow: 'I went for a run, and I melted a path! Now everybody\'s using my path!' },
    carver: { rain: 'Rain finds every mistake you ever carved. It runs down it and points.', storm: 'I\'m outside in a thunderstorm, holding a metal chisel. Go on. Say something.', wind: 'I was cutting an R when the wind blew dust in my eye, and that\'s why it\'s a B.', snow: 'The snow\'s filled in all my letters. The arch says nothing now. It looks better.' },
    tibb: { rain: 'The hacky sack\'s heavier when it\'s wet. It\'s more of a hacky puddle.', storm: 'Orsa says we should go in, out of the lightning. But we\'ve got a streak!', wind: 'I kick the bag, and the wind brings it back. I don\'t need Orsa at all.', snow: 'We keep losing the bag in the snow. It\'s a white bag. I don\'t know why it\'s white.' },
    orsa: { rain: 'I could keep the rain off us with a spell. It\'s on the syllabus. It\'s on next year\'s syllabus.', storm: 'We\'re the tallest things on this lawn, and there\'s lightning. I\'ve told Tibb. Tibb says we\'ve got a streak.', wind: 'It isn\'t cheating if the wind moves the bag.', snow: 'No two snowflakes are the same. I\'ve checked nine. I was told to stop.' },
    queuer: { rain: 'People come in out of the rain, and then there\'s a proper queue. I\'m hoping.', storm: 'I counted between the flash and the bang. The storm\'s moving off. It\'s let somebody else go first.', wind: 'The floating stones drift a bit in the wind. You have to be patient with them.', snow: 'Somebody said it was snowing. I didn\'t want to lose my place to go and look.' },
    crome: { rain: 'I have a form for blocked gutters. I\'ve sent it to the gutters.', storm: 'That noise will be roof tiles. That\'ll be a form for every tile.', wind: 'Shut the door, please. I have papers. I had papers.', snow: 'There\'s snow over everything. It\'s quite tidy, really. I went out and looked at it.' },
    ottoline: { rain: 'People come into libraries when it rains. Everybody says so. I\'ve put out a second chair.', storm: 'The books don\'t like thunder. One of them\'s hiding behind me, and I\'m pretending I haven\'t noticed.', wind: 'The wind blew something in under the door. It was a leaf. I stamped it.', snow: 'It\'s very quiet in here. It\'s always very quiet. But with snow outside, it feels as if it\'s on purpose.' },
    sedge: { rain: 'I ought to have something to say about where rain goes. I had a whole book on drains.', storm: 'Is that thunder outside? I thought it was my stomach.', wind: 'Don\'t open that door. There are forty pages here, and they aren\'t numbered.', snow: 'Is it winter? It was October. I sat down in October.' },
    oldelf: { rain: 'It rained in chapter four, also.', storm: 'We used to make storms by hand.', wind: 'One does not get the winds one used to.', snow: 'Ah. This will be somebody\'s first snow. How nice for them.' },
    martha: { rain: 'Wipe your feet, darling, and then stand on that mat. No, on that one.', storm: 'I\'ve got eleven crates of glass coming over a river in this storm. I\'m not thinking about it.', wind: 'Everything in here has a paperweight. The paperweights have a page of their own in the ledger.', snow: 'I put in for salt for the paths in August. Nobody laughed at me to my face.' },
    alby: { rain: 'I swept that quad. Now it\'s swept and wet.', storm: 'It\'s all right in here. The College has thick walls. Sit by the teapot till the storm\'s over.', wind: 'I sweep up the leaves at half past seven, and by nine the wind\'s brought them all back to work.', snow: 'I cleared a path. Then it snowed, and I cleared it again. It\'s a nice job, though. You can see where you\'ve been.' },
    penny: { rain: 'I like the rain on this roof. There\'s a rune up there that makes it quieter. You can\'t make it stop. People have tried.', storm: 'You\'re safe from the storm in here. You\'re safe from nearly everything in here.', wind: 'Somebody left the door open, and the wind got in. That\'s where my homework went.', snow: 'Every snowflake\'s a tiny rune, if you look at it. They don\'t do anything. I think they\'re just practising.' },
    dunnage: { rain: 'It\'s raining. You see? Damp.', storm: 'I\'ve got a bucket out for the storm. It\'s the same bucket.', wind: 'There\'s a draught on those stairs when the wind\'s up. I put it in the book.', snow: 'Wipe your feet, please. Snow\'s only damp that hasn\'t started yet.' },
    bettina: { rain: 'I\'m drawing these spirals in time with the rain. The rain keeps speeding up.', storm: 'That thunder went right through number one hundred and ninety. It\'s got a corner now.', wind: 'The wind makes the candles lean, and then the spirals lean.', snow: 'It\'s snowing. I\'ll look at it when I\'ve finished this one.' },
    hallow: { rain: 'It\'s raining. Have some soup.', storm: 'There\'s a storm. Have some soup, and sit away from the door.', wind: 'The wind gets in the flue, and the bread comes out leaning. It\'s still bread.', snow: 'It\'s snowing, so there\'s soup, and there\'s a pudding, and I won\'t be argued with.' },
    oldmunchkin: { rain: 'Good, it\'s raining. The river was looking thin.', storm: 'You can hear the river from here. You\'re not meant to hear the river from here.', wind: 'The wind\'s blowing upstream. The river doesn\'t know which way to go.', snow: 'Snow doesn\'t settle on the river. The river\'s never once let it.' },
    student: { rain: 'I know there\'s a spell for rain. We do it next year.', storm: 'That bang was thunder. I think that one was thunder.', wind: 'Those were my notes that just blew past.', snow: 'The snow isn\'t magic. I checked. I was a little disappointed.' },
    posy: { rain: 'The bean bag\'s full of water. It weighs as much as a cat.', storm: 'Bess says we can\'t go up the ladder in a storm. I didn\'t want to go up the ladder in a storm.', wind: 'The wind keeps blowing the lamps out. I light one, and I hear the last one go.', snow: 'The snow makes the lamps look much brighter. People keep saying well done to me.' },
    bess: { rain: 'I\'ve got a dry sock in my pocket, in case we need another bean bag.', storm: 'I\'ve tied the ladder to the lamp. Or I\'ve tied the lamp to the ladder. One of them\'s safe.', wind: 'We can still play in the wind. We just have to run more.', snow: 'I like the snow. When you drop the bean bag, it doesn\'t make a noise, so nobody knows.' },
    farmer: { rain: 'That rain\'s done more work today than I have all week.', storm: 'The squash will be flat by morning. All of it. Flat and wet.', wind: 'Hold on to your hat. This is my spare. My good one blew off, and it\'s in Hamlet.', snow: 'There\'s snow on the field, so that\'s the field done for today. That\'s all the fields done for today.' },
    dwarf: { rain: 'So water falls on top of the ground, up here? No wonder nobody lives up here.', storm: 'We don\'t have thunder under the ground.', wind: 'I can hear something loose, up there in the wind. Somebody should tighten it.', snow: 'The sky\'s coming down in pieces. Is that right? Is it meant to do that?' },
    cornerkid: { rain: 'I\'m not wet. This is a look.', storm: 'I\'m not scared of thunder. I\'m just standing in a doorway. Near a doorway.', wind: 'Did you see a hat go past? No reason.', snow: 'I\'m not building a snowman. I\'m standing near one, and I\'ve got a carrot.' },
    mapmaker: { rain: 'The ink runs in the rain. The map\'s got two new rivers since lunch.', storm: 'I\'m holding the map down with both hands, so I\'ve got nothing to draw with.', wind: 'North blew off the map. It was only a small arrow.', snow: 'We\'re ahead of schedule. Everything\'s white, and I\'ve drawn all of it.' },
    robert: { rain: 'Wipe your feet. Then wipe them again.', storm: 'You\'ll stay till the storm passes. Everybody says so, and then they buy something.', wind: 'Mind the door. It has opinions when it\'s windy.', snow: 'Stamp the snow off. Both feet. There\'s a fire, and there\'s a queue for it.' },
    mender: { rain: 'That isn\'t an injury. You\'re wet.', storm: 'If you\'re struck by lightning, come straight to me. If you can.', wind: 'I\'ve had three people in already, all hit by the same roof tile.', snow: 'It\'s snowball injuries today. Eleven so far. One of the snowballs had a turnip in it.' },
    regular: { rain: 'I\'m here because of the rain. Yesterday I was here because of the sun.', storm: 'Well, I can\'t go home in that storm.', wind: 'I leaned on the wind all the way here, and then I came in out of it and fell over.', snow: 'I looked at the snow from the doorway. That was plenty.' },
    shopkeep: { rain: 'Lovely weather for lanterns!', storm: 'We\'re open! We\'re always open! That crash was only the sign!', wind: 'If you see an awning blow past, it\'s ours!', snow: 'Lanterns! Rope! Things that are warm if you hold them for a while!' },
    ellis: { rain: 'Everybody comes in to wipe the rain off their spectacles. I\'ve hung up a cloth.', storm: 'I don\'t grind lenses in a storm. I jump at the bang, and then somebody has a lens with a jump in it.', wind: 'It\'s the grit in the wind. It\'s very bad for glass, and it\'s very good for trade.', snow: 'You\'re squinting at the snow. No, go on. That\'s how it starts.' },
    farmhand: { rain: 'It\'s the same field. It\'s wetter.', storm: 'I\'m the tallest thing in this field, and there\'s lightning. I\'ve been thinking about that.', wind: 'The squash leaves all lean one way, and then they all lean the other way. That\'s the news.', snow: 'It\'s the same field under there. I can\'t prove it.' },
    elder: { rain: 'It rains on Hamlet too. They haven\'t managed to stop that.', storm: 'I\'ve seen worse storms. I\'ve seen them from this chair.', wind: 'You\'d think that a wind like this would shift the mist.', snow: 'Snow\'s the only thing that comes here without a form to fill in.' },
    mistfarmer: { rain: 'The rain comes down shiny, here. I\'ve stopped looking.', storm: 'You can\'t see a storm coming through the mist. You just get it.', wind: 'Look at that. The wind blows right through the mist, and the mist stays where it is.', snow: 'It\'s white snow on shiny mist. I\'ve been walking with my hands out in front.' },
    child: { rain: 'I\'m a fish.', storm: 'That bang was the BIGGEST one.', wind: 'If I jump, the wind takes me further. Watch. Did you see? Watch.', snow: 'I ATE some snow.' },
    barley: { rain: 'The rain\'s on the roof, and it isn\'t on me. That\'s all I ask of a roof.', storm: 'I\'ve counted the leaks, and I\'ve counted the buckets. I\'m one bucket short.', wind: 'If the wind has the sign down, it has it down. I know what it says.', snow: 'Snow makes the tavern look closed. I\'ve been out twice, to stand there looking open.' },
    lastfarmer: { rain: 'After our farm, the rain\'s got nothing left to fall on.', storm: 'That storm comes in off the empty side. We get it first.', wind: 'There\'s nothing between here and the mountains to stop the wind. There\'s me.', snow: 'You can\'t see where the farm stops, under the snow. It\'s never looked so big.' },
    bambi: { rain: 'The bread comes out soft on a wet day. People say they like it. They\'re being kind.', storm: 'Come under the awning, out of the storm. It\'s mostly holes, but it\'s an awning.', wind: 'The wind\'s put flour in everybody\'s hair. I\'m so sorry.', snow: 'Snow looks just like flour, and now I don\'t know which one I\'m sweeping.' },
    kathy: { rain: 'The rain\'s put that candle out four times. I\'ve lit it five.', storm: 'Now there\'s a storm, they all want candles. On a clear day, nobody does.', wind: 'Don\'t say it. I know. I sell candles, and it\'s windy.', snow: 'Snow\'s the best weather there is for a window with one candle in it. I sell the candle.' },
    decimal: { rain: 'Forty-one puddles on this street. I\'ve been here a while.', storm: 'I counted six between the flash and the bang. Now it\'s five.', wind: 'I\'d got the money in a neat pile, until the wind.', snow: 'I got to nine hundred snowflakes, and then they all touched.' },
    blink: { rain: 'I can see everything from here. Today, everything\'s rain.', storm: 'I saw where that lightning went. I\'m not telling you where it went.', wind: 'Wind\'s bad for a lookout. Everything moves, and none of it\'s anybody.', snow: 'Everybody leaves footprints in the snow. This is the best day I\'ve ever had.' },
    later: { rain: 'I was going to go in out of the rain. Later.', storm: 'I\'ll run for cover in a minute.', wind: 'The wind keeps pushing me. I\'m going. I said I\'m going.', snow: 'I said I\'d go in when the snow stopped. It\'s not going to stop, is it?' },
    deuce: { rain: 'Wet money counts the same. It just takes longer.', storm: 'Nobody\'s buying in this storm, and nobody\'s selling. It\'s almost peaceful.', wind: 'Keep a hand on your purse in this wind. For once, it isn\'t us you need to worry about.', snow: 'The snow looks very clean, for this street. Give it an hour.' },
    pim: { rain: 'The rain\'s laughing. No, that\'s me.', storm: 'That thunder was NOT the end of the joke.', wind: 'A hat blew off me, and I haven\'t got a hat. Whose was it?', snow: 'If you lie down in the snow and get up again, there are two of you.' },
    tansy: { rain: 'Rain gets in the pails and thins the sap. We sell the thin stuff to the College.', storm: 'I ought to take the pails in. But you don\'t want to be near mint in a thunderstorm.', wind: 'Listen to the wind. The whole wood\'s clinking.', snow: 'The trees look iced. I know. Everybody says it.' },
    fitch: { rain: 'It\'s rained on the sugar, and now I\'m stuck to my own coat.', storm: 'If the storm brings a big branch down, I\'m having the first bit.', wind: 'The wind\'s knocking the humbugs down, over by the stream. I\'ve been over there a lot.', snow: 'You can\'t tell what\'s snow in here, and what\'s sugar. I\'ve been finding out.' },
    hesper: { rain: 'That isn\'t rain. That\'s only the sea, being thorough.', storm: 'Nobody rows out in a storm. Nobody even asks me if they can.', wind: 'Hold on to something that\'s holding on to something.', snow: 'The snow falls in the sea, and it\'s gone. All that work.' },
    dob: { rain: 'Wet.', storm: 'Loud, that.', wind: 'Mm. Windy.', snow: 'Pretty, snow.' },
    littledob: { rain: 'The fish can\'t tell that it\'s raining. I asked.', storm: 'I\'m tied on. Dad tied me on, because of the storm. It\'s a good knot.', wind: 'If I open my coat, I can lean on the wind.', snow: 'I caught a snowflake from each side of the harbour.' },
    lugg: { rain: '"In: a great deal of rain."', storm: 'I\'ve put the ledger inside my shirt, and I\'m keeping it there till the storm\'s over.', wind: '"Out: one hat, by wind."', snow: 'I tried to count the snow for the ledger. It isn\'t that sort of thing.' },
    pomfret: { rain: 'Rain dilutes the vanilla.', storm: 'ICES! ... I\'ll put the brake on the cart.', wind: 'The wind took the cart down the beach by itself. It sold more than I do.', snow: 'I\'m standing here selling ICE. In THIS. I do see it.' },
    wrensea: { rain: 'Look how the rain beads on the runes. That\'s good work, that is, and it\'s mine.', storm: 'I\'m a person in a wet coat, holding on to a railway, in a storm.', wind: 'You can hear the whole line hum in this wind. That\'s a B flat. It should be an A.', snow: 'Snow won\'t settle on the rail. It gets a hand\'s width off, and it changes its mind.' },
    plumesea: { rain: 'It\'s raining on the SEA. The sea doesn\'t even need it.', storm: 'I\'m not going in. I paid to see the sea do that.', wind: 'I\'m holding my hat, and I\'m having a lovely time.', snow: 'Nobody told me that the seaside did snow as well.' },
    mikey: { rain: 'The rain\'s going to make me bigger. That\'s how it works with plants.', storm: 'I\'m not little. It\'s just a very big storm.', wind: 'I weigh enough to stand in this wind. I weigh enough!', snow: 'If I stand still in the snow, I get taller.' },
    feywell: { rain: 'The rain has come such a long way, and it\'s gone straight down the Well.', storm: 'Oh, somebody up there\'s having a feeling.', wind: 'The wind asked me my name. I didn\'t give it.', snow: 'Every snowflake\'s different. I know, because I asked them, and it took all day.' },
    surveyor: { rain: 'The street\'s a finger longer when it\'s wet. I\'ve written that down.', storm: 'I\'m holding a tall metal stick in a thunderstorm. Yes. I had noticed.', wind: 'My line was straight when I started. Then there was the wind.', snow: 'I\'ve measured the snow. It won\'t be the same snow tomorrow. I\'ve written that down as well.' },
    doorman: { rain: 'Wipe your feet. Especially today.', storm: 'You may shelter on the step. The step is as far as you go.', wind: 'I\'m holding the door against the wind. The door\'s also holding me.', snow: 'Wipe your feet. And your hat. And whatever that is on your shoulder.' },
    nonna: { rain: 'You\'re wet! All over my floor, you\'re wet. Sit. Eat. Then you\'ll be wet and full.', storm: 'Thunder, pff. It\'s only noise. The Don made worse when he was two, with a pot and a spoon. Sit, your dinner\'s ready.', wind: 'Shut the door. Now shut it properly.', snow: 'You came out in the snow, in that coat? Who let you? Sit, I\'ll get you something hot. I\'m not asking.' },
    errata: { rain: 'People come in to get dry, and go out with a pamphlet. I\'m in favour of rain.', storm: 'We lend umbrellas. We\'ve never seen one come back, and we\'ve never run out.', wind: 'The wind got in, and now the pamphlets are all in a different order. I think I prefer it.', snow: 'We had a snowball fight with the people across the road. Nobody won. That was the idea.' },
    phineas: { rain: 'Rain! It fills the cars up till I\'m running a yard full of baths, and then I get asked why they\'re late.', storm: 'Nothing\'s running, it\'s the storm. Nothing runs in fine weather either, but today I\'ve got a reason!', wind: 'See those cars swaying? They\'re meant to sway. They\'re not meant to sway like THAT. Hang on. OI!', snow: 'Have you seen track two? The snow lands on the sigils, and the sigils chuck it back, so it\'s snowing upward. I ought to be cross about it.' },
    rivet: { rain: 'Lovely for the ducks, rain. I\'ll be scraping rust for a month.', storm: 'Don\'t touch the chain while there\'s lightning about. I know I always say don\'t touch the chain. Today you\'d light up.', wind: 'Hear that rattling? That\'s every bolt I\'ve not got to yet. All right, all right, I\'m coming.', snow: 'I don\'t like snow. Everything goes quiet, and I can\'t hear what\'s loose.' },
    bill: { rain: 'The awning leaks on one side. Stand on the other side, love. No, that side.', storm: 'You\'re not going out in that. Sit in the back till the storm\'s over. There\'s soup. There\'s always soup, what do you take me for?', wind: 'That wind\'s had my sign off twice, and twice I\'ve been up the ladder and hung it back. It can try again if it likes. It\'s a nice sign, that.', snow: 'Everybody gets a bone for the pot when it snows. Everybody. If anybody tells you they\'re managing, you tell them Bill said.' },
    don: { rain: 'All this rain, and you came anyway. Give somebody that coat, darling, and have something warm.', storm: 'Listen to that! You\'ll sit with me until it passes. Look at the cat, flat out on the rug. Hasn\'t even opened an eye.', wind: 'You feel that draught? Somebody\'s left a window open. That\'ll be Ziggy. He\'s a good boy, but he never shut a thing behind him in his life.', snow: 'I\'ve always liked the snow. It covers everything, it\'s quiet, nobody can say who was where... It\'s pretty, is what I mean. It\'s very pretty.' },
    winnie: { rain: 'I like it out here in the rain. Nobody comes to fetch me.', storm: 'Everyone else has gone in out of the storm. Look how much garden there is.', wind: 'The wind took one of Grandmother\'s hats. I\'m supposed to be looking for it.', snow: 'The snow\'s covered the path. You can\'t tell where our garden stops. Somebody ought to write that down.' },
    mrsmillbank: { rain: 'The rain is so good for the hedges.', storm: 'How very loud that thunder is. I am sure it does not mean it.', wind: 'One does wish that the wind would choose a direction.', snow: 'How nice snow is. Everything has been put away.' },
    bramblebeard: { rain: 'Rain! On a SAILOR! It\'s got no idea who it\'s talking to.', storm: 'NOW it\'s a voyage! Hold on to something. No, not the beard.', wind: (S) => (S.flags.tableBare ? 'She loved a wind like this, my old table. You could feel her pull! I do hope somebody\'s told her it\'s blowing.' : 'Put your hand on the table. Feel her pull? She wants to be off, in a wind like this! Hold the mugs.'), snow: 'It\'s snowing in my cup, and I\'ve not thrown away one drop. It\'s mostly snow now. Cheers!' },
  } };

  // Where people are after dark, from seven until six. Only invented people:
  // nobody from the vault is moved. Two sorts:
  //   { map, x, y, dir, say }  in that room, with something to say the first time
  //   { door: 'x,y', say }     at home, behind that door. Knock, and they come
  // and { gone: true } for somebody with nowhere we can follow. `out(S)` keeps
  // them where they are by day, when a job needs it, and `shy(S)` keeps them
  // from the door. Everybody who has a job to give can be found all night. The
  // Red Line, the Station and the students on the quad do not go to bed, and a
  // few others have their reasons.
  const nights = { made: true, people: {
    student: { map: 'drum', x: 11, y: 5, dir: 0, say: [{ say: 'It\'s quieter in here than in the College. Nothing\'s exploded for an hour.' }] },
    farmer: { map: 'drum', x: 7, y: 4, dir: 3, say: [{ say: 'I\'ve sold the squash. This ale\'s the squash.' }, { who: '', say: 'The farmer shows you a mug of ale.' }] },
    dwarf: { map: 'drum', x: 3, y: 5, dir: 0, say: [{ say: 'I don\'t start work until six. Don\'t say "train" to me.' }] },
    carver: { map: 'drum', x: 11, y: 2, dir: 3, out: (S) => !S.flags.bridged, say: [{ who: '', say: 'The stone carver is reading the wall. There\'s nothing written on it.' }, { say: 'Nobody\'s carved this wall yet. I like to look at a plain one now and then, before somebody does.' }] },
    mapmaker: { door: '10,21', say: [{ who: '', say: 'The assistant mapmaker opens the door, with a candle in one hand and a pen in the other. It isn\'t clear which hand did it.' }] },
    farmhand: { gone: true }, minnow: { gone: true },
    elder: { door: '18,6', say: [{ who: '', say: 'The door opens before you\'ve finished knocking. The old woman was standing on the other side of it.' }, { say: 'Nobody\'s knocked on that door since the Council\'s letter came. Stand where I can see you.' }] },
    mistfarmer: { door: '6,13', say: [{ who: '', say: 'The Munchkin farmer opens the top half of the door. For a Munchkin, the bottom half would have done.' }] },
    child: { door: '15,13', say: [{ who: '', say: 'Somebody inside says that it\'s far too late. Then the letter box opens, and there are two eyes in it.' }, { say: 'I\'m asleep.' }] },
    lastfarmer: { door: '24,7', say: [{ who: '', say: 'The farmer looks out of the window first, and up, and then opens the door.' }] },
    thrupp: { door: '6,11', out: (S) => S.quests.petition === 2 && !!S.flags.westWork, say: [{ who: '', say: 'Gammer Thrupp opens the door in a shawl, with the handbell under her arm. She takes it in at night. There are seven people who\'d like to move it.' }] },
    nell: { door: '6,11', say: [{ who: '', say: 'Nell comes down in a nightshirt with a cabbage on it.' }] },
    wat: { door: '27,11', say: [{ who: '', say: 'Wat has to bend down to look out of his own door.' }, { say: 'I was only counting the cabbages. It sends me off to sleep.' }] },
    onley: { door: '8,5', say: [{ who: '', say: 'The door opens. The smell of onions comes out, and then Josper Onley does.' }] },
    sib: { door: '23,5', say: [{ say: 'Is it a letter?' }, { who: '', say: 'You say that it isn\'t a letter.' }, { say: 'No. Well. You\'d better come in off the step.' }] },
    tam: { door: '23,5', say: [{ who: '', say: 'Tam comes to the door with half a rope of onions, still plaiting it. Tam lodges here, and pays the rent in rope.' }] },
    tansy: { door: '25,8', say: [{ who: '', say: 'You knock, and your knuckles stick to the door. Tansy frees them with a warm knife. She\'s done this before.' }] },
    hesper: { door: '3,14', out: (S) => !S.flags.netEnd, say: [{ who: '', say: 'Hesper Brack opens the door with her boots on. You\'ve never seen her with them off, and nor has anybody.' }] },
    lugg: { door: '3,14', say: [{ who: '', say: 'Ivo Lugg has the back room. He writes down what time you knocked.' }] },
    dob: { door: '13,14', out: (S) => !S.flags.netEnd, say: [{ who: '', say: 'The door opens, and Dob fills all of it.' }] },
    littledob: { door: '13,14', out: (S) => !S.flags.netEnd, say: [{ who: '', say: 'Little Dob is sitting up in bed, in his coat, by the window that looks out at the harbour.' }] },
    prudence: { door: '6,6', say: [{ who: '', say: 'Prudence Welt opens the door just wide enough for one eye. She sees that it\'s you, and opens it wide enough for two.' }] },
    tuck: { door: '6,6', shy: (S) => !S.flags['met:tuck'], say: [{ who: '', say: 'There are feet on the stairs, and a lot of noise for one boy. Tuck\'s got his boots on, under his nightshirt, in case.' }] },
    buckle: { door: '28,6', say: [{ say: 'Come in, come in. No, stand there. That\'s where the draught stops.' }] },
  } };

  // What people are called, once you have asked them and they have told you.
  // Until then the game calls them what you can see. All of these are made up,
  // for people who were made up, and no name here is one from the vault. The
  // shopkeep has none on purpose: the vault gives none.
  //   { name, say }        they tell you
  //   { ..., when, not }   they tell you once when(S) is true, and until then say `not`
  //   { not }              they do not tell people
  const names = { made: true, people: {
    oldmunchkin: { name: 'Osk Tibble', say: [{ say: 'Osk Tibble. There were a lot of Tibbles, when there was more of it.' }] },
    student: { name: 'Sorrel Vane', say: [{ say: 'Sorrel Vane. It\'ll be Doctor Vane one day, if Divination\'s right. I\'d have asked them, but they were full.' }] },
    farmer: { name: 'Wilf Marrow', say: [{ say: 'Marrow. Wilf Marrow. Yes, and I grow squash. Go on, then, make the joke.' }] },
    dwarf: { name: 'Corm Ferris', say: [{ say: 'Corm Ferris. If anybody asks who dropped that train, you never met me.' }] },
    cornerkid: { name: 'Jory', when: (S) => S.align.families >= 3, say: [{ say: 'I\'m Jory. Don\'t shout it.' }, { who: '', say: 'You didn\'t shout it. The kid looks up and down the street anyway.' }], not: [{ say: 'I haven\'t got a name. Have you got one? Keep it to yourself.' }] },
    mapmaker: { name: 'Perrin Ludd', say: [{ say: 'Perrin Ludd. It\'s on the map. Bottom corner, under the scale. You\'d need a magnifying glass.' }] },
    mender: { name: 'Fenna Pell', say: [{ say: 'Fenna Pell. You\'re the first person today who\'s asked me that before showing me a wound.' }] },
    regular: { name: 'Bram', say: [{ say: 'Bram. The same as it says on the stool.' }, { who: '', say: 'You look. Somebody has cut BRAM into the stool.' }] },
    farmhand: { name: 'Pip Yarrow', say: [{ say: 'Pip Yarrow. Yarrow\'s a weed. My mother liked it.' }] },
    elder: { name: 'Bettony Marl', when: (S) => S.quests.petition >= 5, not: [{ say: 'I\'ll tell you my name when there\'s a town for me to be from.' }],
      say: [{ say: 'I said I\'d tell you my name when there was a town for me to be from. Well. There\'s a sheet of paper that says so.' }, { say: 'Bettony Marl. It\'s the first name on the petition. You\'ve been carrying it about.' }] },
    mistfarmer: { name: 'Dunstan Hobb', say: [{ say: 'Dunstan Hobb. You can write it in the mist with a finger. It stays for about as long as you\'d think.' }] },
    child: { name: 'Merle', say: [{ say: 'Merle. When I\'m a giant it\'s going to be MERLE.' }] },
    lastfarmer: { name: 'Gil Ardley', say: [{ say: 'Gil Ardley. I was going to paint it on the gate. Then there was a goose.' }] },
    surveyor: { name: 'Tobin Ell', say: [{ say: 'Tobin Ell. Yes, an ell\'s a measure. With that name, it was surveying or selling cloth.' }] },
    carver: { name: 'Orrin Harrower', say: [{ say: 'Orrin Harrower. There are five Rs in that. By the time I could write my name, I\'d had plenty of practice at carving.' }] },
    queuer: { name: 'Linnet Fry', say: [{ say: 'Linnet Fry. I was going to let you say yours first.' }] },
    oldelf: { name: 'Ismere', say: [{ who: '', say: 'The old elf tells you their name. It takes some time. There is a part in the middle that has to be said standing up.' }, { say: 'That is the first half of it. You may say Ismere.' }] },
    brow: { name: 'Ansel Crake', say: [{ say: 'Ansel Crake. People say "the one with no eyebrows", but there are four of us. We have our own table.' }] },
    // she only says it once her moustache has been noticed, so her job sets it (Ada Crane is canon)
    ada: { name: 'Ada Crane', when: () => false, not: [{ say: 'Studentsson. It\'s an old student name. It means "son of a student". I\'m not anybody\'s son, but it was the only one I\'d practised.' }] },
    doorman: { not: [{ say: 'If you knew my name, you\'d ask for me. And then I\'d be a visitor.' }] },
    feywell: { not: [{ say: 'You want me to give you my name? And what would I use?' }] },
  } };

  // Runes that you have been taught, as the Bag shows them. `cast` is for one that you can draw wherever you like, when `when` says so.
  // That a common rune costs nothing to draw, and that the magic is in the ink, is canon (Lore/Magic System.md). What these three do is made up.
  const runes = {
    light: { name: 'The light rune', made: true, text: 'It makes light, from ink. Draw it on yourself when you\'re somewhere dark. You\'ll see further than you would with a lantern, nothing can blow it out, and it lasts for half a day.',
      when: (S, dark) => dark && !(S.flags.runeLight > S.clock),
      cast: () => [{ rune: { id: 'light', dc: 4, label: 'Draw the light rune', once: 'ownlight' }, away: [],
        pass: [{ do: (S) => { S.flags.runeLight = S.clock + 12; S.flags.lightOut = false; } }, { who: '', say: 'You draw the light rune on the back of your hand. The ink shimmers, and then it shines, and the dark moves back a good long way.', fx: 'shimmer' }],
        fail: [{ who: '', say: 'The rune glimmers on the back of your hand, and goes out. You lick your thumb, and rub it off.' }] }] },
    mend: { name: 'The mending rune', made: true, text: 'It puts broken things back together. When you\'re talking to somebody who owns something broken, you can offer to mend it.' },
    ward: { name: 'The ward', made: true, text: 'It keeps things out. In a fight, you can draw it on your sleeve, once. If it works, you have advantage on every resistance roll until the fight\'s over.' },
  };
  // Things that are broken, and who owns them. The offer is one of the choices when you talk to them, once you know the mending rune.
  // What somebody can also be asked, in the menu that has "Ask about...": mostly parts of jobs that began somewhere else.
  const seen = ['blink', 'bambi', 'mrsmillbank'], saw = (k) => ({ do: (S, api) => { S.flags['saw:' + k] = true; if (seen.every((x) => S.flags['saw:' + x])) api.setQuest('hours', 2); } });
  const moonAsk = (k, ...then) => ({ label: 'Did you see the moon stand still, the other night?', if: (S) => S.quests.hours === 1 && !S.flags['saw:' + k], leave: true, then: [...then, saw(k)] });
  /*
   * The words for magic.js. `ways` is what it looks like when you cast; `spells` is what happens at a person, at a thing, or at nothing;
   * `clause` is what each addition says; `at` is for the people and things that answer in their own way, by id or by `use`.
   * Everything here is made up, except the three ways themselves, and what each of them feels like (Lore/Magic System.md).
   * In a spell, `t` is { name, plus }: who or what it was cast at, and whether there was a clause.
   */
  const today = (S) => Math.floor(S.clock / 24), firstToday = (S, k) => { if (S.flags[k] === today(S)) return false; S.flags[k] = today(S); return true; };
  const NONSENSE = ['a leaf into a moth. It\'s a brown one, and it looks surprised', 'a pebble into a smaller pebble. It\'s harder than it sounds', 'a feather into a spoon', 'a bit of fluff into a bit of better fluff', 'a twig into a pencil. It still has a bud on it', 'your own shadow into somebody taller'];
  const magic = {
    ways: {
      derived: { name: 'Understanding it', made: true, text: 'You know how a spell is put together, so you put it together. You roll Intelligence.',
        miss: 'You get one line of it wrong. The ink thinks about it, and then it slides off and makes a small blue puddle.',
        how: { ward: 'You draw it in the air with one finger, all the way round, and shut the door at the end.', fetch: 'You work out where you are, and where it is, and then you cross out the part in between.', notice: 'You write down a question, very small, and then you read the answer.', mend: 'You draw the break as it was before it was a break.', spark: 'You write out a very short sentence about heat. It gets to the full stop, and catches.', turn: 'You find the part of it that says what it is, and you change one letter.' } },
      innate: { name: 'Overwhelming it', made: true, text: 'You feel something, and you let it out. You roll Prowess.',
        miss: 'You let go of it too soon. It goes off somewhere behind you, and there\'s a smell of burnt hair.',
        how: { ward: 'You think NO, as hard as you can. The air in front of you gets the message.', fetch: 'You want it. You want it so much that the room leans.', notice: 'You stop thinking, and look. Things that matter are louder.', mend: 'You\'re so sorry for it that it\'s embarrassed, and it pulls itself together.', spark: 'You think about something that made you furious. Your fingers light up.', turn: 'You stare at it until it isn\'t sure of itself.' } },
      gifted: { name: 'Asking for it', made: true, text: 'You ask the Red Lady, and she decides. You roll Charisma.',
        miss: 'You ask, and nobody answers. It isn\'t a no. She\'s busy, or she\'s worrying about somebody.',
        how: { ward: 'You ask for a bit of shelter. For a moment, there\'s a wide red hat between you and everything else.', fetch: 'You say please. Something small and pale grows up out of the floor, passes it to you, and goes back down.', notice: 'You ask what you\'ve missed. Something turns your chin, very gently, the right way.', mend: 'You ask, quite quietly, if somebody could help. Fine white threads come up, and take hold of both sides.', spark: 'You ask if you could borrow a light. You get one, and a feeling that you\'re to bring it back.', turn: 'You ask if it would mind being something else. There\'s a pause, while somebody checks with it.' } },
    },
    clauses: {
      who: { name: 'Add: but only for whoever needs it', text: 'A clause about who.' },
      when: { name: 'Add: and not until it\'s needed', text: 'A clause about when.' },
      all: { name: 'Add: and everything like it', text: 'A clause about how many.' },
    },
    spells: {
      ward: { name: 'Ward', rune: 'ward', text: 'It keeps harm out of one small place. If there\'s nothing in front of you, you cast it on yourself, and it\'ll still be there if you get into a fight today.',
        person: (S, api, t) => [{ who: '', say: `For a minute or so, nothing bad can get to ${t.name}. Their shoulders come down a little. They don't know why.` }],
        thing: () => [{ who: '', say: 'It\'s safe now. It won\'t be dropped, or rained on, or sat on, until tomorrow at the earliest.' }],
        air: (S) => [{ do: () => { S.flags.warded = S.clock + (S.flags.castPlus ? 72 : 24); } }, { who: '', say: 'You\'ve got a ward on you now. It feels like having a coat on. If you get into a fight before it wears off, you\'ll start behind it.' }],
        clause: { who: 'It lets friends in. You can tell, because a draught comes through it, and the draught\'s a friendly one.', when: 'It folds itself up small, and waits. It\'ll keep for days like that.', all: 'It goes on going round. Everybody within ten feet has a little of it.' } },
      fetch: { name: 'Fetch', text: 'It brings you something small, from somewhere that you can\'t reach. If there\'s nothing in front of you, it finds something that\'s been lost.',
        person: (S, api, t) => [{ who: '', say: `Something small jumps out of a pocket and into your hand. It's a button. It belongs to ${t.name}, and you give it back.` }],
        thing: () => [{ who: '', say: 'It comes the width of a finger towards you. Then it remembers how heavy it is, and stops.' }],
        air: (S, api) => (firstToday(S, `fetch:${S.map}`) ? [{ who: '', say: S.flags.castPlus ? 'Coins come rolling out of every crack, one after another, and fall over in a row by your foot. They\'ve all been lost for years.' : 'Two or three coins roll out of a crack, and fall over by your foot. They\'ve been lost for years.' }, { do: () => api.earn(S.flags.castPlus ? 24 : 12) }] : [{ who: '', say: 'You get a dead leaf, and then you get the same leaf again. There\'s nothing else lost here today.' }]),
        clause: { who: 'It goes past two things that somebody would miss, and brings you the one that nobody will.', when: 'It waits politely until you\'ve got a hand free.', all: 'It brings its friends.' } },
      notice: { name: 'Notice', text: 'It shows you what matters. Cast it at a person to find out what they\'d like to be asked. Cast it anywhere else, and everything worth looking at will shine for a while.',
        person: (S, api, t) => { const q = api.unasked(); return [{ who: '', say: q.length ? `${t.name} would like to be asked about ${q.map((k) => `"${k}"`).join(', or ')}. It's on the tip of their tongue.` : `You've already asked ${t.name} about everything that you could think of. They liked it. Hardly anybody asks.` }]; },
        thing: (S, api) => [{ do: () => api.glow(S.flags.castPlus ? 60 : 20) }, { who: '', say: 'You look at it, and it gets clearer, and so does everything else. Everything here that\'s worth a look has a bright edge to it.' }],
        air: (S, api) => [{ do: () => api.glow(S.flags.castPlus ? 60 : 20) }, { who: '', say: 'Everything here that\'s worth a look has a bright edge to it. It won\'t last very long.' }],
        clause: { who: 'It leaves out anything that somebody would rather you didn\'t see.', when: 'It takes its time, so it lasts a good deal longer.', all: 'It goes on noticing things long after you\'ve stopped.' } },
      mend: { name: 'Mend', rune: 'mend', text: 'It puts a small thing back as it was. If there\'s nothing in front of you, you cast it on yourself, and once a day it\'ll mend a little of what hurts.',
        person: (S, api, t) => [{ who: '', say: `A hem goes up, a loose thread goes in, and a button that ${t.name} had given up on sews itself back on.` }],
        thing: () => [{ who: '', say: 'A scratch closes, and a corner goes back to being a corner. It looks a year younger.' }],
        air: (S, api) => (S.health === 0 ? [{ who: '', say: 'It looks you over, and can\'t find anything wrong with you. It does your bootlaces.' }] : firstToday(S, 'mendDay') ? [{ do: () => api.heal(S.flags.castPlus ? 2 : 1) }, { who: '', say: 'It hurts, and then it itches, and then it\'s better than it was.' }] : [{ who: '', say: 'You\'ve had your mending for today. The rest has to be done with sleep.' }]),
        clause: { who: 'It sees to the part that hurts most, and leaves the parts that are only sulking.', when: 'It leaves a little of itself behind, in case.', all: 'It does the other scratches, too, including the one that you were fond of.' } },
      spark: { name: 'Spark', text: 'It makes a spark at the ends of your fingers. If there\'s nothing in front of you, you get a small light to carry. You can also throw it at something, in a fight.',
        person: (S, api, t) => [{ who: '', say: `A very small spark lands on ${t.name}'s sleeve. You both watch it go out. You say sorry.` }],
        thing: () => [{ who: '', say: 'It gets nicely warm. It doesn\'t catch fire. You\'re nearly sure that it doesn\'t catch fire.' }],
        air: (S) => [{ do: () => { S.flags.runeLight = Math.max(S.flags.runeLight || 0, S.clock + (S.flags.castPlus ? 12 : 4)); } }, { who: '', say: 'A light the size of a hazelnut hangs over your shoulder. It\'ll see you through the next few hours.' }],
        clause: { who: 'It\'s warm for you, and not for anybody\'s eyebrows.', when: 'It goes to sleep, and it\'ll wake up when it gets dark.', all: 'There are six of them, and they\'re holding hands.' } },
      turn: { name: 'Turn', text: 'It turns one small thing into another, for about a minute.',
        person: (S, api, t) => [{ who: '', say: `Something that ${t.name} is wearing turns into a cabbage leaf, and then it turns back. You both decide not to mention it.` }],
        thing: () => [{ who: '', say: 'For about a minute, it\'s made of gingerbread. Then it isn\'t, but it still smells of it.' }],
        air: (S) => { S.flags.turned = (S.flags.turned || 0) + 1; return [{ who: '', say: `You turn ${NONSENSE[S.flags.turned % NONSENSE.length]}.` }]; },
        clause: { who: 'It asks first. The answer\'s yes.', when: 'It\'ll do it once more, on its own, when nobody\'s looking.', all: 'So does the one next to it, and the one next to that.' } },
    },
    at: {
      shelfgap: { fetch: (S) => (S.quests.overdue === 1 && !S.flags['book:lost'] ? [{ who: '', say: 'There\'s a scraping noise, a long way down the gap. Then HOW TO GET LOST comes out of it like a cork, with four quills and a slipper behind it.' }, book('lost', 'back')] : [{ who: '', say: 'You get a quill, and a good deal of dust.' }]) },
      olddesk: { mend: () => [{ who: '', say: 'The spell goes along the last line of the ledger until it gets to the splatter. It goes carefully round the splatter. Some things aren\'t broken. They\'re only finished.' }] },
      snarfa: { mend: () => [{ who: '', say: 'The spell looks for a break, and it can\'t find one. He isn\'t broken. He\'s only a very long way down. It tucks the blanket in, and stops.' }],
        ward: (S, api) => [{ who: '', say: 'The smoke over the bed stops. It makes your ward, exactly, line for line, and hangs it over the bed-head. He\'s fast asleep, and he\'s marking your work.' }, ...(S.flags.snarfaWard ? [] : [{ do: () => { S.flags.snarfaWard = true; api.token('You put a ward over Snarfa.'); } }])] },
      dragoncrate: { notice: () => [{ who: '', say: 'The spell looks at the crate for a very long time. Then it looks at you, and it won\'t say.' }], spark: () => [{ who: '', say: 'The spark goes in between two of the slats. After a moment, it\'s blown out.' }] },
      squirreltree: { fetch: (S) => [{ who: '', say: `A squirrel lands in your hands, looking furious. It gives you a nut, as if that had been the plan, and goes home.${S.flags.squirrel ? ` ${S.flags.squirrel} doesn't look at you for some time.` : ''}` }] },
      specwall: { fetch: () => [{ who: '', say: 'Forty pairs of spectacles all lean towards you at once, and look at you. You put your hand down.' }] },
      jeremy: { turn: () => [{ who: '', say: 'For one second, Jeremy\'s frown turns into a smile. He puts both hands to his face. It\'s gone by the time they get there.' }, { say: 'I felt that. Don\'t EVER do that again.' }] },
      munge: { turn: (S, api) => [{ who: '', say: 'The blunderbuss turns into a bunch of flowers. Munge holds it a long way away from him. Then he holds it a bit closer.' }, { say: 'Can it stay like that?' }, { who: '', say: 'It can\'t. But he had it for a whole minute, and he keeps one petal.' }, ...(S.flags.mungeFlowers ? [] : [{ do: () => { S.flags.mungeFlowers = true; api.token('You turned Munge\'s blunderbuss into flowers for a minute.'); } }])] },
      brow: { mend: () => [{ who: '', say: 'One eyebrow comes back. It\'s a very good one. The other one\'s thinking about it.' }, { say: 'Is it back? Which one? Don\'t tell me. No, tell me.' }], spark: () => [{ who: '', say: 'You raise one finger, and the student is on the other side of the room.' }] },
      ra: { spark: () => [{ say: 'Oh, that\'s ADORABLE. Do it again! Look at it! It thinks that it\'s me!', mood: 'pleased' }], ward: () => [{ say: 'Is that for me? Nobody ever makes ME one. I\'ll stand behind it. ... It\'s melted. It was a lovely thought.' }] },
      redlady: { ward: () => [{ say: 'You\'re asking me for a ward, so that you can put it on me. That\'s the nicest thing to happen in this field all week.' }], mend: () => [{ say: 'No. It isn\'t that sort of broken. But thank you for looking.' }] },
      jeff: { spark: () => [{ say: 'YES! That was a FEELING! I felt that from HERE! What was it? Was it breakfast?', mood: 'pleased' }] },
      penny: { ward: () => [{ who: '', say: 'Penny looks at your ward from the front, and then she goes round and looks at it from the back.' }, { say: 'You shut the door properly! Nobody shuts the door!', mood: 'pleased' }] },
      dunnage: { mend: () => [{ who: '', say: 'You mend the bucket. It hadn\'t been holding anything for months, and now it could.' }, { say: 'Well, now I\'ll have to find something to put in it.' }] },
      ziggy: { ward: () => [{ say: 'What\'s that? Is that a wall? I can\'t stand still behind a wall! I can hardly stand still in front of one!' }] },
      slomo: { spark: () => [{ who: '', say: 'A spark lands on Slo Mo\'s sleeve. A good while later, he looks down at it.' }, { say: 'Ow.' }] },
      eustace: { turn: () => [{ who: '', say: 'You turn his pencil into a carrot. He watches it turn back, with tears in his eyes.' }, { say: 'It went BOTH WAYS! Did you see the join? There WASN\'T a join!', mood: 'pleased' }] },
      doorman: { fetch: () => [{ who: '', say: 'His hat lands in your hands. He looks at the hat, and he looks at you. You put it back. You have to stand on your toes.' }] },
      kathy: { spark: () => [{ who: '', say: 'You light one of Kathy\'s candles from across the table. She turns the candlestick round, so that you can see its best side.' }] },
      carver: { mend: () => [{ who: '', say: 'You mend a chip in his chisel. He tries the edge on his thumb.' }, { say: 'That chip was from an R, in the spring. I was sort of keeping it. No, it\'s better. Thanks.' }] },
      lastfarmer: { notice: () => [{ who: '', say: 'You look at him, and the spell shows you what matters to him. It\'s the lane, in the direction of the lake. He hasn\'t taken his eyes off it.' }] },
      goosefriend: { ward: () => [{ who: '', say: 'You put a ward round the giant goose. She steps through it, and eats it.' }] },
    },
  };
  // Who teaches which, once you have a way of your own. Each of them has something to say about how you do it.
  const lesson = (id, first, by, label) => ({ label: label || `Teach me your small spell. (${magic.spells[id].name})`, if: (S) => S.quests.spells === 2 && !S.flags[`spell:${id}`], leave: true, then: [
    ...first, (S) => [].concat(by[S.flags.way]),
    { do: (S, api) => { S.flags[`spell:${id}`] = true; api.learned(id); const n = Object.keys(magic.spells).filter((k) => S.flags[`spell:${k}`]).length; if (n === 6) { api.setQuest('spells', 3); api.token('You know all six of the small spells.'); } } },
  ] });
  const WAYDICE = { derived: ['int', 'Intelligence', 'If you understand it'], innate: ['pro', 'Prowess', 'If you overwhelm it'], gifted: ['cha', 'Charisma', 'If you ask for it'] };
  const way = (id, steps) => [(S) => Object.keys(WAYDICE).sort((a, b) => (b === id) - (a === id)).map((k) => WAYDICE[k]).map(([stat, name, how], n) => ({ who: '', say: `${n ? `${how}, you roll ${name} instead, and yours is` : `${how}, you roll ${name}, and yours is`} a d${S.dice[stat]}.` })), { menu: [
    { label: 'Yes. This is my way of doing it. (You can only choose one)', leave: true, then: [{ do: (S, api) => { S.flags.way = id; if (!S.quests.spells) api.setQuest('spells', 1); api.setQuest('spells', 2); } }, ...steps] },
    { label: 'I\'d like to think about it.', leave: true, then: [{ who: '', say: 'You don\'t have to decide today. There are two other ways to do magic, and you can only choose one of the three.' }] },
  ] }];
  const asides = {
    don: [{ label: 'Give him the letter from Tommy.', if: (S) => S.quests.tommy === 2, leave: true, then: [(S) => [
      ...(S.flags.tommyRead ? [{ who: '', say: 'The Don looks at the boiled sweet on the back of the letter. It isn\'t quite where Tommy put it. He looks at you, quite kindly, and he doesn\'t say a word about it.', made: true }] : []),
      { who: '', say: 'He puts on a pair of small gold spectacles and reads all four pages, going back now and then to work out the spelling, and then he folds them up again.', made: true },
      { say: 'Nothing to report, he says. Four pages, he says it for. He says they\'re kind to him, and nobody\'s laughed at his hat.' },
      { say: 'I sent him to find out what they are, these travellers. Well. Now I know what they are.' },
      { who: '', say: 'He puts the letter in his inside pocket, and not in the drawer with the others.' },
      { do: (S2, api) => { api.take('tommyletter'); api.setQuest('tommy', 3); api.earn(150); api.shift('families', 1, 'You brought the Don a letter from Tommy.'); } },
    ]] }],
    pomfret: [{ label: 'I need an ice for the gentleman in the deckchair.', if: (S) => S.quests.ices === 1, leave: true, then: [
      { say: 'HIM? He\'s been over here three times. Each time I had forty ices, and then I had a puddle. ... He wants a FOURTH?', made: true },
      { say: 'No, it\'s on the house. That\'s the only customer I\'ve had since October who\'s come BACK. Butterscotch. Four towels. Now RUN!', mood: 'pleased' },
      { do: (S, api) => { api.give('rasice'); api.reach('ices', 2); } },
    ] }],
    penny: [
      { label: 'Could you teach me to do magic?', if: (S) => !S.flags.way, then: [(S) => (!S.flags['rune:light'] ? [
        { say: 'I\'d love to! You should learn one rune first, though, to see if you like it. Ask Mr Dunnage about the library upstairs. There\'s a lamp up there that you can practise on.', made: true },
      ] : [
        { say: 'You\'ve already drawn a rune, and it worked. So you know my way. You find out how a thing\'s put together, and then you put it together. If you understand it, you can do it.', src: 'Lore/Magic System.md' },
        { say: 'It isn\'t the only way. Jeff just FEELS things at it. And there are people who ask somebody, and that works, too. Nobody here can explain that. It makes the professors go quiet.', made: true },
        ...way('derived', [{ say: 'Oh, good! Then you\'re a wizard. You\'re quite a small one, but so am I. There\'s one little spell in every school that they\'ll teach to anybody. I\'ve got the first one here.', mood: 'pleased' }]),
      ])] },
      lesson('ward', [{ say: 'This is the small ward. It\'s for one door, or one person, or one sandwich.', made: true }], {
        derived: { say: 'You\'ve drawn a big one already, so this will be easy. It\'s the same shape, but it\'s got less to say.' },
        innate: { say: 'You\'re going to do it by FEELING it? All right. Um. Think of something that you don\'t want to happen. ... Oh! It worked! That isn\'t how it works!' },
        gifted: { say: 'So you just ask? And she says yes? And that\'s a ward? I\'ve got a whole folder on this.' } }),
      { label: 'I\'m here about Alistrassa\'s list.', if: (S) => !S.quests.depart || (S.quests.depart === 1 && !S.items.deptlist), leave: true, then: [
        { say: 'Oh, good! She left it with me, and I\'ve got exams. She\'s an underdean now. She\'s got six weeks to make a whole department, and at the moment it\'s one room, and somebody died in it.', src: 'Sessions/Session Nine.md', learn: ['dean', 'lenses'] },
        { do: (S, api) => { api.give('deptlist'); api.setQuest('depart', 1); } },
        { say: 'It\'s a desk, a chair, and a sign for the door. You\'ll need Dean Alistair to sign for the desk. He\'s at the top of the Restoration spire, and you have to get past Dartha first.', made: true },
        { say: 'She\'s crossed out number five. I held it up to the light. It says "Penny?"' },
      ] },
      { label: 'The department\'s got a desk now.', if: (S) => S.quests.depart === 5 && !S.flags.pennyDesk, then: [{ do: (S) => { S.flags.pennyDesk = true; } },
        { say: 'I know. I went up to look. I didn\'t sit in the chair. I only stood near it, for a bit. It\'s a nice room, if you don\'t look at the other desk.', made: true, mood: 'pleased' }] },
    ],
    alistair: [
      { label: 'I need you to sign for a desk.', if: (S) => S.quests.depart === 1, leave: true, then: [
        { who: '', say: 'You give Dean Alistair the list. He reads it twice, and then he turns it over, in case there\'s any more.' },
        { say: 'A desk, a chair and a sign. I\'d expected her to ask for a tower. There\'s a box here on the form for the reason. What shall I put?', made: true },
        { menu: [
          { label: '"Because people are dying."', leave: true, then: [{ say: 'Yes. They are. It\'s the only reason that there\'s ever been, for that desk. I\'ve never seen anybody write it down before.' }] },
          { label: '"Because there isn\'t a desk."', leave: true, then: [{ say: 'Oh, that\'s very good. They won\'t be able to argue with that. They\'ll try, but there won\'t be anything to put their papers on.' }] },
          { label: '"Because she asked nicely."', leave: true, then: [{ say: 'She did, too. It surprised both of us.' }] },
        ] },
        { who: '', say: 'He signs the form. It takes some time. He has a great deal of name, for somebody called Dean Dean.', fx: 'stamp' },
        { say: 'She\'s asked me for a seal as well, so that she can hire people. I haven\'t answered her yet, and that\'s between the two of us. A desk, I can do today.', src: 'Sessions/Session Nine.md' },
        { say: 'This is the key to her room. It\'s the door behind me. Take the form to Martha Woolsworth, in Procurement. For the chair, try the mess hall, or Transmutation, or Divination. And there\'s a stone carver in the quad who\'ll do you a sign.', made: true },
        { do: (S, api) => api.setQuest('depart', 2) },
      ] },
      { label: 'The new desk\'s ready.', if: (S) => S.quests.depart === 4, leave: true, then: [(S) => [
        { who: '', say: 'Dean Alistair gets up, which takes a while. He goes next door, reads the sign, and sits down in the new chair.' },
        { say: CHAIRS[S.flags.deptChair || 'mess'].sat, made: true },
        { who: '', say: 'He looks across the room at the other desk for some time.' },
        { say: 'I found him, you know. He\'d got halfway along a line. I shut the door, and I told everybody that nobody wanted the post. It was easier than saying that I didn\'t want to come in here.', made: true },
        { say: 'Thank you. This is your pay. There\'s money every year for this department, and until now nobody\'s ever been here to spend it.', src: 'Lore/Places/Restoration.md' },
        { do: (S2, api) => { api.setQuest('depart', 5); api.earn(300); api.shift('college', 1, 'You set out a desk for Karmic Restoration.'); } },
      ]] },
    ],
    martha: [{ label: 'The Dean\'s signed for a desk.', if: (S) => S.quests.depart === 2 && !S.flags.deptDesk, leave: true, then: [
      { who: '', say: 'Martha reads the form from the top to the bottom, and then she reads the back of it.' },
      { say: 'One desk, darling, for somebody who hasn\'t been hired yet, in a department that isn\'t there yet. I do like to see a form with some hope in it.', made: true, fx: 'stamp' },
      { say: 'It\'ll be up in that room before you are. The porters will complain on every stair, and there are a hundred and eleven. I\'ve sent a lamp with it. There isn\'t a box for the lamp, so we won\'t mention it.' },
      dept('deptDesk'),
    ] }],
    carver: [{ label: 'I need a sign for a door.', if: (S) => S.quests.depart === 2 && !S.flags.deptSign, leave: true, then: [
      { say: 'A sign? With LETTERS on it? I\'ve carved nothing but that seal since the summer. I\'ll do it for nothing. What does it say?', made: true, mood: 'pleased' },
      { menu: [
        { label: '"DEPARTMENT OF KARMIC RESTORATION."', leave: true, then: [{ say: 'That\'s twenty-nine letters, and four of them are Rs. I\'ll need to sit down for a minute.' }, { do: (S, api) => { S.flags.signSay = 'DEPARTMENT OF KARMIC RESTORATION.'; } }] },
        { label: '"KARMIC RESTORATION. PLEASE KNOCK."', leave: true, then: [{ say: 'That\'s friendly. It\'s only three Rs, but it\'s friendly. I\'ll make the K in KNOCK stick out a bit, so that people can use it.' }, { do: (S) => { S.flags.signSay = 'KARMIC RESTORATION. PLEASE KNOCK.'; } }] },
        { label: '"COME IN."', leave: true, then: [{ say: 'There isn\'t one R in that. Not one. Well, you\'re the customer. It\'ll be the best C that you\'ve ever seen.' }, { do: (S) => { S.flags.signSay = 'COME IN.'; } }] },
      ] },
      { who: '', say: 'The carver works for most of an hour, and doesn\'t look up once. The sign\'s heavy, and it\'s beautiful.' },
      { do: (S, api) => { S.flags.deptSign = S.flags.signSay; api.give('deptsign'); if (S.flags.deptDesk && S.flags.deptChair) api.reach('depart', 3); } },
    ] }],
    hallow: [
      { label: 'Could I have one of your chairs?', if: (S) => S.quests.depart === 2 && !S.flags.deptChair, leave: true, then: [
        { say: 'You want to take a chair AWAY? I\'ve got two hundred, and I count them every night. What\'s it for?', made: true },
        { who: '', say: 'You tell her that it\'s for somebody to work on, up in Restoration, in the room where the last person died.' },
        { say: 'That one, then, in the corner. It\'s never wobbled. And I\'ll count to a hundred and ninety-nine from now on.' },
        { do: (S, api) => api.give('deptchair') }, dept('deptChair', 'mess'),
      ] },
      { label: 'Jeremy wants THE EVEN KEEL back.', if: (S) => S.quests.overdue === 1 && !S.flags['book:keel'], leave: true, then: [
      { say: 'He can\'t have it. It\'s under the short leg of the end table. It\'s a very good book. I\'ve not spilled a drop of soup since I got it.', made: true },
      { menu: [
        { label: 'Fold up some flyers, and put those under the table leg instead.', leave: true, then: [{ who: '', say: 'You need eleven flyers. The table leans, thinks about it, and stays up. You wipe the book with your sleeve.' }, { say: 'Well, that\'ll do. I\'ll want new ones when it gets damp.' }, book('keel', 'back')] },
        { label: 'Ask her to sign for it, and tell Jeremy that it\'s renewed.', leave: true, then: [{ who: '', say: 'Mrs Hallow signs the card with the only thing to hand, which is gravy.' }, book('keel', 'renewed')] },
      ] },
    ] },
    ],
    eustace: [{ label: 'Have you got a spare chair?', if: (S) => S.quests.depart === 2 && !S.flags.deptChair, leave: true, then: [
      { say: 'A chair! YES! I\'ve got one in the cupboard! It was a bookcase until Tuesday!', made: true, mood: 'pleased' },
      { who: 'Muriel', say: 'It still thinks that it\'s a bookcase.' },
      { say: 'It\'s a very OPEN-MINDED chair!' },
      { do: (S, api) => api.give('deptchair') }, dept('deptChair', 'labs'),
    ] }],
    lartha: [lesson('notice', [{ say: 'I\'ve written this out for you already. It\'s the small seeing. It shows you whatever\'s worth looking at. Most people find that there\'s more of it than they thought.', made: true }], {
      derived: { say: 'You put the question on this line, and the answer comes up underneath. Don\'t write the answer yourself. People do.' },
      innate: { say: 'You won\'t need the paper. Just stop talking to yourself in there for a moment. ... There. That was all that was in the way.' },
      gifted: { say: 'You\'ll be told what you\'re looking for, but not always by when. I have the same trouble with my sister.' } }), { label: 'I need a chair.', if: (S) => S.quests.depart === 2 && !S.flags.deptChair, leave: true, then: [
      { say: 'It\'s behind you. I put it out for you on Tuesday.', made: true },
      { who: '', say: 'There\'s a chair behind you. There\'s a label tied to it, in a sealed envelope.' },
      { say: 'The label has the name of the person who\'s going to sit in it. Please don\'t open it. If I told people that sort of thing, they\'d only try to be early.' },
      { do: (S, api) => api.give('deptchair') }, dept('deptChair', 'fate'),
    ] }],
    ellis: [{ label: 'I found a lens marked NO.', if: (S, api) => S.items.nolens && !S.flags.ellisNo, leave: true, then: [
      { say: 'Oh, no. They KEPT it? I sent five practice ones up to the College, before the real ones, and I was hoping that nobody would ever look in that drawer.', made: true },
      { say: 'That\'s what happens if you sneeze at the wrong moment. Everything you look at through it is you. I had a customer who asked for another one.' },
      { do: (S) => { S.flags.ellisNo = true; } },
      { say: 'You keep it. If anybody ever tells you that I don\'t make mistakes, you can show them.' },
    ] }],
    jeff: [
      { label: 'Could you teach me to do magic?', if: (S) => !S.flags.way, then: [
        { say: 'You don\'t learn it! You\'ve GOT it! You feel something, and you let it out, and it\'s fire! Or it\'s something else! It\'s mostly fire!', src: 'Lore/Magic System.md' },
        { say: 'What did you have for breakfast? No, doesn\'t matter! Think about the last time that you were really, really cross! Now hold your hand away from your face!', made: true },
        { who: '', say: 'You think about it. There\'s a pop. For a moment, every finger on your hand has a small flame on it, like a cake.', fx: 'crackle' },
        ...way('innate', [{ say: 'THAT\'S IT! You\'re a sorcerer! There isn\'t a certificate! Go round the other schools, they\'ve all got one little spell that they\'ll show you! They\'ll tell you to read something! Don\'t!', made: true, mood: 'pleased' }]),
      ] },
      lesson('spark', [{ say: 'The spark! It\'s the best one! It\'s the first thing that anybody ever did!', made: true }], {
        derived: { say: 'You want to write it DOWN? Okay! Wow! Write it down fast, though, because it\'s fire!' },
        innate: { say: 'You did it already! With the fingers! Now do it with just one finger, and don\'t shout! ... You can shout a bit!' },
        gifted: { say: 'You ask for it? And somebody just GIVES you it? That\'s so KIND! I never thought of asking!' } }),
    ],
    redlady: [
      { label: 'Could you teach me to do magic?', if: (S) => !S.flags.way, then: [
        { say: 'I can\'t teach it. But you could ask me for things, and I could say yes. That\'s all that it is. You don\'t have to understand it, and you don\'t have to be strong. You have to be able to ask.', src: 'Lore/Magic System.md' },
        { say: 'I won\'t always answer. I\'m not at my best. And I\'m not going to ask you for your soul, or anything like that. I\'d like you to be kind to somebody, now and then, when I\'m not looking.', made: true },
        ...way('gifted', [{ who: '', say: 'She takes your hand, and holds it for a moment. When she lets go, there\'s a dot of red in the middle of your palm, no bigger than a ladybird. It fades, but not altogether.', made: true },
          { say: 'There. Now I\'ll know that it\'s you. The schools at that College each have one small spell that they give away. Go and collect them. They\'ll be very confused by you.' }]),
      ] },
    ],
    fillibus: [lesson('fetch', [{ say: 'A little fetching charm, darling. You point at what you want, and you have it. I use it for biscuits.', made: true }], {
      derived: { say: 'You\'ll want to work out the distance. Do, darling. By the time you\'ve finished, I\'ll have had the biscuit.' },
      innate: { say: 'You\'re an Evocation sort of person, aren\'t you? Then WANT it, darling. But only a little. I\'ve seen somebody want a piano.' },
      gifted: { say: 'You ask nicely, and it comes? Darling, that\'s conjuring. That\'s what it\'s always been. Don\'t tell the others.' } })],
    tim: [lesson('mend', [{ say: 'I\'ve got one that\'s good for buttons, bruises and teapots. It isn\'t any good for people who won\'t rest. Nothing is.', src: 'NPC Sheets/Tim Aboul.md' }], {
      derived: { say: 'You\'ll find that it\'s fiddly. You need to know how it was before. With people, I find it helps to ask them.' },
      innate: { say: 'Gently. Whatever you\'re feeling at it, feel half as much. ... Yes. That\'s got it. And you\'ve ironed my coat.' },
      gifted: { say: 'You\'ll be good at this. Asking for help is most of it. It\'s the part that my patients never manage.' } })],
    muriel: [lesson('turn', [{ say: 'Transmutation\'s small spell turns one thing into another, for a minute. It has to be about the same size, or somebody has to pay the difference.', made: true }], {
      derived: { say: 'You\'ll like this one. It\'s mostly bookkeeping. Find out what it is, change one part of that, and write down what you did.' },
      innate: { say: 'Please don\'t stare at it like that. ... It\'s a turnip now. I don\'t know how you did that. I\'d rather that you didn\'t tell Eustace.' },
      gifted: { say: 'You asked the CUP? And it agreed? I\'ll have to sit down. I\'ve been forcing them.' } })],
    jeremy: [
      { label: 'I\'ll find your overdue books.', if: (S) => !S.quests.overdue, leave: true, then: [{ do: (S, api) => api.setQuest('overdue', 1) },
        { say: 'You will? Four of them. Write this down. Alistrassa\'s got ASPECTUAL HARMONICS, and she\'s taken it camping. Snarfa\'s got THE THEORY OF WAVES. He\'s asleep in the clinic, which is no excuse.', made: true, mark: ['camp'], learn: ['snarfa'] },
        { say: 'Mrs Hallow, in the mess hall, has THE EVEN KEEL. I daren\'t ask what she\'s doing with it. And HOW TO GET LOST fell down behind a bookcase in Abjuration, and we can\'t reach it.' }] },
      { label: 'Tell him about the four books.', if: (S) => S.quests.overdue === 2, leave: true, then: [(S) => [
        { who: '', say: 'You put HOW TO GET LOST on the shelf in front of him. Jeremy blows on it, smells it, and nods.', made: true },
        S.flags['book:keel'] === 'back' ? { say: 'THE EVEN KEEL has a ring on it from every bowl of soup since the summer. I\'ll have it cleaned. I\'ll have it read to.' } : { say: 'So THE EVEN KEEL\'s still holding up a table. It says "renewed" here, and she\'s signed it in gravy. Well, it\'s signed.' },
        { say: 'And Alistrassa\'s sent me a chit. "Dear Jeremy, I have not finished with it, and I will be careful." It\'s spelled correctly. It says "please". I don\'t know what to do with this.' },
        S.flags['book:waves'] === 'back' ? { say: 'THE THEORY OF WAVES. Fifty years! It\'s full of sand, and he\'s written "yes!!" in all the margins. They were good margins.' } : { say: 'And you\'ve let Snarfa keep THE THEORY OF WAVES. The boy\'s reading it to him, is he? Fine. He can have it until he\'s finished it. If you tell anybody I said that, I\'ll say you made it up.' },
        { who: '', say: 'He stamps four cards, very hard. Then he takes out a fifth, looks at it for a long time, and writes your name on it.' },
        { say: 'That\'s a library card. You can have one book. ONE. And here\'s two silver and fifty, out of the fines.' },
        { do: (S2, api) => { api.setQuest('overdue', 3); api.earn(250); api.give('libcard'); api.shift('college', 1, 'You tracked down the library\'s overdue books.'); } },
      ]] },
    ],
    alistrassa: [
      { label: 'I\'ll help you with your department.', if: (S) => !S.quests.depart && S.flags.bridged, leave: true, then: [
        tell('She looks at you, and then she looks at you through a lens, to check.'),
        said('I have six weeks, and I am in a field. I left a list with Penny. It is only furniture. Everything else about it is harder than furniture.', 'Athena'),
        { do: (S, api) => { api.give('deptlist'); api.setQuest('depart', 1); } },
        tell('She writes the list out again for you, from memory. She tells you to start with Dean Alistair, who has to sign for the desk. He\'s at the top of the Restoration spire, at the College.'),
      ] },
      { label: 'Your department has a desk now.', if: (S) => S.quests.depart === 5 && !S.flags.aliceDesk, then: [
        { do: (S, api) => { S.flags.aliceDesk = true; api.token('You told Alistrassa about her department.'); } },
        tell('You tell her about the desk, and the chair, and the sign. She asks which way the desk faces, and nods.'),
        said('Thank you. I count the weeks, most of the time. It will be good to have something else to count. One desk. One chair.', 'Athena'),
      ] },
      { label: 'Jeremy wants ASPECTUAL HARMONICS back.', if: (S) => S.quests.overdue === 1 && !S.flags['book:harmonics'], leave: true, then: [
      tell('She puts one hand flat on a book beside her, as if somebody might take it.'),
      said('I have not finished with it. I am on the ninth chapter. The ninth chapter is the one I came for.', 'Athena'),
      tell('She writes a chit to Jeremy, crosses out one word, and writes it again more politely.'),
      said('Give him that. The last one I sent him was not my best work.', 'Athena'), book('harmonics', 'renewed'),
    ] },
    ],
    jimmy: [{ label: 'Jeremy wants THE THEORY OF WAVES back.', if: (S) => S.quests.overdue === 1 && !S.flags['book:waves'], leave: true, then: [
      { say: 'It\'s here. I\'ve been reading it to him. We\'re nearly at the last chapter. He told me once that he never reads the last chapter, because then it\'d be over.', made: true },
      { menu: [
        { label: 'Then keep it. I\'ll tell Jeremy that it\'s renewed.', leave: true, then: [{ say: 'Can you do that? For how long?' }, { who: '', say: 'You write "until he wakes up" on the card.' }, book('waves', 'renewed')] },
        { label: 'I\'m sorry, but I have to take it back.', leave: true, then: [{ who: '', say: 'Jimmy reads you the last line of the page he was on, and then he gives you the book.' }, { say: 'It\'s all right. I know most of it by now. I\'ll do the rest from memory.' }, book('waves', 'back')] },
      ] },
    ] }],
    blink: [moonAsk('blink',
      { say: 'I saw it. I was looking at the moon when it stopped. I looked at it for six hours, and neither of us moved.', made: true },
      { say: 'I can\'t sign anything, though. If I sign it, people will know that I was here.' },
      { menu: [{ label: 'You could sign it "A Lamp Post".', leave: true, then: [{ who: '', say: 'Blink looks at the lamp post. It doesn\'t seem to object. Blink signs the paper "A Lamp Post", in very small letters.' }] }] })],
    bambi: [moonAsk('bambi',
      { say: 'When the moon\'s over Bill\'s chimney, I bake. When it\'s gone past, I stop. That night it sat over Bill\'s chimney for six hours, so I made four hundred loaves, and then I cried a bit.', made: true },
      { say: 'Here, take one. That\'s your proof. It\'s more than a week old, so don\'t drop it on your foot.' })],
    mrsmillbank: [moonAsk('mrsmillbank',
      { say: 'I have a flower in this garden that opens when the moon is high, and closes an hour later. That night, it stayed open for seven. I sat with it. One does not leave in the middle.', made: true },
      { say: 'I pressed the flower afterwards. You may borrow it. I have heard no apology from the moon.' })],
    florian: [{ label: 'Tell him what the big man really said.', if: (S) => S.heard['pudge:sleeper'] && !S.flags.florianTold, leave: true, then: [
      { who: '', say: 'You tell Florian that the big man\'s name is Pudge, and that he said his friend was cold, so he carried him.', made: true },
      { say: 'He was cold, so he carried him.' }, { who: '', say: 'Florian crosses out a whole page, and writes that down instead.' },
      { say: 'That\'s the best line in the book, and I didn\'t write it. Have the first chapter. Have both of the first chapters.', mood: 'pleased' },
      { do: (S, api) => { S.flags.florianTold = true; api.give('romance'); api.token('You told Florian what really happened.'); } },
    ] }],
  };

  const mends = { made: true, people: {
    alby: { label: 'That cup\'s lost its handle. I could mend it.', roll: 'Mend Alby\'s cup', done: [{ who: '', say: 'You draw the stitch on the cup, and the handle goes back on with a click.', fx: 'shimmer' }, { say: 'Would you look at that. I\'ve been drinking out of that cup sideways since the spring.', mood: 'pleased' }, { do: (S, api) => { if (S.health > 0) api.heal(1); } }, { who: '', say: 'He fills it for you, and has his own out of a jug. It\'s very good tea.' }] },
    odda: { label: 'Your date stamp\'s cracked. I could mend it.', roll: 'Mend Odda\'s date stamp', pay: 60, done: [{ who: '', say: 'You draw the stitch on the stamp. She tries it on the counter, and it says today.', fx: 'stamp' }, { say: 'Every ticket I\'ve sold since August says it\'s August. Nobody\'s noticed. Here\'s sixty copper, out of the petty cash.', mood: 'pleased' }] },
    prudence: { label: 'There\'s a crack in that blue bowl. I could mend it.', roll: 'Mend Prudence\'s bowl', pay: 40, done: [{ who: '', say: 'You draw the stitch on the bowl. The crack closes up from one end to the other, like an eye.', fx: 'shimmer' }, { say: 'That was my mother\'s bowl. I told her it was fine. Now I shan\'t have been lying. Take this, and don\'t argue.', mood: 'pleased' }] },
    elder: { label: 'Your walking stick\'s split. I could mend it.', roll: 'Mend the old woman\'s stick', pay: 30, done: [{ who: '', say: 'You draw the stitch on the walking stick, and the split closes. She leans on it, hard, and it holds.', fx: 'shimmer' }, { say: 'It\'s as good as it was when I was sixty. That\'s more than I can say for the rest of me.', mood: 'pleased' }] },
    dob: { label: 'That oar\'s got a bite out of it. I could mend it.', roll: 'Mend Dob\'s oar', pay: 50, done: [{ who: '', say: 'You draw the stitch on the oar. It grows back, a little at a time, and a bit paler than before.', fx: 'shimmer' }, { say: 'Huh.', mood: 'pleased' }, { who: '', say: 'He looks at the oar for a good while, and then gives you fifty copper. It\'s the most he\'s said all week.' }] },
  } };

  // The picture beside each vault page in the Codex, by the page's name. `emblem()` in art.js draws them.
  // Somebody who is in the game has their own face instead, and nobody else is given one.
  const emblems = {
    Abjuration: 'rune', 'Ellis\'s Shop': 'spectacles', Evocation: 'flame', Groundskeeping: 'broom', Hamlet: 'village', 'Junggar Basin': 'mountains', Procurement: 'crate', Restoration: 'leafcross', Squishnestashire: 'farm',
    'The Archway': 'arch', 'The Castle': 'castle', 'The College Basement': 'cellar', 'The Don\'s House': 'house', 'The Don\'s Safe House': 'house', 'The Financial District': 'coins', 'The General Store': 'shop', 'The Hamlet Tavern': 'tankard',
    'The Quad': 'fountain', 'The Questing Board': 'board', 'The Red Line Depot': 'train', 'The Red Line': 'candy', 'The River Squish': 'river', 'The Schoolhouse Library': 'schoolhouse', 'The Squirrel Tree': 'tree', 'The Tanners': 'hides',
    'The Tavern': 'tankard', 'The UKaves': 'cave', 'The Western Garrison': 'shield', Transmutation: 'flask',
    'Bartholomew Groundshaker': 'cog', Calliope: 'lyre', Gaia: 'planet', Hailey: 'comet', 'Halvard Ironspur': 'swords', Humphrey: 'figurine', Jimmy: 'guitar', 'Lark\'s Squirrels': 'squirrel', Ra: 'sun', 'The Moon': 'moon',
    'Umbrelica von Neus': 'book', 'Untitled Goose Friend': 'goose', 'Winkel\'s Golem': 'helm', Yuhai: 'vial',
  };

  return { kit: { mk, meet, same, dept, asks }, asOf, vaultUrl, races, abilities, factions, items, enemies, mixed, sides, group, helped, joins, haul, greater, feast, start, legend, maps, places, blanks, topics, doors, npcs, uses, flyers, shops, cards, quests, leads, asides, magic, rumours, smalltalk, plans, emblems, nights, names, runes, mends };
})();
