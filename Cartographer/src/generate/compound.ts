/**
 * Institutional compounds: the Castle, the College of Mages, the Garrison.
 *
 * A compound is not street fabric and must not be generated as though it were.
 * Villages grow; an institution is *laid out*. Beside the tangle of the city
 * that formality is the whole point — you should be able to tell at a glance
 * that somebody planned it and had the authority to make it stick.
 *
 * Three layouts:
 *   - `hexagon` — the College. Canon is specific: six schools, a spire each,
 *     small rooms off every spire, one shared quad in the middle. A spire, not
 *     a side, faces the Castle: Evocation's, at nine o'clock. Its hallway runs
 *     on past the corner toward the Castle and the City (`wing`).
 *   - `keep`    — the Castle. One great structure inside a towered curtain
 *     wall, with lesser buildings backed up against the inside of it.
 *   - `quads`   — quadrangles on a grid inside a wall. The Garrison.
 */

import { createNoise2D } from 'simplex-noise'
import type { CompoundSpec, Vec2 } from '../types'
import type { Rng } from './rng'
import { TAU, dist, pointInPolygon, thicken } from './geometry'

export interface Compound {
  spec: CompoundSpec
  /** The precinct boundary. */
  outline: Vec2[]
  /** The wall around it, as a band. */
  wall: Vec2[]
  /** Ranges of building — the wings enclosing each court. */
  ranges: Vec2[][]
  /** The open courts themselves: lawns, cloisters, whatever grows there. */
  courts: Vec2[][]
  /** The one great structure the rest defers to. */
  keep: Vec2[] | null
  /** Spires and wall towers: small, tall, and drawn darker than the ranges. */
  towers: Vec2[][]
  /** Names, parallel to `ranges`, `courts` and `towers`, where a part has one. */
  rangeNames?: (string | undefined)[]
  courtNames?: (string | undefined)[]
  /** Parallel to `courts`. `court` unless the ground is something else. */
  courtStyles?: string[]
  towerNames?: (string | undefined)[]
}

function disc(at: Vec2, r: number, sides = 10, turn = 0): Vec2[] {
  const out: Vec2[] = []
  for (let i = 0; i < sides; i++) {
    const a = turn + (i / sides) * TAU
    out.push([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r])
  }
  return out
}

const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** Convex hull, counter-clockwise in screen terms. */
function hull(points: Vec2[]): Vec2[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: Vec2[] = []
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop()
    lower.push(p)
  }
  const upper: Vec2[] = []
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop()
    upper.push(p)
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

/**
 * The College: a hexagon of six spires round one quad.
 *
 * Each side is a range of small rooms running between two spires. Corner 0
 * points along `angle`, and the rest follow clockwise as seen on the map.
 *
 * With a `wing`, corner 0 is Evocation's, and its hallway runs on past the
 * spire toward the Castle. Where it ends it meets the front range — the
 * reading room and the offices — and the archway goes out through that range
 * to the City. The fire wizards' amphitheatre lies on the other side of the
 * hallway, in the open air. The precinct is the hull of all of it.
 *
 * Without a wing, the side nearest `gateAt` is broken in the middle — that is
 * the archway, and it is the only way in that the map admits to.
 */
