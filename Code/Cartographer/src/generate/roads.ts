/**
 * The arterial network.
 *
 * Generated before any street fabric, so roads bound the layout rather than
 * being drawn over it.
 *
 * The shape follows from the city's history. There is no radial hub because
 * there is no single old centre — the roads are the tracks *between* the
 * villages the city swallowed. A Gabriel graph gives exactly that: two places
 * are joined unless a third sits between them, which is how footpaths become
 * lanes become arterials. It produces loops, triangles and dead ends, and never
 * a wheel.
 *
 * Roads that leave the city report where and at what heading, so Squishnestashire's
 * lanes can start exactly where the arterials stop instead of near them.
 */

import type { CitySpec, Vec2 } from '../types'
import type { Rng } from './rng'
import { dist, resampleRing, shrink, spline } from './geometry'
import type { Nucleus } from './nuclei'
import type { District } from './districts'

export interface RoadLine {
  name?: string
  points: Vec2[]
  style: string
  /** Corridor width in metres — what gets carved out of the fabric. */
  width: number
}

export interface CityExit {
  at: Vec2
  heading: number
}

export interface RoadNetwork {
  roads: RoadLine[]
  exits: CityExit[]
}

/**
 * Join i and j unless some k falls inside the circle with ij as its diameter.
 * The classic proximity graph for organically-grown settlement networks.
 */
function gabrielEdges(points: Vec2[]): [number, number][] {
  const edges: [number, number][] = []
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const mid: Vec2 = [(points[i][0] + points[j][0]) / 2, (points[i][1] + points[j][1]) / 2]
      const r = dist(points[i], points[j]) / 2
      let blocked = false
      for (let k = 0; k < points.length && !blocked; k++) {
        if (k === i || k === j) continue
        if (dist(points[k], mid) < r) blocked = true
      }
      if (!blocked) edges.push([i, j])
    }
  }
  return edges
}

/** Bow a link between two places so it never looks surveyed. */
function route(a: Vec2, b: Vec2, rng: Rng): Vec2[] {
  const d = dist(a, b) || 1
  const n: Vec2 = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]
  const bow = rng.gauss(0, d * 0.1)
  const mid: Vec2 = [(a[0] + b[0]) / 2 + n[0] * bow, (a[1] + b[1]) / 2 + n[1] * bow]
  return spline([a, mid, b], 10)
}

export function generateRoads(
  spec: CitySpec,
  nuclei: Nucleus[],
  districts: District[],
  landmarkAt: Map<string, Vec2>,
  rng: Rng,
): RoadNetwork {
  const out: RoadLine[] = []

  // Authored routes first — these are canon, not inference.
  for (const road of spec.roads ?? []) {
    const pts = road.via
      .map((id) =>
        typeof id === 'string'
          ? landmarkAt.get(id) ?? nuclei.find((n) => n.spec.id === id)?.spec.at
          : id,
      )
      .filter((p): p is Vec2 => !!p)
    if (pts.length >= 2) {
      out.push({ name: road.name, points: spline(pts, 10), style: road.style ?? 'road', width: road.width ?? 22 })
    }
  }

  // The village-to-village network.
  const centres = nuclei.map((n) => n.spec.at)
  for (const [i, j] of gabrielEdges(centres)) {
    out.push({ points: route(centres[i], centres[j], rng), style: 'road', width: 19 })
  }

  // Roads out. Each peripheral village throws one clear of the built-up ground;
  // where it ends is where Squishnestashire's lanes pick it up.
  const exits: CityExit[] = []
  const outward = nuclei
    .map((n) => ({ n, d: Math.hypot(n.spec.at[0], n.spec.at[1]) }))
    .filter((x) => x.d > 300)
    .sort((a, b) => b.d - a.d)
    .slice(0, 8)

  for (const { n } of outward) {
    const heading = Math.atan2(n.spec.at[1], n.spec.at[0]) + rng.gauss(0, 0.22)
    const reach = n.spec.radius * rng.range(1.5, 2.3)
    const end: Vec2 = [
      n.spec.at[0] + Math.cos(heading) * reach,
      n.spec.at[1] + Math.sin(heading) * reach,
    ]
    out.push({ points: route(n.spec.at, end, rng), style: 'road', width: 19 })
    exits.push({ at: end, heading })
  }

  // District ring roads. The Red Line's is a cordon, walked by the Watch.
  for (const d of districts) {
    if (!d.spec.ringRoad) continue
    const ring = resampleRing(shrink(d.polygon[0], 0.93), 26)
    out.push({
      name: d.spec.ringRoad.name,
      points: [...ring, ring[0]],
      style: d.spec.ringRoad.style ?? 'ring',
      width: 13,
    })
  }
  return { roads: out, exits }
}
