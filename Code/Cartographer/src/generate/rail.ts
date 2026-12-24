/**
 * The rail lines.
 *
 * Canon, from the campaign vault: abjurative runes on the underside of the cars
 * and on the rails repel each other, and a gentle push of evocation moves the
 * cars along. A car held off its rail has no gradient to climb and no ford to
 * find, so a line is not a road — it is laid straight across whatever is in the
 * way. Beside roads that wind round every bog and stream, the lines read as
 * ruled, and that contrast is what makes the network legible without a legend.
 *
 * Canon also: the lines run *radially* out from the City, "with little or no
 * connection between villages", and that is on purpose. It keeps Squishnestashire's
 * villages from organising against the City. So every line starts at the Train
 * Station and none of them meets another in the country.
 *
 * There are depots, plural: the Station where the lines converge, a country
 * depot at the far end of each line, and halts where a line passes a village.
 */

import type { Vec2 } from '../types'
import type { Rng } from './rng'
import { dist, spline } from './geometry'

export interface Course {
  name?: string
  points: Vec2[]
  /** Trunk courses out to the country; the works spur is shorter and lighter. */
  kind: 'trunk' | 'spur'
}

export interface RailStop {
  at: Vec2
  kind: 'hub' | 'depot' | 'halt'
  name?: string
}

export interface RailNetwork {
  courses: Course[]
  stops: RailStop[]
}

export interface RailTarget {
  at: Vec2
  name?: string
}

/**
 * Straight, but not drawn with a ruler. Anchor-stones are set by eye over
 * miles, so a course drifts a little without ever bending round anything.
 */
function course(from: Vec2, to: Vec2, rng: Rng): Vec2[] {
  const d = dist(from, to) || 1
  const n: Vec2 = [-(to[1] - from[1]) / d, (to[0] - from[0]) / d]
  const pts: Vec2[] = [from]
  const segments = 5
  for (let i = 1; i < segments; i++) {
    const t = i / segments
    // A tenth of the wander a road of the same length would have.
    const drift = rng.gauss(0, d * 0.012)
    pts.push([
      from[0] + (to[0] - from[0]) * t + n[0] * drift,
      from[1] + (to[1] - from[1]) * t + n[1] * drift,
    ])
  }
  pts.push(to)
  return spline(pts, 10)
}

/**
 * A course that calls at each place in turn. Splined so the changes of
 * direction at a halt are eased rather than kinked, but with far less give than
 * a road: the legs between stops stay recognisably ruled.
 */
function through(waypoints: Vec2[], rng: Rng): Vec2[] {
  if (waypoints.length <= 2) return course(waypoints[0], waypoints[waypoints.length - 1], rng)
  const eased: Vec2[] = []
  for (let i = 0; i < waypoints.length - 1; i++) {
    const leg = course(waypoints[i], waypoints[i + 1], rng)
    eased.push(...(i === 0 ? leg : leg.slice(1)))
  }
  // One light smoothing pass, so a halt reads as a bend and not a corner.
  return eased.map((p, i) => {
    if (i === 0 || i === eased.length - 1) return p
    const [a, b] = [eased[i - 1], eased[i + 1]]
    return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4] as Vec2
  })
}

/** Distance from a point to a polyline, for deciding what a course passes. */
function distanceToLine(p: Vec2, line: Vec2[]): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const vx = b[0] - a[0]
    const vy = b[1] - a[1]
    const len2 = vx * vx + vy * vy || 1
    let t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2
    t = Math.max(0, Math.min(1, t))
    const d = Math.hypot(p[0] - (a[0] + vx * t), p[1] - (a[1] + vy * t))
    if (d < best) best = d
  }
  return best
}

const TAU = Math.PI * 2
const norm = (a: number) => ((a % TAU) + TAU) % TAU

