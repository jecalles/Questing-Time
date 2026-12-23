/**
 * Regional terrain: the coast, the sea, the high moor in the south, the
 * mountains in the west, the lakes, and the settled farmland.
 */

import { createNoise2D } from 'simplex-noise'
import type { CoastSpec, LakeSpec, MoorSpec, RangeSpec, RegionSpec, Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU, dist } from './geometry'
import { clipTo, cutOut } from './clip'

export interface Coast {
  line: Vec2[]
  sea: Vec2[]
  /** Unit vector pointing from the land out to open water. */
  seaward: Vec2
}

export function buildCoast(spec: CoastSpec, extent: number, rng: Rng): Coast {
  const noise2D = createNoise2D(() => rng.next())
  const theta = (spec.bearing * Math.PI) / 180
  const along: Vec2 = [Math.cos(theta), Math.sin(theta)]
  // Of the two normals, seaward is the one pointing away from the city at origin.
  let seaward: Vec2 = [-along[1], along[0]]
  if (seaward[0] * spec.at[0] + seaward[1] * spec.at[1] < 0) seaward = [-seaward[0], -seaward[1]]

  const reach = extent * 2.2
  // Enough samples that the finest octave is smooth rather than a sawtooth, and
  // three octaves at non-harmonic ratios so the shore never falls into a
  // repeating wave. Two octaves in a simple ratio read as decoration.
  const steps = 900
  const line: Vec2[] = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps - 0.5) * 2 * reach
    const wobble =
      noise2D(t * 0.000041, 0) * 0.56 +
      noise2D(t * 0.000117, 11.3) * 0.29 +
      noise2D(t * 0.000313, 27.9) * 0.15
    const push = wobble * spec.roughness * 9000
    line.push([
      spec.at[0] + along[0] * t + seaward[0] * push,
      spec.at[1] + along[1] * t + seaward[1] * push,
    ])
  }

  // Close the water off well beyond the frame.
  const far = extent * 3
  const sea: Vec2[] = [
    ...line,
    [line[line.length - 1][0] + seaward[0] * far, line[line.length - 1][1] + seaward[1] * far],
    [line[0][0] + seaward[0] * far, line[0][1] + seaward[1] * far],
  ]
  return { line, sea, seaward }
}

/** The shallow water hugging the shore, clipped so it never spills onto land. */
export function shallowsBand(coast: Coast, width: number): Vec2[][] {
  const band: Vec2[] = [
    ...coast.line,
    ...[...coast.line].reverse().map(
      (p) => [p[0] + coast.seaward[0] * width, p[1] + coast.seaward[1] * width] as Vec2,
    ),
  ]
  return clipTo(band, coast.sea)
}

/**
 * The high ground across the south, where the Squish rises and the farms stop.
 *
 * Until Session Ten this shape was the Sharp Forest. The vault then put the
 * Forest west-northwest, behind the mountains, and the ground here kept its
 * outline and lost its trees: every village and wood in the Shire is placed by
 * a random stream that steps round this edge, so removing it would have moved
 * all of them on a map people already have in print.
 */
export function moorShape(spec: MoorSpec, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  // One vertex every ~140 m of edge. The moor is a band across the south
  // whose centre is far off the map, so a fixed vertex count would leave the
  // one stretch that is actually on the page faceted.
  const steps = Math.max(420, Math.round((TAU * spec.radius) / 140))
  // Octaves are set by wavelength on the ground rather than by angle, for the
  // same reason: the edge should bay and headland every few kilometres however
  // large the circle it is cut from.
  const k = spec.radius / 9200
  const pts: Vec2[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const wobble =
      noise2D(c * 1.6 * k, s * 1.6 * k) * 0.55 +
      noise2D(c * 8.5 * k, s * 8.5 * k) * 0.3 +
      noise2D(c * 26 * k, s * 26 * k) * 0.15
    const r = spec.radius * (1 + wobble * spec.roughness)
    pts.push([spec.at[0] + c * r, spec.at[1] + s * r])
  }
  return pts
}

