/**
 * The city edge and the density field.
 *
 * The source is explicit that New Squishnesta has no walls — it is "dense
 * centre, gradually less dense towards the edges" and simply stops being a
 * city at some point. So the boundary is a soft, noisy blob used for clipping,
 * never drawn as a hard line, and density is a radial falloff that thins the
 * street network out toward the farmland.
 */

import { createNoise2D } from 'simplex-noise'
import type { CitySpec, Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU, dist } from './geometry'

export function cityBoundary(spec: CitySpec, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  const steps = 220
  const pts: Vec2[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    // Sample the noise on a circle so the ring closes seamlessly.
    // Sampling a circle of radius R in noise space yields roughly R lobes, so
    // keep both radii low and lean on the first octave — a high second octave
    // gives an evenly-scalloped edge that reads as decoration, not geography.
    const wobble =
      noise2D(Math.cos(a) * 1.05, Math.sin(a) * 1.05) * 0.82 +
      noise2D(Math.cos(a) * 2.6, Math.sin(a) * 2.6) * 0.18
    const r = spec.radius * (1 + wobble * spec.edgeNoise)
    pts.push([spec.center[0] + Math.cos(a) * r, spec.center[1] + Math.sin(a) * r])
  }
  return pts
}

/**
 * 1 at the centre, easing toward a floor at the nominal radius.
 *
 * The floor matters: this is a *positional* modifier, and it must not drown out
 * a district's own authored character. The Red Line is canonically the most
 * crowded district in the city while also sitting well out from the centre —
 * if distance dominated, it would come out as the most spacious.
 */
export function densityAt(p: Vec2, spec: CitySpec): number {
  const d = Math.min(1, dist(p, spec.center) / spec.radius)
  return 0.45 + 0.55 * Math.pow(1 - d, spec.densityFalloff)
}
