/**
 * Who is in the world, for the public page. One POST says where you are, and
 * the answer is where everybody else is.
 *
 *   { id, p }      -> { here: [{ id, p }] }
 *   { id }         -> the same, without joining: is anybody answering?
 *   { id, gone }   -> goodbye
 *
 * It keeps no accounts, no addresses and no history. Somebody who stops asking
 * is forgotten in seconds, and what they typed goes sooner than that. Everything that comes in is taken to pieces and put
 * together again from what is allowed, and `id` is never told to anybody else.
 *
 * Two copies of a Vercel function do not share memory, so there it needs a small
 * Redis: add Upstash from Vercel's Storage tab, which sets the two names below.
 * Without it the game is for one. tools/serve.mjs runs this same file, and uses
 * its own memory.
 */
import { createHash } from 'node:crypto';

const { env } = process;
const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL, token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
const STAY = 20000, MOST = 60, KEY = 'qt-here'; // how long somebody is here after they last said so, and how many fit
export const EMOTES = ['wave', 'bow', 'laugh', 'dance', 'point', 'sweet'];

const mine = new Map();
const memory = {
  async swap(id, row) { if (row) mine.set(id, row); return new Map(mine); },
  async drop(ids) { for (const id of ids) mine.delete(id); },
};
async function redis(...lines) {
  const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(lines) });
  if (!r.ok) throw new Error(`the store said ${r.status}`);
  return (await r.json()).map((k) => k.result);
}
const store = url && token ? {
  async swap(id, row) {
    const out = await redis(...(row ? [['HSET', KEY, id, JSON.stringify(row)]] : []), ['HGETALL', KEY]), flat = out[out.length - 1] || [], all = new Map();
    for (let i = 0; i < flat.length; i += 2) try { all.set(flat[i], JSON.parse(flat[i + 1])); } catch { /* not one of ours */ }
    return all;
  },
  async drop(ids) { if (ids.length) await redis(['HDEL', KEY, ...ids]); },
} : env.VERCEL ? null : memory;

/**
 * Something one player types to another: one short line of plain text. What nobody can see is taken out
 * (control characters, and marks that turn writing round), and so are piles of accents that climb over
 * the lines above. What the words say is not looked at. here.js has the same function, for what arrives.
 */
export function plain(s) {
  return typeof s === 'string' ? [...s.normalize('NFC').replace(/[\s\p{C}]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, 80).join('') : '';
}
const whole = (n, most) => (Number.isInteger(n) && n >= 0 && n <= most ? n : 0);
const word = (s, most) => (typeof s === 'string' && s.length <= most && /^[a-zA-Z]+$/.test(s) ? s : null);
/** Only what the game needs, and only in the shapes it uses. */
export function clean(p) {
  if (!p || typeof p !== 'object') return null;
  const m = word(p.m, 20), r = word(p.r, 12); if (!m || !r) return null;
  const n = String(p.n || '').normalize('NFC').replace(/[^\p{L}\p{M}\d '’.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Stranger';
  const out = { m, r, n, x: whole(p.x, 200), y: whole(p.y, 200), d: whole(p.d, 3), k: whole(p.k, 99), b: p.b ? 1 : 0 };
  if (p.o && typeof p.o === 'object') out.o = Object.fromEntries(Object.entries(p.o).slice(0, 12).filter(([k]) => word(k, 12)).map(([k, v]) => [k, whole(v, 98)]));
  if (Array.isArray(p.e) && EMOTES.includes(p.e[0])) out.e = [p.e[0], whole(p.e[1], 1e6)];
  if (Array.isArray(p.g) && p.g.length === 6) out.g = p.g.map((n) => whole(n, 1e6)); // the bean bag: see bag.js, which looks at it again
  if (Array.isArray(p.a) && (p.a.length === 7 || p.a.length === 8) && [p.a[5], p.a[6]].every(Array.isArray)) { // something done together, a round at a time: see step.js, which looks at it again
    const [party, log] = [p.a[5].slice(0, 40), p.a[6].slice(0, 120)].map((l) => l.map((n) => whole(n, 1e6)));
    out.a = [...p.a.slice(0, 5).map((n) => whole(n, 1e6)), party, log, ...(p.a.length === 8 ? [whole(p.a[7], 99)] : [])]; // the last is what they are doing: the arena, or the piano
  }
  if (Array.isArray(p.f) && p.f.length === 11 && Array.isArray(p.f[10])) out.f = [...p.f.slice(0, 10).map((n) => whole(n, 1e6)), p.f[10].slice(0, 40).map((n) => whole(n, 99))]; // the Feast Week table: see table.js, which looks at it again
  if (Array.isArray(p.u) && p.u.length === 4) out.u = p.u.map((n) => (Number.isInteger(n) && Math.abs(n) <= 1e9 ? n : 0)); // who they have set out with: see company.js, which looks at it again
  if (Array.isArray(p.s) && p.s.length === 7 && Array.isArray(p.s[6])) out.s = [...p.s.slice(0, 6).map((n) => whole(n, 1e9)), p.s[6].slice(0, 8).filter((k) => word(k, 20))]; // what they would swap: see trade.js, which looks at it again
  if (p.t) out.t = 1; // typing
  if (Array.isArray(p.w)) { // the last few things they said, each with a number, so that none is missed or heard twice
    const w = p.w.slice(-3).filter(Array.isArray).map(([n, s]) => [whole(n, 1e6), plain(s)]).filter(([, s]) => s);
    if (w.length) out.w = w;
  }
  if (Array.isArray(p.c)) { // the last chits they sent to everybody, numbered in the same way. These go to every map
    const c = p.c.slice(-2).filter(Array.isArray).map(([n, s]) => [whole(n, 1e6), plain(s)]).filter(([, s]) => s);
    if (c.length) out.c = c;
  }
  return out;
}
/** What somebody says is only for the map they are on. */
const heardFrom = ({ at, ...row }, m) => { if (row.m !== m) { delete row.w; delete row.t; } return row; };

const say = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const alias = (id) => createHash('sha256').update(id).digest('hex').slice(0, 12);
export async function POST(request) {
  if (!store) return say(503, { error: 'There is nowhere to remember who is here.' });
  const from = request.headers.get('origin'); // another site has no business here
  if (from && new URL(from).host !== (request.headers.get('x-forwarded-host') || request.headers.get('host'))) return say(403, { error: 'Not from there.' });
  const text = await request.text(); let q;
  if (text.length > 2000) return say(413, { error: 'Too long.' });
  try { q = JSON.parse(text); } catch { return say(400, { error: 'Not JSON.' }); }
  if (!q || !/^[a-f0-9]{24}$/.test(q.id)) return say(400, { error: 'No id.' });
  try {
    if (q.gone) { await store.drop([q.id]); return say(200, { here: [] }); }
    const p = clean(q.p), now = Date.now(), all = await store.swap(q.id, p && { ...p, at: now }), here = [], old = [];
    for (const [id, row] of all) if (!(now - row.at < STAY)) old.push(id); else if (id !== q.id) here.push([row.at, id, row]);
    if (old.length) await store.drop(old);
    here.sort((a, b) => b[0] - a[0]);
    return say(200, { here: here.slice(0, MOST).map(([, id, row]) => ({ id: alias(id), p: heardFrom(row, p && p.m) })) });
  } catch (e) { console.error(e); return say(502, { error: 'Cannot remember who is here.' }); }
}
