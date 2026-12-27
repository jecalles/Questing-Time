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
    mess: { text: 'One of the two hundred chairs from the mess hall, and the only one anybody\'s ever bothered to take.', sat: 'Oh, that\'s a good solid chair. Doesn\'t wobble at all. I didn\'t know we owned one.' },
    labs: { text: 'This was a bookcase until the labs got hold of it. Leave a book on the seat and it\'ll keep it.', sat: 'I only put my book down for a second, and now it won\'t... give it... no. No, all right. The chair can have it.' },
    fate: { text: 'There\'s a label tied to it, in a sealed envelope. It isn\'t addressed to you.', sat: 'Ooh, that\'s comfortable. That\'s really very... no, somebody else is meant to have this, aren\'t they? I\'ll stand.' },
  };
  const dept = (k, v = true) => ({ do: (S, api) => { S.flags[k] = v; if (S.flags.deptDesk && S.flags.deptChair && S.flags.deptSign) api.reach('depart', 3); } });
  // A line of Ada's accounts: what it said on the day you copied it, and what it says the next day. It's a different one each time you try.
  const SUMS = ['2 silver and 6 copper', '4 silver and 1 copper', '3 silver and 9 copper', '5 silver and 2 copper'], GOODS = ['Forty candles', 'A barrel of lamp oil', 'Nine brooms', 'A new bell for the gate'];
  const figure = (S) => { const n = (S.seed || 0) + (S.flags.figTry || 0); return { what: GOODS[n % 4], was: SUMS[(n * 3 + 1) % 4], now: SUMS[(n * 3 + 2) % 4] }; };
  const figDue = (S) => Math.floor(S.clock / 24) > (S.flags.figDay || 0);
  const items = {
    rasice: { name: 'An ice, for the gentleman in the deckchair', kind: 'job', made: true, text: 'A double with butterscotch, bundled up in four of Mr Pomfret\'s towels to keep it cold.' },
    tommyletter: { name: 'Tommy\'s letter to the Don', kind: 'job', made: true, text: (S) => (S.flags.tommyRead ? 'Four pages to the Don, to tell him there\'s nothing to report. You know, because you read it.' : 'Four pages, addressed to the Don and sealed with a boiled sweet.') },
    deptlist: { name: 'Alistrassa\'s list', kind: 'job', made: true,
      text: 'It says: "1. A desk, for an assistant. Not HIS desk. Nobody is to move his desk. 2. A chair. 3. A sign for the door. 4. Please do not tidy anything." Number five has been scored out so hard you can\'t read it.' },
    deptchair: { name: 'A chair for the department', kind: 'job', made: true, text: (S) => CHAIRS[S.flags.deptChair || 'mess'].text },
    deptsign: { name: 'A sign for the department\'s door', kind: 'job', made: true, text: (S) => `A slate as long as your arm, for the department's door. It says "${S.flags.deptSign || 'KARMIC RESTORATION'}".` },
    nolens: { name: 'A lens marked NO', kind: 'keep', made: true,
      text: 'Ellis wrote NO on the edge of this lens in grease pencil. Hold it up and all you can see is your own eye.' },
    figcopy: { name: 'Your copy of the figures', kind: 'job', made: true,
      text: (S) => `One line from page forty of the College's accounts, copied out in your own handwriting: "${figure(S).what}, ${figDue(S) ? figure(S).now : figure(S).was}."` },
    libcard: { name: 'A library card', kind: 'keep', made: true,
      text: 'Good for borrowing one book. Jeremy has signed it, and written RELUCTANTLY across the corner.' },
    romance: { name: 'The Giant and the Sleeper', kind: 'keep', made: true,
      text: 'The first two chapters of Florian Moue\'s new romance. Somebody bursts into tears on every page. On the last one a line\'s been changed, and now it reads: "He was cold, so he carried him."' },
    stick: { name: 'Walking stick', kind: 'weapon', made: true,
      text: 'A good stout stick for hitting things with. While you\'ve got it, you don\'t have disadvantage when you fight up close.', die: 4 },
    map: { learn: ['maps'], name: 'Official map', kind: 'gear', price: 50, made: true,
      text: 'Squishnestashire on one side, the City on the other. "Complete and correct", it says. Press M or the Map button to open it.' },
    runeink: { name: 'A bottle of rune ink', kind: 'keep', made: true,
      text: 'Penny in Abjuration gave you this. It\'s blue, and it shimmers until it dries. The magic\'s already in the ink, so all you have to do is get the shape of the rune right.' },
    saltthread: { name: 'A thread of salt', kind: 'keep', made: true,
      text: 'This line of salt used to lie across the doorway of the Abjuration library. You mended it, and it peeled up off the floor in one piece, like thread. Try not to wonder how it\'s holding together, or it won\'t.' },
    sockbag: { name: 'Bean bag made from a sock', kind: 'keep', made: true,
      text: 'A sock, stuffed, stitched shut and carefully darned. Posy and Bess gave it to you in the square for keeping it up past twenty-one kicks.' },
    beanbag: { name: 'Old bean bag', kind: 'keep', made: true,
      text: 'Tibb and Orsa handed this over when you beat their record on the quad. It\'s no use for anything, and you wouldn\'t part with it.' },
    feastspoon: { name: 'Somebody else\'s spoon', kind: 'keep', made: true,
      text: 'An old woman at the Feast Week table slipped you this for piling a plate twenty inches high. Officially, nobody knows you\'ve got it.' },
    folio: { name: 'A countersigned sheet', kind: 'keep', made: true, text: (S) => `The greater light rune, signed at the bottom by you and ${S.flags.greaterWith || 'Penny'}. It means that either of you would have drawn it exactly the same.` },
    rosette: { name: 'Singed rosette', kind: 'keep', made: true,
      text: 'BEST IN SHOW, it says. Fillibus gave you this for beating all four of his elementals at once. It was singed before you got it.' },
    squirrel: { name: (S) => `${S.flags.squirrel}, your squirrel`, kind: 'friend', made: true,
      text: (S) => (S.flags.squirrelTaught ? 'It lives in your bag. Since Lark\'s squirrels had a word with it, it asks before it takes things. It can find small things, and squeeze into gaps you can\'t.' : 'It lives in your bag, and it\'s nibbled a corner off everything else in there. It can find small things, and squeeze into gaps you can\'t.') },
    lantern: { name: 'Lantern', kind: 'gear', price: 200, made: true,
      text: 'Lets you see in the dark. If you\'re fighting a swarm and it\'s got hold of you, light this and you can get away.' },
    sunglasses: { name: 'Sunglasses', kind: 'gear', price: 100, src: 'Mechanics/Items and Equipment.md#sunglasses',
      text: 'Tinted lenses, for people from the caves whose eyes hurt in bright light. They won\'t help anybody else.' },
    sweets: { name: 'A packet of boiled sweets', kind: 'packet', price: 10, made: true,
      text: 'Six boiled sweets and a picture card, one of a set of twelve. You can swap cards with other players, or with Minnow, who\'s in the shop most days.' },
    giggle: { name: 'Giggle Juice', kind: 'candy', price: 20, src: 'Mechanics/Items and Equipment.md#giggle-juice',
      text: 'A drink so sugary it makes your teeth hum. It\'ll wake you right up, if you\'ve got Munchkin blood.' },
    egg: { name: 'Goose egg', kind: 'job', made: true,
      text: 'A giant goose egg, big as a bucket. Keep it inside your coat, or it\'ll get cold.' },
    parcel: { name: 'Butcher\'s parcel', kind: 'job', made: true,
      text: 'Good meat, wrapped in brown paper and tied with a bow. Deliver it today. It\'ll be off by tomorrow.' },
    drains: { name: 'Some Drains of the Lower Lawn', kind: 'job', made: true,
      text: 'You asked for a different book and got volume two of this one. According to the slip in the front, it\'s on loan to F. Sedge.' },
    quarto: { name: 'A clean quarto', kind: 'job', made: true,
      text: 'One big sheet of good paper with Procurement\'s stamp on it. Whatever you write here comes true, so mind how you word it.' },
    petition: { name: 'Hamlet\'s petition', kind: 'job', made: true,
      text: 'One page, asking for Hamlet to be made a township again. So far it has sixty-one names, eleven crosses and a paw print, and there\'s room at the bottom for more.' },
    oldletters: { name: 'Two old letters', kind: 'job', made: true,
      text: 'Both stamped NO SUCH LINE. They lay side by side in the same pigeonhole for twenty years.' },
    pill: { name: 'A sweet in a twist of paper', kind: 'job', made: true,
      text: 'It looks just like a sweet. Lil Mikey told you not to eat it, and then he told you again.' },
    horn: { name: 'The farmer\'s dinner horn', kind: 'keep', made: true,
      text: 'You can hear it for miles. Two of the geese are convinced it means squash.' },
    lamp: { name: 'A College lamp', kind: 'keep', made: true,
      text: 'It used to hang from the ceiling in Divination, in among all the others. The number painted on it goes most of the way round.' },
    sheet: { name: 'A clean sheet, on a board', kind: 'job', made: true,
      text: 'For mapping the tunnels. While you\'re down there, press M or the Map button to see how much you\'ve covered.' },
    tortoise: { name: 'A box of straw', kind: 'job', made: true,
      text: 'KEEP LEVEL. DO NOT KNOCK. Admiral the tortoise is asleep in here until spring, and he weighs a lot more than you\'d think.' },
    ticket: { name: 'A ticket', kind: 'job', made: true,
      text: 'ONE TORTOISE. ASLEEP. COLLECT IN SPRING. The writing\'s small, and very square.' },
    pencil: { name: 'Ruby\'s pencil', kind: 'keep', made: true, helps: { stat: 'int', n: 1 },
      text: 'It\'s an inch long, and it\'s done a lot of sums. You add 1 when you roll Intelligence for a check.' },
    oskletters: { name: 'Osk\'s letters', kind: 'job', made: true,
      text: 'One for every spring. DEAR MR TIBBLE, WE HAVE NO RECORD OF ANY SUCH PLACE. WE REGRET ANY INCONVENIENCE. E. PETTIFER, CORRECTIONS.' },
    rubbing: { name: 'Page thirty-one', kind: 'keep', made: true,
      text: 'A sheet of grey pencil, with the names of places in white. THESE WERE HERE, it says in the corner. I HAVE PRESSED AS HARD AS I CAN. ENID PETTIFER.' },
    townseal: { name: 'A seal with three houses on it', kind: 'job', made: true,
      text: 'It\'s black brass, and it weighs as much as a brick. HAMLET, it says round the edge, and M LL R F LD, and T LLY TH RP.' },
    threehouses: { name: 'Three houses in red wax', kind: 'keep', made: true,
      text: 'It has three names round it, and you know where all of them are. It\'s for Osk.' },
    standing: { name: 'A standing chit', kind: 'keep', made: true,
      text: '"Once a day, let the bearer have what they need." It works at any desk in the College: ask Martha, Mrs Hallow, Perpetua or Ottoline.' },
    labels: { name: 'A string of Halfway\'s labels', kind: 'keep', made: true,
      text: 'Every label says the same thing twice, once in ordinary letters and once in small square ones. Now you can read the old writing, wherever you find it.' },
    tin: { name: 'A biscuit tin', kind: 'job', made: true,
      text: 'It was behind the third stone in the Well. FOR DOWNSTAIRS, it says on the lid, in ordinary handwriting. Something slides about inside.' },
    scarf: { name: 'A long red scarf', kind: 'keep', made: true,
      text: 'It came down the drain in a gale. The first time each day that a failed roll would cost you Health, it doesn\'t.' },
    moustache: { name: 'A false moustache', kind: 'keep', made: true,
      text: 'The label says MOUSTACHE (ONE). You have advantage when you tell a lie.' },
    ring: { name: 'A wedding ring', kind: 'job', made: true,
      text: 'BUCKLE is engraved on the inside. The tag says TANNERS, BY THE SECOND GRATE. A LONG TIME AGO.' },
    receipt: { name: 'A receipt', kind: 'job', made: true,
      text: 'RECEIVED, it says, with a number and a magnificent stamp. Nowhere does it say what they received.' },
    specsmoke: { name: 'Spectacles that make it evening', kind: 'job', made: true,
      text: 'Smoked lenses, so dark that even the sun looks dim.' },
    specnear: { name: 'Spectacles that see your nose', kind: 'job', made: true,
      text: 'For looking at things very, very close up. You can see every line of the grain in a table, if you can find the table.' },
    specfar: { name: 'Spectacles that see the Castle', kind: 'job', made: true,
      text: 'For looking a long way off. You can count the tiles on the Castle roof, as long as you\'re holding on to something.' },
    loupe: { name: 'A glass for one eye', kind: 'keep', made: true,
      text: 'A magnifying glass that sits in one eye. You have advantage when you examine things. Ellis said sorry as he handed it over.' },
    squash: { name: 'Sack of squash', kind: 'job', made: true,
      text: 'They grow it on the last farm. Geese are mad for it, and they\'d get through a whole sack if you let them.' },
  };

  // A fight with a handful of dice (hand.js): the words that don't depend on who you're fighting. `why` is what a second die adds.
  const handful = {
    why: { pro: 'You\'ll put your back into it.', con: 'You\'ll plant your feet.', int: 'You\'ll think it through first.', wis: 'You\'ll take your time.', cha: 'You\'ll make a big show of it.', ins: 'You\'ll go with your gut.' },
    tip: 'Pick a card to see what you\'d roll. Then you can add another one to it.',
    guard: 'You can put another card in the way as well.', block: 'You have to use this one.',
    rest: 'All your dice come back, but it takes your turn.', bet: 'Against {d}. Triple, or lose Health and tire every die.',
    breath: 'You stop, with your hands on your knees, and get your breath back. All of your dice are ready again.',
    bold: 'You tell everybody what you\'re about to do. {It} braces for it.',
    came: 'You said you\'d do it, and you\'ve only gone and done it.', wrong: 'You said you\'d do it, and everybody\'s just watched you not do it.',
    clear: 'You get out of its way.', caught: 'It sees you go.', close: 'You get right up close.', back: 'You back off a zone.',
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
        text: 'Half of them are mush. The swarm\'s weaker now, and rolls smaller dice when it attacks.' },
      dead: 5,
      zones: ['By the bar', 'Round the hole'], zone: 1, start: 0,
      scene: { wall: 'wallface', near: 'floor', far: 'floor_broken', prop: 'bigmush', body: 'toadstools' },
      states: ['All over the boards', 'Thinning', 'Thinning', 'Half gone', 'Only a few left', 'Finished'],
      throw: { label: 'Throw a tankard' },
      lit: 'You light your lantern, and every toadstool cringes away from it.',
      slow: true, moves: 'The toadstools creep towards you across the floorboards. It takes them their whole turn.',
      dazedLines: ['The toadstools rock on the spot, too dazed to attack.', 'The toadstools peer left, then right, then left again, and forget to attack you.'],
      tricks: [
        { stat: 'con', dc: 6, label: 'Jump on the loose floorboards', gain: 'Harms them.', effect: { clicks: 2 },
          pass: 'You land with both heels. A board snaps, and a dozen or so toadstools drop through the floor.', fail: 'The floorboards hold. Your knees don\'t.' },
        { stat: 'int', dc: 5, label: 'Look for their root', gain: 'They stop hampering you, and your next attack has advantage.', effect: { footing: true, edge: true },
          pass: 'You follow the stalks down, and they all meet in one root. Now you know where to stand, and where to aim.', fail: 'You hunt for the root, but one toadstool looks just like the next.' },
        { stat: 'wis', dc: 5, label: 'Ignore the spores', gain: 'For the rest of the fight, you have advantage whenever they attack you.', effect: { shield: true },
          pass: 'The floor breathes in and out. Floors don\'t do that, you tell yourself, and your head stays clear.', fail: 'You get a good lungful, and the floor starts breathing too.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell them the bar\'s closing', gain: 'They lose two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: '"Time, please!" you bellow, every inch the landlord. The toadstools dither about leaving.', fail: '"Time, please!" you call. The toadstools carry on like regulars with half a pint left.' },
        { stat: 'ins', dc: 6, label: 'Wait for them to lean', gain: 'They lose a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'They all lean too far and start to topple, wide open for a wallop.', fail: 'You get fed up and lunge before they\'ve even begun to lean.' },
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
      moves: 'The pirates edge towards you in single file along the lip of the car, whistling.',
      dazedLines: ['The pirates are arguing about whose turn it is.', 'A pirate\'s boot sails off the side of the train, and the whole crew stops to watch it fall.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Unhook the next car', gain: 'Harms them.', effect: { clicks: 1 },
          pass: 'You haul the coupling chain off, and the car behind drops away down the track with a pirate still aboard.', fail: 'The coupling chain won\'t budge. Lovely bit of work, that.' },
        { stat: 'con', dc: 6, label: 'Hold on round the bend', gain: 'They lose a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The car tips on the bend. You\'re clinging to the side. The pirates are clinging to each other.', fail: 'The car tips, you grab a loose sack, and the pair of you go sliding.' },
        { stat: 'wis', dc: 5, label: 'Watch their feet', gain: 'For the rest of the fight, you have advantage whenever they attack you.', effect: { shield: true },
          pass: 'They all step in time, left, right, left. You can tell when every swing is coming.', fail: 'There are too many feet. You lose track.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell them this car\'s empty', gain: 'They lose two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'The pirates look. It\'s empty. They ask each other who was supposed to check.', fail: '"We know," says a pirate. "It\'s the car we\'re nicking."' },
        { stat: 'ins', dc: 6, label: 'Duck under a railway signal', gain: 'Harms them.', effect: { clicks: 1 },
          pass: 'You duck. The signal whips overhead and catches the pirate behind you with an almighty CLANG.', fail: 'You throw yourself flat on the floor. There isn\'t a signal.' },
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
      moves: 'The goose thunders across the yard at you, a good deal faster than anything that size should be.',
      dazedLines: ['The goose is staring at something behind you. There\'s nothing behind you.', 'The goose has forgotten what it was doing.'],
      // Mechanics, Conditions: Tripping. The DC is the game's.
      trip: { stat: 'wis', dc: 4, lines: ['The goose takes the fence for its mortal enemy, and savages it.', 'The goose picks a fight with its own shadow, and loses.', 'The goose honks at the sky until it\'s sure the sky has given in.'] },
      tricks: [
        { stat: 'int', dc: 5, label: 'Scatter squash', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You scatter squash all round the yard. The goose gobbles up the lot, then does another lap in case it missed any.', fail: 'The goose wolfs down the squash in one go and comes to you for seconds.' },
        { stat: 'con', dc: 6, label: 'Hang on until it gets tired', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You cling to its neck while it bucks and flaps all over the yard. It\'s puffing now, and sorry it ever started on you.', fail: 'The goose shakes you off.' },
        { stat: 'wis', dc: 5, label: 'Work out what it can see', gain: 'For the rest of the fight, you have advantage whenever it attacks you.', effect: { shield: true },
          pass: 'The goose sees three of you. You shuffle round behind one that isn\'t there.', fail: 'You look deep into the goose\'s eye to see what it\'s seeing, and decide you\'d rather not know.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Shout like a farmer', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'You shout. Some part of the goose remembers being small, and being told off.', fail: 'You shout. The goose shouts back. It\'s better at it.' },
        { stat: 'ins', dc: 6, label: 'Rush it when it blinks', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'It blinks one eye, then the other. You go on the second.', fail: 'You wait. It doesn\'t blink.' },
      ],
      // For hand.js, the fight that's being tried out. `fight` is how much it takes to see it off. `worth` is how many of those
      // a trick's `clicks` counts for, and `close` is the tricks that need you to be right beside it. It does one of `plans` each turn, and says so
      // first: `plus` is a second die, `run` needs room for a run-up, `here` can't reach out of its zone, and `lost` isn't about you at all.
      hand: {
        fight: 10, worth: 2, close: ['con'],
        ways: [
          { id: 'hit', stat: 'pro', at: 'near', label: 'Wallop it', good: 'You catch it a good one on the wing, and it looks round to see who did that.', great: 'You wallop it so hard that there are feathers coming down on the far side of the hedge.', miss: 'You wallop it. There\'s an awful lot of feather on a goose, and you don\'t get to the end of it.' },
          { id: 'throw', stat: 'pro', at: 'far', label: 'Throw a turnip', good: 'The turnip bonks it on the bill.', great: 'The turnip gets it square between the eyes, and it sits down with a thump.', miss: 'It catches the turnip and swallows it whole.' },
          { id: 'baffle', stat: 'int', label: 'Confuse it', good: 'You point at something behind it. It has a good long look, and by the time it turns back it\'s forgotten what it was angry about.', great: 'You run round it one way, then the other. Its head follows you, both times, and now there\'s a knot in its neck.', miss: 'You explain, with a lot of pointing, that a hayrick isn\'t an egg. It bites at the pointing.' },
          { id: 'insult', stat: 'cha', label: 'Insult it', good: 'You tell it that its egg\'s made of hay. It takes that very badly.', great: 'You tell it what you think of geese, all of it, from the feet up. Its head sinks lower and lower until its bill\'s on the grass.', miss: 'You call it a duck. It looks rather pleased.' },
        ],
        plans: [
          { id: 'peck', stat: 'pro', often: 4, usual: true, name: 'Peck', tell: 'The goose is staring at your kneecaps.', how: 'It\'ll come one zone closer, and peck you if it can reach.', does: 'The goose goes for your knees.' },
          { id: 'charge', stat: 'pro', plus: 12, run: true, when: 'far', often: 5, name: 'Charge', tell: 'The goose lowers its head and scrapes at the grass with one foot.', how: 'It\'ll charge, wherever you are. If you\'re right up close, it won\'t have room to run.', does: 'The goose comes thundering across the yard, wings out, honking all the way.', short: 'The goose has no room to run, so it shoves.' },
          { id: 'honk', stat: 'cha', plus: 12, here: true, when: 'near', often: 4, name: 'Honk', tell: 'The goose is taking a very, very deep breath.', how: 'It\'ll honk in your face, unless you\'re out of its zone by then. You can slip away for free.', does: 'The goose honks. Your hat would be in the next field, if you\'d brought one.', wide: 'The goose honks at the place where you were. A turnip rolls off the cart.' },
          { id: 'dream', lost: true, often: 2, name: 'Not looking', tell: 'The goose has seen something terrible about the fence.', how: 'It won\'t attack you this turn, and it only resists with a d4.' },
        ],
        limp: 'The goose remembers you. It\'s still limping from last time.',
      },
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
      rule: 'A great wodge of taffy has jammed the wheel. Every time you harm it, it stretches thinner, and gets easier to hurt.',
      cracks: 'The taffy stretches thinner, and a boot plops out of it.', slow: true,
      states: ['Set', 'Tacky', 'Stringy', 'Syrup'],
      throw: { label: 'Throw a boot at it' },
      moves: 'The taffy tips towards you, so slowly that you could nod off watching it. Then you look down, and it\'s nearly at your toes.',
      dazedLines: ['The taffy has found a spoon inside itself, and is turning it over and over.', 'The taffy has got itself stuck to the tunnel wall, and wants the wall to let go.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Find a loose end', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You find a loose end, knot it round a railing, and back away with an armful, stretching the taffy long and thin.', fail: 'You find a loose end. It\'s the end of somebody\'s scarf.' },
        { stat: 'con', dc: 6, label: 'Pull, and keep pulling', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You pull till the taffy runs the whole length of the tunnel, sags, and snaps in two.', fail: 'You pull. Now you\'re stuck to it.' },
        { stat: 'wis', dc: 5, label: 'Keep your boots wet', gain: 'For the rest of the fight, you have advantage whenever it attacks you.', effect: { shield: true },
          pass: 'You plant your boots in the gutter water, where taffy can\'t stick to them, and feel rather clever.', fail: 'You soak one boot and forget the other.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell it that it\'s bath time', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'The taffy freezes in horror. It had an uncle who went for a bath.', fail: 'The taffy doesn\'t know what a bath is.' },
        { stat: 'ins', dc: 6, label: 'Wait for it to sag', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The taffy can\'t hold itself up for long. You wait, it droops, and you pounce.', fail: 'You pounce too soon. It was only breathing.' },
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
      grows: { up: 'Nobody\'s harmed the fire, so up it roars, bigger than before.', down: 'The fire gutters, and shrinks back.' },
      states: ['Crackling', 'Smoking', 'Low', 'Out'],
      throw: { label: 'Throw a bucket of water' },
      moves: 'The fire scampers towards you over the flagstones, leaving a trail of little scorched footprints.',
      dazedLines: ['The fire has pounced on a splinter of wood and is too busy gnawing it to bother you.', 'The fire is trying to set light to a flagstone, and won\'t be told.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Put a bucket over it', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You clap the bucket down over the fire. With no air to burn, it splutters, chokes and goes quiet.', fail: 'You clap the bucket down over the fire. The bucket has a hole in it.' },
        { stat: 'con', dc: 6, label: 'Stand in the smoke', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'The fire waits for you to cough. You don\'t. It hasn\'t got another plan.', fail: 'The fire waits for you to cough. You cough.' },
        { stat: 'wis', dc: 5, label: 'Watch which way it leans', gain: 'For the rest of the fight, you have advantage whenever it attacks you.', effect: { shield: true },
          pass: 'The flames always lean whichever way they\'re about to go. Now you can see every attack coming.', fail: 'You watch to see which way it leans. It\'s leaning at you.' },
        { stat: 'cha', dc: 5, label: 'Order it back into the circle', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: '"Back in that circle!" The fire glances at the circle, then at you, and wonders if it has to.', fail: '"Back in the circle!" you say. The fire\'s never done as it was told in its life.' },
        { stat: 'ins', dc: 6, label: 'Step in when it burns low', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'Every flame dips now and then. You wait for this one to sink, and step in swinging.', fail: 'You step in as it sinks. It was breathing in. WHOOMPH.' },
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
      rule: 'Anything you throw goes in one side and out the other. To hurt it, you\'ll have to get in close.',
      through: 'It sails clean through and clatters down behind. The water, quite unhurt, leans over for a look at it.',
      states: ['Standing up', 'Slopping', 'Leaning', 'A puddle'],
      throw: { label: 'Throw something at it' },
      moves: 'It slops across the floor towards you.',
      dazedLines: ['It\'s found the drain in the floor, and can\'t stop peering down it.', 'It\'s caught sight of its own reflection, and stopped to admire it.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Open the drain', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You kick the drain open, and a good bucketful of the water gurgles away with a long, wet belch.', fail: 'That wasn\'t the drain you kicked, it was a rune. Your toes are fizzing.' },
        { stat: 'con', dc: 5, label: 'Wade straight through it', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You wade in at the front and out at the back, and leave a hole in the shape of you that\'s slow to close.', fail: 'You get in as far as your shins, yelp at the cold, and hop straight out again.' },
        { stat: 'wis', dc: 5, label: 'Find the part that keeps still', gain: 'For the rest of the fight, you have advantage whenever it attacks you.', effect: { shield: true },
          pass: 'All of it swirls except one spot, dead in the middle. Keep that in front of you and you\'ll see every attack coming.', fail: 'There isn\'t one.' },
        { stat: 'cha', dc: 5, label: 'Tell it to settle down', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You ask it nicely to lie flat, which is all it ever wanted, and it settles without a ripple.', fail: 'Now it\'s really upset.' },
        { stat: 'ins', dc: 6, label: 'Move when it sloshes', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'It heaves over to one side, and has to slosh all the way back. By then you\'ve got your feet set.', fail: 'You dodge the big slosh beautifully, and the bit that was lagging behind slaps you in the face.' },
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
      rule: 'It\'s slow, and it\'s hard to hurt. But every time you do hurt it, it cracks, and then it\'s easier to hit.',
      cracks: 'Crack! Somewhere deep in the rock, something goes like a dropped dinner plate. It\'ll be easier to hit now.', slow: true,
      states: ['Solid', 'Chipped', 'In two pieces', 'Gravel'],
      throw: { label: 'Throw a rock at it' },
      moves: 'It takes one step, and that\'s its whole turn. You feel the thud come up through your knees and into your teeth.',
      dazedLines: ['For the moment it\'s just a rock. You could have a picnic on it.', 'A bit\'s come off, and it\'s feeling around on the floor for it.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Look for a crack', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'There\'s a split right down its middle. You jam something in and heave until it gapes.', fail: 'You run your hands all over it and can\'t find so much as a chip.' },
        { stat: 'con', dc: 6, label: 'Push it back', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You shove, it shoves, it wobbles, and over it goes, flat on its back.', fail: 'You shove, it shoves, and your boots slide backwards. It\'s got a few pounds on you.' },
        { stat: 'wis', dc: 5, label: 'Watch its feet', gain: 'For the rest of the fight, you have advantage whenever it attacks you.', effect: { shield: true },
          pass: 'Up comes the left foot, every time, just before it swings. That\'s all the warning you\'ll need.', fail: 'You watch the wrong foot.' },
        { stat: 'cha', dc: 6, label: 'Tell it to stay', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You hold up one finger and say \'Stay!\', and nobody has ever stayed so well.', fail: 'The poor thing\'s done nothing but stay its whole life, and it\'s sick of it. It keeps coming.' },
        { stat: 'ins', dc: 6, label: 'Get behind it', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You nip round behind it, and it\'s still shuffling about to look for you when you wallop it.', fail: 'You creep all the way round to the back, and find it can punch from this side too.' },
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
      rule: 'Every time it attacks, it blows you right back to where you started.',
      blows: 'It bowls you all the way back to where you started. Your hat lands a moment later.',
      states: ['Blowing', 'Gusting', 'Only a draught', 'Shut'],
      throw: { label: 'Throw a chair' },
      moves: 'Whoosh! It was over there, and now it\'s over here.',
      dazedLines: ['It\'s wandered off to rattle a shutter.', 'It\'s got hold of a sheet of paper, and it\'s reading both sides very, very fast.'],
      tricks: [
        { stat: 'int', dc: 5, label: 'Shut the far door', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'So that\'s where it\'s been getting in! You slam the far door, and the wind sags.', fail: 'You push the door shut, and it bangs open again.' },
        { stat: 'con', dc: 5, label: 'Lean into the wind', gain: 'Harms it.', effect: { clicks: 1 },
          pass: 'You lean on it and it leans on you, and the one who\'s had dinner wins.', fail: 'It stops blowing, all at once, and you fall flat on your face.' },
        { stat: 'wis', dc: 5, label: 'Watch your sleeves', gain: 'For the rest of the fight, you have advantage whenever it attacks you.', effect: { shield: true },
          pass: 'You can\'t see it, but your sleeves flap whichever way it\'s heading. Watch them, and you\'ll know where it\'s coming from.', fail: 'Your sleeve blows up over your eyes.' },
        { stat: 'cha', dc: 6, label: 'Whistle for it', gain: 'It loses two turns, and your next attack has advantage.', effect: { dazed: 2, edge: true },
          pass: 'You whistle, and it rushes round behind you to find out who that was.', fail: 'It whistles back, in harmony, with a trill at the end, and keeps right on coming.' },
        { stat: 'ins', dc: 6, label: 'Go when the wind drops', gain: 'It loses a turn, and your next attack has advantage.', effect: { dazed: 1, edge: true },
          pass: 'Even the wind stops for breath between gusts. You wait for it, wait for it... and go.', fail: 'You go too early, and get the whole gust in the teeth.' },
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
    gather: 'This is the mixed one: fire, water, stone and wind, all in one body. Every round it turns into a different one of the four. You all choose what to do at the same time, and then the round plays out.',
    alone: 'Other people can join you by talking to Fillibus or by walking up to you. If nobody does, Sir Jasper will fight at your side.',
    forms: {
      ember: { is: 'Fire', rule: 'It\'s fire. If nobody hurts it this round, it\'ll attack all of you.', hit: 'and a good few of its flames go out.', miss: 'but the flames bend out of the way.' },
      puddle: { is: 'Water', rule: 'It\'s water, and a single attack will pass right through. At least two of you have to attack this round to hurt it.', hit: 'and it splashes halfway across the floor.', miss: 'but the water just closes up again.' },
      pebble: { is: 'Stone', rule: 'It\'s stone: hard to hurt, but too slow to attack this round. Each time it\'s hurt it cracks and gets easier to hurt, and the cracks stay, whatever it turns into.', hit: 'and a great lump drops off.', miss: 'but it never feels a thing.' },
      draught: { is: 'Wind', rule: 'It\'s wind. It\'ll attack two of you, and standing in front won\'t help, because it blows round whoever\'s there.', hit: 'and the wind drops for a moment.', miss: 'but it\'s already blown past.' },
    },
    says: {
      first: 'Fire, water, stone and wind heave themselves up in one body, and all four try to set off in different directions.',
      turns: { ember: 'Flames race up it from the feet, and now it\'s fire.', puddle: 'It collapses with a splash, and what climbs back up is water.', pebble: 'It creaks, turns grey and sets solid. It\'s stone now.', draught: 'It flies apart in all directions, and comes howling back as wind.' },
      gone: ['You\'ve left the fight.', '{n} has left the fight.'],
      front: ['You stand in front of the others.', '{n} stands in front of the others.'],
      none: ['You\'re still making up your mind when the round ends.', '{n} is still making up their mind when the round ends.'],
      shout: ['You can\'t get up, but you can still shout, and it does them all good. Everybody attacks with advantage this round.', '{n} yells encouragement from flat on the floor. Everybody attacks with advantage this round.'],
      hush: ['You shout from the floor, but nobody can hear you over the din.', '{n} is shouting something from the floor, but it\'s lost in the din.'],
      works: ['', '{n} tries to {t}, and it works.'], fails: ['', '{n} tries to {t}, but it doesn\'t work.'],
      through: ['Nobody else attacked, and you go right through the water. It takes two of you in the same round to hurt it.', '{n} attacks alone, and goes right through the water. It takes two of you in the same round to hurt it.'],
      hit: ['You hit the mixed one, {x}', '{n} hits the mixed one, {x}'], miss: ['You swing at the mixed one, {x}', '{n} swings at the mixed one, {x}'],
      spark: ['You throw a spark at the mixed one, {x}', '{n} throws a spark at the mixed one, {x}'], fizz: ['You throw a spark at the mixed one, but it fizzles out halfway.', '{n} throws a spark at the mixed one, but it fizzles out halfway.'],
      raise: ['You haul {o} up off the floor.', '{n} hauls {o} up off the floor.'], mend: ['You bandage {o}, and it helps.', '{n} bandages {o}, and it helps.'],
      fumble: ['You run to help {o}, but the round\'s over before you can.', '{n} runs to help {o}, but the round\'s over before they can.'],
      dazed: 'The mixed one\'s lost its place, and its turn. Is it meant to be water now, or was that last time?',
      slow: 'It lifts one enormous stone foot, and the round\'s over before it can put it down. Nobody gets attacked.',
      grown: 'Nobody hurt the fire this round, so up it roars, and it attacks all of you.',
      swing: ['The mixed one hits you.', 'The mixed one hits {o}.'], dodge: ['The mixed one attacks you, and misses.', 'The mixed one attacks {o}, and misses.'],
      down: ['The mixed one knocks you down. Somebody has to help you up.', 'The mixed one knocks {o} down. Somebody has to help them up.'],
      jasper: 'The mixed one knocks Sir Jasper to bits, and every bit says sorry as it lands. He can\'t fight again until somebody helps him up.',
      win: 'You\'ve won! The mixed one comes apart into four little elementals, who glance at each other and file back into the circle without a word.',
      lose: 'Nobody is left standing.', time: 'Fillibus claps his hands, and everything stops. \'Hmm. That\'s twenty rounds, darlings, and twenty\'s the limit. Fight\'s over.\'',
      lost: 'We hadn\'t heard from your connection for a while, so the others went ahead and played that round without you.',
    },
    gains: { clicks: 'Harms it.', edge: 'Everybody attacks with advantage for two rounds.', shield: 'Everybody defends with advantage for two rounds.', dazed: ['', 'It loses a turn.', 'It loses two turns.'] },
  };

  /*
   * Fighting side by side. Any enemy with an entry here can be fought by two to four people at once, wherever its fight is.
   * arena.js has the rules, and the enemy keeps its own dice. `them` is what to call it in the middle of a sentence, and `rule` is
   * its rule for a group. `tough` is how much more of it there is than there would be. `thanks` is for somebody who only came to help. Everything else is made from the enemy's own entry, below.
   */
  const sides = {
    toadstools: { them: 'the toadstools', plural: true, rule: 'The toadstools attack every one of you, every round. They\'re crowded round your feet and hard to hit, until one of you finds the root they all grow from.', where: 'the Hamlet Tavern',
      footing: 'They stop getting under everybody\'s feet, so they\'re easier to hit.', hit: ['You flatten some toadstools.', '{n} flattens some toadstools.'], miss: ['You kick at the toadstools, miss, and stub your toe on the floor.', '{n} kicks at the toadstools, misses, and stubs a toe on the floor.'],
      thanks: 'Matthew Barley shakes your hand, and goes on shaking it. \'People come in for the ale,\' he says. \'Nobody\'s ever come in to help with the floor.\' He counts forty copper into your palm.' },
    pirates: { them: 'the pirates', plural: true, rule: 'There are three pirates, so more of you will be attacked each round than in most fights.', where: 'the night train',
      hit: ['You knock one of the pirates sideways.', '{n} knocks one of the pirates sideways.'], miss: ['You swing at a pirate, who\'s already ducked.', '{n} swings at a pirate, who\'s already ducked.'],
      thanks: 'The pirates are beaten, and the night train rolls into the depot at dawn. Phineas counts forty copper into your hand, then walks the length of the train counting the cars, and gives each one a pat.' },
    goose: { them: 'the goose', rule: 'The goose is hard to hurt. It\'s also seeing things, and now and then it\'ll attack one of those instead of you.', where: 'the Last Farm',
      hit: ['You catch the goose a good one, and feathers fly.', '{n} catches the goose a good one, and feathers fly.'], miss: ['You wallop the goose. It hasn\'t noticed.', '{n} wallops the goose. It hasn\'t noticed.'],
      thanks: '\'You did that for nothing?\' The farmer gives you a long look, then shoves forty copper into your hand. \'Well, now you didn\'t.\'' },
    clog: { them: 'the taffy', tough: 2.8, rule: 'Every time one of you hurts the taffy, it stretches thinner, and then it\'s easier to hurt.', where: 'the sewer under the Tanners',
      hit: ['You pull a long piece off the taffy.', '{n} pulls a long piece off the taffy.'], miss: ['You hit the taffy, stick fast, and come away an inch at a time.', '{n} hits the taffy, sticks fast, and comes away an inch at a time.'],
      thanks: 'The taffy comes loose and floats off down the sewer, and forty copper and a spoon drop out of it. You leave the spoon.' },
  };
  /** Everything the group fight says, for one of those, in the same shape as `mixed`. */
  const group = (id) => {
    const def = enemies[id], s = sides[id], The = s.them[0].toUpperCase() + s.them.slice(1), v = (one, many) => (s.plural ? many : one), it = v('it', 'them'), M = mixed.says;
    return {
      made: true, side: true, name: def.name, them: s.them, its: v('Its', 'Their'), states: def.states, plural: !!s.plural, when: 'The fight starts when everybody is ready.',
      gather: `You're about to fight ${s.them}. You all choose what to do at the same time, and then the round plays out. The more of you there are, the tougher ${s.them} ${v('is', 'are')} to beat.`,
      alone: 'There\'s somebody else here. They can join your fight by walking up to you, or you can start without any help.', left: 'Whoever you came to help has left, so there\'s no fight to join.',
      forms: { [id]: { rule: s.rule } }, dazed: def.dazedLines, trip: def.trip ? def.trip.lines : [], drop: def.drop ? def.drop.text : '',
      says: { ...M, first: `${The} ${v('looks', 'look')} each of you up and down, and ${v('doesn\'t seem', 'don\'t seem')} the least bit worried.`, hit: s.hit, miss: s.miss,
        spark: [`You throw a spark, and it hits ${s.them}.`, `{n} throws a spark, and it hits ${s.them}.`], fizz: [`You throw a spark at ${s.them}, but it fizzles out halfway.`, `{n} throws a spark at ${s.them}, but it fizzles out halfway.`],
        swing: [`${The} ${v('hits', 'hit')} you.`, `${The} ${v('hits', 'hit')} {o}.`], dodge: [`${The} ${v('attacks', 'attack')} you, and ${v('misses', 'miss')}.`, `${The} ${v('attacks', 'attack')} {o}, and ${v('misses', 'miss')}.`],
        down: [`${The} ${v('knocks', 'knock')} you down. Somebody has to help you up.`, `${The} ${v('knocks', 'knock')} {o} down. Somebody has to help them up.`],
        win: `${The} ${v('has', 'have')} had enough. You've won!`, time: `You're all bent double, gasping for breath. ${The} ${v('doesn\'t', 'don\'t')} even look tired. You've lost.` },
      gains: { ...mixed.gains, clicks: `Harms ${it}.`, footing: s.footing || '', dazed: ['', `${v('It loses', 'They lose')} a turn.`, `${v('It loses', 'They lose')} two turns.`] },
    };
  };
  /** What happens to somebody who only came to help. `r` is { over, name }, from the engine, and `name` is whose fight it was. */
  const helped = (id) => (S, api, r) => {
    const s = sides[id];
    if (!r.over || r.over === 'alone') return [];
    if (r.over === 'full') return [{ who: '', say: 'You can\'t join this fight, because it\'s full. Four people is the most it can take.', made: true }];
    if (r.over === 'left') return [{ who: '', say: `You duck out of the fight, and the others carry on without you.`, made: true }];
    if (r.over !== 'win') return [{ do: () => { api.standUp(); } }, { who: '', say: `You've lost. You and ${r.name} lie there until your legs work again, then hobble out with your arms round each other's shoulders.`, made: true }];
    if (S.flags[`helped:${id}`] === today(S)) return [{ who: '', say: `You and ${r.name} have beaten ${s.them}! You've already had your reward for this fight today, though, and it's only once a day.`, made: true }];
    return [{ do: () => { S.flags[`helped:${id}`] = today(S); api.earn(40); } }, { who: '', say: s.thanks, made: true }];
  };

  // What you hear when another player near you is waiting for somebody to join them, and what you can say to it. {n} is who.
  const joins = {
    mixed: { news: '{n} is about to fight the mixed one.', label: 'Fight the mixed one with {n}' }, haul: { news: '{n} is about to carry a piano.', label: 'Carry the piano with {n}' },
    greater: { news: '{n} is about to draw a greater rune. It takes two people, so they need somebody to help.', label: 'Draw the other half of the rune with {n}' },
    ...Object.fromEntries(Object.entries(sides).map(([id, s]) => [id, { news: `{n} is about to fight ${s.them}.`, label: `Fight ${s.them} with {n}` }])),
  };

  // The greater light rune, on the smooth stone in the quad. greater.js has the rules, and rune.js the shapes. The first of two is when it was you.
  const greater = {
    made: true, name: 'The greater light rune',
    spare: { name: 'Penny', npc: 'penny', dice: { pro: 4, con: 6, int: 10, wis: 8, cha: 6, ins: 6 }, health: 0, armed: false, grace: false, trickster: false, giggle: false },
    gather: 'This rune takes two of you. There are three strokes: the ring, then the lamp, then the flick. You both draw at once, and each of you does half of every stroke, so that\'s six halves in all. Get at least four to hold and the rune works.',
    alone: 'Another player can join by looking at the stone, or by walking up to you. If nobody comes, Penny will draw the other half.',
    when: 'You start drawing once you\'re both ready.',
    strokes: [
      { name: 'The ring', text: 'First, the ring. It\'s the wall of the lamp, one full circle, and it keeps the light in one place.', pass: ['Your half holds. The ink sinks into the stone and starts to shine.', '{n}\'s half of the ring holds. The ink sinks into the stone and shines.'], fail: ['Your ink dries up before you reach the end of the line.', '{n}\'s ink dries up before they can finish their half of the ring.'] },
      { name: 'The lamp', text: 'Next, the lamp, the part that burns. It\'s the light rune Penny teaches, only with somebody else drawing the other half and their elbow in your way.', pass: ['Your half of the lamp holds. It\'s warm, for a drawing.', '{n}\'s half of the lamp holds. You could warm your hands on it.'], fail: ['Your half coughs up a little smoke and goes out.', '{n}\'s half of the lamp smokes a little and goes out.'] },
      { name: 'The flick', text: 'Last, the flick, where the light gets out. Finish it fast and let go.', pass: ['You let go at just the right moment, and the line runs on across the stone with nobody drawing it.', '{n} lets go at just the right moment, and the line carries on drawing itself.'], fail: ['You hang on a moment too long, and the line stops dead under your brush.', '{n} lets go a moment too late, and the line ends right there.'] },
    ],
    says: {
      left: 'You each pick up a brush and kneel down, one on either side of the stone. The left half is yours.', right: 'You each pick up a brush and kneel down, one on either side of the stone. The right half is yours.',
      none: ['You run out of time with your half unfinished.', '{n} runs out of time with their half unfinished.'], gone: ['You put down your brush and walked away.', '{n} put down their brush and left the drawing.'],
      drawing: 'Drawing', drawn: 'Finished this stroke', held: ['Nothing has held yet', 'One half holds', 'Two halves hold', 'Three halves hold', 'Four halves hold. That\'s enough', 'Five halves hold', 'All six halves hold'],
    },
  };

  // The piano, from the yard by the Well to the College's mess hall. haul.js has the rules. Minnie, Barrow and the piano are the game's.
  // `path` is where its left end goes, in cells. `none` is what happens when nobody does a thing. The first of two is when it was you.
  const NUMS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
  const haul = {
    made: true, name: 'The piano',
    spare: { name: 'Barrow', npc: 'barrow', dice: { pro: 8, con: 10, int: 6, wis: 6, cha: 4, ins: 6 }, health: 0, armed: false, grace: false, trickster: false, giggle: false },
    gather: 'You\'re carrying a piano to the College, in six stretches. Every stretch has three tasks, and you all pick one at the same time. If nobody picks a task, it goes wrong and the piano loses keys. Two of you on the same task will do it better.',
    alone: 'Others can join by talking to Barrow, or by walking up to you. If there are fewer than three of you, Barrow makes up the numbers.',
    when: 'You start carrying once everybody\'s ready.',
    stretches: [
      { name: 'Out of the yard', map: 'well', path: [[28, 9], [28, 8], [16, 8], [16, 1]], text: 'First you\'ve got to get it past the Well, then up a street of houses with everybody\'s washing strung across it.', tasks: [
        { stat: 'con', dc: 5, label: 'Lift the heavy end', doing: 'Lifting', pass: ['You heave up the heavy end. Both ends are the heavy end.', '{n} heaves up the heavy end. Both ends are the heavy end.'], fail: ['You heave up the heavy end, and then, quite suddenly, you\'ve put it down again.', '{n} lifts the heavy end, holds it for nearly a second, and returns it to the street.'], none: 'Nobody\'s lifting, and the heavy end scrapes and screeches along the street.' },
        { stat: 'pro', dc: 5, label: 'Steer it round the Well', doing: 'Steering', pass: ['You swing it round the Well with about an inch to spare.', '{n} eases the piano round the Well with about an inch to spare.'], fail: ['You get it round most of the Well.', '{n} gets the piano round most of the Well.'], none: 'Nobody\'s steering, and the Well doesn\'t get out of the way.' },
        { stat: 'cha', dc: 5, label: 'Ask people to move their washing', doing: 'Asking', pass: ['You ask nicely, and a neighbour hoists a whole line of shirts on the end of a broom to let you under.', '{n} says please, and a neighbour props a whole line of shirts up out of the way with a broom.'], fail: ['You ask, and you\'re told the whole history of the washing. Then you get a wet sheet in the face.', '{n} asks, and gets a long story about whose washing it is. Meanwhile, a wet sheet wraps itself round the piano.'], none: 'Nobody asks, so the piano ploughs through the washing and comes out wearing a nightie.' },
      ] },
      { name: 'Over the red brick', map: 'square', path: [[13, 26], [13, 18]], text: 'Next, a narrow road between two houses. It\'s paved with old bricks, and some of them rock when you tread on them.', tasks: [
        { stat: 'con', dc: 5, label: 'Take the weight', doing: 'Taking the weight', pass: ['You take the weight, and your boots sink a little way into the road.', '{n} takes the weight, and sinks slightly into the road.'], fail: ['You hold it up for eleven steps. You needed twelve.', '{n} carries the weight for eleven of the twelve steps.'], none: 'With nobody taking the weight, the piano bumps its way up the road and hits every single brick.' },
        { stat: 'wis', dc: 5, label: 'Watch for loose bricks', doing: 'Watching the bricks', pass: ['You spot every loose brick and shout in time. Nobody treads on one.', '"Brick!" shouts {n}, in plenty of time, for every loose one on the road.'], fail: ['You find a loose brick with your foot.', '{n} finds a loose brick by treading on it.'], none: 'Nobody watches the ground, so the piano finds the loose brick for you.' },
        { stat: 'ins', dc: 5, label: 'Catch it when it tips', doing: 'Ready to catch it', pass: ['The piano tips, straight into your waiting arms.', 'The piano tips, and {n} is already there to catch it.'], fail: ['The piano tips one way and you leap the other.', 'Over goes the piano. {n} jumps the other way.'], none: 'The piano tips. "Got it!" everybody shouts. Nobody\'s got it.' },
      ] },
      { name: 'Across the square', map: 'square', path: [[13, 17], [14, 17], [14, 12], [1, 12]], text: 'In the square, Posy and Bess have got their bean bag going, right where the piano needs to go. They\'re on thirty-eight kicks in a row.', tasks: [
        { stat: 'pro', dc: 5, label: 'Kick the bean bag back', doing: 'Watching the bean bag', pass: ['The bean bag comes flying at the piano, and you kick it back over the top. "Thirty-nine!" yells Posy.', '{n} kicks the bean bag clean over the piano and back to Posy. "Thirty-nine!" she shouts. "That counts! Bess, that counts!"'], fail: ['You kick the bean bag straight into the piano, and Bess has to roll up her sleeve and fish it out.', '{n}\'s kick lands the bean bag inside the piano. Bess reaches in up to the shoulder to get it back.'], none: 'Plink! The bean bag hits a high note on the piano, and Posy counts it.' },
        { stat: 'cha', dc: 5, label: 'Shout for room', doing: 'Shouting', pass: ['"Piano!" you shout, and the whole square scrambles out of the way.', '{n} bellows "Piano!" and everybody in the square jumps clear.'], fail: ['"Piano!" you shout, and everybody comes over to see the piano.', '{n} shouts "Piano!" and a crowd gathers round to have a look at it.'], none: 'Nobody shouts, and a man with his nose in a flyer walks smack into the piano.' },
        { stat: 'con', dc: 6, label: 'Keep it moving', doing: 'Pushing on', pass: ['You keep it rolling. If it stopped, you\'d have a terrible job getting it started again.', '{n} won\'t let the piano stop, because it\'d be murder to get going again.'], fail: ['You stop for a breather. The piano doesn\'t.', '{n} stops for a rest. The piano rolls on without them.'], none: 'Everybody slows down, and the piano has a nice sit-down in the middle of the road.' },
      ] },
      { name: 'Over the bridge', map: 'quad', path: [[45, 29], [36, 29]], text: 'The only way over the river is through a stone train car, and it\'s barely wider than the piano.', tasks: [
        { stat: 'int', dc: 6, label: 'Work out which way up it goes', doing: 'Working it out', pass: ['You\'ve got it: lay the piano on its back and it\'ll slide through.', '{n} works it out. On its back, the piano will fit.'], fail: ['Upside down, you decide. It does fit, but something inside goes twang, and it groans all the way through.', '{n} says it\'ll go through upside down. It does, and it complains the whole way.'], none: 'Nobody\'s worked out which way up it goes, so the piano tries all of them on the way through.' },
        { stat: 'con', dc: 6, label: 'Lift it over the step', doing: 'Lifting', pass: ['You heave it over the step, and let out a honk like a goose.', '{n} heaves it over the step, honking like a goose.'], fail: ['You lift it very nearly high enough.', '{n} lifts the piano almost as high as the step.'], none: 'With nobody lifting, the piano trips on the step and lands flat on its face.' },
        { stat: 'ins', dc: 5, label: 'Let go at the right moment', doing: 'Waiting to let go', pass: ['Now! You let go, and the piano glides out of the train car and on to the river bank all by itself.', '{n} picks the perfect moment to let go, and the piano slides out on to the river bank without another push.'], fail: ['You let go just before everybody else does.', '{n} lets go a moment before the rest of you.'], none: 'You all hang on, waiting for somebody else to go first. Then you all let go at once.' },
      ] },
      { name: 'Across the College lawns', map: 'quad', path: [[36, 29], [22, 29], [22, 15], [5, 15]], text: 'Then come the College lawns, with signs all over them. When this grass gets annoyed, it gets up.', tasks: [
        { stat: 'wis', dc: 5, label: 'Read the signs', doing: 'Reading the signs', pass: ['You read every last sign. One of them says "NOT TODAY", so you all go round that lawn.', '{n} reads all the signs, finds one that says "NOT TODAY", and steers you well clear of that lawn.'], fail: ['"KEEP OFF", you read, standing on the grass it\'s talking about.', '{n} reads out "KEEP OFF" from the middle of the lawn.'], none: 'Nobody reads the signs, and the piano breaks three separate rules on its way across the grass.' },
        { stat: 'pro', dc: 6, label: 'Go fast, before the grass notices', doing: 'Going fast', pass: ['You tear across, and all the grass gets hold of is one shoelace.', '{n} is too quick for the grass, which only manages to grab a shoelace.'], fail: ['You run for it, but the grass is already awake.', 'The grass is wide awake before {n} has even started running.'], none: 'Nobody hurries, and the grass has time to grow up through the pedals.' },
        { stat: 'int', dc: 5, label: 'Find a way round', doing: 'Finding a way round', pass: ['You find a gravel path, and it goes where you want it to, which is rare for a path at the College.', '{n} finds a gravel path that leads right where you\'re going. Paths at the College hardly ever do.'], fail: ['You find a way round, and round, and back to the spire you started from.', '{n} leads you all in a big circle, back to the spire you started from.'], none: 'Nobody looks for a way round, so the piano goes straight through a flower bed.' },
      ] },
      { name: 'The mess hall door', map: 'hall', path: [[3, 7], [3, 4], [19, 4], [19, 2]], text: 'Last of all, the mess hall door. It\'s very old and very proud of how wide it is, and the piano is two fingers wider.', tasks: [
        { stat: 'int', dc: 6, label: 'Measure it again', doing: 'Measuring', pass: ['You measure it again. If you tilt it a bit, it\'s only one finger too wide.', '{n} measures it again with a bit of a tilt, and now the piano\'s only one finger too wide.'], fail: ['You measure it again, carefully. Now it\'s three fingers too wide.', '{n} measures again, and now the piano\'s three fingers too wide.'], none: 'Nobody measures, so the piano finds out how wide it is by getting jammed in the door frame.' },
        { stat: 'con', dc: 6, label: 'Push', doing: 'Pushing', pass: ['You put your shoulder to it, and in it goes, like a cork into a bottle.', '{n} shoves, and it squeezes in like a cork into a bottle.'], fail: ['You push the piano. The piano pushes back.', '{n} pushes, and the piano pushes back.'], none: 'Nobody pushes, and the piano sits wedged in the doorway until somebody in the mess hall hauls it through.' },
        { stat: 'cha', dc: 6, lie: true, label: 'Tell the door that it\'s wider than it thinks', doing: 'Talking to the door', pass: ['You tell the door everybody\'s talking about how wide it is. The door swells with pride, and gets a bit wider.', '"Everybody talks about how wide you are," {n} tells the door. The door is so flattered that it widens a little.'], fail: ['"You\'re very wide," you tell the door. It doesn\'t take it the way you meant it.', '{n} tells the door it\'s very wide, and the door is deeply offended.'], none: 'Nobody says a word to the door, so it sulks, and doesn\'t help.' },
      ] },
    ],
    says: {
      idle: 'Choosing', first: 'One, two, three, and up she comes. How do you want to tackle the first stretch?',
      left: (n) => `Keys working: ${n} of 88`, chosen: (t) => `Your pick: ${t}`,
      lost: (n) => (n > 1 ? `${NUMS[n]} keys ping off.` : n ? 'One key pings off.' : 'There are no keys left to lose.'),
      gone: ['You let go of the piano and drop out.', '{n} lets go of the piano and drops out.'], helped: ['You lend {o} a hand.', '{n} lends {o} a hand.'],
    },
    // The one song that Minnie teaches, in steps up from the first note. null is a rest. It was written for this.
    song: [0, 4, 7, 4, 9, 7, 4, null, 2, 5, 9, 5, 7, 4, 0, null, 0, 4, 7, 12, 11, 9, 7, null, 5, 4, 2, 7, 0, null, 0, 0],
  };

  // The Feast Week table on Bill's block. table.js has the rules. The week is canon: "a village fed itself and its neighbours out
  // of whatever surplus a good season left, with no accounting kept". The plate, and everybody at the table, are the game's.
  // {n} did it, {f} is the food, {h} is how high the plate was, and {w} is who it went to. The first of two is when it was you.
  const feast = {
    made: true,
    title: 'The plate', start: 'Take turns: add something to the plate, then pass it along. Once it\'s ten inches tall, you can send it to a neighbour who couldn\'t come.',
    // In the order of FOODS in table.js, which says how high each one is and which die it takes. `col` is how it's drawn: light, and dark.
    foods: [null,
      { name: 'a bread roll', col: ['#f0b868', '#b8703c'] }, { name: 'a boiled egg', col: ['#fffaf0', '#d8c8c0'] }, { name: 'a candied cherry', col: ['#ff6a7a', '#b0304a'] },
      { name: 'a pork chop', col: ['#e8a088', '#a85a48'] }, { name: 'a string of sausages', col: ['#c8643e', '#7a3428'] }, { name: 'a jelly', col: ['#8fe0a0', '#3f9a6a'] }, { name: 'a slice of pie', col: ['#f0c878', '#a86a38'] },
      { name: 'a whole cabbage', col: ['#b8dc88', '#5f9a4a'] }, { name: 'a wheel of cheese', col: ['#ffd95e', '#c8902e'] }, { name: 'a roast squash', col: ['#f0a048', '#b05a28'] }, { name: 'a cake', col: ['#ffc2dc', '#c94a8c'] }, { name: 'a ham', col: ['#f09aa0', '#a84a58'] },
    ],
    how: { pro: 'Set it down with a steady hand', con: 'Hold up the whole plate while you add it', int: 'Find the angle where it balances', wis: 'Wait for the wobbling to stop', cha: 'Talk somebody into holding it steady', ins: 'Feel for when to let go' },
    to: ['the night shift at the depot', 'a couple with a new baby', 'an old man who says he isn\'t hungry', 'a woman with a bad foot', 'the house with the blue curtains', 'somebody who\'s not speaking to half this table', 'a family who only moved in today', 'the house where nobody answers the door, but the plates always come back washed'],
    says: {
      put: ['You add {f} to the pile.', '{n} adds {f} to the pile.'], ate: ['You pinch {f} off the top and eat it.', '{n} pinches {f} off the top and eats it.'],
      sent: ['You send the plate off, all {h} of it, to {w}.', '{n} sends the plate off, all {h} of it, to {w}.'],
      fell: ['You add one thing too many. The pile leans, and {h} of dinner slides across the table.', '{n} adds one thing too many. The pile leans, and {h} of dinner slides across the table.'],
      pass: ['You run out of time, and the plate moves along.', '{n} runs out of time, and the plate moves along.'],
      then: 'Next, a neighbour adds {f}.', nibble: 'A neighbour leans in and eats {f} off the top.', fresh: 'Somebody fetches a clean plate and starts it off with {f}.',
      cheers: 'Everybody happens to lift their drink at the same moment, and the whole table roars.',
      sits: '{n} sits down.', leaves: '{n} heads off.',
    },
    // The neighbours, in the order they come. The first two can't stand each other.
    folk: [
      { size: 's', skin: '#f0c9a8', hair: '#8d8a9a', top: '#6a5a8c', legs: '#3f3650', beard: '#c9c4d0', cut: 'bald' }, { size: 's', skin: '#d99e78', hair: '#c9c4d0', top: '#a8455a', legs: '#4a3448', cut: 'bun' },
      { size: 's', skin: '#8a5a3c', hair: '#231a22', top: '#d8a04a', legs: '#4a3a30', hat: 'cap', hatCol: '#5f8a80' }, { size: 's', skin: '#f1c6a4', hair: '#c86a3a', top: '#5fa08a', legs: '#3a4a52', cut: 'long' },
      { size: 's', skin: '#5a3328', hair: '#2b1c22', top: '#e07a9a', legs: '#6a3a5a', cut: 'tuft' }, { size: 's', skin: '#e8b896', hair: '#e0b050', top: '#4f7fa8', legs: '#33405c', hat: 'straw', hatCol: '#e8cc78' },
      { size: 's', skin: '#a8714e', hair: '#4a2a3c', top: '#8fae5a', legs: '#4c5a3a', apron: true, cut: 'bun' }, { size: 's', skin: '#f0d0b8', hair: '#5a4a6a', top: '#c8643e', legs: '#5a3428', beard: '#5a4a6a', cut: 'swept' },
    ],
    // What they say, in passing. Two lines together are one neighbour and then another. `salt` is for the first two.
    salt: [['Pass the salt, please.', 'I passed you the salt last year.'], ['I\'m only sitting with you because it\'s Feast Week.', 'I\'m only sitting with you because it was the last seat.'], ['You\'ve got gravy on your sleeve.', 'I know I have. I put it there.'], ['Ooh, that\'s good soup.', 'I made that. Say it again, louder.']],
    talk: [['Is anybody writing this down?'], ['In Feast Week? Nobody writes anything down. It\'d spoil it.'], ['My chair\'s a bucket. It\'s a good bucket.'], ['Has anyone seen a cabbage? I came with a cabbage.', 'Ah. I think I\'m eating it.'],
      ['My nan sat at this very table. It was a different table.'], ['Eat up, the lot of you! Any leftovers and we\'ll have to do this again tomorrow.', 'We\'re doing it again tomorrow anyway.'], ['Once it\'s that high, don\'t breathe near it. Breathe over there.'], ['Never start with a jelly. That\'s what did for the last plate.'],
      ['Who\'s that down at the far end?', 'No idea. I gave them some pie.'], ['I only came out to shut my door.'], ['Three dinners and I\'m flagging. I don\'t know what\'s wrong with me.'], ['Come on, there\'s room! Everybody shove up and breathe in.'],
      ['Why\'s there a candle in the cheese?', 'It\'s a nice candle, though.'], ['Bill\'s sent another ham over. Nobody even asked him.', 'You never have to, with Bill.']],
    loud: [['Everybody sing! Whatever bit you know!', 'I only know the middle!'], ['I can hear you lot from my kitchen! And I\'m not even in it!'], ['Send that plate down here! We\'re wasting away!'], ['Who taught you to dance sitting down?', 'Nobody! Can\'t you tell?'], ['Best feast since the last one!']],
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
    'პ': { g: 'cavefloor', or: 'yard', o: 'trestle', os: 'readtable', solid: true, use: 'trestle', alt: [{ when: (S) => S.quests.rope >= 6 && !digOpen(S) && Math.floor(S.clock / 24) > S.flags.ropeDay, g: 'cavefloor', or: 'yard', o: 'trestlebare', os: 'readtable', solid: true, use: 'trestle' }] }, 'ჟ': { g: 'cavefloor', or: 'yard', solid: true, use: 'trestle' }, 'რ': { g: 'cavefloor', or: 'yard', o: 'spoil', os: 'crate', solid: true, use: 'spoil' },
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
    'Ꭿ': { g: 'grass', alt: [{ when: (S) => S.flags.whoClimbs === 'up', g: 'grass', o: 'oldchair', os: 'stool', flat: true, solid: true, use: 'granschair' }] }, 'Ꮿ': { g: 'sewerfloor', or: 'labfloor', alt: [{ when: (S) => S.flags.whoClimbs === 'down', g: 'sewerfloor', or: 'labfloor', o: 'oldchair', os: 'stool', flat: true, solid: true, use: 'granschair' }] }, // Osk's gran's chair, wherever it is now
    'Ꮾ': { g: 'rlstreet', or: 'cobble2', o: 'sitstone', os: 'stool', solid: true, use: 'gueststone' },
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
      .put(26, 11, 'Ꮂ').put(8, 7, 'Ꮁ').put(11, 22, 'Ꮃ').put(3, 14, 'Ꭿ')
      .done(),
    enter: [{ if: (S) => S.flags.started && !S.flags.hailed && !S.quests.roaddown, then: [() => hail] }],
    warps: {
      '6,0': { to: 'road', x: 42, y: 12, dir: 2, travel: 'You walk out along the Hamlet road.' },
      '7,0': { to: 'road', x: 42, y: 13, dir: 2, travel: 'You walk out along the Hamlet road.' },
      '0,12': { to: 'quad', x: 44, y: 29, dir: 2, travel: 'You drop down into the stone train car, stroll from one end to the other over the river, and scramble out on the far side. It makes a cracking good bridge.' },
      '20,0': { to: 'station', x: 21, y: 21, dir: 3, travel: 'You wander up Station Road to the north end of town, where the Train Station is.' },
      '21,0': { to: 'station', x: 22, y: 21, dir: 3, travel: 'You wander up Station Road to the north end of town, where the Train Station is.' },
      '35,12': { to: 'lastfarm', x: 1, y: 9, dir: 1, travel: 'You follow the Forest road out of the City, past field after field, until there\'s only one farm left.' },
      '35,13': { to: 'lastfarm', x: 1, y: 10, dir: 1, travel: 'You follow the Forest road out of the City, past field after field, until there\'s only one farm left.' },
      '15,6': { to: 'drum', x: 7, y: 8, dir: 3 },
      '25,6': { to: 'store', x: 5, y: 6, dir: 3 },
      '18,21': { to: 'ellis', x: 5, y: 6, dir: 3 },
      // "The bricks are a road, not a wall, and anyone may walk it."
      ...Object.fromEntries([13, 14].map((x) => [`${x},27`, { to: 'well', x: x + 3, y: 1, dir: 0, travel: 'You step across the red bricks.' }])),
    },
    signs: {
      '12,17': { say: 'MILLBANK STREET. It\'s outside the Red Line, on the wrong side of the red brick for a Millbank, but somebody still keeps the sign polished.', learn: ['millbank'], src: 'Lore/Factions.md#the-millbanks' },
      '22,21': { say: 'ELLIS. SPECTACLES. Under that, smaller: NEAR, FAR, AND BOTH. Under that, so tiny you have to squint: YOU SHOULD COME IN.', mark: ['ellis'], made: true },
      '13,7': 'THE BATTERED DRUM. Formerly the Broken Drum. Formerly the Mended Drum.',
      '27,7': 'GENERAL STORE. A bit of everything.',
      '22,7': { say: 'STATION ROAD. Vegetables keep left.', mark: ['station'] },
      '5,5': { say: 'HAMLET. North-west, a long day\'s walk. Well past the squirrel tree.', mark: ['hamlet', 'squirreltree'] },
      '29,11': { say: 'THE FOREST ROAD. The last farm, most of a day\'s walk. The Sharp Forest, a great deal further.', mark: ['lastfarm', 'sharp'] },
      '4,11': { say: 'BRIDGE STREET. The Castle. The College of Mages.', mark: ['castle', 'college'] },
    },
    bumps: {
      redline: { say: 'The Red Line. It\'s only a road, laid in red brick, and anybody can walk along it, or straight over it.', mark: ['redline'] },
      bridge: { say: 'Bridge Street runs down to the river and stops dead. Somebody blew up the bridge, and nobody\'s mended it.', mark: ['bridge'], src: 'Sessions/Session Six.md' },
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
      '0,2': { to: 'hamlet', x: 28, y: 8, dir: 2, travel: 'You walk until the sun goes down.' },
      '0,3': { to: 'hamlet', x: 28, y: 9, dir: 2, travel: 'You walk until the sun goes down.' },
    },
    signs: {
      '32,11': 'HAMLET, north-west. The City is behind you.',
      '13,4': 'HAMLET. POPULATION UNDER 100. TAKE CARE ON THE BRIDGE.',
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
      { who: '', say: 'A lute plays somewhere in the mist, all wrong, like a bad copy of the real tune.', src: 'Sessions/Session Zero.md' },
      { who: '', say: 'Nobody else so much as looks up.', src: 'Sessions/Session Zero.md' },
      { do: (S) => { S.flags.heardLute = true; } },
    ] }],
    warps: {
      '29,8': { to: 'road', x: 1, y: 2, dir: 1, travel: 'You walk the long road back.' },
      '29,9': { to: 'road', x: 1, y: 3, dir: 1, travel: 'You walk the long road back.' },
      '11,6': { to: 'barley', x: 7, y: 8, dir: 3 },
    },
    signs: {
      '20,7': 'STORE. LETTERS POSTED. Below, by hand: CLOSED. KNOCK HARD. IF IT\'S ABOUT THE SQUASH, DON\'T.', '12,7': 'THE TAVERN. M. Barley, keep.', '2,10': (S) => (S.flags.sealEnd === 'use' ? 'HAMLET, A TOWN. It\'s been stamped, in red wax, in all four corners.' : 'END OF HAMLET. END OF ROAD, TOO.') },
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
      '33,9': { to: 'lake', x: 1, y: 12, dir: 1, travel: 'You walk on east for a few hours, until you come to the lake.' },
      '33,10': { to: 'lake', x: 1, y: 13, dir: 1, travel: 'You walk on east for a few hours, until you come to the lake.' },
    },
    signs: { '3,8': 'THE LAST FARM. NO SALESMEN. NO ARMY RECRUITERS. NO GEESE.', '30,8': { say: 'THIS WAY TO THE LAKE. TAKE CARE IF YOU GO ANY FURTHER.', mark: ['lake'] } },
    bumps: { locked: 'You try the door. It\'s barred, and from the scrape when you push, somebody\'s shoved a dresser up against it too.' },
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
      '11,10': { say: 'WEST LINE. CABBAGES IN. EMPTY CARS OUT.', mark: ['weststop'] },
      '38,10': { say: 'NORTH LINE. ONIONS IN. EMPTY CARS OUT.', mark: ['northstop'] },
      '25,10': { say: 'EAST LINE. SQUASH IN. EMPTY CARS OUT. SIXTH STOP FOR THE CANDY FOREST. KINDLY SCRAPE YOUR SHOES BEFORE YOU COME BACK.', mark: ['candywood'] },
      '6,5': { say: 'TRAIN TO SEASIDE. PASSENGERS ONLY. TICKETS MUST BE SHOWN. HATS MUST BE HELD.', mark: ['seaside'] },
      '36,13': 'UNDELIVERED LETTERS. DO NOT ADD TO THEM.',
      '13,16': 'SEVEN LINES! ONE STATION! Under it, in pencil: "Why?" Under that, in ink: "Efficiency."',
    },
    enter: [{ do: (S) => { if (S.flags.netEnd && S.flags.wrenUp) S.flags.wrenBack = true; } }, { if: (S) => !S.flags.sawStation, then: [
      { do: (S) => { S.flags.sawStation = true; } },
      { who: '', say: 'The smell of cabbage meets you at the door and follows you in, under a great high ceiling, across an acre of polished stone.', made: true },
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
      '0,13': { to: 'hamlet', x: 27, y: 9, dir: 2, travel: 'You set off across the fields to Hamlet. The road gives up after the first one, and from there on you\'re wading through cabbages.' },
      '0,14': { to: 'hamlet', x: 27, y: 9, dir: 2, travel: 'You set off across the fields to Hamlet. The road gives up after the first one, and from there on you\'re wading through cabbages.' },
      '33,13': { to: 'square', x: 6, y: 1, dir: 0, travel: 'You trudge the whole long way back to the City.' },
      '33,14': { to: 'square', x: 7, y: 1, dir: 0, travel: 'You trudge the whole long way back to the City.' },
    },
    signs: {
      '13,5': (S) => (S.flags.foldIs ? `${S.flags.foldIs === 'fold' ? 'MILLER FOLD' : 'HERE'}, says the sign, in letters so big that the last one's gone round the side.` : 'The sign says LAST STOP. The space for the village\'s name is blank, but it\'s been lovingly dusted.'),
      '16,15': { say: 'HAMLET, over the fields. NO WAY THROUGH TO THE NORTH LINE.', mark: ['hamlet'] },
    },
    bumps: { locked: 'Locked. Everybody\'s out in the far fields, cutting cabbages.' },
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
      '0,7': { to: 'hamlet', x: 27, y: 8, dir: 2, travel: 'You set off across the fields to Hamlet. The road peters out after the first one, but the smell of onions keeps you company until noon.' },
      '0,8': { to: 'hamlet', x: 27, y: 9, dir: 2, travel: 'You set off across the fields to Hamlet. The road peters out after the first one, but the smell of onions keeps you company until noon.' },
      '33,7': { to: 'square', x: 6, y: 1, dir: 0, travel: 'You trudge the whole long way back to the City.' },
      '33,8': { to: 'square', x: 7, y: 1, dir: 0, travel: 'You trudge the whole long way back to the City.' },
    },
    signs: {
      '11,15': (S) => ({ the: 'FOURTH STOP. Underneath, it used to say THE. Now it says THE TALLYTHORPE.', plain: 'TALLYTHORPE. Somebody\'s crossed out the THE that was there before, and then drawn a little flower round it to say sorry.' }[S.flags.thorpeIs] || 'FOURTH STOP. Underneath, one of the villagers started scratching in a name, and got as far as THE.'),
      '15,9': { say: 'HAMLET, over the fields. NO WAY THROUGH TO THE WEST LINE.', mark: ['hamlet'] },
    },
    bumps: { locked: 'Nobody\'s home. The note pinned to the door says OUT PICKING ONIONS, FAR FIELD.' },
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
    warps: Object.fromEntries([18, 19].map((x) => [`${x},0`, { to: 'station', x: 28, y: 9, dir: 0, rail: true, travel: 'You walk up the lane to the sixth stop on the East Line, and ride back to the City on top of a load of squash.' }])),
    signs: { '20,4': 'CANDY FOREST. THESE ARE WORKING TREES. DO NOT LICK THEM. IF YOU ARE GOING TO LICK ONE, TELL SOMEBODY FIRST. YOU WILL STICK.' },
    bumps: { locked: 'You try the door. It\'s not locked, only glued shut with toffee.' },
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
      '27,13': 'THE BEACH. OPEN ALL YEAR. SEA NOT INCLUDED.',
      '18,18': 'SEASIDE. Scratched underneath with a key: ALL RIGHT, IT IS NICE.',
      '8,10': 'HARBOUR RULES. 1: MIND THE EDGE OF THE QUAY. There\'s no 2. The man painting the sign had stepped back to admire 1.',
    },
    bumps: { locked: 'Locked, and nobody\'s home. The whole town\'s down on the quay.', coast: 'The coast road only loops round the farms above the town and brings you back again. It\'s too far to walk to the City. You\'ll have to go by rail.' },
    enter: [{ if: (S) => !S.flags.netEnd && !S.flags.sawSea, then: [{ do: (S) => { S.flags.sawSea = true; } }, { who: '', say: 'A rope\'s been tied to the end of the railway line. It crosses the road, runs down the quay and dives into the sea, stretched tight, and something in the water is pulling on it.', made: true }] }],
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
      ...Object.fromEntries([16, 17].map((x) => [`${x},0`, { to: 'square', x: x - 3, y: 26, dir: 3, travel: 'Back along the red brick road' }])),
      '8,0': { to: 'manor', x: 14, y: 15, dir: 3 },
      '17,23': { to: 'oldest', x: 16, y: 1, dir: 0 }, '18,23': { to: 'oldest', x: 17, y: 1, dir: 0 },
      '35,10': { to: 'block', x: 1, y: 7, dir: 1 }, '35,11': { to: 'block', x: 1, y: 8, dir: 1 }, '35,12': { to: 'block', x: 1, y: 8, dir: 1 },
    },
    enter: [
      { if: (S) => !S.flags.sawRedline, then: [
        { who: '', say: 'The smell gets to you first: a whole street\'s worth of sugar, just on the turn.', src: 'Lore/Places/The Red Line.md' },
        { who: '', say: 'Then somebody you\'ve never met is waving you over to a table. It\'s Feast Week, and every house here has thrown its doors open to everybody.', src: 'Lore/Factions.md#feast-week', learn: ['feast', 'candy'] },
        { do: (S) => { S.flags.sawRedline = true; } },
      ] },
      { survey: 'well' },
      { if: (S) => S.flags.mapEnd === 'library' && !S.flags.sawPosters, then: [
        { who: '', say: 'Your map\'s been pasted up on every wall, and people have been at it with pencils. One of them\'s written HELLO. Another\'s fixed a street you got wrong.', made: true },
        { do: (S) => { S.flags.sawPosters = true; } },
      ] },
    ],
    doors: { '12,4': 'pickles', '28,4': 'grudge', '13,20': 'missed' },
    signs: { '15,6': 'WELCOME TO MUNCHKINLAND. One person has painted out MUNCHKINLAND, and another has painted it back in.', '9,6': { say: 'MILLBANK MANOR. And underneath, in small, neat handwriting: Kindly wipe your feet.', mark: ['manor'], made: true },
      '21,16': { say: 'THE OLDEST STREET. A resident has added: ALSO THE QUIETEST. KEEP IT THAT WAY.', mark: ['oldest'], made: true },
      '33,9': { say: 'B. BUTCHERSON, HIGH CLASS BUTCHER, THIS WAY. FEAST WEEK: IT\'S ALL FREE. LEAVE YOUR MONEY AT HOME.', mark: ['bills'] } },
    bumps: { locked: 'You knock, and nobody answers. You try the handle, but the door\'s been painted shut, years ago by the look of it.' },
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
    signs: { '3,6': { say: 'THE WELL. MIND THE STEP. THERE IS NO STEP. MIND IT ANYWAY.', mark: ['well'], old: 'bills' }, '17,21': { say: 'THE DEPOT. NO CUTTING THROUGH.', mark: ['depot'] }, '10,6': 'FEAST WEEK! TAKE WHAT YOU NEED. THEN TAKE A BIT MORE.' },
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
      .put(9, 10, 'Ꮔ').put(10, 10, 'Ꮕ').put(22, 10, 'Ꮔ').put(23, 10, 'Ꮕ').put(14, 7, 'Ꮾ')
      .done(),
    warps: {
      '16,0': { to: 'well', x: 17, y: 22, dir: 3 }, '17,0': { to: 'well', x: 18, y: 22, dir: 3 },
      '16,6': { to: 'parlour', x: 7, y: 8, dir: 3 }, '28,6': { to: 'library', x: 7, y: 8, dir: 3 },
    },
    enter: [{ survey: 'oldest' }],
    signs: { '26,7': 'BOOKS MENDED (The paint on MENDED is a good deal fresher than the paint on BOOKS.)' },
    bumps: { locked: 'Locked. You stand in the dip that centuries of feet have worn in the step, and nobody comes.' },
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
    bumps: { locked: 'Locked. There wasn\'t a fingerprint on that door until you touched it, and you feel sure somebody inside knows.' },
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
    bumps: { locked: 'Nobody answers. The door\'s so full of holes that you can have a good look in anyway.' },
  };

  // Session Two: "Pudge and Munge built the surrounding crates into a staircase". That it is still standing is made up. What was in
  // the crates is the table's, so there is nothing in here but the staircase.
  maps.warehouse = {
    name: 'A warehouse', sub: 'Mostly holes', place: ['redline', 'depot'], music: 'depot', amb: 'depot',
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
    bumps: { coast: { say: 'The road runs on to the Sharp Forest, but that bit of the game isn\'t finished, so you can\'t go on yet.', mark: ['sharp'] } },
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
      '47,29': { to: 'square', x: 2, y: 12, dir: 1, travel: 'Back over the river to town...' },
      '47,30': { to: 'square', x: 2, y: 12, dir: 1, travel: 'Back over the river to town...' },
      '5,13': { to: 'hall', x: 3, y: 7, dir: 3 }, '14,6': { to: 'arena', x: 12, y: 13, dir: 3 },
      '30,6': { to: 'clinic', x: 6, y: 8, dir: 3 }, '14,23': { to: 'labs', x: 9, y: 10, dir: 3 }, '30,23': { to: 'divination', x: 11, y: 10, dir: 3 }, '38,13': { to: 'abjuration', x: 11, y: 11, dir: 3 },
      ...Object.fromEntries([21, 22, 23].map((x) => [`${x},33`, { to: 'tanners', x: 34, y: 10, dir: 2, travel: 'You climb the hill...' }])),
    },
    signs: {
      '12,7': 'CONJURATION. THERE ARE TWO MORE DOORS BEHIND THIS ONE. PLEASE CLOSE ALL THREE.',
      '32,7': 'RESTORATION. MINOR INJURIES, GROUND FLOOR. SURGERY, UPSTAIRS. WE DO NOT TREAT KARMA.',
      '40,14': 'ABJURATION. COME IN, AND CLOSE THE DOOR AFTER YOU. The doorstep\'s warm under your boots, and you feel a good deal safer standing on it.',
      '3,14': 'EVOCATION AND THE LONG HALL. READING ROOM, MESS HALL, ALL PAPERWORK. IF YOU ARE ON FIRE, PLEASE KNOCK FIRST.',
      '34,28': 'PLEASE KEEP OFF THE GRASS. WE ASK NICELY. THE GRASS WON\'T.', '29,13': 'NOT TODAY.', '37,31': 'LAWN ASLEEP. PLEASE WALK ROUND.',
      '12,24': 'TRANSMUTATION. WE HELPED BUILD THE TRAIN LINES! The rest keeps changing into slightly different lettering while you\'re reading it.',
      '32,24': 'DIVINATION. On a card below: YES, WE KNOW YOU\'RE THERE. COME IN.',
      '25,32': { say: 'TO THE TANNERS, ON THE HILL. Underneath, by hand: AND THE CAVES, IF YOU MUST.', mark: ['tanners', 'caves'] },
      '20,27': { say: 'COLLEGE OF MAGES. PUBLIC READING ROOM IN THE LONG HALL: USE THE EVOCATION DOOR, ON THE LEFT. PLEASE KEEP OFF THE NEW STONE IN THE LAWN.', mark: ['college'] },
      '12,28': { say: 'ROAD CLOSED. CASTLE STRAIGHT AHEAD. NO WAY THROUGH, OWING TO CRATER.', mark: ['castle'], src: 'Lore/The College of Mages.md' },
    },
    enter: [{ if: (S) => !S.flags.sawQuad, then: [
      { do: (S) => { S.flags.sawQuad = true; } },
      { who: '', say: 'Over the river the town square\'s still going, faint now. It\'s so quiet up here that you finally notice what a racket it was.' },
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
      '20,1': { to: 'mess', x: 9, y: 9, dir: 3 }, '26,1': { to: 'tuberoom', x: 8, y: 7, dir: 3, travel: 'Down one flight of stairs, and mind your head...' },
    },
    signs: {
      '8,1': { say: 'READING ROOM. OPEN TO THE PUBLIC. Underneath, in pencil: HAS ANYBODY TOLD THE PUBLIC?' },
      '14,1': 'PROCUREMENT. IF YOU WANT IT, ONE FORM. IF YOU NEED IT, TWO FORMS.',
      '21,1': 'MESS HALL. Somebody\'s pinned a blank card over the breakfast hours. Lift the corner and it says FROM EIGHT O\'CLOCK.',
      '27,1': 'STAIRS DOWN TO THE TUBE ROOM AND GROUNDSKEEPING. PLEASE USE THE STAIRS IF THE FLOATING STONES ARE BUSY. The floating stones aren\'t busy.',
    },
  };
  maps.reading = {
    name: 'The public reading room', sub: 'No browsing. Ask at the desk.',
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
    name: 'Procurement', sub: 'In triplicate',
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
    name: 'The mess hall', sub: 'Set for two hundred. Term\'s over.',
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
    warps: { '6,9': { to: 'quad', x: 30, y: 7, dir: 0 }, '7,9': { to: 'quad', x: 30, y: 7, dir: 0 }, '7,1': { to: 'study', x: 8, y: 11, dir: 3, travel: 'You climb the spire, round and round and round, to the Dean\'s study.' } },
    signs: { '8,1': { say: 'SURGERY: FIRST DOOR UP. THE DEAN: VERY TOP. PLEASE STOP ASKING THE DEAN TO TAKE THINGS OUT.', learn: ['dean'] } },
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
    warps: { '8,12': { to: 'clinic', x: 7, y: 2, dir: 0, travel: 'All those stairs again, down to the clinic.' }, '9,12': { to: 'clinic', x: 7, y: 2, dir: 0, travel: 'All those stairs again, down to the clinic.' } },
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
    warps: Object.fromEntries([10, 11].map((x) => [`${x},14`, { to: 'candywood', x: 34, y: 19, dir: 0, travel: 'The grey thins until you can see candy trees through it, and you wake up on the ground with moss on your face.' }])),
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
      { who: '', say: 'You go through one door, then a second, then a third, into a tower thirty feet across, and find yourself in a room the size of a parade ground. You go back out and check the tower. Thirty feet. You come in again. Parade ground.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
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
      '17,1': { say: 'ABJURATION LIBRARY, UP THE STAIRS. Pinned underneath is a card, lettered in very neat capitals: DAMP.' },
      '3,9': { say: 'MIND THE CONE. THE SUN GOD RA MELTED THIS HOLE IN THE FLOOR. IT IS THIRTY FEET ACROSS AT THE TOP AND IT IS UNDER THE RUG. PLEASE, PLEASE STOP ASKING HIM TO DO ANOTHER ONE.', src: 'Lore/The College of Mages.md' },
    },
    enter: [{ if: (S) => !S.flags.sawAbjuration, then: [
      { do: (S) => { S.flags.sawAbjuration = true; } },
      { who: '', say: 'Woodsmoke and tea. A fire crackles in front of a red velvet couch, and there are protective runes painted on nearly everything else. If the College were ever attacked, this is where everybody would run, and you can feel why.', src: 'Lore/The College of Mages.md' },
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
      { who: '', say: api.sees() ? 'Not one lamp is lit up here. You can see in the dark, though, and none of them\'s broken. The dust lies thick and smooth on the floorboards, and nobody\'s walked through it in a good while.' : 'You can\'t see your own hand up here. You can smell paper, shelves and shelves of old paper, and under that something earthy and leafy, like a wood in autumn.' },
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
    name: 'Divination', sub: 'They had you down for today', music: 'spells', amb: 'divination', place: ['college'],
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
      ...Object.fromEntries([7, 8, 9, 10, 11].map((y) => [`35,${y}`, { to: 'quad', x: 22, y: 32, dir: 3, travel: 'You stroll down the hill to the College.' }])),
      ...Object.fromEntries([7, 8, 9, 10, 11].map((y) => [`0,${y}`, { to: 'cliff', x: 17, y: 18, dir: 3, travel: 'You go round under the Castle wall, then down and down the steps to the caves.' }])),
    },
    signs: {
      '12,7': 'THE TANNERS. NO LEATHER HAS BEEN MADE HERE FOR TWO HUNDRED YEARS. KINDLY DO NOT SNIFF.',
      '2,12': { say: 'TO THE CAVES. 311 STEPS. Under that, somebody\'s scratched "319."', mark: ['caves'] },
    },
    bumps: { locked: 'The knocker\'s a brass hand. You shake it, good and loud, but nobody comes. The door\'s locked.' },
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
    warps: { '17,7': { to: 'dig', x: 13, y: 14, dir: 3 }, '16,19': { to: 'tanners', x: 1, y: 10, dir: 1, travel: 'You count the steps all the way back up. There are 319.' }, '17,19': { to: 'tanners', x: 1, y: 10, dir: 1, travel: 'You count the steps all the way back up. There are 319.' }, '18,19': { to: 'tanners', x: 1, y: 10, dir: 1, travel: 'You count the steps all the way back up. There are 319.' } },
    signs: { '13,10': { say: 'THE UKAVES. PROPERTY OF THE COLLEGE, AS FAR IN AS OUR ROPE GOES. THE COLLEGE IS NOT RESPONSIBLE FOR THE NAME.', mark: ['caves'], src: 'Lore/Places/The UKaves.md' } },
  };
  maps.dig = {
    name: 'The UKaves', sub: 'The College\'s dig', lightless: true, echo: 0.2, weather: false,
    place: ['caves'], music: null, amb: 'dig',
    rows: mk(28, 16, 'ა').fill(3, 4, 22, 9, 'ბ').fill(6, 3, 9, 1, 'ბ').fill(5, 13, 14, 1, 'ბ').fill(13, 13, 2, 3, 'ბ').fill(13, 0, 2, 4, 'ბ').fill(24, 4, 1, 3, 'ა').fill(3, 11, 2, 2, 'ა')
      .many('ნ', [[7, 4], [20, 4], [6, 11], [21, 11], [12, 7], [16, 13]]).put(7, 8, 'პ').put(8, 8, 'ჟ').put(18, 8, 'პ').put(19, 8, 'ჟ')
      .many('რ', [[4, 6], [23, 9], [10, 12]]).put(16, 4, 'ო').many('ს', [[3, 9], [22, 6], [17, 12], [24, 11]])
      .faces('გ').put(15, 4, 'Ꮨ').put(14, 4, 'Ꮩ').put(14, 3, 'Ꮪ').put(14, 2, 'Ꮪ').put(14, 1, 'Ꮪ').put(14, 0, 'Ꮪ').done(),
    warps: { '13,15': { to: 'cliff', x: 17, y: 8, dir: 0 }, '14,15': { to: 'cliff', x: 17, y: 8, dir: 0 }, '13,0': { to: 'tunnels', x: 23, y: 32, dir: 3 }, '14,0': { to: 'tunnels', x: 24, y: 32, dir: 3 } },
    enter: [(S) => (S.flags.lightOut ? [{ do: () => { S.flags.lightOut = false; } }, { who: '', say: 'Lamplight! You come blinking out of the tunnel, relight your own lamp off the nearest one, and stand there admiring a blank wall.', fx: 'match' }] : [])],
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
      .faces('ვ').many('ძ', [[10, 2], [22, 2], [29, 2]]).put(32, 19, 'Ꮬ').put(29, 20, 'Ꮿ').done(),
    warps: { '8,22': { to: 'tunnels', x: 44, y: 31, dir: 3, travel: 'You climb down the steps. They look more grown than built.' } },
    enter: [(S) => (S.flags.lightOut ? [{ do: () => { S.flags.lightOut = false; } }, { who: '', say: 'At the far end of the sewer, somebody\'s got a stove lit. You\'re so glad to see it that you could kiss it. You light your lamp from it instead.', fx: 'match' }] : [])],
  };

  const places = {
    tanners: { sheet: 'city', name: 'The Tanners', at: [-420, -330], go: { map: 'tanners', x: 33, y: 9, dir: 2 }, src: 'Lore/Places/The Tanners.md',
      text: 'Up on the hill, near the aristocrats. Don\'t sniff.', way: 'Cross the river to the College, then take the road that climbs the hill opposite the College arch.' },
    caves: { sheet: 'city', name: 'The cave mouth', at: 'The UKaves', go: { map: 'cliff', x: 17, y: 17, dir: 3 }, src: 'Lore/Places/The UKaves.md',
      text: 'At the bottom of the cliff, under the Castle. They go down a very long way, and that\'s all anybody will tell you.', way: 'Go through the Tanners and down the steps. There are 311 of them, or 319.' },
    city: { sheet: 'shire', name: 'New Squishnesta', at: 'New Squishnesta', go: { map: 'square', x: 15, y: 9, dir: 0 }, src: 'Lore/New Squishnesta.md',
      text: 'The City. Every railway line starts here.' },
    squirreltree: { sheet: 'shire', name: 'The squirrel tree', at: 'Squirrel Tree', go: { map: 'road', x: 22, y: 8, dir: 3 }, src: 'Lore/Places/The Squirrel Tree.md',
      text: 'You\'ll pass it on the long walk to Hamlet.', way: 'Take the road out of the top of the square.' },
    hamlet: { sheet: 'shire', name: 'Hamlet', at: 'Hamlet', go: { map: 'hamlet', x: 24, y: 9, dir: 2 }, src: 'Lore/Places/Hamlet.md',
      text: 'Fewer than a hundred people live here, under a shimmering mist.', way: 'Take the road out of the top of the square, and keep walking when you\'ve passed the squirrel tree.' },
    // "Under a day" from the City, and "a few hours" short of the lake, on the road to the Forest (Lore/Map Data.md). The exact spot is made up.
    lastfarm: { sheet: 'shire', name: 'The last farm', at: [28000, -12110], go: { map: 'lastfarm', x: 3, y: 9, dir: 1 }, src: 'Sessions/Session Eleven.md',
      text: 'There aren\'t any more farms after this one.', way: 'Take the Forest road from the east side of the square. You\'ll be walking for most of the day.' },
    lake: { sheet: 'shire', name: 'The goose lake', at: 'Giant Geese', go: { map: 'lake', x: 3, y: 12, dir: 1 }, src: 'Sessions/Session Eleven.md',
      text: 'Giant geese nest by the water.', way: 'It\'s a few hours past the last farm.' },
    // Session Eleven gives "at camp", on the road past the lake. The exact spot is made up.
    camp: { sheet: 'shire', name: 'The party\'s camp', at: [43310, -18225], go: { map: 'camp', x: 2, y: 12, dir: 1 }, src: 'Sessions/Session Eleven.md',
      text: 'A campfire by the road, with two horses and a goose beside it.', way: 'Follow the road on past the goose lake.' },
    // `far`: how many kilometres off it is, for somewhere that is not on the sheet. The mark is where the way there leaves it.
    sharp: { sheet: 'shire', name: 'To the Sharp Forest', at: [50300, -21050], far: 4300, src: 'Lore/Map Data.md',
      text: 'A long way off. The road crosses the plains, then scrub, then woods, and then it climbs into the mountains.', way: 'That part of the game isn\'t finished yet.' },
    // `rail`: hours by train. Nobody walks to a place that has it, there or back (Ash, 23 December). `line` is how you get there and back from the
    // map: the same train, fare and trolley that you find at the platforms. Without `leaves`, you go through the night.
    seaside: { sheet: 'shire', name: 'Seaside', at: [-31000, 32150], far: 320, rail: 9, go: { map: 'seaside', x: 15, y: 19, dir: 3 }, src: 'Sessions/Session Five.md',
      text: 'There\'s a beach. Most people have to save up for the train.', way: 'Catch the Seaside train. It doesn\'t always run, so ask at the Station.',
      line: (S) => (S.flags.netEnd ? { name: 'train', fare: 200, leaves: [7, 9], late: 'You\'ve missed today\'s train. You curl up on the platform and catch the morning one.', out: 'The train takes all day, and you spend it watching the fields roll past the window.', home: 'You ride the line all the way back to the City.' }
        : { name: 'trolley', out: 'You climb onto Wren\'s trolley and pump the handle all night and most of the next day, until your arms are like string and you can smell the sea.', home: 'You pump Wren\'s trolley all night and most of the next day, back to the City. You\'d hoped it might be shorter in this direction.' }) },
    // The Cartographer has three candy forests, all guesses. This is the edge of the one the East Line goes by.
    candywood: { sheet: 'shire', name: 'The candy forest', at: [20300, 2400], go: { map: 'candywood', x: 18, y: 2, dir: 0 }, src: 'Lore/Places/Squishnestashire.md',
      text: 'You smell it before you see it.', way: 'At the Train Station, climb into an empty car on the East Line. Get off at the sixth stop.' },
    patch: { sheet: 'shire', survey: true, name: 'The sour patch', at: [20450, 3300], go: { map: 'candywood', x: 30, y: 19, dir: 0 }, made: true,
      text: 'You won\'t find it by looking. Taste the sour tree first, then the sweet one.' },

    board: { sheet: 'city', name: 'The Questing Board', at: 'Questing Board', go: { map: 'square', x: 17, y: 12, dir: 3 }, src: 'Lore/Places/The Questing Board.md',
      text: 'It\'s in the square. People pin up jobs, and you can take one.' },
    drum: { sheet: 'city', name: 'The Tavern', at: 'The Battered Drum', go: { map: 'drum', x: 7, y: 8, dir: 3 }, src: 'Lore/Places/The Tavern.md',
      text: 'The Battered Drum, if you\'re being official. Robert runs it.', way: 'It\'s on the square.' },
    store: { sheet: 'city', name: 'The General Store', at: 'General Store', go: { map: 'store', x: 5, y: 7, dir: 3 }, src: 'Lore/Places/The General Store.md',
      text: 'A bit of everything.', way: 'It\'s on the square.' },
    ellis: { sheet: 'city', name: 'Ellis\'s Shop', at: 'Ellis\'s Shop', go: { map: 'ellis', x: 5, y: 6, dir: 3 }, src: 'Lore/Places/Ellis\'s Shop.md',
      text: 'Ellis makes spectacles here. Mind your head on the beams.', way: 'At the bottom of the square, just before the red brick where the Red Line starts.' },
    well: { sheet: 'city', survey: true, name: 'The Well', at: [1010, 985], go: { map: 'well', x: 17, y: 12, dir: 3 }, src: 'Player Materials/Player Primer.md',
      text: 'A well, and whoever is sitting round it.', way: 'Cross the red brick and walk a little way into the Red Line.' },
    bills: { sheet: 'city', survey: true, name: 'Bill\'s block', at: [1570, 1185], go: { map: 'block', x: 12, y: 6, dir: 3 }, src: 'Lore/Places/The Red Line.md',
      text: 'A butcher, a baker and a candlestick maker, all in a row.', way: 'Go on east past the Well.' },
    oldest: { sheet: 'city', survey: true, name: 'The oldest street', at: [1185, 1125], go: { map: 'oldest', x: 16, y: 9, dir: 0 }, src: 'Lore/Places/The Don\'s House.md',
      text: 'This street\'s older than anything the Castle has written down. The Don lives here.', way: 'Go south from the Well, between the houses.' },
    library: { sheet: 'city', survey: true, name: 'The library', at: [1300, 1010], go: { map: 'library', x: 7, y: 8, dir: 3 }, src: 'Lore/Places/The Red Line.md',
      text: 'The sign says they repair books.', way: 'It\'s at the end of the oldest street.' },
    manor: { sheet: 'city', survey: true, name: 'Millbank Manor', at: [852, 708], go: { map: 'manor', x: 14, y: 13, dir: 3 }, src: 'Lore/Places/The Red Line.md',
      text: 'It has the only lawn in the Red Line.', way: 'Start at the north-west corner by the Well, and go up between the first two houses.' },
    lookout: { sheet: 'city', survey: true, name: 'Blink\'s corner', at: [1625, 1290], made: true,
      text: 'You can see both ends of the street from here, which is why there\'s a lookout.' },
    kitchens: { sheet: 'city', survey: true, name: 'The back of Bill\'s', at: [1600, 1130], src: 'Lore/Factions.md#the-butcher',
      text: 'The door\'s hidden behind some crates, but you can feel warm air blowing out underneath.' },
    college: { sheet: 'city', name: 'The College of Mages', at: 'College of Mages', src: 'Lore/The College of Mages.md',
      text: 'Six schools, and a spire for each of them.', go: { map: 'quad', x: 22, y: 28, dir: 3 }, way: 'Go down Bridge Street and over the river, once somebody\'s mended the bridge.',
      later: { flag: 'bridged', way: 'Go down Bridge Street and over the river.' } },
    castle: { sheet: 'city', name: 'The Castle', at: 'Castle', src: 'Lore/Places/The Castle.md',
      text: 'This is the seat of culture and power.', way: 'Over the river and on past the College, except that the road\'s been blown up. This part of the game isn\'t finished yet.' },
    bridge: { sheet: 'city', name: 'The broken bridge', at: 'Broken Bridge', src: 'Sessions/Session Six.md',
      text: 'Broken. There\'s a fifteen-foot gap in the middle.', way: 'Go down Bridge Street, on the west side of the square.',
      // `later`: what is different once that flag is set. `ink`: you did it yourself, so you are sure of it.
      later: { flag: 'bridged', ink: true, name: 'The mended bridge', text: 'There used to be a fifteen-foot gap in the middle. Now there\'s a train car wedged in it. You put it there.' } },
    station: { sheet: 'city', name: 'The Train Station', at: 'Train Station', src: 'Lore/Questing Time! Geography.md',
      text: 'All the train lines meet here.', go: { map: 'station', x: 21, y: 21, dir: 3 }, way: 'Go up Station Road, on the north side of the square, between the Battered Drum and the General Store.' },
    // The Cartographer has a village at each of these, on its line, and no name on either. How the stops are counted is made up.
    weststop: { sheet: 'shire', name: 'West Line, last stop', later: (S) => (S.flags.foldIs ? { name: S.flags.foldIs === 'fold' ? 'Miller Fold' : 'Here', text: 'It\'s at the end of the West Line. It grows cabbages, and it\'s got a name.' } : null), at: 'Miller Fold', go: { map: 'weststop', x: 18, y: 7, dir: 0 }, made: true,
      text: 'A village that grows cabbages and nothing else. Nobody\'s ever given it a name.', way: 'At the Train Station, climb into an empty car on the West Line.' },
    northstop: { sheet: 'shire', name: 'North Line, fourth stop', later: (S) => (S.flags.thorpeIs ? { name: S.flags.thorpeIs === 'the' ? 'The Tallythorpe' : 'Tallythorpe', text: 'It\'s the fourth stop on the North Line. It grows onions, and it\'s got a name.' } : null), at: 'Tallythorpe', go: { map: 'northstop', x: 17, y: 13, dir: 3 }, made: true,
      text: 'They grow onions here, and nothing but onions. This village hasn\'t got a name either.', way: 'At the Train Station, climb into an empty car on the North Line.' },
    redline: { sheet: 'city', name: 'The Red Line', at: [1130, 1100], src: 'Lore/Places/The Red Line.md',
      go: { map: 'well', x: 2, y: 11, dir: 1 },
      text: 'The official map leaves all this blank, apart from the words "of no interest". You\'ll have to fill it in yourself.', way: 'Go south from the square, between the two houses, and cross the red brick.' },
    depot: { sheet: 'city', name: 'The Red Line Depot', at: 'Red Line Depot', src: 'Lore/Places/The Red Line Depot.md',
      text: 'Rusting away, and only half of it still in use.', go: { map: 'depot', x: 19, y: 1, dir: 0 }, way: 'Go through Bill\'s block and keep on to the far edge of the Red Line.' },
  };
  // What the official sheet has printed where the Red Line should be: "to the College's mapmakers it's just a ghetto of no interest".
  // Osk crosses it out, at the end of the first chapter of the main story, and writes in what he calls it. `pen`: in purple.
  const blanks = [{ sheet: 'city', at: [1130, 1240], text: 'of no interest', when: (S) => !S.flags.oldName, src: 'Lore/Places/The Red Line.md' },
    { sheet: 'city', at: [1130, 1240], text: 'MUNCHKINLAND', pen: true, when: (S) => !!S.flags.oldName, src: 'Lore/New Squishnesta.md' }, { sheet: 'city', at: [-120, 420], text: 'BRIGHTWATER', pen: true, when: (S) => !!S.flags.oldName, src: 'Lore/Places/The River Squish.md' }];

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
    const again = 'The ink\'s still wet, so you can have another go whenever you like.', her = (say, mood) => ({ who: 'Penny', say, made: true, mood });
    if (r.over === 'full') return [{ who: '', say: 'Two people are already kneeling on the stone with their brushes, heads down. A greater rune takes two and only two, so you\'ll have to wait until they\'ve finished.', made: true }];
    if (!r.over) return [];
    if (r.over === 'left') return [{ who: '', say: `You lay down your brush and stand up, knees cracking. Half a rune does nothing, and yours fades off the stone. ${again}`, made: true }];
    if (r.over === 'lost' || r.over === 'half') return [{ who: '', say: `${r.over === 'half' ? `${r.name} has laid down the other brush and left` : `${r.name} waited a while for you, then finished the other half alone`}. Half a rune does nothing on its own, and the lines fade off the stone. ${again}`, made: true }];
    if (!r.lit) return [
      { who: '', say: `${r.held > 2 ? 'The rune blazes up for about a second, just long enough for you to gasp. Then it goes dark, one line at a time.' : 'The lines lie there on the stone, wet and dull. You wait. Nothing happens, and they fade.'} ${r.held === 1 ? 'Only one of the six halves held' : r.held ? `${['', '', 'Two', 'Three'][r.held]} of the six halves held` : 'None of the six halves held'}, and the rune needs four.`, made: true, fx: 'back' },
      r.spare ? her(r.held > 2 ? 'Did you see that? It lit! I mean, it went out, but it lit! That was so close. Can we go again? Please?' : 'No, it\'s okay, mine wobbled too. Like, really wobbled. Do you want to try again?') : { who: '', say: again, made: true },
    ];
    const first = !S.flags.greaterDone, job = S.quests.bigrune && S.quests.bigrune < 3;
    return [
      { do: () => { S.flags.greaterDone = true; S.flags.greatLight = api.dawn(); S.flags.runeLight = Math.max(S.flags.runeLight || 0, api.dawn()); S.flags.lightOut = false; if (first) { S.flags.greaterWith = r.name; api.give('folio'); } } },
      { who: '', say: `${r.held === 6 ? 'All six halves hold, and every line meets its other half exactly.' : 'It isn\'t perfect, but it holds.'} Light wells up in the middle of the stone and goes racing out along every line that you and ${r.name} drew. Then it's off the edge and over the lawn, up the spires to the very tips, and pouring in at every window in the College.`, made: true, fx: 'shimmer' },
      { who: '', say: 'Nobody on the quad\'s going to need a lamp tonight. A window bangs open and somebody shouts down, is it morning? No, somebody shouts back, but make the most of it!', made: true },
      ...(r.spare ? [her('We did that. I mean, that was us! That\'s the biggest thing I\'ve ever written, and I only wrote half of it!', 'pleased')] : []),
      ...(first ? [{ who: '', say: `Whoever draws a greater rune signs for it, so you write your name on the sheet, under ${r.name}'s. Some of the light has stuck to your hands. It'll last until morning, and until then you can see in the dark, wherever you go.`, made: true }]
        : [{ who: '', say: 'Some of the light has stuck to your hands again. It\'ll last until morning, and until then you can see in the dark, wherever you go.', made: true }]),
      ...(job ? [
        r.spare ? her('This is for you. One silver, fifty copper. It\'s my prize money, I came third in Handwriting. I was going to get a lamp with it, but I mean... not tonight.') : { who: '', say: 'Penny\'s come out onto the step of the Abjuration spire in a blanket, and counts one silver and fifty copper into your hand by feel, eyes fixed on the light the whole time.', made: true },
        { do: () => { api.earn(150); api.setQuest('bigrune', 3); api.shift('college', 1, 'You lit up the College\'s quad for a night.'); } },
      ] : first ? [{ do: () => { api.earn(50); } }, { who: '', say: 'By the stone there\'s a cup of squash waiting for you, with fifty copper and a note. "Thank you for the light," it says. "I found my other shoe."', made: true }] : []),
    ];
  };
  const drawGreater = { greater: greaterEnd };
  const brushUp = (S, api) => (api.night() ? [] : [{ do: () => { api.untilDark(); } }, { who: '', say: 'You sit on the grass until it\'s dark, then mix up the ink.', made: true }]);
  const RUNEJOB = [
    { label: 'Do you ever draw bigger ones?', if: (S) => !!S.flags['rune:light'] && !S.quests.bigrune, leave: true, then: [(S, api) => bigIdea(S, api)] },
  ];
  const bigIdea = (S, api) => [
    { say: 'So there\'s a greater light rune. It\'s the one we\'ve already done, only, like, the size of a room. It\'d light up the whole quad for a night. And I really want to do it. I mean, really.', made: true },
    { learn: ['greater'], say: 'It takes two people. You each draw half of every line, at exactly the same moment, and then you both sign. That\'s countersigning. It means that if it goes wrong, it\'s, um, both of us.', src: 'Lore/Magic System.md' },
    { say: 'The lines can\'t cross a join, or the light gets out. But the new stone in the lawn\'s all one piece. No joins at all! There is a sign saying not to step on it. So I thought we could, like... be quick.', made: true },
    { menu: [
      { label: 'I\'ll draw the other half.', leave: true, then: [
        { do: () => api.setQuest('bigrune', 2) },
        { say: 'Really? You will? Okay! Okay. Meet me after dark, at the stone in the middle of the quad. It has to be dark, or we won\'t be able to tell if it\'s worked.', made: true, mood: 'pleased' },
        { say: 'You can bring a friend to draw the other half, if you like, and I\'ll watch from the step. I don\'t mind, honestly! Otherwise, I mean, it\'s me. Either\'s good.' }] },
      { label: 'Not today.', leave: true, then: [{ do: () => { if (!S.quests.bigrune) api.setQuest('bigrune', 1); } }, { say: 'That\'s okay! It\'s been there a year, it\'ll be there tomorrow. Come back whenever you like.', made: true }] },
    ] },
  ];

  // The bean bag on the quad (bag.js, and beanBag in engine.js). `r` is how it went: { played, best, last, full }.
  // The record is twenty-one kicks, which is what Tibb has always said. Everything here is made up.
  // The piano. `r` is { over, keys, men }, from the engine: how it went, how many keys still work, and the names of the other players.
  const haulJob = { haul: (S, api, r) => {
    const again = 'Barrow and the piano are in the yard by the Well, whenever you fancy another go.';
    if (r.over === 'full') return [{ who: 'Barrow', say: 'Four on it already. It\'s only got four corners. Wait for the next go.', made: true }];
    if (!r.over) return [];
    if (r.over === 'left') return [{ who: '', say: `You let go of your end of the piano and walk off. ${again}`, made: true }];
    if (r.over === 'lost') return [{ who: '', say: `You drift off for a bit, and by the time you look up, the others have carried the piano on without you. ${again}`, made: true }];
    const n = r.keys, crew = r.men.length ? `You and ${r.men.length > 1 ? `${r.men.slice(0, -1).join(', ')} and ${r.men[r.men.length - 1]}` : r.men[0]}` : 'You and Barrow';
    if (S.flags.pianoDone) return [
      { do: () => api.travel('mess', 8, 3, 1) },
      { who: '', say: `${crew} haul the piano into the mess hall, with ${n} of its 88 keys still working.`, made: true },
      { who: 'Mrs Hallow, the cook', say: 'You\'ve done this job already. Came back to help, did you? Fifty copper. Put it in your pocket, I\'m not discussing it.', made: true }, { do: () => api.earn(50) },
    ];
    return [
      { do: async () => { S.flags.pianoDone = true; S.flags.pianoKeys = n; if (n < 60) S.flags.pianoGaps = true; await api.travel('mess', 8, 3, 1); } },
      { who: '', say: `${crew} lower the piano onto the floor of the College mess hall. ${n} of its 88 keys still work.`, made: true },
      ...(n >= 70 ? [
        { who: 'Mrs Hallow, the cook', say: 'Look at that. It\'s still a piano. The last thing I had brought over that river was a dresser, and it came as firewood.', made: true },
        { who: 'Mrs Hallow, the cook', say: 'I\'ve two hundred in here for breakfast and nobody says a word. I can hear them chewing. All of them. Now I can listen to a tune instead.' },
      ] : n >= 45 ? [
        { who: 'Mrs Hallow, the cook', say: 'Well, most of it\'s here. I\'ve been given worse with a ribbon on.', made: true },
        { who: 'Mrs Hallow, the cook', say: 'Two hundred sit down to breakfast here, and it\'s so quiet I hear every one of them chew. A tune with holes in it will cover that nicely.' },
      ] : [
        { who: 'Mrs Hallow, the cook', say: 'I ordered a piano, and you\'ve brought me a sideboard that hums.', made: true },
        { who: 'Mrs Hallow, the cook', say: 'Never mind. You got it here. It\'s two hundred to breakfast, not a word out of them, and I hear every mouthful. If I thump this hard enough, I shan\'t.' },
      ]),
      { who: 'Mrs Hallow, the cook', say: `Two silver, as agreed, and five copper for every key that works. That's ${200 + 5 * n} copper. Now sit down and play me something on it.`, made: true },
      { do: () => { api.earn(200 + 5 * n); api.setQuest('piano', 2); api.shift('college', 1, 'You delivered a piano to the College mess hall.'); } },
    ];
  } };
  const carryIt = { label: 'Carry the piano to the College. (Other players can help)', if: (S) => S.quests.piano === 1 && S.flags.bridged, leave: true, then: [haulJob] };
  const carryAgain = { label: 'Help carry another piano to the College. (Other players can help)', if: (S) => S.quests.piano === 2, leave: true, then: [haulJob] };
  const takePiano = { label: 'I\'ll carry your piano.', if: (S) => !S.quests.piano && S.flags.bridged, then: [{ do: (S, api) => api.setQuest('piano', 1) }, { say: 'Would you? Oh, well done. Shoulders down, dear. Barrow will take an end, and do bring a friend if you can. When you\'re ready to lift it, talk to Barrow or to me.' }] };

  const bagGame = { bag: (S, api, r) => {
    if (r.full) return [{ who: '', say: 'Six people are already hopping about after the bean bag, and that\'s a full game. You can\'t join in yet, but you\'re welcome to watch.' }];
    if (!r.played) return [];
    const n = r.best, first = !S.flags.bagPlayed; S.flags.bagPlayed = true;
    if (n > 21 && !S.flags.bagWon) return [
      { do: (S2) => { S2.flags.bagWon = true; } },
      { who: 'Tibb', say: `${n} kicks! We've never got past twenty-one! And I think I counted some of those twice!`, made: true },
      { who: 'Orsa', say: `I was counting too, and it really was ${n}. That's the new record, and it's yours.` },
      { who: 'Tibb', say: 'And the winner keeps the old bean bag! It\'s a tradition! It started just now!' },
      { do: () => { api.give('beanbag'); api.shift('college', 1, 'You beat the bean bag record on the College quad.'); } },
      { who: '', say: 'Tibb holds out the old bean bag in both hands, like a crown, and you take it. It\'s been mended so often, it\'s more stitching than cloth.' },
    ];
    return [{ who: 'Tibb', made: true, say: n > 21 ? `${n} kicks! And you're not even puffed! I'm puffed, and I was only counting!`
      : first ? `${n === 0 ? 'That\'s zero kicks' : `That's ${n} kicks`}! That's really good for a first go!`
        : n < 10 ? `${n} kicks! Don't worry, everybody's terrible before they're good! I'm still in the first bit!`
          : n < 16 ? `${n} kicks! We'd have been screaming our heads off by then! We start screaming at ten!`
            : `${n} kicks! Our record's twenty-one! That was so close, I haven't breathed since you started!` }];
  } };
  const playBag = { label: 'Can I play with the bean bag?', then: [
    (S) => (S.flags.bagPlayed ? [] : [
      { who: 'Tibb', say: 'Yes! Yes, stand there! So you wait till it drops to your foot, and THEN you kick it. Not before! I always go before!', made: true },
      { who: 'Orsa', say: 'If you time it well, it goes to the next person in a nice easy arc. If you only just get a toe to it, it could go anywhere.' },
    ]), bagGame,
  ] };
  // The other bean bag, in the town square, with the lamplighters. The number to beat is still Tibb and Orsa's.
  const squareGame = { bag: (S, api, r) => {
    if (r.full) return [{ who: '', say: 'There are six in the circle already, and that\'s a full game. You can\'t squeeze in, but nobody minds you watching.' }];
    if (!r.played) return [];
    const n = r.best, first = !S.flags.bagPlayed; S.flags.bagPlayed = true;
    if (n > 21 && !S.flags.sockWon) return [
      { do: (S2) => { S2.flags.sockWon = true; } },
      { who: 'Posy', say: `${n} KICKS! Two of the College lot got twenty-one and they've told EVERYBODY! You've beaten the College! Oh, that's the best one ever!`, made: true },
      { who: 'Bess', say: `I made it ${n} as well. You'd best keep the bag, love. I can soon run up another, I've no end of socks.` },
      { do: () => api.give('sockbag') },
      { who: '', say: 'Bess presses the bean bag into your hand. It\'s still warm from all the kicking.' },
    ];
    return [{ who: 'Posy', made: true, say: n > 21 ? `${n}! And everybody's stopped shopping to watch! Look at them!`
      : first ? `${n === 0 ? 'You didn\'t get any' : `You got ${n}`}. And that's a good start, honest it is! My first ever go, I missed the bag and kicked Bess.`
        : n < 10 ? `${n} that time! Go again? We've got nothing on till it's dark, have we, Bess?`
          : n < 16 ? `${n}! That's good, that is! Me and Bess don't usually keep it going that long!`
            : `${n}! Oh, that's so close! The College's best is twenty-one, so what you want is twenty-two!` }];
  } };
  const playSquare = { label: 'Can I play with the bean bag?', then: [
    (S) => (S.flags.bagPlayed ? [] : [
      { who: 'Posy', say: 'Yes! Get in the circle! Right, don\'t kick it while it\'s up high, you\'ll miss. Wait till it\'s dropped right down to your foot, and THEN kick it.', made: true },
      { who: 'Bess', say: 'Kick it clean and whoever\'s next gets an easy one. Kick it badly and theirs is harder. There\'s room for six, if you\'ve got friends with you.' },
    ]), squareGame,
  ] };
  const askOr = (extra) => ({ menu: [{ label: 'Ask about...', then: [{ ask: true }] }, ...extra, { label: 'Leave.', leave: true }] });
  // What Penny says about a rune that you have drawn: see rune.js for what `r` has in it.
  const rated = (r) => [{ made: true, mood: r.bonus > 1 ? 'pleased' : undefined, say: r.led ? 'So that was, I mean, mostly me. But everybody starts with somebody else\'s hand on the pen. Honestly, everybody.'
    : r.bonus > 2 ? 'You did the flick! You actually did the flick! That took me, like, weeks!'
      : r.bonus > 1 ? 'Oh, that\'s really neat! Go a bit faster at the end and you\'ll get the flick, too.'
        : r.flick ? 'Okay, the line\'s a bit wobbly, but that flick! You can\'t teach that. I mean, I\'ve tried.'
          : r.bonus ? 'I can read it, so the ink can too. Take the bends a bit slower, and then just, like, go for it at the end.' : 'It\'s a rune! It does count. I\'ve handed in worse than that, and I passed.' }];
  const RUNENAMES = { light: 'The light rune', mend: 'The mending rune', ward: 'The ward' };
  const practise = (S) => [{ say: 'Which one do you want to practise? I\'ve got loads of paper, so don\'t worry.', made: true }, { menu: [
    ...Object.keys(RUNENAMES).map((id) => ({ label: `${RUNENAMES[id]}.`, if: (S2) => !!S2.flags[`rune:${id}`], leave: true, then: [{ rune: { id, lesson: true }, pass: rated, away: [] }] })),
    { label: 'Never mind.', leave: true }] }];
  const dampEnd = (how) => [{ do: (S, api) => { S.flags.dampEnd = how; api.earn(300); api.setQuest('damp', 11); api.shift('college', 1, 'You fixed the Abjuration library.'); } },
    { who: '', say: 'Mr Dunnage counts three silver into your hand. Then he picks up the bucket, carries it about looking for somewhere new to keep it, and sets it down exactly where it was.' }];
  // Ellis's three pairs. Each went to the wrong person, and each of them is being polite about it.
  const pairs = { specsmoke: 'The dark pair. (They make it look like evening)', specnear: 'The close-up pair. (You can see your own nose)', specfar: 'The far-off pair. (You can see the Castle)' };
  const wearers = ['decimal', 'blink', 'kathy'];
  const allOf = (S, key) => wearers.every((id) => S.flags[key + ':' + id]);
  const eyes = (id, { has, wants, no, how, yes }) => [
    { label: 'How are the new spectacles?', if: (S) => S.quests.specs === 1 && !S.flags['specs:' + id], leave: true, then: [
      ...how, { do: (S, api) => { S.flags['specs:' + id] = true; api.give(has); return allOf(S, 'specs') ? [{ who: '', say: 'That\'s all three pairs. Now work out which suits Kathy, which Decimal and which Blink.', made: true }] : []; } },
    ] },
    { label: 'Try these on.', if: (S) => S.quests.specs === 1 && S.flags['specs:' + id] && !S.flags['fits:' + id], leave: true, then: [
      { menu: [
        ...Object.entries(pairs).map(([pair, label]) => ({ label, if: (S) => S.items[pair] > 0, leave: true, then: pair === wants ? [
          { do: (S, api) => { api.take(pair); S.flags['fits:' + id] = true; } }, ...yes, { say: 'They pinch.' },
          { do: (S, api) => { if (allOf(S, 'fits')) { api.reach('specs', 2); return [{ who: '', say: 'They\'ve all got the right pair now. Go back to Ellis and tell him what each of them said.', made: true }]; } return []; } },
        ] : pair === has ? [{ say: 'Those are the ones I just gave you.' }] : no })),
        { label: 'In a minute.', leave: true },
      ] },
    ] },
  ];
  const petitionEnd = (end) => ({ do: (S) => { S.flags.petEnd = end; S.flags.petDay = Math.floor(S.clock / 24); } });
  const printIt = { label: 'Could you print this?', if: (S) => S.quests.petition === 3, leave: true, then: [
    { who: '', say: 'You hand over Hamlet\'s petition, and Errata reads it, every last name.' },
    { say: 'Two whole villages signed this and none of us have heard of them! And a cat.', made: true },
    { say: 'Everybody here thinks Squishnestashire is one cross farmer. Over there they think we\'re a heap of sugar with knives. So they\'ve all got to read it! How many copies do you want? Hundreds. We\'ll do hundreds.' },
    { menu: [
      { label: 'Print it. (Copies go out in the crates)', leave: true, then: [
        { who: '', say: 'The petitions ride back to Squishnestashire at the bottom of the empty crates. Nobody ever checks an empty crate.', fx: 'press' },
        petitionEnd('press'), { do: (S, api) => { api.take('petition'); api.setQuest('petition', 4); api.shift('families', 1, 'You got the Red Line to print Hamlet\'s petition.'); api.shift('homesteaders', 1, 'Every crate in Squishnestashire now has a copy of Hamlet\'s petition in it.'); } },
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
              { say: 'Good! Three doors on this street, and two up by the Well. You want the ones that look lived in, you\'ll know. And don\'t bring me any back.' },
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
          { if: (S2) => S2.flags['fed:missed'], then: [{ do: () => api.shift('families', 1, 'You took a parcel of meat to the boarded-up house by the Well, which Bill had missed.') }] },
        ];
        return [{ say: 'There you are, love! Sit down. Eat something. Eat that.' }, askOr([missed])];
      }],
      shrug: 'You\'re asking a butcher. Have a sausage.',
      about: {
        feast: { src: 'Lore/Factions.md#feast-week', say: ['Feast Week? It\'s older than me. It\'s older than the bricks. If you had more than you needed, you opened your door, and in came anybody who was hungry.', 'They call it Bill\'s week round here, and I tell them to pack it in. It isn\'t mine. I\'ve just got the biggest oven.'] },
        bill: { made: true, say: ['Me? What\'s to know? I\'m Bill! I like feeding people, and I don\'t like being told they\'re not hungry. And I\'ve got a very sharp knife. For the meat.'] },
        finnegan: { src: 'Lore/Factions.md#the-butcher', say: ['Finnegan. I owe that man a week\'s wages, you know. I\'d like him to come in and get them.', 'I\'d like that very much.'] },
        don: { src: 'Lore/Factions.md#the-butcher', say: ['Oh, he\'s a gentleman, the Don. If somebody needs provisions, he sends them round to see me. I don\'t ask him what it\'s all for, and he doesn\'t ask me what it costs. Lovely manners.'] },
        redline: { made: true, say: ['My gran called it Munchkinland till the day she died, and she\'d have clipped your ear for calling it anything else. I just call it home.'] },
        candy: { src: 'Lore/Factions.md#the-butcher', say: ['I wanted to be a confectioner, did you know that? These hands! You wouldn\'t think it, would you? But I had a way with sugar.', 'Still have. Anyway. I\'ve got this counter to wipe down.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: (S) => ({ college: ['Two young people from the College came in with your map and a measuring stick, and they measured my counter. Thin as string, the pair of them. I gave them a pie.', 'You should\'ve come to me before you gave them that map. I\'d rather you\'d asked.'], library: ['Your map\'s up in the library window, and I\'m on it! It says BILL, in letters, and there\'s a sausage! I\'ve been telling everybody who comes in. I\'m telling you, and you drew it!'], don: ['I hear there was a map of us, and now the Don\'s seen to it that there isn\'t. Well. That\'s one way to keep a place tidy.'], winnie: ['Winnie showed me your map. You\'ve drawn the whole third we gave up, and my gran\'s house is on there. I had to go and see to something in the back.'] }[S.flags.mapEnd] || ['Is that your map? Give it here, let me see. Oh. You\'ve not put anybody on it.', 'No, you leave it like that, love, if it\'s all the same to you. Mind the grease.']) },
        families: { made: true, say: ['Family? I\'ve got my boy, and my sister, and everybody on this street, whether they like it or not.'] },
      } },
    { id: 'bambi', map: 'block', x: 19, y: 5, dir: 0, name: 'Bambi', faction: 'families',
      look: { size: 's', skin: '#f1c6a4', hair: '#d98a4a', top: '#f0d7e2', legs: '#8a5a6a', apron: true, cut: 'bun' },
      talk: meet('bambi', [
        { say: 'I\'m Bambi, I\'m the baker. Put your money away, love, it\'s Feast Week! Nobody pays in Feast Week.', src: 'Lore/Factions.md#feast-week', learn: ['feast'] },
        { say: 'You\'ve got plain, or plain with a hole in. Not that one, that\'s for Bill the butcher, next door. Eat that and he\'d be ever so nice about it, and you\'d feel awful till the day you died.', made: true },
      ], { say: 'What\'ll it be, love? Plain, or plain with a hole in?' }, [
        { label: 'What\'s in this sweet?', if: (S) => S.quests.pills === 1, leave: true, then: [
          { who: '', say: 'Bambi won\'t touch it. She sniffs at it from where she is, frowns, then leans right over the counter for another sniff.', made: true },
          { say: 'That\'s never been boiled, that\'s been pressed. It\'s mostly chalk, with peppermint to hide it, and the sugar\'s been scraped off something else first. Scraped off!' },
          { say: 'There\'s real sap in it, though, tree sap, and you can\'t fake that. Somebody\'s had to go out to the candy forest and get it from the trees.', src: 'Lore/Places/Squishnestashire.md', mark: ['candywood'] },
          { say: 'That forest\'s out where the candied squash comes from, on the East Line. I can always tell when a load\'s in. The whole street smells like a birthday.', mark: ['station'] },
          { do: (S, api) => api.setQuest('pills', 2) },
          { say: 'Whoever pressed this has never baked a thing in their life. That was perfectly good peppermint! What did it ever do to them?', mood: 'cross' },
        ] },
        { label: 'Take a plain one.', then: [{ who: '', say: 'You tear it open and it steams. It\'s just bread, the first thing you\'ve eaten on this street that isn\'t sweet, and you hadn\'t known how badly you wanted it.', made: true }] },
      ]),
      shrug: 'I\'m up at three and in here till I drop. Any news that gets to me is yesterday\'s.',
      about: {
        bill: { src: 'Lore/Places/The Red Line.md', say: ['Him next door? We do the pies between us, my pastry and his filling. Folk ask which of us is the better cook and I say Bill. Then they ask Bill, and he says Bill, the cheeky beggar.'] },
        feast: { made: true, say: ['Everything\'s given away, so nobody writes any of it down. My bookkeeper leaves town for the whole week. For her nerves, she says.'] },
        candy: { made: true, say: ['I don\'t do candy. I do bread.', 'They come in here from the candy shops and I watch their faces drop. Well, I still do bread.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['Some of my flour comes through there, all official, with the paperwork. The rest turns up some other way, and it\'s gorgeous, and I\'ve never once asked.'] },
        war: { src: 'Sessions/Session One.md', say: ['Men come round collecting and say it\'s for the war. I say, is it our war, then? And they show me where to sign.'] },
      } },
    { id: 'kathy', map: 'block', x: 26, y: 5, dir: 0, name: 'Kathy', faction: 'families',
      look: { size: 's', skin: '#d99e78', hair: '#3a2a3c', top: '#6f8f7a', legs: '#46574c', cut: 'long' },
      talk: meet('kathy', [
        { say: 'Kathy. I make candlesticks. Yes, that\'s a butcher next door, and yes, that\'s a baker, and yes, I know. Everybody\'s told me.', src: 'Lore/Places/The Red Line.md' },
        { say: 'Go on, then, say the rhyme. Get it over with. You\'re allowed it once.', made: true },
      ], { say: 'No, you\'ve had your go at the rhyme. Nobody gets two.' }, eyes('kathy', { has: 'specfar', wants: 'specsmoke',
        how: [{ say: 'Oh, they\'re very nice, thank you. See that window, right down the far end of the street? That\'s one of my candlesticks in it!', made: true }, { say: 'It\'s the ones in here I can\'t see. I\'ve walked into four of them.' }, { who: '', say: 'Kathy holds the spectacles out to you, a good foot to the left of where you\'re standing.' }],
        no: [{ say: 'Ooh, I can see the wick. I can see every thread. I can see INSIDE it...', made: true }, { who: '', say: 'You catch a whiff of burning.' }, { say: 'That was my eyebrow. No, these aren\'t the ones for me.' }],
        yes: [{ who: '', say: 'Kathy lights a candle and looks at it through the dark lenses. Then she goes on looking at it.', made: true }, { say: 'It\'s blue. At the bottom of the flame, look, there\'s a blue bit. Nine thousand candlesticks I\'ve made, and nobody ever told me.' }] })),
      shrug: 'Can you stand a candle in it? No? Then ask somebody else. Candlesticks are all I know.',
      about: {
        bill: { made: true, say: ['I\'d one bad year with no customers at all, and Bill came in and bought forty candlesticks. He\'s not got the candles for half of them.', 'He thinks I haven\'t noticed.'] },
        feast: { made: true, say: ['There\'s a candle in every window, and that\'s my bit. You have a look down the street tonight, when they\'re all lit.'] },
        ellis: { made: true, say: (S) => (S.quests.specs >= 3 ? ['I went back to complain that my new spectacles pinch, and he shook my hand!'] : ['He says my candles are too bright. I say it\'s his own fault for selling spectacles in a basement.']) },
        well: { src: 'Player Materials/Player Primer.md', say: ['I leave a candle down there now and then. The feyfolk like it. And it\'s the one place round here where nobody\'s trying to sell you anything, me included.'] },
        families: { made: true, say: ['I sell to all five of them. I\'ve had big lads come in here to frighten me, and it can\'t be done, not while you\'re choosing a candlestick.'] },
        sky: { made: true, say: ['The night it went white, you could see every door on this street, and not one candle lit. You don\'t forget a night like that, in my trade.'] },
      } },
    { id: 'decimal', map: 'block', x: 36, y: 7, dir: 2, name: 'Decimal', faction: 'families',
      look: { size: 's', skin: '#8a5a3c', hair: '#231a22', top: '#4f8fa8', legs: '#3a3550', hat: 'cap', hatCol: '#c8c04a' },
      talk: [(S, api) => (S.flags.countBlame === 'decimal' ? sacked('decimal', S, [{ say: 'I\'m not counting. I\'m not allowed. There\'s... no. I\'m not telling you how many.', made: true }],
        [{ say: 'I KNOW it wasn\'t me.' }, { who: '', say: 'Decimal wipes a nose on a sleeve, and stands up.' }, { say: 'That wall\'s got nine hundred and four bricks. I wasn\'t counting. I just know.' }])
        : S.quests.count === 1 && !S.flags['hand:decimal'] ? [
        { say: 'Deuce sent you about the bag. He sends everybody. Two hundred and forty, it was. I counted it, I counted it again, two hundred and forty, and I tied it.', made: true },
        { say: 'You think I can\'t count? Here\'s tonight\'s bag. Two hundred and forty, same again. Go on. You count it.' },
        { check: { stat: 'int', dc: 5, label: 'Count the corner\'s take', hurt: 'All that adding up gives you a splitting headache.', planned: true },
          pass: [{ do: () => { S.flags['good:decimal'] = true; } }, { who: '', say: 'You make it two hundred and forty, and a button.' }, { say: 'The button\'s mine. It fell off. It isn\'t money, so I didn\'t say.' }],
          fail: [{ who: '', say: 'You get two hundred and thirty-eight. You start again and get two hundred and forty-one.' }, { say: 'You counted my button. It fell off my coat, it\'s in there somewhere. Two hundred and forty. I was counting along.' }] },
        { who: '', say: 'Decimal ties up the bag with a knot you\'ve never seen before, all loops and tucks, and hangs on to it until the runner comes to fetch it.' },
        { do: () => { S.flags['hand:decimal'] = true; } },
        { say: 'Later carries it from here. That\'s his name, Later. And Blink watches him. That\'s everybody. Two.' },
      ] : [{ say: S.quests.count >= 2 ? (S.flags.countEnd && later(S, 'countDay') ? 'They sent my button back! In an envelope! It says NOT MONEY, RETURNED WITH THANKS. That\'s five words.' : 'Two hundred and forty. I said two hundred and forty, and it was. You can tell people that. Tell all of them.') : 'I\'m counting.' }, askOr(eyes('decimal', { has: 'specsmoke', wants: 'specnear',
        how: [{ say: 'They\'re lovely. Tell Ellis they\'re lovely. I put them on and it\'s evening, and I take them off and it\'s daytime again.', made: true }, { say: 'Eleven times I\'ve tried it. I have to take them off to count.' }],
        no: [{ say: 'The Castle roof\'s got four hundred and twelve tiles! Four hundred and twelve! One\'s loose!', made: true }, { say: 'I can\'t find my hands.' }],
        yes: [{ say: 'There\'s words on them. On the money!', made: true }, { who: '', say: 'Decimal reads out what it says on a copper. Then the next one. They all say the same, and Decimal reads every last one to be sure.' }, { say: 'I always thought it was a pattern.' }] }))])],
      shrug: 'Four hundred and six. You\'re trying to put me off. Four hundred and six! Didn\'t work, did it?',
      about: {
        count: { made: true, say: ['It\'s never short when it leaves me. Never. It\'s only short when they say it is.'] },
        ellis: { made: true, say: ['Four steps down. Six rows of spectacles. One pair sold, ever. One. I wasn\'t buying, I only went in to count.'] },
        ruby: { src: 'Lore/Factions.md#the-corner-crew', say: ['Ruby\'s got a book with what every corner takes, and she checks me against it. My number, her number, same number, every single time.'] },
        candy: { made: true, say: ['I count the candy. I don\'t eat it. You can\'t do both.'] },
      } },
    { id: 'blink', map: 'block', x: 21, y: 18, dir: 3, name: 'Blink', faction: 'families',
      look: { size: 's', skin: '#f0c9a8', hair: '#a8452c', top: '#8a4f7a', legs: '#4a3a52', cut: 'tuft' },
      talk: [(S, api) => (S.flags.countBlame === 'blink' ? sacked('blink', S, [{ who: '', say: 'Blink\'s eyes are shut. You didn\'t know they did that.', made: true }, { say: 'Deuce said I\'m not to look any more. So I\'m not.' }],
        [{ who: '', say: 'Blink opens one eye, and then the other one.' }, { say: 'You look older.' }])
        : S.quests.count === 1 && !S.flags['hand:blink'] ? [
        { say: 'I\'m the lookout. I look. I saw the money bag leave Decimal\'s hand, and I watched it all the way to the end of the street.', made: true },
        { check: { stat: 'ins', dc: 5, label: 'Is Blink telling the truth?', hurt: 'You go so long without blinking that your eyes stream.', planned: true },
          pass: [{ do: () => { S.flags['good:blink'] = true; } }, { who: '', say: 'You stare at Blink and wait for their eyes to slide away, the way a liar\'s do. Your own start to water. Blink\'s don\'t move, and they don\'t blink, not once.' }],
          fail: [{ who: '', say: 'You look away first. Everybody does.' }] },
        { say: 'Later carried it the whole way. He didn\'t stop. He did sneeze, by the bakery. He put the bag down to do it, and then he picked it up.' },
        { do: () => { S.flags['hand:blink'] = true; } },
      ] : [{ say: S.flags.countEnd === 'tell' ? 'A lookout off the East corner said good morning to me. They\'ve been looking at me for two years. I didn\'t know they could talk.' : S.quests.count >= 2 ? 'You went into Deuce\'s place. Then you came out.' : 'I can see you.' }, askOr(eyes('blink', { has: 'specnear', wants: 'specfar',
        how: [{ say: 'I can see my own nose. The whole nose. I watched it for an hour in case it did something, and it didn\'t.', made: true }, { say: 'They\'re lovely. I keep them in my pocket. Nothing can happen to them in there.' }],
        no: [{ say: 'Who put the sun out?', made: true }, { say: 'Not these. I couldn\'t see a thing. Somebody could\'ve said I blinked.' }],
        yes: [{ say: 'There\'s a man on the depot wall, all the way over there. He\'s got odd socks on. He doesn\'t know.', made: true }, { who: '', say: 'You squint the same way, and you can just about make out a wall. You\'ll have to take Blink\'s word for the socks.' }] }))])],
      shrug: 'I didn\'t see that.',
      about: {
        maps: { made: true, say: (S) => (S.marks.lookout === 'ink' ? ['I saw you put me on your map. In ink. It only works if nobody knows I\'m here, and now it\'s written down.'] : ['That\'s a map you\'re making. Leave me off it, please. I\'m a lookout. If I\'m on a map, I\'m a landmark.']) },
        ellis: { made: true, say: ['He had me read his chart, the bottom line. I read him what it said on the back.'] },
        count: { made: true, say: ['I watched that bag the whole way, and nobody touched it. That\'s the bit I don\'t like.'] },
        party: { src: 'Sessions/Session Three.md', say: ['The night of the shooting there was smoke over the depot. There was somebody under it. I saw who. I\'m not saying.'] },
      } },
    { id: 'later', map: 'well', x: 31, y: 8, dir: 0, name: 'Later', faction: 'families',
      look: { size: 's', skin: '#c98d62', hair: '#1f1a1e', top: '#c8743a', legs: '#33424f', hat: 'cap', hatCol: '#4a5a78', hold: 'bag' },
      talk: [(S, api) => (S.flags.countBlame === 'later' ? sacked('later', S, [{ say: 'I\'ve got nowhere to be. I\'ve never had nowhere to be. I got here an hour ago, and I don\'t know what for.', made: true }],
        [{ who: '', say: 'He\'s off down the street before you\'ve finished saying it, and then he\'s back.' }, { say: 'Is it the same bag? Same time? Right! I\'m early!' }])
        : S.quests.count === 1 && !S.flags['hand:later'] ? [
        { say: 'They call me Later, \'cause I\'m never late. It was funny when I was six.', made: true },
        { say: 'I get the bag off Decimal, once it\'s counted, and I run it up to Ruby. She writes it in her book, and up it goes to them upstairs. Never opened it. Couldn\'t! Look at the knot, go on, look at it.' },
        { check: { stat: 'wis', dc: 5, label: 'Look at the knot', hurt: 'You bend your thumbnail right back.', planned: true },
          pass: [{ do: () => { S.flags['good:later'] = true; } }, { who: '', say: 'It\'s Decimal\'s own knot, and the string\'s only creased in one place. It\'s been tied once, and nobody\'s undone it since.' }],
          fail: [{ who: '', say: 'You have a go at undoing it yourself, and only hurt your thumbnail. You doubt Later could have managed it either.' }] },
        { do: () => { S.flags['hand:later'] = true; } },
      ] : [{ say: S.flags.countEnd === 'tell' ? 'I ran that slip round every corner in the Red Line! Two of them gave me a drink! One of them CRIED!' : 'I\'m on time. I\'m always on time, ask anyone.' }, askOr([])])],
      shrug: 'Can\'t stop, I\'ve got to... no, I can, I\'m early.',
      about: {
        ruby: { src: 'Lore/Factions.md#the-corner-crew', say: ['Nobody sees her. I hand the bag in at her door and there\'s a pencil going, inside, sums, always sums. That\'s as close as I get.'] },
        count: { made: true, say: ['Weighs the same when I drop it off as when I pick it up. I\'ve carried it every night for a year. I\'d feel it. One coin, I\'d feel it.'] },
        bills: { made: true, say: ['Bill\'s? Four minutes from here. Three if there\'s pies.'] },
      } },
    { id: 'minnie', map: 'well', x: 27, y: 9, dir: 0, name: 'Minnie Crotchet', faction: 'families', made: true,
      look: { size: 's', skin: '#e8b896', hair: '#d8d4dc', top: '#7a4a6a', legs: '#4a3a52', cut: 'bun' },
      talk: [(S) => {
        const q = S.quests.piano || 0, met = S.flags['met:minnie']; S.flags['met:minnie'] = true;
        const menu = { menu: [takePiano, carryIt, carryAgain, { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q === 2) return [{ say: S.flags.pianoKeys >= 70 ? 'My piano reached the College with nearly every key, I\'m told. Back straight when you\'re being praised, dear. Lovely work.' : S.flags.pianoKeys >= 45 ? 'I hear my piano lost a few keys on the way. Well, so did my last pupil, and he plays in public now.' : `My piano has ${S.flags.pianoKeys} keys left, they tell me. Well. My song only wants nine of them, so we must hope they're the right nine.`, made: true }, menu];
        if (q === 1) return [{ say: 'The piano goes to Mrs Hallow, in the mess hall at the College. Lift with your knees, chin up, and don\'t let anybody lean on the high notes.', made: true }, menu];
        return [
          ...(met ? [] : [{ say: 'Minnie Crotchet, piano teacher. Don\'t slouch. I\'ve taught everybody on the Red Line the same song, since it\'s the only one I know. They all know it extremely well.', made: true, learn: ['piano'] }]),
          { say: S.flags.bridged ? 'I\'m moving, dear, two floors up, and the piano can\'t come with me. Mrs Hallow\'s bought it for the mess hall at the College. It needs somebody to carry it there. Show me your arms. Yes, you\'ll do.' : 'I\'m moving two floors up, dear, and the piano can\'t come with me. Mrs Hallow at the College has bought it, but it can\'t cross the river until somebody mends the bridge. Come back to me then.', made: true }, menu];
      }],
      shrug: 'I couldn\'t say. Have you been practising?',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['It\'s gone to a good home. I keep going to put my tea down where it was. Let me fix that collar.'] : ['It\'s older than I am, and it\'s been dropped less often. Eighty-eight keys, and I\'ve wiped jam off every one.']) },
        feast: { made: true, say: ['Every Feast Week somebody says, "Minnie, play us something," and I do, and the whole street comes in on the second bar. It\'s the one song they\'ve all got.'] },
        bill: { made: true, say: ['Bill was a pupil of mine. A lovely heart, and hands like a pair of hams. I told him to make something of them.'] },
      } },
    { id: 'barrow', map: 'well', x: 30, y: 9, dir: 2, name: 'Barrow', faction: 'families', made: true, when: (S) => !S.flags.pianoUp,
      look: { size: 'm', skin: '#8a5a3c', hair: '#231a22', top: '#8a7a4a', legs: '#3f3a34', hat: 'cap', hatCol: '#5a4a3a', beard: '#231a22' },
      talk: meet('barrow', (S) => [{ say: 'Barrow. I carry things. No, I haven\'t got one. People always ask.', made: true, learn: ['piano'] }, { say: S.flags.pianoDone ? 'Piano\'s gone. I\'m waiting on the next heavy thing.' : S.flags.bridged ? 'This is a two-man piano. I\'m one man.' : 'Here to shift the piano. Bridge is out, so it\'s not going anywhere. I\'m paid by the day.', made: true }],
        (S) => [{ say: S.quests.piano === 1 ? 'I\'ll take the heavy end. You do the thinking.' : S.flags.pianoDone ? 'Still got the shape of that piano in my shoulder.' : 'Still here. So\'s the piano. Talk to Minnie about it.', made: true }], [carryIt, carryAgain]),
      shrug: 'I don\'t know. I could lift it.',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['Good piano, that. I\'ve dropped better.'] : ['One end\'s heavier. I\'ve had a good look at both. It\'s that one.']) },
        college: { made: true, say: ['Took them a wardrobe once. They asked what school of magic it was for. I said it was for clothes.'] },
        bridge: { made: true, say: (S) => (S.flags.bridged ? ['They\'ve filled the gap with a train car. I\'d like to shake hands with whoever lifted that.'] : ['The gap\'s fifteen foot. I can throw a chair that far. Can\'t throw a piano.']) },
      } },
    { id: 'deuce', map: 'well', x: 11, y: 12, dir: 1, name: 'Deuce', faction: 'families',
      look: { size: 's', skin: '#a9714a', hair: '#2a1f2b', top: '#3a3f5c', legs: '#2c2a3a', cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.count || 0;
        if (!q) return [
          { say: 'You\'re not from round here, are you? Good. I need somebody who doesn\'t owe any corner a thing.', made: true, learn: ['ruby'] },
          { say: 'End of every day we send up the lot, everything the corner\'s made, and they work out our share and send that back down. And they say it gets there light. We say it doesn\'t. So every corner thinks some other corner\'s got sticky fingers.', made: true, learn: ['count'] },
          { say: 'I\'m asking for Ruby. Three counts running, her corner\'s made the most, so she\'s in charge. She\'s busy.', src: 'Lore/Factions.md#the-corner-crew' },
          { menu: [
            { label: 'I\'ll follow the money.', leave: true, then: [
              { do: () => api.setQuest('count', 1) },
              { say: 'See Decimal, who counts it, and Blink, who watches it. They\'re both on Bill\'s block. Then Later, who carries it. That\'s him over there, early as usual.' },
              { say: 'And when you come and tell me it\'s one of them, be sure. I\'ll believe you, you see. That\'s the trouble with asking.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'Sorry. It\'s not my corner.', leave: true },
          ] },
        ];
        if (q === 1 && counted(S) < 3) return [{ say: ['Decimal, Blink and Later. Any order you like. They\'ll all be rude to you.', 'That\'s one. Two more to see.', 'One left. What do you think so far? No, don\'t tell me. See all three first.'][counted(S)] }, askOr([])];
        if (q === 1) return countTalk(S, api);
        if (!api.has('pencil')) return [{ say: 'Hang on. Ruby\'s been on at me to give you this.', made: true }, ...rubysPencil, askOr([])];
        return [{ say: S.flags.countEnd === 'tell' ? 'Four corners came to the count this month and sat down. At the same table. Somebody brought a cake. I checked it, it was just a cake.' : S.flags.countEnd === 'keep' ? 'There was a fight at the East corner over who\'s robbing who. Ruby wrote it down. She\'s got half a book of that now.' : 'Here\'s the one who counts straight. There aren\'t many of you.', made: true }, askOr([])];
      }],
      shrug: 'That\'s not my corner.',
      about: {
        ruby: { src: 'Lore/Factions.md#the-corner-crew', say: ['Whoever\'s corner earns the most runs things till the next count. That\'s been Ruby three times in a row, and nobody\'s ever done that. The old families have started saying good morning to her.', 'You won\'t be meeting her. She\'s doing the figures.'] },
        count: { made: true, say: (S) => (S.quests.count >= 2 ? ['Short again. Same amount, to the coin. They know we know, or they don\'t, and it comes down exactly the same.', 'Whoever it is, they\'re tidy.'] : ['It\'s right when it leaves us. Then our share comes back down, and that\'s wrong.']) },
        families: { src: 'Lore/Factions.md#the-corner-crew', say: ['People call us a family. No. The Corner Crew\'s just whoever\'s working the corner.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Makes the best candy there is, and he\'ll give you a pie. He also runs one of the five families. Enjoy the pie.'] },
        candy: { src: 'Lore/Factions.md#the-corner-crew', say: ['Taffy, chocolate, butterscotch. That\'s the whole hand. If somebody\'s selling you pills, they\'re not with us.', 'They\'re not ours. I mean it.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: (S) => ({ college: ['There\'s a College man on my corner with a measuring stick and your map. Says he isn\'t here. He wrote that down, too.'], library: ['Your map\'s up on my wall. I didn\'t hang it there. I haven\'t taken it down, have I?'], don: ['I heard the Don burned your map. Is that good for the corner? Bad for the corner? Ask me in a year.'], winnie: ['Winnie got you to draw the old border in. Know what that makes the Red Line? Two thirds of itself.'] }[S.flags.mapEnd] || ['Stay off the map, and nobody comes looking for you. Then you\'re in trouble, and nobody comes looking for you.', 'So which is better? I\'m asking.']) },
        party: { src: 'Lore/Factions.md#the-corner-crew', say: ['One of that lot was supposed to come and see Ruby. The one with the squirrels. Never happened.'] },
      } },
    { id: 'mikey', map: 'well', x: 13, y: 13, dir: 3, name: 'Lil Mikey', faction: 'families',
      look: { size: 'xl', skin: '#b98a68', hair: '#3b2c26', top: '#7a9a5a', legs: '#4a4152' },
      talk: meet('mikey', [
        { say: 'Lil Mikey. Go on. You get one laugh.', src: 'Lore/Factions.md#the-corner-crew' },
        { say: 'I look after the corner kids. They think they look after me.', made: true },
      ], (S) => [{ say: S.flags.countEnd === 'tell' ? 'The other corners are being... nice. I don\'t know what to do with my face.' : 'All right?', made: true }], [
        { label: 'You look cross.', if: (S) => !S.quests.pills, leave: true, then: [
          { say: 'I\'m not cross. This is just... my face, when I\'m being careful.', made: true, mood: 'cross' },
          { say: 'Somebody gave Pim a sweet. She\'s one of mine. She thought it was sherbet. It was a pill. Sour, then sweet, and then she starts laughing, and she doesn\'t stop... till Thursday.', learn: ['pills'] },
          { say: 'She\'s all right. Says the pill told her a joke. She won\'t tell me it till she gets it herself.' },
          { say: 'Everybody wants to know who sold it. All right, so I find him. Then there\'s another one. I want to know where the pills come from. Where does a thing like that grow?', learn: ['candy'] },
          { say: 'Here, I\'ve got one of the pills. Don\'t eat it. Take it to Bambi the Baker, on Bill\'s block. She can taste a cake and tell you what field the wheat grew in. And don\'t... listen to me. Do not eat it.', mark: ['bills'] },
          { do: (S, api) => { api.give('pill'); api.setQuest('pills', 1); } },
        ] },
        { label: 'I found where the pills come from.', if: (S) => S.quests.pills === 4, leave: true, then: [(S, api) => [
          { who: '', say: 'You tell him about the wood, and the woman on the stump who picked the mushrooms, and the eleven silver they paid her, and the note that said "For the poorly".' },
          { say: '"For the poorly." That\'s what they told her.', made: true, mood: 'cross' },
          { who: '', say: 'For a long while Mikey says nothing, and you notice all over again how enormous he is.' },
          { say: S.flags.patchPulled ? 'And you pulled up the whole patch. It\'ll grow back. Things do. But that\'s a year without it, and there\'s... a lot of Thursdays in a year.' : 'You left the patch there? ... All right. No, that\'s fair. All a mushroom does is tell jokes. It\'s not its fault somebody\'s selling tickets.' },
          S.marks.patch === 'ink' ? { say: 'You\'ve inked the patch on your map. Anybody who reads that can find it. Me, I\'d scrape it off. I\'m not telling you to. I\'m just... standing here, being very large, and mentioning it.' }
            : S.marks.patch === 'off' ? { say: 'You kept the patch off your map. Good. When a place isn\'t on there, sometimes it\'s because somebody was looking after it.' } : { say: 'Don\'t put that patch on a map. Not any map.' },
          { say: 'They\'ve lost the woman who picked for them. They\'ll find somebody else. So I\'m going to show every corner what these pills look like, and when one turns up, that corner tells me. And I\'ve got... a lot of corners.' },
          { say: 'This is from the kids, all of them. It\'s mostly coppers. The button\'s from Pim.', mood: 'pleased' },
          { do: () => { api.take('pill'); api.earn(600); api.setQuest('pills', 5); if (S.marks.patch !== 'ink') api.shift('families', 1, 'You found where the bad pills come from, and kept the place a secret.'); } },
        ]] },
      ]),
      shrug: 'Don\'t know. Ask somebody shorter.',
      about: {
        redline: { made: true, say: ['The doors are small here. The people aren\'t.'] },
        feast: { made: true, say: ['Best week of the year. Somebody always finds me a chair. And if it breaks, everybody\'s suddenly very busy with their dinner.'] },
        candy: { src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom', say: ['There\'s bad pills going round. Sour, then sweet. They\'re not from my kids. My kids sell taffy, and you know what\'s in taffy? Taffy.'] },
        pills: { src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom', say: (S) => (S.quests.pills >= 5 ? ['One turned up Tuesday, by the bakery. Four of my kids sat on it till I got there. On the pill. Not on... not on a person.'] : ['They\'re not ours. They never were. They turn up already pressed, and nobody\'s seen... nobody ever sees who brings them.']) },
        candywood: { made: true, say: ['The candy forest? I\'d like to see that. Trees\'d be about my height.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['There\'s a ten-foot fence round the depot. If I stand on something, I can see over. It\'s mostly rust in there.'] },
      } },
    { id: 'pim', map: 'well', x: 15, y: 13, dir: 2, when: (S) => S.quests.pills >= 1, name: 'Pim', faction: 'families',
      look: { size: 's', skin: '#8a5a3c', hair: '#2a1c24', top: '#e0a030', legs: '#4a4152', cut: 'tuft' },
      talk: [(S) => [{ say: S.quests.pills >= 5 ? 'I got the joke! Last night! But I can\'t tell you it, \'cause you... you had to be a mushroom.' : 'Don\'t make me laugh! Don\'t. I\'ve got a stitch.', made: true }, { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]],
      shrug: 'Is that... hang on, is that the end of the joke?',
      about: {
        pills: { made: true, say: (S) => (S.quests.pills >= 5 ? ['I used to sell on this corner. Now I stand here and tell people what not to buy. It\'s a proper job.'] : ['It was only a little one. And he said go on. He kept saying it, go on, go on. I don\'t know what he looked like. He just... he looked like somebody saying go on.', 'The pill told me a joke. It\'s a really, hee, it\'s a really good one. I\'ve got all of it except the end.']) },
        candy: { made: true, say: ['I do taffy. I\'m brilliant at it. You don\'t have to say anything, you just pull it and people come.'] },
        candywood: { made: true, say: ['Is it true you can lick the trees in the candy forest?'] },
        redline: { made: true, say: ['This is my corner. That one\'s Mikey\'s. He\'s only standing on mine \'cause I\'m poorly.'] },
      } },
    { id: 'feywell', map: 'well', x: 19, y: 9, dir: 2, name: 'Somebody by the Well', faction: null,
      look: { size: 's', skin: '#a8c8b0', hair: '#5a7a5c', top: '#c9b0d8', legs: '#7a6a90', wings: true, ears: true, cut: 'leafy' },
      talk: meet('feywell', [
        { say: 'Do sit down. Not there. That is Grampus\'s seat.', src: 'Sessions/Session Four.md' },
        { who: '', say: 'There is nobody there.', src: 'Sessions/Session Four.md' },
      ], { say: 'Anywhere but Grampus\'s seat, if you would.' }),
      shrug: 'The Well might know. It hasn\'t said.',
      about: {
        well: { src: 'Player Materials/Player Primer.md', say: ['We were coming to it before there was a street. Before there was a here, if you want to be particular about it.'] },
        redline: { made: true, say: ['They laid their red bricks in a ring. Rings belong to the fey. You would think somebody might have asked us.'] },
      } },
  ];

  // ------------------------------------ The count. You can be wrong about somebody, and it's them who pays for it.
  // Where the money goes is open at the table, so nobody here finds out. What you prove is that it isn't the corner.
  const HANDS = { decimal: 'Decimal', blink: 'Blink', later: 'Later' };
  const sacked = (id, S, lines, sorry) => [...lines, { menu: [
    { label: 'I got it wrong. It wasn\'t you, and I\'ve come to say so.', if: () => S.flags.countShort, leave: true, then: [...sorry, { do: () => { S.flags['wrong:' + id] = true; S.flags.countBlame = S.flags.countShort = null; } }, { say: { decimal: 'Go and tell Deuce I\'m counting again. Tell him from now.', blink: 'Tell Deuce I\'m looking. He won\'t see me. That\'s how he\'ll know.', later: 'Tell Deuce I\'m on my way! Tell him I\'m there!' }[id] }] },
    { label: 'Leave.', leave: true },
  ] }];
  const rubysPencil = [{ who: '', say: 'It\'s a pencil, about an inch long, with the end chewed flat.', made: true }, { do: (S, api) => api.give('pencil') }, { say: 'She did the last three counts with that. She doesn\'t give people things. I\'d look after it.' }];
  const blameIt = (id, why) => ({ label: `${HANDS[id]}.`, if: (S) => !S.flags['wrong:' + id], leave: true, then: [{ say: why }, { menu: [
    { label: `I'm sure. It's ${HANDS[id]}. (Deuce will take them off the job)`, leave: true, then: [
      { do: (S) => { S.flags.countBlame = id; S.flags.countDay = today(S); } }, { say: `All right. ${HANDS[id]}'s off the bag, from tonight. I'll do it myself.` }, { say: 'If it comes back right in the morning, you get paid.' }, sleepOnIt] },
    { label: 'No. Let me think about it.', leave: true, then: [{ say: 'Good. Think.' }] },
  ] }] });
  const sleepOnIt = { menu: [{ label: 'Wait with him till morning.', leave: true, then: [{ do: (S, api) => { api.overnight(); } }, { who: '', say: 'You sit on the edge of the Well with Deuce. He doesn\'t say much. Somewhere around three in the morning he lends you his coat.', made: true }, (S, api) => countTalk(S, api)] }, { label: 'I\'ll come back tomorrow.', leave: true }] };
  function countTalk(S, api) {
    const f = S.flags, over = f.countDay !== undefined && today(S) > f.countDay;
    if (f.countBlame && !over) return [{ say: 'Bag goes up tonight. Come back in the morning.' }, sleepOnIt];
    if (f.countBlame) { f.countShort = true; return [
      { say: `Short. Forty, same as ever. I did ${{ decimal: 'the counting', blink: 'the watching', later: 'the running' }[f.countBlame]} myself last night, and I didn't rob me.` },
      { say: `So it wasn't ${HANDS[f.countBlame]}. And there's a kid sat in the street with nothing to do, wondering what they did.` },
      { who: '', say: 'He isn\'t angry with you. You\'d prefer it if he was.', made: true }, { say: 'Don\'t tell me you got it wrong. Go and tell them.' }]; }
    if (f.countBag) return over ? countSlip : [{ say: 'It\'s gone up. Two hundred and forty, and a button. Ruby\'s written it down. Now we wait.' }, sleepOnIt];
    return [{ say: Object.keys(HANDS).some((id) => f['wrong:' + id]) ? 'Again, then. Who\'s taking it?' : 'So? Who\'s taking it?' }, { menu: [
      { label: 'Nobody on the corner.', leave: true, then: [
        { say: 'And how d\'you know? They\'ll ask me upstairs, so I\'m asking you.', made: true },
        { menu: [
          { label: 'I counted the bag myself. It was all there.', if: () => f['good:decimal'], leave: true, then: [{ say: 'So it\'s right when it\'s tied.' }] },
          { label: 'That knot\'s only ever been tied once.', if: () => f['good:later'], leave: true, then: [{ say: 'So it\'s right when it gets to Ruby\'s door.' }] },
          { label: 'Blink watched it the whole way, and Blink isn\'t lying.', if: () => f['good:blink'], leave: true, then: [{ say: 'Blink can\'t lie. Blink told me what I was getting for my birthday.' }] },
          { label: 'They\'ve got honest faces.', leave: true, then: [{ say: 'Blink\'s got a face like a saucer. I counted that bag myself, after Decimal, so I happen to know you\'re right. But don\'t say that to anybody else.' }] },
        ] },
        { say: 'It goes up with two hundred and forty in it, and they say they got two hundred. "You must have tied it light," they say. Their word, and a load of kids\' word.', src: 'Lore/Factions.md#the-corner-crew' },
        { say: 'So I want something in tonight\'s bag that they can\'t say they never got.' },
        { menu: [
          { label: 'Leave Decimal\'s button in it.', leave: true, then: [
            { who: '', say: 'Deuce starts to say something, and stops. It\'s the nearest you\'ve seen him get to a smile.', made: true },
            { say: 'Two hundred and forty, and a button. And Ruby puts that in the book before it goes. "And a button." Go on, then.' }, { do: () => { f.countBag = true; f.countDay = today(S); } }, sleepOnIt] },
          { label: 'Put a rude note in it.', then: [{ say: 'Ruby\'s written that note. Ruby\'s written it about nine times. No.' }] },
        ] },
      ] },
      blameIt('decimal', 'Decimal. Who counted it out loud, in front of you.'), blameIt('blink', 'Blink. Who stood there and never went near it.'), blameIt('later', 'Later. Because he sneezed?'),
      { label: 'I\'m not sure yet.', leave: true, then: [{ say: 'Good. Come back when you are.' }] },
    ] }];
  }
  const countSlip = [
    { say: 'It\'s come down. Have a look at that.' },
    { who: '', say: 'He gives you a slip of very good paper, folded exactly in half. RECEIVED FROM THE CORNER, it says, in beautiful handwriting: 200. AND ONE BUTTON.', made: true, fx: 'page' },
    { say: 'They had that bag open on a table. They had all of it out. They found a button, and they were so careful, they wrote down the button. And they still put two hundred.' },
    { say: 'So it isn\'t us. It was never any of us.' }, { who: '', say: 'For a second or two he looks about fourteen, and you realise that he might be.' },
    { say: 'Ruby\'s got it in their own writing now. And she wants to know what you\'d do with it, seeing as you haven\'t got a corner.' },
    { menu: [
      { label: 'Show it to every corner. (They\'ll stop blaming each other, and upstairs will find out that you know)', leave: true, then: [{ do: (S) => { S.flags.countEnd = 'tell'; } }, { say: 'Then as of tonight there\'s not one thief on any corner in the Red Line. I\'ll send Later round. He\'ll be done by teatime.' }] },
      { label: 'Keep it, and say nothing. (Upstairs won\'t know that you know, and the corners will go on fighting)', leave: true, then: [{ do: (S) => { S.flags.countEnd = 'keep'; } }, { say: 'She thought you\'d say that. She\'s got a whole book of things she isn\'t saying.' }, { say: 'It\'s a bit hard on the kids, that\'s all.' }] },
    ] },
    { say: 'This is from me. Eight silver. Count it.' }, { do: (S, api) => { api.earn(800); S.flags.countDay = today(S); } }, { say: 'And this is from her.' }, ...rubysPencil,
    { do: (S, api) => { api.setQuest('count', 2); api.shift('families', 1, 'You proved that nobody on the corners is a thief.'); } },
  ];

  // The main job. Five places to decide about, and two more that somebody would rather you did not.
  const asked = ['well', 'bills', 'oldest', 'library', 'manor'], risky = ['lookout', 'kitchens'];
  const decided = (S) => asked.filter((id) => S.marks[id] === 'ink' || S.marks[id] === 'off').length;
  const drawn = (S, ids = asked) => ids.filter((id) => S.marks[id] === 'ink').length;
  const ready = (S) => S.quests.blank === 1 && decided(S) === 5 && drawn(S) >= 3;
  const notReady = (S) => (decided(S) < 5 ? `You've settled ${decided(S)} of the five places. You need all five before you can finish the map: the Well, Bill's block, the oldest street, the library and the manor.` : 'You\'ve decided on all five places, but the map\'s nearly empty. Draw in at least three of them, or all it shows is a brick road.');
  /** Hand the sheet over for good. `end` is who has it. */
  const handOver = (end) => ({ do: (S, api) => { S.flags.mapEnd = end; api.setQuest('blank', 2); } });
  const redline2 = [
    { id: 'mapmaker', map: 'square', x: 22, y: 9, dir: 0, name: 'Assistant mapmaker', faction: 'college',
      look: { size: 'm', skin: '#e2b48e', hair: '#5a4632', top: '#6d7fae', legs: '#3e4560', robe: true, specs: true, hold: 'map' },
      talk: [(S, api) => {
        const q = S.quests.blank || 0;
        if (q === 2) return [{ say: S.flags.mapEnd === 'college' ? 'Your map\'s with the engraver. We had to scrape \'Of no interest\' off the old plate first. It took us the whole afternoon.' : 'We hear you finished your map. We had to hear it from other people. It\'s gone in the records as weather damage.' }, askOr([])];
        if (q === 0) return [
          { say: 'We\'re redrawing the College\'s map of the City, and it\'s to be \'complete and correct\'. There\'s just the one little gap. It\'s, um, the Red Line.', src: 'Lore/Places/The Red Line.md', learn: ['maps'] },
          { say: 'None of us has actually been. We\'re not frightened! It\'s only that our map says \'of no interest\', and you wouldn\'t visit somewhere that\'s of no interest, would you?', made: true },
          { menu: [
            { label: 'I\'ll draw it.', leave: true, then: [
              { if: () => !api.has('map'), then: [{ say: 'You\'ll need something to draw on. Here\'s a copy of ours. It\'s slightly wrong in places.' }, { do: () => api.give('map') }] },
              { do: () => api.setQuest('blank', 1) },
              { say: 'Draw us five places in the Red Line and we\'ll pay two gold. It\'s more if you draw anything that people would rather you didn\'t. We never manage to get those ourselves.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'No.', leave: true },
          ] },
        ];
        if (!ready(S)) return [{ say: notReady(S) }, askOr([])];
        return [{ say: 'Is that it? Is it done? Please may I see?' }, askOr([
          { label: 'Hand over the map.', leave: true, then: [
            { who: '', say: () => (drawn(S, risky) ? `You unroll the map, but keep hold of one corner. You've drawn ${['', 'one place', 'two places'][drawn(S, risky)]} that somebody as good as asked you to leave off.` : 'You unroll the map, but keep hold of one corner. It\'s an honest map, and a careful one. You\'ve left off the places that somebody would mind.') },
            { menu: [
              { label: 'Give it to the College. (Two gold or more)', leave: true, then: [
                { say: () => (drawn(S, risky) ? 'Oh! Oh, you\'ve got a back door! We never get back doors. I\'m going to show everybody.' : 'No back doors? No. Well, it\'s very tidy. Two gold, as we agreed.') },
                { do: () => api.earn(2000 + 500 * drawn(S, risky)) }, handOver('college'),
                { do: () => api.shift('college', 1, 'You gave the College your map of the Red Line.') }, { do: () => api.shift('families', -1, 'People in the Red Line heard that you\'d mapped them for the College.') },
              ] },
              { label: 'Keep it.', leave: true },
            ] },
          ] },
        ])];
      }],
      shrug: 'If it isn\'t on the map, we couldn\'t possibly say.',
      about: {
        maps: { made: true, say: ['Well, \'Of no interest\' is three words. Drawing it properly would have been a week\'s work. You\'d have done the same.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: ['I\'ve never actually seen it. We\'re fairly confident it has streets.'] },
        bridge: { src: 'Sessions/Session Six.md', say: (S) => (S.flags.bridged ? ['Half the office says a train car counts as a bridge and half says it doesn\'t. We\'ve filed it under B for now.'] : ['It\'s fallen down, yes, but we\'re leaving it on the map. Taking it off is a great deal of work, and then somebody would only go and mend it.']) },
        college: { src: 'Lore/The College of Mages.md', say: ['Our office is in the College, under one of the staircases. Don\'t ask me which. Nobody\'s ever mapped the building.'] },
      } },
    { id: 'surveyor', map: 'well', x: 21, y: 13, dir: 1, name: 'Surveyor', faction: 'college', when: (S) => S.flags.mapEnd === 'college',
      look: { size: 'm', skin: '#f0cfae', hair: '#b88a4a', top: '#6d7fae', legs: '#3e4560', robe: true, hold: 'pole' },
      talk: [{ say: 'Take this end. Higher. Higher! You\'re standing where a shopfront might go.', made: true }, { say: 'Very handsome map, yours. We\'re just making sure that everything on it is really here.', made: true }],
      shrug: 'Hold still.', about: { maps: { made: true, say: ['You can\'t do a thing with a place until it\'s mapped. Afterwards... oh, you can do such a lot.'] } } },

    // ------------------------------------------------- the oldest street
    { id: 'doorman', map: 'oldest', x: 18, y: 7, dir: 0, still: true, name: 'Doorman', faction: 'families',
      look: { size: 's', skin: '#c08a62', hair: '#2a2024', top: '#2f2b3a', legs: '#2f2b3a', hat: 'cap', hatCol: '#7a2f3c' },
      talk: meet('doorman', [
        { say: 'Good day to you. It\'s Feast Week, so the Don\'s door is open to all. You\'ll be polite in there, won\'t you?', made: true, learn: ['don', 'feast'] },
      ], { say: 'Wipe your feet.' }),
      shrug: 'I only do the door, I\'m afraid. Do ask inside.',
      about: {
        don: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['Ask him whatever you like, he\'ll take any question. You\'ll be halfway home before you notice he didn\'t tell you a thing. It\'s beautiful to watch.'] },
        library: { made: true, say: ['According to the sign, it\'s a book mender\'s. If you should notice some books in there that don\'t need mending, kindly don\'t mention it.'] },
        feast: { src: 'Lore/Factions.md#feast-week', say: ['Nobody gets hurt in Feast Week. It\'d be terribly rude.'] },
      } },
    { id: 'nonna', map: 'parlour', x: 4, y: 2, dir: 0, name: 'Nonna', faction: 'families',
      look: { size: 's', skin: '#dca985', hair: '#e4dfe2', top: '#3a2f3e', legs: '#3a2f3e', robe: true, apron: true, cut: 'bun' },
      talk: meet('nonna', [
        { say: 'Guests! And nobody tells me! Come here, look at this face, there\'s nothing on it. Sit. You want candy spaghetti, or peppermint pasta?', src: 'Player Materials/People You\'ve Met.md#nonna' },
        { say: 'Well? The water\'s boiling, child, it won\'t wait for you.', made: true },
      ], { say: 'You\'re thinner than you were. Who\'s feeding you? Nobody. Sit, sit, and mind the pot.' }, [
        { label: 'Could Munge have a cork?', if: (S) => S.flags.corkWanted && !S.flags.corkGot, then: [{ say: 'For the big one\'s blunderbuss? At last, somebody with sense. Here\'s a good one, it\'s from the cognac. You take it to Munge, and tell him to eat something. He\'s wasting away.', made: true }, { do: (S) => { S.flags.corkGot = true; } }] },
        { label: 'I\'ll have the spaghetti.', then: [{ who: '', say: 'It\'s spaghetti, and it\'s candy, with garlic all through it and peppermint grated over the top. By about the third forkful you\'ve stopped arguing with it, and Nonna stands over you until you\'ve scraped the plate clean.', src: 'Player Materials/People You\'ve Met.md#nonna' }] },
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
          { check: { stat: 'ins', dc: 5, label: 'Put the cork in very, very gently', hurt: 'You dive for cover, and land on your elbow.', planned: true }, pass: [
            { who: '', say: 'You ease the cork into the blunderbuss\'s big flared muzzle, and it stays. Munge has been holding his breath the whole time. He lets it all out at once, and the jars rattle along the shelves.', made: true },
            { do: () => { S.flags.mungeCork = true; } }, { say: 'Now I\'ll always know which end is the bad one. Thank you. I was going to save this, but I\'d like you to have half.', mood: 'pleased' },
            { who: '', say: 'He snaps a candy bar in two with enormous care, and gives you the bigger half.' }, { do: () => { api.heal(1); api.shift('families', 1, 'You put a cork in Munge\'s blunderbuss.'); } },
          ], fail: [{ who: '', say: 'There\'s a loud pop, the cork smacks into the ceiling, and everybody in the parlour dives to the floor, except Slo Mo. Munge crawls about until he finds the cork, then holds it out to you in the palm of his hand.', made: true, fx: 'thunk' }] },
        ];
        return [
          ...(met ? [{ say: S.flags.mungeCork ? 'It\'s still got the cork in. I check it every morning.' : 'Hello again. I haven\'t broken anything today.', made: true }] : [
            { who: '', say: 'An enormous man has squeezed himself into the corner of the parlour, elbows tucked in so he won\'t knock anything over. His muscles have burst the sleeves of his shirt, and under his chin he\'s wearing a tiny red bow tie.', src: 'NPC Sheets/Munge.md' },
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
        crates: { src: 'Sessions/Session Two.md', say: ['Are the crates still up? I built those, with Pudge. He held the bottom, and I held the top. I\'d never made anything before. Mostly the boss asks me to break things.'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['I was meant to be minding Finnegan. A lot of people came in at the back, with guns and hammers, and I couldn\'t stop them. They took him. The boss isn\'t angry, but I think about it when I\'m trying to sleep.'] },
        party: { src: 'NPC Sheets/Munge.md', say: ['When I was hurt, one of them mended me. Her name is Iter. She put her hand on my arm, and she... is it warm in here? I would sit down, but I\'m not allowed on these chairs.'] },
        don: { src: 'NPC Sheets/Munge.md', say: ['I got lost when I was a boy, and the boss let me stay. That was seven years ago. I\'ve got a lot bigger since then, and he\'s never once said anything about how much I eat.'] },
        feast: { made: true, say: ['I help to carry the long table out. I carry it by myself, because then nobody\'s fingers get pinched.'] },
      } },
    { id: 'slomo', map: 'parlour', x: 3, y: 6, dir: 2, name: 'Slo Mo', faction: 'families',
      look: { size: 's', skin: '#d09a72', hair: '#2f2630', top: '#4a4668', legs: '#4a4668', cut: 'short', bulk: 3, tie: '#c8a03c', pin: true, codex: 'Slo Mo' },
      talk: [(S, api) => {
        const met = S.flags['met:slomo']; S.flags['met:slomo'] = true;
        const waited = S.flags.slomoOk;
        return [
          { who: '', say: waited ? 'Slo Mo nods at you. It takes a while.' : met ? 'Slo Mo\'s still drinking the same cup of tea.' : 'A broad man in a pinstripe suit is working through a cup of tea, with a candy bar lined up beside the saucer for afterwards. He\'s seen you come in. He takes another sip, and doesn\'t say a word.', src: 'Player Materials/People You\'ve Met.md#slo-mo' },
          { menu: [
            { label: 'Say hello.', then: [{ say: 'Hello.' }, { say: 'People always say it first. Then I say it.', made: true }] },
            { label: 'Wait for him to go first.', if: () => !S.flags.slomoOk, leave: true, then: [
              { who: '', say: 'You wait. Slo Mo waits. Behind you, Ziggy cracks. "Hey, get on with it, the pair of you! I\'m getting old!"', made: true }, { who: '', say: 'You go on waiting. The cat gets up, pads all the way round the parlour, and curls up again where it started.' },
              { who: '', say: 'At last Slo Mo sets down his tea. He picks up a candy bar, snaps it in two, and slides half of it across to you.' }, { say: 'Not bad. That one\'s caramel.' },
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
          { who: '', say: 'The parlour\'s all old red leather and sweet smoke. In the best chair, in a white suit with a black collar, the Don is puffing on a cigar that smells of sugar plums. He doesn\'t get up, but he waves you to the seat by the fire.', src: 'NPC Sheets/Don Aldo Zuccaro.md' },
          { say: 'You came in by the front door, in Feast Week, and you didn\'t bring a weapon! Somebody raised you properly, my friend. Where are your people from? No, let me guess. The coast.', src: 'Lore/Factions.md#feast-week' },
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
                  { who: '', say: 'He goes over it street by street until he finds his own house, and he beams, and taps it with one finger. Then he lays the map across the coals, and the two of you watch it curl up and burn to ash.', fx: 'crackle' },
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
        const open = met ? [{ say: 'Still open! We\'re always open. I wouldn\'t know how to shut.' }] : [
          { say: 'This is a library! Don\'t tell anyone. No, do. Tell everyone.', src: 'Lore/Places/The Red Line.md' },
          { say: 'Take one, take that one. You needn\'t bring it back, but we\'ll want to know who you gave it to next.', made: true },
        ];
        if (S.flags.mapEnd === 'library') return [{ say: 'We printed forty of your map! One woman found a street on hers she\'d never heard of, and it\'s next door to her own. Right next door!' }, askOr([printIt])];
        return [...open,
          { if: () => S.quests.blank === 1 && !S.flags.errataAsked, then: [
            { say: 'Is that a map? Wait, no, is that a map with us on it?', made: true },
            { say: 'For as long as anyone can remember, we\'ve been three words on the map. No streets, no people. Half of us have never even been round to see the other half.', made: true },
            { do: (S2) => { S2.flags.errataAsked = true; } },
          ] },
          askOr([
            printIt,
            { label: 'Talk about your map of the Red Line.', if: () => ready(S), leave: true, then: [
              { say: 'We can\'t pay, there isn\'t any money. We\'d print it, though! Everyone on it gets a copy, and anyone who doesn\'t want to be on it only has to say, and we\'ll take them off.' },
              { menu: [
                { label: 'Give it to the library. (No pay. They\'ll print it for everyone)', leave: true, then: [
                  { if: () => drawn(S, risky) > 0, then: [{ who: '', say: 'Errata runs a finger over the map, stops, and reaches for a knife. It takes a minute to scrape one thing off without tearing the paper. "Not that. If we print that, people could get hurt."' }, { do: () => { for (const id of risky) if (S.marks[id] === 'ink') S.marks[id] = 'off'; } }] },
                  { who: '', say: 'The press is already clanking away before you\'ve let go of the map.', fx: 'press' }, handOver('library'),
                  { do: () => api.shift('families', 1, 'You let the library print your map for everyone in the Red Line.') }, { do: () => api.shift('homesteaders', 1, 'A copy of your map got all the way to Squishnestashire.') },
                ] },
                { label: 'I\'m still thinking.', leave: true, then: [{ say: 'Good. That\'s what the chairs are for.' }] },
              ] },
            ] },
          ]),
        ];
      }],
      shrug: 'Oh, we\'ve got a book on that! It\'s out. It\'s been out a while.',
      about: {
        chits: { made: true, say: (S) => ((chitSettled(S) && { people: ['A College student turned up! A chit had told them to come and ask somebody who lives here. To ask! Us!', 'We thought it was a raid, of course. They stayed for soup.'], sedge: ['Somebody at the College answers letters about the Red Line now. Got two things wrong, and then wrote back to ask us which two. Which two! I\'ve been showing everybody that letter.'], book: ['Anyone can read the College\'s book about the Red Line now, so anyone can argue with it. I\'ve already filled up the margins.'] }[S.flags.chitTo]) || ['A chit\'s a bit of paper, and what\'s written on it comes true. Well, I make bits of paper. I don\'t think about it. No, I do, most nights.']) },
        library: { src: 'Lore/Places/The Red Line.md', say: ['We lend books. All right, and we do a bit of organising, hardly any. Last month we got a whole staircase of neighbours to agree about a light bulb. All of them!'] },
        redline: { made: true, say: ['People say the red bricks are a road, so they walk along them. Well, you can walk across a road too, can\'t you? Straight across! People forget that.'] },
        families: { made: true, say: ['We lend to all five families, no favourites! The Butchers are very overdue.'] },
        millbank: { src: 'Lore/Factions.md#the-millbanks', say: ['Winnie comes in, the young one. Reads standing up, like somebody\'s about to call her home. She\'s been through everything we\'ve got on her grandmother.'] },
        maps: { made: true, say: ['A map is a list of who counts.'] },
        war: { src: 'Sessions/Session One.md', say: ['There\'s a shelf for it. It\'s a good shelf, I dust it. Nobody\'s brought me anything to put on it yet.'] },
      } },

    // ---------------------------------------------------------- the manor
    { id: 'winnie', map: 'manor', x: 19, y: 10, dir: 2, name: 'Winnie Millbank', faction: 'families',
      look: { size: 's', skin: '#f2cba9', hair: '#7a3f2a', top: '#4f7a8c', legs: '#3b4a5c', cut: 'long' },
      talk: [(S, api) => {
        const met = S.flags['met:winnie']; S.flags['met:winnie'] = true;
        const sign = S.heard['sign:square:25,18'], old = S.heard['oldmunchkin:ceding'], knows = sign && old;
        const open = met ? [{ say: 'You came back. People say they will, and then they don\'t.' }] : [
          { say: 'You came all the way up the drive! Everyone else stops at the gate and takes their hat off. It\'s awful. Come here.', made: true, learn: ['millbank'] },
        ];
        if (S.flags.mapEnd === 'winnie') return [{ say: 'I hung your map in the dining room. Grandmother\'s moved to the other side of the table so she needn\'t look at it. Good.' }, askOr([])];
        return [...open, askOr([
          { label: 'Talk about your map of the Red Line.', if: () => ready(S), leave: true, then: [
            { say: 'It\'s wrong. It stops at the red bricks, and we didn\'t.' },
            { if: () => !knows, then: [
              { if: () => !sign, then: [{ say: 'The Red Line used to be a third bigger. Don\'t take my word for it. Cross the red bricks to the square and find the street sign that says MILLBANK. That\'s outside the Red Line now.', learn: ['ceding'], src: 'Lore/Factions.md#the-millbanks' }] },
              { if: () => !old, then: [{ say: 'Ask the old Munchkin by the river about the third of the Red Line we gave away, then come back to me. Sorry, but your map isn\'t finished until you\'ve heard about it.', learn: ['ceding'] }] },
            ], else: [
              { who: '', say: 'You tell Winnie what the old Munchkin by the river said, and about the Millbank street sign, and how somebody\'s been keeping it scrubbed.' },
              { say: 'Me. I clean it. Now draw the old border and the new one, both on the same map, so nobody can look at one without seeing the other.' },
              { menu: [
                { label: 'Draw the old border, and give her the map. (One gold)', leave: true, then: [
                  { who: '', say: 'You spend the rest of the afternoon drawing. The old border runs out past the square and keeps going before it turns for home, and it uses up a good deal more ink than the new one.', fx: 'ink' },
                  { say: 'There. Now you can see that somebody did this.' },
                  { do: () => api.earn(1000) }, handOver('winnie'), { do: () => api.shift('families', 1, 'You drew the old border on your map for Winnie Millbank.') },
                  { say: 'Grandmother\'s going to be so quiet about this.' },
                ] },
                { label: 'I need to think.', leave: true, then: [{ say: 'All right, think. But then do it. Everyone in my house is still thinking.' }] },
              ] },
            ] },
          ] },
        ])];
      }],
      shrug: 'I don\'t know. I hate that. Ask me again tomorrow.',
      about: {
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: ['We gave away a third of the Red Line, with people still living on it. Some of them were us.', 'They say it kept the peace. I\'ve asked them whose.'] },
        millbank: { made: true, say: ['We\'ve got stamped deeds for our land. Ours is the only house in the Red Line that\'s where the Castle thinks it is.'] },
        library: { made: true, say: ['I go because they argue. Out loud! Here, if you disagree with somebody it all goes quiet, and then there\'s lunch.'] },
        redline: { src: 'Lore/Factions.md#the-millbanks', say: ['They named us the Red Line, after the wall. Imagine doing that to a whole country. You\'d be from Fence.'] },
        ruby: { made: true, say: ['I want to meet her. I\'m told it would \'attract attention\'. Good!'] },
      } },
    { id: 'mrsmillbank', map: 'manor', x: 12, y: 7, dir: 1, name: 'Mrs Millbank', faction: 'families',
      look: { size: 's', skin: '#f0d2b8', hair: '#eeeae6', top: '#8a86a8', legs: '#8a86a8', robe: true, cut: 'bun' },
      talk: [(S) => { const met = S.flags['met:mrsm']; S.flags['met:mrsm'] = true; return (S.flags.mapEnd === 'winnie'
        ? [{ say: 'My granddaughter has hung your map in the dining room. It is very nicely drawn. Good afternoon.' }]
        : met ? [{ say: 'How nice. It is you again.' }] : [{ say: 'Welcome. We have so few visitors, and fewer still who take an interest in the family.', src: 'Lore/Factions.md#the-millbanks', learn: ['millbank'] }]).concat(askOr([])); }],
      shrug: 'What an unusual question. Have you seen the hedges?',
      about: {
        chits: { src: 'Mechanics/Items and Equipment.md#ways-and-means-chits', say: ['The family has always found chits most useful. So many of them arrive with our name already filled in.', 'One simply stays on good terms with the people who write them. One sends a card.'] },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: ['That was all a very long time ago. It was a very long table, too. One could hardly see who was at the other end.', 'Somebody at that table had to be the one to say yes. I hope you never have to be good at it.'] },
        millbank: { src: 'Lore/Factions.md#the-millbanks', say: ['There have always been Millbanks. One tries to go on being one.'] },
        families: { made: true, say: ['There are some gentlemen in business nearby. They raise their hats to one, and one asks after their mothers. It works very well.'] },
        maps: { made: true, say: ['On the whole, one has found it rather peaceful to be left off them.'] },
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
            { who: '', say: 'You tell him about the broken bridge over the river, and the fifteen-foot gap in the middle of it.', src: 'Sessions/Session Six.md' },
            { say: 'A bridge? Out of one of my cars? Give over. A car\'s only a big stone basin that doesn\'t want to touch the ground.' },
            { who: '', say: 'He hears himself say it, and stops. Then he turns towards the river, and his lips start moving as he does the sums.' },
            { do: () => api.setQuest('bridge', 1) },
            { say: 'I can\'t give you one. They\'re all counted. But I\'m a car short, and I know where it is. Bramblebeard\'s got it down at the docks, with a tablecloth on, the cheeky beggar.', mark: ['bridge'], learn: ['bramblebeard'], made: true },
            { say: 'Or there\'s tonight\'s train. His pirates\'ll be after the last car, they always are. If somebody happened to be sat in it when they came, they might not get it.' },
          ] }]),
        ];
        if (q === 1) return [{ say: 'Oh, it\'s you. Well? Have you got my car back?' }, askOr([
          { label: 'Ask him to lend you one of his. (Charisma)', if: () => S.flags.phinDay !== day, then: [
            { do: () => { S.flags.phinDay = day; } },
            { check: { stat: 'cha', dc: 8, faction: 'mechanics', label: 'Talk Phineas round', hurt: 'Phineas gives you his answer at the top of his voice, right in your ear.', planned: true },
              pass: [{ say: 'I count those cars every night, you know. Every morning and all. I\'ve never once been out.' }, { say: 'So I must\'ve counted wrong today, because there\'s one too many, over by the points. Go on, take it, before I count again.' }, { do: () => { S.flags.car = 'lent'; api.setQuest('bridge', 2); } }],
              fail: [{ say: 'No. They\'re good cars, and they\'ve all got somewhere to be. Ask me again tomorrow, though. I\'m not made of stone.' }] },
          ] },
          { label: 'Say you are the car inspector. (A lie)', if: () => S.flags.phinDay !== day, then: [
            { do: () => { S.flags.phinDay = day; } },
            { who: '', say: 'You ask to see his figures, in your deepest voice, and fix your eyes on a spot just above his head, the way you\'re sure inspectors do.', made: true },
            { check: { stat: 'cha', dc: 8, faction: 'mechanics', label: 'Pretend to be the car inspector', hurt: 'You step back to look more important, and bark your shin on a rail.', planned: true, lie: true },
              pass: [{ who: '', say: 'He\'s on his feet before you\'ve finished the sentence, jamming on his best hat. He marches you round the whole yard, counting every car out loud and giving each one a pat as he goes by.' }, { say: 'Now, that one by the points, that\'s not one of mine, inspector. Never seen it before in my life. You\'d be doing me a kindness if you took it away.' }, { do: () => { S.flags.car = 'lent'; api.setQuest('bridge', 2); } }],
              fail: [{ say: 'We\'ve not got an inspector! I\'ve been asking for one for years. If they\'d sent one, I\'d have had the kettle on.' }, { say: 'Go on, hop it. Try me again tomorrow, and wear a better hat.' }] },
          ] },
          { label: 'Put me on tonight\'s train. (You\'ll fight the pirates)', then: [
            { do: () => api.untilDark() },
            { who: '', say: 'You curl up in a stone cargo car, under a sack that reeks of onions. It\'s an hour before the train pulls out. You\'re another hour down the line when a pirate drops out of the dark and lands right on top of you.', fx: 'carhum' },
            { battle: 'pirates',
              win: [{ who: '', say: 'One by one the pirates let go and tumble off down the line, and the last of them gives you a cheery wave as he shrinks into the dark. It\'s dawn, and your breath\'s fogging, by the time your car glides back into the depot.' }, { do: () => api.overnight() }, { say: 'That\'s one Bramblebeard had off me last month! Look, it\'s still got my chalk on. Oh, come here, you beauty. Go on, get it down to the river before I go soft and keep it.' }, { do: () => { S.flags.car = 'taken'; api.setQuest('bridge', 2); } }],
              lose: [{ do: () => { api.overnight(); api.carriedOut('depot', 18, 10, 2); } }, { say: 'Put you off at the points, did they, the pirates? And folded your coat for you. They always fold the coat. I\'d sooner they were rude.' }] },
          ] },
        ])];
        if (q === 2) return [
          { say: 'Right. Runes under the car, runes on the two broken ends, and they can\'t stand each other, so up she stays. That\'s all a railway is, is that. Isn\'t it grand?', src: 'Lore/New Squishnesta.md#the-trains' },
          { say: 'Bartholomew\'s the engineer. He\'d have done this in his sleep, and talked all the way through it. Any road. I\'ll hold the lamp, you hold the chalk.' },
          { menu: [
            { label: 'Do it now. (It\'ll take all night)', leave: true, then: [
              { check: { stat: 'int', dc: 6, label: 'Chalk the sigils', hurt: 'You pinch your fingers between the car and the bridge.', planned: true },
                pass: [{ who: '', say: 'The car slides into the gap, snug as a foot in a slipper, and the bridge is whole again. It floats there humming, with the river running along underneath.', fx: 'carhum' }],
                fail: [{ who: '', say: 'The car goes in crooked, gives a horrible wobble, and holds. It\'s a perfectly good bridge, so long as you lean.', fx: 'carhum' }] },
              { do: () => { S.flags.bridged = true; if (S.flags.car === 'won') S.flags.tableGone = true; api.setQuest('bridge', 3); api.earn(500); api.overnight(); return api.travel('square', 3, 12, 2, 'Six dwarves and you, hard at it till nearly dawn, with one lamp and one flask of tea to go round.'); } },
              { who: '', say: 'Morning, and the mist\'s coming up off the river. Phineas is sitting on the bank with the lamp between his boots, still lit, gazing at the bridge.' },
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
        if (q === 3) return [{ say: ({ paid: 'It\'s on my pay slip, look. "Six hours, moon." I\'ve had a bath, and I\'ve been to bed, and I took the pay slip with me.', off: 'We took our six hours off, the whole shift, all at once. I slept through every minute of mine. I don\'t think anybody\'s ever given me anything so nice.', clock: 'You got that clock put right, and it was home time. It\'d been home time for more than a week, and there we all were, still holding things.' })[S.flags.hoursEnd], made: true }, askOr([])];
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
        crates: { made: true, say: ['We have our dinner on that staircase in the warehouse. It\'s the only rise any of us has ever had out of this depot.'] },
      } },
    { id: 'ottar', map: 'depot', x: 20, y: 12, dir: 0, name: 'Ottar', faction: 'mechanics', when: (S) => S.quests.hours !== 3,
      look: { size: 'd', skin: '#e0b090', hair: '#e8cc78', top: '#5a4a3a', legs: '#3b3a48', beard: '#e8cc78', hat: 'cap', hatCol: '#4a5a6a', bird: true },
      talk: [{ who: '', say: 'Ottar\'s fast asleep on his feet, eyes wide open, snoring softly. A small bird has tucked its head under its wing and nodded off on his hat.', made: true }, { say: 'Mind the points.' }, { who: '', say: 'He doesn\'t wake up.' }] },
    { id: 'tock', map: 'depot', x: 23, y: 9, dir: 0, name: 'Mr Tock', faction: 'mechanics',
      look: { size: 'm', skin: '#f0d2b4', hair: '#5a5048', top: '#e8e4dc', legs: '#3a3a44', specs: true, cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.hours || 0, day = Math.floor(S.clock / 24), met = S.flags['met:tock']; S.flags['met:tock'] = true;
        const end = (how, copper, ...more) => [...more, { do: () => { S.flags.hoursEnd = how; api.setQuest('hours', 3); api.earn(copper); api.shift('mechanics', 1, 'You got the depot\'s night shift the six hours they were owed.'); } },
          { who: 'Dagny Coalbright', say: 'Ottar. Ottar. OTTAR. It\'s all right. You can lie down now.' }, { who: '', say: 'Ottar folds up where he stands, all in one go, and somebody tucks a coat round him. The little bird flutters back down and settles on his boots.' }, { who: 'Dagny Coalbright', say: `The shift had a whip-round for you. It's ${copper} copper. I was going to make a speech, but I'm going to bed. Thank you.` }];
        if (q === 3) return [{ say: ({ paid: 'I\'ve drawn a new box on the form, and it says "Moon". It\'s there if anybody should need it, and I hope very much that nobody ever does.', off: 'The night shift has had its six hours off. I had to give a reason, so I\'ve written it down as weather.', clock: 'The clock\'s correct now. I\'d been having my breakfast at lunchtime ever since the moon stopped, and I\'d put it down to nerves.' })[S.flags.hoursEnd], made: true }, askOr([])];
        if (q !== 2) return [{ say: met ? 'The pay office is open, do come up to the hatch. If it\'s about the six hours, I\'m afraid that the answer\'s on the clock.' : 'This is the pay office, and I\'m Mr Tock. If it\'s on the clock, I pay it. If it isn\'t on the clock, then it didn\'t happen, and we can all sleep at night.', made: true, learn: ['hours'] }, askOr([])];
        return [
          { who: '', say: 'You unload your evidence onto the counter: Bambi\'s loaf, which lands like a brick, Mrs Millbank\'s pressed flower, and Blink\'s paper, signed "A Lamp Post". Mr Tock nudges them into a straight line with the tip of his pen.', made: true },
          { say: 'So a baker, a lady and a piece of street furniture all say that the moon stood still for six hours. Oh dear. My clock says that it didn\'t, you see, and I set that clock myself.' },
          { menu: [
            { label: 'Ask him to write "six hours, moon stopped" on the timesheet. (Charisma)', if: () => S.flags.tockDay !== day, leave: true, then: [
              { check: { stat: 'cha', dc: 7, faction: 'mechanics', label: 'Talk Mr Tock into it', hurt: 'You bang your elbow on his counter, making your point.', planned: true }, pass: end('paid', 200, { say: 'But there isn\'t a box for the moon.' }, { who: '', say: 'You say nothing. Mr Tock peers over one shoulder, then the other. He slides a ruler out of the drawer and, ever so slowly, with his tongue between his teeth, he draws one.' }, { say: 'There. Six hours, at the night rate. Goodness, my heart\'s going. Please don\'t tell anybody that I can do that.' }),
                fail: [{ do: () => { S.flags.tockDay = day; } }, { say: 'I\'m so sorry, but there isn\'t a box on the form for "moon". There won\'t be one tomorrow, either, but do come back and ask me. I\'d feel better if somebody did.' }] },
            ] },
            { label: 'Ask for six hours off for them, instead of the money.', leave: true, then: end('off', 120, { say: 'Time off? Oh, but I can give them time off! There\'s a box for that, look, just here. Nobody\'s ever asked me for it before.' }) },
            { label: 'Ask him what he sets the clock by.', if: () => S.flags.clockSeen, leave: true, then: end('clock', 300, { say: 'By the moon, of course. Every night at ten, when it\'s just over the...' }, { who: '', say: 'He peers up at the clock, then out at the sky. Off come his spectacles, and he polishes them for far longer than they need. He hooks them back on, one ear at a time, and looks at the clock again.' }, { say: 'Then this clock\'s been six hours slow since the moon stopped. Everybody in this yard has been six hours late for more than a week, and so have I. Oh, those poor people.' }, { who: '', say: 'Mr Tock winds the big hands forward six hours, and the clock strikes home time. All over the yard, forty people put down whatever they\'re holding.', fx: 'townbell' }) },
            { label: 'Come back later.', leave: true },
          ] },
        ];
      }],
      shrug: 'I\'m afraid that isn\'t a pay matter. I wish it were. I\'d know where to look it up.',
      about: {
        hours: { made: true, say: ['I\'ve nothing against the night shift, they\'re very good people. But if I pay them for what the sky does, where does it stop? The next person would come in with a sunset.'] },
        moon: { made: true, say: ['The moon isn\'t on the payroll. I did check, in case we owed it anything.'] },
        trains: { made: true, say: ['Every car that leaves this yard goes down in my book, and so does every car that comes back. I\'ve been asked not to mention that the two totals don\'t always match.'] },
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
                    win: [{ say: 'Did you see that? Did everybody see that? At my own table! No, no, leave me, I\'m going to lie down here now. I was going to anyway. Lovely bit of deck.' }, { who: '', say: 'His crew whisk the tablecloth off the car, take a corner each and walk in to meet one another, folding it the way their mothers taught them. One of them shakes your hand.' }, { do: (S2, api) => { S2.flags.car = 'won'; S2.flags.tableBare = true; api.setQuest('bridge', 2); } }],
                    lose: [{ who: '', say: 'You wake up next morning with your head pounding and your tongue still coated in honey. There\'s a tooth in your pocket. You count your own, carefully, with a finger, and then count them again. They\'re all there.', src: 'Lore/Factions.md#the-bootleggers' }, { do: (S2, api) => { api.overnight(); } }, { say: 'You went down like a gentleman. Slid, really. It was beautiful, we all stood up. Same again tonight?' }] },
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
    eager: [{ who: 'A child', say: 'MUM! MUM! IT\'S THE MEAT!' }, { who: 'Mum', say: 'Well, let them in! Oh, not in those boots!' }, { who: '', say: 'Somebody passes you two biscuits and you eat them on the doormat, boots and all.' }],
    polite: [{ who: 'A hand', say: 'We don\'t owe anybody anything.' }, { who: '', say: 'The hand whisks the parcel inside. A moment later it\'s back, holding out a jar of buttons.' }, { who: 'A hand', say: 'I\'m not paying you. They\'re only buttons.' }],
    dark: [{ who: 'Through the door', say: 'Leave it on the step.' }, { who: '', say: 'You set it down and walk off. You\'re nearly at the corner when the door creaks open behind you.' }, { who: 'Through the door', say: 'Is Bill all right? Only... tell him the leg\'s held. The one he fixed.' }],
    pickles: [{ who: 'An old couple', say: 'Ooh, is it Feast Week already?' }, { who: 'An old couple', say: 'Bill never forgets us. Say thank you. No, say it was tough! He likes to have something to worry about.' }],
    grudge: [{ who: 'A man in a doorway', say: 'From Bill? We\'ve not spoken in four years, me and Bill.' }, { who: '', say: 'He stares at the parcel for a long time. He doesn\'t hand it back.' }, { who: 'A man in a doorway', say: 'What cut is it?', src: 'Lore/Factions.md#feast-week' }],
  };

  // --------------------------------------------------------------- people
  // Robert tells one of these per ale, newest first. `s` is the session that
  // made it public; nothing later than asOf.session is told.
  const rumours = [
    { s: 0, src: 'Lore/New Squishnesta.md',
      text: 'Nobody can tell you what happened to Old Squishnesta. My cousin says there never was one.' },
    { s: 0, learn: ['party', 'finnegan', 'floor'], src: 'Sessions/Session Zero.md',
      text: 'Four strangers took a job off that Finnegan, over in Hamlet. Don\'t ask me what the job was, but you should see what they did to the tavern floor.' },
    { s: 0, src: 'Sessions/Session Zero.md', mark: ['caves'],
      text: 'Two people walked out of the caves under the Castle. Days, they\'d been down there. She was leading him by the hand, and he was grey with ash, all of him, head to foot. People don\'t come back out of there.' },
    { s: 1, learn: ['war'], src: 'Sessions/Session One.md',
      text: 'Two years we\'ve gone short for this war. Three, some of us. So I asked who we\'re fighting, and do you know, not one person could tell me?' },
    { s: 3, src: 'Sessions/Session Three.md', mark: ['depot'],
      text: 'There was shooting at the old depot, right out on the far edge of the Red Line. Ask anybody official and they\'ll start talking about the weather.' },
    { s: 5, learn: ['sky'], src: 'Sessions/Session Five.md',
      text: 'The night of that party at the College, the whole sky lit up and a great white dome came down over the City. All of it, end to end. Has the College said a word about it? Have they ever?' },
    { s: 6, src: 'Sessions/Session Six.md', mark: ['bridge', 'college', 'castle'],
      text: 'The road from the College to the Castle, and the bridge over the Brightwater, both blown up the same night. Now, that\'s two charges, in two different places. Whoever did that knew what they were about.' },
    // Eight and Nine happened under the College and behind its doors. Nobody in a tavern knows.
    { s: 10, learn: ['moon'], src: 'Sessions/Session Ten.md',
      text: 'Did you see the Moon? She went full while we were all stood there watching. Then she went dark, all but one little point, and a light came down, right onto the College.' },
    { s: 10, src: 'Sessions/Session Ten.md',
      text: 'There was a comet too, you know, the same night the Moon went funny. Everybody forgets the comet. Ever so faint, it was. Too faint. They say somebody had been meddling with it.' },
    { s: 11, learn: ['geese', 'party'], src: 'Sessions/Session Eleven.md', mark: ['lastfarm', 'lake'],
      text: 'Two horses went by the last farm with no wagon behind them, and next thing there\'s trouble with the geese up at the lake. The giant ones, I mean. You wouldn\'t catch me going up there.' },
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
      talk: [(S, api) => oskTalk(S, api)],
      shrug: 'Couldn\'t tell you. I know the one river, and that\'s got two names.',
      about: {
        redline: { src: 'Lore/Places/The Red Line.md', say: ['Munchkinland. My gran called it that, and so did her gran.', 'Somebody lays a red brick road round us, and next thing we\'re all named after the road.'], learn: ['ceding'] },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: (S) => (S.align.families >= 2 ? ['Munchkinland was a third bigger, once. Then the Millbanks agreed to give some up, to keep the peace, and one day there\'s a new border and that third\'s on the wrong side of it.', 'There\'s a Millbank Street out there still. That\'s all that\'s left of us on that side, one street, and it\'s got the name of the ones who signed it away.'] : ['It was a third bigger once, Munchkinland. Then one day there\'s a new border laid down, and that third\'s on the outside of it.', 'To keep the peace, they said. You ask who got to keep what.']) },
        bridge: { src: 'Sessions/Session Six.md', say: ['I heard it go. Great big bang. I thought, that\'s the College again, and I went on with my tea.', 'Sixty years I\'ve fished this bank. Now I cast out and I catch bridge.'] },
        maps: { made: true, say: (S) => (S.flags.oldName ? ['It says Brightwater on yours now. I\'d call that finished.'] : ['Does it say Brightwater on it? No? Then they\'ve not finished it.']) },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Free meat on feast days, that\'s Bill. Never seems to remember you owe him for it.', 'You don\'t forget. That\'s how it works.'], learn: ['families'] },
        families: { src: 'Player Materials/Player Primer.md#names-everyone-knows', say: ['There\'s five of them. And I\'d not say even that much anywhere near the Castle.'] },
        candy: { src: 'Lore/Places/The Red Line.md', say: ['Once a year, we had it, at harvest. You\'d make it last.', 'Now look at it, lying about all over the street. Go on, you tell me that\'s a treat.'] },
      } },
    { id: 'student', map: 'square', x: 19, y: 9, dir: 0, name: 'College student', faction: 'college',
      look: { size: 'm', skin: '#f1d2b0', hair: '#e9e2a8', top: '#3b5fa8', legs: '#3b5fa8', robe: true, ears: true },
      talk: meet('student', [
        { say: 'They don\'t cancel gravity, you know. The trains. Everyone says they do!', learn: ['trains'], src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'Oh, and don\'t ever cross a mage. If one rips you to shreds, everybody\'ll just say it was your own fault.', src: 'Lore/New Squishnesta.md' },
        { say: 'Exams soon. You can\'t get a seat in Divination just now, and all the other schools have gone dead quiet.', mark: ['college'], src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
      ], { say: 'I\'m revising. This is me revising.', made: true }),
      shrug: 'That\'s not on the reading list.',
      about: {
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['So a chit\'s a slip of paper, you write what you want, and it gets brought to you. Exactly what you wrote, though, so, um, word it properly. Please.', 'Never sign one you haven\'t read. And if it\'s a long one, read it, and then still don\'t sign it.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['Right, so, runes under the car, runes on the track, and they repel each other. Then a little push of evocation. Not a big push! And off it goes.', 'And they don\'t float! They\'re falling, the whole time, and the track just keeps stopping them.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Six schools, a spire each, and one quad in the middle that we all share. Oh, and the library, you don\'t browse, nobody browses. You write a chit and they bring you the book.', 'It works the other way too. If your book\'s overdue, they send somebody to find you.'] },
        castle: { src: 'Lore/Places/The Castle.md', say: ['That\'s next door to us. They\'ve got the crown. We\'ve got the stairs, though. So many stairs.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['There was a party in the quad. Then a flash, a huge one, everything went white. And then there was a dome, over the whole city. Just, there.', 'They told us it was a College matter. I\'m in the College! I live there! And that\'s all anybody would say.'] },
        moon: { src: 'Sessions/Session Ten.md', say: ['I was looking right at her, and she just went full. All at once. You can\'t revise for that.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: ['That\'s by our own mapmakers. \'Complete and correct\', they call it.', 'They\'ve put \'of no interest\' on that corner, the whole Red Line. I mean, I\'ve never been either, so...'], mark: ['redline'] },
        bridge: { src: 'Sessions/Session Six.md', say: ['It came down the same night as the road. Now I have to go right round past the Tanners to get to lectures, and I was always late anyway.'] },
      } },
    { id: 'farmer', map: 'square', x: 28, y: 11, dir: 2, name: 'Homesteader', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#6b4423', top: '#7c9a3d', legs: '#5a4630', hat: 'straw' },
      talk: meet('farmer', [
        { say: 'Hello! I\'m up from Squishnestashire with a load of squash. They put it on the train cars out our way, and it floats right into the City.', learn: ['trains'], src: 'Lore/Places/Squishnestashire.md' },
        { say: 'They don\'t stop for us, mind. I\'ve a cousin two villages over, and if I want to see her I walk. Still, we mostly like to be left alone, so.', mark: ['station'] },
      ], { say: 'Want a squash?' }),
      shrug: 'I don\'t know. I grow squash.',
      about: {
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['They all go out from the City, like the spokes on a wheel. There\'s not one goes from a village to the next village.', 'I asked a railway official once, was it an accident, them all going that way? He wrote my name down.'] },
        seaside: { src: 'Sessions/Session Five.md', say: ['There\'s a beach there, at Seaside. My sister\'s got a picture of it. That\'s the nearest any of us has been.'] },
        stops: { made: true, say: ['It\'s not got a name, my village. It\'s just Second Stop, South-west. Folk ask where I\'m from and I say \'south-west\', and they\'re off before I\'ve got to \'second\'.'] },
        station: { made: true, mark: ['seaside'], say: ['North end of town. Every squash you\'ve ever seen in this City came in through there. Some of them were mine!', 'There\'s a line to Seaside goes from there, too. I\'ve never been on it.'] },
        hamlet: { src: 'Lore/Places/Hamlet.md', say: ['That\'s the only one of our villages the City ever bothered to name. And it\'s not even a township now.'], learn: ['township'] },
        township: { src: 'Lore/Places/Hamlet.md', say: ['Hamlet was one, till they dissolved it. That\'s not twenty years back. And nobody came out to tell them. They got a letter.'] },
        war: { src: 'Sessions/Session One.md', say: ['Takes a third of our squash, the war. I\'ve never seen it.', 'I\'ve seen the forms.'] },
        geese: { made: true, say: (S) => (S.quests.goose >= 5 ? ['Hang on. The goose. That was you? A man told me all about it, and he\'d heard it on the squash train! Here, have a squash.'] : ['Geese I don\'t mind. The ones at the lake, though? I wouldn\'t call them geese. I\'d call them weather.']), mark: ['lake'] },
        maps: { made: true, say: ['There\'s the City, look, and there\'s the railway, and the rest they\'ve just done yellow. I\'m in the yellow somewhere.'] },
      } },
    { id: 'dwarf', map: 'square', x: 22, y: 15, dir: 3, name: 'Depot hand', faction: 'mechanics',
      look: { size: 'd', skin: '#d9a273', hair: '#a8562a', top: '#5a6b7c', legs: '#2f3640', beard: '#a8562a', hat: 'cap', hatCol: '#39424e' },
      talk: meet('dwarf', [
        { say: 'Cargo car? Big stone tub, is all. No roof, no doors. You load her over the side and you unload her over the side, and you mind your toes.', learn: ['trains'], src: 'Lore/New Squishnesta.md#the-trains' },
        { say: 'We\'re an engineer down, an\' all. Bartholomew Groundshaker. Nobody\'s seen him since the night of the shooting, and I don\'t like it.', mark: ['depot'], learn: ['bartholomew'], src: 'NPC Sheets/Bartholomew Groundshaker.md' },
      ], { say: 'Still no Bartholomew. No word, nowt.' }),
      shrug: 'No use asking me that. I\'m just the lifting.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['Runes under the car, runes on the track, and they can\'t stand each other. So up she goes and up she stays. That\'s trains, that is.', 'The College of Mages does the magic, the repelling and that. But it\'s dwarves build the cars.'] },
        bartholomew: { src: "Player Materials/People You've Met.md#bartholomew-groundshaker", say: ['Best on the line at sigils, Bartholomew. He\'d teach anybody who asked, that\'s how he is. We told him, you want to be careful who you\'re showing. We did tell him.'] },
        depot: { src: 'Lore/Places/The Red Line Depot.md', say: ['Far edge of the Red Line. Half of it\'s rust. There\'s a ten-foot fence, and I\'d not climb it if I were you. It rattles that loud they\'d hear you down at the river.', 'Phineas Smithson\'s the foreman. Go easy on him. He\'s not had much of a year.'] },
        bridge: { made: true, say: ['That gap in the bridge is fifteen foot, I\'m told. We\'ve cargo cars longer than that, down the depot.', 'I\'m not saying owt. I\'m telling you how long a car is. Nice bit of sky, that.'] },
        station: { made: true, say: ['Train Station\'s the College\'s. All polish, that one. The depot\'s ours. You can tell by the holes.'] },
        college: { src: 'Lore/Places/The Red Line Depot.md', say: ['The College? They\'re contractors. We hire them in for the magic. Mind, ask them and they\'ll tell you we work for them.'] },
      } },
    // They are here day and night: they light the lamps, wait, and put them out again.
    { id: 'posy', map: 'square', x: 11, y: 10, dir: 1, name: 'Posy', faction: 'merchants', made: true,
      look: { size: 'm', skin: '#b9825a', hair: '#2f2118', top: '#d08a2e', legs: '#4a4038', hat: 'cap', hatCol: '#4a4038' },
      talk: meet('posy', [
        { say: 'I\'m Posy, that\'s Bess! We light the lamps in this square at dusk and put them out in the morning, and in between it\'s, oh, hang on, it\'s the bean bag! You have to keep it up, just kicking!', made: true },
        { say: 'Do you want a go?', made: true },
      ], { say: 'Lamps are all done! Every one, you can check. So it\'s bean bag now. Do you want a go? Say yes!', made: true }, [playSquare]),
      shrug: 'I don\'t know that one, sorry. I mostly know lamps.',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['You brought it right through the middle of our game! My kick bounced off the piano, and it was the best one I\'ve ever done, and Bess says it doesn\'t count!'] : ['If it\'s going to the College it\'s got to come through this square. It\'ll have to go round us, though. We\'re in the middle of a game.']) },
        college: { made: true, say: ['There\'s two students there who do bean bag as well! They say they got twenty-one. Twenty-one! I don\'t know, though. You can hear them yelling from here any time they get past ten.'] },
        board: { made: true, say: ['The lamps are that bright you can read the Board at night! That was meant to be the good bit. Only now people do. They just stand there, all night long, reading it.'] },
        redline: { made: true, say: ['We only do this side of the red brick. I asked Bess how come, and she said that\'s as far as she\'s carrying the ladder.'] },
      } },
    { id: 'bess', map: 'square', x: 13, y: 10, dir: 2, name: 'Bess', faction: 'merchants', made: true,
      look: { size: 'm', skin: '#e6b694', hair: '#c9c4bc', top: '#4f7a78', legs: '#4a4038', apron: true },
      talk: meet('bess', [
        { say: 'I\'m Bess. Thirty years I\'ve done the lamps on this square. Posy\'s my junior, she came in the spring, and the bean bag was her idea. I only made it. It was a sock.', made: true },
        { say: 'Have a go with us, if you like.', made: true },
      ], { say: 'Posy shouts out the score. I count as well, because I\'ve heard Posy count. Are you joining in?', made: true }, [playSquare]),
      shrug: 'Nobody\'s said a word to me about it, love.',
      about: {
        bridge: { made: true, say: (S) => (S.flags.bridged ? ['There\'s a train car sitting in the gap now, so you can walk right over the river again. I\'ve been across twice. I didn\'t need anything, I just wanted to see.'] : ['The middle\'s gone out of it, so hardly anybody comes along Bridge Street now. Mind you, we\'ve never had so much room for the bean bag.']) },
        drum: { made: true, say: ['They come out of the Drum of a night, stop under my lamps and count what they\'ve got left. Then it\'s a long face and off home, poor loves.'] },
        hamlet: { made: true, say: ['The mist glows all by itself there, so they\'ve no call for a lamplighter. I wouldn\'t live there. Not if they gave me the house.'] },
      } },
    { id: 'cornerkid', map: 'square', x: 12, y: 22, dir: 2, name: 'Corner kid', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#2a1c24', top: '#ff7ab8', legs: '#2f3640', hat: 'cap', hatCol: '#ffd166' },
      talk: meet('cornerkid', [
        { say: 'Them red bricks are the Red Line. It\'s a road, not a wall. Anyone can walk in.', mark: ['redline'], learn: ['candy'], src: 'Lore/Places/The Red Line.md' },
      ], { say: 'You again.' }, [
        { label: 'What are you selling?', then: [
          { say: 'Giggle Juice. Twenty copper. It\'s just pop, mostly. It starts off as pop.', src: 'Mechanics/Items and Equipment.md#giggle-juice' },
          { menu: [
            { label: 'Buy one (20 copper)', leave: true, then: [(S, api) => api.buy('giggle', 20)] },
            { label: 'No.', leave: true },
          ] },
        ] },
      ]),
      shrug: 'Who wants to know?',
      about: {
        piano: { made: true, say: ['Miss Crotchet taught me a whole song, only my hands were too sticky for her piano, so we did it on a table. I can play it on any table. You got a table?'] },
        candy: { src: 'Lore/Places/The Red Line.md', say: ['That\'s what you can smell. It\'s sugar, it gets spilled and goes off in the road. You get used to it.', 'Hang on, are you selling it? If you\'re selling it, don\'t tell me. I don\'t want to know.'] },
        redline: { src: 'Lore/Factions.md#the-corner-crew', say: ['This corner\'s mine. The next one\'s somebody else\'s. You\'ve got to know which brick it changes at.'] },
        maps: { src: 'Lore/Places/The Red Line.md', say: ['You got a map? Let\'s see. Ha! It\'s blank round here!', 'That\'s where I live. That bit there, with nothing on it.'] },
        families: { made: true, say: ['My family? I\'ve got a mum. That\'s all you\'re getting.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['Bill does the best candy there is. Everyone says so, and they\'re not even just being nice.'] },
        don: { src: 'Lore/Factions.md#the-don', say: ['Never met him. I don\'t want to be somebody who\'s met him.'] },
        depot: { src: 'Sessions/Session Three.md', say: ['There was a shooting. I wasn\'t there. Nobody was there, if anyone asks. It was dead loud, though, for nobody.'] },
      } },

    // -------------------------------------------------- the Drum
    { id: 'robert', map: 'drum', x: 5, y: 2, dir: 0, name: 'Robert', faction: 'homesteaders',
      look: { size: 'm', skin: '#d9a273', hair: '#4a3626', top: '#8a3d2e', legs: '#3b2a1e', apron: true, beard: '#4a3626' },
      talk: [
        { if: (S) => !S.flags.metRobert, then: [
          { say: 'Come in, come in. I\'m Robert, and this is my house. You\'ll hear it called the Tavern. The sign says the Battered Drum. Before that it was the Broken Drum, and then the Mended Drum.', src: 'Lore/Places/The Tavern.md' },
          { say: 'We gave up on fixing it.' },
          { do: (S) => { S.flags.metRobert = true; } },
        ], else: [{ say: 'You again, good. What\'ll it be?' }] },
        { menu: [
          { label: 'An ale. (5 copper)', then: [(S, api) => {
            if (!api.pay(5)) return [{ say: 'You\'re short. It\'s five copper for an ale, same for everybody.' }];
            const out = [];
            if (S.race === 'munchkin') out.push({ who: '', say: 'You drain the mug, lick off the foam and stay stone cold sober. No drink touches a Munchkin except mad honey.', src: 'Mechanics/Items and Equipment.md#the-bees-needs' });
            return out.concat(sayRumour(S, api));
          }] },
          { label: 'A bed for the night. (2 silver)', then: [(S, api) => {
            if (S.health === 0 && !api.night()) return [{ say: 'It isn\'t even dark, and there\'s not a mark on you. Keep your silver.' }];
            if (S.health >= 3) return [{ say: 'Not on my sheets. Sleep won\'t mend that. See the Restoration student, in the white coat there. Heals for silver.' }];
            if (!api.pay(200)) return [{ say: 'Beds are two silver. Come back when you have it and one\'s yours.' }];
            api.rest();
            return [{ who: '', say: 'You sleep right through till morning and wake up good as new.' }];
          }] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Any work?', then: [
            { say: 'That\'s all on the Questing Board, out in the square. Anybody can pin up a flyer, and whoever pulls it down has got the job.', src: 'Player Materials/Player Primer.md#the-board' },
            { say: 'Then you come in here and tell the room you\'ve taken it. Good and loud. It\'s tradition.' },
          { if: (S, api) => !api.has('map'), then: [{ say: 'You\'ve no map, have you? Buy one next door before you take a job outside the City. And if you add to it, pencil. Only ever pencil.' }] },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'I just keep the bar. What I know, I get from customers, and none of them\'s brought that up.',
      about: {
        squirrel: { made: true, say: ['I\'ve nothing against a squirrel. But there was one in the tavern at Hamlet, I\'m told, and they lost the floor. So yours stays in the bag, please, while it\'s in my house.'] },
        drum: { src: 'Lore/Places/The Tavern.md', say: ['Broken Drum first. Then the Mended Drum. Battered Drum now, if you want it for anything official.', 'Only tax collectors ever do. If one asks you, say you\'d had a few and didn\'t catch the name.'] },
        finnegan: { src: 'Lore/Places/The Tavern.md', say: ['Finnegan Bramblebush? That table by the wall was his office. He\'d put a notice out, and whoever turned up got the job.', 'Last I saw of him, he\'d sent four strangers up to Hamlet for an envelope. That\'s a while back now. Table\'s still his.', 'You\'re not the first to come in asking, either. Not by a long way.'], learn: ['party'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Finnegan\'s four? They met in here. One of them turned up early and sat a day and a half waiting for the rest.', 'They don\'t get in much these days. I hear about them, though. Something gets broken, and I think, ah, they\'re well, then.'] },
        floor: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['I\'ve had a letter from Matthew Barley, up at the Hamlet tavern. "Floor." That\'s all of it. I\'ve never known him so happy.'] : ['Matthew Barley\'s, you mean, at the tavern in Hamlet. I wrote to say how sorry I was, and gave him the name of a carpenter.']), mark: ['hamlet'] },
        war: { src: 'Sessions/Session One.md', say: ['Oh, everybody knows there\'s a war on. Ask them who it\'s against, though.', 'Go on, try it. I asked this whole room once, on a full night, and nobody knew.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: ['They\'ve a tavern of their own down on the Red Line. I don\'t say go, and I don\'t say don\'t. What were you drinking?'] },
        college: { made: true, say: ['Bar the odd student, they never come in. They\'ll do the City a good turn or a bad one, and not one of them shows his face after.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['Middle of the night, it got light enough to read by. Then a white mist went up, and came down over the whole city like a lid.', 'Best night\'s takings I\'ve had. Nobody wanted to be the first one out of the door, so I kept pouring.'] },
      } },
    { id: 'mender', map: 'drum', x: 11, y: 7, dir: 3, name: 'Restoration student', faction: 'college',
      look: { size: 'm', skin: '#c98d62', hair: '#2a1c24', top: '#e8e2d0', legs: '#e8e2d0', robe: true },
      talk: meet('mender', [
        { say: 'Second-year, Restoration, at the College. Healing\'s five silver a Health step, one step at a time. The spell\'s Mend. We learn it first, before they let us near the pus.', mark: ['college'], src: 'Mechanics/Stat Blocks.md#wizard' },
      ], { say: 'Still five silver a Health step. You\'ve had the speech.' }, [
        { label: 'Mend me. (5 silver)', then: [(S, api) => {
          if (S.health === 0) return [{ say: 'You aren\'t hurt.' }];
          if (!api.pay(500)) return [{ say: 'It has to be five silver. I, um, owe the bar.' }];
          api.heal(1);
          return [{ who: '', say: 'Your skin knits shut. One Health step back.' }];
        }] },
      ]),
      shrug: 'That\'s not my school, sorry. Try one of the others at the College. We\'re mostly bodies.',
      about: {
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['Restoration\'s the body. Minor injuries downstairs, surgery upstairs. You can hear the saw from the queue.', 'We don\'t cover karma. Boils, yes. Boils, any time. But not karma.'] },
        sky: { made: true, say: ['That night? Queue right out of Restoration. Sunburn, mostly. Skin coming off in sheets. At midnight.'] },
        candy: { made: true, say: ['If they\'ve had too much, they come to us. What comes up is such a lovely pink. We\'re told not to ask which street sold it.'] },
        geese: { made: true, say: ['Pecked or bitten? If it\'s bitten, wash it, then bring it in. It\'s only urgent if there\'s fingers gone. Can you count them for me? All ten? Oh. No, that\'s good, that\'s good.'] },
      } },
    { id: 'florian', map: 'drum', x: 9, y: 5, dir: 0, name: 'Florian Moue', faction: 'merchants',
      look: { size: 'm', skin: '#e8c0a0', hair: '#3a2a2a', top: '#7a3a5a', legs: '#3a3040', cut: 'long', hold: 'notebook' },
      talk: meet('florian', [{ say: 'Shh! They\'re about to kiss... and... there. Oh, there. Florian Moue. Yes, that Florian Moue. You\'ve one of mine at home. Don\'t tell me which, I\'ll blush.', made: true }, { say: 'And this one\'s true! I saw it, under the squirrel tree, on the Hamlet road, with my own streaming eyes. I haven\'t put the pen down since.', learn: ['sleeper'] }],
        { say: 'Chapter nineteen, and neither of them has said a word. It\'s unbearable. I wept into my lunch.', made: true }),
      shrug: 'I\'ve no idea. But give me an evening and I could make you cry about it.',
      about: {
        sleeper: { made: true, say: (S) => (S.flags.florianTold ? ['"He was cold, so he carried him." Thirty years I\'ve been at this, and I\'d have given him a page and a half of moon first.'] : ['I was passing in a cart. Moonlight! A giant of a man sank to his knees beneath the squirrel tree and gathered up his sleeping beloved. I wept. The whole cart wept. And then, very quietly, the horse.', 'What did he say, the big man? Something magnificent, I know it. If only someone would ask him!']) },
        drum: { made: true, say: ['I always write here. When a chapter wants heartbreak, I wait for closing time and watch them look for their coats.'] },
        moon: { made: true, say: ['There\'s a moon in all of them. My publisher says I lean on it. Lean on it! What are they meant to kiss under, I asked him, a shelf?'] },
      } },
    { id: 'regular', map: 'drum', x: 4, y: 6, dir: 2, name: 'Regular', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#8c8c96', top: '#4f6d7a', legs: '#3b2a1e' },
      talk: meet('regular', [
        { say: 'I\'m saying nothing. But the Don, he\'s old-fashioned, he wants his respect. And Bill the Butcher, he\'s lovely. Lovely to everybody. You don\'t cross either of them.', learn: ['bill', 'don', 'families'], src: 'Player Materials/Player Primer.md#names-everyone-knows' },
        { say: 'You didn\'t hear the word "family" from me.' },
      ], { say: 'Whatever it is you\'ve heard, it wasn\'t me that said it.' }),
      shrug: 'I just drink here.',
      about: {
        families: { src: 'Player Materials/Player Primer.md#names-everyone-knows', say: ['Five. Five families. Everybody knows it, only you don\'t say it when there might be somebody from the City listening...', 'Are you a City official?'] },
        don: { src: 'NPC Sheets/Don Aldo Zuccaro.md', say: ['White suit. Has a cat. And if he calls you his friend... you don\'t want that. You\'ll owe him something, and he\'ll remember what.'] },
        bill: { src: 'Lore/Factions.md#the-butcher', say: ['They love Bill, on the Red Line. Riot for him, they would. He\'d say don\'t, and send round a pie.'] },
        war: { made: true, say: ['It\'s going very well. It must be. Look how many years we\'ve had of it.'] },
        party: { made: true, say: ['They sat just there, the four of them. And one of them was... big. You know, big. Nobody asked me to shift my stool. I shifted it.'] },
      } },

    // -------------------------------------------------- the store
    { id: 'shopkeep', map: 'store', x: 5, y: 2, dir: 0, name: 'Shopkeep', faction: 'merchants',
      look: { size: 'm', skin: '#f1d2b0', hair: '#c2452f', top: '#2f8f83', legs: '#3b2a1e', apron: true },
      talk: [
        { if: (S) => !S.flags.metShop, then: [
          { say: 'Come in, come in! You\'ve got the look of somebody setting off on an adventure!', src: 'Lore/Places/The General Store.md' },
          { do: (S) => { S.flags.metShop = true; } },
        ], else: [{ say: 'Welcome back! Still just starting out, are we? Marvellous!' }] },
        { menu: [
          { label: 'Show me what you\'ve got.', then: [{ shop: 'general' }] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Is there a back room?', then: [
            { say: 'A back room? Ha! What back room? No, no, it\'s all out here where you can see it!', src: 'Lore/Places/The General Store.md' },
          ] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'I\'ll have a look out the back! Not that there\'s a back. It\'s just what we say!',
      about: {
        squirrel: { made: true, say: ['What a beautiful squirrel! And I only mention it, but there were eleven walnuts on this counter before you came in.'] },
        maps: { made: true, say: ['My best seller! Every place there is, and all of it correct! It says so right there on the cover!', 'If it\'s not on the map, it\'s not there!'] },
        store: { src: 'Lore/Places/The General Store.md', say: ['A bit of everything, that\'s us! Everything that\'s out on the shelves, I mean.'] },
        ellis: { made: true, say: ['Ours are all sunglasses! You\'ll look magnificent and you won\'t see a thing! If it\'s your eyes, you want Ellis, at the bottom of the square.'] },
        candy: { made: true, say: ['Boiled sweets! Sugar, boiled! You eat one, and then you\'ve eaten a sweet, and that\'s all that happens!', 'There\'s a picture card in every packet, twelve to the set! Ask Minnow there. Can\'t run to ten copper a packet, bless them, so they stop in here all day telling everybody else which cards they\'re short of!'] },
        party: { made: true, say: ['Oh, I love an adventurer! They buy all that rope, and they never once come back for their change!'] },
        college: { made: true, say: ['Lovely people, the College! They pay in little slips of paper. I keep every slip in its own drawer. I didn\'t use to, but I do now!'] },
      } },

    { id: 'minnow', map: 'store', x: 8, y: 5, dir: 2, still: true, name: 'Minnow', faction: 'merchants', made: true,
      look: { size: 's', skin: '#c98f63', hair: '#3a2a20', top: '#5b8fb0', legs: '#6b5138', cut: 'swept' },
      talk: [
        (S) => { const met = S.flags['met:minnow']; S.flags['met:minnow'] = true; return met ? [{ say: 'Have you got any new cards? Can I see? I can hold them, because I\'ve washed this hand.' }] : [
          { say: 'I\'m Minnow. I\'m collecting "Twelve Things Seen from the Train". It\'s cards. You get one in every packet of boiled sweets, and it\'s ten copper a packet, from the counter, just there. There\'s twelve, because it\'s in the name.' },
          { say: 'The one you need is never in the packet, so you have to swap. You give me three spares, which is cards you\'ve already got, and I give you one you haven\'t. It\'s three for one, because that\'s the rule.' },
        ]; },
        { menu: [
          { label: 'Here are three spares. What can I have for them?', if: (S, api) => { const c = api.cards(); return c.spare.length > 2 && c.missing.length > 0; }, then: [
            (S, api) => { const r = api.swapCards(); return [
              { who: '', say: `You hand over "${r.gave[0]}", "${r.gave[1]}" and "${r.gave[2]}", and Minnow gives you "${r.got}".` },
              { say: r.left ? `That's ${12 - r.left} out of twelve! You've only got ${r.left === 1 ? 'one' : r.left} to find and then you've got ALL of them!` : 'That\'s twelve. That\'s TWELVE!' },
            ]; },
          ] },
          { label: 'I\'d like to swap, but I haven\'t got three spares.', if: (S, api) => { const c = api.cards(); return c.spare.length < 3 && c.missing.length > 0; }, then: [
            (S, api) => { const c = api.cards(); return c.have ? [
              { say: `Let me count. You've got ${c.have} of the twelve. ${['You haven\'t got any spares.', 'You\'ve only got one spare.', 'You\'ve only got two spares.'][c.spare.length]} It has to be three.` },
              { say: 'You can buy more packets. Or you can swap with other adventurers, because the one you can\'t ever get might be the one they keep on getting.' },
            ] : [{ say: 'None? Not ANY? You have to buy some sweets, at the counter. You don\'t have to like them. They\'re just what the card comes in.' }]; },
          ] },
          { label: 'I\'ve got all twelve cards.', if: (S, api) => !S.flags.cardSet && !api.cards().missing.length, then: [
            { who: '', say: 'You lay all twelve on the shop floor in order. Minnow bends over each card in turn, hands clasped tight behind their back, hardly breathing.' },
            { say: 'There\'s a number thirteen. It doesn\'t come in the sweets, ever. You have to write to the printer and say you\'ve got all twelve, and then they send it to you.' },
            { say: 'I wrote and said I had all twelve. I hadn\'t. I\'ve felt horrible ever since it came. You really have got them, so it\'s yours.' },
            { do: (S, api) => { S.flags.cardSet = true; api.give('cardinside'); api.token('You\'ve finished the set.'); } },
            { who: '', say: 'Minnow hands you number thirteen. It\'s called "The Inside of the Train".' },
          ] },
          { label: 'Ask about...', then: [{ ask: true }] },
          { label: 'Leave.', leave: true },
        ] },
      ],
      shrug: 'Is it on a card? I only know it if it\'s on a card.',
      about: {
        store: { made: true, say: ['I\'m allowed to stay all day as long as I don\'t lean on anything. I go home when they come round to light the lamps.'] },
        candy: { made: true, say: ['I don\'t like them. I give them to my gran. She doesn\'t like them either, but she hasn\'t said, she just keeps them in a jar. There\'s thirty-one.'] },
        trains: { made: true, say: ['I\'ve never been on one. I know what you can see out of the window, though, because it\'s on the cards. I know nine of them, and there\'s twelve.'] },
        maps: { made: true, say: ['Is there a card with a map on? No. There isn\'t. So why are you showing me a map?'] },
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
          { who: '', say: 'You tell him that all three of them say their spectacles pinch.' },
          { say: 'They PINCH.' },
          { who: '', say: 'Ellis drops his polishing cloth. He\'s so happy that he has to sit down.' },
          { say: 'Nobody says they pinch unless they\'ve got them on.', made: true },
          { say: 'Here\'s four silver, for all that walking. And this is an eyepiece, it goes in the one eye. You\'ll notice more with it. I\'m sorry about that.' },
          { do: () => { api.earn(400); api.give('loupe'); api.setQuest('specs', 3); } },
        ];
        return [
          ...(met ? [{ say: q === 1 ? 'Near pair to the one who counts. Far pair to the one on lookout. Smoked pair to the one who looks into flames all day. It\'s simple enough. I told the lad it was simple enough.' : q === 3 ? 'Kathy came in this morning to tell me her spectacles pinch. I had her say it twice.' : 'Now then, which is it you can\'t see? Things close to, or things far off?' }] : [
            small ? { say: 'Come in. You can stand up straight in here. Go on.', made: true } : { say: 'Mind the beam. And the other beam. And the lamp. Oh, I am sorry. It was built for people, you see, this shop.', made: true },
            { say: 'I\'m Ellis, and I make spectacles. Some for near, some for far, and some that do both, with a line across the glass. I\'m proud of that line. You try cutting one.', src: 'Lore/Places/Ellis\'s Shop.md' },
          ]),
          { menu: [
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'You look like you\'ve got a problem.', if: (S2) => !S2.quests.specs, leave: true, then: [
              { say: 'I made three pairs for Bill\'s block. One for close work, for somebody who counts all day. One for distance, that\'s for a lookout. And a smoked pair, for somebody who stares into flames.', made: true, mark: ['bills'] },
              { say: 'I sent a lad round with them. He found the right three people and never checked whose pair was whose, so now they\'re all mixed up.' },
              { say: 'And then all three of them sent word to say their spectacles were lovely. That\'s how I knew.' },
              { who: '', say: 'You tell him "lovely" sounds like good news.' },
              { say: 'They\'ve never worn spectacles in their lives! A new pair gives you a headache! You miss the bottom step! Nobody puts them on and says lovely. They\'ve not got them on!' },
              { menu: [
                { label: 'I\'ll go and swap them round.', leave: true, then: [{ do: () => { api.setQuest('specs', 1); } }, { say: 'Decimal, Blink and Kathy. Ask them how their spectacles are. They\'ll fib to you, to spare my feelings. Don\'t you believe it.' }] },
                { label: 'Not now.', leave: true, then: [{ say: 'Ah. Well, there\'s no danger in it. They\'re only walking into things, and too polite to say.' }] },
              ] },
            ] },
            { label: 'Could you make me a pair of spectacles?', if: (S2) => !S2.flags.fitted, then: [
              { who: '', say: 'Ellis peers into one of your eyes, then the other, and then, without a word about why, he has a good look at your ears. He jots down four numbers.', made: true },
              { say: 'I can. It\'ll be a few weeks.', src: 'Lore/Places/Ellis\'s Shop.md' },
              { who: '', say: 'You ask if he could do it any faster.' },
              { say: 'I\'m no magician.', src: 'Player Materials/People You\'ve Met.md#ellis' },
              { do: (S2) => { S2.flags.fitted = true; } },
            ] },
            { label: 'Leave.', leave: true },
          ] },
        ];
      }],
      shrug: 'No idea. Bring it a bit closer.',
      about: {
        lenses: { made: true, say: ['I ground every one of those. Then they went off to the College to have the runes put on, and I\'m told it was the sun that finished the job. The sun! If I\'d known that was coming through, I\'d have given them another polish.'] },
        snarfa: { src: 'NPC Sheets/Snarfa.md', say: ['I taught him to blow glass. He made me that bowl in his first week, and it leans. So I built it a shelf that leans the other way.'] },
        ellis: { src: 'Lore/Places/Ellis\'s Shop.md', say: ['I\'m at the south end of town, right by the red bricks. People ask me which side I\'m on. I tell them I\'m on the ground floor.'] },
        college: { src: 'NPC Sheets/Snarfa.md', say: ['I taught one of theirs to blow glass once. Snarfa. It\'s all in the breath, glass, and I never had a pupil so good at breathing out.'] },
        party: { src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', say: ['There\'s four of them. One came in about lenses for the College, and she\'d brought a drawing of what she wanted. I\'d walk a long way for a customer who brings a drawing.'] },
        maps: { made: true, say: ['Every year they print the names a bit smaller. I sent the mapmakers a card to say thank you.'] },
        candy: { made: true, say: ['It gets on the glass. I clean everybody\'s spectacles round here, so I know what they\'ve been eating, and I know which hand. I don\'t say anything.'] },
        sky: { made: true, say: ['When it went white I happened to be looking through smoked glass. My eyes are fine. I\'d recommend it.', 'I sold nine smoked pairs the day after. It\'s a bit late, the day after.'] },
        redline: { made: true, say: ['They come in from there with their collars up round their ears, and they look about as if they\'d wanted the shop next door.', 'They don\'t mind who sees them with a knife. They\'d die if you saw them squint.'] },
        trains: { made: true, say: ['Have you tried reading the timetable? Look at the size of that print. Wonderful people. I hope they never change a letter of it.'] },
      } },

    // --------------------------------------------------- the road
    { id: 'hob', map: 'road', x: 25, y: 8, dir: 0, still: true, name: 'Hob Nettle', faction: 'homesteaders',
      look: { size: 'm', skin: '#d8a078', hair: '#7a6a4a', top: '#6a7a3a', legs: '#5a4a36', hat: 'straw', hatCol: '#d8c078' },
      talk: meet('hob', [{ say: 'Hob Nettle. I do the hedges, all along this road. Stand still much longer and I\'ll do you.', made: true }, { say: 'You see all sorts from a ladder. I saw a man asleep under the squirrel tree once, and he\'d not a stitch on him.', src: 'Sessions/Session Seven.md', learn: ['sleeper'] }],
        { say: 'I do this side, and by the time I\'m at the end, that side wants doing. So I turn the ladder round. Suits me.', made: true }),
      shrug: 'Couldn\'t say. If it\'s not a hedge, I don\'t know it.',
      about: {
        sleeper: { src: 'Sessions/Session Seven.md', say: ['It was early. Big fellow came down the road, very big, and found him lying there. Wrapped him in a tent, put him over one arm, and off toward the City. Kept a hand under his head the whole time. That\'s what happened.', 'And there\'s two going about telling it wrong! One\'s in the Drum, one\'s at the station, and you\'d not think it was the same morning. They were in the same cart! Sat next to each other!'] },
        squirrel: { made: true, say: (S) => [`I know that one! Threw a nut at me in November. What's it called? ${S.flags.squirrel}. Well, ${S.flags.squirrel}, that's a good arm you've got.`] },
        hamlet: { made: true, say: ['I don\'t work in Hamlet. You can\'t see the hedges for mist. I had a go once, got a lovely straight edge on it, and it was somebody\'s washing.'] },
      } },
    { id: 'farmhand', map: 'road', x: 29, y: 9, dir: 1, name: 'Farmhand', faction: 'homesteaders',
      look: { size: 's', skin: '#e8b48a', hair: '#6b4423', top: '#c99a2e', legs: '#5a4630', hat: 'straw' },
      talk: meet('farmhand', [
        { say: 'That\'s squash. So\'s that. It\'s squash for miles. The City wants squash, so the City gets squash.', src: 'Lore/Places/Squishnestashire.md' },
        { say: 'Hamlet\'s on past the squirrel tree. You can\'t miss the tree. Past the tree, and keep going.', mark: ['hamlet', 'squirreltree'], src: 'Lore/Places/Hamlet.md' },
      ], { say: 'Still me. Still this field. You?', made: true }),
      shrug: 'I wouldn\'t know. I\'ve been in this field since this morning.',
      about: {
        squirrel: { made: true, say: ['You\'ve got a squirrel. Did you get it at the squirrel tree? Yeah. That\'s where you\'d get one. What else have you got?'] },
        squirreltree: { made: true, say: ['It\'s a tree with squirrels in it. People come all the way out from the City and ask me that, and I tell them, and then they go home again.'] },
        hamlet: { src: 'Sessions/Session Zero.md', say: ['Just stay on the road. When the air goes shiny, that\'s Hamlet. That\'s the mist.'], learn: ['mist'] },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['There\'s one goes by over the far field. It never stops. I give it a wave. It\'s all squash on board, so nobody waves back, but I give it a wave.'] },
        party: { src: 'Sessions/Session Eleven.md', say: ['No, and I\'d remember. Two horses, a wizard and somebody enormous? I\'d be telling everyone. They\'ll have gone by the Forest road, other side of the City. You don\'t have to go right now.'], mark: ['lastfarm'] },
      } },

    // ---------------------------------------------------- Hamlet
    { id: 'elder', map: 'hamlet', x: 16, y: 7, dir: 0, name: 'Old woman', faction: 'homesteaders', voice: { pace: 0.85, breath: 2 },
      look: { size: 'm', skin: '#e8b48a', hair: '#d9d9e0', top: '#6d597a', legs: '#6d597a', robe: true },
      talk: [(S, api) => {
        const letter = (S.items.oldletters ? [{ who: '', say: 'You hand over the letter with her name on it. Then she sees the other one, the one that never got out of the City, and her thumb stops on the handwriting. It\'s her own.' }, { do: () => { api.take('oldletters'); S.flags.elderLetter = true; } }] : []); // she gets it whoever has the petition
        const q = S.quests.petition || 0, met = S.flags['met:elder']; S.flags['met:elder'] = true;
        const hello = met ? [] : [
          { say: 'This is Hamlet. There are fewer than a hundred of us. We were a township until the Council dissolved us, not twenty years back.', learn: ['township'], src: 'Lore/Places/Hamlet.md' },
          { say: 'We\'ve no police, and no call for them. We\'ve had three deaths in three years, or thereabouts, and every one of them was natural.' },
        ];
        const pitch = [
          { say: 'Can you read? Then read this.', made: true },
          { who: '', say: 'It\'s a petition, a single page, asking for Hamlet to be made a township again. It\'s signed right down to the bottom edge: sixty-one names, eleven crosses and a paw print.' },
          { say: 'Now, the difficulty. A village can\'t petition for itself. Those are the rules. Two other villages have to sign it as well.', learn: ['petition'] },
          { say: 'And no railway line runs from one village to another. The Council made the rule about two villages, and then it sat down and drew the railway so that no village would ever meet another.', src: 'Lore/Questing Time! Geography.md#trains' },
          { say: 'There\'s one at the end of the West Line and one up on the North Line. Neither has a name. I\'ve lived between the two of them for seventy years, and I\'ve never met a soul from either.', learn: ['stops'], mark: ['station', 'weststop', 'northstop'] },
          { say: 'You\'ll want to know my name. I\'ll give it to you when there\'s a town for me to be from.' },
          { menu: [askSeal,
            { label: 'I\'ll take it to them. (Carry the petition to both villages)', leave: true, then: [{ do: () => { api.give('petition'); api.setQuest('petition', 2); } }, { say: 'Go to the Station, in the City. You can\'t get anywhere from here without going through the City first. And don\'t fold it.' }] },
            { label: 'Not now.', leave: true, then: [{ say: 'Well, it\'s waited twenty years.' }] },
          ] },
        ];
        if (q === 1) return [...hello, ...pitch];
        if (q === 2) return [
          { say: S.flags['pet:west'] || S.flags['pet:north'] ? 'You\'ve met them? You\'ve actually stood and talked to them? Well, what are they like?' : 'Have you been yet, to either of them? Is there... does anybody actually live there?', made: true },
          { if: (S2) => S2.flags['pet:west'] || S2.flags['pet:north'], then: [{ who: '', say: S.flags['pet:west'] ? 'You tell her the village on the West Line has been arguing about a bell for eleven years. She laughs till she has to hold on to the wall.' : 'You tell her about the letters piled up in the Station, the ones nobody ever delivered. She doesn\'t say anything for a bit.' }] }, askOr([])];
        if (q === 3) return [
          { who: '', say: 'She reads the new names aloud, both villages, one at a time. It takes a while. She reads out the crosses, too.' },
          { say: 'Look at this. Where it asks for the name of the village, one lot have put HERE. And the other lot have put ALSO HERE.', made: true, mood: 'pleased' },
          ...letter,
          { say: 'Well, that\'s everybody. Now, who ought to have it?' },
          { menu: [
            { label: 'You keep it, for all three villages. (Ignore the Council)', leave: true, then: [
              { say: 'Then who\'s to say whether we\'re a town?' }, { who: '', say: 'You tell her three villages have just said so, and she\'s got it in writing.' },
              { who: '', say: 'She thinks about that. Then she goes indoors and fetches out the box that Hamlet\'s official seal used to live in. It\'s empty, and there isn\'t a speck of dust on it.' },
              { say: 'We\'ll want three copies. One for us, one for HERE, and one for ALSO HERE. The wagon can take them on Thursday. We haven\'t got a wagon. We\'ll have to get a wagon.', mood: 'pleased' },
              petitionEnd('home'), { do: () => { api.take('petition'); api.earn(800); api.setQuest('petition', 5); api.shift('homesteaders', 1, 'You put three villages in touch with one another.'); } },
              { say: 'We passed a hat round for you. Eight silver. Somebody put in a button as well, and I\'m keeping the button.' },
            ] },
            { label: 'I\'ll take it to the Council. (They might still say no)', leave: true, then: [{ say: 'They had our last petition, and then they had our seal. Well. The Castle road\'s closed, but the Station has a slot for letters to the Council. Post it there, and don\'t you leave without a receipt.', mark: ['station'] }] },
            { label: 'I know someone with a printing press. (Make it public, to everyone)', if: (S2) => S2.flags['met:errata'], leave: true, then: [{ say: 'Would that be somebody in the Red Line? We don\'t agree with the Red Line about much.', src: 'Lore/Factions.md#the-five-families' }, { say: 'Mind you, nobody\'s ever told me what it is we don\'t agree about. Go on, then.' }] },
            { label: 'I\'m still thinking.', leave: true, then: [{ say: 'Take your time. There are three villages\' names on that, mind.' }] },
          ] }];
        if (q === 4 && S.flags.petEnd === 'press' && Math.floor(S.clock / 24) <= S.flags.petDay) return [{ say: 'Two hundred? Two hundred copies, hidden in the crates? Well. The empties come back on the morning train, so we\'ll know tomorrow. Come and see me tomorrow.', made: true }, ...letter, askOr([])];
        if (q === 4) return [
          ...letter,
          ...(S.flags.petEnd === 'council' ? [
            { who: '', say: 'She holds the Council\'s receipt out at arm\'s length, then right up to her nose.' },
            { say: 'They\'ve given us a reference number. Hamlet has a number, at the Council. That\'s one more thing than we had on Monday.', made: true },
            { say: 'Twenty years I\'ve been writing to them, and this is the first thing they\'ve ever sent back. It\'s going in the box, where the seal used to be.' },
          ] : [
            { say: 'We found a petition in the bottom of a squash crate. Then we tipped out the next crate, and the next. There\'s one in every crate of squash!', made: true },
            { say: 'And they\'re coming back signed. Four hundred names so far, and I don\'t know a single one of these people. Some of them are from the Red Line. Somebody\'s written "good luck, farmer" next to their name.' },
          ]),
          { say: 'There\'s been a collection for you. Eight silver. Somebody gave a button as well, and I\'m keeping the button.' },
          { do: () => { if (api.has('receipt')) api.take('receipt'); api.earn(800); api.setQuest('petition', 5); } }];
        return [...hello, ...(met ? [{ say: ({ home: 'We\'re still not a township. But we know our neighbours now, and they aren\'t townships either.', council: 'The Council says our petition\'s under consideration. So am I, at my age.', press: 'More signed copies this morning. It\'s every morning now. I\'ve given up on the names, so I\'m counting the crosses.' })[S.flags.petEnd] || 'There are still fewer than a hundred of us.', made: true }] : []),
          askOr([{ label: 'What\'s in that box you keep?', if: () => q === 0, leave: true, then: pitch }])];
      }],
      shrug: 'I don\'t know. That\'ll be a City thing.',
      about: {
        petition: { made: true, say: (S) => (S.quests.petition >= 5 ? ['That petition was never really for the Council. I see that now. It was so I could find out who\'d sign it.'] : ['The paw print is the cat\'s. The cat was in the room, so the cat signed. I won\'t have anybody saying they were left out.']) },
        deadpost: { made: true, say: (S) => (S.flags.elderLetter ? ['The week they dissolved us, I wrote to the village on the North Line, and they wrote to me. Neither letter was delivered. They lay side by side in a cupboard for twenty years. We could have been friends.'] : ['I wrote to both the other villages, once. You hand your letter in at the store, and the store sends it to the City. What the City does with it after that, I couldn\'t tell you.']) },
        township: { src: 'Lore/Places/Hamlet.md', say: ['We had a seal, you know. An official one, and a man whose whole job was looking after it. Then the Council wrote and told us to send it back.', 'I\'ve still got the box it came in.'] },
        hamlet: { src: 'Lore/Places/Hamlet.md', say: ['We\'ve got a store, a tavern, and each other. You can see all of Hamlet from here.'] },
        mist: { src: 'Sessions/Session Zero.md', say: ['It\'s been shiny for a while now. My knees are no worse for it.'] },
        party: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['They were here for one evening, and it took us a good deal longer than that to clear up. You\'re the first person who\'s ever come back and dealt with any of it.'] : ['They were here for one evening. It took us a good deal longer than that to clear up after them.']) },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['We haven\'t got a station. We were going to have one, when we were a township. That went when everything else went.'] },
        war: { made: true, say: ['They came and took our names for the army. Then we had a letter to say they\'d got enough people. I\'ve kept it, with the others.'] },
      } },
    { id: 'mistfarmer', map: 'hamlet', x: 10, y: 10, dir: 3, name: 'Munchkin farmer', faction: 'homesteaders',
      look: { size: 's', skin: '#d9a273', hair: '#4a3626', top: '#b56576', legs: '#355070', hat: 'straw' },
      talk: meet('mistfarmer', [
        { say: 'Oh, the mist? It\'s been shiny a while now. Nobody knows why. Doesn\'t bother me!', learn: ['mist'], src: 'Sessions/Session Zero.md' },
      ], { say: 'The mist\'s still shiny.' }),
      shrug: 'Ooh, I don\'t know. I\'d have to ask the squash.',
      about: {
        mist: { made: true, say: ['It doesn\'t wet the leaves, you know. Proper mist, they\'d be dripping.', 'The squash love it, mind. I haven\'t asked them why.'] },
        redline: { src: 'Lore/Factions.md#the-five-families', say: ['I\'ve got cousins in the Red Line. We don\'t agree on much. They say I\'m only a farmer, and I say they\'ve forgotten how to be one!'] },
        township: { made: true, say: (S) => (S.quests.petition ? ['I signed the petition! Did you see? I\'ve wanted something to sign for years!'] : ['I\'d sign something, to get it back. I\'d sign it like a shot. Only nobody\'s got anything to sign.']) },
        petition: { made: true, say: ['Third name down, that\'s me! I pressed so hard with the pen, you can feel it right through the back of the paper.'] },
      } },
    { id: 'child', map: 'hamlet', x: 19, y: 10, dir: 2, name: 'Child', faction: 'homesteaders',
      look: { size: 's', skin: '#f1d2b0', hair: '#c99a2e', top: '#7fe0b0', legs: '#355070' },
      talk: meet('child', [
        { say: 'The night the tavern floor broke there was a man in BLACK armour and it was so black the light went in and it didn\'t come out again.', learn: ['armour'], src: 'Sessions/Session Zero.md' },
      ], { say: 'I\'m not supposed to go in the tavern.', made: true }),
      shrug: 'I don\'t know. Do you know?',
      about: {
        squirrel: { made: true, say: ['Does it BITE? A squirrel bit a man in the face in our tavern. Is it that one? Please say it\'s that one.'] },
        armour: { src: 'Sessions/Session Zero.md', say: ['He only had one arm. And the Munchkin was talking and talking and he was listening, and then he went away and it wasn\'t even finished.', 'I looked in at him through the window. He looked back.'] },
        floor: { src: 'Sessions/Session Zero.md', say: (S) => (S.quests.floor >= 4 ? ['You got rid of ALL the toadstools! There was one that looked like my uncle. That was my best one.', 'It was better before.'] : ['A squirrel bit a man in the FACE.', 'And then a mushroom came up through the floor and it was as big as a TREE and it was the best night of my whole life.']) },
        party: { made: true, say: ['One of them\'s a GIANT. I\'d never seen a giant before. I\'m going to be one.'] },
        geese: { made: true, say: (S) => (S.quests.goose >= 5 ? ['Did you see the goose\'s teeth? Did the goose see YOU?'] : ['You have to be really big or really quiet or the big geese won\'t let you near. I can\'t be big yet so I\'m doing quiet.']) },
        mist: { made: true, say: ['You can write your name in the mist, if you\'re quick.'] },
        petition: { made: true, say: ['The paw print\'s mine. It\'s the cat\'s. But I was holding the cat.'] },
      } },

    // --------------------------------------------- Barley's tavern
    { id: 'barley', map: 'barley', x: 4, y: 2, dir: 0, name: 'Matthew Barley', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#6b4423', top: '#a9743f', legs: '#3b2a1e', apron: true },
      talk: [(S, api) => {
        const q = S.quests.floor || 0;
        const chat = { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q >= 4) return [{ say: 'Floor\'s no better, but that\'s a carpenter\'s job. I\'ll put up another flyer for one. You\'ve done your bit.' }, chat];
        if (q === 3) return [
          { say: 'What, all of them? Every one? No, don\'t tell me how.' },
          { say: (S2) => `Here you are, as agreed. ${api.coin(S2.flags.fee)}.` },
          { do: (S2) => { api.earn(S2.flags.fee); api.setQuest('floor', 4); } },
          { do: () => api.shift('homesteaders', 1, 'You rid Matthew Barley\'s floor of toadstools.') },
          { if: (S2) => !S2.quests.goose, then: [{ say: 'That\'s all the work I\'ve got for you. Try the Questing Board, there\'ll be somebody wanting something done.' }] },
        ];
        if (q === 2) return [
          { say: 'Toadstools are just through there, all round the hole. Mind you don\'t fall in it.' },
          { if: (S2) => S2.health !== 1 && S2.health !== 2, then: [chat] },
          { if: (S2) => S2.health === 1 || S2.health === 2, then: [
            { menu: [
              { label: 'Rest on the bench first.', leave: true, then: [
                { do: () => api.rest() },
                { who: '', say: 'You stretch out on the bench and sleep like a log. You wake up fully healed, and Matthew waves your money away.', made: true },
              ] },
              { label: 'Go on.', leave: true },
            ] },
          ] },
        ];
        const intro = q === 1
          ? [{ say: 'You took the flyer! Good. Have a look at my floor.' }]
          : [{ say: 'You\'ll be here about the floor. You\'re meant to bring the flyer with you, that\'s what it\'s for. Oh, never mind. There\'s the floor, look.' }];
        return intro.concat([
          { say: 'Little while back, a Munchkin comes in for an envelope I\'d been keeping for him. Finnegan. Had four strangers with him.', src: 'Sessions/Session Zero.md' },
          { say: 'By the end of the night I\'d had smoke, I\'d had a squirrel bite a man in the face, and I\'d had a mushroom as big as a small tree come up through the floor. That floor. Right through the boards.', src: 'Sessions/Session Zero.md' },
          { say: 'The Munchkin hit the ceiling and bounced. His friends carted him off in a moth cage, with his arms and legs poking out all over. And not one of them paid.', src: 'Sessions/Session Zero.md' },
          { say: 'The big mushroom I can live with. It\'s the little toadstools. They started coming up afterwards, all round the hole, and every morning I come down and there\'s more of them.', made: true },
          { say: 'One gold if you get rid of them. Hit them, take a lantern to them, ask them nicely, it\'s all the same to me.', made: true },
          { menu: [
            { label: 'Could you go any higher? (Charisma)', leave: true, then: [
              { check: { stat: 'cha', dc: 8, faction: 'homesteaders', label: 'Ask for a bigger fee', hurt: 'You slap the bar to show you mean it, and come away with a splinter.', planned: true },
                pass: [{ say: 'One gold and five silver, then. You haggle like a Munchkin, you know that?' }, { do: (S2) => { S2.flags.fee = 1500; } }],
                fail: [{ say: 'It\'s one gold. That floor\'s eaten the rest.' }, { do: (S2) => { S2.flags.fee = 1000; } }] },
            ] },
            { label: 'There are twice as many as you think. (A lie)', leave: true, then: [
              { check: { stat: 'cha', dc: 8, faction: 'homesteaders', label: 'Say there are twice as many', hurt: 'You go to show him where they all were, and put your foot through a floorboard.', planned: true, lie: true },
                pass: [{ say: 'Twice as many? Oh, blimey. One gold and five silver, then. And keep your voice down, will you, I\'ve got customers.' }, { who: '', say: 'He has one customer, and it\'s you.' }, { do: (S2) => { S2.flags.fee = 1500; } }],
                fail: [{ say: 'No, there aren\'t. I count them every morning. What else have I got to do? One gold.' }, { do: (S2) => { S2.flags.fee = 1000; } }] },
            ] },
            { label: 'One gold is fair.', leave: true, then: [{ do: (S2) => { S2.flags.fee = 1000; } }] },
          ] },
          { do: () => api.setQuest('floor', 2) },
          { say: 'Right, then. They\'re just through there, all round the hole. Try not to fall in.' },
        ]);
      }],
      shrug: 'Couldn\'t tell you. I\'ve had a hole in my floor, I\'ve not kept up with the world.',
      about: {
        floor: { src: 'Sessions/Session Zero.md', say: ['Smoke first, over there. Then the squirrel. Then the boards burst up, just there, and out came the mushroom, and it just... kept growing.', 'I\'d only just varnished that floor.'] },
        finnegan: { src: 'Sessions/Session Zero.md', say: ['Hit my ceiling, he did. You can still see the mark. Up there.', 'His friends carried him out in a moth cage. Arms and legs sticking out of it every which way.'], learn: ['party'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Four of them, came in with Finnegan. I\'d know them again if I saw them. You can tell them that from me.'] },
        armour: { src: 'Sessions/Session Zero.md', say: ['Listened to that Munchkin boasting for a bit, then off he went. Night wasn\'t even over.', 'I\'ve thought about it since. Only one in here that night with any sense, I reckon.'] },
        township: { made: true, say: ['If we were still a township, there\'d be public money. For repairs. Floors, say.'] },
        petition: { made: true, say: ['I signed it. Matthew Barley, tavern. Then I had a look at the floor and put a question mark after tavern.'] },
        mist: { made: true, say: ['It stops at my door, and I\'m glad of it. Trouble is, so do the customers.'] },
      } },

    // ---------------------------------------------- the last farm
    // Nobody at the table has said where he is, so the game puts him an hour behind the party. He does not talk. He writes.
    { id: 'tommy', map: 'lastfarm', x: 26, y: 8, dir: 0, name: 'Tommy Two Cheeks', faction: 'families',
      look: { size: 's', skin: '#ecb48c', hair: '#8a4a2c', top: '#5a4a5e', legs: '#5a4a5e', cut: 'short', pin: true, tie: '#4f9a8a', hat: 'fedora', hatCol: '#6a5870', askew: true, dent: true, cheeks: true, codex: 'Tommy Two Cheeks' },
      talk: [(S, api) => {
        const met = S.flags['met:tommy'], q = S.quests.tommy || 0; S.flags['met:tommy'] = true;
        const note = (t) => ({ who: '', say: `Tommy scribbles something down and holds it up: "${t}"`, made: true });
        const give = [
          { who: '', say: 'You tell Tommy the Don\'s waiting for his letter. He blushes all the way up to the dent in his head, pulls four pages out of his hat, seals them with a boiled sweet and hands them over.', made: true },
          { do: () => { api.give('tommyletter'); if (q) api.reach('tommy', 2); else { api.setQuest('tommy', 1); S.quests.tommy = 2; } } },
          note('It\'s for the Don. Please don\'t bend it.'),
          { who: '', say: 'You\'re barely down the lane when the boiled sweet starts to slide off Tommy\'s letter.' },
          { menu: [
            { label: 'Press it down again.', leave: true, then: [{ who: '', say: 'You press it down with your thumb, and hold it there until it sets. Now your thumb\'s sticky, and your conscience is clear.' }] },
            { label: 'Read the letter.', leave: true, then: [{ do: () => { S.flags.tommyRead = true; } },
              { who: '', say: 'It says: "Dear Don. Nothing to report. On Monday they shared their soup with me. Nothing to report. On Tuesday one of them asked about my head, and listened right to the end. Nothing to report."', made: true },
              { who: '', say: 'It goes on like that for all four pages. You fold it up along his creases, very carefully, and stick the sweet back on.' }] },
          ] },
        ];
        return [
          ...(met ? [note(q >= 3 ? 'The Don wrote back. It just says "Good." I\'m keeping it.' : 'Hello again. I\'m still here.')] : [
            { who: '', say: 'A Munchkin in a good suit is standing by the lane. There\'s a dent in his head, so his hat sits sideways on it, and his cheeks are packed with candy like a hamster\'s. He gives you a nod and doesn\'t say a word.', src: 'Player Materials/People You\'ve Met.md#tommy-two-cheeks', learn: ['tommy'] },
            note('Can\'t talk, mouth full. I\'m Tommy. I\'m with the party up the road. I\'m giving them an hour, so they can have a talk without me.'),
          ]),
          askOr([
            { label: 'The Don is waiting for your letter.', if: () => q === 1, leave: true, then: give },
            { label: 'What are you writing?', if: () => !q, leave: true, then: [note('A letter to the Don, about what the party\'s been doing. I\'m on page four. It\'s hard, because I like them.'), { menu: [{ label: 'I\'ll take it to him.', leave: true, then: give }, { label: 'Good luck with it.', leave: true }] }] },
            { label: 'Offer him a sweet.', if: () => !S.flags.tommySweet, then: [{ do: () => { S.flags.tommySweet = true; } }, { who: '', say: 'Tommy\'s cheeks are already full. He considers the sweet, and he considers you, and then he spends a solid minute poking it in with one finger.', made: true }, note('Pear! Thank you. That\'s a good pear.')] },
          ]),
        ];
      }],
      shrug: { who: '', say: 'Tommy thinks hard, then writes: "Don\'t know. I wasn\'t listening. I was supposed to be."' },
      about: {
        tommy: { src: 'Sessions/Session One.md', say: ['He writes: "Somebody dropped a brick on me. It wasn\'t anybody\'s fault. It was a brick."'] },
        party: { src: 'NPC Sheets/Tommy Two Cheeks.md', say: ['He writes: "They know I tell the Don what they do. They make me breakfast anyway. The big one cuts my crusts off."'] },
        don: { made: true, say: ['He writes: "He wants to know if they do anything bad. I keep telling him I\'ll let him know."'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['He writes: "I asked him how his sister was. She\'s well."'] },
        candy: { made: true, say: ['Tommy opens wide and points along the rows for you. He\'s got eleven kinds in there, and they\'re all in order.'] },
        geese: { made: true, say: ['Tommy writes "GEESE", underlines it, and shuffles round until you\'re standing between him and the lake.'] },
      } },
    { id: 'lastfarmer', map: 'lastfarm', x: 16, y: 8, dir: 2, name: 'Farmer', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#8c8c96', top: '#6b7f3a', legs: '#4a3626', hat: 'straw' },
      talk: [(S, api) => {
        const q = S.quests.goose || 0;
        const bed = { if: (S2) => S2.health === 1 || S2.health === 2, then: [{ menu: [
          { label: 'Can I sleep in your hay?', leave: true, then: [{ do: () => api.rest() }, { who: '', say: 'You burrow into the hay by the fence and sleep like a log. You wake up fully healed.', made: true }] },
          { label: 'I\'ll manage.', leave: true },
        ] }] };
        const chat = { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] };
        if (q >= 5) {
          const g = S.quests.goose2 || 0;
          if (g === 2) return [
            ...(S.flags.goose2End === 'woken' ? [{ say: 'That second goose is up, then. I heard it from here. Everybody heard it. The man at the next farm back got such a fright he\'s gone to stay with his sister.', made: true }] : [{ say: 'Both geese came over just now, low down, round and round. They weren\'t after anything. They were just out together.', made: true, mood: 'pleased' }]),
            { say: 'I blew the horn to call my men in for their dinner, and I got two giant geese. That lake\'s hours off! They were stood at the gate before the men had put their forks down.' },
            { say: 'So you have the horn, and four silver with it. I\'ll get a bell for the men. And think where you are before you blow it, because they will come.' },
            { do: () => { api.earn(400); api.give('horn'); api.setQuest('goose2', 3); } },
          ];
          return [{ say: g === 3 ? 'I put squash out for the geese now. Don\'t know why. Yes, I do.' : S.flags.gooseHome ? 'Quiet, isn\'t it, without that goose? I keep looking up at the hayrick.' : 'Not been back, that goose. Not that I\'m watching out for it.' }, bed,
            { menu: [{ label: 'Ask about...', then: [{ ask: true }] },
              { label: 'What about the other goose, asleep in the clearing by the lake?', if: () => !g && S.flags.heapsSeen, leave: true, then: [
                { say: 'What other goose?' }, { who: '', say: 'You tell him about the leaf heap by the lake, how it rises and falls with a goose breathing away underneath.' },
                { say: 'Still asleep? It\'s been days! It\'ll be frozen, the poor... It\'s cold out there.' },
                { say: 'I\'m not fond of them. I\'m not. But you don\'t leave a creature lying out in the cold because it\'s ugly. Go back to the lake and wake it up, would you? Gently. And start at the end that hasn\'t got teeth.', made: true },
                { do: () => api.setQuest('goose2', 1) },
              ] },
              { label: 'Leave.', leave: true }] }];
        }
        if (q === 4) return S.flags.gooseHome ? [
          { say: 'It just went home? Just like that? And there was an egg?' },
          { say: 'Well. I\'d have been in a state too.' },
          { say: 'One gold, as agreed. And two silver on top, on account of the egg.' },
          { do: () => { api.earn(1200); api.setQuest('goose', 5); } },
          { do: () => api.shift('homesteaders', 1, 'You got the goose home to its egg.') },
        ] : [
          { say: 'I saw the goose go over. Ever so low, it was, and complaining all the way.' },
          { say: 'Well. You did what I asked. There\'s the one gold I promised.' },
          { do: () => { api.earn(1000); api.setQuest('goose', 5); } },
        ];
        if (q === 2 || q === 3) return [
          { say: q === 3 ? 'So it\'s lost its egg... and it thinks it\'s found it. In my hay.' : 'It\'s still up there on the hay. I\'ve checked. I keep checking.' },
          { if: () => !api.has('squash'), then: [{ say: 'Take this sack of squash and lure it off. If a goose\'ll follow anything, it\'ll follow squash.' }, { do: () => api.give('squash') }, { who: '', say: 'You shoulder the sack of squash.' }] },
          bed, chat,
        ];
        return [
          { say: q === 1 ? 'You\'re here about the goose. You\'ll have seen it. You can\'t not.' : 'Are you here about the goose? Oh, thank heavens. And if you\'re not, you are now.' },
          { say: 'A party went by to the lake, two horses with them. Next I know, there\'s a giant goose sat on my hay. I\'m not accusing anybody. But it was them.', learn: ['party', 'geese'], src: 'Sessions/Session Eleven.md' },
          { say: 'The geese off that lake go for you, as a rule. Not this one. It\'s all in a daze. This morning it said hello to the fence.', made: true },
          { say: 'It thinks the hayrick\'s its egg. I went to fork a bit off and, well, you\'d have thought I\'d stabbed it.', made: true },
          { say: 'There\'s one gold in it if you can shift that goose. I\'d go up to the lake first, though. It\'s a few hours on, up the road. Find out what that party did to it.', mark: ['lake'] },
          { do: () => api.setQuest('goose', 2) },
        ];
      }],
      shrug: 'Couldn\'t tell you. News gives up a few farms back.',
      about: {
        squirrel: { made: true, say: ['A squirrel? How big? Oh, a small one. Oh, good. I\'ve had all the big animals I can take.'] },
        geese: { src: 'NPC Sheets/Untitled Goose Friend.md', say: ['They nest up by the lake. Eleven foot, some of them, and teeth in their beaks. Teeth! What\'s a goose want with teeth? I\'d always thought it was grass they ate.', 'You can talk to one of those geese. You wouldn\'t want to talk to two.'] },
        party: { src: 'Sessions/Session Eleven.md', say: ['Two horses and no wagon, that party. And ever since, I\'ve had feathers on the road by my gate. There\'s some of them longer than I am.', 'They\'ve not come back this way. So either it went well, or it didn\'t.'], mark: ['lake'] },
        lake: { src: 'Sessions/Session Eleven.md', say: ['Few hours on, up the road. It\'s pretty. Just don\'t ever stand between a goose and the water.'] },
        sharp: { made: true, say: ['The Sharp Forest? Oh, people go. I see them go by. Coming back, now, I\'ve had one, two, three... four. Four, and I\'ve still got a finger left.'] },
        lastfarm: { made: true, say: ['There isn\'t another farm after this one. I\'ve looked.'] },
        hamlet: { made: true, say: ['Hamlet? It\'s too busy for me.'] },
      } },
  ];

  // Getting the goose home, however it was managed.
  const gooseHome = (how) => [
    { who: '', say: how },
    { do: (S, api) => { S.flags.gooseGone = true; return api.travel('lake', 18, 11, 3, 'You walk the few hours to the lake, and the goose follows.'); } },
    { if: (S) => S.flags.eggTaken, then: [{ who: '', say: 'You lay the egg back in the nest. The goose inspects your work with its left eye, then turns its head and inspects it with the right.' }],
      else: [{ who: '', say: 'There\'s a nest at the edge of the lake, with one egg in it. The goose sees it and stops dead.' }] },
    { do: (S, api) => { S.flags.eggTaken = false; S.flags.gooseHome = true; api.take('egg'); S.quests.goose = 4; } },
    { who: '', say: 'The goose lowers itself onto the egg, shuffles, fluffs everything out and shuffles again. Then it gives you a look, as if you\'d been the one making all the fuss.', made: true },
  ];

  // ---------------------------------------------------------- the railway
  // All of these people are made up. What they say about the lines is the vault's.
  const signed = (key) => ({ do: (S, api) => { S.flags['pet:' + key] = true; if (S.flags['pet:west'] && S.flags['pet:north']) api.setQuest('petition', 3); } });
  // Seaside is a day away. The one passenger train goes in the morning, so if you've missed it you wait. The trolley is slower, and goes when you do.
  const morningTrain = (api, go) => { const late = api.hour() > 9 || api.hour() < 7; if (late) api.overnight(); return go(late ? 'You sleep on the platform and catch the first train in the morning. ' : ''); };
  const byTrolley = (api, go) => { api.overnight(); return go(); };
  const fare = (map, x, y, dir, text) => ({ label: 'Climb in and ride. (20 copper)', if: (S) => !S.flags.freeRides, leave: true, then: ride(map, x, y, dir, text, 20) });
  const fares = (...to) => [fare(...to), { label: 'Climb in and ride. (Free, for a friend of the three houses)', if: (S) => S.flags.freeRides, leave: true, then: ride(...to, 0) }];
  const ride = (map, x, y, dir, text, cost) => [(S, api) => (!cost || api.pay(cost)
    ? [...(S.flags.rodeEmpty ? [] : [{ who: '', say: 'There\'s no door, so you haul yourself up and tumble in over the side. The walls curve up all round you, like the bottom of an enormous bowl.', src: 'Lore/New Squishnesta.md#the-trains' }, { do: () => { S.flags.rodeEmpty = true; } }]), { do: () => api.ride(map, x, y, dir, text) }]
    : [{ who: '', say: 'You haven\'t got twenty copper. You can always walk, plenty of people do.' }])];
  const railway = [
    { id: 'odda', map: 'station', x: 7, y: 13, dir: 0, name: 'Odda Quill', faction: 'mechanics',
      look: { size: 'd', skin: '#d9a273', hair: '#c9b48a', top: '#33425a', legs: '#2f3640', hat: 'cap', hatCol: '#8a2f3a', cut: 'bun', specs: true },
      talk: [(S, api) => {
        const met = S.flags['met:odda']; S.flags['met:odda'] = true;
        return [...(met ? [{ say: 'Oh, it\'s you! The person! I know where your form is now, I\'ve kept it out.', made: true }] : [
          { say: 'Next, please! Is it cabbages, onions, squash or sand?', made: true, learn: ['trains'] },
          { who: '', say: 'You tell her you\'re a person.' },
          { say: S.flags.netEnd ? 'A person! Oh, then it\'s the Seaside train you want, top platform, and it\'s going! It\'s actually going! I\'ve been out twice to look at it.' : 'A person! Oh dear. No, no, we do take people. There\'s one train for them, to Seaside, and it\'s... not running today. I\'m so sorry.', mark: ['seaside'] },
          { say: 'The others are all vegetables. But they go back empty, so you could ride in a goods car, that\'s twenty copper. Only do check before you sit, there\'s sometimes a bit of cabbage. Sorry.', src: 'Lore/New Squishnesta.md#the-trains', mark: ['weststop', 'northstop'] },
        ]), askOr([
          { label: 'I\'ve got a petition for the Council.', if: () => S.quests.petition === 3, leave: true, then: [
            { who: '', say: 'Odda looks at the petition. She looks at a brass slot in the wall, marked THE COUNCIL, and then at you, and starts straightening her papers.' },
            { say: 'It goes up to the Castle, whatever you put in there. I\'ve posted ever so many things myself, over the years, and I\'ve never... well. Nothing\'s come back.', made: true },
            { menu: [
              { label: 'Put the petition in the slot. (For good)', leave: true, then: [
                { who: '', say: 'In it goes, and that\'s the last you\'ll see of it. A bell rings, a long way off. Then the slot whirrs, and pokes a receipt out at you from the bottom.', fx: 'tube' }, { who: '', say: 'It says RECEIVED.', fx: 'stamp' },
                petitionEnd('council'), { do: () => { api.take('petition'); api.give('receipt'); api.setQuest('petition', 4); } },
                { say: 'It does receipts? All these years, and it does RECEIPTS?', mood: 'pleased' },
              ] },
              { label: 'Keep the petition for now.', leave: true, then: [{ say: 'What petition? I only sell tickets. I haven\'t seen a thing.' }] },
            ] },
          ] },
        ])];
      }],
      shrug: 'There\'s a form for that. There just isn\'t a window to hand it in at.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['They were built for goods. I\'ve a price for dry sand and a price for wet sand, and then a lady wants to know how much for her aunt, and I\'ve nothing! I\'ve looked under A!'] },
        seaside: { made: true, say: (S) => (S.flags.netEnd ? ['It\'s running! I sold a ticket this morning, to a person! I had to look up what you say to them. It\'s "Mind the step".'] : ['It\'s being held, I\'m afraid. There\'s something on the line at the Seaside end. I did ask them what, and they only wrote back to say how big it is.', 'Wren\'s meant to be going out there to see about it. That\'s Wren on the platform, lying down. It\'s all right, it\'s for work.']) },
        stops: { src: 'Lore/Questing Time! Geography.md#trains', say: ['They all start here, and none of them join up. So say you\'re at a stop on the West Line and your sister\'s on the North. You\'d come all the way in to me, and then go all the way out again, and that\'s two tickets. I\'m sorry.', 'I used to think that was the reason, to sell more tickets. Only it isn\'t very much money, is it? And... I\'ve got some filing to do.'] },
        deadpost: { made: true, say: ['If a letter\'s for a stop on the same line, off it goes, no trouble. If it\'s for another line, there\'s no way to send it. There isn\'t even a form. So it goes in those pigeonholes over there, and, well, it stays there.', 'And that\'s not my job, the pigeonholes. I\'d like that written down. It isn\'t anybody\'s job. I did ask whose it was.'] },
        township: { made: true, say: ['They nearly had their own stop. I\'ve still got the tickets, a whole roll. HAMLET, two thousand times, and not one torn off. I keep it dusted.'] },
        petition: { made: true, say: (S) => (S.flags.petEnd === 'council' ? ['It\'s up at the Castle now. When it rains I find I\'m thinking about it.'] : ['Oh, I couldn\'t. Not with this pen, it\'s the Station\'s pen. If it were some other pen, I... but it\'s this one.']) },
        bartholomew: { made: true, say: ['Bartholomew! The depot\'s written to me six times. Is he there, have I seen him, could I look again. If he IS here, he hasn\'t bought a ticket, and I\'d like a word with him!'] },
      } },
    { id: 'punt', map: 'station', x: 25, y: 14, dir: 0, name: 'Mr Punt', faction: 'college',
      look: { size: 'm', skin: '#f0cfae', hair: '#8a8f98', top: '#2f3f6a', legs: '#26304a', hat: 'cap', hatCol: '#2f3f6a', beard: '#8a8f98' },
      talk: meet('punt', [
        { say: 'Welcome! I am Mr Punt, the Stationmaster, and you are standing in the finest railway station in the City.', made: true },
        { who: '', say: 'You ask if there\'s another one.' },
        { say: 'There is a depot. We do not discuss the depot.', mark: ['depot'] },
      ], { say: 'No train of mine has ever been late. The moment one arrives, we set the clock to it.' }),
      shrug: 'That is not a railway matter. I am so sorry for you.',
      about: {
        station: { src: 'Lore/Questing Time! Geography.md', say: ['Every line in the country ends at this station. At that very tile! Step onto it, do. There! You are now obstructing the entire network.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The runes push the train up off the track. Gravity carries on as usual. People will say that it floats. Ducks float. My trains are REPELLED.'] },
        stops: { made: true, say: ['Numbers, yes, and quite right too. Nobody can misspell a four. And give a place a name, you know, and it begins to think that it is somewhere.'] },
        college: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The College does extremely well out of my trains. Its wizards have never ridden on one. They teleport. One hears a sort of... pop. In the middle of a conversation, very often. Pop. I say nothing.'] },
        maps: { made: true, say: ['All seven lines are on the official map! Do look. We are, I am told, the only thing on it that is in the right place. A great honour.'] },
        township: { made: true, say: ['Hamlet applied for a stop, and we drew up very handsome plans. Then the township was dissolved. I cannot stop a train at a place that does not exist, however hard the people there may wave.'] },
        seaside: { made: true, say: (S) => (S.flags.netEnd ? ['Running, and on time! I never doubted it for a moment. If anybody saw me pacing, I was inspecting the floor.'] : ['The Seaside train is experiencing a pause. They have sent us a telegram. It says "OH", and then it says "STOP". Now, is that the end of the sentence, or is it advice? I have read it a great many times.']) },
      } },
    // They ride in with the turnips. In the opening they bring you as well, unless your save is older than that.
    { id: 'mab', map: 'station', x: 19, y: 10, dir: 2, name: 'Mab Rudge', faction: 'homesteaders', voice: { pace: 1.1, pitch: 1.08 },
      look: { size: 's', skin: '#e6ad84', hair: '#b8502a', top: '#8a5a9c', legs: '#4a3a34', cut: 'bun', hat: 'straw', scarf: '#f0d070' },
      talk: [(S) => {
        const met = S.flags['met:mab']; S.flags['met:mab'] = true;
        if (met) return [{ say: S.flags.byTurnip ? 'Three hundred and nine, three hundred and ten... oh, it\'s you! Hello, love! Are you finding enough odd jobs?' : 'Three hundred and nine, three hundred and ten... hello again! It\'s four hundred all told, so that\'s ninety still on the run.', made: true }];
        return S.flags.byTurnip ? [{ say: 'You came back! I give all sorts of people a lift, and you\'re the first who\'s ever come back to say hello. Did you find the Board all right, for the odd jobs?', made: true, mood: 'pleased' }, { say: 'Still picking up turnips, me. They unload by tipping the whole car over. It\'s quick, I\'ll say that, but look at the floor!' }]
          : [{ say: 'Mind the turnips! They empty the cars by tipping them over. Very quick, and then there\'s turnips everywhere.', made: true }, { say: 'I set off from home with four hundred, so I\'m counting. When they ask me did they all get there, I want to say yes and not be fibbing.' }];
      }, { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }],
      shrug: 'No idea! I\'d ask the turnips, only they\'ve had a nasty fall and they want a rest.',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['They\'re for vegetables, not people. I just hop up on top of mine and off we go. Nobody\'s ever told me not to, and I wave at everyone.'] },
        party: { made: true, say: ['A fortnight ago I\'d never heard of them, and now I can\'t sell a turnip without a story about them. They can\'t all be true. I had one this morning with a goose in it.'] },
        candy: { made: true, say: ['My gran lives on the Red Line, and she says if it\'s got a wrapper on, you can eat it. No wrapper, leave it where it is.'] },
        families: { made: true, say: ['Five of them, on the Red Line, and they all buy my turnips. Lovely manners. Don\'t ever borrow money off them, though. I\'ve known people who did, and now they carry things.'] },
        moon: { made: true, say: ['It shot somebody, up at the College! I didn\'t see it, but everyone says. And I sleep out on top of the car, don\'t I? So I put my hat over me now. You want to get a hat.'] },
        station: { made: true, say: ['Isn\'t it beautiful? Much too good for turnips. That\'s what Mr Punt says, anyway. He\'s come over and said it every day this week, so I expect he\'ll be along in a minute.'] },
      } },
    { id: 'pell', map: 'station', x: 33, y: 15, dir: 2, name: 'Mrs Trundle', faction: 'homesteaders',
      look: { size: 'm', skin: '#f0c8a8', hair: '#a8a0a0', top: '#4a5a7a', legs: '#3a3a50', cut: 'bun' },
      talk: meet('pell', [{ say: 'Keep hold of your bags! And your friends! There\'s a man going about stealing PEOPLE. I saw him do it, as close as you are to me. Closer!', made: true, learn: ['sleeper'] }],
        { say: 'Three trains I\'ve let go without me! There were strangers on them. On every one!', made: true }),
      shrug: 'I couldn\'t say. And I\'d be careful who you go asking.',
      about: {
        sleeper: { made: true, say: ['I was in a cart, on the Hamlet road. There was a man lying there asleep, and this great big fellow crept up on him, wrapped him up in a sheet and carried him off! Like washing!', 'And the gentleman sitting next to me CRIED. I thought, thank heavens, somebody else has got feelings. And then it turned out he was ENJOYING it!'] },
        trains: { made: true, say: ['I like one with windows. Never mind the view. I want to see the robbers coming.'] },
      } },
    { id: 'plume', map: 'station', x: 15, y: 5, dir: 1, when: (S) => !S.flags.netEnd, name: 'Mrs Plume', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#4a3626', top: '#5fb0a8', legs: '#3a6a78', robe: true, hat: 'straw', cut: 'bun' },
      talk: meet('plume', [
        { say: 'I\'m going to Seaside, dear! Four years I\'ve been saving. I bought a hat for it. This is the hat.', made: true, mark: ['seaside'] },
        { say: 'It hasn\'t left yet. I came on Tuesday, to be sure of a seat, and so far I\'m first.' },
      ], { say: 'Not yet, dear, but I\'ve chosen my seat. On the end, so there\'s nobody between me and the sea.' }),
      shrug: 'Don\'t ask me, dear. I\'m on my holidays.',
      about: {
        seaside: { src: 'Sessions/Session Five.md', say: ['There\'s a beach. And the man said that for the last stretch you can see the sea from the train, with the light on it. With the light on it...', 'Oh, I shan\'t go in. I\'m just going to stand there and look at it, until I\'ve had my money\'s worth.'] },
        trains: { made: true, say: ['It\'s got SEATS, dear. Go and see! All the others are made for cabbages, and then somebody sat down and thought, people will be wanting to sit. I think that\'s so kind.'] },
        station: { made: true, say: ['I\'ve been all round it since Tuesday, and what I like best is the board. All those little flaps going at once! I sleep next to it. I don\'t even wake up now.'] },
        war: { made: true, say: ['He\'s gone to that, my husband. He writes. It\'s mostly his dinners. I\'m going to find him a shell at Seaside, a nice one, and post it to him.'] },
        stops: { made: true, say: ['I\'m from the sixth stop, on the East Line. It hasn\'t got a name, so we say we\'re from the Sixth. Like a regiment!'] },
      } },
    { id: 'wren', map: 'station', x: 30, y: 9, dir: 3, still: true, when: (S) => !S.flags.wrenUp || !!S.flags.wrenBack, name: 'Wren', faction: 'college',
      look: { size: 'm', skin: '#a9764f', hair: '#2a1c24', top: '#6a7a4a', legs: '#4a4a3a', cut: 'tuft', specs: true },
      looks: (S) => (S.flags.wrenBack ? null : { lie: 2 }), // until there is a job on, and somebody to do it with
      talk: meet('wren', [
        { who: '', say: 'Somebody\'s lying face down on the platform with one arm hanging over the edge, polishing a rune on the track by feel.' },
        { say: 'Hello! Don\'t mind me. Polishing a rune costs next to nothing, and sending me out to fix a dead one costs a fortune. So they won\'t pay for the polishing, and the runes die, and they send me. I\'ve brought my own cloth.', made: true, src: 'Lore/New Squishnesta.md#the-trains', learn: ['trains'] },
      ], { say: 'Keep off the edge! No, you won\'t fall, I\'ve just cleaned it. Look, it\'s still shiny.' }, [
        { label: 'I can help you carry that rope. (Ride to Seaside)', if: (S) => !S.flags.netEnd, leave: true, then: [
          { say: 'Oh, would you? They said to bring all the rope the railway owns, and I said fine, and then I saw it. There\'s so much rope.', made: true },
          { who: '', say: 'Wren\'s trolley is hovering behind the Seaside train: a flat slab of stone with a pump handle at each end. One goes down, the other comes up, and along you go. You grab one and Wren grabs the other.' },
          { do: (S, api) => { S.flags.wrenUp = true; if (!S.quests.nets) api.setQuest('nets', 1); return byTrolley(api, () => api.ride('seaside', 24, 20, 3, 'You pump while Wren rests, and Wren pumps while you rest, all night and most of the next day. Now you know what a whole railway\'s worth of rope weighs.')); } },
        ] },
      ]),
      shrug: 'Sorry, I only do runes. Does it glow?',
      about: {
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['There\'s a rune under the car and a rune on the track, and they can\'t stand each other, so up goes the car. Keep the pair of them clean, give it a shove, and off it goes.', 'It\'s the same with families.'] },
        stops: { src: 'Lore/Questing Time! Geography.md#trains', say: ['I asked if I could join two up. Just a little bit of track, one line to the next, so people could pop over and see each other. I said I\'d do it in my own time, for nothing.', 'They sent me a very nice letter back. It said no. And now I get less of my own time.'] },
        college: { src: 'Lore/New Squishnesta.md#the-trains', say: ['I work for them, technically. Field technician. I\'ve got a chair up there with my name on it, and I\'m told it\'s very comfy. I\'ve not sat in it yet.'] },
        sky: { made: true, say: ['Every rune lit up. All seven lines, all at once, right out to the sea, and you could have read a book by it. I\'ve never seen anything so beautiful. Then I had to go and check them all, and I got home nine days later.'] },
        seaside: { made: true, say: (S) => (S.flags.netEnd ? ['There\'s still sand in the trolley. I could clean it out. I\'m not going to.'] : ['I\'ve got to go out and see what\'s blocking the line. First they sent a message saying bring a rope. Then there was another one, saying bring all the rope. So it\'s... big, I think.']) },
        depot: { made: true, say: ['The dwarves down there do their own runes, and never mind the rulebook. Theirs are better than ours.'] },
      } },
    // ------------------------------------ the end of the West Line
    { id: 'thrupp', map: 'weststop', x: 16, y: 11, dir: 0, name: 'Gammer Thrupp', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#e6e2da', top: '#7a8f4a', legs: '#5a4630', hat: 'straw', cut: 'bun', apron: true },
      talk: [(S, api) => {
        const met = S.flags['met:thrupp']; S.flags['met:thrupp'] = true;
        const hello = met ? [] : [
          { say: 'You never rode out here in an empty car! There\'s never anybody in the empties, dear. That\'s why we call them empties!', made: true },
          { say: 'This is the end of the line, and welcome to it! I\'d tell you what the village is called, but we\'re still voting.', learn: ['stops'] },
        ];
        if (S.flags['pet:west']) return [{ say: S.flags.westVote === 'dawn' ? 'I ring the bell at dawn now, as voted! They moan, they groan, and up they all get. Oh, it\'s glorious.' : 'Breakfast bell, as voted! And do you know, they\'re all awake at dawn anyway. Always were. They used to lie there waiting for me to ring it, so they could be cross about it.', made: true }, askOr([])];
        if (S.quests.petition !== 2) return [...hello, { say: 'We\'ve fourteen voters here, and it\'s seven against seven every time. There were fifteen, when we had old Hob. He died, bless him.', made: true }, askOr([])];
        if (!S.flags.westWork) return [...hello,
          { say: 'Hamlet? Is there really a Hamlet? I\'ve seen it on the map, but they\'ve put Seaside on the map too, and I\'ve never met a soul who\'s been there.', made: true },
          { say: 'Now, the village can\'t sign a thing unless it votes to, and it\'ll be seven against seven. It\'s been seven against seven for eleven years, ever since we lost old Hob. He was our fifteenth.', learn: ['petition'] },
          { say: 'Unless YOU\'RE the fifteenth! The rule says a voter lives here, or has done a day\'s work here. So, off you go to Wat. He\'s got a train car to fill, and he\'ll be glad of you. Shoo!' }, askOr([])];
        return [
          { say: 'Hands, please! Oh, that\'s a proper blister. One day\'s work, done. You\'re one of us tonight, dear, and you\'ve got a vote.', made: true },
          { who: '', say: 'Gammer Thrupp swings the bell with both arms and the village comes tramping in from the fields, mud to the knee. Without being told, all fourteen shuffle into two rows, seven a side.', fx: 'handbell' },
          { say: 'Order! Item one, before we get to any petition: is the bell rung at dawn, or at breakfast? Seven say dawn, seven say breakfast, and so they\'ve said for eleven years. Our fifteenth voter will now settle it. Well, dear? Which?' },
          { menu: [
            { label: '"Dawn."', leave: true, then: [{ do: () => { S.flags.westVote = 'dawn'; } }, { who: '', say: 'Half the village cheers for dawn, and the other half says it saw this coming. One old boy on the losing side says he\'s just glad it\'s settled, and then looks surprised to find that he means it.' }] },
            { label: '"Breakfast."', leave: true, then: [{ do: () => { S.flags.westVote = 'breakfast'; } }, { who: '', say: 'Half the village cheers for breakfast. The other half mutters that the cabbages won\'t like it.' }] },
          ] },
          { say: 'Item two! The petition from Hamlet. Hands up, high up, everybody who\'s willing to sign!' },
          { who: '', say: 'You stick your hand up and start counting. You only need eight. Every hand in the village is up.', mood: 'pleased' },
          { say: 'Well! We couldn\'t go seven against seven on this one. It\'s come all this way to see us, it would\'ve looked rude. Now stop gawping, all of you, and somebody find a pen!' },
          { who: '', say: 'Everybody signs. Then they spot the space beside each name for where you\'re from, and nobody knows what to write in it. One by one, they all turn to Gammer Thrupp.' },
          { who: '', say: 'Gammer Thrupp takes the pen, thinks it over, and writes HERE.' }, signed('west'),
          { do: () => { if (S.quests.petition === 3) return [{ who: '', say: 'Both villages have signed. Now you need to know who to hand the petition to. Go back to Hamlet and ask the old woman.' }]; return null; } },
        ];
      }],
      shrug: 'I\'d have to put that to a vote.',
      about: {
        stops: { src: 'Lore/Places/Hamlet.md', say: ['Hamlet gets a whole name, lucky things. We don\'t even get a number. What do we get? "Last"!', 'Oh, we\'ve voted on a name. Seven for Cabbageton, and seven for anything on this earth but Cabbageton.'] },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['There\'s the one train. It goes to the City and it comes back. I asked the railwayman once where the line went the other way, and he said, "It doesn\'t, missus. It ends here."'] },
        petition: { made: true, say: (S) => (S.flags['pet:west'] ? ['Have you seen where it says HERE? That\'s us! You\'d know it anywhere, it\'s the one with the cabbage stuck to it.'] : ['Oh, they\'ve lovely handwriting in Hamlet. Look at that H! And is that a paw print?']) },
        township: { made: true, say: ['The City wrote to Hamlet to say it wasn\'t a township any more? An actual letter? With a stamp? Nobody\'s ever sent US a letter.'] },
        deadpost: { made: true, say: ['We write every year, you know, to any other villages there might be. Nobody\'s ever written back. We talked it over, and decided they must be shy.'] },
        war: { src: 'Sessions/Session One.md', say: ['They came and took a third of our cabbages for the war. We called a vote on whether to ask them why. Seven said ask, seven said don\'t, and by then they\'d gone.'] },
      } },
    { id: 'wat', map: 'weststop', x: 21, y: 6, dir: 0, name: 'Wat', faction: 'homesteaders',
      look: { size: 'l', skin: '#d9a273', hair: '#a8562a', top: '#c99a2e', legs: '#4a3626', cut: 'tuft' },
      talk: [(S, api) => {
        const want = S.quests.petition === 2 && !S.flags.westWork, met = S.flags['met:wat']; S.flags['met:wat'] = true;
        return [
          ...(met ? [{ say: S.flags.westWork ? 'Hello, you. You\'re stronger... that\'s the loading. Come again any time.' : 'Up, and over. Up, and... oh. Hello. Sorry. Can\'t stop. Up...', made: true }] : [
            { say: 'You load a car from the bottom. I\'ve tried it... from the top. They don\'t stay.', made: true },
            { say: 'Every cabbage I ever picked... went off in one of these. I\'ve never seen where they go, after. Somewhere nice... I hope.', src: 'Lore/Places/Squishnestashire.md' },
          ]),
          askOr([{ label: want ? 'Thrupp sent me to help you fill your car. (A day\'s work)' : 'Can I help you fill that car? (A day\'s work)', leave: true, then: [
            { if: () => api.night(), then: [{ who: '', say: 'You agree to start in the morning, and bed down on the leaves in the bottom of the car. You\'re woken by a cabbage landing on your stomach, then another. Wat\'s made an early start.' }, { do: () => api.overnight() }] },
            { say: 'It\'s six hundred cabbages... into the car... before dark. I count them. It goes quicker. Ready? One...', made: true },
            { check: { stat: 'con', dc: 8, label: 'Load six hundred cabbages', hurt: 'You pull something in your back.', planned: true },
              pass: [{ who: '', say: 'Up, and over. Up, and over. First your back aches, then your arms, and somewhere past four hundred you stop thinking altogether. You\'re just the bit between the ground and the car, and it\'s oddly peaceful.' }, { do: () => api.earn(150) }, { say: 'All six hundred. Here... a silver and a half. And the last cabbage. You keep that one.', mood: 'pleased' }],
              fail: [{ who: '', say: 'About ninety cabbages in, your arms give out. Wat loads the rest around you, and never says a word about it.' }, { do: () => api.earn(80) }, { say: 'Here\'s eighty copper... for the ninety. It\'s a bit under, sorry. A few of them got dropped.' }] },
            { do: () => { api.untilDark(); if (want || S.quests.petition === 2) S.flags.westWork = true; } },
            { if: () => S.quests.petition === 2 && !S.flags['pet:west'], then: [{ who: '', say: 'You\'ve got a magnificent blister. Go and show it to Gammer Thrupp, to prove you\'ve done a day\'s work.' }] },
          ] }]),
        ];
      }],
      shrug: 'I wouldn\'t know. I just lift them up, and over.',
      about: {
        trains: { made: true, say: ['You put six hundred cabbages in a car... and it doesn\'t sink. Not an inch. Put your hand underneath, go on. You can feel it... pushing back.'] },
        stops: { made: true, say: ['I voted we call it Watton. After... well, me. And six other people put their hands up. I didn\'t know I had six friends.'] },
        candy: { made: true, say: ['We found a sweet once... in the bottom of an empty car. Pink. We cut it into fourteen.'] },
        seaside: { made: true, say: ['The sea? It might be bigger... than a cabbage field. It won\'t be as green, though.'] },
        geese: { made: true, say: ['A giant goose flew over last week. I said good morning. From under the car... but I did say it.'] },
      } },
    { id: 'nell', map: 'weststop', x: 12, y: 12, dir: 2, name: 'Nell', faction: 'homesteaders',
      look: { size: 's', skin: '#f1d2b0', hair: '#a8562a', top: '#e07a4a', legs: '#355070' },
      talk: meet('nell', [
        { say: 'Have you ever had an ONION?', made: true },
        { say: 'I\'ve only seen one in a book. It was a whole onion, and then you turned the page and it was CUT IN HALF!' },
      ], { say: 'What\'s an onion LIKE? Is it like a cabbage? Is it better?' }),
      shrug: 'I don\'t know. We only do cabbages here.',
      about: {
        squirrel: { made: true, say: ['Is there a squirrel in your bag? Is it a WILD one? I had a wild beetle, but he went home.'] },
        stops: { made: true, say: ['There\'s another village, a day\'s walk, THAT way, and they\'ve got onions! I saw the smoke! I swear on my boots I did, and nobody believes me!'], mark: ['northstop'] },
        hamlet: { made: true, say: (S) => (S.flags['pet:west'] ? ['Hamlet\'s got shiny mist AND a hole in the floor? All this time? And I\'ve been HERE, with CABBAGES?'] : ['Gammer says Hamlet\'s made up. The map people had an empty corner, so they drew one in.']) },
        trains: { made: true, say: ['I\'m going to find out where the trains go. I\'ll get in a car and lie down with the cabbages and BE a cabbage, and nobody\'ll know. Don\'t tell Wat.'] },
        party: { made: true, say: ['Is it true one of the adventurers has squirrels? How many? Can they talk? What do they SAY?'] },
      } },
    // ---------------------------- the fourth stop on the North Line
    { id: 'onley', map: 'northstop', x: 9, y: 6, dir: 0, name: 'Josper Onley', faction: 'homesteaders',
      look: { size: 's', skin: '#c98d62', hair: '#8c8c96', top: '#8a5a6a', legs: '#4a3626', hat: 'straw', beard: '#8c8c96' },
      talk: [(S, api) => {
        const met = S.flags['met:onley']; S.flags['met:onley'] = true;
        const hello = met ? [] : [{ say: 'If you\'re crying, it\'s the onions. If you aren\'t crying, give it a minute.', made: true, learn: ['stops'] }];
        if (S.flags['pet:north']) return [{ say: 'We\'ve written back to Hamlet. Took us long enough. Sib\'s delivering it by hand, on foot, the whole way. Thirty years she\'s wanted to do that.', made: true }, askOr([])];
        if (S.quests.petition === 2 && api.has('oldletters')) return [
          { who: '', say: 'You hand over the two old letters, Hamlet\'s and his village\'s. He can\'t stop staring at the post office\'s stamp: NO SUCH LINE.' },
          { who: '', say: 'He reads the one from Hamlet. His lips move.' },
          { say: 'The City was going to strike them off as a township. They wanted us to sign a letter... to stop it.', made: true },
          { say: 'And this one\'s ours. Same week. We were asking them to stand up to the City with us... and they were asking us.' },
          { say: 'We\'d have signed it. We\'d have signed it that same day. Twenty years I\'ve been refusing to speak to Hamlet... and they didn\'t even know.' },
          { who: '', say: '"Onions," says Josper, mopping his eyes. Then he\'s off along the row, banging on every door to fetch them out to sign.' },
          { who: '', say: 'The whole village signs. Then Josper comes to the space for the village\'s name, which they haven\'t got, so he runs a finger up the page to see what the last lot put.' },
          { who: '', say: S.flags['pet:west'] ? 'They put HERE. Josper rubs his chin for a bit, then writes ALSO HERE.' : 'Nobody else has filled it in yet. Josper writes ALSO HERE anyway. "Some other village is bound to put HERE," he says.' },
          signed('north'), { do: () => (S.quests.petition === 3 ? [{ who: '', say: 'Both villages have signed. Now you need to know who to hand the petition to. Go back to Hamlet and ask the old woman.' }] : null) },
        ];
        if (S.quests.petition === 2) return [...hello,
          { say: S.flags.northAsked ? 'Bring me Hamlet\'s answer to our letter, and I\'ll sign your petition. Not before.' : 'You want us to sign something for Hamlet? No.', made: true },
          { if: () => !S.flags.northAsked, then: [
            { say: 'Twenty years ago, when Hamlet was still a township, we wrote and asked them to stand up to the City with us. We\'d never asked anybody for anything before.' },
            { say: 'And they never answered. They could\'ve said no! I\'d have respected a no. You go and tell Hamlet we\'re still waiting to hear back.', learn: ['deadpost'] },
            { do: () => { S.flags.northAsked = true; } },
          ] }, askOr([])];
        return [...hello, { say: met ? 'Still onions.' : 'We grow onions here, and that\'s all we grow. I wouldn\'t know a carrot if I was standing on it.', src: 'Lore/Places/Squishnestashire.md' }, askOr([])];
      }],
      shrug: 'Is it to do with onions? No? Then I can\'t help you.',
      about: {
        stops: { made: true, say: ['We\'re the fourth stop, so I suppose there\'s a third. And a fifth, it stands to reason. I waved at the third once.', 'We did try for a name once. Everybody agreed on THE. Then somebody suggested a second word, and that was the end of that.'] },
        hamlet: { made: true, say: (S) => (S.flags['pet:north'] ? ['Good people, in Hamlet. Fine people. I\'ve always said so. Well... I\'ve said so since Tuesday.'] : ['They think they\'re better than everybody. Somebody gives them a name, and they can\'t even answer a neighbour\'s letter.']) },
        township: { made: true, say: (S) => (S.flags['pet:north'] ? ['The City writes to say Hamlet\'s not a township, and that letter gets there, no trouble at all. We write to Hamlet, and ours doesn\'t. The post works very well when it\'s the City\'s post.'] : ['I heard Hamlet had lost its township. I wasn\'t sorry. ...I was a bit sorry.']) },
        deadpost: { made: true, say: (S) => (S.flags['pet:north'] ? ['Twenty years, our letter sat in a pigeonhole in a wall at the Station. And the pigeonhole had a NUMBER on it!'] : ['We sent it. Sib put that letter on the train with her own two hands, so don\'t you start.']) },
        trains: { src: 'Lore/Questing Time! Geography.md#trains', say: ['The City\'s an hour off by rail. The nearest village is a day\'s walk, and more if it\'s raining. So you tell me who they built the railway for.'] },
        seaside: { made: true, say: ['Seaside\'s on up this same line. The passenger train goes through, but it doesn\'t stop for us. They all look out of the windows at me, so I hold up an onion.'] },
      } },
    { id: 'sib', map: 'northstop', x: 20, y: 10, dir: 0, name: 'Sib Carrow', faction: 'homesteaders',
      look: { size: 'm', skin: '#e4b892', hair: '#5a5560', top: '#a8433a', legs: '#3a3444', hat: 'cap', hatCol: '#a8433a', cut: 'bun' },
      talk: meet('sib', [
        { say: 'I\'m the post, here. I empty that box, and I see it all onto the train to the City.', made: true },
        { say: 'Thirty years, now. We\'ve not had a letter back yet, not one, but they must be ever so busy.', learn: ['deadpost'] },
      ], { say: 'No post today. I look every day, though.' }),
      shrug: 'I don\'t know, I\'m afraid. I could write to somebody?',
      about: {
        deadpost: { made: true, say: (S) => (S.flags['pet:north'] ? ['Our letter, and Hamlet\'s? In the same pigeonhole? Side by side, you said?', 'Half an inch apart! Well, that\'s delivered. That\'s as good as delivered.'] : ['It all goes down to the City on the train, and then they\'ll pop it on the right line and send it out again. I should think.', 'I\'ve never liked to ask at the Station, in the City, what happens to them after. They might think I didn\'t trust them.']), mark: ['station'] },
        stops: { made: true, say: ['We\'ve no proper name, so I put "Fourth Stop, North" on the back, for the reply. One year I started them "Dear Sir". One year I just put "Please".'] },
        hamlet: { made: true, say: ['Hamlet\'s a day\'s walk over the fields, and a bit. I\'ve thought about it. I\'ve got the boots.'] },
        trains: { made: true, say: ['It\'s a very quick train, I will say that for it. I don\'t know what it does with the letters, but it does it quickly.'] },
        college: { made: true, say: ['The College doesn\'t write to us either. But it\'s ever such nice paper they\'ve got, to not write on.'] },
      } },
    { id: 'tam', map: 'northstop', x: 14, y: 6, dir: 3, name: 'Tam Reddle', faction: 'homesteaders',
      look: { size: 's', skin: '#e8b48a', hair: '#d8a04a', top: '#5f7fa8', legs: '#4a4252', apron: true, cut: 'swept' },
      talk: meet('tam', [
        { who: '', say: 'A Munchkin is plaiting onions into a rope, fingers flying, and crying so hard that the tears are dripping off their chin.' },
        { say: 'You stop crying after a year of onions, they told me. Well, I\'ve done nine, and look at me! Habit, I expect. Pass that rag?', made: true },
      ], { say: 'I\'m fine! It\'s only the onions.' }),
      shrug: 'Sorry, sorry, I can\'t see what you\'ve got there. My eyes are streaming.',
      about: {
        stops: { made: true, say: ['I said we should call it THE BROOK. We haven\'t got a brook, no, but I thought if we had the name up, one might come.'] },
        redline: { src: 'Lore/Factions.md#the-five-families', say: ['My brother moved to the Red Line. It\'s all sugar there, he says! He posted me a sweet, and I went and plaited it into a rope, and off it went to the City. Sorry. Strong ones, these.'] },
        candy: { src: 'Lore/Places/Squishnestashire.md', say: ['There\'s whole forests of candy! Not on our line, not up North, but they say you can smell them for miles. I\'d walk right past. I can\'t smell anything but onion.'] },
        geese: { made: true, say: ['A giant goose? It won\'t come here, not with this smell. Nobody does!'] },
        sky: { made: true, say: ['The night the sky went white, we all came out and stood there with tears running down our faces. Well, we\'re like that every day, with the onions. So you couldn\'t tell if anybody was upset.'] },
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
    { say: 'Alby? Yeah, he was out here at eight that morning. Shouting at us to get off the stone, the one where they filled the hole in.', made: true },
    { say: 'He does it every morning. We\'d miss it if he stopped.' },
    potFound('seen'),
  ];
  const bookIt = (stat, name) => ({ label: `Read it with ${name}.`, leave: true, then: [
    { check: { stat, dc: 7, label: 'Read between the lines', hurt: 'The print\'s so tiny that it makes your head pound.', planned: true },
      pass: [
        { who: '', say: 'The word "generously" turns up eleven times. After the first few you start slowing down whenever you see it, to check what\'s sitting next to it.' },
        { who: '', say: 'A third of the Red Line was "generously given" away. You hunt for who was living there at the time, and the book doesn\'t say. There\'s a footnote where the names ought to be. It says "see drains".', learn: ['ceding'], src: 'Lore/Factions.md#the-millbanks' },
      ],
      fail: [{ who: '', say: 'You learn that walling off the Red Line was a kindness, and that everybody concerned was very generous about it. There\'s a handsome engraving of the wall. You close the book feeling a good deal better informed.' }] },
    { do: (S) => { S.flags.readKindness = true; } },
  ] });
  const college = [
    { id: 'carver', map: 'quad', x: 25, y: 27, dir: 2, name: 'Stone carver', faction: 'mechanics',
      look: { size: 'd', skin: '#c99a78', hair: '#8a8f98', top: '#8d8577', legs: '#4c4a55', beard: '#8a8f98', apron: true },
      talk: meet('carver', [
        { say: 'See that seal, over the arch? The College\'s. Just finished it. Second time this month. They wanted it looking new.', made: true },
        { say: 'I said, it does look new. They said, could it look newer?' },
      ], { say: 'Don\'t lean on my seal. I\'ll know.' }),
      shrug: 'No idea. I do letters. Ask me about an R.',
      about: {
        college: { src: 'Lore/Places/The Archway.md', say: ['That\'s their seal, up over the arch. Same one\'s on their envelopes. I get paid by the arch. Some other poor devil does the envelopes.'] },
        bridge: { made: true, say: ['Walked over the new one this morning. It\'s a train car. Looks like a bath to me. Decent bath, mind. I\'d have given it a rim.'] },
        sky: { src: 'Lore/The College of Mages.md', say: ['It burnt a hole in that lawn you could drop a house down. So the College fills it with sand and turns the sand to stone. I\'ve been over it on my hands and knees. Not one join. Not one! Makes me feel ill.'] },
        castle: { src: 'Lore/The College of Mages.md', say: ['Follow the road till it stops. That\'s the crater. Castle\'s on the other side of it.'] },
      } },
    { id: 'tibb', map: 'quad', x: 20, y: 11, dir: 1, name: 'Tibb', faction: 'college',
      look: { size: 'm', skin: '#e4b892', hair: '#5a3a28', top: '#4a6a9a', legs: '#4a6a9a', robe: true, hat: 'pointed', hatCol: '#4a6a9a', cut: 'tuft' },
      talk: [(S) => (onPot(S, 'seen') ? sawAlby : S.flags['met:tibb'] ? [{ say: S.flags.bagWon ? `${S.flags.bagBest} kicks! That's the record, and it's yours! We've been practising like mad, me and Orsa. We're up to nine!` : 'Twenty-one kicks! That\'s our best, that\'s the one to beat! We did it with our eyes shut! And then we opened them and it was four.' }, askOr([playBag])] : [
        { do: (S2) => { S2.flags['met:tibb'] = true; } },
        { say: 'Everybody\'s gone home for the holidays! Not us, we live here, me and Orsa. D\'you want a go? It\'s a bean bag! Come on!', made: true }, askOr([playBag]),
      ])],
      shrug: 'Ask Orsa! She actually did the reading.',
      about: {
        greater: { made: true, say: (S) => (S.flags.greaterDone ? ['That was YOU? We were out here all night! We got to fifty-three! Some of those I counted twice.'] : ['I wish somebody\'d light this place up properly! It gets dark and whoosh, another bean bag on the roof. There\'s loads up there!']) },
        dragon: { made: true, say: ['The invisible dragon\'s completely real! I stood right next to it! Couldn\'t see a thing!'] },
        chits: { made: true, say: ['I wrote a chit once that just said "something good". And I got a pear! It was a really good pear!'] },
        tea: { src: 'Lore/The College of Mages.md', say: ['Somebody put enough poison in a teapot to flatten an elephant, and somebody drank it! And nobody knows who did it! So we only drink squash now.'] },
        sky: { src: 'Sessions/Session Five.md', say: ['There was a party on! Best one ever, right up until the sky went white.'] },
        college: { made: true, say: ['Stairs, mostly! You do get to love them. They don\'t love you back!'] },
      } },
    { id: 'orsa', map: 'quad', x: 21, y: 13, dir: 1, name: 'Orsa', faction: 'college',
      look: { size: 'm', skin: '#d8c0dc', hair: '#e6dfc0', top: '#7a4f8a', legs: '#7a4f8a', robe: true, ears: true, specs: true },
      talk: [(S) => (onPot(S, 'seen') ? sawAlby : S.flags['met:orsa'] ? [{ say: 'Tibb does the counting. I keep it in the air, so that there\'s something to count.' }, askOr([playBag])] : [
        { do: (S2) => { S2.flags['met:orsa'] = true; } },
        { say: 'Would you like a turn with the bean bag? Stand just here. It\'s the one spot on the quad where we\'ve never lost one down a drain.', made: true }, askOr([playBag]),
      ])],
      shrug: 'I took that course, and this wasn\'t on it.',
      about: {
        greater: { made: true, say: (S) => (S.flags.greaterDone ? ['I sat up by it and finished all of next week\'s reading. Then I remembered that it\'s the holidays.'] : ['It\'s a third-year rune, and it takes two people. Tibb says the hard part would be finding a friend.']) },
        elementals: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['Each kind hums its own note, so you can tell them apart with your eyes closed. One isn\'t meant to approve of Conjuration, but I do like that.'] },
        sky: { src: 'Lore/The College of Mages.md', say: ['A beam of light came down and burned straight through the lawn, into the dungeons under Conjuration. Transmutation filled in the hole afterwards. It\'s one solid piece of stone, and it goes all the way down.', 'If you jump on it, it sounds hollow underneath. Jumping on it is forbidden, of course. You\'d want to use both feet.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['A chit is an IOU. All the books anybody lends or borrows go into one shared account, so when you write a chit asking for a book, the book appears.', 'It works because nobody\'s ever checked the account.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Elves founded it, as a charity, to teach humans. I\'m an elf, so I ought to be doing well. I am, in everything but Evocation. It runs on feelings, and I\'m failing it.'] },
        tea: { made: true, say: ['Everybody asks who poisoned the tea. Nobody\'s asked Alby how he is.'] },
      } },
    { id: 'queuer', map: 'hall', x: 25, y: 3, dir: 1, name: 'Somebody queueing', faction: 'college',
      look: { size: 'm', skin: '#8a5a40', hair: '#1f1a22', top: '#3f7a6a', legs: '#3f7a6a', robe: true, cut: 'short' },
      talk: meet('queuer', [
        { say: 'Oh, hello. I\'m just waiting for a floating stone. To go up.', made: true },
        { who: '', say: 'Both stones are bobbing right there, empty. You look round for the rest of the queue. There isn\'t one.' },
        { say: 'Well, yes, but one likes to give it a moment first.' },
      ], { say: 'After you. No, after you.' }),
      shrug: 'I wouldn\'t want to speak out of turn. Somebody further up might know.',
      about: {
        college: { made: true, say: ['In term the queue goes right back to the door, and you make friends. I made one. She was lovely. Then she got to the front.'] },
        tea: { made: true, say: ['I was queueing for breakfast that morning. It was only me, but I didn\'t like to go straight in. It seemed a bit forward.'] },
      } },
    { id: 'crome', map: 'hall', x: 12, y: 6, dir: 2, name: 'Mr Crome', faction: 'college',
      look: { size: 'm', skin: '#e8cdb4', hair: '#6a6470', top: '#4c5058', legs: '#3a3c46', specs: true, cut: 'short' },
      talk: [(S, api) => {
        const q = S.quests.pot || 0, n = ['book', 'seen', 'card'].filter((k) => S.flags['pot:' + k]).length;
        if (q === 1) return [
          { say: ['You\'re here about the teapot. Yes. There is a form. There is a box on the form, "Person responsible", and the box requires a name. I don\'t... It does require a name.', 'That\'s one point in Alby\'s favour. I can\'t fill in a box on the strength of one. You\'d need to bring me more.', 'That\'s two. I\'m still holding the pen.'][n], made: true },
          { say: n ? 'Is there anything else?' : 'Alby was found with the teapot, and he had washed it. I\'m not saying that he did it. I\'m saying that he\'s... a name. That would fit.' },
          askOr([]),
        ];
        if (q === 2) return [
          { who: '', say: 'You lay it all out for him. The porters\' book has Alby on the quad at eight. Two students heard him there. And the card over his sink says WASH ALL POTS AT ONCE, signed Groundskeeping.' },
          { say: 'Groundskeeping. That\'s... that\'s us. That\'s our card.' }, { who: '', say: 'You tell him it is.' }, { say: 'I wrote that card. I told him to wash it.', mood: 'cross' },
          { check: { stat: 'cha', dc: 7, faction: 'college', label: 'Persuade him to leave Alby\'s name off', hurt: 'You argue it standing up, for so long that your feet throb.', planned: true },
            pass: [{ say: 'I could put "Not known". There\'s no rule against it. It\'s only that nobody ever has.' }, { who: '', say: 'He writes "Not known", slowly, in the most beautiful handwriting, and blots the ink.' }],
            fail: [{ say: 'But I can\'t leave it blank. They\'d send it back. To me.' }, { who: '', say: 'Then let them send it back, you tell him, as often as they like, until somebody finds out who did it. He sits there for ages. Then he writes "Not known", and goes white, as if he\'s just robbed a bank.' }] },
          { say: 'We were told to tidy up, after the poisoning. I took that to mean finding a name.' },
          { do: () => { api.setQuest('pot', 3); api.shift('college', 1, 'You showed that Alby didn\'t poison the tea.'); } },
        ];
        return [{ say: q > 2 ? 'The form hasn\'t come back. I check every morning. It hasn\'t come back.' : 'If it\'s about the lawn, there\'s a form. There was also a form for the hole in the lawn. It was on the lawn.', made: true }, askOr([])];
      }],
      shrug: 'There\'ll be a form for that. There must be. ... Is there not a form for that?',
      about: {
        tea: { src: 'Lore/The College of Mages.md', say: (S) => (S.quests.pot > 2 ? ['I put "Not known". It\'s the truth. I had Alby\'s name all ready, before, and I wasn\'t sleeping. I sleep quite well now.'] : ['Sleeping-willow bark. Enough to fell an elephant. "Willow" has two Ls. I looked it up, to be certain.', 'Who poured it is not a matter for me. I complete the form. That\'s all I do. I complete it.']) },
        college: { src: 'Lore/The College of Mages.md', say: ['The wizards have a council of their own. It sits above mine. In all my time they\'ve never once come down to see what we do, and relations are excellent.'] },
        sky: { made: true, say: ['I had to file the report. "Cause", it said, and then some boxes. None of them was the sun.'] },
        chits: { made: true, say: ['I prefer a form. You write on a chit and the thing simply happens. A form does nothing until somebody reads it. I find that a comfort.'] },
      } },
    { id: 'ottoline', map: 'reading', x: 16, y: 8, dir: 0, name: 'Ottoline Pinch', faction: 'college',
      look: { size: 'm', skin: '#f0d2b4', hair: '#c9b184', top: '#5a6f4a', legs: '#4a4038', specs: true, cut: 'bun' },
      talk: [(S, api) => {
        const q = S.quests.chit || 0;
        if (q < 2) return [
          { say: 'A visitor! Oh! Stay there, please, just there, I\'ve got a stamp for visitors.', made: true, learn: ['chits'], mood: 'pleased' },
          { who: '', say: 'She blows the dust off a stamp that\'s never been used, inks it with great care and prints VISITOR on the back of your hand.', fx: 'stamp' },
          { say: 'Now, you needn\'t go looking for anything. You tell me a subject, and the book comes to you! So. What would you like a book about?', src: 'Lore/The College of Mages.md#how-the-college-works' },
          { menu: [
            askAtlas, askCorrections,
            { label: 'Who blew up the bridge?', then: [{ say: 'Oh, but that\'s a question. We only do subjects. I could find you something on bridges?' }] },
            { label: 'The night the sky went white.', then: [{ say: 'All we have on that is a box of letters complaining about the lawn.' }] },
            { label: 'The Red Line.', leave: true, then: [
              { who: '', say: 'Ottoline\'s pen stops over the paper. Then she writes, in her very neatest hand, "One book on the Red Line, for a visitor", and feeds the chit into the tube by her desk.', fx: 'tube' },
              { who: '', say: 'Before long a book comes flapping in over the shelves. It circles the room, makes up its mind and thumps down by your elbow.', fx: 'thunk' },
              { who: '', say: 'The cover says SOME DRAINS OF THE LOWER LAWN, Volume Two.' },
              { say: 'Drains? But I wrote it so neatly.' },
              { say: 'But a chit does exactly what\'s written on it, always. So if I asked for the Red Line and we got drains, there must be another chit somewhere, telling it to send us drains.', src: 'Mechanics/Items and Equipment.md#ways-and-means-chits' },
              { say: 'Would you go and ask for me? The tube room\'s down the stairs, at the end of the hall. Ask the people there what went wrong. I\'d go myself, only somebody else might come in, and it would be awful if I\'d just popped out.' },
              { do: () => { api.give('drains'); api.setQuest('chit', 1); api.setQuest('chit', 2); } },
            ] },
            { label: 'Nothing today.', leave: true, then: [{ say: 'Of course! Another time. I\'ll keep the stamp out, just in case.' }] },
          ] },
        ];
        if (q < 5) return [{ say: ['', '', 'The tube room\'s down the stairs, at the end of the hall. There are three desks, and do ask at every one, because they will contradict each other.', 'Sedge has it? But Sedge is just over there, behind that heap of books! I thought the heap was ours. I\'ve been dusting it.', 'Write a new chit and hang it over the old one, and then it\'s the new one that counts. The whole College runs like that, if you look closely.'][q], made: true }, askOr([])];
        return [
          { if: () => !S.flags.chitPaid, then: [
            { say: ({ book: 'I tried your new chit! I asked for a book on the Red Line, and a book on the Red Line came. So I sent it back and asked again. I just wanted to watch it come in.', sedge: 'I tried your new chit, and Sedge came! Looking ever so surprised, and sat down and told me all about the Red Line. Nobody\'s ever told me about anything at this desk.', people: 'I tried your new chit. I asked about the Red Line, and it sent me a note: "Ask somebody who lives there." So I\'ve fetched my coat. It\'s on the chair. I haven\'t quite put it on yet.' })[S.flags.chitTo], made: true, mood: 'pleased' },
            { say: 'And this is for you, out of the visitors\' fund. There\'s plenty in it. We\'ve never had to open it before.' },
            { do: () => { S.flags.chitPaid = true; api.earn(500); } },
          ], else: [{ say: 'My visitor!', mood: 'pleased' }] },
          askOr(S.flags.readKindness ? [] : [{ label: 'Can I read the Red Line book now?', leave: true, then: [
            { who: '', say: 'The title\'s stamped on the cover in gold: A KINDNESS IN BRICK. Under it, in smaller letters, "Being an Account of the Enclosure of the Southern District, and of Those Who Generously Made It Possible."' },
            { say: 'Before you open it... it\'s the College writing about the College, and it\'s terribly flattering. Do keep an eye out for what isn\'t there.', src: 'Lore/The College of Mages.md#places-inside' },
            { menu: [bookIt('ins', 'Instinct'), bookIt('wis', 'Wisdom'), { label: 'Another day.', leave: true }] },
          ] }]),
        ];
      }],
      shrug: 'I\'ve no idea! Shall we send a chit and see? Once I got a ham.',
      about: {
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['You ask for a book, and it comes with a chit to say you\'ve got it. Nobody will ever make you bring it back. But somebody always remembers that you have it. Always. Isn\'t that nice?'] },
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['New people do want a list of who\'s in charge of what, and there isn\'t one. You just find whoever knows about the thing, and ask them.', 'I know everything about this room. I couldn\'t tell you a thing about next door, and they couldn\'t tell you a thing about me. It works beautifully.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: (S) => (S.quests.chit >= 5 ? ['I used to tell people we had nothing on the Red Line. And all the time we had one book, and an old chit that wouldn\'t let anybody have it.'] : ['We must have something. We\'ve got two whole volumes on the drains!']) },
        maps: { made: true, say: ['The mapmakers are just upstairs, and they\'ve never once come down to check anything. I\'ve offered. I sent a note.'] },
        tea: { made: true, say: ['Since the poisoning, I bring my own tea in a flask.'] },
      } },
    { id: 'ada', map: 'reading', x: 6, y: 9, dir: 1, name: 'Studentsson', codex: 'Ada Crane', faction: null,
      look: { size: 't', skin: '#f0cdae', hair: '#6b3f2a', top: '#5a4a6e', legs: '#4a4258', cut: 'short', hat: 'bowler', hatCol: '#4a4258', moustache: '#6b3f2a', monocle: true, hold: 'upbook', waistcoat: '#c98a3c', codex: 'Ada Crane' },
      talk: [(S, api) => {
        const q = S.quests.figures || 0, met = S.flags['met:ada'], f = figure(S), day = Math.floor(S.clock / 24); S.flags['met:ada'] = true;
        const copy = (hard) => ({ do: (S2, a) => { S2.flags.figHard = hard; S2.flags.figDay = Math.floor(S2.clock / 24); if (!a.has('figcopy')) a.give('figcopy'); a.setQuest('figures', 2); } });
        const begin = [
          { say: 'Page forty of the College\'s accounts. Copy out one line, this one, and then keep it. Don\'t give it to me. Don\'t let me near it, or they\'ll only say I altered it.', made: true },
          { who: '', say: `The line reads, "${f.what}, ${f.was}."` },
          { menu: [
            { label: 'Write it out in your best handwriting.', leave: true, then: [copy(false)] },
            { label: 'Write it out, pressing hard enough to dent the paper.', leave: true, then: [{ who: '', say: 'You lean on the pen until it ploughs a dent into the paper with every stroke. "Oh, that\'s clever," says Ada. Then she sees the state of her nib.' }, copy(true)] },
          ] },
          { say: 'Now, remember that number, and come back tomorrow. I\'ll be right here. I\'ll be the one who looks like a student.' },
        ];
        const won = (how) => [
          { say: how === 'memory' ? 'Yes! That\'s what it was! You saw it too! A whole year they\'ve been telling me I can\'t add up.' : 'Look at that! The ink\'s changed and the dents haven\'t! A year, I\'ve had, a whole year of being told it\'s my adding up.', mood: 'pleased' },
          { who: '', say: 'Ada writes down what the line said yesterday, what it says today, and who saw it. You sign as witness, both of you pressing so hard that you can feel the words on the back of the page.' },
          { say: 'It doesn\'t tell us who\'s doing it, or how, or, well, why, why would you? But it happens, we can prove it happens. And nobody can tell me to look away now, because there are two of us looking.' },
          { do: () => { S.flags.figEnd = how; api.take('figcopy'); api.earn(how === 'both' ? 300 : 200); api.setQuest('figures', 3); api.token('You were a witness for Ada Crane.'); } },
        ];
        const rub = [{ who: '', say: 'You rub the side of a pencil across your copy. The paper goes grey, all but the dents from yesterday\'s pen, and the old writing comes up white.' }, { who: '', say: `In the dents it says, "${f.what}, ${f.was}."` }];
        if (q === 3) return [{ say: 'I check our line every morning. It\'s changed twice more since you signed! I\'ve started looking forward to it, which is, I don\'t think you\'re supposed to.', made: true }, askOr([])];
        if (q === 2 && !figDue(S)) return [{ say: 'No, it\'s still today. I\'ve checked, by my watch. Go and get some sleep, and come back when it\'s tomorrow.', made: true }, askOr([])];
        if (q === 2) return [
          { who: '', say: `You unfold yesterday's copy. Now it says, "${f.what}, ${f.now}." It's still your handwriting, wobbles and all.`, made: true },
          { say: 'And the ledger says the same, look, so they match, so nothing\'s wrong! This is the part where my supervisor shrugs. But you copied it out yourself. What do YOU remember? What did it say yesterday?' },
          { menu: SUMS.map((x) => ({ label: `${x}.`, leave: true, then: x === f.was
            ? (S.flags.figHard ? [{ say: 'That\'s what I\'ve got! That\'s... no, wait, careful, two people can make the same mistake. Is there anything on that page that isn\'t ink?' }, ...rub, ...won('both')] : won('memory'))
            : S.flags.figHard ? [{ say: 'Oh. I had something else. So that\'s the page\'s number, and mine, and yours. Is there anything to go on, anything at all, that isn\'t ink?' }, ...rub, ...won('dents')]
              : [{ say: 'Oh. That\'s not what I remember. So that\'s three numbers, and we can\'t prove any of them. Drat. Well, we\'ll start again, with a new line. If only there were some way of writing it down that wasn\'t just, you know, ink.' }, { do: () => { S.flags.figTry = (S.flags.figTry || 0) + 1; S.quests.figures = 1; } }] })) },
        ];
        if (q === 1) return [...(met ? [] : [{ who: '', say: 'A very tall, very thin woman is studying a book that\'s upside down. She\'s wearing a false moustache, and under it, curled at both ends, a real one.', src: 'NPC Sheets/Ada Crane.md' }]), { do: () => { S.heard['name:ada'] = 1; } }, { say: 'You\'re my witness? Oh, thank goodness. Ada Crane. I inspect accounts, for the City, and the College\'s won\'t keep still. The figures, I mean. They change overnight.' }, ...begin];
        if (S.heard['name:ada']) return [{ say: 'Oh, you know who I am? Good, I can stop doing the voice. I still need a witness, for the College\'s accounts. If you\'re, are you free?', made: true }, askOr([
          { label: 'I\'ll be your witness.', leave: true, then: [{ do: () => api.setQuest('figures', 1) }, ...begin] },
        ])];
        return [
          { who: '', say: 'A very tall, very thin woman is studying a book that\'s upside down. She\'s wearing a false moustache, and under it, curled at both ends, a real one.', src: 'NPC Sheets/Ada Crane.md' },
          { say: 'Hello, fellow student! Studentsson. I\'m a student. We all are, my mother, my grandmother, all students.', src: 'NPC Sheets/Ada Crane.md' },
          { menu: [
            { label: 'One of your moustaches is coming off.', leave: true, then: [
              { say: 'Which one? Oh. Oh, blast. Keep your voice down, would you? Ada Crane. City Council, finance department. I\'m one of the inspectors. I\'m, well, I\'m all of them.', src: 'NPC Sheets/Ada Crane.md', learn: ['figures'] },
              { do: () => { S.heard['name:ada'] = 1; } },
              { say: 'The figures in the College\'s accounts change overnight. So I copied them down, and then my notes changed too, to match! So I\'ve nothing to show anybody. I need a second person. I need a witness.', src: 'Sessions/Session Seven.md' },
              { menu: [
                { label: 'I\'ll be your witness.', leave: true, then: [{ do: () => api.setQuest('figures', 1) }, ...begin] },
                { label: 'Not today.', leave: true, then: [{ say: 'No, no, quite all right. You\'ll have a lecture. I\'ve got one too. I\'ve got... several, all at once.' }] },
              ] },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave her to her studies.', leave: true },
          ] },
        ];
      }],
      shrug: 'I haven\'t got a figure for that.',
      about: {
        figures: { src: 'NPC Sheets/Ada Crane.md', say: ['They balanced perfectly, every year, so I was told to stop looking. And they still do! They balance beautifully. It\'s just that they balance to a different number every morning, and nobody else minds!'] },
        college: { src: 'NPC Sheets/Ada Crane.md', say: ['I\'ve written to all the deans and I\'m still waiting. I don\'t think they\'re hiding anything, I honestly don\'t. I think they\'ve lost the letters.'] },
        party: { src: 'NPC Sheets/Ada Crane.md', say: ['I came here with them. They got my ledgers back for me, and I was so grateful, and then they went off to look at a forest, and I said I\'d just finish this page.'] },
        castle: { made: true, say: ['My desk\'s at the Castle, in the draught, next to my supervisor\'s. If someone came and meddled with my papers he\'d be right there, he\'d be the perfect witness, except that he\'d have slept through it.'] },
      } },
    { id: 'sedge', map: 'reading', x: 5, y: 6, dir: 2, name: 'Sedge', faction: 'college',
      look: { size: 'm', skin: '#c08a62', hair: '#3a2a3a', top: '#a8763a', legs: '#a8763a', robe: true, cut: 'tuft', specs: true },
      talk: [(S, api) => {
        const q = S.quests.chit || 0;
        if (q === 3) return [
          { say: 'Oh. The Red Line one. Yes. I can explain, it\'s, well, I can\'t, actually. I did ask for drains. I asked for a book on drains.', made: true },
          { who: '', say: 'You leaf through Sedge\'s notes, all forty pages, and there isn\'t a drain in them.' },
          { say: 'It came in October, instead of the drains. A KINDNESS IN BRICK. It\'s about the Red Line, and I read it, and there was something wrong with it, so I, um, I read it again, to find out what.' },
          { say: 'My essay\'s meant to be about drains. It was due in November.' },
          { menu: [
            { label: 'Here, I got your book on drains.', leave: true, then: [
              { who: '', say: 'You slide SOME DRAINS OF THE LOWER LAWN across the table. Sedge touches the cover with one finger. "That\'s mine," says Sedge. "That\'s the one I asked for."' },
              { do: () => { api.take('drains'); } },
            ] },
          ] },
          { say: 'So you got mine, and I got yours. And the old chit that did it is still going, down in the tube room, so the next person who asks gets the wrong book too. That\'s right, isn\'t it?' },
          { say: 'You can\'t cancel an old chit, I don\'t think anyone can, but you can hang a new one over it. If it\'s got to keep on working, it has to be a big sheet, a quarto. Martha has them, in Procurement, next door along.', src: 'Lore/The College of Mages.md#how-the-college-works', mark: ['college'] },
          { do: () => api.setQuest('chit', 4) },
        ];
        if (q >= 5 && !chitSettled(S)) return [{ say: ({ book: 'I\'ve got to give it back now, haven\'t I? I will. I\'m just on the last page. I\'ve, um, I\'ve been on the last page for a while.', sedge: 'People are going to come and ask me? In person? Oh. No, that\'s, all right. I\'d better put my notes in order first.', people: 'I tried your chit. I asked for a book on the Red Line, and it said to go and ask somebody who lives there. Which is, I mean, it\'s right. It\'s a bit frightening. I\'m going tomorrow.' })[S.flags.chitTo], made: true }, askOr([])];
        if (q >= 5) return [{ say: ({ book: 'I gave it back. I\'m on the second volume of the drains now. It\'s, well, it\'s very thorough. It\'s about drains.', sedge: 'They come and ask me about the Red Line, and I tell them what the book says, and what I think it leaves out, and that I might be wrong. I\'m allowed to say that! Nobody\'s ever let me put that in an essay.', people: 'I did what the chit said, and went to the Red Line. I sat by a well for about an hour, and then somebody told me, quite nicely, that I was in Grampus\'s seat. I\'ve changed my essay.' })[S.flags.chitTo], made: true }, askOr([])];
        return [{ say: q === 4 ? 'Do be careful how you word the new chit. It\'ll do what you wrote. It\'s got no idea what you meant.' : 'I\'m nearly finished with these. The library ones. Please don\'t look at the heap.', made: true }, askOr([])];
      }],
      shrug: 'Um, that\'s not in this book. I\'ve read all of it.',
      about: {
        lenses: { made: true, say: ['The night the sun god came? I was in here, trying to read, and the whole room kept filling up with gold light. It was, honestly, it was lovely to read by. I got through twelve pages. I\'ve never done twelve pages.'] },
        figures: { made: true, say: ['I sit near Studentsson, and I, um, I wasn\'t listening, but she counted up one page four times and got four different answers. I didn\'t say anything. I thought it might be a game.'] },
        redline: { src: 'Lore/Places/The Red Line.md', say: (S) => (S.quests.chit >= 3 ? ['The College\'s map says it\'s "of no interest". The College\'s book says walling it off was "a kindness". Somebody sat down and wrote that, and read it over, and thought, yes, that\'s good, that\'s what I mean.'] : ['Why, has somebody said something? I\'m doing drains. Only drains. I don\'t know anything about the, um, about that.']) },
        ceding: { src: 'Lore/Factions.md#the-millbanks', say: ['The book says a third of the Red Line was given away to keep the peace. It never says there were people living there. You\'d have to work quite hard to leave that out. That\'s, um, that\'s most of my forty pages.'] },
        chits: { made: true, say: ['A chit went wrong and brought me the best book I\'ve ever read. If it had gone right, I\'d just, I\'d know about drains.'] },
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['The elves write books about how they\'ve always been magic. We haven\'t, humans, I mean, we have to work it out from nothing, so we write down every bit we find. That\'s why the shelves are so full. It\'s mostly us, finding out.'] },
      } },
    { id: 'oldelf', map: 'reading', x: 20, y: 6, dir: 2, name: 'Old elf, writing', faction: 'college', voice: { pace: 0.72, breath: 2.2 },
      look: { size: 'm', skin: '#ead9e0', hair: '#f2f0ea', top: '#cfc6da', legs: '#cfc6da', robe: true, ears: true, cut: 'long' },
      talk: meet('oldelf', [
        { say: 'I am writing my life story. This is chapter ninety. I have just been born.', made: true },
        { say: 'One must begin with one\'s ancestors, and they were all so very magical that it has taken some time to say so.', src: 'Lore/The College of Mages.md#how-the-college-works' },
      ], { say: 'In my life story, I am now three days old. Already there is a quality about me that the other infants do not have.' }),
      shrug: 'I shall cover that in a later chapter.',
      about: {
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['We founded it as a favour to the humans, and they have taken to it with such industry, and in such numbers, that one can no longer find a chair.'] },
        redline: { made: true, say: ['That was all settled very satisfactorily, a long time ago. I have it from the very people who settled it.'] },
        war: { made: true, say: ['Which? There have been several, and my book has not yet reached this one.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['There was once a chit so large that it gave away an entire country. The lettering was exquisite. We all remarked on it.'] },
      } },
    { id: 'martha', map: 'procurement', x: 6, y: 2, dir: 0, name: 'Martha Woolsworth', faction: 'college',
      look: { size: 's', skin: '#e6b48e', hair: '#7a4a34', top: '#8a3f5a', legs: '#8a3f5a', robe: true, specs: true, cut: 'bun' },
      talk: [(S, api) => {
        const q = S.quests.chit || 0, met = S.flags['met:martha'];
        const quarto = [
          { say: 'You\'ll want a quarto, darling, for a standing chit. Those keep working for good. Is it for you, or for other people?', made: true },
          { menu: [
            { label: 'It\'s for whoever asks next.', leave: true, then: [{ say: 'Oh, good. Then write it for somebody who\'s tired and late and doesn\'t know what to ask for. That\'s who it\'ll be.', mood: 'pleased' }] },
            { label: 'It\'s for me.', leave: true, then: [{ say: 'Then write it as if it was for somebody you can\'t stand, darling. It\'ll come out fairer.' }] },
          ] },
          { who: '', say: 'Martha stamps the quarto and writes it into her ledger, in a column of tiny figures as straight as a hem. She blots the line, blows on it, and hands the quarto over.', fx: 'stamp' },
          { do: () => { api.give('quarto'); } },
          { say: 'Now, plain words, darling. No "as needed". And never "from time to time". Somebody put "from time to time" in a chit once, and there was a village, and... well, there isn\'t now. Have you got a pen?', src: 'Mechanics/Items and Equipment.md#ways-and-means-chits' },
        ];
        const need = q === 4 && !api.has('quarto');
        return [
          { do: () => { S.flags['met:martha'] = true; } },
          ...(met ? [{ say: need ? 'There you are, darling! No, don\'t tell me. They\'ve sent you to me for paper, haven\'t they? It\'s always paper.' : 'Hello, darling. Mind the ink.', made: true }] : [
            { say: 'Come in, darling, squeeze through. Mind the ink, it\'s wet. Mind the glass. And mind that thing there, it\'s for Transmutation and I haven\'t the foggiest what it is.', made: true },
            { say: 'Every bit of paper and every inkpot in this building goes through me. So if you can\'t find it, I can.', src: 'Lore/The College of Mages.md' },
          ]),
          ...(need ? quarto : [askOr([])]),
        ];
      }],
      shrug: 'Let me look. No, I\'ve nothing written down about that, and if it isn\'t written down I won\'t go spreading it.',
      about: {
        figures: { made: true, say: ['If somebody\'s been changing the accounts, darling, they haven\'t filled in the form for it. I\'ve checked twice. I never have to check twice.'] },
        dragon: { made: true, say: ['One crate for Transmutation, no sender\'s name, so I wrote down "crate". Then Eustace popped in, all smiles, could I change it? And then Muriel, on her own, could I change it? And it only says "crate", darling.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['A small chit gets you a book. A quarto\'s for something serious. A folio\'s for, oh, giving away a country, and I keep those on the top shelf. I need the steps to reach them, and somebody to hold the steps, so there\'s time to think.', 'They all bind you just the same, mind. A little one\'s as much a promise as a big one.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['The wizards see to the magic and the staff see to everything else. Have you seen how much everything else there is?'] },
        redline: { made: true, say: ['I\'m a Munchkin, darling. I know where the Red Line is.', 'I send up whatever the wizards ask for, and I write down every bit of it. What, and how many, and who wanted it. It\'s all in the ledger, darling.'] },
        tea: { made: true, say: ['Oh, that poisoning. Horrible. And poor Alby, washing up the pot with no idea. Has anybody sat him down? Has anybody looked after him at all?'] },
        party: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['One of them came in before they set off, and I packed the food myself, all wrapped, with the soft things on top. Oh, I do hope they\'re stopping for proper meals.'] },
        finnegan: { src: 'Sessions/Session One.md', say: ['He used to carry my letters, and he never read a single one. You don\'t meet many like that, darling.'] },
      } },
    { id: 'perpetua', map: 'tuberoom', x: 3, y: 5, dir: 0, name: 'Perpetua, at In', faction: 'college',
      look: { size: 'm', skin: '#8f5f44', hair: '#c8c4cc', top: '#3f5f7a', legs: '#33425a', specs: true, cut: 'bun' },
      talk: [(S) => (askedFor(S) && !S.flags['tube:in'] ? [
        { say: 'Every chit that\'s sent comes past me. So what did yours say, that got you the wrong book?', made: true },
        { who: '', say: 'You tell her. She\'s already holding her copy.' },
        { say: '"One book, the Red Line, for a visitor." Oh, that\'s lovely, that is. You should see what I get from professors. And I sent it on just as it was, not a comma touched, so it didn\'t go wrong here.' },
        { say: 'Nothing goes wrong at In, it never has. Try Crisp, at Sorting. I\'m only saying.' },
        tubeSeen('in'),
      ] : [{ say: S.quests.chit >= 5 ? 'Your chit comes past my desk now! I say good morning to it, every day, first thing.' : 'If you\'re sending a chit, you\'re mine. If you want something coming out, that\'s one of the other desks, bless them.', made: true }, askOr([])])],
      shrug: 'Never came past my desk. And if it didn\'t come past my desk, it didn\'t happen. No, really, I\'d have seen it.',
      about: {
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['It goes in here, and it comes out wherever you\'ve addressed it to. And once it\'s gone it\'s gone, you can\'t call it back. People have tried. One of them showed me the teeth marks.'] },
        college: { made: true, say: ['I\'ve never been upstairs, not once. But I can tell you what they all had for lunch, because the orders come past me. There\'s a lot of egg.'] },
        tea: { made: true, say: ['They wanted to know who\'d ordered the tea. Nobody orders it, I told them, it\'s put out at eight every morning. So there\'s no chit, and anybody could\'ve known it\'d be there. Anybody!'] },
      } },
    { id: 'crisp', map: 'tuberoom', x: 8, y: 5, dir: 0, name: 'Crisp, at Sorting', faction: 'college',
      look: { size: 'm', skin: '#f2dcc4', hair: '#d8a84a', top: '#7a3f3f', legs: '#4a3238', cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.chit || 0;
        if (q === 2 && !S.flags['tube:sort']) return [
          { say: 'Sorting doesn\'t make errors. Sorting does what the chit says. Some of the chits are a hundred years old, and we do what those say too.', made: true },
          { who: '', say: 'Behind Crisp the whole wall is standing chits, hung on hooks one on top of another, deep enough to lose an arm in. They smell of dust and old glue, and every last one is still in force.' },
          { say: 'They\'re filed by who hung them. Not by subject. Not by date. I know who hung most of them. You\'ll want to start looking.' },
          { check: { stat: 'int', dc: 6, label: 'Find the chit that swapped your book', hurt: 'You jab your finger on one of the hooks.', planned: true, pal: 'climbs up the chits and sniffs behind the hooks' },
            pass: [{ who: '', say: 'You give up reading and run your eye along the hooks instead. They\'re all dull but one, rubbed as bright as a new spoon by the chit that\'s always in use.' }],
            fail: [{ who: '', say: 'You read chits until your eyes water. You read one that has been wishing somebody a happy birthday every year since before the railway was built. The one you want is the very last one on the wall.' }] },
          { who: '', say: 'You read it out: "Let any who ask after the Red Line be given something useful instead."' },
          { who: '', say: 'The ink\'s gone brown with age, and whoever signed it has left you nothing but a blot.' },
          { say: 'Working perfectly. Somebody asks about the Red Line, it sends them something useful. Drains, as a rule. There\'s a good book on drains. Nobody has ever complained.' },
          { who: '', say: '"I\'m complaining," you say.' },
          { say: 'Then you\'re the first one who really wanted to know about it. Ask Dot, at Returns. She\'ll know who has your book.' },
          tubeSeen('sort'),
        ];
        if (q === 4 && api.has('quarto')) return [
          { say: 'That\'s a quarto. Good. I\'ve cleared you a hook. Now. From here on, somebody asks the College about the Red Line. What happens?', made: true },
          { menu: [
            { label: '"Give them the book."', leave: true, then: [{ do: () => { S.flags.chitTo = 'book'; } }] },
            { label: '"Send them to Sedge, who has read the book."', leave: true, then: [{ do: () => { S.flags.chitTo = 'sedge'; } }] },
            { label: '"Tell them to ask somebody who lives there."', leave: true, then: [{ do: () => { S.flags.chitTo = 'people'; } }, { say: 'They\'d have to leave the College.' }, { who: '', say: 'You say yes, they would.' }] },
          ] },
          { check: { stat: 'int', dc: 7, label: 'Word it so it can\'t go wrong', hurt: 'Something flies out of the pipes and clips you round the ear.', planned: true },
            pass: [{ who: '', say: 'You write it in plain words, without one comma. Crisp hunts through it for loopholes, twice, and comes up empty-handed.' }],
            fail: [
              { who: '', say: 'Crisp hangs it up. The pipes gurgle, then bang, and somebody\'s boot shoots out of a tube.', fx: 'thunk' },
              { say: 'You wrote "at once". It\'s in a hurry now.' },
              { who: '', say: 'You cross out "at once" and stuff the boot back up the tube. The pipes settle down, and from somewhere upstairs a voice calls, "Thank you!"' },
            ] },
          { who: '', say: 'You hang your chit on the hook, over the old one. The old paper settles underneath it with a sound just like a sigh.', fx: 'tube' },
          { do: () => { api.take('quarto'); api.setQuest('chit', 5); S.flags.chitDay = Math.floor(S.clock / 24); if (S.flags.chitTo === 'people') api.shift('families', 1, 'You got the College to send people to the Red Line with their questions.'); else api.shift('college', 1, 'You fixed what happens when somebody asks the College about the Red Line.'); } },
          { say: 'That\'ll be hanging there when you and I are both dead. People don\'t think of that when they write them. Go and tell Ottoline it\'s done.' },
        ];
        return [{ say: chitSettled(S) ? 'Your chit was used four times yesterday. It\'s wearing a groove in the hook.' : q >= 5 ? 'It\'s up, and it\'s ready. Nobody\'s asked about the Red Line yet, so it\'s just hanging there.' : q === 4 ? 'It has to be a quarto. Not a small chit, not the back of something. Martha has them, in Procurement.' : 'Don\'t touch the hooks. Some of those chits are holding the ceiling up.', made: true }, askOr([])];
      }],
      shrug: 'There may be a chit about that. I could find it for you. You\'d wish I hadn\'t.',
      about: {
        chits: { src: 'Mechanics/Items and Equipment.md#ways-and-means-chits', say: ['They do exactly what they say. People boast about that. I\'d be careful of it.', 'Several wizards have bankrupted whole villages with one signature. They didn\'t think it through. I\'ve got those chits. Bottom hook.'] },
        college: { made: true, say: ['They\'ll tell you it\'s magic that keeps the place standing. It\'s old requests. Somebody asked for a thing once, and nobody ever cancelled it.'] },
        redline: { made: true, say: ['Either somebody wanted people to stop asking, or somebody honestly thought they\'d be better off with a book on drains. I\'ve looked at it a good while. It doesn\'t say which. Everybody got drains either way.'] },
      } },
    { id: 'dot', map: 'tuberoom', x: 13, y: 5, dir: 0, name: 'Dot, at Returns', faction: 'college',
      look: { size: 's', skin: '#f0c8a4', hair: '#4a2f24', top: '#c8a04a', legs: '#5a4a3a', cut: 'tuft' },
      talk: [(S) => (askedFor(S) && !S.flags['tube:back'] ? [
        { say: 'Nothing\'s come home since term ended, dear. Not one book. I\'ve been dusting.', made: true },
        { who: '', say: 'You ask about the Red Line book. Dot doesn\'t reach for a ledger or a card. She shuts her eyes.' },
        { say: 'A KINDNESS IN BRICK. We\'ve only the one, and Sedge has it. It went out on a Tuesday in October, and it was raining, poor thing, and Sedge had come in asking for a book on drains.', src: 'Lore/The College of Mages.md#how-the-college-works' },
        { say: 'But the drains book had gone, you see. That old chit had sent it to somebody who\'d asked about the Red Line. So Sedge wanted drains, and got the Red Line instead.' },
        { say: 'You\'ll find Sedge in the reading room. Sedge hasn\'t been anywhere else since.' },
        tubeSeen('back'),
      ] : [{ say: S.quests.chit >= 5 ? 'One came home! Look, I\'ve stood it just there, where I can see it.' : 'I know every book you\'ve ever borrowed, dear. I\'m not cross.', made: true }, askOr([])])],
      shrug: 'I only remember what\'s been borrowed. If I don\'t know about it, then it\'s never been out.',
      about: {
        squirrel: { made: true, say: ['If your squirrel eats a page, I shan\'t mind. Only tell me which page, so I can write it down.'] },
        chits: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['You get a chit, to say you\'ve got the book. We don\'t do fines. I just know that you have it. I think about it, of an evening.'] },
        college: { made: true, say: ['There are 11,406 books out, and I know who\'s got every one. I say them over to myself on the walk home, the name and then the book. It\'s a great comfort.'] },
        geese: { made: true, say: ['We\'ve two, ON GEESE and ON GEESE, A SECOND OPINION. The same person has them both. They took the first one out, and then they came back for the second, running. I do worry.'] },
      } },
    { id: 'alby', map: 'mess', x: 12, y: 3, dir: 0, name: 'Alby', faction: 'college',
      look: { size: 'm', skin: '#d8a884', hair: '#8a8078', top: '#6a7a5a', legs: '#4a4a42', apron: true, cut: 'short' },
      talk: [(S, api) => {
        const q = S.quests.pot || 0;
        if (!q) return [
          { say: 'The tea\'s all right. It\'s a new pot. I have to tell everybody that, so... it\'s a new pot. You\'re quite safe. Sorry.', made: true, learn: ['tea'] },
          { say: 'It was the morning that big lad was taken ill. He\'d had... somebody\'d drunk out of the old pot, and there was bark in it. In the tea. Enough to knock out an elephant.', src: 'Sessions/Session Eleven.md' },
          { say: 'And I\'d washed it. I found a dirty pot, so I washed it, that\'s what I do. Nobody told me what\'d been in it till after. So now there\'s nothing left to look at, and they all look at me. Would you like some tea? No. No, sorry.' },
          { menu: [
            { label: 'Did you do it?', then: [{ say: 'No. Thank you for asking. Nobody else has asked. They\'ve just been very nice to me.' }] },
            { label: 'I could prove where you were that morning.', leave: true, then: [
              { do: () => api.setQuest('pot', 1) },
              { say: 'Would you? There\'s the porters\' book, in the hall, I sign that. There\'s those two with the bean bag, out on the quad, they might\'ve seen me. And the card over my sink. Please read the card. You\'ll need all three.' },
              { say: 'Only clear me, that\'s all. Don\'t go finding out who did it. Whoever it was, they know where I work.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] },
            { label: 'Leave.', leave: true },
          ] },
        ];
        if (q < 3) return [{ say: q === 2 ? 'All three? Oh. Then it\'s Mr Crome, in the long hall. He\'s a stickler, but if it\'s proper evidence he\'ll have to take it.' : 'It\'s clean. I know it\'s clean. I\'m just giving it another go.', made: true }, askOr([])];
        if (q === 3) return [
          { say: 'What name did Mr Crome put? For who did it?', made: true }, { who: '', say: 'You tell him it says "Not known".' },
          { who: '', say: 'Alby lays down the cloth. He\'s been wringing it this whole time.' },
          { say: 'Well, that\'s right. Nobody does know.' },
          { say: 'Here, it\'s two silver. It was for a hat, but I\'ve got hair, I\'ll manage. Sit down, will you? I\'ll make us a pot, and I\'ll have the first cup, so you can see.', mood: 'pleased' },
          { do: () => { api.earn(200); api.setQuest('pot', 4); if (S.health > 0 && S.health < 4) api.heal(1); } },
          { who: '', say: 'Alby drinks half of his, gives it a moment, and nods. Then you drink yours. It\'s oolong, hot and fragrant, and it\'s very good.' },
        ];
        return [{ say: 'Sit anywhere, there\'s only us. I\'ll do a pot. I\'ll have the first cup, I always do now, it\'s just manners.', made: true }, askOr([])];
      }],
      shrug: 'I just wash the pots.',
      about: {
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['Somebody\'s stood a teacup on it already. I moved it. There\'ll be another one tomorrow. That\'s the rest of my life, that is.'] : ['Mrs Hallow\'s bought a piano for in here. I\'ve been told I\'m not to wash it.']) },
        squirrel: { made: true, say: ['Would your squirrel like a crust? Only Mrs Hallow doesn\'t allow animals in here, so if she asks, it\'s a hat.'] },
        tea: { src: 'Sessions/Session Eleven.md', say: (S) => (S.quests.pot > 2 ? ['It says "Not known" on the form. So it doesn\'t say me. Funny thing to be happy about, isn\'t it?'] : ['A pot of oolong goes out here at eight every morning. It always has. I\'ve never known who for. I keep thinking about that.']) },
        party: { src: 'Sessions/Session Eleven.md', say: ['It was the big man in leather who drank it. I never saw. I only saw his chair, after. They say he\'s better now. I\'d have liked to tell him I was sorry, that\'s all.'] },
        college: { made: true, say: ['You should hear it in term. Two hundred of them, all shouting, spoons going, you can\'t hear yourself think. I moan about it no end. Then they go home and I... well, I still lay for two hundred.'] },
      } },
    // ------------------------------------ Abjuration. Penny is canon. The porter and the second-year are made up.
    { id: 'penny', map: 'abjuration', x: 19, y: 4, dir: 0, name: 'Penny', faction: 'college',
      look: { size: 'm', skin: '#f0cfb0', hair: '#6a4030', top: '#5a78b4', legs: '#3a4668', robe: true, cut: 'swept', pens: true },
      talk: [(S, api) => {
        const q = S.quests.damp || 0, met = S.flags['met:penny']; S.flags['met:penny'] = true;
        const hello = met ? [] : [
          { say: 'Oh! Hi. I\'m Penny, I\'m a first-year. Sorry, this is only my second tea, I\'ve just about got to, like, talking.', src: 'NPC Sheets/Penny.md' },
          { who: '', say: 'She has a pen behind each ear and blue ink on her chin. She crumples up a page, drops it on the heap round her feet and starts another.' },
        ];
        const more = [
          { label: 'Practise a rune.', if: (S2) => !!S2.flags['rune:light'], then: [practise] },
          ...RUNEJOB,
          { label: 'About that greater rune.', if: (S2) => S2.quests.bigrune === 1 && !!S2.flags['rune:light'], leave: true, then: [(S2) => bigIdea(S2, api)] },
          { label: 'When do we draw the greater rune?', if: (S2) => S2.quests.bigrune === 2, then: [{ say: 'Whenever you\'re ready! It\'s the smooth stone in the middle of the quad, and it has to be after dark. I\'ll be watching from the window, so I\'ll see you and come out.', made: true }] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ];
        if (q < 2) return [...hello,
          { say: 'If you want the library, it\'s upstairs, only it\'s been dark since the night all the lamps went out. You should talk to Mr Dunnage, he\'s the porter, he looks after it. He\'s by the stairs with a bucket.', made: true, learn: ['darkroom'] },
          { menu: more }];
        if (q === 2) return [...hello,
          { say: 'Did Mr Dunnage tell you it\'s damp up there? It isn\'t. It\'s, like, really dry.', made: true },
          { say: 'One night all the lights went out up there, and there was this banging, really loud. Then in the morning the lamps wouldn\'t light, and they still won\'t. And nobody\'s told us why. I mean, you\'d think they\'d say.', src: 'Sessions/Session Eight.md', learn: ['darkroom'] },
          { say: 'So the library lamps are runes, and runes need light to work. If they won\'t come on, something\'s blocking it. I don\'t know what. I\'ve, um, only looked in from the top stair.', src: 'Lore/Magic System.md', learn: ['runes'] },
          { say: 'I could teach you the light rune, and you could go up and try it on the lamps? You don\'t have to be magic or anything. Runes are so easy.' },
          { menu: [
            { label: 'Teach me the rune for light.', leave: true, then: [
              { say: 'Okay, so start in the middle. Go round once, and then let the line run out and away. It\'s all one stroke, so don\'t lift the pen till you\'re done.' },
              { rune: { id: 'light', lesson: true }, away: [{ say: 'That\'s fine! Come back whenever you like. I\'ll be here. I\'m sort of always here.' }],
                pass: (r) => [...rated(r),
                  { say: 'That\'s it, that\'s the light rune! Here, have a bottle of ink, I\'ve got nine. Try it on the landing lamp first, the one at the top of the stairs.' },
                  { do: () => { S.flags['rune:light'] = true; api.give('runeink'); api.setQuest('damp', 3); } },
                  { who: '', say: 'You\'ve learned the light rune! It\'s in your Bag, along with the ink.', fx: 'shimmer' }] },
            ] },
            { label: 'Can anybody do magic like this?', then: [
              { say: 'Yeah, anybody. The power\'s in the ink, it isn\'t in you, so it doesn\'t take anything out of you. You just have to copy the shape exactly.', src: 'Lore/Magic System.md' },
              { say: 'The bit that takes years is the flick. It\'s right at the end, when the pen comes up. I couldn\'t do it for ages and ages, and then one day I just could. I didn\'t change anything! I\'ve still got no idea why.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Not today.', leave: true },
          ] }];
        if (q === 4) return [
          { who: '', say: 'You tell Penny the landing lamp\'s working, but its light is sliced clean off at the library doorway, along a line of salt on the floor.' },
          { say: 'Salt? In a line? Does it go all the way across?', made: true },
          { who: '', say: 'All the way except the middle, you tell her. It\'s broken there, and the floor\'s scorched in the gap.' },
          { say: 'Then nobody spilled it. That\'s a ward. Somebody was throwing that salt down as fast as they could, because there was something they needed to keep off them. Oh.' },
          { say: 'So it\'s broken, but it\'s still going. It can\'t tell what it was meant to stop any more, so it\'s stopping everything, even the light from our runes. That\'s why the lamps won\'t light!' },
          { say: 'You can\'t sweep it up, the grains all hang on to each other. You have to mend the break first. Then once it\'s a whole line again you can pick it up by the end, all in one go, like a bit of thread.' },
          { menu: [
            { label: 'Teach me the rune for mending.', leave: true, then: [
              { say: 'It\'s like a stitch, when you\'re sewing. Down through the cloth, back across itself, and out again.' },
              { rune: { id: 'mend', lesson: true }, away: [{ say: 'No, I know, it looks really hard. It\'s only one line, though, I promise. Come back when you\'re ready.' }],
                pass: (r) => [...rated(r),
                  { do: () => { S.flags['rune:mend'] = true; api.setQuest('damp', 5); } },
                  { say: 'That\'ll mend all sorts, not just salt. People are going to find out you can do it, though, and then they\'ll all start bringing you their teapots.' }] },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Not today.', leave: true },
          ] }];
        if (q === 8) return [
          { who: '', say: S.flags.shroomStay ? 'You tell Penny the lamps are lit again all through the library, and that you found a mushroom growing in there, and that you\'ve let it stay.' : 'You tell Penny the library\'s got its light back, and that there was a mushroom growing in there until you heaved it out of the floor.' },
          { say: S.flags.shroomStay ? 'Is it nice? I think it sounds nice. You could read under it.' : 'You pulled it up yourself? With your arms?', made: true, mood: 'pleased' },
          { say: 'So it\'s just the doorway now. People are going to be nervous about going in. I mean, I am. Somebody was counting on that salt to keep them safe, and we\'ve gone and taken it away.' },
          { say: 'Salt only does one night. If you want a room to stay safe, like, for good, you have to write the ward as a rune.', src: 'Lore/Magic System.md' },
          { menu: [
            { label: 'Teach me the rune for a ward.', leave: true, then: [
              { say: 'This one\'s my favourite. It\'s a wall, and there\'s a person inside it. So you draw all the way round them, and then, right at the end, you shut the door.' },
              { rune: { id: 'ward', lesson: true }, away: [{ say: 'I\'ll leave the pattern on the desk for you.' }],
                pass: (r) => [...rated(r),
                  { do: () => { S.flags['rune:ward'] = true; api.setQuest('damp', 9); } },
                  { say: 'Draw it in the library doorway, where the salt was. It\'ll ask what you want kept out. Decide before you start, okay? Really think about it.' },
                  { say: 'You can draw it on your own sleeve, too, if you\'re in a fight. I hope you never have to, though.' }] },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Not today.', leave: true },
          ] }];
        const line = {
          3: 'Have you tried the landing lamp yet? It\'s at the top of the stairs. You draw the light rune right on the glass.',
          5: 'Draw the mending rune over the break in the salt. When the line\'s whole again, you can lift it away.',
          6: 'The stairs look brighter! Okay, now light a lamp in the far room of the library, any one you like. They\'re all written as one long sentence, in runes, so if you do one the rest should come on.',
          7: 'A MUSHROOM? That big? Then somebody grew it on purpose. Okay. If you mend the floor round it, it\'s there for good. If you want it out, pull it up first, and then mend the floor. It has to be that way round.',
          9: 'It\'s the library doorway next. Draw the ward rune where the salt used to be.',
          10: 'You\'ve finished the ward, haven\'t you? I felt it from down here! Go and tell Mr Dunnage. He can put that bucket down now, his arm must be killing him.',
        }[q] || (S.flags.dampEnd === 'fight' ? 'I found that night in the porters\' book. It says FIGHT, underlined. So somebody\'s actually written it down. I don\'t know why that makes me feel better, but it does.' : 'People have started going up to the library again. I can hear them being quiet.');
        return [...hello, { say: line, made: true }, { menu: more }];
      }],
      shrug: 'Sorry, I don\'t know. Runes are the only thing I really know about.',
      about: {
        greater: { made: true, say: (S) => (S.flags.greaterDone ? ['I asked the older students what they thought. They told me off for drawing on the lawn. Then they all wanted to know how we\'d done the join, and I got to, like, explain it.'] : ['Everybody who signs a greater rune is saying they\'d have written the same one themselves. And if that isn\'t true, the ink won\'t hold. I just think that\'s really beautiful.']) },
        ra: { made: true, say: ['Ra\'s so nice. He asked me what I was drawing, and he waited for the whole answer. I mean, the table was on fire, but he did wait.'] },
        lenses: { src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', say: ['Snarfa rang up the sun god, and he came here, to our writing room. And before that week I couldn\'t do the flick, and after it I could. I\'m not saying it was him. I did keep a scrap of the paper.', 'Ra made fifty-one lenses in a row and didn\'t get one wrong, with a party going on all round him. And the music was his heart.'] },
        snarfa: { made: true, say: ['I take my notes down to the clinic, and read them to Snarfa. He\'s done this course eleven times. If I get something wrong, I\'m sure his ear twitches.'] },
        squirrel: { made: true, say: ['Oh no, your squirrel\'s been in the ink, it\'s going all over the... no, don\'t move it! These are good. That one\'s nearly a rune.'] },
        runes: { src: 'NPC Sheets/Penny.md', say: ['I just think they look nice. You\'re meant to say it\'s because they\'re the grammar of the universe. Which, I mean, they are. That too.', 'A rune\'s sort of a sieve. It lets one thing through and it stops everything else. I think that\'s all magic is, really, once you write it down.'] },
        darkroom: { src: 'Sessions/Session Eight.md', say: (S) => (S.flags.stacksLit ? ['It\'s fine up there now. I still don\'t know what happened that night, though. Somebody does. I just don\'t think they\'re ever going to tell a first-year.'] : ['The night the library went dark, I was asleep in here, under a blanket. There was a bang, and then a lot more bangs, and then a whole crowd of squirrels came running down the stairs.']) },
        party: { src: 'Sessions/Session Six.md', say: ['I did them some runes, on a parasol and a cloak. They keep out anything that\'d hurt you, like, physically. That\'s what they asked for. You can\'t have everything in one rune, you have to choose.', 'They\'ve gone to the forest. I hope the runes last. I did check them four times.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['This is the calmest room in the whole College, so everybody comes here before exams to settle their nerves. And then they, um, sleep through the exams. It happens a lot.'] },
        tea: { made: true, say: ['I drink so much tea. I make my own now, because there was a thing with the teapot in the mess hall. Anyway.'] },
        moon: { made: true, say: ['The older students say wards are stronger in some months. Mine always seem the same. But nothing\'s ever really tried to get through one of mine, so, I mean, how would I know?'] },
      } },
    { id: 'dunnage', map: 'abjuration', x: 14, y: 2, dir: 0, name: 'Mr Dunnage, the porter', faction: 'college',
      look: { size: 'm', skin: '#b98560', hair: '#8f8a86', top: '#3f5566', legs: '#2f3a46', hat: 'cap', hatCol: '#3f5566', cut: 'short', beard: '#8f8a86' },
      talk: [(S, api) => {
        const q = S.quests.damp || 0;
        if (q < 2) return [
          { say: 'Mind the bucket. If it\'s the library you want, upstairs, it\'s shut, I\'m afraid. It\'s the damp.', made: true, learn: ['darkroom'] },
          { say: 'Thirty-one years I\'ve been porter here, and I\'ve never known damp like it. You can\'t keep a lamp lit up there. You light it, and out it goes.' },
          { menu: [
            { label: 'I\'ll go up and have a look.', leave: true, then: [
              { say: 'You would? Oh, that\'s... that\'s very good of you. I haven\'t been up myself, not since it started. It\'s my knees.' },
              { who: '', say: 'He hops off the bottom stair to let you by, as light as a lad.' },
              { say: 'Have a word with young Penny first, at the writing desk. Penny\'s got a theory about those lamps. I\'ve said it\'s only damp, but there, you don\'t listen at that age.' },
              { do: () => api.setQuest('damp', 2) },
            ] },
            { label: 'Damp can\'t put out a lamp.', then: [
              { say: 'This damp does.' }, { who: '', say: 'He nudges the bucket an inch to the left. There isn\'t a drop in it.' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] }];
        if (q === 10) return [
          { who: '', say: 'You tell Mr Dunnage that the lamps are lit, the floor\'s mended and there\'s a ward across the library door.' },
          { say: 'Well. Well, now. That\'ll have to go in the porters\' book. There\'s the day, I can do that, and the place, I can do that one. And then it wants the cause. So... what was it, would you say?', made: true },
          { menu: [
            { label: 'It was damp.', leave: true, then: [
              { who: '', say: 'He writes \'DAMP, SEEN TO\', rolls the blotter over it twice, and you see his shoulders drop.' },
              { say: 'It\'s a great relief, is damp. There\'s a column for it.' }, ...dampEnd('damp')] },
            { label: 'It was a mushroom.', leave: true, then: [
              { say: 'A mushroom. Now, I haven\'t got a column for mushrooms. But what does a mushroom come from? Damp. So it can go in under damp, and quite properly, too.' },
              { who: '', say: 'He writes \'DAMP (MUSHROOM)\', and turns the book round so you can admire the brackets.' }, ...dampEnd('mushroom')] },
            { label: 'There was a fight up there.', leave: true, then: [
              { who: '', say: 'His pen stops above the page, and it stays there a long while.' },
              { say: 'I know there was. I was stood just here, with this bucket. I heard all of it, start to finish. And when it went quiet I got the book out, and I wrote down damp.' },
              { say: 'There\'s a column for damp, you see. There\'s never been one for that. Not in thirty-one years.' },
              { who: '', say: 'He gets out his ruler and draws a new column down the page, very straight, and writes \'FIGHT\' at the top. Where it ought to say who, he leaves a space, because nobody\'s told him.' }, ...dampEnd('fight')] },
          ] }];
        const line = q > 10 ? { damp: 'No more damp, I\'m glad to say. I\'m keeping the bucket by me, though. Just for now.', mushroom: 'I\'ve used the brackets again, you know. \'COAL\', I put, and then, in brackets, \'LATE\'. It\'s opened up the whole book.', fight: 'I went up to the library yesterday, on my own two knees. I\'d forgotten what a lovely room it is.' }[S.flags.dampEnd]
          : q === 2 ? 'Have you talked to young Penny? She\'s at the writing desk, on the right.' : q >= 8 ? 'There\'s light coming down those stairs. I haven\'t seen that in... oh, it\'s been a good while.' : 'How is it up there? It is... it is only damp, isn\'t it?';
        return [{ say: line, made: true }, askOr([])];
      }],
      shrug: 'That\'s not in the porters\' book, so I wouldn\'t know.',
      about: {
        lenses: { made: true, say: ['They had a party in here, and a god came to it. He melted a hole in my floor, thirty feet deep, the shape of an ice-cream cone. And could I find a column for it? I could not.'] },
        darkroom: { made: true, say: (S) => (S.flags.dampEnd === 'fight' ? ['It\'s down as a fight now, in the book. No names. I\'ve left room for them, in case anybody ever tells me.'] : S.quests.damp > 10 ? ['The library\'s open again. You can go up and use it.'] : ['That\'s damp, that is. Came on very sudden, one night. Dreadful loud, it was. For damp.']) },
        college: { made: true, say: ['There\'s twelve of us porters. What comes in, we carry in, what goes out, we carry out, and it all gets written in the book. The wizards see to the rest.'] },
        party: { src: 'Sessions/Session Eight.md', say: ['The ones with the squirrels? Always up in the library. There\'s one of them reads the way other people eat. I used to take her up a sandwich.'] },
        runes: { made: true, say: ['I don\'t hold with runes on stairs. You can\'t mop them.'] },
      } },
    { id: 'bettina', map: 'abjuration', x: 19, y: 7, dir: 0, name: 'Bettina Frisk', faction: 'college',
      look: { size: 'm', skin: '#8a5a3c', hair: '#241a1e', top: '#6a4a8c', legs: '#3a2c50', robe: true, cut: 'long' },
      talk: meet('bettina', [
        { say: 'Don\'t knock the table, please. I\'m doing spirals.', made: true },
        { who: '', say: 'She\'s filled page after page with the same spiral, about two hundred of them, each one a hair different from the last. She\'s scowling at the lot.' },
        { say: 'There are five of us second-years, and we do spirals together, at night, and we never, ever keep in step. So I\'m getting ahead. We\'ll still be out of step, but it\'ll be them out of step with me.', src: 'Sessions/Session Six.md' },
      ], (S) => [{ say: S.flags.stacksLit ? 'The library\'s open! It\'s open, and it\'s all lit up, and... I\'ve had a book due back since the night it went dark. I was rather hoping it would stay shut until I\'d got to the end.' : 'I\'m on spiral two hundred and eleven. It\'s leaning.', made: true }]),
      shrug: 'Ask me in a minute. I\'m halfway round a spiral.',
      about: {
        lenses: { made: true, say: ['I was at that party, the one with the god. There was this bass line, oh, it was gorgeous, and I went round asking who was playing it. It was the god\'s heart. I can\'t enjoy a drum now.'] },
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['When the wind\'s right I can hear it all the way from the mess hall. It goes round, and round, and round, and so does my pen.'] : ['Mrs Hallow says the mess hall\'s getting a piano. I do hope whoever plays it can keep time. There are five of us, and we can\'t.']) },
        runes: { src: 'Lore/Magic System.md', say: ['Slow round the curves, then quick at the finish. That\'s it, that\'s all there is to it. It takes about nine years.'] },
        darkroom: { made: true, say: (S) => (S.flags.stacksLit ? ['It\'s open, and there\'s a proper ward on the door. None of us did it, I asked. The line\'s a bit wobbly, but whoever it was really meant it.'] : ['We were down here when the library went dark, all five of us, doing spirals. And right at that moment, every one of us drew a straight line. All together. It\'s the only time we\'ve ever been in step.']) },
        college: { made: true, say: ['First-years sleep on the couch, second-years get the table, and in third year you get a chair.'] },
      } },
    { id: 'hallow', map: 'mess', x: 16, y: 3, dir: 2, name: 'Mrs Hallow, the cook', faction: 'college',
      look: { size: 'm', skin: '#a8714e', hair: '#2f2430', top: '#e0d8c8', legs: '#5a5a6a', apron: true, cut: 'bun' },
      talk: meet('hallow', [
        { say: 'Sit. That\'s your shortbread. Eat it while it\'s warm.', made: true },
        { say: 'I start baking at six, and I leave at seven. In between, there\'s butter.' },
      ], { say: 'You\'re back. Then you\'ll have another piece.' }),
      shrug: 'If it isn\'t in my kitchen, it isn\'t my business.',
      about: {
        lenses: { made: true, say: ['They had a god here, at a party, and nobody told the kitchen. I could have done four hundred biscuits. What did they give him? Crisps, I expect. A god. Crisps, out of a bowl.'] },
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['Six people have sat down at that piano, and they\'ve all played the same song. I asked each of them who taught it to them. Not one could tell me.', 'I could tell them, if they asked me.'] : ['I\'ve bought a piano from Minnie Crotchet, on the Red Line. Her yard\'s by the Well. It\'s paid for, and it\'s no use to me there. I need somebody to carry it here to the mess, and you\'ve got arms.']) },
        dragon: { made: true, say: ['There\'s a woman from Transmutation comes in every evening for one piece of shortbread. It\'s for a friend, she says. She doesn\'t say who, and I don\'t ask. I give her a corner piece.'] },
        tea: { made: true, say: ['I made the shortbread that morning. I did not make the tea. There was nothing wrong with the shortbread, and I\'ve now said so to four people with notebooks.', 'Alby cries in the pantry. He thinks I think it\'s the onions.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Six deans we\'ve got. I\'ve never had a plate back from one of them.'] },
        bill: { made: true, say: ['The meat for high table came from Bill\'s, over the river. Then the bridge went, and the meat stopped, and they got parsnips. They moan about the parsnips. Nobody up there\'s mentioned the bridge.'] },
      } },
  ];

  const crateSeen = (key) => ({ do: (S, api) => { S.flags['crate:' + key] = true; if (S.flags['crate:lid'] && S.flags['crate:bowl']) api.reach('dragon', 2); if (S.flags['crate:his'] && S.flags['crate:hers']) api.reach('dragon', 3); } });
  const BOUTS = [
    ['ember', 'The hot one.', 'It\'s fire, darling, and it starts off tiny, but it grows on any turn you don\'t hit it. So hit it every turn. Don\'t stop to admire it.', 'It goes out in a filthy temper, and the whole place smells of toast.'],
    ['puddle', 'The wet one.', 'It\'s water, so anything you throw or shoot will go straight through and do no good at all. You\'ll have to get right up next to it, darling, and fight it there.', 'It sinks down into a puddle, and stays a puddle.'],
    ['pebble', 'The heavy one.', 'It\'s stone, so it\'s slow, and very hard to hurt. But every time you do hurt it, it cracks, and the next hit\'s easier. There\'s no need to rush. Just keep chipping away.', 'It falls down in several places at once.'],
    ['draught', 'The windy one.', 'It\'s air, and every time it attacks, it\'ll blow you off to some other spot. Tie your hat down, darling. Tie yourself down, if you can find something to tie to.', 'A door shuts, a long way off, and the wind stops.'],
  ];
  const boutsWon = (S) => BOUTS.filter(([id]) => S.flags['bout:' + id]).length;
  /** After the mixed one: `r` is { over, others, stood }, from the engine. */
  const mixedFight = { bout: (S, api, r) => {
    if (r.over === 'full') return [{ who: 'Fillibus', say: 'Four\'s the limit, darling. A fifth would only stand about with nothing to do. Wait for the next fight and you can join in then.', made: true }];
    if (!r.over) return [];
    if (r.over === 'left') return [{ who: 'Fillibus', say: 'Off already? Quite right, darling. I leave everything early.', made: true }];
    if (r.over === 'lost') return [{ who: '', say: 'You\'ve lost your place, and the fight\'s carried on without you. You\'re standing at the edge of the circle, watching everybody else duck.', made: true }];
    if (r.over === 'lose') return [
      { do: () => { api.carriedOut('clinic', 5, 6, 3); api.heal(4); } },
      { who: 'Tim Aboul', say: r.stood ? 'Fillibus sent a note. "All four of them, darling." Sir Jasper carried you up here, and then he went back down to fetch his arm. How are yours? Can you move them?' : 'One note from Fillibus, for the whole lot of you. "All four of them, darling." Who\'s bleeding? Anyone who isn\'t, stand up, please, I\'ve run out of chairs.', made: true },
      { who: '', say: 'Tim Aboul waves a hand over you, and nearly everything stops hurting. Then he winds a bandage round your arm. You don\'t need it, but he feels better once it\'s on.' },
    ];
    const box = [
      { who: '', say: 'Sir Jasper unlatches his breastplate and swings it open. There\'s a first-aid box inside, where his ribs would be. He kneels down and bandages everybody who\'s hurt, one at a time.', made: true },
      { do: () => api.heal(4) },
    ];
    if (r.over === 'time') return [...box, { who: 'Fillibus', say: 'That\'s twenty rounds, darlings, and I\'m stopping it there. Nobody\'s won. The elementals were beginning to have fun, and we can\'t have that. Do come back and try again.', made: true }];
    const first = !S.flags['bout:mixed'];
    return [...box,
      { do: () => { S.flags['bout:mixed'] = true; api.earn(first ? 400 : 50); } },
      ...(first ? [
        { who: 'Fillibus', say: 'You beat it? Hmm! I didn\'t think that could be done, darlings. I only made it because I was curious.', made: true, mood: 'pleased' },
        { who: 'Fillibus', say: 'Now, that\'s four silver, and a rosette. The rosette\'s second-hand, from a dog show, but I promise you it was an excellent dog.', made: true },
        { do: () => { api.give('rosette'); api.shift('college', 1, 'You beat Fillibus\'s mixed elemental.'); } },
        ...(r.stood ? [{ who: 'Sir Jasper Montgomery', say: 'It was an honour to fight beside you. I have not been of use to anyone since the last furniture count.', made: true }] : []),
      ] : [{ who: 'Fillibus', say: 'You\'ve done it again! Congratulations, darlings, here\'s fifty copper. It\'ll sulk in four different ways tonight.', made: true, mood: 'pleased' }]),
    ];
  } };
  /** After the Feast Week table: `r` is { full, sent, best }. `best` is the highest plate you were there for. */
  const tableGame = { table: (S, api, r) => {
    if (r.full) return [{ who: '', say: 'Every seat\'s taken. Somebody passes you a sausage over everyone\'s heads, so you don\'t feel left out.', made: true }];
    const out = [];
    if (r.sent && !S.flags.feastSent) out.push(
      { do: () => { S.flags.feastSent = true; api.shift('families', 1, 'You helped send a plate to a neighbour in Feast Week.'); } },
      { who: 'An old woman at the table', say: 'You fed somebody you\'ve never even met. That\'s the whole of Feast Week, that is. The rest is only gravy.', made: true });
    if (r.best >= 20 && !S.flags.feastSpoon) out.push(
      { do: () => { S.flags.feastSpoon = true; api.give('feastspoon'); } },
      { who: 'An old woman at the table', say: `${r.best} inches! Here, have my spoon. No, take it. Nobody writes anything down in Feast Week, so nobody can ask for it back.`, made: true });
    return out.length ? out : [{ who: '', say: 'You get up, and your seat\'s taken before you\'ve turned round.', made: true }];
  } };
  const boutMenu = () => ({ menu: [
    { label: 'All four at once. (For two or more. 4 silver the first time)', leave: true, then: [
      { say: 'I put all four in the one cage, darling. It\'s bigger inside than out, so I thought they\'d fit, and they did, beautifully. Then I opened it up, and there was only one of them in there, and it was livid.', made: true },
      { say: 'It\'s much too strong to fight on your own. If you haven\'t brought anyone, darling, Sir Jasper can be your partner. Jasper? Would you?' },
      { who: 'Sir Jasper Montgomery', say: 'I should like that very much. Fighting is not among my listed duties. I shall add it.', made: true },
      mixedFight,
    ] },
    ...BOUTS.map(([id, label, warn, after]) => ({ label, leave: true, then: [
      { say: warn, made: true },
      { who: '', say: 'Fillibus sweeps a circle onto the floor without bothering to look, and an elemental rears up in the middle of it.' },
      { battle: id, win: [
        { who: '', say: after, made: true },
        { do: (S, api) => { const first = !S.flags['bout:' + id]; S.flags['bout:' + id] = true; api.earn(first ? 200 : 50); } },
        (S) => (S.quests.bouts === 1 && boutsWon(S) === 4 ? [
          { say: 'That\'s all four, darling, and you\'re still the shape you were when you came in! One of my second-years can\'t say that.', made: true, mood: 'pleased' },
          { say: 'And four silver on top, for the full set. It has to come out of the examination budget, so I\'ve decided you\'re an examination.' },
          { do: (S2, api) => { api.earn(400); api.setQuest('bouts', 2); api.shift('college', 1, 'You beat all four of Fillibus\'s elementals.'); } },
        ] : [{ say: S.quests.bouts > 1 ? 'It does so love fighting you, darling. Here, have fifty copper. I\'ve got fond of the pair of you.' : ['', 'There, that\'s your first! And don\'t worry, darling, it won\'t bear you a grudge. Only people do that, and it isn\'t one.', 'Two, darling! And you\'re barely even singed.', 'That\'s three. You\'ve been avoiding the last one, haven\'t you, darling? It\'s noticed.', ''][boutsWon(S)] || 'Come back for another whenever you like.', made: true }]),
      ], lose: [
        { do: (S, api) => { api.carriedOut('clinic', 5, 6, 3); api.heal(4); } },
        { who: 'Tim Aboul', say: 'Conjuration, is it? Thought so. Fillibus always sends a note up with his casualties. This one says "sorry, darling", and he\'s drawn a face on it. Follow my finger, please.', made: true },
        { who: '', say: 'Tim Aboul waves a hand over you, and nearly everything stops hurting. Then he winds a bandage round your arm. You don\'t need it, but he feels better once it\'s on.' },
      ] },
    ] })),
    { label: 'Not just now.', leave: true },
  ] });
  college.push(
    { id: 'tim', map: 'clinic', x: 5, y: 5, dir: 0, name: 'Tim Aboul', faction: 'college',
      look: { size: 'm', skin: '#e8b896', hair: '#e8b896', top: '#5f8a80', legs: '#4c5a66', coat: true, specs: true, beard: '#f4f2ee', cut: 'bald' },
      talk: [(S, api) => {
        const met = S.flags['met:tim'], today = Math.floor(S.clock / 24);
        const mend = S.health > 0 ? [{ label: 'Can you heal me? (Free, once a day)', leave: true, then: S.flags.timDay === today ? [{ say: 'Twice in one day? No. What are you doing out there? Get some sleep, please, and come back tomorrow.', made: true }] : [
          { who: '', say: 'Tim peers at the damage, says "mm", and waves a hand over it as if he\'s shooing a fly. It stops hurting.', src: 'Lore/The College of Mages.md#places-inside' },
          { do: () => { S.flags.timDay = today; api.heal(4); } },
          { say: 'There, done. If it starts hurting again, come back.', made: true },
        ] }] : [];
        return [
          { do: () => { S.flags['met:tim'] = true; } },
          ...(met ? [{ say: 'Quietly, please, I\'ve got someone asleep. If you feel faint, sit down first and tell me after.', made: true }] : [
            { say: 'I\'m Tim Aboul, I\'m the doctor. Bumps and bruises down here, surgery\'s up the stairs. Yes, stairs. With a broken leg. It\'s barbaric.', src: 'Lore/Places/Restoration.md' },
            { say: 'Keep your voice down, please. I\'ve a patient asleep.', src: 'NPC Sheets/Tim Aboul.md' },
          ]),
          askOr(mend),
        ];
      }],
      shrug: 'Not my department. I know what\'s wrong with people, and that\'s a full day\'s work as it is.',
      about: {
        snarfa: { src: 'Sessions/Session Eleven.md', say: ['Far corner, behind the curtain. He\'s stable. He won\'t wake up, and we\'ve tried. Go and sit with him, would you? I think company helps. I can\'t prove it.'] },
        dean: { made: true, say: ['All the way up, as far as the stairs go. Kind man. Honest, too, which is why I don\'t let him anywhere near my patients.'] },
        college: { src: 'Lore/The College of Mages.md#how-the-college-works', say: ['This is the Restoration school. Bodies, we can do. Bones, skin, the odd lung. Karma, no. We\'re human, and humans can\'t mend karma.', 'People take it hard when I tell them I can\'t do karma. You see their shoulders drop. Shoulders, I can treat.'] },
        tea: { src: 'Sessions/Session Eleven.md', say: ['The poisoned tea? Sleeping-willow bark, and enough of it to drop an elephant. The man who drank it was out for one morning. One! I want to publish. I\'ve been told I\'m not to.'] },
        sky: { made: true, say: ['The night the sky went white, I had forty people in here with sunburn. In December. At night.'] },
        moon: { src: 'NPC Sheets/Tim Aboul.md', say: ['I\'ve had one patient who was hurt by whatever happened with the Moon. The thing that did it was so strong, you couldn\'t have got near it. Nobody could. That\'s all I know.'] },
        party: { src: 'NPC Sheets/Tim Aboul.md', say: ['One of them wasn\'t sleeping, so I handed over something for it. Strong stuff. I hope they\'re taking it. I don\'t think they are.'] },
        elementals: { made: true, say: ['Burns, mostly. Chills. Bruises. One young man was only windblown, but he was still being windblown when he got here. We stood him in a corner until it stopped.'] },
      } },
    { id: 'dartha', map: 'study', x: 10, y: 9, dir: 0, name: 'Dartha', faction: 'college',
      look: { size: 's', skin: '#d8b8d8', hair: '#7fc48a', top: '#c8587a', legs: '#8a3a5a', wings: true, ears: true, cut: 'leafy', codex: 'Dartha' },
      talk: [(S) => {
        if (S.flags.darthaOk) return [{ say: 'The door\'s open! He\'s in there, and you\'re still out here. In you go!', made: true }, askOr([])];
        const met = S.flags['met:dartha']; S.flags['met:dartha'] = true;
        const shut = { menu: [
          { label: 'I was just wondering if, if he\'s not too busy, I could possibly maybe...', then: [{ say: 'Oh, you\'ve got a lovely voice! And you never got to the end. Next time, start with what you want.' }] },
          { label: 'What a beautiful desk you have.', then: [{ say: 'Isn\'t it gorgeous? And nobody climbs all those stairs for a desk. So what do you want?' }] },
          { label: 'I want to talk to the Dean.', leave: true, then: [{ say: 'Yes! Look at you! You knew what you wanted and you said it. Most people take fifteen minutes.' }, { do: (S2) => { S2.flags.darthaOk = true; }, fx: 'door' }, { say: 'Go on in, he\'s only reading. He might tell you you\'re going to die. He means it nicely.' }] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] };
        return [met ? { say: 'You\'re back! Oh, good. What do you want?', made: true } : { say: 'Hello! Oh, look at your skin, you\'re glowing! I\'m Dartha. I\'m out here, the Dean\'s in there. You\'re not on the list, but nobody is, I threw it out. So! What do you want?', src: 'NPC Sheets/Dartha.md', learn: ['dean'] }, shut];
      }],
      shrug: 'I don\'t know! See? That\'s how you say it.',
      about: {
        dean: { src: 'NPC Sheets/Dean Alistair.md', say: ['His name\'s Dean. He\'s the Dean. So he\'s Dean Dean! Go on, laugh, everybody does. Then they meet him, and he\'s old and he\'s lovely, and they feel awful. Then they come out here and laugh again.'] },
        college: { made: true, say: ['Oh, they\'re all so clever here! I\'ve asked every single one of them what they want. Nine of them could tell me.'] },
        snarfa: { made: true, say: ['He\'s asleep, sweetheart, right down at the bottom of the stairs. He might wake up, and he might not. Everybody down there just says "Well..."'] },
        party: { made: true, say: ['One of them works here now! She came up all those stairs, said what she wanted, and got it. That\'s how you do it!'] },
      } },
    { id: 'alistair', map: 'study', x: 10, y: 3, dir: 0, name: 'Dean Alistair', faction: 'college',
      look: { size: 'm', skin: '#f0d4bc', hair: '#eceaf0', top: '#e6e4ee', legs: '#d8d6e4', robe: true, ears: true, cut: 'long', beard: '#f2f0f4', hat: 'pointed', hatCol: '#dcdaf0', codex: 'Dean Alistair' },
      talk: [(S, api) => {
        const met = S.flags['met:alistair'], day = Math.floor(S.clock / 24); S.flags['met:alistair'] = true;
        return [
          ...(met ? [{ say: 'Come in, come in. Move a book, and sit down.', made: true }] : [
            { who: '', say: 'The room smells of old paper and cold tea. A very old elf looks up from his book, and keeps a finger on the page so he won\'t lose his place.', src: 'NPC Sheets/Dean Alistair.md' },
            { say: 'Well, hello. I\'m the Dean. My name is also Dean. I believe my mother had high hopes. Now, how can I help?', made: true },
          ]),
          askOr([
            { label: 'Do you really tell people they\'re going to die?', then: [{ say: 'Well, yes, I\'m afraid I do. I told somebody so in the autumn, on the day I hired her. I said that whatever I did, she was very likely going to die. I was sorry then and I\'m sorry now. She\'s been marvellous.', src: 'NPC Sheets/Dean Alistair.md' }, { say: 'We\'re all going to die, of course, sooner or later. I only mention it to the ones who I think would rather know.', made: true }] },
            { label: 'What are you reading?', then: [{ say: 'Oh, the same one as last winter. By the time I reach the end I\'ve quite forgotten the beginning, so round I go again. I never have to buy another.', made: true }] },
            { label: 'I\'ve had a bad day.', if: () => S.flags.deanDay !== day, then: [
              { say: 'I\'m so glad you came up. I\'m a good deal older than you, and I\'ve had some dreadful days. I\'ve quite forgotten what happened in most of them. I could tell you who I had tea with afterwards.', made: true },
              { who: '', say: 'The Dean pours you a cup of tea, holding the pot in both hands. It\'s stone cold. Neither of you says a word about it, and you do feel better.', made: true }, { do: () => { S.flags.deanDay = day; api.token('You had tea with Dean Alistair.'); } },
            ] },
          ]),
        ];
      }],
      shrug: 'Do you know, I haven\'t the least idea. Isn\'t that nice, at my age?',
      about: {
        college: { src: 'Lore/The College of Mages.md', say: ['Certainly. Six schools, a dean for each, and nobody above us. The others took a vote on who should deal with the City, and it was me. I\'d nodded off, you see.'] },
        snarfa: { made: true, say: ['He\'s been a student here for fifty years. Every autumn he writes and asks me for just one more, and every autumn I sign it. I should very much like to get that letter again.'] },
        tea: { made: true, say: ['Somebody poisoned a teapot, yes, here in my own College. I don\'t know who, or who it was meant for. I still drink the tea. At my age, one has to choose what to be frightened of.'] },
        party: { src: 'NPC Sheets/Dean Alistair.md', say: ['Ah. I sent somebody after them. I\'d heard that they were carrying one of our runes, and that was very nearly all I\'d heard. I ought to have said so at the time.'] },
        dean: { made: true, say: ['I\'d rather you didn\'t go round asking people about me. They\'ll all be so polite, and you won\'t learn a thing.'] },
      } },
    { id: 'jimmy', map: 'bedside', x: 7, y: 4, dir: 2, name: 'Jimmy', faction: null,
      look: { size: 's', skin: '#efc09a', hair: '#5a3426', top: '#c8323e', legs: '#2f2a3a', cut: 'tuft', hold: 'guitar' },
      talk: [(S, api) => {
        const met = S.flags['met:jimmy'], day = Math.floor(S.clock / 24); S.flags['met:jimmy'] = true;
        const tune = { label: S.flags.pianoDone ? 'If I hum Minnie Crotchet\'s song, will you play along?' : 'If I hum something, will you play along?', if: () => !S.flags.jimmyPlayed && S.flags.humDay !== day, leave: true, then: [
          { check: { stat: 'cha', dc: S.flags.pianoDone ? 4 : 6, label: 'Hum in tune', hurt: 'You go for the high note, and strain your voice.', planned: true }, pass: [
            { who: '', say: 'Jimmy listens hard, with his head on one side. His left hand starts moving before he\'s told it to, and then he\'s playing.', made: true },
            { do: () => { S.flags.jimmyPlayed = true; api.song(88, 'pluck'); } },
            { who: '', say: 'Jimmy plays it right through, ever so softly. Over the bed the smoke gives up on its runes. It stretches out into a longboard, and then a little wave rolls up underneath.', made: true },
            { say: 'Did you see that? He heard me! He\'s asleep, and he HEARD me!', mood: 'pleased' }, { do: () => api.token('Jimmy played for Snarfa.') },
          ], fail: [{ do: () => { S.flags.humDay = day; } }, { say: 'That\'s flat. And it\'s in two keys. Snarfa would really like it, but I can\'t play along to it. Can you try again tomorrow?', made: true }] },
        ] };
        return [met ? { say: S.flags.jimmyPlayed ? 'I play to him every morning now. He hasn\'t woken up. But his ears twitch.' : 'He\'s the same as he was. So am I.', made: true } : { say: 'I\'m Jimmy. I play guitar in Snarfa\'s band. I\'m not playing now. I\'m just holding it, in case he wakes up and wants it.', src: 'NPC Sheets/Jimmy.md', learn: ['snarfa'] }, askOr([tune])];
      }],
      shrug: 'I don\'t know. I\'m twelve.',
      about: {
        snarfa: { src: 'Player Materials/People You\'ve Met.md#jimmy', say: ['He was going through my town and he heard me playing. He didn\'t ask how old I was. Everyone asks that. He asked if I had any more songs. So now I\'m in a band, with him and a goblin and a drow.'] },
        moon: { made: true, say: ['Everyone stops talking about the Moon when I come in. So I know it\'s something to do with the Moon. But nobody will tell me what.'] },
        college: { made: true, say: ['We played on the College lawn and the grass danced. All of it! I didn\'t know grass could do that. The people who mow it were so angry.'] },
        piano: { made: true, say: (S) => (S.flags.pianoDone ? ['I\'ve had a go on the piano in the mess hall. I like the dead keys best. You press one and it can be any note you want.'] : ['There\'s going to be a piano in the mess hall? Snarfa\'s going to love it! He\'s always wanted to ride one down some stairs.']) },
      } },
    { id: 'jeremy', map: 'reading', x: 12, y: 3, dir: 0, name: 'Jeremy', faction: 'college',
      look: { size: 'm', skin: '#e2b08c', hair: '#5c4636', top: '#6d5a48', legs: '#4a3f38', cut: 'swept', codex: 'Jeremy' },
      talk: [(S) => {
        const met = S.flags['met:jeremy']; S.flags['met:jeremy'] = true;
        return [
          ...(met ? [{ say: S.flags.jeremyOk ? 'Oh, it\'s you. Fine. You can stay. Don\'t touch the shelf.' : 'You again. I\'d hoped it was a draught.', made: true }] : [
            { say: 'No.', made: true }, { who: '', say: 'You haven\'t asked him anything yet.' },
            { say: 'I say no to nearly everybody, so I start there and save us both the time. Jeremy. Librarian. I look after the books. People will keep coming in and wanting to read them.', src: 'NPC Sheets/Jeremy.md' },
          ]),
          askOr([
            { label: 'Ask him for a book.', then: [{ say: 'Ask Ottoline, at the desk. She likes visitors. We\'ve spoken to her about it.', made: true }] },
            { label: 'Be rude back.', if: () => !S.flags.jeremyOk, then: [{ who: '', say: 'You tell Jeremy you\'ve met friendlier toadstools, and that they were better read.', made: true }, { say: '"Better read." That\'s good. Most people just go pink. All right, you can come back.', mood: 'pleased' }, { do: (S2) => { S2.flags.jeremyOk = true; } }] },
          ]),
        ];
      }],
      shrug: 'Look it up. You\'re standing in a library.',
      about: {
        figures: { made: true, say: ['Studentsson\'s no student. She\'s been coming in for weeks, and she\'s quiet, she turns the pages by the corners and she puts the books back where she found them. I\'ve never met a student who did that.'] },
        chits: { src: 'Sessions/Session Seven.md', say: ['Somebody at this College sent me a chit so badly written that I had to sit down. I wrote back and told her so. It\'s the only thing I\'ve enjoyed writing all year.'] },
        redline: { made: true, say: ['The map says "of no interest". I didn\'t write that. When I\'m rude about somebody I do it to their face, and I sign it.'] },
        snarfa: { made: true, say: (S) => (S.flags['book:waves'] ? ['He borrowed THE THEORY OF WAVES before I was born, and now I know where it is, so I\'ve nothing left to hold against him. He\'ll have to wake up and lose another one. Today would suit me.'] : ['He borrowed a book before I was born, and he still says he\'s nearly finished it. So he can wake up and finish it. I want that book.']) },
        darkroom: { made: true, say: (S) => (S.flags.stacksLit ? ['I hear the lights are back on in the Abjuration library. Thank you so much. Now people can get in and pick things up.'] : ['Abjuration\'s library? Pitch dark for weeks, and not one book borrowed. It\'s the best-run library in the College.']) },
        college: { made: true, say: ['Semester\'s over. The students have all gone home. If you stop talking, you can hear the books unclench.'] },
      } },
    { id: 'brow', map: 'clinic', x: 9, y: 7, dir: 2, name: 'Student with no eyebrows', faction: 'college',
      look: { size: 'm', skin: '#e09a80', hair: '#4a3a30', top: '#b8543a', legs: '#b8543a', robe: true, cut: 'tuft', nobrows: true },
      talk: meet('brow', [
        { say: 'I\'m fine! I\'m FINE. This is just my face now.', made: true },
        { say: 'It was a very small fire elemental, and I only left it for a minute. I was getting a sandwich! You\'d have got a sandwich!' },
      ], { say: 'I\'m drawing my eyebrows back on tomorrow. I haven\'t decided how I feel yet.' }),
      shrug: 'I don\'t know! And I\'m not surprised, this is just how I look.',
      about: {
        elementals: { made: true, say: ['Fire gets bigger, so keep hitting it. Bam, bam, don\'t stop! Water, you\'ve got to get right up close. Ow. Earth cracks, if you whack it. Air, I, um. I was by the door, and then I was at the other end of the room.'] },
        college: { made: true, say: ['They say Evocation\'s all about feeling things. Well, I felt that.'] },
      } },
    { id: 'eustace', map: 'labs', x: 8, y: 7, dir: 1, name: 'Eustace', faction: 'college',
      look: { size: 's', skin: '#e8b08a', hair: '#d8743a', top: '#7a5a3a', legs: '#4a4038', coat: true, beard: '#d8743a', cut: 'tuft' },
      talk: [(S, api) => {
        const q = S.quests.dragon || 0, met = S.flags['met:eustace'];
        const hello = met ? [] : [{ who: '', say: 'Before you can say hello, a gnome grabs your face in both hands, tips it towards the light and peers into one eye, then the other. He nods, delighted, and lets go.', src: 'NPC Sheets/Eustace.md' }];
        const seen = { do: () => { S.flags['met:eustace'] = true; } };
        if (!q) return [seen, ...hello,
          { say: 'EYES! Two of them, both working! Lovely! And they\'ll be no use to you at all, because there\'s a dragon in that crate, and it\'s INVISIBLE!', src: 'Sessions/Side Session - Alistrassa and the light elemental.md', learn: ['dragon'] },
          { who: 'Muriel', say: 'There\'s nothing in the crate.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
          { say: 'Well, of course it LOOKS like nothing, Muriel! I\'ve just said! It\'s INVISIBLE!', made: true },
          { menu: [
            { label: 'I\'ll take a look at your crate.', leave: true, then: [{ do: () => api.setQuest('dragon', 1) }, { say: 'Oh, good! Go all the way round it, every side, and look at everything near it too! Only don\'t lean on it! It hates being leaned on!' }, { who: 'Muriel', say: 'It\'s a crate, Eustace. It can\'t mind.' }] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] }];
        if (q === 1) return [seen, ...hello, { say: 'Have you been all round the crate yet? Every side? What\'s it doing? Is it asleep?', made: true }, askOr([])];
        if (q === 2 && !S.flags['crate:his']) return [seen, ...hello,
          { say: 'The lid? What about the lid?', made: true },
          { who: '', say: 'You tell him the seal\'s covered in dust and there isn\'t a crack in it. That crate\'s never been opened.' },
          { who: '', say: 'Eustace glances over at Muriel, who\'s busy. Then he gets hold of your sleeve and tugs until you\'re bent down to his height.' },
          { say: 'I\'ve wanted a dragon for twenty years. I can build nearly anything, but you can\'t build a dragon. You can only be sent one. And then there it was on the doorstep, with my name on it.' },
          { say: 'If I open it and it\'s empty, then I never had a dragon. While it\'s shut, I\'ve got one.' },
          crateSeen('his'), { say: 'Don\'t tell Muriel.' }];
        if (q === 3) return [
          { who: '', say: 'Eustace is staring at you. So is Muriel. You\'ve a feeling the crate might be as well.' },
          { menu: [
            { label: '"There\'s a dragon in it."', leave: true, then: [
              { do: () => { S.flags.dragonIs = 'full'; } },
              { say: 'HA!', mood: 'pleased' }, { who: 'Muriel', say: 'Oh. Well, in that case, I suppose somebody ought to be feeding it.', made: true },
              { who: '', say: 'That was very quick, for Muriel. Eustace is still dancing round the crate with his fists in the air, and she\'s already sliding a saucer out of her pocket.' },
            ] },
            { label: '"The crate\'s empty."', leave: true, then: [
              { do: () => { S.flags.dragonIs = 'empty'; } },
              { who: 'Muriel', say: 'Thank you.', made: true }, { who: '', say: 'Nobody knows what to say. Eustace scuffs at the straw. Then, one after another, the three of you notice the bowl by the crate. The water\'s lower than it was.' },
              { who: 'Muriel', say: 'That\'s just evaporation.' }, { say: 'Then it\'s a very THIRSTY evaporation!', mood: 'pleased' },
              { who: '', say: 'Muriel fills the bowl to the brim, right there in front of Eustace. He doesn\'t mention it, and neither does she.' },
            ] },
            { label: '"Tell each other what you told me."', leave: true, then: [
              { do: () => { S.flags.dragonIs = 'told'; } },
              { who: '', say: 'It takes them a while. Eustace tells the floor that he\'s never dared to open the lid. Muriel, pink to the tips of her ears, tells the ceiling that she\'s been leaving food and water by the crate.' },
              { say: 'You FED it?', mood: 'pleased' }, { who: 'Muriel', say: 'Only in case. In case it wasn\'t empty.', made: true },
              { who: '', say: 'Eustace reaches up and takes her face in both hands, and Muriel lets him.' },
            ] },
          ] },
          { do: () => { api.earn(400); api.setQuest('dragon', 4); api.shift('college', 1, 'You settled Eustace and Muriel\'s argument about the dragon crate.'); } },
          { who: '', say: 'Eustace presses two silver into your hand because there\'s a dragon. Muriel counts out two more because there isn\'t. On your way out, something stirs in the straw by the crate, or you think it does.' },
        ];
        return [seen, ...hello, { say: q === 2 ? 'I\'ve told you about the lid, and I\'m not going through it twice! Go and talk to Muriel! And not a word to her about... you know! What I said!' : ({ full: 'The dragon\'s had SHORTBREAD! Two pieces! TWO!', empty: 'Muriel and I have agreed not to discuss the DRAGON! It\'s going SPLENDIDLY!', told: 'Muriel feeds the dragon in the mornings and I do the nights! And there\'s not been a peep out of that crate! You know what that is? That\'s a HAPPY dragon!' })[S.flags.dragonIs], made: true }, askOr([])];
      }],
      shrug: 'Haven\'t a clue! I could build you something that\'d know, though! Give me a week!',
      about: {
        lenses: { made: true, say: ['You lay down your paper, then your ink, then your glass, and the light sails through the lot! Muriel said it was impossible, she said something has to be conserved! And it was! My enthusiasm!'] },
        figures: { made: true, say: ['The numbers that change by themselves? Everybody blames Transmutation, and everybody\'s wrong! When we change a thing it leaves a smell! I\'ve had a good sniff of those, and nothing!'] },
        dragon: { made: true, say: (S) => (S.quests.dragon > 3 ? ['The dragon\'s doing very well! Look at it! No, you can\'t! That\'s how well!'] : ['Come in early and lay your hand on the side of that crate, and it\'s WARM! Muriel says it\'s the furnace! But that\'s the side facing AWAY from the furnace!']) },
        trains: { src: 'Lore/Places/Transmutation.md', say: ['We helped build the railway, you know, right here in this room! There\'s a line with a bend in it where I sneezed! Beautiful bend!'] },
        college: { made: true, say: ['The other schools just sit there and THINK! We\'ve got a workshop! Look at all these tools! Pick one up! Not that one!'] },
        elementals: { made: true, say: ['Conjuration whistles them up, and then who builds the cages? We do! You try keeping fire in a box! And does anybody ever ask which job\'s harder?'] },
        sky: { src: 'Lore/The College of Mages.md', say: ['A hole opened up in the lawn, right down to the dungeons! We poured in sand and turned it to stone while it was still falling! Gorgeous stone! People walk on it every day, and not one of them\'s said a kind word!'] },
      } },
    { id: 'muriel', map: 'labs', x: 11, y: 7, dir: 2, name: 'Muriel', faction: 'college',
      look: { size: 'm', skin: '#dcc4b8', hair: '#4a5a7a', top: '#5a4a7a', legs: '#4a4060', coat: true, ears: true, specs: true, cut: 'bun' },
      talk: [(S) => {
        const q = S.quests.dragon || 0;
        if (q === 2 && !S.flags['crate:hers']) return [
          { say: 'What bowl?', made: true },
          { who: '', say: 'You both look at the bowl.' },
          { say: 'It\'s for a cat.' }, { who: '', say: 'You ask if there is a cat.' }, { say: 'No.' },
          { say: 'I\'ve reasoned it through, and that crate is empty. I\'m sure of it. Then it\'s the middle of the night, and I\'m lying awake thinking that it hasn\'t had any water.' },
          { say: 'It\'s only water and a piece of shortbread. If there\'s no dragon, we\'re down one piece of shortbread.' },
          crateSeen('hers'), { say: 'Please don\'t tell Eustace. He\'d be insufferable.' },
        ];
        if (q > 3) return [{ say: ({ full: 'Well, someone had to take charge of feeding the dragon. The crate. Of feeding the crate.', empty: 'The crate\'s empty. It does get thirsty.', told: 'I do the dragon\'s breakfast. A saucer of water and a piece of shortbread. I\'ve started wishing the crate good morning while I\'m there, but that\'s only manners.' })[S.flags.dragonIs], made: true }, askOr([])];
        if (S.flags['met:muriel']) return [{ say: q === 1 ? 'Go round it as many times as you like. You\'ll find it\'s empty from every side.' : q === 2 ? 'You might ask Eustace about the lid of that crate. He changes colour whenever it comes up.' : q === 3 ? 'Go and talk to Eustace, and tell us both what you\'ve decided about the crate. Soon, please. He\'s holding his breath.' : 'Eustace is usually right. When he\'s wrong, you can hear it from the other side of the lawn.', made: true }, askOr([])];
        return [
          { do: (S2) => { S2.flags['met:muriel'] = true; } },
          { say: 'Eustace is going to tell you there\'s a dragon in that crate. There isn\'t. He\'s still the best transmuter in the College. I check his arithmetic.', src: 'NPC Sheets/Muriel.md', learn: ['dragon'] }, askOr([]),
        ];
      }],
      shrug: 'I\'d want to measure it first.',
      about: {
        lenses: { made: true, say: ['Eustace and I made the ink for those. All the light goes through it and none is absorbed. He\'ll tell you he invented it. I have the notebooks.'] },
        dragon: { made: true, say: (S) => (S.quests.dragon > 3 ? ['We\'ve settled what time it gets fed. Whether it exists is still under discussion.'] : ['Eustace says a flying invisible dragon would weigh exactly the same as no dragon. I can\'t accept that, but you should have seen his face when he thought of it.']) },
        college: { src: 'Lore/The College of Mages.md', say: ['It\'s quiet. The semester\'s ending and the students have gone. I can finally hear which of the cauldrons is out of tune.'] },
        trains: { src: 'Lore/Places/Transmutation.md', say: ['We made the metal. Evocation made the trains move. If you ask Evocation, they\'ll tell you they made the trains.'] },
        maps: { src: 'NPC Sheets/Muriel.md', say: ['The mapmakers once wanted an ink you could see straight through, so we made them one. I asked what it was for. They said it was for the parts they weren\'t certain of.'] },
      } },
    { id: 'fillibus', map: 'arena', x: 11, y: 4, dir: 0, name: 'Fillibus', faction: 'college',
      look: { size: 'm', skin: '#d8b0a0', hair: '#c86a9a', top: '#e07a4a', legs: '#7a4a9a', robe: true, eyes: 'changing', cut: 'swept' },
      talk: [(S, api) => {
        const q = S.quests.bouts || 0, met = S.flags['met:fillibus'];
        return [
          { do: () => { S.flags['met:fillibus'] = true; } },
          ...(met ? [{ say: q ? 'Hmm? Oh, hello, darling. Which elemental shall it be today?' : 'Darling. You came back. People so often say they will.', made: true, mood: 'pleased' }] : [
            { who: '', say: 'He turns his head to look at you, and it keeps on turning, past his shoulder, round the back and all the way home again. When his face arrives, his eyes are a different colour.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
            { say: 'Hmm, what sensible shoes. I\'m Fillibus, darling. I conjure elementals, and I\'m in dreadful need of someone to fight them. My students have all gone home.', made: true, learn: ['elementals'] },
            { say: 'Do bear in mind that they aren\'t people, darling. You mustn\'t go having feelings on their behalf.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
          ]),
          ...(q ? [{ menu: [{ label: 'I\'d like to fight one. (2 silver the first time)', then: [boutMenu()], leave: true }, { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]
            : [{ menu: [
              { label: 'I\'ll fight your elementals. (2 silver each)', leave: true, then: [
                { do: () => api.setQuest('bouts', 1) },
                { say: 'I\'ve four elementals, darling, and it\'s two silver for each one you beat. Every one has its own little rule, and I\'ll tell you what it is before you fight. I\'m not a monster. The monster will be across the room from you.', made: true },
                boutMenu(),
              ] },
              { label: 'Ask about...', then: [{ ask: true }] }, { label: 'I\'d rather not.', leave: true },
            ] }]),
        ];
      }],
      shrug: 'I\'ve simply no idea, darling. Isn\'t it restful?',
      about: {
        elementals: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['Hmm. Keep your fire ones dry, darling, and your water ones well away from trees. And if you\'re ever bored, don\'t let any of them notice.', 'If you keep one small, in a small cage, it gets weaker. People say oh, the poor thing. Don\'t pity it, darling. It has never once pitied you.'] },
        sky: { src: 'Player Materials/People You\'ve Met.md#fillibus', say: ['Hmm, the night of the party. I\'d had a drink with a rainbow in it, darling, and I hadn\'t a stitch on, and I got chatting to the sun and talked it into stopping. One has so few really good evenings.'] },
        dragon: { made: true, say: ['Everyone thinks a conjurer must know what\'s in Eustace\'s crate. Well, I did go and look, darling. I got my eye right up against the slats, and... hmm. It\'s a lovely crate.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['Well, this room\'s bigger than the tower it\'s in, and the dungeons are bigger than this room. After that it rather depends who\'s on duty. You\'d have to ask them.'] },
        tea: { made: true, say: ['Tea? I never touch it. You\'ve seen what I drink.'] },
      } },
    { id: 'jasper', map: 'arena', x: 15, y: 4, dir: 2, name: 'Sir Jasper Montgomery', faction: 'college',
      look: { size: 'l', skin: '#8d95a8', hair: '#8d95a8', top: '#aab2c4', legs: '#7d8498', armour: true, cut: 'bald' },
      talk: meet('jasper', [
        { say: 'I was once alive.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' },
        { who: '', say: 'He leaves a pause, so that you can take this in. The visor\'s open and there\'s nobody behind it, only an empty suit of armour, bowing to you very slightly from the waist.' },
        { say: 'I am now on the College\'s list of furniture.', src: 'NPC Sheets/Sir Jasper Montgomery.md' },
      ], { say: 'They count the furniture every spring. When they get to me, I hold up a hand.' }),
      shrug: 'That was after my time. A good deal is.',
      about: {
        war: { made: true, say: ['Hmm. I did fight in a war. I could not tell you whether it was that one.'] },
        college: { src: 'NPC Sheets/Sir Jasper Montgomery.md', say: ['On the furniture list I come after "jars, assorted" and before "ladder". I have asked whether I might be moved. They are still looking for the form.'] },
        elementals: { made: true, say: ['The small air elemental gets in through my visor and hums. I suppose I have become fond of it. I would be grateful if you did not let it know.'] },
        castle: { made: true, say: ['I had the honour of standing in the Castle\'s hall for ninety years. At some point I began to do it on purpose. Nobody noticed.'] },
      } },
    { id: 'gloop', map: 'arena', x: 9, y: 5, dir: 1, name: 'Gloop Glorp McNulty', faction: null,
      look: { size: 'm', skin: '#7ac46a', hair: '#7ac46a', top: '#5fa858', legs: '#5fa858', blob: true, hat: 'fedora', hatCol: '#4a4252', cut: 'bald' },
      talk: meet('gloop', [
        { who: '', say: 'A green blob in a fedora is smoking a cigarette. A bit of the blob oozes up, plucks the cigarette out, taps off the ash and pops it back in.', src: 'NPC Sheets/Gloop Glorp McNulty.md' },
        { say: 'The name\'s McNulty. I\'m a detective. I\'m between cases.', made: true },
      ], { say: 'You again. You keep turning up. In my line of work, we call that a pattern.' }),
      shrug: 'If I knew that, somebody would owe me money.',
      about: {
        tea: { made: true, say: ['The poisoned tea isn\'t my case. Nobody\'s hired me. You want to know what bothers me about it? Nobody\'s hired me.'] },
        party: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['I had a word with the tall elf. Interested in souls. Heading for a forest full of them. I asked if she was sure. Then I told her what to watch out for. The bats. The pumas. The trees.', 'I told her the fairies were nice, too. And they are. They\'re nice.'] },
        dragon: { made: true, say: ['Two witnesses. Eustace says there\'s a dragon in the crate. Muriel says there isn\'t. Muriel\'s also got crumbs on her sleeve. But I\'m only passing through.'] },
        elementals: { made: true, say: ['The water one and me, we don\'t get along. I can\'t take the texture.'] },
      } },
    { id: 'jeff', map: 'hall', x: 2, y: 3, dir: 1, name: 'Jeff', faction: 'college',
      look: { size: 'm', skin: '#c98a5e', hair: '#e0762a', top: '#d8483a', legs: '#33425a', cut: 'swept', wisps: true },
      talk: meet('jeff', [
        { who: '', say: 'The man in front of you is jogging on the spot. Little flames tumble off him when he talks, and fizzle out before they hit the floor.', src: 'NPC Sheets/Jeff.md' },
        { say: 'Broooo! You here for the cold plunge? You don\'t have to be on fire first. I\'d be on fire first, though.', src: 'Lore/The College of Mages.md' },
      ], { say: 'Keep moving, bro! That\'s, like, the whole degree.' }),
      shrug: 'No clue, bro. I feel really strongly about it, though.',
      about: {
        lenses: { made: true, say: ['So they needed this light for the lenses, and nobody here could make it. I\'m like, more fire? They\'re like, no, Jeff. More fire? No, Jeff. Then they phone up the sun, and they use that. Bro. That\'s more fire.'] },
        college: { src: 'Lore/The College of Mages.md', say: ['There\'s no desks in Evocation. You have a feeling, and it comes out, and it\'s fire. Then you say sorry to the curtains.'] },
        elementals: { made: true, say: ['Fillibus lets me help out with the fire one. Bro, I love that guy. Not a guy. I know it\'s not a guy. I love it so much.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['That\'s us! Evocation makes them go. It\'s just this tiny, gentle little push. Bruh, gentle is so hard. It\'s the hardest thing we do.'] },
        sky: { made: true, say: ['I\'m good at fire, yeah? Like, I\'m really good. And then the actual sun shows up at our party. I gotta practise more.'] },
        chits: { made: true, say: ['I\'m not allowed chits. They\'re paper, bro. It\'s fair.'] },
      } },
  );

  const heapsLook = [
      { who: '', say: 'You come into a clearing with three heaps of leaves, each as long as a cart. Two are flat and empty. The third one rises, and sinks, and rises again.', src: 'Sessions/Session Eleven.md' },
      { look: { id: 'heaps', label: 'Look over the clearing', none: 'Leaves, as far as you can tell. You stay well back from the heap that\'s breathing.',
        tiers: [
          [5, 'Something huge lay down under each of these heaps, or was laid there. Then somebody covered it over with leaves, the way you\'d tuck in a child.'],
          [10, 'There\'s a sweet smell hanging about, and no flower smells like that. It\'s gas. Somebody wanted them asleep, not dead.'],
          [15, 'A trail leads out of each empty heap. One goes east beside a person\'s footprints, keeping step with them. The other staggers round in circles, then heads off west, towards the last farm.'],
        ] } },
      { if: (S) => !S.flags.heapsSeen, then: [{ who: '', say: 'Whatever\'s under the third heap is fast asleep. You creep away and leave it. That\'s a job for another day, and maybe for somebody else.' }, { do: (S) => { S.flags.heapsSeen = true; } }] },
      { who: '', say: 'Hoof prints in the road. Two horses, and they\'ve carried on east.', mark: ['camp'], src: 'Sessions/Session Eleven.md' },
  ];
  // The four overdue books: 'back' if you have it, and 'renewed' if somebody is keeping it, properly.
  const BOOKS = ['harmonics', 'waves', 'keel', 'lost'], book = (k, how) => ({ do: (S, api) => { S.flags['book:' + k] = how; if (BOOKS.every((x) => S.flags['book:' + x])) api.reach('overdue', 2); } });
  const uses = {
    beanbag: [bagGame], squarebag: [squareGame], // joining somebody else who is playing
    mixed: [mixedFight], // the same, in the arena
    haul: [haulJob], // and with the piano
    shelfgap: [(S) => {
      const sq = S.flags.squirrel, got = book('lost', 'back');
      if (S.quests.overdue !== 1 || S.flags['book:lost']) return [{ who: '', say: 'Behind the bookcase there\'s a gap about three fingers wide, and a dusty little draught blows out of it into your face.', made: true }];
      return [
        { who: '', say: 'Behind the bookcase there\'s a gap about three fingers wide, and a long way down it you can make out the corner of the overdue library book. It\'s HOW TO GET LOST, and it\'s doing very well.', made: true },
        { menu: [
          { label: `Send ${sq} in after it.`, if: () => !!sq, leave: true, then: [
            { who: '', say: `${sq} squeezes into the gap. You hear a sneeze, then something heavy being dragged along. ${sq} backs out of the far end, grey with dust from nose to tail, hauling the book by one corner in its teeth.`, made: true }, got,
            { who: '', say: 'You dust them both off, squirrel first.' },
          ] },
          { label: 'Fish for it with a broom handle.', leave: true, then: [{ check: { stat: 'pro', dc: 7, label: 'Fish out the book', hurt: 'You reach in too far, and wrench your shoulder.', planned: true }, pass: [
            { who: '', say: 'Out slides the book, and with it four quills, a slipper and a lost letter that somebody\'s been hoping for since spring. You prop the letter up where they\'re bound to find it.', made: true }, got,
          ], fail: [{ who: '', say: 'The broom handle knocks the book further in, and now your arm\'s trembling. Rest and try again later, or bring along somebody very small who\'d fit down there.', made: true }] }] },
          { label: 'Leave it there for now.', leave: true },
        ] },
      ];
    }],
    cratestair: [(S, api) => {
      const first = !S.flags.sawCrates; S.flags.sawCrates = true;
      return [
        first ? { who: '', say: 'Right in the middle of the floor somebody\'s stacked the packing crates into a staircase. It climbs and climbs, nearly to the roof, and then it just stops, with nothing up there to get to.', src: 'Sessions/Session Two.md', learn: ['crates'] } : { who: '', say: 'The crate staircase still climbs nearly to the roof, and it still doesn\'t go anywhere.', made: true },
        { menu: [
          { label: 'Climb it.', leave: true, then: [{ check: { stat: 'pro', dc: 5, label: 'Climb the staircase of crates', hurt: 'The fall knocks the wind out of you.', planned: true }, pass: [
            { who: '', say: 'Up you go, crates creaking, and right above the top one there\'s a hole in the roof. You stick your head out into the open air. There\'s the whole depot below you, and the river, and the Castle up on its hill.', made: true },
            { who: '', say: 'You can see the back of the pay office from here, too. There\'s a card pinned up where Mr Tock can read it: SET CLOCK BY MOON.' },
            { who: '', say: 'There\'s one long golden hair caught on the top crate. Somebody\'s been up here before you, and they were enjoying themselves.' },
            { do: () => { S.flags.clockSeen = true; if (!S.flags.cratesUp) { S.flags.cratesUp = true; api.token('You climbed the staircase of crates.'); } } },
          ], fail: [{ who: '', say: 'The third step turns out not to be joined to the second. You find this out by standing on it, and again from underneath, flat on your back on a sack of flour.', made: true, fx: 'thunk' }] }] },
          { label: 'Stay on the ground.', leave: true },
        ] },
      ];
    }],
    payclock: [{ who: '', say: 'You hear the pay office before you see it. There\'s a hatch, a counter and an enormous clock, and every tick of it lands in your ribs. The sign says PAY, and under that, in small tidy letters, THIS IS THE TIME.', made: true }],
    yardpiano: [{ who: '', say: 'An upright piano is standing out in the street on a clean sheet, with a label tied to it that says "MESS HALL".', made: true, learn: ['piano'] }, (S) => (S.quests.piano === 1 ? [{ menu: [carryIt, { label: 'Leave the piano here for now.', leave: true }] }] : [{ who: '', say: 'Minnie Crotchet\'s eyes follow your hands all the way to the keys. She\'s checking them for jam.', made: true }])],
    messpiano: [(S, api) => { api.song(S.flags.pianoKeys); return [{ who: '', say: `You pull up the stool and play the only tune you know, which is the only one Minnie Crotchet teaches. ${S.flags.pianoKeys >= 70 ? 'You hardly fluff a note, and somebody at the far end of the hall hums the ending along with you.' : S.flags.pianoKeys >= 45 ? 'Some of the keys are dead, so you hum the missing notes yourself.' : 'Nearly every key just goes "thunk", but it beats listening to everybody chew.'}`, made: true }]; }],
    // the smooth stone in the quad
    plugstone: [(S, api) => {
      const q = S.quests.bigrune || 0;
      if (S.flags.greatLight > S.clock) return [{ who: '', say: 'The rune\'s blazing away on the stone, bright enough to read the sign from here. KEEP OFF THE STONE, it says.', made: true }];
      if (q < 2 && !S.flags.greaterDone) return [{ who: '', say: 'They\'ve set a new stone in the lawn, one enormous slab as smooth as a pond. Walk all the way round and you won\'t find a join in it anywhere. A sign by the path says KEEP OFF.', src: 'Lore/The College of Mages.md' }];
      return [{ who: '', say: api.night() ? 'One great slab, and no joins anywhere for the rune\'s lines to cross. It\'ll do beautifully, and it\'s dark enough now to see whether a rune has worked.' : 'You couldn\'t ask for a better stone: no joins anywhere for the rune\'s lines to cross. But in broad daylight you\'d never know if it had worked. You\'ll have to wait for dark.', made: true },
        { menu: [{ label: `${api.night() ? 'Draw' : 'Wait until dark, and draw'} the greater light rune. (Another player can help.)`, leave: true, then: [brushUp, drawGreater] }, { label: 'Leave it for now.', leave: true }] }];
    }],
    plugjoin: [brushUp, drawGreater], // somebody else's, from walking up to them
    feasttable: [tableGame], // and at the table on Bill's block
    // Ellis's shop
    specwall: [{ who: '', say: 'Row upon row of spectacles stare down at you from the wall. They\'re tiny, every pair, just the size for a doll, or a busy Munchkin.', src: 'Lore/Places/Ellis\'s Shop.md' }],
    eyechart: [{ who: '', say: 'The letters shrink line by line until your nose is nearly touching the card. The bottom row says IF YOU CAN READ THIS YOU DON\'T NEED ME. SIT DOWN ANYWAY.', made: true }],
    lenswheel: [{ who: '', say: 'Water drips off the grinding wheel as it turns. Ellis works the pedal with one foot, steadies the glass with two fingertips, and daydreams for an hour at a stretch.', made: true, fx: 'grind' }],
    lenstray: [{ who: '', say: 'Lenses are laid out in rows on a bit of felt. You pick one up, hold it to your eye, and find an enormous eye on the other side. It\'s Ellis\'s. He\'d like you to put that back.', made: true }],
    lowstool: [{ who: '', say: 'The stool comes up to your shin. You lower yourself down, and down, and when you finally land you might as well be on the floor.', made: true }],
    // the railway
    rails: [{ who: '', say: 'There are runes on the rail and runes on the train\'s belly, shoving each other apart, so the whole train hovers a hand\'s width off the track. You poke a coin into the gap and it shoots off sideways down the platform.', src: 'Lore/New Squishnesta.md#the-trains', fx: 'sigil' }],
    departures: [(S) => [
      { who: '', say: 'The departures board hangs there, quite still. Then all its flaps turn over at once with a great clatter, and settle on:', fx: 'flaps', made: true },
      { who: '', say: 'WEST: CABBAGES, ON TIME. NORTH: ONIONS, ON TIME. EAST: SQUASH, ON TIME. SEASIDE: ' + (S.flags.netEnd ? 'ON TIME.' : 'OH.'), mark: ['weststop', 'northstop', 'seaside'] },
      ...(S.flags.boardRead ? [] : [{ who: '', say: 'Below it there\'s a little map. Seven lines run out from THE CITY like spokes on a wheel with no rim, and none of them ever meets another.', src: 'Lore/Questing Time! Geography.md#trains' }, { do: () => { S.flags.boardRead = true; } }]),
    ]],
    westline: [{ who: '', say: 'This goods car has tipped out its cabbages and it\'s heading back for more, with one leaf still stuck to the floor. Along the side, in chalk, it says WEST, LAST STOP.', made: true, mark: ['weststop'] },
      { menu: [...fares('weststop', 18, 7, 0, 'You lie on your back for an hour or so, watching the sky go by. Now and then a bird peers in over the side at you.'), { label: 'Stay here.', leave: true }] }],
    northline: [{ who: '', say: 'An empty goods car, on its way back north for more onions. They scrub it out every single day, and still your eyes start to water before you\'ve even got a hand on it.', made: true, mark: ['northstop'] },
      { menu: [...fares('northstop', 17, 13, 3, 'It takes the best part of an hour. You stand up once to admire the view, which is an enormous field, and then another enormous field.'), { label: 'Stay here.', leave: true }] }],
    seasideline: [(S) => [{ who: '', say: 'At last, a train for people! This is the one to Seaside, with a stripy roof, open sides and two rows of seats, and there\'s a card tied to one of the poles. ' + (S.flags.netEnd ? 'Somebody\'s flipped the card over. It used to say NOT YET, and now it says NOW.' : 'It says NOT YET.'), src: 'Sessions/Session Four.md', mark: ['seaside'] },
      ...(S.flags.netEnd ? [{ menu: [{ label: 'Take a seat, and go to Seaside. (2 silver)', leave: true, then: [(S2, api) => (api.pay(200) ? [{ do: () => morningTrain(api, (wait) => api.ride('seaside', 15, 19, 3, wait + 'All day you sit in a real seat while the fields roll past. Then, for the last stretch, there\'s the sea, with the light on it.')) }] : [{ who: '', say: 'It\'s two silver, and you haven\'t got it. People save up for this.' }])] }, { label: 'Not today.', leave: true }] }] : S.flags.wrenUp ? [{ who: '', say: 'Wren\'s trolley is still parked behind the train, just where you left it.', made: true },
        { menu: [{ label: 'Pump the handle. (Back to Seaside)', leave: true, then: [{ do: (S2, api) => byTrolley(api, () => api.ride('seaside', 24, 20, 3, 'You pump your way to Seaside, all night and most of the next day. It\'s a lot lighter without all that rope on the back.')) }] }, { label: 'Not yet.', leave: true }] }] : [])]],
    eastline: [{ who: '', say: 'This goods car\'s off east again for more squash. It still smells of the last lot, and underneath there\'s just a whiff of something else. Is that toffee?', made: true, mark: ['candywood'] },
      { menu: [...fares('candywood', 18, 2, 0, 'You hop off at the sixth stop, a bit less than an hour out, and follow your nose the last mile to the candy forest.'), { label: 'Stay here.', leave: true }] }],
    // the candy forest
    syrup: [{ who: '', say: 'The stream is syrup, and it crawls. A leaf floats by so slowly that by the time it\'s passed, you feel you know it.', made: true }],
    pails: [{ who: '', say: 'A pail hangs under a tap in the trunk, catching sap. A drop swells, and hangs there, and hangs there, and just as you give up and turn away, plip.', fx: 'drip', made: true }],
    candyhedge: [(S) => [{ who: '', say: S.flags.patchOpen ? 'The hedge is as thick as ever here. The gap\'s further along.' : 'The thorns on this hedge are barley sugar. You can\'t find a way through, and even jumping, you can\'t see what\'s on the other side.', made: true }]],
    minttree: [{ do: (S) => { S.flags.tongue = 'mint'; } }, { who: '', say: 'You snap off a twig and crunch it. Mint! It\'s so strong that your ears go cold, and for a good while you can\'t taste anything else.', made: true }],
    salttree: [{ do: (S) => { S.flags.tongue = 'salt'; } }, { who: '', say: 'You break off a bit of bark and pop it in your mouth. It\'s salty liquorice. You pull a face like a bulldog with a wasp, and check that nobody saw.', made: true }],
    buttertree: [{ do: (S) => { S.flags.tongue = 'butter'; } }, { who: '', say: 'A bit of branch snaps off in your hand, and it\'s butterscotch, and it\'s wonderful. It\'s also welded to your back teeth.', made: true }],
    sourtree: [{ do: (S) => { S.flags.tongue = 'sour'; } }, { who: '', say: 'You bite off a piece and it\'s SOUR. Your eyes screw shut, your jaw locks, and you can feel it right up in the top of your head.', made: true }],
    sweettree: [(S) => {
      const right = S.flags.tongue === 'sour'; S.flags.tongue = 'sweet';
      if (!right) return [{ who: '', say: 'You suck on a piece of this one, and it\'s sweet. That\'s all, just sweet. You can\'t help feeling you should have tasted something else first.', made: true }];
      if (S.flags.patchOpen) return [{ who: '', say: 'The sweet comes in right behind the sour, like somebody opening the door and saying come in, come in. The hedge is open already.', made: true }];
      if ((S.quests.pills || 0) < 3) return [{ who: '', say: 'Your mouth\'s still smarting from the sour when the sweet arrives, warm as a welcome. The hedge rustles, and a gap opens in it. Then it closes up again.', made: true }];
      S.flags.patchOpen = true;
      return [{ who: '', say: 'You\'re wincing from the sour when the sweet floods in after it, like somebody letting you in out of the cold, and pleased to see you.', fx: 'shimmer', made: true }, { who: '', say: 'There\'s a gap in the hedge, down on the right. It\'s always been there, you\'d swear to that. You\'d also swear it wasn\'t there a minute ago.' }];
    }],
    stump: [(S) => (S.flags.tansyKnows ? [{ who: '', say: 'The bag and the note have gone. Tansy has chalked right across the stump: NO MORE. I KNOW NOW. SHAME ON YOU.', made: true }] : [
      { who: '', say: 'The stump\'s been scrubbed as clean as a kitchen table, with a flat stone sitting on top. You lift it and find a bag, and count eleven silver.', made: true },
      { who: '', say: 'There\'s a note in with the money: TEN, PLEASE, FOR THE POORLY. Nobody\'s signed it. You tuck it all back under the stone, just as it was.', learn: ['pills'] },
    ])],
    patch: [(S, api) => {
      if (S.flags.patchPulled) return [{ who: '', say: 'The mushrooms are gone and the moss is all dug over. You kneel and press your ear to the ground, and a tiny voice, a long way down, is finishing a story.', made: true }];
      if (S.quests.pills !== 3) return [{ who: '', say: 'Little mushrooms, crusted in sugar, are growing in a ring. You could swear they were chatting until you walked up.', made: true }];
      return [
        { who: '', say: 'There\'s the patch. The mushrooms are growing in a ring in the deep moss, and the sugar on them sparkles like frost.', src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom' },
        { who: '', say: 'Not one of them is bigger than your thumb. They\'ve gone quiet, like a kitchen when you walk in on the gossip.', made: true },
        { look: { id: 'patch', label: 'Look over the mushroom patch', none: 'They\'re mushrooms. The silence drags on, and you start to feel it\'s your turn to say something.',
          tiers: [
            [5, 'Somebody\'s been picking here for years, and taking care over it. The stalks are cut, not pulled, and never two that grow side by side.'],
            [10, 'Only one person\'s been treading on this moss, and the footprints are small. They must be Tansy\'s. Whoever\'s been paying her has never once come to see the patch.'],
            [15, 'You tilt your head and catch another ring in the moss, very faint, outside this one, and a third outside that. They were here long before the candy trees.'],
          ] } },
        { menu: [
          { label: 'Taste a mushroom. (You\'ll lose the rest of the day)', if: (S2) => !S2.flags.tasted, then: [
            { do: (S2) => { S2.flags.tasted = true; } },
            { who: '', say: 'Sour, then sweet, like the trees. "There you are!" says nobody at all. "We nearly started without you."', fx: 'shimmer', src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom' },
            { do: (S2, api2) => api2.overnight() },
            { who: '', say: 'You wake next morning on the ground, with moss in your ear and a joke in your head. You don\'t get it yet, and you can\'t tell it till you do.', made: true },
          ] },
          { label: 'Pull them all up. (No more pills from here this year)', leave: true, then: [
            { do: (S2) => { S2.flags.patchPulled = true; } }, { who: '', say: 'It takes you an hour to pull them all up. They don\'t fight, and they don\'t make a sound, and you wish they would.' },
            { do: () => api.setQuest('pills', 4) }, { who: '', say: 'You bury them under the hedge and say a few words. It\'d be rude not to.' },
          ] },
          { label: 'Leave the mushrooms alone.', leave: true, then: [{ do: () => api.setQuest('pills', 4) }, { who: '', say: 'You leave them be and tiptoe off. You\'re nearly at the hedge when the whispering starts up again behind you.', made: true }] },
        ] },
        { survey: 'patch' },
      ];
    }],
    // Seaside
    rowboat: [(S, api) => {
      const q = S.quests.nets || 0;
      if (S.flags.netEnd) return [{ who: '', say: 'The rowing boat\'s been bailed out, and someone\'s tucked a cushion onto the seat.', made: true }];
      if (q < 2) return [{ who: '', say: 'A little rowing boat with two oars, one of them badly bent.', made: true }];
      if (q >= 3) return [{ who: '', say: 'You\'ve seen the whale, and she\'s seen you. There\'s nothing more you can do for her from a boat. Go and talk to Hesper.', made: true }];
      return [
        { check: { stat: 'con', dc: 6, label: 'Row out to the net', hurt: 'You\'ve got blisters across both palms.', planned: true },
          pass: [{ who: '', say: 'Forty strokes, and you bump up against the net. Who knew you could row?' }],
          fail: [{ who: '', say: 'You row in a circle. Then you row in another one. The whole quay calls out encouragement, which is worse, and on the third try you make it to the net.' }] },
        { who: '', say: 'You pull in the oars and lean over the side. The net hangs down through green water, then darker green, then black. Everything\'s gone very quiet.' },
        { who: '', say: 'Down in the black, an eye opens, as big as a dinner plate. There\'s no anger in it. It searches your face, and then it dims a little, as if it had hoped you\'d be somebody else.', fx: 'whale' },
        { who: '', say: 'It\'s a whale. She\'s as long as the street, and she\'s tangled up in nearly all of the net.', learn: ['nets'] },
        { look: { id: 'whale', label: 'Look over the whale', none: 'All you can take in is the size of her. You go on staring for quite a while.',
          tiers: [
            [5, 'The net\'s wound three times round her tail, and she\'s stopped pulling against it. She looks less trapped than tired out.'],
            [10, 'Out past the harbour wall, something small is swimming up and down, up and down. It turns at the same spot every time.'],
            [15, 'Every time the little one turns, the whale turns towards it, until the net stops her.'],
          ] } },
        { who: '', say: 'An old iron harpoon is stuck in her back. It\'s been there so long that she\'s healed around it. Through the rust, you can still read the name cut into the iron: BRACK.' },
        { do: () => api.reach('nets', 3) },
      ];
    }],
    beacon: [{ who: '', say: 'A warning light winks on top of its post to keep the boats away. The sign underneath says IF YOU CAN READ THIS YOU ARE TOO CLOSE.', made: true }],
    fishrack: [{ who: '', say: 'Rows of split fish, drying in the salt wind. Every one of them is facing the sea.', made: true }],
    bollard: [(S) => [{ who: '', say: S.flags.netEnd ? 'The rope\'s gone, and so\'s the whale, but the mooring post still leans out towards the water from the strain of holding her.' : 'The rope round this mooring post is as thick as your arm, and pulled so tight that it hums. You can feel it in your teeth.', made: true }]],
    sandbarrels: [{ who: '', say: 'Every barrel in the row is marked SAND. You lift a lid and lean in, and the sand shuffles aside so you can see better. It\'s sand all the way down.', src: 'Sessions/Session Four.md', learn: ['sand'] }],
    icecart: [{ who: '', say: 'The sign on the cart says ICES in big, cheerful letters. Underneath, smaller and in fresher paint, it says ALSO HOT WATER.', made: true }],
    deckchair: [{ who: '', say: 'You lower yourself into the deckchair, and it folds up round you like a clam. You stay there for a very long time, mostly because you can\'t get out.', made: true }],
    bathingcart: [{ who: '', say: 'A bathing hut on wheels. You change inside while they roll you down to the water, so the sea never sees anything it shouldn\'t.', made: true }],
    buffer: [(S) => [{ who: '', say: S.flags.netEnd ? 'The rope wore a deep groove in the buffer. The town\'s given it a fresh coat of paint, and whoever held the brush went carefully round the groove.' : 'The railway ends here, at a stout wooden buffer. There\'s a rope knotted round it that runs across the street, down the quay and into the sea, as tight as a fiddle string.', made: true }]],
    trolley: [(S) => (S.flags.wrenUp ? [{ who: '', say: 'Wren\'s trolley: a flat slab of stone floating above the track, with a pump handle at each end. It\'ll take you back to the City.', made: true },
      { menu: [{ label: 'Pump the handle. (Back to the City)', leave: true, then: [{ do: (S2, api) => byTrolley(api, () => api.ride('station', 9, 4, 0, 'You pump the handle right through the night and most of the next day. Somehow it\'s uphill in both directions.')) }] }, { label: 'Not yet.', leave: true }] }] : [{ who: '', say: 'A railway trolley with a handle at each end. The card tied to it says PROPERTY OF THE RAILWAY. TOUCH IT AND YOU WILL BE TOO.', made: true }])],
    seasidehome: [{ who: '', say: 'The train to the City, and the only one here with seats. Every one of them has sand on it already.', src: 'Sessions/Session Four.md' },
      { menu: [{ label: 'Ride the train back to the City. Your return ticket covers it.', leave: true, then: [{ do: (S, api) => morningTrain(api, (wait) => api.ride('station', 9, 4, 0, wait + 'It takes all day, and you mean to watch the scenery the whole way. You nod off with sand in your shoes and wake up at the Station.')) }] }, { label: 'Not yet.', leave: true }] }],
    westhome: [(S) => [{ who: '', say: 'This car\'s bound for the City and stuffed with cabbages, but there\'s a gap by the door just big enough for you.', made: true },
      { menu: [{ label: 'Squeeze in with the cabbages. (Back to the City)', leave: true, then: [{ do: (S2, api) => api.ride('station', 9, 9, 0, 'At the City end, the clerks weigh you in with the cabbages and enter you in the book under "Other".') }] }, { label: 'Not yet.', leave: true }] }]],
    northhome: [(S) => [{ who: '', say: 'Onions to the brim, all bound for the City. Whenever the car sways, the whole load creaks very softly.', made: true },
      { menu: [{ label: 'Climb up on top of the onions. (Back to the City)', leave: true, then: [{ do: (S2, api) => api.ride('station', 34, 9, 0, 'You ride into the City on top of a heap of onions, with tears pouring down your face, and don\'t see any of it.') }] }, { label: 'Not yet.', leave: true }] }]],
    deadletters: [(S, api) => (S.quests.petition === 2 && S.flags.northAsked && !api.has('oldletters') && !S.flags['pet:north'] ? [
      { who: '', say: 'Pigeonholes cover the wall from floor to ceiling, every one of them stuffed with letters that were never sent on. Somebody has filed them all, beautifully, with the edges straight. The one you want is in here somewhere.' },
      { check: { stat: 'int', dc: 8, label: 'Find a letter from twenty years ago', hurt: 'You get paper cuts. Dozens of them.', planned: true, pal: 'scrambles in and out of the pigeonholes, sneezing at the really old letters' },
        pass: [{ who: '', say: 'By line, then by stop, then by year! Once you\'ve spotted that, it takes you ten minutes to find it.' }],
        fail: [{ who: '', say: 'You leaf through every last letter by hand, and find the right one at dusk. Only then do you notice they\'re filed by line, then by stop, then by year.' }, { do: () => api.untilDark() }] },
      { who: '', say: 'The envelope\'s still sealed. It\'s addressed to the Township of HAMLET, from the FOURTH STOP, NORTH, and right across the front it\'s been stamped NO SUCH LINE.', fx: 'paper' },
      { who: '', say: 'Tucked in right behind it is another one, to the FOURTH STOP, NORTH, from HAMLET. It has the same stamp on it, and it\'s from the very same week.' },
      { who: '', say: 'Two villages wrote to each other, and both letters ended up in the same pigeonhole. They\'ve been leaning on each other for twenty years.' },
      { do: () => api.give('oldletters') }, { who: '', say: 'You slip both letters into your bag. Nobody stops you, because it\'s nobody\'s job.' },
    ] : [{ who: '', say: api.has('oldletters') || S.flags['pet:north'] ? 'One pigeonhole\'s empty now. The rest are still crammed with letters somebody wrote and nobody ever got.' : 'Hundreds of pigeonholes, floor to ceiling, and all of them bristling with letters that never got where they were going. You pull out a few. Each one\'s been stamped NO SUCH LINE.', made: true, learn: ['deadpost'] }]),
      (S, api) => (step(S, 'seal') === 1 && S.flags['clue:parcel'] ? sealFound(S, api) : null)],
    meetingbell: [(S) => [{ who: '', say: S.flags.foldIs ? 'The village handbell. Somebody\'s polished the inside, and hung it a bit higher, so that everybody can get their head in.' : 'The village handbell hangs on a post with two notches in it, one for dawn and one for breakfast. Both have been cut over and over, until they\'re knuckle-deep.', made: true },
      ...(!S.flags.foldIs ? [{ menu: [{ label: 'Look up inside it.', leave: true, then: [{ who: '', say: 'You get down on your knees and stick your head in the bell. It\'s dark, and it smells of pennies. There are letters all round the inside. You rub at them with your sleeve.' }, bellRead] }, { label: 'Leave it alone.', leave: true }] }] : [])]],
    scales: [{ who: '', say: 'You step up on the scale they use for weighing train cars. The needle doesn\'t budge. You weigh no tons.', made: true }],
    onionrack: [{ who: '', say: 'Strings of onions hang drying in the sun, nodding in the breeze. From down the road you took them for somebody\'s washing.', made: true }],
    postbox: [(S) => [{ who: '', say: S.flags.thorpeIs ? `The post box is down to bare iron, and very proud of itself. ${S.flags.thorpeIs === 'the' ? 'THE TALLYTHORPE' : 'TALLYTHORPE'} POST, it says.` : S.flags['pet:north'] ? 'The words ALL PLACES have been painted out. Now the post box says HAMLET, BY HAND.' : 'The post box says COLLECTED DAILY. ALL PLACES. It\'s had so many coats of paint that the slot\'s nearly sealed shut.', made: true },
      ...(!S.flags.thorpeIs ? [{ menu: [{ label: 'Scrape some of the paint off.', leave: true, then: boxScraped }, { label: 'Leave it alone.', leave: true }] }] : [])]],
    // the College
    bedcurtain: [{ who: '', say: 'The curtain\'s drawn all the way round this bed. Underneath it you can see a pair of flip-flops, set side by side with the toes pointing out, ready for whoever\'s asleep to step into.', src: 'NPC Sheets/Snarfa.md', learn: ['snarfa'] }, { menu: [
      { label: 'Go behind the curtain, quietly.', leave: true, then: [(S, api) => api.travel('bedside', 5, 6, 3)] },
      { label: 'Leave them in peace.', leave: true },
    ] }],
    snarfa: [(S, api) => {
      const day = Math.floor(S.clock / 24), first = !S.flags['met:snarfa']; S.flags['met:snarfa'] = true;
      return [
        first ? { who: '', say: 'This is Snarfa, who\'s been a student here for fifty years. He looks like a dog and he isn\'t one, and nobody\'s ever explained it. His golden fur is singed at every tip. He\'s fast asleep, and nobody can wake him.', src: 'NPC Sheets/Snarfa.md', learn: ['snarfa'] } : { who: '', say: 'Snarfa\'s still asleep. His ears are spread out on the pillow, and somebody\'s brushed them.', made: true },
        { who: '', say: 'Smoke hangs over the bed, though nothing\'s burning. It curls itself into a rune, holds it for about a breath, loses it, and starts again.', made: true },
        { menu: [
          { label: 'Sit with him for a while.', if: () => S.flags.satDay !== day, then: [{ who: '', say: 'You pull up the stool and tell Snarfa about your day. You skip the boring bits. Then you think he might like the boring bits, so you go back and tell him those as well. One of his ears twitches.', made: true }, { do: () => { S.flags.satDay = day; api.token('You sat with Snarfa for a while.'); } }] },
          { label: 'Read the card at the end of the bed.', then: [{ who: '', say: 'The card says: ASLEEP. STABLE. DOES NOT WAKE FOR SHOUTING, WATER OR FRYING BACON. WE HAVE TRIED BACON. T. ABOUL.', made: true }] },
          { label: 'Leave him to sleep.', leave: true },
        ] },
      ];
    }],
    deandoor: [{ who: 'Dartha', say: 'That\'s a door, sweetheart, and it\'s closed. Talk to me first!', made: true }],
    karmicdoor: [(S, api) => (S.quests.depart >= 2 ? [{ do: () => api.travel('karmic', 7, 8, 3) }] : [{ who: '', say: 'Karmic Restoration is locked. Through the keyhole you can make out a desk buried in papers, and a ledger lying open on it.', src: 'Lore/The College of Mages.md#places-inside' }])],
    karmicsign: [(S) => [S.flags.deptDone ? { who: '', say: `The new sign's up, fresh from the chisel: "${S.flags.deptSign}" The old card has been moved down and pinned underneath. THE NEW UNDERDEAN IS AWAY. PLEASE DON'T TIDY ANYTHING.`, made: true }
      : { who: '', say: 'KARMIC RESTORATION, says the door. Pinned below that is a fresh card, the ink still shiny: THE NEW UNDERDEAN IS AWAY. PLEASE DON\'T TIDY ANYTHING.', src: 'Lore/Places/Restoration.md' }]],
    olddesk: [
      { who: '', say: 'This was the last underdean\'s desk. His ledger\'s still open at the page he was writing, line after line in neat blue ink. The last one breaks off halfway across, in a splatter.', src: 'Lore/The College of Mages.md#places-inside' },
      { who: '', say: 'You leave it exactly as it is.', made: true },
    ],
    casefiles: [{ who: '', say: 'Eighteen case files, side by side on a shelf. Every one is stamped DECEASED. You read the stamps, and leave the files closed.', src: 'Lore/The College of Mages.md#places-inside' }],
    newdesk: [(S) => (S.flags.deptDone ? [{ who: '', say: 'The new desk has its lamp, its chair and a blotter without a spot of ink on it. All it needs now is somebody to sit there.', made: true }]
      : S.quests.depart !== 3 ? [{ who: '', say: `Procurement sent this desk, with a folded sheet of paper on top. The room still needs ${[!S.flags.deptChair && 'a chair', !S.flags.deptSign && 'a sign for the door'].filter(Boolean).join(' and ')}.`, made: true }]
      : [
        { who: '', say: 'That\'s everything the room needs. Now you\'ve only to decide which way the desk faces: the door, the old desk or the wall.', made: true },
        { menu: [
          { label: 'Face it towards the door.', leave: true, then: [{ who: '', say: 'You swing the desk round to the door. Anybody who comes in will get a hello straight away, instead of standing there coughing.' }] },
          { label: 'Face it towards the old desk.', leave: true, then: [{ who: '', say: 'You turn it until the two desks face each other. Whoever works here will have company.' }] },
          { label: 'Face it towards the wall.', leave: true, then: [{ who: '', say: 'You shove the desk round to the wall, where there\'s nothing to look at but work. Whoever gets it will want to thank you or throttle you.' }] },
        ] },
        { who: '', say: 'You tuck the chair in, stand the lamp on the desk and nip outside to hang the sign on the door. Then you walk in all over again, the way somebody will on their first day.' },
        { who: '', say: 'It isn\'t much, two desks and a lamp. But an hour ago this was a room where somebody had stopped work, and now somebody new could hang up their coat and start.', fx: 'coin' },
        { do: (S2, api) => { S2.flags.deptDone = true; api.take('deptchair'); api.take('deptsign'); api.take('deptlist'); api.setQuest('depart', 4); } },
      ])],
    greyshroom: [(S) => [
      { who: '', say: 'Well away from all the others, you find a ring of mushrooms, small and pale. You bend down for a sniff. No sugar, only rain.', made: true, learn: ['redlady'] },
      { menu: [
        { label: S.flags['met:redlady'] ? 'Eat one, and go back to the grey meadow.' : 'Eat one.', leave: true, then: [
          { who: '', say: 'It tastes like a damp cellar. You sit down to think about that. Then you lie down, because you\'ll think better lying down.' },
          { do: (S2, api) => api.travel('meadow', 10, 12, 3, 'All the pink drains away to grey.') },
        ] },
        { label: 'Leave them alone.', leave: true },
      ] },
    ]],
    lensdrawer: [
      { who: '', say: 'The drawer\'s labelled "REJECTS". Inside, four lenses are bedded down in velvet, each in its own little hollow, and one of them is marked NO. You could try them in the lens rig.', made: true, learn: ['lenses'] },
      (S) => (S.flags.lensDone && !S.flags.noLens ? [{ menu: [
        { label: 'Take the one marked NO.', leave: true, then: [{ who: '', say: 'You pocket it. It says NO, so nobody\'s going to miss it.' }, { do: (S2, api) => { S2.flags.noLens = true; api.give('nolens'); } }] },
        { label: 'Leave them alone.', leave: true },
      ] }] : []),
    ],
    lensrig: [(S, api) => [
      { who: '', say: S.flags.lensDone ? 'The lamp\'s still warm, and somebody\'s slotted in a different rune. You could have another go.' : 'A wooden rig, with a lamp at one end and slots for three lenses along it. Stand a rune in front of the lamp and the light throws it through all three, on to the wall.', src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', learn: ['lenses'] },
      { menu: [
        { label: 'Try the rejected lenses in it.', leave: true, then: [{ lens: (S2, a, won) => (!won ? [{ who: '', say: 'You give up for now, and tuck the lenses back into their velvet.', made: true }] : [
          { who: '', say: 'The rune swings the right way up on the wall and lights up. It\'s the rune for light, as tall as you are, and it floods the room until every corner is as bright as midday.', made: true, fx: 'shimmer' },
          { do: () => { S2.flags.runeLight = Math.max(S2.flags.runeLight || 0, S2.clock + 12); S2.flags.lensTry = (S2.flags.lensTry || 0) + 1; } },
          ...(S2.flags.lensDone ? [{ who: '', say: 'Some of the light clings to you again, same as last time. It\'ll be with you for half a day.' }] : [
            { who: '', say: 'You did that with rejects. There isn\'t a good lens among them, but what\'s wrong with one puts right what\'s wrong with the next.' },
            { who: '', say: 'When you step away, some of the light clings to you. It\'ll last half a day.' },
            { do: () => { S2.flags.lensDone = true; a.token('You made a rune out of rejected lenses.'); } },
          ]),
        ]) }] },
        { label: 'Leave it alone.', leave: true },
      ] },
    ]],
    medshelf: [{ who: '', say: 'The jars smell of mint and vinegar, and they\'re all labelled in the same careful hand. BRUISES. WORSE BRUISES. SAYS IT\'S JUST A BRUISE.', made: true }],
    furnace: [{ who: '', say: 'The furnace has been roaring day and night since the College made parts for the railway. Somebody\'s warming a pie on top of it.', made: true }],
    cauldron: [{ who: '', say: 'The cauldron\'s full of something thick and green. While you\'re peering in, it turns a very slightly different green, seeing as it has company.', made: true }],
    glassbox: [{ who: '', say: 'The creature in the glass case got stuck halfway through a transmutation. It sprouts the beginnings of wings, thinks better of it and starts on some legs, then goes back to the wings. It looks quite happy.', src: 'Lore/Places/Transmutation.md' }],
    darkroom: [{ who: '', say: 'A black curtain, with a handwritten card pinned to it: IT IS DARK IN HERE. IF YOU OPEN THIS IT WON\'T BE, AND IT WILL BE YOUR FAULT.', src: 'Lore/The College of Mages.md' }],
    crystals: [{ who: '', say: 'Empty soul crystals, heaped all the way up to the ceiling. As you come close, one of them glows, very faintly, somewhere near the middle. Then it fades.', src: 'Sessions/Side Session - Alistrassa and the light elemental.md' }],
    dragoncrate: [(S) => (S.quests.dragon === 1 && !S.flags['crate:lid'] ? [
      { who: '', say: 'You crouch in the straw round the bottom of the crate and squint between the slats. It\'s a big crate, and it\'s too dark in there to see a thing. Just the ordinary sort of dark.' },
      { who: '', say: 'The label\'s made out to Eustace, and it doesn\'t say who sent it. The lid\'s sealed with wax. You run a finger along the seal and it comes up grey with dust, but there isn\'t a crack in it.' },
      { who: '', say: 'Nobody\'s ever opened this crate.' }, crateSeen('lid'),
      { look: { id: 'dragoncrate', label: 'Listen at the slats', src: null, none: 'You hear a crate.', tiers: [[4, 'Something\'s breathing in there. You hold your breath to listen, and it stops.'], [8, 'You let your breath out. Inside the crate, a moment behind you, something else does too.']] } },
    ] : [{ who: '', say: S.quests.dragon > 3 ? 'The lid\'s still shut, and the wax isn\'t broken. On the floor outside, pulled up close to the slats, there\'s a small cushion.' : 'You peer between the slats into the dark. Not a rustle. If there\'s anything in there, it\'s been beautifully brought up.', made: true }])],
    bowl: [(S) => [
      { who: '', say: 'A saucer of water and a bit of shortbread, tucked in close to the crate on the side where Eustace won\'t spot them.', made: true },
      ...(S.quests.dragon === 1 && !S.flags['crate:bowl'] ? [{ who: '', say: 'The water\'s fresh. When you lift the saucer there\'s a ring worn into the floor underneath, from being set down in the same place every night for a very long time.' }, crateSeen('bowl')] : []),
    ]],
    crater: [
      { who: '', say: 'The road stops dead at a great hole and picks up again on the far side. A burnt wooden beam lies at the bottom. Nobody\'s saying who blew it up.', src: 'Lore/The College of Mages.md', mark: ['castle'] },
      { who: '', say: 'Somebody\'s carried a chair out here and set it at the edge, facing the hole. It\'s empty.', made: true },
    ],
    bobsbones: [
      { who: '', say: 'A pair of legs, standing up, in what is left of a robe. From the waist up it is only bones. It has very good posture.', src: 'Lore/The College of Mages.md' },
      { who: '', say: 'There is a flower in the ribs. It is fresh.', made: true, learn: ['party'] },
    ],
    floatstone: [{ who: '', say: 'This is how the College gets upstairs: a flat stone, hovering a few inches off the carpet. You rest a foot on it and it wobbles, like a horse making up its mind about you.', src: 'Lore/The College of Mages.md' }],
    shelves: [(S) => (S.flags.shelvesRead ? [{ who: '', say: 'You reach for the shelf again, and a whole row of books shuffles back against the wall.', made: true }] : [
      { do: () => { S.flags.shelvesRead = true; } },
      { who: '', say: 'You grab for a book. You\'d swear it didn\'t move, but your fingers close on the air beside it.', made: true },
      { who: '', say: 'There\'s no browsing in here. If you want a book, you ask Ottoline at the desk.', src: 'Lore/The College of Mages.md#how-the-college-works' },
    ])],
    hookwall: [{ who: '', say: 'Chits hang over chits on this wall, layered as thick as your hand is wide. The oldest have gone the colour of tea, and every one of them is still being obeyed.', made: true, learn: ['chits'] }],
    onetube: [{ who: '', say: 'The glass tube drops through the floor to the tube room. You post your chits in at a brass hatch in the side, which has a spring like a rat trap and a bit of somebody\'s bandage caught in it.', made: true, fx: 'tube' }],
    sedgepile: [{ who: '', say: 'Sedge has split one enormous heap of library books into two, so it won\'t look like so many. They\'ve slumped back together in the middle.', made: true }],
    oddcrate: [{ who: '', say: 'The green crate with the question mark on it is humming to itself. You lean in close, and it changes key.', made: true }],
    fern: [{ who: '', say: 'You put your ear to the fern. "Damp," it says.', made: true }],
    cliphedge: [{ who: '', say: 'The top of this hedge is dead level. Hob Nettle ran a string along it, trimmed to the string, stood back, tutted, and did it all again with a longer string.', made: true }],
    lampladder: [{ who: '', say: 'A lamplighter\'s ladder, black with soot. Somebody has carved P AND B into the side. Somebody else has carved B AND P just above it.', made: true }],
    snowman: [{ who: '', say: 'It\'s a snowman, with a scarf that\'s better than yours.', made: true }],
    drumfire: [{ who: '', say: 'The fire\'s roaring, and two pairs of socks are steaming on a string above it. Ask whose they are and the whole room takes a sudden interest in its beer.', made: true }],
    leanshelf: [{ who: '', say: 'A crooked glass bowl sits on a crooked shelf. Between the two of them, they\'ve come out dead level.', src: 'NPC Sheets/Snarfa.md' }],
    buckets: [{ who: '', say: 'Two buckets catch the drips from the roof, plink, plonk. The floor used to do that job.', made: true }],
    mapposter: [{ who: '', say: 'A copy of your own map of the Red Line, pasted up on the wall. Somebody\'s written HELLO on it.', made: true }],
    gunstand: [{ who: '', say: 'The umbrella stand by the door holds two umbrellas and a Tommy gun. It\'s Feast Week, so the gun has to stay in there, but Ziggy\'s given it a polish anyway.', made: true }],
    fogbell: [{ who: '', say: 'The big brass bell that guides the boats home in fog. Little Dob\'s in charge of ringing it, and the rope\'s been tied up short so that nobody ends up in the harbour.', made: true }],
    wrentrolley: [{ who: '', say: 'Wren\'s trolley, which is going back to the City when Wren does.', made: true }],
    // Halfway's seat. A minute among the mushrooms does you good, once a day.
    sitstone: [(S, api) => [{ who: '', say: `${S.flags['clue:told'] ? 'Halfway\'s stone' : 'A flat stone at just the right height'}, with the middle polished smooth by years and years of the same bottom.${S.flags['clue:told'] ? '' : ' There are toast crumbs on it, and they\'re fresh.'}`, made: true }, { do: () => api.clue('crumbs') },
      { menu: [{ label: 'Sit down for a minute.', leave: true, then: [{ who: '', say: 'You breathe out, slowly, and the blue light comes up all round you.', fx: 'shimmer' }, () => { const day = Math.floor(S.clock / 24); if (S.flags.satDay === day || !S.health) return [{ who: '', say: 'You sit there until your feet have stopped aching.' }]; S.flags.satDay = day; api.heal(1); return [{ who: '', say: 'You sit there until your feet have stopped aching, and by then most of the rest of you has as well. You gain a level of Health.' }]; }] }, { label: 'Leave it.', leave: true }] }]],
    granschair: [(S) => [{ who: '', say: S.flags.whoClimbs === 'up' ? 'Osk\'s gran\'s kitchen chair, with the good cloth on it. Nobody\'s sitting in it, and nobody else had better.' : 'Osk\'s gran\'s kitchen chair, with the good cloth on it. Halfway\'s put a label on the back. CHAIR, it says. THEIRS. On the other side it says OURS.', made: true }]],
    gueststone: [{ who: '', say: 'A low stone, set into the edge of the street beside the Don\'s front door. It\'s just the right height to sit on while you take your shoes off.', made: true }, () => inscription('oldest')],
    secondchair: [{ who: '', say: 'A wooden chair for visitors. The tag says CHAIR, SECOND, and underneath that it says which drain it came down.', made: true }],
    complaints: [{ who: '', say: 'COMPLAINTS, says the bucket. It\'s crammed to the brim with letters, and every last one is still sealed.', made: true }],
    pointslever: [{ who: '', say: 'These are the points: haul on the lever, and the rails slide over and send the next car down the other track. Years of hands have polished the handle. You want to pull it so badly that you have to stuff your fists in your pockets.', made: true }],
    chaincar: [{ who: '', say: 'This open stone car is chained to the ground at both ends, and the chains are groaning, tight as fiddle strings. They\'re all that\'s stopping it from floating off into the sky.', made: true }],
    snowtortoise: [{ who: '', say: 'Tuck\'s built a tortoise out of snow, and taken the time to give it a kind face.', made: true }],
    warshelf: [{ who: '', say: 'The shelf marked THE WAR is beautifully made, and there\'s nothing on it.', made: true }],
    ropeheap: [{ who: '', say: 'Rope, heaped as high as your chest. It\'s every last coil the railway owns, and Wren\'s been told to get the lot to Seaside single-handed.', made: true }],
    councilslot: [{ who: '', say: 'There\'s a brass slot in the ticket office wall, marked THE COUNCIL. Anything you post in here goes all the way up to the Castle.', made: true }],
    stationtrolley: [(S) => (S.flags.wrenUp && !S.flags.netEnd ? [{ who: '', say: 'Wren\'s trolley is hovering over the track where you left it, a flat slab of stone with a pump handle at either end. It\'ll take you back to Seaside.', made: true },
      { menu: [{ label: 'Pump the handle. (Back to Seaside)', leave: true, then: [{ do: (S2, api) => byTrolley(api, () => api.ride('seaside', 24, 20, 3, 'You pump your way to Seaside, all night and most of the next day. It\'s a lot lighter without all that rope on the back.')) }] }, { label: 'Not yet.', leave: true }] }]
      : [{ who: '', say: S.flags.netEnd && S.flags.wrenUp ? 'Wren\'s trolley, back from the sea, with sand still all over it.' : 'A flat slab of stone hovers over the track, with a pump handle at each end. The card on it says: PROPERTY OF THE RAILWAY. SO ARE YOU, IF YOU TOUCH IT.', made: true }])],
    westhalf: [{ who: '', say: 'Wat\'s got this car half full of cabbages, and he\'s already bending for the next one.', made: true }],
    bellpost: [{ who: '', say: 'The handbell hangs on this hook in the daytime. Come nightfall, Gammer Thrupp carries it indoors with her, so nobody can move it.', made: true }],
    tubes: [{ who: '', say: 'Glass pipes run from floor to ceiling, banded in brass and warm as a teapot when you lay your hand on one. Something rattles, there\'s a whoosh under your palm, and a chit has shot past before you can turn your head.', fx: 'tube', src: 'Lore/The College of Mages.md#how-the-college-works' }],
    chitbasket: [{ who: '', say: 'You rummage through the chits. "One inkpot." "One book, short." "One book, shorter than that." "One apology, to D., in person if possible."', made: true, learn: ['chits'] }],
    // Abjuration, and its library
    velvetcouch: [{ who: '', say: 'This red velvet couch is so comfortable that there\'s a waiting list to sit on it. The list is kept on the couch, and so is a blanket.', src: 'Sessions/Session Six.md' }],
    runecouch: [{ who: '', say: 'Somebody carved this couch out of a single block of stone and cut runes along its back. You sit, and sink in as if it were a feather bed. You jab it with your thumb: solid stone. You sit down again, and sink.', made: true }],
    hearth: [{ who: '', say: 'A great roaring fire, with a rune on each side of the hearth. Sparks leap out and die between them. The heat rolls on through and toasts your shins.', made: true }],
    seminar: [{ who: '', say: 'WHAT IS A WARD FOR? asks the seminar board. "Keeping things out," somebody\'s chalked underneath. "Keeping things IN," somebody else has put. They\'ve argued it off the bottom of the board and down the wall, in tinier and tinier writing, as far as the skirting board.', made: true }],
    clerksdesk: [{ who: '', say: 'This is the clerk\'s desk, and the clerk is Snarfa, who\'s over in the Restoration clinic. A card propped against the inkwell says BACK SOON. Somebody\'s put a flower next to it.', learn: ['snarfa'], src: 'Lore/The College of Mages.md' }],
    mopbucket: [{ who: '', say: 'You squeeze the mop and feel round the bucket. Both are bone dry.', made: true }],
    landinglamp: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.landingLit) return [{ who: '', say: 'The lamp shines a soft blue-white. You hold your palm right up to the glass, and it\'s as cool as a window.', made: true }];
      if (q !== 3) return [{ who: '', say: 'Where you\'d expect a flame, this lamp has a rune cut into the glass. It\'s dark. You give it a tap with your fingernail, and it stays dark.', made: true }];
      return [{ who: '', say: 'You know this rune. It\'s the one Penny taught you, so you open the ink and get ready to draw it.', made: true }, { rune: { id: 'light', dc: 4, label: 'Light the lamp on the landing', hurt: 'The ink spits, and burns your finger.', once: 'landing' }, away: [],
        pass: [{ do: () => { S.flags.landingLit = true; } }, { who: '', say: 'The ink shimmers, and without a sound the lamp lights up.', fx: 'shimmer' },
          { who: '', say: 'Blue-white light spills across the landing, over the boards and up the walls, as far as the next doorway, and there it stops, as if somebody had shut a door on it. The room beyond is still pitch black.' },
          { who: '', say: 'On the floor of that doorway, from one side to the other, runs a line of salt.', src: 'Sessions/Session Eight.md' }, { do: () => api.setQuest('damp', 4) }],
        fail: [{ who: '', say: 'The rune flickers, gutters and dies. The ink wipes off easily enough, so you can have another go.' }] }];
    }],
    saltline: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.warded) return [{ who: '', say: { harm: 'The little blue runes of your ward run across the doorway, keeping out anybody who means harm. You walked straight through them, which is nice to know about yourself.', damp: 'Your ward glows across the doorway in little blue runes, keeping out the damp, and it\'s very good at it. This is the driest room in the College now. When you open a book, it crackles.', noise: 'The small blue runes of your ward glow along the doorway, keeping out the noise. You lean over them and say hello, and your mouth moves, but nothing comes out until you\'ve taken a step back.' }[S.flags.wardFor], made: true }];
      if (S.flags.saltGone) return q !== 9 ? [{ who: '', say: 'This is where the salt was. It\'s left a stripe across the doorway, the cleanest bit of floorboard in the library.', made: true }] : [
        { who: '', say: 'You kneel in the doorway and open the ink. What do you want the ward to keep out?', made: true },
        { menu: [['harm', 'Anybody who means harm.'], ['damp', 'Damp.'], ['noise', 'Noise. (It\'s a library)']].map(([id, label]) => ({ label, leave: true, then: [{ rune: { id: 'ward', dc: 5, label: 'Ward the library door', hurt: 'The ward kicks back, and knocks you into the doorpost.', once: 'warddoor' }, away: [],
          pass: [{ do: () => { S.flags.warded = true; S.flags.wardFor = id; } }, { who: '', say: 'You bring the line round to meet itself, and it closes. One rune becomes two, then four, then a whole row of little ones hurrying across the doorway from wall to wall. They shimmer, and settle.', fx: 'sigil' },
            { who: '', say: 'Nothing in the room has changed. But your shoulders have been up round your ears ever since you climbed the stairs, and you only notice now, as they drop.' }, { do: () => api.setQuest('damp', 10) }],
          fail: [{ who: '', say: 'The end of the line sails straight past the beginning, and a ward\'s no use unless it closes. You\'ve drawn a snail. You wipe it off, ready to try again.' }] }] })).concat([{ label: 'Leave it for now.', leave: true }]) }];
      if (q === 5) return [{ who: '', say: 'You find the break in the salt, crouch over it and get your pen ready.', made: true }, { rune: { id: 'mend', dc: 5, label: 'Mend the line of salt', hurt: 'You kneel on the salt. It finds a graze you\'d forgotten about.', once: 'salt' }, away: [],
        pass: [{ who: '', say: 'You draw the stitch across the gap. The salt on either side starts to creep, grain by grain, until the two ends touch and the line\'s whole again.', fx: 'shimmer' },
          { who: '', say: 'You pinch one end, and the whole line of salt peels off the floor in one piece, like a thread pulled from a hem. You wind it round your fingers and pocket it. The doorway\'s clear.' },
          { do: () => { S.flags.saltGone = true; api.give('saltthread'); api.setQuest('damp', 6); } }, { who: '', say: 'The light from the landing slips past you into the far room, all the way to the lamp in there.' }],
        fail: [{ who: '', say: 'The grains shuffle about, and the gap turns up a few inches further along. You wipe off the ink and let the salt settle before you try again.' }] }];
      if (!S.flags.landingLit && !api.sees() && !api.runeLit()) return [{ who: '', say: 'Something gritty crunches underfoot, all the way across the doorway. It\'s too dark to see what it is.', made: true }];
      return [{ who: '', say: 'Salt, right across the doorway, poured by somebody in a hurry. It\'s thick here, thin there, and there\'s a gap where the floor\'s been scorched. You try to sweep it aside with your foot, and not one grain budges.', src: 'Sessions/Session Eight.md' },
        ...(q === 4 ? [{ who: '', say: 'Go and ask Penny about the salt, back down the stairs at the writing desk.' }] : [])];
    }],
    farlamp: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.stacksLit) return [{ who: '', say: 'It\'s lit. All the lamps in this room make up one long sentence, and you wrote the first word.', made: true }];
      if (q < 6) return [{ who: '', say: S.flags['rune:light'] ? 'You draw the light rune, and it glimmers once and dies. It needs a bit of light to start from, and the salt in the doorway\'s keeping out everything from the landing. You\'ll have to deal with the salt first.' : 'Here\'s another lamp with a rune cut into the glass, and this one\'s out too.', made: true }];
      return [{ who: '', say: 'The salt\'s gone, and there\'s light from the landing for the rune to catch. You open the ink.', made: true }, { rune: { id: 'light', dc: 4, label: 'Light the library', hurt: 'The rune goes off in your eyes.', once: 'stacks' }, away: [],
        pass: [{ do: () => { S.flags.stacksLit = true; } }, { who: '', say: 'The lamp lights, and lights the one beside it, and that lights the next, away down the room until every one of them\'s shining. All along the shelves, startled books scuttle back from the edge.', fx: 'shimmer' },
          { who: '', say: 'Something\'s smashed up through the floorboards in the middle of the room, and it\'s bigger than you are. It\'s a mushroom.', src: 'Sessions/Session Eight.md' }, { do: () => api.setQuest('damp', 7) }],
        fail: [{ who: '', say: 'The lamp flickers and goes out. Behind you, a book sighs. You wipe off the ink, ready for another go.' }] }];
    }],
    floorshroom: [(S, api) => {
      const q = S.quests.damp || 0;
      if (S.flags.shroomStay) return [{ who: '', say: 'The floorboards fit snugly round the mushroom, and it hasn\'t grown an inch since. Somebody\'s been reading under it: there\'s a cushion, and a book left open on its face.', made: true }];
      const mendFloor = (end) => ({ rune: { id: 'mend', dc: 5, label: 'Mend the library floor', hurt: 'A floorboard snaps shut on your toes.', once: 'floor' }, away: [],
        pass: [{ do: () => { S.flags[end] = true; } }, { who: '', say: end === 'shroomStay' ? 'You draw the stitch, and the boards creak and close up round the mushroom, as snug as a collar. It stops growing. You\'d swear you hear it breathe out.' : 'You draw the stitch over the hole. The boards creak, and stretch, and reach across to each other, and once they\'ve closed you can\'t find where the hole was.', fx: 'shimmer' }, { do: () => api.setQuest('damp', 8) }],
        fail: [{ who: '', say: 'Two boards join up that have never belonged together. You wipe off the ink, they spring apart, and you can try again.' }] });
      if (S.flags.shroomOut) return [{ who: '', say: 'The mushroom\'s left a great ragged hole in the floor. Time to draw the mending rune.', made: true }, mendFloor('shroomGone')];
      if (q !== 7) return [{ who: '', say: api.sees() || api.runeLit() ? 'An enormous mushroom has come up through the floorboards, right in the middle of the room. You\'ll want the library properly lit before you do anything about it.' : 'There\'s something in the middle of the room. It\'s soft, and it\'s about as big as a cow, and you can\'t see what it is. You decide to stop stroking it.', made: true }];
      return [{ who: '', say: 'The mushroom\'s pale, and taller than you, with split floorboards all round the bottom. It looks as if somebody made it grow, very fast. And it hasn\'t finished: as you watch, another board creaks. You\'ll have to do something.', made: true }, { menu: [
        { label: 'Keep it. (Mend the floor round it, so that it stops growing)', leave: true, then: [mendFloor('shroomStay')] },
        { label: 'Pull it up. (Then mend the hole in the floor)', leave: true, then: [{ check: { stat: 'con', dc: 6, label: 'Pull up the mushroom', hurt: 'You sneeze so hard that you hurt your ribs.', planned: true, pal: 'nibbles round the bottom to loosen it', once: 'shroom' },
          pass: [{ do: () => { S.flags.shroomOut = true; } }, { who: '', say: 'You wrap both arms round the mushroom and heave. It comes up with a noise like a boot coming out of mud, and you sit down hard with the whole thing in your lap.', fx: 'thunk' }, { who: '', say: 'Two of the books come and carry it off. You don\'t ask. That leaves a hole in the floor to mend.' }, mendFloor('shroomGone')],
          fail: [{ who: '', say: 'You pull, and the mushroom pulls back. Then it puffs a cloud of something in your face. It smells of autumn, and you sneeze eleven times.' }] }] },
        { label: 'Leave it for now.', leave: true },
      ] }];
    }],
    stackshelf: [(S, api) => [{ who: '', say: S.flags.stacksLit ? 'It\'s nearly all theory, and most of that\'s about wards. There\'s a gap where one book\'s been taken, and a card standing in it: \'Aspectual Harmonics\', and under that, \'OUT\'.' : api.sees() || api.runeLit() ? 'The books have squashed themselves up against the back of the shelf, and they\'re trembling. You get the feeling they\'d like the lights back on.' : 'You run your hand along the shelf, in the dark. Some of the books run away from it.', made: true }]],
    acornshelf: [(S, api) => [{ who: '', say: S.flags.stacksLit || api.sees() || api.runeLit() ? 'Tucked between two enormous books is an acorn. Somebody left it there so long ago that the library\'s given it a card of its own, and filed it under \'A\'.' : 'Your fingers walk along the spines, book, book, book, and then something small and round and hard. That\'s not a book.', made: true }]],
    teapot: [(S) => [{ who: '', say: S.quests.pot > 3 ? 'Somebody\'s knitted the new teapot a cosy, and they\'ve given it ears.' : 'The blue and white teapot\'s been scrubbed until it squeaks. The label on the handle says NEW POT, and somebody\'s gone over the letters several times.', made: true, learn: ['tea'] }]],
    shortbread: [(S) => [{ who: '', say: S.flags.hadShortbread ? 'You\'ve had your piece. You have another.' : 'Warm shortbread, enough for two hundred, and not a piece gone. You\'re the first one to come for any.', made: true }, { do: () => { S.flags.hadShortbread = true; } }]],
    sinkcard: [(S) => [
      { who: '', say: 'There\'s a card over the sink, curled by the steam: "WASH ALL POTS AT ONCE. NO EXCEPTIONS. By order, Groundskeeping." It\'s signed "E. Crome".', made: true },
      ...(onPot(S, 'card') ? [{ who: '', say: 'So Alby washed that pot because Mr Crome told him to, in writing, and signed it. And it\'s Mr Crome who\'s going round looking for somebody to blame.' }, potFound('card')] : []),
    ]],
    portersbook: [(S) => [
      { who: '', say: 'Every porter signs the book on the way out: name, time and where they\'re off to.', made: true },
      ...(onPot(S, 'book') ? [
        { who: '', say: 'You leaf back to the morning of the poisoning. Half past seven, A. Pottle, the quad, sweeping. Nine o\'clock, A. Pottle, mess hall, pots. The ink matches the lines above and below, so nobody\'s squeezed it in later.' },
        { who: '', say: 'So Alby wasn\'t in the mess hall at eight, when the tea was poisoned. The book doesn\'t say who was.' }, potFound('book'),
      ] : [{ who: '', say: 'There\'s only one name on today\'s page, A. Pottle. That\'s Alby.' }]),
    ]],
    // the Red Line
    door: [(S, api) => {
      const id = api.door(), left = S.items.parcel || 0;
      if (id === 'missed') {
        const eat = [{ do: () => { api.take('parcel'); S.flags['fed:missed'] = true; } }];
        if (S.flags['fed:missed']) return [{ who: '', say: 'Through the boards you can hear a frying pan spitting, and somebody humming along to it.' }];
        if (S.flags.missedTold && left) return [
          { who: '', say: 'You hold out the parcel and say it\'s from Bill, and that he\'s sorry. He\'d asked you not to tell them that last bit.' },
          { who: 'Behind the boards', say: 'Sorry? Bill said sorry? He never!' },
          { who: 'Behind the boards', say: 'You tell him we only boarded the window up because glass costs the earth. We\'re still here.' }, ...eat,
          { if: (S2) => S2.quests.doors >= 3, then: [{ do: () => api.shift('families', 1, 'You took a parcel to the house Bill had missed.') }] },
        ];
        return [
          { do: () => { S.flags.missedMet = true; } },
          { who: 'Behind the boards', say: left ? 'Is that the meat? No. No, it\'ll be for next door, love. It was next door last time.' : 'If it\'s about the meat, you want next door. It\'s always next door.' },
          { if: () => left > 0, then: [{ menu: [
            { label: 'Give them this parcel. (You\'ll be one short)', leave: true, then: [...eat, { who: 'Behind the boards', say: 'Are you sure? You\'ll be one short.' }, { who: '', say: 'The gap between the boards is tight, and you work the parcel through a corner at a time.' }] },
            { label: 'I\'ll tell Bill about you.', leave: true, then: [{ who: 'Behind the boards', say: 'Oh, don\'t make a fuss. He\'d only bring a whole pig.' }] },
          ] }] },
        ];
      }
      if (S.flags['fed:' + id]) return [{ who: '', say: 'A wonderful smell is wafting out from under this door.' }];
      if (S.quests.doors !== 2) return [{ who: '', say: 'Somebody lives here, but you\'ve no reason to knock.' }];
      if (!left) return [{ who: '', say: 'You\'ve run out of parcels. Bill might have one more, if you go back and ask him.' }];
      return [...doors[id], { do: () => { api.take('parcel'); S.flags['fed:' + id] = true; } },
        { if: (S2) => fed(S2) === 5, then: [{ who: '', say: 'That\'s all five doors fed. Go back and tell Bill.' }] }];
    }],
    lookout: [{ who: '', say: 'Blink\'s backside has polished this crate to a shine. Sit on it and you can see the whole street, both ways, and nobody at either end can see you.', made: true }, { survey: 'lookout' }],
    kitchens: [{ who: '', say: 'You peer behind the stacked crates and find a door. Warm air curls out from under it, and after all that sawdust and sausage you smell hot sugar. Somebody in there always wanted to be a confectioner.', src: 'Lore/Factions.md#the-butcher' }, { survey: 'kitchens' }],
    press: [{ who: '', say: 'The press is still warm, and the last sheet leaves ink on your thumb. It\'s a recipe for soup, though the paragraph between the onions and the stock doesn\'t mention soup at all.', fx: 'press', made: true }],
    cat: [{ who: '', say: 'The Don\'s cat is toasty from the fire and smells faintly of his cigars. It lets you scratch behind one ear for a while, then turns its head and presents you with the other.', src: 'NPC Sheets/Don Aldo Zuccaro.md', fx: 'purr' }],
    mug: [{ who: '', say: 'The mug on this crate says B. GROUNDSHAKER. It\'s been washed, and there isn\'t a speck of dust on it, but nobody\'s drinking out of it.', made: true, learn: ['bartholomew'] }],
    track: [{ who: '', say: 'Runes are cut into the rail, a hand\'s width apart, and if you crouch you can see more on the bellies of the cars. The two lots shove each other away, and that\'s what keeps the cars floating. You can feel the rail humming up through your boots.', src: 'Lore/New Squishnesta.md#the-trains', fx: 'sigil' }],
    cartable: [(S) => (S.flags.tableBare ? [{ who: '', say: 'With the cloth off, Bramblebeard\'s table is a plain old cargo car again, covered in sticky rings from the mugs. It\'s yours now. Phineas is ready to take it down to the river and mend the bridge with it.', made: true }] : [
      { who: '', say: 'Bramblebeard\'s laid a checked tablecloth over a cargo car and set out four mugs for company. The honey drink in the big jar catches the back of your throat from ten paces off. Somebody\'s taken a bite out of one of the mugs.', made: true },
      ...(S.quests.bridge === 1 ? [{ who: '', say: 'This is the car Phineas is missing, and it\'s long enough to reach across the gap in the bridge. You pace along it, heel to toe, counting under your breath. Bramblebeard watches you do it, and slides his mug a bit closer to his chest.', made: true }] : []),
    ])],
    cargocar: [{ who: '', say: 'An open stone basin as big as a cottage, hovering just off the ground. You give it a pat, and it leans into your hand, like a cow that wants its neck scratched.', src: 'Lore/New Squishnesta.md#the-trains', fx: 'sigil' }],
    tallfence: [{ who: '', say: 'Ten foot of rickety planks. You lean on just one, and the creak runs all the way round the yard and back.', src: 'Lore/Places/The Red Line Depot.md', fx: 'creak' }],
    feast: [
      { if: (S) => !S.flags.sawFeast, then: [
        { who: '', say: 'A long table runs right down the middle of the road. A woman hands you a plate, takes one look at it, snatches it back, and returns it with twice as much on.', src: 'Lore/Factions.md#feast-week', made: true, learn: ['feast'] },
        { who: '', say: 'Two people who plainly can\'t stand each other are passing the salt back and forth.', src: 'Lore/Factions.md#feast-week' },
        { do: (S) => { S.flags.sawFeast = true; } },
      ], else: [{ who: '', say: 'The long table\'s still going, all down the middle of the road. Somebody shuffles along the bench and pats the space for you.', made: true }] },
      { menu: [{ label: 'Sit down. (Alone, or with other players)', leave: true, then: [() => [tableGame]] }, { label: 'Not just now.', leave: true }] },
    ],
    sugar: [{ who: '', say: 'These sweets were swept into a heap and forgotten. The rain\'s got in and turned them into one big sticky lump, and the wasp stuck in the side of it has given up struggling.', src: 'Lore/Places/The Red Line.md' }],
    well: [
      { who: '', say: 'The old stone rim is worn smooth from people leaning on it to chat. In one spot it dips, where the same person has sat down day after day. Nobody\'s sitting there now.', src: 'Sessions/Session Four.md' },
      () => inscription('well'),
      (S, api) => (S.flags['read:well'] && !S.flags.tinFound ? [{ who: '', say: 'You lean in and wriggle the third stone loose. There\'s a biscuit tin behind it, with FOR DOWNSTAIRS written on the lid.', made: true, fx: 'take' }, { do: () => { S.flags.tinFound = true; api.give('tin'); if (!S.quests.letters) api.setQuest('letters', 1); api.setQuest('letters', 2); } }] : []),
      { look: { id: 'well', label: 'Look down the Well', none: 'It is dark, and it is a well.',
        tiers: [
          [5, 'You drop a pebble in and never hear it hit the bottom.'],
          [10, 'You\'re still leaning over, listening for it, when you hear a pebble land right beside you.'],
          [15, 'There are stars at the bottom. You look up. It is not the same sky.'],
        ] } },
    ],
    // the party's camp
    campfire: [
      { who: '', say: 'The fire\'s been built properly, to last the night. One of the party shuffles along to make room for you.', fx: 'crackle', made: true },
      { menu: [
        { label: 'Sleep here.', leave: true, then: [
          { do: (S, api) => { api.rest(); return api.travel('lake', 33, 12, 2, 'You sleep warm, and you wake up healed. In the morning you set off along the road, and when you look back the smoke\'s still rising from the fire.'); } },
        ] },
        { label: 'Just sit a while.', leave: true, then: [{ who: '', say: 'The fire crackles. The stars are very bright.', src: 'Sessions/Session Eleven.md' }] },
      ] },
    ],
    tents: [{ who: '', say: 'That\'s somebody\'s tent. You leave it be.', made: true }],
    packs: [
      { who: '', say: 'Rope, salt, a great deal of goose meat, and a parachute.', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'Two people sewed this parachute. One does big hopeful stitches, and the other\'s been back over every one of them.', src: 'Sessions/Session Eleven.md' },
    ],
    squirrels: [{ who: '', say: 'Five squirrels, asleep in a heap. One of them is bald.', src: 'Player Sheets/Lark Myca Roux.md' }],
    horse: [{ who: '', say: 'The horse crops the grass and keeps one ear on the goose.', fx: 'whicker', made: true }],
    horsescar: [
      { who: '', say: 'This horse has a scar all along its belly. Bend down and you can see it\'s made of words.', fx: 'whicker', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'The horse is very much alive, and it isn\'t giving anybody a ride.', src: 'Sessions/Session Eleven.md' },
    ],
    goosefriend: [{ who: '', say: 'Twelve foot of goose, more or less, with her head half tucked under one wing. The bit of bill that\'s sticking out has teeth in it.', fx: 'goosesnore', src: 'NPC Sheets/Untitled Goose Friend.md' }],
    rick: [(S, api) => {
      if (S.flags.gooseGone) return [{ who: '', say: 'There\'s a hollow the size of a cart in the top of the hayrick, still warm from the goose.' }];
      const q = S.quests.goose || 0;
      const see = { who: '', say: 'A giant goose is sitting on the farmer\'s hayrick, half as tall again as his front door. One of its pupils is much bigger than the other.', fx: 'honk', src: 'NPC Sheets/Untitled Goose Friend.md' };
      if (q < 2) return [see, { who: '', say: 'The farmer over there is bursting to tell somebody about this goose.' }];
      return [see, { menu: [
        { label: 'Show the goose its egg. (Charisma)', if: () => api.has('egg'), leave: true, then: [
          { check: { stat: 'cha', dc: 5, label: 'Show the goose its egg', hurt: 'The goose nips your ear while it\'s thinking.', planned: true },
            pass: gooseHome('The goose peers at the egg, then at the hay, then at the egg. It climbs down like a duchess leaving a carriage and falls in behind you.'),
            fail: [{ who: '', say: 'The goose compares the egg with the hayrick. The hayrick\'s bigger. It stays where it is.' }] },
        ] },
        { label: 'Lay a trail of squash. (Intelligence)', if: () => api.has('squash'), leave: true, then: [
          // A beast has Intelligence d4: "a lure, trap or false trail works" (Stat Blocks, Beast).
          { check: { stat: 'int', dc: 5, label: 'Lead a goose with squash', hurt: 'The goose takes the squash, and some skin off your knuckles.', planned: true },
            pass: [{ do: () => api.take('squash') }].concat(gooseHome('You drop a squash every ten paces along the road east to the lake. The goose finds the first one by luck, and the rest on purpose.')),
            fail: [{ who: '', say: 'You drop the first squash too close. The goose leans over, gobbles it up and stays on the hay.' }] },
        ] },
        { label: 'Talk to the goose. (Charisma)', leave: true, then: [
          // "They can be talked to and tamed one at a time" (Untitled Goose Friend).
          { sum: { stat: 'cha', target: 25, enemy: 'goose', label: 'Talk to the goose',
            lines: ['You break it to the goose, gently, that this is hay.', 'The goose stares at you. It\'s either listening or about to bite, and it pulls the same face for both.', 'You ask where home is. The goose swings its head round to the east, towards the lake.', 'You mention an egg. The goose scrambles to its feet.'] },
            win: gooseHome('You stroll off towards the lake, still chatting, and behind you two enormous feet start slapping along the road.'),
            lose: [{ do: () => api.carriedOut('lastfarm', 15, 9, 1) }, { who: 'Farmer', say: 'I dragged you out by the belt. It let me, mind. I think it felt bad.' }] },
        ] },
        { label: 'Drive it off. (Prowess)', leave: true, then: [
          { battle: 'goose',
            win: [
              { do: (S2) => { S2.flags.gooseGone = true; S2.flags.gooseDriven = true; S2.quests.goose = 4; } },
              { who: '', say: 'The goose flounders into the air, crashes through the top of a hedge and flaps away east towards the lake, with one wing low.' },
            ],
            // The first time you lose, it sits on you, and that's another way to get it home.
            lose: S.flags.gooseSat ? [{ do: () => api.carriedOut('lastfarm', 15, 9, 1) }, { who: 'Farmer', say: 'Hauled you out by the belt, I did. It\'s back up on my hayrick now, muttering. I reckon it\'s telling the hay all about you.' }] : [
              { who: '', say: 'The last thing you see is the underneath of the goose, coming down. Then it\'s dark and very warm, and it smells of feathers.', made: true },
              { do: () => { S.flags.gooseSat = true; api.carriedOut('lastfarm', 15, 9, 1); } },
              { who: 'Farmer', say: 'It sat on you! Best part of an hour. Kept turning you over with its beak, ever so careful, so you\'d do evenly. I had to wait till it nodded off before I could haul you out by the belt.', made: true },
              { who: 'Farmer', say: 'You know what I reckon? I reckon it thinks you\'re an egg.', made: true },
              { who: '', say: 'The goose is back up on the hayrick, and it can\'t take its eyes off you. Well, one of its eyes.', made: true },
            ] },
        ] },
        { label: 'Curl up and be its egg. (Constitution)', if: () => S.flags.gooseSat, leave: true, then: [
          { check: { stat: 'con', dc: 5, label: 'Be an egg', planned: true, hurt: 'A giant goose is a lot heavier than it looks.' },
            pass: gooseHome('You curl up in the grass and keep perfectly still. The goose looks at the hayrick, then at you, and makes up its mind. It clambers down and settles on top of you with a sigh. After a while you crawl out and set off for the lake, and it hurries after you, honking at you to lie down.'),
            fail: [{ who: '', say: 'You last about a minute. Then your leg goes to sleep, and you give it a wiggle. The goose has never known an egg to wiggle, and it goes back up to the one made of hay.', made: true }] },
        ] },
        { label: 'Leave the goose alone.', leave: true },
      ] }];
    }],
    nest: [(S, api) => {
      if (S.flags.gooseHome || S.flags.eggSat) return [{ who: '', say: S.flags.gooseUp && !S.flags.eggSat ? 'The goose is snug on its nest. Out on the lake the other one\'s paddling round and round, happy as anything.' : 'The goose is settled on its nest. It hisses at you the way you\'d say good morning.', fx: 'honk' }];
      if (S.flags.eggTaken) return api.has('egg') ? [
        { who: '', say: 'The nest\'s empty. The egg\'s in your coat.' },
        { menu: [
          { label: 'Put the egg back.', leave: true, then: [{ do: (S2) => { S2.flags.eggTaken = false; api.take('egg'); } }, { who: '', say: 'You lay the egg back in the nest and tuck goose down all round it.' }] },
          { label: 'Keep it warm a while longer.', leave: true },
        ] },
      ] : [{ who: '', say: 'It\'s an empty nest.' }];
      return [
        { who: '', say: 'Whole branches have been dragged together into a nest you could park a cart in. Giant geese nest near water.', src: 'NPC Sheets/Untitled Goose Friend.md' },
        { who: '', say: S.flags.gooseDriven ? 'There\'s one egg in it, going cold, and fresh goose prints all round the nest. The goose you drove off came back, but it didn\'t sit down.' : 'There\'s one egg in it, as big as a bucket. It\'s only just warm, and nobody\'s sitting on it.', made: true },
        { do: () => api.reach('goose', 3) },
        { menu: [
          { label: 'Take the egg and keep it warm. (The goose may want it.)', if: (S2) => !S2.flags.gooseDriven, leave: true, then: [
            { do: (S2) => { S2.flags.eggTaken = true; api.give('egg'); } },
            { who: '', say: 'You button the egg up inside your coat. You look ridiculous, and the egg\'s lovely and warm.' },
          ] },
          { label: 'Heap goose down round the egg.', if: (S2) => !!S2.flags.gooseDriven, leave: true, then: [{ who: '', say: 'You pack the down in as snugly as you can, but you aren\'t a goose.' }] },
          { label: 'Leave the nest alone.', leave: true },
        ] },
      ];
    }],
    carcass: [
      { who: '', say: 'This was a giant goose. Somebody\'s had the meat off it, as neatly as any butcher.', src: 'Sessions/Session Eleven.md' },
      { look: { id: 'carcass', label: 'Look over the dead geese', src: 'Sessions/Session Eleven.md', none: 'You find feathers. You find an awful lot of feathers.',
        tiers: [
          [5, 'Two of them have bread rammed right down their throats. No goose swallowed that. Somebody shoved it in.'],
          [10, 'One of them has no head. The reeds behind where it stood are peppered with shot.'],
          [15, 'Every skull\'s been opened, very carefully, and one small thing lifted out of each. Whoever did it knew just where to cut.'],
        ] } },
    ],
    heaps: [(S, api) => {
      if (S.flags.gooseUp) return [{ who: '', say: 'All three heaps of leaves are flat now. Nobody\'s asleep under any of them.', made: true }];
      if (S.quests.goose2 !== 1) return heapsLook;
      const up = (end, tail) => [
        { do: () => { S.flags.gooseUp = true; S.flags.goose2End = end; api.setQuest('goose2', 2); } }, ...tail,
        ...(S.flags.gooseHome ? [{ who: '', say: 'The goose wobbles down to the water and in. Over on the nest, the first goose lifts its head and sees it, and makes a noise you\'ve never heard from a goose, small and soft, hardly a honk at all.', fx: 'honkfar' }]
          : [{ who: '', say: S.flags.eggTaken ? 'The goose wobbles over to the nest and looks in. It\'s empty. Then it looks at you, and at the large round bulge in your coat. You unbutton, and hand over the egg.' : 'The goose wobbles down to the water and finds the nest, with the egg all on its own in it. It looks left along the bank. It looks right. Nobody seems to be coming for it.' },
            { who: '', say: 'The goose lowers itself onto the egg, shuffles, fluffs everything out and shuffles again. That\'s its egg now.', fx: 'honkfar' }, { do: () => { if (S.flags.eggTaken) api.take('egg'); S.flags.eggTaken = false; S.flags.eggSat = true; } }]),
      ];
      return [
        { who: '', say: 'The third heap of leaves rises and falls. There\'s a giant goose fast asleep under it, with only the tip of its bill poking out, and the bill\'s got frost on it.', fx: 'goosesnore' },
        { menu: [
          { label: 'Ask its friend to help. (The goose on the nest)', if: () => !!S.flags.gooseHome, leave: true, then: [
            { who: '', say: 'You walk over to the nest and ask a goose, out loud, if it would mind giving you a hand.' },
            { who: '', say: 'The goose thinks it over, with one eye on you and one on its egg. Then it climbs off the nest and waits, and it dawns on you who\'ll be sitting on the egg while it\'s gone.' },
            { check: { stat: 'cha', dc: 5, label: 'Sit on an egg, convincingly', hurt: 'A giant goose\'s idea of a nudge leaves a bruise.', planned: true, lie: true },
              pass: [{ who: '', say: 'You lower yourself onto the egg, shuffle, and fluff out your coat. The goose watches all this, nods once and goes to wake its friend.' }],
              fail: [{ who: '', say: 'You sit on the egg all wrong. The goose comes back twice to nudge you into place with its bill before it\'ll go for its friend.' }] },
            { who: '', say: 'You sit on the egg for two hours, and it\'s lovely. The water laps, the sun moves round. A duck comes a bit close, and you\'ve hissed at it before you know what you\'re doing.', made: true },
            { do: () => up('friend', [{ who: '', say: 'The first goose stands over the leaves in the clearing and makes one small, soft noise, again and again, until the heap stirs and stands up. And then there are two geese.', fx: 'honkfar' }]) },
          ] },
          { label: 'Sit with the goose until it wakes. (All night)', leave: true, then: [
            { who: '', say: 'You settle in for the night with your back against the goose. It\'s like leaning on a warm hillside. You pull some of its leaves over your knees.' },
            { check: { stat: 'con', dc: 6, label: 'Stay awake', hurt: 'A night on the ground leaves you stiff from the neck down.', planned: true },
              pass: [{ who: '', say: 'You\'re awake all night. Around four the goose has a bad dream, and its legs start to run. You lay a hand on its side, and they slow down, and stop.' }],
              fail: [{ who: '', say: 'You\'re asleep before it\'s even dark. You wake once in the night, and the leaves have been spread out so they cover you as well.' }] },
            { do: () => api.overnight() },
            { do: () => up('friend', [{ who: '', say: 'Morning. The goose has one eye open, and it\'s looking at you the way you look at the ceiling when you wake up in a strange house. After a long while it gets to its feet, very slowly, so as not to disturb you.' }]) },
          ] },
          { label: 'Hold a squash under its bill. (It\'ll wake up all at once)', if: () => api.has('squash'), leave: true, then: [
            { do: () => api.take('squash') }, { who: '', say: 'You hold out the squash. For a while nothing happens. Then the bill twitches, the squash is gone, and the goose is up and wide awake. It doesn\'t know where it is, and you\'re the nearest person to blame.', fx: 'honk' },
            { sum: { stat: 'cha', target: 20, enemy: 'goose', label: 'Calm the goose down',
              lines: ['You explain that it\'s been asleep. It takes this badly.', 'You tell it what day it is. It hadn\'t asked.', 'You say there\'s a lake just over there. It turns and sees the water, and its wings come down a bit.', 'You say you\'ll stop talking now, and you do. It\'s quiet. The goose lets out a long breath.'] },
              win: [{ do: () => up('woken', [{ who: '', say: 'The goose stops flapping and stands there, steaming gently in the cold.' }]) }],
              lose: [{ do: () => up('woken', [{ do: () => api.carriedOut('lake', 12, 13, 2) }, { who: '', say: 'You come round on the road, where the goose has carried you. It\'s tucked you up in leaves.' }]) }] },
          ] },
          { label: 'Let the goose sleep a bit longer.', leave: true },
        ] },
      ];
    }],
    darkturf: [
      { who: '', say: 'The grass is stained dark, in a patch the size of a table. Something was cut open here.', src: 'Sessions/Session Eleven.md' },
      { who: '', say: 'Hoofprints lead away from the stain. Whatever it was, somebody healed it, and it got up and walked off.' },
    ],
    board: [{ open: 'board' }],
    chronicle: [
      { who: '', say: 'A thick chronicle on a stand, well thumbed: the adventures of four people who walked in here as strangers.', learn: ['party'] },
      { open: 'codex:sessions' },
    ],
    finnegan_table: [
      { who: '', say: 'You wipe a thick fur of dust off the card on the empty table: RESERVED. F. BRAMBLEBUSH, CONTRACTS.', learn: ['finnegan'], src: 'Lore/Places/The Tavern.md' },
      { who: '', say: 'Pinned beside it is a flyer: one sealed envelope, to be collected from the tavern in Hamlet, a long day\'s walk north-west of the City. You check both sides for the pay and don\'t find any.', src: 'Sessions/Session Zero.md' },
      { who: '', say: 'Across it, in big letters, someone\'s scrawled TAKEN.' },
    ],
    // You can adopt a squirrel from the top (Ash asked for it). It rides in your bag, and `pal` on a check is what it does to help.
    squirreltree: [
      { who: '', say: 'The squirrel tree. Everyone on this road steers by it. The whole thing\'s chattering.', src: 'Lore/Places/The Squirrel Tree.md' },
      (S) => (!S.flags.climbed ? [
        { menu: [
          { label: 'Climb the tree. (Prowess)', leave: true, then: [
            { check: { stat: 'pro', dc: 8, label: 'Climb the squirrel tree', hurt: 'You scrape both shins on the way down.', planned: true, once: 'squirreltree' },
              pass: [
                { who: '', say: 'You haul yourself up through the last branches, and there\'s Hamlet: a few roofs at the bend of a brook, under a mist that shines.', src: 'Sessions/Session Zero.md' },
                { do: (S2) => { S2.flags.climbed = true; } },
                adopting,
              ],
              fail: [{ who: '', say: 'You get as far as the lowest branch, dangle, and climb down again. A squirrel sees all of it.' }] },
          ] },
          { label: 'Walk on.', leave: true },
        ] },
      ] : S.flags.squirrel ? [{ who: '', say: `${S.flags.squirrel} pokes a nose out of the bag and looks up at the old tree for a while, then turns round and burrows back in.`, made: true }]
        : S.flags.squirrelShy !== undefined && !later(S, 'squirrelShy') ? [{ who: '', say: 'You can hear them scrabbling about up there, but they\'re keeping well out of your way today. Try them again tomorrow.', made: true }] : [
          { menu: [
            { label: 'Climb back up to the squirrels.', leave: true, then: [{ who: '', say: 'You remember the handholds and you\'re at the top in no time.' }, adopting] },
            { label: 'Walk on.', leave: true },
          ] },
        ]),
    ],
    swarm: [(S, api) => {
      if (S.flags.swarmCleared) return [
        { who: '', say: 'The mushroom still towers up out of the hole, as big as a tree, but the little toadstools round its foot have all gone.' },
      ];
      if ((S.quests.floor || 0) < 2) return [
        { who: '', say: 'You can smell wet earth from here. A mushroom as big as a small tree has burst up through the tavern floor, and toadstools are crowding the boards all round it.' },
        { who: '', say: 'The toadstools shuffle round to face you. Speak to Matthew Barley before you do anything about them.' },
      ];
      const won = [
        { do: (S2) => { S2.flags.swarmCleared = true; api.setQuest('floor', 3); } },
        { who: '', say: 'That\'s the last toadstool off the floorboards. The big mushroom\'s staying. Go and tell Matthew Barley.' },
      ];
      const lost = [
        { do: () => api.carriedOut('barley', 7, 7, 3) },
        { who: 'Matthew Barley', say: 'I had to haul you out by your boots. Sit down, get your breath back. They\'ll still be there when you want another go.' },
      ];
      return [
        { who: '', say: 'You walk up, and the toadstools all shuffle round to face you.', fx: 'puff' },
        { menu: [
          { label: 'Attack the toadstools. (Prowess)', leave: true, then: [{ battle: 'toadstools', win: won, lose: lost }] },
          { label: 'Talk them into leaving. (Charisma)', leave: true, then: [
            { sum: { stat: 'cha', target: 20, enemy: 'toadstools', label: 'Talk the toadstools into leaving',
              lines: [
                'You squat down by the hole and say hello to the toadstools. You\'ve no idea if they can hear you.',
                'A few of the caps tilt towards you. You keep talking.',
                'You\'ve got their full attention now, which is worse.',
                'You start making promises on Matthew\'s behalf.',
              ] },
              win: [{ who: '', say: 'One by one, the toadstools fold their caps shut like umbrellas and climb back down the hole.', made: true }].concat(won),
              lose: lost },
          ] },
          { label: 'Not yet.', leave: true },
        ] },
      ];
    }],
  };

  // ------------------------------------------------------------ the Board
  const flyers = [
    { id: 'spells', quest: 'spells', when: (S) => S.flags.bridged, mark: ['college', 'candywood'], learn: ['runes', 'redlady'], title: 'YOU TOO COULD DO MAGIC', from: 'All six schools of the College of Mages, jointly, after some squabbling',
      body: 'Each of our six schools will teach one small spell to anybody who already has a little magic. Haven\'t got any? There are three ways to come by it. You can understand it: see Penny, in Abjuration. You can overpower it: see Jeff, in the long hall. Or you can ask somebody to grant it. We\'re afraid we don\'t know who handles that, but people coming home from the candy forest keep mentioning a woman in red.',
      tag: 'New for the game', note: 'Canon: the three routes to magic, what each one rolls (Lore/Magic System.md), and the Red Lady. Invented for the game: the six small spells. Anybody can learn to cast, whatever kind of person they are.' },
    { id: 'bigrune', quest: 'bigrune', when: (S) => !!S.flags['rune:light'], mark: ['college'], learn: ['runes'], title: 'WANTED: SOMEBODY ELSE\'S HAND', from: 'Penny, the writing desk, Abjuration, the College',
      body: 'I\'d love to draw a greater rune, but it takes two people and I\'m, like, one. You needn\'t be a wizard, just able to draw a line, stop, and leave it be. It\'d light the whole quad for a night! I\'ve got the ink. If you\'re free.',
      tag: 'New for the game', note: 'Canon: serious magic has to be countersigned by other wizards (Lore/Magic System.md). Invented: the greater light rune, and the rule that it takes two people to draw it.' },
    { id: 'depart', quest: 'depart', when: (S) => S.flags.bridged, mark: ['college', 'camp'], learn: ['dean', 'lenses'], title: 'HELP WANTED: ONE WHOLE DEPARTMENT', from: 'Alistrassa, Underdean of Karmic Restoration, the College (away)',
      body: 'I have six weeks to build a department, and I am not at the College to do it. There is a short list of what it needs on the back of this, and Penny, in Abjuration, has a copy. There is no danger, except from the stairs. Please do not touch the lenses in the drawer, unless you are going to be careful.',
      tag: 'New for the game', note: 'Canon: Alistrassa is an underdean with six weeks to make a department out of nothing (Session Nine). Invented: the list. Whether the Dean gives her a seal, so that she can hire staff, is left for the campaign to settle.' },
    { id: 'overdue', quest: 'overdue', when: (S) => S.flags.bridged, mark: ['college', 'camp'], learn: ['snarfa'], title: 'OVERDUE', from: 'Jeremy, a librarian, the public reading room, the College',
      body: 'Four books are overdue. One borrower is asleep and another has left the City, and neither is an excuse. Fetch the books. I shan\'t say please, because this isn\'t a request. Read the back of your library card.',
      tag: 'New for the game', note: 'From Session Seven: Jeremy the rude librarian, and Aspectual Harmonics, the book Alistrassa sent for. Invented: the other three books.' },
    { id: 'figures', quest: 'figures', when: (S) => S.flags.bridged, mark: ['college'], learn: ['figures'], title: 'WANTED: SOMEBODY TO COPY THINGS OUT', from: 'A perfectly ordinary student, the public reading room, the College',
      body: 'Must have tidy handwriting, a good memory, and no connection with the City Council. I\'ve no connection with the City Council either. You\'ll know me by the moustache, which I\'ve had for years.',
      tag: 'New for the game', note: 'From Sessions Six and Seven: Ada Crane, her disguise, and accounts whose figures change from day to day. Invented: that she needs a witness. The game doesn\'t explain the cause, because the table hasn\'t found it out yet.' },
    { id: 'hours', quest: 'hours', mark: ['redline', 'depot'], learn: ['hours'], title: 'WE\'RE OWED FOR SIX HOURS', from: 'The night shift, the Red Line Depot',
      body: 'One night last week the moon stopped dead for six hours. We worked right through it, and now we\'d like paying. If you saw it, or you know somebody who did, come to the depot and ask for Dagny. Any time of night. We\'ll be up.',
      tag: 'New for the game', note: 'Canon: one night at the depot the moon stayed where it was for six hours, and there was a party. Invented: the night shift, the pay office and the witnesses. Nobody in the game knows why the moon stopped, so the game doesn\'t give a reason.' },
    { id: 'piano', quest: 'piano', when: (S) => S.flags.bridged, mark: ['redline', 'college'], learn: ['piano'], title: 'TWO PEOPLE TO SHIFT ONE PIANO', from: 'Mrs Hallow, the mess hall, the College',
      body: 'I\'ve bought a piano on the Red Line and I want it carried to the College. See Minnie Crotchet, in the yard by the Well. Two silver, plus five copper for every key that still works on arrival. I\'ll be trying them all myself.',
      tag: 'New for the game', note: 'Canon: the College mess hall, with two hundred places set and nobody in it. Invented: the cook, the piano and everybody who carries it. You can do this one alone, but it\'s better with other players.' },
    { id: 'floor', quest: 'floor', mark: ['hamlet'], learn: ['floor'], title: 'FLOOR', from: 'M. Barley, the tavern, Hamlet',
      body: 'Toadstools coming up through my floor. I don\'t mean the giant mushroom, I\'ve got used to that. Fair pay to whoever clears them. No wizards.',
      tag: 'New for the game', note: 'This whole job grew out of one line in the vault: "the tavern floor has not recovered."' },
    { id: 'goose', quest: 'goose', mark: ['lastfarm'], learn: ['geese'], title: 'GOOSE', from: 'The last farm, on the Forest road',
      body: 'There\'s a goose sat on my hay and I want it off. I\'ll see you right for it. It isn\'t what you\'d call an ordinary goose. Don\'t wear white.',
      tag: 'New for the game', note: 'From Session Eleven: three geese were laid under leaves in a clearing, and one of them went on with the party.' },
    { id: 'rope', quest: 'rope', mark: ['college', 'caves'], learn: ['dig'], title: 'A STEADY HAND', from: 'Lartha, front desk, Divination, the College',
      body: 'Wanted, somebody to draw a map of some tunnels. They\'re dark, and there are a lot of them, and nobody\'s done it properly. You\'ll be fine. We looked.',
      tag: 'New for the game', note: 'Canon: the caves, the College\'s digs, and Lartha at the front desk. Invented: these tunnels, the survey, and whatever you find down there. How deep the caves go is up to John.' },
    { id: 'washed', quest: 'washed', mark: ['tanners', 'college'], learn: ['admiral'], title: 'LOST', from: 'Tuck Welt, the Tanners, aged 7 and a bit',
      body: 'LOST. Admirel. He is green and slow. He went down the drane when it raned realy hard. He can swim but he dosent like it. Reward 4 copper and a button.',
      tag: 'New for the game', note: 'Canon: the sewers join up with the caves. Invented: the Welts, the tortoise, and the person who\'s been looking after him.' },
    { id: 'doors', quest: 'doors', mark: ['redline', 'bills'], learn: ['bill', 'feast'], title: 'HANDS WANTED', from: 'B. Butcherson, High Class Butcher, the Red Line',
      body: 'It\'s Feast Week, love, and I\'ve parcels of meat want taking round to the neighbours. There\'s pie in it for you. Come over the red brick, past the Well, and follow your nose. Not that smell. The other one.',
      tag: 'New for the game', note: 'Canon: Feast Week, and Bill giving meat away. Invented: the parcels, the door he missed, and every word Bill says.' },
    { id: 'blank', quest: 'blank', mark: ['redline'], learn: ['maps'], title: 'SURVEYOR WANTED', from: 'The College\'s mapmakers. See their assistant, here on the square',
      body: 'To draw the Red Line for the City map, which at present just says \'of no interest\'. Bring your own boots. Please be discreet when you ask questions, but not when you draw.',
      tag: 'New for the game', note: 'Canon: the official map is blank where the Red Line is. Invented: the job, the people who want the map, and all four endings. None of it touches the campaign unless John wants it to.' },
    { id: 'maps', title: 'MAPS', from: 'The General Store, on this square',
      body: 'TWO MAPS IN ONE! Squishnestashire on one side, the City on the other, by the College\'s own mapmakers. Complete and correct. Fifty copper.',
      tag: 'New for the game', note: 'Canon: official maps leave out the Red Line. Invented: the shop, the price, and the claim that nothing\'s missing.' },
    { id: 'road', title: 'NOTICE', from: 'By order of the City',
      body: 'The road between the College and the Castle is closed until further notice. So is the bridge over the Brightwater.',
      tag: 'From the table, Session Six', note: 'Somebody blew up the road and brought down the bridge over the Brightwater.' },
    { id: 'chit', quest: 'chit', when: (S) => S.flags.bridged, mark: ['college'], learn: ['chits'], title: 'VISITORS WELCOME', from: 'The visitor desk, the public reading room, the College',
      body: 'The reading room is open to the public. We don\'t think the public knows. Come and ask us for a book, on any subject.',
      tag: 'New for the game', note: 'Canon: the reading room, its visitor desk, the request chits, and Martha. Invented: the muddle over the books, and everybody else in it.' },
    { id: 'damp', quest: 'damp', when: (S) => S.flags.bridged, mark: ['college'], learn: ['darkroom'], title: 'DAMP IN THE LIBRARY', from: 'The porters, Abjuration, the College',
      body: 'Wanted, somebody to go up to the library and see about the damp. It keeps putting the lamps out. It is only damp. Fair pay. Ask for Mr Dunnage, by the stairs. (It\'s not damp. Ask for Penny, at the writing desk. P.)',
      tag: 'New for the game', note: 'From Session Eight: the night the lamps failed in the Abjuration library, the salt, and the mushroom. Invented: that the salt and the mushroom are still there, and the porter who blames damp. Nobody in the game knows what happened that night, so the game doesn\'t explain it.' },
    { id: 'dragon', quest: 'dragon', when: (S) => S.flags.bridged, mark: ['college'], learn: ['dragon'], title: 'SECOND OPINION WANTED', from: 'The bench, Transmutation, the College',
      body: 'There\'s an invisible dragon in our crate! (There isn\'t. M.) There is! Come and settle it, and we\'ll both pay you. (The crate is empty. Bring a coat, it\'s cold in here at night. M.)',
      tag: 'New for the game', note: 'From Alistrassa\'s side session: the crate, and the two opinions about what\'s in it. Invented: the lid, the bowl and the endings. The game won\'t tell you what\'s inside, because it doesn\'t know either.' },
    { id: 'bouts', quest: 'bouts', when: (S) => S.flags.bridged, mark: ['college'], learn: ['elementals'], title: 'SOMEBODY TO FIGHT MY ELEMENTALS', from: 'Fillibus, Conjuration, the College',
      body: 'My students have all gone home, darling, and my elementals are moping about with nothing to do. Come and fight them! Two silver an elemental. Wear something you won\'t miss.',
      tag: 'New for the game', note: 'Canon: Fillibus, his arena and his elementals. Invented: the fights, and what each of the four can do. Their dice come from Conjured Thing, in the vault.' },
    { id: 'petition', quest: 'petition', mark: ['hamlet', 'station'], learn: ['township'], title: 'NAMES WANTED', from: 'An old woman, Hamlet',
      body: 'I have a petition to be signed in two other villages, and I need somebody to carry it. It has nothing to do with the war. You must have good manners, and no objection to sitting on cabbages.',
      tag: 'New for the game', note: 'Canon: Hamlet was a township until it was dissolved, it\'s the only village with a name, and the train lines were laid out to keep the villages from meeting. Invented: the petition, the two stops, and everybody at them. No ending makes Hamlet a township again, because that\'s for John to decide.' },
    { id: 'nets', quest: 'nets', mark: ['seaside', 'station'], learn: ['nets'], title: 'ONE MORE PAIR OF HANDS', from: 'H. Brack, the quay, Seaside',
      body: 'There\'s something big stuck in our net, and the train can\'t run till it\'s out. I need you for a day. You\'ll get soaked, and it\'ll stare at you. To get here, ask the railway if they\'re sending anybody.',
      tag: 'New for the game', note: 'Canon: Seaside, its beach, its one passenger train, the sand, and "minor fishing and whaling off the southwest coast". Invented: everybody at Seaside, and what\'s in the nets. The facts about Lugg\'s missing barrel don\'t add up, and the game hasn\'t got an answer to that.' },
    { id: 'pin', title: 'YOUR FLYER HERE', from: 'The custom',
      body: 'Anybody can post a flyer, and nobody has to introduce you. If you take one down, the job\'s yours.',
      tag: 'How the game grows', note: 'New jobs join the game as flyers. This one\'s keeping a place for the next.' },
  ];

  // ------------------------------------------------- the picture cards
  // One in every packet of boiled sweets, and there to be swapped: trade.js has how often each turns up.
  // The last one is never in a packet. Each picture is sixteen by ten, in the colours of `paint`.
  const cards = { made: true, name: 'Twelve Things Seen from the Train',
    paint: { '.': '#a9d8e8', g: '#8fbf5a', G: '#4f7f3c', w: '#fff6e6', k: '#2f2433', b: '#8a5a3a', y: '#e9bd4e', r: '#c2452f', s: '#9a93a8', u: '#4f8fc0', p: '#f0b39a', o: '#e08a2e' },
    set: [
      { id: 'cardcow', name: 'A Cow', text: 'It stares at you as you go by. It stared at the train before yours as well.',
        art: '................/................/..kk............/.wwkwwwwkkww..../.wwwwwkkkkwww.../.ppwwwwkkwwww.../...wwwwwwwwww.../gggwwgggggwwgggg/gggkkgggggkkgggg/gggggggggggggggg' },
      { id: 'cardothercow', name: 'A Different Cow', text: 'The printer wants you to know that this isn\'t the same cow.',
        art: '................/................/............kk../....wwbbwwwwbww./...wwbbbbwwwwww./...wwwbbwwwwwpp./...wwwwwwwwww.../ggggwwgggggwwggg/ggggkkgggggkkggg/gggggggggggggggg' },
      { id: 'cardgoose', name: 'A Goose', text: 'It kept up with the train for a mile. Nobody knows what it wanted.',
        art: '................/.....ww........./...oowk........./.....ww........./.....ww....w..../.....wwwwwww..../.....wwwwww...../ggggggwwwwgggggg/gggggggogogggggg/gggggggggggggggg' },
      { id: 'cardhaystack', name: 'A Haystack', text: 'Soft enough to sleep in. Look closely and you\'ll see the dent where somebody did.',
        art: '................/.......yy......./......yyyy....../.....yyoyyy...../....yyyyyyyy..../....yoyyyoyy..../...yyyyyyyyyy.../gggyyyoyyyyyyggg/gggyyyyyyoyyyggg/gggggggggggggggg' },
      { id: 'cardscarecrow', name: 'A Scarecrow', text: 'It waves as you go past. It\'s only the wind.',
        art: '.......kk......./......kkkk....../.......yy......./..yrrrrrrrrrry../.......rr......./.......rr......./.......bb......./gyggygybbygygygy/gygygygbbggygygy/gggggggggggggggg' },
      { id: 'cardwashing', name: 'Somebody\'s Washing', text: 'The owner of these trousers has asked the printer to stop.',
        art: '................/.b............b./.bssssssssssssb./.b.ww..rr.uuu.b./.b.ww.rrr.u.u.b./.b.ww..rr.u.u.b./.b.ww.....u.u.b./gbggggggggggggbg/gbggggggggggggbg/gggggggggggggggg' },
      { id: 'cardriver', name: 'The River', text: 'The river. According to the back of the card, it\'s running late.',
        art: '................/................/GG....GGG....GGG/gggggggggggggggg/uuuuuuuuuuuuuuuu/uuwwuuuuuuuwwuuu/uuuuuuwwuuuuuuuu/uuuuuuuuuuuuuuuu/gggggggggggggggg/gggggggggggggggg' },
      { id: 'cardfence', name: 'A Long Fence', text: 'It goes on for eleven miles, and so did the artist.',
        art: '................/................/................/.b...b...b...b../bbbbbbbbbbbbbbbb/.b...b...b...b../bbbbbbbbbbbbbbbb/gbgggbgggbgggbgg/gbgggbgggbgggbgg/gggggggggggggggg' },
      { id: 'cardcloud', name: 'A Cloud', text: 'It was gone by the time this card was printed, so you won\'t see it from the train.',
        art: '................/......www......./....wwwwwww...../..wwwwwwwwwww.../..wwwwwwwwwwww../...ssssssssss.../................/................/GGG.........GGGG/gggggggggggggggg' },
      { id: 'cardbarn', name: 'The Back of a Barn', text: 'Seen from the back, where the railway runs. They say the front is beautiful.',
        art: '................/......rrrr....../....rrrrrrrr..../..rrrrrrrrrrrr../..rbrrbrrbrrbr../..rbrrbrrbrrbr../..rbrrbrrbrrbr../ggrbrrbrrbrrbrgg/gggggggggggggggg/gggggggggggggggg' },
      { id: 'cardlate', name: 'A Man Who Missed the Train', text: 'He ran the whole length of the platform after the train, with one arm in his coat.',
        art: '................/..k............./.bbb...p......../..p...u........./..uuuu........../.uuu............/..kk............/.k..k.........../ssssssssssssssss/ssssssssssssssss' },
      { id: 'cardtrain', name: 'The Other Train', text: 'It was going the other way, and fast. This is the best anybody could do.',
        art: '................/................/rrrrrrrrwwrrrr../rrwwrrrrrrrwwrrr/rrrrrrwwrrrrrrrr/wwrrrrrrrrrwwrrr/ssssssskkkssssss/gsgssgggssgggssg/gggggggggggggggg/gggggggggggggggg' },
      { id: 'cardinside', name: 'The Inside of the Train', text: 'Never found in a packet. Somebody at a train window, watching the cows, the river and all the rest go by. It looks a bit like you.',
        art: 'bbbbbbbbbbbbbbbb/bb............bb/bb....kkkk....bb/bb....pppp....bb/bb....kppk....bb/bb....pppp....bb/bb.GGuuuuuuGG.bb/bbgguuuuuuuuggbb/bbbbbbbbbbbbbbbb/bbbbbbbbbbbbbbbb' },
    ] };
  cards.set.forEach((c, i) => { items[c.id] = { name: `Card ${i + 1}: ${c.name}`, kind: i < 12 ? 'card' : 'keep', card: true, made: true, text: c.text }; });

  const shops = { general: { name: 'The General Store', stock: ['sweets', 'map', 'lantern', 'sunglasses'], faction: 'merchants', haggle: 'lantern', haggleDC: 9 } };

  const quests = {
    spells: { name: 'Six small spells', stages: [
      '',
      'There are three ways to do magic, and you can only ever choose one. To understand it, see Penny, in Abjuration. To overpower it, see Jeff, in the long hall. To ask for it, find the pale mushrooms at the south-east end of the candy forest, on the East Line.',
      'You can cast. Each school at the College will teach you one small spell: Penny in Abjuration, Fillibus in the Conjuration arena, Lartha in Divination, Tim Aboul in the Restoration clinic, Jeff in the long hall, and Muriel in Transmutation. The Magic page of your Sheet shows the ones you know.',
      'Done. You know all six of the small spells.',
    ] },
    tommy: { name: 'Nothing to report', stages: [
      '',
      'The Don is waiting for a letter from Tommy Two Cheeks, who\'s travelling with the party and reporting back to him. Find Tommy by the lane at the last farm, on the Forest road, east of the City.',
      'Tommy has given you his letter. Take it to the Don, in the oldest street of the Red Line.',
      'Done. The Don has his report from Tommy. It says there\'s nothing to report.',
    ] },
    ices: { name: 'A god wants an ice', stages: [
      '',
      'Ra, the sun god, is in a deckchair on the beach at Seaside and wants an ice, but he\'s so hot that every one melts before it reaches him. Talk to Mr Pomfret, at the cart further along the beach.',
      'You have an ice wrapped in four towels. Take it to Ra, in his deckchair on the beach, quickly.',
      'Done. The sun god has had an ice.',
    ] },
    depart: { name: 'A department from nothing', stages: [
      '',
      'Alistrassa has six weeks to set up a whole College department. Her list says it needs a desk, a chair and a sign for the door. The desk has to be signed for before anything else, so see Dean Alistair, at the top of the Restoration spire.',
      'The Dean has signed for the desk and given you the key to the room next to his study. Get the desk from Martha Woolsworth, in Procurement, and the sign from the stone carver in the quad. For a chair, ask Mrs Hallow in the mess hall, Eustace in Transmutation, or Lartha in Divination. Any one of them will do.',
      'You have the desk, the chair and the sign. Set them out in the room next to the Dean\'s study, at the top of the Restoration spire. The porters have already carried the desk up.',
      'The department has a desk, a chair and a sign. Go and tell Dean Alistair, in the study next door.',
      'Done. Karmic Restoration has a desk, a chair and a sign on the door. Alistrassa still has to find the rest of it.',
    ] },
    figures: { name: 'The figures that change', stages: [
      '',
      'Ada Crane is an inspector, and the figures she\'s checking keep changing. She needs a witness. Go to the College\'s public reading room and copy out one line of the accounts for her.',
      'The line you copied from the College\'s accounts is in your bag. Wait until tomorrow, then take it to Ada Crane in the reading room.',
      'Done. Ada Crane can prove that the College\'s accounts change without anybody touching them. She still doesn\'t know why.',
    ] },
    overdue: { name: 'Overdue', stages: [
      '',
      'Four College library books are overdue. ASPECTUAL HARMONICS is with Alistrassa, at the party\'s camp. THE THEORY OF WAVES is with Snarfa, in the Restoration clinic. THE EVEN KEEL is with Mrs Hallow, in the mess hall. HOW TO GET LOST is behind a bookcase in Abjuration.',
      'You know what\'s happened to all four of the books. Go and tell Jeremy, in the College\'s public reading room.',
      'Done. All four of the overdue books are either back, or properly renewed.',
    ] },
    hours: { name: 'Six hours owed', stages: [
      '',
      'The depot\'s night shift worked six extra hours the night the moon stopped, and nobody will pay them for it. Find three people who saw it: Blink and Bambi, on Bill\'s block, and Mrs Millbank, at Millbank Manor.',
      'Three witnesses say the moon stopped for six hours, and each has given you something to prove it. Take it all to Mr Tock, at the pay office in the Red Line Depot.',
      'Done. The night shift at the depot has knocked off at last.',
    ] },
    piano: { name: 'Two people, one piano', stages: [
      '',
      'Mrs Hallow has bought a piano for the College mess hall. When you\'re ready to carry it, talk to Minnie Crotchet or Barrow, in the yard by the Well, on the Red Line. Other players can help, and it\'s easier if they do.',
      'Done. There\'s a piano in the College\'s mess hall. Anybody can play it.',
    ] },
    bigrune: { name: 'Somebody\'s other hand', stages: [
      '',
      'Penny wants to draw a greater light rune, and it takes two people. Talk to her at the writing desk in Abjuration, on the right-hand side of the College quad.',
      'After dark, go to the smooth stone in the middle of the College quad and draw the greater light rune. Another player can draw the other half. If nobody does, Penny will come out and draw it with you.',
      'Done. The greater light rune lit up the whole quad until morning. You can draw it again any night.',
    ] },
    chit: { name: 'A visitor\'s chit', stages: [
      '',
      'Visitors can use the College\'s reading room. Cross the river, go in at Evocation, and ask for a book at the desk.',
      'You asked for a book about the Red Line and got one about drains. Find out why. Take the stairs at the end of the hall down to the tube room, and ask at all three desks.',
      'A very old chit is sending the wrong book to everybody who asks about the Red Line. Sedge has had the right one since autumn. Find Sedge in the reading room.',
      'An old chit can\'t be cancelled, but a new one hung over it takes its place. Get a clean quarto from Martha Woolsworth, in Procurement, and take it to Crisp in the tube room.',
      'Done. Anyone who asks about the Red Line will get an answer now.',
    ] },
    damp: { name: 'The library after dark', stages: [
      '',
      'The lamps keep going out in the Abjuration library, and the porters say it\'s damp. Talk to Mr Dunnage, by the stairs in the Abjuration spire, on the right-hand side of the College quad.',
      'Mr Dunnage says the library\'s damp. Penny says it isn\'t. Talk to her at the writing desk, in the same room as him.',
      'Penny has taught you the light rune. Go up the stairs to the Abjuration library, and draw it on the lamp on the landing.',
      'The lamp on the landing is lit, but its light stops at a line of salt across the next doorway. Go back down and ask Penny about the salt, at the writing desk.',
      'There\'s a break in the line of salt. Go up to the library doorway and draw the mending rune on it. Once the line is whole, you can clear the salt away.',
      'The salt\'s gone from the library doorway. Go into the far room, and draw the light rune on one of the lamps in there.',
      'Now that there\'s light in the library, you can see a giant mushroom in the middle of the floor. Pull it up or leave it there, as you like, and mend the floor.',
      'The mushroom and the floor have been seen to. Go down and tell Penny, at the writing desk. With the salt gone, nothing\'s guarding that doorway, and she doesn\'t like it.',
      'Penny has taught you the ward. Go up to the library, and draw it in the doorway where the salt was.',
      'The library is lit, dry and warded. Tell Mr Dunnage, by the stairs in Abjuration, so that he can write it in the porters\' book.',
      'Done. The Abjuration library is open, and you know three runes: light, mending and ward.',
    ] },
    dragon: { name: 'The invisible dragon', stages: [
      '',
      'Eustace and Muriel, in Transmutation, can\'t agree about a crate. He says there\'s an invisible dragon in it, and she says it\'s empty. Look at the crate, then at everything round it.',
      'Nobody has ever opened the crate, and somebody keeps leaving water beside it. Ask Muriel about the bowl, and Eustace about the lid.',
      'Eustace won\'t open the crate, in case it\'s empty. Muriel feeds the dragon every night, in case it isn\'t. Neither of them knows about the other. Talk to Eustace, and decide what to tell them.',
      'Done. The crate\'s still shut.',
    ] },
    bouts: { name: 'Bouts', stages: [
      '',
      'Fillibus, in the Conjuration arena, wants somebody to fight his elementals. There are four kinds, and each has a special rule of its own. Beat one of each.',
      'Done. You can go back and fight them again whenever you like.',
    ] },
    pot: { name: 'The pot', stages: [
      '',
      'Alby washed up a teapot with poison in it, and he\'s about to get the blame. Find three things that clear him: the porters\' book in the long hall, the students with the bean bag on the quad, and the card above his sink.',
      'You have all three things that clear Alby. Take them to Mr Crome, in the long hall.',
      'Mr Crome has written "Not known" on the form, instead of Alby\'s name. Go and tell Alby.',
      'Done. It wasn\'t Alby. That\'s all anybody knows.',
    ] },
    floor: { name: 'The floor has not recovered', stages: [
      '',
      'Matthew Barley needs help with the floor of his tavern in Hamlet. It\'s a long day\'s walk, to the north-west.',
      'Clear the toadstools from round the hole in the tavern floor in Hamlet. You can fight them, or talk them into leaving.',
      'The toadstools are gone. Go and tell Matthew Barley.',
      'Done. You\'ve been paid, and people in Squishnestashire think better of you.',
    ] },
    doors: { name: 'Open doors', stages: [
      '',
      'Bill the butcher wants a hand for Feast Week. From the square, go south over the red brick, then east past the Well to his shop.',
      'Deliver Bill\'s five parcels: three to doors on his own street, and two by the Well. Then go back and tell him.',
      'Done. Everybody\'s been fed, and nobody wrote it down.',
    ] },
    blank: { name: 'The blank on the map', stages: [
      '',
      'The College wants a map of the Red Line. Visit the Well, Bill\'s block, the oldest street, the library and the manor, and decide at each one whether to draw it in. You need at least three. The College\'s assistant on the square is paying, but other people will ask you for the map as well, and you\'ll have to choose who gets it.',
      'Done. You\'ve given your map away.',
    ] },
    bridge: { name: 'Fifteen feet of nothing', stages: [
      '',
      'There\'s a gap in the bridge, and a cargo car would fill it. There are three ways to get one: talk Phineas into lending you one, ride in the last car of tonight\'s train and fight off the pirates, or win one off Bramblebeard in a drinking match.',
      'You\'ve got a car. Talk to Phineas about fitting it into the bridge.',
      'Done. There\'s a train car in the gap, and people are walking over it.',
    ] },
    specs: { name: 'They are lovely', stages: [
      '',
      'Ellis sent three pairs of spectacles to Bill\'s block, and they all went to the wrong people: Decimal, Blink and Kathy. Collect them, find out what each pair does, and decide who should have which.',
      'Everybody has the right spectacles now, and everybody says they pinch. Go and tell Ellis.',
      'Done. Everybody\'s complaining about their spectacles, so Ellis is happy.',
    ] },
    count: { name: 'The count', about: ['count', 'ruby'], stages: [
      '',
      'Deuce\'s corner sends all its money up to the top, and the top says it got there short. Talk to Decimal and Blink, on Bill\'s block, and to Later, by the Well.',
      'Done. Nobody on the corners is a thief. It goes missing further up, and nobody knows where it goes after that.',
    ], log: (S) => { const f = S.flags, b = f.countBlame, over = f.countDay !== undefined && today(S) > f.countDay; return {
      want: 'Who\'s taking the corner\'s money?',
      found: [f['hand:decimal'] && (f['good:decimal'] ? 'Decimal counts the money and ties up the bag. You counted it as well: 240 copper, and a button.' : 'Decimal counts the money and ties up the bag. Decimal says 240 copper, and a button. You couldn\'t make it come out the same twice.'),
        f['hand:blink'] && `Blink watched Later carry the bag the whole way. He put it down once, to sneeze.${f['good:blink'] ? ' Blink\'s telling the truth.' : ' You couldn\'t tell if Blink was lying.'}`,
        f['hand:later'] && (f['good:later'] ? 'Later takes the bag up to Ruby. The knot in it has only ever been tied once.' : 'Later takes the bag up to Ruby. You couldn\'t undo the knot, so you don\'t see how he could.'),
        ...Object.keys(HANDS).map((id) => f['wrong:' + id] && `It wasn't ${HANDS[id]}. You blamed ${HANDS[id]}, and it still came back short.`),
        f.countEnd && 'They sent a receipt: 200, AND ONE BUTTON. So they had all of it, and they say they didn\'t.'].filter(Boolean),
      next: b ? (f.countShort ? `You got ${HANDS[b]} the sack, for nothing. Go and put it right, ${b === 'later' ? 'by the Well' : 'on Bill\'s block'}.` : `Deuce has taken ${HANDS[b]} off the job. ${over ? 'It\'s morning, so go and ask him if the money came back right. He\'s by the Well.' : 'See him by the Well tomorrow, and find out if the money came back right.'}`)
        : f.countBag ? (over ? 'See Deuce, by the Well. The bag with the button in it should have come back down.' : 'The bag\'s gone up, with the button in it. See Deuce, by the Well, tomorrow.')
          : counted(S) === 3 ? 'You\'ve talked to all three. Tell Deuce, by the Well, who you think it is, and be sure.' : '',
    }; } },
    petition: { name: 'Hamlet wants to be a town again', stages: [
      '',
      'An old woman in Hamlet has a petition that needs signing. Take the Hamlet road, out of the top of the square.',
      'Hamlet\'s petition needs signing in two other villages. Take Station Road, north of the square, to the Train Station and ride in the empty cars: one to the end of the West Line, and one to the fourth stop on the North Line.',
      'Both villages have signed. You can give the petition to the old woman in Hamlet to keep, post it to the Council from the ticket office at the Station, or find somebody who owns a printing press.',
      'The petition\'s on its way. Go and tell the old woman in Hamlet. If you\'re having it printed, wait a night first, so that the copies get there before you.',
      'Done. Hamlet isn\'t a town again, but it\'s met the neighbours.',
    ] },
    pills: { name: 'Sour first, then sweet', stages: [
      '',
      'Somebody is selling bad pills on the Red Line, and Lil Mikey wants to know where they come from. Take the pill he gave you to Bambi the Baker, on Bill\'s block. She can tell you what\'s in it.',
      'There\'s something from the candy forest in the pill. Go to the Train Station, take an empty car on the East Line to the sixth stop, and question whoever\'s working there.',
      'Find the mushroom patch in the candy forest, across the stream. It\'s hidden until you taste the sour tree and then the sweet tree, with nothing else in between.',
      'You\'ve been to the mushroom patch. Go and tell Lil Mikey, by the Well.',
      'Done. People on every corner know a bad pill when they see one. Nobody knows who was paying for them.',
    ] },
    goose2: { name: 'The other goose', stages: [
      '',
      'One goose is still asleep under the leaves, in the clearing by the lake. Go and wake it up, gently.',
      'The goose is awake. Go and tell the farmer at the last farm.',
      'Done. You have a dinner horn in your pack. When you blow it, geese come.',
    ] },
    nets: { name: 'A day at Seaside', stages: [
      '',
      'The Seaside train has stopped, because something big is caught in the nets. Help Wren, on the platform at the Station, to take rope to Seaside, then find Hesper Brack on the quay.',
      'Somebody has to row out and look in the net. The boat\'s by the jetty.',
      'It\'s a whale. Tell Hesper Brack, and decide what to do with it.',
      'Done. The train\'s running, and Mrs Plume has seen the sea.',
    ] },
    // The main story. Each chapter is a job with `main` on it, and `story` has what they all add up to.
    roaddown: { name: 'The road down', main: 1, stages: [
      '',
      'Osk Tibble wants to see "Munchkinland" written down by somebody who isn\'t a Munchkin. His gran used to talk about a signpost, on a road that went down under the Castle.',
      'There\'s a signpost in the tunnels under the Castle, and somebody\'s looking after it. Find out who.',
      'Halfway has told you what the signpost is for. Go and tell Osk Tibble, on the river bank at the west side of the square.',
      'Done. It was on the signpost, and it was on Osk\'s tablecloth, and now it\'s on your map as well.',
    ], log: (S, api) => ({
      want: 'Did anybody but the Munchkins ever call it Munchkinland?',
      found: roadFound(S, api),
      next: S.quests.roaddown === 1 ? (!S.flags.bridged ? 'The Castle\'s on the far side of the river, and the bridge is broken. Phineas, at the Red Line Depot, has train cars that would fill the gap.'
        : S.quests.rope >= 6 ? 'You\'ve mapped those tunnels already. Go back to them, at the foot of the Castle\'s cliff, and take a proper look at the signpost.'
          : S.quests.rope >= 2 ? 'Look for a signpost while you\'re mapping the tunnels, at the foot of the Castle\'s cliff.'
            : 'Lartha, at the front desk of Divination in the College, is paying for those tunnels to be mapped. Take her job, and look for a signpost while you\'re down there.')
        : S.quests.roaddown === 2 ? (S.flags['met:halfway'] ? (caught(S, api).length ? 'Halfway, who lives in the sewer under the Tanners, is the one who does it. Tell her how you know.' : 'Halfway lives behind the gate at the bottom of the tunnels, under the Tanners. She doesn\'t want to talk about the signpost. Have a look round her room.')
          : S.flags['clue:toast'] ? 'Somebody\'s behind the iron gate at the bottom of the tunnels. Knock on it.' : 'Look round the rest of the tunnels for signs of them, and ask anybody you meet.') : '',
    }) },
    norecord: { name: 'No record of any such place', main: 2, about: ['figures', 'maps'], stages: [
      '',
      'E. Pettifer, of Corrections, has written to Osk every spring to say there\'s no record of Munchkinland. Find Corrections. The tube room at the College sends out all the letters: it\'s down the stairs at the end of the hall.',
      'Enid Pettifer kept a record after all. Show it to Crisp, in the tube room at the College.',
      'You\'ve sent Osk an answer. Go and see if he got it.',
      'Done. There was a record, and the woman who hid it made sure it could be found.',
    ], log: (S) => ({
      want: 'Who told Osk there was no such place as Munchkinland?',
      found: [S.flags['look:letters'] >= 2 && 'All Osk\'s letters are exactly the same, down to the blot. Nobody\'s sitting there writing them.', S.flags['look:letters'] < 2 && 'All Osk\'s letters say the same thing, and they\'re all from E. Pettifer, Corrections.', ...foundIn(S, ['minute', 'hook', 'page', 'heavier', 'names', 'paid']), S.flags.reply && `You wrote to Osk yourself. ${REPLY[S.flags.reply]}`].filter(Boolean),
      next: S.quests.norecord === 1 && S.flags['clue:hook'] ? 'Ottoline Pinch, at the desk in the College\'s reading room, can send for the atlas. Ask her for page thirty-one, and take a good look at it.' : S.quests.norecord === 1 && S.flags['clue:minute'] ? 'The tube for Corrections goes round behind Sorting. Ask Crisp about it, in the tube room at the College.' : '',
    }) },
    seal: { name: 'We had a seal', main: 3, about: ['township', 'deadpost', 'stops', 'hamlet'], stages: [
      '',
      'Hamlet used to be a town, with a seal of its own. Ask the old woman there what happened to it. Take the Hamlet road, out of the top of the square.',
      'There are three houses on the seal, and only one of them is Hamlet. Find the other two. There are two villages with no names, at the end of the West Line and at the fourth stop on the North Line. Look for something old, with writing on it.',
      'You\'ve found all three houses. Take the seal home to the old woman in Hamlet.',
      'Done. Three villages used to be one town, and now they know it.',
    ], log: (S) => ({
      want: 'Was it only Munchkinland that was taken off the map?',
      found: [...foundIn(S, ['houses', 'parcel', 'worn', 'fold', 'thorpe']), S.quests.seal === 4 && 'Somebody cut a town into three, and drew the railway so that the pieces would never meet.'].filter(Boolean),
      next: S.quests.seal === 1 && S.flags['clue:parcel'] ? 'The parcel with the seal in it never got further than the Train Station. Look through the wall of dead letters there.'
        : S.quests.seal === 2 && S.flags.foldIs ? 'There\'s one house left to find. Look round the village at the fourth stop on the North Line, for something old with writing on it.'
          : S.quests.seal === 2 && S.flags.thorpeIs ? 'There\'s one house left to find. Look round the village at the end of the West Line, for something old with writing on it.' : '',
    }) },
    complete: { name: 'Complete and correct', main: 5, stages: ['', 'Take everything you\'ve found to Osk.', 'Done.'] },
    gentleman: { name: 'The gentleman from Millbank', main: 4, stages: ['', 'Find out what the Millbanks signed. Start with Winnie, at Millbank Manor.', 'Done.'] },
    letters: { name: 'Small square letters', stages: [
      '',
      'There used to be writing like Halfway\'s all over Munchkinland, for visitors from below. See if there\'s any left in the Red Line, by the Well, in Bill\'s block and in the oldest street.',
      'There was a biscuit tin behind the third stone in the Well, marked FOR DOWNSTAIRS. Take it to Halfway, in the sewer under the Tanners.',
      'Done. Halfway\'s had her post.',
    ], log: (S, api) => ({
      want: 'What did the Munchkins write up for their visitors from below?',
      found: Object.keys(OLD).filter((id) => S.flags['read:' + id]).map((id) => OLD[id].note),
      next: S.quests.letters === 2 && S.flags.whoClimbs === 'up' ? 'Take the biscuit tin to Halfway. She\'s in the sewer under the Tanners by day, and sitting by the river in the square after dark.' : '',
    }) },
    rope: { name: 'Rope and lantern', log: (S) => ({
      want: 'Were the caves under the Castle made, or did they grow? The College will believe whatever your map says.',
      found: spotIds.filter((id) => drewIt(S, id)).map((id) => `${S.flags['spot:' + id] || SPOTS[id].none.replace(/^t/, 'T')}: ${SPOTS[id].fact}${S.flags['note:' + id] ? ` You wrote ${S.flags['note:' + id]} beside it.` : ''}`),
      next: '',
    }), stages: [
      '',
      'Divination wants somebody with a steady hand to map some tunnels. Talk to Lartha at the front desk, in the spire at the lower right of the quad.',
      'The dig is at the foot of the Castle\'s cliff. Cross the quad, go up through the Tanners, then down a very long flight of steps. Ask for Osric Plumb or Hester Quire.',
      'Map the upper tunnels. Find the four landmarks, name each one, and make up your mind about it: was it made, or did it grow? Press M, or the Map button, to see how much you\'ve done.',
      'All four landmarks are on the map. Find your way back to the dig, and listen as you go. Somebody\'s out there in the dark, calling hello.',
      'Everybody\'s safely out of the tunnels. Take the map to Lartha, in Divination, and decide what goes in the box marked ORIGIN. You\'ll need a good reason for it.',
      'Done. The upper tunnels are mapped, and the map\'s in a drawer in Divination with your name on it.',
    ] },
    washed: { name: 'What the sewer took', stages: [
      '',
      'Tuck Welt has lost something green down a drain in the Tanners. Ask him about it. The Tanners is up the hill from the College.',
      'Tuck\'s tortoise, Admiral, was washed down the drain. His mum says Admiral lives in Squishnestashire now, and Tuck doesn\'t believe her. Climb down through the grate in the middle of the street and look for Admiral.',
      'Admiral\'s alive. He\'s asleep for the winter in a box of straw beside Halfway\'s stove, and he mustn\'t be woken before spring. Talk to Halfway, and decide where Admiral should stay.',
      'Go back up to the Tanners, and tell Tuck.',
      'Done. Tuck paid you four copper, and a button.',
    ] },
    goose: { name: 'A goose on the hay', stages: [
      '',
      'A farmer at the last farm wants a goose taken away. Take the Forest road, out of the east side of the square.',
      'A giant goose thinks a hayrick is its egg. Go up to the lake to find out what happened to the real one, or deal with the goose at the farm.',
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
    count: ['', (S) => (S.flags.countShort ? (S.flags.countBlame === 'later' ? 'well' : 'bills') : counted(S) === 3 ? 'well' : [!(S.flags['hand:decimal'] && S.flags['hand:blink']) && 'bills', !S.flags['hand:later'] && 'well']), ''],
    petition: ['', 'hamlet', (S) => [!S.flags['pet:west'] && 'weststop', !S.flags['pet:north'] && 'northstop'], ['hamlet', 'station'], 'hamlet', ''],
    pills: ['', 'bills', 'candywood', 'patch', 'well', ''],
    goose2: ['', 'lake', 'lastfarm', ''],
    nets: ['', (S) => (S.flags.wrenUp ? 'seaside' : 'station'), 'seaside', 'seaside', ''],
    rope: ['', 'college', 'caves', 'caves', 'caves', 'college', ''],
    roaddown: ['', (S) => (!S.flags.bridged ? 'depot' : S.quests.rope >= 2 ? 'caves' : 'college'), (S) => ((S.flags || {})['met:halfway'] ? 'tanners' : 'caves'), 'board', ''],
    norecord: ['', 'college', 'college', 'board', ''], seal: ['', (S) => (S.flags['clue:parcel'] ? 'station' : 'hamlet'), (S) => [!S.flags.foldIs && 'weststop', !S.flags.thorpeIs && 'northstop'], 'hamlet', ''], complete: ['', 'board', ''], gentleman: ['', 'manor', ''],
    letters: ['', (S) => ['well', !S.flags['read:bills'] && 'bills', !S.flags['read:oldest'] && 'oldest'], 'tanners', ''],
    washed: same('tanners', 4),
    goose: ['', 'lastfarm', ['lastfarm', 'lake'], 'lastfarm', 'lastfarm', ''],
  };

  // ------------------------------------ the candy forest, and Seaside
  // Everybody here is made up. Who buys the mushrooms is open at the table, so nobody in the game knows.
  const netsEnd = (end, copper) => ({ do: (S, api) => { S.flags.netEnd = end; api.earn(copper); api.setQuest('nets', 4); if (end !== 'landed') api.shift('homesteaders', 1, 'You got the whale out of the harbour alive.'); } });
  const trainIn = [
    { who: '', say: 'Somebody unties the rope, and the net drops off the railway. Far away in the City, a flap clacks over on the departures board.', fx: 'flaps' },
    { who: '', say: 'At four o\'clock the train from the City pulls in. Only one person steps down. She\'s wearing a hat.', fx: 'depart' },
  ];
  const coast = [
    { id: 'redlady', map: 'meadow', x: 11, y: 5, dir: 0, still: true, name: 'The Red Lady', codex: 'Red Lady', faction: null,
      look: { size: 'm', skin: '#f4606a', hair: '#5e1430', top: '#c81e36', legs: '#f4606a', cut: 'long', hat: 'wide', hatCol: '#d8243c', bauble: true, dress: true, unseen: true, codex: 'Red Lady' },
      talk: [(S, api) => {
        const met = S.flags['met:redlady']; S.flags['met:redlady'] = true;
        return [
          ...(met ? [{ say: S.flags.way === 'gifted' ? 'Darling, it\'s you! Your praying\'s coming on. It\'s like handwriting, I knew it was yours straight away.' : 'You came back! Hardly anybody comes back, love. The mushrooms taste so awful.', made: true }] : [
            { who: '', say: 'Everything\'s grey here, the grass and the sky, all but her. She\'s in a short scarlet dress and a wide pointed hat that hides her face, and from the tip of it hangs a silver bauble, turning slowly. There\'s no wind.', src: 'NPC Sheets/Red Lady.md' },
            { say: 'Oh! You\'re new. I was expecting somebody else, darling. No, no, stay. You ate something you found on the ground, didn\'t you? It\'s all right, that\'s how I meet most people.', made: true, learn: ['redlady', 'moon'] },
            { say: 'I\'m the Red Lady. Sit down, if you can find any down.' },
          ]),
          askOr([
            { label: 'You look worried.', if: () => !S.flags.redWorry, then: [{ do: () => { S.flags.redWorry = true; } },
              { say: 'Do I? You can\'t even see my face. Oh, it\'s a friend of mine, darling. She\'s having an awful time, and she hasn\'t asked me for help, and I don\'t like to interfere. So I\'m standing in a field, being no use to anybody.', src: 'NPC Sheets/Red Lady.md' },
              { menu: [
                { label: '"You could just tell her you\'re here."', leave: true, then: [{ say: 'But what if I say the wrong thing, love, and she goes further off? I couldn\'t bear... "I\'m here." Hm. Well, no. I don\'t suppose that can be the wrong thing, can it?', made: true }] },
                { label: '"She\'s lucky to have you."', leave: true, then: [{ say: 'Oh, don\'t. I\'ll cry, and it\'s the wrong colour.', made: true }] },
                { label: 'Sit with her for a while.', leave: true, then: [{ who: '', say: 'You sit down beside her in the grey grass, and neither of you says anything. The bauble on her hat turns, and turns, and after a while it hangs still.', made: true }] },
              ] },
              { do: () => api.token('You kept the Red Lady company.') },
            ] },
          ]),
        ];
      }],
      shrug: 'I haven\'t any answers today, darling. Only questions and concerns.',
      about: {
        moon: { src: 'NPC Sheets/Red Lady.md', say: ['She\'s a friend, darling, and she\'s doing badly. Waning more than waxing. I shan\'t tell a stranger the rest. But if you\'re out at night, do look up at her. She likes being looked at by somebody who doesn\'t want anything.'] },
        redlady: { made: true, say: ['Who do I look after? People who eat mushrooms. People who are bleeding. People who\'d rather die than ask for help. You\'d be amazed how often I get all three at once.'] },
        party: { src: 'NPC Sheets/Red Lady.md', say: ['One of them\'s mine. She prays to me in the small hours, love, and she brings birds. I\'ve told her to go and make friends with a tree. An actual tree, with bark. It\'d do her the world of good.'] },
        ra: { made: true, say: ['He\'s a dear, and so cheerful. But you can\'t have a quiet word with the sun. There\'s no shade anywhere.'] },
        candy: { made: true, say: ['The mushrooms were here first. They think the candy\'s a phase.'] },
        college: { made: true, say: ['Somebody told me they\'re working me out on a blackboard up there. I don\'t mind. I do hope I come to something nice.'] },
      } },
    { id: 'tansy', map: 'candywood', x: 22, y: 9, dir: 0, name: 'Tansy Brittle', faction: 'homesteaders',
      look: { size: 's', skin: '#c98d62', hair: '#e6e2da', top: '#c05a7a', legs: '#5a4630', cut: 'bun', apron: true },
      talk: meet('tansy', [
        { say: 'Mind the pails! That one by your foot\'s toffee, you\'d be in it till Tuesday.', made: true },
        { say: 'I tap the trees for sap. One pail a day, and never the same tree two days running, or they sulk. Yes, you do, don\'t give me that.', learn: ['candy'] },
      ], (S) => [{ say: S.quests.pills >= 5 ? 'I\'ve had a card from the Red Line. There\'s no writing, just a drawing of somebody very big, waving.' : S.flags.tansyKnows ? 'I keep going over to the stump. In case there\'s another note.' : 'Mind the pails.', made: true }], [
        { label: 'Do you know what this is?', if: (S) => S.quests.pills === 2, leave: true, then: [
          { who: '', say: 'Tansy sniffs the pill in your hand, goes white, and sits straight down on the nearest pail. She doesn\'t check if it\'s got a lid on.' },
          { say: 'That\'s one of mine. A mushroom, off my patch. What have they DONE to it?' },
          { who: '', say: 'You tell her about a girl called Pim, who took one and couldn\'t stop laughing until Thursday.' },
          { say: 'They said it was for medicine. Every new moon there\'s a note on the stump, TEN, PLEASE, FOR THE POORLY, and a bag of money with it.', made: true, learn: ['pills'] },
          { who: '', say: 'You ask her who leaves the note.' },
          { say: 'I\'ve never seen them. I thought they were shy. I thought that was nice.' },
          { say: 'Eleven silver, for ten. They\'re worth about four. I did think, that\'s generous. I never asked what the other seven was for.' },
          { say: 'I won\'t pick another one. But the patch is still there, and anybody could find it. Would you go and see it, and do what you think\'s right?' },
          { say: 'You won\'t find it by hunting. You taste your way in, my nan taught me. Cross the syrup stream. Taste the sour tree, then the sweet tree, and nothing else in between, not a lick.', src: 'Mechanics/Items and Equipment.md#sour-patch-mushroom' },
          { do: (S, api) => { S.flags.tansyKnows = true; S.flags.tongue = ''; api.setQuest('pills', 3); } },
        ] },
      ]),
      shrug: 'I only know trees. Does it come off a tree?',
      about: {
        redlady: { made: true, say: ['I ate one of the pale mushrooms once, by mistake, and dreamed of a grey field and a woman in red. And she asked ME if I was all right. I\'ve not picked that sort since. I\'ve not pulled them up, either.'] },
        candy: { made: true, say: ['Pink sap\'s from the young trees, amber\'s from the old ones. And don\'t ever tap a mint in a frost, or you\'ve lost your pail. It\'ll not give it back.', 'City people always ask me what candy\'s made of. Tree! It\'s tree.'] },
        pills: { made: true, say: (S) => (S.flags.tansyKnows ? ['Four years, I picked those. Every new moon. I used to choose the nicest ones.'] : ['Pills? I had one once. It didn\'t agree with me.']) },
        candywood: { src: 'Lore/Places/Squishnestashire.md', say: ['There\'s three candy forests and mine\'s the best. Go to the other two and they\'ll say the same about theirs, bless them.'] },
        patch: { made: true, say: (S) => (S.flags.patchPulled ? ['It\'ll grow back. It was here before my nan, and before the trees. All you\'ve done is annoy it.'] : S.quests.pills >= 4 ? ['You left it, then. I\'m glad. I don\'t know if it\'s right, but I\'m glad.'] : ['You can look all you like, you\'ll not find it. It picks who it lets in.']) },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The trains? They only stop at the Sixth because somebody\'s uncle left a squash on the line once. They\'ve stopped there ever since.'] },
        stops: { made: true, say: ['This isn\'t the Sixth, love, that\'s the next village. We\'re just what it smells of.'] },
        geese: { made: true, say: ['One of those giant geese came here and ate a toffee tree. A whole tree! It was stuck here a WEEK. I had to work round it.'] },
      } },
    { id: 'fitch', map: 'candywood', x: 12, y: 10, dir: 3, name: 'Fitch', faction: 'homesteaders',
      look: { size: 'm', skin: '#e8b48a', hair: '#a8562a', top: '#6fae9a', legs: '#5a4630', cut: 'tuft', toffee: true },
      talk: meet('fitch', [
        { say: 'Fitch. Head of Quality Control. I taste things.', made: true },
        { who: '', say: 'There\'s toffee all down his chin.' },
        { say: 'I have to taste every tree, you see. Miss one out and it\'s not fair on the tree.' },
      ], { say: 'We\'ve had a lot of quality today.' }),
      shrug: 'Don\'t know it. I could look into it. Is it a nougat?',
      about: {
        candy: { made: true, say: ['Amber\'s the best. Then pink. Then, third, and it\'s very close, amber.', 'Nobody planted the liquorice. It just came up. We don\'t talk about it when it can hear. Come over here a bit.'] },
        pills: { made: true, say: (S) => (S.flags.tansyKnows ? ['Tansy\'s not sat down since you showed her that pill. She never does sit down, but it\'s not the same.'] : ['Somebody leaves Tansy a bag of money on the stump. I\'ve never seen who. I stayed up one night to watch, but I\'d brought some nougat, and after that I couldn\'t tell you.']) },
        patch: { made: true, say: ['I\'m not allowed near the mushroom patch. I found it once, hidden away, and one of the mushrooms called me a name. I\'ll think of something to say back. I\'m close.'] },
        candywood: { made: true, say: ['"Oh, it must be lovely, living in a candy forest." You try getting it out of a jumper.'] },
      } },
    // ------------------------------------ Seaside
    { id: 'hesper', map: 'seaside', x: 14, y: 9, dir: 0, name: 'Hesper Brack', faction: 'homesteaders',
      look: { size: 'm', skin: '#b9785a', hair: '#8c8c96', top: '#2f4f6a', legs: '#3a3a46', hat: 'cap', hatCol: '#d0a030', cut: 'long' },
      talk: [(S, api) => {
        const q = S.quests.nets || 0, met = S.flags['met:hesper']; S.flags['met:hesper'] = true;
        const hello = met ? [] : [{ say: 'If you\'re from the railway, you\'re late. If you aren\'t, have you got two hands?', made: true }];
        if (S.flags.netEnd) return [{ say: ({
          cut: 'We\'re all knitting the new net together. It\'ll be done by spring. You never saw so much wool in one room, or heard such language. It\'s dreadful. I\'m there every night.',
          float: 'I keep walking back to look at the place. A hand\'s width, she came up. A whale! I was holding the rope, and I still don\'t believe it.',
          geese: 'They\'ll be telling the one about the geese and the whale when we\'re all dead and buried. And I\'m in it! I\'m the one who shouts "Mind the GEESE!"',
          landed: 'There\'s oil for every lamp in town. It\'s a good winter. ... It\'s a good winter.' })[S.flags.netEnd], made: true }, askOr([])];
        if (q < 2) return [...hello,
          { say: 'We set the net off the point on Tuesday night, same as always. Wednesday morning, it\'s in the harbour. We never brought it in. Something dragged it.', learn: ['nets'] },
          { say: 'There\'s something big in there. It won\'t swim off and it won\'t come up. Dob gave it a poke with an oar, and it pushed the oar back. Quite politely, he says.' },
          { say: 'We ran out of things strong enough to hold the net, so we tied it to the railway. That\'s why there\'s no trains. If one leaves, it takes the net with it, and then the quay, and I\'m standing on the quay.' },
          { say: 'I\'m a pair of hands short. Nobody here\'ll row out for a look, not since they saw what happened to Dob\'s oar. Boat\'s at the end of the jetty, if you\'re willing. Row out and see what\'s in that net.' },
          { do: () => api.setQuest('nets', 2) }, askOr([])];
        if (q === 2) return [{ say: 'Still here? Boat\'s by the jetty. Row out and see what\'s in the net. And take the straight oar. Well. The straighter one.' }, askOr([])];
        return [
          { who: '', say: 'You tell them it\'s a whale, and that she\'s as long as the street. All along the quay, people stop what they\'re doing. Nobody says a word.' },
          { who: '', say: 'You tell Hesper about the old harpoon in the whale\'s back, and the name cut into it.' },
          { say: 'That\'s my gran\'s harpoon.' },
          { say: 'She said she\'d harpooned a whale as long as the street, and it towed her boat right round the point and got away with the harpoon still in it. She told everyone. Nobody believed her. I didn\'t believe her.' },
          { say: 'I\'ll be straight with you. We hunt them. We get a small one, some years, and it lights our lamps. One her size is three winters of oil.', src: 'Lore/New Squishnesta.md' },
          { say: 'And there\'s a little one waiting outside the wall. I\'m not blind. Go on, then. You\'re the one who looked her in the eye. What would you do?' },
          { menu: [
            { label: 'Cut the net, and let her go. (They lose the net)', leave: true, then: [
              { say: 'That\'s the only net we\'ve got. ... Yes. All right. Dob, fetch the big knife.' },
              { check: { stat: 'pro', dc: 6, label: 'Cut the whale free', hurt: 'The wet rope takes the skin off your palms.', planned: true, pal: 'works along the net, biting through the knots' },
                pass: [{ who: '', say: 'You saw through the first turn of net round her tail, then the second, then the third. Each one gives with a jolt you can feel right up to your shoulder.' }], fail: [{ who: '', say: 'The knife slips out of your hand and into the sea. Without a word, Dob passes you another. He\'s been holding it since you started. You cut the last of the net away.' }] },
              { who: '', say: 'It takes her a moment to realise she\'s loose. Then she\'s off, and the whole harbour drops by a foot, and before the boats have stopped rocking she\'s out past the wall.', fx: 'splash' }, { who: '', say: 'The little one races to meet her. They swim away together, and you can see it going round and round her, all the way to the horizon.', fx: 'whale' },
              netsEnd('cut', 600), { say: 'Six silver. That\'s everything in the tin. Take it. We\'ll need a new net, but if she\'d stayed, we\'d have needed a new quay.' }, ...trainIn,
            ] },
            { label: 'Float her out on runes, like a train. (They keep the net, if it works)', if: () => !!S.flags.wrenUp, leave: true, then: [
              { who: 'Wren', say: 'You want to put a rune under a WHALE?' }, { who: '', say: 'The whole quay goes quiet. Wren\'s already doing sums on their fingers, and nodding.' },
              { who: 'Wren', say: 'So, one set of runes on the net, one set on the harbour floor, and they hate each other, and up she comes! Only a hand\'s width. Then somebody just... gives her a push. It\'s a train! It\'s a train with a whale in it!', src: 'Lore/New Squishnesta.md#the-trains' },
              { check: { stat: 'int', dc: 8, label: 'Set the runes the right way up', hurt: 'A loose end of the net whips across your arm.', planned: true },
                pass: [{ who: '', say: 'The runes begin to hum. Up comes the net, streaming with water, and up comes the whale inside it, until there\'s a hand\'s width of clear air between her and the sea.', fx: 'sigil' }, { who: '', say: 'Little Dob stretches out one finger and pushes. The whale glides across the harbour and out over the wall, as smooth as the evening train.' }, { who: '', say: 'Beyond the wall, the net falls open by itself and the whale drops into the sea. They hear the splash in the next village.', fx: 'splash' },
                  netsEnd('float', 1200), { say: 'One gold and two silver. That was for a new net, and we don\'t need a new net. We\'ve still got the net! Dob, have we still got the net?', mood: 'pleased' }],
                fail: [{ who: '', say: 'One of the runes is upside down. It shoves against the net instead of the harbour floor, and the net rips from end to end like an old sheet. The town now owns a tremendous amount of string.', fx: 'sigil' }, { who: '', say: 'The whale considers the string. Then she swims away through the middle of it. Nobody had thought of that.', fx: 'whale' },
                  { who: 'Wren', say: 'That worked. That counts as working. I\'m writing down that it worked.' }, netsEnd('cut', 600), { say: 'Well, she\'s out, and out\'s what we wanted. Here\'s six silver. Don\'t ask me about the string.' }] }, ...trainIn,
            ] },
            { label: 'Blow the dinner horn. (It calls the giant geese)', if: () => api.has('horn') && !!S.flags.gooseUp, leave: true, then: [
              { say: 'Was that a tune, or are you hurt?' }, { who: '', say: 'You blow it again, and this time the sound carries for miles along the coast. Everybody waits. Somebody coughs. Somebody goes off to make tea, and brings it back, and you all drink it. An hour goes by.', fx: 'dinnerhorn' },
              { who: '', say: 'Someone up on the wall squints at the sky, and swears.', fx: 'honk' },
              { who: '', say: S.flags.eggSat ? 'One giant goose comes in low over the water, twelve feet tall, with its feet stuck out to land. It\'s heard the dinner horn, and it\'s expecting squash.' : 'Two giant geese come in low over the water, each twelve feet tall, with their feet stuck out to land. They\'ve heard the dinner horn, and they\'re expecting squash.', src: 'NPC Sheets/Untitled Goose Friend.md' },
              { say: 'Mind the GEESE!' }, { who: '', say: 'You hold out the end of the net rope and explain that the squash is out past the harbour wall. Little Dob flings a squash that way to prove it. The rope\'s snatched straight out of your hand.' },
              { who: '', say: 'Huge wings beat, the rope pulls tight, and up out of the harbour comes the net, with the whale in it. For a moment they\'re all in the air at once, goose and net and whale. You\'ll be telling people about it when you\'re ninety.', fx: 'splash' },
              netsEnd('geese', 1200), { say: 'One gold and two silver. And if anything with feathers wants feeding, it can have whatever it likes. It can have my dinner.', mood: 'pleased' }, ...trainIn,
            ] },
            { label: 'Kill the whale. (Lamp oil for three winters)', leave: true, then: [
              { who: '', say: 'Nobody argues. It\'s their work, and they\'re good at it, and they\'re quick. Hesper does it herself.' },
              { who: '', say: 'Outside the wall, the little whale swims up and down until it\'s too dark to see. In the morning it isn\'t there.', fx: 'whale' }, { do: () => api.overnight() },
              netsEnd('landed', 2000), { say: 'Two gold. That\'s your share, and it\'s fair.' }, { who: '', say: 'Hesper\'s sitting with her gran\'s harpoon across her knees, scrubbing off the rust. She doesn\'t look up.' }, ...trainIn,
            ] },
            { label: 'Let me think.', leave: true, then: [{ say: 'Think fast, then. She\'s nearly done in, and so\'s that rope.' }] },
          ] },
        ];
      }],
      shrug: 'No idea. Ask me about boats, or ask me about the sea.',
      about: {
        ra: { made: true, say: ['Him with the bird\'s head, in the deckchair on the beach? He\'s no trouble. He waved at our nets and dried the lot. He can stop as long as he likes.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['Gran\'s harpoon is over my fireplace. I\'ve carved in the date she lost it, and the date it came back.'] : ['Whatever\'s in there, it\'s shifted the quay. By a yard! That quay\'s stood since they built the Station. I measured it, and then I went back and measured it again.']) },
        seaside: { made: true, say: ['The railway came up with "Seaside". They needed something to put on the front of the train. Nobody asked us. We only ever called it home.'] },
        sand: { src: 'Sessions/Session Four.md', say: ['The barrels? We leave them be. They\'re on the quay every morning, and nobody knows how. Ivo Lugg sees them onto the train, so ask him. It\'s not our sand. We\'ve got a whole beach of our own.'] },
        trains: { made: true, say: ['They take our fish up to the City, and they bring us back visitors. Pound for pound, it comes out about even.'] },
        bramblebeard: { src: 'Sessions/Session Four.md', say: ['Bramblebeard? He runs his own trains out here at night. Always gives us a wave. Never been in a boat in his life, that man, and you didn\'t hear it from me.'] },
        war: { made: true, say: ['They came to take our boat, for the war. I said, why, are you planning to fight the sea? And the fellow wrote it down.'] },
        geese: { made: true, say: ['Those giant geese? No. Not on my quay.'] },
      } },
    { id: 'dob', map: 'seaside', x: 10, y: 9, dir: 1, name: 'Dob', faction: 'homesteaders',
      look: { size: 'xl', skin: '#d9a273', hair: '#5a3a2a', top: '#c9b48a', legs: '#4a4a56', beard: '#5a3a2a' },
      talk: meet('dob', [
        { say: 'I pushed the oar down at it. It pushed the oar back up.', made: true },
        { who: '', say: 'You wait for the rest of the story. Dob watches the sea. A gull goes by.' },
      ], (S) => [{ say: S.flags.netEnd === 'landed' ? 'My girl\'s not speaking to me. She\'ll come round. ... She will.' : S.flags.netEnd ? 'Whale said thank you. I was there.' : 'Not scared. Giving it a bit of room, that\'s all. Manners.', made: true }]),
      shrug: 'Mm.',
      about: {
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['Big whale, that. ... Wasn\'t she?'] : ['Water\'s warm, just over the net. You can feel it with your hand. ... I did.']) },
        seaside: { made: true, say: ['It\'s got a front and a back. This is the front.'] },
        sand: { made: true, say: ['I\'ve carried those barrels. Heavy one day, light the next. ... Depends what\'s on my mind.'] },
      } },
    { id: 'littledob', map: 'seaside', x: 12, y: 4, dir: 1, still: true, name: 'Little Dob', faction: 'homesteaders',
      look: { size: 's', skin: '#d9a273', hair: '#5a3a2a', top: '#d0a030', legs: '#4a4a56', cut: 'tuft' },
      talk: [(S) => (S.flags.netEnd === 'landed' ? [{ who: '', say: 'Little Dob looks at you and doesn\'t say anything. Then she turns back to the patch of sea where the little whale used to be.', made: true }] : [
        { say: S.flags.netEnd ? 'She went THAT way. I\'m standing exactly here so I\'ll be the first one to see her when she comes back.' : 'The thing in the net SINGS. Dad says it\'s only the chain creaking, but it knows loads of tunes. A chain would only know one.', made: true, learn: ['nets'] },
        { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }])],
      shrug: 'Shh. I\'m listening.',
      about: {
        squirrel: { made: true, say: ['I\'m not allowed a squirrel on the boat. I\'m not allowed anything on the boat that\'s cleverer than Dad.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['I gave the whale a name. It\'s a secret. It\'s Brack.'] : ['Shh. There\'s two of them singing. There\'s one in the net, and there\'s one outside the wall. The outside one doesn\'t know the words yet.']) },
        seaside: { made: true, say: ['When it\'s foggy, I\'m in charge of the bell. ME. I\'ve only fallen in once, and I still rang it on the way down.'] },
        geese: { made: true, say: (S) => (S.flags.netEnd === 'geese' ? ['The geese and the whale. BEST DAY.'] : ['Are the giant geese as big as everybody says? I could ride one. I could.']) },
      } },
    { id: 'lugg', map: 'seaside', x: 20, y: 9, dir: 0, name: 'Ivo Lugg', faction: 'mechanics',
      look: { size: 'd', skin: '#e8b48a', hair: '#3a2a3c', top: '#4a5a4a', legs: '#33333e', specs: true, hold: 'ledger', hat: 'cap', hatCol: '#4a5a4a' },
      talk: meet('lugg', [
        { say: 'Ivo Lugg, harbour clerk. What comes in goes on this side of the page, what goes out goes on that side, and if the two sides match, I\'ve done my job properly.', made: true },
        { say: 'They don\'t always match. It\'s only the sand. It\'s only ever the sand.', learn: ['sand'] },
      ], { say: 'What comes in, and what goes out. It\'s all here in the ledger, every bit of it.' }),
      shrug: 'I haven\'t got a column for that.',
      about: {
        sand: { src: 'Sessions/Session Four.md', say: ['It belongs to the College. It\'s all paid for, I\'ve got the receipts. But the barrels are already on the quay when I arrive in the morning, and I\'ve never once seen who brings them. Or what brings them.', 'I count thirty-nine barrels. Then a Munchkin comes to collect them, long moustache, goatee, and he counts forty. So forty goes in the book. Every week! Every single week since I started!', 'So somebody\'s paying for a barrel that doesn\'t exist. I asked him who I ought to report it to, and he said, "Well, exactly."'] },
        nets: { made: true, say: (S) => (S.flags.netEnd === 'landed' ? ['One whale, under "In". There\'s nothing to put under "Out". I didn\'t like writing it.'] : S.flags.netEnd ? ['In, one whale. Out, one whale. It\'s the only entry that\'s balanced all week. Look at it. Isn\'t that beautiful?'] : ['I\'ve put it under "In". One... something. I\'ve left "Out" empty for the moment. I\'m rather hoping to fill it.']) },
        trains: { made: true, say: ['There\'s the official train, and that\'s in my book. Then there are the ones that come at night, and those aren\'t in my book, and I\'m usually in bed, and I haven\'t enquired.'] },
        college: { made: true, say: ['The College pays for its sand on the day. Every time, on the day. You\'d think I\'d be pleased.'] },
        seaside: { made: true, say: ['A hundred and ninety people, forty boats and one hill. I honestly can\'t see what the visitors come for. I couldn\'t live anywhere else, mind you. I tried to imagine it once, and I had to sit down.'] },
      } },
    // He has many aspects, so one more on a beach moves nobody.
    { id: 'ra', map: 'seaside', x: 31, y: 12, dir: 0, still: true, prop: 'radeck', name: 'Ra', faction: null,
      look: { size: 'l', skin: '#d08a3c', hair: '#ffc83c', top: '#fffaf0', legs: '#fffaf0', cut: 'short', codex: 'Ra' },
      talk: [(S, api) => {
        const met = S.flags['met:ra'], q = S.quests.ices || 0, night = S.clock % 24 >= 19 || S.clock % 24 < 6, day = Math.floor(S.clock / 24); S.flags['met:ra'] = true;
        return [
          ...(met ? [{ say: night ? 'Sun\'s down, dude, I\'m off duty! Come and sit on the sand with me.' : 'You came BACK! Sit, sit! The sand\'s lovely and warm just here!', made: true, mood: 'pleased' }] : [
            { who: '', say: 'It\'s December all the way along the beach, grey and raw, right up to one deckchair, where it\'s July. Stretched out in it is a golden man with the head of an eagle, sipping a drink with a paper parasol in it.', made: true, learn: ['ra', 'lenses'] },
            { say: 'Hey, little one! Sit down, sit down! I\'m Ra! I\'m the sun! Well, this is one aspect of me. The rest is up there, working.', src: 'NPC Sheets/Ra.md' },
          ]),
          askOr([
            { label: 'Can I get you anything?', if: () => !q, leave: true, then: [
              { say: 'An ICE! Dude, yes! There\'s a man with a cart, just over there. I\'ve tried to buy one three times, and every time I walk up he\'s switched to soup. Lovely man. I don\'t want soup.', made: true },
              { do: () => api.setQuest('ices', 1) },
            ] },
            { label: 'Give him the ice.', if: () => q === 2, leave: true, then: [
              { who: '', say: 'You peel off the first towel, then the second, then the third, then the fourth. The sun god takes the ice in both hands and holds it, for about as long as it takes to blink.', made: true },
              { who: '', say: 'Then he\'s holding a stick.' },
              { say: 'It was COLD! Was that vanilla? There was something in it! Something good! Are they always cold?', mood: 'pleased' },
              { do: () => { api.take('rasice'); api.setQuest('ices', 3); api.heal(4); api.token('You bought an ice for the sun.'); } },
              { who: '', say: 'Ra pats you on the shoulder, and the warmth goes right through you, down to your socks. There was an old bruise you\'d forgotten all about. It\'s gone.' },
            ] },
            { label: 'Sit in the sun for a while.', if: () => S.flags.raDay !== day, then: [
              { do: () => { S.flags.raDay = day; api.heal(1); } },
              { who: '', say: 'You dig your feet into the warm sand beside Ra. Neither of you says anything for a long time, and when you get up again, nothing aches.', made: true },
            ] },
            { label: 'Could you come and light something for me?', then: [
              { say: 'I am often asked, and it is kind of you to ask me. But I will not be one person\'s light source. I said the same to the last one. I am in the sky every day, and I am free.', src: 'NPC Sheets/Ra.md' }, { who: '', say: 'Ra points straight up. You follow his finger, right into the sun, and regret it.' },
            ] },
          ]),
        ];
      }],
      shrug: 'No idea, dude. What does it look like from the top?',
      about: {
        moon: { src: 'Sessions/Session Five.md', say: ['The Moon. Yeah. We went out, once. It ended badly. I\'m on holiday, dude. I\'m not doing the Moon on my holiday.'] },
        ra: { src: 'NPC Sheets/Ra.md', say: ['I have many aspects. This is one of them. There is another at the College, I think. I put only a little of myself into each, because it would be rude to arrive all at once. This one is mostly for holidays.', 'Now and then, people wonder if they could kill me. Nobody big enough has had a go in ages. It\'s kind of a weird thing to bring up, you know? Anyway! How\'s the water?'] },
        lenses: { src: 'Sessions/Side Session - Alistrassa\'s Lenses.md', say: ['FIFTY-ONE! In a ROW! I kept the beat with my own heart, dude, and I never missed! Best party I ever worked!'] },
        snarfa: { made: true, say: ['Snarfa! Snarfa phones me just to chat! You know what everybody else wants? A good harvest. I promised him, whenever he wants me, I\'ll pick up. So. Any time now.'] },
        party: { made: true, say: ['I left early, once, and one of those travellers was standing in the way. It was an accident. He got better! ... I didn\'t think I\'d still be thinking about it.'] },
        seaside: { made: true, say: ['I\'ve looked down at this sea every day there\'s been a sea, and I never put my feet in it till now. Dude. It\'s WET.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd ? ['The big one? I saw her. I waved. I think she waved back.'] : ['There is something very big in that net. I can see it from the sky. It is not angry. It is a long way from home.']) },
        sky: { made: true, say: ['Why does everybody look at ME? It was NIGHT! I only do days! Ask anyone!'] },
        college: { made: true, say: ['I like the College! I burned a hole in it once, and they were so nice about it. They\'ve asked me to keep off the lawn, though. I guess it\'s new grass.'] },
      } },
    { id: 'pomfret', map: 'seaside', x: 36, y: 11, dir: 2, still: true, name: 'Mr Pomfret', faction: null,
      look: { size: 'l', skin: '#f0cfae', hair: '#8a8f98', top: '#f0e6e6', legs: '#c86a7a', apron: true, hat: 'straw', beard: '#8a8f98' },
      talk: meet('pomfret', [
        { say: 'ICES! LOVELY ICES! ... Yes, I know it\'s December. I\'ve sold two since October, and one of those was to me. It\'ll pick up, though.', made: true },
      ], { say: 'ICES! ... No? No.' }, [
        { label: 'Buy an ice. (10 copper)', then: [(S, api) => (api.pay(10) ? [{ who: '', say: 'It\'s vanilla, and it\'s colder than the wind. You eat every last bit of it, gazing out to sea like a person who meant to buy an ice in December.', made: true }, { say: 'That\'s THREE I\'ve sold!', mood: 'pleased' }] : [{ say: 'I\'d give you one, only I tried free ices, and it frightened people off. You come back with ten copper, and we\'ll do it properly.' }])] },
      ]),
      shrug: 'Haven\'t the faintest, I\'m afraid. I could put it in a cone for you?',
      about: {
        ra: { made: true, say: ['Oh, I\'ve nothing against the gentleman. Beautiful manners. It\'s only that when he strolls over to say hello, I stop having ices. And then I\'m just a man with a wet cart.'] },
        seaside: { src: 'Sessions/Session Five.md', say: ['They save up for years, some of them, and then they step off the train and just stand there, looking at the sea. I won\'t try to sell them anything for the first ten minutes. It does cost me. But you couldn\'t, could you?'] },
        nets: { made: true, say: ['I threw an ice in, you know, for whatever was in the net. I think it went down well.'] },
        candy: { made: true, say: ['My butterscotch? I get it from a gentleman with a beard. It comes at night. Well, so does he. Did I say a beard? Forget the beard.'] },
        sky: { made: true, say: ['The sea went white as well, right out to the horizon. I was standing here with the cart, and I\'ve never seen anything like it. Didn\'t sell a thing.'] },
      } },
    { id: 'wrensea', map: 'seaside', x: 29, y: 20, dir: 2, still: true, when: (S) => S.flags.wrenUp && !S.flags.wrenBack, name: 'Wren', faction: 'college',
      look: { size: 'm', skin: '#a9764f', hair: '#2a1c24', top: '#6a7a4a', legs: '#4a4a3a', cut: 'tuft', specs: true },
      talk: [(S) => [{ say: S.flags.netEnd === 'float' ? 'I put a rune on a WHALE. The College is going to be telling me off for a month. There\'ll be a letter and everything. I\'m going to frame it.' : S.flags.netEnd ? 'Well, that\'s all my rope used up. I\'m going to look at the sea for ten minutes, and then I\'ll take the trolley back. Ten whole minutes.' : 'Somebody\'s tied a net to the end of my railway, and the net\'s got the sea in it. And it\'s a good knot. I\'ve had a go at it. It\'s a really, really good knot.', made: true }, { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }]],
      shrug: 'I only do runes, sorry. Does it glow?',
      about: {
        nets: { src: 'Lore/New Squishnesta.md#the-trains', say: (S) => (S.flags.netEnd ? ['I keep wondering about it. I hope it\'s having a nice day, wherever it is.'] : ['How heavy is it? No, actually, it doesn\'t matter. Runes\'ll lift a cabbage, they\'ll lift a house, they don\'t mind. You just need two that can\'t stand each other.', 'I\'ve got a box of spare runes with me, as it happens. Full box. Just, you know. If it came up.']) },
        seaside: { made: true, say: ['Nine years I\'ve kept the runes bright on this line, and I\'ve never once got off at the end of it. I just turned round and went back. I don\'t know why.'] },
        trains: { src: 'Lore/New Squishnesta.md#the-trains', say: ['The railway ends at this buffer. This one here. And so do I, so if it\'s past the buffer, you\'ll have to ask somebody else. Sorry.'] },
      } },
    { id: 'plumesea', map: 'seaside', x: 36, y: 8, dir: 3, still: true, away: true, when: (S) => !!S.flags.netEnd, name: 'Mrs Plume', faction: 'homesteaders',
      look: { size: 'm', skin: '#c98d62', hair: '#4a3626', top: '#5fb0a8', legs: '#3a6a78', robe: true, hat: 'straw', cut: 'bun' },
      talk: [(S) => {
        const met = S.flags['met:plumesea']; S.flags['met:plumesea'] = true;
        return [...(met ? [{ say: 'Still looking, dear. I haven\'t had my money\'s worth yet. I\'ll tell you when I have.', made: true }] : [
          { who: '', say: 'A woman is standing right where the wet sand starts, gazing out to sea. She doesn\'t turn round when you walk up.', made: true }, { say: 'It just keeps going. I thought you\'d be able to see the other side. Nobody ever said...' },
          { who: '', say: 'You stand beside her and look at it too. It seems to be what people come here to do.' }]), { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }];
      }],
      shrug: 'I don\'t know, dear. I\'m on my holidays.',
      about: {
        seaside: { src: 'Sessions/Session Five.md', say: ['I saved up for four years to see this. I\'d have done eight.'] },
        war: { made: true, say: ['I found this shell for my husband, dear. It\'s got a piece missing. He says that\'s all right, so has he, since the war. He was joking. I think he was joking. ... Feel how smooth it is.'] },
        trains: { made: true, say: ['I had a window seat, the whole way here.'] },
        nets: { made: true, say: (S) => (S.flags.netEnd === 'landed' ? ['I came down by the other steps today, dear, so I wouldn\'t have to see what they\'d done to her. I\'m only a visitor. It\'s not my place to say. ... They\'re very nice steps.'] : ['A whale went by, ever so far out, and blew! I waved to it. I had the hat on, the good one, so it was quite an occasion.']) },
      } },
  ];

  // ------------------------------------ under the City
  // Lartha is canon, and so is her desk. Everybody else is made up. What people in the City know about the caves is narrow, and it stays that way.
  const SPOTS = {
    stair: { at: [8, 7], none: 'the stair', fact: 'somebody cut it, and left chisel marks.' }, blue: { at: [8, 22], none: 'the blue cave', fact: 'the mushrooms grow in rows. But then, damp runs in rows as well.' },
    post: { at: [39, 7], none: 'the post', fact: 'somebody put it there. That doesn\'t tell you who made the cave.' }, crack: { at: [40, 21], none: 'the crack', fact: 'the floor split by itself. The two edges still fit together.' },
  };
  const spotIds = Object.keys(SPOTS), drewIt = (S, id) => S.flags['spot:' + id] !== undefined, allDrawn = (S) => spotIds.every((id) => drewIt(S, id));
  const spotName = (S, id) => S.flags['spot:' + id] || SPOTS[id].none;
  const named = (S) => spotIds.filter((id) => S.flags['spot:' + id]).length;
  const plans = {
    tunnels: { name: 'The upper tunnels', item: 'sheet',
      spots: (S) => spotIds.filter((id) => drewIt(S, id)).map((id) => ({ at: SPOTS[id].at, name: S.flags['spot:' + id] || 'Not named' })).concat(S.flags.heartTold ? [{ at: [45, 14], name: 'The way down' }] : []),
      note: (S) => (S.quests.rope === 3 ? `Landmarks drawn: ${spotIds.filter((id) => drewIt(S, id)).length} of 4. The way in is at the bottom.` : 'The way in is at the bottom.') },
  };

  // ------------------------------------ the main story, chapter one
  // What was here before the City, and who took it off the map? Canon: Munchkinland, the Ceding, the Millbanks, Brightwater, "of no interest",
  // and Feast Week being older than the Families. Made up: the road down, the signpost, the walled-up stair, and the Tibbles' chair.
  // Each thing you find out is a clue. Some are flags (`api.clue`), and some are how well you looked something over.
  const reads = (S, api) => api.sees() || api.has('labels'); // the old writing
  const clues = {
    post: 'There\'s a signpost in the tunnels, in small square letters that you can\'t read. You\'ve copied them down.',
    toast: 'There\'s a bolted iron gate at the bottom of the tunnels. Somebody behind it was making toast.',
    slippers: 'Somebody in slippers went past Bunt in the dark, and told him to mind the step.',
    crumbs: 'Somebody sits on the flat stone in the blue cave, and eats toast.',
    wick: 'Wick counted two lamps in the tunnels, and only one of them was Wick\'s.',
    minute: 'Corrections answers every letter in less than a minute.',
    hook: 'Corrections is a hook in the tube room. An old chit answers every letter about a place that isn\'t on the map, and says there\'s no record of it. E. Pettifer wrote it, ninety years ago.',
    page: 'E. Pettifer hung up a second chit as well: page thirty-one of the College\'s atlas is to be kept blank, for as long as somebody pays for it.',
    heavier: 'Enid Pettifer borrowed the atlas for a whole winter, and it was heavier when she brought it back.',
    houses: 'Hamlet\'s seal had three houses on it, and Hamlet\'s only got one street.',
    parcel: 'The Council told Hamlet to send its seal back. Hamlet sent it, and the Council says it never came. All the post goes through the Station.',
    worn: 'The seal was in with the dead letters at the Station, stamped NO SUCH TOWN. It has three names on it: HAMLET, and M LL R F LD, and T LLY TH RP.',
    fold: 'The bell at the end of the West Line says I CALL MILLER FOLD.',
    thorpe: 'Under all the paint, the post box at the fourth stop on the North Line says TALLYTHORPE POST.',
    names: 'Page thirty-one has no ink on it, but Enid Pettifer went over it with a dry pen. MUNCHKINLAND. THE BRIGHTWATER. HAMLET, A TOWN. MILLER FOLD. TALLYTHORPE. And a lot more.',
    paid: 'Every Feast Week for ninety years, a gentleman has paid the College twelve gold to keep one page blank.',
    labels: 'Halfway writes all her labels twice, once in ordinary letters and once in small square ones, like the ones on the signpost.',
  };
  /** What you have on Halfway: [label, and what she does about it]. */
  const caught = (S, api) => [
    api.sees() && ['I can read that signpost.', { say: 'Well, of course you can, dear. It\'s for you.' }],
    S.flags['clue:labels'] && ['That signpost has the same writing on it as your labels.', { who: '', say: 'She looks at the shelf. She looks at you. Then she sits down.' }],
    S.flags['clue:slippers'] && ['Somebody in slippers told Bunt to mind the step.', { who: '', say: 'You both look down at her feet. They\'re very nice slippers.' }],
    (S.flags['look:post'] === 0 || S.flags['clue:crumbs']) && ['You left some toast in the tunnels.', { say: 'So THAT\'S where it went.' }],
    S.flags['look:post'] >= 3 && ['There\'s fresh soot on that signpost, and there\'s soot on your sleeve.', { who: '', say: 'She whips the sleeve behind her back, like a child with jam on it.' }],
  ].filter(Boolean);
  const roadFound = (S, api) => {
    const f = S.flags, look = f['look:post'], brick = f['look:stair'] === 0 || f['look:stair'] >= 3;
    if (f['clue:told']) return ['The signpost says MUNCHKINLAND, and how far, and MIND THE STEP. People from below used to follow it up for Feast Week.', 'Halfway keeps it clean, in case any of them still come.',
      f['clue:cloth'] ? 'The Tibbles\' good tablecloth was a present from below. It says so round the hem.' : 'A family called Tibble always kept a chair for Halfway\'s gran.', 'The stair at the top of the road was walled up, in red brick, from the other side. Nobody\'s said who by.'];
    return [f['clue:post'] && (reads(S, api) ? 'The signpost says MUNCHKINLAND, and how far, and MIND THE STEP.' : clues.post),
      f['clue:post'] && 'Everything else down there is furry with moss. Somebody scrapes the letters clean.', look >= 2 && 'The signpost faces people who are climbing up from below.', look >= 3 && 'There was fresh soot in the lamp socket on top of it.',
      look === 0 && 'Somebody dropped a piece of toast beside it. It was still warm.', ...['crumbs', 'wick', 'slippers', 'toast', 'labels'].map((id) => f['clue:' + id] && clues[id]), brick && 'The stair in the tunnels stops at a wall of red brick, and it was built from the other side.'].filter(Boolean);
  };
  const story = (S) => ({ question: 'What was here before the City, and who took it off the map?',
    next: !S.quests.roaddown ? 'An old Munchkin on the west side of the square, by the river, is shouting at a map. Find out what\'s wrong with it.'
      : S.quests.roaddown >= 4 && !S.quests.norecord ? `Osk Tibble's been thinking, and he wants to see you. ${S.flags.whoClimbs === 'down' ? 'He\'s on the west side of the square by day, and down at Halfway\'s at night.' : 'He\'s on the west side of the square.'}` : '' });
  const hail = [{ do: (S) => { S.flags.hailed = true; } }, { who: '', say: 'On the west side of the square, by the river, an old Munchkin in a red cap is shouting at a map. He sees you looking, and beckons.', made: true }];

  /** The old writing, up in the City. Anybody from below can read it, and so can anybody with Halfway's labels. */
  const OLD = {
    bills: { dim: 'Under the paint, there\'s an older line in small square letters. You can\'t read them.', say: 'Under the paint, there\'s an older sign, in small square letters. DOWNSTAIRS, THIS WAY. MIND THE STEP. So there was a step, once.', note: 'The sign in Bill\'s block used to say DOWNSTAIRS, THIS WAY. MIND THE STEP.' },
    well: { dim: 'A line of small square letters runs round inside the rim, worn nearly flat. You can\'t read them.', say: 'A line of small square letters runs round inside the rim. TAKE WHAT YOU NEED. THEN TAKE A BIT MORE. LEAVE SOMETHING FOR DOWNSTAIRS, BEHIND THE THIRD STONE.', note: 'The Well says TAKE WHAT YOU NEED. THEN TAKE A BIT MORE. LEAVE SOMETHING FOR DOWNSTAIRS, BEHIND THE THIRD STONE.' },
    oldest: { dim: 'Small square letters are cut along the front of it. You can\'t read them.', say: 'Small square letters are cut along the front of it. COME IN. TAKE YOUR SHOES OFF. YOU\'VE COME A LONG WAY.', note: 'The stone in the oldest street says COME IN. TAKE YOUR SHOES OFF. YOU\'VE COME A LONG WAY.' },
  };
  const inscription = (id) => [(S, api) => {
    if (!reads(S, api)) return [{ who: '', say: OLD[id].dim, made: true }];
    const fresh = !S.flags['read:' + id]; S.flags['read:' + id] = true;
    return [{ who: '', say: OLD[id].say, made: true, fx: 'page' }, ...(fresh && id !== 'well' ? [{ do: () => api.token('Somebody wrote that for a visitor.') }] : [])];
  }];

  /** Osk Tibble, who is the Old Munchkin until he tells you his name. */
  function oskTalk(S, api) {
    const q = S.quests.roaddown || 0, met = S.flags['met:oldmunchkin']; S.flags['met:oldmunchkin'] = S.flags.hailed = true;
    const start = [
      { say: 'Good. Now, my gran used to say there was a road went down, under where the Castle is, and folk came up it to see us. She said it had a signpost. I thought that was just to get me to eat my soup.', made: true },
      { say: 'But if there\'s a signpost, there\'s something written on it. The College is digging about down there now, and they want somebody to draw the tunnels. It\'s on that Board. A STEADY HAND, it says.', mark: ['college', 'caves'], learn: ['dig'] },
      { say: 'Osk Tibble. That\'s who you\'re looking for, when you\'ve found it. I\'ll be here.' },
      { do: () => { S.heard['name:oldmunchkin'] = 1; api.setQuest('roaddown', 1); } },
    ];
    const ask = [
      { label: 'I\'ll look for it. (Start the main story)', if: () => !S.quests.roaddown, leave: true, then: start },
      { label: 'Who took it off the map?', if: () => !S.flags.askedWho, then: [{ do: () => { S.flags.askedWho = true; } }, { say: 'I\'d give my good boots to know. One day there\'s a new border, and the next day there\'s a new map, and nobody ever put their name to either of them.', made: true, learn: ['ceding'] }] },
    ];
    const hello = q >= 4 ? [{ say: S.flags.whoClimbs === 'down' ? 'Three hundred and nineteen steps, down to hers. I\'ve counted them every night. Don\'t you let anybody tell you 311.' : 'She\'s up here most nights now. She says the river\'s too loud. I said, it\'s a RIVER.', made: true }]
      : q === 3 ? [{ say: 'You\'ve got a face like you\'ve found something.', made: true }] : q ? [{ say: 'Anything? No? Well, it\'s been lost a long time. It can have another afternoon.', made: true }]
        : met ? [{ say: 'It\'s still the Brightwater, whatever they tell you. And that\'s still Munchkinland, whatever they\'ve printed on it.' }]
          : [{ say: 'You\'ve got young eyes. What does it say there, by my thumb?', made: true }, { who: '', say: 'He\'s got the official map of the City spread out on his knees. South of the square there\'s a big empty patch, with three words printed on it: of no interest.', mark: ['redline'], src: 'Lore/Places/The Red Line.md' },
            { say: 'That\'s Munchkinland. I was born there. They\'ve called this river the Squish, and it\'s the Brightwater, and I let that go. But you can\'t be born in "of no interest".', src: 'Lore/Places/The River Squish.md' }];
    const wants = q || (met && S.flags.oskAsked) ? [] : [{ do: () => { S.flags.oskAsked = true; } }, { say: 'I wrote to the College about it. They were ever so polite. They\'ve "no record of any such place", they said, only what Munchkins say. And Munchkins would.', made: true },
      { say: 'So find me one place where it\'s written down by somebody else. Somebody who\'d nothing to gain by it. I\'d like to see that before I go.' }];
    return [...hello, ...wants, { menu: [...ask, ...oskChapters(S, api),
      { label: 'I\'ve found a signpost, but I can\'t read it.', if: () => q === 2 && !reads(S, api) && !S.flags.oskSquare, then: [{ do: () => { S.flags.oskSquare = true; } }, { say: 'What\'s the matter with it?', made: true }, { who: '', say: 'You show him the small square letters that you copied down.' }, { say: 'That\'s not writing. That\'s a pattern. Gran had a tablecloth with that on.' }, { say: 'Somebody must know what it\'s for, though. You find me whoever looks after it.' }] },
      { label: 'I\'ve found a signpost. It says MUNCHKINLAND.', if: () => q === 2 && reads(S, api) && !S.flags.oskSquare, then: [{ do: () => { S.flags.oskSquare = true; } }, { say: 'And who put it there? They\'ll ask me that, you know. They\'ll say it was me, with a chisel.', made: true }, { say: 'You find me whoever looks after it.' }] },
      { label: 'It was written down, and not by a Munchkin.', if: () => q === 3, leave: true, then: oskTold },
      { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
    ] }];
  }
  const oskTold = [
    { who: '', say: 'You read him what it says on the signpost. MUNCHKINLAND, and how far, and MIND THE STEP.', made: true, fx: 'page' }, { say: 'Read me the first word again.' }, { who: '', say: 'You read him the first word again.' },
    { say: 'And who\'d want to put that down THERE?' }, { who: '', say: 'People who were coming up for Feast Week, you say. One of them always came to the same house. There was a family by the river who kept a chair for her, and their name was Tibble.' },
    { say: 'Gran\'s chair. Nobody was allowed to sit in it. "That\'s for Downstairs," she\'d say. We thought she meant the DEAD. We used to wish it good night.' },
    { who: '', say: 'He\'s off up the bank before you can say anything else. He comes back with a kitchen chair under one arm and a folded tablecloth under the other.' },
    { say: 'And it always had to have the good cloth on. That\'s hers. She wouldn\'t let anybody wash it, on account of the pattern.' },
    { who: '', say: 'It isn\'t a pattern. All the way round the hem, in red thread, there are small square letters.' },
    { menu: [{ label: 'Read it to him.', leave: true, then: [
      { who: '', say: 'TO THE TIBBLES OF MUNCHKINLAND, WITH THANKS FOR THE CHAIR.', fx: 'page' }, { do: (S) => { S.flags['clue:cloth'] = true; } },
      { who: '', say: 'Osk sits down in the chair that nobody was allowed to sit in.' }, { say: 'That was in my drawer.' }, { say: 'All those letters I wrote. And it was in my DRAWER. We had our TEA off it!' },
      { who: '', say: 'He laughs so hard that he has to hold on to your arm. It takes him a while to stop, and then he wipes his eyes on his cap.' },
      { who: '', say: 'So you tell him the rest: that her granddaughter came up to look for them, and somebody told her there was no such place, and she\'s been sitting at the bottom of a ladder ever since.' },
      { say: 'She\'s down there NOW? On her own? In FEAST WEEK?' },
      (S, api) => [{ say: api.has('map') ? 'Right. Give me that map of yours. And a pen.' : 'Right. You\'d better have this map. I know what it says. And give me a pen.' }, { do: () => { if (!api.has('map')) api.give('map'); S.flags.oldName = true; } }],
      { who: '', say: 'He crosses out "of no interest", and he takes his time about it. Then he writes MUNCHKINLAND right across the empty patch in purple ink. Then he does the river.', fx: 'ink' },
      { say: 'Now. One of us has got to do those stairs, her or me. You\'ve met her. What do you think?' },
      { menu: [
        { label: 'She should finish the climb. (Halfway comes up to the square every night)', leave: true, then: oskEnd('up', [
          { who: '', say: 'You go down and ask her. She says no. She says it twice more while she\'s hunting for her shoes.' },
          { who: '', say: 'It\'s properly dark by the time she comes along the river bank, holding on to your arm, in a pair of shoes that have been in a box for forty years. She looks at the river, and the square, and all the lit windows.' }, { do: (S, api) => api.settle() },
          { who: 'Halfway', say: 'Is this it?' }, { say: 'This is it. It\'s gone downhill.' }, { who: '', say: 'He gives the chair a wipe with his cap and pulls it out for her.' }, { who: 'Halfway', say: 'Oh, I should have brought something.' }, { say: 'Your gran sent a tablecloth. Sit down.' },
        ]) },
        { label: 'You should see that signpost. (Osk goes down to Halfway every night)', leave: true, then: oskEnd('down', [
          { who: '', say: 'He won\'t let you take even one leg of the chair. He carries it through the Tanners and down every step of the cliff by himself.' },
          { who: '', say: 'At the signpost he puts it down. He can\'t read a word of the writing, so he goes along it with one finger while you tell him what each letter is. When he gets to the end, he goes back and does it again.' },
          { say: 'That\'s not my handwriting.' }, { do: (S) => { S.flags.gateOpen = true; } }, { do: (S, api) => api.travel('sewer', 28, 20, 3, 'He picks up the chair again, and you show him the way to the gate.') },
          { who: 'Halfway', say: 'Feet!' }, { who: '', say: 'Osk wipes his feet.' }, { say: 'I\'ve brought your gran\'s chair back.' }, { who: '', say: 'She looks at it until the toast starts to burn.' }, { who: 'Halfway', say: 'You\'ll be a Tibble, then.' },
        ]) },
      ] },
    ] }] },
  ];
  function oskEnd(who, steps) {
    return [{ do: (S, api) => { api.untilDark(); S.flags.whoClimbs = who; } }, ...steps,
      { do: (S, api) => { api.setQuest('roaddown', 4); api.shift('families', 1, 'You put Munchkinland back on the map.'); } },
      { who: '', say: who === 'up' ? 'You leave them to it. When you look back they\'re arguing about the river.' : 'You leave them to it. She\'s found a second cup from somewhere.' }];
  }

  // ------------------------------------ the main story, chapters two to five
  // Two: the College. Three: Hamlet and the railway. Four: the Millbanks. They can be done in any order, and five needs all three.
  // Canon: the Ceding, and that the Millbanks brokered it; Hamlet's lost township; chits, which do exactly what they say; villages with no names,
  // and a railway that keeps them apart. Made up: Enid Pettifer and page thirty-one, the seal with three houses on it, the promise in the folio,
  // and what the villages used to be called (Miller Fold and Tallythorpe are the Cartographer's). Nothing here says who anybody at the table is
  // working for, or explains the figures that change.
  const has = (S, id) => S.items[id] > 0, foundIn = (S, ids) => ids.filter((id) => S.flags['clue:' + id]).map((id) => clues[id]);
  const step = (S, id) => S.quests[id] || 0;
  /** Osk's three places to start. */
  const oskThree = [
    { say: 'I\'ve been lying awake. The cloth was in my own drawer, so that\'s my fault. But the College told me there was "no record". So either they never looked, or they looked.', made: true },
    { who: '', say: 'He gives you a bundle of letters, tied up with string. There\'s one for every spring since he learned to write a cross one.' },
    { do: (S, api) => { if (!api.has('oskletters')) api.give('oskletters'); } },
    { look: { id: 'letters', label: 'Look through the letters', none: 'They all say the same thing. But then, he was asking them all the same question.', tiers: [
      [5, 'DEAR MR TIBBLE, they all say, WE HAVE NO RECORD OF ANY SUCH PLACE. WE REGRET ANY INCONVENIENCE. E. PETTIFER, CORRECTIONS. Word for word, every year.'],
      [10, 'You hold two of them up to the light, one on top of the other. They match. It\'s the same blot, over the same R, in letters that were sent ten years apart.'],
      [15, 'In all that time, E. Pettifer\'s handwriting has never got any older.'],
    ] } },
    { say: 'And it won\'t have been only us. Hamlet was a town once. It had a seal, and a man to look after it. Then one day it wasn\'t a town, and nobody could tell you why.', src: 'Lore/Places/Hamlet.md', mark: ['hamlet'], learn: ['township'] },
    { say: 'And whoever drew that border had a Millbank sat next to him, holding the ruler. Everybody down there knows it. You try getting one of them to say it.', src: 'Lore/Factions.md#the-millbanks', mark: ['manor'], learn: ['millbank', 'ceding'] },
    { do: (S, api) => { for (const id of ['seal', 'gentleman']) if (!S.quests[id]) S.quests[id] = 1; if (!S.quests.norecord) api.setQuest('norecord', 1); } },
    { say: 'So that\'s three places to look. The College, Hamlet and the Millbanks. Go in whatever order your feet like.' },
  ];
  /** What Osk says about each chapter when you bring it back to him. */
  const oskChapters = (S, api) => [
    { label: 'You said you\'d been thinking.', if: () => step(S, 'roaddown') >= 4 && !S.quests.norecord, leave: true, then: oskThree },
    { label: 'Did you get a letter?', if: () => step(S, 'norecord') === 3, leave: true, then: [
      { who: '', say: 'He\'s got it in both hands. It came up through the drain by his boots, he says, with a noise like a cork.', made: true },
      ...({ record: [{ say: '"There is a record. It was hidden, and this is it." And then there\'s a LIST. There\'s us, at the top!' }, { say: 'I\'ve read it eleven times, and we\'re at the top every time.' }],
        sorry: [{ say: '"Dear Mr Tibble. We are sorry." That\'s all of it.' }, { say: 'I had it all worked out, what I\'d say to them. I\'ve had years. I used to practise it in the bath. And they go and say sorry, and I can\'t think of a word.' }],
        ask: [{ say: 'They\'ve asked me a QUESTION. "Please tell us about it."' }, { say: 'Well, I don\'t know where to start. I\'ve started with the river. I\'m on page nine, and I haven\'t got as far as the bank.' }] }[S.flags.reply] || []),
      { who: '', say: 'You tell him about Enid Pettifer, who was told to leave the page blank, and pressed as hard as she could.' },
      { say: 'And I called her all sorts. Every spring. Out loud, on this bank.' }, { who: '', say: 'He takes his cap off and looks into it for a while.' }, { say: 'What was it, Enid?' }, { say: 'Well. Thank you, Enid.' },
      { do: () => { if (api.has('oskletters')) api.take('oskletters'); api.setQuest('norecord', 4); api.token('You found out who wrote to Osk, and why.'); } },
      ...(openChapters(S) ? [] : allThree),
    ] },
  ];
  /** Which of the three you haven't finished. */
  const openChapters = (S) => ['norecord', 'seal', 'gentleman'].filter((id) => step(S, id) < quests[id].stages.length - 1).length;
  const allThree = [{ do: (S, api) => { if (!S.quests.complete) api.setQuest('complete', 1); } }];

  // ---- two: No record of any such place
  const asked31 = (S) => step(S, 'norecord') === 1 && S.flags['clue:hook'];
  const pageThirtyOne = [
    { say: 'The atlas! Page thirty-one! Oh, nobody\'s ever asked me for a PAGE.', made: true, mood: 'pleased' },
    { who: '', say: 'The atlas is too big to fly. You hear it coming down the stairs one at a time, thump, thump, thump. It lies down on the desk, gets its breath back and falls open at page thirty-one.', fx: 'thunk' },
    { who: '', say: 'Page thirty has the Castle and the river. Page thirty-two has the road to the sea. Page thirty-one is blank.' },
    { say: 'Oh, what a shame. And I did ask so nicely.' },
    { menu: [
      { label: 'Read it out loud.', if: (S) => !S.flags.p31read, then: [{ do: (S) => { S.flags.p31read = true; } }, { who: '', say: 'You read out page thirty-one. It doesn\'t take long.' }] },
      { label: 'Hold it up to the light.', if: (S) => !S.flags.p31light, then: [{ do: (S) => { S.flags.p31light = true; } }, { who: '', say: 'Nothing shows through. There are two sheets here, a clean one pasted down over an old one, right up to the edges. But the light\'s coming across it sideways now, and the clean one isn\'t flat. It\'s covered in little dents.' }] },
      { label: 'Rub a pencil across it.', if: (S) => S.flags.p31light || S.quests.figures === 3, leave: true, then: [
        { who: '', say: 'The paper goes grey, and the dents stay white. Somebody\'s been over the whole page with a dry pen, no ink in it at all, and leaned on every letter.', fx: 'pencil' },
        { who: '', say: 'MUNCHKINLAND, it says. THE BRIGHTWATER. HAMLET, A TOWN. MILLER FOLD. TALLYTHORPE. It goes on like that, name after name, right down to the bottom of the page.' },
        { who: '', say: 'And in the corner, very small: THESE WERE HERE. I HAVE PRESSED AS HARD AS I CAN. ENID PETTIFER.' },
        { say: 'But she\'s the one who... she wrote the letters. She made it blank!' }, { who: '', say: 'You both look at it. It\'s still blank, if you go by the ink.' }, { say: 'Oh, the poor thing. Oh, WELL DONE.' },
        { do: (S, api) => { api.clue('names'); api.give('rubbing'); api.setQuest('norecord', 2); } },
        { say: 'Take it. The pencil part\'s yours, I should think. I\'ll keep hold of the atlas. I might sit with it for a bit.' },
      ] },
      { label: 'Leave it for now.', leave: true },
    ] },
  ];
  const askAtlas = { label: 'I need to see page thirty-one of the atlas.', if: asked31, leave: true, then: pageThirtyOne };
  const askCorrections = { label: 'Who\'s E. Pettifer, in Corrections?', if: (S) => step(S, 'norecord') === 1 && !S.flags['clue:hook'] && !S.flags.askedCorr, then: [{ do: (S) => { S.flags.askedCorr = true; } },
    { say: 'Corrections? We haven\'t got a Corrections. We\'ve never needed one!', made: true }, { say: 'But if it was a letter, it went out through the tube room. Down the stairs, at the end of the hall. They see everything that goes in and everything that comes out.' }] };
  const REPLY = { record: '"There is a record. It was hidden, and this is it."', sorry: '"We are sorry."', ask: '"Please tell us about it."' };
  const replyWith = (id) => ({ label: `Dear Mr Tibble. ${REPLY[id]}`, leave: true, then: [{ do: (S) => { S.flags.reply = id; } }, { say: { record: 'And you\'re putting the whole list in. All of it. That\'s going to need a bigger tube.', sorry: 'Just that? ... No. No, leave it. There isn\'t a loophole in it anywhere.', ask: 'Then he\'ll write back. And somebody will have to read it. I suppose that\'s me.' }[id] }] });
  /** The College's own standing chit: once a day, and what you get depends on the desk. */
  const perk = (gives, ok, ...then) => ({ label: `I've got a standing chit. (Once a day: ${gives})`, if: (S, api) => api.has('standing') && S.flags.chitUsed !== today(S) && ok(S), then: [{ do: (S) => { S.flags.chitUsed = today(S); } }, ...then] });
  const hurt = (S) => S.health > 0, always = () => true;

  // ---- three: We had a seal
  const sealSeen = (S, api) => step(S, 'seal') === 2 && S.flags['clue:fold'] && S.flags['clue:thorpe'] && api.setQuest('seal', 3);
  const askSeal = { label: 'What happened to your seal?', if: (S) => step(S, 'seal') === 1 && !S.flags['clue:parcel'], then: [
    { who: '', say: 'She fetches the box out to show you. The seal\'s gone, but the velvet\'s still got the dent in it where it used to sit: three little houses, in a ring.', made: true },
    { say: 'Three houses. I used to think that was a bit much. We\'ve only the one street.' },
    { say: 'The Council wrote and said we weren\'t a town, and would we send it back. So I did it up in a parcel, with plenty of string, and I handed it in at the store. And then they wrote again to say it never came, and we ought to be ashamed.' },
    { say: 'Twenty years they\'ve had us down as thieves. I tied that string MYSELF.' }, { do: (S, api) => { api.clue('houses'); api.clue('parcel'); } },
    { say: 'All our post goes to the Station, in the City. What they do with it after that, I couldn\'t tell you.', mark: ['station'], learn: ['deadpost'] },
  ] };
  const sealFound = (S, api) => [
    { who: '', say: 'Right down at the bottom, holding up all the rest, there\'s a parcel with a great deal of string round it. TO THE COUNCIL, FROM HAMLET. Somebody\'s stamped it RETURN TO SENDER. And somebody\'s stamped it again, over the top: NO SUCH TOWN.', made: true, fx: 'paper' },
    { who: '', say: 'You undo the string. It takes a while. Inside there\'s a lump of black brass the size of a bun, with three houses on it, and a ring of letters round the edge.' },
    { who: '', say: 'HAMLET, it says, next to the first house. The other two names are nearly worn away. M LL R F LD, you can make out, and T LLY TH RP.' },
    S.flags['clue:names'] ? { who: '', say: 'You get out Enid Pettifer\'s page, but you don\'t need to. MILLER FOLD. TALLYTHORPE. You\'ve been carrying them round with you.' } : { who: '', say: 'It wasn\'t one town\'s seal. There were three of them on it.' },
    { do: () => { api.clue('worn'); api.give('townseal'); api.setQuest('seal', S.flags['clue:fold'] && S.flags['clue:thorpe'] ? 3 : 2); } },
  ];
  const nameFold = (is, ...then) => [{ do: (S, api) => { S.flags.foldIs = is; sealSeen(S, api); } }, ...then];
  const bellRead = (S, api) => [
    { who: '', say: 'I CALL MILLER FOLD, it says.', made: true }, { who: '', say: 'Then Gammer Thrupp rings it.', fx: 'townbell' },
    { who: '', say: 'When you can hear again, the whole village is standing round you, with mud to the knee, wanting to know what the meeting\'s about.' }, { do: () => { api.clue('fold'); } },
    { menu: [
      { label: 'It\'s about your name. It\'s MILLER FOLD, and it\'s written in the bell.', leave: true, then: [
        { who: '', say: 'Nobody says anything. Then they start trying it out, very quietly, all fourteen of them, like people tasting soup.' }, { who: 'Gammer Thrupp', say: 'Miller Fold. I\'ve been ringing that at you every morning of my LIFE.' }] },
      { label: 'You had a name, once. Do you want to know what it was?', leave: true, then: [
        { who: 'Gammer Thrupp', say: 'Ooh. We\'d have to vote on that.' }, { who: '', say: 'Seven of them want to know. Seven of them say that if it had been any good, somebody would have kept it.' },
        { who: 'Nell', say: 'It\'s MILLER FOLD! It\'s in the BELL! I\'ve known for AGES! Nobody ASKED me!' }] },
    ] },
    { who: 'Gammer Thrupp', say: 'Order! There\'s a motion. Do we go back to being Miller Fold? Or do we stay as we are, and just be Here?' },
    { who: '', say: 'Seven hands go up for Miller Fold. Seven go up for Here. And then, slowly, all fourteen of them turn round and look at you.' },
    { who: 'Gammer Thrupp', say: S.flags.westWork ? 'You\'ve done a day\'s work here. You\'ve got a vote, dear, same as last time.' : 'The rule says you\'ve got to have worked here to vote. Well, you\'ve cleaned the bell. I\'ll allow it.' },
    { menu: [
      { label: 'Vote for Miller Fold. (It goes back on the map)', leave: true, then: nameFold('fold', { who: '', say: 'The Miller Fold half cheers. The other half says it\'ll take some getting used to, and then can\'t stop saying it.', mood: 'pleased' }) },
      { label: 'Vote for Here. (That goes on the map instead)', leave: true, then: nameFold('here', { who: '', say: 'The Here half cheers. The other half says that a name\'s a name, and at least they\'ll always know where they are.', mood: 'pleased' }) },
    ] },
    { do: () => api.token('A whole village has got a name.') },
  ];
  const nameThorpe = (is, ...then) => [{ do: (S, api) => { S.flags.thorpeIs = is; sealSeen(S, api); } }, ...then];
  const boxScraped = [
    { who: '', say: 'It comes away in layers, like an onion. Green, then red, then green, then a very unwise yellow. Underneath all of it there\'s bare iron, with raised letters: TALLYTHORPE POST.', made: true, fx: 'grind' }, { do: (S, api) => { api.clue('thorpe'); } },
    { who: 'Sib Carrow', say: 'What does that say?' }, { who: '', say: 'She\'s come up behind you with her paintbrush. You read it to her.' },
    { who: 'Sib Carrow', say: 'I put "Fourth Stop, North". On the back of every letter. For thirty years. So that they\'d know where to write to.' },
    { who: 'Sib Carrow', say: 'And I\'ve been PAINTING over it.' },
    { who: '', say: 'She sits down on the kerb. Josper Onley comes across the road to see what the matter is, and she points. He reads it, and his lips move.' },
    { who: 'Josper Onley', say: 'We did try for a name, once. Everybody was happy with THE. We just couldn\'t agree on the second word.' },
    { menu: [
      { label: 'There\'s your second word, then. (They\'ll be The Tallythorpe)', leave: true, then: nameThorpe('the', { who: 'Josper Onley', say: 'The Tallythorpe.' }, { who: '', say: 'He says it again, with his chest out. It does sound like somewhere.', mood: 'pleased' }) },
      { label: 'You could leave off the THE. (They\'ll be Tallythorpe)', leave: true, then: nameThorpe('plain', { who: 'Josper Onley', say: 'Leave off the THE? That THE took us three meetings.' }, { who: '', say: 'He thinks about it. Then he goes to find a pot of paint and a very small brush.' }) },
    ] },
    { who: 'Sib Carrow', say: 'I\'ll have to write to everybody again. All of them. With the address on!', mood: 'pleased' }, { do: (S, api) => api.token('A whole village has got a name.') },
  ];
  const foldName = (S) => (S.flags.foldIs === 'here' ? 'Here' : 'Miller Fold'), thorpeName = (S) => (S.flags.thorpeIs === 'the' ? 'The Tallythorpe' : 'Tallythorpe');
  const sealHome = [
    { who: '', say: 'You put it in her hand. She doesn\'t look at it straight away. She holds it, and feels how heavy it is.', made: true }, { say: 'They said we\'d kept it.' },
    { who: '', say: 'You show her the string, and NO SUCH TOWN. Then you show her the other two houses, and you tell her what they\'re called, and where they are.' },
    { say: 'Three houses. It was never one house each, was it? It was one TOWN. Us, and the cabbages, and the onions.' },
    { say: 'So they didn\'t take our town away. They cut it up. In three. And then they built a railway, so that none of the bits would ever run into one another.', src: 'Lore/Questing Time! Geography.md#trains' },
    { who: '', say: 'She sits down on the wall. She\'s lived between the two of them all her life.' },
    (S) => [{ say: S.flags.petEnd ? `And they'll have asked for three signatures from three villages because they thought we'd never get them. ${foldName(S)} and ${thorpeName(S)}. I've already got their names in a box!` : `${foldName(S)}. ${thorpeName(S)}. I'd better go and introduce myself. I'll want a hat.` }],
    { say: 'So what do I do with this? You found it. You say.' },
    { menu: [
      { label: 'Use it. Stamp everything. (Hamlet will call itself a town, and the City may notice)', leave: true, then: [{ do: (S) => { S.flags.sealEnd = 'use'; } }, { who: '', say: 'She lights a candle, there and then, on the wall. She does the gatepost first.' }, { say: 'Let them write to me about it. I\'ll stamp the letter and send it BACK.', mood: 'pleased' }] },
      { label: 'Keep it in the box until somebody needs it. (Nobody in the City will know)', leave: true, then: [{ do: (S) => { S.flags.sealEnd = 'box'; } }, { who: '', say: 'She lays it in the velvet, in its own dent, and it goes in with a click.' }, { say: 'There. We know, and they don\'t. I shall be unbearable at the Station.', mood: 'pleased' }] },
    ] },
    { say: 'And here. This goes to Osk Tibble, whoever he is, for putting you up to it.' }, { who: '', say: 'She stamps a sheet of paper: three houses in red wax, with three names round them. You can read all of them now.', fx: 'stamp' },
    { say: 'As for you, all those empty cars belong to us, if you think about it. It\'s our cabbages. You get in, and if anybody asks, you\'re a friend of the three houses.' },
    { do: (S, api) => { api.take('townseal'); api.give('threehouses'); S.flags.freeRides = true; api.setQuest('seal', 4); api.shift('homesteaders', 1, 'You gave three villages their town back.'); } },
    (S) => (openChapters(S) ? [] : allThree),
  ];

  const storyAsides = {
    elder: [askSeal,
      { label: 'Is this your seal?', if: (S, api) => step(S, 'seal') === 2 && api.has('townseal') && !S.flags.elderSaw, then: [{ do: (S) => { S.flags.elderSaw = true; } }, { who: '', say: 'She puts her finger on the first house, and then on the second, and then on the third.', made: true }, { say: 'Who are the other two?' }, { say: 'No, you take it with you. You find me whoever lives in those, and then you can bring it home.' }] },
      { label: 'I\'ve found the other two houses.', if: (S) => step(S, 'seal') === 3, leave: true, then: sealHome }],
    thrupp: [
      { label: 'Is there anything really old in this village?', if: (S) => step(S, 'seal') === 2 && !S.flags.foldIs, then: [{ say: 'Well, there\'s me! And there\'s the bell. My mother always said there was writing up inside it. But you\'d have to put your head in, and then somebody always rings it.', made: true }] },
      { label: 'How\'s the new name?', if: (S) => S.flags.foldIs && !S.flags.foldAsk, then: [{ do: (S) => { S.flags.foldAsk = true; } }, (S) => [{ say: S.flags.foldIs === 'fold' ? 'Oh, we shout it! We go to the end of the field and shout it. MILLER FOLD! It\'s ever so good for the chest.' : 'Somebody at the Station asked me where I was from, and I said "Here", and he said "No, where are you FROM?" and I said "HERE!" I\'ve not laughed so much since the pump.', made: true }] ] },
    ],
    sib: [
      { label: 'How old is that post box?', if: (S) => step(S, 'seal') === 2 && !S.flags.thorpeIs, then: [{ say: 'Oh, it was here before I was. It gets a new coat of paint every spring, and everybody has a go. You couldn\'t say what it looked like to start with.', made: true }] },
      { label: 'Has anybody written back?', if: (S) => S.flags.thorpeIs && !S.flags.sibAsk, then: [{ do: (S) => { S.flags.sibAsk = true; } }, { who: '', say: 'She doesn\'t say anything. She opens her satchel and lets you look in. There\'s one letter in it, and it\'s been opened and folded up again so often that it\'s going soft.', made: true }, { say: 'It\'s from Hamlet. They want to know if we\'d like some squash.', mood: 'pleased' }] },
    ],
    ottoline: [askAtlas, askCorrections, perk('a Determination Token', always, { who: '', say: 'She sends for "whatever\'s needed". A very small book flaps in and lands on your head. HOW TO GO ON, it\'s called. It\'s only got the one page.', made: true, fx: 'flaps' }, { do: (S, api) => api.token('You read it twice.') })],
    perpetua: [
      { label: 'Did this letter come through here?', if: (S, api) => step(S, 'norecord') === 1 && api.has('oskletters') && !S.flags['clue:minute'], then: [
        { say: 'Oh, that\'s Mr Tibble\'s! He writes to us every spring. It\'s a lovely hand, and he always asks after my feet.', made: true },
        { say: 'It\'s about the map, so I pop it in the tube for Corrections, and back comes his answer. Quick as you like! I\'ve never known Corrections take more than a minute.' },
        { say: 'I couldn\'t tell you who they are, dear. It\'s only a tube. It goes round the back of Sorting. You\'d have to ask Crisp.' }, { do: (S, api) => api.clue('minute') } ] },
      perk('80 copper', always, { say: 'Then this\'ll be yours, bless you. It\'s somebody\'s change. It\'s been going round and round the tubes since October, and I\'m sick of ducking.', made: true }, { do: (S, api) => api.earn(80) }),
    ],
    crisp: [
      { label: 'Who\'s Corrections?', if: (S) => step(S, 'norecord') === 1 && !S.flags['clue:hook'], leave: true, then: [
        { say: 'It isn\'t a who. It\'s a hook.', made: true },
        { who: '', say: 'Crisp takes a candle round behind the wall of chits, where nobody\'s bothered to hang a lamp. There\'s one hook there on its own. The paper on it has gone the colour of tea.' },
        { who: '', say: '"Let any who write to ask after a place that is not on the map be told, politely, that there is no record of it. E. Pettifer."', fx: 'page' },
        { say: '"Politely." That\'s good. People forget to put that in.' },
        { who: '', say: 'There\'s another behind it, in the same neat hand: "Let page thirty-one of the atlas be kept blank, for as long as it is paid for."' },
        { say: 'She\'s been dead ninety years. It makes no difference to the hook. It does what it says.', src: 'Lore/The College of Mages.md#how-the-college-works' },
        { say: 'You could look at page thirty-one. Ottoline can send for it. It\'ll be blank, though. It\'s been paid for.' },
        { do: (S, api) => { api.clue('hook'); api.clue('page'); } } ] },
      { label: 'There IS a record. Look.', if: (S, api) => step(S, 'norecord') === 2 && api.has('rubbing'), leave: true, then: [
        { who: '', say: 'Crisp reads your rubbing twice, picks up the candle and goes round the back. You hear them stop.', made: true }, { say: 'It\'s come off.' },
        { who: '', say: 'The old chit\'s lying on the floor, face down. The hook\'s still swinging.' },
        { say: 'It says, tell them there\'s no record. And there is one, so it can\'t. Ninety years, that\'s been up. You\'ve killed it with a pencil.' },
        { say: 'The other one\'s still going. Look at that. It said to keep the page blank, and it IS blank. There\'s not a drop of ink on it. She did exactly what she was paid to.' }, { who: '', say: 'You\'ve never seen Crisp smile before. You think it might be hurting.' },
        { who: '', say: 'Something rattles down the tube marked CORRECTIONS and lands at your feet. "Dear Sirs," it says. "It\'s me again."', fx: 'tube' },
        { say: 'Well, that won\'t answer itself. Not any more. Somebody\'s got to write to him. In person, with a pen. I don\'t know how. You do it.' },
        { menu: [replyWith('record'), replyWith('sorry'), replyWith('ask')] },
        { who: '', say: 'You feed it into the tube, and it goes up with a whoop.', fx: 'tube' },
        { say: 'That leaves a hook with nothing on it. I don\'t like that. You\'d better have it.' },
        { who: '', say: 'You think about it, and write, "Once a day, let the bearer have what they need." Crisp goes over it three times, looking for the catch.' }, { say: '"Need." Not "want". You\'re going to get a lot of soup.' },
        { do: (S, api) => { api.give('standing'); api.setQuest('norecord', 3); } } ] },
    ],
    dot: [
      { label: 'Did E. Pettifer ever borrow anything?', if: (S) => step(S, 'norecord') > 0 && S.flags['clue:hook'] && !S.flags['clue:heavier'], then: [
        { who: '', say: 'Dot shuts her eyes. This time it takes a while.', made: true },
        { say: 'Enid. That\'s long before me, dear. But whoever had this desk then told the next one, and she told the next one, and she told me. We hand them down.' },
        { say: 'She only ever had the one book. It was the big atlas. She kept it for a whole winter, and then she carried it back herself, through the snow. And it was heavier than when it went out.' },
        { say: 'Nobody\'s ever asked me about that. I\'ve been hoping somebody would.' }, { do: (S, api) => api.clue('heavier') } ] },
    ],
    ada: [
      { label: 'Is there a figure in there that never changes?', if: (S) => S.quests.figures === 3 && step(S, 'norecord') > 0 && !S.flags['clue:paid'], then: [
        { say: 'No, they all, every single one, that\'s the whole... oh. Oh! I\'ve only been looking at the ones that MOVE!', made: true },
        { who: '', say: 'She goes down the columns with her nose almost on the paper. It takes four pages, and then she stops so suddenly that both moustaches quiver.' },
        { say: '"For one page, kept blank. Twelve gold." First day of Feast Week, every year, in cash, by hand, "from a gentleman". Ninety years! It\'s never moved by a copper!' },
        { say: 'Everything else in this book is, well, it\'s soup. And that\'s real. Who on earth pays twelve gold a year for NOTHING?' }, { do: (S, api) => { api.clue('paid'); api.token('You found the one line in the accounts that stays put.'); } } ] },
    ],
    oldelf: [
      { label: 'Did you ever meet an Enid Pettifer?', if: (S) => S.flags['clue:hook'] && !S.flags.elfEnid, then: [{ do: (S) => { S.flags.elfEnid = true; } },
        { say: 'Small, and inky. She came to me once and asked whether there was any other way of putting it. I told her that there was not.', made: true }, { who: '', say: 'The pen stops.' }, { say: 'She did go on looking at me. I shall have to decide what to do about that, when I reach the chapter.' } ] },
    ],
    martha: [perk('a packed lunch, and a level of Health', hurt, { say: 'It says "need", darling, and what you need is to sit down. There. Bread, cheese, a boiled egg, and don\'t you dare get up until it\'s gone.', made: true }, { do: (S, api) => api.heal(1) })],
    hallow: [perk('a hot dinner, and two levels of Health', hurt, { who: '', say: 'She doesn\'t even finish reading it. She sits you down and puts a plate in front of you, and when that\'s empty she puts down another one.', made: true }, { do: (S, api) => api.heal(2) })],
  };

  /** Halfway's shelf of things that nobody came back for. You can have one, and later on another. */
  const shelf = (S, api) => [{ menu: [
    { label: 'A long red scarf. (Once a day, a failed roll doesn\'t cost you Health)', if: () => !api.has('scarf'), leave: true, then: [{ do: () => api.give('scarf') }, { say: 'That came down in a gale. I thought it was a snake. I hit it with a pan.' }] },
    { label: 'A false moustache. (You have advantage when you tell a lie)', if: () => !api.has('moustache') && S.race !== 'fey', /* a Fey has that already */ leave: true, then: [{ do: () => api.give('moustache') }, { say: 'I did hope the rest of him was all right.' }] },
    { label: 'A purse. (400 copper)', if: () => !S.flags.shelfPurse, leave: true, then: [{ do: () => { S.flags.shelfPurse = true; api.earn(400); } }, { say: 'It\'s all there. I\'ve counted it every New Year, in case they asked.' }] },
  ] }];
  /** What she's been doing for forty years, once you've shown her that you know. */
  const halfwayTold = (S, api) => [
    { say: 'Well, somebody\'s got to do it. The moss gets in the letters, and then how would anybody know they were on the right road?', made: true },
    ...(api.sees() ? [] : [{ say: 'It says MUNCHKINLAND, and how far, and MIND THE STEP.' }]),
    { say: 'That was the way up, for Feast Week. Every door was open, and you went in and sat down. My gran went every year. There was a family by the river that kept a chair for her. Tibble, they were called.', src: 'Lore/Factions.md#feast-week' },
    { say: 'And then one year there was a wall across the top of the stair. Red brick. Nobody ever came down to say why.', made: true },
    { who: '', say: 'She gets up and sees to the stove, which doesn\'t need seeing to.' },
    { say: 'So I said I\'d go and ask. I bought shoes. I got as far as that ladder, and I put my head out of the drain, and I asked a man the way to Munchkinland. And he said there\'s no such place.' },
    { say: 'I couldn\'t go home and tell them THAT. And I couldn\'t very well go on, could I? So I do the signpost. In case anybody else comes up and wants to know.' },
    { do: () => { S.flags['clue:told'] = true; if (!S.quests.roaddown) api.setQuest('roaddown', 1); api.reach('roaddown', 3); } },
    { menu: [
      { label: 'I know a Tibble.', if: () => S.heard['name:oldmunchkin'], leave: true, then: [{ say: 'You never.' }, { who: '', say: 'You tell her about Osk, and his map, and the three words that are printed on it.' }, { say: 'Of no INTEREST?' }] },
      { label: 'It\'s still there. They call it the Red Line now.', leave: true, then: [{ say: 'What, all this time? Just up there?' }, { who: '', say: 'It\'s Feast Week, you tell her. All the doors are open.', src: 'Lore/Factions.md#feast-week' }, { say: 'Oh, don\'t.' }] },
    ] },
    { say: 'If you see any Tibbles, you could ask if they\'ve still got the chair. No. Don\'t ask them that. ... Ask them.' },
    ...(api.sees() ? [{ say: 'And there used to be more of our writing about, up top. If you see any, read it for me, would you?' }] : [{ say: 'And you\'d better learn your letters. Take some of these labels, they say the same thing on both sides. There used to be more of our writing about, up top. If you see any, read it for me.' }, { do: () => api.give('labels') }]),
    { do: () => { if (!S.quests.letters) api.setQuest('letters', 1); } },
    { say: 'And you\'ll have something off the shelf. Go on. It\'s been years. I don\'t think they\'re coming back for it.' }, ...shelf(S, api),
  ];

  /** Drawing one of the four, and giving it a name. */
  const nameIt = (id, names) => [(S, api) => {
    if (S.quests.rope !== 3 || drewIt(S, id)) return [];
    const note = (word) => ({ label: word ? `"${word}."` : 'Leave the margin empty.', leave: true, then: [{ do: () => { S.flags['note:' + id] = word; } }] });
    const put = (name) => ({ leave: true, then: [
      { do: () => { S.flags['spot:' + id] = name; } },
      { who: '', say: name ? `You draw it in and write ${name.toUpperCase()} underneath in your best capitals. So that's what it's called now.` : 'You draw it on the map, and leave the line for its name blank. It\'s managed without a name so far.', fx: 'ink' },
      ...(id === 'post' ? [] : [{ who: '', say: 'There\'s room in the margin for a note. Was it made, or did it grow?' }, { menu: [note('MADE'), note('GREW'), note('')] }]),
      { if: () => allDrawn(S), then: [
        { do: () => { S.flags.buntLost = true; api.setQuest('rope', 4); } },
        { who: '', say: 'That\'s all four, and the map\'s done. Then, a long way behind you, the rope you followed in snaps tight, and twangs.', fx: 'rope' },
        ...(api.sees() ? [{ who: '', say: 'You can do without the rope. You can see in the dark. Whoever was holding the other end probably can\'t, and they might be in trouble. Better go and find them.' }] : [
          { who: '', say: id === 'crack' ? 'Below you the music stops, and a warm gust comes whooshing up the crack, like a whole roomful of people bursting out laughing.' : 'You whip round to look, and a gust of air catches you in the face.', fx: 'blowout' },
          ...(api.runeLit() ? [{ who: '', say: 'Out goes your lamp. Your rune\'s still glowing, though. It\'s inked on, and you can\'t blow out ink, so you can still see. Whoever had the other end of that rope may not be so lucky. You\'d better find them.' }] : [
            { do: () => { S.flags.lightOut = true; } },
            { who: '', say: 'Puff, out goes your lamp. And you thought it was dark in here before.' },
          ]),
          { who: '', say: 'You\'ve still got the map, and you can follow it with your fingers. Press M, or use the Map button.' },
        ]),
      ] },
    ] });
    return [{ who: '', say: 'There\'s a blank line on the map for a name. What are you going to call it?' }, { menu: [...names(S, api).map((n) => ({ label: `"${n}."`, ...put(n) })), { label: 'Leave it blank.', ...put('') }] }];
  }];
  const doneRope = (S) => S.quests.rope >= 6;
  /** Still digging: you left the box empty, or your reason was no good, or you wrote that somebody lives there. */
  const digOpen = (S) => ['open', 'lived'].includes(S.flags.ropeEnd);
  const ropeEnd = (end, say) => ({ leave: true, then: [
    { do: (S, api) => { S.flags.ropeEnd = end; S.flags.ropeDay = Math.floor(S.clock / 24); } }, ...say,
    (S) => [{ say: named(S) === 4 ? 'All four named. Good. Yes, those are the ones. I\'ve had them written down since May.' : named(S) ? `${named(S)} out of four named. The others have asked me to tell you they're not offended.` : 'No names at all? Oh, thank you. You\'ve no idea how much paperwork comes with a name.' }],
    { do: (S, api) => { api.earn(800 + 100 * named(S)); api.setQuest('rope', 6); api.shift('college', 1, 'You drew the tunnels for Divination.'); } },
    { say: 'I\'ve had your map copied. They did it yesterday.' }, { who: '', say: 'She hands you the copy to keep. It\'s in your handwriting, right down to the squiggle where you sneezed.' },
    { if: (S, api) => api.has('lamp'), then: [{ say: 'Keep the lamp. You\'ll need it later. No, I shan\'t say when, you\'d only be upset.' }] },
  ] });
  /** MADE or GREW needs a reason, and it has to be a good one. You can give any that you've been to look at. */
  const PROOF = { stair: 'The stair. There are chisel marks in it.', crack: 'The crack. Its two edges fit together.', blue: 'The mushrooms. They grow in rows.', post: 'The signpost. Somebody put it there.' };
  const GOOD = { MADE: { stair: 'Chisel marks. Yes. Nobody can argue with a chisel. Well, Osric can.' }, GREW: { crack: 'One piece of stone, and it split. That\'s very good. That\'s very hard on Hester.' } };
  const POOR = { MADE: { crack: 'That\'s Osric\'s best evidence, dear, not Hester\'s.', blue: 'That proves somebody made a garden.', post: 'That proves somebody made a signpost.', hunch: 'In this building, that counts. Upstairs, it doesn\'t.' },
    GREW: { stair: 'I do wish stairs grew. We\'ve only the one, and it\'s murder on the knees.', blue: 'The mushrooms grew. I don\'t think anybody\'s disputing the mushrooms.', post: 'A signpost? That grew?', hunch: 'In this building, that counts. Upstairs, it doesn\'t.' } };
  const because = (S, word) => ({ leave: true, then: [{ say: 'And what makes you say so? One reason. They only read the first one.', made: true }, { menu: [
    ...[...spotIds.filter((id) => drewIt(S, id)), 'hunch'].map((id) => ({ label: PROOF[id] || 'It\'s just a feeling I\'ve got.', ...(GOOD[word][id]
      ? ropeEnd(word.toLowerCase(), [{ say: GOOD[word][id], made: true }, { who: '', say: `You write ${word} in the box.`, fx: 'ink' }, { say: word === 'MADE' ? 'Yes, that\'s what I saw. You pressed rather harder in the vision.' : 'What a handsome G.' }, { say: 'There\'s a bit extra for the reason. We don\'t often get one.' }, { do: (S2, api) => api.earn(200) }])
      : ropeEnd('open', [{ say: POOR[word][id], made: true }, { who: '', say: `You write ${word} in the box all the same.`, fx: 'ink' }, { say: 'They\'ll send it back. Here it is now.' }, { do: (S2) => { S2.flags.ropeBack = word; } }, { who: '', say: 'She reaches under the desk and brings out your map. Somebody\'s stamped NOT PROVEN across your answer, and the ink\'s already dry.' }, { say: 'So the dig stays open, and they can carry on arguing. I shouldn\'t feel bad about it. They won\'t.' }])) })),
  ] }] });
  const washedEnd = (end) => ({ do: (S, api) => { S.flags.washEnd = end; S.flags.washDay = Math.floor(S.clock / 24); api.setQuest('washed', 5); } });
  const pet = (S) => S.flags.squirrel || 'your squirrel';
  /** At the top of the squirrel tree. */
  const adopting = (S, api) => [
    { who: '', say: 'You haul yourself up into the tree, and there\'s a squirrel on the next branch, close enough to touch. It looks at you and stays where it is.', made: true },
    { menu: [
      { label: 'Try to adopt it. (Charisma)', leave: true, then: [
        { who: '', say: 'You hold out your hand, and keep very still.' },
        { check: { stat: 'cha', dc: 6, label: 'Adopt a squirrel', hurt: 'It tries one of your fingers, in case it\'s a nut.', planned: true, once: 'squirrel' },
          pass: [
            { who: '', say: 'The squirrel lays a paw on your finger and thinks about it. Then it scampers up your arm, dives into your bag, turns round twice and curls up.', fx: 'take' },
            { name: { title: 'You\'ve got a squirrel!', text: 'What will you call it?', idea: ['Biscuit', 'Conker', 'Mr Teeth', 'Button', 'Crumb', 'Acorn', 'Pocket', 'Nutmeg', 'Bandit', 'Twig'] },
              then: (S2, name) => [{ do: (S3, api2) => { S3.flags.squirrel = name; api2.give('squirrel'); } },
                { who: '', say: `By the time you've climbed down, ${name} is fast asleep in your bag, and you can hear the snoring.`, learn: ['squirrel'] },
                { who: '', say: 'Your squirrel can help with jobs that need somebody small. In a fight, you can ask it to join in. You can also ask people what they think of it.' }] },
          ],
          fail: [{ who: '', say: 'The squirrel sniffs your fingers one at a time, finds nothing to eat, and scampers off round the far side of the trunk. You can come back and try again tomorrow.' }, { do: (S2) => { S2.flags.squirrelShy = Math.floor(S2.clock / 24); } }] },
      ] },
      { label: 'Leave it where it is.', leave: true, then: [{ who: '', say: 'You climb down. The squirrel watches you all the way to the ground.' }] },
    ] },
  ];
  const later = (S, key) => S.flags[key] !== undefined && Math.floor(S.clock / 24) > S.flags[key];

  /** What the ferns say about the job in hand, besides "damp". */
  const fernSays = (S, api) => {
    const r = S.quests.rope || 0, m = S.quests.roaddown || 0, f = S.flags;
    if (r === 4) return 'Damp... and somebody young, sitting in the dark, who\'s much too polite to shout. Oh, do go and get him, darling.';
    if (r === 5) return 'Damp, and ink. You\'re going to write something down. He\'d like you to have a reason for it.';
    if (m === 3) return 'Damp! But fresh damp. A river. And an old gentleman in a cap, who\'s missed his dinner waiting for you.';
    if (m === 2) return f['met:halfway'] ? 'Damp, and a shelf, and labels. Both sides of the labels. He\'s being most insistent.' : f['clue:toast'] ? 'Damp, and iron. He says one simply knocks.' : 'Damp... and TOAST. Behind something iron, right at the bottom. I never knew he had it in him.';
    if (r === 3) return 'Damp, and stone, very tall and upright, with something to say for itself. In the top right-hand corner, he thinks.';
    return r < 2 ? 'Damp, and a lamp. Somebody\'s going to lend you one. Well, darling, she\'s only at the front desk.' : 'Damp. He\'s quite himself again.';
  };

  const below = [
    // ------------------------------------ Divination
    { id: 'lartha', map: 'divination', x: 11, y: 3, dir: 0, name: 'Lartha', faction: 'college',
      look: { size: 'm', skin: '#d8b08a', hair: '#7a5a8c', top: '#8c6aa8', legs: '#5a4672', robe: true, cut: 'bun', specs: true },
      talk: [(S, api) => {
        const q = S.quests.rope || 0, met = S.flags['met:lartha']; S.flags['met:lartha'] = true;
        const hello = met ? [] : [{ say: 'Yes, this is it.', made: true }, { who: '', say: 'You were about to ask if you\'d come to the right place.' }, { say: 'Welcome to Divination. I\'m Lartha. You\'ll have met one of my family already. Everybody has.', src: 'NPC Sheets/Lartha.md' }];
        const line = q >= 6 ? [{ say: S.flags.ropeEnd === 'lived' ? 'Osric and Hester have been to knock. They were asked to wipe their feet. It\'s the first thing they\'ve ever agreed to.' : digOpen(S) ? 'The dig goes on. Osric and Hester wrote separately to say how happy they are. I\'m glad.' : 'The dig\'s packed up, and we\'ve had our lamps back. It must be very quiet in those tunnels now.', made: true }] : met ? [{ say: q >= 5 ? 'There you are, and that\'s the map finished. All but one box, I think.' : 'Hello again. No, they haven\'t. And it\'s on the left. Oh, you hadn\'t got to those yet, had you? I\'m sorry, I\'m early.', made: true }] : [];
        const work = [
          { label: q ? 'I\'m here about the flyer.' : 'Is there any work?', if: () => q < 2, leave: true, then: [
            { say: 'I know.' }, { who: '', say: 'She slides a drawing board across the desk. The paper\'s already pinned to it, quite blank, and she\'s sharpened you a pencil.' },
            { say: 'The College has a dig at the foot of the cliff, under the Castle, and nobody\'s ever mapped the tunnels behind it properly. We\'d like you to. There are four landmarks, and you get to name them.', learn: ['dig'], mark: ['caves', 'tanners'] },
            { say: 'Do you see the box in the corner, marked ORIGIN? It\'s the only part that anybody senior will read. If you write MADE, somebody built the caves. If you write GREW, nobody did. Either way the question\'s answered, so the College stops paying, and the dig shuts.', src: 'Lore/Places/The UKaves.md' },
            { say: 'Osric and Hester have been arguing about it down there for six years. So we want somebody who hasn\'t got an opinion. You\'ll have one by the time you\'re back.', made: true },
            (S2, a) => (a.sees() ? [{ say: 'I know you see perfectly well in the dark. I put a lamp by for you all the same. I didn\'t want you to feel left out.' }] : a.has('lantern') ? [{ say: 'That\'s a good lantern. Take one of our lamps along as well, would you? They do like to be asked.' }, { do: () => a.give('lamp') }] : [{ who: '', say: 'Hundreds of lamps hang from the ceiling. Lartha runs her eye along them, takes her time choosing, and points. One comes gliding down on its rope until it\'s low enough for you to unhook.' }, { do: () => a.give('lamp') }]),
            { say: 'When you get to the dig, ask for Osric Plumb or ask for Hester Quire. Don\'t ask for both. They\'ll start on each other, and you won\'t get away until Thursday.' },
            { do: (S2, a) => { a.give('sheet'); a.setQuest('rope', 2); } },
          ] },
          { label: 'Here\'s the map of the tunnels.', if: () => q === 5, leave: true, then: [
            { who: '', say: 'Lartha smooths your map flat on the desk and rests a fingertip on each of your four names in turn. She doesn\'t look up, but at one of them she smiles.' },
            { say: 'That leaves the box. If you write MADE or GREW, you\'ll need one good reason, and then the dig shuts. If it isn\'t a good one they\'ll send it back, and the dig carries on.', src: 'Lore/Places/The UKaves.md' },
            { menu: [
              { label: 'What happens to everybody?', if: () => !S.flags.askedAfter, then: [{ do: () => { S.flags.askedAfter = true; } }, { say: 'If it shuts, Bunt gets to go home, and Osric and Hester go back to two offices at opposite ends of a corridor. And nobody from here goes down those tunnels any more.', made: true }, { say: 'If it stays open, they keep digging, and by next year they\'re through to the iron gate at the far end. They won\'t think to knock.' }, ...(S.flags['clue:told'] ? [{ who: '', say: 'You think of Halfway, and her slippers.' }] : [])] },
              { label: 'Write MADE. (Hester\'s right. The dig closes, if you\'ve got a good reason)', ...because(S, 'MADE') },
              { label: 'Write GREW. (Osric\'s right. The dig closes, if you\'ve got a good reason)', ...because(S, 'GREW') },
              { label: 'Leave it blank. (The dig stays open)', ...ropeEnd('open', [{ who: '', say: 'You put the pen down. Some of it was made, and some of it grew, and all of it was there before you were.' }, { say: 'Then the question\'s open, and so is the dig. Osric and Hester will be thrilled. There\'ll be no living with them.' }, { say: 'Don\'t worry about Bunt. He\'ll be home for the holiday. I did the form for his leave in October.' }]) },
              { label: 'Write LIVED IN. (The dig stays open, but they have to ask Halfway first)', if: () => S.flags.halfwaySays, ...ropeEnd('lived', [{ who: '', say: 'You write LIVED IN. It only just fits in the box.', fx: 'ink' }, { say: 'Oh, that is a nuisance. That\'s a lovely nuisance. We can\'t dig up somebody\'s house without asking. Osric and Hester will have to go and knock.' }, { say: 'I\'ve been sending that gate a birthday card for years, you know. I am glad she\'s in.' }]) },
            ] },
          ] },
        ];
        return [...hello, ...line, { menu: [...work, { label: 'Is Professor Mirrorstone in?', if: () => !S.flags.askedMirror, then: [
          { do: () => { S.flags.askedMirror = true; } }, { say: 'Professor Mirrorstone\'s away, but she knew you\'d ask. She left you a message. It says, "Good question."', made: true }, { say: 'She goes out, you see. Into the actual world, in boots. We\'re very proud, and we do worry.', src: 'NPC Sheets/Evelyn Mirrorstone.md' },
        ] }, { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] }];
      }],
      shrug: 'I do know. I think you\'d rather I didn\'t say, though.',
      about: {
        hours: { made: true, say: ['We did see the moon stopping. It looked so wrong on the page that we took it for a stain.'] },
        dean: { made: true, say: ['The Dean came down to ask us how he\'d die, so we told him. He said it sounded very peaceful, thanked us, and went back upstairs.'] },
        dig: { made: true, say: (S) => (doneRope(S) ? [digOpen(S) ? 'Still going, and it\'ll be going next year. I didn\'t have to look. I\'ve met Osric and Hester.' : 'Six years, that dig ran. I find I miss it. I didn\'t see that coming.'] : ['Hester says somebody built the caves. Osric says they formed by themselves. As long as they disagree it\'s research, and the College pays for it. If they ever agreed, it would be a hole in the ground.']) },
        caves: { src: 'Lore/Places/The UKaves.md', say: ['Very deep. We don\'t tell people how deep. It\'s not a secret, but we\'d have to look, and we\'d rather not.', 'People ask me what\'s at the bottom. I have to ask them which bottom they mean.'] },
        moon: { made: true, say: ['We had a form ready for the moon, and it was the wrong form. That never happens here. Nobody\'s talked about anything else since.'] },
        tea: { made: true, say: ['We don\'t know who poisoned it. None of us do. Is this what it\'s like for other people? It\'s horrible.'] },
        maps: { made: true, say: (S) => ['The official map says it\'s complete and correct. That\'s how you can tell that it isn\'t.', ...(S.quests.roaddown ? ['The mapmakers did ask us about that empty patch, once. We said there\'d be a name on it. They said, could we see any way round that.'] : [])] },
        admiral: { made: true, say: ['Tuck\'s tortoise? Asleep. He\'s dreaming about lettuce.'] },
        halfway: { made: true, say: ['Halfway won\'t visit us. I send a card every birthday, all the same. She\'s never told me when it is.'] },
        party: { src: 'Sessions/Side Session - Alistrassa and the light elemental.md', say: ['One of them came to see Professor Mirrorstone. We knew she was coming, and then she came, right when we\'d said. It was such a restful afternoon.'] },
      } },
    { id: 'wick', map: 'divination', x: 7, y: 5, dir: 3, name: 'Wick', faction: 'college',
      look: { size: 'm', skin: '#8a5a3c', hair: '#2a1c24', top: '#d0a040', legs: '#6a4a72', robe: true, cut: 'tuft' },
      talk: [(S, api) => {
        const met = S.flags['met:wick'], lent = S.quests.rope >= 2; S.flags['met:wick'] = true;
        return [...(S.flags.wickPassed ? [{ say: 'I passed! I had a lie-down, to celebrate, and I counted the ceiling. I can\'t stop. Is this for ever?', made: true }]
          : lent ? [{ say: 'It won\'t come OUT! There\'s one more rope than there are lamps! I\'ve done it nine times! Where would a LAMP go?', made: true }, ...(met ? [] : [{ who: '', say: 'It\'s an exam, it turns out. You count the lamps on the ceiling, and nobody\'s ever passed.' }])]
            : met ? [{ say: 'Eleven. No... I had to start again. Please, please shush. Twelve...' }] : [{ say: 'Four hundred and six... please don\'t talk to me... four hundred and seven...', made: true }, { who: '', say: 'You ask Wick why.' }, { say: 'It\'s my exam. You count the lamps. Nobody\'s ever got to the end. Four hundred and... four hundred and... oh no. Oh, no, no.' }]),
        { menu: [
          { label: api.has('lamp') ? 'Is it this one? (Show Wick your lamp)' : 'Lartha put one by for me.', if: () => lent && !S.flags.wickPassed, then: [
            { who: '', say: api.has('lamp') ? 'You hold up the lamp that Lartha lent you. Wick reads the number on it, and then looks at the empty rope, and then at the front desk.' : 'You point. There it is on the corner of the front desk, with your name on a tag. Wick looks at it, and at the empty rope.', made: true },
            { say: 'That\'s... so it\'s four hundred and TWELVE. It\'s four hundred and twelve! She KNEW! She lent it to you in the middle of my EXAM!' }, { who: '', say: 'Without looking up, Lartha says, "Well done, Wick."' },
            { do: () => { S.flags.wickPassed = true; api.token('You got Wick through an exam.'); api.shift('college', 1, 'Wick has told everybody in Divination.'); } },
          ] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'Is it a number? Don\'t tell me! I\'ve got one in, it\'ll fall out!',
      about: {
        college: { made: true, say: ['Everyone else has broken up for the holiday. We haven\'t. We know exactly when we will, we know it to the minute, and it doesn\'t help, it makes it so much longer... where was I?'] },
        dig: { made: true, say: ['I went once. Pitch dark. I thought, oh, that\'s what lamps are for! I\'d only counted them.'] },
        caves: { made: true, steps: [{ say: 'I counted the lamps down there, and I got two. One was mine. So whose was the other one? It was just... going along, by itself, a long way off. I didn\'t stay to ask it.' }, { do: (S, api) => api.clue('wick') }] },
      } },
    { id: 'toft', map: 'divination', x: 16, y: 6, dir: 1, name: 'Amaryllis Toft', faction: 'college',
      look: { size: 'm', skin: '#f1d2b0', hair: '#c8b46a', top: '#5a8a5c', legs: '#3f5a48', robe: true, ears: true, cut: 'long' },
      talk: meet('toft', [{ say: 'I tell the future with ferns.', made: true }, { who: '', say: 'You ask if that\'s difficult.' }, { say: 'Not at all. They only ever say "damp". But oh, the conviction with which they say it!' }], { say: 'The ferns say damp.' },
        [{ label: 'Would you ask one about me? (A hint)', then: [{ who: '', say: 'She strokes a frond, and holds it to her ear.', made: true }, (S, api) => [{ say: fernSays(S, api) }]] }]),
      shrug: 'I could ask the fern.',
      about: {
        sewers: { made: true, say: ['When the wind\'s in the right quarter, the sewer comes in to us. It\'s sweet, you know, oddly sweet. One of my ferns adores it. He\'s grown positively stout.'] },
        tea: { made: true, say: ['I do leaves as well. I\'ve been forbidden the ones from the poisoned pot. I should so have liked a peep.'] },
      } },
    // ------------------------------------ the Tanners
    { id: 'tuck', map: 'tanners', x: 17, y: 9, dir: 1, when: (S) => !(S.flags.washEnd === 'down' && later(S, 'washDay')), name: 'Tuck Welt', faction: 'merchants', still: true, voice: { pitch: 1.12, pace: 1.12, loud: 1.1 },
      look: { size: 's', skin: '#e8b48a', hair: '#7a4a2a', top: '#4f7fa8', legs: '#5a4630', cut: 'tuft' },
      looks: (S) => (S.quests.washed >= 5 ? null : { lie: 1 }),
      talk: [(S, api) => {
        const q = S.quests.washed || 0;
        const hello = [{ if: () => !S.flags['met:tuck'], then: [{ who: '', say: 'A small boy is lying flat on his front in the street, peering down a drain with his face squashed to the grate.' }, { say: 'ADMIRAL! ... He\'s not answering. He never did say much.', made: true, learn: ['admiral', 'sewers'] }, { do: () => { S.flags['met:tuck'] = true; } }] }];
        const tell = { up: [
          { who: '', say: 'You\'ve carried Admiral up the ladder and along the street in his box, fast asleep, with never a jolt. Now you\'ve got to set him down just as gently.' },
          { check: { stat: 'con', dc: 5, planned: true, label: 'Put the box down without a bump', hurt: 'You don\'t get your fingers out from under the box in time.' },
            pass: [{ who: '', say: 'You lower the box onto the doorstep without a sound. Tuck peers in, and he goes on looking for a very long time.' }, { say: 'He\'s doing his asleep face.' }, { who: '', say: 'Admiral goes to bed for the winter in the cupboard over the stove, where it\'s dark and warm. Nobody in that house will slam a door until April.' }, { do: () => { S.flags.admiralWoke = false; } }],
            fail: [{ who: '', say: 'The box bumps the step. Down in the straw one eye opens, and Admiral looks at you as if you\'d handed him the bill.' }, { say: 'HE LOOKED AT ME!' }, { who: '', say: 'So Admiral\'s up, in the middle of winter. He\'ll have to be kept warm and fed by hand until spring, and he\'ll be in a foul mood the whole way through. Tuck has never been so happy in his life.' }, { do: () => { S.flags.admiralWoke = true; } }] },
          { do: () => { api.take('tortoise'); } },
        ], ticket: [
          { who: '', say: 'You hand Tuck the ticket Halfway wrote out for him. He reads it, then reads it again with his lips moving.' }, { say: 'He\'s asleep. He\'s only asleep.' }, { say: '"Collect in spring." It\'s a REAL ticket. Look, it\'s got a line where you tear it!' },
          { say: 'How many days is it until spring?' }, { who: '', say: 'You count the days together. You run out of your fingers, then his, and finish up on the bars of the drain grate. Then he tears off home to start crossing them out.' }, { do: () => { api.take('ticket'); } },
        ], down: [
          { who: '', say: 'You tell Tuck that Admiral\'s asleep down there, nice and warm, and that the person looking after him would love a visitor.' }, { say: 'Me? Down the DRAIN?' }, { who: '', say: 'Tuck glances at his front door, so you do too. His mother\'s standing in it, and she\'s been there for some time.' },
          { who: 'Prudence Welt', say: 'Down the sewer.' },
          { check: { stat: 'cha', dc: 6, planned: true, faction: 'merchants', label: 'Tell her about Halfway', hurt: 'You talk with your hands, and bang one of them on the ladder.' },
            pass: [{ who: '', say: 'You tell her about Halfway, and the stove, and the shelf where every lost thing has its own label. Prudence doesn\'t say a word. She goes indoors, and when she comes out again she\'s carrying a cake.' }, { who: 'Prudence Welt', say: 'Forty years? With nobody to visit her? Forty YEARS? Tuck, get your coat.' }],
            fail: [{ who: 'Prudence Welt', say: 'No. Certainly not. I shall go down first, and see what sort of person this is.' }, { who: '', say: 'Prudence climbs down the ladder in her best boots. It\'s two hours before she climbs back up, with rust all over her gloves and her face still pink from laughing.' }, { who: 'Prudence Welt', say: 'Sundays. He may go on Sundays. And so shall I.' }] },
        ] }[S.flags.washPlan] || [];
        return [...hello, { menu: [
          { label: 'Who\'s Admiral?', if: () => q < 2, leave: true, then: [
            { say: 'He\'s my tortoise. He\'s older than my grandad. I was sailing him down the gutter in my boat, because it was raining, and then it was raining A LOT.', made: true },
            { say: 'Mum says he lives on a farm in Squishnestashire now. He doesn\'t. I SAW him go down the drain.' },
            { say: 'Will you go down the drain and look for him? You\'re allowed, you\'re a grown-up. And you\'ve got big enough hands for a tortoise.' },
            { do: () => api.setQuest('washed', 2) },
          ] },
          { label: 'I\'ve found Admiral.', if: () => q === 4, leave: true, then: [...tell,
            { say: 'I\'ve got your reward. I saved it.' }, { who: '', say: 'Tuck tips everything he\'s got into your hand: four copper and a button. It\'s a splendid button, with an anchor on it.' }, { do: () => api.earn(4) }, washedEnd(S.flags.washPlan),
            { who: '', say: 'Prudence walks you to the corner, presses five silver into your hand and folds your fingers over it. She can\'t quite manage to say what it\'s for.' }, { do: () => { api.earn(500); api.shift('merchants', 1, 'You found Tuck\'s tortoise.'); } },
          ] },
          { label: 'How\'s Admiral?', if: () => q === 5, leave: true, then: [{ say: ({ up: S.flags.admiralWoke ? 'He bit the coal scuttle! He\'s SO well!' : 'Shh! He\'s asleep in the cupboard. I\'m allowed to look at him on Wednesdays. ONE look.', ticket: 'He\'s at Halfway\'s till spring. His ticket\'s on my wall, and I cross off a day every time I brush my teeth. I\'ve brushed them LOADS.', down: 'We\'re going to see him! I\'ve got a biscuit for Halfway and a biscuit for Admiral. He can\'t have his till he wakes up. That\'s in spring.' })[S.flags.washEnd], made: true }] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'Is it a sort of tortoise?',
      about: {
        squirrel: { made: true, say: ['Can your squirrel meet Admiral? It\'d have to be really quiet. And it\'d have to wait till spring.'] },
        admiral: { made: true, say: (S) => (S.quests.washed >= 5 ? ['He\'s a hundred and four. I\'m seven and a bit. So he\'s in charge of our house.'] : ['He\'s green, and he\'s got a chip out of his shell, just here. He likes yellow food. If you find a tortoise and it hasn\'t got a chip, that\'s a different tortoise, and you have to put it back.']) },
        sewers: { made: true, say: ['It goes all the way to the sea. Or it goes to the middle of the world. Mr Buckle told me one and Mum told me the other one, and then Mum said come away from that drain.'] },
        caves: { made: true, say: ['I\'m not allowed in the caves. I\'m not even allowed on the steps. I\'m allowed as far as the lamp, and that\'s not ANYWHERE.'] },
        tanners: { made: true, say: ['There used to be cows all down here. INSIDE OUT ones.'] },
        geese: { made: true, say: ['Are the geese really as big as a house? A little house? Or as big as MY house?'] },
        halfway: { made: true, say: (S) => (S.quests.washed >= 5 ? ['She\'s got somebody\'s TEETH on her shelf! False ones! They\'ve got a label on and everything!'] : ['Half way to where?']) },
      } },
    { id: 'prudence', map: 'tanners', x: 7, y: 7, dir: 0, name: 'Prudence Welt', faction: 'merchants',
      look: { size: 'm', skin: '#e2ad84', hair: '#5a3424', top: '#7a3f5a', legs: '#4a2f44', cut: 'bun', robe: true },
      talk: meet('prudence', [
        { say: 'We aren\'t tanners, I should say. The leather was all a very long time ago. It\'s only the name that\'s stayed.', made: true },
        { who: '', say: 'You hadn\'t said anything. You may have sniffed.' },
      ], (S, api) => [{ say: S.quests.washed >= 5 ? ({ up: 'Admiral\'s in the cupboard above the stove, so I\'m not permitted to cook. On my own stove.', ticket: 'I\'ve told Tuck that spring is a long way off. He tells me it\'s ninety-one goes with the toothbrush.', down: 'I\'m making a cushion for Halfway\'s chair. I\'ve chosen a dark cloth, because of the... well, because of where she lives.' })[S.flags.washEnd] : api.night() ? 'I\'ve put Tuck to bed twice. He keeps getting up again to wave to the drain from his window.' : 'Tuck won\'t come away from that grate. I can see him from the kitchen. I can see him from every window we\'ve got.', made: true }], [
        { label: 'Your boy\'s asked me to find his tortoise.', if: (S) => S.flags['met:tuck'] && (S.quests.washed || 0) < 3, leave: true, then: [
          { say: 'Oh, he hasn\'t.', made: true }, { say: 'It was that heavy rain in October. It washed him down the drain. He went round twice first. I heard it.' },
          { say: 'I told Tuck he\'d gone to live on a farm in Squishnestashire. It\'s what my mother told me, about our horse.' },
          { say: 'If you should find him down there. Find his shell, I mean. Would you tell Tuck you\'d seen him in a field?' },
          { do: (S, api) => { if ((S.quests.washed || 0) < 2) api.setQuest('washed', 2); } },
        ] },
      ]),
      shrug: 'I\'m sure somebody deals with that.',
      about: {
        tanners: { src: 'Lore/Places/The Tanners.md', say: ['We\'re on the hill, you know, right beside the Castle. On a clear evening we can watch everybody arriving for the parties.', 'It only smells when it rains.'] },
        castle: { made: true, say: ['We\'ve been invited twice. Well, the first one was sent to us by mistake. And the second one, I\'m afraid, we were only given because we were standing in the wrong queue.'] },
        admiral: { made: true, say: (S) => (S.quests.washed >= 5 ? ['Admiral was my grandfather\'s, a present, and he never would say who from. I thought I\'d lost him, you know. And one can\'t very well go about in mourning for a tortoise, so I didn\'t tell anyone.'] : ['He\'s a tortoise. He was a tortoise. He\'s on a farm, a very nice farm.']) },
        sewers: { made: true, say: ['I\'m sure I know nothing about it. Nobody respectable does. That\'s why they put a lid on it.'] },
        caves: { made: true, say: ['Two people came up those steps and past my window, a woman leading a man who was grey from head to foot. I had the kettle on before I\'d even thought about it, but by the time I got the door open they\'d gone.'] },
        halfway: { made: true, say: (S) => (S.flags.washEnd === 'down' ? ['She keeps everything. She had my glove, the one I lost when I was nine. She\'d written a LABEL for it.'] : ['I beg your pardon? Halfway to what?']) },
      } },
    { id: 'buckle', map: 'tanners', x: 27, y: 8, dir: 0, name: 'Mr Buckle', faction: 'merchants', voice: { pace: 0.85, pitch: 0.9, breath: 1.8 },
      look: { size: 'm', skin: '#d8a888', hair: '#e2e2e6', top: '#6a5a4a', legs: '#4a4038', beard: '#e2e2e6', cut: 'bald', hunch: true },
      talk: [(S, api) => {
        const met = S.flags['met:buckle']; S.flags['met:buckle'] = true;
        return [...(met ? [{ say: S.flags.ringHome ? 'Look at that. The ring still goes on, with a bit of soap.' : 'Come and stand on the left. The drain\'s on the right, and so\'s the smell.', made: true }] : [
          { say: 'My great-grandad was the last proper tanner on this street. Four vats of hides he had, right under where you\'re standing. That\'s why the drain\'s so big, see. You could get a cow down that.', made: true, learn: ['sewers'] },
          { who: '', say: 'You ask if a cow ever did go down it.' }, { say: 'Once.' },
        ]), { menu: [
          { label: 'Is this ring yours?', if: () => api.has('ring'), leave: true, then: [
            { who: '', say: 'You drop the ring into his palm. Mr Buckle reads the label Halfway tied on it. Then he turns the label over and reads the back, where there isn\'t anything written.' },
            { say: 'I never told my wife I\'d lost it. Eleven years I said it was in my other waistcoat. I\'ve only ever had the one waistcoat.' },
            { say: 'She must have known. She used to ask me how the waistcoat was.' }, { who: '', say: 'Mr Buckle doesn\'t say anything more for a bit. You find something to look at on the other side of the street.' },
            { do: () => { api.take('ring'); S.flags.ringHome = true; api.shift('merchants', 1, 'You found Mr Buckle\'s wedding ring.'); } },
          ] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'Before my time, that. So it must\'ve been a good long while back.',
      about: {
        sewers: { made: true, say: ['There\'s two channels down there, and a wheel to each. Fill the one and you empty the other. You\'ll never get them both full. It was cheaper, building it like that.', 'You can\'t tell water what to do. But turn those wheels and you can tell it which of the two ways to go.'] },
        tanners: { made: true, say: ['They put the rich folk up here for the high ground. My lot were here already. Nobody else would have it, and the new ones never asked why.'] },
        caves: { src: 'Lore/Places/The UKaves.md', say: ['The drains come out at the bottom, into the caves. Nobody dug those. The lads were digging the drain, and a shovel went clean through into nothing.'] },
        castle: { made: true, say: ['Great-grandad made gloves for the Castle, and they never paid him. It\'s in the book still. I look it over now and then.'] },
        admiral: { made: true, say: ['He bit me once, the year of the comet. Not that comet. The one before.'] },
      } },
    // ------------------------------------ the foot of the cliff, and the dig
    { id: 'nib', map: 'cliff', x: 23, y: 10, dir: 0, still: true, name: 'Nib Tuppence', faction: 'families',
      look: { size: 's', skin: '#e8b48a', hair: '#c2552f', top: '#3f7a8c', legs: '#4a3a5a', hat: 'cap', hatCol: '#d0a030' },
      talk: [(S, api) => {
        const met = S.flags['met:nib']; S.flags['met:nib'] = true;
        return [...(met ? [{ say: 'Candles! Mugs! I\'m obliged to tell you the mugs don\'t light.', made: true }] : [
          { say: 'I was stood right here, not selling a candle to a fella, and two people walk out of that cave. Out! Nobody\'d gone in! I\'d have sold them a candle!', src: 'Lore/Places/The UKaves.md' },
          { say: 'She\'s leading him, because he can\'t see, poor soul, and he\'s ash all over. I says, where\'ve you two come from, then? And she says, "the UK".' },
          { say: 'And by the Thursday I had it on a mug. This mug!' },
        ]), { menu: [
          { label: 'I\'ll have a mug, please. (30 copper)', if: () => !S.flags.gotMug, then: [() => (api.pay(30) ? [{ do: () => { S.flags.gotMug = true; } }, { who: '', say: 'Your mug says THE UK, over a drawing of a hole. Nib\'s dropped a candle in it and hasn\'t charged you.', fx: 'coin' }] : [{ who: '', say: 'You haven\'t got thirty copper.' }])] },
          { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
        ] }];
      }],
      shrug: 'If it\'s not on the mug, I don\'t know it.',
      about: {
        caves: { src: 'Lore/Places/The UKaves.md', say: ['People ask me about the caves and I say, they go down. How far down? they say. And I say, well, how many candles d\'you want?', 'The College wants me to stop calling it "the UK". They\'ve got their own word for it. I put their word on a mug once. I\'ve still got all of those mugs.'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Them two from the caves? Offered them a candle. She says no, she doesn\'t need one. He says it\'d only be wasted on him. Ever so nice about it, he was.'] },
        dig: { made: true, say: ['There\'s three of them on the dig, and they get their candles and biscuits off me. Bunt, the lad on the rope, he\'s asked me what the date is twice today.'] },
        castle: { made: true, say: ['It\'s right over our heads, and bits come off. I\'ve had a hat so far, and half a cake.'] },
        tanners: { made: true, say: ['It\'s 311 steps up. That\'s official, I\'ve not counted them myself. I know a fella who did and got 319, and him and me aren\'t speaking.'] },
        redline: { made: true, say: ['That\'s home, the Red Line. I only come out here for the tourists. Oh, we get tourists. There\'s been two.'] },
      } },
    { id: 'osric', map: 'dig', x: 9, y: 9, dir: 1, name: 'Osric Plumb', faction: 'college',
      look: { size: 'd', skin: '#c98d62', hair: '#8c8c96', beard: '#8c8c96', top: '#5a7a4c', legs: '#4a4038', hat: 'cap', hatCol: '#c9a24a' },
      talk: [(S, api) => digTalk(S, api, 'osric')],
      shrug: 'Is it a rock? No? Then you\'ll want Hester.',
      about: {
        caves: { src: 'Lore/Places/The UKaves.md', say: ['Water did this. One drip, and then another drip, for longer than you or I can usefully imagine. They go down further than we had string for.'] },
        dig: { made: true, say: (S) => (doneRope(S) && !digOpen(S) ? ['We\'ve closed, you know. I did begin packing my chair. Then I found I was sitting in it.'] : ['Six years, and we are forty yards in. One could go faster, I dare say, but one keeps having to put down the shovel and explain things to Hester.']) },
        college: { made: true, say: ['Once a year the College sends us a form. HAS THE QUESTION BEEN ANSWERED? We have a box each. I write "Yes, water", and Hester writes "Yes, people".'] },
        sewers: { made: true, say: ['The sewer\'s all brick. I do feel for bricks. There\'s a decent rock in there somewhere, and somebody\'s gone and cooked it.'] },
      } },
    { id: 'hester', map: 'dig', x: 17, y: 9, dir: 2, name: 'Hester Quire', faction: 'college',
      look: { size: 'm', skin: '#6a4230', hair: '#1c1420', top: '#b0603a', legs: '#4a3a30', cut: 'bun', specs: true },
      talk: [(S, api) => digTalk(S, api, 'hester')],
      shrug: 'Did somebody make it? If nobody made it, it\'s Osric\'s, and you\'ll have to go and ask him. I\'m so sorry.',
      about: {
        caves: { src: 'Lore/Places/The UKaves.md', say: ['People! People made them, every single one. Look at the floors. Level! Swept! And don\'t say water, when did water ever pick up a broom?'] },
        dig: { made: true, say: (S) => (doneRope(S) && !digOpen(S) ? ['They\'ve closed us! I\'m packed, that\'s all my finds, done. There\'s just this flat stone. It\'s a very good one, and I don\'t know what to do with it. It\'s Osric\'s.'] : ['He labels my finds ROCK! And yes, fine, they\'re made of rock, I know they\'re made of rock, that is NOT the point!']) },
        college: { made: true, say: ['The College wants one line. Who made the caves, or what, in one line! I\'ve sent four hundred pages. Osric\'s sent four hundred more to say I\'m wrong, and he wrote them with my pen. Our pen.'] },
        maps: { made: true, say: ['You know what the official map has for the caves? A bat. A little picture of a bat! And they call that scholarship!'] },
      } },
    { id: 'bunt', map: 'dig', x: 15, y: 4, dir: 0, when: (S) => !(S.flags.buntLost && !S.flags.buntFound) && !(doneRope(S) && later(S, 'ropeDay')), name: 'Bunt', faction: 'college', still: true,
      look: { size: 'm', skin: '#f0cfa8', hair: '#d8a24a', top: '#4a6a9a', legs: '#3a3a4a', cut: 'tuft' },
      talk: [(S) => [
        { say: S.flags.buntFound ? 'Six hundred and one steps, it was. I counted all of them. And I\'m never standing about in the dark again, I\'ve sworn. I did it out loud, so it counts.' : S.flags['met:bunt'] ? 'I\'ve still got the rope.' : 'I\'m holding the rope.', made: true },
        { if: () => !S.flags['met:bunt'], then: [{ do: () => { S.flags['met:bunt'] = true; } }, { who: '', say: 'You follow the rope with your eyes, across the floor and off into the dark. It\'s lying completely slack.' }, { say: 'Some people went in with the other end and asked if I\'d mind holding this one. They said they\'d be ever so quick. That was on the Tuesday.' }, { who: '', say: 'You ask him which Tuesday. His mouth opens, and you watch him do a sum he\'s been trying very hard not to do.' }] },
        { menu: [{ label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true }] },
      ]],
      shrug: 'Sorry, I don\'t know. I\'m just on the rope.',
      about: {
        dig: { made: true, say: ['Oh, they\'re both ever so clever, Mr Plumb and Miss Quire. I did them one pot of tea once, so they had to share, and nobody argued till it was gone.', 'I\'m supposed to be going home for the holiday. Only nobody\'s actually said I can, and if I went there\'d be no one on the rope, would there?'] },
        caves: { made: true, say: ['There\'s a noise at night. It\'s from further down than the rope goes. Miss Quire says it\'s a person and Mr Plumb says it\'s wind, and I\'m sure they\'d know, only... it\'s got a TUNE.'] },
        college: { made: true, say: ['First-year, at the College. I\'m doing Divination. I wasn\'t sure what to pick, but my gran had already foreseen it.'] },
      } },
    // He went in after the rope. He is only down here until somebody finds him.
    { id: 'buntlost', map: 'tunnels', x: 28, y: 28, dir: 1, when: (S) => S.flags.buntLost && !S.flags.buntFound, name: 'Bunt', faction: 'college', still: true,
      look: { size: 'm', skin: '#f0cfa8', hair: '#d8a24a', top: '#4a6a9a', legs: '#3a3a4a', cut: 'tuft' },
      talk: [(S, api) => [
        { say: 'Hello? Is that... are you a person?', made: true }, { who: '', say: 'You say that you are.' },
        { say: 'The rope PULLED, so I thought it was them coming back, and I came in to help. I kept hauling it in, and then I got to the end and there wasn\'t anybody on it.' },
        { say: 'Then my candle went out. And you\'re meant to stay put if you\'re lost, so people can find you. So I have. I\'ve not moved an inch.' },
        { say: 'Somebody did go by. In slippers! They had a lamp, and I said hello, and they said, "Mind the step, dear," and there wasn\'t a step. So I think I might have made them up.' }, { do: () => api.clue('slippers') },
        { menu: [
          { label: 'Hold on to my sleeve. (Lead him out)', leave: true, then: [
            { who: '', say: 'He takes your sleeve in both hands, just like he held the rope.' },
            ...(S.flags.lightOut ? [{ say: 'Oh! I\'ve got matches. I\'ve had them the whole time, only there wasn\'t any candle left to light. Sorry.' }, { who: '', say: 'You hold out the lamp. He pats his way down your arm to find it, strikes a match, and there you both are, grinning at each other in an ordinary tunnel.', fx: 'match' }, { do: () => { S.flags.lightOut = false; } }] : api.sees() ? [{ say: 'You can SEE? Oh, lucky.' }, { who: '', say: '"Step here," you tell him. "Big one. Mind your head. You\'re doing really well." You heard about somebody else who was talked out of these caves in the dark, one step at a time, and that worked out all right.', src: 'Sessions/Session Zero.md' }] : []),
            { who: '', say: 'You follow the map back, turn by turn, and Bunt counts every single step out loud.' },
            { do: () => { S.flags.buntFound = true; } },
            { do: async () => { await api.travel('dig', 14, 2, 0, 'Six hundred and one steps back to the dig.'); } },
            { who: 'Osric Plumb', say: 'Bunt! Good heavens. We thought you were holding the rope.' }, { who: 'Hester Quire', say: 'YOU thought. I said he\'d gone! I said it\'s too quiet, didn\'t I say? I said!' },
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
          ...(met ? [{ say: S.flags.whoClimbs === 'up' ? 'There you are! I\'ve been UP. I\'ve had dinner with a whole table of people, and I only knew the one. Oh, and feet!' : S.flags.whoClimbs === 'down' ? 'Feet! He wipes his. He brings his own chair, too, and he won\'t let me dust it.' : q >= 5 && S.flags.washEnd === 'down' ? 'There you are! Feet, and then sit down. There\'s a second chair now, do you see? Forty years, and I never once needed two.' : 'Feet! Yes, I know it\'s a sewer. It\'s my sewer. Wipe them.', made: true, learn: ['halfway'] },
            ...(S.flags.ropeEnd && S.flags['clue:told'] && !S.flags.halfwayNews ? [{ do: () => { S.flags.halfwayNews = true; } }, { say: S.flags.ropeEnd === 'lived' ? 'They came and KNOCKED! Two of them, with biscuits. He says it\'s all grown and she says it\'s all made, and I said, well, it all wants SWEEPING. They\'re coming again on Sunday.' : S.flags.ropeEnd === 'open' ? 'They\'re still at it, those two. It\'s getting nearer, you know. The tapping. I\'ve started putting my good cup away at night.' : 'It\'s gone ever so quiet along there. I used to hear them arguing through the pipe. It was like having the wireless on.' }] : [])] : [
            { say: 'Mind the box.', made: true }, { who: '', say: 'She hasn\'t looked up.' },
            { say: 'I\'m Halfway. It isn\'t my real name. It\'s how far I got.', learn: ['halfway'] },
            { say: 'That was forty years ago. I was climbing up from below to see the City, and I stopped here for a bit of a sit-down. And it\'s nice and dim, and all the news comes down the drains anyway, so what would I want to go up for?' },
            ...(api.sees() ? [{ who: '', say: 'Now she looks at you properly, and at your hands, and sees there\'s no lamp in them.' }, { say: 'You\'re from down home! And you went all the way UP? The whole way? Oh, my dear. Was it... is it worth it?' }] : [{ say: 'The stove\'s lit for visitors. I don\'t need it, I can see perfectly well. You\'re the first, as it happens, so that\'s... well, that\'s a lot of coal. Come and get the good of it.' }]),
          ]),
          { menu: [
            { label: 'There\'s a signpost in the tunnels. Is that yours?', if: () => S.flags['clue:post'] && !S.flags['clue:told'] && !caught(S, api).length, then: [
              { say: 'A signpost? Is there? Fancy that.', made: true }, { who: '', say: 'She moves the kettle an inch to the left, and then she moves it back.' }, { say: 'I couldn\'t tell you, I\'m sure. I never go out. Have you had a look at my shelf?' },
            ] },
            ...(S.flags['clue:post'] && !S.flags['clue:told'] ? caught(S, api) : []).map(([label, step]) => ({ label, leave: true, then: [step, ...halfwayTold(S, api)] })),
            { label: 'I found this in the Well. It\'s for Downstairs.', if: () => api.has('tin'), leave: true, then: [
              { who: '', say: 'She wipes her hands twice before she\'ll touch it. Inside there\'s a slab of harvest toffee that\'s gone quite white, and a note.', made: true },
              { who: '', say: 'DEAR DOWNSTAIRS, THEY ARE BRICKING UP THE STEP ON MONDAY. MR MILLBANK SAYS IT\'S ONLY UNTIL THINGS SETTLE DOWN. WE\'LL KEEP YOUR CHAIR. LOVE, THE TIBBLES.', fx: 'page', learn: ['ceding'] },
              { say: 'They wrote.' }, { say: 'All that time we thought they\'d gone off us. And they WROTE.' }, { who: '', say: 'She cracks the toffee on the corner of the stove and gives you the bigger half. It\'s still good.' },
              { do: () => { api.take('tin'); api.heal(1); api.setQuest('letters', 3); api.token('You delivered the post.'); } }, { say: 'And you\'ll have something else off that shelf. No, don\'t argue.' }, ...shelf(S, api),
            ] },
            { label: 'Do you want to be on my map?', if: () => S.flags['clue:told'] && !S.flags.halfwaySays && S.quests.rope >= 3 && S.quests.rope < 6, then: [
              { say: 'On a map? Me?', made: true }, { who: '', say: 'She thinks about it for as long as it takes the kettle to boil.' },
              { say: 'If I\'m on it, they\'ll come and dig me up. And if I\'m not on it, nobody\'s ever going to come at all. Could you just put that somebody lives here, and they\'ve got to knock?' },
              { who: '', say: 'You could. There\'s a box marked ORIGIN, and it doesn\'t have to say MADE or GREW.' }, { do: () => { S.flags.halfwaySays = true; } },
            ] },
            { label: 'I\'m looking for a tortoise.', if: () => q === 2, leave: true, then: [
              { say: 'Are you, now.' }, { who: '', say: 'She parts the straw with two fingers. Underneath is a green shell with a chip out of it, going up, and down, and up. He\'s breathing.' },
              { say: 'He came down in October, on a toy boat. Still ON it, mind you! Sitting up as calm as you please, round that bend and everything. I thought, now there\'s a proper sailor.' },
              { say: 'He dropped off in November and he\'ll wake in spring, and nobody\'s to wake him sooner. He\'s living off his summer dinners. Awake all winter, he\'d starve. It\'s yellow food he eats, and what have I got down here that\'s yellow?' },
              { say: 'Everything that comes down here is somebody\'s. So I write it a label, which drain and what day, and up it goes on the shelf till they come and ask. They hardly ever do. You\'d think they\'d want to know where it had got to.' },
              { who: '', say: 'You tell her about his boy, Tuck, who shouts down the drain for him every day.' }, { say: 'So THAT\'S who that is! "Admiral!" Every afternoon, "Admiral!" I thought it was a man selling fish.' },
              { do: () => api.setQuest('washed', 3) },
              { say: 'Well, he\'s not mine. I\'ve only been minding him. So... what do you think we ought to do?' },
            ] },
            { label: 'Could I carry him up while he\'s asleep? (He goes home now)', if: () => S.quests.washed === 3, ...settle('up', 'tortoise', [{ say: 'If you\'ve got the arms for it, yes. Keep the box level. Don\'t talk to him. And if you\'re going to sneeze, you put him down first, and then you sneeze. Level, mind.' }, { who: '', say: 'She tucks the straw in all round him. Then she takes it out and tucks it in again.' }, { say: 'I\'ll have to find something else to listen to. He snores, you know. It\'s only a little snore. You won\'t have noticed.' }]) },
            { label: 'Could you write me something to show the boy? (He stays till spring)', if: () => S.quests.washed === 3, ...settle('ticket', 'ticket', [{ say: 'A note? I can do better than a note. I\'ve got TICKETS! I made them in my second year, for the rush.' }, { who: '', say: 'She writes out a ticket for one tortoise and tears it down the middle. Half goes in the straw with him. The other half\'s for you to show Tuck.' }]) },
            { label: 'Could the boy come down here and see him? (He stays till spring, with visitors)', if: () => S.quests.washed === 3, ...settle('down', null, [{ say: 'A child? Down here? To see the tortoise?' }, { who: '', say: 'And to see her, you say.' }, { who: '', say: 'She looks at her chair, the only one. She shuffles it an inch to the left, has a look, and shuffles it back.' }, { say: 'I\'d have to put on something NICE.' }]) },
            { label: 'What\'s on the shelf?', if: () => !S.flags.ringHome && !api.has('ring') && q >= 3, then: [
              { say: 'Oh, boots, mostly. A boat. Somebody\'s teeth, the whole set. And there\'s a letter in a bottle, and no, I haven\'t read it. It\'s private. I wouldn\'t dream. The cork was like that.', made: true },
              { say: 'Now, this came down the same week I did, forty years ago. A wedding ring. And it\'s got its name inside, look, BUCKLE. I thought that was sweet, giving a ring a name.' }, { do: () => api.give('ring') }, { say: 'You take it. You can get up to the street. Find out who lost it, would you?' },
            ] },
            { label: 'What\'s behind that gate?', if: () => !S.flags.gateOpen, then: [
              { say: 'That\'s the way down. It\'s how I came up. Keep left the whole way and you\'ll come to a dig. Go right, and... well, it isn\'t the dig.', src: 'Lore/Places/The UKaves.md' }, { say: 'I only bolt it because it bangs. There, I\'ll open it up for you. Go and see, if you like. And you\'ll come back, won\'t you? People do say they will.' },
              { do: () => { S.flags.gateOpen = true; } }, { who: '', say: 'She goes over to the corner and slides back the bolt. It doesn\'t make a sound. She\'s oiled it every week for forty years.', fx: 'creak' },
            ] },
            { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
          ] },
        ];
      }],
      shrug: 'No, nothing\'s come down about that. I\'ll keep an ear to the drains for you, though. You never know.',
      about: {
        squirrel: { made: true, say: ['Oh, now, who\'s lost a squirrel? Yours? You mean you\'ve still got each other? Well, that\'s lovely. I don\'t often see that, down here.'] },
        admiral: { made: true, say: (S) => (S.quests.washed >= 3 ? ['Admiral\'s no trouble. Best company I\'ve ever had, he is. Mind you, he\'s been asleep for nearly all of it.'] : ['Admiral, is it? Oh, good. I\'ve been calling him Sir.']) },
        caves: { src: 'Lore/Places/The UKaves.md', say: (S) => (S.flags['clue:told'] ? ['It\'s a long way down, home. There\'s a signpost at the other end as well. I learned my letters off it.', 'I like the blue cave. I take my toast there of a Sunday. If you breathe out ever so slowly, it all lights up.'] : ['Ooh, it\'s a long way down, through those caves. My feet hurt just telling you.', 'No, I won\'t draw you a map of it. It\'s not a secret. It\'s just that you\'d go, wouldn\'t you?']) },
        sewers: { made: true, say: ['It was built for the cows. What was left of them, I mean, after the slaughtering. I\'ve never met a cow. I\'ve kept a space on the shelf, just in case.', 'The pink\'s all sugar, from the Red Line. It comes down after a holiday and sets like concrete. You\'ll have met the lump on the second wheel.'] },
        tanners: { made: true, say: ['I know them all by their feet. There\'s a mother, very quick, tap tap tap. Some days she stops over the grate and just stands. She thinks nobody knows.'] },
        candy: { made: true, say: ['It gets into everything, candy. I had two boots out of a lump of it last week, and they didn\'t match. So that\'s not one person with no boots, is it? That\'s two people, hopping.'] },
        party: { src: 'Sessions/Session Zero.md', say: ['Two people went by a while back, the far side of that gate. She was telling him where to put his feet. I nearly said hello. I had my mouth open. I couldn\'t think what came after it.'] },
        moon: { made: true, say: ['The Moon? I\'ve had her in the water, down here. She shone right down the ladder shaft once, and sat in the gutter a whole hour. Lovely manners. I\'d have tidied if I\'d known she was coming.'] },
      } },
    { id: 'tuckdown', map: 'sewer', x: 26, y: 19, dir: 1, when: (S) => S.flags.washEnd === 'down' && later(S, 'washDay'), name: 'Tuck Welt', faction: 'merchants', still: true, voice: { pitch: 1.12, loud: 0.6, breath: 2.5 },
      look: { size: 's', skin: '#e8b48a', hair: '#7a4a2a', top: '#4f7fa8', legs: '#5a4630', cut: 'tuft' },
      talk: [{ say: 'Shhh! Listen! He\'s SNORING. That\'s Admiral doing that!', made: true }, { who: '', say: 'You hold your breath and listen. It\'s like somebody very small, sawing a matchstick in half.' }] },
  ];
  /** The two at the dig. They finish each other's sentences, and always wrongly. */
  function digTalk(S, api, id) {
    const osric = id === 'osric', other = osric ? 'Hester Quire' : 'Osric Plumb', q = S.quests.rope || 0, met = S.flags['met:' + id]; S.flags['met:' + id] = true;
    const lost = S.flags.buntLost && !S.flags.buntFound, over = doneRope(S), lived = S.flags.ropeEnd === 'lived', mine = S.flags.ropeEnd === (osric ? 'grew' : 'made'), theirs = S.flags.ropeEnd === (osric ? 'made' : 'grew');
    const hello = met ? [{ say: lost ? 'Have you seen Bunt? He was minding the rope for us. Now the rope\'s gone, and so\'s he.' : over ? (mine ? 'I was right. Six years I\'ve been right, and now the College says so too. I thought it\'d feel like more than this.' : theirs ? 'So I was wrong about the caves. I\'m trying to write a nice letter of congratulations. This is my ninth.' : lived ? (osric ? 'We had to KNOCK. At my own cave! It is, I will say, an excellent stove.' : 'Somebody LIVES in there! She\'s been sweeping that floor for FORTY YEARS! I SAID it was swept! I\'ve said so since the first DAY!') : S.flags.ropeBack ? `They've stamped you NOT PROVEN! ${osric ? 'I have a drawer of those. One gets quite fond of them.' : 'I\'ve papered my OFFICE with those! Welcome to SCHOLARSHIP!'}` : 'The dig\'s still OPEN! We\'ve got ANOTHER WHOLE YEAR! I\'ll have proved I\'m right by spring, you watch!') : osric ? 'These caves grew.' : 'These caves were made.', made: true }]
      : osric ? [{ say: 'Osric Plumb. I\'m a geologist. This cave you\'re standing in took a million years to form, and it did it all by itself.', made: true, learn: ['dig'] }, { who: other, say: 'It took ELEVEN WEEKS! With CHISELS! You can see the MARKS, Osric!' }, { say: 'That, I\'m afraid, is Hester. An archaeologist. She believes the cave was MADE.' }, { who: '', say: 'He says "made" the way other people say "sneezed on".' }]
        : [{ say: 'Hester Quire, archaeologist. Mind how you tread, somebody built that floor!', made: true, learn: ['dig'] }, { who: other, say: 'It\'s only a FLOOR because it\'s at the BOTTOM!' }, { say: 'That\'s Osric. He\'s a geologist. He thinks it just HAPPENED, because that\'s less work.' }];
    const news = over && !met ? [{ say: mine ? 'The College has come down on my side, by the way. Six years I\'ve been right. I thought it\'d feel like more than this.' : theirs ? 'The College has ruled, and I was wrong. I\'m being very good about it. Look at me.' : lived ? 'And we\'ve got a NEIGHBOUR!' : 'And the dig\'s staying OPEN!', made: true }] : [];
    return [...hello, ...news, { menu: [
      { label: 'I\'ve come to draw the tunnels.', if: () => q === 2, leave: true, then: [
        { say: osric ? 'Ah. So you\'re to write the word in the box. Six years, and it comes down to one word, and one of us has been wasting our time.' : 'So it\'s YOU who writes the word in the box! One word! One of us has just thrown away six YEARS, and you get to say who!', made: true },
        { say: 'The tunnels start at the back of this cave. There are four landmarks in there that we can\'t agree about, and I want all four on your map.' },
        ...(osric ? [{ say: 'Do find the crack in the floor, a fair way in. Look closely at the edges. That was one piece of rock, and it split, all on its own. I only ask that you look.' }, { who: other, say: 'And there\'s a STAIR! Make him explain the STAIR!' }, { say: 'There is also a signpost. It isn\'t natural, and it isn\'t Hester\'s, and somebody keeps cleaning it. We\'ve agreed not to talk about it.' }]
          : [{ say: 'There\'s a stair in there, and somebody cut it. Look at the chisel marks! A child could see it. I\'ve shown it to a child.' }, { who: other, say: 'There is also a CRACK! Have her explain the CRACK!' }, { say: 'And there\'s a signpost, and somebody keeps CLEANING it. It isn\'t him, and it isn\'t me, and I\'ve asked Bunt. We don\'t talk about the signpost.' }]),
        { say: 'The rope only goes to the hole at the far end, and nobody\'s tugged on it for weeks. Anywhere else, you\'ll be going by the map you\'ve drawn. If it\'s a good one, you\'ll be back for tea.' },
        { do: () => { api.setQuest('rope', 3); api.sketch(); } },
      ] },
      { label: 'I heard somebody calling in the tunnels.', if: () => lost, leave: true, then: [{ say: 'That\'s Bunt! Oh, he\'s not safe in there with a candle. He\'s a lovely boy, but he breathes too hard.' }, { say: 'Would you go and find Bunt? We\'d only argue about the way, and then there\'d be three of us lost.' }, { who: '', say: 'You think back. The voice came from somewhere below the long bend.' }] },
      { label: 'I\'ve finished the map.', if: () => q === 5, leave: true, then: [{ who: '', say: 'You unroll the map. Osric leans in over one shoulder, Hester over the other, and for ages neither of them says a word.' }, { say: osric ? `You've called it "${spotName(S, 'crack')}". Hm. Well, now. It's a good crack.` : `"${spotName(S, 'stair')}"? That's what you've called my stair? Well. It's a good stair.` }, { who: other, say: osric ? 'It\'s a good MAP.' : 'It\'s a good MAP.' }, { who: '', say: 'Osric and Hester have just agreed about something. It looks like the first time, and neither of them knows what to say next.' }, { say: 'Take the map to Lartha, in Divination. There\'s a box on it for whether the caves were made, or grew. So if you could just put... no. Put what you think.' }] },
      { label: 'Ask about...', then: [{ ask: true }] }, { label: 'Leave.', leave: true },
    ] }];
  }

  Object.assign(uses, {
    // the four
    longstair: [
      { who: '', say: 'Wet steps climb through the rock and stop dead at a blank wall. Each one comes up to your hip. Somebody cut them: there are chisel marks all the way up, so big that your whole thumb fits inside one.', made: true },
      { look: { id: 'stair', label: 'Look over the stair', none: 'Two steps up, you\'re flat on your back, wheezing. From down here you can see that the wall at the top isn\'t rock at all. It\'s red brick, with the mortar bulging out on this side. It was built from the other side.',
        tiers: [[5, 'You count nineteen steps, every one exactly the same height. Whoever cut them wouldn\'t have needed to measure. They just made each one a comfortable step up, for them.'], [10, 'The chisel marks all slant upwards, so whoever this was started at the bottom, and cut their way up.'], [15, 'The wall at the top isn\'t rock. It\'s red brick, a lot newer than the stair, and the mortar has bulged out on this side. So it was built from the other side.']] } },
      ...nameIt('stair', () => ['Mind Your Knees', 'Somebody Else\'s Stair', 'The Second Thought']),
    ],
    blueroom: [
      { who: '', say: 'The whole cave glows a soft, pale blue, and it\'s all mushrooms, hundreds of them. You hold your breath, and they dim. You let it out, slowly, and the light comes swimming back across the room.', made: true, fx: 'shimmer' },
      (S, api) => (api.sees() ? [{ who: '', say: 'You know these mushrooms from home. You had an aunt who couldn\'t be left alone with them.' }] : []),
      { look: { id: 'blue', label: 'Look over the cave', none: 'Blue. Really, really blue. You\'re so busy looking that you walk into a flat stone, at the side of the cave.',
        tiers: [[5, 'They\'re growing in rows. Wobbly rows, but rows, as if somebody went along planting them.'], [10, 'Maybe this was a garden, and it\'s had a very long time to run wild. Or maybe mushrooms grow where the damp is, and the damp runs in lines.'], [15, 'Somebody\'s worn a path through them, no wider than one pair of feet. It goes to a flat stone at the side of the cave, and back again.']] } },
      ...nameIt('blue', () => ['The Blue Room', 'Breathe Out', 'Good Night']),
    ],
    waypost: [
      { who: '', say: 'The post stands taller than you, its corners still crisp, with a neat fan picked out in gold near the top. It belongs outside a grand hotel, and it\'s in a tunnel full of puddles.', made: true },
      (S, api) => [{ who: '', say: reads(S, api) ? `Small, square letters, and you can read them.${api.sees() ? ' You haven\'t seen that writing since you were little.' : ''} MUNCHKINLAND, they say, and how far, in a measure nobody uses up here. Under that, MIND THE STEP.` : 'Small, square writing, in no language you know.', fx: 'page' },
        { who: '', say: `Moss has crept over everything else down here, but somebody keeps coming back to scrape it off the letters.${reads(S, api) || S.flags['clue:post'] ? '' : ' You copy them down, in case you meet anybody who can read them.'}` },
        { do: () => { if (!S.quests.roaddown) api.setQuest('roaddown', 1); api.reach('roaddown', 2); api.clue('post'); } }],
      { look: { id: 'post', label: 'Look over the post', none: 'You walk all the way round it, looking up, and tread on something soft. It\'s a slice of toast, with one bite out of it. It\'s still warm.',
        tiers: [[5, 'This isn\'t the same stone as the walls. Somebody lugged it here from somewhere else, and it must weigh as much as a horse.'], [10, 'The writing faces down the tunnel, for people climbing up from below. You\'ve come up on it from behind.'], [15, 'You feel about on top and find a socket for a lamp. Your finger comes out black. That\'s fresh soot, so it\'s been lit lately.']] } },
      ...nameIt('post', (S, api) => ['Good Manners', 'Whatever It Says', ...(api.sees() ? ['Mind the Step'] : ['The Back of a Sign'])]),
    ],
    floorcrack: [
      { who: '', say: 'The floor\'s split here, a crack as long as you are and as wide as your hand. Warm air breathes up out of it, and riding on the air, very faintly, there\'s music.', made: true, fx: 'jazz' },
      { who: '', say: 'Nobody cut this. The two edges would fit back together like a snapped biscuit. It was one stone, and it split.' },
      { look: { id: 'crack', label: 'Look over the crack', none: 'You press your eye to the crack. All you can see is a gold light, miles down, like a stranger\'s window when you\'re out walking in the cold.',
        tiers: [[5, 'That\'s a trumpet, a very long way down, and whoever\'s playing it is having the night of their life.'], [10, 'You get a noseful of the air coming up: smoke, oranges, and somebody\'s very expensive coat.'], [15, 'You rap on the floor twice, to see if it\'s hollow. Nothing. Then, from underneath: thump, thump, thump. It sounds like a broom handle.']] } },
      ...nameIt('crack', () => ['The Neighbours', 'Keep It Down', 'Second Trumpet']),
    ],
    hello: [(S) => (S.flags.buntLost && !S.flags.buntFound && !S.flags.heardBunt ? [{ do: () => { S.flags.heardBunt = true; } }, { who: '', say: 'Somebody says, "Hello?"' }, { who: '', say: 'Whoever it is sounds young, and scared, and is putting on a deep voice to hide it. It came from lower down on your map, so there must be a passage there you haven\'t found.' }] : [])],
    ropecoil: [(S) => [{ who: '', say: S.flags.buntFound ? 'The rope\'s been knotted round a boulder the size of a pony, and the rest of it runs away through the tunnels to the hole. Nobody has to stand here holding it now.' : S.flags.buntLost ? 'No Bunt, and no rope. There\'s a scuffed patch in the dust where he stood, right by the mouth of the tunnels.' : 'One end of this coil runs off into the dark. You give it a little tug. You wait. Then, from a long way in, something gives a little tug back.', made: true, fx: 'rope' }]],
    trestle: [(S) => (S.quests.rope >= 6 && !digOpen(S) && Math.floor(S.clock / 24) > S.flags.ropeDay ? [{ who: '', say: 'Bare boards. Every find\'s been wrapped up and packed away.', made: true }] : [{ who: '', say: 'Every find on the table has a label. Most say TOOL. On most of those, TOOL\'s been crossed out and ROCK written in, in a different ink. On one, ROCK\'s been crossed out too, and TOOL written back in pencil, hard enough to rip the card.', made: true }])],
    spoil: [{ who: '', say: 'Somebody\'s sorted this heap of dirt into two careful piles, natural and not. Somebody else has been along since with a shovel.', made: true }],
    potplant: [{ who: '', say: 'This plant reads palms. It leans out of its pot, slides a leaf under your hand and goes over your palm line by line. Then it pats you on the wrist and leans back.', made: true }],
    // the sewer
    tannergrate: [(S, api) => {
      const q = S.quests.washed || 0;
      return [{ who: '', say: 'An iron drain grate, a yard across, with a ladder leading down into the dark. The air drifting up is cool and sickly, like a sweet shop after a flood.', made: true, learn: ['sewers'] },
        ...(q < 2 && !S.flags['met:halfway'] ? [{ who: '', say: 'You\'ve got no reason to climb down there, and you\'re in no hurry to find one.' }] : [{ menu: [
          { label: 'Climb down into the sewer.', leave: true, then: [{ do: async () => { await api.travel('sewer', 5, 4, 0, 'You climb down.'); } }, { if: () => !S.flags.sawSewer, then: [{ do: () => { S.flags.sawSewer = true; } }, { who: '', say: api.sees() ? 'You can see every brick. It\'s a pleasant sort of dark, with a bit of an echo to it, and you feel very nearly at home.' : api.has('lantern') || api.has('lamp') ? 'Your light reaches a few feet of wet wall. Past that, it\'s black.' : 'You can just make out your own hands, and not much past them. You should\'ve brought a lantern.', fx: 'drip' }] }] },
          { label: 'Leave it.', leave: true },
        ] }])];
    }],
    ladderup: [(S, api) => [{ who: '', say: 'The ladder climbs to a grate at street level, and daylight falls through the bars in stripes. That\'s your way out.', made: true }, { menu: [{ label: 'Climb up to the Tanners.', leave: true, then: [{ do: async () => { await api.travel('tanners', 18, 10, 0, 'You climb up.'); } }] }, { label: 'Not yet.', leave: true }] }]],
    drainpipe: [{ who: '', say: 'A fat pink drop of sugar water swells at the lip of the pipe, hangs there, wobbling, and slurps back up.', made: true, fx: 'drip' }],
    sluice: [(S) => [{ who: '', say: S.flags.sluice ? 'The wheel\'s been turned. This side\'s channel has drained down to wet brick, so you can walk straight across, and you can hear the water rushing along the far one instead.' : 'A yard of pinkish water fills the near channel, too deep to cross. Beside it there\'s an iron wheel for moving the water, with an arrow to show you which way to turn it. The arrow has a head at both ends.', made: true }, { menu: [
      { label: 'Turn the wheel. (The water changes sides)', leave: true, then: [{ do: () => { S.flags.sluice = !S.flags.sluice; } }, () => [{ who: '', say: S.flags.sluice ? 'You heave until something pops, and it\'s the wheel, luckily. Round it spins. The near channel gurgles away to nothing, the far one fills up, and you can walk across on this side.' : 'You wind it back, and the near channel roars full again. No crossing now.', fx: 'sluice' }]] },
      { label: 'Leave the wheel alone.', leave: true },
    ] }]],
    sluice2: [(S, api) => {
      if (S.flags.clogGone) return [{ who: '', say: S.flags.sluice ? 'The second wheel. Right now the far channel\'s full, so you can\'t go on, and the near one you crossed is empty.' : 'The second wheel. The far channel\'s drained, so the way on is clear. The one you crossed to get here is full.', made: true }, { menu: [
        { label: 'Turn the wheel. (The water changes sides)', leave: true, then: [{ do: () => { S.flags.sluice = !S.flags.sluice; } }, () => [{ who: '', say: S.flags.sluice ? 'Round it goes. The far channel fills, the near one drains, and you can get back the way you came.' : 'You turn it. The near channel floods behind you and the far one empties with a long, wet, very rude noise. The way on is clear.', fx: 'sluice' }]] },
        { label: 'Leave the wheel alone.', leave: true },
      ] }];
      const free = [{ do: () => { S.flags.clogGone = true; api.shift('mechanics', 1, 'You unblocked the sewer under the Tanners.'); } }, { who: '', say: 'No more taffy. The second wheel\'s still dripping, but it turns easily.' }];
      return [
        { who: '', say: 'Somewhere inside this enormous lump of taffy there\'s a second wheel, and it won\'t turn till you\'ve got the taffy off. Years of the stuff have washed down from the Red Line and stuck, and it\'s collected boots, spoons and a hat on the way.', made: true },
        { who: '', say: 'The taffy shuffles round, all by itself, until the hat\'s facing you.', fx: 'clog' },
        { menu: [
          { label: 'Wind it round the wheel. (Intelligence)', leave: true, then: [{ check: { stat: 'int', dc: 6, planned: true, label: 'Find the end of the taffy, and wind', hurt: 'The taffy slaps you across the face.', pal: 'snuffles all round the taffy, hunting for a loose end' }, pass: [{ who: '', say: 'You work a loose end free, hitch it to the wheel and start winding. The taffy groans. It peels off the wall a yard at a time, round and round, until you\'re standing next to the biggest sweet in the City.' }, { who: '', say: 'You put your shoulder to it and roll it into the channel, and off it floats, leaving the wheel clear. The hat\'s the last thing to go round the bend, and you\'d swear it tips to you.' }, ...free], fail: [{ who: '', say: 'You tug a loose end. The taffy tugs back, then swings a boot at your head.' }, { battle: 'clog', win: [{ who: '', say: 'That does it for the taffy. It peels itself off the wheel, slithers into the channel and floats away, and then a strand comes back for the hat.' }, ...free], lose: clogLose(api) }] }] },
          { label: 'Fight the taffy. (Prowess)', leave: true, then: [{ battle: 'clog', win: [{ who: '', say: 'The taffy\'s had enough. It lets go of the wheel, flops into the channel and bobs off downstream, holding its hat on.' }, ...free], lose: clogLose(api) }] },
          { label: 'Leave it alone.', leave: true },
        ] },
      ];
    }],
    sumpgate: [(S, api) => (S.map !== 'tunnels' ? [{ who: '', say: 'Behind this iron gate, steps lead down into the dark. It\'s bolted, and the bolt\'s shiny with fresh oil, so somebody looks after it. Better ask them before you go sliding it open.', made: true, fx: 'creak' }] : [
      { who: '', say: 'The iron gate\'s bolted on the far side. Through the bars you can smell sugar, and somebody\'s toast.', made: true, fx: 'creak' }, { do: () => api.clue('toast') },
      { menu: [{ label: 'Knock.', leave: true, then: S.flags.whoClimbs === 'up' && api.night() ? [{ who: '', say: 'You bang on the iron, and nobody comes. She\'s out for the evening.', fx: 'knock' }] : [
        { who: '', say: 'You bang on the iron. A long way off, a plate goes down on a table.', fx: 'knock' },
        ...(S.flags['met:halfway'] ? [{ who: 'Halfway', say: 'It\'s you! Well, why didn\'t you SAY?' }] : [{ who: 'Halfway', say: 'If that\'s the College, I\'ve gone out!' }, { menu: [
          { label: 'I\'m only making a map.', leave: true, then: [{ who: 'Halfway', say: 'Am I on it?' }, { who: '', say: 'Not yet, you tell her.' }, { who: 'Halfway', say: 'Hm.' }] },
          { label: 'I followed the toast.', leave: true, then: [{ who: 'Halfway', say: 'Did you? All that way? Well, there\'s plenty of toast.' }] },
        ] }]),
        { who: '', say: 'Somebody pads up to the other side in slippers, and slides back the bolt. It doesn\'t make a sound. By the time you\'ve pushed the gate open she\'s halfway back to her stove.', fx: 'creak' },
        { do: () => { S.flags.gateOpen = true; } }, { who: 'Halfway', say: 'Feet!' },
      ] }, { label: 'Leave it.', leave: true }] },
    ])],
    lostshelf: [(S, api) => [{ who: '', say: 'Little lost things, in neat rows, and every one has a tag with what it is, which drain it came down and the date. BOOT, LEFT. Another BOOT, LEFT. BOAT, HIS. TEETH (NOT MINE).', made: true },
      { who: '', say: `You turn one over. On the back it says the same thing again, in small square letters.${S.flags['clue:post'] && !S.flags['clue:told'] ? ' You get out the ones that you copied off the signpost. It\'s the same writing.' : ''}` }, { do: () => api.clue('labels') }, ...(S.flags.washEnd === 'down' ? [{ who: '', say: 'There\'s a gap on the shelf, with the tag still lying in it. GLOVE, CHILD\'S, it says, in small square writing. Underneath, in the same hand, she\'s added ASKED FOR.' }] : [])]],
    stove: [{ who: '', say: 'A little iron stove, with the kettle just starting to sing, and one cup.', made: true, fx: 'crackle' }],
    armchair: [(S) => [{ who: '', say: S.flags.washEnd === 'down' ? 'There\'s a new cushion on the armchair, made of something dark, with a tortoise sewn on it.' : 'One person\'s been sitting in this armchair for so many years that it\'s squashed into exactly their shape.', made: true }]],
    tortoisebox: [(S) => [{ who: '', say: S.quests.washed >= 3 ? 'In a box of straw, a green shell rises, and stops, and sinks again. He\'s fast asleep. The card propped against it says NOT UNTIL SPRING.' : 'A wooden box, full of straw. There\'s a card on the front that says DO NOT.', made: true }]],
  });
  function clogLose(api) {
    return [{ who: '', say: 'You wake up sticky from head to toe, at the foot of the ladder, where the water\'s dumped you. Somebody\'s folded a coat under your head and slipped away again.' }, { do: () => api.carriedOut('sewer', 5, 4, 0) }];
  }

  npcs.push(...redline, ...redline2, ...party, ...college, ...railway, ...coast, ...below);
  // What people who were here already have to say about it.
  for (const [id, about] of Object.entries({
    robert: { caves: { src: 'Sessions/Session Zero.md', say: ['Caves? I\'d just mopped this floor, and in come two people black with cave dirt.', 'I asked where they\'d been, and they pointed DOWN. At my floor!'] } },
    oldmunchkin: { caves: { src: 'Lore/Places/The UKaves.md', say: ['There\'s deep caves under the City. Gran said there was a road went down, with a signpost on it, and the way she said it, I ate my soup and didn\'t ask her another thing.'] } },
    student: { caves: { src: 'Lore/Places/The UKaves.md', say: ['The College pays geologists and archaeologists to study them. Imagine! They\'re never going to finish. You\'d be set for life.'] }, dig: { made: true, say: ['There\'s two of them on it, and they\'ve shared one tent for six years. Both of them have put in for a wall down the middle.'] } },
    dwarf: { caves: { made: true, say: ['Dwarves won\'t dig there. It\'s already been dug. You ask yourself who by, and then you go home and have your dinner.'] }, sewers: { made: true, say: ['The one under the Tanners bungs up with candy. Every year somebody gets sent down to clear it, and every year they come back with one boot.'] } },
    regular: { caves: { made: true, say: ['I knew a man who went into the caves. He came out again. That\'s the whole story. People are always disappointed.'] } },
    mapmaker: { caves: { made: true, say: ['On our map, the caves are a small bat. It\'s a very accurate bat.'] }, tanners: { made: true, say: ['I\'ve got the Tanners exactly right. Ask anybody who lives there. They\'ll complain to you about the stink all day long, but never about my map.'] } },
    tibb: { dig: { made: true, say: ['Bunt\'s on that dig! He\'s my room-mate! Is he back? I thought he\'d be back by now. I\'ve been eating his biscuits.'] } },
    alby: { sewers: { made: true, say: ['I think about them when I\'m washing up. It all ends up down there, doesn\'t it? I always picture somebody right at the bottom, catching it in a bucket. I hope they get a sit-down.'] }, dig: { made: true, say: ['I send tea out to them, and the cups come back clean. Every time! Somebody brought those people up nicely.'] } },
    rivet: { sewers: { made: true, say: ['There\'s two wheels down there. If one won\'t turn, don\'t force it, go and check the other. That\'s all plumbing is. Plumbers just charge you more for it.'] } },
    bambi: { sewers: { made: true, say: ['All the rinsings off my baking tins go down there, sugar and all. It\'s not bothering anybody, is it?'] } },
  })) {
    const n = npcs.find((k) => k.id === id);
    for (const [k, a] of Object.entries(about)) { if (n.about[k]) throw new Error(`${id} already has something to say about ${k}`); n.about[k] = a; }
  }

  // What people say about the weather, before anything else and once a day.
  // All of it is made up, and none of it matters to a job. The party has none:
  // their lines are their players'. Snow never outlasts the fall, so nobody
  // talks about yesterday's.
  const smalltalk = { made: true, lines: {
    hob: { rain: 'Rain brings them on, see. What I cut this morning\'ll want cutting again by teatime.', storm: 'I\'ve come down off the ladder. I\'m not stupid.', wind: 'I can\'t get a straight line today. I go to cut, and it ducks. There, see that? Ducked.', snow: 'I\'ll leave the snow on a bit. It covers that dip. You can\'t see the dip, can you? Good.' },
    dagny: { rain: 'I\'ve brought my soap out. It\'s raining, and that\'s the nearest I\'ve had to a bath since the moon stopped.', storm: 'Don\'t tell Ottar there\'s a storm on. He\'s holding a spanner, and he\'d only worry.', wind: 'If the wind blows Ottar over, does that count as lying down? I\'d better look it up before it gets any stronger.', snow: 'There\'s snow on Ottar\'s shoulders. I was going to brush him off, but he looks that peaceful. I\'ll do it at dinner time.' },
    ziggy: { rain: 'It\'s raining. I could run between the drops, if anybody\'d let me run.', storm: 'Was that thunder, or was that a job? That sounded like a job.', wind: 'You hear that? Even the wind\'s going somewhere.', snow: 'It\'s snowing. Look at it, look how slow it comes down! It\'s like watching Slo Mo put his shoes on.' },
    minnie: { rain: 'This rain will send the high notes flat. It\'s no good for anything left out of doors, and that includes you.', storm: 'Early again. That thunder never waits for the beat.', wind: 'Hold on to your sheet music, dear. Both hands.', snow: 'Gloves on, please. A pianist looks after her fingers, and so should everybody else.' },
    barrow: { rain: 'Everything\'s heavier wet.', storm: 'I don\'t carry metal in this.', wind: 'Carried a mattress in a wind like this once. Ended up in Hamlet.', snow: 'You can just slide things, in this. Feels like cheating.' },
    lartha: { rain: 'You\'ve left a window open at home, with all this rain. Oh, no, don\'t worry. You\'ve shut it.', storm: 'That was the fourth thunderclap. There are eleven altogether.', wind: 'Your hat\'s in the river. Sorry, not yet. Hold on to it if you like, but that\'s where it\'s going.', snow: 'We had this snow down for the ninth. It\'s sent us a very nice letter of apology.' },
    tuck: { rain: 'It rained much more than this when Admiral went. It was coming down, and sideways, and some of it was going UP.', storm: 'Admiral doesn\'t like bangs. I hope he\'s got something to hide under.', wind: 'My flag blew down the drain. It\'s all right, though. Admiral\'s got it now.', snow: 'I made a snow tortoise. Look, I did his chip and his feet. He\'s still not Admiral.' },
    prudence: { rain: 'I am so sorry about the smell. There is no smell.', storm: 'Ours is the highest street in the City. My husband was so proud of that when we bought the house.', wind: 'Well, at least the smell\'s all going to the Castle today.', snow: 'You can\'t smell a thing in the snow. One week a year, we simply live on top of a hill beside a castle.' },
    buckle: { rain: 'Ah, that\'s the old tannery coming up. Rain does that. Go on, get a good lungful.', storm: 'Great-grandad used to say thunder was the cows coming back.', wind: 'I used to have a hat. Good hat, it was. Windy street, this.', snow: 'It always melts first over the four vats. There, there, there, and you\'re stood on the other. I could walk round them with my eyes shut.' },
    nib: { rain: 'Get in out of the wet! Lovely dry cave! Candles!', storm: 'Hear that? That was a bit of the Castle coming off. Sounded expensive.', wind: 'Watch this. I\'m going to sell somebody a lit candle in a gale.', snow: 'Mugs! For your hot drinks! Get your hot... I don\'t do hot drinks. I do candles.' },
    mab: { rain: 'Lovely! That\'s them washed for me.', storm: 'Turnips don\'t mind thunder. I went and had a look at them.', wind: 'If you see a hat go past, it\'s mine.', snow: 'I only left them out an hour! Now which of these is turnips and which is snow? Here, kick that one for me.' },
    odda: { rain: 'Wet cabbages weigh more. They think I haven\'t noticed. I\'ve noticed.', storm: 'Thunder upsets the runes, so it\'ll be a bumpy one. I\'ve told the squash.', wind: 'Somebody opened both doors at once, and whoosh, there went a whole roll of singles! I was chasing them till lunch.', snow: 'However late the trains get in this snow, they\'re on time. I\'m to say they\'re on time. So... they\'re on time!' },
    punt: { rain: 'It is raining outside. It is not raining in here. I do not permit it.', storm: 'All trains are running as normal. Please do not touch anything metal, or damp, or the door.', wind: 'We have the wind behind us today! It makes no difference to the speed. I have had it put up on the board.', snow: 'This is the right kind of snow. I went out and spoke to it.' },
    plume: { rain: 'It\'ll be fine at Seaside. It\'s always fine there, dear. I\'ve seen a picture.', storm: 'They\'ll have this at home too, I expect. They\'ll be saying, I do hope she\'s all right, out in that. And I\'m in here, dear, with a hat on!', wind: 'It can\'t have my hat, dear. I\'ve pinned it to me.', snow: 'I\'ve brought the wrong shoes for snow, and I don\'t care.' },
    wren: { rain: 'That fizzing\'s just the runes getting wet. It\'s fine. It\'s only a noise. It\'s fine.', storm: 'There\'s a line down somewhere, and guess who\'s off to mend it. It\'ll be the far end. It\'s never once been the near end.', wind: 'The wind had my hat once. It turned up at Third Stop, and I live at the other end of the line!', snow: 'The runes won\'t let it land. It gets nearly down to the rail, and then it changes its mind.' },
    thrupp: { rain: 'Rain\'s good for cabbages! We voted on that once, and it was fourteen to nothing. I\'ve got the result in a frame.', storm: 'It thundered, so I rang the bell at it. And then, dear, it ANSWERED me!', wind: 'Seven of us say it\'s a west wind. I expect you can work out the other seven for yourself.', snow: 'A touch of frost makes a cabbage sweeter, did you know that? And there was I thinking they couldn\'t be improved!' },
    wat: { rain: 'Wet cabbages are slippery. One went... right over the car. So did the next one. Sorry.', storm: 'Lightning likes tall things. It\'s flat for eleven miles... and then me. So I load sitting down.', wind: 'You have to aim a bit to the left in this wind.', snow: 'I loaded a snowball by mistake. It was round... it was with the others. It\'s off to the City now. I hope it likes it there.' },
    nell: { rain: 'If you get right down in the cabbages, the rain bounces off the leaves and it rains UP!', storm: 'You count after the flash! First I got to nine before the bang, and then the next one was at the end of OUR FIELD! I hope it comes closer!', wind: 'If I held on to a big enough leaf I\'d blow right away from here. GOOD.', snow: 'We made fourteen snowmen, one for every voter. Seven there, seven there, and they\'re NOT SPEAKING.' },
    onley: { rain: 'Rain! Washes the onions right out of your eyes. Best day I\'ve had all month.', storm: 'That\'s hit the third stop. No... no, that was past them. I think it was past them. Could you see?', wind: 'A good wind takes the onion smell off our hands and gives it to somebody else. Nobody\'s complained but the cows.', snow: 'I went out for the white onions this morning. White onions, in snow. I felt about for an hour and came home with a stone.' },
    sib: { rain: 'The rain\'s getting into the post box, poor thing. I\'m going to build it a little roof. With a gutter, so it doesn\'t drip on anybody posting.', storm: 'The post still goes, in this. It\'s eleven steps from the box to the train, and I do run nine of them.', wind: 'The wind had a letter out of my hand once. It went off towards Hamlet. I did wonder...', snow: 'You can see where everybody\'s walked, in the snow. Nobody\'s been by the box. Well, it\'s cold.' },
    tam: { rain: 'Is it raining? I thought that was me.', storm: 'Is it a big one? I can\'t see it for tears. Lovely noise, though!', wind: 'It\'s all blowing that way today, the smell. Oh, those poor people. Does anyone live over there?', snow: 'They last for ever in the cold, onions. Mum says I\'m the same.' },
    tim: { rain: 'Wet steps. They\'ll all be in by supper. I\'ve made up every bed.', storm: 'If anybody asks you to hold up a metal rod for their research, say no, and send them to me. Every storm, there\'s one.', wind: 'Grit in the eye, all day long, one after another. I\'m beginning to think it\'s the same bit of grit and they\'re passing it round.', snow: 'Snow means wrists. You slip, you stick a hand out, and there\'s your sprain. I\'ll have a queue of them by tonight.' },
    brow: { rain: 'The rain goes straight in my eyes! Is that what eyebrows are for? Nobody ever said!', storm: 'That thunder\'s got me really worried. I wish my face could tell you.', wind: 'My whole forehead can feel that wind.', snow: 'Snow keeps settling where my eyebrows were, right up high, and I look thrilled about it. I can\'t not.' },
    eustace: { rain: 'It\'s coming in! Right there, look, through the bit of roof I mended myself!', storm: 'Oh, I\'d love to catch some of that lightning! Four bolts, that\'s all I\'d need! Four bolts and a big enough jar!', wind: 'The wind gets down into the furnace and, WHOOF, up she goes! Look at that! Come and look! Now get back! Get BACK!', snow: 'Every snowflake\'s different, they say! Every single one! Well, who\'s CHECKING? Nobody! I\'ve asked!' },
    muriel: { rain: 'The rain isn\'t getting in through the roof. It\'s getting in through what Eustace did to the roof.', storm: 'Eustace has put a jar on the roof to catch the lightning. I\'ve taken the lid away twice now.', wind: 'I\'ve put a weight on everything that matters, and on Eustace.', snow: 'I nearly put a blanket over the crate. That corner gets so cold. For a crate, I mean.' },
    fillibus: { rain: 'Rain? I\'ve heard about it, darling. I\'m always in here, and we haven\'t had any weather since the accident.', storm: 'That storm\'s not one of mine, darling. I do wish it were. I\'d be so proud.', wind: 'Hmm, I expect that\'s a relation of my little air elemental. How nice of it to visit.', snow: 'Is it snowing? How chic. I\'ll have my eyes done to match.' },
    jasper: { rain: 'I shall stay indoors, I think. One has joints.', storm: 'I was struck by lightning once, in the courtyard. I have pointed north ever since.', wind: 'I believe the wind is whistling through me. I do apologise.', snow: 'I stood guard in snow as deep as this, when I was alive. In the morning they dug four of us out. One of us proved to be a statue.' },
    gloop: { rain: 'It always rains where I\'m working. I bring it with me.', storm: 'Bad night to be out in. Good night for finding out who else was.', wind: 'That\'s three of my cigarettes the wind\'s put out. One, I\'d let it go. Three, I\'m starting to think it\'s personal.', snow: 'I like snow. Everybody who walks through it signs their name.' },
    jeff: { rain: 'Bro, look, it\'s steaming off me! Tssss! I\'m a kettle!', storm: 'Do NOT race lightning. I raced it.', wind: 'Nobody ever stands downwind of me, bro. I get it.', snow: 'I went for a run and it melted, like, a whole path. People are using it! I made a road!' },
    carver: { rain: 'Look at it run. Finds every slip I ever made, rain does, and stops to point.', storm: 'Yes, it\'s lightning. Yes, this is a metal chisel. Go on. Say something.', wind: 'I was doing an R. Dust in my eye, hand slipped. It\'s a B now.', snow: 'Snow\'s filled in all my letters. Whole arch, blank. Best it\'s ever looked.' },
    tibb: { rain: 'It\'s soaked right through! It weighs a ton! It\'s more of a bean soup than a bean bag!', storm: 'Orsa says we should go in because of the lightning. But we\'re on a RUN!', wind: 'I kick it and the wind kicks it back! Orsa, you can go in! I don\'t need you!', snow: 'We\'ve lost it again! It\'s white! Who makes a white bean bag?' },
    orsa: { rain: 'There\'s a spell for keeping the rain off. It\'s on my course, in fact. We reach it next year.', storm: 'I\'ve explained to Tibb that we\'re the tallest things on an open lawn, in lightning. Tibb has explained to me that we\'re on a run.', wind: 'If the wind moves it, that isn\'t cheating. We voted.', snow: 'No two snowflakes are alike, supposedly. I\'d compared nine when I was made to stop.' },
    queuer: { rain: 'People do come in out of the rain, you know. There might be a proper queue. I\'ve left room.', storm: 'I\'ve been counting between the flash and the bang, and it\'s moving off. It\'s letting somebody else have a go.', wind: 'They do drift a bit, the stones, when it\'s windy. I wouldn\'t want to rush them.', snow: 'I hear it\'s snowing! I\'d love to have seen it, but I\'d have lost my place.' },
    crome: { rain: 'There\'s a form for blocked gutters. I\'ve sent it. To the gutters.', storm: 'That crash will be the roof tiles. It\'s a separate form for each tile.', wind: 'Could you close the door? My papers are... were... Thank you.', snow: 'I went outside, you know. Only to look. It\'s covered everything up, and it\'s all so tidy.' },
    ottoline: { rain: 'They do say rain drives people into libraries, so I\'ve put out another chair. That makes two!', storm: 'The books don\'t care for thunder. There\'s one behind me just now. Don\'t look, it thinks nobody\'s noticed.', wind: 'A leaf blew in under the door this morning. I stamped it.', snow: 'It\'s always quiet in here. But when it snows, it\'s as if we\'d all agreed on it. I do like that.' },
    sedge: { rain: 'I ought to know where all this rain goes, really. There was a whole book about it.', storm: 'Was that thunder? Oh, good. I thought it was my stomach.', wind: 'Please keep the door shut! That\'s forty loose pages, and I never numbered them.', snow: 'Is it winter? It was October. I sat down in October.' },
    oldelf: { rain: 'It rained in chapter four, also.', storm: 'We used to make storms by hand.', wind: 'One does not get the winds one used to.', snow: 'Ah. This will be somebody\'s first snow. How nice for them.' },
    martha: { rain: 'Feet, darling! On the mat. No, not that mat, that\'s the dry mat. The other one. There.', storm: 'I\'ve eleven crates of glass crossing a river just now. This minute. So tell me about your term, darling, tell me anything.', wind: 'Everything\'s got a paperweight on it today, so don\'t lift any. They\'re stock as well, you know. They have their own page.', snow: 'I ordered the path salt in August. I did get some looks. Walk in all right, did you, darling?' },
    alby: { rain: 'I swept that quad. Now it\'s swept and wet.', storm: 'You\'re all right in here, the walls are ever so thick. Come and sit by the teapot till it\'s blown over. It\'s warm there.', wind: 'I sweep up the leaves at half past seven, and by nine the wind\'s put every one of them back where it was.', snow: 'I cleared the path, and it snowed, so I cleared it again. I don\'t mind. You look back and there\'s a path. You don\'t get that with pots.' },
    penny: { rain: 'I love the rain on this roof. There\'s a rune up there that makes it softer. People have tried to get it to stop the rain completely, but it won\'t.', storm: 'You\'re safe from the storm in here. You\'re safe from nearly everything in here.', wind: 'Somebody left the door open and my homework blew away. That\'s really what happened!', snow: 'If you look really close, every snowflake\'s a tiny rune. They don\'t do anything. I think they\'re just practising.' },
    dunnage: { rain: 'It\'s raining. You see? Damp.', storm: 'I\'ve put the bucket out for the storm. It was out already, but still.', wind: 'It gets very draughty on these stairs when it blows. I\'ve made a note of it, in the book.', snow: 'Wipe your feet, if you would. Snow\'s only damp that hasn\'t started yet.' },
    bettina: { rain: 'I\'m trying to go round in time with the rain, but it will keep speeding up.', storm: 'That thunder made me jump, right in the middle of number one hundred and ninety. Look at it. It\'s got a corner.', wind: 'The wind makes the candles lean, and then the spirals lean.', snow: 'It\'s snowing. I\'ll look at it when I\'ve finished this one.' },
    hallow: { rain: 'It\'s raining. Have some soup.', storm: 'That\'s thunder. You\'ll have soup, and you\'ll sit away from the door.', wind: 'The wind\'s in the oven flue, so the loaves lean. There\'s nothing wrong with a loaf that leans.', snow: 'It\'s snowing, so there\'s soup and there\'s a pudding. You\'re having both. Sit down.' },
    oldmunchkin: { rain: 'Good, good. The river\'s been looking ever so thin.', storm: 'Hear that? That\'s the river. You\'re not meant to hear her from here.', wind: 'Wind\'s dead against the river. Poor thing won\'t know if she\'s coming or going.', snow: 'It\'ll settle on everything else, but not on the river. She won\'t have it.' },
    student: { rain: 'There\'s a spell for this. We don\'t get it till next year.', storm: 'That was just thunder. I think. It\'s usually us.', wind: 'Those are my lecture notes. Were. Bye, notes.', snow: 'I tested it, in case it was magic. It\'s just snow. Good snow, though.' },
    posy: { rain: 'The bean bag\'s soaked! It weighs the same as a cat!', storm: 'Bess says I\'m not allowed up the ladder in this. I didn\'t even want to go up the ladder! But now I\'m not allowed!', wind: 'I light one and, there, hear that? That\'s the one before gone out again. Right. Back I go.', snow: 'Everyone keeps saying how bright the lamps are! It\'s only the snow. I\'ve been saying thank you, though.' },
    bess: { rain: 'I\'ve a dry sock in my pocket, in case this one gets soaked and we need a new bag.', storm: 'I\'ve roped the ladder and the lamp together. One of them\'s holding the other one up, and I couldn\'t tell you which.', wind: 'Oh, we still play in the wind. You just do more running.', snow: 'I like a bit of snow. You can drop the bag and it doesn\'t make a sound, and Posy\'s none the wiser.' },
    farmer: { rain: 'That\'s done more work today than I\'ve done all week. Let it get on.', storm: 'That\'ll be the squash flat by morning. Flat and sopping wet, the lot of it.', wind: 'Hold on to your hat! This one\'s my spare. The good one blew off, and it\'s in Hamlet now.', snow: 'Well, that\'s the field gone under. No more work on that one today. Or on any of the others. Terrible shame.' },
    dwarf: { rain: 'So it just falls out of the sky? On everybody? No wonder nobody lives up here.', storm: 'We don\'t get thunder underground. I miss underground.', wind: 'Hear that rattling, up top? Something\'s worked loose. Somebody wants to get up there with a spanner.', snow: 'Here, there\'s bits coming off the sky. Is it meant to do that? Should we be telling somebody?' },
    cornerkid: { rain: 'I\'m not wet. My hair\'s meant to be like this.', storm: 'I\'m not scared of thunder. I\'m just stood in this doorway. Near it. I\'m stood near it.', wind: 'Seen a hat go past? Not that I\'m bothered.', snow: 'I\'m not making a snowman. I\'m just next to one. It\'s only a carrot. People have carrots.' },
    mapmaker: { rain: 'The ink\'s running. We\'ve gained two rivers since lunch.', storm: 'I\'ve got both hands on the map to stop it blowing away, and now I\'ve nothing left to draw with!', wind: 'North\'s blown off the map! It was only a small arrow.', snow: 'It\'s all white out here, and so\'s my paper. That\'s the map finished!' },
    robert: { rain: 'Feet on the mat, please. And again.', storm: 'Sit it out in here, you won\'t want to be in that. Only sheltering, they all tell me, and then it\'s an ale.', wind: 'Keep hold of that door. The wind\'ll have it off you.', snow: 'Boots! Knock the snow off outside. Then you can have the fire, once that lot have had their turn.' },
    mender: { rain: 'No, that\'s just wet. Wet\'s not an injury.', storm: 'If lightning hits you, come straight in and see me. Unless you\'re... oh. Hm.', wind: 'Three in already today. All the same roof tile. It bounces, you know, off a skull.', snow: 'Snowball injuries. Eleven so far. One poor man\'s had a turnip in it. You could see the shape of it on his forehead, leaves and all.' },
    regular: { rain: 'I\'m only in because of the rain. Yesterday? Yesterday was the sun. You can\'t sit out in that.', storm: 'Can\'t go home in that. Nobody could! Same again.', wind: 'I leaned on that wind all the way here. Got in, shut the door, nothing to lean on. Flat on my face.', snow: 'I\'ve seen the snow. I saw it from the door. That\'s plenty of snow.' },
    shopkeep: { rain: 'Lovely weather for lanterns!', storm: 'Open as usual! Don\'t mind the crash, that was only the sign coming down!', wind: 'If you see an awning fly over, it\'s ours!', snow: 'Lanterns! Rope! Things that get warm if you hold on to them long enough!' },
    ellis: { rain: 'They come in to dry their spectacles when it\'s wet. I\'ve hung a cloth by the door for them.', storm: 'I don\'t grind in thunder. It makes me jump, and the jump goes into the glass, and then some poor soul\'s got to look through it.', wind: 'There\'s grit in this wind, and grit scratches. It\'s bad for spectacles and quite good for me.', snow: 'You\'re squinting at that snow. Don\'t stop for me. That\'s how it starts.' },
    farmhand: { rain: 'It\'s the same field. It\'s wetter.', storm: 'There\'s lightning about, and I\'ve had a look round, and I\'m the tallest thing in this field. So that\'s a bit of a worry.', wind: 'See the leaves? They all went that way. Now they\'re all going this way. You\'ve come on a good day.', snow: 'The field\'s under there. I think. I haven\'t actually checked.' },
    elder: { rain: 'It rains on Hamlet too. They haven\'t managed to stop that.', storm: 'I\'ve seen worse storms. I\'ve seen them from this chair.', wind: 'All this wind, and look at the mist. It hasn\'t budged an inch.', snow: 'Snow\'s the only thing that\'s ever got to Hamlet without a form to fill in.' },
    mistfarmer: { rain: 'The rain goes shiny, coming through the mist. I don\'t look up any more.', storm: 'You can\'t see a storm coming, in this mist. First I know of it, I\'m wet.', wind: 'Feel that wind? It\'s going straight through the mist and not shifting it one bit!', snow: 'White snow, shiny mist, I can\'t see a thing! I\'ve been going about all day with my arms out in front.' },
    child: { rain: 'I\'m a fish.', storm: 'That was the LOUDEST one! That one!', wind: 'If I jump, the wind takes me further. Watch. Did you see? Watch.', snow: 'I ATE some snow.' },
    barley: { rain: 'Roof\'s keeping the rain off me, just where I\'m standing. That\'s all I ask of it these days.', storm: 'I\'ve counted the leaks and I\'ve counted the buckets, and I\'m a bucket short.', wind: 'If the wind wants the sign, it can have it. I know what it says.', snow: 'We look shut, with all this snow. I\'ve been out twice and stood there, so people can see we\'re open.' },
    lastfarmer: { rain: 'This is the last farm. After me, that rain\'s got nothing left to fall on.', storm: 'Storms come in off the empty country. I get them before anybody.', wind: 'There\'s nothing between here and the mountains to stop the wind. There\'s me.', snow: 'With the snow down I can\'t see where my land stops. Could be all mine, that. Right up to the mountains.' },
    bambi: { rain: 'This damp gets in the bread and it goes all soft. People tell me they like it like that. They\'re being nice.', storm: 'Get in under my awning, quick! It\'s mostly holes, I\'m sorry, but you can have the dry bit.', wind: 'That\'s my flour in your hair. It\'s in everybody\'s. I\'m ever so sorry.', snow: 'I\'ve been sweeping out here all morning, and I\'ve stopped being able to tell the snow from my flour.' },
    kathy: { rain: 'The rain\'s put this candle out four times. I\'ve lit it five.', storm: 'Oh, NOW they all want candles. Where were they when it was sunny?', wind: 'Candles, in this wind. I know. Don\'t you say a word.', snow: 'One candle in a window, and the snow coming down. Oh, it\'s lovely. And guess who sells the candle!' },
    decimal: { rain: 'Forty-one puddles. The whole street. I\'ve been stood here a while.', storm: 'Flash, then you count till the bang. It was six. It\'s five now.', wind: 'I had that money in piles. They were neat. Look at it now.', snow: 'I\'d got to nine hundred snowflakes, and then they all stuck together.' },
    blink: { rain: 'You can see everything from here. Today it\'s rain.', storm: 'I know where that lightning landed. Don\'t ask me where. It\'s private.', wind: 'Everything\'s moving. I look, and it\'s a bush. I look, and it\'s a hat. It\'s never anybody.', snow: 'They all leave footprints. I can see where everybody\'s been. I\'ve never been so happy.' },
    later: { rain: 'I\'m going in out of this. I am. Later.', storm: 'I\'ll get under something in a minute.', wind: 'All right, I\'m going! Stop shoving! I was already going!', snow: 'I said I\'d go in when it stops. Only it\'s not... it isn\'t stopping, is it?' },
    deuce: { rain: 'Wet money\'s still money. Takes longer to count, that\'s all.', storm: 'No one buying, no one selling. It\'s almost peaceful.', wind: 'Hang on to your purse. It\'s the wind you want to watch today, for once, and not us.', snow: 'Look at that, all clean. Doesn\'t suit the street. Give it an hour.' },
    pim: { rain: 'The rain\'s laughing! Oh. No, that\'s me.', storm: 'That wasn\'t the end! It can\'t just go bang like it\'s the end!', wind: 'My hat blew off! But I haven\'t got a hat. So whose was it?', snow: 'If you lie down in it and get up again, there\'s two of you. That one\'s me as well.' },
    tansy: { rain: 'Rain gets in the pails and waters the sap down. We sell that lot to the College.', storm: 'I should fetch the pails in. But you don\'t go near a mint tree in thunder, so they can stop out.', wind: 'Shh, listen. That\'s all the trees, clinking.', snow: 'The trees look iced. I know. Everybody says it.' },
    fitch: { rain: 'It makes the sugar run, rain. I\'m stuck to my coat. From the inside.', storm: 'If a big branch comes down in this, I\'ve got first go. I\'m saying it now.', wind: 'The wind\'s bringing the humbugs down, over by the stream. I\'ve been over a few times. To tidy.', snow: 'You can\'t tell what\'s snow and what\'s sugar. I\'ve been going round checking. That was snow.' },
    hesper: { rain: 'Rain? That\'s only the sea, being thorough.', storm: 'Nobody\'s rowing out in this, and nobody here\'s daft enough to ask me.', wind: 'Grab hold of something. Then check what it\'s holding on to.', snow: 'All that way down, and straight into the sea. What a waste of effort.' },
    dob: { rain: 'Wet.', storm: 'Loud, that.', wind: 'Mm. Windy.', snow: 'Pretty, snow.' },
    littledob: { rain: 'The fish don\'t know it\'s raining. I asked them.', storm: 'Dad\'s tied me on so I don\'t blow away. Look at the knot, though! It\'s a really good one.', wind: 'Hold your coat open! You can LEAN on the wind!', snow: 'I caught a snowflake on this side of the harbour AND one on that side.' },
    lugg: { rain: '"In: a great deal of rain."', storm: 'The ledger\'s inside my shirt, and it\'s staying there until this is over. It\'s perfectly dry. Me? Oh, no, I\'m soaked.', wind: '"Out: one hat, by wind."', snow: 'I did try to count it, for the ledger. I got quite a long way. It can\'t be done.' },
    pomfret: { rain: 'Rain dilutes the vanilla.', storm: 'ICES! IC... no. No, I\'ll put the brake on.', wind: 'The wind took the cart off down the beach without me. It sold more than I do.', snow: 'I\'m selling ice in the snow. I do know. I just wanted you to know that I know.' },
    wrensea: { rain: 'Look, see how it beads up on the runes? It only does that if they\'ve been polished properly. I polished those.', storm: 'My coat\'s soaked, there\'s a storm on, and I\'m hugging a railway. So that\'s how I am.', wind: 'Hear that? The whole line hums in the wind. That\'s a B flat. It ought to be an A. It\'s fine. It\'s not fine.', snow: 'Watch the snow over the rail. There! It gets a hand\'s width away and changes its mind. That\'s the runes pushing. I could watch it all day.' },
    plumesea: { rain: 'It\'s raining on the sea, dear. You\'d think it had plenty.', storm: 'Go indoors? Oh no, dear. This is what I paid for.', wind: 'I\'m holding my hat, and I\'m having a lovely time.', snow: 'Snow, at the seaside! Nobody told me. And they haven\'t charged extra.' },
    mikey: { rain: 'Makes things grow, this. I could do without it.', storm: 'I\'m not small. It\'s a very big storm.', wind: 'I\'m all right. I\'m too heavy to blow over. I\'m... pretty heavy.', snow: 'If I stand still in this, I get taller.' },
    feywell: { rain: 'Poor rain. All that way, and straight down the Well without so much as a sit down.', storm: 'Oh, somebody up there\'s having a feeling.', wind: 'The wind asked us for our name. We said no.', snow: 'They are all different. We asked each of them, and it took the whole day.' },
    surveyor: { rain: 'Street\'s a finger longer in the wet. I\'ve made a note. Mind the puddle, I\'m using it.', storm: 'Yes, it\'s a tall metal rod. Yes, that\'s thunder. I had noticed, thank you.', wind: 'That line was dead straight until the wind got hold of it.', snow: 'I\'ve measured the snow. It\'ll be a different depth tomorrow. I\'ve written that down as well.' },
    doorman: { rain: 'Do wipe your feet. Today I must insist.', storm: 'You\'re welcome to the doorstep until it passes. Just the doorstep, mind.', wind: 'I\'m holding the door so it doesn\'t blow away. Between ourselves, it\'s also holding me.', snow: 'Snow off the feet, please. And the hat. And the... what is that, there, on your shoulder?' },
    nonna: { rain: 'You\'re wet! All over my floor, you\'re wet. Sit. Eat. Then you\'ll be wet and full.', storm: 'Thunder, pff. It\'s only noise. The Don made worse when he was two, with a pot and a spoon. Sit, your dinner\'s ready.', wind: 'Shut the door. Now shut it properly.', snow: 'You came out in the snow, in that coat? Who let you? Sit, I\'ll get you something hot. I\'m not asking.' },
    errata: { rain: 'I love rain. They run in to get dry and they go home with a pamphlet. Here, you\'re wet, have a pamphlet.', storm: 'Borrow an umbrella! Nobody\'s ever brought one back, and we\'ve got more than we started with.', wind: 'The wind got in and shuffled all the pamphlets. I was going to sort them, but I\'ve read it through and it\'s better.', snow: 'We had a snowball fight with the people over the road! Nobody won. We planned it that way, it took two meetings.' },
    phineas: { rain: 'Rain! It fills the cars up till I\'m running a yard full of baths, and then I get asked why they\'re late.', storm: 'Nothing\'s running, it\'s the storm. Nothing runs in fine weather either, but today I\'ve got a reason!', wind: 'See those cars swaying? They\'re meant to sway. They\'re not meant to sway like THAT. Hang on. OI!', snow: 'Have you seen track two? The snow lands on the sigils, and the sigils chuck it back, so it\'s snowing upward. I ought to be cross about it.' },
    rivet: { rain: 'Lovely for the ducks, rain. I\'ll be scraping rust for a month.', storm: 'Don\'t touch the chain while there\'s lightning about. I know I always say don\'t touch the chain. Today you\'d light up.', wind: 'Hear that rattling? That\'s every bolt I\'ve not got to yet. All right, all right, I\'m coming.', snow: 'I don\'t like snow. Everything goes quiet, and I can\'t hear what\'s loose.' },
    bill: { rain: 'The awning leaks on one side. Stand on the other side, love. No, that side.', storm: 'You\'re not going out in that. Sit in the back till the storm\'s over. There\'s soup. There\'s always soup, what do you take me for?', wind: 'That wind\'s had my sign off twice, and twice I\'ve got the ladder out and hung it back up. It can try again if it likes. It\'s a nice sign, that.', snow: 'Everybody gets a bone for the pot when it snows. Everybody. If anybody tells you they\'re managing, you tell them Bill said.' },
    don: { rain: 'All this rain, and you came anyway. Give somebody that coat, darling, and have something warm.', storm: 'Listen to that! You\'ll sit with me until it passes. Look at the cat, flat out on the rug. Hasn\'t even opened an eye.', wind: 'You feel that draught? Somebody\'s left a window open. That\'ll be Ziggy. He\'s a good boy, but he never shut a thing behind him in his life.', snow: 'I\'ve always liked the snow. It covers everything, it\'s quiet, nobody can say who was where... It\'s pretty, is what I mean. It\'s very pretty.' },
    winnie: { rain: 'I like it out here when it rains. Nobody\'ll get wet to fetch me in.', storm: 'They\'ve all gone in, so I\'ve got the whole garden. Look how much of it there is.', wind: 'One of Grandmother\'s hats blew away and I\'ve been sent to look for it. This is me looking.', snow: 'The path\'s gone under, so you can\'t tell where our garden stops. Somebody should draw it now, quick, before it melts.' },
    mrsmillbank: { rain: 'The rain is so good for the hedges.', storm: 'Goodness, how loud the thunder is. One is sure it means no harm.', wind: 'One does wish the wind would choose a direction and keep to it.', snow: 'How nice snow is. Everything has been put away.' },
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
    // Once Osk and Halfway know about each other, one of them does the stairs every night. You choose which.
    halfway: { map: 'square', x: 3, y: 14, dir: 0, out: (S) => S.flags.whoClimbs !== 'up', say: [{ say: 'I\'ve had a pie, and a thing on a stick, and two separate people have told me about their knees. Is it always like this?' }] },
    oldmunchkin: { map: 'sewer', x: 29, y: 20, dir: 0, out: (S) => S.flags.whoClimbs !== 'down', say: [{ say: 'Best chair in the house, this was. We just weren\'t allowed to sit in it.' }] },
    student: { map: 'drum', x: 11, y: 5, dir: 0, say: [{ say: 'It\'s lovely here. There hasn\'t been a single explosion for a whole hour.' }] },
    farmer: { map: 'drum', x: 7, y: 4, dir: 3, say: [{ say: 'Sold all my squash. This is it here.' }, { who: '', say: 'The farmer lifts a mug of ale to show you.' }] },
    dwarf: { map: 'drum', x: 3, y: 5, dir: 0, say: [{ say: 'I\'m not on till six. Say \'train\' to me before then and we\'ll fall out.' }] },
    carver: { map: 'drum', x: 11, y: 2, dir: 3, out: (S) => !S.flags.bridged, say: [{ who: '', say: 'The stone carver is reading the wall. There\'s nothing written on it.' }, { say: 'Nobody\'s carved this one yet. I like to come and see a bare one, now and then. Before somebody spoils it.' }] },
    mapmaker: { door: '10,21', say: [{ who: '', say: 'The assistant mapmaker opens the door, with a candle in one hand and a pen in the other. It isn\'t clear what they turned the handle with.' }] },
    farmhand: { gone: true }, minnow: { gone: true },
    elder: { door: '18,6', say: [{ who: '', say: 'You\'re halfway through knocking when the old woman pulls the door open. She was standing right behind it.' }, { say: 'Nobody\'s knocked on that door since the Council\'s letter came. Stand where I can see you.' }] },
    mistfarmer: { door: '6,13', say: [{ who: '', say: 'The Munchkin farmer swings open the top half of the door and leaves the bottom half bolted. All you can see over it is a pair of eyebrows.' }] },
    child: { door: '15,13', say: [{ who: '', say: 'Somewhere indoors, a grown-up calls out that it\'s much too late for visitors. Then the letter box creaks up and two eyes peer out at you.' }, { say: 'I\'m asleep.' }] },
    lastfarmer: { door: '24,7', say: [{ who: '', say: 'The farmer peers out at you through the window, then up at the sky, and then he lets you in.' }] },
    thrupp: { door: '6,11', out: (S) => S.quests.petition === 2 && !!S.flags.westWork, say: [{ who: '', say: 'Gammer Thrupp opens up in a shawl, hugging the village bell to her chest. She takes it in every night. Half the village would have it moved by morning if she didn\'t.' }] },
    nell: { door: '6,11', say: [{ who: '', say: 'Nell thumps downstairs in a nightshirt with a cabbage on the front.' }] },
    wat: { door: '27,11', say: [{ who: '', say: 'Wat has to bend down to look out of his own door.' }, { say: 'Ninety-eight, ninety-nine... oh. Hello. I count cabbages, to get to sleep.' }] },
    onley: { door: '8,5', say: [{ who: '', say: 'The door opens and the smell of onions comes out to meet you. Josper Onley\'s a step behind it.' }] },
    sib: { door: '23,5', say: [{ say: 'Is it a letter?' }, { who: '', say: 'No, you tell her. It\'s only you.' }, { say: 'No, I didn\'t think it was. Do come in, stop the night.' }] },
    tam: { door: '23,5', say: [{ who: '', say: 'Tam opens the door with an elbow, still plaiting, half a rope of onions trailing from their hands. Tam lodges here, and pays the rent in rope.' }] },
    tansy: { door: '25,8', say: [{ who: '', say: 'You knock, and your knuckles stick to the door. Tansy has you off it with a warm knife before you\'ve finished saying good evening.' }] },
    hesper: { door: '3,14', out: (S) => !S.flags.netEnd, say: [{ who: '', say: 'Hesper answers the door in her nightgown and her boots. Nobody in Seaside has ever seen her without the boots.' }] },
    lugg: { door: '3,14', say: [{ who: '', say: 'Ivo Lugg shuffles out of the back room, wishes you good evening, and writes down the time you knocked.' }] },
    dob: { door: '13,14', out: (S) => !S.flags.netEnd, say: [{ who: '', say: 'The door opens, and it\'s Dob all the way to the edges.' }] },
    littledob: { door: '13,14', out: (S) => !S.flags.netEnd, say: [{ who: '', say: 'Little Dob\'s sitting up in bed with her coat on, beside the window that looks out over the harbour.' }] },
    prudence: { door: '6,6', say: [{ who: '', say: 'The door opens a crack, and one of Prudence\'s eyes looks you over. Then she sees it\'s you, and opens it wide enough for the other one.' }] },
    tuck: { door: '6,6', shy: (S) => !S.flags['met:tuck'], say: [{ who: '', say: 'You knock. It sounds like a whole regiment coming down the stairs, and then the door flies open on Tuck, in his nightshirt and his boots.' }] },
    buckle: { door: '28,6', say: [{ say: 'Come in, come in! No, not there, you\'ll catch the draught. Here. This is the good spot.' }] },
  } };

  // What people are called, once you have asked them and they have told you.
  // Until then the game calls them what you can see. All of these are made up,
  // for people who were made up, and no name here is one from the vault. The
  // shopkeep has none on purpose: the vault gives none.
  //   { name, say }        they tell you
  //   { ..., when, not }   they tell you once when(S) is true, and until then say `not`
  //   { not }              they do not tell people
  const names = { made: true, people: {
    oldmunchkin: { name: 'Osk Tibble', say: [{ say: 'Osk Tibble. There were a lot more Tibbles when there was a lot more Munchkinland.' }] },
    student: { name: 'Sorrel Vane', say: [{ say: 'Sorrel Vane. Doctor Vane one day, if Divination\'s got it right. Well, I haven\'t asked them. I couldn\'t get in, it was full.' }] },
    farmer: { name: 'Wilf Marrow', say: [{ say: 'Wilf Marrow. Yes, a Marrow, and I grow squash. Go on, get it over with.' }] },
    dwarf: { name: 'Corm Ferris', say: [{ say: 'Corm Ferris. If anybody asks who dropped that train, you never met me.' }] },
    cornerkid: { name: 'Jory', when: (S) => S.align.families >= 3, say: [{ say: 'It\'s Jory. Keep it quiet.' }, { who: '', say: 'You haven\'t said a word, but Jory checks both ways along the street anyway.' }], not: [{ say: 'Haven\'t got one. Have you got one? Well, don\'t go saying it round here.' }] },
    mapmaker: { name: 'Perrin Ludd', say: [{ say: 'Perrin Ludd. It\'s on the map, actually! Bottom corner, underneath the scale. You\'d, um, you\'d need a magnifying glass.' }] },
    mender: { name: 'Fenna Pell', say: [{ say: 'Fenna Pell. Oh, that\'s nice, thank you. Everyone else today\'s started with the wound. One of them had it in a hanky.' }] },
    regular: { name: 'Bram', say: [{ say: 'Bram. It\'s on the stool, if you don\'t believe me.' }, { who: '', say: 'He shuffles over, and there\'s BRAM, carved in and worn shiny.' }] },
    farmhand: { name: 'Pip Yarrow', say: [{ say: 'Pip Yarrow. Yarrow\'s a weed. My mum liked it.' }] },
    elder: { name: 'Bettony Marl', when: (S) => S.quests.petition >= 5 || step(S, 'seal') === 4, not: [{ say: 'I\'ll tell you my name when there\'s a town for me to be from.' }],
      say: (S) => (step(S, 'seal') === 4 ? [{ say: 'I did say, didn\'t I? When there was a town for me to be from. Well, there\'s three houses in it, and one of them\'s mine.' }, { say: 'Bettony Marl. My father was the man who looked after the seal.' }]
        : [{ say: 'I did say, didn\'t I? When there was a town for me to be from. Well, it\'s down on paper, and people have signed it. I think that\'ll do.' }, { say: 'Bettony Marl. It\'s the first name on the petition. You\'ve been carrying it about.' }]) },
    mistfarmer: { name: 'Dunstan Hobb', say: [{ say: 'Dunstan Hobb. You can write it in the mist with your finger, if you like. I do, sometimes. It doesn\'t stay long.' }] },
    child: { name: 'Merle', say: [{ say: 'Merle. When I\'m a giant it\'s going to be MERLE.' }] },
    lastfarmer: { name: 'Gil Ardley', say: [{ say: 'Gil Ardley. I was going to paint it on the gate. Then there was a goose.' }] },
    surveyor: { name: 'Tobin Ell', say: [{ say: 'Tobin Ell. Yes, an ell, as in cloth. Yes, it\'s a measurement. It was this or sell the stuff.' }] },
    carver: { name: 'Orrin Harrower', say: [{ say: 'Orrin Harrower. Count the Rs. Five. By the time I could write my own name I was halfway through my apprenticeship.' }] },
    queuer: { name: 'Linnet Fry', say: [{ say: 'Linnet Fry. Sorry, I was waiting for you to go first.' }] },
    oldelf: { name: 'Ismere', say: [{ who: '', say: 'The old elf lays down the pen, breathes in and begins. The name goes on and on, and there\'s a part in the middle that has to be said standing up.' }, { say: 'That was the first half. You may call me Ismere.' }] },
    brow: { name: 'Ansel Crake', say: [{ say: 'Ansel Crake. Everyone just says "the one with no eyebrows", which is no help, because there\'s four of us. We\'ve got our own table.' }] },
    // she only says it once her moustache has been noticed, so her job sets it (Ada Crane is canon)
    ada: { name: 'Ada Crane', when: () => false, not: [{ say: 'It\'s an old student name. It means son of a student. Which I\'m, no, I\'m not anybody\'s son. But it\'s the only one I\'d practised.' }] },
    doorman: { not: [{ say: 'I\'d rather not say. People would come to the door asking for me, and then who would answer it?' }] },
    feywell: { not: [{ say: 'Give you our name? And what would we use?' }] },
  } };

  // Runes that you have been taught, as the Bag shows them. `cast` is for one that you can draw wherever you like, when `when` says so.
  // That a common rune costs nothing to draw, and that the magic is in the ink, is canon (Lore/Magic System.md). What these three do is made up.
  const runes = {
    light: { name: 'The light rune', made: true, text: 'This rune makes light out of ink. Draw it on yourself somewhere dark, and you\'ll see further than you would with a lantern. Nothing can blow it out, and it lasts half a day.',
      when: (S, dark) => dark && !(S.flags.runeLight > S.clock),
      cast: () => [{ rune: { id: 'light', dc: 4, label: 'Draw the light rune', hurt: 'The ink goes hot, and burns the back of your hand.', once: 'ownlight' }, away: [],
        pass: [{ do: (S) => { S.flags.runeLight = S.clock + 12; S.flags.lightOut = false; } }, { who: '', say: 'You draw the rune on the back of your hand. The ink shimmers, then it shines, and the dark backs away from you on every side.', fx: 'shimmer' }],
        fail: [{ who: '', say: 'The rune glimmers on the back of your hand and dies. You lick your thumb and rub it off.' }] }] },
    mend: { name: 'The mending rune', made: true, text: 'This rune mends broken things. If you\'re talking to somebody and something of theirs is broken, you\'ll be able to offer to mend it.' },
    ward: { name: 'The ward', made: true, text: 'This rune keeps things out. You can draw it on your sleeve once in each fight. If it works, you have advantage on every resistance roll until that fight\'s over.' },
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
  const NONSENSE = ['a leaf into a brown moth, which is as surprised as anybody', 'a pebble into a slightly smaller pebble, which is harder than it sounds', 'a feather into a spoon', 'a bit of fluff into a bit of better fluff', 'a twig into a pencil with a bud still growing on it', 'your own shadow into somebody taller'];
  const magic = {
    ways: {
      derived: { name: 'Understanding it', made: true, text: 'You know how a spell is made, and you build each one on purpose, a piece at a time. You roll Intelligence.',
        miss: 'You slip up in one line of the spell. For a moment nothing happens, and then all the ink runs off and drips into a small blue puddle.',
        how: { ward: 'You trace a circle in the air with one finger, all the way round, and shut it at the end like a door.', fetch: 'You work out where you are, and where it is, and then you cross out the distance in between.', notice: 'You write a question, very small, and the answer writes itself underneath.', mend: 'You draw the broken part the way it looked when it was whole.', spark: 'You write a very short sentence about heat, and it catches fire as you add the full stop.', turn: 'You find the word in it that says what it is, and you change one letter.' } },
      innate: { name: 'Overwhelming it', made: true, text: 'You feel something so strongly that it bursts out of you as magic. You roll Prowess.',
        miss: 'You let go too early, and it goes off somewhere behind you with a bang. There\'s a smell of singed hair.',
        how: { ward: 'You think NO, as hard as you\'ve ever thought anything, and the air in front of you does as it\'s told.', fetch: 'You want it so badly that the whole room seems to tip towards you.', notice: 'You let your mind go quiet and just look, and the things that matter seem to get louder.', mend: 'You feel so dreadfully sorry for it that it gets embarrassed and pulls itself together.', spark: 'You think back to the angriest you\'ve ever been, and your fingertips burst into flame.', turn: 'You stare at it until it isn\'t sure what it is any more.' } },
      gifted: { name: 'Asking for it', made: true, text: 'You ask the Red Lady for help, and she decides whether you get it. You roll Charisma.',
        miss: 'You ask, and nobody answers. She hasn\'t said no. She\'s busy, or she\'s worrying about somebody.',
        how: { ward: 'You ask for shelter, and for a moment the brim of a wide red hat dips down between you and the world.', fetch: 'You say please. Something small and pale sprouts up through the floor, hands it to you and sinks back down.', notice: 'You ask what you\'ve missed, and a hand you can\'t see takes you by the chin and gently turns your head.', mend: 'You ask, very quietly, and fine white threads creep up out of nowhere and draw the two broken edges together.', spark: 'You ask if you could borrow a light, and one\'s pressed into your palm. You get the distinct feeling she\'ll want it back.', turn: 'You ask whether it would mind awfully being something else. Then you wait, while somebody you can\'t see asks it the same thing.' } },
    },
    clauses: {
      who: { name: 'Add: but only for whoever needs it', text: 'A clause about who.' },
      when: { name: 'Add: and not until it\'s needed', text: 'A clause about when.' },
      all: { name: 'Add: and everything like it', text: 'A clause about how many.' },
    },
    spells: {
      ward: { name: 'Ward', rune: 'ward', text: 'It keeps one small spot safe from harm. If there\'s nobody and nothing in front of you, you cast it on yourself, and it\'ll still be there to help if you get into a fight later today.',
        person: (S, api, t) => [{ who: '', say: `For the next minute or so, nothing bad can get to ${t.name}. You see their shoulders drop a little, though they couldn't tell you why.` }],
        thing: () => [{ who: '', say: 'Until tomorrow at least, you could drop it, sit on it or leave it out in the rain, and it wouldn\'t get a scratch.' }],
        air: (S) => [{ do: () => { S.flags.warded = S.clock + (S.flags.castPlus ? 72 : 24); } }, { who: '', say: 'It settles round your shoulders like a warm coat. If you get into a fight before it wears off, you\'ll start with the ward already up.' }],
        clause: { who: 'It lets friends in. You can tell, because a draught comes through it, and the draught\'s a friendly one.', when: 'The ward folds itself up small and waits until it\'s needed. It\'ll keep for days.', all: 'The circle spreads until everybody within ten feet is standing inside it, and each of them gets a little of the ward.' } },
      fetch: { name: 'Fetch', text: 'It brings you something small that you can\'t reach. If there\'s nothing in front of you, it\'ll hunt about for something that\'s been lost nearby.',
        person: (S, api, t) => [{ who: '', say: `A button shoots out of a pocket and smacks into your palm. The pocket is ${t.name}'s, and so is the button. You hand it back.` }],
        thing: () => [{ who: '', say: 'It slides towards you by the width of a finger, remembers how heavy it is, and stops.' }],
        air: (S, api) => (firstToday(S, `fetch:${S.map}`) ? [{ who: '', say: S.flags.castPlus ? 'Coins come rolling out of every crack in the place, a whole stream of them, and line up beside your foot. Whoever dropped them did it years ago, so they\'re yours now.' : 'Two or three coins roll out of a crack and bump to a stop against your foot. They were lost years ago, so you pocket them.' }, { do: () => api.earn(S.flags.castPlus ? 24 : 12) }] : [{ who: '', say: 'It brings you a dead leaf. You try again, and it brings you the same leaf. There\'s nothing else to find here today.' }]),
        clause: { who: 'It goes past two things that somebody would miss, and brings you the one that nobody will.', when: 'It hangs about in the air until you\'ve got a hand free.', all: 'It brings its friends.' } },
      notice: { name: 'Notice', text: 'It shows you what matters. Cast it on a person and you\'ll learn what they\'d love to be asked about. Cast it anywhere else, and everything worth examining glows for a while.',
        person: (S, api, t) => { const q = api.unasked(); return [{ who: '', say: q.length ? `${t.name} is dying to be asked about ${q.map((k) => `"${k}"`).join(', or ')}, and is about one breath away from bringing it up anyway.` : `You've already asked ${t.name} about everything that you could think of. They liked it. Hardly anybody asks.` }]; },
        thing: (S, api) => [{ do: () => api.glow(S.flags.castPlus ? 60 : 20) }, { who: '', say: 'It snaps into focus, and then so does everything round it. Anything here that\'s worth examining has a bright line drawn round the edge.' }],
        air: (S, api) => [{ do: () => api.glow(S.flags.castPlus ? 60 : 20) }, { who: '', say: 'Bright outlines flare up round everything here that\'s worth examining. They won\'t last long.' }],
        clause: { who: 'It leaves out anything that somebody would rather you didn\'t see.', when: 'The glow settles in for a much longer stay.', all: 'You stop looking, and the spell carries on pointing things out.' } },
      mend: { name: 'Mend', rune: 'mend', text: 'It puts a small broken thing back the way it was. If there\'s nothing in front of you, you cast it on yourself, and once a day it\'ll heal you a little.',
        person: (S, api, t) => [{ who: '', say: `A hem stitches itself up, a loose thread tucks itself in, and a button ${t.name} had given up on sews itself back on.` }],
        thing: () => [{ who: '', say: 'A scratch closes over and a worn corner sharpens up again. You\'d think it was a year younger.' }],
        air: (S, api) => (S.health === 0 ? [{ who: '', say: 'The spell pats you down from head to foot, can\'t find anything wrong, and ties your bootlaces instead.' }] : firstToday(S, 'mendDay') ? [{ do: () => api.heal(S.flags.castPlus ? 2 : 1) }, { who: '', say: 'It hurts, then it itches, and then it feels better. You get a little health back.' }] : [{ who: '', say: 'It\'s done all it can for you today. Get some sleep and you\'ll heal the rest.' }]),
        clause: { who: 'It sees to the part that hurts most, and leaves the parts that are only sulking.', when: 'A little of the spell stays behind, in case it\'s needed again.', all: 'Every other scratch disappears as well, including the one you were fond of.' } },
      spark: { name: 'Spark', text: 'It lights a spark at the tips of your fingers. If there\'s nothing in front of you, you get a small light to carry about. In a fight, you can throw it at somebody.',
        person: (S, api, t) => [{ who: '', say: `A tiny spark drifts down onto ${t.name}'s sleeve. You both watch it until it fizzles out, and you say sorry.` }],
        thing: () => [{ who: '', say: 'It warms up nicely, like a plate from the oven. It isn\'t on fire. You give it a sniff, and you\'re nearly sure it isn\'t on fire.' }],
        air: (S) => [{ do: () => { S.flags.runeLight = Math.max(S.flags.runeLight || 0, S.clock + (S.flags.castPlus ? 12 : 4)); } }, { who: '', say: 'A light the size of a hazelnut bobs up over your shoulder and floats there. It\'ll light your way for a few hours.' }],
        clause: { who: 'It\'s warm for you, and not for anybody\'s eyebrows.', when: 'The light winks out. It\'ll wake up by itself when night falls.', all: 'Six little lights pop up instead of one, all holding hands.' } },
      turn: { name: 'Turn', text: 'It turns one small thing into another, for about a minute.',
        person: (S, api, t) => [{ who: '', say: `For a moment, something ${t.name} is wearing turns into a cabbage leaf. Then it turns back, and you both decide not to mention it.` }],
        thing: () => [{ who: '', say: 'For about a minute it\'s solid gingerbread. Then it changes back, but it still smells delicious.' }],
        air: (S) => { S.flags.turned = (S.flags.turned || 0) + 1; return [{ who: '', say: `You turn ${NONSENSE[S.flags.turned % NONSENSE.length]}.` }]; },
        clause: { who: 'It asks first. The answer\'s yes.', when: 'Later on, when nobody\'s watching, it\'ll change once more by itself.', all: 'The thing next to it changes too, and then the thing next to that.' } },
    },
    at: {
      shelfgap: { fetch: (S) => (S.quests.overdue === 1 && !S.flags['book:lost'] ? [{ who: '', say: 'Something scrapes about deep in the gap, and then HOW TO GET LOST shoots out like a cork and you catch it against your chest. Four quills and a slipper come flying after it.' }, book('lost', 'back')] : [{ who: '', say: 'Out flies one quill, in a great cloud of dust.' }]) },
      olddesk: { mend: () => [{ who: '', say: 'Your spell runs along the last line in the ledger, word by word, the way you\'d follow it with a finger. It comes to the splatter, where he stopped, and goes gently round it.' }] },
      snarfa: { mend: () => [{ who: '', say: 'The spell searches him from his ears to his toes for something to mend. Nothing\'s broken. He\'s only asleep, a very long way down. So it tucks his blanket in round him and fades.' }],
        ward: (S, api) => [{ who: '', say: 'You draw a ward over Snarfa. The smoke stops drifting, goes over your ward line by line, then copies it out perfectly and hangs it above the head of the bed. He\'s fast asleep, and he\'s marking your work.' }, ...(S.flags.snarfaWard ? [] : [{ do: () => { S.flags.snarfaWard = true; api.token('You put a ward over Snarfa.'); } }])] },
      dragoncrate: { notice: () => [{ who: '', say: 'The spell sniffs round the crate for ages. You shift from foot to foot. At last it comes back to you, and it won\'t say.' }], spark: () => [{ who: '', say: 'Your spark drifts in between the slats and lights up a bit of straw. Then something puffs it back out.' }] },
      squirreltree: { fetch: (S) => [{ who: '', say: `A squirrel shoots out of the tree and into your hands, livid. It collects itself, presses a nut on you as if it had been coming anyway, and stalks off back up the trunk.${S.flags.squirrel ? ` ${S.flags.squirrel} gives you nothing but tail for the next hour.` : ''}` }] },
      specwall: { fetch: () => [{ who: '', say: 'You reach out a hand, and all forty pairs tilt forward on the wall and stare at you. You slowly lower your hand again.' }] },
      jeremy: { turn: () => [{ who: '', say: 'Jeremy\'s frown flips over into a smile. His eyes go wide and his hands fly up to feel it, but by the time they reach his face the frown\'s back.' }, { say: 'That was you. Don\'t you ever do that again.' }] },
      munge: { turn: (S, api) => [{ who: '', say: 'The blunderbuss bursts into a bunch of flowers. Munge holds them out at arm\'s length, in case they go off, then little by little brings them up to his nose.' }, { say: 'Can it stay like that?' }, { who: '', say: 'It can\'t. He gets a whole minute of flowers before it\'s a blunderbuss again, and he keeps one petal.' }, ...(S.flags.mungeFlowers ? [] : [{ do: () => { S.flags.mungeFlowers = true; api.token('You turned Munge\'s blunderbuss into flowers for a minute.'); } }])] },
      brow: { mend: () => [{ who: '', say: 'An eyebrow sprouts over one eye, dark and glossy, with a beautiful arch. Over the other eye, nothing yet.' }, { say: 'Did it work? Which one is it? No, don\'t tell me. Tell me!' }], spark: () => [{ who: '', say: 'You\'ve barely lifted a finger for the spark and the student\'s already flat against the far wall.' }] },
      ra: { spark: () => [{ say: 'Oh, it\'s a BABY one! Look at it! It thinks it\'s me! Do it again, do it again!', mood: 'pleased' }], ward: () => [{ say: 'For me? Nobody ever thinks of protecting me. Hang on, let me get behind it. ... Oh. It\'s melted. That was really kind of you, dude.' }] },
      redlady: { ward: () => [{ say: 'You\'re asking me for a ward, so you can put it on me? Oh, darling. That\'s the nicest thing that\'s happened in this field all week.' }], mend: () => [{ say: 'No, love. It isn\'t that sort of hurt. But thank you for checking.' }] },
      jeff: { spark: () => [{ say: 'Bro! BRO! I felt that from here! There was so much feeling in that! What was it? Was it breakfast?', mood: 'pleased' }] },
      penny: { ward: () => [{ who: '', say: 'Penny leans in till her nose is nearly touching your ward. Then she walks all the way round it and checks the back.' }, { say: 'You shut the door properly! Nobody shuts the door!', mood: 'pleased' }] },
      dunnage: { mend: () => [{ who: '', say: 'A long crack in the bucket knits itself shut. It can\'t have held a drop in months, but it would now.' }, { say: 'Oh. Thank you. Now I\'ll have to find something to put in it.' }] },
      ziggy: { ward: () => [{ say: 'What\'s that? Is that a wall? I can\'t stand still behind a wall! I can hardly stand still in front of one!' }] },
      slomo: { spark: () => [{ who: '', say: 'A spark lands on Slo Mo\'s sleeve. A good while later, he looks down at it.' }, { say: 'Ow.' }] },
      eustace: { turn: () => [{ who: '', say: 'Eustace\'s pencil turns into a carrot. He\'s just about to sniff it when it turns back into a pencil, and his eyes fill with tears.' }, { say: 'There AND back! And I was looking for the join, and I couldn\'t find one! Oh, that\'s lovely work!', mood: 'pleased' }] },
      doorman: { fetch: () => [{ who: '', say: 'The Doorman\'s hat flies off his head and into your hands. He looks at it, then at you, and doesn\'t say a word. You have to stand on tiptoe to put it back.' }] },
      kathy: { spark: () => [{ who: '', say: 'You flick a spark across the table and the wick catches. Kathy doesn\'t say a word about it. She turns the candlestick round a bit, so you\'re getting its best side.' }] },
      carver: { mend: () => [{ who: '', say: 'The chip in his chisel closes up. He tries the edge with his thumb.' }, { say: 'Got that chip off an R, back in the spring. I was used to it. Fond of it, even. ... No. It\'s better. Thank you.' }] },
      lastfarmer: { notice: () => [{ who: '', say: 'The spell goes looking for what matters to the farmer, and it tugs your eye down the lane to the lake. He\'s been watching it over your shoulder the whole time you\'ve been talking.' }] },
      goosefriend: { ward: () => [{ who: '', say: 'You draw a ward round the goose. She strolls through it, turns round and eats it.' }] },
    },
  };
  // Who teaches which, once you have a way of your own. Each of them has something to say about how you do it.
  const lesson = (id, first, by, label) => ({ label: label || `Would you teach me your small spell? (${magic.spells[id].name})`, if: (S) => S.quests.spells === 2 && !S.flags[`spell:${id}`], leave: true, then: [
    ...first, (S) => [].concat(by[S.flags.way]),
    { do: (S, api) => { S.flags[`spell:${id}`] = true; api.learned(id); const n = Object.keys(magic.spells).filter((k) => S.flags[`spell:${k}`]).length; if (n === 6) { api.setQuest('spells', 3); api.token('You learned the last of the six small spells. You get a Determination Token.'); } } },
  ] });
  const WAYDICE = { derived: ['int', 'Intelligence', 'If you understand it'], innate: ['pro', 'Prowess', 'If you overwhelm it'], gifted: ['cha', 'Charisma', 'If you ask for it'] };
  const way = (id, steps) => [(S) => Object.keys(WAYDICE).sort((a, b) => (b === id) - (a === id)).map((k) => WAYDICE[k]).map(([stat, name, how], n) => ({ who: '', say: `${n ? `${how}, you roll ${name} instead, and yours is` : `${how}, you roll ${name}, and yours is`} a d${S.dice[stat]}.` })), { menu: [
    { label: 'This is how I do magic. (You can only choose one of the three.)', leave: true, then: [{ do: (S, api) => { S.flags.way = id; if (!S.quests.spells) api.setQuest('spells', 1); api.setQuest('spells', 2); } }, ...steps] },
    { label: 'I\'d like to think about it.', leave: true, then: [{ who: '', say: 'You don\'t have to decide today. There are two other ways to do magic, and you can only choose one of the three.' }] },
  ] }];
  const asides = {
    don: [{ label: 'Give him the letter from Tommy.', if: (S) => S.quests.tommy === 2, leave: true, then: [(S) => [
      ...(S.flags.tommyRead ? [{ who: '', say: 'The Don turns the letter over. The boiled sweet Tommy sealed it with has shifted a little to one side. He looks up at you, kindly, for a good long moment, and asks if you\'re warm enough.', made: true }] : []),
      { who: '', say: 'The Don hooks on a tiny pair of gold reading glasses and reads all four pages, going back whenever the spelling throws him and sounding out the worst words under his breath. Then he folds the letter up.', made: true },
      { say: 'Nothing to report, he says. It takes him four pages to say it. He says they\'re kind to him, and nobody\'s laughed at his hat.' },
      { say: 'I sent him to find out what they are, these travellers. Well. Now I know what they are.' },
      { who: '', say: 'He tucks the letter into his inside pocket, and not into the drawer with the others.' },
      { do: (S2, api) => { api.take('tommyletter'); api.setQuest('tommy', 3); api.earn(150); api.shift('families', 1, 'You brought the Don a letter from Tommy.'); } },
    ]] }],
    pomfret: [{ label: 'Can I have an ice for the gentleman in the deckchair?', if: (S) => S.quests.ices === 1, leave: true, then: [
      { say: 'Oh, not him! Three times he\'s come over, and three times I\'ve had forty ices and then I\'ve had a puddle. ... Hang on. He still WANTS one?', made: true },
      { say: 'No, no, put your money away. He came BACK. Nobody else has, not since October. There, vanilla with butterscotch in, and four towels round it. Now run, before it melts!', mood: 'pleased' },
      { do: (S, api) => { api.give('rasice'); api.reach('ices', 2); } },
    ] }],
    penny: [
      { label: 'Could you teach me to do magic?', if: (S) => !S.flags.way, then: [(S) => (!S.flags['rune:light'] ? [
        { say: 'Yes! Oh, yes, okay. Only, learn one rune first, and see if you like it? Ask Mr Dunnage about the library upstairs. There\'s a lamp up there you can practise on.', made: true },
      ] : [
        { say: 'But you\'ve done it already! You made a rune work. That\'s the wizard way, that\'s how I do it. You find out how a thing\'s made, and then you make one yourself. Once I understand it, I can just, like, do it.', src: 'Lore/Magic System.md' },
        { say: 'There\'s other ways, though. Jeff just FEELS it. And some people ask somebody, like a god, and they get given it. Both of those work, and nobody here knows why. If you bring it up, the professors all go quiet.', made: true },
        ...way('derived', [{ say: 'Really? My way? Then you\'re a wizard! A small one, like me. So, every school of magic has one little spell it\'ll teach anybody, and you can go round and learn them all. I\'ve got the first one here.', mood: 'pleased' }]),
      ])] },
      lesson('ward', [{ say: 'This is the small ward. It\'s for one door, or one person, or one sandwich.', made: true }], {
        derived: { say: 'You\'ve drawn the big one already, so you\'ll be fine. It\'s the same shape, there\'s just less written in it.' },
        innate: { say: 'Okay, so you don\'t... hm. Think of something you don\'t want to happen. And then I suppose you just... oh my gosh, it worked. That\'s a FEELING! You can\'t make a ward out of a FEELING! Do it again!' },
        gifted: { say: 'So you ask her. And she says yes. And then that\'s a ward? Okay. I\'ve got a whole folder about this.' } }),
      { label: 'I\'m here about Alistrassa\'s list.', if: (S) => !S.quests.depart || (S.quests.depart === 1 && !S.items.deptlist), leave: true, then: [
        { say: 'Oh, thank goodness. Alistrassa left it with me and I\'ve got exams. They\'ve made her an underdean, and she\'s got six weeks to set up a whole department. It\'s one room so far. Somebody died in it.', src: 'Sessions/Session Nine.md', learn: ['dean', 'lenses'] },
        { do: (S, api) => { api.give('deptlist'); api.setQuest('depart', 1); } },
        { say: 'The list says a desk, a chair and a sign for the door. Dean Alistair has to sign for the desk. He\'s right at the top of the Restoration spire, and you\'ll have to get past Dartha before you can see him.', made: true },
        { say: 'Alistrassa\'s crossed out number five on the list. I held it up to the light, and it says "Penny?"' },
      ] },
      { label: 'The department\'s got a desk now.', if: (S) => S.quests.depart === 5 && !S.flags.pennyDesk, then: [{ do: (S) => { S.flags.pennyDesk = true; } },
        { say: 'I know, I went up to see it. I didn\'t sit in the chair or anything. I just stood next to it for a bit. It\'s a nice room, if you don\'t look at the other desk.', made: true, mood: 'pleased' }] },
    ],
    alistair: [
      { label: 'Would you sign for the underdean\'s desk?', if: (S) => S.quests.depart === 1, leave: true, then: [
        { who: '', say: 'You hand over the underdean\'s list. He reads it down to the bottom, reads it again, then turns it over to see where the rest is.' },
        { say: 'A desk, a chair and a sign. Well. I\'d been bracing myself for a tower. Now, there\'s a box here for the reason, and they do like it filled in. What shall I put?', made: true },
        { menu: [
          { label: '"Because people are dying."', leave: true, then: [{ say: 'Yes. They are. Well, it\'s the only reason there\'s ever been for that desk. I don\'t think I\'ve seen anybody write it down before.' }] },
          { label: '"Because there isn\'t a desk."', leave: true, then: [{ say: 'Oh, that\'s very good. They won\'t be able to argue with that. They\'ll try, but there won\'t be anything to put their papers on.' }] },
          { label: '"Because she asked nicely."', leave: true, then: [{ say: 'She did, too. It surprised both of us.' }] },
        ] },
        { who: '', say: 'The Dean signs. He has an awful lot of name, for somebody called Dean Dean, and he has to stop halfway to dip the pen again.', fx: 'stamp' },
        { say: 'Between ourselves, the underdean\'s asked me for a seal too, so she can hire people. I haven\'t answered her, and I\'d be glad if you didn\'t mention it. A desk, though, I can certainly do today.', src: 'Sessions/Session Nine.md' },
        { say: 'Here\'s the key to her room, the door behind me. Take the form to Martha Woolsworth in Procurement, for the desk. For a chair, try the mess hall, Transmutation or Divination. The stone carver in the quad can do the sign. Good luck.', made: true },
        { do: (S, api) => api.setQuest('depart', 2) },
      ] },
      { label: 'The new desk\'s all set up.', if: (S) => S.quests.depart === 4, leave: true, then: [(S) => [
        { who: '', say: 'The Dean heaves himself up and shuffles next door. He stops to read the new sign, every word, then lowers himself into the new chair.' },
        { say: CHAIRS[S.flags.deptChair || 'mess'].sat, made: true },
        { who: '', say: 'He looks across the room at the other desk for some time.' },
        { say: 'I found him, you know, the last underdean. He\'d got halfway along a line. I shut the door, and I told everybody that nobody wanted the post. It was easier than saying I didn\'t want to come in here.', made: true },
        { say: 'Thank you. Now, this is for you. It\'s out of the department\'s budget, which comes in every year, and there\'s been nobody in here to spend it.', src: 'Lore/Places/Restoration.md' },
        { do: (S2, api) => { api.setQuest('depart', 5); api.earn(300); api.shift('college', 1, 'You set out a desk for Karmic Restoration.'); } },
      ]] },
    ],
    martha: [{ label: 'The Dean\'s signed for a desk.', if: (S) => S.quests.depart === 2 && !S.flags.deptDesk, leave: true, then: [
      { who: '', say: 'Martha reads the form from top to bottom with one finger under the words, then turns it over and reads the back.' },
      { say: 'So it\'s a desk for somebody you haven\'t hired, in a department that isn\'t there yet. Oh, darling. I get orders for broken chairs and more blotting paper. I don\'t get many like this.', made: true, fx: 'stamp' },
      { say: 'It\'ll be up there before you are. A hundred and eleven stairs, and the porters will moan on every one. I\'ve put in a lamp as well. Nobody asked for it, and there\'s no box for it on the form, so that\'s just between us, darling.' },
      dept('deptDesk'),
    ] }],
    carver: [{ label: 'I need a sign for a door.', if: (S) => S.quests.depart === 2 && !S.flags.deptSign, leave: true, then: [
      { say: 'A sign? With actual letters on? I\'ve had nothing but that blasted seal since the summer. I\'ll do it for nothing. Don\'t tell anybody. What\'s it say?', made: true, mood: 'pleased' },
      { menu: [
        { label: '"DEPARTMENT OF KARMIC RESTORATION."', leave: true, then: [{ say: 'That\'s... twenty-nine letters. Four of them Rs. Hang on. I\'m all right. I just need to sit down.' }, { do: (S, api) => { S.flags.signSay = 'DEPARTMENT OF KARMIC RESTORATION.'; } }] },
        { label: '"KARMIC RESTORATION. PLEASE KNOCK."', leave: true, then: [{ say: 'Friendly. Only three Rs, but friendly. Tell you what, I\'ll cut the K in KNOCK so it stands right out from the stone. Then they can knock with it.' }, { do: (S) => { S.flags.signSay = 'KARMIC RESTORATION. PLEASE KNOCK.'; } }] },
        { label: '"COME IN."', leave: true, then: [{ say: 'There\'s no R in that. Not one. ... Well, it\'s your door. You\'ll get the finest C you ever saw in your life.' }, { do: (S) => { S.flags.signSay = 'COME IN.'; } }] },
      ] },
      { who: '', say: 'He bends over the stone and doesn\'t look up for the best part of an hour. Then he hands you your sign. It\'s beautiful, and it nearly takes your arms off.' },
      { do: (S, api) => { S.flags.deptSign = S.flags.signSay; api.give('deptsign'); if (S.flags.deptDesk && S.flags.deptChair) api.reach('depart', 3); } },
    ] }],
    hallow: [
      { label: 'Could I have one of your chairs?', if: (S) => S.quests.depart === 2 && !S.flags.deptChair, leave: true, then: [
        { say: 'Take a chair? Out of here? There are two hundred chairs in this room and I count them every night. What\'s it for?', made: true },
        { who: '', say: 'You tell her it\'s for somebody who\'ll be working upstairs in Restoration, in the room where the last person to do the job died.' },
        { say: 'Have the one in the corner. It\'s never wobbled, that one. Go on, take it, before I change my mind. I\'ll count to a hundred and ninety-nine from now on.' },
        { do: (S, api) => api.give('deptchair') }, dept('deptChair', 'mess'),
      ] },
      { label: 'Jeremy wants THE EVEN KEEL back.', if: (S) => S.quests.overdue === 1 && !S.flags['book:keel'], leave: true, then: [
      { say: 'He can\'t have it. THE EVEN KEEL is under the short leg of that end table, and I haven\'t spilled a drop of soup since. It\'s an excellent book.', made: true },
      { menu: [
        { label: 'What if I folded up some flyers and put those under the leg instead?', leave: true, then: [{ who: '', say: 'It takes eleven flyers, folded. The table tips, then holds. You wipe the soup off THE EVEN KEEL with your sleeve, and it\'s yours to take back.' }, { say: 'It\'ll do. They\'ll go damp, mind, and then I\'ll want fresh ones.' }, book('keel', 'back')] },
        { label: 'Sign for it, and I\'ll tell Jeremy you\'ve renewed it.', leave: true, then: [{ who: '', say: 'There\'s no ink to hand, so Mrs Hallow signs the library card in gravy. The loan\'s renewed.' }, book('keel', 'renewed')] },
      ] },
    ] },
    ],
    eustace: [{ label: 'Have you got a spare chair?', if: (S) => S.quests.depart === 2 && !S.flags.deptChair, leave: true, then: [
      { say: 'HAVE I! There\'s one in the cupboard, take it! It was a bookcase until Tuesday!', made: true, mood: 'pleased' },
      { who: 'Muriel', say: 'It still thinks it\'s a bookcase.' },
      { say: 'It\'s OPEN-MINDED, Muriel!' },
      { do: (S, api) => api.give('deptchair') }, dept('deptChair', 'labs'),
    ] }],
    lartha: [lesson('notice', [{ say: 'This is the small seeing. It\'s a simple spell, and it shows you whatever\'s nearby that\'s worth noticing. I\'ve written you out a copy already. Most people are surprised how many things there are.', made: true }], {
      derived: { say: 'You write your question on this line, and the answer comes up underneath. Do leave that part to the spell. People will fill it in themselves.' },
      innate: { say: 'You won\'t need the paper. Just let your own thoughts go quiet for a moment... There. That\'s it. You were only talking over it.' },
      gifted: { say: 'You\'ll be told what to watch for, but I\'m afraid not always when. My sister\'s just the same.' } }), { label: 'I need a chair.', if: (S) => S.quests.depart === 2 && !S.flags.deptChair, leave: true, then: [
      { say: 'It\'s behind you. I put it there on Tuesday.', made: true },
      { who: '', say: 'You turn round and nearly fall over it. The label tied to the chair is sealed inside an envelope.' },
      { say: 'That\'s the name of whoever\'s going to sit in it one day. Please don\'t open it. When people find out ahead of time they come in early, to get it over with.' },
      { do: (S, api) => api.give('deptchair') }, dept('deptChair', 'fate'),
    ] }],
    ellis: [{ label: 'I found a lens marked NO.', if: (S, api) => S.items.nolens && !S.flags.ellisNo, leave: true, then: [
      { say: 'Oh no. They kept it? I sent them five practice ones before the real ones, and they went in a drawer. I did hope nobody would ever open that drawer.', made: true },
      { say: 'I sneezed. I was halfway through making it and I sneezed, and now whatever you look at through it, you see yourself. One customer tried it and asked if I\'d make him another.' },
      { do: (S) => { S.flags.ellisNo = true; } },
      { say: 'You keep it. If anybody tells you Ellis never makes a mistake, you get that out and show them.' },
    ] }],
    jeff: [
      { label: 'Could you teach me to do magic?', if: (S) => !S.flags.way, then: [
        { say: 'You don\'t learn it, bro, it\'s in there already. You feel something, you let it out, and it\'s fire. I guess it could be something else. It\'s mostly fire.', src: 'Lore/Magic System.md' },
        { say: 'Okay, so what\'d you have for breakfast? Actually, doesn\'t matter. Think about the last time you got really, properly mad. Got it? Now hold your hand out. Further. Way away from your face.', made: true },
        { who: '', say: 'It all comes back, and you\'re furious. Pop! For a moment there\'s a little flame dancing on every fingertip, like candles on a cake.', fx: 'crackle' },
        ...way('innate', [{ say: 'YES! Bro! You\'re a sorcerer! There\'s no certificate or anything, you just are now. Go round the other schools, they\'ll each teach you one little spell. They\'re gonna tell you to read something. Don\'t read something.', made: true, mood: 'pleased' }]),
      ] },
      lesson('spark', [{ say: 'This one\'s the spark. It\'s the best one. It\'s, like, the first magic anybody ever did.', made: true }], {
        derived: { say: 'You wanna write it down? Whoa. Okay! No, do it, bro. Just write fast, it\'s gonna burn the paper.' },
        innate: { say: 'You already did it, bro, with your fingers! So now it\'s one finger, and no yelling. ... Okay, you can yell a bit.' },
        gifted: { say: 'Wait, so you ask, and they just give it to you? Bro. That\'s so nice. I never even thought of asking.' } }),
    ],
    redlady: [
      { label: 'Could you teach me to do magic?', if: (S) => !S.flags.way, then: [
        { say: 'Teach you? Oh, no, darling, it can\'t be taught. You ask me for things, and sometimes I say yes. You don\'t have to be clever, and you don\'t have to be strong. You only have to be able to ask.', src: 'Lore/Magic System.md' },
        { say: 'I won\'t always answer. I\'m not quite myself just now. And I don\'t want your soul, love, where would I put it? Just be kind to somebody now and then, when I\'m not looking.', made: true },
        ...way('gifted', [{ who: '', say: 'The Red Lady takes your hand and holds it for a moment. When she lets go there\'s a red dot in the middle of your palm, the size of a ladybird. It fades as you watch, but it never quite goes away.', made: true },
          { say: 'There, now I\'ll know you. Go to the College, darling. Every school there gives away one little spell, so collect the lot. They won\'t have the faintest idea what to make of you.' }]),
      ] },
    ],
    fillibus: [lesson('fetch', [{ say: 'Here\'s a little fetching spell, darling. You point at a thing and it comes to you. I use it for biscuits, mostly.', made: true }], {
      derived: { say: 'Hmm, you\'ll want to work out the distance first, won\'t you? Do go ahead. I\'ll have eaten the biscuit by the time you\'ve finished.' },
      innate: { say: 'You\'re one of those Evocation types, aren\'t you? Then just want it, darling. But only slightly. I once saw somebody want a piano.' },
      gifted: { say: 'You ask it nicely, and it comes? Oh, darling. That\'s all conjuring has ever been, really. Don\'t tell the other conjurers.' } })],
    tim: [lesson('mend', [{ say: 'I could teach you mending, if you like. Buttons, bruises, teapots, it\'ll do the lot. It\'s no good on people who won\'t rest. Nothing is. Do you rest?', src: 'NPC Sheets/Tim Aboul.md' }], {
      derived: { say: 'It\'s fiddly, mending. You\'ve got to know what the thing was like before it broke. If it\'s a person, ask them. That\'s much the simplest.' },
      innate: { say: 'Gently, gently. Whatever you\'re feeling, feel half of it. There! That\'s mended. And you\'ve got the creases out of my coat as well, look.' },
      gifted: { say: 'You\'ll be good at this. It\'s mostly asking for help, and you do that already. I can\'t get my patients to do it for love nor money.' } })],
    muriel: [lesson('turn', [{ say: 'This is our small spell. It turns one object into another, for about a minute. Choose two that are roughly the same size, or somebody has to make up the difference.', made: true }], {
      derived: { say: 'I think you\'ll enjoy it. It\'s mostly record-keeping. Write down exactly what the thing is, change one part of the description, and make a note of what you changed.' },
      innate: { say: 'Please don\'t stare at it like that, it\'s only a... That\'s a turnip. I hadn\'t told you how yet. I\'d rather you didn\'t mention this to Eustace. He\'d be far too excited.' },
      gifted: { say: 'You asked the cup to change, and it agreed? I\'ve been forcing them. My whole career, I\'ve... I need to sit down.' } })],
    jeremy: [
      { label: 'I\'ll find your overdue books.', if: (S) => !S.quests.overdue, leave: true, then: [{ do: (S, api) => api.setQuest('overdue', 1) },
        { say: 'You will? Then write this down, there\'s four. Alistrassa has ASPECTUAL HARMONICS. She\'s taken it camping. Camping! Snarfa has THE THEORY OF WAVES, and he\'s asleep in the clinic, which isn\'t an excuse.', made: true, mark: ['camp'], learn: ['snarfa'] },
        { say: 'Mrs Hallow in the mess hall has THE EVEN KEEL, and I don\'t want to know what she\'s doing with it. And HOW TO GET LOST is down behind a bookcase in Abjuration, where none of us can reach it.' }] },
      { label: 'Tell him about the four books.', if: (S) => S.quests.overdue === 2, leave: true, then: [(S) => [
        { who: '', say: 'You stand HOW TO GET LOST on the shelf in front of Jeremy. He blows off the dust, sniffs along the spine and nods.', made: true },
        S.flags['book:keel'] === 'back' ? { say: 'THE EVEN KEEL. Look at it. Soup rings, going back to the summer. I\'ll have it cleaned. I\'ll have it read to.' } : { say: 'THE EVEN KEEL, "renewed". It\'s holding up a table. And Mrs Hallow\'s signed for it in gravy. Well, she has signed for it.' },
        { say: 'Alistrassa\'s sent a chit. "Please may I keep ASPECTUAL HARMONICS? I haven\'t finished it. I\'ll be careful with it." That\'s all spelled correctly. It says "please". What am I supposed to say to that?' },
        S.flags['book:waves'] === 'back' ? { say: 'THE THEORY OF WAVES. Fifty years, and it\'s full of sand, and Snarfa\'s written "yes!!" in the margins. Every margin. What had the margins ever done to him?' } : { say: 'I hear the boy\'s reading THE THEORY OF WAVES to Snarfa while he sleeps. Fine. He can keep it until they\'ve got to the end. And if you tell anyone I said that, I\'ll say you made it up.' },
        { who: '', say: 'Jeremy stamps the four cards, bang, bang, bang, bang. Then he slides out a fifth, holds his pen over it for a very long time, and writes your name.' },
        { say: 'That\'s a library card. It\'s good for one book. ONE. And here\'s two silver and fifty, out of the fines.' },
        { do: (S2, api) => { api.setQuest('overdue', 3); api.earn(250); api.give('libcard'); api.shift('college', 1, 'You tracked down the library\'s overdue books.'); } },
      ]] },
    ],
    alistrassa: [
      { label: 'Can I help with your department at the College?', if: (S) => !S.quests.depart && S.flags.bridged, leave: true, then: [
        tell('Alistrassa looks you over, then holds up a lens and looks you over again, to check.'),
        said('I have six weeks, and I am in a field. I left a list with Penny. It is only furniture. Everything else about it is harder than furniture.', 'Athena'),
        { do: (S, api) => { api.give('deptlist'); api.setQuest('depart', 1); } },
        tell('Alistrassa writes her whole list out again from memory, everything the department needs, and hands it to you. First is the desk, and Dean Alistair has to sign for it. He\'s at the top of the Restoration spire, at the College.'),
      ] },
      { label: 'Your department has a desk now.', if: (S) => S.quests.depart === 5 && !S.flags.aliceDesk, then: [
        { do: (S, api) => { S.flags.aliceDesk = true; api.token('You told Alistrassa about her department.'); } },
        tell('You tell Alistrassa her department has a desk, a chair and a sign. She asks which way the desk faces. You tell her, and she nods.'),
        said('Thank you. I count the weeks, most of the time. It will be good to have something else to count. One desk. One chair.', 'Athena'),
      ] },
      { label: 'Jeremy wants ASPECTUAL HARMONICS back. It\'s late.', if: (S) => S.quests.overdue === 1 && !S.flags['book:harmonics'], leave: true, then: [
      tell('Alistrassa\'s hand comes down flat on the book beside her, and stays there.'),
      said('I have not finished with it. I am on the ninth chapter. The ninth chapter is the one I came for.', 'Athena'),
      tell('Alistrassa writes Jeremy a note about the book for you to take. She crosses out one word and picks a politer one.'),
      said('Give him that. The last one I sent him was not my best work.', 'Athena'), book('harmonics', 'renewed'),
    ] },
    ],
    jimmy: [{ label: 'Jeremy wants THE THEORY OF WAVES back.', if: (S) => S.quests.overdue === 1 && !S.flags['book:waves'], leave: true, then: [
      { say: 'I\'ve got it. I\'ve been reading it to Snarfa. We\'re nearly at the last chapter. He told me once he never reads the last chapter, because then it\'d be over.', made: true },
      { menu: [
        { label: 'Keep it. I\'ll tell Jeremy it\'s been renewed.', leave: true, then: [{ say: 'Can you do that? For how long?' }, { who: '', say: 'You write "until he wakes up" on the card.' }, book('waves', 'renewed')] },
        { label: 'I\'m sorry. I have to take it back.', leave: true, then: [{ who: '', say: 'Jimmy reads the last line of the page out loud, then shuts the book and hands it to you.' }, { say: 'It\'s all right. I know most of it by heart. I\'ll tell him the rest.' }, book('waves', 'back')] },
      ] },
    ] }],
    blink: [moonAsk('blink',
      { say: 'Yes. I was looking at it when it stopped. I carried on looking for six hours. It didn\'t move, and I didn\'t move.', made: true },
      { say: 'I can\'t sign that. If I sign it, I was here. Nobody\'s supposed to know I was here.' },
      { menu: [{ label: 'Sign it "A Lamp Post", then.', leave: true, then: [{ who: '', say: 'Blink looks over at the lamp post for a while, in case it minds. Then they sign, "A Lamp Post", in tiny little writing, and slip you the statement.' }] }] })],
    bambi: [moonAsk('bambi',
      { say: 'I bake while the moon\'s over Bill\'s chimney, and when it\'s gone past I stop. Well, that night it sat there six hours! So I kept going. Four hundred loaves, I made, and then I had a little cry.', made: true },
      { say: 'Here, have one of that night\'s, as proof. It\'s over a week old and it\'s gone hard as a rock, so don\'t drop it on your foot.' })],
    mrsmillbank: [moonAsk('mrsmillbank',
      { say: 'There is a flower here that opens when the moon is high and closes an hour later. The night the moon misbehaved, it stayed open for seven. One sat with it. One does not leave in the middle.', made: true },
      { say: 'One pressed it afterwards. You may borrow it. The moon has not apologised.' })],
    florian: [{ label: 'Tell him what the big man really said.', if: (S) => S.heard['pudge:sleeper'] && !S.flags.florianTold, leave: true, then: [
      { who: '', say: 'You tell him the big man\'s called Pudge, and what Pudge said about it: his friend was cold, so he carried him.', made: true },
      { say: 'He was cold, so he carried him.' }, { who: '', say: 'Florian scratches out a whole page and writes Pudge\'s sentence in its place.' },
      { say: 'It\'s the best line in the book, and it\'s not mine. Here, please, take chapter one. And take the other chapter one.', mood: 'pleased' },
      { do: (S, api) => { S.flags.florianTold = true; api.give('romance'); api.token('You told Florian the truth about the sleeper.'); } },
    ] }],
  };

  for (const [id, more] of Object.entries(storyAsides)) asides[id] = [...more, ...(asides[id] || [])];

  const mends = { made: true, people: {
    alby: { label: 'That cup\'s lost its handle. I could mend it.', roll: 'Mend Alby\'s cup', done: [{ who: '', say: 'You draw the mending stitch across the break, and the handle clicks back onto the cup.', fx: 'shimmer' }, { say: 'Oh, look at that! I\'ve been drinking out of it sideways since spring. I never thought to ask anybody.', mood: 'pleased' }, { do: (S, api) => { if (S.health > 0) api.heal(1); } }, { who: '', say: 'Alby fills the mended cup and gives it to you, then has his out of a jug. It\'s very good tea.' }] },
    odda: { label: 'Your date stamp\'s cracked. I could mend it.', roll: 'Mend Odda\'s date stamp', pay: 60, done: [{ who: '', say: 'You draw the mending stitch along the crack. Odda tries the stamp on the counter, thump, and it says today\'s date.', fx: 'stamp' }, { say: 'Oh no. It\'s been saying August. It\'s said August on every ticket since AUGUST, and nobody\'s... Here, sixty copper, it\'s from the petty cash. Thank you!', mood: 'pleased' }] },
    prudence: { label: 'There\'s a crack in that blue bowl. I could mend it.', roll: 'Mend Prudence\'s bowl', pay: 40, done: [{ who: '', say: 'You draw a stitch in the air above the blue bowl, and the crack closes from one end to the other, as if somebody were buttoning it up.', fx: 'shimmer' }, { say: 'It was my mother\'s. I told her it wasn\'t cracked, and now it isn\'t, so that\'s one lie fewer. You\'ll take this, please. No, I insist.', mood: 'pleased' }] },
    elder: { label: 'Your stick\'s got a split in it. Shall I mend it?', roll: 'Mend the old woman\'s stick', pay: 30, done: [{ who: '', say: 'You draw a stitch of magic across the split and pull it tight, and the wood closes up. She leans her whole weight on the stick, and it holds.', fx: 'shimmer' }, { say: 'That\'s as sound as it was when I was sixty. I wish I could say the same for the rest of me.', mood: 'pleased' }] },
    dob: { label: 'There\'s a piece missing from your oar. Shall I mend it?', roll: 'Mend Dob\'s oar', pay: 50, done: [{ who: '', say: 'You draw the mending stitch along the oar. Slowly, the missing wood grows back, a shade paler than the rest.', fx: 'shimmer' }, { say: 'Huh.', mood: 'pleased' }, { who: '', say: 'It\'s the most anyone\'s got out of him all week. He turns the oar over and runs his thumb along the new wood for a long time, and then he counts fifty copper into your hand.' }] },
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

  return { hail, story, clues, inscription, kit: { mk, meet, same, dept, asks }, asOf, vaultUrl, races, abilities, factions, items, enemies, handful, mixed, sides, group, helped, joins, haul, greater, feast, start, legend, maps, places, blanks, topics, doors, npcs, uses, flyers, shops, cards, quests, leads, asides, magic, rumours, smalltalk, plans, emblems, nights, names, runes, mends };
})();
