# Questing Time!, the video game

A top-down, turn-based RPG that runs in a browser tab, set in the campaign's world
and played by its rules. You make an adventurer, take a flyer off the Questing Board
in New Squishnesta, and go wherever the job is. Friends who are playing at the same
time are in the world with you. It is live at <https://qt.aeldritch.com>.

[DESIGN.md](DESIGN.md) says what the game is for, and how to decide things for it. Read that first if you're
adding anything. This page is about how it's made.

```bash
node Code/Game/tools/serve.mjs        # http://localhost:5210
```

There is no build step and nothing to install. These files make the page:

| File | What it is | Who changes it |
|---|---|---|
| `world.js` | The world pack: maps, people, lines, flyers, jobs, the rules numbers | Whoever is adding to the game |
| `heart.js` | Everything below Osric's rope: the maps, people, jobs and map sheet of [the Heart](#the-heart). It adds itself to the world pack, so it loads straight after `world.js`. Checked by `tools/check-heart.mjs` | Whoever is adding to the Heart |
| `heartart.js` | What the Heart is drawn with. `art.js` asks it, so it loads first | Whoever is working on the look |
| `codex.js` | The in-game Codex | Nobody. `tools/build-codex.mjs` writes it from the vault |
| `rules.js` | Dice, checks and the zone fight, with no drawing in them | When the vault's Mechanics change |
| `hand.js` | The rules of a fight, for each person in it: see "A handful of dice" in EXPANSION.md. The top of the file lists the habits that an enemy can have. You can try them all at `/dice.html`. Checked by `tools/check-hand.mjs`, and `tools/sim-hand.mjs` says how often people win | When it's too hard or too easy |
| `art.js` | Every picture, drawn in code | Whoever is working on the look |
| `action.js` | How a fight moves: each thing you or they can do, acted out over the picture that `drawFight` in `art.js` makes. In `world.js`, `show` on a move says which one it is, and `what` on a `throw` says what flies | Whoever is working on the look |
| `landing.js` | The view behind the title: the city from a hilltop, and the party | Whoever is working on the look |
| `score.js` | Every tune, background and sound effect, as data | Whoever is adding a place |
| `sound.js` | Plays the score | Rarely |
| `voice.js` | People's voices, made from the letters of what they say. Checked by `tools/check-voice.mjs` | Rarely |
| `atlas.js` | The Cartographer's map, small | Nobody. `tools/build-atlas.mjs` writes it |
| `chart.js` | Distances, days, and painting the map | Rarely |
| `life.js` | People turning round and strolling. Checked by `tools/check-life.mjs` | Rarely |
| `weather.js` | What the sky is doing, from the game's clock. Checked by `tools/check-weather.mjs` | Rarely |
| `sky.js` | The picture on the travel screen: the sun and the moon going over while you walk, or, in the Heart, a candle burning down. It borrows its brushes from `landing.js` | Whoever is working on the look |
| `save.js` | The one saved game, and filling in old ones. Checked by `tools/check-saves.mjs` | When a save gains something |
| `here.js` | Asks who else is playing, and says where you are | Rarely |
| `bag.js` | The bean bag, on the quad and in the town square, for one to six players in each. To put one somewhere else, add it to `PLACES`. Checked by `tools/check-bag.mjs` | Rarely |
| `arena.js` | The rules of any fight for two to four people: the mixed one, in Fillibus's arena, and the enemies in `sides` in `world.js`, wherever their fights are. How hard they are is the numbers near the top, and `tough` for one enemy. Checked by `tools/check-arena.mjs`, which also says how often people win | When it's too hard or too easy |
| `table.js` | The rules of the Feast Week table on Bill's block, for one to six. The foods, and how hard each one is, are near the top. Checked by `tools/check-table.mjs`, which also says how often a plate gets sent | When it's too hard or too easy |
| `company.js` | Setting out together: who is with whom, and what time it is for them. Nobody is in charge of it. Checked by `tools/check-company.mjs` | Rarely |
| `trade.js` | Two players swapping things, so that nothing can be lost, and which picture card is in a packet of sweets. Nobody is in charge of it. The cards themselves are `cards` in `world.js`. Checked by `tools/check-trade.mjs`, which also says how many packets a full set takes | Rarely |
| `step.js` | Doing something together, a round at a time: who is in it, who has chosen, and what everybody agrees happened. Nobody is in charge of it. `arena.js`, `haul.js` and `greater.js` are all played on it | Rarely |
| `haul.js` | Carrying the piano: what goes wrong, and what it costs. The way there, and all of its words, are `haul` in `world.js`. Checked by `tools/check-haul.mjs`, which also says how much of the piano gets there | When it's too hard or too easy |
| `rune.js` | The shapes of the runes you draw, and how well one was drawn: worth up to three on the roll. The arrow keys can do as well as a hand, and nobody has to draw. Checked by `tools/check-rune.mjs` | Rarely |
| `greater.js` | The greater light rune, which two people draw, half each: how hard it is, and how much of it has to hold. The words are `greater` in `world.js`, and the shapes are in `rune.js`. Checked by `tools/check-greater.mjs`, which also says how often it works | When it's too hard or too easy |
| `lens.js` | The lens rig in Karmic Restoration: what each rejected lens does to a rune on the wall, and the four ways it can begin. Checked by `tools/check-lens.mjs`, which tries every way of filling the slots |
| `magic.js` | The six small spells, and the three ways to cast them: what you roll, which school suits which way, and what the moon does. The words, and who answers in their own way, are `magic` in `world.js`. Checked by `tools/check-magic.mjs` |
| `film.js`, `scenes.js` | The cut scenes: how one runs, and what happens in each. See [Cut scenes](#cut-scenes). Checked by `tools/check-film.mjs`, which looks up the lines that are word for word |
| `api/here.mjs` | The small service that answers it, everywhere but in the artifact. Checked by `tools/check-here.mjs` | Rarely |
| `engine.js` | Movement, dialogue, the map screen, and running a fight | Only when the game needs a new verb |
| `index.html` | The page and its styles | Rarely |

## Canon and what is made up

Canon is the campaign vault that this folder sits in, [Questing Time!](../../README.md).
Every entry in `world.js` carries either `src:` (a vault path: the fact is the
table's) or `made: true` (it was invented for the game, and is the GM's to
keep, rewrite or strike). NPC wording is always a draft; the facts under it
are cited. [NOTES.md](NOTES.md) has the same split in words, for the GM, with the
rulings that the game had to make.

You can ask most people about things. A subject is a place on your map, or one
of the `topics` in world.js that a line, sign, flyer or rumour has taught you
(`learn: ['id']`). Each person's answers are in their `about` list, and `shrug`
is what they say to everything else.

What people say about the weather is in `smalltalk`, one line for each kind.
Where they go after dark is in `nights`, and what they are called once they have
told you is in `names`. Both are only for people who were made up for the game.
They say it once a day, before anything else.

## What you do, and what people make of you

"And what do you do?" is the last page of making somebody. The answers are `callings` in world.js, and the reasons for them are in
[DESIGN.md](DESIGN.md#callings).

- `S.calling` is the answer. `none` is "Nothing much, yet". Empty means a game from before there was a question, which is asked once, on Continue.
- `top` is the pair of stats that gets the two biggest dice, and `diceFor(race, calling)` works out the rest by John's rule. Where he has written a
  block that goes another way, the race has `order` or `blocks`.
- `fight` is what they can do in a fight, in one sentence. How it works is in `hand.js`, and in `arena.js` when there are several of you. Its words are `moves` in
  `handful`, and `party.others` when it's somebody else doing it. The six spells are in `extras`, next to that, and `/dice.html` lets you try all of them.
- `kin` is who starts a step friendlier. `way` is how you do magic, if you arrive with some.
- `notices` is what people say when they see what you are: `{ person: { druid: '...', dwarf: '...', 'dwarf tinker': '...' } }`. The key is a race, a calling,
  or one of each. They say it once, just before your first chance to answer, and one thing at a time. If there's something else, it waits until you next talk to
  them. `{ when, say }` works too. Nobody in the party or the Heart has any, because they only say what they said.
- Anybody can be noticed at a second meeting, but somebody new should be noticed near the square. `check-callings.mjs` counts.

## The party

The party's characters are in the world where the last session left them. For
now that is a camp past the goose lake. They belong to their players, so:

- They say only what the logs say they said. Each quote shows its session, and
  `check-world.mjs` looks every one up in the file it cites.
- A line that a player writes or passes goes in as
  `{ say: '...', approved: 'the player, the date' }`.
- Everything else is narration (`who: ''`, which the game shows in yellow italics) of what the logs show. Nothing gives
  away what the table kept private, and nothing you do changes them.

**After a session,** open world.js, change where people are in `stands`, and
bring `maps.camp` (or a new map) and the `party` list up to date.

## Flags on the map

A pink flag stands wherever a job you have goes next. `leads` in world.js says where:
one entry for each stage of each job, in the same order as the job's `stages`, and
`check-world.mjs` complains if a stage has none. Somewhere in the Red Line that you
have not drawn, or have left off, gets its flag on the Red Line as a whole.

## The Red Line

Nobody has mapped it, so walking there does not ink it. A place with
`survey: true` asks you to draw it or leave it off, through a `{ survey: 'id' }`
step in its map's `enter`. `S.marks` then holds `'ink'` or `'off'`.

- `go` on a place is where you land when you walk or fast travel there. Once the place is in ink, picking it on the
  map offers "Fast travel", from indoors or out, but not from a map with `dream: true`. It takes as long as the journey takes.
  `goal` is what to call the place in "You walk to ...", if its name doesn't fit. A place with `rail` also needs `line`: the fare, and when it leaves.
- A map's `doors` says who is behind each door tile.
- `or` in the legend is what to draw until `art.js` has the first choice.
- `when: (S) => ...` on a person says when they are there. The surveyor comes
  only if the College gets the map. On a flyer, it says when it is pinned up.
- `alt` in the legend changes a tile once a flag is set, as the bridge does. Give it
  `when: (S, weather) => ...` instead of `flag` if it depends on something else, as the snowmen do.
- `looks: (S) => ...` on a person changes how they're drawn for a while, as Wren does by lying down.
- If somebody says that a thing is there, draw it. If you can't, change what they say.
- `S.flags.mapEnd` says who has the finished sheet: `college`, `library`, `don`
  or `winnie`. `S.flags.bridged` says the gap in the bridge is filled.
  `S.flags.chitTo` is where the College sends anybody who asks about the Red
  Line: `book`, `sedge` or `people`.
- An enemy can bring one rule of its own: `grows`, `through`, `cracks` or
  `blows`. They are explained in `rules.js`, and `rule` is the line that tells
  the player.
- `{ drink: { foe, die, target, label }, win, lose }` is a drinking match.

## The railway

`fare(map, x, y, dir, text)` in world.js is a menu option that sells a ride.
`api.ride(...)` is the journey itself. Trips by rail are kept in `S.rode`, apart
from `S.walked`, so the map can show both. `S.flags.petEnd` says who has
Hamlet's petition: `home`, `council` or `press`. `S.flags.netEnd` says what was
done at Seaside: `cut`, `float`, `geese` or `landed`. Once it is set, the
Seaside train runs.

In the legend, `os` is an object to draw until `art.js` has the first choice, as
`or` is for ground. `away: true` on a person means they do not turn round.

## The main story and the Jobs page

The design is [The main story](EXPANSION.md#the-main-story), in EXPANSION.md. The five chapters are `roaddown`, `norecord`, `seal`, `gentleman` and `complete`.

- A job with `main` on it is a chapter, and goes at the top of the Jobs page. `story(S)` has the question that they all add up to.
- `log: (S, api) => ({ want, found, next })` on a job is what you want to know, what you've found, and where to go. If `next` is empty,
  the line from `stages` is used, and so is that line for a job with no `log`, which is now only the Heart's. The side jobs keep theirs together, in `jobNotes`.
- `about: ['id']` on a job is the topics and places that have to do with it. "Ask about..." puts those first while the job is open.
- `api.clue(id)` is finding something out. It sets `S.flags['clue:' + id]`, and the words are in `clues`. How well you looked something over
  is in `S.flags['look:' + id]`: the number of tiers, and 0 is a failed roll, which gets you something else.
- The old writing: `OLD` has the words, and `inscription(id)` is a step that shows them, or says that you can't read them. `old: 'id'` on a sign puts it
  under the paint. A Drau can read it, and so can anybody with Halfway's `labels`.
- `S.flags.whoClimbs` is who does the stairs every night: `up` is Halfway, and `down` is Osk. `S.flags.oldName` puts the old names on the City map.
- `S.flags` for the rest of the story: `reply` is what you wrote to Osk (`record`, `sorry`, `ask`), `foldIs` (`fold`, `here`) and `thorpeIs` (`the`, `plain`) are what the two
  villages are called, `sealEnd` (`use`, `box`), `folioHow` (`asked`, `key`), `winnieKnows`, `say:` and a person's id for whoever you've asked, and `storyEnd` (`print`, `keep`, `press`).
- `titled(S, id, map)` is what a map is called, and the small line under that, now that some of them change. A sign's words can be a function of `S`, for the same reason.
- `news` is what people say once about something you've done, in place of their usual hello: `{ person: [[when, line], ...] }`. The first line that's true and hasn't been
  said is used. `ended('print')`, `done('job')`, `wronged('person')` and `town` are ready-made whens.
- `NUDGES` is what Alby overhears: a hint for each job that you haven't started.
- `helps: { stat: 'int', n: 1 }` on an item adds to every check on that stat for as long as you've got it. The roll says so. It doesn't count in fights.
- Two things from Halfway's shelf do something. The `scarf` takes the first lost Health of the day, in `check()` in engine.js.
  The `moustache` makes you as good a liar as a Fey, in `check()` and, through `heroNow()`, in fights, so a Fey isn't offered it.

`tools/check-story.mjs` plays the story and the changed jobs through, 54 ways, with no screen, and loses every fight that's in the way of a job. It fails if anybody gets stuck, if the Jobs page sends you to the wrong place,
or if something that you should have been given isn't there. `walk('name', {...}, async (g) => { await g.talk('oldmunchkin', 'It was written down'); })` is one way through.

## Under the City

These can be set on any map in world.js:

- `lightless: true` makes it dark, apart from what you carry and any legend entry
  with `lit` (a radius in pixels) and perhaps `glow` (a colour). A Drau sees all
  of it. `S.flags.lightOut` puts the lamp out.
- `plan: true` is for a map that nobody has drawn. The player draws it by walking,
  while they hold the item that `plans` in world.js names. The Map button shows
  it. What has been drawn is in `S.drawn`.
- Somebody drawn as a piece of scenery (Ra, in his deckchair) has `prop: 'name'` as well
  as a `look`. The look is still used for their face and voice
- `tread: { 'x,y': 'id' }` runs `uses.id` when somebody steps there. Return `[]`
  when there is nothing to say.
- `echo` is how many seconds a footstep takes to come back.
- `near: [x, y, radius]` turns on the background layers marked `when: (s) => s.near`.
- `music: null` is a place with no tune.
- `music` on something in `enemies` is its fight's tune. Without it, the fight has `fight`.

`S.flags.ropeEnd` is how the College's dig came out: `made`, `grew`, `open` or `lived`. `digOpen(S)` says if
they're still digging. MADE or GREW with a poor reason is `open`, with the word in `S.flags.ropeBack`. The names of
the four places are in `S.flags['spot:...']`, and what you wrote in the margin is in `S.flags['note:...']`.
`S.flags.washEnd` is where the tortoise is wintering: `up`, `ticket` or `down`.

The rope runs from Bunt's coil in the dig, through the tunnels, to a hole at the far end, and that is the way
down to the Heart. It's gone while Bunt is lost (`ropeGone`), and there for good once he's been found.
Bob and Iter came up it. What the City and the College know is still narrow: they
have been told that there's a country down there, and only Osric's sister has gone
to look. What the caves are, and who made them, is the GM's to show.

## The Heart

This is where the campaign before this one was set, a few weeks after its last page.
It isn't in the vault, so it can't be cited the way the rest is. `heart.js` has a third mark:

- `heart: 'chapter 7'` is the chapter of *The Drowning Heart* that says so. `'the epilogue'` is the end of it.
- `heart: 'the table'` is in the recordings, or on Ash's printed map, and not in the book.
- `made: true` means what it means everywhere else.

**Medulla, Pamplemouse and Ynneth belong to the people who played them.** They say only
what the book says that they said, marked `drowned: true`, and all the rest is narration.
They have no `about` and no `shrug`. With the book to hand, this looks up every line:

```bash
QT_HEART_TEXT="…/The Drowning Heart.txt" node Code/Game/tools/check-heart.mjs
```

**It's much darker than the rest of the game, and it's meant to be.** That's how the campaign was, and Ash asked
for it. There's blood, body horror, grief, swearing, drink, and a lot of dead people, some of them children. The jokes
are still there, and they're how people down there cope. Three rules go with it:

- The board at the way down (`U.deepdown`) says so before anybody can see any of it, and nothing upstairs needs you to go.
  None of it comes back up: the rest of the game stays fit for everybody.
- Say it plainly, and then stop. Nobody lingers over a wound, and no child's death is shown or described.
- There's nothing sexual in it.

A map is drawn there with names, and not letters: `plot(w, h, ground).cave(…).put(x, y, 'bell').done()`.
What each name means is in `things`, near the top, and each pair of a ground and a thing gets a letter of its own.
`.big()` stands something large in the middle of the room that it takes up, and `check-paths.mjs` counts it as a wall.

- `air: 'moon'` on a map is what's floating in the light, from `AIRS` in `heartart.js`.
- `sheet: 'heart'` on a place puts it on the third map, which is drawn from the side. `under(x, deep)` is in kilometres.
- `deep: { antlers: true }` in a `look` is anything that people upstairs don't have. `figure()` and `face()` in `heartart.js` each draw it: `fur`, `veins`, `scars`, `sling`, `glyphhat`, `drowned`, `bone`, `burned` and so on.
- `api.notes(['gripnote0', …])` plays sounds one after another.

The names of flags, for a job that wants to know how things ended: `waveEnd` (`fought`, `told`, `drained`),
`engineEnd` (`right`, `wrong`, `left`), `signEnd` (`told`, `read`), `mothEnd` (`free`, `robert`, `frumious`),
`grisholm` (`with`, `off`, `said`), `nineTold`, `shedOpen`, `heartTold` (has read the board at the top), `gripSings`, `toast`, `aliveMine`, `seventh` (`left`, `lamp`, `empty`), and `sky:up` and the other three.

Do not write a line that settles any of these: what happened to Rabbit, whose ash lay by the pillar and where it went,
where Medulla came from, whether Aramos is still about, or why the Queen's hands tie knots.

## After each session

```bash
git pull                          # the vault and Cartographer come down together
node Code/Game/tools/build-codex.mjs   # reads the vault that this folder is in
```

That brings the Codex up to the new session with no writing. Anything more is
optional and lives in `world.js`: bump `asOf`, add a rumour with the session
that made it public, pin a flyer.

## After the map changes

```bash
(cd Code/Cartographer && npm run ir)    # writes Code/Cartographer/out/ir.json
node Code/Game/tools/build-atlas.mjs
```

A place goes on the player's map through `places` in `world.js`, by its name on
the Cartographer's map. Anything the Cartographer marks secret is left out. The
country side covers the same ground as the Cartographer's own sheet, so if that
frame changes, change the numbers in `build-atlas.mjs`. The Sharp Forest and
Seaside are off the edge: their marks sit where the way there leaves the sheet,
and `far` in `places` says how many kilometres off they are.

## Checking a change

```bash
node Code/Game/tools/check-world.mjs   # exits, signs, people and vault citations
node Code/Game/tools/check-paths.mjs   # every way out is easy to see, and nothing small stands in the way
node Code/Game/tools/check-heart.mjs   # the old party say only what they said, and all six stones can be lit
node Code/Game/tools/check-sound.mjs   # every tune adds up, every sound exists
node Code/Game/tools/check-voice.mjs   # every line can be spoken, in the time there is
node Code/Game/tools/build-pictures.mjs # share.png and icon.png again, from the drawing code. Needs Chrome
node Code/Game/tools/build-icons.mjs    # favicon.ico and icon-app.png, from icon.png. Run it after build-pictures.mjs
node Code/Game/tools/build-site.mjs <folder>  # the folder for the public page. How to put it up is in EXPANSION.md
node Code/Game/tools/check-sync.mjs    # carrying on from another device, with lines that drop. Needs `npm install` in Code/Game once
node Code/Game/tools/check-saves.mjs   # an old saved game still loads, and nothing in it is lost
node Code/Game/tools/check-story.mjs   # the main story and the side jobs can be finished, whatever order you do them in
node Code/Game/tools/check-callings.mjs # what you do: John's dice, who notices, and the six spells. Add `more` for the counts
node Code/Game/tools/sim-hand.mjs      # plays a fight thousands of times, per race. `sim-hand.mjs pirates 0 4 all druid mend,turn` is the pirates, with a d4 stick, a Druid's dice and move, and two spells, and leaves out the careful player, who's slow
node Code/Game/tools/sim-fights.mjs    # the same, by the old rules. Nobody plays by them now, except at /dice.html?rules=old
```

The first says whether a new map can be walked, whether the map in the pack is
right, and whether every `src:` still points at a real vault page. The last says who can win a fight and how long
it takes. It runs the same `rules.js` the game does.

## Rules

The engine implements the vault's Mechanics as written: exploding dice,
advantage and disadvantage, Planned Actions, Determination Tokens, alignment
DCs, zones, the margin bands and the Health track, swarms, Roll Till You Sum.
Its dice were checked against the vault's Play Card: opposed-roll odds for all
36 matchups, the DC 5/10/15 odds, the advantage medians and the 20-row
alignment table all come out the same.

Words that go away by themselves (travel, pop-ups, lines in a fight) stay up for
as long as they take to read, and Space or a tap moves on. In engine.js use
`reading()` or `toast()` for them, never `wait()`, which is for movement.

Every check has `hurt`: a line saying how failing it hurts, because it costs one level of
Health. It never takes the last one, and the panel says so before you roll.
`check-world.mjs` lists any check without one.

Mark a check or a fight trick `lie: true` if what you say in it is not true. That
is what Trickster looks for.

Where the rules leave a number to the GM, the slice had to pick one. Those
picks are listed in [NOTES.md](NOTES.md).

### Asking somebody for a job that isn't theirs

A job often needs somebody who already stands in the world and has their own talk.
Put what you can ask them in `asides` in `world.js`, under their id: a list of menu
choices, each with an `if`. They turn up under "Ask about...", and the person's own
entry stays as it is.

### Adding somebody to fight

Give them an entry in `enemies` in `world.js`, with a `hand`. Copy the goose's. They need three or four `plans`, one habit from the list at the top of `hand.js` (or a new one),
`ways` to hit them on Prowess, Intelligence and Charisma, and an idea in `tricks` for each stat, with a `card` that's short enough to go on one. Then run `check-hand.mjs`, and
`sim-hand.mjs` until somebody new to it wins about three times in four, in about six rounds. Give the job something that changes when you lose, and add it to the list in `check-story.mjs`.

### Fighting side by side

A fight in `world.js` is `{ battle: 'goose', win: [...], lose: [...] }`. If the enemy
is in `sides`, and another player is on the same map, they can join in. Nothing in
the job has to change: whoever has the job gets its `win` or `lose`, and somebody who
only came to help gets `thanks`. To let people fight something else together, add it to
`sides`, and to the end of `JOINT` in `engine.js`, and to `TEAM` in `tools/trial.js`. It fights by
its own `hand`, with more of it for more people. Then run `check-arena.mjs`, which says how often
people win, and try it at `/dice.html` with some friends that the computer plays.

### Trading

Two players who are next to each other can swap things: "Trade" is in the menu you get
from facing somebody. Only `gear`, `weapon`, `candy` and `card` can change hands (`TRADED`
in `engine.js`), so give a new item one of those kinds only if it can be spared. Things
for a job, keepsakes and friends can't be traded. The service passes offers on and keeps
nothing, so it can't stop somebody who sets out to cheat.

### Magic

`magic` in `world.js` has the words for the six small spells. To give somebody, or
something, an answer of its own, add it to `magic.at` under the person's id or the
thing's `use`: `munge: { turn: (S, api, t) => [steps] }`. The party are left out on
purpose, because nobody but their players says what a spell does to them. A spell may
be another way to get something done, but a job must never need one.

### How people talk

[WRITING.md](WRITING.md) says how the game should sound, and has a voice for each person
in it. The whole game was gone over to match in December 2026, apart from the lines that
belong to the party's players or are word for word from somewhere.

### Runes

A script step of `{ rune: { id, dc, label, once }, pass, fail, away }` puts up the
paper, and then rolls Intelligence with what the drawing was worth. `away` is for
somebody who puts the pen down. With `lesson: true` there is no roll. `once` is a
name for the thing being tried: failing it gives a Determination Token the first
time, and not after that.

What you have learned is a flag, `rune:light`, and `runes` in world.js is how the
Bag shows it. `mends` is people who own something broken. The engine adds the offer
to their choices once you know the mending rune.

### Your squirrel

You can adopt a squirrel at the top of the squirrel tree, and name it. The name is
the flag `squirrel`, and the animal is an item in the Bag. Put `pal: 'what it does'`
on a check, and somebody who has a squirrel gets two on the roll, or three once Lark
has met it. The words follow its name: "Biscuit *goes in and out of the
pigeonholes*." In a fight it can be sent in once. A script step of
`{ name: { title, text, idea }, then: (S, name) => [...] }` asks for a name.

### Cut scenes

`scenes.js` has them, `film.js` runs them, and `engine.js` puts them on the screen.
One plays the first time that a character walks into its `map`, before anything else
there happens. `S.heard['film:<id>']` keeps who has seen what, so somebody with an old
save still gets each one once. The Codex shows the ones you've seen, to watch again.

A scene is a list of beats with a line in each, and everything that can happen in a
beat is listed at the top of `film.js`. It plays in the room itself: `was` and `put` are
the room before, `then` is the room after the damage, and `{ now: true }` is the moment
when it turns into the room of today. That happens behind smoke.

A dark screen comes first, like the one for travelling. It says how long ago this was
(`ago`, in days, counted back from the morning that the game begins, so it goes on growing
as you play, and `hour`), and what was going on (`intro`), while the sky runs back to that day.

A scene can also have:

- `near: [x, y, how near]`, if it happened at one spot on a big map. It plays when you walk up to that spot.
- `set`, if it didn't happen in the room you walk into. That's the name of another map, or a set of
  `rows` for a place that isn't on any map now, such as the bridge before it broke.
- `hour` and `moon`, which light it. A scene at night has the lamps lit, whatever time you walk in.
  `dark` is for a place with no light at all, and `haze` is the colour of the smoke at the end.

- `rooms`, if it happens in more than one place. Each is a `map` by name, or `rows`, and a beat goes to
  one with `{ room: 'station' }`. `view` shows the City from the title screen, and `clip` a few seconds of another scene.

The first scene, `opening`, is different. It plays before a new character's first morning, instead of
when somebody walks in, and it's for a player who knows nothing about the campaign. It leaves you with the
flyer for the job in `flyer`, which has to be one that's on the Board from the start. It has you in it
(`hero`), and it makes you a newcomer to the City, so nobody in the game should talk as if you've always lived there.
Somebody with an older save never gets it, but can watch it from the Codex.

When you write one:

- Half a minute is about right. Some play better with more, and `check-film.mjs` allows a minute.
- The introduction is for somebody who wasn't there: who these people are, and what they want.
- The players have agreed to have their words tightened for these, and only for these.
  A line that is word for word in a log has `exact` and the log it's in. One that is word for
  word in the recording of a session has `heard: 'session 0'`. If only part of it is, that goes in `part`.
- The recordings are private, and are not in the vault. With a copy of them, set `QT_TRANSCRIPTS`
  to the folder and the check looks the lines up. Without one, it says how many it couldn't.
- A scene in the Heart has `heart: 'chapter 11'` where the others have `src`, and so does a line that is word
  for word in *The Drowning Heart*. A line from the old recordings has `heart: 'the table'`. Those are looked up
  with `QT_HEART_TEXT`, which is the book, and `QT_HEART_TAPES`, which is the folder of recordings.
- Nothing that the table has left open is settled, and Ember stays out.
- A close-up (`zoom: 2`) shows three rows of cells on a phone held sideways, so put `cam`
  on whoever is talking.
- The camera cuts, unless you give it an `in`. Then it glides there, and so does the zoom. Cut to whoever is
  speaking, and glide when it's a slow look at one thing: a threat, a promise, a reveal. Two or three in a scene is plenty.
  Nobody who has asked for less motion gets a zoom.
- `view` takes a list of places to go on to (`by`), and passes through them in one smooth move. Don't put two camera moves
  on top of each other: `check-film.mjs` looks for a camera that jerks, at four sizes of screen.
- A line with no `who` is a caption. Use one to say that time has gone by.

To watch them all, run `tools/serve.mjs` and go to `/scenes`. It lists every one, plays any of them as often as
you like, and never touches your save. A change to `scenes.js` is there when you refresh. The public page doesn't have it.

`__qt.play('barley')` in the console plays one. `__qt.film().wait = 0` ends the introduction, and
then `__qt.film().t = 12` goes to the twelfth second.

## What comes next

[EXPANSION.md](EXPANSION.md) is the plan: areas, jobs, people, and how the
Cartographer's maps become part of play.

## Playing together

Everyone who has the page open can see each other walking around the same maps,
and wave. Space next to somebody, or E near them, opens the emotes. When somebody
comes in, everybody else is told who, and where they are (`door` in `here.js`
decides who counts as new). Nothing is
shared but where you are, how you look, the name you typed, the last emote, what
you last said, the last chits you sent to everybody, your last kick if you are playing with the bean bag (`bag.js`), what
you have chosen if you are doing something together, such as a fight (`step.js`), and what is on the
plate if you are sitting at the Feast Week table (`table.js`), and what you're
offering if you are trading (`trade.js`).
In the Claude artifact the page's own room does it. Anywhere else it is
`api/here.mjs`, which `tools/serve.mjs` also runs, so two windows on a local copy
can meet. If neither answers, the game is for one. How it was decided is
in [EXPANSION.md](EXPANSION.md#playing-together).
