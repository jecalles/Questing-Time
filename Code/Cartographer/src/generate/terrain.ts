/**
 * Regional terrain: the lakes, and the settled farmland.
 *
 * There is no coast and there are no mountains. The nearest of either is
 * hundreds of kilometres off the sheet; see `signposts` in region.yaml.
 */

import { createNoise2D } from 'simplex-noise'
import type { LakeSpec, RegionSpec, Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU } from './geometry'

/** An irregular shore round an ellipse. */
export function lakeShape(spec: LakeSpec, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  const steps = 96
  return Array.from({ length: steps }, (_, i): Vec2 => {
    const a = (i / steps) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const k = 1 + noise2D(c * 1.1, s * 1.1) * 0.22 + noise2D(c * 3.2, s * 3.2) * 0.07
    return [spec.at[0] + c * spec.size[0] * k, spec.at[1] + s * spec.size[1] * k]
  })
}

/**
 * The settled belt: farm country around the city, out to where it gives up.
 *
 * `scale` pushes the same outline outward, which is how the edge gets faded.
 * Drawing one polygon leaves a hard line where Squishnestashire stops and the unmapped
 * country begins, and there is no such line on the ground — settlement simply
 * runs out. Stacking a few progressively larger, fainter copies steps the tone
 * down to the background, in the same register as the stepped water depths.
 */
export function farmlandShape(spec: RegionSpec, rng: Rng, scale = 1): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  const steps = 360
  const ring: Vec2[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const wobble = noise2D(c * 1.3, s * 1.3) * 0.7 + noise2D(c * 3.1, s * 3.1) * 0.3
    const r = spec.settledRadius * scale * (1 + wobble * 0.22)
    ring.push([c * r, s * r])
  }
  return ring
}
