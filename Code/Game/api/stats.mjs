/**
 * How everybody is getting on, for the dashboard, and for anybody who wants the numbers:
 *
 *   GET /api/stats  -> { at, heroes: [{ name, race, body, current, made, seen, day, copper, days, quests, been, marks, cards, tally }] }
 *
 * It is read out of the saves (api/save.mjs), so there is nothing else to keep up to date.
 * What goes out is picked by name and by shape. A code never does, and neither does anything
 * that says which adventurers belong to the same player.
 */
import { ask, ready, say } from './_db.mjs';

const whole = (n, most = 1e9) => (Number.isFinite(n) && n > 0 ? Math.min(most, Math.floor(n)) : 0);
const pairs = (o, key, value, most = 400) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => key.test(k)).slice(-most).map(([k, v]) => [k, value(v)]).filter(([, v]) => v));
const WORD = /^[a-zA-Z0-9]{1,24}$/;

/** What the dashboard may know about one save. Null if it is not one. */
export function sum(text) {
  let s; try { s = JSON.parse(text); } catch { return null; }
  if (!s || typeof s !== 'object' || typeof s.name !== 'string' || !WORD.test(s.race)) return null;
  return {
    name: s.name.slice(0, 16) || 'Stranger', race: s.race, kit: whole(s.kit, 99), body: pairs(s.body, WORD, (n) => whole(n, 98), 20),
    day: 1 + Math.floor(whole(s.clock) / 24), copper: whole(s.copper),
    days: pairs(s.days, /^\d{4}-\d\d-\d\d$/, (n) => whole(n, 86400)), quests: pairs(s.quests, WORD, (n) => whole(n, 99)),
    been: Object.keys(pairs(s.been, WORD, (v) => (v ? 1 : 0))), marks: Object.keys(pairs(s.marks, WORD, (v) => (v === 'ink' ? 1 : 0))),
    cards: Object.keys(pairs(s.items, /^card[a-z]{1,20}$/i, (n) => whole(n))), tally: pairs(s.tally, WORD, (n) => whole(n), 30),
  };
}

export async function GET() {
  if (!(await ready())) return say(503, { error: 'There are no saves here.' });
  try {
    const rows = await ask('SELECT h.save, h.made, h.updated, (p.hero = h.hero) AS current FROM heroes h JOIN players p ON p.id = h.player ORDER BY h.updated DESC LIMIT 300');
    const heroes = rows.map((r) => { const k = sum(r.save); return k && { ...k, current: r.current, made: new Date(r.made).toISOString(), seen: new Date(r.updated).toISOString() }; }).filter((k) => k && (Object.keys(k.quests).length || Object.values(k.days).reduce((a, b) => a + b, 0) >= 60)); // and not somebody who only looked in
    return say(200, { at: new Date().toISOString(), heroes }, { 'cache-control': 'public, max-age=0, s-maxage=30', 'x-robots-tag': 'noindex' });
  } catch (e) { console.error(e); return say(502, { error: 'Cannot get at the saves.' }); }
}
