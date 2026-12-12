/** Thin wrapper over polygon-clipping, so the rest of the code speaks Vec2[]. */

// The shipped .d.ts advertises named exports, but the ESM build only has a
// default. Import the default and destructure to keep both happy.
import polygonClipping from 'polygon-clipping'
import type { MultiPolygon, Ring } from 'polygon-clipping'
import type { Poly, Vec2 } from '../types'

const { intersection, difference, union } = polygonClipping

/** Boolean ops that failed and fell back. Silent fallbacks hide real bugs. */
export const clipFailures = { intersection: 0, difference: 0, union: 0, subtractAll: 0 }
export const resetClipFailures = () => {
  clipFailures.intersection = 0
  clipFailures.difference = 0
  clipFailures.union = 0
  clipFailures.subtractAll = 0
}

const close = (r: Vec2[]): Ring => {
  const ring = r.map((p) => [p[0], p[1]] as [number, number])
  const [first, last] = [ring[0], ring[ring.length - 1]]
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) ring.push([first[0], first[1]])
  return ring
}

/** Outer rings only — holes are dropped, which is fine at block scale. */
const outers = (mp: MultiPolygon): Vec2[][] =>
  mp.filter((poly) => poly.length > 0).map((poly) => poly[0].map((p) => [p[0], p[1]] as Vec2))

export function clipTo(subject: Vec2[], boundary: Vec2[]): Vec2[][] {
  if (subject.length < 3 || boundary.length < 3) return []
  try {
    return outers(intersection([close(subject)], [close(boundary)]))
  } catch {
    clipFailures.intersection++
    return [] // Degenerate input; dropping the shape beats crashing the build.
  }
}

export function cutOut(subject: Vec2[], hole: Vec2[]): Vec2[][] {
  if (subject.length < 3) return []
  if (hole.length < 3) return [subject]
  try {
    return outers(difference([close(subject)], [close(hole)]))
  } catch {
    clipFailures.difference++
    return [subject]
  }
}

/**
 * Subtract many shapes at once — the road corridors and the river — leaving the
 * parcels between them. Holes are preserved: a ring road enclosed by a district
 * carves a genuine hole, and flattening it here would fill that interior twice.
 */
export function subtractAll(subject: Vec2[], clips: Vec2[][]): Poly[] {
  if (subject.length < 3) return []
  const usable = clips.filter((c) => c.length >= 3).map((c) => [close(c)])
  if (!usable.length) return [[subject]]
  try {
    return difference([close(subject)], ...usable).map((poly) =>
      poly.map((ring) => ring.map((p) => [p[0], p[1]] as Vec2)),
    )
  } catch {
    clipFailures.subtractAll++
    return [[subject]]
  }
}

/** Clip a shape to a parcel, respecting the parcel's holes. */
export function clipToPoly(subject: Vec2[], parcel: Poly): Vec2[][] {
  if (subject.length < 3 || !parcel.length) return []
  try {
    return outers(intersection([close(subject)], parcel.map(close)))
  } catch {
    clipFailures.intersection++
    return []
  }
}

/** Merge overlapping shapes — the built-up area is the union of its villages. */
export function unionAll(shapes: Vec2[][]): Poly[] {
  const usable = shapes.filter((c) => c.length >= 3).map((c) => [close(c)])
  if (!usable.length) return []
  try {
    return union(usable[0], ...usable.slice(1)).map((poly) =>
      poly.map((ring) => ring.map((p) => [p[0], p[1]] as Vec2)),
    )
  } catch {
    clipFailures.union++
    return usable.map((p) => [p[0].map((q) => [q[0], q[1]] as Vec2)])
  }
}
