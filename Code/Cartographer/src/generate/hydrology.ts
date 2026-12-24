/**
 * Tributaries.
 *
 * A region with one river in it looks like a region with one river drawn on it.
 * Real catchments branch, and the branching is what settlement actually hangs
 * off — a village sits at a ford, a mill sits on a stream, a market town sits
 * where two waters meet. Generating the tributaries first gives the settlement
 * pass somewhere sensible to put things.
 */

import type { Vec2 } from '../types'
import type { Rng } from './rng'
import { dist, spline } from './geometry'

export interface Stream {
  line: Vec2[]
  width: number
  /** Where it joins its parent — a natural site for a crossing or a mill. */
  mouth: Vec2
  order: number
  /** Only authored streams carry one. */
  name?: string
}

/** Walk upstream from a confluence, wandering as water does in reverse. */
function growUpstream(from: Vec2, heading: number, length: number, rng: Rng): Vec2[] {
  const steps = 9
  const pts: Vec2[] = [from]
  let angle = heading
  for (let i = 1; i <= steps; i++) {
    angle += rng.gauss(0, 0.28)
    const step = length / steps
    const prev = pts[pts.length - 1]
    pts.push([prev[0] + Math.cos(angle) * step, prev[1] + Math.sin(angle) * step])
  }
  return spline(pts, 8)
}

/** Closest approach of a point to a polyline's vertices. Cheap, and enough. */
function clearance(p: Vec2, line: Vec2[], stride = 3): number {
  let best = Infinity
  for (let i = 0; i < line.length; i += stride) {
    const d = dist(p, line[i])
    if (d < best) best = d
  }
  return best
}

export function buildTributaries(
  main: Vec2[],
  extent: number,
  count: number,
  rng: Rng,
  /** Waters already on the map, which a new stream must not run into. */
  existing: Vec2[][] = [],
  /** Keep this far from the origin. The City has one river, and it is named. */
  keepClear = 4200,
): Stream[] {
  const out: Stream[] = []
  if (main.length < 8) return out

  // Confluences are spread by distance along the river, not by vertex. The
  // control points crowd together where the river is authored in detail, which
  // is in the City, which is exactly where a confluence must not go.
  const along: number[] = [0]
  for (let i = 1; i < main.length; i++) along.push(along[i - 1] + dist(main[i - 1], main[i]))
  const total = along[along.length - 1] || 1
  const indexAt = (fraction: number) => {
    const target = fraction * total
    let i = 0
    while (i < along.length - 1 && along[i] < target) i++
    return i
  }

  const taken: Vec2[][] = [...existing]
  /** True if the candidate stays off the river, off the City and off its neighbours. */
  const sound = (line: Vec2[], parent: Vec2[]): boolean => {
    for (let i = 6; i < line.length; i += 2) {
      const p = line[i]
      if (Math.hypot(p[0], p[1]) < keepClear) return false
      // Past its own first stretch, a stream has no business near its parent.
      if (i > line.length * 0.22 && clearance(p, parent) < 1500) return false
      if (parent !== main && clearance(p, main) < 1200) return false
      for (const other of taken) if (clearance(p, other) < 1100) return false
    }
    return true
  }

  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const t = 0.1 + (0.8 * (i + rng.range(0.1, 0.9))) / count
      const idx = indexAt(t)
      const mouth = main[idx]
      if (Math.hypot(mouth[0], mouth[1]) < keepClear * 1.25) continue
      const ahead = main[Math.min(main.length - 1, idx + 4)]
      const downstream = Math.atan2(ahead[1] - mouth[1], ahead[0] - mouth[0])

      // A tributary meets its parent at an angle, pointing back upstream.
      const side = rng.chance(0.5) ? 1 : -1
      const heading = downstream + Math.PI + side * rng.range(0.6, 1.25)
      const reach = Math.min(extent * 0.55, rng.range(6000, 17000))
      const line = growUpstream(mouth, heading, reach, rng)
      if (Math.hypot(line[line.length - 1][0], line[line.length - 1][1]) > extent * 1.3) continue
      if (!sound(line, main)) continue

      out.push({ line, width: rng.range(13, 24), mouth, order: 2 })
      taken.push(line)

      // Some tributaries have tributaries of their own.
      if (rng.chance(0.62)) {
        const at = Math.floor(line.length * rng.range(0.35, 0.7))
        const junction = line[at]
        const dir = Math.atan2(line[at + 1][1] - junction[1], line[at + 1][0] - junction[0])
        const branch = growUpstream(
          junction,
          dir + (rng.chance(0.5) ? 1 : -1) * rng.range(0.45, 1.0),
          reach * rng.range(0.35, 0.6),
          rng,
        )
        // Judged against everything but its own parent, which it must touch.
        const others = taken.filter((o) => o !== line)
        const clear = branch.every(
          (p, k) =>
            k < 6 ||
            (Math.hypot(p[0], p[1]) >= keepClear &&
              clearance(p, main) >= 1200 &&
              others.every((o) => clearance(p, o) >= 1100) &&
              (k < branch.length * 0.3 || clearance(p, line) >= 900)),
        )
        if (clear) {
          out.push({ line: branch, width: rng.range(8, 13), mouth: junction, order: 3 })
          taken.push(branch)
        }
      }
      break
    }
  }
  return out
}

/** Fords and mill sites: where a road would meet water, and a village follow. */
export function crossingPoints(streams: Stream[], minSpacing: number, rng: Rng): Vec2[] {
  const out: Vec2[] = []
  for (const s of streams) {
    const n = Math.max(1, Math.floor(s.line.length / 26))
    for (let i = 0; i < n; i++) {
      const p = s.line[Math.floor(((i + rng.range(0.2, 0.8)) / n) * (s.line.length - 1))]
      if (out.some((q) => dist(q, p) < minSpacing)) continue
      out.push(p)
    }
  }
  return out
}
