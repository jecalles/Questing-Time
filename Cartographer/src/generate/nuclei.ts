/**
 * The city as a cluster of absorbed villages.
 *
 * New Squishnesta grew by swallowing the farm villages around it rather than
 * expanding in rings, so it is modelled as a set of overlapping nuclei rather
 * than a single centre with a radial falloff. That one change is what stops the
 * map reading as a pie chart: there is no privileged middle, density is the sum
 * of nine or ten local peaks, and the built-up edge is whatever their union
 * happens to be — ragged, lobed, and with no boundary anywhere in the data.
 */

import { createNoise2D } from 'simplex-noise'
import type { CitySpec, NucleusSpec, Poly, Vec2, VoidSpec } from '../types'
import type { Rng } from './rng'
import { TAU, dist } from './geometry'
import { subtractAll, unionAll } from './clip'

export interface Nucleus {
  spec: NucleusSpec
  blob: Vec2[]
  /** The thinning outer skirt, built far more sparsely than the core. */
  fringe: Vec2[]
}

export interface Hollow {
  spec: VoidSpec
  blob: Vec2[]
}

function blob(at: Vec2, radius: number, roughness: number, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  const steps = 128
  const pts: Vec2[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const wobble = noise2D(c * 1.15, s * 1.15) * 0.74 + noise2D(c * 2.9, s * 2.9) * 0.26
    const r = radius * (1 + wobble * roughness)
    pts.push([at[0] + c * r, at[1] + s * r])
  }
  return pts
}

export function buildNuclei(spec: CitySpec, rng: Rng): Nucleus[] {
  return spec.nuclei.map((n) => ({
    spec: n,
    blob: blob(n.at, n.radius, n.roughness ?? 0.22, rng.fork(`nucleus:${n.id}`)),
    // Where the village peters out. There is no line at the edge of this city;
    // the fabric simply gets thinner until it is farmland with houses in it.
    fringe: blob(n.at, n.radius * 1.55, (n.roughness ?? 0.22) * 1.6, rng.fork(`fringe:${n.id}`)),
  }))
}

export function buildHollows(spec: CitySpec, rng: Rng): Hollow[] {
  return spec.voids.map((v) => ({
    spec: v,
    blob: blob(v.at, v.radius, 0.3, rng.fork(`void:${v.id}`)),
  }))
}

/** Built-up ground: everything the villages cover, less what has sunk. */
export function builtUpArea(nuclei: Nucleus[], hollows: Hollow[]): Poly[] {
  const merged = unionAll(nuclei.map((n) => n.blob))
  if (!hollows.length) return merged
  return merged.flatMap((poly) => subtractAll(poly[0], hollows.map((h) => h.blob)))
}

/** One district's ground: the villages it swallowed, merged. */
export function districtArea(nuclei: Nucleus[], districtId: string, hollows: Hollow[]): Poly[] {
  const mine = nuclei.filter((n) => n.spec.district === districtId)
  if (!mine.length) return []
  const merged = unionAll(mine.map((n) => n.blob))
  if (!hollows.length) return merged
  return merged.flatMap((poly) => subtractAll(poly[0], hollows.map((h) => h.blob)))
}

/**
 * Local density: the sum of every village's contribution, not a distance from
 * some notional centre. A quarter is dense because of what is around it.
 */
export function densityAt(p: Vec2, nuclei: Nucleus[]): number {
  let total = 0
  for (const n of nuclei) {
    const d = dist(p, n.spec.at) / n.spec.radius
    total += (n.spec.density ?? 1) * Math.exp(-d * d * 1.35)
  }
  return Math.max(0.08, Math.min(3.6, total))
}
