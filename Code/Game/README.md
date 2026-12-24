# The Questing Board

A playable slice of a Questing Time! video game: a top-down, turn-based RPG
that runs in a browser tab, set in the campaign's world and played by its
rules. You make an adventurer, take a flyer off the Questing Board in New
Squishnesta, and walk out to Hamlet to deal with what the party left behind.

```bash
node Code/Game/tools/serve.mjs        # http://localhost:5210
```

There is no build step and nothing to install. Four files make the page:

| File | What it is | Who changes it |
|---|---|---|
| `world.js` | The world pack: maps, people, lines, flyers, jobs, the rules numbers | Whoever is adding to the game |
| `codex.js` | The in-game Codex | Nobody. `tools/build-codex.mjs` writes it from the vault |
| `engine.js` | Drawing, movement, dialogue, dice, the zone fight | Only when the game needs a new verb |
| `index.html` | The page and its styles | Rarely |

## Canon and what is made up

Canon is the campaign vault that this folder sits in, [Questing Time!](../../README.md).
Every entry in `world.js` carries either `src:` (a vault path: the fact is the
table's) or `made: true` (it was invented for the game, and is the GM's to
keep, rewrite or strike). NPC wording is always a draft; the facts under it
are cited. The same split is shown in the game, under Sheet, then Notes.

The party's characters never speak in the game. They show up as what they
left behind and what other people saw, taken from the session logs.

## After each session

```bash
git pull                          # the vault and Cartographer come down together
node Code/Game/tools/build-codex.mjs   # reads the vault that this folder is in
```

That brings the Codex up to the new session with no writing. Anything more is
optional and lives in `world.js`: bump `asOf`, add a rumour with the session
that made it public, pin a flyer.

## Rules

The engine implements the vault's Mechanics as written: exploding dice,
advantage and disadvantage, Planned Actions, Determination Tokens, alignment
DCs, zones, the margin bands and the Health track, swarms, Roll Till You Sum.
Its dice were checked against the vault's Play Card: opposed-roll odds for all
36 matchups, the DC 5/10/15 odds, the advantage medians and the 20-row
alignment table all come out the same.

Where the rules leave a number to the GM, the slice had to pick one. Those
picks are listed in `world.js` under `notes.open`.

## Playing together

Published as a Claude artifact, the page shows everyone who has it open
walking around the same maps. That is presence only: nothing is shared but
where you are. Locally it is single-player.
