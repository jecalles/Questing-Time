/**
 * Saved games, for the public page, so that you can carry on from another device.
 * sync.js is the other half. Everything is a POST:
 *
 *   { do: 'new',  token, hero, mark, save }        -> { code, rev, mark }       a new player, and this device is theirs
 *   { do: 'join', token, code }                    -> { code, rev, mark, save } this device is theirs as well
 *   { do: 'get',  token, rev }                     -> { code, rev, mark, save } `save` only if `rev` is not the newest
 *   { do: 'put',  token, rev, hero, mark, save }   -> { rev }, or { clash, rev, mark, save } if somebody has saved since `rev`
 *   { do: 'code', token }                          -> { code }                  a new code, and every other device is signed out
 *
 * A player is a code of three syllables, such as "baruda", and the devices that have used it.
 * There is no email and no address. `token` is a long secret that the device made up, and only
 * its hash is kept. `rev` goes up by one with each save, so two devices cannot write over each
 * other without knowing. `mark` is a number the device gives each save, so that it can tell its
 * own when the answer went missing.
 *
 * A code is short, so there are only about six hundred thousand. That is why wrong ones are
 * counted: a few a day from one place, and a few hundred a day from everywhere.
 *
 * Older copies are kept: one for every ten minutes of play, the newest sixty, and the first of
 * each day for ninety days. So is a save that lost a clash. How to get one back, or find a code
 * for somebody who has lost it, is under "Saves on the server" in EXPANSION.md.
 */
import { createHash, randomInt } from 'node:crypto';
import { ask, ready, say, stranger } from './_db.mjs';

const BIG = 60000, WRONG = [20, 300], MADE = [40, 500]; // letters in a save; wrong codes, and new players, in a day: from one place, and from everywhere
const FIRST = 'bdfghjklmnprstvwz', THEN = 'aeiou', NOT = /nig|fag|kik|rap[ei]|naz|ped[oi]|put[ao]|pus[iy]|tit|dik|kun|jap|wog|pak[ie]|hom[oe]|jiz|fuk|kum|suk|kok/;
const hash = (s) => createHash('sha256').update(s).digest('hex');
/** Three syllables, and none of them rude. */
export function newCode(pick = randomInt) {
  for (;;) { let s = ''; for (let i = 0; i < 3; i++) s += FIRST[pick(FIRST.length)] + THEN[pick(THEN.length)]; if (!NOT.test(s)) return s; }
}
const CODE = new RegExp(`^([${FIRST}][${THEN}]){3}$`);
export const tidyCode = (s) => { const c = typeof s === 'string' ? s.toLowerCase().replace(/[^a-z]/g, '') : ''; return CODE.test(c) ? c : null; };

