/**
 * Seeded, forkable randomness.
 *
 * Determinism is the whole point: the same spec and seed must always produce
 * the same city, or "edit the YAML and watch it update" turns into a slot
 * machine. `fork` matters just as much — each district draws from its own
 * derived stream, so nudging the West End doesn't reshuffle the Red Line.
 */

export interface Rng {
  next(): number
  range(min: number, max: number): number
  int(min: number, max: number): number
  pick<T>(items: readonly T[]): T
  /** Roughly normal, via the mean of four samples. Good enough for jitter. */
  gauss(mean: number, spread: number): number
  chance(p: number): boolean
  fork(salt: string): Rng
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(s: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function makeRng(seed: number): Rng {
  const next = mulberry32(seed)
  const rng: Rng = {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
    gauss: (mean, spread) => {
      const n = (next() + next() + next() + next()) / 4
      return mean + (n - 0.5) * 2 * spread
    },
    chance: (p) => next() < p,
    fork: (salt) => makeRng((seed ^ hashString(salt)) >>> 0),
  }
  return rng
}
