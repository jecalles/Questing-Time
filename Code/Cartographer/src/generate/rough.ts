/**
 * Hand-drawn line quality, baked into the geometry.
 *
 * The obvious alternative is an SVG feTurbulence + feDisplacementMap over the
 * whole map. Two reasons not to: it re-rasterises thousands of paths on every
 * zoom and pan, and it keeps the wobble constant in *screen* space — so zooming
 * in makes the ink look progressively straighter. On a real drawing the wobble
 * is part of the line and grows as you look closer. Baking it into the vertices
 * costs nothing at render time and behaves correctly under zoom.
 *
 * The displacement is indexed by *position*, not by vertex order, so two shapes
 * meeting along an edge are pushed the same way and stay met. Per-vertex random
 * jitter would tear the drawing apart at every shared boundary.
 */

import { createNoise2D } from 'simplex-noise'
import type { Vec2 } from '../types'
import type { Rng } from './rng'
import { resampleRing } from './geometry'

export interface Roughen {
  /** Resample a closed ring to `step` spacing, then warp it. */
  ring(points: Vec2[], amp: number, step: number): Vec2[]
}

export function makeRoughen(rng: Rng, frequency = 0.05): Roughen {
  const nx = createNoise2D(() => rng.next())
  const ny = createNoise2D(() => rng.next())
  const warp = (p: Vec2, amp: number): Vec2 => [
    p[0] + nx(p[0] * frequency, p[1] * frequency) * amp,
    p[1] + ny(p[0] * frequency, p[1] * frequency) * amp,
  ]
  return {
    ring(points, amp, step) {
      if (points.length < 3) return points
      // Straight edges need intermediate vertices or they cannot bow at all.
      return resampleRing(points, step).map((p) => warp(p, amp))
    },
  }
}