/** One more today, from here and from everywhere. True if that is too many. Addresses are hashed with the day, so they cannot be followed from one to the next. */
async function tooMany(request, what, [one, all], by = 1) {
  const day = new Date().toISOString().slice(0, 10), from = (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const rows = await ask('INSERT INTO tries (who, day, n) VALUES ($1, $3, $4), ($2, $3, $4) ON CONFLICT (who, day) DO UPDATE SET n = tries.n + $4 RETURNING who, n', [`${what} ${hash(`${day} ${from}`).slice(0, 24)}`, `${what} all`, day, by]);
  if (by > 0 && rows.some((r) => r.n === 1)) await ask('DELETE FROM tries WHERE day < $1::date - 2', [day]);
  return rows.some((r) => r.n > (r.who === `${what} all` ? all : one));
}
const look = async (token) => (await ask('SELECT p.id, p.code, p.rev, p.mark, p.hero, h.save FROM devices d JOIN players p ON p.id = d.player JOIN heroes h ON h.player = p.id AND h.hero = p.hero WHERE d.token = $1', [token]))[0];
const tell = (k, more) => ({ code: k.code, rev: k.rev, mark: k.mark, ...more });

async function thin(player, hero) {
  await ask(`DELETE FROM copies WHERE player = $1 AND hero = $2 AND id NOT IN (
    (SELECT id FROM copies WHERE player = $1 AND hero = $2 ORDER BY at DESC, id DESC LIMIT 60)
    UNION (SELECT min(id) FROM copies WHERE player = $1 AND hero = $2 AND at > now() - interval '90 days' GROUP BY at::date))`, [player, hero]);
}

const DOES = {
  async new(q, request) {
    const was = await look(q.token); if (was) return say(200, tell(was)); // the answer went missing the first time
    if (await tooMany(request, 'new', MADE)) return say(429, { error: 'Too many new players today.' });
    for (let i = 0; i < 20; i++) {
      const code = newCode();
      const made = await ask(`WITH p AS (INSERT INTO players (code, rev, hero, mark) VALUES ($1, 1, $2, $3) ON CONFLICT (code) DO NOTHING RETURNING id),
        d AS (INSERT INTO devices (token, player) SELECT $4, id FROM p), h AS (INSERT INTO heroes (player, hero, save) SELECT id, $2, $5 FROM p),
        c AS (INSERT INTO copies (player, hero, rev, why, save) SELECT id, $2, 1, 'kept', $5 FROM p) SELECT id FROM p`, [code, q.hero, q.mark, q.token, q.save]);
      if (made.length) return say(200, { code, rev: 1, mark: q.mark });
    }
    return say(502, { error: 'No code to be had.' });
  },
  async join(q, request) {
    const code = tidyCode(q.code);
    if (await tooMany(request, 'wrong', WRONG)) return say(429, { error: 'Too many wrong codes today.' }); // counted before looking, so that asking a thousand times at once is no way round it
    const p = code && (await ask('INSERT INTO devices (token, player) SELECT $1, id FROM players WHERE code = $2 ON CONFLICT (token) DO UPDATE SET player = excluded.player RETURNING player', [q.token, code]))[0];
    if (!p) return say(404, { wrong: true });
    await tooMany(request, 'wrong', WRONG, -1);
    const k = await look(q.token); return say(200, tell(k, { save: k.save }));
  },
  async get(q) {
    const k = await look(q.token); if (!k) return say(401, { out: true });
    return say(200, tell(k, k.rev === q.rev ? {} : { save: k.save }));
  },
  async put(q) {
    if (q.over === true) await ask(`INSERT INTO copies (player, hero, rev, why, save) SELECT p.id, p.hero, p.rev, 'lost', h.save FROM devices d JOIN players p ON p.id = d.player JOIN heroes h ON h.player = p.id AND h.hero = p.hero WHERE d.token = $1 AND p.rev = $2`, [q.token, q.rev]); // somebody chose the other one
    const [done] = await ask(`WITH p AS (UPDATE players SET rev = players.rev + 1, hero = $3, mark = $4 FROM devices d WHERE d.token = $1 AND players.id = d.player AND players.rev = $2 RETURNING players.id, players.rev),
      h AS (INSERT INTO heroes (player, hero, save) SELECT id, $3, $5 FROM p ON CONFLICT (player, hero) DO UPDATE SET save = excluded.save, updated = now()),
      c AS (INSERT INTO copies (player, hero, rev, why, save) SELECT p.id, $3, p.rev, 'kept', $5 FROM p WHERE NOT EXISTS (SELECT 1 FROM copies k WHERE k.player = p.id AND k.hero = $3 AND k.why = 'kept' AND k.at > now() - interval '10 minutes') RETURNING id)
      SELECT p.id, p.rev, (SELECT count(*) FROM c)::int AS copied FROM p`, [q.token, q.rev, q.hero, q.mark, q.save]);
    if (done) { if (done.copied) await thin(done.id, q.hero); return say(200, { rev: done.rev }); }
    const k = await look(q.token); if (!k) return say(401, { out: true });
    if (k.mark === q.mark) return say(200, { rev: k.rev }); // it was here already
    await ask(`INSERT INTO copies (player, hero, rev, why, save) VALUES ($1, $2, $3, 'lost', $4)`, [k.id, q.hero, q.rev, q.save]); await thin(k.id, q.hero);
    return say(200, tell(k, { clash: true, save: k.save }));
  },
  async code(q, request) {
    const k = await look(q.token); if (!k) return say(401, { out: true });
    if (await tooMany(request, 'new', MADE)) return say(429, { error: 'Too many new codes today.' });
    for (let i = 0; i < 20; i++) {
      const code = newCode();
      try {
        await ask('WITH p AS (UPDATE players SET code = $2 WHERE id = $1 RETURNING id) DELETE FROM devices WHERE player IN (SELECT id FROM p) AND token <> $3', [k.id, code, q.token]);
        return say(200, { code });
      } catch (e) { if (e.code !== '23505') throw e; } // somebody has that one
    }
    return say(502, { error: 'No code to be had.' });
  },
};

export async function POST(request) {
  if (stranger(request)) return say(403, { error: 'Not from there.' });
  const text = await request.text(); let q;
  if (text.length > BIG * 1.5) return say(413, { error: 'Too long.' });
  try { q = JSON.parse(text); } catch { return say(400, { error: 'Not JSON.' }); }
  if (!q || !Object.hasOwn(DOES, q.do) || !/^[a-f0-9]{48}$/.test(q.token)) return say(400, { error: 'Not a question.' });
  if (q.do === 'new' || q.do === 'put') {
    if (!/^[a-z0-9]{8,32}$/.test(q.hero) || !/^[a-z0-9]{8,32}$/.test(q.mark) || typeof q.save !== 'string' || q.save.length > BIG || (q.do === 'put' && !(Number.isInteger(q.rev) && Math.abs(q.rev) < 2e9))) return say(400, { error: 'Not a save.' });
    try { const s = JSON.parse(q.save); if (s.v !== 1 || typeof s.name !== 'string' || s.name.length > 16 || s.hero !== q.hero) throw new Error('no'); q.save = JSON.stringify(s); } catch { return say(400, { error: 'Not a save.' }); }
  }
  if (!(await ready())) return say(503, { off: true });
  try { return await DOES[q.do]({ ...q, token: hash(q.token) }, request); } catch (e) { console.error(e); return say(502, { error: 'Cannot get at the saves.' }); }
}
