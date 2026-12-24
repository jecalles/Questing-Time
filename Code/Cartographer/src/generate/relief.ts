/**
 * Pseudo-relief from coarse elevation, baked at generation time.
 *
 * This is deliberately *not* hillshading. There is no raster, no DEM, no SVG
 * lighting filter and nothing that rasterises on zoom. Instead:
 *
 *   1. A handful of authored control points give heights.
 *   2. Inverse-distance weighting turns those into a smooth height field —
 *      about twenty points, so evaluating it is a couple of dozen multiplies.
 *   3. A finite-difference gradient at a feature's centre gives a surface
 *      normal, and one dot product against a fixed light gives a brightness.
 *   4. That brightness is *quantised into seven bands* and stored on the
 *      feature.
 *
 * The quantisation is the trick that makes it free. Continuous shading would
 * give every polygon its own fill and destroy the renderer's bucketing; seven
 * bands multiply the bucket count by seven and nothing else. At runtime there
 * is no lighting work at all — the colours were computed once, and panning and
 * zooming cost exactly what they cost before.
 *
 * Light comes from the north-west, which is the cartographic convention: the
 * eye reads north-west lighting as raised and anything else as sunken.
 */

import { createNoise2D } from 'simplex-noise'
import type { Vec2 } from '../types'
import type { Rng } from './rng'

export interface ReliefPoint {
  at: Vec2
  height: number
}

export interface Relief {
  heightAt(p: Vec2): number
  /** Quantised brightness band, -BANDS..+BANDS. 0 is flat ground. */
  shadeAt(p: Vec2): number
}

export const SHADE_BANDS = 3

/** Metres between gradient samples. Coarse on purpose — this is landform. */
const SAMPLE = 700
/** How much to exaggerate slope before lighting it. Terrain is flatter than
 *  it feels, and unexaggerated relief reads as nothing at all. */
const EXAGGERATION = 42

export function makeRelief(points: ReliefPoint[], rng: Rng, roughness = 0.22): Relief {
  const noise2D = createNoise2D(() => rng.next())
  const light: Vec2 = [-0.707, -0.707] // from the north-west

  const heightAt = (p: Vec2): number => {
    if (!points.length) return 0
    let num = 0
    let den = 0
    for (const c of points) {
      const dx = p[0] - c.at[0]
      const dy = p[1] - c.at[1]
      // Softened inverse square: the epsilon stops a control point becoming a
      // spike, and keeps the field defined when a feature sits exactly on one.
      const w = 1 / (dx * dx + dy * dy + 250_000)
      num += c.height * w
      den += w
    }
    const base = num / den
    // A little roughness so the field is landform rather than a smooth bowl.
    return base * (1 + noise2D(p[0] / 5200, p[1] / 5200) * roughness)
  }

  return {
    heightAt,
    shadeAt(p) {
      const hx = heightAt([p[0] + SAMPLE, p[1]]) - heightAt([p[0] - SAMPLE, p[1]])
      const hy = heightAt([p[0], p[1] + SAMPLE]) - heightAt([p[0], p[1] - SAMPLE])
      // Slope, exaggerated, then lit. No normalisation needed for a fixed light
      // — the dot product against the horizontal gradient is enough.
      const gx = (hx / (2 * SAMPLE)) * EXAGGERATION
      const gy = (hy / (2 * SAMPLE)) * EXAGGERATION
      const lit = gx * light[0] + gy * light[1]
      const band = Math.round(Math.max(-1, Math.min(1, lit)) * SHADE_BANDS)
      return band
    },
  }
}