function buildHexagon(spec: CompoundSpec, gateAt: Vec2 | undefined): Compound {
  const turn = ((spec.angle ?? 0) * Math.PI) / 180
  const R = spec.radius
  const corner = (i: number, r = R): Vec2 => [
    spec.at[0] + Math.cos(turn + (i * TAU) / 6) * r,
    spec.at[1] + Math.sin(turn + (i * TAU) / 6) * r,
  ]
  // The compound's own frame: u along `angle`, v a right angle clockwise of it.
  const [cu, su] = [Math.cos(turn), Math.sin(turn)]
  const local = (u: number, v: number): Vec2 => [spec.at[0] + u * cu - v * su, spec.at[1] + u * su + v * cu]
  const hexagon = [0, 1, 2, 3, 4, 5].map((i) => corner(i))
  const depth = R * 0.27
  const inner = [0, 1, 2, 3, 4, 5].map((i) => corner(i, R - depth / Math.cos(TAU / 12)))
  const wing = spec.wing

  let gateSide = -1
  if (gateAt && !wing) {
    let best = Infinity
    for (let i = 0; i < 6; i++) {
      const d = dist(lerp(hexagon[i], hexagon[(i + 1) % 6], 0.5), gateAt)
      if (d < best) { best = d; gateSide = i }
    }
  }

  const ranges: Vec2[][] = []
  const rangeNames: (string | undefined)[] = []
  for (let i = 0; i < 6; i++) {
    const [a, b] = [hexagon[i], hexagon[(i + 1) % 6]]
    const [c, d] = [inner[(i + 1) % 6], inner[i]]
    if (i === gateSide) {
      // Two halves, and a gap between them wide enough to drive a party through.
      ranges.push([a, lerp(a, b, 0.42), lerp(d, c, 0.42), d])
      ranges.push([lerp(a, b, 0.58), b, c, lerp(d, c, 0.58)])
      rangeNames.push(undefined, undefined)
    } else {
      ranges.push([a, b, c, d])
      rangeNames.push(undefined)
    }
  }

  const courts: Vec2[][] = [inner]
  const courtNames: (string | undefined)[] = ['Quad']
  const courtStyles = ['court']
  let outline = hexagon

  if (wing) {
    const { length: L, width: w, front, frontSide: s, amphitheatre: A } = wing
    const end = R + L
    // The hallway, from under the spire to the front range.
    ranges.push(rect(spec.at, turn, (R * 0.86 + end - w) / 2, 0, end - w - R * 0.86, w))
    rangeNames.push('Evocation hallway')
    // The front range, across the end of the hallway and off to one side.
    const v0 = -s * (w / 2)
    const v1 = s * Math.max(front, w)
    ranges.push(rect(spec.at, turn, end - w / 2, (v0 + v1) / 2, w, Math.abs(v1 - v0)))
    rangeNames.push('Front range')

    // The forecourt: the ground between the hallway, the front range and the
    // hexagon's side, fenced along the open end.
    const sideAt = (v: number): number => {
      // Where the hexagon side from corner 0 toward corner ±1 sits at offset v.
      const t = Math.abs(v) / (R * Math.sin(TAU / 6))
      return R - t * (R / 2)
    }
    const m = (spec.wallWidth ?? 6) * 0.8
    const vNear = s * (w / 2 + m)
    const vFar = s * (Math.max(front, w) - m)
    courts.push([
      local(sideAt(vNear) - m, vNear), local(end - w - m, vNear),
      local(end - w - m, vFar), local(sideAt(vFar) - m * 1.2, vFar),
    ])
    courtNames.push('Forecourt')
    courtStyles.push('court')

    const extra: Vec2[] = [
      ...ranges.slice(-2).flat(),
      local(sideAt(s * Math.max(front, w)), s * Math.max(front, w)),
    ]
    if (A > 0) {
      // A bowl in the open air, on the other side of the hallway.
      const uc = R + L * 0.52
      const vc = -s * (w / 2 + A + 7)
      const bowl: Vec2[] = []
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * TAU
        bowl.push(local(uc + Math.cos(a) * A, vc + Math.sin(a) * A))
      }
      courts.push(bowl)
      courtNames.push('Amphitheatre')
      courtStyles.push('amphitheatre')
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * TAU
        extra.push(local(uc + Math.cos(a) * (A + 7), vc + Math.sin(a) * (A + 7)))
      }
    }
    outline = hull([...hexagon.slice(1), ...extra])
  }

  // The spires stand on the corners, proud of the ranges on either side.
  const towers = [0, 1, 2, 3, 4, 5].map((i) => disc(corner(i, R * 0.93), R * 0.2, 8, turn + TAU / 16))
  const wall = thicken([...outline, outline[0]], spec.wallWidth ?? 6)
  return {
    spec, outline, wall, ranges, courts, keep: null, towers,
    rangeNames, courtNames, courtStyles, towerNames: spec.spires ?? [],
  }
}

