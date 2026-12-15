/** Small geometry helpers. Nothing here knows what a city is. */

import type { Poly, Vec2 } from '../types'

export const TAU = Math.PI * 2

export const add = (a: Vec2, b: Vec2): Vec2 => [a[0] + b[0], a[1] + b[1]]
export const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]]
export const scale = (a: Vec2, k: number): Vec2 => [a[0] * k, a[1] * k]
export const dist = (a: Vec2, b: Vec2): number => Math.hypot(a[0] - b[0], a[1] - b[1])

export function polygonArea(pts: Vec2[]): number {
  let s = 0
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]
  }
  return Math.abs(s) / 2
}

export function centroid(pts: Vec2[]): Vec2 {
  let x = 0, y = 0, a = 0
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const f = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]
    a += f
    x += (pts[j][0] + pts[i][0]) * f
    y += (pts[j][1] + pts[i][1]) * f
  }
  if (Math.abs(a) < 1e-9) {
    // Degenerate ring — fall back to the vertex mean.
    const n = pts.length || 1
    return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n]
  }
  a *= 3
  return [x / a, y / a]
}

export function bbox(pts: Vec2[]): { min: Vec2; max: Vec2 } {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return { min: [Math.min(...xs), Math.min(...ys)], max: [Math.max(...xs), Math.max(...ys)] }
}

export function pointInPolygon(p: Vec2, poly: Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

/**
 * Shrink a polygon toward its centroid. A cheap stand-in for a real straight
 * skeleton offset — it distorts long thin shapes, but at block scale the eye
 * does not notice, and it never self-intersects.
 */
export function shrink(pts: Vec2[], factor: number): Vec2[] {
  const c = centroid(pts)
  return pts.map((p) => [c[0] + (p[0] - c[0]) * factor, c[1] + (p[1] - c[1]) * factor] as Vec2)
}

/** Sample a Catmull-Rom spline through the control points. */
export function spline(points: Vec2[], samplesPerSpan = 16): Vec2[] {
  if (points.length < 2) return points.slice()
  const pts = [points[0], ...points, points[points.length - 1]]
  const out: Vec2[] = []
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]]
    for (let s = 0; s < samplesPerSpan; s++) {
      const t = s / samplesPerSpan
      const t2 = t * t
      const t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  out.push(points[points.length - 1])
  return out
}

/** Turn a polyline into a band polygon. Width may vary along the line, which is
 *  what lets a river start as a brook and reach the sea as an estuary. */
export function thicken(line: Vec2[], width: number | ((t: number) => number)): Vec2[] {
  const widthAt = typeof width === 'function' ? width : () => width
  const left: Vec2[] = []
  const right: Vec2[] = []
  for (let i = 0; i < line.length; i++) {
    const prev = line[Math.max(0, i - 1)]
    const next = line[Math.min(line.length - 1, i + 1)]
    const t = sub(next, prev)
    const len = Math.hypot(t[0], t[1]) || 1
    const n: Vec2 = [-t[1] / len, t[0] / len]
    const half = widthAt(line.length > 1 ? i / (line.length - 1) : 0) / 2
    left.push([line[i][0] + n[0] * half, line[i][1] + n[1] * half])
    right.push([line[i][0] - n[0] * half, line[i][1] - n[1] * half])
  }
  return [...left, ...right.reverse()]
}

/**
 * Thicken a path into corridor bands, safely for closed rings.
 *
 * `thicken` offsets a centreline left and right and joins the two. On an open
 * path, or a convex closed one, that is a clean band. On a *concave* closed
 * ring it is not: offsetting inward past the local radius of curvature makes
 * the inner side cross itself, and a self-intersecting ring gets normalised
 * into a filled disc — so a ring road stops being a road and becomes a
 * solid lump the size of the district it was supposed to encircle.
 *
 * Splitting the loop into overlapping open arcs avoids the whole problem: each
 * arc is short enough not to fold, and the overlaps keep the road continuous.
 */
export function thickenPath(points: Vec2[], width: number, arc = 20): Vec2[][] {
  if (points.length < 3) return [thicken(points, width)]
  const closed = dist(points[0], points[points.length - 1]) < width
  if (!closed) return [thicken(points, width)]

  const ring = points.slice(0, -1)
  const bands: Vec2[][] = []
  for (let i = 0; i < ring.length; i += arc) {
    // One vertex of overlap at each join, so the corridor has no gaps.
    const segment: Vec2[] = []
    for (let k = 0; k <= arc; k++) segment.push(ring[(i + k) % ring.length])
    if (segment.length >= 2) bands.push(thicken(segment, width))
  }
  return bands
}

/** Resample a closed ring so vertices are roughly evenly spaced. */
export function resampleRing(ring: Vec2[], step: number): Vec2[] {
  const out: Vec2[] = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    const d = dist(a, b)
    const n = Math.max(1, Math.round(d / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/** Catmull-Rom through points that wrap, for closed loops like ring roads. */
export function closedSpline(points: Vec2[], samplesPerSpan = 12): Vec2[] {
  const n = points.length
  if (n < 3) return points.slice()
  const out: Vec2[] = []
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n]
    const p1 = points[i]
    const p2 = points[(i + 1) % n]
    const p3 = points[(i + 2) % n]
    for (let s = 0; s < samplesPerSpan; s++) {
      const t = s / samplesPerSpan
      const t2 = t * t
      const t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  out.push(out[0])
  return out
}

/** Inside the outer ring and outside every hole. */
export function pointInPoly(p: Vec2, poly: Poly): boolean {
  if (!poly.length || !pointInPolygon(p, poly[0])) return false
  for (let i = 1; i < poly.length; i++) if (pointInPolygon(p, poly[i])) return false
  return true
}

/** Outer area less the holes. */
export function polyArea(poly: Poly): number {
  if (!poly.length) return 0
  let a = polygonArea(poly[0])
  for (let i = 1; i < poly.length; i++) a -= polygonArea(poly[i])
  return Math.max(0, a)
}