export function buildRail(
  hub: Vec2,
  targets: RailTarget[],
  trunks: number,
  works: Vec2 | undefined,
  passing: RailTarget[],
  haltRadius: number,
  /** How far a course may run on a given bearing before it leaves farm country. */
  reachFor: (bearing: number) => number,
  rng: Rng,
): RailNetwork {
  const courses: Course[] = []
  const stops: RailStop[] = [{ at: hub, kind: 'hub', name: 'Central Depot' }]

  // Cover the compass by *sector* rather than greedily.
  //
  // Picking the longest hauls first and rejecting anything within a minimum
  // angle of an existing pick reads like it spreads them, and does not: it is
  // greedy, so two towns in the same direction can both clear the threshold
  // while a whole quarter of Squishnestashire goes unserved. Dividing the circle into
  // one sector per trunk and taking the best candidate in each guarantees the
  // Company reaches every part of the country it feeds.
  //
  // A sector with no town still gets a course. The lore is explicit that a
  // country depot is where *farms* bring produce in by cart, so open farmland
  // is a perfectly good place to end one.
  const chosen: RailTarget[] = []
  const sectors = Math.max(1, trunks)
  const offset = rng.range(0, TAU / sectors)

  for (let i = 0; i < sectors; i++) {
    const from = offset + (i * TAU) / sectors
    const to = from + TAU / sectors
    const within = (p: Vec2) => {
      const a = norm(Math.atan2(p[1] - hub[1], p[0] - hub[0]) - from)
      return a < TAU / sectors
    }
    const inSector = targets
      .filter((t) => within(t.at))
      .filter((t) => !chosen.includes(t))
      .sort((a, b) => dist(b.at, hub) - dist(a.at, hub))

    if (inSector.length) {
      chosen.push(inSector[0])
      continue
    }
    // No town this way — put the depot out among the farms instead.
    const bearing = (from + to) / 2 + rng.gauss(0, 0.18)
    const reach = reachFor(bearing) * rng.range(0.62, 0.86)
    chosen.push({
      at: [hub[0] + Math.cos(bearing) * reach, hub[1] + Math.sin(bearing) * reach],
    })
  }

  for (const target of chosen) {
    // Lay the straight course first, then find what it nearly passes.
    const straight = course(hub, target.at, rng)
    const span = dist(hub, target.at) || 1
    const along = (p: Vec2) =>
      ((p[0] - hub[0]) * (target.at[0] - hub[0]) + (p[1] - hub[1]) * (target.at[1] - hub[1])) / span

    // A course bends to *reach* the places that pay to be served. It is still
    // ruled between them — the Company does not go round obstacles, only
    // toward customers — so the line reads as straight legs, not a meander.
    const served = passing
      .filter((p) => dist(p.at, hub) > haltRadius * 2)
      .filter((p) => dist(p.at, target.at) > haltRadius * 1.5)
      .filter((p) => distanceToLine(p.at, straight) <= haltRadius * 2.2)
      .sort((a, b) => along(a.at) - along(b.at))

    const waypoints = [hub, ...served.map((p) => p.at), target.at]
    const line = through(waypoints, rng)
    courses.push({ points: line, kind: 'trunk', name: target.name })

    // The country depot at the far end, where the farms bring produce in.
    stops.push({ at: target.at, kind: 'depot', name: target.name })
    for (const p of served) {
      if (stops.some((s) => dist(s.at, p.at) < haltRadius)) continue
      stops.push({ at: p.at, kind: 'halt', name: p.name })
    }
  }

  // The short course to the vats: the network runs on what they render there.
  if (works) courses.push({ points: course(hub, works, rng), kind: 'spur' })

  return { courses, stops }
}


export interface AuthoredLine {
  name?: string
  via: RailTarget[]
  to: RailTarget
  /** Runs on off the map: no depot at `to`. */
  continues?: boolean
}

/**
 * Lines laid where the canon says they go.
 *
 * Each one still starts at the hub and runs out to a single terminus, so the
 * network stays radial. A line with authored `via` points is drawn through
 * exactly those and picks up no halts of its own — if somebody has said where
 * it runs, the generator should not bend it toward a village.
 */
export function buildRailLines(
  hub: Vec2,
  hubName: string,
  lines: AuthoredLine[],
  passing: RailTarget[],
  haltRadius: number,
  rng: Rng,
): RailNetwork {
  const courses: Course[] = []
  const stops: RailStop[] = [{ at: hub, kind: 'hub', name: hubName }]

  for (const line of lines) {
    const target = line.to
    const span = dist(hub, target.at) || 1
    const along = (p: Vec2) =>
      ((p[0] - hub[0]) * (target.at[0] - hub[0]) + (p[1] - hub[1]) * (target.at[1] - hub[1])) / span

    // Ruled, always. A line is not bent toward a village — it has a halt where
    // it happens to pass one, set on the line at the nearest point, and the
    // village walks out to it.
    const waypoints: Vec2[] = [hub, ...line.via.map((v) => v.at), target.at]
    const points = through(waypoints, rng)
    courses.push({ points, kind: 'trunk', name: line.name })
    if (!line.continues) stops.push({ at: target.at, kind: 'depot', name: target.name })
    // A named place a line is authored to pass is a depot in its own right.
    for (const v of line.via) if (v.name) stops.push({ at: v.at, kind: 'depot', name: v.name })

    const served = passing
      .filter((p) => dist(p.at, hub) > haltRadius * 2.4)
      .filter((p) => dist(p.at, target.at) > haltRadius * 1.5)
      .filter((p) => distanceToLine(p.at, points) <= haltRadius)
      .sort((a, b) => along(a.at) - along(b.at))
    for (const p of served) {
      let nearest = points[0]
      for (const q of points) if (dist(q, p.at) < dist(nearest, p.at)) nearest = q
      if (stops.some((st) => dist(st.at, nearest) < haltRadius * 1.6)) continue
      stops.push({ at: nearest, kind: 'halt', name: p.name })
    }
  }
  return { courses, stops }
}
