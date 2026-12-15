/**
 * Land quality, and the woodland that grows where farming does not pay.
 *
 * A single noise field underpins most of the countryside's variation. Good
 * ground gets villages, arable fields and close-spaced parishes; poor ground
 * gets woods, rough pasture and almost nobody. Without something like this the
 * region comes out evenly settled in every direction, which is the giveaway
 * that a landscape was generated rather than farmed.
 */

import { createNoise2D } from 'simplex-noise'
import type { Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU, dist, pointInPolygon } from './geometry'

export interface Land {
  /** 0 (bog, heath, thin soil) to 1 (deep loam). */
  quality(p: Vec2): number
}

export function makeLand(rng: Rng, scale = 7000): Land {
  const broad = createNoise2D(() => rng.next())
  const fine = createNoise2D(() => rng.next())
  return {
    quality(p) {
      const a = broad(p[0] / scale, p[1] / scale)
      const b = fine(p[0] / (scale * 0.32), p[1] / (scale * 0.32))
      return Math.min(1, Math.max(0, 0.5 + a * 0.38 + b * 0.16))
    },
  }
}

export interface Wood {
  outline: Vec2[]
  crowns: Vec2[][]
}

function canopyOutline(at: Vec2, radius: number, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  const steps = 96
  const pts: Vec2[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    // A heavy fine octave: the edge should read as separate crowns.
    const wobble = noise2D(c * 1.5, s * 1.5) * 0.5 + noise2D(c * 7.5, s * 7.5) * 0.5
    pts.push([at[0] + c * radius * (1 + wobble * 0.34), at[1] + s * radius * (1 + wobble * 0.34)])
  }
  return pts
}

/**
 * Scatter woods across the poorer ground. Managed woodland, coppice and waste —
 * the bits of a parish nobody could plough — rather than more Sharp Forests.
 */
export function scatterWoods(
  land: Land,
  extent: number,
  count: number,
  avoid: (p: Vec2) => boolean,
  rng: Rng,
): Wood[] {
  const woods: Wood[] = []
  const placed: { at: Vec2; r: number }[] = []
  let guard = 0

  while (woods.length < count && guard++ < count * 40) {
    const at: Vec2 = [rng.range(-extent, extent), rng.range(-extent, extent)]
    if (Math.hypot(at[0], at[1]) > extent) continue
    if (avoid(at)) continue
    // Trees take the ground the plough could not.
    const q = land.quality(at)
    if (!rng.chance(Math.pow(1 - q, 1.7))) continue
    const r = rng.range(500, 2400) * (1.25 - q)
    if (placed.some((w) => dist(w.at, at) < (w.r + r) * 0.85)) continue
    placed.push({ at, r })

    woods.push(plantWood(at, r, rng))
  }
  return woods
}

/** One wood at a given place and size: its outline, and the crowns inside it. */
export function plantWood(at: Vec2, r: number, rng: Rng): Wood {
  const outline = canopyOutline(at, r, rng)
  const crowns: Vec2[][] = []
  const spacing = Math.max(190, r * 0.4)
  for (let y = at[1] - r; y < at[1] + r; y += spacing) {
    for (let x = at[0] - r; x < at[0] + r; x += spacing) {
      const p: Vec2 = [x + rng.gauss(0, spacing * 0.3), y + rng.gauss(0, spacing * 0.3)]
      if (!pointInPolygon(p, outline)) continue
      const cr = spacing * rng.range(0.34, 0.54)
      const lobes = rng.int(6, 8)
      const ring: Vec2[] = []
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * TAU
        const rr = cr * rng.range(0.76, 1.14)
        ring.push([p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr])
      }
      crowns.push(ring)
    }
  }
  return { outline, crowns }
}
