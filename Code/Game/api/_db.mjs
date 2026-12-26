/**
 * Where saved games are kept: Postgres. On the public page that is Neon, added from
 * Vercel, which sets DATABASE_URL. On your own computer it is PGlite, a Postgres that
 * runs inside node and forgets everything when it stops (`npm install` in Code/Game
 * fetches it). With neither, the game keeps to the browser, as it always did.
 *
 * Vercel makes no address for a file whose name begins with an underscore.
 *
 * Saves are text, not jsonb: a name can be cut in the middle of an emoji, and jsonb
 * will not have that.
 */
const { env } = process, url = env.DATABASE_URL || env.POSTGRES_URL;

const TABLES = `DO $$ BEGIN
  CREATE TABLE IF NOT EXISTS players (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, code text NOT NULL UNIQUE, rev integer NOT NULL DEFAULT 0, hero text NOT NULL, mark text NOT NULL, made timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS devices (token text PRIMARY KEY, player bigint NOT NULL REFERENCES players ON DELETE CASCADE, made timestamptz NOT NULL DEFAULT now());
  CREATE INDEX IF NOT EXISTS devices_player ON devices (player);
  CREATE TABLE IF NOT EXISTS heroes (player bigint NOT NULL REFERENCES players ON DELETE CASCADE, hero text NOT NULL, save text NOT NULL, made timestamptz NOT NULL DEFAULT now(), updated timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (player, hero));
  CREATE TABLE IF NOT EXISTS copies (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, player bigint NOT NULL REFERENCES players ON DELETE CASCADE, hero text NOT NULL, rev integer NOT NULL, why text NOT NULL, save text NOT NULL, at timestamptz NOT NULL DEFAULT now());
  CREATE INDEX IF NOT EXISTS copies_hero ON copies (player, hero, at);
  CREATE TABLE IF NOT EXISTS tries (who text NOT NULL, day date NOT NULL, n integer NOT NULL, PRIMARY KEY (who, day));
END $$`;

async function open() {
  if (url) { const { neon } = await import('@neondatabase/serverless'), sql = neon(url); return (text, values) => sql.query(text, values); }
  if (env.VERCEL) return null;
  const local = '@electric-sql/pglite'; // not named in the import, so that Vercel does not go looking for it
  try { const { PGlite } = await import(local), db = new PGlite(); return async (text, values) => (await db.query(text, values)).rows; } catch { return null; }
}
let opened = null;
/** Is there anywhere to keep things? */
export const ready = async () => !!(await (opened = opened || open()));
/** One statement, and its rows. The tables are made the first time one is missed. */
export async function ask(text, values = []) {
  const q = await (opened = opened || open());
  try { return await q(text, values); } catch (e) { if (e.code !== '42P01') throw e; }
  try { await q(TABLES, []); } catch (e) { if (!['23505', '42P07', '42710'].includes(e.code)) throw e; } // somebody else is making them at this moment
  return q(text, values);
}

export const say = (status, body, more = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...more } });
/** Another site has no business here. */
export function stranger(request) {
  const from = request.headers.get('origin'); if (!from) return false;
  try { return new URL(from).host !== (request.headers.get('x-forwarded-host') || request.headers.get('host')); } catch { return true; }
}