/**
 * The Castle: a towered curtain wall, a keep, and whatever has been built up
 * against the inside of the wall since.
 */
function buildKeep(spec: CompoundSpec, keepAt: Vec2 | undefined, rng: Rng): Compound {
  const turn = spec.angle !== undefined ? (spec.angle * Math.PI) / 180 : rng.range(0, TAU)
  const sides = 9
  // An irregular polygon: a curtain wall follows its rock, not a compass.
  const outline: Vec2[] = []
  for (let i = 0; i < sides; i++) {
    const a = turn + (i / sides) * TAU + rng.gauss(0, 0.06)
    const r = spec.radius * rng.range(0.88, 1.06)
    outline.push([spec.at[0] + Math.cos(a) * r, spec.at[1] + Math.sin(a) * r])
  }
  const wallWidth = spec.wallWidth ?? 9
  const wall = thicken([...outline, outline[0]], wallWidth)
  const towers = outline.map((p) => disc(p, wallWidth * 1.55, 10))

  const centre = keepAt ?? spec.at
  const kw = spec.keepSize ?? 84
  const kh = kw * rng.range(0.78, 0.96)
  const keep = rect(centre, turn, 0, 0, kw, kh)
  // Corner turrets on the keep itself. It is described as gaudy.
  for (const c of keep) towers.push(disc(c, kw * 0.13, 8))

  const ranges: Vec2[][] = []
  for (let i = 0; i < sides; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % sides]]
    const mid = lerp(a, b, 0.5)
    const len = dist(a, b)
    if (rng.chance(0.3)) continue
    const depth = rng.range(15, 22)
    const along = Math.atan2(b[1] - a[1], b[0] - a[0])
    // Step in from the wall toward the middle of the ward.
    const inward: Vec2 = [spec.at[0] - mid[0], spec.at[1] - mid[1]]
    const il = Math.hypot(inward[0], inward[1]) || 1
    const at: Vec2 = [
      mid[0] + (inward[0] / il) * (depth / 2 + wallWidth * 0.8),
      mid[1] + (inward[1] / il) * (depth / 2 + wallWidth * 0.8),
    ]
    // Not where the keep already is.
    if (dist(at, centre) < kw * 0.78 + depth) continue
    ranges.push(rect(at, along, 0, 0, len * rng.range(0.5, 0.72), depth))
  }
  return { spec, outline, wall, ranges, courts: [], keep, towers }
}

function precinct(at: Vec2, radius: number, rng: Rng): Vec2[] {
  const noise2D = createNoise2D(() => rng.next())
  const steps = 150
  const pts: Vec2[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    // Far less wobble than a village: this boundary was surveyed, not grown.
    const wobble = noise2D(c * 1.2, s * 1.2)
    pts.push([at[0] + c * radius * (1 + wobble * 0.1), at[1] + s * radius * (1 + wobble * 0.1)])
  }
  return pts
}

/** A rectangle in the compound's own axis, returned in world coordinates. */
function rect(at: Vec2, angle: number, cx: number, cy: number, w: number, h: number): Vec2[] {
  const [ca, sa] = [Math.cos(angle), Math.sin(angle)]
  return ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as Vec2[]).map(
    ([x, y]) => {
      const u = cx + x
      const v = cy + y
      return [at[0] + u * ca - v * sa, at[1] + u * sa + v * ca] as Vec2
    },
  )
}

