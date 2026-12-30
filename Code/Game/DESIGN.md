# Design

What the game is trying to be, and how to decide things for it. Read this first.

**How settled each part is.** *Decided* means that it has a name and a date, or that it's
already in the game. *Proposed* means that it's waiting for Ash, and for John too if it
touches the rules or the world. If the game and this page disagree, one of them is wrong:
put it right, or ask.

| For | Read |
|---|---|
| What the game is for, and how to decide things | This page |
| What's planned, and what's built | [EXPANSION.md](EXPANSION.md) |
| How the words should sound | [WRITING.md](WRITING.md) |
| What was made up, and the rulings the game had to make | [NOTES.md](NOTES.md) |
| How the code fits together | [README.md](README.md) |

## The idea

John's [primer](../../Lore/Questing%20Time!%20A%20Primer.md) says the campaign is about "a
handful of strangers who took a dull job and found out what it was for". In the game, you're
the next stranger.

**You take a dull job, you find out what it was for, and somebody's life is different
because you did it.** The party has just left the City. The people they met are still there,
with leaks and debts and geese, and you're who turns up.

Under the small jobs there's one big question, and it's what
[the main story](EXPANSION.md#the-main-story) is about: **who gets left off the map, and who
decided that?**

The game makes three promises.

1. **This is John's world.** Somebody from the table recognises it at once. Somebody who's
   never heard of the table wishes they had a seat there.
2. **What you did made a difference, and you can go and look at it.** The bridge is mended,
   Osk's chair has moved, and people bring it up.
3. **You're somebody in particular.** Who you are changes what you can do and how people
   treat you. *The game doesn't keep this one yet.* See [Who you are](#who-you-are).

**Who it's for.** The people at the table first, and then their friends, who may never have
played a role-playing game. It's played in a browser, often on a phone, often for ten
minutes. Nobody has to install anything, read anything first, or bring a friend.

**What it looks and plays like.** A Japanese role-playing game from about 1994: seen from
above, in big pixels, and in turns.

## The axioms

Each one has settled an argument already, or should have.

### The world

1. **The table comes first.** The vault is right and the game is wrong. Nothing in the game
   moves a canon person, changes what they know or own, or says what the table hasn't said
   yet. After each session the game catches up. *(In the game)*
2. **Read John's rule before inventing one.** He has usually written it already. If the game
   has to do something different, say so in [NOTES.md](NOTES.md), with the reason. *(Ash, 28 December)*
3. **Open mysteries stay open.** You can brush against them, and nobody explains them. The
   people who are solving them play this game too. *(In the game)*
4. **A character belongs to their player.** The party say what the logs say they said, and
   what their players have passed. Nothing you do changes them. *(Ash, 23 December)*
5. **Own up to what's made up.** Everything in `world.js` says whether it's the table's or
   ours, so John can keep it, rewrite it or strike it. *(In the game)*

### Jobs and people

6. **A job asks something you'd like to know.** If the only question is "where do I walk
   next?", it isn't finished. *(Ash, 27 December)*
7. **Somebody is different afterwards, where you can see it.** *(Ash, 27 December)*
8. **It pays in something other than copper:** something to use, something you can now do,
   something you didn't know, or somebody who wasn't there before. *(Ash, 27 December)*
9. **People want something, and it isn't you.** Everybody is halfway through their own day,
   and everybody is fond of somebody. *(WRITING.md)*
10. **Nobody talks to fill the box.** *(Ash, 27 December)*

### Choices and dice

11. **If the game asks you to choose, somebody has to notice.** What you pick changes what
    you can do, or what people say, and preferably both. How you look is the one exception,
    and the character creator says so. *(Proposed)*
12. **Who you are changes how you do it, never whether you can.** Every job can be finished
    by anybody, alone. Magic, a squirrel, a race or a friend gives you another way through,
    and none of them is ever needed. *(In the game for magic, squirrels and friends;
    proposed for everything else)*
13. **There's a way that isn't a fight.** It's true of every job but the arena. A fight never
    starts because you walked somewhere. *(In the game)*
14. **You can't get stuck.** A good roll gets you more. A bad one gets you something else,
    and costs something. Losing a fight changes something, and isn't only a reason to try
    again. *(Ash, 26 December)*
15. **You should feel the dice.** The pleasure is a d12 next to a d6, and a sword that puts
    another die in your hand. So show the die, let the player add to it, and give dice in
    preference to small numbers. *(John and Ash, 26 December)*
16. **A new thing in a fight has to be a new decision.** If it's only a bigger number, it
    isn't worth the space it takes. *(Proposed)*

### The screen

17. **The picture comes first.** What you need to know is beside whoever it's about. Before
    adding anything to a screen, take something off it. *(Ash, 27 December)*
18. **Show it happening.** If a thing matters, the picture acts it out, and the number
    changes when the blow lands. *(Ash, 27 December)*
19. **Short.** A fight is about five rounds. Travel stays up for as long as it takes to
    read. A scene is about thirty seconds. *(Ash, 26 and 27 December)*
20. **Clear the first time.** Plain words, and one thing at a time. A rule is explained once,
    when it first comes up. *(Ash, 26 and 27 December)*
21. **Everybody can play it.** On a phone, with only a keyboard, with the sound off, with
    movement turned down, and without telling two colours apart. *(In the game)*

### Together

22. **Friends make it better, and nobody needs one.** Where a job takes two, somebody who
    lives there does the other half. *(Ash, 24 December)*

## What you do

**In ten minutes:** somebody mentions something. You go there, look at it and ask about it.
You choose what to do, and somebody's day turns out differently. On the way back, somebody
else mentions something.

**In an evening:** you fill in a corner of the map, finish a job or two, and find out one
thing about how the City came to be the way it is.

**In the whole game:** you find out who took the old names off the map, and you decide
whether they should go back.

## The parts, and what each is for

| Part | What it's for | What to protect |
|---|---|---|
| **Checks** | Making "can I?" exciting for two seconds | The odds and the price are on show before you roll |
| **Determination Tokens** | Making a bad roll worth something | You see the roll first, and then decide |
| **Health** | Making choices cost something | The last level never goes on a check. Nobody dies |
| **Fights** | A short, readable puzzle with dice in it | You can always see what it's about to do |
| **Magic** | Doing something nobody else would think of | Three ways to do it, and they feel different |
| **Things** | Something to be pleased to find | Each one does something. Nothing is sold to be sold |
| **The map** | Making where you've been matter | You ink a place by standing in it |
| **Time, weather and the Moon** | A world that doesn't wait for you | They're the same for everybody |
| **Asking about things** | Finding out for yourself | The best answers are with the people they matter to |
| **Standing** | Being a stranger, and then not one | It's earned a step at a time, and it can be lost |
| **Playing together** | Company | It's never a gate |

## Who you are

*The first step of [the order to build it in](#the-order-to-build-it-in) is in the game. Ash played it and said yes, 29 December. The rest
of what's under "Callings" is proposed.*

### What was there before

Three things said who you were.

- **Your race** sets your dice, and four of the six races have an ability. It changed what
  people said, or let you do, in only a handful of places.
- **How you do magic** is something you choose in the story, from somebody who does it that
  way: you understand it, you feel it, or you ask for it. More people noticed this than
  noticed your race.
- **What you've done.** People bring it up, and it's where most of the reactions are.

There was no class, and nobody ever asked what you did. Two Dwarves who had done the same jobs
were the same person in different hats.

### What happens at the table

This comes from reading all fourteen recordings in full, and John's pages on dice, magic and
abilities. The recordings are private, so this only gives the session.

- **Nobody has a class, and everybody has a calling.** John has never argued for classes or
  against them. But people say "I'm a spore druid" or "a warden for the College" when they
  meet somebody, and it settles what happens next (Sessions Zero, Two and Ten).
- **A calling is mostly who you answer to.** It's a god, a College, a crew or a maker, and
  that's what people react to. Finnegan frets about a rotting dress until he hears the word
  "druid", and then it makes perfect sense to him (Session Zero).
- **It's small.** Everybody has one or two things that only they can do, and they get used
  in ways nobody planned.
- **It gives you an edge at your own trade.** A doctor has advantage at doctoring
  (Session Eleven). If you've done a thing before, you may roll a different stat for it
  (Session Six). If you're good enough at it and you take your time, you may not have to roll at all (Session Seven).
- **It never stops you trying.** A wizard carves a rune into a horse to save it, though she
  has no spell for healing. She also stands in a doorway as the party's shield. These are some of
  the best moments in the recordings (Sessions Eight and Eleven).
- **It doesn't settle your magic.** A warrior can have innate magic, and a wizard in one
  department can study another's (Sessions Two and Seven).
- **You grow through people.** John told the table that taking a patron is how you go up a level in
  this game (Session Six). Other things come from study, or from asking and then paying.
- **Everybody needs something to do in a fight.** Alistrassa had nothing at first, and the
  table noticed (Session Three).

And John has already written the dice. In [Skews](../../Mechanics/Stat%20Blocks.md#skews), **a
block is race + skew**: your practice says which two stats get your biggest dice, and your
race settles the rest. The game only did the race half.

### Callings

After your name and your looks, the game asks one more question, on a page of its own:
**"And what do you do?"** You see your dice change places as you try the answers.

| | Best dice | An edge at | In a fight | Who has something to say about it |
|---|---|---|---|---|
| **Wizard** | Intelligence, Wisdom | Runes, letters, anything the College wrote | *Take it apart.* Once you've seen a move, you can answer it with Intelligence. If you stop it, they lose 1 | The College thinks you're theirs |
| **Sorcerer** | Prowess, Constitution | Magic by main force | *One deep breath.* The first time you catch your breath, it doesn't take your turn | The College would like you to take a class |
| **Druid** | Charisma, Instinct | Animals, and whatever grows | *Ask them to stop.* Once, when they're half beaten. The more worn down they are, the better they listen. If they say yes, it's over, and you've won | Priests and gardeners take you for one of their own |
| **Bruiser** | Prowess, Constitution | Lifting, climbing, holding on | *Stand there.* Once, when you're already hurt. You lose one level at most, your dice stay ready, and they lose 1 | The Five Families have work for you |
| **Tinker** | Intelligence, Wisdom | Locks, knots, machines | *One more go.* Once, you can try something again that you've already tried. It's 2 harder | The dwarves at the depot want to see your hands |
| **Rogue** | Charisma, Instinct | Lying, and knowing when you're being lied to | *Slip away.* You can always get away without a roll. The first time they're after you, they lose you, and their turn | The Five Families know your sort, and so do shopkeepers |
| **Nothing much, yet** | As your race has them | | | People ask, and you can find out |

The first three are John's three practices, with his dice. The other three have the same dice
without the magic. *Slip away* is John's own ruling for a rogue (Session Six). The rest of the
table is made up.

**What changed when the moves were built** *(30 December)*. Each of them should be worth having, and none of them should win the fight for you:

- The Sorcerer's was going to be *Push*: a tired die is ready again, for a level of Health. However it was priced, it lost more fights than it
  won. A free breath is the same idea, of doing more than you should be able to, and it doesn't hurt.
- The Wizard's and the Bruiser's also take 1 off them. Without that, nobody would have noticed the difference.
- A Bruiser has to be hurt first. Otherwise standing there in the first two rounds could end a fight in two.
- The Rogue's was only free walking, which is no use against anything that follows you.
- The Tinker's second go is 2 harder, or it was the best of the six by a long way.
- A Druid can only ask at half. It's a step harder with friends there, because there's more of the fight left to save.

**What a calling gives you:**

1. **Your dice,** by John's rule.
2. **An edge.** You roll with advantage where your calling plainly helps.
3. **One thing in a fight** that's a decision, and not a bigger number.
4. **People who notice.** One lot are pleased to see you, and another lot aren't.

**What it doesn't do:**

- **It doesn't lock anything.** Every job can be finished by somebody who does nothing much.
- **It doesn't replace learning magic in the story.** Anybody can still learn, in any of the three ways. If
  you arrive as a wizard, a sorcerer or a druid, you already have your way of doing it, and Penny, Jeff
  or the Red Lady can tell. You still have to find the six spells.
- **It doesn't have levels.** It grows once or twice, because of a job or a person.
- **It doesn't borrow from the party.** Iter's mushrooms, Pudge's armour, Alistrassa's sand and lens,
  Bob's Moon, Lark's squirrels and Winkel's golem stay with their players.

**If you start with nothing much,** you can take up a calling later, once, from somebody who
does it. A game that was already going is asked the question once, when you carry on with it, so
nobody has to start again.

**Race needs the same care.** At the table, people react to it as well as to what you do, and
here they mostly didn't. So the lines for both were written together: whoever is adding to one should
add to the other.

### What was considered

| Instead | Why not |
|---|---|
| **Classes with levels and lists of powers** | John's game goes by [milestones](../../Mechanics/Questing%20Time!%20Mechanics.md#advancement), and what makes somebody themselves is one or two things, and not a list. It would be a lot of screen, too |
| **Nothing: race and magic are enough** | Then the third promise isn't kept |
| **No question. The game works out your calling from how you play** | It suits "you found out what it was for", but you wouldn't get to decide, and it would come too late to change the first evening. Taking one up later keeps the best of it |
| **Asking who you belong to, as well as what you do** | John's [Player Primer](../../Player%20Materials/Player%20Primer.md) says you might belong to a faction, owe one, or be avoiding one. It's a good question, and one too many for the first two minutes. It could be how a calling grows |

### What could go wrong

- **It could be too thin to notice.** That's what had happened to race. Now between ten and thirteen people
  have something to say about each calling and each race, eight ask about it if you do nothing much, and somebody near
  the square does in every case. Whether that's enough is for whoever plays it to say.
- **It could turn into a wall.** The checks should play every job as somebody who does nothing much.
- **The Sorcerer is the weak one.** Outside the Heart, the jobs have 37 checks. About 30 of them
  already belong to one of the other five, so most of the edge is only a matter of marking them. None of them is the
  Sorcerer's.
- **The dice could upset the fights.** They don't, against the goose with the new rules. In 24,000 fights for each set of
  dice, somebody new to it won between 73% and 79% of the time, with John's skewed dice or without. The old rules
  were another matter, because they ran on Prowess. Moving the other nine fights was the cure. Against all ten, somebody new to it wins
  78% of the time if they do nothing much, and between 77% and 86% with a calling and its move. A Sorcerer does best, and a Tinker does worst, because
  a second go is only worth having if you know what to spend it on.

### The order to build it in

1. The question, the dice, and what people say, for all six callings and all six races. *In the game since 29 December.*
2. The edge, and about five jobs for each calling where it gives you another way through.
3. The six things to do in a fight, and the rest of the magic. *In the game since 30 December (Ash).* The bag is still to do.
4. A job for each calling, and taking one up later.

It's working if somebody who has played for an evening is asked "who are you?" and answers
with more than a race.

## Fights

Every fight goes by these rules, on your own or with other people, and any of them can be tried at
[/dice.html](https://qt.aeldritch.com/dice.html). How they work, and why, is in [A handful of dice](EXPANSION.md#a-handful-of-dice). In short:

- **Your six stats are six dice, and rolling one tires it.** That's what stops you from
  rolling your best die until it's over.
- **You can see what it's about to do.** Where you stand, and what you keep back, are
  answers to that.
- **There are three ways at anything,** as at the table: Prowess against Constitution,
  Intelligence against Wisdom, and Charisma against Instinct.
- **Every enemy has one habit of its own.** Learning it is how you beat it. There's a table of
  all ten in A handful of dice. A new enemy needs a new habit, and a reason to stand somewhere else.
- **Losing opens a door.** If a fight's in the way of a job, losing it gives you another way to
  do the job, and that comes out of how you lost.
- **One roll can't end it.** Nobody can take more than 2 off anybody with one roll, or 4 with Hubrisy, and they
  all have 5 or 6 (Ash, 29 December).
- **It takes about five rounds.** `tools/sim-hand.mjs` says so, and it's
  run again whenever anything here changes. With friends it's six to eight.
- **There's one thing that only you can do,** if you have a calling, and whatever magic you've learned. Each is worth a turn, and none of them
  wins the fight for you *(30 December)*.
- **With friends, you help with your own dice.** You put a card in the way of what's coming at them, or do the same
  thing at the same time and add it up. Nobody ever has to wait to be told what to do. See
  [Side by side](EXPANSION.md#side-by-side) *(29 December)*.

### Magic, abilities and things in a fight

*Built, 30 December, for one person and for several.* What's still missing is the bag, and slots.

| | |
|---|---|
| **Magic** | All six spells, below |
| **Callings** | One move each: see [Callings](#callings) |
| **Abilities** | A Fey dodges better and lies better. Giggle Juice, drunk beforehand, gives a Munchkin a bigger Prowess die. Night Vision and Ancient Instinct do nothing yet |
| **Things** | The walking stick, which adds its die. The lantern against a swarm. The squirrel |

**John's rules that this stands on:**

- What you roll, and what it's resisted with, come from how you do magic: Prowess, Intelligence
  or Charisma ([Casting](../../Mechanics/Questing%20Time!%20Mechanics.md#casting)).
- Being bad at a school of magic has no penalty of its own.
- A slot either adds dice or makes the spell stronger, and each spell says which.
- Six schools have six default spells for a fight ([Wizard](../../Mechanics/Stat%20Blocks.md#wizard)), and they match the game's six.
- On your turn you get a move, an action and one use of an object. A spell is an action, so it takes your turn. Using a thing is free, once a turn.
- Armour takes one level off a hit that lands.
- Alignment only counts in a fight for Gifted magic, and what counts is how your *patron* stands with
  whoever you're aiming at, not how you do. A spell that does harm works better on somebody your patron is against,
  and worse on a friend of theirs ([Alignment](../../Mechanics/Questing%20Time!%20Mechanics.md#alignment), John, 29 December). *Not in the game's fights yet.*
- Bigger creatures are harder to hurt: it takes a bigger margin to do each level of harm. An ordinary one takes 5. The rest aren't
  written down ([Combat](../../Mechanics/Questing%20Time!%20Mechanics.md#combat), John, 29 December).
- New abilities and new slots come from the story, and not from a shop or a count of fights won.

**The six spells.** Each works once in a fight, except for Spark, which works twice. You cast it with the die that your sort of magic uses, and you can
add another, like anything else. All but Spark need a 5. If one works, it takes 1 off them as well, the same as any other idea. Mend doesn't, because it's for you.

| In the game | John's | In a fight | How it's different from his |
|---|---|---|---|
| **Ward** | Blocks what the caster names | You have advantage whenever they attack you, for the rest of the fight | You don't name anything. This is what a ward on your sleeve already did, and two sorts of ward would be one too many |
| **Fetch** | *Call:* one conjured thing, held while you concentrate | A wardrobe takes the next hit for you. The die you cast it with stays tired until it's been smashed | None |
| **Notice** | *Identify:* one question, answered | You find a weak spot. All your attacks have advantage for the rest of the fight | The question is always the same one |
| **Spark** | *Bolt:* one level of harm, at a distance | A way at them from anywhere, which adds a d6 | It's an attack like the others, and so it can miss |
| **Mend** | Takes away one level of harm | The same, and you get your breath back | The breath |
| **Turn** | *Reshape:* changes one thing's form | The move that's coming turns into flowers, and is only a d4 whenever they do it again | It's the whole move, and not one die |

**What was tried first, and didn't work.** A spell takes your turn, so it has to be worth more than hitting them. By playing each version some thousands of times:

- *Notice* told you what they'd do *after* this. You can already see what's coming, and one move further wasn't worth a turn. Advantage by itself wasn't, either, so now it does harm too.
- *Turn* changed one of the dice they resist you with. You'd mostly just hit them somewhere else.
- *Mend* gave you one Health for a turn in which they usually took one off you. That's why it gives your breath back.

**On the screen,** there's one more button, *Magic*, and only if you know a spell. It swaps your six cards for your spells, in the same place. A thing in your bag would get
a button like it. Abilities have no button. They work by themselves, and you see it when they do.

**With friends,** a spell is still yours, and helps you. There are two that somebody else might need more. A wardrobe goes in front of whoever's worst off, if nobody's after you. Mend
goes to whoever's worst off, and that can be somebody who's on the floor, who then gets up.

## What the game doesn't have, on purpose

- **Levels, or points for winning fights.** John's game goes by
  [milestones](../../Mechanics/Questing%20Time!%20Mechanics.md#advancement): you gain things
  because of what happened, and only sometimes a bigger die.
  The same goes for classes with lists of powers: see [What was considered](#what-was-considered).
- **Fights that ambush you,** or anything you have to do twenty times.
- **An answer to what the table has left open.** The list is in
  [What the game leaves alone](EXPANSION.md#what-the-game-leaves-alone).
- **Anything you can only get by playing with somebody else,** or by paying.

## Before you add something

1. Has John got a rule for it? Read the whole page, and not only the part that a search finds.
2. What does the player get to decide that they couldn't before?
3. Who in the world notices?
4. Can somebody who never finds it still finish everything?
5. What comes off the screen to make room?
6. How will you know that it works? Name the simulation, the check or the person.
7. Who has to keep it up to date after each session, and how long will that take them?

## How to tell if it's working

- **By machine:** `tools/` has a check for every promise that a machine can keep: nobody gets
  stuck, every quote is in the log it cites, every fight is about the right length.
- **By a person,** which counts for more. Ash plays it, then John, then the players. The
  questions worth asking are "what did you think that was for?", "who do you remember?" and
  "when did you stop?"

## Still open

| Question | For |
|---|---|
| Can a free spell do harm? [Reach by level](../../Lore/Magic%20System.md#reach-by-level) says that small spells don't. Electric Bolt is a cantrip, and it does | John |
| What do High Elves, Humans and Dwarves get in a fight, if anything? Ancient Instinct tells you whose side somebody is on, and the other two have no racial ability | John |
| Are those the right six [callings](#callings), and is "And what do you do?" the right question? Ash has said yes | John |
| Which dice does a Munchkin caster have? The rule in [Skews](../../Mechanics/Stat%20Blocks.md#skews) gives a Munchkin's middle two dice to Charisma and Instinct, for a wizard or a sorcerer. The blocks written out [under the race](../../Mechanics/Stat%20Blocks.md#the-munchkin) put them last. The other five races' blocks follow the rule. For now the game does what the written blocks say | John |
