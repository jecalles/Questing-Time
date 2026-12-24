/**
 * Street fabric — the local grain, grown inside the parcels the arterial
 * network leaves behind.
 *
 * One algorithm serves every district: scatter seed points, take their Voronoi,
 * and read the cell edges as streets and the cells themselves as blocks. What
 * changes per district is only *how the seed points are placed*, and that alone
 * is enough to make a tangled ghetto read differently from an industrial grid.
 *
 *   tangled — pure random, unrelaxed. Cramped, irregular, no two blocks alike.
 *   grid    — a rotated lattice. Functional and repetitive.
 *   garden  — sparse and Lloyd-relaxed into large, rounded, even blocks.
 *   radial  — concentric rings and spokes around a focus.
 */

import { Delaunay } from 'd3-delaunay'
import type { Poly, StreetCharacter, Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU, bbox, centroid, pointInPoly, polyArea, polygonArea, shrink } from './geometry'
import { clipToPoly } from './clip'

/** Nominal block edge at full density, in map units (metres).
 *  Sized so a road-bounded parcel holds enough interior cells for its character
 *  to read — with too few, every cell touches the parcel edge and inherits its
 *  shape, and a grid comes out looking like anything else. */
const BASE_SPACING = 60
/** Parcels smaller than this are road junction slivers, not places. */
export const MIN_PARCEL_AREA = 900

export interface Fabric {
  streets: Vec2[][]
  blocks: Vec2[][]
}

export interface FabricOptions {
  parcel: Poly
  character: StreetCharacter
  density: number
  /**
   * Fixed per district, not per parcel. Re-rolling this for each parcel would
   * shatter an industrial district into patches of differently-angled grid.
   */
  gridAngle: number
  /** What `radial` orients around — the village's heart, not the parcel's. */
  focus: Vec2
  rng: Rng
}

/**
 * Jitter for the lattice, as a fraction of spacing.
 *
 * A square lattice is a degenerate case for Voronoi: every point has four edge
 * neighbours at `spacing` and four diagonal ones at `spacing * sqrt(2)`. Perturb
 * it appreciably and the diagonals start claiming edges, turning every square
 * into a hexagon — so a "grid" district comes out looking like everything else.
 * Keep the jitter small enough that those diagonal edges stay hairline, and the
 * cells read as squares while still avoiding exact degeneracy.
 */
const LATTICE_JITTER = 0.012

function latticePoints(parcel: Poly, spacing: number, angle: number, rng: Rng, jitter: number): Vec2[] {
  const bb = bbox(parcel[0])
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const c = centroid(parcel[0])
  const reach = Math.hypot(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1]) / 2 + spacing
  const steps = Math.ceil(reach / spacing)
  const pts: Vec2[] = []
  for (let i = -steps; i <= steps; i++) {
    for (let j = -steps; j <= steps; j++) {
      const u = i * spacing + rng.gauss(0, spacing * jitter)
      const v = j * spacing + rng.gauss(0, spacing * jitter)
      const p: Vec2 = [c[0] + u * cos - v * sin, c[1] + u * sin + v * cos]
      if (pointInPoly(p, parcel)) pts.push(p)
    }
  }
  return pts
}

function scatterPoints(parcel: Poly, count: number, rng: Rng): Vec2[] {
  const bb = bbox(parcel[0])
  const pts: Vec2[] = []
  let guard = 0
  while (pts.length < count && guard++ < count * 60) {
    const p: Vec2 = [rng.range(bb.min[0], bb.max[0]), rng.range(bb.min[1], bb.max[1])]
    if (pointInPoly(p, parcel)) pts.push(p)
  }
  return pts
}

function radialPoints(parcel: Poly, focus: Vec2, spacing: number, rng: Rng): Vec2[] {
  const bb = bbox(parcel[0])
  const corners: Vec2[] = [bb.min, [bb.min[0], bb.max[1]], bb.max, [bb.max[0], bb.min[1]]]
  const reach = Math.max(...corners.map((c) => Math.hypot(c[0] - focus[0], c[1] - focus[1])))
  const pts: Vec2[] = []
  if (pointInPoly(focus, parcel)) pts.push(focus)
  for (let r = spacing; r < reach + spacing; r += spacing) {
    const n = Math.max(4, Math.round((TAU * r) / spacing))
    const offset = rng.range(0, TAU)
    for (let i = 0; i < n; i++) {
      const a = offset + (i / n) * TAU
      const p: Vec2 = [focus[0] + Math.cos(a) * r, focus[1] + Math.sin(a) * r]
      if (pointInPoly(p, parcel)) pts.push(p)
    }
  }
  return pts
}

/** Nudge each point toward its cell's centre of area. Regularises the fabric. */
function relax(points: Vec2[], parcel: Poly, rounds: number): Vec2[] {
  let pts = points
  const bb = bbox(parcel[0])
  const pad = Math.max(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1])
  for (let r = 0; r < rounds; r++) {
    const voronoi = Delaunay.from(pts).voronoi([
      bb.min[0] - pad, bb.min[1] - pad, bb.max[0] + pad, bb.max[1] + pad,
    ])
    pts = pts.map((p, i) => {
      const cell = voronoi.cellPolygon(i)
      if (!cell) return p
      const clipped = clipToPoly(cell as Vec2[], parcel)
      return clipped.length ? centroid(clipped[0]) : p
    })
  }
  return pts
}

export function generateFabric(opts: FabricOptions): Fabric {
  const { parcel, character, density, gridAngle, focus, rng } = opts
  const area = polyArea(parcel)
  if (area < MIN_PARCEL_AREA) return { streets: [], blocks: [] }

  // Density is sampled from the villages around this parcel and handed in.
  const spacing = BASE_SPACING / Math.sqrt(Math.max(0.08, density))
  const targetCount = Math.max(3, Math.round(area / (spacing * spacing)))

  let seeds: Vec2[]
  switch (character) {
    case 'grid':
      seeds = latticePoints(parcel, spacing, gridAngle, rng, LATTICE_JITTER)
      break
    case 'radial':
      seeds = radialPoints(parcel, focus, spacing, rng)
      break
    case 'garden':
      seeds = relax(scatterPoints(parcel, Math.round(targetCount * 0.55), rng), parcel, 3)
      break
    case 'tangled':
    default:
      seeds = scatterPoints(parcel, Math.round(targetCount * 1.25), rng)
      break
  }
  // A parcel too small to subdivide is still a place — keep it as one block.
  if (seeds.length < 3) {
    return { streets: [parcel[0]], blocks: [shrink(parcel[0], 0.9)] }
  }

  const bb = bbox(parcel[0])
  const pad = Math.max(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1])
  const voronoi = Delaunay.from(seeds).voronoi([
    bb.min[0] - pad, bb.min[1] - pad, bb.max[0] + pad, bb.max[1] + pad,
  ])

  const streets: Vec2[][] = []
  const blocks: Vec2[][] = []
  // How much of a cell the roadway eats. Cramped districts give up less to it.
  const inset = character === 'tangled' ? 0.9 : character === 'garden' ? 0.82 : 0.86

  for (let i = 0; i < seeds.length; i++) {
    const cell = voronoi.cellPolygon(i)
    if (!cell) continue
    for (const piece of clipToPoly(cell as Vec2[], parcel)) {
      if (piece.length < 3 || polygonArea(piece) < 40) continue
      streets.push(piece)
      blocks.push(shrink(piece, inset))
    }
  }
  return { streets, blocks }
}