/** One drawn mountain: the whole outline, and the parts of it that are not rock. */
export interface Peak {
  outline: Vec2[]
  /** The face away from the light. */
  shade: Vec2[]
  snow: Vec2[]
}

/** How far a point is from a range's spine, as a fraction of its half-width. */
export function rangeDepth(p: Vec2, range: RangeSpec): number {
  let best = Infinity
  for (let i = 1; i < range.points.length; i++) {
    const [a, b] = [range.points[i - 1], range.points[i]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    best = Math.min(best, dist(p, [a[0] + dx * t, a[1] + dy * t]))
  }
  return best / (range.width / 2)
}

/**
 * A range as peaks in elevation, back to front, the way a pen map draws them.
 *
 * Symbols rather than landform: these are larger than life, and the relief
 * field knows nothing of them. A 3,300 m control point in an inverse-distance
 * field would lift the whole Shire.
 */
export function rangePeaks(range: RangeSpec, rng: Rng): Peak[] {
  const spacing = 3100
  const feet: { at: Vec2; h: number }[] = []
  for (let i = 1; i < range.points.length; i++) {
    const [a, b] = [range.points[i - 1], range.points[i]]
    const d = dist(a, b)
    const n: Vec2 = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]
    for (let s = 0; s < d; s += spacing) {
      for (const lane of [-0.75, 0, 0.75]) {
        const off = lane * (range.width / 2) + rng.gauss(0, 900)
        const t = Math.min(1, (s + rng.gauss(0, 900) + (lane === 0 ? spacing / 2 : 0)) / d)
        // Tallest along the spine, foothills to either side.
        const h = (lane === 0 ? 4300 : 2300) * rng.range(0.8, 1.16)
        feet.push({ at: [a[0] + (b[0] - a[0]) * t + n[0] * off, a[1] + (b[1] - a[1]) * t + n[1] * off], h })
      }
    }
  }
  feet.sort((a, b) => a.at[1] - b.at[1])
  return feet.map(({ at: [x, y], h }) => {
    const w = h * rng.range(0.56, 0.7)
    const top: Vec2 = [x + w * rng.range(-0.14, 0.14), y - h]
    const side = (to: Vec2, bend: number, steps = 5): Vec2[] => {
      const out: Vec2[] = []
      for (let i = 1; i < steps; i++) {
        const t = i / steps
        // Flanks sag, and are not smooth.
        const sag = Math.sin(t * Math.PI) * bend + rng.gauss(0, w * 0.05)
        out.push([top[0] + (to[0] - top[0]) * t + sag, top[1] + (to[1] - top[1]) * t])
      }
      return [...out, to]
    }
    const left = side([x - w, y], w * 0.12)
    const right = side([x + w, y], -w * 0.12)
    // The ridge down the middle that the light stops at.
    const ridge = side([x + w * rng.range(-0.1, 0.2), y], w * 0.06)
    const snowline = (q: Vec2) => q[1] < y - h * 0.56
    const cap = h > 3000
      ? [top, ...right.filter(snowline), ...[...ridge.filter(snowline)].reverse(), ...[...left.filter(snowline)].reverse()]
      : []
    return {
      outline: [...[...left].reverse(), top, ...right],
      shade: [top, ...right, ...[...ridge].reverse()],
      snow: cap.length >= 3 ? cap : [],
    }
  })
}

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
 * Drawing one polygon leaves a hard line where the Shire stops and the unmapped
 * country begins, and there is no such line on the ground — settlement simply
 * runs out. Stacking a few progressively larger, fainter copies steps the tone
 * down to the background, in the same register as the stepped water depths.
 */
export function farmlandShape(
  spec: RegionSpec,
  coast: Coast,
  moor: Vec2[],
  rng: Rng,
  scale = 1,
): Vec2[][] {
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
  // Farms stop at the waterline and at the edge of the moor.
  let pieces = cutOut(ring, coast.sea)
  pieces = pieces.flatMap((p) => cutOut(p, moor))
  return pieces.filter((p) => p.length >= 3)
}