export function buildCompound(
  spec: CompoundSpec,
  keepAt: Vec2 | undefined,
  rng: Rng,
  /** Where the way in is. Only the hexagon uses it. */
  gateAt?: Vec2,
): Compound {
  if (spec.kind === 'hexagon') return buildHexagon(spec, gateAt)
  if (spec.kind === 'keep') return buildKeep(spec, keepAt, rng)
  const outline = precinct(spec.at, spec.radius, rng)
  const wall = thicken([...outline, outline[0]], spec.wallWidth ?? 9)
  const angle = spec.angle !== undefined ? (spec.angle * Math.PI) / 180 : rng.range(0, Math.PI / 2)

  const ranges: Vec2[][] = []
  const courts: Vec2[][] = []

  // Place the keep before anything else and reserve its ground.
  //
  // The Castle stands where canon puts it, which is nowhere near where a tidy
  // grid of quadrangles would like it to be — so the quadrangles give way, not
  // the Castle. Working in the compound's own rotated frame makes the clash
  // test exact: everything here is axis-aligned in that frame.
  const [ca, sa] = [Math.cos(angle), Math.sin(angle)]
  const toLocal = (p: Vec2): Vec2 => {
    const dx = p[0] - spec.at[0]
    const dy = p[1] - spec.at[1]
    return [dx * ca + dy * sa, -dx * sa + dy * ca]
  }

  let keep: Vec2[] | null = null
  let reserved: { u: number; v: number; w: number; h: number } | null = null
  if (keepAt) {
    const kw = spec.keepSize ?? 150
    const kh = kw * rng.range(0.8, 1.05)
    const [u, v] = toLocal(keepAt)
    keep = rect(spec.at, angle, u, v, kw, kh)
    // A forecourt around it, so the Castle is approached rather than abutted.
    const apron = (spec.quadSize ?? 165) * 0.34
    reserved = { u, v, w: kw + apron * 2, h: kh + apron * 2 }
    courts.push(rect(spec.at, angle, u, v, reserved.w, reserved.h))
  }

  // Lay quadrangles on the compound's own axis and keep the ones that fit
  // inside the wall. Courts vary in size; a college is not a barracks.
  const cell = spec.quadSize ?? 165
  const span = Math.ceil((spec.radius * 1.25) / cell)
  for (let i = -span; i <= span; i++) {
    for (let j = -span; j <= span; j++) {
      const cx = i * cell
      const cy = j * cell
      const grow = rng.range(0.78, 0.95)
      const outerW = cell * grow
      const outerH = cell * grow * rng.range(0.86, 1.14)
      const depth = Math.min(outerW, outerH) * rng.range(0.2, 0.3)

      // The Castle's ground is spoken for.
      if (
        reserved &&
        Math.abs(cx - reserved.u) < (outerW + reserved.w) / 2 &&
        Math.abs(cy - reserved.v) < (outerH + reserved.h) / 2
      ) {
        continue
      }

      const outer = rect(spec.at, angle, cx, cy, outerW, outerH)
      // The whole quadrangle must sit inside the precinct, wall included.
      if (!outer.every((p) => pointInPolygon(p, outline))) continue
      // Leave the odd gap: a yard, a garden, ground never built on.
      if (rng.chance(0.14)) {
        courts.push(outer)
        continue
      }

      const courtW = outerW - depth * 2
      const courtH = outerH - depth * 2
      courts.push(rect(spec.at, angle, cx, cy, courtW, courtH))

      // Four ranges around the court, tiled so they do not overlap.
      ranges.push(rect(spec.at, angle, cx, cy - (outerH - depth) / 2, outerW, depth))
      ranges.push(rect(spec.at, angle, cx, cy + (outerH - depth) / 2, outerW, depth))
      ranges.push(rect(spec.at, angle, cx - (outerW - depth) / 2, cy, depth, courtH))
      ranges.push(rect(spec.at, angle, cx + (outerW - depth) / 2, cy, depth, courtH))
    }
  }

  return { spec, outline, wall, ranges, courts, keep, towers: [] }
}
