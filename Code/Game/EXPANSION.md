# Expansion plan

A plan for growing the Questing Board from two jobs on eight maps into a
small world. It is current to Session Eleven. The [build order](#build-order)
says what is done. What the game is for, and the rules it's designed by, are in
[DESIGN.md](DESIGN.md).

**Canon** means the vault says it. **Made up** means it was invented for the
game, and is the GM's to keep, rewrite or strike. Lines of dialogue are drafts.

## The short version

- The party has left the City for the Sharp Forest. That leaves the City, the
  College and Squishnestashire free for a player who cleans up behind them, and can
  catch them up.
- The spine is **a map you fill in yourself**. The official one leaves the Red
  Line blank, because official cartographers do not map it
  ([The Red Line](../../Lore/Places/The%20Red%20Line.md)). Filling in that
  blank is the main job, and who gets to see it is the main choice.
- Five chapters: the Red Line, the College, Squishnestashire by rail, under the
  City, and the Heart. The first four have fourteen jobs, and the Heart has eleven. All but one, the arena, can be finished without a fight.
- The party is out there too, where the last session left them, and you can
  talk to them.
- Every place has its own music and background, and the sound follows what
  you do.
- The game never answers a mystery the table still has open.

## The Cartographer's maps, as play

### 1. The map in your pack

You buy the official sheet at the General Store. It opens with a key, and it
is how you travel. Every place on it is in one of three states:

| State | How it gets there | What it does |
|---|---|---|
| **Blank** | Nobody has told you | Not shown |
| **Pencil** | An NPC, a rumour or a flyer mentions it | Shown roughly. It may be wrong |
| **Ink** | You have stood there | Exact, named, and open for travel |

This gives talking to people a use. Rumours stop being flavour and become
pencil marks to go and check.

### 2. Travel that costs what it should

The Cartographer's positions are in metres, so journeys have real lengths:

| Trip | Straight line | On foot |
|---|---|---|
| City to the squirrel tree | 3.4 km | Under an hour |
| City to Hamlet | 27 km | A long day (canon) |
| City to the last farm, on the Forest road | 31 km | Most of a day. The spot is made up |
| The last farm to the geese's lake | 11 km | A few hours (canon) |
| City to Seaside | 320 km | Nobody walks it. A day by train |
| City to the Sharp Forest | 4,300 km | Not in the game yet |

Rail is fast but only runs in and out of the City. Canon says the lines are
spokes, laid so that villages cannot organise
([Geography](../../Lore/Questing%20Time!%20Geography.md)). The player would
feel that. Two villages a short walk apart are a long way from each other by
train, through the City.

### 3. Streets that match the map

The Cartographer already holds every street and building. At 4 metres a tile
the Red Line comes out at a good walking size: the Don's house to Bill's shop
is about 100 tiles. A script would cut out each block as a starting layout,
and a person would then finish it by hand. The town square stays as it is.

### 4. The map as the thing at stake

In the Red Line, walking somewhere does not ink it. You are asked: **draw it,
or leave it off?** A corner kid's lookout spot, a back door, a candy kitchen:
each mark is worth something to somebody, and a risk to somebody else. See
"The blank on the map" below.

### How it would be made

- A new script, `tools/build-atlas.mjs`, turns the Cartographer's export into
  one data file, `atlas.js`, the way `build-codex.mjs` makes the Codex. A
  trial came to 168 KB, or 60 KB compressed.
- The export already marks each feature canon or not. The game keeps that
  mark, so invented villages show as invented.
- The game draws the map in its own pixel style. The painted sheets are too
  heavy to be the working map (one is about 1 MB even when shrunk). One would
  make a good poster on a wall.

**Redrawn (24 December):** the country side follows [Map Data](../../Lore/Map%20Data.md)
and the Cartographer's sheet that was drawn to it. The last farm, the lake and
the party's camp moved from beyond Hamlet to the Forest road, which leaves the
City to the east. Seaside is off the sheet to the south-west and the Forest off it
to the east, so each has a mark where the way there leaves the paper. Everybody
says "Squishnestashire" in full, except Pudge, whose "the Shire" is in the log.
Ash kept the mountains and the sea on the title screen. They aren't canon, and
they look good.

**Decided (Ash, 23 December):** the map is the spine. 1 and 2 are built. 3 is
for the Red Line only, to see if it saves work. 4 comes with the Red Line's
main job.

## The party

*Asked for by Ash, 23 December, who also agreed the rule below for what they
say.*

The player characters stand in the world at their last recorded place, and you
can talk to them. After each session they move.

| Who | Where, after Session Eleven |
|---|---|
| Alistrassa, Bob, Iter, Lark, Pudge | Camped on the road past the goose lake, under a new moon, with two horses, Patsy, and a giant goose ([Session Eleven](../../Sessions/Session%20Eleven.md)) |
| Winkel | Where the plains meet the foothills of the mountains (John moved him, 29 December). Too far to reach yet |
| Ember | Left the schoolhouse library in the night. Her player has left the campaign, so she stays out of the game |

**The camp** is a new map: a fire, tents, the scarred horse, the goose. You
reach it on foot from the lake, or by map once someone has pencilled it in. The
characters and their places live in one short list, so bringing them up to date
after a session is a one-line change each.

**What they say.** Until now the game has kept the party silent, because John
doubted that an AI could catch a character the way their player would want.
Talking to them needs a rule that respects that:

1. **Their own words first.** The session logs hold quotes, such as Pudge at
   the camp: "This is the farthest I've stepped from the Shire." Those can be
   used as they are, with the session cited.
2. **Their player writes or approves the rest.** Each player gets a short sheet:
   a greeting, five subjects, one thing their character would ask a stranger,
   and one thing they would never discuss. Nothing goes in without a yes.
   *Drafts are in, 23 December.* The players asked Ash to put them in as written,
   so that they can talk to their own characters in the game and send back what
   they want changed. In `world.js` those lines are `said(words, player)`.
   The logged quotes stay in beside them, by Ash's choice.
3. **Until then, they stay in character by saying little.** A character with no
   approved lines gets the logged quotes, and narration of what they are doing.
4. **They know what the log says they know**, and keep private what the table
   kept private.
5. **They do not change.** You cannot hurt them, hire them, take from them or
   move their story. They can comment on your jobs. Pudge may have a view on
   what you did about the goose.

Lark's answer about the third goose, or Iter's about the lute in Hamlet's mist,
would tie the two stories together better than any new job could.

## Sound and music

All of it is made by the browser as it plays, from a score written as data
(`score.js`). There are no audio files, so nothing is slow to load and nothing
is borrowed. Three volumes, music, background and effects, are under Sheet,
then Sound. Nothing in the game is told by sound alone.

**Built:**

- **Twenty-five tunes:** the table's own theme tune for the title, note for note
  from `Questing_Time_Theme.mid`; a waltz for the City, a jig for the taverns, and one each for Squishnestashire, Hamlet's mist, the last farm
  and lake, and fights. The camp has a quiet one, and the Red Line has five: the
  City's waltz with a wrong note in it, Bill's block, the oldest street, the
  manor and the depot. The College has four: a thin, echoing one for the quad and
  the halls, one on tiptoe for the shelves, a lullaby for Restoration, and one that
  can't settle on a key for the rooms where magic's done. The Station has a
  travelling tune that goes the long way round. The candy forest starts in the
  minor and ends in the major, and Seaside has a shanty. Four are for
  the Heart. Each leaves a stretch of quiet before it returns.
- **Every tune lasts at least a minute,** not counting that quiet (Ash, 26 December
  2026, who found the music repetitive). Each has a middle section of its own, and
  most then bring the opening back on other instruments. `then` in `score.js`
  holds the sections, and `tools/check-sound.mjs` complains about a tune that's
  too short or the same all the way through.
- **Two fight tunes:** one for most fights, and one for conjured things and the last
  of the flood.
- **A tune goes on from where it stopped,** at the top of that phrase, if you're back
  within ten minutes: after a fight, a cut scene, or a look in a shop. Fights and the
  title always start from the top.
- **Thirty-six backgrounds,** which change with the hour and with what you have done.
  Birds by day, crickets and an owl by night; hearths and glasses in the
  taverns; a goose honking far off, until you take it home.
- **Four kinds of weather,** rain, storm, wind and snow, laid over the
  background. Birds and crickets go quiet in the wet.
- **Eighty-five effects:** footsteps by surface, dice that rattle and land, coins,
  paper, pencil and ink, doors, wins and losses, the goose. Each speaker has
  their own murmur.
- **One from canon:** the lute in Hamlet's mist, "a bad cover of itself". At the
  table only Iter heard it. In the game only a Drau does.

- **Under the City has no tune,** on purpose: drips, your own footsteps coming
  back and, in one place, something from further down.

- **The Five Families join in.** The City's waltz starts as a tune and a band.
  Bill adds his lute once you have done his round, the corners whistle once you
  have followed the count, and the bootleggers' hammers, the Don's clock and the
  Millbanks' piano come in once you have met them. The Sound tab says who is in.

**An idea not built yet:** the camp's tune gets one phrase for each character, if
their players like the idea.

The Snarfettes and Calliope are canon musicians. Their songs should come from
the table, not from here.

## Chapter one: the Red Line

**Places.** Bill's block, with Bambi the Baker and Kathy the Candlestick Maker
next door. The oldest street and the Don's house. The Well. The anarchist's
library. Millbank Manor. The depot and its loud wooden fence. Ellis's shop, just
outside. All canon; layouts made up from the Cartographer's streets.

**The week.** Feast Week: doors open, free food, enforcement paused. Canon says
it comes several times a year, so the game can have its own. It gives a
stranger a reason to be let in.

| Job | Who asks | What you do |
|---|---|---|
| **Open doors** | Bill Butcherson | Carry free meat to five doors before it spoils. No accounts are kept, and one household says it was missed. This teaches the district |
| **The count** | Deuce, for Ruby | A corner's take is short. Follow it from hand to hand. Every hand is honest, and it is still short at the top |
| **Fifteen feet of nothing** | Phineas Smithson | The bridge is out and the depot has lost its engineer. Borrow a stone cargo car and float it into the gap. Opens the College |
| **The blank on the map** | Four people | The main job, below |

**Fifteen feet of nothing.** *Canon:* the bridge went the night the road was
blown, leaving a fifteen-foot gap
([Session Six](../../Sessions/Session%20Six.md)). Bartholomew Groundshaker is
still missing. Cargo cars are stone basins held up by sigils that repel. The
Bootleggers cut cars off at this depot, and their boss, Bramblebeard, is
dangerous to drink against. *Made up:* using a car as a bridge, and every way
to get one. Win it from Bramblebeard (a drinking match on Constitution, Roll
Till You Sum), talk Phineas round, or take it in a zone fight along a moving
train.

**The blank on the map.** You get the first commission early, and finish it
last. Four people want the finished sheet, and only one can have it:

| Who | Why (canon) | What happens (made up) |
|---|---|---|
| A College mapmaker | The Don says the College is building something and wants regulation pushed through | Pays best. Surveyors appear on the corners |
| The anarchist's library | They do small amounts of community organising | Pays nothing. Copies turn up on walls, and the district warms to you |
| The Don | He wants the land left unexamined | Pays you to burn it. The blank stays blank, and he owes you |
| Winnie Millbank | Her family gave up a third of the district in the Ceding | Asks for the old line drawn too. Her grandmother is not pleased |

What you chose to leave off changes each ending. A sheet with no kitchens on
it does less harm in the wrong hands, and is worth less.

## Chapter two: the College, after

**Places.** The archway and the crater, the public reading room, the quad with
its plug of new stone, the Restoration clinic, Transmutation's labs, the
Conjuration arena, the tube room. All canon
([The College](../../Lore/The%20College%20of%20Mages.md)). It is late December.
The semester is over and the halls are quiet.

| Job | Who asks | What you do |
|---|---|---|
| **A visitor's chit** | The visitor desk | You ask for one book and get another person's. Trace it through the tubes. Teaches chits, and how the College reads its own history |
| **The pot** | A mess-hall porter (made up) | He washed the poisoned teapot and is sure to be blamed. Clear his name. You do **not** find out who did it |
| **The invisible dragon** | Eustace, over Muriel's objections | He says the crate holds one. She says it is empty. Settle it |
| **Bouts** | Fillibus | The Conjuration arena needs someone to stand against conjured elementals. Repeatable fights, each with one new rule |

## Chapter three: Squishnestashire by rail

**Places.** The train station, two villages on different lines, a candy forest,
and Seaside with its harbour and beach. *Canon:* the station, the forests, and
Seaside. *Made up:* the villages. They have no names in the game, only a line and
a stop, because canon calls Hamlet the only named village in Squishnestashire. That
turned out to be the better joke, and it gives them something to want.

**Riding.** The lines carry vegetables. A stranger can go out in an empty car
for twenty copper and come back on top of the load, at 24 kilometres an hour, at
any time of day. Only Seaside has a car with seats, and it does not run until you
find out what is holding it.

| Job | Who asks | What you do |
|---|---|---|
| **Hamlet wants its name back** *(built)* | The old woman in Hamlet | Hamlet was a township until it was dissolved. Carry a petition between villages the trains keep apart, then decide who should receive it: the villages, the Council, or everybody |
| **Sour first, then sweet** *(built)* | Lil Mikey | Bad pills are going round, cut with Sour Patch mushroom. Follow them to the candy forest. If you find the patch, do you map it? |
| **The other goose** *(built)* | The last farmer | One goose is still asleep under the leaves at the lake. Wake it, gently. If the first one likes you, it will help, and you will have to sit on its egg |
| **A day at Seaside** *(built)* | A fishing crew | They are short a hand. Something large is in the nets, and the nets are tied to the railway. Four endings, and one of them needs the geese |

The petition is Squishnestashire's answer to the Red Line map: in both, you connect
people whom somebody took care to keep apart. *Canon:* the Homesteaders are
slow to rouse and fearsome when they are, and Red Line and country Munchkins no
longer agree on much.

## Chapter four: under the City

**Places.** The sewers, the cave mouth by the Castle cliff, the College dig, and
the upper tunnels of the UKaves. All canon; how far down it goes is John's.

| Job | Who asks | What you do |
|---|---|---|
| **Rope and lantern** *(built)* | Divination's front desk (Lartha) | A survey team wants its tunnels drawn. No light but yours, and no way back except the map you drew |
| **What the sewer took** *(built)* | A Tanners household (made up) | Something small was washed down. Somebody below has been looking after it |

## Chapter five: the Heart

**Built, 24 December.** Thirteen maps, eleven jobs, a third map sheet and four tunes. None of the jobs needs a fight.
How it is put together is under "The Heart" in the [README](README.md#the-heart).

**Asked for by Ash, 24 December:** a whole new area, with new jobs, based on the
campaign before this one. Bob and Iter came up into Squishnestashire through the
UKaves, and what they came up from was the Heart. This chapter goes back down.

**When it is.** A few weeks after *The Drowning Heart* ends. The water has gone
down and most of the party has gone home, or can't. You walk in afterwards, as you do in
the rest of the game, and find out what they left behind.

**The idea.** Going down is the opposite of going to Squishnestashire. It gets
stranger, redder and wetter, and the people get kinder, because nobody lives there who
hasn't lost something.

**The tone, from Ash, 24 December:** the Heart is "considerably darker and more adult than Squishnestashire". The first
version was too gentle, so it was written and drawn again. People drowned behind a bolted door, the factory's shed has
its workers in it, and the engine runs on something alive. It's still funny, because that's how the
people down there get through it. A board at the way down warns you, and the rest of the game stays as it was.

**The way in** is the tunnel past Osric's rope, which used to say that it wasn't
finished. It takes most of a day to the ledge where Gwenda Plumb is, and another day and a bit to the bottom.

| Place | From | What is there now |
|---|---|---|
| The long way down | made up | A ledge halfway, with Osric's sister measuring it, and two sets of footprints going up |
| Divesse | chapter 1 | The haven that drowned. It has drained, and it's empty, except for the last of the wave |
| The black sands | chapter 3 | The refugees' camp, the stockade and the Hounds' gate |
| The Temple of the Moon Beneath | chapters 3 to 5, and 13 | The market street, the temple with one pillar left, and Vent's moths |
| Brown Hollow | chapters 3 to 5 | Mud, goats, the Emporium with nobody in it, and a bar with no roof |
| The Pulse Line | chapter 6 | Dark. A gap in the viaduct, and Aspic's rope |
| Grip Mining Outpost | chapter 7, and Ash's drawn map | A factory with one guard left, who hasn't been told, and a shed that he has kept locked |
| Grip Station | chapters 8, 9 and 12 | The broken crystals, and the names on the floor |
| Stepwell | chapters 10 and 11 | The drowned cistern, the rat-monks' library, and the Queen |

**The jobs**

1. **Last orders.** Robert at the Battered Drum knows it was the Broken Drum first. That
   one was in Divesse, and he would like its bell.
2. **Care of Robert.** Four living people were told to call themselves Robert, and so were four
   skeletons. A sack of post has come for Robert.
3. **The names at Grip.** The burial urns broke and the ashes mixed. Two sages want to put the names back.
4. **A station that sang.** The crystals are in pieces. Frumious thinks that the pieces remember the tune.
5. **What the sign says.** A guard who can't read is guarding an empty factory. The sign behind him says so, and it says to unlock the shed.
6. **The lights are on.** The factory's engine is still running. Turn it off the right way, the
   wrong way, or not at all.
7. **A sky, and what goes in it.** Sorrow-Gathers-Stormlike teaches children who have never seen
   weather, and all her books are under water.
8. **The best bar in the Heart.** Sergeant Borealis has a plank, two barrels and no roof. He opens tonight.
9. **Vent's moths.** They were his, and he's dead. Somebody has to decide.
10. **What it feels like.** The Drowned Queen only wanted to know what it feels like to be alive. Ask some people, and tell her.
11. **Six stones.** The temple's wards won't let anybody in, because nobody in town has all six
    virtues. Most of these jobs are worth one of them. This is the job that ties up the rest.

**The third sheet.** The other two maps are from above. This one is from the side, because down
there the thing that matters is how deep you are. Its colours come from Ash's printed map: black, crimson, orange and
one turquoise flame. It starts out black. Each place shows up when you have been there.

**The old party.** Medulla, Pamplemouse and Ynneth are still down there, and they
belong to their players, as the party does. They say only lines from *The Drowning Heart*, marked `drowned: true`,
and `tools/check-heart.mjs` looks each one up when it's given the book. Everything else about them is narration.
Aspic and Yuu Hai aren't met: there's a shrine, and a pair of hands that keep tying knots.

**What stays open:** what happened to Rabbit; whose ash is on the floor by the pillar, and
where it went; what the delving machine is for; whether Aramos is still about; who holds the remote, and
whether it works; Medulla's origins; and whether Yuu Hai was right.

**What it can't cite.** The game marks everything `src:` (a page in the vault) or `made: true`. The Heart is in
neither, so there's a third mark, `heart:`, which gives a chapter of *The Drowning Heart*, or `'the table'` for something that's only in the recordings.

## People and conversations

At present most people say the same few lines in order. The plan is an **Ask
about** list. It holds the places, people and rumours in your notes, and each
person has something to say about some of them.

- **Named people** get four to eight subjects, a greeting that depends on how
  their faction sees you, and a new line after each job that touches them.
- **Everyone else** gets one or two, and an honest shrug.
- Some subjects open only at a certain standing, or with something in hand.
- An answer can pencil a place onto your map. Two people can disagree.

Three drafts, for tone:

> **Bill**, on the count: "Money's a thing you do after everyone's eaten, love.
> Have you eaten?"
>
> **Phineas**, on his engineer: "Went to show a visitor the sigils. That's the
> last anyone saw of him. We've kept his mug."
>
> **Winnie**, on Millbank Street: "It has our name on it and it is on the wrong
> side of the bricks. Ask my grandmother why. I have."

**Who the game may use.** John gave the game complete creative freedom on 23
December, so the first two rows are now both free to use. The other two stand:

| | People |
|---|---|
| **Free to use**, small parts | Phineas, Bambi, Kathy, Deuce, Lil Mikey, Ellis, Nonna, Robert, Eustace, Muriel, Lartha, Jeremy |
| **Ask first**, larger or not yet met at the table | Bill, the Don, Ruby, Bramblebeard, Winnie and Mrs Millbank, Martha Woolsworth, Tim Aboul, Fillibus |
| **By their player's leave** | The party. See [The party](#the-party) |
| **Offstage**, talked about only | Ember, Finnegan, Thornbush, Hailey, the Moon, Yuhai |

Ada, Snarfa and Ra were offstage too, until Ash asked on 24 December for ways to
meet the main people. See [The people at the middle of it](#the-people-at-the-middle-of-it).

Nothing in the game changes where a canon person is, what they know or what
they own.

## Faces, names, light and comforts

*Asked for by Ash, 23 December.*

| | What | What is there now | What to do |
|---|---|---|---|
| a | **Portraits** when you talk to somebody | *Built.* A face beside the words, or above them on a phone, drawn from the same fields as the figure, with a blink. Signs have none. Everybody is calm, unless their faction counts you an ally (pleased) or an enemy (cross). The party is always calm | Lines where somebody is plainly pleased or cross can say so with `mood: 'pleased'` or `mood: 'cross'`. None do yet |
| b | **Real names** from the lore | *Built.* Ask somebody their name, and most people will tell you | See [Names](#names) below |
| c | **Full screen** | *Built.* Nothing is left outside the game screen, and F or a switch fills the display with it. See [Full screen](#full-screen) below | |
| d | **Times of day** you can see | *Built.* Light changes by the hour: dawn, day, dusk, night. Windows and street lamps come on, and fireflies come out. Shadows are long early and late, market stalls are covered at night, some windows go dark after half past ten, and fights take the hour. After dark most people go in: see [After dark](#after-dark) below | |
| e | **Weather** | *Built.* `weather.js` decides rain, storm, wind or snow from the game's clock alone, so it is the same for everybody. A little over half of days have a spell, a few hours long; the first day never does. It is drawn on the maps and behind outdoor fights, and it changes the background sound. Rooms and the party's camp stay dry. It never blocks a job. Thirty-five people have a line for each kind, said once a day | |
| f | **Keys for the Sheet** | *Built.* 1 to 6 open and turn to Sheet, Bag, Jobs, Codex, Sound and Help. Left and right turn the page, and up and down scroll it. B, J, C and H open Bag, Jobs, Codex and Help. The numbers are shown on the tabs | |
| h | **Animalese**: chattering speech | *Built.* Vowels and consonants from the letters on the screen, about in time with them. | What was asked: sound like a voice and not a beep. Pitch and speed come from who they are: high and quick for a Munchkin, low and slow for a dwarf. See [More like a voice](#more-like-a-voice) below |
| i | **People who move** | Everybody stands still, facing one way, and blinks | They turn round now and then, and sometimes walk a step or two and come back. Nobody goes far from their spot, stands in a doorway or blocks the only way through. They stop and face you when you come up to them. Shopkeepers stay behind the counter and only turn. The party mostly turn. Nobody moves under reduced motion |

**On h: make our own.** The page has no libraries and no audio files, and
`animalese.js` needs a recording of the alphabet. `sound.js` can already make a
voice, and vowels can be shaped in the browser. It needs a volume of its own
under Sheet, then Sound, and an off switch. The party's characters
have voices too, since 24 December.

### Full screen

*Clarified by Ash and built, 23 December.* Nothing should be left outside the game screen.

**First, clear the page:**

1. **The hint text** ("Walk with the arrows or...") moves to a new Help tab in
   the Sheet.
2. **The app title** ("Questing Time!" and "The Questing Board") goes. The title
   screen inside the game and the browser tab still carry the name.
3. **The Sound on/off button** moves to the Sound tab of the Sheet.
4. **The moon**, icon and words, moves into the status bar with the day and time.
5. **The status bar gets smaller.** Icons take the place of words where the
   meaning stays clear:

| Now | Then |
|---|---|
| Day 2, morning | The day number, with a sun or moon placed for the hour |
| Full moon in Virgo | The moon's face alone. The full words are in its label and on the Sheet |
| Normal, Major Damage | A heart that changes with each step. The word stays beside it once you are hurt, because the steps are a rule of the game |
| 1 token | A token and a number |
| 5 silver | A coin and a number, in the metal's own colour |
| Map, Sheet | A map and a page, with their keys |

Every icon keeps its words as a label, for a pointer resting on it and for
screen readers. None of them relies on colour alone.

**Three things that would otherwise be lost or left outside:**

- *The title screen has no Sheet.* It needs its own small Sound switch and Help,
  or a new player cannot turn the music off or find out how to walk.
- *The count of other people here* sits beside the moon when somebody else has
  the page open. It goes in the status bar too, as a figure and a number.
- *The buttons on a phone* are under the screen. They would lie over its lower
  corners, partly see-through, and move aside when somebody is speaking.

**Then full screen itself:** a switch in the Sheet, and the F key. Hidden where
the browser does not allow it, which may include the shared page. There, the
game fills the page instead. The picture scales by whole pixels, so it stays
sharp.

### After dark

**Built.** From seven in the evening until six, most of the people who were made
up for the game leave the street. `nights` in world.js says where they go.

- Three of them, and the stone carver once the bridge is up, are in the Tavern,
  and have something to say about it.
- The rest are at home. There is light under the door, and you can knock. If two
  people live there, you say who you want.
- **Everybody who has a job to give can be found all night.** A job that needs
  somebody outside keeps them outside. Wat will let you start in the morning.
- Nobody goes in while you are looking. It is settled when you walk on to a map.
- Nobody from the vault is moved. The Red Line, the Station and the students on
  the quad do not go to bed.

### Names

**Built.** `names` in world.js has them. "Their name" is the first thing under
Ask about, until they have told you. After that the game uses it.

- **Canon already:** Robert, Matthew Barley, and the people of the later chapters
  who are in the vault.
- **The shopkeep** is in the vault (cheerful, helpful, unassuming) with no name.
  That may be on purpose, so you cannot ask.
- **Everybody else** was invented, and so is their name. `check-world.mjs` stops
  if one of those names is anywhere in the vault, or is used twice.
- Not everybody says. The old woman in Hamlet gives hers when the petition is
  done, the corner kid when the Red Line likes you, and two people never do.

### More like a voice

Asked for by Ash, 23 December. **Built,** in `voice.js`. Ash listened to it
the same day, and heard some static, and voices that went on after the words had
stopped. Both are mended: the text now appears as it is said. It took the place
of a murmur, one soft note every few letters. What makes a noise sound like somebody talking:

1. **Vowels you can tell apart.** A buzz, like vocal cords, put through two or
   three narrow filters. Where those sit is what makes an "ah" not an "ee". The
   letters on the screen choose: a, e, i, o, u, and y as a sixth.
2. **Consonants with some mouth in them.** A hiss for s, sh and f, a small stop
   and a puff for p, t and k, a hum for m and n, a slide into the next vowel for
   l, r and w. Short, and quieter than the vowels.
3. **One sound running into the next.** The filters glide from vowel to vowel,
   and don't start again for each letter. This matters most.
4. **A tune to the sentence.** It drifts down as it goes, rises at the end of a
   question, jumps on an exclamation, and stops for commas and full stops.
5. **Nobody quite steady.** A little waver and breath, and never the same pitch
   twice.
6. **A body.** A small person has a short throat, so the filters move up along
   with the pitch. That is the difference between a Munchkin and a speeded-up
   human.

Each person keeps one voice, worked out from who they are, with an override for
anybody who should have one: Phineas shouts over trains, the old elf has all
day. Mood shifts it, using the `pleased` and `cross` that portraits have already.

- It is made in `voice.js`, with no recordings. A person's own `voice` in world.js
  can change their pitch, throat, pace, loudness and breath.
- It should sound like talking, and never like words.
- Quiet, and on its own slider in the Sound tab, with off among the choices.
- The party have voices like everybody else. They had none until 24 December, because
  their voices are their players', but it was odd to talk to them in silence. Each has
  one to suit their sheet, and a player can ask for theirs to be changed.
- The words on the screen go by the voice, so the two end together. A line with
  no voice is typed as before.

**Order.** Everything in the table is built.

## The save, the player and the public page

Asked for by Ash, 23 December. None of these waits for a chapter, but the public
page comes last: once strangers are playing, a change to the save or to how
people look has to carry their games with it.

### One save

**Built.** `save.js` has it, and `tools/check-saves.mjs` loads one save of every
older kind. There is one autosave, and no list of slots.

| | Before | Now |
| --- | --- | --- |
| Saving | The game saves itself in the browser, in one slot, as you play | The same, with a small sign on the Sheet that says when it last saved |
| Coming back | "Continue as..." on the title screen | The same, with the day, the place and the look of the character |
| Starting again | "New adventurer" replaces the save without a word, and so does "Start over" in the Sheet | Both ask first, and name who will be lost. The old save goes only when the new character walks into the square |
| Old saves | Filled in when they are missing something newer | The same, tested against a kept copy of each shape a save has had |
| Two tabs | The last one to save wins | If one of them starts somebody new, the other says so and stops saving |
| No storage (a private window) | The game plays, and forgets | The same, and the title screen says so |

A save belongs to one browser on one device. Carrying it to another would need
accounts, which are not planned.

### Making your character

**The screen is built;** the art session is drawing the choices, and each appears
on the screen once `art.js` has it (`BODY`, `bodyFor` and `heroLook`). Until then
only your clothes change.

**Built.** The creator shows your character as you change them: the figure from the
world, turning round, beside the talking portrait.

It borrows its shape from the one in `trip-planner` (`docs/PORTRAITS.md` there),
not its pictures. That one is about 1,400 painted images. This game draws its
people in code, so each choice is a few numbers handed to `art.js`.

| Choice | How |
| --- | --- |
| Name, race | As now. Race still sets the dice, and it sets size, ears and the skin tones on offer |
| Skin | Notches, with no names, in no order of better or usual |
| Build | Notches, with no names |
| Face | Notches: eyes, nose, freckles |
| Hair, and beard | Styles, "none" among them, for everybody |
| Hair colour, clothes colour | From the game's own palette |
| One thing worn | A hat, glasses, a scarf, or nothing |
| Surprise me | Rolls all of it. This is where you start, so nobody has to choose |

- Looks change nothing in the rules. Race is the only choice with dice.
- The look is a short list of positions, kept in the save. As in `trip-planner`,
  lists only grow at the end, so an old save never changes face.
- Other players see it too, so it goes out with your position.
- An older save gets the look it already had.

The art is the larger half: every choice has to be drawn facing four ways,
walking, and as a portrait.

### The landing screen

**Built.** `landing.js` draws it. The title sits over the whole city,
seen from a hilltop a long way off, with the party in the foreground looking out
over it.

**The view**, back to front, each layer sliding a little against the next as the
picture drifts slowly from side to side:

1. Sky, with the hour's light, the moon of the night, and the game's own weather.
2. Far hills, and the coast.
3. The city as the Cartographer has it: the river, the Castle, the College's six
   spires, the hill with the Tanners and the money on it, and the Red Line, small
   and lit. The broken bridge has a gap in it, unless your save has mended it.
4. Things that move: a train on its line, smoke, birds, lamps and windows coming
   on at dusk.
5. The hilltop: grass, one tree, the party.

It follows your clock. With no save it is evening, because that is when the
windows come on.

**The party**, each doing something that is already theirs:

| Who | What they are doing | From |
| --- | --- | --- |
| Alistrassa | Cutting a rune, with her lens to it. Looks up at the College | Her sheet |
| Bob | Sitting hunched in the robe, in wet grass, dropping ash. Every so often he stands up straight, and is enormous, and puts his hands together and looks up | His sheet: they have seen him do it once |
| Iter | Under the parasol, sunglasses on, facing away from the light. Now and then she turns a hand over, her head glows, and mushrooms come up round her hem, let out spores and go back | Her sheet |
| Lark | In the air, drifting about, counting squirrels. There are five. One is on Pudge | Her sheet |
| Pudge | Sitting cross-legged on the grass by the fire, facing us, with the bone over his knees. Now and then he puts a log on | His sheet |
| Winkel | Beside his golem, behind the fire, writing down what it does | His sheet |

From left to right on a wide screen: a leather pack, Alistrassa, the tree, Lark,
Lark's rucksack, Pudge, the fire, the golem and Winkel, two squirrels, Bob, Iter.
The rucksack is from Lark's sheet; the leather pack is made up, and nobody's.

Nobody speaks. All six are here even though they are not together in the story:
this is a picture of the party, not a place in the world. Ember was in it until
Ash took her out, 23 December: her player left after one session.

**Each player should see their own character here, and say yes or change it.**
The players have approved how their characters look, provisionally (Ash, 23
December), and will say if they want something changed.
Ash has put the page up on that, 23 December. Anybody who wants something changed
or taken out only has to say so, and it goes.
Ask Winkel's player first. Nobody had drawn him before, so his hair and skin, and
the colours of his clothes, are guesses.

- The menu sits clear of the faces, and works on a phone held upright, where the
  picture crops to the city and whoever is nearest.
- It holds still for anybody who has asked for less motion.
- It draws in code like everything else. `engine.js` hands over the hour, the
  weather, the moon and whether the bridge is mended.
- `tools/build-pictures.mjs` makes one frame of it into `share.png`, the picture
  for when the link is shared. It shows the players' characters, so it is made
  again when one of them changes something.

### Playing together

Asked for by Ash, 23 December. Simple for the first pass: you see the other
players' characters walking about, and you can wave at them. Talking came the day after.

**Built.** You see everybody else who is playing, walking about on the same map,
with their name over them, and the status bar counts them. Walk up to one and
press Space, or press E anywhere near them, for the emotes: wave, bow, laugh,
dance, point, offer a sweet. It shows over your head for four seconds with a
small sound, and if it was meant for somebody, they are told, and turn round.

- **Talking.** Asked for by Ash, 24 December. Stand next to another player, press
  Space and choose "Say something", or press T. You type a line of up to eighty
  letters, and it shows in a bubble over your head, in a voice of your own.
  Everybody on the same map sees it, and "..." while you are typing. On a phone the box is at
  the top, clear of the keyboard.
- **Nothing you type is kept.** It is passed on for eight seconds, to players on the
  same map, and then it is gone. Nothing checks what it says, as with names. In its
  place, "Stop listening to them" hides one player's words until you close the page.
- **Chits.** Asked for by Ash, 26 December. Press N, or tap the number of players and
  choose "Send a chit to everybody". It is one line, and flies in on a slip of paper to
  everybody who is playing, on any map. If they are busy, it waits for up to ten minutes.
  You can send one every ten seconds. The vault's message chit is written to one mage;
  one to everybody is made up. A chit is passed on for fifteen seconds and not kept, and
  nobody can block them (Ash).
- **The map shows everybody else,** also from Ash, 26 December: a small figure at the
  place where they are, and a list beside it. Somebody who is at a place you haven't got
  on your map is only in the list. The number of players says where everybody is, too,
  for anybody with no map.
- **`here.js` is the one place that asks** who else is here. In the artifact, the
  page's own room answers. Anywhere else, `api/here.mjs` does: a small service
  that takes a position, gives back everybody else's, and forgets people twenty
  seconds after they stop asking. It has no accounts, no addresses and no history.
  (Saves are kept separately: see [Saves on the server](#saves-on-the-server).)
- `tools/serve.mjs` runs the same service, so two windows on a local copy can see
  each other.
- The party in the camp do not use emotes: their gestures are their players'.

Ash has tried it, 23 December: it works well.

On Vercel the service remembers with a small Redis, because two copies of a
function there do not share memory. Without one, the game is quietly for one.

**Decided by Ash, 23 December:** no filter on names. A character's name is typed by
its player, and what they type is what everybody sees.

**Things to do together.** There are three. Ash said yes to the first on 24
December: **the bean bag**, on the College quad. Ask Tibb or Orsa, or walk up to
somebody who is playing. One person can play with the two of them, and so can six.

- You press Space as the bag reaches your foot. A ring closes round your feet to
  show when. It gets quicker as the count goes up. A clean kick settles the bag,
  and one that you only just get is harder for whoever is next. Your Prowess die
  gives you a little more room.
- The record is Tibb and Orsa's twenty-one. It was forty-one until 24 December, and Ash
  found that a bit too long. Beating it gets you their old bean bag,
  and the College thinks better of you, once. Everybody who kicked in that run
  has beaten it.
- Nobody is in charge of the bag, and players hear from each other only about once
  a second, so it hangs in the air until the news arrives. If somebody leaves, it
  goes to the next person. How that works is at the top of `bag.js`, and
  `tools/check-bag.mjs` plays it with slow lines and people who walk off.
- The weather changes nothing, and it can be played at night.
- There is a second one in the town square, by the stalls, with Posy and Bess, who
  light the lamps. Ash said yes to it on 24 December, because the College is over
  the broken bridge, and new players could not get to it. The number to beat is the
  same, and the prize is a different bean bag. The two rings are separate.

The second is built too: **the mixed one**, in Fillibus's arena, for two to four.
Ask Fillibus for all four at once, or walk up to somebody who is waiting. If
nobody comes, Sir Jasper fights beside you.

- It is all four elementals in one body, and is a different one every round. The
  panel says what it is now and what it will be next. Everybody chooses at once,
  you can see what the others have chosen, and then the round happens.
- Each one needs something different. Fire attacks everybody if nobody harms it.
  One attack goes straight through water, so it takes two. Stone is hard, and
  cracks. Wind attacks two people, and goes round whoever is in front.
- Since 29 December it goes by the same rules as every other fight, with a handful of
  dice each: see [Side by side](#side-by-side).
- Somebody who is new to it wins about 80 times in a hundred with Sir Jasper, and 83 to 87
  in a group. Win or lose, everybody is healed afterwards.
  The first win is four silver and a singed rosette, and the College thinks better
  of you, once. After that it is fifty copper.
- Nobody is in charge of the fight. The dice come from one shared number, so
  everybody works out the same fight. If somebody leaves, or is not heard from for
  twenty seconds, the fight goes on without them, and there is less of it to beat.
  If somebody can't decide, the round goes by after forty-five. How that works is
  at the top of `step.js`.
- If two people start it at the same moment, everybody moves to the one with more
  people in it. Somebody who was too late for a fight isn't left waiting for the others.

The third is **the Feast Week table**, the long one on Bill's block, for one to
six. Sit down at it, or walk up to somebody who is sitting there.

- One plate goes round. On your turn you put something on it, and the taller it
  is, the harder that gets. Each food uses a different die. A neighbour adds
  something after you. You can also eat what is on top, which makes the plate
  lower and you a little better.
- At ten inches or more, you can send the plate to somebody who couldn't come. A
  plate of ten gets there about 86 times in a hundred, and one of twenty about 33,
  if you keep adding until then. If it falls over, the table laughs and starts again.
- It gets livelier as people sit down, as plates are sent, and when everybody
  raises a cup at once. Up to eight neighbours join in, they talk more, and the
  tune gains a whistle, hammers and a piano.
- There is no score, because nobody keeps accounts in Feast Week. The first plate
  you help to send makes the Five Families think better of you, once. A plate of
  twenty inches gets you somebody else's spoon.
- What you type at the table is seen by everybody on the map, as anywhere else.
- Nobody is in charge of the plate. If somebody leaves, or does nothing for thirty
  seconds, it is passed on. How that works is at the top of `table.js`, and
  `tools/check-table.mjs` plays it with slow lines.

It is made up, on top of what the vault says about
[Feast Week](../../Lore/Factions/The%20Five%20Families.md#feast-week).

**Setting out together.** Built, 24 December. Walk up to another player and choose
"Set out together". If they say yes, you share a clock, up to six of you.

- The clock is the furthest on of everybody's. Nobody's day goes backwards, so
  nothing that waits until tomorrow waits twice. A night's sleep, or a long walk,
  goes by for all of you. When you part, you keep the day you have.
- When somebody sets out on a long walk or a train, the others are asked if they
  want to go too. Nobody is moved without being asked. Going takes no more time,
  because the clock has moved already. You can also go to them later: press E, or
  tap the number of players.
- You can only go where you have been, or could walk to. A bridge that you have not
  mended is still down for you.
- Loading the page again does not part you, and neither does a phone going to sleep.
- The Moon is now the same for everybody on the same night, as the weather was.
- How it works is at the top of `company.js`, and `tools/check-company.mjs` plays it
  with slow lines.

**The piano.** Built, 24 December: the first job for two or more. Mrs Hallow has
bought a piano on the Red Line, and it has to get to the College's mess hall. The
flyer is on the board once the bridge is mended.

- One to four people carry it, over six stretches, on the real streets. Each stretch
  has three things that need doing, and everybody chooses one at the same time. You
  can see what the others have chosen. What nobody does goes wrong by itself, and two
  people at one thing have advantage.
- It always gets there. What is at stake is how many of its 88 keys still work: about
  49 if you are alone, 63 with a friend, and 72 with four, if you choose well. The pay is by the key.
- Barrow, a porter, helps until there are three of you, so one person can finish. If
  somebody leaves, the others go on.
- It stays in the mess hall, and anybody can play it, with the holes in the song where
  the keys are gone. You can go back and help somebody else with theirs.
- `haul.js` has the rules, and `step.js` keeps everybody together. The mixed one is
  played on `step.js` too, so the next thing to do together has less to build.

**Fighting side by side,** and **trading,** are built as well: see
[More to do together](#more-to-do-together). Two people who have not
set out together can still be on one map on different days. That is fine for waving.

### Saves on the server

Asked for by Ash, 26 December, so that players can carry on from another device or
another browser, and so that there is a [dashboard](#the-dashboard).

- **You still play from the copy in your browser.** `sync.js` sends it to `api/save.mjs`
  a few seconds after it changes, and at least every twenty seconds while you play. With
  no connection, the game goes on, and catches up later.
- **Your code** is three syllables, such as "baruda" (Ash's choice). It is on the Sheet.
  On another device, choose "I have a code", or open the link that the Sheet copies.
  Nobody is asked for an email or a name. "Get a new code" stops the old one, and signs
  the other devices out.
- A code that short could be guessed by a machine, so wrong ones are counted: twenty a
  day from one place, and three hundred a day from everywhere. After that, nobody can
  use a code on a new device until tomorrow (UTC). Devices that are signed in already
  are not affected.
- **Two devices at once:** the last one to save is the one that counts, and the other is
  told, once it has a hand free. If both have more than two minutes that the other has
  not, you choose. A cut scene seen on either one stays seen.
- **Older copies** are kept: one for every ten minutes of play (the newest sixty), the
  first of each day for ninety days, and any that lost out when somebody had to choose.
- The database is Neon's free plan, through Vercel. It has its own 6 hours of history, and no
  more, which is why the game keeps copies of its own. Redis is still only for who is
  about, so running out of one does not stop the other.
- `tools/check-sync.mjs` plays it with several devices and lines that drop. It needs
  `npm install` in this folder first, for a small Postgres to try it on.

**To help somebody,** open the database's SQL editor (Vercel, Storage, then Open in Neon):

```sql
-- the code for somebody who has lost it
SELECT p.code, h.save::json->>'name' AS name, h.updated FROM players p JOIN heroes h ON h.player = p.id AND h.hero = p.hero ORDER BY h.updated DESC;
-- the older copies of an adventurer
SELECT c.id, c.at, c.why, c.save::json->>'clock' AS clock, c.save::json->'quests' AS jobs FROM copies c JOIN players p ON p.id = c.player WHERE p.code = 'baruda' ORDER BY c.at DESC;
-- go back to one of them. Everybody's devices pick it up the next time they look
WITH c AS (SELECT * FROM copies WHERE id = 123), h AS (UPDATE heroes SET save = c.save, updated = now() FROM c WHERE heroes.player = c.player AND heroes.hero = c.hero)
UPDATE players SET rev = players.rev + 1, hero = c.hero, mark = 'putbackbyhand' FROM c WHERE players.id = c.player;
```

### The dashboard

<https://qt.aeldritch.com/dashboard>, for anybody who has the link. It asks search engines
to leave it out. It is read out of the saves, so it needs nothing of its own: time
played, jobs, places, money, cards, fights won and chits sent. Somebody who has played for less than a minute, and has no job, is left out. The numbers by themselves are at
`/api/stats`. Codes never go out. Time, fights and chits are counted from 26
December 2026, because nothing counted them before.

### The public page

**It is up:** <https://qt.aeldritch.com>, since 23 December, on Ash's word.
Anybody can play it. It is the Vercel project `questing-time`, and also answers at
<https://questing-time.vercel.app>.

- **To put up a new version:** `node Code/Game/tools/build-site.mjs <folder>
  https://qt.aeldritch.com`, and then `npx vercel deploy --prod` in that
  folder. The first time in a new folder, `npx vercel link` ties it to the project.
  The script copies only what the page loads, without `tools/` and the plans, and
  writes in what the artifact page adds by itself: doctype, character set, and the
  line that stops a phone showing the whole thing tiny.
- **The address** is a CNAME record for `qt` in Cloudflare, not proxied.
- **To see other players there**, it has a small Redis, `questing-time-players`,
  from Upstash on the free plan, made and connected through Vercel. See
  [Playing together](#playing-together).
- The title, the description, the picture for when the link is shared and the
  icon are written in by the same script. The description says that this is the
  world of the Questing Time campaign. The credits are under Sheet, then Help:
  John as Dungeon Master, and Ash.
- **As an app:** `app.webmanifest` lets a phone or computer install it, with
  `icon-app.png` for the icon and the whole screen to itself. "Install as an app" is
  on the front screen and under Help. Chrome and Edge only offer it when they are
  willing, so the button is hidden until then. An iPhone never offers, so there the button
  says where its Share menu has it, and the app starts with a save of its own. It is hidden once
  installed, and on the artifact page, which has no manifest. There is no service
  worker, so it still needs the internet, and a new version arrives the next time
  it is opened.
- Saves do not move over from the artifact page or a local copy, because a
  browser keeps them by address. For the same reason a game started at the
  vercel.app address is not there at the other one, so share only one of them.

Still to do:

1. John sees how he is named in the credits.
2. Each player sees their own character, their quotes and their pose on the
   landing screen. Their yes so far is provisional, and is for how they look.
3. A real phone, and Firefox. *Safari's engine, WebKit, was tried on 24 December:
   every map, the menus, a trade and two fights for two, with no errors and at full
   speed. That was by itself on a Mac, so nobody has listened to it yet.*

## What the game leaves alone

A player can brush against these and collect what the public would know. The
game never explains them:

- where the money goes. Each chapter has one sum that does not add up, and
  the notes in `world.js` say which
- who poisoned the tea, and who wanted Finnegan dead
- what the College is building
- the shiny mist over Hamlet
- the Moon and Yuhai

The Sharp Forest, the Lunderground, Winkel and the far coast wait until the
table has been there, or until John says otherwise.

## Build order

Each step can be played when it is done.

1. **The map and the sound.** *Built.* The map screen, pencil and ink, travel by
   the hour, a clock with nights, and the score. The road, Hamlet and the lake
   are on it.
2. **Ask about.** *Built*, for the fifteen people who are already in the game.
   Places on your map can be asked about, and so can people and things you have
   heard of. Some answers change when a job is done or a faction warms to you.
3. **The party's camp.** *Built.* The map, the characters, the logged quotes,
   and the drafted lines that the players asked to try. Their changes go in as
   they send them.
4. **The Red Line, first half.** *Built.* The game asks "draw it, or leave it
   off?" already. Bill's block, the Well and the corners, with
   "Open doors" and "The count".
5. **The Red Line, second half.** *Built.* The depot, the oldest street, the
   library and the manor, with the bridge job (three ways to get a car) and "The
   blank on the map" (four endings). Ellis's shop came later: it is on the
   square, on this side of the bricks.
6. **The College.** *Built.* The bridge can be crossed. The gate, the quad, the
   long hall, the reading room, Procurement, the tube room, the mess hall, the
   clinic, the labs and the arena. The jobs are "A visitor's chit" (three
   endings), "The pot", "The invisible dragon" (three endings) and "Bouts" (four
   fights, each with a rule of its own). Abjuration, Divination and the way on to
   the Castle are shut.
7. **Squishnestashire by rail.** *Built.* The Train Station, a stop at the end of the
   West Line and one on the North, the candy forest and Seaside, and riding in the
   empties. The jobs are "Hamlet wants its name back" (three endings), "Sour
   first, then sweet" (the game does not say who buys the mushrooms, because at
   the table that is open), "The other goose", and "A day at Seaside" (four
   endings).
8. **Under the City.** *Built.* Divination, the Tanners, the foot of the Castle's
   cliff, the dig, the upper tunnels and the sewer. The jobs are "Rope and
   lantern" (you draw the map, name four places on it, and choose one word for the
   College, or none) and "What the sewer took" (three endings). It is dark down
   there, except for your lamp or a Drau's eyes. The tunnels stop where John has
   not said what comes next, and nobody in the game says what that is. No tune
   plays, and in one place something can be heard from further down.

That is the last of the chapters. The landing screen, the one save and the
character creator are built too.

## What is left

**The order, from Ash, 23 December: no new chapters until the public page is
up.** Everything else is finished first, so that the players can start playing,
and the chapters are added while they do.

**Before the chapters:**

1. **[Playing together](#playing-together).** Built, and tried by Ash.
2. **Trickster.** Built. A lie is a Planned Action with advantage, for a Fey, in
   talk and in fights. Anybody can tell one.
3. **Small ideas for places that are built.** Done: Ellis's shop, at the bottom
   of the square, with a job, "They are lovely", and an instrument for each of the
   Five Families in the City's waltz.
4. **The party's own lines.** Drafts are in, for the players to try in the game.
   What they want changed comes back through Ash. See [The party](#the-party). A phrase for each of them in the camp's tune goes
   with this, if they like the idea.
5. **Other machines.** A real phone and Firefox. Safari's engine has been tried.
6. **[The public page](#the-public-page).** Up, at qt.aeldritch.com.

The public page is up, so what comes next is the [roadmap](#the-roadmap).

## The roadmap

*Asked for by Ash, 24 December.* What is built says so. The names of
jobs, and everything marked "made up", are drafts.

**A suggested order:**

1. **Safari, Firefox and a real phone.** Everything after this is easier to trust.
   *Safari's engine tried, 24 December. Firefox and a real phone are left.*
2. **The library after dark.** One chapter that opens Abjuration, has Penny in it,
   and teaches the first runes. *Built, 24 December.*
3. **Fewer ways out of the east side of the square** (Ash, 24 December). The road to
   the Train Station goes north, between the Battered Drum and the building to its
   right. The Red Line is south of the square, on a road between the two houses
   there. The Forest road is the only way out to the east. *Built, 24 December.*
4. **A squirrel of your own** (Ash, 24 December). If you get to the top of the squirrel
   tree, you can try to adopt one. It rides in your bag, a job or two has a use for
   it, and Lark has something to say about it. *Built, 24 December: it helps with the
   lost letters, the tube room, the whale, the taffy and the mushroom, and in fights.*
5. **Setting out together,** and the first job for two or more, the piano. *Both built, 24 December.*
6. **People at home:** the Dean and Dartha, Jeremy, Munge, Slo Mo and Ziggy, and
   Snarfa's bedside. *Built, 24 December.* The Dean is up the stairs from the clinic,
   once Dartha lets you in. Snarfa is behind the curtain, with Jimmy. Jeremy is in the
   reading room, and the other three are at the Don's.
7. **The rest of the magic,** then Ada's job, then fights and trading. *All built, 24 December.*
8. **The Sharp Forest,** once the table has been there. Further down the caves was going to wait as well.
   *Ash asked for it on 24 December, and it goes to the Heart:* see [chapter five](#chapter-five-the-heart).

People have saved games that matter now. A new chapter must open for somebody who
is halfway through, and `tools/check-saves.mjs` gets a save from before each one.
The party's places are brought up to date after each session, as now.

### From Sessions Two, Seven, Eight and Nine

These four, and the side session about Alistrassa's lenses, had a summary in the
Codex and almost nothing in the world. The player was not there, so what they can
find is **what a bystander saw, what was left behind, and what people say.**

| | From | What it could be | Size |
|---|---|---|---|
| **A** | [Two](../../Sessions/Session%20Two.md) | **Six hours owed.** *Canon:* one night at the depot, the moon did not move for six hours. *Made up:* the night shift wants paying for them, and the pay office says that the clock says otherwise. You find people who saw the moon stand still, and decide what goes on the timesheet. Nobody knows why it happened. ***Built:*** *see `hours` in world.js. It has three endings* | A job |
| **B** | [Two](../../Sessions/Session%20Two.md) | **The staircase of crates** is still standing in a warehouse. Nobody at the depot built it, and nobody will take it down. ***Built:*** *you can climb it, and what you see from the top helps with* ***A*** | A room |
| **C** | [Seven](../../Sessions/Session%20Seven.md) | **The man under the squirrel tree.** Three travellers saw a very large person carry a sleeping man away from it. Each tells it differently, and one of them has made it a love story. ***Built:*** *on the Hamlet road, at the Drum, and at the station* | Talk |
| **D** | [Seven](../../Sessions/Session%20Seven.md) | **Overdue.** Jeremy, the rude librarian, sends you after books that never came back. One is *Aspectual Harmonics*, and it left the City in somebody's pack. One book is behind a shelf, where only a squirrel would fit. ***Built:*** *see `overdue` in world.js. A broom handle works too, if you have no squirrel* | A job |
| **E** | [Seven](../../Sessions/Session%20Seven.md) | **The figures that change.** Ada Crane, below. ***Built:*** *see `figures` in world.js. It takes until the next day, and it matters how hard you pressed with the pen* | A job |
| **F** | [Eight](../../Sessions/Session%20Eight.md) | **The library after dark.** *Canon:* the lights went out in the Abjuration library, and there was a fight with salt, spores and squirrels. *Made up:* the salt is still across the doorway, and the mushroom has got into the floorboards. The porters have it down as "damp". You help Penny put the room right, one rune at a time. ***Built:*** *see `damp` in world.js* | A chapter |
| **G** | [Nine](../../Sessions/Session%20Nine.md) | **A department from nothing.** *Canon:* Alistrassa has six weeks to build one. *Made up:* she left a list, and you find a desk, a chair, and a sign for the door. Whether the Dean gives her a seal is the table's. ***Built:*** *see `depart` in world.js. The room off the Dean's study is open once he has signed for the desk* | A job |
| **H** | [Lenses](../../Sessions/Side%20Session%20-%20Alistrassa's%20Lenses.md) | **Fifty-one lenses.** Students still talk about the party where the sun god etched them. The rejects are in a drawer, and looking through one is a small puzzle. ***Built:*** *the rig and the drawer are in Alistrassa's room, from* ***G***. *`lens.js` has the puzzle* | A room |

**What stays out,** because the table has not finished with it, or it is private:
the glowing sand; the pouch and the crate it was in; who came for Alistrassa in the
library, and who sent him; the numbered rooms, the stair and the hall under the
College, and the man in the chair; Yuhai, the locket, and what is wrong between him
and the Moon; where Seamus went; anything Ember did, because she has left the
campaign; and the sleeping potions, which the party has not settled.

### The people at the middle of it

A canon person is met **where the log last left them, doing what they were doing.**
Nothing the player does moves them, changes what they know, or settles what the
table has open. They come into a job as somebody you help or somebody you ask.

| Who | Last seen | How you could meet them | Needs |
|---|---|---|---|
| **Penny** | Abjuration, tired, midterms | She teaches the first runes, in **F** | Nothing |
| **Dean Alistair**, and **Dartha** | Up the Restoration spire | You get past Dartha, who is very direct. He is kind, blunt about death, and good to talk to. He signs what you need for **G**, or explains why not | Nothing |
| **Jeremy** | The College library | He gives you **D**, and is rude about it | Nothing |
| **Munge** | Gone to the Don, since Session Four | At the Don's house, being careful with the furniture. He would like somebody to show him how a blunderbuss works, or better, to take it away | Nothing |
| **Slo Mo** and **Ziggy** | The Don's house | One will not hurry, and the other cannot wait. They are the way in to the Don for somebody the Families do not know yet | Nothing |
| **Snarfa** | Incapacitated, in the Restoration clinic | You can sit with him. He is asleep, and the smoke over the bed still makes runes. Jimmy from his band is there with a guitar, not playing it. When the table wakes him, he wakes here | Nothing, asleep. The table, awake |
| **Ada Crane** | At the College, in Session Seven | In the reading room, in a very bad disguise. In **E** you copy out a page of her figures, and check it the next day. It has changed. You can prove that it changes, and never why. ***Built*** | Nothing |
| **Ra** | An aspect of him, at the College | On the beach at Seaside, by the water, with a drink. He has many aspects, so one more moves nobody. He is good company, and will not discuss the Moon. ***Built:*** *he would like an ice* | Nothing |
| **The Red Lady** | A slate-grey meadow, in visions | A mushroom from the candy forest, if you want it, puts you in the meadow for one short talk. She could be a patron, in the magic below. ***Built:*** *the pale mushrooms are at the south-east end of the forest* | Nothing |
| **Tommy Two Cheeks** | With the party, since Session One | Nobody has said where he went, so the game may put him somewhere. ***Built:*** *by the lane at the last farm, writing notes instead of talking. The Don is waiting for his letter* | Nothing |

**Not to be met:** Seamus, who is missing, and is only wanted by people who mean him
harm. Thornbush, who was not in his room. Bartholomew, who is on another plane; his
mug is at the depot. Hailey, who is gone. The Moon and Yuhai, who are Bob's story;
the Moon can still be seen, and will touch magic. Gaia, because nothing has been
said about her at the table.

### Magic

Now, magic in the game is something that other people do. The vault has
[a whole system](../../Lore/Magic%20System.md), and
[rules for casting](../../Mechanics/Questing%20Time!%20Mechanics.md#casting). This is
how a player could learn it.

**There are three ways to do magic, and you learn from somebody who does it.**

| Way | You | Teacher | You roll | They resist with |
|---|---|---|---|---|
| **Derived** | understand it | Penny, with runes | Intelligence | Wisdom |
| **Innate** | overwhelm it | Jeff, in Evocation, with fire | Prowess | Constitution |
| **Gifted** | ask for it | A patron, once somebody has one to offer | Charisma | Instinct |

You choose one. By the rules, casting is an ability that you are given and not
something a race has, so anybody can choose any. Two people casting the same
spell should look and sound different.

***Built, 24 December,*** *points 1 to 4 below. `magic.js` has the rules, and `magic` in
world.js has the words. Two things changed on the way. By the table's rules a small
spell costs nothing, so it is a clause that costs a slot. And each school teaches its
own spell, so learning all six is a walk round the College.*

1. **Runes first.** *Canon:* the magic is in the ink, and somebody who copies a rune
   exactly is doing magic. What takes years is the flick. So you draw it: trace the
   shape with a finger, a mouse or the arrow keys, and how well you draw it is a
   bonus to the roll. Anybody who can't or doesn't want to draw can roll without.
2. **Six small spells, one from each school,** that are useful outside a fight: a ward
   on a door, fetching something from across a room, seeing what matters in a
   place, mending, a spark, and turning one small thing into another.
3. **Elaborations.** A clause added to a rune changes who it touches, when, or where.
   Three or four clauses across six spells is a lot to play with, from very little.
4. **The Moon.** The game already rolls her sign and phase each night, and they do
   nothing. By the rules each sign favours two schools, and makes the opposite one
   harder.
5. **Big spells take more than one person.** *Canon:* a serious working is
   countersigned by other wizards. So a greater rune needs a second player, or one
   of your teachers, to draw part of it with you. ***Built, 24 December.*** *Penny
   wants to write a greater light rune, on the smooth stone in the quad. Two people
   draw half of each stroke, at the same time, and she does it with you if nobody
   else comes. It lights up the quad until morning.*

Old jobs gain a way through with magic, but none may come to need it. A spell costs
a slot, and slots come back with sleep, as in the rules. Nobody in the game explains
karma, the sand, or how to become a god.

### More to do together

*Ash wants all four of these, 24 December.*

1. **Setting out together, with one clock.** You ask somebody beside you to set out
   with you. While you are together you share a day, an hour and the weather, and
   travelling takes both of you. When you part, each keeps their own day. *One clock
   for everybody in the world* would be simpler to explain, but nights would pass
   while you were away, and a job that waits until tomorrow would not wait for you. So
   it is **a clock for each group**, decided by Ash on 24 December.
2. **Jobs for two or more.** Everybody in the group has the same job, and each does
   a part of it. The first is made for it, instead of an old one stretched: a big
   rune that takes two, or a piano that has to go from the Red Line to the College
   by way of the bridge. If somebody leaves, one person can still finish. *The piano is
   built.*
3. **Fighting side by side,** anywhere there is a fight. `arena.js` already runs one
   for two to four people with nobody in charge, so it grows to take other enemies.
   ***Built, 24 December,*** *for the toadstools, the pirates, the goose and the taffy.
   Since 29 December they go by the new rules: see [Side by side](#side-by-side).*
4. **Trading.** You offer, they offer, and both say yes. Things for a job, and
   keepsakes, can't be traded. The service keeps nothing, so it can't stop somebody
   who sets out to cheat. The game is among friends, and there is nothing to win.
   ***Built, 24 December.*** *Stand next to somebody and choose Trade. If one of you drops
   out halfway, nothing is lost. There was hardly anything worth swapping, so the General
   Store now sells packets of sweets with a picture card in each. There are twelve to
   collect, and the three that are hard for you to find are easy for somebody else.*

## The main story

*Asked for by Ash, 27 December. All of it is built, and it's been in the public game since 28 December, on Ash's word. John can
strike any of it. What was made up for it is in [NOTES.md](NOTES.md#the-main-story).*

**What was wrong.** There were 27 jobs upstairs and none of them was the main one. Thirteen end in "go and tell them". The log
said where to walk and never what you were trying to find out. Four end with nobody knowing anything. Nearly all of them pay in
copper, and the shop sells four things. And of 623 answers to "Ask about...", 538 never change, teach you anything or put
anything on your map.

### The question

**What was here before the City, and who took it off the map?**

*Canon, and all of it public:* there was Munchkinland before there was a City. The Millbanks brokered the Ceding, and a third of it went. The
Brightwater was renamed the Squish. Hamlet was a township until it was dissolved. The railway keeps villages apart. The official map has
three words where the Red Line should be: "of no interest". Feast Week is older than the Families.

*Made up:* that these are one story. Whoever draws the map decides who's there. Leaving somebody off can wipe them out, and it can also
hide them from the people who'd come and dig them up, so the end is a real choice.

| | Chapter | Where | What you want to know | What you find | You come away with |
|---|---|---|---|---|---|
| 1 | **The road down** | The square, the tunnels, the sewer | Did anybody but the Munchkins ever call it Munchkinland? | Yes. It's on a signpost for visitors from below, and round the hem of Osk's own tablecloth | Reading the old letters. The name on your map. A way through the gate. Something off Halfway's shelf |
| 2 | **No record of any such place** | The College | Who told Osk there was no such place? | A chit on a hook. Enid Pettifer hung it up ninety years ago, and the tubes have answered his letters by themselves ever since. She was told to leave page thirty-one blank, so she wrote every name on it with no ink. You kill the chit by showing it that there is a record, and then you answer Osk yourself | A standing chit: once a day, a desk in the College gives you something, and each desk gives something different |
| 3 | **We had a seal** | Hamlet, and two villages on the railway | Was it only Munchkinland? | No. The seal has three houses on it. Hamlet, Miller Fold and Tallythorpe were one town. The other two names are inside a bell and under thirty years of paint, and each village has a choice about its name | Free rides on the vegetable lines. Hamlet uses its seal, or hides it |
| 4 | **The gentleman from Millbank** | The manor, the Don's, the College | What did the Millbanks sign, and what did they get for it? | They asked for one line: let the old names be on every map of this place. So the College never made a map of it. To get in, you tell Mrs Millbank what people say about her family, wrong, and she can't bear not to put it right. Or Winnie steals the key | Mrs Millbank's card (Charisma), or a hatpin (Prowess) |
| 5 | **Complete and correct** | The square | Should the old names go back? | You ask at least three of the seven people it would happen to, and they don't agree | One of three endings, and Osk's pen (Wisdom) |

You need chapter one for the rest. Two, three and four can be done in any order. *A visitor's chit*, *The figures that change*, *Hamlet wants to be a town again* and *The blank
on the map* stay as side jobs, and each of them makes a chapter easier or adds something to it. None of them is needed.

**The endings.** You can have the map stamped, and every old name comes back on every map, and now everybody knows where to find them. You can put it away in
Osk's drawer. Or you can print it the way Enid did, with no ink, so that it looks blank unless somebody's told you to rub a pencil over it. There's a
supper on the river bank after all three, and who comes and what they bring depends on what you've done. Afterwards the signs, the names of
places and what people say to you are different.

**What the story leaves alone.** Who made the caves, Old Squishnesta, the money that comes up short, who poisoned the tea, and who
was paying for the pills. Nobody in it says that anybody at the table did any of this. The clerk and the gentleman are made up.

### What every job has to do

1. **It asks something you'd like to know.** The Jobs page says what that is, then what you've found, then where to go. Every job upstairs has this now.
2. **You can't miss the thing you need.** A roll gets you more. A bad roll gets you something else: fail to look over the signpost, and you tread on a slice of toast.
3. **You work it out, and you say so.** In chapter one you show Halfway how you know. In *Rope and lantern* you give one reason, and a poor one comes back stamped NOT PROVEN.
4. **Somebody is different afterwards, where you can see it.** Osk's chair moves.
5. **It pays in something other than copper:** something to use, something you can now do, something you didn't know, or somebody who wasn't there before.
6. **You can stumble on any of it first.** The flat stone in the Blue Room was only a stone. Now it has crumbs on it.

**Nobody says anything just to fill the box.** A line has to give you something you can use, show what that person wants, change with what you've done,
or be a joke that only they could make. There were 729 answers to "Ask about...", counting the Heart, and now there are 619. The ones that went only repeated what somebody
else had said. More than a hundred new lines are people noticing what you've done, and each is said once.

"Ask about..." also puts whatever has to do with your jobs first.

### The other jobs

| Job | What was wrong | What's different |
|---|---|---|
| **Rope and lantern** | You didn't know what MADE or GREW would do until the end | You're told at the start. You give one reason, and a poor one comes back NOT PROVEN |
| **Small square letters** *(new)* | | Three signs with older signs under them, a tin that's been waiting for years, and a second pick from the shelf |
| **The count** | A wrong accusation bounced off | You can get somebody sacked who didn't do it, and then put it right. Ruby's pencil (Intelligence). It still doesn't say where the money goes |
| **Open doors** | Five deliveries | Each door tells you something about another one. Afterwards, anybody you fed gives you supper, once a day, and that mends you |
| **The pot** | Clearing Alby couldn't fail | You give a reason, and a weak one leaves him under a cloud until you come back with a better one. Then he passes on what he hears over the sink, which is where the jobs are |
| **Sour first, then sweet** | Nobody ever learns who paid, and that stays | You can spoil the patch for good. Pim's button (Instinct) |
| **Six hours owed** | Collecting three signatures | Blink says no, for a good reason, and you can take no for an answer. Ottar's cap (Constitution), and free rides at night |
| **The invisible dragon** | It ended with the crate still shut | You can open it. It's a dragon, perhaps, and it gives light |
| **Overdue** | Four errands | A library card. One book at a time, and each adds 1 to one of your stats |
| **A department from nothing** | The chair didn't matter | You get to use the desk. The chair you chose decides what it does for you each day |
| **Nothing to report** | Reading the letter cost nothing | If you read it, the Don asks. You can own up, or lie to him |
| **A god wants an ice** | | Two fine days, and a stick, slightly singed |
| **The floor has not recovered** | You picked a stat and it was done | One toadstool can stay. A free bench in Hamlet, for good |
| **A visitor's chit**, **The figures that change**, **Hamlet wants to be a town again**, **The blank on the map**, **Fifteen feet of nothing**, **What the sewer took**, **They are lovely**, **The library after dark**, **Six small spells**, **Bouts**, both geese, **A day at Seaside**, and the two jobs for two people | | They play as they did. They have notes on the Jobs page, and people mention them afterwards |

**Not built:** each teacher in *Six small spells* asking to see you use one, and a title from *Bouts* that people call you by. Neither is needed. Say if you miss them.

**Things in your bag that add 1:** there's one to keep for each stat, and you can have five of the six, because Mrs Millbank's card and the hatpin are two ways
through the same chapter. A library book adds another 1 for as long as it's out.

## A handful of dice

A new sort of fight, from Ash and John, 26 December. Since 29 December it's how you fight anything in the game, on your own or
[with other people](#side-by-side). **`/dice.html` lets you try any of them,** with whatever you'd like to bring, and with up to three friends that the
computer plays. It doesn't touch your save. `hand.js` has the rules, `hand` on an enemy in `world.js` or `heart.js` has its words, and `handful` in `engine.js` shows it.

**What was wrong.** At a table, somebody makes the most of every roll. In the game, you picked your biggest die and rolled it
until you won or lost, and then did it again. Your race decided most of it: in the old fights, a Seelie Fey who only ever
attacks wins 96 in 100, and a Drau 21. John wanted the feeling of a d12 next to a d6, and of a broadsword adding a die.

| Rule | From |
|---|---|
| Your six stats are six dice in your hand. You can add a second to any roll | The table: *Dice pools*, in Provisional |
| A weapon adds a die of its own | The table: *Items and Equipment* |
| A die that you've rolled is **tired**, and is a d4 until you catch your breath. That takes your turn, and doesn't defend you | The game's |
| There are three ways at anything: Prowess against Constitution, Intelligence against Wisdom, Charisma against Instinct | The table: *Stats* |
| You can see what it's about to do, and with which dice. Where you stand changes it | The game's |
| Tokens add 1 each, after the roll. In the old fights you earned them and couldn't spend them | The table: *Determination Tokens* |
| **Hubrisy:** roll twice, not knowing if the better or the worse one counts. It resists with a d20. Win, and it counts double. Lose, and you lose a level of Health and tire your whole hand | The rolling is the table's. The bet is the game's (Ash) |
| One roll can't take more than 2 off anybody: not off you, and not off them, who have 5 or 6. Hubrisy can take 4 | The game's, so that one lucky roll doesn't end it. At the table there's no limit |
| Any idea under *Try something* that works takes 1 off it too | The game's, so that setting something up isn't a turn spent on nothing |
| Zones, *Try something*, exploding dice, clicks | As they were |

**How it plays,** by `tools/sim-hand.mjs`, against the goose:

| Somebody who | Wins | Rounds | Over in two rounds |
|---|---|---|---|
| Always rolls their two biggest dice | 71% | 4.8 | Never |
| Is new to it, and tries whatever has a big number on it | 74% | 6.2 | Never |
| Bets on Hubrisy whenever they can | 63% | 3.6 | 29% |
| Thinks about every turn | 98% | 5.2 | Never |

That's as of 29 December, when Ash found that the goose often went down in one roll. It did: 19 times in 100 for the first of those, and 66 for
the third. Hubrisy counted triple then, and there was no limit on what a roll could take off the goose. With a limit, the fight was longer and so
harder, so the goose's second die is smaller now (d4 for a peck, and d8 for a charge or a honk), and it loses track of you a bit more often.

**All ten.** Each of them has one habit that's all its own, and learning it is how you beat it. It tells you what that is the first time that it
matters. The wins and the rounds are for somebody who's new to it, with a walking stick.

| | Its habit | So | Wins | Rounds | The first time you lose |
|---|---|---|---|---|---|
| **The goose** | It charges from across the field, and has no room to if you're close | Get in close | 75% | 6.2 | It decides you're its egg, so you can get it home by being one |
| **The toadstools** | In among them, you have disadvantage with Prowess. When 2 are left, their dice drop | Bring a lantern, or lead with something else | 82% | 6.0 | One of them goes home in your hair, and can talk to the rest |
| **The pirates** | More pirates hit harder. For every 2 you take off them, one falls off | Get the numbers down early | 78% | 6.4 | They give you a neckerchief, and next time you can pass for one of them |
| **The taffy** | Each hit makes it easier to hurt. If it hurts you, you're stuck for a turn | Hit it hard, and keep something back to defend with | 77% | 5.7 | There's so much of it on you that you can walk right in |
| **The hot one** | It grows on any round that you don't harm it | Don't stop | 80% | 5.6 | It hasn't got its colour back |
| **The wet one** | From another zone, everything goes straight through it | Get in close, and stay there | 84% | 5.9 | Some of it's still in the bucket |
| **The heavy one** | It cracks each time, and it's slow, so it can't cross a zone and hit you in one turn | Keep chipping, and keep moving | 79% | 6.8 | A bit of it came off |
| **The windy one** | You can't tell what it'll do, and it blows you out of its zone | Watch its sleeves, and then you can | 76% | 6.0 | It's short of breath |
| **The last wave** | A small one, a bigger one, and then the big one, always in that order | Be somewhere else for the third | 75% | 6.2 | You come round with an earring, and you can give it back |
| **The crab** | When it hurts you, it gets some of its strength back | Defend well | 74% | 7.0 | You find out where its pantry is, and can bring it something from there |

None of the ten is ever over in two rounds, except by Hubrisy, which does it in about 3 fights out of 10, and by a Bruiser, about once in a hundred. Your race and your calling matter much less than they did.
Somebody new to it wins between 69% and 90% of the time, whichever they are and whoever they're fighting. By the old rules, that was between 46% and 92%.

**What you do for a living** gives you one move, since 30 December. You're told about it the first time that it's any use:

| | |
|---|---|
| Wizard | If you've seen this one before, you can stop it with Intelligence. If you do, they lose 1 |
| Sorcerer | Your first breath doesn't take your turn |
| Druid | Once they're half beaten, you can ask them to stop, once. It's a Charisma roll, against 9 at half and 3 near the end. With friends it's 3 more |
| Bruiser | Once you're hurt, you can stand there, once. One level at most, no dice tired, and they lose 1 |
| Tinker | You can try one idea a second time. It's 2 harder |
| Rogue | You never need to roll to get away. The first time you do it when they're after you, they lose a turn looking for you |

**What you've brought with you** is on the cards that you already have. If a card can do two things, the second is just above it. If you know any of the six
spells, there's a *Magic* button too, and it swaps your cards for your spells.

| You have | What it does |
|---|---|
| A walking stick | Adds a d4 to Prowess, right beside them |
| *Spark* | From any zone, on whichever stat your sort of magic uses, and adds a d6. Twice in a fight. Water lets it straight through, like everything else |
| *Ward* | Works once. You have advantage whenever they attack you. If you'd already drawn one on yourself, you start with it. If you only know the rune, and not the spell, it's an idea on Intelligence |
| *Fetch* | Works once. A wardrobe takes their next attack. The die you cast it with stays tired until then |
| *Notice* | Works once. Your attacks have advantage for the rest of the fight |
| *Mend* | Works once. One level of Health, and all of your dice are ready |
| *Turn* | Works once. The move that's coming is only a d4, now and every time |
| A squirrel | An idea, on Charisma, that works once. They lose a turn, and your next attack has advantage |
| A lantern | The toadstools don't crowd you |
| Giggle Juice, if you're a Munchkin | Your Prowess is a size bigger, for one fight |

**What you see** (Ash, 27 December: there was far too much on the screen). The picture is the whole screen, and there's nothing round it. What you
need to know is beside whoever it's about. This is what it takes from other games:

| From | What |
|---|---|
| *Slay the Spire* | What it's going to do, and the dice it'll do it with, is over its head. Your dice are a hand of cards along the bottom, and they go away when there's something to watch |
| *Octopath Traveler* | What it's bad at is under its feet. When you pick a card, the number that you'd be up against lights up |
| *Dragon Quest* | One line of words at a time. It's at the top, and it's never a log |
| *Final Fantasy VI* | The two of you are as large as there's room for, and stand well apart |

A card has a stat, its die, and what it does. Pick one, and the die goes up over your head, and every other card says what it'd add. A card
that can do something else says so above it ("or Scatter squash"). Your weapon's die is on the Prowess card, small and made of steel. It's dull until you're
close enough to use it, and then it goes up with the other one (Ash, 29 December: there was no telling that you had a weapon). Anything that only works once has a match by it, and a burnt match once
you've tried it. How something works is said once, the first time, in smaller words under the line at the top. The names of the stats are in full
wherever they fit, and "Con" and "Int" on a phone that's small or on its side.

Before adding anything to this screen, take something off it.

**You see it happen** (Ash, 27 December). Dice fly from the card and rattle over your head until they land. Everything you can do is acted out
in the picture (`action.js`), and the numbers only change when the blow falls. You can tell what it's up to by looking at it: it scrapes at the
grass before a charge, swells up before a honk, and turns its back when it's lost track of you. Roll Till You Sum
moves in the same way. Somebody whose device asks for less movement gets none of it, and
misses nothing: it's all in the words as well.

**Losing changes something,** for all ten of them: see the last column of the table. If the fight was in the way of a job, there's another way to do it from then on.
It's a check and not a fight, and it isn't there until you've lost. Fillibus's four are only for fun, so with them it's just what comes next. Whatever you're fighting also
starts the next fight still feeling up to half of what you did to it, once.

**Failing a check costs a level of Health,** everywhere in the game. It never takes the last one, and every check says how it hurt.
Spells, haggling, and looking something over are as they were.

**Roll Till You Sum,** the piano, the greater rune and the Feast Week table still have the old panel (Ash, 27 December): it's one height, so the picture over
it keeps still. What's happened reads from the top down, with the newest line at the bottom. Whatever you can do is on one row, or on two or three
where the screen is small. The corner of the picture has only your Health, your tokens and the menu in it, so that you can see who you're fighting. Each stat has a picture (`icon` in `art.js`), which `signed` in `engine.js` puts wherever its name comes up. There's no
button for going on: it waits for as long as the line takes to read, and a tap or Space is quicker.

**How long a fight is** (Ash, 27 December: about five rounds is plenty). Between four and a half and seven, for all ten.
With friends it's between six and eight, because there's more of it to beat.

**The old way** is still there at `/dice.html?rules=old`, to compare. `solo`, on an enemy in `world.js`, and `tools/sim-fights.mjs` are only for that. When nobody
needs it, they can go, along with the second half of `battle` in `engine.js`.

**How the moves and the spells play:** somebody new to it wins 78% of the time with none of them, and between 77% and 86% with a calling. A single spell adds up to 2 to that,
and more in a hard fight, for somebody who thinks about it. Why each of them does what it does is in [DESIGN.md](DESIGN.md#magic-abilities-and-things-in-a-fight).

**Next:** a Bag button, for using a thing you're carrying. Some of what's in the bag has nothing to do in a fight yet.

### Side by side

Two to four of you, against the goose, the toadstools, the pirates, the taffy or the mixed one. Asked for by Ash, and built, 29 December. Each of you
has your own six dice, and everything above still goes, habits and all. `arena.js` has what's different:

| Rule | From |
|---|---|
| You all choose at the same time, and then it all happens at once | As it was |
| You're beside it, or you're further off. That's two places instead of three zones | The game's. With four of you, three zones was a lot to look at |
| It says who it's going for, and their names turn red. If you fall back and somebody else is beside it, it leaves you alone, unless it can reach you | The game's |
| When it attacks, you can put one of your cards in the way, for yourself or for somebody else. That die is tired afterwards | The table: *Units*, which add their dice together |
| An idea works once for all of you, and helps all of you. If two of you have the same one, you do it together and add up your dice | The table: *Units* |
| Tokens are for your own roll, and never for anybody else's | The table: *Determination Tokens* |
| If you go down, you can shout, and somebody can help you up. You've only lost when nobody's standing | The table's Incapacitated. The shouting is the game's |
| It can't lose two turns running | The game's. Four people with an idea each could stop it from ever having one |
| Your calling's move and your spells are yours. A wardrobe goes in front of whoever's worst off if it isn't after you, and Mend goes to whoever's worst off, even if they're on the floor | The game's |
| If it loses a rogue, it doesn't go for anybody else instead. A sorcerer's free breath goes with whatever else they're doing | The game's |
| There's more of it for more of you, it goes for more of you at once, and it has one more die | The game's |

**How it plays,** by `tools/check-arena.mjs`. The wins and the rounds are for people who are new to it, with a walking stick each:

| | Two | Three | Four |
|---|---|---|---|
| **The goose** | 88%, 6.8 rounds | 88%, 7.0 | 85%, 7.6 |
| **The toadstools** | 80%, 6.3 | 85%, 6.8 | 76%, 7.2 |
| **The pirates** | 83%, 6.2 | 87%, 6.9 | 89%, 7.1 |
| **The taffy** | 77%, 6.2 | 88%, 6.6 | 83%, 6.8 |
| **The mixed one** | 87%, 6.6 | 83%, 7.2 | 87%, 7.9 |

People who think about every turn nearly always win, except against the toadstools, where they win about 84 times in a hundred.
Four people with a calling and five spells each win about 90 times in a hundred when they're new to it, in seven rounds, and people who think get it done in four or five.

**The mixed one** is something else every round, and says what it'll be next. Water has to be attacked by two of you at once, from close up. Stone is hard, and too
slow to attack, and it cracks. Fire goes for everybody if nobody hurts it. Wind goes for two of you, wherever you are, and blows you back. If you come by
yourself, Sir Jasper fights beside you, and he does what the others would have done.

**What you see** is the same screen, with a name and a life bar under each of you. When somebody has chosen, what they'll roll is over their head. You can walk
out from the menu, or while you're waiting, and the others carry on. Nobody has to be asked for anything: whatever you do for somebody else, you do with your own cards.

## Decisions

**Decided by Ash, 23 December:** the map is the spine, and the Red Line comes
first.

**Decided by Ash, 24 December, for the [roadmap](#the-roadmap):** all of **A** to
**H**, starting with **F**, and a shared clock for each group. John and all the
players have given the game full creative freedom, passed on by Ash the same day.
So Ada, Tommy, Ra at Seaside, the Red Lady, patrons for players, and the party's
part in **C**, **D** and **G** can all go ahead. "What stays out" still stays out.

**Decided by Ash, 27 December:** the game gets [a main story](#the-main-story), side jobs that pay in something other than copper, and no talk that's only there
to fill the box. All five chapters go in.

**For the players**

1. Are you happy for your character to be in the game, in the place the last
   session left them?
   *Yes, from all of them, through Ash, 23 December. They are drawn as
   themselves, from their sheets.*
2. Will you write or approve their lines?

**For John.** *Answered through Ash, 23 December: the game has complete creative
freedom, and yes, it can snow.* What was asked, for the record:

1. May the game use the people under "Ask first"? The Red Line chapter needs
   Bill, and its ending needs the Don and Winnie. The College needs Fillibus.
2. Can there be another Feast Week now?
3. Can a cargo car be floated into a gap as a bridge?
4. Are the four endings of the map job acceptable in the campaign's world, or
   should they stay inside the game?
5. Is it all right for a stranger to walk into the party's camp and talk to
   them? Nothing said there would count at the table.
6. The rulings the fights already need. They are listed in
   [NOTES.md](NOTES.md).

## Cut scenes

Ash's request of 26 December 2026: a short scene in each key place, from what was played
there, the first time that a character walks in. The players have agreed to have what they
said tightened for these, the old Heart party's players too. How to write one is in the
[README](README.md#cut-scenes). After the sample, Ash asked for a screen before each that says
what was going on and how long ago, let them run past thirty seconds where that plays better,
and had the recordings of the sessions to write the lines from.

Ash's request of the same day: something for a new player, who may know nothing about the campaign. That's
**The morning train**. You come in on a car full of turnips, and Mab Rudge, who rides with them, tells you what the City is, who
runs it, and what the party did last week. Then a flyer for Bill's job blows into your face, so there's something to do. Mab is made up,
and is at the station afterwards, picking up turnips. It never says where you've come from.

| Place | Session | What it shows | |
|---|---|---|---|
| Before you begin | | The morning train | Built |
| Hamlet Tavern | 0 | The envelope, and the mushroom through the floor | Built |
| The Tavern | 0 | The night's drinking, and Bob's god standing up out of the ash | Built |
| The UKaves | 0 | Iter leading Bob up out of the dark | Built |
| The Don's house | 1 | Truth serum, and the thud at the back door | Built |
| The Depot | 2 and 3 | The man in the car, the train, and Alistrassa going up | Built |
| Abjuration | 4 | Finnegan becomes Seamus, and then can't say anything | Built |
| The Quad | 5 | Snarfa's party, and Bob in Ra's beam | Built |
| The broken bridge | 6 | The chase, and the stone that gave way | Built |
| The squirrel tree | 7 | Finding Bob | Built |
| Abjuration library | 8 | The lights go out. Nobody's face is seen | Built |
| Behind the curtain | 10 | Hailey, the Moon, and Snarfa | Built |
| The mess hall | 11 | Pudge's tea. Nobody is seen near it before him | Built |
| The goose lake | 11 | "I cast Gun." | Built |
| Divesse | The Heart, 1 | The stranger in the Broken Drum, and the dry aqueduct | Built |
| Brown Hollow | The Heart, 4 | The lute, the key, and the end of Sergeant Borealis's roof | Built |
| The Mining Outpost | The Heart, 7 | Aspic's paperwork | Built |
| Grip Station | The Heart, 9 | The safe, the lamp, and what was tied to it | Built |
| Stepwell | The Heart, 11 | Aspic wins the Queen's game | Built |
| The black sands | The Heart, 13 | The old party coming back to the shut gate, not the first time they saw it | Built |
| The Temple of the Moon Beneath | The Heart, 13 | Yuu Hai and the pillar. It cuts to white before it shows what was left | Built |
