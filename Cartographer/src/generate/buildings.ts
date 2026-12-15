/**
 * Block subdivision. Recursively halves a block across its long axis until the
 * pieces are lot-sized, then insets each lot to a footprint. This is what makes
 * deep zoom worth doing — without it the city is empty outlines all the way in.
 */

import type { Vec2 } from '../types'
import type { Rng } from './rng'
import { centroid, dist, polygonArea, shrink } from './geometry'

/** Sutherland-Hodgman against a single half-plane. Keeps dot(p - p0, n) >= 0. */
function clipHalfPlane(poly: Vec2[], p0: Vec2, n: Vec2): Vec2[] {
  const side = (p: Vec2) => (p[0] - p0[0]) * n[0] + (p[1] - p0[1]) * n[1]
  const out: Vec2[] = []
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[j], poly[i]]
    const [sa, sb] = [side(a), side(b)]
    if (sb >= 0) {
      if (sa < 0) {
        const t = sa / (sa - sb)
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      }
      out.push(b)
    } else if (sa >= 0) {
      const t = sa / (sa - sb)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/**
 * Orientation of the block's longest *edge* — not its longest diagonal.
 *
 * This distinction is the whole ballgame. Splitting across the longest diagonal
 * through the centroid fans the block into triangular wedges, because each half
 * still points back at the original centre. Splitting across the longest edge
 * instead slices strips that front that edge, and the next recursion naturally
 * cuts the other way — which is how real lots sit against a street.
 */
function longestEdge(poly: Vec2[]): { dir: Vec2; length: number } {
  let best = 0
  let dir: Vec2 = [1, 0]
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = dist(poly[j], poly[i])
    if (d > best) {
      best = d
      dir = [(poly[i][0] - poly[j][0]) / d, (poly[i][1] - poly[j][1]) / d]
    }
  }
  // Cut perpendicular to the frontage, so lots sit side by side along it.
  return { dir, length: best }
}

export function subdivide(
  block: Vec2[],
  minArea: number,
  rng: Rng,
  depth = 0,
  maxDepth = 7,
): Vec2[][] {
  if (block.length < 3) return []
  if (depth >= maxDepth) return [block]
  // Jitter the stopping size at every branch, so the result is a spread of
  // field sizes rather than everything landing in one band.
  if (polygonArea(block) <= minArea * rng.range(0.45, 2.6)) return [block]

  const { dir, length } = longestEdge(block)
  const c = centroid(block)
  // Cut near the middle, but never dead-centre — even rows read as fake.
  const off = rng.gauss(0, length * 0.07)
  const p0: Vec2 = [c[0] + dir[0] * off, c[1] + dir[1] * off]

  const a = clipHalfPlane(block, p0, dir)
  const b = clipHalfPlane(block, p0, [-dir[0], -dir[1]])
  if (a.length < 3 || b.length < 3) return [block]
  return [
    ...subdivide(a, minArea, rng, depth + 1, maxDepth),
    ...subdivide(b, minArea, rng, depth + 1, maxDepth),
  ]
}

export function footprints(block: Vec2[], minArea: number, rng: Rng): Vec2[][] {
  return subdivide(block, minArea, rng)
    // Not every lot is built on — gaps read as yards, alleys and dereliction.
    .filter(() => rng.chance(0.88))
    .map((lot) => shrink(lot, rng.range(0.82, 0.93)))
    .filter((lot) => lot.length >= 3 && polygonArea(lot) > 12)
}
