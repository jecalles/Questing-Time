/**
 * Play every fight many times with every race, and print how it goes.
 *
 *   node Code/Game/tools/sim-fights.mjs [fights per cell] [calling]     # from the vault's folder
 *
 * It loads the same rules.js and world.js the page does. "Mash" only ever
 * attacks. "Play" is a decent player: it tries its best ideas first, throws
 * when throwing is the better roll, and defends when badly hurt. Run it after
 * changing an enemy's numbers.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const box = { window: {}, console };
vm.createContext(box);
for (const f of ['rules.js', 'world.js', 'heart.js']) vm.runInContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const { QT_RULES: R, QT_WORLD: W } = box.window;
const N = Number(process.argv[2] || 4000), CALLING = process.argv[3] || 'none';
if (!W.callings[CALLING]) { console.log('The callings are ' + Object.keys(W.callings).join(', ') + '.'); process.exit(1); }

const hit = (die, dc) => { let p = 0, reach = 1, base = 0; for (let i = 0; i < 6; i++) { const need = dc - base; if (need <= die) return p + reach * (die - Math.max(need, 1) + 1) / die; reach /= die; base += die; } return p; };

const players = {
  Mash: (f) => { const o = f.options().map((x) => x.id); return o.includes('hit') ? 'hit' : o.includes('close') ? 'close' : 'throw'; },
  Play: (f, h) => {
    const o = f.options().map((x) => x.id);
    if (o.includes('light')) return 'light';
    const best = f.def.tricks.filter((t) => !f.used[t.stat]).map((t) => [hit(h.dice[t.stat], t.dc), t]).sort((a, b) => b[0] - a[0])[0];
    if (best && best[0] >= 0.5 && !f.edge) return 'trick:' + best[1].stat;
    const melee = f.pro(), thrown = Math.max(melee, h.dice.int);
    if (o.includes('hit')) {
      if ((f.engulfed() || thrown > melee) && o.includes('back') && !f.moved && h.health < 2) return 'back';
      return 'hit';
    }
    if (o.includes('throw') && !f.def.through && !f.def.blows) return 'throw';
    return o.includes('close') ? 'close' : 'guard';
  },
};

for (const [id, def] of Object.entries(W.enemies)) {
  console.log(`\n${def.name}  (${N} fights a cell)`);
  console.log('race'.padEnd(14) + Object.keys(players).flatMap((p) => [`${p} wins`, 'turns']).map((s) => s.padStart(11)).join('') + '   + lantern'.padStart(12));
  for (const [r, race] of Object.entries(W.races)) {
    const cell = (choose, lantern) => {
      let w = 0; const turns = [];
      for (let i = 0; i < N; i++) {
        const h = { dice: W.diceFor(r, CALLING), health: 0, tokens: 0, grace: race.abilities.includes('grace'), trickster: race.abilities.includes('trickster'), armed: true, lantern };
        const f = R.fight(def, h), first = f.initiative().first;
        let mine = first, n = 0;
        while (!f.over() && n < 200) {
          if (mine) { n++; f.startTurn(); for (let g = 0; g < 8; g++) if (f.act(choose(f, h)).done || f.over()) break; } else f.enemyTurn();
          mine = !mine;
        }
        if (f.over() === 'win') w++;
        turns.push(n);
      }
      turns.sort((a, b) => a - b);
      return [`${Math.round((100 * w) / N)}%`, String(turns[N >> 1])];
    };
    const cols = [...cell(players.Mash, false), ...cell(players.Play, false)];
    const lamp = def.kind === 'swarm' ? cell(players.Play, true)[0] : '';
    console.log(race.name.padEnd(14) + cols.map((s) => s.padStart(11)).join('') + lamp.padStart(12));
  }
}
