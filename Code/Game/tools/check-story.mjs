/**
 * Play the main story and the bigger side jobs without a screen, in the orders that somebody might, and see that they can be finished.
 *
 *   node Code/Game/tools/check-story.mjs      # from the vault's folder
 *
 * It runs the scripts in world.js with a small stand-in for engine.js: `pick` says which option to take, by the first words that match.
 * If a chapter is rewritten, change the walks here to match. They are the shortest description there is of how it goes.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = join(dirname(fileURLToPath(import.meta.url)), '..'), box = { window: {} };
for (const f of ['atlas.js', 'chart.js', 'score.js', 'world.js', 'heart.js']) vm.runInNewContext(readFileSync(join(here, f), 'utf8'), box, { filename: f });
const W = box.window.QT_WORLD;
let bad = 0, walked = 0;

/** `wins` is how each fight goes, in order. After that you win them all. */
function game(name, { race = 'human', rolls = 15, wins = [], ...from } = {}) {
  const S = { race, flags: { started: true }, quests: {}, items: { stick: 1 }, heard: {}, been: {}, known: {}, marks: {}, align: Object.fromEntries(Object.keys(W.factions).map((f) => [f, 2])), clock: 34, copper: 350, health: 2, tokens: 0, map: 'square', ...from };
  const said = [], fought = [], shown = [], no = (...a) => { bad++; console.log(`  ${name}: ${a.join(' ')}`); };
  const api = {
    has: (id) => S.items[id] > 0, door: () => S.at, coin: (n) => `${n} copper`, cards: () => ({ spare: [], missing: [], have: [] }), carriedOut() {}, sees: () => S.race === 'drau', runeLit: () => false, night: () => S.clock % 24 >= 20, sketch() {}, settle() {}, untilDark() { S.clock = Math.floor(S.clock / 24) * 24 + 21; },
    give(id) { if (!W.items[id]) no('is given something that is not there:', id); S.items[id] = (S.items[id] || 0) + 1; }, take(id) { S.items[id] = Math.max(0, (S.items[id] || 0) - 1); },
    earn(n) { S.copper += n; }, pay() { return true; }, heal(n) { S.health = Math.max(0, S.health - n); }, token() { S.tokens += 1; }, shift() {}, overnight() { S.clock = (Math.floor(S.clock / 24) + 1) * 24 + 8; }, rest() { S.clock = (Math.floor(S.clock / 24) + 1) * 24 + 8; S.health = 0; }, hour: () => S.clock % 24, dawn: () => (Math.floor(S.clock / 24) + 1) * 24 + 6, standUp() {}, sketch() {}, notes() {}, song() {}, learned() {}, glow() {}, ride(map) { return api.travel(map); }, clue(id) { if (!W.clues[id]) no('finds a clue that is not in clues:', id); S.flags['clue:' + id] = true; },
    setQuest(id, n) { if (n < (S.quests[id] || 0)) no(id, 'went back from', S.quests[id], 'to', n); S.quests[id] = n; log(); }, reach(id, n) { if (S.quests[id] > 0 && S.quests[id] < n) { S.quests[id] = n; log(); } },
    async travel(map) { if (!W.maps[map]) no('goes nowhere:', map); S.map = map; },
  };
  /** The Jobs page has something to say at every stage. */
  function log(everything) {
    for (const [id, n] of Object.entries(S.quests)) {
      const q = W.quests[id], l = q.log && q.log(S, api), last = n === q.stages.length - 1;
      if (!q.stages[n]) no(id, 'has no stage', n);
      if (l && (!l.want || !Array.isArray(l.found) || (!last && !(l.next || q.stages[n])) || JSON.stringify(l).includes('undefined') || l.found.some((t) => typeof t !== 'string' || !t))) no(id, 'has a hole in its notes at stage', n, JSON.stringify(l));
      const to = [].concat(typeof W.leads[id][n] === 'function' ? W.leads[id][n](S) : W.leads[id][n]).filter(Boolean);
      if (!last && !to.length && everything !== true) no(id, 'has no flag at stage', n);
    }
    if (!W.story(S).question) no('has no question');
  }
  let whoNow = null; // whose `asides` go in the menu, as engine.js does it
  async function run(steps, pick, depth = 0) {
    if (depth > 60) return no('goes round and round');
    for (const st of steps || []) {
      if (typeof st === 'function') { const more = await st(S, api); if (Array.isArray(more)) await run(more, pick, depth + 1); continue; }
      if (st.if) { await run(st.if(S, api) ? st.then : st.else, pick, depth + 1); continue; }
      if (st.do) { const more = await st.do(S, api); if (Array.isArray(more)) await run(more, pick, depth + 1); continue; }
      if (st.say !== undefined) { const t = typeof st.say === 'function' ? st.say(S) : st.say; if (!t || /undefined|\[object/.test(t)) no('says', t); said.push(t); continue; }
      if (st.check) { const c = st.check, r = { pass: rolls >= c.dc, total: rolls, dc: c.dc }; if (!c.label || (!c.hurt && c.planned === undefined)) no('has a check with a hole in it:', JSON.stringify(c)); await run(r.pass ? st.pass : st.fail, pick, depth + 1); continue; }
      if (st.rune) { const c = st.rune, r = { pass: !!c.lesson || rolls >= c.dc, total: rolls, dc: c.dc, bonus: 1, led: false }, more = r.pass ? st.pass : st.fail; if (!W.runes[c.id]) no('draws a rune that is not there:', c.id); if (!st.away || (!c.lesson && (!c.label || !c.hurt || !st.fail))) no('has a rune with a hole in it:', JSON.stringify(c)); await run(typeof more === 'function' ? more(r) : more, pick, depth + 1); continue; }
      if (st.battle || st.sum) { const id = st.battle || st.sum.enemy; if (!W.enemies[id]) no('fights something that is not there:', id); if (!st.win || !st.lose) no('has a fight with an end missing:', id); fought.push(id); await run(wins.length && !wins.shift() ? st.lose : st.win, pick, depth + 1); continue; }
      if (st.look) { const n = S.flags['look:' + st.look.id] ??= st.look.tiers.filter((k) => k[0] <= rolls).length; said.push(...(n ? st.look.tiers.slice(0, n).map((k) => k[1]) : [st.look.none])); continue; }
      if (st.menu) await run(W.beforeYouAnswer(S, whoNow), [], depth + 1);
      if (st.menu) for (let i = 0; ; i++) {
        const at = whoNow ? st.menu.findIndex((o) => o.then && o.then[0] && o.then[0].ask) : -1, all = at < 0 || !W.asides[whoNow] ? st.menu : [...st.menu.slice(0, at + 1), ...W.asides[whoNow], ...st.menu.slice(at + 1)];
        const open = all.filter((o) => !o.if || o.if(S, api)); shown.push(open.map((o) => o.label)); const k = pick.findIndex((w) => open.some((o) => o.label.startsWith(w)));
        if (k < 0 && !open.some((o) => /^(Leave|Not|No\.|Sorry\.)/.test(o.label))) { no('is stuck. Wanted:', pick.join(' / ') || 'nothing', '. Could have:', open.map((o) => o.label).join(' / ')); break; }
        const o = k < 0 ? open.find((q) => /^(Leave|Not|No\.|Sorry\.)/.test(q.label)) : open.find((q) => q.label.startsWith(pick[k]));
        if (k >= 0) pick.splice(k, 1);
        await run(o.then, pick, depth + 1);
        if (o.leave || i > 20) break;
      }
    }
  }
  const at = (id) => { const n = W.npcs.find((p) => p.id === id); return n.talk; };
  return { S, said, fought, shown, no, check: log, run: (steps) => run(steps, []), roll(n) { rolls = n; }, async talk(id, ...pick) { said.length = 0; whoNow = id; await run([].concat(at(id)), pick); whoNow = null; if (pick.length) no(id, 'never offered:', pick.join(' / ')); log(); }, async use(id, map, ...pick) { S.map = map; said.length = 0; await run(W.uses[id], pick); if (pick.length) no(id, 'never offered:', pick.join(' / ')); log(); },
    async sign(map, k) { said.length = 0; const t = W.maps[map].signs[k]; await run(t.old ? W.inscription(t.old) : [], []); log(); },
    async ask(id, what) { const a = W.npcs.find((p) => p.id === id).about[what]; await run(a.steps || a.say, []); log(); },
    is(what, ok) { if (!ok) no('should have', what); }, heard(words) { if (!said.some((t) => t.includes(words))) no('never heard:', words, '\n    ' + said.join('\n    ')); }, next: (id) => { const q = W.quests[id]; return (q.log && q.log(S, api).next) || q.stages[S.quests[id]]; } };
}
const blameWalk = (id) => walk(`The count, and blaming ${id}`, { flags: { started: true } }, async (g) => {
  const { S } = g, who = { decimal: 'Decimal', blink: 'Blink', later: 'Later' }[id];
  await g.talk('deuce', 'I\'ll follow'); for (const k of ['decimal', 'blink', 'later']) await g.talk(k);
  await g.talk('deuce', `${who}.`, 'I\'m sure', 'Wait with him'); g.heard(`it wasn't ${who}`); g.is('somebody to say sorry to', /put it right/.test(g.next('count'))); await g.talk('deuce');
  await g.talk(id, 'I got it wrong'); g.is('put it right', !S.flags.countBlame); await g.talk(id);
  await g.talk('deuce', 'Nobody on', 'They\'ve got honest', 'Leave Decimal', 'I\'ll come back'); await g.talk('deuce', 'Wait with him', id === 'blink' ? 'Keep it' : 'Show it'); g.is('finished', S.quests.count === 2 && S.items.pencil === 1);
  for (const k of ['deuce', 'decimal', 'blink', 'later', 'mikey']) await g.talk(k); S.clock += 24; await g.talk('decimal'); g.heard('button');
});
const draw = async (g) => { await g.use('longstair', 'tunnels', '"Mind Your Knees', '"MADE'); await g.use('blueroom', 'tunnels', '"The Blue Room', 'Leave the margin'); await g.use('waypost', 'tunnels', '"Good Manners'); await g.use('floorcrack', 'tunnels', '"The Neighbours', '"GREW'); };
const walk = async (name, opts, go) => { const g = game(name, opts); await go(g); walked++; };

await walk('In order', { flags: { started: true } }, async (g) => {
  const { S } = g;
  g.is('somewhere to start', W.story(S).next);
  await g.talk('oldmunchkin', 'I\'ll look for it'); g.is('the main story', S.quests.roaddown === 1); g.is('been told about the bridge', /Phineas/.test(g.next('roaddown')));
  S.flags.bridged = true; g.is('been sent to Lartha', /Lartha/.test(g.next('roaddown')));
  await g.talk('lartha', 'Is there any work'); g.heard('ORIGIN'); await g.talk('wick', 'Is it this one'); g.is('got Wick through', S.flags.wickPassed);
  await g.talk('osric', 'I\'ve come to draw'); await draw(g); g.is('found the signpost', S.quests.roaddown === 2); g.is('lost Bunt', S.quests.rope === 4);
  await g.talk('buntlost', 'Hold on to my sleeve'); g.is('found Bunt', S.quests.rope === 5);
  await g.talk('oldmunchkin', 'I\'ve found a signpost, but'); g.heard('tablecloth');
  g.is('been told about the gate', /signs|gate/.test(g.next('roaddown')));
  await g.use('sumpgate', 'tunnels', 'Knock', 'I\'m only making'); g.is('the gate open', S.flags.gateOpen);
  await g.talk('halfway', 'Somebody in slippers', 'I know a Tibble', 'A long red scarf'); g.is('been told', S.quests.roaddown === 3); g.is('labels', S.items.labels); g.is('a scarf', S.items.scarf);
  await g.talk('halfway', 'Do you want to be on my map');
  await g.talk('oldmunchkin', 'It was written down', 'Read it to him', 'She should finish'); g.is('finished', S.quests.roaddown === 4); g.is('the old name', S.flags.oldName); g.is('a map', S.items.map); g.heard('Is this it?');
  await g.talk('lartha', 'What happens to everybody', 'Here\'s the map', 'Write LIVED IN'); g.is('LIVED IN', S.flags.ropeEnd === 'lived' && S.quests.rope === 6);
  await g.talk('osric'); g.heard('KNOCK'); await g.talk('hester'); g.heard('NEIGHBOUR'); await g.talk('hester'); g.heard('FORTY YEARS'); await g.talk('halfway'); g.heard('SWEEPING');
  await g.sign('block', '3,6'); g.heard('DOWNSTAIRS'); await g.use('gueststone', 'oldest'); g.heard('SHOES OFF'); await g.use('well', 'well'); g.is('the tin', S.items.tin); g.heard('TAKE A BIT MORE');
  await g.talk('halfway', 'I found this in the Well', 'A purse'); g.is('delivered it', S.quests.letters === 3 && !S.items.tin); g.is('two things', S.flags.shelfPurse && S.items.scarf);
});
await walk('A Drau, who finds the signpost first', { race: 'drau', flags: { started: true, bridged: true } }, async (g) => {
  const { S } = g;
  await g.use('waypost', 'tunnels'); g.is('started the story', S.quests.roaddown === 2); g.heard('MUNCHKINLAND');
  await g.talk('oldmunchkin', 'I\'ve found a signpost. It says');
  await g.use('sumpgate', 'tunnels', 'Knock', 'I followed the toast'); await g.talk('halfway', 'I can read that signpost', 'It\'s still there', 'A false moustache'); g.is('no need of labels', !S.items.labels);
  await g.use('well', 'well'); g.is('the tin', S.items.tin); await g.talk('oldmunchkin', 'It was written down', 'Read it to him', 'You should see'); g.is('gone down', S.map === 'sewer' && S.flags.whoClimbs === 'down');
  await g.talk('halfway', 'I found this in the Well', 'A long red scarf');
});
await walk('An old save, with both jobs done', { flags: { started: true, bridged: true, ropeEnd: 'open', ropeDay: 1, washEnd: 'down', washDay: 1, 'met:halfway': true, 'met:oldmunchkin': true, gateOpen: true, 'spot:stair': 'Mind Your Knees', 'spot:post': '', 'spot:blue': 'Good Night', 'spot:crack': 'The Neighbours', 'look:post': 1, 'look:stair': 3, buntLost: true, buntFound: true }, quests: { rope: 6, washed: 5 }, items: { stick: 1, map: 1 } }, async (g) => {
  const { S } = g;
  await g.talk('oldmunchkin', 'Who took it off', 'I\'ll look for it'); g.is('been sent back to the tunnels', /Go back/.test(g.next('roaddown')));
  await g.use('waypost', 'tunnels'); await g.talk('halfway', 'There\'s a signpost'); g.heard('kettle'); g.is('been pointed at the shelf', /room/.test(g.next('roaddown')));
  await g.use('lostshelf', 'sewer'); g.heard('the same writing'); await g.talk('halfway', 'That signpost has the same', 'I know a Tibble', 'A purse'); await g.talk('oldmunchkin', 'It was written down', 'Read it to him', 'You should see');
});
await walk('Every roll goes wrong', { rolls: 1, flags: { started: true, bridged: true } }, async (g) => {
  const { S } = g;
  await g.talk('oldmunchkin', 'I\'ll look for it'); await g.talk('lartha', 'Is there any work'); await g.talk('hester', 'I\'ve come to draw'); await draw(g); await g.talk('buntlost', 'Hold on');
  await g.use('sumpgate', 'tunnels', 'Knock', 'I followed'); await g.talk('halfway', 'You left some toast', 'I know a Tibble', 'A long red scarf'); await g.talk('oldmunchkin', 'It was written down', 'Read it to him', 'She should'); g.is('finished', S.quests.roaddown === 4);
  await g.talk('lartha', 'Here\'s the map', 'Write GREW', 'The signpost'); g.heard('NOT PROVEN'); g.is('left the dig open', S.flags.ropeEnd === 'open' && S.flags.ropeBack === 'GREW'); await g.talk('osric'); await g.talk('osric'); g.heard('NOT PROVEN'); await g.talk('hester'); g.heard('NOT PROVEN');
});
for (const [word, why, end] of [['MADE', 'The stair', 'made'], ['GREW', 'The crack', 'grew'], ['MADE', 'It\'s just a feeling', 'open']]) await walk(`${word}, because of ${why}`, { flags: { started: true, bridged: true, 'spot:stair': '', 'spot:post': '', 'spot:blue': '', 'spot:crack': '', buntLost: true, buntFound: true }, quests: { rope: 5 } }, async (g) => {
  await g.talk('lartha', 'Here\'s the map', 'Write ' + word, why); g.is(`ended ${end}`, g.S.flags.ropeEnd === end && g.S.quests.rope === 6); for (const id of ['osric', 'hester', 'lartha', 'toft']) await g.talk(id);
});
await walk('Looking round before anybody has asked', { flags: { started: true, bridged: true } }, async (g) => {
  await g.use('sitstone', 'tunnels', 'Sit down'); g.heard('toast crumbs'); g.is('felt better', g.S.health === 1); await g.use('sumpgate', 'tunnels', 'Knock', 'I followed'); await g.use('lostshelf', 'sewer'); await g.talk('halfway'); g.is('no story yet', !g.S.quests.roaddown);
  await g.use('well', 'well'); g.heard('can\'t read'); g.is('no tin', !g.S.items.tin); await g.use('waypost', 'tunnels'); g.is('the story', g.S.quests.roaddown === 2); await g.talk('halfway', 'That signpost has', 'It\'s still there', 'A purse'); await g.talk('toft', 'Would you ask one'); await g.ask('wick', 'caves');
});

const after1 = { flags: { started: true, bridged: true, hailed: true, 'met:oldmunchkin': true, 'met:halfway': true, 'clue:told': true, 'clue:cloth': true, oldName: true, whoClimbs: 'up', gateOpen: true }, quests: { roaddown: 4, rope: 6 }, items: { stick: 1, map: 1, labels: 1 } };
for (const [reply, rolls, words] of [['record', 15, '"There is a record'], ['sorry', 1, '"We are sorry'], ['ask', 15, '"Please tell us']]) await walk(`Chapter two, ${reply}`, { ...structuredClone(after1), rolls }, async (g) => {
  const { S } = g;
  g.is('been sent to Osk', /Osk/.test(W.story(S).next)); await g.talk('oldmunchkin', 'You said you\'d been'); g.is('three chapters open', S.quests.norecord === 1 && S.quests.seal === 1 && S.quests.gentleman === 1);
  if (reply !== 'sorry') { await g.talk('ottoline', 'Who\'s E. Pettifer', 'Nothing today'); await g.talk('perpetua', 'Did this letter'); }
  await g.talk('crisp', 'Who\'s Corrections'); g.is('been sent to Ottoline', /Ottoline/.test(g.next('norecord'))); await g.talk('dot', 'Did E. Pettifer'); await g.talk('oldelf', 'Did you ever meet');
  await g.talk('ottoline', 'I need to see page', 'Read it out', 'Hold it up', 'Rub a pencil'); g.heard('PRESSED AS HARD'); g.is('the rubbing', S.items.rubbing);
  await g.talk('crisp', 'There IS', `Dear Mr Tibble. ${words}`); g.is('a standing chit', S.items.standing); await g.talk('hallow', 'I\'ve got a standing'); await g.talk('hallow'); S.clock += 24; await g.talk('perpetua', 'I\'ve got a standing');
  S.quests.figures = 3; await g.talk('ada', 'Is there a figure'); await g.talk('oldmunchkin', 'Did you get a letter'); g.is('finished', S.quests.norecord === 4); await g.talk('oldmunchkin');
});
for (const [fold, thorpe, end, early] of [['fold', 'the', 'use', false], ['here', 'plain', 'box', true]]) await walk(`Chapter three, ${fold}, ${early ? 'the villages first' : 'in order'}`, structuredClone({ ...after1, quests: { ...after1.quests, norecord: 1, seal: 1, gentleman: 1 } }), async (g) => {
  const { S } = g, west = () => g.use('meetingbell', 'weststop', 'Look up', early ? 'You had a name' : 'It\'s about your name', fold === 'fold' ? 'Vote for Miller' : 'Vote for Here'), north = () => g.use('postbox', 'northstop', 'Scrape some', thorpe === 'the' ? 'There\'s your' : 'You could leave');
  if (early) { await west(); await north(); }
  await g.talk('elder', 'What happened to your seal'); g.is('been sent to the Station', /Station/.test(g.next('seal'))); await g.use('deadletters', 'station'); g.is('the seal', S.items.townseal);
  if (!early) { g.is('two houses to find', S.quests.seal === 2); await g.talk('elder', 'Is this your seal'); await g.talk('thrupp', 'Is there anything really old'); await g.talk('sib', 'How old is that'); await west(); await north(); }
  g.is('all three', S.quests.seal === 3); await g.talk('elder', 'I\'ve found the other', end === 'use' ? 'Use it' : 'Keep it in'); g.is('finished', S.quests.seal === 4 && S.flags.freeRides && S.items.threehouses);
  await g.use('westline', 'station', 'Climb in and ride. (Free'); await g.talk('thrupp', 'How\'s the new'); await g.talk('sib', 'Has anybody'); await g.use('meetingbell', 'weststop'); await g.use('postbox', 'northstop');
});
const three = { ...after1, quests: { ...after1.quests, norecord: 1, seal: 1, gentleman: 1 } };
for (const [how, rolls, knows] of [['asked', 15, true], ['asked', 1, false], ['key', 15, true], ['key', 1, true]]) await walk(`Chapter four, ${how}, rolling ${rolls}`, structuredClone({ ...three, rolls }), async (g) => {
  const { S } = g; if (rolls < 5) S.quests.letters = 3; await g.talk('winnie', 'What did your family'); g.is('been told what to do', /Don|repeat|Go and tell/.test(g.next('gentleman')));
  if (how === 'key') await g.talk('winnie', 'Could you get me', 'They broke', 'They never');
  else { await g.talk('don', 'What did the Millbanks'); await g.talk('mrsmillbank', 'The Don says'); await g.talk('oldelf', 'Were you there'); await g.talk('mrsmillbank', rolls > 5 ? 'There\'s an elf' : 'I heard that a', 'They changed', 'They never', knows ? 'Yes. Let' : 'That\'s for'); }
  g.is('finished', S.quests.gentleman === 2 && S.items.foliocopy && (how === 'key' ? S.items.hatpin : S.items.millcard)); g.is('told Winnie or not', !!S.flags.winnieKnows === knows); await g.talk('winnie', 'Are you all right'); await g.talk('mrsmillbank');
});
for (const [end, words, more] of [['print', 'Have it stamped', { whoClimbs: 'up', sealEnd: 'use', countEnd: 'tell', winnieKnows: true, foldIs: 'fold', thorpeIs: 'the' }], ['keep', 'Don\'t print', { whoClimbs: 'down', sealEnd: 'box', countEnd: 'keep', winnieKnows: false, foldIs: 'here', thorpeIs: 'plain' }], ['press', 'Print it the way', { whoClimbs: 'up', sealEnd: 'use', winnieKnows: true, foldIs: 'fold', thorpeIs: 'plain' }]]) await walk(`The end, ${end}`, structuredClone({ ...after1, flags: { ...after1.flags, ...more, 'clue:folio': true, 'clue:names': true }, items: { map: 1, rubbing: 1, threehouses: 1, foliocopy: 1 }, quests: { roaddown: 4, rope: 6, norecord: 4, seal: 4, gentleman: 2, complete: 1, count: 2, pot: 4, figures: 3, doors: 3, washed: 5, blank: 2 } }), async (g) => {
  const { S } = g; await g.talk('oldmunchkin', 'I\'ve got everything'); for (const id of ['halfway', 'elder', 'don', 'errata', 'deuce', 'mrsmillbank', 'winnie']) await g.talk(id, 'Should the old names'); g.is('asked enough', S.quests.complete === 3);
  await g.talk('oldmunchkin', 'I\'ve asked them', words); g.heard('Enid'); g.is('the end', S.quests.complete === 4 && S.flags.storyEnd === end && S.items.oskpen); g.heard('Ada Crane'); for (const id of ['oldmunchkin', 'halfway', 'elder', 'mapmaker', 'crisp', 'ada', 'don', 'winnie', 'mrsmillbank']) await g.talk(id);
});
for (const id of ['decimal', 'blink', 'later']) await blameWalk(id);
await walk('The count, with every roll going wrong', { rolls: 1, flags: { started: true } }, async (g) => {
  await g.talk('deuce', 'I\'ll follow'); for (const k of ['decimal', 'blink', 'later']) await g.talk(k); await g.talk('deuce', 'Nobody on', 'They\'ve got honest', 'Put a rude', 'Leave Decimal', 'Wait with him', 'Show it'); g.is('finished', g.S.quests.count === 2);
});
await walk('The count, finished in an old save', { flags: { started: true }, quests: { count: 2 } }, async (g) => { await g.talk('deuce'); g.is('the pencil', g.S.items.pencil === 1); await g.talk('deuce'); });

// ------------------------------------------------ the side jobs that can go more than one way
await walk('Open doors, and supper afterwards', { flags: { started: true } }, async (g) => {
  const { S } = g; g.door = (id) => { S.at = id; return g.use('door', { grudge: 'well', pickles: 'well', missed: 'well' }[id] || 'block'); };
  await g.talk('bill', 'I\'ll take the'); for (const id of ['eager', 'polite', 'dark', 'pickles', 'grudge']) await g.door(id); g.is('all five', S.items.parcel === 0); g.heard('boarded-up');
  await g.talk('bill', 'The man who isn\'t', 'Nobody was missed'); g.is('finished', S.quests.doors === 3 && S.flags.billTold); await g.door('grudge'); g.heard('PROPER brisket'); g.is('mended', S.health === 1); await g.door('grudge'); g.heard('fed once today');
  for (const id of ['eager', 'polite', 'dark', 'pickles']) { S.clock += 24; await g.door(id); } await g.door('missed'); await g.talk('bill', 'You missed a door'); await g.door('missed'); S.clock += 24; await g.door('missed'); g.heard('bacon');
});
const three3 = { 'pot:book': true, 'pot:seen': true, 'pot:card': true };
await walk('The pot, with the right reason', { rolls: 1, flags: { started: true, ...three3 }, quests: { pot: 2 } }, async (g) => { await g.talk('crome', '"All he did'); g.is('cleared', g.S.quests.pot === 3); await g.talk('alby'); await g.talk('alby', 'What have you'); g.heard('one word'); await g.talk('alby', 'What have you'); g.heard('night shift'); });
await walk('The pot, badly argued, then put right', { rolls: 1, flags: { started: true, ...three3 }, quests: { pot: 2 } }, async (g) => {
  const { S } = g; await g.talk('crome', '"Look at him'); g.is('under a cloud', S.quests.pot === 2 && S.flags.potCloud !== undefined && /tomorrow/.test(g.next('pot'))); await g.talk('crome'); await g.talk('alby', 'It\'s the best'); g.is('left there', S.quests.pot === 4 && S.flags.potEnd === 'cloud');
  await g.talk('alby', 'I\'ll have another'); S.clock += 24; await g.talk('crome', '"All he did'); g.is('cleared in the end', S.flags.potEnd === 'clear'); await g.talk('alby', 'What have you'); await g.talk('crome');
});
await walk('Pills, with salt on', { flags: { started: true }, items: { stick: 1, pill: 1 }, quests: { pills: 1 } }, async (g) => {
  const { S } = g; await g.talk('bambi', 'What\'s in this'); await g.talk('tansy', 'Do you know what'); await g.use('salttree', 'candywood'); await g.use('sourtree', 'candywood'); await g.use('sweettree', 'candywood'); g.is('a way in', S.flags.patchOpen);
  await g.use('patch', 'candywood', 'Rub salt'); await g.use('patch', 'candywood'); g.heard('salt all over'); await g.talk('mikey', 'I found where'); g.is('the button', S.items.pimbutton === 1 && S.quests.pills === 5); await g.talk('tansy');
});
for (const [how, words] of [['drew', 'Then don\'t'], ['lamp', 'Sign it']]) await walk(`Six hours owed, and Blink ${how}`, { flags: { started: true, bridged: true } }, async (g) => {
  const { S } = g; await g.talk('dagny', 'I\'ll find you'); await g.talk('blink', 'Did you see', 'It\'s six hours', words); await g.talk('bambi', 'Did you see'); await g.talk('mrsmillbank', 'Did you see'); g.is('three', S.quests.hours === 2);
  await g.talk('tock', how === 'drew' ? 'Ask him what he sets' : 'Ask for six'); g.is('the cap', S.items.ottarcap === 1); S.clock = 45; await g.use('westline', 'station', 'Climb in and ride. (Free after');
});
// You can cast a ward on yourself as soon as you've learned it, and that has to leave the library door alone. It didn't always.
for (const [first, floor, keep, down] of [[true, 'Keep it', 'Anybody', 'It was damp'], [false, 'Pull it up', 'Noise', 'There was a fight']]) await walk(`Damp in the library, ${first ? 'with a ward on you' : 'and nothing on you'}`, { flags: { started: true, bridged: true } }, async (g) => {
  const { S } = g; await g.talk('dunnage', 'I\'ll go up'); await g.talk('penny', 'Teach me the rune for light'); g.roll(1); await g.use('landinglamp', 'stacks'); g.is('still in the dark', S.quests.damp === 3); g.roll(15); await g.use('landinglamp', 'stacks'); await g.talk('penny', 'Teach me the rune for mending');
  await g.use('saltline', 'stacks'); g.is('the salt', S.items.saltthread === 1); await g.use('farlamp', 'stacks'); await g.use('floorshroom', 'stacks', floor); await g.talk('penny', 'Teach me the rune for a ward'); g.is('a door to ward', S.quests.damp === 9 && /door/.test(g.next('damp')));
  if (first) { g.said.length = 0; await g.run(W.magic.spells.ward.air(S)); g.heard('warm coat'); g.is('a ward on', S.flags.wardOn > S.clock); }
  await g.use('saltline', 'stacks', keep); g.is('the door warded', S.quests.damp === 10 && S.flags.warded === true); await g.use('saltline', 'stacks'); g.heard('ward'); await g.talk('dunnage', down); g.is('finished', S.quests.damp === 11); await g.talk('penny');
});
await walk('The invisible dragon, opened', { flags: { started: true, bridged: true } }, async (g) => {
  const { S } = g; await g.talk('eustace', 'I\'ll take a look'); await g.use('dragoncrate', 'labs'); await g.use('bowl', 'labs'); await g.talk('muriel'); await g.talk('eustace'); await g.talk('eustace', '"Tell each'); await g.talk('eustace', 'You\'ve both been'); g.is('a dragon, perhaps', S.items.perhaps === 1); await g.talk('eustace'); g.heard('Is it with you'); await g.talk('muriel'); await g.use('dragoncrate', 'labs'); g.heard('hollow');
});
await walk('Overdue, and a book out', { flags: { started: true, bridged: true } }, async (g) => {
  const { S } = g; await g.talk('jeremy', 'I\'ll find your'); await g.talk('hallow', 'Jeremy wants', 'What if I'); await g.talk('jimmy', 'Jeremy wants', 'I\'m sorry'); await g.talk('alistrassa', 'Jeremy wants'); g.is('one left', /HOW TO GET LOST/.test(g.next('overdue')) && !/WAVES/.test(g.next('overdue'))); S.flags['book:lost'] = 'back'; S.quests.overdue = 2;
  await g.talk('jeremy', 'Tell him about'); await g.talk('jeremy', 'I\'d like to borrow', 'NO, AND'); g.is('a book', S.items.lendno === 1); await g.talk('jeremy', 'I\'d like to borrow', 'THE EVEN'); g.is('only one', S.items.lendkeel === 1 && !S.items.lendno);
});
for (const chair of ['mess', 'labs', 'fate']) await walk(`A department, with the chair from ${chair}`, { flags: { started: true, bridged: true, deptChair: chair, deptDone: true, deptDesk: true, deptSign: 'COME IN.' }, quests: { depart: 4 } }, async (g) => { await g.talk('alistair', 'The new desk'); g.is('finished', g.S.quests.depart === 5); await g.use('newdesk', 'karmic', { mess: 'Sit in', labs: 'Look under', fate: 'Sit down' }[chair], 'Put your things', 'Get up'); await g.use('newdesk', 'karmic', 'Get up'); });
for (const [how, rolls, pick] of [['told', 15, '"It is'], ['lied', 15, '"I wouldn'], ['caught', 1, '"I wouldn']]) await walk(`Tommy's letter, and ${how}`, { rolls, flags: { started: true, tommyRead: true }, items: { tommyletter: 1 }, quests: { tommy: 2 } }, async (g) => { await g.talk('don', 'Give him the letter', pick); g.is(how, g.S.flags.donRead === how && g.S.quests.tommy === 3); });
for (const how of ['talk', 'fight']) await walk(`The floor, after a ${how}`, { flags: { started: true, fee: 1000, swarmCleared: true, floorHow: how }, quests: { floor: 3 } }, async (g) => { await g.talk('barley'); g.S.clock += 24; await g.use('swarm', 'barley', ...(how === 'talk' ? [] : ['"All right'])); g.is('one toadstool', g.S.flags.floorOne); await g.talk('barley', 'Can I sleep'); g.heard('worse regulars'); });
// Losing a fight changes something: there's another way to do it from then on. It isn't there until you've lost, it can go wrong, and it gets you to the same place.
for (const [name, from, go, fight, way, lost, done] of [
  ['The toadstools', { flags: { started: true, fee: 1000 }, quests: { floor: 2 } }, (g, ...k) => g.use('swarm', 'barley', ...k), 'Attack', 'Let the one', 'capHome', (S) => S.quests.floor === 3 && S.flags.floorHow === 'talk'],
  ['The pirates', { flags: { started: true }, quests: { bridge: 1 } }, (g, ...k) => g.talk('phineas', ...k), 'Put me on tonight\'s train. (You', 'Put me on tonight\'s train. I\'ll', 'neckerchief', (S) => S.quests.bridge === 2 && S.flags.car],
  ['The taffy', { flags: { started: true } }, (g, ...k) => g.use('sluice2', 'sewer', ...k), 'Fight', 'Walk right in', 'taffied', (S) => S.flags.clogGone],
  ['The last wave', { flags: { started: true } }, (g, ...k) => g.use('h_wave', 'drumcellar', ...k), 'Fight', 'Hold out the earring', 'waveEarring', (S) => S.flags.waveEnd === 'earring'],
  ['The crab', { flags: { started: true } }, (g, ...k) => g.use('h_chest', 'coralstair', ...k), 'Fight', 'Fetch it somebody', 'pantry', (S) => S.flags.crabBeaten && S.items.crabshell],
]) await walk(`${name}, lost to twice, and then the other way`, { ...from, wins: [false, false] }, async (g) => {
  const { S } = g; const offered = () => g.shown.splice(0).find((q) => q.some((l) => l.startsWith(fight))).some((l) => l.startsWith(way)); await go(g, fight); g.is('no other way at first', !offered()); g.is('lost', S.flags[lost] && !done(S)); const once = g.said.join(' '); await go(g, fight); g.is('another way', offered()); g.is('something else to hear the second time', g.said.join(' ') !== once);
  S.health = 0; g.roll(1); await go(g, way); g.is('no luck', !done(S)); g.roll(15); await go(g, way); g.is('done', done(S)); g.is('been in two fights', g.fought.length === 2); await go(g);
});
await walk('The pirates, beaten', { flags: { started: true }, quests: { bridge: 1 } }, async (g) => { await g.talk('phineas', 'Put me on tonight\'s train. (You'); g.is('a car', g.S.quests.bridge === 2); });
for (const id of ['ember', 'puddle', 'pebble', 'draught']) await walk(`Fillibus, and the ${id} again`, { flags: { started: true, [`limp:${id}`]: 2 }, quests: { bouts: 1 } }, async (g) => { await g.talk('fillibus', 'I\'d like to fight', { ember: 'The hot', puddle: 'The wet', pebble: 'The heavy', draught: 'The windy' }[id]); g.heard('last'); g.is('beaten', g.S.flags['bout:' + id]); });
// Every job's notes, at every stage, whether you've done nothing on the way or everything. Nobody can do everything, so then it doesn't mind if there's nowhere left to go.
const choices = { reply: 'record', countBlame: null, countShort: null, storyEnd: 'print', sealEnd: 'use', whoClimbs: 'up', petEnd: 'press', deptChair: 'labs', way: 'gifted', car: 'lent', 'look:letters': 3 };
for (const [id, q] of Object.entries(W.quests)) {
  for (const t of q.about || []) if (!W.topics[t] && !W.places[t]) { bad++; console.log(`  ${id}: is about something that nobody can be asked: ${t}`); }
  if (q.log) for (let n = 1; n < q.stages.length; n++) for (const on of [false, true]) {
    const g = game(`${id}, stage ${n}`), S = g.S; S.quests[id] = n; if (on) S.flags = new Proxy(S.flags, { get: (o, k) => (k in o ? o[k] : k in choices ? choices[k] : /Day$|Cloud$/.test(String(k)) ? 0 : true) }); g.check(on);
  }
}

// What people say about what you've done: everybody has a mouth to say it with, nobody says it before it's true, and it's said once.
for (const [id, list] of Object.entries(W.news)) {
  const g = game(`${id}'s news`); if (!W.npcs.some((n) => n.id === id)) g.no('there is nobody called', id);
  for (const [when, say] of list) { if (when(g.S)) g.no('says too soon:', say); if (typeof say === 'function' ? !say(g.S) : !say) g.no('has nothing to say'); }
}
for (const end of ['print', 'keep', 'press']) await walk(`Everybody, after ${end}`, structuredClone({ ...three, flags: { ...three.flags, storyEnd: end, foldIs: 'fold', thorpeIs: 'the', sealEnd: 'use', reply: 'record' }, quests: { roaddown: 4, norecord: 4, seal: 4, gentleman: 2, complete: 4 } }), async (g) => {
  for (const id of Object.keys(W.news)) { const n = W.npcs.find((k) => k.id === id); if (n.when && !n.when(g.S)) continue; g.S.flags['met:' + id] = true; const say = W.news[id].find(([when]) => when(g.S)); await g.talk(id); if (say) g.heard(typeof say[1] === 'function' ? say[1](g.S) : say[1]); await g.talk(id); if (say && g.said.includes(say[1])) g.no(id, 'says it twice'); }
  g.is('a last word', W.story(g.S).next);
});

console.log(`${walked} ways through the story and the jobs, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
