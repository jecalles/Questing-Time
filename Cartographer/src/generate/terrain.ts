/**
 * Regional terrain: the coast, the sea, Sharp Forest, and the settled farmland.
 *
 * Note the forest deliberately uses a *strong* high-frequency octave on its
 * outline — the same thing that had to be removed from the city boundary, where
 * it read as an ornamental scallop. Around a wood it reads as tree canopy,
 * which is exactly what is wanted.
 */

import { createNoise2D } from 'simplex-noise'
import type { CoastSpec, ForestSpec, RegionSpec, Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU, bbox, pointInPolygon } from './geometry'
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

export function forestShape(spec: ForestSpec, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  // One vertex every ~140 m of edge. The Forest is a wall across the south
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
    // A heavy second octave is the point here: it is what makes an edge read as
    // a canopy of individual crowns rather than as a smooth blob.
    const wobble =
      noise2D(c * 1.6 * k, s * 1.6 * k) * 0.55 +
      noise2D(c * 8.5 * k, s * 8.5 * k) * 0.3 +
      noise2D(c * 26 * k, s * 26 * k) * 0.15
    const r = spec.radius * (1 + wobble * spec.roughness)
    pts.push([spec.at[0] + c * r, spec.at[1] + s * r])
  }
  return pts
}

/** Individual crowns, for texture once the reader is close enough to see them. */
export function canopyStamps(
  forest: Vec2[],
  spacing: number,
  rng: Rng,
  /** Do not stamp past this. The Forest runs off the map; its crowns need not. */
  extent = Infinity,
): Vec2[][] {
  const raw = bbox(forest)
  const bb = {
    min: [Math.max(raw.min[0], -extent), Math.max(raw.min[1], -extent)] as Vec2,
    max: [Math.min(raw.max[0], extent), Math.min(raw.max[1], extent)] as Vec2,
  }
  const stamps: Vec2[][] = []
  for (let y = bb.min[1]; y < bb.max[1]; y += spacing) {
    for (let x = bb.min[0]; x < bb.max[0]; x += spacing) {
      const p: Vec2 = [x + rng.gauss(0, spacing * 0.34), y + rng.gauss(0, spacing * 0.34)]
      if (!pointInPolygon(p, forest)) continue
      const r = spacing * rng.range(0.32, 0.52)
      const lobes = rng.int(7, 9)
      const ring: Vec2[] = []
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * TAU
        const rr = r * rng.range(0.78, 1.12)
        ring.push([p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr])
      }
      stamps.push(ring)
    }
  }
  return stamps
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
  forest: Vec2[],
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
  // Farms stop at the waterline and at the forest edge.
  let pieces = cutOut(ring, coast.sea)
  pieces = pieces.flatMap((p) => cutOut(p, forest))
  return pieces.filter((p) => p.length >= 3)
}
